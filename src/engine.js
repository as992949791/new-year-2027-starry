/* Ultra-Smooth 60fps Single-Atlas 3D Cosmic Blessing Engine (Zero-GC, Static GPU BG Layer) */
class StarryEngine {
  constructor(canvas, config, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.bgCanvas = document.getElementById('bgCanvas');
    this.bgCtx = this.bgCanvas ? this.bgCanvas.getContext('2d', { alpha: false }) : null;
    this.config = config;
    this.cb = callbacks || {};

    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = this.computeDpr();

    this.stage = 'intro'; // 'intro' | 'opening' | 'drawing' | 'burst' | 'cosmos'
    this.stageTime = 0;
    this.globalTime = 0;
    this.paused = false;

    this.drawBgCanvas = null;
    this.heartRibbonCanvas = null;

    // Single packed GPU sprite sheets (ONLY 2 textures total: 1 particle atlas + 1 word atlas!)
    this.particleAtlas = null;
    this.wordAtlas = null;
    this.wordAtlasRects = new Map();

    // Reusable buffers to prevent per-frame GC stalls
    this._projectedPool = [];
    this._frameTimes = [];
    this._lastBgShiftX = 999;
    this._lastBgShiftY = 999;

    // Interactive camera / rotation
    this.yaw = 0;
    this.pitch = 0;
    this.velYaw = 0;
    this.velPitch = 0;
    this.dragging = false;

    // Gesture & showcase states
    this.gestureActive = false;
    this.gatherMode = false;
    this.gatherProgress = 0;
    this.caughtText = null;
    this.caughtAlpha = 0;

    // Particle collections
    this.ambientStars = [];
    this.introSparks = [];
    this.pencilSparks = [];
    this.burstHearts = [];
    this.words3D = [];
    this.heartParticles3D = [];
    this.orbitRings = [];
    this.warpStreaks = [];
    this.snowflakes = [];
    this.fireflies = [];
    this.meteors = [];
    this.heartFireworks = [];
    this.gatherTrails = [];
    this.heartTapSparks = [];
    this.heartCenterScreen = { sx: this.w * 0.5, sy: this.h * 0.48, radius: 110 };

    // Drawing stage progress
    this.drawDuration = 4.6;
    this.drawHold = 0.95;
    this.lastStampIdx = -1;
    this.heartCurvePoints = [];
    this.heartRibbonStamps = [];

    this.resize();
    this.buildAtlases();
    this.initAllSystems();
    this._lastTs = performance.now();
    this._raf = requestAnimationFrame((ts) => this.loop(ts));
  }

  computeDpr() {
    const raw = window.devicePixelRatio || 1;
    return Math.min(raw, window.innerWidth < 640 ? 1.5 : 1.75);
  }

  getTheme() {
    return THEMES[this.config.theme] || THEMES.rose;
  }

  getPhrases() {
    const preset = FESTIVAL_PRESETS[this.config.preset] || FESTIVAL_PRESETS.newyear;
    const custom = (this.config.customPhrases || '')
      .split(/[\n,，]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return custom.length > 0 ? [...custom, ...preset.phrases] : preset.phrases;
  }

  hexToRgba(hex, a) {
    if (!hex || hex[0] !== '#') return `rgba(255,180,220,${a})`;
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1);
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  /* ===========================================================
     PACKED SINGLE-TEXTURE ATLASES (2 GPU Textures Total = Silky 60fps!)
     =========================================================== */

  buildAtlases() {
    const theme = this.getTheme();

    // 1. Single 320x64 Particle Sprite Sheet (slots of 32x32 or 64x64)
    // Slots [0..4]: 5 heart glow dots (each 32x32 at x=i*32, y=0)
    // Slot 5: ring dot (32x32 at x=160, y=0)
    // Slot 6: star flare (64x64 at x=192, y=0)
    // Slot 7: firefly glow (64x64 at x=256, y=0)
    // Slot 8: mini heart (32x32 at x=0, y=32)
    const pa = document.createElement('canvas');
    pa.width = 320;
    pa.height = 64;
    const pctx = pa.getContext('2d');

    const paintGlowDot = (ox, oy, size, color, coreStop = 0.28) => {
      const cx = ox + size * 0.5;
      const cy = oy + size * 0.5;
      const r = size * 0.5;
      const g = pctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, '#fffafd');
      g.addColorStop(coreStop, color);
      g.addColorStop(0.62, this.hexToRgba(color, 0.36));
      g.addColorStop(1, this.hexToRgba(color, 0));
      pctx.fillStyle = g;
      pctx.fillRect(ox, oy, size, size);
    };

    theme.heartColors.forEach((col, i) => paintGlowDot(i * 32, 0, 32, col, 0.32));
    paintGlowDot(160, 0, 32, theme.ringColor, 0.24);
    Backgrounds.drawFourPointStar(pctx, 192 + 32, 32, 20, 'rgba(255,240,250,1)', 1);

    const fg = pctx.createRadialGradient(256 + 32, 32, 0, 256 + 32, 32, 30);
    fg.addColorStop(0, 'rgba(255, 240, 200, 0.55)');
    fg.addColorStop(0.4, 'rgba(255, 196, 134, 0.18)');
    fg.addColorStop(1, 'rgba(255, 196, 134, 0)');
    pctx.fillStyle = fg;
    pctx.fillRect(256, 0, 64, 64);

    this.drawMiniHeart(pctx, 16, 48, 18, theme.accent, 0.92);
    this.particleAtlas = pa;

    // 2. Single Packed Word Texture Atlas (ALL unique phrases packed into ONE canvas!)
    this.rebuildWordAtlas();
  }

