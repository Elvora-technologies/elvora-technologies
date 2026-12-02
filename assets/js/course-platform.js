let academyCatalog;
async function loadAcademyCatalog() {
  academyCatalog = await courseApi('/api/course/catalog');
  for (const key of Object.keys(challengeCodeCache)) delete challengeCodeCache[key];
  for (const key of Object.keys(quizDrafts)) delete quizDrafts[key];
  for (const key of Object.keys(ALL_COURSES)) delete ALL_COURSES[key];
  Object.assign(ALL_COURSES, academyCatalog.courses);
  const requested = new URLSearchParams(location.search).get('track');
  if (requested && ALL_COURSES[requested]) activeCourseId = requested;
  if (!ALL_COURSES[activeCourseId]) activeCourseId = Object.keys(ALL_COURSES)[0];
  if (!activeCourseId) throw Error('No published courses are assigned yet. Ask your mentor to add a learning plan.');
  const select = document.getElementById('course-track-select');
  select.replaceChildren(...Object.entries(ALL_COURSES).map(([id,c])=>new Option(c.shortTitle || c.title,id)));
}

const originalRenderModule = renderActiveModule;
renderActiveModule = function() {
  const progress = getActiveCourseProgress();
  const stored = progress.drafts?.[String(activeModuleId)] || {};
  let local = {};
  try { local = JSON.parse(localStorage.getItem(draftKey()) || '{}'); } catch (_) {}
  const draft = (local.savedAt || '') > (stored.savedAt || '') ? local : stored;
  Object.entries(draft.code || {}).forEach(([index,code])=>challengeCodeCache[`${activeCourseId}-${activeModuleId}-${index}`]=code);
  if (draft.answers) quizDrafts[`${activeCourseId}-${activeModuleId}`]=draft.answers;
  originalRenderModule();
  document.getElementById('btn-verify-challenge').querySelector('span')?.replaceChildren(document.createTextNode('Submit for review'));
  document.getElementById('btn-verify-challenge').title='Send this solution to your mentor';
  renderProject();
};
function draftKey() { return `elvora-draft-${currentIntern?.id}-${activeCourseId}-${activeModuleId}`; }
let draftTimer;
function saveAcademyDraft() {
  if (!currentIntern) return;
  saveCurrentChallengeCode();
  const cid=activeCourseId, mid=activeModuleId, code={};
  for (let i=0;i<10;i++) {
    const key=`${cid}-${mid}-${i}`;
    if (key in challengeCodeCache) code[i]=challengeCodeCache[key];
  }
  const value={code,answers:quizDrafts[`${cid}-${mid}`]||[],savedAt:new Date().toISOString()};
  try { localStorage.setItem(draftKey(),JSON.stringify(value)); } catch (_) {}
  getActiveCourseProgress().drafts ||= {};
  getActiveCourseProgress().drafts[String(mid)]=value;
  clearTimeout(draftTimer);
  draftTimer=setTimeout(async()=>{
    const status=document.getElementById('draft-save-status');
    try { await courseApi('/api/course/draft',{method:'POST',body:JSON.stringify({courseId:cid,moduleId:mid,value})}); if(status)status.textContent='Draft saved to your account'; }
    catch (_) { if(status)status.textContent='Saved on this browser. Reconnect to sync.'; }
  },500);
}

renderQuiz = function(mod) {
  const container=document.getElementById('lesson-quiz-container'), badge=document.getElementById('quiz-score-badge');
  const status=document.getElementById('quiz-attempt-status'), submit=document.getElementById('btn-submit-quiz');
  const pr=getActiveCourseProgress(), result=pr.quizAttempts?.[String(mod.id)]||{attempts:0,score:0};
  const limit=3+(result.extraAttempts||0), finished=result.passed || result.attempts>=limit;
  const key=`${activeCourseId}-${mod.id}`;
  const draft=quizDrafts[key]?.length===mod.quizzes.length ? quizDrafts[key] : Array(mod.quizzes.length).fill(null);
  quizDrafts[key]=draft;
  badge.textContent=result.attempts?`Latest score: ${result.score}%`:'Pass mark: 60%';
  status.textContent=result.passed?`Passed · ${result.score}% · ${result.attempts} attempts used`:
    finished?'Attempts used. Request a retake in your workspace.':`${limit-result.attempts} attempts left. Answer all ${mod.quizzes.length} questions, then submit.`;
  container.replaceChildren();
  (finished && result.questions || mod.quizzes).forEach((q,index)=>{
    const field=document.createElement('fieldset');field.className='quiz-item-card';
    const legend=document.createElement('legend');legend.className='quiz-question-text';legend.textContent=`${index+1}. ${q.question}`;field.append(legend);
    const options=document.createElement('div');options.className='quiz-options-list';
    q.options.forEach((text,option)=>{
      const label=document.createElement('label');label.className='quiz-option-btn';
      const input=document.createElement('input'); input.type='radio';input.name=`quiz-${mod.id}-${index}`;input.value=option;input.disabled=Boolean(finished);
      input.checked=(finished?result.answers?.[index]:draft[index])===option;
      label.classList.toggle('selected',input.checked);
      input.addEventListener('change',()=>{draft[index]=option;options.querySelectorAll('label').forEach(l=>l.classList.toggle('selected',l.querySelector('input').checked));saveAcademyDraft();});
      const span=document.createElement('span');span.textContent=text;label.append(input,span);options.append(label);
    });
    field.append(options);
    if(finished && result.review?.[index]) {
      const feedback=document.createElement('p');feedback.className='quiz-feedback-box correct';
      const review=result.review[index];feedback.textContent=`Answer: ${q.options[review.correct]}. ${review.explanation}`;field.append(feedback);
    }
    container.append(field);
  });
  submit.hidden=Boolean(finished);submit.disabled=false;submit.textContent='Submit assessment';
  const submissionId=crypto.randomUUID(), quizCourse=activeCourseId;
  submit.onclick=async()=>{
    const missing=draft.findIndex(x=>x===null);
    if(missing!==-1){status.textContent=`Answer question ${missing+1} first.`;container.querySelectorAll('fieldset')[missing].querySelector('input').focus();return;}
    submit.disabled=true;status.textContent='Submitting your answers…';
    try {
      const cid=quizCourse;
      const graded=await courseApi('/api/course/quiz',{method:'POST',body:JSON.stringify({courseId:cid,moduleId:mod.id,answers:draft,requestId:submissionId})});
      const saved=currentIntern.academyCourses[cid];saved.quizAttempts ||= {};saved.quizAttempts[String(mod.id)]=graded;
      delete quizDrafts[key];if(activeCourseId===cid && activeModuleId===mod.id){renderQuiz(mod);updateLessonMilestones(mod);}
    } catch(e) {status.textContent=e.message;submit.disabled=false;}
  };
};

