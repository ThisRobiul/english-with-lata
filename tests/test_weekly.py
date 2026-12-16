from types import SimpleNamespace as S
from weekly_report import summarize

members = [(S(uid=i), S(id=1)) for i in [1, 2, 3]]
answers = [(1, 'a', False, 2), (1, 'b', True, 4), (2, 'a', False, 1),
           (2, 'old', True, 1), (99, 'c', False, 10), (1, 'c', False, 1)]
bank = {'a': ('Tense',), 'b': ('Tense',), 'c': ('Reading',)}
entries, active, rows = summarize(members, answers, bank)
assert active == 2 and len(entries) == 3
assert entries[0][2:] == (7, 4, 'Tense (2)')
assert entries[1][2:] == (2, 1, '')
assert entries[2][2:] == (0, 0, '')
assert rows == [('Tense', 7, 4, 3, 1), ('Reading', 1, 0, 1, 0), ('Archived', 1, 1, 0, 0)]
assert summarize([], answers, bank) == ([], 0, [])
print('PASS filtered cohort, inactive learner, repeat mistakes, retired key, empty class')
