import { useCallback, useEffect, useState } from 'react';
import { notificationApi } from '../api/notificationApi.js';
import { base64UrlToUint8Array, isIosBrowserTab, isStandaloneApp, pushSupported } from '../utils/webPush.js';

export type PushState = 'loading' | 'unsupported' | 'ios-install' | 'server-off' | 'denied' | 'off' | 'on';

const currentSubscription = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;

/** Bật / tắt thông báo đẩy trên máy này (Story 27.3 AC4). Chỉ xin quyền khi người dùng bấm nút. */
export function usePushSubscription() {
  const [state, setState] = useState<PushState>('loading');
  const [publicKey, setPublicKey] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (isIosBrowserTab(navigator.userAgent, isStandaloneApp(), navigator.maxTouchPoints)) return setState('ios-install');
    if (!pushSupported()) return setState('unsupported');
    try {
      const key = await notificationApi.pushKey();
      setPublicKey(key.publicKey);
      if (!key.enabled) return setState('server-off');
      if (Notification.permission === 'denied') return setState('denied');
      setState((await currentSubscription()) ? 'on' : 'off');
    } catch {
      setState('off');
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const enable = async () => {
    if (!publicKey) return;
    if ((await Notification.requestPermission()) !== 'granted') return setState('denied');
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) throw new Error('Ứng dụng chưa sẵn sàng nhận thông báo, hãy tải lại trang rồi thử lại');
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToUint8Array(publicKey) }));
    await notificationApi.pushSubscribe(subscription.toJSON());
    setState('on');
  };

  const disable = async () => {
    const subscription = await currentSubscription();
    if (subscription) {
      await notificationApi.pushUnsubscribe(subscription.endpoint).catch(() => undefined);
      await subscription.unsubscribe();
    }
    setState('off');
  };

  return { state, enable, disable, sendTest: notificationApi.pushTest };
}
