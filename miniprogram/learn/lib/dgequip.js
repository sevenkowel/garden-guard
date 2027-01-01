// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城装备界面（2.0 第三轮；12-12 挪进 learn 分包，点开装备时才加载，小方块留在主包 dgtile.js）
// 装备主页：上面人物 + 7 个装备格，中间角色信息，下面一排功能按钮（背包 / 强化 / 分解 / 材料 / 信物），每个功能单独一页
// 装备一律先显示成小方块（图标 + 名字），点开是详情弹卡（词条 + 穿上 / 强化 / 分解）；强化在单独的强化页里敲锤子
import { forgeInfo, finisher } from './dgforge.js';
import * as S from '../../web/store.js';
import { PLANTS, MAX_STAR } from '../../web/data.js';
import { modal, toast, esc, openPage, confirmBox, openCard } from '../../web/app.js';
import { uiIcon, sunSvg, artIcon, iconImgUrl, starImg, starRow } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { plantArt } from '../../web/battle.js';
import { SLOTS, SLOT_KEYS, RARITY, SETS, EXCLUSIVES, ENHANCE, TOKEN, BAG_MAX, BASES, PERKS, SALVAGE, heroPower, itemName, itemScore, mainValue, statText, tokenOk } from '../../web/gear.js';
import { heroNow, owned, itemIcon, heroImg, heroVar } from '../../web/dungeon.js';
import { woodFrame, artBtn } from '../../web/kit.js';
import { rarStyle, DGI, slotBg, plusBadge, wearTag, selMark, itemTile } from '../../web/dgtile.js';
import { BRANCHES, NODES, NODE_KEYS, SLOT_N, TIER_NEED, treePoints, spentOf, canLearn, cleanSlots, withTree } from './skilltree.js';

// 装备格子的底框图（2026-12-03 round11）：普通木头、优秀绿叶、精良蓝宝石、史诗紫水晶、传说金色花冠
// 角标（round11）：强化 +N 是一颗蓝宝石、「穿着」是一片叶子吊牌、分解选中是红色圆对勾
// 三段图（两头不拉伸，中间拉长）：页签、容量条
const slice3 = (name) => ['l', 'm', 'r'].map((k) => `<img class="s3-${k}" data-fill="" src="${DGI}${name}_${k}.webp" alt="" draggable="false">`).join('');
const DOLL_L = ['hat', 'cloth', 'pants', 'shoe'];
const DOLL_R = ['weapon', 'neck', 'ring'];
const ghost = (s, size = 38) => `<span class="dg-ghost">${artIcon(`eq_${s}_${BASES[s][0][0]}`, SLOTS[s].icon, size)}</span>`;
// 强化页（12-12 换图）：背景是铁匠铺（dungeon/token_forge，铁砧在树桩上），敲打的是锤子铁砧图标（ui/eq_fn_enh）；
// 名字写在按稀有度的名牌上（ui/title_plate_*），+几用强化徽章图，属性前后对比两张小卡中间一个箭头图
const PLATE = ['n', 'n', 'r', 'e', 'l'];
const UI = '/sprites/ui/';
const pic = (src, cls) => `<img class="${cls}" data-fill="" src="${src}" alt="" draggable="false">`;
const bigPlus = (p) => `<i class="dg-bplus">${pic(`/sprites/od/ui_badge_plus.webp`, 'dg-bpimg')}<b>+${p}</b></i>`;
const hammerIcon = (s = 28) => `<img src="${UI}eq_fn_enh.webp" width="${s}" height="${s}" alt="" draggable="false">`;

