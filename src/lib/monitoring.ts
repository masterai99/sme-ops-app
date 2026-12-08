import * as Sentry from '@sentry/react-native';
import * as Updates from 'expo-updates';

// 錯誤追蹤（Sentry）。
//
// DSN 走 EXPO_PUBLIC_SENTRY_DSN（DSN 本來就是公開的，會打包進 App）；沒設就
// 整個關掉，本機開發不會亂送。environment 用 EAS Update 的 channel
// （development / preview / production），在 Sentry 上就能分開看。
// Source map：EAS Build 會自動上傳（需要 EAS 環境變數 SENTRY_AUTH_TOKEN、
// SENTRY_ORG、SENTRY_PROJECT）；發 OTA 更新後要另外跑
//   npx sentry-expo-upload-sourcemaps dist

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

let started = false;

export function initMonitoring() {
  if (started) return;
  started = true;
  Sentry.init({
    dsn,
    enabled: !!dsn,
    environment: __DEV__ ? 'local' : (Updates.channel ?? 'unknown'),
    // 效能追蹤抽樣：正式版 20%，夠看趨勢又不會燒額度
    tracesSampleRate: __DEV__ ? 1 : 0.2,
    // 不送 IP、裝置名稱這類個資；使用者只帶員工 id（setMonitoringUser）
    sendDefaultPii: false,
    integrations: [Sentry.expoRouterIntegration()],
  });
}

/** 綁定目前員工。只送內部員工 id，不送姓名、LINE id。 */
export function setMonitoringUser(employeeId: string | null) {
  Sentry.setUser(employeeId ? { id: employeeId } : null);
}

export const captureError = (e: unknown) => {
  Sentry.captureException(e);
};

export const wrapRoot = Sentry.wrap;
