require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ProviderService, ProviderRequestError } = require('../dist/provider/provider.service');
const { OrderProcessor } = require('../dist/orders/orders.processor');

function provider(transport = true) {
  const config = {SMM_PROVIDER_URL:'https://subvietnam.net/api/v2',SMM_PROVIDER_API_KEY:'test',
    ...(transport ? {SMM_PROVIDER_TRANSPORT_URL:'http://transport/v1',SMM_TRANSPORT_TOKEN:'test-token'} : {})};
  return new ProviderService({get:key=>config[key]});
}
test('provider validates receipts and distinguishes rejection, pre-dispatch failure and unknown outcome', async t => {
  const old = global.fetch;
  t.after(()=>{global.fetch=old});
  let body, status, seen;
  global.fetch=async (url,options)=>{seen={url,options};return new Response(JSON.stringify(body),{status})};
  const p=provider();
  for(const invalid of [{}, {order:null}, {order:0}, {order:'undefined'}, {order:1.5}, {order:Number.MAX_SAFE_INTEGER+1}]) {
    body=invalid;status=200;
    await assert.rejects(p.addOrder('1','link',10), /PROVIDER_INVALID_ORDER_ID/);
  }
  body={receipt:{status:200,body:{order:'123'}}};status=200;
  assert.deepEqual(await p.submissionReceipt('1','link',10,undefined,'token'),{order:'123'});
  assert.equal(seen.url,'http://transport/v1/receipts');
  assert.equal(seen.options.headers['X-Submission-Token'],'token');
  body={error:'INVALID_REQUEST'};status=400;
  await assert.rejects(p.submissionReceipt('1','link',10,undefined,'token'), /PROVIDER_RECEIPTS_UNAVAILABLE/);
  body={receipt:{status:400,body:{error:'Invalid quantity'}}};status=200;
  await assert.rejects(p.submissionReceipt('1','link',10,undefined,'token'), /PROVIDER_REJECTED:Invalid quantity/);
  await assert.rejects(new ProviderService({get:()=>undefined}).submissionReceipt('1','link',10,undefined,'token'), /PROVIDER_RECEIPTS_UNAVAILABLE/);
  body={error:'Invalid quantity'};status=400;
  await assert.rejects(p.addOrder('1','link',10), e=>e instanceof ProviderRequestError && e.httpStatus===400 && e.message==='PROVIDER_REJECTED:Invalid quantity');
  status=500;
  await assert.rejects(p.addOrder('1','link',10), /PROVIDER_HTTP_500/);
  body={error:'CLEARANCE_FAILED'};status=502;
  await assert.rejects(p.addOrder('1','link',10), /PROVIDER_NOT_SENT:CLEARANCE_FAILED/);
  body={error:'UPSTREAM_RESULT_UNKNOWN'};
  await assert.rejects(p.addOrder('1','link',10), /PROVIDER_HTTP_502/);
  await assert.rejects(provider(false).submissionReceipt('1','link',10,undefined,'token'), /PROVIDER_RECEIPTS_UNAVAILABLE/);
});

