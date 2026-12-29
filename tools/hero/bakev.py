# 主人公: 正面・左・右(・背面)の絵から、部品ごとに立体を作って絵を投影・焼き込み
import numpy as np,math,sys
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from skimage.measure import marching_cubes
UP='/mnt/user-data/uploads/'
def load(n): a=np.asarray(Image.open(UP+n).convert('RGBA'));m=nd.binary_opening(a[...,3]>140,iterations=1);i=nd.distance_transform_edt(~(a[...,3]>250),return_distances=False,return_indices=True);return a[i[0],i[1]][...,:3].astype(float),m  # 透明部分に残った色は使わない
F,FA=load('96b2d5c9-image.png');L,LA=load('ff485be4-image.png');R,RA=load('70eda3ef-image.png')
B0,B0A=load('60ed13c2-image.png');BF,BFA=B0[:,::-1].copy(),B0A[:,::-1].copy()  # 背面は左右反転して正面と同じ座標にする
HH,WW=1536,1024;yy,xx=np.mgrid[0:HH,0:WW];CL,CR=487.,523.
def poly(p,mir=False):
    if mir: p=[(1024-x,y) for x,y in p]
    m=Image.new('L',(WW,HH));ImageDraw.Draw(m).polygon([tuple(q) for q in p],fill=255);return np.asarray(m)>0
def lum(a): return a@np.array([.3,.59,.11])
def sd(m): return nd.distance_transform_edt(m)-nd.distance_transform_edt(~m)
def rowfill(img,bad,ok): # 隠れた所を同じ高さの左右の色でつなぐ
    o=img.copy()
    for y in np.where((bad).any(1))[0]:
        g=np.where(ok[y]&~bad[y])[0];b=np.where(bad[y])[0]
        if len(g)<2: continue
        for q in range(3): o[y,b,q]=np.interp(b,g,nd.uniform_filter1d(img[y,g,q],5))
    b3=np.stack([nd.gaussian_filter1d(o[:,:,q],2.5,axis=0) for q in range(3)],2);o[bad]=b3[bad];return o
def extend(img,m,er=5,ink=78): # ふちの黒線を除いて外へ色をのばす(輪郭の二重描画防止)
    ys,xs=np.where(m);s=(slice(max(ys.min()-30,0),ys.max()+31),slice(max(xs.min()-30,0),xs.max()+31));I=img[s];M=m[s]
    dt=nd.distance_transform_edt(np.pad(M,1))[1:-1,1:-1];er=min(er,dt.max()*.35);dk=(lum(I)<ink)&M;l,_=nd.label(dk);rim=np.isin(l,np.unique(l[dk&(dt<er+2)]))&(dt<er+6)
    k=M&(dt>er)&~nd.binary_dilation(rim,iterations=2);k=k if k.any() else M;d,i=nd.distance_transform_edt(~k,return_indices=True);o=I[i[0],i[1]]
    b=np.stack([nd.gaussian_filter(nd.median_filter(o[:,:,q],size=9),2) for q in range(3)],2);w=np.clip(d/4,0,1)[...,None];o=o*(1-w)+b*w
    out=np.zeros_like(img);out[s]=o;i=nd.distance_transform_edt(~nd.binary_dilation(np.pad(np.zeros((1,1),bool),0),iterations=1)) if False else None
    Y=np.clip(np.arange(HH),s[0].start,s[0].stop-1);X=np.clip(np.arange(WW),s[1].start,s[1].stop-1);return out[Y][:,X]
def ext(m): # 行ごとの左端・右端
    ys=np.where(m.any(1))[0];a=np.array([np.where(m[y])[0][[0,-1]] for y in ys],float);return ys,a
def rows(m,yv,sg=2.5,sm=0):
    ys,a=ext(m)
    if sm: a=np.c_[nd.minimum_filter1d(a[:,0],2*sm+1),nd.maximum_filter1d(a[:,1],2*sm+1)];sg=sm*.5
    a=nd.gaussian_filter1d(a,sg,axis=0,mode='nearest');return np.interp(yv,ys,a[:,0]),np.interp(yv,ys,a[:,1])
