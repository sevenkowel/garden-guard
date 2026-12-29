// 给一件植物专属皮肤录台词（豆包，要花钱）：先不加 --go，只列出要录什么、多少钱，问过用户再加
//   node .agents/skills/add-skin/voice.mjs <皮肤代号> <音色> [语速] [音高] "语气" [--go]
//   音色用 scripts/gen-voice-lines.mjs 的 ROLES 里那些；同一件七句用同一个声音。录好以后跑 node scripts/voice-old.mjs
import fs from 'node:fs';
import path from 'node:path';
import { root, billChars, yuan, runAll, loadIndex, saveIndex } from '../../../scripts/doubao-tts.mjs';

const go = process.argv.includes('--go');
const [key, vid, ...rest] = process.argv.slice(2).filter((a) => a !== '--go');
const nums = rest.filter((a) => a !== '' && !Number.isNaN(Number(a))).map(Number);
const instr = rest.find((a) => Number.isNaN(Number(a))) || '';
const [speed = 1, pitch = 0] = nums;
const line = [...fs.readFileSync(path.join(root, 'public/js/cls/wardrobe.js'), 'utf8').matchAll(/^\s*(\{"key":.*\}),\s*$/gm)].map((m) => JSON.parse(m[1])).find((s) => s.key === key);
if (!line || !vid) { console.log(line ? '还要写用哪个音色' : `wardrobe.js 里没有「${key}」`); process.exit(1); }

const dir = path.join(root, 'public/sprites/voice/samples');
const idx = loadIndex(dir);
const jobs = ['in', 'sk', 'win'].flatMap((kind) => line[kind].map((text, i) => {
  const name = `s_${key}_${kind}${i}`;
  const how = instr + (kind === 'sk' ? '，大声喊出来，充满气势' : '');
  return { name, text, dst: path.join(dir, `${name}.mp3`), v: { vid, speed, pitch, instr: how }, sig: [vid, pitch, speed, how, text].join('|') };
})).filter((j) => idx[j.name] !== j.sig);

for (const j of jobs) console.log(`${j.name}　${j.text}`);
console.log(`${jobs.length} 句，约 ${yuan(jobs.reduce((n, j) => n + billChars(j.text), 0))} 元`);
if (!go) { console.log('只是看看，没有录。用户同意以后加 --go'); process.exit(0); }
const r = await runAll(jobs, { done: (j) => { idx[j.name] = j.sig; } });
saveIndex(dir, idx);
console.log(`录好 ${r.ok} 句，失败 ${r.fail} 句。再跑 node scripts/voice-old.mjs`);
process.exit(r.fail ? 1 : 0);
