const $ = (sel) => document.querySelector(sel);

// ── ESCAPE HTML (shared) ──────────────────────────────────────────
// BUG FIX: this used to build a <div>, set .textContent, then read back .innerHTML.
// That only escapes & < > (per the HTML text-serialization spec) — it does NOT escape
// straight quote characters. But escapeHtml() output is used everywhere to build
// double-quoted onclick="..." attributes out of user-supplied content (chat messages,
// DM text, confessions, marketplace listings, story captions, etc). Any message
// containing a literal " would close the onclick attribute early and let the rest of
// the message be interpreted as raw HTML/JS — a real stored-XSS / markup-breaking bug,
// not just cosmetic. Escaping " and ' explicitly (in addition to & < >) makes the output
// safe to embed in both HTML text nodes and quoted attribute values.
function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── ROLL CODE HELPERS ────────────────────────────────────────────
function extractRollCode(email) {
  if (!email) return null;
  const local = email.split('@')[0];
  const parts = local.split('.');
  if (parts.length >= 2) return parts[parts.length - 1].toLowerCase();
  return local.toLowerCase();
}

function extractFirstName(email) {
  if (!email) return null;
  const local = email.split('@')[0];
  const parts = local.split('.');
  if (parts.length >= 2) {
    const name = parts[0];
    return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
  }
  return null;
}

// ── LOCAL STORAGE KEYS ───────────────────────────────────────────
const LS = {
  theme:   'mujc_theme',
  session: 'mujc_session',
  profile: 'mujc_profile',
};

// ── ADMIN ────────────────────────────────────────────────────────
// BUG FIX: this was the only place "who is an admin" was defined, and it's a plain
// client-side JS array. The security rules (FIREBASE_RULES.json), however, gate the
// sensitive "ban a user" write on a completely different, separate check —
// root.child('admins').child(auth.uid).exists() — which reads from an '/admins/{uid}'
// node in the database. Nothing in this app ever wrote to that node, so even after
// adding your UID below, banUser() in extras.js would still fail with a silent
// permission-denied error. Firebase rules can't see this JS array, so both places
// need your UID:
//   1. Add your Firebase Auth UID to ADMIN_UIDS below (controls what the UI shows you)
//   2. In the Firebase console → Realtime Database, add: admins/<your-uid>: true
//      (controls what the server actually lets you write)
const ADMIN_UIDS = []; // Add your Firebase UID here

function isAdmin() {
  const user = firebase.auth().currentUser;
  return user && ADMIN_UIDS.includes(user.uid);
}

// ── DARK MODE ────────────────────────────────────────────────────
// Nova theme is designed dark-first (glass blur + gradients pop most against a dark
// backdrop), so first-time visitors default to dark; anyone who's already chosen a
// theme keeps their saved preference.
function getTheme() { return localStorage.getItem(LS.theme) || 'dark'; }
function setTheme(t) {
  localStorage.setItem(LS.theme, t);
  document.documentElement.classList.toggle('dark', t === 'dark');
}
function toggleTheme() { setTheme(getTheme() === 'dark' ? 'light' : 'dark'); }
function applyTheme()  { setTheme(getTheme()); }

