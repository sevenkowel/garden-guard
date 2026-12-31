// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, location, performance } from '../../dom/globals.js';
// 花园棋局（自走棋，2.0 H 组）的界面
// 主页（冒险 → 棋局）：段位、这周成绩和周奖励、开始一局、兄弟排行、最近几局
// 一局：布阵、商店是普通页面元素；打起来是一张画布（chess-view.js，12-23 重做）。规则和战斗在 chesscore.js
import { ownArt } from '../../web/redraw.js';
import { runQuiz, learnQuiz } from '../../web/study.js';
import * as S from '../../web/store.js';
import { PLANTS } from '../../web/data.js';
import { toast, esc, modal, openPage } from '../../web/app.js';
import { isMini } from '../../web/platform.js';
import { uiIcon, sunSvg, PLANT_ART, artIcon, bondIcon, starRow, plantSvg } from '../../web/art.js';
import { resultPanel, qCard, woodFrame, ribbonTitle, artBtn, patchHtml } from '../../web/kit.js';
import { enter } from '../../web/playtime.js';
import { sfx, startBgm, stopMusic } from '../../web/sound.js';
import { plantArt } from '../../web/battle.js';
import { elementsOf, elementPower, ELEMENTS, BONDS, deckInfo } from '../../web/traits.js';
import { foeBadges, foeKeys, freshFoes, sawFoes } from './foetip.js';
import { boardPic, openWarView } from './chess-view.js';
import { plantLine, mobLine, mobSkillLine, MOB_LINES, talk } from './lines.js';
import { mobKeyOf } from '../../web/foes.js';
import { foeBadge } from './foetext.js';
import { CH, TIER_OF, COST, ODDS, lvCost, sellValue, KIND_TEXT, KIND_SHORT, CROLE, CBONDS, WEEK_TIERS, RANKS, AUGS, SKILL, Game, unitStats, bondState, bondLevels, draftPool, aiTurn } from './chesscore.js';

const owned = (d, k) => d.unlockedPlants.has(k) && (d.activated.has(k) || k === 'pea');
const bodyOf = (k) => (CROLE[PLANT_ART[k]?.body] ? PLANT_ART[k].body : 'pea');
const TIER_NAME = ['', '1 档', '2 档', '3 档'];
const starTxt = (n) => starRow(n, n, 16);
// 星级小图标：ui_star_gold 图，1 星调成铜色、2 星银色、3 星金色带光（styles.css 的 .chs-stars.n1/n2/n3）
const starIcons = (n, s = 13) => { n = Math.max(1, Math.min(3, n || 1)); return `<span class="chs-stars n${n}">${artIcon('ui_star_gold', 'star', s).repeat(n)}</span>`; };
// 棋子脚下的底座（2026-12-01 出图）：我方绿叶土垫、对面裂石板
// 2、3 星的植物（第 31 轮出图）：银蓝 / 金色底座
const padImg = (side, u = null) => (u && !u.zombie && (u.star || 1) >= 2
  ? `<img class="chs-pad star" src="/sprites/chess/star_pad_${u.star >= 3 ? 3 : 2}_v2.webp" alt="" draggable="false">`
  : `<img class="chs-pad" src="/sprites/chess/pad_${side ? 'foe' : 'me'}.webp" alt="" draggable="false">`);
// 棋子底下的星级：1 星铜星图标，2、3 星换成带星星的缎带（第 31 轮出图）
const starMark = (u) => ((u.star || 1) >= 2 && !u.zombie ? `<img class="chs-stag" src="/sprites/chess/star_tag_${u.star >= 3 ? 3 : 2}_v2.webp" alt="" draggable="false">` : starIcons(u.star || 1));

// 一张卡在棋盘上的数据；lvPct 给了就用它（兄弟留下的阵容），不然按自己的卡片等级（每级 +2%，最多 +30%）
function specOf(d, k, lvPct = null) {
  const lv = d?.plantLevels?.[k] || 1;
  return { key: k, tier: TIER_OF[PLANTS[k]?.rarity] || 1, body: bodyOf(k), els: elementsOf(k).filter((e) => e !== 'none'),
    ep: elementPower(k) + (d?.awakened?.has(k) ? 0.4 : 0), lvB: lvPct != null ? lvPct / 100 : Math.min(0.3, (lv - 1) * 0.02) };
}
// 棋盘上这些卡的羁绊（名字、图标、凑法和每日对战同一套；张数分两档是棋盘自己的，见 chesscore.js 的 CBONDS）
// emb：徽章强化（这个羁绊多算几张）。返回 lv（开了的：羁绊 → 第几档）、fam（融合一家凑齐的那几张）、state（每个羁绊的进度）
const BOND_META = Object.fromEntries(BONDS.map((b) => [b.key, b]));
function bondsOf(keys, emb = {}) {
  const info = deckInfo(keys);
  const state = bondState(info, emb).map((x) => ({ ...BOND_META[x.key], ...x }));
  const lv = bondLevels(state);
  const fam = new Set(lv.has('family') ? info.families.flatMap((f) => [f.result, ...f.need]) : []);
  return { lv, fam, state };
}
// 一张卡能算进哪些羁绊（缓存起来：商店提示、高亮每次都要用）
const bkCache = {};
const bondKeysOf = (k) => (bkCache[k] ||= (() => { const info = deckInfo([k]); return Object.keys(CBONDS).filter((b) => CBONDS[b].n(info) > 0); })());
const poolOf = (d) => Object.keys(PLANTS).filter((k) => owned(d, k));

// ---------- 主页（棋局大厅）----------
// 2026-12-03 改版：一屏放下不用滚。上半是「花园棋馆」场景（段位徽章 + 进度 + 开始一局），下面一条本周宝箱、一行两格（兄弟排行 / 最近战绩）。
// 「怎么玩」收进右上角「?」（第一次进自动弹一次）；排行、战绩点开是二级页。
// 图（2026-12-03 round8）：/sprites/chess/hall_bg.webp 场景、rank_1～7.webp 段位徽章、chest_wk_1～4.webp 周宝箱、referee.webp 小裁判。
// HALL_ART = false 时退回占位（渐变 + 彩色圆环），出新图时可以先关掉看布局
const HALL_ART = true;
const RANK_COLOR = ['#c8a271', '#b07a45', '#cd8b4a', '#b8c2cc', '#ffc93c', '#5fbf8f', '#b48cff'];
const rankBadge = (i, size, cls = '') => (HALL_ART
  ? `<img class="ch-badge ${cls}" src="/sprites/chess/rank_${i + 1}.webp" alt="" draggable="false" style="width:${size}px;height:${size}px">`
  : `<span class="ch-badge ph ${cls}" style="--rc:${RANK_COLOR[i]};width:${size}px;height:${size}px">${uiIcon(i >= RANKS.length - 1 ? 'trophy' : 'plants', Math.round(size * 0.52))}</span>`);
