"""Add revision exercises to existing lesson IDs; retain all previous items."""
from pathlib import Path
from collections import defaultdict

def expand(records):
    groups = defaultdict(list)
    for r in records:
        if r['g'] >= 7 and r['k'] != 'Reading':
            groups[r['g'], r['u']].append(r)
    for name, kind in [('practice_gc','Grammar'), ('answers_gc','Writing')]:
        for line in Path('content/'+name+'.psv').read_text().splitlines():
            assert not set('<>') & set(line)
            g, u, *data = line.split('|')
            r = groups[int(g),int(u)].pop(0)
            assert r['k'] == kind
            if kind == 'Grammar':
                stem, correct, b, c, why = data
                r['q'].append([stem, [correct,b,c], correct, why])
                r['revision'] = [stem,correct,why]
            else:
                r['response'] = data[-1].replace('\\n','\n')
                if len(data) == 2:
                    r['task'] += ' '+data[0]
            r['review']='Ready for Teacher Review'
    assert not any(groups.values())
