// 素材库（scripts/wiki.mjs）里的动效：node scripts/wiki-clips.mjs [atk|ult] [植物…]（不写就全录：190 株普攻 + 觉醒大招，约 3 分钟）
// 用后台自测那一套真的打一遍，把战场截成 24 格一长条，存 public/_mock/wiki/clips/<atk|ult>_<植物>.webp，网页里按格播
import { boot, sleep, testState } from './mini-test/bg-lib.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const { createCanvas } = createRequire(new URL('./mini-test/', import.meta.url))('@napi-rs/canvas');
const OUT = fileURLToPath(new URL('../public/_mock/wiki/clips/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
const N = 24; const args = process.argv.slice(2);
const strip = (frames, w, h, file) => { const o = createCanvas(N * w, h); const g = o.getContext('2d'); for (let i = 0; i < N; i++) g.drawImage(frames[Math.min(i, frames.length - 1)], i * w, 0); fs.writeFileSync(file, o.toBuffer('image/webp', 72)); };

if (args[0] !== '--one') {
  const kinds = args[0] === 'atk' || args[0] === 'ult' ? [args[0]] : ['atk', 'ult']; const only = args.filter((a) => a !== 'atk' && a !== 'ult'); let bad = 0;
  const src = fs.readFileSync(new URL('../public/js/learn/ult-info.js', import.meta.url), 'utf8');
  const ults = [...src.slice(src.indexOf('ULTS')).matchAll(/^ {2}(\w+): \['/gm)].map((m) => m[1]);
  const plants = fs.readdirSync(new URL('../public/sprites/plants/', import.meta.url)).filter((f) => f.endsWith('.webp') && !f.endsWith('_b.webp')).map((f) => f.slice(0, -5));
  for (const kind of kinds) {
    const keys = (kind === 'ult' ? ults : plants).filter((k) => !only.length || only.includes(k)); const n = Math.min(5, keys.length);
    await Promise.all(Array.from({ length: n }, (_, i) => new Promise((r) => {
      spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', kind, ...keys.filter((_k, j) => j % n === i)], { stdio: 'inherit' }).on('exit', (c) => { if (c) bad++; r(); });
    })));
    console.log(`${kind === 'ult' ? '大招' : '普攻'} ${keys.length} 段录完`);
  }
  process.exit(bad ? 1 : 0);
}

const [, kind, ...keys] = args; let bad = 0;
const m = await boot({ storage: testState() }); m.$$('.modal-bg').forEach((x) => x.remove());
const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js');
const st = () => ({ ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' });
const canvas = () => m.$$('canvas.game').at(-1)._off;
const ready = async () => { win.__battle = null; win.__battleTest = null; return async () => { for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50); }; };
const quit = async (over) => { m.$('#bt-quit')?.onclick?.(); for (let i = 0; i < 20 && !over(); i++) { await sleep(30); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); } };

if (kind === 'ult') for (const k of keys) try { // 大招：整个战场，从立绘切入到收尾平均取 24 格
  let over = false; const wait = await ready(); runBattle({ deck: [k], st: st(), demo: k, onEnd: () => { over = true; } }); await wait();
  const b = win.__battle; const T = win.__battleTest; const fr = []; const t0 = Date.now(); let on = false; const w = 200; let h = 388;
  while (Date.now() - t0 < 25000) {
    const u = T.ultNow();
    if (u) { if (fr.length === 3 && !on) { on = true; await sleep(1300); } /* 前 3 格是立绘切入，它按真实时间走，等它收走再接着录 */ if (u.t >= u.dur * (fr.length / N) && fr.length < N) { b.draw(); const c = canvas(); h = Math.round(w * c.height / c.width); const o = createCanvas(w, h); o.getContext('2d').drawImage(c, 0, 0, w, h); fr.push(o); } } else if (fr.length) break;
    if (u) { b.run(33); await sleep(u.t < 0 ? 5 : 1); } else await sleep(30);
  }
  if (fr.length < 12) throw new Error(`只录到 ${fr.length} 格`);
  strip(fr, w, h, `${OUT}ult_${k}.webp`); await quit(() => over);
} catch (e) { bad++; console.log(`✗ 大招 ${k}：${e.message}`); }

else { // 普攻：种在中间的坑里，射程内摆 3 只打不死的怪，录第一下打中前后 1.6 秒，只截植物周围
  let over = false; const wait = await ready(); runBattle({ deck: ['pea', 'nut', 'sunflower'], st: st(), onEnd: () => { over = true; } }); await wait();
  const b = win.__battle; const T = win.__battleTest; await sleep(400); const slots = T.slots(); const far = slots.map((q, i) => [q.y, i]).sort((x, y) => y[0] - x[0])[0][1];
  const go = () => { const s = b.state; if (s.placing) { b.slot(far); return false; } if (s.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (s.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
  for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(10); }
  const D = T.dims(); const path = T.paths().flat(); // 挑离路最远的坑：太近的话怪和血条会挡住植物
  const near = (q) => Math.min(...path.map(([x, y]) => Math.hypot(x - q.x * D.unit, y - q.y * D.unit)));
  const mid = slots.map((q, i) => [near(q), i]).filter(([, i]) => slots[i].y > 0.6 && slots[i].y * D.unit < D.h * 0.8 && slots[i].x > 0.4 && slots[i].x * D.unit < D.w - D.unit * 0.4).sort((x, y) => y[0] - x[0])[0][1]; const q0 = slots[mid]; const w = 240; const OFF = -0.09; // 怪停在植物一侧的路上，别挡住它
  for (const k of keys) try {
    T.wipe(); for (let i = 0; i < 90; i++) { go(); b.run(33); await sleep(1); } T.heal(); T.put(mid, k); for (let i = 0; i < 3; i++) T.spawn('normal'); T.park(mid, 0.035, OFF); T.tough(3000); await sleep(200);
    const ring = []; let last = null; let hit = -1;
    for (let t = 0; t < 7000; t += 33) {
      if (!go()) await sleep(4); b.run(33); await sleep(1); const hp = T.foes().reduce((a, z) => a + z.hp, 0); if (hit < 0 && last != null && hp < last - 1) hit = t; last = hp;
      if (!(Math.round(t / 33) % 2)) { b.draw(); const c = canvas(); const s = c.width / D.w; const R = 118; const x = Math.min(D.w - R * 2, Math.max(0, q0.x * D.unit + D.fx0 - R + 12)); const o = createCanvas(w, w); o.getContext('2d').drawImage(c, x * s, (q0.y * D.unit - R) * s, R * 2 * s, R * 2 * s, 0, 0, w, w); ring.push(o); if (ring.length > N) ring.shift(); }
      if (hit >= 0 && t - hit > 1150 && ring.length >= N) break;
    }
    strip(ring, w, w, `${OUT}atk_${k}.webp`);
  } catch (e) { bad++; console.log(`✗ 普攻 ${k}：${e.message}`); }
}
m.end(); process.exit(bad ? 1 : 0);
