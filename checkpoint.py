"""Private pre-deployment snapshot. CLI only, run from the isolated application root."""

import os, sys
from pathlib import Path
import json, hashlib, zipfile, datetime


def snapshot():
    import pymysql

    os.umask(0o077)
    root = Path(__file__).resolve().parent
    if root.parent != Path.home().resolve() or not root.name.startswith("ewl-app-"):
        return "Wrong app root"
    web = root.with_name(root.name.replace("ewl-app-", "ewl-web-"))
    if (
        web.is_symlink()
        or not (web / "index.html").is_file()
        or "English with Lot"
        not in (web / "index.html").read_text().replace("Lata", "Lota")
    ):
        return "Unconfirmed web root"
    if not os.environ.get("EWL_DB"):
        return "Database configuration not supplied to CLI"
    if not os.environ["EWL_DB"].endswith("_ewl61d3") or not os.environ[
        "EWL_USER"
    ].endswith("_ewlu61d3"):
        return "Unconfirmed database"
    conn = pymysql.connect(
        host="localhost",
        user=os.environ["EWL_USER"],
        password=os.environ["EWL_PASS"],
        database=os.environ["EWL_DB"],
        charset="utf8mb4",
    )
    target = (
        root
        / "instance"
        / ("pre-v3-" + datetime.datetime.now().strftime("%Y%m%d%H%M%S") + ".zip")
    )
    required = {"user", "batch", "task", "attempt", "item", "invite", "post", "event"}
    counts = {}
    with conn.cursor() as cur:
        cur.execute("START TRANSACTION WITH CONSISTENT SNAPSHOT")
        cur.execute("SHOW TABLES")
        tables = {r[0] for r in cur.fetchall()}
        required.update(tables.intersection({'learner','round','award','reward_config'}))
        if 'practice_result' in tables:
            required.add('practice_result')
        if tables != required:
            return "Unexpected schema"
        with zipfile.ZipFile(target, "x", zipfile.ZIP_DEFLATED) as z:
            for t in sorted(required):
                cur.execute("SHOW CREATE TABLE `" + t + "`")
                ddl = cur.fetchone()[1]
                cur.execute("SELECT * FROM `" + t + "`")
                rows = cur.fetchall()
                counts[t] = len(rows)
                z.writestr(
                    t + ".json",
                    json.dumps(
                        [ddl, [d[0] for d in cur.description], rows], ensure_ascii=False
                    ),
                )
            for f in [
                root / "app.py",
                root / "passenger_wsgi.py",
                root / "requirements.txt",
                root / "scorebook.py",
                root / "learning.py",
                root / "weekly_report.py",
                root / "templates/learning.html",
                root / "templates/student.html",
                root / "templates/class.html",
                *web.iterdir(),
            ]:
                if f.is_file() and not f.is_symlink():
                    z.write(
                        f,
                        (
                            ("public/" + f.name)
                            if f.parent == web
                            else "app/" + str(f.relative_to(root))
                        ),
                    )
    conn.rollback()
    conn.close()
    with zipfile.ZipFile(target) as z:
        if z.testzip() or any(
            len(json.loads(z.read(t + ".json"))[2]) != n for t, n in counts.items()
        ):
            return "Archive failed verification"
    sha = hashlib.sha256(target.read_bytes()).hexdigest()
    target.with_suffix(".sha256").write_text(sha)
    return "Verified " + sha + " " + json.dumps(counts)


if __name__ == "__main__":
    try:
        print(snapshot())
    except Exception as exc:
        print("Snapshot stopped", type(exc).__name__)
