"""Student portal. Personal practice scores never drive awards."""
import hashlib, hmac, secrets, re, json
from datetime import datetime, timedelta, timezone
from collections import Counter
from flask import Response
import io, csv
from flask import abort, request, g, session, redirect, url_for, render_template, flash
from werkzeug.security import check_password_hash, generate_password_hash
from app import Attempt, app, db, now, User, Batch, Invite, digest, guard, field, num, get, Task, Event, dummy
from scorebook import PracticeResult

DHAKA = timezone(timedelta(hours=6))
C, I, S = db.Column, db.Integer, db.String


class Learner(db.Model):
    uid = C(I, db.ForeignKey('user.id'), primary_key=True)
    mobile = C(S(64), unique=True)
    recovery = C(S(64))
    consent = C(S(24))
    created = C(I, nullable=False)
    alias = C(S(24), unique=True, nullable=False)
    grade = C(I, nullable=False, default=6)
    goal = C(I, default=3)
    avatar = C(S(20), default='Owl')
    listed = C(db.Boolean, default=False)
    approved = C(db.Boolean, default=False)


class Round(db.Model):
    id = C(S(32), primary_key=True)
    uid = C(I, db.ForeignKey('user.id'), index=True, nullable=False)
    key = C(S(64), nullable=False)
    started = C(I, nullable=False)
    deadline = C(I, nullable=False)
    chosen = C(I)
    closed = C(I, index=True)
    correct = C(db.Boolean)


class Award(db.Model):
    id = C(I, primary_key=True)
    uid = C(I, db.ForeignKey('user.id'), index=True, nullable=False)
    key = C(S(64), nullable=False)
    at = C(I, index=True, nullable=False)
    xp = C(I, nullable=False)
    __table_args__ = (db.UniqueConstraint('uid','key'),)


class RewardConfig(db.Model):
    id = C(I, primary_key=True)
    seconds = C(I, default=60)
    points = C(I, default=10)


def mobile_key(value):
    v = value.strip().translate(str.maketrans('০১২৩৪৫৬৭৮৯','0123456789'))
    if not re.fullmatch('01[3-9][0-9]{8}', v):
        return None
    return hmac.new(app.secret_key.encode(), ('mobile.v1:'+v).encode(), 'sha256').hexdigest()


def portal(page, **data):
    return render_template('learning.html', page=page, **data)


def failed(page, message, code=400):
    return portal(page, error=message), code


def new_profile(u, **kw):
    obj = Learner(uid=u.id, alias='Reader-'+secrets.token_hex(4), created=now(), **kw)
    db.session.add(obj)
    return obj


def student(lock=False):
    guard()
    if g.user.role != 'student':
        abort(403)
    u = get(User, g.user.id, lock=True)
    if u.epoch != session.get('epoch'):
        abort(403)
    p = db.session.get(Learner, u.id)
    if not p:
        p = new_profile(u, grade=get(Batch, u.batch).grade if u.batch else 6)
        db.session.flush()
    if not lock:
        db.session.commit()
    return p


@app.before_request
def public_classroom():
    if request.method=='GET' and not g.user and request.endpoint in ('leaderboard','challenge','personal_scores'):
        return redirect(url_for('mobile_login',next=request.endpoint))
    if request.endpoint=='home' and g.user and g.user.role=='student':
        if not g.user.batch or request.args.get('batch')!='1':
            return dashboard()
    if request.endpoint in ('public_account','mobile_login','recover') and request.method=='POST':
        # Independent of normal quiz traffic. Count invalid and successful requests alike.
        bucket=digest(app.secret_key+'signup'+str(request.remote_addr))
        if Event.query.filter(Event.bucket==bucket,Event.at>now()-300).count()>=10:
            abort(429)
        db.session.add(Event(at=now(),action='limit',bucket=bucket))
        db.session.commit()


def new_password():
    pw=request.form.get('password','')
    if 15<=len(pw)<=128 and pw==pw.strip() and len(set(pw))>=6 and pw==request.form.get('confirm') and not pw.isdigit():
        return generate_password_hash(pw,method='scrypt')


def sign_in(u):
    session.clear()
    session.permanent=True
    session.update(uid=u.id, epoch=u.epoch)
    g.user=u


