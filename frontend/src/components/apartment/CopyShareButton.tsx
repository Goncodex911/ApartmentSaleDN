import React, { useState } from 'react';
import { Apartment } from '../../api/apartmentApi.js';
import { User } from '../../api/authApi.js';
import { buildShareText } from '../../utils/shareText.js';
import { Lang, getShareLang } from '../../utils/shareLang.js';
import { copyText } from '../../utils/clipboard.js';
import { Copy, Check, Send, X } from 'lucide-react';
import { canNativeShare, nativeShare } from '../../utils/share.js';
import { tapFeedback } from '../../utils/haptics.js';
import { IconTooltip } from '../ui/IconTooltip.js';

interface CopyShareButtonProps {
  apartment: Apartment;
  ctv: User | null;
  compact?: boolean; // Chỉ hiện icon (dùng trong thẻ danh sách)
  primary?: boolean; // Story 12.6: nút chính to trên thanh hành động chi tiết căn
  lang?: Lang; // Không truyền → dùng ngôn ngữ CTV đã chọn gần nhất (Story 7.3)
}

/**
 * Nút "Gửi khách" (Story 9.4): điện thoại → mở khay chia sẻ (Zalo, Messenger...); máy tính / không hỗ trợ → copy bài.
 */
export const CopyShareButton: React.FC<CopyShareButtonProps> = ({ apartment, ctv, compact, primary, lang }) => {
  const [copied, setCopied] = useState(false);
  const [manualText, setManualText] = useState('');
  const isRented = apartment.status === 'RENTED';

  const share = canNativeShare();

  // Sinh tin đồng bộ ngay trong lần chạm (không gọi API) để iOS giữ quyền mở khay chia sẻ / ghi Clipboard.
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Nằm trong thẻ căn hộ bấm được → không mở chi tiết khi bấm
    if (!ctv) return;
    // Story 10.4: mẫu 10 dòng, KHÔNG kèm link hệ thống
    const text = buildShareText(apartment, ctv, lang || getShareLang());
    const result = await nativeShare(text);
    if (result === 'cancelled') return; // Người dùng tự đóng khay chia sẻ
    if (result === 'shared' || (await copyText(text))) {
      tapFeedback();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setManualText(text);
    }
  };

  return (
    <>
      {/* Story 22.4: nút chỉ icon (trên thẻ) có chú thích khi rê chuột / focus bàn phím */}
      <IconTooltip label={share ? 'Gửi khách' : 'Copy tin gửi khách'} disabled={!compact}>
        <button
          type="button"
          onClick={handleCopy}
          disabled={isRented || !ctv}
          aria-label={copied ? 'Đã gửi / copy tin gửi khách' : share ? 'Gửi khách' : 'Copy tin gửi khách'}
          className={`flex items-center justify-center gap-1.5 rounded-xl text-sm font-medium transition-colors duration-base disabled:opacity-40 disabled:cursor-not-allowed ${
            compact ? 'w-11 h-11 shrink-0' : primary ? 'w-full h-12 px-4 text-base font-semibold' : 'w-full h-11 px-3'
          } ${copied ? 'bg-emerald-700 text-white' : primary ? 'bg-brand-accent text-white hover:bg-brand-accent-dark' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'}`}
        >
          {/* Story 24.5: key riêng để React gắn lại icon ✓ và chạy hiệu ứng nảy */}
          {copied ? <Check key="check" className="w-4 h-4 animate-pop motion-reduce:animate-none" /> : share ? <Send key="send" className="w-4 h-4" /> : <Copy key="copy" className="w-4 h-4" />}
          {!compact && (copied ? (share ? 'Đã gửi' : 'Đã copy') : share ? 'Gửi khách' : 'Copy tin')}
        </button>
      </IconTooltip>

      {/* Fallback cuối: trình duyệt chặn copy tự động → cho CTV nhấn giữ để copy thủ công */}
      {manualText && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60" onClick={(e) => e.stopPropagation()}>
          <div className="w-full max-w-md bg-white rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-800">Nhấn giữ để copy tin gửi khách</p>
              <button type="button" onClick={() => setManualText('')} className="p-1 text-slate-600 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              readOnly
              autoFocus
              value={manualText}
              onFocus={(e) => e.currentTarget.select()}
              rows={10}
              className="w-full p-3 text-sm border border-slate-200 rounded-xl bg-slate-50"
            />
          </div>
        </div>
      )}
    </>
  );
};
