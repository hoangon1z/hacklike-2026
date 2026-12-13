import { OrderStatus, Prisma } from '@prisma/client';

export const USER_HISTORY_RETENTION_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns the cutoff timestamp for user-visible history (15 days ago).
 * Records older than this timestamp are hidden from regular users,
 * while remaining intact in the database for admin visibility.
 */
export function getUserHistoryCutoffDate(
  now: Date = new Date(),
  days: number = USER_HISTORY_RETENTION_DAYS,
): Date {
  return new Date(now.getTime() - days * DAY_MS);
}

/**
 * Prisma where filter for orders visible to a regular user.
 * Keeps orders created within the last 15 days, plus pending SCHEDULED orders
 * so users can still view and cancel future scheduled orders.
 */
export function userVisibleOrderWhere(
  now: Date = new Date(),
): Prisma.OrderWhereInput {
  return {
    OR: [
      { createdAt: { gte: getUserHistoryCutoffDate(now) } },
      { status: OrderStatus.SCHEDULED },
    ],
  };
}

/**
 * Prisma where filter for deposit requests visible to a regular user.
 */
export function userVisibleDepositWhere(
  now: Date = new Date(),
): Prisma.DepositRequestWhereInput {
  return {
    createdAt: { gte: getUserHistoryCutoffDate(now) },
  };
}