@app.route('/register',methods=['GET','POST'])
def public_account():
    if g.user:
        return redirect(url_for('home'))
    if request.method=='GET':
        return portal('register')
    key=mobile_key(field('mobile'))
    consent=request.form.get('consent')
    if not key or consent not in ('adult-v1','guardian-v1'):
        return failed('register','১১ সংখ্যার নম্বর ও প্রয়োজনীয় সম্মতি দাও।')
    pw=new_password()
    if not pw:
        return failed('register','অক্ষর ও সংখ্যা মিলিয়ে দীর্ঘ পাসওয়ার্ড দাও। দুই ঘরে একই পাসওয়ার্ড লেখো।')
    if Learner.query.filter_by(mobile=key).first():
        return failed('register','অ্যাকাউন্ট তৈরি হয়নি। আগে খুলে থাকলে লগইন বা পুনরুদ্ধার করো।',409)
    u=User(name='reader_'+secrets.token_hex(12),role='student',pwd=pw)
    db.session.add(u)
    db.session.flush()
    code=secrets.token_urlsafe(24)
    new_profile(u,mobile=key,recovery=digest(code),consent=consent)
    db.session.commit()
    sign_in(u)
    return dashboard(code)


@app.route('/signin',methods=['GET','POST'])
def mobile_login():
    if g.user:
        return redirect(url_for('home'))
    if request.method=='GET':
        return portal('signin',destination=request.args.get('next','dashboard'))
    key=mobile_key(field('mobile'))
    p=Learner.query.filter_by(mobile=key).first() if key else None
    u=get(User,p.uid) if p else None
    valid=check_password_hash(u.pwd if u else dummy,field('password',128))
    if not (valid and u and u.role=='student'):
        return failed('signin','নম্বর অথবা পাসওয়ার্ড মেলেনি।',403)
    sign_in(u)
    target=request.form.get('next')
    return redirect(url_for(target if target in ('leaderboard','challenge','personal_scores') else 'dashboard'),303)


@app.route('/recover',methods=['GET','POST'])
def recover():
    if request.method=='GET':
        return portal('recover')
    key=mobile_key(field('mobile'))
    p=Learner.query.filter_by(mobile=key).with_for_update().first() if key else None
    if not p or not p.recovery or not hmac.compare_digest(digest(field('code')),p.recovery):
        return failed('recover','নম্বর ও গোপন কোড যাচাই করা যায়নি।',403)
    pw=new_password()
    if not pw:
        return failed('recover','পাসওয়ার্ডের শর্ত ও দুটি ঘর মিলিয়ে দেখো।')
    u=get(User,p.uid,True)
    if u.role!='student':
        abort(403)
    code=secrets.token_urlsafe(24)
    p.recovery=digest(code)
    u.pwd=pw
    u.epoch+=1
    db.session.commit()
    sign_in(u)
    return dashboard(code)


@app.post('/profile')
def profile():
    p=student(True)
    p.grade=num('grade',6,10)
    p.goal=num('goal',1,20)
    avatar=field('avatar')
    if avatar not in ['Owl','Fox','Panda','Robin']:
        abort(400)
    p.avatar=avatar
    p.listed=request.form.get('listed')=='yes'
    db.session.commit()
    return redirect(url_for('dashboard'),303)


@app.post('/enrol')
def enrol():
    p=student(True)
    invitation=Invite.query.filter_by(digest=digest(field('code'))).with_for_update().first()
    if g.user.batch or not invitation or invitation.used or invitation.reset or not invitation.batch or invitation.expires<=now():
        abort(403)
    b=get(Batch,invitation.batch)
    if not b.active:
        abort(403)
    g.user.batch=b.id
    p.grade=b.grade
    invitation.used=True
    db.session.commit()
    return redirect(url_for('dashboard'),303)

