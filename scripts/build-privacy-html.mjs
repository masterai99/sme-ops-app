// 由 assets/legal/privacy-policy.json 產生網頁版，放在 docs/01hr/，整個資料夾上傳到
// https://01hr.findyourlight.tw/：
//   privacy.html         隱私權政策（App Store／Google Play 上架要填的公開網址）
//   delete-account.html  刪除帳號說明（Google Play「帳號刪除」要求的網頁）
//   support.html         支援頁（App Store「支援網址」必填）
//   terms.html           使用條款（assets/legal/terms.json）
//
//   node scripts/build-privacy-html.mjs
//
// App 內 /privacy 畫面讀同一份 JSON，兩邊內容永遠一致。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const policy = JSON.parse(fs.readFileSync(path.join(root, 'assets/legal/privacy-policy.json'), 'utf8'));
const terms = JSON.parse(fs.readFileSync(path.join(root, 'assets/legal/terms.json'), 'utf8'));

const NL = '\n';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fill = (s, lang) =>
  esc(s.replaceAll('{operator}', lang === 'zh' ? policy.operator : policy.operatorEn).replaceAll('{email}', policy.email));
const htmlLang = (lang) => (lang === 'zh' ? 'zh-Hant-TW' : 'en');
const sectionsHtml = (secs, lang) =>
  secs.map((s) => [`  <h2>${esc(s.h)}</h2>`, ...s.p.map((p) => `  <p>${fill(p, lang)}</p>`)].join(NL)).join(NL);

const policySection = (lang, doc = policy) => {
  const d = doc[lang];
  return [
    `<section id="${lang}" lang="${htmlLang(lang)}">`,
    `  <h1>${esc(d.title)}</h1>`,
    `  <p class="updated">${esc(d.updated)}</p>`,
    `  <p>${fill(d.intro, lang)}</p>`,
    sectionsHtml(d.sections, lang),
    '</section>',
  ].join(NL);
};

// 刪除帳號頁：政策第 6 節（刪除帳號）＋第 7 節（你的權利／聯絡方式）
const deletionSection = (lang) => {
  const d = policy[lang];
  const title = lang === 'zh' ? '01hr 刪除帳號' : 'Delete your 01hr account';
  const picked = d.sections.filter((s) => /^(6|7)\./.test(s.h));
  return [`<section id="${lang}" lang="${htmlLang(lang)}">`, `  <h1>${esc(title)}</h1>`, sectionsHtml(picked, lang), '</section>'].join(NL);
};

const page = (title, body) => `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang TC", "Noto Sans TC", sans-serif;
         max-width: 760px; margin: 0 auto; padding: 24px 20px 64px; color: #1E293B; line-height: 1.7; background: #F8FAFC; }
  nav { margin-bottom: 24px; font-size: 14px; }
  nav a { color: #2F6B52; margin-right: 16px; }
  nav .links { float: right; } nav .links a { margin: 0 0 0 14px; }
  @media (max-width: 560px) { nav .links { float: none; display: block; margin-top: 8px; } nav .links a { margin: 0 14px 0 0; } }
  h1 { font-size: 24px; margin: 8px 0 4px; }
  h2 { font-size: 17px; margin: 28px 0 6px; }
  p { margin: 8px 0; color: #334155; }
  .contact { background: #EAF3EE; border-radius: 10px; padding: 12px 14px; }
  a { color: #2F6B52; }
  .updated { color: #64748B; font-size: 13px; margin-bottom: 16px; }
  section + section { margin-top: 56px; padding-top: 32px; border-top: 1px solid #E2E8F0; }
</style>
</head>
<body>
<nav><a href="#zh">中文</a><a href="#en">English</a><span class="links"><a href="support.html">支援 Support</a><a href="privacy.html">隱私 Privacy</a><a href="terms.html">條款 Terms</a><a href="delete-account.html">刪除帳號 Delete account</a></span></nav>
${body}
</body>
</html>
`;

