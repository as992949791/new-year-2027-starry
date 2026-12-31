/* Main 60fps 3D Cosmic Blessing Engine + Heart Drawing + Particle Heart + Fireworks */
class StarryEngine {
  constructor(canvas, config, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.config = config;
    this.cb = callbacks || {};

    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.stage = 'intro'; // 'intro' | 'opening' | 'drawing' | 'burst' | 'cosmos'
    this.stageTime = 0;
    this.globalTime = 0;
    this.paused = false;

    this.nebulaCanvas = null;
    this.drawBgCanvas = null;
    this.heartRibbonCanvas = null;

    // Interactive camera / rotation
    this.yaw = 0;
    this.pitch = 0;
    this.velYaw = 0;
    this.velPitch = 0;
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.dragging = false;

    // Gesture & showcase states
    this.gestureActive = false;
    this.gatherMode = false; // Fist -> gather words into typography heart
    this.gatherProgress = 0; // 0 = 3D scattered, 1 = gathered heart
    this.caughtText = null;  // Pinch -> showcase single blessing card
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
    this.initAllSystems();
    this._lastTs = performance.now();
    this._raf = requestAnimationFrame((ts) => this.loop(ts));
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

  resize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';

    this.rebuildBackdropCaches();
    this.rebuildGatherTargets();
  }

