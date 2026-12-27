// 12-17：选卡界面真的长按一张卡（手指按在卡里的图上），只开一张卡片页，点返回一次就回到选卡
const { open } = require('./lib');
(async () => {
  const t = await open('lpback');
  await t.run(`const b = [...document.querySelectorAll('button')].find((x) => /进入花园/.test(x.textContent)); if (b) b.click()`); await t.wait(2500);
  await t.run(`document.querySelectorAll('.modal-bg').forEach((x) => x.remove())`);
  await t.run(`require('web/battle.js').openBattle()`); await t.wait(2500);
  await t.run(`const b = document.querySelector('[data-a="pick"]'); if (b) b.click()`); await t.wait(1800);
  const count = () => t.get(`({ modals: document.querySelectorAll('.modal-bg').length, cards: document.querySelectorAll('.cp-page').length })`);
  console.log('选卡', await count());
  // 模拟手机上的长按：从卡里最里面的节点一层层往外，每层都收到一次 lp（同一个 timeStamp）
  const uids = await t.get(`(() => { let el = document.querySelector('.bt-pick .bt-deck [data-out] .ck-card') || document.querySelector('.bt-pick [data-in]'); if (el && el.firstElementChild) el = el.firstElementChild; const out = []; while (el && el.uid) { out.push(el.uid); el = el.parentNode; } return out; })()`);
  console.log('冒泡层数', uids.length);
  const ts = 123456;
  await t.call(new Function('uids', 'ts', `const pg = getCurrentPages().slice(-1)[0]; for (const i of uids) pg.lp({ timeStamp: ts, currentTarget: { dataset: { i } }, touches: [{ clientX: 100, clientY: 400 }] }); return 1;`), uids, ts);
  await t.wait(2000);
  console.log('长按后', await count());
  await t.shot('a', 200);
  await t.tapSel('.cp-back'); await t.wait(1200);
  console.log('点一次返回后', await count());
  await t.shot('b', 200);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
