"""Private classroom. Serve under /classroom; all storage stays outside document root."""

import hashlib, os, secrets, time, json, re, io, csv, random
from pathlib import Path
from datetime import datetime, timedelta, timezone
from flask import (
    Flask,
    session,
    request,
    redirect,
    render_template,
    abort,
    g,
    flash,
    Response,
    url_for,
)
from flask_sqlalchemy import SQLAlchemy
from flask_wtf import CSRFProtect
from flask_wtf.csrf import CSRFError
from urllib.parse import urlsplit
from sqlalchemy import UniqueConstraint, update
from sqlalchemy.engine import URL
from sqlalchemy.exc import IntegrityError
from werkzeug.security import generate_password_hash, check_password_hash

base = Path(__file__).resolve().parent
dev = os.getenv("EWL_TEST") == "1"
private = base / "instance"
if not dev:
    private.mkdir(mode=0o700, exist_ok=True)


def private_file(name, value):
    path = private / name
    try:
        with os.fdopen(
            os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w"
        ) as f:
            f.write(value)
    except FileExistsError:
        pass
    return path.read_text().strip()


app = Flask(__name__, static_folder=None)
uri = (
    "sqlite:///:memory:"
    if dev
    else URL.create(
        "mysql+pymysql",
        username=os.environ["EWL_USER"],
        password=os.environ["EWL_PASS"],
        host="localhost",
        database=os.environ["EWL_DB"],
        query={"charset": "utf8mb4"},
    )
)
app.config.update(
    SECRET_KEY=(
        secrets.token_hex(32)
        if dev
        else private_file("session.key", secrets.token_hex(48))
    ),
    SQLALCHEMY_DATABASE_URI=uri,
    SQLALCHEMY_ENGINE_OPTIONS={"pool_pre_ping": True},
    SESSION_COOKIE_NAME="ewl_class",
    SESSION_COOKIE_SECURE=not dev,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    PERMANENT_SESSION_LIFETIME=timedelta(hours=2),
    MAX_CONTENT_LENGTH=250000,
    WTF_CSRF_TIME_LIMIT=7200,
    # Enforce the public HTTPS origin below independently of the Passenger port.
    WTF_CSRF_SSL_STRICT=False,
    TRUSTED_HOSTS=["localhost", "127.0.0.1"] if dev else ["english.shebayan.com"],
)
db = SQLAlchemy(app)
C = db.Column
I = db.Integer
S = db.String
T = db.Text


def fk(name, nullable=False):
    return C(I, db.ForeignKey(name + ".id"), nullable=nullable, index=True)


class User(db.Model):
    id = C(I, primary_key=True)
    name = C(S(48), unique=True)
    pwd = C(S(255))
    role = C(S(12))
    batch = fk("batch", True)
    epoch = C(I, default=1)


class Batch(db.Model):
    id = C(I, primary_key=True)
    title = C(S(120))
    grade = C(I)
    active = C(db.Boolean, default=True)


class Invite(db.Model):
    id = C(I, primary_key=True)
    digest = C(S(64), unique=True)
    expires = C(I)
    batch = fk("batch", True)
    reset = fk("user", True)
    used = C(db.Boolean, default=False)


class Item(db.Model):
    id = C(I, primary_key=True)
    grade = C(I)
    paper = C(I)
    topic = C(S(130))
    body = C(db.JSON)
    active = C(db.Boolean, default=True)
    fingerprint = C(S(64), unique=True)


class Task(db.Model):
    id = C(I, primary_key=True)
    batch = fk("batch")
    title = C(S(140))
    opens = C(I)
    ends = C(I)
    minutes = C(I)
    snapshot = C(db.JSON)
    total = C(I)
    kind = C(S(20))


class Attempt(db.Model):
    id = C(I, primary_key=True)
    student = fk("user")
    task = fk("task")
    deadline = C(I)
    answers = C(db.JSON)
    closed = C(db.Boolean, default=False)
    score = C(I)
    manual = C(I)
    feedback = C(T)
    released = C(db.Boolean, default=False)
    version = C(I, default=1, nullable=False)
    __table_args__ = (UniqueConstraint("student", "task"),)
    __mapper_args__ = {"version_id_col": version}


