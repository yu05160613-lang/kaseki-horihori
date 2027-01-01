# 口の共通部品: 上下のくちびるの線で頭を切り分け、歯ぐき・立体の歯・舌を入れる
from kit import *
def maw(k,R,L,chain,kh,U,D,C,shutL=None,top=None,hd=2.3,n=52,m=14,ex=.92,ey=.95,dens=1.6,wd=.045,mu=13,ml=7,step=8.5,tl=(.92,.72),gum=.80,tooth=((226,212,184),(255,250,236)),tongue=(206,104,114),out=0):
    U,D=A3(U),A3(D);xc,yc=C;G=k.rings(R,n,(5,3),4);c=(G[:,:2]+G[:,2:4])/2;sg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];sg/=sg[-1];h=int(np.argmax(c[:,0]>kh));k.G=G;NG=len(G)
    ring=lambda f:np.stack([np.interp(f,np.arange(NG),G[:,a]) for a in range(6)],1);fine=np.linspace(0,np.pi,1441)
    uy=lambda x:np.interp(x,*U.T);dy=lambda x:np.interp(x,*D.T)
    F=np.linspace(0,h+1,1200);gF=ring(F);fx,fy,_=k.ringpos(gF,np.tile(fine,(len(F),1)),ex,ey)
    cf=np.array([np.interp(yc,fy[i],fx[i]) if fy[i,0]<yc<fy[i,-1] else -1e3 for i in range(len(F))]);fc=F[int(np.argmax(cf>=xc))];ok=fx[:,-1]<xc
    fU=F[int(np.argmax(fy[:,-1]>uy(fx[:,-1])))];fD=F[int(np.argmax(fy[:,-1]>dy(fx[:,-1])+1))]
    ff=np.r_[np.linspace(0,fU,5)[:-1],np.linspace(fU,fD,5)[:-1],fD+(fc-fD)*np.linspace(0,1,19)**1.15,np.linspace(fc,h+1,10)[1:]];ic=4+4+18;N=len(ff);Gh=ring(ff)
    gx,gy,_=k.ringpos(Gh,np.tile(fine,(N,1)),ex,ey);tc=fine[int(np.argmax(gy[ic]>=yc))]
    def cut(f,i0):
        t=np.full(N,np.pi)
        for i in range(N):
            if i<=i0: continue
            if i>=ic: t[i]=tc;continue
            b=gy[i]>f(gx[i]);t[i]=fine[b.argmax()] if b.any() else np.pi
        return t
    tu=cut(uy,4);td=np.maximum(cut(dy,8),tu)
    W0=k.chain(chain,wd)(G,sg);k.WB=W0;k.tm=tu;base=lambda I:sum(np.interp(I,np.arange(NG),w)[:,None]*k.bw(1,b) for b,w in W0)
    de=lambda x:np.where(x<xc,dy(x),yc-.1*(x-xc))
    def jw(x,y,low):
        A=ss(xc+34,xc-22,x);V=ss(-12,8,y-de(x));return A*np.maximum(V,ss(xc,xc-22,x)) if low else A*V*ss(xc-14,xc,x)
    def weights(x,y,low,M):
        w=jw(x,y,low).reshape(-1,1);B=np.repeat(base(ff),M,0);J=k.bw(1,'jaw');return B*(1-w)+J*w
    def T_(N,m,cap=99,rim=99): M=m+1;return [t for i in range(N-1) for j in range(m) if not(j>=rim and i>=cap) for t in((i*M+j,i*M+j+1,(i+1)*M+j),(i*M+j+1,(i+1)*M+j+1,(i+1)*M+j))]
    def tcol(i,j_):
        def g(a,b,x,i0,j0):
            s=k.samp(L_,a,b)
            if top is None: return s
            gi=i(i0);w=np.maximum(np.interp(gi,np.arange(NG),G[:,4]),1);cxm=np.interp(gi,np.arange(NG),G[:,0]);tx=np.interp(cxm,*A3(top['mx']).T);hw=np.interp(tx,*A3(top['hw']).T);t=k.samp(top['L'],tx,top['cy']-np.abs(x)/w*hw);al=ss(top['th'][1],top['th'][0],j_(i0,j0))[...,None]*(ss(*top['fade'],cxm)[...,None] if 'fade' in top else 1);return s*(1-al)+t*al
        return g
    # 首から後ろ
    L_=L;Gb=G[h:];cx,cy,x=k.ringpos(Gb,np.tile(np.linspace(0,np.pi,m+1),(len(Gb),1)),ex,ey);im,uv=k.strip(cx,cy,x,tcol(lambda i:np.clip(i+h,0,NG-1),lambda i,j:j/m),dens);k.add('body',k.un(cx,cy,x).reshape(-1,3),T_(len(Gb),m),uv.reshape(-1,2),k.addtex(im),sum(np.repeat(w[h:],m+1)[:,None]*k.bw(1,b) for b,w in W0));k.parts[-1]['grp']=1
    mid=lambda x:(uy(x)+dy(x))/2
    def skin(low):
        mm=ml if low else mu;r=np.linspace(0,1,mm+1)[None];t=(td if low else tu)[:,None];th=t*r if not low else np.pi-(np.pi-t)*r;cx,cy,x=k.ringpos(Gh,th,ex,ey);X0,Y0,W=cx[:,-1:],cy[:,-1:],x[:,-1:];h_=np.clip(dy(X0)-uy(X0),0,99)/2*(W>.5);h_[ic:]=0;s=-1 if low else 1
        px=[(.5+.5*gum,.0),(gum,.25),(gum*.94,1.05),(gum*.5,1.05),(0,1.05)];r0=8 if low else 4;fr=X0[r0,0];bk=X0+11*ss(fr+30,fr,X0)*(W>.5)*(np.arange(N)[:,None]<ic)
        CX=np.concatenate([cx]+[X0+(bk-X0)*min(1,(1-q)/(1-gum)) for q,_ in px],1);CY=np.concatenate([cy]+[Y0+s*h_*v for _,v in px],1);X=np.concatenate([x]+[W*q for q,_ in px],1);return mm,CX,CY,X
    ink=A3((20,16,24));gA,gB,gC=A3((96,30,42)),A3((168,72,84)),A3((84,22,34))
    def col(low,LL):
        mm=ml if low else mu;tt=td if low else tu
        def g(a,b,x,i,j):
            nonlocal L_
            L_=LL;t=np.interp(i,np.arange(N),tt);s=tcol(lambda i:np.interp(i,np.arange(N),ff),lambda i,j:np.clip(j/mm,0,1)*np.interp(i,np.arange(N),tt)/np.pi)(a,b,x,i,j) if not low else k.samp(LL,a,b)
            d=(b-dy(a)) if low else (uy(a)-b);e=(ss(2.6,1.3,d)*(i<ic+.2)*ss(-.5,.5,j-mm*.45))[...,None];s=s*(1-e)+ink*e
            q=(j-mm)/5;inn=np.where(q[...,None]<.45,gA*(1-np.clip(q*2.2,0,1))[...,None]+gB*np.clip(q*2.2,0,1)[...,None],gB*(1-np.clip(q*2-.9,0,1))[...,None]+gC*np.clip(q*2-.9,0,1)[...,None]);return np.where(((j>mm+.03)&(i<ic+.05))[...,None],inn,s)
        return g
    for low in(0,1):
        mm,CX,CY,X=skin(low);M=CX.shape[1];im,uv=k.strip(CX,CY,X,col(low,L),hd)
        if not low: im2,_=k.strip(CX,CY,X,col(0,shutL or L),hd);k.FOw=im.shape[1]+4;tx=k.addtex(np.concatenate([im,im[:,-1:].repeat(4,1),im2],1));k.blink=tx
        else: tx=k.addtex(im)
        wy=CY.copy();wx=CX.copy();wy[:,mm+1:]=CY[:,mm:mm+1];i0=8 if low else 0
        V=k.un(CX,CY,X);T=[t for t in T_(N,M-1,ic,mm) if min(t)>=i0*M];k.add('jaw' if low else 'head',V.reshape(-1,3),T,uv.reshape(-1,2),tx,weights(wx,wy,low,M),e=0 if low else 1);k.parts[-1]['grp']=1
        # 歯: くちびるの線にそって、口先の真ん中から口角まで並べる
        s0=4 if not low else 8;P=np.stack([CX[s0:ic+1,mm],CY[s0:ic+1,mm],X[s0:ic+1,mm]],1);al=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];at=lambda s:np.array([np.interp(s,al,P[:,q]) for q in range(3)])
        wt=k._wt if hasattr(k,'_wt') else solid(k,*tooth);k._wt=wt;s=step*(.5 if not low else .55);sgn=1 if low else -1
        while step and s<al[-1]-step*.9:
            p=at(s);f=ss(al[-1],al[-1]*.45,s);sz=step*(.62+.38*f);d_=at(min(s+2,al[-1]))-at(max(s-2,0));d_=d_/(np.linalg.norm(d_)+1e-9);tn=np.array([d_[2],0,-d_[0]]) # 体の座標 (横,高さ,前)
            o=norm(np.array([-tn[2],0,tn[0]]));o=o if o[0]*1+(.01 if s<step else 0)>0 or s<step else -o
            if s<step: o=norm(np.array([.25,0,1.]))
            bh=max(dy(p[0])-uy(p[0]),3);ln=np.clip(bh*(tl[1] if low else tl[0])*(.9+.18*(int(s/step)%2)),sz*.75,sz*2.1);io=(3.2 if low else 1.2)-out
            a=k.un(p[0],p[1]+(2 if low else -2),max(p[2],0))-o*[1,1,1]*(io/k.S);a[0]=max(a[0],sz*.5/k.S if s<step else a[0]);k.nub('tooth',a,norm(np.array([-o[0]*.10,sgn,-o[2]*.10])),ln+2,sz*.56,wt,'jaw' if low else 'head',up=tuple(o),n=3,m=6,flat=.55);s+=sz
    if tongue:
        xs=np.linspace(D[0,0]+12,xc+2,6);wd_=np.interp(xs,Gh[:ic+1,0],Gh[:ic+1,4]);TR=[[x,mid(x)-1-2*np.sin(np.pi*min(i/4,1)),x+3,dy(x)+2,max(w*g,4)] for i,(x,w,g) in enumerate(zip(xs,wd_,(.28,.42,.48,.48,.46,.40)))];tc_=lambda a,b,x,i,j:A3(tongue)*(1-.22*np.exp(-(x/2.2)**2))[...,None];k.tube('mid',TR,None,'jaw',n=8,m=5,cap=(6,.6),mid=True,color=tc_,dens=1)
    return G
