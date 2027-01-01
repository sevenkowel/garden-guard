# 看清楚几张：python3 scripts/art-audit/zoom.py 图1 图2 …（plants/pea 这样写）→ out/audit/zoom.png，每张在浅底、深底各放一份
import sys,os
from PIL import Image,ImageDraw
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));L=[]
for a in sys.argv[1:]:
    for e in ('.webp','.png',''):
        if os.path.isfile(R+'/public/sprites/'+a+e): L.append((a,Image.open(R+'/public/sprites/'+a+e).convert('RGBA'))); break
    else: print('没有',a)
c=min(4,len(L)); S=480; r=-(-len(L)//c); o=Image.new('RGB',(c*S,r*(S+16)),'#fff'); d=ImageDraw.Draw(o)
for i,(n,a) in enumerate(L):
    bb=a.getbbox(); a=a.crop(bb) if bb else a; s=min((S-10)/a.width,(S-10)/a.height); b=a.resize((round(a.width*s),round(a.height*s)),Image.LANCZOS); X,Y=(i%c)*S,(i//c)*(S+16)
    bg=Image.new('RGB',(S,S),'#4b8371'); ImageDraw.Draw(bg).rectangle([0,0,S//2,S],fill='#e8e4d4'); bg.paste(b,((S-b.width)//2,(S-b.height)//2),b); o.paste(bg,(X,Y)); d.text((X+4,Y+S+2),n,fill='#000')
o.save(R+'/scripts/mini-test/out/audit/zoom.png'); print(o.size)
