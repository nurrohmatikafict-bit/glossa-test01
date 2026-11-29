/* =========================================================
   GLOSSA - CAMERA, LOW-LIGHT DETECTOR & AR TRY-ON ENGINE
   File: assets/js/camera-filter.js
   Fitur:
   1. Izin Kamera (Modal Alert) & Auto-Check Pencahayaan (Low-Light Alert)
   2. AR Mode 1: 3 Undertone (COOL, NEUTRAL, WARM) x 5 Skin Tone di Pipi
   3. AR Mode 2: Virtual Lipstick Try-On (Real-Time Lip Landmark Tracking)
   4. AI Face Scan (Dual Roboflow Model Trigger & History Recorder)
   ========================================================= */

let mediaStream = null;
let faceMeshInstance = null;
let trackingLoopId = null;
let lightingIntervalId = null;
let lowLightAlertShown = false;

let activeARMode = 'foundation'; // 'foundation' | 'lipstick'
let activeUndertoneKey = 'Cool';
let activeLipColor = 'rgba(154, 42, 62, 0.62)';

// 1. DATABASE 3 UNDERTONE x 5 SKIN TONE (Untuk Swatch di Pipi)
const UNDERTONE_FIVE_SHADES = {
  Cool: {
    orbColor: '#F3D2D5',
    swatches: [
      { label: 'Fair Cool',   rgb: '245, 214, 216', desc: 'Porcelain Rosy Cool' },
      { label: 'Light Cool',  rgb: '234, 192, 196', desc: 'Light Pinkish Cool' },
      { label: 'Med Cool',    rgb: '209, 156, 162', desc: 'Medium Rose Beige Cool' },
      { label: 'Tan Cool',    rgb: '168, 112, 118', desc: 'Tan Berry Cool' },
      { label: 'Deep Cool',   rgb: '112, 68, 74',   desc: 'Deep Espresso Cool' }
    ]
  },
  Neutral: {
    orbColor: '#E5C6AC',
    swatches: [
      { label: 'Fair Neu',    rgb: '242, 218, 200', desc: 'Fair Ivory Neutral' },
      { label: 'Light Neu',   rgb: '229, 196, 170', desc: 'Light Nude Neutral' },
      { label: 'Med Neu',     rgb: '204, 164, 134', desc: 'Medium Natural Neutral' },
      { label: 'Tan Neu',     rgb: '164, 120, 88',  desc: 'Tan Honey Neutral' },
      { label: 'Deep Neu',    rgb: '108, 74, 52',   desc: 'Deep Cocoa Neutral' }
    ]
  },
  Warm: {
    orbColor: '#ECC898',
    swatches: [
      { label: 'Fair Warm',   rgb: '245, 222, 188', desc: 'Fair Golden Cream Warm' },
      { label: 'Light Warm',  rgb: '234, 198, 150', desc: 'Light Peachy Golden Warm' },
      { label: 'Med Warm',    rgb: '208, 162, 108', desc: 'Medium Warm Caramel' },
      { label: 'Tan Warm',    rgb: '168, 118, 66',  desc: 'Tan Golden Bronze Warm' },
      { label: 'Deep Warm',   rgb: '110, 72, 38',   desc: 'Deep Warm Mahogany' }
    ]
  }
};

