import React, { useEffect, useState } from 'react';
import { Images, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Apartment } from '../../api/apartmentApi.js';
import { User } from '../../api/authApi.js';
import { buildShareText } from '../../utils/shareText.js';
import { getShareLang } from '../../utils/shareLang.js';
import { copyText } from '../../utils/clipboard.js';
import { tapFeedback } from '../../utils/haptics.js';
import { MAX_SEND_PHOTOS, canShareFiles, fetchPhotoFiles, saveAsZip, sendablePhotos } from '../../utils/photoFiles.js';
import { IconTooltip } from '../ui/IconTooltip.js';

const READY_MS = 60_000; // Ảnh đã chuẩn bị giữ 60 giây, quá thì bấm lại từ đầu

/**
 * Story 31.1: gửi khách 1 nút — nội dung tin + toàn bộ ảnh.
 * Trình duyệt không copy được nhiều ảnh → điện thoại dùng khay Chia sẻ (navigator.share kèm file), chia 2 bước vì Safari
 * chỉ mở khay ngay trong lúc chạm: bấm 1 = copy tin + tải ảnh; bấm 2 = mở khay. Nhiều app bỏ chữ khi gửi kèm ảnh → chữ đã copy sẵn để dán.
 * Máy tính: copy tin + tải ảnh dạng ZIP.
 */
export const SendToCustomerButton: React.FC<{ apartment: Apartment; ctv: User | null }> = ({ apartment, ctv }) => {
  const [status, setStatus] = useState<'idle' | 'preparing' | 'ready'>('idle');
  const [progress, setProgress] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const photos = sendablePhotos(apartment, MAX_SEND_PHOTOS);

  useEffect(() => {
    if (status !== 'ready') return;
    const timer = setTimeout(() => setStatus('idle'), READY_MS);
    return () => clearTimeout(timer);
  }, [status]);

  // Bước 1 (cùng lần chạm → iOS cho ghi bộ nhớ tạm): copy tin, rồi tải ảnh
  const textOf = () => (ctv ? buildShareText(apartment, ctv, getShareLang()) : ''); // Soạn lúc bấm, không soạn sẵn cho mọi thẻ
  const prepare = async () => {
    const copied = await copyText(textOf());
    if (!photos.length) return toast[copied ? 'success' : 'error'](copied ? 'Căn chưa có ảnh — đã copy nội dung tin' : 'Không copy được nội dung tin');
    setStatus('preparing');
    setProgress(0);
    const ready = await fetchPhotoFiles(photos, setProgress);
    if (!ready.length) {
      setStatus('idle');
      return toast.error(copied ? 'Không tải được ảnh, đã copy nội dung tin' : 'Không tải được ảnh');
    }
    const partial = ready.length < photos.length ? ` (${ready.length}/${photos.length} ảnh tải được)` : '';
    if (!canShareFiles()) {
      await saveAsZip(ready, `can-ho-${apartment._id}`);
      setStatus('idle');
      return toast.success(`Đã copy tin và tải ${ready.length} ảnh${partial} — kéo ảnh vào Zalo rồi dán tin`);
    }
    setFiles(ready);
    setStatus('ready');
    tapFeedback();
    toast(`Sẵn sàng${partial} — bấm lại nút để gửi ${ready.length} ảnh`, { id: `send-${apartment._id}`, duration: 4000 });
  };

  // Bước 2: lần chạm mới → mở khay Chia sẻ với toàn bộ ảnh
  const send = async () => {
    try {
      await navigator.share({ files, text: textOf() });
      toast.success('Đã copy nội dung — gửi ảnh xong, dán vào ô chat');
    } catch {
      // Đóng khay = hủy, không báo lỗi
    }
    setStatus('idle');
  };

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Nằm trong thẻ căn → không mở chi tiết
    if (status === 'ready') send();
    else if (status === 'idle') prepare();
  };

  const ready = status === 'ready';
  const label = ready ? `Gửi ngay (${files.length} ảnh)` : status === 'preparing' ? `Đang chuẩn bị ${progress}/${photos.length} ảnh` : 'Gửi tin và ảnh cho khách';
  return (
    <IconTooltip label={ready ? `Gửi ngay ${files.length} ảnh` : 'Gửi tin + ảnh'}>
      <button
        type="button"
        onClick={onClick}
        disabled={apartment.status === 'RENTED' || !ctv || status === 'preparing'}
        aria-label={label}
        aria-busy={status === 'preparing' || undefined}
        className={`relative w-11 h-11 shrink-0 flex items-center justify-center rounded-xl transition-[background-color,color,transform] duration-150 active:scale-95 motion-reduce:transform-none disabled:cursor-not-allowed ${
          ready ? 'bg-brand-accent text-white shadow-sm' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
        } ${apartment.status === 'RENTED' || !ctv ? 'opacity-40' : ''}`}
      >
        {status === 'preparing' ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden /> : ready ? <Send key="send" className="w-4 h-4 animate-pop motion-reduce:animate-none" aria-hidden /> : <Images className="w-4 h-4" aria-hidden />}
        {/* Số ảnh: đang tải / sẵn sàng gửi */}
        {status !== 'idle' && (
          <span aria-hidden className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-900 text-white text-[10px] font-semibold leading-[18px] text-center tabular-nums">
            {ready ? files.length : progress}
          </span>
        )}
      </button>
    </IconTooltip>
  );
};
