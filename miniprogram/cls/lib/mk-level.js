// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 我的创作里的「游戏关卡」（2026-12-29，方案第 5 步第二次）：四个小游戏的地图，孩子一格一格画。只算数，Node 里也能跑（scripts/test-make.mjs）
//   关是几行字，一个字一格；check 查摆得对不对，build 变成游戏认得的地图（play/ 里四个游戏的 make 收 opt.map）
//   查不出来的（这一关到底过不过得去）靠一条规矩：做的人自己先过一次，才能请爸妈看（make-log.mjs 的 clear）
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const LV_NAME = 10;
// 每个游戏：名字、地图多大、一格能放什么（第一样是空的）[字, 图, 名字]、大王
export const LG = {
  box: { name: '推箱子', sub: '把箱子都推到圈里', w: 8, h: 9, cells: [['_', '', '空地'], ['#', 'wall', '石墙'], ['$', 'box', '箱子'], ['.', 'goal', '圈'], ['@', 'nut', '小坚果'], ['*', 'boxon', '已到位']] },
  pac: { name: '豆园迷宫', sub: '吃光豆子躲小虫', w: 8, h: 17, cells: [['.', 'bean', '豆子'], ['#', 'hedge', '树篱'], ['o', 'gold', '金豆']], kings: ['瓢虫大王', '毛毛虫大王', '飞蛾大王', '独角仙大王', '暗夜虫王'] },
  mush: { name: '蘑菇跑跑', sub: '跑、跳、踩小怪', w: 0, h: 6, wide: [30, 45, 60], cells: [['_', '', '空的'], ['b', 'brick', '木箱'], ['l', 'leaf', '太阳箱'], ['m', 'leafm', '药水箱'], ['s', 'sun', '小太阳'], ['0', 'k0', '木桶虫'], ['1', 'k1', '核桃怪'], ['2', 'k2', '飞茄子'], ['p', 'stump', '树桩'], ['q', 'stumpk', '仙人掌'], ['~', 'pit', '坑']], kings: ['蜗牛大王', '枕头大王', '弯角大王', '荆棘女王', '玉石龙'] },
  tank: { name: '花盆守卫队', sub: '守住花盆', w: 12, h: 12, cells: [['_', '', '空地'], ['#', 'tbrick', '砖墙'], ['i', 'ice', '冰墙'], ['g', 'bush', '草丛'], ['w', 'water', '水']], kings: ['灶台大王', '叉子大王', '铅笔盒大王', '收音机大王', '冰淇淋大王', '床单大王'], foes: { e1: '水果车', e2: '跑鞋车', e3: '保险柜车', e4: '扫把车' } },
};
export const FOE_N = { pac: [1, 4, 3], tank: [4, 14, 8] }; // 最少、最多、一开始几个
const at = (rows, x, y) => rows[y]?.[x]; const set = (rows, x, y, c) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
const flood = (sx, sy, go) => { const s = new Set([`${sx},${sy}`]); const q = [[sx, sy]]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const k = `${x + a},${y + b}`; if (!s.has(k) && go(x + a, y + b)) { s.add(k); q.push([x + a, y + b]); } } } return s; };

