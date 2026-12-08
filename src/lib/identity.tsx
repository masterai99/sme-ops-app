import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

import { Api } from './api';

// 身分來源（對齊 Flutter 版 auth_provider/session_store）。
//
// 登入一次就維持登入 —— 把 line_user_id 收進裝置的安全儲存（iOS Keychain /
// Android Keystore，透過 expo-secure-store），之後直接沿用，只有登出才清掉。
// 後端 liff_* RPC 以 p_line_user_id 認人，信任模型與 LIFF 相同。
//
// 真 LINE 原生登入（@xmartlabs/react-native-line）要等 dev build + channel 設定；
// Expo Go 收不到原生 SDK，開發期用登入頁的「手動輸入 ID」頂著（見 login.tsx）。

const KEY_ID = 'line_user_id';
const KEY_NAME = 'line_display_name';

// 劉家君 #75 —— 開發手動登入的預設身分（有排班/打卡/請假資料，適合對照）。
export const DEV_LINE_USER_ID = 'U87f400407d0b4495478ca7e40fced22b';

type IdentityValue = {
  lineUserId: string | null; // null = 尚未登入
  displayName: string | null;
  ready: boolean; // 已讀完安全儲存
  api: Api; // 永遠可用（未登入時以空字串建，呼叫會失敗但畫面已被導走）
  signIn: (lineUserId: string, displayName?: string | null) => Promise<void>;
  signOut: () => Promise<void>;
};

const IdentityContext = createContext<IdentityValue | null>(null);

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const [lineUserId, setLineUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // 啟動時讀回上次登入身分
  useEffect(() => {
    (async () => {
      try {
        const id = await SecureStore.getItemAsync(KEY_ID);
        if (id) {
          setLineUserId(id);
          setDisplayName(await SecureStore.getItemAsync(KEY_NAME));
        }
      } catch {
        // 讀不到就當未登入，至少還能重新登入
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const signIn = useCallback(async (id: string, name?: string | null) => {
    setLineUserId(id);
    setDisplayName(name ?? null);
    try {
      await SecureStore.setItemAsync(KEY_ID, id);
      if (name) await SecureStore.setItemAsync(KEY_NAME, name);
    } catch { /* 存不進去不致命，當次仍可用 */ }
  }, []);

  const signOut = useCallback(async () => {
    setLineUserId(null);
    setDisplayName(null);
    try {
      await SecureStore.deleteItemAsync(KEY_ID);
      await SecureStore.deleteItemAsync(KEY_NAME);
    } catch { /* ignore */ }
  }, []);

  const api = useMemo(() => new Api(lineUserId ?? ''), [lineUserId]);
  const value = useMemo<IdentityValue>(
    () => ({ lineUserId, displayName, ready, api, signIn, signOut }),
    [lineUserId, displayName, ready, api, signIn, signOut],
  );

  return (
    <IdentityContext.Provider value={value}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentity(): IdentityValue {
  const v = useContext(IdentityContext);
  if (!v) throw new Error('useIdentity 必須在 IdentityProvider 內使用'); // i18n-ok 開發者錯誤，不會顯示給使用者
  return v;
}

/** 後端存取層（已登入畫面才呼叫；未登入時 gate 會先把人導去登入頁）。 */
export function useApi(): Api {
  return useIdentity().api;
}
