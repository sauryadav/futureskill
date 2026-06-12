/* Student Portal — Learn with Binary Battle */

let currentStudent = null;
let studentCharts = {};
let quizTimer = null;
let activeQuiz = null;

const PANEL_TITLES = {
  home: 'Dashboard Home',
  courses: 'My Courses',
  catalog: 'Course Catalog',
  lectures: 'Video Lectures',
  assignments: 'Assignments',
  quizzes: 'Quizzes & Tests',
  timetable: 'Timetable / Schedule',
  materials: 'Study Material',
  leaderboard: 'Leaderboard',
  progress: 'My Progress',
  profile: 'Profile'
};

document.addEventListener('DOMContentLoaded', async () => {
  await lwbReady();
  initAuth();
  initSidebar();
  checkSession();
});

function switchAuthTab(tabName) {
  document.querySelectorAll('.auth-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tabName);
  });
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  const form = document.getElementById(`${tabName}-form`);
  if (form) form.classList.add('active');
}

function applyAuthModeFromUrl() {
  const mode = new URLSearchParams(window.location.search).get('mode');
  if (mode === 'login') switchAuthTab('login');
  else switchAuthTab('register');
}

function initAuth() {
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => switchAuthTab(tab.dataset.tab));
  });

  document.querySelectorAll('.auth-switch-link').forEach(btn => {
    btn.addEventListener('click', () => switchAuthTab(btn.dataset.goTab));
  });

  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('register-form').addEventListener('submit', handleRegister);
  document.getElementById('reg-resend-otp')?.addEventListener('click', async () => {
    const email = document.getElementById('reg-email').value.trim();
    const name = document.getElementById('reg-name').value.trim();
    const password = document.getElementById('reg-password').value;
    const course = document.getElementById('reg-course').value;
    const year = document.getElementById('reg-year').value;
    if (!validateEmail(email) || !name || !password || !course || !year) {
      showToast('Fill all fields before resending OTP', 'error');
      return;
    }
    try {
      const result = await sendSignupOtp('reg', {
        fullName: name,
        email,
        password,
        branch: course,
        year,
        photo: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`
      });
      const otpStep = document.getElementById('reg-otp-step');
      if (otpStep) otpStep.hidden = false;
      if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
      else showToast('Verification code resent to your email', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend verification code', 'error');
    }
  });
  document.getElementById('logout-btn').addEventListener('click', logout);

  if (!getSessionStore(STORAGE_KEYS.currentStudent)) applyAuthModeFromUrl();
}

function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  document.getElementById('menu-toggle').addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('show');
  });
  overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
  });

  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => switchPanel(item.dataset.panel));
  });

  document.getElementById('notif-bell').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('notif-dropdown').classList.toggle('show');
  });
  document.addEventListener('click', () => {
    document.getElementById('notif-dropdown').classList.remove('show');
  });
}

function checkSession() {
  currentStudent = getSessionStore(STORAGE_KEYS.currentStudent);
  if (currentStudent) {
    const students = getStore(STORAGE_KEYS.students) || [];
    const fresh = students.find(s => s.id === currentStudent.id);
    if (fresh) currentStudent = fresh;
    setSessionStore(STORAGE_KEYS.currentStudent, currentStudent);
    showDashboard();
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  clearErrors(['login-email-err', 'login-password-err']);

  if (!validateEmail(email)) {
    showFieldError('login-email-err', 'Invalid email format');
    return;
  }
  if (!password) {
    showFieldError('login-password-err', 'Password required');
    return;
  }

  if (LWB_USE_API) {
    try {
      currentStudent = await lwbApiLogin(email, password);
      setSessionStore(STORAGE_KEYS.currentStudent, currentStudent);
      showToast('Login successful!', 'success');
      showDashboard();
    } catch (err) {
      showToast(err.message || 'Invalid email or password', 'error');
    }
    return;
  }

  const students = getStore(STORAGE_KEYS.students) || [];
  const found = students.find(s => s.email?.trim().toLowerCase() === email && s.password === password);
  if (!found) {
    showToast('Invalid email or password', 'error');
    return;
  }
  currentStudent = found;
  setSessionStore(STORAGE_KEYS.currentStudent, found);
  showToast('Login successful!', 'success');
  showDashboard();
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;
  const course = document.getElementById('reg-course').value;
  const year = document.getElementById('reg-year').value;
  const otpInput = document.getElementById('reg-otp');
  const otpStep = document.getElementById('reg-otp-step');
  const otpValue = otpInput?.value.trim();

  const payload = {
    fullName: name,
    email,
    password,
    branch: course,
    year,
    photo: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`
  };

  if (otpStep && !otpStep.hidden) {
    if (!otpValue || otpValue.length !== 6) { showToast('Enter a 6-digit verification code', 'error'); return; }
    try {
      await verifySignupOtp('reg', email, otpValue, payload);
      toggleSignupOtpStep('reg', false);
      if (!LWB_USE_API) {
        const students = getStore(STORAGE_KEYS.students) || [];
        if (students.some(s => s.email?.trim().toLowerCase() === email)) {
          showToast('Email already registered', 'error');
          return;
        }
        students.push({
          id: generateId('stu'),
          fullName: name,
          email: email.trim().toLowerCase(),
          studentId: `STU-${Date.now().toString(36).toUpperCase().slice(-6)}`,
          password,
          course,
          year,
          bio: '',
          photo: payload.photo,
          enrolledCourses: [],
          grades: {},
          attendance: 100,
          badges: ['🆕 New Recruit']
        });
        setStore(STORAGE_KEYS.students, students);
      }
      showToast('Sign up successful! Please login.', 'success');
      document.getElementById('register-form').reset();
      document.getElementById('login-email').value = email;
      document.getElementById('login-password').value = '';
      switchAuthTab('login');
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
    return;
  }

  if (!name || name.length < 2) { showToast('Enter valid full name', 'error'); return; }
  if (!validateEmail(email)) { showToast('Invalid email', 'error'); return; }
  if (password.length < 6) { showToast('Password must be 6+ characters', 'error'); return; }
  if (!course || !year) { showToast('Fill all fields', 'error'); return; }

  try {
    const result = await sendSignupOtp('reg', payload);
    toggleSignupOtpStep('reg', true);
    if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
    else showToast('Verification code sent to your email', 'success');
  } catch (err) {
    showToast(err.message || 'Could not send verification code', 'error');
  }
}

function showDashboard() {
  document.getElementById('auth-section').style.display = 'none';
  document.getElementById('dashboard').classList.add('active');
  updateNotifications();
  switchPanel('home');
}

function logout() {
  setSessionStore(STORAGE_KEYS.currentStudent, null);
  currentStudent = null;
  location.reload();
}

function switchPanel(panel) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.panel === panel));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`panel-${panel}`).classList.add('active');
  document.getElementById('panel-title').textContent = PANEL_TITLES[panel] || panel;
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('show');

  const renderers = {
    home: renderHome,
    courses: renderCourses,
    catalog: renderCatalog,
    lectures: renderLectures,
    assignments: renderAssignments,
    quizzes: renderQuizzes,
    timetable: renderTimetable,
    materials: renderMaterials,
    leaderboard: renderLeaderboard,
    progress: renderProgress,
    profile: renderProfile
  };
  if (renderers[panel]) renderers[panel]();
}

