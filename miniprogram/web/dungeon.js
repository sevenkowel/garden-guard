// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, location } from '../dom/globals.js';
// 地下城 + 爬塔的界面（2.0 G 组）
// 主页：主角、钥匙、跟班、5 个地下城、爬塔和兄弟排行 → 装备页（7 个位置、背包、强化、分解、信物）
// 一趟怎么玩：2026-12-23 起是动作玩法（learn/dgrun.js 规则、learn/dgrun-ui.js 画面），3 层，每间房打完三选一祝福、自己挑门
import { ownArt } from './redraw.js';
import * as S from './store.js';
import { PLANTS } from './data.js';
import { modal, toast, esc, askGender } from './app.js';
import { uiIcon, sunSvg, PLANT_ART, artIcon, pill3 } from './art.js';
import { cardTile, emptyCard, rqOf, leafIcon, roleImg, artBtn } from './kit.js';
import { sfx } from './sound.js';
import { withLoad } from './loading.js';
import { plantArt, cardPower } from './battle.js';
import { elementsOf, elementPower, ELEMENTS } from './traits.js';
import { eq } from './dgtile.js';
import { SLOTS, SLOT_KEYS, STATS, RARITY, SETS, EXCLUSIVES, ENHANCE, TOKEN, LEAD_MAX, LEAD_COST, BAG_MAX, BASES, PERKS, heroStats, heroPower, itemName, itemStats, itemScore, mainValue, statText, rollItem, rollRarity, leadOf, tokenOk } from './gear.js';
import { THEMES, themeOf, FLOORS, ROLE_TEXT, roleOfBody } from './dgcore.js';

// 图：/sprites/dungeon/（主角、怪、背景）；装备、节点、宝箱是图标（/sprites/icons/，art.js 的 ICON_SETS）
const DG = '/sprites/dungeon/';
// 12-14 小园丁的样子跟着装备走：同一套 4 件穿齐 → 这一套的整身造型（自带武器）；不然看武器（专属 > 普通）；铲子是默认图
// HERO_ART：图到了的造型（docs/design/2026-12-14-小园丁武器和套装出图提示词.md），没到的还用默认图
export const HERO_ART = new Set(['can', 'knight', 'staff', 'bow', 'sword', 'sun_staff', 'frost_hoe', 'set_flame', 'slingshot', 'comet_can', 'set_scarecrow', 'vine_whip', 'set_frost', 'hammer', 'thunder_rake', 'set_nut']);
export function heroVar(equip = {}) {
  const n = {}; for (const it of Object.values(equip)) if (it?.set) n[it.set] = (n[it.set] || 0) + 1;
  const set = Object.keys(n).find((k) => n[k] >= 4); const w = equip.weapon || {};
  return [set && `set_${set}`, w.ex, w.base].find((v) => HERO_ART.has(v)) || ''; // 图没到的造型往下退一档
}
export const heroImg = (look, pose = 'idle', v = '') => { const g = look === 'girl' ? 'girl' : 'boy'; return v ? `${DG}hero/hero_${g}_${v}_${pose}.webp` : `${DG}hero_${g}_${pose}.webp`; };
export const myHeroImg = (pose = 'idle') => { const g = S.derive().dg; return heroImg(g.look, pose, heroVar(g.equip)); };
const bgImg = (cls, src) => `<img class="${cls}" data-fill="cover" src="${src}" alt="" draggable="false">`;
// 装备图标：专属武器 ex_weapon_*、信物（金色挂牌中间放卡）、套装 set_{套装}_{位置}、普通 eq_{位置}_{样子}
const itemImgName = (it) => (it.ex ? `ex_weapon_${it.ex}` : it.set ? `set_${it.set}_${it.slot}` : `eq_${it.slot}_${it.base}`);
export function itemIcon(it, size = 34) {
  if (it.token) return `<span class="dg-tokic" style="width:${size}px;height:${size}px">${artIcon('ex_token_base', SLOTS[it.slot].icon, size)}<span>${plantArt(it.token, Math.round(size * 0.5))}</span></span>`;
  return artIcon(itemImgName(it), SLOTS[it.slot].icon, size);
}
export const owned = (d, k) => d.unlockedPlants.has(k) && (d.activated.has(k) || k === 'pea');
const bodyOf = (k) => PLANT_ART[k]?.body || 'pea';

