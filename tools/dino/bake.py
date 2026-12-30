import numpy as np,cv2,pickle
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from geom import *
UP='/mnt/user-data/uploads/';H,W=798,1290
def art(f): a=np.asarray(Image.open(UP+f).convert('RGB')).astype(np.float32);return a
A=art('9c384dad-image.jpg');AM=nd.binary_fill_holes(nd.binary_opening(A.min(2)<215));AM=(lambda l:l==1+np.argmax(nd.sum(AM,l,range(1,l.max()+1))))(nd.label(AM)[0])
F=art('8c64cd04-image.jpg');B=art('bf76f4ab-image.jpg');FM=nd.binary_fill_holes(F.min(2)<215);BM=nd.binary_fill_holes(B.min(2)<215)
yy,xx=np.mgrid[0:H,0:W]
def poly(p,s=(H,W)): m=Image.new('L',(s[1],s[0]));ImageDraw.Draw(m).polygon([tuple(q) for q in p],fill=255);return np.asarray(m)>0
lum=lambda a:a@np.array([.3,.59,.11],np.float32)
def extend(I,m,er=8,ink=62,no=None,keep=None): # ふちの黒い線を取りのぞいて、色を外へのばす(輪郭の二重描画と、背景の白の混入を防ぐ)
    dt=nd.distance_transform_edt(m);dk=(lum(I)<ink)&m;l,_=nd.label(dk);k=m&(dt>er*.5)&~nd.binary_dilation(dk&(dt<er+3),iterations=2)
    k0=k.copy()
    if no is not None: k&=~no
    if keep is not None: k&=~nd.binary_dilation(keep,iterations=3)
    d,i=nd.distance_transform_edt(~k,return_indices=True);o=I[i[0],i[1]]
    b=np.stack([nd.gaussian_filter(nd.median_filter(o[...,q],size=7),3) for q in range(3)],2);w=np.clip(d/6,0,1)[...,None];o=o*(1-w)+b*w
    if keep is not None: q=nd.gaussian_filter((nd.binary_dilation(keep,iterations=3)&k0&(~no if no is not None else True)).astype(np.float32),.7)[...,None];o=o*(1-q)+I*q
    return o
def fill(I,bad): i=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);o=I[i[0],i[1]];b=np.stack([nd.gaussian_filter(o[...,q],5) for q in range(3)],2);d=nd.distance_transform_edt(bad);w=np.clip(d/8,0,1)[...,None];return o*(1-w)+b*w
cream=lambda I:(I[...,0]>150)&(I[...,1]>135)&(I[...,0]-I[...,2]>12)&(I[...,0]>=I[...,1]-2)&(I[...,0]-I[...,2]<110)
# ===== 横の絵を部位ごとに分ける =====
SAILB=[(376,279),(400,277),(450,285),(490,305),(527,342),(570,307),(610,292),(645,286),(700,292),(780,318),(850,340),(900,347),(972,336)]
sailM=AM&poly([(370,279),(300,0),(1000,0),(985,335)]+SAILB[::-1])&(xx<975)&~((xx>960)&(yy>335))
ARMP=[(540,440),(548,420),(565,406),(600,402),(625,412),(632,440),(640,458),(662,490),(667,505),(655,525),(640,545),(610,562),(578,580),(562,592),(558,618),(545,640),(515,668),(508,660),(524,630),(522,612),(508,632),(494,642),(475,667),(464,655),(468,622),(490,604),(470,594),(455,602),(445,630),(435,615),(446,588),(468,570),(500,556),(525,544),(560,526),(580,500),(560,490),(545,465)]
LEGP=[(711,500),(712,470),(725,440),(750,422),(785,413),(820,426),(842,452),(851,490),(848,535),(882,573),(888,620),(895,645),(910,680),(942,713),(949,767),(714,763),(743,704),(788,691),(806,665),(806,630),(783,597),(743,562),(719,530)]
armM=AM&poly(ARMP);legM=AM&poly(LEGP)
UL=np.array([(366,449),(400,446),(440,457),(470,480),(500,510),(540,528),(575,537),(640,558),(680,570),(715,576),(775,574),(850,530)],float);under=(xx>366)&(xx<850)&(yy>np.interp(xx,UL[:,0],UL[:,1]))
MOUTH=[(84,482),(108,470),(150,452),(180,436),(215,424),(250,414),(285,406),(312,403),(300,412),(284,432),(262,462),(235,490),(205,515),(175,535),(150,543),(138,540),(131,520),(140,505),(120,505)]
mouth=poly(MOUTH)|(poly([(84,482),(131,480),(170,470),(130,540),(100,520)]))
near2=np.ones((H,W),bool);near=nd.binary_dilation(armM|legM,iterations=22);hide=nd.binary_dilation(armM|legM,iterations=9)|(near&(lum(A)<70)&(yy>470))|nd.binary_dilation(mouth,iterations=3)
dia=cream(A)&(xx>490)&(yy<430)&(yy>190);Lbody=extend(A,AM&~sailM&~under,8,no=hide,keep=dia)
hz=hide&~mouth&(xx>470)&(xx<900)&(yy>395)&(yy<590);src=AM&~sailM&~under&~hide&~nd.binary_dilation(dia,iterations=4)&(lum(A)>75) # 腕と足にかくれた所は、左右の色を横につなぐ
R_=Lbody.copy();got=np.zeros((H,W),bool)
for y_ in range(395,590):
    b_=np.where(hz[y_])[0]
    if not len(b_): continue
    l_,n_=nd.label(hz[y_])
    for q in range(1,n_+1):
        e=np.where(l_==q)[0];L1=np.where(src[y_,max(0,e[0]-40):e[0]])[0];R1=np.where(src[y_,e[-1]+1:e[-1]+41])[0]
        if len(L1) and len(R1): c0=A[y_,max(0,e[0]-40)+L1[-8:]].mean(0);c1=A[y_,e[-1]+1+R1[:8]].mean(0);t=np.linspace(0,1,len(e))[:,None];R_[y_,e]=c0*(1-t)+c1*t;got[y_,e]=True
        elif len(L1) or len(R1): R_[y_,e]=A[y_,max(0,e[0]-40)+L1[-8:]].mean(0) if len(L1) else A[y_,e[-1]+1+R1[:8]].mean(0);got[y_,e]=True
