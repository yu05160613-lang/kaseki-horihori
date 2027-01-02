# 図鑑・チームで使う恐竜の小さな絵を、五面図の横向きの絵から1枚にまとめる(tex/thumbs.webp と js/thumbs.js)
import re,os,json,numpy as np;from PIL import Image,ImageFilter;from scipy import ndimage as nd
os.chdir(os.path.join(os.path.dirname(__file__),'../..'));CW,CH,N=192,96,6
A=re.findall(r"^  (\w+): \{ file: '(\w+)'|\bspino: \{ file: '(\w+)'",open('js/rig.js').read(),re.M);L=[(k or 'spino',f or g) for k,f,g in A];P={};C=[]
for k,f in L:
    b=next((q for q in (f'tex/art/{f[:-1]}-left.jpg',f'tex/art/{f}-left.jpg') if os.path.exists(q)),None)
    if not b: print('絵なし',k,f);continue
    im=Image.open(b).convert('RGB');a=np.asarray(im).astype(float);w=a.min(2)>238;lb,n=nd.label(w);e=set(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]])-{0};bg=np.isin(lb,list(e));m=~bg;q,c=nd.label(m);s=nd.sum(m,q,range(1,c+1));m=q==(1+int(np.argmax(s)));m=nd.binary_fill_holes(m)&~(bg);y,x=np.where(m);al=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8));im.putalpha(al);t=im.crop((x.min()-2,y.min()-2,x.max()+3,y.max()+3));r=min((CW-6)/t.width,(CH-6)/t.height);t=t.resize((max(1,int(t.width*r)),max(1,int(t.height*r))),Image.LANCZOS);P[k]=len(C);C.append(t)
# 五面図のない恐竜は、ゲームのモデルを横から描いた絵を使う(tools/release/fallback/<番号>.png)
import glob
for f in sorted(glob.glob('tools/release/fallback/*.png')):
    im=Image.open(f);b=im.getchannel('A').getbbox();t=im.crop(b);r=min((CW-8)/t.width,(CH-8)/t.height);P[os.path.basename(f)[:-4]]=len(C);C.append(t.resize((max(1,int(t.width*r)),max(1,int(t.height*r))),Image.LANCZOS))
R=-(-len(C)//N);O=Image.new('RGBA',(CW*N,CH*R))
for i,t in enumerate(C): O.paste(t,(i%N*CW+(CW-t.width)//2,i//N*CH+(CH-t.height)//2))
O.save('tex/thumbs.webp',quality=82,method=6);open('js/thumbs.js','w').write('// tools/release/thumbs.py が作る\nexport const THUMB = '+json.dumps({'n':N,'r':R,'i':P},separators=(',',':'))+';\n');print(len(C),O.size,os.path.getsize('tex/thumbs.webp'))
