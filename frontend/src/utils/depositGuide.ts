import { USD_VND_RATE, suggestUsd } from './priceInput.js';

/**
 * Story 30.3: tin nhắn tiếng Anh hướng dẫn khách nước ngoài có VND để đặt cọc.
 * Giao dịch trong nước phải bằng VND (Pháp lệnh Ngoại hối) → chỉ hướng dẫn đổi / chuyển sang VND, không nhận USD.
 */
export interface DepositAccount {
  bank: string;
  number: string;
  holder: string;
}

const ACCOUNT_KEY = 'deposit-account';

/** Tài khoản nhận cọc nhớ trên máy (không gửi server). */
export function loadDepositAccount(): DepositAccount {
  try {
    return { bank: '', number: '', holder: '', ...JSON.parse(localStorage.getItem(ACCOUNT_KEY) || '{}') };
  } catch {
    return { bank: '', number: '', holder: '' };
  }
}
export const saveDepositAccount = (account: DepositAccount) => localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));

const vnd = (amount: number) => `${new Intl.NumberFormat('en-US').format(amount)} VND`;

export function buildDepositGuide(title: string, amount: number, account: DepositAccount, rate = USD_VND_RATE): string {
  const usd = suggestUsd(amount, rate);
  const accountLines = [account.bank && `Bank: ${account.bank}`, account.number && `Account number: ${account.number}`, account.holder && `Account holder: ${account.holder}`].filter(Boolean);
  return [
    `Deposit for: ${title}`,
    `Amount: ${vnd(amount)}${usd > 0 ? ` (≈ $${usd})` : ''}`,
    '',
    'Payments in Vietnam must be made in Vietnamese Dong (VND). Easy ways to get VND:',
    '1. Withdraw VND at any ATM with your Visa / Mastercard (your bank may charge 2–5%).',
    '2. Exchange cash (USD, EUR...) at a bank such as Vietcombank or BIDV — please bring your passport.',
    '3. Send an international transfer in VND with Wise or Remitly — usually arrives the same day.',
    '',
    ...(accountLines.length ? ['Please transfer to:', ...accountLines] : ['We will send you the bank account details.']),
    '',
    'Please send us the transfer receipt after payment. Thank you!',
  ].join('\n');
}