// ---------- 小方块和详情卡 ----------
// 小方块：图标（稀有度边框和底色）+ 名字；cur 穿着、sel 选中（分解）、beam 掉落时的光柱
// 详情卡：名字（稀有度颜色）、主属性、副属性、特殊词条、套装进度、专属 / 信物说明
function forgeLine(it, forge) {
  const p = forgeInfo(it.slot, forge[it.slot]);
  return `<div class="dg-iset dg-forge-perk"><b>${SLOTS[it.slot].name} · ${p.name}${it.id ? '（换装保留）' : ''}</b><span class="${p.active ? 'on' : ''}">${p.desc}</span></div>`;
}
export function itemCard(it, plus = 0, { equipped = false, compare = null, setN = null } = {}) {
  const st = SETS[it.set];
  if (st && setN == null) setN = Object.values(S.derive().dg.equip).filter((x) => x?.set === it.set).length;
  return `<div class="dg-item r${it.rar}" style="${rarStyle(it)}">
    <div class="dg-ihead"><span class="dg-iic">${slotBg(it.rar)}${itemIcon(it, 50)}${plusBadge(plus)}</span>
      <div class="dg-iname"><b>${esc(itemName(it))}</b><small><i class="dg-rtag">${RARITY[it.rar].name}</i>${it.lv} 级 · ${SLOTS[it.slot].name}${equipped ? '<em class="dg-wear">穿着</em>' : ''}</small></div>
      ${compare != null ? `<span class="dg-cmp ${compare >= 0 ? 'up' : 'down'}">${compare >= 0 ? '▲' : '▼'}${Math.abs(Math.round(compare))}</span>` : ''}</div>
    <div class="dg-imst"><small>主属性</small><b>${statText(it.main[0], mainValue(it, plus))}</b>${plus ? `<em>强化 +${plus}</em>` : ''}</div>
    ${it.subs.length ? `<div class="dg-subs">${it.subs.map(([k, v]) => `<div class="dg-sub">${statText(k, v)}</div>`).join('')}</div>` : ''}
    ${(it.perks || []).map(([k, v]) => `<div class="dg-perk">${artIcon(`perk_${k}`, PERKS[k]?.ui || 'spark', 24)}<span><b>${esc(PERKS[k]?.name || k)}</b>${esc(PERKS[k]?.desc(v) || '')}</span></div>`).join('')}
    ${st ? `<div class="dg-iset"><b>${esc(st.name)}套装 ${Math.min(setN, st.slots.length)}/${st.slots.length}</b><span class="${setN >= 2 ? 'on' : ''}">2 件：${esc(st.d2)}</span>${st.d4 ? `<span class="${setN >= 4 ? 'on' : ''}">4 件：${esc(st.d4)}</span>` : ''}</div>` : ''}
    ${it.slot === 'weapon' ? `<div class="dg-iex">每第 3 次普攻使出「${finisher(it.ex || it.base)}」</div>` : ''}
    ${forgeLine(it, S.derive().dg.forge)}
    ${it.ex ? `<div class="dg-iex">${esc(EXCLUSIVES[it.ex].desc)}</div>` : it.token ? `<div class="dg-iex">带${esc(PLANTS[it.token].name)}出战时它的战力 ×${TOKEN.power}，主角攻击带上它的元素</div>` : ''}
  </div>`;
}
// 详情弹卡：view = 只看（宝箱、商人里的），不然底下一排 穿上/脱下 · 强化 · 分解
// onSwap：从装备页点身上的装备进来时给，底下一排变成 更换 · 强化 · 脱下（更换去这个位置的列表）
export function openItemSheet(it, { after = null, view = false, onSwap = null } = {}) {
  const draw = () => {
    const g = S.derive().dg;
    const own = !view && g.items.has(it.id);
    const p = own ? g.plus[it.id] || 0 : 0;
    const cur = g.equip[it.slot]; const isCur = own && cur?.id === it.id;
    const cmp = own && !isCur ? itemScore(it, p) - (cur ? itemScore(cur, g.plus[cur.id] || 0) : 0) : null;
    const canSalv = own && !isCur && !it.ex && !it.token;
    // 身上这件：同位置有没有更好的（更换按钮上带个绿箭头和件数）
    const others = own && isCur && onSwap ? [...g.items.values()].filter((x) => x.slot === it.slot && x.id !== it.id) : [];
    const better = others.some((x) => itemScore(x, g.plus[x.id] || 0) > itemScore(it, p));
    return `${itemCard(it, p, { equipped: isCur, compare: cmp })}
      ${own && isCur && onSwap ? `<div class="dg-sact v2">${artBtn(better ? 'green' : 'cream', `更换${others.length ? `<small>${better ? '有更好的' : `${others.length} 件可换`}</small>` : '<small>没有别的</small>'}`, 'data-s="swap"')}
        ${artBtn(p >= ENHANCE.max ? 'cream' : 'yellow', `${p >= ENHANCE.max ? '满强化' : '强化'}<small>${p >= ENHANCE.max ? '' : `+${p} → +${p + 1}`}</small>`, `data-s="enh" ${p >= ENHANCE.max ? 'disabled' : ''}`)}
        ${artBtn('cream', '脱下', 'data-s="wear"')}</div>`
      : own ? `<div class="dg-sact v2">${artBtn(isCur ? 'cream' : 'green', isCur ? '脱下' : '穿上', 'data-s="wear"')}
        ${artBtn(p >= ENHANCE.max ? 'cream' : 'yellow', p >= ENHANCE.max ? '满强化' : '强化', `data-s="enh" ${p >= ENHANCE.max ? 'disabled' : ''}`)}
        ${artBtn('cream', '分解', `data-s="salv" ${canSalv ? '' : 'disabled'}`)}</div>` : ''}`;
  };
  const m = modal(draw(), { className: 'dg-sheet', close: true });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-s]');
    if (!b || b.disabled) return;
    const g = S.derive().dg; const isCur = g.equip[it.slot]?.id === it.id;
    try {
      if (b.dataset.s === 'wear') { S.dgEquip(it.slot, isCur ? null : it.id); sfx.confirm?.(); toast(isCur ? '脱下了' : `穿上了${itemName(it)}`); m.close(); after?.(); return; }
      if (b.dataset.s === 'enh') { m.close(); openEnhance(it.id, after); return; }
      if (b.dataset.s === 'swap') { m.close(); onSwap?.(); return; }
      if (b.dataset.s === 'salv') {
        confirmBox({ title: `分解${itemName(it)}？`, body: `能拿到 ${SALVAGE[it.rar]} 个强化石，分解了就没有了`, ok: '分解' }).then((go) => {
          if (!go) return;
          const ev = S.dgSalvage([it.id]); sfx.coin?.(); toast(`分解得到 ${ev.stones} 个强化石`); m.close(); after?.();
        });
      }
    } catch (err) { toast(`⚠️ ${esc(err.message)}`); }
  });
  return m;
}
const chestOf = (items) => { const r = Math.max(0, ...items.map((it) => it.rar)); return r >= 3 ? 'gold' : r >= 2 ? 'silver' : 'wood'; };
const lootGrid = (items) => `<div class="dg-grid dg-loot">${items.map((it, i) => itemTile(it, 0, { attr: `data-view="${i}"`, beam: true, cls: 'drop', style: `--d:${0.05 + Math.min(i, 12) * 0.065}s` })).join('')}</div>`;
// 打完一趟 / 一次爬塔：列出拿到的东西
export function showLoot(title, ev, after) {
  const items = ev?.items || [];
  // 详情在原框里切换，避免多层木框互相遮挡。掉落多时只滚中间一块。
  const m = modal(`<h3>${esc(title)}</h3>
    <div class="dg-results-body">
      <div class="dg-summary">
        <div class="dg-res">${items.length ? `<img class="dg-chimg" src="${iconImgUrl(`chest_${chestOf(items)}_open`)}" alt="">` : ''}
          <span>${artIcon('ui_enhance_stone', 'spark', 20)} +${ev?.stones || 0}</span><span>经验 +${ev?.xp || 0}</span>${ev?.sun ? `<span>${sunSvg(16)} +${ev.sun}</span>` : ''}</div>
        ${items.length ? lootGrid(items) : '<div class="pc-done">这趟没拿到装备</div>'}
      </div>
      <div class="dg-detail" hidden></div>
    </div>
    <div class="modal-foot"><button class="btn block" data-a="ok">好的</button></div>`, { dismissible: false, className: 'dg-results' });
  const body = m.el.querySelector('.dg-results-body'); const summary = m.el.querySelector('.dg-summary');
  const detail = m.el.querySelector('.dg-detail'); const ok = m.el.querySelector('[data-a="ok"]');
  let scroll = 0;
  m.el.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-view]');
    if (tile) {
      try {
        const html = itemCard(items[Number(tile.dataset.view)]);
        scroll = body.scrollTop; detail.innerHTML = html; summary.hidden = true; detail.hidden = false;
        ok.textContent = '返回奖励'; body.scrollTop = 0; sfx.tap();
      } catch { toast('装备详情暂时打不开'); }
    } else if (e.target.closest('[data-a="ok"]')) {
      if (detail.hidden) { m.close(); after?.(); return; }
      detail.hidden = true; summary.classList.add('seen'); summary.hidden = false; ok.textContent = '好的'; body.scrollTop = scroll;
    }
  });
  if (items.some((it) => it.ex || it.rar >= 3)) sfx.win(); else sfx.coin();
}

