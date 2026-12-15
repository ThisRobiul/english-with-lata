"""Local regression suite. Uses only isolated loopback servers and synthetic accounts."""

import os, sys, threading, csv, secrets
from pathlib import Path
from playwright.sync_api import sync_playwright
from werkzeug.serving import make_server
from werkzeug.middleware.dispatcher import DispatcherMiddleware
from flask import Flask
import logging

logging.getLogger("werkzeug").disabled = True
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
os.environ["EWL_TEST"] = "1"
from app import app, db, migrate, User, Batch, Item, generate_password_hash

pw = secrets.token_urlsafe()
with app.app_context():
    migrate()
    db.session.add(Batch(title="Reading circle", grade=6))
    db.session.flush()
    for r in ["owner", "student"]:
        db.session.add(
            User(
                name="qa_" + r,
                role=r,
                batch=1 if r == "student" else None,
                pwd=generate_password_hash(pw),
            )
        )
    db.session.add(
        Item(
            grade=6,
            paper=2,
            topic="Verb",
            fingerprint="test",
            body=dict(
                stem="Mina ___ daily.",
                options=["reads", "read", "reading", "to read"],
                marks=1,
                key="reads",
                why="একবচন",
            ),
        )
    )
    db.session.commit()


def server(folder):
    a = Flask("static_app", static_folder=str(folder / "public"), static_url_path="")
    a.add_url_rule("/", "home", lambda: a.send_static_file("index.html"))
    srv = make_server(
        "127.0.0.1", 0, DispatcherMiddleware(a, {"/classroom": app}), threaded=True
    )
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:" + str(srv.server_port)


