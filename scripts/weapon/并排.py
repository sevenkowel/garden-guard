# 一种六把并排给人看：上面大图，下面一排是背包图标和手机上真实大小的手持。python3 并排.py 种类… → tmp/并排_<种类>.jpg
import sys,json;from PIL import Image,ImageDraw,ImageFont;import look2
from 武器切 import SUF
O='../../public/_mock/武器重做/成品/';V={(r['k'],r['r']):r['n'] for r in json.load(open('武器表.json'))['rows']};J=json.load(open(O+'握点.json'));WD=json.load(open('tmp/b/武器.json'))
F=ImageFont.truetype('/System/Library/Fonts/PingFang.ttc' if __import__('os').path.exists('/System/Library/Fonts/PingFang.ttc') else '/System/Library/Fonts/STHeiti Medium.ttc',26)
SRC={'rev':'tmp/rv/{}.png','xbo':'tmp/xb/{}.png'}
for k in sys.argv[1:]:
    I=Image.new('RGB',(1960,1130),(98,106,118));d=ImageDraw.Draw(I)
    for i,p in enumerate('bfswiz'):
        n=f'{p}_{SUF[k]}'
        t=Image.open(SRC[k].format(p) if k in SRC else f'tmp/wp/大_{n}.png').convert('RGBA');t.thumbnail((560,330),Image.LANCZOS);x,y=i%3*650,i//3*400;I.paste(t,(x+300-t.width//2,y+185-t.height//2),t);s=V[(k,p)].replace('快枪','左轮').replace('长枪','步枪');d.text((x+300-d.textlength(s,font=F)/2,y+358),s,font=F,fill=(255,243,207))
        c=Image.open(f'{O}图标/{n}.webp').convert('RGBA').resize((74,74),Image.LANCZOS);I.paste(c,(i*322+14,900),c)
        W=J[n];b=Image.open(f'tmp/b/W_{k}.png');Image.open(f'tmp/wp/{n}.png').save(f'tmp/b/W_看{k}.png');q=json.load(open(f'tmp/b/{k}.json'))['s0'];o=look2.compose(k,'s0',q,W,'看'+k);g=118/400*2;o=o.resize((round(o.width*g),round(o.height*g)),Image.LANCZOS);X,Y=(q['fx']+330)*g,(q['h']+330)*g;I.paste(o,(round(i*322+165-X),round(1110-Y)),o)
    I.save(f'tmp/并排_{k}.jpg',quality=92)
