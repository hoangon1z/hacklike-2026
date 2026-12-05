import { Prisma } from '@prisma/client';
import { SepayBankAccount } from './sepay-config';

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sepayDepositAlert(payload: Record<string, unknown>, amount: Prisma.Decimal, bank: SepayBankAccount, now = new Date()) {
  // SePay transactionDate is a bank-local timestamp without an offset.
  const transactionDate = typeof payload.transactionDate === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(payload.transactionDate)
    ? payload.transactionDate
    : new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(now);
  const content = [payload.content, payload.description, payload.code].find(value => typeof value === 'string' && value.trim()) as string | undefined;
  // Leave room within Telegram's message limit even for unusually long bank descriptions.
  const description = (content ?? 'Không có nội dung').slice(0, 2500);
  const money = new Intl.NumberFormat('en-US', {maximumFractionDigits:0}).format(Number(amount));
  return `Nạp tiền thành công vào
-------------
- Số tiền: <code>+${money} đ</code>
- Tài khoản: <code>${escapeHtml(bank.virtualAccountNumber || bank.accountNumber)}</code> tại <code>${escapeHtml(bank.bankName)}</code>
- Nội dung CK: <code>${escapeHtml(description)}</code>
- Lúc: <code>${transactionDate}</code>
-------------`;
}
