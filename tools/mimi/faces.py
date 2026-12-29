# 表情: 今回の正面の絵(通常)を元に、絵の中の線を動かすだけで作る。開いた口は作者の前のイラストのもの
OLD=np.asarray(Image.open(UP+'7e4b6129-image.png').convert('RGB')).astype(float);OS=np.array((255,205,163.));th=math.radians(18)
base=PARTS[0]['F']
def skinfill(I,m): return rowfill(I,m,(np.abs(I-SKIN).sum(-1)<60)&(np.abs(xx-512)<100)&(yy>200)&(yy<400))
ink=lambda I,s:np.clip((np.abs(I-s).sum(-1)-28)/60,0,1)
def soft(cx,cy,rx,ry,w=.18): return 1-ss(1-w,1,np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2))
def move(I,cx,cy,rx,ry,deg=0,dx=0,dy=0,sx=1,sy=1): # 線だけを取り出して、消して、動かして戻す
    a=ink(I,SKIN)*soft(cx,cy,rx,ry);o=skinfill(I,nd.binary_dilation(a>.02,iterations=2));t=math.radians(deg);X=xx-cx-dx;Y=yy-cy-dy;U=(X*math.cos(t)+Y*math.sin(t))/sx;W=(-X*math.sin(t)+Y*math.cos(t))/sy
    s=samp(np.dstack([I,I])[...,:3],(U+cx).ravel(),(W+cy).ravel()).reshape(I.shape);al=nd.map_coordinates(a,[W+cy,U+cx],order=1,mode='constant')[...,None];return o*(1-al)+s*al
def brows(I,deg,dy):
    for s in(-1,1): I=move(I,512+s*66,247,27,10,deg=-s*deg,dy=dy)
    return I
MO=(512,372,31,12)
def oldmouth(I,sx,sy,cy=374):
    I=skinfill(I,soft(*MO)>.3);u=-10+(xx-512)/sx;v=68+(yy-cy)/sy;X=532+u*math.cos(th)+v*math.sin(th);Y=300-u*math.sin(th)+v*math.cos(th);s=samp(OLD,X.ravel(),Y.ravel()).reshape(I.shape)
    al=(ink(s,OS)*(1-ss(.85,1,np.sqrt(((u+10)/50)**2+((v-68)/36)**2))))[...,None];return I*(1-al)+s*al
def eyes(I,k):
    for s in(-1,1):
        cx,cy=512+s*49,306;w=soft(cx,cy,52,46,.25)[...,None];q=samp(I,xx.ravel().astype(float),((yy-cy)/k+cy).ravel()).reshape(I.shape);I=I*(1-w)+q*w
    return I
def blink(I): # 上まつげの線を下へ折り返して、閉じた目にする
    o=I
    for s in(-1,1):
        cx=512+s*50;o=skinfill(o,(soft(cx,307,50,40)>.05)&(yy>264)&(yy<344));q=samp(I,xx.ravel().astype(float),(606-yy).ravel().astype(float)).reshape(I.shape);sy=606-yy;al=(np.clip((95-lum(q))/50,0,1)*(sy>262)*(sy<294)*(np.abs(xx-cx)<46))[...,None];o=o*(1-al)+q*al
    return o
nrm=base;smi=oldmouth(base,.80,.74);ang=move(brows(base,14,4),*MO,sy=-1,dy=2);sur=oldmouth(eyes(brows(base,0,-7),1.06),.40,.62);tro=move(brows(base,-16,-2),*MO,sy=-1,sx=.75,dy=1);ser=move(brows(base,7,4),*MO,sy=.6,sx=.8)
FACES_=[nrm,smi,ang,sur,tro,ser];FACES_+=[blink(f) for f in FACES_]
