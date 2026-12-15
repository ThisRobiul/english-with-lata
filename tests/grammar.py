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
rs=[r for r in all_records if r["b"]=="C06_GC" and r["u"]==u and r.get("rule")]
assert rs
errors=[]
out=Path("../review6")/("grammar"+str(u))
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
            p.wait_for_selector('.rulePanel')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width,x["title"])
            assert x['rule'][0] in p.inner_text(".rulePanel")
            p.click('.rulePanel summary')
            assert x['rule'][-1] in p.inner_text(".rulePanel")
            if x==rs[0]: p.screenshot(path=str(out/f"grammar-{width}.jpg"),full_page=True)
            if width==360:
                p.click('[data-act=take]')
                for q in x['q']:
                    p.locator("[data-act=answer]").first.click()
                    p.click("[data-act=next]")
                p.wait_for_selector("[data-act=retry]")
    assert not errors,errors
    print("PASS C06_GC",u,len(rs),"cards",len(rs)*3,"route-width checks",sum(len(x['q']) for x in rs),"questions")
