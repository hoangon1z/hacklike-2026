import { Prisma } from "@prisma/client";
export const DEPOSIT_PROMOTION_KEYS = {
  enabled: "DEPOSIT_PROMOTION_ENABLED",
  days: "DEPOSIT_PROMOTION_DAYS",
  percent: "DEPOSIT_PROMOTION_PERCENT",
} as const;
export const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh";
export function depositPromotion(
  values: Record<string, unknown>,
  now = new Date(),
) {
  const days = values[DEPOSIT_PROMOTION_KEYS.days] ?? 3,
    percent = values[DEPOSIT_PROMOTION_KEYS.percent] ?? 5;
  const valid =
    typeof days === "number" &&
    Number.isInteger(days) &&
    days >= 1 &&
    days <= 31 &&
    typeof percent === "number" &&
    Number.isFinite(percent) &&
    percent >= 0 &&
    percent <= 100 &&
    new Prisma.Decimal(percent).decimalPlaces() <= 2;
  const enabled = values[DEPOSIT_PROMOTION_KEYS.enabled] === true && valid;
  const vietnam = new Date(now.getTime() + 7 * 3600000);
  return {
    enabled,
    days: valid ? (days as number) : 3,
    percent: valid ? (percent as number) : 5,
    active:
      enabled &&
      Number.isFinite(now.getTime()) &&
      vietnam.getUTCDate() <= (days as number) &&
      Number(percent) > 0,
    timezone: VIETNAM_TIMEZONE,
    serverTime: now.toISOString(),
  };
}
export function depositBonus(
  amount: Prisma.Decimal,
  promotion: ReturnType<typeof depositPromotion>,
) {
  return promotion.active
    ? amount
        .mul(promotion.percent)
        .div(100)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN)
    : new Prisma.Decimal(0);
}
