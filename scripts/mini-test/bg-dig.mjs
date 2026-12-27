// 青青世界的门口：node scripts/mini-test/bg-dig.mjs（约 8 秒）。局数和花园行动合用、没玩满能接着玩、进度不倒退、课堂本事、去学；3D 画面本身不在这里测
import { boot, sleep, testState } from './bg-lib.mjs';
process.on('unhandledRejection', (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); });
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState(), wxMore: { navigateTo() {}, getAccountInfoSync: () => ({ miniProgram: { envVersion: 'release' } }) } });
try {
  const S = m.load('web/store.js'); await m.load('web/study.js').loadLearn(); const G = m.load('learn/lib/dig-gate.js'); const B = m.load('learn/lib/raid-base.js'); const app = m.load('web/app.js');
  const wait = async () => { for (let i = 0; i < 40 && !m.app.dig; i++) await sleep(50); const o = m.app.dig; m.app.dig = null; return o; };
  const top = () => [...m.$$('.modal-bg')].pop(); const pops = async () => { for (let i = 0; i < 8; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('.m-x, [data-a="x"], [data-a="ok"], button')); await sleep(420); } };
  await sleep(500); await pops(); app.go('sport'); await sleep(500); await pops(); ok(m.$$('.lb-c').length === 8 && !!m.$('.lb-dig'), '大厅：八张海报，有青青世界');
  const task = (key) => S.addEvent({ type: 'task', key, label: '自测', sun: 5, kid: S.currentKid() }); const g0 = G.gate(); ok(!g0.free, '正式版：要算局数');
  ok(g0.left === 0 && g0.next?.go === 'task', '今天什么都没做：还没有局数，告诉 TA 先做任务'); await m.tap('.lb-dig'); await sleep(900); ok(!m.app.dig && !!top() && /任务/.test(top().textContent), '这时点海报：说清楚怎么开一局，不进去'); await pops();
  task('water'); ok(G.gate().left === 1, '做完 1 个任务：开了 1 局'); app.go('sport'); await sleep(400); await pops(); await m.tap('.lb-dig'); let o = await wait(); ok(!!o && o.rest === 600 && /第 1 局/.test(o.tip), `进去了：「${o?.tip}」`);
  ok(B.base().today === 0, '还没真的打开时不算一局'); o.start(); o.start(); ok(B.base().today === 1 && B.base().left === 0, '打开了算一局，花园行动那边也少一局');
  const P = { v: 1, c: 'abc', t: 120, stone: 9 }; o.keep(P, 300, false); ok(!S.getRaw().settings[`dig@${S.currentKid()}`] && G.loadDig(S.currentKid()).stone === 9, '玩的时候存在本机'); o.keep(P, 300, true); ok(S.getRaw().settings[`dig@${S.currentKid()}`]?.stone === 9, '离开时存进全家的数据'); o.leave(false); await sleep(200);
  await m.tap('.lb-dig'); o = await wait(); ok(o?.rest === 300 && o.save.stone === 9, '没玩满就出来，回来接着玩那一局'); o.start(); ok(B.base().today === 1, '接着玩不另算一局');
  S.setSettings({ [`dig@${S.currentKid()}`]: { ...P, t: 500, stone: 50 } }); ok(G.loadDig(S.currentKid()).stone === 50, '别的设备玩得更久：用那一份'); S.setSettings({ [`dig@${S.currentKid()}`]: { ...P, t: 10, stone: 1 } }); ok(G.loadDig(S.currentKid()).stone === 9, '别的设备的旧进度：不会倒退');
  o.keep({ ...P, t: 900 }, 0, true); o.leave(false); await sleep(200); ok(G.gate().left === 0 && !G.gate().rest, '天黑了：这一局玩完'); task('hw_all'); ok(G.gate().left === 1, '作业写完：再开 1 局');
  const u = G.skillOf(S.currentKid()); ok(!!u.name && !u.ok, `大方锤要学「${u.name}」，还没学会`); for (const [g, n] of [['一年级', '认识立体图形'], ['二年级', '表内乘法（一）'], ['三年级', '长方形和正方形'], ['四年级', '平行四边形和梯形'], ['五年级', '小数乘法']]) { S.setProfile({ grade: g }); const s = G.skillOf(S.currentKid()); if (s.name !== n) ok(false, `${g} 是「${s.name}」`); }
  S.setProfile({ grade: '四年级' }); await m.tap('.lb-dig'); o = await wait(); o.leave(true); await sleep(900); ok(m.doc.body.textContent.includes('平行四边形和梯形'), '点「去学」：打开那个单元'); await pops();
  S.addEvent({ type: 'lesson', unit: '4a5', name: '平行四边形和梯形', subj: '数学', key: 'math_lesson', cat: 'study', correct: 5, total: 5, sun: 0, wrong: [] }); ok(G.skillOf(S.currentKid()).ok, '学会以后大方锤能换了');
} catch (e) { bad++; console.log('✗', e.stack); }
console.log(bad ? `${bad} 处不对` : '全部通过'); process.exit(bad ? 1 : 0);
