/**
 * ELVORA TECHNOLOGIES — Internal Workforce & Intern Management Controller
 * Private Enterprise Module: Secure Access Gate, Dynamic Duration Engine, Work Assignment
 */

let portalCsrf = '';

async function portalApi(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin', ...options,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': portalCsrf, ...options.headers }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Multi-Track Course Catalog & Module Manifest
const TRACK_CATALOG = {
  'python-core': {
    id: 'python-core',
    title: 'Core Python Engineering & Architecture',
    shortName: 'Python Core',
    totalModules: 8,
    modules: [
      'Module 1: Python Fundamentals',
      'Module 2: Conditional Statements and Loops',
      'Module 3: Python Data Structures',
      'Module 4: Functions and Modular Programming',
      'Module 5: Object-Oriented Programming (OOP)',
      'Module 6: File Handling, Exceptions and Data Processing',
      'Module 7: Advanced Python and Professional Development',
      'Module 8: Real-World Python Development and Projects'
    ]
  },
  'ai-rag-systems': {
    id: 'ai-rag-systems',
    title: 'Production Generative AI & Vector RAG Systems',
    shortName: 'AI & RAG',
    totalModules: 6,
    modules: [
      'Modern Transformer Architectures & Attention Deep-Dive',
      'Embeddings, Vector Spaces & Cosine Distance Math',
      'Chunking Strategies, Token Limits & Document Parsing',
      'Vector Databases: Indexing & Cosine Distance Search',
      'Prompt Engineering, Few-Shot Prompts & JSON Schema',
      'Multi-Agent Systems, Tool Calling & RAG Evaluation'
    ]
  },
  'fullstack-web': {
    id: 'fullstack-web',
    title: 'Modern Full-Stack Web & Next.js Architecture',
    shortName: 'Full-Stack Web',
    totalModules: 6,
    modules: [
      'Modern DOM Architecture & Virtual DOM Reconciliation',
      'TypeScript Type System & Strict Enterprise Invariants',
      'RESTful API Design, Middleware & Rate Limiting',
      'State Management, Reactive Primitives & Hydration',
      'Authentication, JWT, HttpOnly Cookies & CSRF Defense',
      'SSR, SSG & Edge Deployment Topologies'
    ]
  },
  'cloud-devops': {
    id: 'cloud-devops',
    title: 'Multi-Cloud Infrastructure, Docker & CI/CD',
    shortName: 'Cloud & DevOps',
    totalModules: 6,
    modules: [
      'Linux Internals, cgroups, Namespaces & Kernel Telemetry',
      'Containerization Engine: Dockerfiles & Multi-Stage Builds',
      'CI/CD Automation: GitHub Actions & Automated Pipelines',
      'Infrastructure as Code (IaC): Terraform Declarative Specs',
      'Cloud Networking: VPCs, Subnets, Gateways & Security Groups',
      'Zero-Downtime Releases: Blue-Green & Canary Deployments'
    ]
  }
};

// State container
let workforce = [];
let currentFilter = 'all';
let searchQuery = '';
let selectedStaffId = null;

document.addEventListener('DOMContentLoaded', () => {
  initClock();
  initEventListeners();
  initAuthGate();
});

/* --------------------------------------------------------------------------
   1. Authentication Gatekeeper
   -------------------------------------------------------------------------- */
function initAuthGate() {
  const authGate = document.getElementById('auth-gate');
  const portalApp = document.getElementById('portal-app');
  const authForm = document.getElementById('auth-form');
  const passkeyInput = document.getElementById('passkey-input');
  const errorMsg = document.getElementById('auth-error-msg');
  const quickFillBtn = document.getElementById('quick-fill-passkey');
  const lockBtn = document.getElementById('portal-lock-btn');

  portalApi('/api/session').then(async session => {
    if (session.role !== 'admin') return showGate();
    portalCsrf = session.csrf;
    await initDatabase();
    showPortal();
  }).catch(showGate);

  function showPortal() {
    if (authGate) authGate.style.display = 'none';
    if (portalApp) {
      portalApp.style.display = 'block';
      portalApp.classList.add('active');
    }
    renderAll();
  }

  function showGate() {
    if (portalApp) {
      portalApp.style.display = 'none';
      portalApp.classList.remove('active');
    }
    if (authGate) authGate.style.display = 'flex';
    if (passkeyInput) passkeyInput.value = '';
    if (errorMsg) errorMsg.classList.remove('visible');
  }

  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const session = await portalApi('/api/auth/login', {
          method: 'POST', body: JSON.stringify({ login: 'admin', password: passkeyInput.value })
        });
        if (session.role !== 'admin') throw new Error('Administrator access required');
        portalCsrf = session.csrf;
        await initDatabase();
        showPortal();
        showToast('Internal Workforce Suite Unlocked');
      } catch (error) {
        if (errorMsg) errorMsg.classList.add('visible');
        passkeyInput.classList.add('shake');
        setTimeout(() => passkeyInput.classList.remove('shake'), 500);
      }
    });
  }

  if (quickFillBtn) quickFillBtn.remove();

  if (lockBtn) {
    lockBtn.addEventListener('click', async () => {
      try { await portalApi('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (error) { console.error(error); }
      portalCsrf = '';
      showGate();
      showToast('Session locked.');
    });
  }
}

/* --------------------------------------------------------------------------
   2. Live Clock
   -------------------------------------------------------------------------- */
function initClock() {
  const clockEl = document.getElementById('portal-clock-time');
  if (!clockEl) return;

  function update() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString('en-US', { hour12: false }) + ' IST';
  }
  update();
  setInterval(update, 1000);
}

