// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 植物卡片详情（信息、升级、升星、觉醒、换皮肤）（12-22 从 app.js 挪进分包，给小程序主包腾地方；点开才加载）
import { ownArt, playPoster } from '../../web/redraw.js';
import * as LINES from './lines.js';
import { PLANTS, CATEGORIES, FUSIONS, UPGRADE_COST, SHARD_COST, MAX_PLANT_LEVEL, plantDamage, MAX_STAR, STAR_COST, KILL_TITLES, AWAKEN } from '../../web/data.js';
import * as S from '../../web/store.js';
import { plantSvg, sunSvg, seedSvg, canWear, wearLabel, isMade, SKIN_OWNER, rarityTag, uiIcon, gameIcon, starImg, isIcy, artIcon, AWAKEN_IMG, awakenUrl, TOP_BG, medalSvg, bossSvg } from '../../web/art.js';
import { ULTS, AW_ART } from './ult-info.js';
import { sfx } from '../../web/sound.js';
import { doUpgrade, canUpgrade, milestones, milestoneText, isSpecial, roleOf, roleText, roleIcon, cardPower, plantArt, runBattle, openBattle } from '../../web/battle.js';
import { clueRow, ingRing, ingRow } from './lab.js';
import { artBtn, cardFace, RQ, elIcon, lvShield, lookOf, thSrc } from '../../web/kit.js';
import { ELEMENTS, elementsOf, elementPower, specialOf } from '../../web/traits.js';
import { confetti, flash } from '../../web/fx.js';
import {
  esc, TAB_RIM, modal, toast, spendBox, onBuySkin, plantCard, go, openExpeditions,
} from '../../web/app.js';

// 没得到的植物（12-25 重排）：一句话说怎么做 → 画出来的线索 → 进度 → 一个直接过去的按钮。
// 句子短到一两行；路怎么走不写字，点按钮就到。pg 是 app.js 的 plantProgress，goTo 是 lockGo
const LOCK = {
  game: (pg) => { const all = pg.g.game === 'all'; const name = all ? '' : PLAY_NAME[pg.g.game]; const chess = ['xq', 'go', 'five', 'jungle'].includes(pg.g.game); const a = pg.g.lv ? (chess ? `打赢第 ${pg.g.lv} 档对手` : `过第 ${pg.g.lv} 关`) : '';
    return { t: all ? `所有小游戏加起来玩满 ${pg.g.n} 局` : `在「${name}」里${a}${pg.g.n ? `，或者玩满 ${pg.g.n} 局` : ''}`, art: `<div class="lk-game"><img data-fill="cover" src="${ownArt(`/sprites/${playPoster(all ? 'hall' : pg.g.game)}.webp`)}" alt="" draggable="false"></div>`, s: all ? '它一来就是觉醒的' : pg.g.n ? '没过关、两个人玩也算一局' : '', bar: pg.by, go: [all ? '去小游戏屋' : `去玩${name}`, 'game'] }; },
  hidden: (pg) => ({ t: `找到${pg.h.need.length === 3 ? '三' : '两'}株对的植物，放进坩埚`, art: clueRow(pg.h.clue), s: '线索藏在这几个词里', go: ['去秘境看线索', 'hidden'] }),
  duo: (pg, d) => ({ t: '两株都练到 10 级 2 星', art: ingRow(pg.h.duo.map((n) => ingRing(d, n, 60, `${d.plantLevels[n] || 1} 级 ${d.stars[n] || 0} 星`))), go: ['去双生看看', 'duo'] }),
  fuse: (pg, d) => ({ t: pg.target ? (pg.cur >= 100 ? '种子攒够了，可以融合啦' : '原料齐了，再攒点种子') : '先拿到两株原料，再融合', art: ingRow(pg.f.need.map((n) => ingRing(d, n, 60))), bar: '种子', go: [pg.cur >= 100 ? '去融合' : '去看配方', 'book'] }),
  boss: (pg) => ({ t: `打倒每周 Boss「${esc(pg.wb.name)}」`, art: `<div class="lk-boss">${bossSvg(pg.wb.key, 84)}</div>`, s: pg.now ? '' : esc(pg.wb.desc), bar: '打掉的血', go: pg.now ? ['去看 Boss', 'boss'] : pg.can ? ['去挑 Boss', 'boss'] : null }),
  badge: (pg) => ({ t: esc(pg.b.desc), art: `<div class="lk-medal">${medalSvg(pg.b, false, 76)}<b>${esc(pg.b.name)}</b></div>`, bar: '做到了', go: ['去看勋章', 'badges'] }),
  cat: (pg) => ({ t: `完成「${esc(pg.name)}」类的任务`, go: ['去做任务', 'tasks'] }),
  other: (pg, d, k) => ({ t: esc(PLANTS[k].desc) }),
};
const PLAY_NAME = { tank: '花盆守卫队', run: '花园突击队', snow: '滚滚雪球', bomb: '樱桃砰砰', pac: '豆园迷宫', mush: '蘑菇跑跑', plane: '花园飞行队', bubble: '泡泡射手', gold: '钩钩挖宝', brick2: '打砖块', slice: '切水果', snake: '贪吃蛇', road: '过马路', box: '推箱子', link: '连连看', match: '消消乐', sudoku: '数独', xq: '象棋', go: '围棋', five: '五子棋', jungle: '斗兽棋', moto: '花园摩托', race: '极速赛车', hill: '登山越野车', duo: '辣椒和冰豆', dig: '坚果挖洞', pipe: '接水管', jump: '一路往上跳', high: '盖高楼', bridge: '造桥' }; // 和 play/rules.js 的 GAMES 一样（那边在别的分包，引不到；bg-gameplants.mjs 会对）
export function openLocked(k, d, pg, goTo) {
  const x = LOCK[pg.kind](pg, d, k);
  const m = modal(`<div class="card-detail lk">
      <div class="tilt-wrap">${plantCard(k, d, { big: true })}</div>
      <div class="gv-about lk-how"><b class="lk-t">${x.t}</b>${x.art || ''}${x.s ? `<small class="lk-s">${x.s}</small>` : ''}
        ${pg.target ? `<div class="gv-kline"><b>${x.bar}</b><span class="gv-knum">${pg.pct ? `<em>${pg.cur}</em>%` : `<em>${pg.cur}</em> / ${pg.target}`}</span></div><span class="gv-kbar"><i style="width:${Math.round((pg.cur / pg.target) * 100)}%"></i></span>` : ''}</div>
      ${x.go ? `<button class="btn big block sun" data-lkgo="${x.go[1]}">${x.go[0]}</button>` : ''}
    </div>`, { close: true, className: 'card-modal' });
  const b = m.el.querySelector('[data-lkgo]');
  if (b) b.onclick = () => { sfx.tap(); m.close(); goTo(b.dataset.lkgo, pg.kind === 'cat' ? pg.cat : k); };
}

