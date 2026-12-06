import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';

// 連線參數走 EXPO_PUBLIC_（會進到 app bundle）。anon key 是公開的 ——
// 本來就包在前端，RLS 負責擋資料，不是靠藏這把 key 保護。
const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// 身分不走 Supabase Auth —— 沿用 LIFF 那套：把 line_user_id 傳進
// SECURITY DEFINER 的 liff_* RPC，由函式自己解員工。所以這裡關掉
// session 持久化，App 不需要 supabase 的登入態。
export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
