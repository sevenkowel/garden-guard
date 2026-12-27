# -*- coding: utf-8 -*-
"""主角拆零件（方案 docs/design/2026-12-26-主角动作重做方案.md）：python3 -W ignore scripts/hero-parts.py [看] [boy_set_nut…]（全部约 30 秒，写名字只切那几张）
从地下城那批旋转图（art-inbox/2026-12-23-dungeon/spin_*.png，左半边朝右、右半边是背面）剪出头、身子、胳膊、腿、武器，
拼成 public/sprites/hero/<boy|girl>[_衣服].webp，位置写进 public/js/play/man-parts.js。胳膊挡住的胸口、皱着的眉毛是补画的。
Codex 画的正式零件到了以后，把切法换掉就行，动作（play/man.js）不用改。加「看」会把零件摊开存到 scripts/mini-test/out/hero-parts.jpg"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = R + '/art-inbox/2026-12-23-dungeon/spin_%s.png'; HERO = R + '/art-inbox/2026-12-14-hero/hero_%s.png'; K = 0.42; INK = (74, 26, 12)
WEAR = ['', '_set_nut', '_set_frost', '_set_flame', '_set_scarecrow']
# 每身衣服的切割线（原图 1672×941 上的点）。hip 胯、knee 膝、sh 肩、el 肘、hand 拳头
C = {
 'boy': dict(fore=[(328,498),(345,496),(400,499),(425,488),(455,483),(480,488),(495,505),(495,525),(480,538),(460,551),(440,555),(420,549),(400,547),(345,557),(326,559)], slv=[(233,562),(232,545),(239,520),(255,504),(290,497),(310,487),(350,485),(361,494),(352,500),(338,515),(334,535),(338,552),(351,556),(346,567),(320,571),(300,565),(285,566),(262,562)],
  thigh=[(395,640),(440,664),(465,679),(486,690),(489,715),(476,729),(440,737),(395,757),(379,747),(371,725),(390,718),(372,712),(360,690),(370,655)], boot=[(395,754),(440,736),(479,722),(494,740),(500,762),(530,774),(547,805),(542,838),(420,840),(402,832),(400,790),(403,780)], hip=(338,640), knee=(432,722), sh=(272,530), pants=(400,685),
  body=[(250,498),(404,494),(404,560),(398,620),(401,640),(388,668),(352,690),(320,695),(285,690),(255,672),(236,652),(240,630),(150,632),(95,560),(150,535),(238,560)], hole=(498,572), eyes=[(286,370,357,440),(419,352,469,423)], brow=[(283,340,365,380),(413,319,463,370)], mouth=(344,441,417,489), notch=(298,360,484), chin=(200,490)),
 'boy_set_nut': dict(fore=[(322,500),(345,500),(410,502),(425,493),(450,489),(478,494),(495,512),(493,532),(478,548),(455,561),(435,564),(415,557),(345,564),(322,563)], slv=[(214,545),(211,525),(218,500),(230,486),(255,481),(300,481),(318,493),(345,494),(348,503),(336,512),(328,530),(328,552),(338,565),(330,574),(305,574),(285,560),(262,555),(240,560)],
  thigh=[(392,650),(445,655),(480,680),(501,715),(498,736),(480,743),(450,743),(425,736),(415,723),(385,726),(365,708),(355,690),(370,665)], boot=[(390,724),(420,725),(440,742),(480,742),(501,724),(511,765),(546,775),(562,805),(562,842),(425,842),(416,825),(416,780),(400,755),(388,742)], hip=(340,640), knee=(446,722), sh=(262,526), pants=(395,692),
  body=[(238,498),(408,494),(412,560),(406,592),(430,615),(464,650),(405,657),(388,648),(368,650),(352,692),(330,702),(300,687),(282,645),(262,657),(220,652),(165,622),(128,612),(118,585),(160,560),(238,572)], hole=(498,584), eyes=[(284,372,356,443),(416,354,466,424)], brow=[(281,343,363,381),(411,322,460,371)], mouth=(343,444,417,491), notch=(222,350,482), chin=(200,482)),
 'boy_set_frost': dict(fore=[(330,486),(350,481),(368,484),(378,494),(400,495),(425,489),(445,491),(461,507),(459,530),(441,545),(418,550),(395,548),(372,553),(358,559),(340,557),(329,545)], slv=[(192,522),(191,500),(195,470),(205,461),(225,454),(229,467),(245,471),(262,461),(290,467),(307,480),(307,489),(337,490),(339,549),(300,553),(285,546),(275,549),(240,546),(215,551),(197,541)],
  thigh=[(390,650),(425,662),(435,685),(450,677),(473,690),(481,708),(471,726),(440,741),(410,746),(375,763),(357,749),(351,728),(370,719),(355,705),(345,690),(360,660)], boot=[(385,755),(410,745),(440,738),(470,722),(479,760),(505,771),(517,800),(514,837),(395,840),(386,828),(388,790)], hip=(325,640), knee=(420,722), sh=(262,520), pants=(385,690),
  body=[(245,490),(362,490),(368,560),(362,592),(375,605),(400,612),(431,640),(420,657),(400,661),(380,665),(362,650),(350,640),(306,645),(290,677),(262,682),(225,668),(176,628),(130,630),(100,590),(92,555),(140,545),(230,570)], hole=(490,562), eyes=[(271,374,332,431),(381,362,420,419)], brow=[(271,347,340,384),(377,333,419,376)], mouth=(320,434,382,475), notch=(196,345,455), chin=(190,455)),
 'boy_set_flame': dict(fore=[(312,501),(340,498),(398,500),(412,493),(440,492),(460,500),(471,515),(469,535),(455,551),(432,561),(412,557),(398,551),(340,559),(318,561),(311,545)], slv=[(199,536),(204,515),(207,489),(225,484),(250,481),(300,481),(329,485),(333,496),(321,505),(314,525),(317,550),(319,563),(302,557),(292,541),(280,536),(262,546),(240,549),(215,546)],
  thigh=[(400,650),(430,650),(455,690),(468,687),(486,725),(476,746),(440,749),(395,763),(377,751),(384,738),(372,722),(358,700),(375,665)], boot=[(395,760),(440,748),(478,742),(491,760),(530,774),(547,805),(545,840),(415,842),(408,825),(410,790)], hip=(330,640), knee=(434,728), sh=(262,520), pants=(405,692),
  body=[(238,498),(382,494),(386,560),(378,592),(400,610),(430,645),(405,657),(385,671),(357,669),(335,691),(318,696),(300,691),(275,673),(232,681),(205,661),(185,640),(140,632),(108,590),(150,565),(238,580)], hole=(498,588), eyes=[(264,374,338,441),(394,356,438,425)], brow=[(261,344,346,389),(388,327,434,380)], mouth=(325,443,393,490), notch=(205,335,482), chin=(195,482)),
 'girl': dict(fore=[(322,494),(345,496),(410,499),(425,489),(450,483),(475,489),(493,505),(492,527),(478,541),(455,552),(435,556),(418,551),(405,546),(345,555),(326,557)], slv=[(262,575),(261,550),(265,520),(278,503),(300,496),(318,487),(350,484),(361,494),(345,500),(333,515),(331,538),(338,553),(351,560),(340,567),(318,569),(300,563),(285,567)],
  thigh=[(395,640),(440,660),(468,682),(493,705),(491,722),(470,731),(420,746),(385,759),(371,740),(369,718),(385,712),(370,705),(358,690),(370,655)], boot=[(395,756),(440,740),(480,725),(493,750),(530,764),(549,800),(547,840),(410,840),(400,825),(404,790)], hip=(338,638), knee=(430,722), sh=(290,528), pants=(400,683),
  body=[(272,498),(404,494),(404,560),(398,620),(401,640),(388,668),(352,690),(320,695),(285,690),(255,672),(236,652),(246,630),(150,632),(100,615),(110,580),(180,560),(262,565)], hole=(498,572), eyes=[(282,364,357,437),(416,351,468,422)], brow=[(283,338,363,379),(412,320,463,370)], mouth=(343,441,416,488), notch=(298,360,484), chin=(215,484, 176)),
 'girl_set_nut': dict(fore=[(320,505),(345,504),(405,508),(420,499),(445,496),(468,502),(485,518),(484,540),(468,556),(445,567),(425,569),(408,561),(345,567),(322,569)], slv=[(201,560),(202,535),(209,505),(230,487),(255,481),(290,482),(310,487),(330,495),(349,497),(351,506),(336,512),(326,530),(326,555),(339,568),(320,575),(298,569),(270,573),(240,567),(222,563),(212,571)],
  thigh=[(388,655),(425,660),(455,690),(471,715),(469,736),(440,743),(410,739),(400,729),(375,723),(358,708),(345,690),(360,665)], boot=[(372,730),(400,728),(420,742),(462,742),(478,740),(491,765),(525,774),(542,805),(542,840),(402,842),(398,815),(400,790),(385,760),(369,748)], hip=(328,642), knee=(426,722), sh=(262,528), pants=(385,692),
  body=[(240,505),(386,500),(384,565),(378,600),(400,625),(429,655),(395,665),(372,654),(364,656),(345,697),(320,704),(300,692),(282,652),(255,670),(215,667),(158,640),(145,605),(180,595),(238,590)], hole=(505,596), eyes=[(256,364,332,433),(387,349,431,415)], brow=[(259,336,338,376),(381,319,427,365)], mouth=(320,434,389,485), notch=(205,352,480), chin=(205,480, 194)),
 'girl_set_frost': dict(fore=[(322,490),(345,483),(362,489),(380,498),(395,488),(415,491),(440,493),(461,502),(466,520),(459,540),(441,554),(415,554),(400,563),(380,557),(368,566),(350,572),(331,569),(323,550)], slv=[(195,555),(191,545),(209,530),(211,510),(214,485),(240,474),(262,481),(285,489),(305,487),(313,496),(313,504),(335,505),(331,530),(333,567),(300,567),(275,559),(262,567),(250,549),(225,553)],
  thigh=[(405,660),(440,660),(468,692),(490,689),(506,712),(501,733),(470,743),(440,746),(415,753),(395,766),(377,751),(369,728),(385,722),(368,708),(355,690),(372,668)], boot=[(395,765),(440,748),(500,735),(506,758),(535,769),(547,800),(547,840),(415,842),(406,825),(408,800),(404,780)], hip=(332,645), knee=(442,725), sh=(265,524), pants=(400,695),
  body=[(238,500),(378,498),(376,565),(372,590),(395,612),(434,645),(422,667),(400,684),(375,687),(360,667),(352,650),(345,692),(318,697),(295,690),(285,670),(262,690),(230,682),(176,645),(172,610),(205,592),(238,585)], hole=(500,580), eyes=[(267,372,337,434),(389,349,434,418)], brow=[(261,345,342,379),(383,322,430,370)], mouth=(325,438,392,488), notch=(205,342,474), chin=(215,474, 184)),
 'girl_set_flame': dict(fore=[(296,505),(320,501),(398,504),(412,496),(440,493),(462,502),(475,518),(472,538),(455,553),(430,561),(410,557),(398,551),(320,559),(298,563)], slv=[(209,548),(211,535),(221,520),(212,508),(213,493),(235,496),(239,484),(262,481),(300,483),(323,489),(327,500),(308,508),(300,525),(302,555),(307,567),(290,569),(282,551),(268,546),(250,553),(230,556)],
  thigh=[(395,655),(425,655),(450,695),(465,699),(471,725),(463,749),(430,746),(395,753),(372,753),(361,738),(369,728),(358,712),(348,692),(365,668)], boot=[(378,755),(430,745),(465,742),(479,758),(510,769),(532,800),(532,840),(402,842),(396,820),(398,790),(387,765)], hip=(322,645), knee=(420,725), sh=(258,522), pants=(385,692),
  body=[(238,500),(372,498),(374,565),(368,600),(395,615),(426,650),(400,659),(385,673),(365,678),(350,667),(330,686),(312,693),(292,690),(270,681),(240,686),(212,668),(170,635),(120,612),(130,578),(180,565),(238,580)], hole=(500,586), eyes=[(259,371,343,442),(397,349,446,422)], brow=[(271,348,348,382),(395,328,437,372)], mouth=(334,441,405,488), notch=(205,328,480), chin=(210,480, 200)),
 'boy_set_scarecrow': dict(ext=(338,378,384), fore=[(338,497),(376,497),(419,496),(430,489),(445,486),(468,492),(486,512),(486,534),(468,548),(442,553),(419,546),(376,556),(338,556)], slv=[(242,516),(254,502),(275,496),(295,493),(301,482),(322,480),(336,492),(360,481),(377,492),(372,505),(374,519),(368,537),(372,558),(363,567),(350,566),(346,588),(328,583),(313,589),(302,566),(286,565),(260,548),(242,537)],
  thigh=[(395,650),(425,662),(438,665),(462,703),(468,722),(450,735),(407,760),(388,760),(370,745),(345,722),(345,690),(360,665)], boot=[(395,752),(436,742),(462,722),(478,720),(488,734),(486,748),(498,757),(494,774),(520,780),(541,805),(541,848),(411,848),(408,820),(392,803),(404,784),(386,776)], hip=(338,650), knee=(430,735), sh=(270,526), pants=(385,730),
  body=[(256,498),(392,494),(396,560),(390,600),(392,620),(428,640),(430,656),(415,668),(389,674),(357,690),(336,697),(318,674),(300,686),(286,668),(272,676),(252,668),(238,676),(222,664),(166,668),(154,655),(122,646),(118,628),(106,598),(104,580),(118,566),(184,570),(250,560)], hole=(498,592), nx=327, eyes=[(287,374,351,440),(406,369,448,428)], brow=[(287,349,360,391),(402,337,448,384)], mouth=(339,446,405,488), notch=(296,376,482), chin=(200,486)),
 'girl_set_scarecrow': dict(nx=318, rb=1, eyes=[(263,369,339,429),(394,351,441,413)], brow=[(264,337,345,376),(387,317,435,366)], mouth=(327,434,396,479), notch=(250,386,473), chin=(215,474,184)),  # 身子、胳膊、腿用男孩那身的（两个人穿得一样，女孩那张胳膊前面挡着叉子柄）
}
# 背面：cx 中线、xl 身子和胳膊的分界、hx 拳头从哪开始、hair 头发底边、pig 辫子（圆）
B = {
 'boy': dict(cx=1338, xl=1262, hx=1091, hair=[(1235,478),(1262,488),(1300,494),(1350,497),(1395,490),(1430,470)]), 'boy_set_nut': dict(cx=1348, xl=1262, hx=1099, hair=[(1245,470),(1290,486),(1340,494),(1390,488),(1430,470)]),
 'boy_set_frost': dict(cx=1378, xl=1290, hx=1169, hair=[(1270,470),(1310,480),(1360,484),(1410,480),(1450,466)]), 'boy_set_flame': dict(cx=1361, xl=1262, hx=1139, hair=[(1245,478),(1290,492),(1340,502),(1390,500),(1440,480)]),
 'girl': dict(cx=1336, xl=1262, hx=1089, hair=[(1235,478),(1265,490),(1310,498),(1360,494),(1390,484)], pig=[(1395,490,38),(1430,516,34),(1490,527,42),(1530,535,22)]), 'girl_set_nut': dict(cx=1355, xl=1290, hx=1120, hair=[(1262,472),(1300,488),(1350,495),(1400,490),(1450,470)], pig=[(1222,482,42),(1545,490,46)]),
 'girl_set_frost': dict(cx=1384, xl=1290, hx=1163, hair=[(1270,466),(1310,478),(1360,484),(1420,480),(1460,466)], pig=[(1370,530,42),(1355,494,22),(1555,488,48)]), 'girl_set_flame': dict(cx=1358, xl=1290, hx=1130, hair=[(1262,474),(1300,490),(1350,498),(1410,492),(1450,472)], pig=[(1265,500,44),(1535,490,46)]),
 'boy_set_scarecrow': dict(cx=1354, xl=1286, hx=1124, hair=[(1247,456),(1276,477),(1326,491),(1365,498),(1419,488),(1461,463)]), 'girl_set_scarecrow': dict(cx=1358, xl=1286, hx=1124, hair=[(1237,448),(1330,481),(1380,482),(1437,474),(1473,460)], pig=[(1285,480,46),(1302,503,30),(1525,488,52)]),
}
def clean(im):  # 白底去掉，边上半透明的一圈还原成深棕
    a = np.asarray(im.convert('RGB')).astype(np.float32); lo = a.min(2); h, w = lo.shape; seed = Image.fromarray(((lo > 232) * 255).astype('uint8')); seed = seed.copy()
    pad = Image.new('L', (w + 2, h + 2), 255); pad.paste(seed, (1, 1)); ImageDraw.floodfill(pad, (0, 0), 128); bg = np.asarray(pad)[1:-1, 1:-1] == 128
    near = np.asarray(Image.fromarray((bg * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7))) > 0; al = np.where(bg, 0, 1.0); edge = near & ~bg; al = np.where(edge, np.clip((250 - lo) / 170, 0, 1), al); ink = np.array(INK, np.float32)
    out = np.where((edge & (al < .97))[..., None], ink, a); return Image.fromarray(np.dstack([out, al * 255]).astype('uint8'), 'RGBA')
def mask(poly, box, k=4):
    x0, y0, x1, y1 = box; m = Image.new('L', ((x1 - x0) * k, (y1 - y0) * k), 0); ImageDraw.Draw(m).polygon([((x - x0) * k, (y - y0) * k) for x, y in poly], fill=255); return m.resize((x1 - x0, y1 - y0), Image.LANCZOS)
def boxof(poly, p=3): xs = [q[0] for q in poly]; ys = [q[1] for q in poly]; return (int(min(xs)) - p, int(min(ys)) - p, int(max(xs)) + p, int(max(ys)) + p)
def cut(im, poly, box=None):
    box = box or boxof(poly); c = im.crop(box); a = np.asarray(c.getchannel('A')).astype(np.float32) * np.asarray(mask(poly, box)).astype(np.float32) / 255; c.putalpha(Image.fromarray(a.astype('uint8'))); return c, box
def lines(c, box, pts, w=9, fill=INK):
    k = 3; b = c.resize((c.width * k, c.height * k), Image.LANCZOS); ImageDraw.Draw(b).line([((x - box[0]) * k, (y - box[1]) * k) for x, y in pts], fill=fill, width=w * k, joint='curve'); return b.resize(c.size, Image.LANCZOS)
def heal(im, m):  # 从四周慢慢补成皮肤；只认皮肤色的邻居，不把眉毛、头发的黑晕进来
    A0 = np.asarray(im).astype(np.float32); near = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0; skin0 = (A0[..., 0] > 225) & (A0[..., 1] > 140) & (A0[..., 2] > 95) & (A0[..., 2] < 225); m = m | (near & ~skin0)
    x0, y0, x1, y1 = Image.fromarray((m * 255).astype('uint8')).getbbox(); x0 -= 8; y0 -= 8; x1 += 8; y1 += 8; a = A0.copy(); s = a[y0:y1, x0:x1, :3]; q = m[y0:y1, x0:x1]; ok = skin0[y0:y1, x0:x1] & ~q; w = (ok | q).astype(np.float32)[..., None]
    s[q] = np.median(s[ok], 0) if ok.any() else s.mean((0, 1)); W = np.maximum(w[:-2, 1:-1] + w[2:, 1:-1] + w[1:-1, :-2] + w[1:-1, 2:], 1e-3); qi = q[1:-1, 1:-1]
    for _ in range(320): v = s * w; t = (v[:-2, 1:-1] + v[2:, 1:-1] + v[1:-1, :-2] + v[1:-1, 2:]) / W; s[1:-1, 1:-1][qi] = t[qi]
    a[y0:y1, x0:x1, :3] = s; return Image.fromarray(a.astype('uint8'), 'RGBA')
def polymask(size, polys):
    m = Image.new('L', size, 0); d = ImageDraw.Draw(m); [d.polygon(p, fill=255) for p in polys]; return np.asarray(m) > 0
def mouthfrom(name, box):  # 从站着的图里借一张笑嘴
    c = Image.open(HERO % name).convert('RGB').crop(box); a = np.asarray(c).astype(np.float32); sk = np.median(np.concatenate([a[0], a[-1]]), 0); d = np.abs(a - sk).sum(2); al = np.clip((d - 46) * 4, 0, 255); yy, xx = np.mgrid[0:c.height, 0:c.width]; al[(yy > c.height - 9) | (yy < 1)] = 0; return Image.fromarray(np.dstack([a, al]).astype('uint8'), 'RGBA')
SMILE = mouthfrom('boy_knight_idle', (506, 427, 600, 472)); GRIN = mouthfrom('boy_knight_win', (494, 420, 590, 474)); SOFT = mouthfrom('girl_knight_idle', (500, 432, 574, 460))
def heads(im, c):
    (l0, t0, l1, b0), (r0, u0, r1, u1) = c['brow']; bl = [(l0 - 2, t0 + 3), (l0 + 14, t0 - 3), (l1 + 3, b0 - 15), (l1 + 1, b0 + 1), (l1 - 14, b0 + 1), (l0 + 2, t0 + 21)]; br = [(r0 - 3, u1 - 14), (r1 - 14, u0 - 2), (r1 + 2, u0 + 4), (r1 + 1, u0 + 18), (r0 + 9, u1 + 2), (r0, u1 + 1)]
    hi = c['chin'][1]; n0, n1, ny = c['notch']; face = im.copy(); p = face.load()  # 袖子压住的下巴补平
    for x in range(n0, n1):
        u = (x - n0) / (n1 - n0); end = int(ny + 4 + 10 * u) if n0 > 280 else int(ny - 4 + 16 * u)
        for y in range(ny, end + 9): p[x, y] = (p[x, ny - 2][:3] if y < end and p[x, ny - 2][3] else INK) + (255,)
    head = [(20, 20), (640, 20), (640, 400), (500, 420), (484, 452), (466, 478), (440, 494), (400, 500), (n1, 500), (n0, ny + (12 if n0 > 280 else 4)), (n0 - 60, hi + (6 if n0 > 280 else 2)), (20, hi + (6 if n0 > 280 else 2))]
    if len(c['chin']) > 2: head[-2:] = [(c['chin'][2] + 6, hi - 2), (c['chin'][2], 548), (20, 548)]  # 女孩：辫子垂到肩膀边上，一起留下
    if c.get('rb'): head[4:7] = [(545, 400), (545, 460), (522, 472), (497, 468), (478, 480), (452, 488)]
    parts = {k: cut(im, q) for k, q in (('bl', bl), ('br', br))}
    mx0, my0, mx1, my1 = c['mouth']; bare = heal(face, polymask(im.size, [bl, br, [(mx0, my0), (mx1, my0), (mx1, my1), (mx0, my1)]])); em = [[(x0 - 3, y0 - 4), (x1 + 3, y0 - 4), (x1 + 3, y1 + 3), (x0 - 3, y1 + 3)] for x0, y0, x1, y1 in c['eyes']]
    def ell(x0, y0, x1, y1, p=4): return [(((x0 + x1) / 2 + (x1 - x0 + 2 * p) / 2 * np.cos(t)), ((y0 + y1) / 2 + (y1 - y0 + 2 * p) / 2 * np.sin(t))) for t in np.linspace(0, 6.28, 40)]
    lid = heal(bare, polymask(im.size, [ell(*e) for e in c['eyes']])); out = {}
    def make(base, brow, mouth, eyes='open', scale=1, dy=0, sad=0):
        o = base.copy()
        if eyes != 'open':
            d = o.resize((o.width * 2, o.height * 2), Image.LANCZOS); g = ImageDraw.Draw(d)
            for (x0, y0, x1, y1) in c['eyes']:
                w = x1 - x0; my = y0 + (y1 - y0) * .58; up = eyes == 'happy'; h = w * .42
                g.arc([(x0 + 5) * 2, (my - (h * .3 if up else h)) * 2, (x1 - 5) * 2, (my + (h * 1.3 if up else h * .6)) * 2], 195 if up else 20, 345 if up else 160, fill=INK, width=15)
            o = d.resize(o.size, Image.LANCZOS)
        for k, deg, lift in (('bl', brow[0], brow[2]), ('br', brow[1], brow[2])):
            q, b = parts[k]; big = Image.new('RGBA', (q.width + 60, q.height + 60)); big.paste(q, (30, 30)); big = big.rotate(-deg, Image.BICUBIC); o.alpha_composite(big, (b[0] - 30 + (brow[3] if k == 'bl' else -brow[3] // 2), b[1] - 30 - lift))
        if mouth is None: q, b = cut(im, [(mx0, my0), (mx1, my0), (mx1, my1), (mx0, my1)]); q.putalpha(q.getchannel('A').filter(ImageFilter.GaussianBlur(1))); o.alpha_composite(q, b[:2])
        else: q = mouth.resize((int(mouth.width * scale * (mx1 - mx0) / 74), int(mouth.height * scale * (mx1 - mx0) / 74)), Image.LANCZOS); o.alpha_composite(q, (int((mx0 + mx1) / 2 - q.width / 2 + 2), int(my0 + dy + 2)))
        return cut(o, head, (20, 20, 640, 552))
    calm = (-26, 46, 7, -3); out['h'] = make(bare, calm, SMILE, scale=.86); out['h_wink'] = make(lid, calm, SMILE, 'shut', .86); out['h_say'] = make(bare, calm, SOFT, scale=.86, dy=8); out['h_joy'] = make(lid, (-32, 54, 13, -3), GRIN, 'happy', .95); out['h_ouch'] = make(lid, (-46, 74, 2, -2), None, 'shut')
    o = face; out['h_war'] = cut(o, head, (20, 20, 640, 552)); return out
def limb(c, box, a, b, r, col, y1, dark):  # 大腿上半截（被裙甲、口袋挡着）补成一根圆柱
    k = 3; o = Image.new('RGBA', (c.width * k, c.height * k)); d = ImageDraw.Draw(o); P = lambda q: ((q[0] - box[0]) * k, (q[1] - box[1]) * k); (ax, ay), (bx, by) = P(a), P(b); n = np.array([-(by - ay), bx - ax]); n = n / np.hypot(*n)
    for rr, f in ((r * k, INK), ((r - 7) * k, col)): e = n * rr; d.polygon([(ax + e[0], ay + e[1]), (bx + e[0], by + e[1]), (bx - e[0], by - e[1]), (ax - e[0], ay - e[1])], fill=f + (255,)); d.ellipse([ax - rr, ay - rr, ax + rr, ay + rr], fill=(col if f == INK else f) + (255,))
    o = o.resize(c.size, Image.LANCZOS); o.alpha_composite(c); return o
def dark(c, q=.8): a = np.asarray(c).astype(np.float32).copy(); a[..., :3] *= q; return Image.fromarray(a.astype('uint8'), 'RGBA')
def body(im, c):
    y0, y1 = c['hole']; b = im.copy(); p = b.load(); xs = [q[0] for q in c['body'] if q[1] < y1 + 10]; a0, a1 = c['body'][0][0], c['body'][1][0]
    for x in range(a0 - 12, a1 + 6):  # 胳膊挡住的胸口，用底下那一行的颜色往上接
        t = p[min(max(x, a0 + 8), a1 - 12), y1 + 4]; s = p[min(max(x, a0 + 8), a1 - 12), y1 + 16]; t = s if sum(t[:3]) < 190 or t[3] < 250 else t
        for y in range(y0 - 4, y1 + 5): p[x, y] = tuple(int(v * (1 - .1 * (y1 - y) / (y1 - y0))) for v in t[:3]) + (255,)
    q, box = cut(b, c['body']); q = lines(q, box, [(a0 + 3, y0), (a0 - 2, y1 + 4)]); q = lines(q, box, [(a1 - 3, y0), (a1 - 3, y1 + 6)]); return q, box
def solo(c):  # 只留最大的一块，零碎的渣去掉
    from scipy import ndimage as nd
    a = np.asarray(c).copy(); L, n = nd.label(a[..., 3] > 60)
    if n > 1: sz = nd.sum(np.ones_like(L), L, range(1, n + 1)); keep = nd.binary_dilation(L == 1 + int(np.argmax(sz)), iterations=2); a[..., 3] = np.where(keep, a[..., 3], 0)
    return Image.fromarray(a, 'RGBA')
def tube(d, box, pts, w, col):  # 被手挡住的一截，照原来的颜色接上
    for ww, f in ((w, INK), (w - 12, col)): d.line([(x - box[0], y - box[1]) for x, y in pts], fill=f + (255,), width=ww, joint='curve')
def weapon(name, x0, poly=None, at=None, fill=None, rot=0):  # 从拳头右边那截握把开始；poly 只要圈里的；at 手握在哪；fill 接上被手挡住的
    im = clean(Image.open(SRC % name)); box = (x0, 300, 836, 720) if poly else (x0, 360, 836, 660); c = im.crop(box)
    if poly:
        m = np.max([np.asarray(mask(q, box)) for q in poly], 0).astype(np.float32); c.putalpha(Image.fromarray((np.asarray(c.getchannel('A')) * m / 255).astype('uint8')))
        if fill: u = Image.new('RGBA', c.size); fill(ImageDraw.Draw(u), box); u.alpha_composite(c); c = u
    else: c = solo(c)
    if name[4:] in ('can', 'comet_can', 'slingshot', 'bow'):  # 把手、皮筋里围着的白底
        from scipy import ndimage as nd
        a = np.asarray(c).copy(); w = a[..., :3].min(2) > 236; L, n = nd.label(w); z = nd.sum(w, L, range(1, n + 1)); hole = np.isin(L, [i + 1 for i in range(n) if z[i] > 260]); a[..., 3][nd.binary_dilation(hole, iterations=2)] = 0; c = Image.fromarray(a, 'RGBA')
    ax, ay = at or (x0, 512); px, py = ax - box[0], ay - box[1]
    if rot: q = Image.new('RGBA', (900, 900)); q.paste(c, (450 - int(px), 450 - int(py))); c = q.rotate(rot, Image.BICUBIC); px = py = 450
    return c, px, py
def fcan(d, b): tube(d, b, [(528, 448), (536, 470), (540, 500)], 26, (96, 140, 44)); d.polygon([(x - b[0], y - b[1]) for x, y in [(500, 500), (532, 484), (532, 600), (506, 588)]], fill=(76, 118, 34, 255))
def fcom(d, b): tube(d, b, [(546, 412), (534, 432), (530, 484)], 26, (104, 84, 78)); d.polygon([(x - b[0], y - b[1]) for x, y in [(504, 540), (560, 540), (570, 606), (520, 600), (506, 570)]], fill=(176, 194, 232, 255), outline=INK + (255,), width=7)
def fbow(d, b): tube(d, b, [(662, 474), (665, 515), (654, 560)], 40, (150, 88, 40))
def farr(d, b): tube(d, b, [(690, 460), (590, 524)], 16, (176, 106, 48))
ARM = {'shovel': ('boy', 562), 'sword': ('boy_sword', 550), 'knight': ('boy_knight', 550), 'nut': ('boy_set_nut', 562), 'frost': ('boy_set_frost', 494), 'flame': ('boy_set_flame', 526), 'scare': ('boy_set_scarecrow', 551),
 'slingshot': ('boy_slingshot', 550), 'staff': ('boy_staff', 563), 'sun_staff': ('boy_sun_staff', 562), 'hammer': ('boy_hammer', 553), 'frost_hoe': ('boy_frost_hoe', 563), 'thunder_rake': ('boy_thunder_rake', 533), 'vine_whip': ('boy_vine_whip', 540),
 'can': ('boy_can', 470, [[(500, 620), (500, 588), (522, 572), (530, 506), (530, 482), (558, 468), (562, 452), (548, 440), (528, 446), (545, 412), (580, 392), (650, 395), (662, 480), (700, 440), (765, 520), (690, 532), (652, 566), (652, 632), (560, 638)]], (496, 545), fcan),
 'comet_can': ('boy_comet_can', 470, [[(504, 492), (536, 484), (550, 455), (545, 424), (530, 414), (560, 390), (622, 396), (650, 480), (690, 452), (760, 520), (655, 562), (648, 604), (560, 612), (550, 596), (533, 560), (504, 546)]], (500, 556), fcom),
 'bow': ('boy_bow', 540, [[(594, 330), (598, 312), (620, 304), (648, 318), (644, 345), (668, 385), (685, 440), (680, 482), (644, 482), (640, 440), (626, 388), (610, 358), (596, 352)], [(636, 546), (672, 546), (656, 604), (622, 644), (608, 655), (624, 680), (606, 698), (578, 692), (564, 672), (573, 652), (598, 638), (622, 600), (632, 570)]], (651, 515), fbow),
 'arrow': ('boy_bow', 540, [[(664, 478), (690, 462), (676, 440), (690, 408), (722, 390), (742, 398), (742, 426), (778, 436), (757, 472), (715, 480), (700, 470), (674, 490)]], (590, 524), farr, -32.6)}
def build(look, wear):
    n = look + wear; im = clean(Image.open(SRC % n)); c = C[n]; P = {}; J = {}
    def add(k, cb, pivot): P[k] = (cb[0], pivot[0] - cb[1][0], pivot[1] - cb[1][1])
    neck = (c.get('nx') or (335 if 'frost' not in n and n != 'girl_set_nut' and 'flame' not in n else 318), 492)
    for k, v in heads(im, c).items(): add(k, v, neck)
    def backhead(b):
        hd = im.copy(); hy = b['hair']; cx = b['cx']; poly = [(1040, 20), (1671, 20), (1671, 470), (hy[-1][0], hy[-1][1]), *hy[::-1], (hy[0][0], hy[0][1]), (1040, 466)]; box = (1040, 20, 1671, 580); m = np.asarray(mask(poly, box)).astype(np.float32); d = Image.new('L', (box[2] - box[0], box[3] - box[1])); g = ImageDraw.Draw(d); [g.ellipse([x - r - box[0], y - r - box[1], x + r - box[0], y + r - box[1]], fill=255) for x, y, r in b.get('pig', [])]; m = np.maximum(m, np.asarray(d)); h = hd.crop(box); h.putalpha(Image.fromarray((np.asarray(h.getchannel('A')) * m / 255).astype('uint8'))); add('b_head', (h, box), (cx, 492))
    if 'body' not in c: backhead(B[n]); P0, J = build('boy', wear); return {**P0, **P}, J
    if 'ext' in c:  # 袖子挡住的那截小臂，用旁边那一列往左接
        x0, x1, xs = c['ext']; a = np.asarray(im).copy(); a[494:560, x0:x1] = a[494:560, xs:xs + 1]; imf = Image.fromarray(a, 'RGBA')
    else: imf = im
    add('body', body(im, c), (320, 650)); hip, knee, sh = c['hip'], c['knee'], c['sh']; el = (c['fore'][0][0] + 14, 528)
    px = im.load()[c['pants']][:3]; q = [hip, *c['thigh']]; bx = boxof(q, 50); t, bx = cut(im, c['thigh'], bx); mid = (hip[0] + (knee[0] - hip[0]) * .62, hip[1] + (knee[1] - hip[1]) * .62); t = limb(t, bx, hip, mid, 45, px, 0, 0)
    for k, cb, pv in (('thigh', (t, bx), hip), ('boot', cut(im, c['boot']), knee), ('slv', cut(im, c['slv']), sh), ('fore', cut(imf, c['fore']), el)): add(k, cb, pv); add(k + '2', (dark(cb[0]), cb[1]), pv)
    hand = (sum(p[0] for p in c['fore'][5:9]) / 4 - 12, 522); D = lambda a, b: round(float(np.hypot(b[0] - a[0], b[1] - a[1])), 1); A = lambda a, b: round(float(np.degrees(np.arctan2(-(b[0] - a[0]), b[1] - a[1]))), 1)
    J = dict(th=D(hip, knee), tr=A(hip, knee), bt=836 - knee[1], ua=D(sh, el), ur=A(sh, el), fa=D(el, hand), fr=A(el, hand), sh=[sh[0] - 320, sh[1] - 650], nk=[neck[0] - 320, neck[1] - 650])
    # 背面
    b = B[n]; cx, xl = b['cx'], b['xl']; backhead(b)
    low = 690; add('b_body', cut(im, [(xl, 478), (1470, 478), (1545, 560), (1545, 640), (cx + 95, 650), (cx + 60, 680), (cx, low + 6), (cx - 62, 680), (cx - 105, 650), (cx - 110, 610), (xl, 575)]), (cx, 650))
    add('b_arm', cut(im, [(b['hx'], 474), (xl + 42, 478), (xl + 48, 530), (xl + 20, 566), (b['hx'], 566)]), (xl + 12, 524)); L = cut(im, [(cx - 100, 640), (cx - 4, 660), (cx - 8, 706), (cx - 60, 740), (cx - 95, 838), (1090, 842), (1080, 780), (1130, 690)]); add('b_leg', L, (cx - 45, 668)); J['al'] = xl + 12 - b['hx'] - 34; J['bs'] = xl + 12 - cx
    return P, J
def pack(P, path, W=900):
    at = {}; x = y = rh = 0; im = {}
    for n, (c, px, py) in P.items():
        c = c if n in ('flame', 'bow', 'can', 'comet_can') else solo(c)
        bb = c.getbbox(); c = c.crop(bb); w, h = max(1, round(c.width * K)), max(1, round(c.height * K)); r = c.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'); im[n] = r; at[n] = [0, 0, w, h, round((px - bb[0]) * K, 1), round((py - bb[1]) * K, 1)]
    for n in sorted(im, key=lambda k: -im[k].height):
        w, h = im[n].size
        if x + w > W: x, y, rh = 0, y + rh + 3, 0
        at[n][0], at[n][1] = x, y; x += w + 3; rh = max(rh, h)
    A = Image.new('RGBA', (W, y + rh)); [A.alpha_composite(im[n], tuple(at[n][:2])) for n in im]; A.save(path, quality=88, method=6); return at, A
def one(q): P, J = build(*q); at, A = pack(P, f'{R}/public/sprites/hero/{q[0]}{q[1]}.webp'); return at, J, A
if __name__ == '__main__':
    os.makedirs(R + '/public/sprites/hero', exist_ok=True); JS = R + '/public/js/play/man-parts.js'; want = [q for q in sys.argv[1:] if q != '看']; allp = {}; see = []
    if want: allp = json.loads(open(JS).read().split('PARTS = ')[1].rstrip(';\n'))
    jobs = [(l, w) for l in ('boy', 'girl') for w in WEAR if not want or l + w in want]
    with Pool(5) as pool:
        for (look, w), (at, J, A) in zip(jobs, pool.map(one, jobs, 1)): allp[look + w] = dict(p=at, j=J); see.append(A)
    P = {k: weapon(*v) for k, v in ARM.items()}
    at, A = pack(P, R + '/public/sprites/hero/arms.webp', 620); allp['arms'] = dict(p=at); see.append(A)
    open(JS, 'w').write('// 自动生成（scripts/hero-parts.py）：主角零件在图里的位置 [x, y, 宽, 高, 转动点 x, y] 和关节长短，别手改\nexport const PARTS = ' + json.dumps(allp, separators=(',', ':')) + ';\n')
    if '看' in sys.argv:
        k = 1.0; H = max(a.height for a in see); o = Image.new('RGB', (900 * 2, sum(max(see[i].height, see[i + 1].height if i + 1 < len(see) else 0) + 6 for i in range(0, len(see), 2))), '#9ec9e8'); y = 0
        for i in range(0, len(see), 2): [o.paste(a, (j * 900, y), a) for j, a in enumerate(see[i:i + 2])]; y += max(a.height for a in see[i:i + 2]) + 6
        o.save(R + '/scripts/mini-test/out/hero-parts.jpg', quality=90)
    print({f: os.path.getsize(f'{R}/public/sprites/hero/{f}') // 1024 for f in os.listdir(R + '/public/sprites/hero')}, os.path.getsize(R + '/public/js/play/man-parts.js'))
