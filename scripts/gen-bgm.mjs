// 生成各地图的背景音乐（2026-12-13）：火山方舟 Seed-Audio 1.5（doubao-seed-audio-1-5），按文字描述生成原创纯音乐
// 输出 public/audio/bgm/<名字>.mp3（服务器上，不进小程序包），sound.js 的 startBgm(名字) 循环放
// 密钥：方舟控制台建的 API Key，存在 garden-guard/.ark-key（不进仓库；文件里就算是整段示例代码也只取 ark-… 那串）
// 生成的音乐首尾不一定接得上：脚本把最后 2 秒和开头 2 秒交叉淡入淡出，循环时听不出接缝
// 用法：node scripts/gen-bgm.mjs [名字,名字…]（不写就生成全部还没有的）；--force 重新生成
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { report } from './ai-report.mjs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const ONLY = (args.find((a) => !a.startsWith('--')) || '').split(',').filter(Boolean);
const KEY = (fs.readFileSync(path.join(root, '.ark-key'), 'utf8').match(/ark-[A-Za-z0-9-]+/) || [''])[0];
const out = path.join(root, 'public/audio/bgm');
fs.mkdirSync(out, { recursive: true });

const SEC = 45;
const TAIL = `纯器乐，没有人声，没有歌词，没有说话；给小朋友玩的卡通植物塔防游戏的战斗背景音乐，欢快有趣，不吓人；
节奏和音量从头到尾保持稳定，没有明显的开头前奏和结尾收束，适合无缝循环播放；总时长${SEC}秒`;
// 名字 → [给谁用, 描述]
export const BGM = {
  meadow: ['白天草地（林间小道、菜园田埂、秋日果园、冒险白天草坪、地下城菜园地窖）', '明亮轻快的田园进行曲，木琴、拨弦、长笛和小军鼓，像阳光下的小花园在开派对，速度中等偏快'],
  volcano: ['火山（火山岩地、冒险怪兽岛、地下城熔岩温室）', '热烈有冲劲的冒险音乐，咚咚的大鼓和手鼓、铜管短句、有一点异域风的马林巴，像在冒着热气的火山上奔跑，但依然可爱'],
  beach: ['海边（海边沙滩、冒险后院泳池）', '轻松愉快的海岛风音乐，尤克里里、钢鼓、沙锤和口哨般的旋律，阳光、海风、水花的感觉'],
  snow: ['冰雪（雪原、地下城冰窟）', '晶莹清脆的冬日冒险音乐，钟琴、雪橇铃、拨弦弦乐和轻快的木管，像雪花在跳舞，速度中等'],
  night: ['月光夜晚（月光蘑菇林、夜晚模式、冒险月光夜晚、地下城蘑菇洞）', '神秘又俏皮的夜晚音乐，拨弦低音提琴、钢片琴、轻轻的木鱼和低音单簧管，像萤火虫和小蘑菇在月光下蹑手蹑脚地探险'],
  spooky: ['古墓王城（冒险古墓荒原、地下城怪物王城）', '滑稽的“小鬼故事”风格音乐，大管和低音拨弦一本正经地走路，羽管键琴和鬼魅的特雷门琴点缀，有点诡异但很好笑，像动画片里的鬼屋探险'],
  boss: ['Boss 战（地下城 Boss、棋局 Boss、每周 Boss）', '紧张激昂的卡通Boss战音乐，快速的弦乐跑动、铜管强奏、定音鼓，热血有气势但不恐怖，像动画片里的最终对决，速度快'],
  chess: ['棋局', '轻巧动脑的益智游戏音乐，拨弦弦乐、木琴、钢琴断奏和轻轻的手指响板，像在认真又开心地下棋，速度中等'],
  dungeon: ['地下城探险（不分主题时）', '勇敢的小探险队音乐，鼓点稳健、长笛和小号吹出跃跃欲试的旋律、拨弦伴奏，像举着火把走进神秘地洞，充满好奇'],
};

async function gen(name) {
  const [, desc] = BGM[name];
  const res = await fetch('https://ark.cn-beijing.volces.com/api/v3/contents/generations', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: 'doubao-seed-audio-1-5-261128', content: [{ type: 'text', text: `${desc}。${TAIL}` }], output_format: 'mp3', audio_config: { sample_rate: 44100 }, watermark: false }),
  });
  const j = await res.json().catch(() => ({}));
  const url = j.content?.audios?.[0]?.url;
  if (!url) throw new Error(`HTTP ${res.status} ${JSON.stringify(j).slice(0, 300)}`);
  const raw = path.join(out, `${name}.raw.mp3`);
  fs.writeFileSync(raw, Buffer.from(await (await fetch(url)).arrayBuffer()));
  // 做成能循环的：去掉头尾静音 → 结尾 X 秒淡出叠到开头 X 秒淡入上，中间照旧；循环时从「中间结尾」接回「叠好的开头」，接缝在淡入淡出里
  const X = 2;
  const trimmed = path.join(out, `${name}.trim.wav`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse', '-ar', '44100', '-ac', '2', trimmed]);
  const L = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', trimmed]).toString());
  const f = [
    `[0:a]atrim=0:${X},asetpts=N/SR/TB,afade=t=in:d=${X}[head]`,
    `[0:a]atrim=${L - X}:${L},asetpts=N/SR/TB,afade=t=out:d=${X}[tail]`,
    `[head][tail]amix=inputs=2:normalize=0[joint]`,
    `[0:a]atrim=${X}:${L - X},asetpts=N/SR/TB[mid]`,
    `[joint][mid]concat=n=2:v=0:a=1,asetpts=N/SR/TB,loudnorm=I=-18:TP=-2,aresample=44100[o]`,
  ].join(';');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', trimmed, '-filter_complex', f, '-map', '[o]', '-ar', '44100', '-ac', '2', '-b:a', '96k', path.join(out, `${name}.mp3`)]);
  fs.unlinkSync(raw); fs.unlinkSync(trimmed);
  return (j.usage?.duration_ms || 0) / 1000;
}

const todo = Object.keys(BGM).filter((n) => (!ONLY.length || ONLY.includes(n)) && (FORCE || !fs.existsSync(path.join(out, `${n}.mp3`))));
console.log(`要生成 ${todo.length} 首：${todo.join(' ')}`);
let sec = 0; let done = 0;
const q = todo.slice();
await Promise.all([0, 1, 2].map(async () => {
  while (q.length) {
    const n = q.shift();
    try { const s = await gen(n); sec += s; done++; console.log('好了', n, `${s} 秒`); } catch (e) { console.log('失败', n, e.message); }
  }
}));
console.log(`计费时长一共 ${sec.toFixed(1)} 秒`);
report({ use: 'music', model: 'doubao-seed-audio-1-5-261128', n: done, yuan: sec / 60 }); // 1 元 / 分钟（12-29 方舟价格页）
