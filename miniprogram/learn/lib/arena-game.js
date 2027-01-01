// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { self, document } from '../../dom/globals.js';
// 对战：小游戏限定植物的打法（12-26，方案见 docs/design/2026-12-26-小游戏限定植物方案.md）
// 每株的本事都是它那个小游戏里的东西：坦克的砖墙、滚滚雪球的雪球、钩钩挖宝的钩子……图也直接用小游戏里的（/sprites/play/）
// 写法和 arena-moves.js 的 MV 一样：(p, st, 射程里的怪, 目标, 植物位置, 冻结)。要自己走路、自己画的用 gp({ act(m, ms), paint(m) })，act 里做完了写 m.done = true
import { sfx } from '../../web/sound.js';
import { sprite, fxLive } from '../../web/battle.js';
import { poseB } from '../../web/art.js';

const TAU = Math.PI * 2;
const PLAY = (n) => `/sprites/play/${n}.webp`;
// 每株用到的图：卡组里带了就先下好
const NEED = {
  gp_tank: [PLAY('brick')], gp_run: ['fx_sassault_shot', 'fx_mini_rocket'], gp_snow: [PLAY('snow_ball')], gp_bomb: [PLAY('bomb_item'), PLAY('bomb_fire')], gp_bubble: [PLAY('bubble_set')],
  gp_gold: [PLAY('gold_hook')], gp_brick2: [PLAY('plane_ball')], gp_slice: ['fx_slash', PLAY('fruit_juice')], gp_snake: [PLAY('snake_set')], gp_road: ['fx_warn_ring'], gp_box: [PLAY('box_tile')],
  gp_link: ['fx_duo_mint_leaf', PLAY('link_tile')], gp_match: [PLAY('match_set')], gp_sudoku: [PLAY('link_tile')], gp_xq: [PLAY('xq_red')], gp_go: [PLAY('go_black')], gp_jungle: ['fx_slash', 'fx_slash_crit'],
  gp_moto: ['fx_dust', PLAY('hill_wheel')], gp_race: ['fx_fire', 'fx_el_fire_shot'], gp_hill: [PLAY('hill_wheel'), 'fx_dirt_mound'], gp_duo: ['fx_el_fire_shot', 'fx_el_ice_shot', 'fx_explosion', 'fx_frost'], gp_dig: ['fx_dirt_mound', 'fx_boulder'], gp_pipe: ['cskin_water_boom'], gp_high: [PLAY('high_room'), 'fx_dust'],
  gp_tank2: ['skill_cannon_ball', 'fx_sk_earthwall'], gp_run2: ['fx_sk_seed', 'fx_sk_seed_boom', 'fx_star_shot'], gp_snow2: ['fx_wash', 'fx_snowball_shot', 'fx_blizzard'], gp_bomb2: ['fx_sk_seed', 'fx_sk_seed_boom', 'fx_dirt_mound'],
  gp_pac2: ['fx_pitcher_bite', 'fx_boulder'], gp_mush2: ['fx_shockwave'], gp_plane2: ['fx_cherry_shot', 'fx_duo_seed'], gp_bubble2: [PLAY('bubble_set'), 'fx_hero_bubble'], gp_match2: ['fx_firework'], gp_all: ['fx_duo_mint_leaf', 'fx_sun_beam'],
};

