import csv,json,collections
from pathlib import Path
course=json.loads(Path('public/course.js').read_text().split('=',1)[1][:-1])
questions=[q for x in course for q in x['q']]
def norm(s):
    return ' '.join(s.casefold().split())
assert len({norm(q[0]) for q in questions})==len(questions)
for prompt,options,key,why in questions:
    assert len({' '.join(o.split()) for o in options})==len(options) and options.count(key)==1 and why.strip(),prompt
blueprint=list(csv.DictReader(open('docs/eft6_sample.csv')))
assert [int(x['question']) for x in blueprint]==list(range(1,14))
scores=collections.Counter()
for x in blueprint:
    assert 0<int(x['required'])<=int(x['offered'])
    scores[x['section']]+=int(x['required'])*int(x['marks_each'])
assert scores=={'Reading':70,'Writing':30}
print(len(questions),'unique normalized prompts with unambiguous keyed options',scores)
