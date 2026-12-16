import json, csv, re, hashlib
from pathlib import Path

base = Path("public")
catalog = json.loads((base / "syllabus.js").read_text().split("=", 1)[1][:-1])
records = []


def values(k):
    for l in Path("content/" + k + ".psv").read_text().splitlines():
        assert "<" not in l and ">" not in l
        g, u, *v = l.split("|")
        yield int(g), int(u), v


def add(g, u, kind, t, **kw):
    b = ("C0" + str(g) if g < 9 else "C0910") + ("_EFT" if kind == "Reading" else "_GC")
    topic, start, cat, num = catalog[b][u - 1]
    assert cat != "Back matter" and (
        kind == "Reading" or (kind == "Grammar") == cat.startswith("Grammar")
    )
    key = b + "-" + str(u) + "-" + hashlib.sha1(t.encode()).hexdigest()[:8]
    records.append(
        dict(
            id=key,
            g=g,
            u=u,
            b=b,
            topic=topic,
            k=kind,
            title=t,
            source="original",
            access="source_reference",
            teacher="pending",
            edition=2026,
            **kw
        )
    )


def table(name):
    rows = [
        line.split("|")
        for line in Path("content/" + name + ".psv").read_text().splitlines()
    ]
    assert len(set(row[0] for row in rows)) == len(rows)
    assert not any("<" in v or ">" in v for row in rows for v in row)
    return {k: v for k, *v in rows}


examples = table("examples")
checks = table("checks")
for g, u, (p, a, lesson, t, bn, task, words, mc, qa) in sorted(
    [*values("reader"), *values("extra")], key=lambda row: (row[0], row[1])
):
    w = [v.split(":") for v in words.split(";")]
    assert all(len(x) == 3 for x in w)
    s, correct, *others, why = mc.split("~")
    assert len(others) == 3 and len(set([correct, *others])) == 4
    assert len(qa.split("~")) == 4
    add(
        g,
        u,
        "Reading",
        t,
        p=int(p),
        a=a,
        lesson=lesson,
        bn=bn,
        task=task,
        words=w,
        q=[[s, [correct, *others], correct, why]],
        qa=qa.split("~"),
    )
for g, u, (t, bn, en, tr, *quiz) in values("rules"):
    q = []
    for line in quiz:
        s, a, *o = line.split("~")
        assert o and a not in o
        q.append([s, [a, *o], a, bn])
    add(g, u, "Grammar", t, bn=bn, en=en, tr=tr, q=q)
for g, u, (t, bn, en, tr, task) in values("writing-v3"):
    add(g, u, "Writing", t, bn=bn, en=en, tr=tr, task=task, q=[])
assert len(set(r["id"] for r in records)) == len(records)
for r in records:
    if "words" in r:
        statement, truth, explanation = checks[r["title"]]
        assert truth in ("True", "False")
        r["q"].append([statement, ["True", "False"], truth, explanation])
        for word in r["words"]:
            term, pron, m = word
            pos, example = examples[term]
            assert term in example
            word.extend([pos, example])
            opts = [x[2] for x in r["words"]]
            r["q"].append(
                [
                    term + " — প্রসঙ্গে কোন অর্থটি মানায়?",
                    opts,
                    m,
                    term + " · " + pron + " · " + m,
                ]
            )
            r["q"].append(
                [
                    example.replace(term, "____", 1) + " (" + m + ")",
                    [x[0] for x in r["words"]],
                    term,
                    example + " · " + pos + " · " + m,
                ]
            )
from eft import extend

import writing6
writing6.expand(records, add)
from gc_lessons import expand
expand(records, add)
extend(add, catalog, records)
import bridges
bridges.expand(add, catalog, records)
import guided_gc
guided_gc.expand(records)
for r in records:
    for stem, opts, key, why in r["q"]:
        assert len(set(opts)) == len(opts) and opts.count(key) == 1 and why, stem
(base / "course.js").write_text(
    "const course="
    + json.dumps(records, ensure_ascii=False, separators=(",", ":"))
    + ";"
)
with open("docs/coverage.csv", "w") as f:
    w = csv.writer(f)
    w.writerow(
        "book heading_type number title printed_start original_blocks words closed_questions open_QA writing_prompts rights teacher_review completeness".split()
    )
    for b, units in catalog.items():
        for i, (t, p, k, n) in enumerate(units, 1):
            a = [r for r in records if r["b"] == b and r["u"] == i]
            w.writerow(
                [
                    b,
                    k,
                    n,
                    t,
                    p,
                    len(a),
                    sum(len(r.get("words", [])) for r in a),
                    sum(len(r["q"]) for r in a),
                    sum("qa" in r for r in a),
                    sum(r["k"] == "Writing" for r in a),
                    "reference only",
                    (
                        "Ready for Teacher Review"
                        if any(x.get("review") for x in a)
                        else "pending"
                    ),
                    "partial" if a else ("practice in paper7.html" if b=="C07_EFT" and t=="Sample Question" else "practice in paper8.html" if b=="C08_EFT" and t=="Sample Question" else "practice in paper9.html" if b=="C0910_EFT" and t=="Sample Question" else "practice in second7.html" if b=="C07_GC" and t.startswith("Sample Question") else "practice in second9.html" if b=="C0910_GC" and t=="Sample Question" else "not mapped"),
                ]
            )
with open("docs/activities.csv", "w") as f:
    w = csv.writer(f)
    w.writerow(
        "id book heading title activity printed pdf reference_type questions words".split()
    )
    for r in records:
        p = r.get("p", catalog[r["b"]][r["u"] - 1][1])
        w.writerow(
            [
                r["id"],
                r["b"],
                r["topic"],
                r["title"],
                r.get("a", r["k"]),
                p,
                p + 5 if "p" in r else "",
                "section" if "p" in r else "TOC topic only",
                len(r["q"]),
                len(r.get("words", [])),
            ]
        )
for b in catalog:
    a = [r for r in records if r["b"] == b]
    print(
        b, len(a), sum(len(r.get("words", [])) for r in a), sum(len(r["q"]) for r in a)
    )
