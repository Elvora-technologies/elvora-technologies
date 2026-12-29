"""Persistent workspace workflows and authoritative academy assessments."""
import base64
import copy
import csv
import hashlib
import io
import json
import os
import re
import secrets
import sqlite3
import threading
import time
import uuid
import smtplib
from email.message import EmailMessage
from datetime import date, datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import parse_qs

S = None
CATALOG = Path(__file__).parent / 'curriculum' / 'catalog.json'
WORK_ZONE = timezone(timedelta(hours=5, minutes=30))
PERSON_ROLES = ('intern','employee')
KINDS = {'ticket','evaluation','task', 'submission', 'discussion', 'announcement', 'leave', 'timesheet',
         'attendance', 'stipend', 'appointment', 'document', 'goal', 'bookmark',
         'retake', 'recovery', 'notification', 'enrollment', 'certificate', 'project', 'case-study'}

def now(): return datetime.now(timezone.utc).isoformat(timespec='seconds')
def ident(): return str(uuid.uuid4())
def clean(value, limit=4000): return str(value or '').strip()[:limit]
def require(condition, message='Access denied'):
    if not condition: raise ValueError(message)

def initialize(server):
    global S
    S = server
    with S.db() as c:
        c.executescript('''
        CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner TEXT NOT NULL, payload TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS records_owner_kind ON records(owner,kind);
        CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, payload TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS account_policy(user_id TEXT PRIMARY KEY, payload TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS uploads(id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, content BLOB NOT NULL, at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS reset_tokens(digest TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS assessments(id TEXT PRIMARY KEY, owner TEXT NOT NULL, course TEXT NOT NULL, module INTEGER NOT NULL, payload TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS assessments_owner ON assessments(owner,course,module);
        ''')
        if not c.execute("SELECT 1 FROM settings WHERE key='catalog'").fetchone():
            c.execute('INSERT INTO settings VALUES (?,?)', ('catalog', CATALOG.read_text(encoding='utf-8')))
        if not setting(c,'trusted-assessments-v1',False):
            for row in c.execute('SELECT payload FROM staff').fetchall():
                p=json.loads(row[0])
                for pr in p.get('academyCourses',{}).values():
                    pr['legacyProgress']={k:copy.deepcopy(pr.get(k)) for k in ('completedModules','quizAttempts','passedChallenges','progress')}
                    pr.update(completedModules=[],quizAttempts={},passedChallenges=[],progress=0)
                if p.get('task'):
                    t=p['task']; create(c,'task',p['id'],title=t.get('title','Onboarding'),detail=t.get('notes',''),dueDate=t.get('deadline',''),status=t.get('status','open'),comments=[])
                save_staff(c,p)
            put_setting(c,'trusted-assessments-v1',True)

def catalog(c): return json.loads(c.execute("SELECT payload FROM settings WHERE key='catalog'").fetchone()[0])
def setting(c, key, default=None):
    r=c.execute('SELECT payload FROM settings WHERE key=?',(key,)).fetchone()
    return json.loads(r[0]) if r else default
def put_setting(c,key,value): c.execute('INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload',(key,json.dumps(value)))
def audit(c,u,action,target): c.execute('INSERT INTO audit VALUES (?,?,?,?,?)',(ident(),u['id'],action,str(target),now()))
def rows(c,kind=None):
    result=c.execute('SELECT * FROM records'+(' WHERE kind=?' if kind else ''),(kind,) if kind else ())
    return [dict(json.loads(r['payload']),id=r['id'],kind=r['kind'],owner=r['owner']) for r in result]
def record(c, rid):
    r=c.execute('SELECT * FROM records WHERE id=?',(rid,)).fetchone()
    require(r is not None,'Record not found')
    return dict(json.loads(r['payload']),id=r['id'],kind=r['kind'],owner=r['owner'])
def put(c,item):
    item['updatedAt']=now()
    c.execute('INSERT INTO records VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,owner=excluded.owner,payload=excluded.payload',(item['id'],item['kind'],item['owner'],json.dumps(item)))
    return item
def create(c,kind,owner,**data): return put(c,dict(data,id=ident(),kind=kind,owner=owner,createdAt=now()))
def notify(c,owner,title,detail=''):
    item=create(c,'notification',owner,title=title,detail=detail,status='unread')
    recipient=c.execute('SELECT login FROM users WHERE person_id=? OR id=?',(owner,owner)).fetchone()
    if recipient and '@' in recipient[0]:queue_mail(c,recipient[0],title,detail)
    return item
def staff(c,pid):
    r=c.execute('SELECT payload FROM staff WHERE id=?',(pid,)).fetchone()
    require(r is not None,'Personnel record not found')
    return json.loads(r[0])
def save_staff(c,p): c.execute('UPDATE staff SET email=?,payload=? WHERE id=?',(p['email'],json.dumps(p),p['id']))
def scope(c,u):
    all_staff=[json.loads(r[0]) for r in c.execute('SELECT payload FROM staff')]
    if u['role']=='admin': return all_staff
    if u['role'] in PERSON_ROLES: return [p for p in all_staff if p['id']==u['person_id']]
    cohorts=setting(c,'cohorts:'+u['id'],[])
    return [p for p in all_staff if p.get('mentorId')==u['id'] or (u['role']=='manager' and p.get('cohort') in cohorts)]
def can_manage(c,u,pid): return u['role'] in ('admin','manager','mentor') and pid in {p['id'] for p in scope(c,u)}
def safe_person(p):
    p=copy.deepcopy(p)
    for progress in p.get('academyCourses',{}).values(): progress.pop('notes',None); progress.pop('drafts',None)
    return p
def allowed_account(c,u):
    policy=c.execute('SELECT payload FROM account_policy WHERE user_id=?',(u['id'],)).fetchone()
    if policy and json.loads(policy[0]).get('disabled'): return False
    if u.get('person_id'):
        r=c.execute('SELECT payload FROM staff WHERE id=?',(u['person_id'],)).fetchone()
        if not r: return False
        p=json.loads(r[0])
        if p.get('archived') or p.get('disabled'): return False
        if p.get('endDate') and p['endDate'] < date.today().isoformat(): return False
    return True

def module(c,u,cid,mid):
    cat=catalog(c); course=cat['courses'].get(cid)
    require(course and course.get('published',True),'Course is not published')
    mod=next((m for m in course['modules'] if m['id']==mid),None)
    require(mod,'Unknown module')
    enrollments=[e for e in rows(c,'enrollment') if e['owner']==u['person_id'] and not e.get('archived')]
    if enrollments: require(any(e['courseId']==cid for e in enrollments),'Course is not assigned')
    p=staff(c,u['person_id'])
    prior=course.get('prerequisite')
    if prior: require(len(p.get('academyCourses',{}).get(prior,{}).get('completedModules',[]))==len(cat['courses'][prior]['modules']),'Complete the prerequisite course first')
    return cat,course,mod,p

