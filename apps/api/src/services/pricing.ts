import { Prisma, Service } from '@prisma/client';
import { DomainError } from '../shared/domain-error';

export function safeRate(cost: Prisma.Decimal, price: Prisma.Decimal, minimum = new Prisma.Decimal(0)) {
  return cost.isFinite() && cost.gt(0) && minimum.gte(0) && price.isFinite()
    && price.gte(cost.mul(minimum.div(100).add(1)));
}

// Serialize catalog writers across HTTP requests and BullMQ workers.
export async function lockCatalog(tx: Prisma.TransactionClient) {
  const [result] = await tx.$queryRaw<{locked:boolean}[]>`SELECT pg_try_advisory_xact_lock(431026) AS locked`;
  if (!result.locked) throw new DomainError('CATALOG_BUSY','service.busy',409);
}

export function priceHistory(row: Service, newProviderRate: Prisma.Decimal, newSellingRate: Prisma.Decimal, source: string) {
  return { serviceId: row.id, oldProviderRate: row.providerRate, newProviderRate,
    oldSellingRate: row.sellingRate, newSellingRate, source,
    previousConfig: { pricingMode: row.pricingMode, markupValue: row.markupValue.toString(),
      minimumSafeMargin: row.minimumSafeMargin.toString() } };
}

export async function freshCatalog(tx: Pick<Prisma.TransactionClient,'systemSetting'>) {
  const last = await tx.systemSetting.findUnique({where:{key:'CATALOG_SUCCESS'}});
  return !!last && Date.now() - last.updatedAt.getTime() < 30 * 60_000;
}
