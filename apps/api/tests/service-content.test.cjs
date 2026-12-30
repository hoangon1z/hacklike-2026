require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('class-validator');
const { Prisma } = require('@prisma/client');
const { UpdateServiceDto } = require('../dist/admin/dto/update-service.dto');
const { ServicesService } = require('../dist/services/services.service');
const { AdminController } = require('../dist/admin/admin.controller');

test('service content validation rejects blank/null names and oversized descriptions', async () => {
  for (const data of [{ displayName: '  ' }, { displayName: null }, { displayName: 'a'.repeat(301) }, { description: 'a'.repeat(10001) }]) {
    assert.ok((await validate(Object.assign(new UpdateServiceDto(), data))).length);
  }
  for (const description of [null, '', 'Dòng 1\nDòng 2']) {
    assert.equal((await validate(Object.assign(new UpdateServiceDto(), { displayName: 'Tên mới', description }))).length, 0);
  }
});

test('admin saves trimmed display name and can clear or reset description', async () => {
  const current = { systemEnabled:false, sellingRate:new Prisma.Decimal(120),providerRate: new Prisma.Decimal(100), minimumSafeMargin: new Prisma.Decimal(2), pricingMode: 'PERCENTAGE', markupValue: new Prisma.Decimal(20) };
  const context = {
    prisma: { $transaction(fn){return fn(this)}, $queryRaw:async()=>[{locked:true}], service: { findUniqueOrThrow: async () => current, update: async ({ data }) => data } },
    services: new ServicesService(null, null),
  };
  for (const description of ['', null, 'Nội dung mới']) {
    const result = await AdminController.prototype.updateService.call(context, 'service', { displayName: ' Tên mới ', description });
    assert.equal(result.data.displayName, 'Tên mới');
    assert.equal(result.data.description, description);
    assert.equal(result.data.systemEnabled,false);
  }
});

test('provider sync updates source metadata without overwriting admin content', async () => {
  let update;
  const existing = { id: 'service', displayName: 'Tên riêng', description: 'Mô tả riêng', systemEnabled:false, sellingRate:new Prisma.Decimal(120),providerRate: new Prisma.Decimal(100), pricingMode: 'PERCENTAGE', markupValue: new Prisma.Decimal(20), minimumSafeMargin: new Prisma.Decimal(2) };
  const tx = {
    $queryRaw:async()=>[{locked:true}],
    systemSetting:{findMany:async()=>[{key:'PROVIDER_RATE_MULTIPLIER',value:1}],upsert:async()=>{}},
    serviceCategory: { upsert: async () => ({ id: 'category' }) },
    service: { findMany: async () => [{...existing,providerServiceId:"1"}], update: async ({ data }) => { update = data; }, updateMany: async () => {} },
  };
  const db = { systemSetting: { findMany: async () => [{ key: 'PROVIDER_RATE_MULTIPLIER', value: 1 }] }, $transaction: async fn => fn(tx) };
  const service = new ServicesService(db, { services: async () => [{ service: 1, category: 'Facebook', name: 'Tên nguồn mới', desc: 'Mô tả nguồn mới', rate: '100', min: '1', max: '100' }] });
  await service.syncFromProvider();
  assert.equal(update.providerDescription, 'Mô tả nguồn mới');
  assert.equal(update.providerName, 'Tên nguồn mới');
  assert.equal(Object.hasOwn(update, 'displayName'), false);
  assert.equal(Object.hasOwn(update, 'description'), false);
});

test('invalid, duplicated and incomplete feeds roll back without updating services', async()=>{
  const item={service:1,category:'FB',name:'test',min:1,max:10,rate:'1'};
  const tx={$queryRaw:async()=>[{locked:true}],service:{findMany:async()=>[{providerServiceId:'2',providerEnabled:true}]}};
  const db={$transaction:fn=>fn(tx),systemSetting:{upsert:async()=>{}}};
  for(const feed of [[],[item,item],[{...item,rate:'0'}],[{...item,rate:'-1'}],[{...item,min:11}],[item]]) {
    await assert.rejects(new ServicesService(db,{services:async()=>feed}).syncFromProvider(),e=>['INVALID_CATALOG','INCOMPLETE_CATALOG'].includes(e.code));
  }
});
test('freshness and minimum markup reject stale or unsafe quotes',async()=>{
  const {safeRate,freshCatalog}=require('../dist/services/pricing');
  const d=n=>new Prisma.Decimal(n);
  assert.equal(safeRate(d(0),d(0)),false);
  assert.equal(safeRate(d(100),d(101),d(2)),false);
  assert.equal(safeRate(d(100),d(102),d(2)),true);
  assert.equal(await freshCatalog({systemSetting:{findUnique:async()=>({updatedAt:new Date(Date.now()-1800001)})}}),false);
});

test('public catalog keeps reaction variants without exposing upstream names and overridden descriptions',async()=>{
  const db={service:{findMany:async({select})=>{
    for(const key of ['providerRate','previousProviderRate','markupValue','providerServiceId','minimumSafeMargin']) assert(!select[key]);
    return ['like','love'].map(id=>({id,providerName:'Sv1 Chọn cảm xúc ('+id+')',description:'Custom',providerDescription:'Source'}));
  }}};
  const rows=await new ServicesService(db,null).publicList();
  assert.equal(rows[0].reactionGroup,rows[1].reactionGroup);
  assert.equal(rows[1].reactionCode,'love');
  assert.equal(rows[1].providerDescription,'Custom');
  assert(!('providerName' in rows[1]));
});
