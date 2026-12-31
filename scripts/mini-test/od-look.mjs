// 旧地下城主角的动作排开看（learn/od-man.js）：node scripts/mini-test/od-look.mjs [boy|girl] [武器或套装…]（一行一种动作，约 2 秒；截图 out/od-look-<谁>-<武器>.jpg）
// 用的就是游戏里那份画法，只是把时间一格一格往前拨；NEWF=1 用站直了打的新图；ATK=1 只看出手（16 毫秒一格），H=几 换大小
import fs from 'node:fs'; import { createCanvas, loadImage } from '@napi-rs/canvas'; import { fileURLToPath } from 'node:url'; import { makeOdMan, odImgs, NEWF } from '../../public/js/learn/od-man.js';
NEWF.on = !!process.env.NEWF; const [look = 'boy', ...L] = process.argv.slice(2); const R = fileURLToPath(new URL('../../public', import.meta.url)); const H = +(process.env.H || 130); const Z = Math.round(H * 1.75); fs.mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
for (const hv of L.length ? L : ['sword']) {
  const im = {}; for (const u of odImgs(look, hv)) im[u] = await loadImage(R + u); const set = /^set_/.test(hv); const base = { look, wear: hv, weapon: hv === '-' ? '' : hv, h: H, face: 1 };
  const rows = [];
  const row = (n, fr) => rows.push([n, fr]); const N = 12; const seq = (T, f) => Array.from({ length: N }, (_, i) => f((i * T) / (N - 1), i));
  const ms = process.env.ATK ? 16 : 30; row('站着打 1', seq(ms * 11, (t) => ({ act: 'atk', t, n: 0, aim: 0 }))); row('站着打 2', seq(ms * 11, (t) => ({ act: 'atk', t, n: 1, aim: 0 }))); row('收尾', seq(490, (t) => ({ act: 'atk', t, fin: true, aim: 0 }))); row('跑着打', seq(330, (t) => ({ act: 'atk', t, n: 0, aim: -0.4, legs: t / 420 })));
  if (!process.env.ATK) { row('跑', seq(420, (t) => ({ act: 'run', p: t / 420 }))); row('等', seq(1200, (t, i) => (i < 6 ? { act: 'idle', t } : { act: 'ready', t }))); row('放招', seq(560, (t) => ({ act: 'skill', t, T: 620 }))); row('转', seq(330, (t) => ({ act: 'spin', a: t / 52 }))); row('闪转身', seq(330, (t, i) => (i < 5 ? { act: 'dash', t: i * 45 } : { act: 'idle', t: 0, face: -1, now: 1e5 + (i - 5) * 22 }))); row('挨打赢倒', seq(1, (_, i) => (i < 3 ? { act: 'hurt', t: i * 80 } : i < 8 ? { act: 'cheer', t: (i - 3) * 150 } : { act: 'down', t: (i - 8) * 260 }))); }
  const C = createCanvas(N * Z, rows.length * Z); const ctx = C.getContext('2d'); ctx.fillStyle = '#d9b887'; ctx.fillRect(0, 0, C.width, C.height); ctx.font = '14px sans-serif'; const K = { ctx, img: (u) => im[u], ok: (i) => !!(typeof i === 'string' ? im[i] : i) };
  rows.forEach(([n, fr], r) => { const m = makeOdMan(); fr.forEach((o, i) => { if (o.now === 1e5) m.draw({ ...K, ctx: createCanvas(9, 9).getContext('2d') }, { ...base, ...o, face: 1, now: 9e4 }); if (!m.draw(K, { ...base, now: 1e4 + i * 16, ...o, x: i * Z + Z / 2, y: r * Z + Z * 0.84 })) console.log('✗ 没画出来', hv, n, i); }); ctx.fillStyle = '#4a3018'; ctx.fillText(n, 6, r * Z + 16); });
  fs.writeFileSync(new URL(`./out/od-look-${look}-${hv}${process.env.NEWF ? '-new' : ''}.jpg`, import.meta.url), C.toBuffer('image/jpeg', 86));
}
