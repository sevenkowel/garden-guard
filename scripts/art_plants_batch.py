#!/usr/bin/env python3
"""植物卡批次流水线：抠底 → 归一化 512×512 → 审图页。

用法:
    # 1) 把 _batch1/ 里的原图抠底并裁边，输出到 art-inbox/plants/
    python3 scripts/art_plants_batch.py art-inbox/_batch1 --name "第1批 豆子家族(一)"
    # 2) 只做归一化 + 审图（图已在 plants/ 里）
    python3 scripts/art_plants_batch.py --name "第1批 豆子家族(一)"

规则与第 1 批一致：512×512、内容底边压在 85%、宽度 ≤80%。
输出: art-inbox/plants/<name>.png（原尺寸裁边）  art-inbox/plants/_512/<name>.png（游戏用）
      art-inbox/plants/review_<slug>.html
"""
import argparse
import glob
import json
import math
import os
import re
import sys
from collections import deque

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from art_bg_remove import process as remove_bg  # noqa: E402
from art_white_edge import measure as white_edge  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLANTS = os.path.join(ROOT, "art-inbox", "plants")
OUT512 = os.path.join(PLANTS, "_512")


def norm_char(im, size=512, bottom=0.85, max_w=0.80, max_h=0.78):
    w, h = im.size
    k = min(size * max_w / w, size * max_h / h)
    c = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(c, ((size - c.width) // 2, max(0, int(size * bottom) - c.height)))
    return canvas


def blob_eyes(p):
    """找眼斑：chibi 风格每颗头有 2 只深色大眼，同高度的成对斑块=一颗头。

    在 plant_pea(1头)、double_pea(2头)、triple_pea(3头)、steam_pea(2头) 上校准通过。
    头盔遮挡眼睛时（如 tank_pea）会少算，属已知限制。
    """
    a = np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)
    al = a[..., 3] > 120
    ys, xs = np.where(al)
    if xs.size == 0:
        return []
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    H, W = y1 - y0 + 1, x1 - x0 + 1
    lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    band = np.zeros_like(al)
    band[y0:y0 + int(H * 0.55), x0:x1 + 1] = True
    dark = (lum < 78) & al & band
    er = dark.copy()
    for _ in range(2):                      # 腐蚀，去掉描边细线
        e = er.copy()
        e[1:, :] &= er[:-1, :]
        e[:-1, :] &= er[1:, :]
        e[:, 1:] &= er[:, :-1]
        e[:, :-1] &= er[:, 1:]
        er = e
    hh, ww = er.shape
    lab = np.zeros(er.shape, int)
    out, cur = [], 0
    for yy in range(hh):
        for xx in range(ww):
            if not (er[yy, xx] and lab[yy, xx] == 0):
                continue
            cur += 1
            q = deque([(yy, xx)])
            lab[yy, xx] = cur
            pts = []
            while q:
                cy, cx = q.popleft()
                pts.append((cy, cx))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < hh and 0 <= nx < ww and er[ny, nx] and lab[ny, nx] == 0:
                        lab[ny, nx] = cur
                        q.append((ny, nx))
            if 500 <= len(pts) <= 3000:
                py = [q0[0] for q0 in pts]
                px = [q0[1] for q0 in pts]
                bw, bh = max(px) - min(px) + 1, max(py) - min(py) + 1
                if 0.6 < bw / bh < 1.8:
                    out.append((sum(px) / len(px) / W, sum(py) / len(py) / H))
    return out


def count_heads(p):
    """返回 (推断头数, 是否可信)。眼斑按 y 聚类，取最大一层 / 2。"""
    b = blob_eyes(p)
    if len(b) < 2:
        return 0, False
    ys = sorted(v[1] for v in b)
    groups, cur = [], [ys[0]]
    for v in ys[1:]:
        if v - cur[-1] <= 0.05:
            cur.append(v)
        else:
            groups.append(cur)
            cur = [v]
    groups.append(cur)
    main = max(groups, key=len)
    n = len(main) / 2
    # 奇数层不可信（可能有遮挡）
    return (int(round(n)), len(main) % 2 == 0)


def parse_expected_heads(md_path):
    """从提示词文档解析「这颗植物该有几颗头」。没写 heads 的按 1 头。"""
    import re
    if not md_path or not os.path.exists(md_path):
        return {}
    txt = open(md_path, encoding="utf-8").read()
    out = {}
    for m in re.finditer(r"`([a-z0-9_]+\.png)`", txt):
        fname = m.group(1)
        # 该文件名之后最近的一个代码块
        rest = txt[m.end():]
        blk = re.search(r"```(.*?)```", rest, re.S)
        if not blk:
            continue
        body = blk.group(1)
        hm = re.search(r"(\d+)\s+heads", body)
        out[os.path.splitext(fname)[0]] = int(hm.group(1)) if hm else 1
    return out


def audit(p):
    """验收指标：不透明占比、右下角水印残留、底部土堆色、描边色。

    水印判据必须是"近白 + 低饱和"——只按不透明算会把植物自身的光晕/阴影
    在角落的像素误判成水印（实测火焰豆角落是深棕 (97,62,31)、饱和 0.69）。
    """
    a = np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)
    H, W = a.shape[:2]
    al = a[..., 3]
    corner = a[int(H * 0.94):, int(W * 0.88):]
    cm = corner[..., 3] > 40
    residue = 0.0
    if cm.sum() > 0:
        cpx = corner[..., :3][cm]
        mx, mn = cpx.max(1), cpx.min(1)
        whitish = (mn > 200) & ((mx - mn) < 25)     # 水印特征：近白、无彩
        residue = 100 * whitish.mean()
    px = a[..., :3][al > 60]
    lum = 0.299 * px[:, 0] + 0.587 * px[:, 1] + 0.114 * px[:, 2]
    ink = px[lum <= np.percentile(lum, 8)].mean(0)
    bot = a[int(H * 0.88):]
    m = bot[..., 3] > 40
    soil = "—"
    if m.sum() > 50:
        r, g, b = (bot[..., i][m].mean() for i in range(3))
        soil = "✓" if (r > g > b and r - b > 18) else "✗"
    return {"w": W, "h": H, "opaque": 100 * (al > 40).mean(),
            "residue": residue, "soil": soil, "ink": tuple(int(v) for v in ink)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src", nargs="?", default="", help="原始出图目录，省略则只做归一化")
    ap.add_argument("--name", default="植物卡", help="批次名，用于标题和文件名")
    ap.add_argument("--prompts", default="", help="提示词文档路径，用于核对头数")
    ap.add_argument("--only", default="", help="只处理这些名字，逗号分隔")
    a = ap.parse_args()

    os.makedirs(PLANTS, exist_ok=True)
    os.makedirs(OUT512, exist_ok=True)

    if a.src:
        raws = sorted(f for f in os.listdir(a.src) if f.endswith(".png"))
        for f in raws:
            remove_bg(os.path.join(a.src, f), PLANTS, trim=True, feather=1.2)

    names = sorted(os.path.splitext(os.path.basename(f))[0]
                   for f in glob.glob(os.path.join(PLANTS, "*.png")))
    if a.only:
        keep = {s.strip() for s in a.only.split(",") if s.strip()}
        names = [n for n in names if n in keep]

    expect = parse_expected_heads(a.prompts)
    rows = []
    for n in names:
        src = os.path.join(PLANTS, n + ".png")
        im = Image.open(src).convert("RGBA")
        norm = norm_char(im)
        norm.save(os.path.join(OUT512, n + ".png"))
        st = audit(src)
        we = white_edge(src)
        st["edge_delta"] = we["delta"] if we else 0
        st["border"] = bool(we and we["border"])
        got, sure = count_heads(src)
        st["heads_got"], st["heads_sure"] = got, sure
        st["heads_exp"] = expect.get(n, 1)
        rows.append((n, st))

    slug = re.sub(r"[^0-9A-Za-z]+", "_", a.name).strip("_") or "plants"
    cards = []
    for n, st in rows:
        warn = []
        if st["residue"] > 0.4:
            warn.append("水印残留")
        if st["soil"] != "✓":
            warn.append("无土堆")
        if st["border"]:
            warn.append("白边")
        head = ""
        if st["heads_exp"] > 1 or st["heads_got"] > 1:
            if st["heads_got"] == st["heads_exp"] and st["heads_sure"]:
                head = f'<em class="ok">头数 {st["heads_got"]}/{st["heads_exp"]}✓</em>'
            elif not st["heads_sure"]:
                head = f'<em class="warn">头数 测{st["heads_got"]}/应{st["heads_exp"]}? 需目检</em>'
            else:
                head = f'<em class="bad">头数 {st["heads_got"]}/应{st["heads_exp"]} ✗</em>'
                warn.append("头数不符")
        badge = ("<em class='bad'>" + "/".join(warn) + "</em>") if warn else "<em class='ok'>通过</em>"
        cards.append(f"""
    <figure>
      <div class="ph"><img src="_512/{n}.png" alt="{n}" loading="lazy"></div>
      <figcaption><b>{n}</b><span>{st['w']}×{st['h']} · 不透明 {st['opaque']:.0f}% ·
        描边({st['ink'][0]},{st['ink'][1]},{st['ink'][2]}) · 边缘差{st['edge_delta']:+.0f} · {head} {badge}</span></figcaption>
    </figure>""")

    doc = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{a.name} · 验收</title>
<style>
  :root {{ color-scheme: dark; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; padding:28px 32px 60px; background:#111418; color:#e6e9ee;
        font:14px/1.5 -apple-system,"PingFang SC","Helvetica Neue",sans-serif; }}
  header {{ display:flex; align-items:baseline; gap:14px; flex-wrap:wrap; }}
  h1 {{ font-size:18px; font-weight:600; margin:0; }}
  .meta {{ color:#7d8896; font-size:12px; font-variant-numeric:tabular-nums; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(190px,1fr));
          gap:14px; margin-top:18px; }}
  figure {{ margin:0; background:#191d23; border:1px solid #242a32; border-radius:8px; overflow:hidden; }}
  .ph {{ aspect-ratio:1; display:grid; place-items:center; padding:4px; background-color:#1b1f25;
      background-image:linear-gradient(45deg,#22272e 25%,transparent 25%,transparent 75%,#22272e 75%),
                       linear-gradient(45deg,#22272e 25%,transparent 25%,transparent 75%,#22272e 75%);
      background-size:16px 16px; background-position:0 0,8px 8px; }}
  .ph img {{ max-width:100%; max-height:100%; object-fit:contain; }}
  figcaption {{ padding:8px 10px 10px; border-top:1px solid #242a32; }}
  figcaption b {{ display:block; font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;
                 color:#cfd6df; font-weight:500; word-break:break-all; }}
  figcaption span {{ font-size:11px; color:#6c7784; font-variant-numeric:tabular-nums; }}
  em {{ font-style:normal; }}
  em.ok {{ color:#5aa06a; }}
  em.bad {{ color:#c07050; }}
  em.warn {{ color:#c8a24a; }}
</style></head><body>
<header><h1>{a.name}</h1><span class="meta">{len(rows)} 张 · 512×512 底边 85%</span></header>
<p class="meta">棋盘格 = 透明区。每张下方标了描边色，全批应接近深棕 (60-85, 40-60, 10-30)。</p>
<div class="grid">{''.join(cards)}</div>
</body></html>"""
    dst = os.path.join(PLANTS, f"review_{slug}.html")
    open(dst, "w", encoding="utf-8").write(doc)

    print(f"\n{len(rows)} 张已归一到 512 -> {OUT512}")
    print(f"审图页 -> {dst}")
    bad = [n for n, st in rows if st["residue"] > 0.4 or st["soil"] != "✓" or st["border"]]
    print(f"验收：{len(rows) - len(bad)}/{len(rows)} 通过" + (f"  问题：{', '.join(bad)}" if bad else ""))


if __name__ == "__main__":
    main()
