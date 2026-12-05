require('reflect-metadata');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {CryptoDepositsService}=require('../dist/payments/crypto-deposits.service');
test('wallet monitoring initializes without deposit invoices and does not replay historical transfers',async()=>{
 const wallets=[{id:'trx',network:'TRX',scannedBlock:null},{id:'bsc',network:'BSC',scannedBlock:null}];
 const db={depositRequest:{findMany:async()=>[],updateMany:async()=>({count:0})},cryptoReceivingWallet:{
 findMany:async({where})=>{assert.deepEqual(where,{enabled:true});return wallets.map(w=>({...w}));},
 updateMany:async({where,data})=>{const w=wallets.find(w=>w.id===where.id);if(w.scannedBlock===null)w.scannedBlock=data.scannedBlock;},
 update:async()=>{},
 }};
 const s=new CryptoDepositsService(db,null,null);const scans=[];
 s.tron=async()=>({block_header:{raw_data:{timestamp:123456}}});
 s.rpc=async(_network,method)=>method==='eth_chainId'?'0x38':{number:'0x64'};
 s.scanTron=async w=>scans.push(w.id);s.scanEvm=async w=>scans.push(w.id);
 assert.deepEqual(await s.reconcile(),{checked:2,failed:0});
 assert.deepEqual(wallets.map(w=>w.scannedBlock),[123456n,100n]);assert.deepEqual(scans,[]);
 await s.reconcile();assert.deepEqual(scans,['trx','bsc']);
});
test('RPC failure leaves uninitialized wallet cursor unchanged for retry',async()=>{
 let cursorChanged=false;
 const db={depositRequest:{findMany:async()=>[],updateMany:async()=>{}},cryptoReceivingWallet:{findMany:async()=>[{id:'bsc',network:'BSC',scannedBlock:null}],updateMany:async()=>{cursorChanged=true;},update:async({data})=>{assert.equal(data.lastError,'RPC_UNAVAILABLE');}}};
 const s=new CryptoDepositsService(db,null,null);s.rpc=async()=>{throw Error('RPC_UNAVAILABLE');};
 assert.deepEqual(await s.reconcile(),{checked:1,failed:1});assert.equal(cursorChanged,false);
});