// ---------- 固定的格子：画不上去，画错了也会被改回来 ----------
export function lock(g, x, y, w = 0) {
  if (g === 'pac') { if (y === 7 && (x === 0 || x > 4)) return '.'; if (x === 7 && y === 13) return '.'; return y === 0 || y === 16 || x === 0 ? '#' : ''; } // 四周是树篱，中间是小虫的家，两边通着
  if (g === 'tank') return (y < 2 && [0, 1, 5, 6, 10, 11].includes(x)) || (y === 10 && x > 2 && x < 9) || (y === 11 && x > 1 && x < 10) ? '_' : '';
  if (g === 'mush') return x < 4 || x > w - 3 ? (y === 5 ? '=' : '_') : ''; // 开头四格、最后两格是平地
  return '';
}
// ---------- 现成的几张：照着改比从空白开始容易 ----------
const wideRows = (n, put) => { const r = Array.from({ length: 6 }, (_, y) => (y === 5 ? '=' : '_').repeat(n)); for (const [x, h, c] of put) set(r, x, h ? 5 - h : 5, c); return r; };
export const START = {
  box: [['空白', ['________', '________', '________', '________', '________', '________', '________', '________', '________']],
    ['小房间', ['########', '#______#', '#_$__._#', '#_@____#', '#__$_._#', '########', '########', '########', '########']],
    ['三个箱子', ['########', '#__#___#', '#___$_.#', '##_#.#_#', '#_$_@__#', '#_#__$_#', '#__.___#', '########', '########']]],
  pac: [['空旷的', Array.from({ length: 17 }, (_, y) => (y === 0 || y === 16 ? '########' : y % 2 ? '#.......' : '#.##.##.'))],
    ['弯弯绕', ['########', '#......#', '#o##.#..', '#.#..#.#', '#...##..', '###..#.#', '#...#...', '..#.....', '#.#.##.#', '#...#...', '#.#...#.', '#.#.#.#.', '#...#...', '#o#...#.', '#.###.#.', '#.......', '########']]],
  mush: [['平平的', wideRows(30, [])], ['热闹的', wideRows(45, [[7, 4, 'm'], [8, 4, 'b'], [9, 4, 'l'], [11, 1, '0'], [14, 0, '~'], [15, 0, '~'], [14, 2, 's'], [15, 2, 's'], [19, 2, 'p'], [23, 1, '1'], [26, 1, 'b'], [27, 1, 'b'], [27, 2, 'b'], [28, 3, 's'], [31, 0, '~'], [32, 0, '~'], [33, 0, '~'], [32, 3, 's'], [36, 2, 'q'], [40, 1, '0']])]],
  tank: [['空地', Array.from({ length: 12 }, () => '_'.repeat(12))], ['小镇', ['__#__##__#__', '__#______#__', '_##_#__#_##_', '____#gg#____', '##_#____#_##', '__g__ii__g__', '#_##____##_#', '__#__##__#__', 'g_#_#__#_#_g', 'g____gg____g', '_#________#_', '____________']]],
};
export function blank(g, i = 1, name = '') {
  const w = { name, game: g, rows: START[g][Math.min(i, START[g].length - 1)][1].slice() }; if (LG[g].kings) w.king = 0; if (FOE_N[g]) w.n = FOE_N[g][2]; if (g === 'tank') w.kinds = ['e1', 'e2']; return fix(w);
}
// 固定的格子改回来（现成的图、AI 写的都过一遍）
export function fix(w) { const W = w.rows[0].length; w.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = lock(w.game, x, y, W); if (c && !(w.game === 'pac' && c === '.' && r[x] === '.')) set(w.rows, x, y, c); } }); return w; }
// 画一格：c 是哪个字。推箱子的小坚果只有一个；树桩占两格宽、底下是空的；坑画在地面那一行
export function paint(w, x, y, c) {
  const g = w.game; const R = w.rows; const W = R[0].length; if (g === 'pac' && x > 7) x = 14 - x; if (y < 0 || y >= R.length || x < 0 || x >= W) return false;
  if (g === 'mush') {
    if (c === '~') { if (lock(g, x, 5, W)) return false; y = 5; for (let h = 1; h < 4; h++) for (const a of [x, x - 1]) if ('pq'.includes(at(R, a, 5 - h) || ' ')) set(R, a, 5 - h, '_'); } else if (y === 5) { if (c !== '_') y = 4; else { if (R[5][x] === '=') return false; c = '='; } }
    if (lock(g, x, y, W)) return false; if (c === 'p' || c === 'q') { if (y < 2) y = 2; if (lock(g, x + 1, y, W)) return false; for (let a = x - 1; a <= x + 1; a++) for (let b = 0; b < 5; b++) { const v = at(R, a, b); if (a < x ? 'pq'.includes(v) : b >= y || 'pq'.includes(v)) set(R, a, b, '_'); } for (const a of [x, x + 1]) set(R, a, 5, '='); }
    else if (y < 5 && c !== '_') for (const a of [x, x - 1]) for (let b = 0; b <= y; b++) if ('pq'.includes(at(R, a, b))) set(R, a, b, '_'); // 画在树桩身上：树桩让开
  }
  if (lock(g, x, y, W) || R[y][x] === c) return false;
  if (g === 'box' && c === '@') R.forEach((r, b) => { R[b] = r.replace(/[@+]/g, '_'); });
  if (g === 'pac' && c === 'o' && golds(R).length + (x === 7 ? 1 : 2) > 4) return false;
  set(R, x, y, c); return true;
}
const golds = (rows) => { const l = []; rows.forEach((r, y) => { for (let x = 0; x < 15; x++) if (r[x > 7 ? 14 - x : x] === 'o') l.push([x, y]); }); return l; };

