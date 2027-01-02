// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 我的创作的「配方」（2026-12-29，方案第 5 步）：孩子点选的、AI 写了粘回来的、以后命令行传的，都要过这里才存得进去
//   四种：卡牌、一节课、皮肤（画法在 ../made.js）、游戏关卡（mk-level.js）
//   只有数据，没有代码：不认识的字段丢掉，字数、数字都有上限。只算数、不碰页面，Node 里也能跑（scripts/test-make.mjs）
//   check(k, x) → { w } 合格的配方，或者 { bad: [哪里不对，孩子看得懂的话] }
import { PARTS, GLOWS, TINTS, PART_MAX, PART_LIM } from '../../web/made.js';
import { level, levelTip, LG } from './mk-level.js';
export const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const long = (v) => String(v ?? '').trim().length;

// ---------- 卡牌 ----------
export const POWER = 14; // 三样点数加绝招，一共这么多
export const STATS = [['hp', '血量', '挨得住打'], ['atk', '力气', '每一下打得更疼'], ['spd', '速度', '出手更快，绝招也攒得快']];
export const MOVES = { // 名字、花几点、说明、哪一类（画什么）
  heavy: ['大力一击', 2, '狠狠打一个', 'one'], split: ['连着发射', 3, '一口气打 6 下，打到谁算谁', 'many'], rain: ['下石头雨', 3, '对面每个都挨一下', 'all'], burn: ['点着了', 2, '打中一个，接着烧 4 秒', 'one'], freeze: ['定住', 2, '打一下，让它 3 秒不能动', 'one'],
  suck: ['吸能量', 3, '打一个，自己回血', 'one'], heal: ['加油歌', 3, '三个伙伴都回血', 'us'], shield: ['大盾牌', 2, '三个伙伴都套上护盾', 'us'], rage: ['加把劲', 2, '自己 7 秒里出手快一倍', 'me'], taunt: ['看我的', 2, '6 秒里都来打它，它少受一半伤', 'me'],
};
export const EL = { fire: '火', ice: '冰', poison: '毒', thunder: '电', light: '光', earth: '土' };
export const BEAT = { fire: 'poison', poison: 'earth', earth: 'thunder', thunder: 'ice', ice: 'fire', light: '' }; // 谁克谁，打得更疼；光不克别人也不被克
export const spent = (w) => STATS.reduce((a, [k]) => a + (Number(w[k]) || 0), 0) + (MOVES[w.move]?.[1] || 0);
const keyOf = (map, v) => (Object.prototype.hasOwnProperty.call(map, v) ? v : Object.keys(map).find((k) => (Array.isArray(map[k]) ? map[k][0] : map[k]) === String(v ?? '').trim()));

// plants：{ 植物编号: 名字 }，这个孩子能用的
function card(x, plants) {
  const bad = []; const name = str(x.name, 8); if (!name) bad.push('卡牌还没有名字'); else if (long(x.name) > 8) bad.push('名字最多 8 个字');
  const plant = keyOf(plants, x.plant); if (!plant) bad.push(x.plant ? `外形「${str(x.plant, 12)}」不在你的伙伴里` : '还没选外形');
  const el = keyOf(EL, x.el); if (!el) bad.push('属性要从火、冰、毒、电、光、土里选一个'); const move = keyOf(MOVES, x.move); if (!move) bad.push('绝招要从表里选一个');
  const w = { name, plant, el, move }; for (const [k, n] of STATS) { const v = Number(x[k]); w[k] = v; if (!Number.isInteger(v) || v < 1 || v > 8) bad.push(`${n}要写 1 到 8 的整数`); }
  if (!bad.length && spent(w) > POWER) bad.push(`加起来用了 ${spent(w)} 点，最多 ${POWER} 点`);
  const L = Array.isArray(x.lines) ? x.lines : []; w.lines = [str(L[0], 16), str(L[1], 16)]; if (L.some((t) => long(t) > 16)) bad.push('台词一句最多 16 个字');
  if (x.look) { const r = look({ ...x.look, plant }); if (r.bad) bad.push(...r.bad); else if (r.w.parts.length || r.w.glow || r.w.tint !== 't0') w.look = r.w; } // 穿着自己做的皮肤：把样子抄一份进来，以后皮肤改了、删了，这张卡不变
  return bad.length ? { bad } : { w };
}