// ── MUJ PROGRAMS ────────────────────────────────────────────────
const MUJ_PROGRAMS = {
  'B.Tech':         { duration: 4, courses: ['CSE','CSE (AI & ML)','CSE (Data Science)','CSE (Cyber Security)','CSE (IoT & IS)','CSE (CCE)','CSE (Biosciences)','Information Technology','Mechanical Engineering','Civil Engineering','Electrical Engineering','Electronics & Communication Engineering','Mechatronics Engineering','Biotechnology','Chemical Engineering','Robotics & AI','Fashion Technology'] },
  'M.Tech':         { duration: 2, courses: ['CSE','Cyber Security','Computational Biology','Structural Engineering','Mechanical Engineering'] },
  'BCA':            { duration: 3, courses: ['BCA'] },
  'MCA':            { duration: 2, courses: ['MCA'] },
  'BBA':            { duration: 3, courses: ['BBA','BBA (Business Analytics)'] },
  'MBA':            { duration: 2, courses: ['MBA (General)','MBA (Business Analytics)','MBA (Real Estate Management)','MBA (Finance)','MBA (Marketing)'] },
  'Integrated MBA': { duration: 5, courses: ['Integrated MBA'] },
  'B.Com':          { duration: 3, courses: ['B.Com (Hons.)','B.Com (Hons.) FinTech','B.Com (Hons.) Accounting (ACCA)'] },
  'M.Com':          { duration: 2, courses: ['M.Com (Financial Analysis)'] },
  'B.Sc':           { duration: 3, courses: ['B.Sc (Biotechnology)','B.Sc (Microbiology)','B.Sc (Physics)','B.Sc (Chemistry)','B.Sc (Mathematics)','B.Sc (Food Science & Technology)'] },
  'M.Sc':           { duration: 2, courses: ['M.Sc (Biotechnology)','M.Sc (Chemistry)','M.Sc (Mathematics)','M.Sc (Mathematics & Computing)','M.Sc (Physics)','M.Sc (Food Science & Technology)','M.Sc (Cyber Security)'] },
  'B.Arch':         { duration: 5, courses: ['B.Arch'] },
  'M.Arch':         { duration: 2, courses: ['M.Arch'] },
  'B.Des':          { duration: 4, courses: ['B.Des (Interior Design)','B.Des (Fashion Design)','B.Des (Communication Design)','B.Des (Interaction Design)'] },
  'M.Des':          { duration: 2, courses: ['M.Des (Fashion Design)','M.Des (Interior Design)'] },
  'BFA':            { duration: 4, courses: ['BFA (Applied Arts)'] },
  'LLB':            { duration: 3, courses: ['LLB (Hons.)'] },
  'LLM':            { duration: 1, courses: ['LLM'] },
  'BA':             { duration: 3, courses: ['BA (Hons.) English','BA (Hons.) Economics','BA (Hons.) Psychology','BA (Liberal Arts)','BA (Journalism & Mass Communication)'] },
  'MA':             { duration: 2, courses: ['MA (Economics)','MA (JMC)'] },
  'BHM':            { duration: 4, courses: ['BHM (Hotel Management)'] },
  'B.Pharm':        { duration: 4, courses: ['B.Pharm'] },
  'BPEd':           { duration: 4, courses: ['BPEd (Physical Education & Sports)'] },
  'Ph.D':           { duration: 3, courses: ['Ph.D (Engineering)','Ph.D (Management)','Ph.D (Sciences)','Ph.D (Humanities)','Ph.D (Law)','Ph.D (Design)'] },
};

function getBatchesForProgram(key) {
  const prog = MUJ_PROGRAMS[key];
  if (!prog) return [];
  const cur = new Date().getFullYear();
  const out = [];
  for (let s = 2011; s <= cur; s++) out.push(`${s}\u2013${s + prog.duration}`);
  return out.reverse();
}

function buildRoomKey(program, course, batch) {
  return [program, course, batch].join('_').replace(/[^a-zA-Z0-9_-]/g, '-');
}

// ── PROFILE ──────────────────────────────────────────────────────
function getProfile() {
  try {
    const raw = localStorage.getItem(LS.profile);
    return raw ? JSON.parse(raw) : { displayName:'Student', email:'', program:'', course:'', batch:'', rollCode:'' };
  } catch(e) { return { displayName:'Student', email:'', program:'', course:'', batch:'', rollCode:'' }; }
}
function setProfile(p) { localStorage.setItem(LS.profile, JSON.stringify(p)); }
function loginSession(email) { localStorage.setItem(LS.session, email); }
function logoutSession() { localStorage.removeItem(LS.session); localStorage.removeItem(LS.profile); }
function isLoggedIn() { return !!localStorage.getItem(LS.session); }

// ── FORMAT HELPERS ────────────────────────────────────────────────
function formatLastSeen(ts) {
  if (!ts) return 'Never';
  const diff = Date.now() - ts;
  if (diff < 60000)     return 'Just now';
  if (diff < 3600000)   return `${Math.floor(diff/60000)}m ago`;
  if (diff < 86400000)  return `${Math.floor(diff/3600000)}h ago`;
  return new Date(ts).toLocaleDateString('en-IN');
}

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024)    return bytes + ' B';
  if (bytes < 1048576) return (bytes/1024).toFixed(1) + ' KB';
  return (bytes/1048576).toFixed(1) + ' MB';
}

function getFileIcon(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  const m = { pdf:'📄',doc:'📝',docx:'📝',ppt:'📊',pptx:'📊',xls:'📈',xlsx:'📈',
               txt:'📃',md:'📃',jpg:'🖼️',jpeg:'🖼️',png:'🖼️',gif:'🖼️',svg:'🖼️',
               webp:'🖼️',mp4:'🎬',mov:'🎬',mkv:'🎬',mp3:'🎵',wav:'🎵',
               zip:'🗜️',rar:'🗜️',py:'💻',java:'💻',cpp:'💻',js:'💻',html:'🌐',css:'🎨',json:'🔧' };
  return m[ext] || '📁';
}

