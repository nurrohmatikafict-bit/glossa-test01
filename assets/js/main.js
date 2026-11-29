/* =========================================================
   GLOSSA - CORE APPLICATION LOGIC
   File: assets/js/main.js
   ========================================================= */

// 1. AUTH GATE & PUBLIC PAGES REGISTRY
const PUBLIC_PAGES = [
  '',
  'index',
  'index.html',
  'home',
  'home.html',
  'login',
  'login.html',
  'register',
  'register.html',
  'forgot-password',
  'forgot-password.html',
  'admin-login',
  'admin-login.html',
  'admin',
  'admin.html'
];

(function enforceSignInGate() {
  // Layer 1: Inline bypass flags
  if (window.__GLOSSA_IS_PUBLIC === true) return;
  if (document.querySelector('meta[name="auth-public"][content="true"]')) return;

  // Layer 2: Clean path & segment parsing (handles trailing slashes, clean URLs, params, hash)
  const rawPath = (window.location.pathname || '').split('?')[0].split('#')[0];
  const segments = rawPath.split('/').filter(Boolean);
  const lastSegment = segments.length ? segments[segments.length - 1].toLowerCase() : '';
  const cleanPage = lastSegment.replace(/\.html$/, '');

  if (PUBLIC_PAGES.includes(cleanPage) || PUBLIC_PAGES.includes(lastSegment)) {
    return;
  }

  // Layer 3: Protected page check
  if (!getCurrentUser()) {
    sessionStorage.setItem(
      'glossa_auth_notice',
      'Silakan Sign In terlebih dahulu untuk mengakses fitur GLOSSA.'
    );
    window.location.href = 'login.html';
  }
})();

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('glossa_user'));
  } catch (e) {
    return null;
  }
}

function getUserStorageKey(baseKey) {
  const user = getCurrentUser();
  if (!user || !user.email) return null;
  const safeEmail = user.email.trim().toLowerCase();
  return `glossa_${safeEmail}_${baseKey}`;
}

function requireLoginAction(msg = 'Silakan Sign In terlebih dahulu untuk melanjutkan.') {
  sessionStorage.setItem('glossa_auth_notice', msg);
  window.location.href = 'login.html';
}

// 2. TOGGLE SHOW/HIDE PASSWORD
function togglePasswordVisibility(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';
  if (btnEl) {
    btnEl.innerHTML = isHidden
      ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>'
      : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  }
}

// 3. CREATE ACCOUNT & SIGN IN VALIDATION
function validatePasswordRules(password) {
  return {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password)
  };
}

function updatePasswordChecklistUI(password) {
  const rules = validatePasswordRules(password);
  const map = [
    { id: 'ruleLen', ok: rules.minLength, text: 'Minimal 8 karakter' },
    { id: 'ruleCap', ok: rules.hasUpper, text: 'Mengandung huruf kapital' },
    { id: 'ruleNum', ok: rules.hasNumber, text: 'Mengandung angka' }
  ];

  map.forEach((item) => {
    const el = document.getElementById(item.id);
    if (!el) return;
    el.classList.toggle('valid', item.ok);
    el.innerHTML = item.ok
      ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> ${item.text}`
      : item.text;
  });
}

function calculateAgeFromDOB(dobString) {
  const birthDate = new Date(dobString);
  if (isNaN(birthDate.getTime())) return -1;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
}

async function handleRegister(event) {
  event.preventDefault();
  const fullName = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const dob = document.getElementById('regDob').value;
  const password = document.getElementById('regPassword').value;
  const errorBox = document.getElementById('registerErrorAlert');

  if (!fullName || !email || !dob) {
    if (errorBox) {
      errorBox.style.display = 'block';
      errorBox.textContent = 'Mohon lengkapi nama lengkap, email, dan tanggal lahir Anda.';
    }
    return;
  }

  const age = calculateAgeFromDOB(dob);
  if (age < 15 || age > 50) {
    if (errorBox) {
      errorBox.style.display = 'block';
      errorBox.textContent = `Pendaftaran GLOSSA hanya diizinkan untuk pengguna berusia antara 15 hingga 50 tahun (usia Anda saat ini: ${age} tahun).`;
    }
    return;
  }

  const pw = validatePasswordRules(password);
  if (!pw.minLength || !pw.hasUpper || !pw.hasNumber) {
    if (errorBox) {
      errorBox.style.display = 'block';
      errorBox.textContent = 'Kata sandi harus minimal 8 karakter, mengandung huruf kapital, dan mengandung angka.';
    }
    return;
  }

  if (errorBox) errorBox.style.display = 'none';

  // Synchronize with real PHP & MariaDB backend
  try {
    const res = await fetch('api/auth.php?action=register', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: fullName,
        email: email,
        password: password,
        birth_date: dob
      })
    });
    const result = await res.json();
    if (!result.success) {
      if (errorBox) {
        errorBox.style.display = 'block';
        errorBox.textContent = result.error || 'Pendaftaran gagal. Silakan coba lagi.';
      }
      return;
    }

    const u = result.user || {};
    const newUser = {
      name: u.name || fullName,
      email: u.email || email,
      avatar: u.avatar || '',
      dob: u.birth_date || dob,
      age: u.age || age,
      joinedAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
    };
    localStorage.setItem('glossa_user', JSON.stringify(newUser));
    window.location.href = 'dashboard.html';
  } catch (backendErr) {
    console.error('Backend registration error:', backendErr);
    if (errorBox) {
      errorBox.style.display = 'block';
      errorBox.textContent = 'Gagal terhubung ke server backend.';
    }
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorBox = document.getElementById('loginErrorAlert');

  if (!email || !password) {
    if (errorBox) {
      errorBox.style.display = 'block';
      errorBox.textContent = 'Mohon masukkan email dan kata sandi Anda.';
    }
    return;
  }

  // Real PHP & MariaDB backend authentication
  try {
    const res = await fetch('api/auth.php?action=login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password })
    });
    const result = await res.json();
    if (result.success && result.user) {
      const u = result.user;
      const userObj = {
        name: u.name || email.split('@')[0],
        email: u.email,
        avatar: u.avatar || '',
        dob: u.birth_date || '2005-05-14',
        age: u.age || calculateAgeFromDOB(u.birth_date) || 21
      };
      localStorage.setItem('glossa_user', JSON.stringify(userObj));
      window.location.href = 'dashboard.html';
      return;
    } else {
      if (errorBox) {
        errorBox.style.display = 'block';
        errorBox.textContent = result.error || 'Email atau kata sandi tidak sesuai.';
      }
      return;
    }
  } catch (backendErr) {
    console.error('Backend login error:', backendErr);
    if (errorBox) {
      errorBox.style.display = 'block';
      errorBox.textContent = 'Terjadi kesalahan koneksi ke server.';
    }
  }
}

async function handleLogout() {
  try {
    await fetch('api/auth.php?action=logout');
  } catch (e) {}
  localStorage.removeItem('glossa_user');
  window.location.href = 'index.html';
}

// 4. ACTIVE BEAUTY RESULT (TERIKAT PER AKUN LOGIN)
function hasCompletedScan() {
  const key = getUserStorageKey('has_real_scan');
  if (!key) return false;
  return localStorage.getItem(key) === 'true';
}

function getActiveBeautyResult() {
  const user = getCurrentUser();
  if (!user) {
    return {
      isScanned: false,
      undertone: 'Cool',
      faceShape: 'Oval',
      skinDepth: 'Light Medium',
      userPhoto: ''
    };
  }

  const rawUt = localStorage.getItem(getUserStorageKey('undertone')) || 'Cool';
  let undertone = 'Cool';
  if (rawUt.toLowerCase().includes('neutral')) undertone = 'Neutral';
  else if (rawUt.toLowerCase().includes('warm')) undertone = 'Warm';

  const rawShape = localStorage.getItem(getUserStorageKey('faceshape')) || 'Oval';
  const validShapes = ['Square', 'Heart', 'Oblong', 'Diamond', 'Oval', 'Round'];
  const faceShape = validShapes.find((s) => s.toLowerCase() === rawShape.toLowerCase()) || 'Oval';

  return {
    isScanned: hasCompletedScan(),
    undertone,
    faceShape,
    skinDepth: localStorage.getItem(getUserStorageKey('skindepth')) || 'Light Medium',
    userPhoto: localStorage.getItem(getUserStorageKey('user_photo')) || ''
  };
}

function saveUserScanResult({ undertone, faceShape, skinDepth, photoDataUrl, source = 'AI Camera Scan' }) {
  const user = getCurrentUser();
  if (!user || !user.email) return;

  localStorage.setItem(getUserStorageKey('has_real_scan'), 'true');
  localStorage.setItem(getUserStorageKey('undertone'), undertone);
  localStorage.setItem(getUserStorageKey('faceshape'), faceShape);
  localStorage.setItem(getUserStorageKey('skindepth'), skinDepth);
  if (photoDataUrl) {
    localStorage.setItem(getUserStorageKey('user_photo'), photoDataUrl);
  }

  const historyKey = getUserStorageKey('scan_history');
  let historyList = [];
  try {
    historyList = JSON.parse(localStorage.getItem(historyKey)) || [];
  } catch (e) {}

  historyList.unshift({
    id: 'scan-' + Date.now(),
    undertone,
    faceShape,
    skinDepth,
    photoDataUrl: photoDataUrl || '',
    source,
    date: new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  });

  localStorage.setItem(historyKey, JSON.stringify(historyList.slice(0, 20)));
}

// 5. SAVED ITEMS (TERIKAT PER AKUN LOGIN)
function getSavedItems() {
  const key = getUserStorageKey('saved_items');
  if (!key) return [];
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch (e) {
    return [];
  }
}

function isItemSaved(id) {
  return getSavedItems().some((item) => item.id === id);
}

function toggleSaveItem(itemObj, btnEl) {
  const key = getUserStorageKey('saved_items');
  if (!key) {
    requireLoginAction();
    return;
  }

  let saved = getSavedItems();
  const existsIdx = saved.findIndex((i) => i.id === itemObj.id);
  if (existsIdx >= 0) {
    saved.splice(existsIdx, 1);
    if (btnEl) {
      btnEl.textContent = 'Simpan Panduan Warna';
      btnEl.classList.remove('active');
    }
  } else {
    saved.unshift(itemObj);
    if (btnEl) {
      btnEl.textContent = 'Tersimpan';
      btnEl.classList.add('active');
    }
  }
  localStorage.setItem(key, JSON.stringify(saved));

  const counterEl = document.getElementById('bentoSavedCountVal');
  if (counterEl) {
    counterEl.textContent = `${saved.length} Tersimpan`;
  }
}

function handleToggleSaveEncoded(btnEl) {
  try {
    const raw = btnEl.getAttribute('data-save');
    if (!raw) return;
    const itemObj = JSON.parse(decodeURIComponent(raw));
    toggleSaveItem(itemObj, btnEl);
  } catch (e) {
    console.error('Gagal menyimpan panduan warna:', e);
  }
}

function removeSavedItemById(id, activeFilter = 'all') {
  const key = getUserStorageKey('saved_items');
  if (!key) return;
  const filtered = getSavedItems().filter((item) => item.id !== id);
  localStorage.setItem(key, JSON.stringify(filtered));
  renderSavedItems(activeFilter);
}

function renderSavedItems(filterType = 'all') {
  const container = document.getElementById('savedItemsContainer');
  if (!container) return;

  const user = getCurrentUser();
  if (!user) {
    container.innerHTML = `<div class="panel-box" style="grid-column:1/-1; text-align:center; padding:36px;">Silakan Sign In terlebih dahulu untuk melihat item tersimpan.</div>`;
    return;
  }

  let list = getSavedItems();
  if (filterType && filterType !== 'all') {
    list = list.filter((item) => {
      const t = (item.type || '').toLowerCase();
      if (filterType === 'outfit') return t === 'outfit' || t === 'wardrobe';
      return t === filterType.toLowerCase();
    });
  }

  if (list.length === 0) {
    container.innerHTML = `
      <div class="panel-box" style="grid-column:1/-1; text-align:center; padding:44px 24px;">
        <div style="font-size:34px; margin-bottom:8px;">♥</div>
        <h3 style="font-size:24px; margin-bottom:6px;">Belum Ada Item Tersimpan</h3>
        <p style="font-size:13.5px; color:var(--text-muted); margin-bottom:18px;">
          Anda belum menyimpan panduan warna outfit, produk makeup, atau tutorial pada kategori ini.
        </p>
        <a href="dashboard.html" class="btn-primary btn-sm">Jelajahi Rekomendasi</a>
      </div>
    `;
    return;
  }

  container.innerHTML = list
    .map(
      (item) => `
      <div class="item-card">
        <div>
          <span class="item-brand">${item.type || 'Saved Guide'}</span>
          <div class="item-title" style="margin-top:6px;">${item.title}</div>
          <div class="item-sub">${item.subtitle || ''}</div>
        </div>
        <div style="display:flex; gap:8px; margin-top:12px;">
          <a href="dashboard.html" class="btn-outline btn-sm" style="flex:1;">Lihat</a>
          <button type="button" class="btn-primary btn-sm" onclick="removeSavedItemById('${item.id}', '${filterType}')">Hapus</button>
        </div>
      </div>
    `
    )
    .join('');
}

// 6. UNDERTONE CORE COLORS & SLIDER
let currentUtSlideIndex = 0;

function renderUndertoneCoreColors(containerId, activeUndertone = null) {
  const container = document.getElementById(containerId);
  if (!container || typeof GLOSSA_DATA === 'undefined') return;
  const res = getActiveBeautyResult();

  if (containerId !== 'dashUndertoneCoreColors') {
    const currentUt = activeUndertone || res.undertone || 'Cool';
    const palette = GLOSSA_DATA.undertoneCoreColors[currentUt] || GLOSSA_DATA.undertoneCoreColors.Cool;
    const isScannedActive = res.isScanned && currentUt.toLowerCase() === res.undertone.toLowerCase();

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:18px;">
        <div style="max-width:540px;">
          <span class="badge-pill">${isScannedActive ? 'ACTIVE PROFILE • ' : 'PREVIEW PALET • '}${currentUt.toUpperCase()} UNDERTONE</span>
          <h3 style="font-size:24px; margin:8px 0 4px;">${palette.label}</h3>
          <p style="font-size:13px; color:var(--text-muted); line-height:1.55;">
            ${palette.description}
          </p>
          <div style="margin-top:10px; font-size:12.5px; color:var(--burgundy); font-weight:700;">
            ${isScannedActive ? `Face Shape: ${res.faceShape} Face • Skin Depth: ${res.skinDepth}` : `Contoh Palet Referensi (${currentUt})`}
          </div>
        </div>
        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
          ${palette.colors
            .map(
              (c) => `
            <div style="text-align:center;">
              <div style="width:42px; height:42px; border-radius:50%; background:${c.hex}; border:2px solid #FFFFFF; box-shadow:0 4px 12px rgba(0,0,0,0.12); margin:0 auto 5px;"></div>
              <div style="font-size:10.5px; font-weight:700; color:var(--text-dark);">${c.name}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
    return;
  }

  // TAMPILAN SLIDER DASHBOARD (Cool, Warm, Neutral)
  const undertones = ['Cool', 'Warm', 'Neutral'];
  let defaultIdx = 0;
  if (res.isScanned && res.undertone) {
    const foundIdx = undertones.findIndex((u) => u.toLowerCase() === res.undertone.toLowerCase());
    if (foundIdx !== -1) defaultIdx = foundIdx;
  }
  if (activeUndertone) {
    const foundIdx = undertones.findIndex((u) => u.toLowerCase() === activeUndertone.toLowerCase());
    if (foundIdx !== -1) defaultIdx = foundIdx;
  }
  currentUtSlideIndex = defaultIdx;

  const slidesHTML = undertones
    .map((ut, idx) => {
      const pal = GLOSSA_DATA.undertoneCoreColors[ut] || GLOSSA_DATA.undertoneCoreColors.Cool;
      const isScannedActive = res.isScanned && ut.toLowerCase() === res.undertone.toLowerCase();

      return `
        <div class="undertone-slide" data-ut="${ut}" style="flex:0 0 100%; width:100%; scroll-snap-align:start; box-sizing:border-box; padding:6px 96px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:20px;">
            <div style="max-width:540px;">
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                <span class="badge-pill">${isScannedActive ? 'ACTIVE PROFILE • ' : 'PREVIEW PALET • '}${ut.toUpperCase()} UNDERTONE</span>
                <span style="font-size:11.5px; color:var(--text-muted); font-weight:600;">(Slide ${idx + 1} dari 3)</span>
              </div>
              <h3 style="font-size:24px; margin:8px 0 6px;">${pal.label}</h3>
              <p style="font-size:13px; color:var(--text-muted); line-height:1.55; margin:0 0 10px;">
                ${pal.description}
              </p>
              <div style="font-size:12.5px; color:var(--burgundy); font-weight:700;">
                ${isScannedActive ? `Face Shape: ${res.faceShape} Face • Skin Depth: ${res.skinDepth}` : `Contoh Palet Referensi (${ut}) • Lakukan AI Face Scan untuk palet personal Anda`}
              </div>
            </div>
            <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
              ${pal.colors
                .map(
                  (c) => `
                <div style="text-align:center;">
                  <div style="width:44px; height:44px; border-radius:50%; background:${c.hex}; border:2px solid #FFFFFF; box-shadow:0 4px 12px rgba(0,0,0,0.12); margin:0 auto 5px;"></div>
                  <div style="font-size:10.5px; font-weight:700; color:var(--text-dark);">${c.name}</div>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div style="position:relative; width:100%; overflow:hidden;">
      <!-- TOMBOL PANAH SIMPEL DI CARD (JAUH DI UJUNG LUAR) -->
      <button
        type="button"
        onclick="slideUndertonePrev(true)"
        aria-label="Undertone Sebelumnya"
        class="ut-slider-arrow"
        style="position:absolute; left:0px; top:50%; transform:translateY(-50%); z-index:10; background:transparent; border:none; box-shadow:none; cursor:pointer;"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </button>

      <button
        type="button"
        onclick="slideUndertoneNext(true)"
        aria-label="Undertone Selanjutnya"
        class="ut-slider-arrow"
        style="position:absolute; right:0px; top:50%; transform:translateY(-50%); z-index:10; background:transparent; border:none; box-shadow:none; cursor:pointer;"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
      </button>

      <!-- TRACK SLIDER (SWIPEABLE) -->
      <div
        id="undertoneSliderTrack"
        style="display:flex; overflow-x:auto; scroll-snap-type:x mandatory; scroll-behavior:smooth; -webkit-overflow-scrolling:touch; scrollbar-width:none; cursor:grab; user-select:none;"
      >
        ${slidesHTML}
      </div>

      <!-- KONTROL BAWAH: HANYA INDIKATOR DOTS -->
      <div style="display:flex; justify-content:center; align-items:center; margin-top:14px; padding-top:10px; border-top:1px solid #F0E4E2;">
        <div style="display:flex; gap:8px; align-items:center;" id="undertoneSliderDots">
          <span class="ut-dot ${defaultIdx === 0 ? 'active' : ''}" onclick="slideToUndertone(0, true, true)" style="display:inline-block; width:${defaultIdx === 0 ? '24px' : '8px'}; height:8px; border-radius:${defaultIdx === 0 ? '999px' : '50%'}; background:${defaultIdx === 0 ? 'var(--burgundy)' : '#D6C4C7'}; cursor:pointer; transition:all 0.25s ease;"></span>
          <span class="ut-dot ${defaultIdx === 1 ? 'active' : ''}" onclick="slideToUndertone(1, true, true)" style="display:inline-block; width:${defaultIdx === 1 ? '24px' : '8px'}; height:8px; border-radius:${defaultIdx === 1 ? '999px' : '50%'}; background:${defaultIdx === 1 ? 'var(--burgundy)' : '#D6C4C7'}; cursor:pointer; transition:all 0.25s ease;"></span>
          <span class="ut-dot ${defaultIdx === 2 ? 'active' : ''}" onclick="slideToUndertone(2, true, true)" style="display:inline-block; width:${defaultIdx === 2 ? '24px' : '8px'}; height:8px; border-radius:${defaultIdx === 2 ? '999px' : '50%'}; background:${defaultIdx === 2 ? 'var(--burgundy)' : '#D6C4C7'}; cursor:pointer; transition:all 0.25s ease;"></span>
        </div>
      </div>
    </div>
  `;

  initUndertoneSliderEvents(defaultIdx);
}

let utSliderAutoPlayTimer = null;
let isProgrammaticScroll = false;
let programmaticScrollTimeout = null;

function startUndertoneAutoPlay() {
  stopUndertoneAutoPlay();
  utSliderAutoPlayTimer = setInterval(() => {
    slideUndertoneNext(false);
  }, 3000);
}

function stopUndertoneAutoPlay() {
  if (utSliderAutoPlayTimer) {
    clearInterval(utSliderAutoPlayTimer);
    utSliderAutoPlayTimer = null;
  }
}

function slideToUndertone(index, smooth = true, userInitiated = false) {
  const track = document.getElementById('undertoneSliderTrack');
  if (!track) return;
  const clampedIdx = Math.max(0, Math.min(2, index));
  currentUtSlideIndex = clampedIdx;

  isProgrammaticScroll = true;
  clearTimeout(programmaticScrollTimeout);
  programmaticScrollTimeout = setTimeout(() => {
    isProgrammaticScroll = false;
  }, 600);

  const slideWidth = track.clientWidth || track.offsetWidth || 800;
  track.scrollTo({
    left: clampedIdx * slideWidth,
    behavior: smooth ? 'smooth' : 'auto'
  });
  updateUndertoneSlideControls(clampedIdx);

  if (userInitiated) {
    stopUndertoneAutoPlay();
    setTimeout(startUndertoneAutoPlay, 5000);
  }
}

function slideUndertonePrev(userInitiated = false) {
  slideToUndertone((currentUtSlideIndex - 1 + 3) % 3, true, userInitiated);
}

function slideUndertoneNext(userInitiated = false) {
  slideToUndertone((currentUtSlideIndex + 1) % 3, true, userInitiated);
}

function updateUndertoneSlideControls(index) {
  currentUtSlideIndex = index;
  const undertones = ['Cool', 'Warm', 'Neutral'];
  const activeUt = undertones[index];

  const dots = document.querySelectorAll('#undertoneSliderDots .ut-dot');
  dots.forEach((dot, i) => {
    const isActive = i === index;
    dot.style.width = isActive ? '22px' : '8px';
    dot.style.borderRadius = isActive ? '999px' : '50%';
    dot.style.background = isActive ? 'var(--burgundy)' : '#D6C4C7';
  });

  const makeupFilterBtn = document.querySelector(`#dashMakeupUtFilter .filter-chip-btn[data-ut="${activeUt}"]`);
  document.querySelectorAll('#dashMakeupUtFilter .filter-chip-btn').forEach((b) => b.classList.remove('active'));
  if (makeupFilterBtn) makeupFilterBtn.classList.add('active');

  renderDashboardMakeupGrid(activeUt);
}

function initUndertoneSliderEvents(initialIdx = 0) {
  const track = document.getElementById('undertoneSliderTrack');
  if (!track) return;

  if (initialIdx > 0) {
    setTimeout(() => {
      slideToUndertone(initialIdx, false);
    }, 50);
  }

  // Mulai swipe otomatis (auto-play) langsung
  startUndertoneAutoPlay();

  // Scroll listener hanya aktif untuk manual gesture (abaikan saat animasi terprogram)
  let scrollTimeout;
  track.addEventListener('scroll', () => {
    if (isProgrammaticScroll) return;
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      if (isProgrammaticScroll || !track || track.clientWidth === 0) return;
      const idx = Math.round(track.scrollLeft / track.clientWidth);
      if (idx !== currentUtSlideIndex && idx >= 0 && idx < 3) {
        updateUndertoneSlideControls(idx);
      }
    }, 80);
  }, { passive: true });

  // Jeda saat disentuh langsung di layar
  track.addEventListener('touchstart', () => {
    stopUndertoneAutoPlay();
  }, { passive: true });

  track.addEventListener('touchend', () => {
    setTimeout(startUndertoneAutoPlay, 4000);
  }, { passive: true });

  let isDown = false;
  let startX = 0;
  let initialScrollLeft = 0;

  track.addEventListener('mousedown', (e) => {
    stopUndertoneAutoPlay();
    isDown = true;
    track.style.cursor = 'grabbing';
    startX = e.pageX - track.offsetLeft;
    initialScrollLeft = track.scrollLeft;
  });

  window.addEventListener('mouseup', () => {
    if (!isDown) return;
    isDown = false;
    if (track) {
      track.style.cursor = 'grab';
      const idx = Math.round(track.scrollLeft / track.clientWidth);
      slideToUndertone(idx, true, true);
    }
  });

  track.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = (x - startX) * 1.2;
    track.scrollLeft = initialScrollLeft - walk;
  });
}

