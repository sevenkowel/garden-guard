// 小程序代码里不许用手机没有的东西（2027-01-02，TAI-114，约 2 秒）：node scripts/test-phone-api.mjs [文件或文件夹]
//   画布：手机微信没有 roundRect、Path2D、圆锥渐变这些（名单在 mini-test/phone-canvas.mjs 的 GONE / SOFT），一用画面就停住，电脑上、开发者工具里都看不出来。圆角框用 round-rect.js 的 roundRect(c, x, y, 宽, 高, 圆角)
//   写法：数组的 at(-1)、Object.hasOwn、findLast 这些旧手机没有；打包只会改写语法，不会补这些功能
//   真要用，就先看有没有，没有时走别的路：x.foo?.()、x.foo ? … : …、if (x.foo) …、'filter' in ctx、typeof Path2D。这几种写法算有保护，放行
//   查的是同步好的 miniprogram/（手机上真的跑的那份）；报出来的那一小段，去 public/js/ 同名文件里找
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { GONE, SOFT } from './mini-test/phone-canvas.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)); let acorn; try { acorn = createRequire(path.join(ROOT, 'scripts/mini-test/package.json'))('acorn'); } catch { console.log('跳过：没装 acorn（npm ci --prefix scripts/mini-test）'); process.exit(0); }
// reset 是很多自己写的函数的名字；后两个是 3D 画布的，那边有。这三个靠假画布（bg-lib.mjs）跑出来
const PAINT = new Set(GONE.filter((k) => !['reset', 'isContextLost', 'getContextAttributes'].includes(k))); const WRITE = new Set(SOFT.filter((k) => k !== 'lang')); const WORLD = new Set(['Path2D', 'OffscreenCanvas', 'createImageBitmap', 'structuredClone', 'ImageData', 'WeakRef', 'requestIdleCallback', 'queueMicrotask']);
const CALL = new Set(['findLast', 'findLastIndex', 'replaceAll', 'toSorted', 'toReversed', 'toSpliced', 'matchAll', 'isWellFormed']); const ON = { Object: ['hasOwn', 'groupBy'], Map: ['groupBy'], Promise: ['any', 'withResolvers'], Array: ['fromAsync'], AbortSignal: ['timeout', 'any'] };
const nameOf = (n) => (n.type !== 'MemberExpression' ? '' : n.computed ? (n.property.type === 'Literal' ? `${n.property.value}` : '') : n.property.name);
const kids = (n) => Object.keys(n).filter((k) => k !== 'start' && k !== 'end' && k !== 'type').flatMap((k) => (Array.isArray(n[k]) ? n[k] : [n[k]])).filter((v) => v && typeof v.type === 'string');
const asks = (n, k) => !!n && ((nameOf(n) === k) || (n.type === 'Identifier' && n.name === k) || (n.type === 'Literal' && n.value === k) || kids(n).some((v) => asks(v, k))); // 这个条件里问过有没有 k
const leaves = (v) => /^(Return|Throw|Continue)/.test((v.type === 'BlockStatement' ? v.body[v.body.length - 1] : v)?.type || ''); // 没有就先走了
const asksIn = (n, k) => (n.type === 'BinaryExpression' && n.operator === 'in' && n.left.value === k) || kids(n).some((v) => asksIn(v, k)); // 先算好一个「认不认」再用的，像 art.js 的 const f = … 'filter' in ctx
/** 一段代码里用了、又没先看有没有的：[[名字, 位置, 说明]] */
export function find(code) {
  const out = []; const up = []; const safe = (n, k) => up.some((p, i) => { const kid = up[i + 1] || n; return ((p.type === 'ConditionalExpression' || p.type === 'IfStatement') && kid !== p.test && asks(p.test, k)) || (p.type === 'LogicalExpression' && kid === p.right && asks(p.left, k)) || (p.type === 'UnaryExpression' && p.operator === 'typeof') || (p.type === 'BlockStatement' && p.body.slice(0, p.body.indexOf(kid)).some((v) => (v.type === 'IfStatement' && leaves(v.consequent) && asks(v.test, k)) || (WRITE.has(k) && v.type === 'VariableDeclaration' && asksIn(v, k)))); });
  const walk = (n) => { const p = up[up.length - 1]; const say = (k, why) => { if (!safe(n, k)) out.push([k, n.start, why]); };
    const test = p && ((p.test === n && /^(Cond|If)/.test(p.type)) || (p.type === 'LogicalExpression' && p.left === n)); const soft = p?.type === 'CallExpression' && p.callee === n && p.optional;
    if (n.type === 'MemberExpression' && !test && !soft) { const k = nameOf(n); const o = n.object.type === 'Identifier' ? n.object.name : ''; const call = p?.type === 'CallExpression' && p.callee === n;
      if (PAINT.has(k)) say(k, '手机的画布没有'); else if (WRITE.has(k) && p?.type === 'AssignmentExpression' && p.left === n && nameOf(n.object) !== 'style') say(k, '手机的画布写了没效果'); else if (ON[o]?.includes(k)) say(k, '旧手机没有'); else if (call && CALL.has(k)) say(k, '旧手机没有'); else if (call && k === 'at' && p.arguments[0]?.type === 'UnaryExpression') say(k, '旧手机没有数组的 at，写 l[l.length - 1]'); }
    if (n.type === 'Identifier' && WORLD.has(n.name) && (((p?.type === 'NewExpression' || p?.type === 'CallExpression') && p.callee === n && !p.optional))) say(n.name, '手机没有');
    if (n.type === 'Literal' && n.regex && /\(\?<[=!]/.test(n.regex.pattern)) out.push(['正则', n.start, '旧苹果手机不认「前面是……」这种写法，整个文件都读不了']);
    up.push(n); for (const q of kids(n)) walk(q); up.pop(); };
  const read = (sourceType) => acorn.parse(code, { ecmaVersion: 'latest', sourceType, allowReturnOutsideFunction: true }); let tree; try { tree = read('module'); } catch { tree = read('script'); } walk(tree); return out;
}
let bad = 0; const ok = (y, s) => { if (!y) bad++; console.log(y ? '✓' : '✗', s); };
// 先查自己：该拦的拦得住，有保护的放行
const NO = ['c.roundRect(1,2,3,4,5)', "c['roundRect'](1)", 'if (big) c.roundRect(1)', 'c.roundRect(1); if (c.roundRect) z()', 'const p = new Path2D()', 'const g = c.createConicGradient(0,1,1)', 'c.getTransform().a', 'c.resetTransform()', "c.filter = 'blur(2px)'", "c.letterSpacing = '2px'", 'l.at(-1).x', 'Object.hasOwn(a, b)', 'l.findLast((v) => v)', '[...t.matchAll(/a/g)]', "t.replaceAll('a','b')", 'structuredClone(a)', 'new OffscreenCanvas(1,1)', '/(?<=a)b/.test(t)', '{ if (c.roundRect) z(); c.roundRect(1); }', 'c.roundRect ? c.rect(1) : 0; const f = () => c.roundRect(2)'];
const YES = ['roundRect(c,1,2,3,4,5)', 'c.roundRect ? c.roundRect(1) : c.rect(1)', 'if (c.roundRect) c.roundRect(1)', 'c.roundRect && c.roundRect(1)', 'c.getTransform?.()', "{ if (typeof createImageBitmap !== 'function') return; go().then((v) => createImageBitmap(v)); }", "{ const f = 'filter' in c ? a : ''; if (f) c.filter = f; }", "if ('filter' in c) c.filter = 'x'", "el.style.filter = 'x'", 'l.filter((v) => v)', 'P.at(s)', 'pick.at(3)', "typeof createImageBitmap === 'function' ? createImageBitmap(a) : 0", 'l.findLast ? l.findLast(f) : g()', 'Promise.all([])', '/(?<name>a)/.test(t)'];
const miss = NO.filter((q) => !find(q).length); const over = YES.filter((q) => find(q).length); ok(!miss.length, `先查自己：${NO.length} 种不许用的都拦得住${miss.length ? `，漏了 ${miss.join(' 、 ')}` : ''}`); ok(!over.length, `先查自己：${YES.length} 种有保护的都放行${over.length ? `，错拦了 ${over.join(' 、 ')}` : ''}`);
const files = []; const go = (p) => { if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p)) { if (f !== 'node_modules') go(path.join(p, f)); } else if (/\.m?js$/.test(p)) files.push(p); }; go(path.resolve(process.argv[2] || path.join(ROOT, 'miniprogram')));
let n = 0; for (const f of files) { const code = fs.readFileSync(f, 'utf8'); for (const [k, at, why] of find(code)) { n++; console.log(`✗ ${path.relative(ROOT, f)}:${code.slice(0, at).split('\n').length}  ${k}：${why}    ${code.slice(Math.max(0, at - 30), at + 50).replace(/\s+/g, ' ')}`); } }
ok(!n && files.length > 0, `查了 ${files.length} 个文件，手机没有、又没先看一眼就用的 ${n} 处`); process.exit(bad ? 1 : 0);
