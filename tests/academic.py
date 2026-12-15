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
grade = int(sys.argv[2]) if len(sys.argv)>2 else 6
lesson = sys.argv[3] if len(sys.argv)>3 else ""
rs = [x for x in all_records if x["b"] == f"C0{grade}_EFT" and x["u"] == u and x["lesson"].startswith(lesson)]
assert rs and all(
    x["teacher"] == "pending" and x["access"] == "source_reference" for x in rs
)
stems = [" ".join(q[0].casefold().split()) for x in rs for q in x["q"]]
assert len(set(stems)) == len(stems)
out = Path(f"../review{grade}") / (str(u)+lesson.replace(" ","-"))
out.mkdir(exist_ok=True, parents=True)
errors = []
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
            p.goto(url + "/#study/" + x["id"] + f"/{grade}")
            p.wait_for_selector('[data-act=match][data-v="' + x["id"] + '"]')
            assert "undefined" not in p.inner_text("main")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
                width,
                x["title"],
            )
            assert p.locator(".word").count() == len(x["words"])
            for i, v in enumerate(x["words"]):
                assert v[8] in p.locator(".word").nth(i).inner_text()
                if width == 360:
                    p.locator(".pair").nth(i).select_option(label=v[2])
            if width == 360:
                p.click("[data-act=match]")
                assert "সবগুলো মিলেছে" in p.inner_text(
                    ".afterReading output[aria-live]"
                )
            if x == rs[0]:
                p.screenshot(path=str(out / f"reader-{width}.jpg"), full_page=True)
    p.locator("details:has(#journal)").evaluate("e=>e.open=true")
    p.fill("#journal", "Review notes")
    p.click("[data-act=note]")
    p.reload()
    assert p.input_value("#journal") == "Review notes"
    p.evaluate(
        "()=>window.print=()=>{window.sample=document.querySelector('.worksheet').textContent}"
    )
    for action in ["sheet", "keys"]:
        p.click("[data-act=" + action + "]")
        printed = p.evaluate("window.sample")
        assert all(t["title"] in printed for t in rs)
        if lesson:
            assert not any(x["title"] in printed for x in all_records if x["b"]==rs[0]["b"] and x["u"]==u and x not in rs)
        assert (rs[0]["q"][0][3] in printed) == (action == "keys")
    p.click("[data-act=finalLesson]")
    for i in range(3 * len(rs)):
        p.locator("[data-act=answer]").first.click()
        p.click("[data-act=next]")
    p.wait_for_selector("[data-act=retry]")
    assert not errors, errors
    b.close()
print(
    "PASS",
    u,
    len(rs),
    "blocks",
    sum(len(t["words"]) for t in rs),
    "words",
    len(stems),
    "questions",
    3 * len(rs),
    "route-width checks, matching, notes, print DOM, assessment",
)
