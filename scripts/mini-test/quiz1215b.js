// 12-15：答错两次（红叉那段）和判断题的样子
const { open } = require('./lib');
(async () => {
  const t = await open('quiz1215b');
  await t.run(`btn('进入花园').click()`); await t.wait(4000); await t.closeModals();
  await t.run(`require('web/study.js').runQuiz([{ type: 'choice', q: 'thin 是什么意思？', opts: ['朋友', '强壮的', '瘦的', '美丽的'], a: '瘦的' }, { type: 'tf', q: '3 + 4 = 7', opts: ['对', '错'], a: '对' }], { title: '测' })`);
  await t.wait(1500);
  await t.run(`$('[data-opt="朋友"]').click()`); await t.wait(1200);
  await t.run(`$('[data-opt="强壮的"]').click()`); await t.wait(1500);
  console.log('答错两次', await t.get(`[...document.querySelectorAll('.ms-opts button')].map((b) => b.className).join(' ')`));
  await t.shot('01_答错两次', 300);
  await t.run(`$('[data-next]').click()`); await t.wait(1000);
  await t.run(`$('[data-opt="对"]').click()`); await t.wait(1500);
  await t.shot('02_判断题答对', 300);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