R2=np.stack([nd.gaussian_filter(R_[...,q],(4,2)) for q in range(3)],2);w_=nd.gaussian_filter(got.astype(np.float32),1)[...,None];Lbody=Lbody*(1-w_)+R2*w_
jb=(lum(Lbody)<125)&(xx>120)&(xx<200)&(yy>495)&(yy<575);Lbody=fill(Lbody,nd.binary_dilation(jb,iterations=3))
def limb(m): c=nd.binary_dilation((A.min(2)>120)&(yy>560),iterations=6);return extend(A,m,11 if m is armM else 7,no=c|(near2&m&(A[...,1]>A[...,2])))
Larm,Lleg=limb(armM),limb(legM)
Lsail=extend(A,sailM,8)
yel=(A[...,0]>150)&(A[...,1]>150)&(A[...,2]<150)&(xx<262)&(yy<420);Lny=fill(Lbody,nd.binary_dilation(yel,iterations=6))
# まばたき用: 目を閉じた絵
eyeP=poly([(256,372),(270,362),(297,347),(304,350),(305,368),(298,382),(282,391),(262,387)]);eyeP=nd.binary_dilation(eyeP,iterations=3)
Lshut=Lbody.copy();skin=np.array([52,58,140],np.float32);sh=np.clip((yy-345)/45,0,1)[...,None];al=nd.gaussian_filter(eyeP.astype(np.float32),1.2)[...,None];Lshut=Lshut*(1-al)+(skin*(1.08-.2*sh))*al
ln=Image.new('L',(W*4,H*4));ImageDraw.Draw(ln).line([(x*4,y*4) for x,y in [(258,376),(266,383),(278,386),(291,382),(302,371)]],fill=255,width=15,joint='curve');ln=np.asarray(ln.resize((W,H),Image.LANCZOS)).astype(np.float32)[...,None]/255;Lshut=Lshut*(1-ln)+np.array([14,14,30])*ln
# ===== 正面・背面の絵との対応(元のモデルの座標→絵) =====
def tpsP(P,flip=1): a=np.array([q[:2] for q in P],float);b=np.array([q[2:] for q in P],float);m=a[:,0]>.001;a=np.r_[a,a[m]*[-1,1]];b=np.r_[b,np.c_[1287-b[m][:,0],b[m][:,1]]];return RBFInterpolator(a,b,kernel='thin_plate_spline',smoothing=3e-5)
FP=[(0,.30,643,447),(0,.45,643,295),(0,.178,643,574),(0,.53,643,220),(.016,.352,660,400),(.05,.415,692,338),(.028,.395,672,352),(.076,.47,722,280),(.09,.395,735,345),(.081,.37,729,378),(.051,.29,700,440),(.034,.215,684,522),(.056,.505,695,240),(.125,.42,765,330),(.172,.33,810,425),(.228,.26,868,482),(.26,.20,902,552),(.242,.112,881,650),(.272,.165,916,600),(.195,.112,835,643),(.205,.16,855,590),(.153,.135,785,617),(.145,.165,800,568),(.155,.24,772,500),(.037,.004,680,756),(.165,.003,797,758),(.247,.003,889,755),(.07,.065,715,703),(.155,.065,790,703),(.21,.06,855,703),(.065,.14,712,625),(.06,.17,702,590),(.07,.09,712,672)]
fmap=tpsP(FP)
BP=[(.247,.003,400,747),(.04,.004,617,745),(.155,.25,474,480),(.06,.17,590,590),(.065,.12,582,650),(.17,.12,490,645),(.10,.42,540,300),(0,.47,643,250),(.04,.07,612,700),(.23,.06,420,695)]
bmap=tpsP(BP)
FMe=nd.binary_erosion(FM,iterations=8);BMe=nd.binary_erosion(BM,iterations=8)
fy,fx=np.mgrid[0:F.shape[0],0:F.shape[1]];fclaw=cream(F)&(((fy>545)&(fy<665)&(np.abs(fx-643)>115))|(fy>690));fclaw=nd.binary_opening(fclaw,iterations=2);fcl=nd.binary_dilation(fclaw,iterations=5);sclaw=nd.binary_opening((A.min(2)>120)&legM&(yy>700),iterations=2);sclaw=nd.binary_dilation(sclaw,iterations=4);Sc=extend(A,nd.binary_dilation(nd.binary_erosion(sclaw,iterations=4),iterations=1),2,40);Fc=extend(F,nd.binary_dilation(fclaw,iterations=1),2,40)
Image.fromarray(np.concatenate([np.concatenate([Lbody,Larm],1),np.concatenate([Lleg,Lsail],1),np.concatenate([Lshut,np.pad(np.where(fcl[...,None],Fc,F*.3),((0,0),(0,22),(0,0)))],1)]).clip(0,255).astype('uint8')).resize((1720,1596)).save('layers.png')