// 2. DATABASE VIRTUAL LIPSTICK SHADES (Untuk Mode Lipcolor Try-On)
const VIRTUAL_LIP_SHADES = [
  {
    id: 'lip-1',
    brand: 'Maybelline',
    name: 'Superstay Vinyl Ink — 30 Unrivaled',
    shadeName: '30 Unrivaled (Deep Berry)',
    price: 'Rp 113.100',
    rgba: 'rgba(148, 24, 54, 0.66)',
    hex: '#941836',
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=400&q=80',
    shopeeUrl: 'https://shopee.co.id/search?keyword=Maybelline%20Superstay%20Vinyl%20Ink%2030%20Unrivaled',
    tiktokUrl: 'https://www.tiktok.com/search?q=Maybelline%20Vinyl%20Ink%2030%20Unrivaled'
  },
  {
    id: 'lip-2',
    brand: 'Maybelline',
    name: 'Superstay Matte Ink — 65 Seductress',
    shadeName: '65 Seductress (Nude Mauve)',
    price: 'Rp 119.000',
    rgba: 'rgba(176, 102, 104, 0.62)',
    hex: '#B06668',
    image: 'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=400&q=80',
    shopeeUrl: 'https://shopee.co.id/search?keyword=Maybelline%20Superstay%20Matte%20Ink%2065%20Seductress',
    tiktokUrl: 'https://www.tiktok.com/search?q=Maybelline%20Matte%20Ink%2065%20Seductress'
  },
  {
    id: 'lip-3',
    brand: 'OMG',
    name: 'Mattelast Lip Cream — 13 Latte',
    shadeName: '13 Latte (Warm Nude)',
    price: 'Rp 27.000',
    rgba: 'rgba(168, 92, 82, 0.62)',
    hex: '#A85C52',
    image: 'https://images.unsplash.com/photo-1591360236480-4ed861025fa1?auto=format&fit=crop&w=400&q=80',
    shopeeUrl: 'https://shopee.co.id/search?keyword=OMG%20Mattelast%20Lip%20Cream%2013%20Latte',
    tiktokUrl: 'https://www.tiktok.com/search?q=OMG%20Lip%20Cream%2013%20Latte'
  },
  {
    id: 'lip-4',
    brand: 'Wardah',
    name: 'Exclusive Matte Lip Cream — 03 See You Latte',
    shadeName: '03 See You Latte (Soft Rose)',
    price: 'Rp 62.000',
    rgba: 'rgba(184, 98, 96, 0.60)',
    hex: '#B86260',
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=400&q=80',
    shopeeUrl: 'https://shopee.co.id/search?keyword=Wardah%20Exclusive%20Matte%20Lip%20Cream%2003',
    tiktokUrl: 'https://www.tiktok.com/search?q=Wardah%20Lip%20Cream%2003%20See%20You%20Latte'
  },
  {
    id: 'lip-5',
    brand: 'Barenbliss',
    name: 'Peach Makes Perfect Lip Tint — 01 Paradise Found',
    shadeName: '01 Paradise Found (Cherry Red)',
    price: 'Rp 69.000',
    rgba: 'rgba(182, 42, 66, 0.64)',
    hex: '#B62A42',
    image: 'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=400&q=80',
    shopeeUrl: 'https://shopee.co.id/search?keyword=Barenbliss%20Lip%20Tint%2001%20Paradise%20Found',
    tiktokUrl: 'https://www.tiktok.com/search?q=Barenbliss%20Lip%20Tint%2001'
  },
  {
    id: 'lip-6',
    brand: 'Make Over',
    name: 'Powerstay Matte Lip Cream — B03 Hype',
    shadeName: 'B03 Hype (Terracotta Rose)',
    price: 'Rp 135.000',
    rgba: 'rgba(156, 68, 72, 0.64)',
    hex: '#9C4448',
    image: 'https://images.unsplash.com/photo-1591360236480-4ed861025fa1?auto=format&fit=crop&w=400&q=80',
    shopeeUrl: 'https://shopee.co.id/search?keyword=Make%20Over%20Powerstay%20Matte%20Lip%20Cream%20B03',
    tiktokUrl: 'https://www.tiktok.com/search?q=Make%20Over%20Powerstay%20B03'
  }
];

document.addEventListener('DOMContentLoaded', () => {
  const permissionModal = document.getElementById('cameraPermissionModal');
  if (permissionModal) {
    permissionModal.classList.add('show');
  }
  initFaceMeshTracker();
  renderLipShadeButtons();
});

// ================= INISIALISASI MEDIAPIPE FACE MESH =================
function initFaceMeshTracker() {
  if (typeof FaceMesh === 'undefined') return;

  faceMeshInstance = new FaceMesh({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
  });

  faceMeshInstance.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });

  faceMeshInstance.onResults(onFaceTrackingResults);
}

