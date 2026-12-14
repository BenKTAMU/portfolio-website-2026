// Ensure single unified night theme
document.documentElement.removeAttribute('data-theme');

/* ==========================================================================
   3D Rain Effect Toggle & Persistence
   ========================================================================== */
let rainActive = false;

function updateRainButton(enabled) {
  const btn = document.getElementById('rain-toggle-btn');
  if (!btn) return;
  btn.classList.toggle('active', Boolean(enabled));
  btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
}

function toggleRainEffect(forceState) {
  rainActive = typeof forceState === 'boolean' ? forceState : !rainActive;
  updateRainButton(rainActive);

  try {
    localStorage.setItem('rainEffect', rainActive ? 'on' : 'off');
  } catch (e) { /* ignore storage errors */ }

  if (window.TowerScene && typeof window.TowerScene.setRain === 'function') {
    window.TowerScene.setRain(rainActive);
  }
}

(function () {
  try {
    if (localStorage.getItem('rainEffect') === 'on') {
      rainActive = true;
    }
  } catch (e) { /* ignore storage errors */ }
  updateRainButton(rainActive);
})();

/* ==========================================================================
   Smooth Beat Navigation & Mobile Drawer
   ========================================================================== */
const TIER_BEAT_MAP = {
  hero: 0,
  experience: 1,
  projects: 5,
  skills: 8,
  education: 9,
  contact: 10
};

const MOBILE_BEAT_MAP = {
  hero: 0,
  experience: 2,
  projects: 6,
  skills: 9,
  education: 10,
  contact: 12
};

function toggleMobileMenu(forceState) {
  const drawer = document.getElementById('mobile-nav-drawer');
  const btn = document.getElementById('mobile-menu-btn');
  if (!drawer || !btn) return;

  const isOpen = drawer.classList.contains('open');
  const nextState = typeof forceState === 'boolean' ? forceState : !isOpen;

  drawer.classList.toggle('open', nextState);
  drawer.setAttribute('aria-hidden', nextState ? 'false' : 'true');
  btn.setAttribute('aria-expanded', nextState ? 'true' : 'false');
  btn.innerHTML = nextState
    ? '<i class="fa-solid fa-xmark"></i>'
    : '<i class="fa-solid fa-bars"></i>';
}

function stepSpireBeat(delta) {
  if (window.TowerScene && typeof window.TowerScene.stepBeat === 'function') {
    window.TowerScene.stepBeat(delta);
  }
}

function initOrbitalAnchorLinks() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    const hash = link.getAttribute('href').slice(1);
    if (!Object.prototype.hasOwnProperty.call(TIER_BEAT_MAP, hash)) return;

    link.addEventListener('click', function (e) {
      e.preventDefault();
      toggleMobileMenu(false);

      if (window.TowerScene && typeof window.TowerScene.scrollToSection === 'function') {
        window.TowerScene.scrollToSection(hash);
      } else {
        const isMobile = window.innerWidth < 960;
        const beat = isMobile ? MOBILE_BEAT_MAP[hash] : TIER_BEAT_MAP[hash];
        const total = isMobile ? 14.0 : 11.0;
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        const targetP = beat === 0 ? 0 : (beat + 0.22) / total;
        window.scrollTo({ top: targetP * maxScroll, behavior: 'smooth' });
      }
    });
  });

  document.addEventListener('click', function (e) {
    const drawer = document.getElementById('mobile-nav-drawer');
    const navbar = document.getElementById('navbar');
    if (!drawer || !drawer.classList.contains('open')) return;
    if (!drawer.contains(e.target) && (!navbar || !navbar.contains(e.target))) {
      toggleMobileMenu(false);
    }
  });
}

/* ==========================================================================
   Inspect Spire Mode & Keyboard Beat Navigation
   ========================================================================== */
