// 创作对战调强弱（2026-12-29，约 4 秒，改了数字用 1500 局再量一遍）：每种绝招、每种加点拿去和随便配的队对打，看有没有哪一样强得没道理。node scripts/sim-duel.mjs [局数]
import { makeDuel, FOES } from '../public/js/cls/mk-duel.js'; import { MOVES, EL, POWER } from '../public/js/cls/mk-rule.js';
const N = Number(process.argv[2]) || 500; let s = 7; const R = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; const pick = (l) => l[Math.floor(R() * l.length)];
const any = (o = {}) => { const move = o.move || pick(Object.keys(MOVES)); let left = POWER - MOVES[move][1] - 3; const w = { hp: 1, atk: 1, spd: 1 }; while (left) { const k = pick(['hp', 'atk', 'spd']); if (w[k] < 8) { w[k]++; left--; } } return { el: pick(Object.keys(EL)), move, ...w, ...o }; };
const fight = (a, b, o = {}) => { const d = makeDuel(a, b, { rnd: R, auto: true, wit: 900, ...o }); while (d.win === null && d.t < 200e3) { d.step(50); d.ev.length = 0; } return d; };
const T = []; const rate = (mk, foe = () => [any(), any(), any()], o) => { let w = 0; for (let i = 0; i < N; i++) { const d = fight(mk(), foe(), o); if (d.win === 0) w++; T.push(d.t); } return Math.round((100 * w) / N); };
const three = (o) => () => [any(o), any(), any()]; let bad = 0; const out = (n, v, lo = 36, hi = 64) => { const ok = v >= lo && v <= hi; if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} ${n}：赢 ${v}%`); };
for (const k of Object.keys(MOVES)) out(`一张「${MOVES[k][0]}」`, rate(three({ move: k }))); for (const k of Object.keys(MOVES)) out(`三张都是「${MOVES[k][0]}」`, rate(() => [any({ move: k }), any({ move: k }), any({ move: k })]), 22, 78);
for (const [n, o] of [['全加血', { hp: 8, atk: 3, spd: 1 }], ['全加力气', { hp: 3, atk: 8, spd: 1 }], ['全加速度', { hp: 3, atk: 1, spd: 8 }], ['平均', { hp: 4, atk: 4, spd: 4 }]]) out(`三张${n}`, rate(() => ['heavy', 'burn', 'freeze'].map((move) => any({ move, ...o }))), 22, 78);
for (const [f, lo, hi] of [[0, 90, 100], [1, 35, 70], [2, 6, 35]]) out(`随便配的队打${FOES[f].name}`, rate(() => [any(), any(), any()], () => FOES[f].team, { wit: 900 }), lo, hi);
T.sort((a, b) => a - b); const mid = T[T.length >> 1] / 1000; console.log(`一局 ${mid.toFixed(0)} 秒（最快的一成 ${(T[Math.floor(T.length * 0.1)] / 1000).toFixed(0)}，最慢的一成 ${(T[Math.floor(T.length * 0.9)] / 1000).toFixed(0)}）`); if (mid < 20 || mid > 60) bad++;
console.log(bad ? `✗ ${bad} 样要调` : '强弱差不多'); process.exit(bad ? 1 : 0);
