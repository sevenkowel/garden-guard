// 旧地下城主角打架，34 套逐套在真游戏里走一遍：node scripts/mini-test/bg-dgheroes.mjs boy|girl [武器…]（一个人 17 套约 50 秒；截图 out/dgheroes-boy.jpg，一行一套）
// 每套做六样：站着打（两下 + 最后一下）、跑着打、站着挨打、跑着挨打、转身（站着、跑着各一次）、闪开。查：
//   · 每一帧都是连人带家伙整张画的（<人>_f_ / <人>_r_），没有一帧落回老画面，所以武器一直在手里
//   · 人的大小从头到尾一样（画的时候只有闪开、挨打时压扁拉长一点点）；整张画里头一样大由 scripts/od-run.py 切图时对过
//   · 跑着打（迎着怪跑、背着怪退都打）：抬手 → 打出去 → 收势按先后来，打完接着跑，跑的三格挨个走（退的时候倒着走），没有一格停住不动超过 0.13 秒（打中时整个画面停的那一下不算）
import fs from 'node:fs'; import { createCanvas } from '@napi-rs/canvas'; import { fileURLToPath } from 'node:url'; import { boot, sleep, testState } from './bg-lib.mjs';
process.on('unhandledRejection', (e) => { console.log('✗', e); process.exit(1); }); const t0 = Date.now(); setTimeout(() => { console.log('✗ 超过限时，停了'); process.exit(1); }, (+process.env.LIMIT || 480) * 1000);
const [LOOK = 'boy', ...arg] = process.argv.slice(2); const ALL = ['', 'sword', 'knight', 'can', 'slingshot', 'staff', 'hammer', 'vine_whip', 'bow', 'frost_hoe', 'thunder_rake', 'sun_staff', 'comet_can', 'set_nut', 'set_frost', 'set_flame', 'set_scarecrow'];
const list = arg.length ? arg.map((x) => (x === '-' ? '' : x)) : ALL; let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const MS = 16; const HOLD = 130;
const m = await boot({ storage: testState(), width: 390, height: 844 }); m.load('web/dungeon.js'); const win = m.load('dom/globals.js').window; win.location.search = '?nosync'; await sleep(400); const rows = []; const Z = 150;
const one = async (hv) => {
  const name = `${LOOK === 'girl' ? '女' : '男'} ${hv || '小铲子'}`; const Y = await win.__openRun({ mode: 'dungeon', theme: 'ice', as: [LOOK, hv], onEnd() {} }); if (!Y) { ok(false, `${name} 打不开 ${m.errors.slice(0, 3)}`); process.exit(1); }
  const c = m.$('canvas.da-cv'); const { g, st, rig } = Y; st.hold = true; const cells = []; const err = []; const fail = (t) => { if (!err.includes(t)) err.push(t); }; let ticks = 0; const step = g.step.bind(g); g.step = (dt) => { ticks++; return step(dt); }; /* 这一帧规则走没走：打中时整个画面停一下（顿帧），那几帧不走 */ const hurt = g.hurtHero.bind(g); g.hurtHero = () => {};
  // 每画一次主角记一笔：哪张图、第几格、缩几倍
  const draw = rig.draw; let big = 0; let sq = 0; let fresh = null; rig.draw = (K, o) => { const S = []; const c0 = K.ctx; const ctx = new Proxy({}, { get: (_, k) => { const v = c0[k]; return typeof v !== 'function' ? v : (...a) => { if (k === 'scale') S.push([Math.abs(a[0]), Math.abs(a[1])]); return v.apply(c0, a); }; }, set: (_, k, v) => { c0[k] = v; return true; } }); const r = draw.call(rig, { ...K, ctx }, o); fresh = r ? { ...rig.pose, ticks, act: o.act, t: o.t, legs: o.legs, x: g.p.x, y: g.p.y, face: g.p.face, z: S[0], s: S[1], size: o.h } : null; return r; };
  for (let i = 0; i < 400; i++) { st.render(MS); if (fresh && /^[fr]_/.test(fresh.n)) break; if (i % 20 === 19) await sleep(60); if (g.foes.length) { g.foes[0].x = g.p.x + 90; g.foes[0].y = g.p.y; } } // 走进第一间、等图下好
  let side = 1; let far = 90; const pin = () => { for (const f of g.foes) { f.hp = f.maxHp = 1e6; f.x = g.p.x + side * 400; f.y = g.p.y - 200; } const f = g.foes[0]; if (f) { f.x = g.p.x + side * far; f.y = g.p.y; } };
  const shot = () => { const q = st.w / g.width; const r = c._off.width / st.w; const o = createCanvas(Z, Z); o.getContext('2d').drawImage(c._off, (g.p.x - 58) * q * r, (g.p.y - 100) * q * r, 116 * q * r, 116 * q * r, 0, 0, Z, Z); cells.push(o); };
  const log = []; const go = (n, what, { mv = null, lead = 0, until = null, every = 0 } = {}) => { const L = []; for (let i = 0; i < n; i++) { if (mv) { if (g.p.x < 90) mv[0] = 1; if (g.p.x > g.width - 90) mv[0] = -1; if (lead) side = mv[0] * lead; } pin(); g.p.inv = 0; const q = st.w / g.width; if (mv) { st.scene.down(9, 200 * q, 600 * q); st.scene.move(9, (200 + mv[0] * 48) * q, 600 * q); } fresh = null; ticks = 0; st.render(MS); const p = fresh; if (!p) { fail(`${what}：主角没画出来`); continue; }
    if (g.phase !== 'fight' && g.phase !== 'boss') fail(`${what}：没在打架（${g.phase}）`); L.push(p); log.push(p); if (!/^[fr]_/.test(p.n)) fail(`${what}：落回老画面 ${p.n}`); if (!big) big = p.z[0]; if (Math.abs(p.z[0] / big - 1) > 1e-6 || Math.abs(p.z[1] / big - 1) > 1e-6 || p.size !== 78) fail(`${what}：人的大小变了`); const k = Math.max(Math.abs((p.s?.[0] || 1) - 1), Math.abs((p.s?.[1] || 1) - 1)); sq = Math.max(sq, k); if (k > (p.act === 'dash' ? 0.13 : 0.035)) fail(`${what}：压扁拉长太多 ${k.toFixed(3)}`);
    if (every && i % every === 0) shot(); if (until && until(L, p)) break; } if (mv) st.scene.up(9); return L; };
  const has = (L, n, i) => L.some((p) => p.n.startsWith(n) && p.i === i); const all = (L, n, I, what) => { const miss = I.filter((i) => !has(L, n, i)); if (miss.length) fail(`${what}：少了第 ${miss.map((i) => i + 1)} 格`); };
  const T = (w) => { if (process.env.WHY) console.log(`  ${w} ${log.length} 帧 ${Date.now() - t0} 毫秒`); }; T('开始');
  // 1 站着打：两下都要看见；有「最后一下」的武器还要看见大抬手、重击
  let L = go(500, '站着打', { until: (x) => [1, 2, 3, 5, 6].every((i) => has(x, 'f_', i)) && (!g.w.wave || has(x, 'f_', 8)), every: 40 }); all(L, 'f_', [1, 2, 3, 4, 5, 6], '站着打'); if (L.some((p) => p.n.startsWith('r_') && p.i !== 8)) fail('站着打：腿在跑'); shot();
  T('2 跑着打之前');
  // 2 跑着打：迎着怪跑、背着怪退，各打满三下，看步子断没断。迎着跑三格顺着走，边打边退时腿倒着走（dgrun-ui.js 的 ran），收完势也按那个方向接上
  let hold = 0; for (const [lead, what] of [[1, '跑着打'], [-1, '退着打']]) {
    let still = 0; L = go(900, what, { mv: [1], lead, until: (x, p) => p.i < 3 && x.filter((a, i) => a.i === 3 && x[i - 1]?.i !== 3 && a.n.startsWith('r_')).length >= 3 && x.slice(-16).every((a) => a.i < 3), every: 60 }); all(L, 'r_', [0, 1, 2, 3, 4, 5], what); let way = 0;
    for (let i = 1; i < L.length; i++) { const a = L[i - 1]; const b = L[i]; const d = Math.sign(b.legs - a.legs); if (d === lead) way++; const dx = b.x - a.x; if (b.legs != null && a.legs != null && Math.abs(dx) > Math.abs(b.y - a.y) && Math.abs(dx) > 0.3 && a.face === b.face && d !== Math.sign(dx * b.face)) fail(`${what}：往${dx * b.face > 0 ? '前' : '后'}走，腿却${d ? '反着迈' : '没动'}`); if (a.n === b.n && a.i === b.i) { if (b.ticks) still += MS; /* 两次打中挨得近，顿帧连着停，人、怪都不动，不算腿停住（27-1-2，主线换成 50 号种子也会碰上）*/ if (b.n.startsWith('r_') && b.i !== 8) hold = Math.max(hold, still); continue; } still = 0; if (!a.n.startsWith('r_') || !b.n.startsWith('r_') || a.i === 8 || b.i === 8) continue;
      const good = b.i === 3 || (a.i < 3 && b.i === (a.i + d + 3) % 3) || (a.i >= 3 && a.i < 5 && b.i === a.i + 1) || (a.i === 5 && b.i === (d < 0 ? 2 : 0)); if (!good) fail(`${what}：第 ${a.i + 1} 格跳到第 ${b.i + 1} 格，步子断了`); }
    if (way < L.length * 0.6) fail(`${what}：没怎么${lead > 0 ? '迎着跑' : '往后退'}（${L.length} 帧里 ${way} 帧）`); /* 碰墙掉头、还没转向怪的那几帧不算 */ } if (hold > HOLD) fail(`跑着打：有一格停了 ${hold} 毫秒`); side = 1;
  T('3 挨打之前');
  // 3 挨打：站着、跑着各一下
  const hit = (mv, what) => { go(30, what, { mv, until: (x, p) => p.act !== 'atk' }); g.p.atkT = 9999; /* 出手先歇着：同一帧出手会把挨打盖掉 */ g.p.inv = 0; g.p.shield = 0; g.H.dodge = 0; g.p.hp = g.p.max = 1e6; hurt(5); const x = go(22, what, { mv, every: 6 }); all(x, 'r_', [6, 7], what); g.p.atkT = 100; const u = x.filter((p) => p.act === 'hurt'); if (!u.length) fail(`${what}：没挨到`); if (u.some((p) => !(p.n.startsWith('r_') && p.i >= 6 && p.i <= 7))) fail(`${what}：挨打的时候换了别的图`); return x; }; hit(null, '站着挨打'); go(20, '歇一下'); hit([1], '跑着挨打');
  T('4 转身之前');
  // 4 转身：怪换到另一边，先露正面再朝过去
  for (const [mv, what] of [[null, '站着转身'], [[1], '跑着转身']]) { go(60, what, { mv, until: (x, p) => p.act === 'ready' && p.t !== undefined && g.p.atkT > 150 }); const f = rig.pose.f; side = -side; const x = go(24, what, { mv }); const i = x.findIndex((p) => p.n.startsWith('r_') && p.i === 8); if (i < 0) fail(`${what}：没露正面`); if (x[x.length - 1].f === f) fail(`${what}：没转过去`); if (x.filter((p) => p.i === 8).length * MS > 100) fail(`${what}：正面停太久`); shot(); }
  T('5 闪开之前');
  // 5 闪开
  go(60, '闪开', { until: (x, p) => p.act === 'ready' }); g.p.dash = 0; g.p.dashT = 0; if (!g.dash()) fail('闪开：没闪出去'); L = go(12, '闪开', { every: 5 }); if (!L.some((p) => p.act === 'dash')) fail('闪开：没看到'); if (L.some((p) => p.act === 'dash' && !(p.n.startsWith('r_') && [2, 8].includes(p.i)))) fail('闪开：换了别的图'); go(30, '闪完');
  ok(!err.length, `${name}：${err.length ? err.join('；') : `六样都对（看了 ${log.length} 帧，跑着打最久一格 ${hold} 毫秒，压扁最多 ${(sq * 100).toFixed(0)}%）`}`); rows.push(cells); try { Y.close('quit'); } catch { /* 已经在收尾 */ } await sleep(120); m.$$('.modal-bg').forEach((x) => x.remove());
}
for (const hv of list) { try { await one(hv); } catch (e) { ok(false, `${hv || '小铲子'} 出错：${e.stack?.split('\n').slice(0, 4).join(' | ')}`); process.exit(1); } } // 假环境会吞掉错误，不接住就一直空等
const N = Math.max(...rows.map((r) => r.length)); const out = createCanvas(N * (Z + 4), rows.length * (Z + 4)); const x = out.getContext('2d'); rows.forEach((cs, r) => cs.forEach((k, i) => x.drawImage(k, i * (Z + 4), r * (Z + 4)))); fs.writeFileSync(fileURLToPath(new URL(`./out/dgheroes-${LOOK}.jpg`, import.meta.url)), out.toBuffer('image/jpeg', 86)); m.report(ok); console.log(`用时 ${Math.round((Date.now() - t0) / 1000)} 秒`); process.exit(bad ? 1 : 0);
