// 使用统计在小程序里（12-29，约 3 秒）：换页、玩、报错都记上，切后台就传；传不出去先攒着，下次用同一个号码再传；手机开发版不记
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const got = []; let net = false; const api = (o) => { if (!o.url.includes('/api/use')) return undefined; got.push(JSON.parse(o.data)); return net ? { ok: true } : undefined; };
const m = await boot({ storage: testState(), api });
try {
  const U = m.load('web/usage.js'); const app = m.load('web/app.js');
  app.go('shop', 'reward'); await sleep(50); const root = m.doc.createElement('div'); m.doc.body.appendChild(root); U.beat(5, { mode: 'mini', sub: 'tank', root }); U.beat(5, null); root.remove(); U.beat(5, null);
  const { crash } = m; ok(!!crash?.error && !!crash?.reject, '接住了微信的两种报错'); crash.error('MiniProgramError\n坏了 "孩子写的字"\nTypeError: 坏了\n    at draw (http://127.0.0.1/appservice/web/a.js:10:5)');
  const key = 'gg-use'; const P = m.load('web/platform.js'); m.page.onHide(); await sleep(400); const st = JSON.parse(P.storageGet(key)); const b = got[0];
  const x = b && Object.values(b.days).flatMap((d) => Object.values(d))[0]; ok(b?.pf === 'mini' && x?.g['mini:tank']?.join() === '1,5,1' && x?.p['shop/reward']?.[0] === 1, `换页、玩都记上了（${JSON.stringify(x)}）`); ok(b?.err[0]?.m === '坏了 …' && /a\.js:10:5/.test(b.err[0].s), `报错记上了，引号里的字去掉了（${JSON.stringify(b?.err[0])}）`);
  ok(st.out?.id === b?.id, '没传出去：留着，号码不变'); net = true; m.page.onShow(); m.page.onHide(); await sleep(400); ok(got.length === 2 && got[1].id === b.id && !JSON.parse(P.storageGet(key)).out, '有网了用同一个号码再传，传完清掉');
} finally { m.stop?.(); }
const T = await boot({ storage: testState(), platform: 'ios' }); try { const U = T.load('web/usage.js'); U.seePage('home/'); ok(!T.load('web/platform.js').storageGet('gg-use'), '手机开发版（测试数据）不记'); } finally { T.stop?.(); }
console.log(bad ? `✗ ${bad} 处没过` : '全部通过'); process.exit(bad ? 1 : 0);