function fixture() {
  const order={id:'o',userId:'u',status:'SUBMITTING',submissionToken:'token',providerOrderId:null,chargeAmount:100};
  const attempts=[],history=[];let captures=0,failCapture=false;
  const tx={
    $queryRaw:async()=>[],
    order:{findUniqueOrThrow:async()=>({...order}),update:async({data})=>Object.assign(order,data),
      updateMany:async({where,data})=>{if((where.submissionToken && order.submissionToken!==where.submissionToken) || (where.providerOrderId===null && order.providerOrderId) || (typeof where.status==='string' ? order.status!==where.status : !where.status.in.includes(order.status)))return {count:0};Object.assign(order,data);return {count:1}}},
    orderSubmissionAttempt:{findFirst:async()=>({id:'a'}),update:async({data})=>attempts.push(data)},
    orderStatusHistory:{create:async({data})=>history.push(data)},
  };
  const db={...tx,$transaction:async fn=>fn(tx)};
  const processor=new OrderProcessor(db,{}, {capture:async()=>{if(failCapture)throw Error('db failure');captures++}}, {}, {});
  return {processor,order,attempts,history,tx,get captures(){return captures},set failCapture(v){failCapture=v}};
}
test('HTTP 400 rejection is reviewed, not marked submission unknown or retried',async()=>{
  const f=fixture();await f.processor.recordSubmissionFailure('o','token','a',new ProviderRequestError('PROVIDER_REJECTED:Invalid quantity',400));
  assert.equal(f.order.status,'MANUAL_REVIEW');assert.equal(f.order.nextRetryAt,null);
  assert.equal(f.attempts[0].providerHttpStatus,400);assert.equal(f.attempts[0].outcome,'REJECTED');assert.equal(f.attempts[0].safeErrorCode,'PROVIDER_INVALID_QUANTITY');
});
test('pre-dispatch failure can retry, timeout cannot resend',async()=>{
  for (const [message,status] of [['PROVIDER_NOT_SENT:CLEARANCE_FAILED','WAITING_PROVIDER_SYNC'],['fetch failed','SUBMISSION_UNKNOWN'],['PROVIDER_REJECTED:Insufficient balance','WAITING_PROVIDER_BALANCE'],['PROVIDER_REJECTED:Invalid account','MANUAL_REVIEW']]) {
    const f=fixture();await f.processor.recordSubmissionFailure('o','token','a',Error(message));assert.equal(f.order.status,status);
  }
});
test('wallet failure preserves upstream ID and recovery captures only once',async()=>{
  const f=fixture();f.failCapture=true;
  await assert.rejects(f.processor.acceptSubmission('o','token','123'), /db failure/);
  assert.equal(f.order.providerOrderId,'123');assert.equal(f.order.status,'SUBMITTING');
  f.failCapture=false;await f.processor.finalizeSubmission('o');await f.processor.finalizeSubmission('o');
  assert.equal(f.order.status,'SUBMITTED');assert.equal(f.captures,1);assert.equal(f.history.length,1);
});
test('late failure cannot overwrite reconciled order or a new submission token',async()=>{
  const f=fixture();f.order.providerOrderId='123';
  await f.processor.recordSubmissionFailure('o','token','a',Error('timeout'));
  assert.equal(f.attempts.length,0);
  f.order.providerOrderId=null;f.order.submissionToken='new';
  await f.processor.recordSubmissionFailure('o','token','a',Error('timeout'));
  assert.equal(f.attempts.length,0);
});

test('recovery restores a lost API response from receipt without sending another order',async()=>{
  const f=fixture();f.order.status='SUBMISSION_UNKNOWN';
  f.processor.prisma.order.findMany=async()=>[{...f.order,service:{providerServiceId:'1'},link:'link',quantity:10}];
  let lookups=0;
  f.processor.provider={submissionReceipt:async()=>{lookups++;return {order:123}},addOrder:async()=>{throw Error('must not resend')}};
  await f.processor.reconcileSubmissions();
  assert.equal(lookups,1);assert.equal(f.order.providerOrderId,'123');assert.equal(f.order.status,'SUBMITTED');assert.equal(f.captures,1);
});
test('missing transport receipt stays unresolved without releasing money or resending',async()=>{
  const f=fixture();f.order.status='SUBMISSION_UNKNOWN';
  f.processor.prisma.order.findMany=async()=>[{...f.order,service:{providerServiceId:'1'},link:'link',quantity:10}];
  f.processor.provider={submissionReceipt:async()=>{throw new ProviderRequestError('PROVIDER_HTTP_404',404)},addOrder:async()=>{throw Error('must not resend')}};
  await f.processor.reconcileSubmissions();
  assert.equal(f.order.status,'SUBMISSION_UNKNOWN');assert.equal(f.order.providerOrderId,null);assert.equal(f.captures,0);assert.equal(f.attempts.length,0);
});

