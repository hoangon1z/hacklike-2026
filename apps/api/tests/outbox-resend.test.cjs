require('reflect-metadata');
const {test}=require('node:test');const assert=require('node:assert/strict');
const {OutboxProcessor}=require('../dist/outbox/outbox.processor');
test('resends use distinct queue jobs while reprocessing one outbox event stays idempotent',async()=>{
 let events=[{id:'event1',aggregateId:'same-order',eventType:'ORDER_CREATED'}];const jobs=[];
 const db={outboxEvent:{findMany:async()=>events,update:async()=>{}}};
 const p=new OutboxProcessor(db,{}, {add:async(name,data,options)=>jobs.push({name,data,...options})},{configured:()=>false,scanOrders:async()=>{}});
 await p.process({name:'dispatch'});await p.process({name:'dispatch'});
 events=[{...events[0],id:'event2'}];await p.process({name:'dispatch'});
 assert.equal(jobs[0].jobId,jobs[1].jobId);assert.notEqual(jobs[0].jobId,jobs[2].jobId);
 assert.equal(jobs[2].data.orderId,'same-order');
});
