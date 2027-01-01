// 真的打到最后（2027-01-01）：node scripts/mini-test/bg-finish.mjs <dg|tower>。每日对战打满 10 波在 bg-lastwave.mjs
//   dg 地下城从第 1 间打到 Boss，走到开箱页；tower 爬塔打完第 10 层的大王，自己停下，走到开箱页
//   假人：地下城主角不会倒、力气大一点，祝福、走门、石碑、商人、按钮都真的走一遍。怪不搬、不秒杀，血要一下一下掉完。难不难在 sim-*.mjs 里量
import { boot, sleep, testState } from './bg-lib.mjs'; import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('./out/', import.meta.url)); const PART = process.argv[2]; if (!['dg', 'tower'].includes(PART)) { console.log('✗ 要写打哪一个：dg tower'); process.exit(1); }
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; let Y = null;
const m = await boot({ storage: testState(), spy: { 'learn/lib/dgrun-ui.js': (o) => ({ openDgRun: (a) => { Y = o.openDgRun(a); return Y; } }) } });
try {
  m.$$('.modal-bg').forEach((x) => x.remove()); m.load('dom/globals.js').location.search = '?nosync'; const win = m.load('dom/globals.js').window; const S = m.load('web/store.js');
  {
    const D = m.load('web/dungeon.js'); const app = m.load('web/app.js'); const tw = PART === 'tower'; for (let i = 0; i < 3; i++) S.addEvent({ type: 'task', cat: 'study', key: 'read', label: `自测 ${i}`, sun: 1, kid: S.currentKid() });
    const btn = { dataset: tw ? { dgtower: '1' } : { dgtheme: 'cellar' } }; D.onDungeonClick(btn, () => app.render?.()); for (let i = 0; i < 100 && !Y; i++) await sleep(100); ok(!!Y, `${tw ? '爬塔' : '地下城'}开起来了`); const { g, st } = Y; const cv = m.$('canvas.da-cv'); st.hold = true;
    const q = () => st.w / 400; const tap = (x, y) => { m.touch(cv, 'start', [[5, x * q(), y * q()]]); m.touch(cv, 'end', [[5, x * q(), y * q()]]); }; const kinds = new Set(); let boss = null; let low = 1; let shot = 0; const T0 = Date.now(); let n = 0; let doorT = 0; g.H.atk *= 4; m.mute(cv, true); const floors = new Set();
    while (!g.over && !g.cleared && Date.now() - T0 < 240e3) {
      kinds.add(g.room?.k); floors.add(g.floor); g.p.hp = g.p.max; const e = g.foes.find((f) => f.kind === 'boss' || f.boss); if (e) { boss ||= e.name || e.key || '有'; low = Math.min(low, e.hp / (e.max || e.hp)); if (!shot++) { m.mute(cv, false); st.render(33); m.shot(cv, `${OUT}bg-finish-${PART}.jpg`); m.mute(cv, true); } }
      if (g.phase === 'bless') { tap(200, (st.h / q()) * 0.5); if (++n % 20 === 0) await sleep(5); } else if (g.phase === 'quiz') { if (Y.quiz?.qs) { Y.quiz.start = true; Y.answer(Y.quiz.qs[0].a); st.render(33); Y.endQuiz(); } else await sleep(30); } else if (g.phase === 'shop') { st.render(33); g.leaveRoom(); } else if (g.phase === 'doors' && ++doorT % 30 === 1) { const d = (tw && g.floor >= 10 && g.doors.find((z) => z.k === 'exit')) || g.doors[0]; tap(d.x / (g.width / 400), d.y - 40); }
      if (g.phase === 'fight') { const f = g.foes.filter((z) => z.hp > 0).sort((a, b) => Math.hypot(a.x - g.p.x, a.y - g.p.y) - Math.hypot(b.x - g.p.x, b.y - g.p.y))[0]; const k = st.keys; for (const a of ['arrowleft', 'arrowright', 'arrowup', 'arrowdown']) k.delete(a); if (f && Math.hypot(f.x - g.p.x, f.y - g.p.y) > 70) { if (Math.abs(f.x - g.p.x) > 20) k.add(f.x > g.p.x ? 'arrowright' : 'arrowleft'); if (Math.abs(f.y - g.p.y) > 20) k.add(f.y > g.p.y ? 'arrowdown' : 'arrowup'); } } else st.keys.clear();
      st.render(33); if (++n % 30 === 0) await sleep(0);
    }
    ok(tw ? floors.size >= 10 : g.cleared, tw ? `爬了 ${floors.size} 层` : `打到最后通关了（走过 ${[...kinds].join(' ')}，第 ${g.floor} 层第 ${g.rm + 1} 间）`); ok(!!boss && low < 0.6, `大王出来过，是打倒的（${boss}，最低见到 ${Math.round(low * 100)}%）`);
    st.keys.clear(); m.mute(cv, false); for (let i = 0; i < 300 && m.$('.da-arena'); i++) { st.render(33); if (i % 5 === 0) await sleep(5); } ok(!m.$('.da-arena'), '自己收起来了'); for (let i = 0; i < 80 && !m.$('.modal-bg'); i++) await sleep(100); const t = m.$('.modal-bg')?.textContent || ''; ok(tw ? /第 1\d 层/.test(t) : /通关/.test(t), `走到了开箱页：「${t.slice(0, 24)}」`); const r = S.derive().events.filter((e) => e.type === 'dg_run').pop(); ok(tw ? r?.reached >= 10 : r?.cleared === true, '这一趟记下来了');
  }
} catch (e) { ok(false, `中断：${e.stack}`); }
m.report(ok); process.exit(bad ? 1 : 0);