def samp(img,x,y): return np.stack([nd.map_coordinates(img[...,q],[y,x],order=1,mode='nearest') for q in range(3)],-1)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
PARTS=[]
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def part(name,pid,mf,imf,sides,ym,vox=6,n=2.2,carve=None,post=None,under=None,erF=5,erS=5,depth=None,zc=None,faceonly=False,cut=True,bk=None,rho=0,sm=0,dz=0,lobe=None):
    """mf:正面マスク(画像座標) sides:{'L':(mask,img),'R':...} ym:{'L':[(yf,ys)...]}"""
    ys,xs=np.where(mf);y0,y1=ys.min()-2*vox,ys.max()+2*vox;x0,x1=xs.min()-2*vox,xs.max()+2*vox
    gx=np.arange(x0,x1+vox,vox,float);gy=np.arange(y0,y1+vox,vox,float);SF=sd(mf)
    key='L' if 'L' in sides else ('R' if sides else None);Z={}
    for s,(ms,_) in sides.items():
        a=np.array(ym[s],float);yi=np.interp(np.arange(HH),a[:,0],a[:,1],left=None,right=None);lo=a[0,1]+(np.arange(HH)-a[0,0]);hi=a[-1,1]+(np.arange(HH)-a[-1,0]);yi=np.where(np.arange(HH)<a[0,0],lo,np.where(np.arange(HH)>a[-1,0],hi,yi))
        e0,e1=rows(ms,yi,sm=sm);zb,zf=(CL-e1,CL-e0) if s=='L' else (e0-CR,e1-CR);Z[s]=(yi,zb,zf)
    yr=np.arange(HH)
    fl,fr=rows(mf,yr,sm=sm)
    if key: _,zb,zf=Z[key]
    else: zb,zf=depth
    gz=np.arange(zb[max(y0,0):y1].min()-2*vox,zf[max(y0,0):y1].max()+3*vox,vox,float);X,Y,ZZ=np.meshgrid(gx,gy,gz,indexing='ij')
    at=lambda a:np.interp(Y,yr,a)
    hx=(at(fr)-at(fl))/2+.5;hz=np.maximum((at(zf)-at(zb))/2,3);u=np.abs(X-(at(fr)+at(fl))/2)/hx;v=np.abs(ZZ-(at(zf)+at(zb))/2)/hz
    if rho: # 外へ行くほど後ろへ流れる、ななめ向きの断面
        us=(X-(at(fr)+at(fl))/2)/hx*np.sign(rho);vs=-(ZZ-(at(zf)+at(zb))/2)/hz;r_=abs(rho);f=(1-np.sqrt((us*us-2*r_*us*vs+vs*vs)/(1-r_*r_)+1e-9))*np.minimum(hx,hz)*np.sqrt(1-r_)
    else: f=(1-(u**n+v**n+1e-9)**(1/n))*np.minimum(hx,hz)
    if lobe: # 毛束: 向きごとに半径を変える(正面・横のシルエットはそのまま)
        k_,am,tw,yc=lobe;th=np.arctan2((ZZ-(at(zf)+at(zb))/2)/hz,(X-(at(fr)+at(fl))/2)/hx);r=(u**n+v**n+1e-9)**(1/n);ph=th+tw*(Y-yc)/100;c_=(1-np.cos(k_*ph))/2;dg=np.abs(np.sin(2*th));f=(1-r/(1-am*c_*(.35+.65*np.clip(r,0,1))-.07*dg))*np.minimum(hx,hz)
    sf=nd.map_coordinates(SF,[np.clip(Y,0,HH-1),np.clip(X,0,WW-1)],order=1,mode='nearest')
    f=smin(f,sf,4) if cut else np.minimum(f,sf+3)
    if key:
        yi=Z[key][0];SS=sd(sides[key][0]);xs_=CL-ZZ if key=='L' else ZZ+CR;f=smin(f,nd.map_coordinates(SS,[np.clip(np.interp(Y,yr,yi),0,HH-1),np.clip(xs_,0,WW-1)],order=1,mode='nearest'),4) if cut else f
    if carve is not None: f=carve(f,X,Y,ZZ)
    l_,k_n=nd.label(f>0);f=np.where((l_>0)&(l_!=1+np.argmax(np.bincount(l_.ravel())[1:])),-1.,f) if k_n>1 else f # はぐれた小さなかけらを消す
    f=nd.gaussian_filter(f,.5);V,T,_,_=marching_cubes(f,0);V=np.c_[np.interp(V[:,0],np.arange(len(gx)),gx),np.interp(V[:,1],np.arange(len(gy)),gy),np.interp(V[:,2],np.arange(len(gz)),gz)]
    # 向き: 外向き(画像座標はyが下)。体積の符号でそろえる
    a=V[T];vol=(a[:,0]*np.cross(a[:,1],a[:,2])).sum();T=T if vol>0 else T[:,::-1]
    N=np.zeros_like(V);fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for k in range(3): np.add.at(N,T[:,k],fn)
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    p=dict(name=name,pid=pid,V=V,T=T,N=N,F=extend(imf,mf,erF),S={s:extend(i,m,erS) for s,(m,i) in sides.items()},Z=Z,key=key,post=post,under=under,face=faceonly,dz=dz,fx=(fl,fr),bk=bk)
    PARTS.append(p);print(name,len(V),len(T),V.min(0).round(),V.max(0).round());return p
