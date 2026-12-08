// Metro 設定。
//
// 正式打包（expo export / export:embed —— EAS Build 與 eas update 都走這條，
// NODE_ENV=production）才套 Sentry 版設定：它幫 bundle 與 source map 加 debug ID，
// 上傳到 Sentry 的 source map 才對得上。
//
// 開發伺服器（expo start，NODE_ENV=development）不套：Sentry 的 Metro 設定會讓
// 開發伺服器每次送 bundle 記憶體就漲一截，網頁版點個幾十頁就 heap out of memory
// （@sentry/react-native 8.28.1 實測：4 GB 約 80 次 bundle 請求、8 GB 約 180 次）。
// 開發時本來就不上傳 source map，少了 debug ID 不影響。
const { getDefaultConfig } = require('expo/metro-config');
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports =
  process.env.NODE_ENV === 'production' ? getSentryExpoConfig(__dirname) : getDefaultConfig(__dirname);
