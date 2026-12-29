KNB=[(1024-x,y) for x,y in [(290,340),(290,300),(320,276),(350,276),(362,258),(388,262),(388,312),(372,318),(378,350),(360,375),(332,402),(318,365),(335,325),(310,322)]];CBp=nd.binary_dilation(hbm,iterations=2)
earB=(BF[...,1]>150)&(BF[...,0]>220)&(yy>300)&(yy<404)&((np.abs(xx-512)>70)|(yy>375))
hairB=fillfrom(BF,(nd.binary_dilation(earB,iterations=4)|grow(KNB)|~BFA|(yy>400)),CBp&BFA&(lum(BF)>45))
for p in PARTS:
    n=p['name'];mir=n[-1]=='R'
    if n in('face','buckle'): p['bk']=None;continue
    if n[:3] in('arm','han','sle'):
        m,c,dg=p['bk'];I=rotimg(BF,c,dg)
        if n[:3]=='arm': I[rotimg(apoly(SLV,not mir),c,dg)|rotimg(apoly(HND,not mir),c,dg)]=SKIN
        p['bk']=extend(I,m,4);continue
    I=BF;er=4
    if n=='hair': m,I=CBp,hairB
    elif n=='cow1': m=nd.binary_dilation(poly(COW1),iterations=6)&BFA
    elif n=='cow2': m=nd.binary_dilation(poly(COW2),iterations=6)&BFA
    elif n=='knotL': m=teal(BF)&grow(KNB,2)
    elif n[:3]=='ear': m=nd.binary_dilation(poly(EARLf if not mir else EARRf),iterations=3)&(BF[...,1]>120)&(BF[...,0]>200)&~teal(BF)
    elif n=='neck': m=poly(COF);I=nF;er=0
    elif n=='collar': m=poly([(380,432),(420,415),(470,404),(552,404),(602,415),(642,432),(604,462),(560,458),(464,458),(420,462)])
    elif n=='jacket': m=jm&BFA;I=fillfrom(BF,(yy<464)|~BFA&(yy<690),jm&BFA&(lum(BF)>90))
    elif n=='waist': m=poly(WS)&BFA
    elif n=='hips': m=poly(HP)&BFA&(yy>764)
    elif n[:5]=='pants': m=fx(PTF,mir)&BFA
    elif n[:3]=='leg': m=fx(LGF,mir);I=upfill(np.where((yy<1162)[...,None],BF,SKIN),None,1042)
    elif n[:4]=='sock': m=fx(SKF,mir);I=np.where((yy<1244)[...,None]&~nd.binary_dilation((yy>1218)&(lum(BF)<150),iterations=3)[...,None],BF,CREAM)
    elif n[:4]=='boot': m=BFA&((xx>511)!=mir)&(yy>1257)
    p['bk']=extend(I,m,er)