def color(p,P,N,imgF=None):
    """3次元の点と向きから、各方向の絵を混ぜた色を返す(どの面から見ても同じ色になるので継ぎ目が出ない)"""
    x,y,z=P.T;nx,ny,nz=N.T;I=p['F'] if imgF is None else imgF;cF=samp(I,x,y)
    if p['face']: return cF
    if not p['S']:
        w=ss(-.2,.25,-nz)[:,None];return cF if p['bk'] is None else cF*(1-w)+samp(p['bk'],x,y)*w
    yr=np.arange(HH);cs={};rear=[]
    kz=p['Z'][p['key']];u=(z-np.interp(y,yr,kz[1]))/np.maximum(np.interp(y,yr,kz[2])-np.interp(y,yr,kz[1]),1)
    for s,(yi,zb,zf) in p['Z'].items():
        b,f_=np.interp(y,yr,zb),np.interp(y,yr,zf);zz=b+u*(f_-b);Y=np.interp(y,yr,yi);cs[s]=samp(p['S'][s],CL-zz if s=='L' else zz+CR,Y);zr=b+np.minimum(16,(f_-b)*.2);rear.append(samp(p['S'][s],CL-zr if s=='L' else zr+CR,Y))
    if len(cs)==2: w=ss(-.35,.35,nx)[:,None];cS=cs['L']*w+cs['R']*(1-w);xm=(np.interp(y,yr,p['fx'][0])+np.interp(y,yr,p['fx'][1]))/2;hw=(np.interp(y,yr,p['fx'][1])-np.interp(y,yr,p['fx'][0]))/2;w=ss(-.5,.5,(x-xm)/np.maximum(hw,1))[:,None];cB=rear[0]*w+rear[1]*(1-w)
    else: cS=list(cs.values())[0];cB=rear[0]
    if p['bk'] is not None: cB=samp(p['bk'],x,y)
    h=np.sqrt(nx*nx+nz*nz)+1e-6;az=nz/h  # 真上・真下を向いた面は水平成分で決める
    wF=ss(.22,.58,az);wB=ss(.22,.58,-az);c=cF*wF[:,None]+(1-wF)[:,None]*(cS*(1-wB)[:,None]+cB*wB[:,None])
    if p['under'] is not None: w=ss(.55,.8,ny)[:,None];c=c*(1-w)+np.array(p['under'])*w
    return c
exec(open('/tmp/work/hero/parts.py').read())
exec(open('/tmp/work/hero/back.py').read())
exec(open('/tmp/work/hero/atlas.py').read())