test('history uses API-key auth and the API id rather than the display id', async t => {
  const old=global.fetch;t.after(()=>{global.fetch=old});let payload;
  const row={id:123,id2:'999999',server_id:7,uid:'https://example.test/post',quantity:'10',comments:null,created_at:'2026-10-10T00:00:00Z'};
  global.fetch=async(url,options)=>{payload=JSON.parse(options.body);return new Response(JSON.stringify([row]),{status:200})};
  const rows=await provider().history();
  assert.equal(payload.action,'status_v2');assert.equal(payload.key,'test');assert.equal(payload.limit,'1000');
  assert.equal(rows[0].id,'123');assert.equal(rows[0].service,'7');assert.equal(rows[0].comments,'');
  global.fetch=async()=>new Response(JSON.stringify({error:'Unauthorized'}),{status:200});
  await assert.rejects(provider().history(),/PROVIDER_REJECTED:Unauthorized/);
  for(const invalid of [[row,row],[{...row,id:null}],[{...row,created_at:'2026-10-10 00:00:00'}],[{...row,uid:null}],[{...row,quantity:'bad'}]]){
    global.fetch=async()=>new Response(JSON.stringify(invalid),{status:200});
    await assert.rejects(provider().history(),/PROVIDER_HISTORY_INVALID/);
  }
});
function historyFixture(){
  const f=fixture();Object.assign(f.order,{status:'SUBMISSION_UNKNOWN',link:'link',quantity:10,comments:null,service:{providerServiceId:'7'}});
  f.started=new Date(Date.now()-20*60_000);f.observations=[];f.retryCount=0;f.anchor=true;f.assigned=[];f.competing=null;
  f.tx.orderSubmissionAttempt.findFirst=async args=>args.where.orderId?.not ? f.competing : {id:'a',requestStartedAt:f.started};
  f.tx.order.findMany=async()=>f.assigned.map(providerOrderId=>({providerOrderId}));
  f.tx.order.findFirst=async()=>f.anchor?{id:'anchor'}:null;
  f.tx.auditLog={count:async()=>f.retryCount,findFirst:async()=>f.observations.find(x=>x.after.submissionToken===f.order.submissionToken)||null,
    create:async({data})=>{f.observations.push({...data,createdAt:new Date()});if(data.action==='ORDER_AUTO_RETRY_HISTORY_ABSENT')f.retryCount++;return data}};
  f.processor.prisma.auditLog=f.tx.auditLog;
  f.processor.provider={status:async()=>({status:'Completed',remains:'0',start_count:'5'})};
  f.rows=[{id:'older',service:'8',link:'other',quantity:10,comments:'',createdAt:new Date(f.started.getTime()-60_000)}];
  f.run=()=>f.processor.reconcileFromHistory({...f.order},f.rows);
  return f;
}
test('two complete history snapshots five minutes apart requeue an old absent order without charging or sending',async()=>{
  const f=historyFixture();assert.equal(await f.run(),false);assert.equal(f.order.status,'SUBMISSION_UNKNOWN');
  assert.equal(f.observations.length,1);assert.equal(await f.run(),false);
  f.observations[0].createdAt=new Date(Date.now()-301_000);
  assert.equal(await f.run(),true);assert.equal(f.order.status,'WAITING_PROVIDER_SYNC');
  assert.equal(f.retryCount,1);assert.equal(f.captures,0);assert.equal(f.order.submissionToken,'token');
  assert.equal(f.history[0].reasonCode,'SOURCE_HISTORY_ABSENT_RETRY');
  assert.equal(await f.run(),false);assert.equal(f.retryCount,1);
});
test('empty, wrong-account, truncated, and recent histories cannot authorize a resend',async()=>{
  for(const kind of ['empty','wrong-account','truncated','recent']){
    const f=historyFixture();
    if(kind==='empty')f.rows=[];
    if(kind==='wrong-account')f.anchor=false;
    if(kind==='truncated')f.rows[0].createdAt=new Date(f.started.getTime()+1);
    if(kind==='recent')f.started=new Date(Date.now()-60_000);
    await f.run();assert.equal(f.order.status,'SUBMISSION_UNKNOWN');assert.equal(f.retryCount,0);assert.equal(f.observations.length,0);
  }
});
test('history retry limit prevents endless resubmissions while continuing reconciliation',async()=>{
  const f=historyFixture();f.retryCount=2;
  assert.equal(await f.run(),true);assert.equal(f.order.status,'SUBMISSION_UNKNOWN');assert.equal(f.retryCount,2);
  assert.ok(f.order.nextRetryAt.getTime()>Date.now()+29*60_000);
});
test('accepted history recovers the receipt, captures once, and synchronizes completion',async()=>{
  const f=historyFixture();f.rows.push({id:'123',service:'7',link:'link',quantity:10,comments:'',createdAt:new Date(f.started.getTime()+5000)});
  // Exercise the actual sync method, which reads this order again before accounting.
  f.tx.order.findUnique=async()=>({...f.order});
  assert.equal(await f.run(),true);assert.equal(f.order.providerOrderId,'123');assert.equal(f.order.status,'COMPLETED');assert.equal(f.captures,1);
  assert.equal(f.observations[0].action,'ORDER_AUTO_RECONCILED_HISTORY');
});
test('Pending source order is accepted and never submitted a second time',async()=>{
  const f=historyFixture();f.rows.push({id:'123',service:'7',link:'link',quantity:10,comments:'',createdAt:new Date(f.started.getTime()+5000)});
  f.processor.provider.status=async()=>({status:'Pending',remains:'10',start_count:'0'});
  f.tx.order.findUnique=async()=>({...f.order});
  await f.run();assert.equal(f.order.status,'SUBMITTED');assert.equal(f.order.providerOrderId,'123');assert.equal(f.captures,1);assert.equal(f.retryCount,0);
});
test('ambiguous source rows, late rows, and competing local attempts block automatic recovery and retry',async()=>{
  for(const kind of ['duplicate','late','competing','comments']){
    const f=historyFixture();const row={id:'123',service:'7',link:'link',quantity:10,comments:'',createdAt:new Date(f.started.getTime()+5000)};
    f.rows.push(row);
    if(kind==='duplicate')f.rows.push({...row,id:'124'});
    if(kind==='late')row.createdAt=new Date(f.started.getTime()+300_000);
    if(kind==='competing')f.competing={id:'another'};
    if(kind==='comments'){f.order.comments='customer text';row.comments='different text';f.anchor=false;}
    await f.run();assert.equal(f.order.status,'SUBMISSION_UNKNOWN');assert.equal(f.captures,0);assert.equal(f.retryCount,0);
  }
});
test('assigned duplicate is excluded when matching the original submission',async()=>{
  const f=historyFixture();const row={id:'123',service:'7',link:'link',quantity:10,comments:'',createdAt:new Date(f.started.getTime()+5000)};
  f.rows.push(row,{...row,id:'124'});f.assigned=['124'];f.tx.order.findUnique=async()=>({...f.order});
  await f.run();assert.equal(f.order.providerOrderId,'123');assert.equal(f.captures,1);
});
test('a late source result cannot synchronize an order claimed by a different submission',async()=>{
  const f=historyFixture();f.rows.push({id:'123',service:'7',link:'link',quantity:10,comments:'',createdAt:new Date(f.started.getTime()+5000)});
  f.processor.provider.status=async()=>{f.order.submissionToken='new-token';return {status:'Completed',remains:'0',start_count:'5'}};
  await f.run();assert.equal(f.order.providerOrderId,null);assert.equal(f.order.status,'SUBMISSION_UNKNOWN');assert.equal(f.captures,0);
});

