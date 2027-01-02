# 五面図のない恐竜の絵を tools/release/fallback/ へ書き出す。リポジトリの根元を 8124 番で配信してから実行
import base64,io,os;from playwright.sync_api import sync_playwright;from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'fallback');os.makedirs(D,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page();g.on('pageerror',lambda e:print(e));g.goto('http://localhost:8124/tools/release/fallback.html');g.wait_for_function('window.ok',timeout=20000);L=g.evaluate('L');print(len(L),'体')
    for i in L:
        im=Image.open(io.BytesIO(base64.b64decode(g.evaluate('i=>cap(i)',i).split(',')[1]))).convert('RGBA');bb=im.getchannel('A').getbbox()
        if not bb or bb[0]==0 or bb[2]==1200 or bb[1]==0: print('はみ出し',i,bb)
        t=im.crop(bb);t.thumbnail((400,300));t.save(f'{D}/{i}.png')