verifyCurrentChallenge=async function() {
  const mod=ALL_COURSES[activeCourseId].modules.find(m=>m.id===activeModuleId), ch=mod.challenges[activeChallengeIndex];
  const source=document.getElementById('interactive-code-input').value;
  const out=document.getElementById('code-output-stdout');
  if(!source.trim()){out.textContent='Write a solution before submitting.';return;}
  try {
    await courseApi('/api/platform/action',{method:'POST',body:JSON.stringify({action:'create',kind:'submission',title:ch.title,detail:source,courseId:activeCourseId,moduleId:String(mod.id),challengeKey:`${mod.id}-${activeChallengeIndex}`})});
    saveAcademyDraft();out.textContent='Submitted for mentor review. Follow feedback in Workspace → Submissions. Approval will complete this practice activity.';
  }catch(e){out.textContent=e.message;}
};
markModuleCompleted=async function(mid){
  if(!await saveCurrentReflection())return;
  try {
    const result=await courseApi('/api/course/complete',{method:'POST',body:JSON.stringify({courseId:activeCourseId,moduleId:mid})});
    currentIntern.academyCourses[activeCourseId]=result;renderSidebarList();updateProgressUI();renderActiveModule();
  }catch(e){alert(e.message);}
};

function renderProject() {
  let panel=document.getElementById('project-brief');
  if(!panel){panel=document.createElement('section');panel.id='project-brief';panel.className='lesson-guide';document.getElementById('practice-section').append(panel);}
  const mod=ALL_COURSES[activeCourseId].modules.find(m=>m.id===activeModuleId), project=mod.project;
  panel.replaceChildren(); if(!project)return;
  const h=document.createElement('h3');h.textContent=project.title;
  const text=document.createElement('p');text.textContent='Build these deliverables and submit your code or project link for mentor feedback. Submit each runnable exercise above for approval to complete the module practice. AI and cloud exercises are local simulations; deploy your full project in your own development environment.';
  const list=document.createElement('ul');project.deliverables.forEach(x=>{const li=document.createElement('li');li.textContent=x;list.append(li);});
  const rubric=document.createElement('p');rubric.textContent=project.rubric.map(r=>`${r.criterion}: ${r.weight}%`).join(' · ');
  const link=document.createElement('a');link.className='btn-code-verify';link.href=`workspace.html?view=submission&course=${activeCourseId}&module=${mod.id}`;link.textContent='Open project submissions';
  panel.append(h,text,list,rubric,link);
}

// The opaque iframe has no same-origin privilege. Its CSP allows runtime downloads
// only from jsDelivr; learner code cannot call authenticated application APIs.
executeSnippet=async function(code) {
  const frame=document.createElement('iframe');frame.hidden=true;frame.setAttribute('sandbox','allow-scripts');
  frame.src='assets/runner-frame.html';document.body.append(frame);
  return new Promise(resolve=>{
    const channel=new MessageChannel();let done=false;
    const finish=result=>{if(done)return;done=true;clearTimeout(timer);channel.port1.close();frame.remove();resolve(result);};
    const timer=setTimeout(()=>finish({ok:false,output:'Execution timed out. Check loops or runtime connectivity.'}),90000);
    channel.port1.onmessage=event=>finish(event.data);
    frame.onload=()=>frame.contentWindow.postMessage({code,language:activeCourseId==='fullstack-web'?'javascript':'python'},'*',[channel.port2]);
  });
};