// 7. FACE SHAPE CHARACTERS & PLACEMENT TIPS
const FACE_SHAPE_INFO = {
  Oval: { title: 'Oval Face', tagline: 'Proporsi seimbang dengan garis rahang melengkung lembut.' },
  Round: { title: 'Round Face', tagline: 'Pipi penuh melengkung dengan lebar dan panjang wajah hampir seimbang.' },
  Square: { title: 'Square Face', tagline: 'Garis rahang tegas dengan lebar dahi dan rahang proporsional.' },
  Heart: { title: 'Heart Face', tagline: 'Dahi lebih lebar dengan tulang pipi tinggi meruncing ke dagu.' },
  Diamond: { title: 'Diamond Face', tagline: 'Tulang pipi menonjol dengan dahi dan garis dagu lebih ramping.' },
  Oblong: { title: 'Oblong Face', tagline: 'Proporsi vertikal memanjang dengan garis pipi lurus anggun.' }
};

const FACE_SHAPE_MODEL_IMAGES = {
  Oval: 'assets/images/oval-face-shape.jpg',
  Round: 'assets/images/round-face-shape.jpg',
  Square: 'assets/images/square-face-shape.jpg',
  Heart: 'assets/images/heart-face-shape.jpg',
  Diamond: 'assets/images/diamond-face-shape.jpg',
  Oblong: 'assets/images/oblong-face-shape.jpg'
};

function getFigmaFaceIllustrationHTML(shape, focusZone = 'all', size = 128) {
  const uid = `${shape}-${focusZone}-${Math.floor(Math.random() * 1000000)}`;
  const slug = shape.toLowerCase();
  const primarySrc = FACE_SHAPE_MODEL_IMAGES[shape] || `assets/images/faceshape-${slug}.jpeg`;

  const facePaths = {
    Oval: 'M53,51 C53,29 107,29 107,51 C109,84 99,115 80,123 C61,115 51,84 53,51 Z',
    Round: 'M48,54 C48,31 112,31 112,54 C115,85 104,114 80,119 C56,114 45,85 48,54 Z',
    Square: 'M50,48 C50,29 110,29 110,48 L111,93 L98,117 L62,117 L49,93 Z',
    Heart: 'M47,50 C47,28 113,28 113,50 C112,80 96,109 80,125 C64,109 48,80 47,50 Z',
    Diamond: 'M56,46 C59,29 101,29 104,46 L114,74 L98,112 L80,124 L62,112 L46,74 Z',
    Oblong: 'M55,42 C55,24 105,24 105,42 L106,96 C104,118 93,127 80,129 C67,127 56,118 54,96 Z'
  };

  const contourZones = {
    Oval: `<ellipse cx="57" cy="80" rx="5" ry="14" transform="rotate(20 57 80)" fill="#9E654A" opacity="0.48"/><ellipse cx="103" cy="80" rx="5" ry="14" transform="rotate(-20 103 80)" fill="#9E654A" opacity="0.48"/>`,
    Round: `<path d="M50,52 Q46,85 60,110" stroke="#9E654A" stroke-width="7.5" stroke-linecap="round" fill="none" opacity="0.48"/><path d="M110,52 Q114,85 100,110" stroke="#9E654A" stroke-width="7.5" stroke-linecap="round" fill="none" opacity="0.48"/>`,
    Square: `<ellipse cx="56" cy="45" rx="8" ry="5.5" transform="rotate(-24 56 45)" fill="#9E654A" opacity="0.48"/><ellipse cx="104" cy="45" rx="8" ry="5.5" transform="rotate(24 104 45)" fill="#9E654A" opacity="0.48"/><ellipse cx="58" cy="105" rx="8.5" ry="4.5" transform="rotate(34 58 105)" fill="#9E654A" opacity="0.52"/><ellipse cx="102" cy="105" rx="8.5" ry="4.5" transform="rotate(-34 102 105)" fill="#9E654A" opacity="0.52"/>`,
    Heart: `<ellipse cx="53" cy="50" rx="7.5" ry="11" fill="#9E654A" opacity="0.48"/><ellipse cx="107" cy="50" rx="7.5" ry="11" fill="#9E654A" opacity="0.48"/><ellipse cx="80" cy="120" rx="8.5" ry="4" fill="#9E654A" opacity="0.52"/>`,
    Diamond: `<ellipse cx="53" cy="81" rx="6.5" ry="13.5" transform="rotate(22 53 81)" fill="#9E654A" opacity="0.52"/><ellipse cx="107" cy="81" rx="6.5" ry="13.5" transform="rotate(-22 107 81)" fill="#9E654A" opacity="0.52"/>`,
    Oblong: `<ellipse cx="80" cy="34" rx="20" ry="4.8" fill="#9E654A" opacity="0.5"/><ellipse cx="80" cy="123" rx="13" ry="4" fill="#9E654A" opacity="0.5"/>`
  };

  return `
    <div style="width:${size}px; height:${Math.round(size * 1.15)}px; margin:0 auto; border-radius:18px; overflow:hidden; background:#FDECEF; border:1px solid #F2D4DA; position:relative;">
      <img
        src="${primarySrc}"
        alt="${shape} Face"
        style="width:100%; height:100%; object-fit:cover; display:block;"
        onerror="if(!this.dataset.triedJpg){this.dataset.triedJpg='1';this.src='assets/images/faceshape-${slug}.jpg';}else if(!this.dataset.triedPng){this.dataset.triedPng='1';this.src='assets/images/faceshape-${slug}.png';}else{this.style.display='none';this.nextElementSibling.style.display='block';}"
      />
      <svg viewBox="0 0 160 184" width="100%" height="100%" style="display:none;" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="skin-${uid}" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stop-color="#FFF1EA"/>
            <stop offset="68%" stop-color="#F8D8C9"/>
            <stop offset="100%" stop-color="#EDC0AE"/>
          </radialGradient>
          <radialGradient id="hair-${uid}" cx="50%" cy="28%" r="68%">
            <stop offset="0%" stop-color="#6F4A41"/>
            <stop offset="55%" stop-color="#4D3029"/>
            <stop offset="100%" stop-color="#331D19"/>
          </radialGradient>
          <filter id="softBlur-${uid}" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.6"/>
          </filter>
        </defs>
        <ellipse cx="80" cy="22" rx="26" ry="16" fill="url(#hair-${uid})"/>
        <path d="M44,58 C41,24 119,24 116,58 C117,76 113,92 106,104 L54,104 C47,92 43,76 44,58 Z" fill="url(#hair-${uid})"/>
        <path d="M68,116 L68,156 L92,156 L92,116 Z" fill="#EBC2B2"/>
        <path d="M30,184 C42,154 118,154 130,184 Z" fill="#F6D5C7"/>
        <path d="${facePaths[shape] || facePaths.Oval}" fill="url(#skin-${uid})" stroke="#E0B0A0" stroke-width="0.9"/>
        <path d="M56,58.5 Q64,55.5 72,58.5" stroke="#5D3B34" stroke-width="1.45" fill="none" stroke-linecap="round"/>
        <path d="M88,58.5 Q96,55.5 104,58.5" stroke="#5D3B34" stroke-width="1.45" fill="none" stroke-linecap="round"/>
        <circle cx="64" cy="65.5" r="2.8" fill="#3B211A"/>
        <circle cx="96" cy="65.5" r="2.8" fill="#3B211A"/>
        <path d="M72,96.5 Q76,94.2 80,95.8 Q84,94.2 88,96.5 Q84,102 80,102 Q76,102 72,96.5 Z" fill="#D95E72"/>
        <g filter="url(#softBlur-${uid})">
          ${contourZones[shape] || contourZones.Oval}
          <path d="M71,43 Q80,40 89,43 L82,58 L82,82 Q80,85 78,82 L78,58 Z" fill="#FFFFFF" opacity="0.72"/>
        </g>
        <path d="M47,52 C49,27 74,25 80,35 C71,32 57,39 50,60 Z" fill="url(#hair-${uid})"/>
        <path d="M113,52 C111,27 86,25 80,35 C89,32 103,39 110,60 Z" fill="url(#hair-${uid})"/>
      </svg>
    </div>
  `;
}

