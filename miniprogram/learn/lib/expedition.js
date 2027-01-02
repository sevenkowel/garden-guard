// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { Image } from '../../dom/globals.js';
// 派遣页（12-15 从 app.js 挪进分包：主包快满了；点游戏页「派遣」那一行时才加载）
import { watchImg } from '../../web/loading.js';
import * as S from '../../web/store.js';
import { PLANTS, EXPEDITION, EXP_CAP, EXP_RARITY, EXP_SPOTS } from '../../web/data.js';
import { modal, toast, esc, go, openPage, plantProgress, openLockedPlant } from '../../web/app.js';
import { RQ, artBtn, cardTile, qCard, ribbonTitle, woodFrame } from '../../web/kit.js';
import { confetti } from '../../web/fx.js';
import { plantArt } from '../../web/battle.js';
import { seedSvg, plantSvg, uiIcon, sunSvg, iconImgUrl, plantImgUrl, poseB } from '../../web/art.js';
import { plantLine, talk } from './lines.js';
import { sfx } from '../../web/sound.js';

// ---------- 干活的场景（12-25）：派出去的植物真的在那个地方干活。位置都是场景图（16:9）上的百分比 ----------
// box 东西装进哪儿（img 空的 = 图里本来就画着矿车、鱼篮、宝箱）；at 三个站位：x、y 脚踩的地方，w 多宽，l 朝左（植物图本来都朝左，没写的翻过来），t 拿什么（没有 = 空手），fx 敲下去出什么，wx、wy 敲在哪儿
const SH = 'icons/eq_weapon_shovel'; const HM = 'icons/eq_weapon_hammer';
const DUST = 'battle/fx_dust_v2'; const ROCK = 'battle/fx_el_earth_hit_f0'; const WATER = 'battle/cskin_water_boom_v2'; const PICK = 'battle/fx_el_light_hit_f1';
const SEEDS = ['icons/seed_pea', 'icons/seed_sunflower', 'icons/seed_nut']; const MIX = ['icons/res_sun', 'icons/seed_pea', 'icons/res_shard'];
const WORK = {
  forest: { box: { x: 50, y: 97, w: 18, img: 'icons/chest_wood_open' }, out: SEEDS, at: [{ x: 19, y: 90, w: 30, t: SH, fx: DUST, wx: 35, wy: 91 }, { x: 75, y: 87, w: 29, fx: PICK, wx: 90, wy: 60 }, { x: 46, y: 64, w: 22, fx: PICK, wx: 58, wy: 55 }] },
  river: { box: { x: 40, y: 72 }, out: ['icons/res_shard'], at: [{ x: 67, y: 76, w: 30, l: 1, fx: WATER, wx: 51, wy: 60 }, { x: 11, y: 92, w: 26, fx: WATER, wx: 27, wy: 72 }, { x: 84, y: 48, w: 20, l: 1, fx: WATER, wx: 69, wy: 46 }] },
  mine: { box: { x: 70, y: 53 }, out: ['icons/res_sun'], at: [{ x: 27, y: 96, w: 28, l: 1, t: HM, fx: ROCK, wx: 11, wy: 78 }, { x: 57, y: 98, w: 28, t: HM, fx: ROCK, wx: 74, wy: 88 }, { x: 45, y: 63, w: 19, l: 1, t: HM, fx: ROCK, wx: 32, wy: 55 }] },
  ruins: { box: { x: 65, y: 66 }, out: MIX, at: [{ x: 32, y: 96, w: 30, l: 1, t: SH, fx: DUST, wx: 15, wy: 97 }, { x: 82, y: 93, w: 28, t: HM, fx: ROCK, wx: 97, wy: 80 }, { x: 50, y: 62, w: 20, l: 1, t: HM, fx: ROCK, wx: 38, wy: 53 }] },
  sky: { box: { x: 58, y: 46 }, out: MIX, at: [{ x: 43, y: 72, w: 25, l: 1, t: SH, fx: DUST, wx: 30, wy: 73 }, { x: 83, y: 76, w: 25, fx: PICK, wx: 95, wy: 52 }, { x: 25, y: 51, w: 20, fx: PICK, wx: 36, wy: 40 }] },
};
const GETS = { forest: ['icons/seed_pea'], river: ['icons/res_shard'], mine: ['icons/res_sun'], ruins: MIX, sky: MIX };
const LONG = { ruins: '可能捡到史诗以上碎片', river: '谁去就带回谁的碎片' }; // 图标说不清的才写一句
const HOME = [{ x: 22, w: 31 }, { x: 78, w: 31, l: 1 }, { x: 50, w: 24, y: 68 }]; // 干完了：守着箱子蹦
const U = (n) => `/sprites/${n}.webp`;
const pic = (n, cls, st = '') => `<img class="${cls}" src="${U(n)}" style="${st}" alt="" draggable="false">`;
// 一株：平时一张、出手一张（_b）轮着换；没有图的（家长传的皮肤）只有平时那张
function workerHtml(k, a, i, done, attr = 'data-xp', cls = '') {
  const u = plantImgUrl(k, S.skinOf(k)); const b = done ? null : poseB(u); const dl = `animation-delay:-${(i * 0.7).toFixed(1)}s`;
  return `<button class="xw-p ${cls}" ${attr}="${k}" aria-label="${esc(PLANTS[k].name)}" style="left:${a.x}%;top:${a.y}%;width:${a.w}%;z-index:${Math.round(a.y / 10)}"><i class="xw-sh"></i><span class="xw-turn ${a.l ? '' : 'r'}">
    <span class="xw-body" style="${dl}">${u ? `<img class="xw-a ${b ? 'sw' : ''}" src="${u}" style="${dl}" alt="" draggable="false">` : plantArt(k, 80)}${b ? `<img class="xw-b" src="${b}" style="${dl}" alt="" draggable="false">` : ''}</span>
    ${a.t && !done ? pic(a.t, `xw-tool ${a.t === SH ? 'dig' : 'hit'}`, dl) : ''}</span></button>`;
}
function sceneHtml(e, now, fresh) {
  const w = WORK[e.spot]; const sp = EXP_SPOTS[e.spot]; const done = now >= e.end;
  const all = e.keys.map((k, i) => {
    if (done) return workerHtml(k, { y: 93, ...HOME[i % 3] }, i, true);
    const a = w.at[i % 3]; const dl = `animation-delay:-${(i * 0.7).toFixed(1)}s`; const dx = w.box.x - a.wx; const f = a.w / 29;
    const wide = a.fx === DUST ? 22 : a.fx === ROCK ? 15 : 13;
    return `${workerHtml(k, a, i, false)}${pic(a.fx, `xw-fx ${a.fx === WATER ? 'up' : ''}`, `left:${a.wx}%;top:${a.wy}%;width:${Math.round(wide * f)}%;${dl}`)}
      <span class="xw-fly ${dx < 0 ? 'l' : ''}" style="left:${Math.min(a.wx, w.box.x)}%;top:${a.wy}%;width:${Math.abs(dx)}%"><i style="${dl}">${pic(w.out[i % w.out.length], '', dl)}</i></span>`;
  }).join('');
  const box = done ? pic('icons/chest_wood_closed', 'xw-box shut', 'left:50%;top:95%;width:22%') : w.box.img ? pic(w.box.img, 'xw-box', `left:${w.box.x}%;top:${w.box.y}%;width:${w.box.w}%`) : '';
  return `<div class="xw ${done ? 'back' : ''} ${e.id === fresh ? 'enter' : ''}" data-team="${e.id}"><div class="xw-scene">${expImg(e.spot, 'xw-bg')}${box}${all}<b class="xw-name">${esc(sp.name)}</b></div>
    <div class="xw-foot">${done ? `<b>干完活回来啦！</b><button class="btn small sun" data-claim="${e.id}">领东西</button>`
    : `${uiIcon('timer', 20)}<span class="xw-left">${leftText(e.end - now)}后回来</span><span class="xw-bar"><i style="width:${donePct(e, now)}%"></i></span>`}</div></div>`;
}
// 选人的时候：目的地的场景，三个空位，选中的站进去（点一下场景里的也能拿下来）；没人能派就只有一棵小盆栽在等
function pickScene(spot, sel, last, empty) {
  const sp = EXP_SPOTS[spot]; const w = WORK[spot];
  const spots = empty ? `${pic('ui/empty_sprout', 'xw-box', 'left:50%;top:94%;width:17%')}<span class="xw-say low">等伙伴回来……</span>` : w.at.slice(0, EXPEDITION.maxCards).map((a, i) => (sel[i]
    ? workerHtml(sel[i], a, i, true, 'data-ek', sel[i] === last ? 'hop' : '')
    : `<span class="xw-free" style="left:${a.x}%;top:${a.y}%;width:${Math.round(a.w * 0.46)}%">${pic('lab/lab_ing_plus_v2', '')}</span>`)).join('');
  return `<div class="xw"><div class="xw-scene">${expImg(spot, 'xw-bg')}${spots}<b class="xw-name">${empty ? esc(sp.name) : `派谁去${esc(sp.name)}？`}</b></div>
    <div class="xw-foot">${uiIcon('timer', 20)}<span class="xw-left">${sp.hours} 小时后回来</span><span class="xw-gets">${GETS[spot].map((n) => pic(n, '')).join('')}${sp.gets === '都有' ? '三样都有' : `带回${esc(sp.gets)}`}</span></div></div>`;
}
// 还没得到的里面，最快能拿到的三株：做一次任务就有的 → 差得少的勋章 → Boss、融合；集齐类的（按百分比）太远，不推
function nextHtml(d) {
  const rank = (p) => (p.kind === 'cat' ? 3 : p.kind === 'badge' && p.target ? 2 - Math.min(1, (p.target - p.cur) / 30) : p.kind === 'boss' ? 1.6 : 0.5);
  const list = Object.keys(PLANTS).filter((k) => !d.unlockedPlants.has(k) && EXP_RARITY[PLANTS[k].rarity]).map((k) => [k, plantProgress(k, d)]).filter(([, p]) => p && !p.pct && ['cat', 'badge', 'boss', 'fuse'].includes(p.kind))
    .sort((a, b) => rank(b[1]) - rank(a[1])).slice(0, 3);
  return list.length ? `<div class="exp-sec">再养一个伙伴，就能多派一个</div><div class="exp-next">${list.map(([k, p]) => `<button data-xnext="${k}">${plantSvg(k, 72)}<b>${esc(PLANTS[k].name)}</b><small>${esc(p.kind === 'badge' ? p.b.desc : p.short)}</small></button>`).join('')}</div>` : '';
}
function emptyHtml(spot, d, now) {
  const back = d.expeditions.some((e) => now >= e.end); const first = d.expeditions.filter((e) => now < e.end).sort((a, b) => a.end - b.end)[0];
  return `<div class="exp-pick">${pickScene(spot, [], null, true)}
    <div class="exp-none"><b>伙伴都出门干活了</b><span>${back ? '有一队已经回来了，先去领东西吧' : first ? `${esc(first.keys.map((k) => PLANTS[k].name).join('、'))} ${leftText(first.end - now)}后回来` : ''}</span></div>
    ${nextHtml(d)}
    <div class="row even-btns exp-foot"><button class="btn ${back ? 'sun' : 'ghost'}" data-ex-cancel="1">${back ? '去领东西' : '返回'}</button></div></div>`;
}
const donePct = (e, now) => Math.max(4, Math.min(100, Math.round(100 - (e.end - now) / (EXP_SPOTS[e.spot].hours * 36000))));
// 出手那张的画布可能大一点：按宽度的比例放大，脚对着脚（都在 85% 高）
function fitB(root) {
  root.querySelectorAll('.xw-b').forEach((el) => {
    const a = watchImg(new Image()); const b = watchImg(new Image());
    b.onload = () => { const r = b.width / (a.width || b.width); if (r > 1.01) { el.style.width = `${(r * 100).toFixed(1)}%`; el.style.left = `${(50 - r * 50).toFixed(1)}%`; el.style.top = `${(85 - r * 85).toFixed(1)}%`; } };
    a.onload = () => { b.src = el.getAttribute('src'); }; a.src = el.parentNode.querySelector('.xw-a').getAttribute('src');
  });
}