const CAT_OF_PLANT = Object.fromEntries(Object.entries(CATEGORIES).map(([k, c]) => [c.plant, c.name]));

// ———— 12-26 详情页重排（用户定：上面舞台、中间内容、底下固定按钮，不再用红丝带）————
// 五页共用一个骨架 cdPage()：舞台（花园 + 石台 + 植物，换页不动）、内容、按钮条。每页只交出自己的那几块
const im = (src, cls = '', fill = 'contain') => `<img class="${cls}" data-fill="${fill}" src="/sprites/${src}.webp" alt="" draggable="false">`;
const upIc = '<img class="pd-up" src="/sprites/cards/arrow_up.webp" alt="" draggable="false">';
// 舞台背景：按元素一张 cards/stage_<元素>.webp（任务单 30）。图到了把元素写进来，没到的用普通花园
const STAGE_HAVE = new Set([]);
const mainEl = (k) => elementsOf(k).find((e) => e !== 'none') || 'none';
// 穿着主题皮肤：舞台也换成那个主题的风景（scripts/skin-frames.py）；look 是正露着（正在试）的皮肤
function stageBg(k, th = lookOf(k).th) {
  if (S.wardrobe.has(th)) return im(`cards/stage_sample_${th}`, 'pd-bg', 'cover');
  if (th) return im(`cards/stage_${thSrc(th)}`, 'pd-bg', 'cover');
  const e = mainEl(k);
  return STAGE_HAVE.has(e) ? im(`cards/stage_${e}`, 'pd-bg', 'cover') : '<img class="pd-bg tall" src="/sprites/ui/ob_bg_v2.webp" alt="" draggable="false">';
}
const starsHtml = (st) => Array.from({ length: MAX_STAR }, (_, i) => `<img src="/sprites/${i < st ? 'icons/ui_star_gold' : 'cards/card_star_off_v2'}.webp" alt="" draggable="false">`).join('');
// 左上：等级盾牌 + 星星；右上：元素
const lvStars = (k, d) => `<span class="pd-lv">${lvShield(RQ[PLANTS[k].rarity] || 'N', d.plantLevels[k] || 1)}</span><span class="pd-stars">${starsHtml(d.stars[k] || 0)}</span>${d.awakened.has(k) ? im('cards/aw_badge', 'pd-awk') : ''}`;
const elsHtml = (k) => elementsOf(k).filter((e) => e !== 'none').map((e) => elIcon(e, 44)).join('');
// x：cls 舞台的类名、bg、plat 台子、art 植物、aura 身后的光、tl / tr 左上右上、top 叠在舞台上的、body 内容、note 按钮上面一行、gain 按钮左边、btn 按钮（没有按钮可按就整条不出现，别拿它写「已经……了」）
const cdPage = (cur, x) => `<div class="cp-body pd pd-pg-${cur}">
    <section class="pd-stage ${x.cls || ''}">${x.bg}
      <div class="pd-spot">${x.aura || '<i class="pd-aura"></i>'}${im(x.plat || 'ui/ob_stage', 'pd-plat', '')}<div class="pd-pl">${x.art}</div></div>
      <div class="pd-tl">${x.tl || ''}</div><div class="pd-tr">${x.tr || ''}</div><div class="pd-over">${x.top || ''}</div>
    </section>
    <div class="pd-panel"><div class="pd-in">${x.body}</div></div>
    ${x.btn ? `<footer class="pd-act"><div class="pd-act-in">${x.note ? `<div class="pd-note">${x.note}</div>` : ''}<div class="pd-row">${x.gain ? `<span class="pd-gain">${x.gain}</span>` : ''}${x.btn || ''}</div></div></footer>` : ''}
  </div>`;
const head = (t, s = '') => `<div class="pd-h"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>`;
const gain = (label, now, next = '') => `<span><small>${label}</small><b>${now}</b>${next ? `${upIc}<b class="up">${next}</b>` : ''}</span>`;
// 还差东西：能走开的时候带孩子直接过去（to 见 openCard 的 goGet）；从选卡、对战里打开的走不开，就只写差多少
const lackBtn = (free, t, act, to) => (free ? artBtn('green', `${t}，${act}`, `data-get="${to}"`) : artBtn('cream', t, 'disabled'));

