// 看小游戏里的大王动得好不好（2027-01-01）：node scripts/mini-test/king-look.mjs run:3 run:15 snow:20 mush:10 bomb:10 plane:4 …（游戏:第几关，一样约 8 秒）
//   真的开那一关，把大王叫出来，让它把招都放一遍再打倒；录像 out/king/<游戏>-<关>.mp4（手机真实大小），逐格图 .jpg（换一张姿势就存一格，左上角是这张叫什么）
//   SECS=几秒（默认 15，最后 2 秒是倒下）、SIZE=360x640
import { boot, sleep, testState } from './bg-lib.mjs'; import { film } from '../film.mjs'; import { createCanvas } from '@napi-rs/canvas'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('./out/king/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true }); const jobs = process.argv.slice(2).map((s) => s.split(':')); const SECS = +(process.env.SECS || 15); const DT = 33;
const [w, h] = (process.env.SIZE || '390x844').split('x').map(Number); const m = await boot({ storage: testState(), width: w, height: h }); let bad = 0;
const S = m.load('web/store.js'); const H = m.load('play/lib/house.js'); await sleep(400); m.$$('.modal-bg').forEach((x) => x.remove()); void S;
for (const [k, l] of jobs) {
  const lv = +l; const X = await H.start(k, lv, {}, () => {}); if (!X) { console.log(`✗ ${k} ${lv} 打不开：${m.errors.join(' | ')}`); bad++; continue; }
  const cv = m.$('canvas.da-cv'); X.st.hold = true; const go = (dt) => X.st.render(dt); go(DT); X.g.draw(); const G = m.load(`play/lib/${k}.js`); for (const u of G.need ? G.need(lv, {}) : []) X.K.img(u); await sleep(900); go(DT); await sleep(300);
  const D = X.g.dbg; if (k === 'run') { D.cam = D.L.boss - 310; D.me.x = D.L.boss - 180; D.me.y = 0; } if (k === 'mush') { D.me.x = D.L.den - 60; go(1); D.me.x = D.L.den + 95; D.me.y = -4; D.me.vy = 0; } if (k === 'bomb') { const b = D.foes.find((f) => f.boss); D.foes.splice(0, 99, b); D.king = b; } if (k === 'plane') D.skip?.();
  const c0 = cv._off || cv; const N = Math.round((SECS * 1000) / DT); const v = film({ out: `${OUT}${k}-${lv}.mp4`, fps: 30, args: ['-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2'] }); const cells = []; let was = ''; let killed = false; const seen = new Set();
  for (let i = 0; i < N && !X.over; i++) {
    const b = D.B || D.king || D.boss; if (k === 'run') { D.hp = 5; D.me.god = 90; X.K.joy = [D.me.x < D.L.boss - 200 ? 1 : 0, 0]; } else if (k === 'plane') { if (D.me) { D.me.god = 999; } } else D.me.god = 9e9;
    if (k === 'mush' && D.me.y > 0) { D.me.y = -4; D.me.vy = 0; } if (k === 'snow') D.me.x = i % 300 < 150 ? 70 : 330;
    if (b && !killed && i > N * 0.45 && k !== 'bomb' && k !== 'mush') b.hp = Math.min(b.hp, b.max * 0.49); if (k === 'bomb' && b && i > N * 0.45) b.hp = Math.min(b.hp, 2);
    if (b && !killed && i > N - 2600 / DT) { killed = true; if (k === 'run' || k === 'plane') b.hp = 0; else if (k === 'bomb') { b.hp = 1; b.hurt = 0; D.bombs.push({ x: Math.round(b.x), y: Math.round(b.y), t: 60, p: 3, me: 1, kind: 0, ok: new Set([b, D.me]) }); } else if (k === 'mush') { b.hp = 1; b.hurt = 0; D.me.x = b.x; D.me.y = b.y - b.h + 4; D.me.vy = 300; } else { b.hp = 1; b.hurt = 0; const f = D.foes.find((q) => !q.roll); if (f) { f.snow = 4; f.roll = 1; f.x = b.x - 30; f.y = b.y - 4; f.vx = 300; f.rt = 0; } } }
    go(DT); const c = cv._off || cv; await v.add(c.toBuffer('image/jpeg', 88)); const pic = b ? String(b.pic ?? '') + (b.wk && b.pic === 'walk' ? (((Math.floor(b.wk.d / 24) % 4) + 4) % 4) : '') : ''; if (b) seen.add(String(b.pic));
    if ((pic !== was || (killed && i % 4 === 0)) && cells.length < 84) { was = pic; const z = c.width / w; const o = createCanvas(300, 300); const g = o.getContext('2d'); const H0 = (c.height / z); const y0 = k === 'bomb' || k === 'snow' ? 0.5 : k === 'plane' ? 0.25 : 0.42; const sh = w; g.drawImage(c, 0, Math.max(0, Math.min(H0 - sh, H0 * y0 - sh * 0.3)) * z, w * z, sh * z, 0, 0, 300, 300); g.fillStyle = '#000'; g.fillRect(0, 0, 110, 18); g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(`${i} ${pic} ${b?.st || ''}`, 4, 13); cells.push(o); }
  }
  await v.end(); const cols = 7; if (cells.length) { const o = createCanvas(300 * cols, 300 * Math.ceil(cells.length / cols)); const g = o.getContext('2d'); cells.forEach((q, i) => g.drawImage(q, (i % cols) * 300, Math.floor(i / cols) * 300)); fs.writeFileSync(`${OUT}${k}-${lv}.jpg`, o.toBuffer('image/jpeg', 82)); } else bad++;
  console.log(`${cells.length ? '✓' : '✗ 大王没出来'} ${k} 第 ${lv} 关：${[...seen].join('、')}${m.errors.length ? ` ✗ ${m.errors.splice(0).slice(0, 3).join(' | ')}` : ''}`); X.close(); await sleep(50); void c0;
}
m.end(); process.exit(bad ? 1 : 0);