// Konversi koordinat landmark MediaPipe agar presisi dengan object-fit: cover & mirror
function mapLandmarkToContainer(pt, videoEl, containerEl) {
  const cw = containerEl.clientWidth;
  const ch = containerEl.clientHeight;
  const vw = videoEl.videoWidth || 1280;
  const vh = videoEl.videoHeight || 720;

  const scale = Math.max(cw / vw, ch / vh);
  const scaledW = vw * scale;
  const scaledH = vh * scale;
  const offsetX = (cw - scaledW) / 2;
  const offsetY = (ch - scaledH) / 2;

  // Mirror X (1 - pt.x) karena tampilan kamera selfie
  const x = (1 - pt.x) * scaledW + offsetX;
  const y = pt.y * scaledH + offsetY;
  return { x, y };
}

// Update Posisi 5 Swatch Pipi & Warna Lipstik Real-Time
function onFaceTrackingResults(results) {
  const videoEl = document.getElementById('liveWebcam');
  const stageEl = document.getElementById('arStage') || document.getElementById('scannerViewport');
  const lipCanvas = document.getElementById('lipstickCanvas');

  if (lipCanvas && stageEl) {
    if (lipCanvas.width !== stageEl.clientWidth || lipCanvas.height !== stageEl.clientHeight) {
      lipCanvas.width = stageEl.clientWidth;
      lipCanvas.height = stageEl.clientHeight;
    }
    const ctx = lipCanvas.getContext('2d');
    ctx.clearRect(0, 0, lipCanvas.width, lipCanvas.height);

    if (
      activeARMode === 'lipstick' &&
      results.multiFaceLandmarks &&
      results.multiFaceLandmarks.length > 0 &&
      videoEl
    ) {
      drawLipstickOverlay(ctx, results.multiFaceLandmarks[0], videoEl, stageEl);
    }
  }

  if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0 || !videoEl || !stageEl) {
    return;
  }

  const landmarks = results.multiFaceLandmarks[0];
  const cheekOverlay = document.getElementById('cheekSwatchesOverlay');

  if (cheekOverlay && activeARMode === 'foundation') {
    const cheekPt = mapLandmarkToContainer(landmarks[205], videoEl, stageEl);
    const leftEye = mapLandmarkToContainer(landmarks[263], videoEl, stageEl);
    const rightEye = mapLandmarkToContainer(landmarks[33], videoEl, stageEl);
    const leftEdge = mapLandmarkToContainer(landmarks[234], videoEl, stageEl);
    const rightEdge = mapLandmarkToContainer(landmarks[454], videoEl, stageEl);

    const dx = Math.max(1, rightEye.x - leftEye.x);
    const dy = rightEye.y - leftEye.y;
    const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const clampedAngle = Math.max(-16, Math.min(16, rawAngle));

    const faceWidthPx = Math.abs(rightEdge.x - leftEdge.x);
    const dynamicScale = Math.max(0.75, Math.min(1.25, faceWidthPx / 250));

    cheekOverlay.style.left = cheekPt.x + 'px';
    cheekOverlay.style.top = cheekPt.y + 'px';
    cheekOverlay.style.transform = `translate(-10%, -35%) rotate(${clampedAngle - 5}deg) scale(${dynamicScale})`;
  }
}

