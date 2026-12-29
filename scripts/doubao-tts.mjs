// 豆包语音合成 3.0（云端）的公用小模块（2026-12-13）：台词 gen-voice-lines.mjs、英语 gen-voice.mjs、中文读题 gen-voice-zh.mjs 都用它
// 密钥：火山引擎控制台建的 API Key，存在 garden-guard/.tts-key（已在 .gitignore 里）。只把要读的文字发给豆包
// 接口：https://docs.volcengine.com/docs/doubao-voice/seed-tts-3-0-http-streaming；音色列表：…/voice-list-3-0-1
// 计费：一个汉字算 2 个字符，别的算 1 个；1.5 元 / 万字符
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { report } from './ai-report.mjs';
export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const voiceId = (name) => `multi_${name}_v3_uranus_bigtts`;
export const billChars = (t) => [...t].reduce((b, c) => b + (/[一-鿿]/.test(c) ? 2 : 1), 0);
export const yuan = (n) => (n / 10000 * 1.5).toFixed(2);

let KEY = null;
function key() {
  if (KEY) return KEY;
  const f = path.join(root, '.tts-key');
  if (!fs.existsSync(f)) { console.log('没找到 .tts-key：把火山引擎的 API Key 存进 garden-guard/.tts-key'); process.exit(1); }
  return (KEY = fs.readFileSync(f, 'utf8').trim());
}

// 合成一句，返回 mp3 的 Buffer。v = { vid, speed, pitch, instr }
export async function tts(text, v) {
  const vs = { speed: v.speed ?? 1 };
  if (v.pitch) vs.pitch = v.pitch;
  if (v.instr) vs.instructions = [v.instr];
  const res = await fetch(`https://voice.cn-beijing.volces.com/api/v3/text-to-speech/${encodeURIComponent(v.vid)}/streaming`, {
    method: 'POST', headers: { 'X-Api-Key': key(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'doubao-seed-tts-3.0', voice_settings: vs }),
  });
  const txt = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${txt.slice(0, 300)}`);
  const parts = [];
  for (const line of txt.split('\n')) {
    if (!line.trim()) continue;
    const ev = JSON.parse(line);
    if (ev.event === 'audio' && ev.audio) parts.push(Buffer.from(ev.audio, 'base64'));
    else if (ev.event === 'error') throw new Error(JSON.stringify(ev.error).slice(0, 300));
  }
  if (!parts.length) throw new Error(`没有音频：${txt.slice(0, 200)}`);
  return Buffer.concat(parts);
}

// 存成文件：.mp3 / .m4a 都转成单声道小文件；trim 去掉头尾的静音（读题一段段接着放时不拖拍）
// af：再过一遍 ffmpeg 音效（Boss 的回声、机器人声…）
export function save(buf, dst, { kbps = 32, trim = false, af: fx = '' } = {}) {
  const raw = `${dst}.raw.mp3`;
  fs.writeFileSync(raw, buf);
  const af = trim ? ['-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,adelay=40'] : fx ? ['-af', fx] : [];
  const codec = dst.endsWith('.m4a') ? ['-c:a', 'aac'] : [];
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, ...af, '-ac', '1', '-ar', '24000', ...codec, '-b:a', `${kbps}k`, dst]);
  fs.unlinkSync(raw);
}

// 一批任务：jobs = [{ name, text, v, dst, sig }]；几路同时跑，失败重试 2 次；done(job) 在每句成功后调
export async function runAll(jobs, { workers = 6, kbps, trim, done } = {}) {
  let ok = 0; let fail = 0; let n = 0; let chars = 0;
  const queue = jobs.slice();
  const worker = async () => {
    while (queue.length) {
      const j = queue.shift();
      for (let t = 0; t < 3; t++) {
        try { const mp3 = await tts(j.text, j.v); chars += billChars(j.text); save(mp3, j.dst, { kbps, trim, af: j.v.af }); ok++; done?.(j); break; } catch (e) {
          if (t === 2) { fail++; console.log('失败', j.name, j.text, e.message); } else await new Promise((r) => setTimeout(r, 1500 * (t + 1)));
        }
      }
      if (++n % 100 === 0) console.log(`…${n}/${jobs.length}`);
    }
  };
  await Promise.all(Array.from({ length: workers }, worker));
  report({ use: 'voice', model: 'doubao-seed-tts-3.0', n: ok + fail, chars, yuan: chars / 10000 * 1.5 });
  return { ok, fail };
}

// 生成记录：<目录>/index.json 记每个文件用什么声音、什么文字生成的，变了才重新生成
export function loadIndex(dir) {
  const f = path.join(dir, 'index.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
}
export const saveIndex = (dir, idx) => fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(idx));
