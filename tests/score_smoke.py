"""Run as EWL_TEST=1 python tests/score_smoke.py against ephemeral memory only."""
import os, re, secrets, sys
from pathlib import Path
if os.environ.get("EWL_TEST") != "1":
    raise RuntimeError("Needs isolated test mode")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from passenger_wsgi import application as app
from app import db, Batch, Invite, digest, now
assert app.config['SQLALCHEMY_DATABASE_URI']=='sqlite:///:memory:'
app.testing = True
def token(r):
    return re.search('name="csrf_token" value="([^"]+)"',r.text)[1]
def learner(name):
    c=app.test_client()
    code=secrets.token_urlsafe()
    pw=secrets.token_hex()
    with app.app_context():
        db.session.add(Invite(batch=1,digest=digest(code),expires=now()+300))
        db.session.commit()
    params=dict(csrf_token=token(c.get('/join')),token=code,name=name,password=pw)
    assert c.post('/activate',data=params).status_code==303
    params['csrf_token']=token(c.get('/login'))
    assert c.post('/activate',data=params).status_code==403
    assert c.post('/login',data=params).status_code==303
    assert '/classroom/scores' in c.get('/').text
    return c
with app.app_context():
    db.session.add(Batch(title='Test',grade=6))
    db.session.commit()
a,b=learner('one'),learner('two')
auth=a.get('/practice-session').json
row=dict(csrf_token=auth['csrf'],ticket=auth['ticket'],title='OnlyOne',points=0,total=10,grade=6,attempt='a'*32)
assert a.post('/scores',data=dict(row,points=11)).status_code==400
assert a.post('/scores',data=dict(row,csrf_token='')).status_code==400
for i in range(2):
    assert a.post('/scores',data=row).json['saved']
assert a.get('/scores').text.count('OnlyOne')==1
assert 'OnlyOne' not in b.get('/scores').text
assert b.post('/scores',data=dict(row,csrf_token=b.get('/practice-session').json['csrf'])).status_code==403
assert app.test_client().get('/scores').status_code==302
assert a.post('/logout',data=dict(csrf_token=auth['csrf'])).status_code in [302,303]
assert a.get('/scores').status_code==302
print('ACCOUNT PASS')
