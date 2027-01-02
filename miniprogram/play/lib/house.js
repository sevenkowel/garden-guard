// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { localStorage } from '../../dom/globals.js';
// 小游戏屋（12-25，方案见 docs/design/2026-12-25-小游戏屋方案.md）：挑一个想玩的 → 课堂过关几组题就开 → 做一组题玩一局。规则在 rules.js，画布外壳在 kit.js
import { ownArt } from '../../web/redraw.js';
import * as S from '../../web/store.js';
import { enter } from '../../web/playtime.js';
import { sfx } from '../../web/sound.js';
import { modal, toast, confirmBox, openPage, openLockedPlant } from '../../web/app.js';
import { playQuiz } from '../../web/study.js';
import { BADGES, PLANTS, GAME_PLANTS, GP_SHARD } from '../../web/data.js';
import { uiIcon, gameIcon, medalSvg, plantSvg } from '../../web/art.js';
import { withLoad } from '../../web/loading.js';
import { openRank as rankPage, face, flagIc } from './rank.js';
import { GAMES, GAME, DAY_MAX, miniOn, board, bossOf, topOf, lost, playState, pickGame, passSet, goGame, endGame, markOpen } from './rules.js';
import { openGame } from './kit.js';
import { HAVE, artOf, posterOf as artPoster } from './art.js';
import { GEAR, gearState } from './gear.js';
import { bossAt } from './bosses.js';
import { regionOf } from './plane-lv.js';
import { defOf as runBoss } from './run-boss.js';

// 每个游戏一个文件，点开才下
const LOAD = { tank: () => require.async('./tank.js'), snow: () => require.async('./snow.js'), bomb: () => require.async('./bomb.js'), gold: () => require.async('./gold.js'), bubble: () => require.async('./bubble.js'), box: () => require.async('./box.js'), xq: () => require.async('./xq.js'), five: () => require.async('./five.js'), run: () => require.async('./run.js'), mush: () => require.async('./mush.js'), plane: () => require.async('./plane.js'), pac: () => require.async('./pac.js'), brick2: () => require.async('./brick2.js'), slice: () => require.async('./slice.js'), snake: () => require.async('./snake.js'), road: () => require.async('./road.js'), link: () => require.async('./link.js'), match: () => require.async('./match.js'), sudoku: () => require.async('./sudoku.js'), go: () => require.async('./go.js'), jungle: () => require.async('./jungle.js'), tower: () => require.async('./tower.js'), moto: () => require.async('./moto.js'), race: () => require.async('./race.js'), hill: () => require.async('./hill.js'), duo: () => require.async('./duo.js'), dig: () => require.async('./dig.js'), bridge: () => require.async('./bridge.js'), pipe: () => require.async('./pipe.js'), jump: () => require.async('./jump.js'), high: () => require.async('./high.js') };
// 海报没到之前先用这些顶着：[底色, 图]
const STAND = { gold: ['#c98a45', 'zombies/mon_mole_a'], bubble: ['#6cb8e8', 'plants/pea'], box: ['#b98d5b', 'plants/nut'], xq: ['#b8553a', 'plants/scholar_pea'], five: ['#8f7bc4', 'plants/cactus_nut'], tank: ['#7c9a4e', 'plants/tank_pea'], snow: ['#7fa8d6', 'plants/ice_pea'], bomb: ['#8fc25c', 'plants/cherry'], run: ['#8fae5a', 'plants/pea'], mush: ['#e8b06a', 'plants/pea'], plane: ['#7fb8e0', 'plants/pea'], pac: ['#f0c04a', 'plants/pea'], brick2: ['#9ccbe6', 'plants/pea'], slice: ['#c98a45', 'plants/pea'], snake: ['#8fc25c', 'plants/pea'], road: ['#9ab86a', 'plants/pea'], link: ['#d8a868', 'plants/pea'], match: ['#a8d4e8', 'plants/pea'], sudoku: ['#c98a45', 'plants/scholar_pea'], go: ['#8f7bc4', 'plants/scholar_pea'], jungle: ['#7fb45a', 'plants/pea'], tower: ['#7fa8d6', 'plants/sprout'], moto: ['#8fae5a', 'plants/pea'], race: ['#7fb8e0', 'plants/pea'], hill: ['#c98a45', 'plants/pea'], duo: ['#c9745a', 'plants/fire_pea'], dig: ['#a9743c', 'plants/nut'], bridge: ['#5fb0e0', 'play/hill'], pipe: ['#6fae8c', 'bank/pot'], jump: ['#7ab8e0', 'plants/clover'], high: ['#d98a5a', 'base/b_house'] };
const RIVAL = ['刚学会的', '学了一阵的', '认真下的', '很会算的', '最厉害的'];
const pic = (g) => (HAVE.has(g) ? `<img class="lb-bg" data-fill="cover" src="${ownArt(`/sprites/${artPoster(g)}.webp`)}" alt="" draggable="false">` : `<span class="ph-st" style="background:${STAND[g][0]}"><img src="${ownArt(`/sprites/${STAND[g][1]}.webp`)}" alt="" draggable="false"></span>`);
const leftText = (p) => (p.free ? '不限局数' : p.left ? `还能玩 ${p.left} 局` : { done: '今天玩够了，明天再来', homework: '作业写完再玩', quiz: '做一组题，玩一局' }[p.why]);

