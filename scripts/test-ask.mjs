// 拍题讲解的规则自测（2026-12-29，不到 1 秒，不花钱）：算式算得对不对、不合格的配方收不收、答案对不上时讲不讲
import { createRequire } from 'node:module'; const need = createRequire(import.meta.url); const { calc, check } = need('../ask-recipe.js'); const makeAsk = need('../ask-ai.js');
let bad = 0; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; }; const copy = (x) => JSON.parse(JSON.stringify(x));
ok(calc('（12＋8）×3') === 60 && calc('1÷3×3') === 1 && calc('0.1+0.2') === 0.3 && calc('100-25*2') === 50 && calc('2-(3-5)') === 4, '算式算得对，括号、小数、先乘除都认');
ok([calc('5÷0'), calc('3+'), calc('process.exit()'), calc('2**9'), calc('x'), calc(''), calc('('.repeat(70))].every((v) => v === null), '看不懂的、除以 0 的不算，不会出错');
const RAW = '小明有 12 颗糖，小红的糖是小明的 3 倍，两人一共有多少颗？'; const none = { k: 'none', n: [], t: [] };
const GOOD = { type: 'num', a: '48', opts: [], expr: '12+12*3', unit: '颗', lesson: '3a5', point: '倍的认识', end: '先算出一份，再加起来', steps: [
  { q: '小红有多少颗糖？', type: 'num', a: '36', opts: [], expr: '12*3', hint: '3 倍就是 3 个 12', show: '3 个 12 加起来，12 × 3 = 36', pic: { k: 'bar', n: [12, 36], t: ['小明', '小红'] } },
  { q: '两人一共有多少颗？', type: 'num', a: '48', opts: [], expr: '12+36', hint: '把两个人的合起来', show: '12 + 36 = 48', pic: none }],
similar: [{ q: '红花 5 朵，黄花是红花的 2 倍，一共几朵？', type: 'num', a: '15', opts: [], expr: '5+5*2', why: '先算黄花 10 朵' }, { q: '算错的', type: 'num', a: '9', opts: [], expr: '5+5', why: '' }] };
const g = check(GOOD, RAW); ok(g.recipe?.steps.length === 2 && g.recipe.a === 48 && g.recipe.steps[0].pic.hide.join() === '1' && g.recipe.steps[1].pic === null, '好的配方收下，图里要问的那一段写成问号'); ok(g.recipe.similar.length === 1, '同类题的得数和算式对不上：扔掉这一道');
const turn = (f) => { const x = copy(GOOD); f(x); return check(x, RAW).bad || ''; };
for (const [name, f, re] of [['答案和算式对不上', (x) => { x.a = '47'; }, /算出来是 48/], ['某一步算错', (x) => { x.steps[0].a = '35'; }, /第 1 步的算式/], ['提示里说出答案', (x) => { x.steps[0].hint = '就是 36 呀'; }, /提示把答案/], ['问题里带答案', (x) => { x.steps[0].q = '小红有 36 颗，对吗，多少颗？'; }, /问题里就有/], ['提前说最后的答案', (x) => { x.steps[0].hint = '最后是 48'; }, /提前说了/], ['最后一步不是答案', (x) => { x.steps.reverse(); }, /对不上/], ['一次问两样', (x) => { x.steps[0].q = '有几条长、几条宽？'; }, /问了两样/], ['只有一步', (x) => { x.steps.shift(); }, /2～6/], ['没有提示', (x) => { x.steps[1].hint = ''; }, /没有提示/], ['选项里没有答案', (x) => { Object.assign(x.steps[0], { type: 'choice', a: '乘', opts: ['加', '减'], expr: '' }); }, /格式不对/]]) ok(re.test(turn(f)), `不收：${name}`);
ok(check(null, RAW).bad && check({ steps: 'x' }, RAW).bad && check({ ...copy(GOOD), steps: [null, null] }, RAW).bad, '乱七八糟的内容不会出错'); { const x = copy(GOOD); x.steps[0].pic = { k: '__proto__', n: [1], t: [] }; ok(check(x, RAW).recipe.steps[0].pic === null, '不认识的图不要'); }

