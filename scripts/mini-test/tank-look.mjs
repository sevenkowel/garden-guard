// 花盆守卫队的小坦克在真局里什么样：node scripts/mini-test/tank-look.mjs [第几关，默认 52，四种车都有] [几秒，默认 26]（约 20 秒）→ out/tank-look/<关>.jpg：每种车朝四边、开炮、打倒的逐格图；VID=1 另出录像 <关>.mp4
import { boot, sleep, testState } from './bg-lib.mjs'; import { film, sheet } from '../film.mjs'; import { fileURLToPath } from 'node:url'; import { createCanvas } from '@napi-rs/canvas';
const lv = +(process.argv[2] || 52); const SEC = +(process.argv[3] || 26); const OUT = fileURLToPath(new URL('./out/tank-look/', import.meta.url)); const [w, h] = (process.env.SIZE || '360x640').split('x').map(Number);
(await import('node:fs')).mkdirSync(OUT, { recursive: true }); const m = await boot({ storage: testState(), width: w, height: h }); let bad = 0; let seed = +(process.env.SEED || 5); const R0 = Math.random; Math.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
try {
  const H = m.load('play/lib/house.js'); await sleep(400); m.$$('.modal-bg').forEach((x) => x.remove()); const X = await H.start('tank', lv, {}, () => {}); X.cv = m.$('canvas.da-cv'); X.st.hold = true; process.env.DRAW = '1'; const P = m.pace(X);
  for (const u of m.load('play/lib/tank.js').IMGS) X.K.img(u); X.st.render(1); await sleep(900); X.st.render(1); await sleep(400);
  const D = X.g.dbg; const K = X.K; const seen = {}; const shots = {}; const cv = () => X.cv._off || X.cv; const v = !process.env.VID ? { add() {}, end: () => SEC * 30 } : film({ out: `${OUT}${lv}.mp4`, fps: 30, args: ['-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'veryfast'] });
  const NAME = { e1: '水果', e2: '跑鞋', e3: '保险柜', e4: '扫把' }; let down = []; const killed = {};
  for (let t = 0; t < SEC * 30; t++) {
    if (D.me) D.me.god = 9999; D.pot && (D.pot.god = 1); if (t % 90 === 0) K.joy = [[0, -1], [1, 0], [-1, 0]][(t / 90) % 3].map((q) => q * 0.01);
    P.step(33); const c = cv(); if (process.env.VID) await v.add(c.toBuffer('image/jpeg', 90)); const z = c.width / w; const s = w / 390; const y0 = K.y0 + 40 + Math.max(0, (K.H - K.y0 - 610) * 0.3);
    const add = (n, f, e) => { seen[n] = (seen[n] || 0) + 1; const l = (shots[n] ||= []); if (l.length < 6 && seen[n] % e === 1 % e) { const a = 64; const b = createCanvas(168, 168); b.getContext('2d').drawImage(c, ((20 + f.x) * s - a / 2) * z, ((y0 + f.y) * s - a / 2) * z, a * z, a * z, 0, 0, 168, 168); l.push(b.toBuffer('image/jpeg', 92)); } };
    for (const f of D.foes) { if (f.boss || f.in > 0) continue; const n = NAME[f.k]; add(K.T - (f.sf ?? -9999) < 130 ? `${n}开炮` : `${n}${'上右下左'[f.d]}`, f, K.T - (f.sf ?? -9999) < 130 ? 1 : 3); }
    for (const d of down) { add(`${d.n}打倒`, d, 3); d.t++; } down = down.filter((d) => d.t < 19);
    if (t > SEC * 15) { const f = D.foes.find((q) => !q.boss && q.in <= 0 && !killed[q.k]); if (f && t % 24 === 0) { killed[f.k] = 1; down.push({ n: NAME[f.k], x: f.x, y: f.y, t: 0 }); D.kill(f); } }
  }
  const n = await v.end(); const names = Object.keys(shots).filter((q) => /保险柜|扫把/.test(q)).sort(); sheet(names.flatMap((q) => [...shots[q], ...Array(6).fill(shots[q].at(-1))].slice(0, 6)), { out: `${OUT}${lv}.jpg`, cw: 168, ch: 168, cols: 6 });
  console.log(`第 ${lv} 关录了 ${n} 帧；逐格图从上到下：${names.map((q) => `${q} ${seen[q]}`).join('、')}；另外 ${Object.keys(seen).filter((q) => !names.includes(q)).join('、')}`); const need = ['保险柜', '扫把'].flatMap((a) => ['下', '左', '右', '开炮', '打倒'].map((b) => a + b)).filter((q) => !seen[q]); if (need.length || m.errors.length) { bad++; console.log(`✗ 没看到 ${need.join('、') || '—'} ${m.errors.slice(0, 3).join(' | ')}`); } X.close();
} catch (e) { bad++; console.log(`✗ ${e.stack}`); } Math.random = R0; console.log(bad ? '✗ 没过' : '✓ 都看到了'); process.exit(bad ? 1 : 0);
