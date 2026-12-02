import React, { useState } from 'react';
import { BellRing, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PushState, usePushSubscription } from '../../hooks/usePushSubscription.js';

const STATE_TEXT: Partial<Record<PushState, string>> = {
  'ios-install': 'Trên iPhone: bấm Chia sẻ → "Thêm vào Màn hình chính", mở app từ biểu tượng rồi bật thông báo. Hoặc dùng Telegram / nút "Vào Lịch".',
  unsupported: 'Trình duyệt này không hỗ trợ thông báo đẩy — dùng Telegram hoặc nút "Vào Lịch".',
  'server-off': 'Máy chủ chưa bật Web Push — nhắc lịch vẫn gửi qua Telegram và trong app.',
  denied: 'Đã từ chối — mở Cài đặt trình duyệt → Thông báo để cho phép trang này.',
  off: 'Nhận nhắc lịch hẹn ngay cả khi đã đóng app / khóa màn hình.',
};

const buttonClass = 'min-h-[44px] px-4 rounded-lg font-semibold disabled:opacity-50';

/** Khối "Thông báo trên máy này" trong Hồ sơ (Story 27.3 AC4). */
export const PushSettingsSection: React.FC = () => {
  const { state, enable, disable, sendTest } = usePushSubscription();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setBusy(false);
    }
  };
  const test = () =>
    run(async () => {
      const { delivered } = await sendTest();
      if (delivered) toast.success('Đã gửi chuông thử — kiểm tra thông báo trên máy');
      else toast.error('Chưa gửi được tới máy nào — hãy tắt rồi bật lại thông báo');
    });

  return (
    <div className="space-y-1.5 p-3 rounded-xl border border-amber-100 bg-amber-50/50 text-xs">
      <p className="font-semibold text-slate-700 flex items-center gap-1">
        <BellRing className="w-3.5 h-3.5 text-amber-700" aria-hidden /> Thông báo trên máy này
      </p>
      {state === 'loading' && <Loader2 className="w-4 h-4 animate-spin text-slate-500" aria-label="Đang kiểm tra" />}
      {STATE_TEXT[state] && <p className="text-slate-600">{STATE_TEXT[state]}</p>}
      {state === 'off' && (
        <button type="button" disabled={busy} onClick={() => run(enable)} className={`${buttonClass} bg-amber-600 text-white`}>
          Bật thông báo nhắc lịch
        </button>
      )}
      {state === 'on' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-emerald-700 font-medium">
            <CheckCircle2 className="w-4 h-4" aria-hidden /> Đã bật
          </span>
          <button type="button" disabled={busy} onClick={test} className={`${buttonClass} bg-white border border-slate-200 text-slate-700`}>
            Gửi chuông thử
          </button>
          <button type="button" disabled={busy} onClick={() => run(disable)} className={`${buttonClass} text-rose-700`}>
            Tắt trên máy này
          </button>
        </div>
      )}
    </div>
  );
};
