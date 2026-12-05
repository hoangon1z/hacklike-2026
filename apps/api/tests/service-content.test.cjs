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
  const current = { providerRate: new Prisma.Decimal(100), minimumSafeMargin: new Prisma.Decimal(2), pricingMode: 'PERCENTAGE', markupValue: new Prisma.Decimal(20) };
  const context = {
    prisma: { service: { findUniqueOrThrow: async () => current, update: async ({ data }) => data } },
    services: new ServicesService(null, null),
  };
  for (const description of ['', null, 'Nội dung mới']) {
    const result = await AdminController.prototype.updateService.call(context, 'service', { displayName: ' Tên mới ', description });
    assert.equal(result.data.displayName, 'Tên mới');
    assert.equal(result.data.description, description);
  }
});

test('provider sync updates source metadata without overwriting admin content', async () => {
  let update;
  const existing = { id: 'service', displayName: 'Tên riêng', description: 'Mô tả riêng', providerRate: new Prisma.Decimal(100), pricingMode: 'PERCENTAGE', markupValue: new Prisma.Decimal(20), minimumSafeMargin: new Prisma.Decimal(2) };
  const tx = {
    serviceCategory: { upsert: async () => ({ id: 'category' }) },
    service: { findUnique: async () => existing, update: async ({ data }) => { update = data; }, updateMany: async () => {} },
  };
  const db = { systemSetting: { findMany: async () => [{ key: 'PROVIDER_RATE_MULTIPLIER', value: 1 }] }, $transaction: async fn => fn(tx) };
  const service = new ServicesService(db, { services: async () => [{ service: 1, category: 'Facebook', name: 'Tên nguồn mới', desc: 'Mô tả nguồn mới', rate: '100', min: '1', max: '100' }] });
  await service.syncFromProvider();
  assert.equal(update.providerDescription, 'Mô tả nguồn mới');
  assert.equal(update.providerName, 'Tên nguồn mới');
  assert.equal(Object.hasOwn(update, 'displayName'), false);
  assert.equal(Object.hasOwn(update, 'description'), false);
});
