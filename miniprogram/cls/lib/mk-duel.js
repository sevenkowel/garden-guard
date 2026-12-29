// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 创作对战的规则（2026-12-29）：两边各三张卡，自己打；绝招攒满了点它才放。只算数，画面在 mk-view.js，假人对打 scripts/sim-duel.mjs
//   D.ev 是这一下发生的事，画面拿去放特效：hit / ult / heal / shield / die / say
import { MOVES, BEAT } from './mk-rule.js';
export const HP = (w) => 430 + 100 * w.hp; export const ATK = (w) => 24 + 4 * w.atk; export const GAP = (w) => 1760 - 134 * w.spd; // 血、一下多疼、几毫秒打一下
const FLY = 260; const LONG = 60e3; // 子弹飞多久；打到 60 秒还没分出来，越打越疼
export const beats = (a, b) => (BEAT[a] === b ? 1.25 : BEAT[b] === a ? 0.8 : 1);

// a、b：两边的卡（配方）；auto：我这边也自动放绝招（自测用）；wit：对面攒满以后多久才想起来放（毫秒）
export function makeDuel(a, b, { rnd = Math.random, auto = false, wit = 1200 } = {}) {
  const mk = (w, side, i) => ({ w, side, i, max: HP(w), hp: HP(w), cd: 500 + rnd() * 700, en: 0, stun: 0, rage: 0, taunt: 0, shield: 0, burn: [], lag: 0, n: 0 });
  const U = [a.slice(0, 3).map((w, i) => mk(w, 0, i)), b.slice(0, 3).map((w, i) => mk(w, 1, i))]; const later = []; const D = { U, ev: [], t: 0, win: null };
  const live = (s) => U[s].filter((u) => u.hp > 0); const heat = () => (D.t > LONG ? 1 + (D.t - LONG) / 12e3 : 1);
  const aim = (u) => { const l = live(1 - u.side); return l.find((x) => x.taunt > 0) || l.find((x) => x.i === u.i) || l.sort((x, y) => Math.abs(x.i - u.i) - Math.abs(y.i - u.i))[0]; };
  const hurt = (u, to, dmg, kind) => {
    if (to.hp <= 0) return 0; let d = dmg * heat() * (to.taunt > 0 ? 0.5 : 1); if (kind !== 'burn') d *= beats(u.w.el, to.w.el) * (0.92 + rnd() * 0.16); d = Math.max(1, Math.round(d)); const s = Math.min(to.shield, d); to.shield -= s; to.hp = Math.max(0, to.hp - (d - s)); if (kind !== 'burn') to.en = Math.min(100, to.en + 4);
    D.ev.push({ ev: 'hit', from: u, to, d, kind, big: beats(u.w.el, to.w.el) > 1 }); if (to.hp <= 0) { to.en = 0; to.burn = []; D.ev.push({ ev: 'die', to }); } return d - s;
  };
  const shoot = (u, to, k, kind, wait = 0, then = null) => { D.ev.push({ ev: 'shot', from: u, to, kind, wait }); later.push({ at: D.t + FLY + wait, go: () => { const l = to.hp > 0 ? to : aim(u); if (l) { const d = hurt(u, l, ATK(u.w) * k, kind); then?.(l, d); } } }); };
  const cure = (u, n) => { if (u.hp <= 0) return; const v = Math.min(u.max - u.hp, Math.round(n)); u.hp += v; D.ev.push({ ev: 'heal', to: u, d: v }); };
  // 放绝招；攒满了、没被定住才放得出来
  D.ult = (u) => {
    if (D.win !== null || u.hp <= 0 || u.en < 100 || u.stun > 0) return false; u.en = 0; u.n++; u.lag = 0; const foe = aim(u); D.ev.push({ ev: 'ult', from: u, move: u.w.move }); if (!foe) return true;
    ({ heavy: () => shoot(u, foe, 5.6, 'heavy'), split: () => { for (let i = 0; i < 6; i++) { const l = live(1 - u.side); shoot(u, l[Math.floor(rnd() * l.length)], 1.15, 'split', i * 110); } }, rain: () => live(1 - u.side).forEach((x, i) => shoot(u, x, 2.5, 'rain', i * 90)),
      burn: () => shoot(u, foe, 1.4, 'burn1', 0, (x) => { x.burn.push({ from: u, n: 8, at: D.t + 500, d: ATK(u.w) * 0.55 }); }), freeze: () => shoot(u, foe, 2.2, 'freeze', 0, (x) => { x.stun = Math.max(x.stun, 3000); }), suck: () => shoot(u, foe, 4, 'suck', 0, (_, d) => cure(u, d * 0.8)),
      heal: () => live(u.side).forEach((x) => cure(x, 50 + ATK(u.w) * 1.4)), shield: () => live(u.side).forEach((x) => { x.shield = Math.max(x.shield, 75 + ATK(u.w) * 1.3); D.ev.push({ ev: 'shield', to: x }); }), rage: () => { u.rage = 7000; u.cd = 0; cure(u, 60); }, taunt: () => { u.taunt = 6000; u.shield = Math.max(u.shield, 78); } })[u.w.move]();
    return true;
  };
  D.step = (dt) => {
    if (D.win !== null) return; D.t += dt; for (let i = 0; i < later.length; i++) if (later[i].at <= D.t) { const [x] = later.splice(i--, 1); x.go(); }
    for (const u of [...U[0], ...U[1]]) {
      if (u.hp <= 0) continue; for (const b of u.burn) if (D.t >= b.at && b.n > 0) { b.n--; b.at += 500; hurt(b.from, u, b.d, 'burn'); if (u.hp <= 0) break; } if (u.hp <= 0) continue; u.burn = u.burn.filter((b) => b.n > 0);
      for (const k of ['rage', 'taunt']) u[k] = Math.max(0, u[k] - dt); if (u.stun > 0) { u.stun -= dt; continue; } u.en = Math.min(100, u.en + dt * 0.0035); u.cd -= dt * (u.rage > 0 ? 2 : 1);
      if (u.cd <= 0) { u.cd += GAP(u.w); const to = aim(u); if (to) { shoot(u, to, 1, 'shot'); u.en = Math.min(100, u.en + 11); } }
      if (u.en >= 100 && (u.side || auto)) { u.lag += dt; if (u.lag > wit) D.ult(u); }
    }
    const [x, y] = [live(0).length, live(1).length]; if (!x || !y) D.win = x ? 0 : 1;
  };
  return D;
}