url = server(root)
old = server(root.parent / "baseline") if (root.parent / "baseline").exists() else None
out = root.parent / "evidence"
out.mkdir(exist_ok=True)
errors = []
rows = []
with sync_playwright() as pwlib:
    browser = pwlib.chromium.launch(
        executable_path=os.getenv("CHROME", "/usr/bin/chromium"), args=["--no-sandbox"]
    )

    def new():
        page = browser.new_page()
        page.set_default_timeout(4000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route(
            "**/*",
            lambda route: (
                route.continue_()
                if route.request.url.startswith("http://127.0.0.1:")
                else route.abort()
            ),
        )
        return page

    p = new()

    def snap(name, p):
        p.wait_for_timeout(80)
        width = p.viewport_size["width"]
        overflow = p.evaluate("document.documentElement.scrollWidth-innerWidth")
        rows.append([name, width, overflow, "PASS" if overflow <= 0 else "FAIL"])
        p.screenshot(path=str(out / f"{name}-{width}.jpg"), quality=82, full_page=True)

    from datetime import datetime, timedelta, timezone

    def sign(role, width):
        page = new()
        page.set_viewport_size(dict(width=width, height=850))
        page.goto(url + "/classroom/login")
        page.locator("input[name=name]").first.fill("qa_" + role)
        page.locator("input[name=password]").first.fill(pw)
        page.locator("form button.btn").first.click()
        page.wait_for_selector("form[action$=logout]")
        return page

    owner = sign("owner", 1440)
    owner.click('[data-open="3"]')
    builder = owner.locator("#builder")
    builder.locator("[name=paper]").select_option("2")
    builder.locator("[name=title]").fill("Reading circle • Verb practice")
    builder.locator("[name=items]").check()
    for name, delta in [("start", -10), ("end", 45)]:
        value = datetime.now(timezone(timedelta(hours=6))) + timedelta(minutes=delta)
        builder.locator("[name=" + name + "]").fill(value.strftime("%Y-%m-%dT%H:%M"))
    builder.locator("form>button").click()
    owner.wait_for_selector('a[href$="/paper/1"]', state="attached")
    owner.goto(url + "/classroom/paper/1")
    assert "Mina" in owner.inner_text("main") and "একবচন" not in owner.inner_text(
        "main"
    )
    owner.pdf(path=str(out / "custom-paper.pdf"), format="A4")
    owner.goto(url + "/classroom/paper/1?key=1")
    assert "একবচন" in owner.inner_text("main")
    owner.pdf(path=str(out / "custom-key.pdf"), format="A4")
    pupil = sign("student", 390)
    pupil.click("button[name=begin]")
    pupil.check("input[value=reads]")
    pupil.locator('#save').filter(has_text='খসড়া সংরক্ষিত').wait_for(timeout=12000)
    pupil.reload()
    assert pupil.is_checked("input[value=reads]")
    snap("attempt", pupil)
    pupil.click("button[name=submit]")
    pupil.wait_for_selector("text=ফল প্রকাশের অপেক্ষায়।")
    assert "একবচন" not in pupil.inner_text("main")
    owner.goto(url + "/classroom/results/1")
    owner.locator("[name=feedback]").fill("Good use of the third person.")
    snap("mark", owner)
    owner.click("[name=release]")
    owner.wait_for_selector("form[action$=logout]")
    pupil.reload()
    pupil.wait_for_selector("text=ফল 1 / 1")
    snap("released", pupil)
    assert "একবচন" in pupil.inner_text("main")
    lab = new()
    lab.add_init_script(
        """window.lab={cls:0,lcp:0};new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.lab.cls+=e.value})).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>l.getEntries().forEach(e=>window.lab.lcp=Math.round(e.startTime))).observe({type:'largest-contentful-paint',buffered:true})"""
    )
    with open(root / "docs/lab.csv", "w") as f:
        w = csv.writer(f)
        w.writerow(["width", "loopback_lcp_ms", "layout_shift_sum", "resource_bytes"])
        for width in [360, 768, 1440]:
            lab.set_viewport_size(dict(width=width, height=844))
            lab.goto(url + "/")
            lab.wait_for_timeout(900)
            w.writerow(
                [
                    width,
                    *lab.evaluate(
                        "[lab.lcp,lab.cls,performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)]"
                    ),
                ]
            )
            lab.keyboard.press("Tab")
            assert lab.evaluate("document.activeElement.classList.contains('skip')")
            lab.keyboard.press("Enter")
            assert lab.evaluate("document.activeElement.id==='workspace'")
    print("Browser exam and keyboard smoke PASS", flush=True)
    for w in [360, 390, 768, 1024, 1440]:
        print(w, flush=True)
        size = dict(width=w, height=840 if w < 1000 else 960)
        p.set_viewport_size(size)
        if old:
            for key, path in [
                ("before-home", "/"),
                ("before-class", "/#class/6"),
                ("before-reader", "/#lesson/0"),
            ]:
                p.goto(old + path)
                snap(key, p)
        for key, path in [
            ("home", "/"),
            ("class", "/#Reading/6"),
            ("grammar", "/#Grammar/6"),
            ("writing", "/#Writing/6"),
            ("games", "/#games"),
            ("books", "/#books"),
            ("search", "/#search"),
            ("login", "/classroom/login"),
        ]:
            p.goto(url + path)
            snap(key, p)
            if key in ["grammar", "writing"]:
                p.locator("details").first.evaluate("e=>e.open=true")
                p.locator("details .line").first.click()
                p.wait_for_selector(".reader")
                snap(key + "-detail", p)
        p.goto(url + "/#home/6")
        p.wait_for_selector(".hero .btn")
        p.evaluate("localStorage.clear()")
        p.goto(url + "/#home/6")
        p.reload()
        p.locator(".hero .btn").click()
        p.wait_for_selector(".reader")
        snap("reader", p)
        p.locator("[data-act=take]").click()
        snap("quiz", p)
        for _ in range(18):
            p.locator("[data-act=answer]").first.click()
            p.locator("[data-act=next]").click()
        p.wait_for_selector("[data-act=retry]")
        snap("result", p)
        for user in ["owner", "student"]:
            q = new()
            q.set_viewport_size(size)
            q.goto(url + "/classroom/login")
            q.locator("input[name=name]").first.fill("qa_" + user)
            q.locator("input[name=password]").first.fill(pw)
            q.locator("form button.btn").first.click()
            q.wait_for_selector("form[action$=logout]")
            snap(user, q)
            if user == "owner":
                q.locator('[data-open="3"]').click()
                q.wait_for_selector("#tally")
                q.locator("#builder [name=paper]").select_option("2")
                q.locator("[name=items]").first.check()
                assert q.locator("#builder [name=total]").input_value() == "1"
                snap("builder", q)
            q.close()
    p.goto(url + "/#Reading/8")
    p.locator("details .line").nth(2).click()
    p.wait_for_selector(".reader")
    snap("poem", p)
    p.goto(url + "/#Writing/10")
    p.locator("details").last.locator("summary").click()
    p.locator("details .line").last.click()
    p.wait_for_selector("#journal")
    p.fill("#journal", "My practice")
    p.click("[data-act=note]")
    p.reload()
    assert p.input_value("#journal") == "My practice"
    p.goto(url + "/#search")
    p.fill("#lookup", "কাঁথা")
    assert p.locator("#hits .line").count() >= 1
    p.goto(url + "/#words/6")
    p.wait_for_selector(".word")
    p.locator("[data-act=keep]").first.click()
    p.goto(url + "/#me")
    p.wait_for_selector("[data-act=revisit]", state="attached")
    p.locator("details:has([data-act=revisit])").evaluate("e=>e.open=true")
    p.click("[data-act=revisit]")
    p.wait_for_selector("#choices")
    import json

    records = json.loads((root / "public/course.js").read_text().split("=", 1)[1][:-1])
    checks = []
    for w in [360, 768, 1440]:
        p.set_viewport_size(dict(width=w, height=820))
        for record in records:
            for g in ([9, 10] if record["g"] == 9 else [record["g"]]):
                h = "#study/" + record["id"] + "/" + str(g)
                p.goto(url + "/" + h)
                p.wait_for_function(
                    "id=>document.querySelector('[data-act=pin]')?.dataset.v===id",
                    arg=record["id"],
                )
                assert record["title"] in p.locator("main").inner_text()
                assert "undefined" not in p.locator("main").inner_text()
                assert p.locator(".word .usage").count() == len(record.get("words", []))
                overflow = p.evaluate("document.documentElement.scrollWidth-innerWidth")
                checks.append([w, h, overflow])
    with open(root / "docs/routes.csv", "w") as f:
        csv.writer(f).writerows([["width", "hash", "overflow"], *checks])
    print("study routes", len(checks), flush=True)
    assert all(x[2] <= 0 for x in checks)
    browser.close()
with open(root / "docs/viewport.csv", "w") as f:
    csv.writer(f).writerows([["screen", "width", "overflow", "result"], *rows])
print(len(rows), [r for r in rows if r[2] > 0], errors[:6])
assert not errors and not any(r[2] > 0 for r in rows if not r[0].startswith("before"))
