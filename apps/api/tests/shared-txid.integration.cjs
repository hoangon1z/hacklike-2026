require('reflect-metadata');
const assert=require('node:assert/strict');
const {PrismaClient,Prisma}=require('@prisma/client');
const {Interface,parseUnits}=require('ethers');
const {CryptoDepositsService}=require('../dist/payments/crypto-deposits.service');
const {WalletsService}=require('../dist/wallets/wallets.service');
const {CRYPTO_NETWORKS}=require('../dist/payments/crypto-networks');
assert.equal(new URL(process.env.DATABASE_URL).hostname,'hacklike-shared-txid-db');
const p=new PrismaClient(),s=new CryptoDepositsService(p,{get:()=>undefined},new WalletsService());
const token=new Interface(['event Transfer(address indexed from,address indexed to,uint256 value)']);
const address='0x'+'a'.repeat(40),from='0x'+'b'.repeat(40),blockHash='0x'+'c'.repeat(64),receipts=new Map();
let serial=0,final=200;const now=Math.floor(Date.now()/1000);
s.rpc=async(network,method,args)=>{
 if(method==='eth_chainId')return CRYPTO_NETWORKS[network].chainId;
 if(method==='eth_blockNumber')return '0x64';
 if(method==='eth_getTransactionReceipt')return receipts.get(args[0])??null;
 if(method==='eth_getBlockByNumber')return args[0]==='finalized'?{number:'0x'+final.toString(16)}:{hash:blockHash,number:'0x65',timestamp:'0x'+(now+20).toString(16)};
 throw Error('Unexpected method');
};
function transfer(network,amount,options={}){
 const hash='0x'+(++serial).toString(16).padStart(64,'0'),cfg=CRYPTO_NETWORKS[network];
 const log=token.encodeEventLog(token.getEvent('Transfer'),[from,options.to??address,parseUnits(String(amount),cfg.decimals)]);
 receipts.set(hash,{status:options.status??'0x1',transactionHash:hash,blockHash,blockNumber:options.block??'0x65',logs:[{...log,address:options.token??cfg.token,logIndex:'0x3'}]});
 return hash;
}
async function submit(user,req,hash){return p.depositRequest.findUnique({where:{id:(await s.submitTxId(user.id,req.publicId,hash)).id}});}
async function main(){
 const [a,b]=await Promise.all(['a','b'].map(n=>p.user.create({data:{email:`shared-${n}@example.invalid`,displayName:n,passwordHash:'unused',wallet:{create:{}}}})));
 await s.addWallet({network:'BSC',address,label:'One shared receiving wallet'});
 const [ra,rb]=await Promise.all([s.create(a.id,'USDT_BEP20',10,25000),s.create(b.id,'USDT_BEP20',10,25000)]);
 assert.equal(ra.destinationAddress,rb.destinationAddress);
 assert.equal((await p.cryptoReceivingWallet.findFirst()).assignedUserId,null);
 await assert.rejects(()=>s.create(a.id,'USDT_BEP20',10.1,25000),e=>e.code==='INVALID_PAYMENT_AMOUNT');
 const amb=transfer('BSC',10),claim=await submit(a,ra,amb);
 await assert.rejects(()=>s.submitTxId(b.id,rb.publicId,amb),e=>e.code==='TXID_ALREADY_USED');
 await assert.rejects(()=>s.submitTxId(b.id,ra.publicId,amb),e=>e.code==='DEPOSIT_NOT_FOUND');
 await s.verifyClaim(claim);
 assert.equal((await p.depositRequest.findUnique({where:{id:ra.id}})).status,'MANUAL_REVIEW');
 assert.equal(await p.walletTransaction.count(),0);
 assert.equal((await p.paymentTransaction.findFirst()).depositRequestId,null);
 console.log('PASS one wallet serves multiple users, exact integer amounts, ownership validation, duplicate TxID rejected and ambiguous public TxID never auto-credits');
 for(const [network,method,amount] of [['BSC','USDT_BEP20',11],['ETH','USDT_ERC20',12],['POLYGON','USDT_POLYGON',13]]){
   if(network!=='BSC')await s.addWallet({network,address,label:network});
   const user=network==='BSC'?a:b,req=await s.create(user.id,method,amount,25000),hash=transfer(network,amount);
   const current=await submit(user,req,hash);
   final=100;await s.verifyClaim(current);assert.equal((await p.depositRequest.findUnique({where:{id:req.id}})).status,'CONFIRMING');final=200;
   await Promise.all([s.verifyClaim(current),s.verifyClaim(current)]);
   assert.equal((await p.depositRequest.findUnique({where:{id:req.id}})).creditedVnd.toString(),String(amount*25000));
 }
 assert.equal(await p.walletTransaction.count(),3);
 console.log('PASS finalized BEP20, Ethereum, Polygon receipts and concurrent verification credit each invoice exactly once');
 const wrong=await s.create(a.id,'USDT_BEP20',14,25000);
 for(const options of [{token:from},{to:from},{status:'0x0'},{block:'0x63'}]){
   const hash=transfer('BSC',14,options),current=await submit(a,wrong,hash);await s.verifyClaim(current);
   const row=await p.depositRequest.findUnique({where:{id:wrong.id}});assert.equal(row.status,'WAITING');assert.equal(row.submittedTxHash,null);assert.ok(row.verificationError);
 }
 const pending='0x'+'e'.repeat(64);await s.verifyClaim(await submit(a,wrong,pending));
 assert.equal((await p.depositRequest.findUnique({where:{id:wrong.id}})).status,'CONFIRMING');
 const valid=transfer('BSC',14);await s.verifyClaim(await submit(a,wrong,valid));
 assert.equal(await p.walletTransaction.count(),4);
 console.log('PASS wrong token/recipient/failed/historical transaction never credits, pending receipt retries, customer can correct TxID');
 const trxAddress=CRYPTO_NETWORKS.TRX.token;await s.addWallet({network:'TRX',address:trxAddress,label:'Test-only TRON receiving address'});
 const h='f'.repeat(64);
 s.tron=async(path)=>path==='/wallet/getnowblock'?{block_header:{raw_data:{number:100}}}:path==='/walletsolidity/getnowblock'?{block_header:{raw_data:{number:200}}}:{id:h,blockNumber:101,blockTimeStamp:(now+20)*1000,receipt:{result:'SUCCESS'},log:[{address:'a614f803b6fd780986a42c78ec9c7f77e6ded13c',topics:[token.getEvent('Transfer').topicHash.slice(2),'0'.repeat(24)+from.slice(2),'0'.repeat(24)+'a614f803b6fd780986a42c78ec9c7f77e6ded13c'],data:parseUnits('15',6).toString(16).padStart(64,'0')}]};
 const tr=await s.create(b.id,'USDT_TRC20',15,25000);await s.verifyClaim(await submit(b,tr,h));
 assert.equal((await p.depositRequest.findUnique({where:{id:tr.id}})).status,'COMPLETED');assert.equal(await p.walletTransaction.count(),5);
 console.log('PASS confirmed TRC20 receipt, correct USDT decimals and no wallet connection/signature required');
 const w=await p.cryptoReceivingWallet.findFirst({where:{network:'BSC'}});
 const legacyWallet=await p.cryptoReceivingWallet.update({where:{id:w.id},data:{assignedUserId:b.id,scannedBlock:100n}});
 await p.depositRequest.create({data:{publicId:'LEGACY-QR-COLLISION',userId:b.id,method:'USDT_BEP20',network:'BSC',destinationAddress:address,receivingWalletId:w.id,fromBlock:101n,verificationProvider:'CRYPTO_QR',requestedVnd:400000,usdtRate:25000,expectedUsdt:16,status:'WAITING',expiresAt:new Date(Date.now()+60000)}});
 const fresh=await s.create(a.id,'USDT_BEP20',16,25000),same=transfer('BSC',16);
 await s.incoming(legacyWallet,{hash:same,index:3,amount:new Prisma.Decimal(16),block:101n,receivedAt:new Date((now+20)*1000),raw:{}});
 await s.verifyClaim(await submit(a,fresh,same));
 assert.equal(await p.walletTransaction.count(),5);
 assert.equal((await p.depositRequest.findUnique({where:{id:fresh.id}})).status,'MANUAL_REVIEW');
 assert.equal((await p.depositRequest.findUnique({where:{publicId:'LEGACY-QR-COLLISION'}})).status,'MANUAL_REVIEW');
 console.log('PASS shared invoices work with previously assigned wallets; legacy scanner cannot steal or auto-credit a colliding shared payment');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>p.$disconnect());