const SAME = 0.7; // 转盘球手（荷叶接球手）的球连着弹同一只，每下只剩几成
export function initGame(BF, T) {
  const { ctx, zombies, slots, posAt, zPos, lenOf, hurt, stun, chill, booms, zones, scorches, fx, glows, modOf, seen, hiddenFoe } = { ...pick(BF), chill: T.chill };
  const { mv, mvs, mvFly, mvArc, mvRing, mvSky, mvSplash, mvHit, foesNear, EL_ON } = T;
  const U = () => BF.unit; const cl = (v, a, b) => Math.max(a, Math.min(b, v)); const rnd = (a) => (Math.random() - 0.5) * a;
  for (const k of BF.deck || []) for (const n of NEED[k] || []) sprite(n);

  // ---- 画 ----
  const pic = (im, x, y, s, o = {}) => { if (!im) return; const h = s * (im.height / im.width); ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(o.fx, 1); if (o.sy) ctx.scale(1, o.sy); ctx.globalAlpha = o.a ?? 1; ctx.drawImage(im, -s / 2, o.foot ? -h : -h / 2, s, h); ctx.restore(); };
  const cells = {}; // 小游戏的图是一排几格的：抠一格出来存着
  const cell = (n, cols, rows, i) => { const id = `${n}:${i}`; if (cells[id]) return cells[id]; const im = sprite(PLAY(n)); if (!im) return null; const w = Math.floor(im.width / cols); const h = Math.floor(im.height / rows); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, (i % cols) * w, Math.floor(i / cols) * h, w, h, 0, 0, w, h); return (cells[id] = c); };
  // 棋子、数字牌上写一个字
  const word = (im, x, y, s, t, col) => { if (!im) return; pic(im, x, y, s); ctx.save(); ctx.font = `900 ${Math.round(s * 0.52)}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(t, x, y + s * 0.03); ctx.restore(); };
  const self = (p) => { const q = BF.actPic(p, 0); if (q?.now) return q; const u = BF.sprOf(p.key); return { im: (u && ((poseB(u) && sprite(poseB(u))) || sprite(u))) || BF.plantImg(p.key), r: 1 }; };
  const me = (p, x, y, k = 1, o = {}) => { const q = self(p); const s = U() * 0.17 * k; pic(q.im, x, y + s * (q.r - 1) * 0.15, s * q.r, { foot: true, ...o }); };
  const shade = (x, y, r) => { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#2b1a0c'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, TAU); ctx.fill(); ctx.restore(); };
  const boom = (kind, x, y, r, dur = 420) => booms.push({ kind, x, y: y - U() * 0.03, r: U() * r, t: 0, dur });
  const juice = (x, y, i) => gp({ x, y, t0: 0, act: (m) => { if (m.t > 420) m.done = true; }, paint: (m) => pic(cell('fruit_juice', 4, 1, i), m.x, m.y - U() * 0.05, U() * 0.09 * (0.6 + 0.6 * Math.min(1, m.t / 120)), { a: 1 - m.t / 420 }) });

  // ---- 路和怪 ----
  const gp = (o) => mv({ type: 'gp', x: 0, y: 0, ...o });
  const mineOf = (p, tag) => mvs.filter((m) => m.p === p && m.tag === tag && !m.done);
  const on = (z) => !z.dead && z.dist > 0 && seen(z) && !hiddenFoe(z);
  const road = (pi, d, r, skip) => zombies.filter((z) => on(z) && (z.pi || 0) === pi && Math.abs(z.dist - d) <= r && !skip?.has(z));
  const push = (z, a) => { if (!z.dead && !z.boss) z.dist = Math.max(1, z.dist - U() * a); };
  const spawnXY = (m, d) => { [m.x, m.y] = posAt(Math.max(0, d), m.pi); };
  const nearD = (x, y, pi, max) => { let b = 0; let bd = 1e9; for (let d = 0; d <= max; d += U() * 0.03) { const [a, c] = posAt(d, pi); const e = Math.hypot(a - x, c - y); if (e < bd) { bd = e; b = d; } } return b; };
  const say = (z, t, c) => { const [x, y] = zPos(z); fx.text(x, y - U() * 0.14, t, c, 0.55); };
  const splash = (m, x, y, r, dmg) => mvSplash(m, x, y, U() * r, dmg);
  const wide = (p) => modOf(p.key).splash || 1;

  const MV = {
    // ======== 第 1 株 ========
    gp_tank: (p, st, R, z, px, py, frz) => { // 板栗工兵：路上砌一堵砖墙，走路的小怪过不去；大 Boss 一脚踢倒。墙在的时候扔砖头
      const w = mineOf(p, 'wall')[0];
      if (!z.fly && !w && BF.clock > (p.wallCd || 0)) {
        const pi = z.pi || 0; const d = Math.min(lenOf(z) * 0.94, z.dist + U() * 0.07);
        const m = gp({ p, el: 'earth', tag: 'wall', pi, d, dmg: st.dmg * 1.5, dur: 2600 * (modOf(p.key).wallHp || 1), sway: 0,
          act: (q) => {
            for (const o of zombies) { if (!on(o) || o.fly || (o.pi || 0) !== q.pi || o.dist < q.d - U() * 0.045 || o.dist > q.d + U() * 0.02) continue; if (o.boss) { q.t = Math.max(q.t, q.dur); break; } o.dist = q.d - U() * 0.045; q.sway = q.t; }
            if (q.t >= q.dur) { q.done = true; p.wallCd = BF.clock + 1800; splash(q, q.x, q.y, 0.12, q.dmg); fx.burst(q.x, q.y - U() * 0.04, '#d2603a', 14, 0.45); fx.shake(2, 120); sfx.pop?.(); }
          },
          paint: (q) => { const im = sprite(PLAY('brick')); if (!im) return; const g = Math.min(1, q.t / 160); const W = U() * 0.17; const H = U() * 0.105 * g; const sh = q.t - q.sway < 160 ? Math.sin(q.t / 16) * U() * 0.003 : 0; shade(q.x, q.y + U() * 0.012, W * 0.6); ctx.save(); ctx.translate(q.x + sh, q.y + U() * 0.015); ctx.drawImage(im, 0, 0, im.width, im.height * 0.75, -W / 2, -H, W, H); ctx.strokeStyle = '#5b2413'; ctx.lineWidth = Math.max(2, U() * 0.008); ctx.strokeRect(-W / 2, -H, W, H); ctx.restore(); } });
        spawnXY(m, d); fx.burst(m.x, m.y, '#bf8a5a', 8, 0.3); sfx.tap?.(); return;
      }
      const [tx, ty] = zPos(z); mvArc(p, 'earth', px, py - U() * 0.06, tx, ty, { im: () => cell('brick_set', 4, 2, 1), sz: 0.07, dur: 460, hgt: 0.16, spin: 0.014, dmg: st.dmg, frz, lz: z, onLand: (m) => { splash(m, m.tx, m.ty, 0.06, m.dmg); fx.burst(m.tx, m.ty, '#d2603a', 6, 0.3); } });
    },
    gp_run: (p, st, R, z, px, py, frz) => { // 辣椒突击手：连发，每打 3 梭换一种子弹（突击、散弹、火箭）
      const k = Math.floor((p.atkN - 1) / 3) % 3; const n = (k === 1 ? 5 : k === 2 ? 1 : 4) + (k === 2 ? 0 : st.multi || 0); const y = py - U() * 0.06; const [tx, ty] = zPos(z); const a0 = Math.atan2(ty - U() * 0.05 - y, tx - px);
      if (k === 2) mvFly(p, 'fire', px, y, z, { v: 0.0013, turn: 0.006, img: 'fx_mini_rocket', sz: 0.12, rot: true, trail: true, dmg: st.dmg * 0.7, frz, onHit: (m, o) => { if (m.bang) return; m.bang = true; const [ox, oy] = zPos(o); splash(m, ox, oy, 0.09, m.dmg * 0.8); boom('fx_explosion', ox, oy, 0.09, 380); } });
      else for (let i = 0; i < n; i++) mvFly(p, 'fire', px, y, R[(k ? 0 : i) % R.length], k ? { an: a0 + (i - (n - 1) / 2) * 0.13, v: 0.0019, life: 420, img: 'fx_el_fire_shot', sz: 0.05, rot: true, dmg: (st.dmg * 1.5) / n, frz: frz && !i } : { delay: i * 65, v: 0.0022, turn: 0.003, img: 'fx_sassault_shot', alt: 'fx_el_fire_shot', sz: 0.06, rot: true, dmg: st.dmg / n, frz: frz && !i });
    },
    gp_snow: (p, st, R, z) => { // 棉花雪人：雪球从怪跟前往路头滚，越滚越大，小怪被一路推回去
      const kn = modOf(p.key).knock || 1; const pi = z.pi || 0; const d0 = Math.min(lenOf(z), z.dist + U() * 0.1); const len = U() * 0.42 * kn;
      const m = gp({ p, el: 'ice', pi, d: d0, d0, dmg: st.dmg, got: new Map(), onHit: EL_ON.ice,
        act: (q, ms) => {
          q.d -= U() * 0.00055 * ms; const k = cl((d0 - q.d) / len, 0, 1); q.k = k; spawnXY(q, q.d); q.rot = (q.rot || 0) - ms / 90;
          for (const o of road(pi, q.d, U() * 0.05, q.hit)) { q.hit.add(o); mvHit(q, o, q.dmg * (0.7 + k), { area: true }); if (!o.boss) q.got.set(o, o.dist); }
          for (const [o, f] of q.got) if (!o.dead && f - q.d < U() * 0.13 * kn) o.dist = Math.max(1, Math.min(o.dist, q.d));
          if (k >= 1 || q.d <= 1) { q.done = true; fx.burst(q.x, q.y - U() * 0.05, '#ffffff', 14, 0.45); splash(q, q.x, q.y, 0.1, q.dmg * 0.6); }
        },
        paint: (q) => { const s = U() * (0.075 + 0.1 * (q.k || 0)); shade(q.x, q.y + U() * 0.005, s * 0.45); pic(cell('snow_ball', 4, 1, 3), q.x, q.y - s * 0.42, s, { rot: q.rot }); } });
      spawnXY(m, d0); sfx.tap?.();
    },
    gp_bomb: (p, st, R, z) => { // 蒜头爆破手：在怪脚下放一颗，1 秒后炸出十字火
      const k = wide(p); const pi = z.pi || 0; const d = Math.max(1, z.dist + U() * 0.03); const L = U() * 0.2 * k;
      const m = gp({ p, el: 'fire', pi, dmg: st.dmg, L, onHit: EL_ON.fire, under: (q) => q.bang, // 十字火会穿过旁边的植物：画在它们后面
        act: (q) => {
          if (!q.bang && q.t >= 900) { q.bang = true; q.b = q.t; sfx.boom?.(); fx.shake(4, 180); scorches.push({ x: q.x, y: q.y, r: U() * 0.06, t: 0, dur: 1500 }); for (const o of foesNear(q.x, q.y, L * 1.1)) { const [ox, oy] = zPos(o); if (Math.min(Math.abs(ox - q.x), Math.abs(oy - q.y)) < U() * 0.06) mvHit(q, o, q.dmg, { area: true }); } }
          if (q.bang && q.t - q.b > 420) q.done = true;
        },
        paint: (q) => {
          if (!q.bang) { const s = U() * 0.1 * (1 + 0.12 * Math.sin(q.t / (60 - q.t * 0.035))); shade(q.x, q.y + U() * 0.02, U() * 0.04); pic(cell('bomb_item', 4, 1, 0), q.x, q.y - U() * 0.03, s); return; }
          const g = Math.min(1, (q.t - q.b) / 90); const a = 1 - cl((q.t - q.b - 240) / 180, 0, 1); const arm = cell('bomb_fire', 2, 1, 1); const y = q.y - U() * 0.03;
          for (let i = 0; i < 4; i++) { const an = (i * TAU) / 4; pic(arm, q.x + Math.cos(an) * L * 0.55 * g, y + Math.sin(an) * L * 0.55 * g, L * g, { rot: an, a }); }
          pic(cell('bomb_fire', 2, 1, 0), q.x, y, U() * 0.13 * g, { a });
        } });
      spawnXY(m, d); m.pi = pi;
    },
    gp_pac: (p, st, R, z, px, py) => { // 开心果大嘴：冲过去一口咬血最少的；咬完剩一点点血的小怪直接吞掉
      const t = [...R].filter((o) => !o.shield).sort((a, b) => a.hp - b.hp)[0] || z;
      gp({ p, el: 'earth', z: t, x: px, y: py, dmg: st.dmg * 1.6, onHit: EL_ON.earth,
        act: (q) => { if (!q.z.dead || !q.gx) [q.gx, q.gy] = zPos(q.z); const k = q.t < 220 ? q.t / 220 : q.t < 420 ? 1 : 1 - (q.t - 420) / 240; q.x = px + (q.gx - px) * cl(k, 0, 1); q.y = py + (q.gy + U() * 0.01 - py) * cl(k, 0, 1); if (!q.bit && q.t >= 260) { q.bit = true; sfx.chomp?.(); if (!q.z.dead) { mvHit(q, q.z, q.dmg); if (!q.z.dead && !q.z.boss && q.z.hp < q.z.maxHp * 0.15) { say(q.z, '吞掉!', '#c5e1a5'); hurt(q.z, q.z.hp * 4 + 1, p, true); } } } if (q.t > 660) q.done = true; },
        paint: (q) => { const c = q.t > 200 && q.t < 440 ? 1 + 0.25 * Math.abs(Math.sin(q.t / 50)) : 1; me(p, q.x, q.y + U() * 0.03, 0.95 * c, { fx: q.gx < px ? 1 : -1 }); } });
    },
    gp_mush: (p, st, R, z) => { // 金针菇跑酷手：沿着路跑一趟，撞到的摔一跤
      const pi = z.pi || 0; const d0 = Math.min(lenOf(z), z.dist + U() * 0.14);
      const m = gp({ p, el: 'light', pi, d: d0, dmg: st.dmg, onHit: EL_ON.light,
        act: (q, ms) => { const x0 = q.x; q.d -= U() * 0.00095 * ms; spawnXY(q, q.d); if (Math.abs(q.x - x0) > 0.05) q.dir = q.x < x0 ? 1 : -1; for (const o of road(pi, q.d, U() * 0.04, q.hit)) { q.hit.add(o); mvHit(q, o, q.dmg, { area: true }); if (!o.fly) { stun(o, 520); o.hopAt = BF.clock; } } if (Math.random() < 0.3) fx.burst(q.x, q.y, '#d7ccc8', 1, 0.15); if (d0 - q.d > U() * 0.55 || q.d <= 1) q.done = true; },
        paint: (q) => { const j = Math.abs(Math.sin(q.t / 70)) * U() * 0.035; shade(q.x, q.y, U() * 0.04); me(p, q.x, q.y + U() * 0.02 - j, 0.85, { fx: q.dir || 1, rot: -0.12 * (q.dir || 1), a: cl(q.t / 90, 0, 1) }); } });
      spawnXY(m, d0);
    },
    gp_plane: (p, st, R, z, px, py, frz) => { // 枫叶飞行员：起飞绕一圈，朝天上的怪连射；没有飞的就打地上的
      const fly = R.filter((o) => o.fly); const l = fly.length ? fly : R; const n = 3 + (st.multi || 0); const s = zPos(l[0])[0] >= px ? 1 : -1;
      gp({ p, el: 'fire', x: px, y: py, n: 0, dmg: (st.dmg * 1.15) / n,
        act: (q) => { const k = cl(q.t / 1100, 0, 1); q.k = k; q.x = px + s * Math.sin(k * TAU) * U() * 0.12; q.y = py - Math.sin(k * Math.PI) * U() * 0.2; while (q.n < n && q.t > 220 + q.n * 170) { const o = l.filter((v) => !v.dead)[q.n % Math.max(1, l.length)] || foesNear(q.x, q.y, U() * 0.7)[0]; if (o) mvFly(p, 'fire', q.x, q.y - U() * 0.05, o, { v: 0.0015, turn: 0.007, img: 'fx_mini_rocket', sz: 0.085, rot: true, dmg: q.dmg, frz: frz && !q.n, onHit: EL_ON.fire }); q.n++; } if (q.t > 1100) q.done = true; },
        paint: (q) => { shade(q.x, py + U() * 0.02, U() * 0.04); me(p, q.x, q.y + U() * 0.02, 0.95, { fx: Math.cos((q.k || 0) * TAU) * s > 0 ? -1 : 1, rot: 0.25 * Math.sin((q.k || 0) * TAU) }); } });
    },
    gp_bubble: (p, st, R, z, px, py, frz) => { // 桂圆泡泡手：同一只身上挂满 3 个泡泡就一起炸
      const c = [0, 2, 3][p.atkN % 3]; const r = 0.1 * wide(p);
      mvFly(p, 'ice', px, py - U() * 0.06, z, { v: 0.0011, turn: 0.006, im: () => cell('bubble_set', 6, 1, c), sz: 0.065, wob: 0.006, dmg: st.dmg * 0.8, frz, onHit: (m, o) => {
        EL_ON.ice(m, o); const t = o.bubM && !o.bubM.done ? o.bubM : (o.bubM = gp({ p, z: o, c: [], act: (q) => { if (!q.z.dead) [q.x, q.y] = zPos(q.z); if (q.z.dead || q.t > 4200) q.done = true; }, paint: (q) => q.c.forEach((v, i) => pic(cell('bubble_set', 6, 1, v), q.x + (i - (q.c.length - 1) / 2) * U() * 0.045, q.y - U() * 0.17 - Math.sin(q.t / 200 + i) * U() * 0.006, U() * 0.045)) }));
        t.c.push(c); t.t = 0; if (t.c.length >= 3) { t.done = true; const [ox, oy] = zPos(o); mvSplash({ ...m, onHit: EL_ON.ice }, ox, oy, U() * r, st.dmg * 1.8); boom('fx_wash', ox, oy, r, 420); fx.burst(ox, oy - U() * 0.05, '#81d4fa', 12, 0.45); fx.shake(2, 100); sfx.pop?.(); }
      } });
    },
    gp_gold: (p, st, R, z, px, py) => { // 姜块矿工：钩住离家最近的那只，往回拖到离自己最近的那段路
      const near = nearD(px, py, z.pi || 0, lenOf(z)); const to = near < z.dist - U() * 0.05 ? Math.max(near, z.dist - U() * 0.28) : z.dist - U() * 0.12;
      gp({ p, el: 'earth', z, x: px, y: py, dmg: st.dmg * 1.4, onHit: EL_ON.earth,
        act: (q, ms) => { if (!q.z.dead) [q.gx, q.gy] = zPos(q.z); q.gx ??= px; q.gy ??= py; const k = q.t < 240 ? q.t / 240 : q.t < 900 ? 1 : 1 - (q.t - 900) / 200; q.x = px + (q.gx - px) * cl(k, 0, 1); q.y = py - U() * 0.06 + (q.gy - U() * 0.02 - py) * cl(k, 0, 1); if (!q.got && q.t >= 240) { q.got = true; sfx.tap?.(); if (!q.z.dead) mvHit(q, q.z, q.dmg); fx.shake(1.5, 80); } if (q.got && q.t < 900 && !q.z.dead) { stun(q.z, 120); if (!q.z.boss) q.z.dist = Math.max(1, Math.max(Math.min(q.z.dist, to), q.z.dist - U() * 0.0005 * ms)); } if (q.z.dead && q.t < 900) q.t = 900; if (q.t > 1100) q.done = true; },
        paint: (q) => { ctx.save(); ctx.strokeStyle = '#5b4a3a'; ctx.lineWidth = Math.max(2, U() * 0.009); ctx.beginPath(); ctx.moveTo(px, py - U() * 0.07); ctx.lineTo(q.x, q.y - U() * 0.04); ctx.stroke(); ctx.strokeStyle = '#c9b39a'; ctx.lineWidth = Math.max(1, U() * 0.004); ctx.stroke(); ctx.restore(); pic(cell('gold_hook', 2, 1, q.got ? 1 : 0), q.x, q.y, U() * 0.085, { rot: Math.atan2(q.y - py, q.x - px) - Math.PI / 2 }); } });
    },
    gp_brick2: (p, st, R, z, px, py, frz) => { // 荷叶接球手：球在怪和荷叶之间弹来弹去，每弹一次更疼；上一颗没弹完不开新的
      if (mineOf(p, 'ball').length >= 2) return; const n = 5 + (modOf(p.key).bounce || 0);
      gp({ p, el: 'ice', tag: 'ball', x: px, y: py - U() * 0.05, z, n: 0, dmg: st.dmg * 0.62, frz, home: false, onHit: EL_ON.ice,
        act: (q, ms) => { const [tx, ty] = q.home ? [px, py - U() * 0.07] : zPos(q.z).map((v, i) => v - i * U() * 0.05); const dx = tx - q.x; const dy = ty - q.y; const L = Math.hypot(dx, dy) || 1; const s = U() * 0.0017 * ms; q.rot = (q.rot || 0) + ms / 80;
          if (L > s) { q.x += (dx / L) * s; q.y += (dy / L) * s; if (!q.home && q.z.dead) { const o = foesNear(q.x, q.y, U() * 0.5)[0]; if (o) q.z = o; else q.home = true; } return; }
          q.x = tx; q.y = ty; const all = foesNear(px, py, st.range); const o = all.filter((v) => v !== q.z); const any = (l) => l[Math.floor(Math.random() * l.length)];
          if (q.home) { /* 回到荷叶：马上再弹出去，先挑别的怪，只剩一只就还打它 */ if (q.n >= n || !all.length) { q.done = true; return; } p.kick = BF.clock; q.home = false; q.z = any(o.length ? o : all); }
          else { q.n++; q.same = q.z === q.last ? q.same + 1 : 0; q.last = q.z; /* 连着弹同一只越弹越轻，换一只就恢复（主人定：打一只怪、打大王不能比同品质的都强） */ mvHit(q, q.z, q.dmg * SAME ** q.same); q.dmg *= 1.18; sfx.tap?.(); if (q.n >= n || q.n % 3 === 0 || !o.length) q.home = true; else q.z = any(o); }
          if (q.t > 6000) q.done = true; },
        paint: (q) => { const s = U() * Math.max(0.038, 0.05 + 0.005 * (q.n - 2 * (q.same || 0))); /* 变轻了球也小一点 */ BF.softGlow(q.x, q.y, s * 1.3, '255,120,190', 0.5); pic(cell('plane_ball', 2, 1, 0), q.x, q.y, s * 1.4, { rot: q.rot }); } });
    },
    gp_slice: (p, st, R, z, px, py) => { // 茄子忍者：飞身一刀，一条线上的全切到
      const [tx, ty] = zPos(z); const an = Math.atan2(ty - py, tx - px); const L = Math.hypot(tx - px, ty - py) + U() * 0.16; const ux = Math.cos(an); const uy = Math.sin(an);
      gp({ p, el: 'thunder', x: px, y: py, dmg: st.dmg * 1.15, onHit: EL_ON.thunder,
        act: (q) => { const k = cl(q.t / 170, 0, 1); const b = q.t > 300 ? cl((q.t - 300) / 140, 0, 1) : 0; q.k = k; q.x = px + ux * L * (k - b); q.y = py + uy * L * (k - b); if (q.t < 220) for (const o of zombies) { if (!on(o) || q.hit.has(o)) continue; const [ox, oy] = zPos(o); const a = (ox - px) * ux + (oy - py) * uy; if (a < -U() * 0.03 || a > L * k + U() * 0.04 || Math.abs((ox - px) * uy - (oy - py) * ux) > U() * 0.065) continue; q.hit.add(o); mvHit(q, o, q.dmg, { area: q.hit.size > 1 }); juice(ox, oy, q.hit.size % 4); } if (q.t > 440) q.done = true; },
        paint: (q) => { const a = q.t < 260 ? 1 : cl(1 - (q.t - 260) / 160, 0, 1); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.lineCap = 'round'; for (const [w, c] of [[0.05, 'rgba(180,120,255,.45)'], [0.016, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = U() * w * a; ctx.beginPath(); ctx.moveTo(px + ux * L * 0.12, py - U() * 0.05 + uy * L * 0.12); ctx.lineTo(px + ux * L * q.k, py - U() * 0.05 + uy * L * q.k); ctx.stroke(); } ctx.restore(); pic(sprite('fx_slash'), px + ux * L * q.k, py - U() * 0.05 + uy * L * q.k, U() * 0.17, { rot: an, a }); me(p, q.x, q.y + U() * 0.03, 0.9, { fx: ux < 0 ? 1 : -1, a: 0.9 }); } });
    },
    gp_snake: (p, st, R, z, px, py) => { // 丝瓜长龙：身子伸出去咬一条线；打倒 2 只长一节，最多 5 节，越长够得越远、越疼
      p.len ??= 0; const far = R[R.length - 1]; const t = R.length > 1 && p.atkN % 2 ? far : z; const [tx, ty] = zPos(t); const an = Math.atan2(ty - U() * 0.04 - py, tx - px); const L = Math.hypot(tx - px, ty - py) + U() * (0.05 + 0.03 * p.len); const ux = Math.cos(an); const uy = Math.sin(an);
      gp({ p, el: 'poison', dmg: st.dmg * (1 + 0.1 * p.len) * 1.2, onHit: EL_ON.poison,
        act: (q) => { q.k = q.t < 200 ? q.t / 200 : q.t < 300 ? 1 : cl(1 - (q.t - 300) / 220, 0, 1); q.x = px + ux * L * q.k; q.y = py + uy * L * q.k; if (q.t < 260) for (const o of foesNear(q.x, q.y + U() * 0.04, U() * 0.06)) { if (q.hit.has(o)) continue; q.hit.add(o); mvHit(q, o, q.dmg, { area: q.hit.size > 1 }); if (o.dead && p.len < 5 && (p.eat = (p.eat || 0) + 1) % 2 === 0) { p.len++; fx.text(px, py - U() * 0.2, `长到 ${p.len} 节`, '#aed581', 0.65); sfx.pop?.(); } } if (q.t > 520) q.done = true; },
        paint: (q) => { const n = 4 + p.len; for (let i = n; i >= 0; i--) { const f = 1 - i / (n + 1); const w = Math.sin(q.t / 60 + i) * U() * 0.012 * f; const x = px + (q.x - px) * f - uy * w; const y = py - U() * 0.04 + (q.y - py) * f + ux * w; pic(cell('snake_set', 4, 1, i === 0 ? (q.hit.size ? 1 : 0) : i === n ? 3 : 2), x, y, U() * (i ? 0.055 : 0.08), { rot: an }); } } });
    },
    gp_road: (p, st, R, z, px, py) => { // 柿子交警：每第 3 下举红灯，一段路上的怪全停住；平时吹哨子
      if (p.atkN % 3) { mvRing(p, 'light', px, py, st.range, { dur: 380, col: '255,214,120', dmg: st.dmg, onHit: EL_ON.light }); return; }
      const pi = z.pi || 0; const r = U() * 0.2 * (modOf(p.key).range || 1); const d = z.dist;
      const m = gp({ p, el: 'light', pi, d, r, dmg: st.dmg * 1.3, act: (q) => { if (!q.on) { q.on = true; sfx.tap?.(); for (const o of road(pi, d, r)) { mvHit(q, o, q.dmg, { area: true }); stun(o, o.boss ? 500 : 1500); say(o, '停!', '#ff5252'); } } if (q.t > 1500) q.done = true; },
        paint: (q) => { const a = Math.min(1, q.t / 120, (1500 - q.t) / 200); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ff3d2e'; ctx.globalAlpha = 0.3 * a; ctx.lineWidth = U() * 0.1; ctx.beginPath(); for (let i = 0; i <= 8; i++) { const [x, y] = posAt(cl(d - r + (r * 2 * i) / 8, 0, lenOf({ pi })), pi); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); for (const e of [-1, 1]) { const [x, y] = posAt(cl(d + e * r, 0, lenOf({ pi })), pi); pic(sprite('fx_warn_ring'), x, y, U() * 0.15, { a }); } BF.softGlow(px, py - U() * 0.13, U() * 0.07, '255,60,40', 0.9 * a); } });
      spawnXY(m, d);
    },
    gp_box: (p, st, R, z) => { // 白萝卜搬运工：推着大木箱往回走，箱子前面的全被顶回去一大截
      const kn = modOf(p.key).knock || 1; const pi = z.pi || 0; const d0 = Math.min(lenOf(z), z.dist + U() * 0.06); const len = U() * 0.24 * kn;
      const m = gp({ p, el: 'earth', pi, d: d0, dmg: st.dmg * 1.1, onHit: EL_ON.earth,
        act: (q, ms) => { if (q.t > 120) q.d = Math.max(d0 - len, q.d - U() * 0.00042 * ms); spawnXY(q, q.d); for (const o of road(pi, q.d - U() * 0.02, U() * 0.055)) { if (o.fly) continue; if (!q.hit.has(o)) { q.hit.add(o); mvHit(q, o, q.dmg, { area: true }); } if (!o.boss && !o.dead) o.dist = Math.max(1, Math.min(o.dist, q.d - U() * 0.05)); } if (q.d <= d0 - len || q.d <= 1) q.end ??= q.t; if (q.end != null && q.t - q.end > 260) q.done = true; },
        paint: (q) => { const a = q.end != null ? 1 - (q.t - q.end) / 260 : Math.min(1, q.t / 100); const s = U() * 0.13; shade(q.x, q.y + U() * 0.01, s * 0.5); pic(cell('box_tile', 3, 2, 3), q.x + Math.sin(q.t / 40) * U() * 0.002, q.y + U() * 0.015, s, { foot: true, a }); } });
      spawnXY(m, d0); sfx.tap?.();
    },
    gp_link: (p, st, R, z, px, py, frz) => { // 牵牛花连线员：藤蔓连上两三只，打一只，别的也掉六成
      const old = mineOf(p, 'link')[0]; const l = R.filter((o) => !o.dead).slice(0, 2 + (modOf(p.key).bounce || 0));
      l.forEach((o, i) => mvFly(p, 'thunder', px, py - U() * 0.05, o, { delay: i * 70, v: 0.0016, turn: 0.007, img: 'fx_duo_mint_leaf', alt: 'fx_el_electric_shot', sz: 0.05, rot: true, dmg: (st.dmg * 1.2) / l.length, frz: frz && !i, onHit: EL_ON.thunder }));
      if (old || l.length < 2) return;
      gp({ p, el: 'thunder', tag: 'link', l, hp: l.map((o) => o.hp), act: (q) => { const drop = q.l.map((o, i) => Math.max(0, q.hp[i] - Math.max(0, o.hp))); q.l.forEach((o, i) => { if (o.dead) return; let s = 0; drop.forEach((v, j) => { if (j !== i) s += v; }); if (s > 0) { hurt(o, s * 0.6, p, true, { area: true, quiet: true }); q.zap = q.t; } }); q.hp = q.l.map((o) => o.hp); if (q.t > 3600 || q.l.filter((o) => !o.dead).length < 2) q.done = true; },
        paint: (q) => { const v = q.l.filter((o) => !o.dead).map((o) => zPos(o)); const im = sprite('fx_duo_mint_leaf'); const hot = q.t - (q.zap ?? -999) < 180; for (let i = 1; i < v.length; i++) { const [a, b] = v[i - 1]; const [c, d] = v[i]; const n = Math.max(3, Math.round(Math.hypot(c - a, d - b) / (U() * 0.035))); if (hot) BF.strokeBolt(BF.boltPts(a, b - U() * 0.06, c, d - U() * 0.06, Math.floor(q.t / 60), U() * 0.02), 0.7, '255,235,90', 0.9); for (let k = 0; k <= n; k++) { const f = k / n; pic(im, a + (c - a) * f, b + (d - b) * f - U() * 0.06 + Math.sin(f * Math.PI) * U() * 0.03, U() * 0.035, { rot: f * 9 + q.t / 900 }); } } } });
    },
    gp_match: (p, st, R, z, px, py, frz) => { // 三色堇：给挨得最近的 3 只各贴一颗一样的果子，凑齐 3 颗一起炸；不够 3 只就只砸一颗
      const c = p.atkN % 6; const g = R.length >= 3 ? [z, ...R.filter((o) => o !== z).sort((a, b) => { const [zx, zy] = zPos(z); return Math.hypot(zPos(a)[0] - zx, zPos(a)[1] - zy) - Math.hypot(zPos(b)[0] - zx, zPos(b)[1] - zy); }).slice(0, 2)] : R; const k = g.length >= 3 ? 1 : 0.7;
      const m0 = { p, el: 'light', frz, onHit: EL_ON.light, hitR: 0.05 };
      g.forEach((o, i) => { const [tx, ty] = zPos(o); mvArc(p, 'light', px, py - U() * 0.05, tx, ty, { im: () => cell('match_set', 6, 1, c), sz: 0.075, dur: 420 + i * 90, hgt: 0.18, dmg: 0, lz: o, onLand: () => gp({ p, z: o, act: (q) => { if (!q.z.dead) [q.x, q.y] = zPos(q.z); if (q.t > 700 - i * 90) { q.done = true; const [x, y] = [q.x, q.y]; mvSplash({ ...m0, hit: new Set() }, x, y, U() * 0.07 * wide(p), st.dmg * k); boom(g.length >= 3 ? 'fx_firework' : 'fx_sun_hit', x, y, g.length >= 3 ? 0.1 : 0.07); if (!i) { sfx.pop?.(); if (g.length >= 3) fx.text(x, y - U() * 0.2, '三连!', '#ce93d8', 0.7); } } }, paint: (q) => pic(cell('match_set', 6, 1, c), q.x, q.y - U() * 0.15, U() * 0.07 * (1 + 0.15 * Math.sin(q.t / 45))) }) }); });
    },
    gp_sudoku: (p, st, R, z, px, py, frz) => { // 银杏小博士：一下数一个数，数到 9 打全场
      const n = (p.sdN = ((p.sdN || 0) % 9) + 1); const [tx, ty] = zPos(z); const im = () => cell('link_tile', 2, 1, n === 9 ? 1 : 0);
      if (n < 9) { gp({ p, el: 'light', x: px, y: py - U() * 0.06, z, dmg: st.dmg * (0.8 + n * 0.05), frz, onHit: EL_ON.light, act: (q) => { const k = cl(q.t / 300, 0, 1); const [gx, gy] = q.z.dead ? [tx, ty] : zPos(q.z); q.x = px + (gx - px) * k; q.y = py - U() * 0.06 + (gy - py) * k - Math.sin(k * Math.PI) * U() * 0.05; if (k >= 1) { q.done = true; mvHit(q, q.z, q.dmg); fx.burst(q.x, q.y, '#ffe082', 5, 0.3); } }, paint: (q) => { const [a, b] = BF.fromMouth(q, p, q.x, q.y, q.t, 300) || [0, 0]; word(im(), q.x + a, q.y + b, U() * 0.075, String(n), '#5b3a16'); } }); return; }
      gp({ p, el: 'light', x: px, y: py - U() * 0.22, dmg: st.dmg * 2.6, act: (q) => { if (!q.on && q.t > 320) { q.on = true; fx.shake(5, 260); sfx.boom?.(); for (const o of zombies.filter(on)) { mvHit({ ...q, onHit: EL_ON.light }, o, q.dmg, { area: true }); const [x, y] = zPos(o); boom('fx_sun_hit', x, y, 0.08); } } if (q.t > 620) q.done = true; }, paint: (q) => { const s = U() * (0.09 + 0.09 * Math.min(1, q.t / 320)); BF.softGlow(q.x, q.y, s * 1.2, '255,215,90', 0.9); word(im(), q.x, q.y, s, '9', '#c62828'); } });
    },
    gp_xq: (p, st, R, z, px, py, frz) => { // 莲蓬炮将：隔一只打后面那只，特别疼（跳过去的那只当炮架）；只有一只就直接打
      const t = R[1] || z; const k = R[1] ? 1.5 : 0.8; const [tx, ty] = zPos(t); if (R[1]) say(z, '炮架', '#ffcc80');
      gp({ p, el: 'earth', x: px, y: py, z: t, dmg: st.dmg * k, frz, onHit: EL_ON.earth, act: (q) => { const u = cl(q.t / 620, 0, 1); const [gx, gy] = q.z.dead ? [q.gx ?? tx, q.gy ?? ty] : zPos(q.z); q.gx = gx; q.gy = gy; q.x = px + (gx - px) * u; q.y = py - U() * 0.06 + (gy - py) * u - Math.sin(u * Math.PI) * U() * 0.3; if (u >= 1) { q.done = true; mvHit(q, q.z, q.dmg); splash(q, gx, gy, 0.07 * wide(p), q.dmg * 0.35); boom('fx_shockwave', gx, gy, 0.1); if (R[1]) { fx.text(gx, gy - U() * 0.2, '将军!', '#ff7043', 0.8); fx.shake(3, 140); } sfx.pop?.(); } }, paint: (q) => { shade(px + (q.gx - px) * cl(q.t / 620, 0, 1), py + (q.gy - py) * cl(q.t / 620, 0, 1), U() * 0.03); const [a, b] = BF.fromMouth(q, p, q.x, q.y, q.t, 620) || [0, 0]; word(sprite(PLAY('xq_red')), q.x + a, q.y + b, U() * 0.085, '炮', '#c62828'); } });
    },
    gp_go: (p, st, R, z, px, py, frz) => { // 黑豆棋手：4 颗黑子上下左右围住一只，走不动，时间到一起收紧
      const free = R.filter((o) => BF.clock > (o.goUntil || 0)); const t = free[0]; const im = () => sprite(PLAY('go_black'));
      if (!t) { const [tx, ty] = zPos(z); mvArc(p, 'earth', px, py - U() * 0.05, tx, ty, { im, sz: 0.055, dur: 420, hgt: 0.14, dmg: st.dmg * 1.1, frz, lz: z, onLand: (m) => splash(m, m.tx, m.ty, 0.05, m.dmg), onHit: EL_ON.earth }); return; }
      t.goUntil = BF.clock + 3400;
      gp({ p, el: 'earth', z: t, dmg: st.dmg, frz, act: (q) => { if (!q.z.dead) [q.x, q.y] = zPos(q.z); if (!q.on && q.t > 320) { q.on = true; mvHit(q, q.z, q.dmg * 0.7); stun(q.z, q.z.boss ? 500 : 1400); sfx.tap?.(); } if (q.t > 1720 || q.z.dead) { q.done = true; splash(q, q.x, q.y, 0.07, q.dmg * 0.8); fx.burst(q.x, q.y - U() * 0.04, '#37474f', 10, 0.35); } }, paint: (q) => { q.from ??= BF.mouthXY(p) || [px, py]; const [fx0, fy0] = q.from; const k = cl(q.t / 320, 0, 1); const c = q.t > 1560 ? (q.t - 1560) / 160 : 0; for (let i = 0; i < 4; i++) { const an = (i * TAU) / 4; const r = U() * (0.085 - 0.05 * c); const gx = q.x + Math.cos(an) * r; const gy = q.y - U() * 0.05 + Math.sin(an) * r; pic(im(), fx0 + (gx - fx0) * k, fy0 + (gy - fy0) * k - Math.sin(k * Math.PI) * U() * 0.1, U() * 0.05); } } });
    },
    gp_five: (p, st, R, z, px, py, frz) => { // 毛豆五兄弟：5 颗豆子沿着路排成一条线落下来，线上的都挨
      const pi = z.pi || 0; const L = lenOf(z);
      for (let i = 0; i < 5; i++) { const [x, y] = posAt(cl(z.dist + (1 - i) * U() * 0.085, 0, L), pi); mvSky(p, 'poison', x, y, { dur: 260 + i * 80, fall: 200, dx: 0.04, img: 'fx_pea_shot', sz: 0.06, down: true, dmg: st.dmg * 0.62, frz: frz && !i, warn: '150,220,90', r: 0.04, onLand: (m) => { splash(m, m.x, m.y, 0.065, m.dmg); fx.burst(m.x, m.y, '#aed581', 5, 0.3); if (i === 4) fx.text(m.x, m.y - U() * 0.14, '五连!', '#aed581', 0.65); }, onHit: EL_ON.poison }); }
    },
    gp_jungle: (p, st, R, z, px, py, frz) => { // 虎皮椒大王：扑上去三道爪印，怪的血越少抓得越狠
      const k = 1 + 1.4 * (1 - cl(z.hp / (z.maxHp || z.hp || 1), 0, 1));
      gp({ p, el: 'fire', z, x: px, y: py, dmg: st.dmg * k * 1.3, frz, onHit: EL_ON.fire, act: (q) => { if (!q.z.dead) [q.gx, q.gy] = zPos(q.z); q.gx ??= px; q.gy ??= py; if (!q.on && q.t > 170) { q.on = true; mvHit(q, q.z, q.dmg); splash({ ...q, onHit: null }, q.gx, q.gy, 0.08, q.dmg * 0.35); if (k > 1.8) { fx.text(q.gx, q.gy - U() * 0.2, '猛虎扑食!', '#ff7043', 0.7); fx.shake(3, 140); } sfx.chomp?.(); } if (q.t > 480) q.done = true; },
        paint: (q) => { const j = cl(q.t / 170, 0, 1); const b = q.t > 300 ? (q.t - 300) / 180 : 0; me(p, px + (q.gx - px) * (j - b) * 0.8, py + U() * 0.03 + (q.gy - py) * (j - b) * 0.8 - Math.sin(j * Math.PI) * U() * 0.08, 1, { fx: q.gx < px ? 1 : -1 }); if (q.on) for (let i = -1; i <= 1; i++) pic(sprite(k > 1.8 ? 'fx_slash_crit' : 'fx_slash'), q.gx + i * U() * 0.035, q.gy - U() * 0.06, U() * (k > 1.8 ? 0.1 : 0.13), { rot: 0.5, a: 1 - cl((q.t - 220) / 240, 0, 1) }); } });
    },
    // ======== 第二辑 ========
    gp_moto: (p, st, R, z, px, py) => { // 橄榄骑手：骑车从怪后面沿着路冲过去，撞到的都挨打、晕一下（一次只有一辆在外面）
      if (mineOf(p, 'ride')[0]) return; const pi = z.pi || 0; const d0 = Math.min(lenOf(z), z.dist + U() * 0.12); const len = U() * 0.62 * (modOf(p.key).range || 1);
      const m = gp({ p, el: 'thunder', tag: 'ride', pi, d: d0, dmg: st.dmg, onHit: EL_ON.thunder, act: (q, ms) => { const x0 = q.x; q.d -= U() * 0.00105 * ms; spawnXY(q, q.d); q.fx = q.x < x0 ? 1 : -1; for (const o of road(pi, q.d, U() * 0.05, q.hit)) { q.hit.add(o); mvHit(q, o, q.dmg, { area: q.hit.size > 1 }); stun(o, o.boss ? 120 : 420); push(o, 0.03); fx.burst(q.x, q.y - U() * 0.05, '#ffe082', 6, 0.35); } if (q.d <= Math.max(1, d0 - len)) q.done = true; },
        paint: (q) => { const a = Math.min(1, q.t / 90); shade(q.x, q.y, U() * 0.06); for (let i = 1; i < 4; i++) { const [x, y] = posAt(cl(q.d + i * U() * 0.05, 0, lenOf({ pi })), pi); pic(sprite('fx_dust'), x, y - U() * 0.02, U() * 0.06, { a: (0.5 - i * 0.12) * a }); } me(p, q.x, q.y - U() * 0.025 + Math.sin(q.t / 28) * U() * 0.004, 0.8, { fx: q.fx, a, rot: -0.1 * q.fx }); for (const e of [-1, 1]) pic(sprite(PLAY('hill_wheel')), q.x + e * U() * 0.04, q.y - U() * 0.015, U() * 0.055, { rot: q.t / 40, a }); } });
      spawnXY(m, d0); sfx.run?.();
    },
    gp_race: (p, st, R, z, px, py) => { // 圣女果车手：地上留一道漂移火痕，踩上去每 0.35 秒烫一次；一次最多两道
      const pi = z.pi || 0; const L = lenOf(z); const d = cl(z.dist + U() * 0.03, 0, L); const r = U() * 0.13;
      if (mineOf(p, 'burn').length >= 2) { mvFly(p, 'fire', px, py - U() * 0.06, z, { v: 0.0021, turn: 0.004, img: 'fx_el_fire_shot', sz: 0.07, rot: true, dmg: st.dmg * 0.7 }); return; }
      const m = gp({ p, el: 'fire', tag: 'burn', pi, d, dmg: st.dmg * 0.36, onHit: EL_ON.fire, next: 120, act: (q, ms) => { if ((q.next -= ms) <= 0 && q.t < 1900) { q.next = 350; for (const o of road(pi, d, r)) if (!o.fly) mvHit(q, o, q.dmg, { area: true, noFx: true }); } if (q.t > 2100) q.done = true; },
        paint: (q) => { const g = Math.min(1, q.t / 220); const a = Math.min(1, (2100 - q.t) / 300); for (let i = 0; i < 5; i++) { if (i / 5 > g) break; const [x, y] = posAt(cl(d + r - (r * 2 * i) / 4, 0, L), pi); pic(sprite('fx_fire'), x, y + U() * 0.015, U() * (0.055 + 0.008 * Math.sin(q.t / 70 + i * 2)), { foot: true, a, sy: 0.85 + 0.15 * Math.sin(q.t / 60 + i) }); } if (q.t < 320) { const [x, y] = posAt(cl(d + r - r * 2.4 * (q.t / 320), 0, L), pi); me(p, x, y, 0.7, { rot: 0.35 * Math.sin((q.t / 320) * Math.PI), a: 1 - Math.max(0, q.t - 240) / 80 }); } } });
      spawnXY(m, d); sfx.fire?.();
    },
    gp_hill: (p, st, R, z) => { // 牛油果越野王：大轮胎从天上落下来，往路头蹦 3 下，一下比一下重
      const pi = z.pi || 0; const d0 = Math.min(lenOf(z), z.dist + U() * 0.02); const step = U() * 0.13;
      const m = gp({ p, el: 'earth', pi, d: d0, n: 0, dmg: st.dmg * 0.7, onHit: EL_ON.earth, act: (q) => { const n = Math.floor(q.t / 340); q.d = Math.max(1, d0 - step * Math.max(0, q.t / 340 - 1)); spawnXY(q, q.d); if (n > q.n) { q.n = n; splash(q, q.x, q.y, 0.075 * wide(p), q.dmg * (0.7 + n * 0.3)); boom('fx_dirt_mound', q.x, q.y, 0.05, 260); fx.shake(1.5, 80); sfx.hit?.(); if (n >= 3) q.done = true; } },
        paint: (q) => { const u = (q.t % 340) / 340; const h = q.t < 340 ? (1 - u * u) * U() * 0.5 : Math.sin(u * Math.PI) * U() * 0.11; const s = U() * 0.12 * wide(p); shade(q.x, q.y, s * 0.42); pic(sprite(PLAY('hill_wheel')), q.x, q.y - s * 0.42 - h, s, { rot: -q.t / 130 }); } });
      spawnXY(m, d0);
    },
    gp_duo: (p, st, R, z, px, py, frz) => { // 冰火双子莲：一发冰一发火；身上带着冰的挨了火（或反过来）就炸开
      const hot = p.atkN % 2 === 0; const now = BF.clock; const t = R.find((o) => o.duo && o.duo.k !== hot && now - o.duo.at < 4000) || z; const y = py - U() * 0.08;
      mvFly(p, hot ? 'fire' : 'ice', px + (hot ? 1 : -1) * U() * 0.03, y, t, { v: 0.0019, turn: 0.006, img: hot ? 'fx_el_fire_shot' : 'fx_el_ice_shot', sz: 0.08, rot: true, dmg: st.dmg, frz, onHit: (m, o) => { (hot ? EL_ON.fire : EL_ON.ice)(m, o); if (m.bang) return; m.bang = true; if (o.duo && o.duo.k !== hot && BF.clock - o.duo.at < 4000) { const [x, yy] = zPos(o); o.duo = null; splash(m, x, yy, 0.12 * wide(p), m.dmg * 1.1); boom('fx_explosion', x, yy, 0.1); boom('fx_frost', x, yy, 0.12, 520); say(o, '冰火!', '#ffd180'); sfx.boom?.(); } else o.duo = { k: hot, at: BF.clock }; } });
    },
    gp_dig: (p, st, R, z, px, py, frz) => { // 菱角挖洞工：在怪前面挖个坑，小怪掉进去困 1.5 秒；坑还在就扔土块
      const pi = z.pi || 0; const cap = 1 + (modOf(p.key).multi || 0);
      if (!z.fly && !mineOf(p, 'pit').length && BF.clock > (p.pitCd || 0)) {
        const d = Math.min(lenOf(z) * 0.95, z.dist + U() * 0.08); const m = gp({ p, el: 'earth', tag: 'pit', pi, d, got: [], dmg: st.dmg * 1.4, onHit: EL_ON.earth, act: (q) => { if (q.t > 180) for (const o of road(pi, d, U() * 0.022, q.hit)) { if (o.fly || q.got.length >= cap) continue; q.hit.add(o); q.got.push(o); mvHit(q, o, q.dmg); if (!o.boss) { o.dist = d; stun(o, 1500); say(o, '掉坑里!', '#d7a86e'); } fx.burst(q.x, q.y, '#a9713f', 9, 0.35); } if (q.t > 3200 || (q.got.length >= cap && (q.end ??= q.t + 1500) < q.t)) { q.done = true; p.pitCd = BF.clock + 1500; } },
          paint: (q) => { const g = Math.min(1, q.t / 180); const r = U() * 0.075 * g; ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, 0.45); for (const [k, c] of [[1.18, '#b07a45'], [1, '#6b4022'], [0.82, '#3a2010']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.fill(); } ctx.restore(); if (q.t < 500) pic(sprite('fx_dirt_mound'), q.x, q.y - U() * 0.02, U() * 0.12, { a: 1 - q.t / 500 }); } });
        spawnXY(m, d); fx.burst(m.x, m.y, '#a9713f', 12, 0.4); sfx.tap?.(); return;
      }
      const [tx, ty] = zPos(z); mvArc(p, 'earth', px, py - U() * 0.06, tx, ty, { img: 'fx_boulder', sz: 0.065, dur: 440, hgt: 0.16, spin: 0.012, dmg: st.dmg, frz, lz: z, onLand: (m) => { splash(m, m.tx, m.ty, 0.06, m.dmg); fx.burst(m.tx, m.ty, '#a9713f', 6, 0.3); } });
    },
    gp_pipe: (p, st, R, z) => { // 苦瓜水管工：三根水柱从怪脚下挨着喷起来，小怪被冲回去一段
      const pi = z.pi || 0; const kn = modOf(p.key).knock || 1; const L = lenOf(z);
      for (let i = 0; i < 3; i++) { const d = cl(z.dist + U() * (0.03 - i * 0.085), 1, L); const m = gp({ p, el: 'ice', pi, d, w8: i * 130, dmg: st.dmg * 0.6, onHit: EL_ON.ice, act: (q) => { const t = q.t - q.w8; if (t > 90 && !q.on) { q.on = true; for (const o of road(pi, d, U() * 0.055)) { mvHit(q, o, q.dmg, { area: i > 0 }); push(o, 0.055 * kn); } fx.burst(q.x, q.y - U() * 0.03, '#8fd8ff', 8, 0.4); if (!i) sfx.freeze?.(); } if (t > 620) q.done = true; },
        paint: (q) => { const t = q.t - q.w8; if (t < 0) return; const h = U() * 0.19 * Math.min(1, t / 130) * (t > 420 ? Math.max(0, 1 - (t - 420) / 200) : 1); const w = U() * 0.055; if (h < 2) return; const g = ctx.createLinearGradient(0, q.y - h, 0, q.y); g.addColorStop(0, 'rgba(225,247,255,.95)'); g.addColorStop(1, 'rgba(74,170,240,.9)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(q.x - w * 0.36, q.y); ctx.quadraticCurveTo(q.x - w * (0.3 + 0.1 * Math.sin(t / 40)), q.y - h * 0.6, q.x - w * 0.5, q.y - h); ctx.lineTo(q.x + w * 0.5, q.y - h); ctx.quadraticCurveTo(q.x + w * (0.3 + 0.1 * Math.cos(t / 40)), q.y - h * 0.6, q.x + w * 0.36, q.y); ctx.fill(); pic(sprite('cskin_water_boom'), q.x, q.y - h, w * 2.3, {}); pic(sprite('cskin_water_boom'), q.x, q.y, w * 1.7, { a: 0.8 }); } }); spawnXY(m, d); }
    },
    gp_jump: (p, st, R, z, px, py) => { // 跳跳提子：自己跳出去，在怪头上一只接一只踩，越踩越疼；踩完跳回来
      if (mineOf(p, 'hop')[0]) return; const n = 4 + (modOf(p.key).bounce || 0); const from = (q) => { q.sx = q.x; q.sy = q.y; q.u = 0; };
      gp({ p, el: 'light', tag: 'hop', x: px, y: py, z, n: 0, sx: px, sy: py, u: 0, last: null, dmg: st.dmg * 0.75, onHit: EL_ON.light, act: (q, ms) => { q.u += ms / 300; const [tx, ty] = q.z ? zPos(q.z) : [px, py + U() * 0.08]; const u = Math.min(1, q.u); q.x = q.sx + (tx - q.sx) * u; q.y = q.sy + (ty - U() * 0.08 - q.sy) * u; q.hi = Math.sin(u * Math.PI) * U() * 0.14; if (u < 1) return; if (!q.z) { q.done = true; return; } if (!q.z.dead) { q.n++; mvHit(q, q.z, q.dmg); q.dmg *= 1.16; stun(q.z, 160); sfx.pop?.(); fx.burst(q.x, q.y, '#fff59d', 6, 0.3); } q.last = q.z; const l = foesNear(q.x, q.y + U() * 0.08, U() * 0.45); const o = l.filter((v) => v !== q.last)[0] || l[0]; q.z = q.n < n && o ? o : null; if (q.t > 5000) q.done = true; from(q); },
        paint: (q) => { shade(q.x, q.y + U() * 0.08, U() * 0.035); me(p, q.x, q.y - q.hi + U() * 0.02, 0.72, { rot: (q.u - 0.5) * 0.5, sy: q.u < 0.2 ? 0.85 : 1 }); } });
    },
    gp_high: (p, st, R, z, px, py, frz) => { // 芦笋盖楼匠：前 3 下扔一层楼、在自己旁边叠一层；第 4 下整栋倒下来砸一条路
      const pi = z.pi || 0; const L = lenOf(z); const k = p.atkN % 4; const [tx, ty] = zPos(z); const room = (i) => cell('high_room', 4, 2, 1 + (i % 5));
      if (k) { mvArc(p, 'earth', px, py - U() * 0.08, tx, ty, { im: () => room(k), sz: 0.1, dur: 460, hgt: 0.2, dmg: st.dmg * 0.8, frz, lz: z, onLand: (m) => { splash(m, m.tx, m.ty, 0.07, m.dmg); fx.burst(m.tx, m.ty, '#e8c795', 6, 0.3); } }); return; }
      const d1 = cl(z.dist + U() * 0.05, 0, L); const m = gp({ p, el: 'earth', pi, d: d1, dmg: st.dmg * 2, onHit: EL_ON.earth, act: (q) => { if (q.t > 520 && !q.on) { q.on = true; for (const o of road(pi, d1 - U() * 0.14, U() * 0.19)) { mvHit(q, o, q.dmg, { area: true }); stun(o, o.boss ? 200 : 700); } for (let i = 0; i < 4; i++) { const [x, y] = posAt(cl(d1 - i * U() * 0.095, 0, L), pi); boom('fx_dust', x, y, 0.07, 420); } fx.shake(4, 200); sfx.boom?.(); } if (q.t > 1050) q.done = true; },
        paint: (q) => { const u = cl((q.t - 160) / 360, 0, 1); const [bx, by] = posAt(d1, pi); const [ex, ey] = posAt(cl(d1 - U() * 0.29, 0, L), pi); const end = Math.atan2(ey - by, ex - bx) + Math.PI / 2; const an = Math.atan2(Math.sin(end), Math.cos(end)) * u * u; const a = q.t > 850 ? 1 - (q.t - 850) / 200 : 1; const g = Math.min(1, q.t / 150); const s = U() * 0.13; ctx.save(); ctx.translate(bx, by); ctx.rotate(an); for (let i = 0; i < 4; i++) pic(room(i), 0, -s * 0.25 - i * s * 0.5 * g, s, { a }); ctx.restore(); } });
      spawnXY(m, d1);
    },

    // ======== 第 2 株 ========
    gp_tank2: (p, st, R, z, px, py, frz) => { // 山竹重炮：每第 4 发是重弹，打穿一条线，撞上的往后退
      if (p.atkN % 4) { const [tx, ty] = zPos(z); mvArc(p, 'earth', px, py - U() * 0.08, tx, ty, { img: 'skill_cannon_ball', sz: 0.085, dur: 560, hgt: 0.2, dmg: st.dmg * 0.85, frz, lz: z, onLand: (m) => { splash(m, m.tx, m.ty, 0.09 * wide(p), m.dmg); boom('fx_shockwave', m.tx, m.ty, 0.09, 360); }, onHit: EL_ON.earth }); return; }
      fx.shake(4, 180); sfx.boom?.(); mvFly(p, 'earth', px, py - U() * 0.07, z, { v: 0.0016, life: 1100, pierce: true, img: 'skill_cannon_ball', sz: 0.2, spin: 0.012, trail: true, dmg: st.dmg * 1.3, frz, onHit: (m, o) => { push(o, 0.07); EL_ON.earth(m, o); const [x, y] = zPos(o); boom('fx_shockwave', x, y, 0.09, 320); } });
    },
    gp_run2: (p, st, R, z, px, py, frz) => { // 八角爆破手：手雷炸开，再朝八个方向飞出 8 小块
      const [tx, ty] = zPos(z); mvArc(p, 'fire', px, py - U() * 0.06, tx, ty, { img: 'fx_sk_seed', sz: 0.1, dur: 640, hgt: 0.28, spin: 0.01, dmg: st.dmg * 0.6, frz, lz: z, onHit: EL_ON.fire, onLand: (m) => { splash(m, m.tx, m.ty, 0.13 * wide(p), m.dmg); boom('fx_sk_seed_boom', m.tx, m.ty, 0.13 * wide(p), 460); fx.shake(4, 180); sfx.boom?.(); for (let i = 0; i < 8; i++) mvFly(p, 'fire', m.tx, m.ty - U() * 0.05, z, { an: (i * TAU) / 8, v: 0.0012, life: 260, img: 'fx_star_shot', alt: 'fx_el_fire_shot', sz: 0.07, rot: true, dmg: m.dmg * 0.4 }); } });
    },
    gp_snow2: (p, st, R, z, px, py, frz) => { // 雪莲雪崩王：每第 4 下来一场雪崩，从路头冲下来，埋到的冻住
      if (p.atkN % 4) { R.slice(0, 2).forEach((o, i) => { const [tx, ty] = zPos(o); mvArc(p, 'ice', px, py - U() * 0.08, tx, ty, { img: 'fx_snowball_shot', sz: 0.09, dur: 480 + i * 80, hgt: 0.18, dmg: st.dmg * 0.8, frz: frz && !i, lz: o, onLand: (m) => { splash(m, m.tx, m.ty, 0.07, m.dmg); fx.burst(m.tx, m.ty, '#ffffff', 7, 0.35); }, onHit: EL_ON.ice }); }); return; }
      const pi = z.pi || 0; const L = lenOf(z); sfx.freeze?.(); fx.shake(4, 700);
      const m = gp({ p, el: 'ice', pi, d: 0, dmg: st.dmg * 1.5, onHit: EL_ON.ice, act: (q, ms) => { q.d += (L / 1300) * ms; spawnXY(q, Math.min(L, q.d)); for (const o of road(pi, q.d, U() * 0.07, q.hit)) { q.hit.add(o); mvHit(q, o, q.dmg, { area: true }); if (!o.dead && !o.cold) { stun(o, o.boss ? 400 : 1100); o.frozeUntil = o.stunUntil; } } if (q.d >= L) q.done = true; },
        paint: (q) => { for (let i = 4; i >= 0; i--) { const [x, y] = posAt(cl(q.d - i * U() * 0.07, 0, L), pi); pic(cell('snow_ball', 4, 1, 2), x + rnd(U() * 0.012), y - U() * 0.03, U() * (0.17 - i * 0.022), { rot: q.t / 120 + i, a: 1 - i * 0.16 }); } pic(fxLive('fx_blizzard', q.t), q.x, q.y - U() * 0.07, U() * 0.28, { a: 0.8 }); } }); spawnXY(m, 0);
    },
    gp_bomb2: (p, st, R, z) => { // 荸荠地雷兵：在怪前面的路上埋一串，踩到一个，旁边的跟着全炸
      const old = mineOf(p, 'mine').filter((m) => m.bangAt == null); if (old.length > 5) { old.slice(0, 2).forEach((m) => { m.bangAt = m.t + 60; }); }
      const pi = z.pi || 0; const L = lenOf(z);
      for (let i = 0; i < 4; i++) { const d = cl(z.dist + U() * (0.02 + i * 0.075), 0, L * 0.96); const m = gp({ p, el: 'earth', tag: 'mine', pi, d, i, delay: i * 70, dmg: st.dmg * 0.55, onHit: EL_ON.fire,
        act: (q) => { if (q.bangAt == null && q.t > 260 && road(pi, d, U() * 0.035).some((o) => !o.fly)) { q.bangAt = q.t; for (const o of mineOf(p, 'mine')) if (o !== q && o.bangAt == null) o.bangAt = o.t + 110 * (1 + Math.round(Math.abs(o.d - d) / (U() * 0.075))); } if (q.bangAt != null && q.t >= q.bangAt) { q.done = true; splash(q, q.x, q.y, 0.1 * wide(p), q.dmg); boom('fx_sk_seed_boom', q.x, q.y, 0.1, 400); scorches.push({ x: q.x, y: q.y, r: U() * 0.04, t: 0, dur: 1300 }); fx.shake(3, 120); sfx.pop?.(); } if (q.t > 9000) q.done = true; },
        paint: (q) => { const g = Math.min(1, q.t / 160); pic(sprite('fx_dirt_mound'), q.x, q.y + U() * 0.02, U() * 0.09 * g, { foot: true }); pic(sprite('fx_sk_seed'), q.x, q.y - U() * 0.012, U() * 0.055 * g * (q.bangAt != null ? 1.25 : 1 + 0.05 * Math.sin(q.t / 120))); } }); spawnXY(m, d); }
    },
    gp_pac2: (p, st, R, z, px, py, frz) => { // 捕蝇草大胃王：吞下血最多的小怪嚼 1 秒，再吐出去砸怪最多的地方
      if (mineOf(p, 'eat').length) return; const t = R.filter((o) => !o.boss).sort((a, b) => b.hp - a.hp)[0] || z;
      gp({ p, el: 'poison', tag: 'eat', z: t, x: px, y: py, dmg: st.dmg, frz, onHit: EL_ON.poison, act: (q) => { if (!q.z.dead) [q.gx, q.gy] = zPos(q.z); q.gx ??= px; q.gy ??= py; const k = q.t < 220 ? q.t / 220 : q.t < 1100 ? 1 : cl(1 - (q.t - 1100) / 160, 0, 1); q.x = px + (q.gx - px) * k; q.y = py - U() * 0.06 + (q.gy - py) * k; if (q.t > 220 && q.t < 1100) { if (!q.z.dead) stun(q.z, 160); if (q.t - (q.tick || 0) > 210) { q.tick = q.t; if (!q.z.dead) mvHit(q, q.z, q.dmg * 0.5, { noFx: true }); sfx.chomp?.(); } } if (q.t > 1260) { q.done = true; const l = foesNear(px, py, st.range * 1.1); const b = l.sort((a, c) => foesNear(...zPos(c), U() * 0.12).length - foesNear(...zPos(a), U() * 0.12).length)[0]; if (b) { const [tx, ty] = zPos(b); mvArc(p, 'poison', px, py - U() * 0.1, tx, ty, { img: 'fx_boulder', sz: 0.12, dur: 520, hgt: 0.26, spin: 0.016, dmg: st.dmg * 1.8, lz: b, onLand: (m) => { splash(m, m.tx, m.ty, 0.13, m.dmg); boom('fx_psn_cloud', m.tx, m.ty, 0.12, 520); fx.shake(3, 140); sfx.pop?.(); }, onHit: EL_ON.poison }); } } },
        paint: (q) => { BF.hold(p); const [ox, oy] = BF.mouthXY(p) || [px, py - U() * 0.05]; const g = q.t < 220 ? cl(q.t / 220, 0, 1) : q.t < 1100 ? 1 : cl(1 - (q.t - 1100) / 160, 0, 1); const hx = q.x + (ox - px) * (1 - g); const hy = q.y + (oy - py + U() * 0.06) * (1 - g); /* 从嘴里伸出来，越伸越大，不一上来就盖住自己的脸 */ ctx.save(); ctx.strokeStyle = '#558b2f'; ctx.lineWidth = U() * 0.022; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo((ox + hx) / 2, Math.min(oy, hy) - U() * 0.05 * g, hx, hy); ctx.stroke(); ctx.restore(); const c = q.t > 220 ? 1 + 0.14 * Math.sin(q.t / 45) : 1; pic(sprite('fx_pitcher_bite'), hx, hy - U() * 0.03 * g, U() * 0.18 * c * (0.2 + 0.8 * g), { fx: q.x < px ? -1 : 1 }); } });
    },
    gp_mush2: (p, st, R, z, px, py) => { // 牛肝菌大力士：跳起来重重一坐，一段路都震
      const [tx, ty] = zPos(z); gp({ p, el: 'earth', z, x: px, y: py, dmg: st.dmg * 1.5, onHit: EL_ON.earth, act: (q) => { if (!q.on && !q.z.dead) [q.gx, q.gy] = zPos(q.z); q.gx ??= tx; q.gy ??= ty; const k = cl(q.t / 480, 0, 1); const b = q.t > 760 ? cl((q.t - 760) / 300, 0, 1) : 0; q.h = q.t < 480 ? Math.sin(k * Math.PI) * 0.34 + (1 - k) * 0 : b ? Math.sin(b * Math.PI) * 0.16 : 0; q.x = px + (q.gx - px) * (k - b); q.y = py + (q.gy - py) * (k - b); if (!q.on && k >= 1) { q.on = true; fx.shake(7, 320); sfx.boom?.(); boom('fx_shockwave', q.gx, q.gy, 0.24, 560); fx.burst(q.gx, q.gy, '#a1887f', 14, 0.5); for (const o of foesNear(q.gx, q.gy, U() * 0.2)) { mvHit(q, o, q.dmg, { area: true }); if (!o.fly) { stun(o, o.boss ? 300 : 700); o.hopAt = BF.clock; } } } if (q.t > 1060) q.done = true; },
        paint: (q) => { shade(q.x, q.y + U() * 0.01, U() * 0.06); const sq = q.on && q.t < 600 ? 0.8 : 1; me(p, q.x, q.y + U() * 0.03 - q.h * U(), 1.2, { sy: sq, fx: q.gx < px ? 1 : -1 }); } });
    },
    gp_plane2: (p, st, R, z, px, py) => { // 木瓜轰炸机：沿着整条路飞一趟，一路往下扔木瓜籽
      if (mineOf(p, 'air').length) return; const pi = z.pi || 0; const L = lenOf(z); const D = Math.min(L, U() * 1.6); const d0 = Math.min(L, z.dist + U() * 0.35);
      const m = gp({ p, el: 'fire', tag: 'air', pi, d: d0, drop: 0, dmg: st.dmg * 0.62, act: (q, ms) => { const x0 = q.x; q.d -= U() * 0.0011 * ms; spawnXY(q, q.d); if (Math.abs(q.x - x0) > 0.05) q.dir = q.x < x0 ? 1 : -1; q.drop += U() * 0.0011 * ms; if (q.drop > U() * 0.12) { q.drop = 0; const [x, y] = [q.x, q.y]; mvSky(p, 'fire', x, y, { dur: 300, fall: 300, dx: 0, img: 'fx_duo_seed', sz: 0.06, down: true, r: 0.05, warn: '255,150,60', dmg: q.dmg, onLand: (v) => { splash(v, v.x, v.y, 0.09 * wide(p), v.dmg); boom('fx_explosion', v.x, v.y, 0.085 * wide(p), 340); sfx.pop?.(); }, onHit: EL_ON.fire }); } if (d0 - q.d > D || q.d <= 1) q.done = true; },
        paint: (q) => { shade(q.x, q.y, U() * 0.06); me(p, q.x, q.y - U() * 0.2 + Math.sin(q.t / 130) * U() * 0.012, 1.25, { fx: q.dir || 1, rot: -0.1 * (q.dir || 1), a: cl(q.t / 150, 0, 1) }); } }); spawnXY(m, d0);
    },
    gp_bubble2: (p, st, R, z, px, py, frz) => { // 杨梅吹泡大王：打中一只冒出一串泡泡，从近到远一个接一个破
      const n = 4 + (modOf(p.key).bounce || 0);
      mvFly(p, 'ice', px, py - U() * 0.07, z, { v: 0.0011, turn: 0.006, img: 'fx_hero_bubble', sz: 0.1, dmg: st.dmg * 0.8, frz, onHit: (m, o) => { EL_ON.ice(m, o); const [ox, oy] = zPos(o); const l = foesNear(ox, oy, U() * 0.45).sort((a, b) => Math.hypot(zPos(a)[0] - ox, zPos(a)[1] - oy) - Math.hypot(zPos(b)[0] - ox, zPos(b)[1] - oy)); if (!l.length) l.push(o); for (let i = 0; i < n; i++) { const t = l[i % l.length]; const c = i % 6; gp({ p, el: 'ice', z: t, dmg: st.dmg * 0.45, onHit: EL_ON.ice, act: (q) => { if (!q.z.dead) [q.x, q.y] = zPos(q.z); if (!q.x) { q.x = ox; q.y = oy; } if (q.t > 220 + i * 120) { q.done = true; splash(q, q.x, q.y, 0.075, q.dmg); fx.burst(q.x, q.y - U() * 0.07, '#b3e5fc', 7, 0.35); boom('fx_el_ice_hit', q.x, q.y, 0.06, 260); sfx.pop?.(); } }, paint: (q) => pic(cell('bubble_set', 6, 1, c), q.x + Math.sin(i * 2.1) * U() * 0.05, q.y - U() * (0.08 + 0.03 * (i % 3)) - q.t * U() * 0.00006, U() * 0.075 * Math.min(1, q.t / 160)) }); } } });
    },
    gp_match2: (p, st, R, z, px, py, frz) => { // 彩椒三兄弟：红椒点火、黄椒照亮、绿椒下毒轮流来，凑齐 3 色大爆炸
      const c = (p.atkN - 1) % 3; const el = ['fire', 'light', 'poison'][c]; const [tx, ty] = zPos(z); const last = c === 2;
      mvArc(p, el, px, py - U() * 0.06, tx, ty, { img: `fx_el_${el}_shot`, sz: 0.09, dur: 440, hgt: 0.15, rot: true, dmg: st.dmg * (last ? 1 : 0.85), frz, lz: z, onHit: EL_ON[el], onLand: (m) => { splash(m, m.tx, m.ty, 0.07, m.dmg); if (!last) return; for (const [i, e] of ['fire', 'light', 'poison'].entries()) boom(`fx_el_${e}_hit`, m.tx + (i - 1) * U() * 0.06, m.ty, 0.1, 420); boom('fx_firework', m.tx, m.ty, 0.18, 620); splash(m, m.tx, m.ty, 0.17, st.dmg * 1.5); fx.text(m.tx, m.ty - U() * 0.2, '三色齐!', '#ffd54f', 0.85); fx.shake(5, 240); sfx.boom?.(); } });
    },
    gp_all: (p, st, R, z, px, py, frz) => { // 四叶草掌柜：扔 4 片幸运叶，各追各的
      const n = 4 + (st.multi || 0); for (let i = 0; i < n; i++) mvFly(p, 'light', px, py - U() * 0.08, R[i % R.length], { an: -Math.PI / 2 + (i - (n - 1) / 2) * 0.5, v: 0.0013, turn: 0.0065, life: 1900, im: () => sprite('/sprites/battle/fx_duo_mint_leaf.webp'), sz: 0.075, spin: 0.012, glow: '255,225,110', trail: true, under: (m) => Math.hypot(m.x - px, m.y - py + U() * 0.07) < U() * 0.14 /* 叶子在自己身边时从背后过，不盖脸 */, dmg: (st.dmg * 1.6) / n, frz: frz && !i, onHit: EL_ON.light });
    },
  };

  // 四叶草掌柜：每一波打到一半送一样（全场停一下 / 大家打得快 / 替家挡一次）
  let gWave = -1; let gAt = 0; let rush = 0;
  const GIFT = [
    ['全场暂停!', '#ff8a80', () => { for (const z of zombies.filter(on)) stun(z, z.boss ? 700 : 2000); }],
    ['大家快打!', '#ffd54f', () => { rush = 7000; }],
    ['护家一次!', '#a5d6a7', () => { BF.ultGuard = Math.min(2, (BF.ultGuard || 0) + 1); }],
  ];
  function tick(ms) {
    if (rush > 0) { rush -= ms; for (const s of slots) if (s.plant && s.plant.last != null) s.plant.last -= ms * 0.35; }
    const s = slots.find((q) => q.plant?.key === 'gp_all'); if (!s) return;
    if (gWave !== BF.wave) { gWave = BF.wave; gAt = 4500; }
    if (gAt > 0 && zombies.some(on) && (gAt -= ms) <= 0) { const g = GIFT[Math.floor(Math.random() * 3)]; const [x, y] = BF.slotXY(s); g[2](); GP.gifts++; fx.text(x, y - U() * 0.24, g[0], g[1], 1); glows.push({ x, y: y - U() * 0.08, r: U() * 0.3, t: 0, dur: 600, col: '255,235,130', back: true }); fx.burst(x, y - U() * 0.24, '#a5d6a7', 10, 0.3); /* 光在背后，碎片从头顶冒，脸一直看得见 */ sfx.coin?.(); }
  }
  // 和以前按身体算的打法比出来的倍数（scripts/mini-test/bg-gameplants.mjs 会量）
  const MV_K = { gp_moto: 1.4, gp_race: 0.55, gp_hill: 0.7, gp_duo: 1.4, gp_dig: 3.2, gp_pipe: 0.5, gp_jump: 0.55, gp_run: 2, gp_bomb2: 1.8, gp_snow2: 2, gp_go: 2.2, gp_brick2: 0.71, gp_pac: 3.6, gp_bubble2: 1.8, gp_match: 1.5, gp_slice: 1.6, gp_link: 1.5, gp_run2: 1.3, gp_bubble: 0.95, gp_snake: 0.55, gp_plane2: 0.85, gp_bomb: 1.3, gp_match2: 1.4, gp_tank2: 1.3, gp_all: 3.3, gp_sudoku: 1.5, gp_pac2: 0.6, gp_five: 0.5, gp_jungle: 2, gp_gold: 2, gp_mush: 0.65, gp_tank: 2, gp_snow: 0.5, gp_box: 0.8, gp_mush2: 1.1 };
  const GP = { MV, MV_K, tick, gifts: 0 };
  return GP;
}
const pick = (BF) => ({ ctx: BF.ctx, zombies: BF.zombies, slots: BF.slots, posAt: BF.posAt, zPos: BF.zPos, lenOf: BF.lenOf, hurt: BF.hurt, stun: BF.stun, booms: BF.booms, zones: BF.zones, scorches: BF.scorches, fx: BF.fx, glows: BF.glows, modOf: BF.modOf, seen: BF.seen, hiddenFoe: BF.hiddenFoe });
