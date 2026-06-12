/**
 * Learn With Binary Battle — API client
 * Loads all LMS data from SQLite via Flask (/api/bootstrap).
 * Session keys (current student/teacher) stay in sessionStorage only.
 */

const LWB_API_BASE = window.LWB_API_URL || (
  window.location.port === '5000'
    ? `${window.location.origin}/api`
    : 'http://127.0.0.1:5000/api'
);

let LWB_USE_API = false;
let LWB_READY = false;
const LWB_DATA_CACHE = {};

/** Keys synced to SQLite (not session) */
const LWB_DB_KEYS = new Set([
  'lwb_students', 'lwb_teachers', 'lwb_courses', 'lwb_assignments', 'lwb_quizzes',
  'lwb_materials', 'lwb_announcements', 'lwb_schedule', 'lwb_notifications',
  'lwb_submissions', 'lwb_quizResults', 'lwb_enrollments', 'lwb_leaderboard',
  'lwb_learningVideos', 'lwb_seeded'
]);

async function initLWBData() {
  try {
    const res = await fetch(`${LWB_API_BASE}/bootstrap`, { credentials: 'include' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Bootstrap failed');

    Object.assign(LWB_DATA_CACHE, json.data);
    LWB_USE_API = true;
    LWB_READY = true;
    console.info('[LWB] Data loaded from SQLite database');
    window.dispatchEvent(new Event('lwb-data-ready'));
    return true;
  } catch (err) {
    console.warn('[LWB] API unavailable, using localStorage fallback:', err.message);
    LWB_USE_API = false;
    LWB_READY = true;
    if (typeof seedDatabase === 'function') seedDatabase();
    else if (typeof patchCatalogCourses === 'function') patchCatalogCourses();
    window.dispatchEvent(new Event('lwb-data-ready'));
    return false;
  }
}

function getStore(key) {
  if (LWB_USE_API && LWB_DB_KEYS.has(key)) {
    return LWB_DATA_CACHE[key] ?? null;
  }
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStore(key, data) {
  if (LWB_USE_API && LWB_DB_KEYS.has(key)) {
    LWB_DATA_CACHE[key] = data;
    fetch(`${LWB_API_BASE}/collections/${encodeURIComponent(key)}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(res => res.json()).then(json => {
      if (!json.success) showToast('Could not save to database', 'error');
    }).catch(() => showToast('Database save failed — is Flask running?', 'error'));
    return;
  }
  localStorage.setItem(key, JSON.stringify(data));
}

/** Session only — not stored in LMS tables */
function getSessionStore(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSessionStore(key, data) {
  if (data == null) sessionStorage.removeItem(key);
  else sessionStorage.setItem(key, JSON.stringify(data));
}

async function lwbApiSendLoginOtp(email, password) {
  const res = await fetch(`${LWB_API_BASE}/auth/send-otp`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Could not send OTP');
  return json.data || {};
}

async function lwbApiSendSignupOtp(payload) {
  const res = await fetch(`${LWB_API_BASE}/auth/send-signup-otp`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Could not send signup OTP');
  return json.data || {};
}

async function lwbApiVerifySignupOtp(email, otp, payload) {
  const res = await fetch(`${LWB_API_BASE}/auth/verify-signup-otp`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, payload })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Signup verification failed');
  return json.data || {};
}

async function lwbApiVerifyLoginOtp(email, otp) {
  const res = await fetch(`${LWB_API_BASE}/auth/verify-otp`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, remember: true })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Verification failed');
  return json.data.user;
}

/** @deprecated Use send-otp + verify-otp flow */
async function lwbApiLogin(email, password) {
  const res = await fetch(`${LWB_API_BASE}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, remember: true })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Login failed');
  if (json.data?.requiresOtp) {
    const err = new Error('OTP required — use lwbApiSendLoginOtp');
    err.requiresOtp = true;
    err.otpData = json.data;
    throw err;
  }
  return json.data.user;
}

async function lwbApiRegister(payload) {
  const res = await fetch(`${LWB_API_BASE}/auth/register`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Registration failed');
  return json.data;
}

async function lwbRefreshCache() {
  const res = await fetch(`${LWB_API_BASE}/bootstrap`, { credentials: 'include' });
  const json = await res.json();
  if (json.success) Object.assign(LWB_DATA_CACHE, json.data);
}

/** Wait for database bootstrap before using getStore */
function lwbReady() {
  if (LWB_READY) return Promise.resolve();
  return new Promise(resolve => {
    const t = setInterval(() => {
      if (LWB_READY) { clearInterval(t); resolve(); }
    }, 50);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initLWBData();
});
