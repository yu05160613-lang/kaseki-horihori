import sys;from playwright.sync_api import sync_playwright;from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_context(viewport={'width':560,'height':900},service_workers='block').new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type in('error','warning') and print('C',m.text[:600]));g.goto('http://localhost:8124/dino.html');g.wait_for_function('window.__v&&__v.ready',timeout=60000);g.evaluate("__v.run=false");g.wait_for_timeout(300)
    J=eval(sys.argv[1]);I=[]
    for j in J:
        g.evaluate("(j)=>{Object.assign(__v,{act:'idle',cmp:0,zoom:1,at:0,ph:0,tex:1,ol:1,lit:1,wire:0,evo:0},j);__v.frame()}",j);g.locator('#v').screenshot(path='_w.png');I.append(Image.open('_w.png').convert('RGB'))
    w,h=I[0].size;c=int(sys.argv[2]);O=Image.new('RGB',(c*w,((len(I)+c-1)//c)*h));[O.paste(m,(i%c*w,i//c*h)) for i,m in enumerate(I)];O.save('web.png')
