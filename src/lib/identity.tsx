import React, { createContext, useContext, useMemo } from 'react';

import { Api } from './api';

// 身分來源。
//
// 第一版先寫死一個真員工的 line_user_id，讓畫面能直接串真資料開發；
// LINE 原生登入（@xmartlabs/react-native-line）之後再補 —— 到時只要把
// 這裡換成登入後拿到的 id，其餘程式一行不用改（都透過 useApi()）。
//
// 劉家君 #75（督導，有排班／打卡／請假資料，適合開發期對照）。
const DEV_LINE_USER_ID = 'U87f400407d0b4495478ca7e40fced22b';

type IdentityValue = {
  lineUserId: string;
  api: Api;
};

const IdentityContext = createContext<IdentityValue | null>(null);

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo<IdentityValue>(() => {
    const lineUserId = DEV_LINE_USER_ID;
    return { lineUserId, api: new Api(lineUserId) };
  }, []);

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

/** 後端存取層。 */
export function useApi(): Api {
  return useIdentity().api;
}
