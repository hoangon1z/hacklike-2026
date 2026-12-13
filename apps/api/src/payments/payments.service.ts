import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DepositMethod, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { WalletsService } from '../wallets/wallets.service';
import { DomainError } from '../shared/domain-error';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { matchesSepayBank, sepayDepositAccounts, sepayAccounts, sepayConfigured, SepayBankAccount } from './sepay-config';
import { sepayDepositAlert } from './sepay-deposit-alert';
import { CryptoDepositsService } from './crypto-deposits.service';
import { userVisibleDepositWhere } from '../shared/user-history-retention';
import { formatDepositTransferContent, pickMatchingDepositCandidate } from './deposit-transfer-content';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma:PrismaService,private readonly wallets:WalletsService,private readonly config:ConfigService,private readonly crypto:CryptoDepositsService){}
  private async settings(){const rows=await this.prisma.systemSetting.findMany({where:{key:{in:['USDT_RATE','BANKING_ENABLED','USDT_BEP20_ENABLED','USDT_BEP20_ADDRESS']}}});return Object.fromEntries(rows.map(x=>[x.key,x.value]));}
  async create(userId:string,dto:CreateDepositDto){
    const settings=await this.settings();
    const bankingReady=sepayConfigured(this.config)&&settings.BANKING_ENABLED===true;
    if(dto.method!==DepositMethod.BANKING){
      if(settings.USDT_BEP20_ENABLED!==true)throw new DomainError('PAYMENT_METHOD_UNAVAILABLE','payment.method_unavailable',409);
      return this.crypto.create(userId,dto.method,dto.amountUsdt??NaN,Number(settings.USDT_RATE??0));
    }
    if(typeof dto.amountVnd!=='number'||!Number.isInteger(dto.amountVnd)||dto.amountVnd<50000||dto.amountVnd>1000000000)throw new DomainError('INVALID_PAYMENT_AMOUNT','payment.invalid_amount',422);
    if(dto.method===DepositMethod.BANKING&&!bankingReady) throw new DomainError('PAYMENT_METHOD_UNAVAILABLE','payment.method_unavailable',409);
    const accounts=sepayDepositAccounts(this.config);
    const bank=dto.method===DepositMethod.BANKING
      ? (dto.bankAccountId?accounts.find(account=>account.id===dto.bankAccountId):accounts.length===1?accounts[0]:undefined)
      : undefined;
    if(dto.method===DepositMethod.BANKING&&!bank)throw new DomainError('BANK_ACCOUNT_REQUIRED','payment.bank_account_required',422);
    const user=await this.prisma.user.findUnique({where:{id:userId},select:{displayName:true,email:true}});
    const code=formatDepositTransferContent(user?.displayName,user?.email);
    return this.prisma.depositRequest.create({data:{publicId:`DEP-${randomUUID().slice(0,8).toUpperCase()}`,userId,method:dto.method,status:'WAITING',requestedVnd:dto.amountVnd,paymentCode:code,banking:bank?{...bank}:Prisma.DbNull,expiresAt:new Date(Date.now()+30*60_000)}});
  }
  async list(userId:string){
    const requests=await this.prisma.depositRequest.findMany({where:{userId,...userVisibleDepositWhere()},orderBy:{createdAt:'desc'},take:50});
    const bonuses=await this.prisma.walletTransaction.groupBy({by:['referenceId'],where:{wallet:{userId},type:'DEPOSIT_BONUS',referenceType:'DEPOSIT',referenceId:{in:requests.map(r=>r.id)}},_sum:{amount:true}});
    const amounts=new Map(bonuses.map(row=>[row.referenceId,String(row._sum.amount??0)]));
    return requests.map(r=>({...this.crypto.serialize(r),bonusVnd:amounts.get(r.id)??'0'}));
  }
  async processSepay(payload:Record<string,unknown>){
    const externalId=String(payload.id??payload.transactionId??'');
    const content=[payload.code,payload.content,payload.description].filter(x=>typeof x==='string').join(' ');
    let amount:Prisma.Decimal;
    try{amount=new Prisma.Decimal(String(payload.transferAmount??payload.amountIn??payload.amount??'0'));}catch{throw new DomainError('INVALID_WEBHOOK','payment.invalid_webhook',422);}
    if(!externalId||!amount.isFinite()||amount.lte(0))throw new DomainError('INVALID_WEBHOOK','payment.invalid_webhook',422);
    if(payload.transferType!=='in')return {matched:false};
    const accounts=sepayAccounts(this.config);
    const receivingBank=accounts.find(account=>matchesSepayBank(account,payload.accountNumber,payload.gateway,payload.subAccount));
    if(!receivingBank)return {matched:false};
    const legacyMatch=content.toUpperCase().match(/SVN[A-F0-9]{10}/)?.[0];
    return this.prisma.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'sepay:'+externalId}))`;
      const existing=await tx.paymentTransaction.findUnique({where:{provider_externalId:{provider:'SEPAY',externalId}}});
      if(existing)return {matched:Boolean(existing.depositRequestId),duplicate:true};
      let found=legacyMatch?await tx.depositRequest.findFirst({where:{paymentCode:legacyMatch},orderBy:{createdAt:'desc'}}):null;
      if(!found){
        const recentWindow=new Date(Date.now()-24*60*60*1000);
        const candidates=await tx.depositRequest.findMany({
          where:{method:'BANKING',status:{notIn:['REJECTED','MANUAL_REVIEW','COMPLETED','OVERPAID']},createdAt:{gte:recentWindow},paymentCode:{not:null}},
          orderBy:{createdAt:'desc'},
          take:200,
        });
        const bankMatchedCandidates=candidates.filter(candidate=>{
          const snap=candidate.banking as SepayBankAccount|null|undefined;
          return snap?matchesSepayBank(snap,payload.accountNumber,payload.gateway,payload.subAccount):accounts.length===1;
        });
        found=pickMatchingDepositCandidate(bankMatchedCandidates,content,amount);
      }
      if(found)await tx.$queryRaw`SELECT id FROM "DepositRequest" WHERE id = ${found.id} FOR UPDATE`;
      const deposit=found?await tx.depositRequest.findUnique({where:{id:found.id}}):null;
      const snapshot=deposit?.banking as SepayBankAccount|null|undefined;
      const bankMatches=snapshot?matchesSepayBank(snapshot,payload.accountNumber,payload.gateway,payload.subAccount):accounts.length===1;
      if(amount.lt(50000)||!deposit||deposit.method!=='BANKING'||!bankMatches||['REJECTED','MANUAL_REVIEW','COMPLETED','OVERPAID'].includes(deposit.status)){
        await tx.paymentTransaction.create({data:{provider:'SEPAY',externalId,amount,rawPayload:payload as Prisma.InputJsonObject,receivedAt:new Date()}});
        return {matched:false};
      }
      await tx.paymentTransaction.create({data:{depositRequestId:deposit.id,provider:'SEPAY',externalId,amount,rawPayload:payload as Prisma.InputJsonObject,receivedAt:new Date()}});
      const previous=deposit.creditedVnd??new Prisma.Decimal(0),remaining=Prisma.Decimal.max(deposit.requestedVnd.sub(previous),0),creditedNow=Prisma.Decimal.min(amount,remaining),creditedTotal=previous.add(creditedNow);
      if(creditedNow.gt(0))await this.wallets.deposit(tx,deposit.userId,creditedNow,deposit.id,`deposit:sepay:${externalId}`,'Nạp tiền qua chuyển khoản');
      const totalReceived=(await tx.paymentTransaction.aggregate({_sum:{amount:true},where:{depositRequestId:deposit.id,provider:'SEPAY'}}))._sum.amount??new Prisma.Decimal(0);
      await tx.depositRequest.update({where:{id:deposit.id},data:{status:creditedTotal.lt(deposit.requestedVnd)?'UNDERPAID':totalReceived.gt(deposit.requestedVnd)?'OVERPAID':'COMPLETED',creditedVnd:creditedTotal}});
      if(creditedNow.gt(0))await tx.outboxEvent.createMany({data:[{
        id:`telegram-sepay-${externalId}`,aggregateType:'DEPOSIT',aggregateId:deposit.id,eventType:'TELEGRAM_ADMIN_ALERT',
        payload:{target:'banking',text:sepayDepositAlert(payload,amount,snapshot??receivingBank)},
      }],skipDuplicates:true});
      return {matched:true,duplicate:false};
    });
  }
}
