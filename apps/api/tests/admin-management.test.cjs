require('reflect-metadata');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Prisma}=require('@prisma/client');
const {ManagementService}=require('../dist/admin/management.service');
const {JwtAuthGuard}=require('../dist/auth/jwt-auth.guard');
const {providerBalanceVnd}=require('../dist/shared/provider-money');
const superUser={sub:'admin',role:'SUPER_ADMIN',email:'admin@example.test',v:0};
function fixture(options={}){
 const events=[];let ledger=options.previous??null;let credits=0;
 const wallet={id:'wallet',userId:'customer',balance:new Prisma.Decimal(100),reserved:new Prisma.Decimal(30)};
 const order={id:'order',status:options.orderStatus??'QUEUED',providerOrderId:null,userId:'customer',chargeAmount:new Prisma.Decimal(20)};
 const deposit={id:'deposit',userId:'customer',method:'USDT_TRC20',network:'TRX',destinationAddress:'TReceiver',usdtRate:new Prisma.Decimal(25000),requestedVnd:new Prisma.Decimal(100000),creditedVnd:null,status:'WAITING'};
 const payment={id:'payment',provider:options.provider??'BINANCE',externalId:'remote',depositRequestId:options.alreadyMatched?'other':null,network:'TRX',amount:new Prisma.Decimal(4),rawPayload:{address:options.wrongAddress?'TWrong':'TReceiver'}};
 const tx={
  $queryRaw:async()=>{events.push('lock');return[];},$executeRaw:async()=>1,
  user:{findUnique:async({where})=>where.id==='admin'?({id:'admin',status:'ACTIVE',role:options.role??'SUPER_ADMIN',tokenVersion:0}):({id:'customer',email:'customer@example.test',displayName:'Customer'})},
  wallet:{findUniqueOrThrow:async()=>wallet,update:async({data})=>{events.push('wallet-update');wallet.balance=wallet.balance.add(data.balance.increment);return wallet;}},
  walletTransaction:{findUnique:async()=>ledger,create:async({data})=>{ledger=data;return data;}},
  orderSubmissionAttempt:{findFirst:async()=>({outcome:options.submissionOutcome??'UNKNOWN'})},
  order:{findUniqueOrThrow:async()=>order,update:async({data})=>Object.assign(order,data)},
  depositRequest:{findUniqueOrThrow:async()=>deposit,update:async({data})=>Object.assign(deposit,data)},
  paymentTransaction:{findUniqueOrThrow:async()=>payment,update:async({data})=>Object.assign(payment,data)},
  outboxEvent:{create:async()=>{events.push('outbox');},createMany:async()=>{}},orderStatusHistory:{create:async()=>{}},auditLog:{create:async()=>{}},
 };
 const service=new ManagementService({$transaction:async fn=>fn(tx)},{deposit:async()=>{credits++;},release:async()=>events.push('release')},{status:async()=>({status:'Pending'})},{get:()=>null},{add:async()=>{}});
 return {service,events,wallet,tx,order,credits:()=>credits,ledger:()=>ledger};
}
test('provider balance uses consistent VND units and fails closed for unknown currencies',()=>{
 assert.equal(providerBalanceVnd('10','USD',25000).toNumber(),250000);
 assert.equal(providerBalanceVnd('10','VND',25000).toNumber(),10);
 assert.throws(()=>providerBalanceVnd('10','EUR',25000));
});
test('suspended user cannot use an otherwise valid JWT',async()=>{
 const request={cookies:{svn_access:'token'}};
 const guard=new JwtAuthGuard({getAllAndOverride:()=>false},{verifyAsync:async()=>superUser},{getOrThrow:()=>''},{user:{findUnique:async()=>({status:'SUSPENDED',role:'SUPER_ADMIN',tokenVersion:0})}});
 await assert.rejects(guard.canActivate({getHandler:()=>null,getClass:()=>null,switchToHttp:()=>({getRequest:()=>request})}));
});
test('reset token version immediately invalidates old access JWT',async()=>{
 const guard=new JwtAuthGuard({getAllAndOverride:()=>false},{verifyAsync:async()=>superUser},{getOrThrow:()=>''},{user:{findUnique:async()=>({status:'ACTIVE',role:'SUPER_ADMIN',tokenVersion:1})}});
 await assert.rejects(guard.canActivate({getHandler:()=>null,getClass:()=>null,switchToHttp:()=>({getRequest:()=>({cookies:{svn_access:'token'}})})}));
});
test('stale role in JWT never restores elevated privileges',async()=>{
 const request={cookies:{svn_access:'token'}};
 const guard=new JwtAuthGuard({getAllAndOverride:()=>false},{verifyAsync:async()=>superUser},{getOrThrow:()=>''},{user:{findUnique:async()=>({status:'ACTIVE',role:'CUSTOMER',email:'user@example.test',tokenVersion:0})}});
 assert.equal(await guard.canActivate({getHandler:()=>null,getClass:()=>null,switchToHttp:()=>({getRequest:()=>request})}),true);
 assert.equal(request.user.role,'CUSTOMER');
});
test('wallet adjustment is request-idempotent',async()=>{
 const f=fixture();const dto={amount:10,reason:'test reason',requestId:'same-key'};
 await f.service.adjustWallet('customer',dto,superUser);await f.service.adjustWallet('customer',dto,superUser);
 assert.equal(f.wallet.balance.toNumber(),110);
 assert.equal(f.events.filter(x=>x==='wallet-update').length,1);
});
test('cannot subtract held funds',async()=>{
 const f=fixture();await assert.rejects(f.service.adjustWallet('customer',{amount:-80,reason:'test reason',requestId:'key'},superUser),e=>e.code==='WALLET_ADJUSTMENT_EXCEEDS_AVAILABLE');
});
test('ordinary admin cannot credit manually',async()=>{
 const f=fixture({role:'ADMIN'});await assert.rejects(f.service.reconcilePayment('deposit',{paymentTransactionId:'payment',amountVnd:100000,reason:'verified reason'},{...superUser,role:'ADMIN'}),e=>e.code==='ADMIN_PERMISSION_DENIED');assert.equal(f.credits(),0);
});
test('manual credit rejects mismatch, already matched evidence, and over-credit',async()=>{
 for(const [options,amount,code] of [[{wrongAddress:true},100000,'PAYMENT_ADDRESS_MISMATCH'],[{alreadyMatched:true},100000,'PAYMENT_ALREADY_PROCESSED'],[{},100001,'PAYMENT_CREDIT_EXCEEDS_VERIFIED_AMOUNT']]){
  const f=fixture(options);await assert.rejects(f.service.reconcilePayment('deposit',{paymentTransactionId:'payment',amountVnd:amount,reason:'verified reason'},superUser),e=>e.code===code);assert.equal(f.credits(),0);
 }
});
test('manual credit uses saved USDT rate and verified received funds',async()=>{
 for(const provider of ['BINANCE','BSC_RPC','CRYPTO_QR','CRYPTO_TXID']){
  const f=fixture({provider});const result=await f.service.reconcilePayment('deposit',{paymentTransactionId:'payment',amountVnd:100000,reason:'verified reason'},superUser);assert.equal(result.creditedVnd.toNumber(),100000);assert.equal(f.credits(),1);
 }
});
test('admin cancellation cannot undo a worker-claimed order',async()=>{
 const f=fixture({orderStatus:'SUBMITTING'});await assert.rejects(f.service.orderAction('order',{action:'CANCEL_RELEASE',reason:'operator reason'},superUser),e=>e.code==='ADMIN_ACTION_NOT_ALLOWED');assert.ok(!f.events.includes('release'));assert.equal(f.events[0],'lock');
});
test('scheduled order can be canceled with a locked state recheck',async()=>{
 const f=fixture({orderStatus:'SCHEDULED'});const result=await f.service.orderAction('order',{action:'CANCEL_RELEASE',reason:'operator reason'},superUser);assert.equal(result.status,'CANCELED');assert.deepEqual(f.events,['lock','release']);
});

