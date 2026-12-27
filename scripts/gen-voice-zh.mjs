// 生成课堂中文读题的读音（2026-12-08）：public/sprites/voice/zh/<段>.m4a，再写 public/js/learn/zh-voice-list.js
// 读哪些：一、二年级数学和语文的每个出题器跑很多遍，收集题目里的文字段（learn/zhvoice.js 的拆法）；数字 0～1000；
// 拼音单元的声母 / 韵母 / 音节（用一个同音的字读）；一、二年级生字（「天，天空」）。已经有的跳过
// 用法：node scripts/gen-voice-zh.mjs [每个出题器跑几遍，默认 200] [--dry] [--prune]
// 失败的、读得不好的单独补录：--only=居住,一百三十二（别整个重跑，会又抽到新的说法）
// 遍数越多，抽到的说法越多、越贵（12-27：200 遍 1.2 元，400 遍 1.7 元，1000 遍 2.8 元），报价和真的录要用同一个遍数
// 2026-12-13 起用豆包语音合成 3.0（云端，scripts/doubao-tts.mjs；以前是 macOS 的 Tingting，太机械）；文字或声音变了才重新生成（zh/index.json 记着）
// 每段去掉头尾静音，一段段接着放时不拖拍
import fs from 'node:fs';
import path from 'node:path';
import { root, voiceId, billChars, yuan, runAll, loadIndex, saveIndex } from './doubao-tts.mjs';
const DRY = process.argv.includes('--dry'); const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7); const PRUNE = !ONLY && process.argv.includes('--prune');
const N = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 200);
// 读题老师的声音（12-13 从候选里挑的）
const VOICE = { vid: voiceId('female_xiaoxue'), speed: 0.95, instr: '亲切的小学老师给一二年级小朋友读题，吐字清楚，语速适中，自然温柔，不要播音腔' };
const J = (f) => import(path.join(root, 'public/js/learn', f));
const [{ MATH1 }, { MATH2 }, { MATHX }, { CHINESE }, Z, { CHARS }, { PY_SAY, ZH_EXTRA }, { LOW_HINT, LOW_TELL }] = await Promise.all(['math1.js', 'math2.js', 'mathx.js', 'chinese.js', 'zhvoice.js', 'chinese-data.js', 'zhsay.js', 'low-hint.js'].map(J));
let TOOLS = {};
try { TOOLS = (await J('tools.js')).TOOL_GENS || {}; } catch (e) { /* 教具还没有 */ }
const low = (id) => /^c?[12][ab]/.test(id);
const units = [...MATH1, ...MATH2, ...MATHX.filter((u) => low(u.id)), ...CHINESE.filter((u) => low(u.id))];
const texts = new Set(); const nums = new Set();
const take = (html) => { for (const s of Z.zhSegments(html)) { if (s.t) texts.add(s.t); else nums.add(s.k); } };
for (const u of units) {
  const gens = [...(u.gens || []), ...(TOOLS[u.id] || [])];
  for (const g of gens) for (let i = 0; i < N; i++) { try { const q = g(); if (q?.q) take(q.q); for (const t of [q?.why, q?.hint, ...Object.values(q?.hints || {})]) if (t && !/[a-z]/i.test(Z.zhPlain(t))) take(t); } catch (e) { break; } }
  for (const q of u.bank || []) take(q.q);
  // 讲解卡、知识卡一年级也要能听
  for (const p of u.points || []) take(p);
  for (const p of u.steps?.items || []) take(p); // 难点讲解一步一步读（2.32）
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
for (const t of [...Object.values(LOW_HINT), LOW_TELL, '应该是']) take(t); // 答错的提示、讲解（2.32）
for (const k of ['1a', '1b', '2a', '2b']) for (const [c, , ws] of CHARS[k] || []) texts.add(`${c}，${ws[0]}的${c}`);
if (ONLY) { texts.clear(); nums.clear(); ONLY.split(',').forEach((t) => texts.add(t)); }
console.log(`文字段 ${texts.size} 个，数字 ${nums.size} 个`);

const out = path.join(root, 'public/sprites/voice/zh');
fs.mkdirSync(out, { recursive: true });
const idx = loadIndex(out); const keep = {}; const jobs = [];
const add = (key, say) => {
  const name = `${key}.m4a`; const dst = path.join(out, name);
  const sig = `${VOICE.vid}|${VOICE.speed}|${VOICE.instr}|${say}`;
  keep[name] = sig;
  if (ONLY || idx[name] !== sig || !fs.existsSync(dst)) jobs.push({ name, text: say, v: VOICE, dst, sig });
};
const NUM_SAY = { 'u千': '千', 'u万': '万', 'u点': '点' };
for (const k of nums) add(k, NUM_SAY[k] || k.slice(1));
for (const t of texts) add(`t${Z.zhKey(t)}`, t);
const bill = jobs.reduce((a, j) => a + billChars(j.text), 0);
console.log(`旧的录音里这次没抽到的 ${Object.keys(idx).filter((k) => !keep[k]).length} 段`);
console.log(`中文读音：要生成 ${jobs.length} 个，约 ${bill} 计费字符，约 ${yuan(bill)} 元`);
if (DRY) process.exit(0);
const r = await runAll(jobs, { kbps: 32, trim: true, done: (j) => { idx[j.name] = j.sig; if (Object.keys(idx).length % 200 === 0) saveIndex(out, idx); } });
// 题目是随机出的，这次没抽到的旧段不等于没用了，照样留着；真要清理才加 --prune
if (PRUNE) for (const f of fs.readdirSync(out)) if (f !== 'index.json' && !keep[f]) { fs.unlinkSync(path.join(out, f)); delete idx[f]; }
saveIndex(out, Object.fromEntries(Object.entries(idx).filter(([k]) => fs.existsSync(path.join(out, k)))));
const keys = fs.readdirSync(out).filter((f) => f.endsWith('.m4a')).map((f) => f.slice(0, -4)).sort();
fs.writeFileSync(path.join(root, 'public/js/learn/zh-voice-list.js'), `// 生成过的中文读音段（scripts/gen-voice-zh.mjs 自动写，不要手改）\nexport const ZH_LIST = '${keys.join(' ')}';\n`);
console.log(`中文读音：成功 ${r.ok} 个，失败 ${r.fail} 个，一共 ${keys.length} 段`);
