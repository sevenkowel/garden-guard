#!/usr/bin/env python3
"""把游戏字体（站酷快乐体，public/fonts/kuaile2.woff2，872KB）拆成小程序用的两个小包，放在 public/sprites/fonts/：

  kuaile-ui.woff2   界面包：代码（public/js、页面、样式）里出现过的所有字 + 英文数字标点，打开小程序先加载
  kuaile-ext.woff2  扩展包：其余的一级常用汉字（GB2312 一级 3755 个），家长自己写的任务名、昵称多半在这里，晚一点后台加载

小程序里先用界面包画出首屏，扩展包随后补上；两个包都存到手机上，下次打开不用再下载（miniprogram/platform.js 的 loadGameFonts）。
网页版不受影响，还是用完整字体（浏览器自己会缓存）。

什么时候要重新跑：界面里加了「一级常用字以外」的生僻字（新加的常用字已经在扩展包里，不跑也能显示）。
跑完 /sprites/_v.json 的素材版本号会变，小程序下次打开会自动换成新字体。

用法（仓库根目录）：python3 scripts/font-subset.py     需要 fonttools：pip3 install fonttools brotli
"""
import glob
import os
from fontTools import subset
from fontTools.ttLib import TTFont

SRC = 'public/fonts/kuaile2.woff2'
OUT = 'public/sprites/fonts'


def chars_in_code():
    s = set()
    for p in glob.glob('public/js/*.js') + glob.glob('public/js/*.mjs') + glob.glob('public/*.html') + ['public/styles.css']:
        with open(p, encoding='utf-8') as f:
            s |= set(f.read())
    return s


def gb2312_level1():
    s = set()
    for hi in range(0xB0, 0xD8):
        for lo in range(0xA1, 0xFF):
            try:
                s.add(bytes([hi, lo]).decode('gb2312'))
            except UnicodeDecodeError:
                pass
    return s


def build(chars, out):
    font = TTFont(SRC)
    have = set(font.getBestCmap())
    keep = ''.join(c for c in chars if ord(c) in have)
    opt = subset.Options()
    opt.flavor = 'woff2'
    opt.layout_features = ['*']
    opt.notdef_outline = True
    sub = subset.Subsetter(opt)
    sub.populate(text=keep)
    sub.subset(font)
    font.flavor = 'woff2'
    font.save(out)
    return len(keep), os.path.getsize(out)


def main():
    os.makedirs(OUT, exist_ok=True)
    base = {chr(c) for c in range(0x20, 0x7f)} | set('，。！？、；：“”‘’（）《》【】…—～·「」『』〈〉￥％＋－＝×÷')
    ui = chars_in_code() | base
    ext = gb2312_level1() - ui
    n1, s1 = build(ui, f'{OUT}/kuaile-ui.woff2')
    n2, s2 = build(ext, f'{OUT}/kuaile-ext.woff2')
    print(f'✓ 界面包 {n1} 字 {s1 // 1024}KB，扩展包 {n2} 字 {s2 // 1024}KB（原字体 {os.path.getsize(SRC) // 1024}KB）')


if __name__ == '__main__':
    main()
