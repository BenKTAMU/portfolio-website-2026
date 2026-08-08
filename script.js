function toggleWarmTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  if (current === 'dark') {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('theme', 'light');
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
  }
}

// Restore saved theme on load
(function () {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();

// Skills Filtering & Searching
let currentCategory = 'all';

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
  const query = document.getElementById('skills-search-input').value.toLowerCase().trim();
  const cards = document.querySelectorAll('.skill-card');

  cards.forEach(card => {
    const cat = card.getAttribute('data-cat');
    const name = card.getAttribute('data-name').toLowerCase();

    const matchesCat = (currentCategory === 'all' || cat === currentCategory);
    const matchesQuery = (query === '' || name.includes(query));

    if (matchesCat && matchesQuery) {
      card.style.display = 'flex';
    } else {
      card.style.display = 'none';
    }
  });
}

// Copy Email Helper
function copyEmail(email, btn) {
  navigator.clipboard.writeText(email).then(() => {
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
    btn.style.color = 'var(--accent-moss)';
    btn.style.borderColor = 'var(--accent-moss)';
    setTimeout(() => {
      btn.innerHTML = originalText;
      btn.style.color = '';
      btn.style.borderColor = '';
    }, 2000);
  });
}

// Form Submit Handler
function handleFormSubmit(e) {
  e.preventDefault();
  alert('Thank you for reaching out! Your message has been sent successfully.');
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
  const rect = wrap.getBoundingClientRect();
  // normX from MediaPipe is mirrored along with canvas; map directly
  cursor.style.left = (normX * rect.width) + 'px';
  cursor.style.top = (normY * rect.height) + 'px';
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
  // Draw connections
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';

  HAND_CONNECTIONS.forEach(([i, j]) => {
    const a = landmarks[i];
    const b = landmarks[j];
    ctx.beginPath();
    ctx.moveTo(a.x * w, a.y * h);
    ctx.lineTo(b.x * w, b.y * h);
    ctx.stroke();
  });

  // Draw landmark dots
  landmarks.forEach((lm, idx) => {
    const isTip = [4, 8, 12, 16, 20].includes(idx);
    const isIndex = idx === 8;
    ctx.beginPath();
    ctx.arc(lm.x * w, lm.y * h, isIndex ? 6 : (isTip ? 4 : 3), 0, Math.PI * 2);
    ctx.fillStyle = isIndex ? 'rgba(184,64,50,0.95)' : (isTip ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.55)');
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