// ---------- 皮肤：换颜色 + 配件 + 特效 ----------
export const SKIN_NAME = 8;
function look(x) {
  const bad = []; const tint = keyOf(TINTS, x.tint || 't0'); if (!tint) bad.push('颜色要从表里选一个'); const glow = x.glow && x.glow !== '没有' ? keyOf(GLOWS, x.glow) : ''; if (glow === undefined) bad.push('特效要从表里选一个'); const l = Array.isArray(x.parts) ? x.parts : []; if (l.length > PART_MAX) bad.push(`配件最多 ${PART_MAX} 样`);
  const parts = l.slice(0, PART_MAX).map((q) => { const p = keyOf(PARTS, typeof q === 'string' ? q : q?.p); if (!p) { bad.push(`没有「${str(typeof q === 'string' ? q : q?.p, 8)}」这样配件`); return null; } const d = PARTS[p][3]; const n = (v, k, f) => { const [a, b] = PART_LIM[k]; const y = v === undefined || v === null || v === '' ? f : Number(v); return Number.isFinite(y) ? Math.round(Math.max(a, Math.min(b, y)) * 1000) / 1000 : f; }; return { p, x: n(q.x, 'x', d[0]), y: n(q.y, 'y', d[1]), s: n(q.s, 's', d[2]), r: Math.round(n(q.r, 'r', 0)), ...(q.f ? { f: 1 } : {}), ...((q.b ?? PARTS[p][4]) ? { b: 1 } : {}) }; }).filter(Boolean);
  return bad.length ? { bad } : { w: { tint, glow, parts } };
}
export const checkLook = look;
function skin(x, plants) {
  const bad = []; const name = str(x.name, SKIN_NAME); if (!name) bad.push('皮肤还没有名字'); else if (long(x.name) > SKIN_NAME) bad.push(`名字最多 ${SKIN_NAME} 个字`); const plant = keyOf(plants, x.plant); if (!plant) bad.push(x.plant ? `「${str(x.plant, 12)}」不在你的伙伴里` : '还没选给谁穿');
  const r = look(x); if (r.bad) return { bad: [...bad, ...r.bad] }; if (!r.w.parts.length && !r.w.glow && r.w.tint === 't0') bad.push('还没有改样子：换个颜色，或者戴一样东西'); return bad.length ? { bad } : { w: { name, plant, ...r.w } };
}

