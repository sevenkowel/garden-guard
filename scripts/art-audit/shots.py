# 把录到的真截图缩小放进报告：python3 scripts/art-audit/shots.py（全部重出，1 秒左右）
import glob,os
from PIL import Image
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));A=R+'/scripts/mini-test/out/audit/';O=R+'/public/_mock/素材盘点/shots/';os.makedirs(O,exist_ok=True)
for f in [f for q in ('全解锁','平常','建档') for f in glob.glob(A+'ui/'+q+'-*.jpg')]+glob.glob(A+'shots/*.jpg')+glob.glob(A+'shots/*.png'):
    n=os.path.basename(f).rsplit('.',1)[0].split('-',1)[-1] if '/ui/' in f else os.path.basename(f).rsplit('.',1)[0];o=O+n+'.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
    im=Image.open(f).convert('RGB');im.thumbnail((1000,1000));im.save(o,quality=80)
print(len(os.listdir(O)),'张截图')
