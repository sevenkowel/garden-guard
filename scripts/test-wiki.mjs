// 把 Wiki 每一页都打开一遍，查：打不开、坏链接、少图、手机上超出屏幕（约 20 秒）：node scripts/test-wiki.mjs [index.html 在哪个文件夹]
import { lean } from './open-chrome.mjs'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { tidy, own } from './tidy.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'); const DIR = path.resolve(process.argv[2] || `${ROOT}/public/_mock/wiki`);
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'; const port = 9700 + (process.pid % 200); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-'));
const br = own(spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}`, '--allow-file-access-from-files', '--mute-audio', ...lean(), 'about:blank'], { stdio: 'ignore' }), tmp);
const sleep = (n) => new Promise((r) => setTimeout(r, n));
let ver; for (let i = 0; i < 60 && !ver; i++) { await sleep(150); ver = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json()).catch(() => null); }
const open = async () => {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const wait = {}; const errs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d.result || {}); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.split('\n')[0] || d.params.exceptionDetails.text); };
  const cmd = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  return { cmd, errs, js: async (e) => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value };
};
const bad = new Set(); const miss = new Map(); const links = new Map(); const seen = new Map(); let keys = [];
const PAGE = `(()=>{const v=document.querySelector('#v');const im=[...v.querySelectorAll('img')].map((x)=>x.getAttribute('src')).filter(Boolean);const bg=[...v.querySelectorAll('[style*="url("]')].map((x)=>/url\\(["']?([^"')]+)/.exec(x.getAttribute('style'))?.[1]).filter(Boolean);
return {t:v.querySelector('h1')?.textContent||'',n:v.textContent.length,u:[...new Set([...im,...bg])],a:[...new Set([...v.querySelectorAll('a[href^="#/"]')].map((x)=>x.getAttribute('href').slice(2)))],w:document.documentElement.scrollWidth-innerWidth,
wide:[...v.querySelectorAll('*')].filter((x)=>{const r=x.getBoundingClientRect();if(r.right<=innerWidth+1||!r.width)return false;for(let p=x.parentElement;p&&p!==v;p=p.parentElement)if(getComputedStyle(p).overflowX!=='visible')return false;return true}).slice(0,1).map((x)=>x.tagName+'.'+x.className)}})()`;
const walk = async (width) => {
  const p = await open(); await p.cmd('Runtime.enable'); await p.cmd('Page.enable'); await p.cmd('Emulation.setDeviceMetricsOverride', { width, height: 860, deviceScaleFactor: 1, mobile: width < 600 });
  await p.cmd('Page.navigate', { url: `file://${DIR}/index.html` }); for (let i = 0; i < 60 && !(await p.js(`!!document.querySelector('#nav details')`)); i++) await sleep(100);
  const list = await p.js(`['index',...NAV.flatMap((x)=>x[1]).map((a)=>a[0])]`); keys = list;
  // 每种详情页也挑几个：植物、怪、卡片
  for (const k of ['plants', 'foes', 'cards']) { await p.js(`location.hash='#/${k}'`); await sleep(120); const d = await p.js(`[...document.querySelectorAll('#v a[href^="#/"]')].map((x)=>x.getAttribute('href').slice(2)).filter((x)=>x.includes('/')).filter((_,i)=>i%25===0).slice(0,8)`); list.push(...(d || [])); }
  for (let g = 1; g <= 5; g++) for (const t of ['math', 'eng', 'chn']) list.push(`gs/${g}/${t}`);
  for (const k of new Set(list)) {
    const n = p.errs.length; await p.js(`location.hash='#/${k}'`); await sleep(60); const r = await p.js(PAGE); if (!r) { bad.add(`${k}：打不开`); continue; }
    seen.set(k, r.n); if (r.t.includes('没找到') || r.n < 20) bad.add(`${k}：空的或没找到`); if (p.errs.length > n) bad.add(`${k}：报错 ${p.errs.at(-1)}`);
    if (r.w > 1) bad.add(`${k}：${width} 宽时超出 ${r.w}px ${r.wide[0] || ''}`);
    for (const u of r.u) if (!/^(data|blob|https?):/.test(u)) { const f = fileURLToPath(new URL(u, `file://${DIR}/index.html`)); if (!miss.has(f)) miss.set(f, fs.existsSync(f) ? '' : k); }
    for (const a of r.a) if (!links.has(a)) links.set(a, k);
  }
};
await Promise.all([walk(1280), walk(390)]);
const ok = new Set(keys); const det = await open(); await det.cmd('Page.enable'); await det.cmd('Page.navigate', { url: `file://${DIR}/index.html` }); await sleep(1200);
const rest = [...links].map(([a, k]) => [decodeURIComponent(a), a, k]).filter(([b]) => !ok.has(b) && !seen.has(b));
for (let i = 0; i < rest.length; i += 60) { const part = rest.slice(i, i + 60); const r = await det.js(`(()=>{const o=[];for(const a of ${JSON.stringify(part.map((x) => x[1]))}){history.replaceState(null,'','#/'+a);draw();const t=document.querySelector('#v h1')?.textContent||'';o.push(!!t&&!t.includes('没找到'))}return o})()`); part.forEach(([b, , k], n) => { if (!r?.[n]) bad.add(`${k}：链接 #/${b} 点不开`); }); }
for (const [f, k] of miss) if (k) bad.add(`${k}：少图 ${path.relative(DIR, f)}`);
await tidy(tmp, br);
console.log(`${seen.size} 页，${links.size} 个站内链接，${miss.size} 张图`); console.log(bad.size ? [...bad].map((x) => `✗ ${x}`).join('\n') : '✓ 都能打开'); process.exit(bad.size ? 1 : 0);
