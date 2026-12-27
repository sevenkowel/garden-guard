// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 小游戏屋的规则（12-25，方案见 docs/design/2026-12-25-小游戏屋方案.md）：学习解锁 → 做一组题 → 玩一局。只算数，界面在 house.js
//   全从记录里推（rdup 的 key）：mg:pick:<游戏> 想先解锁哪个、mg:pass 换局的那组题过关、mg:go:<游戏> 开了一局、mg:end:<游戏> 一关的结果（lv、win、score）、mg:open:<游戏> 打开了（只给勋章数数用）
//   一组题：5 题对 3 题。课堂里过关的一组、每日复习也算；花园行动、擂台、口算不算
import * as S from '../../web/store.js';
import { LESSON, MINI_SHOW } from '../../web/data.js';
import { isDev } from '../../web/platform.js';

export const DAY_MAX = 3; export const PRE_MAX = 1; // 一天最多几局；作业没写完前最多几局
export const SUN_NEW = 2; export const SUN_WIN = 5; // 第一次过一关、棋类每天第一次赢
// need：解锁要过关几组题；per：一局里连着玩几关；levels：一共几关（棋类是对手几档）；zones：每 10 关一段，这一段叫什么（12-26 加的关，一段换一种地形或规矩；旧关的样子不能动，孩子的进度跟着关号走）；two：能面对面两个人下
//   page：挑关页一次放几关（没写是 10）；from：三年级以上直接从第几关开始，前面的想玩随时能回去；rnd：每次碰到的不一样，抢占领时大家一样；keep：没打完能接着打，不用再花一局
export const GAMES = [
  { key: 'tank', name: '坦克大战', sub: '守住花盆', cat: 'act', need: 3, per: 2, levels: 60, boss: 5, zones: ['', '', '河谷', '丛林', '砖城', '铁甲大军'] },
  { key: 'run', name: '花园突击队', sub: '边跑边打，救伙伴', cat: 'act', need: 5, per: 1, levels: 50, boss: 5, zones: ['', '山坡', '后山', '夜袭', '火山口'] },
  { key: 'snow', name: '雪球兄弟', sub: '滚雪球撞飞小怪', cat: 'act', need: 5, per: 3, levels: 50, boss: 10, zones: ['', '', '飞鱼谷', '滚石坡', '火山口'] },
  { key: 'bomb', name: '樱桃炸弹人', sub: '放炸弹，快躲开', cat: 'act', need: 3, per: 2, levels: 50, boss: 10, zones: ['', '', '开阔地', '石阵', '木箱山'] },
  { key: 'pac', name: '吃豆豆', sub: '吃光豆子躲小鬼', cat: 'act', need: 3, per: 2, levels: 50, boss: 10, zones: ['', '', '岔路多', '绕远路', '两颗大力豆'] },
  { key: 'mush', name: '蘑菇跑跑', sub: '踩怪顶砖，跑到旗子', cat: 'act', need: 5, per: 2, levels: 50, boss: 10, zones: ['', '', '风车村', '怪排队', '大冒险'] },
  { key: 'plane', name: '飞机大战', sub: '造飞机，打大 Boss', cat: 'act', need: 3, per: 2, levels: 50, boss: 5, zones: ['麦田和泳池', '沙海和月光林', '恐龙谷和雷雨云', '荆棘园和深海', '冥殿和熔岩'] },
  // 第二辑（12-26）：wide 是平板横着拿时画面铺满
  { key: 'moto', name: '花园摩托', sub: '挤下僵尸车手', cat: 'act', need: 5, per: 2, levels: 50, boss: 5, wide: true, zones: ['花田和海边', '沙漠和雪山', '夜城和花田夜路', '海边和沙漠夜路', '雪山夜路和车队老家'] },
  { key: 'race', name: '极速赛车', sub: '漂移超车抢第一', cat: 'act', need: 5, per: 2, levels: 50, boss: 5, wide: true, zones: ['大弯道', '坡顶起飞', '夜里急弯', '雪地沙地', '高手来了'] },
  { key: 'hill', name: '登山越野车', sub: '翻山越岭别翻车', cat: 'act', need: 3, per: 3, levels: 50, boss: 10, wide: true, zones: ['果园山坡', '沙漠', '雪山', '丛林', '月亮'] },
  { key: 'duo', name: '冰火兄弟', sub: '两个一起走到门口', cat: 'act', need: 3, per: 2, levels: 40, two: true, wide: true, zones: ['踏板和门', '箱子和升降台', '风口和拉杆门', '化冰和灭火'] },
  { key: 'dig', name: '挖洞淘金', sub: '挖坑困住坏蛋，拿光金子', cat: 'act', need: 3, per: 3, levels: 50, wide: true, zones: ['梯子和挖坑', '单杠和硬石头', '假地板', '钥匙和门', '偷金子的田鼠'] },
  { key: 'bridge', name: '造桥', sub: '搭座桥，让小车开过去', cat: 'mind', need: 1, per: 3, levels: 20, wide: true, zones: ['果园小溪', '沙漠峡谷'] },
  { key: 'pipe', name: '接水管', sub: '转一转，让水流到花盆', cat: 'mind', need: 1, per: 3, levels: 60, zones: ['小水管', '三岔口', '三个花盆', '两种颜色', '转不动的管子', '大水管'] },
  { key: 'jump', name: '一路往上跳', sub: '踩着往上跳，看谁跳得高', cat: 'fun', need: 1, per: 2, levels: 30, zones: ['果园上空', '云上面', '星空'] },
  { key: 'high', name: '盖高楼', sub: '一层一层叠，别歪了', cat: 'fun', need: 1, per: 2, levels: 30, zones: ['草地上', '海边大风', '雪地里'] },
  { key: 'bubble', name: '泡泡射手', sub: '三个同色就消', cat: 'fun', need: 1, per: 2, levels: 80, zones: ['', '', '', '花样泡泡', '花样泡泡', '花样泡泡', '花样泡泡', '花样泡泡'] },
  { key: 'gold', name: '黄金矿工', sub: '甩钩子抓金子', cat: 'fun', need: 1, per: 3, levels: 50, zones: ['', '', '石头山', '老鼠洞', '藏宝洞'] },
  { key: 'brick2', name: '打砖块', sub: '接住球，打光砖', cat: 'fun', need: 1, per: 2, levels: 60, zones: ['', '', '拼图画', '拼图画', '拼图画', '对称花样'] },
  { key: 'slice', name: '切水果', sub: '切得越碎分越高', cat: 'fun', need: 1, per: 3, levels: 45, zones: ['', '', '排队来', '中间喷', '两边飞'] },
  { key: 'snake', name: '贪吃蛇', sub: '越吃越长别撞上', cat: 'fun', need: 1, per: 2, levels: 50, zones: ['', '', '四个房间', '柱子林', '回廊'] },
  { key: 'road', name: '过马路', sub: '躲车过河送小鸡', cat: 'fun', need: 1, per: 2, levels: 50, zones: ['', '', '大河', '铁路', '大路口'] },
  { key: 'box', name: '推箱子', sub: '推到发亮的圈上', cat: 'mind', need: 1, per: 3, levels: 60, zones: ['', '', '', '高屋子', '五个箱子', '大仓库'] },
  { key: 'link', name: '连连看', sub: '两个一样就连上', cat: 'mind', need: 1, per: 2, levels: 50, zones: ['', '', '摆图案', '摆图案', '摆图案'] },
  { key: 'match', name: '消消乐', sub: '三个一样就消', cat: 'mind', need: 1, per: 2, levels: 80, zones: ['', '', '', '冰图案', '冰图案', '冰图案', '冰图案', '冰图案'] },
  { key: 'sudoku', name: '数独', sub: '一行一列都不重', cat: 'mind', need: 1, per: 2, levels: 60 },
  { key: 'tower', name: '用心闯塔', sub: '打它值不值？先想好', cat: 'mind', need: 1, per: 1, levels: 15, page: 3, from: 7, rnd: true, keep: true, zones: ['地窖', '蘑菇洞', '冰洞', '岩浆温室', '月光城堡'] },
  { key: 'xq', name: '象棋', sub: '和学霸豆下一盘', cat: 'chess', need: 1, per: 1, levels: 5, two: true },
  { key: 'go', name: '围棋', sub: '先吃子，再围地', cat: 'chess', need: 1, per: 1, levels: 5, two: true },
  { key: 'five', name: '五子棋', sub: '先连成五个', cat: 'chess', need: 1, per: 1, levels: 5, two: true },
  { key: 'jungle', name: '斗兽棋', sub: '大吃小，鼠吃象', cat: 'chess', need: 1, per: 1, levels: 5, two: true },
];
export const GAME = Object.fromEntries(GAMES.map((g) => [g.key, g]));
// 摆不摆出来（12-28）：家长单独开、关过的听家长的；没动过的，默认名单里的、已经打开或正在解锁或玩过的都在
const SHOW = new Set(MINI_SHOW);
export function miniOn(k, p) { const set = S.settings(p.kid).miniSet[k]; return set != null ? !!set : SHOW.has(k) || S.derive(p.kid).testAll || p.real.has(k) || p.pick === k || (p.prog[k] || 0) > 0 || p.top[k] != null; }