  rebuildWordAtlas() {
    this.wordAtlasRects.clear();
    const theme = this.getTheme();
    const phrases = this.getPhrases();
    const unique = [...new Set(phrases)];
    const basePx = 24;
    const texScale = 1.5;
    const padX = 10;
    const padY = 8;
    const rowH = Math.ceil((basePx + padY * 2) * texScale);
    const atlasW = 1024;

    const mCanvas = document.createElement('canvas');
    const mctx = mCanvas.getContext('2d');
    const fontStr = `500 ${basePx}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    mctx.font = fontStr;

    // Pack each unique phrase in 3 primary color variants (instead of 6 -> tiny 1MB atlas!)
    const colorChoices = [theme.wordColors[0], theme.wordColors[1], theme.wordColors[3] || theme.wordColors[2]];
    const items = [];
    let curX = 2;
    let curY = 2;

    unique.forEach((text) => {
      const tw = Math.ceil(mctx.measureText(text).width);
      const logicalW = tw + padX * 2;
      const logicalH = basePx + padY * 2;
      const pw = Math.ceil(logicalW * texScale);
      colorChoices.forEach((col, cIdx) => {
        if (curX + pw + 2 > atlasW) {
          curX = 2;
          curY += rowH + 2;
        }
        items.push({
          key: `${text}|${cIdx}`,
          text, col,
          sx: curX, sy: curY, sw: pw, sh: rowH,
          lw: logicalW, lh: logicalH,
        });
        curX += pw + 2;
      });
    });

    const atlasH = Math.min(2048, curY + rowH + 4);
    const atlas = document.createElement('canvas');
    atlas.width = atlasW;
    atlas.height = atlasH;
    const g = atlas.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    items.forEach((it) => {
      g.save();
      g.translate(it.sx, it.sy);
      g.scale(texScale, texScale);
      g.font = fontStr;
      g.shadowColor = this.hexToRgba(it.col, 0.58);
      g.shadowBlur = 5.5;
      g.fillStyle = it.col;
      g.fillText(it.text, it.lw * 0.5, it.lh * 0.5);
      g.restore();
      this.wordAtlasRects.set(it.key, {
        sx: it.sx, sy: it.sy, sw: it.sw, sh: it.sh,
        lw: it.lw, lh: it.lh, basePx,
      });
    });

    this.wordAtlas = atlas;
  }

  resize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = this.computeDpr();
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';

    if (this.bgCanvas) {
      this.bgCanvas.width = Math.min(Math.floor((this.w + 48) * this.dpr), 1600);
      this.bgCanvas.height = Math.min(Math.floor((this.h + 48) * this.dpr), 1200);
    }

    this.rebuildBackdropCaches();
    this.rebuildGatherTargets();
  }

  rebuildBackdropCaches() {
    if (this.bgCanvas && this.bgCtx) {
      const neb = Backgrounds.buildNebulaCanvas(this.bgCanvas.width, this.bgCanvas.height, this.getTheme());
      this.bgCtx.drawImage(neb, 0, 0, this.bgCanvas.width, this.bgCanvas.height);
    }
    this.drawBgCanvas = Backgrounds.buildDrawBg(this.w, this.h, this.config.drawBg);
    if (this.stage === 'drawing') {
      this.prepareHeartDrawing(true);
    }
  }

  initAllSystems() {
    this.initAmbientStars();
    this.initWords3D();
    this.initParticleHeart3D();
    this.initOrbitRings();
    this.initWarpStreaks();
    this.initSnowflakes();
    this.initFireflies();
  }

  initAmbientStars() {
    this.ambientStars = [];
    const n = this.w < 600 ? 58 : 96;
    for (let i = 0; i < n; i++) {
      this.ambientStars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.65 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.8,
        isHeart: Math.random() < 0.16,
        isFlare: Math.random() < 0.06,
      });
    }
  }

  initWords3D() {
    const phrases = this.getPhrases();
    const isMobile = this.w < 640;
    const baseCount = isMobile ? 96 : 124;
    const count = Math.round(baseCount * (this.config.density || 1.0));

    this.words3D = [];
    for (let i = 0; i < count; i++) {
      const text = phrases[i % phrases.length];
      const orbitAngle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const tier = i % 3;
      let orbitRx, orbitRz, orbitY;
      if (isMobile) {
        if (tier === 0) {
          orbitRx = 95 + Math.random() * 185;
          orbitRz = 160 + Math.random() * 250;
          orbitY = -(205 + Math.random() * 235);
        } else if (tier === 2) {
          orbitRx = 95 + Math.random() * 195;
          orbitRz = 160 + Math.random() * 250;
          orbitY = 195 + Math.random() * 235;
        } else {
          orbitRx = 195 + Math.random() * 175;
          orbitRz = 180 + Math.random() * 250;
          orbitY = (Math.random() - 0.5) * 330;
        }
      } else {
        orbitRx = 260 + Math.random() * 440;
        orbitRz = 220 + Math.random() * 380;
        orbitY = (Math.random() - 0.5) * 560;
      }

      const x = Math.cos(orbitAngle) * orbitRx;
      const z = Math.sin(orbitAngle) * orbitRz;
      const y = orbitY;

      this.words3D.push({
        text,
        x, y, z,
        vz: 14 + Math.random() * 22,
        orbitRx,
        orbitRz,
        orbitAngle,
        orbitSpeed: (0.07 + Math.random() * 0.11) * (i % 2 === 0 ? 1 : -1),
        orbitY,
        vortexDist: (isMobile ? 140 : 180) + (i / count) * (isMobile ? 280 : 520),
        vortexAngle: (i / count) * Math.PI * 6 + (i % 3) * ((Math.PI * 2) / 3),
        colorIdx: i % 3,
        sizeBase: isMobile ? (15 + Math.random() * 9.5) : (15 + Math.random() * 12.5),
        phase: Math.random() * Math.PI * 2,
        sx: -999,
        sy: -999,
        sScale: 0,
        gx: 0,
        gy: 0,
        gSize: 16,
        inGather: false,
      });
    }
    this._projectedPool = Array.from({ length: count }, () => ({
      wd: null, sx: 0, sy: 0, fs: 0, alpha: 0, z: 0,
    }));
    this.rebuildGatherTargets();
  }

  rebuildGatherTargets() {
    if (!this.words3D.length) return;
    const isMobile = this.w < 640;
    const rowsDesktop = [
      { y: -0.37, items: [{ x: -0.15 }, { x: 0.15 }], sz: 22 },
      { y: -0.32, items: [{ x: -0.22 }, { x: -0.11 }, { x: 0.11 }, { x: 0.22 }], sz: 15 },
      { y: -0.27, items: [{ x: -0.25 }, { x: -0.13 }, { x: 0.13 }, { x: 0.25 }], sz: 20 },
      { y: -0.22, items: [{ x: -0.27 }, { x: -0.17 }, { x: -0.07 }, { x: 0.12 }, { x: 0.24 }], sz: 15 },
      { y: -0.16, items: [{ x: -0.28 }, { x: -0.14 }, { x: 0.0 }, { x: 0.14 }, { x: 0.28 }], sz: 19 },
      { y: -0.10, items: [{ x: -0.28 }, { x: -0.14 }, { x: 0.0 }, { x: 0.14 }, { x: 0.28 }], sz: 19 },
      { y: -0.04, items: [{ x: -0.26 }, { x: -0.13 }, { x: 0.0 }, { x: 0.13 }, { x: 0.26 }], sz: 17 },
      { y: 0.02,  items: [{ x: -0.25 }, { x: -0.125 }, { x: 0.0 }, { x: 0.125 }, { x: 0.25 }], sz: 16 },
      { y: 0.08,  items: [{ x: -0.22 }, { x: -0.11 }, { x: 0.0 }, { x: 0.11 }, { x: 0.22 }], sz: 16 },
      { y: 0.14,  items: [{ x: -0.19 }, { x: -0.06 }, { x: 0.07 }, { x: 0.19 }], sz: 16 },
      { y: 0.20,  items: [{ x: -0.16 }, { x: -0.05 }, { x: 0.06 }, { x: 0.16 }], sz: 17 },
      { y: 0.26,  items: [{ x: -0.12 }, { x: 0.0 }, { x: 0.12 }], sz: 17 },
      { y: 0.315, items: [{ x: -0.08 }, { x: 0.08 }], sz: 17 },
      { y: 0.37,  items: [{ x: -0.05 }, { x: 0.05 }], sz: 17 },
      { y: 0.42,  items: [{ x: 0.0 }], sz: 20 },
      { y: 0.465, items: [{ x: 0.0 }], sz: 15 },
    ];

    const rowsMobile = [
      { y: -0.29, items: [{ x: -0.21 }, { x: 0.21 }], sz: 14.5 },
      { y: -0.24, items: [{ x: -0.32 }, { x: -0.11 }, { x: 0.11 }, { x: 0.32 }], sz: 11.2 },
      { y: -0.19, items: [{ x: -0.34 }, { x: -0.115 }, { x: 0.115 }, { x: 0.34 }], sz: 11.8 },
      { y: -0.135, items: [{ x: -0.34 }, { x: -0.115 }, { x: 0.115 }, { x: 0.34 }], sz: 11.8 },
      { y: -0.08, items: [{ x: -0.31 }, { x: 0.0 }, { x: 0.31 }], sz: 12.4 },
      { y: -0.025, items: [{ x: -0.28 }, { x: 0.0 }, { x: 0.28 }], sz: 12.4 },
      { y: 0.03, items: [{ x: -0.25 }, { x: 0.0 }, { x: 0.25 }], sz: 12.2 },
      { y: 0.088, items: [{ x: -0.21 }, { x: 0.21 }], sz: 12.8 },
      { y: 0.142, items: [{ x: -0.17 }, { x: 0.17 }], sz: 13.2 },
      { y: 0.196, items: [{ x: -0.12 }, { x: 0.12 }], sz: 13.2 },
      { y: 0.25, items: [{ x: 0.0 }], sz: 14.5 },
      { y: 0.298, items: [{ x: 0.0 }], sz: 12.5 },
    ];

    const rows = isMobile ? rowsMobile : rowsDesktop;
    const slots = [];
    rows.forEach((row) => {
      row.items.forEach((it) => {
        slots.push({
          gx: this.w * (0.5 + it.x),
          gy: this.h * (0.50 + row.y),
          gSize: row.sz,
          crowded: row.items.length >= 3,
        });
      });
    });

    const shortWords = [];
    const longWords = [];
    this.words3D.forEach((wd) => {
      wd.inGather = false;
      if (wd.text.length <= 5) shortWords.push(wd);
      else longWords.push(wd);
    });
    const assignSlot = (wd, sl) => {
      wd.inGather = true;
      wd.gx = sl.gx;
      wd.gy = sl.gy;
      wd.gSize = sl.gSize;
    };
    const crowdedSlots = slots.filter((s) => s.crowded);
    const openSlots = slots.filter((s) => !s.crowded);
    let si = 0, li = 0;
    for (const sl of crowdedSlots) {
      const wd = si < shortWords.length ? shortWords[si++] : longWords[li++];
      if (wd) assignSlot(wd, sl);
    }
    for (const sl of openSlots) {
      const wd = li < longWords.length ? longWords[li++] : shortWords[si++];
      if (wd) assignSlot(wd, sl);
    }
  }

  /* Vivid, crisp, jewel-like 3D particle heart (source-over single-atlas blitting -> blazing 60fps & clear unmistakable heart silhouette!) */
  initParticleHeart3D() {
    this.heartParticles3D = [];
    const isMobile = this.w < 640;
    const count = isMobile ? 920 : 1350;
    const scale = 12.8;

    const lutN = 360;
    const lut = [];
    const cum = [0];
    for (let i = 0; i <= lutN; i++) {
      const t = (i / lutN) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      lut.push({ x: hx, y: hy });
      if (i > 0) cum.push(cum[i - 1] + Math.hypot(hx - lut[i - 1].x, hy - lut[i - 1].y));
    }
    const totalArc = cum[lutN];

    const sampleArcPoint = (u) => {
      const target = u * totalArc;
      let lo = 0, hi = lutN;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < target) lo = mid;
        else hi = mid;
      }
      const f = (target - cum[lo]) / Math.max(0.0001, cum[hi] - cum[lo]);
      return {
        x: lut[lo].x + (lut[hi].x - lut[lo].x) * f,
        y: lut[lo].y + (lut[hi].y - lut[lo].y) * f,
      };
    };

    for (let i = 0; i < count; i++) {
      const u = (i + Math.random()) / count;
      const pt = sampleArcPoint(u);

      const band = Math.random();
      let fill, jitter, size, bright, zSpan;
      if (band < 0.74) {
        // Bold luminous pink contour shell (crystal clear heart outline without glaring white blowout)
        fill = 0.85 + Math.random() * 0.17;
        jitter = 7.5;
        size = 4.6 + Math.random() * 5.2;
        bright = 0.68 + Math.random() * 0.30;
        zSpan = 52;
      } else if (band < 0.91) {
        // Soft starry feathered outer mist
        fill = 1.00 + Math.random() * 0.11;
        jitter = 10;
        size = 3.0 + Math.random() * 3.6;
        bright = 0.44 + Math.random() * 0.32;
        zSpan = 64;
      } else {
        // Airy interior cosmic stardust
        fill = 0.22 + Math.random() * 0.62;
        jitter = 14;
        size = 2.6 + Math.random() * 3.2;
        bright = 0.24 + Math.random() * 0.26;
        zSpan = 74;
      }

      this.heartParticles3D.push({
        x: pt.x * scale * fill + (Math.random() - 0.5) * jitter,
        y: pt.y * scale * fill + (Math.random() - 0.5) * jitter,
        z: (Math.random() - 0.5) * zSpan,
        size,
        bright,
        srcX: (i % 5) * 32,
        phase: Math.random() * Math.PI * 2,
        twinkle: 1.5 + Math.random() * 2.8,
      });
    }
  }

  initOrbitRings() {
    this.orbitRings = [
      { rx: 345, rz: 130, tiltX: 0.42, tiltZ: -0.26, speed: 0.26, pts: [] },
      { rx: 310, rz: 122, tiltX: -0.34, tiltZ: 0.42, speed: -0.20, pts: [] },
      { rx: 385, rz: 108, tiltX: 0.22, tiltZ: 0.16, speed: 0.14, pts: [] },
    ];
    const ptsPerRing = this.w < 640 ? 95 : 140;
    this.orbitRings.forEach((ring) => {
      for (let i = 0; i < ptsPerRing; i++) {
        ring.pts.push({
          angle: (i / ptsPerRing) * Math.PI * 2 + (Math.random() - 0.5) * 0.05,
          rJitter: (Math.random() - 0.5) * 7,
          yJitter: (Math.random() - 0.5) * 5,
          size: 3.0 + Math.random() * 3.4,
          alpha: 0.48 + Math.random() * 0.42,
        });
      }
    });
  }

  initWarpStreaks() {
    this.warpStreaks = [];
    const n = this.w < 640 ? 75 : 130;
    for (let i = 0; i < n; i++) {
      this.warpStreaks.push({
        angle: Math.random() * Math.PI * 2,
        dist: 0.05 + Math.random() * 0.95,
        speed: 0.35 + Math.random() * 0.95,
        len: 14 + Math.random() * 38,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
  }

  initSnowflakes() {
    this.snowflakes = [];
    const n = this.w < 640 ? 68 : 110;
    for (let i = 0; i < n; i++) {
      this.snowflakes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.8 + Math.random() * 4.2,
        speedY: 0.03 + Math.random() * 0.075,
        swayAmp: 0.015 + Math.random() * 0.03,
        swayPhase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        rotSpd: (Math.random() - 0.5) * 1.2,
        crystal: Math.random() < 0.42,
        alpha: 0.35 + Math.random() * 0.5,
      });
    }
  }

  initFireflies() {
    this.fireflies = [];
    const n = this.w < 640 ? 18 : 30;
    for (let i = 0; i < n; i++) {
      this.fireflies.push({
        x: Math.random(),
        y: Math.random(),
        r: 11 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 0.016,
        vy: -0.004 - Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /* ===========================================================
     STAGE TRANSITIONS & ACTIONS
     =========================================================== */

  triggerEnvelopeOpen() {
    if (this.stage !== 'intro') return;
    this.stage = 'opening';
    this.stageTime = 0;
    this.introSparks = [];
    const cx = this.w * 0.5;
    const cy = this.h * 0.46;
    const targetX = this.w * 0.5;
    const targetY = this.h * 0.80;
    for (let i = 0; i < 48; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.6;
      const spd = 70 + Math.random() * 210;
      this.introSparks.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        tx: targetX + (Math.random() - 0.5) * 12,
        ty: targetY + (Math.random() - 0.5) * 12,
        r: 8 + Math.random() * 10,
        isHeart: Math.random() < 0.4,
      });
    }
  }

  startHeartDrawing() {
    this.stage = 'drawing';
    this.stageTime = 0;
    this.prepareHeartDrawing(false);
    if (this.cb.onStageChange) this.cb.onStageChange('drawing');
  }

  prepareHeartDrawing(preserveProgress) {
    this.drawBgCanvas = Backgrounds.buildDrawBg(this.w, this.h, this.config.drawBg);

    this.heartRibbonCanvas = document.createElement('canvas');
    this.heartRibbonCanvas.width = Math.floor(this.w * this.dpr);
    this.heartRibbonCanvas.height = Math.floor(this.h * this.dpr);

    const isMobile = this.w < 640;
    const cx = this.w * 0.5;
    const cy = this.h * (isMobile ? 0.48 : 0.49);
    const maxScaleX = (this.w * (isMobile ? 0.78 : 0.46)) / 32;
    const maxScaleY = (this.h * (isMobile ? 0.50 : 0.66)) / 29;
    const scale = Math.min(maxScaleX, maxScaleY);

    const denseN = 900;
    const rawPts = [];
    const cumLen = [0];
    for (let i = 0; i <= denseN; i++) {
      const t = Math.PI + (i / denseN) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const x = cx + hx * scale;
      const y = cy + hy * scale;
      rawPts.push({ x, y });
      if (i > 0) cumLen.push(cumLen[i - 1] + Math.hypot(x - rawPts[i - 1].x, y - rawPts[i - 1].y));
    }
    const totalLen = cumLen[denseN] || 1;
    const steps = 260;
    this.heartCurvePoints = [];
    let cursor = 0;
    for (let i = 0; i <= steps; i++) {
      const target = (i / steps) * totalLen;
      while (cursor < denseN - 1 && cumLen[cursor + 1] < target) cursor++;
      const segLen = Math.max(0.0001, cumLen[cursor + 1] - cumLen[cursor]);
      const frac = Math.max(0, Math.min(1, (target - cumLen[cursor]) / segLen));
      this.heartCurvePoints.push({
        x: rawPts[cursor].x + (rawPts[cursor + 1].x - rawPts[cursor].x) * frac,
        y: rawPts[cursor].y + (rawPts[cursor + 1].y - rawPts[cursor].y) * frac,
      });
    }

    const phrases = this.getPhrases();
    this.heartRibbonStamps = [];
    const baseHeroSz = isMobile ? Math.max(13.5, scale * 1.48) : Math.max(18, scale * 1.42);
    const baseSubSz = baseHeroSz * 0.62;
    const heroInterval = isMobile ? 19 : 16;

    for (let i = 0; i <= steps; i++) {
      const pt = this.heartCurvePoints[i];
      for (let m = 0; m < 2; m++) {
        const seed = i * 11 + m * 5;
        const sIdx = seed % phrases.length;
        const spread = scale * 1.85;
        this.heartRibbonStamps.push({
          step: i,
          hero: false,
          text: phrases[sIdx],
          x: pt.x + Math.sin(seed * 1.7) * spread,
          y: pt.y + Math.cos(seed * 2.3) * spread * 0.85,
          size: baseSubSz * (0.82 + (seed % 7) * 0.035),
          rot: Math.sin(seed * 1.3) * 0.12,
        });
      }
      if (i >= 14 && i <= steps - 14 && (i - 14) % heroInterval === 0) {
        const hi = Math.floor((i - 14) / heroInterval) % phrases.length;
        this.heartRibbonStamps.push({
          step: i,
          hero: true,
          text: phrases[hi],
          x: pt.x + Math.cos(hi * 1.9) * (scale * 0.3),
          y: pt.y + Math.sin(hi * 1.7) * (scale * 0.25),
          size: baseHeroSz * (0.95 + (hi % 3) * 0.04),
          rot: Math.sin(hi * 2.1) * 0.07,
        });
      }
    }

    this.lastStampIdx = -1;
    this.pencilSparks = [];
    if (preserveProgress) {
      const prog = Math.min(1, this.stageTime / this.drawDuration);
      const targetStep = Math.floor(prog * (this.heartCurvePoints.length - 1));
      this.stampRibbonUpTo(targetStep);
    }
  }

  stampRibbonUpTo(targetStep) {
    if (!this.heartRibbonCanvas) return;
    const rctx = this.heartRibbonCanvas.getContext('2d');
    const theme = this.getTheme();
    const isLight = Backgrounds.isLightDrawBg(this.config.drawBg);

    rctx.save();
    rctx.scale(this.dpr, this.dpr);
    rctx.textAlign = 'center';
    rctx.textBaseline = 'middle';

    const toDraw = this.heartRibbonStamps.filter(
      (st) => st.step > this.lastStampIdx && st.step <= targetStep
    );
    toDraw.sort((a, b) => (a.hero ? 1 : 0) - (b.hero ? 1 : 0));

    for (const st of toDraw) {
      rctx.save();
      rctx.translate(st.x, st.y);
      rctx.rotate(st.rot);
      if (st.hero) {
        rctx.font = `700 ${st.size.toFixed(1)}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
        if (isLight) {
          rctx.lineWidth = Math.max(3.2, st.size * 0.22);
          rctx.lineJoin = 'round';
          rctx.strokeStyle = 'rgba(255, 252, 254, 0.92)';
          rctx.strokeText(st.text, 0, 0);
          rctx.fillStyle = theme.drawTextDark;
          rctx.fillText(st.text, 0, 0);
        } else {
          rctx.shadowColor = theme.accentStrong;
          rctx.shadowBlur = 10;
          rctx.fillStyle = '#fff5fa';
          rctx.fillText(st.text, 0, 0);
        }
      } else {
        rctx.font = `500 ${st.size.toFixed(1)}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
        rctx.fillStyle = isLight ? theme.drawTextSoft : 'rgba(255, 210, 234, 0.36)';
        rctx.fillText(st.text, 0, 0);
      }
      rctx.restore();
    }

    rctx.restore();
    this.lastStampIdx = Math.max(this.lastStampIdx, targetStep);
  }

  startBurstToCosmos() {
    this.stage = 'burst';
    this.stageTime = 0;
    this.burstHearts = [];

    const cx = this.w * 0.5;
    const cy = this.h * 0.5;
    const rad = Math.min(this.w, this.h) * 0.22;
    for (let c = 0; c < 6; c++) {
      const baseAng = (c * Math.PI * 2) / 6 - Math.PI / 6;
      const bx = cx + Math.cos(baseAng) * rad;
      const by = cy + Math.sin(baseAng) * rad;
      for (let k = 0; k < 12; k++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 190;
        this.burstHearts.push({
          x: bx,
          y: by,
          vx: Math.cos(a) * spd + Math.cos(baseAng) * 110,
          vy: Math.sin(a) * spd + Math.sin(baseAng) * 110,
          size: 10 + Math.random() * 12,
          isStar: k % 4 === 0,
          alpha: 1,
          decay: 0.58 + Math.random() * 0.32,
        });
      }
    }
    if (this.cb.onBurst) this.cb.onBurst();
  }

  enterCosmos() {
    this.stage = 'cosmos';
    this.stageTime = 0;
    this.gatherMode = false;
    this.gatherProgress = 0;
    this.caughtText = null;
    if (this.cb.onStageChange) this.cb.onStageChange('cosmos');
  }

  replayFromEnvelope() {
    this.stage = 'intro';
    this.stageTime = 0;
    this.gatherMode = false;
    this.gatherProgress = 0;
    this.caughtText = null;
    this.heartFireworks = [];
    this.initWords3D();
    if (this.cb.onStageChange) this.cb.onStageChange('intro');
  }

  setGatherHeart(active) {
    if (this.stage !== 'cosmos') return;
    if (active && !this.gatherMode) {
      this.caughtText = null;
      this.gatherTrails = [];
      for (let i = 0; i < 28; i++) {
        this.gatherTrails.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          tx: this.w * (0.28 + Math.random() * 0.44),
          ty: this.h * (0.24 + Math.random() * 0.52),
          life: 0,
          dur: 0.55 + Math.random() * 0.35,
        });
      }
    }
    this.gatherMode = active;
  }

  catchBlessing(text) {
    if (this.stage !== 'cosmos') return;
    const phrases = this.getPhrases();
    this.gatherMode = false;
    this.caughtText = text || phrases[Math.floor(Math.random() * phrases.length)];
    this.caughtAlpha = 0.01;
    if (this.cb.onCatch) this.cb.onCatch(this.caughtText);
  }

  releaseCaughtAndFirework() {
    if (this.stage !== 'cosmos') return;
    this.caughtText = null;
    this.spawnHeartFirework(this.w * 0.5, this.h * 0.49);
    if (this.cb.onFirework) this.cb.onFirework();
  }

  spawnHeartFirework(cx, cy) {
    const theme = this.getTheme();
    const isMobile = this.w < 640;
    const scale = Math.min(this.w, this.h) * (isMobile ? 0.0115 : 0.011);
    const particles = [];
    const total = isMobile ? 130 : 190;
    for (let i = 0; i < total; i++) {
      const t = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.06;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const spdMult = 0.86 + Math.random() * 0.30;
      particles.push({
        dx: hx * scale * spdMult,
        dy: hy * scale * spdMult,
        color: theme.fireworkColors[i % theme.fireworkColors.length],
        size: 1.3 + Math.random() * 2.0,
        star: i % 10 === 0,
        trail: 0.14 + Math.random() * 0.15,
      });
    }
    this.heartFireworks.push({
      cx, cy,
      age: 0,
      duration: 2.25,
      particles,
    });
  }

  hitTestCenterHeart(px, py) {
    if (this.stage !== 'cosmos' || this.config.roamMode === 'free' || this.gatherMode || this.caughtText) {
      return false;
    }
    const { sx, sy, radius } = this.heartCenterScreen;
    return Math.hypot(px - sx, py - sy) <= Math.max(88, radius * 1.08);
  }

  pulseHeartTapBurst() {
    const { sx, sy } = this.heartCenterScreen;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 75 + Math.random() * 180;
      this.heartTapSparks.push({
        x: sx,
        y: sy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 12 + Math.random() * 10,
        isHeart: i % 2 === 0,
        alpha: 1,
      });
    }
  }

  hitTestWord(px, py) {
    if (this.stage !== 'cosmos') return null;
    let best = null;
    let bestDist = 72;
    for (let i = this.words3D.length - 1; i >= 0; i--) {
      const wd = this.words3D[i];
      if (wd.sScale <= 0.45) continue;
      const dx = Math.abs(px - wd.sx);
      const dy = Math.abs(py - wd.sy);
      const halfW = wd.text.length * wd.sizeBase * wd.sScale * 0.55;
      const halfH = wd.sizeBase * wd.sScale * 0.7;
      if (dx <= Math.max(44, halfW) && dy <= Math.max(24, halfH)) {
        const d = Math.hypot(dx, dy);
        if (d < bestDist) {
          bestDist = d;
          best = wd;
        }
      }
    }
    return best;
  }

  applyConfigChanges({ rebuildWords = false, rebuildBg = false, replayDraw = false } = {}) {
    if (rebuildBg) {
      this.rebuildBackdropCaches();
      this.buildAtlases();
    }
    if (rebuildWords) {
      this.rebuildWordAtlas();
      this.initWords3D();
    }
    if (replayDraw) {
      this.startHeartDrawing();
    }
  }

  getFpsStats() {
    if (!this._frameTimes.length) return { fps: 0, avgMs: 0 };
    const sum = this._frameTimes.reduce((a, b) => a + b, 0);
    const avg = sum / this._frameTimes.length;
    return { fps: Math.round(1000 / Math.max(1, avg)), avgMs: Number(avg.toFixed(1)) };
  }

  /* ===========================================================
     MAIN RENDER LOOP (Zero-GC, GPU Layer Parallax)
     =========================================================== */

  loop(ts) {
    const deltaMs = ts - this._lastTs;
    this._lastTs = ts;
    if (deltaMs > 0 && deltaMs < 200) {
      this._frameTimes.push(deltaMs);
      if (this._frameTimes.length > 45) this._frameTimes.shift();
    }

    const rawDt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    const dt = this.paused ? 0 : rawDt;

    this.globalTime += dt;
    this.stageTime += dt;

    this.update(dt, rawDt);
    this.render();

    this._raf = requestAnimationFrame((t) => this.loop(t));
  }

  update(dt, rawDt) {
    const spd = this.config.speed || 1.0;

    if (this.stage === 'opening') {
      for (const p of this.introSparks) {
        if (this.stageTime < 0.72) {
          p.x += p.vx * rawDt;
          p.y += p.vy * rawDt;
          p.vx *= 0.96;
          p.vy += 120 * rawDt;
        } else {
          const pull = Math.min(1, (this.stageTime - 0.72) * 4.5);
          p.x += (p.tx - p.x) * pull * 0.22;
          p.y += (p.ty - p.y) * pull * 0.22;
        }
      }
      if (this.stageTime >= 1.25) {
        this.startHeartDrawing();
      }
    } else if (this.stage === 'drawing') {
      const prog = Math.min(1, this.stageTime / this.drawDuration);
      const easeProg = prog < 0.5
        ? 2 * prog * prog
        : 1 - Math.pow(-2 * prog + 2, 2) / 2;
      const idx = Math.floor(easeProg * (this.heartCurvePoints.length - 1));
      this.stampRibbonUpTo(idx);

      if (prog < 1 && this.heartCurvePoints[idx]) {
        const pt = this.heartCurvePoints[idx];
        this.pencilSparks.push({
          x: pt.x + (Math.random() - 0.5) * 14,
          y: pt.y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 55,
          vy: -15 - Math.random() * 55,
          r: 10 + Math.random() * 8,
          alpha: 1,
          isHeart: Math.random() < 0.45,
        });
      }
      for (let i = this.pencilSparks.length - 1; i >= 0; i--) {
        const sp = this.pencilSparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.alpha -= dt * 1.45;
        if (sp.alpha <= 0) this.pencilSparks.splice(i, 1);
      }

      if (this.stageTime >= this.drawDuration + this.drawHold) {
        this.startBurstToCosmos();
      }
    } else if (this.stage === 'burst') {
      for (const h of this.burstHearts) {
        h.x += h.vx * rawDt;
        h.y += h.vy * rawDt;
        h.vx *= 0.975;
        h.vy *= 0.975;
        h.alpha = Math.max(0, h.alpha - h.decay * rawDt);
      }
      if (this.stageTime >= 1.45) {
        this.enterCosmos();
      }
    } else if (this.stage === 'cosmos') {
      if (!this.dragging) {
        this.yaw += this.velYaw * dt;
        this.pitch += this.velPitch * dt;
        this.velYaw *= Math.pow(0.08, dt);
        this.velPitch *= Math.pow(0.08, dt);
        if (this.config.autoRotate && !this.gatherMode && !this.caughtText) {
          this.yaw += 0.14 * spd * dt;
        }
        this.pitch += (0 - this.pitch) * Math.min(1, dt * 0.45);
      }
      this.pitch = Math.max(-0.68, Math.min(0.68, this.pitch));

      const gTarget = this.gatherMode ? 1 : 0;
      this.gatherProgress += (gTarget - this.gatherProgress) * Math.min(1, rawDt * 4.5);

      if (this.caughtText) {
        this.caughtAlpha = Math.min(1, this.caughtAlpha + rawDt * 5.2);
      } else {
        this.caughtAlpha = Math.max(0, this.caughtAlpha - rawDt * 5.5);
      }

      const mode = this.config.roamMode || 'orbit';
      const isMobile = this.w < 640;
      const gTime = this.globalTime;
      const lerpStep = Math.min(1, dt * 2.8);

      for (let i = 0; i < this.words3D.length; i++) {
        const wd = this.words3D[i];
        if (mode === 'free') {
          wd.z += wd.vz * spd * dt;
          wd.x += Math.sin(gTime * 0.35 + wd.phase) * 7 * dt;
          wd.y += Math.cos(gTime * 0.28 + wd.phase) * 5 * dt;
          if (wd.z > 620) {
            wd.z = -540;
            wd.x = (Math.random() - 0.5) * (isMobile ? 540 : 920);
            wd.y = (Math.random() - 0.5) * (isMobile ? 760 : 680);
          }
        } else if (mode === 'orbit') {
          wd.orbitAngle += wd.orbitSpeed * spd * dt;
          const tx = Math.cos(wd.orbitAngle) * wd.orbitRx;
          const tz = Math.sin(wd.orbitAngle) * wd.orbitRz;
          const ty = wd.orbitY + Math.sin(gTime * 0.55 + wd.phase) * 16;
          wd.x += (tx - wd.x) * lerpStep;
          wd.y += (ty - wd.y) * lerpStep;
          wd.z += (tz - wd.z) * lerpStep;
        } else if (mode === 'warp') {
          wd.z += (wd.vz * 3.1 + 75) * spd * dt;
          if (wd.z > 640) {
            wd.z = -620;
            const ang = Math.random() * Math.PI * 2;
            const rr = (isMobile ? 130 : 190) + Math.random() * (isMobile ? 240 : 440);
            wd.x = Math.cos(ang) * rr;
            wd.y = Math.sin(ang) * rr * (isMobile ? 1.25 : 0.78);
          }
        } else if (mode === 'vortex') {
          wd.vortexAngle += (0.45 + 140 / (wd.vortexDist + 80)) * spd * dt;
          const tx = Math.cos(wd.vortexAngle) * wd.vortexDist;
          const tz = Math.sin(wd.vortexAngle) * wd.vortexDist;
          const ty = Math.sin(wd.vortexAngle * 1.5 + wd.phase) * (isMobile ? 240 : 165);
          wd.x += (tx - wd.x) * lerpStep;
          wd.y += (ty - wd.y) * lerpStep;
          wd.z += (tz - wd.z) * lerpStep;
        }
      }

      if (mode === 'warp') {
        for (const ws of this.warpStreaks) {
          ws.dist += ws.speed * spd * dt;
          if (ws.dist > 1.25) {
            ws.dist = 0.04 + Math.random() * 0.14;
            ws.angle = Math.random() * Math.PI * 2;
          }
        }
      }

      const atmo = this.config.atmosphere || 'meteor';
      if (atmo === 'snow') {
        for (const sf of this.snowflakes) {
          sf.y += sf.speedY * spd * dt;
          sf.x += Math.sin(gTime * 0.9 + sf.swayPhase) * sf.swayAmp * dt;
          sf.rot += sf.rotSpd * dt;
          if (sf.y > 1.05) { sf.y = -0.05; sf.x = Math.random(); }
        }
      } else if (atmo === 'meteor') {
        for (const ff of this.fireflies) {
          ff.x += (ff.vx + Math.sin(gTime + ff.phase) * 0.008) * dt;
          ff.y += ff.vy * dt;
          if (ff.y < -0.05) { ff.y = 1.05; ff.x = Math.random(); }
          if (ff.x < -0.05) ff.x = 1.05;
          if (ff.x > 1.05) ff.x = -0.05;
        }
        if (Math.random() < dt * 1.35 * (this.config.particleBoost || 1)) {
          this.meteors.push({
            x: (0.15 + Math.random() * 0.95) * this.w,
            y: Math.random() * this.h * 0.48,
            vx: -(360 + Math.random() * 320),
            vy: 150 + Math.random() * 190,
            len: 55 + Math.random() * 90,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.5,
          });
        }
        for (let i = this.meteors.length - 1; i >= 0; i--) {
          const m = this.meteors[i];
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.life += dt;
          if (m.life >= m.maxLife) this.meteors.splice(i, 1);
        }
      }

      for (let i = this.gatherTrails.length - 1; i >= 0; i--) {
        const gt = this.gatherTrails[i];
        gt.life += rawDt;
        if (gt.life >= gt.dur) this.gatherTrails.splice(i, 1);
      }

      for (let i = this.heartFireworks.length - 1; i >= 0; i--) {
        const fw = this.heartFireworks[i];
        fw.age += rawDt;
        if (fw.age >= fw.duration) this.heartFireworks.splice(i, 1);
      }

      for (let i = this.heartTapSparks.length - 1; i >= 0; i--) {
        const sp = this.heartTapSparks[i];
        sp.x += sp.vx * rawDt;
        sp.y += sp.vy * rawDt;
        sp.vx *= 0.95;
        sp.vy *= 0.95;
        sp.alpha -= rawDt * 1.15;
        if (sp.alpha <= 0) this.heartTapSparks.splice(i, 1);
      }
    }
  }

  /* ===========================================================
     ULTRA-FAST RENDERERS (Static GPU BG + Single-Atlas Blitting)
     =========================================================== */

  updateBgParallax(ox, oy) {
    if (!this.bgCanvas) return;
    const cx = Math.max(-20, Math.min(20, Math.round(ox * 2) * 0.5));
    const cy = Math.max(-20, Math.min(20, Math.round(oy * 2) * 0.5));
    if (cx !== this._lastBgShiftX || cy !== this._lastBgShiftY) {
      this._lastBgShiftX = cx;
      this._lastBgShiftY = cy;
      this.bgCanvas.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    if (this.stage === 'intro' || this.stage === 'opening') {
      this.updateBgParallax(0, 0);
      this.renderAmbientStars(ctx, 1);
      if (this.stage === 'opening') {
        this.renderOpeningTransition(ctx);
      }
    } else if (this.stage === 'drawing') {
      this.renderHeartDrawingStage(ctx);
    } else if (this.stage === 'burst') {
      this.renderBurstTransition(ctx);
    } else if (this.stage === 'cosmos') {
      this.renderCosmosStage(ctx);
    }
  }

  drawMiniHeart(ctx, x, y, size, color, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    const s = size * 0.5;
    ctx.moveTo(0, s * 0.7);
    ctx.bezierCurveTo(-s * 1.4, -s * 0.3, -s * 0.9, -s * 1.45, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.9, -s * 1.45, s * 1.4, -s * 0.3, 0, s * 0.7);
    ctx.fill();
    ctx.restore();
  }

  renderAmbientStars(ctx, alphaScale = 1) {
    const pa = this.particleAtlas;
    const boost = this.config.particleBoost || 1;
    const count = Math.min(this.ambientStars.length, Math.floor(this.ambientStars.length * boost));
    const gTime = this.globalTime;
    ctx.fillStyle = '#fff5fc';
    for (let i = 0; i < count; i++) {
      const s = this.ambientStars[i];
      const tw = 0.42 + 0.58 * Math.sin(gTime * s.speed + s.phase);
      const x = s.x * this.w;
      const y = s.y * this.h;
      const a = tw * alphaScale;
      if (s.isFlare && pa) {
        const d = s.r * 10;
        ctx.globalAlpha = a * 0.7;
        ctx.drawImage(pa, 192, 0, 64, 64, x - d * 0.5, y - d * 0.5, d, d);
      } else if (s.isHeart && pa) {
        const d = s.r * 5.8;
        ctx.globalAlpha = a * 0.6;
        ctx.drawImage(pa, 0, 32, 32, 32, x - d * 0.5, y - d * 0.5, d, d);
      } else {
        ctx.globalAlpha = a * 0.78;
        ctx.fillRect(x, y, s.r * 1.6, s.r * 1.6);
      }
    }
    ctx.globalAlpha = 1;
  }

  renderOpeningTransition(ctx) {
    if (this.stageTime > 0.65 && this.drawBgCanvas) {
      const fade = Math.min(1, (this.stageTime - 0.65) / 0.55);
      ctx.globalAlpha = fade;
      ctx.drawImage(this.drawBgCanvas, 0, 0, this.w, this.h);
      ctx.globalAlpha = 1;
    }
    const pa = this.particleAtlas;
    if (!pa) return;
    ctx.globalAlpha = 0.9;
    for (const p of this.introSparks) {
      if (p.isHeart) ctx.drawImage(pa, 0, 32, 32, 32, p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r);
      else ctx.drawImage(pa, 192, 0, 64, 64, p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r);
    }
    ctx.globalAlpha = 1;
  }

  renderHeartDrawingStage(ctx) {
    if (this.drawBgCanvas) {
      ctx.drawImage(this.drawBgCanvas, 0, 0, this.w, this.h);
    }

    const prog = Math.min(1, this.stageTime / this.drawDuration);
    const inHold = this.stageTime > this.drawDuration;
    const pulse = inHold ? (1 + Math.sin((this.stageTime - this.drawDuration) * 6.5) * 0.022) : 1;

    if (this.heartRibbonCanvas) {
      ctx.save();
      ctx.translate(this.w * 0.5, this.h * 0.5);
      ctx.scale(pulse, pulse);
      ctx.drawImage(this.heartRibbonCanvas, -this.w * 0.5, -this.h * 0.5, this.w, this.h);
      ctx.restore();
    }

    const pa = this.particleAtlas;
    if (pa) {
      for (const sp of this.pencilSparks) {
        ctx.globalAlpha = sp.alpha;
        if (sp.isHeart) ctx.drawImage(pa, 0, 32, 32, 32, sp.x - sp.r * 0.5, sp.y - sp.r * 0.5, sp.r, sp.r);
        else ctx.drawImage(pa, 192, 0, 64, 64, sp.x - sp.r * 0.5, sp.y - sp.r * 0.5, sp.r, sp.r);
      }
      ctx.globalAlpha = 1;
    }

    const easeProg = prog < 0.5
      ? 2 * prog * prog
      : 1 - Math.pow(-2 * prog + 2, 2) / 2;
    const idx = Math.min(this.heartCurvePoints.length - 1, Math.floor(easeProg * (this.heartCurvePoints.length - 1)));
    const pt = this.heartCurvePoints[idx];
    const pencilAlpha = inHold ? Math.max(0, 1 - (this.stageTime - this.drawDuration) * 3.5) : 1;
    if (pt && pencilAlpha > 0.01) {
      this.drawStyledPencil(ctx, pt.x, pt.y, pencilAlpha);
    }
  }

  drawStyledPencil(ctx, tipX, tipY, alpha) {
    const theme = this.getTheme();
    const isMobile = this.w < 640;
    const sc = isMobile ? 0.78 : 1.05;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (this.particleAtlas) {
      const d = 64 * sc;
      ctx.drawImage(this.particleAtlas, 0, 0, 32, 32, tipX - d * 0.5, tipY - d * 0.5, d, d);
    }

    ctx.translate(tipX, tipY);
    ctx.rotate(0.44);
    ctx.scale(sc, sc);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -26);
    ctx.lineTo(10, -26);
    ctx.closePath();
    ctx.fillStyle = '#fff5fa';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = theme.drawTextDark;
    ctx.stroke();

    ctx.fillStyle = '#f2b880';
    ctx.fillRect(-10, -32, 20, 6);

    const barrelG = ctx.createLinearGradient(0, -138, 0, -32);
    barrelG.addColorStop(0, theme.pencilBody1);
    barrelG.addColorStop(0.55, theme.pencilBody2);
    barrelG.addColorStop(1, '#f3a183');
    ctx.fillStyle = barrelG;
    ctx.beginPath();
    ctx.roundRect(-10.5, -136, 21, 105, [10, 10, 3, 3]);
    ctx.fill();

    ctx.fillStyle = '#ffe1a8';
    ctx.fillRect(-10.5, -118, 21, 3.2);

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(-7, -130, 4.5, 92, 3);
    ctx.fill();

    this.drawMiniHeart(ctx, 0, -52, 8.5, '#ffffff', 0.92);
    ctx.restore();
  }

  renderBurstTransition(ctx) {
    const p = Math.min(1, this.stageTime / 1.45);
    if (p < 0.34 && this.drawBgCanvas) {
      ctx.globalAlpha = 1 - p / 0.34;
      ctx.drawImage(this.drawBgCanvas, 0, 0, this.w, this.h);
      ctx.globalAlpha = 1;
    } else {
      this.renderAmbientStars(ctx, Math.min(1, (p - 0.25) / 0.5));
    }

    if (p < 0.48 && this.heartRibbonCanvas) {
      const zp = p / 0.48;
      const sc = 1 + zp * 1.45;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - zp * 1.15);
      ctx.translate(this.w * 0.5, this.h * 0.5);
      ctx.scale(sc, sc);
      ctx.drawImage(this.heartRibbonCanvas, -this.w * 0.5, -this.h * 0.5, this.w, this.h);
      ctx.restore();
    }

    const pa = this.particleAtlas;
    if (pa) {
      for (const h of this.burstHearts) {
        if (h.alpha <= 0.01) continue;
        ctx.globalAlpha = h.alpha;
        if (h.isStar) ctx.drawImage(pa, 192, 0, 64, 64, h.x - h.size * 0.5, h.y - h.size * 0.5, h.size, h.size);
        else ctx.drawImage(pa, 0, 32, 32, 32, h.x - h.size * 0.5, h.y - h.size * 0.5, h.size, h.size);
      }
      ctx.globalAlpha = 1;
    }

    if (p > 0.55) {
      ctx.save();
      ctx.globalAlpha = (p - 0.55) / 0.45;
      this.renderWords3D(ctx);
      ctx.restore();
    }
  }

  project3D(x, y, z, fov, camDist, customYaw) {
    const useYaw = customYaw !== undefined ? customYaw : this.yaw;
    const cy = Math.cos(useYaw);
    const sy = Math.sin(useYaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);

    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;

    const depth = camDist - z2;
    if (depth < 45) return null;
    const scale = fov / depth;
    return {
      sx: this.w * 0.5 + x1 * scale,
      sy: this.h * 0.48 + y2 * scale,
      scale,
      z: z2,
    };
  }

  renderCosmosStage(ctx) {
    this.updateBgParallax(-Math.sin(this.yaw) * 14, -this.pitch * 18);
    this.renderAmbientStars(ctx, 1);

    if (this.config.roamMode === 'warp') {
      this.renderWarpStreaks(ctx);
    }

    this.renderAtmosphereLayer(ctx);

    const showCenterHeart = this.config.roamMode !== 'free' && this.gatherProgress < 0.85;
    if (showCenterHeart) {
      ctx.save();
      ctx.globalAlpha = 1 - this.gatherProgress;
      this.renderParticleHeartAndRings(ctx);
      ctx.restore();
    }

    this.renderWords3D(ctx);

    const pa = this.particleAtlas;
    if (this.gatherTrails.length > 0) {
      ctx.save();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(255, 232, 214, 0.72)';
      for (const gt of this.gatherTrails) {
        const t = Math.min(1, gt.life / gt.dur);
        const ease = 1 - Math.pow(1 - t, 3);
        const cx = gt.x + (gt.tx - gt.x) * ease;
        const cy = gt.y + (gt.ty - gt.y) * ease;
        const px = gt.x + (gt.tx - gt.x) * Math.max(0, ease - 0.14);
        const py = gt.y + (gt.ty - gt.y) * Math.max(0, ease - 0.14);
        const a = Math.sin(t * Math.PI);
        ctx.globalAlpha = a * 0.82;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        if (pa) ctx.drawImage(pa, 192, 0, 64, 64, cx - 8, cy - 8, 16, 16);
      }
      ctx.restore();
    }

    this.renderHeartFireworks(ctx);
    if (pa && this.heartTapSparks.length) {
      for (const sp of this.heartTapSparks) {
        ctx.globalAlpha = sp.alpha;
        if (sp.isHeart) ctx.drawImage(pa, 0, 32, 32, 32, sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
        else ctx.drawImage(pa, 192, 0, 64, 64, sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
      }
      ctx.globalAlpha = 1;
    }

    if (this.caughtAlpha > 0.01 && this.caughtText) {
      this.renderCaughtBlessingCard(ctx);
    }
  }

  renderWarpStreaks(ctx) {
    const cx = this.w * 0.5;
    const cy = this.h * 0.48;
    const maxR = Math.hypot(this.w, this.h) * 0.62;
    const theme = this.getTheme();

    ctx.save();
    ctx.strokeStyle = theme.wordColors[0];
    ctx.lineWidth = 1.25;
    for (const ws of this.warpStreaks) {
      const r1 = ws.dist * maxR;
      const r0 = Math.max(0, r1 - ws.len * (0.4 + ws.dist * 1.4));
      const cos = Math.cos(ws.angle);
      const sin = Math.sin(ws.angle);
      ctx.globalAlpha = ws.alpha * Math.min(0.75, ws.dist * 2.0);
      ctx.beginPath();
      ctx.moveTo(cx + cos * r0, cy + sin * r0);
      ctx.lineTo(cx + cos * r1, cy + sin * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderAtmosphereLayer(ctx) {
    const atmo = this.config.atmosphere || 'meteor';
    const boost = this.config.particleBoost || 1;
    const pa = this.particleAtlas;

    if (atmo === 'snow') {
      const n = Math.min(this.snowflakes.length, Math.floor(this.snowflakes.length * boost));
      ctx.save();
      ctx.strokeStyle = '#eef8ff';
      ctx.fillStyle = '#eef8ff';
      ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const sf = this.snowflakes[i];
        const x = sf.x * this.w;
        const y = sf.y * this.h;
        ctx.globalAlpha = sf.alpha;
        if (sf.crystal) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(sf.rot);
          ctx.beginPath();
          ctx.moveTo(-sf.r, 0); ctx.lineTo(sf.r, 0);
          ctx.moveTo(-sf.r * 0.5, -sf.r * 0.86); ctx.lineTo(sf.r * 0.5, sf.r * 0.86);
          ctx.moveTo(-sf.r * 0.5, sf.r * 0.86); ctx.lineTo(sf.r * 0.5, -sf.r * 0.86);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillRect(x, y, sf.r, sf.r);
        }
      }
      ctx.restore();
    } else if (atmo === 'meteor') {
      if (pa) {
        const n = Math.min(this.fireflies.length, Math.floor(this.fireflies.length * boost));
        for (let i = 0; i < n; i++) {
          const ff = this.fireflies[i];
          const pulse = 0.4 + 0.6 * Math.sin(this.globalTime * 2.1 + ff.phase);
          ctx.globalAlpha = 0.58 * pulse;
          const d = ff.r * 2.0;
          ctx.drawImage(pa, 256, 0, 64, 64, ff.x * this.w - d * 0.5, ff.y * this.h - d * 0.5, d, d);
        }
        ctx.globalAlpha = 1;
      }
      if (this.meteors.length) {
        ctx.save();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#fff5e4';
        for (const m of this.meteors) {
          const p = m.life / m.maxLife;
          const a = Math.sin(p * Math.PI);
          const mag = Math.hypot(m.vx, m.vy) || 1;
          const tx = m.x - (m.vx / mag) * m.len;
          const ty = m.y - (m.vy / mag) * m.len;
          ctx.globalAlpha = a * 0.78;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
          if (pa) ctx.drawImage(pa, 192, 0, 64, 64, m.x - 7, m.y - 7, 14, 14);
        }
        ctx.restore();
      }
    } else if (atmo === 'romantic' && pa) {
      for (let i = 0; i < 14; i++) {
        const x = ((i * 0.17 + this.globalTime * 0.008) % 1.1 - 0.05) * this.w;
        const y = ((i * 0.23 - this.globalTime * 0.014 + 10) % 1.1 - 0.05) * this.h;
        const pulse = 0.25 + 0.32 * Math.sin(this.globalTime * 1.4 + i);
        const d = 12 + (i % 4) * 5;
        ctx.globalAlpha = pulse * 0.6;
        ctx.drawImage(pa, 0, 32, 32, 32, x - d * 0.5, y - d * 0.5, d, d);
      }
      ctx.globalAlpha = 1;
    }
  }

  renderParticleHeartAndRings(ctx) {
    const theme = this.getTheme();
    const pa = this.particleAtlas;
    if (!pa) return;

    const isMobile = this.w < 640;
    const fov = isMobile ? Math.min(this.w, this.h) * 1.06 : Math.min(this.w, this.h) * 0.88;
    const camDist = isMobile ? 790 : 720;
    const beat = 1 + Math.sin(this.globalTime * 2.3) * 0.026;
    const halfW = this.w * 0.5;
    const halfH = this.h * 0.48;

    // 1. Update hit-test screen center + faint glass aura circle
    const centerScale = fov / camDist;
    const auraR = 235 * centerScale * beat;
    this.heartCenterScreen = { sx: halfW, sy: halfH, radius: auraR * 0.88 };
    ctx.strokeStyle = theme.accentBorder.replace('0.65', '0.15').replace('0.68', '0.15');
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(halfW, halfH, auraR * 1.14, 0, Math.PI * 2);
    ctx.stroke();

    // Standard hardware-accelerated 'source-over' single-atlas blitting (zero TBDR readback stalls!)
    const cyFull = Math.cos(this.yaw);
    const syFull = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);

    // 2. Render 3 sweeping tilted orbital rings
    for (let rIdx = 0; rIdx < this.orbitRings.length; rIdx++) {
      const ring = this.orbitRings[rIdx];
      const rotOff = this.globalTime * ring.speed;
      const ctxTiltX = Math.cos(ring.tiltX);
      const stxTiltX = Math.sin(ring.tiltX);
      const ctxTiltZ = Math.cos(ring.tiltZ);
      const stxTiltZ = Math.sin(ring.tiltZ);

      ctx.beginPath();
      let started = false;
      for (let s = 0; s <= 48; s++) {
        const a = (s / 48) * Math.PI * 2;
        const rx = Math.cos(a) * ring.rx;
        const rz = Math.sin(a) * ring.rz;
        const y1 = -rz * stxTiltX;
        const z1 = rz * ctxTiltX;
        const x2 = rx * ctxTiltZ - y1 * stxTiltZ;
        const y2 = rx * stxTiltZ + y1 * ctxTiltZ;

        const rx1 = x2 * cyFull - z1 * syFull;
        const rz1 = x2 * syFull + z1 * cyFull;
        const ry2 = y2 * cp - rz1 * sp;
        const rz2 = y2 * sp + rz1 * cp;
        const depth = camDist - rz2;
        if (depth < 45) { started = false; continue; }
        const sc = fov / depth;
        const px = halfW + rx1 * sc;
        const py = halfH + ry2 * sc;
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = theme.ringColor;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      const pts = ring.pts;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const a = pt.angle + rotOff;
        const rx = Math.cos(a) * (ring.rx + pt.rJitter);
        const ry = pt.yJitter;
        const rz = Math.sin(a) * (ring.rz + pt.rJitter);
        const y1 = ry * ctxTiltX - rz * stxTiltX;
        const z1 = ry * stxTiltX + rz * ctxTiltX;
        const x2 = rx * ctxTiltZ - y1 * stxTiltZ;
        const y2 = rx * stxTiltZ + y1 * ctxTiltZ;

        const rx1 = x2 * cyFull - z1 * syFull;
        const rz1 = x2 * syFull + z1 * cyFull;
        const ry2 = y2 * cp - rz1 * sp;
        const rz2 = y2 * sp + rz1 * cp;
        const depth = camDist - rz2;
        if (depth < 45) continue;
        const sc = fov / depth;
        const d = pt.size * sc * 1.35;
        ctx.globalAlpha = pt.alpha * Math.min(0.92, sc);
        ctx.drawImage(pa, 160, 0, 32, 32, halfW + rx1 * sc - d * 0.5, halfH + ry2 * sc - d * 0.5, d, d);
      }

      if (rIdx < 2) {
        const ca = this.globalTime * (rIdx === 0 ? 0.85 : -0.65) + rIdx * 2.1;
        const rx = Math.cos(ca) * ring.rx;
        const rz = Math.sin(ca) * ring.rz;
        const y1 = -rz * stxTiltX;
        const z1 = rz * ctxTiltX;
        const x2 = rx * ctxTiltZ - y1 * stxTiltZ;
        const y2 = rx * stxTiltZ + y1 * ctxTiltZ;
        const pHead = this.project3D(x2, y2, z1, fov, camDist);
        if (pHead) {
          const d = 15 * pHead.scale;
          ctx.globalAlpha = 0.82;
          ctx.drawImage(pa, 192, 0, 64, 64, pHead.sx - d * 0.5, pHead.sy - d * 0.5, d, d);
        }
      }
    }

    // 3. Render 3D Luminous Pink Particle Heart (single atlas, vivid yet velvety, zero white glare!)
    const heartYaw = Math.sin(this.yaw) * 0.44;
    const cyH = Math.cos(heartYaw);
    const syH = Math.sin(heartYaw);
    const boost = this.config.particleBoost || 1;
    const pCount = Math.min(this.heartParticles3D.length, Math.floor(this.heartParticles3D.length * boost));
    const gTime = this.globalTime;

    for (let i = 0; i < pCount; i++) {
      const p = this.heartParticles3D[i];
      const px0 = p.x * beat;
      const py0 = p.y * beat;
      const pz0 = p.z * beat;

      const x1 = px0 * cyH - pz0 * syH;
      const z1 = px0 * syH + pz0 * cyH;
      const y2 = py0 * cp - z1 * sp;
      const z2 = py0 * sp + z1 * cp;
      const depth = camDist - z2;
      if (depth < 45) continue;

      const sc = fov / depth;
      const tw = 0.72 + 0.28 * Math.sin(gTime * p.twinkle + p.phase);
      const d = p.size * sc * 1.42;
      ctx.globalAlpha = Math.min(0.92, p.bright * tw);
      ctx.drawImage(pa, p.srcX, 0, 32, 32, halfW + x1 * sc - d * 0.5, halfH + y2 * sc - d * 0.5, d, d);
    }
    ctx.globalAlpha = 1;
  }

  renderWords3D(ctx) {
    const atlas = this.wordAtlas;
    if (!atlas) return;
    const rects = this.wordAtlasRects;
    const isMobile = this.w < 640;
    const fov = isMobile ? Math.min(this.w, this.h) * 0.94 : Math.min(this.w, this.h) * 0.80;
    const camDist = isMobile ? 840 : 720;
    const fontScale = (this.config.fontScale || 1.0) * (isMobile ? 0.88 : 1.0);
    const dimForCaught = this.caughtAlpha > 0.01 ? (1 - this.caughtAlpha * 0.62) : 1;

    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const halfW = this.w * 0.5;
    const halfH = this.h * 0.48;

    let count = 0;
    const pool = this._projectedPool;
    const words = this.words3D;
    const gp = this.gatherProgress;

    for (let i = 0; i < words.length; i++) {
      const wd = words[i];
      const x1 = wd.x * cy - wd.z * sy;
      const z1 = wd.x * sy + wd.z * cy;
      const y2 = wd.y * cp - z1 * sp;
      const z2 = wd.y * sp + z1 * cp;
      const depth = camDist - z2;
      const valid = depth >= 45;

      if (!valid && gp < 0.05) {
        wd.sScale = 0;
        continue;
      }

      const baseScale = valid ? fov / depth : 0.4;
      const baseSx = valid ? halfW + x1 * baseScale : halfW;
      const baseSy = valid ? halfH + y2 * baseScale : halfH;
      const baseZ = valid ? z2 : -500;

      let sx = baseSx;
      let syPos = baseSy;
      let fs = wd.sizeBase * baseScale * fontScale;
      let alpha = Math.max(0.18, Math.min(0.96, (baseScale - 0.26) * 1.22));

      if (gp > 0.005) {
        if (wd.inGather) {
          sx = baseSx + (wd.gx - baseSx) * gp;
          syPos = baseSy + (wd.gy - baseSy) * gp;
          const targetFs = wd.gSize * (this.config.fontScale || 1.0);
          fs = fs + (targetFs - fs) * gp;
          alpha = alpha + (0.98 - alpha) * gp;
        } else {
          alpha *= Math.max(0, 1 - gp * 1.35);
        }
      }

      if (alpha < 0.04 || fs < 7 || sx < -200 || sx > this.w + 200 || syPos < -70 || syPos > this.h + 70) {
        wd.sScale = 0;
        continue;
      }

      wd.sx = sx;
      wd.sy = syPos;
      wd.sScale = gp > 0.5 ? 1 : baseScale;

      const slot = pool[count++];
      slot.wd = wd;
      slot.sx = sx;
      slot.sy = syPos;
      slot.fs = fs;
      slot.alpha = alpha * dimForCaught;
      slot.z = wd.inGather && gp > 0.5 ? 100 : baseZ;
    }

    // Insertion sort on pre-allocated slice (zero allocations, near-O(n) on coherent 3D depths!)
    for (let i = 1; i < count; i++) {
      const cur = pool[i];
      let j = i - 1;
      while (j >= 0 && pool[j].z > cur.z) {
        pool[j + 1] = pool[j];
        j--;
      }
      pool[j + 1] = cur;
    }

    for (let i = 0; i < count; i++) {
      const item = pool[i];
      const r = rects.get(`${item.wd.text}|${item.wd.colorIdx}`);
      if (!r) continue;
      const ratio = item.fs / r.basePx;
      const dw = r.lw * ratio;
      const dh = r.lh * ratio;
      ctx.globalAlpha = item.alpha;
      ctx.drawImage(atlas, r.sx, r.sy, r.sw, r.sh, item.sx - dw * 0.5, item.sy - dh * 0.5, dw, dh);
    }
    ctx.globalAlpha = 1;
  }

  renderHeartFireworks(ctx) {
    if (!this.heartFireworks.length) return;
    const pa = this.particleAtlas;
    ctx.save();
    ctx.lineCap = 'round';

    for (const fw of this.heartFireworks) {
      const p = Math.min(1, fw.age / fw.duration);
      const expand = 1 - Math.pow(1 - Math.min(1, p * 2.15), 3);
      const fade = p < 0.58 ? 1 : Math.max(0, 1 - (p - 0.58) / 0.42);
      const gravityY = p * p * 22;

      if (p < 0.7 && pa) {
        const d = (24 - p * 14);
        ctx.globalAlpha = Math.max(0, 1 - p * 1.4);
        ctx.drawImage(pa, 192, 0, 64, 64, fw.cx - d * 0.5, fw.cy - d * 0.5, d, d);
      }

      for (const pt of fw.particles) {
        const curScale = 0.20 + expand * 1.05;
        const tailScale = Math.max(0.08, curScale - pt.trail * (1 - p * 0.65));
        const x1 = fw.cx + pt.dx * curScale;
        const y1 = fw.cy + pt.dy * curScale + gravityY;
        const x0 = fw.cx + pt.dx * tailScale;
        const y0 = fw.cy + pt.dy * tailScale + gravityY * 0.82;

        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = fade * 0.88;
        ctx.lineWidth = Math.max(0.9, pt.size * 0.65 * (1 - p * 0.35));
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        if (pt.star && fade > 0.25 && pa) {
          const d = pt.size * 4.5;
          ctx.globalAlpha = fade * 0.88;
          ctx.drawImage(pa, 192, 0, 64, 64, x1 - d * 0.5, y1 - d * 0.5, d, d);
        }
      }
    }
    ctx.restore();
  }

  renderCaughtBlessingCard(ctx) {
    const a = this.caughtAlpha;
    const cx = this.w * 0.5;
    const cy = this.h * 0.44;
    const isMobile = this.w < 640;

    ctx.save();
    ctx.fillStyle = `rgba(8, 4, 18, ${0.38 * a})`;
    ctx.fillRect(0, 0, this.w, this.h);

    const fontSize = isMobile
      ? Math.min(34, Math.max(22, (this.w * 0.68) / Math.max(4, this.caughtText.length)))
      : Math.min(48, Math.max(32, 320 / Math.max(4, this.caughtText.length)));
    ctx.font = `700 ${fontSize}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    const tw = ctx.measureText(this.caughtText).width;
    const padX = isMobile ? 28 : 42;
    const padY = isMobile ? 18 : 24;
    const bw = Math.min(this.w - 32, tw + padX * 2);
    const bh = fontSize + padY * 2;
    const sc = 0.88 + a * 0.12;

    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.globalAlpha = a;

    const halo = ctx.createRadialGradient(0, 0, bh * 0.2, 0, 0, bw * 0.78);
    halo.addColorStop(0, 'rgba(255, 206, 148, 0.28)');
    halo.addColorStop(0.55, 'rgba(230, 148, 178, 0.10)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, bw * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(20, 14, 30, 0.72)';
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 214, 148, 0.55)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffefca';
    ctx.fillText(this.caughtText, 0, 2);
    ctx.shadowBlur = 0;

    if (this.particleAtlas) {
      const tw1 = 0.75 + 0.25 * Math.sin(this.globalTime * 5);
      const tw2 = 0.75 + 0.25 * Math.cos(this.globalTime * 4.2);
      const d1 = 22 * tw1;
      const d2 = 24 * tw2;
      ctx.drawImage(this.particleAtlas, 192, 0, 64, 64, -bw * 0.16 - d1 * 0.5, -bh * 0.5 - d1 * 0.5, d1, d1);
      ctx.drawImage(this.particleAtlas, 192, 0, 64, 64, -d2 * 0.5, bh * 0.5 + 24 - d2 * 0.5, d2, d2);
    }

    ctx.restore();
  }
}
