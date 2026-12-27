// 万象进化：假人试难度（12-27 第二版）。node scripts/sim-evo.mjs [看什么] [每样几局]，每样分给几个进程一起跑，都在半分钟以内
//   lv     每档难度：带着打到这一档该有的属性、什么都没练，各赢几成（默认 1～10 档，LV=1,4 只看这几档）
//   line   九条线 × 两种变异，难度 1，看强弱差不差得多
//   hand   三种手 × 早锁晚锁，难度 1：好手、一般、低年级（easy）
//   dun    六个副本各赢几成、打多久
//   目标：该有的属性下，一般的手每档赢六成上下；九条线赢的机会差不超过两成多
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { makeRun, PLAN, LINES, LINE_KEYS, DUN_KEYS } from '../public/js/evo/core.js'; import { steer, wantDash, choose } from './mini-test/evo-bot.mjs';
const HAND = { 好手: [0.2, 0.02, false], 一般: [0.4, 0.12, false], 低年级: [0.6, 0.25, true] };
// 打到第 lv 档时大概有什么：第 1 档什么都没有，第 10 档接近练满
export const gearAt = (lv) => { const u = (lv - 1) / 9; if (!u) return {}; const m = Math.round(5 * (lv - 1) + 20 * u + 34 * Math.min(1, u * 1.2)); return { str: m, agi: m, int: m, crit: 0.2 * u, critD: 0.6 * u, pier: 0.35 * u, boss: 0.25 * u, chase: 0.1 * u, area: 0.2 * u, last: 0.2 * u, def: 0.2 * u, dodge: 0.06 * u, leech: 0.0016 * u, spd: 0.07 * u, dash: 1 * u, grow: Math.round(2.4 * u), start: Math.round(30 * u), luck: 0.05 * u, shield: lv >= 4 ? 1 : 0, reroll: lv >= 3 ? 1 : 0, revive: lv >= 8 ? 1 : 0, num: lv >= 9 ? 1 : 0, go: lv >= 6 ? 1 : 0 }; };
export function play({ seed, hand = '一般', early = true, only = '', mu = 0, lv = 1, stats = {}, dun = '' }) {
  const [react, lazy, easy] = HAND[hand]; const lines = only ? [only] : ['pea', 'nut', 'fire']; const g = makeRun({ seed, easy, vw: 400, vh: 780, lv, stats, lines, gates: !!dun }); let r0 = seed * 77 + 3; const rnd = () => ((r0 = (r0 * 16807) % 2147483647) / 2147483647); let wait = 0; let j = [0, 0]; const log = { hurt: 0, max: 0, boss: {}, at: {}, stop: 0, form: {} };
  while (!g.over && g.t < 760) {
    if (g.offer) { log.stop++; choose(g, { early, only, mu, rnd }); continue; } if (g.mode === 'gate') { g.enter(dun); continue; } if ((wait -= 0.05) <= 0) { wait = react; if (rnd() < lazy) wait = 1; else { j = steer(g); if (wantDash(g)) g.dash(...j); } if (g.ult >= g.need && g.mobs.length > 12) g.useUlt(); }
    g.step(50, ...j); log.max = Math.max(log.max, g.mobs.length); for (const e of g.ev) { if (e.ev === 'ouch') log.hurt++; if (e.ev === 'boss') log.boss[e.m.D.boss] = [g.t + (g.dun?.t || 0)]; if (e.ev === 'bigdie' && e.m.D.boss) log.boss[e.m.D.boss][1] = g.t + (g.dun?.t || 0); if (e.ev === 'evolve') log.form[e.hero.q] ??= Math.round(g.t); } for (const [s] of PLAN) if (!log.at[s] && g.t >= s) log.at[s] = g.kills; g.ev.length = 0;
  }
  return { win: dun ? !!g.dun?.win : g.over === 'win', main: g.won, t: g.t, kills: g.kills, log };
}
if (!isMainThread) parentPort.postMessage(workerData.jobs.map((q) => ({ ...q, stats: 0, ...play(q) })));
else if (process.argv[1].endsWith('sim-evo.mjs')) {
  const what = process.argv[2] || 'lv'; const N = Number(process.argv[3]) || (what === 'line' ? 30 : 40); const T = Date.now(); const jobs = []; const add = (tag, o) => { for (let i = 0; i < N; i++) jobs.push({ tag, seed: i * 31 + 7, only: o.only ?? '', mu: i & 1, early: i % 3 > 0, ...o }); };
  if (what === 'lv') for (const lv of (process.env.LV || '1,2,3,4,5,6,7,8,9,10').split(',').map(Number)) { add(`难度 ${lv} 该有的`, { lv, stats: gearAt(lv) }); if (lv > 1) add(`难度 ${lv} 没练过`, { lv }); } else if (what === 'line') for (const l of LINE_KEYS) for (const mu of [0, 1]) add(`${LINES[l].n} ${LINES[l].mut[mu][3]}`, { only: l, mu }); else if (what === 'hand') for (const hand of Object.keys(HAND)) for (const early of [true, false]) add(`${hand} ${early ? '早锁' : '晚锁'}`, { hand, early }); else for (const dun of DUN_KEYS) add(`副本 ${dun}`, { dun, stats: gearAt(3), lv: 1 });
  const W = 6; const all = (await Promise.all(Array.from({ length: W }, (_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { jobs: jobs.filter((_, k) => k % W === i) } }); w.on('message', ok); w.on('error', no); })))).flat(); const med = (l) => (l.length ? l.sort((a, b) => a - b)[Math.floor(l.length / 2)] : 0);
  for (const tag of new Set(jobs.map((j) => j.tag))) { let l = all.filter((r) => r.tag === tag); const n0 = l.length; if (what === 'dun') l = l.filter((r) => r.main); const boss = (k) => { const q = l.map((r) => r.log.boss[k]).filter((b) => b?.[1]).map((b) => b[1] - b[0]); return q.length ? Math.round(med(q)) : '-'; }; const f = (q) => med(l.map((r) => r.log.form[q]).filter(Boolean)); console.log(`${tag}：赢 ${Math.round((100 * l.filter((r) => r.win).length) / l.length)}%（${l.length}${n0 > l.length ? `/${n0}` : ''} 局）　撑到 ${Math.round(med(l.map((r) => r.t)))} 秒　打倒 ${med(l.map((r) => r.kills))}　挨打 ${med(l.map((r) => r.log.hurt))}　停下来选 ${med(l.map((r) => r.log.stop))}　觉醒 ${f(3)} 变异 ${f(4)} 终极 ${f(5)} 秒　大王 ${boss(1)}/${boss(2)}${what === 'dun' ? `/副本 ${boss(3)}` : ''} 秒　倒下最多在 ${(() => { const q = l.filter((r) => !r.win).map((r) => Math.floor(r.t / 60)); return q.length ? `${med(q)} 分` : '-'; })()}`); }
  console.log(`用时 ${((Date.now() - T) / 1000).toFixed(1)} 秒`);
}
