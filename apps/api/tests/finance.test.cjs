const test=require('node:test');
const assert=require('node:assert/strict');
const {financePeriod,FinanceService}=require('../dist/admin/finance.service');
test('finance dates follow Vietnam midnight rather than host timezone',()=>{
 const now=new Date('2026-10-05T18:00:00Z');
 assert.equal(financePeriod('today',now).start.toISOString(),'2026-10-05T17:00:00.000Z');
 assert.equal(financePeriod('7d',now).start.toISOString(),'2026-09-29T17:00:00.000Z');
 assert.equal(financePeriod('30d',now).start.toISOString(),'2026-09-06T17:00:00.000Z');
 assert.equal(financePeriod('all',now).start.getTime(),0);
});
test('gross estimate separates deposits and customer wallet obligations',async()=>{
 let calls=0;
 const tx={
  $queryRaw:async()=>++calls===1?[{orders:1n,captured:120000,refunded:0,netCharged:120000,closedRevenue:120000,closedCostSnapshot:100000,runningCharged:0,runningCostSnapshot:0}]:[],
  walletTransaction:{groupBy:async()=>[{type:'DEPOSIT',_sum:{amount:200000}},{type:'ADMIN_ADJUSTMENT',_sum:{amount:5000}}]},
  wallet:{aggregate:async()=>({_sum:{balance:80000,reserved:10000}})},
  order:{groupBy:async()=>[]},
 };
 const result=await new FinanceService({$transaction:async cb=>cb(tx)}).overview('30d');
 assert.equal(result.estimatedGrossProfit,20000);
 assert.equal(result.customerDeposits,200000);
 assert.equal(result.customerWalletAvailable,70000);
 assert.equal(result.walletAdjustments,5000);
 assert.equal(result.sourceTopupsTracked,false);
});
test('calendar months include the complete month in Vietnam time',()=>{
 const now=new Date('2026-01-15T10:00:00Z');
 assert.equal(financePeriod('thisMonth',now).start.toISOString(),'2025-12-31T17:00:00.000Z');
 assert.equal(financePeriod('lastMonth',now).end.toISOString(),'2025-12-31T16:59:59.999Z');
 const leap=financePeriod('month',now,undefined,undefined,'2024-02');
 assert.equal(leap.start.toISOString(),'2024-01-31T17:00:00.000Z');
 assert.equal(leap.end.toISOString(),'2024-02-29T16:59:59.999Z');
});
test('custom dates include the last day and reject invalid ranges',()=>{
 const now=new Date();
 const range=financePeriod('custom',now,'2026-10-01','2026-10-31');
 assert.equal(range.start.toISOString(),'2026-09-30T17:00:00.000Z');
 assert.equal(range.end.toISOString(),'2026-10-31T16:59:59.999Z');
 for(const [from,to] of [['2026-02-30','2026-03-01'],['2026-10-02','2026-10-01'],[undefined,undefined]]){
  assert.throws(()=>financePeriod('custom',now,from,to));
 }
 assert.throws(()=>financePeriod('month',now,undefined,undefined,'2026-13'));
});
