// 把网页版样式 public/styles.css、public/door.css 转成小程序能用的 miniprogram/web/web.wxss
// 小程序里每个元素都渲染成 view，所以：标签选择器 → .t-标签，#id → .id-xxx，[hidden] → .a-hidden，:disabled → .a-disabled …
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHECK, diff, put } from './put-same.mjs';

const root = new URL('..', import.meta.url);
// 样式里的 /sprites/ 图换成哪台服务器的完整地址（wxss 里的本地路径找不到图）。
// 新图还没部署时，在开发者工具里先验：MINI_SPRITE_HOST=http://localhost:8788 ./scripts/sync-core.sh，验完再正常同步一次
const SPRITE_HOST = process.env.MINI_SPRITE_HOST || 'https://mylearing.site';
const src = ['styles', 'door'].map((n) => fs.readFileSync(new URL(`public/${n}.css`, root), 'utf8')).join('\n'); // door.css：花园门口（载入、密钥、建档、选孩子）

// 第一行的 autoprefixer: off 不能删（2026-12-26 主包减肥）：微信上传时会给每条动画、弹性布局再抄一份 iOS 8 时代的老前缀
//（project.config.json 里 postcss 关了也照抄），主包白白多 220KB。还用得着的前缀由下面的 prefix() 自己加
const BASE = `/* autoprefixer: off */
/* ⚠️ 自动生成：scripts/build-mini-css.mjs 从 public/styles.css 转换，不要手改 */
/* 浏览器默认样式（小程序里没有） */
page { background: #377062; }
.n { box-sizing: border-box; }
.t-html, .t-body, .t-div, .t-main, .t-header, .t-nav, .t-section, .t-footer, .t-article, .t-aside, .t-form, .t-fieldset, .t-p, .t-ul, .t-ol, .t-h1, .t-h2, .t-h3, .t-h4, .t-h5, .t-details, .t-figure, .t-blockquote, .t-pre, .t-dl, .t-dt, .t-dd { display: block; }
.t-b, .t-strong, .t-i, .t-em, .t-small, .t-span, .t-a, .t-u, .t-code, .t-label, .t-sup, .t-sub, .t-s, .t-mark, .t-kbd, .t-abbr, .t-time, .t-text { display: inline; }
.t-b, .t-strong, .t-th { font-weight: bold; }
.t-i, .t-em { font-style: italic; }
.t-small { font-size: smaller; }
.t-u { text-decoration: underline; }
.t-s { text-decoration: line-through; }
.t-sup { vertical-align: super; font-size: smaller; }
.t-code, .t-kbd, .t-pre { font-family: monospace; }
.t-pre { white-space: pre; }
.t-h1 { font-size: 2em; font-weight: bold; margin: 0.67em 0; }
.t-h2 { font-size: 1.5em; font-weight: bold; margin: 0.83em 0; }
.t-h3 { font-size: 1.17em; font-weight: bold; margin: 1em 0; }
.t-h4 { font-weight: bold; margin: 1.33em 0; }
.t-p { margin: 1em 0; }
.t-ul, .t-ol { margin: 1em 0; padding-left: 40px; }
.t-li { display: list-item; list-style: disc outside; }
.t-ol > .t-li { list-style: decimal outside; }
.t-table { display: table; border-collapse: separate; border-spacing: 2px; }
.t-thead { display: table-header-group; } .t-tbody { display: table-row-group; } .t-tfoot { display: table-footer-group; }
.t-tr { display: table-row; } .t-td, .t-th { display: table-cell; padding: 1px; vertical-align: middle; }
.t-th { text-align: center; }
.t-button { display: inline-flex; align-items: center; justify-content: center; vertical-align: middle; text-align: center; font: inherit; color: inherit; background: #efefef; border: 2px solid #767676; border-radius: 3px; padding: 1px 6px; line-height: normal; }
.t-input, .t-select, .t-textarea { display: inline-block; font: inherit; color: inherit; background: #fff; border: 1px solid #767676; border-radius: 2px; padding: 1px 2px; min-height: 1.6em; }
.t-textarea { width: auto; height: 3.6em; }
/* 小程序的 input 默认 height: 1.4rem，加上网页样式的 padding/边框后文字被切掉；网页里输入框高度跟着内容走 */
.t-input { height: auto; line-height: 1.4; }
.t-input.ty-checkbox, .t-input.ty-radio { position: relative; width: 20px; height: 20px; min-height: 0; padding: 0; border: 2px solid #7a4b22; border-radius: 5px; vertical-align: middle; }
.t-input.ty-radio { border-radius: 50%; }
.t-input.ty-checkbox.a-checked, .t-input.ty-radio.a-checked { background: #43a047; border-color: #2e7d32; }
.t-input.ty-checkbox.a-checked::after { content: ''; position: absolute; left: 5px; top: 1px; width: 5px; height: 10px; border: solid #fff; border-width: 0 3px 3px 0; transform: rotate(45deg); }
.t-input.ty-file { padding: 6px 10px; border-radius: 8px; background: #fff8e7; }
.t-summary { display: list-item; list-style: disclosure-closed inside; }
.a-open > .t-summary { list-style-type: disclosure-open; }
.t-details:not(.a-open) > .n:not(.t-summary) { display: none !important; }
.t-br { display: block; width: 100%; height: 0; }
.t-svg, .t-img, .t-canvas { display: inline-block; vertical-align: middle; }
.bi { display: block; max-width: 100%; } /* 按钮内容（render.js），按钮自己定了 flex/grid 布局的会被设成 contents */
::-webkit-scrollbar { display: none; width: 0; height: 0; color: transparent; } /* 网页版横滑的一排都藏了滚动条，小程序里也藏 */
.hsv { display: block; width: 100%; } /* 横向滚动的一排外面那层 scroll-view */
.hsi { overflow: visible !important; width: max-content !important; min-width: 100%; } /* scroll-view 里面那排（scroll-view 自己会包几层，不能用 > ） */
.sz { width: var(--w); height: var(--h); } /* svg/img 的 width/height 属性（render.js），页面样式能盖过它 */
.t-canvas { z-index: 0; } /* 画布上面叠的按钮（运动关卡的手动计数）要在画布之上 */
/* 开发者工具（可能还有部分手机）里画布是原生层，盖在所有元素上面：底部留出手动计数按钮的位置 */
.ex-arena .arena-main > .t-canvas.game { bottom: 100px !important; height: auto !important; } .adv-arena .arena-main > .t-canvas.game { bottom: 70px !important; height: auto !important; } /* 运动关卡、冒险（底部有手动计数按钮）；对战的画布要铺满（12-06 对战选坑时下面露出旧截图） */
.t-a { color: inherit; }
.a-hidden { display: none !important; }
/* ---- 以下是网页版样式 ---- */
`;