class Event(db.Model):
    id = C(I, primary_key=True)
    at = C(I, index=True)
    action = C(S(50))
    actor = C(I)
    bucket = C(S(64), index=True)


class Post(db.Model):
    id = C(I, primary_key=True)
    title = C(S(120))
    body = C(T)
    status = C(S(25))
    grade = C(I)
    paper = C(I)
    previous = fk("post", True)


def now():
    return int(time.time())


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def audit(action):
    db.session.add(Event(at=now(), action=action, actor=g.user.id if g.user else None))


def migrate():
    db.create_all()
    if not dev and not User.query.filter_by(role="owner").first():
        token = private_file("activate-once.txt", secrets.token_urlsafe(32))
        if not Invite.query.filter_by(digest=digest(token)).first():
            db.session.add(Invite(digest=digest(token), expires=now() + 86400))
            db.session.commit()


app.cli.command("migrate")(migrate)


def get(cls, i, lock=False):
    obj = db.session.get(cls, i, with_for_update=lock)
    if not obj:
        abort(404)
    return obj


def field(k, size=120, optional=False):
    v = request.form.get(k, "").strip()
    if (not v and not optional) or len(v) > size:
        abort(400)
    return v


def num(k, lo=1, hi=100000000):
    v = field(k)
    if not v.isascii() or not v.isdigit() or not lo <= int(v) <= hi:
        abort(400)
    return int(v)


def password():
    p = field("password", 128)
    if len(p) < 12:
        abort(400)
    return generate_password_hash(p, method="scrypt")


def go(msg=""):
    if msg:
        flash(msg)
    return redirect(url_for("home"), 303)


def view(page, **kw):
    return render_template("class.html", page=page, u=g.user, **kw)


def guard(owner=False):
    if not g.user or owner and g.user.role != "owner":
        abort(403)


def dt(k):
    try:
        return int(
            datetime.strptime(field(k), "%Y-%m-%dT%H:%M")
            .replace(tzinfo=timezone(timedelta(hours=6)))
            .timestamp()
        )
    except ValueError:
        abort(400)


@app.template_filter("date")
def date(t):
    return datetime.fromtimestamp(t, timezone(timedelta(hours=6))).strftime(
        "%d %b %Y %H:%M"
    )


@app.before_request
def protect():
    if not dev and not request.is_secure:
        abort(403)
    g.user = db.session.get(User, session["uid"]) if session.get("uid") else None
    if g.user and g.user.epoch != session.get("epoch"):
        session.clear()
        g.user = None
    if request.method == "POST":
        auth = request.endpoint in ("login", "activate")
        bucket = digest(
            app.secret_key
            + str(request.remote_addr)
            + ("login" if auth else str(session.get("uid")))
        )
        if Event.query.filter(
            Event.bucket == bucket, Event.at > now() - 300
        ).count() >= (12 if auth else 150):
            abort(429)
        Event.query.filter(Event.at < now() - 600, Event.action == "limit").delete()
        db.session.add(Event(at=now(), action="limit", bucket=bucket))
        db.session.commit()


CSRFProtect(app)


@app.before_request
def verify_public_origin():
    if request.method in {"POST", "PUT", "PATCH", "DELETE"} and request.is_secure:
        expected = "localhost" if dev else "english.shebayan.com"
        origin = request.headers.get("Origin") or request.referrer
        if not origin:
            raise CSRFError("Origin missing")
        try:
            parts = urlsplit(origin)
            if (
                parts.scheme != "https"
                or parts.hostname != expected
                or parts.port not in (None, 443)
                or parts.username is not None
            ):
                raise CSRFError("Origin rejected")
        except ValueError:
            raise CSRFError("Origin rejected")


@app.after_request
def headers(r):
    r.headers.update(
        {
            "Cache-Control": "private, no-store",
            "X-Robots-Tag": "noindex",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "same-origin",
            "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
        }
    )
    return r


from sqlalchemy.orm.exc import StaleDataError


