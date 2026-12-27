// 12-13 植物、Boss 台词：卡片详情（点卡换一句）、本周 Boss 弹框、地下城 Boss 出场 / 半血、每日对战种植物
// 气泡看截图，语音看有没有去下 /sprites/voice/line/ 的文件（换掉 wx.downloadFile 记下来）
// 先 MINI_SPRITE_HOST=http://localhost:8788 ./scripts/sync-core.sh（语音从本机测试服务器拿），验完再正常同步
// node scripts/mini-test/talk1213.js [card|dg|battle]
const { open, startBattle, advance } = require('./lib');
const G = `require('dom/globals.js')`;
const only = process.argv[2];
const logDl = (t) => t.call(() => { const app = getApp(); if (app.__dl) return; app.__dl = []; const od = wx.downloadFile; wx.downloadFile = (o) => { app.__dl.push(o.url); return od(o); }; });
const voices = (t) => t.call(() => (getApp().__dl || []).filter((u) => u.includes('voice/line')).map((u) => u.split('/').pop()));
const bubbles = (t) => t.get(`[...${G}.document.querySelectorAll('.talk-bub')].map((x) => x.textContent)`);
const enter = async (t) => { await t.run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await t.wait(2500); await t.closeModals(); };

async function card() {
  const t = await open('talk1213'); await enter(t); await logDl(t);
  console.log('卡', await t.get(`(() => { const S = require('web/store.js'); const D = require('web/data.js'); const d = S.derive();
    const k = [...d.unlockedPlants].find((x) => ['传说', '限定'].includes(D.PLANTS[x].rarity)) || [...d.unlockedPlants][0];
    require('web/app.js').openCard(k); return k + ' ' + D.PLANTS[k].name + ' ' + D.PLANTS[k].rarity; })()`));
  await t.wait(1500); console.log('打开说', await bubbles(t)); await t.shot('0-card', 300);
  await t.run(`${G}.document.querySelector('.tilt-wrap').click()`); await t.wait(1200); console.log('点一下', await bubbles(t));
  await t.run(`${G}.document.querySelector('.tilt-wrap').click()`); await t.wait(1200); console.log('再点', await bubbles(t));
  await t.closeModals(); await t.wait(800);
  // 本周 Boss：没有就在 derive 结果里临时塞一个（不写存档）
  console.log('Boss', await t.get(`(() => { const S = require('web/store.js'); const D = require('web/data.js'); const d = S.derive(); if (!d.boss) { const def = D.BOSSES[1]; d.boss = { key: def.key, def, total: 10, done: 4, defeated: false, hw: 0 }; require('web/app.js').render(); } return d.boss.key; })()`));
  await t.wait(1200); await t.closeModals();
  await t.run(`const b = ${G}.document.querySelector('.hm-hot[data-bm="bossinfo"]'); b && b.click()`); await t.wait(1800);
  console.log('Boss 弹框', await bubbles(t)); await t.shot('1-boss', 300);
  await t.wait(2500); console.log('下的语音', await voices(t));
  await t.mp.close();
}

async function dg() {
  const t = await open('talk1213'); await enter(t); await logDl(t);
  console.log('开 Boss 战', await t.get(`(() => { const C = require('web/dgcore.js'); const g = require('dom/globals.js'); g.location.search = '?nosync';
    return !!(g.window.__openFight && g.window.__openFight({ type: 'boss', L: 5, theme: C.THEMES[1], hpNow: 9999, onEnd: () => {} })); })()`));
  await t.wait(4000);
  await t.run(`${G}.document.querySelectorAll('.modal-bg .btn').forEach((b) => { if (b.textContent.includes('知道') || b.textContent.includes('开打')) b.click(); })`);
  await t.wait(1000); console.log('出场', await bubbles(t)); await t.shot('2-dg-in', 200);
  await t.wait(2500);
  console.log('半血', await t.get(`(() => { const w = ${G}.window; const f = w.__dgf.fight; const b = f.foes.find((x) => x.kind === 'boss'); if (!b) return '没有 Boss'; b.hp = b.maxHp * 0.4; w.__dgf.update(); return b.name; })()`));
  await t.wait(400); console.log('半血说', await bubbles(t)); await t.shot('3-dg-half', 200);
  await t.wait(2500); console.log('下的语音', await voices(t));
  await t.mp.close();
}

// 每日对战 Boss（蘑菇地图 12-13 起认出是大蘑菇巫师）：快进到 Boss 出来，拉到中间，横幅后喊一句；打到半血暴怒再喊一句
async function boss() {
  const t = await open('talk1213'); await enter(t); await logDl(t);
  console.log('开对战', await startBattle(t)); await t.wait(3000);
  // 存档里的植物太弱，等不到 Boss 就输了：临时种满几棵强的（只在这一局）
  console.log('种', await t.get(`(() => { const b = ${G}.window.__battle; let n = 0; for (const k of ['cosmic_gatling', 'sun_god', 'fortress', 'archmage', 'grape_gatling', 'ice_dragon', 'thunder_phoenix', 'popcorn_dragon']) if (b.plantKey(k)) n++; return n; })()`));
  console.log('到 Boss', await advance(t, 'st.foes.some((f) => f.boss)', 40));
  console.log('地图', await t.get(`${G}.window.__battle.state.map`));
  await t.run(`${G}.window.__battle.bossAt(0.35); ${G}.window.__battle.hold(true)`); await t.wait(1900);
  await t.run(`${G}.window.__battle.draw()`); await t.shot('5-battle-boss', 100);
  await t.run(`const b = ${G}.window.__battle; b.hold(false); b.bossHp(0.4); b.run(100); b.hold(true)`); await t.wait(1500);
  await t.run(`${G}.window.__battle.draw()`); await t.shot('6-battle-half', 100);
  await t.wait(2000); console.log('下的语音', await voices(t));
  await t.mp.close();
}

async function battle() {
  const t = await open('talk1213'); await enter(t); await logDl(t);
  console.log('开对战', await startBattle(t)); await t.wait(3000);
  console.log('到种植物', await advance(t, 'st.placing'));
  await t.run(`${G}.window.__battle.slot(0)`); await t.wait(300);
  await t.shot('4-battle-plant', 200);
  await t.wait(2500); console.log('下的语音', await voices(t));
  await t.mp.close();
}

(async () => {
  if (!only || only === 'card') await card();
  if (!only || only === 'dg') await dg();
  if (!only || only === 'battle') await battle();
  if (!only || only === 'boss') await boss();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