const TAGS = 'a|b|body|button|canvas|div|em|h1|h2|h3|h4|header|html|i|img|input|label|li|main|nav|ol|option|p|path|section|select|small|span|strong|summary|details|svg|table|tbody|td|textarea|th|thead|tr|u|ul|video|form|footer|code|sup|sub|time|g|rect|circle|text';
const TAG_RE = new RegExp(`(^|[\\s>+~(,])(${TAGS})(?=$|[\\s>+~.#:\\[),])`, 'g');

const asciiClass = (c) => c.replace(/[^\x00-\x7f]/g, (ch) => '_u' + ch.codePointAt(0).toString(16));

function convertSelector(sel) {
  sel = sel.trim();
  if (/::-webkit-|::-moz-|:-ms-/.test(sel) && !/::-webkit-scrollbar/.test(sel)) return null; // 浏览器私有的标记，小程序里没有对应元素
  if (/::-webkit-scrollbar/.test(sel)) return null;
  // 先保护 :nth-child(...) 这类括号里的内容
  const keep = [];
  sel = sel.replace(/:nth-(?:last-)?(?:child|of-type)\([^)]*\)/g, (m) => { keep.push(m); return `\u0000${keep.length - 1}\u0000`; });
  sel = sel
    .replace(/:root\b/g, '.t-html')
    .replace(/\[hidden\]/g, '.a-hidden')
    .replace(/\[open\]/g, '.a-open')
    .replace(/\[type=["']?([\w-]+)["']?\]/g, '.ty-$1')
    .replace(/\[data-a=["']?([\w-]+)["']?\]/g, '.da-$1')
    .replace(/:disabled\b/g, '.a-disabled')
    .replace(/:checked\b/g, '.a-checked')
    .replace(/:active\b/g, '.a-active')
    .replace(/:hover\b/g, '.a-hover')
    .replace(/:focus-visible\b/g, '.a-focus')
    .replace(/:focus\b/g, '.a-focus')
    // 网页里 #id 比任何类名都优先；变成类名后优先级掉下来，会被后面的 .icon-btn 之类盖掉（顶栏按钮藏不住就是这样）。
    // 重复写 4 遍，比几乎所有普通选择器都强，和网页版一致
    .replace(/#([a-zA-Z][\w-]*)/g, '.id-$1.id-$1.id-$1.id-$1');
  sel = sel.replace(TAG_RE, (m, pre, tag) => `${pre}.t-${tag}`);
  sel = sel.replace(/(^|[\s>+~(,])\*/g, '$1.n');
  sel = sel.replace(/(^|[\s>+~])(?=:)/g, '$1.n'); // "> :first-child" 这种省略了元素的写法
  sel = sel.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[Number(i)]);
  // 小程序样式不认中文类名（.rar-稀有），转成 ASCII；render.js 的 asciiClass 用同样的规则
  sel = sel.replace(/\.([\w-]*[^\x00-\x7f][^\s.#:>+~[,)]*)/g, (m, c) => '.' + asciiClass(c));
  if (/\[[^\]]*\]/.test(sel)) return null; // 其它属性选择器小程序不支持
  return sel;
}

// SVG 在小程序里变成图片，页面样式管不到图片里面：给 SVG 内部上色的规则单独导出，render.js 转图片时塞进 SVG
const SVG_PROPS = /(^|[;\s])(fill|stroke|stroke-width|stroke-dasharray|stroke-dashoffset|stroke-linecap|stop-color|vector-effect|paint-order)\s*:/;
const svgRules = [];

// inset 简写老的 iOS 不认，拆成 top/right/bottom/left
function expandInset(body) {
  return body.replace(/(^|[;{\s])inset\s*:\s*([^;}!]+?)\s*(!important)?\s*(?=;|$)/g, (m, pre, v, imp) => {
    const p = v.trim().split(/\s+/);
    const [t, r = t, b = t, l = r] = p;
    const i = imp ? ' !important' : '';
    return `${pre}top: ${t}${i}; right: ${r}${i}; bottom: ${b}${i}; left: ${l}${i}`;
  });
}

// 现在的手机还要带 -webkit- 的只有这几样（以前靠微信自动补）；源样式里已经写了带前缀的就不重复加
function prefix(body) {
  let b = body.replace(/(^|[;{\s])position\s*:\s*sticky/g, '$1position: -webkit-sticky; position: sticky');
  for (const p of ['user-select', 'backdrop-filter', 'mask', 'mask-image', 'appearance']) {
    if (!new RegExp(`-webkit-${p}\\s*:`).test(b)) b = b.replace(new RegExp(`(^|[;{\\s])${p}\\s*:\\s*([^;}]+)`, 'g'), `$1-webkit-${p}: $2; ${p}: $2`);
  }
  return b;
}

// 按钮内容在小程序里多包了一层 .bi：「.某按钮 > 子元素」隔了这一层就选不中了（2026-12-03）。
// 从网页代码里找出写在 <button class="…"> 上的类名，这些类后面的「>」再补一条「> .bi >」的写法
// 网页代码原文（找按钮的类名、找哪些类根本没人用）
const SRC = (() => {
  const walk = (u) => fs.readdirSync(u, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(`${e.name}/`, u)) : [new URL(e.name, u)]));
  const files = [...walk(new URL('public/js/', root)), new URL('public/index.html', root), ...walk(new URL('miniprogram/dom/', root)), new URL('miniprogram/pages/web/web.js', root), new URL('miniprogram/pages/web/web.wxml', root), new URL('miniprogram/platform.js', root)];
  return files.filter((u) => /\.(js|mjs|html|wxml)$/.test(u.pathname)).map((u) => fs.readFileSync(u, 'utf8'));
})();
const BTN_CLASSES = (() => {
  const set = new Set();
  for (const text of SRC) {
    // <button … class="…">：标签里可能有 ${a > b ? 'x' : ''} 这种带「>」的表达式，按 ${ } 的层数找到标签结尾；class 里（包括表达式里的字符串）出现的词都算
    for (let at = text.indexOf('<button'); at >= 0; at = text.indexOf('<button', at + 7)) {
      let depth = 0; let j = at + 7;
      for (; j < text.length && j < at + 3000; j++) {
        if (text[j] === '$' && text[j + 1] === '{') { depth++; j++; } else if (text[j] === '{' && depth) depth++; else if (text[j] === '}' && depth) depth--; else if (text[j] === '>' && !depth) break;
      }
      const tag = text.slice(at, j);
      const ci = tag.indexOf('class="');
      if (ci < 0) continue;
      // class 属性的值：到下一个不在 ${ } 里的引号
      let d2 = 0; let k = ci + 7;
      for (; k < tag.length; k++) { if (tag[k] === '$' && tag[k + 1] === '{') { d2++; k++; } else if (tag[k] === '{' && d2) d2++; else if (tag[k] === '}' && d2) d2--; else if (tag[k] === '"' && !d2) break; }
      const val = tag.slice(ci + 7, k);
      for (const c of val.match(/[A-Za-z][\w-]*/g) || []) set.add(c);
      // 12-15：class="${cls}" 这种整个是变量的，往前找这个变量是怎么定的（const / let cls = …;），里面的字符串都算按钮类名
      //（答题选项的 right / wrongpick 以前没认出来：「.right > .qz .p3r」在小程序里隔了 .bi 选不中，对号那段被压扁）
      for (const m of val.matchAll(/\$\{\s*([A-Za-z_$][\w$]*)\s*[}?|]/g)) {
        const before = text.slice(Math.max(0, at - 4000), at);
        const def = [...before.matchAll(new RegExp(`(?:const|let|var)\\s+${m[1].replace(/\$/g, '\\$')}\\s*=([^;]{1,600});`, 'g'))].pop();
        if (def) for (const lit of def[1].matchAll(/'([^'$]*)'|"([^"$]*)"/g)) for (const c of (lit[1] ?? lit[2]).split(/\s+/)) if (/^[A-Za-z][\w-]*$/.test(c)) set.add(c);
      }
    }
    // 用 createElement('button') 造的按钮：后面紧跟着的 className = '…'
    for (const m of text.matchAll(/createElement\('button'\)[\s\S]{0,160}?className = '([^']*)'/g)) for (const c of m[1].split(/\s+/)) if (c) set.add(c);
  }
  return set;
})();
// ---------- 主包减肥（2026-12-03）----------
// 1）没人用的样式不放进小程序：选择器里有哪个类在网页代码、小程序代码里都找不到（也不是「前缀-${…}」拼出来的），这条选择器就去掉。
//    只影响小程序的 web.wxss，public/styles.css 不动；想看去掉了哪些类：node scripts/build-mini-css.mjs <输出目录> --purged
const WORDS = new Set(SRC.join('\n').match(/[A-Za-z_一-鿿][\w一-鿿-]*/g));
const PREFIXES = (() => {
  const set = new Set(); const all = SRC.join('\n');
  for (const m of all.matchAll(/([A-Za-z][\w-]*[-_]|[a-z]{1,6})\$\{/g)) set.add(m[1]);
  for (const m of all.matchAll(/['"`]([A-Za-z][\w-]*-)['"`]\s*\+/g)) set.add(m[1]);
  return [...set].map((p) => (/[-_]$/.test(p) ? { p, re: null } : { p, re: new RegExp(`^${p}\\d+$`) })); // 「t${i}」这种短前缀只认后面跟数字的
})();
const classUsed = new Map();
const isUsed = (c) => {
  let v = classUsed.get(c);
  if (v === undefined) { v = WORDS.has(c) || PREFIXES.some(({ p, re }) => (re ? re.test(c) : c.startsWith(p) && c.length > p.length)); classUsed.set(c, v); }
  return v;
};
const purged = { sels: 0, classes: new Set() };
const deadSelector = (sel) => {
  let dead = false;
  for (const m of sel.matchAll(/\.([A-Za-z_一-鿿][\w一-鿿-]*)/g)) if (!isUsed(m[1])) { dead = true; purged.classes.add(m[1]); }
  if (dead) purged.sels++;
  return dead;
};
// 2）「> .bi { display: contents }」只给按钮出：选择器最后一段是 button 标签、是写在按钮上的类、或者根本没写类（保守起见留着）
const needsBi = (sel) => {
  const last = sel.trim().split(/[\s>+~]+/).pop() || '';
  if (/\.t-button(?![\w-])/.test(last)) return true;
  const cs = [...last.matchAll(/\.([\w一-鿿-]+)/g)].map((m) => m[1]).filter((c) => !/^(a|t|id|da)-/.test(c));
  return !cs.length || cs.some((c) => BTN_CLASSES.has(c));
};
const BTN_CHILD = /\.([\w-]+)((?:\.[\w-]+|:[\w-]+(?:\([^)]*\))?)*)\s*>(?!\s*\.bi\b)\s*/g;
function withButtonChild(sel) {
  const alt = sel.replace(BTN_CHILD, (m, cls, rest) => (BTN_CLASSES.has(cls) ? `.${cls}${rest} > .bi > ` : m));
  return alt === sel ? [sel] : [sel, alt];
}

// 简单的 CSS 解析：按大括号配对，@media 里面递归，@keyframes 原样保留
function convertBlock(css, media = '') {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) { out += css.slice(i); break; }
    const head = css.slice(i, open).trim();
    // 找到配对的右括号
    let depth = 1; let j = open + 1;
    while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    let bodyText = css.slice(open + 1, j - 1);
    i = j;
    if (!head) continue;
    if (head.startsWith('@font-face')) continue;
    if (head.startsWith('@keyframes') || head.startsWith('@-webkit-keyframes')) { out += `${head}{${bodyText}}\n`; continue; }
    if (head.startsWith('@media') || head.startsWith('@supports')) {
      const inner = convertBlock(bodyText, head.startsWith('@media') ? head.slice(6).trim() : media);
      if (inner.trim()) out += `${head}{\n${inner}}\n`;
      continue;
    }
    if (head.startsWith('@')) continue;
    if (SVG_PROPS.test(bodyText)) svgRules.push([media, head.replace(/\s+/g, ' '), bodyText.replace(/\s+/g, ' ').trim()]);
    const sels = head.split(/,(?![^(]*\))/).filter((x) => !deadSelector(x)).map(convertSelector).filter(Boolean).flatMap(withButtonChild);
    if (!sels.length) continue;
    const disp = /(?:^|[;\s])display\s*:\s*([\w-]+)/.exec(bodyText);
    // 按钮内容包了一层 .bi：按钮自己是 flex/grid 时去掉这层，子元素才排得对。
    // .bi 只在按钮里，所以只用类名写的按钮样式（.quick、.pk-card …）也一样处理，别的元素不受影响
    if (disp && /flex|grid/.test(disp[1])) { const bs = sels.filter(needsBi); if (bs.length) out += `${bs.map((x) => `${x} > .bi`).join(',')}{ display: contents; }\n`; }
    if (disp && sels.every((x) => /\.t-button(?![\w-])[^\s>+~]*$/.test(x))) {
      if (/flex|grid/.test(disp[1])) { /* 上面已经处理 */ } else if (disp[1] === 'block') bodyText = bodyText.replace(disp[0], disp[0].replace('block', 'flex'));
      else if (disp[1] === 'inline-block') bodyText = bodyText.replace(disp[0], disp[0].replace('inline-block', 'inline-flex'));
    }
    out += `${sels.join(',')}{${prefix(expandInset(bodyText.replace(/url\(["']?fonts\/[^)]*\)/g, 'none').replace(/url\(["']?\/sprites\/([^"')]+)["']?\)/g, `url("${SPRITE_HOST}/sprites/$1")`)))}}\n`;
  }
  return out;
}

const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
const result = BASE + convertBlock(css);
const outDir = process.argv[2] || fileURLToPath(new URL('miniprogram/web/', root));
// 小程序自己画导航栏（pages/web/web.wxss 的 --nav-h 已经包含状态栏），顶部安全区不用再让一次
const mini = result.replace(/env\(\s*safe-area-inset-top\s*\)/g, '0px');
put(`${outDir.replace(/\/$/, '')}/web.wxss`, mini);
put(`${outDir.replace(/\/$/, '')}/svg-css.js`, `// ⚠️ 自动生成：scripts/build-mini-css.mjs 从 public/styles.css 提取（给 SVG 内部上色的规则），不要手改\nexport default ${JSON.stringify(svgRules, null, 0)};\n`);
console.log(`✓ 样式转换完成：${(result.length / 1024).toFixed(0)} KB（没人用的类 ${purged.classes.size} 个、选择器 ${purged.sels} 条没放进来）`);
if (process.argv.includes('--purged')) console.log([...purged.classes].sort().join(' '));
if (CHECK && diff.length) process.exit(1); // SYNC_CHECK=1：只比不写（sync-core.sh --check）
