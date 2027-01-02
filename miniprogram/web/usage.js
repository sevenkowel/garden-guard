// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../dom/globals.js';
// 使用统计（2026-12-29，方案见 docs/design/2026-12-29-管理后台、拍题讲解和我的创作方案.md）：给管理后台看哪一页、哪个游戏有人用，哪里报错
// 只记：哪一页开了几次、待了几秒；哪个游戏开了几次、玩了几秒、是不是不到 30 秒就走；程序报的错。不记孩子写的字、不记位置
// 和孩子的存档分开：存在自己的键里，每 5 分钟传一次 /api/use，没网先攒着。测试模式（?nosync、手机开发版）不记
// 计时跟着 playtime.js 的 5 秒一跳走：游戏开着算游戏的，不然算这一页的
import * as P from './platform.js';
import { dayOf, currentKid, getFamilyKey, setAppVer, whoAmI } from './store.js';

const KEY = 'gg-use'; const QUICK = 30; const SEND = 5 * 60_000; const KEEP = 14;
let q = null; let ver = ''; let page = ''; let game = null; let sent = 0; let busy = false;
const fresh = () => ({ days: {}, err: {} });
const load = () => { if (!q) { try { q = JSON.parse(P.storageGet(KEY) || ''); } catch { /* 第一次用，或者存坏了：重新开始 */ } if (!q || !q.days || !q.err) q = fresh(); } return q; };
const save = () => { if (q) P.storageSet(KEY, JSON.stringify(q)); };

// kind：p 页面 [次数, 秒]，g 游戏 [次数, 秒, 很快就走]
function add(kind, key, i, n) {
  if (P.isTest || !key) return; const day = dayOf(); const { days } = load();
  if (!days[day]) { days[day] = {}; const old = Object.keys(days).sort(); while (old.length > KEEP) delete days[old.shift()]; }
  const k = (days[day][currentKid() || 'k1'] ||= { p: {}, g: {} }); const r = (k[kind][key] ||= kind === 'g' ? [0, 0, 0] : [0, 0]); r[i] += n;
}
export function seePage(name) { if (name === page) return; page = name; add('p', name, 0, 1); }
const endGame = () => { if (game && game.sec < QUICK) add('g', game.key, 2, 1); game = null; };
export const oneGame = (key, sec) => { add('g', key, 0, 1); add('g', key, 1, sec); if (sec < QUICK) add('g', key, 2, 1); }; // 自己计时的（小程序里的青青世界）
// g：现在开着的整屏游戏 { mode, sub, root }，没有就是 null（盖着答题页时也是 null，画面还在就还算同一次）
export function beat(step, g) {
  if (game && (g ? g.root !== game.root : !game.root.parentNode)) endGame();
  if (g && !game) { game = { root: g.root, key: g.sub ? `${g.mode}:${g.sub}` : g.mode, sec: 0 }; add('g', game.key, 0, 1); }
  if (g) { game.sec += step; add('g', game.key, 1, step); } else if (!game) add('p', page, 1, step);
  if (Date.now() - sent > SEND) send();
}

// 报错：同一个只记次数。引号里的可能是数据，去掉；网址只留文件名
const clean = (s, n) => String(s || '').replace(/"[^"]*"|'[^']*'|「[^」]*」/g, '…').replace(/https?:\/\/[^\s)]*\/|\?[^\s):]*/g, '').slice(0, n);
export function oops(e) {
  if (P.isTest) return; const m = clean(e?.message || e?.errMsg || (typeof e === 'string' ? e : ''), 160); if (!m) return;
  const s = clean(String(e?.stack || '').split('\n').filter((l) => /:\d+/.test(l)).slice(0, 3).map((l) => l.trim()).join(' ← '), 300);
  const { err } = load(); const k = `${m}|${s.slice(0, 80)}`; if (!err[k] && Object.keys(err).length >= 20) return;
  const r = (err[k] ||= { m, s, at: game ? game.key : page, n: 0 }); r.n++; r.t = Date.now();
}

async function send() {
  if (busy || P.isTest) return; sent = Date.now(); const o = load();
  // 上一批没传成的先传：号码不变，服务器收过的不会再加一遍
  if (!o.out) { if (!Object.keys(o.days).length && !Object.keys(o.err).length) return; q = { ...fresh(), out: { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, v: ver, pf: P.isMini ? 'mini' : 'web', dev: P.deviceKind(), days: o.days, err: Object.values(o.err) } }; }
  save(); busy = true; const key = getFamilyKey();
  try {
    const r = await P.request('/api/use', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Family-Key': key } : {}) }, body: JSON.stringify({ ...q.out, ...whoAmI() }) });
    if (r.ok || r.status === 400 || r.status === 413) { delete q.out; save(); } // 服务器说这批不对：再传也没用，扔掉
  } catch { /* 没网：下次再传 */ } finally { busy = false; }
}
export function startUsage(v) {
  setAppVer(v); if (P.isTest) return; ver = v; sent = Date.now() - SEND + 60_000; // 打开 1 分钟后传第一次
  P.onCrash(oops);
  const ce = console.error; console.error = (...a) => { ce.apply(console, a); const e = a.find((x) => x && typeof x === 'object' && (x.stack || x.errMsg)); if (e && !e.quit) try { oops(e); } catch { /* 记不上就算了 */ } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); send(); } });
}
