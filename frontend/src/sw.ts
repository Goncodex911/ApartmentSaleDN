/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute, PrecacheEntry } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

/**
 * Service Worker riêng (Story 27.3, chế độ injectManifest): giữ nguyên hành vi PWA của Story 9.1
 * (precache, cache ảnh, Bảng hàng ngoại tuyến, hỏi trước khi cập nhật) + nhận thông báo đẩy nhắc lịch hẹn.
 */
declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (PrecacheEntry | string)[] };

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }));

// Ảnh căn đã xem 1 lần → mở tức thì, tiết kiệm 4G (tối đa 50 ảnh gần nhất)
registerRoute(
  ({ url }) => url.hostname === 'res.cloudinary.com' && url.pathname.includes('/image/'),
  new CacheFirst({
    cacheName: 'apartment-images',
    plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 30 * 24 * 3600 })],
  })
);

// Bảng hàng: ưu tiên mạng, mất mạng (hoặc chờ quá 4 giây) → bản đã lưu. Tên cache dùng chung với utils/offlineCache.ts
registerRoute(
  ({ url, request }) => request.method === 'GET' && /^\/api\/v1\/apartments(\/search)?\/?$/.test(url.pathname),
  new NetworkFirst({
    cacheName: 'api-apartments',
    networkTimeoutSeconds: 4,
    plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 7 * 24 * 3600 })],
  })
);

// registerType 'prompt': chỉ kích hoạt bản mới khi người dùng bấm "Cập nhật"
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

interface PushData {
  title?: string;
  body?: string;
  tag?: string;
  url?: string;
  actions?: { action: string; title: string }[];
}

self.addEventListener('push', (event) => {
  let data: PushData = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = { body: event.data?.text() };
  }
  // renotify / vibrate / actions chưa có trong kiểu NotificationOptions của TypeScript
  const options = {
    body: data.body,
    tag: data.tag,
    renotify: Boolean(data.tag),
    requireInteraction: true,
    vibrate: [500, 200, 500, 200, 500],
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    actions: data.actions ?? [],
    data: { url: data.url || '/' },
  } as NotificationOptions;
  event.waitUntil(self.registration.showNotification(data.title || 'ApartmentDN', options));
});

// Bấm thông báo → mở / focus app tại trang khách. Nút hành động → kèm &action=... để app tự gọi API
// (Service Worker không giữ token đăng nhập nên không gọi API trực tiếp từ đây).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const base: string = event.notification.data?.url || '/';
  const target = new URL(event.action ? `${base}${base.includes('?') ? '&' : '?'}action=${event.action}` : base, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const client = windows.find((item) => item.url.startsWith(self.location.origin));
      if (!client) {
        await self.clients.openWindow(target);
        return;
      }
      await client.focus();
      await client.navigate(target).catch(() => self.clients.openWindow(target));
    })()
  );
});
