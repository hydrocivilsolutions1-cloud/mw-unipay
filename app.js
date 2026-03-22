/* ============================================================
   UNI-PAY MW  |  app.js  |  v5 – fully functional
   ─────────────────────────────────────────────────────────
   Works with the original index.html (no inline scripts).
   All sidebar / hamburger logic lives here.

============================================================ */

/* ── Small helpers ──────────────────────────────────────── */
const $ = id => document.getElementById(id);

const fmw = n => 'MWK ' + Number(n).toLocaleString('en', { maximumFractionDigits: 0 });

const fdt = s => s ? new Date(s).toLocaleString('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit'
}) : '—';

/* djb2 hash — demo only, never use in production */
const hp = p => {
  let h = 5381;
  for (let i = 0; i < p.length; i++) h = Math.imul(h, 33) ^ p.charCodeAt(i);
  return (h >>> 0).toString(16);
};

const uid = () =>
  'UPAY-' + Date.now().toString(36).toUpperCase() +
  Math.random().toString(36).slice(2, 6).toUpperCase();

/* ── Static reference data ──────────────────────────────── */
const UP_UNIS = [
  { id: 'unima',  name: 'University of Malawi',                                     short: 'UNIMA'  },
  { id: 'mzuni',  name: 'Mzuzu University',                                         short: 'MZUNI'  },
  { id: 'luanar', name: 'Lilongwe University of Agriculture and Natural Resources', short: 'LUANAR' },
  { id: 'must',   name: 'Malawi University of Science and Technology',              short: 'MUST'   },
  { id: 'cunima', name: 'Catholic University of Malawi',                            short: 'CUNIMA' },
  { id: 'unilia', name: 'University of Livingstonia',                               short: 'UNILIA' }
];

const UP_INVOICES = [
  { id: 'INV-2025-001234', reg: 'CS/21/034',  uni: 'unima',  studentName: 'Chisomo Banda',   desc: '2024/25 AY – Semester 1', programme: 'BSc Computer Science',       ay: '2024/2025', sem: 'Semester 1', fees: { Tuition: 320000, Accommodation: 85000, Medical: 15000, Library: 5000, 'Union & Sports': 8000, Examination: 12000 }, total: 445000, due: '2025-09-30' },
  { id: 'INV-2025-002567', reg: 'LAW/20/011', uni: 'unima',  studentName: 'Thandeka Phiri',  desc: '2024/25 AY – Semester 1', programme: 'Bachelor of Laws (LLB)',       ay: '2024/2025', sem: 'Semester 1', fees: { Tuition: 380000, Accommodation: 90000, Medical: 15000, Library: 5000, 'Union & Sports': 8000, Examination: 12000 }, total: 510000, due: '2025-09-30' },
  { id: 'INV-2025-003890', reg: 'MED/22/007', uni: 'must',   studentName: 'Kondwani Mwale',  desc: '2024/25 AY – Semester 1', programme: 'MBChB Medicine & Surgery',      ay: '2024/2025', sem: 'Semester 1', fees: { Tuition: 550000, Accommodation: 95000, Medical: 20000, Library: 8000, 'Union & Sports': 10000, Examination: 17000 }, total: 700000, due: '2025-09-30' },
  { id: 'INV-2025-004123', reg: 'AGR/23/045', uni: 'luanar', studentName: 'Mercy Chirwa',    desc: '2024/25 AY – Semester 1', programme: 'Bachelor of Agriculture',        ay: '2024/2025', sem: 'Semester 1', fees: { Tuition: 290000, Accommodation: 75000, Medical: 12000, Library: 5000, 'Union & Sports': 6000, Examination: 10000 }, total: 398000, due: '2025-09-30' },
  { id: 'INV-2025-005678', reg: 'NUR/21/019', uni: 'mzuni',  studentName: 'Grace Tembo',     desc: '2024/25 AY – Semester 2', programme: 'BSc Nursing',                    ay: '2024/2025', sem: 'Semester 2', fees: { Tuition: 300000, Accommodation: 80000, Medical: 15000, Library: 5000, 'Union & Sports': 8000, Examination: 12000 }, total: 420000, due: '2026-02-28' },
  { id: 'INV-2025-006789', reg: 'ENG/22/028', uni: 'cunima', studentName: 'Patrick Nkhoma',  desc: '2024/25 AY – Semester 1', programme: 'BEng Civil Engineering',         ay: '2024/2025', sem: 'Semester 1', fees: { Tuition: 410000, Accommodation: 88000, Medical: 15000, Library: 6000, 'Union & Sports': 8000, Examination: 13000 }, total: 540000, due: '2025-09-30' },
  { id: 'INV-2025-007890', reg: 'EDU/20/056', uni: 'unilia', studentName: 'Stella Gondwe',   desc: '2024/25 AY – Semester 1', programme: 'BEd Primary Education',          ay: '2024/2025', sem: 'Semester 1', fees: { Tuition: 250000, Accommodation: 65000, Medical: 10000, Library: 4000, 'Union & Sports': 6000, Examination: 9000  }, total: 344000, due: '2025-09-30' },
  { id: 'INV-2025-008901', reg: 'BUS/21/088', uni: 'unima',  studentName: 'Dalitso Kapito',  desc: '2024/25 AY – Semester 2', programme: 'BSc Business Administration',    ay: '2024/2025', sem: 'Semester 2', fees: { Tuition: 310000, Accommodation: 82000, Medical: 14000, Library: 5000, 'Union & Sports': 7000, Examination: 11000 }, total: 429000, due: '2026-02-28' }
];

/* DB version — bump to wipe stale localStorage */
const DB_VER = 'upay_v5';

/* ── localStorage helpers (hardened for private browsing) ── */
const LS = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('LS.set failed:', e); } },
  del: k => { try { localStorage.removeItem(k); } catch (e) { console.warn('LS.del failed:', e); } }
};

function ensureDB() {
  try {
    if (LS.get('up_db_ver') !== DB_VER) {
      ['up_students','up_tx','up_invoices','up_pending','up_last_rcpt','up_links']
        .forEach(k => LS.del(k));
      try { sessionStorage.clear(); } catch(e) { console.warn('sessionStorage.clear failed:', e); }
      LS.set('up_db_ver', DB_VER);
    }
  } catch (e) {
    console.warn('ensureDB failed, possibly due to storage restrictions.', e);
  }
}

const getStu   = () => LS.get('up_students') || [];
const getTx    = () => LS.get('up_tx')       || [];
const getInvs  = () => LS.get('up_invoices') || UP_INVOICES;
const getLinks = () => LS.get('up_links')    || [];
const saveStu  = d  => LS.set('up_students', d);
const saveTx   = d  => LS.set('up_tx', d);
const saveLinks= d  => LS.set('up_links', d);

const getSess  = () => { try { return JSON.parse(sessionStorage.getItem('up_sess')); } catch { return null; } };
const setSess  = u  => { try { sessionStorage.setItem('up_sess', JSON.stringify(u)); } catch(e) { console.warn('setSess failed:', e); } };
const delSess  = () => { try { sessionStorage.removeItem('up_sess'); } catch(e) { console.warn('delSess failed:', e); } };

/* Helper: Get dynamic fee % (default 0.45) */
const getSysFee = () => (Number((LS.get('up_sys_config') || {}).fee) || 0.45) / 100;

/* ── App-wide state ──────────────────────────────────────── */
const A = {
  user:    null,
  inv:     null,
  lt:      'invoice',
  timer:   null,
  history: [],
  current: null,
  charts:  {},
  cap:     ''
};

/* ── Icons (SVG Helpers) ────────────────────────────────── */
const SVG = {
  check: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
  x:     `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
  info:  `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
  empty: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2v12h20V12z"></path><path d="M5.45 5.11L2 12v6"></path><path d="M22 12v6"></path><path d="M18.55 5.11L22 12"></path></svg>`,
  search:`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
  card:  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>`
};

/* ── Toast notifications ─────────────────────────────────── */
function toast(msg, type = 'info') {
  const el = $('toast');
  if (!el) return;
  const icons = { success: SVG.check, error: SVG.x, info: SVG.info };
  el.className   = 'toast toast-' + type;
  el.innerHTML   = `<div style="display:flex;align-items:center;gap:8px">${icons[type] || ''}<span>${msg}</span></div>`;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 4500);
}

