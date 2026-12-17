"""Browser regression, isolated fixtures with all network requests intercepted."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
public=Path(__file__).resolve().parents[1]/'public'
base='https://english.shebayan.com/'
def route(r):
    path=r.request.url
    if not path.startswith(base):return r.abort()
    dest=public/(path[len(base):].split('#')[0] or 'index.html')
    if not dest.is_file() or public not in dest.resolve().parents:return r.abort()
    r.fulfill(path=dest)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900},service_workers='block')
    page.route('**/*',route)
    page.set_default_timeout(3200)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("""window.linesSpoken=[];window.stops=0
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){stops++},speak(u){linesSpoken.push(u.text);window.current=u},pause(){this.paused=true},resume(){this.paused=false}}})""")
    page.goto(base+'#Reading/8')
    assert not page.locator('a[href*="drive.google"]').count()
    page.locator('a[href="#book/8/C08_EFT/141"]').evaluate('a=>a.click()')
    page.wait_for_selector('#fleaves.two img')
    assert page.locator('#fleaves img').first.get_attribute('src')==base+'folios/C08_EFT/146.webp'
    page.wait_for_function("document.querySelector('#fleaves img').naturalWidth>0")
    def click(cmd):page.locator('#folio [data-do="'+cmd+'"]').first.click()
    click('plus');assert page.locator('#fleaves img').count()==1
    click('fit');assert page.locator('#fleaves img').count()==2
    click('trans')
    page.wait_for_selector('#fline0')
    assert page.locator('#fline0 [lang=en]').inner_text()=='Unit Eleven'
    click('play')
    page.evaluate('for(let i=0;i<9;i++)current.onend()')
    assert page.evaluate('linesSpoken')==[x[0] for x in json.loads((public/'texts/C08_EFT/11.json').read_text())['pages']['141']]
    click('play');click('pause');assert page.evaluate('speechSynthesis.paused')
    click('pause');before=page.evaluate('stops')
    click('next');page.wait_for_function("location.hash.endsWith('pdf147')")
    assert page.evaluate('stops')>before
    page.evaluate('current.onend()');assert page.evaluate('linesSpoken.length')==10
    click('bookmark');page.goto(base+'#book/8/C08_EFT/resume')
    page.wait_for_selector('#fleaves img[src$="/147.webp"]')
    assert '★' in page.locator('[data-do=bookmark]').inner_text()
    page.set_viewport_size({'width':360,'height':740})
    page.wait_for_function("document.querySelectorAll('#fleaves img').length===1")
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#fview').focus();page.keyboard.press('ArrowRight')
    page.wait_for_selector('#fleaves img[src$="/148.webp"]')
    page.goto(base+'#books')
    links=page.locator('a[href^="#book/"]').evaluate_all('xs=>xs.map(x=>x.hash)')
    assert len(set(links))>=8,links
    for href in links:
        page.goto(base+href)
        page.wait_for_selector('#fleaves img')
        assert '/'+href.split('/')[2]+'/' in page.locator('#fleaves img').first.get_attribute('src')
    page.goto(base+'#lines/6/C06_GC/7')
    page.wait_for_selector('#fleaves p')
    click('play')
    assert page.evaluate("linesSpoken.length")==10
    assert not errors,errors
    print('PASS reading links, desktop spread, mobile, zoom, speech queue, cancellation, bookmarks, position, 8 books, unmapped page')
    browser.close()
