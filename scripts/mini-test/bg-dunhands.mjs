// 雾海传说「手里的家伙拿没拿好」（2027-01-02）：node scripts/mini-test/bg-dunhands.mjs [sword|fist|gun]（一个职业约 15 秒）
//   主人在选人页看到格斗家的手套「还是贴在胳膊上的，没有穿进去」：那是零件小人手上再贴一只空手套。这里把站着露全身的页面都打开一遍，记下画人时真的用了哪些零件、哪张图，谁没穿好、没握好就报出来
//   要的样子（主人 01-02 定：站姿、大小照旧，只把家伙穿好、握好）：拳套、臂铠是套着小臂画的（wlN / wlF），不许再贴 wd_* 那只空手套；别的家伙离手不超过半个拳头，左轮也在手里、不挂在腿前面；结算里臂铠没打赢、旋棍打赢用连手画好的整张图，旋棍、手爪没打赢半跪着握着家伙。SIZE=375x667 换屏幕；MINI_DIR=旧代码/miniprogram 看以前报不报
import { each, self } from '../pool.mjs'; import { boot, sleep, testState } from './bg-lib.mjs';
const CS = ['sword', 'fist', 'gun']; const cls = process.argv[2];
if (!cls) { let bad = 0; await each(CS, async (c) => { const [n] = await self([c], { show: true }); if (n) bad++; }, { ci: 3 }); console.log(bad ? `✗ ${bad} 个职业不对` : '✓ 三个职业都拿好了'); process.exit(bad ? 1 : 0); }
for (const k of ['unhandledRejection', 'uncaughtException']) process.on(k, (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); });
const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number); const m = await boot({ width: W, height: H, storage: testState() });
// 画零件小人只有 drawList 一条路，它留了个口子给自测：记下每次画了什么
let log = []; m.load('dun/lib/rig.js').drawList.spy = (id, list, wp, kind) => { if (kind === 'n') log.push({ id, wp, list: [...list].map((v) => [v[0], [...v[1]], v[2], v[3], v[4]]) }); };
const { ART } = m.load('dun/lib/parts.js'); const G = m.load('dun/lib/gate.js'); const X = await G.openGate(() => {}, { cls });
const R = (n = 1, dt = 33) => { for (let i = 0; i < n; i++) X.st.render(dt); }; const till = async (f, n = 500) => { for (let i = 0; i < n && !f(); i++) { R(); await sleep(5); } return !!f(); };
let bad = 0; let n = 0; const ok = (v, t) => { n++; if (!v && bad++ < 20) console.log('✗', t); return !!v; };
if (!await till(() => X.page === 'town')) { console.log('✗ 没进镇子'); process.exit(1); } X.st.hold = true;
// 真的进镇子时，加载页要等这几张图到齐才收；这里自己一格一格推，不经过加载页，所以照同一张单子等。以前没等，GitHub 的机器慢，人的图还没到就去看选人页，报成「没画出人」（2027-01-03）。一直没到照样往下走，照样报
const pic = (q) => X.st.img(q); { const l = G.firstImgs({ cls }); if (!await till(() => l.every((q) => X.st.ok(pic(q))), 3000)) ok(false, `镇上的图没到齐：${l.filter((q) => !X.st.ok(pic(q))).join(' ')}`); }
X.o.cheat(60, 2); const T = X.town; T.tip?.reset?.(); const m0 = X.o.meta(); let wp = ['sword', 'b']; let got = [];
X.o.meta = () => ({ ...m0, sk: { ...m0.sk, got, ask: [], more: [] }, stat: { ...m0.stat, look: { weapon: wp, glow: 0 } } }); let drew = []; T.ui.drew = (id, c, w, ss = '') => drew.push({ id, c, ss, w });
const WNAME = { sword: { sword: '出发那把', katana: '太刀', great: '巨剑', mace: '钝器', ext: '光剑' }, fist: { sword: '出发那副', katana: '拳套', great: '臂铠', mace: '旋棍', ext: '手爪' }, gun: { sword: '出发那把', katana: '左轮', great: '步枪', mace: '手炮', ext: '弩' } }[cls];
// 零件小人手里的家伙：握把那一点离最近的拳头多远（小人自己的单位，头到脚约 400）
const gap = (q) => { const F = ART.FIG[cls]; const hand = q.list.filter((v) => /^farmf?$|^fist$|^wl/.test(v[0])).map(([nm, a]) => { const r = F[nm] || F.farm; const y = (r[3] - r[5]) * 0.86; return [a[2] * y + a[4], a[3] * y + a[5]]; }); let d = 0; for (const [nm, a] of q.list) if (nm === 'blade') d = Math.max(d, Math.min(...hand.map((h) => Math.hypot(h[0] - a[4], h[1] - a[5])))); return d; };
const gaps = []; const look = (where, want) => { const name = `${where} ${WNAME[wp[0]]}`; log = []; drew = []; R(1, 16); const mine = log.filter((q) => q.id.replace('_x2', '') === cls); const ss = drew.filter((q) => q.c === cls).map((q) => q.ss).filter(Boolean);
  if (!ok(ss.length || mine.length, `${name}：没画出人`)) return; if (want === 'win') { ok(!drew.some((q) => q.id === 'res'), `${name}：结算还在用顶替的小人`); const t = wp[0]; const lose = where[0] === '没'; if (cls === 'fist' && (lose ? t === 'great' : t === 'mace')) ok(drew.some((q) => q.id === 'resl' && q.ss), `${name}：没用连手带家伙画好的整张图，手会空着、袖口会戳出来`); if (cls === 'fist' && lose && ['mace', 'ext'].includes(t)) { ok(drew.some((q) => q.id === 'resl' && !q.ss), `${name}：没有半跪着握住家伙`); want = ''; } }
  const worn = cls === 'fist' && ['sword', 'katana', 'great'].includes(wp[0]); for (const q of mine) { if (worn) ok(!q.list.some((v) => v[0] === 'blade') , `${name}：手套是贴在胳膊上的，没有穿进去`); else if (want !== 'win' && q.list.length > 3) { const d = gap(q); gaps.push(d); ok(d < 34, `${name}：家伙离手 ${d.toFixed(0)}，没握住`); } } if (cls === 'gun' && want !== 'win' && !ss.length) ok(mine.some((q) => q.list.some((v) => v[0] === 'blade')), `${name}：手里没有枪`); if (worn && !ss.length) ok(mine.some((q) => q.list.some((v) => /^wl/.test(v[0]))), `${name}：手上没有手套`); };
