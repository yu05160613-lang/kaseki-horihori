import heapq,pickle
def decimate(V,T,target): # 誤差の小さい辺から縮める(QEM)
    V=[v.copy() for v in V];T=[list(t) for t in T];Q=np.zeros((len(V),4,4));A=np.array(V)
    fn=np.cross(A[[t[1] for t in T]]-A[[t[0] for t in T]],A[[t[2] for t in T]]-A[[t[0] for t in T]]);ar=np.linalg.norm(fn,axis=1)+1e-12;pn=np.c_[fn/ar[:,None],-(fn/ar[:,None]*A[[t[0] for t in T]]).sum(1)];K=pn[:,:,None]*pn[:,None,:]*(ar[:,None,None]/2)
    ta=np.array(T)
    for k in range(3): np.add.at(Q,ta[:,k],K)
    vt=[set() for _ in V]
    for i,t in enumerate(T):
        for v in t: vt[v].add(i)
    ver=[0]*len(V);alive=len(T);H=[];eye=np.eye(3)
    def push(a,b):
        q=Q[a]+Q[b];M=q[:3,:3]+eye*.02*(q[0,0]+q[1,1]+q[2,2]+1e-6);mid=(V[a]+V[b])/2
        x=np.linalg.solve(M,-q[:3,3]+eye@mid*.02*(q[0,0]+q[1,1]+q[2,2]+1e-6));h=np.append(x,1);d=V[a]-V[b];heapq.heappush(H,(float(h@q@h)+1e-3*float(d@d),a,b,ver[a],ver[b],tuple(x)))
    E=np.unique(np.sort(np.r_[ta[:,[0,1]],ta[:,[1,2]],ta[:,[2,0]]],1),axis=0)
    for a,b in E: push(int(a),int(b))
    while alive>target and H:
        c,a,b,va,vb,x=heapq.heappop(H)
        if ver[a]!=va or ver[b]!=vb or va<0 or vb<0: continue
        sh=vt[a]&vt[b]
        na={v for i in vt[a] for v in T[i]};nb={v for i in vt[b] for v in T[i]}
        if len(sh)!=2 or len(na&nb)!=4: continue
        x=np.array(x);ok=True
        for w,o in((a,b),(b,a)):
            for i in vt[w]-sh:
                P=[V[v] for v in T[i]];e1=P[1]-P[0];e2=P[2]-P[0];n0=(e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0])
                P=[x if v==w else V[v] for v in T[i]];e1=P[1]-P[0];e2=P[2]-P[0];n1=(e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0])
                d=n0[0]*n1[0]+n0[1]*n1[1]+n0[2]*n1[2]
                if d<=0 or d*d<.12*(n0[0]**2+n0[1]**2+n0[2]**2)*(n1[0]**2+n1[1]**2+n1[2]**2): ok=False;break
            if not ok: break
        if not ok: continue
        for i in sh:
            for v in T[i]: vt[v].discard(i)
            T[i]=None;alive-=1
        for i in list(vt[b]): T[i][T[i].index(b)]=a;vt[a].add(i)
        vt[b]=set();ver[b]=-1;ver[a]+=1;V[a]=x;Q[a]=Q[a]+Q[b]
        for v in {v for i in vt[a] for v in T[i]}-{a}: push(a,v)
    T=np.array([t for t in T if t]);u,inv=np.unique(T,return_inverse=True);return np.array([V[i] for i in u]),inv.reshape(-1,3)
from multiprocessing import Pool
def job(a): return decimate(*a)
RAT={'cow':.45,'knot':.5,'collar':.4,'jacket':.32,'waist':.35,'buckle':.5,'hips':.3,'pants':.34,'face':.22,'hair':.42,'tail':.40,'torso':.30,'boot':.42,'hand':.50,'pin':.9,'lock':.5,'pouch':.35,'shorts':.35,'leg':.32,'sock':.45,'arm':.32,'sleeve':.42}
def rat(n):
    for k in sorted(RAT,key=len,reverse=True):
        if n.startswith(k): return RAT[k]
    return .4
with Pool() as po: res=po.map(job,[(p['V'],p['T'],int(len(p['T'])*rat(p['name']))) for p in PARTS],chunksize=1)
from scipy.spatial import cKDTree
for p,(v,t) in zip(PARTS,res):
    d,i=cKDTree(p['V']).query(v,k=3);n=p['N'][i].mean(1);p['N']=n/(np.linalg.norm(n,axis=1)[:,None]+1e-9);p['V'],p['T']=v,t
print('軽量化後',sum(len(p['T']) for p in PARTS));pickle.dump(PARTS,open('/tmp/work/parts.pkl','wb')) if False else None
# ===== UV: 向きごとに平面へ置き、混ぜた色を焼き込む =====
AS=2048;TW,TH_=222,326;FY=AS-TH_
CH=[]
for pi,p in enumerate(PARTS):
    V,T,N=p['V'],p['T'],p['N'];fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-9;nz=fn[:,2];nx=fn[:,0]
    if p['face']: d=np.where(nz>.02,0,np.where(np.abs(nx)>-nz,np.where(nx>0,2,3),1))
    else: d=np.where(np.abs(nz)*1.15>=np.abs(nx),np.where(nz>0,0,1),np.where(nx>0,2,3))
    for k in range(4):
        t=np.where(d==k)[0]
        if len(t)==0: continue
        a=V[T[t]];uv=a[...,[0,1]] if k<2 else a[...,[2,1]];dep=a[...,2]*(1 if k==0 else -1) if k<2 else a[...,0]*(1 if k==2 else -1)
        n_=p['name'];uv=uv*((.72 if n_[:4]=='tail' else .72 if n_[:3] in('leg','arm') else .85 if n_ in('jacket','hips') and k else 1.)*(.85 if k==1 and n_!='hair' else 1.))
        lo=np.floor(uv.reshape(-1,2).min(0))-3;hi=np.ceil(uv.reshape(-1,2).max(0))+4;CH.append(dict(p=pi,k=k,t=t,uv=uv,dep=dep,lo=lo,wh=(hi-lo).astype(int)))
