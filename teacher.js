/* Teacher Portal — Learn with Binary Battle */

let currentTeacher = null;
let teacherCharts = {};

const PANEL_TITLES = {
  home: 'Dashboard Home',
  'create-course': 'Create Course',
  lectures: 'Upload Lectures',
  assignments: 'Manage Assignments',
  quizzes: 'Create Quiz',
  materials: 'Upload Materials',
  announcements: 'Announcements',
  analytics: 'Analytics',
  profile: 'Profile'
};

document.addEventListener('DOMContentLoaded', async () => {
  await lwbReady();
  initAuth();
  initSidebar();
  checkSession();
});

window.addEventListener('lwb-data-ready', () => {
  if (document.getElementById('my-courses-list') && typeof renderMyCoursesList === 'function') {
    renderMyCoursesList();
  }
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
  document.getElementById('treg-resend-otp')?.addEventListener('click', async () => {
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    if (!validateAdminPassword(document.getElementById('reg-admin-password').value)) return;
    if (!name || !validateEmail(email)) {
      showToast('Fill all fields before resending', 'error');
      return;
    }
    try {
      const result = await sendSignupOtp('treg', {
        fullName: name,
        email,
        password: TEACHER_ADMIN_PASSWORD,
        role: 'teacher',
        employeeId: `EMP-${Date.now().toString(36).toUpperCase().slice(-6)}`,
        department: 'General',
        specialization: 'LMS Faculty',
        photo: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`
      });
      document.getElementById('treg-otp-step').hidden = false;
      if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
      else showToast('Code resent to your email', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend code', 'error');
    }
  });
  document.getElementById('logout-btn').addEventListener('click', logout);

  if (!getSessionStore(STORAGE_KEYS.currentTeacher)) applyAuthModeFromUrl();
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
}

function checkSession() {
  currentTeacher = getSessionStore(STORAGE_KEYS.currentTeacher);
  if (currentTeacher) {
    const teachers = getStore(STORAGE_KEYS.teachers) || [];
    const fresh = teachers.find(t => t.id === currentTeacher.id);
    if (fresh) currentTeacher = fresh;
    setSessionStore(STORAGE_KEYS.currentTeacher, currentTeacher);
    showDashboard();
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const adminPassword = document.getElementById('login-admin-password').value;
  if (!validateEmail(email)) { showToast('Invalid email', 'error'); return; }
  if (!validateAdminPassword(adminPassword)) return;
  const password = TEACHER_ADMIN_PASSWORD;

  if (LWB_USE_API) {
    try {
      currentTeacher = await lwbApiLogin(email, password);
      setSessionStore(STORAGE_KEYS.currentTeacher, currentTeacher);
      showToast('Welcome back!', 'success');
      showDashboard();
    } catch (err) {
      showToast(err.message || 'Invalid credentials', 'error');
    }
    return;
  }

  const teachers = getStore(STORAGE_KEYS.teachers) || [];
  const found = teachers.find(t => t.email === email && t.password === password);
  if (!found) {
    showToast('Invalid credentials', 'error');
    return;
  }
  currentTeacher = found;
  setSessionStore(STORAGE_KEYS.currentTeacher, found);
  showToast('Welcome back!', 'success');
  showDashboard();
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const adminPassword = document.getElementById('reg-admin-password').value;
  const otpInput = document.getElementById('treg-otp');
  const otpStep = document.getElementById('treg-otp-step');
  const otpValue = otpInput?.value.trim();
  const password = TEACHER_ADMIN_PASSWORD;
  const employeeId = `EMP-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  const payload = {
    fullName: name,
    email,
    password,
    role: 'teacher',
    employeeId,
    department: 'General',
    specialization: 'LMS Faculty',
    legacy_id: generateId('tch'),
    photo: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`
  };

  if (otpStep && !otpStep.hidden) {
    if (!otpValue || otpValue.length !== 6) {
      showToast('Enter a 6-digit verification code', 'error');
      return;
    }
    try {
      await verifySignupOtp('treg', email, otpValue, payload);
      toggleSignupOtpStep('treg', false);
      if (!LWB_USE_API) {
        const teachers = getStore(STORAGE_KEYS.teachers) || [];
        if (teachers.some(t => t.email === email)) {
          showToast('Email already registered', 'error');
          return;
        }
        teachers.push({
          id: generateId('tch'),
          fullName: name,
          email,
          employeeId,
          department: 'General',
          specialization: 'LMS Faculty',
          password,
          bio: '',
          photo: payload.photo
        });
        setStore(STORAGE_KEYS.teachers, teachers);
      }
      showToast('Sign up successful! Please login.', 'success');
      document.getElementById('register-form').reset();
      document.getElementById('login-email').value = email;
      switchAuthTab('login');
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
    return;
  }

  if (!name || !validateEmail(email)) {
    showToast('Enter name and email', 'error');
    return;
  }
  if (!validateAdminPassword(adminPassword)) return;

  try {
    const result = await sendSignupOtp('treg', payload);
    toggleSignupOtpStep('treg', true);
    if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
    else showToast('Verification code sent to your email', 'success');
  } catch (err) {
    showToast(err.message || 'Could not send verification code', 'error');
  }
}

function showDashboard() {
  document.getElementById('auth-section').style.display = 'none';
  document.getElementById('dashboard').classList.add('active');
  switchPanel('home');
}

function logout() {
  setSessionStore(STORAGE_KEYS.currentTeacher, null);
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
    'create-course': renderCreateCourse,
    lectures: renderLectures,
    assignments: renderAssignments,
    quizzes: renderQuizzes,
    materials: renderMaterials,
    announcements: renderAnnouncements,
    analytics: renderAnalytics,
    profile: renderProfile
  };
  if (renderers[panel]) renderers[panel]();
  if (panel === 'create-course' && typeof renderMyCoursesList === 'function') {
    setTimeout(() => renderMyCoursesList(), 100);
  }
}

function getMyCourses() {
  return getCoursesForTeacherPanel();
}

/** Courses shown on Create Course — includes yours even if teacherId mismatched (old uploads) */
function getCoursesForTeacherPanel() {
  if (!currentTeacher) return [];
  const all = getStore(STORAGE_KEYS.courses) || [];
  const id = currentTeacher.id;
  const name = (currentTeacher.fullName || '').trim();
  const mine = all.filter(c => c.teacherId === id || (name && c.teacherName === name));
  return mine.length ? mine : all;
}

function getEnrolledStudents(courseId) {
  const students = getStore(STORAGE_KEYS.students) || [];
  return students.filter(s => (s.enrolledCourses || []).includes(courseId));
}

function renderHome() {
  const courses = getMyCourses();
  const students = getStore(STORAGE_KEYS.students) || [];
  const myStudentIds = new Set();
  courses.forEach(c => getEnrolledStudents(c.id).forEach(s => myStudentIds.add(s.id)));
  const assignments = (getStore(STORAGE_KEYS.assignments) || []).filter(a => courses.some(c => c.id === a.courseId));
  const subs = (getStore(STORAGE_KEYS.submissions) || []).filter(s => !s.graded);

  document.getElementById('panel-home').innerHTML = `
    <div class="welcome-banner" style="border-color:rgba(0,212,255,0.3);">
      <h2 style="color:var(--neon-blue);">Welcome, ${currentTeacher.fullName}</h2>
      <p>// ${currentTeacher.department} · ${currentTeacher.specialization}</p>
    </div>
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-value">${myStudentIds.size}</div><div class="stat-label">Total Students</div></div>
      <div class="stat-card"><div class="stat-value">${courses.length}</div><div class="stat-label">My Courses</div></div>
      <div class="stat-card"><div class="stat-value">${subs.length}</div><div class="stat-label">Pending Reviews</div></div>
      <div class="stat-card"><div class="stat-value">${assignments.length}</div><div class="stat-label">Assignments</div></div>
    </div>
    <div class="card">
      <h3 class="panel-heading" style="border:none;padding:0;margin-bottom:1rem;">Recent Activity</h3>
      <div style="font-size:0.85rem;">
        <p style="padding:0.5rem 0;border-bottom:1px solid rgba(255,255,255,0.05);">📢 ${(getStore(STORAGE_KEYS.announcements) || []).slice(0, 1).map(a => a.title).join('') || 'No announcements'}</p>
        <p style="padding:0.5rem 0;">📝 ${subs.length} assignment submissions received</p>
      </div>
    </div>`;
}

function renderCreateCourse() {
  document.getElementById('panel-create-course').innerHTML = `
    <h2 class="panel-heading">Create New Course</h2>
    <form id="create-course-form" class="card" style="max-width:600px;">
      <div class="form-group"><label>Course Title</label><input type="text" id="cc-title" required></div>
      <div class="form-group"><label>Description</label><textarea id="cc-desc" rows="4" required></textarea></div>
      <div class="form-group"><label>Thumbnail URL</label><input type="url" id="cc-thumb" placeholder="https://images.unsplash.com/..."></div>
      <div class="form-group">
        <label>Category</label>
        <select id="cc-category" required>
          <option>Computer Science</option>
          <option>Web Technologies</option>
          <option>Security</option>
          <option>AI/ML</option>
          <option>Infrastructure</option>
        </select>
      </div>
      <button type="submit" class="btn btn-blue">Create Course</button>
    </form>
    <div class="my-courses-header" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;margin-top:2rem;margin-bottom:0.75rem;">
      <h3 class="panel-heading" style="margin:0;border:none;padding:0;">My Courses</h3>
      <button type="button" class="my-course-delete-all-btn" id="delete-all-courses-btn"
        onclick="deleteAllMyCourses()"
        style="padding:8px 16px;font-size:0.85rem;font-weight:700;color:#fff;background:#b91c1c;border:none;border-radius:8px;cursor:pointer;">
        Delete All Courses
      </button>
    </div>
    <p class="my-courses-hint" style="color:#94a3b8;font-size:0.85rem;margin-bottom:1rem;">
      Har course par <strong>⋮</strong> (3 dots) dabao → <strong>Delete course</strong> chuno.
    </p>
    <div class="my-courses-grid" id="my-courses-list"></div>`;

  renderMyCoursesList();
  document.getElementById('delete-all-courses-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    deleteAllMyCourses();
  });
  document.getElementById('create-course-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const courses = getStore(STORAGE_KEYS.courses) || [];
    courses.push({
      id: generateId('crs'),
      title: document.getElementById('cc-title').value.trim(),
      description: document.getElementById('cc-desc').value.trim(),
      thumbnail: document.getElementById('cc-thumb').value.trim() || 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=400&h=250&fit=crop',
      category: document.getElementById('cc-category').value,
      teacherId: currentTeacher.id,
      teacherName: currentTeacher.fullName,
      progress: 0,
      lectures: []
    });
    setStore(STORAGE_KEYS.courses, courses);
    showToast('Course created!', 'success');
    e.target.reset();
    renderMyCoursesList();
  });
}

function removeCoursesFromStore(courseIds) {
  const idSet = new Set(courseIds);
  if (!idSet.size) return;

  const allCourses = (getStore(STORAGE_KEYS.courses) || []).filter(c => !idSet.has(c.id));
  setStore(STORAGE_KEYS.courses, allCourses);

  const strip = (list, key = 'courseId') => (list || []).filter(item => !idSet.has(item[key]));

  setStore(STORAGE_KEYS.assignments, strip(getStore(STORAGE_KEYS.assignments)));
  setStore(STORAGE_KEYS.quizzes, strip(getStore(STORAGE_KEYS.quizzes)));
  setStore(STORAGE_KEYS.materials, strip(getStore(STORAGE_KEYS.materials)));
  setStore(STORAGE_KEYS.schedule, strip(getStore(STORAGE_KEYS.schedule)));
  setStore(
    STORAGE_KEYS.announcements,
    (getStore(STORAGE_KEYS.announcements) || []).filter(a => !a.courseId || !idSet.has(a.courseId))
  );
  setStore(STORAGE_KEYS.enrollments, strip(getStore(STORAGE_KEYS.enrollments)));

  const students = getStore(STORAGE_KEYS.students) || [];
  let studentsChanged = false;
  students.forEach(s => {
    const before = (s.enrolledCourses || []).length;
    s.enrolledCourses = (s.enrolledCourses || []).filter(id => !idSet.has(id));
    if (s.enrolledCourses.length !== before) studentsChanged = true;
    if (s.grades) {
      idSet.forEach(cid => {
        if (s.grades[cid] !== undefined) {
          delete s.grades[cid];
          studentsChanged = true;
        }
      });
    }
  });
  if (studentsChanged) setStore(STORAGE_KEYS.students, students);
}

/** Global — used by inline onclick on course rows */
window.deleteMyCourse = function deleteMyCourse(courseId) {
  if (!confirm('Delete this course? All lectures and related data will be removed.')) return;
  removeCoursesFromStore([courseId]);
  showToast('Course deleted', 'success');
  renderMyCoursesList();
};

window.deleteAllMyCourses = function deleteAllMyCourses() {
  const mine = getMyCourses();
  if (!mine.length) {
    showToast('No courses to delete', 'info');
    return;
  }
  if (!confirm(`Delete all ${mine.length} course(s)? This cannot be undone.`)) return;
  removeCoursesFromStore(mine.map(c => c.id));
  showToast('All your courses deleted', 'success');
  renderMyCoursesList();
};

window.closeAllCourseMenus = function closeAllCourseMenus() {
  document.querySelectorAll('[id^="course-menu-"]').forEach(el => {
    el.hidden = true;
    el.style.display = 'none';
  });
};

function bindCourseMenuActions() {
  document.querySelectorAll('[data-course-menu-toggle]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const menuId = btn.getAttribute('aria-controls');
      const menu = menuId ? document.getElementById(menuId) : null;
      const willOpen = menu && menu.hidden;
      closeAllCourseMenus();
      if (menu && willOpen) {
        menu.hidden = false;
        menu.style.display = 'block';
      }
    });
  });

  document.querySelectorAll('[data-course-menu-delete]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeAllCourseMenus();
      deleteMyCourse(btn.dataset.courseId);
    });
  });
}

if (!window._courseMenuClickAwayBound) {
  window._courseMenuClickAwayBound = true;
  document.addEventListener('click', () => closeAllCourseMenus());
}

function renderMyCoursesList() {
  const listEl = document.getElementById('my-courses-list');
  if (!listEl) return;

  const courses = getCoursesForTeacherPanel();
  if (!courses.length) {
    listEl.innerHTML = '<p class="empty-state">No courses yet</p>';
    return;
  }

  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const menuIdSafe = (id) => String(id).replace(/[^a-zA-Z0-9_-]/g, '_');

  listEl.innerHTML = courses.map(c => {
    const cidAttr = esc(c.id);
    const cidJs = JSON.stringify(c.id);
    const menuDomId = `course-menu-${menuIdSafe(c.id)}`;
    const title = esc(c.title);
    const cat = esc(c.category);
    const thumb = esc(c.thumbnail || 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=400&h=250&fit=crop');
    return `
    <article class="my-course-card card course-card" style="position:relative;overflow:visible;padding:0;border:1px solid rgba(0,212,255,0.35);border-radius:12px;background:#0f172a;">
      <button type="button" data-course-menu-toggle aria-controls="${menuDomId}" title="More options"
        style="position:absolute;top:10px;right:10px;z-index:20;width:44px;height:44px;border:none;border-radius:10px;cursor:pointer;font-size:26px;font-weight:700;line-height:1;color:#fff;background:#6366f1;box-shadow:0 4px 12px rgba(0,0,0,0.5);">&#8942;</button>
      <div id="${menuDomId}" hidden role="menu"
        style="position:absolute;top:58px;right:10px;z-index:30;min-width:170px;background:#1e293b;border:1px solid #475569;border-radius:10px;padding:6px 0;box-shadow:0 10px 30px rgba(0,0,0,0.6);">
        <button type="button" data-course-menu-delete data-course-id="${cidAttr}"
          style="display:block;width:100%;text-align:left;padding:12px 16px;border:none;background:none;color:#f87171;font-size:0.9rem;font-weight:700;cursor:pointer;">Delete course</button>
      </div>
      <img src="${thumb}" alt="${title}" style="width:100%;height:140px;object-fit:cover;display:block;border-radius:12px 12px 0 0;">
      <div style="padding:12px 14px 14px;">
        <h3 style="margin:0 0 4px;font-size:1rem;color:#e0e7ff;">${title}</h3>
        <p style="margin:0 0 12px;font-size:0.75rem;color:#94a3b8;">${cat}</p>
        <button type="button" data-course-id="${cidAttr}" onclick="deleteMyCourse(${cidJs})"
          style="width:100%;padding:10px;border:none;border-radius:8px;cursor:pointer;font-size:0.85rem;font-weight:700;color:#fff;background:#ef4444;">Delete this course</button>
      </div>
    </article>`;
  }).join('');

  listEl.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:1.25rem;max-width:100%;';

  bindCourseMenuActions();
}

function courseSelectHtml(id = 'course-select') {
  const courses = getMyCourses();
  return `<select id="${id}" style="margin-bottom:1rem;padding:0.65rem;background:#111;border:1px solid rgba(0,212,255,0.3);color:#fff;font-family:var(--font-mono);width:100%;max-width:400px;">
    ${courses.map(c => `<option value="${c.id}">${c.title}</option>`).join('')}
  </select>`;
}

function renderLectures() {
  const courses = getMyCourses();
  if (!courses.length) {
    document.getElementById('panel-lectures').innerHTML = '<p class="empty-state">Create a course first.</p>';
    return;
  }
  document.getElementById('panel-lectures').innerHTML = `
    <h2 class="panel-heading">Upload Lectures</h2>
    ${courseSelectHtml('lec-course')}
    <form id="lecture-form" class="card" style="max-width:560px;">
      <div class="form-group"><label>Lecture Title</label><input type="text" id="lec-title" required></div>
      <div class="form-group"><label>YouTube URL</label><input type="url" id="lec-url" placeholder="https://youtu.be/... or https://youtube.com/watch?v=..." required></div>
      <p class="form-hint" style="font-size:0.75rem;color:var(--text-muted);margin:-0.5rem 0 0.75rem;">Paste any YouTube link — watch, share, or embed format.</p>
      <div class="form-group"><label>Admin Password</label><input type="password" id="lec-admin-password" required placeholder="Enter admin password" autocomplete="off"></div>
      <button type="submit" class="btn btn-blue">Add Video</button>
    </form>
    <div id="lecture-list-display" class="lecture-upload-list-wrap" style="margin-top:1.5rem;"></div>`;

  const deleteLecture = (courseId, lectureId, lectureIndex) => {
    if (!confirm('Delete this video?')) return;
    const courses = getStore(STORAGE_KEYS.courses) || [];
    const c = courses.find(x => x.id === courseId);
    if (!c?.lectures?.length) return;
    c.lectures = c.lectures.filter((le, i) => {
      if (lectureId) return le.id !== lectureId;
      return i !== lectureIndex;
    });
    setStore(STORAGE_KEYS.courses, courses);
    showToast('Video deleted', 'success');
    updateList();
  };

  const updateList = () => {
    const cid = document.getElementById('lec-course').value;
    const course = (getStore(STORAGE_KEYS.courses) || []).find(c => c.id === cid);
    const lectures = course?.lectures || [];
    const listEl = document.getElementById('lecture-list-display');

    if (!lectures.length) {
      listEl.innerHTML = '<p class="empty-state">No videos yet. Add a YouTube link above.</p>';
      return;
    }

    listEl.innerHTML = `
      <h3 class="lecture-upload-heading">Uploaded videos (${lectures.length})</h3>
      <ul class="lecture-list lecture-list--manage">
        ${lectures.map((l, index) => {
          const lecId = l.id || '';
          const ytId = parseYouTubeId(l.url);
          const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '';
          const watchUrl = l.url || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : '#');
          return `<li class="lecture-list-item">
            ${thumb ? `<img class="lecture-thumb" src="${thumb}" alt="">` : '<div class="lecture-thumb lecture-thumb--empty">▶</div>'}
            <div class="lecture-list-info">
              <strong>${l.title || 'Untitled video'}</strong>
              <a href="${watchUrl}" target="_blank" rel="noopener">Preview on YouTube</a>
            </div>
            <button type="button" class="btn lecture-delete-btn" data-lec-id="${lecId}" data-lec-index="${index}" title="Delete video">🗑 Delete</button>
          </li>`;
        }).join('')}
      </ul>`;

    listEl.querySelectorAll('.lecture-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const lectureId = btn.dataset.lecId || '';
        const lectureIndex = parseInt(btn.dataset.lecIndex, 10);
        deleteLecture(cid, lectureId, lectureIndex);
      });
    });
  };
  document.getElementById('lec-course').addEventListener('change', updateList);
  updateList();

  document.getElementById('lecture-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const adminPassword = document.getElementById('lec-admin-password').value;
    if (!validateAdminPassword(adminPassword)) return;
    const rawUrl = document.getElementById('lec-url').value.trim();
    const embedUrl = youtubeToEmbedUrl(rawUrl);
    if (!embedUrl) {
      showToast('Paste a valid YouTube URL', 'error');
      return;
    }
    const courses = getStore(STORAGE_KEYS.courses) || [];
    const course = courses.find(c => c.id === document.getElementById('lec-course').value);
    if (!course) return;
    course.lectures = course.lectures || [];
    course.lectures.push({
      id: generateId('lec'),
      title: document.getElementById('lec-title').value.trim(),
      url: embedUrl
    });
    setStore(STORAGE_KEYS.courses, courses);
    showToast('Video added!', 'success');
    e.target.reset();
    updateList();
  });
}

function renderAssignments() {
  const courses = getMyCourses();
  const courseIds = courses.map(c => c.id);
  const assignments = (getStore(STORAGE_KEYS.assignments) || []).filter(a => courseIds.includes(a.courseId));
  const subs = getStore(STORAGE_KEYS.submissions) || [];

  document.getElementById('panel-assignments').innerHTML = `
    <h2 class="panel-heading">Manage Assignments</h2>
    <div class="grid-2">
      <form id="assignment-form" class="card">
        <h3 style="color:var(--neon-blue);margin-bottom:1rem;font-size:0.95rem;">Create Assignment</h3>
        ${courses.length ? courseSelectHtml('asg-course') : '<p>Create a course first</p>'}
        <div class="form-group"><label>Title</label><input type="text" id="asg-title" required></div>
        <div class="form-group"><label>Description</label><textarea id="asg-desc" rows="3" required></textarea></div>
        <div class="form-group"><label>Due Date</label><input type="date" id="asg-due" required></div>
        <button type="submit" class="btn btn-blue btn-sm">Create</button>
      </form>
      <div class="card">
        <h3 style="color:var(--neon-green);margin-bottom:1rem;font-size:0.95rem;">Submissions</h3>
        <div id="submissions-list">
          ${subs.filter(s => assignments.some(a => a.id === s.assignmentId)).length
            ? subs.filter(s => assignments.some(a => a.id === s.assignmentId)).map(s => {
                const asg = assignments.find(a => a.id === s.assignmentId);
                return `<div style="padding:0.5rem 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:0.8rem;">
                  <strong>${s.studentName}</strong> — ${asg?.title || 'Assignment'}
                  <span class="badge badge-${s.graded ? 'graded' : 'submitted'}" style="margin-left:0.5rem;">${s.graded ? 'Graded' : 'Pending'}</span>
                </div>`;
              }).join('')
            : '<p style="color:var(--text-muted);font-size:0.8rem;">No submissions yet</p>'}
        </div>
      </div>
    </div>
    <table class="data-table" style="margin-top:1.5rem;">
      <thead><tr><th>Title</th><th>Due</th><th>Course</th></tr></thead>
      <tbody>${assignments.map(a => {
        const c = courses.find(x => x.id === a.courseId);
        return `<tr><td>${a.title}</td><td>${formatDate(a.dueDate)}</td><td>${c?.title || ''}</td></tr>`;
      }).join('')}</tbody>
    </table>`;

  document.getElementById('assignment-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const all = getStore(STORAGE_KEYS.assignments) || [];
    all.push({
      id: generateId('asg'),
      courseId: document.getElementById('asg-course').value,
      title: document.getElementById('asg-title').value.trim(),
      description: document.getElementById('asg-desc').value.trim(),
      dueDate: document.getElementById('asg-due').value,
      status: 'pending'
    });
    setStore(STORAGE_KEYS.assignments, all);
    showToast('Assignment created!', 'success');
    renderAssignments();
  });
}

function renderQuizzes() {
  const courses = getMyCourses();
  document.getElementById('panel-quizzes').innerHTML = `
    <h2 class="panel-heading">Create Quiz</h2>
    <form id="quiz-form" class="card" style="max-width:700px;">
      ${courses.length ? courseSelectHtml('quiz-course') : '<p>Create a course first</p>'}
      <div class="form-group"><label>Quiz Title</label><input type="text" id="quiz-title" required></div>
      <div class="form-group"><label>Time Limit (seconds)</label><input type="number" id="quiz-time" value="300" min="60" required></div>
      <div id="quiz-questions">
        <div class="quiz-q-block card" style="margin-bottom:1rem;padding:1rem;">
          <div class="form-group"><label>Question 1</label><input type="text" class="qq-text" required></div>
          <div class="form-group"><label>Options (comma-separated)</label><input type="text" class="qq-options" placeholder="A, B, C, D" required></div>
          <div class="form-group"><label>Correct Index (0-based)</label><input type="number" class="qq-correct" value="0" min="0" max="3"></div>
        </div>
      </div>
      <button type="button" class="btn btn-blue btn-sm" id="add-question">+ Add Question</button>
      <button type="submit" class="btn btn-blue" style="margin-left:0.5rem;margin-top:1rem;">Create Quiz</button>
    </form>`;

  let qCount = 1;
  document.getElementById('add-question')?.addEventListener('click', () => {
    qCount++;
    const block = document.createElement('div');
    block.className = 'quiz-q-block card';
    block.style.cssText = 'margin-bottom:1rem;padding:1rem;';
    block.innerHTML = `
      <div class="form-group"><label>Question ${qCount}</label><input type="text" class="qq-text" required></div>
      <div class="form-group"><label>Options (comma-separated)</label><input type="text" class="qq-options" required></div>
      <div class="form-group"><label>Correct Index</label><input type="number" class="qq-correct" value="0" min="0"></div>`;
    document.getElementById('quiz-questions').appendChild(block);
  });

  document.getElementById('quiz-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const blocks = document.querySelectorAll('.quiz-q-block');
    const questions = [];
    blocks.forEach(block => {
      const opts = block.querySelector('.qq-options').value.split(',').map(o => o.trim());
      questions.push({
        q: block.querySelector('.qq-text').value.trim(),
        options: opts,
        correct: parseInt(block.querySelector('.qq-correct').value) || 0
      });
    });
    const quizzes = getStore(STORAGE_KEYS.quizzes) || [];
    quizzes.push({
      id: generateId('quiz'),
      courseId: document.getElementById('quiz-course').value,
      title: document.getElementById('quiz-title').value.trim(),
      timeLimit: parseInt(document.getElementById('quiz-time').value) || 300,
      questions
    });
    setStore(STORAGE_KEYS.quizzes, quizzes);
    showToast('Quiz created!', 'success');
    renderQuizzes();
  });
}

function renderMaterials() {
  const courses = getMyCourses();
  document.getElementById('panel-materials').innerHTML = `
    <h2 class="panel-heading">Upload Study Materials</h2>
    <form id="material-form" class="card" style="max-width:500px;">
      ${courses.length ? courseSelectHtml('mat-course') : ''}
      <div class="form-group"><label>File Name</label><input type="text" id="mat-name" required></div>
      <div class="form-group">
        <label>Type</label>
        <select id="mat-type"><option>PDF</option><option>Slides</option><option>Notes</option><option>Code</option></select>
      </div>
      <div class="form-group"><label>Download URL</label><input type="url" id="mat-url" placeholder="#"></div>
      <button type="submit" class="btn btn-blue">Upload Material</button>
    </form>
    <div class="grid-2" style="margin-top:1.5rem;" id="materials-list"></div>`;

  const renderList = () => {
    const mats = (getStore(STORAGE_KEYS.materials) || []).filter(m => courses.some(c => c.id === m.courseId));
    document.getElementById('materials-list').innerHTML = mats.map(m => `
      <div class="card"><h3 style="font-size:0.9rem;color:var(--neon-green);">${m.name}</h3><p style="font-size:0.75rem;color:var(--text-muted);">${m.type}</p></div>
    `).join('') || '<p class="empty-state">No materials</p>';
  };
  renderList();

  document.getElementById('material-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const mats = getStore(STORAGE_KEYS.materials) || [];
    mats.push({
      id: generateId('mat'),
      courseId: document.getElementById('mat-course').value,
      name: document.getElementById('mat-name').value.trim(),
      type: document.getElementById('mat-type').value,
      url: document.getElementById('mat-url').value.trim() || '#'
    });
    setStore(STORAGE_KEYS.materials, mats);
    showToast('Material uploaded!', 'success');
    renderList();
  });
}

function renderStudents() {
  const courses = getMyCourses();
  if (!courses.length) {
    document.getElementById('panel-students').innerHTML = '<p class="empty-state">No courses to manage.</p>';
    return;
  }
  const selected = courses[0].id;
  document.getElementById('panel-students').innerHTML = `
    <h2 class="panel-heading">Student Management</h2>
    ${courseSelectHtml('stu-course')}
    <div id="students-table"></div>`;

  const renderTable = () => {
    const cid = document.getElementById('stu-course').value;
    const enrolled = getEnrolledStudents(cid);
    document.getElementById('students-table').innerHTML = `
      <table class="data-table" style="margin-top:1rem;">
        <thead><tr><th>Name</th><th>Student ID</th><th>Email</th><th>Attendance</th><th>Grade</th></tr></thead>
        <tbody>
          ${enrolled.length ? enrolled.map(s => `
            <tr>
              <td>${s.fullName}</td>
              <td>${s.studentId}</td>
              <td>${s.email}</td>
              <td>${s.attendance || 90}%</td>
              <td>${(s.grades || {})[cid] || '—'}</td>
            </tr>
          `).join('') : '<tr><td colspan="5">No students enrolled</td></tr>'}
        </tbody>
      </table>`;
  };
  document.getElementById('stu-course').addEventListener('change', renderTable);
  renderTable();
}

function renderGrades() {
  const courses = getMyCourses();
  const courseIds = courses.map(c => c.id);
  const subs = (getStore(STORAGE_KEYS.submissions) || []).filter(s => {
    const asg = (getStore(STORAGE_KEYS.assignments) || []).find(a => a.id === s.assignmentId);
    return asg && courseIds.includes(asg.courseId);
  });

  document.getElementById('panel-grades').innerHTML = `
    <h2 class="panel-heading">Grade & Evaluate</h2>
    <div id="grade-list">
      ${subs.length ? subs.map(s => {
        const asg = (getStore(STORAGE_KEYS.assignments) || []).find(a => a.id === s.assignmentId);
        return `<div class="card" style="margin-bottom:1rem;" data-sub="${s.id}">
          <h3 style="font-size:0.9rem;color:var(--neon-green);">${s.studentName} — ${asg?.title || ''}</h3>
          <p style="font-size:0.8rem;color:var(--text-muted);">Submitted: ${formatDateTime(s.submittedAt)}</p>
          ${s.graded
            ? `<p style="margin-top:0.5rem;">Marks: <strong style="color:var(--neon-blue);">${s.marks}/100</strong> — ${s.feedback || 'No feedback'}</p>`
            : `<div style="margin-top:0.75rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
                <input type="number" class="grade-marks" placeholder="Marks" min="0" max="100" style="width:80px;padding:0.5rem;background:#111;border:1px solid rgba(0,212,255,0.3);color:#fff;">
                <input type="text" class="grade-feedback" placeholder="Feedback" style="flex:1;min-width:150px;padding:0.5rem;background:#111;border:1px solid rgba(0,212,255,0.3);color:#fff;">
                <button class="btn btn-blue btn-sm grade-btn">Grade</button>
              </div>`}
        </div>`;
      }).join('') : '<p class="empty-state">No submissions to grade</p>'}
    </div>`;

  document.querySelectorAll('.grade-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      const subId = card.dataset.sub;
      const marks = parseInt(card.querySelector('.grade-marks').value);
      const feedback = card.querySelector('.grade-feedback').value.trim();
      if (isNaN(marks) || marks < 0 || marks > 100) { showToast('Enter valid marks 0-100', 'error'); return; }
      const all = getStore(STORAGE_KEYS.submissions) || [];
      const sub = all.find(s => s.id === subId);
      if (sub) {
        sub.graded = true;
        sub.marks = marks;
        sub.feedback = feedback;
        setStore(STORAGE_KEYS.submissions, all);
        showToast('Graded successfully!', 'success');
        renderGrades();
      }
    });
  });
}

function renderSchedule() {
  const courses = getMyCourses();
  const schedule = (getStore(STORAGE_KEYS.schedule) || []).filter(s => courses.some(c => c.id === s.courseId));

  document.getElementById('panel-schedule').innerHTML = `
    <h2 class="panel-heading">Schedule Classes</h2>
    <form id="schedule-form" class="card" style="max-width:500px;margin-bottom:1.5rem;">
      ${courses.length ? courseSelectHtml('sch-course') : ''}
      <div class="form-group">
        <label>Day</label>
        <select id="sch-day"><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option></select>
      </div>
      <div class="form-group"><label>Time</label><input type="text" id="sch-time" placeholder="09:00 - 10:30" required></div>
      <div class="form-group"><label>Room</label><input type="text" id="sch-room" placeholder="Lab-A101" required></div>
      <button type="submit" class="btn btn-blue">Add to Schedule</button>
    </form>
    <table class="data-table">
      <thead><tr><th>Day</th><th>Time</th><th>Room</th><th>Course</th></tr></thead>
      <tbody>${schedule.map(s => {
        const c = courses.find(x => x.id === s.courseId);
        return `<tr><td>${s.day}</td><td>${s.time}</td><td>${s.room}</td><td>${c?.title || ''}</td></tr>`;
      }).join('')}</tbody>
    </table>`;

  document.getElementById('schedule-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const sch = getStore(STORAGE_KEYS.schedule) || [];
    sch.push({
      id: generateId('sch'),
      courseId: document.getElementById('sch-course').value,
      day: document.getElementById('sch-day').value,
      time: document.getElementById('sch-time').value.trim(),
      room: document.getElementById('sch-room').value.trim(),
      teacher: currentTeacher.fullName
    });
    setStore(STORAGE_KEYS.schedule, sch);
    showToast('Class scheduled!', 'success');
    renderSchedule();
  });
}

function renderForum() {
  const courses = getMyCourses();
  const courseIds = courses.map(c => c.id);
  const forum = (getStore(STORAGE_KEYS.forum) || []).filter(p => courseIds.includes(p.courseId));

  document.getElementById('panel-forum').innerHTML = `
    <h2 class="panel-heading">Discussion Monitor</h2>
    <div id="teacher-forum">
      ${forum.length ? forum.map(p => `
        <div class="forum-post card" data-id="${p.id}">
          <div class="author">${p.author} · ${formatDate(p.date)}</div>
          <p style="margin:0.75rem 0;">${p.text}</p>
          <div class="forum-replies">${(p.replies || []).map(r => `<div class="forum-reply"><strong>${r.author}:</strong> ${r.text}</div>`).join('')}</div>
          <div style="margin-top:0.75rem;display:flex;gap:0.5rem;">
            <input type="text" class="teacher-reply-input" placeholder="Write a reply..." style="flex:1;padding:0.5rem;background:#111;border:1px solid rgba(0,212,255,0.3);color:#fff;">
            <button class="btn btn-blue btn-sm teacher-reply-btn">Reply</button>
          </div>
        </div>
      `).join('') : '<p class="empty-state">No forum posts in your courses</p>'}
    </div>`;

  document.querySelectorAll('.teacher-reply-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const post = btn.closest('.forum-post');
      const text = post.querySelector('.teacher-reply-input').value.trim();
      if (!text) return;
      const all = getStore(STORAGE_KEYS.forum) || [];
      const p = all.find(x => x.id === post.dataset.id);
      if (p) {
        p.replies = p.replies || [];
        p.replies.push({ author: currentTeacher.fullName, text, date: new Date().toISOString().split('T')[0] });
        setStore(STORAGE_KEYS.forum, all);
        showToast('Reply posted!', 'success');
        renderForum();
      }
    });
  });
}

function renderAnnouncements() {
  const courses = getMyCourses();
  const anns = getStore(STORAGE_KEYS.announcements) || [];

  document.getElementById('panel-announcements').innerHTML = `
    <h2 class="panel-heading">Post Announcements</h2>
    <form id="ann-form" class="card" style="max-width:500px;margin-bottom:1.5rem;">
      <div class="form-group"><label>Title</label><input type="text" id="ann-title" required></div>
      <div class="form-group"><label>Message</label><textarea id="ann-body" rows="3" required></textarea></div>
      <div class="form-group">
        <label>Scope</label>
        <select id="ann-scope"><option value="college">College-wide</option><option value="course">Course-specific</option></select>
      </div>
      <div class="form-group" id="ann-course-wrap" style="display:none;">
        <label>Course</label>
        ${courseSelectHtml('ann-course')}
      </div>
      <button type="submit" class="btn btn-blue">Post Announcement</button>
    </form>
    <div id="ann-list">
      ${anns.slice().reverse().map(a => `
        <div class="card" style="margin-bottom:0.75rem;">
          <h3 style="font-size:0.9rem;color:var(--neon-blue);">${a.title}</h3>
          <p style="font-size:0.8rem;margin:0.5rem 0;">${a.body}</p>
          <span style="font-size:0.7rem;color:var(--text-muted);">${a.scope} · ${formatDate(a.date)}</span>
        </div>
      `).join('')}
    </div>`;

  document.getElementById('ann-scope').addEventListener('change', (e) => {
    document.getElementById('ann-course-wrap').style.display = e.target.value === 'course' ? 'block' : 'none';
  });

  document.getElementById('ann-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const anns = getStore(STORAGE_KEYS.announcements) || [];
    const scope = document.getElementById('ann-scope').value;
    anns.push({
      id: generateId('ann'),
      title: document.getElementById('ann-title').value.trim(),
      body: document.getElementById('ann-body').value.trim(),
      scope,
      courseId: scope === 'course' ? document.getElementById('ann-course').value : null,
      date: new Date().toISOString().split('T')[0]
    });
    setStore(STORAGE_KEYS.announcements, anns);

    const students = getStore(STORAGE_KEYS.students) || [];
    const notifs = getStore(STORAGE_KEYS.notifications) || [];
    students.forEach(s => {
      notifs.unshift({
        id: generateId('not'),
        userId: s.id,
        type: 'announcement',
        message: document.getElementById('ann-title').value.trim(),
        read: false,
        date: new Date().toISOString().split('T')[0]
      });
    });
    setStore(STORAGE_KEYS.notifications, notifs);
    showToast('Announcement posted!', 'success');
    renderAnnouncements();
  });
}

function renderAnalytics() {
  const courses = getMyCourses();
  const results = getStore(STORAGE_KEYS.quizResults) || [];
  const students = getStore(STORAGE_KEYS.students) || [];

  document.getElementById('panel-analytics').innerHTML = `
    <h2 class="panel-heading">Analytics Dashboard</h2>
    <div class="stats-grid" style="margin-bottom:1.5rem;">
      <div class="stat-card"><div class="stat-value">${students.length}</div><div class="stat-label">Total Students</div></div>
      <div class="stat-card"><div class="stat-value">${results.length ? Math.round(results.reduce((s, r) => s + r.score, 0) / results.length) : 0}%</div><div class="stat-label">Avg Quiz Score</div></div>
      <div class="stat-card"><div class="stat-value">${Math.round(students.reduce((s, st) => s + (st.attendance || 90), 0) / (students.length || 1))}%</div><div class="stat-label">Avg Attendance</div></div>
    </div>
    <div class="chart-container"><canvas id="perf-chart"></canvas></div>
    <div class="chart-container"><canvas id="quiz-chart"></canvas></div>`;

  setTimeout(() => {
    if (teacherCharts.perf) teacherCharts.perf.destroy();
    if (teacherCharts.quiz) teacherCharts.quiz.destroy();

    const ctx1 = document.getElementById('perf-chart');
    if (ctx1) {
      teacherCharts.perf = new Chart(ctx1, {
        type: 'line',
        data: {
          labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
          datasets: courses.map((c, i) => ({
            label: c.title.slice(0, 12),
            data: [65, 72, 78, 82, 85, 88 + i * 2].map(v => v + Math.floor(Math.random() * 5)),
            borderColor: ['#6366f1', '#818cf8', '#8b5cf6'][i % 3],
            backgroundColor: 'transparent',
            tension: 0.4
          }))
        },
        options: teacherChartOpts('Student Performance Trends')
      });
    }

    const ctx2 = document.getElementById('quiz-chart');
    if (ctx2) {
      const scores = results.length ? results.map(r => r.score) : [72, 85, 68, 90, 78];
      teacherCharts.quiz = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: scores.map((_, i) => `Attempt ${i + 1}`),
          datasets: [{
            label: 'Quiz Scores',
            data: scores,
            backgroundColor: 'rgba(99, 102, 241, 0.5)',
            borderColor: '#6366f1'
          }]
        },
        options: teacherChartOpts('Quiz Score Distribution')
      });
    }
  }, 100);
}

function teacherChartOpts(title) {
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
    <h2 class="panel-heading">Teacher Profile</h2>
    <div class="profile-header">
      <img src="${currentTeacher.photo}" class="profile-avatar" alt="">
      <div>
        <h2 style="color:var(--neon-blue);">${currentTeacher.fullName}</h2>
        <p style="color:var(--text-muted);font-size:0.85rem;">${currentTeacher.email} · ${currentTeacher.employeeId}</p>
        <p style="margin-top:0.5rem;font-size:0.85rem;">${currentTeacher.specialization}</p>
      </div>
    </div>
    <form id="teacher-profile-form" class="card" style="max-width:500px;">
      <div class="form-group"><label>Full Name</label><input type="text" id="tp-name" value="${currentTeacher.fullName}"></div>
      <div class="form-group"><label>Photo URL</label><input type="url" id="tp-photo" value="${currentTeacher.photo || ''}"></div>
      <div class="form-group"><label>Bio</label><textarea id="tp-bio" rows="3">${currentTeacher.bio || ''}</textarea></div>
      <div class="form-group"><label>Subject Expertise</label><input type="text" id="tp-spec" value="${currentTeacher.specialization || ''}"></div>
      <div class="form-group"><label>New Password</label><input type="password" id="tp-pass" placeholder="Leave blank to keep"></div>
      <button type="submit" class="btn btn-blue">Save Profile</button>
    </form>`;

  document.getElementById('teacher-profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    currentTeacher.fullName = document.getElementById('tp-name').value.trim();
    currentTeacher.photo = document.getElementById('tp-photo').value.trim() || currentTeacher.photo;
    currentTeacher.bio = document.getElementById('tp-bio').value.trim();
    currentTeacher.specialization = document.getElementById('tp-spec').value.trim();
    const pass = document.getElementById('tp-pass').value;
    if (pass && pass.length >= 6) currentTeacher.password = pass;
    const teachers = getStore(STORAGE_KEYS.teachers) || [];
    const idx = teachers.findIndex(t => t.id === currentTeacher.id);
    if (idx >= 0) teachers[idx] = currentTeacher;
    setStore(STORAGE_KEYS.teachers, teachers);
    setSessionStore(STORAGE_KEYS.currentTeacher, currentTeacher);
    showToast('Profile saved!', 'success');
    renderProfile();
  });
}