// ---------- 装备主页 ----------
let lastStats = null; // 上次画出来的属性：变高了就闪绿色「+」
export function openEquip(after) {
  const { m, redraw } = openPage('主角装备', () => {
    const d = S.derive(); const g = d.dg;
    const hero = withTree(heroNow(d).hero, g.tree); // 属性算上技能树的被动（暴击、跟班加成）
    const ptsLeft = treePoints(g.hero.lv) - spentOf(g.tree.lv);
    const slotBtn = (s) => {
      const it = g.equip[s]; const p = it ? g.plus[it.id] || 0 : 0;
      return `<button class="dg-ds ${it ? `r${it.rar}` : 'empty'}" data-slot="${s}" ${it ? `style="${rarStyle(it)}"` : ''}><span class="dg-dsi">${it ? `${slotBg(it.rar)}${itemIcon(it, 44)}` : ghost(s)}${plusBadge(p)}</span><small>${it ? esc(itemName(it)) : `${SLOTS[s].name} · 空`}</small></button>`;
    };
    const perks = Object.entries(hero.perk || {});
    // 8 个属性一次全列出来（两列四行）；比上次打开时变高了的，数字旁边闪一个绿色「+」
    const stats = [
      ['hp', 'hp', '血量', hero.hp, hero.hp],
      ['atk', 'atk', '攻击', hero.atk, Math.round(hero.atk)],
      ['def', 'def', '防御', hero.def, Math.round(hero.def)],
      ['spd', 'spd', '攻速', 1000 / hero.interval, `${Math.round((1000 / hero.interval) * 100) / 100}/秒`],
      ['crit', 'crit', '暴击', hero.crit, `${Math.round(hero.crit * 100)}%`],
      ['critDmg', 'critdmg', '暴伤', hero.critDmg, `${Math.round(hero.critDmg * 100)}%`],
      ['dodge', 'dodge', '闪避', hero.dodge, `${Math.round(hero.dodge * 100)}%`],
      ['aura', 'aura', '跟班加成', hero.aura || 0, `${Math.round((hero.aura || 0) * 100)}%`],
    ];
    const ups = new Set(lastStats ? stats.filter(([k, , , v]) => v > (lastStats[k] ?? v) + 1e-9).map(([k]) => k) : []);
    lastStats = Object.fromEntries(stats.map(([k, , , v]) => [k, v]));
    const xpPct = Math.round((g.hero.xp / Math.max(1, g.hero.need)) * 100);
    return `<div class="dg-doll"><img class="dg-dbg" data-fill="cover" src="/sprites/dungeon/eq_room_bg.webp" alt="" draggable="false">
        <div class="dg-dcol">${DOLL_L.map(slotBtn).join('')}</div>
        <div class="dg-dmid"><div class="dg-pow"><small>战力</small><b>${heroPower(hero)}</b></div>
          <img class="dg-dhero" src="${heroImg(g.look, heroVar(g.equip))}" alt="" draggable="false"></div>
        <div class="dg-dcol">${DOLL_R.map(slotBtn).join('')}<span class="dg-ds dg-dsp"></span></div>
      </div>
      <div class="dg-info v3">
        <div class="dg-ihd v3"><b>小园丁 Lv.${g.hero.lv}</b><button class="btn small" data-best="1">一键穿最好</button></div>
        <div class="dg-xp v2"><img class="mp-trough" src="/sprites/ui/tg_track.webp" data-fill alt="" draggable="false"><span class="mp-in"><i style="width:${xpPct}%"></i></span><small>经验 ${g.hero.xp} / ${g.hero.need}</small></div>
        <div class="dg-stats v3">${stats.map(([k, ic, name, v, show]) => `<div class="dg-st3"><img src="/sprites/ui/st_${ic}_v2.webp" alt="" draggable="false"><span><small>${name}</small><b>${show}${ups.has(k) ? '<em class="dg-up">+</em>' : ''}</b></span></div>`).join('')}</div>
        <div class="dg-ihd v3"><b>地下城 · ${finisher(hero.weapon)}</b><button class="btn small" data-forgeinfo="1">部位能力</button></div>
        ${perks.length || hero.sets.length ? `<div class="dg-caps v2">${perks.length ? `<div class="dg-cap-row"><em>特殊词条</em>${perks.map(([k, v]) => `<button class="dg-cap" data-perk="${k}">${artIcon(`perk_${k}`, PERKS[k].ui, 18)}${esc(PERKS[k].name)}</button>`).join('')}</div>` : ''}${hero.sets.length ? `<div class="dg-cap-row"><em>套装</em>${hero.sets.map((x) => `<span class="dg-cap set">${esc(x)}</span>`).join('')}</div>` : ''}</div>`
          : '<div class="dg-none v2">还没有套装和特殊词条：史诗、传说装备带特殊词条，同一套穿 2 件有加成</div>'}
      </div>
      <div class="dg-funcs v2">
        <button class="dg-plank" data-fn="bag"><img src="/sprites/od/ui_bag_all.webp" alt="" draggable="false"><span><b>背包</b><small>${g.items.size}/${BAG_MAX}</small></span></button>
        <button class="dg-plank" data-fn="enh"><img src="/sprites/ui/eq_fn_enh.webp" alt="" draggable="false"><span><b>强化</b><small>强化石 ${g.stones}</small></span></button>
        <button class="dg-plank" data-fn="salv"><img src="/sprites/ui/eq_fn_salv.webp" alt="" draggable="false"><span><b>分解</b><small>换强化石</small></span></button>
        <button class="dg-plank" data-fn="tree"><img src="/sprites/icons/cat_skill.webp" alt="" draggable="false"><span><b>技能树</b><small>${ptsLeft > 0 ? `还有 ${ptsLeft} 点` : `Lv.${g.hero.lv}`}</small></span>${ptsLeft > 0 ? `<i class="num-dot">${ptsLeft}</i>` : ''}</button>
      </div>`;
  }, (b, rd) => {
    const again = () => { rd(); after?.(); };
    if (b.dataset.forgeinfo) {
      const g = S.derive().dg;
      modal(`<h3>地下城部位能力</h3><div class="dg-hint">每个部位记住最高强化，穿着就生效。+3、+6、+10 各提升一次。主属性仍跟着原装备。</div>${SLOT_KEYS.map((slot) => forgeLine({ slot }, g.forge)).join('')}`, { close: true });
      return true;
    }
    // 点身上的装备：直接弹详情（更换 · 强化 · 脱下）；空的位置：去这个位置的列表挑一件
    if (b.dataset.slot) {
      sfx.tap();
      const slot = b.dataset.slot; const it = S.derive().dg.equip[slot];
      if (it) openItemSheet(it, { after: again, onSwap: () => openSlotList(slot, again) });
      else openSlotList(slot, again);
      return true;
    }
    // 12-15：点词条弹出它是干什么的（以前只有鼠标悬停才看得到，手机上看不到）
    if (b.dataset.perk) { const pk = b.dataset.perk; const d2 = S.derive(); const v = withTree(heroNow(d2).hero, d2.dg.tree).perk?.[pk]; if (PERKS[pk]) toast(v != null ? `${PERKS[pk].name}：${PERKS[pk].desc(v)}` : PERKS[pk].name); return true; }
    if (b.dataset.best) {
      const d = S.derive(); let n = 0;
      for (const s of SLOT_KEYS) {
        const list = [...d.dg.items.values()].filter((it) => it.slot === s).sort((a, c) => itemScore(c, d.dg.plus[c.id] || 0) - itemScore(a, d.dg.plus[a.id] || 0));
        if (list[0] && d.dg.equip[s]?.id !== list[0].id) { S.dgEquip(s, list[0].id); n++; }
      }
      if (n) sfx.confirm?.();
      toast(n ? `换上了 ${n} 件更好的` : '已经穿着最好的了'); again(); return true;
    }
    const fn = b.dataset.fn;
    if (fn) {
      sfx.tap();
      if (fn === 'bag') openBag(again);
      else if (fn === 'enh') openEnhance(null, again);
      else if (fn === 'salv') openSalvage(again);
      else if (fn === 'mat') openMaterials();
      else if (fn === 'tok') openTokens(again);
      else if (fn === 'tree') openSkillTree(again);
      return true;
    }
    return false;
  });
  return { m, redraw };
}

