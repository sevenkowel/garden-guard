# 假拳头抠掉以后，压在衣服上的那个洞用旁边的颜色补上：python3 补洞.py claw a1 a2 …（cut2.py 之后跑）
import sys,json;import numpy as np;from PIL import Image;from scipy import ndimage as nd
k=sys.argv[1];J=json.load(open(f'tmp/b/{k}.json'))
for n in sys.argv[2:]:
    f=f'tmp/b/{k}_{n}.png';a=np.array(Image.open(f).convert('RGBA'));h=nd.binary_fill_holes(a[...,3]>60)&(a[...,3]<120);PG=Image.new('L',(a.shape[1],a.shape[0]));from_=__import__('PIL.ImageDraw',fromlist=['x']).Draw(PG);from_.polygon([(100,270),(150,264),(152,298),(134,311),(100,300)],fill=255);h|=(np.array(PG)>99)&(a[...,3]<120)&(n=='a2');l,c=nd.label(nd.binary_dilation(h,iterations=1))
    for i in range(1,c+1):
        m=l==i;cy,cx=nd.center_of_mass(m)
        if not 60<m.sum()<2600 or min(np.hypot(cx-J[n][s][0],cy-J[n][s][1]) for s in 'nf' if s in J[n])>45: continue
        bad=nd.binary_dilation(m,iterations=3);ok=(a[...,3]>250)&~bad;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);c3=a[...,:3][ix[0],ix[1]].astype(float);b=np.stack([nd.gaussian_filter(c3[...,q],2.5) for q in range(3)],-1);a[bad,:3]=b[bad];a[bad,3]=255;print(n,'补',int(m.sum()))
    Image.fromarray(a).save(f)