// 一条本领：左边大图标，右边名字 + 一句话；绝招、大招垫金底（sp）
const abRow = (ic, name, desc, cls = '') => `<div class="pd-ab ${cls}"><span class="pd-ab-ic">${ic}</span><div><b>${name}</b><small>${desc}</small></div></div>`;

function cardKillLine(k, d) {
  const n = d.cardKills[k] || 0;
  const got = KILL_TITLES.filter(([need]) => n >= need).pop();
  const next = KILL_TITLES.find(([need]) => n < need);
  const pct = next ? Math.round((n / next[0]) * 100) : 100;
  const mvp = d.cardMvp?.[k] || 0; // 每日对战当过几次 MVP（2026-12-11）
  return `<div class="pd-kill"><span class="pd-medal ${got ? '' : 'off'}">${im('ui/medal_gold')}</span>
    <b>${got ? got[1] : '打倒怪物'}</b><span class="pd-knum"><em>${n}</em>${next ? `/${next[0]}` : ' 只'}</span>
    ${next ? `<span class="gv-kbar"><i style="width:${pct}%"></i></span>` : ''}
    ${mvp ? `<span class="pd-mvp">${im('ui/ui_trophy')}MVP ${mvp} 次</span>` : ''}</div>`;
}

// 底下还是用 modal() 搭的：安卓返回键、小程序画布遮挡这些都照常
// 12-13：升级页拆成升级 / 升星 / 觉醒三个页签（以前挤在一页里往下滑）；不能觉醒的卡不出「觉醒」
const CP_TABS = [['info', 'book', '介绍'], ['up', 'up', '升级'], ['star', 'star', '升星'], ['awaken', 'spark', '觉醒'], ['skin', 'palette', '皮肤']];

const CP_OWNED = new Set(['up', 'star', 'awaken']); // 没拥有的卡不能点

function cpInfo(k, d) {
  const has = d.unlockedPlants.has(k);
  const sp = specialOf(k);
  const elIc = (e) => elIcon(e, 40);
  const rows = [
    abRow(roleIcon(k, 40), esc(roleText(k).name), esc(roleText(k).desc)),
    ...elementsOf(k).filter((e) => e !== 'none').map((e) => abRow(elIc(e), `${ELEMENTS[e].name}元素`, elementPower(k) ? esc(ELEMENTS[e].desc) : '普通卡只凑羁绊，稀有以上才有效果')),
    sp ? abRow(im('cards/ic_special'), `绝招 · ${esc(sp.name)}`, esc(sp.desc), 'sp') : '',
    isIcy(k) && !elementsOf(k).includes('ice') ? abRow(elIc('ice'), '冰冻', '打中的怪物变慢 2 秒') : '',
  ];
  const from = FUSIONS.find((f) => f.result === k) ? '融合' : (CAT_OF_PLANT[k] || (PLANTS[k].gp ? '小游戏' : '特殊'));
  return {
    bg: stageBg(k), art: plantSvg(k, 200, !has, has ? S.skinOf(k) : null), tl: has ? lvStars(k, d) : '', tr: elsHtml(k), top: '<div class="pd-say"></div>',
    body: `<div class="pd-abs">${rows.join('')}</div>${has ? cardKillLine(k, d) : ''}<p class="pd-about">${esc(PLANTS[k].desc)}<span>来源：${from}</span></p>`,
  };
}

// 碎片不够、手上有万能碎片（实验室失败得的）：一键补齐
function wildFill(k, need, d) {
  const lack = need - (d.shards[k] || 0);
  const w = d.lab?.wild || 0;
  if (lack <= 0 || !w || !d.unlockedPlants.has(k)) return '';
  const n = Math.min(lack, w);
  return `<button class="btn small wild-fill" data-wild="${n}">${uiIcon('puzzle', 16)} 用 ${n} 个万能碎片补${n < lack ? '一部分' : '齐'}<small>有 ${w}</small></button>`;
}
const costTag = (sun, sh) => `<em class="ab-cost">${sunSvg(20)}${sun}${sh ? `${uiIcon('puzzle', 18)}${sh}` : ''}</em>`;