test('manual review cancellation requires an explicit upstream rejection',async()=>{
 for(const outcome of ['UNKNOWN','REJECTED']){
  const f=fixture({orderStatus:'MANUAL_REVIEW',submissionOutcome:outcome});
  const action=f.service.orderAction('order',{action:'CANCEL_RELEASE',reason:'provider rejected'},superUser);
  if(outcome==='REJECTED'){assert.equal((await action).status,'CANCELED');assert.ok(f.events.includes('release'));}
  else {await assert.rejects(action,e=>e.code==='ADMIN_ACTION_NOT_ALLOWED');assert.ok(!f.events.includes('release'));}
 }
});

test('order listing includes latest rejection evidence needed by admin cancel button',async()=>{
 let query;
 const db={order:{findMany:async options=>{query=options;return[];},count:async()=>0},$transaction:async queries=>Promise.all(queries)};
 const service=new ManagementService(db,{}, {}, {}, {});
 await service.orders({page:1,pageSize:25});
 assert.deepEqual(query.include.attempts,{orderBy:{attempt:'desc'},take:1,select:{outcome:true,safeErrorCode:true,safeProviderReason:true,providerHttpStatus:true}});
});

test('admin can requeue explicitly rejected orders but cannot resend unknown or accepted submissions',async()=>{
 for(const [status,outcome,allowed] of [['MANUAL_REVIEW','REJECTED',true],['MANUAL_REVIEW','UNKNOWN',false],['MANUAL_REVIEW','ACCEPTED',false],['SUBMISSION_UNKNOWN','UNKNOWN',false],['SUBMITTING','REJECTED',false]]){
  const f=fixture({orderStatus:status,submissionOutcome:outcome});
  const result=f.service.orderAction('order',{action:'RETRY',reason:'Send one additional request'},superUser);
  if(allowed){assert.equal((await result).status,'QUEUED');assert.ok(!f.events.includes('release'));assert.equal(f.events.filter(e=>e==='outbox').length,1);await assert.rejects(f.service.orderAction('order',{action:'RETRY',reason:'Repeated click'},superUser),e=>e.code==='ADMIN_ACTION_NOT_ALLOWED');assert.equal(f.events.filter(e=>e==='outbox').length,1);}
  else await assert.rejects(result,e=>e.code==='ADMIN_ACTION_NOT_ALLOWED');
 }
});

