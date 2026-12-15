# QA · 15 December 2026

**Status: Live with clearly identified content/feature gaps.** A partial independent learning release. Authenticated production workflows have not been accepted.

## Production smoke evidence

- Chrome loaded https://english.shebayan.com/ over HTTPS without an interstitial. A plain HTTP navigation ended at HTTPS. Browser upgrades can also cause this, so the server redirect status is unconfirmed.
- Home → Class 6 → Articles → quiz. Correct response to the uniform item showed feedback and score 1 immediately after a stale score bug was fixed. The browser error log returned zero errors on the earlier quiz visit. See [home](home.jpg) and [corrected score](quiz2.jpg).
- Books view showed all four groups and 33 / 9 / 11 / 16 contents counts. All eight NCTB Drive links opened with expected PDF names. First-paper contents inspected visually. Other mirror availability, detailed second-paper index, latest BMEB changes and 2027 coverage remain unverified.
- cPanel confirmed separate root, scoped database grant, successful Git pulls and Python dependency installation. Classroom login rendered. POST targets matched /classroom/login and /classroom/activate. Owner activation file existed during setup. No credential was inspected from it. Production sign-in, exam, teacher review and account cleanup not run. No synthetic users created on production.
- Browser viewport returned widths around 779–794 instead of the requested test dimensions. No horizontal overflow in the observed home measurement. The full 320/360/390/768/1024/1440 matrix, accessibility audit, real speech, print pagination, offline recovery, LCP, concurrent database contention, restore, certificate chain and independent security review remain open.

## Reproducible checks

- python build.py validates keys, unique titles, answer membership, options and source index lengths. 35 modules and 144 closed items. Human review pending. No full board lesson mapping.
- node tests/learn.cjs passed. Stubbed DOM and game logic, 35 lessons, 30 grade views, 40 grade/game paths including retry, five practice starts, score updates and wrong answers. This is not an end-to-end mobile browser suite.
- python -m pytest -q passed four composite tests on Python 3.12 with disposable SQLite. One third-party pytest plugin deprecation warning. Coverage includes CSRF, invite replay, role checks, draft isolation, escaping, marks totals, snapshots after archive, cross-batch access, autosave, duplicate submit, hidden keys, timed closure, manual grading, release, CSV, logout, expired invite, password reset, session revocation, inert login input, private path 404s, security headers and throttling.
- Static guest resources total under 100 KiB excluding external book downloads. No third-party site scripts. No media upload endpoint. Basic source/history pattern review and file inventory performed. No public production credentials or real student data included. No certification claimed.

## Before a real class

Activate the owner privately. Use a synthetic batch to verify exact host behaviour. Confirm deletion and retention arrangements, backup and restoration, timing, grading, and a representative set of student phones before any graded use.

## HTTPS form correction · v0.1.1

The first deployment rendered login but a real activation POST returned 400. The original no-referrer response policy conflicted with strict HTTPS form validation. A same-origin referrer policy alone passed local tests but still produced a live CSRF error. The final release checks the signed session CSRF token and the explicit public HTTPS Origin (or HTTPS Referer when Origin is absent). It rejects missing, foreign, insecure and non-standard port origins. The precise original proxy behaviour was not established.

Regression tests cover a successful synthetic owner activation over HTTPS, foreign origin rejection, missing origin rejection, invalid token rejection and correct handling of an invalid invitation. On the live deployment the synthetic invalid invitation reached the invitation check and returned 403, and a synthetic invalid login displayed the authentication error. No owner secret or real learner information was used. Neither check constitutes a successful live owner login.
