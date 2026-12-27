// 小芽大进化：假人试难度（12-26）。node scripts/sim-evo.mjs [每样几局，平常 12]，每样一个进程一起跑，约 40 秒
//   三种手：好手（0.2 秒看一次）、一般（0.4 秒，偶尔走神）、低年级（0.6 秒，常走神，easy）；早锁 = 打倒 100 就锁，晚锁 = 翻到传说再锁
//   看什么：一般的孩子六成左右能赢，早锁、晚锁差不多；几分钟变成什么、大王打多久
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { makeRun, PLAN, LINES } from '../public/js/evo/core.js'; import { steer } from './mini-test/evo-bot.mjs';
const HAND = { 好手: [0.2, 0.02, false], 一般: [0.4, 0.12, false], 低年级: [0.6, 0.25, true] };
export function play(seed, hand, way, only = '') {
  const [react, lazy, easy] = HAND[hand]; const g = makeRun({ seed, easy, vw: 400, vh: 780, cap: Number(process.env.CAP) || 150 }); let r0 = seed * 77 + 3; const rnd = () => ((r0 = (r0 * 16807) % 2147483647) / 2147483647); let wait = 0; let jx = 0; let jy = 0; const log = { ev: [], hurt: [], boss: {}, max: 0 };
  while (!g.over && g.t < 760) {
    if (g.offer) { if (g.offer.ask === 'lock') { g.lock(way === '早锁' || g.hero.q >= 2 || g.offer.n >= 2000); if (g.locked) log.ev.push(`锁${g.kills}`); continue; } let b = -1; g.offer.cards.forEach((c, i) => { const v = c.q * 10 + (only ? (c.l === only ? 5 : 0) : 0) + (c.l === g.hero.l ? 2 : 0); if (c.q > g.hero.q || (!g.hero.l)) if (b < 0 || v > g.offer.cards[b].q * 10 + (only && g.offer.cards[b].l === only ? 5 : 0) + (g.offer.cards[b].l === g.hero.l ? 2 : 0)) b = i; }); g.pick(b); if (b >= 0) log.ev.push(`${Math.round(g.t)}s ${g.hero.n}`); continue; }
    if ((wait -= 0.05) <= 0) { wait = react; if (rnd() < lazy) { wait = 1; } else { [jx, jy] = steer(g); } if (g.ult >= g.need && g.mobs.length > 12) g.useUlt(); }
    const hp = g.hp; g.step(50, jx, jy); log.max = Math.max(log.max, g.mobs.length); if (g.hp < hp) log.hurt.push(Math.round(g.t)); for (const e of g.ev) { if (e.ev === 'boss') log.boss[e.n] = [g.t]; if (e.ev === 'bigdie' && log.boss[e.m.D.n]) log.boss[e.m.D.n][1] = g.t; } for (const [s] of PLAN) if (!log[`k${s}`] && g.t >= s) log[`k${s}`] = g.kills; g.ev.length = 0;
  }
  return { win: g.over === 'win', t: g.t, kills: g.kills, hp: g.hp, hero: g.hero.n, log };
}
if (!isMainThread) { const { jobs } = workerData; parentPort.postMessage(jobs.map(([s, h, w, o]) => ({ h, w, o, ...play(s, h, w, o) }))); }
else {
  const N = Number(process.argv[2]) || 12; const jobs = []; for (const h of Object.keys(HAND)) for (const w of ['早锁', '晚锁']) for (let i = 0; i < N; i++) jobs.push([i * 31 + 7, h, w, Object.keys(LINES)[i % 3]]); const T = Date.now(); const W = 6; const all = (await Promise.all(Array.from({ length: W }, (_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { jobs: jobs.filter((_, k) => k % W === i) } }); w.on('message', ok); w.on('error', no); })))).flat();
  const med = (l) => l.sort((a, b) => a - b)[Math.floor(l.length / 2)]; for (const h of Object.keys(HAND)) for (const w of ['早锁', '晚锁']) { const l = all.filter((r) => r.h === h && r.w === w); const bs = ['king1', 'king2', 'king3']; const names = [...new Set(l.flatMap((r) => Object.keys(r.log.boss)))]; console.log(`${h} ${w}：赢 ${l.filter((r) => r.win).length}/${l.length}　撑到 ${Math.round(med(l.map((r) => r.t)))} 秒　打倒 ${med(l.map((r) => r.kills))}　掉心 ${med(l.map((r) => r.log.hurt.length))}　同屏最多 ${Math.max(...l.map((r) => r.log.max))}　${[60, 180, 300, 360, 540].map((s) => { const k = l.map((r) => r.log[`k${s}`]).filter(Boolean); return `${s}秒:${k.length ? med(k) : '-'}`; }).join(' ')}　${names.map((n) => { const k = l.map((r) => r.log.boss[n]).filter((b) => b?.[1]).map((b) => b[1] - b[0]); return `${n} ${k.length ? Math.round(med(k)) : '-'}秒`; }).join(' ')}`); }
  for (const o of Object.keys(LINES)) { const l = all.filter((r) => r.o === o); console.log(`想走${LINES[o].n}：赢 ${l.filter((r) => r.win).length}/${l.length}`); } if (process.env.LOG) for (const r of all.slice(0, 8)) console.log(r.h, r.w, r.win, Math.round(r.t), r.kills, r.log.ev.join(' '), '掉心', r.log.hurt.join(',')); console.log(`用时 ${((Date.now() - T) / 1000).toFixed(1)} 秒`);
}
