# An English lesson at home and an assessment in class

A teacher in Bogura needs one way to help students practise independently and another to assess work privately. A student sharing a phone should be able to read a passage without giving a phone number. A teacher should be able to change a question tomorrow without changing yesterday’s mark.

## Design decisions

The public site ships its practice content with the page. A learner can open the Grade 8 reading, reveal a Bengali gloss, listen, and answer nine questions. A missed word saved for revision stays due until recalled. The interval then grows to 1, 3, 7 and 14 days. On shared devices the learner can clear this record. Public answers are intentionally inspectable and never trusted for assessment.

In the classroom, a teacher chooses a batch, paper and marks. The server checks question membership and total marks, then copies the question objects into the scheduled task. A learner starts one attempt. Its deadline is the earlier of the personal time limit and batch closing time. Written work waits for teacher judgement. Only a released result exposes the key.

## Curriculum evidence

The ninth and tenth grades share one book pair. Linking both classes to a single index avoids double counting. The grade-six reading book lists lessons, while later books list units. The coverage sheet tracks actual original practice separately. No textbook pages are redistributed.

## What was measured

The first release contains 35 original modules, 30 vocabulary entries and 144 closed questions. Automated checks cover all 40 grade/game combinations. The private flow was exercised with synthetic users on SQLite. Live browser checks are documented separately. No claims about adoption or learning outcomes are made.

## Next decisions

Prioritise teacher review and lesson-by-lesson source mapping, then test classroom operation with consented pilot accounts. Validate restores, mobile usability and the marking workflow before collecting student records at scale.

## Review build • 15 December 2026

A writing draft and a reading lesson share the same resume action. Opening the homepage after writing exposed a blank screen because the home preview assumed every record contained words. The preview now uses a topic fallback and the browser suite returns from writing before starting a reading quiz.

The paper builder initially sampled a random set and rejected it if the marks differed from the target. The current selector tracks reachable totals by question count. It returns distinct questions with the requested marks or explains the shortage. Small synthetic pools were checked against every possible combination. See [review results](V3_REVIEW.md) for the scope of classroom, accessibility and content testing. There are no measured learner outcomes yet.