// ---------- 一个装备位：这个位置的全部装备（穿着的排第一）----------
function openSlotList(slot, after) {
  const { redraw } = openPage(SLOTS[slot].name, () => {
    const g = S.derive().dg;
    const cur = g.equip[slot];
    const list = [...g.items.values()].filter((it) => it.slot === slot)
      .sort((a, b) => (b.id === cur?.id) - (a.id === cur?.id) || itemScore(b, g.plus[b.id] || 0) - itemScore(a, g.plus[a.id] || 0));
    return list.length ? `<div class="dg-hint">点一件看详情，可以穿上、强化、分解</div><div class="dg-grid">${list.map((it) => itemTile(it, g.plus[it.id] || 0, { cur: it.id === cur?.id })).join('')}</div>`
      : `<div class="dg-empty">${ghost(slot, 64)}<p>还没有${SLOTS[slot].name}，去地下城里打</p></div>`;
  }, (b, rd) => {
    if (b.dataset.item) { sfx.tap(); const it = S.derive().dg.items.get(b.dataset.item); if (it) openItemSheet(it, { after: () => { rd(); after?.(); } }); return true; }
    return false;
  });
  return redraw;
}

// ---------- 背包：全部装备，按位置筛 ----------
// 2026-12-03 round11 接图：木板墙背景、木头页签（装备图标，不写字）、容量条、木框面板，最后一行用空格补齐再多一行
const BAG_BG_N = 8; // 木板墙竖着铺几张（一张约 300px 高，够 60 格）
function openBag(after) {
  let f = 'all';
  openPage('背包', () => {
    const g = S.derive().dg;
    const eq = new Set(Object.values(g.equip).filter(Boolean).map((x) => x.id));
    const all = [...g.items.values()];
    const list = all.filter((it) => f === 'all' || it.slot === f)
      .sort((a, b) => SLOT_KEYS.indexOf(a.slot) - SLOT_KEYS.indexOf(b.slot) || b.rar - a.rar || itemScore(b, g.plus[b.id] || 0) - itemScore(a, g.plus[a.id] || 0));
    const tab = (k, ic) => `<button class="bag2-tab ${f === k ? 'on' : ''}" data-f="${k}" aria-label="${k === 'all' ? '全部' : SLOTS[k].name}">${slice3(f === k ? 'bag_tab_on' : 'bag_tab_off')}<span class="bag2-tic">${ic}</span></button>`;
    const pct = Math.min(100, Math.round((all.length / BAG_MAX) * 100));
    const warn = all.length >= BAG_MAX - 5;
    const empties = Math.max(0, Math.min(BAG_MAX - all.length, Math.ceil(list.length / 4) * 4 + 4 - list.length));
    const emptyTile = '<span class="dg-tile empty" aria-hidden="true"><span class="dg-tic"><img class="dg-sbg" data-fill="" src="/sprites/dungeon/slot_empty.webp" alt="" draggable="false"></span><b></b></span>';
    return `<div class="bag2"><div class="bag2-bg" aria-hidden="true">${`<img src="/sprites/od/bag_bg.webp" alt="" draggable="false">`.repeat(BAG_BG_N)}</div>
      <div class="bag2-tabs">${tab('all', `<img class="bag2-allic" src="/sprites/od/ui_bag_all.webp" alt="" draggable="false">`)}${SLOT_KEYS.map((s2) => tab(s2, artIcon(`eq_${s2}_${BASES[s2][0][0]}`, SLOTS[s2].icon, 26))).join('')}</div>
      <div class="bag2-cap"><img class="bag2-capic" src="/sprites/od/ui_bag_all.webp" alt="" draggable="false">
        <span class="bag2-bar">${slice3('bag_bar_bg')}<span class="bag2-track">${all.length ? `<span class="bag2-fill ${warn ? 'warn' : ''}" style="width:${pct}%">${slice3('bag_bar_fill')}</span>` : ''}</span></span>
        <b class="${warn ? 'warn' : ''}">${all.length}/${BAG_MAX}</b></div>
      ${warn ? '<div class="bag2-warn">快满了，去「分解」清一清</div>' : ''}
      <div class="bag2-panel">${woodFrame()}<div class="dg-grid bag2-grid">${list.map((it) => itemTile(it, g.plus[it.id] || 0, { cur: eq.has(it.id) })).join('')}${emptyTile.repeat(empties)}</div>
        ${list.length ? '' : '<div class="bag2-none">这里还空着</div>'}</div>
    </div>`;
  }, (b, rd) => {
    if (b.dataset.f) { f = b.dataset.f; sfx.tap(); rd(); return true; }
    if (b.dataset.item) { sfx.tap(); const it = S.derive().dg.items.get(b.dataset.item); if (it) openItemSheet(it, { after: () => { rd(); after?.(); } }); return true; }
    return false;
  });
}

