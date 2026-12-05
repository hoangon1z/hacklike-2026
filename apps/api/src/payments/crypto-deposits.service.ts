import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CryptoReceivingWallet, DepositMethod, DepositRequest, Prisma } from '@prisma/client';
import { Interface } from 'ethers';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { WalletsService } from '../wallets/wallets.service';
import { DomainError } from '../shared/domain-error';
import { CRYPTO_NETWORKS, CryptoNetwork, receivingAddress, rpcQuantity, tronHex } from './crypto-networks';
import { AddReceivingWalletDto, UpdateReceivingWalletDto } from './dto/receiving-wallet.dto';

const erc20=new Interface(['event Transfer(address indexed from,address indexed to,uint256 value)']);
const transferTopic=erc20.getEvent('Transfer')!.topicHash;
type ChainLog={address:string;topics:string[];data:string;logIndex:string;transactionHash:string;blockNumber:string;blockHash:string;removed?:boolean};
type ChainBlock={number:string;hash:string;timestamp:string};
type ChainReceipt={status:string;blockHash:string;transactionHash:string;logs:ChainLog[]};
type Incoming={hash:string;index:number;amount:Prisma.Decimal;receivedAt:Date;block:bigint;raw:Prisma.InputJsonObject};

@Injectable()
export class CryptoDepositsService implements OnModuleInit{
 private readonly logger=new Logger(CryptoDepositsService.name);
 constructor(private readonly prisma:PrismaService,private readonly config:ConfigService,private readonly wallets:WalletsService){}
 async onModuleInit(){
   const old=await this.prisma.systemSetting.findUnique({where:{key:'USDT_BEP20_ADDRESS'}});
   if(typeof old?.value==='string'&&old.value){
     try{
       const address=receivingAddress('BSC',old.value);
       if(!await this.prisma.cryptoReceivingWallet.findUnique({where:{network_address:{network:'BSC',address}}}))await this.addWallet({network:'BSC',address,label:'Ví BEP20 đã cấu hình'});
     }catch{this.logger.warn('Existing receiving wallet could not be imported; check the admin wallet pool.');}
   }
   // Preserve already-issued invoices when their receiving address has only one owner.
   const legacy=await this.prisma.depositRequest.findMany({where:{verificationProvider:'BSC_RPC',status:{in:['WAITING','CONFIRMING']}}});
   for(const request of legacy){
     try{
       const wallet=await this.prisma.cryptoReceivingWallet.findUnique({where:{network_address:{network:'BSC',address:request.destinationAddress!.toLowerCase()}}});
       if(!wallet||wallet.assignedUserId!==request.userId)throw new Error('LEGACY_ADDRESS_NOT_EXCLUSIVE');
       const latest=rpcQuantity(await this.rpc<string>('BSC','eth_blockNumber',[]));
       let low=0,high=latest;
       while(low<high){const mid=Math.floor((low+high)/2);const b=await this.rpc<ChainBlock>('BSC','eth_getBlockByNumber',['0x'+mid.toString(16),false]);if(rpcQuantity(b.timestamp)*1000<Math.floor(request.createdAt.getTime()/1000)*1000)low=mid+1;else high=mid;}
       await this.prisma.$transaction(async tx=>{
         await tx.depositRequest.update({where:{id:request.id},data:{verificationProvider:'CRYPTO_QR',receivingWalletId:wallet.id,fromBlock:BigInt(low),status:request.expiresAt>new Date()?'WAITING':'EXPIRED'}});
         await tx.cryptoReceivingWallet.update({where:{id:wallet.id},data:{scannedBlock:wallet.scannedBlock===null||wallet.scannedBlock>BigInt(low)?BigInt(Math.max(0,low-1)):wallet.scannedBlock}});
       });
     }catch{await this.prisma.depositRequest.update({where:{id:request.id},data:{status:'MANUAL_REVIEW'}});this.logger.warn(`Legacy invoice needs review: ${request.publicId}`);}
   }
 }
 async rpc<T>(network:CryptoNetwork,method:string,params:unknown[]):Promise<T>{
   const url=this.config.get<string>(`${network}_RPC_URL`)||CRYPTO_NETWORKS[network].rpc;
   const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw new Error('RPC_UNAVAILABLE');const j=await r.json() as {result:T;error?:unknown};
   if(j.error||j.result===undefined)throw new Error('RPC_UNAVAILABLE');return j.result;
 }
 async tron<T>(path:string,body?:unknown):Promise<T>{
   const base=this.config.get<string>('TRON_API_URL')||CRYPTO_NETWORKS.TRX.rpc;
   const key=this.config.get<string>('TRON_API_KEY');
   const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(key?{'TRON-PRO-API-KEY':key}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw new Error('TRON_API_UNAVAILABLE');return r.json() as Promise<T>;
 }
 async listWallets(){
   const rows=await this.prisma.cryptoReceivingWallet.findMany({orderBy:{createdAt:'asc'},include:{assignedUser:{select:{email:true}},_count:{select:{deposits:true}}}});
   return rows.map(r=>({...r,scannedBlock:r.scannedBlock?.toString()??null}));
 }
 async addWallet(dto:AddReceivingWalletDto){
   let address:string;try{address=receivingAddress(dto.network,dto.address);}catch{throw new DomainError('INVALID_RECEIVING_ADDRESS','payment.invalid_address',422);}
   try{return await this.prisma.cryptoReceivingWallet.create({data:{network:dto.network,address,label:dto.label.trim()}});}
   catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new DomainError('RECEIVING_WALLET_EXISTS','payment.wallet_exists',409);throw e;}
 }
 async updateWallet(id:string,dto:UpdateReceivingWalletDto){
   const current=await this.prisma.cryptoReceivingWallet.findUnique({where:{id}});if(!current)throw new DomainError('WALLET_NOT_FOUND','payment.wallet_not_found',404);
   const r=await this.prisma.cryptoReceivingWallet.update({where:{id},data:{...dto,...(dto.label?{label:dto.label.trim()}:{})}});
   return {...r,scannedBlock:r.scannedBlock?.toString()??null};
 }
 async networks(){
   const rows=await this.prisma.cryptoReceivingWallet.findMany({where:{enabled:true},select:{network:true},distinct:['network']});
   return Object.entries(CRYPTO_NETWORKS).filter(([key])=>rows.some(r=>r.network===key)).map(([network,n])=>({network,label:n.label,method:n.method}));
 }
 async create(userId:string,method:DepositMethod,amount:number,rate:number){
   const entry=Object.entries(CRYPTO_NETWORKS).find(([,n])=>n.method===method);
   if(!entry||!Number.isInteger(amount)||amount<1||amount>1000000||!Number.isFinite(rate)||rate<=0)throw new DomainError('INVALID_PAYMENT_AMOUNT','payment.invalid_amount',422);
   const network=entry[0] as CryptoNetwork,baseAmount=new Prisma.Decimal(amount);
   if(baseAmount.decimalPlaces()>6)throw new DomainError('INVALID_PAYMENT_AMOUNT','payment.invalid_amount',422);
   const requested=baseAmount.mul(rate).toDecimalPlaces(2,Prisma.Decimal.ROUND_DOWN);
   if(requested.lt(50000)||requested.gt(1000000000))throw new DomainError('INVALID_PAYMENT_AMOUNT','payment.invalid_amount',422);
   let head:bigint;
   if(network==='TRX'){const b=await this.tron<{block_header:{raw_data:{number:number}}}>('/wallet/getnowblock',{});if(!Number.isSafeInteger(b.block_header?.raw_data?.number))throw new Error('TRON_INVALID_BLOCK');head=BigInt(b.block_header.raw_data.number);}
   else{if(await this.rpc<string>(network,'eth_chainId',[])!==CRYPTO_NETWORKS[network].chainId)throw new Error('WRONG_CHAIN');head=BigInt(await this.rpc<string>(network,'eth_blockNumber',[]));}
   return this.prisma.$transaction(async tx=>{
     await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'crypto-user:'+userId}))`;
     const wallet=await tx.cryptoReceivingWallet.findFirst({where:{network,enabled:true},orderBy:[{createdAt:'asc'},{id:'asc'}]});
     if(!wallet)throw new DomainError('PAYMENT_METHOD_UNAVAILABLE','payment.method_unavailable',409);
     const active=await tx.depositRequest.findFirst({where:{userId,network,verificationProvider:'CRYPTO_QR',status:{in:['WAITING','CONFIRMING']},expiresAt:{gt:new Date()}}});
     if(active){if(active.requestedVnd.equals(requested))return this.serialize(active);throw new DomainError('ACTIVE_DEPOSIT_EXISTS','payment.active_deposit',409);}
     // Serialize invoice creation on the shared address. Reserve an exact amount
     // until its payment window closes, including already-paid invoices, so a
     // second payment cannot be assigned to another customer's overlapping invoice.
     await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'crypto-allocation:'+network+':'+wallet.address}))`;
     const occupied=await tx.depositRequest.findFirst({where:{network,destinationAddress:wallet.address,expectedUsdt:baseAmount,expiresAt:{gt:new Date()}}});
     if(occupied)throw new DomainError('PAYMENT_AMOUNT_BUSY','payment.amount_busy',409);
     const expected=baseAmount;
     if(wallet.scannedBlock===null)await tx.cryptoReceivingWallet.update({where:{id:wallet.id},data:{scannedBlock:network==='TRX'?BigInt(Date.now()):head}});
     const request=await tx.depositRequest.create({data:{publicId:`DEP-${randomUUID().slice(0,12).toUpperCase()}`,userId,method,status:'WAITING',requestedVnd:requested,usdtRate:rate,expectedUsdt:expected,network,destinationAddress:wallet.address,receivingWalletId:wallet.id,fromBlock:head+1n,verificationProvider:'CRYPTO_QR',expiresAt:new Date(Date.now()+30*60000)}});
     return this.serialize(request);
   });
 }
 serialize<T extends {fromBlock:bigint|null;throughBlock:bigint|null}>(row:T){return {...row,fromBlock:row.fromBlock?.toString()??null,throughBlock:row.throughBlock?.toString()??null};}
 async submitTxId(userId:string,publicId:string,txId:string){
   const request=await this.prisma.depositRequest.findFirst({where:{userId,publicId,verificationProvider:'CRYPTO_TXID'}});
   if(!request)throw new DomainError('DEPOSIT_NOT_FOUND','payment.not_found',404);
   if(!/^(0x)?[a-f0-9]{64}$/i.test(txId))throw new DomainError('INVALID_TXID','payment.invalid_txid',422);
   const bare=txId.replace(/^0x/i,'').toLowerCase(),hash=request.network==='TRX'?bare:'0x'+bare;
   try{return await this.prisma.$transaction(async tx=>{
     await tx.$queryRaw`SELECT id FROM "DepositRequest" WHERE id=${request.id} FOR UPDATE`;
     const current=await tx.depositRequest.findUniqueOrThrow({where:{id:request.id}});
     if(current.submittedTxHash===hash)return this.serialize(current);
     if(!['WAITING','CONFIRMING','EXPIRED'].includes(current.status)||Date.now()>current.expiresAt.getTime()+7*86400000)throw new DomainError('DEPOSIT_NOT_EDITABLE','payment.not_editable',409);
     return this.serialize(await tx.depositRequest.update({where:{id:current.id},data:{submittedTxHash:hash,status:'CONFIRMING',verificationError:null}}));
   });}catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new DomainError('TXID_ALREADY_USED','payment.txid_used',409);throw e;}
 }
 private async invalidClaim(request:DepositRequest,message:string){
   await this.prisma.depositRequest.updateMany({where:{id:request.id,status:'CONFIRMING',submittedTxHash:request.submittedTxHash},data:{status:request.expiresAt>new Date()?'WAITING':'EXPIRED',submittedTxHash:null,verificationError:message}});
 }
 async verifyClaim(request:DepositRequest){
   if(!request.submittedTxHash||!request.network||!request.expectedUsdt)return;
   const network=request.network as CryptoNetwork,config=CRYPTO_NETWORKS[network],hash=request.submittedTxHash;
   let block:bigint,receivedAt:Date,raw:Prisma.InputJsonObject;
   let transfers:Array<{index:number;amount:Prisma.Decimal}>=[];
   if(network==='TRX'){
     const r=await this.tron<{id?:string;blockNumber:number;blockTimeStamp:number;receipt?:{result?:string};log?:Array<{address:string;topics:string[];data:string}>}>('/walletsolidity/gettransactioninfobyid',{value:hash});
     if(!r.id)return;
     const head=await this.tron<{block_header:{raw_data:{number:number}}}>('/walletsolidity/getnowblock',{});
     if(r.id.toLowerCase()!==hash||r.receipt?.result!=='SUCCESS')return this.invalidClaim(request,'Giao dịch không thành công trên mạng TRON.');
     if(!Number.isSafeInteger(r.blockNumber)||r.blockNumber>head.block_header.raw_data.number||!Number.isSafeInteger(r.blockTimeStamp))throw new Error('UNVERIFIED_TRON_RECEIPT');
     block=BigInt(r.blockNumber);receivedAt=new Date(r.blockTimeStamp);raw={receipt:r as unknown as Prisma.InputJsonObject};
     transfers=(r.log??[]).flatMap((log,index)=>{
       if(log.address.toLowerCase()!==tronHex(config.token)||log.topics[0]?.toLowerCase()!==transferTopic.slice(2))return [];
       const parsed=erc20.parseLog({topics:log.topics.map(t=>'0x'+t),data:'0x'+log.data});
       return parsed&&parsed.args.to.toLowerCase().slice(2)===tronHex(request.destinationAddress!)?[{index,amount:new Prisma.Decimal(parsed.args.value.toString()).div(1000000)}]:[];
     });
   }else{
     if(await this.rpc<string>(network,'eth_chainId',[])!==config.chainId)throw new Error('WRONG_CHAIN');
     const r=await this.rpc<ChainReceipt&{blockNumber:string}|null>(network,'eth_getTransactionReceipt',[hash]);
     if(!r)return;
     const [b,final]=await Promise.all([this.rpc<ChainBlock>(network,'eth_getBlockByNumber',[r.blockNumber,false]),this.rpc<ChainBlock>(network,'eth_getBlockByNumber',['finalized',false])]);
     if(!b||!final||BigInt(r.blockNumber)>BigInt(final.number)||r.blockHash.toLowerCase()!==b.hash.toLowerCase())return;
     if(r.transactionHash.toLowerCase()!==hash||r.status!=='0x1')return this.invalidClaim(request,'Giao dịch không thành công trên mạng đã chọn.');
     block=BigInt(r.blockNumber);receivedAt=new Date(rpcQuantity(b.timestamp)*1000);raw={receipt:r as unknown as Prisma.InputJsonObject};
     transfers=r.logs.flatMap(log=>{
       if(log.removed||log.address.toLowerCase()!==config.token)return [];
       const parsed=erc20.parseLog(log);
       return parsed&&parsed.args.to.toLowerCase()===request.destinationAddress?.toLowerCase()?[{index:rpcQuantity(log.logIndex),amount:new Prisma.Decimal(parsed.args.value.toString()).div(new Prisma.Decimal(10).pow(config.decimals))}]:[];
     });
   }
   if(block<request.fromBlock!||receivedAt.getTime()+999<request.createdAt.getTime()||receivedAt>request.expiresAt)return this.invalidClaim(request,'Giao dịch nằm ngoài thời hạn thanh toán của yêu cầu này.');
   const exact=transfers.filter(t=>t.amount.equals(request.expectedUsdt!));
   if(exact.length===0)return this.invalidClaim(request,'Không tìm thấy khoản USDT đúng địa chỉ nhận và số tiền yêu cầu. Hãy kiểm tra mạng và TxID.');
   if(exact.length!==1){await this.prisma.depositRequest.updateMany({where:{id:request.id,status:'CONFIRMING',submittedTxHash:hash},data:{status:'MANUAL_REVIEW',verificationError:'TxID có nhiều khoản chuyển trùng số tiền. Vui lòng liên hệ hỗ trợ để xác nhận người nạp.'}});return;}
   const transfer=exact[0];
   await this.prisma.$transaction(async tx=>{
     await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'crypto:'+network+':'+hash+':'+transfer.index}))`;
     await tx.$queryRaw`SELECT id FROM "DepositRequest" WHERE id=${request.id} FOR UPDATE`;
     const current=await tx.depositRequest.findUniqueOrThrow({where:{id:request.id}});
     if(current.status!=='CONFIRMING'||current.submittedTxHash!==hash)return;
     const payment=await tx.paymentTransaction.findFirst({where:{network,txHash:hash,OR:[{logIndex:transfer.index},{provider:'BINANCE'}]}});
     if(payment?.depositRequestId){await tx.depositRequest.update({where:{id:current.id},data:{status:'MANUAL_REVIEW',verificationError:'Giao dịch đã được xử lý cho một yêu cầu nạp. Vui lòng liên hệ hỗ trợ.'}});return;}
     // A public TxID does not prove ownership: never auto-credit when another
     // invoice could describe this same payment, including historical invoices.
     const candidates=await tx.depositRequest.findMany({where:{userId:{not:current.userId},network,destinationAddress:current.destinationAddress,expectedUsdt:transfer.amount,createdAt:{lte:new Date(receivedAt.getTime()+999)},expiresAt:{gte:receivedAt},AND:[{OR:[{fromBlock:null},{fromBlock:{lte:block}}]},{OR:[{throughBlock:null},{throughBlock:{gte:block}}]}]},select:{id:true},take:1});
     const unique=candidates.length===0;
     const evidence={...raw,address:current.destinationAddress,claimedRequest:current.publicId,ownershipAmbiguous:!unique};
     if(payment)await tx.paymentTransaction.update({where:{id:payment.id},data:{depositRequestId:unique?current.id:null,rawPayload:evidence}});
     else await tx.paymentTransaction.create({data:{provider:'CRYPTO_TXID',externalId:`${network}:${hash}:${transfer.index}`,network,txHash:hash,logIndex:transfer.index,depositRequestId:unique?current.id:null,amount:transfer.amount,receivedAt,rawPayload:evidence}});
     await this.receivedAlert(tx,network,current.destinationAddress!,hash,transfer.index,transfer.amount,receivedAt);
     if(!unique){await tx.depositRequest.update({where:{id:current.id},data:{status:'MANUAL_REVIEW',verificationError:'Có nhiều yêu cầu cùng số tiền trong thời gian giao dịch. Đã xác minh nhận USDT; cần hỗ trợ xác nhận người nạp trước khi cộng tiền.'}});return;}
     await this.wallets.deposit(tx,current.userId,current.requestedVnd,current.id,`deposit:crypto-txid:${current.id}`,'Nạp USDT đã xác minh TxID');
     await tx.depositRequest.update({where:{id:current.id},data:{status:'COMPLETED',creditedVnd:current.requestedVnd,throughBlock:block,verificationError:null}});
     const user=await tx.user.findUnique({where:{id:current.userId},select:{email:true,displayName:true}});
     await tx.outboxEvent.createMany({data:[{id:`telegram-usdt-${current.id}`,aggregateType:'DEPOSIT',aggregateId:current.id,eventType:'TELEGRAM_ADMIN_ALERT',payload:{text:`✅ Đã cộng tiền nạp USDT\nMã: ${current.publicId}\nKhách: ${user?.displayName??current.userId} (${user?.email??'không có email'})\nMạng: ${network}\nĐã nhận: ${transfer.amount} USDT\nĐã cộng ví: ${current.requestedVnd} VND\nTxID: ${hash}`}}],skipDuplicates:true});
   });
 }
 private async receivedAlert(tx:Prisma.TransactionClient,network:CryptoNetwork,address:string,hash:string,index:number,amount:Prisma.Decimal,receivedAt:Date){
   const key=`${network}:${hash}:${index}`;
   await tx.outboxEvent.createMany({data:[{id:`telegram-usdt-received-${key}`,aggregateType:'CRYPTO_RECEIPT',aggregateId:key,eventType:'TELEGRAM_ADMIN_ALERT',payload:{text:`💰 Ví đã nhận ${amount.toFixed()} USDT\nMạng: ${CRYPTO_NETWORKS[network].label}\nVí nhận: ${address}\nThời gian: ${receivedAt.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} (giờ Việt Nam)\nTxID: ${hash}\nĐã xác nhận tiền vào ví trên blockchain. Trạng thái cộng tiền cho khách được thông báo riêng.`}}],skipDuplicates:true});
 }
 async incoming(wallet:CryptoReceivingWallet,incoming:Incoming){
   if(incoming.amount.lte(0)||incoming.amount.gte('1000000000000'))return;
   await this.prisma.$transaction(async tx=>{
     const key=`crypto:${wallet.network}:${incoming.hash}:${incoming.index}`;
     await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
     const duplicate=await tx.paymentTransaction.findFirst({where:{network:wallet.network,txHash:incoming.hash,OR:[{logIndex:incoming.index},{provider:'BINANCE'}]}});
     if(duplicate)return;
     const matches=await tx.depositRequest.findMany({where:{receivingWalletId:wallet.id,verificationProvider:'CRYPTO_QR',expectedUsdt:incoming.amount,fromBlock:{lte:incoming.block},OR:[{throughBlock:null},{throughBlock:{gte:incoming.block}}],createdAt:{lte:new Date(incoming.receivedAt.getTime()+999)},expiresAt:{gte:incoming.receivedAt}},orderBy:{createdAt:'desc'},take:2});
     const request=matches.length===1?matches[0]:null;
     if(request)await tx.$queryRaw`SELECT id FROM "DepositRequest" WHERE id=${request.id} FOR UPDATE`;
     const current=request?await tx.depositRequest.findUniqueOrThrow({where:{id:request.id}}):null;
     const conflict=current?await tx.depositRequest.findFirst({where:{userId:{not:current.userId},network:wallet.network,destinationAddress:wallet.address,expectedUsdt:incoming.amount,createdAt:{lte:new Date(incoming.receivedAt.getTime()+999)},expiresAt:{gte:incoming.receivedAt},AND:[{OR:[{fromBlock:null},{fromBlock:{lte:incoming.block}}]},{OR:[{throughBlock:null},{throughBlock:{gte:incoming.block}}]}]},select:{id:true}}):null;
     const exact=Boolean(!conflict&&current&&['WAITING','CONFIRMING','EXPIRED'].includes(current.status)&&current.expectedUsdt?.equals(incoming.amount));
     await tx.paymentTransaction.create({data:{depositRequestId:exact?current!.id:null,provider:'CRYPTO_QR',externalId:`${wallet.network}:${incoming.hash}:${incoming.index}`,network:wallet.network,txHash:incoming.hash,logIndex:incoming.index,amount:incoming.amount.toDecimalPlaces(8,Prisma.Decimal.ROUND_DOWN),receivedAt:incoming.receivedAt,rawPayload:{...incoming.raw,address:wallet.address,receivingWalletId:wallet.id}}});
     await this.receivedAlert(tx,wallet.network as CryptoNetwork,wallet.address,incoming.hash,incoming.index,incoming.amount,incoming.receivedAt);
     if(!current)return;
     if(conflict){await tx.depositRequest.update({where:{id:current.id},data:{status:'MANUAL_REVIEW',verificationError:'Có yêu cầu của khách khác cùng địa chỉ, số tiền và thời gian. Cần đối soát trước khi cộng tiền.'}});return;}
     if(['COMPLETED','OVERPAID'].includes(current.status)){await tx.depositRequest.update({where:{id:current.id},data:{status:'OVERPAID'}});return;}
     if(!['WAITING','CONFIRMING','EXPIRED'].includes(current.status)||!current.expectedUsdt?.equals(incoming.amount)){
       // Ignore dust for invoice state: anyone can send dust to a public address.
       if(incoming.amount.gte(1)&&['WAITING','CONFIRMING','EXPIRED'].includes(current.status))await tx.depositRequest.update({where:{id:current.id},data:{status:'MANUAL_REVIEW',throughBlock:incoming.block}});
       return;
     }
     await this.wallets.deposit(tx,current.userId,current.requestedVnd,current.id,`deposit:crypto-qr:${current.id}`,'Nạp USDT đã xác minh blockchain');
     await tx.depositRequest.update({where:{id:current.id},data:{status:'COMPLETED',creditedVnd:current.requestedVnd,throughBlock:incoming.block}});
     const user=await tx.user.findUnique({where:{id:current.userId},select:{email:true,displayName:true}});
     await tx.outboxEvent.createMany({data:[{id:`telegram-usdt-${current.id}`,aggregateType:'DEPOSIT',aggregateId:current.id,eventType:'TELEGRAM_ADMIN_ALERT',payload:{text:`✅ Đã cộng tiền nạp USDT\nMã: ${current.publicId}\nKhách: ${user?.displayName??current.userId} (${user?.email??'không có email'})\nMạng: ${wallet.network}\nĐã nhận: ${incoming.amount} USDT\nĐã cộng ví: ${current.requestedVnd} VND\nTxID: ${incoming.hash}`}}],skipDuplicates:true});
   });
 }
 async scanEvm(wallet:CryptoReceivingWallet){
   const network=wallet.network as Exclude<CryptoNetwork,'TRX'>,config=CRYPTO_NETWORKS[network];
   if(await this.rpc<string>(network,'eth_chainId',[])!==config.chainId)throw new Error('WRONG_CHAIN');
   const final=await this.rpc<ChainBlock>(network,'eth_getBlockByNumber',['finalized',false]);
   const until=BigInt(final.number),from=wallet.scannedBlock!+1n,to=from+999n<until?from+999n:until;
   if(to<from)return;
   const logs=await this.rpc<ChainLog[]>(network,'eth_getLogs',[{address:config.token,topics:[transferTopic,null,'0x'+wallet.address.slice(2).padStart(64,'0')],fromBlock:'0x'+from.toString(16),toBlock:'0x'+to.toString(16)}]);
   if(!Array.isArray(logs))throw new Error('INVALID_LOGS');
   for(const log of logs){
     if(log.removed||log.address.toLowerCase()!==config.token||BigInt(log.blockNumber)<from||BigInt(log.blockNumber)>to)throw new Error('INVALID_LOG');
     const [receipt,block]=await Promise.all([this.rpc<ChainReceipt>(network,'eth_getTransactionReceipt',[log.transactionHash]),this.rpc<ChainBlock>(network,'eth_getBlockByNumber',[log.blockNumber,false])]);
     if(!receipt||receipt.status!=='0x1'||receipt.transactionHash.toLowerCase()!==log.transactionHash.toLowerCase()||receipt.blockHash.toLowerCase()!==block.hash.toLowerCase()||log.blockHash.toLowerCase()!==block.hash.toLowerCase())throw new Error('UNVERIFIED_RECEIPT');
     const actual=receipt.logs.find(l=>l.logIndex===log.logIndex&&l.address.toLowerCase()===config.token&&l.data===log.data&&JSON.stringify(l.topics)===JSON.stringify(log.topics));
     if(!actual)throw new Error('LOG_RECEIPT_MISMATCH');
     const parsed=erc20.parseLog(actual);
     if(!parsed||parsed.args.to.toLowerCase()!==wallet.address.toLowerCase())throw new Error('WRONG_RECIPIENT');
     await this.incoming(wallet,{hash:log.transactionHash.toLowerCase(),index:rpcQuantity(log.logIndex),amount:new Prisma.Decimal(parsed.args.value.toString()).div(new Prisma.Decimal(10).pow(config.decimals)),receivedAt:new Date(rpcQuantity(block.timestamp)*1000),block:BigInt(log.blockNumber),raw:{token:config.token,blockHash:block.hash,receipt:receipt as unknown as Prisma.InputJsonObject}});
   }
   await this.prisma.cryptoReceivingWallet.update({where:{id:wallet.id},data:{scannedBlock:to}});
 }
 async scanTron(wallet:CryptoReceivingWallet){
   const head=await this.tron<{block_header:{raw_data:{timestamp:number;number:number}}}>('/walletsolidity/getnowblock',{});
   const until=head.block_header?.raw_data?.timestamp;if(!Number.isSafeInteger(until))throw new Error('INVALID_TRON_HEAD');
   if(BigInt(until)<wallet.scannedBlock!)return;
   let fingerprint:string|undefined;
   const seen=new Set<string>();
   for(let page=0;page<20;page++){
     const params=new URLSearchParams({only_confirmed:'true',only_to:'true',contract_address:CRYPTO_NETWORKS.TRX.token,limit:'200',order_by:'block_timestamp,asc',min_timestamp:String(wallet.scannedBlock),max_timestamp:String(until),...(fingerprint?{fingerprint}:{})});
     const result=await this.tron<{success:boolean;data:Array<{transaction_id:string}>;meta?:{fingerprint?:string}}>(`/v1/accounts/${wallet.address}/transactions/trc20?${params}`);
     if(result.success!==true||!Array.isArray(result.data))throw new Error('INVALID_TRON_HISTORY');
     for(const row of result.data){
       if(seen.has(row.transaction_id))continue;seen.add(row.transaction_id);
       if(!/^[a-f0-9]{64}$/i.test(row.transaction_id))throw new Error('INVALID_TRON_HASH');
       const receipt=await this.tron<{id:string;blockNumber:number;blockTimeStamp:number;receipt?:{result?:string};log?:Array<{address:string;topics:string[];data:string}>}>('/walletsolidity/gettransactioninfobyid',{value:row.transaction_id});
       if(receipt.id!==row.transaction_id||receipt.receipt?.result!=='SUCCESS'||!Number.isSafeInteger(receipt.blockNumber)||receipt.blockNumber>head.block_header.raw_data.number||!Number.isSafeInteger(receipt.blockTimeStamp))throw new Error('UNVERIFIED_TRON_RECEIPT');
       for(const [index,log] of (receipt.log??[]).entries()){
         if(log.address.toLowerCase()!==tronHex(CRYPTO_NETWORKS.TRX.token)||log.topics[0]?.toLowerCase()!==transferTopic.slice(2))continue;
         const parsed=erc20.parseLog({topics:log.topics.map(t=>'0x'+t),data:'0x'+log.data});
         if(!parsed||parsed.args.to.toLowerCase().slice(2)!==tronHex(wallet.address))continue;
         await this.incoming(wallet,{hash:row.transaction_id.toLowerCase(),index,amount:new Prisma.Decimal(parsed.args.value.toString()).div(1000000),receivedAt:new Date(receipt.blockTimeStamp),block:BigInt(receipt.blockNumber),raw:{token:CRYPTO_NETWORKS.TRX.token,receipt:receipt as unknown as Prisma.InputJsonObject}});
       }
     }
     fingerprint=result.meta?.fingerprint;
     if(!fingerprint){await this.prisma.cryptoReceivingWallet.update({where:{id:wallet.id},data:{scannedBlock:BigInt(until)}});return;}
   }
   throw new Error('TRON_HISTORY_PAGE_LIMIT');
 }
 async reconcile(){
   const claims=await this.prisma.depositRequest.findMany({where:{verificationProvider:'CRYPTO_TXID',status:'CONFIRMING',submittedTxHash:{not:null}},orderBy:{updatedAt:'asc'},take:100});
   let claimFailed=0;
   for(const request of claims){try{await this.verifyClaim(request);}catch{claimFailed++;this.logger.warn(`TxID verification retry: ${request.publicId}`);}finally{await this.prisma.depositRequest.updateMany({where:{id:request.id,status:'CONFIRMING'},data:{updatedAt:new Date()}});}}
   const rows=await this.prisma.cryptoReceivingWallet.findMany({where:{enabled:true},orderBy:[{checkedAt:{sort:'asc',nulls:'first'}},{id:'asc'}],take:100});
   let failed=0;
   for(const wallet of rows){let error:string|null=null;try{
     if(wallet.scannedBlock===null){
       const network=wallet.network as CryptoNetwork;
       let cursor:bigint;
       if(network==='TRX'){
         const head=await this.tron<{block_header:{raw_data:{timestamp:number}}}>('/walletsolidity/getnowblock',{});
         const timestamp=head.block_header?.raw_data?.timestamp;
         if(!Number.isSafeInteger(timestamp))throw new Error('INVALID_TRON_HEAD');
         cursor=BigInt(timestamp);
       }else{
         if(await this.rpc<string>(network,'eth_chainId',[])!==CRYPTO_NETWORKS[network].chainId)throw new Error('WRONG_CHAIN');
         const head=await this.rpc<ChainBlock>(network,'eth_getBlockByNumber',['finalized',false]);
         cursor=BigInt(head.number);
       }
       // Compare-and-set: invoice creation may initialize the cursor concurrently.
       await this.prisma.cryptoReceivingWallet.updateMany({where:{id:wallet.id,scannedBlock:null},data:{scannedBlock:cursor}});
     }else if(wallet.network==='TRX')await this.scanTron(wallet);else await this.scanEvm(wallet);
   }catch(e){failed++;error=e instanceof Error?e.message:'SCAN_FAILED';this.logger.warn(`Crypto scan retry: ${wallet.id} (${wallet.network})`);}finally{await this.prisma.cryptoReceivingWallet.update({where:{id:wallet.id},data:{checkedAt:new Date(),lastError:error}});}}
   await this.prisma.depositRequest.updateMany({where:{verificationProvider:'CRYPTO_QR',status:'WAITING',expiresAt:{lt:new Date()}},data:{status:'EXPIRED'}});
   await this.prisma.depositRequest.updateMany({where:{verificationProvider:'CRYPTO_TXID',status:'WAITING',expiresAt:{lt:new Date()}},data:{status:'EXPIRED'}});
   return {checked:rows.length+claims.length,failed:failed+claimFailed};
 }
}
