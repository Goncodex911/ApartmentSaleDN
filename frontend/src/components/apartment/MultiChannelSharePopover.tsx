import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, ExternalLink, Globe, Landmark, Loader2, Send, Share2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/shadcn/popover';
import { cn } from '@/lib/utils';
import { Apartment } from '../../api/apartmentApi.js';
import { User } from '../../api/authApi.js';
import { shareApi, ShareLinkInfo } from '../../api/shareApi.js';
import { dispatchWhatsAppShare, dispatchZaloShare, zaloOpenUrl } from '../../utils/shareChannel.js';
import { ZaloPostStudioModal } from './ZaloPostStudioModal.js';
import { WhatsAppPreviewModal } from './WhatsAppPreviewModal.js';
import { DepositGuideSheet } from './DepositGuideSheet.js';
import { IconTooltip } from '../ui/IconTooltip.js';

interface MultiChannelSharePopoverProps {
  apartment: Apartment;
  ctv: User | null;
  compact?: boolean; // Nút gọn trong ApartmentCard
}

// Sự kiện React nổi bọt theo cây component kể cả qua portal → chặn để thao tác trong menu / modal không mở chi tiết căn
const stop = (e: React.SyntheticEvent) => e.stopPropagation();
const item = 'w-full flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-left transition-colors disabled:opacity-50 disabled:pointer-events-none';

/**
 * Menu chia sẻ đa kênh (Story 17.1 / 19.8). Story 22.4: Popover shadcn (Radix) tự đặt vị trí trong khung nhìn,
 * tự đóng khi bấm ngoài / Esc và trả focus về nút → bỏ phần tự tính vị trí + lắng nghe sự kiện tự viết.
 */
export const MultiChannelSharePopover: React.FC<MultiChannelSharePopoverProps> = ({ apartment, ctv, compact }) => {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<ShareLinkInfo | null>(null);
  const [linkError, setLinkError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<'zalo' | 'whatsapp' | 'deposit' | null>(null);

  // Story 19.1: tạo link thật ngay khi mở menu → lúc bấm Zalo / WhatsApp đã có sẵn, thao tác chạy trọn trong cú bấm
  const loadLink = () => {
    setLinkError(false);
    shareApi.getLink(apartment._id).then(setLink).catch(() => setLinkError(true));
  };
  const onOpenChange = (next: boolean) => {
    if (next && !link) loadLink();
    setOpen(next);
  };

  const quickZalo = async () => {
    if (!link) return;
    setOpen(false);
    setBusy(true);
    try {
      const { photosDownloaded, photosTotal } = await dispatchZaloShare(apartment, ctv, link);
      const photoText = photosTotal ? ` và tải ${photosDownloaded}/${photosTotal} ảnh` : '';
      toast.success(`Đã sao chép bài${photoText}`, {
        description: 'Mở Zalo rồi dán bài.',
        duration: 8000,
        action: { label: 'Mở Zalo', onClick: () => window.open(zaloOpenUrl(), '_blank', 'noopener') },
      });
    } catch {
      toast.error('Không chuẩn bị được bài đăng, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };
  const quickWhatsApp = () => {
    if (!link) return;
    setOpen(false);
    dispatchWhatsAppShare(apartment, ctv, link);
  };
  const openModal = (kind: 'zalo' | 'whatsapp' | 'deposit') => {
    setOpen(false);
    setModal(kind);
  };

  return (
    <>
      <Popover open={open} onOpenChange={onOpenChange}>
        <IconTooltip label="Chia sẻ đa kênh (Zalo, WhatsApp)" disabled={!compact}>
          <PopoverTrigger
            onClick={stop}
            disabled={apartment.status === 'RENTED' || !ctv}
            aria-label="Chia sẻ đa kênh"
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
              compact ? 'w-11 h-11 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/60' : 'h-11 px-3 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
            )}
          >
            {busy ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden /> : <Share2 className="w-4 h-4" aria-hidden />}
            {!compact && 'Đăng bài'}
          </PopoverTrigger>
        </IconTooltip>
        <PopoverContent align="end" collisionPadding={8} onClick={stop} onKeyDown={stop} onPointerDown={stop} className="w-64 rounded-2xl p-1.5 text-xs font-medium divide-y divide-slate-100">
          {!link && (
            <p className="flex items-center gap-2 px-3 py-2 text-slate-600" aria-live="polite">
              {linkError ? (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-600" aria-hidden /> Không tạo được link.
                  <button type="button" onClick={loadLink} className="ml-auto min-h-9 px-2 font-semibold text-indigo-700">Thử lại</button>
                </>
              ) : (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden /> Đang tạo link xem phòng...
                </>
              )}
            </p>
          )}
          <div className="p-1 space-y-1">
            <p className="px-2 py-1 text-[10px] font-bold text-slate-600 uppercase tracking-wider">Chia sẻ 1-chạm</p>
            <button type="button" onClick={quickZalo} disabled={!link} className={cn(item, 'justify-between text-slate-800 hover:bg-blue-50')}>
              <span className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#0068ff] text-white grid place-items-center font-bold text-[10px]" aria-hidden>Z</span>
                <span>
                  <span className="block font-semibold text-slate-900">Đăng Zalo 1-chạm</span>
                  <span className="block text-[10px] text-slate-600">Copy bài + tải 4 ảnh</span>
                </span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-600" aria-hidden />
            </button>
            <button type="button" onClick={quickWhatsApp} disabled={!link} className={cn(item, 'justify-between text-slate-800 hover:bg-emerald-50')}>
              <span className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#25d366] text-white grid place-items-center" aria-hidden><Send className="w-3.5 h-3.5" /></span>
                <span>
                  <span className="block font-semibold text-slate-900">Gửi WhatsApp (tiếng Anh)</span>
                  <span className="block text-[10px] text-slate-600">Giá USD + gần biển</span>
                </span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-600" aria-hidden />
            </button>
          </div>
          <div className="p-1 pt-1 space-y-0.5">
            <button type="button" disabled={!link} onClick={() => openModal('zalo')} className={cn(item, 'text-slate-700 hover:bg-slate-100')}>
              <Sparkles className="w-4 h-4 text-amber-500" aria-hidden /> Zalo Studio (đổi giọng văn)
            </button>
            <button type="button" disabled={!link} onClick={() => openModal('whatsapp')} className={cn(item, 'text-slate-700 hover:bg-slate-100')}>
              <Globe className="w-4 h-4 text-emerald-600" aria-hidden /> Xem trước bản WhatsApp
            </button>
            {/* Story 30.3: không cần link chia sẻ */}
            <button type="button" onClick={() => openModal('deposit')} className={cn(item, 'text-slate-700 hover:bg-slate-100')}>
              <Landmark className="w-4 h-4 text-indigo-600" aria-hidden /> Hướng dẫn đặt cọc (khách nước ngoài)
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {modal &&
        (link || modal === 'deposit') &&
        createPortal(
          <div onClick={stop} onKeyDown={stop} onPointerDown={stop}>
            {modal === 'deposit' ? (
              <DepositGuideSheet apartment={apartment} onClose={() => setModal(null)} />
            ) : !link ? null : modal === 'zalo' ? (
              <ZaloPostStudioModal apartment={apartment} ctv={ctv} link={link.url} onClose={() => setModal(null)} />
            ) : (
              <WhatsAppPreviewModal apartment={apartment} ctv={ctv} link={link} onClose={() => setModal(null)} />
            )}
          </div>,
          document.body
        )}
    </>
  );
};
