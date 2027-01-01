// 新地下城镇上的人说话（12-29）：public/js/dun/talk.js 里的词、js/dun-how.js 的 DUN_SAY → public/sprites/voice/dun/<名字>.mp3（要传服务器），名单写进 talk-voice.js
// 用法：node scripts/gen-voice-dun.mjs [--dry] [谁…]；改过的词或声音才重录。花钱的：先 --dry 看要多少，用户点头再跑
import fs from 'node:fs'; import path from 'node:path';
import { root, voiceId, billChars, yuan, runAll, loadIndex, saveIndex } from './doubao-tts.mjs';
const src = fs.readFileSync(path.join(root, 'public/js/dun/talk.js'), 'utf8').replace(/^import .*$/mg, ''); const { TALK } = await import(`data:text/javascript,${encodeURIComponent(src)}`);
const { DUN_SAY } = await import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(root, 'public/js/dun-how.js'), 'utf8'))}`);
// 第一次进来的四步图（TAI-110）：旁白和中文读题（gen-voice-zh.mjs）同一个嗓子，船长那句用船长的
const TELL = { vid: voiceId('female_xiaoxue'), speed: 1, pitch: 0, instr: '亲切的小学老师教一年级小朋友玩游戏，吐字清楚，带一点兴奋，自然，不要播音腔' };
const V = (vid, speed, pitch, instr) => ({ vid: voiceId(vid), speed, pitch, instr: `${instr}。在小镇上跟路过的少年随口说话，自然，像平常聊天，不像念稿子` });
const CAST = {
  guard: V('male_youyoujunzi', 0.92, -1, '六十来岁的老教头，嗓子有点沙，话少，慢悠悠的'), sage: V('female_zhixingnv', 0.94, 0, '沉稳的女剑师，声音干净，不急不慢'), captain: V('female_huoliyingxiao_nv', 1.04, -1, '爽快的女船长，嗓门亮，带着笑'),
  keeper: V('male_ruyayichen', 0.95, 0, '斯文的收藏家，轻声细语，有点得意'), smith: V('male_kailangdidi', 1.05, -2, '豪爽的年轻铁匠，大嗓门，爱笑'), chief: V('male_qingcang', 0.95, -1, '高大可靠的会长，声音厚，让人安心'),
  trader: V('male_taocheng', 1.12, 1, '嘴快的小货郎，热情，尾音往上扬'), maker: V('male_shenyeboke', 0.92, 0, '仔细的老木匠，慢条斯理'), gem: V('female_wenroushunv', 0.9, 0, '安静的珠宝师，声音很轻很柔'), witch: V('female_wenrouxiaoya', 0.88, -1, '神秘的卡片师，低低的，带一点笑意') };
const out = path.join(root, 'public/sprites/voice/dun'); fs.mkdirSync(out, { recursive: true }); const idx = loadIndex(out); const only = process.argv.slice(2).filter((a) => TALK[a] || a === 'how');
const all = Object.entries(TALK).flatMap(([k, q]) => ['pass', 'hi'].flatMap((kind) => q[kind].map((text, i) => ({ k, name: `${k}_${kind}${i + 1}`, text })))); for (const j of all) if ([...j.text].length > 16) throw new Error(`太长：${j.text}`);
for (const [name, text] of Object.entries(DUN_SAY)) all.push({ k: name === 'captain_go' ? 'captain' : 'how', name, text }); CAST.how = TELL;
const jobs = all.filter((j) => CAST[j.k] /* 还没定嗓子的（苔婆婆）先不录 */ && (!only.length || only.includes(j.k))).map((j) => { const v = CAST[j.k]; return { name: `${j.name}.mp3`, text: j.text, v, dst: path.join(out, `${j.name}.mp3`), sig: `${v.vid}|${v.speed}|${v.pitch}|${v.instr}|${j.text}` }; }).filter((j) => idx[j.name] !== j.sig || !fs.existsSync(j.dst));
const bill = jobs.reduce((a, j) => a + billChars(j.text), 0); console.log(`镇上说话：要生成 ${jobs.length} 句，约 ${bill} 计费字符，约 ${yuan(bill)} 元`); if (process.argv.includes('--dry')) process.exit(0);
const r = await runAll(jobs, { kbps: 40, trim: true, done: (j) => { idx[j.name] = j.sig; } }); saveIndex(out, idx);
fs.writeFileSync(path.join(root, 'public/js/dun/talk-voice.js'), `// node scripts/gen-voice-dun.mjs 写的，别手改\nexport const VOICED = ${JSON.stringify(all.filter((j) => fs.existsSync(path.join(out, `${j.name}.mp3`))).map((j) => j.name))};\n`); console.log(`成功 ${r.ok} 句，失败 ${r.fail} 句`); process.exit(r.fail ? 1 : 0);
