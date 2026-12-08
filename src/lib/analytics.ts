// 使用分析（Firebase Analytics，經 React Native Firebase）。
//
// 拿不到 Firebase 時全部變 no-op，不讓分析把 App 弄壞：
// - Expo Go：沒有這個原生模組
// - 還沒放 google-services.json / GoogleService-Info.plist 的開發 build
//   （app.config.js 會把 Firebase 拿掉）
//
// 只送畫面名稱和少量事件；不送姓名、LINE id 這類個資，使用者只用員工 id。

type AnalyticsModule = typeof import('@react-native-firebase/analytics');
type Analytics = ReturnType<AnalyticsModule['getAnalytics']>;

let cached: { mod: AnalyticsModule; analytics: Analytics } | null | undefined;

function client() {
  if (cached !== undefined) return cached;
  try {
    // 用 require 而不是 import：Expo Go 裡這行會丟錯，要接得住
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod: AnalyticsModule = require('@react-native-firebase/analytics');
    cached = { mod, analytics: mod.getAnalytics() };
  } catch {
    cached = null;
  }
  return cached;
}

function run(fn: (c: NonNullable<typeof cached>) => unknown) {
  const c = client();
  if (!c) return;
  // 同步丟錯、非同步失敗都接住：分析送不出去不影響使用
  Promise.resolve()
    .then(() => fn(c))
    .catch(() => {});
}

/** 記一次畫面瀏覽。name 用路由路徑（/clock、/form/leave…）。 */
export function trackScreen(name: string, screenClass?: string) {
  run(({ mod, analytics }) =>
    mod.logScreenView(analytics, { screen_name: name, screen_class: screenClass ?? name })
  );
}

/** 自訂事件。名稱用 snake_case 英文（Firebase 限 40 字、英數與底線）。 */
export function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  run(({ mod, analytics }) => mod.logEvent(analytics, name, params));
}

export function setAnalyticsUser(employeeId: string | null, lang?: string) {
  run(async ({ mod, analytics }) => {
    await mod.setUserId(analytics, employeeId);
    if (lang) await mod.setUserProperty(analytics, 'app_lang', lang);
  });
}