function renderAllFaceShapeCharacters(containerId = 'landingFaceShapesGrid') {
  const container = document.getElementById(containerId);
  if (!container) return;
  const shapes = ['Oval', 'Round', 'Square', 'Heart', 'Diamond', 'Oblong'];
  container.innerHTML = shapes
    .map((shape) => {
      const info = FACE_SHAPE_INFO[shape];
      return `
        <div style="background:var(--bg-cream); border:1px solid var(--border-soft); border-radius:18px; padding:12px 10px; text-align:center;">
          ${getFigmaFaceIllustrationHTML(shape, 'all', 112)}
          <div style="font-size:13.5px; font-weight:800; color:var(--burgundy); margin-top:10px;">${info.title}</div>
          <p style="font-size:11px; color:var(--text-muted); margin-top:4px; line-height:1.45;">${info.tagline}</p>
        </div>
      `;
    })
    .join('');
}

function renderFaceShapePlacementTips(containerId, overrideShape = null) {
  const container = document.getElementById(containerId);
  if (!container || typeof GLOSSA_DATA === 'undefined') return;
  const faceShape = overrideShape || getActiveBeautyResult().faceShape;
  const guide = GLOSSA_DATA.faceShapePlacementTips[faceShape] || GLOSSA_DATA.faceShapePlacementTips.Oval;

  container.innerHTML = `
    <div style="display:grid; grid-template-columns:150px 1fr; gap:22px; align-items:center;">
      <div style="text-align:center;">
        ${getFigmaFaceIllustrationHTML(faceShape, 'all', 132)}
        <div style="font-size:13px; font-weight:800; color:var(--burgundy); margin-top:8px;">${guide.title}</div>
      </div>
      <div>
        <span class="badge-pill">DETAIL PLACEMENT • ${guide.title.toUpperCase()}</span>
        <p style="font-size:13.5px; color:var(--text-muted); margin:8px 0 14px;">${guide.summary}</p>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px;">
          <div style="background:#FAF5F4; border:1px solid #EFE0DC; border-radius:14px; padding:12px 14px;">
            <div style="font-size:11px; font-weight:800; color:#8B5A3C; text-transform:uppercase; margin-bottom:4px;">Contour Placement</div>
            <p style="font-size:12.5px; color:var(--text-dark); line-height:1.5; margin:0;">${guide.contour}</p>
          </div>
          <div style="background:#FDF4F6; border:1px solid #F2D6DD; border-radius:14px; padding:12px 14px;">
            <div style="font-size:11px; font-weight:800; color:var(--burgundy); text-transform:uppercase; margin-bottom:4px;">Blush Placement</div>
            <p style="font-size:12.5px; color:var(--text-dark); line-height:1.5; margin:0;">${guide.blush}</p>
          </div>
          <div style="background:#F8F9FA; border:1px solid #E5E7EB; border-radius:14px; padding:12px 14px;">
            <div style="font-size:11px; font-weight:800; color:#4B5563; text-transform:uppercase; margin-bottom:4px;">Highlighter Placement</div>
            <p style="font-size:12.5px; color:var(--text-dark); line-height:1.5; margin:0;">${guide.highlighter}</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

// 8. MAKEUP PRODUCT CARDS (FOTO DEFAULT PRODUK + FOTO KHUSUS VARIAN UNDERTONE)
function resolveMakeupVariant(item, overrideUndertone) {
  const activeUt = overrideUndertone || getActiveBeautyResult().undertone;
  if (item.variants && item.variants[activeUt]) {
    return { undertone: activeUt, ...item.variants[activeUt] };
  }
  return {
    undertone: activeUt,
    shade: 'Natural Shade',
    swatchHex: '#DFB696',
    shopeeUrl: typeof GLOSSA_OFFICIAL_LINKS !== 'undefined' ? GLOSSA_OFFICIAL_LINKS.shopeeStore : 'https://shopee.co.id/glossa.beauty'
  };
}

function buildMakeupCardHTML(item, overrideUndertone = null) {
  const v = resolveMakeupVariant(item, overrideUndertone);
  const displayImage = (v && v.image && v.image.trim()) ? v.image.trim() : (item.image || '');
  const hasImg = displayImage && displayImage.trim().length > 0;

  return `
    <div class="item-card">
      <div>
        <div style="position:relative; height:200px; border-radius:14px; overflow:hidden; margin-bottom:12px; background:#FAF5F6; border:1px solid #EFE0DC; display:flex; align-items:center; justify-content:center;">
          ${
            hasImg
              ? `<img
                  src="${displayImage}"
                  onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                  alt="${item.brand} ${item.name}"
                  loading="lazy"
                  style="width:100%; height:100%; object-fit:cover; display:block;"
                />`
              : ''
          }
          <div style="display:${hasImg ? 'none' : 'flex'}; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:18px; width:100%; height:100%; background:linear-gradient(145deg, #FDF8F8 0%, #F6EAEC 100%);">
            <div style="font-family:'Cormorant Garamond',serif; font-size:21px; font-weight:800; color:#8E161E; letter-spacing:0.6px; line-height:1.15;">
              ${item.brand}
            </div>
            <div style="font-size:12px; font-weight:700; color:#4A2B30; margin-top:4px; line-height:1.35;">
              ${item.name}
            </div>
            <span style="margin-top:10px; font-size:10px; color:#7A6266; background:#FFFFFF; border:1px solid #EBD6DA; padding:3px 10px; border-radius:999px;">
              Isi foto produk di catalog-data.js
            </span>
          </div>

          <span style="position:absolute; top:10px; right:10px; background:rgba(255,255,255,0.95); border:1px solid #EFE0DC; border-radius:999px; padding:4px 10px; font-size:10.5px; font-weight:700; color:#5C1A21; display:inline-flex; align-items:center; gap:5px; box-shadow:0 4px 10px rgba(0,0,0,0.06);">
            <span style="width:9px; height:9px; border-radius:50%; background:${v.swatchHex}; border:1px solid rgba(0,0,0,0.18);"></span>
            ${v.undertone}
          </span>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="item-brand">${item.brand}</span>
          <span style="font-size:10px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">${item.category}</span>
        </div>
        <div class="item-title">${item.name}</div>
        <div class="shade-code-badge">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${v.swatchHex};margin-right:6px;border:1px solid rgba(0,0,0,0.15);"></span>
          <b>${v.undertone}:</b>&nbsp;${v.shade}
        </div>
      </div>
      <a href="${v.shopeeUrl}" target="_blank" rel="noopener noreferrer" class="btn-shopee" data-affiliate-id="${v.id || ''}" data-product-id="${item.id || ''}" data-undertone="${v.undertone || ''}">Beli di Shopee</a>
    </div>
  `;
}

function trackAffiliateClick(affiliateId, productId, undertone) {
  if (!affiliateId && !productId) return;
  try {
    fetch('api/products.php?action=track_click', {
      method: 'POST',
      credentials: 'include',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        affiliate_id: affiliateId ? parseInt(affiliateId, 10) : 0,
        product_id: productId || '',
        undertone: undertone || ''
      })
    }).catch(() => {});
  } catch (e) {}
}

document.addEventListener('click', (e) => {
  const link = e.target && e.target.closest ? e.target.closest('a.btn-shopee') : null;
  if (!link) return;
  trackAffiliateClick(link.dataset.affiliateId, link.dataset.productId, link.dataset.undertone);
});

let dashboardMakeupExpanded = false;
const DASHBOARD_MAKEUP_PREVIEW_COUNT = 4;

function getActiveDashboardMakeupUndertone() {
  const activeBtn = document.querySelector('#dashMakeupUtFilter .filter-chip-btn.active');
  if (activeBtn && activeBtn.dataset.ut) return activeBtn.dataset.ut;
  return getActiveBeautyResult().undertone;
}

function renderDashboardMakeupGrid(overrideUndertone = null) {
  const grid = document.getElementById('dashboardMakeupGrid');
  if (!grid || typeof GLOSSA_DATA === 'undefined') return;

  const ut = overrideUndertone || getActiveDashboardMakeupUndertone();
  const allItems = GLOSSA_DATA.makeupProducts || [];
  const visibleItems = dashboardMakeupExpanded
    ? allItems
    : allItems.slice(0, DASHBOARD_MAKEUP_PREVIEW_COUNT);

  grid.innerHTML = visibleItems.map((item) => buildMakeupCardHTML(item, ut)).join('');
  if (typeof initAllStudioFallbackCanvases === 'function') initAllStudioFallbackCanvases();

  const wrap = document.getElementById('dashboardMakeupSeeMoreWrap');
  const btn = document.getElementById('dashboardMakeupSeeMoreBtn');
  if (wrap && btn) {
    if (allItems.length > DASHBOARD_MAKEUP_PREVIEW_COUNT) {
      wrap.style.display = 'block';
      const remaining = allItems.length - DASHBOARD_MAKEUP_PREVIEW_COUNT;
      btn.textContent = dashboardMakeupExpanded
        ? 'See Less'
        : `See More (${remaining} Produk Lainnya)`;
    } else {
      wrap.style.display = 'none';
    }
  }
}

function toggleDashboardMakeupSeeMore() {
  dashboardMakeupExpanded = !dashboardMakeupExpanded;
  renderDashboardMakeupGrid();
  if (!dashboardMakeupExpanded) {
    const sec = document.getElementById('dashboardMakeupSection');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

let bpMakeupCategory = 'all';
let bpMakeupExpanded = false;
const BP_MAKEUP_PREVIEW_COUNT = 6;

function renderBeautyProfileMakeup(categoryOverride = null) {
  const grid = document.getElementById('bpMakeupGrid');
  if (!grid || typeof GLOSSA_DATA === 'undefined') return;
  if (categoryOverride !== null) bpMakeupCategory = categoryOverride;

  const allItems = GLOSSA_DATA.makeupProducts || [];
  const { undertone } = getActiveBeautyResult();

  const tabs = document.getElementById('bpMakeupCategoryTabs');
  if (tabs) {
    const counts = {};
    allItems.forEach((p) => {
      const cat = (p.category || '').trim();
      if (cat) counts[cat] = (counts[cat] || 0) + 1;
    });
    const categories = Object.keys(counts).sort((a, b) => a.localeCompare(b));
    if (bpMakeupCategory !== 'all' && !categories.some((c) => c.toLowerCase() === bpMakeupCategory.toLowerCase())) {
      bpMakeupCategory = 'all';
    }
    const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    tabs.innerHTML =
      `<button type="button" class="tab-btn ${bpMakeupCategory === 'all' ? 'active' : ''}" data-cat="all">Semua (${allItems.length})</button>` +
      categories
        .map((c) => {
          const isActive = bpMakeupCategory.toLowerCase() === c.toLowerCase();
          return `<button type="button" class="tab-btn ${isActive ? 'active' : ''}" data-cat="${escAttr(c)}">${escAttr(c)} (${counts[c]})</button>`;
        })
        .join('');
    tabs.onclick = (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button[data-cat]') : null;
      if (!btn) return;
      bpMakeupCategory = btn.dataset.cat || 'all';
      bpMakeupExpanded = false;
      renderBeautyProfileMakeup();
    };
  }

  const filtered =
    bpMakeupCategory === 'all'
      ? allItems
      : allItems.filter((p) => (p.category || '').toLowerCase() === bpMakeupCategory.toLowerCase());

  if (!filtered.length) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:32px; color:#64748B;">Tidak ada produk untuk kategori ini.</div>`;
  } else {
    const visible = bpMakeupExpanded ? filtered : filtered.slice(0, BP_MAKEUP_PREVIEW_COUNT);
    grid.innerHTML = visible.map((item) => buildMakeupCardHTML(item, undertone)).join('');
  }

  const wrap = document.getElementById('bpMakeupSeeMoreWrap');
  const btn = document.getElementById('bpMakeupSeeMoreBtn');
  if (wrap && btn) {
    if (filtered.length > BP_MAKEUP_PREVIEW_COUNT) {
      wrap.style.display = 'block';
      const remaining = filtered.length - BP_MAKEUP_PREVIEW_COUNT;
      btn.textContent = bpMakeupExpanded ? 'See Less' : `See More (${remaining} Produk Lainnya)`;
    } else {
      wrap.style.display = 'none';
    }
  }
}

