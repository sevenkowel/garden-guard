// 试卷错题自测：node scripts/test-paper.mjs（不连真的识别服务，不花钱）。服务器接口（假的识别服务顶上）+ 专练出题 + 补分规则
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

let bad = 0;
const log = console.log;
const ok = (c, t) => { if (!c) { bad++; log(`✗ ${t}`); } };
const D = fileURLToPath(new URL('..', import.meta.url));
const n = (q, a) => ({ type: 'num', q, a: String(a), opts: [], why: '' });
const c = (q, a, opts) => ({ type: 'choice', q, a, opts, why: '' });
const items = [
  { k: 0, raw: '370×20=', kid: '400', right: '7400', unit: '4a4', point: '三位数乘两位数', reason: '', ask: n('370×20 = ？', 7400),
    similar: [n('240×30 = ？', 7200), n('180×50 = ？', 9999), n('答案是分数', '3/4'), c('选项里没答案', '甲', ['乙', '丙'])] },
  { k: 1, raw: '看图选一选，哪个和左边相等', kid: 'B', right: 'D', unit: '不存在', point: '乘法分配律', reason: '', ask: n('5×8+5×2 = ？', 51),
    similar: [c('和 7×9+3×9 相等的是？', '(7+3)×9', ['(7+3)×9', '7×3×9', '7×12'])] },
];
const truth = { '370×20 = ？': 7400, '240×30 = ？': 7200, '180×50 = ？': 9000, '5×8+5×2 = ？': 50, '和 7×9+3×9 相等的是？': '(7+3)×9' };

// 同一块认三遍，每遍都有一点不一样：第 1 遍把 370×20 的错答案「改对」了、第 2 遍抄题多了一句、第 3 遍把两道口算并成一条
const T = (no, raw, kid, right, ok, mark = '没有', pts = 1) => ({ no, raw, mark, kid, work: '', right, ok, pts, point: '', sure: true });
const looks = [
  [T('三、1', '370×20=', '7400', '7400', true), T('一、2', '看图选一选，哪个和左边相等', 'B', 'D', false, '圈', 3), T('三、2', '80×30=', '2400', '2400', true), T('三、3', '18×(2×5)○18×2×5', '=', '=', true, '圈')],
  [T('三、1', '直接写出得数。370×20＝', '400', '7400', false), T('一、2', '看图选一选，哪个与左边相等', 'B', 'D', false, '圈', 3), T('三、2', '80×30=', '2400', '2400', false), T('三、3', '18×(2×5)○18×2×5', '=', '=', true)],
  [T('三、1', '370×20=', '400', '7400', false), T('一、2', '看图选一选，哪个和左边相等', 'B', 'D', false, '没有', 3), T('三', '80×30= 370×20= 68÷4=', '2400；400；17', '2400；7400；17', false), T('三、4', '68÷4=', '17', '17', true), T('5', '例子：123×12=123×(10+2)', '', '1476', false)],
];
// ---------- 假的识别服务 ----------
let calls = 0; let nRead = 0; let nHead = 0; let fail = ''; let burst = 0; let early = 0; let replied = false; let sawImg = false;
const srv = http.createServer((q, r) => {
  let b = '';
  q.on('data', (x) => { b += x; });
  q.on('end', () => {
    calls++;
    if (fail) { r.statusCode = fail === 'ModelNotOpen' ? 404 : fail === 'AccountOverdueError' ? 403 : 429; r.end(JSON.stringify({ error: { code: fail } })); return; }
    // 被当成突然猛增：接下来 burst 个请求全拦
    if (burst > 0) { burst--; r.statusCode = 429; r.end('{"error":{"code":"RequestBurstTooFast"}}'); return; }
    if (!replied) early++; // 第一个还没回，已经来了几个
    const j = JSON.parse(b); const step = j.response_format.json_schema.name;
    if (step === 'read') sawImg = j.messages[0].content[0].image_url.url.startsWith('data:image/jpeg;base64,');
    const made = () => { const list = JSON.parse(/题目：\n(.*)\n/.exec(j.messages[0].content)[1]); return { items: list.map((x) => ({ ...(x.原题[0].includes('看图') ? items[1] : items[0]), k: x.k, raw: x.原题.at(-1), kid: x.孩子写的.at(-1), right: x.正确答案[0] })) }; };
    const out = step === 'head' ? { title: '单元测评', full: 100, score: [53, 63, 53][nHead++ % 3] } : step === 'read' ? { title: '', full: -1, score: 10, items: looks[nRead++ % 3] } : step === 'make' ? made() : { answers: JSON.parse(j.messages[0].content.split('\n')[1]).map((x) => ({ k: x.k, work: '', a: String(truth[x.题]) })) };
    setTimeout(() => { replied = true; r.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }], usage: { prompt_tokens: 1000, completion_tokens: 1000 } })); }, 15);
  });
});
await new Promise((z) => srv.listen(0, '127.0.0.1', z));
process.env.ARK_BASE = `http://127.0.0.1:${srv.address().port}`; process.env.ARK_KEY = 'ark-test-0'; process.env.PAPER_SLOW_MS = '5';
console.warn = () => {}; console.log = () => {};

