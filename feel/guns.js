// 试枪屋子（2027-01-01，给主人比枪手四把枪）：选枪、切「新的 / 上一版」、换雪山和森林、打不打大王。正式游戏里没有入口，不碰存档（safe.js）
//   新的、上一版是两份代码，各在 /new/ 和 /old/ 下面（guns-serve.mjs），切的时候换一个网址，选好的枪和地方带过去
import { openView } from '../public/js/dun/view.js'; import { useCls } from '../public/js/dun/cls.js'; import { KIND, kindOf } from '../public/js/dun/wk.js'; import { statAt, labOf, rest } from './lab.js';
const q = new URLSearchParams(location.search); const pick = (k, l, d) => (l.includes(q.get(k)) ? q.get(k) : d); const OLD = location.pathname.startsWith('/old/');
const PLACE = { snow: { n: '雪山', dun: 'i1', bg: 'i1', big: 'i_boss', boss: 'i_yeti' }, wood: { n: '森林', dun: 'f1', bg: 'wood', big: 'boss', boss: 'f_mush' } }; const GUNS = ['katana', 'great', 'mace', 'ext'];
const S = { ty: pick('ty', GUNS, 'katana'), at: pick('at', Object.keys(PLACE), 'snow'), boss: q.get('boss') === '1', diff: +pick('diff', ['0', '1', '2'], '0') }; const LV = 30;
const PC = matchMedia('(hover: hover) and (pointer: fine)').matches; let V = null; let meta = null; let ended = 0; const url = (old) => `/${old ? 'old' : 'new'}/feel/guns.html?${new URLSearchParams({ ty: S.ty, at: S.at, boss: S.boss ? 1 : 0, diff: S.diff })}`;
const make = () => { useCls('gun'); meta = { stat: statAt('gun', LV, true, S.ty), clear: {}, wins: 9 }; }; make();
const lab = () => { const l = labOf({ lv: LV, diff: S.diff, boss: S.boss, n: 60 }); const P = PLACE[S.at]; for (const r of l.rooms) { r.bg = S.boss ? P.big : P.bg; if (r.boss) r.boss = P.boss; } return l; };
const go = () => { make(); ended = 0; history.replaceState(null, '', url(OLD)); if (V) { V.paused = false; V.start(PLACE[S.at].dun, S.diff, 0); } }; const set = (o) => { Object.assign(S, o); go(); };
const W = 244; const H = 32; const keep = (k, L) => k(L, 80, L + W + 14, 168);
// 左上角的小面板：上面一排选枪，下面一排切版本、换地方、打大王
const draw = (A) => { const { c, tx, rr, VH, L, hitAt } = A; window.__gunsU = Math.min(innerWidth, innerHeight) / VH; window.__gunsL = L; /* guns-check.mjs 用 */ const X = L + 8; const Y = 90; c.globalAlpha = 1; rr(X - 5, Y - 5, W + 10, H * 2 + 16, 12); c.fillStyle = 'rgba(16,20,30,.62)'; c.fill();
  const chip = (x, y, w, t, on, fn, col) => { rr(x, y, w, H, 8); c.fillStyle = on ? col : 'rgba(255,255,255,.1)'; c.fill(); tx(t, x + w / 2, y + H / 2 + 1, 13.5, on ? '#1b2130' : '#eef2f8', 'center', 800, null); hitAt(x - 1, y - (y === Y ? 8 : 3), w + 2, H + 11, fn); };
  GUNS.forEach((t, i) => chip(X + i * 61, Y, 58, KIND[kindOf('gun', t)].n, S.ty === t, () => set({ ty: t }), '#b8e6a0')); const y = Y + H + 6; let x = X;
  for (const [w, t, on, fn, col] of [[46, '新的', !OLD, () => { if (OLD) location.replace(url(false)); }, '#e9c46a'], [56, '上一版', OLD, () => { if (!OLD) location.replace(url(true)); }, '#c4ccda'], [44, '雪山', S.at === 'snow', () => set({ at: 'snow' }), '#9fd0ff'], [44, '森林', S.at === 'wood', () => set({ at: 'wood' }), '#9fd0ff'], [42, '大王', S.boss, () => set({ boss: !S.boss }), '#ff9a7a']]) { chip(x, y, w, t, on, fn, col); x += w + 3; }
  if (PC) { const t = 'WASD 走　J 打　K 跳　L 闪　V 后跳　1～7 技能'; c.font = '800 12.5px "PingFang SC","Microsoft YaHei",sans-serif'; const w = c.measureText(t).width + 24; rr(X - 5, VH - 28, w, 24, 8); c.fillStyle = 'rgba(16,20,30,.78)'; c.fill(); tx(t, X - 5 + w / 2, VH - 15, 12.5, '#e6ecf5', 'center', 800, null); }
  if (V?.g) rest(V.g); };
const labEnd = (win) => { if (ended) return; ended = 1; setTimeout(go, win ? 500 : 350); }; // 打赢、倒下都自己重来
V = await openView({ cls: () => 'gun', meta: () => meta, easy: 0.8, dun: PLACE[S.at].dun, diff: S.diff, test: true, lab, labEsc: () => { }, began: (g) => { if (S.boss) g.life = 0; }, labEnd, labDraw: draw, labKeep: keep });
V.leave = V.close = () => { }; window.__feel = { V, S, set, go, told: new Set(), OLD }; document.addEventListener('contextmenu', (e) => e.preventDefault());
