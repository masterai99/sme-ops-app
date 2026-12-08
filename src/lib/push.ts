import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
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

// App 開著時收到推播也照樣跳橫幅。網頁版沒有推播（含伺服器端算繪），不設。
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * 要推播權限並回傳 Expo push token。拿不到（模擬器、使用者拒絕）回 null；
 * 設定問題（沒有 projectId、Android 沒 google-services.json）會丟錯。
 * channelName 是 Android 系統設定裡看到的通知類別名稱（請傳翻好的字）。
 */
export async function getPushToken(channelName: string): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;

  if (Platform.OS === 'android') {
    // 要在請求權限前建好，Android 13+ 才會跳權限詢問
    await Notifications.setNotificationChannelAsync('default', {
      name: channelName,
      // eslint 的 import/namespace 解析不到這個 enum（tsc 看得到、執行期也有）
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2F6B52',
    });
  }

  let { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status !== 'granted' && canAskAgain) {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) throw new Error('EAS projectId missing from app config');
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}

/** 點推播 → 開 data.url 指的 App 內頁面（只接受 / 開頭的路徑）。冷啟動也算。 */
export function useNotificationRouting() {
  useEffect(() => {
    // 網頁版沒有推播：getLastNotificationResponse 在 web 會直接丟錯
    if (Platform.OS === 'web') return;

    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')) {
        router.push(url as any);
      }
    };

    // App 是被點通知打開的（冷啟動）
    const last = Notifications.getLastNotificationResponse();
    if (last?.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) open(last.notification);

    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      if (r.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) open(r.notification);
    });
    return () => sub.remove();
  }, []);
}