// ---------- 服务器接口 ----------
const dir = path.join(os.tmpdir(), 'gg-paper-test'); fs.mkdirSync(dir, { recursive: true }); const before = (fs.rmSync(path.join(dir, 'day.json'), { force: true }), fs.rmSync(path.join(dir, 'ai-log.json'), { force: true }), fs.readdirSync(dir).length);
const api = createRequire(import.meta.url)(`${D}paper-ai.js`)({ dataDir: dir, root: dir, dayFile: path.join(dir, 'day.json') });
const img = (buf) => api.handle('POST', 'img', { raw: async () => buf });
const read = (body) => api.handle('POST', 'read', { json: async () => body });
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2]); const units = [{ id: '4a4', name: '三位数乘两位数' }];
const wait = async (id) => {
  for (let i = 0; i < 300; i++) {
    const [, j] = await api.handle('GET', 'job', { query: new URLSearchParams({ id }) });
    if (j.state !== 'run') return j;
    await new Promise((z) => setTimeout(z, 20));
  }
  return {};
};
ok((await img(Buffer.from('<html>hello')))[0] === 400, '不是照片的要拒绝');
const [, a] = await img(jpg); const [, h] = await img(jpg);
const j = await wait((await read({ imgs: [a.id], head: h.id, subj: 'math', grade: 4, units }))[1].job); const r = j.result;
ok(j.state === 'ok' && r.items.length === 3 && sawImg, `识别结果 ${j.error || r?.items.map((x) => x.raw)}`);
ok(r?.score === 53 && r.full === 100 && r.title === '单元测评', '总分看三遍，听多数的');
{ const by = (t) => r.items.filter((x) => x.raw.includes(t)); const g = by('370×20'); ok(g.length === 1 && !g[0].maybe && g[0].no === '三、1', '两遍判错的算错题，不重复列'); ok(by('看图')[0]?.lost === 3 && !by('看图')[0].maybe, '扣分按小题分值'); ok(r.items.filter((x) => x.maybe).length === 1 && r.items.find((x) => x.maybe).red, '只有红圈的算拿不准'); r.items = [...g, ...by('看图')]; }
ok(r?.items[0].similar.length === 1 && r.items[0].similar[0].a === 7200, '同类题：答案对不上的、格式不对的都扔掉');
ok(r?.items[1].askOk === false && !r.items[1].sure, '原题答案对不上要标出来'); ok(r?.items[0].askOk && !r.items[0].sure, '孩子的答案几遍读得不一样要标出来');
ok(r?.items[1].unit === '', '单元编号不认识的清空');
ok(j.cost > 0, '算出花了多少');
ok((await read({ imgs: [a.id], units }))[0] === 400, '认完的照片要丢掉');
ok(fs.readdirSync(dir).filter((x) => x !== 'day.json' && x !== 'ai-log.json').length === before && !fs.readFileSync(path.join(dir, 'ai-log.json'), 'utf8').includes('base64'), '照片不能写到硬盘上');
{ const s = (await api.handle('GET', 'state', {}))[1]; ok(s.left === 19 && s.max === 20 && s.month === 1 && s.yuan > 0, `次数和本月累计 ${JSON.stringify(s)}`); const again = createRequire(import.meta.url)(`${D}paper-ai.js`)({ dataDir: dir, root: dir, dayFile: path.join(dir, 'day.json') }); const s2 = (await again.handle('GET', 'state', {}))[1]; ok(s2.month === 1 && s2.left === 19 && s2.yuan === s.yuan, '服务重启以后，本月累计还在'); }
ok(early >= 1 && early <= 2, `一开始不能一下子全发出去（第一个还没回就发了 ${early} 个）`);
const once = async () => { const [, x] = await img(jpg); const [, y] = await img(jpg); return wait((await read({ imgs: [x.id], head: y.id, units }))[1].job); };
burst = 7; const j3 = await once(); ok(j3.state === 'ok' && j3.result.items.length === 3 && burst === 0, `被拦了几次，自己等一等能认完（${j3.error || '成了'}）`);
for (const [code, word] of [['ModelNotOpen', '开通'], ['SetLimitExceeded', '安心体验'], ['QuotaExceeded', '额度'], ['AccountOverdueError', '欠费']]) { fail = code; const c0 = calls; const x = await once(); ok(x.state === 'err' && x.error.includes(word) && calls - c0 <= 3, `${code} 要说清楚，也别一直试（${x.error}，试了 ${calls - c0} 次）`); }
fail = 'ServerOverloaded'; { const x = await once(); ok(x.state === 'err' && x.error.includes('过几分钟'), `一直忙要说清楚（${x.error}）`); } fail = '';
{ const left = (await api.handle('GET', 'state', {}))[1].left; fail = 'ServerOverloaded'; await once(); fail = ''; ok((await api.handle('GET', 'state', {}))[1].left === left, '没认成的不算次数'); }
{ // 旧的次数文件没有本月那几格，也能接着用
  const f = path.join(dir, 'old.json'); fs.writeFileSync(f, JSON.stringify({ d: new Date().toDateString(), n: 4 })); const o = createRequire(import.meta.url)(`${D}paper-ai.js`)({ dataDir: dir, root: dir, dayFile: f }); const s = (await o.handle('GET', 'state', {}))[1]; ok(s.left === 16 && s.month === 0 && s.yuan === 0, '旧的次数文件接着用'); fs.rmSync(f); }
