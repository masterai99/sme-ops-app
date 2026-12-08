import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import React, { createContext, useContext, useEffect, useState } from 'react';

import { allStrings } from './strings';

/**
 * 多語系。跟 Flutter 版（lib/core/i18n/i18n.dart）同一套做法：
 *
 * 原文一律是繁體中文 —— 程式裡寫的就是中文，`t()` 用中文原文當鍵查譯文。
 * 1. 大量文字住在常數資料裡（表單定義、功能目錄），鍵是中文就能在顯示時
 *    才翻，資料本身不必動。
 * 2. 後端也會回中文（狀態「待審核」、假別「特休」）。查得到就一起翻，
 *    查不到（門市名、人名）原樣顯示。
 *
 * **送進後端或拿來比對的值永遠保持中文**，只有顯示前才過 `t()`。
 *
 * 為什麼是 hook（`const t = useT()`）而不是全域函式：專案開了 React
 * Compiler，它會把 `tr('打卡')` 這種參數不變的呼叫結果快取起來，切換語言
 * 後畫面不會更新。`t` 從 hook 拿、每種語言一個實例，編譯器就知道它變了
 * 要重算。所以：**每個要顯示文字的元件都自己呼叫 `useT()` / `useI18n()`**。
 */

export type AppLang = 'zh' | 'en' | 'vi' | 'th';

export const LANGS: readonly { code: AppLang; nativeName: string }[] = [
  // 選單上用該語言自己的寫法 —— 看不懂中文的人才找得到自己的語言
  { code: 'zh', nativeName: '繁體中文' },
  { code: 'en', nativeName: 'English' },
  { code: 'vi', nativeName: 'Tiếng Việt' },
  { code: 'th', nativeName: 'ไทย' },
];

const COL: Record<Exclude<AppLang, 'zh'>, 0 | 1 | 2> = { en: 0, vi: 1, th: 2 };

type Args = Record<string, string | number | null | undefined>;

/** 翻譯。查不到就回原文 —— 後端給的門市名、人名本來就該原樣顯示。 */
export function translate(lang: AppLang, zh: string, args?: Args): string {
  let s = zh;
  if (lang !== 'zh') {
    const row = allStrings[zh];
    if (row) s = row[COL[lang]];
  }
  if (args) {
    for (const k of Object.keys(args)) s = s.split(`{${k}}`).join(`${args[k] ?? ''}`);
  }
  return s;
}

// ── 日期 ─────────────────────────────────────────────────────────────
// 星期一律用 JS 的 Date#getDay()：0 = 週日 … 6 = 週六。

const WD_SHORT: Record<AppLang, string[]> = {
  zh: ['日', '一', '二', '三', '四', '五', '六'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  vi: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  th: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
};

const WD_LONG: Record<AppLang, string[]> = {
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  vi: ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
  th: ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'],
};

const MONTHS: Record<'en' | 'th', string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  th: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'],
};
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_SHORT_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

/** BCP-47 語系標籤，給 DateTimePicker 的 `locale` 之類用。 */
const LOCALE_TAG: Record<AppLang, string> = { zh: 'zh-Hant-TW', en: 'en', vi: 'vi', th: 'th' };

export type I18n = {
  lang: AppLang;
  locale: string;
  /** `t('打卡')`、`t('{n} 小時', { n: 3 })` */
  t: (zh: string, args?: Args) => string;
  /** 可能是 null 的後端值：有值才翻，沒值給 fallback。 */
  tOr: (value: unknown, fallback?: string) => string;
  /** 星期簡稱：一 / Mon / T2 / จ.（day = Date#getDay()） */
  weekdayShort: (day: number) => string;
  /** 帶前綴的星期簡稱：週一 / Mon / T2 / จ. */
  weekdayLabel: (day: number) => string;
  /** 星期全名：星期一 / Monday / Thứ Hai / วันจันทร์ */
  weekdayLong: (day: number) => string;
  /** 2026 年 12 月 / December 2026 / Tháng 12, 2026 / ธันวาคม 2026 */
  monthYearLabel: (year: number, month: number) => string;
  /** 12 月 8 日 / Dec 8 / 8 thg 12 / 8 ธ.ค. */
  monthDayLabel: (month: number, day: number) => string;
  /** 12 月 / December / Tháng 12 / ธันวาคม */
  monthLabel: (month: number) => string;
};

