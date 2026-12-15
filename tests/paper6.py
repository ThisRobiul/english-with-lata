"""Run from project root with the lesson number. Browser confined to local public assets."""

import sys, os, json, threading, functools, logging, csv
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


srv = ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Static, directory="public")
)
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = "http://127.0.0.1:" + str(srv.server_port)
errors=[]
with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.environ.get("CHROME", "/usr/bin/chromium"),
        args=["--no-sandbox"],
    )
    p = b.new_page()
    p.set_default_timeout(3500)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.route(
        "**/*",
        lambda route: (
            route.continue_()
            if route.request.url.startswith(url + "/")
            else route.abort()
        ),
    )
    for width in [360, 768, 1440]:
        p.set_viewport_size(dict(width=width, height=850))
        p.goto(url+"/#Grammar/6")
        p.click('a[href="paper6.html"]')
        p.wait_for_selector('#questions')
        assert p.locator('#questions h3').count()==8
        assert p.locator('#questions u').count()==10
        for button,visible,hidden,count in [('answer','keys','questions',1),('paper','questions','keys',2)]:
            p.click('#'+button)
            assert p.locator('#'+visible).is_visible() and p.locator('#'+hidden).is_hidden()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            if width==1440:
                import fitz
                data=p.pdf(prefer_css_page_size=True,print_background=True)
                doc=fitz.open(stream=data,filetype="pdf")
                assert len(doc)==count,(len(doc),count)
                assert ("Teacher notes" in doc[0].get_text())==(button=='answer')
                Path('../review6/'+button+'.pdf').write_bytes(data)
    assert not errors,errors
    print('PASS Class 6 paper, three widths, 8 prompts, student 2 pages, separate teacher key 1 page')
