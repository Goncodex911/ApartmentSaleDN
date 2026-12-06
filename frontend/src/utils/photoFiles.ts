import { downloadSizeUrl } from './cloudinaryImage.js';
import { createZip } from './zip.js';
import { isTouchDevice } from './device.js';
import { splitMedia } from './media.js';

/**
 * Story 10.3 → 31.1: tải ảnh căn thành File để gửi khách — dùng chung cho nút "Tải ảnh" (chi tiết căn) và "Gửi tin + ảnh" (thẻ căn).
 * Tải THẲNG từ Cloudinary (cỡ 1600px), song song 4 ảnh; ảnh lỗi bỏ qua, các ảnh khác vẫn tải.
 */
const PARALLEL = 4;
export const MAX_SEND_PHOTOS = 10; // Khay chia sẻ / Zalo nhận tốt tới khoảng 10 ảnh mỗi lần

/** Ảnh được phép gửi khách: bỏ video và ảnh có SĐT nguồn cũ (Story 5.2). */
export const sendablePhotos = (apartment: { images?: string[]; videos?: string[]; hiddenImages?: string[] }, max = Infinity) =>
  splitMedia(apartment)
    .images.filter((url) => !apartment.hiddenImages?.includes(url))
    .slice(0, max);

export async function fetchPhotoFiles(urls: string[], onProgress?: (done: number) => void): Promise<File[]> {
  const results: File[] = [];
  const queue = urls.map((url, index) => ({ url, index }));
  let done = 0;
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        try {
          const res = await fetch(downloadSizeUrl(job.url));
          if (!res.ok) continue;
          results[job.index] = new File([await res.blob()], `anh-${job.index + 1}.jpg`, { type: 'image/jpeg' });
          onProgress?.(++done);
        } catch {
          // Ảnh lỗi → bỏ qua
        }
      }
    })
  );
  return results.filter(Boolean); // Giữ đúng thứ tự ảnh
}

/** Điện thoại có khay chia sẻ file (iOS / Android) → gửi / lưu thẳng; máy tính → tải ZIP. */
export function canShareFiles(): boolean {
  try {
    const probe = new File([''], 'probe.jpg', { type: 'image/jpeg' });
    return isTouchDevice() && Boolean(navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
}

export async function saveAsZip(files: File[], fileName: string) {
  const entries = await Promise.all(files.map(async (file) => ({ name: file.name, data: new Uint8Array(await file.arrayBuffer()) })));
  const url = URL.createObjectURL(createZip(entries));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
