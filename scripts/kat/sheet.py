# 录像拆成连续帧排一张：python3 scripts/kat/sheet.py <录像> <从第几秒> <几帧> <输出.jpg> [隔几帧] [裁 x y w h（录像像素）] [一行几格] [每格宽]
import subprocess, sys; from pathlib import Path; from PIL import Image, ImageDraw
def grab(f, t, n, step=1, crop=None, fps=60):
    vf = f"select='not(mod(n\\,{step}))'" + (f",crop={crop[2]}:{crop[3]}:{crop[0]}:{crop[1]}" if crop else ''); p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().split(','); w, h = (crop[2], crop[3]) if crop else map(int, p[:2])
    d = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', f, '-vf', vf, '-vsync', '0', '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout; k = w * h * 3; return [Image.frombytes('RGB', (w, h), d[i * k:(i + 1) * k]) for i in range(len(d) // k)]
def grid(l, cols, cw):
    ch = round(l[0].height * cw / l[0].width); o = Image.new('RGB', (cols * cw, -(-len(l) // cols) * ch))
    for i, im in enumerate(l): o.paste(im.resize((cw, ch), Image.LANCZOS), (i % cols * cw, i // cols * ch)); ImageDraw.Draw(o).text((i % cols * cw + 4, i // cols * ch + 3), str(i), fill=(255, 60, 60))
    return o
if __name__ == '__main__':
    a = sys.argv[1:]; crop = [int(q) for q in a[5].split(',')] if len(a) > 5 and a[5] else None; grid(grab(a[0], a[1], int(a[2]), int(a[4]) if len(a) > 4 else 1, crop), int(a[6]) if len(a) > 6 else 6, int(a[7]) if len(a) > 7 else 320).save(a[3], quality=86)