// 出战跟班 → 战斗要的数据（战力、元素、有没有信物）
function followersOf(d, keys, tokens = []) {
  return keys.filter((k) => owned(d, k) && !d.awayCards.has(k)).map((k) => {
    const els = elementsOf(k);
    return { key: k, body: bodyOf(k), power: cardPower(k, d.plantLevels[k] || 1), els, ep: elementPower(k) + (d.awakened.has(k) ? 0.4 : 0), token: tokens.includes(k) };
  });
}
// 主角现在的属性（等级 + 装备 + 套装），带上跟班和信物
function heroNow(d) {
  const team = teamOf(d);
  const h = heroStats({ lv: d.dg.hero.lv, equip: d.dg.equip, plus: d.dg.plus, followers: team });
  const tk = h.tokens.find((k) => team.includes(k));
  h.tokenEl = tk ? elementsOf(tk)[0] : null;
  h.forge = Object.fromEntries(Object.keys(d.dg.forge).filter((s) => d.dg.equip[s]).map((s) => [s, d.dg.forge[s]]));
  h.weapon = d.dg.equip.weapon?.ex || d.dg.equip.weapon?.base || '';
  h.tree = d.dg.tree; // 技能树（learn/skilltree.js 的 withTree 在战斗和装备页里算上）
  if (h.tokenEl === 'none') h.tokenEl = null;
  return { hero: h, followers: followersOf(d, team, h.tokens) };
}
// 跟班：没选过就挑战力最高的 3 张（带队力不超过 7）
function teamOf(d) {
  const t = (d.dg.team || []).filter((k) => owned(d, k) && !d.awayCards.has(k));
  if (t.length) return t;
  const pool = Object.keys(PLANTS).filter((k) => owned(d, k) && !d.awayCards.has(k)).sort((a, b) => cardPower(b, d.plantLevels[b] || 1) - cardPower(a, d.plantLevels[a] || 1));
  const out = [];
  for (const k of pool) if (out.length < 3 && leadOf([...out, k]) <= LEAD_MAX && !out.some((x) => bodyOf(x) === bodyOf(k))) out.push(k);
  return out;
}