const ready = async () => { await till(() => { const w = T.ui.wp(); return w && w.t === wp[0] && (!w.worn || w.worn.im !== undefined || process.env.MINI_DIR); }, 200); R(3); await sleep(5); R(3); };
const K = ['sword', 'katana', 'great', 'mace', 'ext'];
wp = ['sword', 'b']; T.enter('cls', { first: 1 }); T.pages.S.c = cls; await till(() => T.ui.hits.some((h) => h.id === `cl${cls}`) || T.ui.hits.length > 3, 200); for (const ct of [3300, 350, 900]) { T.pages.S.ct = ct; await ready(); T.pages.S.ct = ct; look(`选人页${ct === 3300 ? '' : '亮相'}`, ''); }
// 选人页上另外两个没选中的，也要穿好、握好
{ log = []; await till(() => { log = []; R(1, 16); return CS.every((c) => log.some((q) => q.id.startsWith(c))); }, 200); for (const c of CS) { const q = log.find((v) => v.id.startsWith(c)); ok(q && q.list.some((v) => (c === 'fist' ? /^wl/.test(v[0]) : v[0] === 'blade')), `选人页 ${c}：手里没有家伙`); } }
for (const t of K) { wp = [t, 'b']; got = [];
  T.enter('cls', {}); T.pages.S.c = cls; for (const ct of [3300, 700]) { T.pages.S.ct = ct; await ready(); T.pages.S.ct = ct; look(`换人页${ct === 700 ? '亮相' : ''}`, ''); }
  T.enter('gear', {}); await ready(); look('背包', ''); T.enter('skill', {}); await ready(); look('技能页', ''); T.enter('ach', { tab: 'title' }); T.pages.S.a = m0.titles?.[0]?.id; await ready(); look('试戴称号', '');
  T.enter(); T.h.x = 2300; await ready(); look('镇上', ''); got = [{ sword: 's1', fist: 's1', gun: 's1' }[cls]]; T.enter(); await till(() => { log = []; R(); return log.length > 1; }, 120); look('学会新招', ''); got = []; T.tip?.reset?.();
  for (const win of [true, false]) { const go = () => T.resultPage({ win, grade: { n: win ? 'S' : 'C' }, s: { time: 172, best: 64, hurt: 3, breaks: 4, perfect: 2 }, dun: 'f3', diff: 1, exp: 640, from: { lv: 59, exp: 40, need: 900 }, loot: [], mats: [['gold', 860]], gems: [], card: null }); go(); R(40); await till(() => { go(); drew = []; R(3); return !drew.some((q) => q.id === 'res'); }, 120); R(60); look(win ? '打赢结算' : '没打赢结算', 'win'); } }
console.log(bad ? `✗ ${cls}：${bad} 处没拿好（查了 ${n} 样）` : `✓ ${cls}：选人、换人、背包、技能、称号、镇上、学会新招、结算都拿好了（${n} 样${gaps.length ? `，家伙离手最远 ${Math.max(...gaps).toFixed(0)}` : ''}）`); process.exit(bad ? 1 : 0);
