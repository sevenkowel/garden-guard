// 小程序后台自测 · 皮肤：node scripts/mini-test/bg-skins.mjs（约 5 秒）
// 旧系列皮肤（江湖冒险、花园特战队 14 件）都穿到主人身上，一次种 12 株打几下：查报错、缺图、没换成新图的；截图 out/skins/<第几组>_<平时 / 出手>.jpg
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const OUT = fileURLToPath(new URL('./out/skins/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const src = fs.readFileSync(new URL('../../public/js/art.js', import.meta.url), 'utf8'); const i0 = src.indexOf('export const SKIN_OWNER');
const own = [...src.slice(i0, src.indexOf('\n};', i0)).matchAll(/(\w+): '(\w+)'/g)].map((x) => [x[1], x[2]]); // 新皮肤看 bg-skin3.mjs
const storage = testState(); const st0 = JSON.parse(storage['garden-guard-state-v1']); const e = st0.events[0];
own.forEach(([sk], i) => st0.events.push({ ...e, id: `mbs${i}`, type: 'skin', kind: undefined, key: sk, label: sk, sun: 0 }));
st0.kids.k1.skins = Object.fromEntries(own.map(([s, p]) => [p, s])); storage['garden-guard-state-v1'] = JSON.stringify(st0);
const m = await boot({ storage });
try {
  m.$$('.modal-bg').forEach((x) => x.remove()); m.load('dom/globals.js').location.search = '?nosync';
  const win = m.load('dom/globals.js').window; const S = m.load('web/store.js'); const A = m.load('web/art.js'); const { runBattle } = m.load('learn/lib/arena.js');
  const no = own.filter(([s, p]) => S.skinOf(p) !== s); ok(!no.length, `${own.length} 件都穿上了${no.length ? `，没穿上 ${no.slice(0, 5).join(' ')}` : ''}`);
  const NEWS = m.load('web/redraw.js').OWN_SKIN; /* 又重画过的：必须是 _own 那张，露出旧图要报 */ const old = own.filter(([s, p]) => { const u = A.plantImgUrl(p, s) || ''; return !u.startsWith('/sprites/skins/') || !u.endsWith(`_${p}${NEWS.has(`${s}_${p}`) ? '_own' : ''}_idle.webp`) || !fs.existsSync(new URL(`../../public${u}`, import.meta.url)); }); ok(!old.length, `卡片和商店里都是新图${old.length ? `，不是的 ${old.slice(0, 5).join(' ')}` : ''}`);
  const N = 12; const pick = process.argv[2] ? [Number(process.argv[2])] : Array.from({ length: Math.ceil(own.length / N) }, (_, i) => i);
  for (const g of pick) {
    const part = own.slice(g * N, g * N + N); let over = false; win.__battle = null; win.__battleTest = null;
    runBattle({ deck: part.map((x) => x[1]), st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: part[0][1], onEnd: () => { over = true; } });
    for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
    await sleep(700); const b = win.__battle; b.openAll(); part.slice(1).forEach(([, p]) => b.plantKey(p, 0)); await sleep(900);
    for (let i = 0; i < 14; i++) win.__battleTest.pin(i, 'bucket', 1);
    b.draw(); m.shot(m.$('canvas.game'), `${OUT}${g}_a.jpg`); for (let i = 0; i < 26; i++) { b.run(33); await sleep(4); if (i === 6 || i === 14) { b.draw(); m.shot(m.$('canvas.game'), `${OUT}${g}_${i === 6 ? 'b' : 'c'}.jpg`); } }
    b.run(4000); b.draw(); ok(!b.frames()[1], `第 ${g + 1} 组：${b.state.plants.length} 株，画面没出错`);
    m.$('#bt-quit')?.onclick?.(); for (let i = 0; i < 20 && !over; i++) { await sleep(30); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); }
  }
} catch (err) { ok(false, `中断：${err.stack.split('\n').slice(0, 5).join('\n')}`); }
m.report(ok); process.exit(bad ? 1 : 0);