/* --------------------------------------------------------------------------
   3. Database Storage & Initialization
   -------------------------------------------------------------------------- */
function populateMentors(select, mentors, current='') {
  select.replaceChildren(new Option('Unassigned','none'));
  for(const m of mentors)select.add(new Option(m.name+' / '+m.login,m.id));
  if(current && !mentors.some(m=>m.id===current))select.add(new Option('Select a replacement mentor',''));
  select.value=current?(mentors.some(m=>m.id===current)?current:''):'none';
}

async function openMentorDialog(id) {
  const person=workforce.find(p=>p.id===id);
  if(!person)return;
  const dialog=document.getElementById('mentor-dialog'),form=document.getElementById('mentor-form');
  const choice=document.getElementById('mentor-choice'),error=document.getElementById('mentor-error');
  const save=form.querySelector('[type=submit]');
  const request=Symbol();
  dialog.mentorRequest=request;
  form.onsubmit=event=>event.preventDefault();
  document.getElementById('mentor-title').textContent='Mentor for '+person.name;
  error.textContent='';save.disabled=true;choice.replaceChildren();
  dialog.showModal();
  try{
    const mentors=await portalApi('/api/platform/mentors');
    if(dialog.mentorRequest!==request||!dialog.open)return;
    populateMentors(choice,mentors,person.mentorId);
    save.disabled=false;
  }catch(e){if(dialog.mentorRequest===request)error.textContent=e.message;return;}
  form.onsubmit=async event=>{
    event.preventDefault();save.disabled=true;
    try{
      await portalApi('/api/platform/action',{method:'POST',body:JSON.stringify({action:'assign-mentor',ids:[id],mentorId:choice.value==='none'?'':choice.value})});
      workforce=await portalApi('/api/staff');
      renderAll();if(dialog.mentorRequest===request)dialog.close();showToast('Mentor updated');
    }catch(e){if(dialog.mentorRequest===request)error.textContent=e.message;}
    finally{if(dialog.mentorRequest===request)save.disabled=false;}
  };
}

async function initDatabase() {
  workforce = await portalApi('/api/staff');
  populateMentors(document.getElementById('add-mentor'),await portalApi('/api/platform/mentors'));
  const catalogue = await portalApi('/api/platform/catalog');
  for (const [id, course] of Object.entries(catalogue.courses)) {
    TRACK_CATALOG[id] = {id, title:course.title, shortName:course.shortTitle || course.title,
      totalModules:course.modules.length, modules:course.modules.map(m=>m.title)};
  }
  renderAll();
}

async function saveDatabase() {
  await initDatabase();
}

/* --------------------------------------------------------------------------
   4. Event Listeners & Modals
   -------------------------------------------------------------------------- */
