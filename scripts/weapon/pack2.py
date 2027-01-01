# 第二轮成品：python3 pack2.py [种类…] → public/_mock/武器重做/图2/：录像、封面、逐格图、姿势图、六把武器拿在手里、效果
import os,sys,json,subprocess;from PIL import Image,ImageDraw,ImageFont;import look2,武器切
O='../../public/_mock/武器重做/图2/';os.makedirs(O,exist_ok=True);G='../../public/_mock/武器重做/成品/';SUF=武器切.SUF;FT=ImageFont.truetype('/System/Library/Fonts/PingFang.ttc',22) if os.path.exists('/System/Library/Fonts/PingFang.ttc') else ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',22)
POS={'a':'普攻','b':'普攻（后半）','c':'收尾','s':'站、跳、落、挨打、打飞、倒地','r':'跑：一步六格'}
def sheet(k,names,cw=330,ch=330,g=.52,weap=None,labels=None,cols=6,imgs=None):
    J=json.load(open(f'tmp/b/{k}.json'));W=json.load(open('tmp/b/武器.json'))[k];im=Image.new('RGB',(cols*cw,-(-len(names)//cols)*ch),(74,82,92));d=ImageDraw.Draw(im)
    for i,n in enumerate(names):
        wp,WD=(k,W) if not weap else weap[i];o=look2.compose(k,n,J[n],WD,wp);x0,y0=330+J[n]['fx'],330+J[n]['h'];o=o.resize((int(o.width*g),int(o.height*g)),Image.LANCZOS);t=Image.new('RGBA',(cw,ch));t.paste(o,(int(cw//2-x0*g),int(ch-34-y0*g)));im.paste(t,(i%cols*cw,i//cols*ch),t)
        if labels: d.text((i%cols*cw+8,i//cols*ch+6),labels[i],fill=(255,226,150),font=FT)
    return im
for k in sys.argv[1:] or SUF:
    if not os.path.exists(f'tmp/b/{k}.json'): continue
    J=json.load(open(f'tmp/b/{k}.json'));ns=list(J);lab=[POS[n[0]] if n[1]=='0' else '' for n in ns];sheet(k,ns,labels=lab).save(f'{O}{k}_姿势.webp',quality=84)
    # 六把：站着拿 + 一下打出去
    H=json.load(open(G+'握点.json'));L=[p for p in 'bfswiza' if f'{p}_{SUF[k]}' in H]
    if len(L)>1:
        T=json.load(open('武器表.json'));nm={q['r']:q['sug'] or q['n'] for q in T['rows'] if q['k']==k};nm.update({'a':q['sug'] or q['n'] for q in T['ex'] if q['k']==k});we=[]
        for p in L:
            n=f'{p}_{SUF[k]}';look2_n=f'六_{n}';Image.open(f'tmp/wp/{n}.png').save(f'tmp/b/W_{look2_n}.png');we.append((look2_n,H[n]))
        hit={'kat':'b2','mac':'a2','grt':'a3','lit':'a1','glv':'a1','arm':'a1','claw':'a1','ton':'a3','rev':'b1','can':'a1','xbo':'a1','rfl':'a1'}[k];im=sheet(k,['s0']*len(L)+[hit]*len(L),weap=we*2,labels=[nm[p] for p in L]+['']*len(L),cols=len(L));im.save(f'{O}{k}_六把.webp',quality=86)
    if os.path.exists(f'out/F_{k}.png'): Image.open(f'out/F_{k}.png').convert('RGB').resize((900,600),Image.LANCZOS).save(f'{O}{k}_效果.webp',quality=84)
    F=f'tmp/fr2/{k}'
    if os.path.exists(F+'.mp4'):
        lg=[l.split(',') for l in open(F+'/log.txt')];N=len(lg)//2;act=[i for i in range(N) if lg[i*2][1][0]=='a'];a0=max(0,(act[0] if act else 30)-3);im0=Image.open(F+'/0000.jpg');W_,H_=im0.size;box=(int(W_*.2),int(H_*.12),int(W_*.86),int(H_*.95));cw=420;ch=round(cw*(box[3]-box[1])/(box[2]-box[0]));end=min(N-1,a0+72);st=max(1,round((end-a0)/24));fs=list(range(a0,end,st))[:25];s=Image.new('RGB',(5*cw,-(-len(fs)//5)*ch))
        for i,n in enumerate(fs): s.paste(Image.open(f'{F}/{n:04d}.jpg').crop(box).resize((cw,ch),Image.LANCZOS),(i%5*cw,i//5*ch))
        s.save(f'{O}{k}_逐格.webp',quality=82);Image.open(f'{F}/{act[len(act)//3] if act else 40:04d}.jpg').resize((1012,468),Image.LANCZOS).save(f'{O}{k}_封.webp',quality=80)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',F+'.mp4','-vf','scale=1266:-2','-c:v','libx264','-threads','2','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',f'{O}{k}.mp4'],check=True)
    print(k,'好')
