# 通常(正面の絵のまま)と、まばたき(絵の上まつげを下へ折り返して閉じた目にする)
base=PARTS[0]['F']
def soft(cx,cy,rx,ry,w=.18): return 1-ss(1-w,1,np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2))
def blink(I): # 目を消し、絵の口の線を写して閉じた目の線にする(描き足しはしない)
    R_,G_=I[...,0],I[...,1];brow=nd.binary_dilation(nd.binary_opening((R_>62)&(R_<155)&(G_<R_*.64)&(yy<322),iterations=2),iterations=5);o=I
    for cx in(452,570):
        w=(soft(cx,318,48,42,.12)*~brow)[...,None];w=np.stack([nd.gaussian_filter(w[...,0],.7)]*3,2);o=o*(1-w)+fb*w
    for cx in(451,571):
        q=samp(I,(511+(xx-cx)*1.02).ravel(),(381+(yy-330)/1.75).ravel()).reshape(I.shape);al=(np.clip((150-lum(q))/70,0,1)*(np.abs(xx-cx)<33)*(np.abs(yy-330)<13))[...,None];o=o*(1-al)+q*al
    return o
FACES_=[base,blink(base)]
