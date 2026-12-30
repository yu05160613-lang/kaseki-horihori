# スピノ: 作者のモデル(GLB)を、作者の横向きの絵の輪郭に合わせて変形する。左右対称にして、右半分だけを作る
import numpy as np
from scipy.interpolate import RBFInterpolator
from ras import raster
S=1149.;GY=765.;CX=643.5      # 絵の1149px = 1、足もとの線、体の中心の横位置
def px(g,y): return np.c_[CX+g*S,GY-y*S]
def un(p): p=np.asarray(p,float);return np.c_[(p[:,0]-CX)/S,(GY-p[:,1])/S]
def tps(P,sm=1e-5): a=np.array([q[:2] for q in P],float);b=un([q[2:] for q in P]);f=RBFInterpolator(a,b-a,kernel='thin_plate_spline',smoothing=sm);return lambda x:x+f(x)
BODY=[(-.499,.308,69,460),(-.488,.296,82,480),(-.455,.362,138,407),(-.42,.375,155,404),(-.385,.42,200,355),(-.345,.452,248,313),(-.27,.51,268,300),(-.232,.527,297,283),(-.207,.505,345,284),
(-.36,.395,240,376),(-.257,.472,356,306),(-.318,.42,272,372),(-.25,.435,372,340),(-.245,.385,383,390),(-.30,.372,305,410),(-.35,.365,250,414),(-.40,.34,180,434),(-.44,.317,120,466),
(-.44,.20,129,545),(-.425,.18,153,566),(-.36,.235,240,520),(-.30,.293,322,470),(-.25,.318,364,447),(-.34,.32,275,450),(-.385,.25,205,505),
(-.19,.531,400,278),(-.15,.52,452,286),(-.12,.49,500,318),(-.10,.452,527,342),(-.07,.468,570,307),(-.01,.478,645,287),(.04,.468,705,293),(.10,.435,780,319),(.16,.42,850,340),(.24,.412,950,347),
(-.22,.334,405,444),(-.18,.318,450,462),(-.145,.28,500,508),(-.10,.255,575,535),(-.055,.24,640,556),(-.01,.22,700,573),(.13,.245,850,528),(.20,.262,930,505),(.05,.23,770,560)]
body=tps(BODY)
def anc(L): return [(a,b,*px(*body(np.array([[a,b]],float))[0])[0]) for a,b in L]
ARM=[(-.11,.31,552,478),(-.063,.262,664,503),(-.07,.25,655,522),(-.065,.32,640,452),(-.15,.272,562,527),(-.20,.225,510,551),(-.265,.168,467,577),(-.105,.222,640,550),(-.165,.21,575,580),(-.185,.18,556,597),(-.242,.112,442,626),(-.205,.108,475,663),(-.243,.147,482,604),(-.225,.162,490,612),(-.20,.148,507,632),(-.235,.135,470,625)]+anc([(-.10,.40),(-.13,.40),(-.06,.40),(-.10,.44)])
arm=tps(ARM,2e-4)
LEG=[(0,.28,712,490),(.005,.222,722,540),(.05,.18,772,582),(.09,.15,806,625),(.095,.115,808,655),(.085,.09,795,690),(.04,.07,755,701),(-.008,.003,716,760),(.03,.06,752,712),(.065,.004,802,765),(.095,.062,825,710),(.20,.01,944,763),(.165,.068,905,708),(.21,.04,944,732),(.185,.10,908,678),(.18,.14,893,640),(.17,.185,881,585),(.125,.225,846,545),(.12,.32,848,468)]+anc([(.03,.38),(.08,.38),(0,.36),(.13,.36),(-.03,.33)])
leg=tps(LEG,2e-5)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
d=np.load('spino_raw.npz');V0,T0=d['V'],d['T']
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
nc,lab=connected_components(coo_matrix((np.ones(len(T0)*2),(np.r_[T0[:,0],T0[:,1]],np.r_[T0[:,1],T0[:,2]])),(len(V0),len(V0))))
def clip(V,T,val): # val>=0 の側だけ残す
    V=list(map(tuple,V));val=list(val);out=[];mem={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in mem: t=val[a]/(val[a]-val[b]);mem[k]=len(V);V.append(tuple(np.array(V[a])*(1-t)+np.array(V[b])*t));val.append(0.)
        return mem[k]
    for t in T:
        s=[val[i]>=0 for i in t];k=sum(s)
        if k==3: out.append(tuple(t))
        elif k: 
            r=s.index(k==1);a,b,c=t[r],t[(r+1)%3],t[(r+2)%3];p,q=cut(a,b),cut(a,c)
            if k==1: out.append((a,p,q))
            else: out+= [(p,b,c),(p,c,q)]
    V=np.array(V);T=np.array(out);u,inv=np.unique(T,return_inverse=True);return V[u],inv.reshape(-1,3)
def half(ids,xs=-1): # x<0側を取り出してx>0に裏返す
    m=np.isin(lab[T0[:,0]],ids);u,inv=np.unique(T0[m],return_inverse=True);V=V0[u].copy();T=inv.reshape(-1,3)
    mid=.004*ss(-.12,.25,V[:,2]);V[:,0]-=mid;V,T=clip(V,T,xs*V[:,0]) if len(ids)>1 or ids[0] in(0,11) else (V,T);V[:,0]*=xs;return V,(T[:,::-1] if xs<0 else T)
PART={}
V,T=half([0]);V,T=clip(V,T,V[:,2]+.235) # しっぽは絵から作り直す
g=-V[:,2];y=V[:,1];x=V[:,0];G=np.c_[g,y]
wa=ss(.385,.33,y)*(lambda q:ss(.075,.11,x)*q+ss(.112,.138,x)*(1-q))(ss(.295,.325,y))*ss(-.30,-.285,g)*ss(-.035,-.055,g);wl=ss(.34,.27,y)*ss(-.04,-.01,g)*np.maximum(ss(.02,.07,x),ss(.215,.20,y))
wh=ss(-.24,-.26,g)*0
Q=body(G)*(1-wa-wl)[:,None]+arm(G)*wa[:,None]+leg(G)*wl[:,None]
XS=.865
PART['main']=dict(V=np.c_[x*XS,Q[:,1],-Q[:,0]],T=T,O=V,wa=wa,wl=wl)
teeth=[i for i in range(nc) if 2<=i<17 and i!=11 and V0[lab==i][:,0].max()<.004]
print('歯',teeth)
for i in teeth:
    V,T=half([i]);Q=body(np.c_[-V[:,2],V[:,1]]);PART[f'tooth{i}']=dict(V=np.c_[V[:,0]*XS,Q[:,1],-Q[:,0]],T=T,O=V)
V,T=half([11]);Q=body(np.c_[-V[:,2],V[:,1]]);PART['tongue']=dict(V=np.c_[V[:,0]*XS,Q[:,1],-Q[:,0]],T=T,O=V)
# ===== しっぽ: 絵の上下の線にそった筒 =====
UPR=[(770,335),(850,341),(900,347),(950,347),(1010,328),(1060,303),(1093,278),(1104,248),(1098,212),(1078,183),(1045,160),(1015,145)];LOR=[(765,548),(850,528),(890,516),(938,503),(1040,468),(1112,424),(1172,358),(1212,268),(1215,190),(1185,137),(1112,112),(1045,117)]
from scipy.interpolate import CubicSpline
a,b=un(UPR),un(LOR);k=np.arange(len(a));t=np.linspace(0,len(a)-1,34);A=CubicSpline(k,a)(t);B=CubicSpline(k,b)(t);c=(A+B)/2;h=np.linalg.norm(A-B,axis=1)/2;up=(A-B)/(2*h[:,None])
wx=np.interp(np.arange(34)/33,[0,.12,.35,.6,.85,1],[1.05,.98,.80,.72,.66,.6])*h
N=11;ang=np.linspace(np.pi/2,-np.pi/2,N) # 右半分だけ
sq=lambda v,e:np.sign(v)*np.abs(v)**e
R=[np.c_[wx[i]*sq(np.cos(ang),.85),c[i,1]+up[i,1]*h[i]*sq(np.sin(ang),.92),-(c[i,0]+up[i,0]*h[i]*sq(np.sin(ang),.92))] for i in range(34)]
tip=un([(996,138)])[0];R.append(np.tile([0,tip[1],-tip[0]],(N,1)));tv=np.concatenate(R);tv[:,0]=np.maximum(tv[:,0],0);tt=[]
for i in range(34):
    for j in range(N-1): p=i*N+j;tt+=[(p,p+1,p+N),(p+1,p+N+1,p+N)]
m=PART['main'];mv=m['V'];gg=-mv[:,2];dd=((gg[:,None]-c[None,:,0])**2+(mv[:,1][:,None]-c[None,:,1])**2).argmin(1);r_=np.abs((gg-c[dd,0])*up[dd,0]+(mv[:,1]-c[dd,1])*up[dd,1])/h[dd];xt=wx[dd]*np.maximum(1-np.clip(r_,0,1)**(2/.92),0)**(.85/2)*.975
bw=ss(.10,.222,gg)*ss(.16,.24,mv[:,1]);mv[:,0]=mv[:,0]*(1-bw)+np.minimum(xt,mv[:,0]+.03)*bw # 体の後ろを、しっぽの太さになめらかにつなぐ
PART['tail']=dict(V=tv,T=np.array(tt),O=None,ti=np.repeat(np.arange(35)/34,N))
if __name__=='__main__':
    from PIL import Image
    from scipy import ndimage as nd
    a=np.asarray(Image.open('/mnt/user-data/uploads/9c384dad-image.jpg').convert('RGB'));m=nd.binary_fill_holes(a.min(2)<215)
    VV=[];TT=[];n=0
    for p in PART.values(): VV.append(p['V']);TT.append(p['T']+n);n+=len(p['V'])
    VV=np.concatenate(VV);TT=np.concatenate(TT);print('三角形(半分)',len(TT));f=np.cross(VV[TT[:,1]]-VV[TT[:,0]],VV[TT[:,2]]-VV[TT[:,0]]);f/=np.linalg.norm(f,axis=1)[:,None]+1e-12
    P=px(-VV[:,2],VV[:,1]);I,_,_=raster(np.c_[P,VV[:,0]],TT,1290,798);g=I>=0;sh=np.clip(.55+.45*(f[I]@np.array([.8,.6,.2])),.1,1)*255;o=np.repeat(sh[...,None],3,2);o[~g]=255;e=m^nd.binary_erosion(m,iterations=2);o[e]=(255,0,0);W=Image.new('RGB',(1290*2,798));W.paste(Image.fromarray(o.astype('uint8')))
    F=np.c_[CX+VV[:,0]*S,GY-VV[:,1]*S,VV[:,2]];F2=F.copy();F2[:,0]=2*CX-F[:,0];T2=np.concatenate([TT,TT[:,::-1]+len(F)]);I,_,_=raster(np.concatenate([F,F2]),T2,1290,798);g=I>=0;f2=np.concatenate([f,f*[-1,1,1]]);sh=np.clip(.55+.45*(f2[I]@np.array([.3,.6,.7])),.1,1)*255;o=np.repeat(sh[...,None],3,2);o[~g]=255;W.paste(Image.fromarray(o.astype('uint8')),(1290,0));W.save('geom.png')
