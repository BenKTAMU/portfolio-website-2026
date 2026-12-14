/* ==========================================================================
   The Arcane Spire — Procedural Three.js 3D Fantasy Tower Scene
   Compatible with Three.js r134 (classic script, file:// and HTTP)
   ========================================================================== */
(function () {
  'use strict';

  var canvas = document.getElementById('tower-canvas');
  if (!canvas || typeof THREE === 'undefined') {
    if (document.body) document.body.classList.add('webgl-fallback');
    return;
  }

  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Procedural Canvas Textures
     ------------------------------------------------------------------------ */
  function createStoneTexture() {
    var size = 512;
    var colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    var ctx = colorCanvas.getContext('2d');

    var bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    var bCtx = bumpCanvas.getContext('2d');

    // Mortar base
    ctx.fillStyle = '#242733';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#222222';
    bCtx.fillRect(0, 0, size, size);

    var rows = 16;
    var rowH = size / rows;
    var seed = 42;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    for (var r = 0; r < rows; r++) {
      var cols = 8;
      var colW = size / cols;
      var offset = (r % 2 === 1) ? colW * 0.5 : 0;

      for (var c = -1; c <= cols; c++) {
        var x = c * colW + offset;
        var y = r * rowH;
        var w = colW - 3;
        var h = rowH - 3;

        var shade = 52 + Math.floor(rand() * 26);
        var warmShift = Math.floor(rand() * 10) - 4;
        var blueShift = Math.floor(rand() * 12);
        ctx.fillStyle = 'rgb(' + (shade + warmShift) + ',' + (shade + 2) + ',' + (shade + 10 + blueShift) + ')';
        ctx.fillRect(x + 1.5, y + 1.5, w, h);

        // Subtle weathering speckles & moss hints near mortar
        if (rand() > 0.65) {
          ctx.fillStyle = 'rgba(42, 74, 68, 0.25)';
          ctx.fillRect(x + 2, y + h - 5, w * 0.6, 4);
        }
        for (var s = 0; s < 5; s++) {
          var sx = x + 3 + rand() * (w - 6);
          var sy = y + 3 + rand() * (h - 6);
          ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,225,0.06)' : 'rgba(10,12,18,0.14)';
          ctx.fillRect(sx, sy, 3 + rand() * 5, 2);
        }

        // Bump height
        var bVal = 135 + Math.floor(rand() * 90);
        bCtx.fillStyle = 'rgb(' + bVal + ',' + bVal + ',' + bVal + ')';
        bCtx.fillRect(x + 2, y + 2, w - 1, h - 1);
      }
    }

    var map = new THREE.CanvasTexture(colorCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 4);
    map.encoding = THREE.sRGBEncoding;

    var bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 4);

    return { map: map, bumpMap: bumpMap };
  }

  function createRoofTexture() {
    var size = 512;
    var colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    var ctx = colorCanvas.getContext('2d');

    var bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    var bCtx = bumpCanvas.getContext('2d');

    ctx.fillStyle = '#151b30';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, size, size);

    var rows = 18;
    var cols = 14;
    var rowH = size / rows;
    var colW = size / cols;
    var seed = 1337;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    for (var r = 0; r < rows; r++) {
      var offset = (r % 2) * (colW * 0.5);
      for (var c = -1; c <= cols; c++) {
        var cx = c * colW + offset;
        var cy = r * rowH;

        var v = rand();
        var rCol = 24 + Math.floor(v * 18);
        var gCol = 32 + Math.floor(v * 20);
        var bCol = 64 + Math.floor(v * 34);

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + colW, cy);
        ctx.lineTo(cx + colW, cy + rowH * 0.7);
        ctx.lineTo(cx + colW * 0.5, cy + rowH * 1.15);
        ctx.lineTo(cx, cy + rowH * 0.7);
        ctx.closePath();
        ctx.fillStyle = 'rgb(' + rCol + ',' + gCol + ',' + bCol + ')';
        ctx.fill();

        // Subtle gold-vein edge highlight on random shingles
        ctx.strokeStyle = rand() > 0.85 ? 'rgba(212, 168, 83, 0.35)' : 'rgba(10, 14, 26, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Bump shingle
        bCtx.beginPath();
        bCtx.moveTo(cx, cy);
        bCtx.lineTo(cx + colW, cy);
        bCtx.lineTo(cx + colW, cy + rowH * 0.7);
        bCtx.lineTo(cx + colW * 0.5, cy + rowH * 1.1);
        bCtx.lineTo(cx, cy + rowH * 0.7);
        bCtx.closePath();
        var bv = 120 + Math.floor(v * 110);
        bCtx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
        bCtx.fill();
      }
    }

    var map = new THREE.CanvasTexture(colorCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 3);
    map.encoding = THREE.sRGBEncoding;

    var bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 3);

    return { map: map, bumpMap: bumpMap };
  }

  function createRuneRingTexture() {
    var size = 512;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    var cx = size / 2;
    var cy = size / 2;

    ctx.clearRect(0, 0, size, size);

    // Outer & inner concentric arcane rings
    var radii = [238, 224, 186, 174];
    radii.forEach(function (rad, idx) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(212, 168, 83, 0.92)' : 'rgba(86, 212, 200, 0.65)';
      ctx.lineWidth = idx === 0 ? 3.5 : 1.8;
      ctx.stroke();
    });

    // Cardinal geometric diamond ticks & runic glyphs around ring
    var glyphs = 24;
    for (var i = 0; i < glyphs; i++) {
      var angle = (i / glyphs) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Tick mark
      ctx.beginPath();
      ctx.moveTo(0, -236);
      ctx.lineTo(0, -225);
      ctx.strokeStyle = 'rgba(245, 222, 165, 0.9)';
      ctx.lineWidth = (i % 6 === 0) ? 3 : 1.5;
      ctx.stroke();

      // Runic stroke inside band [188..220]
      ctx.strokeStyle = (i % 2 === 0) ? 'rgba(212, 168, 83, 0.92)' : 'rgba(86, 212, 200, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (i % 3 === 0) {
        // Diamond star glyph
        ctx.moveTo(0, -216);
        ctx.lineTo(7, -204);
        ctx.lineTo(0, -192);
        ctx.lineTo(-7, -204);
        ctx.closePath();
      } else if (i % 3 === 1) {
        // Angular rune
        ctx.moveTo(-5, -214);
        ctx.lineTo(-5, -194);
        ctx.moveTo(-5, -212);
        ctx.lineTo(6, -204);
        ctx.lineTo(-5, -197);
      } else {
        // Astral trident rune
        ctx.moveTo(0, -215);
        ctx.lineTo(0, -193);
        ctx.moveTo(-6, -208);
        ctx.lineTo(0, -201);
        ctx.lineTo(6, -208);
      }
      ctx.stroke();
      ctx.restore();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createPortalTexture() {
    var size = 256;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    var cx = size / 2;
    var cy = size / 2;

    var grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.5);
    grad.addColorStop(0, 'rgba(220, 255, 250, 1)');
    grad.addColorStop(0.28, 'rgba(86, 212, 200, 0.95)');
    grad.addColorStop(0.62, 'rgba(42, 118, 165, 0.85)');
    grad.addColorStop(0.88, 'rgba(212, 168, 83, 0.45)');
    grad.addColorStop(1, 'rgba(12, 18, 32, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle spiral streaks
    ctx.strokeStyle = 'rgba(255, 240, 195, 0.55)';
    ctx.lineWidth = 2;
    for (var s = 0; s < 5; s++) {
      ctx.beginPath();
      var baseA = (s / 5) * Math.PI * 2;
      for (var t = 0; t < 30; t++) {
        var r = t * 3.6;
        var a = baseA + t * 0.16;
        var px = cx + Math.cos(a) * r;
        var py = cy + Math.sin(a) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createGlowTexture(innerColor, midColor, outerColor) {
    var size = 128;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    var half = size / 2;
    var grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.35, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /* ------------------------------------------------------------------------
     2. Scene, Renderer, Camera & Lighting
     ------------------------------------------------------------------------ */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    document.body.classList.add('webgl-fallback');
    if (window.FantasyBackdrop && typeof window.FantasyBackdrop.render === 'function') {
      window.FantasyBackdrop.render();
    }
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  var scene = new THREE.Scene();
  var fogMidnightColor = new THREE.Color('#090c14');
  scene.fog = new THREE.FogExp2(fogMidnightColor.getHex(), 0.017);

  var camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    180
  );
  camera.position.set(0, 10.2, 23.5);

  // Lights
  var hemiLight = new THREE.HemisphereLight(0x88a8e6, 0x1e1828, 0.85);
  scene.add(hemiLight);

  var keyLight = new THREE.DirectionalLight(0xffe8c2, 1.35);
  keyLight.position.set(14, 22, 16);
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight(0x56d4c8, 0.9);
  rimLight.position.set(-16, 10, -14);
  scene.add(rimLight);

  var warmFillLight = new THREE.PointLight(0xff9c4a, 1.2, 26);
  warmFillLight.position.set(4, 2, 6);
  scene.add(warmFillLight);

  /* ------------------------------------------------------------------------
     3. Build Multi-Tier 3D Fantasy Tower
     ------------------------------------------------------------------------ */
  var towerGroup = new THREE.Group();
  scene.add(towerGroup);

  var stoneTex = createStoneTexture();
  var roofTex = createRoofTexture();
  var runeTex = createRuneRingTexture();
  var portalTex = createPortalTexture();
  var goldGlowTex = createGlowTexture('rgba(255,245,200,1)', 'rgba(212,168,83,0.45)', 'rgba(212,168,83,0)');
  var cyanGlowTex = createGlowTexture('rgba(220,255,250,1)', 'rgba(86,212,200,0.45)', 'rgba(86,212,200,0)');
  var mistGlowTex = createGlowTexture('rgba(110,165,195,0.28)', 'rgba(70,115,155,0.12)', 'rgba(20,30,50,0)');

  // Shared Materials
  var stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.86,
    metalness: 0.08
  });

  var darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x262a38,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.05,
    roughness: 0.88,
    metalness: 0.12
  });

  var rockMat = new THREE.MeshStandardMaterial({
    color: 0x232634,
    roughness: 0.94,
    metalness: 0.06,
    flatShading: true
  });

  var goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad58,
    roughness: 0.3,
    metalness: 0.86,
    emissive: 0x3b2608,
    emissiveIntensity: 0.35
  });

  var roofMat = new THREE.MeshStandardMaterial({
    map: roofTex.map,
    bumpMap: roofTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.62,
    metalness: 0.18
  });

  var windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf91,
    emissive: 0xffb347,
    emissiveIntensity: 1.65,
    roughness: 0.25
  });

  var crystalMat = new THREE.MeshStandardMaterial({
    color: 0x7df5ea,
    emissive: 0x2ec4b6,
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.25,
    flatShading: true
  });

  var ironMat = new THREE.MeshStandardMaterial({
    color: 0x1d202b,
    roughness: 0.5,
    metalness: 0.75
  });

  // Animated component arrays
  var floatingShards = [];
  var mistSprites = [];
  var runeRings = [];
  var orbitingCrystals = [];
  var astrolabeRings = [];
  var belfryCoreCrystal = null;
  var belfryLight = null;
  var beaconOrb = null;
  var beaconSprite = null;
  var beaconLight = null;
  var portalMesh = null;
  var portalLight = null;

  function buildFloatingIsland() {
    var islandGroup = new THREE.Group();

    // Main inverted craggy basalt cone (y = -10.8 to -4.6)
    var coneGeo = new THREE.ConeGeometry(4.6, 6.2, 11, 4);
    coneGeo.rotateX(Math.PI); // tip pointing down
    var pos = coneGeo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i);
      var vy = pos.getY(i);
      var vz = pos.getZ(i);
      var noise = Math.sin(vx * 1.7 + vy * 1.3) * 0.32 + Math.cos(vz * 1.9 - vy) * 0.28;
      if (vy < 2.6) {
        pos.setX(i, vx + noise * 0.7);
        pos.setZ(i, vz + noise * 0.7);
      }
    }
    coneGeo.computeVertexNormals();
    var mainRock = new THREE.Mesh(coneGeo, rockMat);
    mainRock.position.y = -7.7;
    islandGroup.add(mainRock);

    // Top flat-ish craggy plateau rim
    var capGeo = new THREE.CylinderGeometry(4.4, 4.75, 0.9, 12);
    var capMesh = new THREE.Mesh(capGeo, darkStoneMat);
    capMesh.position.y = -4.65;
    islandGroup.add(capMesh);

    // Craggy boulder ledges around the island
    var boulderData = [
      { x: 3.1, y: -5.4, z: 1.5, s: 1.25 },
      { x: -2.9, y: -5.6, z: 1.8, s: 1.15 },
      { x: 0.5, y: -5.5, z: -3.4, s: 1.35 },
      { x: -2.1, y: -6.4, z: -2.5, s: 1.0 },
      { x: 2.3, y: -6.7, z: -1.9, s: 0.95 },
      { x: -0.4, y: -7.9, z: 1.9, s: 0.9 },
      { x: 1.5, y: -8.2, z: 0.8, s: 0.75 }
    ];
    boulderData.forEach(function (b, idx) {
      var bGeo = new THREE.IcosahedronGeometry(b.s, 0);
      var bMesh = new THREE.Mesh(bGeo, rockMat);
      bMesh.position.set(b.x, b.y, b.z);
      bMesh.rotation.set(idx * 0.7, idx * 1.1, idx * 0.4);
      bMesh.scale.set(1.15, 0.85, 1.05);
      islandGroup.add(bMesh);
    });

    // Glowing arcane crystals jutting from rock ledges
    var crystalSpots = [
      { x: 3.5, y: -5.0, z: 0.9, rz: -0.5, rx: 0.25, h: 1.3 },
      { x: 3.8, y: -5.3, z: 1.25, rz: -0.75, rx: 0.1, h: 0.9 },
      { x: -3.2, y: -5.2, z: -1.4, rz: 0.55, rx: -0.2, h: 1.25 },
      { x: -0.8, y: -6.8, z: 2.7, rz: 0.15, rx: 0.55, h: 1.1 },
      { x: 1.6, y: -7.5, z: -2.2, rz: -0.35, rx: -0.45, h: 1.0 }
    ];
    crystalSpots.forEach(function (cs) {
      var cGeo = new THREE.OctahedronGeometry(0.28, 0);
      cGeo.scale(0.8, 2.2 * cs.h, 0.8);
      var cMesh = new THREE.Mesh(cGeo, crystalMat);
      cMesh.position.set(cs.x, cs.y, cs.z);
      cMesh.rotation.set(cs.rx, 0.4, cs.rz);
      islandGroup.add(cMesh);
    });

    // Detached floating rock shards orbiting gently beneath
    for (var s = 0; s < 8; s++) {
      var angle = (s / 8) * Math.PI * 2 + 0.3;
      var rad = 3.2 + (s % 3) * 1.15;
      var sy = -6.2 - (s % 4) * 1.15;
      var shardGeo = new THREE.DodecahedronGeometry(0.32 + (s % 3) * 0.16, 0);
      var shard = new THREE.Mesh(shardGeo, rockMat);
      shard.scale.set(1, 1.35, 0.85);
      shard.position.set(Math.cos(angle) * rad, sy, Math.sin(angle) * rad);
      islandGroup.add(shard);
      floatingShards.push({
        mesh: shard,
        baseY: sy,
        angle: angle,
        radius: rad,
        speed: 0.14 + (s % 3) * 0.04,
        phase: s * 0.9
      });
    }

    // Soft drifting mist sprites around underside
    for (var m = 0; m < 10; m++) {
      var mMat = new THREE.SpriteMaterial({
        map: mistGlowTex,
        transparent: true,
        opacity: 0.38,
        depthWrite: false
      });
      var sprite = new THREE.Sprite(mMat);
      var ma = (m / 10) * Math.PI * 2;
      var mr = 3.6 + (m % 2) * 1.2;
      var my = -5.8 - (m % 3) * 1.1;
      sprite.position.set(Math.cos(ma) * mr, my, Math.sin(ma) * mr);
      sprite.scale.set(4.6, 2.2, 1);
      islandGroup.add(sprite);
      mistSprites.push({
        sprite: sprite,
        angle: ma,
        radius: mr,
        baseY: my,
        speed: 0.06 + (m % 3) * 0.02,
        phase: m * 1.1
      });
    }

    towerGroup.add(islandGroup);
  }

  function addWindowArch(parent, x, y, z, rotY, scale) {
    var winGroup = new THREE.Group();
    winGroup.position.set(x, y, z);
    winGroup.rotation.y = rotY;
    if (scale) winGroup.scale.setScalar(scale);

    // Dark stone frame
    var frameRect = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.05, 0.16), darkStoneMat);
    winGroup.add(frameRect);
    var frameTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 10), darkStoneMat);
    frameTop.rotation.x = Math.PI / 2;
    frameTop.position.y = 0.52;
    winGroup.add(frameTop);

    // Glowing candlelit glass pane
    var glassRect = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.88, 0.19), windowGlowMat);
    winGroup.add(glassRect);
    var glassTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.19, 10), windowGlowMat);
    glassTop.rotation.x = Math.PI / 2;
    glassTop.position.y = 0.44;
    winGroup.add(glassTop);

    // Mullion crossbars
    var mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.21), ironMat);
    winGroup.add(mullionV);
    var mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.21), ironMat);
    mullionH.position.y = 0.15;
    winGroup.add(mullionH);

    // Gold sill
    var sill = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.24), goldMat);
    sill.position.y = -0.54;
    winGroup.add(sill);

    parent.add(winGroup);
  }

  function buildGroundAndPortal() {
    var baseGroup = new THREE.Group();

    // Stepped 12-sided stone foundation plinth (y = -4.3 to -1.5)
    var plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.85, 1.1, 12), darkStoneMat);
    plinth1.position.y = -3.75;
    baseGroup.add(plinth1);

    var plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 3.3, 1.85, 12), stoneMat);
    plinth2.position.y = -2.3;
    baseGroup.add(plinth2);

    var plinthRing = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.11, 8, 24), goldMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = -1.42;
    baseGroup.add(plinthRing);

    // Protruding Gothic Portal Gate on +Z face
    var portalGroup = new THREE.Group();
    portalGroup.position.set(0, -3.1, 3.08);

    // Stone portal pillars & arch
    var leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.7), darkStoneMat);
    leftPillar.position.set(-0.78, 0.1, 0);
    portalGroup.add(leftPillar);

    var rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.7), darkStoneMat);
    rightPillar.position.set(0.78, 0.1, 0);
    portalGroup.add(rightPillar);

    var archRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.22, 8, 16, Math.PI), darkStoneMat);
    archRing.position.set(0, 1.18, 0);
    portalGroup.add(archRing);

    var goldArchTrim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 16, Math.PI), goldMat);
    goldArchTrim.position.set(0, 1.18, 0.25);
    portalGroup.add(goldArchTrim);

    // Stone landing steps in front of portal
    for (var st = 0; st < 3; st++) {
      var step = new THREE.Mesh(new THREE.BoxGeometry(2.1 + st * 0.35, 0.24, 0.55), stoneMat);
      step.position.set(0, -0.92 - st * 0.22, 0.45 + st * 0.42);
      portalGroup.add(step);
    }

    // Swirling luminous arcane portal plane
    var portalGeo = new THREE.CircleGeometry(0.74, 24);
    var portalMat = new THREE.MeshBasicMaterial({
      map: portalTex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide
    });
    portalMesh = new THREE.Mesh(portalGeo, portalMat);
    portalMesh.position.set(0, 0.55, 0.12);
    portalMesh.scale.set(0.95, 1.45, 1);
    portalGroup.add(portalMesh);

    portalLight = new THREE.PointLight(0x56d4c8, 1.6, 10);
    portalLight.position.set(0, 0.55, 0.8);
    portalGroup.add(portalLight);

    baseGroup.add(portalGroup);
    towerGroup.add(baseGroup);
  }

  function buildTowerShaftAndStaircase() {
    var shaftGroup = new THREE.Group();

    // Main tapered tower shaft (y = -1.45 to +5.55, height = 7.0)
    var shaftGeo = new THREE.CylinderGeometry(2.15, 2.78, 7.0, 12);
    var shaft = new THREE.Mesh(shaftGeo, stoneMat);
    shaft.position.y = 2.05;
    shaftGroup.add(shaft);

    // Sculpted horizontal cornice bands
    var bandHeights = [0.6, 3.1, 5.45];
    bandHeights.forEach(function (by, idx) {
      var t = (by + 1.45) / 7.0;
      var rad = 2.78 + (2.15 - 2.78) * t + 0.08;
      var band = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.1, 8, 24), darkStoneMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = by;
      shaftGroup.add(band);

      if (idx === 1 || idx === 2) {
        var gBand = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.05, 0.035, 6, 24), goldMat);
        gBand.rotation.x = Math.PI / 2;
        gBand.position.y = by + 0.08;
        shaftGroup.add(gBand);
      }
    });

    // 8 vertical chamfered stone buttress pilasters
    for (var p = 0; p < 8; p++) {
      var pa = (p / 8) * Math.PI * 2;
      var pGroup = new THREE.Group();
      pGroup.rotation.y = pa;

      var pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.8, 0.34), darkStoneMat);
      pilaster.position.set(0, 2.05, 2.46);
      pilaster.rotation.x = -0.088; // follow shaft taper
      pGroup.add(pilaster);

      shaftGroup.add(pGroup);
    }

    // Recessed warm candlelit lancet windows across tiers
    var windowConfigs = [
      { y: -0.2, count: 4, offset: Math.PI / 4, r: 2.66, s: 0.92 },
      { y: 1.9, count: 6, offset: 0.25, r: 2.46, s: 1.0 },
      { y: 4.25, count: 6, offset: Math.PI / 6 + 0.25, r: 2.26, s: 0.95 }
    ];
    windowConfigs.forEach(function (cfg) {
      for (var w = 0; w < cfg.count; w++) {
        var wa = (w / cfg.count) * Math.PI * 2 + cfg.offset;
        addWindowArch(
          shaftGroup,
          Math.sin(wa) * cfg.r,
          cfg.y,
          Math.cos(wa) * cfg.r,
          wa,
          cfg.s
        );
      }
    });

    // Exterior helical stone spiral staircase (42 treads winding from y = -2.2 to +5.45)
    var numSteps = 42;
    var handrailPoints = [];
    for (var s = 0; s < numSteps; s++) {
      var frac = s / (numSteps - 1);
      var sy = -2.1 + frac * 7.55;
      var sa = 0.55 + frac * Math.PI * 3.1; // 1.55 full turns around the tower
      var shaftR = (sy < -1.45)
        ? 3.15
        : (2.78 + (2.15 - 2.78) * ((sy + 1.45) / 7.0));
      var treadR = shaftR + 0.38;

      var tread = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.42), darkStoneMat);
      tread.position.set(Math.sin(sa) * treadR, sy, Math.cos(sa) * treadR);
      tread.rotation.y = sa + Math.PI / 2;
      shaftGroup.add(tread);

      // Outer balustrade post every 2 steps
      var outerR = treadR + 0.34;
      var railPt = new THREE.Vector3(Math.sin(sa) * outerR, sy + 0.52, Math.cos(sa) * outerR);
      handrailPoints.push(railPt);

      if (s % 2 === 0) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.52, 6), goldMat);
        post.position.set(railPt.x, sy + 0.26, railPt.z);
        shaftGroup.add(post);
      }
    }

    // Smooth wrought-gold spiral handrail tube
    var railCurve = new THREE.CatmullRomCurve3(handrailPoints);
    var railGeo = new THREE.TubeGeometry(railCurve, 72, 0.035, 6, false);
    var railMesh = new THREE.Mesh(railGeo, goldMat);
    shaftGroup.add(railMesh);

    towerGroup.add(shaftGroup);
  }

  function buildBalconyAndBartizans() {
    var balGroup = new THREE.Group();

    // Flared corbelled stone crown (y = +5.55 to +6.35)
    var corbel = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 2.15, 0.85, 16), darkStoneMat);
    corbel.position.y = 5.95;
    balGroup.add(corbel);

    // Balcony walkway ring
    var floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.96, 2.96, 0.18, 16), stoneMat);
    floorDisc.position.y = 6.42;
    balGroup.add(floorDisc);

    // Gold balcony trim ring
    var balTrim = new THREE.Mesh(new THREE.TorusGeometry(2.97, 0.06, 8, 32), goldMat);
    balTrim.rotation.x = Math.PI / 2;
    balTrim.position.y = 6.38;
    balGroup.add(balTrim);

    // 16 Crenellated parapet merlons
    var merlonCount = 16;
    for (var m = 0; m < merlonCount; m++) {
      var ma = (m / merlonCount) * Math.PI * 2;
      // Leave slight clearance at the 4 cardinal turret positions
      if (m % 4 === 0) continue;
      var merlon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 0.28), stoneMat);
      merlon.position.set(Math.sin(ma) * 2.82, 6.78, Math.cos(ma) * 2.82);
      merlon.rotation.y = ma;
      balGroup.add(merlon);
    }

    // 4 Cantilevered Corner Turret Bartizans (0, 90, 180, 270 deg)
    for (var t = 0; t < 4; t++) {
      var ta = (t / 4) * Math.PI * 2;
      var turret = new THREE.Group();
      turret.position.set(Math.sin(ta) * 2.98, 6.45, Math.cos(ta) * 2.98);

      // Corbel support cone underneath
      var tCorbel = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.9, 8), darkStoneMat);
      tCorbel.rotation.x = Math.PI;
      tCorbel.position.y = -0.45;
      turret.add(tCorbel);

      // Turret cylinder body
      var tBody = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 1.5, 10), stoneMat);
      tBody.position.y = 0.72;
      turret.add(tBody);

      // Glowing arrow-slit window facing outward
      var slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.16), windowGlowMat);
      slit.position.set(Math.sin(ta) * 0.5, 0.75, Math.cos(ta) * 0.5);
      slit.rotation.y = ta;
      turret.add(slit);

      // Pointed mini roof + gold finial
      var tRoof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.45, 10), roofMat);
      tRoof.position.y = 2.15;
      turret.add(tRoof);

      var tRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 6, 16), goldMat);
      tRing.rotation.x = Math.PI / 2;
      tRing.position.y = 1.47;
      turret.add(tRing);

      var tFinial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), goldMat);
      tFinial.position.y = 2.92;
      turret.add(tFinial);

      balGroup.add(turret);
    }

    towerGroup.add(balGroup);
  }

  function buildArcaneRingsAndSatellites() {
    // 2 tilted, counter-rotating translucent runic halo discs
    var ringSpecs = [
      { y: 4.3, size: 8.6, rx: 1.38, rz: 0.18, speed: 0.24 },
      { y: 6.9, size: 9.8, rx: 1.72, rz: -0.22, speed: -0.18 }
    ];
    ringSpecs.forEach(function (spec) {
      var rGeo = new THREE.PlaneGeometry(spec.size, spec.size);
      var rMat = new THREE.MeshBasicMaterial({
        map: runeTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      var rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.y = spec.y;
      rMesh.rotation.set(spec.rx, 0, spec.rz);
      towerGroup.add(rMesh);
      runeRings.push({ mesh: rMesh, speed: spec.speed });
    });

    // 4 Glowing octahedral crystal satellites orbiting the mid-upper spire
    for (var c = 0; c < 4; c++) {
      var satGroup = new THREE.Group();
      var satCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        crystalMat
      );
      satCrystal.scale.set(0.75, 1.5, 0.75);
      satGroup.add(satCrystal);

      var satHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: cyanGlowTex,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      satHalo.scale.set(1.3, 1.3, 1);
      satGroup.add(satHalo);

      towerGroup.add(satGroup);
      orbitingCrystals.push({
        group: satGroup,
        radius: 4.2 + (c % 2) * 0.75,
        baseY: 5.0 + c * 0.9,
        angle: (c / 4) * Math.PI * 2,
        speed: 0.42 + c * 0.06,
        bobAmp: 0.45
      });
    }
  }

  function buildBelfryAndRoofSpire() {
    var topGroup = new THREE.Group();

    // Inner stone floor for belfry (y = +6.5)
    var belfryBase = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.1, 0.45, 12), darkStoneMat);
    belfryBase.position.y = 6.72;
    topGroup.add(belfryBase);

    // 8 slender stone colonnade pillars (y = +6.9 to +9.7)
    for (var c = 0; c < 8; c++) {
      var ca = (c / 8) * Math.PI * 2;
      var px = Math.sin(ca) * 1.68;
      var pz = Math.cos(ca) * 1.68;

      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.8, 8), stoneMat);
      col.position.set(px, 8.35, pz);
      topGroup.add(col);

      var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.2, 8), goldMat);
      cap.position.set(px, 9.7, pz);
      topGroup.add(cap);
    }

    // Internal spinning Golden Armillary Astrolabe + Arcane Core Crystal
    var astrolabeGroup = new THREE.Group();
    astrolabeGroup.position.y = 8.4;

    var astroRadii = [1.02, 0.82, 0.62];
    astroRadii.forEach(function (ar, idx) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(ar, 0.032, 8, 32), goldMat);
      ring.rotation.set(idx * 0.7, idx * 0.9, idx * 0.4);
      astrolabeGroup.add(ring);
      astrolabeRings.push(ring);
    });

    belfryCoreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), crystalMat);
    belfryCoreCrystal.scale.set(0.85, 1.45, 0.85);
    astrolabeGroup.add(belfryCoreCrystal);

    belfryLight = new THREE.PointLight(0x56d4c8, 1.8, 12);
    astrolabeGroup.add(belfryLight);

    topGroup.add(astrolabeGroup);

    // Belfry upper cornice ring (y = +9.95)
    var eavePlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 1.88, 0.45, 16), darkStoneMat);
    eavePlinth.position.y = 10.0;
    topGroup.add(eavePlinth);

    var eaveGold = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.07, 8, 32), goldMat);
    eaveGold.rotation.x = Math.PI / 2;
    eaveGold.position.y = 10.12;
    topGroup.add(eaveGold);

    // Curved storybook wizard-spire conical roof via LatheGeometry (y = +10.2 to +14.6)
    var lathePts = [
      new THREE.Vector2(2.45, 0.0),
      new THREE.Vector2(1.92, 0.7),
      new THREE.Vector2(1.38, 1.6),
      new THREE.Vector2(0.88, 2.55),
      new THREE.Vector2(0.46, 3.45),
      new THREE.Vector2(0.14, 4.18),
      new THREE.Vector2(0.0, 4.45)
    ];
    var spireGeo = new THREE.LatheGeometry(lathePts, 20);
    var spireRoof = new THREE.Mesh(spireGeo, roofMat);
    spireRoof.position.y = 10.18;
    topGroup.add(spireRoof);

    // 4 Decorative gold roof ribs curving up the roof
    for (var rb = 0; rb < 4; rb++) {
      var rba = (rb / 4) * Math.PI * 2;
      var ribPts = lathePts.map(function (pt) {
        return new THREE.Vector3(Math.sin(rba) * (pt.x + 0.03), 10.18 + pt.y, Math.cos(rba) * (pt.x + 0.03));
      });
      var ribGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 24, 0.035, 6, false);
      topGroup.add(new THREE.Mesh(ribGeo, goldMat));
    }

    // 4 Small pitched dormer windows projecting from the roof slope
    for (var dm = 0; dm < 4; dm++) {
      var dma = (dm / 4) * Math.PI * 2 + Math.PI / 4;
      var dormer = new THREE.Group();
      dormer.position.set(Math.sin(dma) * 1.48, 11.35, Math.cos(dma) * 1.48);
      dormer.rotation.y = dma;

      var dBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.52), darkStoneMat);
      dormer.add(dBox);
      var dPane = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.55), windowGlowMat);
      dormer.add(dPane);
      var dRoof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.48, 4), roofMat);
      dRoof.rotation.y = Math.PI / 4;
      dRoof.position.y = 0.48;
      dormer.add(dRoof);

      topGroup.add(dormer);
    }

    // Golden Crescent-and-Spire Finial + Hovering Astral Beacon Orb
    var finialPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.95, 8), goldMat);
    finialPole.position.y = 14.85;
    topGroup.add(finialPole);

    var crescent = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20, Math.PI * 1.35), goldMat);
    crescent.position.y = 15.15;
    crescent.rotation.z = -0.35;
    topGroup.add(crescent);

    beaconOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3d1 })
    );
    beaconOrb.position.y = 15.65;
    topGroup.add(beaconOrb);

    beaconSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: goldGlowTex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    beaconSprite.position.y = 15.65;
    beaconSprite.scale.set(2.8, 2.8, 1);
    topGroup.add(beaconSprite);

    beaconLight = new THREE.PointLight(0xffcf70, 2.2, 18);
    beaconLight.position.y = 15.65;
    topGroup.add(beaconLight);

    towerGroup.add(topGroup);
  }

  buildFloatingIsland();
  buildGroundAndPortal();
  buildTowerShaftAndStaircase();
  buildBalconyAndBartizans();
  buildArcaneRingsAndSatellites();
  buildBelfryAndRoofSpire();

  /* ------------------------------------------------------------------------
     4. Atmospheric Starfield & Rising Arcane Embers
     ------------------------------------------------------------------------ */
  var starCount = 920;
  var starPos = new Float32Array(starCount * 3);
  var starCol = new Float32Array(starCount * 3);
  var palette = [
    new THREE.Color(0xf7ecd2),
    new THREE.Color(0xc8e7ff),
    new THREE.Color(0xd4a853),
    new THREE.Color(0x88e8df)
  ];

  for (var st = 0; st < starCount; st++) {
    var sr = 36 + Math.random() * 58;
    var sTheta = Math.random() * Math.PI * 2;
    var sPhi = Math.acos(2 * Math.random() - 1);
    starPos[st * 3] = sr * Math.sin(sPhi) * Math.cos(sTheta);
    starPos[st * 3 + 1] = sr * Math.cos(sPhi);
    starPos[st * 3 + 2] = sr * Math.sin(sPhi) * Math.sin(sTheta);

    var sc = palette[st % palette.length];
    starCol[st * 3] = sc.r;
    starCol[st * 3 + 1] = sc.g;
    starCol[st * 3 + 2] = sc.b;
  }

  var starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  var starMat = new THREE.PointsMaterial({
    size: 0.34,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  var starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // Rising Arcane Embers / Fireflies
  var emberCount = 180;
  var emberPos = new Float32Array(emberCount * 3);
  var emberCol = new Float32Array(emberCount * 3);
  var emberMeta = [];
  var goldCol = new THREE.Color(0xffca63);
  var tealCol = new THREE.Color(0x56d4c8);

  for (var em = 0; em < emberCount; em++) {
    var ea = Math.random() * Math.PI * 2;
    var er = 3.2 + Math.random() * 5.8;
    var ey = -8 + Math.random() * 23;
    emberPos[em * 3] = Math.cos(ea) * er;
    emberPos[em * 3 + 1] = ey;
    emberPos[em * 3 + 2] = Math.sin(ea) * er;

    var ec = (em % 3 === 0) ? tealCol : goldCol;
    emberCol[em * 3] = ec.r;
    emberCol[em * 3 + 1] = ec.g;
    emberCol[em * 3 + 2] = ec.b;

    emberMeta.push({
      angle: ea,
      radius: er,
      speedY: 0.35 + Math.random() * 0.55,
      speedA: (Math.random() > 0.5 ? 1 : -1) * (0.12 + Math.random() * 0.22)
    });
  }

  var emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
  var emberMat = new THREE.PointsMaterial({
    map: goldGlowTex,
    size: 0.42,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  var emberPoints = new THREE.Points(emberGeo, emberMat);
  scene.add(emberPoints);

  // Toggleable 3D Rainstorm & Distant Lightning
  var rainCount = 900;
  var rainPositions = new Float32Array(rainCount * 2 * 3);
  var rainDrops = [];
  for (var rn = 0; rn < rainCount; rn++) {
    var rx = (Math.random() - 0.5) * 48;
    var ry = -10 + Math.random() * 40;
    var rz = (Math.random() - 0.5) * 48;
    var rLen = 0.65 + Math.random() * 0.65;
    var rSpeed = 24 + Math.random() * 14;
    var windX = 2.6 + Math.random() * 1.0;
    var windZ = 0.9 + Math.random() * 0.6;
    rainDrops.push({ x: rx, y: ry, z: rz, len: rLen, speed: rSpeed, windX: windX, windZ: windZ });

    var baseIdx = rn * 6;
    rainPositions[baseIdx] = rx;
    rainPositions[baseIdx + 1] = ry;
    rainPositions[baseIdx + 2] = rz;
    rainPositions[baseIdx + 3] = rx - windX * 0.045;
    rainPositions[baseIdx + 4] = ry + rLen;
    rainPositions[baseIdx + 5] = rz - windZ * 0.045;
  }

  var rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  var rainMat = new THREE.LineBasicMaterial({
    color: 0xaad4ec,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  var rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  var lightningLight = new THREE.DirectionalLight(0xd8ecff, 0);
  lightningLight.position.set(-10, 26, 12);
  scene.add(lightningLight);

  var rainEnabled = false;
  var rainIntensity = 0;
  var lightningIntensity = 0;
  var nextLightningIn = 4.5;

  try {
    if (localStorage.getItem('rainEffect') === 'on') {
      rainEnabled = true;
    }
  } catch (e) { /* ignore storage errors */ }

  // Distant 3D Floating Rock Islands / Monoliths for parallax depth
  var distantIslands = [];
  var distantSpecs = [
    { az: 0.72, r: 36, y: 7.5, s: 1.55, hasArch: true },
    { az: 2.05, r: 42, y: 1.5, s: 1.9, hasArch: false },
    { az: 3.35, r: 38, y: -4.5, s: 1.75, hasArch: true },
    { az: 4.65, r: 45, y: 9.8, s: 1.4, hasArch: false },
    { az: 5.55, r: 35, y: -2.0, s: 1.5, hasArch: false }
  ];

  distantSpecs.forEach(function (spec, idx) {
    var dGroup = new THREE.Group();
    dGroup.position.set(Math.sin(spec.az) * spec.r, spec.y, Math.cos(spec.az) * spec.r);

    var dCone = new THREE.Mesh(new THREE.ConeGeometry(1.4 * spec.s, 2.8 * spec.s, 7), rockMat);
    dCone.rotation.x = Math.PI;
    dGroup.add(dCone);

    var dCap = new THREE.Mesh(new THREE.CylinderGeometry(1.35 * spec.s, 1.45 * spec.s, 0.4 * spec.s, 7), darkStoneMat);
    dCap.position.y = 1.4 * spec.s;
    dGroup.add(dCap);

    if (spec.hasArch) {
      var arch = new THREE.Mesh(new THREE.TorusGeometry(0.65 * spec.s, 0.14 * spec.s, 6, 12, Math.PI), darkStoneMat);
      arch.position.y = 1.65 * spec.s;
      arch.rotation.y = spec.az;
      dGroup.add(arch);
    } else {
      var spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.26 * spec.s, 0), crystalMat);
      spire.scale.set(0.8, 2.2, 0.8);
      spire.position.y = 2.05 * spec.s;
      dGroup.add(spire);
    }

    scene.add(dGroup);
    distantIslands.push({ group: dGroup, baseY: spec.y, phase: idx * 1.4 });
  });

  /* ------------------------------------------------------------------------
     5. Scroll-Linked Helical Orbit Camera, 3D Card Orbit & Interactivity
     ------------------------------------------------------------------------ */
  var inspectMode = false;
  var userDragTheta = 0;
  var userDragPitch = 0;
  var targetZoomOffset = 0;
  var currentZoomOffset = 0;

  var mouseX = 0;
  var mouseY = 0;
  var isDragging = false;
  var lastPointerX = 0;
  var lastPointerY = 0;

  function getBaseRadius() {
    var w = window.innerWidth;
    if (w < 768) return 28.0;
    if (w < 1120) return 25.5;
    return 23.5;
  }

  function isMobileViewport() {
    return window.innerWidth < 960;
  }

  function getTotalBeats() {
    return isMobileViewport() ? 14 : 11;
  }

  var DESKTOP_META = [
    { bannerNum: '00 //', bannerTitle: 'Overview', bannerSub: 'Software Engineer & ML Researcher', label: 'Overview' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Google · 2026', label: 'Google (2026)' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Google · 2025', label: 'Google (2025)' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Texas A&M · ML Research', label: 'TAMU ML Research' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Texas A&M · Teaching', label: 'TAMU Python TA' },
    { bannerNum: '02 //', bannerTitle: 'Featured Projects', bannerSub: 'Game Jam Winner', label: 'Raveyard' },
    { bannerNum: '02 //', bannerTitle: 'Featured Projects', bannerSub: 'Autonomous Systems', label: 'Aggie Robotics' },
    { bannerNum: '02 //', bannerTitle: 'Featured Projects', bannerSub: 'Live Computer Vision', label: 'AirMouse' },
    { bannerNum: '03 //', bannerTitle: 'Technical Skills', bannerSub: 'Languages, Frameworks & Tools', label: 'Technical Skills' },
    { bannerNum: '04 //', bannerTitle: 'Education & Honors', bannerSub: 'Texas A&M University', label: 'Education & Honors' },
    { bannerNum: '05 //', bannerTitle: 'Get In Touch', bannerSub: 'Inquiries & Collaboration', label: 'Contact' }
  ];

  var MOBILE_META = [
    { bannerNum: '00 //', bannerTitle: 'Overview', bannerSub: 'Software Engineer & ML Researcher', label: 'Overview' },
    { bannerNum: '00 //', bannerTitle: 'Key Metrics', bannerSub: 'Verified Highlights', label: 'Key Metrics' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Google · 2026', label: 'Google (2026)' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Google · 2025', label: 'Google (2025)' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Texas A&M · ML Research', label: 'TAMU ML Research' },
    { bannerNum: '01 //', bannerTitle: 'Work & Research Experience', bannerSub: 'Texas A&M · Teaching', label: 'TAMU Python TA' },
    { bannerNum: '02 //', bannerTitle: 'Featured Projects', bannerSub: 'Game Jam Winner', label: 'Raveyard' },
    { bannerNum: '02 //', bannerTitle: 'Featured Projects', bannerSub: 'Autonomous Systems', label: 'Aggie Robotics' },
    { bannerNum: '02 //', bannerTitle: 'Featured Projects', bannerSub: 'Live Computer Vision', label: 'AirMouse' },
    { bannerNum: '03 //', bannerTitle: 'Technical Skills', bannerSub: 'Languages, Frameworks & Tools', label: 'Technical Skills' },
    { bannerNum: '04 //', bannerTitle: 'Education & Honors', bannerSub: 'Texas A&M University', label: 'Education' },
    { bannerNum: '04 //', bannerTitle: 'Education & Honors', bannerSub: 'Academic Standing', label: 'Cumulative GPA' },
    { bannerNum: '05 //', bannerTitle: 'Get In Touch', bannerSub: 'Direct Channels', label: 'Contact Info' },
    { bannerNum: '05 //', bannerTitle: 'Get In Touch', bannerSub: 'Send a Message', label: 'Contact Form' }
  ];

  function getBeatMeta() {
    return isMobileViewport() ? MOBILE_META : DESKTOP_META;
  }

  var DWELL_END = 0.54;
  var wasMobileViewport = isMobileViewport();

  function mapScrollToBeat(scrollP) {
    var totalBeats = getTotalBeats();
    var maxBeat = totalBeats - 1;
    var u = clamp(scrollP, 0, 1) * totalBeats;
    var seg = Math.min(maxBeat, Math.floor(u));
    var local = u - seg;
    if (seg >= maxBeat) return maxBeat;
    if (local <= DWELL_END) {
      return seg + (local / DWELL_END) * 0.03;
    }
    var t = (local - DWELL_END) / (1 - DWELL_END);
    var ease = t * t * (3 - 2 * t);
    return seg + 0.03 + ease * 0.97;
  }

  var smoothBeat = 0;
  var smoothDragTheta = 0;
  var smoothDragPitch = 0;
  var smoothTheta = 0;
  var smoothCamY = 10.2;
  var smoothLookY = 9.4;
  var smoothRadius = getBaseRadius();

  // Reusable math helpers & vectors for 3D orbital card projection
  var worldPos = new THREE.Vector3();
  var projVec = new THREE.Vector3();

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function wrapToPi(a) {
    var x = (a + Math.PI) % (Math.PI * 2);
    return (x < 0 ? x + Math.PI * 2 : x) - Math.PI;
  }

  // Cache 3D world-space orbital cards anchored to desktop & mobile beats
  var orbitalCards = [];
  Array.prototype.forEach.call(
    document.querySelectorAll('.orbital-card[data-orbit-beat]'),
    function (el) {
      var beat = parseFloat(el.dataset.orbitBeat || '0');
      var mobileBeat = parseFloat(el.dataset.mobileBeat || el.dataset.orbitBeat || '0');
      var offset = parseFloat(el.dataset.orbitOffset || '0');
      var r = parseFloat(el.dataset.orbitR || '8.4');
      orbitalCards.push({
        el: el,
        beat: beat,
        mobileBeat: mobileBeat,
        offset: offset,
        r: r
      });
    }
  );

  function updateOrbitalCards() {
    if (!orbitalCards.length) return;
    var width = window.innerWidth;
    var height = window.innerHeight;
    var isMobile = isMobileViewport();
    var totalBeats = getTotalBeats();
    var maxBeat = totalBeats - 1;
    var towerBob = towerGroup.position.y;
    var dragRelease = clamp(1 - Math.abs(userDragTheta) / 0.55, 0, 1);
    var footerVisibleNow = smoothBeat >= maxBeat - 0.6 && !inspectMode;

    for (var i = 0; i < orbitalCards.length; i++) {
      var card = orbitalCards[i];
      var el = card.el;
      var cBeat = isMobile ? card.mobileBeat : card.beat;
      var normB = cBeat / maxBeat;
      var phi = normB * Math.PI * 8.0 + card.offset;
      var cardY = 9.4 - normB * 15.0 - (isMobile ? 0.35 : 0.15);
      var beatDist = Math.abs(cBeat - smoothBeat);

      if (beatDist > 1.35 && Math.abs(userDragTheta) < 0.25) {
        el.style.visibility = 'hidden';
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        el.classList.remove('is-focused');
        continue;
      }

      var emphasis = clamp(1 - beatDist / 0.72, 0, 1);
      var focusBlend = emphasis * dragRelease;

      var effR = isMobile ? (card.r * 0.56 * (1 - focusBlend)) : card.r;

      worldPos.set(
        Math.sin(phi) * effR,
        cardY + towerBob,
        Math.cos(phi) * effR
      );

      var relAngle = wrapToPi(phi - smoothTheta);
      var facing = Math.cos(relAngle);

      projVec.copy(worldPos).project(camera);
      var screenX = (projVec.x * 0.5 + 0.5) * width;
      var screenY = (-projVec.y * 0.5 + 0.5) * height;

      if (focusBlend > 0) {
        var cardHalfW = (el.offsetWidth || (isMobile ? Math.min(width * 0.92, 440) : 420)) * 0.5;
        var minX = cardHalfW + (isMobile ? 12 : 20);
        var maxX = width - cardHalfW - (isMobile ? 12 : 20);
        if (maxX > minX) {
          var clampedX = clamp(screenX, minX, maxX);
          screenX = screenX * (1 - focusBlend) + clampedX * focusBlend;
        }

        if (isMobile) {
          var topSafe = (width <= 768 ? 106 : 122);
          var bottomSafe = height - (footerVisibleNow ? 136 : 78);
          var cardHalfH = (el.offsetHeight || 280) * 0.5;
          var minY = topSafe + cardHalfH;
          var maxY = bottomSafe - cardHalfH;
          var clampedY = (maxY > minY) ? clamp(screenY, minY, maxY) : (topSafe + bottomSafe) * 0.5;
          screenY = screenY * (1 - focusBlend) + clampedY * focusBlend;
        }
      }

      var dist = worldPos.distanceTo(camera.position);
      var refDist = Math.max(8, smoothRadius - Math.cos(0.68) * effR);
      var rawScale = clamp(refDist / dist, 0.55, 1.03);
      var perspScale = rawScale * (1 - focusBlend) + 1.0 * focusBlend;

      var rawTilt = isMobile ? (-Math.sin(relAngle) * 16) : (-Math.sin(relAngle) * 26);
      var focusTilt = -Math.sin(relAngle) * (isMobile ? 2 : 4);
      var tiltDeg = rawTilt * (1 - focusBlend) + focusTilt * focusBlend;

      var isBehind = facing < -0.08 && !(emphasis > 0.55 && dragRelease > 0.6);
      var opacity;

      if (isBehind) {
        el.style.zIndex = String(1 + Math.round((facing + 1) * 3));
        opacity = clamp(1 - beatDist / 1.35, 0, 1) * clamp((facing + 0.95) * 0.30, 0.05, 0.26);
        el.style.filter = 'blur(1.5px)';
        el.style.pointerEvents = 'none';
        el.classList.remove('is-focused');
      } else {
        var isFocused = emphasis > 0.65 && !inspectMode && facing > 0.25;
        el.style.zIndex = String(isFocused ? 18 : (6 + Math.round((facing + 0.1) * 10)));
        if (isFocused) el.classList.add('is-focused');
        else el.classList.remove('is-focused');

        if (emphasis > 0.72) {
          opacity = 1.0;
        } else {
          var beatFade = clamp(1 - beatDist / 1.25, 0, 1);
          var angVis = clamp((facing + 0.2) / 0.45, 0.25, 1.0);
          opacity = beatFade * (0.28 + emphasis * 0.72) * angVis;
        }
        el.style.filter = 'none';
        el.style.pointerEvents = (!inspectMode && emphasis > 0.45 && facing > 0.15) ? 'auto' : 'none';
      }

      el.style.visibility = 'visible';
      el.style.opacity = opacity.toFixed(3);
      el.style.transform =
        'translate3d(' + screenX.toFixed(1) + 'px, ' + screenY.toFixed(1) + 'px, 0) ' +
        'translate(-50%, -50%) perspective(1100px) ' +
        'rotateY(' + tiltDeg.toFixed(1) + 'deg) scale(' + perspScale.toFixed(3) + ')';
    }
  }

  // Live HUD elements & cached values
  var tierBannerNum = document.getElementById('tier-banner-num');
  var tierBannerTitle = document.getElementById('tier-banner-title');
  var tierBannerSub = document.getElementById('tier-banner-sub');
  var footerEl = document.getElementById('orbital-footer');
  var stepperEl = document.getElementById('beat-stepper');
  var stepperIndexEl = document.getElementById('stepper-index');
  var stepperLabelEl = document.getElementById('stepper-label');
  var stepperFillEl = document.getElementById('stepper-progress-fill');
  var btnPrevEl = document.getElementById('btn-beat-prev');
  var btnNextEl = document.getElementById('btn-beat-next');

  var lastBeatIndex = -1;
  var lastFooterVisible = false;
  var lastProgressPct = '';

  function getScrollProgress() {
    var doc = document.documentElement;
    var scrollTop = window.scrollY || doc.scrollTop || 0;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, scrollTop / maxScroll));
  }

  function updateHudFromScroll() {
    var totalBeats = getTotalBeats();
    var maxBeat = totalBeats - 1;
    var beatMeta = getBeatMeta();
    var beatIdx = clamp(Math.round(smoothBeat), 0, maxBeat);
    var meta = beatMeta[beatIdx];

    if (beatIdx !== lastBeatIndex) {
      if (tierBannerNum) tierBannerNum.textContent = meta.bannerNum;
      if (tierBannerTitle) tierBannerTitle.textContent = meta.bannerTitle;
      if (tierBannerSub) tierBannerSub.textContent = meta.bannerSub;
      if (stepperIndexEl) stepperIndexEl.textContent = String(beatIdx + 1).padStart(2, '0') + ' / ' + totalBeats;
      if (stepperLabelEl) stepperLabelEl.textContent = meta.label;
      if (btnPrevEl) btnPrevEl.disabled = (beatIdx === 0);
      if (btnNextEl) btnNextEl.disabled = (beatIdx === maxBeat);
      lastBeatIndex = beatIdx;
    }

    if (stepperFillEl) {
      var pct = ((smoothBeat / maxBeat) * 100).toFixed(1) + '%';
      if (pct !== lastProgressPct) {
        stepperFillEl.style.width = pct;
        lastProgressPct = pct;
      }
    }

    var footerVisible = smoothBeat >= maxBeat - 0.6 && !inspectMode;
    if (footerVisible !== lastFooterVisible) {
      if (footerEl) {
        if (footerVisible) footerEl.classList.add('visible');
        else footerEl.classList.remove('visible');
      }
      if (stepperEl) {
        if (footerVisible) stepperEl.classList.add('above-footer');
        else stepperEl.classList.remove('above-footer');
      }
      lastFooterVisible = footerVisible;
    }
  }

  // Pointer & touch gesture disambiguation + pinch-to-zoom in Inspect Mode
  var activePointers = {};
  var activePointerCount = 0;
  var touchOriginX = 0;
  var touchOriginY = 0;
  var touchIntent = null; // null | 'orbit' | 'scroll'
  var lastPinchDist = 0;

  function getPinchDistance() {
    var keys = Object.keys(activePointers);
    if (keys.length < 2) return 0;
    var p1 = activePointers[keys[0]];
    var p2 = activePointers[keys[1]];
    return Math.hypot(p1.x - p2.x, p1.y - p2.y);
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!activePointers[e.pointerId]) activePointerCount++;
    activePointers[e.pointerId] = { x: e.clientX, y: e.clientY };

    if (activePointerCount === 1) {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      touchOriginX = e.clientX;
      touchOriginY = e.clientY;
      touchIntent = (e.pointerType === 'touch' && !inspectMode) ? null : 'orbit';
      canvas.style.cursor = 'grabbing';
    } else if (activePointerCount === 2 && inspectMode) {
      isDragging = false;
      lastPinchDist = getPinchDistance();
    }
  });

  window.addEventListener('pointermove', function (e) {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = (e.clientY / window.innerHeight) * 2 - 1;

    if (activePointers[e.pointerId]) {
      activePointers[e.pointerId].x = e.clientX;
      activePointers[e.pointerId].y = e.clientY;
    }

    if (inspectMode && activePointerCount === 2) {
      var curDist = getPinchDistance();
      if (lastPinchDist > 0 && curDist > 0) {
        var delta = curDist - lastPinchDist;
        targetZoomOffset = clamp(targetZoomOffset - delta * 0.04, -9, 9);
      }
      lastPinchDist = curDist;
      return;
    }

    if (!isDragging) return;

    if (e.pointerType === 'touch' && !inspectMode && touchIntent === null) {
      var totDx = Math.abs(e.clientX - touchOriginX);
      var totDy = Math.abs(e.clientY - touchOriginY);
      if (totDx < 8 && totDy < 8) return;
      touchIntent = (totDx > totDy * 1.2) ? 'orbit' : 'scroll';
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    }

    if (touchIntent === 'scroll') return;

    var dx = e.clientX - lastPointerX;
    var dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    userDragTheta -= dx * 0.0075;
    if (inspectMode || e.pointerType !== 'touch') {
      userDragPitch = Math.max(-6, Math.min(7, userDragPitch + dy * 0.025));
    }
  });

  function handlePointerRelease(e) {
    if (activePointers[e.pointerId]) {
      delete activePointers[e.pointerId];
      activePointerCount = Math.max(0, activePointerCount - 1);
    }
    if (activePointerCount < 2) {
      lastPinchDist = 0;
    }
    if (activePointerCount === 0) {
      isDragging = false;
      touchIntent = null;
      canvas.style.cursor = inspectMode ? 'grab' : '';
    }
  }

  window.addEventListener('pointerup', handlePointerRelease);
  window.addEventListener('pointercancel', handlePointerRelease);

  // Wheel zoom ONLY in Inspect Mode so normal page scroll is never hijacked
  window.addEventListener('wheel', function (e) {
    if (!inspectMode) return;
    e.preventDefault();
    targetZoomOffset = Math.max(-9, Math.min(9, targetZoomOffset + e.deltaY * 0.012));
  }, { passive: false });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    var nowMobile = isMobileViewport();
    if (nowMobile !== wasMobileViewport) {
      var oldMax = wasMobileViewport ? 13 : 10;
      var newMax = nowMobile ? 13 : 10;
      smoothBeat = (smoothBeat / oldMax) * newMax;
      wasMobileViewport = nowMobile;
      lastBeatIndex = -1;
      lastProgressPct = '';
    }
  });

  /* ------------------------------------------------------------------------
     6. Animation Loop (Pauses when tab hidden, respects reduced motion)
     ------------------------------------------------------------------------ */
  var clock = new THREE.Clock();
  var rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) return;

    var dt = Math.min(clock.getDelta(), 0.05);
    var elapsed = clock.elapsedTime;
    var motionScale = prefersReducedMotion ? 0.18 : 1.0;

    // Gentle idle tower hover & world life
    towerGroup.position.y = Math.sin(elapsed * 0.65) * 0.16 * motionScale;

    // Floating shards bob & orbit
    for (var i = 0; i < floatingShards.length; i++) {
      var sh = floatingShards[i];
      var sa = sh.angle + elapsed * sh.speed * motionScale;
      sh.mesh.position.x = Math.cos(sa) * sh.radius;
      sh.mesh.position.z = Math.sin(sa) * sh.radius;
      sh.mesh.position.y = sh.baseY + Math.sin(elapsed * 1.1 + sh.phase) * 0.25 * motionScale;
      sh.mesh.rotation.y += dt * 0.35 * motionScale;
    }

    // Drifting mist
    for (var m = 0; m < mistSprites.length; m++) {
      var ms = mistSprites[m];
      var ma = ms.angle + elapsed * ms.speed * motionScale;
      ms.sprite.position.x = Math.cos(ma) * ms.radius;
      ms.sprite.position.z = Math.sin(ma) * ms.radius;
      ms.sprite.position.y = ms.baseY + Math.sin(elapsed * 0.7 + ms.phase) * 0.18 * motionScale;
    }

    // Counter-rotating rune halos
    for (var r = 0; r < runeRings.length; r++) {
      runeRings[r].mesh.rotation.z += dt * runeRings[r].speed * motionScale;
    }

    // Orbiting crystal satellites
    for (var c = 0; c < orbitingCrystals.length; c++) {
      var oc = orbitingCrystals[c];
      var ca = oc.angle + elapsed * oc.speed * motionScale;
      oc.group.position.x = Math.cos(ca) * oc.radius;
      oc.group.position.z = Math.sin(ca) * oc.radius;
      oc.group.position.y = oc.baseY + Math.sin(elapsed * 1.6 + c) * oc.bobAmp * motionScale;
      oc.group.rotation.y += dt * 0.9 * motionScale;
    }

    // Armillary astrolabe & core crystal
    if (astrolabeRings.length === 3) {
      astrolabeRings[0].rotation.x += dt * 0.55 * motionScale;
      astrolabeRings[1].rotation.y += dt * 0.72 * motionScale;
      astrolabeRings[2].rotation.z -= dt * 0.64 * motionScale;
    }
    if (belfryCoreCrystal) {
      belfryCoreCrystal.rotation.y += dt * 0.8 * motionScale;
      var corePulse = 1.0 + Math.sin(elapsed * 2.4) * 0.08 * motionScale;
      belfryCoreCrystal.scale.set(0.85 * corePulse, 1.45 * corePulse, 0.85 * corePulse);
    }

    // Portal & Beacon pulse
    if (portalMesh) {
      portalMesh.rotation.z -= dt * 0.45 * motionScale;
    }
    if (beaconOrb && beaconSprite) {
      var bPulse = 1.0 + Math.sin(elapsed * 2.1) * 0.14 * motionScale;
      beaconOrb.position.y = 15.65 + Math.sin(elapsed * 1.4) * 0.1 * motionScale;
      beaconSprite.position.y = beaconOrb.position.y;
      beaconSprite.scale.set(2.8 * bPulse, 2.8 * bPulse, 1);
    }

    // Slow starfield drift
    starField.rotation.y += dt * 0.015 * motionScale;

    // Rising arcane embers
    var eAttr = emberGeo.attributes.position;
    for (var em = 0; em < emberCount; em++) {
      var meta = emberMeta[em];
      meta.angle += dt * meta.speedA * motionScale;
      var ny = eAttr.getY(em) + dt * meta.speedY * motionScale;
      if (ny > 15.5) ny = -8.5;
      eAttr.setXYZ(em, Math.cos(meta.angle) * meta.radius, ny, Math.sin(meta.angle) * meta.radius);
    }
    eAttr.needsUpdate = true;

    // Camera Helical Orbit linked directly to smoothBeat (zero phase lag between left and right cards)
    var totalBeats = getTotalBeats();
    var maxBeat = totalBeats - 1;
    var scrollP = getScrollProgress();
    var targetBeat = mapScrollToBeat(scrollP);
    smoothBeat += (targetBeat - smoothBeat) * 0.095;
    var normBeat = smoothBeat / maxBeat;

    smoothDragTheta += (userDragTheta - smoothDragTheta) * 0.10;
    smoothDragPitch += (userDragPitch - smoothDragPitch) * 0.10;

    var isCompact = window.innerWidth < 1120;
    var baseRadius = inspectMode ? 21.5 : (getBaseRadius() - Math.sin(normBeat * Math.PI) * 1.2);

    currentZoomOffset += (targetZoomOffset - currentZoomOffset) * 0.08;
    var targetRadius = Math.max(10, Math.min(32, baseRadius + (inspectMode ? currentZoomOffset : 0)));

    smoothTheta = normBeat * Math.PI * 8.0 + smoothDragTheta;
    // Start high at Summit (lookY=9.4, camY=10.2) so beacon & roof fit fully below navbar,
    // then spiral down 15 units to the Floating Island & Portal Gate (lookY=-5.6, camY=-4.8)
    smoothLookY = 9.4 - normBeat * 15.0;
    smoothCamY = 10.2 - normBeat * 15.0 + (inspectMode ? smoothDragPitch : smoothDragPitch * 0.5);
    smoothRadius += (targetRadius - smoothRadius) * 0.085;

    var parallaxScale = (isCompact || isDragging) ? 0 : 0.32 * motionScale;
    var px = mouseX * parallaxScale;
    var py = -mouseY * parallaxScale * 0.65;

    camera.position.x = Math.sin(smoothTheta) * smoothRadius + px;
    camera.position.z = Math.cos(smoothTheta) * smoothRadius;
    camera.position.y = smoothCamY + py;
    camera.lookAt(0, smoothLookY, 0);
    camera.updateMatrixWorld();

    // Update 3D Rainstorm & Storm Atmosphere
    var rainTarget = rainEnabled ? 1 : 0;
    rainIntensity += (rainTarget - rainIntensity) * Math.min(1, dt * 2.2);
    if (rainIntensity < 0.002 && rainTarget === 0) rainIntensity = 0;
    if (rainIntensity > 0.998 && rainTarget === 1) rainIntensity = 1;

    rainLines.visible = rainIntensity > 0.005;
    if (rainLines.visible) {
      var rAttr = rainGeo.attributes.position;
      var rainBottom = smoothLookY - 18;
      var rainTop = smoothLookY + 22;
      var rainMotion = prefersReducedMotion ? 0.35 : 1.0;

      for (var rn = 0; rn < rainCount; rn++) {
        var drop = rainDrops[rn];
        drop.y -= drop.speed * dt * rainMotion;
        drop.x += drop.windX * dt * rainMotion;
        drop.z += drop.windZ * dt * rainMotion;

        if (drop.y < rainBottom) {
          drop.y = rainTop - Math.random() * 4;
          drop.x = (Math.random() - 0.5) * 48;
          drop.z = (Math.random() - 0.5) * 48;
        } else {
          if (drop.x > 24) drop.x -= 48;
          if (drop.z > 24) drop.z -= 48;
        }

        var idx = rn * 6;
        rainPositions[idx] = drop.x;
        rainPositions[idx + 1] = drop.y;
        rainPositions[idx + 2] = drop.z;
        rainPositions[idx + 3] = drop.x - drop.windX * 0.045;
        rainPositions[idx + 4] = drop.y + drop.len;
        rainPositions[idx + 5] = drop.z - drop.windZ * 0.045;
      }
      rAttr.needsUpdate = true;
      rainMat.opacity = 0.38 * rainIntensity;
    }

    scene.fog.density = 0.017 + 0.006 * rainIntensity;
    starMat.opacity = 0.85 - 0.60 * rainIntensity;
    emberMat.opacity = 0.85 - 0.35 * rainIntensity;

    if (rainEnabled && !prefersReducedMotion) {
      nextLightningIn -= dt;
      if (nextLightningIn <= 0) {
        lightningIntensity = 1.4;
        nextLightningIn = 7 + Math.random() * 6;
      }
    }
    if (lightningIntensity > 0.01) {
      lightningIntensity *= Math.exp(-dt * 8.5);
    } else {
      lightningIntensity = 0;
    }
    lightningLight.intensity = lightningIntensity * rainIntensity;

    // Gentle bob on distant 3D floating islands
    for (var di = 0; di < distantIslands.length; di++) {
      var dis = distantIslands[di];
      dis.group.position.y = dis.baseY + Math.sin(elapsed * 0.45 + dis.phase) * 0.35 * motionScale;
    }

    updateOrbitalCards();
    updateHudFromScroll();

    if (window.FantasyBackdrop && typeof window.FantasyBackdrop.render === 'function') {
      window.FantasyBackdrop.render({
        theta: smoothTheta,
        lookY: smoothLookY,
        elapsed: elapsed,
        rainIntensity: rainIntensity,
        lightningIntensity: lightningIntensity
      });
    }

    renderer.render(scene, camera);
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      clock.getDelta();
    }
  });

  animate();

  /* ------------------------------------------------------------------------
     7. Public Controller API
     ------------------------------------------------------------------------ */
  var DESKTOP_SECTION_BEATS = {
    hero: 0,
    experience: 1,
    projects: 5,
    skills: 8,
    education: 9,
    contact: 10
  };

  var MOBILE_SECTION_BEATS = {
    hero: 0,
    experience: 2,
    projects: 6,
    skills: 9,
    education: 10,
    contact: 12
  };

  function scrollToBeatInternal(beatIndex) {
    var totalBeats = getTotalBeats();
    var b = clamp(Math.round(beatIndex), 0, totalBeats - 1);
    userDragTheta = 0;
    userDragPitch = 0;
    targetZoomOffset = 0;
    var targetP = (b === 0) ? 0 : (b + 0.22) / totalBeats;
    var doc = document.documentElement;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    window.scrollTo({ top: clamp(targetP, 0, 1) * maxScroll, behavior: 'smooth' });
  }

  window.TowerScene = {
    setInspectMode: function (enabled) {
      inspectMode = Boolean(enabled);
      canvas.style.cursor = inspectMode ? 'grab' : '';
      if (!inspectMode) {
        targetZoomOffset = 0;
      }
    },
    resetOrbit: function () {
      userDragTheta = 0;
      userDragPitch = 0;
      targetZoomOffset = 0;
    },
    scrollToProgress: function (p) {
      userDragTheta = 0;
      userDragPitch = 0;
      targetZoomOffset = 0;
      var doc = document.documentElement;
      var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      window.scrollTo({ top: clamp(p, 0, 1) * maxScroll, behavior: 'smooth' });
    },
    scrollToBeat: scrollToBeatInternal,
    scrollToSection: function (sectionKey) {
      var map = isMobileViewport() ? MOBILE_SECTION_BEATS : DESKTOP_SECTION_BEATS;
      if (Object.prototype.hasOwnProperty.call(map, sectionKey)) {
        scrollToBeatInternal(map[sectionKey]);
      }
    },
    stepBeat: function (delta) {
      var currentBeat = Math.round(smoothBeat);
      scrollToBeatInternal(currentBeat + (delta || 0));
    },
    setRain: function (enabled) {
      rainEnabled = Boolean(enabled);
    },
    isRainEnabled: function () {
      return rainEnabled;
    }
  };
})();
