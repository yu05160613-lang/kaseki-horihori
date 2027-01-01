# 五面図から恐竜の3Dモデルを作る共通の道具
# 部位ごとに「絵の輪郭の両ふちを結ぶ線(rib)」を並べ、そこに厚みを付けて立体にし、同じ絵をそのまま貼る
import numpy as np,cv2,json,os
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
UP='/mnt/user-data/uploads/';SHEET={'tri':'f9c87671','ste':'bf203ff9','car':'16f8fd79','vel':'41a4e696','ank':'cc5354f5','dei':'cd3e81b7','dil':'21a8f483','ama':'8c902084','mos':'e854c346','the':'bd52d00e','pac':'a2a78718','par':'a3f2bd73','rex':'57721e53','tap':'f4bcbe06','ker':'7d644b50','sty':'3bae4ed5','ken':'7526f97d','bar':'eea58e57','ovi':'fdac31f0','shu':'749ce160','pro':'1437d963','ram':'92fd03e7','acr':'efc2c5b4','our':'659f151d','edm':'dbf3fa7d','ich':'8524112b','gal':'777eef6d','apa':'8f077f3c','mam':'7e27027b','cry':'d46fc2a9','alo':'6808fb96','dim':'8d21b331','pen':'7b3d7412','mon':'6bb318ef','lam':'e8d3e9c4','lio':'c2e7392d','mir':'d83168a4','ela':'e466560e','kam':'27f9b3fa','dch':'cc78576f','cen':'2f8f845a','con':'529a4b30','tro':'31ec11cb','nod':'a0fccacb','fay':'8dbc3ac2','cha':'b60484a5','tor':'6d8ba577','com':'43c2bbc0','euo':'0664ac36'}
Q=2 # 絵を2倍にしてから使う
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
A3=lambda v:np.asarray(v,float)
def norm(v): v=A3(v);return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def curve(P,n=8): # 点をなめらかにつなぐ
    P=A3(P);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:2],axis=0),axis=1))];f=PchipInterpolator(t,P,axis=0);return f(np.linspace(0,t[-1],n*(len(P)-1)+1))