@app.errorhandler(StaleDataError)
@app.errorhandler(IntegrityError)
def conflict(e):
    db.session.rollback()
    return "তথ্য বদলেছে বা আগেই আছে। আবার খুলুন।", 409


@app.errorhandler(400)
@app.errorhandler(403)
@app.errorhandler(404)
@app.errorhandler(429)
def fail(e):
    if isinstance(e, CSRFError):
        reason = {
            "The CSRF token is missing.": "ফর্মে নিরাপত্তা টোকেন নেই।",
            "The CSRF session token is missing.": "সেশন কুকি পাওয়া যায়নি।",
            "The CSRF token has expired.": "ফর্মের সময় শেষ।",
            "The CSRF token is invalid.": "ফর্মের স্বাক্ষর মেলেনি।",
            "The CSRF tokens do not match.": "অন্য ট্যাবে সেশন বদলেছে।",
            "Origin missing": "ব্রাউজার সাইটের উৎস পাঠায়নি।",
            "Origin rejected": "ফর্মের উৎস মেলেনি।",
        }.get(e.description, "সেশন যাচাই হয়নি।")
        flash(reason + " লগইন পাতাটি নতুন করে খুলুন।")
    elif e.code == 429:
        flash("চেষ্টার সীমা শেষ। ৫ মিনিট পর চেষ্টা করুন।")
    elif request.endpoint == "activate":
        flash(
            "কোডটি সঠিক, অব্যবহৃত ও ২৪ ঘণ্টার মধ্যে আছে কি না দেখুন।"
            if e.code == 403
            else "আইডিতে ৩–৪৮টি ইংরেজি অক্ষর, সংখ্যা, _ বা - দিন। স্পেস বা ইমেইল নয়। পাসওয়ার্ড ১২–১২৮ অক্ষর দিন।"
        )
    return view("error", code=e.code), e.code


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "GET":
        return view("login")
    user = User.query.filter_by(name=field("name", 48)).first()
    if not check_password_hash(user.pwd if user else dummy, field("password", 128)):
        return view("login", error=True), 403
    session.clear()
    session.permanent = True
    session.update(uid=user.id, epoch=user.epoch)
    return go()


dummy = generate_password_hash(secrets.token_hex())


@app.post("/activate")
def activate():
    token = (
        Invite.query.filter_by(digest=digest(field("token"))).with_for_update().first()
    )
    if not token or token.used or token.expires <= now():
        abort(403)
    token.used = True
    if token.reset:
        u = get(User, token.reset)
        u.pwd = password()
        u.epoch += 1
    else:
        name = field("name", 48)
        if not re.fullmatch("[A-Za-z0-9_-]{3,48}", name):
            abort(400)
        if not token.batch and User.query.filter_by(role="owner").first():
            abort(403)
        if token.batch and not get(Batch, token.batch).active:
            abort(403)
        db.session.add(
            User(
                name=name,
                pwd=password(),
                role="student" if token.batch else "owner",
                batch=token.batch,
            )
        )
    audit("activate")
    db.session.commit()
    if not dev and not token.batch and not token.reset:
        (private / "activate-once.txt").unlink(missing_ok=True)
    session.clear()
    return go("সক্রিয় হয়েছে। লগইন করুন।")


@app.post("/logout")
def logout():
    guard()
    g.user.epoch += 1
    db.session.commit()
    session.clear()
    return go()


@app.post("/password")
def change():
    guard()
    if not check_password_hash(g.user.pwd, field("old")):
        abort(403)
    g.user.pwd = password()
    g.user.epoch += 1
    db.session.commit()
    session.clear()
    return go()


