# 公開の前に実行: モデルと絵の中身から版の印を作る(js/assets.js)。印が同じファイルは、端末に残した物をそのまま使う
import hashlib,json,re,glob,os
os.chdir(os.path.join(os.path.dirname(__file__),'../..'))
F=sorted(set(re.findall(r"file: '([a-z0-9]+)'",open('js/rig.js').read())));H={}
for f in F:
    for q in (f'models/{f}.dat',f'models/{f}.json',f'tex/{f}.jpg'): H[q]=hashlib.md5(open(q,'rb').read()).hexdigest()[:8]
for q in ('models/hero.dat','tex/hero.jpg','models/mimi.dat','tex/mimi.jpg','tex/thumbs.webp'):
    if os.path.exists(q): H[q]=hashlib.md5(open(q,'rb').read()).hexdigest()[:8]
open('js/assets.js','w').write('// tools/release/hash.py が作る。手で直さない\nexport const HASH = '+json.dumps(H,separators=(',',':'))+';\n');print(len(H))
