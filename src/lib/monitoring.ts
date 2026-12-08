import type { ComponentType } from 'react';
import { Platform } from 'react-native';

// 錯誤追蹤（Sentry）。
//
// DSN 走 EXPO_PUBLIC_SENTRY_DSN（DSN 本來就是公開的，會打包進 App）；沒設就
// 整個關掉，本機開發不會亂送。environment 用 EAS Update 的 channel
// （development / preview / production），在 Sentry 上就能分開看。
// Source map：EAS Build 會自動上傳（需要 EAS 環境變數 SENTRY_AUTH_TOKEN、
// SENTRY_ORG、SENTRY_PROJECT）；發 OTA 更新後要另外跑
//   npx sentry-expo-upload-sourcemaps dist
//
// ⚠ @sentry/react-native 用 require 延後載入，伺服器端算繪（網頁版 SSR，
// app.json web.output = "server"）完全不載入：開發伺服器每次 SSR 都重新執行
// 整包程式，光是 import 這個套件就會把每一份舊的模組圖留在記憶體裡（實測每頁
// 約 +130 MB，5 輪 25 頁就 heap out of memory）。不要改回頂層 import。

type SentryModule = typeof import('@sentry/react-native');

/** 網頁版的伺服器端算繪（沒有 window）。 */
const isServerRender = typeof window === 'undefined';

let sentry: SentryModule | null = null;

function load(): SentryModule | null {
  if (isServerRender) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  sentry ??= require('@sentry/react-native') as SentryModule;
  return sentry;
}

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

let started = false;

export function initMonitoring() {
  if (started) return;
  const Sentry = load();
  if (!Sentry) return;
  started = true;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Updates: typeof import('expo-updates') = require('expo-updates');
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
  load()?.setUser(employeeId ? { id: employeeId } : null);
}

export const captureError = (e: unknown) => {
  load()?.captureException(e);
};

/**
 * 根元件包 Sentry（觸控麵包屑、效能 profiler）。只在原生包：網頁版若只在
 * 瀏覽器端包，伺服器端算繪出來的 HTML 會跟瀏覽器對不上（hydration 錯誤）。
 */
export function wrapRoot<P extends Record<string, unknown>>(Root: ComponentType<P>): ComponentType<P> {
  if (Platform.OS === 'web') return Root;
  return load()?.wrap(Root) ?? Root;
}
