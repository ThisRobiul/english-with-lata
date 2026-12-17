from pathlib import Path
import json,re

base=Path(__file__).resolve().parents[1]
src=base/'content/parallel'
books={}
for f in sorted(src.glob('C*.txt')):
    pages=books[f.stem]={}
    for line in f.read_text(encoding='utf8').splitlines():
        if line.startswith('@'):
            p=int(line[1:])
            assert p>0 and p not in pages
            pages[p]=[]
        else:
            en,bn=line.split('|')
            assert re.search('[A-Za-z]',en) and re.search('[ঀ-৿]',bn)
            pages[p].append([en,bn])
assert len(books)==8
records=json.loads((base/'public/course.js').read_text().split('=',1)[1][:-1])
examples=json.loads((src/'examples.json').read_text())
count=0
for r in records:
    if r.get('reading'):
        lines=[w[4] for w in r['words']]
        trans=r['bn'].split('। ')
        assert ' '.join(lines)==r['reading'] and len(lines)==len(trans)
        for en,bn in zip(lines,trans):
            bn=bn.rstrip('।')+'।'
            if en in examples and examples[en]!=bn:
                raise ValueError(en)
            examples[en]=bn
    for word in r.get('words',[]):
        assert len(word)>8 and word[8] or word[4] in examples
        count+=1
out=json.dumps(dict(books=books,examples=examples),ensure_ascii=False,separators=(',',':'))
(base/'public/parallel.js').write_text("const parallel="+out+";\n",encoding="utf8")
print(len(books),sum(map(len,books.values())),sum(len(a) for b in books.values() for a in b.values()),count)
