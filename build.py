import json, csv
from pathlib import Path


def rows(name):
    for line in Path("content/" + name + ".txt").read_text().splitlines():
        g, *fields = line.replace("\\n", "\n").split("|")
        yield int(g), fields


lessons = []
for g, (title, en, bn, *other) in rows("reading"):
    words = [s.split(":") for s in other.pop().split(";")]
    qa = other.pop().split("~")
    questions = []
    for s in other:
        stem, a, b, c, d, why = s.split("~")
        questions.append([stem, [a, b, c, d], a, why])
    for i, (w, m, pos, ex, tr) in enumerate(words):
        questions.append(
            [
                w + " — বাংলা অর্থ কী?",
                [words[(i + k) % len(words)][1] for k in range(4)],
                m,
                ex + " · " + tr,
            ]
        )
    lessons.append(
        dict(
            g=g, k="Reading", title=title, en=en, bn=bn, words=words, qa=qa, q=questions
        )
    )
for g, (title, bn, options, *other) in rows("grammar"):
    q = [[s, options.split("/"), a, bn] for s, a in (x.split("/") for x in other)]
    lessons.append(dict(g=g, k="Grammar", title=title, bn=bn, q=q))
for g, (title, bn, en, note, prompt) in rows("writing"):
    lessons.append(
        dict(
            g=g, k="Writing", title=title, bn=bn, en=en, note=note, prompt=prompt, q=[]
        )
    )
for item in lessons:
    item.update(
        paper=1 if item["k"] == "Reading" else 2,
        source="original",
        review="pending",
        year=2026,
    )
    for s, opts, a, why in item["q"]:
        assert s and a in opts and len(set(opts)) == len(opts) > 1 and why
assert len(set(l["title"] for l in lessons)) == len(lessons)
data = json.dumps(lessons, ensure_ascii=False, separators=(",", ":"))
Path("content/manifest.json").write_text(data)
Path("public/data.js").write_text("const L=" + data + ";")
with open("docs/CONTENT_COVERAGE.csv", "w") as f:
    w = csv.writer(f)
    w.writerow(
        "grade paper year verified_lessons reading grammar writing words closed_questions status".split()
    )
    for g in range(6, 11):
        for p in (1, 2):
            a = [l for l in lessons if l["g"] == g and l["paper"] == p]
            w.writerow(
                [
                    g,
                    p,
                    2026,
                    0,
                    *[
                        sum(l["k"] == k for l in a)
                        for k in ("Reading", "Grammar", "Writing")
                    ],
                    sum(len(l.get("words", [])) for l in a),
                    sum(len(l["q"]) for l in a),
                    "original; teacher review pending",
                ]
            )
print(len(lessons), sum(len(l["q"]) for l in lessons))
