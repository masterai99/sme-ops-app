import Constants from 'expo-constants';
import * as Device from 'expo-device';
import type * as NotificationsModule from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

// 推播（Expo push service）。
//
// 流程：要權限 → 拿 Expo push token → 交給後端 app_register_push_token
// （見 sme-ops-system-masterai 的 migration 20261208120000_app_push_tokens）。
// 後端發送時在 data 帶 { url: '/inbox' } 之類的 App 內路徑，點通知就開那頁。
//
// 前提：
// - 要 development / preview / production build，Expo Go 拿不到 token
// - Android：Firebase 專案的 google-services.json + EAS 上傳 FCM V1 金鑰
// - iOS：EAS 管的 APNs 金鑰（eas credentials）
//
// expo-notifications 只在原生載入（require 延後）：網頁版沒有推播，而且光是
// import 這個套件，它就會自己掛 push token 監聽，每頁都在 console 警告
// 「not yet fully supported on web」。伺服器端算繪也因此不會碰到它。

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

let cached: typeof NotificationsModule | null = null;

function notifications(): typeof NotificationsModule | null {
  if (!isNative) return null;
  if (!cached) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-notifications') as typeof NotificationsModule;
    // App 開著時收到推播也照樣跳橫幅
    cached.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
  return cached;
}

// 原生：一啟動就設好前景通知的處理方式（不等到要 token 才設）
notifications();

/**
 * 要推播權限並回傳 Expo push token。拿不到（網頁、模擬器、使用者拒絕）回 null；
 * 設定問題（沒有 projectId、Android 沒 google-services.json）會丟錯。
 * channelName 是 Android 系統設定裡看到的通知類別名稱（請傳翻好的字）。
 */
export async function getPushToken(channelName: string): Promise<string | null> {
  const N = notifications();
  if (!N || !Device.isDevice) return null;

  if (Platform.OS === 'android') {
    // 要在請求權限前建好，Android 13+ 才會跳權限詢問
    await N.setNotificationChannelAsync('default', {
      name: channelName,
      importance: N.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2F6B52',
    });
  }

  let { status, canAskAgain } = await N.getPermissionsAsync();
  if (status !== 'granted' && canAskAgain) {
    ({ status } = await N.requestPermissionsAsync());
  }
  if (status !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) throw new Error('EAS projectId missing from app config');
  const { data } = await N.getExpoPushTokenAsync({ projectId });
  return data;
}

/** 點推播 → 開 data.url 指的 App 內頁面（只接受 / 開頭的路徑）。冷啟動也算。 */
export function useNotificationRouting() {
  useEffect(() => {
    const N = notifications();
    if (!N) return; // 網頁版沒有推播

    const open = (n: NotificationsModule.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')) {
        router.push(url as any);
      }
    };

    // App 是被點通知打開的（冷啟動）
    const last = N.getLastNotificationResponse();
    if (last?.actionIdentifier === N.DEFAULT_ACTION_IDENTIFIER) open(last.notification);

    const sub = N.addNotificationResponseReceivedListener((r) => {
      if (r.actionIdentifier === N.DEFAULT_ACTION_IDENTIFIER) open(r.notification);
    });
    return () => sub.remove();
  }, []);
}
