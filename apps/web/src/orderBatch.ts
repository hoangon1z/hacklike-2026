export type BatchPayload = {
  serviceId: string; serviceIds?: string[]; links: string[]; quantity: number; expectedRate: number;
  splitQuantity?: boolean;
  expectedRates?: Record<string, number>;
  comments?: string; scheduledAt?: string;
};
export type PendingBatch = { key: string; body: BatchPayload };
export type BatchReceipt = { batchId: string; orders: {
  publicId: string; link: string; quantity: number; chargeAmount: string; status: string;
  service?: { displayName: string };
}[] };

export function parseOrderLinks(text: string) {
  const links: string[] = [], errors: string[] = [];
  const seen = new Map<string, number>();
  text.split(/\r?\n/).forEach((line, index) => {
    const link = line.trim();
    if (!link) return;
    try {
      const url = new URL(link);
      if (!/^https?:\/\//i.test(link) || /\s/.test(link) || !url.hostname.includes('.') || link.length > 4096) throw new Error();
      const previous = seen.get(url.href);
      if (previous !== undefined) errors.push(`Dòng ${index + 1} trùng dòng ${previous}.`);
      else { seen.set(url.href, index + 1); links.push(link); }
    } catch { errors.push(`Dòng ${index + 1}: cần link http hoặc https hợp lệ.`); }
  });
  if (links.length > 50) errors.push('Mỗi lần mua tối đa 50 link.');
  return { links, errors };
}

// Selling rates have six decimal places per 1,000 units. Round each order up to cents.
export function chargePerOrder(rate: number, quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return 0;
  const micros = BigInt(rate.toFixed(6).replace('.', ''));
  return Number((micros * BigInt(quantity) + 9999999n) / 10000000n) / 100;
}

// The first services in display order receive any leftover units.
export function planQuantities(services: { min: number; max: number }[], total: number) {
  const n = services.length;
  const quantities = services.map((_, i) => Math.floor(total / n) + Number(i < total % n));
  // Service i receives its kth unit when the total reaches (k - 1) * n + i + 1.
  const min = Math.max(1, ...services.map((s, i) => (s.min - 1) * n + i + 1));
  const max = n ? Math.min(...services.map((s, i) => s.max * n + i)) : undefined;
  const valid = Number.isSafeInteger(total) && total >= min && max !== undefined && total <= max;
  return { quantities, min, max, valid };
}
