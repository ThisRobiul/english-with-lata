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
from reader_map import editions
def pack(data):
    return json.dumps(data,ensure_ascii=False,separators=(',',':'))
public=base/'public'
catalog=json.loads((public/'syllabus.js').read_text().split('=',1)[1].strip().rstrip(';'))
index={}
ledger={}
for key,pages in books.items():
    first,total=editions[key]
    mapping={p:p+first-1 for p in range(1,total-first+2)}
    assert set(pages)<=mapping.keys()
    index[key]={}
    chunks={}
    for p,rows in pages.items():
        assert rows and all(a.count('____')==b.count('____') for a,b in rows)
        chapter=max([i+1 for i,row in enumerate(catalog[key]) if row[1]<=p] or [0])
        index[key][p]=chapter
        chunks.setdefault(chapter,{})[p]=rows
    dest=public/'texts'/key
    dest.mkdir(parents=True,exist_ok=True)
    for unit,part in chunks.items():
        (dest/f'{unit}.json').write_text(pack(dict(book=key,unit=unit,pages=part))+'\n')
    ledger[key]=dict(firstPDF=first,totalPDF=total,backCover=total,review='pending',
        pairs=sum(map(len,pages.values())),paired=list(pages),
        missingPDF=[n for n in range(1,total+1) if n not in {mapping[p] for p in pages}])
    print(key,len(pages),ledger[key]['pairs'])
(base/'content/parallel/coverage.json').write_text(pack(ledger)+'\n')
out=pack(dict(books=index,examples=examples,editions=editions))
(public/'parallel.js').write_text("const parallel="+out+";\n",encoding="utf8")