function toggleInspectTower(forceState) {
  const isCurrentlyInspecting = document.body.classList.contains('inspect-mode');
  const nextState = typeof forceState === 'boolean' ? forceState : !isCurrentlyInspecting;

  if (nextState) {
    toggleMobileMenu(false);
    document.body.classList.add('inspect-mode');
  } else {
    document.body.classList.remove('inspect-mode');
  }

  if (window.TowerScene && typeof window.TowerScene.setInspectMode === 'function') {
    window.TowerScene.setInspectMode(nextState);
  }
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    const drawer = document.getElementById('mobile-nav-drawer');
    if (drawer && drawer.classList.contains('open')) {
      toggleMobileMenu(false);
      return;
    }
    if (document.body.classList.contains('inspect-mode')) {
      toggleInspectTower(false);
      return;
    }
  }

  if (
    document.body.classList.contains('inspect-mode') ||
    document.body.classList.contains('webgl-fallback') ||
    e.ctrlKey || e.metaKey || e.altKey
  ) {
    return;
  }

  const activeEl = document.activeElement;
  const tag = activeEl ? activeEl.tagName : '';
  if (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    (activeEl && activeEl.isContentEditable)
  ) {
    return;
  }

  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    e.preventDefault();
    stepSpireBeat(1);
  } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    e.preventDefault();
    stepSpireBeat(-1);
  }
});

/* ==========================================================================
   Unified Skills Grimoire Filtering & Searching
   ========================================================================== */
let currentCategory = 'all';

document.addEventListener('DOMContentLoaded', function () {
  initOrbitalAnchorLinks();
});

function filterSkills(category, btnElement) {
  currentCategory = category;
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');
  applySkillsFilter();
}

function searchSkills() {
  applySkillsFilter();
}

function applySkillsFilter() {
  const inputEl = document.getElementById('skills-search-input');
  const query = inputEl ? inputEl.value.toLowerCase().trim() : '';
  const emptyEl = document.getElementById('skills-empty');
  const cards = document.querySelectorAll('#skills-grid .skill-card');

  let visibleCount = 0;

  cards.forEach(card => {
    const cat = card.getAttribute('data-cat');
    const name = (card.getAttribute('data-name') || '').toLowerCase();

    const matchesCat = (currentCategory === 'all' || cat === currentCategory);
    const matchesQuery = (query === '' || name.includes(query));

    if (matchesCat && matchesQuery) {
      card.style.display = 'flex';
      visibleCount++;
    } else {
      card.style.display = 'none';
    }
  });

  if (emptyEl) {
    emptyEl.style.display = visibleCount === 0 ? 'flex' : 'none';
  }
}

/* ==========================================================================
   Contact Helpers
   ========================================================================== */
function copyEmail(email, btn) {
  const markCopied = () => {
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
    btn.style.color = 'var(--accent-teal)';
    btn.style.borderColor = 'var(--accent-teal)';
    setTimeout(() => {
      btn.innerHTML = originalText;
      btn.style.color = '';
      btn.style.borderColor = '';
    }, 2000);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(email).then(markCopied).catch(() => {
      fallbackCopyText(email);
      markCopied();
    });
  } else {
    fallbackCopyText(email);
    markCopied();
  }
}

function fallbackCopyText(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch (e) { /* ignore fallback errors */ }
  document.body.removeChild(ta);
}

let formStatusTimeout = null;
function handleFormSubmit(e) {
  e.preventDefault();
  const statusEl = document.getElementById('form-status');
  if (statusEl) {
    statusEl.innerHTML = '<i class="fa-solid fa-check-circle"></i> Thank you for reaching out! Your message has been sent.';
    statusEl.classList.add('visible');
    if (formStatusTimeout) clearTimeout(formStatusTimeout);
    formStatusTimeout = setTimeout(() => {
      statusEl.classList.remove('visible');
    }, 5000);
  }
  e.target.reset();
}

/* ==========================================================================
   AirMouse Live Demo — MediaPipe Hand Landmarker Integration
   ========================================================================== */

// ── State ──────────────────────────────────────────────────────────────────
let airMouseActive = false;
let airMouseStream = null;
let airMouseAnimFrame = null;
let handLandmarker = null;
let lastVideoTime = -1;