function toggleBeautyProfileMakeupSeeMore() {
  bpMakeupExpanded = !bpMakeupExpanded;
  renderBeautyProfileMakeup();
  if (!bpMakeupExpanded) {
    const sec = document.getElementById('bpMakeupSection');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderFeaturedMakeupPreview(containerId, publicPreview = false, count = 4) {
  const container = document.getElementById(containerId);
  if (!container || typeof GLOSSA_DATA === 'undefined') return;
  const { undertone } = getActiveBeautyResult();
  const list = GLOSSA_DATA.makeupProducts.slice(0, count);
  container.innerHTML = list.map((item) => buildMakeupCardHTML(item, undertone)).join('');
}

function renderMakeupCatalog(categoryFilter = 'all', containerId = 'makeupCatalogGrid', overrideUndertone = null) {
  const container = document.getElementById(containerId);
  if (!container || typeof GLOSSA_DATA === 'undefined') return;
  const activeUt = overrideUndertone || getActiveBeautyResult().undertone;

  let list = GLOSSA_DATA.makeupProducts || [];
  if (categoryFilter && categoryFilter !== 'all') {
    list = list.filter((p) => (p.category || '').toLowerCase() === categoryFilter.toLowerCase());
  }

  if (!list.length) {
    container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:40px; color:#64748B;">Tidak ada produk untuk kategori ini.</div>`;
    return;
  }

  container.innerHTML = list.map((item) => buildMakeupCardHTML(item, activeUt)).join('');
}

async function syncProductsFromDatabase() {
  try {
    const res = await fetch('api/products.php?action=all');
    const data = await res.json();
    if (!data.success) return;

    if (typeof GLOSSA_DATA !== 'undefined') {
      if (Array.isArray(data.products) && data.products.length > 0) {
        GLOSSA_DATA.makeupProducts = data.products;
      }
      if (Array.isArray(data.tutorials)) {
        GLOSSA_DATA.tutorials = data.tutorials;
      }
    }

    const { undertone } = getActiveBeautyResult();
    const currentUt = (typeof currentUndertoneView !== 'undefined' && currentUndertoneView) ? currentUndertoneView : undertone;

    if (Array.isArray(data.products) && data.products.length > 0) {
      renderDashboardMakeupGrid();
      if (document.getElementById('makeupCatalogGrid')) {
        renderMakeupCatalog(typeof currentCategoryFilter !== 'undefined' ? currentCategoryFilter : 'all', 'makeupCatalogGrid', currentUt);
      }
      if (document.getElementById('featuredMakeupContainer')) {
        renderFeaturedMakeupPreview('featuredMakeupContainer');
      }
      if (document.getElementById('bpMakeupGrid')) {
        renderBeautyProfileMakeup();
      }
    }

    if (Array.isArray(data.tutorials)) {
      if (document.getElementById('dashboardTutorialGrid')) {
        renderTutorialPreview('dashboardTutorialGrid');
      }
      if (document.getElementById('undertoneTutorialGrid') || document.getElementById('faceShapeTutorialGrid')) {
        renderBeautyProfileTutorials();
      }
    }
  } catch (e) {
    // Offline / static fallback
  }
}

// 9. WARDROBE COLOR GUIDE
function getFabricTintOpacity(hex) {
  const clean = (hex || '#CFA096').replace('#', '');
  if (clean.length !== 6) return '0.42';
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  if (brightness < 145) return '0.52';
  if (brightness < 200) return '0.38';
  return '0.24';
}

function selectWardrobeColorSwatch(cardUid, hex, colorName, btnEl) {
  const tintLayer = document.getElementById(`garment-tint-${cardUid}`);
  const fallbackBg = document.getElementById(`garment-fallback-${cardUid}`);
  const label = document.getElementById(`garment-color-label-${cardUid}`);

  if (tintLayer) {
    tintLayer.style.background = hex;
    tintLayer.style.opacity = getFabricTintOpacity(hex);
  }
  if (fallbackBg) {
    fallbackBg.style.background = hex;
  }
  if (label) {
    label.textContent = colorName;
  }
  const parent = btnEl ? btnEl.parentElement : null;
  if (parent) {
    parent.querySelectorAll('.wd-swatch-pill').forEach((pill) => {
      pill.style.borderColor = '#EFE0DC';
      pill.style.background = '#FAF5F4';
    });
  }
  if (btnEl) {
    btnEl.style.borderColor = '#8E161E';
    btnEl.style.background = '#FCE9EC';
  }
}

function buildOutfitCardHTML(item) {
  const saved = isItemSaved(item.id);
  const encodedPayload = encodeURIComponent(
    JSON.stringify({
      id: item.id,
      type: 'Wardrobe',
      title: item.title,
      subtitle: item.subtitle
    })
  );

  const colorList = item.colorNames || [];
  const mainHex = (item.colors && item.colors[0]) || '#CFA096';
  const mainColorName = colorList[0] || 'Recommended Shade';
  const cardUid = `${item.id}-${Math.floor(Math.random() * 100000)}`;
  const hasImg = item.image && item.image.trim().length > 0;

  return `
    <div class="item-card">
      <div>
        <div style="position:relative; height:190px; border-radius:14px; overflow:hidden; margin-bottom:12px; background:#F6F4F3; border:1px solid #E6DCD9;">
          ${
            hasImg
              ? `<img
                  src="${item.image}"
                  onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                  alt="${item.title}"
                  loading="lazy"
                  style="width:100%; height:100%; object-fit:cover; display:block;"
                />`
              : ''
          }
          <div
            id="garment-fallback-${cardUid}"
            style="display:${hasImg ? 'none' : 'flex'}; width:100%; height:100%; background:${mainHex}; transition:background 0.25s ease; align-items:flex-end; padding:14px;"
          >
            <span style="background:rgba(255,255,255,0.92); color:#2B1A1D; font-size:11.5px; font-weight:700; padding:5px 11px; border-radius:999px;">
              ${item.category} • ${item.targetUndertone} Tone
            </span>
          </div>

          ${
            hasImg
              ? `<div
                  id="garment-tint-${cardUid}"
                  style="position:absolute; inset:0; background:${mainHex}; mix-blend-mode:color; opacity:${getFabricTintOpacity(mainHex)}; transition:background 0.25s ease, opacity 0.25s ease; pointer-events:none;"
                ></div>`
              : ''
          }

          <span style="position:absolute; top:10px; left:10px; z-index:2; background:rgba(255,255,255,0.95); border:1px solid #E6DCD9; border-radius:999px; padding:4px 10px; font-size:10.5px; font-weight:800; color:#5C1A21; box-shadow:0 4px 10px rgba(0,0,0,0.06);">
            ${item.category} • <span id="garment-color-label-${cardUid}">${mainColorName}</span>
          </span>
        </div>

        <span class="item-brand">${item.category} • ${item.targetUndertone} Undertone</span>
        <div class="item-title">${item.title}</div>
        <p style="font-size:12.5px; color:var(--text-muted); line-height:1.55; margin:6px 0 12px;">
          ${item.description}
        </p>

        <div style="margin-bottom:14px;">
          <div style="font-size:11px; font-weight:700; color:var(--text-dark); margin-bottom:6px;">
            Klik Warna untuk Preview ${item.category}:
          </div>
          <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center;">
            ${item.colors
              .map(
                (hex, i) => `
              <button
                type="button"
                class="wd-swatch-pill"
                onclick="selectWardrobeColorSwatch('${cardUid}', '${hex}', '${colorList[i] || hex}', this)"
                style="display:inline-flex; align-items:center; gap:5px; background:${i === 0 ? '#FCE9EC' : '#FAF5F4'}; border:1.5px solid ${i === 0 ? '#8E161E' : '#EFE0DC'}; border-radius:999px; padding:4px 10px; font-size:11px; font-weight:700; color:var(--text-dark); cursor:pointer;"
              >
                <span style="width:11px; height:11px; border-radius:50%; background:${hex}; border:1px solid rgba(0,0,0,0.16);"></span>
                ${colorList[i] || hex}
              </button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <button
        type="button"
        class="btn-outline btn-sm ${saved ? 'active' : ''}"
        style="width:100%;"
        data-save="${encodedPayload}"
        onclick="handleToggleSaveEncoded(this)"
      >
        ${saved ? 'Tersimpan' : 'Simpan Panduan Warna'}
      </button>
    </div>
  `;
}

function renderOutfitCatalog(categoryFilter = 'all', containerId = 'dashboardOutfitGrid', limitCount = null) {
  const container = document.getElementById(containerId);
  if (!container || typeof GLOSSA_DATA === 'undefined') return;
  const { undertone } = getActiveBeautyResult();

  let list = GLOSSA_DATA.outfitItems.filter((o) => o.targetUndertone === undertone);
  if (categoryFilter && categoryFilter !== 'all') {
    list = list.filter((o) => o.category.toLowerCase() === categoryFilter.toLowerCase());
  }
  if (limitCount) list = list.slice(0, limitCount);

  container.innerHTML = list.map((item) => buildOutfitCardHTML(item)).join('');
}

// 10. VIDEO TUTORIAL CARDS
function buildTutorialCardHTML(item) {
  const hasImg = item.image && item.image.trim().length > 0;

  return `
    <div class="item-card">
      <div>
        <div style="position:relative; height:170px; border-radius:14px; overflow:hidden; margin-bottom:12px; background:linear-gradient(135deg, #FCE9EC 0%, #EFE5FC 100%); border:1px solid #EFE0DC; display:flex; align-items:center; justify-content:center;">
          ${
            hasImg
              ? `<img
                  src="${item.image}"
                  onerror="this.style.display='none';"
                  alt="${item.title}"
                  loading="lazy"
                  style="width:100%; height:100%; object-fit:cover; display:block; margin-bottom:0; border-radius:0;"
                />`
              : ''
          }
          <span style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); z-index:2; width:46px; height:46px; border-radius:50%; background:rgba(142,22,30,0.92); color:#FFFFFF; display:flex; align-items:center; justify-content:center; box-shadow:0 8px 20px rgba(142,22,30,0.28);">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          </span>
        </div>
        <span class="item-brand">${item.platform}</span>
        <div class="item-title">${item.title}</div>
        <div class="item-sub">${item.tag}</div>
      </div>
      <a href="${item.videoUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm" style="width:100%;">Tonton Video Tutorial</a>
    </div>
  `;
}

function renderTutorialPreview(containerId, count = null) {
  const container = document.getElementById(containerId);
  if (!container || typeof GLOSSA_DATA === 'undefined') return;
  const { undertone } = getActiveBeautyResult();
  const tutorials = GLOSSA_DATA.tutorials || [];
  const matched = tutorials.filter((v) => v.targetUndertone === undertone || v.targetUndertone === 'All');
  const base = matched.length > 0 ? matched : tutorials;
  if (!base.length) {
    container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:32px; color:var(--text-muted);">Belum ada video tutorial yang aktif.</div>`;
    return;
  }
  const list = typeof count === 'number' && count > 0 ? base.slice(0, count) : base;
  container.innerHTML = list.map((v) => buildTutorialCardHTML(v)).join('');
}

function renderBeautyProfileTutorials() {
  const utGrid = document.getElementById('undertoneTutorialGrid');
  const fsGrid = document.getElementById('faceShapeTutorialGrid');
  if ((!utGrid && !fsGrid) || typeof GLOSSA_DATA === 'undefined') return;

  const { undertone } = getActiveBeautyResult();
  const tutorials = GLOSSA_DATA.tutorials || [];
  const emptyHtml = `<div style="grid-column:1/-1; text-align:center; padding:28px; color:var(--text-muted);">Belum ada video tutorial yang aktif.</div>`;

  if (utGrid) {
    const undertoneVideos = tutorials.filter((v) => v.targetUndertone === undertone || v.targetUndertone === 'All');
    const utList = undertoneVideos.length ? undertoneVideos : tutorials;
    utGrid.innerHTML = utList.length ? utList.map((v) => buildTutorialCardHTML(v)).join('') : emptyHtml;
  }

  if (fsGrid) {
    const faceShapeVideos = tutorials.filter(
      (v) => (v.tag && v.tag.toLowerCase().includes('contour')) || (v.title && v.title.toLowerCase().includes('contour'))
    );
    const fsList = faceShapeVideos.length ? faceShapeVideos : tutorials;
    fsGrid.innerHTML = fsList.length ? fsList.map((v) => buildTutorialCardHTML(v)).join('') : emptyHtml;
  }
}

// 11. GLOBAL FOOTER
function renderGlossaGlobalFooter() {
  const targets = document.querySelectorAll('#glossaGlobalFooter');
  const links =
    typeof GLOSSA_OFFICIAL_LINKS !== 'undefined'
      ? GLOSSA_OFFICIAL_LINKS
      : {
          shopeeStore: 'https://shopee.co.id/glossa.beauty',
          tiktokProfile: 'https://www.tiktok.com/@glossa.beauty9',
          instagramProfile: 'https://www.instagram.com/yourglossa'
        };

  const html = `
    <footer style="background:#FFFFFF; border-top:2px solid var(--burgundy); margin-top:54px; padding:42px 24px 26px;">
      <div style="max-width:1200px; margin:0 auto; display:grid; grid-template-columns:1.4fr 1fr 1fr; gap:32px; padding-bottom:28px; border-bottom:1px solid #EFE0DC;">
        <div>
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
            <img src="assets/images/logo-glossa.png" alt="GLOSSA" width="34" height="34" onerror="this.style.display='none'" />
            <strong style="font-family:'Cormorant Garamond',serif; font-size:24px; color:var(--burgundy);">GLOSSA</strong>
          </div>
          <p style="font-size:13px; color:var(--text-muted); line-height:1.6; max-width:340px;">
            Platform AI Personal Color & Face Shape Stylist untuk membantu menemukan shade makeup, tips placement wajah, video tutorial, dan palet warna Wardrobe paling harmonis.
          </p>
        </div>

        <div>
          <div style="font-size:13px; font-weight:800; color:var(--burgundy); text-transform:uppercase; letter-spacing:0.6px; margin-bottom:12px;">Navigation</div>
          <div style="display:flex; flex-direction:column; gap:8px; font-size:13px;">
            <a href="dashboard.html" style="color:var(--text-dark); text-decoration:none;">Dashboard</a>
            <a href="scan.html" style="color:var(--text-dark); text-decoration:none;">AI Face Scan</a>
            <a href="tryon-filter.html" style="color:var(--text-dark); text-decoration:none;">AR Filter</a>
            <a href="beauty-profile.html" style="color:var(--text-dark); text-decoration:none;">Beauty Profile</a>
          </div>
        </div>

        <div>
          <div style="font-size:13px; font-weight:800; color:var(--burgundy); text-transform:uppercase; letter-spacing:0.6px; margin-bottom:12px;">Official Channels</div>
          <div style="display:flex; flex-direction:column; gap:9px; font-size:13px;">
            <a href="${links.shopeeStore}" target="_blank" rel="noopener noreferrer" style="color:var(--text-dark); text-decoration:none;">Shopee Official GLOSSA</a>
            <a href="${links.tiktokProfile}" target="_blank" rel="noopener noreferrer" style="color:var(--text-dark); text-decoration:none;">TikTok @glossa.beauty9</a>
            <a href="${links.instagramProfile}" target="_blank" rel="noopener noreferrer" style="color:var(--text-dark); text-decoration:none;">Instagram @yourglossa</a>
          </div>
        </div>
      </div>

      <div style="max-width:1200px; margin:18px auto 0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:12px; color:var(--text-muted);">
        <span>© 2026 GLOSSA Beauty AI. All rights reserved.</span>
        <span>Discover Your Natural Beauty with GLOSSA</span>
      </div>
    </footer>
  `;

  if (targets.length > 0) {
    targets.forEach((el) => (el.outerHTML = html));
  }
}

// 12. PROFILE AVATAR & SCAN HISTORY (TERIKAT PER AKUN LOGIN)
function renderProfileAvatarBox(avatarBox, src) {
  if (!avatarBox) return;
  if (src) {
    avatarBox.innerHTML = `<img src="${src}" alt="Foto Profil" onerror="this.parentElement.textContent='✨';" style="width:100%; height:100%; object-fit:cover; display:block;" />`;
  } else {
    avatarBox.innerHTML = '✨';
  }
}

async function syncProfileAvatarUI() {
  const avatarBox = document.getElementById('profileAvatarDisplay');
  if (!avatarBox) return;

  const user = getCurrentUser();
  const key = getUserStorageKey('profile_avatar');
  const cached = (user && user.avatar) || (key ? localStorage.getItem(key) : null);
  renderProfileAvatarBox(avatarBox, cached);

  try {
    const res = await fetch('api/profile.php', { credentials: 'include' });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.success && data.user) {
      const dbAvatar = data.user.avatar || '';
      renderProfileAvatarBox(avatarBox, dbAvatar || (key ? localStorage.getItem(key) : ''));
      if (user) {
        user.avatar = dbAvatar;
        localStorage.setItem('glossa_user', JSON.stringify(user));
      }
      if (dbAvatar && key) {
        localStorage.setItem(key, dbAvatar);
      }
    }
  } catch (e) {}
}

async function handleProfilePhotoUpload(event) {
  const inputEl = event.target;
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showGlossaToast('Ukuran foto profil maksimal 5 MB.');
    inputEl.value = '';
    return;
  }

  const avatarBox = document.getElementById('profileAvatarDisplay');
  const prevHtml = avatarBox ? avatarBox.innerHTML : '✨';
  const localUrl = URL.createObjectURL(file);
  renderProfileAvatarBox(avatarBox, localUrl);

  try {
    let csrfToken = await ensureCsrfToken();
    const formData = new FormData();
    formData.append('avatar', file);

    const doUpload = (token) => fetch('api/profile.php?action=upload_avatar', {
      method: 'POST',
      credentials: 'include',
      headers: token ? { 'X-CSRF-Token': token } : {},
      body: formData
    });

    let res = await doUpload(csrfToken);
    if (res.status === 403) {
      csrfToken = await ensureCsrfToken(true);
      res = await doUpload(csrfToken);
    }

    const result = await res.json();
    if (res.ok && result && result.success && result.avatar) {
      renderProfileAvatarBox(avatarBox, result.avatar);
      const user = getCurrentUser();
      if (user) {
        user.avatar = result.avatar;
        localStorage.setItem('glossa_user', JSON.stringify(user));
      }
      const key = getUserStorageKey('profile_avatar');
      if (key) localStorage.setItem(key, result.avatar);
      showGlossaToast('Foto profil berhasil disimpan ke server!');
    } else {
      if (avatarBox) avatarBox.innerHTML = prevHtml;
      showGlossaToast((result && result.error) || 'Gagal mengunggah foto profil.');
    }
  } catch (err) {
    console.error('Upload avatar error:', err);
    if (avatarBox) avatarBox.innerHTML = prevHtml;
    showGlossaToast('Gagal terhubung ke server saat mengunggah foto.');
  } finally {
    URL.revokeObjectURL(localUrl);
    inputEl.value = '';
  }
}

let targetDeleteScanId = null;
let isDeleteAllHistory = false;

