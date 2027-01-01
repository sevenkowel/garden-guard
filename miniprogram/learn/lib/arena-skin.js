// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 对战：新皮肤的主题本事（2026-12-26，方案 docs/design/2026-12-26-皮肤重做方案.md）
// 穿着新皮肤的植物，射程里有怪时每隔 GAP 放一次：西游变分身、恐龙大吼、魔法星星雨、机甲护盾弹飞、特战空投、海盗船炮。六样强弱一样，都按「这株自己打几秒」算（SEC），不看品质
// 怎么算公平：吼退 push 毫秒的路（按路长和走速算，不同地图一样多），变慢 0.5×2.4 秒，都约等于拖住 1.2 秒，伤害各 0.6 份；分身不拖怪，伤害给 1.3 份
// 护盾只弹 1 只，弹 fling 毫秒的路（等于 4 只各 push），伤害 0.6 份；空投和船炮不拖怪，伤害 1.3 份
// 后三样攒够了还要等时机：护盾等怪走过半路、空投等 3 只怪、船炮等打倒 10 只；一直等不到也会放（wait），不然打得快的孩子看不到
// 改了数值跑 node scripts/mini-test/bg-skin3.mjs，会量六样各多打了多少
import { sfx } from '../../web/sound.js';
import { sprite, elShot, elHit, BAL } from '../../web/battle.js';
import { FXF } from '../../web/art.js';
import { SKIN_THEMES } from '../../web/data.js';

