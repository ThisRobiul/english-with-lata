import os, secrets, re

os.environ["EWL_TEST"] = "1"
from app import *
from bs4 import BeautifulSoup

app.testing = True
pw = secrets.token_urlsafe(24)


def send(c, url, expected=303, **data):
    page = c.get("/login")
    data["csrf_token"] = BeautifulSoup(page.data, "html.parser").select_one(
        "[name=csrf_token]"
    )["value"]
    r = c.post(url, data=data)
    assert r.status_code == expected, (url, r.status_code)
    return r


def test_classroom():
    with app.app_context():
        migrate()
        migrate()
        seed = secrets.token_urlsafe(24)
        db.session.add(Invite(digest=digest(seed), expires=now() + 50))
        db.session.commit()
    teacher, student, other = [app.test_client() for _ in range(3)]
    assert teacher.post("/batch").status_code == 400
    send(teacher, "/activate", token=seed, name="teacher", password=pw)
    send(teacher, "/login", name="teacher", password=pw)
    assert teacher.get("/").status_code == 200
    for i, c in enumerate([student, other], 1):
        send(teacher, "/batch", grade=6, title="Room " + str(i))
        r = send(teacher, "/invite", 200, batch=i)
        code = BeautifulSoup(r.data, "html.parser").select_one("article p").text
        send(c, "/activate", name="learner" + str(i), token=code, password=pw)
        send(c, "/activate", 403, name="no", token=code, password=pw)
        send(c, "/login", name="learner" + str(i), password=pw)
        assert c.get("/").status_code == 200
        send(c, "/batch", 403, title="bad", grade=6)
    send(
        teacher,
        "/post",
        title="hidden-note",
        body="text",
        status="draft",
        grade=6,
        paper=1,
    )
    assert b"hidden-note" not in student.get("/").data
    send(
        teacher,
        "/post",
        previous=1,
        title="shown-note",
        body="<script>inert</script>",
        status="published",
        grade=6,
        paper=1,
    )
    assert b"&lt;script&gt;" in student.get("/").data
    for stem, opts, key in [
        ("One plus one", "one|two|three|four", "two"),
        ("Explain", "", "restricted-rubric"),
    ]:
        send(
            teacher,
            "/item",
            grade=6,
            paper=1,
            topic="test",
            stem=stem,
            options=opts,
            key=key,
            why="teacher-only",
            marks=2,
        )
    fmt = lambda n: datetime.fromtimestamp(now() + 21600 + n, timezone.utc).strftime(
        "%Y-%m-%dT%H:%M"
    )
    params = dict(
        batch=1,
        title="test",
        paper=1,
        kind="Exam",
        start=fmt(-120),
        end=fmt(600),
        minutes=5,
        items=["1", "2"],
    )
    send(teacher, "/schedule", 400, total=3, **params)
    send(teacher, "/schedule", total=4, **params)
    send(teacher, "/schedule", total=4, **params)
    send(teacher, "/item", archive=1)
    assert teacher.get("/").status_code == 200
    assert b"teacher-only" not in teacher.get("/paper/1").data
    assert b"teacher-only" in teacher.get("/paper/1?key=1").data
    assert student.get("/paper/1?key=1").status_code == 403
    assert student.get("/results/1?csv=1").status_code == 403
    send(other, "/work/1", 403, begin=1)
    send(student, "/work/1", begin=1)
    assert b"teacher-only" not in student.get("/work/1").data
    send(student, "/work/1", 200, auto=1, **{"0": "two", "1": "my answer"})
    assert b"my answer" in student.get("/work/1").data
    send(student, "/work/1", submit=1, **{"0": "two", "1": "my answer"})
    send(student, "/work/1", submit=1, **{"0": "one"})
    assert b"restricted-rubric" not in student.get("/work/1").data
    assert b"my answer" in teacher.get("/results/1").data
    send(teacher, "/mark/1", 400, manual=3)
    send(teacher, "/mark/1", manual=1, feedback="reviewed", release=1)
    assert b"3 / 4" in student.get("/work/1").data
    assert other.get("/work/1").status_code == 403
    assert b"learner1" in teacher.get("/results/1?csv=1").data
    send(student, "/work/2", begin=1)
    with app.app_context():
        a = db.session.get(Attempt, 2)
        a.deadline = now() - 1
        db.session.commit()
    send(student, "/work/2", submit=1, **{"0": "two"})
    with app.app_context():
        assert db.session.get(Attempt, 2).score == 0
    send(student, "/logout")
    assert student.get("/work/1").status_code == 403


