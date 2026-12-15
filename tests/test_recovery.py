"""Round trip the checkpoint row format with synthetic SQLite only. No live input."""

import json, zipfile, hashlib, io, os

os.environ["EWL_TEST"] = "1"
from app import app, db, dev
from sqlalchemy import create_engine, select
import pytest


def rebuild(data, expected):
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError("Archive digest mismatch")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        assert z.testzip() is None
        tables = db.metadata.sorted_tables
        assert {t.name + ".json" for t in tables} == set(z.namelist())
        target = create_engine("sqlite://")
        db.metadata.create_all(target)
        with target.begin() as conn:
            conn.exec_driver_sql("PRAGMA foreign_keys=ON")
            for table in tables:
                # DDL from the archive is never executed.
                _, columns, rows = json.loads(z.read(table.name + ".json"))
                assert columns == list(table.columns.keys())
                normalized = [dict(zip(columns, row, strict=True)) for row in rows]
                for r in normalized:
                    for col in table.columns:
                        if isinstance(col.type, db.JSON) and isinstance(
                            r[col.name], str
                        ):
                            r[col.name] = json.loads(r[col.name])
                if normalized:
                    conn.execute(table.insert(), normalized)
                assert [
                    dict(x) for x in conn.execute(select(table)).mappings()
                ] == normalized
            assert conn.exec_driver_sql("PRAGMA foreign_key_check").fetchall() == []
            assert conn.exec_driver_sql("PRAGMA integrity_check").scalar() == "ok"
            attempt = (
                conn.execute(select(db.metadata.tables["attempt"])).mappings().one()
            )
            assert (
                attempt["answers"] == {"0": "reads"}
                and attempt["score"] == 1
                and attempt["released"]
            )
        target.dispose()


def test_disposable_round_trip():
    assert dev
    mock = dict(
        batch=dict(id=1, title="QA", grade=6),
        user=dict(id=2, batch=1, role="student", name="trial"),
        item=dict(
            id=1, grade=6, paper=2, body=dict(stem="Mina ___ daily.", key="reads")
        ),
        task=dict(
            id=3, batch=1, snapshot=[dict(stem="Mina ___ daily.", key="reads")], total=1
        ),
        attempt=dict(
            id=4,
            task=3,
            student=2,
            answers={"0": "reads"},
            closed=True,
            score=1,
            manual=0,
            released=True,
        ),
        event=dict(id=5, action="practice"),
        invite=dict(id=6, batch=1, used=True),
        post=dict(id=7, title="পরীক্ষা", status="draft"),
    )
    source = create_engine("sqlite://")
    db.metadata.create_all(source)
    buf = io.BytesIO()
    with source.begin() as c, zipfile.ZipFile(buf, "w") as z:
        for table in db.metadata.sorted_tables:
            c.execute(table.insert(), mock[table.name])
            result = c.exec_driver_sql('SELECT * FROM "' + table.name + '"')
            z.writestr(
                table.name + ".json",
                json.dumps(["ignored", list(result.keys()), [list(r) for r in result]]),
            )
    source.dispose()
    archive = buf.getvalue()
    fingerprint = hashlib.sha256(archive).hexdigest()
    rebuild(archive, fingerprint)
    with pytest.raises(ValueError):
        rebuild(archive[:-1], fingerprint)