# ===== 背びれ: 絵の輪郭から、厚みのある独立した板にする =====
cs,_=cv2.findContours(sailM.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);C=max(cs,key=len)[:,0].astype(float)
bl=np.array(SAILB,float);cen=np.array([690.,470.]);
def rim(th): # 中心からの角度ごとの、いちばん外の点
    a=np.arctan2(cen[1]-C[:,1],C[:,0]-cen[0]);r=np.hypot(C[:,0]-cen[0],cen[1]-C[:,1]);return np.array([r[np.abs(a-t)<.012].max() if (np.abs(a-t)<.012).any() else np.nan for t in th])
TH=np.linspace(np.arctan2(cen[1]-278,378-cen[0]),np.arctan2(cen[1]-334,970-cen[0]),60);rr=rim(TH);rr=np.interp(np.arange(60),np.where(~np.isnan(rr))[0],rr[~np.isnan(rr)])
RL=np.array([0,.30,.55,.76,.92,.985,1.]);TK=np.array([.020,.019,.018,.016,.013,.008,.0]) ;r0=np.array([min(rr[k]*.93,np.interp(cen[0]+np.cos(t)*150,bl[:,0],np.hypot(bl[:,0]-cen[0],cen[1]-bl[:,1]))*.80) for k,t in enumerate(TH)])
sv=[];st=[]
for k in range(60):
    ed=min(1,k/3,(59-k)/3)
    for q in range(7): r=r0[k]+(rr[k]-1.5-r0[k])*RL[q];p=un([(cen[0]+np.cos(TH[k])*r,cen[1]-np.sin(TH[k])*r)])[0];sv.append((TK[q]*(.35+.65*ed)*XS,p[1],-p[0]))
