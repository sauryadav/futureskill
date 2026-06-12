/* Learn with Binary Battle — Shared utilities & binary rain */

/** Shared admin password for teacher sign up / login and protected actions */
const TEACHER_ADMIN_PASSWORD = 'SGSU@LMS';

function validateAdminPassword(password) {
  if (password !== TEACHER_ADMIN_PASSWORD) {
    showToast('Invalid admin password', 'error');
    return false;
  }
  return true;
}

function parseYouTubeId(url) {
  if (!url) return null;
  const trimmed = String(url).trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (/^[a-zA-Z0-9_-]{11}$/.test(id || '')) return id;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const fromQuery = parsed.searchParams.get('v');
      if (/^[a-zA-Z0-9_-]{11}$/.test(fromQuery || '')) return fromQuery;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIndex = parts.findIndex(part => ['embed', 'shorts', 'live'].includes(part));
      const id = markerIndex >= 0 ? parts[markerIndex + 1] : null;
      if (/^[a-zA-Z0-9_-]{11}$/.test(id || '')) return id;
    }
  } catch {
    // Fall back to regex parsing for plain ids or partial URLs.
  }
  const patterns = [
    /(?:[?&]v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1];
  }
  return null;
}

function youtubeToEmbedUrl(url) {
  const id = parseYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}` : null;
}

const STORAGE_KEYS = {
  students: 'lwb_students',
  teachers: 'lwb_teachers',
  courses: 'lwb_courses',
  assignments: 'lwb_assignments',
  quizzes: 'lwb_quizzes',
  materials: 'lwb_materials',
  forum: 'lwb_forum',
  announcements: 'lwb_announcements',
  schedule: 'lwb_schedule',
  notifications: 'lwb_notifications',
  submissions: 'lwb_submissions',
  quizResults: 'lwb_quizResults',
  enrollments: 'lwb_enrollments',
  currentStudent: 'lwb_currentStudent',
  currentTeacher: 'lwb_currentTeacher',
  seeded: 'lwb_seeded',
  learningVideos: 'lwb_learningVideos'
};

/* getStore / setStore — defined in api-client.js (SQLite via Flask).
   Fallback to localStorage if api-client.js is missing or API is offline. */
if (typeof getStore !== 'function') {
  function getStore(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

if (typeof setStore !== 'function') {
  function setStore(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }
}

function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function daysUntil(dateStr) {
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizeTeacherName(name) {
  if (!name) return name;
  const normalized = name.trim();
  if (normalized.toLowerCase() === 'eshu') return 'Saurabh';
  return normalized;
}

function sanitizeCourseTeachers(courses) {
  return (courses || []).map(c => ({
    ...c,
    teacherName: normalizeTeacherName(c.teacherName)
  }));
}

function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* Binary rain canvas animation */
class BinaryRain {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.chars = '01';
    this.fontSize = 14;
    this.columns = 0;
    this.drops = [];
    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.animate();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.columns = Math.floor(this.canvas.width / this.fontSize);
    this.drops = Array(this.columns).fill(1);
  }

  animate() {
    this.ctx.fillStyle = 'rgba(10, 10, 10, 0.08)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.font = `${this.fontSize}px "JetBrains Mono", monospace`;

    for (let i = 0; i < this.drops.length; i++) {
      const char = this.chars[Math.floor(Math.random() * 2)];
      const x = i * this.fontSize;
      const y = this.drops[i] * this.fontSize;
      const green = Math.random() > 0.5;
      this.ctx.fillStyle = green ? 'rgba(0, 255, 136, 0.6)' : 'rgba(0, 212, 255, 0.5)';
      this.ctx.fillText(char, x, y);
      if (y > this.canvas.height && Math.random() > 0.975) {
        this.drops[i] = 0;
      }
      this.drops[i]++;
    }
    requestAnimationFrame(this.animate);
  }
}

function initBinaryRain() {
  const canvas = document.getElementById('binary-canvas');
  if (canvas) new BinaryRain(canvas);
}

/* Catalog patch courses — reserved for future additions */
const CATALOG_PATCH_COURSES = [];

const CATALOG_TOP_IDS = [];

function sortCatalogCourses(courses) {
  return [...courses].sort((a, b) => {
    const ai = CATALOG_TOP_IDS.indexOf(a.id);
    const bi = CATALOG_TOP_IDS.indexOf(b.id);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return 0;
  });
}

/* IDs of courses that have been permanently removed from the catalog */
const REMOVED_COURSE_IDS = ['crs_007', 'crs_008'];

function patchCatalogCourses() {
  let courses = getStore(STORAGE_KEYS.courses) || [];
  courses = sanitizeCourseTeachers(courses);
  /* Purge any previously-seeded removed courses from localStorage */
  const beforePurge = courses.length;
  courses = courses.filter(c => !REMOVED_COURSE_IDS.includes(c.id));
  const purged = courses.length !== beforePurge;
  const ids = new Set(courses.map(c => c.id));
  const missing = CATALOG_PATCH_COURSES.filter(c => !ids.has(c.id));
  if (missing.length) courses = courses.concat(missing);
  const sorted = sortCatalogCourses(courses);
  const changed = purged || missing.length || sorted.some((c, i) => c.id !== courses[i]?.id);
  if (changed) setStore(STORAGE_KEYS.courses, sorted);
  return changed;
}

/* Seed dummy data */
function seedDatabase() {
  if (getStore(STORAGE_KEYS.seeded)) {
    patchCatalogCourses();
    return;
  }

  const teacher1 = {
    id: 'tch_001',
    fullName: 'Dr. Alex Cipher',
    email: 'alex.cipher@binarybattle.edu',
    employeeId: 'EMP-1001',
    department: 'Computer Science',
    specialization: 'Algorithms & Data Structures',
    password: TEACHER_ADMIN_PASSWORD,
    bio: 'Former competitive programmer. Passionate about teaching clean code.',
    photo: 'https://api.dicebear.com/7.x/bottts/svg?seed=AlexCipher'
  };

  const teacher2 = {
    id: 'tch_002',
    fullName: 'Prof. Nova Stack',
    email: 'nova.stack@binarybattle.edu',
    employeeId: 'EMP-1002',
    department: 'Web Technologies',
    specialization: 'Full-Stack Development',
    password: TEACHER_ADMIN_PASSWORD,
    bio: 'Building scalable web apps for 15+ years.',
    photo: 'https://api.dicebear.com/7.x/bottts/svg?seed=NovaStack'
  };

  const demoStudent = {
    id: 'stu_demo',
    fullName: 'Jordan Byte',
    email: 'jordan@student.edu',
    studentId: 'STU-2024-001',
    password: 'student123',
    course: 'Computer Science',
    year: '3rd Year',
    bio: 'Aspiring full-stack developer.',
    photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=JordanByte',
    enrolledCourses: ['crs_001', 'crs_002', 'crs_003'],
    grades: { crs_001: 88, crs_002: 92, crs_003: 85 },
    attendance: 94,
    badges: ['🔥 Streak Master', '⚡ Fast Learner']
  };

  const courses = sortCatalogCourses([
    {
      id: 'crs_001',
      title: 'Data Structures & Algorithms',
      description: 'Master arrays, trees, graphs, sorting, and dynamic programming with hands-on challenges.',
      thumbnail: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=400&h=250&fit=crop',
      category: 'Computer Science',
      teacherId: 'tch_001',
      teacherName: 'Dr. Alex Cipher',
      progress: 72,
      lectures: [
        { id: 'lec_1', title: 'Introduction to Big-O', url: 'https://www.youtube.com/embed/8hly31xKli0' },
        { id: 'lec_2', title: 'Arrays & Linked Lists', url: 'https://www.youtube.com/embed/RBSGKlAvoiM' }
      ]
    },
    {
      id: 'crs_002',
      title: 'Full-Stack Web Development',
      description: 'HTML, CSS, JavaScript, APIs, and modern deployment pipelines.',
      thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=250&fit=crop',
      category: 'Web Technologies',
      teacherId: 'tch_002',
      teacherName: 'Prof. Nova Stack',
      progress: 45,
      lectures: [
        { id: 'lec_3', title: 'Modern CSS Layouts', url: 'https://www.youtube.com/embed/1Rs2ND1ryYc' },
        { id: 'lec_4', title: 'JavaScript Deep Dive', url: 'https://www.youtube.com/embed/W6NZfCO5SIk' }
      ]
    },
    {
      id: 'crs_003',
      title: 'Cybersecurity Fundamentals',
      description: 'Ethical hacking basics, network security, cryptography, and threat modeling.',
      thumbnail: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400&h=250&fit=crop',
      category: 'Security',
      teacherId: 'tch_001',
      teacherName: 'Dr. Alex Cipher',
      progress: 30,
      lectures: [
        { id: 'lec_5', title: 'Security Mindset', url: 'https://www.youtube.com/embed/inWWhr5tnEA' }
      ]
    },
    {
      id: 'crs_004',
      title: 'Machine Learning Basics',
      description: 'Supervised learning, neural networks intro, and Python ML workflows.',
      thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=250&fit=crop',
      category: 'AI/ML',
      teacherId: 'tch_002',
      teacherName: 'Prof. Nova Stack',
      progress: 0,
      lectures: []
    },
    {
      id: 'crs_005',
      title: 'Database Systems',
      description: 'SQL, normalization, indexing, and NoSQL fundamentals.',
      thumbnail: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=400&h=250&fit=crop',
      category: 'Computer Science',
      teacherId: 'tch_001',
      teacherName: 'Dr. Alex Cipher',
      progress: 0,
      lectures: []
    },
    {
      id: 'crs_006',
      title: 'Cloud Computing',
      description: 'AWS/Azure basics, containers, and serverless architecture.',
      thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&h=250&fit=crop',
      category: 'Infrastructure',
      teacherId: 'tch_002',
      teacherName: 'Prof. Nova Stack',
      progress: 0,
      lectures: []
    }
  ]);

  const assignments = [
    { id: 'asg_001', courseId: 'crs_001', title: 'Binary Search Tree Implementation', description: 'Implement BST with insert, delete, and traverse.', dueDate: '2026-05-28', status: 'pending' },
    { id: 'asg_002', courseId: 'crs_002', title: 'Responsive Portfolio Page', description: 'Build a responsive portfolio using Flexbox/Grid.', dueDate: '2026-05-25', status: 'submitted' },
    { id: 'asg_003', courseId: 'crs_003', title: 'Network Scan Report', description: 'Document findings from a lab network scan.', dueDate: '2026-06-02', status: 'pending' },
    { id: 'asg_004', courseId: 'crs_001', title: 'Graph Traversal Lab', description: 'BFS and DFS on weighted graphs.', dueDate: '2026-06-10', status: 'pending' }
  ];

  const quizzes = [
    {
      id: 'quiz_001',
      courseId: 'crs_001',
      title: 'DSA Mid-Term Quiz',
      timeLimit: 300,
      questions: [
        { q: 'What is the time complexity of binary search?', options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], correct: 1 },
        { q: 'Which data structure uses LIFO?', options: ['Queue', 'Stack', 'Tree', 'Graph'], correct: 1 },
        { q: 'A balanced BST height for n nodes is approximately:', options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], correct: 1 },
        { q: 'Hash table average lookup time is:', options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'], correct: 0 },
        { q: 'Dijkstra algorithm finds:', options: ['MST', 'Shortest paths', 'Topological order', 'Max flow'], correct: 1 }
      ]
    },
    {
      id: 'quiz_002',
      courseId: 'crs_002',
      title: 'Web Dev Quick Check',
      timeLimit: 180,
      questions: [
        { q: 'CSS Grid is primarily for:', options: ['2D layouts', 'Animations', 'Fonts', 'API calls'], correct: 0 },
        { q: 'fetch() returns a:', options: ['String', 'Promise', 'Array', 'DOM node'], correct: 1 },
        { q: 'localStorage persists until:', options: ['Tab close', 'Browser restart', 'Manually cleared', '1 hour'], correct: 2 }
      ]
    }
  ];

  const materials = [
    { id: 'mat_001', courseId: 'crs_001', name: 'DSA Cheat Sheet.pdf', type: 'PDF', url: '#' },
    { id: 'mat_002', courseId: 'crs_001', name: 'Lecture Slides - Week 5.pptx', type: 'Slides', url: '#' },
    { id: 'mat_003', courseId: 'crs_002', name: 'HTML5 Reference.pdf', type: 'PDF', url: '#' },
    { id: 'mat_004', courseId: 'crs_003', name: 'Security Lab Notes.pdf', type: 'Notes', url: '#' }
  ];

  const forum = [
    { id: 'frm_001', courseId: 'crs_001', author: 'Jordan Byte', authorId: 'stu_demo', text: 'Can someone explain amortized analysis for dynamic arrays?', replies: [{ author: 'Dr. Alex Cipher', text: 'Think of doubling capacity — most inserts are O(1), occasional O(n) resize averages out.', date: '2026-05-18' }], date: '2026-05-17' },
    { id: 'frm_002', courseId: 'crs_002', author: 'Sam Code', authorId: 'stu_002', text: 'Best practices for CSS custom properties?', replies: [], date: '2026-05-19' }
  ];

  const announcements = [
    { id: 'ann_001', title: 'Mid-Term Schedule Released', body: 'DSA mid-term quiz opens May 25. Prepare accordingly.', scope: 'college', courseId: null, date: '2026-05-20' },
    { id: 'ann_002', title: 'New Lecture Uploaded', body: 'Graph Traversal lecture now available in DSA course.', scope: 'course', courseId: 'crs_001', date: '2026-05-19' }
  ];

  const schedule = [
    { id: 'sch_001', courseId: 'crs_001', day: 'Monday', time: '09:00 - 10:30', room: 'Lab-A101', teacher: 'Dr. Alex Cipher' },
    { id: 'sch_002', courseId: 'crs_002', day: 'Tuesday', time: '11:00 - 12:30', room: 'Lab-B204', teacher: 'Prof. Nova Stack' },
    { id: 'sch_003', courseId: 'crs_003', day: 'Wednesday', time: '14:00 - 15:30', room: 'Lab-A101', teacher: 'Dr. Alex Cipher' },
    { id: 'sch_004', courseId: 'crs_001', day: 'Thursday', time: '09:00 - 10:30', room: 'Lab-A101', teacher: 'Dr. Alex Cipher' },
    { id: 'sch_005', courseId: 'crs_002', day: 'Friday', time: '11:00 - 12:30', room: 'Lab-B204', teacher: 'Prof. Nova Stack' }
  ];

  const notifications = [
    { id: 'not_001', userId: 'stu_demo', type: 'assignment', message: 'Assignment "Binary Search Tree Implementation" due in 7 days', read: false, date: '2026-05-21' },
    { id: 'not_002', userId: 'stu_demo', type: 'announcement', message: 'Mid-Term Schedule Released', read: false, date: '2026-05-20' },
    { id: 'not_003', userId: 'stu_demo', type: 'quiz', message: 'DSA Mid-Term Quiz available now', read: true, date: '2026-05-19' }
  ];

  const leaderboard = [
    { name: 'Jordan Byte', score: 2850, badges: ['🏆 Top Coder', '🔥 Streak Master'] },
    { name: 'Sam Code', score: 2720, badges: ['⚡ Fast Learner'] },
    { name: 'Riley Hack', score: 2650, badges: ['📚 Bookworm'] },
    { name: 'Casey Node', score: 2580, badges: ['🎯 Precision'] },
    { name: 'Morgan Script', score: 2510, badges: [] }
  ];

  setStore(STORAGE_KEYS.teachers, [teacher1, teacher2]);
  setStore(STORAGE_KEYS.students, [demoStudent]);
  setStore(STORAGE_KEYS.courses, courses);
  setStore(STORAGE_KEYS.assignments, assignments);
  setStore(STORAGE_KEYS.quizzes, quizzes);
  setStore(STORAGE_KEYS.materials, materials);
  setStore(STORAGE_KEYS.forum, forum);
  setStore(STORAGE_KEYS.announcements, announcements);
  setStore(STORAGE_KEYS.schedule, schedule);
  setStore(STORAGE_KEYS.notifications, notifications);
  setStore(STORAGE_KEYS.submissions, []);
  setStore(STORAGE_KEYS.quizResults, []);
  setStore(STORAGE_KEYS.enrollments, [{ studentId: 'stu_demo', courseId: 'crs_001' }, { studentId: 'stu_demo', courseId: 'crs_002' }, { studentId: 'stu_demo', courseId: 'crs_003' }]);
  setStore('lwb_leaderboard', leaderboard);
  setStore(STORAGE_KEYS.seeded, true);
}

document.addEventListener('DOMContentLoaded', () => {
  /* seedDatabase() runs only if API is offline — see api-client.js */
  initBinaryRain();
});