// ---------- 强化页：上面选一件，铁砧上敲三下 ----------
export function openEnhance(id = null, after) {
  let sel = id; let busy = false; let result = null;
  const { redraw } = openPage('强化', () => {
    const g = S.derive().dg;
    const eq = SLOT_KEYS.map((s) => g.equip[s]).filter(Boolean);
    if (!sel || !g.items.has(sel)) sel = eq[0]?.id || null;
    const it = sel ? g.items.get(sel) : null;
    const pickList = it && !eq.some((x) => x.id === it.id) ? [it, ...eq] : eq;
    const row = `<div class="dg-enrow">${pickList.map((x) => `<button class="dg-tile mini r${x.rar} ${x.id === sel ? 'sel' : ''}" style="${rarStyle(x)}" data-pick="${x.id}"><span class="dg-tic">${slotBg(x.rar)}${itemIcon(x, 34)}${plusBadge(g.plus[x.id])}</span></button>`).join('')}</div>`;
    if (!it) return `<div class="dg-empty">${hammerIcon(64)}<p>身上还没有装备。先穿上装备，或者在背包里点一件再点「强化」</p></div>`;
    const p = g.plus[it.id] || 0; const max = p >= ENHANCE.max; const c = ENHANCE.cost(p);
    const rate = Math.round(ENHANCE.rate[Math.min(p, ENHANCE.max - 1)] * 100);
    const arrow = pic('/sprites/cards/aw_arrow.webp', 'dg-earrow');
    return `${row}
      <div class="dg-forge v2 ${busy ? 'busy' : ''} ${result ? (result.ok ? 'ok' : 'fail') : ''}">
        ${pic(`${DGI}token_forge.webp`, 'dg-fbg').replace('data-fill=""', 'data-fill="cover"')}
        <div class="dg-fitem v2 r${it.rar}" style="${rarStyle(it)}">${slotBg(it.rar)}${itemIcon(it, 58)}</div>
        ${pic(`${UI}eq_fn_enh.webp`, 'dg-fhammer')}
        <div class="dg-sparks"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        ${result ? `<div class="dg-fres">${result.ok ? `+${result.to}` : '没成功'}</div>` : ''}
      </div>
      <div class="dg-einfo" style="${rarStyle(it)}">${pic(`${UI}eq_panel.webp`, 'dg-epanel')}
        <div class="dg-eplate">${pic(`${UI}title_plate_${PLATE[it.rar] || 'n'}.webp`, 'dg-eplimg')}<b>${esc(itemName(it))}</b></div>
        <div class="dg-elv">${bigPlus(p)}${max ? '<span class="dg-emax">满了</span>' : `${arrow}${bigPlus(p + 1)}`}</div>
        <div class="dg-ecmp2"><span class="now"><small>现在</small><b>${statText(it.main[0], mainValue(it, p))}</b></span>${max ? '' : `${arrow}<span class="next"><small>强化后</small><b>${statText(it.main[0], mainValue(it, p + 1))}</b></span>`}</div>
        ${max ? '' : `<div class="dg-ecost2"><span class="${g.stones < c.stones ? 'no' : ''}">${artIcon('ui_enhance_stone', 'spark', 26)}<b>${c.stones}</b><small>有 ${g.stones}</small></span><span>${sunSvg(24)}<b>${c.sun}</b></span><span class="rate">${uiIcon('star', 20)}<b>${rate}%</b><small>成功率</small></span></div>`}
      </div>
      ${forgeLine(it, g.forge)}
      ${max ? '<div class="dg-hint">已经强化到最高了</div>' : `${artBtn('yellow', busy ? '敲打中…' : '强化', `data-forge="1" class-x ${busy ? 'disabled' : ''}`).replace(' class-x', '')}
        ${rate < 100 ? '<div class="dg-hint">+7 以上可能失败，失败了装备不会变差</div>' : ''}`}`;
  }, (b, rd) => {
    if (busy) return true;
    if (b.dataset.pick) { sel = b.dataset.pick; result = null; sfx.tap(); rd(); return true; }
    if (b.dataset.forge) {
      busy = true; result = null; rd();
      [0, 300, 600].forEach((t) => setTimeout(() => sfx.clang(), t + 180));
      setTimeout(() => {
        try {
          const ev = S.dgEnhance(sel);
          result = { ok: ev.ok, to: ev.to };
          if (ev.ok) sfx.levelup(); else sfx.wrong?.();
        } catch (err) { toast(`⚠️ ${esc(err.message)}`); }
        busy = false; rd(); after?.();
      }, 950);
      return true;
    }
    return false;
  });
  return redraw;
}

