import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPhotoFiles, sendablePhotos } from '../src/utils/photoFiles';

afterEach(() => vi.unstubAllGlobals());

describe('sendablePhotos (Story 31.1)', () => {
  it('bỏ video + ảnh có SĐT nguồn cũ, giới hạn số ảnh', () => {
    const apartment = {
      images: ['a.jpg', 'b.jpg', 'https://res.cloudinary.com/x/video/upload/v.mp4', 'c.jpg', 'd.jpg'],
      hiddenImages: ['b.jpg'],
    };
    expect(sendablePhotos(apartment)).toEqual(['a.jpg', 'c.jpg', 'd.jpg']);
    expect(sendablePhotos(apartment, 2)).toEqual(['a.jpg', 'c.jpg']);
  });
});

describe('fetchPhotoFiles', () => {
  it('ảnh lỗi bỏ qua, giữ đúng thứ tự, báo tiến độ', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('bad') ? new Response('', { status: 404 }) : new Response(new Blob(['x'])))));
    const progress = vi.fn();
    const files = await fetchPhotoFiles(['https://x/1.jpg', 'https://x/bad.jpg', 'https://x/3.jpg'], progress);
    expect(files.map((file) => file.name)).toEqual(['anh-1.jpg', 'anh-3.jpg']);
    expect(progress).toHaveBeenLastCalledWith(2);
  });
});