// 成长路：五块石头横着排，点哪块下面就讲哪块（没点就讲下一块）；石头底下的词取说明里「：」前面那几个字，没有的看 MS_WORD
const MS_WORD = { dmg: '更疼', rate: '更快', range: '更远', multi: '多一枚', splash: '炸更大', bounce: '多弹', fly: '打飞行', knock: '弹更远', targets: '弹更多', auraDmg: '队友强', auraSlow: '走慢', haste: '队友快', xp: '经验', wallHp: '更结实', regen: '派更快', burst: '炸开', freeze: '冻住', execute: '收尾' };
function msWord(k, mod) {
  const t = milestoneText(k, mod).split('、')[0]; const i = t.indexOf('：');
  if (i > 0 && i <= 7) return t.slice(0, i).replace('Boss 克星', '克 Boss');
  return MS_WORD[Object.keys(mod).find((x) => isSpecial({ [x]: 1 })) || Object.keys(mod)[0]] || '变强';
}
function cpUpgrade(k, d, st) {
  const lv = d.plantLevels[k] || 1;
  const max = lv >= MAX_PLANT_LEVEL;
  const r = roleOf(k);
  const ms = milestones(k);
  const nextMs = ms.find((m) => m.lv > lv);
  const show = ms.find((m) => m.lv === st.ms) || nextMs || ms[ms.length - 1];
  const at = ms.indexOf(show);
  const dmg = (l) => Math.round(r.dmg * cardPower(k, l) * 10) / 10;
  const sun = UPGRADE_COST[lv] || 0;
  const sh = SHARD_COST[lv] || 0;
  const have = d.shards[k] || 0;
  const on = ms.filter((m) => lv >= m.lv).length;
  const text = milestoneText(k, show.mod); const word = msWord(k, show.mod);
  return {
    bg: stageBg(k), art: plantArt(k, 200), tl: lvStars(k, d), tr: elsHtml(k),
    top: `<div class="pd-now ${max ? 'max' : ''}">${max ? `<b>${lv}</b><small>满级</small>` : `<b>${lv}</b>${upIc}<b class="up">${lv + 1}</b><small>级</small>`}</div>`,
    body: `${head('成长路', max ? `满级了，伤害 ${dmg(lv)}` : `满级 ${MAX_PLANT_LEVEL}`)}
      <div class="pd-path"><i class="pd-line"><i style="width:${on ? Math.min(100, (on - 1) * 25 + (nextMs ? 12 : 0)) : 0}%"></i></i>${ms.map((m) => {
        const c = lv >= m.lv ? 'on' : nextMs === m ? 'next' : 'off';
        return `<button class="pd-ms ${c} ${m === show ? 'sel' : ''}" data-ms="${m.lv}">${im(`cards/ms_node_${c === 'off' ? 'off' : isSpecial(m.mod) ? 'sp' : 'on'}`)}<b>${m.lv}</b><small>${msWord(k, m.mod)}</small></button>`;
      }).join('')}</div>
      <div class="pd-tip ${max ? 'full' : ''}"><i class="pd-tri" style="left:${at * 20 + 10}%"></i><span><b>${show.lv} 级 · ${word}</b><small>${text}</small></span>${lv >= show.lv ? '<em class="ok">学会了</em>' : `<em>还差 ${show.lv - lv} 级</em>`}</div>
      <div class="pd-mlist ${max ? 'full' : ''}">${ms.map((m) => `<div class="pd-ml ${m === show ? 'sel' : ''} ${lv >= m.lv ? 'on' : ''}"><b>${m.lv} 级</b><span>${milestoneText(k, m.mod)}</span>${lv >= m.lv ? '<em class="ok">学会了</em>' : m === nextMs ? `<em>还差 ${m.lv - lv} 级</em>` : uiIcon('lock', 18)}</div>`).join('')}</div>`,
    note: max ? '' : wildFill(k, sh, d),
    gain: max ? '' : `${gain('伤害', dmg(lv), dmg(lv + 1))}${plantDamage(lv + 1) > plantDamage(lv) ? gain('冒险', plantDamage(lv), plantDamage(lv + 1)) : ''}`,
    btn: max ? ''
      : canUpgrade(k, d) ? artBtn('yellow', `升到 ${lv + 1} 级${costTag(sun, sh)}`, `data-up="${k}"`)
        : d.balance < sun ? lackBtn(st.free, `还差 ${sun - d.balance} 阳光`, '去做任务', 'tasks') : lackBtn(st.free, `碎片 ${have}/${sh}`, '去对战拿', 'battle'),
  };
}

// 升星（碎片 + 阳光，每颗星战力 +8%）和觉醒（传说、限定卡）
const AW_IC = {
  lv: () => artIcon('ui_level_up', 'up', 30), star: () => starImg(30), study: () => artIcon('ui_key_study', 'book', 30),
  seeds: () => seedSvg('sunflower', 30), sun: () => sunSvg(30),
};

const AW_NAME = { lv: '等级', star: '星级', study: '学习', seeds: '种子', sun: '阳光' };
const AW_GO = { lv: ['先去升级', 'tab:up'], star: ['先去升星', 'tab:star'], study: ['先去课堂', 'study'], seeds: ['去拿种子', 'study'], sun: ['去做任务', 'tasks'] };

function canStarUp(k, d) {
  const st = d.stars[k] || 0;
  const c = STAR_COST[st];
  return !!(d.unlockedPlants.has(k) && st < MAX_STAR && c && d.balance >= c.sun && (d.shards[k] || 0) >= c.shards);
}

function cpStar(k, d, s) {
  const st = d.stars[k] || 0;
  const full = st >= MAX_STAR;
  const c = STAR_COST[st];
  const have = d.shards[k] || 0;
  const cls = (i) => (i < st ? 'on' : i === st ? 'next' : 'off');
  const star = (i) => `<img src="/sprites/${i <= st ? 'icons/ui_star_gold' : 'cards/card_star_off_v2'}.webp" alt="" draggable="false">`;
  return {
    bg: stageBg(k), art: plantArt(k, 200), cls: 'arc',
    top: `<div class="pd-arc">${Array.from({ length: MAX_STAR }, (_, i) => `<span class="pd-as a${i + 1} ${cls(i)}">${star(i)}</span>`).join('')}</div>`,
    body: `${head('每颗星，战力多 8%', full ? `满星了，战力 +${st * 8}%` : `现在 ${st} 星`)}
      <div class="pd-stairs">${Array.from({ length: MAX_STAR }, (_, i) => `<div class="pd-step s${i + 1} ${cls(i)}"><b>+${(i + 1) * 8}%</b>${star(i)}<i></i></div>`).join('')}</div>
      ${full ? '' : `<div class="pd-from"><small>碎片去哪拿</small>${s.free ? `<button data-get="battle">${uiIcon('sword', 22)}每日对战</button><button data-get="exp">${artIcon('ui_compass', 'map', 22)}派遣</button>` : '<small>每日对战、派遣、冒险</small>'}</div>`}`,
    note: full ? '' : wildFill(k, c.shards, d),
    gain: full ? '' : gain('战力', `+${st * 8}%`, `+${(st + 1) * 8}%`),
    btn: full ? ''
      : canStarUp(k, d) ? artBtn('yellow', `升到 ${st + 1} 星${costTag(c.sun, c.shards)}`, `data-star="${k}"`)
        : have < c.shards ? lackBtn(s.free, `碎片 ${have}/${c.shards}`, '去对战拿', 'battle') : lackBtn(s.free, `还差 ${c.sun - d.balance} 阳光`, '去做任务', 'tasks'),
  };
}