def progress(p,cid):
    return p.setdefault('academyCourses',{}).setdefault(cid,{'enrolled':True,'progress':0,'completedModules':[],
        'passedChallenges':[],'quizScores':{},'quizAttempts':{},'notes':{},'drafts':{},'lastModule':1})

def public_catalog(c,u):
    cat=copy.deepcopy(catalog(c))
    cat.pop('checks',None)
    for course in cat['courses'].values():
        for mod in course['modules']:
            for q in mod.get('quizzes',[]): q.pop('correct',None); q.pop('explanation',None)
            for ch in mod.get('challenges',[]): ch.pop('solution',None); ch.pop('tests',None); ch.pop('checks',None)
    cat['courses']={k:v for k,v in cat['courses'].items() if v.get('published',True)}
    assigned={r['courseId'] for r in rows(c,'enrollment') if r['owner']==u['person_id'] and not r.get('archived')}
    if assigned: cat['courses']={k:v for k,v in cat['courses'].items() if k in assigned}
    return cat

def quiz(c,u,d):
    cid=clean(d.get('courseId'),60); mid=int(d.get('moduleId',0)); request_id=clean(d.get('requestId'),80)
    require(request_id,'Submission ID required')
    cat,course,mod,p=module(c,u,cid,mid)
    previous=c.execute('SELECT payload FROM assessments WHERE id=? AND owner=?',(request_id,u['person_id'])).fetchone()
    if previous: return json.loads(previous[0])
    pr=progress(p,cid); old=pr.setdefault('quizAttempts',{}).get(str(mid),{})
    limit=3+int(old.get('extraAttempts',0))
    require(not old.get('passed') and old.get('attempts',0)<limit,'No attempts available; request a mentor retake')
    answers=d.get('answers'); questions=mod['quizzes']
    require(isinstance(answers,list) and len(answers)==len(questions),'Answer every question before submitting')
    require(all(type(a) is int and 0<=a<len(q['options']) for a,q in zip(answers,questions)),'Invalid answer choice')
    correct=sum(a==q['correct'] for a,q in zip(answers,questions)); passed=correct*100>=60*len(questions)
    result={'attempts':old.get('attempts',0)+1,'extraAttempts':old.get('extraAttempts',0),'score':round(correct/len(questions)*100),
        'correctCount':correct,'total':len(questions),'passed':passed,'answers':answers,'submittedAt':now(),'version':course.get('version',1),
        'questions':[{'question':q['question'],'options':q['options']} for q in questions]}
    if passed or result['attempts']>=limit: result['review']=[{'correct':q['correct'],'explanation':q['explanation']} for q in questions]
    pr['quizAttempts'][str(mid)]=result
    c.execute('INSERT INTO assessments (id,owner,course,module,payload) VALUES (?,?,?,?,?)',(request_id,u['person_id'],cid,mid,json.dumps(result)))
    save_staff(c,p); audit(c,u,'quiz-submit',f'{cid}/{mid}'); return result

def save_progress(c,u,d):
    cid=clean(d.get('courseId'),60); incoming=d.get('progress',{}); require(isinstance(incoming,dict),'Invalid progress')
    cat,course,mod,p=module(c,u,cid,int(incoming.get('lastModule',1)))
    pr=progress(p,cid)
    # The server owns scores, practice approvals and completion.
    notes=incoming.get('notes',{})
    if isinstance(notes,dict): pr['notes']={str(k):clean(v,2000) for k,v in notes.items() if str(k) in {str(m['id']) for m in course['modules']}}
    pr['lastModule']=mod['id']; pr['lastActive']=now(); p['lastCourse']=cid
    save_staff(c,p); return pr

def complete(c,u,d):
    cid=d['courseId']; mid=int(d['moduleId']); _,course,mod,p=module(c,u,cid,mid); pr=progress(p,cid)
    require(pr.get('quizAttempts',{}).get(str(mid),{}).get('passed'),'Pass the knowledge check first')
    require(pr.get('notes',{}).get(str(mid),'').strip(),'Save your takeaway first')
    keys=[f'{mid}-{i}' for i,_ in enumerate(mod.get('challenges',[]))] or [f'lab-{mid}']
    require(all(key in pr.get('passedChallenges',[]) for key in keys),'Complete the practice and mentor review first')
    if mid not in pr['completedModules']: pr['completedModules'].append(mid)
    pr['progress']=round(100*len(pr['completedModules'])/len(course['modules']))
    save_staff(c,p); audit(c,u,'complete-module',f'{cid}/{mid}'); return pr

