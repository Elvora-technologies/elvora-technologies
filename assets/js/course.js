/**
 * ELVORA TECHNOLOGIES — Internal Engineering Academy Controller
 * Full Professional Multi-Module Course Engine, Pre-Recorded Voice Narration via Sarvam AI,
 * Technical SVG Architecture Diagrams & Interactive Bytecode/Memory Sandboxes
 */

let courseCsrf = '';

async function courseApi(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin', ...options,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': courseCsrf, ...options.headers }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ============================================================================
// 1. Multi-Track Curriculum Catalog (Future-Proof Registry)
// ============================================================================
const ALL_COURSES = {};

const SUBMODULES_MAP = {
  1: [
    { id: "sub-1-1", title: "1.1 CPython Architecture & Pipeline" },
    { id: "sub-1-2", title: "1.2 The PyObject Memory Model" },
    { id: "sub-1-3", title: "1.3 Variables, Scopes & PEP 8" },
    { id: "sub-1-4", title: "1.4 Primitives & IEEE-754 Floats" },
    { id: "sub-1-5", title: "1.5 User Input & Type Casting" },
    { id: "sub-1-6", title: "1.6 Operators & Precedence" },
    { id: "sub-1-7", title: "1.7 String Mechanics & Slicing" },
    { id: "sub-1-8", title: "1.8 Interactive Bytecode Inspector" },
    { id: "sub-1-9", title: "1.9 Memory Pointer & Mutability Lab" },
    { id: "challenges-heading", title: "1.10 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "1.11 Technical Assessment (7 MCQs)" }
  ],
  2: [
    { id: "sub-2-1", title: "2.1 Branching Architecture (if/elif/else)" },
    { id: "sub-2-2", title: "2.2 Short-Circuit Evaluation & Truthiness" },
    { id: "sub-2-3", title: "2.3 for Loops & range() Internals" },
    { id: "sub-2-4", title: "2.4 while Loops & Sentinel Guards" },
    { id: "sub-2-5", title: "2.5 Flow Control (break, continue, else)" },
    { id: "challenges-heading", title: "2.6 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "2.7 Technical Assessment (7 MCQs)" }
  ],
  3: [
    { id: "sub-3-1", title: "3.1 Lists: Dynamic Arrays & Growth" },
    { id: "sub-3-2", title: "3.2 Tuples: Immutability & Memory" },
    { id: "sub-3-3", title: "3.3 Sets: Hash Tables & O(1) Math" },
    { id: "sub-3-4", title: "3.4 Dictionaries & Hash Collisions" },
    { id: "sub-3-5", title: "3.5 Iteration: enumerate & zip" },
    { id: "sub-3-6", title: "3.6 High-Performance Comprehensions" },
    { id: "challenges-heading", title: "3.7 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "3.8 Technical Assessment (7 MCQs)" }
  ],
  4: [
    { id: "sub-4-1", title: "4.1 Functions & Stack Frame Allocation" },
    { id: "sub-4-2", title: "4.2 Scope Resolution (LEGB Rule)" },
    { id: "sub-4-3", title: "4.3 Variadic Parameters (*args, **kwargs)" },
    { id: "sub-4-4", title: "4.4 Lambdas & Functional Tools" },
    { id: "sub-4-5", title: "4.5 Production Modules & __main__" },
    { id: "challenges-heading", title: "4.6 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "4.7 Technical Assessment (7 MCQs)" }
  ],
  5: [
    { id: "sub-5-1", title: "5.1 Classes, Objects & self Binding" },
    { id: "sub-5-2", title: "5.2 Instance vs @classmethod vs @staticmethod" },
    { id: "sub-5-3", title: "5.3 Encapsulation, Mangling & @property" },
    { id: "sub-5-4", title: "5.4 Inheritance & Method Resolution (MRO)" },
    { id: "sub-5-5", title: "5.5 Polymorphism & Dunder Protocols" },
    { id: "challenges-heading", title: "5.6 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "5.7 Technical Assessment (7 MCQs)" }
  ],
  6: [
    { id: "sub-6-1", title: "6.1 OS File Streams & Modes ('r','w','a')" },
    { id: "sub-6-2", title: "6.2 Context Managers & Deterministic Cleanup" },
    { id: "sub-6-3", title: "6.3 JSON & CSV Structured Parsing" },
    { id: "sub-6-4", title: "6.4 Exception Hierarchy (try/except/else/finally)" },
    { id: "sub-6-5", title: "6.5 Domain Custom Exceptions & raise" },
    { id: "challenges-heading", title: "6.6 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "6.7 Technical Assessment (7 MCQs)" }
  ],
  7: [
    { id: "sub-7-1", title: "7.1 Iterators & The Iterator Protocol" },
    { id: "sub-7-2", title: "7.2 Generators & yield (O(1) Streaming)" },
    { id: "sub-7-3", title: "7.3 Metaprogramming & Custom Decorators" },
    { id: "sub-7-4", title: "7.4 Custom Context Managers (__enter__/__exit__)" },
    { id: "sub-7-5", title: "7.5 Regular Expressions (re module)" },
    { id: "sub-7-6", title: "7.6 Type Hinting & Unit Testing (unittest)" },
    { id: "challenges-heading", title: "7.7 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "7.8 Technical Assessment (7 MCQs)" }
  ],
  8: [
    { id: "sub-8-1", title: "8.1 HTTP REST Protocols & Status Codes" },
    { id: "sub-8-2", "title": "8.2 Consuming REST APIs with requests" },
    { id: "sub-8-3", "title": "8.3 SQLite Relational Engine & Transactions" },
    { id: "sub-8-4", "title": "8.4 SQL Injection Defense & Parameterization" },
    { id: "sub-8-5", "title": "8.5 Environment Security & FastAPI Architecture" },
    { id: "sub-8-6", "title": "8.6 Enterprise CLI & Virtual Environments" },
    { id: "challenges-heading", title: "8.7 Practical Challenges (3)" },
    { id: "lesson-quiz-container", title: "8.8 Technical Assessment (7 MCQs)" }
  ]
};

let activeCourseId = 'python-core';
let activeModuleId = 1;
let activeChallengeIndex = 0;
let currentIntern = null;
let courseSaveQueue = Promise.resolve();

// User code cache per challenge
const challengeCodeCache = {};
const quizDrafts = {};

/* --------------------------------------------------------------------------
   Initialization
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initInternAuth();
  initTrackSwitcher();
  initCurriculum();
  initChallengeControls();
  const curriculumToggle = document.getElementById('toggle-curriculum');
  curriculumToggle?.addEventListener('click', () => {
    const sidebar = document.querySelector('.course-sidebar');
    const expanded = sidebar.classList.toggle('open');
    curriculumToggle.setAttribute('aria-expanded', String(expanded));
    curriculumToggle.textContent = expanded ? 'Hide modules ▴' : 'Show modules ▾';
  });
  document.getElementById('save-reflection')?.addEventListener('click', () => saveCurrentReflection());
  const passwordDialog = document.getElementById('intern-password-dialog');
  document.getElementById('btn-intern-change-password')?.addEventListener('click', () => passwordDialog.showModal());
  document.getElementById('intern-password-cancel')?.addEventListener('click', () => passwordDialog.close());
  document.getElementById('intern-password-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    try {
      await courseApi('/api/auth/password', { method: 'POST', body: JSON.stringify({
        currentPassword: document.getElementById('intern-current-password').value,
        newPassword: document.getElementById('intern-new-password').value
      }) });
      event.target.reset();
      passwordDialog.close();
      alert('Password changed.');
    } catch (error) { alert(`Could not change password: ${error.message}`); }
  });
});

/* --------------------------------------------------------------------------
   Intern Authentication Gate
   -------------------------------------------------------------------------- */
function initInternAuth() {
  const authGate = document.getElementById('intern-auth-gate');
  const courseApp = document.getElementById('intern-course-app');
  const authForm = document.getElementById('form-intern-login');
  const internIdInput = document.getElementById('intern-id-input');
  const errorMsg = document.getElementById('intern-auth-error');
  const logoutBtn = document.getElementById('btn-intern-logout');
  const passwordInput = document.getElementById('intern-password-input');
  courseApi('/api/session').then(async session => {
    if (!['intern','employee'].includes(session.role)) return showAuthGate();
    courseCsrf = session.csrf;
    currentIntern = await courseApi('/api/course/me');
    await loadAcademyCatalog();
    showCourseApp();
  }).catch(showAuthGate);

  function showAuthGate() {
    if (courseApp) courseApp.style.display = 'none';
    if (authGate) authGate.style.display = 'flex';
  }

  function showCourseApp() {
    if (!currentIntern || !currentIntern.id) return showAuthGate();
    if (!new URLSearchParams(window.location.search).has('track') && ALL_COURSES[currentIntern.lastCourse]) {
      activeCourseId = currentIntern.lastCourse;
    }
    if (authGate) authGate.style.display = 'none';
    if (courseApp) {
      courseApp.style.display = 'flex';
      courseApp.classList.add('active');
    }
    const selectBox = document.getElementById('course-track-select');
    if (selectBox) selectBox.value = activeCourseId;
    document.getElementById('intern-profile-name').textContent = currentIntern.name;
    document.getElementById('intern-profile-id').textContent = currentIntern.internId || currentIntern.role;
    const requestedModule = Number(new URLSearchParams(location.search).get('module'));
    activeModuleId = ALL_COURSES[activeCourseId].modules.some(m=>m.id===requestedModule) ? requestedModule : getActiveCourseProgress().lastModule || 1;
    renderSidebarList();
    renderActiveModule();
    updateProgressUI();
    syncProgressToDatabase();
  }

  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const session = await courseApi('/api/auth/login', { method: 'POST', body: JSON.stringify({
          login: internIdInput.value.trim().toLowerCase(), password: passwordInput.value
        }) });
        if (!['intern','employee'].includes(session.role)) throw new Error('Employee or intern account required');
        courseCsrf = session.csrf;
        currentIntern = await courseApi('/api/course/me');
    await loadAcademyCatalog();
        if (errorMsg) errorMsg.style.display = 'none';
        showCourseApp();
      } catch (error) {
        if (errorMsg) { errorMsg.textContent = error.message; errorMsg.style.display = 'block'; }
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (!await saveCurrentReflection()) return;
      try { await courseApi('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (error) { console.error(error); }
      courseCsrf = '';
      currentIntern = null;
      showAuthGate();
    });
  }
}

/* --------------------------------------------------------------------------
   Track Switcher in Navigation Bar
   -------------------------------------------------------------------------- */
function initTrackSwitcher() {
  const selectBox = document.getElementById('course-track-select');
  const urlParams = new URLSearchParams(window.location.search);
  const trackParam = urlParams.get('track');
  if (trackParam && ALL_COURSES[trackParam]) {
    activeCourseId = trackParam;
    if (selectBox) selectBox.value = trackParam;
  }

  if (!selectBox) return;

  selectBox.addEventListener('change', async (e) => {
    const previousCourse = activeCourseId;
    if (!await saveCurrentReflection()) { selectBox.value = previousCourse; return; }
    saveCurrentChallengeCode();
    activeCourseId = e.target.value;
    activeModuleId = getActiveCourseProgress().lastModule || 1;
    activeChallengeIndex = 0;
    renderSidebarList();
    renderActiveModule();
    updateProgressUI();
    syncProgressToDatabase();
    history.replaceState(null, '', `intern-course.html?track=${encodeURIComponent(activeCourseId)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* --------------------------------------------------------------------------
   Curriculum Navigation & Rendering
   -------------------------------------------------------------------------- */
function initCurriculum() {
  renderSidebarList();

  const prevBtn = document.getElementById('btn-prev-module');
  const nextBtn = document.getElementById('btn-next-module');
  const completeBtn = document.getElementById('btn-complete-module');

  if (prevBtn) {
    prevBtn.addEventListener('click', async () => {
      if (activeModuleId > 1) {
        await openModule(activeModuleId - 1);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', async () => {
      const course = ALL_COURSES[activeCourseId];
      if (activeModuleId < course.modules.length) {
        await openModule(activeModuleId + 1);
      }
    });
  }

  if (completeBtn) {
    completeBtn.addEventListener('click', () => {
      markModuleCompleted(activeModuleId);
    });
  }
}

function getActiveCourseProgress() {
  if (!currentIntern || !currentIntern.academyCourses) {
    return { enrolled: true, progress: 0, completedModules: [], passedChallenges: [], quizScores: {}, notes: {}, lastModule: 1 };
  }
  if (!currentIntern.academyCourses[activeCourseId]) {
    currentIntern.academyCourses[activeCourseId] = { enrolled: true, progress: 0, completedModules: [], passedChallenges: [], quizScores: {}, notes: {}, lastModule: 1 };
  }
  const progress = currentIntern.academyCourses[activeCourseId];
  if (!progress.notes) progress.notes = {};
  if (!progress.passedChallenges) progress.passedChallenges = [];
  if (!progress.quizScores) progress.quizScores = {};
  if (!progress.quizAttempts) progress.quizAttempts = {};
  return progress;
}

async function openModule(moduleId) {
  saveCurrentChallengeCode();
  if (!await saveCurrentReflection()) return;
  activeModuleId = moduleId;
  activeChallengeIndex = 0;
  getActiveCourseProgress().lastModule = moduleId;
  if (!await syncProgressToDatabase()) return;
  renderActiveModule();
  if (window.matchMedia('(max-width: 990px)').matches) {
    document.querySelector('.course-sidebar')?.classList.remove('open');
    const toggle = document.getElementById('toggle-curriculum');
    toggle?.setAttribute('aria-expanded', 'false');
    if (toggle) toggle.textContent = 'Show modules ▾';
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderSidebarList() {
  const container = document.getElementById('sidebar-modules-list');
  const course = ALL_COURSES[activeCourseId];
  if (!container || !course) return;

  const titleEl = document.getElementById('sidebar-curriculum-title');
  if (titleEl) {
    titleEl.textContent = `${course.shortTitle || course.title} Modules`;
  }

  const progressData = getActiveCourseProgress();
  const completedList = progressData.completedModules || [];

  container.innerHTML = course.modules.map(mod => {
    const isCompleted = completedList.includes(mod.id);
    const isActive = mod.id === activeModuleId;
    const submodules = activeCourseId === 'python-core' ? (SUBMODULES_MAP[mod.id] || []) : [];

    let submodulesHtml = '';
    if (isActive && submodules.length > 0) {
      submodulesHtml = `
        <div class="sidebar-submodules-list">
          ${submodules.map((sub, sIdx) => `
            <a href="#${sub.id}" class="sidebar-submodule-item ${sIdx === 0 ? 'active' : ''}">
              <span>&bull;</span>
              <span>${sub.title}</span>
            </a>
          `).join('')}
        </div>
      `;
    }

    return `
      <div class="sidebar-module-block">
        <button class="module-nav-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}" data-mod-id="${mod.id}">
          <div class="module-index-icon">
            ${isCompleted ? '&#10003;' : mod.id}
          </div>
          <div class="module-meta-text">
            <span class="module-item-title">${mod.title}</span>
            <span class="module-item-sub">
              <span>${mod.duration}</span>
              <span>${isCompleted ? 'Completed' : 'Pending'}</span>
            </span>
          </div>
        </button>
        ${submodulesHtml}
      </div>
    `;
  }).join('');

  container.querySelectorAll('.module-nav-item').forEach(btn => {
    btn.addEventListener('click', () => openModule(parseInt(btn.getAttribute('data-mod-id'), 10)));
  });
}

function renderActiveModule() {
  const course = ALL_COURSES[activeCourseId];
  if (!course) return;

  const mod = course.modules.find(m => m.id === activeModuleId) || course.modules[0];
  if (!mod) return;

  renderSidebarList();

  // Header Elements
  const tagEl = document.getElementById('lesson-tag');
  const durEl = document.getElementById('lesson-duration');
  const titleEl = document.getElementById('lesson-main-title');
  const leadEl = document.getElementById('lesson-intro-lead');
  if (tagEl) tagEl.textContent = mod.tag;
  if (durEl) durEl.textContent = mod.duration;
  if (titleEl) titleEl.textContent = mod.title;
  if (leadEl) leadEl.textContent = mod.intro;
  renderLessonGuide(mod);

  // Render Submodule Quick Nav Bar
  renderSubmoduleNavbar(mod);

  // Configure Pre-recorded Voice Audio Player
  initAudioPlayer(mod);

  // Dynamic Theory Body
  const theoryBody = document.getElementById('lesson-theory-body');
  if (theoryBody) {
    theoryBody.innerHTML = mod.theoryHtml;
    renderConceptWalkthrough(theoryBody, mod);
  }

  // Initialize Interactive Activities
  initBytecodeInspector();
  initMemoryPointerLab();

  // Render 3 Hands-On Challenges
  renderChallenges(mod);

  // Render 7 Multiple-Choice Quizzes
  renderQuiz(mod);
  renderReflection(mod);

  // Completion Status Button
  const progressData = getActiveCourseProgress();
  const isCompleted = (progressData.completedModules || []).includes(mod.id);
  const completeBtn = document.getElementById('btn-complete-module');
  if (completeBtn) {
    if (isCompleted) {
      completeBtn.innerHTML = `<span>&#10003; Module Completed</span>`;
      completeBtn.classList.add('already-completed');
    } else {
      completeBtn.innerHTML = `<span>Mark Module as Completed &rarr;</span>`;
      completeBtn.classList.remove('already-completed');
    }
  }
  updateLessonMilestones(mod);

  // Prev / Next button visibility
  const prevBtn = document.getElementById('btn-prev-module');
  const nextBtn = document.getElementById('btn-next-module');
  if (prevBtn) prevBtn.style.visibility = activeModuleId === 1 ? 'hidden' : 'visible';
  if (nextBtn) nextBtn.style.visibility = activeModuleId === course.modules.length ? 'hidden' : 'visible';
}

/* --------------------------------------------------------------------------
   Sub-Modules Navigation Bar (Quick Horizontal Stepper)
   -------------------------------------------------------------------------- */
function renderSubmoduleNavbar(mod) {
  const navBar = document.getElementById('submodule-nav-bar');
  if (!navBar) return;

  if (activeCourseId !== 'python-core') {
    navBar.style.display = 'none';
    return;
  }
  const submodules = SUBMODULES_MAP[mod.id] || [];
  if (submodules.length === 0) {
    navBar.style.display = 'none';
    return;
  }

  navBar.style.display = 'flex';
  navBar.innerHTML = submodules.map((sub, idx) => `
    <a href="#${sub.id}" class="submodule-pill ${idx === 0 ? 'active' : ''}">
      <span class="submodule-pill-index">${idx + 1}</span>
      <span>${sub.title}</span>
    </a>
  `).join('');

  navBar.querySelectorAll('.submodule-pill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      navBar.querySelectorAll('.submodule-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
    });
  });
}

function lessonGuide(mod) {
  return LESSON_GUIDES[activeCourseId]?.[mod.id - 1] || {
    goals: ['Understand the core idea.', 'Apply it to an engineering decision.'],
    application: mod.intro, pitfall: 'Check assumptions before applying this idea.',
    reflection: 'How would you use this idea in a real project?'
  };
}

function renderLessonGuide(mod) {
  const guide = lessonGuide(mod);
  const list = document.getElementById('lesson-goals-list');
  list.replaceChildren(...guide.goals.map(goal => {
    const item = document.createElement('li');
    item.textContent = goal;
    return item;
  }));
  document.getElementById('lesson-application').textContent = guide.application;
  document.getElementById('lesson-pitfall').textContent = guide.pitfall;
}

function renderConceptWalkthrough(container, mod) {
  const concepts = LESSON_CONCEPTS[activeCourseId]?.[mod.id - 1];
  if (!concepts?.length) return;
  const section = document.createElement('section');
  section.className = 'concept-walkthrough';
  const label = document.createElement('span');
  label.className = 'lesson-guide-eyebrow';
  label.textContent = 'ENGINEERING NOTES';
  const heading = document.createElement('h3');
  heading.textContent = 'The ideas behind the decision';
  const grid = document.createElement('div');
  grid.className = 'concept-grid';
  for (const entry of concepts) {
    const card = document.createElement('article');
    const title = document.createElement('h4');
    title.textContent = entry.title;
    const explanation = document.createElement('p');
    explanation.textContent = entry.explanation;
    const example = document.createElement('pre');
    example.textContent = entry.example;
    card.append(title, explanation, example);
    grid.append(card);
  }
  section.append(label, heading, grid);
  container.append(section);
}

function renderDecisionLab(mod) {
  const scenario = lessonGuide(mod).scenario;
  const options = document.getElementById('decision-lab-options');
  const feedback = document.getElementById('decision-lab-feedback');
  options.replaceChildren();
  if (!scenario) {
    document.getElementById('decision-lab-question').textContent = 'This exercise is being prepared.';
    feedback.textContent = '';
    return;
  }
  document.getElementById('decision-lab-question').textContent = scenario.question;
  const passed = getActiveCourseProgress().passedChallenges.includes(`lab-${mod.id}`);
  document.getElementById('challenge-status-pill').textContent = passed ? 'Decision complete ✓' : 'Choose an answer';
  feedback.textContent = passed ? scenario.explanation : 'Choose the most defensible engineering option.';
  scenario.options.forEach((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${String.fromCharCode(65 + index)}. ${label}`;
    if (passed && index === scenario.correct) button.classList.add('correct');
    button.addEventListener('click', async () => {
      options.querySelectorAll('button').forEach(other => other.classList.remove('correct', 'incorrect'));
      if (index !== scenario.correct) {
        button.classList.add('incorrect');
        feedback.textContent = `Try again. Hint: ${lessonGuide(mod).pitfall}`;
        return;
      }
      button.classList.add('correct');
      feedback.textContent = scenario.explanation;
      const progress = getActiveCourseProgress();
      const key = `lab-${mod.id}`;
      if (!progress.passedChallenges.includes(key)) {
        progress.passedChallenges.push(key);
        if (!await syncProgressToDatabase()) return;
      }
      document.getElementById('challenge-status-pill').textContent = 'Decision complete ✓';
      updateLessonMilestones(mod);
    });
    options.append(button);
  });
}

function renderReflection(mod) {
  const note = document.getElementById('reflection-note');
  const value = getActiveCourseProgress().notes?.[String(mod.id)] || '';
  document.getElementById('reflection-prompt').textContent = lessonGuide(mod).reflection;
  note.value = value;
  note.dataset.savedValue = value;
  note.dataset.moduleId = String(mod.id);
  note.oninput = () => { document.getElementById('reflection-status').textContent = 'Unsaved changes'; };
  document.getElementById('reflection-status').textContent = value ? 'Saved to your account' : 'Your note is private to your intern account.';
}

async function saveCurrentReflection() {
  const note = document.getElementById('reflection-note');
  if (!currentIntern || !note?.dataset.moduleId || note.value === note.dataset.savedValue) return true;
  let progress = getActiveCourseProgress();
  progress.notes[note.dataset.moduleId] = note.value.trim();
  const status = document.getElementById('reflection-status');
  status.textContent = 'Saving…';
  if (!await syncProgressToDatabase()) { status.textContent = 'Could not save. Try again.'; return false; }
  note.dataset.savedValue = note.value;
  status.textContent = note.value.trim() ? 'Saved to your account' : 'Note cleared. Add a takeaway to complete the module.';
  const mod = ALL_COURSES[activeCourseId].modules.find(item => item.id === activeModuleId);
  if (mod) updateLessonMilestones(mod);
  return true;
}

function updateLessonMilestones(mod) {
  const progress = getActiveCourseProgress();
  const coding = Boolean(mod.challenges?.length);
  const practiceDone = coding
    ? mod.challenges.every((_, index) => progress.passedChallenges.includes(`${mod.id}-${index}`))
    : progress.passedChallenges.includes(`lab-${mod.id}`);
  const checkDone = Boolean(progress.quizAttempts?.[String(mod.id)]?.passed);
  const reflectDone = Boolean(progress.notes?.[String(mod.id)]?.trim());
  const count = Number(practiceDone) + Number(checkDone) + Number(reflectDone);
  document.getElementById('lesson-guide-progress').textContent = `${count} of 3 activities done`;
  for (const [step, done] of [['practice', practiceDone], ['check', checkDone], ['reflect', reflectDone]]) {
    document.querySelector(`[data-lesson-step="${step}"]`)?.classList.toggle('done', done);
  }
  const complete = document.getElementById('btn-complete-module');
  if (complete) {
    const alreadyDone = progress.completedModules.includes(mod.id);
    complete.disabled = alreadyDone || !practiceDone || !checkDone || !reflectDone;
    if (!alreadyDone) complete.title = complete.disabled ? 'Finish practice, knowledge check, and takeaway first' : 'Complete this module';
  }
}

/* --------------------------------------------------------------------------
   Pre-Recorded Voice Narration Audio Player (Generated via Sarvam AI bulbul:v3)
   -------------------------------------------------------------------------- */
function initAudioPlayer(mod) {
  const audioEl = document.getElementById('mentor-audio-element');
  const playBtn = document.getElementById('btn-audio-play');
  const playIcon = document.getElementById('audio-play-icon');
  const scrubberFill = document.getElementById('audio-scrubber-fill');
  const scrubberTrack = document.getElementById('audio-scrubber-track');
  const currentTimeEl = document.getElementById('audio-current-time');
  const totalDurationEl = document.getElementById('audio-total-duration');
  const waveformBars = document.getElementById('audio-waveform-bars');
  const speedBtn = document.getElementById('btn-audio-speed');
  const transcriptToggle = document.getElementById('btn-transcript-toggle');
  const transcriptBox = document.getElementById('audio-transcript-box');
  const trackTitle = document.getElementById('audio-track-title');

  if (!audioEl) return;

  const audioCard = document.getElementById('mentor-audio-card');
  const hasRecording = activeCourseId === 'python-core';
  if (audioCard) audioCard.style.display = hasRecording ? '' : 'none';
  audioEl.pause();
  audioEl.removeAttribute('src');
  if (!hasRecording) return;
  audioEl.src = `assets/audio/mod${mod.id}_mentor_brief.wav`;
  if (trackTitle) {
    trackTitle.textContent = `${mod.title} // Lead Architect Voice Briefing`;
  }

  let isPlaying = false;
  let speeds = [1.0, 1.25, 1.5, 0.75];
  let speedIdx = 0;

  function updatePlayState(playing) {
    isPlaying = playing;
    if (isPlaying) {
      playIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
      if (waveformBars) waveformBars.classList.add('playing');
    } else {
      playIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
      if (waveformBars) waveformBars.classList.remove('playing');
    }
  }

  if (playBtn) {
    playBtn.onclick = () => {
      if (isPlaying) {
        audioEl.pause();
        updatePlayState(false);
      } else {
        audioEl.play().then(() => {
          updatePlayState(true);
        }).catch(err => {
          console.warn("Audio play prevented:", err);
          updatePlayState(false);
        });
      }
    };
  }

  audioEl.ontimeupdate = () => {
    if (audioEl.duration) {
      const pct = (audioEl.currentTime / audioEl.duration) * 100;
      if (scrubberFill) scrubberFill.style.width = pct + '%';
      if (currentTimeEl) currentTimeEl.textContent = formatTime(audioEl.currentTime);
      if (totalDurationEl) totalDurationEl.textContent = formatTime(audioEl.duration);
    }
  };

  audioEl.onended = () => {
    updatePlayState(false);
    if (scrubberFill) scrubberFill.style.width = '0%';
  };

  if (scrubberTrack) {
    scrubberTrack.onclick = (e) => {
      const rect = scrubberTrack.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const pct = Math.max(0, Math.min(1, clickX / rect.width));
      if (audioEl.duration) {
        audioEl.currentTime = pct * audioEl.duration;
      }
    };
  }

  if (speedBtn) {
    speedBtn.onclick = () => {
      speedIdx = (speedIdx + 1) % speeds.length;
      audioEl.playbackRate = speeds[speedIdx];
      speedBtn.textContent = `${speeds[speedIdx]}x`;
    };
  }

  if (transcriptToggle && transcriptBox) {
    transcriptToggle.onclick = () => {
      const isVisible = transcriptBox.style.display !== 'none';
      transcriptBox.style.display = isVisible ? 'none' : 'block';
      transcriptToggle.style.color = isVisible ? 'var(--text-muted)' : 'var(--text-white)';
    };
  }
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/* --------------------------------------------------------------------------
   Fun Activity 1: CPython Bytecode & Opcode Disassembler Inspector
   -------------------------------------------------------------------------- */
const BYTECODE_PRESETS = {
  arithmetic: {
    snippet: "x = 10 + 5",
    opcodes: [
      { step: "01", opcode: "RESUME", arg: "0", desc: "CPython 3.11+ frame generator setup" },
      { step: "02", opcode: "LOAD_CONST", arg: "1 (10)", desc: "Pushes integer constant 10 onto the value evaluation stack" },
      { step: "03", opcode: "LOAD_CONST", arg: "2 (5)", desc: "Pushes integer constant 5 onto the value evaluation stack" },
      { step: "04", opcode: "BINARY_OP", arg: "0 (+)", desc: "Pops top two stack items, invokes C integer addition, pushes 15" },
      { step: "05", opcode: "STORE_NAME", arg: "0 (x)", desc: "Pops 15, stores pointer into current namespace dict under 'x'" },
      { step: "06", opcode: "RETURN_CONST", arg: "0 (None)", desc: "Returns None reference to host frame caller" }
    ]
  },
  list_append: {
    snippet: "names.append('Elvora')",
    opcodes: [
      { step: "01", opcode: "LOAD_NAME", arg: "0 (names)", desc: "Pushes list object pointer from namespace onto stack" },
      { step: "02", opcode: "LOAD_METHOD", arg: "1 (append)", desc: "Resolves .append descriptor attribute from PyList_Type vtable" },
      { step: "03", opcode: "LOAD_CONST", arg: "2 ('Elvora')", desc: "Pushes string Unicode object pointer onto stack" },
      { step: "04", opcode: "CALL_METHOD", arg: "1", desc: "Calls C function list_append in-place, resizes pointer buffer" },
      { step: "05", opcode: "POP_TOP", arg: "--", desc: "Discards None return value from stack" }
    ]
  },
  for_loop: {
    snippet: "for i in range(3): print(i)",
    opcodes: [
      { step: "01", opcode: "LOAD_NAME", arg: "0 (range)", desc: "Resolves built-in range callable" },
      { step: "02", opcode: "LOAD_CONST", arg: "1 (3)", desc: "Pushes loop bound integer 3" },
      { step: "03", opcode: "CALL_FUNCTION", arg: "1", desc: "Instantiates range object (consumes O(1) memory)" },
      { step: "04", opcode: "GET_ITER", arg: "--", desc: "Calls __iter__() to obtain range_iterator instance" },
      { step: "05", opcode: "FOR_ITER", arg: "target", desc: "Calls __next__(); pushes next integer or jumps past loop" },
      { step: "06", opcode: "STORE_NAME", arg: "1 (i)", desc: "Binds current iteration integer to 'i'" },
      { step: "07", opcode: "LOAD_NAME", arg: "2 (print)", desc: "Resolves print function" },
      { step: "08", opcode: "LOAD_NAME", arg: "1 (i)", desc: "Pushes 'i' as argument" },
      { step: "09", opcode: "CALL_FUNCTION", arg: "1", desc: "Executes print to stdout" },
      { step: "10", opcode: "JUMP_ABSOLUTE", arg: "to 05", desc: "Loops back to FOR_ITER" }
    ]
  },
  slice_rev: {
    snippet: "rev = s[::-1]",
    opcodes: [
      { step: "01", opcode: "LOAD_NAME", arg: "0 (s)", desc: "Pushes string pointer 's'" },
      { step: "02", opcode: "LOAD_CONST", arg: "None", desc: "Start slice index (defaults to length-1)" },
      { step: "03", opcode: "LOAD_CONST", arg: "None", desc: "Stop slice index (defaults to beginning)" },
      { step: "04", opcode: "LOAD_CONST", arg: "-1", desc: "Step stride offset (-1 indicates reverse iteration)" },
      { step: "05", opcode: "BUILD_SLICE", arg: "3", desc: "Creates PySliceObject with (None, None, -1)" },
      { step: "06", opcode: "BINARY_SUBSCR", arg: "--", desc: "Invokes string __getitem__ to allocate reversed string" },
      { step: "07", opcode: "STORE_NAME", arg: "1 (rev)", desc: "Stores reversed string pointer in 'rev'" }
    ]
  }
};

function initBytecodeInspector() {
  const container = document.getElementById('bytecode-table-container');
  const presetBtns = document.querySelectorAll('.bytecode-preset-btn');
  if (!container || presetBtns.length === 0) return;

  function renderTable(presetKey) {
    const data = BYTECODE_PRESETS[presetKey] || BYTECODE_PRESETS.arithmetic;
    container.innerHTML = `
      <div style="background: var(--bg-surface-2); padding: 10px 14px; border: 1px solid var(--border-hairline); border-radius: var(--radius-xs); margin-bottom: 10px; font-family: var(--font-mono); font-size: 0.8rem; color: var(--accent-sky);">
        Disassembled Source: <code>${data.snippet}</code>
      </div>
      <table class="bytecode-table">
        <thead>
          <tr>
            <th>Step</th>
            <th>CPython Opcode</th>
            <th>Argument / Payload</th>
            <th>Stack Machine Evaluation Effect</th>
          </tr>
        </thead>
        <tbody>
          ${data.opcodes.map(op => `
            <tr>
              <td>${op.step}</td>
              <td class="opcode-badge">${op.opcode}</td>
              <td><code>${op.arg}</code></td>
              <td style="color: var(--text-muted);">${op.desc}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  presetBtns.forEach(btn => {
    btn.onclick = () => {
      presetBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTable(btn.getAttribute('data-preset'));
    };
  });

  renderTable('arithmetic');
}

/* --------------------------------------------------------------------------
   Fun Activity 2: Memory Pointer & Object Mutability Lab
   -------------------------------------------------------------------------- */
const MEMORY_STEPS = {
  1: {
    title: "Step 1: a = [1, 2, 3]",
    desc: "A mutable PyListObject is allocated in heap memory at address 0x7F9A10 with elements [1, 2, 3]. Variable 'a' on the call stack holds a pointer reference to 0x7F9A10. Its reference count is 1.",
    stack: [
      { name: "a", ptr: "0x7F9A10", color: "#38bdf8" }
    ],
    heap: [
      { addr: "0x7F9A10", type: "PyListObject", ref: "1", val: "[1, 2, 3]", note: "Allocated C Array Buffer (Capacity: 3)" }
    ]
  },
  2: {
    title: "Step 2: b = a (Alias Pointer)",
    desc: "Executing 'b = a' does NOT copy the list! It simply copies the pointer address 0x7F9A10 into variable 'b'. Both 'a' and 'b' now point to the exact same heap memory cell. Reference count increments to 2.",
    stack: [
      { name: "a", ptr: "0x7F9A10", color: "#38bdf8" },
      { name: "b", ptr: "0x7F9A10", color: "#10b981" }
    ],
    heap: [
      { addr: "0x7F9A10", type: "PyListObject", ref: "2 (Shared!)", val: "[1, 2, 3]", note: "Both 'a' and 'b' point here (a is b == True)" }
    ]
  },
  3: {
    title: "Step 3: b.append(4) (In-Place Mutation)",
    desc: "Calling b.append(4) mutates the list at 0x7F9A10 directly in-place. Because 'a' points to the same object, inspecting 'a' now reflects [1, 2, 3, 4] even though 'a' was never touched directly!",
    stack: [
      { name: "a", ptr: "0x7F9A10", color: "#38bdf8" },
      { name: "b", ptr: "0x7F9A10", color: "#10b981" }
    ],
    heap: [
      { addr: "0x7F9A10", type: "PyListObject", ref: "2", val: "[1, 2, 3, 4]", note: "In-Place Mutation: Both a and b see [1, 2, 3, 4]!" }
    ]
  },
  4: {
    title: "Step 4: a = [99, 100] (Rebinding)",
    desc: "Reassigning 'a' creates a brand new list PyListObject at address 0x7F9B20. Pointer 'a' is rebound. The reference count of the original list at 0x7F9A10 decrements from 2 back to 1. Variable 'b' remains unaffected!",
    stack: [
      { name: "a", ptr: "0x7F9B20", color: "#f59e0b" },
      { name: "b", ptr: "0x7F9A10", color: "#10b981" }
    ],
    heap: [
      { addr: "0x7F9A10", type: "PyListObject", ref: "1", val: "[1, 2, 3, 4]", note: "Owned only by 'b'" },
      { addr: "0x7F9B20", type: "PyListObject", ref: "1", val: "[99, 100]", note: "Brand new object allocated for 'a'" }
    ]
  }
};

function initMemoryPointerLab() {
  const canvas = document.getElementById('memory-canvas-display');
  const stepBtns = document.querySelectorAll('.memory-step-btn');
  const activityAudioBtn = document.getElementById('btn-activity-audio-play');
  const activityAudioEl = document.getElementById('activity-audio-element');
  const activityIcon = document.getElementById('activity-audio-icon');

  if (!canvas || stepBtns.length === 0) return;

  function renderStep(stepNum) {
    const data = MEMORY_STEPS[stepNum] || MEMORY_STEPS[1];
    canvas.innerHTML = `
      <div>
        <div class="memory-col-title">CALL STACK (Local Scope Frame)</div>
        ${data.stack.map(st => `
          <div class="memory-pointer-node" style="border-left: 3px solid ${st.color};">
            <span><strong>${st.name}</strong></span>
            <span style="color: ${st.color};">&rarr; points to [${st.ptr}]</span>
          </div>
        `).join('')}
      </div>
      <div>
        <div class="memory-col-title">HEAP MEMORY (PyObject Allocations)</div>
        ${data.heap.map(hp => `
          <div class="memory-heap-box">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span><strong>Address: ${hp.addr}</strong></span>
              <span>ob_refcnt: ${hp.ref}</span>
            </div>
            <div style="font-size: 1.1rem; color: var(--text-white); margin-bottom: 4px;">
              ${hp.val}
            </div>
            <div style="font-size: 0.7rem; color: var(--text-muted);">
              ${hp.note}
            </div>
          </div>
        `).join('')}
      </div>
      <div style="grid-column: 1 / -1; padding-top: 10px; border-top: 1px solid var(--border-hairline); font-size: 0.82rem; color: var(--text-body); line-height: 1.5;">
        <span style="color: var(--accent-emerald); font-weight: 600;">EXPLANATION:</span> ${data.desc}
      </div>
    `;
  }

  stepBtns.forEach(btn => {
    btn.onclick = () => {
      stepBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderStep(btn.getAttribute('data-step'));
    };
  });

  if (activityAudioBtn && activityAudioEl) {
    let isActPlaying = false;
    activityAudioBtn.onclick = () => {
      if (isActPlaying) {
        activityAudioEl.pause();
        isActPlaying = false;
        activityIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
      } else {
        activityAudioEl.play().then(() => {
          isActPlaying = true;
          activityIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
        }).catch(e => console.warn(e));
      }
    };
    activityAudioEl.onended = () => {
      isActPlaying = false;
      activityIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
    };
  }

  renderStep(1);
}

/* --------------------------------------------------------------------------
   3 Hands-On Programming Challenges Switcher & Runner
   -------------------------------------------------------------------------- */
function renderChallenges(mod) {
  const coding = Boolean(mod.challenges?.length);
  document.getElementById('challenge-switcher-bar').hidden = !coding;
  document.getElementById('challenge-spec-card').hidden = !coding;
  document.getElementById('code-editor-box').hidden = !coding;
  document.getElementById('decision-lab').hidden = coding;
  document.getElementById('practice-kicker').textContent = coding ? `HANDS-ON ${activeCourseId === 'fullstack-web' ? 'JAVASCRIPT' : 'PYTHON'} · ${mod.challenges.length} EXERCISE${mod.challenges.length === 1 ? '' : 'S'}` : 'APPLIED DECISION LAB';
  document.getElementById('practice-title').textContent = coding ? 'Hands-On Programming Challenges' : 'Choose an Engineering Decision';
  document.getElementById('assessment-kicker').textContent = `KNOWLEDGE CHECK · ${mod.quizzes?.length || 0} QUESTION${mod.quizzes?.length === 1 ? '' : 'S'}`;
  if (!coding) {
    renderDecisionLab(mod);
    return;
  }
  const challenges = mod.challenges || [
    {
      id: 1,
      title: 'Practical Exercise',
      difficulty: 'Beginner',
      prompt: mod.exercisePrompt || 'Run the sandbox code to test execution.',
      expected: 'Output displayed in terminal stdout.',
      starterCode: mod.initialCode || '# Enter Python code here...',
      tests: []
    }
  ];

  if (activeChallengeIndex >= challenges.length) {
    activeChallengeIndex = 0;
  }

  const currentChal = challenges[activeChallengeIndex];
  const progressData = getActiveCourseProgress();
  const passedSet = new Set(progressData.passedChallenges || []);

  const tabsList = document.getElementById('challenge-tabs-list');
  if (tabsList) {
    tabsList.innerHTML = challenges.map((chal, idx) => {
      const key = `${mod.id}-${idx}`;
      const isPassed = passedSet.has(key);
      const isActive = idx === activeChallengeIndex;
      return `
        <button type="button" class="challenge-tab-btn ${isActive ? 'active' : ''} ${isPassed ? 'passed' : ''}" data-idx="${idx}">
          <span class="challenge-tab-status">${isPassed ? '&#10003;' : (idx + 1)}</span>
          <span>Challenge ${idx + 1}: ${chal.title}</span>
        </button>
      `;
    }).join('');

    tabsList.querySelectorAll('.challenge-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        saveCurrentChallengeCode();
        activeChallengeIndex = parseInt(btn.getAttribute('data-idx'), 10);
        renderChallenges(mod);
      });
    });
  }

  const statusPill = document.getElementById('challenge-status-pill');
  if (statusPill) {
    const passedCount = challenges.filter((c, idx) => passedSet.has(`${mod.id}-${idx}`)).length;
    statusPill.textContent = `Challenge ${activeChallengeIndex + 1} of ${challenges.length} (${passedCount}/${challenges.length} Verified)`;
  }

  const specTag = document.getElementById('challenge-spec-tag');
  const specName = document.getElementById('challenge-spec-name');
  const specDiff = document.getElementById('challenge-spec-diff');
  const specPrompt = document.getElementById('challenge-spec-prompt');
  const specDetails = document.getElementById('challenge-spec-details');

  if (specTag) specTag.textContent = `Challenge 0${activeChallengeIndex + 1}`;
  if (specName) specName.textContent = currentChal.title;
  if (specDiff) specDiff.textContent = currentChal.difficulty || 'Intermediate';
  if (specPrompt) specPrompt.textContent = currentChal.prompt;
  if (specDetails) {
    specDetails.innerHTML = `<strong>EXPECTED BEHAVIOR / TEST CRITERIA:</strong>\n${currentChal.expected || 'Run implementation and verify all tests pass.'}`;
  }

  const tabLabel = document.getElementById('editor-file-tab-label');
  if (tabLabel) {
    tabLabel.textContent = `module_${mod.id}_challenge_${activeChallengeIndex + 1}.${activeCourseId === 'fullstack-web' ? 'js' : 'py'}`;
  }

  const codeTextarea = document.getElementById('interactive-code-input');
  if (codeTextarea) {
    const cacheKey = `${activeCourseId}-${mod.id}-${activeChallengeIndex}`;
    codeTextarea.value = challengeCodeCache[cacheKey] ?? currentChal.starterCode;
    updateCodeHighlight();
  }

  const stdoutEl = document.getElementById('code-output-stdout');
  if (stdoutEl) {
    stdoutEl.classList.remove('error');
    stdoutEl.textContent = 'Run Code to inspect output. Submit for review sends your solution to a mentor. Ctrl+Space completes common code words.';
  }

  const exitCodeEl = document.getElementById('terminal-exit-code');
  if (exitCodeEl) exitCodeEl.textContent = 'idle';
}

function saveCurrentChallengeCode() {
  const codeTextarea = document.getElementById('interactive-code-input');
  if (codeTextarea) {
    const cacheKey = `${activeCourseId}-${activeModuleId}-${activeChallengeIndex}`;
    challengeCodeCache[cacheKey] = codeTextarea.value;
  }
}

function updateCodeHighlight() {
  const input = document.getElementById('interactive-code-input');
  const highlight = document.getElementById('code-highlight');
  const surface = document.getElementById('code-editor-surface');
  if (!input || !highlight || !surface) return;

  const javascript = activeCourseId === 'fullstack-web';
  const keywords = new Set(javascript
    ? ['async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete', 'do', 'else', 'export', 'extends', 'finally', 'for', 'from', 'function', 'if', 'import', 'in', 'instanceof', 'let', 'new', 'of', 'return', 'static', 'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while', 'yield']
    : ['and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);
  const builtins = new Set(javascript
    ? ['Array', 'Boolean', 'console', 'Date', 'Error', 'JSON', 'Math', 'Number', 'Object', 'Promise', 'Set', 'String', 'undefined', 'null', 'true', 'false']
    : ['False', 'None', 'True', 'bool', 'dict', 'enumerate', 'float', 'input', 'int', 'len', 'list', 'print', 'range', 'set', 'str', 'sum', 'tuple', 'type', 'zip']);
  const tokenPattern = javascript
    ? /\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\.|[^`\\])*`?|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b/g
    : /#[^\n]*|(?:[rRuUbBfF]{0,3})(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][\w]*\b/g;
  const escape = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  let html = '';
  let position = 0;
  for (const match of input.value.matchAll(tokenPattern)) {
    const token = match[0];
    html += escape(input.value.slice(position, match.index));
    let kind = '';
    if (token.startsWith('#') || token.startsWith('//') || token.startsWith('/*')) kind = 'comment';
    else if (/^(?:[rRuUbBfF]{0,3}["'`])/.test(token)) kind = 'string';
    else if (/^\d/.test(token)) kind = 'number';
    else if (keywords.has(token)) kind = 'keyword';
    else if (builtins.has(token)) kind = 'builtin';
    else if (/^\s*\(/.test(input.value.slice(match.index + token.length))) kind = 'function';
    html += kind ? `<span class="code-${kind}">${escape(token)}</span>` : escape(token);
    position = match.index + token.length;
  }
  highlight.innerHTML = html + escape(input.value.slice(position)) + '\n';
  surface.classList.add('is-highlighted');
  highlight.scrollTop = input.scrollTop;
  highlight.scrollLeft = input.scrollLeft;
}

function initChallengeControls() {
  const runBtn = document.getElementById('btn-run-code');
  const resetBtn = document.getElementById('btn-reset-code');
  const verifyBtn = document.getElementById('btn-verify-challenge');
  const codeTextarea = document.getElementById('interactive-code-input');

  if (codeTextarea) {
    codeTextarea.addEventListener('input', updateCodeHighlight);
    codeTextarea.addEventListener('scroll', () => {
      const highlight = document.getElementById('code-highlight');
      if (highlight) {
        highlight.scrollTop = codeTextarea.scrollTop;
        highlight.scrollLeft = codeTextarea.scrollLeft;
      }
    });
    codeTextarea.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.shiftKey) return;
      event.preventDefault();
      const start = codeTextarea.selectionStart;
      const end = codeTextarea.selectionEnd;
      codeTextarea.setRangeText('    ', start, end, 'end');
      codeTextarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  if (runBtn) {
    runBtn.addEventListener('click', () => {
      saveCurrentChallengeCode();
      if (codeTextarea) runSandbox(codeTextarea.value);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const course = ALL_COURSES[activeCourseId];
      if (!course) return;
      const mod = course.modules.find(m => m.id === activeModuleId);
      if (!mod || !mod.challenges) return;
      const chal = mod.challenges[activeChallengeIndex];
      if (chal && codeTextarea) {
        codeTextarea.value = chal.starterCode;
        updateCodeHighlight();
        const cacheKey = `${activeCourseId}-${mod.id}-${activeChallengeIndex}`;
        delete challengeCodeCache[cacheKey];
        const stdoutEl = document.getElementById('code-output-stdout');
        if (stdoutEl) {
          stdoutEl.classList.remove('error');
          stdoutEl.textContent = 'Code reset to starter template.';
        }
      }
    });
  }

  if (verifyBtn) {
    verifyBtn.addEventListener('click', () => {
      saveCurrentChallengeCode();
      verifyCurrentChallenge();
    });
  }
}

/* --------------------------------------------------------------------------
   Solution Verifier
   -------------------------------------------------------------------------- */
function renderQuiz(mod) {
  const container = document.getElementById('lesson-quiz-container');
  const scoreBadge = document.getElementById('quiz-score-badge');
  const status = document.getElementById('quiz-attempt-status');
  const submit = document.getElementById('btn-submit-quiz');
  if (!container || !mod.quizzes || !status || !submit) return;
  const progress = getActiveCourseProgress();
  const moduleKey = String(mod.id);
  const draftKey = `${activeCourseId}-${mod.id}`;
  const legacyPassed = mod.quizzes.every((_, index) => progress.quizScores?.[`${activeCourseId}-${mod.id}-${index}`] === 100);
  if (legacyPassed && !progress.quizAttempts[moduleKey]) progress.quizAttempts[moduleKey] = { attempts: 1, score: 100, passed: true, answers: [] };
  const result = progress.quizAttempts[moduleKey] || { attempts: 0, score: 0, passed: false, answers: [] };
  const finished = result.passed || result.attempts >= 3;
  const review = finished && Array.isArray(result.answers) && result.answers.length === mod.quizzes.length;
  const draft = quizDrafts[draftKey] || Array(mod.quizzes.length).fill(null);
  quizDrafts[draftKey] = draft;
  scoreBadge.textContent = result.attempts ? `Latest: ${result.score}%` : 'Pass mark: 60%';
  status.textContent = result.passed
    ? `Passed with ${result.score}%. ${result.attempts} of 3 attempts used.`
    : result.attempts >= 3
      ? `Not passed. Final score: ${result.score}%. All 3 attempts used.`
      : result.attempts
        ? `Score: ${result.score}%. ${3 - result.attempts} attempt${3 - result.attempts === 1 ? '' : 's'} left. Select every answer and submit again.`
        : 'Answer every question, then submit. 60% passes; you have 3 attempts.';
  status.classList.toggle('quiz-result-passed', result.passed);
  status.classList.toggle('quiz-result-failed', result.attempts > 0 && !result.passed);
  submit.hidden = finished;
  submit.disabled = finished;
  submit.textContent = result.attempts ? 'Submit next attempt' : 'Submit knowledge check';

  container.innerHTML = mod.quizzes.map((q, index) => `
    <div class="quiz-item-card" data-q-index="${index}">
      <div class="quiz-question-text"><span class="quiz-question-number">Q${String(index + 1).padStart(2, '0')} //</span> ${q.question}</div>
      <div class="quiz-options-list">${q.options.map((option, optionIndex) => {
        const selected = review ? result.answers[index] === optionIndex : draft[index] === optionIndex;
        const correct = review && optionIndex === q.correct;
        const wrong = review && selected && !correct;
        return `<button type="button" class="quiz-option-btn ${selected ? 'selected' : ''} ${correct ? 'selected-correct' : ''} ${wrong ? 'selected-incorrect' : ''}" data-opt-index="${optionIndex}" aria-pressed="${selected}" ${finished ? 'disabled' : ''}>
          <span class="option-indicator">${String.fromCharCode(65 + optionIndex)}</span><span>${option}</span>
        </button>`;
      }).join('')}</div>
      ${review ? `<div class="quiz-feedback-box correct"><strong>Answer: ${String.fromCharCode(65 + q.correct)}.</strong> ${q.explanation}</div>` : ''}
    </div>`).join('');

  if (finished) return;
  container.querySelectorAll('.quiz-item-card').forEach(card => {
    const index = Number(card.dataset.qIndex);
    card.querySelectorAll('.quiz-option-btn').forEach(button => button.addEventListener('click', () => {
      draft[index] = Number(button.dataset.optIndex);
      card.querySelectorAll('.quiz-option-btn').forEach(option => {
        const selected = option === button;
        option.classList.toggle('selected', selected);
        option.setAttribute('aria-pressed', String(selected));
      });
      if (draft.every(answer => answer !== null)) status.textContent = 'All questions answered. Submit to see your result.';
    }));
  });
  submit.onclick = async () => {
    const missing = draft.findIndex(answer => answer === null);
    if (missing !== -1) {
      status.textContent = `Answer question ${missing + 1} before submitting.`;
      container.querySelector(`[data-q-index="${missing}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    submit.disabled = true;
    const correct = draft.filter((answer, index) => answer === mod.quizzes[index].correct).length;
    const score = Math.round(correct / mod.quizzes.length * 100);
    const next = { attempts: result.attempts + 1, score, passed: score >= 60, answers: [...draft] };
    progress.quizAttempts[moduleKey] = next;
    if (!await syncProgressToDatabase()) {
      progress.quizAttempts[moduleKey] = result;
      submit.disabled = false;
      return;
    }
    delete quizDrafts[draftKey];
    renderQuiz(mod);
    updateLessonMilestones(mod);
  };
}

/* --------------------------------------------------------------------------
   Mark Completed & Global Sync
   -------------------------------------------------------------------------- */
function updateProgressUI() {
  const course = ALL_COURSES[activeCourseId];
  const progressData = getActiveCourseProgress();
  const pct = progressData.progress || 0;

  const bar = document.getElementById('course-global-bar');
  const pctText = document.getElementById('course-global-pct');
  const label = document.getElementById('course-global-label');

  if (bar) bar.style.width = pct + '%';
  document.getElementById('course-progress-meter')?.setAttribute('aria-valuenow', String(pct));
  if (pctText) pctText.textContent = pct + '%';
  if (label) {
    label.textContent = `${(progressData.completedModules || []).length} of ${course.modules.length} Modules`;
  }
}

async function syncProgressToDatabase() {
  if (!currentIntern) return false;
  try {
    const courseId = activeCourseId;
    const snapshot = JSON.parse(JSON.stringify(getActiveCourseProgress()));
    const save = () => courseApi('/api/course/progress', { method: 'POST', body: JSON.stringify({ courseId, progress: snapshot }) });
    courseSaveQueue = courseSaveQueue.then(save, save);
    const progress = await courseSaveQueue;
    currentIntern.academyCourses[courseId] = progress;
    currentIntern.lastCourse = courseId;
    return true;
  } catch(e) {
    alert(`Progress could not be saved: ${e.message}`);
    return false;
  }
}

// Representative behavior checks run after each Python challenge.
const PRACTICE_ASSERTIONS = {};

// Execute practice code in an isolated browser worker. The worker is stopped after a timeout.
async function executeSnippet(code, assertions = '') {
  const isJavaScript = activeCourseId === 'fullstack-web';
  const worker = new Worker(isJavaScript ? 'assets/js/javascript-worker.js' : 'assets/js/python-worker.mjs',
    isJavaScript ? {} : { type: 'module' });
  return new Promise(resolve => {
    let settled = false;
    const finish = result => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => finish({ ok: false, output: 'Execution timed out.' }), isJavaScript ? 5000 : 90000);
    worker.onmessage = event => finish(event.data);
    worker.onerror = event => finish({ ok: false, output: `Runner unavailable: ${event.message || 'Could not load runtime'}` });
    worker.postMessage({ code, assertions });
  });
}

async function runSandbox(codeStr, assertions = '') {
  const stdoutEl = document.getElementById('code-output-stdout');
  const exitCodeEl = document.getElementById('terminal-exit-code');
  if (!stdoutEl) return { ok: false, output: '' };
  stdoutEl.classList.remove('error');
  stdoutEl.textContent = 'Running code…';
  if (exitCodeEl) exitCodeEl.textContent = 'running';
  const result = await executeSnippet(codeStr, assertions);
  stdoutEl.textContent = result.output;
  stdoutEl.classList.toggle('error', !result.ok);
  if (exitCodeEl) exitCodeEl.textContent = result.ok ? '0 (executed)' : '1 (failed)';
  return result;
}

async function verifyCurrentChallenge() {
  const course = ALL_COURSES[activeCourseId];
  const mod = course?.modules.find(m => m.id === activeModuleId);
  const chal = mod?.challenges?.[activeChallengeIndex];
  const stdoutEl = document.getElementById('code-output-stdout');
  if (!chal || !stdoutEl) {
    if (stdoutEl) stdoutEl.textContent = 'This is a conceptual exercise. Complete the assessment to finish the module.';
    return;
  }
  const source = document.getElementById('interactive-code-input')?.value.trim() || '';
  if (!source) { stdoutEl.textContent = 'Enter code before checking it.'; return; }
  const key = `${mod.id}-${activeChallengeIndex}`;
  const assertions = PRACTICE_ASSERTIONS[key];
  if (!assertions) { stdoutEl.textContent = 'Behavior checks are unavailable for this exercise.'; return; }
  const result = await runSandbox(source, assertions);
  if (!result.ok) return;
  stdoutEl.textContent += '\n\nBehavior checks passed. Review the solution with your mentor.';
  const progress = getActiveCourseProgress();
  if (!progress.passedChallenges.includes(key)) {
    progress.passedChallenges.push(key);
    await syncProgressToDatabase();
  }
  renderChallenges(mod);
  updateLessonMilestones(mod);
}

async function markModuleCompleted(modId) {
  const course = ALL_COURSES[activeCourseId];
  const mod = course?.modules.find(m => m.id === modId);
  let progress = getActiveCourseProgress();
  if (!mod) return;
  const quizTotal = mod.quizzes?.length || 0;
  const quizPassed = Boolean(progress.quizAttempts?.[String(modId)]?.passed);
  const challenges = mod.challenges || [];
  const challengesDone = challenges.filter((_, idx) => progress.passedChallenges?.includes(`${modId}-${idx}`)).length;
  const practiceDone = challenges.length ? challengesDone === challenges.length : progress.passedChallenges?.includes(`lab-${modId}`);
  const reflectDone = Boolean(progress.notes?.[String(modId)]?.trim());
  if ((quizTotal && !quizPassed) || !practiceDone || !reflectDone) {
    alert('Finish practice, the knowledge check, and your saved takeaway before completing this module.');
    return;
  }
  if (!await saveCurrentReflection()) return;
  progress = getActiveCourseProgress();
  if (!progress.notes?.[String(modId)]?.trim()) return;
  if (!progress.completedModules.includes(modId)) progress.completedModules.push(modId);
  progress.progress = Math.round(progress.completedModules.length / course.modules.length * 100);
  progress.lastModule = Math.min(modId + 1, course.modules.length);
  if (!await syncProgressToDatabase()) return;
  renderSidebarList();
  updateProgressUI();
  if (activeModuleId < course.modules.length) activeModuleId++;
  renderActiveModule();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