const chessStats = (d) => {
  const c = d.chess; const r = c.rank;
  return { c, r, pct: r.next ? Math.round(((c.rankPts - r.from) / (r.next - r.from)) * 100) : 100 };
};
export function chessHubHtml(d) {
  const { c, r, pct } = chessStats(d);
  const hero = `<div class="ch-hero ${HALL_ART ? 'art' : ''}">
    ${HALL_ART ? '<img class="ch-hero-bg" data-fill="cover" src="/sprites/chess/hall_bg.webp" alt="" draggable="false">' : ''}
    <span class="ch-pts"><b>${c.rankPts}</b><small>段位分</small></span>
    <div class="ch-hero-mid">
      ${rankBadge(r.i, 128, 'big')}
      <b class="ch-rname">${esc(r.name)}</b>
      <div class="ch-rprog">${r.next ? `<i class="ch-rbar"><em style="width:${pct}%"></em></i><small>再 <b>${r.next - c.rankPts}</b> 分</small>${rankBadge(r.i + 1, 30, 'next')}` : '<small>已经是最高段位啦</small>'}</div>
    </div>
    <button class="btn sun big block ch-go ${d.keysLeft > 0 ? '' : 'off'}" data-chs="start">${uiIcon('sword', 22)}开始一局<small>${d.keysLeft > 0 ? `${artIcon('ui_key_study', 'lock', 16)}×1 · 还剩 ${d.keysLeft} 把` : '做学习任务拿钥匙'}</small></button>
  </div>`;
  // 本周宝箱：到了就开着（奖励自动发了）、下一个发光、后面的灰着
  const nextW = WEEK_TIERS.find(([w]) => c.weekBest < w);
  const week = `<div class="ch-week2 v2">
    <div class="ch-w2-hd"><b>本周宝箱</b><small>这周最好 <b>${c.weekBest}</b> 胜 · 每赢 1 回合 +2 阳光</small></div>
    <div class="ch-chests">${WEEK_TIERS.map(([w, n], i) => {
      const got = c.weekBest >= w; const nx = nextW && nextW[0] === w;
      return `<span class="ch-chest ${got ? 'got' : nx ? 'next' : ''} c${i + 1}"><img src="/sprites/chess/chest_wk_${i + 1}.webp" alt="" draggable="false">${got ? '<i class="ch-ck">✓</i>' : ''}<b>${w} 胜</b><small>${sunSvg(11)}${n}</small></span>`;
    }).join('<i class="ch-chain"></i>')}</div></div>`;
  // 一行两格：兄弟排行 / 最近战绩
  const kids = S.rankKids();
  const list = kids.map((k) => ({ k, w: S.derive(k.id).chess.weekBest })).sort((a, b) => b.w - a.w);
  const last = c.recent[0];
  const tiles = `<div class="ch-tiles">
    <button class="ch-tile v2" data-chs="board"><span class="ch-tl-hd">${uiIcon('trophy', 18)}<b>兄弟排行</b><em>›</em></span>
      <span class="ch-tl-av">${list.slice(0, 3).map((x, i) => `<span class="${x.k.id === S.currentKid() ? 'me' : ''}">${plantSvg(x.k.avatar || 'pea', 30, false, S.skinOf(x.k.avatar || 'pea', x.k.id))}<i>${i + 1}</i><small>${x.w} 胜</small></span>`).join('')}</span></button>
    <button class="ch-tile v2" data-chs="recent"><span class="ch-tl-hd">${uiIcon('chart', 18)}<b>最近战绩</b><em>›</em></span>
      ${last ? `<span class="ch-pips">${Array.from({ length: CH.rounds }, (_, i) => `<i class="${i < last.wins ? 'on' : ''}"></i>`).join('')}</span><small class="ch-tl-sub">上一局赢 ${last.wins} 回合 · 共 ${c.games} 局</small>` : '<small class="ch-tl-sub">还没下过</small>'}</button>
  </div>`;
  return `<div class="chs-hub ch3">${hero}${week}${tiles}</div>`;
}
// 二级页：这周兄弟排行
function openBoard() {
  openPage('兄弟排行', () => {
    const list = S.rankKids().map((k) => ({ k, w: S.derive(k.id).chess.weekBest, g: S.derive(k.id).chess })).sort((a, b) => b.w - a.w);
    const top = Math.max(1, ...list.map((x) => x.w));
    return `<div class="ch2"><div class="ch-card"><div class="ch-hd"><b>这周最好成绩</b></div>
      <div class="ch-lb">${list.map((x, i) => `<div class="ch-lbr ${x.k.id === S.currentKid() ? 'me' : ''}">
        <i class="ch-medal m${i + 1}">${i + 1}</i>
        <span class="ch-av">${plantSvg(x.k.avatar || 'pea', 34, false, S.skinOf(x.k.avatar || 'pea', x.k.id))}</span>
        <span class="ch-lbm"><b>${esc(x.k.nickname)}${x.k.id === S.currentKid() ? '<em>我</em>' : ''}</b><i class="ch-lbbar"><em style="width:${Math.round((x.w / top) * 100)}%"></em></i><small>${esc(x.g.rank.name)} · 段位分 ${x.g.rankPts}</small></span>
        <span class="ch-lbw"><b>${x.w}</b><small>胜</small></span></div>`).join('')}</div></div></div>`;
  });
}
// 二级页：最近几局
function openRecent() {
  openPage('最近战绩', () => {
    const c = S.derive().chess;
    if (!c.recent.length) return '<div class="zr-empty">还没下过棋局</div>';
    return `<div class="ch2"><div class="ch-card"><div class="ch-hd"><b>最近 ${c.recent.length} 局</b><span>一共 ${c.games} 局 · 最好 ${c.best} 胜</span></div>
      <div class="ch-games">${c.recent.map((e) => `<div class="ch-gm ${e.quit ? 'quit' : ''}">
        <span class="ch-gd"><b>${Number(e.day.slice(8, 10))}</b><small>${Number(e.day.slice(5, 7))}月</small></span>
        <span class="ch-gmid"><span class="ch-pips">${Array.from({ length: CH.rounds }, (_, i) => `<i class="${i < e.wins ? 'on' : ''}"></i>`).join('')}</span>${e.quit ? '<small>中途离开</small>' : ''}</span>
        <span class="ch-gsun ${e.sun ? '' : 'zero'}">${sunSvg(16)}+${e.sun}</span></div>`).join('')}</div></div></div>`;
  });
}
export function onChessClick(b, rerender) {
  const a = b.dataset.chs;
  if (a === 'board') { sfx.tap(); openBoard(); return true; }
  if (a === 'recent') { sfx.tap(); openRecent(); return true; }
  if (a !== 'start') return false;
  const d = S.derive();
  if (d.keysLeft <= 0) { toast('今天的学习钥匙用完了，做学习任务能拿钥匙'); return true; }
  sfx.tap();
  openChess(rerender);
  return true;
}

// 强化卡：类别、图标（icons/ 里现成的彩色图）、卡框
const AUG_KIND = { gold: 'eco', income: 'eco', refresh: 'eco', lvup: 'eco', hp: 'war', haste: 'war', front: 'war', back: 'war', mana: 'war', heal: 'gift', card2: 'gift', card3: 'gift', emb: 'gift' };
const AUG_KIND_NAME = { eco: '金币', war: '战斗', gift: '补给' };
const AUG_ICON = { gold: 'ui_coin_game', income: 'piggy_full', refresh: 'ui_refresh', lvup: 'pop_levelup', heal: 'task_water_plants', card2: 'pop_gift', card3: 'chest_gold_closed', hp: 'perk_lifesteal', haste: 'perk_cdr', front: 'perk_thorns', back: 'skill_pea', mana: 'perk_shield' };
const AUG_FRAME = { eco: '/sprites/chess/aug_card_eco.webp', war: '/sprites/chess/aug_card_war.webp', gift: '/sprites/chess/aug_card_gift.webp' };

// 兄弟这一回合留下的阵容（随机挑一个有的兄弟）
function ghostFor(round) {
  const me = S.currentKid();
  const opts = S.kids().filter((k) => k.id !== me).map((k) => ({ k, d: S.derive(k.id) })).filter((x) => x.d.chess.ghost[round - 1]);
  if (!opts.length) return null;
  const { k, d } = opts[Math.floor(Math.random() * opts.length)];
  const g = d.chess.ghost[round - 1];
  const keys = [...new Set(g.u.map((u) => u[0]))];
  const bd = bondsOf(keys, g.e || {}); const fam = bd.fam;
  // 以前的棋盘行数不一样（每边 2 行没有 r，每边 3 行 r = 6）：按「前排对前排」往后挪
  const dy = CH.half - (g.r ? g.r / 2 : 2);
  return { name: `${k.nickname}第 ${round} 回合的阵容`, units: g.u.filter((u) => PLANTS[u[0]]).map(([key, star, x, y, lv]) => ({ ...specOf(d, key, lv), star, x, y: Math.min(CH.rows - 1, y + dy), fam: fam.has(key) })), bonds: bd.lv, aug: g.a || [] };
}

