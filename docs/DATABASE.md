# Initial schema v1

passenger_wsgi.py invokes app.migrate in the app context. SQLAlchemy create_all creates missing tables only. The deployment CLI equivalent is flask --app app migrate. It is an initial bootstrap, not an ALTER migration system. Back up and review explicit migrations before future schema changes.

Batch 1:N User and Task. Invite references a batch for onboarding or a user for reset. An initial owner invite has neither. Only a token hash is stored in the database. Item holds a private question and fingerprint. Task.snapshot preserves selected items, points and rationales. Attempt references User and Task with an enforced unique pair and optimistic versioning. Event records minimal action metadata. Post.previous links editorial revisions.

Times are Unix seconds displayed in Asia/Dhaka at UTC+6. The form rejects deadlines beyond signed 32-bit timestamps. Connection charset is utf8mb4. Confirm database collation on the host before importing data.