// ---------- 分解：多选，下面告诉能拿几个强化石 ----------
function openSalvage(after) {
  const sel = new Set();
  openPage('分解', () => {
    const g = S.derive().dg;
    const eq = new Set(Object.values(g.equip).filter(Boolean).map((x) => x.id));
    const list = [...g.items.values()].filter((it) => !eq.has(it.id) && !it.ex && !it.token).sort((a, b) => a.rar - b.rar || SLOT_KEYS.indexOf(a.slot) - SLOT_KEYS.indexOf(b.slot));
    for (const id of [...sel]) if (!list.some((it) => it.id === id)) sel.delete(id);
    const stones = list.filter((it) => sel.has(it.id)).reduce((a, it) => a + SALVAGE[it.rar], 0);
    return `<div class="dg-chips"><button data-q="low">选白、绿</button><button data-q="blue">再加蓝</button><button data-q="none">全不选</button></div>
      <div class="dg-hint">穿着的、专属武器、信物不会出现在这里。分解了就没有了，挑清楚再点</div>
      ${list.length ? `<div class="dg-grid">${list.map((it) => itemTile(it, g.plus[it.id] || 0, { sel: sel.has(it.id), attr: `data-tog="${it.id}"` })).join('')}</div>` : '<div class="dg-empty"><p>没有可以分解的装备</p></div>'}
      <div class="dg-foot"><button class="btn block dg-salvgo" data-go="salv" ${sel.size ? '' : 'disabled'}>${sel.size ? `分解 ${sel.size} 件 · 得 ${stones} 强化石` : '点装备选中要分解的'}</button></div>`;
  }, (b, rd) => {
    const g = S.derive().dg;
    const eq = new Set(Object.values(g.equip).filter(Boolean).map((x) => x.id));
    const pool = [...g.items.values()].filter((it) => !eq.has(it.id) && !it.ex && !it.token);
    if (b.dataset.tog) { const id = b.dataset.tog; if (sel.has(id)) sel.delete(id); else sel.add(id); sfx.tap(); rd(); return true; }
    if (b.dataset.q) {
      if (b.dataset.q === 'none') sel.clear();
      else pool.filter((it) => it.rar <= (b.dataset.q === 'low' ? 1 : 2)).forEach((it) => sel.add(it.id));
      sfx.tap(); rd(); return true;
    }
    if (b.dataset.go === 'salv' && sel.size) {
      try { const ev = S.dgSalvage([...sel]); sfx.coin?.(); toast(`分解了 ${sel.size} 件，得到 ${ev.stones} 个强化石`); sel.clear(); } catch (err) { toast(`⚠️ ${esc(err.message)}`); }
      rd(); after?.(); return true;
    }
    return false;
  });
}

// ---------- 材料：有多少、哪里拿、拿来干什么 ----------
export function openMaterials() {
  openPage('材料', () => {
    const d = S.derive(); const g = d.dg;
    const row = (icon, name, n, from, use) => `<div class="dg-mat">${icon}<div><b>${name} <em>${n}</em></b><small>哪里拿：${from}</small><small>拿来干什么：${use}</small></div></div>`;
    return row(artIcon('ui_enhance_stone', 'spark', 44), '强化石', g.stones, '地下城打怪、开宝箱、爬塔每 5 层；分解不要的装备', '强化装备、打造卡牌信物')
      + row(artIcon('ui_key_study', 'book', 44), '学习钥匙', `今天还有 ${d.keysLeft}`, '做学习任务、练数学小课堂（每个 1 把），作业全部写完再多 2 把', '进地下城、爬塔、下花园棋局（每次 1 把）')
      + row(sunSvg(44), '阳光', d.balance, '完成任务、运动、打卡', '强化装备、打造信物、商人买装备；也能换现实里的奖励，想好再花');
  });
}