function getEnrolledCourses() {
  const all = getStore(STORAGE_KEYS.courses) || [];
  const ids = currentStudent.enrolledCourses || [];
  return all.filter(c => ids.includes(c.id));
}

function getStudentAssignments() {
  const all = getStore(STORAGE_KEYS.assignments) || [];
  const enrolled = currentStudent.enrolledCourses || [];
  const subs = getStore(STORAGE_KEYS.submissions) || [];
  return all.filter(a => enrolled.includes(a.courseId)).map(a => {
    const sub = subs.find(s => s.assignmentId === a.id && s.studentId === currentStudent.id);
    let status = a.status || 'pending';
    if (sub) status = sub.graded ? 'graded' : 'submitted';
    if (status === 'pending' && daysUntil(a.dueDate) < 0) status = 'overdue';
    return { ...a, status, submission: sub };
  });
}

function renderHome() {
  const courses = getEnrolledCourses();
  const assignments = getStudentAssignments().filter(a => a.status === 'pending' || a.status === 'overdue');
  const avgProgress = courses.length
    ? Math.round(courses.reduce((s, c) => s + (c.progress || 0), 0) / courses.length)
    : 0;

  document.getElementById('panel-home').innerHTML = `
    <div class="welcome-banner">
      <h2>Welcome back, ${currentStudent.fullName}!</h2>
      <p>// ${currentStudent.course} · ${currentStudent.year} · ID: ${currentStudent.studentId}</p>
    </div>
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-value">${courses.length}</div><div class="stat-label">Enrolled Courses</div></div>
      <div class="stat-card"><div class="stat-value">${avgProgress}%</div><div class="stat-label">Avg Progress</div></div>
      <div class="stat-card"><div class="stat-value">${assignments.length}</div><div class="stat-label">Pending Tasks</div></div>
      <div class="stat-card"><div class="stat-value">${currentStudent.attendance || 94}%</div><div class="stat-label">Attendance</div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h3 class="panel-heading" style="margin-bottom:1rem;border:none;padding:0;">Upcoming Deadlines</h3>
        ${assignments.length ? assignments.slice(0, 4).map(a => `
          <div style="padding:0.5rem 0;border-bottom:1px solid rgba(255,255,255,0.05);">
            <strong style="color:var(--neon-green);">${a.title}</strong>
            <div style="font-size:0.75rem;color:var(--text-muted);">Due: ${formatDate(a.dueDate)} · ${daysUntil(a.dueDate)} days left</div>
          </div>
        `).join('') : '<p class="empty-state" style="padding:1rem;">No pending deadlines</p>'}
      </div>
      <div class="card card-blue">
        <h3 class="panel-heading" style="margin-bottom:1rem;border:none;padding:0;">Quick Links</h3>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <button class="btn btn-green btn-sm" onclick="switchPanel('lectures')">📹 Lectures</button>
          <button class="btn btn-blue btn-sm" onclick="switchPanel('quizzes')">📋 Quizzes</button>
          <button class="btn btn-green btn-sm" onclick="switchPanel('assignments')">📝 Assignments</button>
          <button class="btn btn-blue btn-sm" onclick="switchPanel('catalog')">🔍 Catalog</button>
        </div>
      </div>
    </div>`;
  animateProgressBars();
}