@app.get("/")
def home():
    u = g.user
    if not u:
        return redirect(url_for("login"))
    if u.role == "owner":
        return view(
            "owner",
            pending=Attempt.query.filter_by(closed=True, released=False).count(),
            scheduled=Task.query.filter(Task.opens > now()).count(),
            batches=Batch.query.all(),
            students=User.query.filter_by(role="student").all(),
            tasks=Task.query.order_by(Task.id.desc()).all(),
            items=Item.query.order_by(Item.id.desc()).all(),
            posts=Post.query.order_by(Post.id.desc()).all(),
            events=Event.query.filter(Event.action != "limit")
            .order_by(Event.id.desc())
            .limit(15),
        )
    b = get(Batch, u.batch)
    return view(
        "student",
        b=b,
        tasks=Task.query.filter_by(batch=b.id).all() if b.active else [],
        posts=(
            Post.query.filter_by(grade=b.grade, status="published").all()
            if b.active
            else []
        ),
        attempts={a.task: a for a in Attempt.query.filter_by(student=u.id)},
        now=now(),
    )


@app.post("/batch")
def batch():
    guard(True)
    if "id" in request.form:
        b = get(Batch, num("id"))
        b.active = not b.active
    else:
        db.session.add(Batch(title=field("title"), grade=num("grade", 6, 10)))
    audit("batch")
    db.session.commit()
    return go()


@app.post("/invite")
def invite():
    guard(True)
    code = secrets.token_urlsafe(22)
    b = uid = None
    if "reset" in request.form:
        u = get(User, num("reset"))
        if u.role != "student":
            abort(403)
        uid = u.id
        Invite.query.filter_by(reset=uid).update({"used": True})
    else:
        b = get(Batch, num("batch")).id
    db.session.add(
        Invite(batch=b, reset=uid, digest=digest(code), expires=now() + 86400)
    )
    audit("invite")
    db.session.commit()
    return view("invite", code=code)


@app.post("/post")
def post():
    guard(True)
    protected = request.form.get("status") in ("teacher_reviewed", "published")
    if protected and (
        request.form.get("original") != "yes" or request.form.get("reviewed") != "yes"
    ):
        flash("শিক্ষক যাচাই ও মৌলিক লেখার নিশ্চয়তা প্রয়োজন। অনিশ্চিত হলে খসড়া রাখুন।")
        return view("error", code=400), 400
    prev = None
    if request.form.get("previous"):
        prev = get(Post, num("previous"))
        prev.status = "archived"
    status = field("status")
    if status not in [
        "draft",
        "review_ready",
        "teacher_reviewed",
        "published",
        "archived",
    ]:
        abort(400)
    db.session.add(
        Post(
            previous=prev.id if prev else None,
            title=field("title"),
            body=field("body", 12000),
            paper=num("paper", 1, 2),
            grade=num("grade", 6, 10),
            status=status,
        )
    )
    db.session.flush()
    if protected:
        audit("teacher attested original " + status)
    else:
        audit("content " + status)
    db.session.commit()
    return go()


def question(stem, options, key, why, marks):
    opts = [o.strip() for o in options.split("|")] if options else []
    if (
        not stem
        or len(stem) > 3000
        or not why
        or not 1 <= marks <= 100
        or (
            opts
            and (len(opts) != 4 or len(set(opts)) != 4 or "" in opts or key not in opts)
        )
    ):
        abort(400)
    return dict(stem=stem, options=opts, key=key, why=why, marks=marks)


@app.post("/item")
def item():
    guard(True)
    if "archive" in request.form:
        get(Item, num("archive")).active = False
    else:
        q = question(
            field("stem", 3000),
            field("options", 1200, True),
            field("key", 2000),
            field("why", 2000),
            num("marks", 1, 100),
        )
        grade = num("grade", 6, 10)
        paper = num("paper", 1, 2)
        db.session.add(
            Item(
                grade=grade,
                paper=paper,
                topic=field("topic"),
                body=q,
                fingerprint=digest(
                    str(grade) + str(paper) + " ".join(q["stem"].casefold().split())
                ),
            )
        )
    audit("bank")
    db.session.commit()
    return go()


@app.get("/bank-export")
def bank_export():
    guard(True)
    entries = [
        dict(id=i.id, grade=i.grade, paper=i.paper, topic=i.topic, **i.body)
        for i in Item.query.filter_by(active=True).order_by(Item.id)
    ]
    return Response(
        json.dumps(dict(version=1, questions=entries), ensure_ascii=False),
        mimetype="application/json",
        headers={"Content-Disposition": "attachment; filename=teaching-bank.json"},
    )