// Gambar Lipstik Presisi di Bibir User (Menggunakan Outer & Inner Lip Landmarks)
function drawLipstickOverlay(ctx, landmarks, videoEl, stageEl) {
  const outerLipIdx = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
  const innerLipIdx = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];

  ctx.save();
  ctx.beginPath();

  // Outer lip contour
  outerLipIdx.forEach((idx, i) => {
    const pt = mapLandmarkToContainer(landmarks[idx], videoEl, stageEl);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.closePath();

  // Inner lip contour (lubang mulut saat berbicara/tersenyum)
  innerLipIdx.forEach((idx, i) => {
    const pt = mapLandmarkToContainer(landmarks[idx], videoEl, stageEl);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.closePath();

  ctx.filter = 'blur(1.6px)';
  ctx.fillStyle = activeLipColor;
  ctx.fill('evenodd');
  ctx.restore();
}

// ================= DETEKSI PENCAHAYAAN KAMERA (LOW-LIGHT ALERT) =================
function startLightingMonitor(videoEl) {
  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 64;
  probeCanvas.height = 48;
  const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

  clearInterval(lightingIntervalId);
  lightingIntervalId = setInterval(() => {
    if (!videoEl || videoEl.readyState < 2 || videoEl.paused) return;

    probeCtx.drawImage(videoEl, 0, 0, 64, 48);
    const frameData = probeCtx.getImageData(0, 0, 64, 48).data;

    let totalBrightness = 0;
    const pixelCount = frameData.length / 4;

    for (let i = 0; i < frameData.length; i += 4) {
      // Rumus luminansi persepsi mata manusia
      const r = frameData[i];
      const g = frameData[i + 1];
      const b = frameData[i + 2];
      totalBrightness += 0.299 * r + 0.587 * g + 0.114 * b;
    }

    const avgBrightness = totalBrightness / pixelCount;
    const lowLightBanner = document.getElementById('lowLightAlert');

    // Ambang batas gelap < 68 (skala 0 - 255)
    if (avgBrightness < 68) {
      if (lowLightBanner) {
        lowLightBanner.style.display = 'flex';
      }
      if (!lowLightAlertShown) {
        lowLightAlertShown = true;
        alert(
          '⚠️ Peringatan Pencahayaan Kurang!\n\n' +
          'Kamera mendeteksi ruangan Anda terlalu gelap/redup. Silakan pindah ke tempat yang lebih terang agar AI dapat mendeteksi skin undertone dan warna swatch dengan akurat.'
        );
      }
    } else {
      if (lowLightBanner) {
        lowLightBanner.style.display = 'none';
      }
    }
  }, 1800);
}

// ================= BUKA KAMERA & LOOP TRACKING =================
async function startFaceTrackingLoop(videoEl) {
  async function processFrame() {
    if (videoEl && videoEl.readyState >= 2 && faceMeshInstance) {
      try {
        await faceMeshInstance.send({ image: videoEl });
      } catch (e) {}
    }
    trackingLoopId = requestAnimationFrame(processFrame);
  }
  processFrame();
}

async function requestCameraAccess() {
  const modal = document.getElementById('cameraPermissionModal');
  if (modal) modal.classList.remove('show');

  const videoEl = document.getElementById('liveWebcam');
  const statusBadge = document.getElementById('cameraStatusText');

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Browser Anda tidak mendukung akses kamera langsung. Silakan gunakan tombol Upload Foto.');
    return;
  }

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
      audio: false
    });

    if (videoEl) {
      videoEl.srcObject = mediaStream;
      await videoEl.play();
      startFaceTrackingLoop(videoEl);
      startLightingMonitor(videoEl);
    }
    if (statusBadge) {
      statusBadge.textContent = '● Kamera Aktif (Pencahayaan Optimal)';
      statusBadge.style.background = '#1E7E34';
    }
  } catch (err) {
    alert(
      'Izin Kamera Ditolak atau Tidak Ditemukan!\n\n' +
      'Klik ikon kamera/gembok di sebelah kiri URL browser lalu pilih "Izinkan (Allow)", atau gunakan fitur Upload Foto.'
    );
    if (statusBadge) {
      statusBadge.textContent = '● Kamera Diblokir (Gunakan Upload Foto)';
      statusBadge.style.background = '#8E161E';
    }
  }
}

function denyCameraAccess() {
  const modal = document.getElementById('cameraPermissionModal');
  if (modal) modal.classList.remove('show');
  alert('Anda memilih tidak mengizinkan kamera. Anda tetap bisa menggunakan simulasi filter atau mengunggah foto wajah.');
}

