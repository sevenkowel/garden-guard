// 录冒险的怪（2027-01-01）：真浏览器（没有窗口）里真的打一关，时间一格一格走，录走路、出招、挨打、倒下
//   node scripts/mini-test/adv-rec.mjs [输出名] [宽x高] 关:难度:怪[:boss] …   → out/adv/<输出名>.mp4 和 <输出名>.jpg（一只一行，逐格排开）
//   例：adv-rec.mjs hard 390x844 night-10:hard:lantern night-10:hard:wolf_king:boss
import { film } from '../film.mjs'; import { openChrome, freePort, up } from '../open-chrome.mjs'; import { own, newDir, tidy } from '../tidy.mjs';
import { spawn, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); const OUT = `${ROOT}scripts/mini-test/out/adv/`; fs.mkdirSync(OUT, { recursive: true });
const [name = 'adv', size = '390x844', ...jobs] = process.argv.slice(2); const [W, H] = size.split('x').map(Number); const DPR = W > 700 ? 1 : 1.5; const FPS = 30;
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const dir = newDir('gg-advrec-'); const port = await freePort();
const srv = own(spawn(process.execPath, ['server.js'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: port, HOST: '127.0.0.1', DATA_DIR: path.join(dir, 'data'), FAMILY_KEY: '' } }), dir);
if (!(await up(`http://127.0.0.1:${port}/`))) { console.log('✗ 本机服务没起来'); process.exit(1); }
const pw = `${os.homedir()}/Library/Caches/ms-playwright`; const shell = fs.existsSync(pw) ? fs.readdirSync(pw).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse().flatMap((d) => ['chrome-mac/headless_shell', 'chrome-headless-shell-mac-arm64/chrome-headless-shell'].map((s) => `${pw}/${d}/${s}`)).find((p) => fs.existsSync(p)) : '';
const op = await openChrome(process.env.CHROME || shell || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', dir, { args: ['--hide-scrollbars'], keepCache: false }); if (!op) process.exit(1);
const L = await (await fetch(`http://127.0.0.1:${op.cport}/json`)).json(); const ws = new WebSocket(L.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const cb = new Map(); let bad = 0; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { cb.get(d.id)?.(d.result || {}); cb.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') { bad++; console.log('✗ 报错', (d.params.exceptionDetails.exception?.description || '').slice(0, 300)); } };
const S = (method, params = {}) => new Promise((r) => { const i = ++id; cb.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const J = async (e) => { const r = await S('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) { bad++; console.log('✗', (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 400)); } return r.result?.value; };
await S('Runtime.enable'); await S('Page.enable'); await S('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
const kid = { createdAt: Date.now() - 9e8, nickname: '测试豆', avatar: 'pea', birthday: '', grade: '四年级', gender: 'boy', agreedRules: { values: {}, at: Date.now() }, updatedAt: Date.now(), battleDeck: ['pea'] };
const state = { version: 1, profile: null, kids: { k1: kid }, settings: { _at: { pinHash: 1 }, pinHash: '3daef02a', updatedAt: 1 }, events: [{ id: 'a', ts: Date.now() - 36e5, day: new Date().toISOString().slice(0, 10), device: '自测', kid: 'k1', sun: 99999, type: 'testpack', label: '体验包' }] };
await S('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('garden-guard-test-state-v1',${JSON.stringify(JSON.stringify(state))});for(const n of ['garden-guard-test','garden-guard']){localStorage.setItem(n+'-guide-k1',${JSON.stringify(JSON.stringify(['tour20', 'sport', 'how_adv']))});localStorage.setItem(n+'-kid','k1')}` });
const v = film({ out: `${OUT}${name}.mp4`, fps: FPS, args: ['-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart'] });
const rows = [];
for (const job of jobs) {
  const [lv, mode, type, boss] = job.split(':'); const row = { type, mode, cells: [] };
  await S('Page.navigate', { url: `http://127.0.0.1:${port}/?nosync` }); await wait(500);
  for (let i = 0; i < 80 && !(await J(`!!document.querySelector('.pk-card,#tabbar button')`)); i++) await wait(100);
  await J(`document.querySelector('.pk-card')?.click()`); await wait(1200);
  // 只出这一只：大王前面那只小怪一出来就清掉
  await J(`(async()=>{for(const x of document.querySelectorAll('.modal-bg'))x.remove();const D=await import('/js/data.js');const R=await import('/js/learn/adv-run.js');const l0=D.LEVELS.find(l=>l.id==='${lv}');const m=D.modeLevel(l0,'${mode}');const w=m.waves.find(x=>x[0]==='${type}')||m.waves[0];
    R.runLevel({...m,id:m.id,waves:[[w[0],1,...w.slice(2)]],boss:${boss ? 'm.boss' : 'null'}},{manual:true,mode:'${mode}'});return 1})()`);
  let ok = false; for (let i = 0; i < 200 && !ok; i++) { await wait(100); ok = await J(`!!window.__advTest?.zombies.some(z=>!z.dead)`); }
  await wait(900); // 图下好
  ok = await J(`(()=>{const t=window.__advTest;if(!t)return false;const f=window.__fk={t:performance.now(),q:[]};performance.now=()=>f.t;window.requestAnimationFrame=(g)=>{f.q.push(g);return f.q.length};window.cancelAnimationFrame=()=>{};
    const later=window.setTimeout;window.setTimeout=(g,ms,...a)=>(g&&/^(win|lose)$/.test(g.name)?0:later(g,ms,...a)); /* 打倒以后先不出结果框，看它倒下 */
    window.__tick=(ms)=>{f.t+=ms;const q=f.q;f.q=[];for(const g of q)g(f.t)};return new Promise((r)=>later(async()=>{let z=null;for(let i=0;i<30000&&!z;i++){if(i%60===59)await new Promise(q=>later(q,50)); /* 噩梦出大王前歇 20 秒，那个倒数走的是真时间 */ window.__tick(50);z=t.zombies.find(z=>!z.dead&&z.type==='${type}'&&!!z.boss===${!!boss});for(const o of t.zombies)if(o!==z&&!o.dead){o.hp=0;o.dead=true;o.fall=.99}}
    window.__z=z;r(!!z)},120))})()`);
  if (!ok) { bad++; console.log(`✗ ${job} 没出来`); continue; }
  await J(`(()=>{const t=window.__advTest;const z=window.__z;window.__step=(ms)=>{window.__tick(ms);const [x,y,c]=t.at(z);return [x,y,c,z.boss?(z.huge?2.8:2):1,z.dead?1:0,z.fall,z.ph,z.side,z.hitT?performance.now()-z.hitT:1e9,z.x/c,(z.actUntil||0)>performance.now()?1:0]};${boss ? 'z.hp=Math.min(z.hp,6);z.shield=0;z.skills=[];for(let i=0;i<120;i++)window.__tick(33);' : ''}return 1})()`); await wait(700);
  const c0 = await J(`document.querySelector('canvas.game').getBoundingClientRect().toJSON()`);
  // 先走进画面三分之一，再走两步半给人看 → 出招 → 真的做动作打它，一下一下挨打 → 倒下
  let at = 0; let seenIn = 0; let dead = 0; let lastFire = -1e9; let actAt = 0; const step = 1000 / FPS;
  const walkMs = boss ? 5600 : 3600;
  await J(`(()=>{const L=__z.x;__z.x=L*${boss ? (W > H ? 0.8 : 0.62) : 0.8};return 1})()`);
  for (let i = 0; i < 520; i++) {
    const [x, y, c, k, d, fall, ph, side, hit, zx, busy] = await J(`__step(${step})`); at += step;
    if (!actAt && at > walkMs) { actAt = at; await J(`__z.actUntil=performance.now()+700;1`); }
    if (actAt && at > actAt + 1100 && !d && at - lastFire > 900) { lastFire = at; await J(`(()=>{const z=__z;const mv=z.boss?z.phases[Math.min(z.phases.length-1,Math.floor((1-z.hp/z.maxHp)*z.phases.length))]:z.mv;const b=document.querySelector('[data-move="'+(mv||'')+'"]')||document.querySelector('[data-move]');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.click();return mv})()`); }
    const shot = Buffer.from((await S('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64'); await v.add(shot);
    row.cells.push({ shot, x: x + c0.left, y: y + c0.top, c, k, d, fall, ph, side, hit, act: actAt && at < actAt + 700 ? 1 : 0, at, zx, busy });
    if (d) dead += step; if (dead > 1500) break; seenIn = x;
  }
  // 逐格拼图：走路两步 8 格、出招 2 格、挨打 2 格、倒下 4 格
  const cs = row.cells; const pick = []; const walk = cs.filter((q) => !q.act && !q.busy && q.hit > 400 && !q.d && q.at > 400 && q.at < walkMs); const per = walk.findIndex((q, i) => i > 0 && q.side !== walk[0].side); const start = walk.slice(Math.max(0, per)); let turns = 0; let end = start.length; for (let i = 1; i < start.length; i++) if (start[i].side !== start[i - 1].side && ++turns === 2) { end = i; break; }
  for (let i = 0; i < 8; i++) pick.push(start[Math.min(start.length - 1, Math.floor(end * i / 8))]);
  const acts = cs.filter((q) => q.act); pick.push(acts[2], acts[Math.floor(acts.length * 0.7)]); const hits = cs.filter((q) => !q.d && q.hit < 230); pick.push(hits[1] || hits[0], hits[4] || hits.at(-1)); const falls = cs.filter((q) => q.d); for (const f of [0.1, 0.3, 0.5, 0.75]) pick.push(falls.find((q) => q.fall >= f));
  row.pick = pick; const a = start[0]; const b = start[end - 1] || a; row.perStep = a && b ? Math.abs(a.zx - b.zx) / 2 / a.k : 0; row.cells = null; rows.push(row);
  console.log(`${mode} ${type}：${cs.length} 格，一步走身子的 ${row.perStep.toFixed(2)} 倍，出招 ${acts.length} 格、挨打 ${hits.length} 格、倒下 ${falls.length} 格${dead ? '' : ' ✗ 没打倒'}`); if (!dead) bad++;
}
await v.end().catch((e) => { bad++; console.log('✗', e.message); });
// 每格按怪的大小裁一块（脚底对齐），一只一行
const meta = rows.map((r) => ({ t: `${r.mode} ${r.type}`, p: r.pick.map((q) => q && { x: q.x * DPR, y: q.y * DPR, s: q.c * q.k * DPR, c: q.c * DPR }) })); const bufs = rows.flatMap((r) => r.pick.filter(Boolean).map((q) => q.shot));
const py = `import sys,io,json,struct\nfrom PIL import Image,ImageDraw\nr=sys.stdin.buffer\nM=json.loads(r.read(struct.unpack('<I',r.read(4))[0]))\nZ=150\no=Image.new('RGB',(16*(Z+3),len(M)*(Z+22)),'#222');d=ImageDraw.Draw(o)\nfor j,m in enumerate(M):\n d.text((4,j*(Z+22)+5),m['t']+'   walk x8 | attack x2 | hit x2 | fall x4',fill='#fff')\n for i,q in enumerate(m['p']):\n  if not q: continue\n  im=Image.open(io.BytesIO(r.read(struct.unpack('<I',r.read(4))[0]))).convert('RGB');s=q['s']*(1.5 if q['s']<q['c']*1.5 else 1.2);by=q['y']+q['c']*.45+q['s']*.12\n  im=im.crop((int(q['x']-s/2),int(by-s),int(q['x']+s/2),int(by))).resize((Z,Z));o.paste(im,(i*(Z+3),j*(Z+22)+20))\no.save(sys.argv[1],quality=90)`;
const h = (b) => { const x = Buffer.alloc(4); x.writeUInt32LE(b.length); return [x, b]; }; const mb = Buffer.from(JSON.stringify(meta));
execFileSync('python3', ['-c', py, `${OUT}${name}.jpg`], { input: Buffer.concat([...h(mb), ...bufs.flatMap(h)]), stdio: ['pipe', 'inherit', 'inherit'], maxBuffer: 1e9 });
console.log(bad ? `✗ ${bad} 处不对` : '✓ 录好了', `${OUT}${name}.mp4`); ws.close(); await tidy(dir, op.br, srv); process.exit(bad ? 1 : 0);