// 支援頁：聯絡方式＋常見問題。內容不多，直接寫在這裡（中英各一份）
const SUPPORT = {
  zh: {
    title: '01hr 支援',
    intro: '01hr 是公司人事系統的員工 App：打卡、請假、班表與薪資單。大部分問題（帳號、假別、薪資、班表）由你公司的人資處理；App 本身的問題請寫信給我們。',
    contact: '聯絡我們：{email}（請附上公司名稱、你的姓名與手機型號，我們會在 2 個工作天內回覆）。',
    faq: [
      ['怎麼登入？', '用你平常收公司通知的 LINE 帳號登入。第一次登入要輸入公司統一編號與你的姓名完成綁定。'],
      ['查不到我的名字／綁定失敗', '公司要先在人事系統建立你的員工資料。請確認姓名與人資登記的一致，或聯絡人資。'],
      ['打卡說我不在範圍內', '請開啟定位權限並到戶外或窗邊重試；支援其他門市或外勤時可用「外出模式」。仍有問題請聯絡人資確認門市打卡範圍。'],
      ['收不到推播', '到手機「設定 → 通知」確認 01hr 的通知已開啟，再重新開啟 App 一次。'],
      ['假別餘額或薪資不對', '這些資料由公司人資維護，請直接聯絡你公司的人資。'],
      ['怎麼刪除帳號？', 'App 內「更多 → 刪除帳號」。說明見 <a href="delete-account.html">刪除帳號</a>。'],
    ],
  },
  en: {
    title: '01hr Support',
    intro: '01hr is the employee app for your company\'s HR system: clock in, leave requests, schedules and payslips. Most questions (account, leave types, pay, schedules) are handled by your company\'s HR team; for problems with the app itself, email us.',
    contact: 'Contact: {email} (please include your company name, your name and your phone model; we reply within 2 business days).',
    faq: [
      ['How do I sign in?', 'Sign in with the LINE account you use for company notices. The first time, enter your company tax ID and your name to link your account.'],
      ['My name isn\'t found / linking fails', 'Your company must create your employee record first. Check that your name matches what HR has on file, or contact HR.'],
      ['Clock-in says I\'m out of range', 'Turn on location permission and retry outdoors or near a window. Use off-site mode when working at another store or outside. If it still fails, ask HR to check your store\'s clock-in range.'],
      ['I don\'t get notifications', 'In your phone\'s Settings → Notifications, make sure 01hr is allowed, then reopen the app.'],
      ['My leave balance or pay looks wrong', 'This data is maintained by your company\'s HR team. Please contact them directly.'],
      ['How do I delete my account?', 'In the app, go to More → Delete account. See <a href="delete-account.html">Delete account</a>.'],
    ],
  },
};
const mail = () => `<a href="mailto:${policy.email}">${policy.email}</a>`;
const supportSection = (lang) => {
  const d = SUPPORT[lang];
  return [
    `<section id="${lang}" lang="${htmlLang(lang)}">`,
    `  <h1>${esc(d.title)}</h1>`,
    `  <p>${esc(d.intro)}</p>`,
    `  <p class="contact">${esc(d.contact).replace('{email}', mail())}</p>`,
    ...d.faq.map(([q, a]) => `  <h2>${esc(q)}</h2>${NL}  <p>${a}</p>`), // a 含站內連結，內容是上面寫死的字
    '</section>',
  ].join(NL);
};

const out = path.join(root, 'docs/01hr');
fs.mkdirSync(out, { recursive: true });
const write = (name, title, body) => fs.writeFileSync(path.join(out, name), page(title, body));
write('privacy.html', '01hr 隱私權政策 · Privacy Policy', policySection('zh') + NL + policySection('en'));
write('delete-account.html', '01hr 刪除帳號 · Delete account', deletionSection('zh') + NL + deletionSection('en'));
write('support.html', '01hr 支援 · Support', supportSection('zh') + NL + supportSection('en'));
write('terms.html', '01hr 使用條款 · Terms of Use', policySection('zh', terms) + NL + policySection('en', terms));
console.log('docs/01hr/{privacy,delete-account,support,terms}.html written (policy ' + policy.version + ', terms ' + terms.version + ')');