let last;
for (let i = 0; i < 25; i++) { const [, x] = await img(jpg); last = await read({ imgs: [x.id], units }); if (last[1].job) await wait(last[1].job); }
ok(last[0] === 429, '每天有次数上限'); srv.close();

// ---------- 专练出题 ----------
globalThis.location = { search: '' }; globalThis.window = globalThis; globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, querySelector() { return null; } };
const { makeAsker } = await import(`${D}public/js/learn/raid-q.js`); const { MATH4 } = await import(`${D}public/js/learn/math4.js`);
const paper = { items: r.items.map((x, k) => ({ ...x, k, sim: x.similar, back: false })) }; const seen = {};
const A = makeAsker({ subj: 'math', paper, units: MATH4, grade: 4 });
for (let i = 0; i < 40; i++) {
  const q = A.next(i % 3 ? 'mag' : 'lock'); seen[q.item.k] = (seen[q.item.k] || 0) + 1;
  ok(q.title && (q.mode !== 'pick' || q.opts.includes(q.a)), `专练题目 ${q.title}`); if (i % 5 === 0) A.miss(q);
}
ok(seen[0] >= 12 && seen[1] >= 12 && !seen.undefined, `两道错题都要练到 ${JSON.stringify(seen)}`);
paper.items[0].back = true; const B = makeAsker({ subj: 'math', paper, units: MATH4, grade: 4 });
ok([...Array(10)].every(() => B.next().item.k === 1), '补上的不再考');

// ---------- 补分规则（papersOf 从 store.js 里单独取出来跑） ----------
const src = fs.readFileSync(`${D}public/js/store.js`, 'utf8'); const i0 = src.indexOf('export function papersOf');
const papersOf = new Function(`${src.slice(i0, src.indexOf('\n}\n', i0) + 2).replace('export ', '')}; return papersOf;`)();
const P = { id: 'p', type: 'paper', score: 53, full: 100, day: 'd1', items: [{ lost: 3 }, { lost: 1 }] }; let ts = 0;
const run = (day, right, total) => ({ type: 'lesson', paper: 'p', pr: { 0: [right, total] }, day, ts: ++ts });
const now = (...l) => papersOf([P, ...l])[0].now;
ok(now(run('d1', 2, 2)) === 53, '只对一天不补');
ok(now(run('d1', 2, 2), run('d1', 1, 1)) === 53, '同一天对两次不补');
ok(now(run('d1', 2, 2), run('d2', 1, 1)) === 56, '两天都对补 3 分');
ok(now(run('d1', 1, 1), run('d2', 1, 2), run('d3', 1, 1)) === 53, '中间答错重新算');
ok(now(run('d1', 1, 1), run('d2', 1, 1), run('d3', 0, 1)) === 56, '补上了不再退');
ok(papersOf([P, { type: 'paper_off', ref: 'p' }]).length === 0, '删掉的不出现');
log(bad ? `有问题 ${bad} 处` : `全部通过（假识别服务 ${calls} 次）`);
process.exit(bad ? 1 : 0);
