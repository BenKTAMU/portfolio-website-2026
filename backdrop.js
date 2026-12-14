/* ==========================================================================
   The Arcane Spire — Seamless 360° Fantasy World Backdrop Renderer
   Multi-layer parallax sky, moon, nebula, aurora, mountain ranges, castles & cloud sea
   ========================================================================== */
(function () {
  'use strict';

  var canvas = document.getElementById('backdrop-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  var width = window.innerWidth;
  var height = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  var TWO_PI = Math.PI * 2;
  var SKY_SPAN = 1.65; // Horizontal radians visible across screen width

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function wrapToPi(a) {
    var x = (a + Math.PI) % TWO_PI;
    return (x < 0 ? x + TWO_PI : x) - Math.PI;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    var r = Math.round(lerp(c1[0], c2[0], t));
    var g = Math.round(lerp(c1[1], c2[1], t));
    var b = Math.round(lerp(c1[2], c2[2], t));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ------------------------------------------------------------------------
     1. Pre-rendered Detailed Full Moon (220x220 offscreen canvas)
     ------------------------------------------------------------------------ */
  var moonCanvas = document.createElement('canvas');
  moonCanvas.width = 220;
  moonCanvas.height = 220;
  (function buildMoonSprite() {
    var mCtx = moonCanvas.getContext('2d');
    var cx = 110;
    var cy = 110;
    var rad = 42;

    // Atmospheric moonbow outer halo
    var halo = mCtx.createRadialGradient(cx, cy, rad * 0.85, cx, cy, 108);
    halo.addColorStop(0, 'rgba(240, 232, 206, 0.36)');
    halo.addColorStop(0.35, 'rgba(130, 185, 225, 0.16)');
    halo.addColorStop(0.7, 'rgba(72, 128, 175, 0.06)');
    halo.addColorStop(1, 'rgba(10, 18, 36, 0)');
    mCtx.fillStyle = halo;
    mCtx.beginPath();
    mCtx.arc(cx, cy, 108, 0, TWO_PI);
    mCtx.fill();

    // Lunar disc base gradient
    var discGrad = mCtx.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, rad);
    discGrad.addColorStop(0, '#fffdf4');
    discGrad.addColorStop(0.65, '#eae2ce');
    discGrad.addColorStop(1, '#c3cad8');

    mCtx.save();
    mCtx.beginPath();
    mCtx.arc(cx, cy, rad, 0, TWO_PI);
    mCtx.clip();

    mCtx.fillStyle = discGrad;
    mCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

    // Subtle lunar maria
    var maria = [
      { x: -13, y: -10, rx: 14, ry: 9, rot: -0.3, a: 0.16 },
      { x: 10, y: -14, rx: 11, ry: 7, rot: 0.4, a: 0.13 },
      { x: -6, y: 8, rx: 16, ry: 10, rot: 0.2, a: 0.14 },
      { x: 15, y: 12, rx: 10, ry: 8, rot: -0.5, a: 0.12 },
      { x: -20, y: 14, rx: 8, ry: 6, rot: 0.1, a: 0.11 }
    ];
    maria.forEach(function (m) {
      mCtx.save();
      mCtx.translate(cx + m.x, cy + m.y);
      mCtx.rotate(m.rot);
      mCtx.fillStyle = 'rgba(102, 114, 138, ' + m.a + ')';
      mCtx.beginPath();
      mCtx.ellipse(0, 0, m.rx, m.ry, 0, 0, TWO_PI);
      mCtx.fill();
      mCtx.restore();
    });

    // Subtle crater rings
    var craters = [
      { x: 14, y: -4, r: 5.5 },
      { x: -18, y: 2, r: 4.0 },
      { x: 4, y: 19, r: 6.0 },
      { x: -4, y: -22, r: 3.5 }
    ];
    craters.forEach(function (cr) {
      mCtx.strokeStyle = 'rgba(120, 130, 152, 0.22)';
      mCtx.lineWidth = 1.2;
      mCtx.beginPath();
      mCtx.arc(cx + cr.x, cy + cr.y, cr.r, 0, TWO_PI);
      mCtx.stroke();
    });

    // Inner limb glow
    var limb = mCtx.createRadialGradient(cx, cy, rad * 0.72, cx, cy, rad);
    limb.addColorStop(0, 'rgba(255, 255, 255, 0)');
    limb.addColorStop(1, 'rgba(255, 250, 232, 0.35)');
    mCtx.fillStyle = limb;
    mCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

    mCtx.restore();
  })();

  /* ------------------------------------------------------------------------
     2. Seeded Stars, Cloud Puffs & Seamless 360° Harmonic Ridge Evaluators
     ------------------------------------------------------------------------ */
  var seed = 202608;
  function rand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  var starColors = ['#f9f1d8', '#cbe3ff', '#ffdca3', '#a6ece4'];
  var stars = [];
  for (var i = 0; i < 240; i++) {
    stars.push({
      az: rand() * TWO_PI,
      alt: 0.04 + rand() * 0.68,
      r: 0.6 + rand() * 1.45,
      color: starColors[i % starColors.length],
      phase: rand() * TWO_PI,
      speed: 0.7 + rand() * 1.6,
      glint: i % 19 === 0
    });
  }

  var clouds = [];
  for (var c = 0; c < 28; c++) {
    clouds.push({
      az: (c / 28) * TWO_PI + (rand() - 0.5) * 0.18,
      yFrac: 0.24 + rand() * 0.42,
      rx: 65 + rand() * 95,
      ry: 16 + rand() * 22,
      speed: 0.004 + rand() * 0.006,
      alpha: 0.06 + rand() * 0.09
    });
  }

  // Periodic 360° mountain harmonics (integer frequencies ensure seamless wrapping)
  function ridgeFar(az) {
    var v =
      0.42 * Math.sin(az * 2 + 0.4) +
      0.28 * Math.cos(az * 3 - 0.7) +
      0.22 * Math.sin(az * 5 + 1.2) +
      0.14 * Math.cos(az * 8 + 0.3) +
      0.09 * Math.sin(az * 13 - 0.5) +
      0.05 * Math.cos(az * 21 + 1.1);
    return clamp(0.45 + v * 0.36, 0.05, 0.98);
  }

  function ridgeMid(az) {
    var v =
      0.38 * Math.cos(az * 2 - 0.9) +
      0.26 * Math.sin(az * 4 + 0.5) +
      0.20 * Math.cos(az * 6 + 1.6) +
      0.12 * Math.sin(az * 11 - 0.2) +
      0.07 * Math.cos(az * 17 + 0.8);
    return clamp(0.44 + v * 0.38, 0.04, 0.96);
  }

  function ridgePine(az) {
    var v =
      0.40 * Math.sin(az * 3 + 1.1) +
      0.24 * Math.cos(az * 5 - 0.4) +
      0.16 * Math.sin(az * 9 + 0.7) +
      0.07 * Math.cos(az * 19 + 0.2);
    // Subtle pine-tree serration on slopes
    var pineTeeth = Math.abs(Math.sin(az * 68)) * 0.032 + Math.abs(Math.cos(az * 110)) * 0.018;
    return clamp(0.42 + v * 0.36 + pineTeeth, 0.05, 0.98);
  }

  function ridgeCloudSea(az, elapsed) {
    var drift = elapsed * 0.04;
    var v =
      0.42 * Math.sin(az * 3 + drift) +
      0.32 * Math.cos(az * 5 - drift * 0.7) +
      0.22 * Math.sin(az * 9 + drift * 1.3);
    return clamp(0.48 + v * 0.35, 0.05, 0.95);
  }

  // Distant castle/watchtower silhouettes placed on Layer 2 peaks
  var citadels = [
    { az: 1.68, scale: 1.0 },
    { az: 4.48, scale: 0.86 }
  ];

  function drawDistantCitadel(cx, baseY, sc, alpha, glowAlpha) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(11, 17, 34, ' + alpha + ')';

    // Castle wall & flanking keeps
    ctx.beginPath();
    ctx.moveTo(-24, 6);
    ctx.lineTo(-24, -10);
    ctx.lineTo(-18, -10);
    ctx.lineTo(-15, -24);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-5, -10);
    ctx.lineTo(-5, -20);
    ctx.lineTo(0, -34);
    ctx.lineTo(5, -20);
    ctx.lineTo(5, -10);
    ctx.lineTo(13, -10);
    ctx.lineTo(16, -21);
    ctx.lineTo(19, -10);
    ctx.lineTo(24, -10);
    ctx.lineTo(24, 6);
    ctx.closePath();
    ctx.fill();

    // Warm distant beacon lights
    ctx.fillStyle = 'rgba(255, 202, 102, ' + glowAlpha + ')';
    ctx.beginPath();
    ctx.arc(0, -21, 1.7, 0, TWO_PI);
    ctx.arc(-15, -15, 1.1, 0, TWO_PI);
    ctx.arc(16, -13, 1.1, 0, TWO_PI);
    ctx.fill();

    ctx.restore();
  }

  function drawAurora(elapsed, clearFactor, horizonOffset) {
    if (clearFactor <= 0.03) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    var ribbons = [
      { baseY: height * 0.17 + horizonOffset * 0.2, amp: 24, freq: 2.2, speed: 0.28, colorA: 'rgba(64, 212, 188, ', colorB: 'rgba(118, 130, 245, ', h: 72 },
      { baseY: height * 0.24 + horizonOffset * 0.25, amp: 18, freq: 3.1, speed: -0.22, colorA: 'rgba(86, 212, 200, ', colorB: 'rgba(212, 168, 83, ', h: 52 }
    ];

    ribbons.forEach(function (rb) {
      var steps = 26;
      ctx.beginPath();
      for (var s = 0; s <= steps; s++) {
        var x = (s / steps) * width;
        var nx = s / steps;
        var y = rb.baseY +
          Math.sin(nx * Math.PI * rb.freq + elapsed * rb.speed) * rb.amp +
          Math.cos(nx * Math.PI * (rb.freq + 1.5) - elapsed * 0.18) * (rb.amp * 0.45);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (var s2 = steps; s2 >= 0; s2--) {
        var x2 = (s2 / steps) * width;
        var nx2 = s2 / steps;
        var y2 = rb.baseY + rb.h +
          Math.sin(nx2 * Math.PI * rb.freq + elapsed * rb.speed + 0.5) * (rb.amp * 0.7);
        ctx.lineTo(x2, y2);
      }
      ctx.closePath();

      var grad = ctx.createLinearGradient(0, rb.baseY - rb.amp, 0, rb.baseY + rb.h + rb.amp);
      grad.addColorStop(0, rb.colorA + '0)');
      grad.addColorStop(0.45, rb.colorA + (0.14 * clearFactor).toFixed(3) + ')');
      grad.addColorStop(0.8, rb.colorB + (0.09 * clearFactor).toFixed(3) + ')');
      grad.addColorStop(1, rb.colorB + '0)');
      ctx.fillStyle = grad;
      ctx.fill();
    });

    ctx.restore();
  }

  function drawMountainLayer(options) {
    var parallax = options.parallax;
    var theta = options.theta;
    var baseY = options.baseY;
    var ampY = options.ampY;
    var ridgeFn = options.ridgeFn;
    var fillTop = options.fillTop;
    var fillBottom = options.fillBottom;
    var rimStroke = options.rimStroke;
    var samples = 96;

    ctx.beginPath();
    ctx.moveTo(-4, height + 4);
    for (var s = 0; s <= samples; s++) {
      var u = s / samples;
      var sx = u * width;
      var az = (u - 0.5) * SKY_SPAN + theta * parallax;
      var hNorm = ridgeFn(az);
      var sy = baseY - hNorm * ampY;
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(width + 4, height + 4);
    ctx.closePath();

    var grad = ctx.createLinearGradient(0, baseY - ampY, 0, height);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBottom);
    ctx.fillStyle = grad;
    ctx.fill();

    if (rimStroke) {
      ctx.beginPath();
      for (var s2 = 0; s2 <= samples; s2++) {
        var u2 = s2 / samples;
        var sx2 = u2 * width;
        var az2 = (u2 - 0.5) * SKY_SPAN + theta * parallax;
        var sy2 = baseY - ridgeFn(az2) * ampY;
        if (s2 === 0) ctx.moveTo(sx2, sy2);
        else ctx.lineTo(sx2, sy2);
      }
      ctx.strokeStyle = rimStroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  /* ------------------------------------------------------------------------
     3. Main Render Entrypoint
     ------------------------------------------------------------------------ */
  var lastState = {
    theta: 0,
    lookY: 9.4,
    elapsed: 0,
    rainIntensity: 0,
    lightningIntensity: 0
  };

  function render(state) {
    if (state) {
      lastState.theta = typeof state.theta === 'number' ? state.theta : lastState.theta;
      lastState.lookY = typeof state.lookY === 'number' ? state.lookY : lastState.lookY;
      lastState.elapsed = typeof state.elapsed === 'number' ? state.elapsed : lastState.elapsed;
      lastState.rainIntensity = typeof state.rainIntensity === 'number' ? state.rainIntensity : 0;
      lastState.lightningIntensity = typeof state.lightningIntensity === 'number' ? state.lightningIntensity : 0;
    }

    var theta = lastState.theta;
    var elapsed = lastState.elapsed;
    var rain = clamp(lastState.rainIntensity, 0, 1);
    var lightning = clamp(lastState.lightningIntensity, 0, 2);
    var clearFactor = 1 - rain * 0.78;
    var elevNorm = clamp((9.4 - lastState.lookY) / 15.0, 0, 1);
    var horizonOffset = (elevNorm - 0.35) * height * 0.14;

    // 1. Twilight Sky Gradient
    var zenith = lerpColor([4, 7, 19], [6, 9, 17], rain);
    var midSky = lerpColor([12, 24, 51], [13, 21, 34], rain);
    var horizSky = lerpColor([26, 45, 76], [19, 29, 45], rain);

    var skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, zenith);
    skyGrad.addColorStop(0.54, midSky);
    skyGrad.addColorStop(1, horizSky);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle upper-cloud sheet flash during storm lightning
    if (lightning > 0.02) {
      var flashAlpha = clamp(lightning * 0.22 * rain, 0, 0.32);
      var flashGrad = ctx.createRadialGradient(width * 0.35, height * 0.18, 10, width * 0.35, height * 0.18, width * 0.7);
      flashGrad.addColorStop(0, 'rgba(205, 228, 255, ' + flashAlpha.toFixed(3) + ')');
      flashGrad.addColorStop(1, 'rgba(130, 165, 220, 0)');
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Milky Way Nebula Band & Undulating Aurora Curtains
    if (clearFactor > 0.05) {
      ctx.save();
      ctx.translate(width * 0.5, height * 0.32);
      ctx.rotate(-0.32);
      var nebGrad = ctx.createLinearGradient(0, -90, 0, 90);
      nebGrad.addColorStop(0, 'rgba(72, 118, 178, 0)');
      nebGrad.addColorStop(0.5, 'rgba(92, 128, 198, ' + (0.09 * clearFactor).toFixed(3) + ')');
      nebGrad.addColorStop(1, 'rgba(128, 96, 178, 0)');
      ctx.fillStyle = nebGrad;
      ctx.fillRect(-width, -95, width * 2, 190);
      ctx.restore();

      drawAurora(elapsed, clearFactor, horizonOffset);
    }

    // 3. Twinkling Deep-Sky Starfield (parallax 0.25)
    var starOpacityScale = 1 - rain * 0.82;
    if (starOpacityScale > 0.04) {
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var relAz = wrapToPi(st.az - theta * 0.25);
        if (Math.abs(relAz) > SKY_SPAN * 0.62) continue;

        var sx = (relAz / SKY_SPAN + 0.5) * width;
        var sy = st.alt * height * 0.78 + horizonOffset * 0.22;
        var twinkle = 0.58 + 0.42 * Math.sin(elapsed * st.speed + st.phase);
        var alpha = twinkle * starOpacityScale;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, TWO_PI);
        ctx.fill();

        if (st.glint && twinkle > 0.82) {
          ctx.strokeStyle = st.color;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(sx - 4.5, sy);
          ctx.lineTo(sx + 4.5, sy);
          ctx.moveTo(sx, sy - 4.5);
          ctx.lineTo(sx, sy + 4.5);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 4. Full Moon & Halo (parallax 0.35)
    var moonRelAz = wrapToPi(0.52 - theta * 0.35);
    if (Math.abs(moonRelAz) < SKY_SPAN * 0.72) {
      var mx = (moonRelAz / SKY_SPAN + 0.5) * width;
      var my = height * 0.22 + horizonOffset * 0.25;
      var moonAlpha = 1 - rain * 0.55;
      ctx.save();
      ctx.globalAlpha = moonAlpha;
      ctx.drawImage(moonCanvas, mx - 110, my - 110);
      ctx.restore();
    }

    // Drifting Upper Clouds (cross moon & sky)
    for (var c = 0; c < clouds.length; c++) {
      var cl = clouds[c];
      var cAz = wrapToPi(cl.az + elapsed * cl.speed - theta * 0.38);
      if (Math.abs(cAz) > SKY_SPAN * 0.72) continue;
      var cx = (cAz / SKY_SPAN + 0.5) * width;
      var cy = cl.yFrac * height + horizonOffset * 0.3;
      var cAlpha = cl.alpha * (1 + rain * 1.45);
      var cGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cl.rx);
      cGrad.addColorStop(0, 'rgba(98, 124, 162, ' + cAlpha.toFixed(3) + ')');
      cGrad.addColorStop(1, 'rgba(30, 44, 72, 0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cl.rx, cl.ry, 0, 0, TWO_PI);
      ctx.fill();
    }

    // 5. Layer 1 — Far Snow-Capped Alpine Peaks (parallax 0.45)
    drawMountainLayer({
      parallax: 0.45,
      theta: theta,
      baseY: height * 0.80 + horizonOffset * 0.55,
      ampY: height * 0.24,
      ridgeFn: ridgeFar,
      fillTop: lerpColor([28, 44, 78], [22, 31, 48], rain),
      fillBottom: lerpColor([14, 22, 42], [12, 18, 30], rain),
      rimStroke: 'rgba(170, 202, 240, ' + (0.28 * clearFactor + lightning * 0.14).toFixed(3) + ')'
    });

    // 6. Layer 2 — Mid Craggy Fantasy Peaks + Distant Castle Silhouettes (parallax 0.65)
    var midBaseY = height * 0.86 + horizonOffset * 0.75;
    var midAmpY = height * 0.22;
    drawMountainLayer({
      parallax: 0.65,
      theta: theta,
      baseY: midBaseY,
      ampY: midAmpY,
      ridgeFn: ridgeMid,
      fillTop: lerpColor([19, 30, 56], [15, 22, 36], rain),
      fillBottom: lerpColor([10, 16, 33], [9, 13, 23], rain),
      rimStroke: 'rgba(128, 174, 212, ' + (0.18 * clearFactor + lightning * 0.16).toFixed(3) + ')'
    });

    for (var ci = 0; ci < citadels.length; ci++) {
      var cit = citadels[ci];
      var citRelAz = wrapToPi(cit.az - theta * 0.65);
      if (Math.abs(citRelAz) < SKY_SPAN * 0.62) {
        var citX = (citRelAz / SKY_SPAN + 0.5) * width;
        var citY = midBaseY - ridgeMid(cit.az) * midAmpY;
        drawDistantCitadel(citX, citY, cit.scale, 0.92, 0.82 - rain * 0.3);
      }
    }

    // 7. Layer 3 — Near Pine Mountain Ridges & Valley Mist (parallax 0.85)
    var pineBaseY = height * 0.92 + horizonOffset * 0.95;
    var pineAmpY = height * 0.19;
    drawMountainLayer({
      parallax: 0.85,
      theta: theta,
      baseY: pineBaseY,
      ampY: pineAmpY,
      ridgeFn: ridgePine,
      fillTop: lerpColor([12, 20, 38], [10, 15, 26], rain),
      fillBottom: lerpColor([6, 10, 20], [5, 8, 15], rain),
      rimStroke: 'rgba(86, 212, 200, ' + (0.10 * clearFactor + lightning * 0.12).toFixed(3) + ')'
    });

    // Subtle valley mist band tucked between mountains & cloud sea
    var mistY = height * 0.86 + horizonOffset * 0.85;
    var mistGrad = ctx.createLinearGradient(0, mistY - 45, 0, mistY + 55);
    mistGrad.addColorStop(0, 'rgba(60, 105, 145, 0)');
    mistGrad.addColorStop(0.5, 'rgba(86, 145, 185, ' + (0.11 + rain * 0.08).toFixed(3) + ')');
    mistGrad.addColorStop(1, 'rgba(10, 16, 30, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, mistY - 45, width, 100);

    // 8. Layer 4 — Billowing Moonlit Cloud Sea Along Bottom Horizon
    drawMountainLayer({
      parallax: 0.98,
      theta: theta,
      baseY: height * 1.01 + horizonOffset * 0.55,
      ampY: height * 0.12,
      ridgeFn: function (az) { return ridgeCloudSea(az, elapsed); },
      fillTop: lerpColor([28, 44, 72], [24, 34, 52], rain),
      fillBottom: lerpColor([8, 12, 24], [6, 9, 18], rain),
      rimStroke: 'rgba(180, 214, 245, ' + (0.20 + lightning * 0.25).toFixed(3) + ')'
    });
  }

  window.addEventListener('resize', function () {
    resize();
    render();
  });

  // Draw initial frame immediately so fallback mode & first paint show full scenery
  render(lastState);

  window.FantasyBackdrop = {
    render: render
  };
})();