function posterOf(g, p, B) {
  const open = p.open.has(g.key); const n = p.prog[g.key] || 0; const on = p.pick === g.key; const best = p.best[g.key] || 0;
  const tag = open ? (g.cat === 'chess' ? (p.won.has(g.key) ? '今天赢过' : best ? `赢过${RIVAL[best - 1]}` : '去下一盘') : keepOf(g.key) ? '还没爬完' : best >= g.levels ? '全部过关' : `第 ${topOf(g.key, best, S.gradeNum())} 关`) : on ? `再过 ${g.need - n} 组题就开` : `过 ${g.need} 组题解锁`;
  return `<button class="lb-c ph-c ${open ? '' : 'shut'} ${on ? 'on' : ''}" data-mg="${g.key}">${pic(g.key)}<i class="lb-sh"></i><span class="lb-t"><b>${g.name}</b><small>${g.sub}</small></span>${open ? '' : `<span class="ph-lock"><img src="/sprites/ui/ui_lock_s_v2.webp" width="30" height="30" alt="" draggable="false"></span>`}${B.kids.length > 1 && B.king[g.key] ? `<span class="ph-king">${face(B.king[g.key], 30)}${flagIc(18)}</span>` : ''}<em class="lb-tag">${tag}</em></button>`;
}
// 21 张分几段：已经打开的排最前面，别的按玩法分
const CATS = [['act', '动作'], ['fun', '轻松玩'], ['mind', '动脑筋'], ['chess', '下棋']];
const groups = (p) => { const list = GAMES.filter((g) => miniOn(g.key, p)); const all = list.every((g) => p.open.has(g.key)); return [...(all ? [] : [['已经打开的', list.filter((g) => p.open.has(g.key))]]), ...CATS.map(([c, t]) => [t, list.filter((g) => g.cat === c && (all || !p.open.has(g.key)))])].filter((x) => x[1].length); };
// 家长关掉的不摆出来，底下说一句还有几个（家长中心 → 规则 → 玩哪些游戏）
const hidden = (p) => { const n = GAMES.filter((g) => !miniOn(g.key, p)).length; return n ? `<p class="ph-more">还有 ${n} 个小游戏没摆出来，想玩可以请爸爸妈妈打开</p>` : ''; };
function draw() {
  const p = playState(); const B = board(); const can = p.why === 'quiz'; const t = p.pick ? GAME[p.pick] : null; const some = p.open.size > 0;
  const sub = p.free ? '试玩模式' : !some ? (t ? `先学会 ${t.need} 组题，打开${t.name}` : '先挑一个最想玩的') : p.why === 'done' ? `一天最多 ${DAY_MAX} 局` : p.why === 'homework' ? '作业没写完时，一天 1 局' : `今天玩了 ${p.used} 局`;
  return `<div class="ph"><div class="ph-top mn-top ${can && (some || t) ? 'has-go' : ''}"><img class="lb-bg" data-fill="cover" src="/sprites/play/hall.webp" alt="" draggable="false"><span class="ph-say"><b>${some || p.free ? leftText(p) : t ? '学一学，就能玩' : '欢迎来玩'}</b><small>${sub}</small></span>${can && (some || t) ? '<button class="btn sun ph-go" data-mgquiz="1">做一组题</button>' : ''}</div>
    ${t ? `<div class="ph-goal"><span>正在解锁 <b>${t.name}</b></span><i class="ph-dots">${Array.from({ length: t.need }, (_, i) => `<i class="${i < (p.prog[t.key] || 0) ? 'on' : ''}"></i>`).join('')}</i><small>课堂里过关一组也算</small></div>` : ''}
    <div class="ph-sum">${rankBar(B)}${allBar()}${nextMedal()}</div>
    ${groups(p).map(([t, l]) => `<h3 class="ph-h">${t}<small>${l.length} 个</small></h3><div class="lb ph-list">${l.map((g) => posterOf(g, p, B)).join('')}</div>`).join('')}${hidden(p)}</div>`;
}
// 顶上那张卡（排行榜、总局数那株、下一枚勋章）：三行同一种排法，左图、中间字、右边数字和进度条。
// <button class="…"> 要直接写出来，标签用变量拼的话小程序认不出是按钮，图和字会上下散开
const itIn = (pic, t, s, n, all) => `<span class="ph-it-p">${pic}</span><span class="ph-it-t"><b>${t}</b><small>${s}</small></span>${all ? `<span class="ph-it-n"><em>${n} / ${all}</em><i class="ph-gp-b"><i style="width:${Math.round(Math.min(1, n / all) * 100)}%"></i></i></span>` : ''}`;
// 排行榜的入口：平时说我第几，关被抢走了就说这件事
function rankBar(B) {
  if (B.kids.length < 2) return ''; const me = S.currentKid(); const l = lost(B); const at = B.rank.flag.find((r) => r.id === me); const x = l[0];
  return `<button class="ph-it ph-rk ${x ? 'hot' : ''}" data-mgrank="1"><span class="ph-it-p"><img src="/sprites/ui/ui_trophy.webp" width="42" height="42" alt="" draggable="false"></span><span class="ph-it-t"><b>${x ? `${S.kidName(x.id).replace(/[<>&"]/g, '')}占了 ${l.filter((r) => r.id === x.id).length} 关，去抢回来` : '排行榜'}</b><small>${x ? `${GAME[x.g].name}第 ${x.lv} ${GAME[x.g].cat === 'chess' ? '档' : '关'}，上次是你占着的` : at?.n ? `你占着 ${at.n} 关，第 ${at.place} 名` : '一关里分最高，就占领那一关'}</small></span><span class="ph-it-f">${B.rank.flag.slice(0, 3).map((r) => face(r.id, 26)).join('')}</span></button>`;
}
// ---- 游戏限定植物（data.js 的 GAME_PLANTS）：总局数那株放在大厅，每个游戏的放在它的小页里 ----
const gpRow = (k, has, t, s, k2) => `<div class="ph-gp ${has ? 'has' : ''}"><span class="ph-gp-p">${plantSvg(k, 52, !has)}</span><span class="ph-gp-t"><b>${t}</b><small>${s}</small>${k2 == null ? '' : `<i class="ph-gp-b"><i style="width:${Math.round(Math.min(1, k2) * 100)}%"></i></i>`}</span></div>`;
function allBar() { const d = S.derive(); const g = GAME_PLANTS.find((x) => x.game === 'all'); const n = d.mg.all; const pic = (has) => plantSvg(g.key, 40, !has); return d.mg.got.has(g.key) ? `<div class="ph-it ph-all">${itIn(pic(true), `${g.name}来了`, `所有小游戏一共玩了 ${n} 局`)}</div>` : `<button class="ph-it ph-all" data-mgall="1">${itIn(pic(false), g.name, `玩满 ${g.n} 局，送觉醒的`, n, g.n)}</button>`; }
const lvWord = (g, lv) => (GAME[g].cat === 'chess' ? `打赢第 ${lv} 档对手` : `过第 ${lv} 关`);
function giftOf(k) {
  if (!GAME_PLANTS.some((g) => g.game === k)) return ''; // 还没有限定植物的游戏
  const d = S.derive(); const l = GAME_PLANTS.filter((g) => g.game === k); const g = l.find((x) => !d.mg.got.has(x.key)); const best = d.mg.lv[k] || 0; const n = d.mg.go[k] || 0;
  if (g) return gpRow(g.key, false, `送你「${g.name}」`, `${GAME[k].cat === 'chess' ? lvWord(k, g.lv) : `再过 ${g.lv - best} 关`}${g.n ? `，或者再玩 ${g.n - n} 局` : ''}`, Math.max(best / g.lv, g.n ? n / g.n : 0));
  const to = (Math.floor(best / GP_SHARD.every) + 1) * GP_SHARD.every; const last = l[l.length - 1]; const name = l.map((x) => x.name).join('、');
  return GAME[k].cat !== 'chess' && to <= GAME[k].levels ? gpRow(l[0].key, true, `${name}都来了`.replace(/^([^、]+)都来了$/, '$1来了'), `过第 ${to} 关，再送 ${GP_SHARD.n} 个碎片`, null) : gpRow(last.key, true, l.length > 1 ? '两株都来了' : `${name}来了`, '去「我的伙伴」看看', null);
}
// 离得最近的一枚小游戏勋章
function nextMedal() { const d = S.derive(); const l = BADGES.filter((b) => b.key.startsWith('mg_') && !d.badges.includes(b.key)).map((b) => { const [n, all] = b.goal(d.stats); return { b, n, all }; }).sort((x, y) => y.n / y.all - x.n / x.all); const x = l[0]; return x ? `<div class="ph-it">${itIn(medalSvg(x.b, false, 40), x.b.name, x.b.desc, x.n, x.all)}</div>` : ''; }
let page = null;
export function openHouse() {
  markOpen();
  page = openPage('小游戏屋', draw, (b, redraw) => {
    if (b.dataset.mg) { sfx.tap(); openOne(b.dataset.mg, redraw); return true; }
    if (b.dataset.mgrank) { sfx.tap(); openRank(redraw); return true; }
    if (b.dataset.mgall) { sfx.tap(); openLockedPlant('gp_all'); return true; }
    if (b.dataset.mgquiz) { sfx.tap(); quiz(null, redraw); return true; }
    return false;
  }); return page;
}
// 从「我的伙伴」没解锁的卡点过来：开小游戏屋，再开那个游戏的小页
export function openFor(g) { const p = openHouse(); if (GAME[g]) openOne(g, () => p?.redraw?.()); return p; }
// 排行榜：点一行去那个游戏，也能直接去答题
export function openRank(redraw = () => {}) { return rankPage((g, re) => { if (g === 'quiz') quiz(null, redraw); else if (g) openOne(g, () => { re?.(); redraw(); }); }); }
// 做一组题：过关就多一局（也往正在解锁的那个里加一格）
function quiz(g, redraw) {
  playQuiz((res) => {
    if (!res) { redraw(); return; } const before = playState(); const ok = res.correct >= 3; if (ok) { passSet(res); markOpen(); } const p = playState(); const fresh = before.pick && p.open.has(before.pick) ? before.pick : null; const to = fresh || g; redraw();
    if (ok) (fresh ? sfx.levelup : sfx.win)(); const go = ok && p.left > 0 && (to || p.open.size);
    const m = modal(`<div class="ph-res">${fresh ? `<div class="ph-new">${pic(fresh)}</div>` : ''}<h2>${fresh ? `${GAME[fresh].name}打开了！` : ok ? '过关！' : '差一点点'}</h2><p>答对 <b>${res.correct}</b> 题（一共 ${res.total} 题）${ok ? '' : '，答对 3 题就能玩一局'}</p>${ok && !fresh && p.pick ? `<p>离打开${GAME[p.pick].name}还差 ${GAME[p.pick].need - (p.prog[p.pick] || 0)} 组</p>` : ''}
      <div class="ph-btns"><button class="btn ghost" data-a="ok">${ok ? '先不玩' : '等一下再做'}</button><button class="btn sun" data-a="${go ? 'go' : ok ? 'ok2' : 'more'}">${go ? (to ? '去玩' : '挑一个玩') : ok ? '好的' : '再做一组'}</button></div></div>`);
    m.el.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; sfx.tap(); m.close(); if (a === 'more') quiz(g, redraw); else if (a === 'go' && to) openOne(to, redraw); });
  });
}
// 选中这一关的介绍：大 Boss 是谁、谁占着（家里只有一个孩子时写自己的最高分）
const BOSS = { run: (lv) => runBoss(lv).n, plane: (lv) => regionOf(lv).end.n };
function info(k, lv, own, B, many) {
  const chess = GAME[k].cat === 'chess'; const w = chess ? '这一档' : `第 ${lv} 关`; const kid = S.currentKid(); const mine = B.kids.find((x) => x.id === kid)?.rec[`${k}:${lv}`]; const name = own && (own.id === kid ? '你' : S.kidName(own.id).replace(/[<>&"]/g, ''));
  const say = many ? (own ? `${name}占着${w}${chess ? '' : `，${own.s} 分`}` : `${w}还没人占领`) : mine ? (chess ? '这一档赢过了' : `${w}你最高 ${mine.s} 分`) : chess ? '这一档还没赢过' : `${w}还没过`;
  const gp = GAME_PLANTS.find((x) => x.game === k && x.lv === lv); const send = gp && !S.derive().mg.got.has(gp.key) ? `<b class="gp">${plantSvg(gp.key, 30, true)}过了就送「${gp.name}」</b>` : '';
  return `<div class="ph-info">${send}${bossOf(k, lv) ? `<b>${gameIcon('node_boss', '', 26)}大 Boss：${BOSS[k]?.(lv) || bossAt(k, lv)?.n || '来了'}</b>` : ''}<span>${many ? flagIc(18) : ''}${say}</span></div>`;
}
// 一个游戏的小页：没开的说怎么开；开了的挑从哪关开始
function openOne(k, redraw) {
  if (!miniOn(k, playState())) { confirmBox({ title: `${GAME[k].name}还没摆出来`, body: '想玩的话，请爸爸妈妈在家长中心里打开它', ok: '知道了', cancel: '' }); return; }
  const g = GAME[k]; const chess = g.cat === 'chess'; const N = g.page || 10; const grade = S.gradeNum(); let lv = keepOf(k)?.lv || topOf(k, playState().best[k], grade); let two = false; let fair = false; let pg = Math.floor((lv - 1) / N); const pages = Math.ceil(g.levels / N);
  const html = () => {
    const p = playState(); const B = board(); const many = B.kids.length > 1; const own = many ? B.own[`${k}:${lv}`] : null; const kid = S.currentKid(); const open = p.open.has(k); const top = p.free ? g.levels : topOf(k, p.best[k], grade); const kept = keepOf(k); const did = (n) => (g.from ? !!B.kids.find((x) => x.id === kid)?.rec[`${k}:${n}`] : n <= (p.best[k] || 0)); const n = p.prog[k] || 0;
    if (!open) return `<div class="ph-one"><h2>${g.name}</h2><div class="ph-pic shut ${k === 'jump' || k === 'high' ? 'up' : ''}">${pic(k)}</div><p>${p.pick === k ? `已经过了 <b>${n}</b> 组，再过 <b>${g.need - n}</b> 组题就打开` : `课堂里过关 <b>${g.need}</b> 组题，就永远打开`}</p>${p.pick && p.pick !== k ? `<p class="ph-min">现在在解锁${GAME[p.pick].name}，换过来以后它的进度会留着</p>` : ''}
      ${giftOf(k)}
      <div class="ph-btns">${p.pick === k ? '<button class="btn sun big" data-a="quiz">做一组题</button>' : '<button class="btn sun big" data-a="pick">就要它</button>'}</div></div>`;
    const go = p.left > 0 ? `<button class="btn sun big" data-a="go">${chess ? '开始玩' : `玩第 ${lv} 关`}</button>` : p.why === 'quiz' ? '<button class="btn sun big" data-a="quiz">做一组题，玩一局</button>' : `<p class="ph-wait">${p.why === 'done' ? `今天玩了 ${DAY_MAX} 局，明天再来` : '写完作业还能再玩 2 局'}</p>`;
    return `<div class="ph-one"><h2>${g.name}</h2><div class="ph-pic ${chess ? '' : 'low'} ${k === 'jump' || k === 'high' ? 'up' : ''}">${pic(k)}</div>
      ${chess || g.two ? `<div class="ph-seg"><button class="${two ? '' : 'on'}" data-a="solo">${chess ? '和电脑下' : '一个人玩'}</button><button class="${two ? 'on' : ''}" data-a="two">${chess ? '两个人下' : '两个人玩'}</button></div>` : ''}
      ${two && chess ? '<p>面对面坐，一个手机两个人轮流下</p>' : chess ? `<div class="ph-lv"><button data-a="less" aria-label="往前" ${lv <= 1 ? 'disabled' : ''}>${uiIcon('back', 40)}</button><b>${RIVAL[lv - 1]}<small>第 ${lv} 档对手</small></b><button class="nx" data-a="more" aria-label="往后" ${lv >= top ? 'disabled' : ''}>${uiIcon('back', 40)}</button></div>` : `<div class="ph-lv"><button data-a="less" aria-label="往前" ${pg <= 0 ? 'disabled' : ''}>${uiIcon('back', 40)}</button><b>${g.zones?.[pg] || `第 ${pg * N + 1}～${Math.min(g.levels, pg * N + N)} 关`}<small>${g.zones?.[pg] ? `第 ${pg * N + 1}～${Math.min(g.levels, pg * N + N)} 关` : `一共 ${g.levels} 关`}</small></b><button class="nx" data-a="more" aria-label="往后" ${pg >= pages - 1 ? 'disabled' : ''}>${uiIcon('back', 40)}</button></div>
        <div class="ph-ns ${N < 5 ? 'few' : ''}">${Array.from({ length: Math.min(N, g.levels - pg * N) }, (_, i) => pg * N + i + 1).map((n) => `<button class="ph-n ${bossOf(k, n) ? 'bs ' : ''}${n === lv ? 'on' : n > top ? 'shut' : did(n) ? 'ok' : ''}" data-a="lv" data-n="${n}" ${n > top ? 'disabled' : ''}>${n > top ? '<img src="/sprites/ui/ui_lock_s_v2.webp" width="20" height="20" alt="" draggable="false">' : n}${many && B.own[`${k}:${n}`] ? `<i class="ph-own">${face(B.own[`${k}:${n}`].id, 20)}</i>` : ''}</button>`).join('')}</div>`}
      ${many && (GEAR[k] || g.rnd) ? `<div class="ph-seg ph-fair"><button class="${fair ? '' : 'on'}" data-a="mine">${GEAR[k] ? '用我的装备' : '每次不一样'}</button><button class="${fair ? 'on' : ''}" data-a="fair">抢占领</button></div>` : ''}
      ${two ? (chess ? '' : '<p class="ph-min">坐在一起玩，一人管一个，用平板更宽敞</p>') : info(k, lv, own, B, many)}${fair ? `<p class="ph-min">抢占领时，大家${GEAR[k] ? '用一样的装备' : '碰到的一样'}</p>` : ''}
      ${giftOf(k)}
      <div class="ph-btns">${GEAR[k] ? `<button class="btn ghost big" data-a="hangar">${GEAR[k].room}</button>` : k === 'bridge' ? '<button class="btn ghost big" data-a="book">我的桥</button>' : ''}${kept ? go.replace('btn sun', 'btn ghost').replace('做一组题，玩一局', '做题开新的') : go}${kept ? `<button class="btn sun big" data-a="keep">接着爬第 ${kept.lv} 关</button>` : ''}</div>${p.free || !p.left ? '' : `<p class="ph-min">今天还能玩 ${p.left} 局</p>`}</div>`;
  };
  const m = modal(html(), { className: 'ph-m', close: true }); const re = () => { const x = m.el.querySelector('.ph-one'); if (x) x.innerHTML = html().replace(/^<div class="ph-one">|<\/div>$/g, ''); };
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); const a = b?.dataset.a; if (!a || b.disabled) return; if (['pick', 'quiz', 'less', 'more', 'lv', 'solo', 'two', 'mine', 'fair', 'go', 'keep'].includes(a)) sfx.tap();
    if (a === 'pick') { pickGame(k); markOpen(); redraw(); if (playState().open.has(k)) { sfx.levelup(); toast(`${g.name}打开了`); } re(); } else if (a === 'less') { if (chess) lv--; else pg--; re(); } else if (a === 'more') { if (chess) lv++; else pg++; re(); } else if (a === 'lv') { lv = Number(b.dataset.n); re(); } else if (a === 'solo' || a === 'two') { two = a === 'two'; re(); } else if (a === 'mine' || a === 'fair') { fair = a === 'fair'; re(); } else if (a === 'quiz') { m.close(); quiz(k, redraw); } else if (a === 'hangar') { sfx.tap(); m.close(); withLoad('play', () => require.async('./hangar.js')).then((x) => x.openGear(k, () => { redraw(); openOne(k, redraw); })); } else if (a === 'book') { sfx.tap(); m.close(); withLoad('play', () => require.async('./bridge-book.js')).then((x) => x.openBook(() => { redraw(); openOne(k, redraw); })); } else if (a === 'go') { m.close(); start(k, two && chess ? 3 : lv, { two, fair }, redraw); } else if (a === 'keep') { const x = keepOf(k); m.close(); if (x) start(k, x.lv, { fair: x.fair, keep: x }, redraw); }
  });
}
let busy = false;
// 没打完的一局存在这台机器上（只有 GAMES 里写了 keep 的），接着打不用再花一局
const keepKey = (k) => `mg_keep_${S.currentKid()}_${k}`;
function keepOf(k) { if (!GAME[k].keep) return null; try { const x = JSON.parse(localStorage.getItem(keepKey(k)) || 'null'); return x && x.lv <= GAME[k].levels ? x : null; } catch { return null; } }
const saveKeep = (k, x) => { try { if (x) localStorage.setItem(keepKey(k), JSON.stringify(x)); else localStorage.removeItem(keepKey(k)); } catch { /* 存不下就不能接着打，不影响这一局 */ } };
// 局里的追赶条要追谁：这一关被别的孩子占着才有（kit.js 的 drawRace）
const headOf = (id) => ownArt(`/sprites/plants/${S.profile(id)?.avatar || 'pea'}.webp`);
const raceOf = (k, lv) => { const B = board(); const o = B.kids.length > 1 ? B.own[`${k}:${lv}`] : null; const me = S.currentKid(); return o && o.id !== me ? { name: [...(S.kidName(o.id) || '')].slice(0, 5).join(''), s: o.s, t: Number.isFinite(o.t) ? o.t : 0, img: headOf(o.id), me: headOf(me) } : null; };
// 开一局：先下好代码和图，再扣一局
export async function start(k, lv, opt = {}, redraw = () => page?.redraw?.()) {
  if (busy || !enter('mini', k, GAME[k].name)) return null; busy = true; let paid = false; let had = opt.keep?.time || 0; const g = GAME[k]; // had：上次爬掉的时间，也算进用时
  const imgs = artOf(k); const own = (!!GEAR[k] || !!g.rnd) && !opt.fair; if (g.keep) { if (!opt.keep) saveKeep(k, null); opt = { ...opt, save: (x) => saveKeep(k, x) }; } if (GEAR[k]) opt = { ...opt, fit: gearState(k), best: playState().best[k] || 0 };
  try {
    return await withLoad('play', async () => { if (k === 'bridge') opt = { ...opt, book: await require.async('./bridge-book.js') }; return LOAD[k](); }, { title: g.name, sub: g.sub, art: artPoster(k), imgs: (x) => [...imgs, ...(x?.IMGS || []), ...(x?.need?.(lv, opt) || [])], open: (mod) => { if (!opt.keep && !paid) goGame(k, { lv }); paid = true; return openGame(g, mod, { lv, opt: { ...opt, raceOf: opt.two || own ? null : (n) => raceOf(k, n), easy: (S.gradeNum() || 4) <= 2, look: S.genderOf() === 'girl' ? 'girl' : 'boy' }, onLevel: (r) => { if (r.quit) return null; const t = r.t + had / 1000; had = 0; return endGame(k, { ...r, t, ...(own ? { gear: true } : {}) }); }, onClose: () => redraw() }); } });
  } catch (e) { if (!e?.quit) console.error(e); return null; } finally { busy = false; }
}
