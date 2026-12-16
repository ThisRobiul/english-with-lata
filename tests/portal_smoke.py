import os, sys, re, secrets
from pathlib import Path
assert os.environ.get('EWL_TEST')=='1'
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from passenger_wsgi import application as app
from learning import *
assert app.config['SQLALCHEMY_DATABASE_URI']=='sqlite:///:memory:'
app.testing=True
def send(c,path,ref='/register',expected=303,**data):
    html=c.get(ref).text
    data['csrf_token']=re.search('name="csrf_token" value="([^"]+)"',html)[1]
    r=c.post(path,data=data)
    assert r.status_code==expected,(path,r.status_code,expected)
    return r
a,b,t=app.test_client(),app.test_client(),app.test_client()
phone='০১৭০০০০০০০০'
pw=secrets.token_hex(20)
fields=dict(password=pw,confirm=pw,consent='guardian-v1')
assert a.get('/leaderboard').status_code==302
assert a.post('/register').status_code==400
send(a,'/register',expected=400,mobile='1234',**fields)
response=send(a,'/register',expected=200,mobile=phone,role='owner',**fields)
code=re.search('<code>([^<]+)',response.text)[1]
assert '0 / 3' in response.text
send(b,'/register',expected=409,mobile='01700000000',**fields)
send(b,'/signin',expected=403,mobile=phone,password='incorrect')
send(b,'/signin',mobile='01700000000',password=pw)
assert a.get('/insights').status_code==403
assert a.get('/practice-session').json['student']
assert a.get('/scores').status_code==200
with app.app_context():
    u=User.query.one()
    assert u.role=='student' and not u.batch and phone not in u.name
    uid=u.id
    db.session.add(Batch(grade=7,title='Group A'))
    db.session.flush()
    token=secrets.token_urlsafe()
    db.session.add(Invite(batch=1,digest=digest(token),expires=now()+500))
    owner=User(role='owner',name='Owner',pwd=generate_password_hash(pw))
    db.session.add(owner)
    db.session.commit()
send(a,'/enrol','/dashboard',code=token)
assert a.get('/?batch=1').status_code==200
send(a,'/challenge','/dashboard',begin='1')
with app.app_context():
    x=Round.query.one()
    rid=x.id
    right=order(x).index(0)
for c in [a,b]:
    send(c,'/challenge','/dashboard',round=rid,answer=right,xp=10000)
assert b.get('/challenge').status_code==200
with app.app_context():
    assert Award.query.one().xp==10
    assert Round.query.one().correct
    x=Round(id=secrets.token_hex(16),uid=uid,key=x.key,started=now()-80,deadline=now()-5)
    expired=x.id
    db.session.add(x)
    db.session.commit()
send(a,'/challenge','/dashboard',round=expired,answer=0)
with app.app_context():
    assert db.session.get(Round,expired).chosen==-1 and Award.query.count()==1
send(a,'/profile','/dashboard',grade=7,goal=4,avatar='Robin',listed='yes')
assert 'Reader-' not in a.get('/leaderboard').text
send(t,'/login',name='Owner',password=pw)
assert t.get('/insights').status_code==200
assert len(t.get('/insights?grade=6&export=topics').text.splitlines())==1
topics=t.get('/insights?grade=7&export=topics')
assert topics.status_code==200 and len(topics.text.splitlines())>1 and 'Reader-' not in topics.text
assert a.get('/insights?export=topics').status_code==403
assert '0 শিক্ষার্থী' in t.get('/insights?grade=6').text
assert '1 শিক্ষার্থী' in t.get('/insights?grade=7').text
assert 'Reader-' in t.get('/insights?grade=7&export=csv').text
assert 'Reader-' not in t.get('/insights?grade=6&export=csv').text
assert a.get('/insights?export=csv').status_code==403
send(t,'/insights','/insights',uid=uid,allow='yes')
assert 'Reader-' in a.get('/leaderboard').text
assert 'Reader-' not in b.get('/leaderboard?period=last').text
assert '01700000000' not in a.get('/leaderboard').text
send(a,'/recover','/recover',expected=403,mobile=phone,code='bad',**fields)
send(a,'/recover','/recover',expected=200,mobile=phone,code=code,**fields)
assert b.get('/dashboard').status_code==302
send(b,'/recover','/recover',expected=403,mobile=phone,code=code,**fields)
for _ in range(3):
    r=b.get('/signin')
    token=re.search('name="csrf_token" value="([^"]+)"',r.text)[1]
    status=b.post('/signin',data=dict(csrf_token=token,mobile=phone,password='bad')).status_code
assert status==429
start=periods(now())['week'][0]
assert periods(start-1)['week']==periods(start)['last']
assert streak([start,start+86400],start+86400)==(2,2)
print('PORTAL PASS')