// 觉醒了又穿着皮肤：两个样子只能露一个，让孩子自己选（皮肤的加成两种都有）
function lookRow(k) {
  if (!S.wornSkin(k)) return '';
  const aw = !S.skinOf(k);
  return `<div class="pd-tog"><button class="${aw ? '' : 'on'}" data-look="skin">露皮肤</button><button class="${aw ? 'on' : ''}" data-look="awake">露觉醒</button></div>`;
}

// 觉醒页按这株的元素配色：身后的火光、台子、爆光用哪一色（和图鉴里觉醒卡身后的光同一套）
const awArtOf = (k) => AW_ART[elementsOf(k).find((e) => e !== 'none')] || 'light';
function cpAwaken(k, d, s) {
  const ult = ULTS[k];
  const els = elementsOf(k).filter((e) => e !== 'none');
  const aw = S.awakenCheck(k, d);
  const skin = S.skinOf(k);
  const now = !aw.done && s.now; // 看现在的样子
  const lack = (aw.items || []).filter((x) => !x.ok);
  const awArt = AWAKEN_IMG.has(k) && !(aw.done && skin) ? `<img class="plant-img" src="${awakenUrl(k)}" alt="" draggable="false">` : plantSvg(k, 200, false, skin);
  const demo = ult && s.free;
  const first = lack[0] && AW_GO[lack[0].key];
  return {
    bg: stageBg(k, now || aw.done ? undefined : ''), cls: now ? '' : 'aw', plat: now ? 'ui/ob_stage' : `cards/aw_pedestal_${awArtOf(k)}_v2`, art: now ? plantArt(k, 200) : awArt,
    aura: now ? '' : im(`cards/aw_aura_${elementsOf(k).find((e) => e !== 'none') || 'light'}`, 'pd-aura', ''),
    tl: aw.done ? lookRow(k) : `<div class="pd-tog"><button class="${now ? 'on' : ''}" data-awv="now">现在</button><button class="${now ? '' : 'on'}" data-awv="after">觉醒以后</button></div>`,
    tr: demo && !aw.done ? `<button class="pd-ult" data-a="ult-demo">${uiIcon('spark', 20)}看大招</button>` : '',
    body: `${ult ? abRow(im('cards/ic_special'), `大招「${esc(ult[0])}」`, esc(ult[1] || ''), 'sp') : ''}
      ${aw.done ? `${demo ? '' : abRow(uiIcon('sword', 40), `战力 ×${AWAKEN.power}`, '觉醒以后，每一下都更疼')}
      ${els.length ? abRow(elIcon(els[0], 40), `${ELEMENTS[els[0]].name}元素更强`, esc(ELEMENTS[els[0]].desc)) : ''}
      ${ult ? abRow(uiIcon('spark', 40), '大招自己放', '对战里右边的头像发光了，点一下') : ''}`
    : `${head('集齐五样就能觉醒', `已有 ${aw.items.length - lack.length} 样`)}
      <div class="pd-need">${aw.items.map((x) => {
      const cnt = x.key === 'lv' || x.key === 'star' || x.key === 'study';
      const to = AW_GO[x.key][1];
      const go = !x.ok && (s.free || to.startsWith('tab:'));
      return `<${go ? `button data-get="${to}"` : 'div'} class="pd-cell ${x.ok ? 'ok' : ''}"><span>${AW_IC[x.key]()}</span><b>${cnt ? `${Math.min(x.now, x.need)}/${x.need}` : x.need}</b><small>${AW_NAME[x.key]}</small><i class="pd-bar"><i style="width:${x.ok ? 100 : Math.round((Math.min(x.now, x.need) / x.need) * 100)}%"></i></i></${go ? 'button' : 'div'}>`;
    }).join('')}</div>`}`,
    gain: gain('战力', `<i class="up">×${AWAKEN.power}</i>`),
    btn: aw.done ? (demo ? artBtn('yellow', '看看它的大招', 'data-a="ult-demo"') : '')
      : aw.can ? artBtn('yellow', `觉醒${costTag(AWAKEN.sun)}`, `data-awaken="${k}"`)
        : first && (s.free || first[1].startsWith('tab:')) ? artBtn('green', `还差 ${lack.length} 样，${first[0]}`, `data-get="${first[1]}"`) : artBtn('cream', `还差 ${lack.length} 样`, 'disabled'),
  };
}

