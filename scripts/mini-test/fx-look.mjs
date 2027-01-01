// 看对战特效的真实样子（12-31 重画那批）：node scripts/mini-test/fx-look.mjs <存成什么名字> <地图> 植物,植物,…（种在前几个坑） [从几毫秒,隔几毫秒,拍几张]
// OLD=1 换回旧图再拍一遍（同一局、同一刻，好对比）；STRIP=1 每株拼成一条胶片，CANNON=炮台皮肤 开一炮，ULT=1 放第一株的觉醒大招，BN=横幅 放一条大字，LV=横着缩小拼成一张；BOX=看多大一块；存到 mini-test/out/fx/<名字>-new|old-<几>.jpg，按真实清晰度
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs'; import { createCanvas } from '@napi-rs/canvas';
const OUT = fileURLToPath(new URL('./out/fx/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
const [name = 'a', map = 'meadow', plants = 'pea,star,sunflower', when = '1500,120,8'] = process.argv.slice(2); const old = !!process.env.OLD; const [t0, gap, n] = when.split(',').map(Number);
const m = await boot({ storage: testState() });
m.$$('.modal-bg').forEach((x) => x.remove()); m.load('dom/globals.js').location.search = '?nosync'; const win = m.load('dom/globals.js').window;
const { BATTLE_MAPS } = m.load('web/maps.js'); if (!BATTLE_MAPS[map]) { console.log('没有这张图：', map, Object.keys(BATTLE_MAPS).join(' ')); process.exit(1); }
if (old) { const { FX4, FX4_ONE } = m.load('web/redraw.js'); FX4.clear(); FX4_ONE.clear(); if (BATTLE_MAPS[map].bg.startsWith('bg4')) BATTLE_MAPS[map].bg = BATTLE_MAPS[map].bg.replace('bg4', 'bg3'); }
const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js'); const deck = plants.split(',');
{ const { FX4 } = m.load('web/redraw.js'); const { fxAt } = m.load('web/battle.js'); for (const n of FX4) fxAt(n, 0); } // 四格先都下好，拍到的才是平常的样子
if (process.env.CANNON) { try { S.buyCskin(process.env.CANNON, 0, process.env.CANNON); } catch (e) { console.log('没买到炮台', e.message); } S.setProfile({ cannon: process.env.CANNON }); }
runBattle({ deck: [...new Set(deck)].slice(0, 8), st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map }, onEnd: () => {} });
for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
const b = win.__battle; const T = win.__battleTest; await sleep(300);
const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('.nq [data-quit]') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(8); }
const order = T.slots().map((q, i) => [q.y, i]).sort((x, y) => x[0] - y[0]).map((q) => q[1]).filter((_, i) => i % 2); deck.forEach((k, i) => T.put(order[i], k)); T.wipe(); b.run(600);
deck.forEach((_, i) => T.pin(order[i], ['normal', 'cone', 'bucket'][i % 3], +(process.env.FOES || 2), 0.16)); if (process.env.AWAKE) deck.forEach((_, i) => T.awake(order[i]));
let t = 0; let k = 0; await sleep(700); // 等图下好
if (process.env.CANNON) console.log('炮台', T.fire(3)); if (process.env.ULT) { deck.forEach((_, i) => T.awake(order[i])); T.tough(30); T.ult(order[0]); } if (process.env.BN) console.log('横幅', T.ban(process.env.BN, '', ''));
const draw = () => { const n0 = Date.now; Date.now = () => n0() + 1e5; b.draw(); Date.now = n0; }; // 说话的气泡会挡住，拍的时候让它们过期
const cv = () => m.$$('canvas.game').at(-1); const tag = `${name}-${old ? 'old' : 'new'}`; const D = T.dims(); const S0 = T.slots();
if (process.env.STRIP) { // STRIP=1：每株植物一条胶片（两排，一格 160 见方，手机真实大小的两倍），一张图看完出手、飞、打中、散掉
  const C = 160; const N = n; const half = Math.ceil(N / 2); const c = createCanvas(half * C, deck.length * 2 * C); const x = c.getContext('2d');
  while (k < N) { if (!go()) await sleep(5); b.run(20); t += 20; if (t % 200 === 0) await sleep(4); if (t < t0 + k * gap) continue; draw(); const src = cv()._off; const r = src.width / D.w;
    deck.forEach((_, i) => { const q = S0[order[i]]; const w = +(process.env.BOX || 110); const cx = Math.max(w / 2, Math.min(D.w - w / 2, q.x * D.unit)); const cy = Math.max(w / 2, q.y * D.unit + (src.height / r - D.h) / 2); x.drawImage(src, (cx - w / 2) * r, (cy - w / 2) * r, w * r, w * r, (k % half) * C, (i * 2 + (k >= half ? 1 : 0)) * C, C - 2, C - 2); }); k++; }
  fs.writeFileSync(`${OUT}${tag}.jpg`, c.toBuffer('image/jpeg', 90));
} else if (process.env.LV) { // LV=1：整个画面一格一格排成一张（一行 6 格）
  const W = 260; const H = Math.round(W * D.h / D.w); const rows = Math.ceil(n / 6); const c = createCanvas(6 * W, rows * H); const x = c.getContext('2d');
  while (k < n) { if (!go()) await sleep(5); b.run(20); t += 20; if (t % 200 === 0) await sleep(4); if (t < t0 + k * gap) continue; draw(); const src = cv()._off; x.drawImage(src, (k % 6) * W, ((k / 6) | 0) * H, W, H); k++; }
  fs.writeFileSync(`${OUT}${tag}.jpg`, c.toBuffer('image/jpeg', 90));
} else while (k < n) { if (!go()) await sleep(5); b.run(20); t += 20; if (t % 200 === 0) await sleep(4); if (t >= t0 + k * gap) { draw(); m.shot(cv(), `${OUT}${tag}-${k}.jpg`); k++; } }
console.log(name, old ? '旧' : '新', D, '画出错', b.frames()[1], [...new Set(m.errors)].slice(0, 3).join(' | ')); m.end(); process.exit(0);
