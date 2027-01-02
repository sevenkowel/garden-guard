// 录像公用（12-31，TAI-88）：一格一格的 JPG 直接送给 ffmpeg，不先存成几百张图再合。画质、帧数和以前一样（自测 node scripts/test-film.mjs 逐帧比）
//   const v = film({ out: 'a.mp4', fps: 30, args: ['-c:v', 'libx264', …], keep: '存图的文件夹' });
//   await v.add(图);   await v.end();   → 回一共几格。ffmpeg 报错、半路退出，add / end 会抛错，写着 ffmpeg 说了什么；以前录好的同名文件不动
//   KEEP=1：每一格都存进 keep（add 的第二个参数是文件名上的号，不写就从 0 数）；shots: [12, 40]：只存这几格（从 0 数）；out 不写：只存图，不合成
//   codec: 'webp'：送进来的是 webp（不写是 JPG）
//   sound: { args: ['-f', 'f32le', …], data }：声音也走管道
import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { own, forget } from './tidy.mjs';

export function film({ out = '', fps = 30, args = [], sound = null, keep = '', all = !!process.env.KEEP, shots = [], pad = 4, codec = 'mjpeg', bin = 'ffmpeg' }) {
  let n = 0; let said = ''; let why = null; const pick = new Set(shots); const save = keep && (all || pick.size); if (save) { fs.rmSync(keep, { recursive: true, force: true }); fs.mkdirSync(keep, { recursive: true }); }
  const store = (b, no = n) => { if (save && (all || pick.has(n))) fs.writeFileSync(path.join(keep, `${String(no).padStart(pad, '0')}.${codec === 'mjpeg' ? 'jpg' : codec}`), b); };
  if (!out) return { get n() { return n; }, async add(b, no) { store(b, no); n++; }, async end() { return n; } };
  fs.mkdirSync(path.dirname(out), { recursive: true }); const part = `${out}.${process.pid}.part${path.extname(out)}`; /* 没录完的不顶替以前的 */
  const p = own(spawn(bin, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', codec, '-i', 'pipe:0', ...(sound ? [...sound.args, '-i', 'pipe:3'] : []), ...args, part], { stdio: ['pipe', 'ignore', 'pipe', ...(sound ? ['pipe'] : [])] }), part);
  p.stderr.on('data', (d) => { said = (said + d).slice(-2000); });
  const done = new Promise((r) => { p.on('error', (e) => { why = e.code === 'ENOENT' ? '没装 ffmpeg' : e.message; r(); }); p.on('close', (c, s) => { if (c) why ??= `退出码 ${c}`; else if (s) why ??= `被关掉了（${s}）`; r(); }); }); let over = false; done.then(() => { over = true; });
  p.stdin.on('error', () => {}); /* 它先退出了：原因在 done 里 */ if (sound) { p.stdio[3].on('error', () => {}); p.stdio[3].end(sound.data); }
  const fail = () => { fs.rmSync(part, { force: true }); forget(part); return new Error(`录像没合成（${path.basename(out)}，送到第 ${n} 格）：ffmpeg ${why || '提前退出了'}${said ? `\n${said.trim()}` : ''}`); };
  return {
    get n() { return n; },
    async add(b, no) { if (over) throw fail(); store(b, no); n++; if (!p.stdin.write(b)) { let go; await Promise.race([new Promise((r) => { go = r; p.stdin.once('drain', r); }), done]); p.stdin.off('drain', go); if (over) throw fail(); } },
    async end() { p.stdin.end(); await done; if (!n) why = '一格都没收到'; if (why) throw fail(); fs.renameSync(part, out); forget(part); return n; },
  };
}
/** 几张图（webp、jpg 都行）排成一张：图从管道给 python，不落盘。cw、ch 一格多大，cols 一排几格 */
export function sheet(list, { out, cw, ch, cols = 4, quality = 88 }) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const py = `import sys,io,struct\nfrom PIL import Image\nr=sys.stdin.buffer;L=[]\nwhile True:\n h=r.read(4)\n if not h:break\n L.append(r.read(struct.unpack('<I',h)[0]))\nw,h,n=${cw},${ch},${cols}\no=Image.new('RGB',(w*n,h*-(-len(L)//n)))\nfor i,b in enumerate(L):o.paste(Image.open(io.BytesIO(b)).convert('RGB').resize((w,h)),(i%n*w,i//n*h))\no.save(sys.argv[1],quality=${quality})`;
  execFileSync('python3', ['-c', py, out], { input: Buffer.concat(list.flatMap((b) => { const h = Buffer.alloc(4); h.writeUInt32LE(b.length); return [h, b]; })), stdio: ['pipe', 'inherit', 'inherit'], maxBuffer: 1e8 });
}
