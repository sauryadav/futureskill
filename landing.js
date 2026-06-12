/* Landing page — particles, modals, auth */

document.addEventListener('DOMContentLoaded', async () => {
  await lwbReady();
  initParticles();
  initHelpCenter();
  initHeroModals();
  initLandingAuth();
  initLearningVideos();
});

const DEFAULT_LEARNING_VIDEO = {
  id: 'lv_starter',
  title: 'Starter Video',
  type: 'youtube',
  url: 'https://youtu.be/XNoOUULvI3U',
  youtubeId: 'XNoOUULvI3U',
  addedAt: new Date().toISOString()
};

function getLearningVideos() {
  let videos = getStore(STORAGE_KEYS.learningVideos);
  if (!videos || !videos.length) {
    videos = [DEFAULT_LEARNING_VIDEO];
    setStore(STORAGE_KEYS.learningVideos, videos);
  }
  return videos;
}

function initLearningVideos() {
  const grid = document.getElementById('learning-videos-grid');
  if (!grid) return;

  renderLearningVideos();
  initDeleteVideoModal();

  document.getElementById('btn-add-learning-video')?.addEventListener('click', openAddVideoModal);
  document.querySelectorAll('[data-close-video-modal]').forEach(btn => {
    btn.addEventListener('click', closeAddVideoModal);
  });
  document.getElementById('add-video-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'add-video-modal') closeAddVideoModal();
  });

  document.querySelectorAll('[data-video-tab]').forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      switchVideoTab(tab.dataset.videoTab);
    });
  });

  document.getElementById('add-video-form')?.addEventListener('submit', handleAddVideo);
}

function switchVideoTab(tab) {
  document.querySelectorAll('[data-video-tab]').forEach(t => {
    t.classList.toggle('active', t.dataset.videoTab === tab);
  });
  document.querySelectorAll('[data-video-panel]').forEach(p => {
    p.classList.toggle('active', p.dataset.videoPanel === tab);
  });
}

function openAddVideoModal() {
  document.getElementById('add-video-form')?.reset();
  switchVideoTab('youtube');
  document.getElementById('add-video-modal')?.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeAddVideoModal() {
  document.getElementById('add-video-modal')?.classList.remove('active');
  if (!document.querySelector('.auth-modal-overlay.active')) {
    document.body.style.overflow = '';
  }
}

function handleAddVideo(e) {
  e.preventDefault();
  const adminPassword = document.getElementById('video-admin-password')?.value || '';
  if (!validateAdminPassword(adminPassword)) return;

  const title = document.getElementById('video-title')?.value.trim() || '';
  const activeTab = document.querySelector('[data-video-tab].active')?.dataset.videoTab || 'youtube';
  const videos = getLearningVideos();

  if (activeTab === 'youtube') {
    const url = document.getElementById('video-youtube-url')?.value.trim();
    const youtubeId = parseYouTubeId(url);
    if (!youtubeId) {
      showToast('Paste a valid YouTube link', 'error');
      return;
    }
    videos.unshift({
      id: generateId('lv'),
      title: title || 'Learning Video',
      type: 'youtube',
      url: `https://youtu.be/${youtubeId}`,
      youtubeId,
      addedAt: new Date().toISOString()
    });
  } else {
    const fileInput = document.getElementById('video-file');
    const file = fileInput?.files?.[0];
    if (!file) {
      showToast('Choose a video file', 'error');
      return;
    }
    if (!file.type.startsWith('video/')) {
      showToast('Please select a video file', 'error');
      return;
    }
    const maxMb = 15;
    if (file.size > maxMb * 1024 * 1024) {
      showToast(`File too large. Keep under ${maxMb} MB`, 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const all = getLearningVideos();
        all.unshift({
          id: generateId('lv'),
          title: title || file.name.replace(/\.[^.]+$/, ''),
          type: 'file',
          dataUrl: reader.result,
          fileName: file.name,
          addedAt: new Date().toISOString()
        });
        setStore(STORAGE_KEYS.learningVideos, all);
        showToast('Video uploaded!', 'success');
        closeAddVideoModal();
        renderLearningVideos();
      } catch {
        showToast('Storage full — remove old videos or use YouTube links', 'error');
      }
    };
    reader.onerror = () => showToast('Could not read file', 'error');
    reader.readAsDataURL(file);
    return;
  }

  setStore(STORAGE_KEYS.learningVideos, videos);
  showToast('Video added!', 'success');
  closeAddVideoModal();
  renderLearningVideos();
}

/* ── Admin-password modal for deleting learning videos ── */
let _pendingDeleteVideoId = null;

function initDeleteVideoModal() {
  const modal = document.getElementById('admin-delete-video-modal');
  if (!modal) return;

  document.getElementById('adv-del-cancel')?.addEventListener('click', closeDeleteVideoModal);
  document.getElementById('adv-del-confirm')?.addEventListener('click', confirmDeleteVideo);

  // Close on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDeleteVideoModal();
  });

  // Confirm on Enter key
  document.getElementById('adv-del-password')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); confirmDeleteVideo(); }
  });
}

