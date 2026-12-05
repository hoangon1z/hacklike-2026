require('reflect-metadata');
const assert=require('node:assert/strict');
const {PrismaClient,Prisma}=require('@prisma/client');
const {CryptoDepositsService}=require('../dist/payments/crypto-deposits.service');
const {WalletsService}=require('../dist/wallets/wallets.service');
const {CRYPTO_NETWORKS,tronHex}=require('../dist/payments/crypto-networks');
const {Interface,parseUnits}=require('ethers');
assert.equal(new URL(process.env.DATABASE_URL).hostname,'hacklike-round-usdt-db');
const db=new PrismaClient(),s=new CryptoDepositsService(db,{get:()=>undefined},new WalletsService());
const event=new Interface(['event Transfer(address indexed from,address indexed to,uint256 value)']);
let hashId=0;
const address=CRYPTO_NETWORKS.TRX.token;
s.tron=async()=>({block_header:{raw_data:{number:100}}});
s.rpc=async(_n,m)=>m==='eth_chainId'?'0x38':'0x64';
async function user(n){return db.user.create({data:{email:`${n}@example.invalid`,displayName:n,passwordHash:'unused',wallet:{create:{}}}});}
function incoming(amount,extra={}){return {hash:(++hashId).toString(16).padStart(64,'0'),index:0,amount:new Prisma.Decimal(amount),receivedAt:new Date(),block:101n,raw:{},...extra};}
async function balance(u){return (await db.wallet.findUnique({where:{userId:u.id}})).balance.toString();}
async function main(){
const a=await user('a'),b=await user('b');
const wallet=await s.addWallet({network:'TRX',address,label:'Shared TRC20'});
const [x,y]=await Promise.allSettled([s.create(a.id,'USDT_TRC20',20,25000),s.create(b.id,'USDT_TRC20',20,25000)]);
assert.equal([x,y].filter(r=>r.status==='fulfilled').length,1);
assert.equal([x,y].find(r=>r.status==='rejected').reason.code,'PAYMENT_AMOUNT_BUSY');
const invoice=[x,y].find(r=>r.status==='fulfilled').value;
const owner=invoice.userId===a.id?a:b,other=owner.id===a.id?b:a;
assert.equal(invoice.expectedUsdt.toString(),'20');
assert.equal(invoice.verificationProvider,'CRYPTO_QR');
assert.equal(await db.usdtDepositAllocation.count(),0);
assert.equal((await s.create(owner.id,'USDT_TRC20',20,25000)).id,invoice.id);
// Wrong amount is recorded but never credits; a later correct payment still works.
await s.incoming(wallet,incoming(19));assert.equal(await balance(owner),'0');
assert.equal((await db.depositRequest.findUnique({where:{id:invoice.id}})).status,'WAITING');
assert.equal(await db.outboxEvent.count({where:{aggregateType:'CRYPTO_RECEIPT'}}),1);
assert.equal(await db.outboxEvent.count({where:{aggregateType:'DEPOSIT'}}),0);
// Exercise the actual TRON scanner with a solidified receipt, not just the matcher.
const payment=incoming(20),timestamp=payment.receivedAt.getTime();
const log=event.encodeEventLog(event.getEvent('Transfer'),['0x'+'b'.repeat(40),'0x'+tronHex(address),parseUnits('20',6)]);
s.tron=async(path)=>{
 if(path==='/wallet/getnowblock')return {block_header:{raw_data:{number:100}}};
 if(path==='/walletsolidity/getnowblock')return {block_header:{raw_data:{number:110,timestamp:timestamp+3000}}};
 if(path.startsWith('/v1/accounts/'))return {success:true,data:[{transaction_id:payment.hash}]};
 if(path==='/walletsolidity/gettransactioninfobyid')return {id:payment.hash,blockNumber:101,blockTimeStamp:timestamp,receipt:{result:'SUCCESS'},log:[{address:tronHex(CRYPTO_NETWORKS.TRX.token),topics:log.topics.map(t=>t.slice(2)),data:log.data.slice(2)}]};
 throw Error(path);
};
await s.scanTron({...wallet,scannedBlock:BigInt(timestamp-1000)});
assert.equal(await balance(owner),'500000');
assert.equal((await db.depositRequest.findUnique({where:{id:invoice.id}})).status,'COMPLETED');
await Promise.all([s.incoming(wallet,payment),s.incoming(wallet,payment)]);
assert.equal(await balance(owner),'500000');assert.equal(await db.walletTransaction.count(),1);
assert.equal(await db.outboxEvent.count({where:{aggregateType:'DEPOSIT'}}),1);
assert.equal(await db.outboxEvent.count({where:{aggregateType:'CRYPTO_RECEIPT'}}),2);
const received=await db.outboxEvent.findUnique({where:{id:`telegram-usdt-received-TRX:${payment.hash}:0`}});
assert.ok(received.payload.text.includes('Ví đã nhận 20 USDT'));
assert.ok(received.payload.text.includes(address));
await assert.rejects(s.create(other.id,'USDT_TRC20',20,25000),e=>e.code==='PAYMENT_AMOUNT_BUSY');
console.log('PASS concurrent invoice reservation, integer USDT, TRON scanner, exact-once credit and paid-window protection');
s.tron=async()=>({block_header:{raw_data:{number:100}}});
const next=await s.create(other.id,'USDT_TRC20',25,25000);
await s.incoming(wallet,incoming(25,{receivedAt:new Date(next.expiresAt.getTime()+1000)}));
assert.equal(await balance(other),'0');
// Expired status due to a delayed scanner still credits an on-time transfer.
await db.depositRequest.update({where:{id:next.id},data:{status:'EXPIRED'}});
await s.incoming(wallet,incoming(25));assert.equal(await balance(other),'625000');
// Existing fractional invoices must continue to match their original amount.
const legacy=await db.depositRequest.create({data:{userId:owner.id,publicId:'LEGACY-FRACTIONAL',method:'USDT_TRC20',network:'TRX',destinationAddress:address,receivingWalletId:wallet.id,fromBlock:101n,verificationProvider:'CRYPTO_QR',requestedVnd:750000,usdtRate:25000,expectedUsdt:'30.001234',status:'WAITING',expiresAt:new Date(Date.now()+60000)}});
await s.incoming(wallet,incoming('30.001234'));assert.equal(await balance(owner),'1250000');
// Historical overlapping invoices cannot be guessed or auto-credited.
for(const u of [owner,other])await db.depositRequest.create({data:{userId:u.id,publicId:`COLLISION-${u.id}`,method:'USDT_TRC20',network:'TRX',destinationAddress:address,receivingWalletId:wallet.id,fromBlock:101n,verificationProvider:'CRYPTO_QR',requestedVnd:1000000,usdtRate:25000,expectedUsdt:40,status:'WAITING',expiresAt:new Date(Date.now()+60000)}});
const ambiguous=incoming(40);await s.incoming(wallet,ambiguous);
assert.equal((await db.paymentTransaction.findFirst({where:{txHash:ambiguous.hash}})).depositRequestId,null);
assert.ok(await db.outboxEvent.findUnique({where:{id:`telegram-usdt-received-TRX:${ambiguous.hash}:0`}}));
assert.equal(await balance(owner),'1250000');assert.equal(await balance(other),'625000');
// Reusing the amount after the old invoice window closes is permitted.
await db.depositRequest.updateMany({where:{OR:[{id:invoice.id},{publicId:{startsWith:'COLLISION-'}}]},data:{expiresAt:new Date(Date.now()-1000)}});
const again=await s.create(owner.id,'USDT_TRC20',20,25000);assert.equal(again.expectedUsdt.toString(),'20');
console.log('PASS late transfer held, delayed on-time transfer credited, old fractional invoices preserved, ambiguity held, amount reusable after expiry');
}
main().then(()=>console.log('All round-USDT integration checks passed')).finally(()=>db.$disconnect()).catch(e=>{console.error(e);process.exitCode=1});
