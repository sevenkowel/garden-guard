// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 有装备的游戏共用的装备页（12-26）：花园飞行队、花盆守卫队、花园突击队、花园摩托、极速赛车、登山越野车。上面是现在这一套的样子，中间是选中的那一件，下面挑
//   规则在 gear.js；题只在这里做，打的时候不出题
import { sfx } from '../../web/sound.js';
import { modal, toast, openPage } from '../../web/app.js';
import { playQuiz } from '../../web/study.js';
import { passSet, markOpen } from './rules.js';
import { GEAR, kindOf, upCost, gearState, wear, unlock, upgrade } from './gear.js';
import { PLANES, BOT_LV, cellOf } from './plane-fit.js';
import { artOf } from './art.js'; import { ownArt } from '../../web/redraw.js'; import { GD, gdSrc } from './gd.js';

// 一条图里的第 k 格（rows 行）
const cell = (n, k, cols, c = '', rows = 1) => `<i class="hg-s ${c}"><img data-fill src="/sprites/play/${n}.webp" style="width:${cols * 100}%;height:${rows * 100}%;left:${-(k % cols) * 100}%;top:${-Math.floor(k / cols) * 100}%" alt="" draggable="false"></i>`;
// 重画的图（gd.js）：一排几格，格子不是方的，按高放正中
const gd = (n, k, c = '', z = 1) => { const [N, w, h] = GD[n]; const p = (w / h) * 100 * z; return `<i class="hg-s ${c}"><i style="position:absolute;display:block;overflow:hidden;left:50%;top:${50 - 50 * z}%;height:${100 * z}%;width:${p}%;margin-left:${-p / 2}%"><img data-fill src="${gdSrc(n)}" style="width:${N * 100}%;height:100%;left:${-k * 100}%" alt="" draggable="false"></i></i>`; };
const one = (src, c = '') => `<i class="hg-s ${c}"><img data-fill="contain" src="${ownArt(`/sprites/${src}.webp`)}" alt="" draggable="false"></i>`;
const MPIC = { m0: 'raid/eq_armor_purple', m1: 'battle/fx_mf_sweep', m2: 'play/p_bomb', m3: 'play/p_shield', m4: 'raid/mod_sight', m5: 'raid/mod_bolt' };
const PIC = {
  plane: { p: (o, c) => cell(o.art, 2, 3, c), g: (o, c) => cell('plane_shot', cellOf(o), 12, c), w: (o, c) => cell('plane_wing', +o.id[1], 6, c), m: (o, c) => one(MPIC[o.id], c) },
  tank: { p: (o, c) => gd('tk_me', +o.id[1], c), g: (o, c) => cell('plane_shot', o.cell, 12, c), w: (o, c) => one(`plants/${o.img}`, c), m: (o, c) => one(o.img, c) },
  moto: { p: (o, c = '') => `<i class="hg-s ${c}"><img data-fill src="/sprites/play/mbike${+o.id[1] + 1}.webp" style="width:405%;height:135%;left:-17.5%;top:-35%" alt="" draggable="false"></i>`, g: (o, c) => cell('moto_weapon', o.img, 6, c), m: (o, c) => cell('road_part', +o.id[1], 6, c, 2) },
  race: { p: (o, c) => cell(`rcar${+o.id[1] + 1}`, 0, 4, c), m: (o, c) => cell('road_part', 6 + +o.id[1], 6, c, 2) },
  hill: { p: (o, c) => cell('hill_full', +o.id[1], 5, c), m: (o, c) => cell('hill_part', +o.id[1], 4, c) },
  run: { g: (o, c) => one(`raid/${o.img}`, c), w: (o, c) => one(`plants/${o.img}`, c), m: (o, c) => one(o.img, c) },
};
const BG = { plane: 'play/sky_day_v2', tank: 'adventure/train_wide', run: 'hall1/adv_day_wide', moto: 'play/track_far1_v2', race: 'play/track_far2_v2', hill: 'play/hill_far1_v2' };
const PART = '<img src="/sprites/battle/fx_mf_gear_v2.webp" width="24" height="24" alt="" draggable="false">'; const PLAN = '<img src="/sprites/icons/reward_book.webp" width="24" height="24" alt="" draggable="false">';

