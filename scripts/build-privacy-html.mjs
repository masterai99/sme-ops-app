// 由 assets/legal/privacy-policy.json 產生網頁版：
//   docs/privacy.html         隱私權政策（App Store／Google Play 上架要填的公開網址）
//   docs/delete-account.html  刪除帳號說明（Google Play「帳號刪除」要求的網頁）
//
//   node scripts/build-privacy-html.mjs
//
// App 內 /privacy 畫面讀同一份 JSON，兩邊內容永遠一致。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const policy = JSON.parse(fs.readFileSync(path.join(root, 'assets/legal/privacy-policy.json'), 'utf8'));

const NL = '\n';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fill = (s, lang) =>
  esc(s.replaceAll('{operator}', lang === 'zh' ? policy.operator : policy.operatorEn).replaceAll('{email}', policy.email));
const htmlLang = (lang) => (lang === 'zh' ? 'zh-Hant-TW' : 'en');
const sectionsHtml = (secs, lang) =>
  secs.map((s) => [`  <h2>${esc(s.h)}</h2>`, ...s.p.map((p) => `  <p>${fill(p, lang)}</p>`)].join(NL)).join(NL);

const policySection = (lang) => {
  const d = policy[lang];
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
  const title = lang === 'zh' ? 'SME Ops HR 刪除帳號' : 'Delete your SME Ops HR account';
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
  h1 { font-size: 24px; margin: 8px 0 4px; }
  h2 { font-size: 17px; margin: 28px 0 6px; }
  p { margin: 8px 0; color: #334155; }
  .updated { color: #64748B; font-size: 13px; margin-bottom: 16px; }
  section + section { margin-top: 56px; padding-top: 32px; border-top: 1px solid #E2E8F0; }
</style>
</head>
<body>
<nav><a href="#zh">中文</a><a href="#en">English</a></nav>
${body}
</body>
</html>
`;

fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(
  path.join(root, 'docs/privacy.html'),
  page('SME Ops HR 隱私權政策 · Privacy Policy', policySection('zh') + NL + policySection('en')),
);
fs.writeFileSync(
  path.join(root, 'docs/delete-account.html'),
  page('SME Ops HR 刪除帳號 · Delete account', deletionSection('zh') + NL + deletionSection('en')),
);
console.log('docs/privacy.html, docs/delete-account.html written (policy version ' + policy.version + ')');