test('explicit temporary rejections retry with increasing delays, without capturing funds',async()=>{
  for(const message of ['Máy chủ quá tải , thử lại sau hoặc chọn sv khác','Order creation failed','Too many requests']){
    for(const retries of [0,1,4]){
      const f=fixture();const audits=[];f.tx.auditLog={count:async()=>retries,create:async({data})=>audits.push(data)};
      const before=Date.now();await f.processor.recordSubmissionFailure('o','token','a',new ProviderRequestError(`PROVIDER_REJECTED:${message}`,400));
      assert.equal(f.order.status,'WAITING_PROVIDER_SYNC');assert.equal(f.attempts[0].outcome,'REJECTED');
      assert.equal(f.attempts[0].safeErrorCode,'PROVIDER_TEMPORARY_REJECTION');
      assert.ok(f.order.nextRetryAt.getTime()>=before+Math.min(180000*2**retries,1800000));
      assert.equal(audits[0].after.retry,retries+1);assert.equal(f.captures,0);
    }
  }
});
test('temporary rejection retry cap stops repeated sends',async()=>{
  const f=fixture();f.tx.auditLog={count:async()=>5,create:async()=>{throw Error('must not schedule another retry')}};
  await f.processor.recordSubmissionFailure('o','token','a',new ProviderRequestError('PROVIDER_REJECTED:Order creation failed',400));
  assert.equal(f.order.status,'MANUAL_REVIEW');assert.equal(f.order.nextRetryAt,null);assert.equal(f.attempts[0].safeErrorCode,'PROVIDER_TEMPORARY_RETRY_LIMIT');
});
test('legacy manual review can retry only its latest explicitly rejected temporary receipt',async()=>{
  const f=fixture();f.order.status='MANUAL_REVIEW';f.tx.orderSubmissionAttempt.findFirst=async()=>({id:'a',outcome:'REJECTED'});
  f.tx.auditLog={count:async()=>0,create:async()=>{}};
  await f.processor.recordSubmissionFailure('o','token','a',new ProviderRequestError('PROVIDER_REJECTED:Order creation failed',400));
  assert.equal(f.order.status,'WAITING_PROVIDER_SYNC');
  const stale=fixture();stale.order.status='MANUAL_REVIEW';stale.tx.orderSubmissionAttempt.findFirst=async()=>({id:'new-attempt',outcome:'REJECTED'});
  await stale.processor.recordSubmissionFailure('o','token','a',new ProviderRequestError('PROVIDER_REJECTED:Order creation failed',400));
  assert.equal(stale.order.status,'MANUAL_REVIEW');assert.equal(stale.attempts.length,0);
});

 test('active order rejection takes precedence over link validation and does not retry',async()=>{
  const f=fixture();
  await f.processor.recordSubmissionFailure('o','token','a',new ProviderRequestError('PROVIDER_REJECTED:You have active order with this link. Please wait until order being completed.',400));
  assert.equal(f.order.status,'MANUAL_REVIEW');
  assert.equal(f.order.nextRetryAt,null);
  assert.equal(f.attempts[0].safeErrorCode,'PROVIDER_DUPLICATE_REJECTED');
  assert.match(f.order.publicMessage,/đang có đơn chưa hoàn thành/);
  assert.equal(f.captures,0);
});