function initEventListeners() {
  // Filter Tabs
  const filterBtns = document.querySelectorAll('.portal-filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter') || 'all';
      renderTable();
    });
  });

  // Search Input
  const searchInput = document.getElementById('portal-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderTable();
    });
  }

  // Add Personnel Modal
  const openAddBtn = document.getElementById('btn-open-add-modal');
  const addModal = document.getElementById('modal-add-personnel');
  const addForm = document.getElementById('form-add-personnel');
  const personnelTypeSelect = document.getElementById('add-type');
  const internEndDateWrap = document.getElementById('intern-end-date-field');

  if (personnelTypeSelect && internEndDateWrap) {
    personnelTypeSelect.addEventListener('change', () => {
      internEndDateWrap.style.display = personnelTypeSelect.value === 'intern' ? 'flex' : 'none';
    });
  }

  if (openAddBtn && addModal) {
    openAddBtn.addEventListener('click', () => {
      if (addForm) addForm.reset();
      if (personnelTypeSelect) {
        personnelTypeSelect.value = 'intern';
        internEndDateWrap.style.display = 'flex';
      }
      openModal(addModal);
    });
  }

  if (addForm) {
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = document.getElementById('add-type').value;
      const newMember = {
        id: 'staff-' + Date.now(),
        name: document.getElementById('add-name').value.trim(),
        email: document.getElementById('add-email').value.trim(),
        role: document.getElementById('add-role').value.trim(),
        type: type,
        discipline: document.getElementById('add-discipline').value,
        mentorId: document.getElementById('add-mentor').value==='none'?'':document.getElementById('add-mentor').value,
        startDate: document.getElementById('add-start-date').value || new Date().toISOString().split('T')[0],
        endDate: type === 'intern' ? document.getElementById('add-end-date').value : null,
        task: {
          title: document.getElementById('add-initial-task').value.trim() || 'Onboarding & Environment Setup',
          priority: document.getElementById('add-priority').value,
          progress: 0,
          deadline: document.getElementById('add-deadline').value || '',
          status: 'on-track',
          notes: 'Initial assignment created.'
        }
      };

      try {
        const result = await portalApi('/api/staff', { method: 'POST', body: JSON.stringify(newMember) });
        await saveDatabase();
        closeAllModals();
        addForm.reset();
        showToast(`Added ${result.member.name}`);
        if (result.initialPassword) {
          alert(`Workspace login credentials — copy and give directly to ${result.member.name}:\nAccount: ${result.member.internId || result.member.email}\nEmail: ${result.member.email}\nPassword: ${result.initialPassword}\nThis password is shown only once.`);
        }
      } catch (error) { alert(`Could not add person: ${error.message}`); }
    });
  }

  // Work Assignment Modal Form
  const assignForm = document.getElementById('form-assign-work');
  if (assignForm) {
    assignForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const staffId = document.getElementById('assign-staff-id').value;
      const member = workforce.find(m => m.id === staffId);
      if (member) {
        const task = {
          title: document.getElementById('assign-task-title').value.trim(),
          priority: document.getElementById('assign-priority').value,
          progress: parseInt(document.getElementById('assign-progress').value, 10) || 0,
          deadline: document.getElementById('assign-deadline').value,
          status: document.getElementById('assign-status').value,
          notes: document.getElementById('assign-notes').value.trim()
        };
        try {
          await portalApi(`/api/staff/${encodeURIComponent(staffId)}`, { method: 'PATCH', body: JSON.stringify({ action: 'assign', task }) });
          await saveDatabase();
          closeAllModals();
          showToast(`Work assigned to ${member.name}`);
        } catch (error) { alert(`Could not assign work: ${error.message}`); }
      }
    });
  }

  // Progress Update Modal Form & Slider
  const progressSlider = document.getElementById('update-progress-slider');
  const sliderValBadge = document.getElementById('slider-val-badge');
  if (progressSlider && sliderValBadge) {
    progressSlider.addEventListener('input', () => {
      sliderValBadge.textContent = progressSlider.value + '%';
    });
  }

  const updateProgressForm = document.getElementById('form-update-progress');
  if (updateProgressForm) {
    updateProgressForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const staffId = document.getElementById('update-staff-id').value;
      const member = workforce.find(m => m.id === staffId);
      if (member && member.task) {
        const task = { ...member.task };
        task.progress = parseInt(progressSlider.value, 10);
        task.status = document.getElementById('update-status').value;
        const newNote = document.getElementById('update-note').value.trim();
        if (newNote) task.notes = newNote;
        try {
          await portalApi(`/api/staff/${encodeURIComponent(staffId)}`, { method: 'PATCH', body: JSON.stringify({ action: 'progress', task }) });
          await saveDatabase();
          closeAllModals();
          showToast(`Updated progress for ${member.name} (${task.progress}%)`);
        } catch (error) { alert(`Could not update progress: ${error.message}`); }
      }
    });
  }

  // Export / Import JSON
  const exportBtn = document.getElementById('btn-export-database');
  if (exportBtn) {
    exportBtn.addEventListener('click', exportDatabase);
  }

  document.getElementById('btn-reset-demo')?.remove();
  const passwordDialog = document.getElementById('portal-password-dialog');
  document.getElementById('btn-change-admin-password')?.addEventListener('click', () => passwordDialog.showModal());
  document.getElementById('portal-password-cancel')?.addEventListener('click', () => passwordDialog.close());
  document.getElementById('portal-password-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    try {
      await portalApi('/api/auth/password', { method: 'POST', body: JSON.stringify({
        currentPassword: document.getElementById('portal-current-password').value,
        newPassword: document.getElementById('portal-new-password').value
      }) });
      event.target.reset();
      passwordDialog.close();
      showToast('Password changed.');
    } catch (error) { alert(`Could not change password: ${error.message}`); }
  });
  document.getElementById('btn-view-enquiries')?.addEventListener('click', async () => {
    try {
      const enquiries = await portalApi('/api/enquiries');
      const list = document.getElementById('enquiries-list');
      list.replaceChildren();
      for (const item of enquiries) {
        const card = document.createElement('article');
        card.style.cssText = 'padding:14px;border-bottom:1px solid #334155;white-space:pre-wrap';
        card.textContent = `${item.submittedAt} | ${item.name} <${item.email}>\n${item.company || ''} | ${item.budget || ''} | ${item.timeline || ''}\n${(item.services || []).join(', ')}\n${item.message}`;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'btn-portal-ghost';
        remove.textContent = 'Delete enquiry';
        remove.style.marginTop = '10px';
        remove.addEventListener('click', async () => {
          if (!confirm(`Delete the enquiry from ${item.name}?`)) return;
          try {
            await portalApi(`/api/enquiries/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
            card.remove();
            showToast('Enquiry deleted.');
          } catch (error) { alert(`Could not delete enquiry: ${error.message}`); }
        });
        card.append(remove);
        list.append(card);
      }
      if (!enquiries.length) list.textContent = 'No enquiries received yet.';
      openModal(document.getElementById('modal-enquiries'));
    } catch (error) { alert(`Could not load enquiries: ${error.message}`); }
  });

  // Modal Close buttons
  document.querySelectorAll('.modal-close-cross, .btn-modal-cancel').forEach(btn => {
    btn.addEventListener('click', closeAllModals);
  });

  // Close modal when clicking backdrop
  document.querySelectorAll('.portal-modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAllModals();
    });
  });

  // Escape key closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });
}

function openModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.add('open');
  const body = modalEl.querySelector('.portal-modal-body');
  if (body) body.scrollTop = 0;
  document.body.style.overflow = 'hidden';
}

function closeAllModals() {
  document.querySelectorAll('.portal-modal-overlay').forEach(m => m.classList.remove('open'));
  document.body.style.overflow = '';
}

/* --------------------------------------------------------------------------
   5. Dynamic Calculations (Duration, Tenure, Sprints)
   -------------------------------------------------------------------------- */
function calculateDurationInfo(member) {
  const now = new Date();
  const start = new Date(member.startDate);

  if (member.type === 'intern') {
    if (!member.endDate) {
      return {
        label: 'Active Intern',
        sub: 'Started ' + formatDate(member.startDate),
        pct: 50,
        daysLeft: null,
        isExpiringSoon: false
      };
    }

    const end = new Date(member.endDate);
    const totalDurationMs = end - start;
    const elapsedMs = now - start;
    const remainingMs = end - now;

    const totalDays = Math.max(1, Math.round(totalDurationMs / (1000 * 60 * 60 * 24)));
    const elapsedDays = Math.max(0, Math.round(elapsedMs / (1000 * 60 * 60 * 24)));
    const remainingDays = Math.round(remainingMs / (1000 * 60 * 60 * 24));

    const totalWeeks = Math.ceil(totalDays / 7);
    const currentWeek = Math.min(totalWeeks, Math.max(1, Math.ceil(elapsedDays / 7)));

    let pct = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));

    let label = `Week ${currentWeek} of ${totalWeeks}`;
    let sub = remainingDays > 0 ? `${remainingDays} days remaining` : (remainingDays === 0 ? 'Finishing today' : 'Completed');

    return {
      label: label,
      sub: sub,
      pct: pct,
      daysLeft: remainingDays,
      isExpiringSoon: remainingDays >= 0 && remainingDays <= 14
    };
  } else {
    // Full-Time Employee Tenure Calculation
    const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    const years = Math.floor(diffMonths / 12);
    const months = diffMonths % 12;

    let tenureStr = '';
    if (years > 0) tenureStr += `${years} yr${years > 1 ? 's' : ''} `;
    tenureStr += `${months} mo${months !== 1 ? 's' : ''}`;
    if (diffMonths === 0) tenureStr = 'Joined this month';

    return {
      label: tenureStr,
      sub: 'Joined ' + formatDate(member.startDate),
      pct: 100,
      daysLeft: null,
      isExpiringSoon: false
    };
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/* --------------------------------------------------------------------------
   6. Render UI Components
   -------------------------------------------------------------------------- */
function renderAll() {
  renderKPIs();
  renderWatchBanner();
  renderTable();
}

function renderKPIs() {
  const totalCount = workforce.length;
  const employees = workforce.filter(m => m.type === 'employee').length;
  const interns = workforce.filter(m => m.type === 'intern').length;

  const activeTasks = workforce.filter(m => m.task && m.task.status !== 'completed').length;
  const inReviewTasks = workforce.filter(m => m.task && m.task.status === 'in-review').length;

  const totalProgress = workforce.reduce((acc, m) => acc + (m.task ? m.task.progress : 0), 0);
  const avgProgress = totalCount ? Math.round(totalProgress / totalCount) : 0;

  // Interns nearing end
  const internsEndingSoon = workforce.filter(m => {
    if (m.type !== 'intern' || !m.endDate) return false;
    const dur = calculateDurationInfo(m);
    return dur.isExpiringSoon;
  }).length;

  const elTotal = document.getElementById('kpi-total-staff');
  const elEmp = document.getElementById('kpi-emp-count');
  const elIntern = document.getElementById('kpi-intern-count');
  const elActiveTasks = document.getElementById('kpi-active-tasks');
  const elAvgProgress = document.getElementById('kpi-avg-progress');
  const elEndingSoon = document.getElementById('kpi-ending-soon');

  if (elTotal) elTotal.textContent = totalCount;
  if (elEmp) elEmp.textContent = employees;
  if (elIntern) elIntern.textContent = interns;
  if (elActiveTasks) elActiveTasks.textContent = activeTasks;
  if (elAvgProgress) elAvgProgress.textContent = avgProgress + '%';
  if (elEndingSoon) elEndingSoon.textContent = internsEndingSoon;

  // Filter tab counts
  const countAll = document.getElementById('count-filter-all');
  const countEmp = document.getElementById('count-filter-emp');
  const countIntern = document.getElementById('count-filter-intern');
  const countReview = document.getElementById('count-filter-review');

  if (countAll) countAll.textContent = totalCount;
  if (countEmp) countEmp.textContent = employees;
  if (countIntern) countIntern.textContent = interns;
  if (countReview) countReview.textContent = inReviewTasks;
}

function renderWatchBanner() {
  const banner = document.getElementById('intern-watch-banner');
  const textEl = document.getElementById('intern-watch-text');
  if (!banner || !textEl) return;

  const expiringInterns = workforce.filter(m => {
    if (m.type !== 'intern' || !m.endDate) return false;
    const dur = calculateDurationInfo(m);
    return dur.isExpiringSoon;
  });

  if (expiringInterns.length > 0) {
    banner.style.display = 'flex';
    const names = expiringInterns.map(i => `${i.name} (${calculateDurationInfo(i).sub})`).join(', ');
    textEl.innerHTML = `<strong>Action Required:</strong> ${expiringInterns.length} internship${expiringInterns.length > 1 ? 's' : ''} concluding soon: <em>${names}</em>. Review final project deliverables or transition to full-time.`;
  } else {
    banner.style.display = 'none';
  }
}

function renderTable() {
  const tbody = document.getElementById('portal-table-body');
  if (!tbody) return;

  let filtered = workforce.filter(m => {
    // Category filter
    if (currentFilter === 'employee' && m.type !== 'employee') return false;
    if (currentFilter === 'intern' && m.type !== 'intern') return false;
    if (currentFilter === 'review' && (!m.task || m.task.status !== 'in-review')) return false;

    // Search query filter
    if (searchQuery) {
      const matchName = m.name.toLowerCase().includes(searchQuery);
      const matchRole = m.role.toLowerCase().includes(searchQuery);
      const matchDiscipline = m.discipline.toLowerCase().includes(searchQuery);
      const matchTask = m.task && m.task.title.toLowerCase().includes(searchQuery);
      if (!matchName && !matchRole && !matchDiscipline && !matchTask) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 48px; color: var(--text-dim); font-family: var(--font-mono);">
          No personnel records matched your filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(member => {
    const initials = member.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    const isIntern = member.type === 'intern';
    const duration = calculateDurationInfo(member);
    const task = member.task || { title: 'No active task', priority: 'normal', progress: 0, deadline: '', status: 'on-track' };
    const course = member.pythonCourse || { progress: 0, completedModules: [], totalModules: 8, avgQuiz: 0 };

    const statusClass = 
      task.status === 'in-review' ? 'status-in-review' :
      task.status === 'blocked' ? 'status-blocked' :
      task.status === 'completed' ? 'status-completed' : 'status-on-track';

    const statusLabel = 
      task.status === 'in-review' ? 'In Review' :
      task.status === 'blocked' ? 'Blocked' :
      task.status === 'completed' ? 'Completed' : 'On Track';

    const priorityClass = 'priority-' + (task.priority || 'normal');

    return `
      <tr data-id="${member.id}">
        <!-- Col 1: Personnel -->
        <td>
          <div class="personnel-cell">
            <div class="personnel-avatar">
              ${initials}
              <span class="${isIntern ? 'avatar-dot-intern' : 'avatar-dot-employee'}"></span>
            </div>
            <div class="personnel-name-col">
              <span class="personnel-name">
                ${escapeHtml(member.name)}
                <span class="badge-role-tag ${isIntern ? 'badge-intern' : 'badge-employee'}">
                  ${isIntern ? 'INTERN' : 'EMPLOYEE'}
                </span>
                ${isIntern && member.internId ? `<code style="font-family: var(--font-mono); font-size: 0.65rem; color: var(--accent-amber); background: var(--accent-amber-subtle); padding: 1px 5px; border-radius: 2px; border: 1px solid var(--accent-amber-border);">${escapeHtml(member.internId)}</code>` : ''}
              </span>
              <span class="personnel-role-line">${escapeHtml(member.role)} &bull; <span style="color: var(--text-dim);">${escapeHtml(member.discipline)}</span></span>
              <span style="font-size: 0.72rem; color: var(--text-dim); font-family: var(--font-mono);">Mentor: ${escapeHtml(member.mentorId?member.mentor:'Unassigned')}</span>
            </div>
          </div>
        </td>

        <!-- Col 2: Duration / Tenure & Python Academy -->
        <td>
          <div class="duration-cell-wrap">
            <div class="duration-primary-text">
              <span>${duration.label}</span>
              ${isIntern && duration.daysLeft !== null ? `<span style="color: ${duration.isExpiringSoon ? 'var(--accent-amber)' : 'var(--text-dim)'}; font-family: var(--font-mono); font-size: 0.72rem;">${duration.sub}</span>` : ''}
            </div>
            <div class="duration-bar-bg">
              <div class="duration-bar-fill ${isIntern ? 'fill-intern' : 'fill-employee'}" style="width: ${duration.pct}%;"></div>
            </div>
            <div class="duration-sub-info">
              ${isIntern ? `End: ${member.endDate || 'Ongoing'}` : duration.sub}
            </div>

            ${isIntern ? `
              <div class="intern-tracks-stack">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
                  <span style="font-family: var(--font-mono); font-size: 0.68rem; color: var(--text-dim); text-transform: uppercase;">Academy Tracks</span>
                  <button class="action-btn-mini" style="padding: 1px 6px; font-size: 0.65rem;" onclick="openCourseStats('${member.id}')">Scorecard &nearr;</button>
                </div>
                ${renderInternTrackBars(member)}
              </div>
            ` : ''}
          </div>
        </td>

        <!-- Col 3: Work Assignment & Progress -->
        <td>
          <div class="work-assignment-wrap">
            <div class="work-title-row">
              <span class="work-task-title">${escapeHtml(task.title)}</span>
              <span class="priority-tag ${priorityClass}">${task.priority}</span>
            </div>
            <div class="work-progress-row">
              <div class="work-progress-bar-bg">
                <div class="work-progress-bar-fill" style="width: ${task.progress}%;"></div>
              </div>
              <span class="work-progress-val">${task.progress}%</span>
            </div>
            <div class="work-meta-deadline">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              <span>${task.deadline ? 'Due ' + task.deadline : 'Flexible Sprint'}</span>
              ${task.notes ? `&bull; <span style="color: var(--text-muted); text-overflow: ellipsis; overflow: hidden; white-space: nowrap; max-width: 170px;" title="${escapeHtml(task.notes)}">${escapeHtml(task.notes)}</span>` : ''}
            </div>
          </div>
        </td>

        <!-- Col 4: Status -->
        <td>
          <span class="status-pill-badge ${statusClass}">
            <span class="status-dot-active" style="width: 5px; height: 5px; background: currentColor;"></span>
            ${statusLabel}
          </span>
        </td>

        <!-- Col 5: Actions -->
        <td>
          <div class="table-actions-cell">
            <button class="action-btn-mini" onclick="openMentorDialog('${member.id}')">${member.mentorId?'Change mentor':'Assign mentor'}</button>
            <button class="action-btn-mini" onclick="openPersonnelDocument('${member.id}','offer')">Offer letter</button>
            ${isIntern ? `<button class="action-btn-mini" onclick="openPersonnelDocument('${member.id}','internship')">Certificate</button>` : ''}
            <button class="action-btn-mini action-btn-assign" onclick="openAssignModal('${member.id}')" title="Assign new task or modify current work">
              Assign Work
            </button>
            <button class="action-btn-mini" onclick="openProgressModal('${member.id}')" title="Update progress % and status notes">
              Update %
            </button>
            ${isIntern ? `
              <button class="action-btn-mini" onclick="openCourseStats('${member.id}')" title="View Intern Academy Tracks Scorecard">
                Academy
              </button>
            ` : ''}
            <button class="action-btn-mini" onclick="deleteMember('${member.id}')" title="Archive personnel" style="color: var(--accent-rose);">
              &times;
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* --------------------------------------------------------------------------
   7. Modal Triggers & CRUD Operations
   -------------------------------------------------------------------------- */
window.openAssignModal = function(id) {
  const member = workforce.find(m => m.id === id);
  if (!member) return;

  const modal = document.getElementById('modal-assign-work');
  document.getElementById('assign-staff-id').value = member.id;
  document.getElementById('assign-target-name').textContent = member.name + ' (' + (member.type === 'intern' ? 'Intern' : 'Employee') + ')';

  if (member.task) {
    document.getElementById('assign-task-title').value = member.task.title || '';
    document.getElementById('assign-priority').value = member.task.priority || 'normal';
    document.getElementById('assign-progress').value = member.task.progress || 0;
    document.getElementById('assign-deadline').value = member.task.deadline || '';
    document.getElementById('assign-status').value = member.task.status || 'on-track';
    document.getElementById('assign-notes').value = member.task.notes || '';
  }

  openModal(modal);
};

window.openProgressModal = function(id) {
  const member = workforce.find(m => m.id === id);
  if (!member) return;

  const modal = document.getElementById('modal-update-progress');
  document.getElementById('update-staff-id').value = member.id;
  document.getElementById('update-target-name').textContent = member.name;
  document.getElementById('update-task-label').textContent = member.task ? member.task.title : 'General Assignment';

  const currentProg = member.task ? member.task.progress : 0;
  const slider = document.getElementById('update-progress-slider');
  slider.value = currentProg;
  document.getElementById('slider-val-badge').textContent = currentProg + '%';

  document.getElementById('update-status').value = member.task ? member.task.status : 'on-track';
  document.getElementById('update-note').value = member.task ? (member.task.notes || '') : '';
  document.getElementById('update-task-history').textContent = (member.taskHistory || [])
    .map(entry => `${entry.at || ''} — ${entry.title || 'Task'} (${entry.progress || 0}%, ${entry.status || ''})\n${entry.notes || ''}`)
    .join('\n\n') || 'No previous updates.';

  openModal(modal);
};

window.deleteMember = async function(id) {
  const member = workforce.find(m => m.id === id);
  if (!member) return;

  if (confirm(`Are you sure you want to archive ${member.name}? Access will be disabled and the record can be restored in Management Workspace.`)) {
    try {
      await portalApi(`/api/staff/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await saveDatabase();
      showToast(`Archived ${member.name}.`);
    } catch (error) { alert(`Could not remove person: ${error.message}`); }
  }
};

function renderInternTrackBars(member) {
  const courses = member.academyCourses || {};
  const entries = Object.entries(courses);

  if (entries.length === 0) {
    if (member.pythonCourse) {
      const pc = member.pythonCourse;
      return `
        <div class="intern-track-chip" onclick="openCourseStats('${member.id}', 'python-core')" style="cursor: pointer;">
          <span style="color: var(--accent-emerald);">Python Core</span>
          <span style="color: var(--text-white); font-weight: 600;">${pc.progress}% <span style="color: var(--text-dim); font-size: 0.65rem;">[${pc.completedModules.length}/8]</span></span>
        </div>
      `;
    }
    return `<span style="font-size: 0.72rem; color: var(--text-dim); font-family: var(--font-mono);">No active enrollments</span>`;
  }

  return entries.map(([courseId, data]) => {
    const meta = TRACK_CATALOG[courseId] || { shortName: courseId, totalModules: 6 };
    const pct = data.progress || 0;
    const completed = (data.completedModules || []).length;
    const total = data.totalModules || meta.totalModules || 6;
    return `
      <div class="intern-track-chip" onclick="openCourseStats('${member.id}', '${courseId}')" style="cursor: pointer;" title="Open ${meta.shortName} Scorecard">
        <span style="color: var(--text-white);">${meta.shortName}</span>
        <span style="color: ${pct >= 75 ? 'var(--accent-emerald)' : 'var(--text-white)'}; font-weight: 600;">
          ${pct}% <span style="color: var(--text-dim); font-size: 0.65rem;">[${completed}/${total}]</span>
        </span>
      </div>
    `;
  }).join('');
}

window.openCourseStats = function(id, preferredTrackId) {
  const member = workforce.find(m => m.id === id);
  if (!member) return;

  const modal = document.getElementById('modal-intern-course-stats');
  if (!modal) return;

  document.getElementById('course-intern-name').textContent = `${member.name} (${member.internId || 'INTERN'})`;

  // Get courses enrolled
  let courses = member.academyCourses || {};
  if (Object.keys(courses).length === 0 && member.pythonCourse) {
    courses = { 'python-core': member.pythonCourse };
  }

  const trackKeys = Object.keys(courses);
  let activeTrack = preferredTrackId && courses[preferredTrackId] ? preferredTrackId : (trackKeys[0] || 'python-core');

  function renderTrackDetails(trackId) {
    activeTrack = trackId;
    const meta = TRACK_CATALOG[trackId] || { title: trackId, shortName: trackId, modules: [], totalModules: 6 };
    const courseData = courses[trackId] || { progress: 0, completedModules: [], totalModules: meta.totalModules, quizScores: {} };

    // Update Tabs
    const tabsContainer = document.getElementById('scorecard-track-tabs');
    if (tabsContainer) {
      tabsContainer.innerHTML = trackKeys.map(k => {
        const kMeta = TRACK_CATALOG[k] || { shortName: k };
        const kData = courses[k] || { progress: 0 };
        const isActive = k === activeTrack;
        return `
          <button type="button" class="modal-track-tab-btn ${isActive ? 'active' : ''}" onclick="window.__switchScorecardTrack('${id}', '${k}')">
            ${kMeta.shortName} (${kData.progress}%)
          </button>
        `;
      }).join('');
    }

    // Stats Counter
    const completedCount = (courseData.completedModules || []).length;
    const totalCount = meta.totalModules || (meta.modules ? meta.modules.length : 6);
    document.getElementById('course-stat-pct').textContent = `${courseData.progress || 0}%`;
    document.getElementById('course-stat-modules').textContent = `${completedCount} / ${totalCount}`;

    const headingEl = document.getElementById('course-breakdown-heading');
    if (headingEl) {
      headingEl.textContent = `${meta.title} (${totalCount} Modules):`;
    }

    const directLink = document.getElementById('scorecard-direct-link');
    if (directLink) {
      directLink.href = `intern-course.html?track=${activeTrack}`;
    }

    // Checklist
    const checklistEl = document.getElementById('course-modules-checklist');
    if (checklistEl) {
      checklistEl.innerHTML = meta.modules.map((name, idx) => {
        const modId = idx + 1;
        const isDone = (courseData.completedModules || []).includes(modId);
        return `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: rgba(255,255,255,0.02); border: 1px solid var(--border-hairline); border-radius: var(--radius-xs); font-size: 0.82rem;">
            <span style="color: ${isDone ? 'var(--text-white)' : 'var(--text-dim)'};">${modId}. ${name}</span>
            <span style="font-family: var(--font-mono); font-size: 0.72rem; color: ${isDone ? 'var(--accent-emerald)' : 'var(--text-dim)'}; font-weight: 600;">
              ${isDone ? '&#10003; COMPLETED' : 'PENDING'}
            </span>
          </div>
        `;
      }).join('');
    }
  }

  window.__switchScorecardTrack = function(memberId, trackId) {
    renderTrackDetails(trackId);
  };

  renderTrackDetails(activeTrack);
  const bodyEl = modal.querySelector('.portal-modal-body');
  if (bodyEl) bodyEl.scrollTop = 0;
  openModal(modal);
};

/* --------------------------------------------------------------------------
   8. Data Portability (Export JSON)
   -------------------------------------------------------------------------- */
function exportDatabase() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(workforce, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `elvora-workforce-backup-${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast('Workforce database exported as JSON.');
}

/* --------------------------------------------------------------------------
   9. Toast System & Helpers
   -------------------------------------------------------------------------- */
function showToast(message) {
  let toast = document.getElementById('portal-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'portal-toast';
    toast.className = 'portal-toast';
    document.body.appendChild(toast);
  }

  toast.innerHTML = `
    <span class="status-dot-active"></span>
    <span>${escapeHtml(message)}</span>
  `;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
