from playwright.sync_api import sync_playwright
ok=lambda c,m: print(('PASS ' if c else 'FAIL ')+m)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'))
    pg=b.new_page(viewport={'width':1536,'height':864})
    pg.goto('http://127.0.0.1:8080/index.html?static',wait_until='networkidle')
    ok(pg.get_attribute('.phone-btn','href')=='tel:+48797355506','phone button is tel:+48797355506')
    ok('google.com/maps' in pg.get_attribute('.fact--addr a','href'),'address opens Google Maps')
    ok(pg.get_attribute('.btn--primary','href')=='#menu' and pg.get_attribute('.btn--ghost','href')=='#reservation','CTA targets #menu / #reservation (sections arrive in Phase 7)')
    pg.click('.hero__dots button:nth-child(2)'); pg.wait_for_timeout(100)
    ok(pg.eval_on_selector_all('.hero__slide',"e=>e.map(x=>x.classList.contains('is-active'))")==[False,True,False],'dot 2 activates slide 2')
    pg.focus('.hero__dots button:nth-child(2)'); pg.keyboard.press('ArrowRight')
    ok(pg.eval_on_selector('.hero__dots button:nth-child(3)','e=>e.getAttribute("aria-selected")')=='true','ArrowRight moves to slide 3')
    pg.keyboard.press('Home'); ok(pg.eval_on_selector('.hero__dots button:nth-child(1)','e=>e.getAttribute("aria-selected")')=='true','Home returns to slide 1')
    for code,expect in [('pl','Tradycyjny smak,'),('ru','Традиционный вкус,'),('en','Traditional taste,'),('uz','An’anaviy ta’m,')]:
        pg.click('.lang__btn'); pg.click(f'[data-lang="{code}"]')
        ok(pg.inner_text('.hero__title span')==expect and pg.eval_on_selector('html','e=>e.lang')==code,f'language {code.upper()} switches text + <html lang>')
    # autoplay respects reduced motion
    ctx=b.new_context(viewport={'width':1536,'height':864},reduced_motion='reduce'); p2=ctx.new_page(); p2.goto('http://127.0.0.1:8080/index.html'); p2.wait_for_timeout(7600)
    ok(p2.eval_on_selector('.hero__dots button:nth-child(1)','e=>e.getAttribute("aria-selected")')=='true','no autoplay with prefers-reduced-motion'); ctx.close()
    # mobile: menu + swipe
    ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); m=ctx.new_page(); m.goto('http://127.0.0.1:8080/index.html?static',wait_until='networkidle')
    ok(m.is_visible('.menu-toggle') and not m.is_visible('.phone-btn'),'mobile shows hamburger')
    m.click('.menu-toggle'); m.wait_for_timeout(300); ok(m.is_visible('#main-nav a[href="#menu"]'),'hamburger opens navigation')
    m.click('.menu-toggle'); m.wait_for_timeout(300)
    m.evaluate("""()=>{const el=document.querySelector('.hero__slide.is-active img');const mk=(t,x)=>new TouchEvent(t,{bubbles:true,touches:t==='touchend'?[]:[new Touch({identifier:1,target:el,clientX:x,clientY:200})],changedTouches:[new Touch({identifier:1,target:el,clientX:x,clientY:200})]});el.dispatchEvent(mk('touchstart',300));el.dispatchEvent(mk('touchend',120));}""")
    ok(m.eval_on_selector('.hero__dots button:nth-child(2)','e=>e.getAttribute("aria-selected")')=='true','swipe left goes to next slide')
    b.close()