/* ── Screen switcher ────────────────────────────────────── */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = $('screen-' + id);
  if (el) el.classList.add('active');
}

/* ── Panel navigation ───────────────────────────────────── */
function go(panel, isBack = false) {
  if (!isBack && A.current && A.current !== panel) A.history.push(A.current);
  A.current = panel;

  const hasHistory = A.history.length > 0;
  const backBtn    = $('back-btn');
  const mBackBtn   = $('m-back-btn');
  if (backBtn)  backBtn.style.display  = hasHistory ? 'flex' : 'none';
  if (mBackBtn) mBackBtn.style.display = hasHistory ? 'flex' : 'none';

  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  const el = $('p-' + panel);
  if (el) el.classList.add('active');

  document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(n => {
    n.classList.remove('active');
    if (n.dataset.panel === panel) n.classList.add('active');
  });

  const loaders = {
    dashboard: loadDashboard, history: loadHistory,
    adash: loadAdash, atx: loadAtx, astudents: loadAstudents,
    alinks: loadAlinks, links: loadLinks, settings: loadSettings, asettings: loadAdminSettings
  };
  if (loaders[panel]) loaders[panel]();

  const mc = $('main-content');
  if (mc) mc.scrollTop = 0;
}

function goBack() {
  if (A.history.length > 0) go(A.history.pop(), true);
}

/* ── Session inactivity timer (30 min) ──────────────────── */
function resetTimer() {
  clearTimeout(A.timer);
  A.timer = setTimeout(() => {
    toast('Session expired — logging out.', 'info');
    setTimeout(doLogout, 2000);
  }, 30 * 60 * 1000);
}

/* ── University helpers ──────────────────────────────────── */
function uniName(id)  { return UP_UNIS.find(u => u.id === id)?.name  || id; }
function uniShort(id) { return UP_UNIS.find(u => u.id === id)?.short || id; }

/* ═══════════════════════════════════════════════════════════
   BOOT
═══════════════════════════════════════════════════════════ */
function boot() {
  ensureDB();

  const loader = $('loader');
  if (loader) loader.style.display = 'none';

  seedDatabase();
  fillUniDropdowns();
  setupEventListeners();
  genCaptcha(); /* generate captcha immediately so auth screen is ready */

  const params   = new URLSearchParams(window.location.search);

  if (params.get('pay_req') === '1') {
    loadGuestPay({
      name: params.get('n'), reg: params.get('r'),
      desc: params.get('d'), amt: Number(params.get('a')), uni: params.get('u'),
      email: params.get('e')
    });
    return;
  }

  const saved = getSess();
  if (saved) { A.user = saved; startApp(); return; }

  showScreen('auth');
}

/* ── Wire all event listeners ────────────────────────────── */
function setupEventListeners() {
  /* Auth tabs */
  document.querySelectorAll('.auth-tab').forEach((btn, i) =>
    btn.addEventListener('click', () => switchAuthTab(i === 0 ? 'login' : 'register'))
  );

  /* Sign-out button */
  const logoutBtn = document.querySelector('.sb-footer button');
  if (logoutBtn) logoutBtn.addEventListener('click', doLogout);

  /* Back navigation */
  const backBtn  = $('back-btn');
  const mBackBtn = $('m-back-btn');
  if (backBtn)  backBtn.addEventListener('click', goBack);
  if (mBackBtn) mBackBtn.addEventListener('click', goBack);

  /* Sidebar items (Bottom nav is now handled dynamically) */
  document.querySelectorAll('.nav-item[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => go(btn.dataset.panel));
  });

  /* Inactivity timer — any interaction resets it */
  document.addEventListener('click',      resetTimer, { passive: true });
  document.addEventListener('touchstart', resetTimer, { passive: true });
  document.addEventListener('keydown',    resetTimer, { passive: true });

  /* Restore desktop layout on resize */
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
      if (window.sidebarClose) window.sidebarClose();
    }
  });
}

/* ── Seed demo data ──────────────────────────────────────── */
function seedDatabase() {
  if (!LS.get('up_invoices')) LS.set('up_invoices', UP_INVOICES);

  const stus = LS.get('up_students') || [];
  if (!stus.find(s => s.email === 'chisomo@student.mw')) {
    stus.push({
      id: 'STU0001', name: 'Chisomo Banda', reg: 'CS/21/034',
      uni: 'unima', email: 'chisomo@student.mw', phone: '+265991234567',
      pw: hp('demo123'), verified: true, active: true,
      created: new Date().toISOString()
    });
    LS.set('up_students', stus);
  }

  if (!LS.get('up_tx'))    LS.set('up_tx', []);
  if (!LS.get('up_links')) LS.set('up_links', []);
}

/* ── Populate university <select> dropdowns ──────────────── */
function fillUniDropdowns() {
  ['reg-uni', 'inv-uni'].forEach(id => {
    const sel = $(id);
    if (!sel) return;
    while (sel.options.length > 1) sel.remove(1); /* prevent duplicates on hot-reload */
    UP_UNIS.forEach(u => {
      const o = document.createElement('option');
      o.value       = u.id;
      o.textContent = u.short + ' – ' + u.name;
      sel.appendChild(o);
    });
  });
}