// 能玩到第几关：过了的下一关；写了 from 的，三年级以上从那一关开始就都开着
export const topOf = (k, best = 0, grade = 0) => Math.min(GAME[k].levels, Math.max(best + 1, GAME[k].from && grade >= 3 ? GAME[k].from : 1));
export const isPass = (e) => e.type === 'lesson' && !e.raid && !e.side && !e.sprint && (e.total || 0) >= 5 && (e.correct || 0) >= LESSON.pass;
export function playState(kid = S.currentKid()) {
  const d = S.derive(kid); const open = new Set(); const prog = {}; const best = {}; const top = {}; const won = new Set(); let pick = null; let pass = 0; let used = 0; let idle = ['', 0];
  const give = (n) => { if (!pick) return; prog[pick] = Math.min(GAME[pick].need, (prog[pick] || 0) + n); if (prog[pick] >= GAME[pick].need) { open.add(pick); pick = null; } };
  const got = (day) => { if (day === d.day) pass++; if (pick) give(1); else idle = idle[0] === day ? [day, idle[1] + 1] : [day, 1]; }; // 还没挑游戏就先学了：今天的先记着，挑的时候算上
  for (const e of [...d.events].sort((a, b) => a.ts - b.ts)) {
    if (isPass(e)) { got(e.day); continue; }
    if (e.type !== 'rdup' || !String(e.key).startsWith('mg:')) continue; const [, act, g] = e.key.split(':');
    if (act === 'pass') got(e.day); else if (!GAME[g]) continue;
    else if (act === 'pick') { if (open.has(g)) continue; pick = g; if (idle[0] === e.day && idle[1]) { const n = idle[1]; idle = ['', 0]; give(n); } } else if (act === 'go') { if (e.day === d.day) used++; }
    else if (act === 'end') { if (e.win && !(e.two && GAME[g]?.cat === 'chess')) { best[g] = Math.max(best[g] || 0, e.lv || 0); if (e.day === d.day) won.add(g); } top[g] = Math.max(top[g] || 0, e.score || 0); }
  }
  const real = new Set(open); if (d.testAll) GAMES.forEach((g) => open.add(g.key));
  const cap = d.gateOpen ? DAY_MAX : PRE_MAX; const free = !!(d.testAll || isDev); const left = free ? 99 : Math.max(0, Math.min(pass, cap) - used);
  return { kid, open, real, prog, pick, best, top, won, left, used, cap, free, why: left ? '' : used >= DAY_MAX ? 'done' : used >= cap ? 'homework' : 'quiz' };
}
const add = (key, o, label) => S.addEvent({ type: 'rdup', key, ...o, label, sun: 0 });
// 新打开的记一笔，勋章按这个数（课堂里过关也会打开游戏，那边不管，进小游戏屋时补记）；体验包全解锁的不算
// 哪几关有大 Boss（GAMES 的 boss：每几关一个；每关末尾的小头目不算）；改了游戏里的出场规则要一起改，bg-rank 会对
export const bossOf = (g, lv) => !!GAME[g].boss && lv % GAME[g].boss === 0;
export function markOpen() { const p = playState(); const d = S.derive(p.kid); if (d.testAll) return; const had = new Set(d.events.filter((e) => e.type === 'rdup' && String(e.key).startsWith('mg:open:')).map((e) => e.key.slice(8))); for (const g of p.open) if (!had.has(g)) add(`mg:open:${g}`, {}, `小游戏屋：打开了${GAME[g].name}`); }
export const pickGame = (g) => add(`mg:pick:${g}`, {}, `小游戏屋：先解锁${GAME[g].name}`);
export const passSet = (r) => add('mg:pass', { correct: r.correct, total: r.total }, '小游戏屋：做完一组题');
export const goGame = (g, o = {}) => add(`mg:go:${g}`, o, `小游戏屋：玩${GAME[g].name}`);
// ---------- 排行榜（12-26，用户定的三张：开了几个、过了几关、占了几关）----------
// 占领：一关里分最高的人占着；分一样比谁用时短（t，秒；12-26 以前的记录没有，算最慢），还一样就先拿到的守住。只算过关的，两个人面对面下的不算
//   有装备的几个游戏（gear.js）：用自己的装备过的关只算过关，不算占领（记录带 gear: true）；抢占领时大家用同一套
const beats = (a, b) => !b || (a.s !== b.s ? a.s > b.s : a.t !== b.t ? a.t < b.t : a.ts < b.ts);
export function board() {
  const own = {}; const all = S.rankKids().map((k) => { const p = playState(k.id); return { id: k.id, name: k.nickname, real: p.real, prog: p.prog, rec: {}, fair: {}, per: {}, last: 0, open: p.real.size, lv: 0, flag: 0 }; });
  for (const k of all) for (const e of S.derive(k.id).events) { if (e.type !== 'rdup' || !/^mg:(end|go):/.test(e.key)) continue; const [, act, g] = e.key.split(':'); k.last = Math.max(k.last, e.ts); if (act !== 'end' || !e.win || e.two || !GAME[g]) continue; const id = `${g}:${e.lv}`; const r = { id: k.id, g, lv: e.lv, s: e.score || 0, t: e.t || Infinity, ts: e.ts }; if (beats(r, k.rec[id])) k.rec[id] = r; if (!e.gear && !e.seen && beats(r, k.fair[id])) k.fair[id] = r; }
  for (const k of all) for (const [id, r] of Object.entries(k.rec)) { k.lv++; (k.per[r.g] ||= { lv: 0, flag: 0 }).lv++; const f = k.fair[id]; if (f && beats(f, own[id])) own[id] = f; }
  for (const r of Object.values(own)) { const k = all.find((x) => x.id === r.id); k.flag++; k.per[r.g].flag++; }
  // 一个游戏里占的关最多的人（并列就没有）
  const king = {}; for (const { key } of GAMES) { const l = all.map((k) => [k.per[key]?.flag || 0, k.id]).sort((a, b) => b[0] - a[0]); if (l[0]?.[0] && l[0][0] !== l[1]?.[0]) king[key] = l[0][1]; }
  const rank = Object.fromEntries(['open', 'lv', 'flag'].map((f) => [f, all.map((k) => ({ id: k.id, name: k.name, n: k[f] })).sort((a, b) => b.n - a.n).map((r, i, l) => ({ ...r, place: l.findIndex((x) => x.n === r.n) + 1 }))]));
  return { kids: all, own, king, rank };
}
// 我上次玩过以后，被别人抢走的关
export function lost(B = board(), kid = S.currentKid()) { const me = B.kids.find((k) => k.id === kid); return me ? Object.keys(me.fair).map((id) => B.own[id]).filter((r) => r.id !== kid && r.ts > me.last).sort((a, b) => b.ts - a.ts) : []; }
const mmss = (t) => (t >= 60 ? `${Math.floor(t / 60)} 分 ${Math.round(t % 60)} 秒` : `${Math.round(t)} 秒`);
// 过了一关以后说一句：占领了、抢下来了，还是差多少
function sayOwn(g, lv, was, kid) {
  const B = board(); if (B.kids.length < 2) return null; const now = B.own[`${g}:${lv}`]; const mine = B.kids.find((k) => k.id === kid)?.fair[`${g}:${lv}`]; if (!now || !mine) return null; const w = `第 ${lv} ${GAME[g].cat === 'chess' ? '档' : '关'}`; const who = (id) => [...(S.kidName(id) || '')].slice(0, 5).join('');
  if (now.id === kid) return { mine: true, text: !was ? `占领了${w}！` : was.id !== kid ? `从${who(was.id)}手里抢下${w}！` : now.ts > was.ts ? `破了自己的纪录，${w}守住了` : `${w}还是你的` };
  const gap = now.s - mine.s; return { mine: false, text: gap > 0 ? `${w}是${who(now.id)}的，再多 ${gap + 1} 分就抢到` : Number.isFinite(now.t) ? `${w}是${who(now.id)}的，比 ${mmss(now.t)}更快就抢到` : `${w}还是${who(now.id)}的` };
}
const wonLv = (g, lv) => S.derive().events.some((e) => e.type === 'rdup' && e.key === `mg:end:${g}` && e.win && e.lv === lv);
// 一关的结果；返回 { sun 拿到几点阳光（第一次过这一关、棋类今天第一次赢）, own 占领的那句话 }
export function endGame(g, { lv, win, score = 0, two = false, t = 0, parts = 0, gear = false, b = '', star = 0, seen = false }) { // b、star、seen：造桥搭的桥、几颗星、看过最省的答案（不算占领）
  const st = playState(); const chess = GAME[g].cat === 'chess'; const sun = !win || (two && chess) ? 0 : chess ? (st.won.has(g) ? 0 : SUN_WIN) : (GAME[g].from ? !wonLv(g, lv) : lv > (st.best[g] || 0)) ? SUN_NEW : 0; // 从中间开始的，回头过前面的关也给
  const was = win && !two ? board().own[`${g}:${lv}`] : null; const kid = S.currentKid();
  add(`mg:end:${g}`, { lv, win: !!win, score: Math.round(score), ...(t ? { t: Math.round(t * 10) / 10 } : {}), ...(two ? { two: true } : {}), ...(parts ? { parts } : {}), ...(gear ? { gear: true } : {}), ...(win && b ? { b, star } : {}), ...(seen ? { seen: true } : {}) }, `${GAME[g].name}：${win ? '过了' : '没过'}第 ${lv} ${chess ? '档' : '关'}`);
  const give = S.gameSunOf(sun); if (give) S.addEvent({ type: 'bonus', kind: 'mg', label: chess ? `${GAME[g].name}：今天第一次赢` : `${GAME[g].name}：第一次过第 ${lv} 关`, sun: give });
  return { sun: give, own: win && !two ? (seen ? (S.rankKids().length > 1 ? { mine: false, text: '比最省的桥更省，才能占领' } : null) : gear ? (S.rankKids().length > 1 ? { mine: false, text: '想占领这一关，选「抢占领」再打' } : null) : sayOwn(g, lv, was, kid)) : null };
}