// ---------- 主页 ----------
// 2026-12-01 改成「出发营地」：上半是主角 + 3 个跟班站成一队（点主角去装备、点跟班换跟班），一行资源；
// 下面一张「出发」大卡（当前选的地下城），上面一排 5 个地下城小图标切换；爬塔一张小卡（排名一句话，点进去才看排行）
let pickTheme = null;
export function dungeonHubHtml(d) {
  if (!d.dg.started) { try { S.dgStart(); } catch (e) { /* 只是没领到新手装备 */ } }
  const dd = S.derive();
  const g = dd.dg;
  const { hero } = heroNow(dd);
  const team = teamOf(dd);
  const openOf = (i) => i === 0 || !!g.clears[THEMES[i - 1].key];
  // 默认选：第一个还没通关的已解锁地下城，都通关了就最后一个
  const firstTodo = THEMES.findIndex((t, i) => openOf(i) && !g.clears[t.key]);
  const lastOpen = THEMES.reduce((a, t, i) => (openOf(i) ? i : a), 0);
  let ti = THEMES.findIndex((t) => t.key === pickTheme);
  if (ti < 0 || !openOf(ti)) ti = firstTodo >= 0 ? firstTodo : lastOpen;
  const twr = pickTheme === 'tower'; // 爬塔和五个地下城放在一起选（12-24）
  const t = THEMES[ti];
  const rec = [1, 6, 10, 17, 26][ti];
  const lvOk = g.hero.lv >= rec;
  const fol = (i) => {
    const k = team[i];
    return k ? `<button class="dg-cf f${i}" data-dgteam="1"><span class="dg-cf-art">${plantArt(k, 58)}</span><small>${ROLE_SHORT[kindOf(k)]}</small></button>`
      : `<button class="dg-cf f${i} empty" data-dgteam="1"><span class="dg-cf-art">＋</span><small>带跟班</small></button>`;
  };
  const rank = S.rankKids().map((k) => ({ k, w: S.derive(k.id).dg.towerWeek })).sort((a, b) => b.w - a.w);
  const myRank = rank.findIndex((r) => r.k.id === S.currentKid()) + 1;
  const start = Math.floor(g.towerBest / 10) * 10 + 1;
  return `<div class="dg-hub v2">
    <div class="dg-camp">${bgImg('dg-campbg', `${DG}dg_${t.key}_map.webp`)}
      <div class="dg-camp-top"><span class="dg-cpow"><small>战力</small><b>${heroPower(hero)}</b></span>
        <span class="dg-cres"><button data-dgmat="1">${artIcon('ui_key_study', 'book', 18)}<b>${dd.keysLeft}</b></button><button data-dgmat="1">${artIcon('ui_enhance_stone', 'spark', 18)}<b>${g.stones}</b></button><button data-dgequip="1">${uiIcon('bag', 16)}<b>${g.items.size}</b>/${BAG_MAX}</button></span></div>
      <div class="dg-squad">
        ${fol(0)}${fol(1)}
        <button class="dg-chero" data-dgequip="1"><img src="${heroImg(g.look, 'idle', heroVar(g.equip))}" alt="" draggable="false"><span class="dg-chlv">Lv.${g.hero.lv}<i><em style="width:${Math.round((g.hero.xp / g.hero.need) * 100)}%"></em></i></span></button>
        ${fol(2)}
      </div>
      <div class="dg-camp-btns"><button class="btn" data-dgequip="1">${uiIcon('sword', 20)} 装备</button><button class="btn ghost" data-dgteam="1">${uiIcon('friends', 20)} 跟班 <small>${leadOf(team)}/${LEAD_MAX}</small></button>
        ${S.genderOf() ? '' : '<button class="btn ghost" data-dglook="1">选性别</button>'}</div>
    </div>
    <div class="dg-tpick">${THEMES.map((x, i) => `<button class="${i === ti && !twr ? 'on' : ''} ${openOf(i) ? '' : 'locked'} ${g.clears[x.key] ? 'clear' : ''}" data-dgpick="${x.key}" ${openOf(i) ? '' : 'disabled'}>
      <span class="dg-tpc"><img class="dg-tpmap" data-fill="cover" src="${DG}dg_${x.key}_map.webp" alt="" draggable="false"><img class="dg-tpboss" src="${ownArt(x.boss[1])}" alt="" draggable="false">${openOf(i) ? '' : `<i class="lk">${uiIcon('lock', 18)}</i>`}${g.clears[x.key] ? '<i class="ok">✓</i>' : ''}<small>${esc(x.name)}</small></span></button>`).join('')}</div>
    <button class="dg-tw4 ${twr ? 'on' : ''}" data-dgpick="tower"><img class="dg-tw4bg" data-fill="cover" src="${DG}tower_cover.webp" alt="" draggable="false"><i class="lb-sh"></i><span class="wl-t"><b>爬塔</b><small>最高第 ${g.towerBest} 层${rank.length > 1 ? ` · 这周兄弟里第 ${myRank} 名` : ''}</small></span></button>
    <div class="dg-info">${twr ? `<b>爬塔</b><small>从第 ${start} 层开始，能爬多高就爬多高</small>`
    : `<b>${esc(t.name)}<i class="${g.clears[t.key] ? 'on' : ''}">${g.clears[t.key] ? `通关 ${g.clears[t.key]} 次` : '还没通关'}</i></b>
      <small class="${lvOk ? '' : 'warn'}">推荐 Lv.${rec}，你 Lv.${g.hero.lv}${lvOk ? '' : '，有点难'} · Boss ${esc(t.boss[0])}</small><small class="gift">${artIcon(`set_${t.set}_hat`, 'gift', 20)}掉${esc(SETS[t.set].name)}套装${g.exGot.has(t.ex) ? '' : ` · 首通送 ${esc(EXCLUSIVES[t.ex].name)}`}</small>`}</div>
    <div class="wm-bar dg-bar">${dd.keysLeft ? artBtn('yellow', `${artIcon('ui_key_study', 'book', 24)}${twr ? '开始爬塔' : '出发'} · 花 1 把钥匙`, twr ? 'data-dgtower="1"' : `data-dgtheme="${t.key}"`) : artBtn('green', '没钥匙了，去做学习任务拿', 'data-go="tasks:study"')}</div>
  </div>`;
}

