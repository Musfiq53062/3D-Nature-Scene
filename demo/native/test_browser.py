from pathlib import Path
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
import hashlib,os
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).parent/'dist';urlroot=None
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
def canvas_hash(page):
    page.evaluate("window.natureFrame=null;window.natureCaptureRequested=true")
    page.wait_for_function("typeof window.natureFrame==='string' && window.natureFrame.length>5000",timeout=30000)
    return hashlib.sha256(page.evaluate("window.natureFrame").encode()).hexdigest()
with sync_playwright() as pw:
    options={'executable_path':os.environ['NATURE_CHROMIUM']} if os.environ.get('NATURE_CHROMIUM') else {}
    br=pw.chromium.launch(args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],**options)
    page=br.new_page(viewport={'width':1280,'height':900});errors=[]
    page.on('console',lambda m:print(m.type,m.text[:400],flush=True) if m.type in ('error','warning','warn') else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url);expect(page.locator('#badge')).to_have_text('WebAssembly · original scene',timeout=45000);expect(page.locator('html')).to_have_attribute('data-renderer','native-wasm')
    print('WASM ready',flush=True)
    page.locator('button[data-time="12"]').click();expect(page.locator('#clock')).to_have_text('12:00');day=canvas_hash(page)
    page.locator('button[data-time="22"]').click();expect(page.locator('#clock')).to_have_text('22:00');assert day!=canvas_hash(page)
    page.locator('button[data-time="12"]').click();frame_hashes=[]
    for i in range(1,7):
        page.locator(f'button[data-weather="{i}"]').click();expect(page.locator('html')).to_have_attribute('data-weather',str(i));frame_hashes.append(canvas_hash(page));print('Weather',i,'rendered',flush=True)
    assert len(set(frame_hashes))==6
    page.locator('#reset').click();before=canvas_hash(page);page.get_by_role('button',name='Rotate left').click();assert before!=canvas_hash(page)
    page.locator('input[data-toggle="5"]').check();page.locator('input[data-toggle="2"]').check()
    assert page.locator('html').get_attribute('data-gl-error') is None
    assert not errors,errors
    page.locator('#reset').click();page.locator('button[data-time="12"]').click();canvas_hash(page)
    import base64
    (root.parent/'native-wasm-proof.png').write_bytes(base64.b64decode(page.evaluate('window.natureFrame').split(',')[1]))
    from PIL import Image, ImageChops, ImageStat
    web=Image.open(root.parent/'native-wasm-proof.png').convert('RGB')
    assert web.size==(1280,720) and len(web.resize((128,72)).getcolors(maxcolors=10000))>40
    native_path=root/'frames'/'w1-t1.webp'
    if native_path.exists():
        desktop=Image.open(native_path).convert('RGB')
        # Driver-dependent sky/noise and moving objects are not pixel-identical.
        # The same terrain, forest and water must nevertheless yield a close broad scene match.
        difference=sum(ImageStat.Stat(ImageChops.difference(web.resize((160,90)),desktop.resize((160,90)))).mean)/3
        print('Native-vs-WASM mean absolute RGB difference:',difference,flush=True)
        assert difference<45,difference
    # GPU-disabled compatibility mode displays actual desktop captures.
    if (root/'frames'/'w1-t0.webp').exists():
        fallback=br.new_page(viewport={'width':390,'height':844});fallback.add_init_script("(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return k.startsWith('webgl')?null:f.call(this,k,...a)}})()")
        fallback.goto(url);expect(fallback.locator('html')).to_have_attribute('data-renderer','native-captures')
        for i in range(1,7):
            fallback.locator(f'button[data-weather="{i}"]').click()
            for t in ['7.92','12','22']:
                fallback.locator(f'button[data-time="{t}"]').click()
                fallback.locator('#preview').evaluate('(i)=>i.decode()')
                assert fallback.locator('#preview').evaluate('(i)=>i.naturalWidth')==1280
        assert fallback.evaluate('document.documentElement.scrollWidth<=innerWidth')
    br.close()
server.shutdown();print('Native WebAssembly scene tests passed')