function renderCourses() {
  const courses = getEnrolledCourses().map(c => ({
    ...c,
    teacherName: normalizeTeacherName(c.teacherName)
  }));
  document.getElementById('panel-courses').innerHTML = `
    <h2 class="panel-heading">My Enrolled Courses</h2>
    <div class="grid-3" id="courses-grid">
      ${courses.length ? courses.map(c => `
        <div class="card course-card">
          <img src="${c.thumbnail}" alt="${c.title}">
          <div class="course-card-body">
            <h3>${c.title}</h3>
            <div class="teacher">👨‍🏫 ${c.teacherName}</div>
            <div style="font-size:0.75rem;margin-bottom:0.25rem;">Progress: ${c.progress || 0}%</div>
            <div class="progress-bar-wrap"><div class="progress-bar" data-progress="${c.progress || 0}"></div></div>
          </div>
        </div>
      `).join('') : '<p class="empty-state">No courses enrolled. Browse the catalog!</p>'}
    </div>`;
  animateProgressBars();
}

function renderCatalog() {
  const all = sortCatalogCourses(getStore(STORAGE_KEYS.courses) || []).map(c => ({
    ...c,
    teacherName: normalizeTeacherName(c.teacherName)
  }));
  const enrolled = currentStudent.enrolledCourses || [];
  document.getElementById('panel-catalog').innerHTML = `
    <h2 class="panel-heading">Course Catalog</h2>
    <div class="search-bar">
      <input type="text" id="catalog-search" placeholder="Search courses...">
      <select id="catalog-filter">
        <option value="">All Subjects</option>
        ${[...new Set(all.map(c => c.category))].map(cat => `<option value="${cat}">${cat}</option>`).join('')}
      </select>
      <select id="catalog-teacher">
        <option value="">All Teachers</option>
        ${[...new Set(all.map(c => c.teacherName))].map(t => `<option value="${t}">${t}</option>`).join('')}
      </select>
    </div>
    <div class="grid-3" id="catalog-grid">${renderCatalogCards(all, enrolled)}</div>`;

  const filter = () => {
    const q = document.getElementById('catalog-search').value.toLowerCase();
    const cat = document.getElementById('catalog-filter').value;
    const teacher = document.getElementById('catalog-teacher').value;
    const filtered = all.filter(c => {
      const matchQ = !q || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
      const matchCat = !cat || c.category === cat;
      const matchTeacher = !teacher || c.teacherName === teacher;
      return matchQ && matchCat && matchTeacher;
    });
    document.getElementById('catalog-grid').innerHTML = renderCatalogCards(filtered, enrolled);
    bindEnrollButtons();
  };
  document.getElementById('catalog-search').addEventListener('input', filter);
  document.getElementById('catalog-filter').addEventListener('change', filter);
  document.getElementById('catalog-teacher').addEventListener('change', filter);
  bindEnrollButtons();
}

function renderCatalogCards(courses, enrolled) {
  return courses.map(c => `
    <div class="card course-card">
      <img src="${c.thumbnail}" alt="${c.title}">
      <div class="course-card-body">
        <h3>${c.title}</h3>
        <div class="teacher">${c.category} · ${c.teacherName}</div>
        <p style="font-size:0.75rem;color:var(--text-muted);margin-bottom:0.75rem;">${c.description.slice(0, 80)}...</p>
        ${enrolled.includes(c.id)
          ? '<span class="badge badge-graded">Enrolled</span>'
          : `<button class="btn btn-green btn-sm enroll-btn" data-id="${c.id}">Enroll</button>`}
      </div>
    </div>
  `).join('');
}

function bindEnrollButtons() {
  document.querySelectorAll('.enroll-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      if (!currentStudent.enrolledCourses) currentStudent.enrolledCourses = [];
      if (!currentStudent.enrolledCourses.includes(id)) {
        currentStudent.enrolledCourses.push(id);
        const students = getStore(STORAGE_KEYS.students) || [];
        const idx = students.findIndex(s => s.id === currentStudent.id);
        if (idx >= 0) students[idx] = currentStudent;
        setStore(STORAGE_KEYS.students, students);
        setSessionStore(STORAGE_KEYS.currentStudent, currentStudent);
        const enrollments = getStore(STORAGE_KEYS.enrollments) || [];
        enrollments.push({ studentId: currentStudent.id, courseId: id });
        setStore(STORAGE_KEYS.enrollments, enrollments);
        showToast('Enrolled successfully!', 'success');
        renderCatalog();
      }
    });
  });
}

