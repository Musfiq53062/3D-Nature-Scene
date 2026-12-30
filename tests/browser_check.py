from pathlib import Path
from threading import Thread
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import os, hashlib
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]/'demo'/'dist'
assert (root/'index.html').exists()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
def render_token(page):
    return page.locator('#scene').evaluate('(c)=>c.toDataURL("image/png")')
def valid_frame(page):
    pixels=page.locator('#scene').evaluate('''c=>{const gl=c.getContext("webgl2");const result=new Set(),pixel=new Uint8Array(4);for(let y=50;y<c.height;y+=Math.max(1,Math.floor(c.height/16)))for(let x=30;x<c.width;x+=Math.max(1,Math.floor(c.width/20))){gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);result.add(Array.from(pixel).join(","));}return {colors:result.size,error:gl.getError(),width:c.width,height:c.height};}''')
    assert pixels['colors']>20,pixels
    assert pixels['error']==0,pixels
    return pixels
with sync_playwright() as pw:
    args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    kw={'executable_path':os.environ['NATURE_CHROMIUM']} if os.environ.get('NATURE_CHROMIUM') else {}
    b=pw.chromium.launch(args=args,**kw)
    page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(url)
    expect(page.locator('html')).to_have_attribute('data-renderer','ready',timeout=30000)
    expect(page.locator('html')).to_have_attribute('data-rendered','true')
    first=valid_frame(page);assert int(page.locator('#tree-count').inner_text().replace(',',''))>500
    frames={}
    for key in ['clear','cloudy','rain','storm','fog','snow']:
        page.locator(f'button[data-weather="{key}"]').click()
        expect(page.locator('html')).to_have_attribute('data-weather',key)
        print(key,valid_frame(page),flush=True);frames[key]=hashlib.sha256(render_token(page).encode()).hexdigest()
    assert len(set(frames.values()))==6,frames
    page.locator('button[data-weather=clear]').click()
    page.get_by_role('button',name='Day',exact=True).click()
    daytime=render_token(page)
    page.get_by_role('button',name='Night',exact=True).click()
    expect(page.locator('#clock-badge')).to_have_text('23:00')
    assert daytime!=render_token(page)
    page.locator('#aurora').check()
    valid_frame(page)
    page.get_by_role('button',name='Day',exact=True).click()
    before=render_token(page)
    page.locator('#left').click()
    assert render_token(page)!=before
    before=render_token(page)
    page.locator('#closer').click()
    assert render_token(page)!=before
    before=render_token(page)
    page.get_by_role('button',name='Aerial',exact=True).click()
    assert render_token(page)!=before
    page.get_by_role('button',name='Northern lights',exact=False).click()
    expect(page.locator('#clock-badge')).to_have_text('23:00')
    expect(page.locator('#aurora')).to_be_checked()
    expect(page.locator('[data-experience=aurora]')).to_have_attribute('aria-pressed','true')
    page.get_by_role('button',name='Winter escape',exact=False).click()
    expect(page.locator('#weather-badge')).to_have_text('SNOW')
    expect(page.locator('#release')).not_to_have_text('development')
    valid_frame(page)
    page.locator('#quality').select_option('eco')
    expect(page.locator('#quality')).to_have_value('eco')
    with page.expect_download() as download:
        page.locator('#capture').click()
    assert download.value.suggested_filename.endswith('.png')
    page.get_by_role('button',name='Reset environment').click()
    expect(page.locator('#weather-badge')).to_have_text('CLEAR')
    for width in (320,390,768,1280,1920):
        page.set_viewport_size({'width':width,'height':860})
        page.wait_for_timeout(250)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
    page.set_viewport_size({'width':1280,'height':900})
    page.wait_for_timeout(250);valid_frame(page)
    if os.environ.get('NATURE_SCREENSHOT'):
        page.screenshot(path=os.environ['NATURE_SCREENSHOT'],full_page=True,animations='disabled')
    assert not errors,errors
    page.locator('#scene').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    expect(page.locator('html')).to_have_attribute('data-renderer','software',timeout=15000)
    expect(page.locator('#engine-status')).to_have_text('Canvas 2D · live fallback')
    page.get_by_role('button',name='Golden hour',exact=False).click()
    expect(page.locator('#clock-badge')).to_have_text('17:36')
    fallback=b.new_page(viewport={'width':1024,'height':800},reduced_motion='reduce')
    fallback.add_init_script("(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'||kind==='webgl'?null:original.call(this,kind,...args);};})()")
    fallback.goto(url+"?scene=winter")
    expect(fallback.locator('html')).to_have_attribute('data-renderer','software')
    expect(fallback.locator('html')).to_have_attribute('data-rendered','true')
    expect(fallback.locator('#weather-badge')).to_have_text('SNOW')
    expect(fallback.locator('[data-experience=winter]')).to_have_attribute('aria-pressed','true')
    fallback_frames=set()
    for key in ['clear','cloudy','rain','storm','fog','snow']:
        fallback.locator(f'button[data-weather="{key}"]').click()
        expect(fallback.locator('html')).to_have_attribute('data-weather',key)
        colors=fallback.locator('#scene').evaluate('''c=>{const ctx=c.getContext("2d"),colors=new Set();for(let y=15;y<c.height;y+=Math.max(1,Math.floor(c.height/15)))for(let x=15;x<c.width;x+=Math.max(1,Math.floor(c.width/20)))colors.add(Array.from(ctx.getImageData(x,y,1,1).data).join(","));return colors.size;}''')
        assert colors>20,(key,colors)
        fallback_frames.add(render_token(fallback))
    assert len(fallback_frames)==6
    fallback.get_by_role('button',name='Night',exact=True).click()
    expect(fallback.locator('#clock-badge')).to_have_text('23:00')
    before=render_token(fallback);fallback.locator('#left').click();assert render_token(fallback)!=before
    fallback.get_by_role('button',name='Reset environment').click()
    fallback.set_viewport_size({'width':320,'height':840});fallback.wait_for_timeout(300)
    assert fallback.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if os.environ.get('NATURE_FALLBACK_SCREENSHOT'):
        fallback.set_viewport_size({'width':1280,'height':900});fallback.wait_for_timeout(200)
        fallback.screenshot(path=os.environ['NATURE_FALLBACK_SCREENSHOT'],full_page=True)
    b.close()
server.shutdown()
print('WebGL and CPU fallback browser checks passed: six distinct weather frames, time presets, camera controls, actual pixels and responsive layout',first)
