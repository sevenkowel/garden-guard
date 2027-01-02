// 万象进化：打起来也要一直看得见主角（2027-01-01）。云、闪电、爆光、天上掉的东西落在主角身上时，要画在主角后面；离得远的照旧画在最上面
//   node scripts/mini-test/bg-evosee.mjs [线]   每条线 8 个样子都摆一遍，约 10 秒。用旧代码跑（应该不通过）：MINI_DIR=旧代码/miniprogram node scripts/mini-test/bg-evosee.mjs mush
import { boot, sleep, testState } from './bg-lib.mjs'; import { createCanvas } from '@napi-rs/canvas';
const only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0; const ok = (c, s) => { console.log(c ? '✓' : '✗', s); if (!c) bad++; };
const boom = (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); }; process.on('unhandledRejection', boom); process.on('uncaughtException', boom);
// 记下一帧里先后画了哪些图。要在开画布以前装好：画布一建好就记住原来的画法了
let log = []; { const P = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); const di = P.drawImage; P.drawImage = function (im, ...a) { if (im?.src) log.push(String(im.src)); return di.call(this, im, ...a); }; }
const m = await boot({ width: 390, height: 844, storage: testState() }); const V = m.load('evo/lib/view.js'); const Me = m.load('evo/lib/meta.js'); const D = m.load('evo/lib/data.js'); const F = m.load('evo/lib/line-fx.js'); const R = m.load('evo/lib/fire-fx.js'); await sleep(200);
const FORMS = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [4, 1], [5, 1]]; const GEN = ['battle/fx_ltn_cloud', 'battle/fx_sky_bolt', 'battle/fx_explosion', 'battle/fx_ult_meteor', 'evo/sh_bean', 'battle/fx_sky_bolt_f0', 'battle/fx_sky_bolt_f1', 'battle/fx_explosion_f0', 'battle/fx_explosion_f1'];
const X = await V.openEvo({ easy: false, tip: '', meta: () => ({ ...Me.metaOf([]), lines: new Set(D.LINE_KEYS) }), buy() {}, rank: null, pack: null, seed: 7, end: () => ({}), leave() {} }); X.st.hold = true; X.begin({ mode: 'main', lv: 3 }); const { g, st } = X; g.t = 200;
// 一样一样放到主角身上（near）或离得远远的（far）：[叫什么, 怎么放, 画的是哪张图]
const T = [
  ['雷云', (x, y) => g.zones.push({ k: 'cloud', x, y: y + 20, r: 74, d: 0, t: 0.5, T: 2.8, tick: 9 }), /cl_mush|fx_ltn_cloud/],
  ['天上掉的火球', (x, y) => g.zones.push({ k: 'fall', x, y, r: 60, d: 0, t: 0.3, T: 0.42 }), /bl_fire|fx_ult_meteor/],
  ['大豆子', (x, y) => g.zones.push({ k: 'bean', x, y, r: 80, d: 0, t: 0.35, T: 0.42 }), /gb_pea|sh_bean/],
  ['自己的闪电', (x, y) => g.ev.push({ ev: 'bolt', x, y, r: 30, mine: 1 }), /tb_mush|fx_sky_bolt/],
  ['大王的闪电', (x, y) => g.ev.push({ ev: 'bolt', x, y, r: 30 }), /fx_sky_bolt/],
  ['炸开', (x, y) => g.ev.push({ ev: 'boom', x, y, r: 84 }), /hi_\w+|fx_explosion/],
];
// 火焰线（2027-01-02 火重做）：炸开、地上的火贴着地，不管远近都在主角脚下（第 4 格写 1），比别的线更严；抛出去的火球照旧，碰到主角就到身后
const FIRE = [...T.filter((t) => t[0] !== '炸开'), ['抛出去的火球', (x, y) => g.zones.push({ k: 'fall', burn: 5, x, y, r: 60, d: 0, t: 0.36, T: 0.42 }), /fr_ba/], ['炸开', (x, y) => g.ev.push({ ev: 'boom', x, y, r: 84 }), /fr_bu/, 1], ['火路', (x, y) => g.zones.push({ k: 'burn', way: 1, x, y: y + 20, r: 40, d: 0, t: 0.5, T: 2.6, tick: 9 }), /fr_fl|fr_sc/, 1], ['大王的地火', (x, y) => g.zones.push({ k: 'hot', x, y: y + 20, r: 30, d: 0, t: 0.5, T: 2.6 }), /fr_fl|fr_sc/, 1]];
for (const l of D.LINE_KEYS.filter((k) => !only.length || only.includes(k))) { const miss = []; let n = 0; const TT = l === 'fire' ? FIRE : T;
  const need = [...GEN.map((s) => s), ...F.lineFxImgs(l), ...(l === 'fire' ? ['', 'blue', 'jade', 'hot'].flatMap((k) => R.fireImgs(k)) : [])]; for (const s of need) st.img(`/sprites/${s}.webp`);
  for (const [q, mu] of FORMS) { g.hero = D.heroOf(l, q, mu); g.locked = 1; const me = `ps_${g.hero.rig}.webp`; for (let i = 0; i < 600 && !(st.ok(st.img(`/sprites/evo/${me}`)) && need.every((s) => st.ok(st.img(`/sprites/${s}.webp`)))); i++) await sleep(5);
    for (const [name, put, re, low] of TT) for (const near of [1, 0]) { for (let i = 0; i < 24; i++) { g.mobs = []; g.zones = []; g.shots = []; g.birds = []; g.offer = null; g.hp = g.hpm; g.ult = 0; X.st.render(33); } /* 等上一样放完 */ g.mobs = []; put(g.x + (near ? 6 : 130), g.y + (near ? 6 : 150)); log = []; X.st.render(16); if (!log.some((s) => re.test(s))) { log = []; X.st.render(16); }
      const h = log.findIndex((s) => s.includes(me)); const k = log.findLastIndex((s) => re.test(s)); n++; if (h < 0 || k < 0) miss.push(`${g.hero.n} ${name}：没画出来`); else if (near || low ? k > h : k < h) miss.push(`${g.hero.n} ${name}：${near || low ? '盖在主角身上' : '离得远，该在最上面'}`); } }
  ok(!miss.length, `${D.LINES[l].n}：8 个样子、${TT.length} 样东西，${n} 次${miss.length ? `，不对 ${miss.length} 次：${miss.slice(0, 6).join('、')}` : '都看得见主角'}`); }
ok(!m.errors.length, `没有报错${m.errors.length ? `：${[...new Set(m.errors)].slice(0, 3).join(' | ')}` : ''}`); process.exit(bad ? 1 : 0);
