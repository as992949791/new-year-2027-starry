/* Self-contained Web Audio romantic music box / piano / celestial pad synthesizer + SFX */
const TRACKS = [
  {
    id: 'starlight',
    name: '星河漫步',
    sub: '暖心八音盒 · 温柔疗愈',
    bpm: 74,
    timbre: 'musicbox',
    chords: [
      [261.63, 329.63, 392.00], // C
      [220.00, 261.63, 329.63], // Am
      [174.61, 220.00, 261.63], // F
      [196.00, 246.94, 293.66], // G
    ],
    melody: [
      523.25, 659.25, 783.99, 659.25, 783.99, 880.00, 783.99, 0,
      659.25, 587.33, 523.25, 587.33, 659.25, 0, 523.25, 0,
      440.00, 523.25, 659.25, 587.33, 523.25, 440.00, 523.25, 0,
      587.33, 659.25, 783.99, 659.25, 587.33, 0, 523.25, 0
    ]
  },
  {
    id: 'snowynight',
    name: '岁末雪夜',
    sub: '柔光钢琴 · 宁静守岁',
    bpm: 66,
    timbre: 'piano',
    chords: [
      [293.66, 369.99, 440.00], // D
      [246.94, 293.66, 369.99], // Bm
      [196.00, 246.94, 293.66], // G
      [220.00, 277.18, 329.63], // A
    ],
    melody: [
      587.33, 739.99, 880.00, 739.99, 659.25, 587.33, 739.99, 0,
      493.88, 587.33, 739.99, 659.25, 587.33, 0, 493.88, 0,
      392.00, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 0,
      440.00, 554.37, 659.25, 739.99, 659.25, 0, 587.33, 0
    ]
  },
  {
    id: 'fireworks',
    name: '烟火向星辰',
    sub: '梦幻星铃 · 轻快心动',
    bpm: 86,
    timbre: 'celesta',
    chords: [
      [261.63, 329.63, 392.00],
      [196.00, 246.94, 392.00],
      [220.00, 261.63, 329.63],
      [174.61, 220.00, 261.63],
    ],
    melody: [
      783.99, 659.25, 523.25, 659.25, 783.99, 1046.50, 880.00, 783.99,
      659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 0,
      659.25, 523.25, 440.00, 523.25, 659.25, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 0, 523.25, 0
    ]
  },
  {
    id: 'ocean',
    name: '奔赴山海',
    sub: '空灵弦光 · 浪漫映画',
    bpm: 62,
    timbre: 'pad',
    chords: [
      [233.08, 293.66, 349.23], // Bb
      [196.00, 233.08, 293.66], // Gm
      [155.56, 196.00, 233.08], // Eb
      [174.61, 220.00, 261.63], // F
    ],
    melody: [
      466.16, 587.33, 698.46, 587.33, 698.46, 783.99, 698.46, 0,
      587.33, 523.25, 466.16, 523.25, 587.33, 0, 392.00, 0,
      466.16, 523.25, 587.33, 698.46, 587.33, 523.25, 466.16, 0,
      523.25, 587.33, 698.46, 587.33, 523.25, 0, 466.16, 0
    ]
  }
];

class CosmicAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.playing = false;
    this.trackIndex = 0;
    this.step = 0;
    this.timer = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.24;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  start() {
    if (!this.ensureCtx()) return;
    if (this.playing) return;
    this.playing = true;
    this.scheduleLoop();
  }

  stop() {
    this.playing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  toggle() {
    if (this.playing) this.stop();
    else this.start();
    return this.playing;
  }

  setTrack(idx) {
    this.trackIndex = idx % TRACKS.length;
    this.step = 0;
    if (this.playing) {
      if (this.timer) clearInterval(this.timer);
      this.scheduleLoop();
    } else {
      this.start();
    }
  }

  scheduleLoop() {
    if (this.timer) clearInterval(this.timer);
    const track = TRACKS[this.trackIndex];
    const stepMs = (60 / track.bpm / 2) * 1000;
    this.playStep();
    this.timer = setInterval(() => {
      if (!this.playing) return;
      this.playStep();
    }, stepMs);
  }

  playStep() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const track = TRACKS[this.trackIndex];
    const now = this.ctx.currentTime;
    const s = this.step % track.melody.length;

    // Pad / chord every 8 eighth-notes
    if (s % 8 === 0) {
      const chordIdx = Math.floor(s / 8) % track.chords.length;
      const chord = track.chords[chordIdx];
      chord.forEach((freq) => {
        this.playVoice(freq, now, 3.1, track.timbre === 'pad' ? 0.085 : 0.055, 'sine', 0.35);
      });
    }

    const note = track.melody[s];
    if (note > 0) {
      if (track.timbre === 'musicbox') {
        this.playVoice(note, now, 1.5, 0.14, 'sine', 0.012);
        this.playVoice(note * 2, now, 0.55, 0.045, 'triangle', 0.008);
      } else if (track.timbre === 'piano') {
        this.playVoice(note, now, 1.8, 0.13, 'triangle', 0.015);
        this.playVoice(note * 0.5, now, 1.3, 0.05, 'sine', 0.02);
      } else if (track.timbre === 'celesta') {
        this.playVoice(note, now, 1.15, 0.12, 'sine', 0.008);
        this.playVoice(note * 3, now, 0.35, 0.025, 'sine', 0.005);
      } else {
        this.playVoice(note, now, 2.2, 0.11, 'sine', 0.14);
        this.playVoice(note * 1.5, now, 1.6, 0.03, 'triangle', 0.18);
      }
    }
    this.step++;
  }

  playVoice(freq, startTime, duration, peakGain, type, attack) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  sfxSparkle() {
    if (!this.ensureCtx() || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this.playVoice(f, now + i * 0.055, 0.65, 0.075, 'sine', 0.01);
    });
  }

  sfxFirework() {
    if (!this.ensureCtx() || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playVoice(f, now + i * 0.03, 0.9, 0.06, 'triangle', 0.008);
    });
  }

  sfxCatch() {
    if (!this.ensureCtx() || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.playVoice(659.25, now, 0.5, 0.08, 'sine', 0.01);
    this.playVoice(987.77, now + 0.06, 0.8, 0.08, 'sine', 0.01);
  }
}
