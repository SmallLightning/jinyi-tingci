// 《锦衣听辞》声场统一版中国古典民乐 & 交互音效引擎
// BGM（温润中低频古琴/洞箫/堂鼓）与 SFX（同调 D 五声清亮玉磬/泛音古筝/紫檀木）共享同一古殿混响空间
// 彻底消除音乐与音效的音色割裂感，同时保持高辨识度与零像素杂音

const PENTA = {
  D3: 146.83, E3: 164.81, Fs3: 185.00, A3: 220.00, B3: 246.94,
  D4: 293.66, E4: 329.63, Fs4: 369.99, A4: 440.00, B4: 493.88,
  D5: 587.33, E5: 659.25, Fs5: 739.99, A5: 880.00,
};

const MELODIES = {
  // 主界面：堂皇大气的宫廷雅乐（高位古筝+玉磬泛音+宏亮五声上行）
  menu: [
    PENTA.D5, null, PENTA.B4, PENTA.A4, PENTA.D5, null, PENTA.E5, null,
    PENTA.Fs5, null, PENTA.E5, PENTA.D5, PENTA.B4, null, PENTA.A4, null,
    PENTA.A4, PENTA.B4, PENTA.D5, null, PENTA.E5, PENTA.D5, PENTA.B4, PENTA.A4,
    PENTA.Fs4, null, PENTA.A4, PENTA.B4, PENTA.D5, null, null, null,
  ],
  // 第一幕提灯夜勘：幽暗低沉的深夜古琴+洞箫悬疑氛围
  explore: [
    PENTA.A3, null, null, PENTA.B3, PENTA.D4, null, PENTA.B3, null,
    PENTA.A3, null, PENTA.E3, null, PENTA.Fs3, null, null, null,
    PENTA.E4, null, PENTA.D4, null, PENTA.B3, null, PENTA.A3, null,
    PENTA.B3, null, PENTA.A3, PENTA.Fs3, PENTA.E3, null, null, null,
  ],
  trial: [
    PENTA.D4, PENTA.E4, PENTA.Fs4, null, PENTA.A4, null, PENTA.B4, PENTA.A4,
    PENTA.Fs4, null, PENTA.E4, PENTA.D4, PENTA.B3, null, PENTA.D4, null,
    PENTA.A4, null, PENTA.B4, PENTA.D5, PENTA.B4, PENTA.A4, PENTA.Fs4, null,
    PENTA.E4, PENTA.Fs4, PENTA.A4, null, PENTA.D4, null, null, null,
  ],
  climax: [
    PENTA.A4, null, PENTA.B4, PENTA.A4, PENTA.Fs4, PENTA.E4, PENTA.D4, null,
    PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5, PENTA.B4, PENTA.A4, PENTA.Fs4, null,
    PENTA.D5, PENTA.B4, PENTA.A4, PENTA.Fs4, PENTA.E4, PENTA.Fs4, PENTA.A4, null,
    PENTA.E4, PENTA.D4, PENTA.B3, PENTA.D4, PENTA.A3, null, PENTA.D4, null,
  ],
  chase: [
    PENTA.D5, PENTA.A4, PENTA.B4, PENTA.D5, PENTA.E5, PENTA.D5, PENTA.B4, PENTA.A4,
    PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.A4, PENTA.Fs4, PENTA.E4, PENTA.D4, PENTA.E4,
    PENTA.A4, PENTA.B4, PENTA.D5, PENTA.E5, PENTA.Fs5, PENTA.E5, PENTA.D5, PENTA.B4,
    PENTA.A4, PENTA.Fs4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5, null,
  ],
};

function createWarmPluckBuffer(ctx, freq, duration = 2.6, softness = 0.28, damping = 0.9965) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * duration);
  const buffer = ctx.createBuffer(1, len, sr);
  const out = buffer.getChannelData(0);

  const period = Math.max(4, Math.round(sr / freq));
  const ring = new Float32Array(period);

  let smooth = 0;
  for (let i = 0; i < period; i += 1) {
    const raw = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / period);
    smooth = smooth * (1 - softness) + raw * softness;
    ring[i] = smooth;
  }

  let idx = 0;
  let lp = 0;
  for (let i = 0; i < len; i += 1) {
    const nextIdx = (idx + 1) % period;
    const avg = 0.5 * (ring[idx] + ring[nextIdx]) * damping;
    ring[idx] = avg;
    lp = lp * 0.3 + avg * 0.7;
    out[i] = lp * 1.45;
    idx = nextIdx;
  }
  return buffer;
}

class UnifiedMingAudioEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.reverb = null;
    this.pluckCache = new Map();
    this.mode = 'explore';
    this.started = false;
    this.step = 0;
    this.timer = null;
    this.lastHoverAt = 0;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.16;
      compressor.connect(this.ctx.destination);

      this.master = this.ctx.createGain();
      this.master.gain.value = 1.65;
      this.master.connect(compressor);

      // BGM 与 SFX 共享同一大殿混响空间，听感浑然一体
      this.reverb = this._createHallReverb(this.ctx, 2.0, 2.6);
      const reverbWet = this.ctx.createGain();
      reverbWet.gain.value = 0.36;
      this.reverb.connect(reverbWet).connect(this.master);

      // BGM 走暖中低频铺底，追捕/无尽模式下自动放开高频滤波让战鼓与快拨古筝极具爆发力
      this.musicTone = this.ctx.createBiquadFilter();
      this.musicTone.type = 'lowpass';
      this.musicTone.frequency.value = 1580;
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.56;
      this.musicGain.connect(this.musicTone);
      this.musicTone.connect(this.master);
      this.musicTone.connect(this.reverb);

      // SFX 走清晰透亮前景，同调民乐乐器家族，识别度极高且完全不割裂
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.05;
      this.sfxGain.connect(this.master);
      this.sfxGain.connect(this.reverb);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createHallReverb(ctx, seconds = 2.0, decay = 2.6) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = impulse;
    return conv;
  }

  _getPluck(freq, type = 'guzheng') {
    const key = `${type}_${Math.round(freq * 10)}`;
    if (!this.pluckCache.has(key)) {
      const cfg =
        type === 'guqin'
          ? { dur: 3.0, soft: 0.22, damp: 0.9972 }
          : { dur: 2.3, soft: 0.38, damp: 0.9962 };
      this.pluckCache.set(key, createWarmPluckBuffer(this.ctx, freq, cfg.dur, cfg.soft, cfg.damp));
    }
    return this.pluckCache.get(key);
  }

  playString(freq, type = 'guzheng', vol = 0.34, delay = 0, target = 'music') {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._getPluck(freq, type);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = target === 'sfx' ? 2900 : type === 'guqin' ? 1450 : 2000;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + src.buffer.duration);

    src.connect(filter).connect(gain).connect(target === 'sfx' ? this.sfxGain : this.musicGain);
    src.start(t);
  }

  // 青玉编磬（清越圆润的钟磬泛音，用作所有交互反馈的标志性国风音色）
  _playJadeChime(freq, vol = 0.24, dur = 0.65, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, t);

    const g2 = ctx.createGain();
    g2.gain.value = 0.18;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc1.connect(gain);
    osc2.connect(g2).connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
  }

  playGuzhengGliss(ascending = true, vol = 0.22, target = 'sfx') {
    const notes = [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5, PENTA.E5];
    const seq = ascending ? notes : [...notes].reverse();
    seq.forEach((f, idx) => {
      this.playString(f, 'guzheng', vol * (0.75 + idx * 0.05), idx * 0.046, target);
    });
  }

  _playXiao(t, freq, dur = 2.8, vol = 0.12) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.22);

    vib.frequency.value = 4.5;
    vibGain.gain.value = 2.0;
    vib.connect(vibGain).connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = freq * 1.8;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.55);
    gain.gain.setValueAtTime(vol * 0.85, t + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + dur);

    osc.connect(filter).connect(gain).connect(this.musicGain);
    osc.start(t);
    vib.start(t);
    osc.stop(t + dur + 0.06);
    vib.stop(t + dur + 0.06);
  }

  _playTanggu(t, vol = 0.3, target = 'music') {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.26);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
    osc.connect(gain).connect(target === 'sfx' ? this.sfxGain : this.musicGain);
    osc.start(t);
    osc.stop(t + 0.44);
  }

  _playWarGong(t, vol = 0.24) {
    const ctx = this.ctx;
    if (!ctx) return;
    [110, 165, 247, 330].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t + 0.9);
      const amp = vol / (i + 1);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(amp, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0006, t + 1.15);
      osc.connect(gain).connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  startMusic(mode = 'explore') {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.started) {
      this.setMode(mode);
      return;
    }
    this.mode = mode;
    this.started = true;
    this._applyModeTone(mode);
    if (mode === 'chase') {
      this._playWarGong(ctx.currentTime, 0.28);
    } else {
      this.playGuzhengGliss(true, 0.18, 'music');
    }
    this._scheduleLoop();
  }

  _applyModeTone(mode) {
    if (!this.ctx || !this.musicTone || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const freq = mode === 'chase' ? 3200 : mode === 'climax' ? 2300 : mode === 'menu' ? 2100 : 1500;
    const gain = mode === 'chase' ? 0.72 : mode === 'climax' ? 0.62 : 0.54;
    this.musicTone.frequency.setTargetAtTime(freq, now, 0.12);
    this.musicGain.gain.setTargetAtTime(gain, now, 0.12);
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
    this._applyModeTone(mode);
    if (this.started && this.timer) {
      clearInterval(this.timer);
      if (mode === 'menu') {
        this.playGuzhengGliss(true, 0.2, 'music');
      } else if (mode === 'chase' && this.ctx) {
        this._playWarGong(this.ctx.currentTime, 0.28);
      }
      this._scheduleLoop();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 1.65 : 0.0001, this.ctx.currentTime, 0.08);
    }
    if (this.enabled && !this.started) {
      this.startMusic(this.mode);
    }
    return this.enabled;
  }

  _playClapper(t, vol = 0.16) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.045);
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 2.4;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.065);
    osc.connect(filter).connect(gain).connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  _scheduleLoop() {
    const intervalMs =
      this.mode === 'chase' ? 185 : this.mode === 'climax' ? 305 : this.mode === 'trial' ? 430 : this.mode === 'menu' ? 470 : 660;
    this.timer = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
        return;
      }
      if (this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const seq = MELODIES[this.mode] || MELODIES.explore;
      const note = seq[this.step % seq.length];

      if (note) {
        const inst = this.mode === 'explore' ? 'guqin' : 'guzheng';
        const vol = this.mode === 'chase' ? 0.36 : this.mode === 'menu' ? 0.32 : this.mode === 'climax' ? 0.34 : 0.28;
        this.playString(note, inst, vol, 0, 'music');
      }

      if (this.mode === 'menu') {
        // 主界面专属宫廷礼乐：每隔 8 拍清越玉磬泛音 + 沉厚低音古琴，与提灯夜勘形成鲜明听觉对比
        if (this.step % 8 === 0) {
          this.playString((this.step / 8) % 2 === 0 ? PENTA.D3 : PENTA.A3, 'guqin', 0.38, 0, 'music');
          this._playJadeChime((this.step / 8) % 2 === 0 ? PENTA.D5 : PENTA.A5, 0.12, 1.4, 0.04);
        }
        if (this.step % 16 === 0) {
          this._playTanggu(now, 0.22, 'music');
        }
      } else if (this.mode === 'chase') {
        // 追捕/无尽战神节奏：重锤战鼓 + 切分急鼓 + 檀板疾打 + 16拍青铜大锣爆发！
        if (this.step % 16 === 0) {
          this._playWarGong(now, 0.24);
          this.playString(PENTA.D5, 'guzheng', 0.36, 0.04, 'music');
        }
        if (this.step % 4 === 0) {
          this._playTanggu(now, 0.52, 'music');
          const bass = (this.step / 4) % 2 === 0 ? PENTA.D3 : PENTA.A3;
          this.playString(bass, 'guqin', 0.46, 0, 'music');
        } else if (this.step % 4 === 2 || this.step % 8 === 7) {
          this._playTanggu(now, 0.36, 'music');
        } else if (this.step % 2 === 1) {
          this._playClapper(now, 0.2);
        }
        if (this.step % 8 === 4) {
          this._playXiao(now, PENTA.A4, 0.9, 0.14);
        }
      } else {
        if (this.step % 8 === 0) {
          const bass = (this.step / 8) % 2 === 0 ? PENTA.D3 : PENTA.A3;
          this.playString(bass, 'guqin', 0.36, 0, 'music');
        }

        if (this.step % 16 === 4) {
          const xiaoPool = [PENTA.D4, PENTA.A4, PENTA.Fs4, PENTA.E4];
          const f = xiaoPool[Math.floor(this.step / 16) % xiaoPool.length];
          this._playXiao(now, f, this.mode === 'explore' ? 3.0 : 2.2, 0.12);
        }

        if (this.step > 0 && this.step % 32 === 0 && this.mode !== 'climax') {
          this.playGuzhengGliss(true, 0.14, 'music');
        }

        if (this.mode === 'trial' && this.step % 8 === 0) {
          this._playTanggu(now, 0.25, 'music');
        } else if (this.mode === 'climax' && this.step % 4 === 0) {
          this._playTanggu(now, 0.32, 'music');
        }
      }

      this.step += 1;
    }, intervalMs);
  }

  // ===== 声场统一的国风乐器交互音效 =====
  playClick() {
    this._playJadeChime(PENTA.A4, 0.16, 0.28);
  }

  playHover() {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 100) return;
    this.lastHoverAt = nowMs;
    this._playJadeChime(PENTA.E5, 0.08, 0.22);
  }

  // 展卷/切换案卷：轻柔双音泛音，与古琴配乐完全同源
  playPaper() {
    this.playString(PENTA.D5, 'guqin', 0.18, 0, 'sfx');
    this._playJadeChime(PENTA.A4, 0.12, 0.32, 0.05);
  }

  playInspectProgress(pct) {
    const ladder = [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5];
    const idx = Math.min(ladder.length - 1, Math.floor((pct / 100) * ladder.length));
    this._playJadeChime(ladder[idx], 0.2, 0.42);
    this.playString(ladder[idx], 'guzheng', 0.2, 0.02, 'sfx');
  }

  playSwitch() {
    this._playJadeChime(PENTA.Fs4, 0.18, 0.35);
    this._playJadeChime(PENTA.A4, 0.18, 0.45, 0.07);
  }

  playDragStart() {
    this._playJadeChime(PENTA.D5, 0.18, 0.3);
  }

  playDrop() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this._playTanggu(ctx.currentTime, 0.36, 'sfx');
    this.playString(PENTA.A4, 'guzheng', 0.26, 0.02, 'sfx');
  }

  // 嫌疑人心防动摇/受挫专属音效：低沉心跳堂鼓 + 悬疑下行滑音古琴
  playShaken() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._playTanggu(now, 0.44, 'sfx');
    this.playString(PENTA.E4, 'guzheng', 0.34, 0.02, 'sfx');
    this.playString(PENTA.D4, 'guqin', 0.36, 0.12, 'sfx');

    // 悬疑下沉滑音（营造心头一震的感觉）
    const slide = ctx.createOscillator();
    const g = ctx.createGain();
    slide.type = 'sine';
    slide.frequency.setValueAtTime(PENTA.Fs4, now);
    slide.frequency.exponentialRampToValueAtTime(PENTA.D4, now + 0.38);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
    slide.connect(g).connect(this.sfxGain);
    slide.start(now);
    slide.stop(now + 0.5);
  }

  // 错呈物证 / 嫌疑人护盾格挡音效（清脆玉石格挡双音，区分于扣血动摇）
  playDefend() {
    this._playJadeChime(PENTA.D5, 0.22, 0.26, 0);
    this._playJadeChime(PENTA.A4, 0.24, 0.36, 0.06);
  }

  playTick() {}

  playDiscover() {
    this.playGuzhengGliss(true, 0.26, 'sfx');
    this._playJadeChime(PENTA.D5, 0.24, 0.9, 0.28);
  }

  playGavel(perfect = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._playTanggu(now, perfect ? 0.68 : 0.46, 'sfx');
    this.playString(PENTA.D3, 'guqin', perfect ? 0.48 : 0.34, 0, 'sfx');
    if (perfect) {
      this.playGuzhengGliss(true, 0.26, 'sfx');
      this._playJadeChime(PENTA.A5, 0.22, 0.9, 0.2);
    } else {
      this._playJadeChime(PENTA.A4, 0.2, 0.45, 0.03);
    }
  }

  playBreakthrough() {
    this.playGavel(true);
  }

  playVerdict() {
    this.playGuzhengGliss(false, 0.22, 'sfx');
    this._playJadeChime(PENTA.D5, 0.26, 1.3, 0.1);
    this.playString(PENTA.D3, 'guqin', 0.46, 0.18, 'sfx');
  }
}

export const sound = new UnifiedMingAudioEngine();