function deleteScanHistoryItem(scanId) {
  targetDeleteScanId = scanId;
  isDeleteAllHistory = false;
  openDeleteScanModal(
    'Hapus Riwayat Scan?',
    'Apakah Anda yakin ingin menghapus data riwayat scan wajah ini? Tindakan ini tidak dapat dibatalkan.'
  );
}

function clearAllScanHistory() {
  targetDeleteScanId = null;
  isDeleteAllHistory = true;
  openDeleteScanModal(
    'Hapus Semua Riwayat?',
    'Apakah Anda yakin ingin menghapus SELURUH riwayat scan wajah milik akun Anda? Tindakan ini tidak dapat dibatalkan.'
  );
}

function openDeleteScanModal(title, desc) {
  const modal = document.getElementById('scanDeleteConfirmModal');
  const titleEl = document.getElementById('scanDeleteModalTitle');
  const descEl = document.getElementById('scanDeleteModalDesc');

  if (!modal) {
    if (!window.confirm(desc)) return;
    executeConfirmedDeleteScan();
    return;
  }

  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;

  modal.style.display = 'flex';
  requestAnimationFrame(() => {
    modal.classList.add('active');
  });
}

function closeDeleteScanModal() {
  const modal = document.getElementById('scanDeleteConfirmModal');
  if (modal) {
    modal.classList.remove('active');
    setTimeout(() => {
      modal.style.display = 'none';
    }, 220);
  }
  targetDeleteScanId = null;
  isDeleteAllHistory = false;
}

function executeConfirmedDeleteScan() {
  const historyKey = getUserStorageKey('scan_history');
  if (!historyKey) {
    closeDeleteScanModal();
    return;
  }

  if (isDeleteAllHistory) {
    localStorage.removeItem(historyKey);
    localStorage.removeItem(getUserStorageKey('has_real_scan'));
    localStorage.removeItem(getUserStorageKey('undertone'));
    localStorage.removeItem(getUserStorageKey('faceshape'));
    localStorage.removeItem(getUserStorageKey('skindepth'));
    localStorage.removeItem(getUserStorageKey('user_photo'));
    showGlossaToast('Semua riwayat scan berhasil dihapus.');
  } else if (targetDeleteScanId) {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(historyKey)) || [];
    } catch (e) {}

    list = list.filter((item) => item.id !== targetDeleteScanId);
    localStorage.setItem(historyKey, JSON.stringify(list));

    if (list.length === 0) {
      localStorage.removeItem(getUserStorageKey('has_real_scan'));
      localStorage.removeItem(getUserStorageKey('undertone'));
      localStorage.removeItem(getUserStorageKey('faceshape'));
      localStorage.removeItem(getUserStorageKey('skindepth'));
      localStorage.removeItem(getUserStorageKey('user_photo'));
    }
    showGlossaToast('Riwayat scan berhasil dihapus.');
  }

  closeDeleteScanModal();
  renderScanHistory('scanHistoryContainer');
}

function showGlossaToast(message) {
  const toast = document.getElementById('glossaToastNotification');
  const msgEl = document.getElementById('glossaToastMessage');
  if (!toast) {
    return;
  }

  if (msgEl) msgEl.textContent = message;
  toast.style.display = 'flex';
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.style.display = 'none';
    }, 250);
  }, 2600);
}

function applyHistoryItemToProfile(scanId) {
  const historyKey = getUserStorageKey('scan_history');
  if (!historyKey) return;
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(historyKey)) || [];
  } catch (e) {}

  const chosen = list.find((i) => i.id === scanId);
  if (!chosen) return;

  localStorage.setItem(getUserStorageKey('has_real_scan'), 'true');
  localStorage.setItem(getUserStorageKey('undertone'), chosen.undertone);
  localStorage.setItem(getUserStorageKey('faceshape'), chosen.faceShape);
  localStorage.setItem(getUserStorageKey('skindepth'), chosen.skinDepth);
  if (chosen.photoDataUrl) {
    localStorage.setItem(getUserStorageKey('user_photo'), chosen.photoDataUrl);
  }
  window.location.href = 'beauty-profile.html';
}

function renderScanHistory(containerId = 'scanHistoryContainer') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const user = getCurrentUser();
  if (!user || !user.email) {
    container.innerHTML = `
      <div style="background:var(--bg-cream); border:1px solid var(--border-soft); border-radius:16px; padding:28px; text-align:center;">
        <p style="font-size:13.5px; color:var(--text-muted); margin-bottom:14px;">
          Anda belum Sign In. Silakan daftar atau masuk terlebih dahulu untuk melihat riwayat scan wajah.
        </p>
        <a href="login.html" class="btn-primary btn-sm">Sign In Sekarang</a>
      </div>
    `;
    return;
  }

  const historyKey = getUserStorageKey('scan_history');
  let historyList = [];
  try {
    historyList = JSON.parse(localStorage.getItem(historyKey)) || [];
  } catch (e) {}

  if (historyList.length === 0) {
    container.innerHTML = `
      <div style="background:var(--bg-cream); border:1.5px dashed var(--border-soft); border-radius:18px; padding:34px 24px; text-align:center;">
        <div style="font-size:32px; margin-bottom:8px;">📷</div>
        <h3 style="font-size:22px; margin-bottom:6px;">Belum Ada Riwayat Scan Wajah</h3>
        <p style="font-size:13px; color:var(--text-muted); max-width:440px; margin:0 auto 18px;">
          Akun <b>${user.email}</b> belum memiliki riwayat pemindaian wajah. Lakukan AI Face Scan untuk melihat dan menyimpan hasil analisis Anda di sini.
        </p>
        <a href="scan.html" class="btn-primary btn-sm">Mulai AI Scan Sekarang</a>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
      <span style="font-size:12.5px; color:var(--text-muted); font-weight:600;">
        Menampilkan ${historyList.length} riwayat scan milik <b>${user.email}</b>
      </span>
      <button type="button" onclick="clearAllScanHistory()" class="btn-outline btn-sm" style="color:#991B1B; border-color:#FCA5A5;">
        Hapus Semua Riwayat
      </button>
    </div>
    ${historyList
      .map(
        (item) => `
      <div class="history-card" style="align-items:center;">
        <div style="display:flex; align-items:center; gap:14px;">
          ${
            item.photoDataUrl
              ? `<img src="${item.photoDataUrl}" alt="Hasil Scan" style="width:54px; height:54px; border-radius:12px; object-fit:cover; border:1.5px solid var(--border-soft); flex-shrink:0;" />`
              : `<div style="width:54px; height:54px; border-radius:12px; background:#FCE9EC; display:flex; align-items:center; justify-content:center; font-size:20px; flex-shrink:0;">✨</div>`
          }
          <div>
            <div style="font-weight:800; font-size:15px; color:var(--burgundy);">
              ${item.undertone} Undertone • ${item.faceShape} Face
            </div>
            <div style="font-size:12.5px; color:var(--text-dark); margin-top:2px;">
              Skin Depth: <b>${item.skinDepth}</b> • <span style="color:var(--text-muted);">${item.source || 'AI Camera Scan'}</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px;">
              🕒 ${item.date}
            </div>
          </div>
        </div>
        <div style="display:flex; gap:8px; flex-shrink:0;">
          <button type="button" onclick="applyHistoryItemToProfile('${item.id}')" class="btn-outline btn-sm">Lihat Hasil</button>
          <button type="button" onclick="deleteScanHistoryItem('${item.id}')" class="btn-sm" style="background:#FEF2F2; color:#991B1B; border:1px solid #FECACA; border-radius:999px; font-weight:700; cursor:pointer;">Hapus</button>
        </div>
      </div>
    `
      )
      .join('')}
  `;
}

async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh && window.__GLOSSA_CSRF_TOKEN) {
    return window.__GLOSSA_CSRF_TOKEN;
  }
  if (!forceRefresh) {
    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta && meta.content) {
      window.__GLOSSA_CSRF_TOKEN = meta.content;
      return meta.content;
    }
  }
  try {
    const res = await fetch('api/auth.php?action=csrf', { credentials: 'include' });
    const data = await res.json();
    if (data && data.csrf_token) {
      window.__GLOSSA_CSRF_TOKEN = data.csrf_token;
      let meta = document.querySelector('meta[name="csrf-token"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'csrf-token';
        document.head.appendChild(meta);
      }
      meta.content = data.csrf_token;
      return data.csrf_token;
    }
  } catch (e) {}
  return '';
}

// 13. GLOBAL NAVBAR LANGUAGE CHOICE (FULL INDONESIA / FULL ENGLISH)
const GLOSSA_LANG_KEY = 'glossa_lang';
const __glossaOrigTextMap = new WeakMap();
let __glossaLangObserver = null;
let __glossaLangRaf = null;