def backup():
    require(not S.DATABASE_URL, "Use PostgreSQL backups for the hosted database.")
    folder=S.DATA_DIR/'backups'; folder.mkdir(exist_ok=True)
    target=folder/('backup-'+datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')+'-'+secrets.token_hex(3)+'.sqlite3')
    with S.LOCK, S.db() as src, sqlite3.connect(target) as dest: src.backup(dest)
    return target.name

def start_scheduler():
    def run():
        while True:
            try:
                folder=S.DATA_DIR/'backups'
                newest=max((p.stat().st_mtime for p in folder.glob('backup-*.sqlite3')),default=0) if folder.exists() else 0
                if not S.DATABASE_URL and time.time()-newest>86400: backup()
                with S.LOCK,S.db() as c: reminders(c)
                deliver_mail()
            except Exception as e: print('Background maintenance failed:',str(e),flush=True)
            time.sleep(60)
    threading.Thread(target=run,daemon=True).start()

def reminders(c):
    today=date.today().isoformat()
    for item in rows(c):
        if item['kind'] not in ('task','goal','enrollment','appointment'): continue
        if item.get('status') in ('completed','approved','rejected') or item.get('archived'): continue
        due=item.get('dueDate') or item.get('startDate','')[:10]
        if due and due<=today and item.get('lastReminder')!=today:
            notify(c,item['owner'],'Reminder: '+item['title'],'This item is due or past due. Open your workspace to update it.')
            item['lastReminder']=today;put(c,item)
    for row in c.execute('SELECT payload FROM staff').fetchall():
        person=json.loads(row[0])
        if person.get('archived') or person.get('disabled'): continue
        active=max((pr.get('lastActive','') for pr in person.get('academyCourses',{}).values()),default='')
        if active and (date.fromisoformat(today)-date.fromisoformat(active[:10])).days>=7 and person.get('lastInactivityReminder')!=today:
            notify(c,person['id'],'Ready for your next learning session?','You have not recorded learning activity in seven days. Open your plan or ask your mentor for help.')
            person['lastInactivityReminder']=today;save_staff(c,person)
    for row in c.execute('SELECT id,payload FROM enquiries').fetchall():
        lead=json.loads(row['payload'])
        if lead.get('followUp') and lead['followUp']<=today and lead.get('status') not in ('won','lost') and lead.get('lastReminder')!=today:
            owner=c.execute("SELECT id FROM users WHERE id=? OR (role='admin' AND ?='') LIMIT 1",(lead.get('owner',''),lead.get('owner',''))).fetchone()
            if owner:notify(c,owner['id'],'Enquiry follow-up: '+lead.get('name','Client'),'Review the enquiry pipeline and record your next action.')
            lead['lastReminder']=today;c.execute('UPDATE enquiries SET payload=? WHERE id=?',(json.dumps(lead),row['id']))

def queue_mail(c,recipient,subject,body):
    if '@' in recipient: create(c,'email-outbox','system',title=subject,recipient=recipient,detail=body,status='pending',attempts=0)

def deliver_mail():
    host=os.environ.get('ELVORA_SMTP_HOST');sender=os.environ.get('ELVORA_SMTP_FROM')
    if not host or not sender:return
    with S.db() as c: pending=[r for r in rows(c,'email-outbox') if r.get('status')=='pending' and r.get('attempts',0)<3][:10]
    for item in pending:
        try:
            msg=EmailMessage();msg['From']=sender;msg['To']=item['recipient'];msg['Subject']=item['title'];msg.set_content(item['detail'])
            with smtplib.SMTP(host,int(os.environ.get('ELVORA_SMTP_PORT','587')),timeout=15) as smtp:
                smtp.starttls()
                if os.environ.get('ELVORA_SMTP_USER'):smtp.login(os.environ['ELVORA_SMTP_USER'],os.environ.get('ELVORA_SMTP_PASSWORD',''))
                smtp.send_message(msg)
            item['status']='sent';item['sentAt']=now()
        except Exception as e:
            item['attempts']=item.get('attempts',0)+1;item['lastError']=str(e)[:200]
            if item['attempts']>=3:item['status']='failed'
        with S.LOCK,S.db() as c:put(c,item)

def visible_records(c,u):
    ids={p['id'] for p in scope(c,u)}
    return [r for r in rows(c) if (u['role']=='admin' or r['owner']==u.get('person_id') or
        (u['role'] not in PERSON_ROLES and r['owner'] in ids) or r['owner']==u['id'] or
        (r['kind']=='announcement' and (not r.get('cohort') or r.get('cohort') in {p.get('cohort') for p in scope(c,u)})))
        and r['kind'] not in ('personnel-document','email-outbox','team')
        and (u['role']=='admin' or r['kind']!='recovery')]

def member_teams(c,person_id):
    teams=[t for t in rows(c,'team') if not t.get('archived') and person_id in t['members']]
    if not teams: return []
    ids={pid for team in teams for pid in team['members']}
    members={}
    today=date.today().isoformat()
    for row in c.execute('SELECT id,payload FROM staff'):
        pid=row['id']
        if pid not in ids: continue
        p=json.loads(row['payload'])
        if p.get('archived') or p.get('disabled') or (p.get('endDate') and p['endDate']<today): continue
        members[pid]={'name':p['name'],'role':p['role'],'isSelf':pid==person_id}
    return [{'title':t['title'],'members':[members[pid] for pid in t['members'] if pid in members]}
            for t in teams if person_id in members]

def workspace(c,u):
    reminders(c)
    people=scope(c,u); records=visible_records(c,u)
    if u['role'] in ('admin','manager','mentor'):
        linked={r[0] for r in c.execute('SELECT person_id FROM users WHERE person_id IS NOT NULL')}
        for p in people: p['hasLogin']=p['id'] in linked
        ids={p['id'] for p in people}
        for team in rows(c,'team'):
            if u['role']=='admin' or (team['owner']==u['id'] and set(team['members'])<=ids):
                records.append(team)
    due=[r for r in records if r.get('dueDate') and r['dueDate']<date.today().isoformat() and r.get('status') not in ('approved','completed')]
    return {'user':{k:u.get(k) for k in ('id','name','role','person_id')},'people':[safe_person(p) for p in people],
        'myTeams':member_teams(c,u['person_id']) if u['role'] in PERSON_ROLES else [],
        'records':records,'overdue':len(due),'courses':[{'id':k,'title':v['title']} for k,v in (public_catalog(c,u) if u['role'] in PERSON_ROLES else catalog(c))['courses'].items()],
        'history':[dict(json.loads(r['payload']),owner=r['owner'],course=r['course'],module=r['module']) for r in c.execute('SELECT * FROM assessments ORDER BY rowid DESC') if r['owner'] in {p['id'] for p in people}],
        'accounts':[dict(dict(r),cohorts=setting(c,'cohorts:'+r['id'],[]),disabled=bool(json.loads((c.execute('SELECT payload FROM account_policy WHERE user_id=?',(r['id'],)).fetchone() or ['{}'])[0]).get('disabled'))) for r in c.execute("SELECT id,login,name,role FROM users WHERE person_id IS NULL")] if u['role']=='admin' else [],
        'enquiries':[dict(json.loads(r['payload']),id=r['id'],submittedAt=r['created_at']) for r in c.execute('SELECT * FROM enquiries')] if u['role'] in ('admin','manager') else [],
        'audit':[dict(r) for r in c.execute('SELECT * FROM audit ORDER BY at DESC LIMIT 200')] if u['role']=='admin' else [],
        'operations':{'emailConfigured':bool(os.environ.get('ELVORA_SMTP_HOST') and os.environ.get('ELVORA_SMTP_FROM')),'emailPending':sum(r.get('status')=='pending' for r in rows(c,'email-outbox')),'emailFailed':sum(r.get('status')=='failed' for r in rows(c,'email-outbox'))} if u['role']=='admin' else {}}

def sync_personnel_task(c, task):
    # Only the active portal assignment drives the single portal progress card.
    person=staff(c,task['owner'])
    current=person.get('task') or {}
    if current.get('recordId')!=task['id']: return
    status=task.get('status')
    current['status']={'completed':'completed','approved':'completed','submitted':'in-review','blocked':'blocked'}.get(status,'on-track')
    if current['status']=='completed': current['progress']=100
    elif current.get('progress')==100: current['progress']=0
    current.update(title=task['title'],deadline=task.get('dueDate',''))
    save_staff(c,person)

def validate_period(item):
    if item['kind'] not in ('appointment','leave'): return
    try:
        start, end = [datetime.fromisoformat(item[key]) for key in ('startDate','endDate')]
        valid = end > start if item['kind']=='appointment' else end >= start
    except (TypeError,ValueError,KeyError):
        valid = False
    require(valid,'Enter valid dates with the end after the start')

def team_action(c,u,d):
    require(u['role'] in ('admin','manager','mentor'))
    people={p['id']:p for p in scope(c,u)}
    today=date.today().isoformat()
    eligible={pid for pid,p in people.items() if not p.get('archived') and not p.get('disabled')
              and (not p.get('endDate') or p['endDate']>=today)}
    key=clean(d.get('teamId'),80)
    team=None
    if key:
        team=record(c,key)
        require(team['kind']=='team' and (u['role']=='admin' or
                (team['owner']==u['id'] and set(team['members'])<=people.keys())))
        require(d.get('version')==team['version'],'Membership changed. Refresh and try again.')
    title=clean(d.get('title'),180)
    require(title,'Enter a name or title')
    if d['action']=='save-team':
        members=d.get('members')
        require(isinstance(members,list) and 1<=len(members)<=200 and
                all(isinstance(pid,str) and pid in eligible for pid in members)
                and len(set(members))==len(members),'Select 1 to 200 distinct active people in your scope')
        if team:
            team.update(title=title,members=members,version=team['version']+1)
            put(c,team)
        else:
            team=create(c,'team',u['id'],title=title,members=members,version=1)
        audit(c,u,'save-team',team['id'])
        return team
    require(team and set(team['members'])<=eligible,'Update the team to remove inactive members first')
    kind=d.get('kind')
    require(kind in ('project','task'),'Choose a task or project')
    due=clean(d.get('dueDate'),10)
    if due: date.fromisoformat(due)
    priority=clean(d.get('priority'),20) or 'normal'
    require(priority in ('normal','high','urgent'),'Invalid priority')
    group=ident()
    project_id=clean(d.get('projectId'),80)
    projects={}
    if project_id:
        require(kind=='task')
        projects={r['owner']:r for r in rows(c,'project') if r.get('teamId')==key
                  and r.get('assignmentId')==project_id and not r.get('archived')}
        require(projects,'Project unavailable')
    for pid in team['members']:
        if project_id and pid not in projects:
            source=next(iter(projects.values()))
            projects[pid]=create(c,'project',pid,title=source['title'],detail=source['detail'],
                dueDate=source.get('dueDate',''),status='open',teamId=key,teamName=team['title'],
                assignmentId=project_id,author=u['id'],comments=[])
        item=create(c,kind,pid,title=title,detail=clean(d.get('detail')),status='open',
                    teamId=key,teamName=team['title'],assignmentId=group,author=u['id'],comments=[],
                    dueDate=due,priority=priority,project=projects[pid]['id'] if project_id else '')
        notify(c,pid,title,team['title']+' assigned a new '+kind+'.')
        audit(c,u,'team-'+kind,item['id'])
    return {'count':len(team['members']),'assignmentId':group}

def mentor_options(c):
    return [dict(r) for r in c.execute("SELECT id,name,login FROM users WHERE role='mentor' ORDER BY name,login")
            if allowed_account(c,dict(r))]

def set_mentor(c,p,mentor_id):
    mentor_id=clean(mentor_id,80)
    mentor=next((m for m in mentor_options(c) if m['id']==mentor_id),None) if mentor_id else None
    require(not mentor_id or mentor,'Choose an active mentor account')
    if p.get('mentorId') and p['mentorId']!=mentor_id:
        c.execute('DELETE FROM reset_tokens WHERE user_id IN (SELECT id FROM users WHERE person_id=?)',(p['id'],))
    p.update(mentorId=mentor_id,mentor=mentor['name'] if mentor else '')

def action(c,u,d):
    name=d.get('action'); pid=clean(d.get('personId'),80); own=u.get('person_id')
    if name in ('save-team','assign-team'): return team_action(c,u,d)
    if name=='personnel-document':
        require(u['role']=='admin','Only administrators can issue personnel documents')
        p=staff(c,pid); require(not p.get('archived'),'Restore this person before issuing documents')
        kind=d.get('documentType'); require(kind in ('offer','internship'),'Choose an offer letter or internship certificate')
        start=clean(d.get('startDate'),10); end=clean(d.get('endDate'),10)
        try:
            first=date.fromisoformat(start)
            last=date.fromisoformat(end) if end else None
        except ValueError: raise ValueError('Enter valid dates')
        require(not last or last>=first,'End date must be after the start date')
        role=clean(d.get('role'),120); require(role,'Role is required')
        if kind=='internship':
            require(p.get('type')=='intern','Completion certificates are for interns')
            require(last and last<=date.today(),'Completion date must not be in the future')
            require(d.get('confirmCompletion') is True,'Confirm that the internship was completed')
        signer=clean(d.get('signer'),120); signer_title=clean(d.get('signerTitle'),120) or 'Authorized signatory'
        item=create(c,'personnel-document',pid,title='Offer letter' if kind=='offer' else 'Internship completion certificate',
            documentType=kind,name=p['name'],role=role,personType=p['type'],internId=p.get('internId',''),
            startDate=start,endDate=end,workMode=clean(d.get('workMode'),80),compensation=clean(d.get('compensation'),200),
            detail=clean(d.get('detail'),1800),signer=signer,signerTitle=signer_title,
            includeStamp=d.get('includeStamp') is True,issuedAt=now(),issuer=u['name'],verification=secrets.token_hex(12))
        audit(c,u,'issue-'+kind,item['id'])
        return {'id':item['id'],'url':('personnel-document.html?id='+item['id']) if kind=='offer' else ('certificate.html?id='+item['verification'])}
    if name=='clock':
        require(own,'A personnel account is required')
        stamp=datetime.now(timezone.utc).replace(microsecond=0)
        today=stamp.astimezone(WORK_ZONE).date().isoformat()
        entries=[r for r in rows(c,'attendance') if r['owner']==own and r.get('checkIn') and not r.get('archived')]
        item=next((r for r in entries if not r.get('checkOut')),None)
        if item:
            require(d.get('operation','out')=='out','Already checked in')
            seconds=(stamp-datetime.fromisoformat(item['checkIn'])).total_seconds()
            require(seconds>=0,'Invalid check-in time')
            item.update(checkOut=stamp.isoformat(),hours=round(seconds/3600,2),status='completed')
            put(c,item)
        else:
            require(d.get('operation','in')=='in','Check in first')
            require(not any(r['date']==today for r in entries),'Already checked out today')
            item=create(c,'attendance',own,title='Attendance '+today,date=today,checkIn=stamp.isoformat(),status='present')
        audit(c,u,'attendance-clock',item['id']);return item
    if name=='enable-employee':
        require(u['role']=='admin')
        p=staff(c,pid)
        require(p['type']=='employee' and not p.get('archived') and not p.get('disabled'),'Active employee required')
        require(not c.execute('SELECT id FROM users WHERE person_id=? OR login=?',(pid,p['email'])).fetchone(),'Account already exists')
        password=secrets.token_urlsafe(18)
        c.execute('INSERT INTO users VALUES (?,?,?,?,?,?)',(ident(),p['email'],p['name'],'employee',pid,S.hash_password(password)))
        audit(c,u,name,pid)
        return {'initialPassword':password}
    if name=='assign-mentor':
        require(u['role']=='admin','Only administrators can assign mentors')
        ids=d.get('ids')
        require(isinstance(ids,list) and 1<=len(ids)<=200 and all(isinstance(i,str) for i in ids)
                and len(set(ids))==len(ids),'Select up to 200 different people')
        require(isinstance(d.get('mentorId'),str),'Select a mentor or Unassigned')
        for target in ids:
            p=staff(c,target)
            require(not p.get('archived'),'Restore archived people before assigning a mentor')
            set_mentor(c,p,d['mentorId'])
            save_staff(c,p)
            audit(c,u,name,target+':'+p['mentorId'])
        return {'count':len(ids)}
    if name=='profile':
        require(u['role'] in ('admin','manager') and can_manage(c,u,pid)); p=staff(c,pid)
        if 'mentorId' in d or 'mentor' in d:
            require(u['role']=='admin','Only administrators can assign mentors')
            if 'mentorId' in d: set_mentor(c,p,d['mentorId'])
        for key in ('name','email','role','discipline','cohort','startDate','endDate'):
            if key in d:
                if key=='cohort' and u['role']!='admin':
                    require(d[key]==p.get(key,''),'Only administrators can change assignments')
                p[key]=clean(d[key],254)
        checked=S.validate_member(p); p.update({k:checked[k] for k in ('name','email','role','discipline','mentor','startDate','endDate')})
        for key in ('disabled','archived'):
            if key in d: p[key]=bool(d[key])
        save_staff(c,p); c.execute('UPDATE users SET login=?,name=? WHERE person_id=?',(p['email'],p['name'],pid))
        if p.get('disabled') or p.get('archived'): c.execute('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE person_id=?)',(pid,))
        audit(c,u,'profile-update',pid); return safe_person(p)
    if name=='account':
        require(u['role']=='admin'); role=d.get('role'); require(role in ('admin','manager','mentor'),'Invalid account role')
        login=clean(d.get('login'),254).lower(); require('@' in login and d.get('name'),'Name and email required')
        password=secrets.token_urlsafe(18); uid=ident()
        c.execute('INSERT INTO users VALUES (?,?,?,?,?,?)',(uid,login,clean(d['name'],120),role,None,S.hash_password(password)))
        put_setting(c,'cohorts:'+uid,[clean(x,80) for x in d.get('cohorts',[])])
        audit(c,u,'account-create',uid); return {'login':login,'initialPassword':password}
    if name=='account-policy':
        require(u['role']=='admin'); uid=d.get('userId'); require(uid!=u['id'],'Cannot disable your own account')
        require(c.execute('SELECT 1 FROM users WHERE id=?',(uid,)).fetchone(),'Account not found')
        c.execute('INSERT INTO account_policy VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET payload=excluded.payload',(uid,json.dumps({'disabled':bool(d.get('disabled'))})))
        put_setting(c,'cohorts:'+uid,[clean(x,80) for x in d.get('cohorts',[])])
        c.execute('DELETE FROM sessions WHERE user_id=?',(uid,)); audit(c,u,name,uid); return {'ok':True}
    if name=='reset-link':
        require(u['role']=='admin' or can_manage(c,u,pid))
        target=c.execute('SELECT id FROM users WHERE person_id=? OR id=?',(pid,d.get('userId','') if u['role']=='admin' else '')).fetchone()
        require(target,'Account not found'); token=secrets.token_urlsafe(32)
        c.execute('INSERT INTO reset_tokens VALUES (?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),target[0],int(time.time())+1800))
        audit(c,u,name,target[0]); return {'resetLink':'reset-password.html#'+token,'expiresMinutes':30}
    if name=='create':
        kind=d.get('kind'); require(kind in KINDS-{'notification','certificate','recovery','attendance'},'Unknown record type')
        manager=u['role'] in ('admin','manager','mentor')
        if kind=='case-study': require(u['role']=='admin' and not pid)
        elif kind=='announcement':
            require(manager and not pid)
            if u['role']!='admin':
                require(clean(d.get('cohort')) and clean(d.get('cohort')) in {p.get('cohort') for p in scope(c,u)},'Choose a cohort in your scope')
        elif kind=='project': require(manager and (not pid or can_manage(c,u,pid)))
        elif kind in ('task','enrollment','stipend','evaluation'): require(can_manage(c,u,pid))
        else:
            pid=pid or own
            require(pid==own or can_manage(c,u,pid))
        owner=pid or u['id']
        title=clean(d.get('title'),180); require(title,'Title required')
        data={key:clean(d.get(key),16000 if key=='detail' else 254) for key in
              ('priority','category','project','detail','courseId','moduleId','challengeKey','taskId','dueDate','startDate','endDate','cohort','url','amount','hours','date','attachmentId')}
        if data['url']: require(data['url'].startswith(('https://','http://')),'Use an http(s) URL')
        if data['courseId']:
            course=catalog(c)['courses'].get(data['courseId']);require(course,'Unknown course')
            if data['moduleId']:require(data['moduleId'].isdigit() and int(data['moduleId']) in {m['id'] for m in course['modules']},'Unknown module')
        if kind=='retake':require(data['courseId'] and data['moduleId'],'Choose a course and module for the retake')
        if kind=='enrollment': require(data['courseId'] in catalog(c)['courses'],'Unknown course')
        validate_period(dict(data,kind=kind))
        if data['dueDate']: date.fromisoformat(data['dueDate'])
        if kind=='ticket': require(data['detail'],'Describe the issue')
        if kind=='evaluation':
            require(data['detail'],'Enter evaluation feedback')
            data['date']=datetime.now(WORK_ZONE).date().isoformat()
        if data['project']:
            project=record(c,data['project'])
            require(kind=='task' and project['kind']=='project' and project['owner']==owner,'Select a project assigned to this person')
        if kind=='task': require(data['priority'] in ('','normal','high','urgent'),'Invalid priority')
        if kind in ('stipend','timesheet'): require(float(data['amount' if kind=='stipend' else 'hours'] or 0)>0,'Enter a positive amount or hours')
        if kind=='timesheet':require(float(data['hours'])<=24,'Hours must not exceed 24 per entry')
        if data['attachmentId']:
            upload=c.execute('SELECT owner FROM uploads WHERE id=?',(data['attachmentId'],)).fetchone(); require(upload and (upload[0]==own or can_manage(c,u,upload[0])))
        if kind=='submission':
            require(data['detail'] or data['url'] or data['attachmentId'],'Add code, a link or an attachment')
            if data['challengeKey']:require(data['courseId'] and data['moduleId'],'An exercise reference requires its course and module')
            if data['taskId']:
                task=record(c,data['taskId']); require(task['kind']=='task' and task['owner']==owner,'Invalid task')
        item=create(c,kind,owner,title=title,**data,status='submitted' if kind in ('submission','leave','retake','appointment','document','timesheet') else 'open',author=u['id'],comments=[])
        audit(c,u,'create-'+kind,item['id'])
        if not manager and kind in ('ticket','leave','submission','appointment'):
            mentor=staff(c,owner).get('mentorId')
            if mentor: notify(c,mentor,title,'New '+kind+' from '+u['name'])
        if manager and owner!=u['id']: notify(c,owner,title,'A new '+kind+' is available in your workspace.')
        return item
    if name in ('update','comment','delete'):
        item=record(c,d.get('id')); manager=can_manage(c,u,item['owner']) or u['role']=='admin'
        require(item['kind'] not in ('team','personnel-document'),'Use the dedicated workflow for this record')
        announcement_visible=item['kind']=='announcement' and (not item.get('cohort') or item.get('cohort') in {p.get('cohort') for p in scope(c,u)})
        require(manager or item['owner'] in (own,u['id']) or (name=='comment' and announcement_visible))
        require(item['kind'] not in ('email-outbox','attendance'),'This record is read only')
        if name=='delete':
            require(manager or item['kind'] in ('goal','bookmark')); item['archived']=True
        elif name=='comment':
            text=clean(d.get('text')); require(text,'Comment is empty')
            item.setdefault('comments',[]).append({'text':text,'by':u['name'],'userId':u['id'],'at':now()})
        else:
            status=d.get('status'); require(status in ('open','in-progress','blocked','submitted','approved','rejected','completed','read','paid','published','draft'),'Invalid status')
            if item['kind']=='ticket': require(manager and status in ('open','completed'),'Reviewer required')
            if item['kind']=='evaluation': require(manager,'Reviewer required')
            if not manager:
                require(item['kind'] in ('goal','bookmark','notification','task') and status in ('open','in-progress','blocked','submitted','completed','read'),'Only a reviewer can approve this record')
                if item['kind']=='task':
                    require(item.get('status') not in ('completed','approved') and status in ('open','blocked','submitted','in-progress'),'Submit work for review')
            item['status']=status
            if manager or item['kind'] in ('goal','bookmark'):
                for key in ('title','dueDate','url','startDate','endDate'):
                    if key in d:item[key]=clean(d[key],254)
                if item.get('url'):require(item['url'].startswith(('https://','http://')),'Use an http(s) URL')
            if item['kind'] in ('leave','appointment') and ('startDate' in d or 'endDate' in d): validate_period(item)
            if d.get('detail') is not None and (manager or item['kind'] in ('goal','bookmark')): item['detail']=clean(d['detail'],16000)
            if status=='approved' and manager:
                if item['kind']=='retake':
                    p=staff(c,item['owner']); pr=progress(p,item['courseId']); q=pr.setdefault('quizAttempts',{}).setdefault(str(item['moduleId']),{'attempts':0})
                    require(not item.get('granted'),'Retake already granted'); q['extraAttempts']=q.get('extraAttempts',0)+1; q.pop('review',None); item['granted']=True; save_staff(c,p)
                if item['kind']=='submission':
                    p=staff(c,item['owner'])
                    if item.get('courseId') and item.get('challengeKey'):
                        pr=progress(p,item['courseId']); key=item['challengeKey']; cat=catalog(c); mod=next((m for m in cat['courses'][item['courseId']]['modules'] if m['id']==int(item['moduleId'])),None)
                        require(mod and key in ([f"{mod['id']}-{i}" for i,_ in enumerate(mod.get('challenges',[]))] or [f"lab-{mod['id']}"]),'Invalid exercise')
                        if key not in pr['passedChallenges']: pr['passedChallenges'].append(key)
                        save_staff(c,p)
                    if item.get('taskId'):
                        task=record(c,item['taskId']); require(task['owner']==item['owner']); task['status']='completed'; put(c,task); sync_personnel_task(c,task)
            if item['kind']=='task': sync_personnel_task(c,item)
            if not manager and item['kind']=='task' and status in ('blocked','submitted'):
                mentor=staff(c,own).get('mentorId')
                if mentor: notify(c,mentor,item['title'],'Task '+status+' by '+u['name'])
            notify(c,item['owner'],item['title'],f"Status updated: {status}. {clean(d.get('feedback'))}")
            if item['kind']=='appointment' and item.get('requesterEmail'):
                queue_mail(c,item['requesterEmail'],'Consultation request: '+status,'Requested time: '+item.get('startDate','')+'. '+clean(d.get('feedback')))
            if d.get('feedback'): item.setdefault('comments',[]).append({'text':clean(d['feedback']),'by':u['name'],'at':now()})
        audit(c,u,name+'-'+item['kind'],item['id']); return put(c,item)
    if name=='certificate':
        require(can_manage(c,u,pid)); p=staff(c,pid); cid=d.get('courseId'); course=catalog(c)['courses'].get(cid); require(course,'Unknown course')
        require(len(progress(p,cid)['completedModules'])==len(course['modules']),'All modules must be completed')
        require(any(r['kind']=='submission' and r['owner']==pid and r.get('courseId')==cid and r.get('title','').lower().startswith('capstone') and r.get('status')=='approved' for r in rows(c)),'Approve a capstone submission first')
        item=create(c,'certificate',pid,title=course['title'],name=p['name'],verification=secrets.token_hex(12),issuedAt=now(),issuer=u['name'])
        audit(c,u,'certificate',item['id']); notify(c,pid,'Certificate issued',course['title']); return item
    if name=='enquiry':
        require(u['role'] in ('admin','manager')); r=c.execute('SELECT payload FROM enquiries WHERE id=?',(d.get('id'),)).fetchone(); require(r,'Enquiry not found'); p=json.loads(r[0])
        for key in ('status','owner','followUp','notes','replyLog'): p[key]=clean(d.get(key),4000)
        if d.get('convert'): p['projectId']=create(c,'project',u['id'],title=p.get('company') or p['name'],detail=p['message'],status='open')['id']
        c.execute('UPDATE enquiries SET payload=? WHERE id=?',(json.dumps(p),d['id'])); audit(c,u,name,d['id']); return p
    if name=='site-settings':
        require(u['role']=='admin'); value=d.get('value'); require(isinstance(value,dict),'Invalid settings')
        value={k:clean(value.get(k),12000) for k in ('domain','headline','description','clientCount','services','faq','bookingUrl')}
        require(not value['domain'] or re.fullmatch(r'https://[a-zA-Z0-9.-]+(?::\d+)?',value['domain']),'Use an HTTPS origin without a trailing slash')
        require(not value['bookingUrl'] or value['bookingUrl'].startswith('https://'),'Use an HTTPS booking URL')
        require(not value['clientCount'] or value['clientCount'].isdigit(),'Clients served must be a whole number')
        for key in ('services','faq'):
            entries=[line for line in value[key].splitlines() if line.strip()]
            require(len(entries)<=6 and all('|' in line and all(part.strip() for part in line.split('|',1)) for line in entries),'Use up to six Title | Description or Question | Answer lines')
        put_setting(c,'site',value); audit(c,u,name,'public'); return value
    if name=='catalog-save':
        require(u['role']=='admin'); new=d.get('course'); require(isinstance(new,dict),'Invalid course')
        cat=catalog(c); cid=new.get('id'); require(cid in cat['courses'],'Unknown course')
        require(new.get('modules') and len(new['modules'])<=30,'Invalid modules')
        prior=new.get('prerequisite');visited={cid}
        while prior:
            require(prior in cat['courses'] and prior not in visited,'Prerequisites must reference another course without a cycle')
            visited.add(prior);prior=cat['courses'][prior].get('prerequisite')
        require([m.get('id') for m in new['modules']]==[m['id'] for m in cat['courses'][cid]['modules']],'Keep existing module IDs and order to preserve progress')
        for m in new['modules']:
            require(m.get('title') and m.get('quizzes') and len(m['quizzes'])>=5,'Each module requires a title and at least 5 questions')
            for q in m['quizzes']: require(q.get('question') and len(q.get('options',[]))>=2 and type(q.get('correct')) is int and 0<=q['correct']<len(q['options']),'Invalid quiz question')
        old=cat['courses'][cid]; create(c,'course-version',u['id'],title=old['title'],course=old)
        new['version']=old.get('version',1)+1; cat['courses'][cid]=new; put_setting(c,'catalog',cat); audit(c,u,name,cid); return {'version':new['version']}
    if name=='bulk':
        require(u['role'] in ('admin','manager')); ids=d.get('ids',[]); require(isinstance(ids,list) and 0<len(ids)<=200,'Select up to 200 people')
        for target in ids:
            require(can_manage(c,u,target)); p=staff(c,target)
            if d.get('operation')=='archive': p['archived']=True; save_staff(c,p); c.execute('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE person_id=?)',(target,))
            else: create(c,'task',target,title=clean(d.get('title'),180) or 'Assigned work',detail=clean(d.get('detail')),dueDate=clean(d.get('dueDate'),10),status='open',comments=[])
        audit(c,u,'bulk-'+str(d.get('operation')),','.join(ids)); return {'count':len(ids)}
    if name=='import':
        require(u['role']=='admin'); reader=csv.DictReader(io.StringIO(clean(d.get('csv'),100000))); parsed=[]
        for row in reader:
            require(len(parsed)<200,'Limit imports to 200 rows')
            p=S.validate_member(dict(row,task={'title':'Onboarding'})); parsed.append(p)
        require(len({p['email'] for p in parsed})==len(parsed),'Duplicate emails in file')
        for p in parsed: require(not c.execute('SELECT 1 FROM staff WHERE email=?',(p['email'],)).fetchone(),'Email already exists: '+p['email'])
        if not d.get('commit'): return {'preview':parsed}
        credentials=[]
        for p in parsed:
            password=secrets.token_urlsafe(18)
            if p['type']=='intern': p['internId']='INT-'+secrets.token_hex(4).upper()
            c.execute('INSERT INTO staff (id,email,payload) VALUES (?,?,?)',(p['id'],p['email'],json.dumps(p)))
            c.execute('INSERT INTO users VALUES (?,?,?,?,?,?)',(ident(),p['email'],p['name'],p['type'],p['id'],S.hash_password(password))); credentials.append({'email':p['email'],'password':password})
        audit(c,u,'import-staff',len(parsed)); return {'created':len(parsed),'credentials':credentials}
    raise ValueError('Unknown action')

def handle(h,method,path):
    public=path in ('/api/site','/api/auth/recover','/api/auth/reset','/api/verify-certificate','/api/booking')
    routes=path.startswith('/api/platform/') or path in ('/api/course/catalog','/api/course/quiz','/api/course/complete','/api/course/progress','/api/course/draft') or public
    if not routes: return False
    try:
        u=None if public else h.require(mutation=method!='GET')
        if not public and not u: return True
        d=h.body() if method!='GET' else parse_qs(h.path.partition('?')[2])
        if S.DATABASE_URL and path in ('/api/platform/backup','/api/platform/backup-download','/api/platform/restore'):
            require(u['role']=='admin')
            h.send_json(409, {'error':'Hosted database: use PostgreSQL export and restore. Local SQLite snapshots are unavailable.'})
            return True
        if path=='/api/platform/backup':
            require(u['role']=='admin')
            if method=='POST': result={'name':backup()}
            else: result=[p.name for p in sorted((S.DATA_DIR/'backups').glob('backup-*.sqlite3'),reverse=True)]
            h.send_json(200,result); return True
        if path=='/api/platform/backup-download':
            require(u['role']=='admin' and method=='GET');name=(d.get('name') or [''])[0];require(re.fullmatch(r'backup-[\w-]+\.sqlite3',name),'Invalid backup name');file=S.DATA_DIR/'backups'/name;require(file.is_file(),'Snapshot not found');raw=file.read_bytes()
            h.send_response(200);h.send_header('Content-Type','application/octet-stream');h.send_header('Content-Disposition','attachment; filename="'+name+'"');h.send_header('Content-Length',str(len(raw)));h.end_headers();h.wfile.write(raw);return True
        if path=='/api/platform/restore':
            require(u['role']=='admin' and method=='POST'); name=d.get('name',''); require(re.fullmatch(r'backup-[\w-]+\.sqlite3',name),'Invalid backup name'); file=S.DATA_DIR/'backups'/name; require(file.is_file(),'Backup not found'); backup()
            with S.LOCK,sqlite3.connect(file) as src,sqlite3.connect(S.DB_PATH) as dst:
                require(src.execute('PRAGMA integrity_check').fetchone()[0]=='ok','Backup integrity failed')
                tables={r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}; require({'users','staff','records','settings','assessments'}<=tables,'Backup schema is incompatible')
                src.backup(dst); dst.execute('DELETE FROM sessions'); dst.execute('INSERT INTO audit VALUES (?,?,?,?,?)',(ident(),u['id'],'restore-backup',name,now())); dst.commit()
            h.send_json(200,{'ok':True,'message':'Restored. Sign in again.'}); return True
        with S.LOCK,S.db() as c:
            if path=='/api/platform/mentors':
                require(method=='GET' and u['role']=='admin')
                result=mentor_options(c)
            elif path=='/api/platform/personnel-documents':
                require(method=='GET' and u['role']=='admin','Administrator access required')
                pid=(d.get('personId') or [''])[0]
                result=[{'title':r['title'],'issuedAt':r['issuedAt'],'url':('personnel-document.html?id='+r['id']) if r['documentType']=='offer' else ('certificate.html?id='+r['verification'])} for r in rows(c,'personnel-document') if r['owner']==pid]
            elif path=='/api/platform/personnel-document':
                require(method=='GET' and u['role']=='admin','Administrator access required')
                item=record(c,(d.get('id') or [''])[0]);require(item['kind']=='personnel-document','Document not found');result=item
            elif path=='/api/site':
                result={'settings':setting(c,'site',{}),'caseStudies':[r for r in rows(c,'case-study') if r.get('status')=='published' and not r.get('archived')]}
            elif path=='/api/verify-certificate':
                token=(d.get('id') or [''])[0]
                result=next(({k:r[k] for k in ('title','name','issuedAt','verification','issuer')} for r in rows(c,'certificate') if r['verification']==token),None)
                if result: result['documentType']='course'
                if not result:
                    result=next(({k:r.get(k,'') for k in ('documentType','title','name','role','startDate','endDate','signer','signerTitle','includeStamp','issuedAt','verification')} for r in rows(c,'personnel-document') if r.get('documentType')=='internship' and r['verification']==token),None)
                require(result,'Certificate not found')
            elif path=='/api/auth/recover':
                require(method=='POST'); require(h.allowed_rate('recovery',5,3600),'Try again later')
                login=clean(d.get('login'),254).lower(); user=c.execute('SELECT * FROM users WHERE login=?',(login,)).fetchone()
                if user:
                    create(c,'recovery',user['person_id'] or user['id'],title='Account recovery',detail=login,status='submitted')
                    domain=setting(c,'site',{}).get('domain') or os.environ.get('ELVORA_PUBLIC_ORIGIN')
                    if domain and os.environ.get('ELVORA_SMTP_HOST'):
                        token=secrets.token_urlsafe(32);c.execute('INSERT INTO reset_tokens VALUES (?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),user['id'],int(time.time())+1800))
                        queue_mail(c,login,'Reset your Elvora password',f'Use this link within 30 minutes: {domain}/reset-password.html#{token}\nIf you did not request a reset, ignore this message.')
                result={'message':'If an account matches, a recovery request has been sent to the administrator.'}
            elif path=='/api/auth/reset':
                require(method=='POST'); require(h.allowed_rate('reset',10,600),'Try again later'); digest=hashlib.sha256(clean(d.get('token'),200).encode()).hexdigest()
                token=c.execute('SELECT * FROM reset_tokens WHERE digest=? AND expires>?',(digest,int(time.time()))).fetchone(); require(token,'Link expired or already used')
                password=str(d.get('password','')); require(14<=len(password)<=200,'Password must contain 14–200 characters')
                c.execute('UPDATE users SET password_hash=? WHERE id=?',(S.hash_password(password),token['user_id'])); c.execute('DELETE FROM sessions WHERE user_id=?',(token['user_id'],)); c.execute('DELETE FROM reset_tokens WHERE user_id=?',(token['user_id'],)); result={'ok':True}
            elif path=='/api/booking':
                require(method=='POST');require(h.allowed_rate('booking',5,3600),'Too many requests; try later')
                name=clean(d.get('name'),120);email=clean(d.get('email'),254);start=clean(d.get('startDate'),40)
                require(name and '@' in email and start and d.get('consent') is True,'Name, email, time and consent are required')
                admin_id=c.execute("SELECT id FROM users WHERE role='admin' LIMIT 1").fetchone()[0]
                datetime.fromisoformat(start.replace('Z','+00:00'))
                result=create(c,'appointment',admin_id,title='Consultation: '+name,detail=email+'\n'+clean(d.get('detail')),requesterEmail=email,startDate=start,endDate=start,status='submitted',comments=[])
                queue_mail(c,email,'Consultation request received','We received your requested time: '+start+'. Our team will confirm availability.');result={'ok':True}
            elif path=='/api/platform/workspace': result=workspace(c,u)
            elif path=='/api/platform/action': require(method=='POST'); result=action(c,u,d)
            elif path=='/api/platform/catalog': require(u['role']=='admin'); result=catalog(c)
            elif path=='/api/platform/site-settings': require(u['role']=='admin'); result=setting(c,'site',{})
            elif path=='/api/platform/upload':
                require(method=='POST'); pid=d.get('personId') or u.get('person_id') or u['id']; require(pid in (u.get('person_id'),u['id']) or can_manage(c,u,pid))
                content=base64.b64decode(d.get('content',''),validate=True); require(0<len(content)<=2*1024*1024,'Files must be 1 byte–2 MB'); filename=Path(clean(d.get('name'),160)).name
                require(filename and Path(filename).suffix.lower() in ('.pdf','.txt','.csv','.py','.js','.json','.zip','.png','.jpg','.docx'), 'Unsupported file type')
                uid=ident(); c.execute('INSERT INTO uploads VALUES (?,?,?,?,?)',(uid,pid,filename,content,now())); audit(c,u,'upload',uid); result={'id':uid,'name':filename}
            elif path=='/api/platform/download':
                uid=(d.get('id') or [''])[0]; r=c.execute('SELECT * FROM uploads WHERE id=?',(uid,)).fetchone(); require(r and (u['role']=='admin' or (u['role']=='manager' and r['owner'].startswith('enquiry:')) or r['owner'] in (u.get('person_id'),u['id']) or can_manage(c,u,r['owner'])))
                h.send_response(200); h.send_header('Content-Type','application/octet-stream'); h.send_header('Content-Disposition','attachment; filename="'+re.sub(r'[^a-zA-Z0-9_.-]','_',r['name'])+'"'); h.send_header('Content-Length',str(len(r['content']))); h.end_headers(); h.wfile.write(r['content']); return True
            elif path=='/api/course/catalog': require(u['role'] in PERSON_ROLES); result=public_catalog(c,u)
            elif path=='/api/course/quiz': require(u['role'] in PERSON_ROLES and method=='POST'); result=quiz(c,u,d)
            elif path=='/api/course/complete': require(u['role'] in PERSON_ROLES and method=='POST'); result=complete(c,u,d)
            elif path=='/api/course/progress': require(u['role'] in PERSON_ROLES and method=='POST'); result=save_progress(c,u,d)
            elif path=='/api/course/draft':
                require(u['role'] in PERSON_ROLES and method=='POST'); cid=d.get('courseId'); _,_,mod,p=module(c,u,cid,int(d.get('moduleId',1))); pr=progress(p,cid)
                value=d.get('value',{}); require(isinstance(value,dict) and len(json.dumps(value))<=100000,'Draft is too large'); pr.setdefault('drafts',{})[str(mod['id'])]=value; save_staff(c,p); result={'savedAt':now()}
            else: raise ValueError('Unknown endpoint')
        h.send_json(200,result)
    except (ValueError,KeyError,TypeError,sqlite3.IntegrityError) as e: h.send_json(400,{'error':str(e)})
    return True