function renderLectures() {
  const courses = getEnrolledCourses();
  if (!courses.length) {
    document.getElementById('panel-lectures').innerHTML = '<p class="empty-state">Enroll in a course to access lectures.</p>';
    return;
  }
  const first = courses[0];
  const lectures = first.lectures || [];

  document.getElementById('panel-lectures').innerHTML = `
    <h2 class="panel-heading">Video Lectures</h2>
    <select id="lecture-course-select" style="margin-bottom:1rem;padding:0.65rem;background:#111;border:1px solid rgba(0,255,136,0.3);color:#fff;font-family:var(--font-mono);width:100%;max-width:400px;">
      ${courses.map(c => `<option value="${c.id}">${c.title}</option>`).join('')}
    </select>
    <div class="grid-2">
      <div>
        <div class="video-container" id="video-player">
          ${renderLecturePlayer(lectures[0])}
        </div>
      </div>
      <div>
        <h3 style="color:var(--neon-blue);margin-bottom:0.75rem;font-size:0.9rem;">Lecture List</h3>
        <ul class="lecture-list lecture-list--student" id="lecture-list">
          ${renderLectureListItems(lectures, first.id)}
        </ul>
      </div>
    </div>

    <!-- Admin Delete Modal -->
    <div id="admin-delete-modal" style="display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(6px);align-items:center;justify-content:center;">
      <div style="background:linear-gradient(135deg,#0f172a,#1e293b);border:1px solid rgba(239,68,68,0.5);border-radius:16px;padding:2rem;max-width:420px;width:90%;box-shadow:0 25px 60px rgba(0,0,0,0.8);">
        <div style="display:flex;align-items:center;gap:0.75rem;margin-bottom:1.25rem;">
          <span style="font-size:1.5rem;">🔐</span>
          <h3 style="margin:0;color:#f87171;font-size:1.1rem;">Admin Verification Required</h3>
        </div>
        <p style="color:#94a3b8;font-size:0.85rem;margin-bottom:1.25rem;">Yeh video delete karne ke liye admin password daalna zaruri hai. Sirf admin is action ko perform kar sakta hai.</p>
        <div style="margin-bottom:1rem;">
          <label style="display:block;font-size:0.8rem;color:#94a3b8;margin-bottom:0.4rem;">Admin Password</label>
          <input type="password" id="admin-del-password" placeholder="Enter admin password"
            style="width:100%;padding:0.7rem 1rem;background:#0f172a;border:1px solid rgba(239,68,68,0.4);border-radius:8px;color:#fff;font-size:0.9rem;outline:none;box-sizing:border-box;"
            autocomplete="off">
        </div>
        <div style="display:flex;gap:0.75rem;">
          <button id="admin-del-confirm" style="flex:1;padding:0.7rem;background:#ef4444;border:none;border-radius:8px;color:#fff;font-weight:700;cursor:pointer;font-size:0.9rem;">Delete Video</button>
          <button id="admin-del-cancel" style="flex:1;padding:0.7rem;background:#334155;border:none;border-radius:8px;color:#94a3b8;font-weight:700;cursor:pointer;font-size:0.9rem;">Cancel</button>
        </div>
        <p id="admin-del-error" style="color:#f87171;font-size:0.8rem;margin-top:0.75rem;display:none;">❌ Galat admin password! Access denied.</p>
      </div>
    </div>`;

  // Show modal as flex when needed
  const modal = document.getElementById('admin-delete-modal');
  let pendingDeleteCourseId = null;
  let pendingDeleteLecId = null;
  let pendingDeleteLecIndex = null;

  function openAdminDeleteModal(courseId, lecId, lecIndex) {
    pendingDeleteCourseId = courseId;
    pendingDeleteLecId = lecId;
    pendingDeleteLecIndex = lecIndex;
    document.getElementById('admin-del-password').value = '';
    document.getElementById('admin-del-error').style.display = 'none';
    modal.style.display = 'flex';
    setTimeout(() => document.getElementById('admin-del-password').focus(), 100);
  }

  function closeAdminDeleteModal() {
    modal.style.display = 'none';
    pendingDeleteCourseId = null;
    pendingDeleteLecId = null;
    pendingDeleteLecIndex = null;
  }

  document.getElementById('admin-del-cancel').addEventListener('click', closeAdminDeleteModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeAdminDeleteModal(); });

  document.getElementById('admin-del-confirm').addEventListener('click', () => {
    const enteredPassword = document.getElementById('admin-del-password').value;
    if (!validateAdminPassword(enteredPassword)) {
      document.getElementById('admin-del-error').style.display = 'block';
      document.getElementById('admin-del-password').style.borderColor = 'rgba(239,68,68,0.8)';
      return;
    }
    // Password correct — perform deletion
    const allCourses = getStore(STORAGE_KEYS.courses) || [];
    const course = allCourses.find(c => c.id === pendingDeleteCourseId);
    if (course?.lectures?.length) {
      const lecId = pendingDeleteLecId;
      const lecIdx = pendingDeleteLecIndex;
      course.lectures = course.lectures.filter((le, i) => {
        if (lecId) return le.id !== lecId;
        return i !== lecIdx;
      });
      setStore(STORAGE_KEYS.courses, allCourses);
      showToast('✅ Video successfully deleted by admin!', 'success');
    }
    closeAdminDeleteModal();
    renderLectures();
  });

  // Enter key confirms
  document.getElementById('admin-del-password').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('admin-del-confirm').click();
  });

  // Bind course selector
  document.getElementById('lecture-course-select').addEventListener('change', (e) => {
    const course = courses.find(c => c.id === e.target.value);
    const lecs = course?.lectures || [];
    document.getElementById('video-player').innerHTML = lecs.length
      ? renderLecturePlayer(lecs[0])
      : '<p style="padding:2rem;text-align:center;">No lectures yet</p>';
    document.getElementById('lecture-list').innerHTML = renderLectureListItems(lecs, e.target.value);
    bindLectureClicks(lecs);
    bindAdminDeleteButtons(openAdminDeleteModal);
  });

  bindLectureClicks(lectures);
  bindAdminDeleteButtons(openAdminDeleteModal);
}

