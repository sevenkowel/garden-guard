// 看对战特效的真实样子（12-31 重画那批）：node scripts/mini-test/fx-look.mjs <存成什么名字> <地图> 植物,植物,…（种在前几个坑） [从几毫秒,隔几毫秒,拍几张]
// OLD=1 换回旧图再拍一遍（同一局、同一刻，好对比）；ON=star,cannon 顺便放一炮。存到 mini-test/out/fx/<名字>-new|old-<几>.jpg，按真实清晰度
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const OUT = fileURLToPath(new URL('./out/fx/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
const [name = 'a', map = 'meadow', plants = 'pea,star,sunflower', when = '1500,120,8'] = process.argv.slice(2); const old = !!process.env.OLD; const [t0, gap, n] = when.split(',').map(Number);
const m = await boot({ storage: testState() });
m.$$('.modal-bg').forEach((x) => x.remove()); m.load('dom/globals.js').location.search = '?nosync'; const win = m.load('dom/globals.js').window;
if (old) { const { FX4, FX4_ONE } = m.load('web/redraw.js'); FX4.clear(); FX4_ONE.clear(); }
const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js'); const deck = plants.split(',');
runBattle({ deck: [...new Set(deck)].slice(0, 8), st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map }, onEnd: () => {} });
for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
const b = win.__battle; const T = win.__battleTest; await sleep(300);
const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('.nq [data-quit]') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(8); }
const order = T.slots().map((q, i) => [q.y, i]).sort((x, y) => x[0] - y[0]).map((q) => q[1]); deck.forEach((k, i) => T.put(order[i + 1], k)); T.wipe(); b.run(600);
deck.forEach((_, i) => T.pin(order[i + 1], ['normal', 'cone', 'bucket'][i % 3], 2, 0.16)); if (process.env.AWAKE) deck.forEach((_, i) => T.awake(order[i + 1]));
let t = 0; let k = 0; await sleep(700); // 等图下好
while (k < n) { if (!go()) await sleep(5); b.run(20); t += 20; if (t % 200 === 0) await sleep(4); if (t >= t0 + k * gap) { b.draw(); m.shot(m.$$('canvas.game').at(-1), `${OUT}${name}-${old ? 'old' : 'new'}-${k}.jpg`); k++; } }
console.log(name, old ? '旧' : '新', T.dims(), '画出错', b.frames()[1], [...new Set(m.errors)].slice(0, 3).join(' | ')); m.end(); process.exit(0);
