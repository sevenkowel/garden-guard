// 小程序后台自测 · 宽屏铺满：node scripts/mini-test/bg-wide.mjs [宽x高]（一种尺寸约 10 秒，默认平板横屏 1180x820）
// 七张对战地图各开一局：比地图宽的屏，两边要接上画好的风景；手机竖屏不用加载。截图 out/bg-wide-<宽>-<地图>.jpg
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('./out/', import.meta.url)); const [width, height] = (process.argv[2] || '1180x820').split('x').map(Number);
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ width, height, storage: testState() });
try {
  m.$$('.modal-bg').forEach((x) => x.remove());
  const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window;
  const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js');
  for (const map of ['meadow', 'farm', 'river', 'orchard', 'beach', 'snow', 'mushroom']) {
    win.__battle = null; win.__battleTest = null; let over = false;
    runBattle({ deck: ['corn', 'dragon_fire', 'archmage'], st: { ...S.battleStatus(S.derive()), night: map === 'beach', bonusPicks: 0, map }, onEnd: () => { over = true; } });
    for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
    const b = win.__battle; const T = win.__battleTest; await sleep(400); b.draw(); let d = T.dims(); for (let i = 0; i < 60 && d.fx0 > 0 && !d.side; i++) { /* 慢机器上图读得慢：最多等 6 秒 */ await sleep(100); b.draw(); d = T.dims(); }
    ok(d.fx0 > 0 ? d.side : !d.side, `${map}：${d.w}×${d.h}，${d.fx0 > 0 ? `两边各空 ${d.fx0}，风景${d.side ? '接上了' : '没接上'}` : '地图自己就铺满，不加载两边'}`);
    m.shot(m.$$('canvas.game').at(-1), `${OUT}bg-wide-${width}-${map}.jpg`);
    m.$('#bt-quit')?.onclick?.(); for (let i = 0; i < 20 && !over; i++) { await sleep(30); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); }
  }
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
