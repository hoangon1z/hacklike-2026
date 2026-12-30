import { lockCatalog, priceHistory, safeRate } from './pricing';
import { DomainError } from '../shared/domain-error';
import { Injectable } from '@nestjs/common';
import { Prisma, ServicePricingMode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ProviderService } from '../provider/provider.service';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService, private readonly provider: ProviderService) {}
  async publicList() {
    const rows = await this.prisma.service.findMany({ where: { adminEnabled: true, providerEnabled: true, systemEnabled: true, category: { enabled: true } }, select: {
      id:true, providerName:true, displayName:true, sellingRate:true, providerType:true, description:true,
      providerDescription:true, min:true, max:true, refill:true, category:{select:{name:true}}
    }, orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }] });
    // Group reaction variants by source name without exposing that name.
    const families = new Map<string,string>();
    const suffix = /\(\s*(like|love|care|haha|wow|sad|angry)\s*\)\s*$/i;
    return rows.map(({providerName,providerDescription,...row})=>{
      const service = {...row,providerDescription:row.description ?? providerDescription};
      if (/telegram\s+cảm\s+xúc\s+tin\s+nhắn/i.test(providerName)) {
        if (/\bsv\s*66\b|yêu\s*thích|cười|tym|pháo\s*hoa/i.test(providerName)) return {...service,reactionCode:'telegram-positive'};
        if (/\bsv\s*65\b|chán\s*ghét|cứt|nôn/i.test(providerName)) return {...service,reactionCode:'telegram-negative'};
      }
      const reactionCode = /chọn cảm xúc/i.test(providerName) && providerName.match(suffix)?.[1].toLowerCase();
      if (!reactionCode) return service;
      const family = providerName.replace(suffix,'').trim().toLowerCase();
      if (!families.has(family)) families.set(family,row.id);
      return {...service,reactionCode,reactionGroup:families.get(family)};
    });
  }
  calculateSellingRate(rate: Prisma.Decimal, mode: ServicePricingMode, markup: Prisma.Decimal) {
    if (mode === 'FIXED_PRICE') return markup;
    if (mode === 'FIXED_MARKUP') return rate.add(markup);
    return rate.mul(new Prisma.Decimal(1).add(markup.div(100)));
  }
  isSellingRateSafe(providerRate: Prisma.Decimal, sellingRate: Prisma.Decimal, minimumMarginPercent: Prisma.Decimal) {
    return safeRate(providerRate,sellingRate,minimumMarginPercent);
  }
  private providerBoolean(value:boolean|number|string){return value===true||value===1||String(value).toLowerCase()==='true'||String(value)==='1'}
  async syncFromProvider() {
    try {
      return await this.prisma.$transaction(async tx => {
        await lockCatalog(tx);
        const remote = await this.provider.services();
        const invalid = () => new DomainError('INVALID_CATALOG','service.invalid_catalog',422);
        if (!Array.isArray(remote) || !remote.length) throw invalid();
        const seen = new Set<string>();
        for (const item of remote) {
          const id = String(item?.service);
          if (!/^[1-9]\d*$/.test(id) || seen.has(id) || typeof item.name !== 'string' || !item.name.trim()
            || typeof item.category !== 'string' || !item.category.trim()
            || !/^\d+(\.\d+)?$/.test(String(item.rate)) || !(Number(item.rate)>0)
            || ![item.min,item.max].every(n => /^[1-9]\d*$/.test(String(n)) && Number(n)<=2147483647)
            || Number(item.min)>Number(item.max)) throw invalid();
          seen.add(id);
        }
        const rows = await tx.service.findMany();
        const existing = new Map(rows.map(s=>[s.providerServiceId,s]));
        const enabled = rows.filter(s=>s.providerEnabled);
        const missing = enabled.filter(s=>!seen.has(s.providerServiceId));
        if (missing.length > enabled.length * 0.15) throw new DomainError('INCOMPLETE_CATALOG','service.incomplete_catalog',409);
        const settings = await tx.systemSetting.findMany({where:{key:{in:['DEFAULT_MARKUP_PERCENT','MINIMUM_SAFE_MARGIN_PERCENT','PROVIDER_RATE_MULTIPLIER']}}});
        const values = Object.fromEntries(settings.map(s=>[s.key,s.value]));
        const setting = (key:string, fallback:number) => {
          const n = Number(values[key] ?? fallback);
          if (!Number.isFinite(n) || n<0) throw invalid();
          return new Prisma.Decimal(n);
        };
        const multiplier = setting('PROVIDER_RATE_MULTIPLIER',25000);
        const markupValue = setting('DEFAULT_MARKUP_PERCENT',20);
        const minimumSafeMargin = setting('MINIMUM_SAFE_MARGIN_PERCENT',2);
        const categories = new Map<string,string>();
        const history: Prisma.ServicePriceHistoryCreateManyInput[] = [];
        const additions: Prisma.ServiceCreateManyInput[] = [];
        let paused=0, increased=0, decreased=0;
        for (const item of remote) {
          const providerServiceId = String(item.service);
          const slug = item.category.toLowerCase().replace(/[^a-z0-9]+/g,'-');
          if (!categories.has(slug)) {
            const category = await tx.serviceCategory.upsert({where:{slug},create:{slug,name:item.category},update:{name:item.category}});
            categories.set(slug,category.id);
          }
          const data = { categoryId:categories.get(slug)!, providerName:item.name, providerType:item.type ?? 'Default',
            providerDescription:typeof item.desc==='string'?item.desc:null, min:Number(item.min), max:Number(item.max),
            refill:this.providerBoolean(item.refill), providerEnabled:true };
          const providerRate = new Prisma.Decimal(item.rate).mul(multiplier).toDecimalPlaces(6);
          if (!providerRate.gt(0)) throw invalid();
          const row = existing.get(providerServiceId);
          const sellingRate = this.calculateSellingRate(providerRate,row?.pricingMode ?? 'PERCENTAGE',row?.markupValue ?? markupValue).toDecimalPlaces(6);
          if (!row) {
            additions.push({...data,providerServiceId,displayName:item.name,providerRate,sellingRate,markupValue,minimumSafeMargin,
              adminEnabled:false,systemEnabled:safeRate(providerRate,sellingRate,minimumSafeMargin)});
            continue;
          }
          const costChanged = !row.providerRate.eq(providerRate);
          const systemEnabled = row.systemEnabled && row.providerEnabled && providerRate.lte(row.providerRate.mul('1.2'))
            && safeRate(providerRate,sellingRate,row.minimumSafeMargin);
          if (!systemEnabled && row.systemEnabled) paused++;
          if (costChanged) providerRate.gt(row.providerRate) ? increased++ : decreased++;
          if (costChanged || !sellingRate.eq(row.sellingRate))
            history.push(priceHistory(row,providerRate,sellingRate,'PROVIDER_SYNC'));
          else if (systemEnabled===row.systemEnabled && Object.entries(data).every(([k,v])=>row[k as keyof typeof data]===v)) continue;
          await tx.service.update({where:{id:row.id},data:{...data,providerRate,sellingRate,systemEnabled,
            ...(costChanged?{previousProviderRate:row.providerRate}:{})}});
        }
        if (history.length) await tx.servicePriceHistory.createMany({data:history});
        if (additions.length) await tx.service.createMany({data:additions});
        if (missing.length) await tx.service.updateMany({where:{id:{in:missing.map(s=>s.id)}},data:{providerEnabled:false}});
        const value = {total:remote.length,changed:history.length,added:additions.length,missing:missing.length,paused,increased,decreased};
        const key = 'CATALOG_SUCCESS';
        await tx.systemSetting.upsert({where:{key},create:{key,value},update:{value,updatedAt:new Date()}});
        return value;
      },{timeout:120_000,maxWait:5000});
    } catch(error) {
      if (error instanceof DomainError && error.code==='CATALOG_BUSY') throw error;
      const key='CATALOG_FAILURE';
      const value=error instanceof DomainError ? error.code : 'SYNC_FAILED';
      await this.prisma.systemSetting.upsert({where:{key},create:{key,value},update:{value,updatedAt:new Date()}}).catch(()=>undefined);
      throw error;
    }
  }
}