for k in range(59):
    for q in range(6): a=k*7+q;st+=[(a,a+1,a+7),(a+1,a+8,a+7)]
sv=np.array(sv);st=np.array(st);fx_=np.cross(sv[st[:,1]]-sv[st[:,0]],sv[st[:,2]]-sv[st[:,0]])[:,0];st=st if fx_.sum()>0 else st[:,::-1];PART['sail']=dict(V=sv,T=st,O=None)
ed=PART['tail'];fx_=np.cross(ed['V'][ed['T'][:,1]]-ed['V'][ed['T'][:,0]],ed['V'][ed['T'][:,2]]-ed['V'][ed['T'][:,0]])[:,0];PART['tail']['T']=ed['T'] if fx_.sum()>0 else ed['T'][:,::-1]
# ===== 向き =====
def vnorm(V,T): # 同じ位置の点をまとめて、なめらかな向きにする。中心線の上では横を向かない
    u,i=np.unique(np.round(V,5),axis=0,return_inverse=True);i=i.reshape(-1);f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);n=np.zeros((len(u),3))
    for k in range(3): np.add.at(n,i[T[:,k]],f)
    n[u[:,0]<1e-4,0]=0;n/=np.linalg.norm(n,axis=1)[:,None]+1e-12;return n[i]
for p in PART.values(): p['N']=vnorm(p['V'],p['T'])
# ===== 正面・背面から見える面(元のモデルの形で判定) =====
M=PART['main'];OV=M['O'];Fs=1003.
def view(sg): 
    P=np.concatenate([OV,OV*[-1,1,1]]);T=np.concatenate([M['T'],M['T'][:,::-1]+len(OV)]);X=np.c_[(P[:,0]+.32)*Fs,(.60-P[:,1])*Fs,sg*P[:,2]];I,_,Z=raster(X,T,642,602);return Z