# Original challenge bank is kept out of the public directory.
BANK={}
for group, rows in {
 'Articles':[
 ('Nila borrowed ___ umbrella.', 'an','a','the','umbrella স্বরধ্বনি দিয়ে শুরু। প্রথম উল্লেখে an বসে।'),
 ('He hopes to study at ___ university in Dhaka.', 'a','an','no article','university শব্দের শুরুতে /j/ ব্যঞ্জনধ্বনি আছে।'),
 ('___ sun gives us light.', 'The','A','An','নির্দিষ্ট সূর্যের আগে the বসে।')],
 'Tense':[
 ('They ___ the library yesterday.', 'visited','visit','have visited','নির্দিষ্ট অতীত সময়ের জন্য past simple।'),
 ('Look! A kite ___ above the field.', 'is flying','flew','fly','এই মুহূর্তের কাজ বোঝাতে present continuous।'),
 ('Rafi ___ here since 2020 and still lives here.', 'has lived','lived','live','অতীতে শুরু হয়ে এখনো চললে present perfect ব্যবহার করা যায়।')],
 'Agreement':[
 ('Each of these bags ___ a label.', 'has','have','are','Each একবচন, তাই has।'),
 ('The books on my desk ___ new.', 'are','is','has','মূল subject books বহুবচন।'),
 ('My friend and I ___ ready.', 'are','am','is','দুটি ভিন্ন কর্তা and দিয়ে যুক্ত হয়েছে।')],
 'Vocabulary':[
 ('Which word means “to fix something broken”?','repair','receive','refuse','repair অর্থ মেরামত করা।'),
 ('The path is narrow. What is the opposite of narrow?', 'wide','short','deep','প্রস্থে সরুর বিপরীত চওড়া।'),
 ('The park is silent. Choose a synonym for silent.', 'quiet','busy','bright','এখানে silent এবং quiet দুটিই নীরব বোঝায়।')],
 'Prepositions':[
 ('The train leaves ___ 7:15.', 'at','on','in','নির্দিষ্ট ঘড়ির সময়ের আগে at।'),
 ('Our club meets ___ Fridays.', 'on','at','in','সপ্তাহের দিনের আগে on।'),
 ('We moved here ___ July.', 'in','at','on','শুধু মাসের নাম হলে in বসে।')],
 'Reading':[
 ('Rima arrived before Salma but after Neha. Who arrived first?', 'Neha','Rima','Salma','আগে নেহা, তারপর রিমা, সবশেষে সালমা।'),
 ('The library closes at five. Sami enters at half past four. How long can he stay?', '30 minutes','15 minutes','60 minutes','সাড়ে চারটা থেকে পাঁচটা আধা ঘণ্টা।'),
 ('The bus was full, so Mina walked. Why did she walk?', 'There was no room.','She missed the bus.','It was raining.','full থেকে বোঝা যায় বাসে জায়গা ছিল না।')]
}.items():
    for stem,a,b,c,why in rows:
        BANK[digest(stem)]=(group,stem,[a,b,c],why)


def periods(t):
    day=datetime.fromtimestamp(t,DHAKA).replace(hour=0,minute=0,second=0,microsecond=0)
    week=day-timedelta(days=day.weekday())
    return {k:(int(x.timestamp()),int(y.timestamp())) for k,x,y in [
        ('today',day,day+timedelta(days=1)),('week',week,week+timedelta(days=7)),
        ('last',week-timedelta(days=7),week),('month',day.replace(day=1),(day.replace(day=28)+timedelta(days=4)).replace(day=1)),
        ('all',datetime(1970,1,2,tzinfo=DHAKA),day+timedelta(days=1))]}


def config():
    return db.session.get(RewardConfig,1) or RewardConfig(id=1,seconds=60,points=10)


def board(p, period='week', group='all'):
    start,end=periods(now())[period]
    total=db.func.sum(Award.xp)
    q=db.session.query(Learner.uid,Learner.avatar,Learner.alias,total.label('points'),db.func.count(Award.id).label('activities')).join(
        Award,Award.uid==Learner.uid).join(User,User.id==Learner.uid).filter(
        Learner.listed.is_(True),Learner.approved.is_(True),Award.at>=start,Award.at<end)
    if group=='grade':
        q=q.filter(Learner.grade==p.grade)
    if group=='batch':
        if not g.user.batch:
            return []
        q=q.filter(User.batch==g.user.batch)
    rows=q.group_by(Learner.uid,Learner.avatar,Learner.alias).order_by(total.desc(),Learner.alias).all()
    result=[]
    for i,row in enumerate(rows):
        rank=i+1 if not i or row.points!=rows[i-1].points else result[-1][0]
        result.append((rank,row,row.uid==p.uid))
    return result


