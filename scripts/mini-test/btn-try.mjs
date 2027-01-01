// 试按钮的行高：node 试.mjs  → 每种字号、高度、行高，字的墨迹离亮面正中差多少
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { openChrome } from '../open-chrome.mjs'; import { newDir, tidy } from '../tidy.mjs'; import { center } from '../check-center.mjs';
const ROOT = path.resolve(import.meta.dirname, '../..'); const PUB = `${ROOT}/public`;
const d = `${os.homedir()}/Library/Caches/ms-playwright`; const l = []; if (fs.existsSync(d)) for (const v of fs.readdirSync(d).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) for (const s of ['chrome-mac', 'chrome-headless-shell-mac-arm64', 'chrome-mac-arm64']) l.push(`${d}/${v}/${s}/headless_shell`, `${d}/${v}/${s}/chrome-headless-shell`); const bin = [...l, '/usr/bin/google-chrome'].find((p) => fs.existsSync(p));
const u = (s) => s.replace(/url\("?\/([^")?]+)[^")]*"?\)/g, (_, p) => `url("${pathToFileURL(`${PUB}/${p}`).href}")`).replace(/url\("?fonts\//g, `url("${pathToFileURL(`${PUB}/fonts/`).href}`);
const css = u(fs.readFileSync(`${PUB}/styles.css`, 'utf8'));
const tmp = newDir('gg-try-'); const C = await openChrome(bin, tmp, { keepCache: false, args: ['--hide-scrollbars', '--allow-file-access-from-files'] });
const tab = (await (await fetch(`http://127.0.0.1:${C.cport}/json/list`)).json()).find((x) => x.type === 'page'); const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const wait = new Map(); ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id) { wait.get(x.id)?.(x.result || {}); wait.delete(x.id); } };
const t = { cmd: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }) }; const js = async (e) => { const r = await t.cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log(r.exceptionDetails.exception?.description?.slice(0, 200)); return r.result?.value; };
await t.cmd('Page.enable'); const S = [[14, 36], [14, 50], [15, 46], [16, 46], [16, 48], [17, 44], [17, 46], [17, 48], [17, 54], [17, 60], [18, 46], [18, 50], [18, 52], [20, 52], [20, 56], [20, 58], [23, 60], [26, 72]];
const LH = ['1', '1.1', '1.15', 'calc(1em + 2px)', 'normal']; const res = {};
for (const w of [360, 1180]) for (const o of [0, 0.5]) for (const lh of LH) {
  const h = 1700; await t.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); const f = `${tmp}/p.html`;
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${css}</style><style>html,body{overflow:visible!important;margin:0}#a{position:absolute;left:10px;top:${o}px;z-index:9}#a .btn{line-height:${lh};animation:none}</style><body><div id="a">${S.map(([a, b]) => `<div style="height:80px"><button class="btn sun" style="--bh:${b}px;font-size:${a}px">去写作业</button></div>`).join('')}</div>`);
  await t.cmd('Page.navigate', { url: pathToFileURL(f).href }); for (let i = 0; i < 100 && !(await js(`document.readyState==='complete'`)); i++) await new Promise((r) => setTimeout(r, 40));
  const R = await center(t, js, new Set()); for (const x of R) { const k = `${x.fs}/${Math.round(x.b[3] - x.b[1])}`; ((res[k] ||= {})[lh] ||= []).push(x.bad || x.dy); }
}
console.log('字号/高 | 行高 →', LH.join(' | '), '（每格：360、360 半像素、1180、1180 半像素）'); for (const [k, v] of Object.entries(res)) console.log(k.padEnd(9), LH.map((x) => (v[x] || []).join(' ')).join(' | '));
ws.close(); await tidy(tmp, C.br);