function sourceFixture(){
 const f=fixture({orderStatus:'MANUAL_REVIEW'});
 f.tx.systemSetting={findUnique:async()=>({updatedAt:new Date()})};
 const original={id:'old',categoryId:'fb',providerType:'Custom Comments',providerServiceId:'29020',refill:true};
 const updatedAt=new Date('2026-12-20T08:00:00Z');
 const replacement={...original,id:'new',providerServiceId:'456',providerRate:new Prisma.Decimal('1234.56'),updatedAt};
 const dto={action:'CHANGE_SERVICE_RETRY',reason:'Admin changed service',replacementServiceId:'new',
  replacementUpdatedAt:updatedAt.toISOString(),rejectedAttemptId:'last'};
 Object.assign(f.order,{service:original,serviceId:'old',quantity:2,comments:'first\nsecond',costAmount:new Prisma.Decimal(3),
  sellingRateSnapshot:new Prisma.Decimal(10000),submissionToken:'previous',attempts:[{id:'last',outcome:'REJECTED'}]});
 f.tx.orderSubmissionAttempt.findFirst=async()=>f.order.attempts.at(-1);
 f.tx.service={findUniqueOrThrow:async()=>original,findFirst:async({where})=>{
  const [filter,selected]=where.AND;
  assert.deepEqual(filter,f.service.replacementFilter(f.order,original));
  assert.equal(selected.id,'new');
  return +selected.updatedAt===+updatedAt?replacement:null;
 }};
 return {...f,dto,original,replacement};
}
test('admin sees compatible alternatives and switches source once, preserving the customer reservation',async()=>{
 const f=sourceFixture();
 f.service.db.order=f.tx.order;
 f.service.db.service={findMany:async({where})=>{
  assert.deepEqual(where,{id:{not:'old'},categoryId:'fb',category:{enabled:true},providerType:'Custom Comments',
   adminEnabled:true,providerEnabled:true,systemEnabled:true,min:{lte:2},max:{gte:2},
   providerRate:{gte:0,lte:f.order.sellingRateSnapshot},refill:true});
  return [f.replacement];
 }};
 f.service.db.adminProviderCommand={findMany:async()=>[]};
 const detail=await f.service.orderDetail('order');
 assert.equal(detail.replacements[0].cost.toString(),'2.47');
 const audits=[];
 f.tx.auditLog.create=async({data})=>audits.push(data);
 const result=await f.service.orderAction('order',f.dto,superUser);
 assert.equal(result.status,'QUEUED');
 assert.equal(result.serviceId,'new');
 assert.equal(result.chargeAmount.toString(),'20');
 assert.equal(result.costAmount.toString(),'2.47');
 assert.equal(result.comments,'first\nsecond');
 assert.equal(result.submissionToken,null);
 assert.equal(audits[0].before.source,'29020');
 assert.equal(audits[0].after.source,'456');
 await assert.rejects(f.service.orderAction('order',f.dto,superUser));
 assert.deepEqual(f.events.filter(e=>e!=='lock'),['outbox']);
});
test('source switch refuses ambiguous, accepted, stale, incompatible and unprofitable requests',async()=>{
 for(const mutate of [
  f=>f.order.status='SUBMISSION_UNKNOWN',f=>f.order.providerOrderId='123',f=>f.order.attempts[0].outcome='UNKNOWN',
  f=>f.dto.rejectedAttemptId='older',f=>f.dto.replacementUpdatedAt=new Date(0).toISOString(),
  f=>f.dto.replacementServiceId='old',f=>f.order.comments='one',f=>f.replacement.providerRate=new Prisma.Decimal(20000)
 ]){
  const f=sourceFixture();mutate(f);
  await assert.rejects(f.service.orderAction('order',f.dto,superUser),e=>['ADMIN_ACTION_NOT_ALLOWED','INVALID_COMMENTS','ORDER_SOURCE_CHANGED'].includes(e.code));
  assert.equal(f.order.serviceId,'old');
  assert.ok(!f.events.includes('outbox'));
 }
});