@app.get('/leaderboard')
def leaderboard():
    p=student()
    period=request.args.get('period','week')
    group=request.args.get('group','all')
    if period not in ['week','last','month','all'] or group not in ['all','grade','batch']:
        abort(400)
    return portal('board',p=p,period=period,group=group,rows=board(p,period,group))


def streak(days,today):
    active=longest=0
    prev=None
    for d in sorted(set(days)):
        active=active+1 if prev is not None and d==prev+86400 else 1
        longest=max(active,longest)
        prev=d
    return (active if prev and prev>=today-86400 else 0),longest


@app.get('/dashboard')
def dashboard(code=None):
    if not g.user:
        return redirect(url_for('mobile_login'))
    p=student()
    windows=periods(now())
    awards=Award.query.filter_by(uid=p.uid).all()
    xp={k:sum(a.xp for a in awards if x<=a.at<y) for k,(x,y) in windows.items()}
    rows=Round.query.filter_by(uid=p.uid).filter(Round.closed.isnot(None),Round.chosen>=0).order_by(Round.closed.desc()).all()
    days=Counter(periods(r.closed)['today'][0] for r in rows)
    today=windows['today'][0]
    activity=[days[windows['week'][0]+i*86400] for i in range(7)]
    series=streak(days,today)
    correct=sum(bool(r.correct) for r in rows)
    mistakes=Counter(BANK[r.key][0] for r in rows if not r.correct and r.key in BANK)
    tries=Counter(BANK[r.key][0] for r in rows if r.key in BANK)
    weak=[k for k,m in mistakes.most_common() if tries[k]>=3 and m*3>=tries[k]]
    practice=PracticeResult.query.filter_by(student=p.uid)
    ranks=board(p)
    badges=[label for label,ok in [('First challenge',rows),('First star',awards),('Daily goal',days[today]>=p.goal),('7-day streak',series[0]>=7),('30-day streak',series[0]>=30)] if ok]
    batch=db.session.get(Batch,g.user.batch) if g.user.batch else None
    tasks=[]
    if batch and batch.active:
        finished={a.task for a in Attempt.query.filter_by(student=p.uid,closed=True)}
        tasks=[x for x in Task.query.filter(Task.batch==batch.id,Task.ends>now()).order_by(Task.ends) if x.id not in finished]
    level='Beginner'
    for required,label in [(30,'Explorer'),(80,'English Star'),(150,'English Achiever')]:
        if xp['all']>=required:
            level=label
    last=rows[:6]
    return portal('dashboard',p=p,code=code,level=level,tasks=tasks,latest=[(BANK[r.key][0],r.correct,r.closed) for r in last if r.key in BANK],xp=xp,active=activity,streak=series,done=days[today],
        rank=next((r for r,item,mine in ranks if mine),None),weak=weak,badges=badges,
        n=len(rows),right=correct,accuracy=round(100*correct/len(rows)) if rows else None,
        practice=practice.order_by(PracticeResult.id.desc()).limit(5).all(),count=practice.count())


def order(row):
    return sorted(range(3),key=lambda i:hmac.new(app.secret_key.encode(),(row.id+str(i)).encode(),'sha256').digest())


