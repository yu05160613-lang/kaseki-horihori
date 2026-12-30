import numpy as np;from PIL import Image;from glb import load;from ras import raster;from scipy import ndimage as nd
J,acc=load('/mnt/user-data/uploads/de8df2ce-spino.glb');p=J['meshes'][0]['primitives'][0];V=acc(p['attributes']['POSITION']).astype(float);T=acc(p['indices']).reshape(-1,3).astype(int)
u,inv=np.unique(np.round(V,5),axis=0,return_inverse=True);T=inv.reshape(-1)[T];V=u;T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
from collections import Counter
E=Counter(tuple(sorted(e)) for t in T for e in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])));print(len(V),len(T),'edges by count',Counter(E.values()))
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
n,l=connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),(len(V),len(V))));print('components',n,np.bincount(l)[:20])
np.savez('spino_raw.npz',V=V,T=T)
UP='/mnt/user-data/uploads/'
def art(f):
    a=np.asarray(Image.open(UP+f).convert('RGB')).astype(float);m=nd.binary_fill_holes(nd.binary_opening((a.min(2)<215),iterations=1));l,n=nd.label(m);s=nd.sum(m,l,range(1,n+1));return a,l==1+np.argmax(s)
fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12
O=[]
for f,ax,sg in(('9c384dad-image.jpg',2,-1),('eb998cc4-image.jpg',2,1),('8c64cd04-image.jpg',0,1),('bf76f4ab-image.jpg',0,-1)):
    a,m=art(f);ys,xs=np.where(m);bb=(xs.min(),xs.max(),ys.min(),ys.max());h=sg*V[:,ax];dep={(2,-1):V[:,0],(2,1):-V[:,0],(0,1):V[:,2],(0,-1):-V[:,2]}[(ax,sg)]
    s=(bb[1]-bb[0])/(h.max()-h.min());sy=(bb[3]-bb[2])/(V[:,1].max()-V[:,1].min());print(f,bb,'scale',s,sy)
    X=bb[0]+(h-h.min())*s;Y=bb[3]-(V[:,1]-V[:,1].min())*s
    I,B,Z=raster(np.c_[X,Y,dep],T,a.shape[1],a.shape[0]);g=I>=0;n=fn[I];sh=np.clip(.55+.45*(n@np.array([.4*(1 if ax==0 else np.sign(dep@V[:,0])),.7,.4])),0,1)*235;o=np.repeat(sh[...,None],3,2);o[~g]=255
    e=m^nd.binary_erosion(m,iterations=2);o[e]=(255,0,0);O.append(Image.fromarray(o.astype('uint8')).resize((960,590)));print('IoU',(g&m).sum()/(g|m).sum())
W=Image.new('RGB',(1920,1180))
for i,o in enumerate(O): W.paste(o,(i%2*960,i//2*590))
W.save('ov.png')
