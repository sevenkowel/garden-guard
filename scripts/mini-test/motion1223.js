// 动作识别试验页的样子（开发者工具里没有人体识别，用 setData 摆出各个状态截图）：node scripts/mini-test/motion1223.js
// camOn 一直是 false：不装 <camera>，不会去开电脑的摄像头
const { open } = require('./lib');
(async () => {
  const t = await open('motion');
  const pg = await t.mp.navigateTo('/learn/motion/motion'); await t.wait(1500);
  console.log('页面', pg.path);
  await t.shot('1-start', 500);
  await pg.setData({ err: '没打开摄像头权限', errTip: '点下面的按钮，把「摄像头」打开', needSet: 'app' }); await t.shot('2-denied', 500);
  await pg.setData({ err: '隐私指引还没通过审核', errTip: '等小程序后台「用户隐私保护指引」审核通过，再来试', needSet: '' }); await t.shot('3-review', 500);
  await pg.setData({ cam: true, live: true, vkOk: true, hint: '选一个动作，点「开始」' }); await t.shot('4-ready', 2500);
  await pg.setData({ cam: true, live: true, vkOk: true, running: true, phase: 'go', count: 7, hint: '收回来！' }); await t.shot('5-go', 1500);
  await pg.setData({ cam: true, live: true, vkOk: true, running: true, phase: 'go', count: 7, hint: '看不见你啦！退后一点', warn: true }); await t.shot('6-lost', 1000);
  const rows = [['开合跳', 10, 10, 14.2, 98, 2, '全对'], ['深蹲', 10, 8, 13.9, 95, 1, '差一点，要调'], ['举手', 10, 3, 5.1, 60, 0, '手机认得太慢']].map(([name, real, count, fps, seen, ok, text], id) => ({ id, name, real, count, fps, seen, ok, text, set: '小/一般' }));
  await pg.setData({ cam: true, live: true, vkOk: true, running: false, phase: '', warn: false, hint: '数到 8 个', rows, last: rows[1], sel: 1, frame: '288×352', open: true, info: 'X Y，iOS 18，基础库 3.17.6\n画面 288×352，没转，摄像头每秒 30 帧，识别每秒 14 次，一次 52 毫秒\n23 个点，坐标是 0～1，信心 0.62～0.97', data: `squat 10 ${'0a1b2c3d'.repeat(120)}` }); await t.shot('7-result', 1000);
  await t.mp.pageScrollTo(700); await t.shot('8-result2', 800);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
