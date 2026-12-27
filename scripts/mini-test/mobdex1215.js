// 12-15：图鉴里地下城怪物、地头怪能打开详情页；有台词的怪物、Boss 详情页列出台词，点一句放语音
// node scripts/mini-test/mobdex1215.js
const { open } = require('./lib');
(async () => {
  const t = await open('mobdex1215');
  console.log('选人', await t.run(`btn('进入花园').click()`)); await t.wait(4000); await t.closeModals();
  console.log('去我的', await t.run(`$('[data-go="me"]').click()`)); await t.wait(2500);
  await t.run(`const s = document.scrollingElement || document.documentElement; const r = $('.me-rooms'); r.scrollIntoView && r.scrollIntoView()`); await t.shot('00_我的', 6000);
  console.log('加号', await t.get(`(() => { const b = $('.shelf-slot.empty b'); return b ? getComputedStyle(b).fontSize : null; })()`));
  console.log('去图鉴', await t.run(`$('[data-bm="zdex"]').click()`)); await t.wait(2500);
  console.log('卡数', await t.get(`document.querySelectorAll('[data-zdex]').length`));
  await t.run(`const ok = [...document.querySelectorAll('[data-zdex^="mob:"]')].filter((x) => !x.className.includes('unknown')); console.log('见过的怪', ok.length); (ok.find((x) => /pumpkin|worm|scarecrow|crow|jelly|snail|toad|shaman|hedgehog|snowball|sprite|walrus|slime|lizard|golem|moth|hound|mage|gargoyle|drummer|meadow|farm|volcano|orchard|beach|snow_|moon/.test(x.dataset.zdex)) || ok[0]).click()`); await t.wait(2500);
  console.log('详情', await t.get(`(() => { const m = $('.md-modal'); return m ? { 名字: m.querySelector('.md-name b').textContent, 台词: m.querySelectorAll('.md-line').length } : null; })()`));
  await t.run(`const l = $('.md-modal .md-line'); l.click()`); await t.wait(600);
  await t.shot('01_稻草人', 400);
  await t.run(`$('.md-modal .md-paper').scrollTop = 260; $('.md-modal .md-paper').dispatchEvent(new Event('scroll'))`);
  await t.shot('02_滚到台词', 600);
  await t.run(`$('.md-modal [data-a="x"]').click()`); await t.wait(500);
  await t.run(`[...document.querySelectorAll('[data-zdex^="boss:"],[data-zdex^="dgboss:"]')].find((x) => !x.className.includes('unknown')).click()`); await t.wait(1500);
  console.log('Boss', await t.get(`(() => { const m = $('.md-modal'); return m ? { 名字: m.querySelector('.md-name b').textContent, 台词: m.querySelectorAll('.md-line').length } : null; })()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