// Pasangan [Bahasa Indonesia penuh, English penuh] — diterjemahkan dua arah agar tidak campur bahasa
const GLOSSA_BI_DICT = [
  // Navbar & common UI
  ['Beranda', 'Home'],
  ['Cara Kerja', 'How It Works'],
  ['Fitur GLOSSA', 'Inside GLOSSA'],
  ['Panduan Bentuk Wajah', 'Face Shape Guide'],
  ['Ulasan', 'Reviews'],
  ['Masuk', 'Sign In'],
  ['Buat Akun', 'Create Account'],
  ['Keluar', 'Sign Out'],
  ['Keluar Akun', 'Sign Out'],
  ['Dasbor', 'Dashboard'],
  ['Scan Wajah AI', 'AI Face Scan'],
  ['Scan AI', 'AI Scan'],
  ['Profil Kecantikan', 'Beauty Profile'],
  ['Filter AR', 'AR Filter'],
  ['Tersimpan', 'Saved'],
  ['Profil', 'Profile'],
  ['Hai,', 'Hi,'],
  ['Selamat datang kembali,', 'Welcome back,'],
  ['Navigasi', 'Navigation'],
  ['Kanal Resmi', 'Official Channels'],
  ['© 2026 GLOSSA Beauty AI. Hak cipta dilindungi.', '© 2026 GLOSSA Beauty AI. All rights reserved.'],
  ['© 2026 GLOSSA. Hak cipta dilindungi.', '© 2026 GLOSSA. All rights reserved.'],
  ['Temukan Kecantikan Alami Anda bersama GLOSSA', 'Discover Your Natural Beauty with GLOSSA'],
  ['Beli di Shopee', 'Buy on Shopee'],
  ['Tonton Video Tutorial', 'Watch Tutorial Video'],
  ['Semua', 'All'],
  ['Lihat Lainnya', 'See More'],
  ['Tampilkan Lebih Sedikit', 'See Less'],
  ['Lihat', 'View'],
  ['Hapus', 'Delete'],
  ['Batal', 'Cancel'],
  ['Ya, Hapus', 'Yes, Delete'],
  ['Tutup', 'Close'],
  ['Simpan', 'Save'],
  ['Jelajahi Rekomendasi', 'Explore Recommendations'],
  ['Masuk Sekarang', 'Sign In Now'],
  ['Belum ada video tutorial yang aktif.', 'No active tutorial videos available.'],
  ['Tidak ada produk untuk kategori ini.', 'No products found in this category.'],
  ['Silakan masuk terlebih dahulu untuk melihat item tersimpan.', 'Please Sign In first to view saved items.'],

  // Landing page (index.html)
  ['PENATA WARNA PERSONAL & BENTUK WAJAH AI', 'AI PERSONAL COLOR & FACE SHAPE STYLIST'],
  ['Mulai Sekarang', 'Get Started'],
  ['Masuk ke Dasbor', 'Sign In to Dashboard'],
  ['Scan Kulit & Wajah AI', 'AI Skin & Face Scan'],
  ['Filter AR Shade Foundation', 'AR Filter Shade Foundation'],
  ['Panduan Warna Pakaian', 'Wardrobe Color Guide'],
  ['CARA KERJA GLOSSA', 'HOW GLOSSA WORKS'],
  ['Tiga Langkah Menuju Hasil Personal Anda', 'Three Steps to Your Personal Result'],
  ['Buat Akun & Masuk', 'Create Account & Sign In'],
  ['Daftar akun GLOSSA (usia minimal 15 tahun) untuk menyimpan profil kecantikan dan riwayat hasil pemindaian wajah Anda.', 'Create a GLOSSA account (minimum age 15) to save your beauty profile and face scan history.'],
  ['Lakukan Scan Wajah AI', 'Take an AI Face Scan'],
  ['Pindai wajah melalui kamera untuk mengetahui Rona Dasar Kulit (Cool, Warm, Neutral) dan kategori bentuk wajah Anda.', 'Scan your face via camera to identify your Skin Undertone (Cool, Warm, Neutral) and face shape category.'],
  ['Eksplorasi Hasil di Dasbor', 'Explore Results on Dashboard'],
  ['Gunakan Filter AR, lihat tips penempatan kontur & highlighter, klik produk makeup, tonton tutorial sesuai hasil, dan cek warna pakaian.', 'Use the AR Filter, check contour & highlighter placement tips, shop makeup shades, watch matching tutorials, and browse Wardrobe colors.'],
  ['FITUR DI DALAM APLIKASI', 'INSIDE THE APPLICATION'],
  ['6 Fitur Utama di Dalam GLOSSA', '6 Core Features Inside GLOSSA'],
  ['Arahkan kursor pada setiap kartu untuk melihat efek 3D dan ringkasan fitur yang tersedia di dalam aplikasi.', 'Hover over each card to preview its 3D motion and summary of features inside the app.'],
  ['01 • SCAN AI', '01 • AI SCAN'],
  ['Menganalisis Rona Dasar Kulit (Cool, Warm, Neutral) dan mendeteksi struktur bentuk wajah Anda secara otomatis dari kamera.', 'Analyzes your Skin Undertone (Cool, Warm, Neutral) and automatically detects your face shape structure from the camera.'],
  ['Uji coba langsung berbagai shade foundation secara virtual di wajah Anda untuk memastikan warna dasar menyatu alami dengan kulit.', 'Try various foundation shades virtually on your face in real time to ensure a natural skin blend.'],
  ['03 • TIPS PENEMPATAN', '03 • PLACEMENT TIPS'],
  ['Tips Penempatan Bentuk Wajah', 'Face Shape Placement Tips'],
  ['Merangkum panduan praktis titik aplikasi makeup sesuai bentuk wajah—seperti di mana meletakkan kontur, blush, dan highlighter agar proporsi wajah seimbang.', 'Practical makeup placement guidance tailored to your face shape—where to apply contour, blush, and highlighter for balanced proportions.'],
  ['04 • BELANJA LANGSUNG', '04 • DIRECT SHOP'],
  ['Belanja Produk Makeup Langsung', 'Direct Shop Makeup Products'],
  ['Rekomendasi produk makeup beserta kode shade yang sesuai dengan hasil undertone Anda, lengkap dengan tautan langsung menuju produk di Shopee.', 'Curated makeup recommendations and shade codes matched to your undertone, complete with direct Shopee links.'],
  ['05 • TAUTAN TUTORIAL', '05 • TUTORIAL LINK'],
  ['Tautan Langsung Video Tutorial', 'Direct Link Video Tutorial'],
  ['Tautan video tutorial makeup dari TikTok dan YouTube yang otomatis disesuaikan dengan hasil scan Anda (misalnya hasil Neutral Undertone menampilkan tutorial khusus Neutral).', 'Curated TikTok and YouTube makeup tutorial links automatically matched to your scan result.'],
  ['06 • LEMARI PAKAIAN', '06 • WARDROBE'],
  ['Panduan memilih warna pakaian—seperti kaos, kemeja, dan blus—sesuai undertone agar kulit tampak cerah dan tidak terlihat kusam, lengkap dengan pilihan palet warna.', 'Guide to choosing flattering outfit colors—like t-shirts, shirts, and blouses—matched to your undertone with color palettes.'],
  ['PANDUAN 6 BENTUK WAJAH', '6 FACE SHAPE GUIDE'],
  ['Mengenal 6 Struktur Bentuk Wajah di GLOSSA', 'Discover the 6 Face Shape Structures in GLOSSA'],
  ['KISAH & ULASAN PENGGUNA', 'USER STORIES & REVIEWS'],
  ['Kata Mereka Tentang GLOSSA', 'What Users Say About GLOSSA'],
  ['Pengalaman nyata pengguna menemukan shade makeup, teknik kontur, dan warna pakaian yang paling sesuai.', 'Real user stories discovering their best makeup shades, contour placement, and wardrobe colors.'],
  ['Pengguna Terverifikasi GLOSSA', 'Verified GLOSSA User'],
  ['SIAP MEMULAI', 'READY TO BEGIN'],
  ['Siap Menemukan Profil Kecantikan Personal Anda?', 'Ready to Discover Your Personal Beauty Profile?'],
  ['Masuk ke akun Anda untuk memulai Scan Wajah AI dan membuka seluruh hasil personal Anda di Dasbor.', 'Sign in to your account to start an AI Face Scan and unlock all personalized results on your Dashboard.'],
  ['Platform Penata Warna Personal & Bentuk Wajah AI untuk membantu menemukan shade makeup, tips penempatan wajah, video tutorial, dan palet warna pakaian paling harmonis.', 'AI Personal Color & Face Shape Stylist platform to help you find harmonious makeup shades, placement tips, video tutorials, and wardrobe color palettes.'],

  // Mixed inline fragments (index / dashboard / scan / beauty-profile)
  ['Analisis', 'Analyze your'],
  ['Rona Dasar Kulit', 'Skin Undertone'],
  ['dan', 'and'],
  ['Bentuk Wajah', 'Face Shape'],
  ['berbasis AI untuk mencoba Filter AR, mengetahui titik penempatan kontur & highlighter, menemukan produk makeup, tutorial video sesuai hasil scan, hingga panduan warna pakaian Anda.', 'with AI to try the AR Filter, discover contour & highlighter placement tips, find matching makeup products, watch tailored tutorials, and explore Wardrobe colors.'],
  ['Pantau hasil analisis', 'Track your'],
  ['Anda, coba Filter AR, pelajari tips penempatan untuk ke-6 bentuk wajah, dan eksplorasi rekomendasi makeup serta warna pakaian Anda.', 'analysis results, try the AR Filter, learn placement tips for all 6 face shapes, and explore makeup recommendations and wardrobe colors.'],
  ['Gunakan pencahayaan ruangan yang', 'Use'],
  ['terang dan netral', 'bright and neutral'],
  [', serta lepas', 'room lighting, and remove'],
  ['kacamata, masker, atau benda yang menutupi wajah', 'glasses, masks, or items covering your face'],
  ['agar pemindaian akurat.', 'for an accurate scan.'],
  ['Lakukan pemindaian wajah terlebih dahulu agar foto wajah,', 'Complete a face scan first so your face photo,'],
  [', dan rekomendasi personal Anda muncul di halaman ini.', ', and personalized recommendations appear on this page.'],
  ['Bentuk wajah hasil scan Anda (', 'Your scanned face shape ('],
  [') ditandai aktif. Klik bentuk wajah mana pun di bawah ini untuk melihat titik aplikasi', ') is marked active. Click any face shape below to see application points for'],
  ['Kontur', 'Contour'],
  ['Perona Pipi', 'Blush'],
  [', dan', ', and'],

  // Dashboard
  ['RUANG KECANTIKAN PERSONAL', 'PERSONAL BEAUTY WORKSPACE'],
  ['Buka Pemindai AI', 'Open AI Scanner'],
  ['Filter Makeup Virtual AR', 'AR Virtual Makeup Filter'],
  ['Uji coba langsung berbagai pilihan warna makeup secara virtual di wajah Anda untuk memastikan tampilan menyatu alami dengan kulit.', 'Try different makeup shades virtually on your face to see how naturally each tone blends with your skin.'],
  ['Coba Filter AR', 'Try AR Filter'],
  ['Panduan praktis titik aplikasi kontur, perona pipi, dan highlighter sesuai bentuk wajah agar proporsi wajah terlihat seimbang.', 'Practical contour, blush, and highlighter placement guide tailored to your face shape for balanced proportions.'],
  ['Lihat Tips Penempatan', 'View Placement Tips'],
  ['Rekomendasi produk makeup beserta kode shade yang sesuai dengan hasil undertone Anda, lengkap dengan tautan langsung ke Shopee.', 'Makeup product recommendations and shade codes tailored to your undertone, complete with direct Shopee links.'],
  ['Lihat Produk Makeup', 'Browse Makeup Products'],
  ['Tautan video tutorial makeup dari TikTok dan YouTube yang disesuaikan dengan hasil undertone dan bentuk wajah Anda.', 'Curated TikTok and YouTube makeup tutorial links matched to your undertone and face shape.'],
  ['Tonton Tutorial', 'Watch Tutorials'],
  ['Panduan memilih warna pakaian—seperti kaos, kemeja, dan blus—sesuai undertone agar kulit tampak cerah dan tidak terlihat kusam.', 'Outfit color guide—t-shirts, shirts, and blouses—curated for your undertone so your skin looks bright and radiant.'],
  ['Buka Panduan Pakaian', 'Open Wardrobe Guide'],
  ['6 BENTUK WAJAH & TIPS PENEMPATAN', '6 FACE SHAPES & PLACEMENT TIPS'],
  ['Panduan Penempatan Makeup untuk 6 Bentuk Wajah', 'Makeup Placement Guide for 6 Face Shapes'],
  ['Bentuk wajah hasil scan Anda ditandai aktif. Klik bentuk wajah mana pun di bawah ini untuk melihat titik aplikasi Kontur, Perona Pipi, dan Highlighter.', 'Your scanned face shape is highlighted. Click any face shape below to inspect Contour, Blush, and Highlighter placement.'],
  ['Anda belum melakukan Scan Wajah AI. Silakan klik salah satu dari 6 bentuk wajah di bawah ini untuk melihat panduan tips penempatan, atau pindai wajah untuk menandai bentuk wajah Anda otomatis.', 'You have not run an AI Face Scan yet. Click any of the 6 face shapes below to view placement tips, or scan your face to highlight yours automatically.'],
  ['Belum Ada Hasil Scan Wajah AI', 'No AI Face Scan Result Yet'],
  ['Akun Anda belum memiliki hasil scan wajah. Silakan lakukan Scan Wajah AI untuk mendeteksi bentuk wajah otomatis, atau klik salah satu dari 6 bentuk wajah di atas untuk melihat panduan tips penempatan.', 'Your account has no face scan result yet. Start an AI Face Scan to detect your face shape automatically, or click one of the 6 shapes above.'],
  ['Mulai Scan Wajah AI', 'Start AI Face Scan'],
  ['BELANJA MAKEUP LANGSUNG', 'DIRECT SHOP MAKEUP'],
  ['Rekomendasi Produk Makeup Sesuai Undertone', 'Makeup Recommendations Matched to Your Undertone'],
  ['Shade otomatis menyesuaikan dengan hasil undertone Anda, lengkap dengan tombol menuju produk di Shopee.', 'Shades automatically match your undertone, complete with direct links to Shopee.'],
  ['PANDUAN WARNA PAKAIAN', 'WARDROBE COLOR GUIDE'],
  ['Panduan Warna Pakaian (Kaos, Kemeja & Blus)', 'Wardrobe Color Guide (T-Shirts, Shirts & Blouses)'],
  ['Klik pilihan warna pada setiap item untuk melihat tampilan warna pakaian yang membuat kulit tampak lebih cerah.', 'Click any color swatch on each garment to preview tones that brighten your complexion.'],
  ['Kaos', 'T-Shirt'],
  ['Kemeja', 'Shirt'],
  ['Blus', 'Blouse'],
  ['VIDEO TUTORIAL PILIHAN', 'CURATED VIDEO TUTORIALS'],
  ['Tutorial Makeup Sesuai Hasil Scan Anda', 'Makeup Tutorials Matching Your Scan'],
  ['Rekomendasi Video Tutorial Makeup', 'Recommended Makeup Video Tutorials'],
  ['Hasil Scan Anda', 'Your Scan Result'],
  ['Penempatan Kontur', 'Contour Placement'],
  ['Penempatan Blush', 'Blush Placement'],
  ['Penempatan Highlighter', 'Highlighter Placement'],

  // Face shape & catalog-data items
  ['Wajah Oval', 'Oval Face'],
  ['Wajah Bulat', 'Round Face'],
  ['Wajah Kotak', 'Square Face'],
  ['Wajah Hati', 'Heart Face'],
  ['Wajah Berlian', 'Diamond Face'],
  ['Wajah Lonjong', 'Oblong Face'],
  ['Proporsi seimbang dengan garis rahang melengkung lembut.', 'Balanced proportions with a softly curved jawline.'],
  ['Pipi penuh melengkung dengan lebar dan panjang wajah hampir seimbang.', 'Full curved cheeks with nearly equal face width and length.'],
  ['Garis rahang tegas dengan lebar dahi dan rahang proporsional.', 'Defined jawline with proportional forehead and jaw width.'],
  ['Dahi lebih lebar dengan tulang pipi tinggi meruncing ke dagu.', 'Wider forehead with high cheekbones tapering to a narrow chin.'],
  ['Tulang pipi menonjol dengan dahi dan garis dagu lebih ramping.', 'Prominent cheekbones with a narrower forehead and jawline.'],
  ['Proporsi vertikal memanjang dengan garis pipi lurus anggun.', 'Elongated vertical proportions with sleek straight cheek lines.'],
  ['Palet Cool Undertone', 'Cool Undertone Palette'],
  ['Palet Warm Undertone', 'Warm Undertone Palette'],
  ['Palet Neutral Undertone', 'Neutral Undertone Palette'],
  ['Kulit dengan rona dasar pink, kemerahan, atau kebiruan tampak paling segar dan cerah dengan warna-warna bernuansa sejuk seperti Dusty Rose, Berry, Lavender, dan Soft Blue.', 'Skin with pink, rosy, or bluish undertones looks freshest and brightest in cool shades like Dusty Rose, Berry, Lavender, and Soft Blue.'],
  ['Kulit dengan rona dasar keemasan, kuning hangat, atau peach tampak bercahaya alami dengan palet warna hangat seperti Terracotta, Warm Coral, Olive, dan Creamy Beige.', 'Skin with golden, warm yellow, or peach undertones glows naturally in warm palettes like Terracotta, Warm Coral, Olive, and Creamy Beige.'],
  ['Perpaduan seimbang antara rona hangat dan sejuk membuat kulit Neutral harmonis dengan warna-warna lembut teredam (muted) seperti Rose Beige, Muted Sage, Soft Mauve, dan Sand.', 'A balanced blend of warm and cool tones harmonizes Neutral skin with soft muted shades like Rose Beige, Muted Sage, Soft Mauve, and Sand.'],
  ['Bentuk wajah Oval memiliki proporsi seimbang sehingga fokus riasan bertujuan mempertahankan harmoni alami wajah.', 'An Oval face has balanced proportions, so makeup placement focuses on preserving natural facial harmony.'],
  ['Baurkan tipis di bawah tulang pipi dari arah telinga menuju tengah pipi untuk dimensi lembut.', 'Blend lightly beneath the cheekbones from ear toward mid-cheek for subtle dimension.'],
  ['Sapukan di bagian tengah tulang pipi (apple of cheeks) lalu tarik ringan ke arah pelipis.', 'Sweep onto the apples of the cheeks and feather softly upward toward the temples.'],
  ['Sentuhkan di puncak tulang pipi, batang hidung, dan cupid’s bow agar kulit tampak dewy.', "Tap lightly onto cheekbone peaks, nasal bridge, and cupid's bow for a dewy glow."],
  ['Fokus placement untuk Round Face adalah memberi efek jenjang dan definisi sudut pada sisi luar pipi.', 'Round face placement focuses on lengthening and adding subtle angular definition along the outer cheeks.'],
  ['Aplikasikan di sisi luar pelipis, bawah tulang pipi dengan sudut menanjak, serta garis rahang luar.', 'Apply along the outer temples, diagonally upward beneath the cheekbones, and along the outer jawline.'],
  ['Baurkan menyudut ke atas di sepanjang tulang pipi menuju pelipis agar wajah tampak lebih tirus.', 'Blend upward at an angle along the cheekbones toward the temples to create a slimmer contour.'],
  ['Fokuskan di bagian tengah dahi, batang hidung, dan ujung dagu untuk menarik perhatian ke tengah.', 'Focus on the center forehead, nasal bridge, and chin tip to draw light inward.'],
  ['Teknik placement bertujuan melembutkan sudut rahang dan dahi yang tegas agar siluet wajah lebih halus.', 'Placement techniques aim to soften crisp jaw and forehead angles for a smoother facial silhouette.'],
  ['Baurkan di sudut luar dahi (pelipis atas) dan sudut rahang bawah secara lembut.', 'Blend softly along the outer forehead corners (upper temples) and lower jaw angles.'],
  ['Sapukan membulat lembut di bagian tengah pipi untuk memberi kesan rona manis dan halus.', 'Sweep in soft circular motions on the center cheeks for a gentle, lifted flush.'],
  ['Aplikasikan di atas tulang pipi bagian dalam, tengah dahi, dan dagu.', 'Apply above the inner cheekbones, center forehead, and chin.'],
  ['Fokus riasan adalah menyeimbangkan area dahi yang lebar dengan bagian dagu yang meruncing.', 'Makeup placement focuses on balancing a wider forehead with a tapering chin.'],
  ['Baurkan di sisi kiri-kanan pelipis, garis rambut atas, dan sedikit di ujung bawah dagu.', 'Blend along both temples, upper hairline, and lightly under the tip of the chin.'],
  ['Aplikasikan sedikit lebih rendah di bagian bawah tulang pipi agar bagian tengah wajah tampak penuh.', 'Apply slightly lower beneath the cheekbones so the mid-face appears balanced and full.'],
  ['Sentuhkan di puncak tulang pipi dan pangkal hidung, hindari area dahi terlalu lebar.', 'Tap on cheekbone peaks and nose bridge while avoiding brightening wide forehead edges.'],
  ['Tulang pipi yang menonjol dilembutkan sambil memberi kesan proporsional pada dahi dan dagu.', 'Prominent cheekbones are softened while adding balanced proportion to the forehead and chin.'],
  ['Baurkan tipis tepat di bawah bagian paling lebar tulang pipi tanpa menariknya terlalu ke dalam.', 'Blend lightly right beneath the widest point of the cheekbones without pulling too far inward.'],
  ['Sapukan horizontal lembut di bagian depan pipi agar tulang pipi samping tidak terlihat terlalu tajam.', 'Sweep softly horizontally across the front cheeks so outer cheekbones appear less sharp.'],
  ['Berikan kilau di bagian tengah dahi dan dagu untuk menyeimbangkan area pipi.', 'Add glow to the center of the forehead and chin to balance the cheek area.'],
  ['Placement riasan diarahkan secara horizontal untuk menciptakan ilusi wajah yang lebih pendek dan penuh.', 'Placement is guided horizontally to create the illusion of a slightly shorter, fuller face.'],
  ['Baurkan di sepanjang garis rambut dahi atas serta bagian bawah dagu.', 'Blend along the upper forehead hairline and underside of the chin.'],
  ['Sapukan mendatar (horizontal) dari bagian tengah pipi ke arah telinga untuk menambah lebar visual.', 'Sweep horizontally from mid-cheek outward toward the ears to add visual width.'],
  ['Fokuskan hanya pada puncak tulang pipi samping, kurangi highlighter di dahi dan dagu.', 'Focus only on the outer cheekbone peaks and minimize highlighter on forehead and chin.'],

  // Outfits
  ['Kaos Katun Harian Crew-Neck', 'Essential Cotton Crew-Neck T-Shirt'],
  ['Kemeja Linen Kancing Depan', 'Tailored Linen Button-Up Shirt'],
  ['Blus Lipit Feminin Lembut', 'Soft Pleated Feminine Blouse'],
  ['Kaos katun harian dengan warna sejuk yang menetralkan rona kemerahan berlebih dan membuat kulit tampak lebih bersih.', 'Everyday cotton tee in cool tones that calm excess redness and make your complexion look clearer.'],
  ['Kemeja berkerah dan berkancing penuh untuk tampilan rapi ke kantor maupun kampus tanpa membuat kulit terlihat pucat.', 'Full button-down collared shirt for a polished office or campus look without washing out your skin tone.'],
  ['Blouse feminin dengan potongan lembut dan lipatan rapi yang memberi kesan cerah seketika pada Cool Undertone.', 'Feminine pleated blouse with a tailored drape that instantly brightens Cool undertones.'],
  ['T-Shirt katun lembut dengan nuansa hangat keemasan yang membuat rona kulit Warm tampak sehat dan bercahaya.', 'Soft cotton tee in warm golden hues that keep Warm skin looking vibrant and radiant.'],
  ['Kemeja berkerah berkancing dengan palet earthy hangat yang menyatu harmonis dengan undertone keemasan Anda.', 'Button-down collared shirt in a warm earthy palette that harmonizes with golden undertones.'],
  ['Blouse berpotongan anggun dalam pilihan warna hangat yang menghindarkan wajah dari kesan kusam.', 'Gracefully tailored blouse in warm tones that prevent dullness around the face.'],
  ['T-Shirt harian dengan warna netral teredam (muted) yang menjaga keseimbangan rona hangat dan sejuk kulit Anda.', 'Everyday tee in muted neutral shades that preserve the balance between warm and cool skin tones.'],
  ['Kemeja linen berkerah dan berkancing depan dengan warna seimbang yang elegan untuk aktivitas formal maupun kasual.', 'Button-front linen shirt in balanced tones ideal for both formal and casual wear.'],
  ['Blouse ringan dengan detail lipit lembut yang menonjolkan kilau alami kulit Neutral Undertone.', 'Lightweight pleated blouse designed to highlight the natural glow of Neutral undertones.'],

  // Scan page
  ['Pemindai Kulit & Bentuk Wajah AI', 'AI Skin & Face Shape Scanner'],
  ['Posisikan Wajah di Tengah Bingkai', 'Center Your Face Inside the Frame'],
  ['● STUDIO AI LANGSUNG', '● LIVE AI STUDIO'],
  ['Sensor Cahaya: Memeriksa...', 'Light Sensor: Checking...'],
  ['Sensor Cahaya: Optimal ✓', 'Light Sensor: Optimal ✓'],
  ['⏳ Mengaktifkan kamera & memeriksa wajah...', '⏳ Starting camera & checking face...'],
  ['📷 Mulai Scan Wajah', '📷 Start Face Scan'],
  ['Wajah Tidak Dapat Terdeteksi', 'Face Cannot Be Detected'],
  ['Posisikan wajah Anda tepat di tengah bingkai oval kamera.', 'Position your face directly inside the camera oval frame.'],
  ['Mengerti & Posisikan Ulang', 'Got It & Reposition'],
  ['Cahaya: Memeriksa...', 'Light: Checking...'],
  ['Cahaya: Optimal ✓', 'Light: Optimal ✓'],
  ['Cahaya: Terlalu Kuning', 'Light: Too Yellow'],
  ['🔍 Mengarahkan Wajah ke Kamera...', '🔍 Aligning Face with Camera...'],
  ['🔍 Memastikan wajah bebas kacamata...', '🔍 Verifying no glasses or obstruction...'],
  ['✅ Wajah & Pencahayaan Optimal • Siap Scan', '✅ Face & Lighting Optimal • Ready to Scan'],
  ['⚠️ Cahaya Terlalu Gelap / Redup', '⚠️ Lighting Too Dark / Dim'],
  ['⚠️ Cahaya Lampu Terlalu Kuning', '⚠️ Room Lighting Too Yellow'],
  ['⚠️ Lepas Kacamata / Posisikan Wajah', '⚠️ Remove Glasses / Reposition Face'],
  ['Pencahayaan terlalu redup sehingga AI tidak dapat menganalisis warna kulit. Pindah ke ruangan yang lebih terang.', 'Lighting is too dim for AI skin tone analysis. Please move to a brighter area.'],
  ['Cahaya di sekitar Anda terlalu kuning (warm light). Gunakan pencahayaan yang lebih netral.', 'Ambient lighting is too yellow (warm light). Please use neutral white lighting.'],
  ['Arahkan wajah Anda ke depan kamera dalam bingkai oval.', 'Face the camera directly inside the oval guide.'],
  ['Terdeteksi kacamata atau benda di area mata. Harap lepas kacamata terlebih dahulu agar AI dapat memindai wajah dengan akurat.', 'Glasses or an obstruction was detected near your eyes. Please remove your glasses first for an accurate scan.'],
  ['Area mulut/dagu tertutup masker atau benda lain. Pastikan wajah terbuka penuh.', 'Mouth/chin area appears covered by a mask or object. Please keep your face fully uncovered.'],

  // Beauty Profile
  ['Belum Ada Hasil Analisis', 'No Analysis Result Yet'],
  ['Anda Belum Melakukan Scan Wajah AI', 'You Have Not Completed an AI Face Scan'],
  ['📷 Mulai Scan AI Sekarang →', '📷 Start AI Scan Now →'],
  ['📸 Foto Wajah Saat Scan', '📸 Scanned Face Photo'],
  ['Hasil Kecantikan AI Personal Anda', 'Your Personal AI Beauty Result'],
  ['✨ Coba Shade Foundation di AR', '✨ Try Foundation Shades in AR'],
  ['📷 Scan Ulang', '📷 Scan Again'],
  ['Panduan Definisi Wajah', 'Face Definition Guide'],
  ['Panduan Kontur, Blush & Highlight Sesuai Bentuk Wajah', 'Contour, Blush & Highlight Guide by Face Shape'],
  ['Afiliasi Shopee • Sesuai Undertone Anda', 'Shopee Affiliate • Matched to Your Undertone'],
  ['Rekomendasi Shade Makeup', 'Recommended Makeup Shades'],
  ['Harmoni Warna Pakaian', 'Color Harmony Wardrobe'],
  ['Padu Padan Warna Pakaian', 'Matching Outfit Color Harmony'],
  ['Tutorial Makeup — Undertone', 'Makeup Tutorials — Undertone'],
  ['Tutorial Makeup — Bentuk Wajah', 'Makeup Tutorials — Face Shape'],

  // AR Filter
  ['Uji Coba Riasan Wajah Virtual', 'Virtual Complexion Try-On'],
  ['Filter AR Natural Sheer', 'AR Filter Natural Sheer'],
  ['Makeup tipis & ringan yang otomatis beradaptasi dengan undertone kulit Anda. Tekstur asli kulit tetap terlihat segar tanpa efek tebal / dempul.', 'Lightweight, breathable makeup that adapts to your skin undertone while keeping your natural skin texture fresh.'],
  ['UJI COBA AR LANGSUNG', 'LIVE AR TRY-ON'],
  ['👁️ Kamera Asli (Tanpa Filter)', '👁️ Bare Face (No Filter)'],
  ['👁️ Tahan: Wajah Asli', '👁️ Hold: Bare Face'],
  ['Hasil Natural Sheer', 'Natural Sheer Finish'],
  ['Pilihan Shade', 'Shade Options'],
  ['Formula Tipis & Alami', 'Sheer & Natural Formula'],
  ['Formula makeup diselaraskan tipis alami agar pori-pori dan kilau sehat wajah Anda tetap bersinar.', 'Makeup formula blends sheerly and naturally so your real pores and healthy glow remain visible.'],
  ['Reset (Kamera Asli)', 'Reset (Original Camera)'],
  ['Pindai Ulang Scan Wajah AI →', 'Retake AI Face Scan →'],

  // Saved, Profile & Auth
  ['Penanda Pribadi Anda', 'Your Personal Bookmark'],
  ['Item Tersimpan', 'Saved Items'],
  ['Semua produk makeup, outfit, dan video tutorial yang Anda simpan lengkap dengan link pembelian langsung.', 'All makeup products, outfits, and tutorial videos you saved with direct shopping links.'],
  ['Produk Makeup', 'Makeup Products'],
  ['Pakaian', 'Outfits'],
  ['Video Tutorial', 'Video Tutorials'],
  ['Klik foto untuk unggah / ganti foto profil', 'Click photo to upload / change profile picture'],
  ['✨ Profil Kecantikan Saya', '✨ My Beauty Profile'],
  ['♥ Item Tersimpan', '♥ Saved Items'],
  ['Catatan Pemindaian & Analisis', 'Recording & Analysis Log'],
  ['Riwayat Scan', 'Scan History'],
  ['Belum Ada Item Tersimpan', 'No Saved Items Yet'],
  ['Anda belum menyimpan panduan warna pakaian, produk makeup, atau tutorial pada kategori ini.', 'You have not saved any outfit guides, makeup products, or tutorials in this category.'],
  ['Belum Ada Riwayat Scan Wajah', 'No Face Scan History Yet'],
  ['Mulai Scan AI Sekarang', 'Start AI Scan Now'],
  ['Hapus Semua Riwayat', 'Clear All History'],
  ['Lihat Hasil', 'View Result'],
  ['Hapus Riwayat Scan?', 'Delete Scan History?'],
  ['Apakah Anda yakin ingin menghapus data riwayat scan wajah ini? Tindakan ini tidak dapat dibatalkan.', 'Are you sure you want to delete this face scan history record? This action cannot be undone.'],
  ['Riwayat scan berhasil dihapus', 'Scan history deleted'],
  ['Masuk ke akun GLOSSA Anda untuk membuka Dasbor & Scan Wajah AI.', 'Sign in to your GLOSSA account to access your Dashboard & AI Face Scan.'],
  ['Alamat Email', 'Email Address'],
  ['Kata Sandi', 'Password'],
  ['Lupa kata sandi?', 'Forgot password?'],
  ['Belum punya akun?', "Don't have an account?"],
  ['Sudah punya akun?', 'Already have an account?'],
  ['Buat akun baru untuk memulai analisis personal beauty Anda di GLOSSA.', 'Create a new account to start your personal beauty analysis in GLOSSA.'],
  ['Nama Lengkap', 'Full Name'],
  ['Tanggal Lahir', 'Date of Birth'],
  ['Batas usia: 15 – 50 tahun', 'Age requirement: 15 – 50 years'],
  ['Ketentuan Kata Sandi:', 'Password Requirements:'],
  ['Minimal 8 karakter', 'Minimum 8 characters'],
  ['Mengandung huruf kapital', 'Contains uppercase letter'],
  ['Mengandung angka', 'Contains a number'],

  // Testimoni landing page (index.html)
  ['"Baru sadar selama ini pakai baju kuning terang bikin muka kelihatan kusam karena undertone aku Neutral. Setelah ikutin Wardrobe Color Guide GLOSSA ke Rose Beige & Muted Sage, kulit kelihatan jauh lebih cerah!"', '"I just realized bright yellow tops made my face look dull because my undertone is Neutral. After following GLOSSA Wardrobe Color Guide to Rose Beige & Muted Sage, my skin looks so much brighter!"'],
  ['"AR Filter-nya ngebantu banget sebelum checkout di Shopee! Aku langsung ketemu shade 11C yang nyatu di kulit tanpa abu-abu atau keorenan."', '"The AR Filter helped me so much before checking out on Shopee! I found shade 11C right away blending naturally without looking ashy or orange."'],
  ['"Tips placement contour & highlighter buat Round Face ringkas dan gampang dipraktikkin. Pipi kelihatan lebih tirus dan link tutorial TikTok-nya juga langsung pas buat Warm Undertone."', '"The contour & highlighter placement tips for Round Face are concise and easy to follow. My cheeks look slimmer and the TikTok tutorial links fit my Warm Undertone."'],
  ['"Suka banget sama panduan warna kemeja & t-shirt di fitur Wardrobe. Enggak bingung lagi milih warna atasan kalau mau ketemu klien atau ngampus."', '"Love the shirt & t-shirt color guide in Wardrobe. No more guessing top colors before meeting clients or going to campus."'],
  ['"Dulu salah terus taruh blush on yang bikin tulang pipi makin lebar. Setelah cek Face Shape Placement Tips di GLOSSA, hasil makeup harian jadi jauh lebih lembut dan proporsional."', '"I used to place blush poorly which made my cheekbones look wider. After checking Face Shape Placement Tips on GLOSSA, my daily makeup looks much softer and balanced."'],
  ['"Praktis banget karena dari hasil AI Scan langsung dikasih rekomendasi shade lip cream dan blush yang cocok, tinggal klik langsung menuju produk aslinya di Shopee."', '"Super convenient because after the AI Scan I immediately got matching lip cream and blush shade picks with one-click links straight to Shopee."']
];

