# pea_front.py：正面那张（转身用）：定身@3 左边那个 → 成/甲/正.png
from kit import *
a=np.array(Image.open('out/定身@3.png').convert('RGBA')).astype(float);a[...,3]=np.clip((a[...,3]-120)/110,0,1)*255;im=Image.fromarray(a.astype('uint8')).crop((0,0,488,1024))
b=im.getbbox();print(b);al=np.asarray(im)[...,3]>120
f=np.nonzero(al[b[3]-40:b[3]-6].any(0))[0];print('脚',f.min(),f.max())
k=760/(b[3]-b[1]);C=Image.new('RGBA',(W*S,H*S));place(C,im,((f.min()+f.max())/2,b[3]-3),(500,900),0,k);part(C,'皮兜空',(313,532),-7,.9);un(pm(C).resize((W,H),Image.LANCZOS)).save('成/甲/正.png');g=Image.new('RGB',(W,H),(120,170,96));q=Image.open('成/甲/正.png');g.paste(q,(0,0),q);g.save('看/正.jpg')
