import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { Api } from './api';

// 身分來源。
//
// 登入一次就一直維持登入 —— App 啟動時從裝置讀回上次的身分（AsyncStorage），
// 有存就沿用，不會每次都要重登；只有按「登出」才清掉、才需要再登入。
//
// LINE 原生登入（@xmartlabs/react-native-line）之後接上後，登入成功拿到的
// line_user_id 只要呼叫 login(id) 存進來即可，其餘程式一行不用改（都透過 useApi()）。
//
// 還沒接上真登入前，fallback 用劉家君 #75（督導，有排班／打卡／請假資料，適合開發期對照）。
const STORAGE_KEY = 'sme.lineUserId';
const DEV_LINE_USER_ID = 'U87f400407d0b4495478ca7e40fced22b';

type IdentityValue = {
  lineUserId: string;
  api: Api;
  ready: boolean; // 已讀完裝置上的持久化身分
  login: (id: string) => Promise<void>;
  logout: () => Promise<void>;
};

const IdentityContext = createContext<IdentityValue | null>(null);

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const [lineUserId, setLineUserId] = useState<string>(DEV_LINE_USER_ID);
  const [ready, setReady] = useState(false);

  // 啟動時讀回上次登入身分
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setLineUserId(saved);
      } catch {
        // 讀不到就用 fallback，不擋啟動
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const login = useCallback(async (id: string) => {
    setLineUserId(id);
    try { await AsyncStorage.setItem(STORAGE_KEY, id); } catch { /* 存不進去不致命，當次仍可用 */ }
  }, []);

  const logout = useCallback(async () => {
    try { await AsyncStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    setLineUserId(DEV_LINE_USER_ID);
  }, []);

  const api = useMemo(() => new Api(lineUserId), [lineUserId]);
  const value = useMemo<IdentityValue>(
    () => ({ lineUserId, api, ready, login, logout }),
    [lineUserId, api, ready, login, logout],
  );

  return (
    <IdentityContext.Provider value={value}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentity(): IdentityValue {
  const v = useContext(IdentityContext);
  if (!v) throw new Error('useIdentity 必須在 IdentityProvider 內使用');
  return v;
}

/** 後端存取層。 */
export function useApi(): Api {
  return useIdentity().api;
}
