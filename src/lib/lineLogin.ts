// LINE 原生登入封裝（對齊 Flutter core/auth/line_login.dart）。
//
// @xmartlabs/react-native-line 是原生模組 —— Expo Go 跑不起來、要 dev build，
// 且尚未安裝。所以這裡先不 import 它（import 會讓 Metro bundle 失敗），一律回
// 'unavailable'；等出 dev build + 拿到 LINE Login channel secret 再把下面 TODO
// 那段接上即可，login.tsx 一行不用改。
//
// channel ID 沿用現行 LIFF 的 2012816064 —— 換 channel 會讓 line_user_id 變，
// employee_line_accounts 既有綁定會全部對不上（Flutter 版也特別註明這點）。
export const LINE_CHANNEL_ID = '2012816064';

export type LineOutcome =
  | { kind: 'ok'; userId: string; displayName?: string }
  | { kind: 'cancelled' } // 使用者自己取消，不是錯誤，畫面不跳紅字
  | { kind: 'failed'; message: string; detail?: string }
  | { kind: 'unavailable' }; // Expo Go / 尚未接原生 SDK

export async function lineLogin(): Promise<LineOutcome> {
  // TODO(dev build)：安裝 @xmartlabs/react-native-line 後改成——
  //   import Line, { LoginPermission } from '@xmartlabs/react-native-line';
  //   await Line.setup({ channelId: LINE_CHANNEL_ID });
  //   const r = await Line.login({ scopes: [LoginPermission.Profile] });
  //   return { kind: 'ok', userId: r.userProfile!.userId, displayName: r.userProfile?.displayName };
  //   （取消 → { kind:'cancelled' }；其餘錯誤 → { kind:'failed', message, detail }）
  return { kind: 'unavailable' };
}