class Dino:
    def __init__(k,key,S,CX,GY,bones):
        k.key,k.S,k.CX,k.GY=key,S,CX,GY;im=Image.open(UP+SHEET[key]+'-image.png').convert('RGBA');k.sheet=im;W,H=im.size;im=im.resize((W*Q,H*Q),Image.LANCZOS);a=np.asarray(im).astype(np.float32);k.al=a[...,3]>200;k.A=a[...,:3]
        k.B=[];k.ID={}
        for n,p,x,y,*w in bones: k.ID[n]=len(k.B);k.B.append([n,k.ID[p] if p else -1,[round(float(v),4) for v in k.un(x,y,w[0] if w else 0)]])
        for n,p,x,y,*w in bones:
            if n[-1:]=='L': k.ID[n[:-1]+'R']=len(k.B);k.B.append([n[:-1]+'R',k.ID[p[:-1]+'R' if p[-1]=='L' else p],[-round(float(w[0])/S,4)]+k.B[k.ID[n]][2][1:]])
        k.parts=[];k.tex=[];k.ink=60;k.H,k.W=k.al.shape;k.hide={}
    def un(k,x,y,w=0): return np.stack([A3(w)+0*A3(x),k.GY-A3(y),k.CX-A3(x)],-1)/k.S
    # ---- 絵の層 ----
    def poly(k,P): m=Image.new('L',(k.W,k.H));ImageDraw.Draw(m).polygon([(x*Q,y*Q) for x,y in P],fill=1);return np.asarray(m)>0
    def layer(k,m,er=5,no=None,nod=3,ink=None,box=None):
        ink=ink or k.ink # m:その部位 no:手前にある別の部位。ふちの黒い線と、かくれた所を、まわりの色で埋める
        ys,xs=np.where(m);y0,y1,x0,x1=max(0,ys.min()-40),min(k.H,ys.max()+40),max(0,xs.min()-40),min(k.W,xs.max()+40);sl=(slice(y0,y1),slice(x0,x1));I=k.A[sl];m=m[sl]&k.al[sl];er*=Q
        dt=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1];lum=I@np.array([.3,.59,.11],np.float32);bad=(lum<ink)&m&(dt<er+3*Q);v=m&(dt>er*.55)&~nd.binary_dilation(bad,iterations=2)
        if no is not None: n=nd.binary_dilation(no[sl],iterations=int(nod*Q));v&=~n;v&=~nd.binary_dilation((lum<ink)&nd.binary_dilation(n,iterations=4*Q),iterations=2)
        v=nd.binary_opening(v,iterations=1);d,i=nd.distance_transform_edt(~v,return_indices=True);near=I[i[0],i[1]];near=np.stack([nd.gaussian_filter(nd.median_filter(near[...,c],5),2.0) for c in range(3)],2)
        lv=[(I*v[...,None],v.astype(np.float32))] # 遠い所は、まわり全体をなめらかに混ぜた色
        while min(lv[-1][1].shape)>2: c,w=lv[-1];lv.append((cv2.resize(c,(max(1,c.shape[1]//2),max(1,c.shape[0]//2)),interpolation=cv2.INTER_AREA),cv2.resize(w,(max(1,c.shape[1]//2),max(1,c.shape[0]//2)),interpolation=cv2.INTER_AREA)))
        f=lv[-1][0]/(lv[-1][1][...,None]+1e-6)
        for c,w in lv[-2::-1]: f=cv2.resize(f,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_LINEAR);a=np.clip(w*4,0,1)[...,None];f=f*(1-a)+c/(w[...,None]+1e-6)*a
        t=np.clip((d-5*Q)/(8*Q),0,1)[...,None];fill=near*(1-t)+f*t;g=np.clip(d/2.,0,1)[...,None];o=I*(1-g)+fill*g;return dict(I=o.astype(np.float32),x0=x0,y0=y0,v=v)
    def samp(k,L,x,y): return cv2.remap(L['I'],(A3(x)*Q-L['x0']+(Q-1)/2).astype(np.float32),(A3(y)*Q-L['y0']+(Q-1)/2).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    # ---- 出力のための登録 ----
    def addtex(k,img): k.tex.append(np.asarray(img,np.float32));return len(k.tex)-1
    def add(k,name,V,T,uv,tex,W,mir=True,e=0,flip=None,smooth=True): # V:(n,3)単位は体の座標 uv:画像の中の位置(px) W:(n,骨)
        V=A3(V);T=np.asarray(T,int);a,b,c=V[T[:,0]],V[T[:,1]],V[T[:,2]];ar=np.linalg.norm(np.cross(b-a,c-a),axis=1);T=T[ar>1e-9]
        k.parts.append(dict(name=name,V=V,T=T,uv=A3(uv),tex=tex,W=W,mir=mir,e=e,flip=flip))
    def bw(k,n,spec): # spec: 骨の名前、または [(骨,重み配列),...]
        W=np.zeros((n,len(k.B)))
        if isinstance(spec,np.ndarray): W[:]=spec
        elif isinstance(spec,str): W[:,k.ID[spec]]=1
        else:
            for b,w in spec: W[:,k.ID[b]]+=w
        return W/W.sum(1)[:,None]
    # ---- 筒 ----
    def rings(k,R,n,cap=(0,0),nc=3): # rib: 上x,上y,下x,下y,半幅[,中心の横位置]
        R=np.array([list(r)+[0]*(6-len(r)) for r in R],float);c=(R[:,:2]+R[:,2:4])/2;t=np.r_[0,np.cumsum(np.maximum(np.linalg.norm(np.diff(c,axis=0),axis=1),np.linalg.norm(np.diff(R[:,:2],axis=0),axis=1)*.7+np.linalg.norm(np.diff(R[:,2:4],axis=0),axis=1)*.3))+1e-6*np.arange(1,len(R))];f=PchipInterpolator(t,R,axis=0);G=f(np.linspace(0,t[-1],n));out=[G]
        for e,cp in((0,cap[0]),(-1,cap[1])):
            if not cp: cp=.6;sq=1
            g=G[e];q=G[1] if e==0 else G[-2];d=(g[:2]+g[2:4])/2-(q[:2]+q[2:4])/2;d/=np.linalg.norm(d)+1e-9;dx=(g[5]-q[5])*0;L=[]
            for a in np.linspace(0,np.pi/2,nc+1)[1:]: s,o=max(np.cos(a),.015),np.sin(a)*cp;c0=(g[:2]+g[2:4])/2;h=(g[:2]-g[2:4])/2*s;L.append(np.r_[c0+d*o+h,c0+d*o-h,g[4]*s,g[5]])
            out=[np.array(L[::-1])]+out if e==0 else out+[np.array(L)]
        return np.concatenate(out)
    def ringpos(k,G,th,ex=1.,ey=1.): # th:(n,m) 0=上 π=下 → 絵の位置と横位置
        s,c=np.sin(th),np.cos(th);x=np.sign(s)*np.abs(s)**ex*G[:,4:5]+G[:,5:6];t=np.sign(c)*np.abs(c)**ey;cx=(G[:,0:1]+G[:,2:3])/2+(G[:,0:1]-G[:,2:3])/2*t;cy=(G[:,1:2]+G[:,3:4])/2+(G[:,1:2]-G[:,3:4])/2*t;return cx,cy,x
    def strip(k,cx,cy,x,color,dens=1.5): # 格子を帯の絵に焼く。色は絵の位置から直接取る
        n,m=cx.shape;P=np.stack([cx,cy,x],-1);du=np.linalg.norm(np.diff(P,axis=0),axis=2).max(1);dv=np.linalg.norm(np.diff(P,axis=1),axis=2).max(0);u=np.r_[0,np.cumsum(np.maximum(du,.5))];v=np.r_[0,np.cumsum(np.maximum(dv,.35))];w,h=int(np.ceil(u[-1]*dens))+1,int(np.ceil(v[-1]*dens))+1;ui=np.interp(np.linspace(0,u[-1],w),u,np.arange(n));vi=np.interp(np.linspace(0,v[-1],h),v,np.arange(m));C=np.meshgrid(ui,vi);g=lambda a:nd.map_coordinates(a,[C[0],C[1]],order=1,mode='nearest');col=color(g(cx),g(cy),g(x),C[0],C[1]);uv=np.stack(np.meshgrid(u/u[-1]*(w-1),v/v[-1]*(h-1),indexing='ij'),-1);return col,uv
    def tube(k,name,R,L,bone,n=16,m=8,cap=(4,4),ex=1.,ey=1.,mid=False,dens=1.5,nc=3,color=None,mir=True): # mid:体の中心の部位(右半分だけ作って裏返す) それ以外:一周ぶん作り、左右に置く
        G=k.rings(R,n,cap,nc);N=len(G);hf=np.tile(np.linspace(0,np.pi,m+1),(N,1));cx,cy,x=k.ringpos(G,hf,ex,ey);col,uv=k.strip(cx,cy,x,color or (lambda a,b,c,i,j:k.samp(L,a,b)),dens);tx=k.addtex(col);sg=np.r_[0,np.cumsum(np.linalg.norm(np.diff((G[:,:2]+G[:,2:4])/2,axis=0),axis=1))]
        if mid: V=k.un(cx,cy,x).reshape(-1,3);U=uv.reshape(-1,2);M=m+1;T=[(i*M+j,i*M+j+1,(i+1)*M+j) for i in range(N-1) for j in range(m)]+[(i*M+j+1,(i+1)*M+j+1,(i+1)*M+j) for i in range(N-1) for j in range(m)]
        else:
            x2=2*G[:,5:6]-x;V=np.concatenate([k.un(cx,cy,x),k.un(cx,cy,x2)[:,m-1:0:-1]],1);U=np.concatenate([uv,uv[:,m-1:0:-1]],1);M=2*m;V=V.reshape(-1,3);U=U.reshape(-1,2);T=[]
            for i in range(N-1):
                for j in range(M): p,q=i*M+j,i*M+(j+1)%M;T+=[(p,q,p+M),(q,q+M,p+M)]
        W=k.bw(len(V),bone if isinstance(bone,(str,np.ndarray)) else [(b,np.repeat(w,M)) for b,w in bone(G,sg/sg[-1])]);k.add(name,V,T,U,tx,W,mir=mir);return G
    def chain(k,js,wd=.05): # 関節の位置で骨の重みを切りかえる。js:[骨0,(関節x,y),骨1,(x,y),骨2...] 筒の始まりから順に
        def f(G,s):
            c=(G[:,:2]+G[:,2:4])/2;fine=np.linspace(0,len(G)-1,len(G)*8);cf=np.stack([np.interp(fine,np.arange(len(G)),c[:,a]) for a in(0,1)],1);sf=np.interp(fine,np.arange(len(G)),s);out=[];rest=np.ones(len(G))
            for i in range(0,len(js)-1,2): p=np.hypot(cf[:,0]-js[i+1][0],cf[:,1]-js[i+1][1]).argmin();h=ss(sf[p]-wd,sf[p]+wd,s);out.append((js[i],rest*(1-h)));rest=rest*h
            return out+[(js[-1],rest)]
        return f
    def ride(k,x,y=None): # 胴の、その場所と同じ動きをする重み
        c=(k.G[:,:2]+k.G[:,2:4])/2;i=np.abs(c[:,0]-x).argmin();W=np.zeros(len(k.B))
        for b,w in k.WB: W[k.ID[b]]+=w[i]
        return W
    def shell(k,R,L,chain,m=12,n=60,ex=.95,ey=.9,dens=1.6,top=None,lobes=None,snow=None): # 甲羅: 上半分だけのドームと、下のふち
        G=k.rings(R,n,(3,2),2)
        if lobes is not None:
            for g in G:
                cx=g[0];i=np.searchsorted(lobes,cx)
                if 0<i<len(lobes): u=(cx-lobes[i-1])/(lobes[i]-lobes[i-1]);z=(u/.72 if u<.72 else (1-u)/.28)-.45;sc=min(1,g[4]/90);g[1]-=9*z*sc;g[4]+=5*z*sc
        N=len(G);a=np.linspace(0,np.pi/2,m+1)[None];sx,cy_=np.sin(a)**ex,np.cos(a)**ey;t=np.concatenate([cy_,np.zeros((1,2))-[[.03,.02]]],1);xx=np.concatenate([sx,[[.93,.70]]],1);cx=G[:,2:3]+(G[:,0:1]-G[:,2:3])*t;cy=G[:,3:4]+(G[:,1:2]-G[:,3:4])*t;x=G[:,4:5]*xx
        def col(A,B,X,i,j):
            s=k.samp(L,A,np.minimum(B,np.interp(i,np.arange(N),G[:,3])-1))
            if top is None: return s
            cxm=np.interp(i,np.arange(N),G[:,0]);tx=np.interp(cxm,*A3(top['mx']).T);hw=np.interp(tx,*A3(top['hw']).T);w=np.maximum(np.interp(i,np.arange(N),G[:,4]),1);c=k.samp(top['L'],tx,top['cy']-np.clip(np.abs(X)/w,0,1)*hw);al=ss(top['th'][1],top['th'][0],j/m)[...,None];s=s*(1-al)+c*al
            if snow: # うしろのふちに積もった雪
                d=G[-3,0]-cxm-1.6*np.sin(j*4.3)-1.1*np.sin(j*9.1+1);f=ss(.90,.74,j/m);q=(ss(snow+1,snow-1,d)*f)[...,None];l=(np.exp(-((d-snow-1)/1.3)**2)*f*.75)[...,None];s=s*(1-l)+A3((30,40,62))*l;s=s*(1-q)+A3((172,214,236))*(.93+.07*np.sin(j*3.3))[...,None]*q
            return s
        im,uv=k.strip(cx,cy,x,col,dens);M=m+3;T=[(i*M+j,i*M+j+1,(i+1)*M+j) for i in range(N-1) for j in range(M-1)]+[(i*M+j+1,(i+1)*M+j+1,(i+1)*M+j) for i in range(N-1) for j in range(M-1)];sg=np.linspace(0,1,N);V=k.un(cx,cy,x).reshape(-1,3);k.add('mid',V,T,uv.reshape(-1,2),k.addtex(im),k.bw(len(V),[(b,np.repeat(w,M)) for b,w in chain(G,sg)]));return G
    # ---- 頭つきの胴 ----
    def body(k,R,L,chain,kh,mouth,eye,n=52,m=14,cap=(5,3),ex=.92,ey=.95,dens=1.6,hd=2.3,shutL=None,lid=((74,20,30),(176,74,86)),top=None,mn=14,nh=22,wd=.045,pal=None):
        # kh:頭の終わる絵のx mouth:[(x,y)..]口の線(奥で下へ回りこむ)
        G=k.rings(R,n,cap,4);c=(G[:,:2]+G[:,2:4])/2;sg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];sg/=sg[-1];h=int(np.argmax(c[:,0]>kh));k.G=G
        ff=np.interp(np.linspace(0,1,nh),np.linspace(0,1,h+2),np.arange(h+2.));Gh=np.stack([np.interp(ff,np.arange(len(G)),G[:,a]) for a in range(6)],1);sh=np.interp(ff,np.arange(len(G)),sg) # 頭はこまかく
        f=k.chain(chain,wd);WB=f(G,sg);k.WB=WB;wt=lambda I,M:k.bw(len(I)*M,[(b,np.repeat(np.interp(I,np.arange(len(G)),w),M)) for b,w in WB])
        def T_(N,m): M=m+1;return [(i*M+j,i*M+j+1,(i+1)*M+j) for i in range(N-1) for j in range(m)]+[(i*M+j+1,(i+1)*M+j+1,(i+1)*M+j) for i in range(N-1) for j in range(m)]
        col=lambda LL:(lambda a,b,c_,i,j:k.samp(LL,a,b))
        def tcol(LL,off): # 真上の絵を背中に混ぜる
            if top is None: return col(LL)
            def g(a,b,x,i,j):
                s=k.samp(LL,a,b);gi=np.clip(i+off,0,len(G)-1);w=np.maximum(np.interp(gi,np.arange(len(G)),G[:,4]),1);cxm=np.interp(gi,np.arange(len(G)),G[:,0]);tx=np.interp(cxm,*A3(top['mx']).T);hw=np.interp(tx,*A3(top['hw']).T);t=k.samp(top['L'],tx,top['cy']-np.abs(x)/w*hw);al=ss(top['th'][1],top['th'][0],j/m)[...,None]*(ss(*top['fade'],cxm)[...,None] if 'fade' in top else 1);return s*(1-al)+t*al
            return g
        Gb=G[h:];cx,cy,x=k.ringpos(Gb,np.tile(np.linspace(0,np.pi,m+1),(len(Gb),1)),ex,ey);im,uv=k.strip(cx,cy,x,tcol(L,h),dens);k.add('body',k.un(cx,cy,x).reshape(-1,3),T_(len(Gb),m),uv.reshape(-1,2),k.addtex(im),wt(np.arange(h,len(G)),m+1))
        mt=A3(mouth or [(0,9e3),(1,9e3)]);N=nh;fine=np.linspace(0,np.pi,361);fx,fy,_=k.ringpos(Gh,np.tile(fine,(N,1)),ex,ey);below=fy>np.interp(fx,mt[:,0],mt[:,1]);below[:, :8]=False;ok=(c[:,0] is not None);tm=np.array([fine[b.argmax()] if b.any() else np.pi for b in below]);m1,m2=mn,4;k.tm=tm
        def half(lower):
            I=np.arange(N) if not lower else np.arange(0,min(N,int(np.where(tm<np.pi-1e-6)[0].max())+2));g=Gh[I];tt=tm[I][:,None];r=np.linspace(0,1,m1+1)[None]
            th=tt*r if not lower else np.pi-(np.pi-tt)*r;cx,cy,x=k.ringpos(g,th,ex,ey);q=np.linspace(1,0,m2+1)[None,1:];X=np.concatenate([x,x[:,-1:]*q],1);Cx=np.concatenate([cx,np.repeat(cx[:,-1:],m2,1)],1);Cy=np.concatenate([cy,np.repeat(cy[:,-1:],m2,1)+np.array([.5,1.5,2.,2.])[:m2]*(1.3 if lower else -1.3)*np.clip(np.abs(x[:,-1:])/8,0,1)],1);return I,Cx,Cy,X
        a0,a1=A3(lid[0]),A3(lid[1])
        def hc(LL,lower,w):
            base=tcol(LL,0) if not lower else col(LL)
            def g(a,b,x,i,j):
                s=base(a,b,x,np.interp(i,np.arange(N),ff),j/m1*m*np.interp(i,np.arange(N),tm)/np.pi) if not lower else base(a,b,x,i,j);q=np.clip((j-m1)/m2,0,1)[...,None];inn=a0*(1-q)+(a1 if lower else (a0+a1)/2)*q;s=np.where(((j>m1+.02)&(a<getattr(k,'inx',9e3)))[...,None],inn,s)
                if pal is not None: q=(ss(.80,.88,j/m1)*ss(pal[1],pal[1]-14,a))[...,None];s=s*(1-q)+(a0*.6+a1*.4)*q
                return s
            return g
        I,Cx,Cy,X=half(False);im,uv=k.strip(Cx,Cy,X,hc(L,0,0),hd);im2,_=k.strip(Cx,Cy,X,hc(shutL or L,0,0),hd);k.FOw=im.shape[1]+4;tx=k.addtex(np.concatenate([im,im[:,-1:].repeat(4,1),im2],1));k.blink=tx;k.add('head',k.un(Cx,Cy,X).reshape(-1,3),T_(len(I),m1+m2),uv.reshape(-1,2),tx,wt(ff,m1+m2+1),e=1)
        if not mouth: return G
        I,Cx,Cy,X=half(True);im,uv=k.strip(Cx,Cy,X,hc(L,1,0),hd);k.add('jaw',k.un(Cx,Cy,X).reshape(-1,3),T_(len(I),m1+m2),uv.reshape(-1,2),k.addtex(im),k.bw(len(I)*(m1+m2+1),'jaw'));return G
    def paint(k,L,P,c,soft=4): # かくれた所の色を指定してぬる
        I=L['I'];m=Image.new('L',(I.shape[1],I.shape[0]));ImageDraw.Draw(m).polygon([(x*Q-L['x0'],y*Q-L['y0']) for x,y in P],fill=1);a=nd.gaussian_filter(np.asarray(m).astype(np.float32),soft)[...,None];L['I']=(I*(1-a)+A3(c)*a).astype(np.float32);return L
    def shut(k,L,P,skin,line,lw=3.2): # 目を閉じた絵
        I=L['I'].copy();H,W=I.shape[:2];m=Image.new('L',(W,H));tr=lambda p:(p[0]*Q-L['x0'],p[1]*Q-L['y0']);ImageDraw.Draw(m).polygon([tr(p) for p in P],fill=255);a=nd.gaussian_filter(nd.binary_dilation(np.asarray(m)>0,iterations=3).astype(np.float32),1.2)[...,None];yy=np.mgrid[0:H,0:W][0];y0,y1=min(p[1] for p in P)*Q-L['y0'],max(p[1] for p in P)*Q-L['y0'];sh=(1.1-.25*np.clip((yy-y0)/(y1-y0),0,1))[...,None];I=I*(1-a)+A3(skin)*sh*a
        ln=Image.new('L',(W,H));ImageDraw.Draw(ln).line([tr(p) for p in line],fill=255,width=int(lw*Q),joint='curve');b=nd.gaussian_filter(np.asarray(ln)/255.,.8)[...,None];return dict(L,I=(I*(1-b)+np.array([16,14,22])*b).astype(np.float32))
    # ---- 板(背板・羽) ----
    def plate(k,name,P,L,bone,th,pos,n=None,inset=.72,dens=1.5,mir=True,to=None,c=None,down=0): # P:絵の輪郭 th:厚みの半分(px) pos(x,y)->横位置px
        P=A3(P);c=P.mean(0) if c is None else A3(c);N=len(P);x0,y0=np.floor(P.min(0))-1;x1,y1=np.ceil(P.max(0))+1;w,h=int((x1-x0)*dens)+1,int((y1-y0)*dens)+1;X,Y=np.meshgrid(x0+np.arange(w)/dens,y0+np.arange(h)/dens);tx=k.addtex(k.samp(L,X,Y));In=c+(P-c)*inset;E=np.r_[P,In,In,[c],[c]];off=np.r_[np.zeros(N),np.full(N,th*.8),np.full(N,-th*.8),[th,-th]];V=k.un(E[:,0],E[:,1]+down*ss(c[1],P[:,1].max(),E[:,1]),pos(E[:,0],E[:,1])+off) if to is None else to(E[:,0],E[:,1],off);T=[]
        for i in range(N): j=(i+1)%N;T+=[(i,j,N+i),(j,N+j,N+i),(j,i,2*N+i),(j,2*N+i,2*N+j),(N+i,N+j,3*N),(2*N+j,2*N+i,3*N+1)]
        k.add(name,V,T,(E-[x0,y0])*dens,tx,k.bw(len(V),bone) if not callable(bone) else bone(V),mir=mir)
    # ---- とげ・爪・こぶ ----
    def nubtex(k,b0,b1,tip,L=None,er=2.5): # 絵の中のとげ1本(根元の両はしと先)から、とげ用の絵を作る
        b0,b1,tip=map(A3,(b0,b1,tip));P=[b0,b1,tip];c=(b0+b1)/2;H,W=40,28;u,v=np.meshgrid(np.linspace(-1,1,W),np.linspace(0,1,H));hw=np.sqrt(np.clip(1-v,0.02,1))*.62;p=c+(tip-c)*(.12+.70*v)[...,None]+(b1-b0)/2*(u*hw)[...,None];r=8;x0,y0=np.floor(p.reshape(-1,2).min(0))-r;I=k.A;im=cv2.remap(I,(p[...,0]*Q).astype(np.float32),(p[...,1]*Q).astype(np.float32),cv2.INTER_LINEAR);return k.addtex(np.stack([nd.gaussian_filter(im[...,c_],.6) for c_ in range(3)],2))
    def nub(k,name,at,d,ln,r,tex,bone,up=(0,1,0),kind='cone',n=5,m=7,bend=(0,0,0),mir=True,flat=1.): # at:根元(体の座標) d:向き ln,r:長さと太さ(px)
        d=norm(d);u=norm(np.cross(d,up) if abs(norm(up)@d)<.98 else np.cross(d,(1,0,0)));w=np.cross(u,d);ln,r=ln/k.S,r/k.S;H,W=k.tex[tex].shape[:2];V=[];U=[];t=np.linspace(0,1,n+1);rr={'cone':(1-t)**.80,'dome':np.sqrt(np.clip(1-t**2.2,0,1)),'ball':np.sin(np.arccos(np.clip(1-2*t*.86,-1,1)))+.0}[kind];rr[-1]=max(rr[-1],.02) if kind!='ball' else .02
        for i in range(n+1):
            for j in range(m): a=2*np.pi*j/m;V.append(A3(at)+d*ln*t[i]+A3(bend)*ln*t[i]**2+(u*np.cos(a)+w*np.sin(a)*flat)*r*rr[i]);U.append(((.5+.5*np.sin(a)*.98)*(W-1),t[i]*(H-1)))
        T=[]
        for i in range(n):
            for j in range(m): p,q=i*m+j,i*m+(j+1)%m;T+=[(p,q,p+m),(q,q+m,p+m)]
        V=A3(V);k.add(name,V,T,U,tex,k.bw(len(V),bone),mir=mir)
    # ---- 詰めて書き出す ----
    def build(k,out,AS=2048,AH=1024,art=None,meta={}):
        hs=[t.shape[:2] for t in k.tex];od=sorted(range(len(hs)),key=lambda i:-max(hs[i][0],hs[i][1]*.6))
        def pack(f):
            sky=np.zeros(AS//4,int);pos={}
            for i in od:
                h,w=int(np.ceil(hs[i][0]*f))+12,int(np.ceil(hs[i][1]*f))+12;q=(w+3)//4
                if q>len(sky): return
                mx=np.array([sky[x:x+q].max() for x in range(len(sky)-q+1)]);x=int(mx.argmin());y=int(mx[x])
                if y+h>AH: return
                pos[i]=(x*4+6,y+6);sky[x:x+q]=y+h
            return pos
        f=1.6
        while (pos:=pack(f)) is None: f*=.98
        TEX=np.zeros((AH,AS,3),np.float32);D=np.zeros((AH,AS),bool);sc={}
        for i,t in enumerate(k.tex):
            h,w=t.shape[:2];H2,W2=max(2,int(np.ceil(h*f))),max(2,int(np.ceil(w*f)));r=cv2.resize(t,(W2,H2),interpolation=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC);x,y=pos[i];TEX[y:y+H2,x:x+W2]=r;D[y:y+H2,x:x+W2]=True;sc[i]=((W2-1)/max(w-1,1),(H2-1)/max(h-1,1))
        i=nd.distance_transform_edt(~D,return_distances=False,return_indices=True);TEX=TEX[i[0],i[1]];FO=k.FOw*sc[k.blink][0]/AS
        vb=[];ib=[];grp=[];n=0;LR=np.arange(len(k.B))
        for b,i in k.ID.items():
            if b[-1]=='L': LR[i]=k.ID[b[:-1]+'R']
            if b[-1]=='R': LR[i]=k.ID[b[:-1]+'L']
        for p in k.parts:
            V,T=p['V'],p['T'];sides=(1,-1) if p['mir'] else (1,);AV=np.concatenate([V*[s,1,1] for s in sides]);AT=np.concatenate([T if s>0 else T[:,::-1]+len(V) for s in sides]);g=AV.mean(0) if not p['mir'] else None
            a,b,c=(V[T[:,q]] for q in range(3));cc=V.mean(0);mid=np.abs(V[:,0]).min()<1e-4 and p['name'] in('body','head','jaw','mid');cc=cc*[0,1,1] if mid else cc;fn=np.cross(b-a,c-a);vol=((a+b+c)/3-cc)*fn
            if p['flip'] if p['flip'] is not None else vol.sum()<0: AT=AT[:,::-1]
            uq,iv=np.unique(np.round(AV,5),axis=0,return_inverse=True);iv=iv.reshape(-1);fn=np.cross(AV[AT[:,1]]-AV[AT[:,0]],AV[AT[:,2]]-AV[AT[:,0]]);nn=np.zeros((len(uq),3))
            for q in range(3): np.add.at(nn,iv[AT[:,q]],fn)
            nn=norm(nn)[iv];x,y=pos[p['tex']];s=sc[p['tex']];uv=p['uv']*s+[x+.5,y+.5]
            for si,s_ in enumerate(sides):
                W=p['W'] if s_>0 else p['W'][:,np.argsort(LR)] if False else (p['W'] if s_>0 else p['W'][:,LR]);i4=np.argsort(-W,1)[:,:4];w4=np.take_along_axis(W,i4,1);w4/=w4.sum(1)[:,None];N=len(V);z=np.zeros(N,dtype=[('p','<u2',3),('t','<u2',2),('n','i1',3),('e','u1'),('b','u1',4),('w','u1',4),('_','u2')]);q=slice(si*N,si*N+N);z['p']=np.round((AV[q]+1)/2*65535).clip(0,65535);z['t']=np.round(np.clip(uv/[AS,AH],0,1)*65535);z['n']=np.round(nn[q]*127);z['b']=i4;z['e']=255*p['e'];z['w']=np.round(w4*255);vb.append(z)
            p.get('grp') and grp.append((n,n+len(AV),AT+n));ib.append(AT+n);n+=len(AV)
        vb=np.concatenate(vb);k.weld(vb,grp);ib=np.concatenate(ib).astype('<u2');R=out+'/';open(R+f'models/{k.key}5.dat','wb').write(np.array([n,ib.size],'<u4').tobytes()+vb.tobytes()+ib.tobytes());json.dump(dict(bones=k.B,fo=FO,tris=len(ib),**meta),open(R+f'models/{k.key}5.json','w'),separators=(',',':'));Image.fromarray(TEX.clip(0,255).astype('uint8')).save(R+f'tex/{k.key}5.jpg',quality=90,subsampling=0);print(k.key,'頂点',n,'三角形',len(ib),'密度',round(f,2))
    def weld(k,vb,grp): # 分けて作った皮のつなぎ目で、面の向きをそろえる
        if not grp: return
        I=np.concatenate([np.arange(a,b) for a,b,_ in grp]);T=np.concatenate([t for *_,t in grp]);P=vb['p'].astype(float);_,iv=np.unique(np.round(P/3),axis=0,return_inverse=True);iv=iv.reshape(-1);fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);nn=np.zeros((iv.max()+1,3))
        for q in range(3): np.add.at(nn,iv[T[:,q]],fn)
        vb['n'][I]=np.round(norm(nn)[iv[I]]*127)
    def artout(k,out,views): # 比べるための元の絵。views: 名前→(切り抜く範囲, 中心x, 足もとy)
        o={}
        for n,(b,cx,gy,*sc) in views.items(): c=k.sheet.crop(b);w=Image.new('RGB',c.size,'white');w.paste(c,(0,0),c);w.save(f'{out}/tex/art/{k.key}-{n}.jpg',quality=88);o[n]=[cx-b[0],gy-b[1],round(k.S*(sc[0] if sc else 1),1)]
        return o
def ribmask(k,R,grow=1.5):
    G=k.rings([list(r) for r in R],80,(4,4));P=[tuple(p) for p in G[:,:2]]+[tuple(p) for p in G[::-1,2:4]];im=Image.new('L',(k.W,k.H));d=ImageDraw.Draw(im)
    for a,b in zip(G[:-1],G[1:]): d.polygon([(a[0]*Q,a[1]*Q),(b[0]*Q,b[1]*Q),(b[2]*Q,b[3]*Q),(a[2]*Q,a[3]*Q)],fill=1)
    return nd.binary_dilation(np.asarray(im)>0,iterations=int(grow*Q))&k.al
def nails(k,name,f,b,w,xc,tex,bone,angs,ln=22,r=12,y=None,lean=.35,flat=.55,rim=.95,kind='dome'): # 足のふちに爪を並べる
    c=(f+b)/2;a=(b-f)/2
    for g in angs: s,o=np.sin(np.radians(g)),np.cos(np.radians(g));rad=norm([s,0,o]);at=k.un(c-a*rim*o,(y or k.GY)-.5,xc+w*rim*s);k.nub(name,at,norm([0,1,0]-lean*rad),ln,r,tex,bone,up=rad,kind=kind,flat=flat,n=4,m=8)
def disc(k,F,Bk,C,CB,y0,art_x,r0,rim,phis,validF,validB,bone,th=3.,nr=6,na=26,wave=None,sc=1.,fill=None): # sc:正面の絵から体の大きさへの倍率
    # えりかざり: 正面と背面の絵を、中心からの向きと距離で貼る
    ph=np.radians(np.linspace(0,phis,na+1));rr=np.linspace(0,1,nr+1);R=np.array([np.interp(np.degrees(p),*A3(rim).T) for p in ph]);g=lambda q:r0+(R-r0)*q
    def tex(c,val,sg):
        W,H=520,150;a=np.linspace(0,ph[-1],W);Rm=np.interp(a,ph,R);r=np.linspace(0,1,H)[:,None];rad=r0+(Rm-r0)*r;x=c[0]+sg*np.sin(a)*rad;y=c[1]-np.cos(a)*rad;mp=lambda I:cv2.remap(I,(x*Q).astype(np.float32),(y*Q).astype(np.float32),cv2.INTER_LINEAR);I=mp(k.A);v=mp(val.astype(np.float32))>.95;o=I.copy()
        for i in range(W):
            idx=np.where(v[:,i])[0]
            if len(idx): j=np.searchsorted(idx,np.arange(H)).clip(0,len(idx)-1);s=idx[j];s=np.where(np.arange(H)>idx[-1],idx[-1],s);o[:,i]=I[s,i]
        if fill is not None: # 手前の角などでかくれた所は、地の色でうめる
            last=np.where(v.any(0),H-1-v[::-1].argmax(0),-1);hid=(~v)&(np.arange(H)[:,None]<last[None]);o[hid]=fill
        gc=np.where(v.mean(0)>.3)[0]
        if len(gc):
            for i in np.where(v.mean(0)<=.3)[0]: o[:,i]=o[:,gc[np.abs(gc-i).argmin()]]
        bad=~v;b=np.stack([nd.gaussian_filter(o[...,q],(5,1.2)) for q in range(3)],2);o[bad]=b[bad];return k.addtex(o)
    V=[];U=[];M=nr+1
    for i in range(na+1):
        for j in range(M): rad=r0+(R[i]-r0)*rr[j];X=np.sin(ph[i])*rad*sc;Yf=C[1]-np.cos(ph[i])*rad*sc;V.append((X,Yf-y0));U.append((ph[i]/ph[-1]*519,rr[j]*149))
    V=A3(V);t=np.tile(np.r_[np.ones(nr-1),.75,0.],na+1)*th;T=[(i*M+j,i*M+j+1,(i+1)*M+j) for i in range(na) for j in range(nr)]+[(i*M+j+1,(i+1)*M+j+1,(i+1)*M+j) for i in range(na) for j in range(nr)];ax=art_x(V[:,0],V[:,1])
    for s,tx,n in((-1,tex(C,validF,-1),'frillF'),(1,tex(CB,validB,-1),'frillB')): P=k.un(ax+s*t,V[:,1],V[:,0]);k.add(n,P,T,U,tx,k.bw(len(P),bone),flip='F' if s<0 else 'B')
def fixflip(k): # えりかざりは、前向き・後ろ向きを直接決める
    for p in k.parts:
        if p['flip'] in('F','B'): V,T=p['V'],p['T'];z=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])[:,2].sum();p['flip']=(z<0)==(p['flip']=='F')

def teeth(k,xs,lip,wid,down,tex,bone,ln=8,r=3,fwd=.15):
    for i,x in enumerate(xs): y=np.interp(x,*A3(lip).T);w=np.interp(x,*A3(wid).T);k.nub('tooth',k.un(x,y+(-1.5 if down else 1.5),w),[.02,-1 if down else 1,fwd],ln*(1.25 if i%3==1 else .95),r,tex,bone,up=(0,0,1),n=2,m=4)
def solid(k,a,b): t=np.linspace(0,1,20)[:,None,None];return k.addtex(np.repeat(A3(a)*(1-t)+A3(b)*t,14,1))
def views(L,F,B,T): return dict(left=L,right=None)
OUT='/home/claude/kaseki-horihori'
def finish(k,v,**m): assert len(k.B)<=22,'骨は22本まで';fixflip(k);k.build(OUT,meta=dict(art=dict(k.artout(OUT,v),key=k.key),**m))
# ---- 二足・羽毛・とげの共通部品 ----
def feet(k,ll,fx,C,xs,tex,r=14,ln=32,cr=11,top=33,splay=.32,bend=-.30): # 足の指3本と爪
    g=k.GY-1
    for i,x in enumerate(xs):
        sx=splay*(i-1)
        k.tube('toe',[[fx+40,g-top,fx+42,g,r-1,C+(x-C)*.45],[fx+20,g-top+3,fx+20,g,r,C+(x-C)*.78],[fx+2,g-top+11,fx+1,g,r-1,x]],ll,'footL',cap=(2,5),n=5,m=5)
        k.nub('claw',k.un(fx,g-12,x),[sx,-.12,1],ln,cr,tex,'footL',up=(0,1,0),bend=(0,bend,0),n=5,m=7)
def jawtube(k,JW,jl,x0,dens=2.2,c=(170,72,84)): # 口を開けた絵の下あご
    def jc(a,b,x,i,j): s=k.samp(jl,a,b);q=(ss(2.2,1.2,j)*ss(x0+15,x0,a))[...,None];return s*(1-q)+A3(c)*q
    k.tube('mid',JW,jl,'jaw',n=14,m=9,cap=(3,2),mid=True,color=jc,dens=dens,ey=.8)
def fluff(k,items,col,out=.45,n=2,m=5,flat=.35): # 羽毛: (絵のx,上からの角度,長さ,太さ) を体の表面に寝かせて置く
    t=solid(k,A3(col)*1.0,np.clip(A3(col)*1.10,0,255));cc=(k.G[:,:2]+k.G[:,2:4])/2
    for x,a,ln,r in items:
        i=int(np.clip(np.abs(cc[:,0]-x).argmin(),1,len(cc)-2));g=k.G[i:i+1];cx,cy,X=k.ringpos(g,np.radians([[a]]));p=k.un(cx[0,0],cy[0,0],X[0,0]);ax=k.un(*cc[i+1])-k.un(*cc[i-1]);ax=norm(ax);o=p-k.un(*cc[i]);o=norm(o-ax*(o@ax));k.nub('fluff',p-o*r*.25/k.S,ax+o*out,ln,r,t,k.ride(cc[i,0]),up=o,n=n,m=m,flat=flat,mir=X[0,0]>.5)
def spike(k,name,a,b,la,lb,r,tex,bone,lift=.35,n=6,m=6,mir=True): # aからbへ、上へふくらんで曲がるとげ
    p=k.un(a[0],a[1],la);v=k.un(b[0],b[1],lb)-p;ln=np.linalg.norm(v);d=norm(v/ln+A3([0,lift,0]));k.nub(name,p,d,ln*k.S,r,tex,bone,up=(1,0,0),bend=v/ln-d,n=n,m=m,mir=mir)
def lat(k,x,y): # 胴の表面の横位置
    i=np.abs((k.G[:,0]+k.G[:,2])/2-x).argmin();g=k.G[i];t=((g[1]+g[3])/2-y)/((g[3]-g[1])/2);return g[4]*np.sqrt(max(0.05,1-t*t))
def wing(k,LE,TE,cx,x0,y0,fx,F,hy,no,J,rt,box,th=(0,8,7,2.2,1.6,1.3,.3),droop=16,er=3.5): # つばさ: 真上の絵を貼った、うすい膜
    LE,TE=A3(LE),A3(TE);fl,ft=PchipInterpolator(*LE.T),PchipInterpolator(*TE.T);e=LE[-1,0];X=np.r_[LE[0,0],np.linspace(LE[0,0]+18,e*.95,15),e*.98,e];v=np.array([0,.05,.13,.28,.5,.75,1.]);hy=PchipInterpolator(*A3(hy).T)
    wl=k.layer(k.poly([(cx+a,b) for a,b in LE]+[(cx+a,b) for a,b in TE[::-1]]),er,no=no,nod=1);n,m=len(X),len(v);V=[];U=[];d=1.5;bx,by,bw,bh=box;gx,gy=np.meshgrid(bx+np.arange(int(bw*d))/d,by+np.arange(int(bh*d))/d);tx=k.addtex(k.samp(wl,gx,gy))
    for s in(1,-1):
        for a in X:
            for q,t in zip(v,th): y=fl(a)*(1-q)+ft(a)*q;V.append(k.un(x0+(y-y0)*fx,hy(a)+droop*q*(1-a/600)-s*t*(1-.75*a/e),a*F));U.append(((cx+a-bx)*d,(y-by)*d))
    V=A3(V);N=n*m;T=[]
    for s in(0,1):
        for i in range(n-1):
            for j in range(m-1): p=s*N+i*m+j;t=[(p,p+m,p+1),(p+1,p+m,p+m+1)];T+=t if s==0 else [q[::-1] for q in t]
    for i in range(n-1): p=i*m+m-1;T+=[(p,p+m,N+p),(N+p,p+m,N+p+m)]
    x=V[:,0]*k.S;w0=1-ss(LE[0,0]*F,LE[0,0]*F+42,x);w2=ss(J[0]-40,J[0]+45,x);w3=ss(J[1]-45,J[1]+45,x);r=ss(rt[0],rt[1],k.CX-V[:,2]*k.S);k.add('wing',V,T,U,tx,k.bw(len(V),[('root',w0*r),('chest',w0*(1-r)),('armL',(1-w0)*(1-w2)),('foreL',(1-w0)*w2*(1-w3)),('handL',(1-w0)*w3)]))