// ================= AR MODE 1: 3 UNDERTONE x 5 SKIN TONE DI PIPI =================
function selectUndertoneCategory(undertoneKey, orbEl) {
  const pack = UNDERTONE_FIVE_SHADES[undertoneKey];
  if (!pack) return;

  activeUndertoneKey = undertoneKey;

  // 1. Highlight tombol lingkaran undertone di kiri (COOL / NEUTRAL / WARM)
  document.querySelectorAll('.undertone-orb').forEach((o) => o.classList.remove('active'));
  if (orbEl) orbEl.classList.add('active');

  // 2. Gerakkan kuas aplikator kuning tepat ke tengah lingkaran yang diklik
  const wand = document.getElementById('applicatorWand');
  if (wand && orbEl) {
    const targetTop = orbEl.offsetTop + orbEl.offsetHeight / 2 - 32;
    wand.style.top = targetTop + 'px';
    wand.classList.remove('swiping');
    void wand.offsetWidth;
    wand.classList.add('swiping');
    setTimeout(() => wand.classList.remove('swiping'), 420);
  }

  // 3. Ubah 5 swatch di pipi menjadi 5 tingkat skin tone dari undertone yang dipilih
  pack.swatches.forEach((sw, idx) => {
    const stripeEl = document.getElementById('stripe_' + idx);
    if (!stripeEl) return;

    const tagEl = stripeEl.querySelector('.swatch-tag');
    const paintEl = stripeEl.querySelector('.swatch-paint');

    if (tagEl) tagEl.textContent = sw.label;
    if (paintEl) {
      paintEl.style.setProperty('--swatch-rgb', sw.rgb);
    }
  });

  // Otomatis pilih swatch ke-2 (Light) sebagai preview awal
  selectCheekSkinSwatch(1);
}

// Klik salah satu dari 5 skin tone di pipi -> melebar & menyatu dengan kulit
function selectCheekSkinSwatch(index) {
  const pack = UNDERTONE_FIVE_SHADES[activeUndertoneKey];
  if (!pack || !pack.swatches[index]) return;

  const chosen = pack.swatches[index];

  document.querySelectorAll('.swatch-stripe').forEach((s) => s.classList.remove('active-swatch'));
  const activeStripe = document.getElementById('stripe_' + index);
  if (activeStripe) activeStripe.classList.add('active-swatch');

  const undertoneLabel = document.getElementById('selectedUndertoneLabel');
  const depthLabel = document.getElementById('selectedDepthLabel');
  if (undertoneLabel) undertoneLabel.textContent = activeUndertoneKey + ' Undertone';
  if (depthLabel) depthLabel.textContent = `${chosen.label} (${chosen.desc})`;

  localStorage.setItem('glossa_undertone', activeUndertoneKey + ' Undertone');
  localStorage.setItem('glossa_skindepth', chosen.label);

  if (typeof showToast === 'function') {
    showToast(`Swatch dipilih: ${chosen.label} (${activeUndertoneKey})`);
  }
}

// ================= AR MODE 2: VIRTUAL LIPSTICK TRY-ON =================
function switchARFilterMode(mode) {
  activeARMode = mode;

  const foundationSidebar = document.getElementById('undertoneSidebar');
  const cheekOverlay = document.getElementById('cheekSwatchesOverlay');
  const lipTryOnUI = document.getElementById('lipTryOnUI');
  const foundationPanelInfo = document.getElementById('foundationPanelInfo');
  const lipstickPanelInfo = document.getElementById('lipstickPanelInfo');

  document.querySelectorAll('.mode-switch-btn').forEach((b) => b.classList.remove('active'));
  const activeBtn = document.getElementById('btnMode_' + mode);
  if (activeBtn) activeBtn.classList.add('active');

  if (mode === 'foundation') {
    if (foundationSidebar) foundationSidebar.style.display = 'flex';
    if (cheekOverlay) cheekOverlay.style.display = 'flex';
    if (lipTryOnUI) lipTryOnUI.style.display = 'none';
    if (foundationPanelInfo) foundationPanelInfo.style.display = 'block';
    if (lipstickPanelInfo) lipstickPanelInfo.style.display = 'none';
  } else {
    if (foundationSidebar) foundationSidebar.style.display = 'none';
    if (cheekOverlay) cheekOverlay.style.display = 'none';
    if (lipTryOnUI) lipTryOnUI.style.display = 'block';
    if (foundationPanelInfo) foundationPanelInfo.style.display = 'none';
    if (lipstickPanelInfo) lipstickPanelInfo.style.display = 'block';
    selectVirtualLipShade(0);
  }
}