// ---------- 一节课 ----------
export const SUBJ = { math: '数学', eng: '英语', chn: '语文', curio: '好奇' };
export const LIM = { title: 14, t: 80, q: 80, opt: 16, hint: 50, why: 60, end: 40, cards: 4, qs: 10, qMin: 2 };
const okN = (n, k, lo, hi) => n.length === k && n.every((v) => Number.isInteger(v) && v >= lo && v <= hi);
// 图：n 是数，t 是字。img 是贴图，从 STICK 里选
export const STICK = ['pea', 'nut', 'sunflower', 'star', 'broom'];
export const PICS = {
  dots: ['一排排的点', (n) => okN(n, 2, 1, 12)], clock: ['钟面', (n) => okN(n, 2, 0, 59) && n[0] >= 1 && n[0] <= 12], rect: ['长方形', (n, t) => okN(n, 2, 1, 9999) && t.length === 1],
  bar: ['线段图', (n, t) => n.length >= 1 && n.length <= 4 && okN(n, n.length, 0, 99999) && n.some((v) => v > 0) && t.length === n.length], angle: ['角', (n) => okN(n, 1, 1, 180)], vert: ['竖式', (n, t) => okN(n, 2, 0, 99999) && ['+', '-', '×', '÷'].includes(t[0])], img: ['贴图', (n, t) => okN(n, 1, 1, 10) && STICK.includes(t[0])],
};
function pic(x) {
  if (!x || typeof x !== 'object' || !x.k || x.k === 'none') return null; const n = (Array.isArray(x.n) ? x.n : []).map(Number); const t = (Array.isArray(x.t) ? x.t : []).map((v) => str(v, 6)); if (!Object.prototype.hasOwnProperty.call(PICS, x.k) || !PICS[x.k][1](n, t)) return false;
  const hide = (Array.isArray(x.hide) ? x.hide : []).filter((i) => Number.isInteger(i) && i >= 0 && i < n.length); return { k: x.k, n, t, ...(hide.length ? { hide } : {}) };
}
// 只认 + − × ÷ 和括号；看不懂返回 null。和服务器 ask-recipe.js 的 calc 是同一套规矩，test-make.mjs 会拿同样的算式两边对
export function calc(text) {
  const s = String(text ?? '').normalize('NFKC').replace(/[×xX*·]/g, '*').replace(/[÷/:]/g, '/').replace(/[−–—]/g, '-').replace(/\s/g, ''); if (!s || s.length > 80 || /[^\d.+\-*/()]/.test(s)) return null; let i = 0; const no = () => { throw new Error('看不懂'); };
  const atom = () => { if (s[i] === '-') { i++; return -atom(); } if (s[i] === '(') { i++; const v = sum(); if (s[i++] !== ')') no(); return v; } const m = /^\d{1,9}(\.\d{1,6})?/.exec(s.slice(i)); if (!m) no(); i += m[0].length; return Number(m[0]); };
  const mul = () => { let v = atom(); while (s[i] === '*' || s[i] === '/') { const op = s[i++]; const w = atom(); if (op === '/' && !w) no(); v = op === '*' ? v * w : v / w; } return v; };
  const sum = () => { let v = mul(); while (s[i] === '+' || s[i] === '-') { const op = s[i++]; const w = mul(); v = op === '+' ? v + w : v - w; } return v; };
  try { const v = sum(); return i === s.length ? Math.round(v * 1e6) / 1e6 : null; } catch { return null; }
}
const near = (a, b) => Math.abs(a - b) < 1e-6; const numsIn = (s) => (String(s).normalize('NFKC').match(/\d+(\.\d+)?/g) || []).map(Number);
// 题里写着「24 + 38 = ？」这样的，直接算一遍
export function sumIn(q) { const m = /((?:[\d.()（）]+\s*[+\-−–×xX*÷/]\s*)+[\d.()（）]+)\s*[=＝]\s*(?:[?？_＿（(]|$|几|多少)/.exec(String(q).replace(/（/g, '(').replace(/）/g, ')')); return m ? calc(m[1]) : null; }

function question(x, at) {
  const no = (t) => ({ bad: `${at}${t}` }); if (!x || typeof x !== 'object') return no('没有内容'); const q = str(x.q, LIM.q); if (!q) return no('还没写题目'); if (long(x.q) > LIM.q) return no(`题目最多 ${LIM.q} 个字`);
  const o = { type: x.type, q, hint: str(x.hint, LIM.hint), why: str(x.why, LIM.why) }; let a = str(x.a, 24);
  if (x.type === 'num') { a = a.replace(/,/g, ''); if (!/^\d{1,8}(\.\d{1,4})?$/.test(a)) return no('的答案要写一个数'); o.a = Number(a); const v = sumIn(q); if (v !== null && !near(v, o.a)) return no(`的答案写的是 ${o.a}，算出来是 ${v}`); }
  else if (x.type === 'tf') { o.a = /^(对|正确|√|是|true)/i.test(a) ? '对' : /^(错|不|×|否|false)/i.test(a) ? '错' : ''; if (!o.a) return no('要选「对」还是「错」'); o.opts = ['对', '错']; }
  else if (x.type === 'choice') {
    const l = (Array.isArray(x.opts) ? x.opts : []).map((v) => str(v, 40)).filter(Boolean); if (l.some((v) => v.length > LIM.opt)) return no(`的选项最多 ${LIM.opt} 个字`); const opts = [...new Set(l)]; if (opts.length !== l.length) return no('有两个一样的选项'); if (!opts.includes(a)) opts.unshift(a); if (!a) return no('还没写对的答案'); if (opts.length < 2) return no('至少要有一个错的选项'); if (opts.length > 4) return no('最多 4 个选项'); o.a = a; o.opts = opts;
    const v = sumIn(q); if (v !== null && /^\d+(\.\d+)?$/.test(a) && !near(v, Number(a))) return no(`的答案写的是 ${a}，算出来是 ${v}`);
  } else return no('要选一种题型：填数、选一选、对还是错');
  if (!o.hint) return no('还没写提示：选错了，你会怎么提醒 TA？');
  if (typeof o.a === 'number' ? !numsIn(q).some((v) => near(v, o.a)) && numsIn(o.hint).some((v) => near(v, o.a)) : x.type === 'choice' && o.a.length > 1 && o.hint.includes(o.a)) return no('的提示把答案说出来了');
  const p = pic(x.pic); if (p === false) return no('的图不对'); if (p) o.pic = p; return { o };
}
function lesson(x) {
  const bad = []; const title = str(x.title, LIM.title); if (!title) bad.push('这节课还没有名字'); else if (long(x.title) > LIM.title) bad.push(`名字最多 ${LIM.title} 个字`); const subj = keyOf(SUBJ, x.subj) || 'curio'; const cards = []; const qs = [];
  (Array.isArray(x.cards) ? x.cards : []).forEach((c, i) => { const t = str(c?.t, LIM.t); const p = pic(c?.pic); if (long(c?.t) > LIM.t) bad.push(`第 ${i + 1} 段讲解最多 ${LIM.t} 个字`); if (p === false) bad.push(`第 ${i + 1} 段讲解的图不对`); if (t || p) cards.push({ t, ...(p ? { pic: p } : {}) }); }); if (cards.length > LIM.cards) bad.push(`讲解最多 ${LIM.cards} 段`);
  const list = Array.isArray(x.qs) ? x.qs : []; if (list.length < LIM.qMin) bad.push(`至少出 ${LIM.qMin} 道题`); if (list.length > LIM.qs) bad.push(`最多 ${LIM.qs} 道题`); list.slice(0, LIM.qs).forEach((q, i) => { const r = question(q, `第 ${i + 1} 题`); if (r.bad) bad.push(r.bad); else qs.push(r.o); });
  if (long(x.end) > LIM.end) bad.push(`最后一句最多 ${LIM.end} 个字`); return bad.length ? { bad } : { w: { title, subj, cards, qs, end: str(x.end, LIM.end) } };
}
export const checkPic = pic; // null 没有图，false 画不出来
export const checkQ = (x) => question(x, '这道题');
export function check(k, x, { plants = {} } = {}) { if (!x || typeof x !== 'object' || Array.isArray(x)) return { bad: ['没有内容'] }; return k === 'card' ? card(x, plants) : k === 'lesson' ? lesson(x) : k === 'skin' ? skin(x, plants) : k === 'level' ? level(x) : { bad: ['不认识这种作品'] }; }
export const nameOf = (x) => x.w.name || x.w.title;

// 拍题讲解讲过的一道题 → 一节课：每一步变成一道题，再加一道同类题
export function fromAsk(raw, r) {
  const q = (s) => ({ type: s.type, q: str(s.q, LIM.q), a: s.a, opts: s.opts, hint: str(s.hint || r.end || '再想一想，先算什么', LIM.hint), why: str(s.show || s.why, LIM.why), ...(s.pic ? { pic: s.pic } : {}) });
  return { title: str(r.point && r.point !== '没分类' ? r.point : '一道有意思的题', LIM.title), subj: 'math', cards: [{ t: str(raw, LIM.t) }], qs: [...r.steps, ...(r.similar || []).slice(0, 1)].map(q).filter((x) => !checkQ(x).bad), end: str(r.end, LIM.end) };
}

// ---------- 找 AI 帮忙：给它看的说明，和它写回来的东西 ----------
const WANT = { card: ['帮我想一张有意思的卡牌', '一张卡牌'], lesson: ['帮我出一节有意思的课', '一节小课'], skin: ['帮我给一株植物打扮一下', '一件植物皮肤'], level: ['帮我做一关好玩的', '一关游戏地图'] };
export function prompt(k, idea, { plants = {}, grade = 4, old = null, game = 'box' } = {}) {
  const want = str(idea, 200) || WANT[k][0]; const head = `你在帮一个小学 ${grade} 年级的孩子给自家的小游戏做${WANT[k][1]}。\n孩子的想法：${want}\n${old ? `现在是这样，在它上面改：${JSON.stringify(old)}\n` : ''}\n只回一段 JSON，前后不要别的话。内容要适合小学生，用中文，不要真人的名字。\n`;
  if (k === 'card') return `${head}\n格式：{"name":"名字","plant":"外形","el":"属性","hp":4,"atk":4,"spd":4,"move":"绝招","lines":["出场说的话","放绝招说的话"]}\n- name 最多 8 个字；lines 每句最多 16 个字\n- plant 只能从这里选：${Object.values(plants).join('、')}\n- el 只能是：${Object.values(EL).join('、')}\n- hp、atk、spd 是血量、力气、速度，都是 1 到 8 的整数\n- move 只能从这里选（括号里是要花的点数）：${Object.values(MOVES).map((m) => `${m[0]}（${m[1]} 点，${m[2]}）`).join('、')}\n- hp + atk + spd + 绝招的点数，加起来不能超过 ${POWER}`;
  if (k === 'level') return head + levelTip(old?.game || game);
  if (k === 'skin') return `${head}\n格式：{"name":"名字","plant":"给谁穿","tint":"原来的","glow":"没有","parts":[{"p":"草帽","x":0.5,"y":0.2,"s":0.44,"r":0}]}\n- name 最多 ${SKIN_NAME} 个字；plant 只能从这里选：${Object.values(plants).join('、')}\n- tint 是整株换颜色，只能是：${Object.values(TINTS).map((t) => t[0]).join('、')}（植物原来多半是绿的，转几度就是色相转几度）\n- glow 是身后一圈特效，只能是：没有、${Object.values(GLOWS).map((t) => t[0]).join('、')}\n- parts 是配件，最多 ${PART_MAX} 样，p 只能从这里选：${Object.values(PARTS).map((t) => t[0]).join('、')}\n- x、y 是配件中心在哪儿（0 到 1，左上角是 0,0，植物的脸大约在 0.5,0.45），s 是多宽（0.1 到 0.95），r 是转几度。x、y、s、r 不写就放在平常的位置`;
  return `${head}\n格式：{"title":"名字","subj":"数学","cards":[{"t":"讲解","pic":{"k":"dots","n":[3,4],"t":[]}}],"qs":[{"type":"num","q":"题目","a":"12","hint":"选错了怎么提醒","why":"为什么"},{"type":"choice","q":"题目","a":"对的","opts":["对的","错的","错的"],"hint":"…","why":"…"},{"type":"tf","q":"一句话","a":"对","hint":"…","why":"…"}],"end":"最后一句话"}\n- title 最多 ${LIM.title} 个字；subj 只能是：${Object.values(SUBJ).join('、')}\n- cards 是先讲一讲，0 到 ${LIM.cards} 段，每段最多 ${LIM.t} 个字\n- qs 出 ${LIM.qMin} 到 ${LIM.qs} 道题：num 填数，choice 选一选（2 到 4 个选项，每个最多 ${LIM.opt} 个字，a 要和其中一个一模一样），tf 对还是错\n- hint 最多 ${LIM.hint} 个字，只提醒怎么想，不能说出答案；why 最多 ${LIM.why} 个字；end 最多 ${LIM.end} 个字\n- pic 可以不要。要的话只有这几种：dots 几行几个点 n:[行,个]；clock 钟面 n:[时,分]；rect 长方形 n:[长,宽] t:["厘米"]；bar 线段图 n:[12,36] t:["小明","小红"]；angle 角 n:[60]；vert 竖式 n:[24,38] t:["+"]\n- 每道题的答案你自己先算两遍`;
}
// AI 常常在前后加话、加 \`\`\`；把里面那段 JSON 挑出来
export function parse(text) {
  const s = String(text ?? '').replace(/[\u200b\ufeff]/g, ''); const a = s.indexOf('{'); const b = s.lastIndexOf('}'); if (a < 0 || b <= a) return null; const body = s.slice(a, b + 1);
  for (const t of [body, body.replace(/[“”]/g, '"').replace(/，(?=\s*")/g, ',').replace(/：(?=\s*["[{\d])/g, ':').replace(/,(?=\s*[}\]])/g, '')]) try { const o = JSON.parse(t); if (o && typeof o === 'object') return o; } catch { /* 换一种再试 */ }
  return null;
}
export const kindOf = (o) => (o && o.rows ? 'level' : o && (o.qs || o.title) ? 'lesson' : o && (o.parts || o.tint) && !o.move ? 'skin' : o && (o.move || o.atk) ? 'card' : '');