// ---------- 查一遍 ----------
export function level(x) {
  const bad = []; const g = Object.prototype.hasOwnProperty.call(LG, x.game) ? x.game : Object.keys(LG).find((k) => LG[k].name === String(x.game ?? '').trim()); if (!g) return { bad: ['要选一个游戏：推箱子、豆园迷宫、蘑菇跑跑、花盆守卫队'] }; const G = LG[g];
  const name = str(x.name, LV_NAME); if (!name) bad.push('这一关还没有名字'); else if (String(x.name).trim().length > LV_NAME) bad.push(`名字最多 ${LV_NAME} 个字`);
  const rows = (Array.isArray(x.rows) ? x.rows : []).map((r) => String(r ?? '').replace(/ /g, '_')); if (rows.length !== G.h) return { bad: [...bad, `地图要 ${G.h} 行，现在是 ${rows.length} 行`] }; const W = G.w || rows[0].length; if (!G.w && !G.wide.includes(W)) return { bad: [...bad, `每行要 ${G.wide.join('、')} 格，现在是 ${W} 格`] };
  const okC = new Set([...G.cells.map((c) => c[0]), ...(g === 'mush' ? ['='] : []), ...(g === 'box' ? ['+'] : [])]); for (let y = 0; y < G.h; y++) { if (rows[y].length !== W) return { bad: [...bad, `第 ${y + 1} 行要 ${W} 格，现在是 ${rows[y].length} 格`] }; const c = [...rows[y]].find((v) => !okC.has(v)); if (c) return { bad: [...bad, `第 ${y + 1} 行有不认识的「${str(c, 1) || '？'}」`] }; }
  const w = fix({ name, game: g, rows }); const int = (v, a, b, d) => { const n = Number(v ?? d); return Number.isInteger(n) && n >= a && n <= b ? n : null; };
  if (G.kings) { w.king = int(x.king, 0, G.kings.length, 0); if (w.king === null) bad.push(`大王写 0 到 ${G.kings.length}，0 是没有`); } if (FOE_N[g]) { const [a, b, d] = FOE_N[g]; w.n = int(x.n, a, b, d); if (w.n === null) bad.push(`怪要 ${a} 到 ${b} 个`); }
  const all = rows.join(''); const n = (re) => (all.match(re) || []).length;
  if (g === 'box') { const me = n(/[@+]/g); const b = n(/[$*]/g); const c = n(/[.*+]/g); if (me !== 1) bad.push(me ? '小坚果只能有一个' : '还没放小坚果'); if (!n(/\$/g)) bad.push('至少要有一个箱子等着推'); else if (b !== c) bad.push(`有 ${b} 个箱子、${c} 个圈，要一样多`); const wall = (p, q) => { const v = at(rows, p, q); return v === undefined || v === '#'; }; rows.forEach((r, q) => [...r].forEach((v, p) => { if (v === '$' && (wall(p - 1, q) || wall(p + 1, q)) && (wall(p, q - 1) || wall(p, q + 1))) bad.push(`第 ${q + 1} 行第 ${p + 1} 格的箱子在墙角，推不出来`); })); }
  if (g === 'pac') { const c = (p) => (p > 7 ? 14 - p : p); const go = (p, q) => q >= 0 && q < 17 && p >= 0 && p < 15 && rows[q][c(p)] !== '#'; const s = flood(7, 13, go); let out = 0; let open = 0; for (let q = 0; q < 17; q++) for (let p = 0; p < 15; p++) if (go(p, q)) { open++; if (!s.has(`${p},${q}`)) out++; } if (out) bad.push(`有 ${out} 格被树篱围住了，走不进去`); if (open < 40) bad.push('路太少了，再多开几条'); const gl = golds(rows).length; if (gl > 4) bad.push('金豆最多 4 颗（左右各两颗）'); if (w.king && !gl) bad.push('有虫王就要放金豆，不然咬不动它'); if (w.king && !/[.o]/.test(rows[1])) bad.push('有虫王的时候，最上面一行要留一格路给它出来'); }
  if (g === 'mush') { const f = n(/[012q]/g); if (f > 24) bad.push(`怪有 ${f} 个，最多 24 个`); if (/~{7,}/.test(rows[5])) bad.push('有一个坑太宽了，最多 6 格'); rows.forEach((r, y) => [...r].forEach((v, p) => { if (!'pq'.includes(v)) return; const h = 5 - y; if (h > 3 || h < 1 || p + 1 >= W || rows[5][p] === '~' || rows[5][p + 1] === '~' || Array.from({ length: h }, (_, i) => i).some((i) => at(rows, p + 1, 4 - i) !== '_' || (4 - i > y && at(rows, p, 4 - i) !== '_'))) bad.push(`第 ${p + 1} 格的树桩：最高 3 格，要站在平地上，占两格宽，身子里不能有别的`); })); }
  if (g === 'tank') { const k = (Array.isArray(x.kinds) ? x.kinds : ['e1']).filter((v) => Object.prototype.hasOwnProperty.call(G.foes, v)); w.kinds = [...new Set(k)]; if (!w.kinds.length) bad.push('至少选一种怪物坦克'); const go = (p, q) => p >= 0 && q >= 0 && p < 12 && q < 12 && !'iw'.includes(rows[q][p]); const s = flood(5, 0, go); if (!['0,0', '11,0', '4,11', '7,11'].every((c) => s.has(c))) bad.push('水或者冰墙把路堵死了，怪物过不来'); }
  return bad.length ? { bad: [...new Set(bad)] } : { w };
}