export function openGear(game, onClose) {
  const D = GEAR[game]; const pic = (id, c) => PIC[game][id[0]](D.all[id], c); let tab = D.kinds[0].k; let sel = gearState(game).fit[tab];
  // 舞台：飞机两边是僚机、头上是主炮；坦克旁边站着守卫；突击队员旁边是枪和伙伴
  const stage = (f) => (['moto', 'race', 'hill'].includes(game) ? `${f.g ? pic(f.g, 'gn sd') : ''}${pic(f.p, 'me')}` : game === 'plane' ? `${f.w ? pic(f.w, 'wg') : ''}<span>${pic(f.g, 'gn')}${pic(f.p, 'me')}</span>${f.w ? pic(f.w, 'wg') : ''}` : game === 'tank' ? `${pic(f.g, 'gn sd')}${pic(f.p, 'me')}${f.w ? pic(f.w, 'wg pl') : ''}` : `${f.w ? pic(f.w, 'wg pl') : ''}${gd('troop_shoot', 0, 'me')}${pic(f.g, 'gun')}`);
  const draw = () => {
    const f = gearState(game); const o = D.all[sel]; const Q = kindOf(game, sel); const k = Q.k; const own = f.own.has(sel); const l = f.lv(sel); const on = f.fit[k] === sel; const full = l >= (Q.max || 1); const cost = upCost(game, sel, l);
    const btns = !own ? (o.need != null ? `<p class="hg-need">打过第 ${o.need} 关就送</p>` : `<button class="btn sun" data-hg="get" ${f.plans < o.cost ? 'disabled' : ''}>用 ${o.cost} 张图纸${k === 'w' ? D.get : '造'}</button>`) : `${Q.keep ? '' : Q.once ? '<p class="hg-need">已经装上了</p>' : on ? (Q.none ? '<button class="btn ghost" data-hg="off">先不带</button>' : '<p class="hg-need">正在用</p>') : `<button class="btn" data-hg="wear">${k === 'w' ? '带上' : '换上'}</button>`}${Q.once ? '' : full ? '<p class="hg-need">升满了</p>' : `<button class="btn sun" data-hg="up" ${f.parts < cost ? 'disabled' : ''}>升级　${cost} 零件</button>`}`;
    const more = k === 'p' ? D.more(o, l).map((t) => `<span>${t}</span>`).join('') : ''; const L = D.kinds.find((x) => x.k === tab);
    return `<div class="hg"><div class="hg-top"><img class="lb-bg" data-fill="cover" src="/sprites/${BG[game]}.webp" alt="" draggable="false"><span class="hg-have"><em>${PART}零件 ${f.parts}</em><em>${PLAN}图纸 ${f.plans}</em></span><div class="hg-fly">${stage(f.fit)}</div></div>
      <div class="hg-one">${pic(sel, 'big')}<div><b>${o.n}${own && !Q.once ? `<small>${l} 级</small>` : ''}</b><span>${o.say}</span>${more}</div>${game === 'plane' && k === 'p' ? cell(`plane_bot${sel[1]}`, 1, 3, l >= BOT_LV ? 'bt' : 'bt no') : ''}</div><div class="hg-btns">${btns}</div>
      <div class="ph-seg hg-tab">${D.kinds.map((x) => `<button class="${x.k === tab ? 'on' : ''}" data-tab="${x.k}">${x.n}</button>`).join('')}</div>
      <div class="hg-list">${L.list.map((x) => { const has = f.own.has(x.id); const now = f.fit[tab] === x.id; return `<button class="hg-c ${x.id === sel ? 'on' : ''} ${has ? '' : 'shut'}" data-id="${x.id}">${pic(x.id)}<b>${x.n}</b><small>${has ? (now ? (tab === 'w' ? '正跟着' : '正在用') : L.once ? '装上了' : `${f.lv(x.id)} 级`) : x.need != null ? `过第 ${x.need} 关` : `${x.cost} 张图纸`}</small></button>`; }).join('')}</div>
      <button class="btn sun big hg-quiz" data-hg="quiz">做一组题，得一张图纸</button><p class="hg-tip">课堂里过关一组也得一张，有装备的游戏都能用。${D.part}。</p></div>`;
  };
  const pg = openPage(D.room, draw, (b, redraw) => {
    const d = b.dataset; const k = sel[0]; if (d.tab) { sfx.tap(); tab = d.tab; sel = gearState(game).fit[tab] || D.kinds.find((x) => x.k === tab).list[0].id; redraw(); return true; } if (d.id) { sfx.tap(); sel = d.id; redraw(); return true; }
    if (d.hg === 'wear') { sfx.confirm(); wear(game, { [k]: sel }); redraw(); return true; } if (d.hg === 'off') { sfx.tap(); wear(game, { [k]: '' }); redraw(); return true; }
    if (d.hg === 'get') { if (unlock(game, sel)) { sfx.levelup(); if (k !== 'm') wear(game, { [k]: sel }); show(pic(sel, 'huge'), `${k === 'w' && D.get !== '造' ? '请来了' : '造好了'}：${D.all[sel].n}`, D.all[sel].say); } redraw(); return true; }
    if (d.hg === 'up') { if (upgrade(game, sel)) { sfx.levelup(); const l = gearState(game).lv(sel); if (game === 'plane' && k === 'p' && l === BOT_LV) show(cell(`plane_bot${sel[1]}`, 1, 3, 'huge'), '学会变形了', `打飞机攒满能量，按左下角变成${PLANES[+sel[1]].bot.n}`); else toast(`${D.all[sel].n}升到 ${l} 级`); } redraw(); return true; }
    if (d.hg === 'quiz') { sfx.tap(); playQuiz((r) => { const ok = r && r.correct >= 3; if (ok) { passSet(r); markOpen(); sfx.win(); toast('过关！得到一张图纸'); } else if (r) toast(`答对 ${r.correct} 题，答对 3 题得图纸`); redraw(); }, '做一组题，得一张图纸'); return true; }
    return false;
  });
  const shut = pg.m.close; pg.m.close = (...a) => { shut(...a); onClose?.(); }; return pg;
}
function show(pic, t, s) { const m = modal(`<div class="ph-res"><div class="hg-show">${pic}</div><h2>${t}</h2><p>${s}</p><div class="ph-btns"><button class="btn sun" data-a="ok">好的</button></div></div>`); m.el.addEventListener('click', (e) => { if (e.target.closest('[data-a]')) { sfx.tap(); m.close(); } }); }
