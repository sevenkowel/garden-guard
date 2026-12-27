#!/usr/bin/env python3
"""扫描 art-inbox，生成 review.html 审图页（展示实际要上线的 webp 成品）。

用法: python3 scripts/art_contact_sheet.py
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INBOX = os.path.join(ROOT, "art-inbox")
WEBP = os.path.join(INBOX, "webp")

GROUPS = [
    ("场景", ["bg_"]),
    ("种植坑 / 界面", ["slot_", "ui_"]),
    ("植物", ["plant_"]),
    ("僵尸", ["zombie_"]),
    ("特效", ["fx_"]),
]


def load_manifest():
    p = os.path.join(WEBP, "manifest.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8"))
    return {}


def card(name, man):
    png = os.path.join(INBOX, name + ".png")
    rel = f"webp/{name}.webp" if os.path.exists(os.path.join(WEBP, name + ".webp")) else name + ".png"
    m = man.get(name)
    if m:
        info, badge, cls = f"{m['w']}×{m['h']} · {m['kb']:.0f}KB · q{m['q']}", "webp", "ok"
    else:
        im = Image.open(png)
        info, badge, cls = f"{im.width}×{im.height} · {os.path.getsize(png)/1024:.0f}KB", "未压", "warn"
    v = int(os.path.getmtime(os.path.join(INBOX, rel)))
    return f"""
    <figure>
      <div class="ph"><img src="{rel}?v={v}" alt="{name}" loading="lazy"></div>
      <figcaption><b>{name}</b><span>{info} · <em class="{cls}">{badge}</em></span></figcaption>
    </figure>"""


def main():
    names = sorted(os.path.splitext(f)[0] for f in os.listdir(INBOX) if f.endswith(".png"))
    if not names:
        print("art-inbox 里还没有 png")
        return
    man = load_manifest()
    sections, used = [], set()
    for title, prefixes in GROUPS:
        items = [n for n in names if any(n.startswith(p) for p in prefixes)]
        used.update(items)
        if items:
            sections.append(f"<h2>{title}<span>{len(items)}</span></h2><div class='grid'>"
                            + "".join(card(n, man) for n in items) + "</div>")
    rest = [n for n in names if n not in used]
    if rest:
        sections.append(f"<h2>未归类<span>{len(rest)}</span></h2><div class='grid'>"
                        + "".join(card(n, man) for n in rest) + "</div>")

    total = sum(v["kb"] for v in man.values()) / 1024
    avg = total * 1024 / max(1, len(man))
    doc = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>garden-guard 美术审图 · {len(names)} 张</title>
<style>
  :root {{ color-scheme: dark; }}
  * {{ box-sizing: border-box; }}
  body {{ margin:0; padding:28px 32px 60px; background:#111418; color:#e6e9ee;
        font:14px/1.5 -apple-system,"PingFang SC","Helvetica Neue",sans-serif; }}
  header {{ display:flex; align-items:baseline; gap:14px; flex-wrap:wrap; }}
  h1 {{ font-size:18px; font-weight:600; margin:0; letter-spacing:.02em; }}
  .meta {{ color:#7d8896; font-size:12px; font-variant-numeric:tabular-nums; }}
  h2 {{ font-size:13px; font-weight:600; color:#9aa6b4; margin:30px 0 12px;
       text-transform:uppercase; letter-spacing:.08em; }}
  h2 span {{ color:#4d584f; margin-left:8px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(196px,1fr)); gap:14px; }}
  figure {{ margin:0; background:#191d23; border:1px solid #242a32; border-radius:8px; overflow:hidden; }}
  .ph {{ aspect-ratio:1; display:grid; place-items:center; padding:6px; background-color:#1b1f25;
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
  em.warn {{ color:#b08a3c; }}
</style></head><body>
<header><h1>garden-guard 美术审图</h1>
<span class="meta">{len(names)} 张 · webp 合计 {total:.2f}MB · 均 {avg:.0f}KB</span></header>
<p class="meta">网格里是归一化后的上线成品：角色 512×512（底边对齐 85%），场景 715×1280。点图看原尺寸。</p>
{''.join(sections)}
</body></html>"""
    dst = os.path.join(INBOX, "review.html")
    open(dst, "w", encoding="utf-8").write(doc)
    print(f"written {dst}  ({len(names)} images, webp {total:.2f}MB)")


if __name__ == "__main__":
    main()