function renderLectureListItems(lectures, courseId) {
  if (!lectures || !lectures.length) return '<li>No lectures available</li>';
  return lectures.map((l, i) => {
    const lecId = l.id || '';
    return `<li class="lecture-list-student-item ${i === 0 ? 'active' : ''}" data-index="${i}">
      <span class="lecture-list-title">${l.title}</span>
      <button class="btn-admin-delete-lec" data-course-id="${courseId}" data-lec-id="${lecId}" data-lec-index="${i}"
        title="Admin Only: Delete this video"
        style="flex-shrink:0;padding:4px 10px;font-size:0.72rem;font-weight:700;background:rgba(239,68,68,0.15);color:#f87171;border:1px solid rgba(239,68,68,0.3);border-radius:6px;cursor:pointer;white-space:nowrap;transition:all 0.2s;"
        onmouseover="this.style.background='rgba(239,68,68,0.35)';this.style.borderColor='rgba(239,68,68,0.7)'"
        onmouseout="this.style.background='rgba(239,68,68,0.15)';this.style.borderColor='rgba(239,68,68,0.3)'">🔐 Delete</button>
    </li>`;
  }).join('');
}

function bindAdminDeleteButtons(openAdminDeleteModal) {
  document.querySelectorAll('.btn-admin-delete-lec').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const courseId = btn.dataset.courseId;
      const lecId = btn.dataset.lecId || '';
      const lecIndex = parseInt(btn.dataset.lecIndex, 10);
      openAdminDeleteModal(courseId, lecId, lecIndex);
    });
  });
}

function renderLecturePlayer(lecture) {
  if (!lecture?.url) return '<p style="padding:2rem;text-align:center;">No lectures yet</p>';
  const ytId = parseYouTubeId(lecture.url);
  const watchUrl = getLectureWatchUrl(lecture);
  if (!watchUrl) {
    return '<p style="padding:2rem;text-align:center;">This lecture link is not a valid YouTube video.</p>';
  }
  const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '';
  return `<a class="lecture-open-card" href="${watchUrl}" target="_blank" rel="noopener noreferrer" aria-label="Open ${lecture.title || 'video lecture'} on YouTube">
    ${thumb ? `<img src="${thumb}" alt="">` : ''}
    <span class="lecture-open-overlay">
      <strong>${lecture.title || 'Video lecture'}</strong>
      <span>Open on YouTube</span>
    </span>
  </a>`;
}

function bindLectureClicks(lectures = []) {
  document.querySelectorAll('#lecture-list li').forEach(li => {
    li.addEventListener('click', () => {
      const lecture = lectures[parseInt(li.dataset.index, 10)];
      if (!lecture) return;
      document.querySelectorAll('#lecture-list li').forEach(l => l.classList.remove('active'));
      li.classList.add('active');
      document.getElementById('video-player').innerHTML = renderLecturePlayer(lecture);
      const watchUrl = getLectureWatchUrl(lecture);
      if (watchUrl) window.open(watchUrl, '_blank', 'noopener,noreferrer');
    });
  });
}

function getLectureWatchUrl(lecture) {
  if (!lecture?.url) return '';
  const ytId = parseYouTubeId(lecture.url);
  return ytId ? `https://www.youtube.com/watch?v=${ytId}` : lecture.url;
}