// 主题徽章（新皮肤卡片右下角、本事旁边）
const themeBadge = (t, size) => `<img class="sk-theme" src="/sprites/${S.wardrobe.has(t) ? `battle/fx_${t}_shot` : `skins/badge_${t}`}.webp" width="${size}" height="${size}" alt="" draggable="false">`;
// 皮肤的加成：数值是舞台上脚边的两块小牌，技能写在按钮左边（底条只留一行，不然皮肤卡没地方放）
function skinPerk(sk) {
  const p = S.perkOfSkin(sk); const def = p.skillDef;
  if (p.theme) return { top: '', gain: `<div class="pd-skill">${themeBadge(sk.group ? sk.key : p.theme, 34)}<span><b>${esc(p.themeDef.skill)}</b><small>${esc(p.themeDef.short)}</small></span></div>` }; // 12-26 新皮肤：没有数字，只写主题的本事
  return {
    top: `${p.crit ? `<span class="pd-perk l">暴击 <b>${Math.round(p.crit * 100)}%</b></span>` : ''}${p.raid ? `<span class="pd-perk r">伤害 <b>+${p.raid * 10}%</b></span>` : ''}`,
    gain: def ? `<div class="pd-skill">${gameIcon(`sskill_${p.skill}`, def.icon, 30)}<span><b>${esc(def.name)}</b><small>${esc(def.short || def.desc)}</small></span></div>` : '',
  };
}

// 皮肤页 = 试衣间：舞台换成更衣室，下面分「专属 / 我的 / 商店里」三格；点一件就穿上看（不存档），
// 自己有的 → 「穿上」；没有的 → 「买下」（走 onBuySkin 的确认框）；第一格「原样」= 脱下
const BARE = '-'; // 正在看「原样」
// 家里自己做的皮肤：商店里还没买、这株能穿的（主题皮肤都有主人，在「专属」里）
const shopPicks = (d, k) => S.skinList().filter((sk) => !d.skinsOwned.has(sk.key) && canWear(sk.key, k) && SKIN_OWNER[sk.key] !== k).sort((x, y) => x.price - y.price);

