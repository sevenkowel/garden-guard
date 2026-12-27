// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 小节课第三步「动手试一试」的几种玩法（2026-12-28）。教案里写 do: { kind, goal, why, help, … }，这里负责画、判、讲
//   dial  拨一拨：dials [[名字, 最小, 最大, 一次加几]]，start / target 是每个拨盘的数；对不对也可以自己写 ok(vals)；view(vals) 画出来
//   sort  分一分：bins 几个筐，items [[东西, 该放第几个筐, 放错时说的话]]
//   order 排一排：items 按正确的先后写；一样的字可以重复；extra 是混进来的
//   hit   找一找：cells 一格格的东西，rounds [[要求, [该点哪几格], 点错时说的话]]，cols 一行几格
//   pair  连一连：pairs [[左, 右]]，点左边再点右边
// 每种都返回 keys()：自测照着点一遍就是做对；bad() 是一个会做错的点法（没有就是 null）
import { shuffled } from './plan.js';

const plain = (s) => String(s).replace(/<[^>]*>/g, '');
const hasEn = (s) => /^[a-z][a-z' -]*$/i.test(plain(s).trim());
const tok = (label, key, cls = '', off = false) => `<button class="cl-tok ${cls}" data-l="${key}" ${off ? 'disabled' : ''}>${label}</button>`;

// 图后面跟着的那句说明，单独站一行
const cap = (s) => s.replace(/(<\/span>|<\/svg>|draggable="false">)([^<]+)$/, '$1<em class="cw-cap">$2</em>');
const kinds = {
  dial(K, d, win) {
    const v = [...(d.start || d.dials.map((x) => x[1]))]; const good = () => (d.ok ? d.ok(v) : v.every((x, i) => x === d.target[i]));
    const draw = () => {
      K.ex(`<div class="cw-board" aria-live="polite">${cap(d.view(v))}</div><div class="cw-dials">${d.dials.map(([name, lo, hi], i) => `<div class="cw-dial"><b>${name}</b><button class="cw-replay" data-l="dn${i}" aria-label="${plain(name)}减" ${v[i] <= lo ? 'disabled' : ''}>−</button><button class="cw-replay" data-l="up${i}" aria-label="${plain(name)}加" ${v[i] >= hi ? 'disabled' : ''}>＋</button></div>`).join('')}</div>`);
    };
    K.onClick((k) => {
      if (k === 'ok') { if (good()) win(); else K.note(typeof d.help === 'function' ? d.help(v) : d.help); return; }
      const m = /^(dn|up)(\d)$/.exec(k); if (!m) return; const [, lo, hi, by = 1] = d.dials[m[2]];
      v[m[2]] = Math.min(hi, Math.max(lo, v[m[2]] + (m[1] === 'up' ? by : -by))); K.tip(''); K.sfx.tap(); draw();
    });
    draw(); K.btn('摆好了');
    return { keys: () => [...d.target.flatMap((t, i) => Array(Math.abs(t - v[i]) / (d.dials[i][3] || 1)).fill((t > v[i] ? 'up' : 'dn') + i)), 'ok'], bad: () => 'ok' };
  },
  sort(K, d, win) {
    let i = 0; const list = d.keep ? d.items : shuffled(d.items); const got = d.bins.map(() => []);
    const draw = () => {
      const now = list[i];
      K.ex(`<div class="cw-now" aria-live="polite">${now ? now[0] : ''}</div><div class="cw-bins">${d.bins.map((b, n) => `<div><b>${b}</b><span>${got[n].map((x) => `<i>${x}</i>`).join('')}</span></div>`).join('')}</div>`);
      K.foot(`<small class="cw-left">第 ${Math.min(i + 1, list.length)} 个，一共 ${list.length} 个</small><div class="cw-binbtn n${d.bins.length}">${d.bins.map((b, n) => `<button class="nq-op" data-l="bin${n}">${b}</button>`).join('')}</div>`);
      if (now) { if (d.en && hasEn(now[0])) K.voice(plain(now[0])); else K.readItem?.(now[0]); }
    };
    K.onClick((k) => {
      const m = /^bin(\d)$/.exec(k); if (!m || !list[i]) return; const n = Number(m[1]);
      if (n !== list[i][1]) { K.note(list[i][2] || d.help); return; }
      got[n].push(list[i][0]); i++; K.tip(''); K.sfx.tap(); if (i >= list.length) { draw(); win(); } else draw();
    });
    draw();
    return { keys: () => list.slice(i).map((x) => `bin${x[1]}`), bad: () => `bin${(list[i][1] + 1) % d.bins.length}` };
  },
  order(K, d, win) {
    const all = shuffled([...d.items, ...(d.extra || [])]); const used = []; const got = [];
    // 刚好已经排好的，换一下头尾，不让孩子从左点到右就过了
    if (!d.extra && all.length > 1 && all.every((x, i) => x === d.items[i])) all.reverse();
    const draw = () => {
      K.ex(`<div class="cl-slot ${d.long ? 'long' : ''}">${got.map((x) => `<em class="cw-got">${x}</em>`).join('') || `<i>${d.first || '从第一个点起'}</i>`}</div>`);
      K.foot(`<div class="cl-toks ${d.long ? 'long' : ''}">${all.map((x, i) => tok(x, `t${i}`, used.includes(i) ? 'used' : '', used.includes(i))).join('')}</div>`);
    };
    K.onClick((k) => {
      const i = Number(k.slice(1)); if (k[0] !== 't' || !(i in all) || used.includes(i)) return;
      if (all[i] !== d.items[got.length]) { K.note(typeof d.help === 'function' ? d.help(got.length) : Array.isArray(d.help) ? d.help[got.length] : d.help); return; }
      used.push(i); got.push(all[i]); K.tip(''); if (d.en && hasEn(all[i]) && d.en !== 'last') K.voice(plain(all[i])); else K.sfx.tap(); draw(); if (got.length === d.items.length) win();
    });
    draw();
    return { keys: () => { const u = [...used]; return d.items.slice(got.length).map((x) => { const i = all.findIndex((y, j) => y === x && !u.includes(j)); u.push(i); return `t${i}`; }); }, bad: () => { const i = all.findIndex((y, j) => y !== d.items[got.length] && !used.includes(j)); return i < 0 ? null : `t${i}`; } };
  },
  hit(K, d, win) {
    let r = 0; let got = []; let fin = false;
    const draw = () => {
      const [goal, hit] = d.rounds[r];
      K.ex(`<div class="cw-goal">${d.rounds.length > 1 ? goal : ''}${hit.length > 1 ? `<small>找到 ${got.length} 个，一共 ${hit.length} 个</small>` : ''}</div>${d.pic || ''}<div class="cw-grid" style="grid-template-columns:repeat(${d.cols || 4},minmax(0,1fr))">${d.cells.map((x, i) => `<button class="cl-tok ${got.includes(i) ? 'hi' : ''} ${d.small ? 'sm' : ''}" data-l="h${i}" ${x === '' ? 'disabled' : ''}>${x}</button>`).join('')}</div>`);
    };
    const say = () => { if (d.rounds.length > 1 || d.readGoal) K.readItem?.(d.rounds[r][0]); };
    K.onClick((k) => {
      const i = Number(k.slice(1)); if (k[0] !== 'h' || !(i in d.cells) || got.includes(i) || fin || got.length === d.rounds[r][1].length) return; const [, hit, tip] = d.rounds[r];
      if (!hit.includes(i)) { K.note((d.tips && d.tips[i]) || tip || d.help); return; }
      got.push(i); K.tip(''); if (d.en && hasEn(d.cells[i])) K.voice(plain(d.cells[i])); else K.sfx.coin?.(); draw();
      if (got.length === hit.length) { if (r + 1 < d.rounds.length) K.delay(() => { r++; got = []; draw(); say(); }, 500); else { fin = true; win(); } }
    });
    draw(); K.foot('');
    return { keys: () => d.rounds[r][1].filter((x) => !got.includes(x)).map((x) => `h${x}`), more: () => r + 1 < d.rounds.length, bad: () => { const i = d.cells.findIndex((x, j) => x !== '' && !d.rounds[r][1].includes(j)); return i < 0 ? null : `h${i}`; } };
  },
  pair(K, d, win) {
    const L = shuffled(d.pairs.map((_, i) => i)); const R = shuffled(d.pairs.map((_, i) => i)); const done = []; let on = null;
    const btn = (i, s) => `<button class="cl-tok ${done.includes(i) ? 'ok' : s === 'l' && on === i ? 'hi' : ''}" data-l="${s}${i}" ${done.includes(i) ? 'disabled' : ''}>${d.pairs[i][s === 'l' ? 0 : 1]}</button>`;
    const draw = () => K.ex(`<div class="cw-link"><div>${L.map((i) => btn(i, 'l')).join('')}</div><div>${R.map((i) => btn(i, 'r')).join('')}</div></div>`);
    K.onClick((k) => {
      const i = Number(k.slice(1)); if (!(i in d.pairs) || done.includes(i)) return;
      if (k[0] === 'l') { on = i; K.tip(''); if (d.en && hasEn(d.pairs[i][0])) K.voice(plain(d.pairs[i][0])); else K.sfx.tap(); draw(); return; }
      if (k[0] !== 'r') return; if (on == null) { K.tip('先点左边的一个，再点右边'); return; }
      // 两行右边写得一样时，连哪个都对
      if (i !== on && d.pairs[i][1] !== d.pairs[on][1]) { K.note((d.pairs[on][2]) || d.help); return; }
      done.push(on); on = null; K.tip(''); K.sfx.coin?.(); draw(); if (done.length === d.pairs.length) win();
    });
    draw(); K.foot('<p class="cl-left">点左边的，再点右边和它一对的</p>');
    return { keys: () => d.pairs.map((_, i) => i).filter((i) => !done.includes(i)).flatMap((i) => [`l${i}`, `r${i}`]), pre: () => `l${L[0]}`, bad: () => `r${R.find((i) => i !== L[0])}` };
  },
};
export const KINDS = Object.keys(kinds);
export function playBoard(K, d) {
  K.head('一起做 · 动手试一试', d.goal, d.kind === 'hit' && d.rounds.length > 1 ? `${d.goal}。${d.rounds[0][0]}` : null);
  let over = false;
  return kinds[d.kind](K, d, () => { if (over) return; over = true; K.delay(() => K.say(d.win || '你做到了', d.why, { b: '换一道，自己来' }), 450); });
}
