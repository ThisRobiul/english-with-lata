"""Original bilingual mini-readings. Each * marks a contextual word."""
import csv
import re
from pathlib import Path


def expand(add, catalog, records):
    with open("docs/review_queue.csv", "a", newline="") as out:
        writer = csv.writer(out)
        for file in sorted(Path("content/bridges").glob("*.txt"),
                           key=lambda f: tuple(map(int, f.stem.split("-")))):
            grade, unit = map(int, file.stem.split("-"))
            book = "C08_EFT" if grade == 8 else "C0910_EFT"
            units = catalog[book]
            for index, block in enumerate(file.read_text().strip().split("\n\n"), 1):
                assert not set("<>") & set(block)
                header, *lines, check, work = block.splitlines()
                span, title = header.split(" ", 1)
                start, end = map(int, span.split("-"))
                assert units[unit-1][1] <= start <= end < units[unit][1]
                number = index + int(grade == 9 and unit == 2)
                lesson = title if (grade, unit) in ((8, 11), (9, 16)) else f"Lesson {number} · {title}"
                words, english, bangla = [], [], []
                for line in lines:
                    raw, bn, pron, meaning, pos = line.split("|")
                    term, = re.findall(r"\*([A-Za-z'-]+)", raw)
                    example = raw.replace("*", "")
                    assert example.count(term) == 1 and all((bn, pron, meaning, pos))
                    english.append(example)
                    bangla.append(bn)
                    words.append([term, pron, meaning, pos, example])
                assert len(words) >= 3
                stem, answer, wrong, other, last, hint, n = check.split("|")
                task, model = work.split("|")
                i = int(n)-1
                opts = [answer, wrong, other, last]
                reason = english[i] + " · " + bangla[i]
                actual = (index + unit) % 2 == 0
                claimed = answer if actual else wrong
                questions = [[stem, opts, answer, reason],
                             [stem + " — Is “" + claimed + "” correct?",
                              ["True", "False"], str(actual), reason]]
                for term, pron, meaning, pos, example in words:
                    why = example + " · " + bangla[english.index(example)]
                    questions.append([example.replace(term, "____", 1),
                                      [w[0] for w in words], term, why])
                    questions.append([term + " — প্রসঙ্গে কোন অর্থটি মানায়?",
                                      [w[2] for w in words], meaning, why])
                questions.insert(2, questions.pop())
                label = f"Reading · pp. {start}–{end}"
                add(grade, unit, "Reading", title, p=start, a=label, lesson=lesson,
                    reading=" ".join(english), bn=" ".join(bangla), words=words,
                    q=questions, qa=[stem, hint, english[i], bangla[i]], task=task,
                    guide=[hint, task, task, model, start, end],
                    review="Ready for Teacher Review")
                writer.writerow([book, unit, start, start+5, lesson+" · "+label,
                                 title, records[-1]["id"], len(words), len(questions),
                                 1, "reference only", "Ready for Teacher Review"])
    records.sort(key=lambda r: (r["g"], r["k"] != "Reading", r["u"]))
    assert len({r["id"] for r in records}) == len(records)
