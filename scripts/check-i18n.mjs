// 譯文表檢查（對應 Flutter 版 test/i18n_test.dart）。
//
//   npm run check:i18n
//
// 1. 同一個鍵只在一張表裡定義
// 2. 每一筆三種語言都有譯文、佔位符 {x} 一致、譯文裡沒有殘留中文
// 3. 程式裡每個 t('…') 的鍵都查得到；t(`…${x}…`) 這種拼字串的鍵不允許
// 4. src/ 裡剩下的中文（字串常數、JSX 文字）都必須查得到譯文 ——
//    常數資料（功能目錄、表單定義）在顯示時才過 t()，所以字串本身要在表裡。
//    只送後端／拿來比對、不會顯示的中文，在那一行加註解 `i18n-ok` 豁免。
//
// 有問題就列出來並以 exit code 1 結束。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stringsDir = path.join(root, 'src/i18n/strings');
const CJK = /[㐀-鿿豈-﫿]/;
const PH = /\{(\w+)\}/g;

const problems = [];

// ── 1–2. 表本身 ───────────────────────────────────────────────────────
const tables = {};
for (const f of fs.readdirSync(stringsDir).sort()) {
  if (!f.endsWith('.ts') || f === 'index.ts') continue;
  const mod = await import(pathToFileURL(path.join(stringsDir, f)).href);
  for (const v of Object.values(mod)) if (v && typeof v === 'object') tables[f] = v;
}

const indexSrc = fs.readFileSync(path.join(stringsDir, 'index.ts'), 'utf8');
for (const f of Object.keys(tables)) {
  if (!indexSrc.includes(`'./${f.replace(/\.ts$/, '')}'`)) problems.push(`strings/index.ts 沒有收 ${f}`);
}

const all = new Map();
for (const [file, table] of Object.entries(tables)) {
  for (const [zh, row] of Object.entries(table)) {
    if (all.has(zh)) problems.push(`重複鍵「${zh}」：${all.get(zh).file} 與 ${file}`);
    all.set(zh, { file, row });
    const want = new Set([...zh.matchAll(PH)].map((m) => m[1]));
    if (!Array.isArray(row) || row.length !== 3) {
      problems.push(`「${zh}」(${file}) 不是三種語言`);
      continue;
    }
    row.forEach((s, i) => {
      const lang = ['en', 'vi', 'th'][i];
      if (typeof s !== 'string' || !s.trim()) problems.push(`「${zh}」(${file}) ${lang} 是空的`);
      const got = new Set([...String(s).matchAll(PH)].map((m) => m[1]));
      if (got.size !== want.size || [...want].some((k) => !got.has(k)))
        problems.push(`「${zh}」(${file}) ${lang} 佔位符 {${[...got]}} ≠ {${[...want]}}`);
      if (CJK.test(s)) problems.push(`「${zh}」(${file}) ${lang} 譯文裡有中文：${s}`);
    });
  }
}

// ── 3–4. 程式碼 ───────────────────────────────────────────────────────

/** 把註解換成空白、字串換成 S（都保留換行），並收集字串常數。 */
function scan(src) {
  let code = '';
  const strings = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') { code += ' '; i++; }
      continue;
    }
    if (c === '/' && n === '*') {
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { code += src[i] === '\n' ? '\n' : ' '; i++; }
      code += '  '; i += 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      const start = i;
      let j = i + 1;
      let depth = 0; // 模板字串裡的 ${ } 層數
      while (j < src.length) {
        if (src[j] === '\\') { j += 2; continue; }
        if (c === '`' && src[j] === '$' && src[j + 1] === '{') { depth++; j += 2; continue; }
        if (c === '`' && depth > 0 && src[j] === '}') { depth--; j++; continue; }
        if (src[j] === c && depth === 0) break;
        if (c !== '`' && src[j] === '\n') break; // JSX 文字裡的撇號之類
        j++;
      }
      if (c !== '`' && src[j] !== c) { code += c; i++; continue; } // 不是字串
      const raw = src.slice(start, j + 1);
      strings.push({ q: c, raw, text: raw.slice(1, -1), start });
      code += raw.replace(/[^\n]/g, 'S');
      i = j + 1;
      continue;
    }
    code += c;
    i++;
  }
  return { code, strings };
}

function unescape(s) {
  return s.replace(/\\(['"`\\])/g, '$1').replace(/\\n/g, '\n');
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

const T_CALL = /\b(?:t|tOr)\(\s*$/; // 字串前緊接 t( 或 tOr(

for (const file of walk(path.join(root, 'src'))) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  if (rel.startsWith('src/i18n/')) continue;
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n');
  const lineOf = (pos) => src.slice(0, pos).split('\n').length;
  // 本行或上一行有 i18n-ok 就豁免
  const ok = (ln) => /i18n-ok/.test(lines[ln - 1] ?? '') || /i18n-ok/.test(lines[ln - 2] ?? '');
  const { code, strings } = scan(src);

  for (const s of strings) {
    const ln = lineOf(s.start);
    const isCall = T_CALL.test(code.slice(Math.max(0, s.start - 12), s.start));
    if (isCall && s.q === '`' && s.text.includes('${')) {
      problems.push(`${rel}:${ln} t() 的鍵不能拼字串，請用 {佔位}：${s.raw}`);
      continue;
    }
    if (!CJK.test(s.text) || ok(ln)) continue;
    if (s.q === '`' && s.text.includes('${')) {
      if (!CJK.test(s.text.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, ''))) continue; // 中文都在 ${t('…')} 裡
      problems.push(`${rel}:${ln} 中文模板字串要改成 t('…{x}…', { x })：${s.raw.slice(0, 60)}`);
      continue;
    }
    const key = unescape(s.text);
    if (!all.has(key)) {
      problems.push(`${rel}:${ln} 查不到譯文：「${key}」${isCall ? '' : '（不是 t() 呼叫 —— 顯示前要過 t()）'}`);
    }
  }

  // JSX 文字（不在字串、不在註解裡的中文）
  code.split('\n').forEach((line, idx) => {
    if (CJK.test(line) && !ok(idx + 1)) {
      problems.push(`${rel}:${idx + 1} JSX 裡直接寫中文，要改成 {t('…')}：${lines[idx].trim().slice(0, 70)}`);
    }
  });
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} 個問題（${all.size} 筆譯文）`);
  process.exit(1);
}
console.log(`OK —— ${all.size} 筆譯文，${Object.keys(tables).length} 張表`);
