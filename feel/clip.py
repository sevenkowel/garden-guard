#!/usr/bin/env python3
# 几段录像接成一段（不重新压，画质不变）：python3 feel/clip.py 输出.mp4 名字 [名字 …]；一段一段在 art-inbox/2026-12-31-way/rec/<名字>.mp4（feel/rec.mjs 录的，上面的字用它的 TITLE='…' 写）
import sys, subprocess, os, tempfile
out = sys.argv[1]; L = ''.join(f"file '{os.path.abspath(f'art-inbox/2026-12-31-way/rec/{n}.mp4')}'\n" for n in sys.argv[2:])
with tempfile.NamedTemporaryFile('w', suffix='.txt') as f: # 只是一张几行字的名单
    f.write(L); f.flush(); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f.name, '-c', 'copy', '-movflags', '+faststart', out], check=True)
print(out, os.path.getsize(out) // 1024, 'KB')