function openDeleteVideoModal(videoId) {
  _pendingDeleteVideoId = videoId;
  const modal = document.getElementById('admin-delete-video-modal');
  const passEl = document.getElementById('adv-del-password');
  const errEl  = document.getElementById('adv-del-error');
  if (!modal) return;
  if (passEl) { passEl.value = ''; passEl.style.borderColor = 'rgba(239,68,68,0.4)'; }
  if (errEl)  errEl.style.display = 'none';
  modal.style.display = 'flex';
  setTimeout(() => passEl?.focus(), 120);
}

function closeDeleteVideoModal() {
  const modal = document.getElementById('admin-delete-video-modal');
  if (modal) modal.style.display = 'none';
  _pendingDeleteVideoId = null;
}

function confirmDeleteVideo() {
  const passEl = document.getElementById('adv-del-password');
  const errEl  = document.getElementById('adv-del-error');
  const entered = passEl?.value || '';

  if (entered !== TEACHER_ADMIN_PASSWORD) {
    if (errEl)  { errEl.style.display = 'block'; }
    if (passEl) { passEl.style.borderColor = 'rgba(239,68,68,0.85)'; passEl.focus(); }
    showToast('Invalid admin password', 'error');
    return;
  }

  // Password correct — delete the video
  if (_pendingDeleteVideoId) {
    const videos = getLearningVideos().filter(v => v.id !== _pendingDeleteVideoId);
    setStore(STORAGE_KEYS.learningVideos, videos);
    showToast('✅ Video successfully deleted by admin!', 'success');
  }
  closeDeleteVideoModal();
  renderLearningVideos();
}

function deleteLearningVideo(id) {
  openDeleteVideoModal(id);
}


function renderLearningVideos() {
  const grid = document.getElementById('learning-videos-grid');
  const emptyEl = document.getElementById('learning-videos-empty');
  if (!grid) return;

  const videos = getLearningVideos();
  grid.innerHTML = videos.map(v => {
    const displayTitle = v.title || 'Learning Video';
    if (v.type === 'file' && v.dataUrl) {
      return `<article class="preview-card learning-video-card" data-id="${v.id}">
        <button type="button" class="learning-video-delete" data-delete-id="${v.id}" aria-label="Delete video">Delete</button>
        <a href="${v.dataUrl}" target="_blank" rel="noopener noreferrer" class="starter-video-link" aria-label="Play ${displayTitle}">
          <div class="starter-video-wrap starter-video-wrap--file">
            <video src="${v.dataUrl}" muted playsinline preload="metadata"></video>
            <span class="starter-play-btn" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
            </span>
          </div>
        </a>
        <div class="preview-meta">
          <span class="pill pill-green">${displayTitle}</span>
          <span class="pill pill-teal">Uploaded</span>
        </div>
        <p class="preview-desc">${v.fileName || 'Local video'}</p>
      </article>`;
    }
    const ytId = v.youtubeId || parseYouTubeId(v.url);
    const watchUrl = v.url || (ytId ? `https://youtu.be/${ytId}` : '#');
    const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '';
    return `<article class="preview-card learning-video-card" data-id="${v.id}">
      <button type="button" class="learning-video-delete" data-delete-id="${v.id}" aria-label="Delete video">Delete</button>
      <a href="${watchUrl}" target="_blank" rel="noopener noreferrer" class="starter-video-link" aria-label="Watch ${displayTitle} on YouTube">
        <div class="starter-video-wrap">
          <img src="${thumb}" alt="${displayTitle} thumbnail" loading="lazy">
          <span class="starter-play-btn" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
          </span>
        </div>
      </a>
      <div class="preview-meta">
        <span class="pill pill-green">${displayTitle}</span>
        <span class="pill pill-orange">YouTube</span>
      </div>
      <p class="preview-desc">Click to watch on YouTube.</p>
    </article>`;
  }).join('');

  if (emptyEl) {
    const showEmpty = videos.length === 0;
    emptyEl.hidden = !showEmpty;
    grid.style.display = showEmpty ? 'none' : '';
  }

  grid.querySelectorAll('[data-delete-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteLearningVideo(btn.dataset.deleteId);
    });
  });
}