// 练习用的对手：三档，点数不一样多（孩子的卡是 14 点）
const T = (name, plant, el, hp, atk, spd, move, a, b) => ({ name, plant, el, hp, atk, spd, move, lines: [a, b] });
export const FOES = [
  { name: '新手队', tip: '先练练手', wit: 2600, team: [T('小豆丁', 'pea', 'earth', 3, 2, 2, 'heavy', '你好呀', '看我的'), T('慢慢花', 'sunflower', 'light', 3, 2, 1, 'heal', '晒晒太阳', '大家加油'), T('小坚果', 'nut', 'earth', 4, 1, 2, 'taunt', '我不怕疼', '来打我呀')] },
  { name: '花园队', tip: '和你的卡一样强', wit: 1500, team: [T('铁皮豆', 'iron_pea', 'fire', 4, 4, 3, 'burn', '热身好了', '点着喽'), T('大盾果', 'tall_nut', 'earth', 6, 3, 3, 'shield', '站我后面', '举盾'), T('闪电星', 'super_star', 'thunder', 3, 4, 4, 'split', '跟得上吗', '接好了')] },
  { name: '冠军队', tip: '每张多 1 点', wit: 700, team: [T('银河豆', 'galaxy_pea', 'ice', 5, 4, 3, 'rain', '抬头看', '下大雨啦'), T('黄金果', 'golden_nut', 'light', 6, 4, 3, 'taunt', '金光闪闪', '都看我'), T('太阳王', 'sun_king', 'fire', 4, 4, 4, 'suck', '轮到我了', '归我了')] },
];
export const moveName = (k) => MOVES[k]?.[0] || '';