test('stale submission without a token asks for support without sending or charging', async () => {
  const f = fixture();
  f.order.submissionToken = null;
  f.processor.prisma.order.findMany = async () => [{ ...f.order }];
  let calls = 0;
  f.processor.provider = { submissionReceipt: async () => calls++, addOrder: async () => calls++ };
  await f.processor.reconcileSubmissions();
  assert.equal(f.order.status, 'SUBMISSION_UNKNOWN');
  assert.match(f.order.publicMessage, /liên hệ hỗ trợ/);
  assert.equal(calls, 0);
  assert.equal(f.captures, 0);
});

test('auto-release only settles a confirmed rejection with an intact reservation once', async () => {
  for (const scenario of ['confirmed','unknown','accepted','retry','captured','short','wrong-wallet','recent']) {
    const f=fixture();
    Object.assign(f.order,{status:scenario==='retry'?'QUEUED':'MANUAL_REVIEW',
      providerOrderId:scenario==='accepted'?'123':null,updatedAt:scenario==='recent'?new Date():new Date(0)});
    f.processor.prisma.order.findMany=async()=>[{id:'o'}];
    f.tx.orderSubmissionAttempt.findFirst=async()=>({id:'a',outcome:scenario==='unknown'?'UNKNOWN':'REJECTED',
      responseReceivedAt:new Date(0),safeErrorCode:'PROVIDER_INVALID_SERVICE'});
    f.tx.wallet={findUniqueOrThrow:async()=>({id:'w',reserved:{lt:()=>scenario==='short'}})};
    const hold={type:'ORDER_RESERVE',walletId:scenario==='wrong-wallet'?'other':'w',amount:{negated:()=>({eq:v=>v===100})}};
    f.tx.walletTransaction={findMany:async()=>scenario==='captured'?[hold,{type:'ORDER_CAPTURE'}]:[hold]};
    let releases=0,audits=0;
    f.processor.wallets.release=async()=>{releases++};
    f.tx.auditLog={create:async()=>{audits++}};
    await f.processor.resolveRejectedOrders();
    await f.processor.resolveRejectedOrders();
    assert.equal(releases,scenario==='confirmed'?1:0,scenario);
    assert.equal(audits,releases);
    assert.equal(f.order.status==='CANCELED',scenario==='confirmed');
  }
});

