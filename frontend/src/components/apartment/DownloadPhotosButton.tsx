import React, { useState } from 'react';
import { Download, Loader2, Share2 } from 'lucide-react';
import { canShareFiles, fetchPhotoFiles, saveAsZip } from '../../utils/photoFiles.js';
import { tapFeedback } from '../../utils/haptics.js';

interface DownloadPhotosButtonProps {
  photos: string[]; // Ảnh được phép gửi khách (đã trừ ảnh có SĐT nguồn cũ và video)
  fileName: string; // Tên file zip trên máy tính
  compact?: boolean; // Story 12.6: nút gọn trên thanh hành động (rộng theo chữ, cao 48px)
}

/**
 * Tải ảnh gửi khách (Story 10.3): tải THẲNG từ Cloudinary, không in SĐT lên ảnh, không qua server (logic tải: utils/photoFiles — Story 31.1).
 */
export const DownloadPhotosButton: React.FC<DownloadPhotosButtonProps> = ({ photos, fileName, compact }) => {
  const size = compact ? 'h-12 px-3 shrink-0' : 'w-full h-11 px-3';
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [preparedCount, setPreparedCount] = useState(0);
  const [files, setFiles] = useState<File[]>([]);

  const handlePrepare = async () => {
    setStatus('loading');
    setPreparedCount(0);
    const readyFiles = await fetchPhotoFiles(photos, setPreparedCount);
    if (!readyFiles.length) return setStatus('error');

    if (canShareFiles()) {
      setFiles(readyFiles);
      setStatus('ready'); // iOS chỉ mở bảng chia sẻ trong 1 lần chạm riêng → hiện nút "Lưu N ảnh"
      return;
    }
    await saveAsZip(readyFiles, fileName);
    setStatus('idle');
  };

  const handleShare = async () => {
    try {
      await navigator.share({ files });
      tapFeedback();
    } catch {
      // Người dùng đóng bảng chia sẻ — giữ nguyên ảnh để chia sẻ lại
    }
  };

  if (photos.length === 0) return null;

  if (status === 'ready') {
    return (
      <button type="button" onClick={handleShare} className={`${size} flex items-center justify-center gap-1.5 text-sm font-medium rounded-xl bg-emerald-700 text-white hover:bg-emerald-800`}>
        <Share2 className="w-4 h-4" /> Lưu {files.length} ảnh
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handlePrepare}
      disabled={status === 'loading'}
      className={`${size} flex items-center justify-center gap-1.5 text-sm font-medium rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 disabled:opacity-60`}
    >
      {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
      {status === 'loading' ? `${preparedCount}/${photos.length}` : status === 'error' ? 'Thử lại' : 'Tải ảnh'}
    </button>
  );
};
