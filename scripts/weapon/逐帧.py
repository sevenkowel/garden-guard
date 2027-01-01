# 逐帧拼图：python3 逐帧.py 名字_新 动作 起-止-隔 左,上,右,下（按 844×390） 一行几张 一张多宽 输出
import sys;from PIL import Image,ImageDraw,ImageFont
nm,k,r,box,C,W,out=sys.argv[1:8];a,b,s=map(int,r.split('-'));C=int(C);W=int(W);D=f'tmp/样/{nm}/';L=[l.split(',') for l in open(D+'log.txt')];I=[i for i,l in enumerate(L) if l[0]==k and a<=int(l[1])<=b and (int(l[1])-a)%s==0]
im=Image.open(f'{D}{I[0]:04d}.jpg');z=im.width/844;x0,y0,x1,y1=[int(float(v)*z) for v in box.split(',')];H=round(W*(y1-y0)/(x1-x0));o=Image.new('RGB',(C*W,-(-len(I)//C)*H));d=ImageDraw.Draw(o);F=ImageFont.truetype('/System/Library/Fonts/PingFang.ttc' if __import__('os').path.exists('/System/Library/Fonts/PingFang.ttc') else '/System/Library/Fonts/STHeiti Medium.ttc',max(12,W//24))
for n,i in enumerate(I):
    p=Image.open(f'{D}{i:04d}.jpg').crop((x0,y0,x1,y1)).resize((W,H),Image.LANCZOS);o.paste(p,(n%C*W,n//C*H));d.text((n%C*W+5,n//C*H+3),f'第{int(L[i][1])}格 {L[i][2]} {L[i][3]}毫秒',fill='white',font=F,stroke_width=2,stroke_fill='black')
o.save(out,quality=90);print(o.size)
