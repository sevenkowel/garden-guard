// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { performance } from '../../dom/globals.js';
// 对战：升级选卡、种植物、伤害排行、植物详情（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { isMini } from '../../web/platform.js';
import { PLANTS } from '../../web/data.js';
import { isIcy, uiIcon, drawSkinned } from '../../web/art.js';
import { sfx, startBgm, bgmFor } from '../../web/sound.js';
import { esc } from '../../web/app.js';
import { rqOf, qCard, woodFrame, ribbonTitle, artBtn, elIcon } from '../../web/kit.js';
import { ELEMENTS, elementsOf, elementPower, specialOf, NUT_KID } from '../../web/traits.js';
import { ROLES, roleOf, roleText, peaStyle, mushForm, flowerAura, flowerFa, roleIcon, cardPower, milestones, milestoneText, BAL, SPRITE_DIR, sprite, plantArt } from '../../web/battle.js';

export function initPick(BF) {
  const {
    TRAIT_MAX, TRAIT_FOCUS, traitDesc, traitsOf, applyTraitMod, deck, co, d0, night, mapKey, MAP, RULE, MOD, NP, HEARTS, AUTO, link, coopOn, slots,
    modOf, ensureSpecial, dmgBy, kids, runMulti, runTr, runMax, $, ctx, cue, overlay, snap, setCue, drawHearts, slotXY, posAt, plantImg, plantSkin,
    booms, plantSay, fx, ATK_PACE, statOf, auraOf, faHit, CHEST, chestN, nutSpots, drawNutSpots, kidMax, kidHp, banner, sprOf, showIntro, maybeGift,
    afterGift, closeOverlay, snapField,
  } = BF;

  // ---- 升级 3 选 1 ----
  const overlayOpen = () => !overlay.hidden || !!BF.placing;
  const emptySlots = () => slots.filter((s) => s.open && !s.plant);
  // 12-19 夜：种新植物可以种在没开的坑上（种下就开了）：有空坑先用空坑，没空坑才亮没开的坑。以前开坑要单独占一次升级
  // 12-19 夜：种得越多，后面出来的怪物血越厚：超过 GARDEN_FREE 株，每多一株 +GARDEN_K（满屏 18 株约 ×2.9）
  const gardenK = () => 1 + BAL.gardenK * Math.max(0, slots.filter((s) => s.plant).length - BAL.gardenFree);
  const placeSlots = () => { const e = emptySlots(); return e.length ? e : slots.filter((s) => !s.open); };
  // 自动选：有空坑就先种新植物（种在射程里路最多的坑），没空坑就选强化

  function autoPick() {
    if (BF.finished) return;
    const empty = placeSlots();
    const pref = (AUTO.prefer || []).map((k) => BF.current.find((x) => x.kind === 'new' && x.key === k)).find(Boolean);
    const o = (empty.length && (pref || BF.current.find((x) => x.kind === 'new'))) || BF.current.find((x) => x.kind !== 'new') || BF.current[0];
    if (o.kind !== 'new') { apply(o); return; }
    const reach = roleOf(o.key).range * BF.runit;
    let best = empty[0]; let bestN = -1;
    for (const sl of empty) {
      const [sx, sy] = slotXY(sl); let n = 0;
      for (const pp of BF.paths) for (let dd = 0; dd <= pp.len; dd += BF.unit * 0.02) { const pi = BF.paths.indexOf(pp); const [x, y] = posAt(dd, pi); if (Math.hypot(x - sx, y - sy) <= reach) n++; }
      if (n > bestN) { bestN = n; best = sl; }
    }
    plantAt(o.key, best.i);
  }
  const planted = () => [...new Set(slots.filter((s) => s.plant).map((s) => s.plant.key))];

  // 金色升级的选项：练过、没练满的特技，最多 3 个（每株植物一个）
  function goldOpts() {
    const list = [];
    for (const s of slots) {
      const k = s.plant?.key; if (!k || list.some((o) => o.key === k)) continue;
      const t = traitsOf(k).filter((x) => { const l = runTr[k]?.[x.key] || 0; return l > 0 && l < TRAIT_MAX; }).sort((a, b) => (runTr[k][b.key] || 0) - (runTr[k][a.key] || 0))[0];
      if (t) list.push({ kind: 'trait', key: k, tr: t.key, gold: true });
    }
    return list.sort(() => Math.random() - 0.5).slice(0, 3);
  }
  function makeOptions() {
    // 12-19 夜：新植物自己会开坑了，二选一的「开新坑」换成「白送一株新植物」（先给场上还没有的）
    if (BF.forkNext) { const fresh = deck.filter((k) => !slots.some((s) => s.plant?.key === k)); const pool = fresh.length ? fresh : deck; return [{ kind: 'new', key: pool[Math.floor(Math.random() * pool.length)], fork: true }, { kind: 'dare', fork: true }]; }
    if (BF.goldNext) { const g = goldOpts(); if (g.length) return g; BF.goldNext = false; }
    const opts = [];
    const hasPlant = slots.some((s) => s.plant);
    // 第一株：先给能打的（辅助花、拦路坚果单独种打不死怪物）；卡组里全是辅助就随便
    const fighters = deck.filter((k) => !roleOf(k).support && roleOf(k) !== ROLES.nut);
    const firstPool = fighters.length ? fighters : deck;
    if (placeSlots().length) for (const k of hasPlant ? deck : firstPool) opts.push({ kind: 'new', key: k, w: hasPlant ? 3 : 10 });
    if (hasPlant) {
      for (const k of planted()) {
        const r = roleOf(k);
        // 12-13：通用的「更疼」「更快」之外，每类植物自己的特技（没练满的）；坚果只出特技（数量、速度、攻击力这些）
        if (r !== ROLES.nut) { opts.push({ kind: 'dmg', key: k, w: 1.4 }); opts.push({ kind: 'rate', key: k, w: 1.4 }); }
        // 12-15：已经练了 1～2 级的特技更容易再出（×2.5），一局能练满几个、看到巨大化
        for (const t of traitsOf(k)) { const tl = runTr[k]?.[t.key] || 0; opts.push({ kind: 'trait', key: k, tr: t.key, w: (r === ROLES.nut ? 1.6 : 1.1) * (tl && tl < TRAIT_MAX ? TRAIT_FOCUS : 1) }); } // 12-16：练满还能接着练（不封顶）
      }
      if (BF.hearts < HEARTS) opts.push({ kind: 'heal', w: BF.hearts <= 2 ? 3 : 1 });
      opts.push({ kind: 'all', w: 1 });
    }
    // 按权重抽 3 个不一样的；同一株植物只出一张（以前「强化 毒雾豆」「新植物 毒雾豆」会一起出，孩子分不清）
    const out = [];
    let bag = opts.slice();
    while (out.length < 3 && bag.length) {
      const total = bag.reduce((a, o) => a + o.w, 0);
      let r = Math.random() * total;
      const i = bag.findIndex((o) => (r -= o.w) <= 0);
      const o = bag.splice(i < 0 ? 0 : i, 1)[0];
      out.push(o);
      if (o.key) bag = bag.filter((x) => x.key !== o.key);
    }
    return out;
  }
  function shortDesc(t) {
    const parts = String(t).split(/[，,；;]/).map((x) => x.trim()).filter(Boolean);
    return parts.find((x) => x.length >= 6) || parts[0] || '';
  }
  function optHtml(o) {
    const nm = o.key ? esc(PLANTS[o.key].name) : '';
    const art = o.key ? plantArt(o.key, 64) : (o.kind === 'heal' ? `<span class="bt-big-ic perk"><img class="bt-perk" src="${SPRITE_DIR}ui_heart.webp" width="64" height="64" alt="" draggable="false"></span>`
      // 开新坑、阳光加油的图是横的，放大一点才和旁边的卡差不多高；红心放在同样大的框里，三张卡的名字对齐（第 29 轮）
      : o.kind === 'dare' ? `<span class="bt-big-ic perk">${uiIcon('sword', 64)}</span>`
      : `<span class="bt-big-ic perk"><img class="bt-perk" src="${SPRITE_DIR}${o.kind === 'slot' ? 'perk_slot' : 'perk_all'}.webp" width="84" height="84" alt="" draggable="false"></span>`);
    const r = o.key ? roleOf(o.key) : null;
    const md = o.key ? modOf(o.key) : null;
    const tdef = o.kind === 'trait' ? traitsOf(o.key).find((t) => t.key === o.tr) : null;
    const tn = tdef ? (runTr[o.key]?.[o.tr] || 0) + 1 : 0;
    const [tag, title, desc] = {
      // 12-13：强化卡统一成「一行名字 + 两行以内说明」，三张卡一样高；特技第几级写在顶上的标签里
      trait: [o.gold ? (tn >= TRAIT_MAX ? '金色·练满！' : `金色 ${tn}/${TRAIT_MAX}`) : tn > TRAIT_MAX ? `超越 +${tn - TRAIT_MAX}` : tn === TRAIT_MAX ? '练满！' : `特技 ${tn}/${TRAIT_MAX}`, nm, tdef ? `<b class="bt-up-nm">${esc(tdef.name)}</b><span class="bt-up-tx">${esc(tn === TRAIT_MAX && tdef.last ? tdef.last : traitDesc(o.key, tdef))}</span>` : ''],
      // 说明用每种的 tip（12 个字以内，两行放得下）；没有 tip 就从 desc 里挑一句
      new: [slots.some((x) => x.plant?.key === o.key) ? '再种一株' : '新植物', nm, `${roleIcon(o.key, 16)} ${roleText(o.key).tip || shortDesc(roleText(o.key).desc || '')}`],
      dmg: ['强化', nm, `<b class="bt-up-nm">更疼</b><span class="bt-up-tx">伤害 +40%</span>`],
      rate: ['强化', nm, `<b class="bt-up-nm">更快</b><span class="bt-up-tx">打得快 +30%</span>`],
      multi: ['强化', nm, r === ROLES.star ? '多弹 1 只怪物、多发 1 枚' : '每次多发 1 枚'],
      range: ['强化', nm, '攻击范围 +25%'],
      heal: ['全局', '修好家门', '家回 1 颗心'],
      slot: ['全局', '开新坑', '多开放 1 个种植坑'],
      dare: ['挑战', '接受挑战', '下一波精英多一倍，守住经验翻倍'],
      all: ['全局', '阳光加油', '所有植物打得更快 +15%'],
    }[o.kind];
    const rq = o.key ? ` rq-${rqOf(o.key)}` : '';
    // 植物：带品质卡框的卡面（名字写在卡框的名字牌上）；开新坑这类全局能力：大图标 + 名字
    const face = o.key ? qCard(o.key, 64, 'bt-ck') : `${art}<b>${title}</b>`;
    return `<button class="bt-opt kind-${o.kind === 'new' ? 'new' : o.key ? 'up' : 'all'}${rq}${tn >= TRAIT_MAX || o.gold ? ' tr-max' : ''}" data-i="${o.i}"><span class="bt-tag">${tag}</span>${face}<span class="bt-desc">${desc}</span></button>`;
  }

  function showPick() {
    if (!BF.pendingPicks || BF.finished) return;
    BF.paused = true;
    BF.current = makeOptions().map((o, i) => ({ ...o, i }));
    if (!BF.current.length) { BF.pendingPicks = 0; closeOverlay(); return; }
    if (AUTO) { setTimeout(autoPick, 0); return; }
    drawPick();
  }
  function drawPick() {
    const opening = !BF.started; const gold = BF.current.some((o) => o.gold);
    snapField();
    overlay.hidden = false;
    overlay.classList.add('drawer');
    overlay.innerHTML = `<div class="panel bt-pick bt-drawer${gold ? ' gold' : ''}">
      <div class="bt-pick-title">${BF.current.some((o) => o.fork) ? `${uiIcon('sword', 24)} 守住第 ${BF.wave} 波！<small>选一个：白送一株植物，还是接受挑战</small>` : gold ? `${uiIcon('star', 24)} 金色升级！<small>打倒了 Boss：选一个特技直接升 1 级</small>` : opening ? (slots.some((s) => s.plant) ? `${uiIcon('gift', 24)} 开局加成<small>还能选 ${BF.pendingPicks} 次</small>` : `${uiIcon('plants', 24)} 先种一株植物`) : `${uiIcon('up', 24)} 升到 Lv.${BF.level}！选一个能力${BF.pendingPicks > 1 ? `<small>还能选 ${BF.pendingPicks} 次</small>` : ''}`}</div>
      <div class="bt-opts n${Math.min(3, BF.current.length)}">${BF.current.map((o) => (co ? `<div class="bt-opt-wrap">${optHtml(o)}${giftable(o) ? `<button class="bt-gift" data-gift="${o.i}">${uiIcon('gift', 16)} 送给${esc(co.mateName)}</button>` : ''}</div>` : optHtml(o))).join('')}</div>
      ${coopOn() && BF.started && BF.giftsLeft ? `<div class="bt-gift-note">可以把卡送给${esc(co.mateName)}，这局还能送 ${BF.giftsLeft} 次</div>` : ''}
      ${gold || BF.current.some((o) => o.fork) ? '' : `<button class="btn small ghost" data-a="refresh" ${BF.refreshLeft > 0 ? '' : 'disabled'}>${uiIcon('sync', 18)} 换一批（还剩 ${BF.refreshLeft} 次）</button>`}
    </div>`;
  }
  // ---- 选好新植物以后：直接在战场上种（能种的坑亮起来；点坑先预览植物和射程，再点 ✓ 才种下） ----
  // 提示和 ✓ ✗ 都画在画布上：小程序里画布是原生层，叠在画布上的网页按钮会被盖住

  function startPlacing(key) {
    BF.pickKey = key;
    BF.placing = { key, sel: null, rec: bestSlot(key) };
    // 选卡时垫的战场截图也收起来：手机上画布不是原生层时，截图（z-index 1）会盖住活的战场，点了坑看不到反应
    overlay.hidden = true; overlay.innerHTML = ''; snap.hidden = true;
    BF.paused = true;
    setPlaceBar();
  }
  function endPlacing() { BF.placing = null; setPlaceBar(); }
  // 12-20：推荐坑（种植时坑上放一颗小星星，种哪还是孩子定）：打怪物的挑射程里路最多的；辅助花挑身边植物最多的；坚果挑离路最近的
  function bestSlot(key) {
    const es = placeSlots(); if (!es.length) return null;
    const ro = roleOf(key); const reach = ro.range * BF.runit * modOf(key).range;
    let best = es[0]; let bn = -Infinity;
    for (const sl of es) {
      const [sx, sy] = slotXY(sl); let n = 0;
      if (ro.support) for (const q of slots) { if (!q.plant) continue; const [qx, qy] = slotXY(q); if (Math.hypot(qx - sx, qy - sy) <= reach) n += 1000; }
      for (let pi = 0; pi < BF.paths.length; pi++) {
        for (let dd = 0; dd <= BF.paths[pi].len; dd += BF.unit * 0.02) {
          const [x, y] = posAt(dd, pi); const k = Math.hypot(x - sx, y - sy);
          if (ro === ROLES.nut) n = Math.max(n, 1e5 - k); else if (k <= reach) n++;
        }
      }
      if (n > bn) { bn = n; best = sl; }
    }
    return best.i;
  }
  // 选坑时底栏换成「换一张卡」（对方送的卡必须种下，不能换）
  function setPlaceBar() {
    const on = !!BF.placing;
    $('#bt-speed').hidden = on; $('#bt-skill').hidden = on; $('#bt-calc').hidden = on; BF.waterBar?.(on);
    $('#bt-repick').hidden = !on || BF.giftPlanting;
  }
  // ✓ ✗ 的位置：坑的下面；坑太靠下就放到植物头顶上
  function placeBtns() {
    const [x, y] = slotXY(slots[BF.placing.sel]);
    const ps = BF.unit * 0.16; const r = Math.max(15, BF.unit * 0.04); // 12-20：按钮改小（以前 0.055）
    let by = y + ps * 0.9 + r;
    if (by + r > BF.h - 6) by = y - ps * 0.8 - r;
    const cx = Math.min(BF.w - r * 2.5, Math.max(r * 2.5, x));
    return { r, no: [cx - r * 1.35, by], ok: [cx + r * 1.35, by] };
  }
  function drawPlacing(now) {
    const ps = BF.unit * 0.16;
    ctx.fillStyle = 'rgba(8,16,28,.5)'; ctx.fillRect(0, 0, BF.w, BF.h);
    // 能种的坑：画面压暗，只把土坑亮出来（12-20 去掉一闪一闪的黄圈：太抢眼）
    const k = 0.5 + 0.5 * Math.sin(now / 240);
    const slotEmpty = sprite('slot_empty');
    for (const s of placeSlots()) {
      const [x, y] = slotXY(s); const cy = y + ps * 0.3; const sw = ps * 1.15;
      if (slotEmpty) ctx.drawImage(slotEmpty, x - sw / 2, cy - sw / 2, sw, sw);
      const star = s.i === BF.placing.rec && BF.placing.sel == null && sprite('/sprites/icons/ui_star_gold.webp');
      if (star) { const st = ps * 1.05; ctx.drawImage(star, x - st / 2, cy - sw * 0.95 - st / 2 - 5 * k, st, st); }
    }
    // 选中的坑：射程圈 + 植物预览 + ✗ ✓
    if (BF.placing.sel != null) {
      const [x, y] = slotXY(slots[BF.placing.sel]);
      const ro = roleOf(BF.placing.key);
      const rr = ro.range * BF.runit * modOf(BF.placing.key).range * (MOD.range || 1) * (mushForm(BF.placing.key)?.reach || 1);
      // 圈的圆心放在坑的中心（和上面亮着的黄圈、植物脚下的土坑同心），边是慢慢转的米黄虚线（12-12）
      const cy = y + ps * 0.3;
      const ring = (rad, fill, line) => {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, cy, rad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.lineCap = 'round';
        if (ctx.setLineDash) { ctx.setLineDash([12, 9]); ctx.lineDashOffset = -now / 60; }
        ctx.beginPath(); ctx.arc(x, cy, rad, 0, Math.PI * 2); ctx.stroke();
        if (ctx.setLineDash) { ctx.setLineDash([]); ctx.lineDashOffset = 0; }
        ctx.lineCap = 'butt';
      };
      if (ro.aura) ring(ro.aura * BF.runit * modOf(BF.placing.key).range, 'rgba(255,224,102,.12)', 'rgba(255,214,90,.95)');
      if (ro === ROLES.nut) drawNutSpots(BF.placing.key, x, y, nutSpots({ key: BF.placing.key, slot: slots[BF.placing.sel] }), now, 1);
      else ring(rr, 'rgba(255,240,200,.12)', 'rgba(250,228,170,.95)');
      drawGhost(BF.placing.key, x, y + Math.sin(now / 300) * ps * 0.03, ps);
      const b = placeBtns();
      // 12-20：✗ ✓ 用项目里的图（木头圆钮 ui_close、绿色对号 lv_check），和别处弹窗一样；图没加载好才用画的
      const imNo = sprite('/sprites/icons/ui_close.webp'); const imOk = sprite('/sprites/ui/lv_check_v2.webp');
      if (imNo) ctx.drawImage(imNo, b.no[0] - b.r * 1.1, b.no[1] - b.r * 1.1, b.r * 2.2, b.r * 2.2); else roundBtn(b.no, b.r, '#e2483b', false);
      if (imOk) ctx.drawImage(imOk, b.ok[0] - b.r * 1.1, b.ok[1] - b.r * 1.1, b.r * 2.2, b.r * 2.2); else roundBtn(b.ok, b.r, '#43a047', true);
    }
    const nutFar = BF.placing.sel != null && roleOf(BF.placing.key) === ROLES.nut && !nutSpots({ key: BF.placing.key, slot: slots[BF.placing.sel] }).length;
    pill(BF.placing.sel == null ? `把 ${PLANTS[BF.placing.key].name} 种在哪？点一个亮着的坑` : nutFar ? '这里离路太远，小坚果出不去，换个靠路的坑' : roleOf(BF.placing.key) === ROLES.nut ? '小坚果会从亮圈那里钻出来去拦怪物，点 ✓ 种下' : '点 ✓ 种下，点 ✗ 换一个坑');
  }
  function drawGhost(key, x, y, ps) {
    const spi = sprOf(key) && sprite(sprOf(key));
    if (spi) {
      const sz = ps * 1.35; const rx = x - sz / 2; const ry = y + ps * 0.48 - sz * 0.85;
      const sl = plantSkin(key).layers;
      if (sl) drawSkinned(ctx, spi, sl, rx, ry, sz, sz); else ctx.drawImage(spi, rx, ry, sz, sz);
      return;
    }
    const img = plantImg(key);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, x - ps / 2, y - ps * 0.72, ps, ps);
  }
  function roundBtn([x, y], r, col, ok) {
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = Math.max(3, r * 0.22); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (ok) { ctx.moveTo(x - r * 0.42, y + r * 0.02); ctx.lineTo(x - r * 0.1, y + r * 0.34); ctx.lineTo(x + r * 0.45, y - r * 0.3); } else {
      ctx.moveTo(x - r * 0.32, y - r * 0.32); ctx.lineTo(x + r * 0.32, y + r * 0.32);
      ctx.moveTo(x + r * 0.32, y - r * 0.32); ctx.lineTo(x - r * 0.32, y + r * 0.32);
    }
    ctx.stroke();
  }
  // 画布顶上的提示条
  // 画布顶上的操作提示（种在哪 / 点 ✓ 种下）：和 DOM 提示木牌同一块细木框（ui/shop_frame_wood，按木头切 62 54 52 62），游戏字体棕字。
  // 画布在部分环境是原生层、盖在网页元素上面，所以这里也画在画布上；图没加载好时先画纸色圆角条
  const PILL_SL = [62, 54, 52, 62];
  function pill(txt) {
    const fs = Math.max(15, Math.round(BF.unit * 0.042));
    ctx.font = `${fs}px "GG Kuaile", "PingFang SC", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const k = fs / 62; const [st, sr, sb, sl] = PILL_SL.map((v) => v * k); // 木头画多粗（跟着字号走）
    const pad = fs * 0.7;
    const tw = Math.min(BF.w - 16, ctx.measureText(txt).width + sl + sr + pad * 2); const th = st + sb + fs * 1.25 + pad * 0.6;
    const x0 = Math.round(BF.w / 2 - tw / 2); const y0 = 10;
    const img = sprite('/sprites/ui/shop_frame_wood.webp');
    if (img && img.width) {
      const iw = img.width; const ih = img.height; const [t, r, bt, l] = PILL_SL;
      const part = (sx, sy, sw, sh, dx, dy, dw, dh) => { if (dw > 0 && dh > 0) ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh); };
      ctx.save(); ctx.shadowColor = 'rgba(40,25,5,.35)'; ctx.shadowOffsetY = 3;
      part(l, t, iw - l - r, ih - t - bt, x0 + sl, y0 + st, tw - sl - sr, th - st - sb); // 中间纸面
      ctx.restore();
      part(0, 0, l, t, x0, y0, sl, st); part(iw - r, 0, r, t, x0 + tw - sr, y0, sr, st);
      part(0, ih - bt, l, bt, x0, y0 + th - sb, sl, sb); part(iw - r, ih - bt, r, bt, x0 + tw - sr, y0 + th - sb, sr, sb);
      part(l, 0, iw - l - r, t, x0 + sl, y0, tw - sl - sr, st); part(l, ih - bt, iw - l - r, bt, x0 + sl, y0 + th - sb, tw - sl - sr, sb);
      part(0, t, l, ih - t - bt, x0, y0 + st, sl, th - st - sb); part(iw - r, t, r, ih - t - bt, x0 + tw - sr, y0 + st, sr, th - st - sb);
    } else {
      const r = th / 2;
      ctx.fillStyle = 'rgba(251,241,220,.97)'; ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.lineTo(x0 + tw - r, y0); ctx.arc(x0 + tw - r, y0 + r, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x0 + r, y0 + th); ctx.arc(x0 + r, y0 + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#5c3514'; ctx.fillText(txt, BF.w / 2 + (sl - sr) / 2, y0 + st + (th - st - sb) / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }
  // ---------- 伤害排行（2026-12-07 重排）：结算面板、打的时候点左边「数据」按钮都用它 ----------
  // 对战里植物只会打伤害（没有治疗、挨打），所以只排伤害；前三名带奖牌
  const stIc = (n, s = 22) => `<img class="st-ic" src="/sprites/ui/st_${n}_v2.webp" width="${s}" height="${s}" alt="" draggable="false">`;
  const dmgList = () => Object.entries(dmgBy).filter(([k, v]) => PLANTS[k] && v > 0).sort((a, b) => b[1] - a[1]);
  const medalOf = (i) => (i < 3 ? `<span class="bt-medal"><img src="/sprites/ui/medal_${['gold', 'silver', 'bronze'][i]}.webp" alt="" draggable="false"><b>${i + 1}</b></span>` : `<span class="bt-medal n"><b>${i + 1}</b></span>`);
  function dmgRows(n = 99) {
    const rows = dmgList().slice(0, n);
    if (!rows.length) return '';
    const mx = rows[0][1]; const all = rows.reduce((a, [, v]) => a + v, 0);
    return rows.map(([k, v], i) => `<div class="bt-dmg-r">${medalOf(i)}<span class="bt-dmg-art">${plantArt(k, 34)}</span>
      <span class="bt-dmg-m"><span class="bt-dmg-n"><b>${esc(PLANTS[k].name)}</b><small>${v / all < 0.01 ? '不到 1%' : `${Math.round((v / all) * 100)}%`}</small></span><span class="bt-dmg-bar"><em style="width:${Math.max(4, Math.round((v / mx) * 100))}%"></em></span></span>
      <b class="bt-dmg-v">${Math.round(v)}</b></div>`).join('');
  }
  function dmgRank() {
    const rows = dmgRows(5);
    return rows ? `<div class="bt-dmg"><div class="bt-dmg-hd">${stIc('atk', 20)}<b>伤害排行</b></div>${rows}</div>` : '';
  }
  // 打的时候看数据：战斗停住，关掉接着打
  function showStats() {
    if (BF.finished || BF.placing || overlayOpen() || !BF.started) return false;
    BF.paused = true; sfx.tap?.(); if (!cue.classList.contains('warn')) setCue('');
    snapField();
    const all = Math.round(dmgList().reduce((a, [, v]) => a + v, 0));
    overlay.hidden = false; overlay.classList.remove('drawer');
    overlay.innerHTML = `<div class="panel bt-pick bt-art bt-stp">${woodFrame()}<div class="bt-art-in">${ribbonTitle('打到现在')}
      <div class="bt-stsum"><span>${stIc('atk', 30)}<small>一共打出伤害</small><b>${all}</b></span><span>${uiIcon('shield', 26)}<small>现在</small><b>第 ${Math.max(1, BF.wave)} 波</b></span></div>
      ${chestLine()}
      <div class="bt-dmg big">${dmgRows() || '<div class="bt-dmg-empty">还没打出伤害</div>'}</div>
      ${artBtn('green', '接着打', 'data-a="foeok"')}</div></div>`;
    return true;
  }
  // 12-20 这局掉了几个宝箱（白 / 橙 / 金 / 红）
  function chestLine() {
    const ks = Object.keys(CHEST).filter((t) => chestN[t]); if (!ks.length) return '';
    return `<div style="display:flex;justify-content:center;align-items:center;gap:10px;margin:6px 0 2px;font-weight:800;color:#5d4037">宝箱${ks.map((t) => `<span style="display:flex;align-items:center"><img src="/sprites/battle/${CHEST[t][0]}.webp" alt="" style="width:26px;height:26px">×${chestN[t]}</span>`).join('')}</div>`;
  }
  // 左边的「数据」按钮：画在画布上（小程序里画布盖在所有元素上面，按钮只能画）；半透明，不挡视线
  function statBtn() { const r = Math.max(19, Math.round(BF.unit * 0.055)); return { x: r * 0.9 + 4, y: BF.h * 0.5, r }; }
  function drawStatBtn() {
    if (!BF.started || BF.finished) return;
    const b = statBtn(); const img = sprite('stat_btn');
    ctx.save(); ctx.globalAlpha = 0.72;
    if (img) { ctx.drawImage(img, b.x - b.r * 1.15, b.y - b.r * 1.15, b.r * 2.3, b.r * 2.3); ctx.restore(); return; }
    ctx.fillStyle = 'rgba(62,39,35,.6)'; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 三根柱子
    const bw = b.r * 0.26; const base = b.y + b.r * 0.42;
    [[-1, 0.45, '#ffb74d'], [0, 0.85, '#ff7043'], [1, 0.62, '#ffd54f']].forEach(([dx, hh, c]) => { ctx.fillStyle = c; ctx.fillRect(b.x + dx * bw * 1.35 - bw / 2, base - b.r * hh, bw, b.r * hh); });
    ctx.restore();
  }
  // ---------- 长按植物看详情（2026-12-07，同日重排）：数值、这局选过的强化、全局加成、绝招；看的时候战斗停住 ----------

  function plantAtXY(px, py) {
    const ps0 = BF.unit * 0.16;
    return slots.find((s) => { if (!s.plant) return false; const [x, y] = slotXY(s); return Math.hypot(px - x, py - (y - ps0 * 0.1)) < ps0 * 0.85; }) || null;
  }

  function showPlantInfo(px, py, fromKey = null) {
    if (BF.finished || (!fromKey && (BF.placing || overlayOpen()))) return false;
    // 12-16 选卡时长按卡片：种过的看它这局的样子；没种的按刚种下算（放在一个空坑上算数值，不真种）
    const s = fromKey ? slots.find((q) => q.plant?.key === fromKey) || { ...(emptySlots()[0] || slots[0]), plant: null } : plantAtXY(px, py);
    if (!s) return false;
    if (fromKey) { ensureSpecial(fromKey); if (!s.plant) s.plant = newPlant(fromKey, s); BF.pickBack = true; }
    const p = s.plant; const k = p.key; const r = p.role; const st = statOf(p);
    const lv = d0.plantLevels[k] || 1;
    const log = upLog[k] || {};
    const sp = specialOf(k);
    const mss = milestones(k).filter((m) => lv >= m.lv);
    const near = slots.filter((q) => q.plant && q.plant !== p && q.plant.role.support && Math.hypot(slotXY(q)[0] - slotXY(s)[0], slotXY(q)[1] - slotXY(s)[1]) <= auraOf(q.plant)).map((q) => roleText(q.plant.key).name);
    const glob = [BF.allN ? `阳光加油 ×${BF.allN}：所有植物打得更快` : '', near.length ? `在花的光环里：${[...new Set(near)].join('、')}` : ''].filter(Boolean);
    const rk = dmgList().findIndex(([kk]) => kk === k);
    BF.paused = true; BF.lpDone = Date.now(); sfx.tap?.(); if (!cue.classList.contains('warn')) setCue('');
    snapField();
    overlay.hidden = false; overlay.classList.remove('drawer');
    // 12-12：点一下就能看（以前要长按）。写成孩子看得懂的话：打多疼、多快、多远、什么属性、这局比刚种下强了多少
    const baseDmg = r.dmg * ATK_PACE * p.power; const baseRate = r.rate * ATK_PACE;
    const dmgUp = Math.round((st.dmg / baseDmg - 1) * 100); const rateUp = Math.round((baseRate / st.rate - 1) * 100);
    const reach = r.support ? '' : (st.range / BF.unit >= 0.6 ? '很远' : st.range / BF.unit >= 0.42 ? '远' : st.range / BF.unit >= 0.32 ? '中等' : '近');
    const el = p.el && p.el !== 'none' && ELEMENTS[p.el] ? p.el : null;
    const rangeUp = r.support ? 0 : Math.round((st.range / (r.range * BF.runit * (MOD.range || 1)) - 1) * 100);
    // 12-12 晚：变强了多少只给结果（不写「+40% ×4」），一格一个：图标、大数字、一个词
    const gains = [
      dmgUp > 0 && ['atk', `+${dmgUp}%`, '更疼'], rateUp > 0 && ['spd', `+${rateUp}%`, '更快'],
      (log.multi || runTr[k]?.multi) && ['crit', `+${(log.multi || 0) + (runTr[k]?.multi || 0)} 发`, '多发'], rangeUp > 0 && ['range', `+${rangeUp}%`, '更远'],
    ].filter(Boolean);
    const cell = (ic, v, t, sub = '') => `<span>${ic}<b>${v}</b><small>${t}</small>${sub}</span>`;
    overlay.innerHTML = `<div class="panel bt-pick bt-art bt-pinfo v2">${woodFrame()}<div class="bt-art-in">
      <div class="bt-pi-hd">${qCard(k, 72, 'bt-pi-ck')}<div><b>${esc(PLANTS[k].name)}</b><span class="bt-pi-chips"><i class="bt-chip lv">Lv.${lv}</i><i class="bt-chip">${roleIcon(k, 14)}${esc(roleText(k).name)}</i>${el ? `<i class="bt-chip el" style="--elc:${ELEMENTS[el].color}">${elIcon(el, 14)}${ELEMENTS[el].name}</i>` : ''}</span><p>${esc(roleText(k).desc)}</p></div></div>
      <div class="bt-pi-scroll">
      <div class="bt-pi-bar">
        ${cell(stIc('atk', 28), Math.round(st.dmg), r === ROLES.nut ? '小坚果每下' : '每下打掉', st.multi ? `<i class="bt-pi-tag">${1 + st.multi} 发</i>` : '')}
        ${r === ROLES.nut ? `${cell(stIc('spd', 28), `${(NUT_KID.every * (st.rate / (ROLES.nut.rate * ATK_PACE)) / modOf(k).regen / 1000).toFixed(1)}<em>秒</em>`, '派一个', `<i class="bt-pi-tag">最多 ${kidMax(p)} 个</i>`)}
        ${cell(stIc('hp', 28), Math.round(kidHp(p)), '小坚果血量')}` : `${cell(stIc('spd', 28), `${(st.rate / 1000).toFixed(1)}<em>秒</em>`, '打一下')}
        ${reach ? cell(stIc('range', 28), reach, '射程') : ''}`}
        ${cell(rk >= 0 && rk < 3 ? `<img class="st-ic" src="/sprites/ui/medal_${['gold', 'silver', 'bronze'][rk]}.webp" width="24" height="28" alt="">` : uiIcon('chart', 28), Math.round(p.dmgDone || 0), rk >= 0 ? `这局第 ${rk + 1}` : '这局打掉')}
      </div>
      ${el ? `<div class="bt-pi-el" style="--elc:${ELEMENTS[el].color}">${elIcon(el, 22)}<span>${esc(ELEMENTS[el].desc)}</span></div>` : ''}
      <div class="bt-pi-grow"><em>这局变强了${upCount[k] ? `<i>强化 ${upCount[k]} 次</i>` : ''}</em>
        ${gains.length ? `<div class="bt-pi-gains">${gains.map(([ic, v, t]) => `<span>${stIc(ic, 24)}<b>${v}</b><small>${t}</small></span>`).join('')}</div>` : '<p>还没变强：升级时挑「强化」，或者种在辅助花旁边</p>'}
        ${glob.length ? `<p class="g">${glob.join('；')}</p>` : ''}
      </div>
      ${runTr[k] ? `<div class="bt-pi-sec tr"><em>这局练的特技</em>${traitsOf(k).filter((t) => runTr[k][t.key]).map((t) => `<small><b>${esc(t.name)} ${runTr[k][t.key] > TRAIT_MAX ? `MAX+${runTr[k][t.key] - TRAIT_MAX}` : runTr[k][t.key] === TRAIT_MAX ? 'MAX' : `${runTr[k][t.key]}/${TRAIT_MAX}`}</b>${esc(traitDesc(k, t))}</small>`).join('')}</div>` : ''}
      ${sp || mss.length ? `<div class="bt-pi-sec own"><em>它本来就会</em>${sp ? `<small><b>绝招「${esc(sp.name)}」</b>${esc(sp.desc || '')}</small>` : ''}${mss.map((m) => `<small><b>Lv.${m.lv}</b>${esc(milestoneText(k, m.mod))}</small>`).join('')}</div>` : ''}
      </div>
      ${!fromKey && !co && BF.started && BF.movesLeft > 0 ? `<div class="bt-pi-btns">${artBtn('cream', `挪个地方<small>还能 ${BF.movesLeft} 次</small>`, `data-a="pmove" data-slot="${s.i}"`)}${artBtn('green', '接着打', 'data-a="foeok"')}</div>` : artBtn('green', fromKey ? '回去选卡' : '接着打', 'data-a="foeok"')}
    </div></div>`;
    return true;
  }
  // 网页：按住画布不动 0.45 秒；小程序：页面发的 longpress（pages/web/web.js 的 lp）

  // 刚种下的植物头顶的「挪」按钮（画在画布上，原因同 ✓ ✗）
  const MOVE_MS = 3000;
  function moveBtn() {
    if (!BF.moved || BF.paused || BF.finished || performance.now() - BF.moved.at > MOVE_MS || slots[BF.moved.i]?.plant?.key !== BF.moved.key) return null;
    const [x, y] = slotXY(slots[BF.moved.i]); const r = Math.max(17, BF.unit * 0.045);
    return { x: x + BF.unit * 0.09, y: Math.max(r + 4, y - BF.unit * 0.2), r };
  }
  // 点了植物以后头顶的「详情」小牌子（和范围圈一起亮 RANGE_MS，最后 0.4 秒淡掉）
  const RANGE_MS = 6000;
  function infoBtn() {
    if (!BF.rangeShow?.pick || BF.paused || BF.placing || BF.finished || performance.now() > BF.rangeShow.until || !slots[BF.rangeShow.i]?.plant) return null;
    const [x, y] = slotXY(slots[BF.rangeShow.i]); const r = Math.max(14, BF.unit * 0.04); const bw = r * 3.4;
    return { i: BF.rangeShow.i, x: Math.min(BF.w - bw / 2 - 4, Math.max(bw / 2 + 4, x)), y: Math.max(r + 4, y - BF.unit * 0.16 * 1.05 - r), r, w: bw };
  }
  function drawInfoBtn(now) {
    const b = infoBtn(); if (!b) return;
    ctx.globalAlpha = Math.min(1, (BF.rangeShow.until - now) / 400);
    // 圆角矩形自己用 arcTo 画：小程序画布没有 roundRect，以前退回成直角方块
    const pill = (dy) => { const x0 = b.x - b.w / 2; const y0 = b.y - b.r + dy; const x1 = x0 + b.w; const y1 = y0 + b.r * 2; const rr = b.r * 0.55;
      ctx.beginPath(); ctx.moveTo(x0 + rr, y0); ctx.arcTo(x1, y0, x1, y1, rr); ctx.arcTo(x1, y1, x0, y1, rr); ctx.arcTo(x0, y1, x0, y0, rr); ctx.arcTo(x0, y0, x1, y0, rr); ctx.closePath(); };
    ctx.fillStyle = 'rgba(0,0,0,.25)'; pill(2); ctx.fill();
    ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2.5; pill(0); ctx.fill(); ctx.stroke();
    ctx.font = `900 ${Math.round(b.r * 1.05)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5a3a16'; ctx.fillText('详情', b.x, b.y + 1); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
  }
  function drawMoveBtn(now) {
    const b = moveBtn(); if (!b) return;
    const left = 1 - (now - BF.moved.at) / MOVE_MS;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(b.x, b.y + 2, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
    ctx.font = `900 ${Math.round(b.r * 0.95)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5a3a16'; ctx.fillText('挪', b.x, b.y + 1); ctx.textBaseline = 'alphabetic';
  }
  // 点「挪」：把刚种的拔出来，重新选坑（派出去的小坚果一起收回）
  function tryMove(px, py) {
    const b = moveBtn(); if (!b || Math.hypot(px - b.x, py - b.y) > b.r * 1.5) return false;
    const s = slots[BF.moved.i]; const pl = s.plant;
    for (let i = kids.length - 1; i >= 0; i--) if (kids[i].p === pl) kids.splice(i, 1);
    s.plant = null; const { key } = BF.moved; BF.moved = null;
    sfx.tap(); BF.pendingPicks++; startPlacing(key);
    return true;
  }
  // 能送给对方的卡：新植物、开新坑、阳光加油（强化某株植物的卡对方用不上）
  const giftable = (o) => coopOn() && BF.giftsLeft > 0 && BF.started && ['new', 'slot', 'all'].includes(o.kind);
  function apply(o) {
    if (o.kind === 'dmg') modOf(o.key).dmg *= 1.4;
    if (o.kind === 'rate') modOf(o.key).rate *= 1.3;
    if (o.kind === 'multi') { modOf(o.key).multi++; runMulti[o.key] = (runMulti[o.key] || 0) + 1; }
    if (o.kind === 'range') modOf(o.key).range *= 1.25;
    if (o.kind === 'trait') applyTrait(o.key, o.tr);
    if (o.gold) BF.goldNext = false;
    if (o.fork) { BF.forkNext = false; if (o.kind === 'dare') { BF.dareWave = BF.wave + 1; faHit('dare'); } }
    if (o.kind === 'heal') { BF.hearts = Math.min(HEARTS, BF.hearts + 1); drawHearts(); if (link) link.op({ t: 'heal', n: 1 }); }
    if (o.kind === 'slot') {
      const s = slots.find((x) => !x.open);
      if (s) { s.open = true; const [x, y] = slotXY(s); fx.ring(x, y + BF.unit * 0.05, BF.unit * 0.16, '#ffe066', 600); fx.burst(x, y + BF.unit * 0.05, '#a1887f', 12, 0.3); }
    }
    if (o.kind === 'all') BF.allRate *= 1.15;
    if (o.key && o.kind !== 'new') { upCount[o.key] = (upCount[o.key] || 0) + 1; const l = upLog[o.key] ||= {}; l[o.kind] = (l[o.kind] || 0) + 1; }
    if (o.kind === 'all') BF.allN++;
    sfx.plant();
    afterPick();
  }
  // 练一级特技；练满：伤害再 +15%，记进 runMax（画金光、打中冒金星），这一下放大特效
  function applyTrait(key, tk) {
    const t = traitsOf(key).find((x) => x.key === tk); if (!t) return;
    const tr = runTr[key] ||= {}; const n = tr[tk] = (tr[tk] || 0) + 1;
    const md = modOf(key);
    applyTraitMod(md, t.mod(n));
    // 巨大化每练一级：植物「噗」地鼓大一下（画的时候按 growAt 弹一下），脚下一圈光
    if (t.last) for (const s of slots) {
      if (s.plant?.key !== key) continue;
      const [x, y] = slotXY(s); s.plant.growAt = BF.clock;
      fx.ring(x, y, BF.unit * (0.2 + 0.06 * n), '#ffb74d', 700); fx.burst(x, y - BF.unit * 0.08, '#ffcc80', 10 + n * 6, 0.4);
    }
    if (n > TRAIT_MAX) { // 超越：每多练一级冒一圈金光
      for (const s of slots) if (s.plant?.key === key) { const [x, y] = slotXY(s); fx.ring(x, y, BF.unit * 0.26, '#ffd54f', 600); fx.burst(x, y - BF.unit * 0.06, '#ffe082', 14, 0.4); }
      return;
    }
    if (n < TRAIT_MAX) return;
    (runMax[key] ||= new Set()).add(tk); md.dmg *= 1.15;
    for (const s of slots) {
      if (s.plant?.key !== key) continue;
      const [x, y] = slotXY(s);
      s.plant.maxAt = BF.clock;
      fx.ring(x, y, BF.unit * 0.34, '#ffd54f', 900); fx.ring(x, y, BF.unit * 0.22, '#fff3b0', 650);
      fx.burst(x, y - BF.unit * 0.06, '#ffd54f', 28, 0.55); fx.burst(x, y - BF.unit * 0.06, '#ffffff', 12, 0.4);
      booms.push({ kind: 'fx_shockwave', x, y: y + BF.unit * 0.03, r: BF.unit * 0.32, t: 0, dur: 750 });
    }
    if (AUTO) return;
    if (t.last) { banner('bn_giant', `${PLANTS[key].name}巨大化！`, `${t.last.replace(/^巨大化！/, '')} · 伤害再 +15%`, '#ff9f43', 2000, { sub: `${PLANTS[key].name} · ${t.last.replace(/^巨大化！/, '')}`, pic: sprOf(key) }); fx.shake(9, 520); sfx.levelup?.(); return; }
    banner('bn_maxed', `${PLANTS[key].name}练满啦！`, `${t.name} MAX · 伤害再 +15%`, '#ffd23f', 1700, { sub: `${PLANTS[key].name} · ${t.name} MAX · 伤害再 +15%`, pic: sprOf(key) });
    fx.shake(5, 320); sfx.levelup?.();
  }
  const upCount = {};
  const upLog = {}; 
  function newPlant(key, s, lv = d0.plantLevels[key] || 1) {
    const els = elementsOf(key);
    return { key, pst: AUTO?.noPS ? null : peaStyle(key), role: roleOf(key), power: cardPower(key, lv), slot: s, last: -1e9, kick: -1e9, ups: () => upCount[key] || 0, icy: isIcy(key) || (els.includes('ice') && elementPower(key) >= 1.5),
      els, el: els[0], ep: elementPower(key) + (BF.isAwake(key) ? 0.4 : 0), atkN: 0, critN: 0, awake: BF.isAwake(key), shiny: !!d0.lab?.shiny?.has(key), form: mushForm(key), aura: roleOf(key).support ? flowerAura(key) : null, fa: roleOf(key).support ? flowerFa(key) : null };
  }
  function plantAt(key, slotI) {
    const s = slots[slotI]; s.open = true;
    const lv = d0.plantLevels[key] || 1;
    ensureSpecial(key);
    s.plant = newPlant(key, s, lv);
    if (s.plant.role === ROLES.nut) { s.plant.kidT = BF.clock + 500; s.plant.routeUntil = performance.now() + 2800; } // 种下半秒后派第一个小坚果；出兵路线亮约 2.8 秒
    const [x, y] = slotXY(s);
    s.plant.sproutAt = Date.now(); // 从土里钻出来（画的时候按真实时间，选卡时游戏时钟是停的）
    if (s.plant.awake) { s.plant.awAt = Date.now(); sfx.levelup?.(); fx.shake(5, 380); if (key === BF.TRIAL) fx.text(x, y - BF.unit * 0.2, '今天体验觉醒！', '#ffe082', 0.8); } // 觉醒登场（drawAwIntro）
    fx.burst(x, y, '#8bc34a', 10, 0.25); fx.burst(x, y + BF.unit * 0.02, '#8d6e63', 8, 0.2);
    sfx.plant();
    plantSay(s.plant, 'in');
    const gift = BF.giftPlanting; BF.giftPlanting = false; const next = () => { if (BF.finished) return; if (gift) afterGift(); else afterPick(); };
    // 12-23：种完马上又要弹面板（开局连选两次、地图说明）：等它从土里钻出来、觉醒的登场演完再弹。小程序弹面板时战场换成截图，
    // 以前截到的是刚冒头的一小点，半秒后才换成整株，第一棵看着「闪一下」
    const more = gift ? BF.pendingPicks > 0 : BF.pendingPicks > 1 || (!BF.started && !co && BF.introDue());
    if (isMini && more && !AUTO) { BF.paused = true; setTimeout(next, s.plant.awake ? 1420 : 620); } else next(); // 620：溅出来的土也散完了
  }
  function afterPick() {
    BF.pendingPicks = Math.max(0, BF.pendingPicks - 1);
    if (BF.pendingPicks) { showPick(); return; }
    closeOverlay();
    if (!BF.started) {
      BF.started = true;
      startBgm(bgmFor('map', night && !co ? 'night' : mapKey)); // 12-13：每张地图自己的背景音乐
      // 12-20 晚：开场的地图说明改成居中弹框，孩子点「知道了」才开打；每天第一次进对战才弹（「今天不再弹」默认勾上，取消勾选下一局还弹）
      // 合作局两个人同时开打，不停下来等：还是顶上木牌亮一下
      if (co) {
        const sub = [NP > 1 ? '两路怪物！' : '', MOD.name ? MOD.desc : ''].filter(Boolean).join(' · ');
        cue.hidden = false; cue.className = 'arena-cue intro';
        cue.innerHTML = `<b>${esc(MAP.name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${RULE ? `<small class="cue-rule">今日规则「${esc(RULE.name)}」：${esc(RULE.desc)}</small>` : ''}`;
        BF.breakUntil = BF.clock + (RULE ? 2600 : 1800);
      } else if (BF.introDue()) { showIntro(); return; } else BF.breakUntil = BF.clock + 800;
    }
    maybeGift();
  }

  return {
    overlayOpen, emptySlots, gardenK, placeSlots, goldOpts, makeOptions, optHtml, showPick, drawPick, startPlacing, endPlacing, placeBtns, drawPlacing,
    dmgList, showStats, chestLine, statBtn, drawStatBtn, showPlantInfo, RANGE_MS, infoBtn, drawInfoBtn, drawMoveBtn, tryMove, giftable, apply,
    applyTrait, upCount, newPlant, plantAt, afterPick,
  };
}
