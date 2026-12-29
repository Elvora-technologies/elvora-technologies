'use strict';
const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
  tasks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><polyline points="3 6 4 7 6 5"/><polyline points="3 12 4 13 6 11"/><polyline points="3 18 4 19 6 17"/></svg>',
  projects: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  tickets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>',
  attendance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="9 16 11 18 15 14"/></svg>',
  leave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  learning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  announcements: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
  profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  mentees: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  review: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><polyline points="9 12 11 14 15 10"/></svg>',
  sessions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  evaluations: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  checkCircle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  alertCircle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  clipboard: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>'
};
const W={request:0,session:null,data:null,view:new URLSearchParams(location.search).get('view')||'overview',page:0,search:'',sort:'name',selected:new Set()};
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const managers=()=>['admin','mentor','manager'].includes(W.session?.role);
const admin=()=>W.session?.role==='admin';
const kinds={ticket:'Support tickets',evaluation:'Evaluations',task:'Assignments',submission:'Submissions',discussion:'Discussions',announcement:'Announcements',goal:'Learning goals',bookmark:'Bookmarks',enrollment:'Learning plans',retake:'Retake requests',attendance:'Attendance',leave:'Leave requests',timesheet:'Timesheets',stipend:'Stipends',document:'Documents',appointment:'Office hours',certificate:'Certificates',notification:'Notifications',project:'Projects',recovery:'Account recovery','case-study':'Case studies'};
async function api(path,options={}){const response=await fetch(path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json','X-CSRF-Token':W.session?.csrf||'',...options.headers}});const value=await response.json();if(response.status===401 && W.session){clearWorkspace();}
 if(!response.ok)throw Error(value.error||'Request failed');return value;}
const act=data=>api('/api/platform/action',{method:'POST',body:JSON.stringify(data)});
function notice(text){$('workspace-notice').textContent=text;}
async function refresh(){
 const session=W.session;
 const request=++W.request;
 const data=await api('/api/platform/workspace');
 if(session!==W.session||request!==W.request)return;
 if(data.user.id!==session.id){location.reload();return;}
 W.data=data;
 render();
}
function clearWorkspace(){
 W.session=null;W.data=null;W.view='overview';W.selected.clear();W.search='';W.page=0;
 $('workspace-dialog').close();
 for(const id of ['workspace-content','workspace-nav','workspace-notice','workspace-identity','dialog-fields'])$(id).replaceChildren();
 $('workspace-app').hidden=true;$('workspace-login').hidden=false;
 $('workspace-login-form').reset();
}

function userName(id){return W.data.people.find(p=>p.id===id)?.name||W.data.accounts.find(p=>p.id===id)?.name||'Your account';}
function records(kind){return W.data.records.filter(r=>r.kind===kind&&!r.archived);}
function download(name,content,type='text/plain'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function csv(name,rows){const safe=v=>{const s=String(v??'');return '"'+(/^[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';};download(name,rows.map(row=>row.map(safe).join(',')).join('\r\n'),'text/csv');}
function buttons(){return [...document.querySelectorAll('[data-action]')];}
function choose(view){$('ws-sidebar').classList.remove('open');notice('');W.view=view;W.page=0;W.search='';history.replaceState(null,'',`workspace.html?view=${encodeURIComponent(view)}`);render();}
const field=(name,label,type='text',value='',options=[],required=false)=>({name,label,type,value,options,required});
function form(title,fields,save,button='Save'){
  $('dialog-title').textContent=title;$('dialog-error').textContent='';$('dialog-submit').textContent=button;$('dialog-submit').hidden=!save;
  $('dialog-fields').innerHTML=fields.map(f=>f.html||`<label>${esc(f.label)}${f.type==='textarea'?`<textarea name="${esc(f.name)}" ${f.required?'required':''}>${esc(f.value)}</textarea>`:f.type==='select'?`<select name="${esc(f.name)}">${f.options.map(o=>{const [value,label]=Array.isArray(o)?o:[o,o];return `<option value="${esc(value)}" ${String(value)===String(f.value)?'selected':''}>${esc(label)}</option>`;}).join('')}</select>`:`<input name="${esc(f.name)}" type="${esc(f.type)}" value="${f.type==='file'?'':esc(f.value)}" ${f.required?'required':''} ${f.type==='number'?'min="0" step="0.25"':''}>`}</label>`).join('');
  $('workspace-form').onsubmit=async e=>{e.preventDefault();$('dialog-submit').disabled=true;try{const data=Object.fromEntries(new FormData(e.target));await save(data,e.target);$('workspace-dialog').close();await refresh();}catch(error){$('dialog-error').textContent=error.message;}finally{$('dialog-submit').disabled=false;}};
  $('workspace-dialog').showModal();
}
const peopleOptions=()=>W.data.people.filter(p=>!p.archived).map(p=>[p.id,p.name]);
const courseOptions=()=>[['','No course'],...W.data.courses.map(c=>[c.id,c.title])];
function mentorField(current=''){
 const choices=W.data.accounts.filter(a=>a.role==='mentor'&&!a.disabled).map(a=>[a.id,a.name+' / '+a.login]);
 const options=[['','Unassigned'],...choices];
 if(current&&!choices.some(([id])=>id===current))options.unshift(['keep','Keep existing assignment']);
 return field('mentorId','Mentor account','select',current,options);
}
function chooseMentor(ids){
 if(!ids.length)return notice('Select people first.');
 const people=W.data.people.filter(p=>ids.includes(p.id));
 const current=people.length===1?people[0].mentorId:'';
 const mentor=mentorField(current);
 if(ids.length>1){mentor.options.unshift(['choose','Choose a mentor']);mentor.value='choose';}
 form('Assign mentor',[{html:`<p>${people.map(p=>esc(p.name)).join(', ')}</p><p>Choose Unassigned to remove the current mentor.</p>`},mentor],async d=>{
  if(d.mentorId==='choose')throw Error('Choose a mentor or Unassigned.');
  if(d.mentorId==='keep')return;
  const result=await act({action:'assign-mentor',ids,mentorId:d.mentorId});
  W.selected.clear();
  notice('Mentor assignment updated for '+result.count+' people.');
 },'Save mentor');
}
function personFields(p={}){return [field('name','Full name','text',p.name||'',[],true),field('email','Email','email',p.email||'',[],true),field('role','Role title','text',p.role||'Engineering Intern',[],true),field('type','Personnel type','select',p.type||'intern',['intern','employee']),field('discipline','Discipline','text',p.discipline||''),mentorField(p.mentorId),field('cohort','Cohort','text',p.cohort||''),field('startDate','Start date','date',p.startDate||new Date().toISOString().slice(0,10),[],true),field('endDate','Internship end date','date',p.endDate||'')];}
function renderNav(){
 const team=managers(),role=W.session.role;
 const groups=[
  ['Workspace', [['overview','Dashboard','dashboard'],['task',team?'Task management':'My tasks','tasks'],['project','Projects','projects'],['ticket',team?'Blockers & tickets':'Support tickets','tickets'],['submission','Submissions','clipboard']]],
  ['Organization', [['attendance','Attendance'],['leave','Leave requests'],['appointment','1:1 sessions','sessions'],['timesheet','Timesheets','clock'],['announcement','Announcements','announcements'],['discussion','Discussions'],['notification','Notifications'],['document','Documents']]],
  ['Development', [['evaluation','Evaluations','evaluations'],['goal','Goals'],['bookmark','Bookmarks'],['certificate','Certificates']]]
 ];
 if(team)groups.splice(1,0,['Team', [['teams','Teams','mentees'],['people',role==='mentor'?'My mentees':'People','mentees'],['queue','Review queue','review'],['reports','Reports'],['enrollment','Learning plans','learning'],['retake','Retakes'],['stipend','Stipends']]]);
 else {
  groups[0][1].splice(1,0,['my-teams','My teams','mentees']);
  groups.push(['Account',[['profile','My profile','profile']]]);
 }
 if(!team)groups[2][1].unshift(['learning','My learning'],['retake','Retakes']);
 if(admin()||role==='manager')groups[0][1].push(['enquiries','Enquiries']);
 if(admin())groups.push(['Administration',[['recovery','Recovery'],['accounts','Access & roles'],['courses','Course editor'],['site','Website content'],['case-study','Case studies'],['backups','Backup & restore'],['audit','Audit log']]]);
 const list=groups.flatMap(g=>g[1]);
 if(!list.some(x=>x[0]===W.view))W.view='overview';
 $('workspace-nav').innerHTML=groups.map(([label,items])=>`<section class="ws-nav-group"><h2 class="ws-nav-group-label">${label}</h2>${items.map(([id,title,icon])=>`<button class="ws-nav-item ${W.view===id?'active':''}" data-nav="${id}"><span class="ws-nav-item-left">${ICONS[icon||id]||ICONS.clipboard}${title}</span></button>`).join('')}</section>`).join('');
 $('workspace-nav').querySelectorAll('button').forEach(b=>b.onclick=()=>choose(b.dataset.nav));
 $('workspace-role').textContent=role+' / PEOPLE & PROJECTS';
 $('workspace-heading').textContent=list.find(x=>x[0]===W.view)[1];
 $('workspace-identity').textContent=W.session.name;
 $('academy-link').hidden=!admin()&&team;
 $('academy-link').href=admin()?'portal.html':'intern-course.html';
 $('academy-link').textContent=admin()?'Workforce portal':'Open academy';
}
function render(){renderNav();const body=$('workspace-content');
 if(W.view==='overview')overview(body);
 else if(W.view==='profile'){
   const p=W.data.people[0];
   body.innerHTML=`<section class="ws-card"><h2>${esc(p.name)}</h2><p>${esc(p.role)} · ${esc(p.discipline)}</p><p>${esc(p.email)} ${esc(p.internId)}</p><p>Joined ${esc(p.startDate)} · Mentor ${esc(p.mentorId?p.mentor:'Unassigned')}</p></section>`;
 }
 else if(W.view==='queue')renderRecords(body,'queue');
 else if(W.view==='my-teams')renderMyTeams(body);
 else if(W.view==='teams')renderTeams(body);
 else if(W.view==='people')people(body);
 else if(W.view==='learning')learning(body);
 else if(W.view==='reports')reports(body);
 else if(W.view==='enquiries')enquiries(body);
 else if(W.view==='accounts')accounts(body);
 else if(W.view==='courses')courses(body);
 else if(W.view==='site')site(body);
 else if(W.view==='backups')backups(body);
 else if(W.view==='audit')body.innerHTML=`<div class="table-wrap"><table><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead><tbody>${W.data.audit.map(r=>`<tr><td>${esc(r.at)}</td><td>${esc(userName(r.actor))}</td><td>${esc(r.action)}</td><td>${esc(r.target)}</td></tr>`).join('')}</tbody></table></div>`;
 else renderRecords(body,W.view);
}
function reviewQueue(){
 return W.data.records.filter(r=>!r.archived&&r.status==='submitted'&&['task','submission','leave','retake','appointment','document','timesheet'].includes(r.kind));
}
function overview(body){
 const team=managers(), tasks=records('task'), active=tasks.filter(r=>!['completed','approved'].includes(r.status));
 const tickets=records('ticket').filter(r=>r.status!=='completed');
 const metrics=[[team?'People':'Completed tasks',team?W.data.people.filter(p=>!p.archived).length:tasks.length-active.length,'mentees'],['Active tasks',active.length,'tasks'],['Awaiting review',reviewQueue().length,'review'],['Open tickets',tickets.length,'tickets']];
 const card=(title,items,view)=>`<section class="ws-card"><div class="ws-card-head"><h2 class="ws-card-title">${title}</h2><button data-go="${view}">View all</button></div>${items.slice(0,5).map(r=>`<button class="ws-task-row" data-open="${esc(r.id)}"><span class="ws-task-info"><strong>${esc(r.title)}</strong><small>${esc(team?userName(r.owner):r.kind)} ${esc(r.startDate||r.dueDate||'')}</small></span><span class="tag">${esc(r.status)}</span></button>`).join('')||'<p>No current items</p>'}</section>`;
 const sessions=records('appointment').filter(r=>!['completed','rejected'].includes(r.status)&&r.endDate&&new Date(r.endDate+'+05:30')>=new Date()).sort((a,b)=>a.startDate.localeCompare(b.startDate));
 body.innerHTML=`<div class="ws-page-head"><p>${new Date().toLocaleDateString('en-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'})}</p><button class="ws-btn ws-btn-primary" id="quick-create">${team?'Assign task':'Raise ticket'}</button></div>
 <div class="ws-kpi-grid">${metrics.map(([label,n,icon])=>`<div class="ws-kpi-card"><div class="ws-kpi-top">${label}<span class="ws-kpi-icon">${ICONS[icon]}</span></div><div class="ws-kpi-val">${n}</div></div>`).join('')}</div>
 <div class="ws-dash-grid"><div class="ws-col-stack">${card(team?'Review queue':'My tasks',team?reviewQueue():active,team?'queue':'task')}${card('Blockers',active.filter(t=>t.status==='blocked'),'task')}${card('Support tickets',tickets,'ticket')}</div><div class="ws-col-stack">${card('Upcoming sessions · IST',sessions,'appointment')}${card('Announcements',records('announcement'),'announcement')}${card('Notifications',records('notification').filter(n=>n.status==='unread'),'notification')}</div></div>`;
 $('quick-create').onclick=()=>newRecord(team?'task':'ticket');
 body.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>choose(b.dataset.go));
 body.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openRecord(W.data.records.find(r=>r.id===b.dataset.open)));
}
function learning(body){const p=W.data.people[0];body.innerHTML=`<div class="toolbar"><a href="intern-course.html" class="primary" style="padding:10px 16px;border-radius:8px">Open academy</a><button id="glossary-button">Glossary</button><button id="transcript-button">Download transcript</button></div><div class="card-grid">${W.data.courses.map(c=>{const pr=p?.academyCourses?.[c.id]||{};return `<article class="panel"><span class="eyebrow">LEARNING TRACK</span><h3>${esc(c.title)}</h3><p>${pr.progress||0}% complete · ${(pr.completedModules||[]).length} modules finished</p><div class="progress-track"><span style="width:${Number(pr.progress)||0}%"></span></div><a href="intern-course.html?track=${esc(c.id)}">Continue learning</a></article>`;}).join('')}</div><div class="panel"><h3>Build a portfolio</h3><p>Submit a capstone with your repository, demonstration and evaluation notes. A mentor can approve a certificate once your modules and capstone are complete.</p><button id="capstone-button">Submit capstone</button></div>`;
 $('glossary-button').onclick=async()=>{try{const c=await api('/api/course/catalog');form('Engineering glossary',[{html:c.glossary.map(x=>`<h3>${esc(x.term)}</h3><p>${esc(x.meaning)}</p>`).join('')}],null);}catch(e){notice(e.message);}};
 $('transcript-button').onclick=()=>csv('learning-transcript.csv',[['Course','Module','Score','Attempts','Passed'],...W.data.people.flatMap(p=>Object.entries(p.academyCourses||{}).flatMap(([cid,pr])=>Object.entries(pr.quizAttempts||{}).map(([mid,q])=>[cid,mid,q.score,q.attempts,q.passed]))) ]);
 $('capstone-button').onclick=()=>newRecord('submission','Capstone: project portfolio');
 assessmentHistory(body);
}
function assessmentHistory(body){
 const history=W.data.history||[];
 const host=document.createElement('section');host.className='panel';host.style.marginTop='24px';
 host.innerHTML=`<h3>Assessment history</h3><p>Every submitted attempt is preserved with its course version. Scores below 60% identify topics to revisit.</p>${history.length?`<div class="table-wrap"><table><thead><tr><th>Learner / date</th><th>Course / module</th><th>Attempt</th><th>Score</th><th>Review</th></tr></thead><tbody>${history.map((q,i)=>`<tr><td>${esc(userName(q.owner))}<small>${esc(q.submittedAt?.slice(0,16).replace('T',' '))} UTC</small></td><td>${esc(q.course)} / ${esc(q.module)}<small>Version ${esc(q.version)}</small></td><td>${q.attempts}</td><td><span class="tag">${q.score}% · ${q.passed?'Passed':'Revisit topic'}</span></td><td><button data-history="${i}">View submission</button></td></tr>`).join('')}</tbody></table></div>`:'<p>Your first submitted assessment will appear here.</p>'}`;
 body.append(host);host.querySelectorAll('[data-history]').forEach(button=>button.onclick=()=>{
  const q=history[Number(button.dataset.history)];
  const details=q.questions?.map((question,index)=>`<div class="panel"><h3>${index+1}. ${esc(question.question)}</h3><p>Your selection: ${esc(question.options[q.answers[index]])}</p>${q.review?`<p>Correct choice: ${esc(question.options[q.review[index].correct])}</p><p>${esc(q.review[index].explanation)}</p>`:'<p>Answer explanations unlock after passing or using all available attempts.</p>'}</div>`).join('')||'<p>Question snapshots are available for assessments submitted after this update.</p>';
  form(`Attempt ${q.attempts} · ${q.score}%`,[{html:details}],null);
 });
}
function renderMyTeams(body){
 const teams=W.data.myTeams||[];
 if(!teams.length){
  body.innerHTML='<section class="empty"><h2>No team assigned yet</h2><p>Your teammates will appear here when you join a team.</p></section>';
  return;
 }
 body.innerHTML=`<div class="card-grid">${teams.map(team=>`
  <article class="ws-card">
   <div class="ws-card-head"><h2 class="ws-card-title">${esc(team.title)}</h2>
   <span class="tag">${team.members.length} ${team.members.length===1?'member':'members'}</span></div>
   <ul class="team-roster">${team.members.map(p=>`
    <li><strong>${esc(p.name)}</strong>${p.isSelf?' <span class="tag">You</span>':''}
    <small>${esc(p.role)}</small></li>`).join('')}</ul>
  </article>`).join('')}</div>`;
}

function renderTeams(body){
 const teams=records('team');
 body.innerHTML=`<div class="toolbar"><button class="primary" id="create-team">Create team</button></div>
 <div class="card-grid">${teams.map(team=>{
  const tasks=records('task').filter(t=>t.teamId===team.id);
  const projects=new Set(records('project').filter(p=>p.teamId===team.id).map(p=>p.assignmentId));
  const done=tasks.filter(t=>['completed','approved'].includes(t.status)).length;
  return `<article class="ws-card" data-team="${esc(team.id)}">
   <h2 class="ws-card-title">${esc(team.title)}</h2>
   <p>${team.members.length} members &middot; ${projects.size} projects &middot; ${done} of ${tasks.length} individual tasks complete</p>
   <ul>${team.members.map(id=>`<li>${esc(userName(id))}</li>`).join('')}</ul>
   <div class="row-actions"><button class="primary" data-task>Assign task</button><button data-project>New project</button><button data-edit-team>Edit members</button></div>
  </article>`;
 }).join('')||'<p>Create a team to assign work to several people at once.</p>'}</div>`;
 $('create-team').onclick=()=>editTeam();
 body.querySelectorAll('[data-team]').forEach(card=>{
  const team=teams.find(t=>t.id===card.dataset.team);
  card.querySelector('[data-edit-team]').onclick=()=>editTeam(team);
  card.querySelector('[data-task]').onclick=()=>assignTeam(team,'task');
  card.querySelector('[data-project]').onclick=()=>assignTeam(team,'project');
 });
}

function editTeam(team){
 const today=new Date().toISOString().slice(0,10);
 const eligible=W.data.people.filter(p=>!p.archived&&!p.disabled&&(!p.endDate||p.endDate>=today));
 if(!eligible.length)return notice('No active people in your scope. Check People or ask an administrator to assign members.');
 const chosen=new Set(team?.members||[]);
 const picker=eligible.map(p=>`<label class="team-choice"><input type="checkbox" name="members" value="${esc(p.id)}" ${chosen.has(p.id)?'checked':''}><span>${esc(p.name)}<small>${esc(p.role)} / ${esc(p.email)}</small></span></label>`).join('');
 form(team?'Edit team':'Create team',[
  field('title','Team name','text',team?.title||'',[],true),
  {html:`<fieldset class="team-picker"><legend>Active people in your scope</legend>${picker}</fieldset>
  <p>Changes apply to future assignments. Existing work stays with the original recipients.</p>`}
 ],async(d,el)=>{
  const members=new FormData(el).getAll('members');
  if(!members.length)throw Error('Choose at least one person.');
  await act({action:'save-team',teamId:team?.id,version:team?.version,title:d.title,members});
  notice('Team saved.');
 },'Save team');
}

function assignTeam(team,kind){
 const projects=new Map(records('project').filter(p=>p.teamId===team.id).map(p=>[p.assignmentId,p.title]));
 const fields=[{html:`<p>Assign to ${team.members.map(id=>esc(userName(id))).join(', ')}. Each person receives a separate ${kind}.</p>`},
  field('title',kind==='task'?'Task title':'Project name','text','',[],true)];
 if(kind==='task')fields.push(field('projectId','Team project','select','',[['','No project'],...projects]),
  field('priority','Priority','select','normal',['normal','high','urgent']));
 fields.push(field('detail','Instructions','textarea'),field('dueDate','Due date','date'));
 form(team.title,fields,async d=>{
  const result=await act({...d,action:'assign-team',teamId:team.id,version:team.version,kind});
  notice('Assigned to '+result.count+' team members.');
 },kind==='task'?'Assign task':'Create project');
}

function people(body){let list=W.data.people.filter(p=>(p.name+' '+p.email+' '+(p.internId||p.id)+' '+p.cohort).toLowerCase().includes(W.search.toLowerCase()));list.sort((a,b)=>String(a[W.sort]||'').localeCompare(String(b[W.sort]||'')));const start=W.page*20;
 body.innerHTML=`<div class="toolbar"><input id="people-search" type="search" placeholder="Search name, email or cohort" value="${esc(W.search)}"><select id="people-sort"><option value="name">Sort by name</option><option value="cohort">Sort by cohort</option><option value="endDate">Sort by end date</option></select>${admin()?'<button id="person-create" class="primary">Add person</button><button id="people-import">Import CSV</button><button id="mentor-selected">Assign mentor to selected</button>':''}<button id="people-export">Export CSV</button><button id="bulk-task">Assign selected</button><button id="bulk-archive">Archive selected</button><button id="save-filter">Save filter</button><button id="load-filter">Load filter</button></div><div class="table-wrap"><table><thead><tr><th>Select</th><th>Person</th><th>Cohort / mentor</th><th>Access</th><th>Actions</th></tr></thead><tbody>${list.slice(start,start+20).map(p=>`<tr><td><input type="checkbox" aria-label="Select ${esc(p.name)}" data-select="${p.id}" ${W.selected.has(p.id)?'checked':''}></td><td>${esc(p.name)}<small>${esc(p.internId||p.id)}</small><small>Login: ${esc(p.email)}</small>${p.hasLogin?'':'<small>No account yet</small>'}</td><td>${esc(p.cohort||'Unassigned')}<small>${esc(p.mentorId?p.mentor:'Unassigned')}</small></td><td><span class="tag">${p.archived?'Archived':p.disabled?'Disabled':p.endDate&&p.endDate<new Date().toISOString().slice(0,10)?'Expired':'Active'}</span></td><td><div class="row-actions">${admin()&&!p.archived?`<button data-mentor="${p.id}">${p.mentorId?'Change mentor':'Assign mentor'}</button>`:''}<button data-edit="${p.id}">Edit</button><button data-access="${p.id}">${p.disabled?'Enable':'Disable'}</button><button data-archive="${p.id}">${p.archived?'Restore':'Archive'}</button>${admin()&&p.type==='employee'&&!p.hasLogin?`<button data-enable="${p.id}">Create login</button>`:''}${p.hasLogin?`<button data-reset="${p.id}">Password reset link</button>`:''}<button data-letter="${p.id}">Letter</button></div></td></tr>`).join('')}</tbody></table></div><div class="pagination"><button id="previous" ${W.page===0?'disabled':''}>Previous</button><span>${start+1}–${Math.min(start+20,list.length)} of ${list.length}</span><button id="next" ${start+20>=list.length?'disabled':''}>Next</button></div>`;
 if(W.session.role==='mentor'){
  for(const el of body.querySelectorAll('[data-access],[data-archive],[data-edit],[data-letter],#bulk-archive,#bulk-task,[data-select]'))el.hidden=true;
 }
 $('people-sort').value=W.sort;$('people-sort').onchange=e=>{W.sort=e.target.value;render();};$('people-search').oninput=e=>{W.search=e.target.value;W.page=0;const pos=e.target.selectionStart;people(body);$('people-search').focus();$('people-search').setSelectionRange(pos,pos);};
 $('previous').onclick=()=>{W.page--;render();};$('next').onclick=()=>{W.page++;render();};
 body.querySelectorAll('[data-select]').forEach(b=>b.onchange=()=>b.checked?W.selected.add(b.dataset.select):W.selected.delete(b.dataset.select));
 if(admin()){
  $('mentor-selected').onclick=()=>chooseMentor([...W.selected]);
  body.querySelectorAll('[data-mentor]').forEach(b=>b.onclick=()=>chooseMentor([b.dataset.mentor]));
 }
 body.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const p=W.data.people.find(x=>x.id===b.dataset.edit);form('Edit personnel',personFields(p).filter(f=>f.name!=='type'&&(admin()||!['mentorId','cohort'].includes(f.name))),d=>{if(d.mentorId==='keep')delete d.mentorId;return act({...d,action:'profile',personId:p.id});});});
 body.querySelectorAll('[data-access]').forEach(b=>b.onclick=async()=>{const p=W.data.people.find(x=>x.id===b.dataset.access);await guarded(()=>act({action:'profile',personId:p.id,disabled:!p.disabled}));});
 body.querySelectorAll('[data-archive]').forEach(b=>b.onclick=async()=>{const p=W.data.people.find(x=>x.id===b.dataset.archive);if(confirm(`${p.archived?'Restore':'Archive'} ${p.name}?`))await guarded(()=>act({action:'profile',personId:p.id,archived:!p.archived}));});
 body.querySelectorAll('[data-enable]').forEach(b=>b.onclick=()=>guarded(async()=>{
  const result=await act({action:'enable-employee',personId:b.dataset.enable});
  notice('Copy the initial password now: '+result.initialPassword);
 }));
 body.querySelectorAll('[data-reset]').forEach(b=>b.onclick=()=>resetLink(b.dataset.reset));
 body.querySelectorAll('[data-letter]').forEach(b=>b.onclick=()=>letter(W.data.people.find(x=>x.id===b.dataset.letter)));
 if(admin()){$('person-create').onclick=()=>form('Add personnel',personFields(),async d=>{const created=await api('/api/staff',{method:'POST',body:JSON.stringify({...d,task:{title:'Onboarding'}})});if(created.initialPassword)notice(`Created ${created.member.internId||created.member.email}. Initial password (copy now): ${created.initialPassword}`);});$('people-import').onclick=importPeople;}
 $('people-export').onclick=()=>csv('people.csv',[['Name','Email','Role','Cohort','End date','Archived'],...list.map(p=>[p.name,p.email,p.role,p.cohort,p.endDate,p.archived||false])]);
 $('bulk-task').onclick=()=>{if(!W.selected.size)return notice('Select people first.');form('Assign work to selected people',[field('title','Assignment title','text','',[],true),field('detail','Instructions','textarea'),field('dueDate','Due date','date')],d=>act({...d,action:'bulk',operation:'assign',ids:[...W.selected]}));};
 $('bulk-archive').onclick=async()=>{if(W.selected.size&&confirm(`Archive ${W.selected.size} selected accounts?`))await guarded(()=>act({action:'bulk',operation:'archive',ids:[...W.selected]}));};
 $('save-filter').onclick=()=>{localStorage.setItem('elvora-filter-'+W.session.id,JSON.stringify({search:W.search,sort:W.sort}));notice('Filter saved in this browser.');};$('load-filter').onclick=()=>{try{const saved=JSON.parse(localStorage.getItem('elvora-filter-'+W.session.id)||'{}');W.search=String(saved.search||'');W.sort=['cohort','endDate'].includes(saved.sort)?saved.sort:'name';W.page=0;render();}catch(e){notice(e.message);}};
}
async function guarded(fn){try{await fn();await refresh();}catch(e){notice(e.message);}}
async function resetLink(pid,userId=''){try{const r=await act({action:'reset-link',personId:pid,userId});form('One-time recovery link',[{html:`<p>Share this link directly with the account owner. It expires in 30 minutes and can be used once.</p><p class="detail">${esc(new URL(r.resetLink,location.href).href)}</p>`}],null);}catch(e){notice(e.message);}}
function importPeople(){form('Import people from CSV',[{html:'<p>Required columns: name,email,role,type,startDate,endDate. Preview validates duplicates and dates before creating accounts.</p>'},field('csv','CSV data','textarea','name,email,role,type,startDate,endDate\n',[],true)],async d=>{const result=await act({action:'import',csv:d.csv});if(!confirm(`Validated ${result.preview.length} records. Create these accounts now?`))throw Error('Import cancelled; no records created.');const created=await act({action:'import',csv:d.csv,commit:true});download('new-intern-credentials.txt',created.credentials.map(x=>`${x.email}\t${x.password}`).join('\n'));notice(`${created.created} people imported. Initial credentials downloaded.`);},'Preview and import');}
function letter(p){form('Generate letter',[field('type','Letter type','select','Offer',['Offer','Completion']),field('detail','Additional terms or confirmation','textarea','')],async d=>{if(d.type==='Completion'&&!Object.values(p.academyCourses||{}).some(c=>c.progress===100))throw Error('At least one course must be completed before a completion letter.');const win=window.open('','_blank');if(!win)throw Error('Allow the print window in your browser.');win.document.write(`<html><title>${esc(d.type)} letter</title><body style="font:18px/1.8 Georgia;padding:60px"><h1>ELVORA TECHNOLOGIES</h1><h2>${esc(d.type)} letter</h2><p>To ${esc(p.name)},</p><p>${d.type==='Offer'?'We are pleased to offer you the role of':'This confirms your completion of the learning requirements for'} ${esc(p.role)}.</p><p>Period: ${esc(p.startDate)} to ${esc(p.endDate||'ongoing')}.</p><p>${esc(d.detail)}</p><p>Issued by ${esc(W.session.name)} on ${new Date().toLocaleDateString()}.</p></body></html>`);win.document.close();win.print();},'Generate printable letter');}
function newRecord(kind,title=''){
 const query=new URLSearchParams(location.search);const fs=[field('title','Title','text',title,[],true)];
 if(managers()&&!['announcement','case-study'].includes(kind)){
  if(!peopleOptions().length)return notice('Assign an active person to this team first.');
  fs.push(field('personId','Person','select','',peopleOptions(),true));
 }
 if(kind==='task')fs.push(field('priority','Priority','select','normal',['normal','high','urgent']),field('project','Project','select'));
 if(kind==='ticket')fs.push(field('category','Category','select','Technical',['Technical','Access','Learning','Other']));
 if(kind==='evaluation')fs.push(field('category','Assessment','select','On track',['On track','Exceeds expectations','Needs support']));
 if(kind==='leave')fs.push(field('category','Leave type','select','Casual',['Casual','Sick','Academic','Other']));
 fs.push(field('detail',kind==='submission'?'Code, evidence and design notes':'Details','textarea','',[],['discussion','submission','ticket','evaluation'].includes(kind)));
 if(['task','goal','enrollment'].includes(kind))fs.push(field('dueDate','Due date','date'));
 if(['submission','retake','enrollment','bookmark'].includes(kind))fs.push(field('courseId','Course','select',query.get('course')||'',courseOptions()));
 if(['submission','retake','bookmark'].includes(kind))fs.push(field('moduleId','Module number','number',query.get('module')||1));
 if(kind==='submission'){
  fs.push(field('taskId','Assignment (optional)','select','',[['','Independent project'],...records('task').map(t=>[t.id,t.title])]),field('challengeKey','Exercise reference (optional; editor submissions fill this automatically)','text',''),field('url','Repository or demo URL','url'),field('attachment','Attach evidence (up to 2 MB)','file'));
 }
 if(['document','discussion'].includes(kind))fs.push(field('attachment','Attach a document (up to 2 MB)','file'));
 if(['leave','appointment'].includes(kind)){
  const type=kind==='leave'?'date':'datetime-local';
  fs.push(field('startDate','Start (IST)',type,'',[],true),field('endDate','End (IST)',type,'',[],true));
 }
 if(['attendance','timesheet','stipend'].includes(kind))fs.push(field('date','Date','date',new Date().toISOString().slice(0,10),[],true));
 if(kind==='timesheet')fs.push(field('hours','Hours worked','number',1,[],true));
 if(kind==='stipend')fs.push(field('amount','Amount in INR','number','',[],true));
 if(kind==='announcement')fs.push(field('cohort',admin()?'Cohort (blank for everyone)':'Assigned cohort','text','',[],!admin()));
 if(kind==='case-study')fs.push(field('url','Approved source / client website','url'),{html:'<p>Only publish client-approved material. New case studies start unpublished.</p>'});
 form('New '+(kinds[kind]||kind).toLowerCase(),fs,async(d,el)=>{
  if(d.startDate&&d.endDate&&(d.endDate<d.startDate||(kind==='appointment'&&d.startDate===d.endDate)))throw Error('Check the start and end dates.');
  const file=el.querySelector('input[type=file]')?.files[0];delete d.attachment;
  if(file){if(file.size>2*1024*1024)throw Error('Maximum attachment size is 2 MB.');const bytes=new Uint8Array(await file.arrayBuffer());let binary='';bytes.forEach(b=>binary+=String.fromCharCode(b));const upload=await api('/api/platform/upload',{method:'POST',body:JSON.stringify({name:file.name,personId:d.personId,content:btoa(binary)})});d.attachmentId=upload.id;}
  await act({...d,action:'create',kind});notice('Saved successfully.');
 },kind==='submission'?'Submit for review':'Create');
 if(kind==='task'){
  const person=$('dialog-fields').querySelector('[name=personId]'), project=$('dialog-fields').querySelector('[name=project]');
  person.onchange=()=>{
   project.innerHTML='<option value="">No project</option>'+records('project').filter(r=>r.owner===person.value).map(r=>`<option value="${esc(r.id)}">${esc(r.title)}</option>`).join('');
  };
  person.onchange();
 }
}
function recordSummary(r){
 return [r.teamName,recordDetails(r)].filter(Boolean).join(' / ');
}
function recordDetails(r){
 if(r.kind==='project'){
  const tasks=records('task').filter(t=>t.project===r.id);
  return tasks.filter(t=>['completed','approved'].includes(t.status)).length+' of '+tasks.length+' tasks completed';
 }
 if(r.kind==='attendance')return r.checkOut?(r.hours??'')+' hours':'Checked in';
 if(r.kind==='enrollment')return (W.data.people.find(p=>p.id===r.owner)?.academyCourses?.[r.courseId]?.progress||0)+'% complete';
 return [r.priority,r.category,r.startDate,r.endDate,(r.detail||'').slice(0,100)].filter(Boolean).join(' · ');
}
function renderRecords(body,kind){let list=(kind==='queue'?reviewQueue():records(kind)).filter(r=>(r.title+' '+r.detail+' '+userName(r.owner)).toLowerCase().includes(W.search.toLowerCase())).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 const mayCreate=!['queue','attendance','notification','certificate','recovery'].includes(kind)&&(managers()||!['task','evaluation','enrollment','stipend','announcement','project','case-study'].includes(kind));
 body.innerHTML=`<div class="toolbar"><input id="record-search" type="search" placeholder="Search ${esc(kinds[kind]||kind)}" value="${esc(W.search)}">${mayCreate?'<button class="primary" id="record-new">Create new</button>':''}<button id="record-export">Export CSV</button><button id="record-print">Print / save PDF</button>${kind==='certificate'&&managers()?'<button id="issue-certificate">Issue certificate</button>':''}</div>${list.length?`<div class="table-wrap"><table><thead><tr><th>Title</th><th>Person</th><th>Status</th><th>Updated / due</th><th>Actions</th></tr></thead><tbody>${list.slice(W.page*20,W.page*20+20).map(r=>`<tr><td>${esc(r.title)}<small>${esc(recordSummary(r))}</small></td><td>${esc(userName(r.owner))}</td><td><span class="tag ${['rejected','blocked'].includes(r.status)?'warn':''}">${esc(r.status||'issued')}</span></td><td>${esc((r.updatedAt||'').slice(0,10))}<small>${r.dueDate?'Due '+esc(r.dueDate):''}</small></td><td><button data-record="${r.id}">Open</button></td></tr>`).join('')}</tbody></table></div><div class="pagination"><button id="record-prev" ${W.page===0?'disabled':''}>Previous</button><span>Page ${W.page+1}</span><button id="record-next" ${(W.page+1)*20>=list.length?'disabled':''}>Next</button></div>`:'<div class="empty"><h3>No records yet</h3><p>New activity will appear here. Use Create new to get started where available.</p></div>'}`;
 $('record-search').oninput=e=>{W.search=e.target.value;W.page=0;const pos=e.target.selectionStart;renderRecords(body,kind);$('record-search').focus();$('record-search').setSelectionRange(pos,pos);};
 if(mayCreate)$('record-new').onclick=()=>newRecord(kind);
 if(kind==='ticket'&&managers()){
  const blocked=records('task').filter(t=>t.status==='blocked');
  const panel=document.createElement('section');panel.className='ws-card';
  panel.innerHTML='<h2 class="ws-card-title">Blocked tasks</h2>';
  for(const task of blocked){
   const btn=document.createElement('button');btn.textContent=userName(task.owner)+' · '+task.title;btn.onclick=()=>openRecord(task);panel.append(btn);
  }
  if(blocked.length)body.prepend(panel);
 }
 if(kind==='attendance'&&!managers()){
  const clock=document.createElement('button');
  const active=records(kind).some(r=>r.checkIn&&!r.checkOut);
  clock.className='primary';clock.textContent=active?'Check out':'Check in';
  clock.onclick=()=>{clock.disabled=true;guarded(()=>act({action:'clock',operation:active?'out':'in'})).finally(()=>clock.disabled=false);};
  body.querySelector('.toolbar').append(clock);
 }
 $('record-export').onclick=()=>csv(kind+'.csv',[['Title','Person','Status','Due date','Details'],...list.map(r=>[r.title,userName(r.owner),r.status,r.dueDate,r.detail])]);$('record-print').onclick=()=>print();
 body.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>openRecord(list.find(r=>r.id===b.dataset.record)));
 if($('record-prev')){$('record-prev').onclick=()=>{W.page--;render();};$('record-next').onclick=()=>{W.page++;render();};}
 if($('issue-certificate'))$('issue-certificate').onclick=()=>form('Issue verified certificate',[field('personId','Intern','select','',peopleOptions()),field('courseId','Course','select','',courseOptions().slice(1))],d=>act({...d,action:'certificate'}));
}
function openRecord(r){
 if(r.kind==='attendance'){
  const time=value=>value?new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'In progress';
  form(r.title,[{html:`<p>${esc(userName(r.owner))}</p><p>Check-in (IST) · ${esc(time(r.checkIn))}</p><p>Check-out (IST) · ${esc(time(r.checkOut))}</p><p>Hours worked · ${esc(r.hours??'Pending')}</p>`}],null);
  return;
 }
 if(r.kind==='certificate'){window.open('certificate.html?id='+r.verification,'_blank');return;}
 const review=managers()&&['ticket','submission','leave','retake','appointment','timesheet','document','stipend','case-study','task'].includes(r.kind);
 const statuses=r.kind==='ticket'?['open','completed']:r.kind==='task'?['open','in-progress','blocked','submitted','completed','rejected']:r.kind==='appointment'?['submitted','approved','rejected','completed']:r.kind==='stipend'?['open','paid']:r.kind==='case-study'?['draft','published']:['submitted','approved','rejected'];
 const fs=[{html:`<p class="muted">${esc(userName(r.owner))} · ${esc(r.createdAt)}</p><div class="detail">${esc(r.detail)}</div>${r.url?`<p><a href="${esc(r.url)}" target="_blank" rel="noopener">Open submitted link</a></p>`:''}${r.attachmentId?`<p><a href="/api/platform/download?id=${esc(r.attachmentId)}">Download attachment</a></p>`:''}<div>${(r.comments||[]).map(c=>`<div class="comment"><strong>${esc(c.by)} · ${esc(c.at)}</strong><p>${esc(c.text)}</p></div>`).join('')}</div>`}];
 if(r.project)fs.push({html:'<p>Project · '+esc(records('project').find(p=>p.id===r.project)?.title||'Unassigned')+'</p>'});
 if(r.kind==='submission')fs.push({html:'<div class="rubric">Review correctness, failure handling, tests/evidence and explanation before approval. Record concrete feedback below.</div>'});
 fs.unshift({html:`<p>${['teamName','category','priority','date','dueDate','startDate','endDate','checkIn','checkOut','hours','amount','courseId','moduleId'].filter(k=>r[k]).map(k=>`${esc(k)}: <strong>${esc(r[k])}</strong>`).join(' · ')}</p>`});
 if(r.kind==='bookmark')fs.push({html:`<p><a href="intern-course.html?track=${encodeURIComponent(r.courseId)}&module=${encodeURIComponent(r.moduleId)}">Open bookmarked lesson</a></p>`});
 if(managers()&&['task','goal','appointment'].includes(r.kind))fs.push(field('title','Title','text',r.title,[],true),field('dueDate','Due date','date',r.dueDate||''));
 if(review)fs.push(field('status','Review status','select',r.status,[...new Set([r.status,...statuses].filter(Boolean))]),field('feedback',r.kind==='ticket'?'Response':'Review feedback','textarea'));
 else if(r.kind==='notification')fs.push(field('status','Status','select','read',['read']));
 else if(r.kind==='task'&&!['completed','approved'].includes(r.status))fs.push(field('status','Status','select',r.status,['open','in-progress','blocked','submitted']),field('feedback','Work notes or pull request link','textarea'));
 else if(['goal','bookmark'].includes(r.kind))fs.push(field('status','Status','select',r.status,['open','completed']));
 else fs.push(field('text','Add a comment','textarea','',[],true));
 form(r.title,fs,async d=>{if(d.status)await act({...d,action:'update',id:r.id});else await act({action:'comment',id:r.id,text:d.text});});
 if(r.kind==='recovery'&&admin()){
  const button=document.createElement('button');button.type='button';button.textContent='Create recovery link';button.onclick=()=>{$('workspace-dialog').close();resetLink(r.owner,r.owner);};$('dialog-fields').append(button);
 }
}
function reports(body){const rows=W.data.people.flatMap(p=>Object.entries(p.academyCourses||{}).flatMap(([cid,pr])=>Object.entries(pr.quizAttempts||{}).map(([mid,q])=>({person:p.name,cohort:p.cohort||'Unassigned',course:cid,module:mid,score:q.score,attempts:q.attempts,remaining:3+(q.extraAttempts||0)-q.attempts,passed:q.passed,lastActive:pr.lastActive||''}))));
 const cohorts=[...new Set(W.data.people.map(p=>p.cohort||'Unassigned'))];body.innerHTML=`<div class="toolbar"><button id="report-csv">Download CSV</button><button id="report-print">Print / save PDF</button></div><div class="metrics">${cohorts.map(cohort=>{const list=rows.filter(r=>r.cohort===cohort);return `<div class="metric"><span>${esc(cohort)}</span><strong>${list.length?Math.round(list.reduce((s,r)=>s+r.score,0)/list.length):0}%</strong><span>Average submitted score · ${list.length} module results</span></div>`;}).join('')}</div><div class="table-wrap"><table><thead><tr><th>Intern</th><th>Course / module</th><th>Score</th><th>Attempts left</th><th>Outcome / activity</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.person)}<small>${esc(r.cohort)}</small></td><td>${esc(r.course)} / ${esc(r.module)}</td><td>${r.score}%</td><td>${r.remaining}</td><td>${r.passed?'Passed':r.remaining?'Needs practice':'Retake needed'}<small>${esc(r.lastActive.slice(0,10))}</small></td></tr>`).join('')}</tbody></table></div><div class="panel" style="margin-top:20px"><h3>Follow-up list</h3><p>${W.data.overdue} assignments or plans are overdue. Review interns with low scores or no recent activity, then use Announcements, Assignments or Office hours to arrange follow-up.</p></div>`;
 $('report-csv').onclick=()=>csv('academy-report.csv',[Object.keys(rows[0]||{person:'',course:'',score:''}),...rows.map(Object.values)]);$('report-print').onclick=()=>print();
 assessmentHistory(body);
}
function enquiries(body){const list=W.data.enquiries.filter(r=>(r.name+' '+r.company+' '+r.message).toLowerCase().includes(W.search.toLowerCase()));body.innerHTML=`<div class="toolbar"><input id="enquiry-search" type="search" placeholder="Search enquiries" value="${esc(W.search)}"></div><div class="card-grid">${list.map(r=>`<article class="panel"><span class="tag">${esc(r.status||'New')}</span><h3>${esc(r.company||r.name)}</h3>${r.inquiryType==='job'?`<p class="tag">Job inquiry</p><p>${esc(r.roleInterest)} / ${esc(r.experience)}</p>${/^https?:\/\//.test(r.portfolio||'')?`<p><a href="${esc(r.portfolio)}" target="_blank" rel="noopener noreferrer">View candidate portfolio</a></p>`:''}`:''}<p>${esc(r.message)}</p><p>${esc(r.email)} · Follow-up: ${esc(r.followUp||'Not scheduled')}</p><button data-lead="${r.id}">Manage enquiry</button></article>`).join('')}</div>`;
 if(!list.length)body.insertAdjacentHTML('beforeend','<div class="empty"><h3>No enquiries yet</h3><p>Requests from the public website will appear here for follow-up.</p></div>');
 $('enquiry-search').oninput=e=>{W.search=e.target.value;enquiries(body);$('enquiry-search').focus();};body.querySelectorAll('[data-lead]').forEach(b=>b.onclick=()=>{const r=list.find(x=>x.id===b.dataset.lead);form('Enquiry follow-up',[{html:r.attachmentId?`<p><a href="/api/platform/download?id=${esc(r.attachmentId)}">Download project brief</a></p>`:''},field('status','Stage','select',r.status||'new',['new','contacted','qualified','proposal','won','lost']),field('owner','Assigned owner','text',r.owner||''),field('followUp','Follow-up date','date',r.followUp||''),field('notes','Internal notes','textarea',r.notes||''),field('replyLog','Replies and contact history','textarea',r.replyLog||''),field('convert','Create a project','select','no',['no','yes'])],d=>act({...d,convert:d.convert==='yes',action:'enquiry',id:r.id}));});
}
function accounts(body){body.innerHTML=`<div class="toolbar"><button class="primary" id="account-new">Create manager / mentor</button></div><div class="table-wrap"><table><thead><tr><th>Name</th><th>Login</th><th>Role</th><th>Actions</th></tr></thead><tbody>${W.data.accounts.map(a=>`<tr><td>${esc(a.name)}</td><td>${esc(a.login)}</td><td>${esc(a.role)}</td><td><button data-account="${a.id}">Access settings</button><button data-account-reset="${a.id}">Reset password</button></td></tr>`).join('')}</tbody></table></div>`;
 $('account-new').onclick=()=>form('Create team account',[field('name','Name','text','',[],true),field('login','Work email','email','',[],true),field('role','Role','select','mentor',['mentor','manager','admin']),field('cohorts','Manager cohorts (comma separated)','text')],async d=>{const r=await act({...d,cohorts:d.cohorts.split(',').map(s=>s.trim()).filter(Boolean),action:'account'});notice(`Account ${r.login} created. Initial password (copy now): ${r.initialPassword}`);});
 body.querySelectorAll('[data-account]').forEach(b=>b.onclick=()=>form('Account access',[field('disabled','Access','select',String(W.data.accounts.find(a=>a.id===b.dataset.account).disabled),[['false','Enabled'],['true','Disabled']]),field('cohorts','Manager cohorts (comma separated)','text',W.data.accounts.find(a=>a.id===b.dataset.account).cohorts.join(', '))],d=>act({action:'account-policy',userId:b.dataset.account,disabled:d.disabled==='true',cohorts:d.cohorts.split(',').map(s=>s.trim()).filter(Boolean)})));
 body.querySelectorAll('[data-account-reset]').forEach(b=>b.onclick=()=>resetLink('',b.dataset.accountReset));
}
async function courses(body){body.innerHTML='<p>Loading course editor…</p>';try{const cat=await api('/api/platform/catalog');if(W.view!=='courses')return;body.innerHTML=`<div class="card-grid">${Object.values(cat.courses).map(c=>`<article class="panel"><span class="tag">Version ${c.version||1} · ${c.published===false?'Draft':'Published'}</span><h3>${esc(c.title)}</h3><p>${c.modules.length} modules. Edit lesson notes, projects and assessment questions.</p><button data-course="${c.id}">Edit course</button></article>`).join('')}</div>`;body.querySelectorAll('[data-course]').forEach(b=>b.onclick=()=>editCourse(cat.courses[b.dataset.course]));}catch(e){body.textContent=e.message;}}
function editCourse(course){form('Course publishing',[field('title','Course title','text',course.title,[],true),field('published','Visibility','select',String(course.published!==false),[['true','Published'],['false','Draft']]),field('prerequisite','Prerequisite course','select',course.prerequisite||'',[['','None'],...W.data.courses.filter(c=>c.id!==course.id).map(c=>[c.id,c.title])]),{html:'<h3>Lessons and assessments</h3>'+course.modules.map(m=>`<p><button type="button" data-module="${m.id}">${esc(m.title)}</button></p>`).join('')}],d=>act({action:'catalog-save',course:{...course,title:d.title,published:d.published==='true',prerequisite:d.prerequisite}}),'Publish settings');$('dialog-fields').querySelectorAll('[data-module]').forEach(b=>b.onclick=()=>{$('workspace-dialog').close();editModule(course,course.modules.find(m=>m.id===Number(b.dataset.module)));});}
function editModule(course,mod){const div=document.createElement('div');div.innerHTML=mod.theoryHtml;const original=div.innerText;const fs=[field('title','Module title','text',mod.title,[],true),field('intro','Introduction','textarea',mod.intro),field('lesson','Lesson text (editing replaces this lesson’s formatted body)','textarea',original),field('projectTitle','Project title','text',mod.project?.title||''),field('deliverables','Project deliverables (one per line)','textarea',(mod.project?.deliverables||[]).join('\n')),{html:'<h3>Question bank</h3>'+mod.quizzes.map((q,i)=>`<fieldset><legend>Question ${i+1}</legend><label>Question<input name="q-${i}" value="${esc(q.question)}" required></label><label>Options (one per line)<textarea name="o-${i}" required>${esc(q.options.join('\n'))}</textarea></label><label>Correct option number<input name="c-${i}" type="number" min="1" max="10" value="${q.correct+1}" required></label><label>Explanation<textarea name="e-${i}" required>${esc(q.explanation)}</textarea></label></fieldset>`).join('')}];
 form('Edit lesson and assessment',fs,async d=>{const next=structuredClone(course),m=next.modules.find(x=>x.id===mod.id);m.title=d.title;m.intro=d.intro;if(d.lesson!==original)m.theoryHtml=d.lesson.split(/\n\s*\n/).map(p=>`<p class="theory-p">${esc(p).replaceAll('\n','<br>')}</p>`).join('');m.project={...m.project,title:d.projectTitle,deliverables:d.deliverables.split('\n').filter(Boolean)};m.quizzes=m.quizzes.map((q,i)=>({question:d[`q-${i}`],options:d[`o-${i}`].split('\n').filter(Boolean),correct:Number(d[`c-${i}`])-1,explanation:d[`e-${i}`]}));await act({action:'catalog-save',course:next});notice('Course version saved. Existing attempt history is preserved.');},'Save new version');}
async function site(body){body.innerHTML='<p>Loading website settings…</p>';try{const v=await api('/api/platform/site-settings');const source=new DOMParser().parseFromString(await (await fetch('/index.html')).text(),'text/html');v.services ||= [...source.querySelectorAll('#services .bento-card')].map(c=>c.querySelector('.bento-title').textContent.trim()+' | '+c.querySelector('.bento-desc').textContent.trim().replace(/\s+/g,' ')).join('\n');v.faq ||= [...source.querySelectorAll('#faq .faq-item-linear')].map(c=>c.querySelector('.faq-question-linear span').textContent.trim()+' | '+c.querySelector('.faq-answer-linear p').textContent.trim().replace(/\s+/g,' ')).join('\n');if(W.view!=='site')return;body.innerHTML='<div class="panel"><span class="eyebrow">PUBLIC WEBSITE</span><h2>Keep your message current.</h2><p>Publish your approved headline, service copy, FAQ and booking link. Case studies are managed separately and remain drafts until approved.</p><button id="site-edit" class="primary">Edit website content</button></div>';$('site-edit').onclick=()=>form('Website content',[field('domain','Production domain (HTTPS origin)','url',v.domain||''),field('headline','Hero headline','text',v.headline||''),field('description','Hero description','textarea',v.description||''),field('clientCount','Clients served','number',v.clientCount||20),field('services','Service cards: one Title | Description per line (up to 6)','textarea',v.services||''),field('faq','FAQ: one Question | Answer per line (up to 6)','textarea',v.faq||''),field('bookingUrl','Appointment booking URL','url',v.bookingUrl||'')],d=>act({action:'site-settings',value:d}));}catch(e){body.textContent=e.message;}}
async function backups(body){body.innerHTML='<p>Loading snapshots…</p>';try{const list=await api('/api/platform/backup');if(W.view!=='backups')return;body.innerHTML=`<div class="panel"><h2>Database recovery</h2><p>Email delivery: ${W.data.operations.emailConfigured?'configured':'not configured'} · ${W.data.operations.emailPending} queued · ${W.data.operations.emailFailed} failed.</p><p>A complete local SQLite snapshot is created daily while the server runs. A safety snapshot is made before every restore. Restoring signs out all sessions.</p><button id="backup-now" class="primary">Create snapshot now</button></div><div class="table-wrap" style="margin-top:20px"><table><thead><tr><th>Snapshot</th><th>Action</th></tr></thead><tbody>${list.map(name=>`<tr><td>${esc(name)}</td><td><a href="/api/platform/backup-download?name=${encodeURIComponent(name)}">Download</a> <button data-restore="${esc(name)}">Restore</button></td></tr>`).join('')}</tbody></table></div>`;$('backup-now').onclick=()=>guarded(()=>api('/api/platform/backup',{method:'POST',body:'{}'}));body.querySelectorAll('[data-restore]').forEach(b=>b.onclick=async()=>{if(!confirm('Restore this snapshot? Changes made after it will be replaced. A safety backup will be created.'))return;try{await api('/api/platform/restore',{method:'POST',body:JSON.stringify({name:b.dataset.restore})});location.reload();}catch(e){notice(e.message);}});}catch(e){body.textContent=e.message;}}

$('workspace-password').onclick=()=>form('Change password',[field('currentPassword','Current password','password','',[],true),field('newPassword','New password (14 to 200 characters)','password','',[],true)],async d=>{
 await api('/api/auth/password',{method:'POST',body:JSON.stringify(d)});notice('Password updated.');
});
$('workspace-refresh').onclick=()=>guarded(async()=>{notice('');});
$('ws-mobile-menu-btn').onclick=()=>$('ws-sidebar').classList.toggle('open');
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&W.session){
 api('/api/session').then(user=>{
  if(user.id!==W.session?.id){location.reload();return;}
  if(!$('workspace-dialog').open)return refresh();
 }).catch(e=>notice(e.message));
}});
async function start(){try{W.session=await api('/api/session');$('workspace-login-form').reset();$('workspace-login').hidden=true;$('workspace-app').hidden=false;await refresh();}catch(e){clearWorkspace();$('login-error').textContent=e.message==='Sign in required'?'':e.message;}}
$('workspace-login-form').onsubmit=async e=>{e.preventDefault();try{const data=Object.fromEntries(new FormData(e.target));W.session=await api('/api/auth/login',{method:'POST',body:JSON.stringify(data)});await start();}catch(error){$('login-error').textContent=error.message;}};
$('workspace-logout').onclick=async()=>{try{await api('/api/auth/logout',{method:'POST',body:'{}'});clearWorkspace();location.reload();}catch(e){notice(e.message);}};
$('dialog-close').onclick=$('dialog-cancel').onclick=()=>$('workspace-dialog').close();
start();
