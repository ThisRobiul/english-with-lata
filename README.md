# English with Lota
> V3 review branch only. Production is still on the prior release. [Review evidence and remaining gates](docs/V3_REVIEW.md).

[Learning site](https://english.shebayan.com/) · [Private classroom](https://english.shebayan.com/classroom/login) · [Case study](docs/CASE_STUDY.md) · [QA](docs/QA_REPORT.md)

An independent Bengali-supported English practice site for Dakhil learners in Bangladesh. No institutional or board endorsement. The current release is partial.

- Grades 6–10, original readings, grammar, writing, vocabulary, audio through device speech, eight practice games, local history and review.
- The official 2026 library links to eight NCTB-listed PDFs. First-paper contents are indexed at the level printed in each book. Original practice has no lesson-level alignment claim.
- A separate private classroom supports a combined owner/teacher, invitations, individual student accounts, batch work, timed assessment snapshots, teacher grading and results.

## Reproduce

Use Python 3.12, a fresh virtual environment and Node 24 for tests. Run from the project root.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt pytest beautifulsoup4 playwright
python build.py
python course.py
node tests/learn.cjs
python -m pytest -q
CHROME=/path/to/chromium python tests/screens.py
python -m http.server 8080 --bind 127.0.0.1 --directory public
```

The static server only serves guest practice. The integration test provisions a temporary in-memory classroom and synthetic accounts. Production uses Passenger under /classroom with dedicated MySQL credentials. Never enable EWL_TEST on the host. See [deployment](docs/DEPLOYMENT_CPANEL.md), [architecture](docs/ARCHITECTURE.md), [teacher guide](docs/TEACHER_GUIDE_BN.md), [student guide](docs/STUDENT_GUIDE_BN.md) and [release limits](docs/RELEASE_REPORT.md).

Report learning errors to the teacher with the class and item title. For code contributions, describe a reproducible defect or an original exercise and include tests. Keep student data, credentials and sensitive findings out of issues. No open-source licence has been granted. All original rights reserved.

[Home screenshot](docs/home.jpg) · [Quiz feedback](docs/quiz2.jpg) · [Content counts](docs/CONTENT_COVERAGE.csv) · [Source register](docs/SOURCE_REGISTER.csv)