// Smoothing state (exponential moving average)
let smoothX = 0.5, smoothY = 0.5;
const SMOOTH_FACTOR = 0.22; // lower = smoother, higher = more responsive

// Pinch state
let wasPinching = false;
const PINCH_THRESHOLD = 0.075; // normalised distance threshold

// Metrics
let fpsFrames = 0;
let fpsLastTime = performance.now();

// ── Load MediaPipe lazily ──────────────────────────────────────────────────
async function loadMediaPipe() {
  // Dynamically import MediaPipe Tasks Vision from CDN
  const { HandLandmarker, FilesetResolver } =
    await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');

  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
  );

  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
      delegate: 'GPU'
    },
    runningMode: 'VIDEO',
    numHands: 1
  });
}

// ── Start camera ───────────────────────────────────────────────────────────
async function airMouseStartCamera() {
  const btn = document.getElementById('btn-enable-cam');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Starting…';

  try {
    // Request webcam
    airMouseStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
    });

    const video = document.getElementById('airmouse-video');
    video.srcObject = airMouseStream;
    await video.play();

    // Show active screen
    document.getElementById('demo-permission-screen').style.display = 'none';
    const activeScreen = document.getElementById('demo-active-screen');
    activeScreen.style.display = 'flex';

    // Show canvas wrap loading state
    document.getElementById('demo-loading').style.display = 'flex';

    // Load MediaPipe (lazy)
    if (!handLandmarker) {
      await loadMediaPipe();
    }

    // Hide loading, show cursor
    document.getElementById('demo-loading').style.display = 'none';
    document.getElementById('demo-cursor').style.display = 'block';

    // Size canvas to match video
    const canvas = document.getElementById('airmouse-canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    airMouseActive = true;
    airMouseLoop();

  } catch (err) {
    console.warn('AirMouse: camera denied —', err);
    document.getElementById('demo-permission-screen').style.display = 'none';
    document.getElementById('demo-fallback').style.display = 'flex';
  }
}

// ── Main detection loop ────────────────────────────────────────────────────
function airMouseLoop() {
  if (!airMouseActive) return;

  const video = document.getElementById('airmouse-video');
  const canvas = document.getElementById('airmouse-canvas');
  const ctx = canvas.getContext('2d');

  if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;

    const t0 = performance.now();
    const results = handLandmarker.detectForVideo(video, t0);
    const latency = (performance.now() - t0).toFixed(1);

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (results.landmarks && results.landmarks.length > 0) {
      const lm = results.landmarks[0];

      // Draw skeleton
      drawHandSkeleton(ctx, lm, canvas.width, canvas.height);

      // Index fingertip = landmark 8
      const tip = lm[8];
      // Flip X to match the mirrored selfie-cam display (scaleX(-1))
      const rawX = 1 - tip.x;
      const rawY = tip.y;

      // Exponential smooth
      smoothX = smoothX + SMOOTH_FACTOR * (rawX - smoothX);
      smoothY = smoothY + SMOOTH_FACTOR * (rawY - smoothY);

      // Map to canvas-wrap pixel coords (cursor lives in the wrap div)
      moveDemoCursor(smoothX, smoothY);

      // Pinch detection: thumb tip (4) ↔ index tip (8)
      const pinchDist = landmarkDist(lm[4], lm[8]);
      const isPinching = pinchDist < PINCH_THRESHOLD;

      updateHUD(isPinching ? 'CLICK' : 'TRACKING', isPinching);

      wasPinching = isPinching;

      // Update metrics
      document.getElementById('demo-latency').textContent = latency + ' ms';
      document.getElementById('demo-hand').textContent = results.handedness[0]?.[0]?.categoryName ?? 'det.';

    } else {
      updateHUD('IDLE', false);
      document.getElementById('demo-cursor').style.display = 'none';
      wasPinching = false;
    }

    // FPS counter
    fpsFrames++;
    const now = performance.now();
    if (now - fpsLastTime >= 1000) {
      document.getElementById('demo-fps').textContent = fpsFrames;
      fpsFrames = 0;
      fpsLastTime = now;
    }
  }

  airMouseAnimFrame = requestAnimationFrame(airMouseLoop);
}

