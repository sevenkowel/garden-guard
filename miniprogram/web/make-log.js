// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 我的创作：作品现在是什么样（2026-12-29，方案第 5 步）。全部从 mk 记录推出来，跟着存档同步，不另外存
//   mk 记录 { key: 作品编号, op, ... }：save 存一版（k 种类、w 内容；via: 'cli' 是电脑上用命令行传来的，见 make-cli.js）、ask 请爸妈看、ok 同意（v 是哪一版）、no 先不分享（why）、back 收回、del 自己删掉、off / on 后台下架和恢复、like 点赞（再点取消）、play 玩过一次、clear 过了这一关（做的人自己过了才能请爸妈看；v 是哪一版，s 是推箱子推了几下）、deck 出战的三张卡
//   别人只看得到家长同意过的那一版（pub）：同意以后又改了，兄弟玩的还是旧的，新的要再看一次
//   这里只有状态；内容合不合规矩在 cls/mk-rule.js
export const MK_MAX = 20; // 每个孩子每种最多几件

export const MK_KINDS = ['card', 'lesson', 'skin', 'level'];
const look = (w) => JSON.stringify({ ...w, name: '' });

export function makes(events) {
  const all = new Map(); const decks = {}; const vers = new Map();
  for (const e of events) {
    if (e.type !== 'mk') continue; const kid = e.kid || 'k1';
    if (e.op === 'deck') { decks[kid] = Array.isArray(e.ids) ? e.ids.slice(0, 3) : []; continue; }
    let x = all.get(e.key);
    if (e.op === 'save') {
      if (!e.w || typeof e.w !== 'object' || !MK_KINDS.includes(e.k)) continue;
      if (!x) { x = { id: e.key, kid, k: e.k, first: e.ts, pub: null, likes: new Set(), plays: 0, days: new Set(), clear: '', par: 0, wins: new Set(), off: false, gone: false, today: (id, day) => x.days.has(`${id}|${day}`) }; all.set(e.key, x); }
      if (x.kid !== kid || x.k !== e.k) continue; // 只有自己能改自己的
      if (x.clear && x.clear === x.v && look(x.w) === look(e.w)) x.clear = e.id; // 只改了名字：不用再过一次
      Object.assign(x, { w: e.w, v: e.id, ts: e.ts, st: 'own', why: '', via: e.via || '', from: e.from || x.from || '' }); vers.set(e.id, [e.key, e.w]); continue;
    }
    if (!x) continue;
    if (e.op === 'ask') { if (kid === x.kid && x.st !== 'ok' && (x.k !== 'level' || x.clear === x.v)) { x.st = 'wait'; x.askTs = e.ts; } }
    else if (e.op === 'ok') { const v = vers.get(e.v); if (v?.[0] === x.id) { x.pub = v[1]; x.pubPar = x.par; if (e.v === x.v) { x.st = 'ok'; x.why = ''; } } }
    else if (e.op === 'no') { if (e.v === x.v) { x.st = 'no'; x.why = String(e.why || ''); } }
    else if (e.op === 'back') { x.pub = null; x.st = 'no'; x.why = String(e.why || '爸爸妈妈先收起来了'); }
    else if (e.op === 'off') x.off = true; else if (e.op === 'on') x.off = false;
    else if (e.op === 'del') { if (kid === x.kid) x.gone = true; }
    else if (e.op === 'like') { if (kid !== x.kid) { if (x.likes.has(kid)) x.likes.delete(kid); else x.likes.add(kid); } }
    else if (e.op === 'clear') { if (x.k !== 'level') continue; if (kid !== x.kid) x.wins.add(kid); else if (e.v === x.v) { const s = Number(e.s) || 0; x.par = x.clear === x.v && x.par ? Math.min(x.par, s || x.par) : s; x.clear = x.v; } }
    else if (e.op === 'play') { if (kid !== x.kid) { x.plays++; x.days.add(`${kid}|${e.day}`); } }
  }
  const list = [...all.values()].filter((x) => !x.gone).sort((a, b) => b.ts - a.ts);
  return {
    list, decks, get: (id) => { const x = all.get(id); return x && !x.gone ? x : null; },
    mine: (kid, k) => list.filter((x) => x.kid === kid && (!k || x.k === k)),
    // 别人的：同意过、没下架的
    others: (kid, k) => list.filter((x) => x.kid !== kid && x.pub && !x.off && (!k || x.k === k)),
    waiting: () => list.filter((x) => x.st === 'wait' && !x.off).sort((a, b) => a.askTs - b.askTs),
    // 某个孩子能用这件吗、用哪一版：自己的用最新的，别人的用同意过的
    see: (id, kid) => { const x = all.get(id); if (!x || x.gone || x.off) return null; return x.kid === kid ? x.w : x.pub; },
  };
}
