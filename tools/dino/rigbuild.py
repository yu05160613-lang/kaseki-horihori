# 骨の重みを付けて、ゲーム用のデータ(頂点16バイト+番号)に書き出す
import numpy as np,pickle,json,sys
from geom import ss,S,GY,CX
D=pickle.load(open('spino.pkl','rb'));P=D['PART'];AS,AH=D['AS'],D['AH']
pt=lambda x,y,w=0:[w,round((GY-y)/S,4),round((CX-x)/S,4)]
B=[['root',-1,pt(790,440)],['chest',0,pt(650,420)],['neck',1,pt(500,390)],['head',2,pt(385,370)],['jaw',3,pt(330,400)],
['t1',0,pt(860,430)],['t2',5,pt(960,425)],['t3',6,pt(1060,380)],['t4',7,pt(1142,295)],['t5',8,pt(1160,205)]]
for s,n in((1,'L'),(-1,'R')):
    k=len(B);B+=[['thigh'+n,0,pt(785,465,.098*s)],['shin'+n,k,pt(800,560,.100*s)],['foot'+n,k+1,pt(853,690,.110*s)],['arm'+n,1,pt(600,430,.112*s)],['fore'+n,k+3,pt(655,505,.165*s)]]
ID={b[0]:i for i,b in enumerate(B)};BP=np.array([b[2] for b in B])
def seg(p,a,b): a,b=np.array(a),np.array(b);t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1);return np.linalg.norm(p-(a+t[:,None]*(b-a)),axis=1)
tz=[(860,430),(960,425),(1060,380),(1142,295),(1160,205)]
from geom import c as TC # しっぽの中心線
jt=[np.hypot(TC[:,0]-(x-CX)/S,TC[:,1]-(GY-y)/S).argmin()/33 for x,y in tz];print('しっぽの節',np.round(jt,2))
def weights(name,p,s):
    v=p['V'];n=len(v);W=np.zeros((n,len(B)));g=-v[:,2];L='L' if s>0 else 'R'
    def spine(W,g,y):
        a=ss(.09,-.06,g) # 胸
        nk=ss(-.095,-.165,g);hd=ss(-.205,-.245,g+.25*(y-.34));W[:,0]+=(1-a);W[:,1]+=a*(1-nk);W[:,2]+=a*nk*(1-hd);W[:,3]+=a*nk*hd
    def tail(W,t):
        w=np.ones(n);cur=np.zeros((n,6))
        cur[:,0]=1
        for k in range(5): h=ss(jt[k]-.075,jt[k]+.075,t);cur[:,k+1]=cur[:,k]*h;cur[:,k]=cur[:,k]*(1-h)
        return cur
    if name=='tail': c=tail(W,p['ti']);W[:,0]=c[:,0];W[:,5:10]=c[:,1:]
    elif name=='sail': spine(W,np.clip(g,-.10,1),v[:,1]*0+.34)
    elif name=='tongue': W[:,4]=ss(.385,.37,p['O'][:,1]);W[:,3]=1-W[:,4]
    elif name[:5]=='tooth': W[:,3 if int(name[5:]) in(2,4,7,9,10,12,15) else 4]=1
    else:
        spine(W,g,v[:,1]);o=p['O'];ug=-o[:,2];line=.372+(ug+.30)*1.20;sep=np.maximum(0,-ug-.30);jw=ss(.006+sep*.5,-.010+sep*.4,o[:,1]-line)*ss(-.258,-.305,ug);W[:,4]=W[:,3]*jw;W[:,3]*=1-jw
        d=((g[:,None]-TC[None,:,0])**2+(v[:,1][:,None]-TC[None,:,1])**2).argmin(1)/33;c=tail(W,d);r=ss(.12,.17,g)[:,None];r_=W[:,0].copy();W[:,0]=r_*(1-r[:,0])+r_*r[:,0]*c[:,0];W[:,5:10]=(r_[:,None]*r)*c[:,1:]
        wl=np.maximum(p['wl'],ss(.36,.24,o[:,1])*ss(.05,.10,o[:,0])*ss(-.04,.0,ug)*ss(.24,.20,ug)*(1-p['wa']));wa=p['wa'];keep=(1-wl)*(1-wa);W*=keep[:,None]
        y=v[:,1];sh=ss(.205,.150,y);ft=ss(.090,.048,y);W[:,ID['thigh'+L]]=wl*(1-sh);W[:,ID['shin'+L]]=wl*sh*(1-ft);W[:,ID['foot'+L]]=wl*sh*ft
        q=v*[1,1,1];sh_,el,hd_=BP[ID['armL']],BP[ID['foreL']],np.array(pt(520,580,.20));du,df=seg(q,sh_,el),seg(q,el,hd_);f=ss(.62,.38,df/(df+du+1e-9));W[:,ID['arm'+L]]=wa*(1-f);W[:,ID['fore'+L]]=wa*f
    if name=='main': # 面のつながりにそって重みをならす(足や腕の付け根が裂けないように)
        from scipy.sparse import coo_matrix,diags
        uq,iv=np.unique(np.round(v,5),axis=0,return_inverse=True);iv=iv.reshape(-1);t=iv[p['T']];e=np.r_[t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]];e=np.r_[e,e[:,::-1]];A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(uq),)*2).tocsr();A.data[:]=1;A=diags(1/np.maximum(A.sum(1).A1 if hasattr(A.sum(1),'A1') else np.asarray(A.sum(1)).ravel(),1))@A
        U=np.zeros((len(uq),len(B)));U[iv]=W;U0=U.copy();o_=np.zeros((len(uq),3));o_[iv]=p['O'];rate=(.75*ss(-.27,-.24,-o_[:,2])*ss(.045,.09,uq[:,1]))[:,None] # 頭と足先はそのまま
        for _ in range(14): U=U*(1-rate)+(A@U)*rate
        W=U[iv]
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);w/=w.sum(1)[:,None]+1e-9;return i,w
vb=[];ib=[];n=0
for name in ['main','sail','tail','tongue']+[k for k in P if k[:5]=='tooth']:
    for s in(1,-1):
        p=P[name];i,w=weights(name,p,s)
        for c in D['CH']:
            if c['name']!=name: continue
            u=c['u'];v=p['V'][u]*[s,1,1];nn=p['N'][u]*[s,1,1];a=np.zeros(len(u),dtype=[('p','<u2',3),('t','<u2',2),('n','i1',3),('e','u1'),('b','u1',4),('w','u1',4),('_','u2')])
            a['p']=np.round((v+1)/2*65535);a['t']=np.round(np.clip(c['uv']/[AS,AH],0,1)*65535);a['n']=np.round(nn*127);a['b']=i[u];a['e']=255*(c['d']==6);a['w']=np.round(w[u]*255);vb.append(a);ib.append((c['T'] if s>0 else c['T'][:,::-1])+n);n+=len(u)
vb=np.concatenate(vb);ib=np.concatenate(ib).astype('<u2');print('頂点',n,'三角形',len(ib),vb.dtype.itemsize)
out=sys.argv[1] if len(sys.argv)>1 else '.'
open(f'{out}/spino2.dat','wb').write(np.array([n,ib.size],'<u4').tobytes()+vb.tobytes()+ib.tobytes());json.dump(dict(bones=B,fo=D['FO']),open(f'{out}/spino2.json','w'),separators=(',',':'))