// ── Helpers ────────────────────────────────────────────────────────────────
function landmarkDist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function moveDemoCursor(normX, normY) {
  const cursor = document.getElementById('demo-cursor');
  const wrap = document.getElementById('demo-canvas-wrap');
  // Use clientWidth/clientHeight so CSS 3D transforms on parent orbital card don't skew cursor coordinates
  cursor.style.left = (normX * wrap.clientWidth) + 'px';
  cursor.style.top = (normY * wrap.clientHeight) + 'px';
  cursor.style.display = 'block';
}

function updateHUD(label, clicking) {
  document.getElementById('hud-label').textContent = label;
  const dot = document.getElementById('hud-dot');
  if (clicking) {
    dot.classList.add('clicking');
  } else {
    dot.classList.remove('clicking');
  }
  const cursor = document.getElementById('demo-cursor');
  if (clicking) cursor.classList.add('clicking');
  else cursor.classList.remove('clicking');
}

// ── Draw hand skeleton ─────────────────────────────────────────────────────
// MediaPipe 21-point hand landmark connections
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],          // thumb
  [0, 5], [5, 6], [6, 7], [7, 8],          // index
  [0, 9], [9, 10], [10, 11], [11, 12],     // middle
  [0, 13], [13, 14], [14, 15], [15, 16],   // ring
  [0, 17], [17, 18], [18, 19], [19, 20],   // pinky
  [5, 9], [9, 13], [13, 17]              // palm
];

function drawHandSkeleton(ctx, landmarks, w, h) {
  // Draw connections in glowing gold
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  HAND_CONNECTIONS.forEach(([i, j]) => {
    const a = landmarks[i];
    const b = landmarks[j];
    ctx.beginPath();
    ctx.moveTo(a.x * w, a.y * h);
    ctx.lineTo(b.x * w, b.y * h);
    ctx.stroke();
  });

  // Draw landmark dots (arcane cyan index tip, gold fingertips)
  landmarks.forEach((lm, idx) => {
    const isTip = [4, 8, 12, 16, 20].includes(idx);
    const isIndex = idx === 8;
    ctx.beginPath();
    ctx.arc(lm.x * w, lm.y * h, isIndex ? 6 : (isTip ? 4 : 3), 0, Math.PI * 2);
    ctx.fillStyle = isIndex
      ? 'rgba(86, 212, 200, 0.95)'
      : (isTip ? 'rgba(212, 168, 83, 0.92)' : 'rgba(245, 235, 214, 0.6)');
    ctx.fill();
  });
}

// ── Stop camera ────────────────────────────────────────────────────────────
function airMouseStop() {
  airMouseActive = false;
  if (airMouseAnimFrame) cancelAnimationFrame(airMouseAnimFrame);
  if (airMouseStream) {
    airMouseStream.getTracks().forEach(t => t.stop());
    airMouseStream = null;
  }
  const video = document.getElementById('airmouse-video');
  if (video) video.srcObject = null;

  // Reset to permission screen
  document.getElementById('demo-active-screen').style.display = 'none';
  const permScreen = document.getElementById('demo-permission-screen');
  permScreen.style.display = 'flex';
  const btn = document.getElementById('btn-enable-cam');
  btn.disabled = false;
  btn.innerHTML = '<i class="fa-solid fa-camera"></i> Enable Camera';

  document.getElementById('demo-cursor').style.display = 'none';
  document.getElementById('hud-label').textContent = 'IDLE';
  document.getElementById('demo-fps').textContent = '--';
  document.getElementById('demo-latency').textContent = '-- ms';
  document.getElementById('demo-hand').textContent = 'none';
  wasPinching = false;
}
