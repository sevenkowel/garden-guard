// 12-15：对战里植物详情弹框要盖在底栏上面、整体不超过一屏，中间内容在框里滚（以前底部按钮被底栏挡住、上滑内容跑出框）
// node scripts/mini-test/pinfo1215.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('pinfo1215');
  console.log('开局', await startBattle(t)); await t.wait(6000);
  console.log('快进', await advance(t, 'st.wave >= 2 && st.plants.length >= 1'));
  await t.run('window.__battle.hold(true)'); await t.wait(300);
  console.log('点开详情', await t.get('window.__battle.tapPlant(0)'));
  await t.wait(800);
  const m = () => t.get(`(() => { const p = $('.bt-pinfo').getBoundingClientRect(); const b = $('.bt-bar').getBoundingClientRect(); const s = $('.bt-pi-scroll'); const k = $('.bt-pinfo .art-btn').getBoundingClientRect();
    return { 弹框: [Math.round(p.top), Math.round(p.bottom)], 底栏顶: Math.round(b.top), 按钮: [Math.round(k.top), Math.round(k.bottom)], 屏高: innerHeight, 滚动区: s ? [s.clientHeight, s.scrollHeight, s.scrollTop] : null }; })()`);
  console.log('量', await m());
  await t.shot('01_详情', 600);
  // 内容不够长时塞几段，模拟 Lv.20 那种一屏放不下的
  await t.run(`(() => { const s = $('.bt-pi-scroll'); const g = s.querySelector('.bt-pi-grow'); for (let i = 0; i < 4; i++) s.appendChild(g.cloneNode(true)); })()`);
  await t.shot('01b_变长', 800);
  // 往上滑：中间内容滚到底
  await t.run(`(() => { const s = $('.bt-pi-scroll'); s.scrollTop = 9999; s.dispatchEvent(new Event('scroll')); })()`);
  await t.shot('02_滚到底', 800);
  console.log('滚后', await m());
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
