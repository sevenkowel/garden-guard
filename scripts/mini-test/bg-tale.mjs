// 木剑传说的门口和小程序画面：node scripts/mini-test/bg-tale.mjs（约 15 秒）。局数合用、没玩满能接着走、进度不倒退、阳光只给一次；画面存到 out/bg-tale.jpg
import fs from 'node:fs'; import { createCanvas } from '@napi-rs/canvas'; import { fileURLToPath } from 'node:url'; import { boot, sleep, testState } from './bg-lib.mjs';
process.on('unhandledRejection', (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); }); setTimeout(() => { console.log('✗ 超过 55 秒，停了'); process.exit(1); }, 55000);
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const W = 390; const HH = 844;
const m = await boot({ width: W, height: HH, storage: testState(), wxMore: { getAccountInfoSync: () => ({ miniProgram: { envVersion: 'release' } }) } });
try {
  const S = m.load('web/store.js'); await m.load('web/study.js').loadLearn(); const B = m.load('learn/lib/raid-base.js'); const app = m.load('web/app.js'); const win = m.load('dom/bom.js').window; const kid = S.currentKid(); const G = m.load('tale/lib/gate.js');
  const top = () => [...m.$$('.modal-bg')].pop(); const pops = async () => { for (let i = 0; i < 8; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('.m-x, [data-a="x"], [data-a="ok"], button')); await sleep(420); } };
  const T = () => win.__tale; const cv = () => m.$('canvas.da-cv'); const wait = async () => { for (let i = 0; i < 80 && !cv(); i++) await sleep(50); await sleep(700); return !!cv(); }; const suns = () => S.derive(kid).events.filter((e) => String(e.key).startsWith('tale:sun'));
  const cells = []; const snap = async () => { await sleep(500); const o = createCanvas(W, HH); o.getContext('2d').drawImage(cv()._off, 0, 0, W, HH); cells.push(o); };
  const enter = async () => { app.go('sport'); await sleep(400); await pops(); await m.tap('.lb-tale'); return wait(); };
  await sleep(500); await pops(); app.go('sport'); await sleep(500); await pops(); ok(!!m.$('.lb-tale'), '大厅里有木剑传说'); await m.tap('.lb-tale'); await sleep(900); ok(!cv() && !!top() && /任务/.test(top().textContent), '今天还没有局数：说清楚怎么开一局，不进去'); await pops();
  S.addEvent({ type: 'task', key: 'water', label: '自测', sun: 5, kid }); ok(await enter() && T().page === 'title', '做完 1 个任务：进得去，先看到标题页'); await snap(); ok(B.base().today === 0, '还没点开始，不算一局');
  T().begin(); ok(B.base().today === 1 && B.base().left === 0, '点了开始算一局，花园行动、青青世界那边也少一局'); await snap(); while (T().g.mode === 'talk') T().g.next(); await snap(); T().g.fight(['wolf', 'moth', 'golem'], { fl: 7, then: [] }); await sleep(600); await snap(); T().g.B = null; T().g.mode = 'map';
  const o = T().o; if (o) { const b0 = S.derive(kid).balance; const g1 = o.sun('ch1', '木剑传说：第一章'); const g2 = o.sun('ch1', '木剑传说：第一章'); ok(g1 === 15 && g2 === 0 && suns().length === 1 && S.derive(kid).balance === b0 + 15, `走完一章给 15 阳光，只给一次，余额真的多了（${b0} → ${S.derive(kid).balance}）`); }
  for (const ch of [2, 0]) { T().g.card = { ch, ms: 900, sun: 15 }; T().g.mode = 'card'; await sleep(200); await snap(); } T().g.card = null; T().g.mode = 'map'; // 走完一章、全部走完的卡片上写「+15 阳光」
  T().g.give('绿草药', 2); T().g.s.t = 300; T().rest = 200; T().leave(); await sleep(300); const kept = S.getRaw().settings[`tale@${kid}`]; ok(!cv() && kept?.t >= 300, '离开：画面收掉，进度存进全家的数据');
  const inn = await enter(); ok(inn && T().rest <= 201 && T().rest > 150, `没玩满就出来，回来接着走那一局（还剩 ${Math.round(T()?.rest)} 秒，存的 ${kept?.rest}）`); T().begin(); ok(B.base().today === 1 && T().g.s.bag['绿草药'] >= 2, '接着走不另算一局，东西都在'); T().leave(); await sleep(300);
  S.setSettings({ [`tale@${kid}`]: { ...kept, t: 900 } }); ok(G.loadTale(kid).t === 900, '别的设备走得更久：用那一份'); S.setSettings({ [`tale@${kid}`]: { ...kept, t: 5 } }); ok(G.loadTale(kid).t >= 300, '别的设备的旧进度：不会倒退');
  const p = G.petsOf(kid); ok(p.length >= 3 && p.length <= 5 && p.every((x) => x.name && ['atk', 'tank', 'heal', 'trick'].includes(x.k)), `带的植物：${p.map((x) => x.name).join('、')}`);
  ok(!m.errors.length, `小程序里没有报错${m.errors.length ? `：${m.errors.slice(0, 4).join(' | ').slice(0, 900)}` : ''}`); ok(!m.lost.size, `图都在${m.lost.size ? `：缺 ${[...m.lost].slice(0, 6)}` : ''}`);
  const out = createCanvas(W * cells.length, HH); cells.forEach((c, i) => out.getContext('2d').drawImage(c, i * W, 0)); fs.writeFileSync(fileURLToPath(new URL('./out/bg-tale.jpg', import.meta.url)), out.toBuffer('image/jpeg', 84));
} catch (e) { bad++; console.log('✗', e.stack); }
console.log(bad ? `${bad} 处不对` : '全部通过'); process.exit(bad ? 1 : 0);
