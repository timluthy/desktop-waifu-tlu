# python3 tools/art/pack.py: all parts of the figure (teile/*.png) and her other clothes (teile/boss/*.png, made by outfit.py, teile/claude/*.png, made by hoodie.py) -> app/assets.js, as webp with their boxes in the units of the figure
# S: standing, W: walking, C: crossed arms, O: sitting. The pictures share one canvas (2304 x 3072, twice the size of the drawing), the ones for sitting have their own.
import json,io,base64,os,numpy as np,cv2; from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); A=HERE+'/teile/'; OUT=os.path.join(HERE,'..','..','app','assets.js')
def rda(p): return cv2.cvtColor(cv2.imread(p,cv2.IMREAD_UNCHANGED),cv2.COLOR_BGRA2RGBA)
def lum(a): return a[...,:3].astype(np.float32)@np.array([.299,.587,.114],np.float32)
def disk(r): y,x=np.ogrid[-r:r+1,-r:r+1]; return (x*x+y*y<=r*r+.3*r).astype(np.uint8)
def dil(m,r): return cv2.dilate(m.astype(np.uint8),disk(r))>0
def cls(i):
    R,G,B=[i[...,k].astype(int) for k in range(3)]; a=i[...,3]>250; L=lum(i); sk=a&(B-G<9)&(R>200)&(G>135)&(R-G>9); pk=a&(B-G>=14)&(R>200)&(G>120); return sk,pk
def cm(m): return cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)[...,None]
ref=rda(A+'S_dress.png'); sR,pR=cls(ref); mR=lambda m: np.median(ref[m][:,:3],0); SK=mR(sR&(lum(ref)>205)); PK=mR(pR&(lum(ref)>185))
def match(i,mode,ref=None):
    if mode is None: return i
    if ref is not None: # second set: the skin gets the same correction as in the first one
        d=match(ref,mode).astype(np.float32)[...,:3]-ref[...,:3]; s=cls(ref)[0]; return np.dstack([(i[...,:3]+np.median(d[s&(lum(ref)>205)],0)*cm(cls(i)[0])*np.clip(lum(i)/200,0,1)[...,None]).clip(0,255).astype(np.uint8),i[...,3]]) if (s&(lum(ref)>205)).any() else i
    s,p=cls(i); L=lum(i); o=i[...,:3].astype(np.float32)
    for m,t in ((s,SK),(p,PK)):
        q=m&(L>(205 if t is SK else 185))
        if q.sum()<2000: continue
        d=(t-np.median(i[q][:,:3],0)).astype(np.float32); d=np.clip(d,-22,22); o+=d*cm(m)*np.clip(L/200,0,1)[...,None]
    return np.dstack([o.clip(0,255).astype(np.uint8),i[...,3]])
names={'S':['hairB','face','hairF','back','legL','legR','upL','upR','dress','lowL','lowR','cuffL','cuffR'],'W':['back','legA','legB','upL','upR','dress','lowL','lowR','cuffR'],'C':['top'],'O':['back','legs','skirt','foreL','foreR']}
def fringe(i):
    # light specks of the old background along dark outlines
    a=i[...,3]; L=np.where(a>0,lum(i),255.); edge=(a>0)&(cv2.erode(np.where(a>0,255,0).astype(np.uint8),disk(3))==0); near=cv2.erode(L.astype(np.float32),disk(4))<95; white=(i[...,:3].min(2)>196)&edge&near; o=i.copy(); m=dil(white,1)&edge&near&(L>120); o[m,3]=0; return o
SETS=['boss','claude'] # further clothes: made by outfit.py and hoodie.py
def one(q):
    g,n=q; old=rda(A+g+'_'+n+'.png'); mode=g if g in 'WO' else None; first=fringe(match(old,mode)); more={(s,m):match(rda(p),mode,old) for s in SETS for m in ('','M') for p in [A+s+'/'+g+'_'+n+m+'.png'] if os.path.exists(p)} # M: mirror writing
    ys,xs=np.where(np.maximum.reduce([first[...,3],*(i[...,3] for i in more.values())])>6); x0,x1,y0,y1=max(xs.min()-3,0),min(xs.max()+4,old.shape[1]),max(ys.min()-3,0),min(ys.max()+4,old.shape[0]) # every set has the same box
    k=n if g=='S' else g.lower()+n[0].upper()+n[1:]
    b=[x0/2-40,y0/2-60,x1/2-40,y1/2-60] if g=='O' else [1.125*x0/2-137.5,1.125*y0/2-4.85,1.125*x1/2-137.5,1.125*y1/2-4.85]
    def webp(i): f=io.BytesIO(); Image.fromarray(i[y0:y1,x0:x1]).save(f,'WEBP',quality=90,method=4); return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
    return k,webp(first),[round(float(v),2) for v in b],{(s,k+m):webp(i) for (s,m),i in more.items()}
from multiprocessing import Pool
cv2.setNumThreads(1); A_,P_,B_={},{},{s:{} for s in SETS}
with Pool(4) as pool:
    for k,d,b,e in pool.map(one,[(g,n) for g,ns in names.items() for n in ns],1):
        A_[k]=d; P_[k]=b; print(k,len(d)//1024,'KB',b,*(f'{s} {len(i)//1024} KB' for (s,_),i in e.items()))
        for (s,j),i in e.items(): B_[s][j]=i
open(OUT,'w').write('window.ASSETS='+json.dumps(A_)+';window.PARTS='+json.dumps(P_)+';window.WEAR='+json.dumps(B_)+';\n'); print(sum(map(len,A_.values()))//1024,*(f'+ {s} {sum(map(len,B_[s].values()))//1024}' for s in SETS),'KB')
