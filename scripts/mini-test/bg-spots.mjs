// 小程序后台自测 · 花园行动随机探索：node scripts/mini-test/bg-spots.mjs（约 30 秒）。八种空地各玩一遍、六种奇遇各放一遍、天气、结算和收集册，截图 out/bg-spot-*.jpg
import { boot, sleep, testState } from './bg-lib.mjs'; import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('./out/', import.meta.url)); let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const hyp = Math.hypot;
const m = await boot({ storage: testState() });
try {
  for (let i = 0; i < 6 && m.$('.modal-bg'); i++) await m.tap(m.$$('.modal-bg button').pop());
  const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const study = m.load('web/study.js'); await study.loadLearn(); const e0 = m.errors.length;
  const { openRaid } = m.load('learn/lib/raid.js'); const { runRaid } = m.load('learn/lib/raid-game.js'); const M = m.load('learn/lib/raid-map.js'); const SPT = m.load('learn/lib/raid-spots.js');
  const X = openRaid({ packs: study.raidPacks(), subj: 'math', zh: { can: () => false, say() {} }, grade: 4 }); await sleep(900); const cv = m.$('canvas.rd-cv'); const st = X.st; const shot = (n) => { if (X.st.scene?.wild) for (let i = 0; i < 40; i++) st.scene.draw(1); st.render(16); m.shot(cv, `${OUT}bg-spot-${n}.jpg`, { turn: true }); };
  const asker = { next: () => null, miss() {} }; const game = (o = {}) => { const r = runRaid(st, { grade: 4, asker, op: { key: 'assault' }, onEnd() {}, ...o, force: { wx: 'sun', meets: ['map', 'fly'], ...o.force } }); r.skip(); st.scene = r; st.hold = true; r.sceneAt.length = 0; r.plan.length = 0; r.wild.plan.length = 0; return r; };
  const run = (r, ms, tick) => { for (let i = 0; i < ms / 33 && !r.ended; i++) { tick?.(); r.step(33); } }; const calm = (r) => { r.foes.length = 0; }; const at = (r, x, y) => { r.me.x = x; r.me.y = y; r.me.vx = r.me.vy = 0; };
  // ---------- 八种空地 ----------
  for (const [i, k] of SPT.SITES8.entries()) {
    const r = game({ map: M.MAPS[i % 2 ? 'snow' : 'town'], force: { sites: [k] } }); const w = r.wild; const s = w.sites[0]; const { me } = r; calm(r); ok(s?.k === k, `摆出${M.FINDS.find((f) => f.k === k).n}`); at(r, s.x + 60, s.y + 80); run(r, 700); ok(r.stat.found.includes(k), '走近了算发现');
    if (k === 'pond') { const n = r.boxes.length; const g = s.pads[s.good]; await sleep(250); shot(k); at(r, s.x, s.y); ok(w.water(me), '水里走得慢'); at(r, g.x, g.y); run(r, 100); ok(r.boxes.length === n + 1, '踩到那片荷叶，箱子出来'); }
    if (k === 'camp') { me.hp = 40; me.hurtAt = -1e9; run(r, 5000); ok(me.hp > 70 && me.hp < 95, `火堆边 5 秒回到 ${Math.round(me.hp)}`); await sleep(250); shot(k); }
    if (k === 'mole') { const z = r.boxes && M.FOES.normal; at(r, s.ends[0].x, s.ends[0].y + 24); const q = { ...game0(r), f: z }; r.foes.push(q); q.st = 'chase'; q.x = me.x - 120; q.y = me.y; const a = r.wild.near(); ok(a?.t === '钻进地道', '洞口有按钮'); await sleep(200); shot(k); a.go(); run(r, 1200); ok(hyp(me.x - s.ends[1].x, me.y - s.ends[1].y) < 60, '从另一头出来'); run(r, 1400); ok(q.st !== 'chase', '怪找不着人了'); }
    if (k === 'tomb') { at(r, s.x, s.y + 60); run(r, 200); ok(r.foes.length === 2, '钻出 2 只怪'); await sleep(200); run(r, 200); shot(k); const n = r.boxes.length; for (const z of [...r.foes]) r.hitFoe(z, 999); run(r, 200); ok(r.boxes.filter((b) => b.kind === 'find').length === 1 && r.boxes.length > n, '打完出箱子'); }
    if (k === 'cannon') { at(r, s.x - 40, s.y + 40); const l = [0, 1, 2].map((j) => ({ ...game0(r), x: s.x + 220 + j * 30, y: s.y + 20 + j * 12, st: 'chase' })); r.foes.push(...l); me.face = 0; run(r, 60); const x0 = l.map((z) => z.x); r.wild.near().go(); await sleep(150); shot(k); run(r, 700); ok(s.n === 7 && l.every((z, j) => z.dead || z.x > x0[j] + 30), '水炮把三只都冲开了'); }
    if (k === 'fount') { at(r, s.x + 30, s.y + 50); me.hp = 20; me.ar = 0; let a = w.near(); a.go(); ok(me.hp === 20 && !s.done, '没东西丢，不会白用'); r.put('pencil'); r.put('bear'); a = w.near(); ok(a.from[0] === 'pencil' && !!a.more, '先丢便宜的，还能换一件'); run(r, 60); await sleep(200); shot(k); a.go(); ok(me.hp === me.max && me.ar === me.arMax && r.bag.length === 1 && s.done, '血和护甲都满了，少了一件'); }
    if (k === 'stall') { at(r, s.x + 20, s.y + 40); r.put('pencil'); r.put('pencil'); const a = w.near(); ok(a.to && M.ITEMS[a.to].q === M.ITEMS.pencil.q + 1, '换到的高一级，换之前就看得见'); run(r, 60); await sleep(200); shot(k); a.go(); ok(r.bag.length === 1 && r.bag[0].k === a.to && s.n === 1, '2 件换 1 件'); }
    if (k === 'egg') { at(r, s.x + 40, s.y + 40); run(r, 6000, () => { calm(r); me.hp = me.max; }); await sleep(200); shot(k); run(r, 11000, () => { calm(r); }); ok(!!w.pal, '守满 15 秒孵出小伙伴'); const z = { ...game0(r), x: me.x + 120, y: me.y, st: 'chase', hp: 40, max: 40 }; r.foes.push(z); me.face = 0; me.hp = me.max; run(r, 2500, () => { me.hp = me.max; }); ok(z.hp < 40, '小伙伴会帮忙打'); shot('pal'); }
    r.stop(); }
  function game0(r) { const q = runRaid(st, { grade: 4, asker, op: { key: 'assault' }, onEnd() {} }); q.stop(); st.scene = r; return { ...q.foes.find((z) => z.k === (r.map.key === 'snow' ? 'snowman' : 'normal') && !z.el) || q.foes.find((z) => !z.f.boss && !z.f.fly && !z.el), hp: 9, max: 9 }; }
  // ---------- 六种奇遇 ----------
  for (const [i, k] of SPT.MEETS6.entries()) {
    const r = game({ map: M.MAPS[i % 2 ? 'snow' : 'town'], force: { meets: [k, k] } }); const { me, wild: w } = r; calm(r); let got = false; for (let j = 0; j < 30 && !got; j++) got = w.start(k); ok(got, `放出${M.FINDS.find((f) => f.k === k).n}`); const q = w.meets[0]; const n = r.boxes.length; at(r, q.x - 90, q.y + 40);
    run(r, 120); await sleep(150); shot(k); ok(r.stat.found.includes(k), '走近了算发现');
    if (k === 'map') { at(r, q.x, q.y); run(r, 60); ok(!!q.to, '捡起来就有红叉'); at(r, q.to.x + 40, q.to.y); run(r, 1000, () => calm(r)); shot('dig'); at(r, q.to.x, q.to.y); run(r, 2500, () => calm(r)); ok(q.done && r.boxes.length === n + 1, '挖出宝箱'); }
    if (k === 'thief') { const x0 = hyp(q.z.x - me.x, q.z.y - me.y); run(r, 1500); ok(hyp(q.z.x - me.x, q.z.y - me.y) > x0 + 30, '背包怪见人就跑'); r.hitFoe(q.z, 999); run(r, 100); ok(r.boxes.some((b) => b.kind === 'sack'), '打倒掉下背包'); }
    if (k === 'lamps') { const bad2 = q.l[q.seq[2]]; at(r, bad2.x, bad2.y); run(r, 60); ok(q.i === 0 && !q.done, '走错了从头看，不罚'); at(r, q.x, q.y); run(r, 1500, () => calm(r)); shot('lamps2'); for (const j of q.seq) { at(r, q.l[j].x, q.l[j].y); run(r, 60); at(r, q.x, q.y + 0); run(r, 60); } ok(q.done && r.boxes.length === n + 1, '照着顺序走完出宝箱'); }
    if (k === 'bunny') { at(r, q.x + 30, q.y); run(r, 60); ok(q.go && w.home(), '小兔跟上来'); at(r, q.x + 200, q.y); run(r, 1500, () => calm(r)); ok(hyp(q.x - me.x, q.y - me.y) < 90, '一直跟着'); }
    if (k === 'meteor') { run(r, 4000, () => calm(r)); ok(r.boxes.some((b) => b.kind === 'star'), '落地有流星石'); await sleep(150); shot('star'); }
    if (k === 'fly') { run(r, 25000, () => { calm(r); if (!q.done) at(r, q.x - 60, q.y + 10); }); ok(q.done && r.boxes.length === n + 1, '跟着萤火虫找到箱子'); }
    r.stop(); }
  // ---------- 天气：看得多远、小地图 ----------
  for (const [k, map] of [['fog', 'town'], ['rain', 'town'], ['rain', 'snow'], ['moon', 'town'], ['sun', 'town']]) { const r = game({ map: M.MAPS[map], force: { wx: k } }); at(r, 1040, 1500); run(r, 300); r.me.hp = r.me.max; await sleep(200); shot(`wx-${k}-${map}`); r.stop(); }
  { const r = game({ force: { wx: 'fog' } }); r.stop(); const l = []; for (let i = 0; i < 400; i++) l.push(SPT.pickWeather()); const sun = l.filter((x) => x === 'sun').length / 400; ok(sun > 0.4 && sun < 0.6 && new Set(l).size === 4, `一半是晴天（${Math.round(sun * 100)}%）`); }
  // ---------- 不去理它也不会停住、不弹东西 ----------
  { const r = game(); for (const k of SPT.MEETS6) for (let j = 0; j < 30 && !r.wild.start(k); j++); run(r, 30000, () => { calm(r); r.me.hp = r.me.max; }); ok(!r.panel && !r.ended, '不理它照样玩，没有弹框'); r.stop(); }
  // ---------- 结算、收集册、大厅 ----------
  st.hold = false; const base = { why: 'ok', correct: 3, total: 4, best: 3, kills: 9, elite: 1, sec: 251, value: 33000, keep: ['pencil', 'bear', 'cup'], gone: [], words: [], wrong: [], rightIds: [], ru: {}, con: ['a'], pay: ['pencil', 'bear'], bunny: 'bear', subj: 'math', cons: [{ k: 'a', text: '搜 5 个箱子', pay: 'pencil' }, { k: 'b', text: '打倒 12 只', pay: 'cup' }, { k: 'c', text: '从半路小门撤离', pay: 'bear' }] };
  X.settle({ ...base, more: { found: ['pond', 'cannon', 'egg', 'map', 'bunny'], coin: 3000 } }); await sleep(1800); shot('settle'); X.settle({ ...base, more: { found: ['pond', 'stall'] } }); await sleep(200); const B = m.load('learn/lib/raid-base.js'); ok(B.base().finds.size === 6, `收集册 ${B.base().finds.size} 格亮着`);
  X.pages.finds(); await sleep(500); shot('book'); X.lobby(); await sleep(500); shot('lobby'); X.close();
  ok(m.errors.length === e0, `没有报错 ${[...new Set(m.errors.slice(e0))].slice(0, 2).join(' | ')}`);
} catch (e) { ok(false, `中断：${e.stack.split('\n').slice(0, 5).join(' ')}`); }
m.end(); process.exit(bad ? 1 : 0);