@app.post("/bank-import")
def bank_import():
    guard(True)
    text = (
        field("csv", 75000).replace("\r\n", "\n").replace("\r", "\n").lstrip("\ufeff")
    )
    if not text:
        abort(400)
    rows = []
    seen = set()
    try:
        lines = list(csv.reader(io.StringIO(text), strict=True))
        if not 1 <= len(lines) <= 100:
            abort(400)
        for no, line in enumerate(lines, 1):
            grade, paper, topic, stem, options, key, why, marks = [
                x.strip() for x in line
            ]
            if (
                grade not in ("6", "7", "8", "9", "10")
                or paper not in ("1", "2")
                or not 0 < len(topic) <= 120
                or not 0 < len(key) <= 2000
                or len(why) > 2000
                or len(options) > 1200
            ):
                abort(400)
            q = question(stem, options, key, why, int(marks))
            fp = digest(grade + paper + " ".join(stem.casefold().split()))
            if fp in seen or Item.query.filter_by(fingerprint=fp).first():
                return go(f"সারি {no} আগেই আছে। এই ফাইল থেকে কিছু যোগ হয়নি।")
            seen.add(fp)
            rows.append(
                Item(
                    grade=int(grade),
                    paper=int(paper),
                    topic=topic,
                    body=q,
                    fingerprint=fp,
                )
            )
    except (ValueError, csv.Error):
        return go("আটটি কলাম ও সঠিক নম্বর দিন। কিছু যোগ হয়নি।")
    if request.form.get("confirm") != digest(text):
        return view("preview", rows=rows, raw=text, checksum=digest(text))
    db.session.add_all(rows)
    audit("import " + str(len(rows)))
    db.session.commit()
    return go(f"{len(rows)}টি প্রশ্ন যুক্ত হয়েছে।")


def exact_paper(rows, count, total):
    """Choose distinct items with the requested count and marks in priority order."""
    if not 1 <= count <= min(len(rows), 50) or not count <= total <= count * 100:
        return []
    reachable = [1] + [0] * count
    parent = {}
    mask = (1 << (total + 1)) - 1
    for ix, row in enumerate(rows):
        marks = row.body["marks"]
        for n in range(min(count, ix + 1), 0, -1):
            fresh = (reachable[n - 1] << marks) & mask & ~reachable[n]
            reachable[n] |= fresh
            while fresh:
                bit = fresh & -fresh
                parent[n, bit.bit_length() - 1] = row
                fresh ^= bit
        if (count, total) in parent:
            result = []
            for n in range(count, 0, -1):
                pick = parent[n, total]
                result.append(pick)
                total -= pick.body["marks"]
            return result[::-1]
    return []


@app.post("/schedule")
def schedule():
    guard(True)
    b = get(Batch, num("batch"))
    paper = num("paper", 1, 2)
    kind = field("kind")
    if not b.active or kind not in ["Exam", "Homework"]:
        abort(400)
    pool = Item.query.filter_by(grade=b.grade, paper=paper, active=True)
    if request.form.get("topic"):
        pool = pool.filter_by(topic=field("topic"))
    ids = request.form.getlist("items")
    if ids:
        if len(ids) > 50 or not all(
            i.isascii() and i.isdigit() and len(i) < 10 for i in ids
        ):
            abort(400)
        rows = pool.filter(Item.id.in_(ids)).all()
        if len(rows) != len(ids) or set(ids) != {str(x.id) for x in rows}:
            abort(400)
        rows = sorted(rows, key=lambda x: ids.index(str(x.id)))
    else:
        count = num("count", 1, 50)
        rows = pool.order_by(Item.id).all()
        if count > len(rows):
            return go(
                f"প্রয়োজন {count}টি, পাওয়া গেছে {len(rows)}টি। আরও {count-len(rows)}টি প্রশ্ন প্রয়োজন।"
            )
        seed = field("seed", 48, True)
        if seed:
            rows.sort(key=lambda x: digest(seed + "-" + str(x.id)))
        else:
            random.SystemRandom().shuffle(rows)
        rows = exact_paper(rows, count, num("total", 1, 5000))
        if not rows:
            return go(
                "এই প্রশ্নসংখ্যা ও মোট নম্বর একসঙ্গে মেলেনি। নম্বর বদলান বা নিজে প্রশ্ন বাছুন।"
            )
    total = sum(i.body["marks"] for i in rows)
    start = dt("start")
    end = dt("end")
    if (
        total != num("total", 1, 5000)
        or not start < end
        or end <= now()
        or end >= 2147483647
        or len(rows) > 50
    ):
        abort(400)
    db.session.add(
        Task(
            batch=b.id,
            title=field("title"),
            kind=kind,
            opens=start,
            ends=end,
            total=total,
            minutes=num("minutes", 1, 43200),
            snapshot=[
                dict(x.body, item_id=x.id, topic=x.topic, paper=x.paper, version=1)
                for x in rows
            ],
        )
    )
    audit("schedule")
    db.session.commit()
    return go()