  rebuildBackdropCaches() {
    const scaleW = Math.min(this.w * 1.15, 1600);
    const scaleH = Math.min(this.h * 1.15, 1200);
    this.nebulaCanvas = Backgrounds.buildNebulaCanvas(scaleW, scaleH, this.getTheme());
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
    const n = this.w < 600 ? 80 : 140;
    for (let i = 0; i < n; i++) {
      this.ambientStars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.55 + Math.random() * 1.15,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 2.2,
        isHeart: Math.random() < 0.18,
        isFlare: Math.random() < 0.04,
      });
    }
  }

  initWords3D() {
    const phrases = this.getPhrases();
    const isMobile = this.w < 640;
    const baseCount = isMobile ? 64 : 96;
    const count = Math.round(baseCount * (this.config.density || 1.0));
    const theme = this.getTheme();

    this.words3D = [];
    for (let i = 0; i < count; i++) {
      const text = phrases[i % phrases.length];
      // Spherical shell distribution in 3D space
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const radius = 260 + Math.random() * 540;
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.cos(phi) * 0.82;
      const z = radius * Math.sin(phi) * Math.sin(theta);

      // Orbit & vortex angles
      const orbitR = 320 + Math.random() * 440;
      const orbitAngle = Math.random() * Math.PI * 2;
      const orbitY = (Math.random() - 0.5) * 580;

      this.words3D.push({
        text,
        x, y, z,
        bx: x, by: y, bz: z,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 5,
        vz: 14 + Math.random() * 22,
        orbitR,
        orbitAngle,
        orbitSpeed: (0.08 + Math.random() * 0.14) * (Math.random() < 0.5 ? 1 : -1),
        orbitY,
        vortexArm: i % 3,
        vortexDist: 160 + (i / count) * 580,
        vortexAngle: (i / count) * Math.PI * 6 + (i % 3) * ((Math.PI * 2) / 3),
        colorIdx: i % theme.wordColors.length,
        sizeBase: 14 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        // Current rendered screen coords (for tap hit-testing!)
        sx: -999,
        sy: -999,
        sScale: 0,
        // Gather heart target (screen normalized)
        gx: 0,
        gy: 0,
        gSize: 16,
        inGather: false,
      });
    }
    this.rebuildGatherTargets();
  }

  /* Neat horizontal rows shaped into a giant typography heart (exact match to f_028!) */
  rebuildGatherTargets() {
    if (!this.words3D.length) return;
    const isMobile = this.w < 640;
    // Rows defining the symmetric heart silhouette matching f_028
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

    // Place shorter <=5-char phrases into 3-4 item rows and longer phrases into roomy 1-2 item rows so words NEVER touch on 375px-390px mobile!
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

  /* Volumetric 3D glowing particle heart (1:1 match to reference glowing pink stardust heart!) */
  initParticleHeart3D() {
    this.heartParticles3D = [];
    const isMobile = this.w < 640;
    const count = isMobile ? 2600 : 3400;
    const scale = 12.6;

    for (let i = 0; i < count; i++) {
      const t = Math.random() * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));

      // Plump luminous shell: 86% concentrated around a richly feathered outer rim band, 14% subtle airy core dust
      const rMode = Math.random();
      const isRim = rMode < 0.86;
      const fill = isRim
        ? (0.78 + Math.pow(Math.random(), 0.72) * 0.27)
        : (0.16 + Math.pow(Math.random(), 0.6) * 0.62);
      const thickness = isRim ? (42 + (1 - Math.abs(fill - 0.92) * 3) * 28) : 52;
      const zSpread = (Math.random() - 0.5) * Math.max(22, thickness * 1.45);
      const jitter = isRim ? (Math.random() - 0.5) * 12.5 : (Math.random() - 0.5) * 16;

      this.heartParticles3D.push({
        x: hx * scale * fill + jitter,
        y: hy * scale * fill + jitter,
        z: zSpread,
        size: isRim ? (0.55 + Math.random() * 1.15) : (0.45 + Math.random() * 0.78),
        bright: isRim ? (0.28 + Math.random() * 0.30) : (0.10 + Math.random() * 0.18),
        colorIdx: Math.floor(Math.random() * 5),
        phase: Math.random() * Math.PI * 2,
        twinkle: 1.4 + Math.random() * 3.0,
      });
    }
  }

  /* 3 sweeping tilted Saturn-like glittering orbital starlight rings around the 3D particle heart */
  initOrbitRings() {
    this.orbitRings = [
      { rx: 350, rz: 132, tiltX: 0.42, tiltZ: -0.26, speed: 0.26, pts: [] },
      { rx: 315, rz: 125, tiltX: -0.34, tiltZ: 0.42, speed: -0.20, pts: [] },
      { rx: 390, rz: 110, tiltX: 0.22, tiltZ: 0.16, speed: 0.14, pts: [] },
    ];
    const ptsPerRing = this.w < 640 ? 220 : 300;
    this.orbitRings.forEach((ring) => {
      for (let i = 0; i < ptsPerRing; i++) {
        ring.pts.push({
          angle: (i / ptsPerRing) * Math.PI * 2 + (Math.random() - 0.5) * 0.05,
          rJitter: (Math.random() - 0.5) * 7,
          yJitter: (Math.random() - 0.5) * 5,
          size: 0.55 + Math.random() * 0.95,
          alpha: 0.28 + Math.random() * 0.36,
        });
      }
    });
  }

  initWarpStreaks() {
    this.warpStreaks = [];
    const n = this.w < 640 ? 95 : 165;
    for (let i = 0; i < n; i++) {
      this.warpStreaks.push({
        angle: Math.random() * Math.PI * 2,
        dist: 0.05 + Math.random() * 0.95,
        speed: 0.35 + Math.random() * 0.95,
        len: 14 + Math.random() * 38,
        alpha: 0.25 + Math.random() * 0.65,
      });
    }
  }

  initSnowflakes() {
    this.snowflakes = [];
    const n = this.w < 640 ? 85 : 140;
    for (let i = 0; i < n; i++) {
      this.snowflakes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.8 + Math.random() * 4.5,
        speedY: 0.03 + Math.random() * 0.075,
        swayAmp: 0.015 + Math.random() * 0.03,
        swayPhase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        rotSpd: (Math.random() - 0.5) * 1.2,
        crystal: Math.random() < 0.45,
        alpha: 0.35 + Math.random() * 0.55,
      });
    }
  }

  initFireflies() {
    this.fireflies = [];
    const n = this.w < 640 ? 28 : 48;
    for (let i = 0; i < n; i++) {
      this.fireflies.push({
        x: Math.random(),
        y: Math.random(),
        r: 2.0 + Math.random() * 4.2,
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
    for (let i = 0; i < 68; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.6;
      const spd = 70 + Math.random() * 210;
      this.introSparks.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        tx: targetX + (Math.random() - 0.5) * 12,
        ty: targetY + (Math.random() - 0.5) * 12,
        r: 1.8 + Math.random() * 3.8,
        isHeart: Math.random() < 0.35,
        color: Math.random() < 0.5 ? '#ffb5d8' : (Math.random() < 0.6 ? '#ffe29a' : '#ffffff'),
        phase: Math.random() * Math.PI * 2,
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

    // Offscreen ribbon canvas at logical size * dpr for ultra-crisp Chinese text
    this.heartRibbonCanvas = document.createElement('canvas');
    this.heartRibbonCanvas.width = Math.floor(this.w * this.dpr);
    this.heartRibbonCanvas.height = Math.floor(this.h * this.dpr);

    const isMobile = this.w < 640;
    const cx = this.w * 0.5;
    const cy = this.h * (isMobile ? 0.48 : 0.49);
    // Heart unit span: x in [-16, 16] (32 units), y in [-12, 17] (29 units)
    const maxScaleX = (this.w * (isMobile ? 0.78 : 0.46)) / 32;
    const maxScaleY = (this.h * (isMobile ? 0.50 : 0.66)) / 29;
    const scale = Math.min(maxScaleX, maxScaleY);

    // Sample parametric heart by UNIFORM EUCLIDEAN ARC-LENGTH so pencil speed, ribbon thickness, and hero phrases are 100% evenly spaced!
    const denseN = 1200;
    const rawPts = [];
    const cumLen = [0];
    for (let i = 0; i <= denseN; i++) {
      const t = Math.PI + (i / denseN) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const x = cx + hx * scale;
      const y = cy + hy * scale;
      rawPts.push({ x, y });
      if (i > 0) {
        const d = Math.hypot(x - rawPts[i - 1].x, y - rawPts[i - 1].y);
        cumLen.push(cumLen[i - 1] + d);
      }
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

    // Precompute lush continuous background text ribbon + evenly spaced non-overlapping bold hero phrases (1:1 match to f_009!)
    const phrases = this.getPhrases();
    this.heartRibbonStamps = [];
    const baseHeroSz = isMobile ? Math.max(13.5, scale * 1.48) : Math.max(18, scale * 1.42);
    const baseSubSz = baseHeroSz * 0.62;
    const heroInterval = isMobile ? 19 : 16;

    for (let i = 0; i <= steps; i++) {
      const pt = this.heartCurvePoints[i];
      // Layer 1: Dense velvety rose-text ribbon band (2 slightly offset stamps per step)
      for (let m = 0; m < 2; m++) {
        const seed = i * 11 + m * 5;
        const sIdx = seed % phrases.length;
        const spread = scale * 1.85;
        const ox = Math.sin(seed * 1.7) * spread;
        const oy = Math.cos(seed * 2.3) * spread * 0.85;
        this.heartRibbonStamps.push({
          step: i,
          hero: false,
          text: phrases[sIdx],
          x: pt.x + ox,
          y: pt.y + oy,
          size: baseSubSz * (0.82 + (seed % 7) * 0.035),
          rot: Math.sin(seed * 1.3) * 0.12,
        });
      }
      // Layer 2: Crisp bold white-outlined hero blessings at uniform arc-length intervals (never crowding the cleft or cusp!)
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

    // Stamp background layer first, then hero layer for steps > lastStampIdx && <= targetStep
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
          rctx.shadowBlur = 12;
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

    // 6 symmetrical radial flower clusters matching b2_heart_to_3d.jpg!
    const cx = this.w * 0.5;
    const cy = this.h * 0.5;
    const rad = Math.min(this.w, this.h) * 0.22;
    for (let c = 0; c < 6; c++) {
      const baseAng = (c * Math.PI * 2) / 6 - Math.PI / 6;
      const bx = cx + Math.cos(baseAng) * rad;
      const by = cy + Math.sin(baseAng) * rad;
      for (let k = 0; k < 14; k++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 195;
        this.burstHearts.push({
          x: bx,
          y: by,
          vx: Math.cos(a) * spd + Math.cos(baseAng) * 110,
          vy: Math.sin(a) * spd + Math.sin(baseAng) * 110,
          size: 5 + Math.random() * 11,
          color: k % 3 === 0 ? '#fff5dc' : (k % 2 === 0 ? '#ff9ccc' : '#ffd5ea'),
          isStar: k % 4 === 0,
          alpha: 1,
          decay: 0.55 + Math.random() * 0.35,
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

  /* Gesture & interactive triggers */
  setGatherHeart(active) {
    if (this.stage !== 'cosmos') return;
    if (active && !this.gatherMode) {
      this.caughtText = null;
      this.gatherTrails = [];
      // Spawn glowing comet trails converging into heart (matching f_027!)
      for (let i = 0; i < 42; i++) {
        this.gatherTrails.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          tx: this.w * (0.28 + Math.random() * 0.44),
          ty: this.h * (0.24 + Math.random() * 0.52),
          life: 0,
          dur: 0.55 + Math.random() * 0.4,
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
    const total = isMobile ? 160 : 230;
    for (let i = 0; i < total; i++) {
      const t = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.06;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const spdMult = 0.86 + Math.random() * 0.30;
      particles.push({
        dx: hx * scale * spdMult,
        dy: hy * scale * spdMult,
        color: theme.fireworkColors[i % theme.fireworkColors.length],
        size: 1.4 + Math.random() * 2.4,
        star: i % 9 === 0,
        trail: 0.14 + Math.random() * 0.16,
      });
    }
    this.heartFireworks.push({
      cx, cy,
      age: 0,
      duration: 2.35,
      particles,
    });
  }

  hitTestCenterHeart(px, py) {
    if (this.stage !== 'cosmos' || this.config.roamMode === 'free' || this.gatherMode || this.caughtText) {
      return false;
    }
    const { sx, sy, radius } = this.heartCenterScreen;
    return Math.hypot(px - sx, py - sy) <= Math.max(85, radius * 1.08);
  }

  pulseHeartTapBurst() {
    const { sx, sy } = this.heartCenterScreen;
    const theme = this.getTheme();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 75 + Math.random() * 190;
      this.heartTapSparks.push({
        x: sx,
        y: sy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 4 + Math.random() * 7,
        isHeart: i % 2 === 0,
        color: theme.fireworkColors[i % theme.fireworkColors.length],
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
    if (rebuildBg) this.rebuildBackdropCaches();
    if (rebuildWords) this.initWords3D();
    if (replayDraw) {
      this.startHeartDrawing();
    }
  }

  /* ===========================================================
     MAIN RENDER LOOP
     =========================================================== */

  loop(ts) {
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
    this._lastTs = ts;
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
      // Animate burst sparks funneling toward bottom pencil start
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
        for (let k = 0; k < 2; k++) {
          this.pencilSparks.push({
            x: pt.x + (Math.random() - 0.5) * 14,
            y: pt.y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 55,
            vy: -15 - Math.random() * 55,
            r: 2 + Math.random() * 3.5,
            alpha: 1,
            isHeart: Math.random() < 0.4,
            color: Math.random() < 0.5 ? '#ff75b2' : '#ffd875',
          });
        }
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
      // Camera inertia + gentle auto rotation
      if (!this.dragging) {
        this.yaw += this.velYaw * dt;
        this.pitch += this.velPitch * dt;
        this.velYaw *= Math.pow(0.08, dt);
        this.velPitch *= Math.pow(0.08, dt);
        if (this.config.autoRotate && !this.gatherMode && !this.caughtText) {
          this.yaw += 0.14 * spd * dt;
        }
        // Gently ease pitch toward pleasant angle
        this.pitch += (0 - this.pitch) * Math.min(1, dt * 0.45);
      }
      this.pitch = Math.max(-0.68, Math.min(0.68, this.pitch));

      // Smooth gather heart morphing
      const gTarget = this.gatherMode ? 1 : 0;
      this.gatherProgress += (gTarget - this.gatherProgress) * Math.min(1, rawDt * 4.5);

      if (this.caughtText) {
        this.caughtAlpha = Math.min(1, this.caughtAlpha + rawDt * 5.2);
      } else {
        this.caughtAlpha = Math.max(0, this.caughtAlpha - rawDt * 5.5);
      }

      // Update words motion per roaming mode
      const mode = this.config.roamMode || 'free';
      for (const wd of this.words3D) {
        if (mode === 'free') {
          wd.z += wd.vz * spd * dt;
          wd.x += Math.sin(this.globalTime * 0.35 + wd.phase) * 7 * dt;
          wd.y += Math.cos(this.globalTime * 0.28 + wd.phase) * 5 * dt;
          if (wd.z > 620) {
            wd.z = -560;
            wd.x = (Math.random() - 0.5) * 920;
            wd.y = (Math.random() - 0.5) * 680;
          }
        } else if (mode === 'orbit') {
          wd.orbitAngle += wd.orbitSpeed * spd * dt;
          const tx = Math.cos(wd.orbitAngle) * wd.orbitR;
          const tz = Math.sin(wd.orbitAngle) * wd.orbitR;
          const ty = wd.orbitY + Math.sin(this.globalTime * 0.6 + wd.phase) * 22;
          wd.x += (tx - wd.x) * Math.min(1, dt * 2.5);
          wd.y += (ty - wd.y) * Math.min(1, dt * 2.5);
          wd.z += (tz - wd.z) * Math.min(1, dt * 2.5);
        } else if (mode === 'warp') {
          wd.z += (wd.vz * 3.1 + 75) * spd * dt;
          if (wd.z > 640) {
            wd.z = -620;
            const ang = Math.random() * Math.PI * 2;
            const rr = 190 + Math.random() * 440;
            wd.x = Math.cos(ang) * rr;
            wd.y = Math.sin(ang) * rr * 0.78;
          }
        } else if (mode === 'vortex') {
          wd.vortexAngle += (0.45 + 140 / (wd.vortexDist + 80)) * spd * dt;
          const tx = Math.cos(wd.vortexAngle) * wd.vortexDist;
          const tz = Math.sin(wd.vortexAngle) * wd.vortexDist;
          const ty = Math.sin(wd.vortexAngle * 1.5 + wd.phase) * 165;
          wd.x += (tx - wd.x) * Math.min(1, dt * 2.8);
          wd.y += (ty - wd.y) * Math.min(1, dt * 2.8);
          wd.z += (tz - wd.z) * Math.min(1, dt * 2.8);
        }
      }

      // Warp streaks
      if (mode === 'warp') {
        for (const ws of this.warpStreaks) {
          ws.dist += ws.speed * spd * dt;
          if (ws.dist > 1.25) {
            ws.dist = 0.04 + Math.random() * 0.14;
            ws.angle = Math.random() * Math.PI * 2;
          }
        }
      }

      // Atmosphere particles
      const atmo = this.config.atmosphere || 'meteor';
      if (atmo === 'snow') {
        for (const sf of this.snowflakes) {
          sf.y += sf.speedY * spd * dt;
          sf.x += Math.sin(this.globalTime * 0.9 + sf.swayPhase) * sf.swayAmp * dt;
          sf.rot += sf.rotSpd * dt;
          if (sf.y > 1.05) { sf.y = -0.05; sf.x = Math.random(); }
        }
      } else if (atmo === 'meteor') {
        for (const ff of this.fireflies) {
          ff.x += (ff.vx + Math.sin(this.globalTime + ff.phase) * 0.008) * dt;
          ff.y += ff.vy * dt;
          if (ff.y < -0.05) { ff.y = 1.05; ff.x = Math.random(); }
          if (ff.x < -0.05) ff.x = 1.05;
          if (ff.x > 1.05) ff.x = -0.05;
        }
        // Spawn crisp diagonal shooting stars
        if (Math.random() < dt * 1.45 * (this.config.particleBoost || 1)) {
          this.meteors.push({
            x: (0.15 + Math.random() * 0.95) * this.w,
            y: Math.random() * this.h * 0.48,
            vx: -(360 + Math.random() * 320),
            vy: 150 + Math.random() * 190,
            len: 55 + Math.random() * 95,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.55,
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

      // Gather comet trails
      for (let i = this.gatherTrails.length - 1; i >= 0; i--) {
        const gt = this.gatherTrails[i];
        gt.life += rawDt;
        if (gt.life >= gt.dur) this.gatherTrails.splice(i, 1);
      }

      // Heart fireworks
      for (let i = this.heartFireworks.length - 1; i >= 0; i--) {
        const fw = this.heartFireworks[i];
        fw.age += rawDt;
        if (fw.age >= fw.duration) this.heartFireworks.splice(i, 1);
      }

      // Heart tap sparkle burst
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
     RENDERERS
     =========================================================== */

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.stage === 'intro' || this.stage === 'opening') {
      this.renderNebulaBackdrop(ctx, 0, 0);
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

    ctx.restore();
  }

  renderNebulaBackdrop(ctx, offsetX, offsetY) {
    if (!this.nebulaCanvas) return;
    const pad = 42;
    const ox = Math.max(-pad, Math.min(pad, offsetX));
    const oy = Math.max(-pad, Math.min(pad, offsetY));
    ctx.drawImage(this.nebulaCanvas, -pad + ox, -pad + oy, this.w + pad * 2, this.h + pad * 2);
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
    const theme = this.getTheme();
    const boost = this.config.particleBoost || 1;
    const count = Math.min(this.ambientStars.length, Math.floor(this.ambientStars.length * boost));
    for (let i = 0; i < count; i++) {
      const s = this.ambientStars[i];
      const tw = 0.42 + 0.58 * Math.sin(this.globalTime * s.speed + s.phase);
      const x = s.x * this.w;
      const y = s.y * this.h;
      const a = tw * alphaScale;
      if (s.isFlare) {
        Backgrounds.drawFourPointStar(ctx, x, y, s.r * 2.8, 'rgba(255,230,248,1)', a * 0.8);
      } else if (s.isHeart) {
        this.drawMiniHeart(ctx, x, y, s.r * 2.8, theme.accent, a * 0.65);
      } else {
        ctx.fillStyle = `rgba(255, 244, 252, ${a * 0.82})`;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  renderOpeningTransition(ctx) {
    // Smoothly fade in the draw background near the end of opening (0.72s -> 1.25s)
    if (this.stageTime > 0.65 && this.drawBgCanvas) {
      const fade = Math.min(1, (this.stageTime - 0.65) / 0.55);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.drawImage(this.drawBgCanvas, 0, 0, this.w, this.h);
      ctx.restore();
    }
    // Render golden-pink sparks funneling down to pencil tip
    for (const p of this.introSparks) {
      if (p.isHeart) {
        this.drawMiniHeart(ctx, p.x, p.y, p.r * 2.6, p.color, 0.92);
      } else {
        Backgrounds.drawFourPointStar(ctx, p.x, p.y, p.r * 1.9, p.color, 0.9);
      }
    }
  }

  renderHeartDrawingStage(ctx) {
    // 1. Background
    if (this.drawBgCanvas) {
      ctx.drawImage(this.drawBgCanvas, 0, 0, this.w, this.h);
    }

    // 2. Drawn heart text ribbon (with gentle pulse during hold phase)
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

    // 3. Pencil tip sparkles
    for (const sp of this.pencilSparks) {
      if (sp.isHeart) {
        this.drawMiniHeart(ctx, sp.x, sp.y, sp.r * 2.6, sp.color, sp.alpha);
      } else {
        Backgrounds.drawFourPointStar(ctx, sp.x, sp.y, sp.r * 1.6, sp.color, sp.alpha);
      }
    }

    // 4. Illustrated Pink-Gold Pencil tracing the curve (fades out gracefully on completion!)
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
    // Glowing aura right under pencil tip (exact match to f_006 & f_009!)
    const glow = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 38 * sc);
    glow.addColorStop(0, 'rgba(255, 118, 178, 0.78)');
    glow.addColorStop(0.45, 'rgba(255, 196, 146, 0.34)');
    glow.addColorStop(1, 'rgba(255, 118, 178, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 38 * sc, 0, Math.PI * 2);
    ctx.fill();

    // Tilted pencil pointing down-left to (tipX, tipY)
    ctx.translate(tipX, tipY);
    ctx.rotate(0.44);
    ctx.scale(sc, sc);

    // Triangular glowing white/magenta tip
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

    // Rose-gold collar band
    ctx.fillStyle = '#f2b880';
    ctx.fillRect(-10, -32, 20, 6);

    // Main cylindrical gradient barrel
    const barrelG = ctx.createLinearGradient(0, -138, 0, -32);
    barrelG.addColorStop(0, theme.pencilBody1);
    barrelG.addColorStop(0.55, theme.pencilBody2);
    barrelG.addColorStop(1, '#f3a183');
    ctx.fillStyle = barrelG;
    ctx.beginPath();
    ctx.roundRect(-10.5, -136, 21, 105, [10, 10, 3, 3]);
    ctx.fill();

    // Gold decorative ring near top eraser
    ctx.fillStyle = '#ffe1a8';
    ctx.fillRect(-10.5, -118, 21, 3.2);

    // Subtle specular highlight along left side
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(-7, -130, 4.5, 92, 3);
    ctx.fill();

    // Cute tiny white heart icon near bottom of barrel (exact match to f_006!)
    this.drawMiniHeart(ctx, 0, -52, 8.5, '#ffffff', 0.92);

    ctx.restore();
  }

  renderBurstTransition(ctx) {
    const p = Math.min(1, this.stageTime / 1.45);
    // 1. Crossfade from draw background to dark cosmic nebula
    if (p < 0.32 && this.drawBgCanvas) {
      ctx.drawImage(this.drawBgCanvas, 0, 0, this.w, this.h);
      ctx.fillStyle = `rgba(9, 5, 22, ${p / 0.32})`;
      ctx.fillRect(0, 0, this.w, this.h);
    } else {
      this.renderNebulaBackdrop(ctx, 0, 0);
      this.renderAmbientStars(ctx, Math.min(1, (p - 0.25) / 0.5));
    }

    // 2. Zooming/fading word-heart dissolving outward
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

    // 3. 6-cluster heart & star firework burst
    for (const h of this.burstHearts) {
      if (h.alpha <= 0.01) continue;
      if (h.isStar) {
        Backgrounds.drawFourPointStar(ctx, h.x, h.y, h.size * 0.9, h.color, h.alpha);
      } else {
        this.drawMiniHeart(ctx, h.x, h.y, h.size, h.color, h.alpha);
      }
    }

    // 4. Gently pre-fade 3D cosmic words in during final 0.45s
    if (p > 0.55) {
      ctx.save();
      ctx.globalAlpha = (p - 0.55) / 0.45;
      this.renderWords3D(ctx);
      ctx.restore();
    }
  }

  /* 3D Rotation + Perspective Projection helper */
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
    // 1. Parallax nebula sky
    this.renderNebulaBackdrop(ctx, -this.yaw * 14, -this.pitch * 18);
    this.renderAmbientStars(ctx, 1);

    // 2. Warp streaks if in 星海穿梭 mode
    if (this.config.roamMode === 'warp') {
      this.renderWarpStreaks(ctx);
    }

    // 3. Atmosphere effects (snow / meteors / fireflies / romantic bokeh)
    this.renderAtmosphereLayer(ctx);

    // 4. Central 3D Particle Heart + Saturn Orbital Rings (shown in 星河环绕 / 星海穿梭 / 星云旋涡!)
    const showCenterHeart = this.config.roamMode !== 'free' && this.gatherProgress < 0.85;
    if (showCenterHeart) {
      ctx.save();
      ctx.globalAlpha = 1 - this.gatherProgress;
      this.renderParticleHeartAndRings(ctx);
      ctx.restore();
    }

    // 5. 3D Floating Blessing Words (or morphed typography heart when gatherProgress > 0!)
    this.renderWords3D(ctx);

    // 6. Converging starlight trails during Fist-Gather transition (matching f_027!)
    if (this.gatherTrails.length > 0) {
      for (const gt of this.gatherTrails) {
        const t = Math.min(1, gt.life / gt.dur);
        const ease = 1 - Math.pow(1 - t, 3);
        const cx = gt.x + (gt.tx - gt.x) * ease;
        const cy = gt.y + (gt.ty - gt.y) * ease;
        const px = gt.x + (gt.tx - gt.x) * Math.max(0, ease - 0.14);
        const py = gt.y + (gt.ty - gt.y) * Math.max(0, ease - 0.14);
        const a = Math.sin(t * Math.PI);
        const lg = ctx.createLinearGradient(px, py, cx, cy);
        lg.addColorStop(0, 'rgba(255,220,245,0)');
        lg.addColorStop(1, `rgba(255,240,210,${a * 0.9})`);
        ctx.strokeStyle = lg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        Backgrounds.drawFourPointStar(ctx, cx, cy, 5.5, 'rgba(255,235,210,1)', a);
      }
    }

    // 7. Heart Fireworks & Tap Heart Sparkle Burst
    this.renderHeartFireworks(ctx);
    for (const sp of this.heartTapSparks) {
      if (sp.isHeart) this.drawMiniHeart(ctx, sp.x, sp.y, sp.size, sp.color, sp.alpha);
      else Backgrounds.drawFourPointStar(ctx, sp.x, sp.y, sp.size * 0.85, sp.color, sp.alpha);
    }

    // 8. Caught Blessing Showcase Card (matching f_033!)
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
    for (const ws of this.warpStreaks) {
      const r1 = ws.dist * maxR;
      const r0 = Math.max(0, r1 - ws.len * (0.4 + ws.dist * 1.4));
      const x0 = cx + Math.cos(ws.angle) * r0;
      const y0 = cy + Math.sin(ws.angle) * r0;
      const x1 = cx + Math.cos(ws.angle) * r1;
      const y1 = cy + Math.sin(ws.angle) * r1;
      const a = ws.alpha * Math.min(1, ws.dist * 2.5);
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, theme.wordColors[0]);
      ctx.globalAlpha = a * 0.72;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.1 + ws.dist * 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderAtmosphereLayer(ctx) {
    const atmo = this.config.atmosphere || 'meteor';
    const boost = this.config.particleBoost || 1;
    const theme = this.getTheme();

    if (atmo === 'snow') {
      const n = Math.min(this.snowflakes.length, Math.floor(this.snowflakes.length * boost));
      ctx.save();
      for (let i = 0; i < n; i++) {
        const sf = this.snowflakes[i];
        const x = sf.x * this.w;
        const y = sf.y * this.h;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(sf.rot);
        ctx.globalAlpha = sf.alpha;
        if (sf.crystal) {
          ctx.strokeStyle = '#eef8ff';
          ctx.lineWidth = 1.1;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.moveTo(-sf.r, 0);
            ctx.lineTo(sf.r, 0);
            ctx.stroke();
            ctx.rotate(Math.PI / 3);
          }
        } else {
          const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, sf.r * 1.4);
          sg.addColorStop(0, 'rgba(255,255,255,0.92)');
          sg.addColorStop(1, 'rgba(220,240,255,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(0, 0, sf.r * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (atmo === 'meteor') {
      // Warm glowing fireflies (soft, gentle luminance)
      const n = Math.min(this.fireflies.length, Math.floor(this.fireflies.length * boost));
      for (let i = 0; i < n; i++) {
        const ff = this.fireflies[i];
        const pulse = 0.4 + 0.6 * Math.sin(this.globalTime * 2.1 + ff.phase);
        const x = ff.x * this.w;
        const y = ff.y * this.h;
        const g = ctx.createRadialGradient(x, y, 0, x, y, ff.r * 2.3);
        g.addColorStop(0, `rgba(255, 236, 195, ${0.46 * pulse})`);
        g.addColorStop(0.45, `rgba(255, 190, 130, ${0.15 * pulse})`);
        g.addColorStop(1, 'rgba(255, 190, 130, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, ff.r * 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Diagonal shooting stars / meteors
      for (const m of this.meteors) {
        const p = m.life / m.maxLife;
        const a = Math.sin(p * Math.PI);
        const mag = Math.hypot(m.vx, m.vy) || 1;
        const tx = m.x - (m.vx / mag) * m.len;
        const ty = m.y - (m.vy / mag) * m.len;
        const mg = ctx.createLinearGradient(tx, ty, m.x, m.y);
        mg.addColorStop(0, 'rgba(255, 242, 224, 0)');
        mg.addColorStop(1, `rgba(255, 248, 232, ${a * 0.92})`);
        ctx.strokeStyle = mg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        Backgrounds.drawFourPointStar(ctx, m.x, m.y, 4.2, 'rgba(255,244,210,1)', a);
      }
    } else if (atmo === 'romantic') {
      // Soft floating pink/theme heart bokeh clouds
      for (let i = 0; i < 16; i++) {
        const x = ((i * 0.17 + this.globalTime * 0.008) % 1.1 - 0.05) * this.w;
        const y = ((i * 0.23 - this.globalTime * 0.014 + 10) % 1.1 - 0.05) * this.h;
        const pulse = 0.25 + 0.35 * Math.sin(this.globalTime * 1.4 + i);
        this.drawMiniHeart(ctx, x, y, 8 + (i % 4) * 4, theme.accent, pulse * 0.55);
      }
    }
  }

  renderParticleHeartAndRings(ctx) {
    const theme = this.getTheme();
    const isMobile = this.w < 640;
    const fov = isMobile ? Math.min(this.w, this.h) * 1.06 : Math.min(this.w, this.h) * 0.88;
    const camDist = isMobile ? 800 : 720;
    const beat = 1 + Math.sin(this.globalTime * 2.4) * 0.032;

    // 1. Soft cosmic backlight glow & faint glass aura sphere around the heart (subtle, never blown out!)
    const centerP = this.project3D(0, 0, 0, fov, camDist, 0);
    if (centerP) {
      const auraR = 235 * centerP.scale * beat;
      this.heartCenterScreen = { sx: centerP.sx, sy: centerP.sy, radius: auraR * 0.86 };
      const ag = ctx.createRadialGradient(centerP.sx, centerP.sy, auraR * 0.1, centerP.sx, centerP.sy, auraR * 1.32);
      ag.addColorStop(0, theme.accentSoft.replace('0.22', '0.12'));
      ag.addColorStop(0.55, 'rgba(180, 96, 212, 0.05)');
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(centerP.sx, centerP.sy, auraR * 1.32, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing halo circle rim
      ctx.strokeStyle = theme.accentBorder.replace('0.65', '0.13').replace('0.68', '0.13');
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(centerP.sx, centerP.sy, auraR * 1.14, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Render 3 tilted orbital starlight rings (delicate hairline arc + glittering dust + orbiting comets)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let rIdx = 0; rIdx < this.orbitRings.length; rIdx++) {
      const ring = this.orbitRings[rIdx];
      const rotOff = this.globalTime * ring.speed;
      const ctxTiltX = Math.cos(ring.tiltX);
      const stxTiltX = Math.sin(ring.tiltX);
      const ctxTiltZ = Math.cos(ring.tiltZ);
      const stxTiltZ = Math.sin(ring.tiltZ);

      // Subtle continuous luminous orbital thread matching the reference image
      ctx.beginPath();
      let started = false;
      const segs = 72;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const rx = Math.cos(a) * ring.rx;
        const rz = Math.sin(a) * ring.rz;
        const y1 = -rz * stxTiltX;
        const z1 = rz * ctxTiltX;
        const x2 = rx * ctxTiltZ - y1 * stxTiltZ;
        const y2 = rx * stxTiltZ + y1 * ctxTiltZ;
        const p = this.project3D(x2, y2, z1, fov, camDist);
        if (!p) { started = false; continue; }
        if (!started) { ctx.moveTo(p.sx, p.sy); started = true; }
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = theme.ringColor;
      ctx.globalAlpha = 0.17;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      for (const pt of ring.pts) {
        const a = pt.angle + rotOff;
        let rx = Math.cos(a) * (ring.rx + pt.rJitter);
        let ry = pt.yJitter;
        let rz = Math.sin(a) * (ring.rz + pt.rJitter);
        // Apply ring tilt X & Z
        const y1 = ry * ctxTiltX - rz * stxTiltX;
        const z1 = ry * stxTiltX + rz * ctxTiltX;
        const x2 = rx * ctxTiltZ - y1 * stxTiltZ;
        const y2 = rx * stxTiltZ + y1 * ctxTiltZ;

        const proj = this.project3D(x2, y2, z1, fov, camDist);
        if (!proj) continue;
        const sz = Math.max(0.55, pt.size * proj.scale * 0.95);
        ctx.fillStyle = theme.ringColor;
        ctx.globalAlpha = pt.alpha * Math.min(0.85, proj.scale * 0.9);
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, sz, 0, Math.PI * 2);
        ctx.fill();
      }

      // Orbiting comet glint along ring 0 & 1 (delicate, restrained glow)
      if (rIdx < 2) {
        const ca = this.globalTime * (rIdx === 0 ? 0.85 : -0.65) + rIdx * 2.1;
        let rx = Math.cos(ca) * ring.rx;
        let rz = Math.sin(ca) * ring.rz;
        const y1 = -rz * stxTiltX;
        const z1 = rz * ctxTiltX;
        const x2 = rx * ctxTiltZ - y1 * stxTiltZ;
        const y2 = rx * stxTiltZ + y1 * ctxTiltZ;
        const pHead = this.project3D(x2, y2, z1, fov, camDist);
        if (pHead) {
          Backgrounds.drawFourPointStar(ctx, pHead.sx, pHead.sy, 4.4 * pHead.scale, '#fff6dc', 0.72);
        }
      }
    }

    // 3. Render 3D volumetric sparkling particle heart (soft jewel-like shimmer, never overexposed white!)
    const heartYaw = Math.sin(this.yaw) * 0.46;
    const boost = this.config.particleBoost || 1;
    const pCount = Math.min(this.heartParticles3D.length, Math.floor(this.heartParticles3D.length * boost));
    for (let i = 0; i < pCount; i++) {
      const p = this.heartParticles3D[i];
      const proj = this.project3D(p.x * beat, p.y * beat, p.z * beat, fov, camDist, heartYaw);
      if (!proj) continue;
      const tw = 0.65 + 0.35 * Math.sin(this.globalTime * p.twinkle + p.phase);
      const sz = Math.max(0.55, p.size * proj.scale * 1.0);
      ctx.globalAlpha = Math.min(0.62, p.bright * tw * (0.58 + proj.scale * 0.35));
      ctx.fillStyle = theme.heartColors[p.colorIdx];
      ctx.beginPath();
      ctx.arc(proj.sx, proj.sy, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderWords3D(ctx) {
    const theme = this.getTheme();
    const isMobile = this.w < 640;
    const fov = isMobile ? Math.min(this.w, this.h) * 0.92 : Math.min(this.w, this.h) * 0.80;
    const camDist = isMobile ? 860 : 720;
    const fontScale = (this.config.fontScale || 1.0) * (isMobile ? 0.82 : 1.0);
    const dimForCaught = this.caughtAlpha > 0.01 ? (1 - this.caughtAlpha * 0.62) : 1;

    const projected = [];
    for (const wd of this.words3D) {
      const p = this.project3D(wd.x, wd.y, wd.z, fov, camDist);
      if (!p && this.gatherProgress < 0.05) {
        wd.sScale = 0;
        continue;
      }
      const baseSx = p ? p.sx : this.w * 0.5;
      const baseSy = p ? p.sy : this.h * 0.5;
      const baseScale = p ? p.scale : 0.4;
      const baseZ = p ? p.z : -500;

      // Morph toward typography heart if gatherProgress > 0
      let sx = baseSx;
      let sy = baseSy;
      let fs = wd.sizeBase * baseScale * fontScale;
      let alpha = Math.max(0.08, Math.min(0.96, (baseScale - 0.34) * 1.15));

      if (this.gatherProgress > 0.005) {
        const gp = this.gatherProgress;
        if (wd.inGather) {
          sx = baseSx + (wd.gx - baseSx) * gp;
          sy = baseSy + (wd.gy - baseSy) * gp;
          const targetFs = wd.gSize * (this.config.fontScale || 1.0);
          fs = fs + (targetFs - fs) * gp;
          alpha = alpha + (0.98 - alpha) * gp;
        } else {
          alpha *= Math.max(0, 1 - gp * 1.35);
        }
      }

      if (alpha < 0.03 || fs < 6) {
        wd.sScale = 0;
        continue;
      }
      if (sx < -220 || sx > this.w + 220 || sy < -80 || sy > this.h + 80) {
        wd.sScale = 0;
        continue;
      }

      wd.sx = sx;
      wd.sy = sy;
      wd.sScale = this.gatherProgress > 0.5 ? 1 : baseScale;

      projected.push({
        wd, sx, sy, fs, alpha: alpha * dimForCaught,
        z: wd.inGather && this.gatherProgress > 0.5 ? 100 : baseZ,
      });
    }

    projected.sort((a, b) => a.z - b.z);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const item of projected) {
      const col = theme.wordColors[item.wd.colorIdx % theme.wordColors.length];
      ctx.globalAlpha = item.alpha;
      ctx.font = `500 ${item.fs.toFixed(1)}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
      if (item.alpha > 0.58) {
        ctx.shadowColor = col;
        ctx.shadowBlur = item.fs * 0.24;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = col;
      ctx.fillText(item.wd.text, item.sx, item.sy);
    }
    ctx.restore();
  }

  renderHeartFireworks(ctx) {
    if (!this.heartFireworks.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const fw of this.heartFireworks) {
      const p = Math.min(1, fw.age / fw.duration);
      // Fast crisp heart outline bloom matching f_036 & b3_pinch_to_firework!
      const expand = 1 - Math.pow(1 - Math.min(1, p * 2.15), 3);
      const fade = p < 0.58 ? 1 : Math.max(0, 1 - (p - 0.58) / 0.42);
      const gravityY = p * p * 22;

      // Crisp delicate central star glint
      if (p < 0.72) {
        Backgrounds.drawFourPointStar(
          ctx, fw.cx, fw.cy,
          (9 - p * 5) * (this.w < 640 ? 0.85 : 1),
          'rgba(255,244,214,1)',
          Math.max(0, 1 - p * 1.35)
        );
      }

      for (const pt of fw.particles) {
        const curScale = 0.20 + expand * 1.05;
        const tailScale = Math.max(0.08, curScale - pt.trail * (1 - p * 0.65));
        const x1 = fw.cx + pt.dx * curScale;
        const y1 = fw.cy + pt.dy * curScale + gravityY;
        const x0 = fw.cx + pt.dx * tailScale;
        const y0 = fw.cy + pt.dy * tailScale + gravityY * 0.82;

        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = fade * 0.86;
        ctx.lineWidth = Math.max(0.9, pt.size * 0.68 * (1 - p * 0.35));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        if (pt.star && fade > 0.25) {
          Backgrounds.drawFourPointStar(ctx, x1, y1, pt.size * 1.65, pt.color, fade * 0.9);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = fade * 0.95;
          ctx.beginPath();
          ctx.arc(x1, y1, pt.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /* Caught Blessing Golden-Glass Showcase Card (exact match to f_033!) */
  renderCaughtBlessingCard(ctx) {
    const a = this.caughtAlpha;
    const cx = this.w * 0.5;
    const cy = this.h * 0.44;
    const isMobile = this.w < 640;

    ctx.save();
    // Subtle focus vignette
    ctx.fillStyle = `rgba(8, 4, 18, ${0.38 * a})`;
    ctx.fillRect(0, 0, this.w, this.h);

    // Measure text for sleek rounded frame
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

    // Warm golden ambient glow halo behind card
    const halo = ctx.createRadialGradient(0, 0, bh * 0.2, 0, 0, bw * 0.82);
    halo.addColorStop(0, 'rgba(255, 206, 148, 0.36)');
    halo.addColorStop(0.55, 'rgba(230, 148, 178, 0.14)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, bw * 0.82, 0, Math.PI * 2);
    ctx.fill();

    // Frosted card body & warm gold-blush outline
    ctx.fillStyle = 'rgba(20, 14, 30, 0.68)';
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 22);
    ctx.fill();
    ctx.stroke();

    // Text with golden-cream luminous sheen
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 214, 148, 0.72)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffefca';
    ctx.fillText(this.caughtText, 0, 2);
    ctx.shadowBlur = 0;

    // Top-left & bottom-center 4-point star sparkles (exact match to f_033!)
    const tw1 = 0.75 + 0.25 * Math.sin(this.globalTime * 5);
    const tw2 = 0.75 + 0.25 * Math.cos(this.globalTime * 4.2);
    Backgrounds.drawFourPointStar(ctx, -bw * 0.16, -bh * 0.5, 8.5 * tw1, '#fff3d4', 0.95);
    Backgrounds.drawFourPointStar(ctx, 0, bh * 0.5 + 26, 9.5 * tw2, '#fff3d4', 0.9);

    ctx.restore();
  }
}