function renderAssignments() {
  const assignments = getStudentAssignments();
  document.getElementById('panel-assignments').innerHTML = `
    <h2 class="panel-heading">Assignments</h2>
    <table class="data-table">
      <thead><tr><th>Title</th><th>Due Date</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>
        ${assignments.length ? assignments.map(a => `
          <tr>
            <td><strong>${a.title}</strong><br><small style="color:var(--text-muted);">${a.description?.slice(0, 50) || ''}...</small></td>
            <td>${formatDate(a.dueDate)}</td>
            <td><span class="badge badge-${a.status}">${a.status}</span></td>
            <td>${a.status === 'pending' || a.status === 'overdue'
              ? `<button class="btn btn-green btn-sm submit-asg" data-id="${a.id}">Submit</button>`
              : a.status === 'graded' ? `<span style="color:var(--neon-green);">${a.submission?.marks || '—'}/100</span>` : '✓ Submitted'}</td>
          </tr>
        `).join('') : '<tr><td colspan="4" class="empty-state">No assignments</td></tr>'}
      </tbody>
    </table>`;

  document.querySelectorAll('.submit-asg').forEach(btn => {
    btn.addEventListener('click', () => {
      const subs = getStore(STORAGE_KEYS.submissions) || [];
      subs.push({
        id: generateId('sub'),
        assignmentId: btn.dataset.id,
        studentId: currentStudent.id,
        studentName: currentStudent.fullName,
        submittedAt: new Date().toISOString(),
        content: 'Submitted via portal',
        graded: false,
        marks: null,
        feedback: ''
      });
      setStore(STORAGE_KEYS.submissions, subs);
      showToast('Assignment submitted!', 'success');
      renderAssignments();
    });
  });
}

function renderQuizzes() {
  const quizzes = (getStore(STORAGE_KEYS.quizzes) || []).filter(q =>
    (currentStudent.enrolledCourses || []).includes(q.courseId)
  );
  document.getElementById('panel-quizzes').innerHTML = `
    <h2 class="panel-heading">Quizzes & Tests</h2>
    <div id="quiz-list">
      ${quizzes.length ? quizzes.map(q => {
        const course = (getStore(STORAGE_KEYS.courses) || []).find(c => c.id === q.courseId);
        const results = (getStore(STORAGE_KEYS.quizResults) || []).filter(r => r.quizId === q.id && r.studentId === currentStudent.id);
        return `<div class="card" style="margin-bottom:1rem;">
          <h3 style="color:var(--neon-green);">${q.title}</h3>
          <p style="font-size:0.8rem;color:var(--text-muted);">${course?.title || ''} · ${q.questions.length} questions · ${Math.floor(q.timeLimit / 60)} min</p>
          ${results.length
            ? `<p style="margin-top:0.5rem;color:var(--neon-blue);">Last score: ${results[results.length - 1].score}%</p>`
            : `<button class="btn btn-blue btn-sm start-quiz" data-id="${q.id}" style="margin-top:0.75rem;">Start Quiz</button>`}
        </div>`;
      }).join('') : '<p class="empty-state">No quizzes available</p>'}
    </div>
    <div id="quiz-active" class="quiz-container" style="display:none;"></div>`;

  document.querySelectorAll('.start-quiz').forEach(btn => {
    btn.addEventListener('click', () => startQuiz(btn.dataset.id));
  });
}

