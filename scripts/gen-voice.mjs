// 生成课堂英语的读音：public/js/learn/english.js 里所有单词、句子 → public/sprites/voice/en/<名字>.m4a
// 2026-12-13 起用豆包语音合成 3.0（云端，scripts/doubao-tts.mjs；以前是 macOS 的 say，太机械）
// 文字或声音变了才重新生成（en/index.json 记着）。用法：node scripts/gen-voice.mjs [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { root, voiceId, billChars, yuan, runAll, loadIndex, saveIndex } from './doubao-tts.mjs';
const DRY = process.argv.includes('--dry');
// 英语老师的声音（12-13 从候选里挑的）
const VOICE = { vid: voiceId('female_yingyujiaoxue'), speed: 0.9, instr: 'A friendly primary-school English teacher reading to young children: clear, warm, natural, a little slow' };
const { VOICE_TEXTS } = await import(path.join(root, 'public/js/learn/english.js'));
const { voiceUrl } = await import(path.join(root, 'public/js/learn/util.js'));
const dir = path.join(root, 'public/sprites/voice/en');
fs.mkdirSync(dir, { recursive: true });
const idx = loadIndex(dir); const keep = {}; const jobs = [];
for (const t of VOICE_TEXTS) {
  const dst = path.join(root, 'public', voiceUrl(t)); const name = path.basename(dst);
  const sig = `${VOICE.vid}|${VOICE.speed}|${VOICE.instr}|${t}`;
  keep[name] = sig;
  if (idx[name] !== sig || !fs.existsSync(dst)) jobs.push({ name, text: t, v: VOICE, dst, sig });
}
const bill = jobs.reduce((a, j) => a + billChars(j.text), 0);
console.log(`英语读音：要生成 ${jobs.length} 个（一共 ${VOICE_TEXTS.length} 个），约 ${bill} 计费字符，约 ${yuan(bill)} 元`);
if (DRY) process.exit(0);
const r = await runAll(jobs, { kbps: 40, trim: true, done: (j) => { idx[j.name] = j.sig; } });
// 用不到的旧文件删掉
for (const f of fs.readdirSync(dir)) if (f !== 'index.json' && !keep[f]) fs.unlinkSync(path.join(dir, f));
saveIndex(dir, Object.fromEntries(Object.entries(idx).filter(([k]) => keep[k])));
console.log(`英语读音：成功 ${r.ok} 个，失败 ${r.fail} 个`);