function cpSkin(k, d, s) {
  const cur = S.wornSkin(k);
  const show = s.tryKey === BARE ? null : (s.tryKey ?? cur);
  const sk = show && S.findSkin(show);
  const trying = show !== cur;
  const has = d.unlockedPlants.has(k);
  // 只列这株能穿的；穿在别的植物身上的写一下，穿上时那株自动脱下
  const owned = [...S.allSkins(), ...S.wardrobe.values()].filter((x) => d.skinsOwned.has(x.key) && canWear(x.key, k)).concat(S.madeSkins(k)); // 最后是「我的创作」里做的
  const excl = [...S.skinList(), ...S.wardrobe.values()].filter((x) => SKIN_OWNER[x.key] === k && !d.skinsOwned.has(x.key)).sort((x, y) => !!y.theme - !!x.theme || x.price - y.price);
  const groups = [['excl', '专属', excl], ['mine', '我的', owned], ['shop', '商店里', shopPicks(d, k)]].filter(([key, , l]) => l.length || key === 'mine');
  const at = (key) => groups.find(([, , l]) => l.some((x) => x.key === key))?.[0];
  const sec = groups.find(([key]) => key === s.sec)?.[0] || at(show) || groups.find(([, , l]) => l.length)?.[0] || 'mine';
  const lead = (x) => (x.key === s.first ? 2 : x.key === cur ? 1 : 0); // 正穿着的、点进来要看的排最前，不用滑着找
  const list = [...groups.find(([key]) => key === sec)[2]].sort((a, b) => lead(b) - lead(a));
  const lone = groups.length < 2 && !owned.length; // 一件能穿的都没有
  const other = (x) => { const w = cur === x.key ? null : S.skinWearer(x.key); return w ? `<em class="sk-on other">${esc(PLANTS[w].name)}穿着</em>` : ''; };
  const on = '<em class="sk-on">穿着</em>';
  const tile = (key, rar, name, mark, th) => `<button class="sk-tile ck rq-${RQ[rar] || 'N'} ${(show || BARE) === key ? 'sel' : ''}" data-try="${key}">
      ${cardFace(RQ[rar] || 'N', plantSvg(k, 70, false, key === BARE ? null : key), name, mark, null, false, th)}</button>`;
  const perk = sk ? skinPerk(sk) : { gain: '', top: '' };
  let btn = '';
  const mine = show && (d.skinsOwned.has(show) || isMade(show));
  if (!trying) btn = cur ? artBtn('cream', '脱下，换回原样', 'data-a="skin-off"') : lone && s.free ? artBtn('cream', '看看别的植物穿什么', 'data-a="shop"') : '';
  else if (!show) btn = artBtn('green', '换回原样', 'data-a="skin-off"');
  else if (!canWear(show, k)) btn = artBtn('cream', `穿不了，${esc(wearLabel(show))}`, 'disabled');
  else if (mine) {
    btn = artBtn('green', S.skinWearer(show) ? '换给它穿' : '穿上', `data-wear="${show}"`); // 正穿在谁身上，卡片角上写着
  } else btn = !has || S.skinOwnerLocked(show, d) ? artBtn('cream', `先解锁${esc(PLANTS[k].name)}`, 'disabled')
    : sk.gift ? (S.skinGames(k, d) >= 30 ? artBtn('green', '领取新衣', `data-buyskin="${show}"`) : artBtn('cream', `已出战 ${S.skinGames(k, d)}/30 局`, 'disabled'))
      : S.oldSkins(d).length ? artBtn('green', '用旧的换', `data-buyskin="${show}"`)
      : sk.price > d.balance ? lackBtn(s.free, `还差 ${sk.price - d.balance}`, '做任务', 'tasks')
        : artBtn('yellow', `买下${costTag(sk.price)}`, `data-buyskin="${show}"`);
  return {
    cls: sk?.theme ? 'th' : 'room', bg: sk?.theme ? stageBg(k, sk.group ? sk.key : sk.theme) : im('skins/re_wardrobe_bg', 'pd-bg', 'cover'), art: `<div class="sk-hero-art">${plantSvg(k, 200, false, show)}</div>`,
    tl: !trying && d.awakened.has(k) ? lookRow(k) : '',
    top: `<div class="pd-try">${trying ? '试穿中' : cur ? '现在穿着' : '现在是原样'}${sk ? `<b>${esc(sk.name)}</b>${sk.theme || sk.made ? '' : rarityTag(sk.rarity)}` : ''}</div><div class="pd-say"></div>${perk.top}`,
    body: `${groups.length > 1 ? `<div class="pd-chips">${groups.map(([key, t, l]) => `<button class="${key === sec ? 'on' : ''}" data-sksec="${key}">${t}${key === 'mine' && l.length ? ` ${l.length}` : ''}</button>`).join('')}</div>` : ''}
      ${lone ? '<div class="pd-one">' : ''}<div class="sk-tiles">${tile(BARE, PLANTS[k].rarity, '原样', cur ? '' : on)}${list.map((x) => tile(x.key, x.rarity, x.name, (cur === x.key ? on : d.skinsOwned.has(x.key) || x.made ? other(x) : '') + (x.theme ? `<span class="sk-bdg">${themeBadge(x.group ? x.key : x.theme, 30)}</span>` : ''), x.group ? x.key : x.theme)).join('')}</div>
      ${sec === 'mine' && !owned.length ? `<p class="pd-about">${groups.length > 1 ? '还没有皮肤，去旁边看看' : '它现在还没有能穿的皮肤'}</p>` : ''}${lone ? '</div>' : ''}`,
    gain: perk.gain, btn,
  };
}
export function openCard(k, { tab = 'info', onClose, tryOn = null } = {}) {
  let cur = tab;
  // 这一页自己记着的（不存档）：tryKey 正在试穿的皮肤、sec 皮肤分类、ms 点开的成长石头、now 觉醒页看现在的样子
  const st = { tryKey: tryOn && tryOn !== S.wornSkin(k) ? tryOn : null, sec: '', ms: 0, now: false, free: false, first: tryOn };
  const p = PLANTS[k];
  st.free = !document.querySelector('.modal-bg') && !document.querySelector('.battle-arena'); // 从别的弹框、对战里打开的走不开：不给试放大招（小程序里画布会被弹框盖住），也不带去别的页
  const draw = () => {
    const d = S.derive();
    const has = d.unlockedPlants.has(k);
    const aw = S.awakenCheck(k, d);
    const tabs = CP_TABS.filter(([key]) => key !== 'awaken' || !aw.no);
    if ((!has && CP_OWNED.has(cur)) || !tabs.some(([key]) => key === cur)) cur = 'info';
    const page = (cur === 'up' ? cpUpgrade : cur === 'star' ? cpStar : cur === 'awaken' ? cpAwaken : cur === 'skin' ? cpSkin : cpInfo)(k, d, st);
    const dot = { up: canUpgrade(k, d), star: canStarUp(k, d), awaken: has && aw.can && !aw.done };
    return `
      <header class="cp-top">${TOP_BG}
        <button class="cp-back ic" data-a="back" aria-label="返回">${uiIcon('back', 40)}</button>
        <b class="cp-name">${has && lookOf(k).th ? `${esc(lookOf(k).name)}<small>${esc(p.name)}</small>` : esc(p.name)}</b>
        <span class="cp-rar">${rarityTag(p.rarity)}</span>
      </header>
      ${cdPage(cur, page)}
      <nav class="cp-tabs">${TAB_RIM}${tabs.map(([key, ic, label]) => `<button data-cptab="${key}" class="${cur === key ? 'active' : ''}" ${CP_OWNED.has(key) && !has ? 'disabled' : ''}><img class="tb-on" src="/sprites/ui/bar_tab_on.webp" alt="" data-fill draggable="false">
        <span>${uiIcon(ic, 28)}</span>${label}${dot[key] ? '<i class="cp-dot"></i>' : ''}</button>`).join('')}</nav>`;
  };
  const m = modal(draw(), { className: 'cp-page', dismissible: false, onClose });
  m.el.parentElement.classList.add('cp-bg');
  // 12-13 台词：打开有的卡说一句，点植物换一句（learn/lines.js，气泡在植物头上）
  let talkTxt = '';
  const putTalk = () => {
    const w = (cur === 'info' || cur === 'skin') && talkTxt && m.el.querySelector('.pd-say'); if (!w) return;
    let el = w.querySelector('.talk-bub');
    if (!el) { el = document.createElement('span'); el.className = 'talk-bub inline'; w.appendChild(el); }
    el.textContent = talkTxt;
  };
  // 皮肤页说正在看的那件的话：没买的点上去也能先听听
  const sayCard = (kind = 'tap') => {
    if (!S.derive().unlockedPlants.has(k)) return;
    const as = cur === 'skin' && st.tryKey ? (st.tryKey === BARE ? null : st.tryKey) : undefined;
    Promise.resolve(LINES).then((L) => { const t = L.talk(L.plantLine(k, kind, as), true); if (t) { talkTxt = t; m.el.querySelector('.pd-say .talk-bub')?.remove(); putTalk(); } }).catch(() => {});
  };
  const redraw = () => { m.el.innerHTML = draw(); putTalk(); };
  const hop = (sel) => { const el = m.el.querySelector(sel); if (el) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); } };
  const toTab = (t) => { cur = t; talkTxt = ''; st.tryKey = null; st.ms = 0; st.sec = ''; st.now = false; sfx.tap(); redraw(); m.el.querySelector('.pd-panel')?.scrollTo?.(0, 0); };
  // 差什么就去拿：tab:up 是这张卡的别的页，其余关掉详情页过去
  const goGet = (to) => {
    if (to.startsWith('tab:')) { toTab(to.slice(4)); return; }
    sfx.tap(); m.close();
    if (to === 'battle') openBattle(); else if (to === 'exp') openExpeditions(); else go(to);
  };
  sayCard();
  m.el.addEventListener('click', (e) => {
    if (e.target.closest('.pd-pl') || e.target.closest('.pd-say .talk-bub')) { // 点植物、点气泡：跳一下，换一句说
      hop('.pd-pl'); if (cur === 'info' || cur === 'skin') sayCard(); return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.a === 'back') { m.close(); return; }
    if (b.dataset.cptab) { if (b.dataset.cptab !== cur) toTab(b.dataset.cptab); return; }
    if (b.dataset.get) { goGet(b.dataset.get); return; }
    if (b.dataset.ms) { st.ms = Number(b.dataset.ms); sfx.tap(); redraw(); return; }
    if (b.dataset.awv) { st.now = b.dataset.awv === 'now'; sfx.tap(); redraw(); return; }
    if (b.dataset.sksec) { st.sec = b.dataset.sksec; sfx.tap(); redraw(); const row = m.el.querySelector('.sk-tiles'); if (row) row.scrollLeft = 0; return; }
    if (b.dataset.look) { S.setAwLook(k, b.dataset.look); sfx.tap(); redraw(); return; }
    if (b.dataset.a === 'ult-demo') {
      sfx.tap(); m.close();
      runBattle({ deck: [k], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: k, onEnd: () => openCard(k, { tab: 'awaken' }) });
      return;
    }
    if (b.dataset.a === 'shop') { m.close(); go('shop', 'skin'); return; }
    if (b.dataset.wild) {
      try { S.useWildShards(k, Number(b.dataset.wild)); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      sfx.coin?.(); toast(`${esc(p.name)}的碎片 +${b.dataset.wild}`); redraw(); return;
    }
    if (b.dataset.star) {
      try { S.starUp(k); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      sfx.levelup(); toast(`${starImg(18)} ${esc(p.name)}升到 ${S.derive().stars[k]} 星！`, 'badge'); redraw(); hop('.pd-pl'); hop(`.a${S.derive().stars[k]}`); return;
    }
    if (b.dataset.awaken) {
      spendBox({ name: `觉醒${p.name}`, art: AWAKEN_IMG.has(k) ? `<img src="${awakenUrl(k)}" alt="" draggable="false">` : plantArt(k, 120), price: AWAKEN.sun, note: `还要每种种子 ${AWAKEN.seeds} 颗`, tags: `<span>${uiIcon('sword', 16)} 战力 ×${AWAKEN.power}</span><span>${uiIcon('spark', 16)} 元素更强</span>`, ok: '觉醒！' }).then((yes) => {
        if (!yes) return;
        try { S.awakenCard(k); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
        sfx.fusion(); flash('#fff3c4'); confetti(90); toast(`✨ ${esc(p.name)}觉醒了！`, 'badge'); redraw();
        const fx = document.createElement('div'); fx.className = 'aw-burst-fx'; fx.innerHTML = `<img data-fill="contain" src="/sprites/cards/aw_burst_${awArtOf(k)}_v2.webp" alt="" draggable="false">`;
        m.el.appendChild(fx); setTimeout(() => fx.remove(), 1300);
      });
      return;
    }
    if (b.dataset.up) {
      if (doUpgrade(b.dataset.up)) {
        st.ms = 0; redraw(); hop('.pd-lv'); hop('.pd-now'); hop('.pd-pl'); // 升级成功：等级和植物跳一下
      }
      return;
    }
    // 试衣间：点皮肤只试穿；「穿上」才存档；「买下」走商店的确认框，买到了直接穿上
    const pop = () => {
      const art = m.el.querySelector('.sk-hero-art');
      if (art) { art.classList.remove('pop'); void art.offsetWidth; art.classList.add('pop'); }
    };
    // 穿上主题皮肤：原来那张卡翻过来，变成新的一张，说一句新台词，自己收走
    const turnCard = () => {
      const s0 = document.createElement('div'); s0.className = 'sk-turn'; s0.innerHTML = plantCard(k, S.derive(), { big: true }); m.el.querySelector('.pd-stage')?.appendChild(s0);
      sayCard('in'); setTimeout(() => s0.remove(), 2300);
    };
    const wear = (key) => { try { S.equipSkin(k, key); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; } st.tryKey = null; talkTxt = ''; redraw(); pop(); if (key && lookOf(k).th) turnCard(); };
    if (b.dataset.a === 'skin-off') { sfx.tap(); wear(null); return; }
    if (b.dataset.try) {
      const key = b.dataset.try;
      st.tryKey = key === (S.wornSkin(k) || BARE) ? null : key;
      talkTxt = ''; sfx.tap(); redraw(); pop();
      if (S.findSkin(key)?.theme) sayCard('in');
      return;
    }
    if (b.dataset.wear) { sfx.win(); wear(b.dataset.wear); return; }
    if (b.dataset.buyskin) {
      const key = b.dataset.buyskin;
      onBuySkin(key, k).then((ok) => { if (ok) wear(key); });
    }
  });
}
