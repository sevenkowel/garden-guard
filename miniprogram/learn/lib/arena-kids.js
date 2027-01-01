// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 对战：小坚果兵（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { ICE_SLOW } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { ELEMENTS, NUT_KID } from '../../web/traits.js';
import { ROLES, elHit, BAL, sprite } from '../../web/battle.js';
import { FX4 } from '../../web/redraw.js';

export function initKids(BF) {
  const {
    GIANT_BOOM, TRAMP_MS, MAP, slots, modOf, glOf, BOND, kids, rolls, ctx, slotXY, posAt, lenOf, plantSkin, booms, zombies, shots, rings, spikes,
    beams, puffs, plantSay, zones, arcs, orbStars, dangers, fx, ATK_PACE, statOf, SHOT_KEY, faUp, auraOf, foeCue, zPos, seen, hurt, stun, zText, KB_OF,
    KB_RES, faHit, hitFx, muzzle, styleZone, styleHit, splitLob, STAR_FN, nearFoes, THUNDER_FN, shotHit, chill,
  } = BF;

  // ---- 小坚果（12-12 晚：代替藤蔓墙）：坚果自己不打，每隔几秒从身边的路上派一个跟它一样的小坚果，
  //      朝怪物走过去；碰上了就停下来跟它打（怪物被拦住、啃它），小坚果被啃没了就倒下；走太久 / 走到出兵口就散掉
  // 坚果能派兵的地方：每条路上离它最近、够得着的那一点（够不着路的坚果派不了兵）
  function nutSpots(p) {
    const [sx, sy] = slotXY(p.slot);
    const reach = ROLES.nut.range * BF.runit * modOf(p.key).range * 1.2;
    const out = [];
    for (let pi = 0; pi < BF.paths.length; pi++) {
      const L = BF.paths[pi].len; let best = null;
      for (let dd = 0; dd <= L; dd += BF.unit * 0.01) { const [x, y] = posAt(dd, pi); const k = Math.hypot(x - sx, y - sy); if (!best || k < best.k) best = { dd, k }; }
      if (best && best.k <= reach) out.push({ pi, d: Math.min(L * 0.94, Math.max(L * 0.06, best.dd)) });
    }
    return out;
  }
  // 出兵点缓存：射程练大了 / 画面尺寸变了重算（以前算一次就不变）
  function spotsOf(p) {
    const ck = `${modOf(p.key).range}:${BF.unit}:${p.slot.i}`;
    if (p._spK !== ck) { p._spK = ck; p._sp = nutSpots(p); }
    return p._sp;
  }
  // 12-16 坚果不再画射程圈（小坚果是从路上钻出来、沿路走去拦怪物的，圈和它打到哪没关系，孩子以为是攻击范围）：
  // 刚种下 / 点一下 / 拖着选坑时，沿路画一串淡淡的小箭头（细线 V 形），像水波一样往前流；
  // 12-17 晚：不再从坚果脚下斜着连过去（会偏到路边）；没有末尾大箭头，越往前越淡、渐渐没了
  function drawNutSpots(key, x, y, spots, now, a = 1) {
    if (a <= 0) return;
    const ga0 = ctx.globalAlpha;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const sp of spots) {
      const L = BF.paths[sp.pi].len; const len = Math.min(sp.d - L * 0.02, L * 0.22); // 小坚果往怪物来的方向走：沿路画一段
      if (len < BF.unit * 0.1) continue;
      const gap = BF.unit * 0.085; const flow = (now / 26) % gap; // 慢慢往前流
      const sz = Math.max(11, BF.unit * 0.034);
      for (let d = flow; d < len; d += gap) {
        const [cx, cy] = posAt(sp.d - d, sp.pi); const [nx2, ny2] = posAt(sp.d - d - BF.unit * 0.01, sp.pi);
        const an = Math.atan2(ny2 - cy, nx2 - cx);
        const f = d / len; // 0 头 → 1 尾
        const fadeIn = Math.min(1, d / (gap * 1.2)); const fadeOut = Math.pow(1 - f, 1.1); // 一头慢慢出来，一头渐渐没了
        const wave = 0.65 + 0.35 * Math.sin(f * Math.PI * 3 - now / 260); // 一道道往前推的明暗，像水波
        const al = a * 0.95 * fadeIn * fadeOut * wave;
        if (al < 0.02) continue;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(an);
        const ai = sprite('fx_route_arrow');
        if (ai) { const aw = sz * 1.8; ctx.globalAlpha = Math.min(1, al * 1.3); ctx.drawImage(ai, -aw / 2, -aw / 2, aw, aw); ctx.restore(); continue; }
        const v = () => { ctx.beginPath(); ctx.moveTo(-sz * 0.35, -sz * 0.5); ctx.lineTo(sz * 0.3, 0); ctx.lineTo(-sz * 0.35, sz * 0.5); ctx.stroke(); };
        ctx.globalAlpha = al * 0.45; ctx.strokeStyle = '#6d4a26'; ctx.lineWidth = Math.max(4, BF.unit * 0.014); v(); // 很淡的底边，让浅色在土路上看得出
        ctx.globalAlpha = al; ctx.strokeStyle = '#fff6d6'; ctx.lineWidth = Math.max(2.2, BF.unit * 0.008); v();
        ctx.restore();
      }
    }
    ctx.restore(); ctx.globalAlpha = ga0;
  }
  const KID_DIG = 520; const KID_WARN = 3000; // 钻地动画多久；最后几秒开始提醒
  // 12-17 每种坚果的小兵都不一样（方案见聊天记录：地上走 / 天上飞 / 钻地 / 从天上掉下来）
  // mv：walk 地上走（默认）、fly 天上飞、dig 地下拱过去冒出来、drop 从天上砸下来、hop 跳着踩；
  // spd 走路快慢、hp 血、sz 个头、air 拦得住飞的、pass 不停下来（不拦路，边走边打）、n 一次派几个、every 出兵间隔、life 站岗多久
  const NUTX = {
    quick: { spd: 1.15, every: 0.7 }, sun: {}, spore: {}, tall: { spd: 0.6, hp: 1.8, sz: 1.2, air: 1 }, push: { spd: 0.5, hp: 2.2, sz: 1.1 },
    squad: { n: 3, hp: 0.45, sz: 0.95, spd: 1.1, dmg: 0.4 }, pair: { n: 2, hp: 0.7, dmg: 0.6 }, gold: { spd: 0.9 }, frost: {}, aura: { spd: 0.8, hp: 1.3 }, sleepy: {}, calm: {}, split: {},
    grow: { spd: 1.6 }, long: { life: 2, hp: 0.8 }, spike: {}, charge: {}, lava: {}, sweep: { spd: 0.9, hp: 1.2, sz: 1.1 },
    drop: { mv: 'fly', spd: 1.3, pass: 1, air: 1 }, bubble: { mv: 'fly', air: 1 }, candy: { mv: 'fly', air: 1, spd: 0.8 }, hop: { mv: 'hop', spd: 1.4, pass: 1 },
    fall: { mv: 'drop' }, boom: { mv: 'dig' }, shroom: { mv: 'dig' }, erupt: { mv: 'dig' },
  };
  const nx = (k) => NUTX[k.st] || {};
  const kidAir = (k) => !!nx(k).air; // 拦得住飞的怪物
  const FALL_MS = 650; // 流星坚果从天上掉下来要多久
  const kidOut = (k) => !k.gone && !k.under && !(k.fallAt && BF.clock - k.fallAt < FALL_MS); // 在地面上（钻在土里、还在天上往下掉的都不算）
  const kidBlocks = (k) => kidOut(k) && !nx(k).pass; // 怪物会被它拦住
  const kidMax = (p) => (NUT_KID.max + (modOf(p.key).multi || 0)) * (NUTX[p.pst]?.n || 1);
  const kidHp = (p) => NUT_KID.hp * p.power * modOf(p.key).wallHp * (BOND.earth ? 1.4 : 1) * (1 + 0.2 * Math.max(0, BF.wave - 1));
  function nutAct(p, st2) {
    p.spots = spotsOf(p);
    const left = (p.kidT || 0) - BF.clock; if (!p.spots.length || left > 450) return;
    // 场上有怪物（在路上、看得见）才派；同时最多 kidMax 个
    const st = p.pst; const X = NUTX[st] || {};
    if (!zombies.some((z) => !z.dead && z.dist > 0 && (!z.fly || X.air) && seen(z))) return;
    if (kids.filter((k) => k.p === p && !k.gone).length >= kidMax(p)) return;
    if (left > 0) { p.wuN = Math.min(1, (450 - left) / 300); p.wuAt = BF.clock; return; } // 快派兵了：先蓄力（只是样子，派兵的时间不变）
    const md = modOf(p.key);
    p.kidT = BF.clock + NUT_KID.every * (X.every || 1) * (st2.rate / (ROLES.nut.rate * ATK_PACE)) / md.regen;
    // 路有好几条：派到前面怪物最多的那条
    const sp = p.spots.slice().sort((a, b) => zombies.filter((z) => !z.dead && z.pi === b.pi && z.dist < b.d).length - zombies.filter((z) => !z.dead && z.pi === a.pi && z.dist < a.d).length)[0];
    const max = kidHp(p) * (X.hp || 1);
    const mk = (d, extra) => ({ p, st, charge: st === 'charge', hitN: 0, pi: sp.pi, dist: d, hp: max, max, born: BF.clock, life: NUT_KID.life * (X.life || 1), hitAt: -1e9, atkAt: BF.clock, holdAt: -1e9, gone: 0, face: 1, ...extra });
    if (X.mv === 'drop') {
      // 流星坚果：不从出兵点走，直接从天上砸到最前面那只怪物跟前
      const front = zombies.filter((z) => !z.dead && !z.fly && !z.boss && z.dist > 0 && z.pi === sp.pi && seen(z)).sort((a, b) => b.dist - a.dist)[0]; // 不砸 Boss（一落地就被啃没）
      kids.push(mk(front ? Math.max(BF.paths[sp.pi].len * 0.04, front.dist - BF.unit * 0.02) : sp.d, { fallAt: BF.clock, fallZ: front })); // 12-19 记住砸谁：往下掉的时候跟着它走
    } else for (let n = 0; n < (X.n || 1); n++) kids.push(mk(sp.d + n * BF.unit * 0.035, { under: X.mv === 'dig', mini: X.n > 1 }));
    p.kidN = (p.kidN || 0) + 1; if (p.kidN === 3) plantSay(p, 'ult'); // 坚果派第 3 个小坚果时喊招式
    p.last = BF.clock; p.kick = BF.clock; p.seen = BF.clock;
    const [x, y] = posAt(sp.d, sp.pi);
    puffs.push({ x, y, r: BF.unit * 0.05, t: 0, dur: 420, col: '#d7ccc8' }); fx.burst(x, y, '#a1887f', 6, 0.25);
  }
  // 每帧：小坚果往出兵口走（路程变小），前面碰上怪物就停下来打
  function kidsAct(dt) {
    rollsAct(dt);
    for (let i = kids.length - 1; i >= 0; i--) {
      const k = kids[i];
      if (k.gone) { k.gone += dt; if (k.gone > (k.dig ? KID_DIG : 360)) kids.splice(i, 1); continue; }
      const L = BF.paths[k.pi].len; const p = k.p; const md = modOf(p.key);
      // 到时间 / 走到出兵口：不是一下子没了，而是钻回土里（12-14：前面 3 秒先闪、头上倒计时）
      if (BF.clock - k.born > k.life || k.dist <= L * 0.03 || p.slot.plant !== p) {
        k.gone = 1; k.dig = 1;
        const [x, y] = posAt(k.dist, k.pi);
        if ((k.st === 'boom' || k.st === 'erupt') && !k.under && p.slot.plant === p) { kidBoom(k, x, y, 0.5); k.dig = 0; continue; } // 到时间炸一半那么疼
        for (let j = 0; j < 4; j++) puffs.push({ x: x + (j - 1.5) * BF.unit * 0.022, y: y + BF.unit * 0.006, r: BF.unit * 0.022, t: -j * 60, dur: 420, col: '#bcaaa4' });
        fx.burst(x, y, '#8d6e63', 6, 0.18);
        continue;
      }
      const X = nx(k); const spd = (X.spd || 1) * (k.under ? 1.8 : 1);
      if (k.fallAt && BF.clock - k.fallAt < FALL_MS) { // 还在天上往下掉
        // 12-19：以前落点是起跳那一刻定的，掉 0.65 秒怪物早走过去了，砸不到。现在一路跟着目标，落在它脚下
        const fz = k.fallZ; if (fz && !fz.dead && fz.dist > 0 && fz.pi === k.pi) k.dist = Math.max(BF.paths[k.pi].len * 0.04, fz.dist - BF.unit * 0.01);
        continue;
      }
      if (k.fallAt && !k.landed) { // 流星坚果落地：砸一圈、震晕
        k.landed = true; const [x, y] = posAt(k.dist, k.pi);
        for (const z of zombies) if (!z.dead && !z.fly && z.dist > 0 && (z === k.fallZ || Math.hypot(zPos(z)[0] - x, zPos(z)[1] - y) <= BF.unit * 0.12)) { hurt(z, statOf(p).dmg * 3, p, false, { area: true }); if (!z.boss) stun(z, 900); }
        // 12-17：砸得看得见：地上一个裂坑 + 一圈冲击波 + 火花，屏幕抖一下；砸到的怪物头上转星星（stun）
        booms.push({ kind: 'fx_mf_crack', x, y, r: BF.unit * 0.08, t: 0, dur: 900 });
        booms.push({ kind: 'fx_shockwave', x, y, r: BF.unit * 0.15, t: 0, dur: 520 }); booms.push({ kind: 'fx_impact_crit', x, y: y - BF.unit * 0.03, r: BF.unit * 0.07, t: 0, dur: 320 });
        booms.push({ kind: 'fx_el_fire_hit', x, y: y - BF.unit * 0.02, r: BF.unit * 0.06, t: 0, dur: 320 }); fx.burst(x, y, '#ffb74d', 14, 0.45); fx.shake(4, 220);
      }
      if (X.mv === 'fly' || X.air) k.fly = X.mv === 'fly';
      if (k.st === 'sun' && k.hp < k.max) k.hp = Math.min(k.max, k.hp + k.max * 0.06 * dt / 1000); // 晒太阳：慢慢回血
      if (k.st === 'lava' && BF.clock - (k.lavaAt || 0) > 700) { k.lavaAt = BF.clock; const [x, y] = posAt(k.dist, k.pi); styleZone({ p }, 'fire', x, y, BF.unit * 0.045, 1500, { dps: statOf(p).dmg * 0.4 }); } // 熔岩脚印
      // 贴上的怪物（按画面上的距离算，哪条路都算）：停下来打，打完才接着走
      const [kx, ky] = posAt(k.dist, k.pi);
      let foe = null; let fd = BF.unit * (NUT_KID.reach + 0.02) * (k.under ? 1.2 : 1);
      for (const z of zombies) {
        if (z.dead || (z.fly && (!kidAir(k) || k.under)) || z.dist <= 0) continue;
        const [zx, zy] = zPos(z); const d = Math.hypot(zx - kx, zy - ky);
        if (d < fd) { fd = d; foe = z; }
      }
      if (k.under && foe) { // 钻地的：拱到怪物脚下，顶出来（打一下、晕一下），然后在怪堆里接着打
        k.under = false; k.popAt = BF.clock;
        hurt(foe, statOf(p).dmg * 1.5, p, false, { area: true }); if (!foe.boss) stun(foe, 450); foe.jolt = BF.clock;
        booms.push({ kind: 'fx_mf_crack', x: kx, y: ky, r: BF.unit * 0.07, t: 0, dur: 420 }); fx.burst(kx, ky, '#8d6e63', 10, 0.3);
        if (k.st === 'erupt') styleZone({ p }, 'fire', kx, ky, BF.unit * 0.08, 2600, { dps: statOf(p).dmg * 0.5 });
        if (k.st === 'shroom') styleZone({ p }, 'cloud', kx, ky, BF.unit * 0.09, 3000, { dps: statOf(p).dmg * 0.35 });
        continue;
      }
      if (k.under) foe = null;
      if (X.pass) { // 不停下来的：边走边打
        if (k.st === 'drop' && BF.clock - k.atkAt > 800) { // 星盾坚果：飞过怪物头顶就往下砸星星
          const t = zombies.find((z) => !z.dead && z.dist > 0 && Math.abs(zPos(z)[0] - kx) < BF.unit * 0.06 && Math.abs(zPos(z)[1] - ky) < BF.unit * 0.08);
          if (t) { k.atkAt = BF.clock; k.hitAt2 = BF.clock; hurt(t, statOf(p).dmg * 1.1, p, false); const [x, y] = zPos(t); booms.push({ kind: 'fx_hit', x, y: y - BF.unit * 0.05, r: BF.unit * 0.05, t: 0, dur: 240 }); fx.burst(x, y - BF.unit * 0.08, '#ffd54f', 6, 0.3); }
        }
        if (k.st === 'hop' && foe && BF.clock - k.atkAt > 500) { // 弹弹坚果：跳到怪物头上踩一脚，再跳到下一只
          k.atkAt = BF.clock; k.leapAt = BF.clock; hurt(foe, statOf(p).dmg * 1.6, p, false); if (!foe.boss) stun(foe, 350);
          const [x, y] = zPos(foe); booms.push({ kind: 'fx_impact', x, y: y - BF.unit * 0.08, r: BF.unit * 0.06, t: 0, dur: 260 });
          k.dist = Math.max(L * 0.03, k.dist - BF.unit * 0.11);
        }
        if (BF.clock - k.holdAt > 150) {
          const nd = k.dist - (L / (BAL.walkMs * (MAP.walk || 1))) * NUT_KID.speed * (md.kidSpd || 1) * spd * dt;
          const [x0] = posAt(k.dist, k.pi); const [x1] = posAt(nd, k.pi); if (Math.abs(x1 - x0) > 0.01) k.face = x1 < x0 ? -1 : 1; k.dist = nd;
        }
        continue;
      }
      if (k.st === 'candy' && BF.clock - (k.candyAt || 0) > 2000 && zombies.some((z) => !z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - kx, zPos(z)[1] - ky) < BF.unit * 0.1)) { // 糖果城堡：撒糖，旁边的怪物停下来捡
        k.candyAt = BF.clock;
        for (const z of zombies) if (!z.dead && !z.boss && z.dist > 0 && Math.hypot(zPos(z)[0] - kx, zPos(z)[1] - ky) < BF.unit * 0.1) stun(z, 450);
        booms.push({ kind: 'fx_candy_scatter', x: kx, y: ky + BF.unit * 0.01, r: BF.unit * 0.08, t: 0, dur: 900 }); // 地上撒开一把糖
      }
      if (foe) {
        if (BF.clock - k.atkAt >= NUT_KID.hitMs / (md.kidAtk || 1) && BF.clock >= (p.sleepUntil || 0)) {
          k.atkAt = BF.clock; k.hitAt2 = BF.clock; k.hitN++;
          const ram = k.charge; k.charge = false;
          hurt(foe, statOf(p).dmg * (ram ? 2.5 : 1) * (1 + 0.12 * (k.grow || 0)) * (X.dmg || 1) * (k.mini && k.st === 'split' ? 0.5 : 1) * (k.rage ? 1.6 : 1), p, false, { freeze: k.st === 'frost' && k.hitN % 3 === 0 });
          if (k.st === 'grow' && (k.grow || 0) < 6) { k.grow = (k.grow || 0) + 1; k.max *= 1.08; k.hp *= 1.08; } // 教练坚果：越打越壮
          if (k.st === 'push' && !foe.dead && !foe.boss) foe.dist = Math.max(0, foe.dist - 0.012 * lenOf(foe)); // 松果城墙：顶着往回推
          if (k.st === 'sweep' && k.hitN % 3 === 0) { // 熊猫竹：抡竹子扫一圈
            for (const o of zombies) if (o !== foe && !o.dead && !o.fly && o.dist > 0 && Math.hypot(zPos(o)[0] - kx, zPos(o)[1] - ky) <= BF.unit * 0.1) hurt(o, statOf(p).dmg, p, false, { area: true });
            booms.push({ kind: 'fx_mf_sweep', x: kx, y: ky - BF.unit * 0.04, r: BF.unit * 0.1, t: 0, dur: 320 });
          }
          if (ram && !foe.dead) { // 冲锋：第一下撞得重，撞退一段
            if (!foe.boss) foe.dist = Math.max(0, foe.dist - 0.05 * lenOf(foe));
            const [x, y] = zPos(foe); booms.push({ kind: 'fx_impact_crit', x, y: y - BF.unit * 0.04, r: BF.unit * 0.08, t: 0, dur: 320 }); fx.shake(2, 120);
          }
          if (k.st === 'bubble' && k.hitN % 3 === 0 && !foe.dead && !foe.boss) { // 泡泡：裹起来往回推一段、这会儿动不了
            foe.bubbleUntil = BF.clock + 900; stun(foe, 900); foe.dist = Math.max(0, foe.dist - 0.05 * lenOf(foe));
          }
          chill(foe, (p.icy ? 0.6 : ROLES.nut.slow) + md.slowK, 900, BF.clock);
          if (md.bounceWall && BF.clock - (foe.bounceAt ?? -1e9) > 1600) {
            foe.bounceAt = BF.clock; foe.dist = Math.max(0, foe.dist - BF.unit * (foe.boss ? 0.04 : 0.09));
            const [x, y] = zPos(foe); rings.push({ x, y, r: BF.unit * 0.06, t: 0, color: '#4dd0e1', thin: true });
          }
          const [x, y] = zPos(foe);
          booms.push({ kind: 'fx_impact', x, y: y - BF.unit * 0.04, r: BF.unit * 0.06, t: 0, dur: 260 });
          fx.burst(x, y - BF.unit * 0.03, '#8d6e63', 5, 0.28);
        }
      } else if (BF.clock - k.holdAt > 150) { // 每种走得快慢不一样
        const nd = k.dist - (L / (BAL.walkMs * (MAP.walk || 1))) * NUT_KID.speed * (md.kidSpd || 1) * (k.charge ? 2.6 : 1) * spd * dt;
        const [x0] = posAt(k.dist, k.pi); const [x1] = posAt(nd, k.pi);
        if (Math.abs(x1 - x0) > 0.01) k.face = x1 < x0 ? -1 : 1;
        k.dist = nd;
      }
    }
  }
  // 怪物被小坚果拦住：啃它；尖刺扎它、冰霜冻它；小坚果被啃没了倒下（爆炸的炸一圈）
  // 小坚果炸开（爆炸类绝招 / 爆炸兵）：一圈打旁边的怪物
  function kidBoom(k, x, y, mul = 1) {
    const dmg = 12 * k.p.power * mul * Math.max(modOf(k.p.key).wallBoom || 0, k.st === 'boom' || k.st === 'erupt' ? 2 : 0);
    for (const o of zombies) if (!o.dead && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= BF.unit * 0.16) hurt(o, dmg, k.p, false, { area: true });
    booms.push({ kind: 'fx_explosion', x, y, r: BF.unit * 0.16, t: 0, dur: 380 });
    sfx.hit();
  }
  // 12-16 滚坚果：每帧往出兵口滚，路上撞到的地上怪物各打一次、撞退；撞到 Boss 或滚够一段就碎掉
  function rollsAct(dt) {
    for (let i = rolls.length - 1; i >= 0; i--) {
      const o = rolls[i]; const L = BF.paths[o.pi].len;
      const [x0] = posAt(o.dist, o.pi);
      o.t += dt; o.dist -= (L / 12000) * dt; o.spin += dt / 220; // 慢慢滚：整条路要滚 12 秒
      const [x, y] = posAt(o.dist, o.pi); if (Math.abs(x - x0) > 0.01) o.dir = x < x0 ? 1 : -1; // 往左滚逆时针转，往右滚顺时针
      let end = o.dist <= L * 0.03 || o.d0 - o.dist > L * 0.35 || o.p.slot.plant !== o.p;
      for (const z of zombies) {
        if (end || z.dead || z.fly || z.dist <= 0 || o.hit.has(z)) continue;
        const [zx, zy] = zPos(z); if (Math.hypot(zx - x, zy - y) > BF.unit * 0.075) continue;
        o.hit.add(z); hurt(z, o.dmg, o.p, false); z.jolt = BF.clock;
        booms.push({ kind: 'fx_impact', x: zx, y: zy - BF.unit * 0.04, r: BF.unit * 0.06, t: 0, dur: 240 });
        if (z.boss) end = true; else if (!z.dead) z.dist = Math.max(0, z.dist - 0.04 * lenOf(z));
      }
      if (end) { rolls.splice(i, 1); for (let j = 0; j < 3; j++) puffs.push({ x: x + (j - 1) * BF.unit * 0.03, y, r: BF.unit * 0.03, t: -j * 40, dur: 420, col: '#bcaaa4' }); fx.burst(x, y - BF.unit * 0.04, '#8d6e63', 8, 0.3); }
    }
  }
  // 护盾花光环里的小坚果：泡泡盾好着（挡过一下要等 6 秒再套上）
  function kidShield(k) {
    const [kx, ky] = posAt(k.dist, k.pi);
    for (const s of slots) {
      const q = s.plant;
      if (!q || q.fa !== 'shield') continue;
      if (Math.hypot(slotXY(s)[0] - kx, slotXY(s)[1] - ky) > auraOf(q)) continue;
      if (BF.clock - (k.shieldAt ?? -1e9) > 6000 / faUp(q)) return true;
    }
    return false;
  }
  function chewKid(z, k, dt) {
    const md = modOf(k.p.key);
    z.blockT = BF.clock; k.holdAt = BF.clock; k.hitAt = BF.clock;
    let ch = (z.boss ? NUT_KID.bossChew : NUT_KID.chew * (z.type === 'bucket' ? 1.3 : 1)) * dt / 1000;
    if (BF.clock < BF.kidGodUntil) ch = 0; // 守护者的大招：5 秒打不倒
    if (k.st === 'gold' && BF.clock - k.born < 3000) ch = 0; // 黄金坚果：刚出来 3 秒金光护体
    if (ch > 0 && kidShield(k)) { faHit('shield'); k.shieldAt = BF.clock; ch = 0; const [bx2, by2] = posAt(k.dist, k.pi); fx.burst(bx2, by2 - BF.unit * 0.06, '#b3e5fc', 10, 0.3); fx.text(bx2, by2 - BF.unit * 0.15, '挡!', '#81d4fa', 0.5); } // 护盾花：泡泡盾挡一下
    if (kids.some((g) => g.st === 'aura' && kidOut(g) && Math.hypot(posAt(g.dist, g.pi)[0] - posAt(k.dist, k.pi)[0], posAt(g.dist, g.pi)[1] - posAt(k.dist, k.pi)[1]) < BF.unit * 0.13)) ch *= 0.5; // 守护者旁边的少掉一半
    k.hp -= ch;
    if (k.st === 'spore' && BF.clock - (k.sporeAt || 0) > 1000) { k.sporeAt = BF.clock; hurt(z, statOf(k.p).dmg * 0.6, k.p, true); const [x, y] = zPos(z); puffs.push({ x, y: y - BF.unit * 0.03, r: BF.unit * 0.04, t: 0, dur: 500, col: '#9ccc65' }); } // 蘑菇坚果：喷孢子
    if (k.st === 'sleepy' && !z.boss) { z.sleepAcc = (z.sleepAcc || 0) + dt; if (z.sleepAcc > 2500) { z.sleepAcc = 0; stun(z, 1500); foeCue(z, 'Zzz', '#b39ddb'); } } // 暖暖坚果：啃着啃着睡着了
    if (k.st === 'calm') { // 冷静坚果：拦住的放不出本事；脚下一圈淡蓝色，隔一会儿冒字
      z.skT = Math.max(z.skT || 0, BF.clock + 1200); z.calmUntil = BF.clock + 400;
      if (BF.clock - (z.calmCueAt || -1e9) > 3500) { z.calmCueAt = BF.clock; const [cx, cy] = zPos(z); fx.text(cx, cy - BF.unit * 0.17, z.skill ? '冷静！放不出本事' : '冷静下来', '#4fc3f7', 0.6); }
    }
    const thorn = Math.max(md.thorn || 0, k.st === 'spike' ? 1 : 0);
    if (k.st === 'spike' && BF.clock - (k.spikeAt || 0) > 700) { k.spikeAt = BF.clock; const [sx, sy] = zPos(z); spikes.push({ x: sx, y: sy + BF.unit * 0.045, t: 0 }); }
    if (thorn) {
      z.thornAcc = (z.thornAcc || 0) + 10 * k.p.power * thorn * md.dmg * dt / 1000;
      if (z.thornAcc >= 1) { const n = Math.floor(z.thornAcc); z.thornAcc -= n; hurt(z, n, k.p, true); }
    }
    if (md.iceWall) chill(z, 0.6, 1500, BF.clock);
    if (k.hp <= 0 && !k.gone) {
      k.hp = 0; k.gone = 1;
      const [x, y] = posAt(k.dist, k.pi);
      for (let i = 0; i < 5; i++) puffs.push({ x: x + (Math.random() - 0.5) * BF.unit * 0.08, y: y + (Math.random() - 0.5) * BF.unit * 0.04, r: BF.unit * 0.03, t: -i * 30, dur: 480, col: '#a1887f' });
      fx.burst(x, y, '#6d4c41', 10, 0.32);
      if (md.wallBoom || k.st === 'boom' || k.st === 'erupt') kidBoom(k, x, y);
      if (k.st === 'pair') { // 12-19 花生搭档：一颗倒下，另一颗回满血、打得更狠
        const mate = kids.find((o) => o !== k && o.p === k.p && o.st === 'pair' && !o.gone && !o.rage);
        if (mate) { mate.rage = 1; mate.hp = mate.max; const [mx, my] = posAt(mate.dist, mate.pi); fx.burst(mx, my - BF.unit * 0.04, '#ff7a9c', 10, 0.3); fx.text?.(mx, my - BF.unit * 0.08, '我来！', '#ff7a9c'); }
      }
      if (k.st === 'split' && !k.mini) for (let n = 0; n < 2; n++) kids.push({ ...k, kidsSplit: 1, mini: true, hp: k.max * 0.4, max: k.max * 0.4, gone: 0, born: BF.clock, life: 6000, dist: k.dist + (n - 0.5) * BF.unit * 0.04, holdAt: -1e9, atkAt: BF.clock, hitAt: -1e9 }); // 黏土坚果：分成两个小的
    }
  }

  function shotsAct(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      if (s.kind === 'lob') {
        s.t += dt;
        if (s.t < 0) continue;
        // 12-17 抛出去的东西跟着落点那只怪走（以前落点出手时就定死，飞 0.6 秒怪走开了，测试里 4 发只中 1 发）；
        // 那只半路死了，就落到旁边另一只身上；附近都没怪就落在原地
        if (!s.ghost && s.dur > 1) {
          if (s.lz === undefined) {
            s.lz = null; let bd = BF.unit * (s.small ? 0.06 : 0.1); // 晚出手的（连发、散射）出手时怪已经走了一点，范围放宽些
            for (const z of zombies) { if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z); const d = Math.hypot(zx - s.tx, zy - s.ty); if (d < bd) { bd = d; s.lz = z; s.ldx = s.tx - zx; s.ldy = s.ty - zy; } }
          } else if (s.lz && (s.lz.dead || s.lz.dist <= 0)) {
            const ox = s.tx; const oy = s.ty; s.lz = null; s.lost = true; let bd = BF.unit * 0.16;
            for (const z of zombies) { if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z); const d = Math.hypot(zx - ox, zy - oy); if (d < bd) { bd = d; s.lz = z; s.ldx = 0; s.ldy = 0; } }
          }
          if (s.lz) { const [zx, zy] = zPos(s.lz); s.tx = zx + s.ldx; s.ty = zy + s.ldy; }
        }
        const t = Math.min(1, s.t / s.dur);
        s.x = s.sx + (s.tx - s.sx) * t;
        s.y = s.sy + (s.ty - s.sy) * t - Math.sin(t * Math.PI) * BF.unit * (s.arc || 0.25);
        if (s.split && t >= 0.5) { splitLob(s); shots.splice(i, 1); continue; }
        if (t >= 1 && s.timer) { // 定时炸弹：落地先亮 1 秒预警圈，到时间原地大炸
          // 粘在落点那只怪物身上（它走，圈跟着走），1 秒后在它脚下炸
          const o = s; const st = o.stick && !o.stick.dead && Math.hypot(zPos(o.stick)[0] - o.tx, zPos(o.stick)[1] - o.ty) < o.splash ? o.stick : null;
          const d = { x: o.tx, y: o.ty, r: o.splash * 1.6, t: 0, dur: 1000, col: '255,82,82', z: st, img: 'fx_pineapple_bomb' };
          d.fn = () => shots.push({ kind: 'lob', gl: o.gl, x: d.x, y: d.y, sx: d.x, sy: d.y, tx: d.x, ty: d.y, t: 0, dur: 1, p: o.p, dmg: o.dmg, splash: o.splash * 1.6, color: '#ff7043', ghost: true });
          dangers.push(d);
          shots.splice(i, 1); continue;
        }
        if (t >= 1 && s.land) { faHit('lobHit'); s.land(s); shots.splice(i, 1); continue; } // 12-19 蘑菇道具：落地自己处理
        if (t >= 1) {
          let lobHit = 0;
          if (s.awk) BF.awPop(s.tx, s.ty - BF.unit * 0.04, s.p);
          for (const z of zombies) {
            if (z.dead || Math.hypot(zPos(z)[0] - s.tx, zPos(z)[1] - s.ty) > s.splash) continue;
            lobHit++; hurt(z, s.dmg, s.p, false, { area: true, freeze: s.frz });
            if (s.log) { s.log.hits++; hitFx(z, s.p.role, s.color, s.rgb); }
          }
          if (!s.ghost) faHit(lobHit ? 'lobHit' : s.lost && !s.lz ? 'lobOver' : s.lz === null && !s.lost ? 'lobNoTgt' : 'lobMiss');
          // 12-12 蘑菇「抛投」：落地留一摊酱（走过去变慢），不炸火球，溅一圈酱汁
          if (s.sauce) {
            zones.push({ kind: 'sauce', x: s.tx, y: s.ty, r: s.splash * 1.15, t: 0, dur: s.sauce.ms, slow: s.sauce.slow });
            for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; puffs.push({ x: s.tx + Math.cos(a) * s.splash * 0.6, y: s.ty + Math.sin(a) * s.splash * 0.4, r: BF.unit * 0.025, t: -k * 10, dur: 380, col: k % 2 ? '#ffe082' : '#e64a19' }); }
          }
          // 余波：0.5 秒后原地再炸一次（小一点）
          if (s.after) shots.push({ kind: 'lob', gl: s.gl, x: s.tx, y: s.ty, sx: s.tx, sy: s.ty, tx: s.tx, ty: s.ty, t: -500, dur: 1, p: s.p, dmg: s.dmg * s.after, splash: s.splash * 0.85, color: '#ff7043', ghost: true });
          if (s.honey) styleZone(s, 'honey', s.tx, s.ty, s.splash * 1.15, 3200, { slow: 0.55 });
          // 12-17：4 颗先蹦向旁边的怪（离落点近的先挑，没炸到的优先），附近没怪的才随便往四周蹦（以前全是四周乱蹦，测试里多半落空）
          const popNear = s.chainpop ? zombies.filter((z) => !z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - s.tx, zPos(z)[1] - s.ty) <= s.splash * 3)
            .map((z) => ({ z, d: Math.hypot(zPos(z)[0] - s.tx, zPos(z)[1] - s.ty) + (Math.hypot(zPos(z)[0] - s.tx, zPos(z)[1] - s.ty) <= s.splash ? s.splash * 2 : 0) })).sort((u, v) => u.d - v.d) : [];
          if (s.chainpop) for (let k = 0; k < 4; k++) { // 连环爆：蹦出 4 颗爆米花，各自再小炸一下
            const a = (k / 4) * Math.PI * 2 + 0.4; const pz = popNear.length ? popNear[k % popNear.length].z : null; const [px2, py2] = pz ? zPos(pz) : [s.tx + Math.cos(a) * s.splash * 1.4, s.ty + Math.sin(a) * s.splash * 0.8];
            shots.push({ kind: 'lob', gs: s.gs, gl: s.gl, lz: pz, ldx: 0, ldy: 0, x: s.tx, y: s.ty, sx: s.tx, sy: s.ty, tx: px2, ty: py2, t: -120 - k * 90, dur: 340, arc: 0.08, p: s.p, dmg: s.dmg * 0.3, splash: s.splash * 0.5, color: '#fff3c4', small: true, img: 'fx_popcorn', imgW: 0.034, pop: true });
          }
          if (!s.small) rings.push({ x: s.tx, y: s.ty, r: s.splash, t: 0, color: s.color });
          if (!s.sauce && !s.honey) booms.push({ kind: BF.skinShotOf(s.p)?.hit || (s.chainpop || s.pop ? 'fx_popcorn_burst' : 'fx_explosion'), x: s.tx, y: s.ty, r: s.splash * GIANT_BOOM[s.gl || 0], own: s.p, t: 0, dur: (s.small ? 300 : 380) * (1 + 0.1 * (s.gl || 0)) });
          fx.burst(s.tx, s.ty, s.color, (s.small ? 4 : 12) + 4 * Math.min(4, s.gl || 0), 0.32 * GIANT_BOOM[s.gl || 0]);
          if (s.gl >= 3 && !s.small) fx.shake(2, 100); // 练满的炮弹落地震一下
          sfx.hit();
          shots.splice(i, 1);
        }
        continue;
      }
      if (s.delay > 0) { s.delay -= dt; continue; }
      if (!s.fired) { s.fired = true; muzzle(s); }
      if (s.target.dead) {
        // 目标已经倒下：找最近的另一只，找不到就消失
        const next = zombies.filter((z) => !z.dead && !s.hit.has(z) && seen(z)).sort((a, b) => Math.hypot(zPos(a)[0] - s.x, zPos(a)[1] - s.y) - Math.hypot(zPos(b)[0] - s.x, zPos(b)[1] - s.y))[0];
        if (!next || Math.hypot(zPos(next)[0] - s.x, zPos(next)[1] - s.y) > BF.unit * 0.5) { shots.splice(i, 1); continue; }
        s.target = next;
      }
      if (STAR_FN[s.st]) { if (s.kind === 'star') s.dmg *= 1 + 0.25 * (s.bounce || 0); (THUNDER_FN[s.p?.key] || STAR_FN[s.st])(s); // 星星不弹了：本来能弹几下，折成伤害
        shots.splice(i, 1); continue; } // 激光、连锁电、回旋镖、雷球、花瓣风暴：出手就算，不飞豆子
      const [tx, ty] = zPos(s.target);
      const dx = tx - s.x; const dy = ty - BF.unit * 0.04 - s.y;
      const dist = Math.hypot(dx, dy);
      const step = BF.unit * 0.0016 * dt * (s.arrow ? 1.8 : s.tracer ? 1.6 : 1);
      if (s.nova) s.gs = Math.min(s.g0 * 2.4, s.gs + dt * 0.0035);
      if (dist <= step + BF.unit * 0.02) {
        hurt(s.target, s.dmg, s.p, false, { freeze: s.frz });
        s.frz = false;
        s.hit.add(s.target);
        // 绝招「炸开」：打中的地方炸开一小团，旁边的怪物也挨一半
        const bm = s.p && modOf(s.p.key).burst;
        if (bm) {
          for (const o of zombies) if (o !== s.target && !o.dead && Math.hypot(zPos(o)[0] - tx, zPos(o)[1] - ty) <= BF.unit * 0.09) hurt(o, s.dmg * 0.5 * bm, s.p, false, { area: true });
          const ec = ELEMENTS[s.el] || ELEMENTS.none;
          rings.push({ x: tx, y: ty - BF.unit * 0.04, r: BF.unit * 0.09, t: 0, color: ec.color, fill: true });
          for (let k = 0; k < 4; k++) puffs.push({ x: tx + (Math.random() - 0.5) * BF.unit * 0.08, y: ty - BF.unit * 0.04 + (Math.random() - 0.5) * BF.unit * 0.05, r: BF.unit * 0.03, t: -k * 25, dur: 420, col: ec.color });
        }
        // 穿了系列皮肤：命中闪光换成这个系列的（冰冻的还是冰）
        const vfx = s.p && plantSkin(s.p.key).vfx; const hfx = vfx || (!s.ice && s.p && plantSkin(s.p.key).fx); // 主题皮肤、植物专属的：打中也放自己的（以前只有大招才放）
        const ehit = !hfx && (BF.snowShot(s) && sprite('fx_icebean_hit') ? 'fx_icebean_hit' : s.ice ? elHit('ice') : s.kind === 'pea' && elHit(s.el));
        const skh = s.p && SHOT_KEY[s.p.key];
        if (!hfx && skh?.hit && sprite(skh.hit)) booms.push({ kind: skh.hit, x: tx, y: ty - BF.unit * 0.05, r: BF.unit * skh.hitR, t: 0, dur: 360 });
        const own = BF.shotImg(s); // 12-31 重画的子弹自己有炸开、散掉两格：打中接着播
        if (own === 'fx_pea_shot') booms.push({ kind: 'fx_beanhit', x: tx, y: ty - BF.unit * 0.05, r: BF.unit * 0.06, t: 0, dur: 300, fl: Math.cos(s.ang || 0) < 0 }); // 2027-01-01 豆子打中：六格，往哪边飞就往哪边炸
        else if (own && own !== skh?.hit && FX4.has(own)) booms.push({ kind: own, x: tx, y: ty - BF.unit * 0.05, r: BF.unit * (skh?.sz || 0.085) * 0.6, t: 0, dur: 240, u0: 0.47 });
        if (skh?.shake) fx.shake(skh.shake, 90);
        if (skh?.spin && !s.target.dead) { stun(s.target, 450 + 250 * (modOf(s.p.key).smile || 0)); if (Math.random() < 0.3) zText(s.target, '嘻嘻~', '#ff8a80'); } // 平安果：砸中的笑晕一下
        if (s.st) styleHit(s, tx, ty);
        else if (ehit && sprite(ehit)) booms.push({ kind: ehit, x: tx, y: ty - BF.unit * 0.05, r: BF.unit * 0.06, t: 0, dur: 260 });
        else if (!hfx && (own !== 'fx_pea_shot' || !FX4.has(own))) booms.push({ kind: s.ice ? 'fx_slow' : 'fx_hit', x: tx, y: ty - BF.unit * 0.05, r: BF.unit * (s.ice ? 0.06 : 0.045), t: 0, dur: s.ice ? 260 : 180 });
        if (hfx) booms.push({ kind: `fx_${hfx}_hit`, x: tx, y: ty - BF.unit * 0.05, r: BF.unit * 0.06, t: 0, dur: 300 }); // 穿着皮肤：不管哪种打法，打中都放皮肤自己的炸开、散掉
        if (!s.st && !BF.own4(s)) fx.burst(tx, ty - BF.unit * 0.04, s.ice ? '#9fe3ff' : s.kind === 'star' ? '#ffd23f' : s.kind === 'sun' ? '#ffe066' : '#9ccc65', s.ice ? 7 : 4, 0.18);
        if (s.st) s.target.jolt = BF.clock; else if (s.kind === 'pea' || s.kind === 'star') shotHit(s, tx, ty);
        // 12-15 大豌豆砸中：一圈冲击波、屏幕一震；练满的把怪物撞退一小段（Boss 不退）
        if (s.big) {
          booms.push({ kind: 'fx_shockwave', x: tx, y: ty - BF.unit * 0.03, r: BF.unit * 0.04 * s.gs, t: 0, dur: 420 });
          fx.burst(tx, ty - BF.unit * 0.05, '#c5f07a', 6 + Math.round(s.gs * 3), 0.3);
          if (s.gs >= 4 || glOf(s.p) >= 3) { fx.shake(4, 160); if (!s.target.dead && !s.target.boss) s.target.dist = Math.max(0, s.target.dist - 0.04 * lenOf(s.target)); }
        }
        if (s.ice && !s.target.dead) chill(s.target, ICE_SLOW.k, ICE_SLOW.ms, BF.clock);
        if (s.orbit) orbStars.push({ z: s.target, x: tx, y: ty, t: 0, dur: 520, dmg: s.orbDmg, p: s.p, an: Math.random() * 6 });
        if (s.nova) { // 超新星炸开：一朵星光、一圈冲击波，旁边的挨六成
          booms.push({ kind: sprite('fx_gl_nova') ? 'fx_gl_nova' : 'fx_sun_hit', x: tx, y: ty - BF.unit * 0.05, r: BF.unit * 0.1 * Math.sqrt(s.gs), t: 0, dur: 420, add: true });
          booms.push({ kind: 'fx_shockwave', x: tx, y: ty - BF.unit * 0.02, r: BF.unit * 0.09, t: 0, dur: 380 }); fx.burst(tx, ty - BF.unit * 0.05, '#ffd6f5', 10, 0.3);
          for (const o of nearFoes(tx, ty, BF.unit * 0.14, s.target)) { hurt(o, s.dmg * 0.6, s.p, false, { area: true }); o.jolt = BF.clock; }
        }
        if (s.kind === 'spring' && !s.target.dead) {
          const z = s.target; const kd = (z.boss ? 0.3 : 1) * (s.sst === 'hop' ? 0.25 : 1) * s.p.role.knock * modOf(s.p.key).knock * lenOf(z); // 12-17 连跳：每只只弹回一点（以前每只都整段弹回，像普通弹簧打得老远）
          if (s.sst === 'high' && !z.boss && !z.fly && !z.vault && !(BF.clock < (z.rideCd || 0)) && !(BF.clock < (z.steadyUntil || 0))) { // 高弹：整只弹飞往回落（借撑杆跳的动作），落地砸旁边的
            // 12-19 蹦床草：伸出藤蔓把怪物抓到自己的蹦床上，蹦两下，再高高地弹回路的后面（以前和普通弹簧一样直接往回推）
            const sl = slots.find((q) => q.plant === s.p); const [spx, spy] = sl ? slotXY(sl) : [s.sx ?? tx, s.sy ?? ty];
            const o = s; z.hideUntil = BF.clock + TRAMP_MS; if (z.elite) z.rideCd = BF.clock + TRAMP_MS + 3000; z.vault = { ms: TRAMP_MS, tramp: { p: o.p, x0: tx, y0: ty, px: spx, py: spy - BF.unit * 0.05, launched: false }, t0: BF.clock, d0: z.dist, d1: Math.max(0, z.dist - kd * 1.6 * (z.elite ? KB_RES.elite.k : 1)), fn: (q) => { const [lx, ly] = zPos(q); for (const n of zombies) if (!n.dead && n.dist > 0 && Math.hypot(zPos(n)[0] - lx, zPos(n)[1] - ly) <= BF.unit * 0.09) hurt(n, o.dmg * (n === q ? 0.5 : 0.7), o.p, false, { area: true }); booms.push({ kind: 'fx_shockwave', x: lx, y: ly, r: BF.unit * 0.08, t: 0, dur: 380 }); } };
          } else { z.kbNext = KB_OF[s.p.key] || null; z.dist = Math.max(0, z.dist - kd); }
          if (s.sst === 'snow' && !z.fly) styleZone(s, 'ice', tx, ty + BF.unit * 0.02, BF.unit * 0.08, 2400, { slow: 0.35 });
          if (s.sst === 'moon') stun(z, 1000);
        }
        // 弹射：跳到附近另一只（越弹越疼）；穿透：豌豆接着飞向后面那只
        if (s.bounce > 0 || s.pierce > 0) {
          const next = zombies.filter((z) => !z.dead && !s.hit.has(z) && seen(z) && Math.hypot(zPos(z)[0] - tx, zPos(z)[1] - ty) <= BF.unit * 0.3)
            .sort((a, b) => Math.hypot(zPos(a)[0] - tx, zPos(a)[1] - ty) - Math.hypot(zPos(b)[0] - tx, zPos(b)[1] - ty))[0];
          if (next) {
            const [nx, ny] = zPos(next);
            if (s.bounce > 0) {
              if (s.sst === 'hop') arcs.push({ x1: tx, y1: ty - BF.unit * 0.05, x2: nx, y2: ny - BF.unit * 0.05, t: 0, dur: 340, seed: Math.random() * 100 }); // 连跳：细电弧，不乱抖
              else beams.push({ x1: tx, y1: ty - BF.unit * 0.05, x2: nx, y2: ny - BF.unit * 0.05, t: 0, zig: true });
              s.bounce--;
              s.dmg *= 1 + modOf(s.p.key).ramp;
            } else s.pierce--;
            s.target = next; s.x = tx; s.y = ty; s.trail = []; continue;
          }
        }
        shots.splice(i, 1);
        continue;
      }
      if (s.kind === 'pea' || s.kind === 'star') { (s.trail ||= []).push([s.x, s.y]); if (s.trail.length > 7) s.trail.shift(); }
      s.x += (dx / dist) * step; s.y += (dy / dist) * step;
      s.ang = Math.atan2(dy, dx);
    }
  }

  return {
    nutSpots, spotsOf, drawNutSpots, KID_DIG, KID_WARN, nx, kidAir, FALL_MS, kidBlocks, kidMax, kidHp, nutAct, kidsAct, kidShield, chewKid, shotsAct,
  };
}