function startQuiz(quizId) {
  const quiz = (getStore(STORAGE_KEYS.quizzes) || []).find(q => q.id === quizId);
  if (!quiz) return;
  activeQuiz = quiz;
  let timeLeft = quiz.timeLimit;
  document.getElementById('quiz-list').style.display = 'none';
  const container = document.getElementById('quiz-active');
  container.style.display = 'block';

  container.innerHTML = `
    <div class="quiz-timer" id="quiz-timer">${formatTime(timeLeft)}</div>
    <form id="quiz-form">
      ${quiz.questions.map((q, i) => `
        <div class="quiz-question" data-q="${i}">
          <h4>Q${i + 1}. ${q.q}</h4>
          ${q.options.map((opt, j) => `
            <label class="quiz-option"><input type="radio" name="q${i}" value="${j}" style="display:none;"> ${opt}</label>
          `).join('')}
        </div>
      `).join('')}
      <button type="submit" class="btn btn-green">Submit Quiz</button>
      <button type="button" class="btn btn-danger btn-sm" id="cancel-quiz" style="margin-left:0.5rem;">Cancel</button>
    </form>`;

  document.querySelectorAll('.quiz-option').forEach(opt => {
    opt.addEventListener('click', () => {
      const radio = opt.querySelector('input');
      opt.closest('.quiz-question').querySelectorAll('.quiz-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      radio.checked = true;
    });
  });

  const timerEl = document.getElementById('quiz-timer');
  quizTimer = setInterval(() => {
    timeLeft--;
    timerEl.textContent = formatTime(timeLeft);
    if (timeLeft <= 30) timerEl.classList.add('danger');
    else if (timeLeft <= 60) timerEl.classList.add('warning');
    if (timeLeft <= 0) {
      clearInterval(quizTimer);
      submitQuiz(true);
    }
  }, 1000);

  document.getElementById('quiz-form').addEventListener('submit', (e) => { e.preventDefault(); submitQuiz(false); });
  document.getElementById('cancel-quiz').addEventListener('click', () => {
    clearInterval(quizTimer);
    container.style.display = 'none';
    document.getElementById('quiz-list').style.display = 'block';
    renderQuizzes();
  });
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function submitQuiz(auto) {
  clearInterval(quizTimer);
  let correct = 0;
  activeQuiz.questions.forEach((q, i) => {
    const selected = document.querySelector(`input[name="q${i}"]:checked`);
    if (selected && parseInt(selected.value) === q.correct) correct++;
  });
  const score = Math.round((correct / activeQuiz.questions.length) * 100);
  const results = getStore(STORAGE_KEYS.quizResults) || [];
  results.push({
    id: generateId('qr'),
    quizId: activeQuiz.id,
    studentId: currentStudent.id,
    score,
    correct,
    total: activeQuiz.questions.length,
    autoSubmitted: auto,
    date: new Date().toISOString()
  });
  setStore(STORAGE_KEYS.quizResults, results);

  document.getElementById('quiz-active').innerHTML = `
    <div class="quiz-score">${auto ? '⏱ Time Up! ' : ''}Score: ${score}%</div>
    <p style="text-align:center;color:var(--text-muted);">${correct}/${activeQuiz.questions.length} correct</p>
    <div style="text-align:center;margin-top:1.5rem;"><button class="btn btn-green" onclick="renderQuizzes();document.getElementById('quiz-active').style.display='none';document.getElementById('quiz-list').style.display='block';">Back to Quizzes</button></div>`;
  showToast(`Quiz ${auto ? 'auto-' : ''}submitted! Score: ${score}%`, 'success');
}

function renderTimetable() {
  const schedule = getStore(STORAGE_KEYS.schedule) || [];
  const enrolled = currentStudent.enrolledCourses || [];
  const mySchedule = schedule.filter(s => enrolled.includes(s.courseId));
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const courses = getStore(STORAGE_KEYS.courses) || [];

  document.getElementById('panel-timetable').innerHTML = `
    <h2 class="panel-heading">Weekly Schedule</h2>
    <div class="timetable">
      ${days.map(day => `
        <div class="timetable-day">
          <h4>${day}</h4>
          ${mySchedule.filter(s => s.day === day).length
            ? mySchedule.filter(s => s.day === day).map(s => {
                const course = courses.find(c => c.id === s.courseId);
                return `<div class="timetable-slot">
                  <div class="slot-course">${course?.title || 'Class'}</div>
                  <div class="slot-meta">${s.time}<br>${s.room}</div>
                </div>`;
              }).join('')
            : '<div class="timetable-slot" style="color:var(--text-muted);">—</div>'}
        </div>
      `).join('')}
    </div>`;
}

function renderMaterials() {
  const materials = (getStore(STORAGE_KEYS.materials) || []).filter(m =>
    (currentStudent.enrolledCourses || []).includes(m.courseId)
  );
  const courses = getStore(STORAGE_KEYS.courses) || [];
  document.getElementById('panel-materials').innerHTML = `
    <h2 class="panel-heading">Study Material</h2>
    <div class="grid-2">
      ${materials.length ? materials.map(m => {
        const course = courses.find(c => c.id === m.courseId);
        return `<div class="card">
          <h3 style="color:var(--neon-green);font-size:0.9rem;">${m.name}</h3>
          <p style="font-size:0.75rem;color:var(--text-muted);">${course?.title} · ${m.type}</p>
          <button class="btn btn-blue btn-sm" style="margin-top:0.75rem;" onclick="showToast('Download started (demo)','success')">⬇ Download</button>
        </div>`;
      }).join('') : '<p class="empty-state">No materials available</p>'}
    </div>`;
}

function renderLeaderboard() {
  const board = getStore('lwb_leaderboard') || [];
  document.getElementById('panel-leaderboard').innerHTML = `
    <h2 class="panel-heading">Leaderboard</h2>
    <div class="card">
      ${board.map((entry, i) => `
        <div class="leaderboard-item">
          <span class="leaderboard-rank">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</span>
          <div>
            <strong>${entry.name}</strong>
            <div style="font-size:0.75rem;margin-top:0.25rem;">${(entry.badges || []).join(' ')}</div>
          </div>
          <span class="leaderboard-score">${entry.score} pts</span>
        </div>
      `).join('')}
    </div>`;
}

function renderProgress() {
  const courses = getEnrolledCourses();
  const grades = currentStudent.grades || {};
  document.getElementById('panel-progress').innerHTML = `
    <h2 class="panel-heading">My Progress</h2>
    <div class="stats-grid" style="margin-bottom:1.5rem;">
      <div class="stat-card"><div class="stat-value">${currentStudent.attendance || 94}%</div><div class="stat-label">Attendance</div></div>
      <div class="stat-card"><div class="stat-value">${Object.values(grades).length ? Math.round(Object.values(grades).reduce((a, b) => a + b, 0) / Object.values(grades).length) : '—'}</div><div class="stat-label">Avg Grade</div></div>
    </div>
    <div class="chart-container"><canvas id="grades-chart"></canvas></div>
    <div class="chart-container"><canvas id="completion-chart"></canvas></div>`;

  setTimeout(() => {
    if (studentCharts.grades) studentCharts.grades.destroy();
    if (studentCharts.completion) studentCharts.completion.destroy();

    const ctx1 = document.getElementById('grades-chart');
    if (ctx1) {
      studentCharts.grades = new Chart(ctx1, {
        type: 'bar',
        data: {
          labels: courses.map(c => c.title.slice(0, 15)),
          datasets: [{
            label: 'Grades',
            data: courses.map(c => grades[c.id] || Math.floor(Math.random() * 20) + 75),
            backgroundColor: 'rgba(99, 102, 241, 0.5)',
            borderColor: '#6366f1',
            borderWidth: 1
          }]
        },
        options: chartOptions('Course Grades')
      });
    }

    const ctx2 = document.getElementById('completion-chart');
    if (ctx2) {
      studentCharts.completion = new Chart(ctx2, {
        type: 'doughnut',
        data: {
          labels: courses.map(c => c.title.slice(0, 12)),
          datasets: [{
            data: courses.map(c => c.progress || 0),
            backgroundColor: ['#6366f1', '#818cf8', '#8b5cf6', '#3b82f6', '#a78bfa', '#60a5fa']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '60%',
          plugins: {
            legend: { labels: { color: '#9ca3af', font: { family: 'Inter' } } },
            title: { display: true, text: 'Course Completion %', color: '#a5b4fc', font: { family: 'Inter', size: 14 } }
          }
        }
      });
    }
  }, 100);
}

function chartOptions(title) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#9ca3af', font: { family: 'Inter' } } },
      title: { display: true, text: title, color: '#a5b4fc', font: { family: 'Inter', size: 14 } }
    },
    scales: {
      x: { ticks: { color: '#9ca3af' }, grid: { color: 'rgba(99,102,241,0.12)' } },
      y: { ticks: { color: '#9ca3af' }, grid: { color: 'rgba(99,102,241,0.12)' } }
    }
  };
}

function renderProfile() {
  document.getElementById('panel-profile').innerHTML = `
    <h2 class="panel-heading">Profile Settings</h2>
    <div class="profile-header">
      <img src="${currentStudent.photo}" alt="Avatar" class="profile-avatar" id="profile-img">
      <div>
        <h2 style="color:var(--neon-green);">${currentStudent.fullName}</h2>
        <p style="color:var(--text-muted);font-size:0.85rem;">${currentStudent.email} · ${currentStudent.studentId}</p>
        <p style="margin-top:0.5rem;">${(currentStudent.badges || []).join(' ')}</p>
      </div>
    </div>
    <form id="profile-form" class="card" style="max-width:500px;">
      <div class="form-group"><label>Full Name</label><input type="text" id="prof-name" value="${currentStudent.fullName}"></div>
      <div class="form-group"><label>Photo URL</label><input type="url" id="prof-photo" value="${currentStudent.photo || ''}"></div>
      <div class="form-group"><label>Bio</label><textarea id="prof-bio" rows="3">${currentStudent.bio || ''}</textarea></div>
      <div class="form-group"><label>New Password</label><input type="password" id="prof-password" placeholder="Leave blank to keep current"></div>
      <button type="submit" class="btn btn-green">Save Changes</button>
    </form>`;

  document.getElementById('profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    currentStudent.fullName = document.getElementById('prof-name').value.trim();
    currentStudent.photo = document.getElementById('prof-photo').value.trim() || currentStudent.photo;
    currentStudent.bio = document.getElementById('prof-bio').value.trim();
    const newPass = document.getElementById('prof-password').value;
    if (newPass && newPass.length >= 6) currentStudent.password = newPass;
    const students = getStore(STORAGE_KEYS.students) || [];
    const idx = students.findIndex(s => s.id === currentStudent.id);
    if (idx >= 0) students[idx] = currentStudent;
    setStore(STORAGE_KEYS.students, students);
    setSessionStore(STORAGE_KEYS.currentStudent, currentStudent);
    showToast('Profile updated!', 'success');
    renderProfile();
  });
}

