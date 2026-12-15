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
u = int(sys.argv[1])
all_records = json.loads(Path("public/course.js").read_text().split("=", 1)[1][:-1])
rs=[r for r in all_records if r["b"]=="C06_GC" and r["u"]==u and r.get("writing6")]
assert rs
errors=[]
out=Path("../review6")/("writing"+str(u))
out.mkdir(exist_ok=True)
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
        for x in rs:
            p.goto(url + "/#study/" + x["id"] + "/6")
            p.wait_for_selector('#journal')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width,x['title'])
            assert x['task'] in p.inner_text("main")
            assert x['en'].splitlines()[0] in p.inner_text("main")
            if u==9: assert p.locator('p.serif br').count()>=6
            if x==rs[0]: p.screenshot(path=str(out/f"writing-{width}.jpg"),full_page=True)
            if width==360:
                p.fill('#journal','Draft for '+x['id'])
                p.click('[data-act=note]')
                p.reload()
                assert p.input_value('#journal')=='Draft for '+x['id']
    assert not errors,errors
    print("PASS C06_GC",u,len(rs),"new models",len(rs)*3,"route-width checks, local draft restore")