test('provider reason retains diagnostic text only and stays out of the public message',async()=>{
  const f=fixture();
  Object.assign(f.order,{link:'https://example.test/private',comments:'active order\nvalid post'});
  await f.processor.recordSubmissionFailure('o','token','a',new ProviderRequestError(
    'PROVIDER_REJECTED:This service does not support groups https://example.test/private active order valid post test@example.org 123456 API key=private-secret',400));
  assert.equal(f.attempts[0].safeProviderReason,'This service does not support groups …');
  assert.equal(f.attempts[0].safeErrorCode,'PROVIDER_REJECTED');
  assert.doesNotMatch(f.order.publicMessage,/groups|secret|example/);
});
test('provider details are bounded and exclude transport errors, credentials and unrecognized data',()=>{
  const {safeProviderReason}=require('../dist/orders/provider-reason');
  const order={link:'link',comments:null};
  assert.equal(safeProviderReason('PROVIDER_REJECTED:Máy chủ quá tải, thử lại sau',order),'Máy chủ quá tải thử lại sau');
  assert.equal(safeProviderReason('PROVIDER_REJECTED:Bearer secret-value',order),null);
  assert.equal(safeProviderReason('PROVIDER_REJECTED:1234 <script> xyz',order),null);
  assert.equal(safeProviderReason('PROVIDER_HTTP_500:service error',order),null);
  assert.ok(safeProviderReason('PROVIDER_REJECTED:'+'error '.repeat(200),order).length<=300);
});

test('queued orders recheck availability, age and current cost before submission',async()=>{
  const {Decimal}=require('@prisma/client').Prisma;
  for(const [overrides,stale,expected] of [
    [{providerEnabled:false},false,'PRICE_CONFLICT'],
    [{systemEnabled:false},false,'PRICE_CONFLICT'],
    [{adminEnabled:false},false,'PRICE_CONFLICT'],
    [{category:{enabled:false}},false,'PRICE_CONFLICT'],
    [{min:1001},false,'PRICE_CONFLICT'],
    [{providerRate:new Decimal(301)},false,'PRICE_CONFLICT'],
    [{},true,'WAITING_PROVIDER_SYNC'],
    [{},false,'WAITING_PROVIDER_BALANCE'],
  ]) {
    const service={providerEnabled:true,systemEnabled:true,adminEnabled:true,category:{enabled:true},min:1,max:1000,
      providerRate:new Decimal(200),...overrides};
    const order={id:'o',service,status:'QUEUED',quantity:1000,costAmount:new Decimal(100),sellingRateSnapshot:new Decimal(300)};
    let state;
    const db={order:{findUnique:async()=>order,updateMany:async({data})=>{state=data.status}},
      systemSetting:{findUnique:async()=>stale?null:{updatedAt:new Date()}}};
    const processor=new OrderProcessor(db,{balance:async()=>({balance:'150',currency:'VND'})},null,
      {observeProviderBalance:async(_b,_c,cost)=>assert.equal(cost.toString(),'200')},{add:async()=>{}});
    await processor.process({name:'submit',data:{orderId:'o'}});
    assert.equal(state,expected);
  }
});