function updateNotifications() {
  const all = (getStore(STORAGE_KEYS.notifications) || []).filter(n => n.userId === currentStudent.id);
  const unread = all.filter(n => !n.read);
  document.getElementById('notif-badge').textContent = unread.length;
  document.getElementById('notif-dropdown').innerHTML = all.length
    ? all.slice(0, 8).map(n => `
        <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
          ${n.message}
          <div class="notif-date">${formatDate(n.date)}</div>
        </div>
      `).join('')
    : '<div class="notif-item">No notifications</div>';

  document.querySelectorAll('.notif-item[data-id]').forEach(item => {
    item.addEventListener('click', () => {
      const notifs = getStore(STORAGE_KEYS.notifications) || [];
      const n = notifs.find(x => x.id === item.dataset.id);
      if (n) { n.read = true; setStore(STORAGE_KEYS.notifications, notifs); updateNotifications(); }
    });
  });
}

function animateProgressBars() {
  requestAnimationFrame(() => {
    document.querySelectorAll('.progress-bar').forEach(bar => {
      const val = bar.dataset.progress || 0;
      setTimeout(() => { bar.style.width = `${val}%`; }, 100);
    });
  });
}

function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.classList.add('show'); }
}

function clearErrors(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = ''; el.classList.remove('show'); }
  });
}

window.switchPanel = switchPanel;