// ---------- 一局 ----------
// 开一局：中间出错（准备卡池、对手的时候）不留一整片空白，把错误写出来，能点「离开」
export function openChess(after) { // 导出给自测用
  if (!enter('chess')) { after?.(); return; }
  try { openChessBody(after); } catch (e) {
    try { console.error('[棋局] 开局出错', e); } catch (e2) { /* */ }
    let root = document.querySelector('.chs');
    if (!root) { root = document.createElement('div'); root.className = 'chs'; document.body.append(root); }
    root.innerHTML = `<div class="chs-err"><b>棋局出了点问题</b><small>${esc(String(e && e.message || e))}</small><small>${esc(String(e && e.stack || '').split('\n').slice(0, 4).join(' | '))}</small><button class="btn" data-errclose="1">离开</button></div>`;
    root.addEventListener('click', (ev) => { if (ev.target.closest('[data-errclose]')) { root.remove(); document.body.style.overflow = ''; after?.(); } });
  }
}
function openChessBody(after) {
  const d0 = S.derive();
  // 每局一个小卡池（约 19 张，3 个主打羁绊保证凑得到第 2 档）
  const draft = draftPool(poolOf(d0), (k) => specOf(d0, k), bondKeysOf);
  const game = new Game({ pool: draft.pool, featured: draft.featured, specOf: (k) => specOf(d0, k), bondsOf, ghostOf: ghostFor });
  const root = document.createElement('div');
  root.className = 'chs';
  document.body.append(root);
  document.body.style.overflow = 'hidden';
  let sel = null; // 选中的棋子 uid
  let phase = 'prep'; // prep 备战 / fight 打 / result 回合结算 / over 一局结束
  let foe = game.opponent();
  const mobKills = {}; // 12-13：这一局每种怪打倒了几只（图鉴）
  let board = null; let speed = 1; let lastRes = null; let finish = null; let ask = null;
  const shopOpen = false; // 2026-12-03：商店不再是弹框（常驻在备战区下面），这个开关一直是关的
  // 12-13 台词（learn/lines.js）：买到一张卡说出场（一局每张卡一次），打仗时第一次放大招喊招式
  const saidK = new Set();
  const sayOn = (el, line) => {
    const text = talk(line); if (!el || !text) return;
    el.querySelector('.talk-bub')?.remove();
    const b = document.createElement('span'); b.className = 'talk-bub'; b.textContent = text;
    el.appendChild(b); setTimeout(() => b.remove(), 2400);
  };
  // 12-14 新怪物：每场开打时随机一只说出场（一局里每种怪一次）；放技能说技能台词（同一种怪 8 秒一次，两只怪的气泡隔 2.5 秒）
  let mobBubAt = 0; const mobSkAt = {};
  const mobSayU = (u, line) => { const x = u && war && line && performance.now() - mobBubAt >= 2500 && talk(line); if (!x) return false; mobBubAt = performance.now(); war.say(u.id, x); return true; };
  const mobSk = (u, k) => {
    if (!u?.zombie || u.boss || u.mini) return; const key = mobKeyOf(u.img);
    if (performance.now() < (mobSkAt[key] ?? -1e9) + 8000) return;
    if (mobSayU(u, mobSkillLine(key, k))) mobSkAt[key] = performance.now();
  };
  const mobIn = () => {
    const us = board.units.filter((u) => u.zombie && !u.boss && !u.mini && !u.dead && MOB_LINES[mobKeyOf(u.img)] && !saidK.has(`m:${mobKeyOf(u.img)}`));
    const u = us[Math.floor(Math.random() * us.length)]; if (!u) return;
    const key = mobKeyOf(u.img); if (mobSayU(u, mobLine(key, 'in'))) saidK.add(`m:${key}`);
  };
  let fresh = null; let merged = null; // 刚买下 / 刚合成的棋子 uid：画的时候加个弹出来 / 光柱的动画
  const newbie = (d0.stats?.chessGames || 0) < 3; // 前 3 局常驻操作说明，之后收进「怎么玩」
  let war = null; // 战斗画面（chess-view.js）

  // 怪物词缀（2026-12-06）：精英金光、壮硕大一圈、分裂 / 召唤出来的小一圈（类名写全，小程序转样式才认得出来）
  const foeCls = (u) => (u.zombie ? `${u.elite ? 'elite' : ''} ${u.aff?.includes('big') ? 'big' : ''} ${u.mini ? 'mini' : ''}` : '');
  // 升星外形（2026-12-07，类名 st1 / st2 / st3）：2 星大一圈、银蓝底座和缎带；3 星再大一圈、金底座、身后一道金光、金缎带（第 31 轮出图）
  const starCls = (u) => ` st${u.star || 1}`;
  const starFx = (u) => (!u.zombie && (u.star || 1) >= 3 ? '<img class="chs-aura" src="/sprites/chess/star_glow_3b_v2.webp" alt="" draggable="false">' : '');
  const unitHtml = (u, side, extra = '') => {
    const art = u.zombie ? `<img class="chs-zimg" src="${ownArt(u.img)}" alt="">` : plantArt(u.key, 50);
    const fx2 = u.uid && u.uid === merged ? ' merged' : u.uid && u.uid === fresh ? ' fresh' : '';
    return `<div class="chs-u s${side} t${u.tier || 1}${starCls(u)} ${u.boss ? 'boss' : ''} ${foeCls(u)} ${extra}${fx2}">${padImg(side, u)}${starFx(u)}${fx2 === ' merged' ? '<i class="chs-pillar"></i>' : ''}${art}<i class="chs-st">${starMark(u)}</i>${u.zombie ? foeBadges(foeKeys(u), 'chess') : ''}</div>`;
  };
  const myBonds = () => bondsOf([...new Set(game.onBoard.map((u) => u.key))], game.emb);
  const bName = (k) => BOND_META[k]?.name || '';
  const bIc = (k, size) => bondIcon(BOND_META[k], size);
  // 羁绊进度的小格：每一档一格分隔（比如 2/4：两格一组）
  const tierPips = (x) => { const max = x.t[x.t.length - 1]; return `<span class="chs-tp">${Array.from({ length: max }, (_, i) => `<i class="${i < x.n ? 'on' : ''} ${x.t.includes(i + 1) ? 'cut' : ''}"></i>`).join('')}</span>`; };
  const bondDesc = (x) => (x.lv ? x.d[x.lv - 1] : x.d[0]);

  // 顶栏两行：第 1 行「离开」+ 第几回合（9 个小点，赢的绿、输的红）；小程序里这一行在微信胶囊那一排
  // 第 2 行只放 3 个最要紧的数：花园血、金币、胜场（人口挪到棋盘我方半场角上）
  const hudHtml = () => `<div class="chs-hud">
    <div class="chs-hud1"><button class="chs-quit ic" data-cx="quit" aria-label="离开">${uiIcon('back', 40)}</button>
      <span class="chs-round"><b>第 ${game.round} 回合</b><span class="chs-rpips">${Array.from({ length: CH.rounds }, (_, i) => `<i class="${i < game.log.length ? (game.log[i].win ? 'w' : 'l') : i === game.round - 1 ? 'cur' : ''}"></i>`).join('')}</span></span></div>
    <div class="chs-hud2">
      <span class="chs-stat hp">${uiIcon('heart', 20)}<b>${game.hp}</b><small>花园血</small></span>
      <span class="chs-stat gold">${artIcon('ui_coin_game', 'coins', 22)}<b>${game.gold}</b><small>金币</small></span>
      <span class="chs-stat win">${uiIcon('trophy', 20)}<b>${game.wins}</b><small>胜</small></span>
    </div></div>`;

  // 羁绊：平时收成棋盘右上角一个小块（开了的羁绊图标 + 个数），点开是一块浮在棋盘上的面板
  let popBond = null; let prevLv = null; let bondsOpen = false; let focusBond = null; let showFeatured = true;
  const bondWidget = () => {
    const lvMap = myBonds().lv;
    const on = [...lvMap.keys()];
    return `<button class="chs-bw ${bondsOpen ? 'open' : ''} ${popBond ? 'pop' : ''}" data-cx="bonds">
      ${on.slice(0, 3).map((k) => `<span class="chs-bw-ic">${bIc(k, 18)}${lvMap.get(k) >= 2 ? '<i>2</i>' : ''}</span>`).join('')}
      <b>羁绊${on.length ? ` ${on.length}` : ''}</b><em>${bondsOpen ? '▴' : '▾'}</em></button>`;
  };
  const bondPanel = () => {
    const st = myBonds().state;
    const rows = st.filter((x) => x.n > 0 || game.featured.includes(x.key))
      .sort((p, q) => q.lv - p.lv || q.n / (q.next || q.n || 1) - p.n / (p.next || p.n || 1));
    return `<div class="chs-bp">
      <div class="chs-bp-hd"><b>羁绊</b><small>场上的卡才算</small></div>
      ${game.featured.length ? `<div class="chs-bp-ft">本局主打 ${game.featured.map((k) => `<span>${bIc(k, 16)}${esc(bName(k))}</span>`).join('')}</div>` : ''}
      <div class="chs-bp-list">${rows.map((x) => `<button class="chs-br lv${x.lv} ${focusBond === x.key ? 'focus' : ''}" data-focus="${x.key}">
        <span class="chs-br-ic">${bIc(x.key, 26)}</span>
        <span class="chs-br-m"><b>${esc(x.name)}${game.featured.includes(x.key) ? '<em class="ft">主打</em>' : ''}${x.lv ? `<em>${x.t.length > 1 ? `第 ${x.lv} 档` : '生效'}</em>` : ''}</b>
          ${tierPips(x)}<small>${x.next ? `${x.lv ? `凑到 ${x.next} 张` : `凑 ${x.next} 张`}：${esc(x.d[x.lv])}` : esc(bondDesc(x))}</small>${x.w ? `<i class="chs-br-w">算哪些卡：${esc(x.w)}</i>` : ''}</span>
        <span class="chs-br-n">${x.n}<small>/${x.next || x.t[x.t.length - 1]}</small></span></button>`).join('')}</div>
      <div class="chs-bp-tip">点一个羁绊，棋盘和商店里算它的卡会亮起来</div></div>`;
  };

  // 棋盘：对面 4 行 + 中间一条篱笆 + 我方 4 行
  const lit = (k) => (focusBond ? (bondKeysOf(k).includes(focusBond) ? 'hl' : 'dim') : '');
  const boardHtml = () => {
    const foeCells = []; const meCells = [];
    for (let y = 0; y < CH.rows; y++) for (let x = 0; x < CH.cols; x++) {
      const mine = y >= CH.half;
      const u = mine ? game.onBoard.find((v) => v.x === x && v.y === y) : foe.units.find((v) => v.x === x && v.y === y);
      const inner = u ? unitHtml(u, mine ? 0 : 1, `${u.uid === sel ? 'sel' : ''} ${mine ? lit(u.key) : ''}`) : '';
      if (mine) meCells.push(`<button class="chs-cell me ${u && u.uid === sel ? 'sel' : ''}" data-cell="${x},${y}">${inner}</button>`);
      else foeCells.push(`<div class="chs-cell foe" ${u ? `data-foe="${x},${y}"` : ''}>${inner}</div>`);
    }
    const pb = popBond && myBonds().state.find((x) => x.key === popBond);
    // 开局：棋盘中间先亮一下这局主打的 3 个羁绊
    const ft = !pb && showFeatured && game.featured.length;
    if (ft) showFeatured = false;
    return `<div class="chs-stage"><div class="chs-board" style="--cu:${cu}px">
      <div class="chs-bbgw"><img class="chs-bbg" data-fill="" src="/sprites/chess/${boardPic()}.webp" alt="" draggable="false"></div>
      ${foeCells.join('')}${meCells.join('')}
      <span class="chs-tag foe">${artIcon('ui_vs', foe.kind === 'ghost' ? 'friends' : 'zombie', 18)}${esc(foe.name)}</span>
      <span class="chs-tag up">上场 <b>${game.onBoard.length}/${game.lv}</b></span>
      ${bondWidget()}
      ${bondsOpen ? bondPanel() : ''}
      ${ft ? `<div class="chs-bbanner ft art"><img class="chs-ftbg" data-fill="" src="/sprites/chess/ft_banner.webp" alt="" draggable="false"><b>这局主打</b><span class="chs-bb-ft">${game.featured.map((k) => `<span><i class="chs-ftslot"><img data-fill="" src="/sprites/chess/ft_slot_v2.webp" alt="" draggable="false">${bIc(k, 30)}</i><small>${esc(bName(k))}</small></span>`).join('')}</span></div>` : ''}
      ${pb ? `<div class="chs-bbanner bond art"><img class="chs-ftbg" data-fill="" src="/sprites/chess/ft_banner.webp" alt="" draggable="false"><em class="chs-bb-hd">羁绊生效</em>
        <span class="chs-bb-row"><i class="chs-ftslot"><img data-fill="" src="/sprites/chess/ft_slot_v2.webp" alt="" draggable="false">${bIc(pb.key, 30)}</i>
        <span class="chs-bb-t"><b>${esc(pb.name)}${pb.t.length > 1 ? `<i>第 ${pb.lv} 档</i>` : ''}</b><small>${esc(bondDesc(pb))}</small></span></span></div>` : ''}
    </div></div>`;
  };
  // 打的时候棋子的位置（棋盘的百分比）：篱笆下面的行要多挪 0.4 行
  // 2026-12-03：去掉中间那条篱笆（孩子看着像空出来一行），对面 4 排和我方 4 排直接挨着
  const FENCE = 0; const ROWU = CH.rows + FENCE;
  // 一格多大（宽、高里小的那个）：棋子、怪物、底座都按它算宽度（小程序里图片只能按宽度定尺寸，用高度百分比会显示不出来）
  // 量中间那块 .chs-stage（小程序会量它，量到后发 resize），棋盘宽 = 它减左右边距，高 = 它减上下边距，但不超过宽 × 1.28
  let cu = Math.round(Math.min((window.innerWidth - 16) / CH.cols, (window.innerHeight * 0.45) / ROWU)); // 小程序真机上没有全局的 innerWidth，要写 window.innerWidth
  const fitBoard = () => {
    const st = root.querySelector('.chs-stage'); if (!st) return;
    const r = st.getBoundingClientRect(); if (!r.width || !r.height) return;
    const w = r.width - 16; const h = Math.min(r.height - 14, (w / CH.cols) * ROWU * 1.1);
    const v = Math.max(28, Math.round(Math.min(w / CH.cols, (h / ROWU) * 1.25)));
    if (Math.abs(v - cu) < 1) return;
    cu = v; root.querySelector('.chs-board')?.style.setProperty('--cu', `${cu}px`);
  };
  window.addEventListener('resize', fitBoard);
  // 重画以后马上量一次：网页版量到的是真的；小程序里刚重画出来的元素还没量过，拿到的是估计值（半屏高），
  // 按它算会把棋盘缩小、等真的尺寸量到再放大回来 —— 每放下一个棋子棋盘就闪一下（2026-12-03）。
  // 所以小程序里不在这里量，等页面量完发 resize 再调
  const fitNow = () => { if (!isMini) fitBoard(); };

  // 商店卡上的羁绊提示：能让已有进度（或主打）的羁绊 +1 的，带上那个羁绊的小图标；上场就能开新一档的，金边 + 「凑齐」
  const shopHint = (k, cur, keys) => {
    if (keys.includes(k)) return { ics: [], go: null };
    const nx = bondsOf([...keys, k], game.emb).state;
    const ics = []; let go = null;
    nx.forEach((x, i) => {
      const c = cur[i];
      if (x.n <= c.n || (!c.n && !game.featured.includes(x.key))) return;
      ics.push(x.key);
      if (x.lv > c.lv && !go) go = x;
    });
    return { ics: ics.slice(0, 2), go };
  };

  // 画的时候出错：不留一整片空白，把错误写出来（方便截图告诉我们），还能点「离开」回去
  const draw = () => {
    try { drawInner(); } catch (e) {
      try { console.error('[棋局] 画面出错', e); } catch (e2) { /* */ }
      root.innerHTML = `<div class="chs-err"><b>棋局出了点问题</b><small>${esc(String(e && e.message || e))}</small><small>${esc(String(e && e.stack || '').split('\n').slice(0, 4).join(' | '))}</small><button class="btn" data-a="close">离开</button></div>`;
    }
  };
  const drawInner = () => {
    if (phase === 'fight') return;
    const b = myBonds();
    // 刚开了新的一档：棋盘中间出一条横幅
    const lvNow = Object.fromEntries([...b.lv]);
    popBond = prevLv ? (Object.keys(lvNow).find((k) => lvNow[k] > (prevLv[k] || 0)) || null) : null;
    prevLv = lvNow;
    if (popBond) sfx.levelup?.();
    const bench = Array.from({ length: CH.bench }, (_, i) => {
      const u = game.onBench.find((v) => v.bench === i);
      return `<button class="chs-slot ${u && u.uid === sel ? 'sel' : ''}" data-bench="${i}">${u ? unitHtml(u, 0, lit(u.key)) : ''}</button>`;
    }).join('');
    // 备战区上面一条信息：选中自己的卡 → 这张卡的信息和「卖」；看某个羁绊 → 羁绊进度和「退出」；都没有 → 一句提示
    const su = sel && game.units.find((u) => u.uid === sel);
    let info;
    if (su) {
      const sp = { ...specOf(d0, su.key), star: su.star, fam: b.fam.has(su.key) };
      const st = unitStats(sp, b.lv);
      info = `<div class="chs-trayhd chs-infob sel"><span class="chs-th-art">${plantArt(su.key, 32)}</span>
        <span class="chs-th-m"><b>${esc(PLANTS[su.key].name)} ${starIcons(su.star, 13)}${bondKeysOf(su.key).slice(0, 3).map((k) => bIc(k, 14)).join('')}</b>
          <small>${KIND_SHORT[st.kind]} · 血 ${st.maxHp} · 攻 ${Math.round(st.atk)} · 大招「${SKILL[st.kind]?.name || ''}」</small></span>
        <button class="chs-sell" data-cx="sell">卖 +${sellValue(su)}</button><button class="chs-x" data-cx="unsel">×</button></div>`;
    } else if (focusBond) {
      const x = b.state.find((y) => y.key === focusBond);
      info = `<div class="chs-trayhd chs-infob sel focus"><span class="chs-th-art">${bIc(focusBond, 26)}</span>
        <span class="chs-th-m"><b>${esc(x.name)} ${x.n}/${x.next || x.t[x.t.length - 1]}</b><small>${x.next ? `再凑 ${x.next - x.n} 张：${esc(x.d[x.lv])}` : esc(bondDesc(x))}</small></span>
        <button class="chs-sell" data-cx="unfocus">退出</button></div>`;
    } else {
      const tip = game.onBench.length && game.onBoard.length < game.lv ? '把备战区的卡拖到棋盘上，它就上场了'
        : game.onBoard.length ? '拖动换位置；拖到下面的商店就是卖掉' : '点下面商店里的卡就能买，会自己上场';
      // 这波有没见过的本事：写在这一条里（12-23，以前是开战前弹框）；怪物皇帝那回合这里是「答题削弱」
      const nf = foe.kind !== 'ghost' ? freshFoes(foe.units.flatMap(foeKeys), 'chess')[0] : null; const nb = nf && foeBadge(nf, 'chess');
      info = foe.kind === 'boss' && S.mathOn() && !foe.quizDone ? '<div class="chs-trayhd chs-infob sel"><span class="chs-th-m"><b>皇帝血很厚</b><small>想答题就答：对 1 道，它少四分之一血</small></span><button class="chs-sell" data-cx="bossq">答 2 题</button></div>'
        : nb ? `<div class="chs-trayhd chs-infob sel"><span class="chs-th-art">${nb.img ? `<img src="${nb.img}" width="30" height="30" alt="">` : ''}</span><span class="chs-th-m"><b>新本事：${esc(nb.name)}</b><small>${esc(nb.desc)}</small></span></div>`
          : `<div class="chs-trayhd chs-infob tip"><small>${tip}</small></div>`;
    }
    // 选棋子、买、卖、升人口：只改变了的地方（整块重建的话棋盘、商店的图全要重载，小程序里会闪）
    patchHtml(root, `${hudHtml()}${boardHtml()}
      <div class="chs-mid">${info}<div class="chs-bench">${bench}</div></div>
      ${shopBar()}
      ${overlayHtml()}`);
    fitNow();
  };

  // 商店（2026-12-03 改成常驻在备战区下面的一排，不再弹框）：点卡就买（棋盘有空位自动上场，近身的放前排、远程的放后排），
  // 买的时候棋盘、备战区都看得见；拖棋子到这一排就是卖。下面一行：刷新、升人口、锁店、开战
  const shopBar = () => {
    const b = myBonds();
    const keys = [...new Set(game.onBoard.map((u) => u.key))];
    const rc = game.refreshCost();
    const cards = game.shop.map((k, i) => {
      if (!k) return '<div class="chs-sc empty"></div>';
      const sp = specOf(d0, k);
      const have = game.units.filter((u) => u.key === k && u.star === 1).length;
      const h = shopHint(k, b.state, keys);
      const fcls = focusBond ? (bondKeysOf(k).includes(focusBond) ? 'hl' : 'dim') : '';
      return `<button class="chs-sc t${sp.tier} ${game.gold < COST[sp.tier] ? 'poor' : ''} ${h.go ? 'go' : ''} ${have === 2 ? 'star' : ''} ${fcls}" data-buy="${i}">
        ${have ? `<i class="chs-sc-have">${have === 2 ? '升星' : `有${have}`}</i>` : ''}
        ${game.left[k] <= 4 ? `<i class="chs-sc-left">剩${game.left[k]}张</i>` : ''}
        ${qCard(k, 44, 'chs-ck')}<em>${artIcon('ui_coin_game', 'coins', 12)}${COST[sp.tier]}</em></button>`;
    }).join('');
    const bar = `<div class="chs-sbar"><div class="chs-sc-row">${cards}</div><div class="chs-sellz"><b>松手卖掉</b></div></div>`;
    return `${bar}
      <div class="chs-dock">
        <button class="btn ghost chs-db" data-cx="refresh"><span>刷新<small>${rc ? `${artIcon('ui_coin_game', 'coins', 11)}${rc}` : '免费'}</small></span></button>
        <button class="btn ghost chs-db" data-cx="lvup" ${game.lv >= CH.lvMax ? 'disabled' : ''}><span>升人口<small>${game.lv >= CH.lvMax ? '满了' : `${artIcon('ui_coin_game', 'coins', 11)}${lvCost(game.lv)}`}</small></span></button>
        ${game.locked ? `<button class="btn sun chs-db chs-lockb on" data-cx="lock" aria-label="商店锁住了，点一下解锁">${uiIcon('lock', 20)}</button>` : `<button class="btn ghost chs-db chs-lockb" data-cx="lock" aria-label="锁商店">${uiIcon('lock', 18)}</button>`}
        <button class="btn sun chs-fight" data-cx="fight">${uiIcon('sword', 20)} 开战</button>
      </div>`;
  };

  // 盖在棋盘上的提示层：三选一强化、回合结算、一局结束、确认离开
  // 强化卡：木框卡牌图（金币 / 战斗 / 补给三类，图到了换 AUG_FRAME），窗里是彩色图标 + 名字，底下名牌写类别，说明放在卡下面
  const augCard = (c, i) => {
    const a = AUGS[c.key];
    const name = c.key === 'emb' ? `${bName(c.bond)}徽章` : a.name;
    const text = c.key === 'emb' ? `「${bName(c.bond)}」多算 1 张，更容易升档` : a.text;
    const kind = AUG_KIND[c.key] || 'gift';
    const ic = c.key === 'emb' ? bIc(c.bond, 52) : artIcon(AUG_ICON[c.key], a.icon, 52);
    return `<button class="chs-aug v2 ${kind}" data-aug="${i}" style="--d:${(0.1 + i * 0.12).toFixed(2)}s"><span class="chs-aug-card"><img class="chs-aug-fr" data-fill src="${AUG_FRAME[kind]}" alt="" draggable="false"><span class="chs-aug-win">${ic}<b>${esc(name)}</b></span><em class="chs-aug-tag">${AUG_KIND_NAME[kind]}</em></span><small>${esc(text)}</small></button>`;
  };
  const overlayHtml = () => {
    if (ask) return `<div class="chs-ov"><div class="chs-box"><b>${ask.title}</b><p>${ask.body}</p><div class="chs-btns"><button class="btn ghost" data-cx="ask-no">继续下</button><button class="btn" data-cx="ask-yes">${ask.ok}</button></div></div></div>`;
    if (phase === 'prep' && game.augChoices) {
      return `<div class="chs-ov aug"><div class="chs-augs"><b>挑一个强化</b><small>整局都有效，挑一个你最喜欢的</small>
        <div class="chs-augl">${game.augChoices.map(augCard).join('')}</div></div></div>`;
    }
    if (phase === 'result' && lastRes) {
      // 回合结算条：金色 / 灰色缎带写赢了输了（以前是圆圈印章里一个字），输了心碎一下，打赢怪物的掉落，下回合的金币一项项列出来
      const r = lastRes;
      const loot = r.loot ? `<div class="chs-loot">${uiIcon('gift', 22)}<span>怪物掉落：</span>${r.loot.gold ? `${artIcon('ui_coin_game', 'coins', 20)}<b>+${r.loot.gold}</b>` : `${plantArt(r.loot.card, 30)}<b>${esc(PLANTS[r.loot.card].name)}</b><small>放进备战区了</small>`}</div>` : '';
      const parts = [`基础 ${r.base}`, r.streak ? '赢了 +1' : '', r.interest ? `利息 +${r.interest}` : '', r.lose ? `连输安慰 +${r.lose}` : '', r.aug ? `摇钱树 +${r.aug}` : ''].filter(Boolean).join(' · ');
      return `<div class="chs-ov"><div class="chs-box chs-rbox ${r.win ? 'win' : 'lose'}">
        <span class="chs-rrib ${r.win ? 'win' : 'lose'}"><img src="/sprites/dungeon/${r.win ? 'ui_victory_banner' : 'ui_defeat_banner'}.webp" alt="" draggable="false"><b>${r.win ? '赢了！' : '输了'}</b></span>
        <b class="chs-rno">第 ${game.log.length} 回合</b>
        ${r.win ? '' : `<p class="chs-hurt">${uiIcon('heart', 22)}<em>-${r.dmg}</em><span>花园还剩 ${game.hp} 滴血</span></p>`}
        ${loot}
        ${statsMini()}
        <div class="chs-inc">${artIcon('ui_coin_game', 'coins', 20)}<b>+${r.income}</b><small>${parts}</small></div>
        <button class="btn block sun" data-cx="next">${game.augChoices ? '下一回合 · 先挑强化' : `下一回合（第 ${game.round} 回合）`}</button></div></div>`;
    }
    if (phase === 'over' && finish) {
      const f = finish;
      const stars = f.quit ? null : (game.wins >= 3 ? 1 : 0) + (game.wins >= 5 ? 1 : 0) + (game.wins >= 7 ? 1 : 0);
      const keys = S.derive().keysLeft;
      return `<div class="chs-ov">${resultPanel({
        won: game.hp > 0 && !f.quit,
        title: f.quit ? '这局先到这里' : game.hp > 0 ? '一局下完了！' : '花园血用完了',
        stars,
        sub: `赢了 ${game.wins} / ${CH.rounds} 个回合${f.quit ? '' : ' · 3 胜 1 星、5 胜 2 星、7 胜 3 星'}`,
        rewards: [
          { html: `${sunSvg(20)} +${f.sun}${f.weekSun ? `<small>含周奖励 ${f.weekSun}</small>` : ''}` },
          { html: `${uiIcon('trophy', 20)} 段位分 +${f.rank}` },
          game.star3 ? { html: `${starIcons(3, 16)} 合成 ${game.star3} 次` } : null,
        ],
        btns: keys > 0 ? [{ label: '再来一局', a: 'again' }, { label: '回去', a: 'close' }] : [{ label: '好的', a: 'close' }],
      })}</div>`;
    }
    return '';
  };

  // ---------- 战斗 ----------
  // 12-15：已经离开棋局（close）就什么都不做。以前点了「开战」，皇帝的知识护盾题还在加载时离开了，
  // 题目照样弹出来，答完又在看不见的地方开打（还有打斗声、背景音乐）
  let closed = false;
  // 怪物皇帝那一回合：想答题就点（12-23 起不再开打前拦着），2 道学过的，每答对 1 道皇帝少四分之一的血
  const bossQuiz = () => {
    if (foe.quizDone || quizBusy) return; quizBusy = true;
    learnQuiz(2).then((qs) => { quizBusy = false; if (closed || phase !== 'prep') return; runQuiz(qs, { title: '削弱怪物皇帝', onDone: (q) => {
      if (closed || foe.quizDone || q.quit) return; foe.quizDone = true; const k = q.correct;
      if (k) for (const u of foe.units) if (u.boss) u.hp = Math.round(u.hp * (1 - 0.25 * k));
      toast(k ? `答对 ${k} 题：皇帝的血少了 ${k * 25}%！` : '这次没答对，皇帝还是满血', k ? 'badge' : ''); draw();
    } }); }).catch(() => { quizBusy = false; });
  };
  let quizBusy = false;
  const startFight = () => {
    if (closed) return;
    if (!game.onBoard.length && !game.onBench.length) { toast('棋盘上还没有卡，先在商店买'); return; }
    if (foe.kind !== 'ghost') sawFoes(foe.units.flatMap(foeKeys), 'chess');
    const n = game.autoFill();
    if (n) toast(`把备战区的 ${n} 张卡放上去了`);
    sel = null; phase = 'fight'; speed = 1; fresh = null; merged = null;
    board = game.fight(foe);
    sfx.tap();
    startBgm(foe.kind === 'boss' ? 'boss' : 'chess');
    root.innerHTML = `${hudHtml()}
      <div class="chs-war"><canvas class="rd-cv" data-touch="1"></canvas></div>
      <div class="chs-dock fight"><button class="btn ghost" data-cx="speed">×1 速度</button><button class="btn ghost" data-cx="statslive">数据</button><button class="btn ghost" data-cx="skip">直接看结果</button></div>`;
    war = openWarView(root.querySelector('canvas'), { board, title: foe.name, boss: foe.kind === 'boss', newbie, skinOf: S.skinOf, nameOf: (k) => PLANTS[k]?.name || '',
      onSay: (u, k) => { if (u.zombie) { mobSk(u, k); return; } if (u.side === 0 && u.key && !saidK.has(`ult:${u.key}`)) { const x = talk(plantLine(u.key, 'ult')); if (x) { saidK.add(`ult:${u.key}`); war?.say(u.id, x); } } }, onOver: endFight });
    setTimeout(() => { if (war && board && !board.over) mobIn(); }, 1300);
  };
  const endFight = () => {
    if (!board) return;
    war?.close(); war = null; stopMusic();
    const res = board.result();
    collectStats(board);
    for (const [k, n] of Object.entries(board.mk || {})) mobKills[k] = (mobKills[k] || 0) + n;
    board = null;
    lastRes = game.endRound(res);
    if (game.over) { phase = 'over'; record(false); } else { phase = 'result'; foe = game.opponent(); }
    draw();
  };

  // 记下这一局（离开、打完都记；钥匙这时候才扣）
  const record = (quit) => {
    try {
      const ev = S.chessFinish({ wins: game.wins, rounds: game.log.length, hp: game.hp, star3: game.star3, boards: game.boards, quit, mk: mobKills });
      finish = { sun: ev.sun || 0, weekSun: ev.weekSun || 0, rank: ev.rank || 0, quit };
      if (ev.sun) sfx.coin?.();
    } catch (e) { finish = { sun: 0, weekSun: 0, rank: 0, quit }; toast(e.message); }
  };
  // ---------- 伤害 / 治疗 / 承伤统计（2026-12-07）----------
  // 每回合打完记下我方每张卡打出去的伤害、治疗、挨打（chesscore.js 的 dmgOut / healOut / dmgIn），整局按棋子 uid 累加
  // 三类分开排：伤害榜只排打出伤害的，治疗榜只排会回血的，承伤榜排挨打的；数值是 0 的不上榜
  let roundStats = []; const gameStats = {};
  const unitRow = (u) => ({ uid: u.uid, key: u.key, star: u.star || 1, dmg: Math.round(u.dmgOut || 0), heal: Math.round(u.healOut || 0), taken: Math.round(u.dmgIn || 0) });
  const collectStats = (bd) => {
    roundStats = bd.units.filter((u) => u.side === 0 && !u.zombie && u.uid).map(unitRow);
    for (const r of roundStats) {
      const g = gameStats[r.uid] ||= { uid: r.uid, key: r.key, star: 1, dmg: 0, heal: 0, taken: 0 };
      g.star = r.star; g.dmg += r.dmg; g.heal += r.heal; g.taken += r.taken;
    }
  };
  // 打的时候看：直接读场上的棋子
  const liveStats = () => (board ? board.units.filter((u) => u.side === 0 && !u.zombie).map(unitRow) : []);
  const stIc = (n, s = 22, cls = '') => `<img class="st-ic ${cls}" src="/sprites/ui/st_${n}_v2.webp" width="${s}" height="${s}" alt="" draggable="false">`;
  const CATS = [
    { k: 'dmg', name: '伤害', ic: 'atk', top: '伤害最高', none: '还没打出伤害' },
    { k: 'heal', name: '治疗', ic: 'heal', top: '治疗最多', none: '这回合没有卡回血\n上场「治疗」类的卡才会有' },
    { k: 'taken', name: '承伤', ic: 'def', top: '最扛打', none: '还没挨过打' },
  ];
  const medal = (i) => (i < 3 ? `<span class="chs-medal"><img src="/sprites/ui/medal_${['gold', 'silver', 'bronze'][i]}.webp" alt="" draggable="false"><b>${i + 1}</b></span>` : `<span class="chs-medal n"><b>${i + 1}</b></span>`);
  const catRows = (list, c) => {
    const rows = list.filter((r) => r[c.k] > 0).sort((a, b) => b[c.k] - a[c.k]);
    if (!rows.length) return `<div class="chs-sempty">${stIc(c.ic, 44, 'dim')}<span>${esc(c.none).replace('\n', '<br>')}</span></div>`;
    const mx = rows[0][c.k];
    return rows.map((r, i) => `<div class="chs-srow ${c.k}">${medal(i)}<span class="chs-sart">${plantArt(r.key, 34)}</span>
      <span class="chs-sm"><span class="chs-sname"><b>${esc(PLANTS[r.key]?.name || '')}</b>${starIcons(r.star, 11)}</span>
      <span class="chs-sbr"><em style="width:${Math.max(4, Math.round((r[c.k] / mx) * 100))}%"></em></span></span>
      <b class="chs-sval">${r[c.k]}</b></div>`).join('');
  };
  // 结算面板里的小块：三类各自的第一名
  const statsMini = () => {
    const tops = CATS.map((c) => ({ c, r: roundStats.filter((x) => x[c.k] > 0).sort((a, b) => b[c.k] - a[c.k])[0] })).filter((x) => x.r);
    if (!tops.length) return '';
    return `<div class="chs-stops">${tops.map(({ c, r }) => `<div class="chs-stop ${c.k}"><em>${stIc(c.ic, 16)}${c.top}</em><span class="chs-sart">${plantArt(r.key, 40)}</span><small>${esc(PLANTS[r.key]?.name || '')}</small><b>${r[c.k]}</b></div>`).join('')}</div>
      <button class="chs-sall" data-cx="stats">${uiIcon('chart', 16)}看全部数据</button>`;
  };
  // 数据弹框：上面三类切换（各带总数），下面这一类的排行；live = 打的时候看（战斗停住，关掉接着打）
  const openStats = (live = false) => {
    let cat = 'dmg'; let scope = live ? 'live' : 'round';
    if (live) { infoOpen = true; infoAt = Date.now(); if (war) war.paused = true; }
    const m = modal('', { className: 'chs-cim chs-stm art-panel', onClose: () => { if (live) { infoOpen = false; infoAt = Date.now(); if (war) war.paused = false; } } });
    m.el.parentNode.classList.add('chs-mtop'); // 棋局整页是 z-index 300，弹框要盖在上面
    const paintM = () => {
      const list = scope === 'live' ? liveStats() : scope === 'round' ? roundStats : Object.values(gameStats);
      const c = CATS.find((x) => x.k === cat);
      const sum = (k) => list.reduce((a, r) => a + r[k], 0);
      const scopes = live ? [['live', '这回合（打到现在）'], ['game', '前面几回合']] : [['round', '这回合'], ['game', '整局']];
      m.el.innerHTML = `${woodFrame()}<div class="chs-stb">${ribbonTitle(live ? '打到现在' : '战斗数据')}
        <div class="chs-scope">${scopes.map(([k, t]) => `<button class="${scope === k ? 'on' : ''}" data-scope="${k}">${t}</button>`).join('')}</div>
        <div class="chs-cats">${CATS.map((x) => `<button class="chs-cat ${x.k} ${cat === x.k ? 'on' : ''}" data-cat="${x.k}">${stIc(x.ic, 30)}<small>${x.name}</small><b>${sum(x.k)}</b></button>`).join('')}</div>
        <div class="chs-slist ${c.k}">${list.length ? catRows(list, c) : '<div class="chs-sempty"><span>还没打过</span></div>'}</div>
        ${scope === 'game' ? '<small class="chs-snote">合成以后算在留下的那张上</small>' : ''}
        ${artBtn('green', live ? '接着打' : '知道了', 'data-ok=""')}</div>`;
    };
    paintM();
    m.el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-cat]'); if (t) { cat = t.dataset.cat; sfx.tap(); paintM(); return; }
      const s = e.target.closest('[data-scope]'); if (s) { scope = s.dataset.scope; sfx.tap(); paintM(); return; }
      if (e.target.closest('[data-ok]')) m.close();
    });
  };

  // ---------- 长按看卡（2026-12-07）：商店的卡、棋盘 / 备战区的棋子、对面的棋子、打的时候的棋子 ----------
  // 打的时候看：战斗先停下，关掉接着打
  let infoOpen = false; let infoAt = 0;
  const infoTarget = (t) => {
    if (!t?.closest) return null;
    const sb = t.closest('[data-buy]');
    if (sb) { const k = game.shop[Number(sb.dataset.buy)]; return k ? { key: k, star: 1, shop: true } : null; }
    const fc = t.closest('[data-foe]');
    if (fc && phase !== 'fight') { const [x, y] = fc.dataset.foe.split(',').map(Number); const u = foe.units.find((v) => v.x === x && v.y === y); return u ? { foe: u } : null; }
    const u = phase !== 'fight' ? unitAt(t) : null;
    if (u) return { key: u.key, star: u.star, uid: u.uid };
    return null;
  };
  // 四格数值（带图标）；nx = 升星以后的数值，写成「85 → 153」
  const statCells = (st, live, nx = null) => {
    const arrow = (a, b) => (b != null && Math.round(b) !== Math.round(a) ? `<i>→ ${Math.round(b)}</i>` : '');
    return `<div class="chs-ist">
      <span>${stIc('hp', 26)}<small>血</small><b>${live ? `${Math.max(0, Math.round(live.hp))}/` : ''}${Math.round(st.maxHp)}${arrow(st.maxHp, nx?.maxHp)}</b></span>
      <span>${stIc('atk', 26)}<small>攻击</small><b>${Math.round(st.atk)}${arrow(st.atk, nx?.atk)}</b></span>
      <span>${stIc('spd', 26)}<small>出手</small><b>${(st.cd / 1000).toFixed(1)}秒</b></span>
      <span>${stIc('range', 26)}<small>射程</small><b>${st.range}格</b></span></div>`;
  };
  // 这张卡的数据：只写有数的那几类（不会回血的卡不写治疗）
  const myLine = (o) => {
    const lv = o.live; const g = o.uid && gameStats[o.uid];
    const rows = [];
    if (lv) rows.push(['这回合', { dmg: Math.round(lv.dmgOut || 0), heal: Math.round(lv.healOut || 0), taken: Math.round(lv.dmgIn || 0) }]);
    if (g) rows.push([lv ? '前面几回合' : '整局', g]);
    if (!rows.length) return '';
    const cs = CATS.filter((c) => rows.some(([, r]) => r[c.k] > 0) || (c.k === 'dmg' && !o.healer) || (c.k === 'heal' && o.healer));
    return `<div class="chs-idm">${rows.map(([t, r]) => `<div><em>${t}</em>${cs.map((c) => `<span class="${c.k}">${stIc(c.ic, 18)}<small>${c.name}</small><b>${r[c.k]}</b></span>`).join('')}</div>`).join('')}</div>`;
  };
  const chip = (t, cls = '') => `<i class="chs-chip ${cls}">${t}</i>`;
  const plantInfoHtml = (o) => {
    const lv = o.live;
    const key = lv ? lv.key : o.foe ? o.foe.key : o.key;
    const star = (lv || o.foe || o).star || 1;
    const enemy = lv ? lv.side === 1 : !!o.foe;
    const b = enemy ? null : myBonds();
    const sp = o.foe ? { ...o.foe } : { ...specOf(d0, key), star, fam: b?.fam.has(key) };
    const st = lv || unitStats(sp, enemy ? (foe.bonds || new Map()) : b.lv);
    const kind = st.kind || CROLE[sp.body]?.kind || 'shot';
    const nxt = !enemy && !lv && star < 3 ? unitStats({ ...sp, star: star + 1 }, b.lv) : null;
    const els = (sp.els || []).filter((e) => ELEMENTS[e]);
    const bondsRow = bondKeysOf(key).map((k) => { const x = b?.state.find((y) => y.key === k); return `<span class="chs-ib ${x?.lv ? 'on' : ''}">${bIc(k, 20)}<b>${esc(bName(k))}</b>${x ? `<small>${x.n}/${x.next || x.t[x.t.length - 1]}</small>` : ''}</span>`; }).join('');
    const uid = o.uid || lv?.uid;
    const need = nxt ? Math.max(0, 3 - game.units.filter((u) => u.key === key && u.star === star).length) : 0;
    return `<div class="chs-ihd">${qCard(key, 72, 'chs-ick')}<div class="chs-ihm">
        <b>${esc(PLANTS[key]?.name || '')}</b>
        <span class="chs-ichips">${starMark({ star })}${chip(KIND_SHORT[kind], 'k')}${chip(TIER_NAME[sp.tier || 1])}${o.shop ? chip(`${artIcon('ui_coin_game', 'coins', 13)}${COST[sp.tier || 1]}`, 'c') : ''}${enemy ? chip('对面的', 'e') : ''}</span>
        <p>${esc(KIND_TEXT[kind] || '')}</p></div></div>
      ${statCells(st, lv, nxt)}
      ${nxt ? `<div class="chs-inx">${starMark({ star: star + 1 })}<span>箭头后面是升星以后的数值${need ? `，还差 <b>${need}</b> 张一样的` : '，凑齐了'}</span></div>` : ''}
      ${SKILL[kind] ? `<div class="chs-isk"><em>大招</em><span><b>${esc(SKILL[kind].name)}</b><small>${esc(SKILL[kind].text)}（蓝条满了放）</small></span></div>` : ''}
      ${els.length ? `<div class="chs-iel">${els.map((e) => `<span style="--ec:${ELEMENTS[e].color}"><b>${ELEMENTS[e].name}</b>${esc(ELEMENTS[e].desc)}</span>`).join('')}</div>` : ''}
      ${bondsRow ? `<div class="chs-ibs">${bondsRow}</div>` : ''}
      ${o.shop && game.left[key] != null ? `<div class="chs-ileft">这种卡这局还剩 <b>${game.left[key]}</b> 张</div>` : ''}
      ${myLine({ live: lv && lv.side === 0 ? lv : null, uid: enemy ? null : uid, healer: kind === 'heal' })}`;
  };
  const foeInfoHtml = (u) => {
    const st = u.maxHp ? u : unitStats(u);
    const keys = foeKeys(u);
    return `<div class="chs-ihd"><span class="chs-izimg"><img src="${ownArt(u.img)}" alt="" draggable="false"></span><div class="chs-ihm">
        <b>${esc(u.name || '怪物')}</b>
        <span class="chs-ichips">${u.boss ? chip('Boss', 'e') : u.elite ? chip('精英', 'e') : ''}${chip(u.range > 1 ? '远程' : '近身', 'k')}${chip('对面的')}</span></div></div>
      ${statCells({ maxHp: st.maxHp || u.hp, atk: st.atk, cd: st.cd || 1200, range: st.range || 1 }, u.dead != null || u.id ? u : null)}
      ${keys.length ? `<div class="chs-ifoe">${keys.map((k) => { const fb = foeBadge(k, 'chess'); return fb ? `<div>${fb.img ? `<img src="${fb.img}" alt="" draggable="false">` : `<i style="background:${fb.color}">${fb.ch}</i>`}<span><b>${esc(fb.name)}</b><small>${esc(fb.desc)}</small></span></div>` : ''; }).join('')}</div>` : ''}
      ${u.id && board ? `<div class="chs-idm"><div><em>这回合</em><span class="dmg">${stIc('atk', 18)}<small>伤害</small><b>${Math.round(u.dmgOut || 0)}</b></span><span class="taken">${stIc('def', 18)}<small>承伤</small><b>${Math.round(u.dmgIn || 0)}</b></span></div></div>` : ''}`;
  };
  const showInfo = (t) => {
    if (infoOpen || ask || game.augChoices || (phase !== 'prep' && phase !== 'fight')) return false;
    const o = infoTarget(t); if (!o) return false;
    const zu = o.live?.zombie ? o.live : o.foe?.zombie ? o.foe : null;
    infoOpen = true; infoAt = Date.now();
    sfx.tap();
    const m = modal(`${woodFrame()}<div class="chs-ci">${zu ? foeInfoHtml(zu) : plantInfoHtml(o)}${artBtn('green', phase === 'fight' ? '接着打' : '知道了', 'data-ok=""')}</div>`,
      { className: 'chs-cim art-panel', onClose: () => { infoOpen = false; infoAt = Date.now(); } });
    m.el.parentNode.classList.add('chs-mtop');
    m.el.addEventListener('click', (e) => { if (e.target.closest('[data-ok]')) m.close(); });
    return true;
  };

  // ---------- 拖动棋子（2026-12-02，12-03 改成按住一滑就拿起）：拖到棋盘格子 / 备战区松开放下（那里有棋子就交换）----------
  // 2026-12-07 起按住不动是看卡（showInfo），拿起只靠按住一滑。网页用 pointer 事件；小程序由页面发 touchdrag / longpress（按住的元素上）和 dragmove / dragend（window 上）
  let drag = null; let lpT = 0; let lpAt = null; let lastDrop = 0;
  const unitAt = (t) => {
    const c = t.closest && t.closest('[data-cell]');
    if (c) { const [x, y] = c.dataset.cell.split(',').map(Number); return game.onBoard.find((u) => u.x === x && u.y === y) || null; }
    const bs = t.closest && t.closest('[data-bench]');
    if (bs) return game.onBench.find((u) => u.bench === Number(bs.dataset.bench)) || null;
    return null;
  };
  // 手指的位置落在哪：我方半场的格子 / 备战区的第几格 / 都不是
  const dropAt = (px, py) => {
    const sb = root.querySelector('.chs-sbar')?.getBoundingClientRect();
    if (sb && px >= sb.left && px <= sb.right && py >= sb.top && py <= sb.bottom + 60) return { sell: true }; // 商店那一排（连同下面的按钮）
    const bd = root.querySelector('.chs-board')?.getBoundingClientRect();
    if (bd && px >= bd.left && px <= bd.right && py >= bd.top && py <= bd.bottom) {
      const x = Math.min(CH.cols - 1, Math.floor(((px - bd.left) / bd.width) * CH.cols));
      const yy = ((py - bd.top) / bd.height) * ROWU - FENCE;
      if (yy < CH.half) return null; // 对面半场、篱笆那一条
      return { x, y: Math.min(CH.rows - 1, Math.floor(yy)) };
    }
    const bn = root.querySelector('.chs-bench')?.getBoundingClientRect();
    if (bn && px >= bn.left && px <= bn.right && py >= bn.top - 10 && py <= bn.bottom + 10) return { bench: Math.min(CH.bench - 1, Math.floor(((px - bn.left) / bn.width) * CH.bench)) };
    return null;
  };
  const dragStart = (t, px, py) => {
    if (phase !== 'prep' || shopOpen || ask || bondsOpen || game.augChoices || infoOpen) return false;
    const u = unitAt(t); if (!u) return false;
    // 拖的过程中不重画整个棋局（2026-12-03：手机上重画会让棋子图片闪一下），只改两格的 class：
    // 拿起的那格亮黄框、里面的棋子变淡；手指下面能放的格子亮绿色（markDrop）。
    // 别给整个棋局加 class：小程序里祖先的 class 一变，下面整棵都要重算，还会让所有格子一起变样（看着就是闪）
    drag = { uid: u.uid }; fresh = null; merged = null;
    const from = u.bench != null ? root.querySelector(`[data-bench="${u.bench}"]`) : root.querySelector(`[data-cell="${u.x},${u.y}"]`);
    from?.classList.add('lift'); drag.from = from;
    const sz = root.querySelector('.chs-sellz b'); if (sz) sz.textContent = `松手卖掉 +${sellValue(u)}`;
    const g = document.createElement('div');
    g.className = 'chs-ghost';
    g.innerHTML = plantArt(u.key, Math.round(cu * 0.9));
    g.style.width = `${Math.round(cu)}px`;
    g.style.left = `${Math.round(px - cu / 2)}px`; g.style.top = `${Math.round(py - cu * 0.8)}px`;
    root.append(g); drag.el = g;
    sfx.tap();
    return true;
  };
  // 拖着走：影子跟着手指；手指下面能放的格子亮起来
  const markDrop = (to) => {
    const key = to ? (to.sell ? 'sell' : to.bench != null ? `b${to.bench}` : `${to.x},${to.y}`) : '';
    if (drag.over === key) return;
    root.querySelectorAll('.chs-cell.drop, .chs-slot.drop, .chs-sbar.drop').forEach((c) => c.classList.remove('drop'));
    drag.over = key;
    if (!to) return;
    const c = to.sell ? root.querySelector('.chs-sbar') : to.bench != null ? root.querySelector(`[data-bench="${to.bench}"]`) : root.querySelector(`[data-cell="${to.x},${to.y}"]`);
    c?.classList.add('drop');
  };
  const dragMove = (px, py) => {
    if (!drag?.el) return;
    drag.el.style.left = `${Math.round(px - cu / 2)}px`; drag.el.style.top = `${Math.round(py - cu * 0.8)}px`;
    markDrop(dropAt(px, py));
  };
  const dragEnd = (px, py) => {
    if (!drag) return;
    const { uid } = drag; drag.el?.remove(); drag.from?.classList.remove('lift'); drag = null; lastDrop = Date.now();
    root.querySelectorAll('.chs-cell.drop, .chs-slot.drop, .chs-sbar.drop').forEach((c) => c.classList.remove('drop'));
    const to = dropAt(px, py);
    try {
      if (to?.sell) { const v = game.sell(uid); sfx.coin?.(); toast(`卖了，拿回 ${v} 个金币`); } else if (to) { game.place(uid, to); sfx.tap(); }
    } catch (err) { toast(err.message); sfx.wrong?.(); }
    sel = null; draw();
  };
  // 小程序
  root.addEventListener('longpress', (e) => { if (showInfo(e.target)) e.preventDefault(); }); // 长按看卡（拿起靠按住一滑）
  root.addEventListener('touchdrag', (e) => { if (dragStart(e.target, e.clientX, e.clientY)) e.preventDefault(); }); // 按住一滑就拿起
  const onWinMove = (e) => dragMove(e.clientX, e.clientY);
  const onWinEnd = (e) => dragEnd(e.clientX, e.clientY);
  if (isMini) { window.addEventListener('dragmove', onWinMove); window.addEventListener('dragend', onWinEnd); }
  // 网页
  const onPDown = (e) => {
    if (isMini || !infoTarget(e.target)) return;
    lpAt = { x: e.clientX, y: e.clientY, t: e.target };
    clearTimeout(lpT);
    lpT = setTimeout(() => { if (lpAt) { const at = lpAt; lpAt = null; showInfo(at.t); } }, 450); // 按住不动：看卡
  };
  const onPMove = (e) => {
    if (drag) { e.preventDefault?.(); dragMove(e.clientX, e.clientY); return; }
    // 按住一滑（超过 8 像素）：马上拿起来，不用等长按
    if (lpAt && Math.hypot(e.clientX - lpAt.x, e.clientY - lpAt.y) > 8) { clearTimeout(lpT); const at = lpAt; lpAt = null; if (dragStart(at.t, e.clientX, e.clientY)) e.preventDefault?.(); }
  };
  const onPUp = (e) => { clearTimeout(lpT); lpAt = null; if (drag) dragEnd(e.clientX, e.clientY); };
  if (!isMini) { root.addEventListener('pointerdown', onPDown); window.addEventListener('pointermove', onPMove, { passive: false }); window.addEventListener('pointerup', onPUp); window.addEventListener('pointercancel', onPUp); }

  const close = () => {
    closed = true;
    window.removeEventListener('dragmove', onWinMove); window.removeEventListener('dragend', onWinEnd);
    window.removeEventListener('pointermove', onPMove); window.removeEventListener('pointerup', onPUp); window.removeEventListener('pointercancel', onPUp);
    war?.close(); war = null; stopMusic(); window.removeEventListener('resize', fitBoard);
    root.remove(); document.body.style.overflow = '';
    after?.();
  };

  root.addEventListener('click', (e) => {
    if (Date.now() - lastDrop < 400) return; // 刚拖完松手，网页会再来一下 click，不算
    if (infoOpen || Date.now() - infoAt < 500) return; // 长按看卡：松手那一下不算点（不然商店的卡就买下了）
    // 点羁绊面板外面的暗处：收起
    // 羁绊面板开着：点面板以外的地方（不是按钮）收起
    if (bondsOpen && !e.target.closest('.chs-bp') && !e.target.closest('.chs-bw') && !e.target.closest('button')) { bondsOpen = false; draw(); return; }
    // 点商店弹框外面的暗处：收起商店
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const cx = b.dataset.cx;
    try {
      if (cx === 'quit') {
        if (phase === 'over') { close(); return; }
        ask = { title: '离开这局？', body: `按现在赢了 ${game.wins} 个回合结算，学习钥匙会用掉`, ok: '离开' };
        if (phase === 'fight') { ask = null; toast('这回合打完再离开'); return; }
        draw(); return;
      }
      if (cx === 'ask-no') { ask = null; draw(); return; }
      if (cx === 'ask-yes') { ask = null; phase = 'over'; game.over = true; record(true); draw(); return; }
      if (cx === 'close') { close(); return; }
      if (b.dataset.a === 'close') { close(); return; }
      if (b.dataset.a === 'again') { close(); if (S.derive().keysLeft > 0) openChess(after); return; }
      if (cx === 'stats') { sfx.tap(); openStats(); return; }
      if (cx === 'next') { phase = 'prep'; lastRes = null; sfx.tap(); draw(); return; }
      if (b.dataset.aug != null && phase === 'prep') {
        const got = game.takeAug(Number(b.dataset.aug)); sfx.win();
        if (got) toast(got.key === 'emb' ? `拿到「${bName(got.bond)}」徽章！` : got.gift ? `拿到${PLANTS[got.gift.key].name}！` : `强化：${AUGS[got.key].name}`, 'badge');
        draw(); return;
      }
      if (cx === 'statslive') { if (phase === 'fight' && board && !board.over && !infoOpen) { sfx.tap(); openStats(true); } return; }
      if (cx === 'speed') { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; if (war) war.speed = speed; b.textContent = `×${speed} 速度`; return; }
      if (cx === 'skip') { if (board && !board.over) { board.manual = false; while (!board.over) { board.step(100); board.events.length = 0; } if (board.over === 'win') sfx.win(); else sfx.wrong?.(); endFight(); } return; }
      if (phase !== 'prep') return;
      fresh = null; merged = null;
      if (cx === 'bonds') { bondsOpen = !bondsOpen; sfx.tap(); draw(); return; }
      if (b.dataset.focus) { focusBond = focusBond === b.dataset.focus ? null : b.dataset.focus; bondsOpen = false; sel = null; sfx.tap(); draw(); return; }
      if (cx === 'unfocus') { focusBond = null; draw(); return; }
      if (cx === 'unsel') { sel = null; draw(); return; }
      if (cx === 'lock') { const on = game.toggleLock(); sfx.tap(); toast(on ? '商店锁住了：下回合还是这几张' : '解锁了：下回合换新的'); draw(); return; }
      if (cx === 'odds') { const o = ODDS[game.lv]; toast(`现在能出：1 档 ${o[0]}%、2 档 ${o[1]}%、3 档 ${o[2]}%。升人口能出更好的卡`); return; }
      if (cx === 'refresh') { game.refresh(); sfx.tap(); draw(); return; }
      if (cx === 'lvup') { game.levelUp(); sfx.sun?.(); toast(`人口升到 ${game.lv}：能上场 ${game.lv} 张卡`); draw(); return; }
      if (cx === 'fight') { startFight(); return; }
      if (cx === 'bossq') { bossQuiz(); return; }
      if (cx === 'sell') { const v = game.sell(sel); sel = null; sfx.coin?.(); toast(`卖了，拿回 ${v} 个金币`); draw(); return; }
      if (b.dataset.buy != null) {
        const before = new Set(game.units.map((u) => u.uid));
        const made = game.buy(Number(b.dataset.buy));
        merged = made ? made.uid : null;
        fresh = made ? null : (game.units.find((u) => !before.has(u.uid))?.uid || null);
        if (made) { sfx.win(); toast(`${PLANTS[made.key].name}合成了 ${starTxt(made.star)}！`, 'badge'); } else sfx.coin?.();
        draw();
        const nu = game.units.find((u) => u.uid === (merged || fresh));
        if (nu && !saidK.has(`in:${nu.key}`)) { saidK.add(`in:${nu.key}`); sayOn(root.querySelector(merged ? '.chs-u.merged' : '.chs-u.fresh')?.parentElement, plantLine(nu.key, 'in')); }
        return;
      }
      // 选棋子 / 挪位置 / 交换
      const to = b.dataset.cell ? (([x, y]) => ({ x: +x, y: +y }))(b.dataset.cell.split(',')) : b.dataset.bench != null ? { bench: +b.dataset.bench } : null;
      if (!to) return;
      const here = to.bench != null ? game.onBench.find((u) => u.bench === to.bench) : game.onBoard.find((u) => u.x === to.x && u.y === to.y);
      if (sel) {
        if (here && here.uid === sel) { sel = null; draw(); return; }
        game.place(sel, to); sel = null; sfx.tap(); draw(); return;
      }
      if (here) { sel = here.uid; sfx.tap(); draw(); }
    } catch (err) { toast(err.message); sfx.wrong?.(); }
  });
  // 测试模式（?nosync）：自动化测试直接改棋局
  if (/[?&]nosync/.test(location.search)) window.__chess = { game, draw, next: () => { foe = game.opponent(); }, get board() { return board; }, get war() { return war?.test; } };
  draw();
}