/* ── Start the app after login ───────────────────────────── */
function startApp() {
  const u = A.user;

  const snEl = $('sb-name');
  const srEl = $('sb-role');
  const avEl = $('sb-avatar');
  if (snEl) snEl.textContent = u.name;
  if (srEl) srEl.textContent = u.role === 'admin' ? 'Administrator' : uniShort(u.uni);

  if (avEl) {
    avEl.innerHTML = '';
    if (u.avatar) {
      avEl.innerHTML = `<img src="${u.avatar}"
        style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    } else {
      avEl.textContent = u.name.charAt(0).toUpperCase();
    }
  }

  const studNav  = $('student-nav');
  const adminNav = $('admin-nav');
  if (studNav)  studNav.style.display  = u.role === 'admin' ? 'none'  : 'block';
  if (adminNav) adminNav.style.display = u.role === 'admin' ? 'block' : 'none';

  showScreen('app');
  resetTimer();

  /* Inject functional bottom navigation */
  initBottomNav();
  
  /* Re-run feather to catch new sidebar icons if any */
  if (typeof feather !== 'undefined') feather.replace();

  if (u.role === 'student') {
    const uniSel = $('inv-uni');
    if (uniSel) { uniSel.value = u.uni; uniSel.disabled = false; }
    setLookupType('reg');
  }

  const lr = LS.get('up_last_rcpt');
  if (lr && lr.stuId === u.id) fillReceipt(lr);
  else if (lr) LS.del('up_last_rcpt');

  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'receipt') {
    go('receipt');
  } else {
    u.role === 'admin' ? go('adash') : go('dashboard');
  }
}

/* ── Dynamic Bottom Navigation ───────────────────────────── */
function initBottomNav() {
  /* Clean up existing nav/styles if any */
  removeBottomNav();

  if (!A.user) return;

  /* Inject styles for the new bar */
  const s = document.createElement('style');
  s.id = 'up-bn-style';
  s.textContent = `
    #up-bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: var(--surf, #ffffff); border-top: 1px solid var(--b1, #e2e8f0); display: flex; justify-content: space-around; padding: 12px 0 8px; z-index: 9999; }
    .bottom-nav-item { display: flex; flex-direction: column; align-items: center; flex: 1; text-align: center; cursor: pointer; color: var(--t2, #64748b); font-size: 10px; font-weight: 500; transition: all 0.2s; }
    .bottom-nav-item span { width: 22px; height: 22px; margin-bottom: 4px; display: block; }
    .bottom-nav-item span svg { width: 100%; height: 100%; fill: currentColor; }
    .bottom-nav-item.active { color: var(--teal, #0ea5e9); font-weight: 700; }
    @media (min-width: 769px) { #up-bottom-nav { display: none; } }
    /* Ensure static navs are hidden to prevent duplicates */
    .mobile-nav, .bottom-nav { display: none !important; }
  `;
  document.head.appendChild(s);

  const ICONS = {
    dash:   `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>`,
    card:   `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/></svg>`,
    users:  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`,
    gear:   `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>`,
    home:   `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>`,
    hist:   `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>`,
    link:   `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>`
  };

  const items = A.user.role === 'admin' ? [
    { id: 'adash',     l: 'Dash',     i: ICONS.dash },
    { id: 'atx',       l: 'Transact', i: ICONS.card },
    { id: 'astudents', l: 'Students', i: ICONS.users },
    { id: 'asettings', l: 'System',   i: ICONS.gear }
  ] : [
    { id: 'dashboard', l: 'Home',     i: ICONS.home },
    { id: 'history',   l: 'History',  i: ICONS.hist },
    { id: 'links',     l: 'Links',    i: ICONS.link },
    { id: 'settings',  l: 'Account',  i: ICONS.gear }
  ];

  const nav = document.createElement('div');
  nav.id = 'up-bottom-nav';

  items.forEach(item => {
    const el = document.createElement('div');
    el.className = 'bottom-nav-item';
    el.dataset.panel = item.id;
    el.innerHTML = `<span>${item.i}</span>${item.l}`;
    el.onclick = () => go(item.id);
    nav.appendChild(el);
  });
  document.body.appendChild(nav);
}

function removeBottomNav() {
  const n = $('up-bottom-nav'); if (n) n.remove();
  const s = $('up-bn-style');   if (s) s.remove();
}

/* ── Captcha ─────────────────────────────────────────────── */
function genCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  A.cap = code;
  const el  = $('cap-q');
  const inp = $('cap-ans');
  if (el)  el.textContent = code;
  if (inp) inp.value = '';
}

/* ═══════════════════════════════════════════════════════════
   AUTH
═══════════════════════════════════════════════════════════ */
function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((b, i) =>
    b.classList.toggle('active',
      (i === 0 && tab === 'login') || (i === 1 && tab === 'register')
    )
  );
  const fl = $('form-login');
  const fr = $('form-register');
  const fv = $('form-verify');
  if (fl) fl.classList.toggle('active', tab === 'login');
  if (fr) fr.classList.toggle('active', tab === 'register');
  if (fv) fv.classList.toggle('active', tab === 'verify');
  if (tab === 'login') genCaptcha();
}

function doLogin(e) {
  e.preventDefault();
  const email = $('login-email').value.trim().toLowerCase();
  const pw    = $('login-pw').value;
  const ans   = ($('cap-ans').value || '').trim().toUpperCase();

  if (ans !== A.cap) {
    toast('Incorrect security code. Please try again.', 'error');
    genCaptcha();
    return;
  }

  /* Hard-coded admin */
  if (email === 'admin@unipay.mw' && pw === 'admin123') {
    A.user = { role: 'admin', name: 'Administrator', email, id: 'ADMIN' };
    setSess(A.user);
    startApp();
    return;
  }

  /* Check Maintenance Mode (Skip for Admin) */
  const sys = LS.get('up_sys_config');
  if (sys && sys.maint) {
    toast('⚠️ System is in Maintenance Mode. Student login disabled.', 'info');
    genCaptcha();
    return;
  }

  const stus = getStu();
  const stu  = stus.find(s => s.email === email && s.pw === hp(pw));
  if (!stu) { toast('Invalid email or password.', 'error'); genCaptcha(); return; }

  if (stu.verified === false) {
    toast('Please verify your email first.', 'error');
    switchAuthTab('verify');
    const vd = $('verify-email-display');
    if (vd) vd.textContent = email;
    return;
  }

  if (stu.active === false) {
    if (!confirm('Your account is deactivated. Reactivate and sign in?')) {
      toast('Account remains deactivated.', 'error');
      return;
    }
    stu.active = true;
    saveStu(stus);
    toast('Account reactivated. Welcome back!', 'success');
  }

  A.user = { role: 'student', ...stu };
  setSess(A.user);
  startApp();
}

function doRegister(e) {
  e.preventDefault();
  
  /* Check if registration is allowed */
  const sys = LS.get('up_sys_config');
  if (sys && sys.reg === false) {
    toast('New account registration is currently disabled.', 'error');
    return;
  }

  const email = $('reg-email').value.trim().toLowerCase();
  const pw    = $('reg-pw').value;
  const pwc   = $('reg-pw-confirm').value;

  if (!pw)        { toast('Password is required.', 'error'); return; }
  if (pw !== pwc) { toast('Passwords do not match.', 'error'); return; }
  if (pw.length < 8) { toast('Password must be at least 8 characters.', 'error'); return; }

  const stus = getStu();
  if (stus.find(s => s.email === email)) {
    toast('Email already registered. Please sign in.', 'error');
    return;
  }

  const stu = {
    id:       'STU' + String(stus.length + 1).padStart(4, '0'),
    name:     $('reg-name').value.trim(),
    reg:      $('reg-regno').value.trim(),
    uni:      $('reg-uni').value,
    email,
    phone:    $('reg-phone').value.trim(),
    pw:       hp(pw),
    verified: true,
    active:   true,
    created:  new Date().toISOString()
  };

  stus.push(stu);
  saveStu(stus);
  $('reg-pw').value = '';
  $('reg-pw-confirm').value = '';

  A.user = { role: 'student', ...stu };
  setSess(A.user);
  startApp();
  toast('Account created! Welcome to UNI-Pay MW.', 'success');
}

function doVerify(e) {
  e.preventDefault();
  const code  = ($('verify-code')?.value || '').trim();
  const vd    = $('verify-email-display');
  const email = vd ? vd.textContent : '';
  const stus  = getStu();
  const idx   = stus.findIndex(s => s.email === email);

  if (idx === -1) { toast('Account not found.', 'error'); switchAuthTab('register'); return; }
  if (stus[idx].vCode !== code) { toast('Invalid verification code.', 'error'); return; }

  stus[idx].verified = true;
  saveStu(stus);
  toast('Account verified! Please sign in.', 'success');
  switchAuthTab('login');
  const le = $('login-email');
  if (le) le.value = email;
}

function doLogout() {
  A.user = null; A.inv = null; A.history = []; A.current = null;
  clearTimeout(A.timer);
  delSess();
  LS.del('up_last_rcpt');
  removeBottomNav();
  if (window.sidebarClose) window.sidebarClose();

  const uniSel = $('inv-uni');
  if (uniSel) uniSel.disabled = false;

  showScreen('auth');
  switchAuthTab('login');
  toast('Logged out successfully.', 'info');
}

/* ═══════════════════════════════════════════════════════════
   DASHBOARD
═══════════════════════════════════════════════════════════ */
function loadDashboard() {
  const u = A.user;
  if (!u) return;

  const h     = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const dw = $('dash-welcome');
  const du = $('dash-uni');
  const dt = $('dash-total');
  const dc = $('dash-count');
  if (dw) dw.textContent = `${greet}, ${u.name.split(' ')[0]}`;
  if (du) du.textContent = uniShort(u.uni) || '—';

  const txs   = getTx().filter(t => t.stuId === u.id);
  const total = txs.reduce((s, t) => s + (t.grand || 0), 0);
  if (dt) dt.textContent = fmw(total);
  if (dc) dc.textContent = txs.length;

  if (A.charts.stu) { A.charts.stu.destroy(); A.charts.stu = null; }
  const chartCard = $('dash-chart-card');
  const stuCanvas = $('stu-chart');

  if (txs.length > 0 && chartCard && stuCanvas && typeof Chart !== 'undefined') {
    chartCard.style.display = 'block';
    const fees = {};
    txs.forEach(t => { const k = t.feeType || 'Other'; fees[k] = (fees[k] || 0) + t.amount; });
    A.charts.stu = new Chart(stuCanvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: Object.keys(fees),
        datasets: [{ data: Object.values(fees), backgroundColor: ['#0ea5e9','#38bdf8','#7dd3fc','#bae6fd','#0284c7','#0369a1'], borderColor: '#ffffff', borderWidth: 3, hoverOffset: 4 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '75%',
        plugins: {
          legend: { position: 'right', labels: { color: '#334155', usePointStyle: true, font: { size: 11 }, padding: 20 } },
          tooltip: { backgroundColor: '#ffffff', titleColor:'#0f172a', bodyColor: '#334155', borderColor: '#e2e8f0', borderWidth: 1, padding: 10, callbacks: { label: c => ` ${c.label}: ${fmw(c.parsed)}` } }
        }
      }
    });
  } else if (chartCard) {
    chartCard.style.display = 'none';
  }

  const tbody = $('dash-tbody');
  if (!tbody) return;
  if (!txs.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><span>${SVG.empty}</span><p>No transactions yet — pay your first invoice!</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = [...txs].reverse().slice(0, 5).map(txRow).join('');
}

function txRow(t) {
  return `<tr onclick="viewHistoryReceipt('${t.id}')" title="View receipt">
    <td class="primary mono small">${t.id}</td>
    <td class="small">${t.feeType || t.desc || '—'}</td>
    <td class="mono teal">${fmw(t.grand)}</td>
    <td>${t.method || 'PayChangu'}</td>
    <td class="small">${fdt(t.ts)}</td>
    <td><span class="badge badge-ok">Paid</span></td>
  </tr>`;
}

/* ═══════════════════════════════════════════════════════════
   INVOICE LOOKUP
═══════════════════════════════════════════════════════════ */
function setLookupType(type) {
  A.lt = type;
  const tInv = $('toggle-inv');
  const tReg = $('toggle-reg');
  const lbl  = $('lookup-label');
  const inp  = $('lookup-input');
  const hint = $('lookup-hint');
  if (tInv) tInv.classList.toggle('active', type === 'invoice');
  if (tReg) tReg.classList.toggle('active', type === 'reg');
  const inv = type === 'invoice';
  if (lbl)  lbl.textContent  = inv ? 'Invoice Number' : 'Registration / Student Number';
  if (inp)  inp.placeholder  = inv ? 'e.g. INV-2025-001234' : 'e.g. CS/21/034';
  if (hint) hint.textContent = inv
    ? 'Enter the invoice number from your fee statement.'
    : 'Enter your student registration number e.g. CS/21/034.';
  if (inp) {
    inp.value = (type === 'reg' && A.user?.role === 'student') ? (A.user.reg || '') : '';
  }
}

function setStep(n) {
  for (let i = 1; i <= 4; i++) {
    const dot  = $('step-' + i);
    const lbl  = $('step-lbl-' + i);
    const line = $('step-line-' + i);
    if (!dot) continue;
    dot.className   = 'step-dot' + (i < n ? ' done' : i === n ? ' active' : '');
    dot.textContent = i < n ? '✓' : String(i);
    if (lbl)  lbl.className  = 'step-label' + (i === n ? ' active' : '');
    if (line) line.className = 'step-line'   + (i < n  ? ' done'  : '');
  }
}

function lookupInvoice() {
  const uniId = ($('inv-uni')?.value     || '').trim();
  const val   = ($('lookup-input')?.value || '').trim();
  if (!uniId) { toast('Please select a university.', 'error'); return; }
  if (!val)   { toast('Please enter a lookup value.', 'error'); return; }

  const invs = getInvs();
  const inv  = A.lt === 'invoice'
    ? invs.find(x => x.id.toUpperCase()  === val.toUpperCase() && x.uni === uniId)
    : invs.find(x => x.reg.toUpperCase() === val.toUpperCase() && x.uni === uniId);

  if (!inv) { toast('No invoice found. Check the university and number entered.', 'error'); return; }

  const paidKeys = getPaidFeeKeys(inv.id);
  if (paidKeys.length >= Object.keys(inv.fees).length) {
    toast('All fees on this invoice have already been paid!', 'info');
  }

  const fee = Math.round(inv.total * getSysFee());
  A.inv = { ...inv, uniName: uniName(inv.uni), unipayFee: fee, grand: inv.total + fee };
  renderInvoiceDetails(A.inv);

  const sl = $('step-lookup');
  const sd = $('step-details');
  if (sl) sl.style.display = 'none';
  if (sd) sd.style.display = 'block';
  setStep(2);
}

function getPaidFeeKeys(invId) {
  return getTx()
    .filter(t => t.invId === invId && t.stuId === A.user?.id)
    .map(t => t.feeType);
}

function renderInvoiceDetails(inv) {
  const set = (id, val) => { const el = $(id); if (el) el.textContent = val || ''; };
  set('inv-d-name',   inv.studentName);
  set('inv-d-uni',    inv.uniName);
  set('inv-d-prog',   inv.programme || '');
  set('inv-d-id',     inv.id);
  set('inv-d-reg',    inv.reg);
  set('inv-d-period', inv.ay + ' · ' + inv.sem);
  set('inv-d-fee',    fmw(inv.unipayFee));
  set('inv-d-total',  fmw(inv.grand));
  
  const feePct = (getSysFee() * 100).toFixed(2);
  set('lbl-fee-inv', `UNI-Pay Fee (${feePct}%)`);

  const dueEl = $('inv-d-due');
  if (dueEl) dueEl.innerHTML = `<span class="badge badge-warn">Due: ${inv.due}</span>`;

  const paidKeys = getPaidFeeKeys(inv.id);
  const feesEl   = $('inv-d-fees');
  if (feesEl) {
    feesEl.innerHTML = Object.entries(inv.fees).map(([k, v]) => {
      const paid = paidKeys.includes(k);
      return `<div class="fee-row">
        <span class="fee-label">${k}</span>
        <span class="fee-amt">${fmw(v)}
          ${paid ? '<span class="badge badge-ok" style="margin-left:6px">Paid</span>' : ''}
        </span>
      </div>`;
    }).join('');
  }
}

function resetLookup() {
  const sl = $('step-lookup');
  const sd = $('step-details');
  if (sl) sl.style.display = 'block';
  if (sd) sd.style.display = 'none';
  A.inv = null;
  setStep(1);
}

function selectFee(el) {
  if (el.classList.contains('pc-card-paid')) {
    toast('This fee has already been paid.', 'info');
    return;
  }
  el.classList.toggle('selected');

  A.inv.selectedFees = [];
  document.querySelectorAll('.pc-card.selectable.selected').forEach(c => {
    A.inv.selectedFees.push({
      key: c.dataset.feeKey,
      amount: Number(c.dataset.feeVal)
    });
  });

  const payBtn = $('main-pay-btn');
  if (payBtn) {
    if (A.inv.selectedFees.length === 0) {
      payBtn.textContent = 'Select Fee(s) to Pay';
      payBtn.disabled = true;
    } else {
      const totalAmount = A.inv.selectedFees.reduce((sum, item) => sum + item.amount, 0);
      const totalFee = Math.round(totalAmount * getSysFee());
      payBtn.textContent = `Pay ${fmw(totalAmount + totalFee)} Now`;
      payBtn.disabled = false;
    }
  }
}

function proceedToPayment() {
  if (!A.inv) return;
  setStep(3);
  go('payment');
  renderPaymentOptions(A.inv);
  const payBtn = $('main-pay-btn');
  if (payBtn) { payBtn.textContent = 'Select Fee(s) to Pay'; payBtn.disabled = true; }
  A.inv.selectedFees = [];
}

/* ═══════════════════════════════════════════════════════════
   PAYMENT — PayChangu redirect flow
═══════════════════════════════════════════════════════════ */
function renderPaymentOptions(inv) {
  const pin  = $('pay-inv-name');
  const pref = $('pay-inv-ref');
  const ptot = $('pay-inv-total');
  if (pin)  pin.textContent  = inv.studentName + ' | ' + inv.uniName;
  if (pref) pref.textContent = inv.id + ' · ' + inv.reg;
  if (ptot) ptot.textContent = fmw(inv.grand);

  const pcOpts = $('pc-options');
  if (!pcOpts) return;

  const feePct = (getSysFee() * 100).toFixed(2);
  const paidKeys = getPaidFeeKeys(inv.id);
  let optionsHTML = Object.entries(inv.fees).map(([key, value]) => {
    const isPaid = paidKeys.includes(key);
    const fee = Math.round(value * getSysFee());
    const total = value + fee;
    return `
      <div class="pc-card selectable ${isPaid ? 'pc-card-paid' : ''}" data-fee-key="${key}" data-fee-val="${value}" onclick="selectFee(this)">
        <div class="pc-card-header">
          <div class="pc-card-icon">${SVG.card}</div>
          <div>
            <div class="pc-card-title">${key}</div>
            <div class="pc-card-sub">Pay specific fee item</div>
          </div>
          <div class="pc-card-amount">${fmw(value)}</div>
        </div>
        ${isPaid ? '<div class="pc-paid-badge">✓ Already Paid</div>' : `
        <div class="pc-fee-list">
          <div class="pc-fee-row"><span>Fee Amount</span><span>${fmw(value)}</span></div>
          <div class="pc-fee-row"><span>UNI-Pay Fee (${feePct}%)</span><span>${fmw(fee)}</span></div>
          <div class="pc-fee-row" style="font-weight:bold;color:var(--teal)"><span>Total to Pay</span><span>${fmw(total)}</span></div>
        </div>
        `}
      </div>
    `;
  }).join('');

  pcOpts.innerHTML = optionsHTML;
}

/*
  This function ensures the PayChangu payment iframe is displayed in a
  full-screen overlay. It uses a MutationObserver to watch for the iframe
  to be added to the DOM, then re-parents it to the body and applies
  full-screen styles. This is a robust way to break it out of any
  constraining parent containers.
*/
function forcePayChanguFullscreen() {
  const observer = new MutationObserver((mutations, obs) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length) {
        const frame = Array.from(mutation.addedNodes).find(
          (node) => node.tagName === 'IFRAME' && node.src.includes('paychangu.com')
        );

        if (frame) {
          // Move the frame to be a direct child of the body
          document.body.appendChild(frame);

          // Apply full-screen styles
          Object.assign(frame.style, {
            position: 'fixed',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            zIndex: '99999',
            border: 'none',
            backgroundColor: 'rgba(0, 0, 0, 0.75)'
          });

          // Disconnect the observer once we've found and styled the frame
          obs.disconnect();
          return;
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Set a timeout to disconnect the observer if the frame doesn't appear
  setTimeout(() => observer.disconnect(), 10000);
}

function makePayment() {
  /* 1. Determine Payment Context (User vs Guest) */
  let amt, email, fname, lname, desc;
  const isGuest = !A.user;
  let guestParams = null;

  if (isGuest) {
    /* GUEST FLOW */
    const p = new URLSearchParams(window.location.search);
    if (p.get('pay_req') !== '1') return; // Should not happen if UI is consistent
    
    const base = Number(p.get('a'));
    amt = base + Math.round(base * getSysFee());
    
    const pName  = $('gp-payer-name')?.value.trim();
    const pEmail = $('gp-payer-email')?.value.trim();
    
    if (!pName || !pEmail) { alert('Please enter your name and email to proceed.'); return; }
    
    email = pEmail;
    const parts = pName.split(' ');
    fname = parts[0] || 'Guest';
    lname = parts.slice(1).join(' ') || 'Payer';
    desc  = p.get('d') || 'Payment Link';
    guestParams = { baseAmt: base };
  } else {
    /* STUDENT FLOW */
    if (!A.inv || !A.inv.selectedFees || A.inv.selectedFees.length === 0) {
    toast('Please select one or more fees to pay.', 'error');
    return;
  }
    const u = A.user;
    const s = A.inv.selectedFees;
    const totalAmount = s.reduce((sum, item) => sum + item.amount, 0);
    const totalFee    = Math.round(totalAmount * getSysFee());
    amt   = totalAmount + totalFee;
    email = u.email;
    fname = u.name.split(' ')[0];
    lname = u.name.split(' ').slice(1).join(' ');
    desc  = A.inv.desc || 'University Fees';
  }

  const txRef = uid();
  
  // Prepare callback data specifically for Student flow
  const i = A.inv; 
  const s = i ? i.selectedFees : [];
  const totalAmount = isGuest ? guestParams.baseAmt : s.reduce((sum, item) => sum + item.amount, 0);
  const totalFee    = Math.round(totalAmount * getSysFee());
  const grandTotal  = amt;
  const feeKeys     = isGuest ? 'Payment Link' : s.map(item => item.key).join(', ');

  const opts = {
    key: 'test_pk_sample', // Demo key
    amount: amt,
    currency: 'MWK',
    email: email,
    first_name: fname,
    last_name: lname,
    tx_ref: txRef, // Use tx_ref as per PayChangu docs
    callback: async (response) => {
      if (response.status === 'success') {
        
        if (isGuest) {
           /* GUEST SUCCESS */
           $('guest-pay-form').style.display = 'none';
           $('guest-receipt').style.display  = 'block';
           const setT = (id, v) => { const el = $(id); if(el) el.innerText = v; };
           setT('gr-id', txRef);
           setT('gr-amt', fmw(amt));
           setT('gr-name', $('gp-name')?.innerText || 'Beneficiary');
           setT('gr-desc', desc);
           setT('gr-date', new Date().toLocaleString());
           
           // Save temp receipt for PDF generation
           LS.set('up_last_rcpt', { id:txRef, grand:amt }); 
           return;
        }

        toast('Payment completed. Verifying...', 'info');
        try {
          const verificationResponse = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tx_ref: txRef,
              expectedAmount: grandTotal,
              expectedCurrency: 'MWK'
            })
          });

          const verificationData = await verificationResponse.json();

          if (verificationResponse.ok && verificationData.status === 'success') {
            const txs = getTx();
            const newTx = {
              id: txRef, payRef: verificationData.data.reference, stuId: A.user.id, stuName: i.studentName, uniId: i.uni,
              uniName: i.uniName, invId: i.id, reg: i.reg, prog: i.programme, ay: i.ay, sem: i.sem,
              desc: i.desc, feeType: feeKeys, amount: totalAmount, fee: totalFee, grand: grandTotal,
              ts: new Date().toISOString(), method: 'PayChangu'
            };
            txs.push(newTx);
            saveTx(txs);
            LS.set('up_last_rcpt', newTx);
            fillReceipt(newTx);
            go('receipt');
            setStep(4);
            toast('Payment verified successfully!', 'success');
          } else {
            toast(verificationData.message || 'Payment verification failed. Please contact support.', 'error');
          }
        } catch (error) {
          console.error('Verification request failed:', error);
          toast('Could not verify payment. Please contact support.', 'error');
        }
      } else {
        toast('Payment failed or was cancelled.', 'error');
      }
    },
    onClose: () => toast('Payment process closed.', 'info')
  };

  forcePayChanguFullscreen();
  PaychanguCheckout(opts);
}

/* ═══════════════════════════════════════════════════════════
   RECEIPT
═══════════════════════════════════════════════════════════ */
function fillReceipt(tx) {
  const noRcpt  = $('no-receipt');
  const hasRcpt = $('has-receipt');
  if (noRcpt)  noRcpt.style.display  = 'none';
  if (hasRcpt) hasRcpt.style.display = 'block';

  const set = (id, val) => { const el = $(id); if (el) el.textContent = val || '—'; };
  set('r-txid',     tx.id);
  set('r-payref',   tx.payRef);
  set('r-uni',      tx.uniName);
  set('r-name',     tx.stuName);
  set('r-inv',      tx.invId);
  set('r-reg',      tx.reg);
  set('r-prog',     tx.prog);
  set('r-per',      (tx.ay || '') + ' · ' + (tx.sem || ''));
  set('r-fee-type', tx.feeType);
  set('r-method',   tx.method || 'PayChangu');
  set('r-amount',   fmw(tx.amount));
  set('r-fee',      fmw(tx.fee));
  set('r-total',    fmw(tx.grand));
  set('r-ts',       fdt(tx.ts));
  set('r-ref',      'Ref: ' + (tx.id || '').slice(-8));

  const feePct = (getSysFee() * 100).toFixed(2);
  set('lbl-fee-rcpt', `UNI-Pay Fee (${feePct}%)`);

  const qrContainer = $('qr-container');
  if (qrContainer) {
    qrContainer.innerHTML = '';
    qrContainer.style.cssText = 'display:flex;justify-content:center';
    if (typeof QRCode !== 'undefined') {
      new QRCode(qrContainer, {
        text:         `https://unipay.mw/verify?tx=${tx.id}&amt=${tx.grand}`,
        width: 100, height: 100,
        colorDark: '#000000', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
      });
    }
  }

  const emailBtn = $('email-receipt-btn');
  if (emailBtn) emailBtn.style.display = (A.user?.role === 'admin') ? 'inline-flex' : 'none';
}

async function downloadReceiptPDF(btn) {
  if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
    toast('PDF library not yet loaded — try again in a moment.', 'error');
    return;
  }
  const origHTML = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled  = true;
    btn.innerHTML = `<span style="display:inline-block;width:12px;height:12px;border:2px solid currentColor;
      border-top-color:transparent;border-radius:50%;animation:spin .8s linear infinite;margin-right:5px">
      </span> Generating…`;
  }
  toast('Generating PDF…', 'info');

  const container = document.createElement('div');
  container.style.cssText = 'position:absolute;left:0;top:0;z-index:-9999;width:620px';

  /* Determine which receipt to print (Student or Guest) */
  const guestRcpt = $('guest-receipt');
  const isGuest   = guestRcpt && guestRcpt.offsetParent !== null; // check visibility
  const sourceId  = isGuest ? 'guest-receipt' : 'receipt-printable';
  
  const receiptNode = $(sourceId).cloneNode(true);
  
  // Clean up buttons from clone
  const btns = receiptNode.querySelectorAll('button, .print-hide');
  btns.forEach(b => b.remove());

  const watermark   = document.createElement('div');
  watermark.textContent = 'PAID';
  watermark.style.cssText = 'position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-size:100px;font-weight:900;color:rgba(0,0,0,0.05);border:8px solid rgba(0,0,0,0.05);padding:10px 40px;pointer-events:none;z-index:0;text-transform:uppercase';
  receiptNode.style.position = 'relative';
  receiptNode.appendChild(watermark);

  container.innerHTML = `<style>
    *{box-sizing:border-box;margin:0;padding:0}body{font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;background:#fff;color:#1e293b}
    .receipt-card{background:#fff;border:none}
    /* Official Document Header */
    .receipt-header{padding:40px 50px 20px;border-bottom:4px solid #0f172a;margin-bottom:20px}
    .receipt-header h3{font-size:24px;font-weight:900;text-transform:uppercase;color:#0f172a;margin-bottom:5px;letter-spacing:-0.5px}
    .receipt-header p{font-size:12px;text-transform:uppercase;letter-spacing:1.5px;color:#64748b;font-weight:600}
    .receipt-header .check,.receipt-header::after{display:none}
    /* Body */
    .receipt-body{padding:0 50px 40px}
    .receipt-txid{font-family:"Courier New",monospace;font-size:11px;background:#f8fafc;border:1px solid #e2e8f0;padding:8px 12px;text-align:center;margin-bottom:30px;color:#475569;border-radius:4px}
    /* Rows */
    .receipt-row{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #e2e8f0;align-items:center}
    .receipt-row:last-child{border-bottom:2px solid #0f172a}
    .receipt-row .rl{color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px}
    .receipt-row .rv{color:#0f172a;font-size:13px;font-weight:600;text-align:right}
    .receipt-row .rv.mono{font-family:"Courier New",monospace}
    /* Total Section */
    .receipt-total{margin-top:20px;text-align:right;display:block}
    .receipt-total .rl{display:block;font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:5px}
    .receipt-total .rv{display:block;font-size:32px;font-weight:800;color:#0f172a;font-family:"Courier New",monospace}
    /* Footer & QR */
    .receipt-qr{margin-top:40px;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid #e2e8f0;padding-top:20px}
    .receipt-qr img,.receipt-qr canvas{width:80px!important;height:80px!important}
    .receipt-qr p{display:block;font-size:10px;color:#94a3b8;max-width:300px;text-align:left;line-height:1.4}
    .receipt-footer{padding:20px 50px;text-align:center;font-size:9px;color:#cbd5e1;background:#fff}
    .print-hide{display:none!important}
  </style>`;
  container.appendChild(receiptNode);
  document.body.appendChild(container);

  try {
    const { jsPDF } = window.jspdf;
    const canvas    = await html2canvas(receiptNode, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
    const imgData   = canvas.toDataURL('image/png');
    const pdf       = new jsPDF('p', 'pt', 'a4');
    const pdfW      = pdf.internal.pageSize.getWidth();
    const props     = pdf.getImageProperties(imgData);
    pdf.addImage(imgData, 'PNG', 0, 0, pdfW, (props.height * pdfW) / props.width);
    const tx       = LS.get('up_last_rcpt');
    pdf.save(`UNI-PAY-Receipt-${tx ? tx.id : 'unknown'}.pdf`);
    toast('PDF downloaded!', 'success');
  } catch (err) {
    console.error('PDF error:', err);
    toast('Failed to generate PDF — please try again.', 'error');
  } finally {
    document.body.removeChild(container);
    if (btn) { btn.disabled = false; btn.innerHTML = origHTML; }
  }
}

async function emailReceipt(btn) {
  const tx = LS.get('up_last_rcpt');
  if (!tx) { toast('No receipt found to email.', 'error'); return; }
  const student = getStu().find(s => s.id === tx.stuId);
  if (!student?.email) { toast('Student email not found.', 'error'); return; }

  const orig = btn.innerHTML;
  btn.disabled  = true;
  btn.innerHTML = `<span style="display:inline-block;width:12px;height:12px;border:2px solid currentColor;
    border-top-color:transparent;border-radius:50%;animation:spin .8s linear infinite;margin-right:5px">
    </span> Sending…`;

  await new Promise(r => setTimeout(r, 2000));

  toast(`Receipt emailed to ${student.email}`, 'success');
  btn.innerHTML = '✅ Sent';
  setTimeout(() => { btn.disabled = false; btn.innerHTML = orig; }, 3000);
}

/* ═══════════════════════════════════════════════════════════
   PAYMENT LINKS (Student)
═══════════════════════════════════════════════════════════ */
function loadLinks() {
  const links = getLinks().filter(l => l.stuId === A.user?.id).reverse();
  const tbody = $('links-tbody');
  if (!tbody) return;

  if (!links.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><span>${SVG.empty}</span><p>No payment links created yet.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = links.map(l => `<tr>
    <td class="primary">${l.desc}
      ${l.email ? `<div class="small muted" style="font-weight:400;margin-top:2px">Locked to: ${l.email}</div>` : ''}
    </td>
    <td class="mono teal">${fmw(l.amount)}</td>
    <td class="small">${fdt(l.date)}</td>
    <td><button class="btn btn-ghost btn-xs" onclick="copyLink('${l.url}')">Copy URL</button></td>
    <td><button class="btn btn-ghost btn-xs" style="color:var(--red);border-color:rgba(255,107,107,.3)"
               onclick="deleteLink('${l.id}')">Delete</button></td>
  </tr>`).join('');
}

function createLink() {
  const desc = ($('pl-desc')?.value   || '').trim();
  const amt  = Number($('pl-amount')?.value || 0);
  const email = ($('pl-email')?.value || '').trim().toLowerCase();
  if (!desc)           { toast('Please enter a description.', 'error'); return; }
  if (!amt || amt <= 0) { toast('Please enter a valid amount.', 'error'); return; }

  const params = new URLSearchParams({ pay_req: '1', n: A.user.name, r: A.user.reg, u: A.user.uni, d: desc, a: amt });
  if (email) params.set('e', email);
  const url    = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  const id     = Date.now().toString(36);
  const links  = getLinks();
  links.push({ id, stuId: A.user.id, desc, amount: amt, url, email: email || null, date: new Date().toISOString() });
  saveLinks(links);
  if ($('pl-desc'))   $('pl-desc').value   = '';
  if ($('pl-amount')) $('pl-amount').value = '';
  if ($('pl-email'))  $('pl-email').value  = '';
  toast('Payment link created!', 'success');
  loadLinks();
  prompt('Share this URL with the payer:', url);
}

function copyLink(url) {
  navigator.clipboard.writeText(url)
    .then(()  => toast('Link copied to clipboard!', 'success'))
    .catch(() => toast('Copy failed — please copy manually.', 'error'));
}

function deleteLink(id) {
  if (!confirm('Delete this payment link?')) return;
  saveLinks(getLinks().filter(l => l.id !== id));
  loadLinks();
  toast('Link deleted.', 'info');
}

/* ═══════════════════════════════════════════════════════════
   GUEST PAY
═══════════════════════════════════════════════════════════ */
function loadGuestPay(d) {
  const loader = $('loader');
  if (loader) loader.style.display = 'none';
  showScreen('guest');

  const set = (id, val) => { const el = $(id); if (el) el.textContent = val || '—'; };
  set('gp-name',  d.name);
  set('gp-reg',   d.reg);
  set('gp-uni',   uniName(d.uni));
  set('gp-desc',  d.desc);
  set('gp-amt',   fmw(d.amt));
  
  const fee   = Math.round(d.amt * getSysFee());
  const total = d.amt + fee;
  set('gp-fee',   fmw(fee));
  set('gp-total', fmw(total));
  set('gp-amount-display', fmw(total));
  
  const feePct = (getSysFee() * 100).toFixed(2);
  set('lbl-fee-guest', `Service Fee (${feePct}%)`);

  const emailRow = $('gp-email-row');
  if (d.email && emailRow) {
    emailRow.style.display = 'block';
    const emailEl = $('gp-email');
    if (emailEl) emailEl.textContent = d.email;
  } else if (emailRow) { emailRow.style.display = 'none'; }
}

/* ═══════════════════════════════════════════════════════════
   HISTORY
═══════════════════════════════════════════════════════════ */
function loadHistory() {
  const txs   = getTx().filter(t => t.stuId === A.user?.id).reverse();
  const tbody = $('hist-tbody');
  if (!tbody) return;
  if (!txs.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><span>${SVG.empty}</span><p>No transactions yet.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = txs.map(t => `<tr>
    <td class="primary mono small">${t.id}</td>
    <td class="small">${t.desc || '—'}</td>
    <td class="mono small">${t.invId}</td>
    <td class="small">${t.feeType || '—'}</td>
    <td class="mono teal">${fmw(t.grand)}</td>
    <td class="small">${fdt(t.ts)}</td>
    <td><span class="badge badge-ok">Paid</span></td>
    <td><button class="btn btn-ghost btn-xs" onclick="viewHistoryReceipt('${t.id}')">Receipt</button></td>
  </tr>`).join('');
}

function viewHistoryReceipt(txId) {
  const tx = getTx().find(t => t.id === txId);
  if (!tx) { toast('Receipt not found.', 'error'); return; }
  if (A.user?.role === 'student' && tx.stuId !== A.user.id) {
    toast('Access denied — this receipt belongs to another account.', 'error');
    return;
  }
  LS.set('up_last_rcpt', tx);
  fillReceipt(tx);
  go('receipt');
}

/* ═══════════════════════════════════════════════════════════
   ADMIN
═══════════════════════════════════════════════════════════ */
function loadAdash() {
  const txs  = getTx();
  const stus = getStu();
  const vol  = txs.reduce((a, t) => a + (t.amount || 0), 0);
  const fees = txs.reduce((a, t) => a + (t.fee    || 0), 0);

  const setA = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  setA('a-vol',  fmw(vol));
  setA('a-fees', fmw(fees));
  setA('a-txc',  txs.length);
  setA('a-stu',  stus.length);

  ['uni','fee'].forEach(k => { if (A.charts[k]) { A.charts[k].destroy(); A.charts[k] = null; } });
  if (typeof Chart === 'undefined') return;

  const bg6 = ['rgba(14, 165, 233, 0.8)','rgba(56, 189, 248, 0.8)','rgba(125, 211, 252, 0.8)','rgba(186, 230, 253, 0.8)','rgba(2, 132, 199, 0.8)','rgba(3, 105, 161, 0.8)'];
  const cc  = { grid:'#e2e8f0', text:'#64748b', bg:'#ffffff', border:'#e2e8f0' };

  const ubr = {};
  txs.forEach(t => { const s = uniShort(t.uniId); ubr[s] = (ubr[s] || 0) + (t.amount || 0); });
  const uniCanvas = $('uni-chart');
  if (uniCanvas && Object.keys(ubr).length) {
    A.charts.uni = new Chart(uniCanvas.getContext('2d'), {
      type: 'bar',
      data: { labels: Object.keys(ubr), datasets: [{ data: Object.values(ubr), backgroundColor: bg6, borderRadius: 4, barPercentage: .6 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: cc.bg, titleColor: '#0f172a', bodyColor: cc.text, borderColor: cc.border, borderWidth: 1, padding: 10, callbacks: { label: ctx => ' Volume: ' + fmw(ctx.parsed.y) } } },
        scales: {
          y: { beginAtZero: true, ticks: { color: cc.text, font: { size: 11 }, callback: v => fmw(v).replace('MWK ', '') }, grid: { color: cc.grid } },
          x: { ticks: { color: cc.text, font: { size: 11, weight: '600' } }, grid: { display: false } }
        }
      }
    });
  }

  const fbr = {};
  txs.forEach(t => { const k = t.feeType || 'Other'; fbr[k] = (fbr[k] || 0) + 1; });
  const feeCanvas = $('fee-chart');
  if (feeCanvas && Object.keys(fbr).length) {
    A.charts.fee = new Chart(feeCanvas.getContext('2d'), {
      type: 'doughnut',
      data: { labels: Object.keys(fbr), datasets: [{ data: Object.values(fbr), backgroundColor: bg6, borderColor: cc.bg, borderWidth: 3, hoverOffset: 4 }] },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '70%',
        plugins: { legend: { position: 'bottom', labels: { color: cc.text, usePointStyle: true, padding: 20, font: { size: 11 } } }, tooltip: { backgroundColor: cc.bg, titleColor: '#0f172a', bodyColor: cc.text, borderColor: cc.border, borderWidth: 1, padding: 10, callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed} txs` } } }
      }
    });
  }

  const rtb = $('a-recent');
  if (rtb) {
    rtb.innerHTML = [...txs].reverse().slice(0, 8).map(t => `<tr>
      <td class="primary mono small">${t.id}</td>
      <td>${t.stuName}</td>
      <td>${t.uniName || uniName(t.uniId)}</td>
      <td>${t.feeType || '—'}</td>
      <td class="mono teal">${fmw(t.grand)}</td>
      <td class="small">${fdt(t.ts)}</td>
      <td><span class="badge badge-ok">Paid</span></td>
    </tr>`).join('') || `<tr><td colspan="7"><div class="empty-state"><span>${SVG.empty}</span><p>No transactions yet</p></div></td></tr>`;
  }
}

function loadAtx() { A._allTx = [...getTx()].reverse(); renderAtx(A._allTx); }

function filterAtx() {
  const q = ($('a-search')?.value || '').toLowerCase();
  renderAtx(q ? A._allTx.filter(t =>
    [t.id, t.stuName, t.invId, t.reg, t.feeType, t.uniName]
      .some(v => (v || '').toLowerCase().includes(q))
  ) : A._allTx);
}

function renderAtx(txs) {
  A._filteredTx = txs;
  const tbody   = $('a-all-tbody');
  if (!tbody) return;
  tbody.innerHTML = txs.length
    ? txs.map(t => `<tr>
        <td class="primary mono small">${t.id}</td>
        <td>${t.stuName}</td>
        <td class="mono small">${t.reg}</td>
        <td>${t.uniName || uniName(t.uniId)}</td>
        <td>${t.feeType || '—'}</td>
        <td class="mono teal">${fmw(t.amount)}</td>
        <td class="mono amber">${fmw(t.fee)}</td>
        <td class="small">${fdt(t.ts)}</td>
        <td><button class="btn btn-ghost btn-xs" onclick="viewHistoryReceipt('${t.id}')">Receipt</button></td>
      </tr>`).join('')
    : `<tr><td colspan="9"><div class="empty-state"><span>${SVG.search}</span><p>No results found.</p></div></td></tr>`;
}

function exportTxCSV() {
  const data = A._filteredTx || A._allTx || [];
  if (!data.length) { toast('No transactions to export.', 'error'); return; }

  const headers = ['Transaction ID','Student Name','Reg No','University','Fee Type','Amount (MWK)','Fee (MWK)','Total Paid','Date','Status','PayChangu Ref'];
  const rows    = data.map(t =>
    [t.id, t.stuName, t.reg, t.uniName || uniName(t.uniId), t.feeType,
     t.amount, t.fee, t.grand, (t.ts || '').substring(0, 10), 'Paid', t.payRef || '']
    .map(v => `"${String(v).replace(/"/g,'""')}"`)
    .join(',')
  );

  const csv  = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `UNI-PAY_Transactions_${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('CSV exported!', 'success');
}

function loadAstudents() { A._allStu = [...getStu()].reverse(); renderAstudents(A._allStu); }

function filterAstudents() {
  const q = ($('as-search')?.value || '').toLowerCase();
  renderAstudents(q ? A._allStu.filter(s =>
    [s.id, s.name, s.reg, s.email, uniName(s.uni)].some(v => (v || '').toLowerCase().includes(q))
  ) : A._allStu);
}

function renderAstudents(stus) {
  const tbody = $('as-tbody');
  if (!tbody) return;
  tbody.innerHTML = stus.length
    ? stus.map(s => `<tr>
        <td class="primary mono small">${s.id}</td>
        <td>${s.name}</td>
        <td class="mono small">${s.reg}</td>
        <td>${uniShort(s.uni)}</td>
        <td>${s.email}</td>
        <td class="mono small">${s.phone}</td>
        <td class="small">${fdt(s.created)}${s.verified === false ? ' <span class="badge badge-warn">Unverified</span>' : ''}</td>
      </tr>`).join('')
    : `<tr><td colspan="7"><div class="empty-state"><span>${SVG.search}</span><p>No students found.</p></div></td></tr>`;
}

function loadAlinks() {
  const links = getLinks().reverse();
  const stus  = getStu();
  const tbody = $('alinks-tbody');
  if (!tbody) return;

  if (!links.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><span>${SVG.empty}</span><p>No active payment links.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = links.map(l => {
    const s = stus.find(x => x.id === l.stuId) || { name: 'Unknown', reg: '—' };
    return `<tr>
      <td class="primary mono small">${l.id}</td>
      <td>${s.name}<div class="small muted">${s.reg}</div></td>
      <td>${l.desc}</td>
      <td class="mono teal">${fmw(l.amount)}</td>
      <td class="small">${fdt(l.date)}</td>
      <td><button class="btn btn-ghost btn-xs"
                  onclick="deleteLinkAsAdmin('${l.id}')"
                  style="color:var(--red);border-color:rgba(255,107,107,.3)">Delete</button></td>
    </tr>`;
  }).join('');
}

function deleteLinkAsAdmin(id) {
  if (!confirm('Delete this payment link? The student will no longer be able to use it.')) return;
  saveLinks(getLinks().filter(l => l.id !== id));
  loadAlinks();
  toast('Payment link removed.', 'info');
}

/* ═══════════════════════════════════════════════════════════
   SETTINGS
═══════════════════════════════════════════════════════════ */
function loadSettings() {
  const u = A.user;
  if (!u) return;
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v || ''; };
  setVal('set-name',  u.name);
  setVal('set-phone', u.phone);
  setVal('set-email', u.email);
  setVal('set-reg',   u.reg);
  setVal('set-uni',   uniName(u.uni));

  const prev = $('set-avatar-prev');
  if (prev) {
    prev.innerHTML = '';
    if (u.avatar) prev.innerHTML = `<img src="${u.avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    else prev.textContent = u.name.charAt(0).toUpperCase();
  }
}

async function updateProfile(e) {
  e.preventDefault();
  const newName  = ($('set-name')?.value  || '').trim();
  const newPhone = ($('set-phone')?.value || '').trim();
  const newEmail = ($('set-email')?.value || '').trim();
  const pw       = $('set-pw')?.value         || '';
  const pwc      = $('set-pw-confirm')?.value || '';
  const fileIn   = $('set-file');

  if (!newName || !newPhone || !newEmail) { toast('All fields are required.', 'error'); return; }
  if (pw && pw !== pwc) { toast('New passwords do not match.', 'error'); return; }

  let avatarData = A.user.avatar;
  if (fileIn?.files[0]) {
    const file = fileIn.files[0];
    if (file.size > 2 * 1024 * 1024) { toast('Image too large — max 2 MB.', 'error'); return; }
    avatarData = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload  = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    }).catch(() => { toast('Failed to read image.', 'error'); return A.user.avatar; });
  }

  A.user.name = newName; A.user.phone = newPhone;
  A.user.email = newEmail; A.user.avatar = avatarData;
  if (pw) A.user.pw = hp(pw);
  setSess(A.user);

  const stus = getStu();
  const idx  = stus.findIndex(s => s.id === A.user.id);
  if (idx !== -1) {
    Object.assign(stus[idx], { name: newName, phone: newPhone, email: newEmail, avatar: avatarData });
    if (pw) stus[idx].pw = hp(pw);
    saveStu(stus);
  }

  if ($('set-pw'))         $('set-pw').value         = '';
  if ($('set-pw-confirm')) $('set-pw-confirm').value = '';

  const snEl = $('sb-name');
  const avEl = $('sb-avatar');
  if (snEl) snEl.textContent = newName;
  if (avEl) {
    avEl.innerHTML = '';
    if (avatarData) avEl.innerHTML = `<img src="${avatarData}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    else avEl.textContent = newName.charAt(0).toUpperCase();
  }

  loadSettings();
  toast('Profile updated!', 'success');
}

function askDeactivate() {
  if (!confirm('Deactivate your account?\nYou can reactivate it on your next login.')) return;
  const pw = prompt('Enter your password to confirm:');
  if (!pw) return;
  if (hp(pw) !== A.user.pw) { toast('Incorrect password.', 'error'); return; }
  const stus = getStu();
  const idx  = stus.findIndex(s => s.id === A.user.id);
  if (idx !== -1) { stus[idx].active = false; saveStu(stus); }
  toast('Account deactivated.', 'info');
  setTimeout(doLogout, 1000);
}

function askDelete() {
  if (!confirm('⚠️ This permanently removes your login access.\nTransaction history is preserved for auditing.\n\nContinue?')) return;
  const pw = prompt('Enter your password to confirm permanent deletion:');
  if (!pw) return;
  if (hp(pw) !== A.user.pw) { toast('Incorrect password.', 'error'); return; }
  saveStu(getStu().filter(s => s.id !== A.user.id));
  toast('Account deleted.', 'info');
  setTimeout(doLogout, 1000);
}

/* ═══════════════════════════════════════════════════════════
   ADMIN SETTINGS (Distinct)
═══════════════════════════════════════════════════════════ */
function loadAdminSettings() {
  const u = A.user;
  if (!u) return;
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v || ''; };
  setVal('aset-name',  u.name);
  setVal('aset-email', u.email);
  
  /* Load System Settings */
  const sys = LS.get('up_sys_config') || { fee: 0.45, email: 'support@unipay.mw', maint: false, reg: true };
  setVal('sys-fee',   sys.fee);
  setVal('sys-email', sys.email);
  if ($('sys-maint')) $('sys-maint').checked = !!sys.maint;
  if ($('sys-reg'))   $('sys-reg').checked   = !!sys.reg;
}

function updateSysSettings(e) {
  e.preventDefault();
  const fee = $('sys-fee')?.value;
  const em  = $('sys-email')?.value;
  if (!fee || !em) { toast('Please fill in required fields.', 'error'); return; }
  
  const sys = {
    fee: fee, email: em,
    maint: $('sys-maint')?.checked || false,
    reg:   $('sys-reg')?.checked   || false
  };
  LS.set('up_sys_config', sys);
  toast('System configuration saved.', 'success');
}

function updateAdminProfile(e) {
  e.preventDefault();
  const newName = ($('aset-name')?.value || '').trim();
  const pw      = $('aset-pw')?.value || '';
  const pwc     = $('aset-pw-confirm')?.value || '';

  if (!newName) { toast('Name is required.', 'error'); return; }
  if (pw && pw !== pwc) { toast('Passwords do not match.', 'error'); return; }

  A.user.name = newName;
  if (pw) A.user.pw = hp(pw); // hp is hash function defined at top
  setSess(A.user);
  
  // Update sidebar name
  const snEl = $('sb-name');
  if (snEl) snEl.textContent = newName;

  if ($('aset-pw')) $('aset-pw').value = '';
  if ($('aset-pw-confirm')) $('aset-pw-confirm').value = '';
  toast('Admin profile updated.', 'success');
}

/* ── Boot on DOM ready ───────────────────────────────────── */
window.addEventListener('DOMContentLoaded', boot);