// ── NOTIFICATIONS ────────────────────────────────────────────────
async function requestNotificationPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied')  return false;
  return (await Notification.requestPermission()) === 'granted';
}

function showNotification(title, body) {
  if (Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible') return;
  try { new Notification(title, { body }); } catch(e) {}
}

// ── LAST SEEN ────────────────────────────────────────────────────
function updateLastSeen() {
  const user = firebase.auth().currentUser;
  if (user) firebase.database().ref(`users/${user.uid}/lastSeen`).set(Date.now());
}
setInterval(() => { if (isLoggedIn()) updateLastSeen(); }, 120000);

// ── PUTER LOGIN GATE (shared by every upload feature) ──────────────
// Every feature that uploads a file/photo/video (chat attachments, DM attachments,
// profile photo, story image, resource uploads) stores it via Puter's free cloud
// storage — that's a SEPARATE account system from the MujConnects/Firebase login, so a
// student can be fully logged into MujConnects but not yet linked to Puter. Instead of
// each upload silently failing (or throwing a confusing error) the first time someone
// tries it, this checks Puter's own sign-in state up front and, if needed, shows one
// friendly popup explaining what's happening and why (no college email required — any
// free Puter account works, it's just where the file bytes live) before the file picker
// ever proceeds. Call `await ensurePuterAuth()` as the very first thing inside any
// upload handler; it resolves true once Puter is ready to accept uploads (either it
// already was, or the student just signed in), and resolves false if they backed out —
// in which case the calling code should abort without attempting the upload.
function ensurePuterAuth() {
  return new Promise((resolve) => {
    if (typeof puter === 'undefined' || !puter.auth) { resolve(true); return; } // Puter script didn't load — fail open rather than block the feature entirely
    let alreadySignedIn = false;
    try { alreadySignedIn = puter.auth.isSignedIn(); } catch (e) { alreadySignedIn = false; }
    if (alreadySignedIn) { resolve(true); return; }
    showPuterLoginPopup(resolve);
  });
}

function showPuterLoginPopup(resolve) {
  // Guard against stacking multiple popups if several uploads are triggered in quick succession
  const existing = document.getElementById('puterAuthPopup');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'puterAuthPopup';
  overlay.className = 'fixed inset-0 z-50 flex items-center justify-center p-4';
  overlay.innerHTML = `
    <div class="absolute inset-0 bg-black/55 backdrop-blur-sm"></div>
    <div class="glass-solid relative max-w-sm w-full rounded-3xl p-6 text-center pop-in">
      <div class="w-14 h-14 rounded-full hero-panel flex items-center justify-center text-2xl mx-auto mb-4">📁</div>
      <h3 class="text-lg font-bold mb-2">One quick step before uploading</h3>
      <p class="text-sm mb-1" style="color:var(--muted)">
        Photos, files & videos are stored on free cloud storage — for that you need to be
        signed in with <strong style="color:var(--text)">any account</strong>.
      </p>
      <p class="text-xs badge-nova inline-block px-3 py-1.5 mt-2 mb-5">
        No need to use your college mail ID — any account works
      </p>
      <button id="puterLoginBtn" class="w-full btn-nova py-3 text-sm">Click here to Login</button>
      <button id="puterCancelBtn" class="w-full btn-ghost py-2.5 text-sm mt-2">Not now</button>
    </div>
  `;
  document.body.appendChild(overlay);

  const cleanup = () => { const el = document.getElementById('puterAuthPopup'); if (el) el.remove(); };

  document.getElementById('puterCancelBtn').onclick = () => { cleanup(); resolve(false); };
  overlay.querySelector('.absolute.inset-0').onclick = () => { cleanup(); resolve(false); };

  document.getElementById('puterLoginBtn').onclick = async (e) => {
    // signIn() opens a popup and MUST be called directly from a user click — this handler
    // is exactly that, so don't add any await/async detour before calling it.
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Waiting for login...';
    try {
      await puter.auth.signIn();
      cleanup();
      resolve(true);
    } catch (err) {
      // User closed the Puter popup without finishing sign-in, or it failed
      btn.disabled = false;
      btn.textContent = 'Click here to Login';
    }
  };
}
