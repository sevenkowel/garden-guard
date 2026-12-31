// 把一件植物专属皮肤穿上，真的打一小会儿：node .agents/skills/add-skin/try.mjs <皮肤代号>（约 5 秒）
// 看：买得到、穿得上、图和声音都在、没报错；截图存到 scripts/mini-test/out/skin-<代号>-1.jpg、-2.jpg，自己打开看一眼
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { boot, sleep, testState } from '../../../scripts/mini-test/bg-lib.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const key = process.argv[2];
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  await sleep(300); m.$$('.modal-bg').forEach((x) => x.remove());
  const S = m.load('web/store.js'); await S.loadWardrobe();
  const s = S.wardrobe.get(key); if (!s) throw new Error(`wardrobe.js 里没有「${key}」（改完要先跑 ./scripts/sync-core.sh）`);
  const need = [`skins/${key}_${s.plant}_idle`, `skins/${key}_${s.plant}_breath`, `cards/stage_sample_${key}`, ...['shot', 'shot_f0', 'shot_f1', 'hit', 'hit_f0', 'hit_f1'].map((x) => `battle/fx_${key}_${x}`)];
  const lost = need.filter((f) => !fs.existsSync(`${ROOT}public/sprites/${f}.webp`)); ok(!lost.length, `图都在${lost.length ? `，缺 ${lost.join('、')}` : ''}`);
  const long = ['in', 'sk', 'win'].flatMap((k) => s[k]).filter((t) => [...t].length > 16); ok(!long.length && s.in.length === 3 && s.sk.length === 2 && s.win.length === 2, `台词 3 + 2 + 2 句，都不超过 16 个字${long.length ? `：太长 ${long.join('、')}` : ''}`);
  if (!S.derive().unlockedPlants.has(s.plant)) S.addEvent({ type: 'lab_try', a: s.plant, b: s.plant, found: s.plant, hidden: true, grow: true, cost: {}, label: '自测', sun: 0 });
  S.addEvent({ type: 'skin', key, label: '自测', sun: 0 }); S.equipSkin(s.plant, key); ok(S.wornSkin(s.plant) === key, `「${s.name}」穿上了`);

  const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const { runBattle } = m.load('learn/lib/arena.js');
  runBattle({ deck: [s.plant, 'sunflower', 'corn'], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: 'corn', onEnd: () => {} });
  for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
  await sleep(700); const b = win.__battle; const T = win.__battleTest; b.openAll(); b.plantKey(s.plant, 3); await sleep(500);
  const at = T.slots().findIndex((q) => q.k === s.plant); ok(at >= 0, '种下了'); const cast = () => T.skin3()[s.theme] || 0; const c0 = cast(); let shot = 0;
  for (let i = 0; i < 500; i++) { if (i % 70 === 0) T.pin(at, 'bucket', 3); b.run(66); if (i % 5 === 0) await sleep(2); if ([25, 140].includes(i)) { b.draw(); await sleep(80); b.draw(); m.shot(m.$('canvas.game'), `${ROOT}scripts/mini-test/out/skin-${key}-${++shot}.jpg`); } }
  ok(cast() > c0, `本事放了 ${cast() - c0} 次`); ok(!m.errors.length, `没有报错 ${[...new Set(m.errors)].slice(0, 3).join(' | ')}`);
} catch (e) { ok(false, `中断：${e.stack.split('\n').slice(0, 3).join(' ')}`); }
m.end?.(); process.exit(bad ? 1 : 0);
