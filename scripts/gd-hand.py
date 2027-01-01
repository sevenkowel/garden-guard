#!/usr/bin/env python3
# 主角（己）拿武器：python3 -W ignore scripts/gd-hand.py [出图.jpg]（约 5 秒）
#   HAND 是男孩每一格握武器的拳头：[离脚底中间横几、竖几（往上为负）、武器朝哪（度，0 朝右、-90 朝上）]，没写的格手是张开的，不拿东西
#   别的人（女孩、四套衣服）照男孩那一小块自动找，写进 public/sprites/gd/hand.json：{图名: [[x,y,角度] 或 null…]}
#   画法：先画人、再画武器（握把对准拳头）、最后把拳头那一圈（半径 RAD）盖回来，武器就像握在手里
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
R=Path(__file__).resolve().parent.parent;D=R/'public/sprites/gd';M=json.loads((D/'map.json').read_text());RAD=13
HAND={'idle':[(-23,-71,-20),(-3,-97,-62),None,None,None,None],
 'walk':[(-47,-80,15),(-43,-68,25),(0,-71,-5),(32,-93,-55),(45,-88,-50),(32,-90,-55)],
 'run':[(-28,-80,20),(-8,-83,0),(37,-127,-60),(33,-113,-55),(30,-103,-55),(-23,-107,15)],
 'runh':[(18,-86,-22),(20,-81,-18),(27,-105,-26),(33,-88,-22),(35,-88,-18),(40,-108,-26)],
 'jump':[(-47,-51,160),(9,-123,125),(-37,-92,20),None,None,None],
 'cut':[(-15,-70,-50),(-68,-151,-125),(-11,-45,30),(-55,-75,150),(58,-163,-55),(57,-107,0)],
 'smash':[(-41,-190,-140),(20,-25,-18),(-75,-211,-150),(71,-115,0),(97,-93,0),(32,-137,-28)],
 'shoot':[(77,-113,0),(73,-121,-60),(-61,-178,-80),(80,-109,-10),(50,-71,10),None],
 'joy':[None,(-43,-153,-110),(-17,-68,-40),(-13,-67,-15),None,None]}
MINE={('boy_frost_shoot',4):(37,-73),('girl_flame_shoot',4):(29,-75),('girl_scare_run',0):(-21,-74),('girl_scare_shoot',4):(31,-70)} # 自动找偏了的，手写：（图名, 第几格）→ 拳头位置
def cell(n,i):
    m=M[n];return Image.open(D/f'{n}.webp').convert('RGBA').crop((i*m['w'],0,(i+1)*m['w'],m['h'])),m['ax'],m['ay']
def patch(im,x,y,r):
    b=Image.new('RGBA',(2*r+1,2*r+1),(143,194,94,255));q=im.crop((round(x)-r,round(y)-r,round(x)+r+1,round(y)+r+1));b.alpha_composite(q);v=np.asarray(b.convert('L').filter(ImageFilter.GaussianBlur(0.6))).astype(float);return np.asarray(Image.fromarray((np.clip(95-v,0,60)*4).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6))).astype(float) # 只看深色描边：戴手套、换衣服也认得出
def find(who):
    out={}
    for act,H in HAND.items():
        n=f'{who}_{act}'
        if n not in M: continue
        L=[]
        for i,h in enumerate(H):
            if not h: L.append(None);continue
            x,y,a=h
            if who!='boy':
                A,ax,ay=cell(f'boy_{act}',i);B,bx,by=cell(n,i);T=patch(A,ax+x,ay+y,19);T-=T.mean();best=(-9,0,0)
                for dy in range(-16,17,2):
                    for dx in range(-16,17,2):
                        q=patch(B,bx+x+dx,by+y+dy,19);q-=q.mean();v=(q*T).sum()/np.sqrt((q*q).sum()*(T*T).sum()+1)-.004*(abs(dx)+abs(dy))
                        if v>best[0]: best=(v,dx,dy)
                x+=best[1];y+=best[2]
                if best[0]<.4: print(n,i,f'不太像 {best[0]:.2f}')
            x,y=MINE.get((n,i),(x,y));L.append([x,y,a])
        out[n]=L
    return out
def arm(gun):
    P=json.JSONDecoder().raw_decode((R/'public/js/play/man-parts.js').read_text().split('export const PARTS = ')[1])[0]['arms']['p'][gun];im=Image.open(R/'public/sprites/hero/arms.webp').convert('RGBA');x,y,w,h,px,py=P;return im.crop((x,y,x+w,y+h)),px,py
def hold(n,i,h,gun,W=400,k=1.0,z=.62):
    '''人 + 武器，脚底中间放在画布 (W/2, W-60)；z 武器相对大小'''
    c,ax,ay=cell(n,i);S=Image.new('RGBA',(W,W));ox,oy=W//2-ax,W-60-ay;S.alpha_composite(c,(ox,oy))
    if h:
        a,px,py=arm(gun);x,y,deg=h;fx,fy=W/2+x,W-60+y;big=Image.new('RGBA',(600,600));a=a.resize((round(a.width*z),round(a.height*z)),3);big.paste(a,(round(300-px*z-6),round(300-py*z)));big=big.rotate(-deg,3);S.alpha_composite(big.crop((round(300-fx),round(300-fy),round(300-fx)+W,round(300-fy)+W)))
        mask=Image.new('L',(W*4,W*4));ImageDraw.Draw(mask).ellipse([(fx-RAD)*4,(fy-RAD)*4,(fx+RAD)*4,(fy+RAD)*4],fill=255);mask=mask.resize((W,W),3);top=Image.new('RGBA',(W,W));top.alpha_composite(c,(ox,oy));top.putalpha(Image.fromarray((np.asarray(mask).astype(int)*np.asarray(top.getchannel('A'))//255).astype('uint8')));S.alpha_composite(top)
    return S
if __name__=='__main__':
    WHO=['boy','girl']+[f'{w}_{s}' for w in('boy','girl') for s in('nut','frost','flame','scare')];J={}
    for w in WHO: J.update(find(w))
    (D/'hand.json').write_text(json.dumps(J,separators=(',',':'),sort_keys=True));print(len(J),'张')
    if len(sys.argv)>1:
        G={'idle':'shovel','walk':'sword','run':'sword','cut':'sword','smash':'hammer','shoot':'staff','jump':'shovel','joy':'sword'};rows=[(w,a) for a in('walk','run','cut','smash','shoot','jump') for w in('boy','girl')];C=300;S=Image.new('RGB',(C*12,C*6),'#8fc25e')
        for j,(w,a) in enumerate(rows):
            for i in range(6):
                q=hold(f'{w}_{a}',i,J[f'{w}_{a}'][i],G[a] if G[a] in json.JSONDecoder().raw_decode((R/'public/js/play/man-parts.js').read_text().split('export const PARTS = ')[1])[0]['arms']['p'] else 'shovel').crop((50,70,350,370));S.paste(q,((j%2)*6*C+i*C,(j//2)*C),q)
        S.save(sys.argv[1],quality=88)
