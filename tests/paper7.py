"""Run from project root with CHROME pointing at a local Chromium."""
import threading, http.server, functools
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory="public"))
threading.Thread(target=server.serve_forever,daemon=True).start()
import csv,os
from pathlib import Path
from playwright.sync_api import sync_playwright

with open("docs/eft7_sample.csv") as f:
    rows=list(csv.DictReader(f))
assert len(rows)==13
assert [sum(int(r["required"])*int(r["marks_each"]) for r in rows if r["section"]==k) for k in ("Reading","Writing")]==[70,30]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    page=b.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(f"http://127.0.0.1:{server.server_port}/#Reading/7")
    page.locator('a[href="paper7.html"]').click(timeout=4000)
    assert len(page.locator("#model").text_content().split())==150
    assert page.locator("h3").count()==13
    for i,r in enumerate(rows):
        assert page.locator("h3 b").nth(i).inner_text()==(r["required"]+" × " if r["required"]!="1" else "")+r["marks_each"]
    for width in [320,768,1440]:
        page.set_viewport_size({"width":width,"height":830})
        for button,show,hide in [("answer","keys","questions"),("paper","questions","keys")]:
            page.click("#"+button)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.emulate_media(media="print")
            assert page.is_visible("#"+show) and not page.is_visible("#"+hide) and not page.is_visible("nav")
            if width==1440:
                assert page.pdf(format="A4").startswith(b"%PDF")
            page.emulate_media(media="screen")
    assert not errors,errors
    b.close()
print("PASS paper7, 13 mark allocations, 150 words, print isolation at three widths")
