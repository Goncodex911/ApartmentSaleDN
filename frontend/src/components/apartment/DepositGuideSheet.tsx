import React, { useState } from 'react';
import { Copy, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Apartment } from '../../api/apartmentApi.js';
import { BottomSheet } from '../layout/BottomSheet.js';
import { Button } from '../ui/Button.js';
import { Field, inputClass } from './formFields.js';
import { PriceField } from './PriceField.js';
import { copyText } from '../../utils/clipboard.js';
import { whatsAppShareUrl } from '../../utils/whatsappFormatter.js';
import { zaloOpenUrl } from '../../utils/shareChannel.js';
import { buildDepositGuide, loadDepositAccount, saveDepositAccount } from '../../utils/depositGuide.js';

/** Story 30.3: soạn tin tiếng Anh hướng dẫn khách nước ngoài đặt cọc bằng VND (mặc định cọc 1 tháng). */
export const DepositGuideSheet: React.FC<{ apartment: Apartment; onClose: () => void }> = ({ apartment, onClose }) => {
  const [amount, setAmount] = useState(apartment.price > 0 ? String(apartment.price) : '');
  const [account, setAccount] = useState(loadDepositAccount);
  const text = buildDepositGuide(apartment.title, Number(amount), account);

  const setField = (key: keyof typeof account) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = { ...account, [key]: e.target.value };
    setAccount(next);
    saveDepositAccount(next);
  };
  const copy = async () => ((await copyText(text)) ? toast.success('Đã sao chép tin hướng dẫn') : toast.error('Không sao chép được'));
  const zalo = async () => {
    await copyText(text);
    toast.success('Đã sao chép — dán vào Zalo', { action: { label: 'Mở Zalo', onClick: () => window.open(zaloOpenUrl(), '_blank', 'noopener') } });
  };

  return (
    <BottomSheet title="Hướng dẫn đặt cọc (khách nước ngoài)" onClose={onClose} showClose>
      <div className="space-y-3 pb-2">
        <Field label="Số tiền cọc">
          <PriceField value={amount} onChange={setAmount} unit="đ" />
        </Field>
        <div className="grid gap-2 sm:grid-cols-3">
          <Field label="Ngân hàng nhận"><input value={account.bank} onChange={setField('bank')} placeholder="Vietcombank" className={inputClass} /></Field>
          <Field label="Số tài khoản"><input value={account.number} onChange={setField('number')} inputMode="numeric" className={inputClass} /></Field>
          <Field label="Chủ tài khoản"><input value={account.holder} onChange={setField('holder')} placeholder="NGUYEN VAN A" className={inputClass} /></Field>
        </div>
        <p className="text-xs text-slate-600">Thông tin tài khoản chỉ lưu trên máy này.</p>
        <pre className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap font-sans">{text}</pre>
        <div className="grid grid-cols-3 gap-2">
          <Button icon={Copy} disabled={!(Number(amount) > 0)} onClick={copy}>Copy</Button>
          <Button variant="outline" disabled={!(Number(amount) > 0)} onClick={zalo}>Zalo</Button>
          <Button variant="outline" icon={Send} disabled={!(Number(amount) > 0)} onClick={() => window.open(whatsAppShareUrl(text), '_blank', 'noopener')}>WhatsApp</Button>
        </div>
      </div>
    </BottomSheet>
  );
};
