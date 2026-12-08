// Sentry 版的 Expo Metro 設定：產生 debug ID，讓上傳的 source map 對得上
// （EAS Build 會自動上傳；EAS Update 要另外跑 sentry-expo-upload-sourcemaps）。
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
