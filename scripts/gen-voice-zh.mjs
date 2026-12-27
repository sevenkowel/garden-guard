// 生成课堂中文读题的读音（2026-12-08）：public/sprites/voice/zh/<段>.m4a，再写 public/js/learn/zh-voice-list.js
// 读哪些：一、二年级数学和语文的每个出题器跑很多遍，收集题目里的文字段（learn/zhvoice.js 的拆法）；数字 0～1000；
// 拼音单元的声母 / 韵母 / 音节（用一个同音的字读）；一、二年级生字（「天，天空」）。已经有的跳过
// 用法：node scripts/gen-voice-zh.mjs [每个出题器跑几遍，默认 400] [--dry 只算价钱] [--list 不生成，只按现有的文件重写名单] [--clean 这次没收集到的旧段删掉]
// 题目是随机出的，每次收集到的段会差几百个（古诗填空的空位、大数的写法），所以没收集到的旧段平常留着，不当成没用的
// 2026-12-13 起用豆包语音合成 3.0（云端，scripts/doubao-tts.mjs；以前是 macOS 的 Tingting，太机械）；文字或声音变了才重新生成（zh/index.json 记着）
// 每段去掉头尾静音，一段段接着放时不拖拍
import fs from 'node:fs';
import path from 'node:path';
import { root, voiceId, billChars, yuan, runAll, loadIndex, saveIndex } from './doubao-tts.mjs';
const DRY = process.argv.includes('--dry');
const LIST = process.argv.includes('--list'); const CLEAN = process.argv.includes('--clean');
const N = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 400);
// 读题老师的声音（12-13 从候选里挑的）
const VOICE = { vid: voiceId('female_xiaoxue'), speed: 0.95, instr: '亲切的小学老师给一二年级小朋友读题，吐字清楚，语速适中，自然温柔，不要播音腔' };
const J = (f) => import(path.join(root, 'public/js/learn', f));
const [{ MATH1 }, { MATH2 }, { MATHX }, { CHINESE }, Z, { CHARS }, { PY_SAY, ZH_EXTRA }] = await Promise.all(['math1.js', 'math2.js', 'mathx.js', 'chinese.js', 'zhvoice.js', 'chinese-data.js', 'zhsay.js'].map(J));
let TOOLS = {};
try { TOOLS = (await J('tools.js')).TOOL_GENS || {}; } catch (e) { /* 教具还没有 */ }
const low = (id) => /^c?[12][ab]/.test(id);
const units = [...MATH1, ...MATH2, ...MATHX.filter((u) => low(u.id)), ...CHINESE.filter((u) => low(u.id))];
const texts = new Set(); const nums = new Set();
const take = (html) => { for (const s of Z.zhSegments(html)) { if (s.t) texts.add(s.t); else nums.add(s.k); } };
for (const u of units) {
  const gens = [...(u.gens || []), ...(TOOLS[u.id] || [])];
  for (const g of gens) for (let i = 0; i < N; i++) { try { const q = g(); if (q?.q) take(q.q); } catch (e) { break; } }
  for (const q of u.bank || []) take(q.q);
  // 讲解卡、知识卡一年级也要能听
  for (const p of u.points || []) take(p);
}
// 小节课（12-28）：一、二年级和好奇屋，屏幕上会自动读的都算；专门课（ten、pay、ruler、times）没有教案表，直接从代码里找中文
{
  const { LESSONS, CURIO } = await import(path.join(root, 'public/js/lessons.js')); const { courseOf } = await import(path.join(root, 'public/js/cls/courses.js')); const n0 = texts.size;
  const zh = (x, k = '') => { if (typeof x === 'string') { if (/[\u4e00-\u9fff]/.test(x) && k !== 'pic' && k !== 'audio') take(x); } else if (Array.isArray(x)) x.forEach((y) => zh(y, k)); else if (x && typeof x === 'object') for (const [n, y] of Object.entries(x)) zh(y, n); };
  for (const l of [...LESSONS.filter((x) => x.grade <= 2), ...CURIO]) { zh([l.got, l.ask]); const c = courseOf(l.id); if (c) zh(c); else { const f = path.join(root, `public/js/cls/${l.id}.js`); if (fs.existsSync(f)) for (const m of fs.readFileSync(f, 'utf8').replace(/^\/\/.*$/gm, '').matchAll(/'([^'\n]*[\u4e00-\u9fff][^'\n]*)'/g)) take(m[1]); } }
  take('先想想，猜错也没关系'); console.log(`其中小节课新加 ${texts.size - n0} 段`);
}
for (let n = 0; n <= 1000; n++) nums.add(`n${n}`);
for (const k of ['u千', 'u万', 'u点']) nums.add(k);
for (const t of Object.values(PY_SAY)) texts.add(t);
for (const t of ZH_EXTRA) texts.add(t);
for (const k of ['1a', '1b', '2a', '2b']) for (const [c, , ws] of CHARS[k] || []) texts.add(`${c}，${ws[0]}的${c}`);
console.log(`文字段 ${texts.size} 个，数字 ${nums.size} 个`);

const out = path.join(root, 'public/sprites/voice/zh');
fs.mkdirSync(out, { recursive: true });
const idx = loadIndex(out); const keep = {}; const jobs = [];
const add = (key, say) => {
  const name = `${key}.m4a`; const dst = path.join(out, name);
  const sig = `${VOICE.vid}|${VOICE.speed}|${VOICE.instr}|${say}`;
  keep[name] = sig;
  if (idx[name] !== sig || !fs.existsSync(dst)) jobs.push({ name, text: say, v: VOICE, dst, sig });
};
const NUM_SAY = { 'u千': '千', 'u万': '万', 'u点': '点' };
for (const k of nums) add(k, NUM_SAY[k] || k.slice(1));
for (const t of texts) add(`t${Z.zhKey(t)}`, t);
// 同一个声音录过的旧段留着：这次没抽到，孩子做题时还会碰到
if (!CLEAN) for (const [name, sig] of Object.entries(idx)) if (!keep[name] && sig.startsWith(`${VOICE.vid}|${VOICE.speed}|${VOICE.instr}|`) && fs.existsSync(path.join(out, name))) keep[name] = sig;
const bill = jobs.reduce((a, j) => a + billChars(j.text), 0);
console.log(`中文读音：要生成 ${jobs.length} 个，约 ${bill} 计费字符，约 ${yuan(bill)} 元`);
if (DRY) process.exit(0);
const r = await runAll(LIST ? [] : jobs, { kbps: 32, trim: true, done: (j) => { idx[j.name] = j.sig; if (Object.keys(idx).length % 200 === 0) saveIndex(out, idx); } });
// 换了声音的、加了 --clean 时没收集到的旧段删掉（列表里也没有，不会去放）
for (const f of fs.readdirSync(out)) if (f !== 'index.json' && !keep[f]) fs.unlinkSync(path.join(out, f));
saveIndex(out, Object.fromEntries(Object.entries(idx).filter(([k]) => keep[k])));
const keys = Object.keys(keep).map((n) => n.slice(0, -4)).filter((k) => fs.existsSync(path.join(out, `${k}.m4a`))).sort();
fs.writeFileSync(path.join(root, 'public/js/learn/zh-voice-list.js'), `// 生成过的中文读音段（scripts/gen-voice-zh.mjs 自动写，不要手改）\nexport const ZH_LIST = '${keys.join(' ')}';\n`);
console.log(`中文读音：成功 ${r.ok} 个，失败 ${r.fail} 个，一共 ${keys.length} 段`);
