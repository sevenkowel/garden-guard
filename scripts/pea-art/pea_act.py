# pea_act.py：弹弓小豆出招七格怎么摆（画法在 kit.py）；python3 pea_act.py → 成/甲/{平,备,拉,放,甩,荡,收}.png + 看/甲六.jpg
import os
from kit import *
X0=520
B={'身1':103,'身2':98,'身3':89,'身4':190,'帽1':102,'帽2':103,'帽3':112}      # 两脚正中在图里的 x
def body(n):im=Image.open(f'件/{n}.png').convert('RGBA');return im,(B[n],im.height-1),1.76 if n[0]=='身' else 1.79
F=dict(
 平=dict(b='身1',fist=(248,742),tilt=-10,sh1=(400,700),nest=1,pouch=(220,622),pa=-10,pk=.9,hand=(676,752),h='拳',ha=0,sh2=(576,706),mid2=[(672,706)]),
 备=dict(b='身2',turn=3,fist=(244,742),tilt=-18,sh1=(400,700),pouch=(436,738),pa=2,full=1,b1=[(276,700)],b2=[(328,664)],hand=(508,744),h='捏',sh2=(588,712),mid2=[(648,716),(660,752),(590,756)]),
 拉=dict(b='身3',turn=8,fist=(228,744),tilt=-25,sh1=(390,712),pouch=(628,736),pa=8,full=1,hand=(700,744),h='捏',ha=4),
 放=dict(b='身4',turn=-9,sy=.95,sx=1.03,fist=(218,742),tilt=-20,sh1=(400,708),pouch=(44,566),pa=52,ahead=1,hand=(716,666),h='张',ha=8,sh2=(580,722),mid2=[(662,722)]),
 甩=dict(b='帽1',turn=-5,sy=.98,sx=1.01,fist=(232,740),tilt=-12,sh1=(400,704),pouch=(106,668),pa=24,ahead=1,b1=[(98,600)],b2=[(206,610)],hand=(714,684),h='张',ha=14,sh2=(580,714),mid2=[(660,722)]),
 荡=dict(b='帽2',turn=-1,fist=(246,740),tilt=-6,sh1=(400,702),pouch=(326,712),pa=-20,b1=[(200,644),(256,716)],b2=[(318,612),(318,664)],hand=(706,704),h='张',ha=20,sh2=(580,708),mid2=[(656,722)]),
 收=dict(b='帽3',turn=2,fist=(248,742),tilt=-12,sh1=(400,700),nest=1,pouch=(216,640),pa=-4,pk=.94,hand=(688,742),h='拳',ha=-6,sh2=(578,706),mid2=[(676,706)]))
def one(n):f=F[n];return draw({**f,'at':(X0-20,900)},body(f['b']))
if __name__=='__main__':
    from multiprocessing import Pool
    os.makedirs('成/甲',exist_ok=True)
    with Pool(2) as p:R=dict(zip(F,p.map(one,F)))
    w=Image.new('RGB',(2400,1200),(120,170,96))
    for i,(n,g) in enumerate(R.items()):g.save(f'成/甲/{n}.png');print(n,g.getbbox());q=g.resize((600,600));w.paste(q,(i%4*600,i//4*600),q)
    w.save('看/甲六.jpg',quality=90)