export function onDungeonClick(b, rerender) {
  if (b.dataset.dgtheme) { sfx.tap(); startRun(b.dataset.dgtheme, rerender); return true; }
  if (b.dataset.dgequip) { sfx.tap(); eq('openEquip', rerender); return true; }
  if (b.dataset.dgteam) { sfx.tap(); openTeam(rerender); return true; }
  if (b.dataset.dgtower) { sfx.tap(); startTower(rerender); return true; }
  if (b.dataset.dglook) { sfx.tap(); askGender(rerender); return true; }
  if (b.dataset.dgpick) { pickTheme = b.dataset.dgpick; sfx.tap(); rerender?.(); return true; }
  if (b.dataset.dgmat) { sfx.tap(); eq('openMaterials'); return true; }
  return false;
}

// ---------- 跟班 ----------
// 2026-12-01 重做：以前一个弹框铺出全部 100 多张卡、5000 像素高
// 现在：上面 3 个槽位（点一下拿下来）+ 带队力格子；中间按作用分组（默认「推荐」只放每种作用最强的、带得起的）；
// 下面每行 4 张小卡，带队力不够的变灰、写「差 N」；槽满了再点一张 → 点上面换掉哪一张
export const ROLE_SHORT = { shot: '射手', bounce: '弹射', splash: '炮手', area: '范围', shield: '护盾', heal: '回血', stun: '打晕' };
// 第三项是 uiIcon 名；空的用作用图标（round12 role_*）
const TEAM_TABS = [['rec', '推荐', 'star'], ['heal', '回血', ''], ['shield', '护盾', ''], ['shot', '射击', ''], ['splash', '炸弹', ''], ['area', '范围', ''], ['stun', '打晕', ''], ['all', '全部', 'cards']];
const kindOf = (k) => roleOfBody(bodyOf(k)).kind;
const leadCost = (k) => LEAD_COST[PLANTS[k].rarity] || 1;
function openTeam(after) {
  const d = S.derive();
  let sel = teamOf(d);
  let tab = 'rec'; let pending = null; // pending：槽满了时点的那张，等孩子点上面换掉哪一张
  const pwr = (k) => cardPower(k, d.plantLevels[k] || 1);
  const pool = Object.keys(PLANTS).filter((k) => owned(d, k) && !d.awayCards.has(k)).sort((a, b) => pwr(b) - pwr(a));
  const m = modal('', { close: true, wide: true, className: 'bm-modal dg-teampick v2 v3' });
  const listOf = () => {
    if (tab === 'all') return pool;
    if (tab === 'rec') {
      // 每种作用挑一张：先挑现在带得起的里面最强的；一张都带不起（带队力用满了）就挑最强的，卡上写「差 N」，点了进「换掉哪一张」
      const left = LEAD_MAX - leadOf(sel);
      const out = [];
      for (const kd of ['heal', 'shield', 'shot', 'splash', 'area', 'stun', 'bounce']) {
        const can = pool.filter((x) => kindOf(x) === kd && !sel.includes(x));
        const k = can.find((x) => leadCost(x) <= left) || can[0];
        if (k) out.push(k);
      }
      return out;
    }
    return pool.filter((k) => (tab === 'shot' ? ['shot', 'bounce'].includes(kindOf(k)) : kindOf(k) === tab));
  };
  const draw = () => {
    const used = leadOf(sel); const left = LEAD_MAX - used;
    // 12-13 第 3 版：卡片下面一条对齐的小木牌（作用 + 带队力），右上角是手绘的关闭 / 换图标
    const slot = (i) => {
      const k = sel[i];
      if (!k) return `<div class="dg-s3">${emptyCard(`data-slot="${i}"`, `dg-sl ${pending ? 'want' : ''}`)}<div class="dg-s3info empty">空位</div></div>`;
      return `<div class="dg-s3 ${pending ? 'swap' : ''}">${cardTile(k, d, { cls: `dg-sl ${pending ? 'swap' : ''}`, attrs: `data-slot="${i}"`, size: 60 })}
        <i class="dg-s3x">${pending ? '<b>换</b>' : '<img src="/sprites/icons/ui_close.webp" alt="" draggable="false">'}</i>
        <div class="dg-s3info c${i}">${leafIcon(14)}<em>${leadCost(k)}</em></div></div>`;
    };
    const pips = Array.from({ length: LEAD_MAX }, (_, i) => {
      let acc = 0; let owner = -1;
      sel.forEach((k, si) => { if (i >= acc && i < acc + leadCost(k)) owner = si; acc += leadCost(k); });
      return `<i class="${owner >= 0 ? `on s${owner}` : ''}">${leafIcon(20)}</i>`;
    }).join('');
    const list = listOf();
    const tile = (k) => {
      const at = sel.indexOf(k); const c = leadCost(k);
      const short = at < 0 && sel.length < 3 && c > left ? c - left : 0;
      // 12-13：候选卡只留卡面 + 下面一个带队力数字；不再褪色、不再写作用和「差 N」（分类按钮已经分好作用了），带不起的数字变红
      return cardTile(k, d, { cls: `dg-ck v3 ${at >= 0 ? 'sel' : ''} ${short ? 'poor' : ''} ${pending === k ? 'pend' : ''}`, attrs: `data-tk="${k}"`, size: 56, sub: `<span class="dg-cost ${short ? 'no' : ''}">${leafIcon(14)}${c}</span>`, badge: at >= 0 ? '✓' : null });
    };
    // 12-13 第 3 版布局：标题单独一行；上面一块「出战」木框（三个槽 + 带队力），下面一块「候选」（分类 + 卡）；信物挪到底下和「好了」并排
    // 换卡的说明不再单独占一行：换卡时写在出战框的标题上；带队力的规则点「带队力」看
    m.el.innerHTML = `<div class="bm-head"><h3>选跟班</h3></div>
      <div class="dg-team3">
        <div class="dg-t3hd">${pending ? `<span>换上<b>${esc(PLANTS[pending].name)}</b>：点要换掉的那张</span><button class="dg-t3no" data-unpend="1">算了</button>` : `<span>出战跟班</span><small>点卡片拿下来</small>`}</div>
        <div class="dg-slots v3">${[0, 1, 2].map(slot).join('')}</div>
        <div class="dg-leadbar v3"><button class="dg-lt" data-lrule="1">带队力</button><span class="dg-lpips">${pips}</span><b class="dg-lnum">${used}/${LEAD_MAX}</b></div>
      </div>
      <div class="dg-pool3">
        <div class="dg-ttabs pills">${TEAM_TABS.map(([k, l, ic]) => `<button class="${tab === k ? 'on' : ''}" data-ttab="${k}">${pill3(tab === k ? 'green' : 'cream')}${ic ? uiIcon(ic, 16) : roleImg(k, 18)}${l}${k === 'all' ? ` ${pool.length}` : ''}</button>`).join('')}</div>
        <div class="dg-cand v2">${list.map(tile).join('') || '<div class="dg-empty"><img class="empty-sprout" src="/sprites/ui/empty_sprout.webp" data-fill="contain" style="width:49px;height:72px" alt="" draggable="false"><p>这一类还没有卡</p></div>'}</div>
      </div>
      <div class="modal-foot dg-tfoot"><button class="btn ghost" data-tokens="1">${artIcon('ex_token_base', 'medal', 22)}信物</button><button class="btn" data-tok="1">好了</button></div>`;
  };
  draw();
  const scrollTop = () => { const c = m.el.querySelector('.dg-cand'); if (c) c.scrollTop = 0; };
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ttab) { tab = b.dataset.ttab; pending = null; sfx.tap(); draw(); scrollTop(); return; }
    if (b.dataset.unpend) { pending = null; draw(); return; }
    if (b.dataset.lrule) { sfx.tap(); toast(`带队力最多 ${LEAD_MAX}：普通卡 1、稀有 2、史诗 3、传说和限定 4，最多带 3 张`); return; }
    if (b.dataset.tokens) { sfx.tap(); eq('openTokens', () => draw()); return; }
    if (b.dataset.slot != null) {
      const i = Number(b.dataset.slot); const k = sel[i];
      if (pending) {
        if (!k) { if (leadOf([...sel, pending]) > LEAD_MAX) { toast('带队力不够'); return; } sel = [...sel, pending]; }
        else {
          const next = sel.map((x, j) => (j === i ? pending : x));
          if (leadOf(next) > LEAD_MAX) { toast(`换上以后带队力 ${leadOf(next)}，超过 ${LEAD_MAX} 了，换另一张试试`); return; }
          sel = next;
        }
        pending = null; sfx.confirm?.(); draw(); return;
      }
      if (k) { sel = sel.filter((x) => x !== k); sfx.tap(); draw(); }
      return;
    }
    if (b.dataset.tk) {
      const k = b.dataset.tk;
      if (sel.includes(k)) { sel = sel.filter((x) => x !== k); pending = null; sfx.tap(); draw(); return; }
      if (sel.length >= 3) { pending = k; sfx.tap(); draw(); return; }
      if (leadOf([...sel, k]) > LEAD_MAX) { pending = k; sfx.tap(); draw(); return; }
      sel = [...sel, k]; pending = null; sfx.tap(); draw(); return;
    }
    if (b.dataset.tok) { try { S.dgSetTeam(sel); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; } m.close(); after?.(); }
  });
}

