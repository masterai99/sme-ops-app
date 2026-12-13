// 動態設定：靜態的都在 app.json，這裡只處理 Firebase。
//
// React Native Firebase 的 config plugin 找不到 google-services.json /
// GoogleService-Info.plist 會讓 prebuild 直接失敗。檔案從 Firebase 主控台
// 下載（Android 套件名 / iOS Bundle ID 都是 com.smeops.hr），兩種放法擇一：
//   1. 放在專案根目錄（google-services.json、GoogleService-Info.plist）
//   2. EAS 的 file 類型環境變數 GOOGLE_SERVICES_JSON / GOOGLE_SERVICE_INFO_PLIST
//
// 檔案還沒到位時：開發／預覽 build 拿掉 Firebase 照樣能 build（Analytics 變
// no-op、Android 拿不到推播 token）；production build 直接擋下，不讓
// 沒有分析和推播的正式版悄悄發出去。
const fs = require('node:fs');
const path = require('node:path');

const FIREBASE_PLUGINS = ['@react-native-firebase/app', '@react-native-firebase/analytics'];

// Sentry：正式版建置前的檢查。只警告、不擋建置 —— 少了 Sentry 對使用者沒有影響，
// 但會悄悄失去當機回報，建置紀錄裡至少要看得到。
// 原生建置的 source map 上傳在沒有 SENTRY_AUTH_TOKEN 時會讓整個 build 失敗
// （iOS 的 sentry-cli 步驟報 error、Android 的 Gradle 外掛同樣），所以 eas.json 各個
// 建置設定都先設了 SENTRY_DISABLE_AUTO_UPLOAD=true；補齊 token 後再拿掉（見 src/lib/monitoring.ts）。
function checkSentry() {
  if (process.env.EAS_BUILD_PROFILE !== 'production') return;
  const uploadOff = process.env.SENTRY_DISABLE_AUTO_UPLOAD === 'true';
  const hasToken = !!process.env.SENTRY_AUTH_TOKEN;
  if (!process.env.EXPO_PUBLIC_SENTRY_DSN) {
    console.warn('[app.config] 沒有 EXPO_PUBLIC_SENTRY_DSN —— 這個正式版不會回報當機（隱私權政策與商店資料安全性表單都有寫 Sentry，請補上）');
  }
  if (!uploadOff && !hasToken) {
    console.warn('[app.config] 沒有 SENTRY_AUTH_TOKEN 又沒關閉自動上傳 —— 原生建置的 Sentry 上傳步驟會讓 build 失敗');
  }
  if (uploadOff && hasToken) {
    console.warn('[app.config] SENTRY_AUTH_TOKEN 已設，但 SENTRY_DISABLE_AUTO_UPLOAD=true —— source map 不會上傳，Sentry 的錯誤堆疊會是壓縮過的');
  }
}

module.exports = ({ config }) => {
  checkSentry();
  const androidFile = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  const iosFile = process.env.GOOGLE_SERVICE_INFO_PLIST ?? './GoogleService-Info.plist';
  const hasAndroid = fs.existsSync(path.resolve(__dirname, androidFile));
  const hasIos = fs.existsSync(path.resolve(__dirname, iosFile));

  if (!hasAndroid && !hasIos) {
    if (process.env.EAS_BUILD_PROFILE === 'production') {
      throw new Error(
        'Firebase 設定檔不在：production build 需要 google-services.json / GoogleService-Info.plist（見 app.config.js 註解）'
      );
    }
    if (process.env.EAS_BUILD || process.env.EXPO_DEBUG) {
      console.warn('[app.config] 沒有 Firebase 設定檔 —— 這個 build 不含 Firebase Analytics，Android 推播也拿不到 token');
    }
    return config;
  }

  return {
    ...config,
    android: { ...config.android, ...(hasAndroid && { googleServicesFile: androidFile }) },
    ios: { ...config.ios, ...(hasIos && { googleServicesFile: iosFile }) },
    plugins: [...config.plugins, ...FIREBASE_PLUGINS],
  };
};