// Alias lama/variasi teks HTML asli agar tetap tertangkap ke ID maupun EN
const GLOSSA_ALIASES_TO_ID = {
  'AI PERSONAL COLOR & FACE SHAPE STYLIST': 'PENATA WARNA PERSONAL & BENTUK WAJAH AI',
  'Discover Your Natural Beauty with GLOSSA': 'Temukan Kecantikan Alami Anda bersama GLOSSA',
  'Get Started': 'Mulai Sekarang',
  'Sign In to Dashboard': 'Masuk ke Dasbor',
  'AI Skin & Face Scan': 'Scan Kulit & Wajah AI',
  'HOW GLOSSA WORKS': 'CARA KERJA GLOSSA',
  'Create Account & Sign In': 'Buat Akun & Masuk',
  'Lakukan AI Face Scan': 'Lakukan Scan Wajah AI',
  'Eksplorasi Hasil di Dashboard': 'Eksplorasi Hasil di Dasbor',
  'INSIDE THE APPLICATION': 'FITUR DI DALAM APLIKASI',
  '01 • AI SCAN': '01 • SCAN AI',
  '03 • PLACEMENT TIPS': '03 • TIPS PENEMPATAN',
  '04 • DIRECT SHOP': '04 • BELANJA LANGSUNG',
  '05 • TUTORIAL LINK': '05 • TAUTAN TUTORIAL',
  '06 • WARDROBE': '06 • LEMARI PAKAIAN',
  '6 FACE SHAPE GUIDE': 'PANDUAN 6 BENTUK WAJAH',
  'USER STORIES & REVIEWS': 'KISAH & ULASAN PENGGUNA',
  'READY TO BEGIN': 'SIAP MEMULAI',
  'Verified GLOSSA User': 'Pengguna Terverifikasi GLOSSA',
  'Siap Menemukan Personal Beauty Profile Anda?': 'Siap Menemukan Profil Kecantikan Personal Anda?',
  'Masuk ke akun Anda untuk memulai AI Face Scan dan membuka seluruh hasil personal Anda di Dashboard.': 'Masuk ke akun Anda untuk memulai Scan Wajah AI dan membuka seluruh hasil personal Anda di Dasbor.',
  'Platform AI Personal Color & Face Shape Stylist untuk membantu menemukan shade makeup, tips placement wajah, video tutorial, dan palet warna Wardrobe paling harmonis.': 'Platform Penata Warna Personal & Bentuk Wajah AI untuk membantu menemukan shade makeup, tips penempatan wajah, video tutorial, dan palet warna pakaian paling harmonis.',
  'Official Channels': 'Kanal Resmi',
  '© 2026 GLOSSA Beauty AI. All rights reserved.': '© 2026 GLOSSA Beauty AI. Hak cipta dilindungi.',
  '© 2026 GLOSSA. All rights reserved.': '© 2026 GLOSSA. Hak cipta dilindungi.',
  'PERSONAL BEAUTY WORKSPACE': 'RUANG KECANTIKAN PERSONAL',
  'Gunakan AR Filter, lihat tips placement contour & highlighter, klik produk makeup, tonton tutorial sesuai hasil, dan cek warna Wardrobe.': 'Gunakan Filter AR, lihat tips penempatan kontur & highlighter, klik produk makeup, tonton tutorial sesuai hasil, dan cek warna pakaian.',
  'Anda coba AR Filter, pelajari tips placement untuk ke-6 bentuk wajah, dan eksplorasi rekomendasi makeup serta warna pakaian Anda.': 'Anda, coba Filter AR, pelajari tips penempatan untuk ke-6 bentuk wajah, dan eksplorasi rekomendasi makeup serta warna pakaian Anda.',
  'berbasis AI untuk mencoba AR Filter, mengetahui titik penempatan contour & highlighter, menemukan produk makeup, tutorial video sesuai hasil scan, hingga panduan warna pakaian di Wardrobe Anda.': 'berbasis AI untuk mencoba Filter AR, mengetahui titik penempatan kontur & highlighter, menemukan produk makeup, tutorial video sesuai hasil scan, hingga panduan warna pakaian Anda.',
  'Anda, coba AR Filter, pelajari tips placement untuk ke-6 bentuk wajah, dan eksplorasi rekomendasi makeup serta warna pakaian Anda.': 'Anda, coba Filter AR, pelajari tips penempatan untuk ke-6 bentuk wajah, dan eksplorasi rekomendasi makeup serta warna pakaian Anda.',
  'Coba AR Filter': 'Coba Filter AR',
  'Lihat Placement Tips': 'Lihat Tips Penempatan',
  'Buka Wardrobe Guide': 'Buka Panduan Pakaian',
  '6 FACE SHAPES & PLACEMENT TIPS': '6 BENTUK WAJAH & TIPS PENEMPATAN',
  'Panduan Placement Makeup untuk 6 Bentuk Wajah': 'Panduan Penempatan Makeup untuk 6 Bentuk Wajah',
  'Contour': 'Kontur',
  'Blush': 'Perona Pipi',
  'DIRECT SHOP MAKEUP': 'BELANJA MAKEUP LANGSUNG',
  'WARDROBE COLOR GUIDE': 'PANDUAN WARNA PAKAIAN',
  'Panduan Warna Pakaian (T-Shirt, Kemeja & Blouse)': 'Panduan Warna Pakaian (Kaos, Kemeja & Blus)',
  'T-Shirt': 'Kaos',
  'Blouse': 'Blus',
  'CURATED VIDEO TUTORIALS': 'VIDEO TUTORIAL PILIHAN',
  '● LIVE AI STUDIO': '● STUDIO AI LANGSUNG',
  'AI Skin & Face Shape Scanner': 'Pemindai Kulit & Bentuk Wajah AI',
  'Anda Belum Melakukan AI Face Scan': 'Anda Belum Melakukan Scan Wajah AI',
  '📷 Mulai AI Scan Sekarang →': '📷 Mulai Scan AI Sekarang →',
  'Your Personal AI Beauty Result': 'Hasil Kecantikan AI Personal Anda',
  'Face Definition Guide': 'Panduan Definisi Wajah',
  'Panduan Contour, Blush & Highlight Sesuai Bentuk Wajah': 'Panduan Kontur, Blush & Highlight Sesuai Bentuk Wajah',
  'Shopee Affiliate • Sesuai Undertone Anda': 'Afiliasi Shopee • Sesuai Undertone Anda',
  'Color Harmony Wardrobe': 'Harmoni Warna Pakaian',
  'Matching Outfit Color Harmony': 'Padu Padan Warna Pakaian',
  'Tutorial Makeup — Face Shape': 'Tutorial Makeup — Bentuk Wajah',
  'Virtual Complexion Try-On': 'Uji Coba Riasan Wajah Virtual',
  'AR Filter Natural Sheer': 'Filter AR Natural Sheer',
  'Makeup tipis & breathable yang otomatis beradaptasi dengan undertone kulit Anda. Tekstur asli kulit tetap terlihat segar tanpa efek tebal / dempul.': 'Makeup tipis & ringan yang otomatis beradaptasi dengan undertone kulit Anda. Tekstur asli kulit tetap terlihat segar tanpa efek tebal / dempul.',
  'LIVE AR TRY-ON': 'UJI COBA AR LANGSUNG',
  'Natural Sheer Finish': 'Hasil Natural Sheer',
  'Formula makeup diselaraskan tipis alami (breathable) agar pori-pori dan kilau sehat wajah Anda tetap bersinar.': 'Formula makeup diselaraskan tipis alami agar pori-pori dan kilau sehat wajah Anda tetap bersinar.',
  'Pindai Ulang AI Face Scan →': 'Pindai Ulang Scan Wajah AI →',
  'Your Personal Bookmark': 'Penanda Pribadi Anda',
  'Recording & Analysis Log': 'Catatan Pemindaian & Analisis',
  'Mulai AI Scan Sekarang': 'Mulai Scan AI Sekarang',
  'Masuk ke akun GLOSSA Anda untuk membuka Dashboard & AI Face Scan.': 'Masuk ke akun GLOSSA Anda untuk membuka Dasbor & Scan Wajah AI.',
  'Skin Undertone': 'Rona Dasar Kulit',
  'Contour Placement': 'Penempatan Kontur',
  'Blush Placement': 'Penempatan Blush',
  'Highlighter Placement': 'Penempatan Highlighter',
  'Tailored Linen Button-Up Kemeja': 'Kemeja Linen Kancing Depan',
  'Essential Cotton Crew-Neck T-Shirt': 'Kaos Katun Harian Crew-Neck',
  'Soft Pleated Feminine Blouse': 'Blus Lipit Feminin Lembut',
  'Kaos': 'Kaos',
  'Anda belum menyimpan panduan warna outfit, produk makeup, atau tutorial pada kategori ini.': 'Anda belum menyimpan panduan warna pakaian, produk makeup, atau tutorial pada kategori ini.',
  'Silakan Sign In terlebih dahulu untuk melihat item tersimpan.': 'Silakan masuk terlebih dahulu untuk melihat item tersimpan.',
  'Anda belum melakukan AI Face Scan. Silakan klik salah satu dari 6 bentuk wajah di bawah ini untuk melihat panduan placement tips, atau scan wajah untuk menandai bentuk wajah Anda otomatis.': 'Anda belum melakukan Scan Wajah AI. Silakan klik salah satu dari 6 bentuk wajah di bawah ini untuk melihat panduan tips penempatan, atau pindai wajah untuk menandai bentuk wajah Anda otomatis.',
  'Akun Anda belum memiliki hasil scan wajah. Silakan lakukan AI Face Scan untuk mendeteksi bentuk wajah otomatis, atau klik salah satu dari 6 bentuk wajah di atas untuk melihat panduan placement tips.': 'Akun Anda belum memiliki hasil scan wajah. Silakan lakukan Scan Wajah AI untuk mendeteksi bentuk wajah otomatis, atau klik salah satu dari 6 bentuk wajah di atas untuk melihat panduan tips penempatan.',
  'Mulai AI Face Scan': 'Mulai Scan Wajah AI',
  'Bentuk wajah hasil scan Anda ditandai aktif. Klik bentuk wajah mana pun di bawah ini untuk melihat titik aplikasi Contour, Blush, dan Highlighter.': 'Bentuk wajah hasil scan Anda ditandai aktif. Klik bentuk wajah mana pun di bawah ini untuk melihat titik aplikasi Kontur, Perona Pipi, dan Highlighter.'
};

