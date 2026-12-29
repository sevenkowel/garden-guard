// 台词改了字、录音还没重录的，先不出声（只冒气泡），免得孩子听到旧名字。
// 用法：node scripts/voice-old.mjs         重新算名单，写进 public/js/learn/voice-old.js（重录配音以后也要跑一次）
//       node scripts/voice-old.mjs --check 只检查名单对不对；--list 把要重录的句子列出来
// 只比对文字，不联网、不花钱。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(root, 'public/js/learn/voice-old.js');
const data = async (f) => import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(root, 'public/js/learn', f), 'utf8').replace(/^import .*$/mg, ''))}`);
const index = (dir) => JSON.parse(fs.readFileSync(path.join(root, 'public/sprites/voice', dir, 'index.json'), 'utf8'));

export async function oldVoices() {
  const L = await data('lines.js'); const { SKIN_LINES } = await data('skin-lines.js'); const C = await data('camsay.js');
  const line = index('line'); const cam = index('cam'); const out = [];
  const put = (at, text) => { const name = L.voiceFile(at); const said = (line[name] || '').split('|')[4]; if (said === undefined || said.replace(/^\[[^\]]*\]/, '') !== text) out.push([name, text]); };
  for (const [pre, all] of [['', L.PLANT_LINES], ['b_', L.BOSS_LINES], ['m_', L.MOB_LINES], ['s_', SKIN_LINES]]) {
    for (const [k, kinds] of Object.entries(all)) for (const [kind, list] of Object.entries(kinds)) if (Array.isArray(list)) list.forEach((t, i) => put(`${pre}${k}_${kind}${i}`, t));
  }
  // 植物专属皮肤（cls/wardrobe.js）的录音单独放在 samples/
  const skin = index('samples');
  for (const m of fs.readFileSync(path.join(root, 'public/js/cls/wardrobe.js'), 'utf8').matchAll(/^\s*(\{"key":.*\}),\s*$/gm)) {
    const s = JSON.parse(m[1]); for (const kind of ['in', 'sk', 'win']) s[kind].forEach((t, i) => { const n = `s_${s.key}_${kind}${i}`; if ((skin[n] || '').split('|').pop() !== t) out.push([`samples/${n}`, t]); });
  }
  for (const [k, t] of Object.entries({ ...C.CAM_LINES, ...C.COACH_LINES })) if ((cam[`${k}.mp3`] || '').split('|')[3] !== t) out.push([`cam/${k}`, t]);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const old = await oldVoices(); const names = old.map(([n]) => n).sort();
  const text = `// 由 node scripts/voice-old.mjs 生成，别手改：台词改了字、录音还是旧词的，先不出声，只冒气泡。重录以后再跑一次就清掉
export const VOICE_OLD = new Set('${names.join(' ')}'.split(' '));
// 传声音文件的地址，问它是不是旧词
export const isOldVoice = (url) => VOICE_OLD.has(url.replace(/^.*\\/voice\\/(line\\/)?/, '').replace(/\\.mp3$/, ''));
`;
  if (process.argv.includes('--list')) for (const [n, t] of old) console.log(`${n}\t${t}`);
  else if (process.argv.includes('--check')) {
    if (fs.existsSync(FILE) && fs.readFileSync(FILE, 'utf8') === text) console.log(`✓ 还没重录的台词 ${old.length} 句，都不会放旧录音`);
    else { console.log('✗ 没重录的名单不对了：跑一次 node scripts/voice-old.mjs'); process.exitCode = 1; }
  } else { fs.writeFileSync(FILE, text); console.log(`写好了：${old.length} 句等重录`); }
}
