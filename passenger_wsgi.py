import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app import app as application, migrate

with application.app_context():
    migrate()

import scorebook  # personal practice routes; provision table before serving
with application.app_context():
    scorebook.PracticeResult.__table__.create(scorebook.db.engine, checkfirst=True)
