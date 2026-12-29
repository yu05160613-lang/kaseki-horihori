CB=poly([(378,165),(437,107),(512,97),(587,107),(646,165),(664,215),(662,270),(650,320),(625,350),(600,340),(588,398),(512,403),(436,398),(424,340),(400,350),(374,320),(362,270),(360,215)])
PB=poly([(334,752),(345,680),(368,666),(400,650),(455,642),(463,660),(451,684),(422,782),(410,786),(340,772)])
hairB=BF.copy();q=poly([(355,150),(372,175),(400,140),(442,108),(430,80),(380,90),(352,130)])|poly([(669,150),(652,175),(624,140),(582,108),(594,80),(644,90),(672,130)]);g=CB&~q&(BF[...,0]>150)&(BF[...,1]<165);i=nd.distance_transform_edt(~g,return_distances=False,return_indices=True);q|=teal(BF)|(BF[...,1]>172);hairB[q]=BF[i[0],i[1]][q]
for p in PARTS:
    n=p['name']
    if n in('face','pin','pendant') or n[:3]=='ear': p['bk']=None;continue
    if p['bk'] is not None: # 腕(向きをそろえた絵)
        m,c,dg=p['bk'];I=rotimg(BF,c,dg)
        if n[:3]=='arm': I[rotimg(poly(SLV,n[-1]=='L'),c,dg)|rotimg(poly(HND,n[-1]=='L'),c,dg)]=SKIN
        p['bk']=extend(I,m,4);continue
    x0,x1=p['fx'];m=BFA.copy();I=BF;er=4
    if n=='hair': m,I=CB,hairB
    elif n=='torso': m=TM;I=rowfill(BF.copy(),nd.binary_dilation(PB,iterations=3),m&BFA&(lum(BF)>85));ok_=TM&BFA&(lum(BF)>150)&~teal(BF)&(yy>815)&(yy<884);i=nd.distance_transform_edt(~ok_,return_distances=False,return_indices=True);I[tFq]=BF[i[0],i[1]][tFq]
    elif n=='pouch': p['bk']=np.zeros_like(F)+np.array((166,88,36.));continue
    elif n=='neck': m=poly([(484,372),(540,372),(542,436),(560,462),(464,462),(482,436)]);I=BF.copy();I[:404]=np.array((238,160,118.));I[yy>428]=SKIN;er=0
    else:
        mir=n[-1]=='R' if n[:4]!='tail' and n[:3]!='scr' and n[:4]!='lock' and n[:4]!='nape' else None
        if n[:6]=='shorts': m=poly(SHF,mir);I=upfill(BF,m,902)
        elif n[:3]=='leg': m=poly(LGF,mir);I=upfill(np.where((yy<1186)[...,None],BF,SKIN),m,1010)
        elif n[:4]=='sock': m=poly(SKF,mir);I=np.where((yy<1266)[...,None],BF,np.array((250,232,204.)))
        elif n[:4]=='boot': m=BFA&((xx>512)!=mir)&(yy>1272)
        elif n[:4]=='tail': m=nd.binary_dilation(poly(TF2 if n[-1]=='L' else TF),iterations=6)&BFA&~teal(BF)&~CB
        elif n[:4]=='lock': m=nd.binary_dilation(poly(LKF,n[-1]=='L'),iterations=4)&BFA&~CB
        elif n[:4]=='nape': m=poly([(440,350),(500,350),(500,396),(445,396)] if n[-1]=='R' else [(584,350),(524,350),(524,396),(579,396)])
        elif n[:3]=='scr': m=teal(BF)&(yy<175)&((xx>512)==(n[-1]=='L'))
    p['bk']=extend(I,m,er)
