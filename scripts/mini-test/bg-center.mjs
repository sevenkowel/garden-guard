// 小程序那份的字居不居中（2027-01-01）：node scripts/mini-test/bg-center.mjs（约 15 秒，SHOT=1 存图到 out/center/）
//   假小程序里真的走到那几页，把它交给小程序模板的节点（page.data.r）按 tree.wxml 的规则摆成网页节点，套小程序自己的样式 web.wxss 和小程序的字体文件，
//   用看不见的浏览器排版，再照 scripts/check-center.mjs 量墨迹。不用开微信开发者工具。网页版那份在 check-ui.mjs 里量
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { boot, sleep, testState } from './bg-lib.mjs'; import { openChrome } from '../open-chrome.mjs'; import { newDir, tidy } from '../tidy.mjs'; import { center, off, said } from '../check-center.mjs';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); const MINI = path.join(ROOT, 'miniprogram'); const PUB = path.join(ROOT, 'public'); const OUT = path.join(ROOT, 'scripts/mini-test/out/center/'); const SHOT = !!process.env.SHOT; if (SHOT) fs.mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const find = () => { const d = `${os.homedir()}/Library/Caches/ms-playwright`; const l = [process.env.CHROME]; if (fs.existsSync(d)) for (const v of fs.readdirSync(d).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) for (const s of ['chrome-mac', 'chrome-headless-shell-mac-arm64', 'chrome-mac-arm64']) l.push(`${d}/${v}/${s}/headless_shell`, `${d}/${v}/${s}/chrome-headless-shell`); l.push('/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'); return l.find((p) => p && fs.existsSync(p)); };
const file = (u) => { u = String(u || '').split('?')[0]; if (/^data:/.test(u)) return u; const p = path.join(PUB, decodeURIComponent(u.replace(/^https?:\/\/[^/]+/, ''))); return pathToFileURL(fs.existsSync(u) ? u : p).href; };
const css = ['web/web.wxss', 'pages/web/web.wxss', 'app.wxss'].map((f) => path.join(MINI, f)).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8').replace(/@import[^;]+;/g, '')).join('\n').replace(/url\("?(https?:[^")]+)"?\)/g, (_, u) => `url("${file(u)}")`).replace(/(^|[\s,}>])page(?=[\s,{.])/g, '$1body').replace(/([\d.]+)rpx/g, (_, n) => `${(n / 750) * 100}vw`);
const font = (n, f) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(PUB, 'sprites/fonts', f)).toString('base64')}) format("woff2")}`;
// view、text、image 三种小程序标签平时的样子（排在样式表前面，谁都能盖过它）；image 写了 widthFix 的高度跟着图走
const BASE = `view{display:block}text{display:inline}image,.im{display:inline-block;width:320px;height:240px;overflow:hidden}body{margin:0}.ld{display:none!important}${font('GG Kuaile', 'kuaile-ui.woff2')}${font('GG Kuaile Ext', 'kuaile-ext.woff2')}`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); const FIT = { scaleToFill: 'fill', aspectFill: 'cover', aspectFit: 'contain' };
const html = (k, img) => (k || []).map((o) => { const a = `class="${esc(o.c)}" style="${esc(o.s)}"`; if (o.n === 'x') return `<text class="n t-text">${esc(o.t)}</text>`; if (o.n === 'g' || o.n === 'im') { const m = o.n === 'g' ? 'widthFix' : o.m || 'widthFix'; return `<img class="im ${esc(o.c)}" style="${esc(o.s)};${FIT[m] ? `object-fit:${FIT[m]}` : 'height:auto'}" src="${esc(file(o.n === 'g' ? img[o.p] : o.src))}">`; } if (o.n === 'bt') return `<view ${a}><view class="bi">${html(o.k, img)}</view></view>`; if (o.n === 'hs') return `<view class="hsv" style="overflow:auto"><view ${a}>${html(o.k, img)}</view></view>`; if (o.n === 'z') return ''; return `<view ${a}>${html(o.k, img)}</view>`; }).join('');

// 页面只把变了的那几处发给微信（'r.k[3].c' 这种写法），微信自己拼回整棵树；假小程序不拼，这里照着拼
const put = (p, page) => { for (const [k, v] of Object.entries(p)) { if (!/[.[]/.test(k)) { page.data[k] = structuredClone(v); continue; } delete page.data[k]; const w = k.match(/[^.[\]]+/g); const z = w.pop(); let o = page.data; for (const x of w) { o = o?.[x]; } if (o) o[z] = structuredClone(v); } };

const tmp = newDir('gg-center-'); const C = await openChrome(find(), tmp, { keepCache: false, args: ['--hide-scrollbars', '--allow-file-access-from-files'] }); if (!C) { console.log('✗ 浏览器没起来'); process.exit(1); }
const tab = (await (await fetch(`http://127.0.0.1:${C.cport}/json/list`)).json()).find((x) => x.type === 'page'); const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const wait = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d.result || { error: d.error }); wait.delete(d.id); } };
const t = { cmd: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }) }; const js = async (e) => { const r = await t.cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log(`✗ ${r.exceptionDetails.exception?.description?.slice(0, 300)}`); return r.result?.value; };
await t.cmd('Page.enable');