const __glossaToIdMap = Object.create(null);
const __glossaToEnMap = Object.create(null);
GLOSSA_BI_DICT.forEach(([idStr, enStr]) => {
  __glossaToIdMap[enStr] = idStr;
  __glossaToIdMap[idStr] = idStr;
  __glossaToEnMap[idStr] = enStr;
  __glossaToEnMap[enStr] = enStr;
});
Object.keys(GLOSSA_ALIASES_TO_ID).forEach((mixed) => {
  const cleanId = GLOSSA_ALIASES_TO_ID[mixed];
  __glossaToIdMap[mixed] = cleanId;
  if (__glossaToEnMap[cleanId]) {
    __glossaToEnMap[mixed] = __glossaToEnMap[cleanId];
  }
});

const GLOSSA_ID_PATTERNS = [
  [/^See More \((\d+) Produk Lainnya\)$/, 'Lihat Lainnya ($1 Produk Lainnya)'],
  [/^Semua \((\d+)\)$/, 'Semua ($1)'],
  [/^All \((\d+)\)$/, 'Semua ($1)'],
  [/^DETAIL PLACEMENT • (.+)$/, 'DETAIL PENEMPATAN • $1'],
  [/^ACTIVE PROFILE • (.+)$/, 'PROFIL AKTIF • $1'],
  [/^PREVIEW PALET • (.+)$/, 'PRATINJAU PALET • $1'],
  [/^(.+) Undertone • (.+) Face$/, '$1 Undertone • Wajah $2'],
  [/^🎨 Undertone: (.+)$/, '🎨 Undertone: $1'],
  [/^💎 Face Shape: (.+)$/, '💎 Bentuk Wajah: $1'],
  [/^✨ Skin Depth: (.+)$/, '✨ Kedalaman Kulit: $1'],
  [/^Shade Aktif: (.+)$/, 'Shade Aktif: $1'],
  [/^TONE: (.+)$/, 'TONE: $1']
];

const GLOSSA_EN_PATTERNS = [
  [/^See More \((\d+) Produk Lainnya\)$/, 'See More ($1 More Products)'],
  [/^Lihat Lainnya \((\d+) Produk Lainnya\)$/, 'See More ($1 More Products)'],
  [/^Semua \((\d+)\)$/, 'All ($1)'],
  [/^Tutorial Makeup — (Cool|Neutral|Warm) Undertone$/, 'Makeup Tutorials — $1 Undertone'],
  [/^Tutorial Makeup — (\w+) Face Shape$/, 'Makeup Tutorials — $1 Face Shape'],
  [/^Tutorial Makeup Sesuai Hasil Scan Anda \((.+)\)$/, 'Makeup Tutorials Matching Your Scan ($1)'],
  [/^Rekomendasi Shade Makeup \((.+)\)$/, 'Recommended Makeup Shades ($1)'],
  [/^Matching Outfit Color Harmony \((.+)\)$/, 'Matching Outfit Color Harmony ($1)'],
  [/^Menampilkan (\d+) riwayat scan milik$/, 'Showing $1 scan history entries for'],
  [/^DETAIL PLACEMENT • (.+)$/, 'PLACEMENT DETAILS • $1'],
  [/^ACTIVE PROFILE • (.+)$/, 'ACTIVE PROFILE • $1'],
  [/^PREVIEW PALET • (.+)$/, 'PALETTE PREVIEW • $1'],
  [/^Contoh Palet Referensi \((.+)\)$/, 'Sample Reference Palette ($1)'],
  [/^Cahaya: Redup \((\d+)\)$/, 'Light: Dim ($1)'],
  [/^Shade Aktif: (.+)$/, 'Active Shade: $1'],
  [/^Analisis AI menunjukkan kulit Anda memiliki rona dasar (.+) dengan struktur wajah (.+)\.$/, 'AI analysis shows your skin has a $1 undertone with a $2 face shape structure.']
];

const GLOSSA_BI_ATTRS = [
  ['Klik untuk mengganti foto profil', 'Click to change profile picture'],
  ['Unggah Foto Profil', 'Upload Profile Picture'],
  ['Masukkan email', 'Enter your email'],
  ['Masukkan kata sandi', 'Enter your password'],
  ['Masukkan nama lengkap', 'Enter your full name'],
  ['Pilih tanggal lahir (15 – 50 tahun)', 'Select date of birth (ages 15 – 50)'],
  ['Contoh: Glossa2026', 'Example: Glossa2026']
];
const __glossaAttrId = Object.create(null);
const __glossaAttrEn = Object.create(null);
GLOSSA_BI_ATTRS.forEach(([idA, enA]) => {
  __glossaAttrId[enA] = idA;
  __glossaAttrId[idA] = idA;
  __glossaAttrEn[idA] = enA;
  __glossaAttrEn[enA] = enA;
});

function getGlossaLang() {
  try {
    return localStorage.getItem(GLOSSA_LANG_KEY) === 'en' ? 'en' : 'id';
  } catch (e) {
    return 'id';
  }
}

function translateGlossaText(core, lang) {
  const dict = lang === 'en' ? __glossaToEnMap : __glossaToIdMap;
  const patterns = lang === 'en' ? GLOSSA_EN_PATTERNS : GLOSSA_ID_PATTERNS;
  if (dict[core]) return dict[core];
  for (let i = 0; i < patterns.length; i++) {
    const [re, rep] = patterns[i];
    if (re.test(core)) return core.replace(re, rep);
  }
  return null;
}

function applyGlossaLanguage(lang) {
  if (!document.body) return;
  if (__glossaLangObserver) __glossaLangObserver.disconnect();

  document.documentElement.lang = lang;
  document.querySelectorAll('.glossa-lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent) continue;
    const tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'CODE') continue;
    if (parent.closest && parent.closest('#glossaLangToggle')) continue;

    if (!__glossaOrigTextMap.has(node)) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      __glossaOrigTextMap.set(node, node.nodeValue);
    }

    const orig = __glossaOrigTextMap.get(node);
    const lead = (orig.match(/^\s+/) || [''])[0];
    const trail = (orig.match(/\s+$/) || [''])[0];
    const core = orig.trim().replace(/\s+/g, ' ');
    const translated = translateGlossaText(core, lang);
    const nextVal = translated ? (lead ? ' ' : '') + translated + (trail ? ' ' : '') : orig;
    if (node.nodeValue !== nextVal) node.nodeValue = nextVal;
  }

  const attrMap = lang === 'en' ? __glossaAttrEn : __glossaAttrId;
  ['title', 'placeholder'].forEach((attr) => {
    document.querySelectorAll(`[${attr}]`).forEach((el) => {
      const dataKey = attr === 'title' ? 'origTitle' : 'origPlaceholder';
      if (!el.dataset[dataKey]) el.dataset[dataKey] = el.getAttribute(attr) || '';
      const orig = el.dataset[dataKey];
      el.setAttribute(attr, attrMap[orig] || orig);
    });
  });

  if (__glossaLangObserver) {
    __glossaLangObserver.observe(document.body, { childList: true, subtree: true });
  }
}

function setGlossaLang(lang) {
  const next = lang === 'en' ? 'en' : 'id';
  try {
    localStorage.setItem(GLOSSA_LANG_KEY, next);
  } catch (e) {}
  applyGlossaLanguage(next);
}

function initLanguageToggleInNavbar() {
  const navbar = document.querySelector('header.navbar');
  if (!navbar || document.getElementById('glossaLangToggle')) return;

  const toggle = document.createElement('div');
  toggle.id = 'glossaLangToggle';
  toggle.className = 'glossa-lang-toggle';
  toggle.setAttribute('role', 'group');
  toggle.setAttribute('aria-label', 'Pilihan Bahasa');
  toggle.innerHTML =
    '<button type="button" class="glossa-lang-btn" data-lang="id">Indonesia</button>' +
    '<button type="button" class="glossa-lang-btn" data-lang="en">English</button>';

  toggle.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('.glossa-lang-btn') : null;
    if (btn && btn.dataset.lang) setGlossaLang(btn.dataset.lang);
  });

  const lastChild = navbar.lastElementChild;
  if (lastChild && lastChild.tagName === 'DIV') {
    lastChild.insertBefore(toggle, lastChild.firstChild);
  } else {
    navbar.appendChild(toggle);
  }

  if (!__glossaLangObserver && typeof MutationObserver !== 'undefined') {
    __glossaLangObserver = new MutationObserver(() => {
      if (__glossaLangRaf) cancelAnimationFrame(__glossaLangRaf);
      __glossaLangRaf = requestAnimationFrame(() => applyGlossaLanguage(getGlossaLang()));
    });
  }

  applyGlossaLanguage(getGlossaLang());
}

document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  if (user) {
    if (user.name) {
      document.querySelectorAll('.js-user-name').forEach((el) => {
        el.textContent = user.name.toUpperCase();
      });
    }
    if (user.email) {
      document.querySelectorAll('.js-user-email').forEach((el) => {
        el.textContent = user.email;
      });
    }
  }

  const noticeBox = document.getElementById('loginGateNotice');
  const msg = sessionStorage.getItem('glossa_auth_notice');
  if (noticeBox && msg) {
    noticeBox.textContent = msg;
    noticeBox.style.display = 'block';
    sessionStorage.removeItem('glossa_auth_notice');
  }

  renderGlossaGlobalFooter();
  initLanguageToggleInNavbar();
  ensureCsrfToken();
  syncProductsFromDatabase();
});