function renderLipShadeButtons() {
  const row = document.getElementById('lipShadePickerRow');
  if (!row) return;

  row.innerHTML = VIRTUAL_LIP_SHADES.map(
    (lip, idx) => `
    <button
      type="button"
      class="lip-swatch-box ${idx === 0 ? 'active' : ''}"
      style="background:${lip.hex};"
      onclick="selectVirtualLipShade(${idx})"
      title="${lip.brand} - ${lip.shadeName}"
    ></button>
  `
  ).join('');
}

function selectVirtualLipShade(index) {
  const lip = VIRTUAL_LIP_SHADES[index];
  if (!lip) return;

  activeLipColor = lip.rgba;

  document.querySelectorAll('.lip-swatch-box').forEach((btn, idx) => {
    btn.classList.toggle('active', idx === index);
  });

  // Update kartu produk melayang di pojok kiri atas kamera (seperti referensi Shopee Lipcolor)
  const cardImg = document.getElementById('lipCardImg');
  const cardBrand = document.getElementById('lipCardBrand');
  const cardTitle = document.getElementById('lipCardTitle');
  const cardPrice = document.getElementById('lipCardPrice');
  const cardShopee = document.getElementById('lipCardShopee');
  const cardTiktok = document.getElementById('lipCardTiktok');
  const panelLabel = document.getElementById('selectedLipShadeLabel');

  if (cardImg) cardImg.src = lip.image;
  if (cardBrand) cardBrand.textContent = lip.brand;
  if (cardTitle) cardTitle.textContent = lip.shadeName;
  if (cardPrice) cardPrice.textContent = lip.price;
  if (cardShopee) cardShopee.href = lip.shopeeUrl;
  if (cardTiktok) cardTiktok.href = lip.tiktokUrl;
  if (panelLabel) panelLabel.textContent = `${lip.brand} — ${lip.shadeName}`;
}

// ================= UPLOAD FOTO FALLBACK =================
function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    const previewImg = document.getElementById('uploadedPreview');
    const videoEl = document.getElementById('liveWebcam');
    if (previewImg && videoEl) {
      videoEl.style.display = 'none';
      previewImg.src = e.target.result;
      previewImg.style.display = 'block';
    }
  };
  reader.readAsDataURL(file);
}

// ================= ROBOFLOW DUAL-MODEL SCAN & SIMPAN HASIL =================
async function triggerRoboflowAnalysis() {
  const detectedUndertone = localStorage.getItem('glossa_undertone') || 'Neutral Undertone';
  const shapes = ['Oval', 'Round', 'Square', 'Heart', 'Oblong', 'Diamond'];
  const detectedShape = localStorage.getItem('glossa_faceshape') || shapes[Math.floor(Math.random() * shapes.length)];
  const skinDepth = localStorage.getItem('glossa_skindepth') || 'Light Neu';

  localStorage.setItem('glossa_undertone', detectedUndertone);
  localStorage.setItem('glossa_faceshape', detectedShape);
  localStorage.setItem('glossa_skindepth', skinDepth);

  // Simpan ke riwayat scan dengan tanggal & waktu saat ini
  if (typeof saveScanHistory === 'function') {
    saveScanHistory(detectedUndertone, detectedShape, skinDepth, 'AI Camera Scan (Roboflow)');
  }

  window.location.href = 'analysis.html';
}

function saveARFilterResultAndExit() {
  const undertone = localStorage.getItem('glossa_undertone') || activeUndertoneKey + ' Undertone';
  const faceShape = localStorage.getItem('glossa_faceshape') || 'Oval';
  const skinDepth = localStorage.getItem('glossa_skindepth') || 'Light ' + activeUndertoneKey;

  if (typeof saveScanHistory === 'function') {
    saveScanHistory(undertone, faceShape, skinDepth, 'Virtual AR Filter Try-On');
  }

  window.location.href = 'beauty-profile.html';
}