for (const [w, h] of (process.env.SIZE || '360x780,392x850').split(',').map((s) => s.split('x').map(Number))) {
  const m = await boot({ storage: testState(), width: w, height: h, onData: put }); const seen = new Set(); let n = 0; await t.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  const look = async (name) => {
    for (let i = 0; i < 60 && m.$('.ld:not(.ld-out)'); i++) await sleep(100); await sleep(300); m.page.flush?.(); const d = m.page.data; const f = path.join(tmp, 'p.html'); const img = m.load('dom/render.js').allImages();
    fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${BASE}</style><style>${css}</style><body><view class="n t-html" style="${esc(d.nav)}${esc(d.hs)}"><view class="navbar"></view><view class="${esc(d.r?.c)}" style="${esc(d.r?.s)}">${html(d.r?.k, { ...img, ...d.img })}</view></view>`);
    await t.cmd('Page.navigate', { url: pathToFileURL(f).href }); for (let i = 0; i < 100 && !(await js(`document.readyState==='complete'&&[...document.images].every((x)=>x.complete)`)); i++) await sleep(40); await js('document.fonts.ready.then(()=>1)');
    const R = []; for (const y of [0, 0.7]) { await js(`scrollTo(0,innerHeight*${y})`); R.push(...await center(t, js, seen)); }
    if (SHOT) { const s = await t.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); fs.writeFileSync(`${OUT}${w}-${name}.jpg`, Buffer.from(s.data, 'base64')); }
    const no = R.filter(off); n += R.length; const miss = await js(`[...document.images].filter((x)=>!x.naturalWidth).length`);
    ok(!no.length, `${w} 宽 ${name}：量了 ${R.length} 处${R.length ? `，上下最多差 ${Math.max(...R.map((x) => Math.abs(x.dy ?? 99))).toFixed(1)}、左右最多差 ${Math.max(...R.map((x) => Math.abs(x.dx ?? 99))).toFixed(1)}` : ''}${miss ? `（有 ${miss} 张图没显示）` : ''}`); for (const x of no.slice(0, 12)) console.log(`    ${x.kind} ${x.sel} ${x.fs}「${x.t}」${said(x)}`);
  };
  const tap = async (q, ms = 400) => { const e = typeof q === 'string' ? m.$(q) : q; if (!e) throw Error(`找不到 ${q}`); await m.tap(e); await sleep(ms); }; const word = (s) => m.$$('#view button').find((b) => b.textContent.trim().startsWith(s));
  const pops = async () => { for (let i = 0; i < 12; i++) { const b = m.$$('.modal-bg').pop(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  try {
    await sleep(600); await pops(); await tap('#tabbar [data-tab="shop"]', 500); await pops(); await look('商店'); await tap('[data-shopsec="skin"]');
    for (const k of ['west', 'sea', 'sunwing', 'jadesword', 'moonprobe', 'starship']) { const b = m.$(`[data-skintheme="${k}"]`); if (!b) continue; await tap(b); await look(`皮肤-${k}`); await tap('[data-subback]'); }
    await tap('[data-subback]'); await tap('[data-shopsec="reward"]'); await look('换奖励'); await tap('#tabbar [data-tab="base"]', 500).catch(() => null); await tap('[data-bm="cards"]', 600).catch(() => null); const c = word('我的伙伴'); if (c) { await tap(c, 700); await look('我的伙伴'); }
    ok(n > 20, `${w} 宽一共量到 ${n} 处`); ok(!m.errors.length, `没报错 ${[...new Set(m.errors)].slice(0, 2).join('\n')}`);
  } catch (e) { ok(false, `走不下去：${e.stack.split('\n').slice(0, 2).join(' ')}`); } m.end();
}
ws.close(); await tidy(tmp, C.br); console.log(bad ? `✗ ${bad} 处不对` : '✓ 小程序那份的名字、按钮都在正中'); process.exit(bad ? 1 : 0);
