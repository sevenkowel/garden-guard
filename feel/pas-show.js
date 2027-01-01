// 格斗家八个新被动，一个一个摆给人看：同一个场面先「没点」再「点满」。录像用：
//   HAND="import('/feel/pas-show.js').then(m=>m.run('fa1,fa2'))" TITLE=1 node feel/rec.mjs 名字 'cls=fist&way=1&diff=1&lv=50' 秒数
const N = { fa1: '长气', fa2: '贴身', fa3: '硬气', fa4: '见缝', fa5: '擒手', fa6: '顶墙', fa7: '借身', fa8: '收势' }; const SL = ['s1', 's2', 's3', 's5', 's0', 'flash', 'cradle'];
const put = (g, d, y = 50, k = 'grunt') => { const f = g.spawn(k, 0, 1); Object.assign(f, { x: g.h.x + d, y, z: 0, st: 'move', act: '', hp: 1e6, max: 1e6, cd: 1e9, face: d > 0 ? -1 : 1 }); return f; };
const at = (i, l, V) => { const k = l.find(([t]) => t === i); if (k) V.press(k[1]); };
// 每个场面：n 几帧；x 人站哪；pre 摆怪；each 每一帧做什么
const SC = {
  fa1: { n: 400, x: 420, pre: (g) => { put(g, 90); }, each: (i, g, V) => at(i, [[10, 's5'], [60, 's1'], [115, 's2']], V), say: '接三招，然后站着不动，看脚下的点' },
  fa2: { n: 190, x: 300, pre: (g) => { put(g, 205); }, each: (i, g, V) => { if (i > 20 && i % 12 === 0) V.press('atk'); }, say: '怪站在够不到的地方，一直出拳' },
  fa3: { n: 230, x: 460, pre: (g) => { put(g, 90); g.bk = put(g, -62); }, each: (i, g, V) => { at(i, [[8, 's5'], [48, 's1']], V); if (i === 82) g.bk.cd = 0; if (i > 82 && i % 10 === 0 && g.h.act !== 'hurt') V.press('atk'); if (g.bk.st === 'atk' && !g.bkn) { g.bkn = 1; g.bk.cd = 1e9; } g.bk.x = g.bk.st === 'atk' ? g.bk.x : g.h.x - 62; }, say: '接上两招，背后的怪打过来' },
  fa4: { n: 250, x: 380, pre: (g) => { put(g, 90); }, each: (i, g, V) => { const q = ['s5', 's1', 's0', 's5']; g.qi ??= 0; if (i > 10 && g.qi < 4 && i % 4 === 0) { if (g.cd[q[g.qi]] > 0) g.qi++; else V.press(q[g.qi]); if (g.qi > 2) g.qi = 4; } }, say: '三招连着按，看哪边先打完' },
  fa5: { n: 150, x: 400, pre: (g) => { put(g, 60); put(g, 150); put(g, 120, 62); for (const k of ['s2', 's3', 'flash']) g.cd[k] = 6; }, each: (i, g, V) => at(i, [[20, 's0']], V), say: '过肩摔砸到两只，看右边踢的键' },
  fa6: { n: 190, x: 800, pre: (g) => { put(g, 78); put(g, 118, 62); }, each: (i, g, V) => at(i, [[20, 's2'], [34, 's2'], [48, 's2']], V), say: '把怪踢到墙上' },
  fa7: { n: 380, x: 430, boss: 1, pre: (g) => { const b = g.boss; b.x = 560; b.y = 50; b.st = 'move'; b.act = ''; b.hp = b.max = 1e7; g.h.y = 50; }, each: (i, g, V) => { g.boss.cd = 1e9; if (g.boss.st === 'atk') g.boss.st = 'move'; at(i, [[14, 's0'], [110, 'cradle']], V); }, say: '过肩摔、地狱摇篮打大王' },
  fa8: { n: 260, x: 400, pre: (g) => { put(g, 90); g.cd.cradle = 12; g.cd.flash = 5; }, each: (i, g, V) => { at(i, [[10, 's5'], [55, 's1'], [105, 's2'], [150, 's0'], [195, 's3']], V); }, say: '打满四招震开，看最慢的那个键' },
};
export const len = (l) => l.split(',').reduce((a, k) => a + 2 * (SC[k].n + 50), 0);
export const run = async (list) => { const { V, S } = window.__feel; const L = list.split(',').flatMap((k) => [[k, 'none'], [k, `${k}:5`]]); let j = -1; let i = 0; let g0 = null;
  const next = () => { j++; if (j >= L.length) return; const [k, p] = L[j]; const c = SC[k]; S.pas = p; S.boss = !!c.boss; window.__title = `${N[k]}　${p === 'none' ? '没点' : '点满'}　　${c.say}`; window.__feel.go(); V.o.meta().stat.slots = SL; V.start('i1', S.diff, 0); g0 = null; i = 0; };
  next(); window.__each = (_, W, g) => { if (j >= L.length) return; const c = SC[L[j][0]]; if (g !== g0) { g0 = g; i = 0; if (!c.boss) { g.foes = []; g.wave = 99; } g.lock = c.boss ? [0, 1040] : [40, 960]; Object.assign(g.h, { x: c.x, y: 50, face: 1, act: '', st: '' }); for (const q in g.cd) g.cd[q] = 0; c.pre(g); } if (c.boss && i === 0 && g.boss.st === 'intro') return; g.input = { mx: 0, my: 0 }; c.each(i, g, V); if (++i >= c.n) next(); }; return len(list); };
export { N, SC, SL }; // 手机试玩屋（phone.js）也用这几个场面