ATL=np.zeros((AS,AS,3))+np.array((250,150,115.));cx=cy=ch=X0=0
SCL=1.0
for c in sorted([c for c in CH if not(PARTS[c['p']]['face'] and c['k']==0)],key=lambda c:-c['wh'][1]):
    w,h=c['wh']
    if cx+w>AS: cx=X0;cy+=ch;ch=0
    if X0==0 and cy+h>FY: X0=2*TW;cx,cy,ch=X0,FY,0
    assert cy+h<=(FY if X0==0 else AS),('atlas',cy,h)
    c['o']=(cx,cy);cx+=w;ch=max(ch,h)
print('アトラス使用',cy+ch,'/',FY)
def raster(c): # 各テクセルの3次元の位置と向き
    p=PARTS[c['p']];w,h=c['wh'];zb=np.full((h,w),-1e9);pos=np.zeros((h,w,3));nor=np.zeros((h,w,3));V,N=p['V'],p['N'];uv=c['uv']-c['lo']
    for j,ti in enumerate(c['t']):
        a=uv[j];x0,y0=np.floor(a.min(0)).astype(int);x1,y1=np.ceil(a.max(0)).astype(int)+1;x0=max(x0,0);y0=max(y0,0)
        X,Y=np.meshgrid(np.arange(x0,min(x1,w)),np.arange(y0,min(y1,h)));e=(a[1,0]-a[0,0])*(a[2,1]-a[0,1])-(a[2,0]-a[0,0])*(a[1,1]-a[0,1])
        if abs(e)<1e-6: continue
        b1=((X-a[0,0])*(a[2,1]-a[0,1])-(a[2,0]-a[0,0])*(Y-a[0,1]))/e;b2=((a[1,0]-a[0,0])*(Y-a[0,1])-(X-a[0,0])*(a[1,1]-a[0,1]))/e;b0=1-b1-b2;m=(b0>-.02)&(b1>-.02)&(b2>-.02)
        if not m.any(): continue
        dz=b0*c['dep'][j,0]+b1*c['dep'][j,1]+b2*c['dep'][j,2];m&=dz>zb[Y,X];yy_,xx_=Y[m],X[m];zb[yy_,xx_]=dz[m];B=np.c_[b0[m],b1[m],b2[m]];pos[yy_,xx_]=B@V[p['T'][ti]];nor[yy_,xx_]=B@N[p['T'][ti]]
    return zb>-1e8,pos,nor
def bake(c,imgF=None):
    p=PARTS[c['p']];ok,pos,nor=c.get('r') or raster(c);c['r']=(ok,pos,nor);nn=nor[ok];nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9;out=np.zeros(ok.shape+(3,));out[ok]=color(p,pos[ok],nn,imgF);i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);return out[i[0],i[1]]
for c in CH:
    if 'o' in c: x,y=c['o'];w,h=c['wh'];ATL[y:y+h,x:x+w]=bake(c,fb if PARTS[c['p']]['face'] else None)
exec(open('/tmp/work/hero/faces.py').read())
fc=[c for c in CH if PARTS[c['p']]['face'] and c['k']==0][0];fc['uv0']=fc['lo'].copy();w,h=fc['wh'];print('顔タイル',fc['wh'],fc['lo']);assert w<=TW and h<=TH_
for i,im in enumerate(FACES_):
    x,y=i*TW,FY;b=bake(fc,im);ATL[y:y+TH_,x:x+TW]=b[np.clip(np.arange(TH_),0,h-1)][:,np.clip(np.arange(TW),0,w-1)]
fc['o']=(0,FY)
SC=.80/(1517-94)*1.03;rec=[]
for c in CH:
    p=PARTS[c['p']];V=p['post'](p['V']) if p['post'] else p['V']+np.array([0,0,p.get('dz',0)]);N=p['N'] if not p['post'] else (lambda q:q/np.linalg.norm(q,axis=1)[:,None])(p['post'](p['V']+p['N'])-V)
    T=p['T'][c['t']][:,::-1];W=np.c_[(V[:,0]-512)*SC,(1492-V[:,1])*SC,V[:,2]*SC];uv=(c['uv'][:,::-1]-c['lo']+np.array(c['o'])+.5)/AS;f=T.ravel()
    r=np.zeros(len(f),dtype=[('p','<u2',3),('uv','<u2',2),('n','i1',3),('id','u1'),('_','u1',2)]);r['p']=np.round((W[f]+1)/2*65535);r['uv']=np.round(uv.reshape(-1,2)*65535);r['n']=np.round(N[f]*np.array([1,-1,1])*127);r['id']=p['pid'] if not(p['face'] and c['k']!=0) else 3;rec.append(r)
rec=np.concatenate(rec);G='/home/claude/kaseki-horihori/';rec.tofile(G+'models/hero.dat');Image.fromarray(np.clip(ATL,0,255).astype('uint8')).save(G+'tex/hero.jpg',quality=92,subsampling=0);Image.fromarray(np.clip(ATL,0,255).astype('uint8')).resize((1024,1024)).save('/tmp/work/hero/atm.png');print('bytes',rec.nbytes,'tris',len(rec)//3,'SC',SC,'tile',TW/AS,TH_/AS)
