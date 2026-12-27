// 生成运动时的语音提醒（2026-12-23）：public/js/learn/camsay.js 里的词 → public/sprites/voice/cam/<名字>.mp3，要传服务器
// 用法：node scripts/gen-voice-cam.mjs [--dry]；改过的词或声音才重录（cam/index.json 记着）
import fs from 'node:fs';
import path from 'node:path';
import { root, voiceId, billChars, yuan, runAll, loadIndex, saveIndex } from './doubao-tts.mjs';
const src = fs.readFileSync(path.join(root, 'public/js/learn/camsay.js'), 'utf8').replace(/^import .*$/mg, '');
const { CAM_LINES, COACH_LINES } = await import(`data:text/javascript,${encodeURIComponent(src)}`);
const VOICE = { vid: voiceId('male_yangguangqingnian'), speed: 1.05, instr: '阳光的体育老师带小朋友做运动，热情、清楚、有力气，每句话干脆利落' };
const out = path.join(root, 'public/sprites/voice/cam'); fs.mkdirSync(out, { recursive: true });
const idx = loadIndex(out);
const jobs = Object.entries({ ...CAM_LINES, ...COACH_LINES }).map(([k, text]) => ({ name: `${k}.mp3`, text, v: VOICE, dst: path.join(out, `${k}.mp3`), sig: `${VOICE.vid}|${VOICE.speed}|${VOICE.instr}|${text}` })).filter((j) => idx[j.name] !== j.sig || !fs.existsSync(j.dst));
const bill = jobs.reduce((a, j) => a + billChars(j.text), 0);
console.log(`运动提醒：要生成 ${jobs.length} 句，约 ${bill} 计费字符，约 ${yuan(bill)} 元`);
if (process.argv.includes('--dry')) { for (const j of jobs) console.log(' ', j.name, j.text); process.exit(0); }
const r = await runAll(jobs, { kbps: 40, trim: true, done: (j) => { idx[j.name] = j.sig; } });
saveIndex(out, idx); console.log(`成功 ${r.ok} 句，失败 ${r.fail} 句`);