export const SK3 = { first: 5000, gap: 36000, sec: 7, clone: 5200, shots: 8, push: 1200, fling: 4800, wait: 6000, kills: 10, balls: 5 };
export function initSkin(BF) {
  const { ctx, posAt, zombies, booms, slots, slotXY, zPos, fx } = BF;
  const clones = []; const bolts = []; const log = { dmg: {} }; for (const k of Object.keys(SKIN_THEMES)) { log[k] = 0; log.dmg[k] = 0; }
  const sampleOf = (p) => BF.themeOfPlant(p.key).sample;
  const artOf = (p) => sampleOf(p) && BF.skinShotOf(p)?.im; // 植物专属的：飞出去、掉下来的都是它自己的子弹，打中放它自己的炸开、散掉
  const themeOf = (p) => BF.themeOfPlant(p.key).t;
  // 主题图没到齐时用现成的特效顶着
  const FALL = { west: 'fx_poof', dino: 'fx_shockwave', magic: 'fx_el_light_hit', mech: 'fx_shield_hit', swat: 'fx_explosion', sea: 'fx_explosion' };
  const themeFx = (p, t) => sampleOf(p) ? `fx_${sampleOf(p).key}_hit` : (BF.themeOfPlant(p.key).ready && sprite(`fx_theme_${t}`) ? `fx_theme_${t}` : FALL[t]);
  const boom = (kind, x, y, r, dur) => booms.push({ kind, x, y, r, t: 0, dur });
  const shows = []; // 植物专属的护盾、星星雨：先看见它自己那样东西（lead 毫秒，fall 从多高掉下来），再炸开、散掉
  const show = (p, x, y, r, lead, fall = 0) => shows.push({ n: sampleOf(p).key, x, y, r, lead, fall, t: 0 });
  const hit = (p, z, dmg) => { if (z.dead) return; const h0 = z.hp; BF.hurt(z, dmg, p, true); log.dmg[themeOf(p)] += Math.max(0, h0 - Math.max(0, z.hp)); };
  const inRange = (p, px, py) => { const r = Math.max(BF.statOf(p).range, BF.unit * 0.6); return zombies.filter((z) => !z.dead && z.dist > 0 && BF.seen(z) && !BF.hiddenFoe(z) && Math.hypot(zPos(z)[0] - px, zPos(z)[1] - py) <= r).sort((a, b) => b.dist - a.dist); };
  // 这一次一共打多少：这株自己打 SEC 秒的伤害
  const pool = (p) => { const s = BF.statOf(p); return (s.dmg / Math.max(200, s.rate)) * 1000 * SK3.sec; };

  // 怪最多的那一片：中心那只、周围的一圈
  const crowd = (foes) => { const near = (z) => { const [a, b] = zPos(z); return foes.filter((o) => Math.hypot(zPos(o)[0] - a, zPos(o)[1] - b) < BF.unit * 0.2); }; return foes.slice(0, 6).map((z) => [z, near(z)]).sort((a, b) => b[1].length - a[1].length)[0][0]; };
  const around = (x, y, r) => zombies.filter((z) => !z.dead && z.dist > 0 && BF.seen(z) && Math.hypot(zPos(z)[0] - x, zPos(z)[1] - y) <= r);
  const downs = () => Object.values(BF.mobKills).reduce((a, b) => a + b, 0); // 这一局一共打倒几只
  const front = () => zombies.filter((z) => !z.dead && z.dist > 0 && BF.seen(z) && !BF.hiddenFoe(z)).sort((a, b) => (b.dist / BF.lenOf(b)) - (a.dist / BF.lenOf(a)))[0]; // 离家最近的（不管这株打不打得到）
  // 攒到 sk3T 以后还要等什么：返回 true 就放
  const READY = {
    mech: (p) => p.sk3T >= SK3.gap && (p.sk3T >= SK3.gap + SK3.wait || (() => { const z = front(); return z && z.dist > BF.lenOf(z) * 0.55; })()),
    swat: (p, foes) => p.sk3T >= SK3.gap && (foes.length >= 3 || p.sk3T >= SK3.gap + SK3.wait),
    sea: (p) => p.sk3T >= SK3.gap * 0.6 && (downs() - (p.sk3K || 0) >= SK3.kills || p.sk3T >= SK3.gap * 1.5),
  };
  const DO = {
    west(p, x, y, foes) { // 旁边冒一团云，出来一个分身，跟着打 5 秒
      const side = (p.aimDir || -1) * -1; const cx = Math.max(BF.unit * 0.08, Math.min(BF.w - BF.unit * 0.08, x + side * BF.unit * 0.13)); const cy = y + BF.unit * 0.03;
      boom(themeFx(p, 'west'), cx, cy - BF.unit * 0.05, BF.unit * 0.12, 620); sfx.pop();
      clones.push({ p, x: cx, y: cy, t: 0, n: 0, dmg: pool(p) * 1.3 / SK3.shots, dir: p.aimDir || -1, kick: -1e9 });
    },
    dino(p, x, y, foes) { // 大吼一声：最靠近家的 4 只一起往回滑，Boss 只晃一下
      const z0 = foes[0]; const [zx, zy] = zPos(z0); const an = Math.atan2(zy - y, zx - x);
      waves.push({ p, x, y: y - BF.unit * 0.06, an, t: 0, dur: 620 }); sfx.roar(); fx.shake(5, 260);
      const list = foes.slice(0, 4); const d = pool(p) * 0.6 / list.length;
      for (const z of list) { if (sampleOf(p)) { const [a, b] = zPos(z); boom(themeFx(p, 'dino'), a, b - BF.unit * 0.06, BF.unit * 0.07, 420); } hit(p, z, d); if (!z.dead) { if (z.boss) BF.stun(z, 500); else z.dist = Math.max(1, z.dist - BF.lenOf(z) / BAL.walkMs * SK3.push); } }
    },
    magic(p, x, y, foes) { // 星星雨落在怪最多的那一片，一圈都变慢 2.4 秒
      const [cx, cy] = zPos(crowd(foes));
      if (sampleOf(p)) for (const [i, q] of [[-0.13, 0.02], [0.12, -0.05], [0, 0.06]].entries()) show(p, cx + BF.unit * q[0], cy + BF.unit * (q[1] - 0.06), BF.unit * 0.1, 360 + i * 60, BF.unit * 0.5);
      else boom(themeFx(p, 'magic'), cx, cy - BF.unit * 0.06, BF.unit * 0.24, 1100); sfx.skill?.('light');
      rains.push({ p, x: cx, y: cy, t: 0, done: false });
    },
    mech(p, x, y, foes) { // 离家最近的那只面前弹出一面护盾，把它弹回去一大段；Boss 只晃一下
      const z = front() || foes[0]; const [sx, sy] = posAt(Math.min(BF.lenOf(z), z.dist + BF.unit * 0.05), z.pi || 0);
      if (sampleOf(p)) show(p, sx, sy - BF.unit * 0.07, BF.unit * 0.13, 260); else boom(themeFx(p, 'mech'), sx, sy - BF.unit * 0.07, BF.unit * 0.15, 760); sfx.clang(); fx.shake(4, 200);
      hit(p, z, pool(p) * 0.6); if (!z.dead) { if (z.boss) BF.stun(z, 500); else { z.kbNext = 'spin'; z.dist = Math.max(1, z.dist - BF.lenOf(z) / BAL.walkMs * SK3.fling); } }
    },
    swat(p, x, y, foes) { // 箱子吊着小伞落在怪最多的地方，落地炸一圈
      const [cx, cy] = zPos(crowd(foes)); drops.push({ p, k: 'swat', x: cx, y: cy, t: 0, fall: 620, dur: 640, r: BF.unit * 0.22, dx: 0, h: BF.unit * 0.6 });
    },
    sea(p, x, y, foes, part) { // 五颗炮弹从右上方一颗接一颗砸下来，一颗砸一只（怪少就多砸几下）
      for (let i = 0; i < SK3.balls; i++) { const z = foes[i % foes.length]; const [a, b] = zPos(z); drops.push({ p, k: 'sea', z, x: a, y: b, t: -i * 170, fall: 380, dur: 560, r: BF.unit * 0.13, dx: BF.unit * 0.3, h: BF.unit * 0.55, dmg: pool(p) * 1.3 * part / SK3.balls }); }
      sfx.shoot();
    },
  };
  const waves = []; const rains = []; const drops = [];
  function land(b) { // 箱子、炮弹落地那一下
    fx.shake(b.k === 'swat' ? 6 : 3, b.k === 'swat' ? 260 : 120); sfx.boom();
    if (b.k === 'swat') { const l = around(b.x, b.y, BF.unit * 0.24); for (const z of l) hit(b.p, z, pool(b.p) * 1.3 / l.length); return; }
    const z = b.z.dead ? around(b.x, b.y, BF.unit * 0.3)[0] : b.z; if (z) hit(b.p, z, b.dmg); // 瞄的那只已经倒了，就砸旁边的
  }

  function skinAct(ms) {
    for (const s of slots) {
      const p = s.plant; const t = p && themeOf(p); if (!t || !DO[t]) continue;
      if (BF.clock < (p.sleepUntil || 0)) continue;
      const [x, y] = slotXY(s); const foes = inRange(p, x, y); if (!foes.length) continue;
      p.sk3T = (p.sk3T ?? SK3.gap - SK3.first) + ms; // 有怪在射程里才攒
      if (READY[t] ? !READY[t](p, foes) : p.sk3T < SK3.gap) continue;
      const part = Math.min(1, p.sk3T / SK3.gap); p.sk3T = 0; if (t === 'sea') p.sk3K = downs(); p.kick = BF.clock; log[t]++;
      BF.plantSay(p, 'sk'); DO[t](p, x, y, foes, part); fx.text(x, y - BF.unit * 0.2, `${sampleOf(p)?.skill || SKIN_THEMES[t].skill}！`, '#fff3cf', 0.8);
    }
    for (let i = clones.length - 1; i >= 0; i--) {
      const c = clones[i]; c.t += ms;
      if (!slots.some((s) => s.plant === c.p)) { clones.splice(i, 1); continue; } // 本尊被换掉了
      if (c.t > SK3.clone) { boom(themeFx(c.p, 'west'), c.x, c.y - BF.unit * 0.05, BF.unit * 0.1, 460); clones.splice(i, 1); continue; }
      if (c.n < SK3.shots && c.t >= 500 + (c.n * (SK3.clone - 900)) / SK3.shots) {
        const z = inRange(c.p, c.x, c.y)[0]; if (!z) continue; // 没怪就等着，时间到了少打几下
        c.n++; c.kick = BF.clock; c.dir = zPos(z)[0] > c.x ? 1 : -1; bolts.push({ p: c.p, x0: c.x, y0: c.y - BF.unit * 0.07, z, t: 0, dur: 300, dmg: c.dmg });
      }
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i]; b.t += ms; if (b.t < b.dur) continue;
      bolts.splice(i, 1); if (b.z.dead) continue; const [zx, zy] = zPos(b.z);
      boom(shotOf(b.p).hit, zx, zy - BF.unit * 0.05, BF.unit * 0.06, 300); hit(b.p, b.z, b.dmg);
    }
    for (let i = waves.length - 1; i >= 0; i--) { waves[i].t += ms; if (waves[i].t >= waves[i].dur) waves.splice(i, 1); }
    for (let i = shows.length - 1; i >= 0; i--) { shows[i].t += ms; if (shows[i].t >= shows[i].lead + 420) shows.splice(i, 1); }
    for (let i = rains.length - 1; i >= 0; i--) {
      const r = rains[i]; r.t += ms; if (r.t < 420) continue; rains.splice(i, 1); // 星星落到地上那一下才算
      const list = zombies.filter((z) => !z.dead && z.dist > 0 && BF.seen(z) && Math.hypot(zPos(z)[0] - r.x, zPos(z)[1] - r.y) <= BF.unit * 0.24);
      for (const z of list) { hit(r.p, z, pool(r.p) * 0.6 / list.length); if (!z.dead) BF.chill(z, 0.5, 2400, BF.clock); }
      fx.burst(r.x, r.y - BF.unit * 0.04, '#ffd6f0', 12, 0.35);
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const b = drops[i]; const t0 = b.t; b.t += ms; if (b.z && !b.z.dead && b.t < b.fall) [b.x, b.y] = zPos(b.z); // 炮弹跟着怪走
      if (t0 < b.fall && b.t >= b.fall) land(b);
      if (b.t >= b.fall + b.dur) drops.splice(i, 1);
    }
  }
  // 分身扔的：有自己的子弹就用自己的，没有就用它属性的
  function shotOf(p) { const s = BF.skinShotOf(p); if (s) return s; const el = (p.els || []).find((e) => e !== 'none'); const n = el ? elShot(el) : 'fx_pea_shot'; const im = sprite(n); return { im, ar: im ? im.height / im.width : 1, hit: el ? elHit(el) : 'fx_hit' }; }

  function drawSkinFx(now) {
    for (const c of clones) {
      const sk = BF.plantSkin(c.p.key); const busy = BF.clock - c.kick < 320; const base = BF.awImg(c.p, 'a') || sprite(BF.sprOf(c.p.key)); if (!base) continue;
      const im = (!BF.awImg(c.p, 'a') && BF.actPic(c.p, BF.clock - c.kick)?.im) || (busy && ((BF.awImg(c.p, 'a') && BF.awImg(c.p, 'b')) || (sk.p2 && sprite(sk.p2)))) || base;
      const a = Math.min(1, Math.max(0, (c.t - 200) / 220)) * Math.min(1, (SK3.clone - c.t) / 260); if (a <= 0) continue;
      const sz = BF.unit * 0.2 * (im.width / base.width); const hop = Math.abs(Math.sin(now / 210)) * BF.unit * 0.008;
      BF.softGlow(c.x, c.y - BF.unit * 0.05, BF.unit * 0.13, '255,214,110', 0.55 * a);
      ctx.save(); ctx.globalAlpha = a * 0.92; ctx.translate(c.x, c.y - hop); ctx.scale(c.dir > 0 ? -1 : 1, 1); ctx.drawImage(im, -sz / 2, BF.unit * 0.05 - sz * 0.85, sz, sz * (im.height / im.width)); ctx.restore();
    }
    for (const w of waves) { // 声波朝怪那边推过去（图朝右画的，转到要去的方向）
      const t = w.t / w.dur; const n = themeFx(w.p, 'dino'); const fr = artOf(w.p) || (FXF[n] ? sprite(`${n}_f${Math.min(3, Math.floor(t * 4))}`) || sprite(n) : sprite(n)); if (!fr) continue;
      const own = n === 'fx_theme_dino'; const s = BF.unit * (own ? 0.36 : 0.2 + 0.2 * t); const d = BF.unit * (0.06 + 0.2 * t); const flip = Math.cos(w.an) < 0;
      ctx.save(); ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3; ctx.translate(w.x + Math.cos(w.an) * d, w.y + Math.sin(w.an) * d); ctx.rotate(w.an); if (flip) ctx.scale(1, -1);
      const h = s * (fr.height / fr.width); ctx.drawImage(fr, -s / 2, -h / 2, s, h); ctx.restore();
    }
    for (const o of shows) {
      const k = o.t / o.lead; const u = (o.t - o.lead) / 420; const im = sprite(k < 1 ? `fx_${o.n}_shot_f1` : `fx_${o.n}_hit_f${u < 0.42 ? 0 : 1}`); if (!im) continue;
      const s = o.r * 2 * (k < 1 ? (o.fall ? 0.7 : 0.6 + 0.5 * Math.min(1, k * 2)) : 1); const hh = s * im.height / im.width; const a = k < 1 ? Math.min(1, k * 5) : u < 0.7 ? 1 : (1 - u) / 0.3;
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(o.x, o.y - (k < 1 ? o.fall * (1 - k) : 0)); if (k < 1 && o.fall) ctx.rotate(Math.PI / 2); ctx.drawImage(im, -s / 2, -hh / 2, s, hh); ctx.restore();
    }
    for (const b of drops) { // 第 1 格一路掉下来，落地后放第 2～4 格
      if (b.t < 0) continue; const n = themeFx(b.p, b.k); const own = n === `fx_theme_${b.k}`; const air = b.t < b.fall; const k = b.t / b.fall; const u = (b.t - b.fall) / b.dur;
      const im = !air && sampleOf(b.p) ? sprite(`${n}_f${u < 0.45 ? 0 : 1}`) || sprite('fx_explosion') : air ? artOf(b.p) || sprite(own ? `${n}_f0` : 'fx_el_fire_shot') : sprite(`${n}_f${u < 0.36 ? 1 : u < 0.7 ? 2 : 3}`) || sprite(n); if (!im) continue;
      const q = 1 - k; const x = b.x + (air ? b.dx * q : 0); const y = b.y - BF.unit * 0.05 - (air ? b.h * q : 0); const s = b.r * 2 * (air && !own ? 0.6 : 1); const hh = s * im.height / im.width;
      ctx.save(); ctx.globalAlpha = air ? Math.min(1, k * 5) : u < 0.7 ? 1 : (1 - u) / 0.3; ctx.translate(x, y); if (air) ctx.rotate(b.k === 'swat' ? (own ? 0 : Math.PI / 2) + Math.sin(b.t / 130) * 0.1 : own ? 0 : Math.atan2(b.h, -b.dx)); if (air && !own && b.k === 'sea') ctx.scale(1, -1); ctx.drawImage(im, -s / 2, -hh / 2, s, hh); ctx.restore();
    }
    for (const b of bolts) {
      const { im, ar } = shotOf(b.p); if (!im) continue; const k = b.t / b.dur; const [zx, zy] = zPos(b.z); const ty = zy - BF.unit * 0.05;
      const x = b.x0 + (zx - b.x0) * k; const y = b.y0 + (ty - b.y0) * k; const bw = BF.unit * 0.1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ty - b.y0, zx - b.x0)); if (zx < b.x0) ctx.scale(1, -1); ctx.drawImage(im, -bw * 0.62, -bw * ar / 2, bw, bw * ar); ctx.restore();
    }
  }
  return { skinAct, drawSkinFx, skinLog: () => ({ ...log, clones: clones.length, foes: zombies.filter((z) => !z.dead).map((z) => [z.type, +(z.dist / BF.unit).toFixed(2), BF.seen(z), BF.clock < z.slowUntil, z]) }), skinNow: () => { for (const s of slots) if (s.plant && themeOf(s.plant)) s.plant.sk3T = SK3.gap * 1.6; } };
}
