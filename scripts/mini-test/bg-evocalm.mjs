// 万象进化：怪围着的时候，主角不许抖（2027-01-01，主人：「很频繁地一直左右晃头，一直抖啊抖啊抖」）
//   node scripts/mini-test/bg-evocalm.mjs [哪几条线，逗号隔开]   每条线 8 个样子，站着 5 秒、来回走 3 秒，数每秒换几次姿势、转几次身、打几下。不写就九条都量，一条约 4 秒
//   用旧代码跑（应该不通过）：MINI_DIR=旧代码/miniprogram node scripts/mini-test/bg-evocalm.mjs nut
//   规则没动也在这里查：同一个种子，每个样子打完这几秒，怪一共掉了多少血要和 SUM=1 打印出来的一样（新旧各跑一遍对着看）
import { boot, sleep, testState } from './bg-lib.mjs';
const only = (process.argv[2] || '').split(',').filter(Boolean); const E = process.env; let bad = 0; const ok = (c, s) => { console.log(c ? '✓' : '✗', s); if (!c) bad++; };
const boom = (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); }; process.on('unhandledRejection', boom); process.on('uncaughtException', boom); // 出错马上停：假环境会把错收起来不打印，又有定时器，不停就一直干等（2027-01-01 在 GitHub 上九条线各等了 15 分钟）
// 记下主角每一帧画的是哪张、朝哪边（小本子只看，不改）
let man = null; const spy = { 'evo/lib/pose.js': (P) => ({ makePose: () => { const q = P.makePose(); man ||= q; return q; } }) };
const m = await boot({ width: 390, height: 844, storage: testState(), spy }); const V = m.load('evo/lib/view.js'); const Me = m.load('evo/lib/meta.js'); const D = m.load('evo/lib/data.js'); await sleep(200);
const FPS = 30; const DT = 1000 / FPS; const HIT = /^(a1|b1|g1|g3|g5)$/; const MOVE = /^[rxy]\d$/; const TURN = /^t\d$/; const FORMS = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [5, 0], [5, 1]];
// 每秒最多：站着换姿势、站着转身、打几下；走着转身（来回推 4 次摇杆，多转的才算）
const MAX = { pose: 7, turn: 1, hit: 2.3, walk: 1.7 }; const LINE = { blade: { pose: 7.5 } };
for (const l of D.LINE_KEYS.filter((k) => !only.length || only.includes(k))) {
  man = null; const X = await V.openEvo({ easy: false, tip: '', meta: () => ({ ...Me.metaOf([]), lines: new Set(D.LINE_KEYS) }), buy() {}, rank: null, pack: null, seed: 7, end: () => ({}), leave() {} }); X.st.hold = true; X.begin({ mode: 'main', lv: 3 }); const { g } = X; const top = { pose: 0, turn: 0, hit: 0, walk: 0 }; const where = {}; let cut = 0; let seen = 0; let sum = 0;
  const calm = () => { g.hp = g.hpm; g.safe = 1; /* 先不挨打，只看打和转 */ g.kills = 1; g.nx = 99999; g.need = 1e9; if (g.offer) g.offer = null; for (const q of g.mobs) { if (q.hp < q.m) { sum += q.m - q.hp; q.hp = q.m; } } };
  g.t = 200; for (const [q, mu] of FORMS) {
    g.hero = D.heroOf(l, q, mu); g.locked = 1; for (let i = 0; i < 160; i++) { calm(); g.step(50, 0, 0); g.ev.length = 0; } X.st.render(0); /* 只画一遍去要图，等的时候不画：画几遍看机器快慢，掉血总数就对不齐了 */ for (let i = 0; i < 600; i++) { if (!g.hero.ps || X.st.ok(X.st.img(`/sprites/evo/ps_${g.hero.rig}.webp`))) break; await sleep(5); }
    if (!g.hero.ps) { console.log(`· ${g.hero.n}（${g.hero.rig}）这个样子用的是老画法，不在这里量`); continue; }
    if (!man) throw new Error('没拿到主角的小本子，量不了'); const run = (secs, joy) => { let f0 = ''; let d0 = man.face; const r = { pose: 0, turn: 0, hit: 0 }; let since = 99; X.st.keys.clear(); for (let i = 0; i < secs * FPS; i++) { X.st.keys.clear(); const jx = joy(i / FPS); if (jx) X.st.keys.add(jx > 0 ? 'arrowright' : 'arrowleft'); calm(); X.st.render(DT); const f = man.frame; since++; if (f !== f0) { if (!MOVE.test(f) && !(TURN.test(f) && TURN.test(f0))) r.pose++; if (HIT.test(f)) { r.hit++; if (/^[ab]/.test(f) && since < 0.25 * FPS) cut++; since = 0; } f0 = f; } if (man.face !== d0) { r.turn++; d0 = man.face; } } for (const k in r) r[k] /= secs; return r; };
    run(0.6, () => 0); const a = run(5, () => 0); const w = run(3, (s) => (floor2(s / 0.75) & 1 ? -1 : 1)); seen++; for (const [k, v] of [['pose', a.pose], ['turn', a.turn], ['hit', a.hit], ['walk', w.turn]]) if (v > top[k]) { top[k] = v; where[k] = g.hero.n; }
    if (E.ALL) console.log(`  ${g.hero.n}：站着每秒换 ${a.pose.toFixed(1)} 次姿势、转 ${a.turn.toFixed(1)} 次、打 ${a.hit.toFixed(1)} 下；走着转 ${w.turn.toFixed(1)} 次`);
  }
  const lim = { ...MAX, ...LINE[l] }; const over = Object.keys(top).filter((k) => top[k] > lim[k]); const N = { pose: '换姿势', turn: '站着转身', hit: '打', walk: '来回走时转身' };
  ok(seen > 5 && !over.length && !cut, `${D.LINES?.[l]?.n || l}：${seen} 个样子，最多的每秒 ${Object.keys(top).map((k) => `${N[k]} ${top[k].toFixed(1)} 次`).join('、')}${over.length ? `；太多：${over.map((k) => `${N[k]}（${where[k]}，最多 ${lim[k]}）`).join('、')}` : ''}${cut ? `；没打完就重来 ${cut} 次` : ''}`); if (E.SUM) console.log(`  ${l} 怪一共掉血 ${Math.round(sum)}`); X.close();
}
function floor2(x) { return Math.floor(x); }
ok(!m.errors.length, `没有报错${m.errors.length ? `：${[...new Set(m.errors)].slice(0, 3).join(' | ')}` : ''}`); process.exit(bad ? 1 : 0);
