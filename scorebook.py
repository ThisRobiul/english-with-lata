"""Personal practice only. Never read these self-reported scores as exam marks."""
import re
from flask import g, request, abort, render_template, redirect, url_for
from flask_wtf.csrf import generate_csrf
from itsdangerous import URLSafeTimedSerializer, BadSignature
from app import app, db, now, guard, num, field, get, Batch


class PracticeResult(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    student = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    attempt = db.Column(db.String(36), unique=True, nullable=False)
    title = db.Column(db.String(180), nullable=False)
    grade = db.Column(db.Integer, nullable=False)
    points = db.Column(db.Integer, nullable=False)
    total = db.Column(db.Integer, nullable=False)
    created = db.Column(db.Integer, nullable=False)


tickets = URLSafeTimedSerializer(app.secret_key, salt='personal-practice-v1')


@app.get('/join')
def student_join():
    if g.user:
        return redirect(url_for('home'))
    return render_template('student.html', join=True)


@app.get('/practice-session')
def practice_session():
    if not g.user or g.user.role != 'student':
        return dict(student=False, signed=bool(g.user))
    if g.user.batch and not get(Batch, g.user.batch).active:
        return dict(student=False, signed=True)
    return dict(student=True, signed=True, csrf=generate_csrf(),
                ticket=tickets.dumps([g.user.id, g.user.epoch]))


@app.route('/scores', methods=['GET', 'POST'])
def personal_scores():
    if request.method == 'GET' and not g.user:
        return redirect(url_for('login'))
    guard()
    if request.method == 'GET' and g.user.role != 'student':
        return redirect(url_for('home'))
    if g.user.role != 'student':
        abort(403)
    mine = PracticeResult.query.filter_by(student=g.user.id)
    if request.method == 'GET':
        page = max(1, min(100000, request.args.get('page', 1, type=int)))
        rows = mine.order_by(PracticeResult.id.desc()).offset((page-1)*20).limit(21).all()
        return render_template('student.html', join=False, rows=rows[:20],
                               more=len(rows)>20, page=page, count=mine.count())
    if g.user.batch and not get(Batch, g.user.batch).active:
        abort(403)
    try:
        if tickets.loads(field('ticket', 256), max_age=7200) != [g.user.id, g.user.epoch]:
            abort(403)
    except BadSignature:
        abort(403)
    key = field('attempt', 36)
    if not re.fullmatch('[a-f0-9]{32}', key):
        abort(400)
    total = num('total', 1, 1000)
    points = num('points', 0, total)
    if not mine.filter_by(attempt=key).first():
        db.session.add(PracticeResult(student=g.user.id, attempt=key, total=total,
                       points=points, grade=num('grade', 6, 10),
                       title=field('title', 180), created=now()))
        db.session.commit()
    return dict(saved=True)