// ---------- 信物：3 星以上的传说、限定卡可以打造 ----------
export function openTokens(after) {
  openPage('卡牌信物', () => {
    const d = S.derive(); const g = d.dg;
    const made = [...g.items.values()].filter((it) => it.token);
    const cand = Object.keys(PLANTS).filter((k) => tokenOk(k) && owned(d, k) && (d.stars[k] || 0) >= TOKEN.star && !made.some((it) => it.token === k));
    // 第 12 轮：没能打造的也列出来——所有传说、限定卡，写离 3 星还差几星，点开去升星
    const near = Object.keys(PLANTS).filter((k) => tokenOk(k) && owned(d, k) && (d.stars[k] || 0) < TOKEN.star)
      .sort((a, b) => (d.stars[b] || 0) - (d.stars[a] || 0));
    const lockedN = Object.keys(PLANTS).filter((k) => tokenOk(k) && !owned(d, k)).length;
    const canPay = (d.dg.stones || 0) >= TOKEN.stones && d.balance >= TOKEN.sun;
    return `<div class="tk-hero v2"><img class="tk-hero-bg" data-fill="cover" src="/sprites/dungeon/token_forge.webp" alt="" draggable="false">
        <i class="tk-hero-glow"></i>${artIcon('ex_token_base', 'medal', 84, 'tk-hero-ic')}
        <button class="qh tk-q" data-tokhelp="1" aria-label="信物是什么"><img src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false"><b>?</b></button>
      </div>
      ${cand.length ? `<div class="dg-sec">可以打造</div><div class="tk-list">${cand.map((k) => `<div class="tk-row ok"><span class="tk-art">${plantArt(k, 48)}</span><div class="tk-tx"><b>${esc(PLANTS[k].name)}信物</b><span>${starRow(d.stars[k] || 0, MAX_STAR, 14)}</span></div><button class="btn small ${canPay ? 'sun' : ''}" data-tokcraft="${k}" ${canPay ? '' : 'disabled'}>${canPay ? '打造' : '材料不够'}</button></div>`).join('')}</div>` : ''}
      ${made.length ? `<div class="dg-sec">已经有的</div><div class="dg-grid">${made.map((it) => itemTile(it, g.plus[it.id] || 0)).join('')}</div>` : ''}
      ${near.length ? `<div class="dg-sec">差一点就能打造</div><div class="tk-list">${near.map((k) => `<button class="tk-row" data-tokcard="${k}"><span class="tk-art">${plantArt(k, 48)}</span><div class="tk-tx"><b>${esc(PLANTS[k].name)}</b><span>${starRow(d.stars[k] || 0, MAX_STAR, 14)}</span></div><em class="tk-lack">还差 ${TOKEN.star - (d.stars[k] || 0)} 星 ›</em></button>`).join('')}</div>` : ''}
      ${!cand.length && !made.length && !near.length ? `<div class="dg-empty">${artIcon('ex_token_base', 'medal', 64)}<p>还没有传说或限定卡：在「我的伙伴」里翻开一张，升到 ${TOKEN.star} 星就能打造</p></div>` : ''}
      ${lockedN ? `<div class="tk-foot">还有 ${lockedN} 张传说、限定卡没拿到</div>` : ''}`;
  }, (b, rd) => {
    if (b.dataset.tokhelp) { // 12-13：说明收进问号（以前横幅上一长句 + 代码画的 1 / 2 / 3 步骤）
      sfx.tap();
      const row = (icon, k, v) => `<div class="md-sk">${icon}<div><b>${k}</b><span>${v}</span></div></div>`;
      const md = modal(`<div class="md qh-pop"><div class="md-name"><b>卡牌信物</b></div>
        ${row(artIcon('ex_token_base', 'medal', 40), '有什么用', `带这张卡出战：它的战力 ×${TOKEN.power}，主角攻击带上它的元素`)}
        ${row(starImg(40), '哪些卡能打', `传说、限定卡升到 ${TOKEN.star} 星`)}
        ${row(artIcon('ui_enhance_stone', 'spark', 40), '要花', `${TOKEN.stones} 强化石 + ${TOKEN.sun} 阳光`)}
        ${row(uiIcon('medal', 40), '怎么戴', '戒指位或项链位')}
        <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" data-a="x">知道了</button></div></div>`, { className: 'md-modal' });
      md.el.querySelector('[data-a="x"]').onclick = () => md.close(); return true;
    }
    if (b.dataset.tokcraft) {
      try { S.dgCraftToken(b.dataset.tokcraft); sfx.win(); toast('信物打造好了，去戒指或项链位穿上', 'badge'); } catch (err) { toast(`⚠️ ${esc(err.message)}`); }
      rd(); after?.(); return true;
    }
    if (b.dataset.item) { const it = S.derive().dg.items.get(b.dataset.item); if (it) openItemSheet(it, { after: () => { rd(); after?.(); } }); return true; }
    if (b.dataset.tokcard) { sfx.tap(); openCard(b.dataset.tokcard, { tab: 'up', onClose: () => { rd(); after?.(); } }); return true; }
    return false;
  });
}