def test_expiry_reset_headers_and_limits():
    with app.app_context():
        db.drop_all()
        migrate()
        owner = User(name="tester", role="owner", pwd=generate_password_hash(pw))
        db.session.add(owner)
        db.session.add(Invite(digest=digest("expired"), expires=now() - 1))
        db.session.commit()
    c = app.test_client()
    send(c, "/activate", 403, name="new", password=pw, token="expired")
    send(c, "/login", 403, name="' OR 1=1", password=pw)
    send(c, "/login", name="tester", password=pw)
    send(c, "/batch", grade=7, title="Batch")
    r = send(c, "/invite", 200, batch=1)
    secret = BeautifulSoup(r.data, "html.parser").select_one("article p").text
    learner = app.test_client()
    send(learner, "/activate", name="user7", password=pw, token=secret)
    send(learner, "/login", name="user7", password=pw)
    r = send(c, "/invite", 200, reset=2)
    reset = BeautifulSoup(r.data, "html.parser").select_one("article p").text
    new = secrets.token_urlsafe()
    send(app.test_client(), "/activate", token=reset, password=new)
    assert learner.get("/").status_code == 302
    send(learner, "/login", 403, name="user7", password=pw)
    send(learner, "/login", name="user7", password=new)
    r = learner.get("/")
    assert "no-store" in r.headers["Cache-Control"]
    assert "frame-ancestors 'none'" in r.headers["Content-Security-Policy"]
    assert r.headers["X-Robots-Tag"] == "noindex"
    for path in [
        "/.env",
        "/.git/config",
        "/instance/activate-once.txt",
        "/backup.sql",
        "/setup",
    ]:
        assert learner.get(path).status_code == 404
    for i in range(6):
        r = c.post("/login", data={})
    assert r.status_code == 429


def test_https_activation():
    with app.app_context():
        db.drop_all()
        migrate()
        token = secrets.token_urlsafe(32)
        db.session.add(Invite(digest=digest(token), expires=now() + 60))
        db.session.commit()
    c = app.test_client()
    origin = "https://localhost"
    page = c.get("/login", base_url=origin)
    csrf = BeautifulSoup(page.data, "html.parser").select_one("[name=csrf_token]")[
        "value"
    ]
    data = dict(csrf_token=csrf, token=token, name="sample_owner", password=pw)

    def submit(ref, **kwargs):
        return c.post(
            "/activate",
            base_url=origin,
            headers={"Referer": ref} if ref else {},
            data={**data, **kwargs},
        )

    assert submit(None).status_code == 400
    assert submit("https://elsewhere.invalid/").status_code == 400
    assert page.headers["Referrer-Policy"] == "same-origin"
    assert submit(origin + "/login", name="test name").status_code == 400
    assert submit(origin + "/login").status_code == 303
    with app.app_context():
        assert User.query.filter_by(role="owner").count() == 1


def test_https_origin_on_proxy():
    with app.app_context():
        db.drop_all()
        migrate()
    c = app.test_client()
    origin = "https://localhost"
    page = c.get("/login", base_url=origin)
    csrf = BeautifulSoup(page.data, "html.parser").select_one("[name=csrf_token]")[
        "value"
    ]
    data = dict(
        csrf_token=csrf,
        token="invalid-synthetic-check",
        name="SyntheticCheck",
        password=pw,
    )

    def post(host, body):
        return c.post("/activate", base_url=origin, data=body, headers={"Origin": host})

    for h in [
        "https://localhost.invalid",
        "http://localhost",
        "https://localhost:8443",
        "null",
    ]:
        assert post(h, data).status_code == 400
    assert post(origin, {**data, "csrf_token": "wrong"}).status_code == 400
    assert post(origin, data).status_code == 403
    with app.app_context():
        assert User.query.count() == 0
