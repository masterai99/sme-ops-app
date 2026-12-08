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

module.exports = ({ config }) => {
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