{ const x = copy(GOOD); x.steps[1].pic = { k: 'bar', n: [6, 6], t: ['a', 'b'] }; x.steps[0] = { ...x.steps[0], q: '几个人？', a: '2', expr: '', hint: '数一数', pic: { k: 'bar', n: [6, 6], t: ['a', 'b'] } }; ok(check(x, RAW).recipe.steps[0].pic === null, '图里的段数正好是答案：不要图'); }
for (const [name, pic] of [['单位混在一起的线段图', { k: 'bar', n: [12, 3], t: ['颗', '倍'] }], ['提前露出最后答案的图', { k: 'dots', n: [4, 12], t: [] }]]) { const x = copy(GOOD); x.steps[0].pic = pic; if (pic.k === 'dots') { x.a = '4'; x.expr = '12-8'; x.similar = []; Object.assign(x.steps[1], { a: '4', expr: '12-8', show: '演示', hint: '想想' }); } const r = check(x, RAW); ok(r.recipe && r.recipe.steps[0].pic === null, `不要图：${name}`); }
// 假的 AI：按顺序回
const fake = (plan) => { const log = []; return { log, hub: { ready: () => true, async chat(o) { log.push(o); const f = plan[o.name]; const v = f.length > 1 ? f.shift() : f[0]; if (v instanceof Error) throw v; return { data: copy(v), yuan: 0.01, model: 'x' }; } } }; };
const slow = Object.assign(new Error('忙'), { slow: true }); const photo = { mime: 'image/jpeg', buf: Buffer.from('x'), grade: 3 }; const R = { n: 1, raw: RAW, fig: '', kind: '应用题', clear: true };
{ const f = fake({ read: [R, slow, R] }); const r = await makeAsk({ hub: f.hub, wait: 1 }).read(photo); ok(r.sure && !r.many && f.log.length === 3 && Math.abs(r.yuan - 0.02) < 1e-9, '认题认两遍，忙了会再试，花的钱记对'); }
{ const f = fake({ read: [R, { ...R, raw: RAW.replace('12', '17') }] }); ok((await makeAsk({ hub: f.hub, wait: 1 }).read(photo)).sure === false, '两遍认的数字不一样：标出来让孩子看'); }
{ const f = fake({ read: [{ ...R, raw: '' }] }); ok(/没看到题目/.test((await makeAsk({ hub: f.hub, wait: 1 }).read(photo)).bad), '照片里没有题：说清楚'); }
const S = (a, b = false, more = ['15']) => ({ work: '', a, bad: b, more }); const U = [{ id: '3a5', name: '倍的认识' }]; const go = (plan) => { const f = fake(plan); return makeAsk({ hub: f.hub, wait: 1 }).teach({ raw: RAW, grade: 3, lessons: U }).then((r) => ({ r, log: f.log })); };
{ const { r, log } = await go({ make: [GOOD], solve: [S('48')] }); ok(r.recipe?.lesson === '3a5' && log.length === 3 && !JSON.stringify(log.filter((x) => x.name === 'solve')).includes('36'), '两遍都对得上才讲；另算的时候不给它看配方'); }
{ const wrong = copy(GOOD); wrong.steps[0].a = '35'; const { r, log } = await go({ make: [wrong, GOOD], solve: [S('48')] }); ok(r.recipe && /不能用/.test(log[1].messages[0].content), '配方不合格：带着原因再写一次'); }
{ const { r } = await go({ make: [GOOD], solve: [S('48'), S('48', false, ['16'])] }); ok(r.recipe && r.recipe.similar.length === 0, '同类题也另算两遍，对不上的那道不要'); }
{ const { r, log } = await go({ make: [GOOD], solve: [S('48'), S('40')] }); ok(/拿不准/.test(r.bad) && !r.recipe && log.length === 6, '有一遍对不上：再写一次，还对不上就说拿不准'); }
{ const { r } = await go({ make: [GOOD], solve: [S('48'), S('48', true)] }); ok(/拿不准/.test(r.bad), '题目缺条件：不硬讲'); }
{ const { r } = await go({ make: [GOOD], solve: [S('48'), Object.assign(new Error('坏'), {})] }); ok(!!r.recipe || /拿不准/.test(r.bad), '另算时断了一下：再试，不会拿没核对的去讲'); }
{ const stop = Object.assign(new Error('没额度'), { stop: true }); const e = await makeAsk({ hub: fake({ make: [stop] }).hub, wait: 1 }).teach({ raw: RAW, grade: 3 }).catch((x) => x); ok(e.message === '没额度', '没额度：原因带出来'); }
// 接口：次数、关掉、讲过的不再花钱
{ const fs = await import('node:fs'); const dir = fs.mkdtempSync('/tmp/gg-ask-t-'); const f = fake({ read: [R], make: [GOOD], solve: [S('48')] }); let max = 2; let on = true; let d = 'd1'; const boot = () => makeAsk({ hub: f.hub, wait: 1, dataDir: dir, rule: () => ({ on, max }), today: () => d }); let A = boot();
  const call = async (name, body, kid = 'k1', m = 'POST') => A.handle(m, name, { raw: async () => body, json: async () => body, query: new URLSearchParams({ kid, grade: 3, id: body?.id || '' }), kids: ['k1', 'k2'] });
  const done = async (r, kid = 'k1') => { for (let i = 0; i < 50; i++) { const [, j] = await call('job', { id: r[1].job }, kid, 'GET'); if (j.state !== 'run') return j; await new Promise((z) => setTimeout(z, 2)); } return null; }; const left = async (k = 'k1') => (await call('state', null, k, 'GET'))[1].left; const jpg = Buffer.from([255, 216, 0]);
  ok((await done(await call('photo', jpg))).out.raw === RAW && (await call('photo', Buffer.from('GIF89aaaaaa')))[0] === 400 && await left() === 2, '拍照认题：不是照片的不收，光认题不算次数');
  const j1 = await call('teach', { raw: RAW, lessons: U }); ok((await done(j1)).out.recipe.a === 48 && await left() === 1 && await left('k2') === 2 && (await call('job', { id: j1[1].job }, 'k2', 'GET'))[0] === 404, '讲一道算一次，每个孩子分开算');
  const n = f.log.length; await done(await call('teach', { raw: `${RAW} ` })); ok(f.log.length === n && await left() === 1, '同一道再问：不花钱，也不算次数');
  await done(await call('teach', { raw: `${RAW}再问` })); ok((await call('teach', { raw: `${RAW}三` }))[0] === 429 && await left() === 0, '用完了：说清楚'); A = boot(); ok(await left() === 0, '重启以后次数还在'); d = 'd2'; ok(await left() === 2, '第二天重新算');
  f.hub.chat = async () => { throw Object.assign(new Error('没额度'), { stop: true }); }; ok(/没额度/.test((await done(await call('teach', { raw: '别的题 1+1' }))).error) && await left() === 2, '没讲成的不算次数'); on = false; ok((await call('photo', jpg))[0] === 403 && (await call('state', null, 'k1', 'GET'))[1].on === false && (await call('state', null, 'nobody', 'GET'))[0] === 400, '家长关了、乱写孩子：都进不来');
  ok(!fs.readdirSync(dir).some((x) => fs.readFileSync(`${dir}/${x}`, 'utf8').includes('base64')), '照片没有写到硬盘上'); fs.rmSync(dir, { recursive: true }); }
console.log(bad ? `✗ ${bad} 处没过` : '拍题讲解的规则没问题'); process.exit(bad ? 1 : 0);