document.addEventListener('DOMContentLoaded',()=>{
  const editor=document.getElementById('interactive-code-input');editor.addEventListener('input',saveAcademyDraft);
  const lines=document.createElement('div');lines.className='editor-line-numbers';lines.setAttribute('aria-hidden','true');editor.before(lines);
  const updateLines=()=>{lines.textContent=Array.from({length:editor.value.split('\n').length},(_,i)=>i+1).join('\n');lines.scrollTop=editor.scrollTop;};
  editor.addEventListener('input',updateLines);editor.addEventListener('scroll',()=>lines.scrollTop=editor.scrollTop);
  const oldHighlight=updateCodeHighlight;updateCodeHighlight=function(){oldHighlight();updateLines();};
  editor.addEventListener('keydown',event=>{
    if(!event.ctrlKey||event.code!=='Space')return;
    event.preventDefault();const pos=editor.selectionStart;const prefix=editor.value.slice(0,pos).match(/[A-Za-z_]+$/)?.[0]||'';
    const words=activeCourseId==='fullstack-web'?['console.log','function','return','const','async','await','Promise','JSON.stringify']:['print','return','range','enumerate','isinstance','NotImplementedError','import','lambda'];
    const match=words.find(word=>word.startsWith(prefix)&&word!==prefix);
    if(match){editor.setRangeText(match,pos-prefix.length,pos,'end');editor.dispatchEvent(new Event('input'));}
  });
  const status=document.createElement('p');status.id='draft-save-status';status.className='draft-save-status';status.setAttribute('role','status');editor.closest('.code-editor-surface').after(status);
  const tools=document.createElement('div');tools.className='academy-tools';
  const search=document.createElement('input');search.type='search';search.placeholder='Search lessons…';search.setAttribute('aria-label','Search lessons');
  const results=document.createElement('div');results.className='academy-search-results';
  search.oninput=()=>{results.replaceChildren();if(search.value.trim().length<2)return;for(const [cid,c]of Object.entries(ALL_COURSES)){for(const m of c.modules){if((m.title+' '+m.intro).toLowerCase().includes(search.value.toLowerCase())){const a=document.createElement('a');a.href=`intern-course.html?track=${cid}`;a.textContent=m.title;a.onclick=async e=>{e.preventDefault();activeCourseId=cid;document.getElementById('course-track-select').value=cid;await openModule(m.id);results.replaceChildren();};results.append(a);}}}};
  const bookmark=document.createElement('button');bookmark.className='btn-code-reset';bookmark.textContent='Bookmark lesson';bookmark.onclick=async()=>{try{await courseApi('/api/platform/action',{method:'POST',body:JSON.stringify({action:'create',kind:'bookmark',title:ALL_COURSES[activeCourseId].modules.find(m=>m.id===activeModuleId).title,courseId:activeCourseId,moduleId:String(activeModuleId)})});bookmark.textContent='Bookmarked';}catch(e){alert(e.message);}};
  const download=document.createElement('button');download.className='btn-code-reset';download.textContent='Download lesson';download.onclick=()=>{const m=ALL_COURSES[activeCourseId].modules.find(m=>m.id===activeModuleId);const text=[m.title,m.intro,document.getElementById('lesson-theory-body').innerText,JSON.stringify(m.project,null,2)].join('\n\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download=`${activeCourseId}-${m.id}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const speak=document.createElement('button');speak.className='btn-code-reset';speak.textContent='Read lesson aloud';speak.onclick=()=>{if(!('speechSynthesis'in window))return alert('Speech is unavailable in this browser.');if(speechSynthesis.speaking){speechSynthesis.cancel();speak.textContent='Read lesson aloud';return;}const speech=new SpeechSynthesisUtterance(document.getElementById('lesson-theory-body').innerText);speech.onend=()=>speak.textContent='Read lesson aloud';speechSynthesis.speak(speech);speak.textContent='Stop narration';};
  const offline=document.createElement('button');offline.className='btn-code-reset';offline.textContent='Save offline';offline.onclick=async()=>{try{const m=ALL_COURSES[activeCourseId].modules.find(m=>m.id===activeModuleId);const saved=JSON.parse(localStorage.getItem('elvora-offline-lessons')||'[]').filter(x=>x.key!==`${activeCourseId}-${m.id}`);saved.push({key:`${activeCourseId}-${m.id}`,title:m.title,text:m.title+'\n\n'+m.intro+'\n\n'+document.getElementById('lesson-theory-body').innerText,savedAt:new Date().toISOString()});localStorage.setItem('elvora-offline-lessons',JSON.stringify(saved));if('serviceWorker'in navigator){await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;}offline.textContent='Saved on this browser';}catch(e){alert('Could not save offline: '+e.message);}};
  const library=document.createElement('a');library.href='offline.html';library.textContent='Offline library';library.className='btn-code-reset';
  tools.append(search,bookmark,download,speak,offline,library,results);document.getElementById('lesson-main-title').before(tools);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveAcademyDraft();});
});