// ---------- 变成游戏的地图。每局都新做一份（打的时候会改） ----------
// lv 是借哪一关的难度：大王是第几个、怪多快，都跟着它走
export const lvOf = (w) => (w.game === 'pac' ? (w.king ? w.king * 10 : 8) : w.game === 'mush' ? (w.king ? w.king * 10 : 15) : w.game === 'tank' ? (w.king ? w.king * 5 : 12) : 15);
export function build(w) {
  const { rows } = w;
  if (w.game === 'box') return { rows: ['#'.repeat(10), ...rows.map((r) => `#${r.replace(/_/g, ' ')}#`), '#'.repeat(10)], par: 0 };
  if (w.game === 'pac') return { m: rows.map((r) => Array.from({ length: 15 }, (_, x) => (r[x > 7 ? 14 - x : x] === '#' ? 1 : 0))), golds: golds(rows), n: w.n };
  if (w.game === 'tank') { const m = Array.from({ length: 24 }, (_, y) => Array.from({ length: 24 }, (_x, x) => ({ '#': 1, i: 2, g: 3, w: 4 })[rows[y >> 1][x >> 1]] || 0)); for (let y = 21; y < 24; y++) for (let x = 10; x < 14; x++) if (y === 21 || x === 10 || x === 13) m[y][x] = 1; return { m, n: w.n, kinds: w.kinds, boss: !!w.king }; }
  const S = 36; const T = (n) => n * S; const W = rows[0].length; const sol = []; const foes = []; const coins = []; const save = [80]; let g0 = -1; let last = 2;
  for (let x = 0; x <= W; x++) { const land = x < W && rows[5][x] !== '~'; if (land && g0 < 0) g0 = x; if (!land && g0 >= 0) { if (x < W) sol.push({ x: T(g0), y: 0, w: T(x - g0), h: 400, k: 'g' }); else break; g0 = -1; } if (land && x > 4 && rows[4][x] === '_' && rows[3][x] === '_' && !'pq'.includes(rows[4][x - 1] + rows[3][x - 1]) && (rows[5][x - 1] === '~' || x - last > 8)) { save.push(T(x) + 18); last = x; } }
  const foe = (k, x, y, up) => foes.push({ k, x, y, x0: x, ...(up ? { y0: y } : {}), vx: 0, vy: 0, w: [34, 32, 30, 32][k], h: [34, 32, 30, 44][k], f: -1, t: x % 2000 });
  for (let y = 0; y < 5; y++) for (let x = 0; x < W; x++) { const c = rows[y][x]; const h = 5 - y; if ('blm'.includes(c)) sol.push({ x: T(x), y: -T(h), w: S, h: S, k: c === 'b' ? 'b' : 'l', it: c === 'm' ? 'big' : 'sun' }); else if (c === 's') coins.push({ x: T(x) + 18, y: -T(h - 1) - 24 }); else if ('012'.includes(c)) foe(+c, T(x) + 18, c === '2' ? -90 : -T(h - 1)); else if (c === 'p' || c === 'q') { sol.push({ x: T(x), y: -T(h), w: T(1.9), h: T(h), k: 'p' }); if (c === 'q') foe(3, T(x + 0.95), -T(h), true); } }
  let end = T(W); const den = w.king ? end + T(2) : 0; if (den) { end = den + T(12); save.push(den - 20); } const flag = end + T(3); end = flag + T(9); sol.push({ x: T(g0), y: 0, w: end - T(g0), h: 400, k: 'g' }); return { sol, foes, coins, deco: [], flag, end, save, den };
}
// 给 AI 看的说明
export function levelTip(g) {
  const G = LG[g]; const cells = G.cells.map(([c, , n]) => `${c} ${n}`).join('；'); const more = G.kings ? `\n- king 是大王：0 没有${G.kings.map((n, i) => `，${i + 1} ${n}`).join('')}` : ''; const ex = JSON.stringify({ name: '名字', ...(({ name, ...o }) => o)(blank(g)) });
  const tip = { box: '- 四周已经有墙。小坚果只有一个，箱子和圈一样多，箱子别放墙角，一定要推得过去（你自己先走一遍）', pac: '- 只写左半边 8 格，右半边会照着翻过去。第 1、17 行和最左一列是树篱；每一格路都要走得到；金豆左边最多 2 颗\n- n 是小虫几只，1 到 4', mush: `- 每行 ${G.wide?.join('、')} 格都行，6 行一样长。最后一行是地面：= 平地，~ 坑（最多连着 6 格）；上面 5 行从高到低\n- 开头 4 格、最后 2 格是平地。箱子离地 4 格（第 2 行）正好能顶到，药水箱顶出来的药水能变大。树桩占两格宽，写在左边那格，最高 3 格，底下和右边空着`, tank: `- 左上、中上、右上是怪物出来的地方，最下面中间是花盆，这几处别放东西；水和冰墙别把路堵死\n- n 是几辆怪物坦克，4 到 14；kinds 是哪几种：${Object.entries(G.foes || {}).map(([k, n]) => `${k} ${n}`).join('，')}（e1 普通，e2 跑得快，e3 要三炮，e4 爱冲花盆）` }[g];
  return `\n游戏是「${G.name}」：${G.sub}。\n格式（这是一个例子）：${ex}\n- name 最多 ${LV_NAME} 个字；rows 是地图，${G.h} 行，每行 ${G.w || G.wide.join(' 或 ')} 个字，一个字一格\n- 一格能写：${cells}\n${tip}${more}`;
}