ZF,ZB=view(1),view(-1)
def seen(Z,o,sg,tol=.012): x=np.clip(((o[:,0]+.32)*Fs).round().astype(int),0,641);y=np.clip(((.60-o[:,1])*Fs).round().astype(int),0,601);zz=nd.maximum_filter(Z,5)[y,x];return ss(tol*2.2,tol,zz-sg*o[:,2]),zz
def samp(I,x,y): return np.stack([nd.map_coordinates(I[...,q],[y,x],order=1,mode='nearest') for q in range(3)],-1)
def sm1(I,x,y): return nd.map_coordinates(I.astype(np.float32),[y,x],order=1,mode='constant')
CLP=Image.new('L',(642,602))
for q in ([(.290,.170),(.272,.166),(.256,.147),(.236,.100),(.290,.100)],[(.246,.160),(.206,.158),(.186,.120),(.186,.100),(.236,.100),(.236,.128)]): ImageDraw.Draw(CLP).polygon([((a+.32)*Fs,(.60-b)*Fs) for a,b in q],fill=1)
CLP=nd.gaussian_filter(np.asarray(CLP).astype(np.float32),1.2);legI=nd.gaussian_filter(nd.binary_dilation(legM,iterations=2).astype(np.float32),1.5)
def color(name,v,o,n,wa,wl,shut=False):
    P=px(-v[:,2],v[:,1]);x,y=P.T
    if name=='sail': return samp(Lsail,x,y)
    if name=='tail': return samp(Lbody,x,y)
    if name=='tongue': t=np.clip((o[:,2]-.28)/.14,0,1)[:,None];c=np.array([112,34,42])*(1-t)+np.array([188,78,84])*t;return c*(1-.28*ss(.010,.002,o[:,0])[:,None])
    L=Lshut if shut else Lbody;yb=ss(.026,.016,o[:,0])[:,None]*(o[:,1]>.30)[:,None];nh=(-o[:,2]<-.30)[:,None];S0=samp(L,x,y);S0=np.where(nh&(x<262)[:,None],S0*yb+samp(Lny,x,y)*(1-yb),S0);s=S0*(1-wa-wl)[:,None]+samp(Larm,x,y)*wa[:,None]+samp(Lleg,x,y)*wl[:,None];hp=(sm1(legI,x,y)*ss(.05,.08,o[:,0])*ss(.10,.35,n[:,0])*ss(.25,.29,o[:,1])*(1-wa))[:,None];s=s*(1-hp)+samp(A,x,y)*hp
    fp=fmap(o[:,:2]);f=samp(F,*fp.T);vf,zf=seen(ZF,o,1);okf=sm1(FMe,*fp.T)*vf*(lum(f)>45);wf=np.clip(n[:,2],0,1)**3*okf*(1-wa*.25)*(1-(1-wl)*(1-wa)*ss(.30,.275,o[:,1])*ss(.04,.06,o[:,0]))
    head=ss(-.245,-.262,-o[:,2]);wf*=1-head*ss(.18,.45,np.abs(n[:,0]));wf*=1-ss(.045,.030,np.hypot(-o[:,2]+.318,o[:,1]-.42)) # 目は横の絵だけを使う(二重にしない)
    bp=bmap(o[:,:2]);b=samp(B,*bp.T);vb,_=seen(ZB,o,-1);wb=np.clip(-n[:,2]-.25,0,1)**2*sm1(BMe,*bp.T)*vb*(lum(b)>45)*np.maximum(wl,.0)*(o[:,1]<.30)
    ws=np.maximum(np.clip(np.abs(n[:,0]),0,1)**3,.03);c=(s*ws[:,None]+f*wf[:,None]*1.6+b*wb[:,None]*1.6)/(ws+1.6*wf+1.6*wb)[:,None]
    # 口の中
    ug=-o[:,2];line=.372+(ug+.30)*1.20;lip=np.interp(ug,[-.488,-.44,-.40,-.35,-.30],[.296,.317,.34,.365,.372]);mo=head*ss(.055,.047,o[:,0])*np.where(o[:,1]>line+.035,ss(-.25,-.5,n[:,1])*ss(-.30,-.31,ug)*ss(-.472,-.462,ug)*ss(.016,.008,o[:,1]-lip),np.maximum(ss(.25,.5,n[:,1])*ss(.02,.012,o[:,1]-line),ss(-.15,-.4,n[:,0])*ss(.03,.02,o[:,1]-line))*ss(-.415,-.402,ug))
    dp=np.clip((-ug-.29)/.13,0,1)[:,None];c=c*(1-mo[:,None])+(np.array([58,16,24])*(1-dp)+np.array([150,56,60])*dp)*mo[:,None]
    hand=(o[:,1]>.10)*wa;foot=(o[:,1]<.075)*wl;cl=sm1(fcl,*fp.T)*(hand*ss(.10,.07,zf-o[:,2])+foot*ss(.15,.12,zf-o[:,2])*ss(-.6,-.3,n[:,2]));cl=np.maximum(cl,sm1(CLP,(o[:,0]+.32)*Fs,(.60-o[:,1])*Fs)*(wa>.5));cl=ss(.35,.65,cl)[:,None];c=c*(1-cl)+samp(Fc,*fp.T)*cl
    cs=ss(.35,.65,sm1(sclaw,x,y)*foot*ss(.05,.2,n[:,0]))[:,None];ci=(foot>.5)[:,None]*(1-cs)*0;return c*(1-cs)+samp(Sc,x,y)*cs
# ===== UV: 向きごとの面に分けて並べ、色を焼き込む =====
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
AS=2048;AH=1024;DEN=1150.;DIR=np.array([[1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[-1,0,0]],float);AX=[(2,1),(0,1),(0,1),(0,2),(0,2),(2,1)];CH=[]
eyeT=None
for name,p in PART.items():
    V,T=p['V'],p['T'];n=p['N'][T].mean(1);sc=n@DIR.T+np.array([.28,.04,0,0,0,-.05])
    if name in('sail','tail'): sc[:,0]+=9
    E={};nb=[[] for _ in T]
    for i,t in enumerate(T):
        for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): E.setdefault((min(a,b),max(a,b)),[]).append(i)
    pr=[(e[0],e[1]) for e in E.values() if len(e)==2]
    d=sc.argmax(1)
    for a,b in pr: nb[a].append(b);nb[b].append(a)
    for _ in range(6): # 小さな飛び地をなくす
        c=sc.copy()
        for i in range(len(T)):
            for j in nb[i]: c[i,d[j]]+=.22
        d=c.argmax(1)
    if name=='main': cc=p['O'][T].mean(1);ey=(np.hypot(-cc[:,2]+.318,cc[:,1]-.42)<.040)&(p['N'][T].mean(1)[:,0]>.05)&(cc[:,0]>.02);d[ey]=6
    m=np.array([(a,b) for a,b in pr if d[a]==d[b]]);k,l=connected_components(coo_matrix((np.ones(len(m)),(m[:,0],m[:,1])),(len(T),len(T)))) if len(m) else (len(T),np.arange(len(T)))
    for q in range(k): t=np.where(l==q)[0];CH.append(dict(name=name,t=t,d=d[t[0]]))