// ---------- 一趟地下城 / 爬塔 ----------
// 2026-12-23 重做成动作玩法：规则 learn/dgrun.js、画面 learn/dgrun-ui.js（整趟都在一张画布里），这里只管进场、掉落和结算
async function openRun({ mode, theme, floor = 1, best = 0, firstClear = false, onEnd, as }) { // as：自测指定 [男孩女孩, 武器]
  const d = S.derive(); const { hero, followers } = heroNow(d); const t = themeOf(theme);
  const newbie = !Object.values(d.dg.clears || {}).some(Boolean) && (d.dg.towerBest || 0) < 3;
  const run = { exDone: false };
  const drops = {
    gear: (L, bias, set, rar) => (rar ? rollItem({ lv: Math.max(1, Math.round(L)), rar }) : dropItem(t, L, bias, set)),
    boss: (L) => {
      const ownedSlots = new Set([...d.dg.items.values()].filter((it) => it.set === t.set).map((it) => it.slot));
      const missing = SETS[t.set].slots.filter((s) => !ownedSlots.has(s));
      const slot = missing.length ? missing[Math.floor(Math.random() * missing.length)] : null;
      const out = [rollItem({ lv: L, set: t.set, slot, rar: Math.max(2, rollRarity(2.5)) }), dropItem(t, L, 2.5)];
      if (firstClear && !run.exDone && !S.derive().dg.exGot.has(t.ex)) { run.exDone = true; out.push(rollItem({ lv: L, rar: 3, ex: t.ex })); }
      return out;
    },
  };
  try {
    if (as) hero.weapon = as[1];
    const [look, hv] = as || [d.dg.look, heroVar(d.dg.equip)]; const G = look === 'girl' ? 'girl' : 'boy'; const D = '/sprites/dungeon/'; const pose = (p) => (hv ? `${D}hero/hero_${G}_${hv}_${p}.webp` : `${D}hero_${G}_${p}.webp`);
    const [m, man] = await withLoad(mode === 'tower' ? 'tower' : 'dg', () => Promise.all([require.async('../learn/lib/dgrun-ui.js'), require.async('../play/lib/man.js').catch(() => null)]), { title: mode === 'tower' ? `第 ${floor} 层` : t.name, imgs: () => [mode === 'tower' ? `${D}tower_arena.webp` : `${D}dg_${t.key}_arena${t.key === 'castle' ? '_n' : ''}.webp`, `/sprites/hero/${G}${/^set_/.test(hv) ? `_${hv}` : ''}.webp`, '/sprites/hero/arms.webp'] });
    return m.openDgRun({
      mode, theme: t.key, floor, best, hero, followers, look, hv, newbie, ease: newbie || S.gradeNum() <= 2 ? 0.8 : 1, drops, balance: d.balance, man,
      itemImg: (it) => `/sprites/icons/${itemImgName(it)}.webp`, itemText: (it) => { const [k, v] = Object.entries(itemStats(it))[0]; return [itemName(it), `${STATS[k].name} +${STATS[k].pct ? `${Math.round(v * 100)}%` : Math.round(v)}`]; },
      shopGoods: (L) => [0, 1].map(() => dropItem(t, L, 1)).map((it) => { const x = { ...it, rar: Math.max(2, it.rar) }; return { it: x, price: Math.round(25 * L * (x.rar + 1)) }; }), onEnd,
    });
  } catch (e) { console.error(e); toast('地下城没加载出来，看看网络再试一次'); return null; }
}
const settle = (o) => { try { return S.dgFinishRun(o); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return null; } };
function startRun(themeKey, after) {
  const d = S.derive();
  if (d.keysLeft <= 0) { toast('今天的学习钥匙用完了：做学习任务、练数学小课堂能拿钥匙'); return; }
  const t = themeOf(themeKey);
  openRun({ mode: 'dungeon', theme: t.key, firstClear: !d.dg.clears[t.key], onEnd: (r) => {
    const ev = settle({ mode: 'dungeon', theme: t.key, cleared: r.cleared, reached: r.cleared ? FLOORS : r.reached, mk: r.mk, kills: r.kills, bless: r.bless, nohit: r.nohit, items: r.items, stones: r.stones, xp: r.xp, sun: r.sun, spent: r.spent, label: `地下城·${t.name}：${r.cleared ? '通关' : `到第 ${r.reached} 层`}` });
    eq('showLoot', r.cleared ? `通关「${t.name}」！` : '这趟先到这里', ev, after);
  } });
}

