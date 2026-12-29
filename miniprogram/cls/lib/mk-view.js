// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 创作对战的画面（2026-12-29）：上面三个对手，下面三个自己人；自己打，绝招条满了点它才放。规则在 mk-duel.js，外壳是小游戏的 play/kit.js
//   opt：{ a 我的三张, b 对面三张, wit 对面多久才想起来放绝招, an / bn 两队叫什么 }
import { makeDuel } from './mk-duel.js';
import { MOVES } from './mk-rule.js';
import { poseB, drawSkinned } from '../../web/art.js';
import { madeLayout } from '../../web/made.js';
import { ownArt } from '../../web/redraw.js';
const { min, max, sin, PI } = Math; const FX = (n) => `/sprites/battle/${n}.webp`; const ELS = { fire: 'fire', ice: 'ice', poison: 'poison', thunder: 'electric', light: 'light', earth: 'earth' };
const pic = (k) => ownArt(`/sprites/plants/${k}.webp`); const shotOf = (u) => FX(`fx_el_${ELS[u.w.el]}_shot`); const hitOf = (u) => FX(`fx_el_${ELS[u.w.el]}_hit`);
export const DEF = { key: 'duel', name: '创作对战', levels: 1, per: 1, cat: 'chess', tune: 'bomb' };
export const need = (lv, opt) => [FX('bg3_meadow'), ...[...opt.a, ...opt.b].flatMap((w) => [pic(w.plant), poseB(pic(w.plant)), FX(`fx_el_${ELS[w.el]}_shot`), ...(w.look ? [...madeLayout(w.look).back, ...madeLayout(w.look).front].map((l) => l.url) : [])]).filter(Boolean)];
export function make(K, lv, opt) {
  const D = makeDuel(opt.a, opt.b, { wit: opt.wit ?? 1200 }); const shots = []; const said = new Map(); const S = new Map(); let ended = 0; let first = true; const all = () => [...D.U[0], ...D.U[1]]; const st = (u) => S.get(u) || S.set(u, { hit: 0, act: 0, big: 0, gone: 0 }).get(u);
  all().forEach((u, i) => { if (u.w.lines[0]) said.set(u, { t: u.w.lines[0], at: 250 + i * 260, T: 1900 }); });
  const X = (u) => 74 + u.i * 126; const Y = (u) => { const h = K.y1 - K.y0; return u.side ? K.y0 + h * 0.33 : K.y0 + h * 0.83 - 26; };
  const say = (u, t) => { if (t) said.set(u, { t, at: D.t, T: 1500 }); };
  function events() {
    for (const e of D.ev.splice(0)) {
      if (e.ev === 'shot') { shots.push({ ...e, at: D.t + e.wait, T: 260 }); if (!e.wait) st(e.from).act = 260; if (e.kind === 'shot') K.sfx.shoot?.(); }
      else if (e.ev === 'hit') { const x = X(e.to); const y = Y(e.to) - 46; st(e.to).hit = 160; const big = e.kind !== 'shot' && e.kind !== 'burn' && e.kind !== 'split'; if (e.kind !== 'burn') K.fx({ i: big ? FX('fx_impact_crit') : hitOf(e.from), x, y, s: big ? 104 : 62, T: big ? 360 : 240 }); K.num(e.d, x + (Math.random() - 0.5) * 34, y - 24, e.kind === 'burn' ? '#ffb27a' : e.big || big ? '#ffd23f' : '#fff', big ? 25 : e.kind === 'burn' ? 14 : 17); if (big) { K.shake(5); K.sfx.boom?.(); } }
      else if (e.ev === 'ult') { const u = e.from; st(u).big = 700; st(u).act = 520; say(u, u.w.lines[1]); K.fx({ i: FX(['heal', 'shield', 'taunt'].includes(u.w.move) ? 'fx_regen' : 'fx_rage'), x: X(u), y: Y(u) - 44, s: 130, T: 520 }); K.num(MOVES[u.w.move][0], X(u), Y(u) - 108, '#ffe27a', 21); K.sfx.levelup?.(); if (!u.side) first = false; }
      else if (e.ev === 'heal' && e.d > 0) { K.fx({ i: FX('fx_regen'), x: X(e.to), y: Y(e.to) - 40, s: 86, T: 560 }); K.num(`+${e.d}`, X(e.to), Y(e.to) - 76, '#b6f27a', 19); }
      else if (e.ev === 'die') { K.fx({ i: FX('fx_ko'), x: X(e.to), y: Y(e.to) - 44, s: 110, T: 420 }); K.sfx.pop?.(); said.delete(e.to); }
    }
  }
  const bar = (x, y, w, h, v, c, back = '#4a2a10') => { K.rr(x - w / 2 - 2, y - 2, w + 4, h + 4, h / 2 + 2); K.ctx.fillStyle = back; K.ctx.fill(); if (v > 0.01) { K.rr(x - w / 2, y, max(h, w * min(1, v)), h, h / 2); K.ctx.fillStyle = c; K.ctx.fill(); } };
  // 穿着自己做的皮肤：没有出招图，只会往前一冲
  const dressed = (u, x, y, size, sx, sy) => { const l = madeLayout(u.w.look); const on = (a) => a.map((o) => ({ ...o, img: K.img(o.url) })); const { ctx } = K; ctx.save(); ctx.translate(x, y); ctx.scale(u.side ? sx : -sx, sy); drawSkinned(ctx, K.img(pic(u.w.plant)), { ...l, back: on(l.back), front: on(l.front) }, -size / 2, -size * 0.92, size, size); ctx.restore(); };
  function unit(u) {
    const { ctx } = K; const x = X(u); const y = Y(u); const s = st(u); const dead = u.hp <= 0; if (dead && s.gone >= 1) return; const a = dead ? 1 - s.gone : 1; ctx.globalAlpha = a;
    const act = s.act > 0; const src = pic(u.w.plant); const b = act && !u.w.look && poseB(src); const up = u.side ? 1 : -1; const kick = act ? sin(min(1, s.act / 260) * PI) * 9 * up : 0; const breath = u.stun > 0 ? 0 : sin(D.t / 420 + u.i * 2) * 0.018; const size = 104 * (s.big > 0 ? 1.14 : 1);
    K.shadow(x, y, 34); if (u.w.look) dressed(u, x + (s.hit > 0 ? sin(s.hit / 14) * 4 : 0), y + 10 + kick, size, 1 - breath, 1 + breath); else K.pic(b && K.ok(b) ? b : src, x + (s.hit > 0 ? sin(s.hit / 14) * 4 : 0), y + 10 + kick, size, { foot: 0.92, flip: !u.side, sx: 1 - breath, sy: 1 + breath });
    if (u.stun > 0) K.pic(FX('fx_ice_block'), x, y - 40, 96, { a: 0.78 }); if (u.shield > 0) K.pic(FX('fx_shield_bubble'), x, y - 42, 116, { a: 0.6 }); if (u.taunt > 0) K.tx('看我', x, y - 104, 16, '#ffe27a', 'center', { line: '#5a2408' }); if (u.burn.length) K.pic(FX('fx_fire'), x + 20, y - 18, 34, { a: 0.9 });
    const hy = u.side ? y - 122 : y + 17; bar(x, hy, 92, 11, u.hp / u.max, u.side ? '#e2553a' : '#6fbf3a'); K.tx(u.w.name, x, u.side ? hy - 13 : hy + 25, 14, '#fff', 'center', { line: 'rgba(50,24,6,.9)', lw: 4, b: true });
    if (!u.side && !dead) { // 绝招：满了变黄、一跳一跳，点人或者点它都行
      const by = hy + 38; const full = u.en >= 100 && u.stun <= 0; const w = 108; const z = full ? 1 + sin(D.t / 110) * 0.04 : 1; ctx.save(); ctx.translate(x, by + 17); ctx.scale(z, z); K.rr(-w / 2, -17, w, 34, 17); ctx.fillStyle = full ? '#ffc935' : '#5a3a20'; ctx.fill(); if (!full) { K.rr(-w / 2, -17, max(34, (w * u.en) / 100), 34, 17); ctx.fillStyle = '#8a6a3c'; ctx.fill(); } K.rr(-w / 2, -17, w, 34, 17); ctx.lineWidth = 2.5; ctx.strokeStyle = full ? '#fff6d6' : '#2e1a0a'; ctx.stroke(); K.tx(MOVES[u.w.move][0], 0, 1, 16, full ? '#4a2300' : '#ffeccb'); ctx.restore();
    } ctx.globalAlpha = 1;
  }
  const bubble = (u, o) => { if (D.t < o.at || D.t > o.at + o.T || u.hp <= 0) return; const l = K.wrap(o.t, 104, 14); const w = Math.max(...l.map((t) => K.wide(t, 14, true))) + 20; const h = l.length * 19 + 11; const x = max(w / 2 + 6, min(K.W - w / 2 - 6, X(u))); const y = Y(u) + (u.side ? 18 : -118 - h + 14); K.paper(x - w / 2, y, w, h, 12); l.forEach((t, i) => K.tx(t, x, y + 15 + i * 19, 14, '#4a2c10', 'center', { b: true })); };
  return {
    title: '创作对战', dbg: { D, X, Y },
    step(dt) { D.step(dt); events(); for (const s of S.values()) for (const k of ['hit', 'act', 'big']) s[k] = max(0, s[k] - dt); for (const u of all()) if (u.hp <= 0) st(u).gone = min(1, st(u).gone + dt / 420); if (D.win !== null && !ended) ended = D.t || 1; if (ended) { ended += dt; if (ended - D.t > 900 && !K.busy) K.end({ win: D.win === 0, score: 0, title: D.win === 0 ? '你赢了！' : '差一点点', text: D.win === 0 ? `${opt.bn}被你打败了` : '换一换队伍，或者改改点数再来' }); } },
    draw() {
      const { ctx } = K; K.cover(FX('bg3_meadow'), 0, 0, K.W, K.H); ctx.fillStyle = 'rgba(24,40,10,.16)'; ctx.fillRect(0, 0, K.W, K.H); K.pill(10, K.y0 + 6, K.wide(opt.bn, 15, true) + 26, 28); K.tx(opt.bn, 23, K.y0 + 21, 15, '#ffe9a8', 'left', { b: true });
      D.U[1].forEach(unit); D.U[0].forEach(unit);
      for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; const u = (D.t - s.at) / s.T; if (u >= 1) { shots.splice(i, 1); continue; } if (u < 0) continue; const x0 = X(s.from); const y0 = Y(s.from) - 50; const x1 = X(s.to); const y1 = Y(s.to) - 46; const big = s.kind === 'heavy' || s.kind === 'suck' || s.kind === 'freeze' || s.kind === 'burn1'; if (s.kind === 'rain') { K.pic(FX('fx_boulder'), x1, y1 - 170 * (1 - u), 74, { rot: u * 3 }); continue; } K.pic(shotOf(s.from), x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, big ? 82 : 42, { rot: Math.atan2(y1 - y0, x1 - x0) }); }
      for (const [u, o] of said) bubble(u, o); const go = D.U[0].find((u) => u.en >= 100 && u.hp > 0); if (first && go) { K.pill(K.W / 2 - 104, K.y1 - 22, 208, 30, 'rgba(255,250,236,.96)'); K.tx('亮了就点它，放绝招', K.W / 2, K.y1 - 6, 16, '#7a4416'); }
    },
    down(x, y) { const u = D.U[0].find((v) => v.hp > 0 && Math.abs(x - X(v)) < 60 && y > Y(v) - 110 && y < Y(v) + 100); if (u) { if (D.ult(u)) events(); else K.sfx.tap(); } },
    keys: {}, press() {},
  };
}