print('面のまとまり',len(CH),'三角形(半分)',sum(len(p['T']) for p in PART.values()))
for c in CH:
    p=PART[c['name']];t=p['T'][c['t']];u,i=np.unique(t,return_inverse=True);c['u'],c['T']=u,i.reshape(-1,3);d=c['d'];a=AX[0 if d==6 else d];den=DEN*(.30 if c['name'][:5]=='tooth' else .72 if d==5 else 1.6 if d==6 else 1);q=p['V'][u][:,a]*[(-1 if a[0]==2 else 1),-1]*den;c['P']=q-q.min(0)+5;s=np.ceil(c['P'].max(0)+5).astype(int);c['w'],c['h']=int(s[0])*(2 if d==6 else 1),int(s[1]);c['ew']=int(s[0])
ew=max(c['ew'] for c in CH if c['d']==6)
for c in CH:
    if c['d']==6: c['ew']=ew;c['w']=2*ew
def pack(k): # 高いものから順に、すき間につめる
    sky=np.zeros(AS,int)
    for c in sorted(CH,key=lambda c:-max(c['h'],c['w']*.6)):
        w,h=int(c['w']*k)+1,int(c['h']*k)+1
        if w>AS: return False
        mx=nd.maximum_filter1d(sky,w,origin=-((w-1)//2) if w%2 else -(w//2-1)-0)[:AS-w+1] if False else np.array([sky[x:x+w].max() for x in range(0,AS-w+1,4)]);x=int(mx.argmin())*4;y=int(mx.min())
        if y+h>AH: return False
        c['x'],c['y']=x,y;sky[x:x+w]=y+h
    return True
k=1.25
while not pack(k): k*=.985
print('絵の密度',round(k,3))
TEX=np.zeros((AH,AS,3),np.float32);DONE=np.zeros((AH,AS),bool);tc=np.array([238,226,190.])
for c in CH:
    p=PART[c['name']];u=c['u'];Q=c['P']*k+[c['x'],c['y']];c['uv']=Q
    for shut in ([0,1] if c['d']==6 else [0]):
        X=np.c_[Q-[c['x'],c['y']],np.zeros(len(Q))];w,h=int(c['ew']*k)+1,int(c['h']*k)+1;I,Bc,_=raster(X,c['T'],w,h);g=I>=0
        if not g.any(): continue
        # 三角形の外も少しのばして、つぎ目に下地が出ないようにする
        t=c['T'][I[g]];b=Bc[g];at=lambda a:(a[u][t]*b[...,None]).sum(1);v=at(p['V']);n=at(p['N']);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
        if c['name'][:5]=='tooth': y0,y1=p['V'][:,1].min(),p['V'][:,1].max();up=int(c['name'][5:]) in(3,5,6,8,13,14,16);r=(v[:,1]-y0)/(y1-y0);r=r if up else 1-r;col=tc*(.80+.24*r)[:,None]
        else: o=at(p['O']) if p['O'] is not None else v;wa=(p['wa'][u][t]*b).sum(1) if 'wa' in p else np.zeros(len(v));wl=(p['wl'][u][t]*b).sum(1) if 'wl' in p else wa*0;col=color(c['name'],v,o,n,wa,wl,bool(shut))
        Y,Xx=np.where(g);x0=c['x']+int(shut*c['ew']*k);TEX[c['y']+Y,x0+Xx]=col;DONE[c['y']+Y,x0+Xx]=True
        if c['d']==6 and shut: FO=int(c['ew']*k)
i=nd.distance_transform_edt(~DONE,return_distances=False,return_indices=True);TEX=TEX[i[0],i[1]]
Image.fromarray(TEX.clip(0,255).astype('uint8')).save('spino_tex.png');pickle.dump(dict(PART=PART,CH=CH,FO=FO/AS,AS=AS,AH=AH),open('spino.pkl','wb'));print('まばたきのずらし',FO)