// 掉一件：forceSet = 一定是这里的套装
function dropItem(t, L, bias, forceSet = false) {
  const lv = Math.max(1, Math.round(L));
  const rar = rollRarity(bias);
  if (forceSet || Math.random() < 0.25) return rollItem({ lv, rar: Math.max(1, rar), set: t.set });
  return rollItem({ lv, rar });
}
// ---------- 爬塔：从存档层开始一层层往上，每层打完自己走楼梯；倒下或者走「停下」那扇门就结束 ----------
function startTower(after) {
  const d = S.derive();
  if (d.keysLeft <= 0) { toast('今天的学习钥匙用完了'); return; }
  const best = d.dg.towerBest; const f = Math.floor(best / 10) * 10 + 1;
  openRun({ mode: 'tower', theme: THEMES[Math.min(4, Math.floor((f - 1) / 20))].key, floor: f, best, onEnd: (r) => {
    const ev = settle({ mode: 'tower', reached: r.reached, mk: r.mk, kills: r.kills, bless: r.bless, nohit: r.nohit, items: r.items, stones: r.stones, xp: r.xp, sun: r.sun, label: `爬塔：到第 ${r.reached} 层` });
    eq('showLoot', r.reached > best ? `新纪录：第 ${r.reached} 层！` : `爬到第 ${r.reached} 层`, ev, after);
  } });
}

// 测试模式（?nosync）：直接开一趟，拿到里面的对象（自动截图用）
if (typeof window !== 'undefined') window.__openRun = (o) => (typeof location !== 'undefined' && /[?&]nosync/.test(location.search) ? openRun({ onEnd() {}, ...o }) : null);
export { followersOf, heroNow };
