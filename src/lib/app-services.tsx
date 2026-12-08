import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { usePathname, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useI18n } from '@/i18n';
import { setAnalyticsUser, trackScreen } from './analytics';
import { useApi } from './identity';
import { captureError, setMonitoringUser } from './monitoring';
import { getPushToken, useNotificationRouting } from './push';

/**
 * 背景服務：畫面瀏覽、使用者身分、推播註冊、點通知導頁。不畫任何東西，
 * 放在 Provider 裡面（要用到身分與語言）。
 */
export function AppServices() {
  const api = useApi();
  const { lang, t } = useI18n();
  const pathname = usePathname();
  const segments = useSegments();
  const screenClass = segments.join('/') || 'index';

  useNotificationRouting();

  // 畫面瀏覽：路徑當名稱，路由樣板（form/[id]）當類別
  useEffect(() => {
    trackScreen(pathname, screenClass);
  }, [pathname, screenClass]);

  // 身分：Sentry 與 Analytics 都只帶員工 id
  useEffect(() => {
    let alive = true;
    api
      .me()
      .then((me) => {
        if (!alive) return;
        const id = me?.id != null ? String(me.id) : null;
        setMonitoringUser(id);
        setAnalyticsUser(id, lang);
      })
      .catch(captureError);
    return () => {
      alive = false;
    };
  }, [api, lang]);

  // 推播：啟動時註冊；換語言再註冊一次，後端才知道要用哪個語言發
  const channelName = t('通知');
  useEffect(() => {
    let alive = true;
    (async () => {
      const token = await getPushToken(channelName);
      if (!token || !alive || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;
      await api.registerPushToken({
        token,
        platform: Platform.OS,
        deviceName: Device.modelName,
        appVersion: Constants.expoConfig?.version ?? null,
        locale: lang,
      });
    })().catch(captureError);
    return () => {
      alive = false;
    };
  }, [api, lang, channelName]);

  return null;
}
