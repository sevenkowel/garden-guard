// 查没定义的名字、导入导出对不上（12-22 拆 arena.js / app.js 时写的：搬代码最容易漏，网页要跑到那一行才报错）
// 用到 acorn：没装过就先 cd scripts/mini-test && npm install；没装时跳过。node scripts/test-names.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.join(ROOT, 'scripts/mini-test/package.json'));
let acorn; let analyze;
try { acorn = req('acorn'); ({ analyze } = req('eslint-scope')); } catch { console.log('- 跳过：没装 acorn（cd scripts/mini-test && npm install）'); process.exit(0); }
const D = path.join(ROOT, 'public/js/');
const ok = new Set(Object.getOwnPropertyNames(globalThis).concat('window document location navigator localStorage sessionStorage history screen alert confirm fetch Blob File Image Audio MutationObserver ResizeObserver IntersectionObserver requestAnimationFrame cancelAnimationFrame getComputedStyle matchMedia FileReader CustomEvent Event HTMLElement innerWidth innerHeight caches AudioContext webkitAudioContext CSS Notification DOMMatrix Path2D devicePixelRatio self addEventListener XMLSerializer DOMParser CanvasRenderingContext2D scrollTo wx speechSynthesis SpeechSynthesisUtterance arguments'.split(' ')));
const exps = new Map(); const files = [...fs.readdirSync(D).filter((f) => /\.m?js$/.test(f)), ...['learn', 'play', 'cls', 'dig', 'tale'].flatMap((q) => fs.readdirSync(D + q).map((f) => `${q}/${f}`))]; const asts = new Map();
for (const f of files) { const a = acorn.parse(fs.readFileSync(D + f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', ranges: true, locations: true }); asts.set(f, a); const e = new Set(); for (const n of a.body) { if (n.type === 'ExportAllDeclaration') e.add('*'); if (n.type === 'ExportNamedDeclaration') { n.specifiers.forEach((s) => e.add(s.exported.name)); const d = n.declaration; if (d?.id) e.add(d.id.name); d?.declarations?.forEach((x) => { if (x.id.type === 'Identifier') e.add(x.id.name); else JSON.stringify(x.id, (k, v) => { if (v?.type === 'Identifier') e.add(v.name); return v; }); }); } } exps.set(f, e); }
let bad = 0;
for (const [f, a] of asts) { const sm = analyze(a, { ecmaVersion: 2022, sourceType: 'module' }); const seen = new Set(); for (const r of sm.globalScope.through) if (!ok.has(r.identifier.name) && !seen.has(r.identifier.name)) { seen.add(r.identifier.name); bad++; console.log('✗ 没定义', f, r.identifier.name, 'L' + r.identifier.loc.start.line); }
  for (const n of a.body) if (n.type === 'ImportDeclaration' && n.source.value.startsWith('.')) { const t = path.posix.join(path.posix.dirname(f), n.source.value); const e = exps.get(t); if (!e) { bad++; console.log('✗ 没这个文件', f, t); continue; } for (const s of n.specifiers) if (s.type === 'ImportSpecifier' && !e.has(s.imported.name) && !e.has('*')) { bad++; console.log('✗ 没导出', f, s.imported.name, '←', t); } } }
console.log(bad ? bad + ' 处' : '✓ 没有漏掉的名字，导入导出都对得上');
if (bad) process.exit(1);