function build(lang: AppLang): I18n {
  const t = (zh: string, args?: Args) => translate(lang, zh, args);
  const weekdayShort = (day: number) => WD_SHORT[lang][((day % 7) + 7) % 7];
  return {
    lang,
    locale: LOCALE_TAG[lang],
    t,
    tOr: (value, fallback = '') => {
      const s = `${value ?? ''}`.trim();
      return !s || s === 'null' ? fallback : t(s);
    },
    weekdayShort,
    weekdayLabel: (day) => (lang === 'zh' ? `週${weekdayShort(day)}` : weekdayShort(day)),
    weekdayLong: (day) => WD_LONG[lang][((day % 7) + 7) % 7],
    monthYearLabel: (y, m) =>
      lang === 'zh' ? `${y} 年 ${m} 月` : lang === 'vi' ? `Tháng ${m}, ${y}` : `${MONTHS[lang][m - 1]} ${y}`,
    monthDayLabel: (m, d) =>
      lang === 'zh'
        ? `${m} 月 ${d} 日`
        : lang === 'en'
          ? `${MONTHS_SHORT_EN[m - 1]} ${d}`
          : lang === 'vi'
            ? `${d} thg ${m}`
            : `${d} ${MONTHS_SHORT_TH[m - 1]}`,
    monthLabel: (m) => (lang === 'zh' ? `${m} 月` : lang === 'vi' ? `Tháng ${m}` : MONTHS[lang][m - 1]),
  };
}

// 每種語言一個固定實例：同語言時 identity 不變（不白白重畫），換語言就換
const INSTANCES = Object.fromEntries(LANGS.map((l) => [l.code, build(l.code)])) as Record<AppLang, I18n>;

// ── 目前語言：Provider 與 hooks ────────────────────────────────────────

const KEY = 'app_lang';

function isLang(v: unknown): v is AppLang {
  return LANGS.some((l) => l.code === v);
}

/** 沒選過語言時跟著手機系統走；系統語言不支援就用中文。 */
function systemLang(): AppLang {
  try {
    for (const l of getLocales()) {
      if (isLang(l.languageCode)) return l.languageCode;
    }
  } catch {
    /* 拿不到就用中文 */
  }
  return 'zh';
}

type LangValue = { i18n: I18n; setLang: (l: AppLang) => void };

const LangContext = createContext<LangValue>({ i18n: INSTANCES.zh, setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang | null>(null);

  // 先把語言定下來再畫第一個畫面 —— 否則會先閃一下中文
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((saved) => {
        if (alive) setLangState(isLang(saved) ? saved : systemLang());
      });
    return () => {
      alive = false;
    };
  }, []);

  const setLang = (l: AppLang) => {
    setLangState(l);
    // 存不進去只是下次開啟要再選一次，不影響這次
    AsyncStorage.setItem(KEY, l).catch(() => {});
  };

  if (!lang) return null;
  return <LangContext.Provider value={{ i18n: INSTANCES[lang], setLang }}>{children}</LangContext.Provider>;
}

/** 目前語言的翻譯與日期格式。 */
export function useI18n(): I18n {
  return useContext(LangContext).i18n;
}

/** 只需要翻譯函式時用這個：`const t = useT();` */
export function useT(): I18n['t'] {
  return useContext(LangContext).i18n.t;
}

/** 讀目前語言與切換語言（語言選單用）。 */
export function useLang(): { lang: AppLang; setLang: (l: AppLang) => void } {
  const { i18n, setLang } = useContext(LangContext);
  return { lang: i18n.lang, setLang };
}