/* Floating particles */
function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let w, h;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }

  function createParticles() {
    const count = Math.min(80, Math.floor((w * h) / 18000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + 0.5,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      color: Math.random() > 0.5 ? 'rgba(96, 165, 250, 0.6)' : 'rgba(124, 58, 237, 0.5)'
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      particles.slice(i + 1, i + 4).forEach(p2 => {
        const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
        if (dist < 120) {
          ctx.strokeStyle = `rgba(79, 70, 229, ${0.15 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      });
    });
    requestAnimationFrame(draw);
  }

  resize();
  createParticles();
  draw();
  window.addEventListener('resize', () => { resize(); createParticles(); });
}

function initHelpCenter() {
  const helpBtn = document.getElementById('help-center-btn');
  const helpPanel = document.getElementById('help-center-panel');
  helpBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = helpPanel.classList.toggle('show');
    helpBtn.setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.help-center-wrap')) {
      helpPanel?.classList.remove('show');
      helpBtn?.setAttribute('aria-expanded', 'false');
    }
  });
}

function initHeroModals() {
  const studentBtn = document.getElementById('btn-join-student');
  const teacherBtn = document.getElementById('btn-join-teacher');
  const studentModal = document.getElementById('student-modal');
  const teacherModal = document.getElementById('teacher-modal');

  studentBtn?.addEventListener('click', () => openModal('student'));
  teacherBtn?.addEventListener('click', () => openModal('teacher'));

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', closeAllModals);
  });

  studentModal?.addEventListener('click', (e) => {
    if (e.target === studentModal) closeAllModals();
  });
  teacherModal?.addEventListener('click', (e) => {
    if (e.target === teacherModal) closeAllModals();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
      closeAddVideoModal();
    }
  });

  document.querySelectorAll('.auth-modal-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const modal = tab.closest('.auth-modal');
      const role = modal.dataset.role;
      switchModalTab(role, tab.dataset.tab);
    });
  });
}

function openModal(role) {
  closeAllModals();
  document.getElementById('help-center-panel')?.classList.remove('show');
  const overlay = document.getElementById(`${role}-modal`);
  overlay?.classList.add('active');
  document.body.style.overflow = 'hidden';
  switchModalTab(role, 'signup');
}

function closeAllModals() {
  document.querySelectorAll('.auth-modal-overlay').forEach(m => m.classList.remove('active'));
  document.getElementById('add-video-modal')?.classList.remove('active');
  document.body.style.overflow = '';
}

function switchModalTab(role, tab) {
  const modal = document.querySelector(`.auth-modal[data-role="${role}"]`);
  if (!modal) return;
  modal.querySelectorAll('.auth-modal-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  modal.querySelectorAll('.auth-modal-panel').forEach(p => {
    p.classList.toggle('active', p.dataset.panel === tab);
  });
}

function initLandingAuth() {
  document.getElementById('student-login-form')?.addEventListener('submit', handleStudentLogin);
  document.getElementById('student-signup-form')?.addEventListener('submit', handleStudentSignup);
  document.getElementById('teacher-login-form')?.addEventListener('submit', handleTeacherLogin);
  document.getElementById('teacher-signup-form')?.addEventListener('submit', handleTeacherSignup);

  document.getElementById('ss-resend-otp')?.addEventListener('click', async () => {
    const payload = getStudentSignupPayload();
    if (!payload.email) { showToast('Enter email first', 'error'); return; }
    try {
      const result = await sendSignupOtp('ss', payload);
      if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
      else showToast('Verification code resent to your email', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend code', 'error');
    }
  });

  document.getElementById('ts-resend-otp')?.addEventListener('click', async () => {
    const payload = getTeacherSignupPayload();
    if (!payload.email) { showToast('Enter email first', 'error'); return; }
    try {
      const result = await sendSignupOtp('ts', payload);
      if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
      else showToast('Verification code resent to your email', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend code', 'error');
    }
  });

  document.querySelectorAll('.forgot-link').forEach(btn => {
    btn.addEventListener('click', () => showToast('Password reset link sent to your email (demo)', 'success'));
  });
}

function getStudentSignupPayload() {
  return {
    fullName: document.getElementById('ss-name')?.value.trim(),
    email: document.getElementById('ss-email')?.value.trim(),
    password: document.getElementById('ss-password')?.value,
    branch: document.getElementById('ss-course')?.value,
    year: document.getElementById('ss-year')?.value,
    photo: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(document.getElementById('ss-name')?.value.trim() || 'student')}`
  };
}

function getTeacherSignupPayload() {
  return {
    fullName: document.getElementById('ts-name')?.value.trim(),
    email: document.getElementById('ts-email')?.value.trim(),
    password: TEACHER_ADMIN_PASSWORD,
    department: 'General',
    specialization: 'LMS Faculty',
    employeeId: `EMP-${Date.now().toString(36).toUpperCase().slice(-6)}`,
    photo: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(document.getElementById('ts-name')?.value.trim() || 'teacher')}`
  };
}

function toggleSignupOtpStep(prefix, show) {
  const step = document.getElementById(`${prefix}-otp-step`);
  const otpInput = document.getElementById(`${prefix}-otp`);
  const form = document.getElementById(prefix === 'ss' ? 'student-signup-form' : 'teacher-signup-form');
  const submit = form?.querySelector('button[type="submit"]');
  if (step) step.hidden = !show;
  if (show) {
    if (otpInput) { otpInput.value = ''; otpInput.focus(); }
    if (submit) {
      submit.dataset.defaultLabel = submit.dataset.defaultLabel || submit.textContent;
      submit.textContent = 'Verify & Create Account';
    }
  } else {
    if (otpInput) otpInput.value = '';
    if (submit) submit.textContent = submit.dataset.defaultLabel || submit.textContent;
  }
}

async function sendSignupOtp(prefix, payload) {
  if (window.lwbEmailJsCanSendSignupOtp?.()) {
    return window.lwbEmailJsSendSignupOtp(prefix, payload).catch((err) => {
      console.warn('[LWB] EmailJS signup OTP failed, falling back to dev OTP:', err);
      const devOtp = Math.floor(100000 + Math.random() * 900000).toString();
      sessionStorage.setItem(`${prefix}-dev-signup-otp`, devOtp);
      return { devOtp };
    });
  }
  const devOtp = Math.floor(100000 + Math.random() * 900000).toString();
  sessionStorage.setItem(`${prefix}-dev-signup-otp`, devOtp);
  return { devOtp };
}

async function verifySignupOtp(prefix, email, otp, payload) {
  if (window.lwbEmailJsHasSignupOtp?.(prefix, email)) {
    return window.lwbEmailJsVerifySignupOtp(prefix, email, otp);
  }
  const expected = sessionStorage.getItem(`${prefix}-dev-signup-otp`);
  if (expected !== otp) throw new Error('Invalid verification code');
  return { success: true };
}

async function handleStudentLogin(e) {
  e.preventDefault();
  const email = document.getElementById('sl-email').value.trim().toLowerCase();
  const password = document.getElementById('sl-password').value;
  if (!validateEmail(email)) { showToast('Invalid email', 'error'); return; }
  if (!password) { showToast('Password is required', 'error'); return; }

  if (LWB_USE_API) {
    try {
      const user = await lwbApiLogin(email, password);
      setSessionStore(STORAGE_KEYS.currentStudent, user);
      showToast('Welcome back!', 'success');
      setTimeout(() => { window.location.href = 'student.html'; }, 600);
      return;
    } catch (err) {
      showToast(err.message || 'Login failed', 'error');
      return;
    }
  }

  const students = getStore(STORAGE_KEYS.students) || [];
  const user = students.find(s => s.email?.trim().toLowerCase() === email && s.password === password);
  if (!user) {
    showToast('Invalid credentials', 'error');
    return;
  }
  setSessionStore(STORAGE_KEYS.currentStudent, user);
  showToast('Welcome back!', 'success');
  setTimeout(() => { window.location.href = 'student.html'; }, 600);
}

async function handleStudentSignup(e) {
  e.preventDefault();
  const payload = getStudentSignupPayload();
  const otpInput = document.getElementById('ss-otp');
  const otpStep = document.getElementById('ss-otp-step');
  const otpValue = otpInput?.value.trim();

  if (otpStep && !otpStep.hidden) {
    if (!otpValue || otpValue.length !== 6) { showToast('Enter a 6-digit verification code', 'error'); return; }
    try {
      await verifySignupOtp('ss', payload.email, otpValue, payload);
      toggleSignupOtpStep('ss', false);
      if (!LWB_USE_API) {
        const students = getStore(STORAGE_KEYS.students) || [];
        const normalizedEmail = payload.email.trim().toLowerCase();
        if (students.some(s => s.email?.trim().toLowerCase() === normalizedEmail)) { showToast('Email already registered', 'error'); return; }
        const newStudent = {
          id: generateId('stu'),
          fullName: payload.fullName,
          email: payload.email.trim().toLowerCase(),
          studentId: `STU-${Date.now().toString(36).toUpperCase().slice(-6)}`,
          password: payload.password,
          course: payload.branch,
          year: payload.year,
          bio: '',
          photo: payload.photo,
          enrolledCourses: [],
          grades: {},
          attendance: 100,
          badges: ['🆕 New Recruit']
        };
        students.push(newStudent);
        setStore(STORAGE_KEYS.students, students);
      }
      showToast('Account created! Please login.', 'success');
      document.getElementById('sl-email').value = payload.email;
      document.getElementById('student-signup-form')?.reset();
      switchModalTab('student', 'login');
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
    return;
  }

  if (!payload.fullName || !validateEmail(payload.email) || payload.password.length < 6 || !payload.branch || !payload.year) {
    showToast('Please fill all fields', 'error');
    return;
  }

  try {
    const result = await sendSignupOtp('ss', payload);
    toggleSignupOtpStep('ss', true);
    if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
    else showToast('Verification code sent to your email', 'success');
  } catch (err) {
    showToast(err.message || 'Could not send verification code', 'error');
  }
}

async function handleTeacherLogin(e) {
  e.preventDefault();
  const email = document.getElementById('tl-email').value.trim().toLowerCase();
  const adminPassword = document.getElementById('tl-admin-password').value;
  if (!validateEmail(email)) { showToast('Invalid email', 'error'); return; }
  if (!validateAdminPassword(adminPassword)) return;
  const password = TEACHER_ADMIN_PASSWORD;

  if (LWB_USE_API) {
    try {
      const user = await lwbApiLogin(email, password);
      setSessionStore(STORAGE_KEYS.currentTeacher, user);
      showToast('Welcome back!', 'success');
      setTimeout(() => { window.location.href = 'teacher.html'; }, 600);
      return;
    } catch (err) {
      showToast(err.message || 'Login failed', 'error');
      return;
    }
  }

  const teachers = getStore(STORAGE_KEYS.teachers) || [];
  const user = teachers.find(t => t.email === email && t.password === password);
  if (!user) {
    showToast('Invalid credentials', 'error');
    return;
  }
  setSessionStore(STORAGE_KEYS.currentTeacher, user);
  showToast('Welcome back!', 'success');
  setTimeout(() => { window.location.href = 'teacher.html'; }, 600);
}

async function handleTeacherSignup(e) {
  e.preventDefault();
  if (!validateAdminPassword(document.getElementById('ts-admin-password')?.value)) return;
  const payload = getTeacherSignupPayload();
  const otpInput = document.getElementById('ts-otp');
  const otpStep = document.getElementById('ts-otp-step');
  const otpValue = otpInput?.value.trim();

  if (otpStep && !otpStep.hidden) {
    if (!otpValue || otpValue.length !== 6) { showToast('Enter a 6-digit verification code', 'error'); return; }
    try {
      await verifySignupOtp('ts', payload.email, otpValue, payload);
      toggleSignupOtpStep('ts', false);
      if (!LWB_USE_API) {
        const teachers = getStore(STORAGE_KEYS.teachers) || [];
        if (teachers.some(t => t.email === payload.email)) { showToast('Email already registered', 'error'); return; }
        const newTeacher = {
          id: generateId('tch'),
          fullName: payload.fullName,
          email: payload.email,
          employeeId: payload.employeeId,
          department: payload.department,
          specialization: payload.specialization,
          password: payload.password,
          bio: '',
          photo: payload.photo
        };
        teachers.push(newTeacher);
        setStore(STORAGE_KEYS.teachers, teachers);
      }
      showToast('Account created! Please login.', 'success');
      document.getElementById('tl-email').value = payload.email;
      document.getElementById('teacher-signup-form')?.reset();
      switchModalTab('teacher', 'login');
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
    return;
  }

  if (!payload.fullName || !validateEmail(payload.email)) {
    showToast('Please enter name and email', 'error');
    return;
  }

  try {
    const result = await sendSignupOtp('ts', payload);
    toggleSignupOtpStep('ts', true);
    if (result.devOtp) showToast(`Dev OTP: ${result.devOtp}`, 'info');
    else showToast('Verification code sent to your email', 'success');
  } catch (err) {
    showToast(err.message || 'Could not send verification code', 'error');
  }
}
