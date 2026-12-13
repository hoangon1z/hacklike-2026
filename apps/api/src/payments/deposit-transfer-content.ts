import { Prisma } from '@prisma/client';

const MAX_NAME_LENGTH = 35;

export function normalizeTransferText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (ch) => (ch === 'Đ' ? 'D' : 'd'))
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatDepositTransferContent(
  displayName?: string | null,
  email?: string | null,
): string {
  const fromName = normalizeTransferText(displayName ?? '');
  const fromEmail = fromName
    ? ''
    : normalizeTransferText((email ?? '').split('@')[0] ?? '');
  const base = (fromName || fromEmail || 'Khach hang')
    .slice(0, MAX_NAME_LENGTH)
    .trim();
  return `${base} chuyen tien`;
}

export function matchesTransferContent(
  bankContent: string,
  paymentCode: string,
): boolean {
  const haystack = normalizeTransferText(bankContent).toUpperCase();
  const needle = normalizeTransferText(paymentCode).toUpperCase();
  if (!haystack || !needle) return false;
  return ` ${haystack} `.includes(` ${needle} `);
}

export interface DepositMatchCandidate {
  id: string;
  userId: string;
  status: string;
  paymentCode: string | null;
  requestedVnd: Prisma.Decimal;
  creditedVnd: Prisma.Decimal | null;
  createdAt: Date;
}

/**
 * Picks the best matching deposit request for a bank transfer whose description
 * uses `[ho va ten] chuyen tien`.
 * Returns null if no candidate matches or if multiple distinct users tie.
 */
export function pickMatchingDepositCandidate<T extends DepositMatchCandidate>(
  candidates: T[],
  bankContent: string,
  amount: Prisma.Decimal,
): T | null {
  const matched = candidates
    .filter((c) => c.paymentCode && matchesTransferContent(bankContent, c.paymentCode))
    .map((c) => ({
      candidate: c,
      normalizedLength: normalizeTransferText(c.paymentCode!).length,
    }));

  if (!matched.length) return null;

  // Prefer the longest matching transfer content so a full name beats a shorter suffix match.
  const maxLen = Math.max(...matched.map((m) => m.normalizedLength));
  let pool = matched
    .filter((m) => m.normalizedLength === maxLen)
    .map((m) => m.candidate);

  // Prefer exact remaining amount match.
  const exactAmount = pool.filter((c) => {
    const remaining = Prisma.Decimal.max(
      c.requestedVnd.sub(c.creditedVnd ?? new Prisma.Decimal(0)),
      0,
    );
    return remaining.equals(amount);
  });
  if (exactAmount.length) pool = exactAmount;

  // Prefer active WAITING / UNDERPAID over EXPIRED.
  const active = pool.filter((c) =>
    ['WAITING', 'UNDERPAID', 'CONFIRMING', 'CREATED'].includes(c.status),
  );
  if (active.length) pool = active;

  // Ensure all top candidates belong to a single user so we never credit the wrong user.
  const distinctUsers = new Set(pool.map((c) => c.userId));
  if (distinctUsers.size !== 1) return null;

  // Pick the most recent deposit request for that user.
  return pool.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
}