def seal(a, t):
    if not a.closed:
        a.score = sum(
            q["marks"]
            for i, q in enumerate(t.snapshot)
            if q["options"] and a.answers.get(str(i)) == q["key"]
        )
        a.manual = None if any(not q["options"] for q in t.snapshot) else 0
        a.closed = True


@app.route("/work/<int:i>", methods=["GET", "POST"])
def work(i):
    guard()
    t = get(Task, i)
    u = g.user
    if u.role != "student" or u.batch != t.batch or not get(Batch, t.batch).active:
        abort(403)
    a = Attempt.query.filter_by(task=i, student=u.id).with_for_update().first()
    if request.method == "POST":
        if not a:
            if not t.opens <= now() < t.ends or "begin" not in request.form:
                abort(403)
            a = Attempt(
                task=i,
                student=u.id,
                deadline=min(t.ends, now() + 60 * t.minutes),
                answers={},
            )
            db.session.add(a)
        elif not a.closed:
            if now() >= a.deadline:
                seal(a, t)
            elif "begin" not in request.form:
                a.answers = {
                    str(j): field(str(j), 4000, True) for j in range(len(t.snapshot))
                }
                if "submit" in request.form:
                    seal(a, t)
        db.session.commit()
        if "auto" in request.form:
            return {"closed": a.closed, "saved": not a.closed}
        return redirect(url_for("work", i=i), 303)
    if not a:
        abort(403)
    if not a.closed and now() >= a.deadline:
        seal(a, t)
        db.session.commit()
    return view("work", t=t, a=a)


@app.get("/paper/<int:i>")
def paper(i):
    guard(True)
    t = get(Task, i)
    return view("paper", t=t, key=request.args.get("key") == "1")


@app.get("/results/<int:i>")
def results(i):
    guard(True)
    t = get(Task, i)
    rows = Attempt.query.filter_by(task=i).all()
    for a in rows:
        if not a.closed and now() >= a.deadline:
            seal(a, t)
    db.session.commit()
    names = {a.student: get(User, a.student).name for a in rows}
    if "csv" in request.args:
        f = io.StringIO()
        w = csv.writer(f)
        w.writerow(["Student code", "Auto", "Written", "Released"])
        for a in rows:
            w.writerow(["ID " + names[a.student], a.score, a.manual, a.released])
        return Response(
            f.getvalue(),
            mimetype="text/csv",
            headers={"Content-Disposition": "attachment; filename=results.csv"},
        )
    return view("results", t=t, rows=rows, names=names)


@app.post("/mark/<int:i>")
def mark(i):
    guard(True)
    a = get(Attempt, i, True)
    t = get(Task, a.task)
    if not a.closed or a.released:
        abort(403)
    a.manual = num("manual", 0, sum(q["marks"] for q in t.snapshot if not q["options"]))
    a.feedback = field("feedback", 3000, True)
    a.released = "release" in request.form
    audit("release" if a.released else "mark")
    db.session.commit()
    return go()


if __name__ == "__main__":
    if not dev:
        raise RuntimeError("Use Passenger")
    with app.app_context():
        migrate()
    app.run(port=5055)
