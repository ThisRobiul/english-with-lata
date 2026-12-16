"""Aggregate ranked challenge rows for a teacher-selected cohort only."""
from collections import Counter, defaultdict


def summarize(members, answers, bank):
    members = list(members)
    totals = {p.uid: Counter() for p, _ in members}
    misses = defaultdict(Counter)
    topics = defaultdict(Counter)
    for uid, key, correct, count in answers:
        if uid not in totals:
            continue
        topic = bank[key][0] if key in bank else "Archived"
        totals[uid]["tries"] += count
        topics[topic]["tries"] += count
        if correct:
            totals[uid]["right"] += count
            topics[topic]["right"] += count
        else:
            misses[uid][topic] += count
    entries = []
    for p, batch in members:
        total = totals[p.uid]
        review = ", ".join(f"{k} ({v})" for k, v in sorted(misses[p.uid].items()) if v >= 2)
        entries.append((p, batch, total["tries"], total["right"], review))
    breakdown = []
    for topic, row in topics.items():
        errors = row["tries"] - row["right"]
        repeat = sum(x[topic] >= 2 for x in misses.values())
        breakdown.append((topic, row["tries"], row["right"], errors, repeat))
    breakdown.sort(key=lambda x: (-x[4], -x[3], x[0]))
    return entries, sum(n > 0 for _, _, n, _, _ in entries), breakdown