@app.route('/challenge',methods=['GET','POST'])
def challenge():
    p=student(True)
    t=now()
    mine=Round.query.filter_by(uid=p.uid)
    if request.method=='POST':
        if 'begin' in request.form:
            open_round=mine.filter_by(closed=None).first()
            if open_round and open_round.deadline>t:
                return redirect(url_for('challenge'),303)
            if open_round:
                open_round.closed=t
                open_round.chosen=-1
                open_round.correct=False
            if mine.filter(Round.started>t-3600).count()>=50:
                abort(429)
            won={x.key for x in Award.query.filter_by(uid=p.uid)}
            # Revisit a missed question on a later Dhaka day, without duplicate XP.
            previous=mine.filter(Round.chosen>=0).order_by(Round.closed.desc()).limit(150).all()
            seen=set()
            due=[]
            for attempt in previous:
                if attempt.key in seen or attempt.key not in BANK:
                    continue
                seen.add(attempt.key)
                if not attempt.correct and attempt.closed<periods(t)['today'][0]:
                    due.append(attempt.key)
            pool=due or list(set(BANK)-won) or list(BANK)
            recent=mine.order_by(Round.started.desc()).first()
            if recent and recent.started>=t:
                return redirect(url_for('challenge'),303)
            if recent and recent.key in pool and len(pool)>1:
                pool.remove(recent.key)
            row=Round(id=secrets.token_hex(16),uid=p.uid,key=secrets.choice(pool),started=t,deadline=t+config().seconds)
            db.session.add(row)
        else:
            row=mine.filter_by(id=field('round',32)).with_for_update().first()
            if not row:
                abort(404)
            if row.closed is None:
                row.chosen=num('answer',0,2) if t<row.deadline else -1
                row.correct=row.chosen>=0 and order(row)[row.chosen]==0
                row.closed=t
                if row.correct and not Award.query.filter_by(uid=p.uid,key=row.key).first():
                    db.session.add(Award(uid=p.uid,key=row.key,at=t,xp=config().points))
        db.session.commit()
        return redirect(url_for('challenge'),303)
    row=mine.order_by(Round.started.desc(),Round.id.desc()).first()
    if not row:
        return portal('challenge',row=None,seconds=config().seconds)
    group,stem,options,why=BANK[row.key]
    choices=list(enumerate(options[i] for i in order(row)))
    awarded=Award.query.filter_by(uid=p.uid,key=row.key).first()
    return portal('challenge',row=row,group=group,stem=stem,choices=choices,why=why,
        left=max(0,row.deadline-t),answer=options[0],award=awarded,seconds=config().seconds)


@app.route('/insights',methods=['GET','POST'])
def insights():
    guard(True)
    if request.method=='POST':
        if 'uid' in request.form:
            p=get(Learner,num('uid'),True)
            if not get(User,p.uid).batch:
                abort(403)
            p.approved=request.form.get('allow')=='yes'
        else:
            cfg=config()
            cfg.seconds=num('seconds',15,300)
            cfg.points=num('points',1,25)
            db.session.add(cfg)
        db.session.commit()
        return redirect(url_for('insights'),303)
    week=periods(now())['week'][0]
    members=db.session.query(Learner,Batch).join(User,User.id==Learner.uid).join(Batch,Batch.id==User.batch).filter(User.role=='student')
    for name,column in [('grade',Batch.grade),('batch',Batch.id),('uid',Learner.uid)]:
        if request.args.get(name):
            value=request.args.get(name,type=int)
            if not value or value>2147483647:
                abort(400)
            members=members.filter(column==value)
    from weekly_report import summarize
    cohort = members.with_entities(Learner.uid)
    answers = db.session.query(Round.uid, Round.key, Round.correct, db.func.count()).filter(
        Round.uid.in_(cohort), Round.closed >= week, Round.chosen >= 0
    ).group_by(Round.uid, Round.key, Round.correct)
    entries, active, breakdown = summarize(members.order_by(Batch.id, Learner.alias), answers, BANK)
    if request.args.get('export') == 'topics':
        out = io.StringIO()
        writer = csv.writer(out)
        writer.writerow(['Topic','Attempts','Correct','Incorrect','Students with 2+ mistakes'])
        writer.writerows(breakdown)
        return Response(out.getvalue(), mimetype='text/csv', headers={
            'Content-Disposition': 'attachment; filename=weekly-topics.csv', 'Cache-Control':'private, no-store'})
    if request.args.get('export')=='csv':
        out=io.StringIO()
        writer=csv.writer(out)
        writer.writerow(['Alias','Class','Batch ID','Weekly attempts','Correct','Topics with repeated mistakes'])
        for p,b,n,k,review in entries:
            writer.writerow([p.alias,b.grade,b.id,n,k,review])
        return Response(out.getvalue(),mimetype='text/csv',headers={'Content-Disposition':'attachment; filename=weekly-practice.csv'})
    return portal('insights',entries=entries,active=active,count=len(entries),breakdown=breakdown,cfg=config(),batches=Batch.query.all())

@app.get('/progress')
def practice_progress():
    if not g.user or g.user.role!='student':
        return dict(student=False)
    grade=request.args.get('grade',6,type=int)
    if grade not in range(6,11):
        abort(400)
    rows=PracticeResult.query.filter_by(student=g.user.id,grade=grade).order_by(PracticeResult.id.desc()).limit(1000)
    scores={}
    for r in rows:
        scores.setdefault(r.title,[r.points,r.total])
    return dict(student=True,scores=scores)
