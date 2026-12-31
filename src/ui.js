/* UI Controller, Touch & Gesture Bridge, Camera Motion Tracker, Modals & Share Logic */
(() => {
  const config = decodeShareConfig();
  const audio = new CosmicAudio();
  const canvas = document.getElementById('stageCanvas');

  const els = {
    introOverlay: document.getElementById('introOverlay'),
    introToText: document.getElementById('introToText'),
    introPrompt: document.getElementById('introPrompt'),
    envelopeStage: document.getElementById('envelopeStage'),
    openGiftBtn: document.getElementById('openGiftBtn'),
    heartHintPill: document.getElementById('heartHintPill'),
    heartHintText: document.getElementById('heartHintText'),

    gestureHud: document.getElementById('gestureHud'),
    gesturePillToggle: document.getElementById('gesturePillToggle'),
    gestureStatusText: document.getElementById('gestureStatusText'),
    gestureCloseBtn: document.getElementById('gestureCloseBtn'),
    gestureQuickBar: document.getElementById('gestureQuickBar'),
    gActGather: document.getElementById('gActGather'),
    gActCatch: document.getElementById('gActCatch'),
    gActFirework: document.getElementById('gActFirework'),
    gActCam: document.getElementById('gActCam'),
    camPreview: document.getElementById('camPreview'),

    dockContainer: document.getElementById('dockContainer'),
    dockToggleBtn: document.getElementById('dockToggleBtn'),
    dockThemeOrbs: document.getElementById('dockThemeOrbs'),
    btnGesture: document.getElementById('btnGesture'),
    btnReplay: document.getElementById('btnReplay'),
    btnPause: document.getElementById('btnPause'),
    pauseLabel: document.getElementById('pauseLabel'),
    btnMusic: document.getElementById('btnMusic'),
    btnTracks: document.getElementById('btnTracks'),
    btnAtmo: document.getElementById('btnAtmo'),
    btnLetter: document.getElementById('btnLetter'),
    btnCustom: document.getElementById('btnCustom'),

    atmoPopover: document.getElementById('atmoPopover'),
    roamModeGrid: document.getElementById('roamModeGrid'),
    atmoPresetGrid: document.getElementById('atmoPresetGrid'),
    drawBgGrid: document.getElementById('drawBgGrid'),
    classicToggleBtn: document.getElementById('classicToggleBtn'),
    classicSwatches: document.getElementById('classicSwatches'),

    trackPopover: document.getElementById('trackPopover'),
    trackList: document.getElementById('trackList'),

    letterBackdrop: document.getElementById('letterBackdrop'),
    letterCard: document.getElementById('letterCard'),
    letterTag: document.getElementById('letterTag'),
    letterTo: document.getElementById('letterTo'),
    letterBody: document.getElementById('letterBody'),
    letterEmblemBtn: document.getElementById('letterEmblemBtn'),
    letterSign: document.getElementById('letterSign'),

    customBackdrop: document.getElementById('customBackdrop'),
    customCloseBtn: document.getElementById('customCloseBtn'),
    presetNameMeta: document.getElementById('presetNameMeta'),
    presetChips: document.getElementById('presetChips'),
    themeNameMeta: document.getElementById('themeNameMeta'),
    customThemeOrbs: document.getElementById('customThemeOrbs'),
    inpTo: document.getElementById('inpTo'),
    inpFrom: document.getElementById('inpFrom'),
    inpEnvTitle: document.getElementById('inpEnvTitle'),
    inpLetter: document.getElementById('inpLetter'),
    inpCustomPhrases: document.getElementById('inpCustomPhrases'),
    rngDensity: document.getElementById('rngDensity'),
    rngSpeed: document.getElementById('rngSpeed'),
    rngParticles: document.getElementById('rngParticles'),
    rngFontScale: document.getElementById('rngFontScale'),
    valDensity: document.getElementById('valDensity'),
    valSpeed: document.getElementById('valSpeed'),
    valParticles: document.getElementById('valParticles'),
    valFontScale: document.getElementById('valFontScale'),
    chkAutoRotate: document.getElementById('chkAutoRotate'),
    shareUrlInput: document.getElementById('shareUrlInput'),
    copyShareBtn: document.getElementById('copyShareBtn'),
    shareQrCanvas: document.getElementById('shareQrCanvas'),
    savePngBtn: document.getElementById('savePngBtn'),
    applyReplayBtn: document.getElementById('applyReplayBtn'),

    toast: document.getElementById('toast'),
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  function setGestureStatus(text) {
    els.gestureStatusText.textContent = text;
  }

  function syncHeartHintVisibility() {
    const show = engine.stage === 'cosmos'
      && config.roamMode !== 'free'
      && !engine.gatherMode
      && !engine.caughtText
      && !els.letterBackdrop.classList.contains('open')
      && !els.customBackdrop.classList.contains('open');
    els.heartHintPill.classList.toggle('visible', show);
  }

  const engine = new StarryEngine(canvas, config, {
    onStageChange(stage) {
      if (stage === 'intro') {
        els.introOverlay.classList.remove('is-hidden', 'is-opening', 'is-fading');
        els.dockContainer.classList.add('is-hidden');
        els.gestureHud.classList.remove('visible');
        closeAllPopovers();
      } else if (stage === 'drawing') {
        els.introOverlay.classList.add('is-hidden');
        els.dockContainer.classList.remove('is-hidden');
      } else if (stage === 'cosmos') {
        els.introOverlay.classList.add('is-hidden');
        els.dockContainer.classList.remove('is-hidden');
        if (engine.gestureActive) {
          els.gestureHud.classList.add('visible');
        }
      }
      syncHeartHintVisibility();
    },
    onBurst() {
      audio.sfxFirework();
    },
    onCatch() {
      audio.sfxCatch();
      setGestureStatus('捏合 · 抓住祝福');
      syncHeartHintVisibility();
    },
    onFirework() {
      audio.sfxFirework();
      setGestureStatus('松手 · 烟花');
      syncHeartHintVisibility();
      setTimeout(() => {
        if (!engine.gatherMode && !engine.caughtText) {
          setGestureStatus('移动手掌旋转');
        }
      }, 2200);
    },
  });

  // Apply CSS variables from active theme
  function applyThemeVars() {
    const t = THEMES[config.theme] || THEMES.rose;
    const root = document.documentElement.style;
    root.setProperty('--accent', t.accent);
    root.setProperty('--accent-strong', t.accentStrong);
    root.setProperty('--accent-soft', t.accentSoft);
    root.setProperty('--accent-border', t.accentBorder);
    els.themeNameMeta.textContent = t.name;

    document.querySelectorAll('.theme-orb').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.theme === config.theme);
    });
  }

  function syncIntroTexts() {
    els.introToText.textContent = `To: ${config.to}`;
    els.introPrompt.textContent = config.envelopeTitle;
    els.heartHintText.textContent = '轻触爱心';
  }

  function closeAllPopovers() {
    els.atmoPopover.classList.remove('open');
    els.trackPopover.classList.remove('open');
    els.btnAtmo.classList.remove('active');
    els.btnTracks.classList.remove('active');
  }

  /* ===========================================================
     BUILD DYNAMIC UI WIDGETS (Orbs, Presets, Thumbnails, Tracks)
     =========================================================== */

  function buildThemeOrbs(container) {
    container.innerHTML = '';
    Object.values(THEMES).forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-orb';
      btn.dataset.theme = t.id;
      btn.title = t.name;
      btn.setAttribute('aria-label', `配色 ${t.name}`);
      btn.style.background = t.swatch;
      btn.addEventListener('click', () => {
        config.theme = t.id;
        applyThemeVars();
        engine.applyConfigChanges({ rebuildBg: true });
      });
      container.appendChild(btn);
    });
  }

  function buildPresetChips() {
    els.presetChips.innerHTML = '';
    Object.values(FESTIVAL_PRESETS).forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-chip';
      btn.dataset.preset = p.id;
      btn.textContent = p.name;
      btn.addEventListener('click', () => {
        config.preset = p.id;
        config.envelopeTitle = p.envelopeTitle;
        config.letterLines = p.letterLines.join('\n');
        els.inpEnvTitle.value = config.envelopeTitle;
        els.inpLetter.value = config.letterLines;
        els.presetNameMeta.textContent = p.name;
        syncPresetChipActive();
      });
      els.presetChips.appendChild(btn);
    });
    syncPresetChipActive();
  }

  function syncPresetChipActive() {
    els.presetChips.querySelectorAll('.preset-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.preset === config.preset);
    });
    const p = FESTIVAL_PRESETS[config.preset] || FESTIVAL_PRESETS.newyear;
    els.presetNameMeta.textContent = p.name;
  }

  function buildDrawThumbnails() {
    const map = [
      { id: 'thumbWhale', bg: 'whale' },
      { id: 'thumbLantern', bg: 'lantern' },
      { id: 'thumbSakura', bg: 'sakura' },
    ];
    map.forEach(({ id, bg }) => {
      const target = document.getElementById(id);
      if (!target) return;
      const rendered = Backgrounds.buildDrawBg(160, 120, bg);
      const tctx = target.getContext('2d');
      tctx.clearRect(0, 0, 160, 120);
      tctx.drawImage(rendered, 0, 0, 160, 120);
    });

    // Classic color swatches
    els.classicSwatches.innerHTML = '';
    CLASSIC_DRAW_COLORS.forEach((cc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'classic-swatch-btn';
      btn.dataset.bg = cc.id;
      btn.innerHTML = `<span class="classic-dot" style="background:radial-gradient(circle at 35% 35%, ${cc.bg[0]}, ${cc.bg[1]}, ${cc.bg[2]})"></span><span>${cc.name}</span>`;
      btn.addEventListener('click', () => {
        config.drawBg = cc.id;
        syncAtmoSelections();
        closeAllPopovers();
        engine.applyConfigChanges({ replayDraw: true });
      });
      els.classicSwatches.appendChild(btn);
    });
  }

  function buildTrackList() {
    els.trackList.innerHTML = '';
    TRACKS.forEach((tr, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'track-item';
      btn.dataset.idx = String(idx);
      btn.innerHTML = `
        <div>
          <div class="track-name">${tr.name}</div>
          <div class="track-sub">${tr.sub}</div>
        </div>
        <span class="track-ind">${idx === audio.trackIndex ? '♫' : ''}</span>
      `;
      btn.addEventListener('click', () => {
        audio.setTrack(idx);
        syncMusicUI();
        showToast(`正在播放：${tr.name}`);
      });
      els.trackList.appendChild(btn);
    });
    syncMusicUI();
  }

  function syncMusicUI() {
    els.btnMusic.classList.toggle('active', audio.playing);
    els.trackList.querySelectorAll('.track-item').forEach((item) => {
      const idx = Number(item.dataset.idx);
      const isCur = idx === audio.trackIndex;
      item.classList.toggle('active', isCur);
      const ind = item.querySelector('.track-ind');
      if (ind) ind.textContent = isCur && audio.playing ? '♫' : (isCur ? '•' : '');
    });
  }

  function syncAtmoSelections() {
    els.roamModeGrid.querySelectorAll('.roam-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.roam === config.roamMode);
    });
    els.atmoPresetGrid.querySelectorAll('.atmo-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.atmo === config.atmosphere);
    });
    els.drawBgGrid.querySelectorAll('.bg-thumb-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.bg === config.drawBg);
    });
    els.classicSwatches.querySelectorAll('.classic-swatch-btn').forEach((c) => {
      c.classList.toggle('active', c.dataset.bg === config.drawBg);
    });
  }

  /* ===========================================================
     STAGE 1: ENVELOPE OPEN INTERACTION
     =========================================================== */
  function openEnvelopeFlow() {
    if (engine.stage !== 'intro') return;
    audio.start();
    audio.sfxSparkle();
    syncMusicUI();

    els.introOverlay.classList.add('is-opening');
    engine.triggerEnvelopeOpen();
    setTimeout(() => {
      els.introOverlay.classList.add('is-fading');
    }, 620);
  }

  els.envelopeStage.addEventListener('click', openEnvelopeFlow);
  els.openGiftBtn.addEventListener('click', openEnvelopeFlow);
  els.envelopeStage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') openEnvelopeFlow();
  });

  /* ===========================================================
     DOCK & POPOVER EVENTS
     =========================================================== */
  els.dockToggleBtn.addEventListener('click', () => {
    const willCollapse = !els.dockContainer.classList.contains('collapsed');
    els.dockContainer.classList.toggle('collapsed', willCollapse);
    if (willCollapse) closeAllPopovers();
  });

  els.btnReplay.addEventListener('click', () => {
    closeAllPopovers();
    engine.replayFromEnvelope();
  });

  els.btnPause.addEventListener('click', () => {
    engine.paused = !engine.paused;
    els.btnPause.classList.toggle('active', engine.paused);
    els.pauseLabel.textContent = engine.paused ? '继续' : '暂停';
  });

  els.btnMusic.addEventListener('click', () => {
    audio.toggle();
    syncMusicUI();
    showToast(audio.playing ? `音乐已开启 · ${TRACKS[audio.trackIndex].name}` : '音乐已静音');
  });

  els.btnTracks.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !els.trackPopover.classList.contains('open');
    closeAllPopovers();
    if (open) {
      els.trackPopover.classList.add('open');
      els.btnTracks.classList.add('active');
    }
  });

  els.btnAtmo.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !els.atmoPopover.classList.contains('open');
    closeAllPopovers();
    if (open) {
      els.atmoPopover.classList.add('open');
      els.btnAtmo.classList.add('active');
    }
  });

  // Roam modes
  els.roamModeGrid.querySelectorAll('.roam-card').forEach((card) => {
    card.addEventListener('click', () => {
      config.roamMode = card.dataset.roam;
      syncAtmoSelections();
      if (engine.stage !== 'cosmos') engine.enterCosmos();
      engine.setGatherHeart(false);
      syncHeartHintVisibility();
    });
  });

  // Atmosphere presets
  els.atmoPresetGrid.querySelectorAll('.atmo-card').forEach((card) => {
    card.addEventListener('click', () => {
      config.atmosphere = card.dataset.atmo;
      syncAtmoSelections();
      if (engine.stage !== 'cosmos') engine.enterCosmos();
    });
  });

  // Draw backgrounds -> immediate replay of heart drawing ("点选即重播绘心")
  els.drawBgGrid.querySelectorAll('.bg-thumb-card').forEach((card) => {
    card.addEventListener('click', () => {
      config.drawBg = card.dataset.bg;
      syncAtmoSelections();
      closeAllPopovers();
      engine.applyConfigChanges({ replayDraw: true });
    });
  });

  els.classicToggleBtn.addEventListener('click', () => {
    const open = els.classicSwatches.classList.toggle('open');
    els.classicToggleBtn.classList.toggle('open', open);
  });

  /* ===========================================================
     LETTER MODAL ("信笺")
     =========================================================== */
  let letterTimers = [];
  function openLetterModal() {
    closeAllPopovers();
    const preset = FESTIVAL_PRESETS[config.preset] || FESTIVAL_PRESETS.newyear;
    els.letterTag.textContent = `✦ ${preset.letterTag} ✦`;
    els.letterTo.textContent = `TO: ${config.to}`;
    els.letterSign.textContent = `—— ${config.from}`;
    els.letterBackdrop.classList.add('open');
    syncHeartHintVisibility();
    playLetterReveal();
  }

  function playLetterReveal() {
    letterTimers.forEach(clearTimeout);
    letterTimers = [];
    const rawLines = (config.letterLines || '').split('\n');
    els.letterBody.innerHTML = '';
    els.letterBody.scrollTop = 0;
    let visibleIdx = 0;
    rawLines.forEach((raw) => {
      const line = raw.trim();
      if (!line) {
        const gap = document.createElement('div');
        gap.className = 'letter-stanza-gap';
        els.letterBody.appendChild(gap);
        return;
      }
      const p = document.createElement('div');
      p.className = 'letter-line';
      p.textContent = line;
      els.letterBody.appendChild(p);
      const delay = 140 + visibleIdx * 230;
      visibleIdx++;
      const t = setTimeout(() => p.classList.add('revealed'), delay);
      letterTimers.push(t);
    });
  }

  function triggerHeartToLetter() {
    engine.pulseHeartTapBurst();
    audio.sfxSparkle();
    setTimeout(() => openLetterModal(), 180);
  }

  els.btnLetter.addEventListener('click', openLetterModal);
  els.heartHintPill.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerHeartToLetter();
  });
  els.letterEmblemBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.sfxFirework();
    engine.pulseHeartTapBurst();
    playLetterReveal();
  });
  els.letterBackdrop.addEventListener('click', (e) => {
    if (e.target === els.letterBackdrop) {
      els.letterBackdrop.classList.remove('open');
      syncHeartHintVisibility();
    }
  });

  /* ===========================================================
     CUSTOMIZE MODAL ("定制") + SHARE LINK + QR + PNG EXPORT
     =========================================================== */
  function openCustomModal() {
    closeAllPopovers();
    els.inpTo.value = config.to;
    els.inpFrom.value = config.from;
    els.inpEnvTitle.value = config.envelopeTitle;
    els.inpLetter.value = config.letterLines;
    els.inpCustomPhrases.value = config.customPhrases || '';
    els.rngDensity.value = config.density;
    els.rngSpeed.value = config.speed;
    els.rngParticles.value = config.particleBoost;
    els.rngFontScale.value = config.fontScale;
    els.chkAutoRotate.checked = !!config.autoRotate;
    updateSliderLabels();
    syncPresetChipActive();
    refreshShareLink();
    els.customBackdrop.classList.add('open');
    syncHeartHintVisibility();
  }

  function updateSliderLabels() {
    els.valDensity.textContent = `${Math.round(config.density * 100)}%`;
    els.valSpeed.textContent = `${Number(config.speed).toFixed(1)}x`;
    els.valParticles.textContent = `${Math.round(config.particleBoost * 100)}%`;
    els.valFontScale.textContent = `${Math.round(config.fontScale * 100)}%`;
  }

  function readDraftInputsToConfig() {
    config.to = els.inpTo.value.trim() || '蓓蓓';
    config.from = els.inpFrom.value.trim() || '一直陪在你身边的我';
    config.envelopeTitle = els.inpEnvTitle.value.trim() || '是否要收下这份新年礼物？';
    config.letterLines = els.inpLetter.value.trim() || FESTIVAL_PRESETS[config.preset].letterLines.join('\n');
    config.customPhrases = els.inpCustomPhrases.value.trim();
    syncIntroTexts();
  }

  function buildShareUrl() {
    readDraftInputsToConfig();
    const base = window.location.href.split('#')[0].split('?')[0];
    const code = encodeShareConfig(config);
    return code ? `${base}#c=${code}` : base;
  }

  function refreshShareLink() {
    const url = buildShareUrl();
    els.shareUrlInput.value = url;
    MiniQR.renderToCanvas(els.shareQrCanvas, url);
  }

  els.btnCustom.addEventListener('click', openCustomModal);
  els.customCloseBtn.addEventListener('click', () => {
    els.customBackdrop.classList.remove('open');
    syncHeartHintVisibility();
  });
  els.customBackdrop.addEventListener('click', (e) => {
    if (e.target === els.customBackdrop) {
      els.customBackdrop.classList.remove('open');
      syncHeartHintVisibility();
    }
  });

  document.querySelectorAll('.cm-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.cm-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.cm-pane').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      const target = document.getElementById(`pane-${tab.dataset.tab}`);
      if (target) target.classList.add('active');
      if (tab.dataset.tab === 'share') refreshShareLink();
    });
  });

  els.rngDensity.addEventListener('input', () => {
    config.density = parseFloat(els.rngDensity.value);
    updateSliderLabels();
    engine.applyConfigChanges({ rebuildWords: true });
  });
  els.rngSpeed.addEventListener('input', () => {
    config.speed = parseFloat(els.rngSpeed.value);
    updateSliderLabels();
  });
  els.rngParticles.addEventListener('input', () => {
    config.particleBoost = parseFloat(els.rngParticles.value);
    updateSliderLabels();
  });
  els.rngFontScale.addEventListener('input', () => {
    config.fontScale = parseFloat(els.rngFontScale.value);
    updateSliderLabels();
  });
  els.chkAutoRotate.addEventListener('change', () => {
    config.autoRotate = els.chkAutoRotate.checked;
  });

  els.copyShareBtn.addEventListener('click', async () => {
    const url = buildShareUrl();
    els.shareUrlInput.value = url;
    try {
      await navigator.clipboard.writeText(url);
      showToast('专属链接已复制，快发给 TA 吧');
    } catch {
      els.shareUrlInput.select();
      document.execCommand('copy');
      showToast('专属链接已复制');
    }
  });

  els.savePngBtn.addEventListener('click', () => {
    try {
      const exp = document.createElement('canvas');
      exp.width = canvas.width;
      exp.height = canvas.height;
      const ectx = exp.getContext('2d');
      const bg = document.getElementById('bgCanvas');
      if (bg && engine.stage !== 'drawing') ectx.drawImage(bg, 0, 0, exp.width, exp.height);
      ectx.drawImage(canvas, 0, 0);
      const dataUrl = exp.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `2027-starry-blessing-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('画面已保存为 PNG');
    } catch {
      showToast('请长按或截屏保存当前画面');
    }
  });

  els.applyReplayBtn.addEventListener('click', () => {
    const url = buildShareUrl();
    try {
      if (window.location.protocol !== 'file:') {
        history.replaceState(null, '', url);
      }
    } catch { /* ignore */ }
    els.customBackdrop.classList.remove('open');
    syncHeartHintVisibility();
    engine.applyConfigChanges({ rebuildWords: true, rebuildBg: true });
    engine.replayFromEnvelope();
    showToast('已应用定制并重新启封');
  });

  /* ===========================================================
     GESTURE MODE + TOUCH INTERACTIONS + OPTIONAL CAMERA TRACKER
     =========================================================== */
  let camStream = null;
  let camTimer = null;
  let prevFrameData = null;

  function stopCameraTracking() {
    if (camTimer) { clearInterval(camTimer); camTimer = null; }
    if (camStream) {
      camStream.getTracks().forEach((tr) => tr.stop());
      camStream = null;
    }
    els.camPreview.classList.remove('active');
    els.gActCam.classList.remove('active');
    prevFrameData = null;
  }

  async function toggleCameraTracking() {
    if (camStream) {
      stopCameraTracking();
      setGestureStatus('移动手掌旋转');
      showToast('已关闭摄像头追踪，可继续触控互动');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('当前环境不支持摄像头，已启用触控手势');
      return;
    }
    try {
      camStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 160, height: 120 },
        audio: false,
      });
      els.camPreview.srcObject = camStream;
      els.camPreview.classList.add('active');
      els.gActCam.classList.add('active');
      setGestureStatus('请举起一只手');
      showToast('摄像头手势已开启：左右挥手旋转');

      const probe = document.createElement('canvas');
      probe.width = 48;
      probe.height = 36;
      const pctx = probe.getContext('2d', { willReadFrequently: true });

      camTimer = setInterval(() => {
        if (!camStream || els.camPreview.readyState < 2) return;
        pctx.drawImage(els.camPreview, 0, 0, 48, 36);
        const cur = pctx.getImageData(0, 0, 48, 36).data;
        if (prevFrameData) {
          let sumX = 0, sumY = 0, count = 0;
          for (let y = 0; y < 36; y++) {
            for (let x = 0; x < 48; x++) {
              const idx = (y * 48 + x) * 4;
              const diff = Math.abs(cur[idx] - prevFrameData[idx]) + Math.abs(cur[idx + 1] - prevFrameData[idx + 1]);
              if (diff > 48) {
                sumX += (48 - x); // mirrored
                sumY += y;
                count++;
              }
            }
          }
          if (count > 26) {
            const cx = sumX / count / 48; // 0..1
            const cy = sumY / count / 36;
            const dx = cx - 0.5;
            const dy = cy - 0.5;
            engine.velYaw += dx * 2.8;
            engine.velPitch += dy * 1.4;
            if (Math.abs(dx) > Math.abs(dy)) {
              setGestureStatus(dx < -0.1 ? '移动手掌 · 向左' : (dx > 0.1 ? '移动手掌 · 向右' : '移动手掌 · 回正'));
            } else {
              setGestureStatus(dy < -0.1 ? '移动手掌 · 向上' : (dy > 0.1 ? '移动手掌 · 向下' : '移动手掌 · 回正'));
            }
          }
        }
        prevFrameData = new Uint8ClampedArray(cur);
      }, 95);
    } catch {
      showToast('未获得摄像头权限，可直接使用触控或快捷按钮');
    }
  }

  function setGestureMode(active) {
    engine.gestureActive = active;
    els.btnGesture.classList.toggle('active', active);
    els.gestureHud.classList.toggle('visible', active && engine.stage === 'cosmos');
    if (active) {
      if (engine.stage !== 'cosmos') engine.enterCosmos();
      els.gestureHud.classList.add('visible');
      setGestureStatus('移动手掌旋转');
    } else {
      stopCameraTracking();
      engine.setGatherHeart(false);
      engine.caughtText = null;
      els.gActGather.classList.remove('active');
    }
  }

  els.btnGesture.addEventListener('click', () => {
    setGestureMode(!engine.gestureActive);
  });
  els.gestureCloseBtn.addEventListener('click', () => setGestureMode(false));
  els.gesturePillToggle.addEventListener('click', () => {
    els.gestureQuickBar.classList.toggle('collapsed');
  });

  els.gActGather.addEventListener('click', () => {
    const next = !engine.gatherMode;
    engine.setGatherHeart(next);
    els.gActGather.classList.toggle('active', next);
    syncHeartHintVisibility();
    setGestureStatus(next ? '握拳 · 聚心' : '张掌 · 散开');
    if (!next) {
      setTimeout(() => {
        if (!engine.gatherMode && !engine.caughtText) setGestureStatus('移动手掌旋转');
      }, 1600);
    }
  });

  els.gActCatch.addEventListener('click', () => {
    els.gActGather.classList.remove('active');
    engine.catchBlessing();
  });

  els.gActFirework.addEventListener('click', () => {
    engine.setGatherHeart(false);
    els.gActGather.classList.remove('active');
    engine.releaseCaughtAndFirework();
  });

  els.gActCam.addEventListener('click', toggleCameraTracking);

  /* ===========================================================
     CANVAS POINTER / TOUCH GESTURES (Drag Rotate, Tap Catch, Long-Press Gather, Double-Tap Firework)
     =========================================================== */
  let pointerDown = false;
  let downX = 0, downY = 0;
  let lastX = 0, lastY = 0;
  let movedDist = 0;
  let longPressTimer = null;
  let triggeredLongPress = false;
  let lastTapTime = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (engine.stage !== 'cosmos') return;
    closeAllPopovers();
    pointerDown = true;
    engine.dragging = true;
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    movedDist = 0;
    triggeredLongPress = false;

    if (longPressTimer) clearTimeout(longPressTimer);
    longPressTimer = setTimeout(() => {
      if (pointerDown && movedDist < 12 && !engine.caughtText) {
        triggeredLongPress = true;
        engine.setGatherHeart(true);
        els.gActGather.classList.add('active');
        syncHeartHintVisibility();
        if (engine.gestureActive) setGestureStatus('握拳 · 聚心');
      }
    }, 440);
  });

  window.addEventListener('pointermove', (e) => {
    if (!pointerDown || engine.stage !== 'cosmos') return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    movedDist += Math.hypot(dx, dy);

    if (movedDist > 8 && longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }

    const sensitivity = window.innerWidth < 640 ? 0.0068 : 0.0045;
    engine.yaw += dx * sensitivity;
    engine.pitch += dy * sensitivity * 0.72;
    engine.velYaw = dx * sensitivity * 16;
    engine.velPitch = dy * sensitivity * 10;

    if (engine.gestureActive && !engine.gatherMode && !engine.caughtText && movedDist > 14) {
      if (Math.abs(dx) > Math.abs(dy)) {
        setGestureStatus(dx < 0 ? '移动手掌 · 向左' : '移动手掌 · 向右');
      } else {
        setGestureStatus(dy < 0 ? '移动手掌 · 向上' : '移动手掌 · 向下');
      }
    }
  });

  function finishPointer(e) {
    if (!pointerDown) return;
    pointerDown = false;
    engine.dragging = false;
    if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }

    if (triggeredLongPress) {
      engine.setGatherHeart(false);
      els.gActGather.classList.remove('active');
      syncHeartHintVisibility();
      if (engine.gestureActive) setGestureStatus('张掌 · 散开');
      return;
    }

    if (movedDist < 12 && engine.stage === 'cosmos') {
      // If a blessing is currently caught -> release into Heart Firework!
      if (engine.caughtText) {
        engine.releaseCaughtAndFirework();
        return;
      }
      // If currently gathered -> release back to cosmos
      if (engine.gatherMode) {
        engine.setGatherHeart(false);
        els.gActGather.classList.remove('active');
        syncHeartHintVisibility();
        if (engine.gestureActive) setGestureStatus('张掌 · 散开');
        return;
      }
      // Priority 1: Tap directly on the glowing central 3D particle heart -> open warm letter to 蓓蓓!
      if (engine.hitTestCenterHeart(e.clientX, e.clientY)) {
        triggerHeartToLetter();
        return;
      }

      // Double-tap elsewhere -> heart firework at tap point
      const now = Date.now();
      if (now - lastTapTime < 300) {
        lastTapTime = 0;
        engine.spawnHeartFirework(e.clientX, e.clientY);
        audio.sfxFirework();
        return;
      }
      lastTapTime = now;

      // Single-tap on a floating blessing -> catch blessing card!
      const hit = engine.hitTestWord(e.clientX, e.clientY);
      if (hit) {
        engine.catchBlessing(hit.text);
      }
    } else if (engine.gestureActive && !engine.gatherMode && !engine.caughtText) {
      setTimeout(() => {
        if (!pointerDown && !engine.gatherMode && !engine.caughtText) {
          setGestureStatus('移动手掌旋转');
        }
      }, 900);
    }
  }

  window.addEventListener('pointerup', finishPointer);
  window.addEventListener('pointercancel', finishPointer);

  // Close popovers when clicking outside
  document.addEventListener('click', (e) => {
    const insidePop = els.atmoPopover.contains(e.target) || els.trackPopover.contains(e.target);
    const onBtn = els.btnAtmo.contains(e.target) || els.btnTracks.contains(e.target);
    if (!insidePop && !onBtn) closeAllPopovers();
  });

  // Resize listener
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => engine.resize(), 120);
  });

  // Re-hydrate if share link hash changes in the same browser tab
  window.addEventListener('hashchange', () => {
    const fresh = decodeShareConfig();
    Object.assign(config, fresh);
    applyThemeVars();
    syncIntroTexts();
    syncPresetChipActive();
    syncAtmoSelections();
    engine.applyConfigChanges({ rebuildWords: true, rebuildBg: true });
    engine.replayFromEnvelope();
  });

  // WeChat audio unlock bridge
  document.addEventListener('WeixinJSBridgeReady', () => {
    audio.ensureCtx();
  }, false);

  // Initial hydration
  buildThemeOrbs(els.dockThemeOrbs);
  buildThemeOrbs(els.customThemeOrbs);
  buildPresetChips();
  buildDrawThumbnails();
  buildTrackList();
  applyThemeVars();
  syncIntroTexts();
  syncAtmoSelections();

  // Expose lightweight debug hook for automated QA inspection
  window.__STARRY_APP__ = {
    getState: () => ({
      stage: engine.stage,
      stageTime: engine.stageTime,
      roamMode: config.roamMode,
      atmosphere: config.atmosphere,
      drawBg: config.drawBg,
      theme: config.theme,
      preset: config.preset,
      gatherMode: engine.gatherMode,
      caughtText: engine.caughtText,
      gestureActive: engine.gestureActive,
      paused: engine.paused,
      musicPlaying: audio.playing,
    }),
    getFps: () => engine.getFpsStats(),
    jumpToStage: (st) => {
      if (st === 'cosmos') engine.enterCosmos();
      else if (st === 'drawing') engine.startHeartDrawing();
      else if (st === 'intro') engine.replayFromEnvelope();
    },
  };
})();
