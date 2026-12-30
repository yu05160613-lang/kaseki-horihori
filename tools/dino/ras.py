import numpy as np
def raster(P,T,W,H):  # P: (n,3) x,y in px, z depth larger=closer. returns tri id, bary, depth
    Z=np.full((H,W),-1e9);I=np.full((H,W),-1,int);BC=np.zeros((H,W,3),np.float32)
    A=P[T];mn=np.floor(A[...,:2].min(1)).astype(int);mx=np.ceil(A[...,:2].max(1)).astype(int)
    for t in range(len(T)):
        x0,y0=max(mn[t,0],0),max(mn[t,1],0);x1,y1=min(mx[t,0],W-1),min(mx[t,1],H-1)
        if x1<x0 or y1<y0: continue
        a,b,c=A[t];d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d;v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d;w=1-u-v
        m=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6);z=u*a[2]+v*b[2]+w*c[2];s=(slice(y0,y1+1),slice(x0,x1+1));m&=z>Z[s]
        Z[s][m]=z[m];I[s][m]=t;q=BC[s];q[m]=np.stack([u,v,w],-1)[m]
    return I,BC,Z
