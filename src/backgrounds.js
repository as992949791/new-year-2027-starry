/* High-craft procedural offscreen canvases for cosmic nebula and draw-heart scenes */
const Backgrounds = (() => {
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function drawFourPointStar(ctx, x, y, r, color, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    // Delicate, crisp radial glint (no oversized cloudy blob)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.45);
    g.addColorStop(0, 'rgba(255, 252, 255, 0.72)');
    g.addColorStop(0.35, 'rgba(255, 224, 244, 0.22)');
    g.addColorStop(1, 'rgba(255, 224, 244, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Razor-sharp 4-point diamond cross flare
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    const inner = r * 0.14;
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(inner * 0.45, -inner * 0.45, r, 0);
    ctx.quadraticCurveTo(inner * 0.45, inner * 0.45, 0, r);
    ctx.quadraticCurveTo(-inner * 0.45, inner * 0.45, -r, 0);
    ctx.quadraticCurveTo(-inner * 0.45, -inner * 0.45, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function buildNebulaCanvas(w, h, theme) {
    const c = document.createElement('canvas');
    c.width = Math.max(320, Math.floor(w));
    c.height = Math.max(320, Math.floor(h));
    const ctx = c.getContext('2d');
    const rand = seededRandom(20270101);
    const [r1, g1, b1] = theme.nebulaTint;
    const [r2, g2, b2] = theme.nebulaWarm;

    // 1. Deep space gradient base
    const base = ctx.createLinearGradient(0, 0, c.width, c.height);
    base.addColorStop(0, theme.bgDeep);
    base.addColorStop(0.45, theme.bgMid);
    base.addColorStop(0.78, '#101538');
    base.addColorStop(1, '#090e26');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, c.width, c.height);

    // 2. Diagonal sweeping Milky Way / galaxy nebula band (bottom-left -> top-right)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Broad atmospheric glow along diagonal
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      const cx = c.width * (-0.08 + t * 1.18) + (rand() - 0.5) * c.width * 0.16;
      const cy = c.height * (0.98 - t * 0.80) + (rand() - 0.5) * c.height * 0.20;
      const rad = Math.min(c.width, c.height) * (0.14 + rand() * 0.24);
      const mix = rand();
      const cr = Math.round(r1 * (1 - mix) + r2 * mix);
      const cg = Math.round(g1 * (1 - mix) + g2 * mix);
      const cb = Math.round(b1 * (1 - mix) + b2 * mix);
      const a = 0.045 + rand() * 0.055;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`);
      grad.addColorStop(0.45, `rgba(${cr},${cg},${cb},${a * 0.42})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp filamentary nebula ridges (painterly Milky Way wisps)
    for (let i = 0; i < 75; i++) {
      const t = rand();
      const spread = (rand() - 0.5) * 0.28;
      const cx = c.width * (-0.04 + t * 1.08 + spread * 0.4);
      const cy = c.height * (0.95 - t * 0.76 + spread);
      const rx = (38 + rand() * 110) * (c.width / 1200 + 0.4);
      const ry = rx * (0.22 + rand() * 0.28);
      const ang = -0.58 + (rand() - 0.5) * 0.45;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      const bright = rand() > 0.68;
      const col = bright
        ? `rgba(242, 214, 255, ${0.06 + rand() * 0.065})`
        : `rgba(${r2}, ${g2}, ${b2}, ${0.05 + rand() * 0.055})`;
      grad.addColorStop(0, col);
      grad.addColorStop(0.55, `rgba(${r1}, ${g1}, ${b1}, 0.02)`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.scale(1, ry / rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle deep-blue cosmic pocket in lower-right & upper-left
    const bluePocket = ctx.createRadialGradient(
      c.width * 0.78, c.height * 0.84, 0,
      c.width * 0.78, c.height * 0.84, Math.max(c.width, c.height) * 0.55
    );
    bluePocket.addColorStop(0, 'rgba(42, 74, 152, 0.24)');
    bluePocket.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bluePocket;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.restore();

    // 3. Dark dust lanes subtly carving contrast through the Milky Way
    for (let i = 0; i < 16; i++) {
      const t = 0.05 + (i / 16) * 0.9;
      const cx = c.width * (t) + (rand() - 0.5) * 80;
      const cy = c.height * (0.92 - t * 0.72) + (rand() - 0.5) * 60;
      const rad = Math.min(c.width, c.height) * (0.06 + rand() * 0.09);
      const dg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      dg.addColorStop(0, 'rgba(6, 3, 18, 0.34)');
      dg.addColorStop(1, 'rgba(6, 3, 18, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Fine background starfield pinpoints
    const starCount = Math.min(520, Math.floor((c.width * c.height) / 3600));
    for (let i = 0; i < starCount; i++) {
      const x = rand() * c.width;
      const y = rand() * c.height;
      const sr = rand() < 0.85 ? 0.6 + rand() * 0.9 : 1.3 + rand() * 1.1;
      const a = 0.25 + rand() * 0.75;
      const tint = rand();
      ctx.fillStyle = tint < 0.65
        ? `rgba(255,255,255,${a})`
        : tint < 0.85
          ? `rgba(255,212,238,${a})`
          : `rgba(202,226,255,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Handful of sparkling 4-point hero stars (delicate pinpoints matching reference f_001)
    for (let i = 0; i < 9; i++) {
      const x = (0.06 + rand() * 0.88) * c.width;
      const y = (0.06 + rand() * 0.88) * c.height;
      const r = 3.2 + rand() * 4.2;
      drawFourPointStar(ctx, x, y, r, 'rgba(255,235,250,1)', 0.55 + rand() * 0.35);
    }

    return c;
  }

  /* Painterly sakura flower helper */
  function drawSakuraBlossom(ctx, x, y, size, rot, alpha = 0.95) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    // Soft blush halo
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.6);
    halo.addColorStop(0, 'rgba(255, 198, 220, 0.38)');
    halo.addColorStop(1, 'rgba(255, 198, 220, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // 5 petals with subtle notch
    for (let p = 0; p < 5; p++) {
      ctx.save();
      ctx.rotate((p * Math.PI * 2) / 5);
      const pg = ctx.createLinearGradient(0, 0, 0, -size);
      pg.addColorStop(0, '#f4a8c5');
      pg.addColorStop(0.45, '#ffe2ee');
      pg.addColorStop(1, '#ffffff');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-size * 0.42, -size * 0.32, -size * 0.38, -size * 0.88, -size * 0.08, -size);
      ctx.lineTo(0, -size * 0.86);
      ctx.lineTo(size * 0.08, -size);
      ctx.bezierCurveTo(size * 0.38, -size * 0.88, size * 0.42, -size * 0.32, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    // Stamen center
    ctx.fillStyle = '#cf5683';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd787';
    for (let s = 0; s < 5; s++) {
      const a = (s * Math.PI * 2) / 5 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * size * 0.24, Math.sin(a) * size * 0.24, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSakuraBranch(ctx, startX, startY, angle, len, scale, rand) {
    ctx.save();
    ctx.translate(startX, startY);
    ctx.rotate(angle);
    // Soft pink watercolor cloud behind branch
    const cloud = ctx.createRadialGradient(len * 0.35, 0, 0, len * 0.35, 0, len * 0.72);
    cloud.addColorStop(0, 'rgba(244, 162, 194, 0.32)');
    cloud.addColorStop(1, 'rgba(244, 162, 194, 0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(len * 0.35, 0, len * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Main curved twig
    ctx.strokeStyle = 'rgba(136, 78, 92, 0.65)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.48, -len * 0.12, len, len * 0.06);
    ctx.stroke();

    // Sub-twigs
    const subTwigs = [
      { t: 0.28, dir: -0.58, l: len * 0.48 },
      { t: 0.46, dir: 0.52, l: len * 0.44 },
      { t: 0.68, dir: -0.46, l: len * 0.36 },
      { t: 0.80, dir: 0.42, l: len * 0.30 },
    ];
    const flowerPoints = [];
    subTwigs.forEach((st) => {
      const bx = len * st.t;
      const by = -len * 0.06 * Math.sin(st.t * Math.PI);
      const ex = bx + Math.cos(st.dir) * st.l;
      const ey = by + Math.sin(st.dir) * st.l;
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo((bx + ex) * 0.5, (by + ey) * 0.5 - 6 * scale, ex, ey);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const f = 0.35 + k * 0.22;
        flowerPoints.push({
          x: bx + (ex - bx) * f + (rand() - 0.5) * 14 * scale,
          y: by + (ey - by) * f + (rand() - 0.5) * 14 * scale,
          sz: (6.5 + rand() * 5.5) * scale,
        });
      }
    });
    for (let k = 0; k < 7; k++) {
      const f = 0.16 + k * 0.13;
      flowerPoints.push({
        x: len * f + (rand() - 0.5) * 16 * scale,
        y: (rand() - 0.5) * 18 * scale,
        sz: (7 + rand() * 6.5) * scale,
      });
    }
    flowerPoints.forEach((fp) => {
      drawSakuraBlossom(ctx, fp.x, fp.y, fp.sz, rand() * Math.PI * 2, 0.82 + rand() * 0.18);
    });
    ctx.restore();
  }

  function buildSakuraPaperCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(160, Math.floor(w));
    c.height = Math.max(120, Math.floor(h));
    const ctx = c.getContext('2d');
    const rand = seededRandom(88421);

    // Warm cream-to-blush-sakura illumination matching reference f_006 & f_009
    const g = ctx.createRadialGradient(
      c.width * 0.38, c.height * 0.35, 0,
      c.width * 0.5, c.height * 0.5, Math.max(c.width, c.height) * 0.85
    );
    g.addColorStop(0, '#fffbf0');
    g.addColorStop(0.38, '#fdf0ec');
    g.addColorStop(0.72, '#f5d2df');
    g.addColorStop(1, '#e7b1c8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    // Delicate inner stationery hairline border & top/bottom star divider
    const pad = Math.max(10, Math.min(c.width, c.height) * 0.025);
    ctx.strokeStyle = 'rgba(196, 142, 134, 0.34)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, c.width - pad * 2, c.height - pad * 2);

    const divW = Math.min(c.width * 0.24, 180);
    const topY = Math.max(pad + 18, c.height * 0.075);
    const botY = c.height - Math.max(pad + 18, c.height * 0.075);
    [topY, botY].forEach((yy) => {
      ctx.strokeStyle = 'rgba(182, 136, 120, 0.38)';
      ctx.beginPath();
      ctx.moveTo(c.width * 0.5 - divW, yy);
      ctx.lineTo(c.width * 0.5 - 16, yy);
      ctx.moveTo(c.width * 0.5 + 16, yy);
      ctx.lineTo(c.width * 0.5 + divW, yy);
      ctx.stroke();
      drawFourPointStar(ctx, c.width * 0.5, yy, 3.8, 'rgba(186, 136, 112, 1)', 0.72);
    });

    // Four-corner sakura blossom branches
    const minDim = Math.min(c.width, c.height);
    const sc = Math.max(0.45, minDim / 780);
    const bLen = Math.min(c.width * 0.32, 290) * (c.width < 520 ? 1.15 : 1);
    drawSakuraBranch(ctx, -10, -8, 0.52, bLen, sc, rand);
    drawSakuraBranch(ctx, -6, 36 * sc, 0.14, bLen * 0.72, sc * 0.85, rand);
    drawSakuraBranch(ctx, c.width + 10, -8, Math.PI - 0.52, bLen, sc, rand);
    drawSakuraBranch(ctx, c.width + 6, 40 * sc, Math.PI - 0.16, bLen * 0.7, sc * 0.82, rand);
    drawSakuraBranch(ctx, -12, c.height + 8, -0.62, bLen * 0.62, sc * 0.78, rand);
    drawSakuraBranch(ctx, c.width + 12, c.height + 8, Math.PI + 0.62, bLen * 0.62, sc * 0.78, rand);

    // Subtle floating petals & gold dust
    for (let i = 0; i < 22; i++) {
      const px = rand() * c.width;
      const py = rand() * c.height;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rand() * Math.PI * 2);
      ctx.fillStyle = `rgba(245, 166, 198, ${0.24 + rand() * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, (3 + rand() * 4) * sc, (1.8 + rand() * 2.5) * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    return c;
  }

  function buildWhaleSkyCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(160, Math.floor(w));
    c.height = Math.max(120, Math.floor(h));
    const ctx = c.getContext('2d');
    const rand = seededRandom(55109);
    const horizon = c.height * 0.72;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#070b24');
    sky.addColorStop(0.55, '#132052');
    sky.addColorStop(1, '#263f80');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, c.width, horizon);

    // Ocean reflection
    const sea = ctx.createLinearGradient(0, horizon, 0, c.height);
    sea.addColorStop(0, '#274382');
    sea.addColorStop(0.45, '#12204d');
    sea.addColorStop(1, '#080e28');
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, c.width, c.height - horizon);

    // Horizon glow
    const hGlow = ctx.createLinearGradient(0, horizon - 28, 0, horizon + 28);
    hGlow.addColorStop(0, 'rgba(130, 195, 255, 0)');
    hGlow.addColorStop(0.5, 'rgba(166, 224, 255, 0.38)');
    hGlow.addColorStop(1, 'rgba(130, 195, 255, 0)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, horizon - 28, c.width, 56);

    // Crescent moon upper left
    const mx = c.width * 0.16;
    const my = c.height * 0.18;
    const mr = Math.min(c.width, c.height) * 0.06;
    const mGlow = ctx.createRadialGradient(mx, my, 0, mx, my, mr * 4.2);
    mGlow.addColorStop(0, 'rgba(218, 240, 255, 0.45)');
    mGlow.addColorStop(1, 'rgba(140, 190, 255, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.fillStyle = '#f2f9ff';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0e1840';
    ctx.beginPath();
    ctx.arc(mx + mr * 0.42, my - mr * 0.14, mr * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Glowing bioluminescent cosmic whale in upper center-right sky
    const wx = c.width * 0.54;
    const wy = c.height * 0.25;
    const ws = Math.min(c.width, c.height) * 0.26;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(-0.14);
    const wHalo = ctx.createRadialGradient(0, 0, ws * 0.05, 0, 0, ws * 1.15);
    wHalo.addColorStop(0, 'rgba(128, 232, 255, 0.32)');
    wHalo.addColorStop(0.55, 'rgba(104, 178, 255, 0.10)');
    wHalo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wHalo;
    ctx.beginPath();
    ctx.arc(0, 0, ws * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Whale silhouette body
    const wg = ctx.createLinearGradient(-ws * 0.8, 0, ws * 0.7, 0);
    wg.addColorStop(0, 'rgba(175, 240, 255, 0.88)');
    wg.addColorStop(0.55, 'rgba(122, 206, 255, 0.65)');
    wg.addColorStop(1, 'rgba(195, 245, 255, 0.28)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-ws * 0.68, -ws * 0.04);
    ctx.bezierCurveTo(-ws * 0.52, -ws * 0.26, ws * 0.08, -ws * 0.22, ws * 0.44, -ws * 0.04);
    ctx.lineTo(ws * 0.72, -ws * 0.18);
    ctx.quadraticCurveTo(ws * 0.58, -ws * 0.02, ws * 0.74, ws * 0.08);
    ctx.lineTo(ws * 0.42, ws * 0.04);
    ctx.bezierCurveTo(ws * 0.10, ws * 0.18, -ws * 0.46, ws * 0.20, -ws * 0.68, -ws * 0.04);
    ctx.closePath();
    ctx.fill();
    // Pectoral fin
    ctx.beginPath();
    ctx.moveTo(-ws * 0.20, ws * 0.06);
    ctx.quadraticCurveTo(-ws * 0.10, ws * 0.30, ws * 0.08, ws * 0.22);
    ctx.quadraticCurveTo(-ws * 0.02, ws * 0.10, -ws * 0.06, ws * 0.04);
    ctx.fill();
    // Stardust trail
    for (let i = 0; i < 42; i++) {
      const tx = -ws * 0.5 + rand() * ws * 1.45;
      const ty = (rand() - 0.5) * ws * 0.34;
      ctx.fillStyle = `rgba(220, 248, 255, ${0.3 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 0.8 + rand() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Stars & water shimmer
    for (let i = 0; i < 160; i++) {
      const sx = rand() * c.width;
      const sy = rand() * horizon * 0.96;
      ctx.fillStyle = `rgba(235, 248, 255, ${0.25 + rand() * 0.75})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.6 + rand() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 28; i++) {
      const ry = horizon + 6 + rand() * (c.height - horizon - 10);
      const rx = c.width * (0.12 + rand() * 0.76);
      const rw = 16 + rand() * 55;
      ctx.fillStyle = `rgba(165, 224, 255, ${0.08 + rand() * 0.16})`;
      ctx.fillRect(rx - rw / 2, ry, rw, 1.4);
    }

    return c;
  }

  function buildRoseLanternCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(160, Math.floor(w));
    c.height = Math.max(120, Math.floor(h));
    const ctx = c.getContext('2d');
    const rand = seededRandom(77312);

    // Twilight plum-rose sky
    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, '#190b28');
    g.addColorStop(0.45, '#3b153d');
    g.addColorStop(0.78, '#6e2849');
    g.addColorStop(1, '#261028');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    // Warm horizon haze
    const hg = ctx.createRadialGradient(
      c.width * 0.5, c.height * 0.85, 0,
      c.width * 0.5, c.height * 0.85, c.width * 0.65
    );
    hg.addColorStop(0, 'rgba(255, 166, 98, 0.35)');
    hg.addColorStop(0.6, 'rgba(224, 96, 134, 0.15)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, c.width, c.height);

    // Floating warm golden sky lanterns
    const count = 34;
    for (let i = 0; i < count; i++) {
      const lx = (0.04 + rand() * 0.92) * c.width;
      const ly = (0.06 + rand() * 0.72) * c.height;
      const ls = (3.5 + rand() * 8.5) * (Math.min(c.width, c.height) / 540 + 0.35);
      // Halo
      const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, ls * 3.2);
      lg.addColorStop(0, 'rgba(255, 206, 118, 0.55)');
      lg.addColorStop(0.45, 'rgba(255, 138, 84, 0.16)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, ls * 3.2, 0, Math.PI * 2);
      ctx.fill();
      // Lantern body
      const bg = ctx.createLinearGradient(lx, ly - ls, lx, ly + ls);
      bg.addColorStop(0, '#ff8e53');
      bg.addColorStop(0.6, '#ffd27d');
      bg.addColorStop(1, '#fff6d1');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(lx - ls * 0.65, ly - ls * 0.75);
      ctx.quadraticCurveTo(lx, ly - ls * 1.15, lx + ls * 0.65, ly - ls * 0.75);
      ctx.lineTo(lx + ls * 0.42, ly + ls * 0.78);
      ctx.lineTo(lx - ls * 0.42, ly + ls * 0.78);
      ctx.closePath();
      ctx.fill();
    }

    // Distant warm sparkling skyline / harbor lights at bottom
    const baseY = c.height * 0.86;
    ctx.fillStyle = 'rgba(20, 8, 24, 0.78)';
    ctx.fillRect(0, baseY, c.width, c.height - baseY);
    for (let i = 0; i < 95; i++) {
      const bx = rand() * c.width;
      const by = baseY - 2 + rand() * 14;
      ctx.fillStyle = `rgba(255, ${185 + Math.floor(rand() * 55)}, 115, ${0.35 + rand() * 0.6})`;
      ctx.beginPath();
      ctx.arc(bx, by, 0.9 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    return c;
  }

  function buildClassicColorCanvas(w, h, classicId) {
    const item = CLASSIC_DRAW_COLORS.find((x) => x.id === classicId) || CLASSIC_DRAW_COLORS[0];
    const c = document.createElement('canvas');
    c.width = Math.max(160, Math.floor(w));
    c.height = Math.max(120, Math.floor(h));
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(
      c.width * 0.42, c.height * 0.36, 0,
      c.width * 0.5, c.height * 0.5, Math.max(c.width, c.height) * 0.82
    );
    g.addColorStop(0, item.bg[0]);
    g.addColorStop(0.55, item.bg[1]);
    g.addColorStop(1, item.bg[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    const pad = Math.max(10, Math.min(c.width, c.height) * 0.025);
    ctx.strokeStyle = item.light ? 'rgba(180,130,120,0.32)' : 'rgba(255,220,245,0.22)';
    ctx.strokeRect(pad, pad, c.width - pad * 2, c.height - pad * 2);

    if (!item.light) {
      const rand = seededRandom(12345);
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.2 + rand() * 0.6})`;
        ctx.beginPath();
        ctx.arc(rand() * c.width, rand() * c.height, 0.6 + rand() * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return c;
  }

  function isLightDrawBg(drawBgId) {
    if (drawBgId === 'sakura') return true;
    if (drawBgId === 'whale' || drawBgId === 'lantern') return false;
    const item = CLASSIC_DRAW_COLORS.find((x) => x.id === drawBgId);
    return item ? item.light : true;
  }

  function buildDrawBg(w, h, drawBgId) {
    if (drawBgId === 'whale') return buildWhaleSkyCanvas(w, h);
    if (drawBgId === 'lantern') return buildRoseLanternCanvas(w, h);
    if (drawBgId && drawBgId.startsWith('classic-')) return buildClassicColorCanvas(w, h, drawBgId);
    return buildSakuraPaperCanvas(w, h);
  }

  return {
    drawFourPointStar,
    buildNebulaCanvas,
    buildDrawBg,
    isLightDrawBg,
  };
})();
