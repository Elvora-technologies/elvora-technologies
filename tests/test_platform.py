import base64, contextlib, io, json, os, tempfile, threading, unittest, uuid
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request,urlopen
import server

class PlatformTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();server.DATA_DIR=Path(self.temp.name);server.DB_PATH=server.DATA_DIR/'test.sqlite3';server.RATE.clear()
        os.environ['ELVORA_ADMIN_PASSWORD']='temporary-admin-password-123'
        with contextlib.redirect_stdout(io.StringIO()):server.init_db()
        self.http=ThreadingHTTPServer(('127.0.0.1',0),server.Handler);self.thread=threading.Thread(target=self.http.serve_forever,daemon=True);self.thread.start();self.base=f'http://127.0.0.1:{self.http.server_port}'
        _,self.admin,self.ac=self.req('/api/auth/login',{'login':'admin','password':'temporary-admin-password-123'})
        _,created,_=self.req('/api/staff',{'name':'Platform Intern','email':'platform@example.com','type':'intern','role':'Engineer','startDate':'2026-01-01','endDate':'2099-01-01'},self.ac,self.admin['csrf'])
        self.pid=created['member']['id'];self.password=created['initialPassword']
        _,self.intern,self.ic=self.req('/api/auth/login',{'login':'platform@example.com','password':self.password})
    def tearDown(self):
        self.http.shutdown();self.http.server_close();self.thread.join();self.temp.cleanup();os.environ.pop('ELVORA_ADMIN_PASSWORD',None)
    def req(self,path,body=None,cookie='',csrf='',method=None):
        request=Request(self.base+path,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json','Cookie':cookie,'X-CSRF-Token':csrf},method=method or ('POST' if body is not None else 'GET'))
        try:r=urlopen(request)
        except HTTPError as e:r=e
        with r:
            raw=r.read()
            try:value=json.loads(raw)
            except ValueError:value=raw
            return r.status,value,r.headers.get('Set-Cookie','').split(';')[0]
    def action(self,data,admin=False):return self.req('/api/platform/action',data,self.ac if admin else self.ic,self.admin['csrf'] if admin else self.intern['csrf'])
    def test_workspace_personnel_and_scoped_reviews(self):
        path='/api/platform/workspace'
        self.assertEqual(self.req(path)[0],401)
        def login(email,password):
            status,session,cookie=self.req('/api/auth/login',{'login':email,'password':password})
            self.assertEqual(status,200)
            return cookie,session['csrf']
        def team(role):
            email=role+'@example.org'
            _,created,_=self.action({'action':'account','role':role,'name':role,'login':email,'cohorts':['A']},True)
            return login(email,created['initialPassword'])
        mentor,mc=team('mentor')
        manager,_=team('manager')
        get=lambda cookie:self.req(path,cookie=cookie)[1]
        self.assertEqual(get(mentor)['people'],[])
        mid=get(mentor)['user']['id']
        self.assertEqual(self.action({'action':'profile','personId':self.pid,'mentorId':mid,'cohort':'A'},True)[0],200)
        _,employee,_=self.req('/api/staff',{'type':'employee','role':'Engineer','email':'staff@example.org','name':'Staff','startDate':'2025-01-01'},self.ac,self.admin['csrf'])
        ec,csrf=login('staff@example.org',employee['initialPassword'])
        self.assertEqual(get(ec)['user']['role'],'employee')
        self.assertEqual(self.req('/api/course/me',cookie=ec)[1]['id'],employee['member']['id'])
        self.assertEqual(self.req('/api/course/catalog',cookie=ec)[0],200)
        self.assertEqual(self.req('/api/course/me',cookie=mentor)[0],403)
        for cookie in (manager,mentor,self.ic):
            self.assertEqual([p['id'] for p in get(cookie)['people']],[self.pid])
        def review(data):return self.req('/api/platform/action',data,mentor,mc)
        ticket=self.action({'action':'create','kind':'ticket','title':'Missing access','detail':'Please review'})[1]
        self.assertIn(ticket['id'],[r['id'] for r in get(mentor)['records']])
        self.assertNotIn(ticket['id'],[r['id'] for r in get(ec)['records']])
        close={'action':'update','id':ticket['id'],'status':'completed','feedback':'Resolved'}
        self.assertEqual(self.action(close)[0],400)
        self.assertEqual(review(close)[0],200)
        evaluation={'action':'create','kind':'evaluation','personId':self.pid,'title':'Weekly review','detail':'Good progress'}
        self.assertEqual(self.action(evaluation)[0],400)
        self.assertEqual(review(dict(evaluation,personId=employee['member']['id']))[0],400)
        self.assertEqual(review(evaluation)[0],200)
        self.assertEqual(self.req('/api/platform/action',evaluation,ec,csrf)[0],400)
        task=review({'action':'create','kind':'task','title':'Demo','personId':self.pid})[1]
        update={'action':'update','id':task['id'],'status':'submitted'}
        self.assertEqual(self.action(update)[0],200)
        self.assertEqual(self.action(dict(update,status='completed'))[0],400)
        self.assertEqual(review(dict(update,status='completed'))[0],200)
        self.assertEqual(self.action(update)[0],400)
        self.req('/api/auth/logout',{},self.ic,self.intern['csrf'])
        self.assertEqual(self.req(path,cookie=self.ic)[0],401)
        cookie,_=login('platform@example.com',self.password)
        saved=next(r for r in get(cookie)['records'] if r['id']==ticket['id'])
        self.assertEqual(saved['comments'][0]['text'],'Resolved')

    def test_admin_assigns_and_replaces_mentors(self):
        path='/api/platform/mentors'
        self.assertEqual(self.req(path,cookie=self.ic)[0],400)
        mentors=[]
        for name in ('First','Second'):
            _,account,_=self.action({'action':'account','name':name,'role':'mentor','login':name.lower()+'@example.org'},True)
            _,session,cookie=self.req('/api/auth/login',{'login':account['login'],'password':account['initialPassword']})
            mentors.append((session,cookie))
        options=self.req(path,cookie=self.ac)[1]
        self.assertEqual([m['name'] for m in options],['First','Second'])
        first,second=[m['id'] for m in options]
        status,result,_=self.req('/api/staff',{'name':'Employee','email':'employee@example.org','type':'employee',
            'role':'Developer','startDate':'2025-01-01','mentorId':first},self.ac,self.admin['csrf'])
        self.assertEqual(status,201,result)
        employee=result['member']['id']
        def visible(i):
            return {p['id']:p['mentor'] for p in self.req('/api/platform/workspace',cookie=mentors[i][1])[1]['people']}
        self.assertEqual(visible(0),{employee:'First'})
        batch={'action':'assign-mentor','ids':[self.pid,employee],'mentorId':second}
        self.assertEqual(self.action(batch)[0],400)
        self.assertEqual(self.req('/api/platform/action',batch,mentors[0][1],mentors[0][0]['csrf'])[0],400)
        self.assertEqual(self.action(dict(batch,mentorId='missing'),True)[0],400)
        self.assertEqual(self.action(batch,True)[0],200)
        self.assertEqual(visible(0),{})
        self.assertEqual(visible(1),{employee:'Second',self.pid:'Second'})
        self.assertEqual(self.action(dict(batch,mentorId=''),True)[0],200)
        self.assertEqual(visible(1),{})
        self.action({'action':'account-policy','userId':first,'disabled':True},True)
        self.assertEqual(self.action(dict(batch,mentorId=first),True)[0],400)

    def test_team_assignments_and_membership_scope(self):
        _,created,_=self.req('/api/staff',{'type':'employee','role':'Developer','email':'team@example.org','name':'Second','startDate':'2025-01-01'},self.ac,self.admin['csrf'])
        second=created['member']['id']
        _,_,ec=self.req('/api/auth/login',{'login':'team@example.org','password':created['initialPassword']})
        _,account,_=self.action({'action':'account','name':'Lead','login':'lead@example.org','role':'mentor'},True)
        _,session,mc=self.req('/api/auth/login',{'login':'lead@example.org','password':account['initialPassword']})
        def work(cookie):return self.req('/api/platform/workspace',cookie=cookie)[1]
        def lead(data):return self.req('/api/platform/action',data,mc,session['csrf'])
        mid=work(mc)['user']['id']
        def assign(pid):self.assertEqual(self.action({'action':'profile','personId':pid,'mentorId':mid},True)[0],200)
        assign(self.pid)
        data={'action':'save-team','title':'Delivery','members':[self.pid,second]}
        self.assertEqual(lead(data)[0],400)
        self.assertEqual(self.action(data)[0],400)
        assign(second)
        status,team,_=lead(dict(data,members=[self.pid]))
        self.assertEqual(status,200,team)
        self.assertEqual(work(ec)['myTeams'],[])
        batch={'action':'assign-team','teamId':team['id'],'version':1,'title':'Website','kind':'project'}
        project=lead(batch)[1]['assignmentId']
        edit=dict(data,teamId=team['id'],version=1)
        self.assertEqual(lead(edit)[0],200)
        self.assertEqual(lead(batch)[0],400)
        task=dict(batch,version=2,kind='task',title='Design',projectId=project)
        self.assertEqual(self.action(task)[0],400)
        self.assertEqual(lead(task)[1]['count'],2)
        for cookie in (self.ic,ec):
            workspace=work(cookie)
            rows=workspace['records']
            self.assertEqual(len(workspace['people']),1)
            self.assertEqual(workspace['myTeams'],[{'title':'Delivery','members':[
                {'name':'Platform Intern','role':'Engineer','isSelf':cookie==self.ic},
                {'name':'Second','role':'Developer','isSelf':cookie==ec}]}])
            self.assertFalse(any(r['kind']=='team' for r in rows))
            assigned=[r for r in rows if r.get('teamId')==team['id']]
            self.assertEqual(len(assigned),2)
            self.assertEqual(next(r for r in assigned if r['kind']=='task')['project'],
                             next(r for r in assigned if r['kind']=='project')['id'])
        self.assertEqual(lead(dict(edit,version=2,members=[second]))[0],200)
        self.assertEqual(work(self.ic)['myTeams'],[])
        self.assertEqual(len(work(ec)['myTeams'][0]['members']),1)
        self.assertEqual(lead(dict(task,version=3,title='Revised'))[1]['count'],1)
        self.assertFalse(any(r['title']=='Revised' for r in work(self.ic)['records']))
        self.assertTrue(any(r['title']=='Design' for r in work(self.ic)['records']))
        self.assertEqual(self.action({'action':'profile','personId':second,'mentorId':''},True)[0],200)
        self.assertEqual(lead(dict(task,version=3))[0],400)
        self.assertFalse(any(r['kind']=='team' for r in work(mc)['records']))

    def test_portal_task_round_trip(self):
        task={'title':'Prepare release','priority':'high','status':'on-track','deadline':'2027-02-01','notes':'Test first'}
        def patch(action):
            status,member,_=self.req('/api/staff/'+self.pid,{'action':action,'task':task},self.ac,self.admin['csrf'],'PATCH')
            self.assertEqual(status,200,member)
            return member['task']['recordId']
        key=patch('assign')
        task['progress']=50
        self.assertEqual(patch('progress'),key)
        work=self.req('/api/platform/workspace',cookie=self.ic)[1]
        self.assertEqual([r['id'] for r in work['records'] if r['title']==task['title']],[key])
        self.assertEqual(self.action({'action':'update','id':key,'status':'submitted'})[0],200)
        self.assertEqual(self.req('/api/staff',cookie=self.ac)[1][0]['task']['status'],'in-review')
        self.assertEqual(self.action({'action':'update','id':key,'status':'completed'},True)[0],200)
        self.assertEqual(self.req('/api/staff',cookie=self.ac)[1][0]['task']['progress'],100)

    def test_workspace_time_integrity(self):
        from datetime import datetime,timedelta
        import platform_core
        for kind in ('leave','appointment'):
            data={'action':'create','kind':kind,'title':'Time','startDate':'2027-01-04','endDate':'2027-01-03'}
            self.assertEqual(self.action(data)[0],400)
            self.assertEqual(self.action(dict(data,endDate='invalid'))[0],400)
            self.assertEqual(self.action(dict(data,endDate='2027-01-05'))[0],200)
        self.assertEqual(self.action({'action':'create','kind':'attendance','title':'Fake'})[0],400)
        clock={'action':'clock','operation':'in'}
        item=self.action(clock)[1]
        self.assertEqual(self.action(clock)[0],400)
        with server.db() as c:
            item['checkIn']=(datetime.fromisoformat(item['checkIn'])-timedelta(minutes=90)).isoformat()
            platform_core.put(c,item)
        result=self.action(dict(clock,operation='out'))[1]
        self.assertAlmostEqual(result['hours'],1.5,places=1)
        self.assertEqual(self.action(clock)[0],400)

    def test_personnel_documents_privacy_and_completion(self):
        data={'action':'personnel-document','personId':self.pid,'documentType':'offer','role':'Engineer','startDate':'2026-01-01','endDate':'2026-02-01','compensation':'Private terms','includeStamp':True}
        self.assertEqual(self.action(data)[0],400)
        status,offer,_=self.action(data,True);self.assertEqual(status,200,offer)
        path='/api/platform/personnel-document?id='+offer['id']
        self.assertEqual(self.req(path)[0],401)
        self.assertEqual(self.req(path,cookie=self.ic)[0],400)
        saved=self.req(path,cookie=self.ac)[1]
        self.assertEqual(saved['compensation'],'Private terms')
        self.assertEqual(self.req('/api/verify-certificate?id='+saved['verification'])[0],400)
        self.assertEqual(self.action({'action':'update','id':offer['id'],'title':'Forged'},True)[0],400)
        self.assertFalse(any(r['id']==offer['id'] for r in self.req('/api/platform/workspace',cookie=self.ic)[1]['records']))
        cert={**data,'documentType':'internship'}
        self.assertEqual(self.action(cert,True)[0],400)
        self.assertEqual(self.action({**cert,'confirmCompletion':True,'endDate':'2099-01-01'},True)[0],400)
        status,issued,_=self.action({**cert,'confirmCompletion':True},True);self.assertEqual(status,200,issued)
        public=self.req('/api/verify-certificate?id='+issued['url'].split('id=')[1])[1]
        self.assertEqual(public['name'],'Platform Intern')
        self.assertNotIn('compensation',public);self.assertNotIn('owner',public)
        self.assertEqual(len(self.req('/api/platform/personnel-documents?personId='+self.pid,cookie=self.ac)[1]),2)
        self.action({'action':'profile','personId':self.pid,'name':'New name'},True)
        self.assertEqual(self.req(path,cookie=self.ac)[1]['name'],'Platform Intern')

    def test_job_inquiry_validation_and_admin_visibility(self):
        data={'name':'Candidate','email':'candidate@example.com','message':'My project uses Python.',
              'inquiryType':'job','roleInterest':'Software engineering','experience':'Early career',
              'portfolio':'https://github.com/example','consent':True}
        self.assertEqual(self.req('/api/enquiries',{**data,'consent':False})[0],400)
        self.assertEqual(self.req('/api/enquiries',{**data,'portfolio':'javascript:alert(1)'})[0],400)
        self.assertEqual(self.req('/api/enquiries',{**data,'experience':''})[0],400)
        self.assertEqual(self.req('/api/enquiries',data)[0],201)
        self.assertEqual(self.req('/api/enquiries')[0],401)
        work=self.req('/api/platform/workspace',cookie=self.ac)[1]
        inquiry=next(e for e in work['enquiries'] if e['email']=='candidate@example.com')
        self.assertEqual(inquiry['inquiryType'],'job')
        self.assertEqual(inquiry['roleInterest'],'Software engineering')
        self.assertEqual(inquiry['portfolio'],data['portfolio'])
        self.assertFalse(any(r['kind']=='appointment' for r in work['records']))
        with server.db() as c:
            mails=[json.loads(r[0]) for r in c.execute("SELECT payload FROM records WHERE kind='email-outbox'")]
        self.assertTrue(any(m['title']=='We received your job inquiry' for m in mails))

    def test_grading_retakes_completion_and_privacy(self):
        status,cat,_=self.req('/api/course/catalog',cookie=self.ic);self.assertEqual(status,200)
        self.assertNotIn('correct',cat['courses']['python-core']['modules'][0]['quizzes'][0]);self.assertNotIn('solution',cat['courses']['python-core']['modules'][0]['challenges'][0]);self.assertNotIn('checks',cat)
        self.assertEqual(self.req('/curriculum/catalog.json')[0],404)
        qs=json.loads((server.ROOT/'curriculum/catalog.json').read_text(encoding='utf-8'))['courses']['python-core']['modules'][0]['quizzes'];wrong=[(q['correct']+1)%len(q['options']) for q in qs]
        for n in range(1,4):
            d={'courseId':'python-core','moduleId':1,'answers':wrong,'requestId':str(uuid.uuid4()),'score':100}
            status,r,_=self.req('/api/course/quiz',d,self.ic,self.intern['csrf']);self.assertEqual(status,200);self.assertEqual(r['score'],0);self.assertEqual(r['attempts'],n);self.assertEqual('review' in r,n==3)
            self.assertEqual(self.req('/api/course/quiz',d,self.ic,self.intern['csrf'])[1]['attempts'],n)
        self.assertEqual(self.req('/api/course/quiz',{**d,'requestId':str(uuid.uuid4())},self.ic,self.intern['csrf'])[0],400)
        _,request,_=self.action({'action':'create','kind':'retake','title':'Please review','courseId':'python-core','moduleId':'1'})
        self.assertEqual(self.action({'action':'update','id':request['id'],'status':'approved'})[0],400)
        self.assertEqual(self.action({'action':'update','id':request['id'],'status':'approved'},True)[0],200)
        answers=[q['correct'] for q in qs];answers[-2:]=wrong[-2:]
        _,r,_=self.req('/api/course/quiz',{'courseId':'python-core','moduleId':1,'answers':answers,'requestId':str(uuid.uuid4())},self.ic,self.intern['csrf']);self.assertTrue(r['passed']);self.assertEqual(r['score'],71)
        _,pr,_=self.req('/api/course/progress',{'courseId':'python-core','progress':{'completedModules':[1],'passedChallenges':['1-0','1-1','1-2'],'notes':{'1':'Private reflection'},'lastModule':1}},self.ic,self.intern['csrf']);self.assertEqual(pr['completedModules'],[])
        self.assertEqual(self.req('/api/course/complete',{'courseId':'python-core','moduleId':1},self.ic,self.intern['csrf'])[0],400)
        for i in range(3):
            _,sub,_=self.action({'action':'create','kind':'submission','title':'Exercise','detail':'my code','courseId':'python-core','moduleId':'1','challengeKey':f'1-{i}'})
            self.assertEqual(self.action({'action':'update','id':sub['id'],'status':'approved'},True)[0],200)
        self.assertEqual(self.req('/api/course/complete',{'courseId':'python-core','moduleId':1},self.ic,self.intern['csrf'])[1]['completedModules'],[1])
        _,people,_=self.req('/api/staff',cookie=self.ac);self.assertNotIn('notes',people[0]['academyCourses']['python-core'])
    def test_recovery_archive_and_empty_draft(self):
        value={'code':{'0':''},'answers':[1,None]}
        self.assertEqual(self.req('/api/course/draft',{'courseId':'python-core','moduleId':1,'value':value},self.ic,self.intern['csrf'])[0],200)
        self.assertEqual(self.req('/api/course/me',cookie=self.ic)[1]['academyCourses']['python-core']['drafts']['1']['code']['0'],'')
        _,link,_=self.action({'action':'reset-link','personId':self.pid},True);token=link['resetLink'].split('#')[1]
        self.assertEqual(self.req('/api/auth/reset',{'token':token,'password':'new-platform-password-123'})[0],200)
        self.assertEqual(self.req('/api/course/me',cookie=self.ic)[0],401)
        self.assertEqual(self.req('/api/auth/reset',{'token':token,'password':'new-platform-password-456'})[0],400)
        self.action({'action':'profile','personId':self.pid,'archived':True},True)
        self.assertEqual(self.req('/api/auth/login',{'login':'platform@example.com','password':'new-platform-password-123'})[0],403)
        self.action({'action':'profile','personId':self.pid,'archived':False},True)
        self.assertEqual(self.req('/api/auth/login',{'login':'platform@example.com','password':'new-platform-password-123'})[0],200)
    def test_permissions_reviews_uploads_backup(self):
        _,task,_=self.action({'action':'create','kind':'task','personId':self.pid,'title':'Build a demo'},True)
        self.assertEqual(self.action({'action':'create','kind':'task','personId':self.pid,'title':'Forge'})[0],400)
        _,sub,_=self.action({'action':'create','kind':'submission','taskId':task['id'],'title':'Demo','detail':'Evidence'})
        self.action({'action':'comment','id':sub['id'],'text':'Add tests'},True)
        self.assertEqual(self.action({'action':'update','id':sub['id'],'status':'approved'},True)[0],200)
        _,work,_=self.req('/api/platform/workspace',cookie=self.ic);self.assertEqual(next(r for r in work['records'] if r['id']==task['id'])['status'],'completed')
        _,up,_=self.req('/api/platform/upload',{'name':'evidence.txt','content':base64.b64encode(b'evidence').decode()},self.ic,self.intern['csrf'])
        self.assertEqual(self.req('/api/platform/download?id='+up['id'],cookie=self.ic)[1],b'evidence');self.assertEqual(self.req('/api/platform/download?id='+up['id'])[0],401)
        self.assertEqual(self.req('/api/platform/backup',{},self.ic,self.intern['csrf'])[0],400)
        _,result,_=self.req('/api/platform/backup',{},self.ac,self.admin['csrf']);self.assertTrue((server.DATA_DIR/'backups'/result['name']).is_file())
        _,mentor,_=self.action({'action':'account','name':'Mentor','login':'mentor@example.com','role':'mentor'},True)
        _,ms,mc=self.req('/api/auth/login',{'login':'mentor@example.com','password':mentor['initialPassword']})
        self.assertEqual(self.req('/api/platform/workspace',cookie=mc)[1]['people'],[])
        self.assertEqual(self.req('/api/platform/action',{'action':'profile','personId':self.pid,'name':'Unauthorized'},mc,ms['csrf'])[0],400)
    def test_sixty_percent_course_certificate_and_history(self):
        cat=json.loads((server.ROOT/'curriculum/catalog.json').read_text(encoding='utf-8'))
        cid='fullstack-web'
        self.assertEqual(self.action({'action':'certificate','personId':self.pid,'courseId':cid},True)[0],400)
        for module in cat['courses'][cid]['modules']:
            mid=module['id'];qs=module['quizzes'];answers=[q['correct'] if i<3 else (q['correct']+1)%len(q['options']) for i,q in enumerate(qs)]
            status,result,_=self.req('/api/course/quiz',{'courseId':cid,'moduleId':mid,'answers':answers,'requestId':str(uuid.uuid4())},self.ic,self.intern['csrf'])
            self.assertEqual(status,200,result);self.assertEqual(result['score'],60);self.assertTrue(result['passed']);self.assertEqual(result['questions'][0]['question'],qs[0]['question'])
            _,sub,_=self.action({'action':'create','kind':'submission','title':'Exercise','detail':'Repository and evidence','courseId':cid,'moduleId':str(mid),'challengeKey':f'{mid}-0'})
            self.assertEqual(self.action({'action':'update','id':sub['id'],'status':'approved','feedback':'Meets rubric'},True)[0],200)
            self.req('/api/course/progress',{'courseId':cid,'progress':{'lastModule':mid,'notes':{str(mid):'My reflection'}}},self.ic,self.intern['csrf'])
            self.assertEqual(self.req('/api/course/complete',{'courseId':cid,'moduleId':mid},self.ic,self.intern['csrf'])[0],200)
        self.assertEqual(self.action({'action':'certificate','personId':self.pid,'courseId':cid},True)[0],400)
        _,capstone,_=self.action({'action':'create','kind':'submission','title':'Capstone: workspace','detail':'Demonstration and tests','courseId':cid})
        self.action({'action':'update','id':capstone['id'],'status':'approved'},True)
        status,certificate,_=self.action({'action':'certificate','personId':self.pid,'courseId':cid},True);self.assertEqual(status,200,certificate)
        verified=self.req('/api/verify-certificate?id='+certificate['verification']);self.assertEqual(verified[0],200);self.assertEqual(verified[1]['name'],'Platform Intern')
        work=self.req('/api/platform/workspace',cookie=self.ic)[1];self.assertEqual(len(work['history']),6)
    def test_scoped_mentor_expiry_and_recovery_target(self):
        _,account,_=self.action({'action':'account','name':'Assigned mentor','login':'assigned@example.com','role':'mentor'},True)
        _,ms,mc=self.req('/api/auth/login',{'login':'assigned@example.com','password':account['initialPassword']})
        mentor_session=self.req('/api/session',cookie=mc)[1];admin_session=self.req('/api/session',cookie=self.ac)[1]
        self.action({'action':'profile','personId':self.pid,'mentorId':mentor_session['id']},True)
        self.assertEqual(len(self.req('/api/platform/workspace',cookie=mc)[1]['people']),1)
        _,link,_=self.req('/api/platform/action',{'action':'reset-link','personId':self.pid,'userId':admin_session['id']},mc,ms['csrf'])
        token=link['resetLink'].split('#')[1]
        self.req('/api/auth/reset',{'token':token,'password':'mentor-reset-for-intern-123'})
        self.assertEqual(self.req('/api/auth/login',{'login':'admin','password':'temporary-admin-password-123'})[0],200)
        self.assertEqual(self.req('/api/auth/login',{'login':'platform@example.com','password':'mentor-reset-for-intern-123'})[0],200)
        self.action({'action':'profile','personId':self.pid,'endDate':'2026-01-02'},True)
        self.assertEqual(self.req('/api/auth/login',{'login':'platform@example.com','password':'mentor-reset-for-intern-123'})[0],403)
        self.action({'action':'profile','personId':self.pid,'endDate':'2099-01-01','disabled':True},True)
        self.assertEqual(self.req('/api/auth/login',{'login':'platform@example.com','password':'mentor-reset-for-intern-123'})[0],403)
    def test_hr_booking_cms_and_restore(self):
        first=self.action({'action':'clock'});self.assertEqual(first[0],200);self.assertIn('checkIn',first[1])
        self.assertIn('checkOut',self.action({'action':'clock'})[1]);self.assertEqual(self.action({'action':'clock'})[0],400)
        for kind,extra in [('leave',{'startDate':'2026-12-01T09:00','endDate':'2026-12-02T18:00'}),('timesheet',{'date':'2026-11-28','hours':'8'}),('document',{'detail':'Completed onboarding'})]:
            status,item,_=self.action({'action':'create','kind':kind,'title':'Test '+kind,**extra});self.assertEqual(status,200,item)
            self.assertEqual(self.action({'action':'update','id':item['id'],'status':'approved'},True)[0],200)
        self.assertEqual(self.action({'action':'create','kind':'timesheet','title':'Invalid','hours':'25'})[0],400)
        self.assertEqual(self.req('/api/booking',{'name':'Prospect','email':'prospect@example.com','startDate':'2026-12-01T10:00:00Z','consent':True})[0],200)
        work=self.req('/api/platform/workspace',cookie=self.ac)[1];booking=next(r for r in work['records'] if r['kind']=='appointment')
        self.assertEqual(self.action({'action':'update','id':booking['id'],'status':'approved','feedback':'Confirmed'},True)[0],200)
        with server.db() as c:
            mail=[json.loads(r[0]) for r in c.execute("SELECT payload FROM records WHERE kind='email-outbox'")]
            self.assertTrue(any(r['recipient']=='prospect@example.com' and r['title']=='Consultation request: approved' for r in mail))
        _,course,_=self.req('/api/platform/catalog',cookie=self.ac);course=course['courses']['fullstack-web'];course['prerequisite']='fullstack-web'
        self.assertEqual(self.action({'action':'catalog-save','course':course},True)[0],400)
        course['prerequisite']='';course['published']=False
        self.assertEqual(self.action({'action':'catalog-save','course':course},True)[0],200)
        self.assertNotIn('fullstack-web',self.req('/api/course/catalog',cookie=self.ic)[1]['courses'])
        _,snapshot,_=self.req('/api/platform/backup',{},self.ac,self.admin['csrf'])
        self.action({'action':'profile','personId':self.pid,'name':'Changed after backup'},True)
        self.assertEqual(self.req('/api/platform/restore',{'name':'../bad'},self.ac,self.admin['csrf'])[0],400)
        self.assertEqual(self.req('/api/platform/restore',snapshot,self.ac,self.admin['csrf'])[0],200)
        self.assertEqual(self.req('/api/session',cookie=self.ac)[0],401)
        _,newadmin,newcookie=self.req('/api/auth/login',{'login':'admin','password':'temporary-admin-password-123'})
        self.assertEqual(self.req('/api/platform/workspace',cookie=newcookie)[1]['people'][0]['name'],'Platform Intern')
    def test_import_enrollment_prerequisites_and_publication(self):
        settings={'domain':'https://example.com','clientCount':'20','services':'Engineering | Custom solutions','faq':'How do we start? | Send a project brief.'}
        self.assertEqual(self.action({'action':'site-settings','value':settings},True)[0],200)
        self.assertEqual(self.action({'action':'site-settings','value':{**settings,'clientCount':'-1'}},True)[0],400)
        self.assertIn(b'https://example.com/sitemap.xml',self.req('/robots.txt')[1])
        self.assertIn(b'<link rel="canonical" href="https://example.com/">',self.req('/')[1])
        data='name,email,role,type,startDate,endDate\nImported,imported@example.com,Engineer,intern,2026-01-01,2099-01-01'
        self.assertEqual(len(self.action({'action':'import','csv':data},True)[1]['preview']),1)
        self.assertEqual(len(self.req('/api/platform/workspace',cookie=self.ac)[1]['people']),1)
        imported=self.action({'action':'import','csv':data,'commit':True},True);self.assertEqual(imported[0],200);self.assertEqual(imported[1]['created'],1)
        self.assertEqual(self.action({'action':'import','csv':data,'commit':True},True)[0],400)
        self.assertEqual(self.action({'action':'bulk','operation':'assign','ids':[self.pid],'title':'Bulk assignment'},True)[0],200)
        _,enrollment,_=self.action({'action':'create','kind':'enrollment','personId':self.pid,'courseId':'fullstack-web','title':'Web plan'},True)
        self.assertEqual(list(self.req('/api/course/catalog',cookie=self.ic)[1]['courses']),['fullstack-web'])
        self.assertEqual(self.req('/api/course/draft',{'courseId':'python-core','moduleId':1,'value':{}},self.ic,self.intern['csrf'])[0],400)
        self.action({'action':'delete','id':enrollment['id']},True)
        self.assertEqual(len(self.req('/api/course/catalog',cookie=self.ic)[1]['courses']),4)
        _,cat,_=self.req('/api/platform/catalog',cookie=self.ac);web=cat['courses']['fullstack-web'];web['prerequisite']='python-core'
        self.assertEqual(self.action({'action':'catalog-save','course':web},True)[0],200)
        self.assertEqual(self.req('/api/course/draft',{'courseId':'fullstack-web','moduleId':1,'value':{}},self.ic,self.intern['csrf'])[0],400)
        self.assertEqual(self.action({'action':'create','kind':'case-study','title':'Unapproved'} )[0],400)
        _,story,_=self.action({'action':'create','kind':'case-study','title':'Client-approved demo','detail':'An example for isolated testing only'},True)
        self.assertEqual(self.req('/api/site')[1]['caseStudies'],[])
        self.action({'action':'update','id':story['id'],'status':'published'},True)
        self.assertEqual(self.req('/api/site')[1]['caseStudies'][0]['title'],'Client-approved demo')
        self.assertEqual(self.action({'action':'update','id':story['id'],'status':'published','url':'javascript:alert(1)'},True)[0],400)
