import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ProviderServiceItem { service: number|string; name: string; type?: string; desc?: string|null; category: string; rate: string|number; min: string|number; max: string|number; refill: boolean|number|string }
export interface ProviderStatus { charge: string; start_count: string; status: string; remains: string }

export interface ProviderHistoryOrder {
  id: string; service: string; link: string; quantity: number; comments: string; createdAt: Date;
}

export class ProviderRequestError extends Error {
  constructor(message: string, readonly httpStatus: number) { super(message); }
}

@Injectable()
export class ProviderService {
  private balanceCache?: { expiresAt: number; value: { balance: string; currency: string } };
  private balancePending?: Promise<{ balance: string; currency: string }>;
  constructor(private readonly config: ConfigService) {}
  private async call<T>(action: string, data: Record<string, unknown> = {}, timeoutMs = 12_000, submissionToken?: string, lookup = false): Promise<T> {
    const url = this.config.get<string>('SMM_PROVIDER_URL');
    const key = this.config.get<string>('SMM_PROVIDER_API_KEY');
    if (!url || !key) throw new Error(lookup ? 'PROVIDER_RECEIPTS_UNAVAILABLE' : 'PROVIDER_NOT_CONFIGURED');
    const transportUrl = this.config.get<string>('SMM_PROVIDER_TRANSPORT_URL');
    const transportToken = this.config.get<string>('SMM_TRANSPORT_TOKEN');
    if (transportUrl && !transportToken) throw new Error(lookup ? 'PROVIDER_RECEIPTS_UNAVAILABLE' : 'PROVIDER_TRANSPORT_NOT_CONFIGURED');
    // The transport uses a fixed SubVietnam endpoint; do not silently route another provider there.
    if (transportUrl && url !== 'https://subvietnam.net/api/v2') throw new Error(lookup ? 'PROVIDER_RECEIPTS_UNAVAILABLE' : 'PROVIDER_TRANSPORT_URL_MISMATCH');
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (transportUrl) {
      headers.authorization = `Bearer ${transportToken}`;
      if (submissionToken) headers['X-Submission-Token'] = submissionToken;
    }
    if (lookup && !transportUrl) throw new Error('PROVIDER_RECEIPTS_UNAVAILABLE');
    // Browser clearance may take 25s, followed by a single upstream request (20s).
    // Never retry an add/refill request here: its outcome may already be committed upstream.
    const response = await fetch(lookup ? `${transportUrl!.replace(/\/$/, '')}/receipts` : transportUrl || url, { method: 'POST', headers, body: JSON.stringify({ key, action, ...data }), redirect: 'error', signal: AbortSignal.timeout(lookup ? 5_000 : transportUrl ? 50_000 : timeoutMs) });
    let result: T & { error?: string };
    try { result = await response.json() as T & { error?: string }; }
    catch { throw new ProviderRequestError('PROVIDER_INVALID_JSON', response.status); }
    let providerStatus = response.status;
    if (lookup) {
      // Only a persisted receipt proves what happened to the ORIGINAL add.
      // Lookup/configuration errors say nothing about that original request.
      const envelope = result as unknown as { receipt?: { status?: unknown; body?: unknown } };
      if (!response.ok || !envelope?.receipt || typeof envelope.receipt.status !== 'number'
        || !Number.isInteger(envelope.receipt.status) || envelope.receipt.status < 100 || envelope.receipt.status > 599
        || !('body' in envelope.receipt)) throw new ProviderRequestError('PROVIDER_RECEIPTS_UNAVAILABLE', response.status);
      providerStatus = envelope.receipt.status;
      result = envelope.receipt.body as T & { error?: string };
    }
    const providerOk = providerStatus >= 200 && providerStatus < 300;
    // Explicit validation rejection is different from a timeout/5xx. Do not
    // discard the provider's JSON error just because it uses HTTP 400/422.
    if ((providerOk || [400, 422].includes(providerStatus)) && result && typeof result === 'object'
      && typeof result.error === 'string' && result.error && !('order' in result)) {
      throw new ProviderRequestError(`PROVIDER_REJECTED:${result.error}`, providerStatus);
    }
    if (!providerOk) {
      const safeTransportErrors = ['CLEARANCE_COOLDOWN', 'CLEARANCE_BUSY', 'CLEARANCE_FAILED', 'PROVIDER_CHALLENGE'];
      if (transportUrl && result && safeTransportErrors.includes(result.error ?? '')) {
        throw new ProviderRequestError(`PROVIDER_NOT_SENT:${result.error}`, providerStatus);
      }
      throw new ProviderRequestError(`PROVIDER_HTTP_${providerStatus}`, providerStatus);
    }
    if (!result || typeof result !== 'object') throw new Error('PROVIDER_INVALID_RESPONSE');
    if (result.error) throw new ProviderRequestError('PROVIDER_INVALID_RESPONSE', providerStatus);
    return result;
  }
  services() { return this.call<ProviderServiceItem[]>('services'); }
  balance() {
    if (this.balanceCache && this.balanceCache.expiresAt > Date.now()) return Promise.resolve(this.balanceCache.value);
    if (this.balancePending) return this.balancePending;
    this.balancePending = this.call<{ balance: string; currency: string }>('balance')
      .then(value => {
        this.balanceCache = { value, expiresAt: Date.now() + 30_000 };
        return value;
      })
      .finally(() => { this.balancePending = undefined; });
    return this.balancePending;
  }
  private async orderResult(service: string, link: string, quantity: number, comments?: string, token?: string, lookup = false) {
    const result = await this.call<{ order: number | string }>('add', { service, link, quantity, ...(comments ? { comments } : {}) }, 20_000, token, lookup);
    if (!((typeof result.order === 'number' && Number.isSafeInteger(result.order) && result.order > 0)
      || (typeof result.order === 'string' && /^[1-9]\d*$/.test(result.order)))) throw new Error('PROVIDER_INVALID_ORDER_ID');
    return result;
  }
  addOrder(service: string, link: string, quantity: number, comments?: string, token?: string) {
    return this.orderResult(service, link, quantity, comments, token);
  }
  submissionReceipt(service: string, link: string, quantity: number, comments: string | undefined, token: string) {
    return this.orderResult(service, link, quantity, comments, token, true);
  }
  async history(): Promise<ProviderHistoryOrder[]> {
    // Account-scoped history works with the API key; no browser session is needed.
    const rows = await this.call<unknown>('status_v2', {
      category_id: 0, column: '-1', limit: '1000', search: '', server_id: '-1', status: '-1',
    });
    if (!Array.isArray(rows) || rows.length > 1000) throw new Error('PROVIDER_HISTORY_INVALID');
    const ids = new Set<string>();
    return rows.map(row => {
      if (!row || typeof row !== 'object') throw new Error('PROVIDER_HISTORY_INVALID');
      const id = String(row.id ?? '');
      const service = String(row.server_id ?? '');
      const quantity = Number(row.quantity);
      const createdAt = new Date(row.created_at);
      if (!/^[1-9]\d*$/.test(id) || !/^[1-9]\d*$/.test(service) || ids.has(id)
        || !Number.isSafeInteger(quantity) || quantity <= 0 || typeof row.uid !== 'string' || !row.uid.trim()
        || typeof row.created_at !== 'string' || !/Z$|[+-]\d\d:\d\d$/.test(row.created_at)
        || !Number.isFinite(createdAt.getTime()) || createdAt.getTime() > Date.now() + 60_000
        || (row.comments != null && typeof row.comments !== 'string')) throw new Error('PROVIDER_HISTORY_INVALID');
      ids.add(id);
      return { id, service, link: row.uid.trim(), quantity, comments: (row.comments ?? '').trim(), createdAt };
    });
  }
  status(order: string) { return this.call<ProviderStatus>('status', { order }); }
  statuses(orders: string[]) {
    if (!orders.length || orders.length > 100) throw new Error('PROVIDER_STATUS_BATCH_SIZE');
    return this.call<Record<string, ProviderStatus & { error?: string }>>('status', { orders: orders.join(',') });
  }
  refill(order: string) { return this.call<{refill:string|number}>('refill', { order }); }
}
