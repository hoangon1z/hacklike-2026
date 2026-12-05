const assert = require('node:assert/strict');
const {test} = require('node:test');
const {Prisma} = require('@prisma/client');
const {sepayDepositAlert} = require('../dist/payments/sepay-deposit-alert');
const {NotificationsService} = require('../dist/notifications/notifications.service');
const {OutboxProcessor} = require('../dist/outbox/outbox.processor');

test('bank alert preserves bank timestamp, escapes content, and formats amount',()=>{
  const bank={accountNumber:'16438362468',bankName:'TPBank'};
  const text=sepayDepositAlert({transactionDate:'2026-12-03 11:13:19',content:'CK <test> & SVN123'},new Prisma.Decimal(200000),bank);
  assert.match(text,/\+200,000 đ/);
  assert.match(text,/16438362468/);
  assert.match(text,/CK &lt;test&gt; &amp; SVN123/);
  assert.match(text,/2026-12-03 11:13:19/);
  const fallback=sepayDepositAlert({},new Prisma.Decimal(50000),bank,new Date('2026-12-03T00:00:00Z'));
  assert.match(fallback,/2026-12-03 07:00:00/);
});

test('outbox retries bank alerts with dedicated routing even when admin bot is absent',async()=>{
  const event={id:'telegram-sepay-test',processedAt:null,attempts:0,payload:{text:'bank deposit',target:'banking'}};
  const events={
    findMany:async({where})=>typeof where.eventType==='string'&&!event.processedAt?[event]:[],
    findUnique:async()=>event,
    update:async({data})=>{if(data.payload)event.payload=data.payload;if(data.processedAt)event.processedAt=data.processedAt;event.attempts++;},
  };
  const tx={outboxEvent:events,$queryRaw:async()=>[{locked:true}]};
  const db={outboxEvent:events,$transaction:async fn=>fn(tx)};
  let calls=0;
  const notifications={configured:target=>target==='banking',send:async(text,target)=>{
    assert.equal(target,'banking');assert.equal(text,'bank deposit');
    if(++calls===1)throw new Error('temporary failure');
  }};
  const worker=new OutboxProcessor(db,{}, {},notifications);
  worker.lastScan=Date.now();
  await worker.process({name:'dispatch'});
  assert.equal(event.processedAt,null);
  assert.equal(event.payload.target,'banking');
  assert.ok(event.payload.retryAt);
  await worker.process({name:'dispatch'});
  assert.equal(calls,1);
  event.payload.retryAt=new Date(0).toISOString();
  await worker.process({name:'dispatch'});
  assert.ok(event.processedAt);
  assert.equal(calls,2);
});

test('bank alerts use dedicated bot/group and HTML; existing alerts keep admin routing',async()=>{
  const values={BOT_TELEGRAM_NAPTIEN:'bank-token',GROUP_TELEGRAM_NAPTIEN:'-123',TELEGRAM_BOT_TOKEN:'admin-token',TELEGRAM_ADMIN_CHAT_ID:'456'};
  const service=new NotificationsService({}, {get:key=>values[key]});
  const requests=[];
  const original=global.fetch;
  global.fetch=async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});return {ok:true,json:async()=>({ok:true})};};
  try{
    assert.equal(service.configured('banking'),true);
    await service.send('<code>deposit</code>','banking');
    await service.send('admin alert');
    assert.match(requests[0].url,/botbank-token\/sendMessage$/);
    assert.equal(requests[0].body.chat_id,'-123');
    assert.equal(requests[0].body.parse_mode,'HTML');
    assert.match(requests[1].url,/botadmin-token\/sendMessage$/);
    assert.equal(requests[1].body.chat_id,'456');
    assert.equal(requests[1].body.parse_mode,undefined);
    delete values.TELEGRAM_BOT_TOKEN;
    assert.equal(service.configured(),false);
    assert.equal(service.configured('banking'),true);
    global.fetch=async()=>({ok:false,json:async()=>({ok:false})});
    await assert.rejects(service.send('retry me','banking'),/TELEGRAM_SEND_FAILED/);
  }finally{global.fetch=original;}
});
