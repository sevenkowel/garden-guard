// 12-15：答题选项答对后不折行、字不压对号（两列只给 3 个字宽以内的）；对战出战页羁绊条只放图标；光环调淡
// node scripts/mini-test/quiz1215.js
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('quiz1215');
  console.log('选人', await t.run(`btn('进入花园').click()`)); await t.wait(4000); await t.closeModals();
  await t.run(`require('web/study.js').runQuiz([{ type: 'choice', q: 'strong 是什么意思？', opts: ['友好的', '英语课', '强壮的', '瘦的'], a: '强壮的' }, { type: 'choice', q: '哪一句是李白写的？', opts: ['床前明月光', '春眠不觉晓', '白日依山尽', '锄禾日当午'], a: '床前明月光' }], { title: 'Boss 的知识护盾：答对就破' })`);
  await t.wait(1500);
  console.log('两列', await t.get(`$('.ms-opts').className`));
  // 对号那段（.p3r）应该是 49×48（图 148×144），答错的 34×48（102×144），普通的 25×48（76×144）
  const caps = () => t.get(`[...document.querySelectorAll('.ms-opts button')].map((b) => { const r = b.querySelector('.p3r').getBoundingClientRect(); return (b.className || '普通') + ' ' + Math.round(r.width) + '×' + Math.round(r.height); })`);
  console.log('答前', await caps());
  await t.run(`$('[data-opt="强壮的"]').click()`); await t.wait(1500);
  console.log('答对两列', await caps());
  await t.shot('01_答对两列', 300);
  await t.run(`$('[data-next]').click()`); await t.wait(1000);
  await t.run(`$('[data-opt="春眠不觉晓"]').click()`); await t.wait(1500);
  console.log('答错一列', await caps());
  await t.shot('02_答错一列', 300);
  await t.run(`$('[data-opt="床前明月光"]').click()`); await t.wait(1500);
  console.log('再答对一列', await caps());
  await t.shot('02_答对一列', 300);
  await t.closeModals(); await t.wait(800);
  await t.run(`require('web/battle.js').openBattle()`); await t.wait(3500);
  await t.run(`const b = $('.bt-bonds'); b && b.scrollIntoView && b.scrollIntoView()`); await t.wait(800);
  console.log('羁绊', await t.get(`[...document.querySelectorAll('.bt-bonds .bd-i')].map((x) => x.className + ':' + (x.querySelector('em') ? x.querySelector('em').textContent : ''))`));
  await t.shot('03_羁绊条', 600);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