// ---------- 技能树（12-13）：三条路并排，每条从上往下 5 格；点一格弹说明，学一级 / 带上法术 ----------
// 技能点：主角每升 2 级 1 点；随时免费重置。专属武器的技能不在这里（穿着武器才有）
const KIND_TAG = { up: '加强', passive: '被动', active: '法术' };
const KIND_CLS = { up: 'k-up', passive: 'k-passive', active: 'k-active' }; // 类名写全，小程序转样式时才认得出来
export function openSkillTree(after) {
  const cur = () => { const g = S.derive().dg; return { g, lv: { ...(g.tree.lv || {}) }, slots: cleanSlots(g.tree.lv, g.tree.slots) }; };
  const save = (lv, slots, msg) => {
    try { S.dgSetTree(lv, cleanSlots(lv, slots)); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return false; }
    if (msg) toast(msg); after?.(); return true;
  };
  const nodeBtn = (k, lv, slots, heroLv) => {
    const n = NODES[k]; const l = lv[k] || 0;
    const open = spentOf(lv, n.br) >= TIER_NEED(n.tier);
    const st = l >= n.max ? 'max' : l ? 'on' : canLearn(lv, heroLv, k) ? 'can' : open ? 'wait' : 'lock';
    return `<button class="st-node ${st} ${KIND_CLS[n.kind]}" data-node="${k}">
        <span class="st-ring"><img class="st-rbg" src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false"><img class="st-ic" src="/sprites/${n.img}.webp" alt="" draggable="false">${slots.includes(k) ? '<i class="st-on">带</i>' : ''}</span>
        <b>${esc(n.name)}</b><small>${st === 'lock' ? `还差 ${TIER_NEED(n.tier) - spentOf(lv, n.br)} 点` : `${KIND_TAG[n.kind]} ${l}/${n.max}`}</small></button>`;
  };
  const { redraw } = openPage('技能树', () => {
    const { g, lv, slots } = cur();
    const total = treePoints(g.hero.lv); const left = total - spentOf(lv);
    const slotBox = (i) => {
      const k = slots[i];
      return k ? `<button class="st-slot" data-unslot="${k}"><img src="/sprites/${NODES[k].img}.webp" alt="" draggable="false"><span><b>${esc(NODES[k].name)}</b><small>点一下卸下</small></span></button>`
        : '<span class="st-slot empty"><i>空</i><small>学会的法术点开「带上」</small></span>';
    };
    return `<div class="st-head wood9">
        <div class="st-pts"><span>技能点</span><b>${left}</b><small>/ ${total}</small></div>
        <p>主角每升 2 级多 1 点，三条路点不满，挑喜欢的学。重置不花钱。</p>
        <button class="btn small ghost" data-reset="1" ${spentOf(lv) ? '' : 'disabled'}>重置</button>
      </div>
      <div class="st-slots"><b class="st-lbl">带上的法术</b><div class="st-srow">${Array.from({ length: SLOT_N }, (_, i) => slotBox(i)).join('')}</div></div>
      <div class="st-tree">${BRANCHES.map((b) => `<div class="st-col br-${b.key}">
          <div class="st-bh" style="--bc:${b.color}"><b>${b.name}</b><small>${spentOf(lv, b.key)} 点</small></div>
          <div class="st-path">${NODE_KEYS.filter((k) => NODES[k].br === b.key).sort((a, c) => NODES[a].tier - NODES[c].tier).map((k) => nodeBtn(k, lv, slots, g.hero.lv)).join('<i class="st-vine"></i>')}</div>
        </div>`).join('')}</div>
      <div class="dg-hint">往下一格，这条路要先花够 2 点。武器的技能不在这里：穿着专属武器才有，换掉就没了。</div>`;
  }, (b, rd) => {
    if (b.dataset.reset) {
      confirmBox({ title: '把技能点全拿回来，重新学？', body: '学过的技能都会忘掉，点数全部退回，不花钱。', ok: '重置' }).then((yes) => { if (yes && save({}, [], '技能点都拿回来了')) rd(); });
      return true;
    }
    if (b.dataset.unslot) { const { lv, slots } = cur(); sfx.tap(); if (save(lv, slots.filter((x) => x !== b.dataset.unslot))) rd(); return true; }
    if (b.dataset.node) { sfx.tap(); openNode(b.dataset.node, () => { rd(); }); return true; }
    return false;
  });
  // 一格的说明：现在 / 下一级，学一级、带上 / 卸下
  function openNode(k, done) {
    const n = NODES[k];
    const draw = () => {
      const { g, lv, slots } = cur(); const l = lv[k] || 0;
      const left = treePoints(g.hero.lv) - spentOf(lv);
      const open = spentOf(lv, n.br) >= TIER_NEED(n.tier);
      const why = l >= n.max ? '已经学满了' : !open ? `这条路先花够 ${TIER_NEED(n.tier)} 点才能学（现在 ${spentOf(lv, n.br)} 点）` : left <= 0 ? '技能点不够：主角再升 2 级多 1 点' : '';
      const on = slots.includes(k);
      return `<div class="st-sheet"><span class="st-ring big"><img class="st-rbg" src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false"><img class="st-ic" src="/sprites/${n.img}.webp" alt="" draggable="false"></span>
        <h3>${esc(n.name)}</h3><span class="st-tag ${KIND_CLS[n.kind]}">${KIND_TAG[n.kind]} · ${l}/${n.max} 级</span>
        ${l ? `<div class="st-line"><small>现在</small><p>${esc(n.desc(l))}</p></div>` : ''}
        ${l < n.max ? `<div class="st-line next"><small>${l ? '下一级' : '学会以后'}</small><p>${esc(n.desc(l + 1))}</p></div>` : ''}
        ${why ? `<div class="st-why">${esc(why)}</div>` : ''}
        <div class="row even-btns">
          ${n.kind === 'active' && l ? `<button class="btn" data-a="slot">${on ? '卸下' : '带上'}</button>` : ''}
          <button class="btn sun" data-a="learn" ${why ? 'disabled' : ''}>${l ? '升一级' : '学会'}（1 点）</button>
        </div></div>`;
    };
    const m = modal(draw(), { className: 'bm-modal st-modal' });
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return;
      const { lv, slots } = cur();
      if (b.dataset.a === 'learn') {
        const first = !(lv[k] || 0);
        lv[k] = (lv[k] || 0) + 1;
        let sl = slots;
        if (first && n.kind === 'active' && slots.length < SLOT_N) sl = [...slots, k]; // 第一个学会的法术自动带上
        if (!save(lv, sl, first ? `学会了「${n.name}」！${sl.includes(k) && n.kind === 'active' ? '已经带上' : ''}` : `「${n.name}」升到 ${lv[k]} 级`)) return;
        sfx.levelup?.();
      } else if (b.dataset.a === 'slot') {
        const on = slots.includes(k);
        if (!on && slots.length >= SLOT_N) { toast(`最多带 ${SLOT_N} 个法术：先在上面卸下一个`); return; }
        if (!save(lv, on ? slots.filter((x) => x !== k) : [...slots, k], on ? '卸下了' : '带上了')) return;
        sfx.tap();
      }
      m.el.innerHTML = draw(); done?.();
    });
  }
  return { redraw };
}
