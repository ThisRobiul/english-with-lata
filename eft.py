"""Compile reviewed original aids. A file starts with goals, prompt and transfer task/key."""

import csv
from pathlib import Path


def extend(add, catalog, records):

    with open("docs/review_queue.csv", "w") as out:
        w = csv.writer(out)
        w.writerow(
            "book lesson print pdf activity title ID vocabulary closed distinct_QA rights academic".split()
        )
        paths = list(Path("content/eft6").glob("*.txt")) + list(Path("content/eft7").glob("*.txt")) + list(Path("content/eft8").glob("*.txt"))
        for path in sorted(paths, key=lambda p:(p.parent.name,*map(int,p.stem.split("-")))):
            grade = int(path.parent.name[-1])
            book = f"C0{grade}_EFT"
            u = int(path.stem.split("-")[0])
            title, p, *_ = catalog[book][u - 1]
            end = catalog[book][u][1] - 1
            data = path.read_text().strip()
            assert not any(c in data for c in "<>")
            first, rest = data.split("\n", 1)
            sections = rest.strip().split("\n\n")
            if grade in (7,8):
                p=int(sections[0].split("|",1)[0])
                end=int(sections[-1].split("|",1)[0])
            lesson = title
            if grade in (7,8):
                lesson,first = first.split("|",1)
            goal, prep, task, key = first.split("|")
            for block in sections:
                rows = [l.split("|") for l in block.splitlines()]
                (page, label, name, note, activity), *words, mc, tf, qa, grammar = rows
                page = int(page)
                assert (
                    p <= page <= end
                    and len(words) >= 3
                    and len(qa) == 4
                    and len(mc) == 6
                )
                assert tf[1] in ["True", "False"]
                questions = [
                    [mc[0], mc[1:-1], mc[1], mc[-1]],
                    [tf[0], ["True", "False"], tf[1], tf[-1]],
                    [grammar[0], grammar[1:-1], grammar[1], grammar[-1]],
                ]
                for term, pron, meaning, pos, ipa, syn, ant, example, bn in words:
                    assert term in example and all((ipa, pos, meaning, pron, bn))
                    questions.extend(
                        [
                            [
                                example + " — " + term + " শব্দের অর্থ কী?",
                                [v[2] for v in words],
                                meaning,
                                example + " · " + bn,
                            ],
                            [
                                example.replace(term, "____", 1) + " (" + meaning + ")",
                                [v[0] for v in words],
                                term,
                                example + " · " + bn,
                            ],
                        ]
                    )
                add(
                    grade,
                    u,
                    "Reading",
                    name,
                    p=page,
                    a=label,
                    lesson=lesson,
                    bn=note,
                    task=activity,
                    words=[
                        [v[0], v[1], v[2], v[3], v[7], v[4], v[5], v[6], v[8]]
                        for v in words
                    ],
                    q=questions,
                    qa=qa,
                    guide=[goal, prep, task, key, p, end],
                    review="Ready for Teacher Review",
                )
                w.writerow(
                    [
                        book,
                        u,
                        page,
                        page + 5,
                        (lesson+" · " if grade in (7,8) else "")+label,
                        name,
                        records[-1]["id"],
                        len(words),
                        len(questions),
                        1,
                        "reference only",
                        "Ready for Teacher Review",
                    ]
                )
    records.sort(key=lambda r: (r["g"], r["k"] != "Reading", r["u"]))
    assert len(set(r["id"] for r in records)) == len(records)
