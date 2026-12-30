// 录大王（12-30）：真 Chrome 里按固定的一格一格走真游戏，假人自己打，手机横屏 844x390 的样子
//   先开服务 PORT=8794 node server.js（旧的一份开在 8795），再 node scripts/mini-test/boss-rec.mjs 清单.json
//   清单：[{ name, url, cls, dun, diff, lv, sec, bot: 'fight|still|watch', seed, log, force: [[第几秒, 'sweep'],…], hp }]；存成 out/boss/<name>.mp4 和 <name>.json（每格大王在做什么）
//   GRID=1 不录像，只把 force 的那一招排成格子图。只开一个浏览器，收工只关自己开的
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const w = (m) => new Promise((r) => setTimeout(r, m)); const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const only = process.argv[3]?.split(',');
const out = new URL('./out/boss/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true }); const port = 9850 + Math.floor(Math.random() * 90); const prof = `/tmp/boss/prof${port}`;
const br = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--mute-audio', '--window-size=844,390', 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => br.kill()); for (const k of ['SIGINT', 'SIGTERM']) process.on(k, () => process.exit(1));
let L; for (let i = 0; i < 80 && !L; i++) { await w(200); L = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => 0); }
const ws = new WebSocket(L.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const cb = {}; let bad = 0;
const err = (t) => { bad++; if (bad < 12) console.log('✗', String(t).slice(0, 700)); };
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (process.env.DBG && d.method === 'Runtime.consoleAPICalled') console.log('log', d.params.args.map((a) => a.value).join(' ')); if (d.id) { cb[d.id]?.(d); delete cb[d.id]; } else if (d.method === 'Debugger.paused') { console.log('卡在', d.params.callFrames.slice(0, 8).map((f) => f.functionName + ':' + f.url.split('/').pop() + ':' + (f.location.lineNumber + 1) + ':' + f.location.columnNumber).join(' < ')); S('Debugger.resume'); } else if (d.method === 'Runtime.exceptionThrown') err(d.params.exceptionDetails.exception?.description); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') err(d.params.args.map((a) => a.description || a.value).join(' ')); };
const S = (method, params = {}) => new Promise((r) => { cb[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const J = async (e) => { const r = await S('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, timeout: 60000 }); if (r.result?.exceptionDetails) err(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
await S('Runtime.enable'); await S('Page.enable'); await S('Network.enable'); await S('Network.setCacheDisabled', { cacheDisabled: false }); await S('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
const get = async (m) => { const p = []; for (let i = 0; i < m; i += 2e5) p.push(J(`__u.slice(${i},${i + 2e5})`)); return (await Promise.all(p)).join(''); }; /* 一条消息太大会收不到，切开拿 */
const boot = fs.readFileSync(new URL('./boss-rec-page.js', import.meta.url), 'utf8');
for (const q of list) {
  if (only && !only.includes(q.name)) continue; const o = { cls: 'sword', dun: 'f1', diff: 0, sec: 40, bot: 'fight', seed: 7, url: 'http://localhost:8794', fps: 30, ...q }; const t0 = Date.now();
  const [WW, HH] = (o.size || '844x390').split('x').map(Number); await S('Emulation.setDeviceMetricsOverride', { width: WW, height: HH, deviceScaleFactor: WW > 1000 ? 1 : 2, mobile: true }); await S('Page.navigate', { url: 'about:blank' }); await S('Page.navigate', { url: `${o.url}/?nosync&dun=1&cls=${o.cls}&r=${o.name}` });
  for (let i = 0; i < 100 && !(await J("!!(window.__dun&&!__dun.paused&&!document.querySelector('.ld'))")); i++) await w(150);
  await w(400); if (process.env.DBG) { await S('Debugger.enable'); setInterval(() => S('Debugger.pause'), 4000).unref(); } if (process.env.DBG) setInterval(async () => console.log('…', await Promise.race([J('window.BRS+" "+__dun.page+" "+(__dun.g&&__dun.g.st)'), w(1500).then(() => '没反应')])), 3000).unref(); await J(boot); const ok = await J(`BR.start(${JSON.stringify(o)})`); if (!ok) { console.log('✗ 没进到大王那间', o.name); continue; }
  const dir = `/tmp/boss/fr_${o.name}/`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); let n = 0; let more = true;
  while (more) { const m = await J('BR.chunk(12).then((r)=>(window.__u=JSON.stringify(r)).length)'); if (!m) break; const r = JSON.parse(await get(m)); for (const b of r.f) fs.writeFileSync(`${dir}${String(n++).padStart(5, '0')}.jpg`, Buffer.from(b, 'base64')); more = !r.done; }
  const log = JSON.parse(await get(await J('(window.__u=JSON.stringify(BR.log)).length'))); fs.writeFileSync(`${out}${o.name}.json`, JSON.stringify({ o, end: await J('BR.sum()'), log }));
  if (n && !o.nomp4) await new Promise((r) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(o.fps), '-i', `${dir}%05d.jpg`, '-vf', `scale=${Math.round(WW * 0.75) * 2 > 1500 ? '1180:820' : `${Math.round(WW * 0.75) * 2}:${Math.round(HH * 0.75) * 2}`}:flags=lanczos`, '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}${o.name}.mp4`], { stdio: 'inherit' }).on('exit', r));
  if (!o.keep) fs.rmSync(dir, { recursive: true, force: true }); console.log(o.name, n, '帧', JSON.stringify(await J('BR.sum()')), Math.round((Date.now() - t0) / 1000), '秒');
}
console.log(bad ? `✗ ${bad} 处报错` : `✓ ${path.resolve(out)}`); ws.close(); br.kill(); await new Promise((r) => { br.on('exit', r); setTimeout(r, 4000); }); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); process.exit(bad ? 1 : 0);