// ---------- 派遣：普通～传说卡去打工（现实时间几个小时），回来带东西；派出去的卡这段时间不能上场 ----------
// 品质越高带回越多（EXP_RARITY），但史诗、传说是对战主力：派走了就不能上场，让孩子自己取舍
const EXP_RANK = { 普通: 0, 稀有: 1, 史诗: 2, 传说: 3 };
// 能派的卡：没出门的、不是限定卡；在对战卡组或地下城跟班里的标「出战中」，排到后面
function expCands(d) {
  const busy = new Set([...(S.profile()?.battleDeck || []), ...(d.dg?.team || [])]);
  const list = Object.keys(PLANTS).filter((k) => d.unlockedPlants.has(k) && (d.activated.has(k) || k === 'pea') && EXP_RARITY[PLANTS[k].rarity] && !d.awayCards.has(k))
    .sort((a, b) => Number(busy.has(a)) - Number(busy.has(b)) || EXP_RANK[PLANTS[b].rarity] - EXP_RANK[PLANTS[a].rarity] || (d.plantLevels[b] || 1) - (d.plantLevels[a] || 1));
  return { list, busy };
}
const EXP_NEW = { forest: 'exp_forest', mine: 'exp_mine' }; // 重画过的两张
const expPic = (k) => `/sprites/${EXP_NEW[k] ? `hall1/${EXP_NEW[k]}` : `growth/expedition_${k}`}.webp`;
const expImg = (k, cls) => `<img class="${cls}" data-fill="cover" src="${expPic(k)}" alt="" draggable="false">`;
const leftText = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} 小时${m % 60 ? ` ${m % 60} 分` : ''}` : `${m} 分钟`; };

// 派遣回来领东西（第 23 轮改版）：木框弹框，关着的宝箱会抖 → 点「打开宝箱」→ 宝箱弹开、身后转光、
// 东西一格格落进木格子（ui/bag_slot）→ 点「收下」。遗迹是银箱；大丰收紫光、捡到史诗以上碎片换金箱金光
// 图标：阳光、碎片角标有图（icons/res_sun、res_shard）就用图，种子走 seedSvg（有 seed_* 图就用图）
const resSun = (size) => (iconImgUrl('res_sun') ? `<img class="game-icon" src="${iconImgUrl('res_sun')}" width="${size}" height="${size}" alt="" draggable="false">` : sunSvg(size));
const resShard = () => (iconImgUrl('res_shard') ? `<img class="exr-shard" src="${iconImgUrl('res_shard')}" alt="" draggable="false">` : `<i class="exr-shard">${uiIcon('puzzle', 16)}</i>`);
// 派遣的阳光一天封顶（TAI-143）：派之前就说清今天还能拿几点。没开始的日子、家长把游戏阳光调成 0 的，不提
const capOn = (d) => d.day >= EXP_CAP.from && S.gameSunOf(100) > 0;
const SUN_FULL = '今天派遣的阳光拿满了';
const sunLine = (big, small = '') => `<div class="exp-sun">${resSun(26)}<span><b>${big}</b>${small ? `<small>${small}</small>` : ''}</span></div>`;
function sunHtml(d, out) {
  if (!capOn(d)) return '';
  const left = S.expSunLeft(d);
  if (!left) return sunLine(SUN_FULL, '种子和碎片照样带回来');
  return sunLine(`今天派遣还能拿 ${left} 阳光`, out ? '外面的伙伴带回来的，也算在里面' : '');
}
// 选人的时候：这个地方带阳光才说。半夜以后才回来的，算明天的
function pickSun(d, sp, now) {
  if (!sp.base.sun || !capOn(d)) return '';
  if (S.dayOf(now + sp.hours * 36e5) !== d.day) return sunLine('明天才回来，阳光算明天的', `派遣一天最多拿 ${EXP_CAP.sun} 阳光`);
  return sunHtml(d, d.expeditions.length);
}
function openExpChest(ref, done) {
  const e = S.derive().expeditions.find((x) => x.id === ref);
  if (!e) { toast('这一队已经领过了'); done(); return; }
  const sp = EXP_SPOTS[e.spot];
  const box = e.spot === 'ruins' ? 'silver' : 'wood';
  const d0 = S.derive(); const wait = sp.base.sun && capOn(d0) && !S.expSunLeft(d0); // 今天拿满了：现在开没有阳光，想要的可以明天再开
  const m = modal(`${woodFrame()}<div class="exr">
    ${ribbonTitle(`从${esc(sp.name)}回来啦`)}
    <div class="exr-team">${e.keys.map((k) => qCard(k, 40, 'exr-ck')).join('')}</div>
    <div class="exr-stage"><img class="exr-rays" src="/sprites/cards/aw_burst_light_v2.webp" alt="" draggable="false"><img class="exr-chest shake" src="/sprites/icons/chest_${box}_closed.webp" alt="" draggable="false"></div>
    <div class="exr-hint">${wait ? `${SUN_FULL}<br>想要阳光，可以明天再开` : '带回一个宝箱，打开看看'}</div>
    ${artBtn('yellow', wait ? '现在就开' : '打开宝箱', 'data-a="open"')}${wait ? '<button class="btn ghost exr-later" data-a="later">明天再开</button>' : ''}
  </div>`, { dismissible: false, className: 'art-panel exr-modal' });
  m.el.addEventListener('click', (ev0) => {
    const b = ev0.target.closest('button[data-a]');
    if (!b) return;
    if (b.dataset.a === 'ok' || b.dataset.a === 'later') { m.close(); done(); return; }
    if (b.dataset.a !== 'open') return;
    let ev;
    try { ev = S.claimExpedition(ref); } catch (err) { toast(`⚠️ ${esc(err.message)}`); m.close(); done(); return; }
    const lucky = ev.lucky; const noSun = !ev.sun && !ev.over && EXP_SPOTS[ev.spot].base.sun; // 家长把「游戏阳光」调到 0
    const harvest = ev.harvest || [];
    const slots = [
      ev.sun ? { art: resSun(40), name: '阳光', n: ev.sun } : null,
      ...Object.entries(ev.seeds || {}).map(([k, n]) => ({ art: seedSvg(k, 40), name: `${PLANTS[k]?.name || ''}种子`, n })),
      ...Object.entries(ev.shards || {}).map(([k, n]) => ({ art: `${plantArt(k, 40)}${resShard()}`, name: `${PLANTS[k].name}碎片`, n, cls: k === lucky ? 'gold' : harvest.includes(k) ? 'big' : '' })),
    ].filter(Boolean).sort((x, y) => Number(x.cls === 'gold') - Number(y.cls === 'gold')); // 金色的最后落下来
    const tone = lucky ? 'gold' : harvest.length ? 'big' : '';
    if (tone) { sfx.levelup(); setTimeout(() => sfx.win(), 500); confetti(lucky ? 60 : 40); } else sfx.win();
    let t = 0.35;
    const slotHtml = (it) => `<span class="exr-slot ${it.cls || ''}" style="--d:${(t += 0.16).toFixed(2)}s" title="${esc(it.name)}">
      <img class="exr-slot-bg" src="/sprites/ui/bag_slot_v2.webp" alt="" draggable="false">
      <span class="exr-slot-art">${it.art}</span><b class="exr-n">+${it.n}</b>${it.cls === 'big' ? '<i class="exr-x2">×2</i>' : ''}
      <small>${esc(it.name)}</small></span>`;
    m.el.innerHTML = `${woodFrame()}<div class="exr opened ${tone}">
      ${ribbonTitle(lucky ? '运气真好！' : harvest.length ? '大丰收！' : '带回来啦')}
      <div class="exr-stage"><img class="exr-rays spin" src="/sprites/cards/aw_burst${tone === 'big' ? '' : '_light'}_v2.webp" alt="" draggable="false"><img class="exr-chest pop" src="/sprites/icons/chest_${lucky ? 'gold' : box}_open${!lucky && box === 'wood' ? '' : '_v2'}.webp" alt="" draggable="false"></div>
      ${lucky ? `<div class="exr-cap gold">捡到了 ${RQ[PLANTS[lucky].rarity] || ''} ${esc(PLANTS[lucky].name)}的碎片</div>` : ''}
      ${harvest.length ? `<div class="exr-hv">${harvest.map((k) => `<span>${qCard(k, 36, 'exr-ck')}<i class="exr-x2">×2</i></span>`).join('')}</div>
        <div class="exr-cap">${harvest.length > 1 ? `这 ${harvest.length} 张` : esc(PLANTS[harvest[0]].name)}带回的东西翻倍</div>` : ''}
      ${slots.length ? `<div class="exr-grid">${slots.map(slotHtml).join('')}</div>` : ''}${noSun ? '<div class="exr-cap">爸爸妈妈把游戏里的阳光调成了 0，这次没有阳光</div>' : ''}${ev.over ? `<div class="exr-cap">${SUN_FULL}</div>` : ''}
      ${artBtn('green', '收下', 'data-a="ok"')}
    </div>`;
  });
}
// 今天还没在课堂过关一组（TAI-118）：一张卡说清楚差什么，按钮直接过去。规则在 store.js 的 expGate
const lockHtml = () => `<div class="exp-lock"><img class="exp-lock-pic" data-fill="cover" src="/sprites/study/hall_math.webp" alt="" draggable="false"><div class="exp-lock-t"><b>先学一组，再出门打工</b><span><i>今天在课堂过关一组，</i><i>答对 3 题就行</i></span></div><button class="btn sun" data-exclass="1">去课堂</button></div>`;
export function openExpeditions() {
  let pick = null; // 正在选卡的地方
  let sel = [];
  let last = null; // 刚点上的那张：在场景里蹦一下
  let rf = 'all'; // 按品质筛
  let pinned = []; // 进来时帮选的卡，排在最前面
  let fresh = null; // 刚派出去的那一队：从左边走进场景
  let gate = true; // 今天能不能派
  let pageEl = null; // 选卡时给页面加 exp-picking：内容撑满一屏，卡少时按钮也在最底下
  const mark = () => pageEl?.classList.toggle('exp-picking', !!pick);
  // 进来先帮挑好 3 张：不在出战中的 R、N 卡（R 在前）；SR、SSR 收获多但派走就不能对战，留给孩子自己决定
  const autoPick = () => { const { list, busy } = expCands(S.derive()); return list.filter((k) => !busy.has(k) && EXP_RANK[PLANTS[k].rarity] <= 1).slice(0, EXPEDITION.maxCards); };
  const draw = () => {
    const d = S.derive(); gate = S.expGate(d); if (!gate) { pick = null; sel = []; } // 选到一半过了零点：回到第一页，说清楚要先学一组
    mark();
    const now = Date.now();
    const left = Math.max(0, EXPEDITION.perDay - d.expToday);
    const full = d.expeditions.length >= EXPEDITION.concurrent;
    const teams = d.expeditions.map((e) => sceneHtml(e, now, fresh)).join('');
    if (pick) {
      const sp = EXP_SPOTS[pick];
      const { list: all, busy } = expCands(d);
      if (!all.length) return emptyHtml(pick, d, now);
      // 刚进来帮选的那几张排最前面（只在进来时定一次，点来点去卡不会跳）
      const cand = [...pinned.filter((k) => all.includes(k)), ...all.filter((k) => !pinned.includes(k))];
      const rars = Object.keys(EXP_RANK).filter((r) => cand.some((k) => PLANTS[k].rarity === r)).reverse();
      if (rf !== 'all' && !rars.includes(rf)) rf = 'all';
      const shown = cand.filter((k) => rf === 'all' || PLANTS[k].rarity === rf);
      // 卡面和每日对战选卡同一套（kit.js 的 cardTile：品质卡框、N/R/SR/SSR 宝石、等级）；选中的卡底边正中打个小对号（12-15）
      const tile = (k) => {
        const on = sel.includes(k);
        const sub = `${busy.has(k) ? '<em class="exp-busy">出战中</em>' : ''}<span class="exp-mul">收获×${EXP_RARITY[PLANTS[k].rarity].mul}</span>`;
        return cardTile(k, d, { cls: `${on ? 'in-deck' : ''} ${busy.has(k) ? 'exp-busy-ck' : ''}`, attrs: `data-ek="${k}"`, size: 52, mark: on, keepSt: true, sub });
      };
      const strong = cand.some((k) => EXP_RANK[PLANTS[k].rarity] >= 2);
      return `<div class="exp-pick">${pickScene(pick, sel, last)}${pickSun(d, sp, now)}
        <div class="exp-tip">${strong ? `SR、SSR 带回更多，但这 ${sp.hours} 小时<b>不能上场</b>` : '品质越高，带回越多，还可能<b>大丰收</b>'}</div>
        ${rars.length > 1 ? `<div class="exp-rf">${[['all', '全部'], ...rars.map((r) => [r, RQ[r]])].map(([k, l]) => `<button class="${rf === k ? 'on' : ''}" data-rf="${k}">${l}</button>`).join('')}</div>` : ''}
        <div class="bt-deck v3 exp-cand">${shown.map(tile).join('')}</div>
        ${all.length < EXPEDITION.maxCards ? nextHtml(d) : ''}
        <div class="row even-btns exp-foot"><button class="btn ghost" data-ex-cancel="1">返回</button><button class="btn sun" data-ex-go="1" ${sel.length ? '' : 'disabled'}>${sel.length ? `派 ${sel.length} 株去` : '先选一株'}</button></div></div>`;
    }
    const lock = !gate && left > 0 && !full; // 派满了、两队都在外面的时候，学了也派不了，先不提
    return `<div class="pg-head18 exp"><img class="pg-head18-bg" data-fill="cover" src="/sprites/ui/exp_head.webp" alt="" draggable="false"><b>${lock ? `学完能派 ${left} 次` : `今天还能派 ${left} 次`}</b><span>出门的植物不能上场</span></div>
      ${teams ? `<div class="exp-sec">正在干活</div><div class="xw-list">${teams}</div>` : ''}
      <div class="exp-sec">去哪儿打工${!left ? '<small>今天派满了，明天再来</small>' : full ? '<small>两队都在外面，等一队回来再派</small>' : ''}</div>${lock ? lockHtml() : sunHtml(d, d.expeditions.length)}
      <div class="exp-spots v2">${Object.entries(EXP_SPOTS).filter(([, sp]) => !sp.work || d.testAll || d.works.has(sp.work)).map(([k, sp]) => `<button class="exp-spot v2" data-spot="${k}" ${!left || full ? 'disabled' : ''}>
        <span class="exp-spot-img">${expImg(k, 'exp-banner')}<i class="exp-hours">${uiIcon('timer', 14)}${sp.hours} 小时</i>${lock ? `<i class="exp-key">${uiIcon('lock', 18)}</i>` : ''}</span><span class="exp-main"><b>${esc(sp.name)}</b><small class="exp-gets">${GETS[k].map((n) => pic(n, '')).join('')}${sp.gets === '都有' ? '三样都有' : `带回${esc(sp.gets)}`}</small>${LONG[k] ? `<small>${LONG[k]}</small>` : ''}</span></button>`).join('')}</div>`;
  };
  // 点一下植物：蹦起来说一句
  const chat = (b) => {
    sfx.tap(); b.classList.remove('hop'); setTimeout(() => b.classList.add('hop'), 20); setTimeout(() => b.classList.remove('hop'), 620);
    const t = talk(plantLine(b.dataset.xp, 'in'), true); const sc = b.closest('.xw-scene'); if (!t || !sc) return;
    sc.querySelector('.xw-say')?.remove(); sc.insertAdjacentHTML('beforeend', `<span class="xw-say">${esc(t)}</span>`);
    const el = sc.querySelector('.xw-say'); setTimeout(() => el?.remove(), 3000);
  };
  const { m, redraw: redraw0 } = openPage('派遣打工', draw, (b, rd0) => {
    const rd = () => { rd0(); fitB(pageEl); };
    if (b.dataset.exclass) { sfx.tap(); m.close(); go('study'); return true; }
    if (b.dataset.spot && !gate) { sfx.tap(); toast(`先在课堂过关一组，伙伴就能去${EXP_SPOTS[b.dataset.spot].name}`); return true; }
    if (b.dataset.spot) { pick = b.dataset.spot; sel = autoPick(); pinned = [...sel]; rf = 'all'; sfx.tap(); rd(); return true; }
    if (b.dataset.rf) { rf = b.dataset.rf; sfx.tap(); rd(); return true; }
    if (b.dataset.ek) {
      const k = b.dataset.ek;
      if (sel.includes(k)) sel = sel.filter((x) => x !== k);
      else if (sel.length >= EXPEDITION.maxCards) toast(`一次最多派 ${EXPEDITION.maxCards} 株，先点一株拿下来`);
      else {
        sel = [...sel, k]; last = k;
        // 取舍提醒：派走出战中的卡、或史诗传说，说清楚这几个小时没法上场
        if (expCands(S.derive()).busy.has(k)) toast(`${esc(PLANTS[k].name)}在出战卡组里，派走的 ${EXP_SPOTS[pick].hours} 小时不能对战`);
        else if (EXP_RANK[PLANTS[k].rarity] >= 2) toast(`${RQ[PLANTS[k].rarity]} ${esc(PLANTS[k].name)}带回得多，但这 ${EXP_SPOTS[pick].hours} 小时不能上场`);
      }
      sfx.tap(); rd(); last = null; return true;
    }
    if (b.dataset.exCancel) { pick = null; sel = []; rf = 'all'; rd(); return true; }
    if (b.dataset.exGo) {
      try { fresh = S.startExpedition(pick, sel).id; } catch (err) { toast(`⚠️ ${esc(err.message)}`); return true; }
      sfx.plant(); toast(`🧭 派出去了，${EXP_SPOTS[pick].hours} 小时后回来`); pick = null; sel = []; rd(); fresh = null; const sc = pageEl.querySelector('.cp-body'); if (sc) sc.scrollTop = 0; return true;
    }
    if (b.dataset.xp) { chat(b); return true; }
    if (b.dataset.xnext) { sfx.tap(); openLockedPlant(b.dataset.xnext, () => m.close()); return true; }
    if (b.dataset.claim) { sfx.tap(); openExpChest(b.dataset.claim, rd); return true; }
    return false;
  });
  pageEl = m.el; mark(); fitB(pageEl);
  // 倒计时：每 30 秒只改数字和进度条，动画不断；有一队回来了才整页重画
  const timer = setInterval(() => {
    if (!m.el.closest('#modal-root')) { clearInterval(timer); return; }
    if (gate !== S.expGate()) { redraw0(); fitB(m.el); return; } // 另一台设备上学完了同步过来，或者过了零点
    if (pick) return;
    const now = Date.now(); const list = S.derive().expeditions; const els = [...m.el.querySelectorAll('.xw')];
    if (els.length !== list.length || list.some((e) => now >= e.end && !els.find((x) => x.dataset.team === e.id)?.classList.contains('back'))) { redraw0(); fitB(m.el); return; }
    for (const e of list) { const x = els.find((y) => y.dataset.team === e.id); const t = x.querySelector('.xw-left'); if (t) { t.textContent = `${leftText(e.end - now)}后回来`; x.querySelector('.xw-bar i').style.width = `${donePct(e, now)}%`; } }
  }, 30000);
}
