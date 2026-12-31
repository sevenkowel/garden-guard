// 录像公用方法的自测（film.mjs，约 10 秒，要 ffmpeg）：node scripts/test-film.mjs [装着 0000.jpg… 的文件夹]
//   同一批 JPG 用老办法（先存盘再合）和新办法（走管道）各合一次，逐帧比；再看 ffmpeg 报错、半路退出、没装的时候
import { spawnSync, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { film, sheet } from './film.mjs'; import { newDir } from './tidy.mjs';
let bad = 0; const ok = (c, s) => { console.log(c ? '✓' : '✗', s); if (!c) bad++; };
if (spawnSync('ffmpeg', ['-version']).error) { console.log('– 跳过：没装 ffmpeg'); process.exit(0); }
const T = newDir('gg-film-'); let dir = process.argv[2];
if (!dir) { dir = path.join(T, 'src'); fs.mkdirSync(dir); execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=844x390:rate=30', '-frames:v', '60', '-q:v', '2', '-start_number', '0', path.join(dir, '%04d.jpg')]); }
const list = fs.readdirSync(dir).filter((f) => /^\d{4}\.jpg$/.test(f)).sort().map((f) => fs.readFileSync(path.join(dir, f)));
const args = ['-vf', 'scale=1266:586:flags=lanczos', '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
const md5 = (f) => execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-f', 'framemd5', '-'], { encoding: 'utf8', maxBuffer: 1e8 }); const info = (f) => execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,duration,nb_read_frames,pix_fmt,color_range', '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim().replace(/\n/g, ' ＋ ');
const all = async (v) => { for (const b of list) await v.add(b); return v.end(); };
for (const [name, sound] of [['没声音', null], ['带声音', Buffer.from(Float32Array.from({ length: Math.ceil((list.length / 30 + 0.3) * 44100) }, (_, i) => Math.sin(i / 20) * 0.4).buffer)]]) {
  const s = ['-f', 'f32le', '-ar', '44100', '-ac', '1']; const more = sound ? ['-c:a', 'aac', '-b:a', '128k', '-shortest', ...args] : args; const a = path.join(T, 'old.mp4'); const b = path.join(T, '还没有的文件夹', 'new.mp4'); if (sound) fs.writeFileSync(path.join(T, 'a.f32'), sound);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dir, '%04d.jpg'), ...(sound ? [...s, '-i', path.join(T, 'a.f32')] : []), ...more, a]);
  const n = await all(film({ out: b, args: more, sound: sound && { args: s, data: sound } })); const [x, y] = [md5(a), md5(b)];
  ok(x === y && n === list.length && x.split('\n').filter((l) => /^0,/.test(l)).length === n, `${name}：${n} 格，逐帧一样`); ok(info(a) === info(b), `${name}：格数、时长、尺寸一样（${info(b)}）`);
}
{ const keep = path.join(T, 'k'); const v = film({ out: path.join(T, 's.mp4'), args, keep, all: false, shots: [3, 5] }); await all(v); ok(fs.readdirSync(keep).join() === '0003.jpg,0005.jpg' && fs.readFileSync(path.join(keep, '0003.jpg')).equals(list[3]), 'shots：只存点名的那两格'); await all(film({ out: path.join(T, 's.mp4'), args, keep, all: true })); ok(fs.readdirSync(keep).length === list.length, 'KEEP：每一格都存'); }
{ const out = path.join(T, '留着.mp4'); fs.writeFileSync(out, '以前录好的'); const bad1 = async (o, feed = all) => feed(film({ out, args, ...o })).then(() => '', (e) => e.message); const same = () => fs.readFileSync(out, 'utf8') === '以前录好的' && !fs.readdirSync(T).some((f) => f.includes('.part'));
  let m = await bad1({ args: ['-c:v', '没有这种'] }); ok(/没合成/.test(m) && /没有这种/.test(m) && same(), 'ffmpeg 报错：说清楚原因，以前录好的还在');
  m = await bad1({ bin: path.join(T, '没有') }); ok(/没装 ffmpeg/.test(m) && same(), '没装 ffmpeg：说清楚');
  m = await bad1({ args: ['-frames:v', '2', ...args] }, async (v) => { for (let i = 0; i < 40; i++) for (const b of list) await v.add(b); return v.end(); }); ok(/提前退出/.test(m) && same(), '半路自己退出：报错，不会一直等');
  m = await bad1({}, async (v) => v.end()); ok(/一格都没收到/.test(m) && same(), '一格都没有：报错'); }
{ const out = path.join(T, '也没有', 'x.jpg'); sheet(list.slice(0, 5), { out, cw: 200, ch: 92, cols: 4 }); ok(/200x92|800x184/.test(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', out], { encoding: 'utf8' })), '排格图：5 张排成两排'); }
console.log(bad ? `✗ ${bad} 处不对` : '✓ 录像没问题'); process.exit(bad ? 1 : 0);
