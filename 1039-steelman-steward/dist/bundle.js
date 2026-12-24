(() => {
  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }

  // src/canvasBg.ts
  var AmbientCanvas = class {
    canvas;
    ctx;
    bgImage;
    bgLoaded = false;
    width = 1280;
    height = 720;
    particles = [];
    ripples = [];
    calmTone = 55;
    // 0..100
    waveFlash = 0;
    // 0..1
    elapsed = 0;
    resizeHandler;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/backgrounds/civic_desk.png";
      this.resizeHandler = () => this.resize();
      window.addEventListener("resize", this.resizeHandler);
      this.resize();
      this.seedAmbientMotes();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    seedAmbientMotes() {
      this.particles = [];
      for (let i = 0; i < 24; i++) {
        this.particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 10,
          vy: -5 - Math.random() * 8,
          radius: 1.8 + Math.random() * 2.8,
          alpha: 0.25 + Math.random() * 0.35,
          life: Math.random() * 6,
          maxLife: 6 + Math.random() * 6,
          color: "#f2c76e",
          kind: "mote"
        });
      }
    }
    setCalmTone(tone) {
      this.calmTone = Math.max(0, Math.min(100, tone));
    }
    burstGold(normX = 0.45, normY = 0.5) {
      const cx = this.width * normX;
      const cy = this.height * normY;
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 14,
        maxRadius: Math.min(this.width, this.height) * 0.36,
        alpha: 0.55,
        color: "#f4c14e"
      });
      for (let i = 0; i < 22; i++) {
        const angle = Math.PI * 2 * i / 22 + Math.random() * 0.25;
        const speed = 55 + Math.random() * 110;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          radius: 2.5 + Math.random() * 3.5,
          alpha: 0.95,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.65,
          color: i % 3 === 0 ? "#6ab37a" : "#f4c14e",
          kind: "gold"
        });
      }
    }
    burstPin(normX = 0.35, normY = 0.28) {
      const cx = this.width * normX;
      const cy = this.height * normY;
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 10,
        maxRadius: Math.min(this.width, this.height) * 0.28,
        alpha: 0.5,
        color: "#2a7b84"
      });
      for (let i = 0; i < 14; i++) {
        const angle = Math.PI * 2 * i / 14;
        const speed = 40 + Math.random() * 75;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.5,
          alpha: 0.85,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          color: "#46a3ad",
          kind: "pin"
        });
      }
    }
    triggerWavePulse() {
      this.waveFlash = 1;
    }
    update(dt) {
      this.elapsed += dt;
      if (this.waveFlash > 0) {
        this.waveFlash = Math.max(0, this.waveFlash - dt * 1.1);
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.5);
        r.alpha -= dt * 0.7;
        if (r.alpha <= 0.01) {
          this.ripples.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "mote") {
          p.x += Math.sin(this.elapsed * 0.7 + i) * 4 * dt;
          if (p.y < -12) {
            p.y = this.height + 12;
            p.x = Math.random() * this.width;
          }
          if (p.x < -12) p.x = this.width + 12;
          if (p.x > this.width + 12) p.x = -12;
        } else {
          p.vy += 45 * dt;
          p.alpha = Math.max(0, 1 - p.life / p.maxLife);
          if (p.life >= p.maxLife) {
            this.particles.splice(i, 1);
          }
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#f6efe2";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
        const iw = this.bgImage.naturalWidth;
        const ih = this.bgImage.naturalHeight;
        const scale = Math.max(this.width / iw, this.height / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.drawImage(this.bgImage, dx, dy, dw, dh);
      }
      const calmNorm = this.calmTone / 100;
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.35,
        this.width * 0.08,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      if (calmNorm >= 0.6) {
        const glowAlpha = (calmNorm - 0.6) * 0.25;
        grad.addColorStop(0, `rgba(244, 193, 78, ${glowAlpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(75, 127, 82, ${(glowAlpha * 0.45).toFixed(3)})`);
      } else {
        const heatAlpha = (0.6 - calmNorm) * 0.22;
        grad.addColorStop(0, `rgba(245, 198, 120, ${(heatAlpha * 0.25).toFixed(3)})`);
        grad.addColorStop(1, `rgba(214, 85, 54, ${heatAlpha.toFixed(3)})`);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.waveFlash > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(214, 85, 54, ${(this.waveFlash * 0.55).toFixed(3)})`;
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, this.width - 14, this.height - 14);
        ctx.restore();
      }
      for (const r of this.ripples) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    dispose() {
      window.removeEventListener("resize", this.resizeHandler);
    }
  };

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio.ts
  var SoundController = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "steelman_steward_muted"
      });
    }
    async unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        await this.audio.load({
          bgm: "assets/audio/bgm_civic_lofi.mp3"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted) {
        void this.unlockAndStartBgm();
      }
      return muted;
    }
    playTone(freq, duration, type, volume, delaySec = 0, slideToFreq) {
      const ctx = this.audio.context;
      const bus = this.audio.sfxGain;
      if (!ctx || !bus || this.audio.isMuted()) return;
      const start = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(slideToFreq, start + duration);
      }
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + duration);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    }
    playUiClick() {
      this.audio.unlock();
      this.playTone(520, 0.065, "triangle", 0.16, 0, 620);
    }
    playHighlightChime() {
      this.audio.unlock();
      this.playTone(587.33, 0.18, "sine", 0.22, 0);
      this.playTone(880, 0.26, "triangle", 0.18, 0.07);
    }
    playWrongNudge() {
      this.audio.unlock();
      this.playTone(290, 0.11, "sine", 0.2, 0, 240);
      this.playTone(230, 0.14, "sine", 0.18, 0.09, 200);
    }
    playSteelmanChord() {
      this.audio.unlock();
      const notes = [392, 493.88, 587.33, 739.99, 880];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.55, idx % 2 === 0 ? "triangle" : "sine", 0.16, idx * 0.055);
      });
    }
    playPinClick() {
      this.audio.unlock();
      this.playTone(720, 0.06, "triangle", 0.22, 0, 960);
      this.playTone(1046.5, 0.22, "sine", 0.16, 0.05);
    }
    playEscalationAlert() {
      this.audio.unlock();
      this.playTone(440, 0.16, "triangle", 0.2, 0, 392);
      this.playTone(392, 0.22, "triangle", 0.2, 0.16, 349.23);
    }
    playBadgeUnlock() {
      this.audio.unlock();
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((n, idx) => {
        this.playTone(n, 0.5, "triangle", 0.2, idx * 0.09);
      });
      this.playTone(1318.5, 0.7, "sine", 0.18, 0.36);
    }
  };

  // src/data/threads.ts
  var GLOSSARY_ENTRIES = [
    {
      term: "Strawman",
      plainDef: "Twisting or exaggerating what someone said into an unfair cartoon version so it is easier to attack.",
      example: 'Example: Someone asks for safer bike lanes, and a reply says, "So you want to ban all cars forever?!"'
    },
    {
      term: "Steelmanning",
      plainDef: "The opposite of a strawman! You state the other person\u2019s strongest, fairest point first\u2014so they feel truly heard\u2014before sharing your own view.",
      example: 'Example: "You care about making sure parents can still get to work on time\u2014that matters a lot. What if we test one side street first?"'
    },
    {
      term: "De-escalation",
      plainDef: "Lowering the emotional temperature of a heated argument using calm words, curiosity, and shared goals instead of insults.",
      example: 'Example: Replacing "You obviously didn\u2019t read!" with "Could we look at the schedule together?"'
    },
    {
      term: "Context Pin",
      plainDef: "A verified fact or trusted local source pinned to the top of a thread. It clears up rumors and cools down heated replies.",
      example: "Example: Pinning the actual Park Noise Study so everyone debates real numbers instead of guesses."
    },
    {
      term: "Escalation Wave",
      plainDef: "A sudden burst of heated comments when emotions run high online. Deploying Context Pins and steelmanning fast keeps Community Trust healthy.",
      example: "Example: A rumor spreads in a neighborhood forum and three angry replies pop up in a row."
    },
    {
      term: "Community Trust",
      plainDef: "How safe and respected people feel sharing ideas in the forum. Unchecked flame wars drain Trust; Steelmanning and Context Pins raise it!",
      example: "Goal: Resolve all heated comments while keeping Community Trust above the target line."
    }
  ];
  var CONCEPT_WIZARDS = {
    tutorial_intro: {
      id: "tutorial_intro",
      title: "Welcome, Community Steward!",
      icon: "steward",
      subtitle: "Your job: turn heated flame wars into thoughtful conversations.",
      paragraphs: [
        "Online forums get heated fast when people attack a Strawman\u2014an unfair, exaggerated cartoon of what the other side actually means.",
        "You can flip the script with Steelmanning: summarizing the other person\u2019s strongest, fairest concern before offering a calm, evidence-based reply."
      ],
      bulletTips: [
        "1. Tap any heated (red-orange) comment to open the Steward Workbench.",
        "2. Spot the Strawman phrase, pick the fair Steelman summary, and pair it with a Calm Response.",
        "3. Watch Community Trust and the Calm-Tone Thermometer rise!"
      ],
      buttonLabel: "Start Guided Tutorial"
    },
    context_pins_intro: {
      id: "context_pins_intro",
      title: "New Tool: Context Pins",
      icon: "pin",
      subtitle: "Freeze helpful, verified sources right onto the thread!",
      paragraphs: [
        "In real online communities, moderators share trusted local reports or schedules so neighbors aren\u2019t arguing over rumors.",
        "Look for the teal Context Pin Tray above the comments. Tap any verified source card to pin it to the thread!"
      ],
      bulletTips: [
        "Pinning a Context Pin instantly boosts Community Trust.",
        "It also cools down misinformation, slowing how fast heated comments drain Trust."
      ],
      buttonLabel: "Got It \u2014 Let\u2019s Pin & Moderate"
    },
    escalation_waves_intro: {
      id: "escalation_waves_intro",
      title: "New Challenge: Escalation Waves",
      icon: "badge",
      subtitle: "Sometimes heated replies arrive in waves while you moderate.",
      paragraphs: [
        "When a topic goes viral in a school or town forum, new heated comments can pop up before you finish reading the first ones!",
        "Watch the Wave Timer badge at the top of the thread. Pinning Context Pins early helps cool the whole thread while you steelman each reply."
      ],
      bulletTips: [
        "Keep an eye on Community Trust\u2014if it hits 0%, the thread locks.",
        "Deploy Context Pins right away to slow Trust drain during busy waves.",
        "Steelman every heated comment to earn the Calm Under Fire badge!"
      ],
      buttonLabel: "Ready for the Wave"
    },
    mastery_intro: {
      id: "mastery_intro",
      title: "Civic Mastery: Full Town Forum",
      icon: "badge",
      subtitle: "Combine every Steward skill on a lively neighborhood proposal.",
      paragraphs: [
        "Neighbors are debating a new Protected Bike Lane Pilot on Maple Street. Strong feelings are flying from commuters, parents, and students alike.",
        "Use everything you\u2019ve practiced: deploy Context Pins to anchor the facts, handle Escalation Waves calmly, and steelman every heated comment!"
      ],
      bulletTips: [
        "3 Context Pins are available in your tray\u2014use them strategically.",
        "Resolve all heated comments above 70% Trust to earn the Master Steelman Steward badge!"
      ],
      buttonLabel: "Open the Town Forum"
    }
  };
  var FORUM_THREADS = [
    {
      id: "school-start-times",
      levelNumber: 1,
      title: "Later School Start Times (8:30 AM)",
      subtitle: "The school board is considering shifting middle & high school start times from 7:45 AM to 8:30 AM so teens get more sleep.",
      isTutorial: true,
      introWizardId: "tutorial_intro",
      targetTrust: 70,
      startingTrust: 58,
      waveIntervalSec: 0,
      badgeName: "Bridge Builder",
      badgeDesc: "Completed your first guided thread by turning strawmen into fair steelman exchanges.",
      skillTakeaway: "Always name the other person\u2019s real underlying concern before offering a solution.",
      pins: [],
      comments: [
        {
          id: "t1-op",
          author: "Principal Alvarez",
          role: "Forum Host \xB7 Oakridge School District",
          avatarIndex: 3,
          isOpeningPost: true,
          rawText: "Welcome, families and students! We are gathering community input on moving the first bell from 7:45 AM to 8:30 AM next fall. What opportunities or challenges should we plan for?"
        },
        {
          id: "t1-c1",
          author: "EarlyBirdDad",
          role: "Parent of 8th Grader",
          avatarIndex: 1,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0,
          // Tutorial first thread has zero stress drain
          rawText: "This is ridiculous. People pushing for 8:30 AM just want lazy kids to sleep all day! What about working parents who have to commute at 8:00?",
          tokens: [
            {
              id: "t1-c1-a",
              text: "This is ridiculous.",
              clickable: true,
              feedback: "That sounds frustrated, but look for the phrase that twists the other side\u2019s motive into an unfair cartoon!"
            },
            {
              id: "t1-c1-b",
              text: "People pushing for 8:30 AM just want lazy kids to sleep all day!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t1-c1-c",
              text: "What about working parents who have to commute at 8:00?",
              clickable: true,
              feedback: "Wait\u2014that part is actually his real, valid concern about commuting! Look for the unfair exaggeration instead."
            }
          ],
          strawmanExplanation: 'Spot on! Claiming supporters "just want lazy kids to sleep all day" is a Strawman\u2014it ignores health research and attacks a cartoon motive instead.',
          steelmanOptions: [
            {
              id: "t1-c1-s1",
              text: "You\u2019re pointing out a real challenge: shifting the bell later could clash with parents\u2019 morning work commutes and drop-off schedules.",
              isCorrect: true,
              kind: "steelman",
              feedback: "True Steelman! You lifted up his strongest real concern\u2014morning drop-off for working families\u2014fairly and respectfully."
            },
            {
              id: "t1-c1-s2",
              text: "You clearly hate teen health and only care about your own morning schedule.",
              isCorrect: false,
              kind: "strawman",
              feedback: "Careful\u2014that\u2019s another Strawman! Accusing him of hating teen health will escalate the flame war."
            },
            {
              id: "t1-c1-s3",
              text: "Schedules are hard for everyone, so let\u2019s just ignore commute timing for now.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Too dismissive! A real steelman shows you actually understood why their concern matters."
            }
          ],
          responseOptions: [
            {
              id: "t1-c1-r1",
              text: "If the district offered a free 7:45 AM supervised library or breakfast club for early drop-offs, would that help your family\u2019s commute?",
              isCorrect: true,
              feedback: "Warm, curious, and solution-focused! That invites collaboration instead of an argument."
            },
            {
              id: "t1-c1-r2",
              text: "Maybe you should just ask your boss for a different job schedule instead of complaining.",
              isCorrect: false,
              feedback: "That sounds sarcastic and defensive\u2014try asking a curious question that explores a shared solution."
            }
          ],
          steelmannedSummary: "You\u2019re raising an important concern: a later bell could make morning drop-off tough for parents with 8:00 AM commutes.",
          calmResponse: "If the school offered a free 7:45 AM supervised breakfast & study hall for early drop-offs, would that help bridge the gap?"
        },
        {
          id: "t1-c2",
          author: "Maya_Plays_Soccer",
          role: "10th Grade Student",
          avatarIndex: 0,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0,
          rawText: "Adults who oppose 8:30 AM literally don\u2019t care if students are exhausted zombies! And if practice runs later, we\u2019ll be playing in the dark anyway.",
          tokens: [
            {
              id: "t1-c2-a",
              text: "Adults who oppose 8:30 AM literally don\u2019t care if students are exhausted zombies!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t1-c2-b",
              text: "And if practice runs later, we\u2019ll be playing in the dark anyway.",
              clickable: true,
              feedback: "That\u2019s a practical worry about daylight for sports\u2014look for the phrase that unfairly assumes adults don\u2019t care at all."
            }
          ],
          strawmanExplanation: 'Nice catch! Saying adults "literally don\u2019t care" turns people with real scheduling worries into uncaring villains.',
          steelmanOptions: [
            {
              id: "t1-c2-s1",
              text: "You\u2019re emphasizing two real priorities: students genuinely need healthy sleep to focus, and athletes still need safe daylight for after-school sports.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Excellent Steelman! You captured both her care for student sleep and her practical concern about sports daylight."
            },
            {
              id: "t1-c2-s2",
              text: "You just want to skip first period and complain about soccer practice.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman\u2014it belittles her real concerns about sleep and athletics."
            },
            {
              id: "t1-c2-s3",
              text: "Sleep is fine, let\u2019s talk about bus routes instead.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "That brushes past her point without showing you heard her strongest concern."
            }
          ],
          responseOptions: [
            {
              id: "t1-c2-r1",
              text: "Both sleep and athletics matter. Several nearby schools added field lights or morning weight-room hours\u2014what ideas do players like best?",
              isCorrect: true,
              feedback: "Great evidence-based curiosity! Bringing real examples and asking students\u2019 ideas builds trust."
            },
            {
              id: "t1-c2-r2",
              text: "Stop exaggerating about being zombies\u2014plenty of people woke up early in the past.",
              isCorrect: false,
              feedback: "Dismissing her experience raises the temperature. Try validating the goal and sharing practical options."
            }
          ],
          steelmannedSummary: "You\u2019re highlighting two real needs: students perform better with enough sleep, and teams need safe daylight for practice.",
          calmResponse: "Nearby districts tested field lights and staggered practice times\u2014which options do you think would work best for Oakridge teams?"
        },
        {
          id: "t1-c3",
          author: "BusRouteBen",
          role: "Neighbor & Transit Volunteer",
          avatarIndex: 2,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0,
          rawText: "Nobody on the board has ever used a calendar! Changing the bell means double the buses and total gridlock on Elm Street.",
          tokens: [
            {
              id: "t1-c3-a",
              text: "Nobody on the board has ever used a calendar!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t1-c3-b",
              text: "Changing the bell means double the buses and total gridlock on Elm Street.",
              clickable: true,
              feedback: "Traffic and bus routing is his real practical concern! Spot the personal jab that assumes the board can\u2019t plan."
            }
          ],
          strawmanExplanation: 'Right! Claiming "nobody has ever used a calendar" mocks the planners instead of focusing on bus logistics.',
          steelmanOptions: [
            {
              id: "t1-c3-s1",
              text: "You\u2019re raising a crucial logistics question: if elementary and high school buses overlap, traffic on Elm Street could get congested.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Spot-on Steelman! You turned a jab into a clear, actionable transit question."
            },
            {
              id: "t1-c3-s2",
              text: "You just hate school buses and don\u2019t want kids getting to school.",
              isCorrect: false,
              kind: "strawman",
              feedback: "Whoa, that\u2019s a Strawman! Keep it fair to what Ben actually worries about."
            },
            {
              id: "t1-c3-s3",
              text: "Traffic happens everywhere, no need to look at Elm Street.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Brushing off neighborhood traffic worries lowers Community Trust."
            }
          ],
          responseOptions: [
            {
              id: "t1-c3-r1",
              text: "Great point to check early. The transit office modeled a flipped tier where elementary starts 20 minutes earlier\u2014would you look over the Elm Street map with us?",
              isCorrect: true,
              feedback: "Wonderful! Inviting a skeptical neighbor to review real data turns critics into collaborators."
            },
            {
              id: "t1-c3-r2",
              text: "If you actually attended board meetings you\u2019d know they already thought of that.",
              isCorrect: false,
              feedback: "A scolding tone makes people defensive. Share the info warmly and invite their input!"
            }
          ],
          steelmannedSummary: "You\u2019re flagging a key logistics risk: overlapping bus tiers could cause rush-hour gridlock on Elm Street.",
          calmResponse: "The transit team modeled a staggered route to avoid overlap\u2014would you like to review the Elm Street timing map and spot any blind spots?"
        }
      ]
    },
    {
      id: "park-skate-zone",
      levelNumber: 2,
      title: "Community Park Skate Zone",
      subtitle: "Neighbors are discussing adding a small beginner-friendly skate plaza to the east corner of Willow Park.",
      introWizardId: "context_pins_intro",
      targetTrust: 70,
      startingTrust: 55,
      waveIntervalSec: 0,
      badgeName: "Fact Anchor",
      badgeDesc: "Used verified Context Pins alongside Steelmanning to cool down neighborhood rumors.",
      skillTakeaway: "Pairing trusted facts (Context Pins) with empathy stops rumors before they spread.",
      pins: [
        {
          id: "pin-noise",
          title: "Pin: Acoustic Noise Study",
          source: "Parks Dept. 2026 Report",
          summary: "Smooth concrete + cedar hedge buffer keeps skate plaza sound below normal playground levels (58 dB).",
          trustBoost: 10,
          coolBonus: 0.45
        },
        {
          id: "pin-youth",
          title: "Pin: Youth Rec Survey",
          source: "Oakridge Youth Council",
          summary: "74% of local middle-schoolers requested a safe, lit spot to skate off busy sidewalks.",
          trustBoost: 10,
          coolBonus: 0.45
        }
      ],
      comments: [
        {
          id: "t2-op",
          author: "Nadia Chen",
          role: "Parks Planner \xB7 Willow District",
          avatarIndex: 3,
          isOpeningPost: true,
          rawText: "Hello neighbors! We\u2019re reviewing a proposal for a beginner skate & scooter zone on the paved east corner of Willow Park. Share your hopes and questions below!"
        },
        {
          id: "t2-c1",
          author: "GardenGrace",
          role: "Willow St. Homeowner",
          avatarIndex: 2,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.35,
          rawText: "So the city wants to turn our peaceful park into a 24/7 deafening rock concert?! My porch faces the east corner.",
          tokens: [
            {
              id: "t2-c1-a",
              text: "So the city wants to turn our peaceful park into a 24/7 deafening rock concert?!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t2-c1-b",
              text: "My porch faces the east corner.",
              clickable: true,
              feedback: "Living right across from the east corner is a real fact! Look for the exaggerated cartoon claim."
            }
          ],
          strawmanExplanation: 'Yes! Comparing a daytime beginner skate corner to a "24/7 deafening rock concert" is a classic Strawman exaggeration.',
          steelmanOptions: [
            {
              id: "t2-c1-s1",
              text: "Because your porch faces that corner, you want to protect the quiet, relaxing feel of your home\u2014especially in the evenings.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Thoughtful Steelman! Anyone living next to a park would care about peace and quiet."
            },
            {
              id: "t2-c1-s2",
              text: "You don\u2019t want kids to have fun anywhere in the neighborhood.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman in reverse! Focus on her genuine wish for a peaceful porch."
            },
            {
              id: "t2-c1-s3",
              text: "Parks are supposed to be noisy, so porches shouldn\u2019t matter.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Dismissing a neighbor\u2019s home comfort won\u2019t build trust."
            }
          ],
          responseOptions: [
            {
              id: "t2-c1-r1",
              text: "The plan closes the plaza at dusk and adds a thick cedar sound-buffer hedge\u2014testing showed it\u2019s quieter than the swings. What evening hours feel fairest to you?",
              isCorrect: true,
              feedback: "Clear evidence + a respectful question! That lowers the heat immediately."
            },
            {
              id: "t2-c1-r2",
              text: "You\u2019re overreacting\u2014it\u2019s just skateboards, not a stadium.",
              isCorrect: false,
              feedback: 'Telling someone they\u2019re "overreacting" almost always makes arguments hotter.'
            }
          ],
          steelmannedSummary: "Since your porch faces the east corner, preserving a peaceful home environment\u2014especially at night\u2014is really important to you.",
          calmResponse: "The design closes at dusk with a cedar hedge buffer that tests quieter than the playground. Would a 7:30 PM closing sign help protect evening quiet?"
        },
        {
          id: "t2-c2",
          author: "KickflipKai",
          role: "9th Grade Skater",
          avatarIndex: 0,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.35,
          rawText: "Neighbors complaining about noise obviously just hate teenagers existing outside. Where else are we supposed to practice safely?",
          tokens: [
            {
              id: "t2-c2-a",
              text: "Neighbors complaining about noise obviously just hate teenagers existing outside.",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t2-c2-b",
              text: "Where else are we supposed to practice safely?",
              clickable: true,
              feedback: "Asking for a safe place to practice is a super fair question\u2014spot the unfair assumption about neighbors!"
            }
          ],
          strawmanExplanation: 'Spot on! Assuming neighbors "hate teenagers existing" turns a sound-level worry into personal hostility.',
          steelmanOptions: [
            {
              id: "t2-c2-s1",
              text: "You\u2019re looking for a safe, welcoming spot off busy streets where young people can stay active and build skills.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Great Steelman! You focused on Kai\u2019s real need for a safe, welcoming space."
            },
            {
              id: "t2-c2-s2",
              text: "You just want to be loud and ignore park rules.",
              isCorrect: false,
              kind: "strawman",
              feedback: "Careful\u2014that\u2019s a Strawman about Kai! Look for the strongest, fairest version of his point."
            },
            {
              id: "t2-c2-s3",
              text: "Maybe try a different hobby that doesn\u2019t need concrete.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "That dismisses his interest instead of engaging constructively."
            }
          ],
          responseOptions: [
            {
              id: "t2-c2-r1",
              text: "Having a dedicated safe spot off traffic sidewalks helps everyone! Would local skaters be open to co-designing a courtesy code with nearby neighbors?",
              isCorrect: true,
              feedback: "Awesome! Co-designing community agreements creates shared ownership."
            },
            {
              id: "t2-c2-r2",
              text: "If skaters were more polite, neighbors wouldn\u2019t complain in the first place.",
              isCorrect: false,
              feedback: "Blaming all skaters escalates defensiveness. Invite partnership instead!"
            }
          ],
          steelmannedSummary: "You\u2019re advocating for a safe, welcoming place off busy roads where teens can stay active and practice.",
          calmResponse: "A dedicated spot keeps sidewalks safer for everyone\u2014would youth skaters like to help co-write the park\u2019s courtesy signs with Willow St. neighbors?"
        },
        {
          id: "t2-c3",
          author: "StrollerSam",
          role: "Parent of Toddler",
          avatarIndex: 1,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.35,
          rawText: "Great, so now reckless skaters are going to fly straight into the toddler sandbox! Why are we putting kids in danger?",
          tokens: [
            {
              id: "t2-c3-a",
              text: "Great, so now reckless skaters are going to fly straight into the toddler sandbox!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t2-c3-b",
              text: "Why are we putting kids in danger?",
              clickable: true,
              feedback: "Protecting little kids is a genuine concern\u2014look for the dramatic caricature of skaters flying into the sandbox."
            }
          ],
          strawmanExplanation: 'Right! Imagining "reckless skaters flying into the sandbox" exaggerates the layout before checking the safety barriers.',
          steelmanOptions: [
            {
              id: "t2-c3-s1",
              text: "Keeping toddlers safely separated from fast-moving wheels is a top priority for families using the playground.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Crystal-clear Steelman! Safety separation is something every skater and parent agrees on."
            },
            {
              id: "t2-c3-s2",
              text: "You think older kids shouldn\u2019t even be allowed inside Willow Park.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That exaggerates Sam\u2019s view into a Strawman."
            },
            {
              id: "t2-c3-s3",
              text: "Toddlers should just stay on the other side of town.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "That ignores a very real playground safety need."
            }
          ],
          responseOptions: [
            {
              id: "t2-c3-r1",
              text: "Totally agree on clear separation: the skate zone is 90 feet away with a low fence and separate path. Would adding clear sightlines near the bench help?",
              isCorrect: true,
              feedback: "Evidence + empathy! Sharing the exact safety layout reassures parents immediately."
            },
            {
              id: "t2-c3-r2",
              text: "Read the blueprint next time before panicking about the sandbox.",
              isCorrect: false,
              feedback: "Scolding people for not reading blueprints raises heat. Share the facts kindly!"
            }
          ],
          steelmannedSummary: "You want to be 100% sure toddlers have a clearly separated, safe play zone away from fast wheels.",
          calmResponse: "The blueprint places the skate zone 90 feet from the sandbox with a low safety fence\u2014would a dedicated walking path make it feel even safer?"
        },
        {
          id: "t2-c4",
          author: "BudgetBarb",
          role: "Neighborhood Treasurer",
          avatarIndex: 2,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.35,
          rawText: "The city loves throwing taxpayer money in the trash on trendy fads! We still need fresh paint on the picnic pavilion.",
          tokens: [
            {
              id: "t2-c4-a",
              text: "The city loves throwing taxpayer money in the trash on trendy fads!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t2-c4-b",
              text: "We still need fresh paint on the picnic pavilion.",
              clickable: true,
              feedback: "Maintaining existing park spaces is a real priority! Spot the exaggerated attack on city spending."
            }
          ],
          strawmanExplanation: 'Good eye! Calling a youth rec area "throwing money in the trash on fads" dismisses the project instead of debating budget priorities.',
          steelmanOptions: [
            {
              id: "t2-c4-s1",
              text: "You want to make sure park funds are spent responsibly and that existing features like the picnic pavilion don\u2019t get neglected.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Great Steelman! Responsible stewardship of shared funds is a strong, fair point."
            },
            {
              id: "t2-c4-s2",
              text: "You\u2019re refusing to spend a single dime on anything new.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That turns Barb\u2019s concern into an unfair extreme."
            },
            {
              id: "t2-c4-s3",
              text: "Old picnic tables aren\u2019t as cool as skateboards anyway.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "That brushes off her maintenance priority."
            }
          ],
          responseOptions: [
            {
              id: "t2-c4-r1",
              text: "Good news: a state youth-health grant covers 80% of the skate plaza, leaving the regular maintenance budget intact for painting the pavilion!",
              isCorrect: true,
              feedback: "Fact-based and reassuring! Now both priorities can win together."
            },
            {
              id: "t2-c4-r2",
              text: "You clearly don\u2019t understand how municipal grants work.",
              isCorrect: false,
              feedback: "Condescending replies shut down dialogue. Share budget facts warmly!"
            }
          ],
          steelmannedSummary: "You want park dollars used responsibly so existing spaces like the picnic pavilion stay well-maintained.",
          calmResponse: "A state youth-health grant funds 80% of the skate zone, which leaves our regular park maintenance budget open for repainting the pavilion!"
        }
      ]
    },
    {
      id: "library-gaming-club",
      levelNumber: 3,
      title: "Public Library Gaming Club",
      subtitle: "The town library wants to host a Friday afternoon Tabletop & Co-op Video Game Club for ages 10\u201317 in Community Room B.",
      introWizardId: "escalation_waves_intro",
      targetTrust: 70,
      startingTrust: 58,
      waveIntervalSec: 18,
      badgeName: "Calm Under Fire",
      badgeDesc: "Guided a lively thread through Escalation Waves with steady Steelmanning and Context Pins.",
      skillTakeaway: "When replies arrive fast, anchor facts first with Context Pins, then steelman one voice at a time.",
      pins: [
        {
          id: "pin-rooms",
          title: "Pin: Library Floorplan",
          source: "Oakridge Public Library",
          summary: "Community Room B has sound-insulated glass doors\u2014completely separate from the Quiet Reading Wing.",
          trustBoost: 11,
          coolBonus: 0.45
        },
        {
          id: "pin-literacy",
          title: "Pin: Digital Literacy Data",
          source: "ALA Youth Learning Brief",
          summary: "Library game clubs boost teen library card sign-ups by 40% and teach teamwork & problem-solving.",
          trustBoost: 11,
          coolBonus: 0.45
        }
      ],
      comments: [
        {
          id: "t3-op",
          author: "Librarian Tessa",
          role: "Youth Services \xB7 Oakridge Library",
          avatarIndex: 3,
          isOpeningPost: true,
          rawText: "Hi everyone! We\u2019re planning a free Friday 3:30\u20135:30 PM Tabletop & Co-op Gaming Club in Room B. How can we make it welcoming for both players and quiet readers?"
        },
        {
          id: "t3-c1",
          author: "QuietReaderRon",
          role: "Daily Newspaper Visitor",
          avatarIndex: 2,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.45,
          rawText: "Libraries are for books! Turning the whole building into a screaming arcade destroys the last quiet place in town.",
          tokens: [
            {
              id: "t3-c1-a",
              text: "Libraries are for books!",
              clickable: true,
              feedback: "That\u2019s his core value\u2014look for the exaggerated claim about the whole building!"
            },
            {
              id: "t3-c1-b",
              text: "Turning the whole building into a screaming arcade destroys the last quiet place in town.",
              clickable: true,
              isStrawman: true
            }
          ],
          strawmanExplanation: 'Caught it! Saying one closed room for two hours turns the "whole building into a screaming arcade" is a Strawman.',
          steelmanOptions: [
            {
              id: "t3-c1-s1",
              text: "You deeply value having a peaceful, distraction-free space in town where people can read and focus.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Warm, accurate Steelman! Everyone respects the value of a quiet reading sanctuary."
            },
            {
              id: "t3-c1-s2",
              text: "You want to ban kids from stepping foot in the library.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman\u2014Ron cares about quiet reading, not banning kids."
            },
            {
              id: "t3-c1-s3",
              text: "Books are old-fashioned anyway, get used to noise.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Dismissing readers lowers Community Trust fast."
            }
          ],
          responseOptions: [
            {
              id: "t3-c1-r1",
              text: "Protecting the Quiet Reading Wing is essential! Room B has sound-insulated doors on the opposite side, and headphones are required for console stations.",
              isCorrect: true,
              feedback: "Clear, calm, and directly answers his core need!"
            },
            {
              id: "t3-c1-r2",
              text: "Buy earplugs if you can\u2019t handle two hours of teens having fun.",
              isCorrect: false,
              feedback: "Sarcasm sparks flame wars. Share how both spaces stay protected!"
            }
          ],
          steelmannedSummary: "You care deeply about keeping the library a peaceful sanctuary for quiet reading and focus.",
          calmResponse: "The Quiet Reading Wing stays completely separate\u2014Room B is sound-insulated and uses headphones so readers keep their calm space."
        },
        {
          id: "t3-c2",
          author: "PixelPriya",
          role: "7th Grade Builder",
          avatarIndex: 0,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.45,
          rawText: "People against game club obviously think all games rot your brain! Some of us don\u2019t have consoles or board games at home.",
          tokens: [
            {
              id: "t3-c2-a",
              text: "People against game club obviously think all games rot your brain!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t3-c2-b",
              text: "Some of us don\u2019t have consoles or board games at home.",
              clickable: true,
              feedback: "Equal access for families is a powerful real point! Spot the unfair assumption about critics."
            }
          ],
          strawmanExplanation: 'Yes! Assuming everyone with questions thinks "games rot your brain" misses their actual concern about noise or balance.',
          steelmanOptions: [
            {
              id: "t3-c2-s1",
              text: "You\u2019re pointing out that a free library club gives all kids\u2014regardless of budget\u2014a safe place to connect and play together.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Spot-on Steelman! Highlighting fairness and community access resonates with everyone."
            },
            {
              id: "t3-c2-s2",
              text: "You just want free screen time instead of doing homework.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman! Recognize her real point about inclusion and access."
            },
            {
              id: "t3-c2-s3",
              text: "Not everyone needs games to make friends.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "That brushes past her point about community access."
            }
          ],
          responseOptions: [
            {
              id: "t3-c2-r1",
              text: "Equal access is what libraries do best! Pairing cooperative board games with team strategy games lets everyone join in\u2014what games would you nominate?",
              isCorrect: true,
              feedback: "Curiosity-driven and welcoming!"
            },
            {
              id: "t3-c2-r2",
              text: "Calm down, nobody said games rot your brain.",
              isCorrect: false,
              feedback: 'Telling someone to "calm down" rarely calms them down. Validate their core point first!'
            }
          ],
          steelmannedSummary: "You\u2019re highlighting how a free club opens up teamwork and social fun for kids who don\u2019t have games at home.",
          calmResponse: "Free access for every family is a core library mission\u2014which co-op board or video games would you love to see on the starter shelf?"
        },
        {
          id: "t3-c3",
          author: "ScreenWatchMom",
          role: "Parent of 5th Grader",
          avatarIndex: 1,
          initialHeated: true,
          waveIndex: 1,
          heatDrainPerSec: 0.5,
          rawText: "Unbelievable\u2014now the library is going to glue kids to violent screens with zero supervision! Who is even watching them?",
          tokens: [
            {
              id: "t3-c3-a",
              text: "Unbelievable\u2014now the library is going to glue kids to violent screens with zero supervision!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t3-c3-b",
              text: "Who is even watching them?",
              clickable: true,
              feedback: "Asking who supervises youth programs is a super fair parent question! Spot the dramatic strawman."
            }
          ],
          strawmanExplanation: 'Nice catch! Assuming "violent screens with zero supervision" invents a scary picture that isn\u2019t in the proposal.',
          steelmanOptions: [
            {
              id: "t3-c3-s1",
              text: "As a parent, you want assurance that the games are age-appropriate and that a caring adult is actively guiding the room.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Great Steelman! Every parent wants age-appropriate, well-supervised youth programs."
            },
            {
              id: "t3-c3-s2",
              text: "You want to control every single minute of what other people\u2019s kids do.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s an unfair Strawman! Focus on her genuine safety question."
            },
            {
              id: "t3-c3-s3",
              text: "Kids play games everywhere, supervision isn\u2019t a big deal.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Dismissing parent safety concerns lowers Community Trust."
            }
          ],
          responseOptions: [
            {
              id: "t3-c3-r1",
              text: "Youth librarians host every session, all titles are rated E for Everyone, and half the tables are screen-free board games. Would you like to preview the game list?",
              isCorrect: true,
              feedback: "Reassuring, factual, and transparent!"
            },
            {
              id: "t3-c3-r2",
              text: "Obviously a librarian isn\u2019t going to show violent games\u2014use common sense.",
              isCorrect: false,
              feedback: "Snarky replies escalate tension. Share the clear safety plan warmly!"
            }
          ],
          steelmannedSummary: "You want to be confident that activities are age-appropriate and led by an attentive adult.",
          calmResponse: "Two youth librarians host every club, all games are E-rated, and half the room is tabletop board games\u2014we\u2019d love to share the game list with parents!"
        },
        {
          id: "t3-c4",
          author: "StudyHallSam",
          role: "11th Grade Tutor",
          avatarIndex: 0,
          initialHeated: true,
          waveIndex: 2,
          heatDrainPerSec: 0.5,
          rawText: "So tutors get kicked to the curb just so freshmen can play Mario Kart?! Room B is where my math group meets on Fridays.",
          tokens: [
            {
              id: "t3-c4-a",
              text: "So tutors get kicked to the curb just so freshmen can play Mario Kart?!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t3-c4-b",
              text: "Room B is where my math group meets on Fridays.",
              clickable: true,
              feedback: "That\u2019s a real scheduling conflict we need to solve! Spot the exaggerated phrasing."
            }
          ],
          strawmanExplanation: 'Good catch! Framing a room booking conflict as "tutors kicked to the curb" assumes the library doesn\u2019t value tutoring.',
          steelmanOptions: [
            {
              id: "t3-c4-s1",
              text: "Your Friday math tutoring group relies on having a reliable room, and you don\u2019t want academic support displaced.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Spot-on Steelman! Protecting tutoring space is a super valid concern."
            },
            {
              id: "t3-c4-s2",
              text: "You think tutoring is the only thing that matters in town.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That exaggerates Sam\u2019s point into a Strawman."
            },
            {
              id: "t3-c4-s3",
              text: "Just tutor somewhere else on Fridays.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Dismissing a student tutor hurts trust."
            }
          ],
          responseOptions: [
            {
              id: "t3-c4-r1",
              text: "Thanks for flagging that conflict! Study Room C has a bigger whiteboard and is open Fridays\u2014could we reserve Room C permanently for your math group?",
              isCorrect: true,
              feedback: "Practical problem-solving that makes everyone feel valued!"
            },
            {
              id: "t3-c4-r2",
              text: "You don\u2019t own Room B, anyone can reserve it.",
              isCorrect: false,
              feedback: "A blunt reply creates resentment. Offer a helpful alternative!"
            }
          ],
          steelmannedSummary: "Your Friday math tutoring group depends on a dependable room, and academic support shouldn\u2019t be bumped.",
          calmResponse: "Thank you for catching that! Study Room C has a full whiteboard and is open Fridays\u2014can we lock that in for your tutoring group?"
        },
        {
          id: "t3-c5",
          author: "BookLoverLou",
          role: "Library Friend Volunteer",
          avatarIndex: 2,
          initialHeated: true,
          waveIndex: 2,
          heatDrainPerSec: 0.5,
          rawText: "If we spend our budget on game clubs, nobody will ever read a novel again! Why abandon literacy?",
          tokens: [
            {
              id: "t3-c5-a",
              text: "If we spend our budget on game clubs, nobody will ever read a novel again! Why abandon literacy?",
              clickable: true,
              isStrawman: true
            }
          ],
          strawmanExplanation: 'Yes! Claiming a club means "abandoning literacy" is a slippery-slope Strawman.',
          steelmanOptions: [
            {
              id: "t3-c5-s1",
              text: "You want to make sure the library\u2019s core mission of inspiring lifelong readers stays strong and well-funded.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Wonderful Steelman! You honored Lou\u2019s deep love of reading."
            },
            {
              id: "t3-c5-s2",
              text: "You\u2019re stuck in the past and dislike anything modern.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That attacks Lou personally instead of addressing his goal."
            },
            {
              id: "t3-c5-s3",
              text: "Reading rates are fine, don\u2019t worry about it.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Too dismissive\u2014show you share his passion for literacy!"
            }
          ],
          responseOptions: [
            {
              id: "t3-c5-r1",
              text: 'Reading is still #1 here! Libraries with game clubs actually see a 40% jump in teen book checkouts\u2014what if we put a "Books Like This Game" display right by the door?',
              isCorrect: true,
              feedback: "Brilliant bridge-building! Connecting evidence with a creative idea wins hearts."
            },
            {
              id: "t3-c5-r2",
              text: "Stop being dramatic\u2014one club isn\u2019t going to burn all the novels.",
              isCorrect: false,
              feedback: "Mocking someone\u2019s worry raises heat. Share the positive data warmly!"
            }
          ],
          steelmannedSummary: "You want to protect the library\u2019s heart: keeping books and lifelong reading well-supported.",
          calmResponse: "Library data shows game clubs actually lift teen book checkouts by 40%! What if we display adventure & sci-fi novels right next to the club table?"
        }
      ]
    },
    {
      id: "bike-lane-pilot",
      levelNumber: 4,
      title: "Neighborhood Bike Lane Pilot",
      subtitle: "Maple Street is testing a 6-month protected bike lane connecting Oakridge Middle School to Main Street shops.",
      introWizardId: "mastery_intro",
      targetTrust: 70,
      startingTrust: 56,
      waveIntervalSec: 17,
      badgeName: "Master Steelman Steward",
      badgeDesc: "Mastered Steelmanning, Context Pins, and Escalation Waves in a full civic policy forum!",
      skillTakeaway: "Real civic leadership means holding two truths at once: listening deeply and anchoring in shared facts.",
      pins: [
        {
          id: "pin-safety",
          title: "Pin: Safe Routes Data",
          source: "Town Traffic Engineering",
          summary: "Protected bike lanes reduce student bike/scooter near-misses by 62% along school corridors.",
          trustBoost: 10,
          coolBonus: 0.35
        },
        {
          id: "pin-parking",
          title: "Pin: Main St. Parking Map",
          source: "Downtown Merchants Assoc.",
          summary: "Zero handicap spots removed; 18 new 15-minute pickup spots added around the corner on Cedar Ave.",
          trustBoost: 10,
          coolBonus: 0.35
        },
        {
          id: "pin-trial",
          title: "Pin: 6-Month Trial Rules",
          source: "City Council Resolution",
          summary: "Uses removable planters & paint first\u2014neighbors vote after 6 months of real traffic data.",
          trustBoost: 10,
          coolBonus: 0.35
        }
      ],
      comments: [
        {
          id: "t4-op",
          author: "Councilmember Ortiz",
          role: "Civic Forum Host \xB7 Maple District",
          avatarIndex: 3,
          isOpeningPost: true,
          rawText: "Welcome neighbors! We are launching a 6-month reversible test of a protected bike lane on Maple Street. Let\u2019s gather practical feedback from students, drivers, and shop owners!"
        },
        {
          id: "t4-c1",
          author: "BakeryBob",
          role: "Maple St. Bakery Owner",
          avatarIndex: 2,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.5,
          rawText: "City hall is trying to bankrupt small businesses on purpose! Taking street spaces in front of my bakery will kill morning pickups.",
          tokens: [
            {
              id: "t4-c1-a",
              text: "City hall is trying to bankrupt small businesses on purpose!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t4-c1-b",
              text: "Taking street spaces in front of my bakery will kill morning pickups.",
              clickable: true,
              feedback: "Protecting quick morning customer pickups is a real business concern! Spot the accusation of bad motives."
            }
          ],
          strawmanExplanation: 'Right! Claiming the city wants to "bankrupt small businesses on purpose" attacks imaginary motives instead of solving pickup parking.',
          steelmanOptions: [
            {
              id: "t4-c1-s1",
              text: "Your bakery depends on quick, convenient morning pickups, and losing convenient spots right outside is a real business risk.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Empathetic, strong Steelman! Small business access matters to the whole town."
            },
            {
              id: "t4-c1-s2",
              text: "You don\u2019t care if kids get hit by cars as long as you sell muffins.",
              isCorrect: false,
              kind: "strawman",
              feedback: "Whoa\u2014that\u2019s a harsh Strawman! Never accuse someone of wanting kids hurt."
            },
            {
              id: "t4-c1-s3",
              text: "People can just walk three blocks for pastries.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Brushing off a local business owner\u2019s livelihood lowers Trust."
            }
          ],
          responseOptions: [
            {
              id: "t4-c1-r1",
              text: "Local shops are the heart of Maple St.! The plan adds 18 free 15-minute pickup spots right on Cedar Ave plus bike racks by your door\u2014would a dedicated delivery loading zone help too?",
              isCorrect: true,
              feedback: "Constructive, practical, and respectful!"
            },
            {
              id: "t4-c1-r2",
              text: "You\u2019re just afraid of change\u2014bike lanes always help businesses.",
              isCorrect: false,
              feedback: 'Dismissing his worry as "fear of change" feels patronizing. Offer real parking solutions!'
            }
          ],
          steelmannedSummary: "Quick morning customer access is vital for your bakery, so losing front-door spots feels like a serious risk.",
          calmResponse: "The pilot adds 18 quick-pickup spots around the corner on Cedar Ave plus bike racks\u2014would marking a morning loading zone right by your alley help?"
        },
        {
          id: "t4-c2",
          author: "PedalPowerZoe",
          role: "8th Grade Bike Commuter",
          avatarIndex: 0,
          initialHeated: true,
          waveIndex: 0,
          heatDrainPerSec: 0.5,
          rawText: "Drivers complaining about 30 extra seconds literally value their convenience more than kids\u2019 lives! I almost got doored twice this month.",
          tokens: [
            {
              id: "t4-c2-a",
              text: "Drivers complaining about 30 extra seconds literally value their convenience more than kids\u2019 lives!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t4-c2-b",
              text: "I almost got doored twice this month.",
              clickable: true,
              feedback: "Her close calls on the road are real and scary\u2014spot the strawman that attacks drivers\u2019 character!"
            }
          ],
          strawmanExplanation: "Spot on! Accusing drivers of valuing seconds over kids\u2019 lives makes commuters defensive instead of allies.",
          steelmanOptions: [
            {
              id: "t4-c2-s1",
              text: "Having two close calls with car doors is genuinely scary, and students deserve a safe, predictable way to bike to school.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Powerful Steelman! It honors Zoe\u2019s real safety experience without attacking drivers."
            },
            {
              id: "t4-c2-s2",
              text: "You just want to take over the entire road for bikes.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman\u2014she just wants to get to school safely."
            },
            {
              id: "t4-c2-s3",
              text: "Just ride slower on the sidewalk then.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Sidewalks aren\u2019t safe for fast bikes or pedestrians, and that brushes off her worry."
            }
          ],
          responseOptions: [
            {
              id: "t4-c2-r1",
              text: "Nobody wants students having close calls! Sharing your exact near-miss intersections helps engineers place the buffer planters where they protect riders most.",
              isCorrect: true,
              feedback: "Turns frustration into actionable safety input!"
            },
            {
              id: "t4-c2-r2",
              text: "Stop blaming drivers for everything\u2014cyclists run stop signs too.",
              isCorrect: false,
              feedback: "Whataboutism heats up flame wars fast. Focus on shared safety!"
            }
          ],
          steelmannedSummary: "Nearly getting hit by car doors twice is frightening, and students need a genuinely safe route to school.",
          calmResponse: "Every neighbor wants kids arriving safely\u2014could you mark which Maple St. blocks felt most dangerous so planners prioritize the buffer planters there?"
        },
        {
          id: "t4-c3",
          author: "CarpoolCarlos",
          role: "Parent & Nurse",
          avatarIndex: 1,
          initialHeated: true,
          waveIndex: 1,
          heatDrainPerSec: 0.55,
          rawText: "These bike extremists want to trap ambulances in permanent gridlock! I drive to the hospital at 7 AM and Maple St. is already tight.",
          tokens: [
            {
              id: "t4-c3-a",
              text: "These bike extremists want to trap ambulances in permanent gridlock!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t4-c3-b",
              text: "I drive to the hospital at 7 AM and Maple St. is already tight.",
              clickable: true,
              feedback: 'Emergency access and hospital commutes are real concerns! Spot the "bike extremists" caricature.'
            }
          ],
          strawmanExplanation: 'Caught it! Calling neighbors "bike extremists who want to trap ambulances" is a dramatic Strawman.',
          steelmanOptions: [
            {
              id: "t4-c3-s1",
              text: "Emergency vehicles and essential workers like nurses need clear, reliable passage without bottlenecks.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Strong Steelman! Emergency access is a shared priority for everyone."
            },
            {
              id: "t4-c3-s2",
              text: "You\u2019re against any safety upgrades on Maple Street.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That turns Carlos\u2019s real concern into a Strawman."
            },
            {
              id: "t4-c3-s3",
              text: "Just leave earlier for your shift.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Dismissing a nurse\u2019s commute and ambulance access hurts trust."
            }
          ],
          responseOptions: [
            {
              id: "t4-c3-r1",
              text: "Emergency access is non-negotiable. The fire chief reviewed the lane width\u2014it keeps an 11-foot travel lane plus mountable flex-posts so ambulances pass smoothly.",
              isCorrect: true,
              feedback: "Evidence-based and calming! Direct fire-chief review builds real confidence."
            },
            {
              id: "t4-c3-r2",
              text: "Nobody is trapping ambulances, stop spreading fear.",
              isCorrect: false,
              feedback: 'Accusing him of "spreading fear" raises the temperature. Share the engineering facts!'
            }
          ],
          steelmannedSummary: "Ambulances and hospital workers need reliable, unobstructed lanes during morning shifts.",
          calmResponse: "The fire department signed off on the 11-foot travel lane and soft flex-posts so emergency vehicles can always clear traffic smoothly."
        },
        {
          id: "t4-c4",
          author: "WinterWalkerWanda",
          role: "Retired Teacher",
          avatarIndex: 2,
          initialHeated: true,
          waveIndex: 1,
          heatDrainPerSec: 0.55,
          rawText: "What a joke\u2014nobody bikes when it rains or snows! Why ruin the street permanently for three sunny weeks a year?",
          tokens: [
            {
              id: "t4-c4-a",
              text: "What a joke\u2014nobody bikes when it rains or snows! Why ruin the street permanently for three sunny weeks a year?",
              clickable: true,
              isStrawman: true
            }
          ],
          strawmanExplanation: 'Yes! Claiming it\u2019s "permanent" and only used "three weeks a year" exaggerates both the weather and the 6-month trial.',
          steelmanOptions: [
            {
              id: "t4-c4-s1",
              text: "You want street investments to be genuinely useful across the seasons and reversible if usage turns out to be low.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Thoughtful Steelman! Asking for real-world data and reversibility is smart civic thinking."
            },
            {
              id: "t4-c4-s2",
              text: "You think nobody should exercise outdoors.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman about Wanda."
            },
            {
              id: "t4-c4-s3",
              text: "People have raincoats, so weather doesn\u2019t matter.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "That brushes off her practical question about year-round value."
            }
          ],
          responseOptions: [
            {
              id: "t4-c4-r1",
              text: "That\u2019s why this is a 6-month reversible test using planters! Traffic counters will measure real ridership in rain and shine before any permanent vote.",
              isCorrect: true,
              feedback: "Great! Highlighting the reversible pilot and real metrics answers her concern directly."
            },
            {
              id: "t4-c4-r2",
              text: "Actually plenty of people bike in rain\u2014you just don\u2019t notice them.",
              isCorrect: false,
              feedback: "That feels argumentative. Point to the reversible trial and real data instead!"
            }
          ],
          steelmannedSummary: "You want to be sure a major street change gets steady use\u2014and isn\u2019t locked in permanently if it doesn\u2019t work.",
          calmResponse: "That\u2019s why the city is using temporary planters for a 6-month pilot with real usage counters before neighbors vote on keeping it!"
        },
        {
          id: "t4-c5",
          author: "ScooterDevon",
          role: "6th Grade Student",
          avatarIndex: 0,
          initialHeated: true,
          waveIndex: 2,
          heatDrainPerSec: 0.55,
          rawText: "Older neighbors just hate anything new and fun! We never get asked what helps kids get around safely.",
          tokens: [
            {
              id: "t4-c5-a",
              text: "Older neighbors just hate anything new and fun!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t4-c5-b",
              text: "We never get asked what helps kids get around safely.",
              clickable: true,
              feedback: "Wanting youth voices included in town planning is super important! Spot the unfair stereotype."
            }
          ],
          strawmanExplanation: 'Good eye! Saying older neighbors "hate anything new and fun" stereotypes a whole group instead of listening.',
          steelmanOptions: [
            {
              id: "t4-c5-s1",
              text: "Students travel Maple Street every day and deserve a real voice in making their own route to school safer.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Awesome Steelman! Elevating youth voices without stereotyping older neighbors unites the thread."
            },
            {
              id: "t4-c5-s2",
              text: "You think kids should make all the traffic laws.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman exaggeration."
            },
            {
              id: "t4-c5-s3",
              text: "Kids don\u2019t pay property taxes so let adults handle it.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Dismissing youth perspectives hurts Community Trust."
            }
          ],
          responseOptions: [
            {
              id: "t4-c5-r1",
              text: 'Student perspectives are essential! What if middle-schoolers and senior walkers do a joint "walk & roll audit" of Maple St. next Saturday?',
              isCorrect: true,
              feedback: "Intergenerational teamwork! That\u2019s peak digital citizenship."
            },
            {
              id: "t4-c5-r2",
              text: "Respect your elders instead of complaining about them.",
              isCorrect: false,
              feedback: "Scolding shuts kids down. Invite collaboration across generations!"
            }
          ],
          steelmannedSummary: "Kids use Maple Street every day and deserve a meaningful seat at the table when planning safer routes.",
          calmResponse: 'Youth input makes streets better for everyone\u2014would you join a Saturday "Walk & Roll Audit" alongside older neighbors to spot tricky crossings together?'
        },
        {
          id: "t4-c6",
          author: "HandicapAccessHannah",
          role: "Mobility Advocate",
          avatarIndex: 3,
          initialHeated: true,
          waveIndex: 2,
          heatDrainPerSec: 0.55,
          rawText: "Planners completely erased disabled residents from the map! If you block curb drop-offs, how do wheelchair vans reach Main Street?",
          tokens: [
            {
              id: "t4-c6-a",
              text: "Planners completely erased disabled residents from the map!",
              clickable: true,
              isStrawman: true
            },
            {
              id: "t4-c6-b",
              text: "If you block curb drop-offs, how do wheelchair vans reach Main Street?",
              clickable: true,
              feedback: 'Wheelchair van curb access is a vital real-world question! Spot the "completely erased" exaggeration.'
            }
          ],
          strawmanExplanation: 'Right! Saying planners "completely erased" residents assumes bad intent\u2014while her actual question about wheelchair curb drop-offs is crucial.',
          steelmanOptions: [
            {
              id: "t4-c6-s1",
              text: "Accessible curb drop-offs for wheelchair vans and mobility aids must be protected\u2014not blocked\u2014by any street redesign.",
              isCorrect: true,
              kind: "steelman",
              feedback: "Essential Steelman! Accessibility is a cornerstone of a healthy community."
            },
            {
              id: "t4-c6-s2",
              text: "You think bike lanes are always illegal.",
              isCorrect: false,
              kind: "strawman",
              feedback: "That\u2019s a Strawman\u2014she\u2019s asking for safe curb access."
            },
            {
              id: "t4-c6-s3",
              text: "Most people walk or bike anyway, so curb spaces are minor.",
              isCorrect: false,
              kind: "dismissive",
              feedback: "Accessibility is never minor\u2014always affirm it!"
            }
          ],
          responseOptions: [
            {
              id: "t4-c6-r1",
              text: "Zero handicap spots are removed, and the pilot includes flush ADA ramp cutouts at every block. Would you test the curb ramp spacing with our design team before paint goes down?",
              isCorrect: true,
              feedback: "Gold-standard civic moderation: facts + inclusion + real partnership!"
            },
            {
              id: "t4-c6-r2",
              text: "Calm down, obviously the city follows ADA rules.",
              isCorrect: false,
              feedback: "Brushing off accessibility questions undermines trust. Invite real review!"
            }
          ],
          steelmannedSummary: "Safe, unobstructed curb drop-offs for wheelchair vans and mobility aids must be guaranteed on Maple Street.",
          calmResponse: "Zero handicap spaces are removed, and flush ADA curb cutouts are built into every block\u2014would you join our pre-launch curb check to verify every ramp?"
        }
      ]
    }
  ];

  // src/main.ts
  var STORAGE_KEY = "steelman_steward_progress_v1";
  var DEFAULT_PROGRESS = {
    completedThreadIds: [],
    earnedBadges: [],
    highScore: 0
  };
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  var SteelmanStewardGame = class {
    appEl;
    ambient;
    sound;
    screen = "title";
    levelIndex = 0;
    score = 0;
    trust = 60;
    calmTone = 55;
    paused = false;
    commentStates = /* @__PURE__ */ new Map();
    deployedPinIds = /* @__PURE__ */ new Set();
    currentWave = 0;
    maxWaveInThread = 0;
    waveTimer = 0;
    mistakesInThread = 0;
    workbench = {
      commentId: null,
      step: 1,
      feedbackText: null,
      feedbackTone: "info",
      wrongTokenId: null,
      wrongOptionId: null,
      selectedSteelmanText: null
    };
    activeWizard = null;
    seenWizards = /* @__PURE__ */ new Set();
    glossaryOpen = false;
    toasts = [];
    nextToastId = 1;
    progress = { ...DEFAULT_PROGRESS };
    rafId = 0;
    lastTimestamp = 0;
    uiTickAccumulator = 0;
    coarsePointer = false;
    constructor() {
      const app = document.getElementById("app");
      const canvas = document.getElementById("bg-canvas");
      if (!app || !canvas) {
        throw new Error("Missing #app or #bg-canvas root elements");
      }
      this.appEl = app;
      this.ambient = new AmbientCanvas(canvas);
      this.sound = new SoundController();
      this.coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.registerWindowHandle();
      this.bindGlobalInputs();
      void this.hydrateProgress();
      this.render();
      this.startLoop();
    }
    async hydrateProgress() {
      try {
        const saved = await loadState(STORAGE_KEY, DEFAULT_PROGRESS);
        if (saved && Array.isArray(saved.earnedBadges)) {
          this.progress = {
            completedThreadIds: saved.completedThreadIds ?? [],
            earnedBadges: saved.earnedBadges ?? [],
            highScore: typeof saved.highScore === "number" ? saved.highScore : 0
          };
          if (this.screen === "title") {
            this.render();
          }
        }
      } catch {
      }
    }
    persistProgress() {
      void saveState(STORAGE_KEY, this.progress).catch(() => {
      });
    }
    get currentThread() {
      return FORUM_THREADS[this.levelIndex] ?? FORUM_THREADS[0];
    }
    isModalBlockingSim() {
      return this.paused || this.glossaryOpen || this.activeWizard !== null || this.screen !== "playing";
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          const heatedComments = self.currentThread.comments.filter((c) => !c.isOpeningPost);
          const resolvedCount = heatedComments.filter(
            (c) => self.commentStates.get(c.id)?.status === "steelmanned"
          ).length;
          return {
            screen: self.screen,
            score: self.score,
            lives: Math.max(0, Math.ceil(self.trust / 34)),
            trust: Math.round(self.trust),
            calmTone: Math.round(self.calmTone),
            levelIndex: self.levelIndex,
            resolvedCount,
            totalHeated: heatedComments.length,
            badges: [...self.progress.earnedBadges],
            paused: self.isModalBlockingSim(),
            player: {
              selectedCommentId: self.workbench.commentId,
              workbenchStep: self.workbench.step,
              pinsDeployed: self.deployedPinIds.size
            }
          };
        },
        sim(seconds) {
          const step = 1 / 60;
          let remaining = Math.max(0, seconds);
          while (remaining > 1e-4) {
            const dt = Math.min(step, remaining);
            self.stepSimulation(dt);
            remaining -= dt;
          }
          self.updateLiveHudDom();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startLevel(index) {
          const clamped = Math.max(0, Math.min(FORUM_THREADS.length - 1, index));
          self.startLevel(clamped, false);
        }
      };
    }
    bindGlobalInputs() {
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.glossaryOpen) {
            this.glossaryOpen = false;
            this.sound.playUiClick();
            this.render();
            return;
          }
          if (this.activeWizard) {
            this.dismissWizard();
            return;
          }
          if (this.workbench.commentId) {
            this.workbench.commentId = null;
            this.sound.playUiClick();
            this.render();
          }
        }
        if (this.screen === "playing" && !this.isModalBlockingSim()) {
          if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "s" || e.key === "d") {
            e.preventDefault();
            this.cycleHeatedComment(1);
            return;
          }
          if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "w" || e.key === "a") {
            e.preventDefault();
            this.cycleHeatedComment(-1);
            return;
          }
          if ((e.key === "Enter" || e.key === " ") && !this.workbench.commentId) {
            e.preventDefault();
            this.cycleHeatedComment(1);
            return;
          }
          if (this.workbench.commentId) {
            const idx = ["1", "2", "3"].indexOf(e.key);
            if (idx >= 0) {
              const comment = this.findComment(this.workbench.commentId);
              if (!comment) return;
              if (this.workbench.step === 2 && comment.steelmanOptions?.[idx]) {
                this.handleSteelmanChoice(comment, comment.steelmanOptions[idx].id);
              } else if (this.workbench.step === 3 && comment.responseOptions?.[idx]) {
                this.handleResponseChoice(comment, comment.responseOptions[idx].id);
              }
            }
          }
        }
      });
    }
    cycleHeatedComment(dir) {
      const heated = this.currentThread.comments.filter((c) => {
        const rt = this.commentStates.get(c.id);
        return rt && rt.visible && rt.status === "heated";
      });
      if (heated.length === 0) return;
      if (!this.workbench.commentId) {
        this.selectComment(heated[0].id);
        return;
      }
      const curIdx = heated.findIndex((c) => c.id === this.workbench.commentId);
      const nextIdx = (curIdx + dir + heated.length) % heated.length;
      this.selectComment(heated[nextIdx].id);
    }
    startLoop() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const rawDt = (now - this.lastTimestamp) / 1e3;
        this.lastTimestamp = now;
        const dt = Math.min(0.1, Math.max(0, rawDt));
        this.stepSimulation(dt);
        this.ambient.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    stepSimulation(dt) {
      this.ambient.setCalmTone(this.calmTone);
      this.ambient.update(dt);
      if (this.isModalBlockingSim()) return;
      const thread = this.currentThread;
      let coolFactor = 1;
      for (const pin of thread.pins) {
        if (this.deployedPinIds.has(pin.id)) {
          coolFactor = Math.max(0.25, coolFactor - pin.coolBonus);
        }
      }
      let activeHeatedCount = 0;
      let totalDrain = 0;
      for (const c of thread.comments) {
        const rt = this.commentStates.get(c.id);
        if (rt && rt.visible && rt.status === "heated") {
          activeHeatedCount++;
          totalDrain += (c.heatDrainPerSec ?? 0) * coolFactor;
        }
      }
      if (totalDrain > 0) {
        this.trust = Math.max(0, this.trust - totalDrain * dt);
        if (this.trust <= 0) {
          this.trust = 0;
          this.calmTone = 10;
          this.screen = "gameover";
          this.sound.playEscalationAlert();
          this.render();
          return;
        }
      }
      if (thread.waveIntervalSec > 0 && this.currentWave < this.maxWaveInThread) {
        const waveRate = Math.max(0.55, coolFactor);
        this.waveTimer -= dt * waveRate;
        if (this.waveTimer <= 0) {
          this.triggerNextWave();
        }
      }
      const targetCalm = this.computeTargetCalmTone(activeHeatedCount);
      this.calmTone += (targetCalm - this.calmTone) * Math.min(1, dt * 2.5);
      this.uiTickAccumulator += dt;
      if (this.uiTickAccumulator >= 0.2) {
        this.uiTickAccumulator = 0;
        this.updateLiveHudDom();
      }
    }
    computeTargetCalmTone(activeHeatedCount) {
      const heatedTotal = this.currentThread.comments.filter((c) => !c.isOpeningPost).length;
      const resolved = this.currentThread.comments.filter(
        (c) => !c.isOpeningPost && this.commentStates.get(c.id)?.status === "steelmanned"
      ).length;
      const ratio = heatedTotal > 0 ? resolved / heatedTotal : 1;
      const pinBonus = this.deployedPinIds.size * 7;
      const heatPenalty = activeHeatedCount * 4;
      return Math.max(12, Math.min(100, 32 + ratio * 56 + pinBonus - heatPenalty));
    }
    updateLiveHudDom() {
      if (this.screen !== "playing") return;
      const trustValEl = document.getElementById("hud-trust-val");
      const trustFillEl = document.getElementById("hud-trust-fill");
      const thermoNeedleEl = document.getElementById("hud-thermo-needle");
      const thermoLabelEl = document.getElementById("hud-thermo-label");
      const waveChipEl = document.getElementById("hud-wave-chip");
      const roundedTrust = Math.round(this.trust);
      if (trustValEl) trustValEl.textContent = `${roundedTrust}%`;
      if (trustFillEl) {
        trustFillEl.style.width = `${roundedTrust}%`;
        trustFillEl.classList.toggle("warn", roundedTrust < 38);
      }
      const tone = Math.round(this.calmTone);
      if (thermoNeedleEl) {
        thermoNeedleEl.style.left = `${tone}%`;
      }
      if (thermoLabelEl) {
        thermoLabelEl.textContent = this.getCalmLabel(tone);
        thermoLabelEl.style.color = tone >= 72 ? "#2f6a3c" : tone >= 45 ? "#9e5d10" : "#b73b1d";
      }
      if (waveChipEl && this.currentThread.waveIntervalSec > 0 && this.currentWave < this.maxWaveInThread) {
        waveChipEl.textContent = `Wave in ${Math.max(1, Math.ceil(this.waveTimer))}s`;
      }
    }
    getCalmLabel(tone) {
      if (tone >= 78) return "Constructive";
      if (tone >= 56) return "Calm";
      if (tone >= 36) return "Warm";
      return "Heated";
    }
    findComment(id) {
      if (!id) return void 0;
      return this.currentThread.comments.find((c) => c.id === id);
    }
    startLevel(index, showWizard = true) {
      this.levelIndex = Math.max(0, Math.min(FORUM_THREADS.length - 1, index));
      const thread = this.currentThread;
      this.screen = "playing";
      this.trust = thread.startingTrust;
      this.calmTone = 34;
      this.currentWave = 0;
      this.maxWaveInThread = thread.comments.reduce((acc, c) => Math.max(acc, c.waveIndex ?? 0), 0);
      this.waveTimer = thread.waveIntervalSec;
      this.deployedPinIds.clear();
      this.mistakesInThread = 0;
      this.workbench = {
        commentId: null,
        step: 1,
        feedbackText: null,
        feedbackTone: "info",
        wrongTokenId: null,
        wrongOptionId: null,
        selectedSteelmanText: null
      };
      this.commentStates.clear();
      for (const c of thread.comments) {
        const waveIdx = c.waveIndex ?? 0;
        this.commentStates.set(c.id, {
          id: c.id,
          visible: c.isOpeningPost || waveIdx === 0,
          status: c.isOpeningPost ? "neutral" : "heated",
          justTransformed: false
        });
      }
      if (showWizard && !thread.isTutorial && thread.introWizardId && !this.seenWizards.has(thread.introWizardId)) {
        this.activeWizard = CONCEPT_WIZARDS[thread.introWizardId] ?? null;
      } else {
        this.activeWizard = null;
      }
      this.render();
    }
    dismissWizard() {
      if (this.activeWizard) {
        this.seenWizards.add(this.activeWizard.id);
        this.activeWizard = null;
        this.sound.playUiClick();
        this.render();
      }
    }
    triggerNextWave() {
      this.currentWave++;
      const thread = this.currentThread;
      let newlyAdded = 0;
      for (const c of thread.comments) {
        if ((c.waveIndex ?? 0) === this.currentWave) {
          const rt = this.commentStates.get(c.id);
          if (rt && !rt.visible) {
            rt.visible = true;
            newlyAdded++;
          }
        }
      }
      this.waveTimer = thread.waveIntervalSec;
      if (newlyAdded > 0) {
        this.sound.playEscalationAlert();
        this.ambient.triggerWavePulse();
        this.pushToast(
          `Escalation Wave! ${newlyAdded} new heated ${newlyAdded === 1 ? "reply" : "replies"} joined the thread.`,
          "wave"
        );
        this.render();
      }
    }
    selectComment(commentId) {
      const rt = this.commentStates.get(commentId);
      if (!rt || rt.status !== "heated") return;
      this.sound.playUiClick();
      this.workbench = {
        commentId,
        step: 1,
        feedbackText: this.currentThread.isTutorial && commentId === "t1-c1" ? "Tap the highlighted Strawman phrase that twists the other side\u2019s motive!" : "Tap the phrase in this comment that exaggerates or attacks a Strawman.",
        feedbackTone: "info",
        wrongTokenId: null,
        wrongOptionId: null,
        selectedSteelmanText: null
      };
      this.render();
    }
    handleTokenClick(comment, tokenId) {
      const token = comment.tokens?.find((t) => t.id === tokenId);
      if (!token || !token.clickable) return;
      if (token.isStrawman) {
        this.sound.playHighlightChime();
        this.score += 35;
        this.workbench.step = 2;
        this.workbench.wrongTokenId = null;
        this.workbench.feedbackText = comment.strawmanExplanation ?? "Great catch! You spotted the Strawman phrase.";
        this.workbench.feedbackTone = "good";
        navigator.vibrate?.(12);
      } else {
        this.sound.playWrongNudge();
        this.mistakesInThread++;
        this.workbench.wrongTokenId = tokenId;
        this.workbench.feedbackText = token.feedback ?? "That part is actually neutral or a real concern. Look for the unfair exaggeration!";
        this.workbench.feedbackTone = "nudge";
      }
      this.render();
    }
    handleSteelmanChoice(comment, optionId) {
      const opt = comment.steelmanOptions?.find((o) => o.id === optionId);
      if (!opt) return;
      if (opt.isCorrect) {
        this.sound.playHighlightChime();
        this.score += 55;
        this.workbench.step = 3;
        this.workbench.wrongOptionId = null;
        this.workbench.selectedSteelmanText = opt.text;
        this.workbench.feedbackText = opt.feedback;
        this.workbench.feedbackTone = "good";
        navigator.vibrate?.(12);
      } else {
        this.sound.playWrongNudge();
        this.mistakesInThread++;
        this.workbench.wrongOptionId = optionId;
        this.workbench.feedbackText = opt.feedback;
        this.workbench.feedbackTone = "nudge";
        if (!this.currentThread.isTutorial) {
          this.trust = Math.max(5, this.trust - 3);
        }
      }
      this.render();
    }
    handleResponseChoice(comment, optionId) {
      const opt = comment.responseOptions?.find((o) => o.id === optionId);
      if (!opt) return;
      if (opt.isCorrect) {
        this.completeCommentTransformation(comment);
      } else {
        this.sound.playWrongNudge();
        this.mistakesInThread++;
        this.workbench.wrongOptionId = optionId;
        this.workbench.feedbackText = opt.feedback;
        this.workbench.feedbackTone = "nudge";
        if (!this.currentThread.isTutorial) {
          this.trust = Math.max(5, this.trust - 3);
        }
        this.render();
      }
    }
    completeCommentTransformation(comment) {
      const rt = this.commentStates.get(comment.id);
      if (!rt) return;
      rt.status = "steelmanned";
      rt.justTransformed = true;
      this.sound.playSteelmanChord();
      this.ambient.burstGold(0.38, 0.52);
      navigator.vibrate?.(18);
      this.score += 120;
      this.trust = Math.min(100, this.trust + 14);
      this.calmTone = Math.min(100, this.calmTone + 18);
      this.workbench = {
        commentId: null,
        step: 1,
        feedbackText: null,
        feedbackTone: "info",
        wrongTokenId: null,
        wrongOptionId: null,
        selectedSteelmanText: null
      };
      this.pushToast(`Steelmanned ${comment.author}\u2019s reply! +14% Community Trust`, "normal");
      const anyVisibleHeated = this.currentThread.comments.some((c) => {
        const st = this.commentStates.get(c.id);
        return st && st.visible && st.status === "heated";
      });
      if (!anyVisibleHeated && this.currentWave < this.maxWaveInThread) {
        this.waveTimer = Math.min(this.waveTimer, 1.8);
      }
      this.checkThreadCompletion();
      this.render();
      window.setTimeout(() => {
        rt.justTransformed = false;
      }, 1150);
    }
    deployPin(pinId) {
      if (this.deployedPinIds.has(pinId)) return;
      const pin = this.currentThread.pins.find((p) => p.id === pinId);
      if (!pin) return;
      this.deployedPinIds.add(pinId);
      this.sound.playPinClick();
      this.ambient.burstPin(0.35, 0.25);
      navigator.vibrate?.(12);
      this.score += 75;
      this.trust = Math.min(100, this.trust + pin.trustBoost);
      this.calmTone = Math.min(100, this.calmTone + 10);
      this.pushToast(`Pinned "${pin.source}"! +${pin.trustBoost}% Trust & cooled thread heat.`, "normal");
      this.checkThreadCompletion();
      this.render();
    }
    checkThreadCompletion() {
      const thread = this.currentThread;
      const allHeatedResolved = thread.comments.filter((c) => !c.isOpeningPost).every((c) => this.commentStates.get(c.id)?.status === "steelmanned");
      if (!allHeatedResolved) return;
      if (this.trust < thread.targetTrust && this.deployedPinIds.size < thread.pins.length) {
        this.pushToast(
          `All comments steelmanned! Pin a Context Pin to lift Community Trust to ${thread.targetTrust}%!`,
          "normal"
        );
        return;
      }
      this.trust = Math.max(this.trust, thread.targetTrust);
      this.calmTone = 96;
      this.score += 200;
      if (!this.progress.completedThreadIds.includes(thread.id)) {
        this.progress.completedThreadIds.push(thread.id);
      }
      if (!this.progress.earnedBadges.includes(thread.badgeName)) {
        this.progress.earnedBadges.push(thread.badgeName);
      }
      if (this.score > this.progress.highScore) {
        this.progress.highScore = this.score;
      }
      this.persistProgress();
      this.sound.playBadgeUnlock();
      this.ambient.burstGold(0.5, 0.42);
      this.screen = this.levelIndex === FORUM_THREADS.length - 1 ? "victory" : "levelComplete";
    }
    pushToast(text, kind) {
      const id = this.nextToastId++;
      this.toasts.push({ id, text, kind });
      if (this.toasts.length > 2) {
        this.toasts.shift();
      }
      this.renderToasts();
      window.setTimeout(() => {
        this.toasts = this.toasts.filter((t) => t.id !== id);
        this.renderToasts();
      }, 3400);
    }
    renderToasts() {
      let container = document.getElementById("toast-container");
      if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.className = "toast-container";
        document.body.appendChild(container);
      }
      container.innerHTML = this.toasts.map((t) => `<div class="toast ${t.kind === "wave" ? "wave" : ""}">${escapeHtml(t.text)}</div>`).join("");
    }
    // ==================== RENDERING ====================
    render() {
      if (this.screen === "title") {
        this.appEl.innerHTML = this.glossaryOpen ? this.renderGlossaryModal() : this.renderTitleScreen();
        this.bindTitleEvents();
        return;
      }
      if (this.activeWizard) {
        this.appEl.innerHTML = this.renderWizardModal(this.activeWizard);
        this.bindGameplayEvents();
        return;
      }
      if (this.glossaryOpen) {
        this.appEl.innerHTML = this.renderGlossaryModal();
        this.bindGameplayEvents();
        return;
      }
      if (this.screen === "levelComplete") {
        this.appEl.innerHTML = this.renderLevelCompleteModal();
        this.bindGameplayEvents();
        return;
      }
      if (this.screen === "victory") {
        this.appEl.innerHTML = this.renderVictoryModal();
        this.bindGameplayEvents();
        return;
      }
      if (this.screen === "gameover") {
        this.appEl.innerHTML = this.renderGameOverModal();
        this.bindGameplayEvents();
        return;
      }
      this.appEl.innerHTML = `
      ${this.renderHudBar()}
      <main class="workspace">
        ${this.renderForumColumn()}
        ${this.renderWorkbenchColumn()}
      </main>
    `;
      this.bindGameplayEvents();
      this.updateLiveHudDom();
    }
    renderTitleScreen() {
      const badgeCount = this.progress.earnedBadges.length;
      const totalBadges = FORUM_THREADS.length;
      const actionVerb = this.coarsePointer ? "Tap" : "Click";
      return `
      <section class="title-overlay">
        <div class="title-card">
          <div class="title-hero">
            <div class="title-avatar-wrap">
              <img src="assets/sprites/steward_avatar.png" alt="Community Steward" />
            </div>
            <div class="title-text-col">
              <div class="title-kicker">Digital Citizenship &amp; Constructive Debate</div>
              <h1 class="title-heading">Steelman Steward</h1>
              <p class="title-subtitle">
                Turn heated online flame wars into calm, curiosity-driven dialogue. Practice spotting
                <strong>Strawmen</strong>, building fair <strong>Steelmen</strong>, and anchoring threads with verified
                <strong>Context Pins</strong>.
              </p>
            </div>
          </div>

          <div class="title-pillars">
            <div class="pillar-chip">
              <strong>1. Spot the Strawman</strong>
              <span>${actionVerb} exaggerated phrases that twist someone\u2019s real concern.</span>
            </div>
            <div class="pillar-chip">
              <strong>2. Steelman It</strong>
              <span>State the other side\u2019s strongest, fairest point before replying.</span>
            </div>
            <div class="pillar-chip">
              <strong>3. Raise Trust</strong>
              <span>Pair calm evidence with Context Pins to earn Steelman Badges.</span>
            </div>
          </div>

          <div class="title-actions">
            <div class="title-progress-note">
              <img src="assets/sprites/badge_steelman.png" alt="" />
              <span>
                ${badgeCount > 0 ? `<strong>${badgeCount}/${totalBadges}</strong> Steelman Badges earned` : "Includes a friendly guided tutorial for K\u201312 &amp; parents"}
              </span>
            </div>
            <div class="title-btn-group">
              <button class="btn btn-secondary" id="btn-title-glossary" type="button">Field Guide</button>
              <button class="btn btn-primary" id="btn-start-game" type="button">
                ${badgeCount > 0 && badgeCount < totalBadges ? "Continue Moderating" : "Start Moderating"}
              </button>
            </div>
          </div>
        </div>
      </section>
      ${this.glossaryOpen ? this.renderGlossaryModal() : ""}
    `;
    }
    renderHudBar() {
      const thread = this.currentThread;
      const muted = this.sound.isMuted();
      const roundedTrust = Math.round(this.trust);
      const tone = Math.round(this.calmTone);
      return `
      <header class="hud-bar">
        <div class="hud-brand">
          <span class="hud-level-badge">Thread ${thread.levelNumber}/${FORUM_THREADS.length}</span>
          <span class="hud-thread-name">${escapeHtml(thread.title)}</span>
        </div>

        <div class="hud-meters">
          <div class="meter-box" title="Keep Community Trust above ${thread.targetTrust}%">
            <div class="meter-header">
              <span>Community Trust</span>
              <span class="meter-val" id="hud-trust-val">${roundedTrust}%</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill trust ${roundedTrust < 38 ? "warn" : ""}" id="hud-trust-fill" style="width:${roundedTrust}%"></div>
              <div class="meter-target-marker" style="left:${thread.targetTrust}%" title="Goal: ${thread.targetTrust}%"></div>
            </div>
          </div>

          <div class="thermo-box" title="Calm-Tone Thermometer">
            <div class="thermo-bulb-wrap">
              <div class="thermo-tube">
                <div class="thermo-needle" id="hud-thermo-needle" style="left:${tone}%"></div>
              </div>
            </div>
            <span class="thermo-label" id="hud-thermo-label">${this.getCalmLabel(tone)}</span>
          </div>
        </div>

        <div class="hud-actions">
          <span class="badge-pill" title="Steelman Badges Earned">
            <img src="assets/sprites/badge_steelman.png" alt="" />
            <span>${this.progress.earnedBadges.length}/${FORUM_THREADS.length}</span>
          </span>
          <button class="btn btn-icon" id="btn-glossary" type="button" title="Open Field Guide Glossary">Guide</button>
          <button class="btn btn-icon" id="btn-mute" type="button" aria-label="${muted ? "Unmute audio" : "Mute audio"}">
            ${muted ? "Muted" : "Sound"}
          </button>
        </div>
      </header>
    `;
    }
    renderForumColumn() {
      const thread = this.currentThread;
      const heatedTotal = thread.comments.filter((c) => !c.isOpeningPost).length;
      const resolved = thread.comments.filter(
        (c) => !c.isOpeningPost && this.commentStates.get(c.id)?.status === "steelmanned"
      ).length;
      const deployedPins = thread.pins.filter((p) => this.deployedPinIds.has(p.id));
      const hasWaves = thread.waveIntervalSec > 0 && this.currentWave < this.maxWaveInThread;
      const verb = this.coarsePointer ? "Tap" : "Click";
      return `
      <section class="forum-col" aria-label="Community Forum Thread">
        <div class="thread-header-card" id="pin-dropzone">
          <div class="thread-topic-row">
            <h1 class="thread-topic-title">${escapeHtml(thread.title)}</h1>
            <div class="thread-status-pills">
              <span class="status-chip progress">${resolved}/${heatedTotal} Steelmanned</span>
              ${hasWaves ? `<span class="status-chip wave" id="hud-wave-chip">Wave in ${Math.max(1, Math.ceil(this.waveTimer))}s</span>` : ""}
              ${deployedPins.length > 0 ? `<span class="status-chip cooled">Cooled \xD7${deployedPins.length}</span>` : ""}
            </div>
          </div>
          <p class="thread-prompt-desc">${escapeHtml(thread.subtitle)}</p>
          ${deployedPins.length > 0 ? `<div class="pinned-sources-row">
                  ${deployedPins.map(
        (p) => `
                        <div class="pinned-source-tag">
                          <img src="assets/sprites/context_pin.png" alt="" />
                          <span><strong>${escapeHtml(p.source)}:</strong> ${escapeHtml(p.summary)}</span>
                        </div>
                      `
      ).join("")}
                </div>` : ""}
        </div>

        ${thread.pins.length > 0 ? `<div class="pin-tray">
                <div class="pin-tray-label">
                  <img src="assets/sprites/context_pin.png" alt="" />
                  <span>Context Pins (${verb} or drag to thread):</span>
                </div>
                <div class="pin-cards-row">
                  ${thread.pins.map((p) => this.renderPinButton(p)).join("")}
                </div>
              </div>` : ""}

        <div class="comments-feed" id="comments-feed">
          ${thread.comments.filter((c) => this.commentStates.get(c.id)?.visible).map((c) => this.renderCommentCard(c)).join("")}
        </div>
      </section>
    `;
    }
    renderPinButton(pin) {
      const used = this.deployedPinIds.has(pin.id);
      return `
      <button
        class="pin-btn ${used ? "used" : ""}"
        type="button"
        data-pin-id="${pin.id}"
        draggable="${used ? "false" : "true"}"
        ${used ? "disabled" : ""}
        title="${escapeHtml(pin.summary)}"
      >
        <span>${used ? "Pinned:" : "+"} ${escapeHtml(pin.title.replace(/^Pin:\s*/, ""))}</span>
      </button>
    `;
    }
    renderCommentCard(comment) {
      const rt = this.commentStates.get(comment.id);
      const status = rt?.status ?? "neutral";
      const isSelected = this.workbench.commentId === comment.id;
      const isTutorialFirst = this.currentThread.isTutorial && comment.id === "t1-c1" && status === "heated" && !isSelected;
      const verb = this.coarsePointer ? "Tap" : "Click";
      const cardClasses = [
        "comment-card",
        status === "neutral" ? "neutral-op" : status,
        isSelected ? "selected" : "",
        rt?.justTransformed ? "just-transformed" : "",
        isTutorialFirst ? "tutorial-pulse" : ""
      ].filter(Boolean).join(" ");
      const badgeHtml = status === "heated" ? `<span class="temp-badge heated">Heated Reply</span>` : status === "steelmanned" ? `<span class="temp-badge steelmanned">Steelmanned</span>` : `<span class="temp-badge neutral">Thread Host</span>`;
      return `
      <article
        class="${cardClasses}"
        data-comment-id="${comment.id}"
        ${status === "heated" ? 'tabindex="0" role="button"' : ""}
      >
        <div class="comment-top">
          <div class="comment-author-wrap">
            <div class="comment-avatar">
              <img src="assets/sprites/avatar_${comment.avatarIndex}.png" alt="${escapeHtml(comment.author)}" />
            </div>
            <div class="comment-author-meta">
              <span class="comment-author-name">${escapeHtml(comment.author)}</span>
              <span class="comment-author-role">${escapeHtml(comment.role)}</span>
            </div>
          </div>
          ${badgeHtml}
        </div>

        <p class="comment-body">${escapeHtml(comment.rawText)}</p>

        ${status === "heated" ? `<div class="comment-action-hint">
                <span>${isSelected ? "Editing in Steward Workbench..." : `${verb} to Steelman this reply \u2192`}</span>
              </div>` : ""}

        ${status === "steelmanned" ? `<div class="steelmanned-exchange">
                <div class="steelmanned-row">
                  <span class="steelmanned-tag summary">Steelman</span>
                  ${escapeHtml(comment.steelmannedSummary ?? "")}
                </div>
                <div class="steelmanned-row">
                  <span class="steelmanned-tag reply">Calm Reply</span>
                  ${escapeHtml(comment.calmResponse ?? "")}
                </div>
              </div>` : ""}
      </article>
    `;
    }
    renderWorkbenchColumn() {
      const comment = this.findComment(this.workbench.commentId);
      const mobileOpen = comment ? "mobile-open" : "";
      if (!comment) {
        const nextHeated = this.currentThread.comments.find((c) => {
          const rt = this.commentStates.get(c.id);
          return rt && rt.visible && rt.status === "heated";
        });
        const verb = this.coarsePointer ? "Tap" : "Click";
        const isTutorialIdle = this.currentThread.isTutorial;
        return `
        <aside class="workbench-col" aria-label="Steward Workbench">
          <div class="workbench-header">
            <div class="workbench-title-group">
              <h2>${isTutorialIdle ? "Guided Tutorial \xB7 Workbench" : "Steward Workbench"}</h2>
            </div>
          </div>
          <div class="workbench-body">
            <div class="workbench-idle">
              <img src="assets/sprites/steward_avatar.png" alt="Community Steward" />
              <h3>${isTutorialIdle && nextHeated ? "Welcome, Community Steward!" : nextHeated ? "Pick a Heated Reply" : "Great Moderation!"}</h3>
              <p>
                ${isTutorialIdle && nextHeated ? `A <strong>Strawman</strong> twists someone\u2019s point into an unfair cartoon. <strong>Steelmanning</strong> states their strongest, fairest concern before replying calmly.` : nextHeated ? `${verb} <strong>${escapeHtml(nextHeated.author)}\u2019s</strong> orange-red comment on the left to spot the Strawman and build a calm Steelman response.` : "All visible replies are calm! Watch for any incoming wave or deploy a Context Pin."}
              </p>
              ${nextHeated ? `<button class="btn btn-gold" id="btn-quick-select" data-target-id="${nextHeated.id}" type="button">
                      ${isTutorialIdle ? "Start: " : "Open "}${escapeHtml(nextHeated.author)}\u2019s Reply
                    </button>` : ""}
            </div>
          </div>
        </aside>
      `;
      }
      const step = this.workbench.step;
      return `
      <aside class="workbench-col ${mobileOpen}" aria-label="Steward Workbench">
        <div class="workbench-header">
          <div class="workbench-title-group">
            <h2>Steward Workbench</h2>
          </div>
          <button class="btn btn-icon btn-small workbench-close-btn" id="btn-close-workbench" type="button">Close</button>
        </div>

        <div class="step-indicator">
          <div class="step-pill ${step === 1 ? "active" : "done"}">1. Spot Strawman</div>
          <div class="step-pill ${step === 2 ? "active" : step > 2 ? "done" : ""}">2. Steelman It</div>
          <div class="step-pill ${step === 3 ? "active" : ""}">3. Calm Reply</div>
        </div>

        <div class="workbench-body">
          ${this.renderWorkbenchStepContent(comment, step)}
        </div>
      </aside>
    `;
    }
    renderWorkbenchStepContent(comment, step) {
      const isGuidedFirst = this.currentThread.isTutorial && comment.id === "t1-c1";
      const verb = this.coarsePointer ? "Tap" : "Click";
      const feedbackHtml = this.workbench.feedbackText ? `<div class="feedback-banner ${this.workbench.feedbackTone}">${escapeHtml(this.workbench.feedbackText)}</div>` : "";
      if (step === 1) {
        return `
        <div class="coach-tip">
          <img src="assets/sprites/steward_avatar.png" alt="" />
          <div>
            <strong>Step 1 \u2014 Spot the Strawman:</strong> ${verb} the exaggerated phrase in
            <em>${escapeHtml(comment.author)}\u2019s</em> comment that attacks an unfair cartoon instead of the real issue.
          </div>
        </div>

        <div class="phrase-box">
          ${(comment.tokens ?? []).map((t) => {
          const classes = [
            "phrase-token",
            isGuidedFirst && t.isStrawman ? "hint-glow" : "",
            this.workbench.wrongTokenId === t.id ? "wrong-shake" : ""
          ].filter(Boolean).join(" ");
          return `<span class="${classes}" data-token-id="${t.id}" role="button" tabindex="0">${escapeHtml(t.text)}</span> `;
        }).join("")}
        </div>

        ${feedbackHtml}
      `;
      }
      if (step === 2) {
        return `
        <div class="coach-tip">
          <img src="assets/sprites/steward_avatar.png" alt="" />
          <div>
            <strong>Step 2 \u2014 Steelman It:</strong> Choose the summary that states
            <em>${escapeHtml(comment.author)}\u2019s</em> <u>strongest, fairest</u> real concern.
          </div>
        </div>

        ${feedbackHtml}

        <div class="option-list">
          ${(comment.steelmanOptions ?? []).map(
          (opt, idx) => `
                <button
                  class="option-card ${this.workbench.wrongOptionId === opt.id ? "wrong" : ""}"
                  type="button"
                  data-steelman-id="${opt.id}"
                >
                  <strong>${idx + 1}.</strong> ${escapeHtml(opt.text)}
                </button>
              `
        ).join("")}
        </div>
      `;
      }
      return `
      <div class="coach-tip">
        <img src="assets/sprites/steward_avatar.png" alt="" />
        <div>
          <strong>Step 3 \u2014 Calm Evidence-Based Reply:</strong> Now pair your Steelman with a curious, constructive response!
        </div>
      </div>

      ${feedbackHtml}

      <div class="option-list">
        ${(comment.responseOptions ?? []).map(
        (opt, idx) => `
              <button
                class="option-card ${this.workbench.wrongOptionId === opt.id ? "wrong" : ""}"
                type="button"
                data-response-id="${opt.id}"
              >
                <strong>${idx + 1}.</strong> ${escapeHtml(opt.text)}
              </button>
            `
      ).join("")}
      </div>
    `;
    }
    renderWizardModal(wizard) {
      const iconSrc = wizard.icon === "pin" ? "assets/sprites/context_pin.png" : wizard.icon === "badge" ? "assets/sprites/badge_steelman.png" : "assets/sprites/steward_avatar.png";
      return `
      <div class="modal-backdrop" id="wizard-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="${iconSrc}" alt="" />
              <h2 id="wizard-title">${escapeHtml(wizard.title)}</h2>
            </div>
          </div>
          <div class="modal-body">
            <p style="margin:0;font-weight:700;color:var(--calm-sage);font-size:15.5px;">${escapeHtml(wizard.subtitle)}</p>
            ${wizard.paragraphs.map((p) => `<p style="margin:0;">${escapeHtml(p)}</p>`).join("")}
            <div style="background:#faf4e6;border:1px solid var(--border-warm);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;">
              ${wizard.bulletTips.map((b) => `<div style="font-size:14px;">\u2022 ${escapeHtml(b)}</div>`).join("")}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" id="btn-dismiss-wizard" type="button">${escapeHtml(wizard.buttonLabel)}</button>
          </div>
        </div>
      </div>
    `;
    }
    renderGlossaryModal() {
      return `
      <div class="modal-backdrop" id="glossary-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="glossary-title">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/steward_avatar.png" alt="" />
              <h2 id="glossary-title">Steward Field Guide</h2>
            </div>
            <button class="btn btn-icon btn-small" id="btn-close-glossary" type="button">Close</button>
          </div>
          <div class="modal-body">
            <p style="margin:0;color:var(--ink-secondary);font-size:14px;">
              Plain-language definitions for students, parents, and everyday online conversations:
            </p>
            ${GLOSSARY_ENTRIES.map(
        (entry) => `
                <div class="glossary-item">
                  <h4>${escapeHtml(entry.term)}</h4>
                  <p>${escapeHtml(entry.plainDef)}</p>
                  <div class="glossary-example">${escapeHtml(entry.example)}</div>
                </div>
              `
      ).join("")}
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" id="btn-close-glossary-bottom" type="button">Back to Forum</button>
          </div>
        </div>
      </div>
    `;
    }
    renderLevelCompleteModal() {
      const thread = this.currentThread;
      return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/badge_steelman.png" alt="" />
              <h2>Thread Calmed!</h2>
            </div>
          </div>
          <div class="modal-body">
            <div class="badge-showcase">
              <img src="assets/sprites/badge_steelman.png" alt="Steelman Badge" />
              <h3 style="margin:0;font-family:var(--font-display);font-size:24px;">Badge Unlocked: ${escapeHtml(thread.badgeName)}</h3>
              <p style="margin:0;color:var(--ink-secondary);">${escapeHtml(thread.badgeDesc)}</p>
            </div>

            <div class="summary-stats">
              <div class="stat-tile">
                <span class="stat-num">${Math.round(this.trust)}%</span>
                <span class="stat-lbl">Community Trust</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.score}</span>
                <span class="stat-lbl">Steward Score</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.progress.earnedBadges.length}/${FORUM_THREADS.length}</span>
                <span class="stat-lbl">Badges Earned</span>
              </div>
            </div>

            <div class="feedback-banner good">
              <strong>Real-World Takeaway:</strong> ${escapeHtml(thread.skillTakeaway)}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="btn-replay-level" type="button">Replay Thread</button>
            <button class="btn btn-primary" id="btn-next-level" type="button">Next Forum Thread \u2192</button>
          </div>
        </div>
      </div>
    `;
    }
    renderVictoryModal() {
      const thread = this.currentThread;
      return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/badge_steelman.png" alt="" />
              <h2>Community Steward Champion!</h2>
            </div>
          </div>
          <div class="modal-body">
            <div class="badge-showcase">
              <img src="assets/sprites/badge_steelman.png" alt="Master Steelman Badge" />
              <h3 style="margin:0;font-family:var(--font-display);font-size:24px;">All ${FORUM_THREADS.length} Forum Threads Mastered!</h3>
              <p style="margin:0;color:var(--ink-secondary);">
                You earned the <strong>${escapeHtml(thread.badgeName)}</strong> badge and turned four heated neighborhood debates into respectful, solution-focused dialogue.
              </p>
            </div>

            <div class="summary-stats">
              <div class="stat-tile">
                <span class="stat-num">${Math.round(this.trust)}%</span>
                <span class="stat-lbl">Final Trust</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.score}</span>
                <span class="stat-lbl">Total Score</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.progress.earnedBadges.length}/${FORUM_THREADS.length}</span>
                <span class="stat-lbl">Badges</span>
              </div>
            </div>

            <div class="feedback-banner good">
              <strong>Take It Offline:</strong> Next time you see a heated comment thread\u2014at school, at home, or online\u2014try asking: <em>\u201CWhat is the strongest, fairest worry behind what they\u2019re saying?\u201D</em>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="btn-back-title" type="button">Title Screen</button>
            <button class="btn btn-primary" id="btn-play-again" type="button">Play Again</button>
          </div>
        </div>
      </div>
    `;
    }
    renderGameOverModal() {
      return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/steward_avatar.png" alt="" />
              <h2>Thread Locked \u2014 Let\u2019s Try Again</h2>
            </div>
          </div>
          <div class="modal-body">
            <p style="margin:0;">
              Community Trust dropped to 0% because heated comments piled up faster than they were calmed. That happens in real online forums too!
            </p>
            <div class="feedback-banner info">
              <strong>Steward Tip:</strong> Deploy your teal <strong>Context Pins</strong> right away at the start of the thread\u2014they boost Trust immediately and slow down Escalation Waves!
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="btn-back-title" type="button">Title Screen</button>
            <button class="btn btn-primary" id="btn-retry-level" type="button">Try Thread Again</button>
          </div>
        </div>
      </div>
    `;
    }
    // ==================== EVENT BINDING ====================
    bindTitleEvents() {
      document.getElementById("btn-start-game")?.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        this.sound.playUiClick();
        const nextUnfinished = FORUM_THREADS.findIndex(
          (t) => !this.progress.completedThreadIds.includes(t.id)
        );
        this.startLevel(nextUnfinished >= 0 ? nextUnfinished : 0, true);
      });
      document.getElementById("btn-title-glossary")?.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        this.sound.playUiClick();
        this.glossaryOpen = true;
        this.render();
      });
      this.bindModalCloseEvents();
    }
    bindGameplayEvents() {
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.sound.playUiClick();
        this.glossaryOpen = true;
        this.render();
      });
      document.getElementById("btn-mute")?.addEventListener("click", () => {
        this.sound.toggleMute();
        this.render();
      });
      document.getElementById("btn-quick-select")?.addEventListener("click", (e) => {
        const targetId = e.currentTarget.dataset.targetId;
        if (targetId) this.selectComment(targetId);
      });
      document.getElementById("btn-close-workbench")?.addEventListener("click", () => {
        this.sound.playUiClick();
        this.workbench.commentId = null;
        this.render();
      });
      this.appEl.querySelectorAll(".comment-card.heated").forEach((el) => {
        const id = el.dataset.commentId;
        if (!id) return;
        el.addEventListener("click", () => this.selectComment(id));
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.selectComment(id);
          }
        });
      });
      this.appEl.querySelectorAll(".pin-btn:not(.used)").forEach((btn) => {
        const pinId = btn.dataset.pinId;
        if (!pinId) return;
        btn.addEventListener("click", () => this.deployPin(pinId));
        btn.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", pinId);
        });
      });
      const dropzone = document.getElementById("pin-dropzone");
      if (dropzone) {
        dropzone.addEventListener("dragover", (e) => {
          e.preventDefault();
        });
        dropzone.addEventListener("drop", (e) => {
          e.preventDefault();
          const pinId = e.dataTransfer?.getData("text/plain");
          if (pinId) this.deployPin(pinId);
        });
      }
      const activeComment = this.findComment(this.workbench.commentId);
      if (activeComment) {
        this.appEl.querySelectorAll("[data-token-id]").forEach((el) => {
          const tokenId = el.dataset.tokenId;
          if (!tokenId) return;
          el.addEventListener("click", () => this.handleTokenClick(activeComment, tokenId));
          el.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              this.handleTokenClick(activeComment, tokenId);
            }
          });
        });
        this.appEl.querySelectorAll("[data-steelman-id]").forEach((btn) => {
          const optId = btn.dataset.steelmanId;
          if (!optId) return;
          btn.addEventListener("click", () => this.handleSteelmanChoice(activeComment, optId));
        });
        this.appEl.querySelectorAll("[data-response-id]").forEach((btn) => {
          const optId = btn.dataset.responseId;
          if (!optId) return;
          btn.addEventListener("click", () => this.handleResponseChoice(activeComment, optId));
        });
      }
      document.getElementById("btn-dismiss-wizard")?.addEventListener("click", () => {
        this.dismissWizard();
      });
      document.getElementById("btn-next-level")?.addEventListener("click", () => {
        this.sound.playUiClick();
        this.startLevel(this.levelIndex + 1, true);
      });
      document.getElementById("btn-replay-level")?.addEventListener("click", () => {
        this.sound.playUiClick();
        this.startLevel(this.levelIndex, false);
      });
      document.getElementById("btn-retry-level")?.addEventListener("click", () => {
        this.sound.playUiClick();
        this.startLevel(this.levelIndex, false);
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        this.sound.playUiClick();
        this.score = 0;
        this.startLevel(0, false);
      });
      document.getElementById("btn-back-title")?.addEventListener("click", () => {
        this.sound.playUiClick();
        this.screen = "title";
        this.render();
      });
      this.bindModalCloseEvents();
    }
    bindModalCloseEvents() {
      const closeGlossary = () => {
        this.glossaryOpen = false;
        this.sound.playUiClick();
        this.render();
      };
      document.getElementById("btn-close-glossary")?.addEventListener("click", closeGlossary);
      document.getElementById("btn-close-glossary-bottom")?.addEventListener("click", closeGlossary);
      document.getElementById("glossary-backdrop")?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) closeGlossary();
      });
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new SteelmanStewardGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvY2FudmFzQmcudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvdGhyZWFkcy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAga2luZDogJ21vdGUnIHwgJ2dvbGQnIHwgJ3Bpbic7XG59XG5cbmludGVyZmFjZSBSaXBwbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgQW1iaWVudENhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVzOiBSaXBwbGVbXSA9IFtdO1xuICBwcml2YXRlIGNhbG1Ub25lID0gNTU7IC8vIDAuLjEwMFxuICBwcml2YXRlIHdhdmVGbGFzaCA9IDA7IC8vIDAuLjFcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWFnZS5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWFnZS5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL2NpdmljX2Rlc2sucG5nJztcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9ICgpID0+IHRoaXMucmVzaXplKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB0aGlzLnNlZWRBbWJpZW50TW90ZXMoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWVkQW1iaWVudE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIHRoaXMud2lkdGgsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiB0aGlzLmhlaWdodCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEwLFxuICAgICAgICB2eTogLTUgLSBNYXRoLnJhbmRvbSgpICogOCxcbiAgICAgICAgcmFkaXVzOiAxLjggKyBNYXRoLnJhbmRvbSgpICogMi44LFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICBsaWZlOiBNYXRoLnJhbmRvbSgpICogNixcbiAgICAgICAgbWF4TGlmZTogNiArIE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgICBjb2xvcjogJyNmMmM3NmUnLFxuICAgICAgICBraW5kOiAnbW90ZScsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0Q2FsbVRvbmUodG9uZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jYWxtVG9uZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdG9uZSkpO1xuICB9XG5cbiAgcHVibGljIGJ1cnN0R29sZChub3JtWCA9IDAuNDUsIG5vcm1ZID0gMC41KTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogbm9ybVg7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIG5vcm1ZO1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDE0LFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjM2LFxuICAgICAgYWxwaGE6IDAuNTUsXG4gICAgICBjb2xvcjogJyNmNGMxNGUnLFxuICAgIH0pO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMjIgKyBNYXRoLnJhbmRvbSgpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTUgKyBNYXRoLnJhbmRvbSgpICogMTEwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAyMCxcbiAgICAgICAgcmFkaXVzOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC45ICsgTWF0aC5yYW5kb20oKSAqIDAuNjUsXG4gICAgICAgIGNvbG9yOiBpICUgMyA9PT0gMCA/ICcjNmFiMzdhJyA6ICcjZjRjMTRlJyxcbiAgICAgICAga2luZDogJ2dvbGQnLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGJ1cnN0UGluKG5vcm1YID0gMC4zNSwgbm9ybVkgPSAwLjI4KTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogbm9ybVg7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIG5vcm1ZO1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDEwLFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjI4LFxuICAgICAgYWxwaGE6IDAuNSxcbiAgICAgIGNvbG9yOiAnIzJhN2I4NCcsXG4gICAgfSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTQ7XG4gICAgICBjb25zdCBzcGVlZCA9IDQwICsgTWF0aC5yYW5kb20oKSAqIDc1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHJhZGl1czogMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIGNvbG9yOiAnIzQ2YTNhZCcsXG4gICAgICAgIGtpbmQ6ICdwaW4nLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJXYXZlUHVsc2UoKTogdm9pZCB7XG4gICAgdGhpcy53YXZlRmxhc2ggPSAxO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIGlmICh0aGlzLndhdmVGbGFzaCA+IDApIHtcbiAgICAgIHRoaXMud2F2ZUZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy53YXZlRmxhc2ggLSBkdCAqIDEuMSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmlwcGxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgciA9IHRoaXMucmlwcGxlc1tpXTtcbiAgICAgIHIucmFkaXVzICs9IChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIE1hdGgubWluKDEsIGR0ICogNC41KTtcbiAgICAgIHIuYWxwaGEgLT0gZHQgKiAwLjc7XG4gICAgICBpZiAoci5hbHBoYSA8PSAwLjAxKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcblxuICAgICAgaWYgKHAua2luZCA9PT0gJ21vdGUnKSB7XG4gICAgICAgIHAueCArPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjcgKyBpKSAqIDQgKiBkdDtcbiAgICAgICAgaWYgKHAueSA8IC0xMikge1xuICAgICAgICAgIHAueSA9IHRoaXMuaGVpZ2h0ICsgMTI7XG4gICAgICAgICAgcC54ID0gTWF0aC5yYW5kb20oKSAqIHRoaXMud2lkdGg7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHAueCA8IC0xMikgcC54ID0gdGhpcy53aWR0aCArIDEyO1xuICAgICAgICBpZiAocC54ID4gdGhpcy53aWR0aCArIDEyKSBwLnggPSAtMTI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnZ5ICs9IDQ1ICogZHQ7IC8vIHNvZnQgZ3Jhdml0eVxuICAgICAgICBwLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIEJhc2Ugd2FybSBwYXJjaG1lbnQgZmlsbFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y2ZWZlMic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIENvdmVyLWRyYXcgaWxsdXN0cmF0ZWQgY2l2aWMgZGVzayBiYWNrZHJvcFxuICAgIGlmICh0aGlzLmJnTG9hZGVkICYmIHRoaXMuYmdJbWFnZS5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpdyA9IHRoaXMuYmdJbWFnZS5uYXR1cmFsV2lkdGg7XG4gICAgICBjb25zdCBpaCA9IHRoaXMuYmdJbWFnZS5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh0aGlzLndpZHRoIC8gaXcsIHRoaXMuaGVpZ2h0IC8gaWgpO1xuICAgICAgY29uc3QgZHcgPSBpdyAqIHNjYWxlO1xuICAgICAgY29uc3QgZGggPSBpaCAqIHNjYWxlO1xuICAgICAgY29uc3QgZHggPSAodGhpcy53aWR0aCAtIGR3KSAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gKHRoaXMuaGVpZ2h0IC0gZGgpICogMC41O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1hZ2UsIGR4LCBkeSwgZHcsIGRoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYXRtb3NwaGVyaWMgY2FsbS10b25lIHRpbnQgKHdhcm0gY29yYWwgd2hlbiBoZWF0ZWQgLT4gZ29sZGVuIHNhZ2Ugd2hlbiBjYWxtKVxuICAgIGNvbnN0IGNhbG1Ob3JtID0gdGhpcy5jYWxtVG9uZSAvIDEwMDtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC4zNSxcbiAgICAgIHRoaXMud2lkdGggKiAwLjA4LFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43MlxuICAgICk7XG4gICAgaWYgKGNhbG1Ob3JtID49IDAuNikge1xuICAgICAgY29uc3QgZ2xvd0FscGhhID0gKGNhbG1Ob3JtIC0gMC42KSAqIDAuMjU7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNDQsIDE5MywgNzgsICR7Z2xvd0FscGhhLnRvRml4ZWQoMyl9KWApO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgYHJnYmEoNzUsIDEyNywgODIsICR7KGdsb3dBbHBoYSAqIDAuNDUpLnRvRml4ZWQoMyl9KWApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBoZWF0QWxwaGEgPSAoMC42IC0gY2FsbU5vcm0pICogMC4yMjtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI0NSwgMTk4LCAxMjAsICR7KGhlYXRBbHBoYSAqIDAuMjUpLnRvRml4ZWQoMyl9KWApO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgYHJnYmEoMjE0LCA4NSwgNTQsICR7aGVhdEFscGhhLnRvRml4ZWQoMyl9KWApO1xuICAgIH1cbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gRXNjYWxhdGlvbiB3YXZlIHB1bHNlIGVkZ2VcbiAgICBpZiAodGhpcy53YXZlRmxhc2ggPiAwKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjE0LCA4NSwgNTQsICR7KHRoaXMud2F2ZUZsYXNoICogMC41NSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxNDtcbiAgICAgIGN0eC5zdHJva2VSZWN0KDcsIDcsIHRoaXMud2lkdGggLSAxNCwgdGhpcy5oZWlnaHQgLSAxNCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFJpcHBsZXNcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yaXBwbGVzKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyLngsIHIueSwgci5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHIuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCByLmFscGhhKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHAuYWxwaGEpKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzdGVlbG1hbl9zdGV3YXJkX211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyB1bmxvY2tBbmRTdGFydEJnbSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21Mb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2l2aWNfbG9maS5tcDMnLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdm9pZCB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgcGxheVRvbmUoXG4gICAgZnJlcTogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gICAgdm9sdW1lOiBudW1iZXIsXG4gICAgZGVsYXlTZWMgPSAwLFxuICAgIHNsaWRlVG9GcmVxPzogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBidXMgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cyB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RhcnQgPSBjdHguY3VycmVudFRpbWUgKyBkZWxheVNlYztcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgb3NjLnR5cGUgPSB0eXBlO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuICAgIGlmIChzbGlkZVRvRnJlcSkge1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKHNsaWRlVG9GcmVxLCBzdGFydCArIGR1cmF0aW9uKTtcbiAgICB9XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHZvbHVtZSwgc3RhcnQgKyAwLjAxNSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCArIGR1cmF0aW9uKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuXG4gICAgb3NjLnN0YXJ0KHN0YXJ0KTtcbiAgICBvc2Muc3RvcChzdGFydCArIGR1cmF0aW9uICsgMC4wMyk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVpQ2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLnBsYXlUb25lKDUyMCwgMC4wNjUsICd0cmlhbmdsZScsIDAuMTYsIDAsIDYyMCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUhpZ2hsaWdodENoaW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5wbGF5VG9uZSg1ODcuMzMsIDAuMTgsICdzaW5lJywgMC4yMiwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZSg4ODAsIDAuMjYsICd0cmlhbmdsZScsIDAuMTgsIDAuMDcpO1xuICB9XG5cbiAgcHVibGljIHBsYXlXcm9uZ051ZGdlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgLy8gV2FybSBzb2Z0IHdvb2RlbiBtYXJpbWJhIGRvdWJsZS10YXAgKGVuY291cmFnaW5nLCBuZXZlciBoYXJzaClcbiAgICB0aGlzLnBsYXlUb25lKDI5MCwgMC4xMSwgJ3NpbmUnLCAwLjIsIDAsIDI0MCk7XG4gICAgdGhpcy5wbGF5VG9uZSgyMzAsIDAuMTQsICdzaW5lJywgMC4xOCwgMC4wOSwgMjAwKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RlZWxtYW5DaG9yZCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIC8vIEdvbGRlbiB3YXJtIG1ham9yLTl0aCBhcnBlZ2dpb1xuICAgIGNvbnN0IG5vdGVzID0gWzM5Mi4wLCA0OTMuODgsIDU4Ny4zMywgNzM5Ljk5LCA4ODAuMF07XG4gICAgbm90ZXMuZm9yRWFjaCgobiwgaWR4KSA9PiB7XG4gICAgICB0aGlzLnBsYXlUb25lKG4sIDAuNTUsIGlkeCAlIDIgPT09IDAgPyAndHJpYW5nbGUnIDogJ3NpbmUnLCAwLjE2LCBpZHggKiAwLjA1NSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVBpbkNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5wbGF5VG9uZSg3MjAsIDAuMDYsICd0cmlhbmdsZScsIDAuMjIsIDAsIDk2MCk7XG4gICAgdGhpcy5wbGF5VG9uZSgxMDQ2LjUsIDAuMjIsICdzaW5lJywgMC4xNiwgMC4wNSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUVzY2FsYXRpb25BbGVydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMucGxheVRvbmUoNDQwLCAwLjE2LCAndHJpYW5nbGUnLCAwLjIsIDAsIDM5Mik7XG4gICAgdGhpcy5wbGF5VG9uZSgzOTIsIDAuMjIsICd0cmlhbmdsZScsIDAuMiwgMC4xNiwgMzQ5LjIzKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QmFkZ2VVbmxvY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBmYW5mYXJlID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgZmFuZmFyZS5mb3JFYWNoKChuLCBpZHgpID0+IHtcbiAgICAgIHRoaXMucGxheVRvbmUobiwgMC41LCAndHJpYW5nbGUnLCAwLjIsIGlkeCAqIDAuMDkpO1xuICAgIH0pO1xuICAgIHRoaXMucGxheVRvbmUoMTMxOC41LCAwLjcsICdzaW5lJywgMC4xOCwgMC4zNik7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0V2l6YXJkRGF0YSwgRm9ydW1UaHJlYWQsIEdsb3NzYXJ5RW50cnkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnU3RyYXdtYW4nLFxuICAgIHBsYWluRGVmOlxuICAgICAgJ1R3aXN0aW5nIG9yIGV4YWdnZXJhdGluZyB3aGF0IHNvbWVvbmUgc2FpZCBpbnRvIGFuIHVuZmFpciBjYXJ0b29uIHZlcnNpb24gc28gaXQgaXMgZWFzaWVyIHRvIGF0dGFjay4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnRXhhbXBsZTogU29tZW9uZSBhc2tzIGZvciBzYWZlciBiaWtlIGxhbmVzLCBhbmQgYSByZXBseSBzYXlzLCBcIlNvIHlvdSB3YW50IHRvIGJhbiBhbGwgY2FycyBmb3JldmVyPyFcIicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3RlZWxtYW5uaW5nJyxcbiAgICBwbGFpbkRlZjpcbiAgICAgICdUaGUgb3Bwb3NpdGUgb2YgYSBzdHJhd21hbiEgWW91IHN0YXRlIHRoZSBvdGhlciBwZXJzb25cdTIwMTlzIHN0cm9uZ2VzdCwgZmFpcmVzdCBwb2ludCBmaXJzdFx1MjAxNHNvIHRoZXkgZmVlbCB0cnVseSBoZWFyZFx1MjAxNGJlZm9yZSBzaGFyaW5nIHlvdXIgb3duIHZpZXcuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0V4YW1wbGU6IFwiWW91IGNhcmUgYWJvdXQgbWFraW5nIHN1cmUgcGFyZW50cyBjYW4gc3RpbGwgZ2V0IHRvIHdvcmsgb24gdGltZVx1MjAxNHRoYXQgbWF0dGVycyBhIGxvdC4gV2hhdCBpZiB3ZSB0ZXN0IG9uZSBzaWRlIHN0cmVldCBmaXJzdD9cIicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGUtZXNjYWxhdGlvbicsXG4gICAgcGxhaW5EZWY6XG4gICAgICAnTG93ZXJpbmcgdGhlIGVtb3Rpb25hbCB0ZW1wZXJhdHVyZSBvZiBhIGhlYXRlZCBhcmd1bWVudCB1c2luZyBjYWxtIHdvcmRzLCBjdXJpb3NpdHksIGFuZCBzaGFyZWQgZ29hbHMgaW5zdGVhZCBvZiBpbnN1bHRzLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdFeGFtcGxlOiBSZXBsYWNpbmcgXCJZb3Ugb2J2aW91c2x5IGRpZG5cdTIwMTl0IHJlYWQhXCIgd2l0aCBcIkNvdWxkIHdlIGxvb2sgYXQgdGhlIHNjaGVkdWxlIHRvZ2V0aGVyP1wiJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDb250ZXh0IFBpbicsXG4gICAgcGxhaW5EZWY6XG4gICAgICAnQSB2ZXJpZmllZCBmYWN0IG9yIHRydXN0ZWQgbG9jYWwgc291cmNlIHBpbm5lZCB0byB0aGUgdG9wIG9mIGEgdGhyZWFkLiBJdCBjbGVhcnMgdXAgcnVtb3JzIGFuZCBjb29scyBkb3duIGhlYXRlZCByZXBsaWVzLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdFeGFtcGxlOiBQaW5uaW5nIHRoZSBhY3R1YWwgUGFyayBOb2lzZSBTdHVkeSBzbyBldmVyeW9uZSBkZWJhdGVzIHJlYWwgbnVtYmVycyBpbnN0ZWFkIG9mIGd1ZXNzZXMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdFc2NhbGF0aW9uIFdhdmUnLFxuICAgIHBsYWluRGVmOlxuICAgICAgJ0Egc3VkZGVuIGJ1cnN0IG9mIGhlYXRlZCBjb21tZW50cyB3aGVuIGVtb3Rpb25zIHJ1biBoaWdoIG9ubGluZS4gRGVwbG95aW5nIENvbnRleHQgUGlucyBhbmQgc3RlZWxtYW5uaW5nIGZhc3Qga2VlcHMgQ29tbXVuaXR5IFRydXN0IGhlYWx0aHkuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0V4YW1wbGU6IEEgcnVtb3Igc3ByZWFkcyBpbiBhIG5laWdoYm9yaG9vZCBmb3J1bSBhbmQgdGhyZWUgYW5ncnkgcmVwbGllcyBwb3AgdXAgaW4gYSByb3cuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDb21tdW5pdHkgVHJ1c3QnLFxuICAgIHBsYWluRGVmOlxuICAgICAgJ0hvdyBzYWZlIGFuZCByZXNwZWN0ZWQgcGVvcGxlIGZlZWwgc2hhcmluZyBpZGVhcyBpbiB0aGUgZm9ydW0uIFVuY2hlY2tlZCBmbGFtZSB3YXJzIGRyYWluIFRydXN0OyBTdGVlbG1hbm5pbmcgYW5kIENvbnRleHQgUGlucyByYWlzZSBpdCEnLFxuICAgIGV4YW1wbGU6XG4gICAgICAnR29hbDogUmVzb2x2ZSBhbGwgaGVhdGVkIGNvbW1lbnRzIHdoaWxlIGtlZXBpbmcgQ29tbXVuaXR5IFRydXN0IGFib3ZlIHRoZSB0YXJnZXQgbGluZS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfV0laQVJEUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdFdpemFyZERhdGE+ID0ge1xuICB0dXRvcmlhbF9pbnRybzoge1xuICAgIGlkOiAndHV0b3JpYWxfaW50cm8nLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgQ29tbXVuaXR5IFN0ZXdhcmQhJyxcbiAgICBpY29uOiAnc3Rld2FyZCcsXG4gICAgc3VidGl0bGU6ICdZb3VyIGpvYjogdHVybiBoZWF0ZWQgZmxhbWUgd2FycyBpbnRvIHRob3VnaHRmdWwgY29udmVyc2F0aW9ucy4nLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdPbmxpbmUgZm9ydW1zIGdldCBoZWF0ZWQgZmFzdCB3aGVuIHBlb3BsZSBhdHRhY2sgYSBTdHJhd21hblx1MjAxNGFuIHVuZmFpciwgZXhhZ2dlcmF0ZWQgY2FydG9vbiBvZiB3aGF0IHRoZSBvdGhlciBzaWRlIGFjdHVhbGx5IG1lYW5zLicsXG4gICAgICAnWW91IGNhbiBmbGlwIHRoZSBzY3JpcHQgd2l0aCBTdGVlbG1hbm5pbmc6IHN1bW1hcml6aW5nIHRoZSBvdGhlciBwZXJzb25cdTIwMTlzIHN0cm9uZ2VzdCwgZmFpcmVzdCBjb25jZXJuIGJlZm9yZSBvZmZlcmluZyBhIGNhbG0sIGV2aWRlbmNlLWJhc2VkIHJlcGx5LicsXG4gICAgXSxcbiAgICBidWxsZXRUaXBzOiBbXG4gICAgICAnMS4gVGFwIGFueSBoZWF0ZWQgKHJlZC1vcmFuZ2UpIGNvbW1lbnQgdG8gb3BlbiB0aGUgU3Rld2FyZCBXb3JrYmVuY2guJyxcbiAgICAgICcyLiBTcG90IHRoZSBTdHJhd21hbiBwaHJhc2UsIHBpY2sgdGhlIGZhaXIgU3RlZWxtYW4gc3VtbWFyeSwgYW5kIHBhaXIgaXQgd2l0aCBhIENhbG0gUmVzcG9uc2UuJyxcbiAgICAgICczLiBXYXRjaCBDb21tdW5pdHkgVHJ1c3QgYW5kIHRoZSBDYWxtLVRvbmUgVGhlcm1vbWV0ZXIgcmlzZSEnLFxuICAgIF0sXG4gICAgYnV0dG9uTGFiZWw6ICdTdGFydCBHdWlkZWQgVHV0b3JpYWwnLFxuICB9LFxuICBjb250ZXh0X3BpbnNfaW50cm86IHtcbiAgICBpZDogJ2NvbnRleHRfcGluc19pbnRybycsXG4gICAgdGl0bGU6ICdOZXcgVG9vbDogQ29udGV4dCBQaW5zJyxcbiAgICBpY29uOiAncGluJyxcbiAgICBzdWJ0aXRsZTogJ0ZyZWV6ZSBoZWxwZnVsLCB2ZXJpZmllZCBzb3VyY2VzIHJpZ2h0IG9udG8gdGhlIHRocmVhZCEnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdJbiByZWFsIG9ubGluZSBjb21tdW5pdGllcywgbW9kZXJhdG9ycyBzaGFyZSB0cnVzdGVkIGxvY2FsIHJlcG9ydHMgb3Igc2NoZWR1bGVzIHNvIG5laWdoYm9ycyBhcmVuXHUyMDE5dCBhcmd1aW5nIG92ZXIgcnVtb3JzLicsXG4gICAgICAnTG9vayBmb3IgdGhlIHRlYWwgQ29udGV4dCBQaW4gVHJheSBhYm92ZSB0aGUgY29tbWVudHMuIFRhcCBhbnkgdmVyaWZpZWQgc291cmNlIGNhcmQgdG8gcGluIGl0IHRvIHRoZSB0aHJlYWQhJyxcbiAgICBdLFxuICAgIGJ1bGxldFRpcHM6IFtcbiAgICAgICdQaW5uaW5nIGEgQ29udGV4dCBQaW4gaW5zdGFudGx5IGJvb3N0cyBDb21tdW5pdHkgVHJ1c3QuJyxcbiAgICAgICdJdCBhbHNvIGNvb2xzIGRvd24gbWlzaW5mb3JtYXRpb24sIHNsb3dpbmcgaG93IGZhc3QgaGVhdGVkIGNvbW1lbnRzIGRyYWluIFRydXN0LicsXG4gICAgXSxcbiAgICBidXR0b25MYWJlbDogJ0dvdCBJdCBcdTIwMTQgTGV0XHUyMDE5cyBQaW4gJiBNb2RlcmF0ZScsXG4gIH0sXG4gIGVzY2FsYXRpb25fd2F2ZXNfaW50cm86IHtcbiAgICBpZDogJ2VzY2FsYXRpb25fd2F2ZXNfaW50cm8nLFxuICAgIHRpdGxlOiAnTmV3IENoYWxsZW5nZTogRXNjYWxhdGlvbiBXYXZlcycsXG4gICAgaWNvbjogJ2JhZGdlJyxcbiAgICBzdWJ0aXRsZTogJ1NvbWV0aW1lcyBoZWF0ZWQgcmVwbGllcyBhcnJpdmUgaW4gd2F2ZXMgd2hpbGUgeW91IG1vZGVyYXRlLicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ1doZW4gYSB0b3BpYyBnb2VzIHZpcmFsIGluIGEgc2Nob29sIG9yIHRvd24gZm9ydW0sIG5ldyBoZWF0ZWQgY29tbWVudHMgY2FuIHBvcCB1cCBiZWZvcmUgeW91IGZpbmlzaCByZWFkaW5nIHRoZSBmaXJzdCBvbmVzIScsXG4gICAgICAnV2F0Y2ggdGhlIFdhdmUgVGltZXIgYmFkZ2UgYXQgdGhlIHRvcCBvZiB0aGUgdGhyZWFkLiBQaW5uaW5nIENvbnRleHQgUGlucyBlYXJseSBoZWxwcyBjb29sIHRoZSB3aG9sZSB0aHJlYWQgd2hpbGUgeW91IHN0ZWVsbWFuIGVhY2ggcmVwbHkuJyxcbiAgICBdLFxuICAgIGJ1bGxldFRpcHM6IFtcbiAgICAgICdLZWVwIGFuIGV5ZSBvbiBDb21tdW5pdHkgVHJ1c3RcdTIwMTRpZiBpdCBoaXRzIDAlLCB0aGUgdGhyZWFkIGxvY2tzLicsXG4gICAgICAnRGVwbG95IENvbnRleHQgUGlucyByaWdodCBhd2F5IHRvIHNsb3cgVHJ1c3QgZHJhaW4gZHVyaW5nIGJ1c3kgd2F2ZXMuJyxcbiAgICAgICdTdGVlbG1hbiBldmVyeSBoZWF0ZWQgY29tbWVudCB0byBlYXJuIHRoZSBDYWxtIFVuZGVyIEZpcmUgYmFkZ2UhJyxcbiAgICBdLFxuICAgIGJ1dHRvbkxhYmVsOiAnUmVhZHkgZm9yIHRoZSBXYXZlJyxcbiAgfSxcbiAgbWFzdGVyeV9pbnRybzoge1xuICAgIGlkOiAnbWFzdGVyeV9pbnRybycsXG4gICAgdGl0bGU6ICdDaXZpYyBNYXN0ZXJ5OiBGdWxsIFRvd24gRm9ydW0nLFxuICAgIGljb246ICdiYWRnZScsXG4gICAgc3VidGl0bGU6ICdDb21iaW5lIGV2ZXJ5IFN0ZXdhcmQgc2tpbGwgb24gYSBsaXZlbHkgbmVpZ2hib3Job29kIHByb3Bvc2FsLicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ05laWdoYm9ycyBhcmUgZGViYXRpbmcgYSBuZXcgUHJvdGVjdGVkIEJpa2UgTGFuZSBQaWxvdCBvbiBNYXBsZSBTdHJlZXQuIFN0cm9uZyBmZWVsaW5ncyBhcmUgZmx5aW5nIGZyb20gY29tbXV0ZXJzLCBwYXJlbnRzLCBhbmQgc3R1ZGVudHMgYWxpa2UuJyxcbiAgICAgICdVc2UgZXZlcnl0aGluZyB5b3VcdTIwMTl2ZSBwcmFjdGljZWQ6IGRlcGxveSBDb250ZXh0IFBpbnMgdG8gYW5jaG9yIHRoZSBmYWN0cywgaGFuZGxlIEVzY2FsYXRpb24gV2F2ZXMgY2FsbWx5LCBhbmQgc3RlZWxtYW4gZXZlcnkgaGVhdGVkIGNvbW1lbnQhJyxcbiAgICBdLFxuICAgIGJ1bGxldFRpcHM6IFtcbiAgICAgICczIENvbnRleHQgUGlucyBhcmUgYXZhaWxhYmxlIGluIHlvdXIgdHJheVx1MjAxNHVzZSB0aGVtIHN0cmF0ZWdpY2FsbHkuJyxcbiAgICAgICdSZXNvbHZlIGFsbCBoZWF0ZWQgY29tbWVudHMgYWJvdmUgNzAlIFRydXN0IHRvIGVhcm4gdGhlIE1hc3RlciBTdGVlbG1hbiBTdGV3YXJkIGJhZGdlIScsXG4gICAgXSxcbiAgICBidXR0b25MYWJlbDogJ09wZW4gdGhlIFRvd24gRm9ydW0nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEZPUlVNX1RIUkVBRFM6IEZvcnVtVGhyZWFkW10gPSBbXG4gIHtcbiAgICBpZDogJ3NjaG9vbC1zdGFydC10aW1lcycsXG4gICAgbGV2ZWxOdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdMYXRlciBTY2hvb2wgU3RhcnQgVGltZXMgKDg6MzAgQU0pJyxcbiAgICBzdWJ0aXRsZTpcbiAgICAgICdUaGUgc2Nob29sIGJvYXJkIGlzIGNvbnNpZGVyaW5nIHNoaWZ0aW5nIG1pZGRsZSAmIGhpZ2ggc2Nob29sIHN0YXJ0IHRpbWVzIGZyb20gNzo0NSBBTSB0byA4OjMwIEFNIHNvIHRlZW5zIGdldCBtb3JlIHNsZWVwLicsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICBpbnRyb1dpemFyZElkOiAndHV0b3JpYWxfaW50cm8nLFxuICAgIHRhcmdldFRydXN0OiA3MCxcbiAgICBzdGFydGluZ1RydXN0OiA1OCxcbiAgICB3YXZlSW50ZXJ2YWxTZWM6IDAsXG4gICAgYmFkZ2VOYW1lOiAnQnJpZGdlIEJ1aWxkZXInLFxuICAgIGJhZGdlRGVzYzogJ0NvbXBsZXRlZCB5b3VyIGZpcnN0IGd1aWRlZCB0aHJlYWQgYnkgdHVybmluZyBzdHJhd21lbiBpbnRvIGZhaXIgc3RlZWxtYW4gZXhjaGFuZ2VzLicsXG4gICAgc2tpbGxUYWtlYXdheTogJ0Fsd2F5cyBuYW1lIHRoZSBvdGhlciBwZXJzb25cdTIwMTlzIHJlYWwgdW5kZXJseWluZyBjb25jZXJuIGJlZm9yZSBvZmZlcmluZyBhIHNvbHV0aW9uLicsXG4gICAgcGluczogW10sXG4gICAgY29tbWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS1vcCcsXG4gICAgICAgIGF1dGhvcjogJ1ByaW5jaXBhbCBBbHZhcmV6JyxcbiAgICAgICAgcm9sZTogJ0ZvcnVtIEhvc3QgXHUwMEI3IE9ha3JpZGdlIFNjaG9vbCBEaXN0cmljdCcsXG4gICAgICAgIGF2YXRhckluZGV4OiAzLFxuICAgICAgICBpc09wZW5pbmdQb3N0OiB0cnVlLFxuICAgICAgICByYXdUZXh0OlxuICAgICAgICAgICdXZWxjb21lLCBmYW1pbGllcyBhbmQgc3R1ZGVudHMhIFdlIGFyZSBnYXRoZXJpbmcgY29tbXVuaXR5IGlucHV0IG9uIG1vdmluZyB0aGUgZmlyc3QgYmVsbCBmcm9tIDc6NDUgQU0gdG8gODozMCBBTSBuZXh0IGZhbGwuIFdoYXQgb3Bwb3J0dW5pdGllcyBvciBjaGFsbGVuZ2VzIHNob3VsZCB3ZSBwbGFuIGZvcj8nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS1jMScsXG4gICAgICAgIGF1dGhvcjogJ0Vhcmx5QmlyZERhZCcsXG4gICAgICAgIHJvbGU6ICdQYXJlbnQgb2YgOHRoIEdyYWRlcicsXG4gICAgICAgIGF2YXRhckluZGV4OiAxLFxuICAgICAgICBpbml0aWFsSGVhdGVkOiB0cnVlLFxuICAgICAgICB3YXZlSW5kZXg6IDAsXG4gICAgICAgIGhlYXREcmFpblBlclNlYzogMCwgLy8gVHV0b3JpYWwgZmlyc3QgdGhyZWFkIGhhcyB6ZXJvIHN0cmVzcyBkcmFpblxuICAgICAgICByYXdUZXh0OlxuICAgICAgICAgICdUaGlzIGlzIHJpZGljdWxvdXMuIFBlb3BsZSBwdXNoaW5nIGZvciA4OjMwIEFNIGp1c3Qgd2FudCBsYXp5IGtpZHMgdG8gc2xlZXAgYWxsIGRheSEgV2hhdCBhYm91dCB3b3JraW5nIHBhcmVudHMgd2hvIGhhdmUgdG8gY29tbXV0ZSBhdCA4OjAwPycsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDEtYzEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhpcyBpcyByaWRpY3Vsb3VzLicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgc291bmRzIGZydXN0cmF0ZWQsIGJ1dCBsb29rIGZvciB0aGUgcGhyYXNlIHRoYXQgdHdpc3RzIHRoZSBvdGhlciBzaWRlXHUyMDE5cyBtb3RpdmUgaW50byBhbiB1bmZhaXIgY2FydG9vbiEnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0MS1jMS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdQZW9wbGUgcHVzaGluZyBmb3IgODozMCBBTSBqdXN0IHdhbnQgbGF6eSBraWRzIHRvIHNsZWVwIGFsbCBkYXkhJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGlzU3RyYXdtYW46IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMxLWMnLFxuICAgICAgICAgICAgdGV4dDogJ1doYXQgYWJvdXQgd29ya2luZyBwYXJlbnRzIHdobyBoYXZlIHRvIGNvbW11dGUgYXQgODowMD8nLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXYWl0XHUyMDE0dGhhdCBwYXJ0IGlzIGFjdHVhbGx5IGhpcyByZWFsLCB2YWxpZCBjb25jZXJuIGFib3V0IGNvbW11dGluZyEgTG9vayBmb3IgdGhlIHVuZmFpciBleGFnZ2VyYXRpb24gaW5zdGVhZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0cmF3bWFuRXhwbGFuYXRpb246XG4gICAgICAgICAgJ1Nwb3Qgb24hIENsYWltaW5nIHN1cHBvcnRlcnMgXCJqdXN0IHdhbnQgbGF6eSBraWRzIHRvIHNsZWVwIGFsbCBkYXlcIiBpcyBhIFN0cmF3bWFuXHUyMDE0aXQgaWdub3JlcyBoZWFsdGggcmVzZWFyY2ggYW5kIGF0dGFja3MgYSBjYXJ0b29uIG1vdGl2ZSBpbnN0ZWFkLicsXG4gICAgICAgIHN0ZWVsbWFuT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDEtYzEtczEnLFxuICAgICAgICAgICAgdGV4dDogJ1lvdVx1MjAxOXJlIHBvaW50aW5nIG91dCBhIHJlYWwgY2hhbGxlbmdlOiBzaGlmdGluZyB0aGUgYmVsbCBsYXRlciBjb3VsZCBjbGFzaCB3aXRoIHBhcmVudHNcdTIwMTkgbW9ybmluZyB3b3JrIGNvbW11dGVzIGFuZCBkcm9wLW9mZiBzY2hlZHVsZXMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdGVlbG1hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RydWUgU3RlZWxtYW4hIFlvdSBsaWZ0ZWQgdXAgaGlzIHN0cm9uZ2VzdCByZWFsIGNvbmNlcm5cdTIwMTRtb3JuaW5nIGRyb3Atb2ZmIGZvciB3b3JraW5nIGZhbWlsaWVzXHUyMDE0ZmFpcmx5IGFuZCByZXNwZWN0ZnVsbHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDEtYzEtczInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSBjbGVhcmx5IGhhdGUgdGVlbiBoZWFsdGggYW5kIG9ubHkgY2FyZSBhYm91dCB5b3VyIG93biBtb3JuaW5nIHNjaGVkdWxlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAga2luZDogJ3N0cmF3bWFuJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ2FyZWZ1bFx1MjAxNHRoYXRcdTIwMTlzIGFub3RoZXIgU3RyYXdtYW4hIEFjY3VzaW5nIGhpbSBvZiBoYXRpbmcgdGVlbiBoZWFsdGggd2lsbCBlc2NhbGF0ZSB0aGUgZmxhbWUgd2FyLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMxLXMzJyxcbiAgICAgICAgICAgIHRleHQ6ICdTY2hlZHVsZXMgYXJlIGhhcmQgZm9yIGV2ZXJ5b25lLCBzbyBsZXRcdTIwMTlzIGp1c3QgaWdub3JlIGNvbW11dGUgdGltaW5nIGZvciBub3cuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RvbyBkaXNtaXNzaXZlISBBIHJlYWwgc3RlZWxtYW4gc2hvd3MgeW91IGFjdHVhbGx5IHVuZGVyc3Rvb2Qgd2h5IHRoZWlyIGNvbmNlcm4gbWF0dGVycy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHJlc3BvbnNlT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDEtYzEtcjEnLFxuICAgICAgICAgICAgdGV4dDogJ0lmIHRoZSBkaXN0cmljdCBvZmZlcmVkIGEgZnJlZSA3OjQ1IEFNIHN1cGVydmlzZWQgbGlicmFyeSBvciBicmVha2Zhc3QgY2x1YiBmb3IgZWFybHkgZHJvcC1vZmZzLCB3b3VsZCB0aGF0IGhlbHAgeW91ciBmYW1pbHlcdTIwMTlzIGNvbW11dGU/JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnV2FybSwgY3VyaW91cywgYW5kIHNvbHV0aW9uLWZvY3VzZWQhIFRoYXQgaW52aXRlcyBjb2xsYWJvcmF0aW9uIGluc3RlYWQgb2YgYW4gYXJndW1lbnQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDEtYzEtcjInLFxuICAgICAgICAgICAgdGV4dDogJ01heWJlIHlvdSBzaG91bGQganVzdCBhc2sgeW91ciBib3NzIGZvciBhIGRpZmZlcmVudCBqb2Igc2NoZWR1bGUgaW5zdGVhZCBvZiBjb21wbGFpbmluZy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhhdCBzb3VuZHMgc2FyY2FzdGljIGFuZCBkZWZlbnNpdmVcdTIwMTR0cnkgYXNraW5nIGEgY3VyaW91cyBxdWVzdGlvbiB0aGF0IGV4cGxvcmVzIGEgc2hhcmVkIHNvbHV0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdZb3VcdTIwMTlyZSByYWlzaW5nIGFuIGltcG9ydGFudCBjb25jZXJuOiBhIGxhdGVyIGJlbGwgY291bGQgbWFrZSBtb3JuaW5nIGRyb3Atb2ZmIHRvdWdoIGZvciBwYXJlbnRzIHdpdGggODowMCBBTSBjb21tdXRlcy4nLFxuICAgICAgICBjYWxtUmVzcG9uc2U6XG4gICAgICAgICAgJ0lmIHRoZSBzY2hvb2wgb2ZmZXJlZCBhIGZyZWUgNzo0NSBBTSBzdXBlcnZpc2VkIGJyZWFrZmFzdCAmIHN0dWR5IGhhbGwgZm9yIGVhcmx5IGRyb3Atb2Zmcywgd291bGQgdGhhdCBoZWxwIGJyaWRnZSB0aGUgZ2FwPycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QxLWMyJyxcbiAgICAgICAgYXV0aG9yOiAnTWF5YV9QbGF5c19Tb2NjZXInLFxuICAgICAgICByb2xlOiAnMTB0aCBHcmFkZSBTdHVkZW50JyxcbiAgICAgICAgYXZhdGFySW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxIZWF0ZWQ6IHRydWUsXG4gICAgICAgIHdhdmVJbmRleDogMCxcbiAgICAgICAgaGVhdERyYWluUGVyU2VjOiAwLFxuICAgICAgICByYXdUZXh0OlxuICAgICAgICAgICdBZHVsdHMgd2hvIG9wcG9zZSA4OjMwIEFNIGxpdGVyYWxseSBkb25cdTIwMTl0IGNhcmUgaWYgc3R1ZGVudHMgYXJlIGV4aGF1c3RlZCB6b21iaWVzISBBbmQgaWYgcHJhY3RpY2UgcnVucyBsYXRlciwgd2VcdTIwMTlsbCBiZSBwbGF5aW5nIGluIHRoZSBkYXJrIGFueXdheS4nLFxuICAgICAgICB0b2tlbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ0FkdWx0cyB3aG8gb3Bwb3NlIDg6MzAgQU0gbGl0ZXJhbGx5IGRvblx1MjAxOXQgY2FyZSBpZiBzdHVkZW50cyBhcmUgZXhoYXVzdGVkIHpvbWJpZXMhJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGlzU3RyYXdtYW46IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMyLWInLFxuICAgICAgICAgICAgdGV4dDogJ0FuZCBpZiBwcmFjdGljZSBydW5zIGxhdGVyLCB3ZVx1MjAxOWxsIGJlIHBsYXlpbmcgaW4gdGhlIGRhcmsgYW55d2F5LicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXRcdTIwMTlzIGEgcHJhY3RpY2FsIHdvcnJ5IGFib3V0IGRheWxpZ2h0IGZvciBzcG9ydHNcdTIwMTRsb29rIGZvciB0aGUgcGhyYXNlIHRoYXQgdW5mYWlybHkgYXNzdW1lcyBhZHVsdHMgZG9uXHUyMDE5dCBjYXJlIGF0IGFsbC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0cmF3bWFuRXhwbGFuYXRpb246XG4gICAgICAgICAgJ05pY2UgY2F0Y2ghIFNheWluZyBhZHVsdHMgXCJsaXRlcmFsbHkgZG9uXHUyMDE5dCBjYXJlXCIgdHVybnMgcGVvcGxlIHdpdGggcmVhbCBzY2hlZHVsaW5nIHdvcnJpZXMgaW50byB1bmNhcmluZyB2aWxsYWlucy4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMyLXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3VcdTIwMTlyZSBlbXBoYXNpemluZyB0d28gcmVhbCBwcmlvcml0aWVzOiBzdHVkZW50cyBnZW51aW5lbHkgbmVlZCBoZWFsdGh5IHNsZWVwIHRvIGZvY3VzLCBhbmQgYXRobGV0ZXMgc3RpbGwgbmVlZCBzYWZlIGRheWxpZ2h0IGZvciBhZnRlci1zY2hvb2wgc3BvcnRzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFeGNlbGxlbnQgU3RlZWxtYW4hIFlvdSBjYXB0dXJlZCBib3RoIGhlciBjYXJlIGZvciBzdHVkZW50IHNsZWVwIGFuZCBoZXIgcHJhY3RpY2FsIGNvbmNlcm4gYWJvdXQgc3BvcnRzIGRheWxpZ2h0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMyLXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3UganVzdCB3YW50IHRvIHNraXAgZmlyc3QgcGVyaW9kIGFuZCBjb21wbGFpbiBhYm91dCBzb2NjZXIgcHJhY3RpY2UuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnc3RyYXdtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0XHUyMDE5cyBhIFN0cmF3bWFuXHUyMDE0aXQgYmVsaXR0bGVzIGhlciByZWFsIGNvbmNlcm5zIGFib3V0IHNsZWVwIGFuZCBhdGhsZXRpY3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDEtYzItczMnLFxuICAgICAgICAgICAgdGV4dDogJ1NsZWVwIGlzIGZpbmUsIGxldFx1MjAxOXMgdGFsayBhYm91dCBidXMgcm91dGVzIGluc3RlYWQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgYnJ1c2hlcyBwYXN0IGhlciBwb2ludCB3aXRob3V0IHNob3dpbmcgeW91IGhlYXJkIGhlciBzdHJvbmdlc3QgY29uY2Vybi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHJlc3BvbnNlT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDEtYzItcjEnLFxuICAgICAgICAgICAgdGV4dDogJ0JvdGggc2xlZXAgYW5kIGF0aGxldGljcyBtYXR0ZXIuIFNldmVyYWwgbmVhcmJ5IHNjaG9vbHMgYWRkZWQgZmllbGQgbGlnaHRzIG9yIG1vcm5pbmcgd2VpZ2h0LXJvb20gaG91cnNcdTIwMTR3aGF0IGlkZWFzIGRvIHBsYXllcnMgbGlrZSBiZXN0PycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0dyZWF0IGV2aWRlbmNlLWJhc2VkIGN1cmlvc2l0eSEgQnJpbmdpbmcgcmVhbCBleGFtcGxlcyBhbmQgYXNraW5nIHN0dWRlbnRzXHUyMDE5IGlkZWFzIGJ1aWxkcyB0cnVzdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0MS1jMi1yMicsXG4gICAgICAgICAgICB0ZXh0OiAnU3RvcCBleGFnZ2VyYXRpbmcgYWJvdXQgYmVpbmcgem9tYmllc1x1MjAxNHBsZW50eSBvZiBwZW9wbGUgd29rZSB1cCBlYXJseSBpbiB0aGUgcGFzdC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlzbWlzc2luZyBoZXIgZXhwZXJpZW5jZSByYWlzZXMgdGhlIHRlbXBlcmF0dXJlLiBUcnkgdmFsaWRhdGluZyB0aGUgZ29hbCBhbmQgc2hhcmluZyBwcmFjdGljYWwgb3B0aW9ucy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnWW91XHUyMDE5cmUgaGlnaGxpZ2h0aW5nIHR3byByZWFsIG5lZWRzOiBzdHVkZW50cyBwZXJmb3JtIGJldHRlciB3aXRoIGVub3VnaCBzbGVlcCwgYW5kIHRlYW1zIG5lZWQgc2FmZSBkYXlsaWdodCBmb3IgcHJhY3RpY2UuJyxcbiAgICAgICAgY2FsbVJlc3BvbnNlOlxuICAgICAgICAgICdOZWFyYnkgZGlzdHJpY3RzIHRlc3RlZCBmaWVsZCBsaWdodHMgYW5kIHN0YWdnZXJlZCBwcmFjdGljZSB0aW1lc1x1MjAxNHdoaWNoIG9wdGlvbnMgZG8geW91IHRoaW5rIHdvdWxkIHdvcmsgYmVzdCBmb3IgT2FrcmlkZ2UgdGVhbXM/JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtYzMnLFxuICAgICAgICBhdXRob3I6ICdCdXNSb3V0ZUJlbicsXG4gICAgICAgIHJvbGU6ICdOZWlnaGJvciAmIFRyYW5zaXQgVm9sdW50ZWVyJyxcbiAgICAgICAgYXZhdGFySW5kZXg6IDIsXG4gICAgICAgIGluaXRpYWxIZWF0ZWQ6IHRydWUsXG4gICAgICAgIHdhdmVJbmRleDogMCxcbiAgICAgICAgaGVhdERyYWluUGVyU2VjOiAwLFxuICAgICAgICByYXdUZXh0OlxuICAgICAgICAgICdOb2JvZHkgb24gdGhlIGJvYXJkIGhhcyBldmVyIHVzZWQgYSBjYWxlbmRhciEgQ2hhbmdpbmcgdGhlIGJlbGwgbWVhbnMgZG91YmxlIHRoZSBidXNlcyBhbmQgdG90YWwgZ3JpZGxvY2sgb24gRWxtIFN0cmVldC4nLFxuICAgICAgICB0b2tlbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMzLWEnLFxuICAgICAgICAgICAgdGV4dDogJ05vYm9keSBvbiB0aGUgYm9hcmQgaGFzIGV2ZXIgdXNlZCBhIGNhbGVuZGFyIScsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBpc1N0cmF3bWFuOiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0MS1jMy1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdDaGFuZ2luZyB0aGUgYmVsbCBtZWFucyBkb3VibGUgdGhlIGJ1c2VzIGFuZCB0b3RhbCBncmlkbG9jayBvbiBFbG0gU3RyZWV0LicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RyYWZmaWMgYW5kIGJ1cyByb3V0aW5nIGlzIGhpcyByZWFsIHByYWN0aWNhbCBjb25jZXJuISBTcG90IHRoZSBwZXJzb25hbCBqYWIgdGhhdCBhc3N1bWVzIHRoZSBib2FyZCBjYW5cdTIwMTl0IHBsYW4uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdHJhd21hbkV4cGxhbmF0aW9uOlxuICAgICAgICAgICdSaWdodCEgQ2xhaW1pbmcgXCJub2JvZHkgaGFzIGV2ZXIgdXNlZCBhIGNhbGVuZGFyXCIgbW9ja3MgdGhlIHBsYW5uZXJzIGluc3RlYWQgb2YgZm9jdXNpbmcgb24gYnVzIGxvZ2lzdGljcy4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMzLXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3VcdTIwMTlyZSByYWlzaW5nIGEgY3J1Y2lhbCBsb2dpc3RpY3MgcXVlc3Rpb246IGlmIGVsZW1lbnRhcnkgYW5kIGhpZ2ggc2Nob29sIGJ1c2VzIG92ZXJsYXAsIHRyYWZmaWMgb24gRWxtIFN0cmVldCBjb3VsZCBnZXQgY29uZ2VzdGVkLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTcG90LW9uIFN0ZWVsbWFuISBZb3UgdHVybmVkIGEgamFiIGludG8gYSBjbGVhciwgYWN0aW9uYWJsZSB0cmFuc2l0IHF1ZXN0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMzLXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3UganVzdCBoYXRlIHNjaG9vbCBidXNlcyBhbmQgZG9uXHUyMDE5dCB3YW50IGtpZHMgZ2V0dGluZyB0byBzY2hvb2wuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnc3RyYXdtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXaG9hLCB0aGF0XHUyMDE5cyBhIFN0cmF3bWFuISBLZWVwIGl0IGZhaXIgdG8gd2hhdCBCZW4gYWN0dWFsbHkgd29ycmllcyBhYm91dC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0MS1jMy1zMycsXG4gICAgICAgICAgICB0ZXh0OiAnVHJhZmZpYyBoYXBwZW5zIGV2ZXJ5d2hlcmUsIG5vIG5lZWQgdG8gbG9vayBhdCBFbG0gU3RyZWV0LicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAga2luZDogJ2Rpc21pc3NpdmUnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdCcnVzaGluZyBvZmYgbmVpZ2hib3Job29kIHRyYWZmaWMgd29ycmllcyBsb3dlcnMgQ29tbXVuaXR5IFRydXN0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgcmVzcG9uc2VPcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0MS1jMy1yMScsXG4gICAgICAgICAgICB0ZXh0OiAnR3JlYXQgcG9pbnQgdG8gY2hlY2sgZWFybHkuIFRoZSB0cmFuc2l0IG9mZmljZSBtb2RlbGVkIGEgZmxpcHBlZCB0aWVyIHdoZXJlIGVsZW1lbnRhcnkgc3RhcnRzIDIwIG1pbnV0ZXMgZWFybGllclx1MjAxNHdvdWxkIHlvdSBsb29rIG92ZXIgdGhlIEVsbSBTdHJlZXQgbWFwIHdpdGggdXM/JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnV29uZGVyZnVsISBJbnZpdGluZyBhIHNrZXB0aWNhbCBuZWlnaGJvciB0byByZXZpZXcgcmVhbCBkYXRhIHR1cm5zIGNyaXRpY3MgaW50byBjb2xsYWJvcmF0b3JzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxLWMzLXIyJyxcbiAgICAgICAgICAgIHRleHQ6ICdJZiB5b3UgYWN0dWFsbHkgYXR0ZW5kZWQgYm9hcmQgbWVldGluZ3MgeW91XHUyMDE5ZCBrbm93IHRoZXkgYWxyZWFkeSB0aG91Z2h0IG9mIHRoYXQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Egc2NvbGRpbmcgdG9uZSBtYWtlcyBwZW9wbGUgZGVmZW5zaXZlLiBTaGFyZSB0aGUgaW5mbyB3YXJtbHkgYW5kIGludml0ZSB0aGVpciBpbnB1dCEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnWW91XHUyMDE5cmUgZmxhZ2dpbmcgYSBrZXkgbG9naXN0aWNzIHJpc2s6IG92ZXJsYXBwaW5nIGJ1cyB0aWVycyBjb3VsZCBjYXVzZSBydXNoLWhvdXIgZ3JpZGxvY2sgb24gRWxtIFN0cmVldC4nLFxuICAgICAgICBjYWxtUmVzcG9uc2U6XG4gICAgICAgICAgJ1RoZSB0cmFuc2l0IHRlYW0gbW9kZWxlZCBhIHN0YWdnZXJlZCByb3V0ZSB0byBhdm9pZCBvdmVybGFwXHUyMDE0d291bGQgeW91IGxpa2UgdG8gcmV2aWV3IHRoZSBFbG0gU3RyZWV0IHRpbWluZyBtYXAgYW5kIHNwb3QgYW55IGJsaW5kIHNwb3RzPycsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAge1xuICAgIGlkOiAncGFyay1za2F0ZS16b25lJyxcbiAgICBsZXZlbE51bWJlcjogMixcbiAgICB0aXRsZTogJ0NvbW11bml0eSBQYXJrIFNrYXRlIFpvbmUnLFxuICAgIHN1YnRpdGxlOlxuICAgICAgJ05laWdoYm9ycyBhcmUgZGlzY3Vzc2luZyBhZGRpbmcgYSBzbWFsbCBiZWdpbm5lci1mcmllbmRseSBza2F0ZSBwbGF6YSB0byB0aGUgZWFzdCBjb3JuZXIgb2YgV2lsbG93IFBhcmsuJyxcbiAgICBpbnRyb1dpemFyZElkOiAnY29udGV4dF9waW5zX2ludHJvJyxcbiAgICB0YXJnZXRUcnVzdDogNzAsXG4gICAgc3RhcnRpbmdUcnVzdDogNTUsXG4gICAgd2F2ZUludGVydmFsU2VjOiAwLFxuICAgIGJhZGdlTmFtZTogJ0ZhY3QgQW5jaG9yJyxcbiAgICBiYWRnZURlc2M6ICdVc2VkIHZlcmlmaWVkIENvbnRleHQgUGlucyBhbG9uZ3NpZGUgU3RlZWxtYW5uaW5nIHRvIGNvb2wgZG93biBuZWlnaGJvcmhvb2QgcnVtb3JzLicsXG4gICAgc2tpbGxUYWtlYXdheTogJ1BhaXJpbmcgdHJ1c3RlZCBmYWN0cyAoQ29udGV4dCBQaW5zKSB3aXRoIGVtcGF0aHkgc3RvcHMgcnVtb3JzIGJlZm9yZSB0aGV5IHNwcmVhZC4nLFxuICAgIHBpbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwaW4tbm9pc2UnLFxuICAgICAgICB0aXRsZTogJ1BpbjogQWNvdXN0aWMgTm9pc2UgU3R1ZHknLFxuICAgICAgICBzb3VyY2U6ICdQYXJrcyBEZXB0LiAyMDI2IFJlcG9ydCcsXG4gICAgICAgIHN1bW1hcnk6ICdTbW9vdGggY29uY3JldGUgKyBjZWRhciBoZWRnZSBidWZmZXIga2VlcHMgc2thdGUgcGxhemEgc291bmQgYmVsb3cgbm9ybWFsIHBsYXlncm91bmQgbGV2ZWxzICg1OCBkQikuJyxcbiAgICAgICAgdHJ1c3RCb29zdDogMTAsXG4gICAgICAgIGNvb2xCb251czogMC40NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGluLXlvdXRoJyxcbiAgICAgICAgdGl0bGU6ICdQaW46IFlvdXRoIFJlYyBTdXJ2ZXknLFxuICAgICAgICBzb3VyY2U6ICdPYWtyaWRnZSBZb3V0aCBDb3VuY2lsJyxcbiAgICAgICAgc3VtbWFyeTogJzc0JSBvZiBsb2NhbCBtaWRkbGUtc2Nob29sZXJzIHJlcXVlc3RlZCBhIHNhZmUsIGxpdCBzcG90IHRvIHNrYXRlIG9mZiBidXN5IHNpZGV3YWxrcy4nLFxuICAgICAgICB0cnVzdEJvb3N0OiAxMCxcbiAgICAgICAgY29vbEJvbnVzOiAwLjQ1LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvbW1lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItb3AnLFxuICAgICAgICBhdXRob3I6ICdOYWRpYSBDaGVuJyxcbiAgICAgICAgcm9sZTogJ1BhcmtzIFBsYW5uZXIgXHUwMEI3IFdpbGxvdyBEaXN0cmljdCcsXG4gICAgICAgIGF2YXRhckluZGV4OiAzLFxuICAgICAgICBpc09wZW5pbmdQb3N0OiB0cnVlLFxuICAgICAgICByYXdUZXh0OlxuICAgICAgICAgICdIZWxsbyBuZWlnaGJvcnMhIFdlXHUyMDE5cmUgcmV2aWV3aW5nIGEgcHJvcG9zYWwgZm9yIGEgYmVnaW5uZXIgc2thdGUgJiBzY29vdGVyIHpvbmUgb24gdGhlIHBhdmVkIGVhc3QgY29ybmVyIG9mIFdpbGxvdyBQYXJrLiBTaGFyZSB5b3VyIGhvcGVzIGFuZCBxdWVzdGlvbnMgYmVsb3chJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItYzEnLFxuICAgICAgICBhdXRob3I6ICdHYXJkZW5HcmFjZScsXG4gICAgICAgIHJvbGU6ICdXaWxsb3cgU3QuIEhvbWVvd25lcicsXG4gICAgICAgIGF2YXRhckluZGV4OiAyLFxuICAgICAgICBpbml0aWFsSGVhdGVkOiB0cnVlLFxuICAgICAgICB3YXZlSW5kZXg6IDAsXG4gICAgICAgIGhlYXREcmFpblBlclNlYzogMC4zNSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnU28gdGhlIGNpdHkgd2FudHMgdG8gdHVybiBvdXIgcGVhY2VmdWwgcGFyayBpbnRvIGEgMjQvNyBkZWFmZW5pbmcgcm9jayBjb25jZXJ0PyEgTXkgcG9yY2ggZmFjZXMgdGhlIGVhc3QgY29ybmVyLicsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnU28gdGhlIGNpdHkgd2FudHMgdG8gdHVybiBvdXIgcGVhY2VmdWwgcGFyayBpbnRvIGEgMjQvNyBkZWFmZW5pbmcgcm9jayBjb25jZXJ0PyEnLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgaXNTdHJhd21hbjogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzEtYicsXG4gICAgICAgICAgICB0ZXh0OiAnTXkgcG9yY2ggZmFjZXMgdGhlIGVhc3QgY29ybmVyLicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0xpdmluZyByaWdodCBhY3Jvc3MgZnJvbSB0aGUgZWFzdCBjb3JuZXIgaXMgYSByZWFsIGZhY3QhIExvb2sgZm9yIHRoZSBleGFnZ2VyYXRlZCBjYXJ0b29uIGNsYWltLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RyYXdtYW5FeHBsYW5hdGlvbjpcbiAgICAgICAgICAnWWVzISBDb21wYXJpbmcgYSBkYXl0aW1lIGJlZ2lubmVyIHNrYXRlIGNvcm5lciB0byBhIFwiMjQvNyBkZWFmZW5pbmcgcm9jayBjb25jZXJ0XCIgaXMgYSBjbGFzc2ljIFN0cmF3bWFuIGV4YWdnZXJhdGlvbi4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMxLXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdCZWNhdXNlIHlvdXIgcG9yY2ggZmFjZXMgdGhhdCBjb3JuZXIsIHlvdSB3YW50IHRvIHByb3RlY3QgdGhlIHF1aWV0LCByZWxheGluZyBmZWVsIG9mIHlvdXIgaG9tZVx1MjAxNGVzcGVjaWFsbHkgaW4gdGhlIGV2ZW5pbmdzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaG91Z2h0ZnVsIFN0ZWVsbWFuISBBbnlvbmUgbGl2aW5nIG5leHQgdG8gYSBwYXJrIHdvdWxkIGNhcmUgYWJvdXQgcGVhY2UgYW5kIHF1aWV0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMxLXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3UgZG9uXHUyMDE5dCB3YW50IGtpZHMgdG8gaGF2ZSBmdW4gYW55d2hlcmUgaW4gdGhlIG5laWdoYm9yaG9vZC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXRcdTIwMTlzIGEgU3RyYXdtYW4gaW4gcmV2ZXJzZSEgRm9jdXMgb24gaGVyIGdlbnVpbmUgd2lzaCBmb3IgYSBwZWFjZWZ1bCBwb3JjaC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0Mi1jMS1zMycsXG4gICAgICAgICAgICB0ZXh0OiAnUGFya3MgYXJlIHN1cHBvc2VkIHRvIGJlIG5vaXN5LCBzbyBwb3JjaGVzIHNob3VsZG5cdTIwMTl0IG1hdHRlci4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlzbWlzc2luZyBhIG5laWdoYm9yXHUyMDE5cyBob21lIGNvbWZvcnQgd29uXHUyMDE5dCBidWlsZCB0cnVzdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHJlc3BvbnNlT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzEtcjEnLFxuICAgICAgICAgICAgdGV4dDogJ1RoZSBwbGFuIGNsb3NlcyB0aGUgcGxhemEgYXQgZHVzayBhbmQgYWRkcyBhIHRoaWNrIGNlZGFyIHNvdW5kLWJ1ZmZlciBoZWRnZVx1MjAxNHRlc3Rpbmcgc2hvd2VkIGl0XHUyMDE5cyBxdWlldGVyIHRoYW4gdGhlIHN3aW5ncy4gV2hhdCBldmVuaW5nIGhvdXJzIGZlZWwgZmFpcmVzdCB0byB5b3U/JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ2xlYXIgZXZpZGVuY2UgKyBhIHJlc3BlY3RmdWwgcXVlc3Rpb24hIFRoYXQgbG93ZXJzIHRoZSBoZWF0IGltbWVkaWF0ZWx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMxLXIyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3VcdTIwMTlyZSBvdmVycmVhY3RpbmdcdTIwMTRpdFx1MjAxOXMganVzdCBza2F0ZWJvYXJkcywgbm90IGEgc3RhZGl1bS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGVsbGluZyBzb21lb25lIHRoZXlcdTIwMTlyZSBcIm92ZXJyZWFjdGluZ1wiIGFsbW9zdCBhbHdheXMgbWFrZXMgYXJndW1lbnRzIGhvdHRlci4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnU2luY2UgeW91ciBwb3JjaCBmYWNlcyB0aGUgZWFzdCBjb3JuZXIsIHByZXNlcnZpbmcgYSBwZWFjZWZ1bCBob21lIGVudmlyb25tZW50XHUyMDE0ZXNwZWNpYWxseSBhdCBuaWdodFx1MjAxNGlzIHJlYWxseSBpbXBvcnRhbnQgdG8geW91LicsXG4gICAgICAgIGNhbG1SZXNwb25zZTpcbiAgICAgICAgICAnVGhlIGRlc2lnbiBjbG9zZXMgYXQgZHVzayB3aXRoIGEgY2VkYXIgaGVkZ2UgYnVmZmVyIHRoYXQgdGVzdHMgcXVpZXRlciB0aGFuIHRoZSBwbGF5Z3JvdW5kLiBXb3VsZCBhIDc6MzAgUE0gY2xvc2luZyBzaWduIGhlbHAgcHJvdGVjdCBldmVuaW5nIHF1aWV0PycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QyLWMyJyxcbiAgICAgICAgYXV0aG9yOiAnS2lja2ZsaXBLYWknLFxuICAgICAgICByb2xlOiAnOXRoIEdyYWRlIFNrYXRlcicsXG4gICAgICAgIGF2YXRhckluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSGVhdGVkOiB0cnVlLFxuICAgICAgICB3YXZlSW5kZXg6IDAsXG4gICAgICAgIGhlYXREcmFpblBlclNlYzogMC4zNSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnTmVpZ2hib3JzIGNvbXBsYWluaW5nIGFib3V0IG5vaXNlIG9idmlvdXNseSBqdXN0IGhhdGUgdGVlbmFnZXJzIGV4aXN0aW5nIG91dHNpZGUuIFdoZXJlIGVsc2UgYXJlIHdlIHN1cHBvc2VkIHRvIHByYWN0aWNlIHNhZmVseT8nLFxuICAgICAgICB0b2tlbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ05laWdoYm9ycyBjb21wbGFpbmluZyBhYm91dCBub2lzZSBvYnZpb3VzbHkganVzdCBoYXRlIHRlZW5hZ2VycyBleGlzdGluZyBvdXRzaWRlLicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBpc1N0cmF3bWFuOiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0Mi1jMi1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdXaGVyZSBlbHNlIGFyZSB3ZSBzdXBwb3NlZCB0byBwcmFjdGljZSBzYWZlbHk/JyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQXNraW5nIGZvciBhIHNhZmUgcGxhY2UgdG8gcHJhY3RpY2UgaXMgYSBzdXBlciBmYWlyIHF1ZXN0aW9uXHUyMDE0c3BvdCB0aGUgdW5mYWlyIGFzc3VtcHRpb24gYWJvdXQgbmVpZ2hib3JzIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RyYXdtYW5FeHBsYW5hdGlvbjpcbiAgICAgICAgICAnU3BvdCBvbiEgQXNzdW1pbmcgbmVpZ2hib3JzIFwiaGF0ZSB0ZWVuYWdlcnMgZXhpc3RpbmdcIiB0dXJucyBhIHNvdW5kLWxldmVsIHdvcnJ5IGludG8gcGVyc29uYWwgaG9zdGlsaXR5LicsXG4gICAgICAgIHN0ZWVsbWFuT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzItczEnLFxuICAgICAgICAgICAgdGV4dDogJ1lvdVx1MjAxOXJlIGxvb2tpbmcgZm9yIGEgc2FmZSwgd2VsY29taW5nIHNwb3Qgb2ZmIGJ1c3kgc3RyZWV0cyB3aGVyZSB5b3VuZyBwZW9wbGUgY2FuIHN0YXkgYWN0aXZlIGFuZCBidWlsZCBza2lsbHMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdGVlbG1hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0dyZWF0IFN0ZWVsbWFuISBZb3UgZm9jdXNlZCBvbiBLYWlcdTIwMTlzIHJlYWwgbmVlZCBmb3IgYSBzYWZlLCB3ZWxjb21pbmcgc3BhY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzItczInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSBqdXN0IHdhbnQgdG8gYmUgbG91ZCBhbmQgaWdub3JlIHBhcmsgcnVsZXMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnc3RyYXdtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDYXJlZnVsXHUyMDE0dGhhdFx1MjAxOXMgYSBTdHJhd21hbiBhYm91dCBLYWkhIExvb2sgZm9yIHRoZSBzdHJvbmdlc3QsIGZhaXJlc3QgdmVyc2lvbiBvZiBoaXMgcG9pbnQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzItczMnLFxuICAgICAgICAgICAgdGV4dDogJ01heWJlIHRyeSBhIGRpZmZlcmVudCBob2JieSB0aGF0IGRvZXNuXHUyMDE5dCBuZWVkIGNvbmNyZXRlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAga2luZDogJ2Rpc21pc3NpdmUnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0IGRpc21pc3NlcyBoaXMgaW50ZXJlc3QgaW5zdGVhZCBvZiBlbmdhZ2luZyBjb25zdHJ1Y3RpdmVseS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHJlc3BvbnNlT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzItcjEnLFxuICAgICAgICAgICAgdGV4dDogJ0hhdmluZyBhIGRlZGljYXRlZCBzYWZlIHNwb3Qgb2ZmIHRyYWZmaWMgc2lkZXdhbGtzIGhlbHBzIGV2ZXJ5b25lISBXb3VsZCBsb2NhbCBza2F0ZXJzIGJlIG9wZW4gdG8gY28tZGVzaWduaW5nIGEgY291cnRlc3kgY29kZSB3aXRoIG5lYXJieSBuZWlnaGJvcnM/JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQXdlc29tZSEgQ28tZGVzaWduaW5nIGNvbW11bml0eSBhZ3JlZW1lbnRzIGNyZWF0ZXMgc2hhcmVkIG93bmVyc2hpcC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0Mi1jMi1yMicsXG4gICAgICAgICAgICB0ZXh0OiAnSWYgc2thdGVycyB3ZXJlIG1vcmUgcG9saXRlLCBuZWlnaGJvcnMgd291bGRuXHUyMDE5dCBjb21wbGFpbiBpbiB0aGUgZmlyc3QgcGxhY2UuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0JsYW1pbmcgYWxsIHNrYXRlcnMgZXNjYWxhdGVzIGRlZmVuc2l2ZW5lc3MuIEludml0ZSBwYXJ0bmVyc2hpcCBpbnN0ZWFkIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdZb3VcdTIwMTlyZSBhZHZvY2F0aW5nIGZvciBhIHNhZmUsIHdlbGNvbWluZyBwbGFjZSBvZmYgYnVzeSByb2FkcyB3aGVyZSB0ZWVucyBjYW4gc3RheSBhY3RpdmUgYW5kIHByYWN0aWNlLicsXG4gICAgICAgIGNhbG1SZXNwb25zZTpcbiAgICAgICAgICAnQSBkZWRpY2F0ZWQgc3BvdCBrZWVwcyBzaWRld2Fsa3Mgc2FmZXIgZm9yIGV2ZXJ5b25lXHUyMDE0d291bGQgeW91dGggc2thdGVycyBsaWtlIHRvIGhlbHAgY28td3JpdGUgdGhlIHBhcmtcdTIwMTlzIGNvdXJ0ZXN5IHNpZ25zIHdpdGggV2lsbG93IFN0LiBuZWlnaGJvcnM/JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItYzMnLFxuICAgICAgICBhdXRob3I6ICdTdHJvbGxlclNhbScsXG4gICAgICAgIHJvbGU6ICdQYXJlbnQgb2YgVG9kZGxlcicsXG4gICAgICAgIGF2YXRhckluZGV4OiAxLFxuICAgICAgICBpbml0aWFsSGVhdGVkOiB0cnVlLFxuICAgICAgICB3YXZlSW5kZXg6IDAsXG4gICAgICAgIGhlYXREcmFpblBlclNlYzogMC4zNSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnR3JlYXQsIHNvIG5vdyByZWNrbGVzcyBza2F0ZXJzIGFyZSBnb2luZyB0byBmbHkgc3RyYWlnaHQgaW50byB0aGUgdG9kZGxlciBzYW5kYm94ISBXaHkgYXJlIHdlIHB1dHRpbmcga2lkcyBpbiBkYW5nZXI/JyxcbiAgICAgICAgdG9rZW5zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0Mi1jMy1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdHcmVhdCwgc28gbm93IHJlY2tsZXNzIHNrYXRlcnMgYXJlIGdvaW5nIHRvIGZseSBzdHJhaWdodCBpbnRvIHRoZSB0b2RkbGVyIHNhbmRib3ghJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGlzU3RyYXdtYW46IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMzLWInLFxuICAgICAgICAgICAgdGV4dDogJ1doeSBhcmUgd2UgcHV0dGluZyBraWRzIGluIGRhbmdlcj8nLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdQcm90ZWN0aW5nIGxpdHRsZSBraWRzIGlzIGEgZ2VudWluZSBjb25jZXJuXHUyMDE0bG9vayBmb3IgdGhlIGRyYW1hdGljIGNhcmljYXR1cmUgb2Ygc2thdGVycyBmbHlpbmcgaW50byB0aGUgc2FuZGJveC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0cmF3bWFuRXhwbGFuYXRpb246XG4gICAgICAgICAgJ1JpZ2h0ISBJbWFnaW5pbmcgXCJyZWNrbGVzcyBza2F0ZXJzIGZseWluZyBpbnRvIHRoZSBzYW5kYm94XCIgZXhhZ2dlcmF0ZXMgdGhlIGxheW91dCBiZWZvcmUgY2hlY2tpbmcgdGhlIHNhZmV0eSBiYXJyaWVycy4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMzLXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdLZWVwaW5nIHRvZGRsZXJzIHNhZmVseSBzZXBhcmF0ZWQgZnJvbSBmYXN0LW1vdmluZyB3aGVlbHMgaXMgYSB0b3AgcHJpb3JpdHkgZm9yIGZhbWlsaWVzIHVzaW5nIHRoZSBwbGF5Z3JvdW5kLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDcnlzdGFsLWNsZWFyIFN0ZWVsbWFuISBTYWZldHkgc2VwYXJhdGlvbiBpcyBzb21ldGhpbmcgZXZlcnkgc2thdGVyIGFuZCBwYXJlbnQgYWdyZWVzIG9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMzLXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3UgdGhpbmsgb2xkZXIga2lkcyBzaG91bGRuXHUyMDE5dCBldmVuIGJlIGFsbG93ZWQgaW5zaWRlIFdpbGxvdyBQYXJrLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAga2luZDogJ3N0cmF3bWFuJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhhdCBleGFnZ2VyYXRlcyBTYW1cdTIwMTlzIHZpZXcgaW50byBhIFN0cmF3bWFuLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWMzLXMzJyxcbiAgICAgICAgICAgIHRleHQ6ICdUb2RkbGVycyBzaG91bGQganVzdCBzdGF5IG9uIHRoZSBvdGhlciBzaWRlIG9mIHRvd24uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgaWdub3JlcyBhIHZlcnkgcmVhbCBwbGF5Z3JvdW5kIHNhZmV0eSBuZWVkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgcmVzcG9uc2VPcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0Mi1jMy1yMScsXG4gICAgICAgICAgICB0ZXh0OiAnVG90YWxseSBhZ3JlZSBvbiBjbGVhciBzZXBhcmF0aW9uOiB0aGUgc2thdGUgem9uZSBpcyA5MCBmZWV0IGF3YXkgd2l0aCBhIGxvdyBmZW5jZSBhbmQgc2VwYXJhdGUgcGF0aC4gV291bGQgYWRkaW5nIGNsZWFyIHNpZ2h0bGluZXMgbmVhciB0aGUgYmVuY2ggaGVscD8nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFdmlkZW5jZSArIGVtcGF0aHkhIFNoYXJpbmcgdGhlIGV4YWN0IHNhZmV0eSBsYXlvdXQgcmVhc3N1cmVzIHBhcmVudHMgaW1tZWRpYXRlbHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzMtcjInLFxuICAgICAgICAgICAgdGV4dDogJ1JlYWQgdGhlIGJsdWVwcmludCBuZXh0IHRpbWUgYmVmb3JlIHBhbmlja2luZyBhYm91dCB0aGUgc2FuZGJveC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU2NvbGRpbmcgcGVvcGxlIGZvciBub3QgcmVhZGluZyBibHVlcHJpbnRzIHJhaXNlcyBoZWF0LiBTaGFyZSB0aGUgZmFjdHMga2luZGx5IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdZb3Ugd2FudCB0byBiZSAxMDAlIHN1cmUgdG9kZGxlcnMgaGF2ZSBhIGNsZWFybHkgc2VwYXJhdGVkLCBzYWZlIHBsYXkgem9uZSBhd2F5IGZyb20gZmFzdCB3aGVlbHMuJyxcbiAgICAgICAgY2FsbVJlc3BvbnNlOlxuICAgICAgICAgICdUaGUgYmx1ZXByaW50IHBsYWNlcyB0aGUgc2thdGUgem9uZSA5MCBmZWV0IGZyb20gdGhlIHNhbmRib3ggd2l0aCBhIGxvdyBzYWZldHkgZmVuY2VcdTIwMTR3b3VsZCBhIGRlZGljYXRlZCB3YWxraW5nIHBhdGggbWFrZSBpdCBmZWVsIGV2ZW4gc2FmZXI/JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItYzQnLFxuICAgICAgICBhdXRob3I6ICdCdWRnZXRCYXJiJyxcbiAgICAgICAgcm9sZTogJ05laWdoYm9yaG9vZCBUcmVhc3VyZXInLFxuICAgICAgICBhdmF0YXJJbmRleDogMixcbiAgICAgICAgaW5pdGlhbEhlYXRlZDogdHJ1ZSxcbiAgICAgICAgd2F2ZUluZGV4OiAwLFxuICAgICAgICBoZWF0RHJhaW5QZXJTZWM6IDAuMzUsXG4gICAgICAgIHJhd1RleHQ6XG4gICAgICAgICAgJ1RoZSBjaXR5IGxvdmVzIHRocm93aW5nIHRheHBheWVyIG1vbmV5IGluIHRoZSB0cmFzaCBvbiB0cmVuZHkgZmFkcyEgV2Ugc3RpbGwgbmVlZCBmcmVzaCBwYWludCBvbiB0aGUgcGljbmljIHBhdmlsaW9uLicsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzQtYScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIGNpdHkgbG92ZXMgdGhyb3dpbmcgdGF4cGF5ZXIgbW9uZXkgaW4gdGhlIHRyYXNoIG9uIHRyZW5keSBmYWRzIScsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBpc1N0cmF3bWFuOiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0Mi1jNC1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdXZSBzdGlsbCBuZWVkIGZyZXNoIHBhaW50IG9uIHRoZSBwaWNuaWMgcGF2aWxpb24uJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTWFpbnRhaW5pbmcgZXhpc3RpbmcgcGFyayBzcGFjZXMgaXMgYSByZWFsIHByaW9yaXR5ISBTcG90IHRoZSBleGFnZ2VyYXRlZCBhdHRhY2sgb24gY2l0eSBzcGVuZGluZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0cmF3bWFuRXhwbGFuYXRpb246XG4gICAgICAgICAgJ0dvb2QgZXllISBDYWxsaW5nIGEgeW91dGggcmVjIGFyZWEgXCJ0aHJvd2luZyBtb25leSBpbiB0aGUgdHJhc2ggb24gZmFkc1wiIGRpc21pc3NlcyB0aGUgcHJvamVjdCBpbnN0ZWFkIG9mIGRlYmF0aW5nIGJ1ZGdldCBwcmlvcml0aWVzLicsXG4gICAgICAgIHN0ZWVsbWFuT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzQtczEnLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSB3YW50IHRvIG1ha2Ugc3VyZSBwYXJrIGZ1bmRzIGFyZSBzcGVudCByZXNwb25zaWJseSBhbmQgdGhhdCBleGlzdGluZyBmZWF0dXJlcyBsaWtlIHRoZSBwaWNuaWMgcGF2aWxpb24gZG9uXHUyMDE5dCBnZXQgbmVnbGVjdGVkLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdHcmVhdCBTdGVlbG1hbiEgUmVzcG9uc2libGUgc3Rld2FyZHNoaXAgb2Ygc2hhcmVkIGZ1bmRzIGlzIGEgc3Ryb25nLCBmYWlyIHBvaW50LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWM0LXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3VcdTIwMTlyZSByZWZ1c2luZyB0byBzcGVuZCBhIHNpbmdsZSBkaW1lIG9uIGFueXRoaW5nIG5ldy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgdHVybnMgQmFyYlx1MjAxOXMgY29uY2VybiBpbnRvIGFuIHVuZmFpciBleHRyZW1lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWM0LXMzJyxcbiAgICAgICAgICAgIHRleHQ6ICdPbGQgcGljbmljIHRhYmxlcyBhcmVuXHUyMDE5dCBhcyBjb29sIGFzIHNrYXRlYm9hcmRzIGFueXdheS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhhdCBicnVzaGVzIG9mZiBoZXIgbWFpbnRlbmFuY2UgcHJpb3JpdHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICByZXNwb25zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QyLWM0LXIxJyxcbiAgICAgICAgICAgIHRleHQ6ICdHb29kIG5ld3M6IGEgc3RhdGUgeW91dGgtaGVhbHRoIGdyYW50IGNvdmVycyA4MCUgb2YgdGhlIHNrYXRlIHBsYXphLCBsZWF2aW5nIHRoZSByZWd1bGFyIG1haW50ZW5hbmNlIGJ1ZGdldCBpbnRhY3QgZm9yIHBhaW50aW5nIHRoZSBwYXZpbGlvbiEnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdGYWN0LWJhc2VkIGFuZCByZWFzc3VyaW5nISBOb3cgYm90aCBwcmlvcml0aWVzIGNhbiB3aW4gdG9nZXRoZXIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDItYzQtcjInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSBjbGVhcmx5IGRvblx1MjAxOXQgdW5kZXJzdGFuZCBob3cgbXVuaWNpcGFsIGdyYW50cyB3b3JrLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDb25kZXNjZW5kaW5nIHJlcGxpZXMgc2h1dCBkb3duIGRpYWxvZ3VlLiBTaGFyZSBidWRnZXQgZmFjdHMgd2FybWx5IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdZb3Ugd2FudCBwYXJrIGRvbGxhcnMgdXNlZCByZXNwb25zaWJseSBzbyBleGlzdGluZyBzcGFjZXMgbGlrZSB0aGUgcGljbmljIHBhdmlsaW9uIHN0YXkgd2VsbC1tYWludGFpbmVkLicsXG4gICAgICAgIGNhbG1SZXNwb25zZTpcbiAgICAgICAgICAnQSBzdGF0ZSB5b3V0aC1oZWFsdGggZ3JhbnQgZnVuZHMgODAlIG9mIHRoZSBza2F0ZSB6b25lLCB3aGljaCBsZWF2ZXMgb3VyIHJlZ3VsYXIgcGFyayBtYWludGVuYW5jZSBidWRnZXQgb3BlbiBmb3IgcmVwYWludGluZyB0aGUgcGF2aWxpb24hJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICB7XG4gICAgaWQ6ICdsaWJyYXJ5LWdhbWluZy1jbHViJyxcbiAgICBsZXZlbE51bWJlcjogMyxcbiAgICB0aXRsZTogJ1B1YmxpYyBMaWJyYXJ5IEdhbWluZyBDbHViJyxcbiAgICBzdWJ0aXRsZTpcbiAgICAgICdUaGUgdG93biBsaWJyYXJ5IHdhbnRzIHRvIGhvc3QgYSBGcmlkYXkgYWZ0ZXJub29uIFRhYmxldG9wICYgQ28tb3AgVmlkZW8gR2FtZSBDbHViIGZvciBhZ2VzIDEwXHUyMDEzMTcgaW4gQ29tbXVuaXR5IFJvb20gQi4nLFxuICAgIGludHJvV2l6YXJkSWQ6ICdlc2NhbGF0aW9uX3dhdmVzX2ludHJvJyxcbiAgICB0YXJnZXRUcnVzdDogNzAsXG4gICAgc3RhcnRpbmdUcnVzdDogNTgsXG4gICAgd2F2ZUludGVydmFsU2VjOiAxOCxcbiAgICBiYWRnZU5hbWU6ICdDYWxtIFVuZGVyIEZpcmUnLFxuICAgIGJhZGdlRGVzYzogJ0d1aWRlZCBhIGxpdmVseSB0aHJlYWQgdGhyb3VnaCBFc2NhbGF0aW9uIFdhdmVzIHdpdGggc3RlYWR5IFN0ZWVsbWFubmluZyBhbmQgQ29udGV4dCBQaW5zLicsXG4gICAgc2tpbGxUYWtlYXdheTogJ1doZW4gcmVwbGllcyBhcnJpdmUgZmFzdCwgYW5jaG9yIGZhY3RzIGZpcnN0IHdpdGggQ29udGV4dCBQaW5zLCB0aGVuIHN0ZWVsbWFuIG9uZSB2b2ljZSBhdCBhIHRpbWUuJyxcbiAgICBwaW5zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncGluLXJvb21zJyxcbiAgICAgICAgdGl0bGU6ICdQaW46IExpYnJhcnkgRmxvb3JwbGFuJyxcbiAgICAgICAgc291cmNlOiAnT2FrcmlkZ2UgUHVibGljIExpYnJhcnknLFxuICAgICAgICBzdW1tYXJ5OiAnQ29tbXVuaXR5IFJvb20gQiBoYXMgc291bmQtaW5zdWxhdGVkIGdsYXNzIGRvb3JzXHUyMDE0Y29tcGxldGVseSBzZXBhcmF0ZSBmcm9tIHRoZSBRdWlldCBSZWFkaW5nIFdpbmcuJyxcbiAgICAgICAgdHJ1c3RCb29zdDogMTEsXG4gICAgICAgIGNvb2xCb251czogMC40NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGluLWxpdGVyYWN5JyxcbiAgICAgICAgdGl0bGU6ICdQaW46IERpZ2l0YWwgTGl0ZXJhY3kgRGF0YScsXG4gICAgICAgIHNvdXJjZTogJ0FMQSBZb3V0aCBMZWFybmluZyBCcmllZicsXG4gICAgICAgIHN1bW1hcnk6ICdMaWJyYXJ5IGdhbWUgY2x1YnMgYm9vc3QgdGVlbiBsaWJyYXJ5IGNhcmQgc2lnbi11cHMgYnkgNDAlIGFuZCB0ZWFjaCB0ZWFtd29yayAmIHByb2JsZW0tc29sdmluZy4nLFxuICAgICAgICB0cnVzdEJvb3N0OiAxMSxcbiAgICAgICAgY29vbEJvbnVzOiAwLjQ1LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvbW1lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndDMtb3AnLFxuICAgICAgICBhdXRob3I6ICdMaWJyYXJpYW4gVGVzc2EnLFxuICAgICAgICByb2xlOiAnWW91dGggU2VydmljZXMgXHUwMEI3IE9ha3JpZGdlIExpYnJhcnknLFxuICAgICAgICBhdmF0YXJJbmRleDogMyxcbiAgICAgICAgaXNPcGVuaW5nUG9zdDogdHJ1ZSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnSGkgZXZlcnlvbmUhIFdlXHUyMDE5cmUgcGxhbm5pbmcgYSBmcmVlIEZyaWRheSAzOjMwXHUyMDEzNTozMCBQTSBUYWJsZXRvcCAmIENvLW9wIEdhbWluZyBDbHViIGluIFJvb20gQi4gSG93IGNhbiB3ZSBtYWtlIGl0IHdlbGNvbWluZyBmb3IgYm90aCBwbGF5ZXJzIGFuZCBxdWlldCByZWFkZXJzPycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QzLWMxJyxcbiAgICAgICAgYXV0aG9yOiAnUXVpZXRSZWFkZXJSb24nLFxuICAgICAgICByb2xlOiAnRGFpbHkgTmV3c3BhcGVyIFZpc2l0b3InLFxuICAgICAgICBhdmF0YXJJbmRleDogMixcbiAgICAgICAgaW5pdGlhbEhlYXRlZDogdHJ1ZSxcbiAgICAgICAgd2F2ZUluZGV4OiAwLFxuICAgICAgICBoZWF0RHJhaW5QZXJTZWM6IDAuNDUsXG4gICAgICAgIHJhd1RleHQ6XG4gICAgICAgICAgJ0xpYnJhcmllcyBhcmUgZm9yIGJvb2tzISBUdXJuaW5nIHRoZSB3aG9sZSBidWlsZGluZyBpbnRvIGEgc2NyZWFtaW5nIGFyY2FkZSBkZXN0cm95cyB0aGUgbGFzdCBxdWlldCBwbGFjZSBpbiB0b3duLicsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnTGlicmFyaWVzIGFyZSBmb3IgYm9va3MhJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhhdFx1MjAxOXMgaGlzIGNvcmUgdmFsdWVcdTIwMTRsb29rIGZvciB0aGUgZXhhZ2dlcmF0ZWQgY2xhaW0gYWJvdXQgdGhlIHdob2xlIGJ1aWxkaW5nIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMxLWInLFxuICAgICAgICAgICAgdGV4dDogJ1R1cm5pbmcgdGhlIHdob2xlIGJ1aWxkaW5nIGludG8gYSBzY3JlYW1pbmcgYXJjYWRlIGRlc3Ryb3lzIHRoZSBsYXN0IHF1aWV0IHBsYWNlIGluIHRvd24uJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGlzU3RyYXdtYW46IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RyYXdtYW5FeHBsYW5hdGlvbjpcbiAgICAgICAgICAnQ2F1Z2h0IGl0ISBTYXlpbmcgb25lIGNsb3NlZCByb29tIGZvciB0d28gaG91cnMgdHVybnMgdGhlIFwid2hvbGUgYnVpbGRpbmcgaW50byBhIHNjcmVhbWluZyBhcmNhZGVcIiBpcyBhIFN0cmF3bWFuLicsXG4gICAgICAgIHN0ZWVsbWFuT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzEtczEnLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSBkZWVwbHkgdmFsdWUgaGF2aW5nIGEgcGVhY2VmdWwsIGRpc3RyYWN0aW9uLWZyZWUgc3BhY2UgaW4gdG93biB3aGVyZSBwZW9wbGUgY2FuIHJlYWQgYW5kIGZvY3VzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXYXJtLCBhY2N1cmF0ZSBTdGVlbG1hbiEgRXZlcnlvbmUgcmVzcGVjdHMgdGhlIHZhbHVlIG9mIGEgcXVpZXQgcmVhZGluZyBzYW5jdHVhcnkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzEtczInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSB3YW50IHRvIGJhbiBraWRzIGZyb20gc3RlcHBpbmcgZm9vdCBpbiB0aGUgbGlicmFyeS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXRcdTIwMTlzIGEgU3RyYXdtYW5cdTIwMTRSb24gY2FyZXMgYWJvdXQgcXVpZXQgcmVhZGluZywgbm90IGJhbm5pbmcga2lkcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0My1jMS1zMycsXG4gICAgICAgICAgICB0ZXh0OiAnQm9va3MgYXJlIG9sZC1mYXNoaW9uZWQgYW55d2F5LCBnZXQgdXNlZCB0byBub2lzZS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlzbWlzc2luZyByZWFkZXJzIGxvd2VycyBDb21tdW5pdHkgVHJ1c3QgZmFzdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHJlc3BvbnNlT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzEtcjEnLFxuICAgICAgICAgICAgdGV4dDogJ1Byb3RlY3RpbmcgdGhlIFF1aWV0IFJlYWRpbmcgV2luZyBpcyBlc3NlbnRpYWwhIFJvb20gQiBoYXMgc291bmQtaW5zdWxhdGVkIGRvb3JzIG9uIHRoZSBvcHBvc2l0ZSBzaWRlLCBhbmQgaGVhZHBob25lcyBhcmUgcmVxdWlyZWQgZm9yIGNvbnNvbGUgc3RhdGlvbnMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ2xlYXIsIGNhbG0sIGFuZCBkaXJlY3RseSBhbnN3ZXJzIGhpcyBjb3JlIG5lZWQhJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzEtcjInLFxuICAgICAgICAgICAgdGV4dDogJ0J1eSBlYXJwbHVncyBpZiB5b3UgY2FuXHUyMDE5dCBoYW5kbGUgdHdvIGhvdXJzIG9mIHRlZW5zIGhhdmluZyBmdW4uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1NhcmNhc20gc3BhcmtzIGZsYW1lIHdhcnMuIFNoYXJlIGhvdyBib3RoIHNwYWNlcyBzdGF5IHByb3RlY3RlZCEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnWW91IGNhcmUgZGVlcGx5IGFib3V0IGtlZXBpbmcgdGhlIGxpYnJhcnkgYSBwZWFjZWZ1bCBzYW5jdHVhcnkgZm9yIHF1aWV0IHJlYWRpbmcgYW5kIGZvY3VzLicsXG4gICAgICAgIGNhbG1SZXNwb25zZTpcbiAgICAgICAgICAnVGhlIFF1aWV0IFJlYWRpbmcgV2luZyBzdGF5cyBjb21wbGV0ZWx5IHNlcGFyYXRlXHUyMDE0Um9vbSBCIGlzIHNvdW5kLWluc3VsYXRlZCBhbmQgdXNlcyBoZWFkcGhvbmVzIHNvIHJlYWRlcnMga2VlcCB0aGVpciBjYWxtIHNwYWNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QzLWMyJyxcbiAgICAgICAgYXV0aG9yOiAnUGl4ZWxQcml5YScsXG4gICAgICAgIHJvbGU6ICc3dGggR3JhZGUgQnVpbGRlcicsXG4gICAgICAgIGF2YXRhckluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSGVhdGVkOiB0cnVlLFxuICAgICAgICB3YXZlSW5kZXg6IDAsXG4gICAgICAgIGhlYXREcmFpblBlclNlYzogMC40NSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnUGVvcGxlIGFnYWluc3QgZ2FtZSBjbHViIG9idmlvdXNseSB0aGluayBhbGwgZ2FtZXMgcm90IHlvdXIgYnJhaW4hIFNvbWUgb2YgdXMgZG9uXHUyMDE5dCBoYXZlIGNvbnNvbGVzIG9yIGJvYXJkIGdhbWVzIGF0IGhvbWUuJyxcbiAgICAgICAgdG9rZW5zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0My1jMi1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdQZW9wbGUgYWdhaW5zdCBnYW1lIGNsdWIgb2J2aW91c2x5IHRoaW5rIGFsbCBnYW1lcyByb3QgeW91ciBicmFpbiEnLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgaXNTdHJhd21hbjogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzItYicsXG4gICAgICAgICAgICB0ZXh0OiAnU29tZSBvZiB1cyBkb25cdTIwMTl0IGhhdmUgY29uc29sZXMgb3IgYm9hcmQgZ2FtZXMgYXQgaG9tZS4nLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFcXVhbCBhY2Nlc3MgZm9yIGZhbWlsaWVzIGlzIGEgcG93ZXJmdWwgcmVhbCBwb2ludCEgU3BvdCB0aGUgdW5mYWlyIGFzc3VtcHRpb24gYWJvdXQgY3JpdGljcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0cmF3bWFuRXhwbGFuYXRpb246XG4gICAgICAgICAgJ1llcyEgQXNzdW1pbmcgZXZlcnlvbmUgd2l0aCBxdWVzdGlvbnMgdGhpbmtzIFwiZ2FtZXMgcm90IHlvdXIgYnJhaW5cIiBtaXNzZXMgdGhlaXIgYWN0dWFsIGNvbmNlcm4gYWJvdXQgbm9pc2Ugb3IgYmFsYW5jZS4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMyLXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3VcdTIwMTlyZSBwb2ludGluZyBvdXQgdGhhdCBhIGZyZWUgbGlicmFyeSBjbHViIGdpdmVzIGFsbCBraWRzXHUyMDE0cmVnYXJkbGVzcyBvZiBidWRnZXRcdTIwMTRhIHNhZmUgcGxhY2UgdG8gY29ubmVjdCBhbmQgcGxheSB0b2dldGhlci4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAga2luZDogJ3N0ZWVsbWFuJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU3BvdC1vbiBTdGVlbG1hbiEgSGlnaGxpZ2h0aW5nIGZhaXJuZXNzIGFuZCBjb21tdW5pdHkgYWNjZXNzIHJlc29uYXRlcyB3aXRoIGV2ZXJ5b25lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMyLXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3UganVzdCB3YW50IGZyZWUgc2NyZWVuIHRpbWUgaW5zdGVhZCBvZiBkb2luZyBob21ld29yay4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXRcdTIwMTlzIGEgU3RyYXdtYW4hIFJlY29nbml6ZSBoZXIgcmVhbCBwb2ludCBhYm91dCBpbmNsdXNpb24gYW5kIGFjY2Vzcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0My1jMi1zMycsXG4gICAgICAgICAgICB0ZXh0OiAnTm90IGV2ZXJ5b25lIG5lZWRzIGdhbWVzIHRvIG1ha2UgZnJpZW5kcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhhdCBicnVzaGVzIHBhc3QgaGVyIHBvaW50IGFib3V0IGNvbW11bml0eSBhY2Nlc3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICByZXNwb25zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMyLXIxJyxcbiAgICAgICAgICAgIHRleHQ6ICdFcXVhbCBhY2Nlc3MgaXMgd2hhdCBsaWJyYXJpZXMgZG8gYmVzdCEgUGFpcmluZyBjb29wZXJhdGl2ZSBib2FyZCBnYW1lcyB3aXRoIHRlYW0gc3RyYXRlZ3kgZ2FtZXMgbGV0cyBldmVyeW9uZSBqb2luIGluXHUyMDE0d2hhdCBnYW1lcyB3b3VsZCB5b3Ugbm9taW5hdGU/JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3VyaW9zaXR5LWRyaXZlbiBhbmQgd2VsY29taW5nIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMyLXIyJyxcbiAgICAgICAgICAgIHRleHQ6ICdDYWxtIGRvd24sIG5vYm9keSBzYWlkIGdhbWVzIHJvdCB5b3VyIGJyYWluLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUZWxsaW5nIHNvbWVvbmUgdG8gXCJjYWxtIGRvd25cIiByYXJlbHkgY2FsbXMgdGhlbSBkb3duLiBWYWxpZGF0ZSB0aGVpciBjb3JlIHBvaW50IGZpcnN0IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdZb3VcdTIwMTlyZSBoaWdobGlnaHRpbmcgaG93IGEgZnJlZSBjbHViIG9wZW5zIHVwIHRlYW13b3JrIGFuZCBzb2NpYWwgZnVuIGZvciBraWRzIHdobyBkb25cdTIwMTl0IGhhdmUgZ2FtZXMgYXQgaG9tZS4nLFxuICAgICAgICBjYWxtUmVzcG9uc2U6XG4gICAgICAgICAgJ0ZyZWUgYWNjZXNzIGZvciBldmVyeSBmYW1pbHkgaXMgYSBjb3JlIGxpYnJhcnkgbWlzc2lvblx1MjAxNHdoaWNoIGNvLW9wIGJvYXJkIG9yIHZpZGVvIGdhbWVzIHdvdWxkIHlvdSBsb3ZlIHRvIHNlZSBvbiB0aGUgc3RhcnRlciBzaGVsZj8nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0My1jMycsXG4gICAgICAgIGF1dGhvcjogJ1NjcmVlbldhdGNoTW9tJyxcbiAgICAgICAgcm9sZTogJ1BhcmVudCBvZiA1dGggR3JhZGVyJyxcbiAgICAgICAgYXZhdGFySW5kZXg6IDEsXG4gICAgICAgIGluaXRpYWxIZWF0ZWQ6IHRydWUsXG4gICAgICAgIHdhdmVJbmRleDogMSxcbiAgICAgICAgaGVhdERyYWluUGVyU2VjOiAwLjUsXG4gICAgICAgIHJhd1RleHQ6XG4gICAgICAgICAgJ1VuYmVsaWV2YWJsZVx1MjAxNG5vdyB0aGUgbGlicmFyeSBpcyBnb2luZyB0byBnbHVlIGtpZHMgdG8gdmlvbGVudCBzY3JlZW5zIHdpdGggemVybyBzdXBlcnZpc2lvbiEgV2hvIGlzIGV2ZW4gd2F0Y2hpbmcgdGhlbT8nLFxuICAgICAgICB0b2tlbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMzLWEnLFxuICAgICAgICAgICAgdGV4dDogJ1VuYmVsaWV2YWJsZVx1MjAxNG5vdyB0aGUgbGlicmFyeSBpcyBnb2luZyB0byBnbHVlIGtpZHMgdG8gdmlvbGVudCBzY3JlZW5zIHdpdGggemVybyBzdXBlcnZpc2lvbiEnLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgaXNTdHJhd21hbjogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzMtYicsXG4gICAgICAgICAgICB0ZXh0OiAnV2hvIGlzIGV2ZW4gd2F0Y2hpbmcgdGhlbT8nLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdBc2tpbmcgd2hvIHN1cGVydmlzZXMgeW91dGggcHJvZ3JhbXMgaXMgYSBzdXBlciBmYWlyIHBhcmVudCBxdWVzdGlvbiEgU3BvdCB0aGUgZHJhbWF0aWMgc3RyYXdtYW4uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdHJhd21hbkV4cGxhbmF0aW9uOlxuICAgICAgICAgICdOaWNlIGNhdGNoISBBc3N1bWluZyBcInZpb2xlbnQgc2NyZWVucyB3aXRoIHplcm8gc3VwZXJ2aXNpb25cIiBpbnZlbnRzIGEgc2NhcnkgcGljdHVyZSB0aGF0IGlzblx1MjAxOXQgaW4gdGhlIHByb3Bvc2FsLicsXG4gICAgICAgIHN0ZWVsbWFuT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzMtczEnLFxuICAgICAgICAgICAgdGV4dDogJ0FzIGEgcGFyZW50LCB5b3Ugd2FudCBhc3N1cmFuY2UgdGhhdCB0aGUgZ2FtZXMgYXJlIGFnZS1hcHByb3ByaWF0ZSBhbmQgdGhhdCBhIGNhcmluZyBhZHVsdCBpcyBhY3RpdmVseSBndWlkaW5nIHRoZSByb29tLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdHcmVhdCBTdGVlbG1hbiEgRXZlcnkgcGFyZW50IHdhbnRzIGFnZS1hcHByb3ByaWF0ZSwgd2VsbC1zdXBlcnZpc2VkIHlvdXRoIHByb2dyYW1zLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMzLXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3Ugd2FudCB0byBjb250cm9sIGV2ZXJ5IHNpbmdsZSBtaW51dGUgb2Ygd2hhdCBvdGhlciBwZW9wbGVcdTIwMTlzIGtpZHMgZG8uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnc3RyYXdtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0XHUyMDE5cyBhbiB1bmZhaXIgU3RyYXdtYW4hIEZvY3VzIG9uIGhlciBnZW51aW5lIHNhZmV0eSBxdWVzdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0My1jMy1zMycsXG4gICAgICAgICAgICB0ZXh0OiAnS2lkcyBwbGF5IGdhbWVzIGV2ZXJ5d2hlcmUsIHN1cGVydmlzaW9uIGlzblx1MjAxOXQgYSBiaWcgZGVhbC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlzbWlzc2luZyBwYXJlbnQgc2FmZXR5IGNvbmNlcm5zIGxvd2VycyBDb21tdW5pdHkgVHJ1c3QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICByZXNwb25zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMzLXIxJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3V0aCBsaWJyYXJpYW5zIGhvc3QgZXZlcnkgc2Vzc2lvbiwgYWxsIHRpdGxlcyBhcmUgcmF0ZWQgRSBmb3IgRXZlcnlvbmUsIGFuZCBoYWxmIHRoZSB0YWJsZXMgYXJlIHNjcmVlbi1mcmVlIGJvYXJkIGdhbWVzLiBXb3VsZCB5b3UgbGlrZSB0byBwcmV2aWV3IHRoZSBnYW1lIGxpc3Q/JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnUmVhc3N1cmluZywgZmFjdHVhbCwgYW5kIHRyYW5zcGFyZW50IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWMzLXIyJyxcbiAgICAgICAgICAgIHRleHQ6ICdPYnZpb3VzbHkgYSBsaWJyYXJpYW4gaXNuXHUyMDE5dCBnb2luZyB0byBzaG93IHZpb2xlbnQgZ2FtZXNcdTIwMTR1c2UgY29tbW9uIHNlbnNlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTbmFya3kgcmVwbGllcyBlc2NhbGF0ZSB0ZW5zaW9uLiBTaGFyZSB0aGUgY2xlYXIgc2FmZXR5IHBsYW4gd2FybWx5IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdZb3Ugd2FudCB0byBiZSBjb25maWRlbnQgdGhhdCBhY3Rpdml0aWVzIGFyZSBhZ2UtYXBwcm9wcmlhdGUgYW5kIGxlZCBieSBhbiBhdHRlbnRpdmUgYWR1bHQuJyxcbiAgICAgICAgY2FsbVJlc3BvbnNlOlxuICAgICAgICAgICdUd28geW91dGggbGlicmFyaWFucyBob3N0IGV2ZXJ5IGNsdWIsIGFsbCBnYW1lcyBhcmUgRS1yYXRlZCwgYW5kIGhhbGYgdGhlIHJvb20gaXMgdGFibGV0b3AgYm9hcmQgZ2FtZXNcdTIwMTR3ZVx1MjAxOWQgbG92ZSB0byBzaGFyZSB0aGUgZ2FtZSBsaXN0IHdpdGggcGFyZW50cyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0My1jNCcsXG4gICAgICAgIGF1dGhvcjogJ1N0dWR5SGFsbFNhbScsXG4gICAgICAgIHJvbGU6ICcxMXRoIEdyYWRlIFR1dG9yJyxcbiAgICAgICAgYXZhdGFySW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxIZWF0ZWQ6IHRydWUsXG4gICAgICAgIHdhdmVJbmRleDogMixcbiAgICAgICAgaGVhdERyYWluUGVyU2VjOiAwLjUsXG4gICAgICAgIHJhd1RleHQ6XG4gICAgICAgICAgJ1NvIHR1dG9ycyBnZXQga2lja2VkIHRvIHRoZSBjdXJiIGp1c3Qgc28gZnJlc2htZW4gY2FuIHBsYXkgTWFyaW8gS2FydD8hIFJvb20gQiBpcyB3aGVyZSBteSBtYXRoIGdyb3VwIG1lZXRzIG9uIEZyaWRheXMuJyxcbiAgICAgICAgdG9rZW5zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0My1jNC1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdTbyB0dXRvcnMgZ2V0IGtpY2tlZCB0byB0aGUgY3VyYiBqdXN0IHNvIGZyZXNobWVuIGNhbiBwbGF5IE1hcmlvIEthcnQ/IScsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBpc1N0cmF3bWFuOiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0My1jNC1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdSb29tIEIgaXMgd2hlcmUgbXkgbWF0aCBncm91cCBtZWV0cyBvbiBGcmlkYXlzLicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXRcdTIwMTlzIGEgcmVhbCBzY2hlZHVsaW5nIGNvbmZsaWN0IHdlIG5lZWQgdG8gc29sdmUhIFNwb3QgdGhlIGV4YWdnZXJhdGVkIHBocmFzaW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RyYXdtYW5FeHBsYW5hdGlvbjpcbiAgICAgICAgICAnR29vZCBjYXRjaCEgRnJhbWluZyBhIHJvb20gYm9va2luZyBjb25mbGljdCBhcyBcInR1dG9ycyBraWNrZWQgdG8gdGhlIGN1cmJcIiBhc3N1bWVzIHRoZSBsaWJyYXJ5IGRvZXNuXHUyMDE5dCB2YWx1ZSB0dXRvcmluZy4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWM0LXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3VyIEZyaWRheSBtYXRoIHR1dG9yaW5nIGdyb3VwIHJlbGllcyBvbiBoYXZpbmcgYSByZWxpYWJsZSByb29tLCBhbmQgeW91IGRvblx1MjAxOXQgd2FudCBhY2FkZW1pYyBzdXBwb3J0IGRpc3BsYWNlZC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAga2luZDogJ3N0ZWVsbWFuJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU3BvdC1vbiBTdGVlbG1hbiEgUHJvdGVjdGluZyB0dXRvcmluZyBzcGFjZSBpcyBhIHN1cGVyIHZhbGlkIGNvbmNlcm4uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzQtczInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSB0aGluayB0dXRvcmluZyBpcyB0aGUgb25seSB0aGluZyB0aGF0IG1hdHRlcnMgaW4gdG93bi4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgZXhhZ2dlcmF0ZXMgU2FtXHUyMDE5cyBwb2ludCBpbnRvIGEgU3RyYXdtYW4uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzQtczMnLFxuICAgICAgICAgICAgdGV4dDogJ0p1c3QgdHV0b3Igc29tZXdoZXJlIGVsc2Ugb24gRnJpZGF5cy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlzbWlzc2luZyBhIHN0dWRlbnQgdHV0b3IgaHVydHMgdHJ1c3QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICByZXNwb25zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWM0LXIxJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGFua3MgZm9yIGZsYWdnaW5nIHRoYXQgY29uZmxpY3QhIFN0dWR5IFJvb20gQyBoYXMgYSBiaWdnZXIgd2hpdGVib2FyZCBhbmQgaXMgb3BlbiBGcmlkYXlzXHUyMDE0Y291bGQgd2UgcmVzZXJ2ZSBSb29tIEMgcGVybWFuZW50bHkgZm9yIHlvdXIgbWF0aCBncm91cD8nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdQcmFjdGljYWwgcHJvYmxlbS1zb2x2aW5nIHRoYXQgbWFrZXMgZXZlcnlvbmUgZmVlbCB2YWx1ZWQhJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzQtcjInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSBkb25cdTIwMTl0IG93biBSb29tIEIsIGFueW9uZSBjYW4gcmVzZXJ2ZSBpdC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQSBibHVudCByZXBseSBjcmVhdGVzIHJlc2VudG1lbnQuIE9mZmVyIGEgaGVscGZ1bCBhbHRlcm5hdGl2ZSEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnWW91ciBGcmlkYXkgbWF0aCB0dXRvcmluZyBncm91cCBkZXBlbmRzIG9uIGEgZGVwZW5kYWJsZSByb29tLCBhbmQgYWNhZGVtaWMgc3VwcG9ydCBzaG91bGRuXHUyMDE5dCBiZSBidW1wZWQuJyxcbiAgICAgICAgY2FsbVJlc3BvbnNlOlxuICAgICAgICAgICdUaGFuayB5b3UgZm9yIGNhdGNoaW5nIHRoYXQhIFN0dWR5IFJvb20gQyBoYXMgYSBmdWxsIHdoaXRlYm9hcmQgYW5kIGlzIG9wZW4gRnJpZGF5c1x1MjAxNGNhbiB3ZSBsb2NrIHRoYXQgaW4gZm9yIHlvdXIgdHV0b3JpbmcgZ3JvdXA/JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDMtYzUnLFxuICAgICAgICBhdXRob3I6ICdCb29rTG92ZXJMb3UnLFxuICAgICAgICByb2xlOiAnTGlicmFyeSBGcmllbmQgVm9sdW50ZWVyJyxcbiAgICAgICAgYXZhdGFySW5kZXg6IDIsXG4gICAgICAgIGluaXRpYWxIZWF0ZWQ6IHRydWUsXG4gICAgICAgIHdhdmVJbmRleDogMixcbiAgICAgICAgaGVhdERyYWluUGVyU2VjOiAwLjUsXG4gICAgICAgIHJhd1RleHQ6XG4gICAgICAgICAgJ0lmIHdlIHNwZW5kIG91ciBidWRnZXQgb24gZ2FtZSBjbHVicywgbm9ib2R5IHdpbGwgZXZlciByZWFkIGEgbm92ZWwgYWdhaW4hIFdoeSBhYmFuZG9uIGxpdGVyYWN5PycsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzUtYScsXG4gICAgICAgICAgICB0ZXh0OiAnSWYgd2Ugc3BlbmQgb3VyIGJ1ZGdldCBvbiBnYW1lIGNsdWJzLCBub2JvZHkgd2lsbCBldmVyIHJlYWQgYSBub3ZlbCBhZ2FpbiEgV2h5IGFiYW5kb24gbGl0ZXJhY3k/JyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGlzU3RyYXdtYW46IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RyYXdtYW5FeHBsYW5hdGlvbjpcbiAgICAgICAgICAnWWVzISBDbGFpbWluZyBhIGNsdWIgbWVhbnMgXCJhYmFuZG9uaW5nIGxpdGVyYWN5XCIgaXMgYSBzbGlwcGVyeS1zbG9wZSBTdHJhd21hbi4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QzLWM1LXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3Ugd2FudCB0byBtYWtlIHN1cmUgdGhlIGxpYnJhcnlcdTIwMTlzIGNvcmUgbWlzc2lvbiBvZiBpbnNwaXJpbmcgbGlmZWxvbmcgcmVhZGVycyBzdGF5cyBzdHJvbmcgYW5kIHdlbGwtZnVuZGVkLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXb25kZXJmdWwgU3RlZWxtYW4hIFlvdSBob25vcmVkIExvdVx1MjAxOXMgZGVlcCBsb3ZlIG9mIHJlYWRpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzUtczInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdVx1MjAxOXJlIHN0dWNrIGluIHRoZSBwYXN0IGFuZCBkaXNsaWtlIGFueXRoaW5nIG1vZGVybi4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgYXR0YWNrcyBMb3UgcGVyc29uYWxseSBpbnN0ZWFkIG9mIGFkZHJlc3NpbmcgaGlzIGdvYWwuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzUtczMnLFxuICAgICAgICAgICAgdGV4dDogJ1JlYWRpbmcgcmF0ZXMgYXJlIGZpbmUsIGRvblx1MjAxOXQgd29ycnkgYWJvdXQgaXQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RvbyBkaXNtaXNzaXZlXHUyMDE0c2hvdyB5b3Ugc2hhcmUgaGlzIHBhc3Npb24gZm9yIGxpdGVyYWN5IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgcmVzcG9uc2VPcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0My1jNS1yMScsXG4gICAgICAgICAgICB0ZXh0OiAnUmVhZGluZyBpcyBzdGlsbCAjMSBoZXJlISBMaWJyYXJpZXMgd2l0aCBnYW1lIGNsdWJzIGFjdHVhbGx5IHNlZSBhIDQwJSBqdW1wIGluIHRlZW4gYm9vayBjaGVja291dHNcdTIwMTR3aGF0IGlmIHdlIHB1dCBhIFwiQm9va3MgTGlrZSBUaGlzIEdhbWVcIiBkaXNwbGF5IHJpZ2h0IGJ5IHRoZSBkb29yPycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0JyaWxsaWFudCBicmlkZ2UtYnVpbGRpbmchIENvbm5lY3RpbmcgZXZpZGVuY2Ugd2l0aCBhIGNyZWF0aXZlIGlkZWEgd2lucyBoZWFydHMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDMtYzUtcjInLFxuICAgICAgICAgICAgdGV4dDogJ1N0b3AgYmVpbmcgZHJhbWF0aWNcdTIwMTRvbmUgY2x1YiBpc25cdTIwMTl0IGdvaW5nIHRvIGJ1cm4gYWxsIHRoZSBub3ZlbHMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ01vY2tpbmcgc29tZW9uZVx1MjAxOXMgd29ycnkgcmFpc2VzIGhlYXQuIFNoYXJlIHRoZSBwb3NpdGl2ZSBkYXRhIHdhcm1seSEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnWW91IHdhbnQgdG8gcHJvdGVjdCB0aGUgbGlicmFyeVx1MjAxOXMgaGVhcnQ6IGtlZXBpbmcgYm9va3MgYW5kIGxpZmVsb25nIHJlYWRpbmcgd2VsbC1zdXBwb3J0ZWQuJyxcbiAgICAgICAgY2FsbVJlc3BvbnNlOlxuICAgICAgICAgICdMaWJyYXJ5IGRhdGEgc2hvd3MgZ2FtZSBjbHVicyBhY3R1YWxseSBsaWZ0IHRlZW4gYm9vayBjaGVja291dHMgYnkgNDAlISBXaGF0IGlmIHdlIGRpc3BsYXkgYWR2ZW50dXJlICYgc2NpLWZpIG5vdmVscyByaWdodCBuZXh0IHRvIHRoZSBjbHViIHRhYmxlPycsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAge1xuICAgIGlkOiAnYmlrZS1sYW5lLXBpbG90JyxcbiAgICBsZXZlbE51bWJlcjogNCxcbiAgICB0aXRsZTogJ05laWdoYm9yaG9vZCBCaWtlIExhbmUgUGlsb3QnLFxuICAgIHN1YnRpdGxlOlxuICAgICAgJ01hcGxlIFN0cmVldCBpcyB0ZXN0aW5nIGEgNi1tb250aCBwcm90ZWN0ZWQgYmlrZSBsYW5lIGNvbm5lY3RpbmcgT2FrcmlkZ2UgTWlkZGxlIFNjaG9vbCB0byBNYWluIFN0cmVldCBzaG9wcy4nLFxuICAgIGludHJvV2l6YXJkSWQ6ICdtYXN0ZXJ5X2ludHJvJyxcbiAgICB0YXJnZXRUcnVzdDogNzAsXG4gICAgc3RhcnRpbmdUcnVzdDogNTYsXG4gICAgd2F2ZUludGVydmFsU2VjOiAxNyxcbiAgICBiYWRnZU5hbWU6ICdNYXN0ZXIgU3RlZWxtYW4gU3Rld2FyZCcsXG4gICAgYmFkZ2VEZXNjOiAnTWFzdGVyZWQgU3RlZWxtYW5uaW5nLCBDb250ZXh0IFBpbnMsIGFuZCBFc2NhbGF0aW9uIFdhdmVzIGluIGEgZnVsbCBjaXZpYyBwb2xpY3kgZm9ydW0hJyxcbiAgICBza2lsbFRha2Vhd2F5OiAnUmVhbCBjaXZpYyBsZWFkZXJzaGlwIG1lYW5zIGhvbGRpbmcgdHdvIHRydXRocyBhdCBvbmNlOiBsaXN0ZW5pbmcgZGVlcGx5IGFuZCBhbmNob3JpbmcgaW4gc2hhcmVkIGZhY3RzLicsXG4gICAgcGluczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3Bpbi1zYWZldHknLFxuICAgICAgICB0aXRsZTogJ1BpbjogU2FmZSBSb3V0ZXMgRGF0YScsXG4gICAgICAgIHNvdXJjZTogJ1Rvd24gVHJhZmZpYyBFbmdpbmVlcmluZycsXG4gICAgICAgIHN1bW1hcnk6ICdQcm90ZWN0ZWQgYmlrZSBsYW5lcyByZWR1Y2Ugc3R1ZGVudCBiaWtlL3Njb290ZXIgbmVhci1taXNzZXMgYnkgNjIlIGFsb25nIHNjaG9vbCBjb3JyaWRvcnMuJyxcbiAgICAgICAgdHJ1c3RCb29zdDogMTAsXG4gICAgICAgIGNvb2xCb251czogMC4zNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGluLXBhcmtpbmcnLFxuICAgICAgICB0aXRsZTogJ1BpbjogTWFpbiBTdC4gUGFya2luZyBNYXAnLFxuICAgICAgICBzb3VyY2U6ICdEb3dudG93biBNZXJjaGFudHMgQXNzb2MuJyxcbiAgICAgICAgc3VtbWFyeTogJ1plcm8gaGFuZGljYXAgc3BvdHMgcmVtb3ZlZDsgMTggbmV3IDE1LW1pbnV0ZSBwaWNrdXAgc3BvdHMgYWRkZWQgYXJvdW5kIHRoZSBjb3JuZXIgb24gQ2VkYXIgQXZlLicsXG4gICAgICAgIHRydXN0Qm9vc3Q6IDEwLFxuICAgICAgICBjb29sQm9udXM6IDAuMzUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Bpbi10cmlhbCcsXG4gICAgICAgIHRpdGxlOiAnUGluOiA2LU1vbnRoIFRyaWFsIFJ1bGVzJyxcbiAgICAgICAgc291cmNlOiAnQ2l0eSBDb3VuY2lsIFJlc29sdXRpb24nLFxuICAgICAgICBzdW1tYXJ5OiAnVXNlcyByZW1vdmFibGUgcGxhbnRlcnMgJiBwYWludCBmaXJzdFx1MjAxNG5laWdoYm9ycyB2b3RlIGFmdGVyIDYgbW9udGhzIG9mIHJlYWwgdHJhZmZpYyBkYXRhLicsXG4gICAgICAgIHRydXN0Qm9vc3Q6IDEwLFxuICAgICAgICBjb29sQm9udXM6IDAuMzUsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29tbWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NC1vcCcsXG4gICAgICAgIGF1dGhvcjogJ0NvdW5jaWxtZW1iZXIgT3J0aXonLFxuICAgICAgICByb2xlOiAnQ2l2aWMgRm9ydW0gSG9zdCBcdTAwQjcgTWFwbGUgRGlzdHJpY3QnLFxuICAgICAgICBhdmF0YXJJbmRleDogMyxcbiAgICAgICAgaXNPcGVuaW5nUG9zdDogdHJ1ZSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnV2VsY29tZSBuZWlnaGJvcnMhIFdlIGFyZSBsYXVuY2hpbmcgYSA2LW1vbnRoIHJldmVyc2libGUgdGVzdCBvZiBhIHByb3RlY3RlZCBiaWtlIGxhbmUgb24gTWFwbGUgU3RyZWV0LiBMZXRcdTIwMTlzIGdhdGhlciBwcmFjdGljYWwgZmVlZGJhY2sgZnJvbSBzdHVkZW50cywgZHJpdmVycywgYW5kIHNob3Agb3duZXJzIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Q0LWMxJyxcbiAgICAgICAgYXV0aG9yOiAnQmFrZXJ5Qm9iJyxcbiAgICAgICAgcm9sZTogJ01hcGxlIFN0LiBCYWtlcnkgT3duZXInLFxuICAgICAgICBhdmF0YXJJbmRleDogMixcbiAgICAgICAgaW5pdGlhbEhlYXRlZDogdHJ1ZSxcbiAgICAgICAgd2F2ZUluZGV4OiAwLFxuICAgICAgICBoZWF0RHJhaW5QZXJTZWM6IDAuNSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnQ2l0eSBoYWxsIGlzIHRyeWluZyB0byBiYW5rcnVwdCBzbWFsbCBidXNpbmVzc2VzIG9uIHB1cnBvc2UhIFRha2luZyBzdHJlZXQgc3BhY2VzIGluIGZyb250IG9mIG15IGJha2VyeSB3aWxsIGtpbGwgbW9ybmluZyBwaWNrdXBzLicsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnQ2l0eSBoYWxsIGlzIHRyeWluZyB0byBiYW5rcnVwdCBzbWFsbCBidXNpbmVzc2VzIG9uIHB1cnBvc2UhJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGlzU3RyYXdtYW46IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWMxLWInLFxuICAgICAgICAgICAgdGV4dDogJ1Rha2luZyBzdHJlZXQgc3BhY2VzIGluIGZyb250IG9mIG15IGJha2VyeSB3aWxsIGtpbGwgbW9ybmluZyBwaWNrdXBzLicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1Byb3RlY3RpbmcgcXVpY2sgbW9ybmluZyBjdXN0b21lciBwaWNrdXBzIGlzIGEgcmVhbCBidXNpbmVzcyBjb25jZXJuISBTcG90IHRoZSBhY2N1c2F0aW9uIG9mIGJhZCBtb3RpdmVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RyYXdtYW5FeHBsYW5hdGlvbjpcbiAgICAgICAgICAnUmlnaHQhIENsYWltaW5nIHRoZSBjaXR5IHdhbnRzIHRvIFwiYmFua3J1cHQgc21hbGwgYnVzaW5lc3NlcyBvbiBwdXJwb3NlXCIgYXR0YWNrcyBpbWFnaW5hcnkgbW90aXZlcyBpbnN0ZWFkIG9mIHNvbHZpbmcgcGlja3VwIHBhcmtpbmcuJyxcbiAgICAgICAgc3RlZWxtYW5PcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jMS1zMScsXG4gICAgICAgICAgICB0ZXh0OiAnWW91ciBiYWtlcnkgZGVwZW5kcyBvbiBxdWljaywgY29udmVuaWVudCBtb3JuaW5nIHBpY2t1cHMsIGFuZCBsb3NpbmcgY29udmVuaWVudCBzcG90cyByaWdodCBvdXRzaWRlIGlzIGEgcmVhbCBidXNpbmVzcyByaXNrLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFbXBhdGhldGljLCBzdHJvbmcgU3RlZWxtYW4hIFNtYWxsIGJ1c2luZXNzIGFjY2VzcyBtYXR0ZXJzIHRvIHRoZSB3aG9sZSB0b3duLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWMxLXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3UgZG9uXHUyMDE5dCBjYXJlIGlmIGtpZHMgZ2V0IGhpdCBieSBjYXJzIGFzIGxvbmcgYXMgeW91IHNlbGwgbXVmZmlucy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1dob2FcdTIwMTR0aGF0XHUyMDE5cyBhIGhhcnNoIFN0cmF3bWFuISBOZXZlciBhY2N1c2Ugc29tZW9uZSBvZiB3YW50aW5nIGtpZHMgaHVydC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jMS1zMycsXG4gICAgICAgICAgICB0ZXh0OiAnUGVvcGxlIGNhbiBqdXN0IHdhbGsgdGhyZWUgYmxvY2tzIGZvciBwYXN0cmllcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQnJ1c2hpbmcgb2ZmIGEgbG9jYWwgYnVzaW5lc3Mgb3duZXJcdTIwMTlzIGxpdmVsaWhvb2QgbG93ZXJzIFRydXN0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgcmVzcG9uc2VPcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jMS1yMScsXG4gICAgICAgICAgICB0ZXh0OiAnTG9jYWwgc2hvcHMgYXJlIHRoZSBoZWFydCBvZiBNYXBsZSBTdC4hIFRoZSBwbGFuIGFkZHMgMTggZnJlZSAxNS1taW51dGUgcGlja3VwIHNwb3RzIHJpZ2h0IG9uIENlZGFyIEF2ZSBwbHVzIGJpa2UgcmFja3MgYnkgeW91ciBkb29yXHUyMDE0d291bGQgYSBkZWRpY2F0ZWQgZGVsaXZlcnkgbG9hZGluZyB6b25lIGhlbHAgdG9vPycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NvbnN0cnVjdGl2ZSwgcHJhY3RpY2FsLCBhbmQgcmVzcGVjdGZ1bCEnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jMS1yMicsXG4gICAgICAgICAgICB0ZXh0OiAnWW91XHUyMDE5cmUganVzdCBhZnJhaWQgb2YgY2hhbmdlXHUyMDE0YmlrZSBsYW5lcyBhbHdheXMgaGVscCBidXNpbmVzc2VzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdEaXNtaXNzaW5nIGhpcyB3b3JyeSBhcyBcImZlYXIgb2YgY2hhbmdlXCIgZmVlbHMgcGF0cm9uaXppbmcuIE9mZmVyIHJlYWwgcGFya2luZyBzb2x1dGlvbnMhJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdGVlbG1hbm5lZFN1bW1hcnk6XG4gICAgICAgICAgJ1F1aWNrIG1vcm5pbmcgY3VzdG9tZXIgYWNjZXNzIGlzIHZpdGFsIGZvciB5b3VyIGJha2VyeSwgc28gbG9zaW5nIGZyb250LWRvb3Igc3BvdHMgZmVlbHMgbGlrZSBhIHNlcmlvdXMgcmlzay4nLFxuICAgICAgICBjYWxtUmVzcG9uc2U6XG4gICAgICAgICAgJ1RoZSBwaWxvdCBhZGRzIDE4IHF1aWNrLXBpY2t1cCBzcG90cyBhcm91bmQgdGhlIGNvcm5lciBvbiBDZWRhciBBdmUgcGx1cyBiaWtlIHJhY2tzXHUyMDE0d291bGQgbWFya2luZyBhIG1vcm5pbmcgbG9hZGluZyB6b25lIHJpZ2h0IGJ5IHlvdXIgYWxsZXkgaGVscD8nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NC1jMicsXG4gICAgICAgIGF1dGhvcjogJ1BlZGFsUG93ZXJab2UnLFxuICAgICAgICByb2xlOiAnOHRoIEdyYWRlIEJpa2UgQ29tbXV0ZXInLFxuICAgICAgICBhdmF0YXJJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEhlYXRlZDogdHJ1ZSxcbiAgICAgICAgd2F2ZUluZGV4OiAwLFxuICAgICAgICBoZWF0RHJhaW5QZXJTZWM6IDAuNSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnRHJpdmVycyBjb21wbGFpbmluZyBhYm91dCAzMCBleHRyYSBzZWNvbmRzIGxpdGVyYWxseSB2YWx1ZSB0aGVpciBjb252ZW5pZW5jZSBtb3JlIHRoYW4ga2lkc1x1MjAxOSBsaXZlcyEgSSBhbG1vc3QgZ290IGRvb3JlZCB0d2ljZSB0aGlzIG1vbnRoLicsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzItYScsXG4gICAgICAgICAgICB0ZXh0OiAnRHJpdmVycyBjb21wbGFpbmluZyBhYm91dCAzMCBleHRyYSBzZWNvbmRzIGxpdGVyYWxseSB2YWx1ZSB0aGVpciBjb252ZW5pZW5jZSBtb3JlIHRoYW4ga2lkc1x1MjAxOSBsaXZlcyEnLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgaXNTdHJhd21hbjogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzItYicsXG4gICAgICAgICAgICB0ZXh0OiAnSSBhbG1vc3QgZ290IGRvb3JlZCB0d2ljZSB0aGlzIG1vbnRoLicsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0hlciBjbG9zZSBjYWxscyBvbiB0aGUgcm9hZCBhcmUgcmVhbCBhbmQgc2NhcnlcdTIwMTRzcG90IHRoZSBzdHJhd21hbiB0aGF0IGF0dGFja3MgZHJpdmVyc1x1MjAxOSBjaGFyYWN0ZXIhJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdHJhd21hbkV4cGxhbmF0aW9uOlxuICAgICAgICAgICdTcG90IG9uISBBY2N1c2luZyBkcml2ZXJzIG9mIHZhbHVpbmcgc2Vjb25kcyBvdmVyIGtpZHNcdTIwMTkgbGl2ZXMgbWFrZXMgY29tbXV0ZXJzIGRlZmVuc2l2ZSBpbnN0ZWFkIG9mIGFsbGllcy4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWMyLXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdIYXZpbmcgdHdvIGNsb3NlIGNhbGxzIHdpdGggY2FyIGRvb3JzIGlzIGdlbnVpbmVseSBzY2FyeSwgYW5kIHN0dWRlbnRzIGRlc2VydmUgYSBzYWZlLCBwcmVkaWN0YWJsZSB3YXkgdG8gYmlrZSB0byBzY2hvb2wuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdGVlbG1hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1Bvd2VyZnVsIFN0ZWVsbWFuISBJdCBob25vcnMgWm9lXHUyMDE5cyByZWFsIHNhZmV0eSBleHBlcmllbmNlIHdpdGhvdXQgYXR0YWNraW5nIGRyaXZlcnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzItczInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSBqdXN0IHdhbnQgdG8gdGFrZSBvdmVyIHRoZSBlbnRpcmUgcm9hZCBmb3IgYmlrZXMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnc3RyYXdtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0XHUyMDE5cyBhIFN0cmF3bWFuXHUyMDE0c2hlIGp1c3Qgd2FudHMgdG8gZ2V0IHRvIHNjaG9vbCBzYWZlbHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzItczMnLFxuICAgICAgICAgICAgdGV4dDogJ0p1c3QgcmlkZSBzbG93ZXIgb24gdGhlIHNpZGV3YWxrIHRoZW4uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1NpZGV3YWxrcyBhcmVuXHUyMDE5dCBzYWZlIGZvciBmYXN0IGJpa2VzIG9yIHBlZGVzdHJpYW5zLCBhbmQgdGhhdCBicnVzaGVzIG9mZiBoZXIgd29ycnkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICByZXNwb25zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWMyLXIxJyxcbiAgICAgICAgICAgIHRleHQ6ICdOb2JvZHkgd2FudHMgc3R1ZGVudHMgaGF2aW5nIGNsb3NlIGNhbGxzISBTaGFyaW5nIHlvdXIgZXhhY3QgbmVhci1taXNzIGludGVyc2VjdGlvbnMgaGVscHMgZW5naW5lZXJzIHBsYWNlIHRoZSBidWZmZXIgcGxhbnRlcnMgd2hlcmUgdGhleSBwcm90ZWN0IHJpZGVycyBtb3N0LicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1R1cm5zIGZydXN0cmF0aW9uIGludG8gYWN0aW9uYWJsZSBzYWZldHkgaW5wdXQhJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzItcjInLFxuICAgICAgICAgICAgdGV4dDogJ1N0b3AgYmxhbWluZyBkcml2ZXJzIGZvciBldmVyeXRoaW5nXHUyMDE0Y3ljbGlzdHMgcnVuIHN0b3Agc2lnbnMgdG9vLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXaGF0YWJvdXRpc20gaGVhdHMgdXAgZmxhbWUgd2FycyBmYXN0LiBGb2N1cyBvbiBzaGFyZWQgc2FmZXR5IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdOZWFybHkgZ2V0dGluZyBoaXQgYnkgY2FyIGRvb3JzIHR3aWNlIGlzIGZyaWdodGVuaW5nLCBhbmQgc3R1ZGVudHMgbmVlZCBhIGdlbnVpbmVseSBzYWZlIHJvdXRlIHRvIHNjaG9vbC4nLFxuICAgICAgICBjYWxtUmVzcG9uc2U6XG4gICAgICAgICAgJ0V2ZXJ5IG5laWdoYm9yIHdhbnRzIGtpZHMgYXJyaXZpbmcgc2FmZWx5XHUyMDE0Y291bGQgeW91IG1hcmsgd2hpY2ggTWFwbGUgU3QuIGJsb2NrcyBmZWx0IG1vc3QgZGFuZ2Vyb3VzIHNvIHBsYW5uZXJzIHByaW9yaXRpemUgdGhlIGJ1ZmZlciBwbGFudGVycyB0aGVyZT8nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NC1jMycsXG4gICAgICAgIGF1dGhvcjogJ0NhcnBvb2xDYXJsb3MnLFxuICAgICAgICByb2xlOiAnUGFyZW50ICYgTnVyc2UnLFxuICAgICAgICBhdmF0YXJJbmRleDogMSxcbiAgICAgICAgaW5pdGlhbEhlYXRlZDogdHJ1ZSxcbiAgICAgICAgd2F2ZUluZGV4OiAxLFxuICAgICAgICBoZWF0RHJhaW5QZXJTZWM6IDAuNTUsXG4gICAgICAgIHJhd1RleHQ6XG4gICAgICAgICAgJ1RoZXNlIGJpa2UgZXh0cmVtaXN0cyB3YW50IHRvIHRyYXAgYW1idWxhbmNlcyBpbiBwZXJtYW5lbnQgZ3JpZGxvY2shIEkgZHJpdmUgdG8gdGhlIGhvc3BpdGFsIGF0IDcgQU0gYW5kIE1hcGxlIFN0LiBpcyBhbHJlYWR5IHRpZ2h0LicsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzMtYScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlc2UgYmlrZSBleHRyZW1pc3RzIHdhbnQgdG8gdHJhcCBhbWJ1bGFuY2VzIGluIHBlcm1hbmVudCBncmlkbG9jayEnLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgaXNTdHJhd21hbjogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzMtYicsXG4gICAgICAgICAgICB0ZXh0OiAnSSBkcml2ZSB0byB0aGUgaG9zcGl0YWwgYXQgNyBBTSBhbmQgTWFwbGUgU3QuIGlzIGFscmVhZHkgdGlnaHQuJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRW1lcmdlbmN5IGFjY2VzcyBhbmQgaG9zcGl0YWwgY29tbXV0ZXMgYXJlIHJlYWwgY29uY2VybnMhIFNwb3QgdGhlIFwiYmlrZSBleHRyZW1pc3RzXCIgY2FyaWNhdHVyZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0cmF3bWFuRXhwbGFuYXRpb246XG4gICAgICAgICAgJ0NhdWdodCBpdCEgQ2FsbGluZyBuZWlnaGJvcnMgXCJiaWtlIGV4dHJlbWlzdHMgd2hvIHdhbnQgdG8gdHJhcCBhbWJ1bGFuY2VzXCIgaXMgYSBkcmFtYXRpYyBTdHJhd21hbi4nLFxuICAgICAgICBzdGVlbG1hbk9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWMzLXMxJyxcbiAgICAgICAgICAgIHRleHQ6ICdFbWVyZ2VuY3kgdmVoaWNsZXMgYW5kIGVzc2VudGlhbCB3b3JrZXJzIGxpa2UgbnVyc2VzIG5lZWQgY2xlYXIsIHJlbGlhYmxlIHBhc3NhZ2Ugd2l0aG91dCBib3R0bGVuZWNrcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAga2luZDogJ3N0ZWVsbWFuJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU3Ryb25nIFN0ZWVsbWFuISBFbWVyZ2VuY3kgYWNjZXNzIGlzIGEgc2hhcmVkIHByaW9yaXR5IGZvciBldmVyeW9uZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jMy1zMicsXG4gICAgICAgICAgICB0ZXh0OiAnWW91XHUyMDE5cmUgYWdhaW5zdCBhbnkgc2FmZXR5IHVwZ3JhZGVzIG9uIE1hcGxlIFN0cmVldC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJhd21hbicsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgdHVybnMgQ2FybG9zXHUyMDE5cyByZWFsIGNvbmNlcm4gaW50byBhIFN0cmF3bWFuLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWMzLXMzJyxcbiAgICAgICAgICAgIHRleHQ6ICdKdXN0IGxlYXZlIGVhcmxpZXIgZm9yIHlvdXIgc2hpZnQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Rpc21pc3NpbmcgYSBudXJzZVx1MjAxOXMgY29tbXV0ZSBhbmQgYW1idWxhbmNlIGFjY2VzcyBodXJ0cyB0cnVzdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHJlc3BvbnNlT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzMtcjEnLFxuICAgICAgICAgICAgdGV4dDogJ0VtZXJnZW5jeSBhY2Nlc3MgaXMgbm9uLW5lZ290aWFibGUuIFRoZSBmaXJlIGNoaWVmIHJldmlld2VkIHRoZSBsYW5lIHdpZHRoXHUyMDE0aXQga2VlcHMgYW4gMTEtZm9vdCB0cmF2ZWwgbGFuZSBwbHVzIG1vdW50YWJsZSBmbGV4LXBvc3RzIHNvIGFtYnVsYW5jZXMgcGFzcyBzbW9vdGhseS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFdmlkZW5jZS1iYXNlZCBhbmQgY2FsbWluZyEgRGlyZWN0IGZpcmUtY2hpZWYgcmV2aWV3IGJ1aWxkcyByZWFsIGNvbmZpZGVuY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzMtcjInLFxuICAgICAgICAgICAgdGV4dDogJ05vYm9keSBpcyB0cmFwcGluZyBhbWJ1bGFuY2VzLCBzdG9wIHNwcmVhZGluZyBmZWFyLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdBY2N1c2luZyBoaW0gb2YgXCJzcHJlYWRpbmcgZmVhclwiIHJhaXNlcyB0aGUgdGVtcGVyYXR1cmUuIFNoYXJlIHRoZSBlbmdpbmVlcmluZyBmYWN0cyEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnQW1idWxhbmNlcyBhbmQgaG9zcGl0YWwgd29ya2VycyBuZWVkIHJlbGlhYmxlLCB1bm9ic3RydWN0ZWQgbGFuZXMgZHVyaW5nIG1vcm5pbmcgc2hpZnRzLicsXG4gICAgICAgIGNhbG1SZXNwb25zZTpcbiAgICAgICAgICAnVGhlIGZpcmUgZGVwYXJ0bWVudCBzaWduZWQgb2ZmIG9uIHRoZSAxMS1mb290IHRyYXZlbCBsYW5lIGFuZCBzb2Z0IGZsZXgtcG9zdHMgc28gZW1lcmdlbmN5IHZlaGljbGVzIGNhbiBhbHdheXMgY2xlYXIgdHJhZmZpYyBzbW9vdGhseS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NC1jNCcsXG4gICAgICAgIGF1dGhvcjogJ1dpbnRlcldhbGtlcldhbmRhJyxcbiAgICAgICAgcm9sZTogJ1JldGlyZWQgVGVhY2hlcicsXG4gICAgICAgIGF2YXRhckluZGV4OiAyLFxuICAgICAgICBpbml0aWFsSGVhdGVkOiB0cnVlLFxuICAgICAgICB3YXZlSW5kZXg6IDEsXG4gICAgICAgIGhlYXREcmFpblBlclNlYzogMC41NSxcbiAgICAgICAgcmF3VGV4dDpcbiAgICAgICAgICAnV2hhdCBhIGpva2VcdTIwMTRub2JvZHkgYmlrZXMgd2hlbiBpdCByYWlucyBvciBzbm93cyEgV2h5IHJ1aW4gdGhlIHN0cmVldCBwZXJtYW5lbnRseSBmb3IgdGhyZWUgc3Vubnkgd2Vla3MgYSB5ZWFyPycsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzQtYScsXG4gICAgICAgICAgICB0ZXh0OiAnV2hhdCBhIGpva2VcdTIwMTRub2JvZHkgYmlrZXMgd2hlbiBpdCByYWlucyBvciBzbm93cyEgV2h5IHJ1aW4gdGhlIHN0cmVldCBwZXJtYW5lbnRseSBmb3IgdGhyZWUgc3Vubnkgd2Vla3MgYSB5ZWFyPycsXG4gICAgICAgICAgICBjbGlja2FibGU6IHRydWUsXG4gICAgICAgICAgICBpc1N0cmF3bWFuOiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0cmF3bWFuRXhwbGFuYXRpb246XG4gICAgICAgICAgJ1llcyEgQ2xhaW1pbmcgaXRcdTIwMTlzIFwicGVybWFuZW50XCIgYW5kIG9ubHkgdXNlZCBcInRocmVlIHdlZWtzIGEgeWVhclwiIGV4YWdnZXJhdGVzIGJvdGggdGhlIHdlYXRoZXIgYW5kIHRoZSA2LW1vbnRoIHRyaWFsLicsXG4gICAgICAgIHN0ZWVsbWFuT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzQtczEnLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSB3YW50IHN0cmVldCBpbnZlc3RtZW50cyB0byBiZSBnZW51aW5lbHkgdXNlZnVsIGFjcm9zcyB0aGUgc2Vhc29ucyBhbmQgcmV2ZXJzaWJsZSBpZiB1c2FnZSB0dXJucyBvdXQgdG8gYmUgbG93LicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaG91Z2h0ZnVsIFN0ZWVsbWFuISBBc2tpbmcgZm9yIHJlYWwtd29ybGQgZGF0YSBhbmQgcmV2ZXJzaWJpbGl0eSBpcyBzbWFydCBjaXZpYyB0aGlua2luZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jNC1zMicsXG4gICAgICAgICAgICB0ZXh0OiAnWW91IHRoaW5rIG5vYm9keSBzaG91bGQgZXhlcmNpc2Ugb3V0ZG9vcnMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnc3RyYXdtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0XHUyMDE5cyBhIFN0cmF3bWFuIGFib3V0IFdhbmRhLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM0LXMzJyxcbiAgICAgICAgICAgIHRleHQ6ICdQZW9wbGUgaGF2ZSByYWluY29hdHMsIHNvIHdlYXRoZXIgZG9lc25cdTIwMTl0IG1hdHRlci4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhhdCBicnVzaGVzIG9mZiBoZXIgcHJhY3RpY2FsIHF1ZXN0aW9uIGFib3V0IHllYXItcm91bmQgdmFsdWUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICByZXNwb25zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM0LXIxJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGF0XHUyMDE5cyB3aHkgdGhpcyBpcyBhIDYtbW9udGggcmV2ZXJzaWJsZSB0ZXN0IHVzaW5nIHBsYW50ZXJzISBUcmFmZmljIGNvdW50ZXJzIHdpbGwgbWVhc3VyZSByZWFsIHJpZGVyc2hpcCBpbiByYWluIGFuZCBzaGluZSBiZWZvcmUgYW55IHBlcm1hbmVudCB2b3RlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0dyZWF0ISBIaWdobGlnaHRpbmcgdGhlIHJldmVyc2libGUgcGlsb3QgYW5kIHJlYWwgbWV0cmljcyBhbnN3ZXJzIGhlciBjb25jZXJuIGRpcmVjdGx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM0LXIyJyxcbiAgICAgICAgICAgIHRleHQ6ICdBY3R1YWxseSBwbGVudHkgb2YgcGVvcGxlIGJpa2UgaW4gcmFpblx1MjAxNHlvdSBqdXN0IGRvblx1MjAxOXQgbm90aWNlIHRoZW0uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXQgZmVlbHMgYXJndW1lbnRhdGl2ZS4gUG9pbnQgdG8gdGhlIHJldmVyc2libGUgdHJpYWwgYW5kIHJlYWwgZGF0YSBpbnN0ZWFkIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdZb3Ugd2FudCB0byBiZSBzdXJlIGEgbWFqb3Igc3RyZWV0IGNoYW5nZSBnZXRzIHN0ZWFkeSB1c2VcdTIwMTRhbmQgaXNuXHUyMDE5dCBsb2NrZWQgaW4gcGVybWFuZW50bHkgaWYgaXQgZG9lc25cdTIwMTl0IHdvcmsuJyxcbiAgICAgICAgY2FsbVJlc3BvbnNlOlxuICAgICAgICAgICdUaGF0XHUyMDE5cyB3aHkgdGhlIGNpdHkgaXMgdXNpbmcgdGVtcG9yYXJ5IHBsYW50ZXJzIGZvciBhIDYtbW9udGggcGlsb3Qgd2l0aCByZWFsIHVzYWdlIGNvdW50ZXJzIGJlZm9yZSBuZWlnaGJvcnMgdm90ZSBvbiBrZWVwaW5nIGl0IScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Q0LWM1JyxcbiAgICAgICAgYXV0aG9yOiAnU2Nvb3RlckRldm9uJyxcbiAgICAgICAgcm9sZTogJzZ0aCBHcmFkZSBTdHVkZW50JyxcbiAgICAgICAgYXZhdGFySW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxIZWF0ZWQ6IHRydWUsXG4gICAgICAgIHdhdmVJbmRleDogMixcbiAgICAgICAgaGVhdERyYWluUGVyU2VjOiAwLjU1LFxuICAgICAgICByYXdUZXh0OlxuICAgICAgICAgICdPbGRlciBuZWlnaGJvcnMganVzdCBoYXRlIGFueXRoaW5nIG5ldyBhbmQgZnVuISBXZSBuZXZlciBnZXQgYXNrZWQgd2hhdCBoZWxwcyBraWRzIGdldCBhcm91bmQgc2FmZWx5LicsXG4gICAgICAgIHRva2VuczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzUtYScsXG4gICAgICAgICAgICB0ZXh0OiAnT2xkZXIgbmVpZ2hib3JzIGp1c3QgaGF0ZSBhbnl0aGluZyBuZXcgYW5kIGZ1biEnLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgaXNTdHJhd21hbjogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzUtYicsXG4gICAgICAgICAgICB0ZXh0OiAnV2UgbmV2ZXIgZ2V0IGFza2VkIHdoYXQgaGVscHMga2lkcyBnZXQgYXJvdW5kIHNhZmVseS4nLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXYW50aW5nIHlvdXRoIHZvaWNlcyBpbmNsdWRlZCBpbiB0b3duIHBsYW5uaW5nIGlzIHN1cGVyIGltcG9ydGFudCEgU3BvdCB0aGUgdW5mYWlyIHN0ZXJlb3R5cGUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdHJhd21hbkV4cGxhbmF0aW9uOlxuICAgICAgICAgICdHb29kIGV5ZSEgU2F5aW5nIG9sZGVyIG5laWdoYm9ycyBcImhhdGUgYW55dGhpbmcgbmV3IGFuZCBmdW5cIiBzdGVyZW90eXBlcyBhIHdob2xlIGdyb3VwIGluc3RlYWQgb2YgbGlzdGVuaW5nLicsXG4gICAgICAgIHN0ZWVsbWFuT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzUtczEnLFxuICAgICAgICAgICAgdGV4dDogJ1N0dWRlbnRzIHRyYXZlbCBNYXBsZSBTdHJlZXQgZXZlcnkgZGF5IGFuZCBkZXNlcnZlIGEgcmVhbCB2b2ljZSBpbiBtYWtpbmcgdGhlaXIgb3duIHJvdXRlIHRvIHNjaG9vbCBzYWZlci4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAga2luZDogJ3N0ZWVsbWFuJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQXdlc29tZSBTdGVlbG1hbiEgRWxldmF0aW5nIHlvdXRoIHZvaWNlcyB3aXRob3V0IHN0ZXJlb3R5cGluZyBvbGRlciBuZWlnaGJvcnMgdW5pdGVzIHRoZSB0aHJlYWQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzUtczInLFxuICAgICAgICAgICAgdGV4dDogJ1lvdSB0aGluayBraWRzIHNob3VsZCBtYWtlIGFsbCB0aGUgdHJhZmZpYyBsYXdzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAga2luZDogJ3N0cmF3bWFuJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhhdFx1MjAxOXMgYSBTdHJhd21hbiBleGFnZ2VyYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzUtczMnLFxuICAgICAgICAgICAgdGV4dDogJ0tpZHMgZG9uXHUyMDE5dCBwYXkgcHJvcGVydHkgdGF4ZXMgc28gbGV0IGFkdWx0cyBoYW5kbGUgaXQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Rpc21pc3NpbmcgeW91dGggcGVyc3BlY3RpdmVzIGh1cnRzIENvbW11bml0eSBUcnVzdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHJlc3BvbnNlT3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzUtcjEnLFxuICAgICAgICAgICAgdGV4dDogJ1N0dWRlbnQgcGVyc3BlY3RpdmVzIGFyZSBlc3NlbnRpYWwhIFdoYXQgaWYgbWlkZGxlLXNjaG9vbGVycyBhbmQgc2VuaW9yIHdhbGtlcnMgZG8gYSBqb2ludCBcIndhbGsgJiByb2xsIGF1ZGl0XCIgb2YgTWFwbGUgU3QuIG5leHQgU2F0dXJkYXk/JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnSW50ZXJnZW5lcmF0aW9uYWwgdGVhbXdvcmshIFRoYXRcdTIwMTlzIHBlYWsgZGlnaXRhbCBjaXRpemVuc2hpcC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jNS1yMicsXG4gICAgICAgICAgICB0ZXh0OiAnUmVzcGVjdCB5b3VyIGVsZGVycyBpbnN0ZWFkIG9mIGNvbXBsYWluaW5nIGFib3V0IHRoZW0uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1Njb2xkaW5nIHNodXRzIGtpZHMgZG93bi4gSW52aXRlIGNvbGxhYm9yYXRpb24gYWNyb3NzIGdlbmVyYXRpb25zIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RlZWxtYW5uZWRTdW1tYXJ5OlxuICAgICAgICAgICdLaWRzIHVzZSBNYXBsZSBTdHJlZXQgZXZlcnkgZGF5IGFuZCBkZXNlcnZlIGEgbWVhbmluZ2Z1bCBzZWF0IGF0IHRoZSB0YWJsZSB3aGVuIHBsYW5uaW5nIHNhZmVyIHJvdXRlcy4nLFxuICAgICAgICBjYWxtUmVzcG9uc2U6XG4gICAgICAgICAgJ1lvdXRoIGlucHV0IG1ha2VzIHN0cmVldHMgYmV0dGVyIGZvciBldmVyeW9uZVx1MjAxNHdvdWxkIHlvdSBqb2luIGEgU2F0dXJkYXkgXCJXYWxrICYgUm9sbCBBdWRpdFwiIGFsb25nc2lkZSBvbGRlciBuZWlnaGJvcnMgdG8gc3BvdCB0cmlja3kgY3Jvc3NpbmdzIHRvZ2V0aGVyPycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Q0LWM2JyxcbiAgICAgICAgYXV0aG9yOiAnSGFuZGljYXBBY2Nlc3NIYW5uYWgnLFxuICAgICAgICByb2xlOiAnTW9iaWxpdHkgQWR2b2NhdGUnLFxuICAgICAgICBhdmF0YXJJbmRleDogMyxcbiAgICAgICAgaW5pdGlhbEhlYXRlZDogdHJ1ZSxcbiAgICAgICAgd2F2ZUluZGV4OiAyLFxuICAgICAgICBoZWF0RHJhaW5QZXJTZWM6IDAuNTUsXG4gICAgICAgIHJhd1RleHQ6XG4gICAgICAgICAgJ1BsYW5uZXJzIGNvbXBsZXRlbHkgZXJhc2VkIGRpc2FibGVkIHJlc2lkZW50cyBmcm9tIHRoZSBtYXAhIElmIHlvdSBibG9jayBjdXJiIGRyb3Atb2ZmcywgaG93IGRvIHdoZWVsY2hhaXIgdmFucyByZWFjaCBNYWluIFN0cmVldD8nLFxuICAgICAgICB0b2tlbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM2LWEnLFxuICAgICAgICAgICAgdGV4dDogJ1BsYW5uZXJzIGNvbXBsZXRlbHkgZXJhc2VkIGRpc2FibGVkIHJlc2lkZW50cyBmcm9tIHRoZSBtYXAhJyxcbiAgICAgICAgICAgIGNsaWNrYWJsZTogdHJ1ZSxcbiAgICAgICAgICAgIGlzU3RyYXdtYW46IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM2LWInLFxuICAgICAgICAgICAgdGV4dDogJ0lmIHlvdSBibG9jayBjdXJiIGRyb3Atb2ZmcywgaG93IGRvIHdoZWVsY2hhaXIgdmFucyByZWFjaCBNYWluIFN0cmVldD8nLFxuICAgICAgICAgICAgY2xpY2thYmxlOiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXaGVlbGNoYWlyIHZhbiBjdXJiIGFjY2VzcyBpcyBhIHZpdGFsIHJlYWwtd29ybGQgcXVlc3Rpb24hIFNwb3QgdGhlIFwiY29tcGxldGVseSBlcmFzZWRcIiBleGFnZ2VyYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdHJhd21hbkV4cGxhbmF0aW9uOlxuICAgICAgICAgICdSaWdodCEgU2F5aW5nIHBsYW5uZXJzIFwiY29tcGxldGVseSBlcmFzZWRcIiByZXNpZGVudHMgYXNzdW1lcyBiYWQgaW50ZW50XHUyMDE0d2hpbGUgaGVyIGFjdHVhbCBxdWVzdGlvbiBhYm91dCB3aGVlbGNoYWlyIGN1cmIgZHJvcC1vZmZzIGlzIGNydWNpYWwuJyxcbiAgICAgICAgc3RlZWxtYW5PcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0NC1jNi1zMScsXG4gICAgICAgICAgICB0ZXh0OiAnQWNjZXNzaWJsZSBjdXJiIGRyb3Atb2ZmcyBmb3Igd2hlZWxjaGFpciB2YW5zIGFuZCBtb2JpbGl0eSBhaWRzIG11c3QgYmUgcHJvdGVjdGVkXHUyMDE0bm90IGJsb2NrZWRcdTIwMTRieSBhbnkgc3RyZWV0IHJlZGVzaWduLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBraW5kOiAnc3RlZWxtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFc3NlbnRpYWwgU3RlZWxtYW4hIEFjY2Vzc2liaWxpdHkgaXMgYSBjb3JuZXJzdG9uZSBvZiBhIGhlYWx0aHkgY29tbXVuaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM2LXMyJyxcbiAgICAgICAgICAgIHRleHQ6ICdZb3UgdGhpbmsgYmlrZSBsYW5lcyBhcmUgYWx3YXlzIGlsbGVnYWwuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBraW5kOiAnc3RyYXdtYW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0XHUyMDE5cyBhIFN0cmF3bWFuXHUyMDE0c2hlXHUyMDE5cyBhc2tpbmcgZm9yIHNhZmUgY3VyYiBhY2Nlc3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDQtYzYtczMnLFxuICAgICAgICAgICAgdGV4dDogJ01vc3QgcGVvcGxlIHdhbGsgb3IgYmlrZSBhbnl3YXksIHNvIGN1cmIgc3BhY2VzIGFyZSBtaW5vci4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQWNjZXNzaWJpbGl0eSBpcyBuZXZlciBtaW5vclx1MjAxNGFsd2F5cyBhZmZpcm0gaXQhJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICByZXNwb25zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM2LXIxJyxcbiAgICAgICAgICAgIHRleHQ6ICdaZXJvIGhhbmRpY2FwIHNwb3RzIGFyZSByZW1vdmVkLCBhbmQgdGhlIHBpbG90IGluY2x1ZGVzIGZsdXNoIEFEQSByYW1wIGN1dG91dHMgYXQgZXZlcnkgYmxvY2suIFdvdWxkIHlvdSB0ZXN0IHRoZSBjdXJiIHJhbXAgc3BhY2luZyB3aXRoIG91ciBkZXNpZ24gdGVhbSBiZWZvcmUgcGFpbnQgZ29lcyBkb3duPycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0dvbGQtc3RhbmRhcmQgY2l2aWMgbW9kZXJhdGlvbjogZmFjdHMgKyBpbmNsdXNpb24gKyByZWFsIHBhcnRuZXJzaGlwIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Q0LWM2LXIyJyxcbiAgICAgICAgICAgIHRleHQ6ICdDYWxtIGRvd24sIG9idmlvdXNseSB0aGUgY2l0eSBmb2xsb3dzIEFEQSBydWxlcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQnJ1c2hpbmcgb2ZmIGFjY2Vzc2liaWxpdHkgcXVlc3Rpb25zIHVuZGVybWluZXMgdHJ1c3QuIEludml0ZSByZWFsIHJldmlldyEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0ZWVsbWFubmVkU3VtbWFyeTpcbiAgICAgICAgICAnU2FmZSwgdW5vYnN0cnVjdGVkIGN1cmIgZHJvcC1vZmZzIGZvciB3aGVlbGNoYWlyIHZhbnMgYW5kIG1vYmlsaXR5IGFpZHMgbXVzdCBiZSBndWFyYW50ZWVkIG9uIE1hcGxlIFN0cmVldC4nLFxuICAgICAgICBjYWxtUmVzcG9uc2U6XG4gICAgICAgICAgJ1plcm8gaGFuZGljYXAgc3BhY2VzIGFyZSByZW1vdmVkLCBhbmQgZmx1c2ggQURBIGN1cmIgY3V0b3V0cyBhcmUgYnVpbHQgaW50byBldmVyeSBibG9ja1x1MjAxNHdvdWxkIHlvdSBqb2luIG91ciBwcmUtbGF1bmNoIGN1cmIgY2hlY2sgdG8gdmVyaWZ5IGV2ZXJ5IHJhbXA/JyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEFtYmllbnRDYW52YXMgfSBmcm9tICcuL2NhbnZhc0JnJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ09OQ0VQVF9XSVpBUkRTLCBGT1JVTV9USFJFQURTLCBHTE9TU0FSWV9FTlRSSUVTIH0gZnJvbSAnLi9kYXRhL3RocmVhZHMnO1xuaW1wb3J0IHtcbiAgQ29tbWVudERhdGEsXG4gIENvbW1lbnRSdW50aW1lU3RhdGUsXG4gIENvbmNlcHRXaXphcmREYXRhLFxuICBDb250ZXh0UGluRGF0YSxcbiAgRm9ydW1UaHJlYWQsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTYXZlZFByb2dyZXNzLFxuICBXb3JrYmVuY2hTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ3N0ZWVsbWFuX3N0ZXdhcmRfcHJvZ3Jlc3NfdjEnO1xuXG5jb25zdCBERUZBVUxUX1BST0dSRVNTOiBTYXZlZFByb2dyZXNzID0ge1xuICBjb21wbGV0ZWRUaHJlYWRJZHM6IFtdLFxuICBlYXJuZWRCYWRnZXM6IFtdLFxuICBoaWdoU2NvcmU6IDAsXG59O1xuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpXG4gICAgLnJlcGxhY2UoLycvZywgJyYjMzk7Jyk7XG59XG5cbmNsYXNzIFN0ZWVsbWFuU3Rld2FyZEdhbWUge1xuICBwcml2YXRlIGFwcEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhbWJpZW50OiBBbWJpZW50Q2FudmFzO1xuICBwcml2YXRlIHNvdW5kOiBTb3VuZENvbnRyb2xsZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIGxldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSB0cnVzdCA9IDYwO1xuICBwcml2YXRlIGNhbG1Ub25lID0gNTU7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjb21tZW50U3RhdGVzOiBNYXA8c3RyaW5nLCBDb21tZW50UnVudGltZVN0YXRlPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBkZXBsb3llZFBpbklkczogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG4gIHByaXZhdGUgY3VycmVudFdhdmUgPSAwO1xuICBwcml2YXRlIG1heFdhdmVJblRocmVhZCA9IDA7XG4gIHByaXZhdGUgd2F2ZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBtaXN0YWtlc0luVGhyZWFkID0gMDtcblxuICBwcml2YXRlIHdvcmtiZW5jaDogV29ya2JlbmNoU3RhdGUgPSB7XG4gICAgY29tbWVudElkOiBudWxsLFxuICAgIHN0ZXA6IDEsXG4gICAgZmVlZGJhY2tUZXh0OiBudWxsLFxuICAgIGZlZWRiYWNrVG9uZTogJ2luZm8nLFxuICAgIHdyb25nVG9rZW5JZDogbnVsbCxcbiAgICB3cm9uZ09wdGlvbklkOiBudWxsLFxuICAgIHNlbGVjdGVkU3RlZWxtYW5UZXh0OiBudWxsLFxuICB9O1xuXG4gIHByaXZhdGUgYWN0aXZlV2l6YXJkOiBDb25jZXB0V2l6YXJkRGF0YSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlZW5XaXphcmRzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHJpdmF0ZSBnbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b2FzdHM6IHsgaWQ6IG51bWJlcjsgdGV4dDogc3RyaW5nOyBraW5kOiAnbm9ybWFsJyB8ICd3YXZlJyB9W10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0VG9hc3RJZCA9IDE7XG5cbiAgcHJpdmF0ZSBwcm9ncmVzczogU2F2ZWRQcm9ncmVzcyA9IHsgLi4uREVGQVVMVF9QUk9HUkVTUyB9O1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcbiAgcHJpdmF0ZSB1aVRpY2tBY2N1bXVsYXRvciA9IDA7XG4gIHByaXZhdGUgY29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGFwcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAnKTtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmctY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICAgIGlmICghYXBwIHx8ICFjYW52YXMpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjYXBwIG9yICNiZy1jYW52YXMgcm9vdCBlbGVtZW50cycpO1xuICAgIH1cblxuICAgIHRoaXMuYXBwRWwgPSBhcHA7XG4gICAgdGhpcy5hbWJpZW50ID0gbmV3IEFtYmllbnRDYW52YXMoY2FudmFzKTtcbiAgICB0aGlzLnNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuICAgIHRoaXMuY29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcblxuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmJpbmRHbG9iYWxJbnB1dHMoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVByb2dyZXNzKCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlUHJvZ3Jlc3MoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNUT1JBR0VfS0VZLCBERUZBVUxUX1BST0dSRVNTKTtcbiAgICAgIGlmIChzYXZlZCAmJiBBcnJheS5pc0FycmF5KHNhdmVkLmVhcm5lZEJhZGdlcykpIHtcbiAgICAgICAgdGhpcy5wcm9ncmVzcyA9IHtcbiAgICAgICAgICBjb21wbGV0ZWRUaHJlYWRJZHM6IHNhdmVkLmNvbXBsZXRlZFRocmVhZElkcyA/PyBbXSxcbiAgICAgICAgICBlYXJuZWRCYWRnZXM6IHNhdmVkLmVhcm5lZEJhZGdlcyA/PyBbXSxcbiAgICAgICAgICBoaWdoU2NvcmU6IHR5cGVvZiBzYXZlZC5oaWdoU2NvcmUgPT09ICdudW1iZXInID8gc2F2ZWQuaGlnaFNjb3JlIDogMCxcbiAgICAgICAgfTtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCBiYWNrIHRvIGRlZmF1bHQgcHJvZ3Jlc3Mgc2lsZW50bHlcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RQcm9ncmVzcygpOiB2b2lkIHtcbiAgICB2b2lkIHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgdGhpcy5wcm9ncmVzcykuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgY3VycmVudFRocmVhZCgpOiBGb3J1bVRocmVhZCB7XG4gICAgcmV0dXJuIEZPUlVNX1RIUkVBRFNbdGhpcy5sZXZlbEluZGV4XSA/PyBGT1JVTV9USFJFQURTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBpc01vZGFsQmxvY2tpbmdTaW0oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMucGF1c2VkIHx8IHRoaXMuZ2xvc3NhcnlPcGVuIHx8IHRoaXMuYWN0aXZlV2l6YXJkICE9PSBudWxsIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZyc7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICAgICAgY29uc3QgaGVhdGVkQ29tbWVudHMgPSBzZWxmLmN1cnJlbnRUaHJlYWQuY29tbWVudHMuZmlsdGVyKChjKSA9PiAhYy5pc09wZW5pbmdQb3N0KTtcbiAgICAgICAgY29uc3QgcmVzb2x2ZWRDb3VudCA9IGhlYXRlZENvbW1lbnRzLmZpbHRlcihcbiAgICAgICAgICAoYykgPT4gc2VsZi5jb21tZW50U3RhdGVzLmdldChjLmlkKT8uc3RhdHVzID09PSAnc3RlZWxtYW5uZWQnXG4gICAgICAgICkubGVuZ3RoO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbChzZWxmLnRydXN0IC8gMzQpKSxcbiAgICAgICAgICB0cnVzdDogTWF0aC5yb3VuZChzZWxmLnRydXN0KSxcbiAgICAgICAgICBjYWxtVG9uZTogTWF0aC5yb3VuZChzZWxmLmNhbG1Ub25lKSxcbiAgICAgICAgICBsZXZlbEluZGV4OiBzZWxmLmxldmVsSW5kZXgsXG4gICAgICAgICAgcmVzb2x2ZWRDb3VudCxcbiAgICAgICAgICB0b3RhbEhlYXRlZDogaGVhdGVkQ29tbWVudHMubGVuZ3RoLFxuICAgICAgICAgIGJhZGdlczogWy4uLnNlbGYucHJvZ3Jlc3MuZWFybmVkQmFkZ2VzXSxcbiAgICAgICAgICBwYXVzZWQ6IHNlbGYuaXNNb2RhbEJsb2NraW5nU2ltKCksXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICBzZWxlY3RlZENvbW1lbnRJZDogc2VsZi53b3JrYmVuY2guY29tbWVudElkLFxuICAgICAgICAgICAgd29ya2JlbmNoU3RlcDogc2VsZi53b3JrYmVuY2guc3RlcCxcbiAgICAgICAgICAgIHBpbnNEZXBsb3llZDogc2VsZi5kZXBsb3llZFBpbklkcy5zaXplLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgICAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgICAgIHdoaWxlIChyZW1haW5pbmcgPiAwLjAwMDEpIHtcbiAgICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgICAgICB9XG4gICAgICAgIHNlbGYudXBkYXRlTGl2ZUh1ZERvbSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCk6IHZvaWQge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TGV2ZWwoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oRk9SVU1fVEhSRUFEUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgICAgICBzZWxmLnN0YXJ0TGV2ZWwoY2xhbXBlZCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kR2xvYmFsSW5wdXRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKHRoaXMuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlV2l6YXJkKSB7XG4gICAgICAgICAgdGhpcy5kaXNtaXNzV2l6YXJkKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLndvcmtiZW5jaC5jb21tZW50SWQpIHtcbiAgICAgICAgICB0aGlzLndvcmtiZW5jaC5jb21tZW50SWQgPSBudWxsO1xuICAgICAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmlzTW9kYWxCbG9ja2luZ1NpbSgpKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnZCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jeWNsZUhlYXRlZENvbW1lbnQoMSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ3cnIHx8IGUua2V5ID09PSAnYScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jeWNsZUhlYXRlZENvbW1lbnQoLTEpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAoKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpICYmICF0aGlzLndvcmtiZW5jaC5jb21tZW50SWQpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jeWNsZUhlYXRlZENvbW1lbnQoMSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHRoaXMud29ya2JlbmNoLmNvbW1lbnRJZCkge1xuICAgICAgICAgIGNvbnN0IGlkeCA9IFsnMScsICcyJywgJzMnXS5pbmRleE9mKGUua2V5KTtcbiAgICAgICAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgICAgICAgIGNvbnN0IGNvbW1lbnQgPSB0aGlzLmZpbmRDb21tZW50KHRoaXMud29ya2JlbmNoLmNvbW1lbnRJZCk7XG4gICAgICAgICAgICBpZiAoIWNvbW1lbnQpIHJldHVybjtcbiAgICAgICAgICAgIGlmICh0aGlzLndvcmtiZW5jaC5zdGVwID09PSAyICYmIGNvbW1lbnQuc3RlZWxtYW5PcHRpb25zPy5baWR4XSkge1xuICAgICAgICAgICAgICB0aGlzLmhhbmRsZVN0ZWVsbWFuQ2hvaWNlKGNvbW1lbnQsIGNvbW1lbnQuc3RlZWxtYW5PcHRpb25zW2lkeF0uaWQpO1xuICAgICAgICAgICAgfSBlbHNlIGlmICh0aGlzLndvcmtiZW5jaC5zdGVwID09PSAzICYmIGNvbW1lbnQucmVzcG9uc2VPcHRpb25zPy5baWR4XSkge1xuICAgICAgICAgICAgICB0aGlzLmhhbmRsZVJlc3BvbnNlQ2hvaWNlKGNvbW1lbnQsIGNvbW1lbnQucmVzcG9uc2VPcHRpb25zW2lkeF0uaWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjeWNsZUhlYXRlZENvbW1lbnQoZGlyOiAxIHwgLTEpOiB2b2lkIHtcbiAgICBjb25zdCBoZWF0ZWQgPSB0aGlzLmN1cnJlbnRUaHJlYWQuY29tbWVudHMuZmlsdGVyKChjKSA9PiB7XG4gICAgICBjb25zdCBydCA9IHRoaXMuY29tbWVudFN0YXRlcy5nZXQoYy5pZCk7XG4gICAgICByZXR1cm4gcnQgJiYgcnQudmlzaWJsZSAmJiBydC5zdGF0dXMgPT09ICdoZWF0ZWQnO1xuICAgIH0pO1xuICAgIGlmIChoZWF0ZWQubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLndvcmtiZW5jaC5jb21tZW50SWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0Q29tbWVudChoZWF0ZWRbMF0uaWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBjdXJJZHggPSBoZWF0ZWQuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSB0aGlzLndvcmtiZW5jaC5jb21tZW50SWQpO1xuICAgIGNvbnN0IG5leHRJZHggPSAoY3VySWR4ICsgZGlyICsgaGVhdGVkLmxlbmd0aCkgJSBoZWF0ZWQubGVuZ3RoO1xuICAgIHRoaXMuc2VsZWN0Q29tbWVudChoZWF0ZWRbbmV4dElkeF0uaWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0VGltZXN0YW1wID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgcmF3RHQgPSAobm93IC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDA7XG4gICAgICB0aGlzLmxhc3RUaW1lc3RhbXAgPSBub3c7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgcmF3RHQpKTtcblxuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB0aGlzLmFtYmllbnQucmVuZGVyKCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW1iaWVudC5zZXRDYWxtVG9uZSh0aGlzLmNhbG1Ub25lKTtcbiAgICB0aGlzLmFtYmllbnQudXBkYXRlKGR0KTtcblxuICAgIGlmICh0aGlzLmlzTW9kYWxCbG9ja2luZ1NpbSgpKSByZXR1cm47XG5cbiAgICBjb25zdCB0aHJlYWQgPSB0aGlzLmN1cnJlbnRUaHJlYWQ7XG5cbiAgICAvLyBDb29saW5nIG11bHRpcGxpZXIgZnJvbSBkZXBsb3llZCBDb250ZXh0IFBpbnNcbiAgICBsZXQgY29vbEZhY3RvciA9IDEuMDtcbiAgICBmb3IgKGNvbnN0IHBpbiBvZiB0aHJlYWQucGlucykge1xuICAgICAgaWYgKHRoaXMuZGVwbG95ZWRQaW5JZHMuaGFzKHBpbi5pZCkpIHtcbiAgICAgICAgY29vbEZhY3RvciA9IE1hdGgubWF4KDAuMjUsIGNvb2xGYWN0b3IgLSBwaW4uY29vbEJvbnVzKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgdW5yZXNvbHZlZCBoZWF0ZWQgY29tbWVudHMgZHJhaW4gQ29tbXVuaXR5IFRydXN0IGdlbnRseSBvbiBsZXZlbHMgMitcbiAgICBsZXQgYWN0aXZlSGVhdGVkQ291bnQgPSAwO1xuICAgIGxldCB0b3RhbERyYWluID0gMDtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhyZWFkLmNvbW1lbnRzKSB7XG4gICAgICBjb25zdCBydCA9IHRoaXMuY29tbWVudFN0YXRlcy5nZXQoYy5pZCk7XG4gICAgICBpZiAocnQgJiYgcnQudmlzaWJsZSAmJiBydC5zdGF0dXMgPT09ICdoZWF0ZWQnKSB7XG4gICAgICAgIGFjdGl2ZUhlYXRlZENvdW50Kys7XG4gICAgICAgIHRvdGFsRHJhaW4gKz0gKGMuaGVhdERyYWluUGVyU2VjID8/IDApICogY29vbEZhY3RvcjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodG90YWxEcmFpbiA+IDApIHtcbiAgICAgIHRoaXMudHJ1c3QgPSBNYXRoLm1heCgwLCB0aGlzLnRydXN0IC0gdG90YWxEcmFpbiAqIGR0KTtcbiAgICAgIGlmICh0aGlzLnRydXN0IDw9IDApIHtcbiAgICAgICAgdGhpcy50cnVzdCA9IDA7XG4gICAgICAgIHRoaXMuY2FsbVRvbmUgPSAxMDtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlFc2NhbGF0aW9uQWxlcnQoKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEVzY2FsYXRpb24gV2F2ZSBjb3VudGRvd24gKHNsb3dlciB3aGVuIGNvb2xlZCBieSBwaW5zKVxuICAgIGlmICh0aHJlYWQud2F2ZUludGVydmFsU2VjID4gMCAmJiB0aGlzLmN1cnJlbnRXYXZlIDwgdGhpcy5tYXhXYXZlSW5UaHJlYWQpIHtcbiAgICAgIGNvbnN0IHdhdmVSYXRlID0gTWF0aC5tYXgoMC41NSwgY29vbEZhY3Rvcik7XG4gICAgICB0aGlzLndhdmVUaW1lciAtPSBkdCAqIHdhdmVSYXRlO1xuICAgICAgaWYgKHRoaXMud2F2ZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyTmV4dFdhdmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTbW9vdGhseSBhcHByb2FjaCB0YXJnZXQgY2FsbVRvbmUgYmFzZWQgb24gcmVzb2x2ZWQgcmF0aW8gKyB0cnVzdFxuICAgIGNvbnN0IHRhcmdldENhbG0gPSB0aGlzLmNvbXB1dGVUYXJnZXRDYWxtVG9uZShhY3RpdmVIZWF0ZWRDb3VudCk7XG4gICAgdGhpcy5jYWxtVG9uZSArPSAodGFyZ2V0Q2FsbSAtIHRoaXMuY2FsbVRvbmUpICogTWF0aC5taW4oMSwgZHQgKiAyLjUpO1xuXG4gICAgdGhpcy51aVRpY2tBY2N1bXVsYXRvciArPSBkdDtcbiAgICBpZiAodGhpcy51aVRpY2tBY2N1bXVsYXRvciA+PSAwLjIpIHtcbiAgICAgIHRoaXMudWlUaWNrQWNjdW11bGF0b3IgPSAwO1xuICAgICAgdGhpcy51cGRhdGVMaXZlSHVkRG9tKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlVGFyZ2V0Q2FsbVRvbmUoYWN0aXZlSGVhdGVkQ291bnQ6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgaGVhdGVkVG90YWwgPSB0aGlzLmN1cnJlbnRUaHJlYWQuY29tbWVudHMuZmlsdGVyKChjKSA9PiAhYy5pc09wZW5pbmdQb3N0KS5sZW5ndGg7XG4gICAgY29uc3QgcmVzb2x2ZWQgPSB0aGlzLmN1cnJlbnRUaHJlYWQuY29tbWVudHMuZmlsdGVyKFxuICAgICAgKGMpID0+ICFjLmlzT3BlbmluZ1Bvc3QgJiYgdGhpcy5jb21tZW50U3RhdGVzLmdldChjLmlkKT8uc3RhdHVzID09PSAnc3RlZWxtYW5uZWQnXG4gICAgKS5sZW5ndGg7XG4gICAgY29uc3QgcmF0aW8gPSBoZWF0ZWRUb3RhbCA+IDAgPyByZXNvbHZlZCAvIGhlYXRlZFRvdGFsIDogMTtcbiAgICBjb25zdCBwaW5Cb251cyA9IHRoaXMuZGVwbG95ZWRQaW5JZHMuc2l6ZSAqIDc7XG4gICAgY29uc3QgaGVhdFBlbmFsdHkgPSBhY3RpdmVIZWF0ZWRDb3VudCAqIDQ7XG4gICAgcmV0dXJuIE1hdGgubWF4KDEyLCBNYXRoLm1pbigxMDAsIDMyICsgcmF0aW8gKiA1NiArIHBpbkJvbnVzIC0gaGVhdFBlbmFsdHkpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGl2ZUh1ZERvbSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHRydXN0VmFsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRydXN0LXZhbCcpO1xuICAgIGNvbnN0IHRydXN0RmlsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10cnVzdC1maWxsJyk7XG4gICAgY29uc3QgdGhlcm1vTmVlZGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRoZXJtby1uZWVkbGUnKTtcbiAgICBjb25zdCB0aGVybW9MYWJlbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aGVybW8tbGFiZWwnKTtcbiAgICBjb25zdCB3YXZlQ2hpcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13YXZlLWNoaXAnKTtcblxuICAgIGNvbnN0IHJvdW5kZWRUcnVzdCA9IE1hdGgucm91bmQodGhpcy50cnVzdCk7XG4gICAgaWYgKHRydXN0VmFsRWwpIHRydXN0VmFsRWwudGV4dENvbnRlbnQgPSBgJHtyb3VuZGVkVHJ1c3R9JWA7XG4gICAgaWYgKHRydXN0RmlsbEVsKSB7XG4gICAgICB0cnVzdEZpbGxFbC5zdHlsZS53aWR0aCA9IGAke3JvdW5kZWRUcnVzdH0lYDtcbiAgICAgIHRydXN0RmlsbEVsLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm4nLCByb3VuZGVkVHJ1c3QgPCAzOCk7XG4gICAgfVxuXG4gICAgY29uc3QgdG9uZSA9IE1hdGgucm91bmQodGhpcy5jYWxtVG9uZSk7XG4gICAgaWYgKHRoZXJtb05lZWRsZUVsKSB7XG4gICAgICB0aGVybW9OZWVkbGVFbC5zdHlsZS5sZWZ0ID0gYCR7dG9uZX0lYDtcbiAgICB9XG4gICAgaWYgKHRoZXJtb0xhYmVsRWwpIHtcbiAgICAgIHRoZXJtb0xhYmVsRWwudGV4dENvbnRlbnQgPSB0aGlzLmdldENhbG1MYWJlbCh0b25lKTtcbiAgICAgIHRoZXJtb0xhYmVsRWwuc3R5bGUuY29sb3IgPSB0b25lID49IDcyID8gJyMyZjZhM2MnIDogdG9uZSA+PSA0NSA/ICcjOWU1ZDEwJyA6ICcjYjczYjFkJztcbiAgICB9XG5cbiAgICBpZiAod2F2ZUNoaXBFbCAmJiB0aGlzLmN1cnJlbnRUaHJlYWQud2F2ZUludGVydmFsU2VjID4gMCAmJiB0aGlzLmN1cnJlbnRXYXZlIDwgdGhpcy5tYXhXYXZlSW5UaHJlYWQpIHtcbiAgICAgIHdhdmVDaGlwRWwudGV4dENvbnRlbnQgPSBgV2F2ZSBpbiAke01hdGgubWF4KDEsIE1hdGguY2VpbCh0aGlzLndhdmVUaW1lcikpfXNgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FsbUxhYmVsKHRvbmU6IG51bWJlcik6IHN0cmluZyB7XG4gICAgaWYgKHRvbmUgPj0gNzgpIHJldHVybiAnQ29uc3RydWN0aXZlJztcbiAgICBpZiAodG9uZSA+PSA1NikgcmV0dXJuICdDYWxtJztcbiAgICBpZiAodG9uZSA+PSAzNikgcmV0dXJuICdXYXJtJztcbiAgICByZXR1cm4gJ0hlYXRlZCc7XG4gIH1cblxuICBwcml2YXRlIGZpbmRDb21tZW50KGlkOiBzdHJpbmcgfCBudWxsKTogQ29tbWVudERhdGEgfCB1bmRlZmluZWQge1xuICAgIGlmICghaWQpIHJldHVybiB1bmRlZmluZWQ7XG4gICAgcmV0dXJuIHRoaXMuY3VycmVudFRocmVhZC5jb21tZW50cy5maW5kKChjKSA9PiBjLmlkID09PSBpZCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRMZXZlbChpbmRleDogbnVtYmVyLCBzaG93V2l6YXJkID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEZPUlVNX1RIUkVBRFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICBjb25zdCB0aHJlYWQgPSB0aGlzLmN1cnJlbnRUaHJlYWQ7XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRydXN0ID0gdGhyZWFkLnN0YXJ0aW5nVHJ1c3Q7XG4gICAgdGhpcy5jYWxtVG9uZSA9IDM0O1xuICAgIHRoaXMuY3VycmVudFdhdmUgPSAwO1xuICAgIHRoaXMubWF4V2F2ZUluVGhyZWFkID0gdGhyZWFkLmNvbW1lbnRzLnJlZHVjZSgoYWNjLCBjKSA9PiBNYXRoLm1heChhY2MsIGMud2F2ZUluZGV4ID8/IDApLCAwKTtcbiAgICB0aGlzLndhdmVUaW1lciA9IHRocmVhZC53YXZlSW50ZXJ2YWxTZWM7XG4gICAgdGhpcy5kZXBsb3llZFBpbklkcy5jbGVhcigpO1xuICAgIHRoaXMubWlzdGFrZXNJblRocmVhZCA9IDA7XG4gICAgdGhpcy53b3JrYmVuY2ggPSB7XG4gICAgICBjb21tZW50SWQ6IG51bGwsXG4gICAgICBzdGVwOiAxLFxuICAgICAgZmVlZGJhY2tUZXh0OiBudWxsLFxuICAgICAgZmVlZGJhY2tUb25lOiAnaW5mbycsXG4gICAgICB3cm9uZ1Rva2VuSWQ6IG51bGwsXG4gICAgICB3cm9uZ09wdGlvbklkOiBudWxsLFxuICAgICAgc2VsZWN0ZWRTdGVlbG1hblRleHQ6IG51bGwsXG4gICAgfTtcblxuICAgIHRoaXMuY29tbWVudFN0YXRlcy5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aHJlYWQuY29tbWVudHMpIHtcbiAgICAgIGNvbnN0IHdhdmVJZHggPSBjLndhdmVJbmRleCA/PyAwO1xuICAgICAgdGhpcy5jb21tZW50U3RhdGVzLnNldChjLmlkLCB7XG4gICAgICAgIGlkOiBjLmlkLFxuICAgICAgICB2aXNpYmxlOiBjLmlzT3BlbmluZ1Bvc3QgfHwgd2F2ZUlkeCA9PT0gMCxcbiAgICAgICAgc3RhdHVzOiBjLmlzT3BlbmluZ1Bvc3QgPyAnbmV1dHJhbCcgOiAnaGVhdGVkJyxcbiAgICAgICAganVzdFRyYW5zZm9ybWVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmIChcbiAgICAgIHNob3dXaXphcmQgJiZcbiAgICAgICF0aHJlYWQuaXNUdXRvcmlhbCAmJlxuICAgICAgdGhyZWFkLmludHJvV2l6YXJkSWQgJiZcbiAgICAgICF0aGlzLnNlZW5XaXphcmRzLmhhcyh0aHJlYWQuaW50cm9XaXphcmRJZClcbiAgICApIHtcbiAgICAgIHRoaXMuYWN0aXZlV2l6YXJkID0gQ09OQ0VQVF9XSVpBUkRTW3RocmVhZC5pbnRyb1dpemFyZElkXSA/PyBudWxsO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFjdGl2ZVdpemFyZCA9IG51bGw7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGlzbWlzc1dpemFyZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVXaXphcmQpIHtcbiAgICAgIHRoaXMuc2VlbldpemFyZHMuYWRkKHRoaXMuYWN0aXZlV2l6YXJkLmlkKTtcbiAgICAgIHRoaXMuYWN0aXZlV2l6YXJkID0gbnVsbDtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyTmV4dFdhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50V2F2ZSsrO1xuICAgIGNvbnN0IHRocmVhZCA9IHRoaXMuY3VycmVudFRocmVhZDtcbiAgICBsZXQgbmV3bHlBZGRlZCA9IDA7XG4gICAgZm9yIChjb25zdCBjIG9mIHRocmVhZC5jb21tZW50cykge1xuICAgICAgaWYgKChjLndhdmVJbmRleCA/PyAwKSA9PT0gdGhpcy5jdXJyZW50V2F2ZSkge1xuICAgICAgICBjb25zdCBydCA9IHRoaXMuY29tbWVudFN0YXRlcy5nZXQoYy5pZCk7XG4gICAgICAgIGlmIChydCAmJiAhcnQudmlzaWJsZSkge1xuICAgICAgICAgIHJ0LnZpc2libGUgPSB0cnVlO1xuICAgICAgICAgIG5ld2x5QWRkZWQrKztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLndhdmVUaW1lciA9IHRocmVhZC53YXZlSW50ZXJ2YWxTZWM7XG4gICAgaWYgKG5ld2x5QWRkZWQgPiAwKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlFc2NhbGF0aW9uQWxlcnQoKTtcbiAgICAgIHRoaXMuYW1iaWVudC50cmlnZ2VyV2F2ZVB1bHNlKCk7XG4gICAgICB0aGlzLnB1c2hUb2FzdChcbiAgICAgICAgYEVzY2FsYXRpb24gV2F2ZSEgJHtuZXdseUFkZGVkfSBuZXcgaGVhdGVkICR7bmV3bHlBZGRlZCA9PT0gMSA/ICdyZXBseScgOiAncmVwbGllcyd9IGpvaW5lZCB0aGUgdGhyZWFkLmAsXG4gICAgICAgICd3YXZlJ1xuICAgICAgKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RDb21tZW50KGNvbW1lbnRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcnQgPSB0aGlzLmNvbW1lbnRTdGF0ZXMuZ2V0KGNvbW1lbnRJZCk7XG4gICAgaWYgKCFydCB8fCBydC5zdGF0dXMgIT09ICdoZWF0ZWQnKSByZXR1cm47XG5cbiAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy53b3JrYmVuY2ggPSB7XG4gICAgICBjb21tZW50SWQsXG4gICAgICBzdGVwOiAxLFxuICAgICAgZmVlZGJhY2tUZXh0OiB0aGlzLmN1cnJlbnRUaHJlYWQuaXNUdXRvcmlhbCAmJiBjb21tZW50SWQgPT09ICd0MS1jMSdcbiAgICAgICAgPyAnVGFwIHRoZSBoaWdobGlnaHRlZCBTdHJhd21hbiBwaHJhc2UgdGhhdCB0d2lzdHMgdGhlIG90aGVyIHNpZGVcdTIwMTlzIG1vdGl2ZSEnXG4gICAgICAgIDogJ1RhcCB0aGUgcGhyYXNlIGluIHRoaXMgY29tbWVudCB0aGF0IGV4YWdnZXJhdGVzIG9yIGF0dGFja3MgYSBTdHJhd21hbi4nLFxuICAgICAgZmVlZGJhY2tUb25lOiAnaW5mbycsXG4gICAgICB3cm9uZ1Rva2VuSWQ6IG51bGwsXG4gICAgICB3cm9uZ09wdGlvbklkOiBudWxsLFxuICAgICAgc2VsZWN0ZWRTdGVlbG1hblRleHQ6IG51bGwsXG4gICAgfTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUb2tlbkNsaWNrKGNvbW1lbnQ6IENvbW1lbnREYXRhLCB0b2tlbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0b2tlbiA9IGNvbW1lbnQudG9rZW5zPy5maW5kKCh0KSA9PiB0LmlkID09PSB0b2tlbklkKTtcbiAgICBpZiAoIXRva2VuIHx8ICF0b2tlbi5jbGlja2FibGUpIHJldHVybjtcblxuICAgIGlmICh0b2tlbi5pc1N0cmF3bWFuKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlIaWdobGlnaHRDaGltZSgpO1xuICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICAgIHRoaXMud29ya2JlbmNoLnN0ZXAgPSAyO1xuICAgICAgdGhpcy53b3JrYmVuY2gud3JvbmdUb2tlbklkID0gbnVsbDtcbiAgICAgIHRoaXMud29ya2JlbmNoLmZlZWRiYWNrVGV4dCA9XG4gICAgICAgIGNvbW1lbnQuc3RyYXdtYW5FeHBsYW5hdGlvbiA/PyAnR3JlYXQgY2F0Y2ghIFlvdSBzcG90dGVkIHRoZSBTdHJhd21hbiBwaHJhc2UuJztcbiAgICAgIHRoaXMud29ya2JlbmNoLmZlZWRiYWNrVG9uZSA9ICdnb29kJztcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlXcm9uZ051ZGdlKCk7XG4gICAgICB0aGlzLm1pc3Rha2VzSW5UaHJlYWQrKztcbiAgICAgIHRoaXMud29ya2JlbmNoLndyb25nVG9rZW5JZCA9IHRva2VuSWQ7XG4gICAgICB0aGlzLndvcmtiZW5jaC5mZWVkYmFja1RleHQgPVxuICAgICAgICB0b2tlbi5mZWVkYmFjayA/PyAnVGhhdCBwYXJ0IGlzIGFjdHVhbGx5IG5ldXRyYWwgb3IgYSByZWFsIGNvbmNlcm4uIExvb2sgZm9yIHRoZSB1bmZhaXIgZXhhZ2dlcmF0aW9uISc7XG4gICAgICB0aGlzLndvcmtiZW5jaC5mZWVkYmFja1RvbmUgPSAnbnVkZ2UnO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTdGVlbG1hbkNob2ljZShjb21tZW50OiBDb21tZW50RGF0YSwgb3B0aW9uSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IG9wdCA9IGNvbW1lbnQuc3RlZWxtYW5PcHRpb25zPy5maW5kKChvKSA9PiBvLmlkID09PSBvcHRpb25JZCk7XG4gICAgaWYgKCFvcHQpIHJldHVybjtcblxuICAgIGlmIChvcHQuaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlIaWdobGlnaHRDaGltZSgpO1xuICAgICAgdGhpcy5zY29yZSArPSA1NTtcbiAgICAgIHRoaXMud29ya2JlbmNoLnN0ZXAgPSAzO1xuICAgICAgdGhpcy53b3JrYmVuY2gud3JvbmdPcHRpb25JZCA9IG51bGw7XG4gICAgICB0aGlzLndvcmtiZW5jaC5zZWxlY3RlZFN0ZWVsbWFuVGV4dCA9IG9wdC50ZXh0O1xuICAgICAgdGhpcy53b3JrYmVuY2guZmVlZGJhY2tUZXh0ID0gb3B0LmZlZWRiYWNrO1xuICAgICAgdGhpcy53b3JrYmVuY2guZmVlZGJhY2tUb25lID0gJ2dvb2QnO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc291bmQucGxheVdyb25nTnVkZ2UoKTtcbiAgICAgIHRoaXMubWlzdGFrZXNJblRocmVhZCsrO1xuICAgICAgdGhpcy53b3JrYmVuY2gud3JvbmdPcHRpb25JZCA9IG9wdGlvbklkO1xuICAgICAgdGhpcy53b3JrYmVuY2guZmVlZGJhY2tUZXh0ID0gb3B0LmZlZWRiYWNrO1xuICAgICAgdGhpcy53b3JrYmVuY2guZmVlZGJhY2tUb25lID0gJ251ZGdlJztcbiAgICAgIGlmICghdGhpcy5jdXJyZW50VGhyZWFkLmlzVHV0b3JpYWwpIHtcbiAgICAgICAgdGhpcy50cnVzdCA9IE1hdGgubWF4KDUsIHRoaXMudHJ1c3QgLSAzKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzcG9uc2VDaG9pY2UoY29tbWVudDogQ29tbWVudERhdGEsIG9wdGlvbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBvcHQgPSBjb21tZW50LnJlc3BvbnNlT3B0aW9ucz8uZmluZCgobykgPT4gby5pZCA9PT0gb3B0aW9uSWQpO1xuICAgIGlmICghb3B0KSByZXR1cm47XG5cbiAgICBpZiAob3B0LmlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5jb21wbGV0ZUNvbW1lbnRUcmFuc2Zvcm1hdGlvbihjb21tZW50KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5V3JvbmdOdWRnZSgpO1xuICAgICAgdGhpcy5taXN0YWtlc0luVGhyZWFkKys7XG4gICAgICB0aGlzLndvcmtiZW5jaC53cm9uZ09wdGlvbklkID0gb3B0aW9uSWQ7XG4gICAgICB0aGlzLndvcmtiZW5jaC5mZWVkYmFja1RleHQgPSBvcHQuZmVlZGJhY2s7XG4gICAgICB0aGlzLndvcmtiZW5jaC5mZWVkYmFja1RvbmUgPSAnbnVkZ2UnO1xuICAgICAgaWYgKCF0aGlzLmN1cnJlbnRUaHJlYWQuaXNUdXRvcmlhbCkge1xuICAgICAgICB0aGlzLnRydXN0ID0gTWF0aC5tYXgoNSwgdGhpcy50cnVzdCAtIDMpO1xuICAgICAgfVxuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlQ29tbWVudFRyYW5zZm9ybWF0aW9uKGNvbW1lbnQ6IENvbW1lbnREYXRhKTogdm9pZCB7XG4gICAgY29uc3QgcnQgPSB0aGlzLmNvbW1lbnRTdGF0ZXMuZ2V0KGNvbW1lbnQuaWQpO1xuICAgIGlmICghcnQpIHJldHVybjtcblxuICAgIHJ0LnN0YXR1cyA9ICdzdGVlbG1hbm5lZCc7XG4gICAgcnQuanVzdFRyYW5zZm9ybWVkID0gdHJ1ZTtcblxuICAgIHRoaXMuc291bmQucGxheVN0ZWVsbWFuQ2hvcmQoKTtcbiAgICB0aGlzLmFtYmllbnQuYnVyc3RHb2xkKDAuMzgsIDAuNTIpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuXG4gICAgdGhpcy5zY29yZSArPSAxMjA7XG4gICAgdGhpcy50cnVzdCA9IE1hdGgubWluKDEwMCwgdGhpcy50cnVzdCArIDE0KTtcbiAgICB0aGlzLmNhbG1Ub25lID0gTWF0aC5taW4oMTAwLCB0aGlzLmNhbG1Ub25lICsgMTgpO1xuXG4gICAgdGhpcy53b3JrYmVuY2ggPSB7XG4gICAgICBjb21tZW50SWQ6IG51bGwsXG4gICAgICBzdGVwOiAxLFxuICAgICAgZmVlZGJhY2tUZXh0OiBudWxsLFxuICAgICAgZmVlZGJhY2tUb25lOiAnaW5mbycsXG4gICAgICB3cm9uZ1Rva2VuSWQ6IG51bGwsXG4gICAgICB3cm9uZ09wdGlvbklkOiBudWxsLFxuICAgICAgc2VsZWN0ZWRTdGVlbG1hblRleHQ6IG51bGwsXG4gICAgfTtcblxuICAgIHRoaXMucHVzaFRvYXN0KGBTdGVlbG1hbm5lZCAke2NvbW1lbnQuYXV0aG9yfVx1MjAxOXMgcmVwbHkhICsxNCUgQ29tbXVuaXR5IFRydXN0YCwgJ25vcm1hbCcpO1xuXG4gICAgLy8gSWYgYWxsIGN1cnJlbnRseSB2aXNpYmxlIGhlYXRlZCBjb21tZW50cyBhcmUgcmVzb2x2ZWQsIGZhc3QtZm9yd2FyZCBhbnkgcGVuZGluZyB3YXZlIHNvIHBsYXllciBpc24ndCB3YWl0aW5nIGlkbHkhXG4gICAgY29uc3QgYW55VmlzaWJsZUhlYXRlZCA9IHRoaXMuY3VycmVudFRocmVhZC5jb21tZW50cy5zb21lKChjKSA9PiB7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuY29tbWVudFN0YXRlcy5nZXQoYy5pZCk7XG4gICAgICByZXR1cm4gc3QgJiYgc3QudmlzaWJsZSAmJiBzdC5zdGF0dXMgPT09ICdoZWF0ZWQnO1xuICAgIH0pO1xuXG4gICAgaWYgKCFhbnlWaXNpYmxlSGVhdGVkICYmIHRoaXMuY3VycmVudFdhdmUgPCB0aGlzLm1heFdhdmVJblRocmVhZCkge1xuICAgICAgdGhpcy53YXZlVGltZXIgPSBNYXRoLm1pbih0aGlzLndhdmVUaW1lciwgMS44KTtcbiAgICB9XG5cbiAgICB0aGlzLmNoZWNrVGhyZWFkQ29tcGxldGlvbigpO1xuICAgIHRoaXMucmVuZGVyKCk7XG5cbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBydC5qdXN0VHJhbnNmb3JtZWQgPSBmYWxzZTtcbiAgICB9LCAxMTUwKTtcbiAgfVxuXG4gIHByaXZhdGUgZGVwbG95UGluKHBpbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kZXBsb3llZFBpbklkcy5oYXMocGluSWQpKSByZXR1cm47XG4gICAgY29uc3QgcGluID0gdGhpcy5jdXJyZW50VGhyZWFkLnBpbnMuZmluZCgocCkgPT4gcC5pZCA9PT0gcGluSWQpO1xuICAgIGlmICghcGluKSByZXR1cm47XG5cbiAgICB0aGlzLmRlcGxveWVkUGluSWRzLmFkZChwaW5JZCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5UGluQ2xpY2soKTtcbiAgICB0aGlzLmFtYmllbnQuYnVyc3RQaW4oMC4zNSwgMC4yNSk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG5cbiAgICB0aGlzLnNjb3JlICs9IDc1O1xuICAgIHRoaXMudHJ1c3QgPSBNYXRoLm1pbigxMDAsIHRoaXMudHJ1c3QgKyBwaW4udHJ1c3RCb29zdCk7XG4gICAgdGhpcy5jYWxtVG9uZSA9IE1hdGgubWluKDEwMCwgdGhpcy5jYWxtVG9uZSArIDEwKTtcblxuICAgIHRoaXMucHVzaFRvYXN0KGBQaW5uZWQgXCIke3Bpbi5zb3VyY2V9XCIhICske3Bpbi50cnVzdEJvb3N0fSUgVHJ1c3QgJiBjb29sZWQgdGhyZWFkIGhlYXQuYCwgJ25vcm1hbCcpO1xuICAgIHRoaXMuY2hlY2tUaHJlYWRDb21wbGV0aW9uKCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tUaHJlYWRDb21wbGV0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHRocmVhZCA9IHRoaXMuY3VycmVudFRocmVhZDtcbiAgICBjb25zdCBhbGxIZWF0ZWRSZXNvbHZlZCA9IHRocmVhZC5jb21tZW50c1xuICAgICAgLmZpbHRlcigoYykgPT4gIWMuaXNPcGVuaW5nUG9zdClcbiAgICAgIC5ldmVyeSgoYykgPT4gdGhpcy5jb21tZW50U3RhdGVzLmdldChjLmlkKT8uc3RhdHVzID09PSAnc3RlZWxtYW5uZWQnKTtcblxuICAgIGlmICghYWxsSGVhdGVkUmVzb2x2ZWQpIHJldHVybjtcblxuICAgIC8vIEVuc3VyZSB0cnVzdCBpcyBhdCBsZWFzdCB0YXJnZXRUcnVzdCBpZiBwbGF5ZXIgcmVzb2x2ZWQgZXZlcnl0aGluZyBjbGVhbmx5XG4gICAgaWYgKHRoaXMudHJ1c3QgPCB0aHJlYWQudGFyZ2V0VHJ1c3QgJiYgdGhpcy5kZXBsb3llZFBpbklkcy5zaXplIDwgdGhyZWFkLnBpbnMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnB1c2hUb2FzdChcbiAgICAgICAgYEFsbCBjb21tZW50cyBzdGVlbG1hbm5lZCEgUGluIGEgQ29udGV4dCBQaW4gdG8gbGlmdCBDb21tdW5pdHkgVHJ1c3QgdG8gJHt0aHJlYWQudGFyZ2V0VHJ1c3R9JSFgLFxuICAgICAgICAnbm9ybWFsJ1xuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBd2FyZCBjb21wbGV0aW9uICYgYmFkZ2VcbiAgICB0aGlzLnRydXN0ID0gTWF0aC5tYXgodGhpcy50cnVzdCwgdGhyZWFkLnRhcmdldFRydXN0KTtcbiAgICB0aGlzLmNhbG1Ub25lID0gOTY7XG4gICAgdGhpcy5zY29yZSArPSAyMDA7XG5cbiAgICBpZiAoIXRoaXMucHJvZ3Jlc3MuY29tcGxldGVkVGhyZWFkSWRzLmluY2x1ZGVzKHRocmVhZC5pZCkpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MuY29tcGxldGVkVGhyZWFkSWRzLnB1c2godGhyZWFkLmlkKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnByb2dyZXNzLmVhcm5lZEJhZGdlcy5pbmNsdWRlcyh0aHJlYWQuYmFkZ2VOYW1lKSkge1xuICAgICAgdGhpcy5wcm9ncmVzcy5lYXJuZWRCYWRnZXMucHVzaCh0aHJlYWQuYmFkZ2VOYW1lKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLnByb2dyZXNzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5wcm9ncmVzcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIH1cbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuXG4gICAgdGhpcy5zb3VuZC5wbGF5QmFkZ2VVbmxvY2soKTtcbiAgICB0aGlzLmFtYmllbnQuYnVyc3RHb2xkKDAuNSwgMC40Mik7XG4gICAgdGhpcy5zY3JlZW4gPSB0aGlzLmxldmVsSW5kZXggPT09IEZPUlVNX1RIUkVBRFMubGVuZ3RoIC0gMSA/ICd2aWN0b3J5JyA6ICdsZXZlbENvbXBsZXRlJztcbiAgfVxuXG4gIHByaXZhdGUgcHVzaFRvYXN0KHRleHQ6IHN0cmluZywga2luZDogJ25vcm1hbCcgfCAnd2F2ZScpOiB2b2lkIHtcbiAgICBjb25zdCBpZCA9IHRoaXMubmV4dFRvYXN0SWQrKztcbiAgICB0aGlzLnRvYXN0cy5wdXNoKHsgaWQsIHRleHQsIGtpbmQgfSk7XG4gICAgaWYgKHRoaXMudG9hc3RzLmxlbmd0aCA+IDIpIHtcbiAgICAgIHRoaXMudG9hc3RzLnNoaWZ0KCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyVG9hc3RzKCk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdHMgPSB0aGlzLnRvYXN0cy5maWx0ZXIoKHQpID0+IHQuaWQgIT09IGlkKTtcbiAgICAgIHRoaXMucmVuZGVyVG9hc3RzKCk7XG4gICAgfSwgMzQwMCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvYXN0cygpOiB2b2lkIHtcbiAgICBsZXQgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWNvbnRhaW5lcicpO1xuICAgIGlmICghY29udGFpbmVyKSB7XG4gICAgICBjb250YWluZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNvbnRhaW5lci5pZCA9ICd0b2FzdC1jb250YWluZXInO1xuICAgICAgY29udGFpbmVyLmNsYXNzTmFtZSA9ICd0b2FzdC1jb250YWluZXInO1xuICAgICAgZG9jdW1lbnQuYm9keS5hcHBlbmRDaGlsZChjb250YWluZXIpO1xuICAgIH1cbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gdGhpcy50b2FzdHNcbiAgICAgIC5tYXAoKHQpID0+IGA8ZGl2IGNsYXNzPVwidG9hc3QgJHt0LmtpbmQgPT09ICd3YXZlJyA/ICd3YXZlJyA6ICcnfVwiPiR7ZXNjYXBlSHRtbCh0LnRleHQpfTwvZGl2PmApXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBSRU5ERVJJTkcgPT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmFwcEVsLmlubmVySFRNTCA9IHRoaXMuZ2xvc3NhcnlPcGVuXG4gICAgICAgID8gdGhpcy5yZW5kZXJHbG9zc2FyeU1vZGFsKClcbiAgICAgICAgOiB0aGlzLnJlbmRlclRpdGxlU2NyZWVuKCk7XG4gICAgICB0aGlzLmJpbmRUaXRsZUV2ZW50cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZVdpemFyZCkge1xuICAgICAgdGhpcy5hcHBFbC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlcldpemFyZE1vZGFsKHRoaXMuYWN0aXZlV2l6YXJkKTtcbiAgICAgIHRoaXMuYmluZEdhbWVwbGF5RXZlbnRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmdsb3NzYXJ5T3Blbikge1xuICAgICAgdGhpcy5hcHBFbC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlckdsb3NzYXJ5TW9kYWwoKTtcbiAgICAgIHRoaXMuYmluZEdhbWVwbGF5RXZlbnRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2xldmVsQ29tcGxldGUnKSB7XG4gICAgICB0aGlzLmFwcEVsLmlubmVySFRNTCA9IHRoaXMucmVuZGVyTGV2ZWxDb21wbGV0ZU1vZGFsKCk7XG4gICAgICB0aGlzLmJpbmRHYW1lcGxheUV2ZW50cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgdGhpcy5hcHBFbC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlclZpY3RvcnlNb2RhbCgpO1xuICAgICAgdGhpcy5iaW5kR2FtZXBsYXlFdmVudHMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLmFwcEVsLmlubmVySFRNTCA9IHRoaXMucmVuZGVyR2FtZU92ZXJNb2RhbCgpO1xuICAgICAgdGhpcy5iaW5kR2FtZXBsYXlFdmVudHMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmFwcEVsLmlubmVySFRNTCA9IGBcbiAgICAgICR7dGhpcy5yZW5kZXJIdWRCYXIoKX1cbiAgICAgIDxtYWluIGNsYXNzPVwid29ya3NwYWNlXCI+XG4gICAgICAgICR7dGhpcy5yZW5kZXJGb3J1bUNvbHVtbigpfVxuICAgICAgICAke3RoaXMucmVuZGVyV29ya2JlbmNoQ29sdW1uKCl9XG4gICAgICA8L21haW4+XG4gICAgYDtcblxuICAgIHRoaXMuYmluZEdhbWVwbGF5RXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVMaXZlSHVkRG9tKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlU2NyZWVuKCk6IHN0cmluZyB7XG4gICAgY29uc3QgYmFkZ2VDb3VudCA9IHRoaXMucHJvZ3Jlc3MuZWFybmVkQmFkZ2VzLmxlbmd0aDtcbiAgICBjb25zdCB0b3RhbEJhZGdlcyA9IEZPUlVNX1RIUkVBRFMubGVuZ3RoO1xuICAgIGNvbnN0IGFjdGlvblZlcmIgPSB0aGlzLmNvYXJzZVBvaW50ZXIgPyAnVGFwJyA6ICdDbGljayc7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWhlcm9cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hdmF0YXItd3JhcFwiPlxuICAgICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3N0ZXdhcmRfYXZhdGFyLnBuZ1wiIGFsdD1cIkNvbW11bml0eSBTdGV3YXJkXCIgLz5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXRleHQtY29sXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1raWNrZXJcIj5EaWdpdGFsIENpdGl6ZW5zaGlwICZhbXA7IENvbnN0cnVjdGl2ZSBEZWJhdGU8L2Rpdj5cbiAgICAgICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlN0ZWVsbWFuIFN0ZXdhcmQ8L2gxPlxuICAgICAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YnRpdGxlXCI+XG4gICAgICAgICAgICAgICAgVHVybiBoZWF0ZWQgb25saW5lIGZsYW1lIHdhcnMgaW50byBjYWxtLCBjdXJpb3NpdHktZHJpdmVuIGRpYWxvZ3VlLiBQcmFjdGljZSBzcG90dGluZ1xuICAgICAgICAgICAgICAgIDxzdHJvbmc+U3RyYXdtZW48L3N0cm9uZz4sIGJ1aWxkaW5nIGZhaXIgPHN0cm9uZz5TdGVlbG1lbjwvc3Ryb25nPiwgYW5kIGFuY2hvcmluZyB0aHJlYWRzIHdpdGggdmVyaWZpZWRcbiAgICAgICAgICAgICAgICA8c3Ryb25nPkNvbnRleHQgUGluczwvc3Ryb25nPi5cbiAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbGFyc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1jaGlwXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+MS4gU3BvdCB0aGUgU3RyYXdtYW48L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4+JHthY3Rpb25WZXJifSBleGFnZ2VyYXRlZCBwaHJhc2VzIHRoYXQgdHdpc3Qgc29tZW9uZVx1MjAxOXMgcmVhbCBjb25jZXJuLjwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1jaGlwXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+Mi4gU3RlZWxtYW4gSXQ8L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4+U3RhdGUgdGhlIG90aGVyIHNpZGVcdTIwMTlzIHN0cm9uZ2VzdCwgZmFpcmVzdCBwb2ludCBiZWZvcmUgcmVwbHlpbmcuPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLWNoaXBcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4zLiBSYWlzZSBUcnVzdDwvc3Ryb25nPlxuICAgICAgICAgICAgICA8c3Bhbj5QYWlyIGNhbG0gZXZpZGVuY2Ugd2l0aCBDb250ZXh0IFBpbnMgdG8gZWFybiBTdGVlbG1hbiBCYWRnZXMuPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXByb2dyZXNzLW5vdGVcIj5cbiAgICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9iYWRnZV9zdGVlbG1hbi5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICA8c3Bhbj5cbiAgICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgICAgYmFkZ2VDb3VudCA+IDBcbiAgICAgICAgICAgICAgICAgICAgPyBgPHN0cm9uZz4ke2JhZGdlQ291bnR9LyR7dG90YWxCYWRnZXN9PC9zdHJvbmc+IFN0ZWVsbWFuIEJhZGdlcyBlYXJuZWRgXG4gICAgICAgICAgICAgICAgICAgIDogJ0luY2x1ZGVzIGEgZnJpZW5kbHkgZ3VpZGVkIHR1dG9yaWFsIGZvciBLXHUyMDEzMTIgJmFtcDsgcGFyZW50cydcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJ0bi1ncm91cFwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi10aXRsZS1nbG9zc2FyeVwiIHR5cGU9XCJidXR0b25cIj5GaWVsZCBHdWlkZTwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tc3RhcnQtZ2FtZVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgICAgICAke2JhZGdlQ291bnQgPiAwICYmIGJhZGdlQ291bnQgPCB0b3RhbEJhZGdlcyA/ICdDb250aW51ZSBNb2RlcmF0aW5nJyA6ICdTdGFydCBNb2RlcmF0aW5nJ31cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L3NlY3Rpb24+XG4gICAgICAke3RoaXMuZ2xvc3NhcnlPcGVuID8gdGhpcy5yZW5kZXJHbG9zc2FyeU1vZGFsKCkgOiAnJ31cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWRCYXIoKTogc3RyaW5nIHtcbiAgICBjb25zdCB0aHJlYWQgPSB0aGlzLmN1cnJlbnRUaHJlYWQ7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKTtcbiAgICBjb25zdCByb3VuZGVkVHJ1c3QgPSBNYXRoLnJvdW5kKHRoaXMudHJ1c3QpO1xuICAgIGNvbnN0IHRvbmUgPSBNYXRoLnJvdW5kKHRoaXMuY2FsbVRvbmUpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtYmFyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtYnJhbmRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sZXZlbC1iYWRnZVwiPlRocmVhZCAke3RocmVhZC5sZXZlbE51bWJlcn0vJHtGT1JVTV9USFJFQURTLmxlbmd0aH08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdGhyZWFkLW5hbWVcIj4ke2VzY2FwZUh0bWwodGhyZWFkLnRpdGxlKX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtbWV0ZXJzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWJveFwiIHRpdGxlPVwiS2VlcCBDb21tdW5pdHkgVHJ1c3QgYWJvdmUgJHt0aHJlYWQudGFyZ2V0VHJ1c3R9JVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWhlYWRlclwiPlxuICAgICAgICAgICAgICA8c3Bhbj5Db21tdW5pdHkgVHJ1c3Q8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0ZXItdmFsXCIgaWQ9XCJodWQtdHJ1c3QtdmFsXCI+JHtyb3VuZGVkVHJ1c3R9JTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLXRyYWNrXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1maWxsIHRydXN0ICR7cm91bmRlZFRydXN0IDwgMzggPyAnd2FybicgOiAnJ31cIiBpZD1cImh1ZC10cnVzdC1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3JvdW5kZWRUcnVzdH0lXCI+PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci10YXJnZXQtbWFya2VyXCIgc3R5bGU9XCJsZWZ0OiR7dGhyZWFkLnRhcmdldFRydXN0fSVcIiB0aXRsZT1cIkdvYWw6ICR7dGhyZWFkLnRhcmdldFRydXN0fSVcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRoZXJtby1ib3hcIiB0aXRsZT1cIkNhbG0tVG9uZSBUaGVybW9tZXRlclwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRoZXJtby1idWxiLXdyYXBcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRoZXJtby10dWJlXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRoZXJtby1uZWVkbGVcIiBpZD1cImh1ZC10aGVybW8tbmVlZGxlXCIgc3R5bGU9XCJsZWZ0OiR7dG9uZX0lXCI+PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRoZXJtby1sYWJlbFwiIGlkPVwiaHVkLXRoZXJtby1sYWJlbFwiPiR7dGhpcy5nZXRDYWxtTGFiZWwodG9uZSl9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWFjdGlvbnNcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImJhZGdlLXBpbGxcIiB0aXRsZT1cIlN0ZWVsbWFuIEJhZGdlcyBFYXJuZWRcIj5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2Vfc3RlZWxtYW4ucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5wcm9ncmVzcy5lYXJuZWRCYWRnZXMubGVuZ3RofS8ke0ZPUlVNX1RIUkVBRFMubGVuZ3RofTwvc3Bhbj5cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4taWNvblwiIGlkPVwiYnRuLWdsb3NzYXJ5XCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiT3BlbiBGaWVsZCBHdWlkZSBHbG9zc2FyeVwiPkd1aWRlPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4taWNvblwiIGlkPVwiYnRuLW11dGVcIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIiR7bXV0ZWQgPyAnVW5tdXRlIGF1ZGlvJyA6ICdNdXRlIGF1ZGlvJ31cIj5cbiAgICAgICAgICAgICR7bXV0ZWQgPyAnTXV0ZWQnIDogJ1NvdW5kJ31cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2hlYWRlcj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGb3J1bUNvbHVtbigpOiBzdHJpbmcge1xuICAgIGNvbnN0IHRocmVhZCA9IHRoaXMuY3VycmVudFRocmVhZDtcbiAgICBjb25zdCBoZWF0ZWRUb3RhbCA9IHRocmVhZC5jb21tZW50cy5maWx0ZXIoKGMpID0+ICFjLmlzT3BlbmluZ1Bvc3QpLmxlbmd0aDtcbiAgICBjb25zdCByZXNvbHZlZCA9IHRocmVhZC5jb21tZW50cy5maWx0ZXIoXG4gICAgICAoYykgPT4gIWMuaXNPcGVuaW5nUG9zdCAmJiB0aGlzLmNvbW1lbnRTdGF0ZXMuZ2V0KGMuaWQpPy5zdGF0dXMgPT09ICdzdGVlbG1hbm5lZCdcbiAgICApLmxlbmd0aDtcblxuICAgIGNvbnN0IGRlcGxveWVkUGlucyA9IHRocmVhZC5waW5zLmZpbHRlcigocCkgPT4gdGhpcy5kZXBsb3llZFBpbklkcy5oYXMocC5pZCkpO1xuICAgIGNvbnN0IGhhc1dhdmVzID0gdGhyZWFkLndhdmVJbnRlcnZhbFNlYyA+IDAgJiYgdGhpcy5jdXJyZW50V2F2ZSA8IHRoaXMubWF4V2F2ZUluVGhyZWFkO1xuICAgIGNvbnN0IHZlcmIgPSB0aGlzLmNvYXJzZVBvaW50ZXIgPyAnVGFwJyA6ICdDbGljayc7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJmb3J1bS1jb2xcIiBhcmlhLWxhYmVsPVwiQ29tbXVuaXR5IEZvcnVtIFRocmVhZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGhyZWFkLWhlYWRlci1jYXJkXCIgaWQ9XCJwaW4tZHJvcHpvbmVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGhyZWFkLXRvcGljLXJvd1wiPlxuICAgICAgICAgICAgPGgxIGNsYXNzPVwidGhyZWFkLXRvcGljLXRpdGxlXCI+JHtlc2NhcGVIdG1sKHRocmVhZC50aXRsZSl9PC9oMT5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aHJlYWQtc3RhdHVzLXBpbGxzXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdHVzLWNoaXAgcHJvZ3Jlc3NcIj4ke3Jlc29sdmVkfS8ke2hlYXRlZFRvdGFsfSBTdGVlbG1hbm5lZDwvc3Bhbj5cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICBoYXNXYXZlc1xuICAgICAgICAgICAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJzdGF0dXMtY2hpcCB3YXZlXCIgaWQ9XCJodWQtd2F2ZS1jaGlwXCI+V2F2ZSBpbiAke01hdGgubWF4KDEsIE1hdGguY2VpbCh0aGlzLndhdmVUaW1lcikpfXM8L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgZGVwbG95ZWRQaW5zLmxlbmd0aCA+IDBcbiAgICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwic3RhdHVzLWNoaXAgY29vbGVkXCI+Q29vbGVkIFx1MDBENyR7ZGVwbG95ZWRQaW5zLmxlbmd0aH08L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cInRocmVhZC1wcm9tcHQtZGVzY1wiPiR7ZXNjYXBlSHRtbCh0aHJlYWQuc3VidGl0bGUpfTwvcD5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgZGVwbG95ZWRQaW5zLmxlbmd0aCA+IDBcbiAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInBpbm5lZC1zb3VyY2VzLXJvd1wiPlxuICAgICAgICAgICAgICAgICAgJHtkZXBsb3llZFBpbnNcbiAgICAgICAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAgICAgICAocCkgPT4gYFxuICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbm5lZC1zb3VyY2UtdGFnXCI+XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY29udGV4dF9waW4ucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4+PHN0cm9uZz4ke2VzY2FwZUh0bWwocC5zb3VyY2UpfTo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKHAuc3VtbWFyeSl9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgICR7XG4gICAgICAgICAgdGhyZWFkLnBpbnMubGVuZ3RoID4gMFxuICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInBpbi10cmF5XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbi10cmF5LWxhYmVsXCI+XG4gICAgICAgICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2NvbnRleHRfcGluLnBuZ1wiIGFsdD1cIlwiIC8+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj5Db250ZXh0IFBpbnMgKCR7dmVyYn0gb3IgZHJhZyB0byB0aHJlYWQpOjwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGluLWNhcmRzLXJvd1wiPlxuICAgICAgICAgICAgICAgICAgJHt0aHJlYWQucGlucy5tYXAoKHApID0+IHRoaXMucmVuZGVyUGluQnV0dG9uKHApKS5qb2luKCcnKX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgOiAnJ1xuICAgICAgICB9XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbW1lbnRzLWZlZWRcIiBpZD1cImNvbW1lbnRzLWZlZWRcIj5cbiAgICAgICAgICAke3RocmVhZC5jb21tZW50c1xuICAgICAgICAgICAgLmZpbHRlcigoYykgPT4gdGhpcy5jb21tZW50U3RhdGVzLmdldChjLmlkKT8udmlzaWJsZSlcbiAgICAgICAgICAgIC5tYXAoKGMpID0+IHRoaXMucmVuZGVyQ29tbWVudENhcmQoYykpXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBpbkJ1dHRvbihwaW46IENvbnRleHRQaW5EYXRhKTogc3RyaW5nIHtcbiAgICBjb25zdCB1c2VkID0gdGhpcy5kZXBsb3llZFBpbklkcy5oYXMocGluLmlkKTtcbiAgICByZXR1cm4gYFxuICAgICAgPGJ1dHRvblxuICAgICAgICBjbGFzcz1cInBpbi1idG4gJHt1c2VkID8gJ3VzZWQnIDogJyd9XCJcbiAgICAgICAgdHlwZT1cImJ1dHRvblwiXG4gICAgICAgIGRhdGEtcGluLWlkPVwiJHtwaW4uaWR9XCJcbiAgICAgICAgZHJhZ2dhYmxlPVwiJHt1c2VkID8gJ2ZhbHNlJyA6ICd0cnVlJ31cIlxuICAgICAgICAke3VzZWQgPyAnZGlzYWJsZWQnIDogJyd9XG4gICAgICAgIHRpdGxlPVwiJHtlc2NhcGVIdG1sKHBpbi5zdW1tYXJ5KX1cIlxuICAgICAgPlxuICAgICAgICA8c3Bhbj4ke3VzZWQgPyAnUGlubmVkOicgOiAnKyd9ICR7ZXNjYXBlSHRtbChwaW4udGl0bGUucmVwbGFjZSgvXlBpbjpcXHMqLywgJycpKX08L3NwYW4+XG4gICAgICA8L2J1dHRvbj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb21tZW50Q2FyZChjb21tZW50OiBDb21tZW50RGF0YSk6IHN0cmluZyB7XG4gICAgY29uc3QgcnQgPSB0aGlzLmNvbW1lbnRTdGF0ZXMuZ2V0KGNvbW1lbnQuaWQpO1xuICAgIGNvbnN0IHN0YXR1cyA9IHJ0Py5zdGF0dXMgPz8gJ25ldXRyYWwnO1xuICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSB0aGlzLndvcmtiZW5jaC5jb21tZW50SWQgPT09IGNvbW1lbnQuaWQ7XG4gICAgY29uc3QgaXNUdXRvcmlhbEZpcnN0ID1cbiAgICAgIHRoaXMuY3VycmVudFRocmVhZC5pc1R1dG9yaWFsICYmXG4gICAgICBjb21tZW50LmlkID09PSAndDEtYzEnICYmXG4gICAgICBzdGF0dXMgPT09ICdoZWF0ZWQnICYmXG4gICAgICAhaXNTZWxlY3RlZDtcbiAgICBjb25zdCB2ZXJiID0gdGhpcy5jb2Fyc2VQb2ludGVyID8gJ1RhcCcgOiAnQ2xpY2snO1xuXG4gICAgY29uc3QgY2FyZENsYXNzZXMgPSBbXG4gICAgICAnY29tbWVudC1jYXJkJyxcbiAgICAgIHN0YXR1cyA9PT0gJ25ldXRyYWwnID8gJ25ldXRyYWwtb3AnIDogc3RhdHVzLFxuICAgICAgaXNTZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJyxcbiAgICAgIHJ0Py5qdXN0VHJhbnNmb3JtZWQgPyAnanVzdC10cmFuc2Zvcm1lZCcgOiAnJyxcbiAgICAgIGlzVHV0b3JpYWxGaXJzdCA/ICd0dXRvcmlhbC1wdWxzZScgOiAnJyxcbiAgICBdXG4gICAgICAuZmlsdGVyKEJvb2xlYW4pXG4gICAgICAuam9pbignICcpO1xuXG4gICAgY29uc3QgYmFkZ2VIdG1sID1cbiAgICAgIHN0YXR1cyA9PT0gJ2hlYXRlZCdcbiAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJ0ZW1wLWJhZGdlIGhlYXRlZFwiPkhlYXRlZCBSZXBseTwvc3Bhbj5gXG4gICAgICAgIDogc3RhdHVzID09PSAnc3RlZWxtYW5uZWQnXG4gICAgICAgID8gYDxzcGFuIGNsYXNzPVwidGVtcC1iYWRnZSBzdGVlbG1hbm5lZFwiPlN0ZWVsbWFubmVkPC9zcGFuPmBcbiAgICAgICAgOiBgPHNwYW4gY2xhc3M9XCJ0ZW1wLWJhZGdlIG5ldXRyYWxcIj5UaHJlYWQgSG9zdDwvc3Bhbj5gO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxhcnRpY2xlXG4gICAgICAgIGNsYXNzPVwiJHtjYXJkQ2xhc3Nlc31cIlxuICAgICAgICBkYXRhLWNvbW1lbnQtaWQ9XCIke2NvbW1lbnQuaWR9XCJcbiAgICAgICAgJHtzdGF0dXMgPT09ICdoZWF0ZWQnID8gJ3RhYmluZGV4PVwiMFwiIHJvbGU9XCJidXR0b25cIicgOiAnJ31cbiAgICAgID5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbW1lbnQtdG9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbW1lbnQtYXV0aG9yLXdyYXBcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21tZW50LWF2YXRhclwiPlxuICAgICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2F2YXRhcl8ke2NvbW1lbnQuYXZhdGFySW5kZXh9LnBuZ1wiIGFsdD1cIiR7ZXNjYXBlSHRtbChjb21tZW50LmF1dGhvcil9XCIgLz5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbW1lbnQtYXV0aG9yLW1ldGFcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb21tZW50LWF1dGhvci1uYW1lXCI+JHtlc2NhcGVIdG1sKGNvbW1lbnQuYXV0aG9yKX08L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29tbWVudC1hdXRob3Itcm9sZVwiPiR7ZXNjYXBlSHRtbChjb21tZW50LnJvbGUpfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7YmFkZ2VIdG1sfVxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8cCBjbGFzcz1cImNvbW1lbnQtYm9keVwiPiR7ZXNjYXBlSHRtbChjb21tZW50LnJhd1RleHQpfTwvcD5cblxuICAgICAgICAke1xuICAgICAgICAgIHN0YXR1cyA9PT0gJ2hlYXRlZCdcbiAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJjb21tZW50LWFjdGlvbi1oaW50XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4+JHtpc1NlbGVjdGVkID8gJ0VkaXRpbmcgaW4gU3Rld2FyZCBXb3JrYmVuY2guLi4nIDogYCR7dmVyYn0gdG8gU3RlZWxtYW4gdGhpcyByZXBseSBcdTIxOTJgfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgOiAnJ1xuICAgICAgICB9XG5cbiAgICAgICAgJHtcbiAgICAgICAgICBzdGF0dXMgPT09ICdzdGVlbG1hbm5lZCdcbiAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJzdGVlbG1hbm5lZC1leGNoYW5nZVwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVlbG1hbm5lZC1yb3dcIj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RlZWxtYW5uZWQtdGFnIHN1bW1hcnlcIj5TdGVlbG1hbjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICR7ZXNjYXBlSHRtbChjb21tZW50LnN0ZWVsbWFubmVkU3VtbWFyeSA/PyAnJyl9XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0ZWVsbWFubmVkLXJvd1wiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGVlbG1hbm5lZC10YWcgcmVwbHlcIj5DYWxtIFJlcGx5PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgJHtlc2NhcGVIdG1sKGNvbW1lbnQuY2FsbVJlc3BvbnNlID8/ICcnKX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgOiAnJ1xuICAgICAgICB9XG4gICAgICA8L2FydGljbGU+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV29ya2JlbmNoQ29sdW1uKCk6IHN0cmluZyB7XG4gICAgY29uc3QgY29tbWVudCA9IHRoaXMuZmluZENvbW1lbnQodGhpcy53b3JrYmVuY2guY29tbWVudElkKTtcbiAgICBjb25zdCBtb2JpbGVPcGVuID0gY29tbWVudCA/ICdtb2JpbGUtb3BlbicgOiAnJztcblxuICAgIGlmICghY29tbWVudCkge1xuICAgICAgY29uc3QgbmV4dEhlYXRlZCA9IHRoaXMuY3VycmVudFRocmVhZC5jb21tZW50cy5maW5kKChjKSA9PiB7XG4gICAgICAgIGNvbnN0IHJ0ID0gdGhpcy5jb21tZW50U3RhdGVzLmdldChjLmlkKTtcbiAgICAgICAgcmV0dXJuIHJ0ICYmIHJ0LnZpc2libGUgJiYgcnQuc3RhdHVzID09PSAnaGVhdGVkJztcbiAgICAgIH0pO1xuICAgICAgY29uc3QgdmVyYiA9IHRoaXMuY29hcnNlUG9pbnRlciA/ICdUYXAnIDogJ0NsaWNrJztcblxuICAgICAgY29uc3QgaXNUdXRvcmlhbElkbGUgPSB0aGlzLmN1cnJlbnRUaHJlYWQuaXNUdXRvcmlhbDtcblxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGFzaWRlIGNsYXNzPVwid29ya2JlbmNoLWNvbFwiIGFyaWEtbGFiZWw9XCJTdGV3YXJkIFdvcmtiZW5jaFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3b3JrYmVuY2gtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwid29ya2JlbmNoLXRpdGxlLWdyb3VwXCI+XG4gICAgICAgICAgICAgIDxoMj4ke2lzVHV0b3JpYWxJZGxlID8gJ0d1aWRlZCBUdXRvcmlhbCBcdTAwQjcgV29ya2JlbmNoJyA6ICdTdGV3YXJkIFdvcmtiZW5jaCd9PC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3b3JrYmVuY2gtYm9keVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIndvcmtiZW5jaC1pZGxlXCI+XG4gICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvc3Rld2FyZF9hdmF0YXIucG5nXCIgYWx0PVwiQ29tbXVuaXR5IFN0ZXdhcmRcIiAvPlxuICAgICAgICAgICAgICA8aDM+JHtcbiAgICAgICAgICAgICAgICBpc1R1dG9yaWFsSWRsZSAmJiBuZXh0SGVhdGVkXG4gICAgICAgICAgICAgICAgICA/ICdXZWxjb21lLCBDb21tdW5pdHkgU3Rld2FyZCEnXG4gICAgICAgICAgICAgICAgICA6IG5leHRIZWF0ZWRcbiAgICAgICAgICAgICAgICAgID8gJ1BpY2sgYSBIZWF0ZWQgUmVwbHknXG4gICAgICAgICAgICAgICAgICA6ICdHcmVhdCBNb2RlcmF0aW9uISdcbiAgICAgICAgICAgICAgfTwvaDM+XG4gICAgICAgICAgICAgIDxwPlxuICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICBpc1R1dG9yaWFsSWRsZSAmJiBuZXh0SGVhdGVkXG4gICAgICAgICAgICAgICAgICAgID8gYEEgPHN0cm9uZz5TdHJhd21hbjwvc3Ryb25nPiB0d2lzdHMgc29tZW9uZVx1MjAxOXMgcG9pbnQgaW50byBhbiB1bmZhaXIgY2FydG9vbi4gPHN0cm9uZz5TdGVlbG1hbm5pbmc8L3N0cm9uZz4gc3RhdGVzIHRoZWlyIHN0cm9uZ2VzdCwgZmFpcmVzdCBjb25jZXJuIGJlZm9yZSByZXBseWluZyBjYWxtbHkuYFxuICAgICAgICAgICAgICAgICAgICA6IG5leHRIZWF0ZWRcbiAgICAgICAgICAgICAgICAgICAgPyBgJHt2ZXJifSA8c3Ryb25nPiR7ZXNjYXBlSHRtbChuZXh0SGVhdGVkLmF1dGhvcil9XHUyMDE5czwvc3Ryb25nPiBvcmFuZ2UtcmVkIGNvbW1lbnQgb24gdGhlIGxlZnQgdG8gc3BvdCB0aGUgU3RyYXdtYW4gYW5kIGJ1aWxkIGEgY2FsbSBTdGVlbG1hbiByZXNwb25zZS5gXG4gICAgICAgICAgICAgICAgICAgIDogJ0FsbCB2aXNpYmxlIHJlcGxpZXMgYXJlIGNhbG0hIFdhdGNoIGZvciBhbnkgaW5jb21pbmcgd2F2ZSBvciBkZXBsb3kgYSBDb250ZXh0IFBpbi4nXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgbmV4dEhlYXRlZFxuICAgICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tZ29sZFwiIGlkPVwiYnRuLXF1aWNrLXNlbGVjdFwiIGRhdGEtdGFyZ2V0LWlkPVwiJHtuZXh0SGVhdGVkLmlkfVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgICAgICAgICAgICAke2lzVHV0b3JpYWxJZGxlID8gJ1N0YXJ0OiAnIDogJ09wZW4gJ30ke2VzY2FwZUh0bWwobmV4dEhlYXRlZC5hdXRob3IpfVx1MjAxOXMgUmVwbHlcbiAgICAgICAgICAgICAgICAgICAgPC9idXR0b24+YFxuICAgICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9hc2lkZT5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IHRoaXMud29ya2JlbmNoLnN0ZXA7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGFzaWRlIGNsYXNzPVwid29ya2JlbmNoLWNvbCAke21vYmlsZU9wZW59XCIgYXJpYS1sYWJlbD1cIlN0ZXdhcmQgV29ya2JlbmNoXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ3b3JrYmVuY2gtaGVhZGVyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIndvcmtiZW5jaC10aXRsZS1ncm91cFwiPlxuICAgICAgICAgICAgPGgyPlN0ZXdhcmQgV29ya2JlbmNoPC9oMj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1pY29uIGJ0bi1zbWFsbCB3b3JrYmVuY2gtY2xvc2UtYnRuXCIgaWQ9XCJidG4tY2xvc2Utd29ya2JlbmNoXCIgdHlwZT1cImJ1dHRvblwiPkNsb3NlPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwLWluZGljYXRvclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwLXBpbGwgJHtzdGVwID09PSAxID8gJ2FjdGl2ZScgOiAnZG9uZSd9XCI+MS4gU3BvdCBTdHJhd21hbjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwLXBpbGwgJHtzdGVwID09PSAyID8gJ2FjdGl2ZScgOiBzdGVwID4gMiA/ICdkb25lJyA6ICcnfVwiPjIuIFN0ZWVsbWFuIEl0PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXAtcGlsbCAke3N0ZXAgPT09IDMgPyAnYWN0aXZlJyA6ICcnfVwiPjMuIENhbG0gUmVwbHk8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cIndvcmtiZW5jaC1ib2R5XCI+XG4gICAgICAgICAgJHt0aGlzLnJlbmRlcldvcmtiZW5jaFN0ZXBDb250ZW50KGNvbW1lbnQsIHN0ZXApfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvYXNpZGU+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV29ya2JlbmNoU3RlcENvbnRlbnQoY29tbWVudDogQ29tbWVudERhdGEsIHN0ZXA6IDEgfCAyIHwgMyk6IHN0cmluZyB7XG4gICAgY29uc3QgaXNHdWlkZWRGaXJzdCA9IHRoaXMuY3VycmVudFRocmVhZC5pc1R1dG9yaWFsICYmIGNvbW1lbnQuaWQgPT09ICd0MS1jMSc7XG4gICAgY29uc3QgdmVyYiA9IHRoaXMuY29hcnNlUG9pbnRlciA/ICdUYXAnIDogJ0NsaWNrJztcblxuICAgIGNvbnN0IGZlZWRiYWNrSHRtbCA9IHRoaXMud29ya2JlbmNoLmZlZWRiYWNrVGV4dFxuICAgICAgPyBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciAke3RoaXMud29ya2JlbmNoLmZlZWRiYWNrVG9uZX1cIj4ke2VzY2FwZUh0bWwodGhpcy53b3JrYmVuY2guZmVlZGJhY2tUZXh0KX08L2Rpdj5gXG4gICAgICA6ICcnO1xuXG4gICAgaWYgKHN0ZXAgPT09IDEpIHtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb2FjaC10aXBcIj5cbiAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3N0ZXdhcmRfYXZhdGFyLnBuZ1wiIGFsdD1cIlwiIC8+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxzdHJvbmc+U3RlcCAxIFx1MjAxNCBTcG90IHRoZSBTdHJhd21hbjo8L3N0cm9uZz4gJHt2ZXJifSB0aGUgZXhhZ2dlcmF0ZWQgcGhyYXNlIGluXG4gICAgICAgICAgICA8ZW0+JHtlc2NhcGVIdG1sKGNvbW1lbnQuYXV0aG9yKX1cdTIwMTlzPC9lbT4gY29tbWVudCB0aGF0IGF0dGFja3MgYW4gdW5mYWlyIGNhcnRvb24gaW5zdGVhZCBvZiB0aGUgcmVhbCBpc3N1ZS5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBocmFzZS1ib3hcIj5cbiAgICAgICAgICAkeyhjb21tZW50LnRva2VucyA/PyBbXSlcbiAgICAgICAgICAgIC5tYXAoKHQpID0+IHtcbiAgICAgICAgICAgICAgY29uc3QgY2xhc3NlcyA9IFtcbiAgICAgICAgICAgICAgICAncGhyYXNlLXRva2VuJyxcbiAgICAgICAgICAgICAgICBpc0d1aWRlZEZpcnN0ICYmIHQuaXNTdHJhd21hbiA/ICdoaW50LWdsb3cnIDogJycsXG4gICAgICAgICAgICAgICAgdGhpcy53b3JrYmVuY2gud3JvbmdUb2tlbklkID09PSB0LmlkID8gJ3dyb25nLXNoYWtlJyA6ICcnLFxuICAgICAgICAgICAgICBdXG4gICAgICAgICAgICAgICAgLmZpbHRlcihCb29sZWFuKVxuICAgICAgICAgICAgICAgIC5qb2luKCcgJyk7XG4gICAgICAgICAgICAgIHJldHVybiBgPHNwYW4gY2xhc3M9XCIke2NsYXNzZXN9XCIgZGF0YS10b2tlbi1pZD1cIiR7dC5pZH1cIiByb2xlPVwiYnV0dG9uXCIgdGFiaW5kZXg9XCIwXCI+JHtlc2NhcGVIdG1sKHQudGV4dCl9PC9zcGFuPiBgO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgJHtmZWVkYmFja0h0bWx9XG4gICAgICBgO1xuICAgIH1cblxuICAgIGlmIChzdGVwID09PSAyKSB7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29hY2gtdGlwXCI+XG4gICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9zdGV3YXJkX2F2YXRhci5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8c3Ryb25nPlN0ZXAgMiBcdTIwMTQgU3RlZWxtYW4gSXQ6PC9zdHJvbmc+IENob29zZSB0aGUgc3VtbWFyeSB0aGF0IHN0YXRlc1xuICAgICAgICAgICAgPGVtPiR7ZXNjYXBlSHRtbChjb21tZW50LmF1dGhvcil9XHUyMDE5czwvZW0+IDx1PnN0cm9uZ2VzdCwgZmFpcmVzdDwvdT4gcmVhbCBjb25jZXJuLlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICAke2ZlZWRiYWNrSHRtbH1cblxuICAgICAgICA8ZGl2IGNsYXNzPVwib3B0aW9uLWxpc3RcIj5cbiAgICAgICAgICAkeyhjb21tZW50LnN0ZWVsbWFuT3B0aW9ucyA/PyBbXSlcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChvcHQsIGlkeCkgPT4gYFxuICAgICAgICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgICAgICAgIGNsYXNzPVwib3B0aW9uLWNhcmQgJHt0aGlzLndvcmtiZW5jaC53cm9uZ09wdGlvbklkID09PSBvcHQuaWQgPyAnd3JvbmcnIDogJyd9XCJcbiAgICAgICAgICAgICAgICAgIHR5cGU9XCJidXR0b25cIlxuICAgICAgICAgICAgICAgICAgZGF0YS1zdGVlbG1hbi1pZD1cIiR7b3B0LmlkfVwiXG4gICAgICAgICAgICAgICAgPlxuICAgICAgICAgICAgICAgICAgPHN0cm9uZz4ke2lkeCArIDF9Ljwvc3Ryb25nPiAke2VzY2FwZUh0bWwob3B0LnRleHQpfVxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICBgXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cImNvYWNoLXRpcFwiPlxuICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3N0ZXdhcmRfYXZhdGFyLnBuZ1wiIGFsdD1cIlwiIC8+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPHN0cm9uZz5TdGVwIDMgXHUyMDE0IENhbG0gRXZpZGVuY2UtQmFzZWQgUmVwbHk6PC9zdHJvbmc+IE5vdyBwYWlyIHlvdXIgU3RlZWxtYW4gd2l0aCBhIGN1cmlvdXMsIGNvbnN0cnVjdGl2ZSByZXNwb25zZSFcbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHtmZWVkYmFja0h0bWx9XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJvcHRpb24tbGlzdFwiPlxuICAgICAgICAkeyhjb21tZW50LnJlc3BvbnNlT3B0aW9ucyA/PyBbXSlcbiAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgKG9wdCwgaWR4KSA9PiBgXG4gICAgICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgICAgICBjbGFzcz1cIm9wdGlvbi1jYXJkICR7dGhpcy53b3JrYmVuY2gud3JvbmdPcHRpb25JZCA9PT0gb3B0LmlkID8gJ3dyb25nJyA6ICcnfVwiXG4gICAgICAgICAgICAgICAgdHlwZT1cImJ1dHRvblwiXG4gICAgICAgICAgICAgICAgZGF0YS1yZXNwb25zZS1pZD1cIiR7b3B0LmlkfVwiXG4gICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7aWR4ICsgMX0uPC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChvcHQudGV4dCl9XG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgYFxuICAgICAgICAgIClcbiAgICAgICAgICAuam9pbignJyl9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJXaXphcmRNb2RhbCh3aXphcmQ6IENvbmNlcHRXaXphcmREYXRhKTogc3RyaW5nIHtcbiAgICBjb25zdCBpY29uU3JjID1cbiAgICAgIHdpemFyZC5pY29uID09PSAncGluJ1xuICAgICAgICA/ICdhc3NldHMvc3ByaXRlcy9jb250ZXh0X3Bpbi5wbmcnXG4gICAgICAgIDogd2l6YXJkLmljb24gPT09ICdiYWRnZSdcbiAgICAgICAgPyAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2Vfc3RlZWxtYW4ucG5nJ1xuICAgICAgICA6ICdhc3NldHMvc3ByaXRlcy9zdGV3YXJkX2F2YXRhci5wbmcnO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIGlkPVwid2l6YXJkLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCIgYXJpYS1sYWJlbGxlZGJ5PVwid2l6YXJkLXRpdGxlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlci10aXRsZVwiPlxuICAgICAgICAgICAgICA8aW1nIHNyYz1cIiR7aWNvblNyY31cIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICA8aDIgaWQ9XCJ3aXphcmQtdGl0bGVcIj4ke2VzY2FwZUh0bWwod2l6YXJkLnRpdGxlKX08L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjA7Zm9udC13ZWlnaHQ6NzAwO2NvbG9yOnZhcigtLWNhbG0tc2FnZSk7Zm9udC1zaXplOjE1LjVweDtcIj4ke2VzY2FwZUh0bWwod2l6YXJkLnN1YnRpdGxlKX08L3A+XG4gICAgICAgICAgICAke3dpemFyZC5wYXJhZ3JhcGhzLm1hcCgocCkgPT4gYDxwIHN0eWxlPVwibWFyZ2luOjA7XCI+JHtlc2NhcGVIdG1sKHApfTwvcD5gKS5qb2luKCcnKX1cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJiYWNrZ3JvdW5kOiNmYWY0ZTY7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXItd2FybSk7Ym9yZGVyLXJhZGl1czoxMnB4O3BhZGRpbmc6MTJweCAxNHB4O2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47Z2FwOjZweDtcIj5cbiAgICAgICAgICAgICAgJHt3aXphcmQuYnVsbGV0VGlwcy5tYXAoKGIpID0+IGA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjE0cHg7XCI+XHUyMDIyICR7ZXNjYXBlSHRtbChiKX08L2Rpdj5gKS5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1kaXNtaXNzLXdpemFyZFwiIHR5cGU9XCJidXR0b25cIj4ke2VzY2FwZUh0bWwod2l6YXJkLmJ1dHRvbkxhYmVsKX08L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHbG9zc2FyeU1vZGFsKCk6IHN0cmluZyB7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIGlkPVwiZ2xvc3NhcnktYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIiBhcmlhLWxhYmVsbGVkYnk9XCJnbG9zc2FyeS10aXRsZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXItdGl0bGVcIj5cbiAgICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9zdGV3YXJkX2F2YXRhci5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICA8aDIgaWQ9XCJnbG9zc2FyeS10aXRsZVwiPlN0ZXdhcmQgRmllbGQgR3VpZGU8L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1pY29uIGJ0bi1zbWFsbFwiIGlkPVwiYnRuLWNsb3NlLWdsb3NzYXJ5XCIgdHlwZT1cImJ1dHRvblwiPkNsb3NlPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjA7Y29sb3I6dmFyKC0taW5rLXNlY29uZGFyeSk7Zm9udC1zaXplOjE0cHg7XCI+XG4gICAgICAgICAgICAgIFBsYWluLWxhbmd1YWdlIGRlZmluaXRpb25zIGZvciBzdHVkZW50cywgcGFyZW50cywgYW5kIGV2ZXJ5ZGF5IG9ubGluZSBjb252ZXJzYXRpb25zOlxuICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgJHtHTE9TU0FSWV9FTlRSSUVTLm1hcChcbiAgICAgICAgICAgICAgKGVudHJ5KSA9PiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICAgICAgICAgIDxoND4ke2VzY2FwZUh0bWwoZW50cnkudGVybSl9PC9oND5cbiAgICAgICAgICAgICAgICAgIDxwPiR7ZXNjYXBlSHRtbChlbnRyeS5wbGFpbkRlZil9PC9wPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWV4YW1wbGVcIj4ke2VzY2FwZUh0bWwoZW50cnkuZXhhbXBsZSl9PC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIGBcbiAgICAgICAgICAgICkuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLWNsb3NlLWdsb3NzYXJ5LWJvdHRvbVwiIHR5cGU9XCJidXR0b25cIj5CYWNrIHRvIEZvcnVtPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGV2ZWxDb21wbGV0ZU1vZGFsKCk6IHN0cmluZyB7XG4gICAgY29uc3QgdGhyZWFkID0gdGhpcy5jdXJyZW50VGhyZWFkO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyLXRpdGxlXCI+XG4gICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2Vfc3RlZWxtYW4ucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgICAgPGgyPlRocmVhZCBDYWxtZWQhPC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2Utc2hvd2Nhc2VcIj5cbiAgICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9iYWRnZV9zdGVlbG1hbi5wbmdcIiBhbHQ9XCJTdGVlbG1hbiBCYWRnZVwiIC8+XG4gICAgICAgICAgICAgIDxoMyBzdHlsZT1cIm1hcmdpbjowO2ZvbnQtZmFtaWx5OnZhcigtLWZvbnQtZGlzcGxheSk7Zm9udC1zaXplOjI0cHg7XCI+QmFkZ2UgVW5sb2NrZWQ6ICR7ZXNjYXBlSHRtbCh0aHJlYWQuYmFkZ2VOYW1lKX08L2gzPlxuICAgICAgICAgICAgICA8cCBzdHlsZT1cIm1hcmdpbjowO2NvbG9yOnZhcigtLWluay1zZWNvbmRhcnkpO1wiPiR7ZXNjYXBlSHRtbCh0aHJlYWQuYmFkZ2VEZXNjKX08L3A+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdHNcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1udW1cIj4ke01hdGgucm91bmQodGhpcy50cnVzdCl9JTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtbGJsXCI+Q29tbXVuaXR5IFRydXN0PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1udW1cIj4ke3RoaXMuc2NvcmV9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1sYmxcIj5TdGV3YXJkIFNjb3JlPC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1udW1cIj4ke3RoaXMucHJvZ3Jlc3MuZWFybmVkQmFkZ2VzLmxlbmd0aH0vJHtGT1JVTV9USFJFQURTLmxlbmd0aH08L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWxibFwiPkJhZGdlcyBFYXJuZWQ8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1iYW5uZXIgZ29vZFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPlJlYWwtV29ybGQgVGFrZWF3YXk6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbCh0aHJlYWQuc2tpbGxUYWtlYXdheSl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1yZXBsYXktbGV2ZWxcIiB0eXBlPVwiYnV0dG9uXCI+UmVwbGF5IFRocmVhZDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLW5leHQtbGV2ZWxcIiB0eXBlPVwiYnV0dG9uXCI+TmV4dCBGb3J1bSBUaHJlYWQgXHUyMTkyPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVmljdG9yeU1vZGFsKCk6IHN0cmluZyB7XG4gICAgY29uc3QgdGhyZWFkID0gdGhpcy5jdXJyZW50VGhyZWFkO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyLXRpdGxlXCI+XG4gICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2Vfc3RlZWxtYW4ucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgICAgPGgyPkNvbW11bml0eSBTdGV3YXJkIENoYW1waW9uITwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLXNob3djYXNlXCI+XG4gICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2Vfc3RlZWxtYW4ucG5nXCIgYWx0PVwiTWFzdGVyIFN0ZWVsbWFuIEJhZGdlXCIgLz5cbiAgICAgICAgICAgICAgPGgzIHN0eWxlPVwibWFyZ2luOjA7Zm9udC1mYW1pbHk6dmFyKC0tZm9udC1kaXNwbGF5KTtmb250LXNpemU6MjRweDtcIj5BbGwgJHtGT1JVTV9USFJFQURTLmxlbmd0aH0gRm9ydW0gVGhyZWFkcyBNYXN0ZXJlZCE8L2gzPlxuICAgICAgICAgICAgICA8cCBzdHlsZT1cIm1hcmdpbjowO2NvbG9yOnZhcigtLWluay1zZWNvbmRhcnkpO1wiPlxuICAgICAgICAgICAgICAgIFlvdSBlYXJuZWQgdGhlIDxzdHJvbmc+JHtlc2NhcGVIdG1sKHRocmVhZC5iYWRnZU5hbWUpfTwvc3Ryb25nPiBiYWRnZSBhbmQgdHVybmVkIGZvdXIgaGVhdGVkIG5laWdoYm9yaG9vZCBkZWJhdGVzIGludG8gcmVzcGVjdGZ1bCwgc29sdXRpb24tZm9jdXNlZCBkaWFsb2d1ZS5cbiAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtbnVtXCI+JHtNYXRoLnJvdW5kKHRoaXMudHJ1c3QpfSU8L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWxibFwiPkZpbmFsIFRydXN0PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1udW1cIj4ke3RoaXMuc2NvcmV9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1sYmxcIj5Ub3RhbCBTY29yZTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtbnVtXCI+JHt0aGlzLnByb2dyZXNzLmVhcm5lZEJhZGdlcy5sZW5ndGh9LyR7Rk9SVU1fVEhSRUFEUy5sZW5ndGh9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1sYmxcIj5CYWRnZXM8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1iYW5uZXIgZ29vZFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPlRha2UgSXQgT2ZmbGluZTo8L3N0cm9uZz4gTmV4dCB0aW1lIHlvdSBzZWUgYSBoZWF0ZWQgY29tbWVudCB0aHJlYWRcdTIwMTRhdCBzY2hvb2wsIGF0IGhvbWUsIG9yIG9ubGluZVx1MjAxNHRyeSBhc2tpbmc6IDxlbT5cdTIwMUNXaGF0IGlzIHRoZSBzdHJvbmdlc3QsIGZhaXJlc3Qgd29ycnkgYmVoaW5kIHdoYXQgdGhleVx1MjAxOXJlIHNheWluZz9cdTIwMUQ8L2VtPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tYmFjay10aXRsZVwiIHR5cGU9XCJidXR0b25cIj5UaXRsZSBTY3JlZW48L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1wbGF5LWFnYWluXCIgdHlwZT1cImJ1dHRvblwiPlBsYXkgQWdhaW48L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3Zlck1vZGFsKCk6IHN0cmluZyB7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXItdGl0bGVcIj5cbiAgICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9zdGV3YXJkX2F2YXRhci5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICA8aDI+VGhyZWFkIExvY2tlZCBcdTIwMTQgTGV0XHUyMDE5cyBUcnkgQWdhaW48L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjA7XCI+XG4gICAgICAgICAgICAgIENvbW11bml0eSBUcnVzdCBkcm9wcGVkIHRvIDAlIGJlY2F1c2UgaGVhdGVkIGNvbW1lbnRzIHBpbGVkIHVwIGZhc3RlciB0aGFuIHRoZXkgd2VyZSBjYWxtZWQuIFRoYXQgaGFwcGVucyBpbiByZWFsIG9ubGluZSBmb3J1bXMgdG9vIVxuICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciBpbmZvXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+U3Rld2FyZCBUaXA6PC9zdHJvbmc+IERlcGxveSB5b3VyIHRlYWwgPHN0cm9uZz5Db250ZXh0IFBpbnM8L3N0cm9uZz4gcmlnaHQgYXdheSBhdCB0aGUgc3RhcnQgb2YgdGhlIHRocmVhZFx1MjAxNHRoZXkgYm9vc3QgVHJ1c3QgaW1tZWRpYXRlbHkgYW5kIHNsb3cgZG93biBFc2NhbGF0aW9uIFdhdmVzIVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tYmFjay10aXRsZVwiIHR5cGU9XCJidXR0b25cIj5UaXRsZSBTY3JlZW48L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1yZXRyeS1sZXZlbFwiIHR5cGU9XCJidXR0b25cIj5UcnkgVGhyZWFkIEFnYWluPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IEVWRU5UIEJJTkRJTkcgPT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSBiaW5kVGl0bGVFdmVudHMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICBjb25zdCBuZXh0VW5maW5pc2hlZCA9IEZPUlVNX1RIUkVBRFMuZmluZEluZGV4KFxuICAgICAgICAodCkgPT4gIXRoaXMucHJvZ3Jlc3MuY29tcGxldGVkVGhyZWFkSWRzLmluY2x1ZGVzKHQuaWQpXG4gICAgICApO1xuICAgICAgdGhpcy5zdGFydExldmVsKG5leHRVbmZpbmlzaGVkID49IDAgPyBuZXh0VW5maW5pc2hlZCA6IDAsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZE1vZGFsQ2xvc2VFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEdhbWVwbGF5RXZlbnRzKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IHRydWU7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1xdWljay1zZWxlY3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0SWQgPSAoZS5jdXJyZW50VGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LnRhcmdldElkO1xuICAgICAgaWYgKHRhcmdldElkKSB0aGlzLnNlbGVjdENvbW1lbnQodGFyZ2V0SWQpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS13b3JrYmVuY2gnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLndvcmtiZW5jaC5jb21tZW50SWQgPSBudWxsO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIC8vIENsaWNrYWJsZSBoZWF0ZWQgY29tbWVudCBjYXJkc1xuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5jb21tZW50LWNhcmQuaGVhdGVkJykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gZWwuZGF0YXNldC5jb21tZW50SWQ7XG4gICAgICBpZiAoIWlkKSByZXR1cm47XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2VsZWN0Q29tbWVudChpZCkpO1xuICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0Q29tbWVudChpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gQ29udGV4dCBQaW4gYnV0dG9ucyAoY2xpY2sgKyBkcmFnLWFuZC1kcm9wKVxuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5waW4tYnRuOm5vdCgudXNlZCknKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IHBpbklkID0gYnRuLmRhdGFzZXQucGluSWQ7XG4gICAgICBpZiAoIXBpbklkKSByZXR1cm47XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmRlcGxveVBpbihwaW5JZCkpO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdzdGFydCcsIChlKSA9PiB7XG4gICAgICAgIGUuZGF0YVRyYW5zZmVyPy5zZXREYXRhKCd0ZXh0L3BsYWluJywgcGluSWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBkcm9wem9uZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaW4tZHJvcHpvbmUnKTtcbiAgICBpZiAoZHJvcHpvbmUpIHtcbiAgICAgIGRyb3B6b25lLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdvdmVyJywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgICBkcm9wem9uZS5hZGRFdmVudExpc3RlbmVyKCdkcm9wJywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBwaW5JZCA9IGUuZGF0YVRyYW5zZmVyPy5nZXREYXRhKCd0ZXh0L3BsYWluJyk7XG4gICAgICAgIGlmIChwaW5JZCkgdGhpcy5kZXBsb3lQaW4ocGluSWQpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gV29ya2JlbmNoIFN0ZXAgMSB0b2tlbnNcbiAgICBjb25zdCBhY3RpdmVDb21tZW50ID0gdGhpcy5maW5kQ29tbWVudCh0aGlzLndvcmtiZW5jaC5jb21tZW50SWQpO1xuICAgIGlmIChhY3RpdmVDb21tZW50KSB7XG4gICAgICB0aGlzLmFwcEVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCdbZGF0YS10b2tlbi1pZF0nKS5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgICBjb25zdCB0b2tlbklkID0gZWwuZGF0YXNldC50b2tlbklkO1xuICAgICAgICBpZiAoIXRva2VuSWQpIHJldHVybjtcbiAgICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVRva2VuQ2xpY2soYWN0aXZlQ29tbWVudCwgdG9rZW5JZCkpO1xuICAgICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVUb2tlbkNsaWNrKGFjdGl2ZUNvbW1lbnQsIHRva2VuSWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc3RlZWxtYW4taWRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGNvbnN0IG9wdElkID0gYnRuLmRhdGFzZXQuc3RlZWxtYW5JZDtcbiAgICAgICAgaWYgKCFvcHRJZCkgcmV0dXJuO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVN0ZWVsbWFuQ2hvaWNlKGFjdGl2ZUNvbW1lbnQsIG9wdElkKSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtcmVzcG9uc2UtaWRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGNvbnN0IG9wdElkID0gYnRuLmRhdGFzZXQucmVzcG9uc2VJZDtcbiAgICAgICAgaWYgKCFvcHRJZCkgcmV0dXJuO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVJlc3BvbnNlQ2hvaWNlKGFjdGl2ZUNvbW1lbnQsIG9wdElkKSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBFbmQtc2NyZWVuIC8gV2l6YXJkIC8gR2xvc3NhcnkgbW9kYWwgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZGlzbWlzcy13aXphcmQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmRpc21pc3NXaXphcmQoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1sZXZlbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5LWxldmVsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5zdGFydExldmVsKHRoaXMubGV2ZWxJbmRleCwgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeS1sZXZlbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRMZXZlbCh0aGlzLmxldmVsSW5kZXgsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgdGhpcy5zdGFydExldmVsKDAsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYmFjay10aXRsZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRNb2RhbENsb3NlRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRNb2RhbENsb3NlRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNsb3NlR2xvc3NhcnkgPSAoKSA9PiB7XG4gICAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjbG9zZUdsb3NzYXJ5KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWdsb3NzYXJ5LWJvdHRvbScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNsb3NlR2xvc3NhcnkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1iYWNrZHJvcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IGUuY3VycmVudFRhcmdldCkgY2xvc2VHbG9zc2FyeSgpO1xuICAgIH0pO1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgU3RlZWxtYW5TdGV3YXJkR2FtZSgpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDs7O0FDbEpPLE1BQU0sZ0JBQU4sTUFBb0I7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxXQUFXO0FBQUEsSUFDWCxRQUFRO0FBQUEsSUFDUixTQUFTO0FBQUEsSUFDVCxZQUF3QixDQUFDO0FBQUEsSUFDekIsVUFBb0IsQ0FBQztBQUFBLElBQ3JCLFdBQVc7QUFBQTtBQUFBLElBQ1gsWUFBWTtBQUFBO0FBQUEsSUFDWixVQUFVO0FBQUEsSUFDVjtBQUFBLElBRVIsWUFBWSxRQUEyQjtBQUNyQyxXQUFLLFNBQVM7QUFDZCxZQUFNLFVBQVUsT0FBTyxXQUFXLElBQUk7QUFDdEMsVUFBSSxDQUFDLFNBQVM7QUFDWixjQUFNLElBQUksTUFBTSx3Q0FBd0M7QUFBQSxNQUMxRDtBQUNBLFdBQUssTUFBTTtBQUVYLFdBQUssVUFBVSxJQUFJLE1BQU07QUFDekIsV0FBSyxRQUFRLFNBQVMsTUFBTTtBQUMxQixhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUNBLFdBQUssUUFBUSxNQUFNO0FBRW5CLFdBQUssZ0JBQWdCLE1BQU0sS0FBSyxPQUFPO0FBQ3ZDLGFBQU8saUJBQWlCLFVBQVUsS0FBSyxhQUFhO0FBQ3BELFdBQUssT0FBTztBQUNaLFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVPLFNBQWU7QUFDcEIsWUFBTSxNQUFNLEtBQUssSUFBSSxPQUFPLG9CQUFvQixHQUFHLENBQUM7QUFDcEQsV0FBSyxRQUFRLEtBQUssSUFBSSxLQUFLLE9BQU8sVUFBVTtBQUM1QyxXQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssT0FBTyxXQUFXO0FBQzlDLFdBQUssT0FBTyxRQUFRLEtBQUssTUFBTSxLQUFLLFFBQVEsR0FBRztBQUMvQyxXQUFLLE9BQU8sU0FBUyxLQUFLLE1BQU0sS0FBSyxTQUFTLEdBQUc7QUFDakQsV0FBSyxJQUFJLGFBQWEsS0FBSyxHQUFHLEdBQUcsS0FBSyxHQUFHLENBQUM7QUFBQSxJQUM1QztBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFdBQUssWUFBWSxDQUFDO0FBQ2xCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEIsR0FBRyxLQUFLLE9BQU8sSUFBSSxLQUFLO0FBQUEsVUFDeEIsR0FBRyxLQUFLLE9BQU8sSUFBSSxLQUFLO0FBQUEsVUFDeEIsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDNUIsSUFBSSxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDekIsUUFBUSxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDOUIsT0FBTyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDOUIsTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ3RCLFNBQVMsSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzdCLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxRQUNSLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRU8sWUFBWSxNQUFvQjtBQUNyQyxXQUFLLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssSUFBSSxDQUFDO0FBQUEsSUFDakQ7QUFBQSxJQUVPLFVBQVUsUUFBUSxNQUFNLFFBQVEsS0FBVztBQUNoRCxZQUFNLEtBQUssS0FBSyxRQUFRO0FBQ3hCLFlBQU0sS0FBSyxLQUFLLFNBQVM7QUFDekIsV0FBSyxRQUFRLEtBQUs7QUFBQSxRQUNoQixHQUFHO0FBQUEsUUFDSCxHQUFHO0FBQUEsUUFDSCxRQUFRO0FBQUEsUUFDUixXQUFXLEtBQUssSUFBSSxLQUFLLE9BQU8sS0FBSyxNQUFNLElBQUk7QUFBQSxRQUMvQyxPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsTUFDVCxDQUFDO0FBRUQsZUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsY0FBTSxRQUFTLEtBQUssS0FBSyxJQUFJLElBQUssS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUN2RCxjQUFNLFFBQVEsS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUNuQyxhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFVBQ3RCLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxRQUFRO0FBQUEsVUFDOUIsUUFBUSxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDOUIsT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sU0FBUyxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDL0IsT0FBTyxJQUFJLE1BQU0sSUFBSSxZQUFZO0FBQUEsVUFDakMsTUFBTTtBQUFBLFFBQ1IsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUEsSUFFTyxTQUFTLFFBQVEsTUFBTSxRQUFRLE1BQVk7QUFDaEQsWUFBTSxLQUFLLEtBQUssUUFBUTtBQUN4QixZQUFNLEtBQUssS0FBSyxTQUFTO0FBQ3pCLFdBQUssUUFBUSxLQUFLO0FBQUEsUUFDaEIsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0gsUUFBUTtBQUFBLFFBQ1IsV0FBVyxLQUFLLElBQUksS0FBSyxPQUFPLEtBQUssTUFBTSxJQUFJO0FBQUEsUUFDL0MsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLE1BQ1QsQ0FBQztBQUNELGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sUUFBUyxLQUFLLEtBQUssSUFBSSxJQUFLO0FBQ2xDLGNBQU0sUUFBUSxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQ25DLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEIsR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsUUFBUSxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDNUIsT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sU0FBUyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDaEMsT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFFBQ1IsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUEsSUFFTyxtQkFBeUI7QUFDOUIsV0FBSyxZQUFZO0FBQUEsSUFDbkI7QUFBQSxJQUVPLE9BQU8sSUFBa0I7QUFDOUIsV0FBSyxXQUFXO0FBQ2hCLFVBQUksS0FBSyxZQUFZLEdBQUc7QUFDdEIsYUFBSyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssWUFBWSxLQUFLLEdBQUc7QUFBQSxNQUN4RDtBQUVBLGVBQVMsSUFBSSxLQUFLLFFBQVEsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2pELGNBQU0sSUFBSSxLQUFLLFFBQVEsQ0FBQztBQUN4QixVQUFFLFdBQVcsRUFBRSxZQUFZLEVBQUUsVUFBVSxLQUFLLElBQUksR0FBRyxLQUFLLEdBQUc7QUFDM0QsVUFBRSxTQUFTLEtBQUs7QUFDaEIsWUFBSSxFQUFFLFNBQVMsTUFBTTtBQUNuQixlQUFLLFFBQVEsT0FBTyxHQUFHLENBQUM7QUFBQSxRQUMxQjtBQUFBLE1BQ0Y7QUFFQSxlQUFTLElBQUksS0FBSyxVQUFVLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNuRCxjQUFNLElBQUksS0FBSyxVQUFVLENBQUM7QUFDMUIsVUFBRSxRQUFRO0FBQ1YsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFFZCxZQUFJLEVBQUUsU0FBUyxRQUFRO0FBQ3JCLFlBQUUsS0FBSyxLQUFLLElBQUksS0FBSyxVQUFVLE1BQU0sQ0FBQyxJQUFJLElBQUk7QUFDOUMsY0FBSSxFQUFFLElBQUksS0FBSztBQUNiLGNBQUUsSUFBSSxLQUFLLFNBQVM7QUFDcEIsY0FBRSxJQUFJLEtBQUssT0FBTyxJQUFJLEtBQUs7QUFBQSxVQUM3QjtBQUNBLGNBQUksRUFBRSxJQUFJLElBQUssR0FBRSxJQUFJLEtBQUssUUFBUTtBQUNsQyxjQUFJLEVBQUUsSUFBSSxLQUFLLFFBQVEsR0FBSSxHQUFFLElBQUk7QUFBQSxRQUNuQyxPQUFPO0FBQ0wsWUFBRSxNQUFNLEtBQUs7QUFDYixZQUFFLFFBQVEsS0FBSyxJQUFJLEdBQUcsSUFBSSxFQUFFLE9BQU8sRUFBRSxPQUFPO0FBQzVDLGNBQUksRUFBRSxRQUFRLEVBQUUsU0FBUztBQUN2QixpQkFBSyxVQUFVLE9BQU8sR0FBRyxDQUFDO0FBQUEsVUFDNUI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFNBQWU7QUFDcEIsWUFBTSxNQUFNLEtBQUs7QUFDakIsVUFBSSxVQUFVLEdBQUcsR0FBRyxLQUFLLE9BQU8sS0FBSyxNQUFNO0FBRzNDLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsR0FBRyxHQUFHLEtBQUssT0FBTyxLQUFLLE1BQU07QUFHMUMsVUFBSSxLQUFLLFlBQVksS0FBSyxRQUFRLGVBQWUsR0FBRztBQUNsRCxjQUFNLEtBQUssS0FBSyxRQUFRO0FBQ3hCLGNBQU0sS0FBSyxLQUFLLFFBQVE7QUFDeEIsY0FBTSxRQUFRLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSSxLQUFLLFNBQVMsRUFBRTtBQUN4RCxjQUFNLEtBQUssS0FBSztBQUNoQixjQUFNLEtBQUssS0FBSztBQUNoQixjQUFNLE1BQU0sS0FBSyxRQUFRLE1BQU07QUFDL0IsY0FBTSxNQUFNLEtBQUssU0FBUyxNQUFNO0FBQ2hDLFlBQUksVUFBVSxLQUFLLFNBQVMsSUFBSSxJQUFJLElBQUksRUFBRTtBQUFBLE1BQzVDO0FBR0EsWUFBTSxXQUFXLEtBQUssV0FBVztBQUNqQyxZQUFNLE9BQU8sSUFBSTtBQUFBLFFBQ2YsS0FBSyxRQUFRO0FBQUEsUUFDYixLQUFLLFNBQVM7QUFBQSxRQUNkLEtBQUssUUFBUTtBQUFBLFFBQ2IsS0FBSyxRQUFRO0FBQUEsUUFDYixLQUFLLFNBQVM7QUFBQSxRQUNkLEtBQUssSUFBSSxLQUFLLE9BQU8sS0FBSyxNQUFNLElBQUk7QUFBQSxNQUN0QztBQUNBLFVBQUksWUFBWSxLQUFLO0FBQ25CLGNBQU0sYUFBYSxXQUFXLE9BQU87QUFDckMsYUFBSyxhQUFhLEdBQUcsc0JBQXNCLFVBQVUsUUFBUSxDQUFDLENBQUMsR0FBRztBQUNsRSxhQUFLLGFBQWEsR0FBRyxzQkFBc0IsWUFBWSxNQUFNLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFBQSxNQUM1RSxPQUFPO0FBQ0wsY0FBTSxhQUFhLE1BQU0sWUFBWTtBQUNyQyxhQUFLLGFBQWEsR0FBRyx3QkFBd0IsWUFBWSxNQUFNLFFBQVEsQ0FBQyxDQUFDLEdBQUc7QUFDNUUsYUFBSyxhQUFhLEdBQUcscUJBQXFCLFVBQVUsUUFBUSxDQUFDLENBQUMsR0FBRztBQUFBLE1BQ25FO0FBQ0EsVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxHQUFHLEdBQUcsS0FBSyxPQUFPLEtBQUssTUFBTTtBQUcxQyxVQUFJLEtBQUssWUFBWSxHQUFHO0FBQ3RCLFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxzQkFBc0IsS0FBSyxZQUFZLE1BQU0sUUFBUSxDQUFDLENBQUM7QUFDekUsWUFBSSxZQUFZO0FBQ2hCLFlBQUksV0FBVyxHQUFHLEdBQUcsS0FBSyxRQUFRLElBQUksS0FBSyxTQUFTLEVBQUU7QUFDdEQsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUdBLGlCQUFXLEtBQUssS0FBSyxTQUFTO0FBQzVCLFlBQUksS0FBSztBQUNULFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsUUFBUSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzFDLFlBQUksY0FBYyxFQUFFO0FBQ3BCLFlBQUksY0FBYyxLQUFLLElBQUksR0FBRyxFQUFFLEtBQUs7QUFDckMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUNYLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxpQkFBVyxLQUFLLEtBQUssV0FBVztBQUM5QixZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsRUFBRSxLQUFLLENBQUM7QUFDbEQsWUFBSSxZQUFZLEVBQUU7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxRQUFRLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDMUMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLGFBQU8sb0JBQW9CLFVBQVUsS0FBSyxhQUFhO0FBQUEsSUFDekQ7QUFBQSxFQUNGOzs7QUMzTEEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDMWJPLE1BQU0sa0JBQU4sTUFBc0I7QUFBQSxJQUNuQjtBQUFBLElBQ0EsWUFBWTtBQUFBLElBQ1osYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLE1BQ2xCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFhLG9CQUFtQztBQUM5QyxXQUFLLE1BQU0sT0FBTztBQUNsQixVQUFJLENBQUMsS0FBSyxXQUFXO0FBQ25CLGFBQUssWUFBWTtBQUNqQixjQUFNLEtBQUssTUFBTSxLQUFLO0FBQUEsVUFDcEIsS0FBSztBQUFBLFFBQ1AsQ0FBQztBQUFBLE1BQ0g7QUFDQSxVQUFJLENBQUMsS0FBSyxZQUFZO0FBQ3BCLGFBQUssYUFBYTtBQUNsQixhQUFLLE1BQU0sUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ3JFO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBbUI7QUFDeEIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsSUFFTyxhQUFzQjtBQUMzQixXQUFLLE1BQU0sT0FBTztBQUNsQixZQUFNLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDcEMsVUFBSSxDQUFDLFNBQVMsQ0FBQyxLQUFLLFlBQVk7QUFDOUIsYUFBSyxLQUFLLGtCQUFrQjtBQUFBLE1BQzlCO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLFNBQ04sTUFDQSxVQUNBLE1BQ0EsUUFDQSxXQUFXLEdBQ1gsYUFDTTtBQUNOLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixVQUFJLENBQUMsT0FBTyxDQUFDLE9BQU8sS0FBSyxNQUFNLFFBQVEsRUFBRztBQUUxQyxZQUFNLFFBQVEsSUFBSSxjQUFjO0FBQ2hDLFlBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBRTVCLFVBQUksT0FBTztBQUNYLFVBQUksVUFBVSxlQUFlLE1BQU0sS0FBSztBQUN4QyxVQUFJLGFBQWE7QUFDZixZQUFJLFVBQVUsNkJBQTZCLGFBQWEsUUFBUSxRQUFRO0FBQUEsTUFDMUU7QUFFQSxXQUFLLEtBQUssZUFBZSxNQUFRLEtBQUs7QUFDdEMsV0FBSyxLQUFLLHdCQUF3QixRQUFRLFFBQVEsS0FBSztBQUN2RCxXQUFLLEtBQUssNkJBQTZCLE1BQVEsUUFBUSxRQUFRO0FBRS9ELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxHQUFHO0FBRWhCLFVBQUksTUFBTSxLQUFLO0FBQ2YsVUFBSSxLQUFLLFFBQVEsV0FBVyxJQUFJO0FBQUEsSUFDbEM7QUFBQSxJQUVPLGNBQW9CO0FBQ3pCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFdBQUssU0FBUyxLQUFLLE9BQU8sWUFBWSxNQUFNLEdBQUcsR0FBRztBQUFBLElBQ3BEO0FBQUEsSUFFTyxxQkFBMkI7QUFDaEMsV0FBSyxNQUFNLE9BQU87QUFDbEIsV0FBSyxTQUFTLFFBQVEsTUFBTSxRQUFRLE1BQU0sQ0FBQztBQUMzQyxXQUFLLFNBQVMsS0FBSyxNQUFNLFlBQVksTUFBTSxJQUFJO0FBQUEsSUFDakQ7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixXQUFLLE1BQU0sT0FBTztBQUVsQixXQUFLLFNBQVMsS0FBSyxNQUFNLFFBQVEsS0FBSyxHQUFHLEdBQUc7QUFDNUMsV0FBSyxTQUFTLEtBQUssTUFBTSxRQUFRLE1BQU0sTUFBTSxHQUFHO0FBQUEsSUFDbEQ7QUFBQSxJQUVPLG9CQUEwQjtBQUMvQixXQUFLLE1BQU0sT0FBTztBQUVsQixZQUFNLFFBQVEsQ0FBQyxLQUFPLFFBQVEsUUFBUSxRQUFRLEdBQUs7QUFDbkQsWUFBTSxRQUFRLENBQUMsR0FBRyxRQUFRO0FBQ3hCLGFBQUssU0FBUyxHQUFHLE1BQU0sTUFBTSxNQUFNLElBQUksYUFBYSxRQUFRLE1BQU0sTUFBTSxLQUFLO0FBQUEsTUFDL0UsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGVBQXFCO0FBQzFCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFdBQUssU0FBUyxLQUFLLE1BQU0sWUFBWSxNQUFNLEdBQUcsR0FBRztBQUNqRCxXQUFLLFNBQVMsUUFBUSxNQUFNLFFBQVEsTUFBTSxJQUFJO0FBQUEsSUFDaEQ7QUFBQSxJQUVPLHNCQUE0QjtBQUNqQyxXQUFLLE1BQU0sT0FBTztBQUNsQixXQUFLLFNBQVMsS0FBSyxNQUFNLFlBQVksS0FBSyxHQUFHLEdBQUc7QUFDaEQsV0FBSyxTQUFTLEtBQUssTUFBTSxZQUFZLEtBQUssTUFBTSxNQUFNO0FBQUEsSUFDeEQ7QUFBQSxJQUVPLGtCQUF3QjtBQUM3QixXQUFLLE1BQU0sT0FBTztBQUNsQixZQUFNLFVBQVUsQ0FBQyxRQUFRLFFBQVEsUUFBUSxNQUFNO0FBQy9DLGNBQVEsUUFBUSxDQUFDLEdBQUcsUUFBUTtBQUMxQixhQUFLLFNBQVMsR0FBRyxLQUFLLFlBQVksS0FBSyxNQUFNLElBQUk7QUFBQSxNQUNuRCxDQUFDO0FBQ0QsV0FBSyxTQUFTLFFBQVEsS0FBSyxRQUFRLE1BQU0sSUFBSTtBQUFBLElBQy9DO0FBQUEsRUFDRjs7O0FDeEhPLE1BQU0sbUJBQW9DO0FBQUEsSUFDL0M7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFVBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sVUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixVQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFVBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sVUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixVQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGtCQUFxRDtBQUFBLElBQ2hFLGdCQUFnQjtBQUFBLE1BQ2QsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLFFBQ1Y7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLE1BQ0EsWUFBWTtBQUFBLFFBQ1Y7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxvQkFBb0I7QUFBQSxNQUNsQixJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsUUFDVjtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxZQUFZO0FBQUEsUUFDVjtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0Esd0JBQXdCO0FBQUEsTUFDdEIsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLFFBQ1Y7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLE1BQ0EsWUFBWTtBQUFBLFFBQ1Y7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxlQUFlO0FBQUEsTUFDYixJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsUUFDVjtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxZQUFZO0FBQUEsUUFDVjtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxhQUFhO0FBQUEsSUFDZjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGdCQUErQjtBQUFBLElBQzFDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixhQUFhO0FBQUEsTUFDYixPQUFPO0FBQUEsTUFDUCxVQUNFO0FBQUEsTUFDRixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixhQUFhO0FBQUEsTUFDYixlQUFlO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixNQUFNLENBQUM7QUFBQSxNQUNQLFVBQVU7QUFBQSxRQUNSO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixTQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLFdBQVc7QUFBQSxVQUNYLGlCQUFpQjtBQUFBO0FBQUEsVUFDakIsU0FDRTtBQUFBLFVBQ0YsUUFBUTtBQUFBLFlBQ047QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLFlBQ2Q7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLHFCQUNFO0FBQUEsVUFDRixpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0Esb0JBQ0U7QUFBQSxVQUNGLGNBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsV0FBVztBQUFBLFVBQ1gsaUJBQWlCO0FBQUEsVUFDakIsU0FDRTtBQUFBLFVBQ0YsUUFBUTtBQUFBLFlBQ047QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxZQUNkO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxxQkFDRTtBQUFBLFVBQ0YsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLG9CQUNFO0FBQUEsVUFDRixjQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLFdBQVc7QUFBQSxVQUNYLGlCQUFpQjtBQUFBLFVBQ2pCLFNBQ0U7QUFBQSxVQUNGLFFBQVE7QUFBQSxZQUNOO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxZQUFZO0FBQUEsWUFDZDtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EscUJBQ0U7QUFBQSxVQUNGLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxvQkFDRTtBQUFBLFVBQ0YsY0FDRTtBQUFBLFFBQ0o7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRUE7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLGFBQWE7QUFBQSxNQUNiLE9BQU87QUFBQSxNQUNQLFVBQ0U7QUFBQSxNQUNGLGVBQWU7QUFBQSxNQUNmLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxNQUNmLE1BQU07QUFBQSxRQUNKO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixTQUFTO0FBQUEsVUFDVCxZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFFBQVE7QUFBQSxVQUNSLFNBQVM7QUFBQSxVQUNULFlBQVk7QUFBQSxVQUNaLFdBQVc7QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUFBLE1BQ0EsVUFBVTtBQUFBLFFBQ1I7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLFNBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsV0FBVztBQUFBLFVBQ1gsaUJBQWlCO0FBQUEsVUFDakIsU0FDRTtBQUFBLFVBQ0YsUUFBUTtBQUFBLFlBQ047QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxZQUNkO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxxQkFDRTtBQUFBLFVBQ0YsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLG9CQUNFO0FBQUEsVUFDRixjQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLFdBQVc7QUFBQSxVQUNYLGlCQUFpQjtBQUFBLFVBQ2pCLFNBQ0U7QUFBQSxVQUNGLFFBQVE7QUFBQSxZQUNOO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxZQUFZO0FBQUEsWUFDZDtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EscUJBQ0U7QUFBQSxVQUNGLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxvQkFDRTtBQUFBLFVBQ0YsY0FDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixXQUFXO0FBQUEsVUFDWCxpQkFBaUI7QUFBQSxVQUNqQixTQUNFO0FBQUEsVUFDRixRQUFRO0FBQUEsWUFDTjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLFlBQ2Q7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLHFCQUNFO0FBQUEsVUFDRixpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0Esb0JBQ0U7QUFBQSxVQUNGLGNBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsV0FBVztBQUFBLFVBQ1gsaUJBQWlCO0FBQUEsVUFDakIsU0FDRTtBQUFBLFVBQ0YsUUFBUTtBQUFBLFlBQ047QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxZQUNkO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxxQkFDRTtBQUFBLFVBQ0YsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLG9CQUNFO0FBQUEsVUFDRixjQUNFO0FBQUEsUUFDSjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osYUFBYTtBQUFBLE1BQ2IsT0FBTztBQUFBLE1BQ1AsVUFDRTtBQUFBLE1BQ0YsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsZUFBZTtBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsZUFBZTtBQUFBLE1BQ2YsTUFBTTtBQUFBLFFBQ0o7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFFBQVE7QUFBQSxVQUNSLFNBQVM7QUFBQSxVQUNULFlBQVk7QUFBQSxVQUNaLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsU0FBUztBQUFBLFVBQ1QsWUFBWTtBQUFBLFVBQ1osV0FBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsUUFDUjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsU0FDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixXQUFXO0FBQUEsVUFDWCxpQkFBaUI7QUFBQSxVQUNqQixTQUNFO0FBQUEsVUFDRixRQUFRO0FBQUEsWUFDTjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxZQUFZO0FBQUEsWUFDZDtBQUFBLFVBQ0Y7QUFBQSxVQUNBLHFCQUNFO0FBQUEsVUFDRixpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0Esb0JBQ0U7QUFBQSxVQUNGLGNBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsV0FBVztBQUFBLFVBQ1gsaUJBQWlCO0FBQUEsVUFDakIsU0FDRTtBQUFBLFVBQ0YsUUFBUTtBQUFBLFlBQ047QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxZQUNkO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxxQkFDRTtBQUFBLFVBQ0YsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLG9CQUNFO0FBQUEsVUFDRixjQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLFdBQVc7QUFBQSxVQUNYLGlCQUFpQjtBQUFBLFVBQ2pCLFNBQ0U7QUFBQSxVQUNGLFFBQVE7QUFBQSxZQUNOO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxZQUFZO0FBQUEsWUFDZDtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EscUJBQ0U7QUFBQSxVQUNGLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxvQkFDRTtBQUFBLFVBQ0YsY0FDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixXQUFXO0FBQUEsVUFDWCxpQkFBaUI7QUFBQSxVQUNqQixTQUNFO0FBQUEsVUFDRixRQUFRO0FBQUEsWUFDTjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLFlBQ2Q7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLHFCQUNFO0FBQUEsVUFDRixpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0Esb0JBQ0U7QUFBQSxVQUNGLGNBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsV0FBVztBQUFBLFVBQ1gsaUJBQWlCO0FBQUEsVUFDakIsU0FDRTtBQUFBLFVBQ0YsUUFBUTtBQUFBLFlBQ047QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxZQUNkO0FBQUEsVUFDRjtBQUFBLFVBQ0EscUJBQ0U7QUFBQSxVQUNGLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxvQkFDRTtBQUFBLFVBQ0YsY0FDRTtBQUFBLFFBQ0o7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRUE7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLGFBQWE7QUFBQSxNQUNiLE9BQU87QUFBQSxNQUNQLFVBQ0U7QUFBQSxNQUNGLGVBQWU7QUFBQSxNQUNmLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxNQUNmLE1BQU07QUFBQSxRQUNKO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixTQUFTO0FBQUEsVUFDVCxZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFFBQVE7QUFBQSxVQUNSLFNBQVM7QUFBQSxVQUNULFlBQVk7QUFBQSxVQUNaLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsU0FBUztBQUFBLFVBQ1QsWUFBWTtBQUFBLFVBQ1osV0FBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsUUFDUjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsU0FDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixXQUFXO0FBQUEsVUFDWCxpQkFBaUI7QUFBQSxVQUNqQixTQUNFO0FBQUEsVUFDRixRQUFRO0FBQUEsWUFDTjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLFlBQ2Q7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLHFCQUNFO0FBQUEsVUFDRixpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0Esb0JBQ0U7QUFBQSxVQUNGLGNBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sYUFBYTtBQUFBLFVBQ2IsZUFBZTtBQUFBLFVBQ2YsV0FBVztBQUFBLFVBQ1gsaUJBQWlCO0FBQUEsVUFDakIsU0FDRTtBQUFBLFVBQ0YsUUFBUTtBQUFBLFlBQ047QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxZQUNkO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxxQkFDRTtBQUFBLFVBQ0YsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLG9CQUNFO0FBQUEsVUFDRixjQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLFdBQVc7QUFBQSxVQUNYLGlCQUFpQjtBQUFBLFVBQ2pCLFNBQ0U7QUFBQSxVQUNGLFFBQVE7QUFBQSxZQUNOO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxZQUFZO0FBQUEsWUFDZDtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EscUJBQ0U7QUFBQSxVQUNGLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxvQkFDRTtBQUFBLFVBQ0YsY0FDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixXQUFXO0FBQUEsVUFDWCxpQkFBaUI7QUFBQSxVQUNqQixTQUNFO0FBQUEsVUFDRixRQUFRO0FBQUEsWUFDTjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLFlBQ2Q7QUFBQSxVQUNGO0FBQUEsVUFDQSxxQkFDRTtBQUFBLFVBQ0YsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EsaUJBQWlCO0FBQUEsWUFDZjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLG9CQUNFO0FBQUEsVUFDRixjQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLGFBQWE7QUFBQSxVQUNiLGVBQWU7QUFBQSxVQUNmLFdBQVc7QUFBQSxVQUNYLGlCQUFpQjtBQUFBLFVBQ2pCLFNBQ0U7QUFBQSxVQUNGLFFBQVE7QUFBQSxZQUNOO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxZQUFZO0FBQUEsWUFDZDtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0EscUJBQ0U7QUFBQSxVQUNGLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLGlCQUFpQjtBQUFBLFlBQ2Y7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxvQkFDRTtBQUFBLFVBQ0YsY0FDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixNQUFNO0FBQUEsVUFDTixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixXQUFXO0FBQUEsVUFDWCxpQkFBaUI7QUFBQSxVQUNqQixTQUNFO0FBQUEsVUFDRixRQUFRO0FBQUEsWUFDTjtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLFlBQ2Q7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0Y7QUFBQSxVQUNBLHFCQUNFO0FBQUEsVUFDRixpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxNQUFNO0FBQUEsY0FDTixVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsTUFBTTtBQUFBLGNBQ04sVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsVUFDQSxpQkFBaUI7QUFBQSxZQUNmO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFVBQ0Esb0JBQ0U7QUFBQSxVQUNGLGNBQ0U7QUFBQSxRQUNKO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxOENBLE1BQU0sY0FBYztBQUVwQixNQUFNLG1CQUFrQztBQUFBLElBQ3RDLG9CQUFvQixDQUFDO0FBQUEsSUFDckIsY0FBYyxDQUFDO0FBQUEsSUFDZixXQUFXO0FBQUEsRUFDYjtBQUVBLFdBQVMsV0FBVyxLQUFxQjtBQUN2QyxXQUFPLElBQ0osUUFBUSxNQUFNLE9BQU8sRUFDckIsUUFBUSxNQUFNLE1BQU0sRUFDcEIsUUFBUSxNQUFNLE1BQU0sRUFDcEIsUUFBUSxNQUFNLFFBQVEsRUFDdEIsUUFBUSxNQUFNLE9BQU87QUFBQSxFQUMxQjtBQUVBLE1BQU0sc0JBQU4sTUFBMEI7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxTQUFxQjtBQUFBLElBQ3JCLGFBQWE7QUFBQSxJQUNiLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLFdBQVc7QUFBQSxJQUNYLFNBQVM7QUFBQSxJQUVULGdCQUFrRCxvQkFBSSxJQUFJO0FBQUEsSUFDMUQsaUJBQThCLG9CQUFJLElBQUk7QUFBQSxJQUN0QyxjQUFjO0FBQUEsSUFDZCxrQkFBa0I7QUFBQSxJQUNsQixZQUFZO0FBQUEsSUFDWixtQkFBbUI7QUFBQSxJQUVuQixZQUE0QjtBQUFBLE1BQ2xDLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGNBQWM7QUFBQSxNQUNkLGNBQWM7QUFBQSxNQUNkLGVBQWU7QUFBQSxNQUNmLHNCQUFzQjtBQUFBLElBQ3hCO0FBQUEsSUFFUSxlQUF5QztBQUFBLElBQ3pDLGNBQTJCLG9CQUFJLElBQUk7QUFBQSxJQUNuQyxlQUFlO0FBQUEsSUFDZixTQUFrRSxDQUFDO0FBQUEsSUFDbkUsY0FBYztBQUFBLElBRWQsV0FBMEIsRUFBRSxHQUFHLGlCQUFpQjtBQUFBLElBQ2hELFFBQVE7QUFBQSxJQUNSLGdCQUFnQjtBQUFBLElBQ2hCLG9CQUFvQjtBQUFBLElBQ3BCLGdCQUFnQjtBQUFBLElBRXhCLGNBQWM7QUFDWixZQUFNLE1BQU0sU0FBUyxlQUFlLEtBQUs7QUFDekMsWUFBTSxTQUFTLFNBQVMsZUFBZSxXQUFXO0FBQ2xELFVBQUksQ0FBQyxPQUFPLENBQUMsUUFBUTtBQUNuQixjQUFNLElBQUksTUFBTSwwQ0FBMEM7QUFBQSxNQUM1RDtBQUVBLFdBQUssUUFBUTtBQUNiLFdBQUssVUFBVSxJQUFJLGNBQWMsTUFBTTtBQUN2QyxXQUFLLFFBQVEsSUFBSSxnQkFBZ0I7QUFDakMsV0FBSyxnQkFBZ0IsT0FBTyxhQUFhLG1CQUFtQixFQUFFLFdBQVc7QUFFekUsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxLQUFLLGdCQUFnQjtBQUMxQixXQUFLLE9BQU87QUFDWixXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRUEsTUFBYyxrQkFBaUM7QUFDN0MsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNLFVBQXlCLGFBQWEsZ0JBQWdCO0FBQzFFLFlBQUksU0FBUyxNQUFNLFFBQVEsTUFBTSxZQUFZLEdBQUc7QUFDOUMsZUFBSyxXQUFXO0FBQUEsWUFDZCxvQkFBb0IsTUFBTSxzQkFBc0IsQ0FBQztBQUFBLFlBQ2pELGNBQWMsTUFBTSxnQkFBZ0IsQ0FBQztBQUFBLFlBQ3JDLFdBQVcsT0FBTyxNQUFNLGNBQWMsV0FBVyxNQUFNLFlBQVk7QUFBQSxVQUNyRTtBQUNBLGNBQUksS0FBSyxXQUFXLFNBQVM7QUFDM0IsaUJBQUssT0FBTztBQUFBLFVBQ2Q7QUFBQSxRQUNGO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixXQUFLLFVBQVUsYUFBYSxLQUFLLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxNQUFDLENBQUM7QUFBQSxJQUMzRDtBQUFBLElBRUEsSUFBWSxnQkFBNkI7QUFDdkMsYUFBTyxjQUFjLEtBQUssVUFBVSxLQUFLLGNBQWMsQ0FBQztBQUFBLElBQzFEO0FBQUEsSUFFUSxxQkFBOEI7QUFDcEMsYUFBTyxLQUFLLFVBQVUsS0FBSyxnQkFBZ0IsS0FBSyxpQkFBaUIsUUFBUSxLQUFLLFdBQVc7QUFBQSxJQUMzRjtBQUFBLElBRVEsdUJBQTZCO0FBQ25DLFlBQU0sT0FBTztBQUNiLGFBQU8sT0FBTztBQUFBLFFBQ1osSUFBSSxRQUEyQjtBQUM3QixnQkFBTSxpQkFBaUIsS0FBSyxjQUFjLFNBQVMsT0FBTyxDQUFDLE1BQU0sQ0FBQyxFQUFFLGFBQWE7QUFDakYsZ0JBQU0sZ0JBQWdCLGVBQWU7QUFBQSxZQUNuQyxDQUFDLE1BQU0sS0FBSyxjQUFjLElBQUksRUFBRSxFQUFFLEdBQUcsV0FBVztBQUFBLFVBQ2xELEVBQUU7QUFDRixpQkFBTztBQUFBLFlBQ0wsUUFBUSxLQUFLO0FBQUEsWUFDYixPQUFPLEtBQUs7QUFBQSxZQUNaLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLEtBQUssUUFBUSxFQUFFLENBQUM7QUFBQSxZQUM3QyxPQUFPLEtBQUssTUFBTSxLQUFLLEtBQUs7QUFBQSxZQUM1QixVQUFVLEtBQUssTUFBTSxLQUFLLFFBQVE7QUFBQSxZQUNsQyxZQUFZLEtBQUs7QUFBQSxZQUNqQjtBQUFBLFlBQ0EsYUFBYSxlQUFlO0FBQUEsWUFDNUIsUUFBUSxDQUFDLEdBQUcsS0FBSyxTQUFTLFlBQVk7QUFBQSxZQUN0QyxRQUFRLEtBQUssbUJBQW1CO0FBQUEsWUFDaEMsUUFBUTtBQUFBLGNBQ04sbUJBQW1CLEtBQUssVUFBVTtBQUFBLGNBQ2xDLGVBQWUsS0FBSyxVQUFVO0FBQUEsY0FDOUIsY0FBYyxLQUFLLGVBQWU7QUFBQSxZQUNwQztBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJLFNBQXVCO0FBQ3pCLGdCQUFNLE9BQU8sSUFBSTtBQUNqQixjQUFJLFlBQVksS0FBSyxJQUFJLEdBQUcsT0FBTztBQUNuQyxpQkFBTyxZQUFZLE1BQVE7QUFDekIsa0JBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxTQUFTO0FBQ25DLGlCQUFLLGVBQWUsRUFBRTtBQUN0Qix5QkFBYTtBQUFBLFVBQ2Y7QUFDQSxlQUFLLGlCQUFpQjtBQUFBLFFBQ3hCO0FBQUEsUUFDQSxRQUFjO0FBQ1osZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFNBQWU7QUFDYixlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsV0FBVyxPQUFxQjtBQUM5QixnQkFBTSxVQUFVLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxjQUFjLFNBQVMsR0FBRyxLQUFLLENBQUM7QUFDckUsZUFBSyxXQUFXLFNBQVMsS0FBSztBQUFBLFFBQ2hDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEVBQUUsUUFBUSxVQUFVO0FBQ3RCLGNBQUksS0FBSyxjQUFjO0FBQ3JCLGlCQUFLLGVBQWU7QUFDcEIsaUJBQUssTUFBTSxZQUFZO0FBQ3ZCLGlCQUFLLE9BQU87QUFDWjtBQUFBLFVBQ0Y7QUFDQSxjQUFJLEtBQUssY0FBYztBQUNyQixpQkFBSyxjQUFjO0FBQ25CO0FBQUEsVUFDRjtBQUNBLGNBQUksS0FBSyxVQUFVLFdBQVc7QUFDNUIsaUJBQUssVUFBVSxZQUFZO0FBQzNCLGlCQUFLLE1BQU0sWUFBWTtBQUN2QixpQkFBSyxPQUFPO0FBQUEsVUFDZDtBQUFBLFFBQ0Y7QUFFQSxZQUFJLEtBQUssV0FBVyxhQUFhLENBQUMsS0FBSyxtQkFBbUIsR0FBRztBQUMzRCxjQUFJLEVBQUUsUUFBUSxlQUFlLEVBQUUsUUFBUSxnQkFBZ0IsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDckYsY0FBRSxlQUFlO0FBQ2pCLGlCQUFLLG1CQUFtQixDQUFDO0FBQ3pCO0FBQUEsVUFDRjtBQUNBLGNBQUksRUFBRSxRQUFRLGFBQWEsRUFBRSxRQUFRLGVBQWUsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDbEYsY0FBRSxlQUFlO0FBQ2pCLGlCQUFLLG1CQUFtQixFQUFFO0FBQzFCO0FBQUEsVUFDRjtBQUNBLGVBQUssRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLFFBQVEsQ0FBQyxLQUFLLFVBQVUsV0FBVztBQUNyRSxjQUFFLGVBQWU7QUFDakIsaUJBQUssbUJBQW1CLENBQUM7QUFDekI7QUFBQSxVQUNGO0FBRUEsY0FBSSxLQUFLLFVBQVUsV0FBVztBQUM1QixrQkFBTSxNQUFNLENBQUMsS0FBSyxLQUFLLEdBQUcsRUFBRSxRQUFRLEVBQUUsR0FBRztBQUN6QyxnQkFBSSxPQUFPLEdBQUc7QUFDWixvQkFBTSxVQUFVLEtBQUssWUFBWSxLQUFLLFVBQVUsU0FBUztBQUN6RCxrQkFBSSxDQUFDLFFBQVM7QUFDZCxrQkFBSSxLQUFLLFVBQVUsU0FBUyxLQUFLLFFBQVEsa0JBQWtCLEdBQUcsR0FBRztBQUMvRCxxQkFBSyxxQkFBcUIsU0FBUyxRQUFRLGdCQUFnQixHQUFHLEVBQUUsRUFBRTtBQUFBLGNBQ3BFLFdBQVcsS0FBSyxVQUFVLFNBQVMsS0FBSyxRQUFRLGtCQUFrQixHQUFHLEdBQUc7QUFDdEUscUJBQUsscUJBQXFCLFNBQVMsUUFBUSxnQkFBZ0IsR0FBRyxFQUFFLEVBQUU7QUFBQSxjQUNwRTtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLG1CQUFtQixLQUFtQjtBQUM1QyxZQUFNLFNBQVMsS0FBSyxjQUFjLFNBQVMsT0FBTyxDQUFDLE1BQU07QUFDdkQsY0FBTSxLQUFLLEtBQUssY0FBYyxJQUFJLEVBQUUsRUFBRTtBQUN0QyxlQUFPLE1BQU0sR0FBRyxXQUFXLEdBQUcsV0FBVztBQUFBLE1BQzNDLENBQUM7QUFDRCxVQUFJLE9BQU8sV0FBVyxFQUFHO0FBQ3pCLFVBQUksQ0FBQyxLQUFLLFVBQVUsV0FBVztBQUM3QixhQUFLLGNBQWMsT0FBTyxDQUFDLEVBQUUsRUFBRTtBQUMvQjtBQUFBLE1BQ0Y7QUFDQSxZQUFNLFNBQVMsT0FBTyxVQUFVLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxVQUFVLFNBQVM7QUFDeEUsWUFBTSxXQUFXLFNBQVMsTUFBTSxPQUFPLFVBQVUsT0FBTztBQUN4RCxXQUFLLGNBQWMsT0FBTyxPQUFPLEVBQUUsRUFBRTtBQUFBLElBQ3ZDO0FBQUEsSUFFUSxZQUFrQjtBQUN4QixXQUFLLGdCQUFnQixZQUFZLElBQUk7QUFDckMsWUFBTSxPQUFPLENBQUMsUUFBZ0I7QUFDNUIsY0FBTSxTQUFTLE1BQU0sS0FBSyxpQkFBaUI7QUFDM0MsYUFBSyxnQkFBZ0I7QUFDckIsY0FBTSxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQztBQUUzQyxhQUFLLGVBQWUsRUFBRTtBQUN0QixhQUFLLFFBQVEsT0FBTztBQUNwQixhQUFLLFFBQVEsc0JBQXNCLElBQUk7QUFBQSxNQUN6QztBQUNBLFdBQUssUUFBUSxzQkFBc0IsSUFBSTtBQUFBLElBQ3pDO0FBQUEsSUFFUSxlQUFlLElBQWtCO0FBQ3ZDLFdBQUssUUFBUSxZQUFZLEtBQUssUUFBUTtBQUN0QyxXQUFLLFFBQVEsT0FBTyxFQUFFO0FBRXRCLFVBQUksS0FBSyxtQkFBbUIsRUFBRztBQUUvQixZQUFNLFNBQVMsS0FBSztBQUdwQixVQUFJLGFBQWE7QUFDakIsaUJBQVcsT0FBTyxPQUFPLE1BQU07QUFDN0IsWUFBSSxLQUFLLGVBQWUsSUFBSSxJQUFJLEVBQUUsR0FBRztBQUNuQyx1QkFBYSxLQUFLLElBQUksTUFBTSxhQUFhLElBQUksU0FBUztBQUFBLFFBQ3hEO0FBQUEsTUFDRjtBQUdBLFVBQUksb0JBQW9CO0FBQ3hCLFVBQUksYUFBYTtBQUNqQixpQkFBVyxLQUFLLE9BQU8sVUFBVTtBQUMvQixjQUFNLEtBQUssS0FBSyxjQUFjLElBQUksRUFBRSxFQUFFO0FBQ3RDLFlBQUksTUFBTSxHQUFHLFdBQVcsR0FBRyxXQUFXLFVBQVU7QUFDOUM7QUFDQSx5QkFBZSxFQUFFLG1CQUFtQixLQUFLO0FBQUEsUUFDM0M7QUFBQSxNQUNGO0FBRUEsVUFBSSxhQUFhLEdBQUc7QUFDbEIsYUFBSyxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssUUFBUSxhQUFhLEVBQUU7QUFDckQsWUFBSSxLQUFLLFNBQVMsR0FBRztBQUNuQixlQUFLLFFBQVE7QUFDYixlQUFLLFdBQVc7QUFDaEIsZUFBSyxTQUFTO0FBQ2QsZUFBSyxNQUFNLG9CQUFvQjtBQUMvQixlQUFLLE9BQU87QUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBR0EsVUFBSSxPQUFPLGtCQUFrQixLQUFLLEtBQUssY0FBYyxLQUFLLGlCQUFpQjtBQUN6RSxjQUFNLFdBQVcsS0FBSyxJQUFJLE1BQU0sVUFBVTtBQUMxQyxhQUFLLGFBQWEsS0FBSztBQUN2QixZQUFJLEtBQUssYUFBYSxHQUFHO0FBQ3ZCLGVBQUssZ0JBQWdCO0FBQUEsUUFDdkI7QUFBQSxNQUNGO0FBR0EsWUFBTSxhQUFhLEtBQUssc0JBQXNCLGlCQUFpQjtBQUMvRCxXQUFLLGFBQWEsYUFBYSxLQUFLLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxHQUFHO0FBRXBFLFdBQUsscUJBQXFCO0FBQzFCLFVBQUksS0FBSyxxQkFBcUIsS0FBSztBQUNqQyxhQUFLLG9CQUFvQjtBQUN6QixhQUFLLGlCQUFpQjtBQUFBLE1BQ3hCO0FBQUEsSUFDRjtBQUFBLElBRVEsc0JBQXNCLG1CQUFtQztBQUMvRCxZQUFNLGNBQWMsS0FBSyxjQUFjLFNBQVMsT0FBTyxDQUFDLE1BQU0sQ0FBQyxFQUFFLGFBQWEsRUFBRTtBQUNoRixZQUFNLFdBQVcsS0FBSyxjQUFjLFNBQVM7QUFBQSxRQUMzQyxDQUFDLE1BQU0sQ0FBQyxFQUFFLGlCQUFpQixLQUFLLGNBQWMsSUFBSSxFQUFFLEVBQUUsR0FBRyxXQUFXO0FBQUEsTUFDdEUsRUFBRTtBQUNGLFlBQU0sUUFBUSxjQUFjLElBQUksV0FBVyxjQUFjO0FBQ3pELFlBQU0sV0FBVyxLQUFLLGVBQWUsT0FBTztBQUM1QyxZQUFNLGNBQWMsb0JBQW9CO0FBQ3hDLGFBQU8sS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssS0FBSyxRQUFRLEtBQUssV0FBVyxXQUFXLENBQUM7QUFBQSxJQUM3RTtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsWUFBTSxhQUFhLFNBQVMsZUFBZSxlQUFlO0FBQzFELFlBQU0sY0FBYyxTQUFTLGVBQWUsZ0JBQWdCO0FBQzVELFlBQU0saUJBQWlCLFNBQVMsZUFBZSxtQkFBbUI7QUFDbEUsWUFBTSxnQkFBZ0IsU0FBUyxlQUFlLGtCQUFrQjtBQUNoRSxZQUFNLGFBQWEsU0FBUyxlQUFlLGVBQWU7QUFFMUQsWUFBTSxlQUFlLEtBQUssTUFBTSxLQUFLLEtBQUs7QUFDMUMsVUFBSSxXQUFZLFlBQVcsY0FBYyxHQUFHLFlBQVk7QUFDeEQsVUFBSSxhQUFhO0FBQ2Ysb0JBQVksTUFBTSxRQUFRLEdBQUcsWUFBWTtBQUN6QyxvQkFBWSxVQUFVLE9BQU8sUUFBUSxlQUFlLEVBQUU7QUFBQSxNQUN4RDtBQUVBLFlBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxRQUFRO0FBQ3JDLFVBQUksZ0JBQWdCO0FBQ2xCLHVCQUFlLE1BQU0sT0FBTyxHQUFHLElBQUk7QUFBQSxNQUNyQztBQUNBLFVBQUksZUFBZTtBQUNqQixzQkFBYyxjQUFjLEtBQUssYUFBYSxJQUFJO0FBQ2xELHNCQUFjLE1BQU0sUUFBUSxRQUFRLEtBQUssWUFBWSxRQUFRLEtBQUssWUFBWTtBQUFBLE1BQ2hGO0FBRUEsVUFBSSxjQUFjLEtBQUssY0FBYyxrQkFBa0IsS0FBSyxLQUFLLGNBQWMsS0FBSyxpQkFBaUI7QUFDbkcsbUJBQVcsY0FBYyxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxLQUFLLFNBQVMsQ0FBQyxDQUFDO0FBQUEsTUFDNUU7QUFBQSxJQUNGO0FBQUEsSUFFUSxhQUFhLE1BQXNCO0FBQ3pDLFVBQUksUUFBUSxHQUFJLFFBQU87QUFDdkIsVUFBSSxRQUFRLEdBQUksUUFBTztBQUN2QixVQUFJLFFBQVEsR0FBSSxRQUFPO0FBQ3ZCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxZQUFZLElBQTRDO0FBQzlELFVBQUksQ0FBQyxHQUFJLFFBQU87QUFDaEIsYUFBTyxLQUFLLGNBQWMsU0FBUyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUFBLElBQzVEO0FBQUEsSUFFTyxXQUFXLE9BQWUsYUFBYSxNQUFZO0FBQ3hELFdBQUssYUFBYSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksY0FBYyxTQUFTLEdBQUcsS0FBSyxDQUFDO0FBQ3ZFLFlBQU0sU0FBUyxLQUFLO0FBRXBCLFdBQUssU0FBUztBQUNkLFdBQUssUUFBUSxPQUFPO0FBQ3BCLFdBQUssV0FBVztBQUNoQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxrQkFBa0IsT0FBTyxTQUFTLE9BQU8sQ0FBQyxLQUFLLE1BQU0sS0FBSyxJQUFJLEtBQUssRUFBRSxhQUFhLENBQUMsR0FBRyxDQUFDO0FBQzVGLFdBQUssWUFBWSxPQUFPO0FBQ3hCLFdBQUssZUFBZSxNQUFNO0FBQzFCLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssWUFBWTtBQUFBLFFBQ2YsV0FBVztBQUFBLFFBQ1gsTUFBTTtBQUFBLFFBQ04sY0FBYztBQUFBLFFBQ2QsY0FBYztBQUFBLFFBQ2QsY0FBYztBQUFBLFFBQ2QsZUFBZTtBQUFBLFFBQ2Ysc0JBQXNCO0FBQUEsTUFDeEI7QUFFQSxXQUFLLGNBQWMsTUFBTTtBQUN6QixpQkFBVyxLQUFLLE9BQU8sVUFBVTtBQUMvQixjQUFNLFVBQVUsRUFBRSxhQUFhO0FBQy9CLGFBQUssY0FBYyxJQUFJLEVBQUUsSUFBSTtBQUFBLFVBQzNCLElBQUksRUFBRTtBQUFBLFVBQ04sU0FBUyxFQUFFLGlCQUFpQixZQUFZO0FBQUEsVUFDeEMsUUFBUSxFQUFFLGdCQUFnQixZQUFZO0FBQUEsVUFDdEMsaUJBQWlCO0FBQUEsUUFDbkIsQ0FBQztBQUFBLE1BQ0g7QUFFQSxVQUNFLGNBQ0EsQ0FBQyxPQUFPLGNBQ1IsT0FBTyxpQkFDUCxDQUFDLEtBQUssWUFBWSxJQUFJLE9BQU8sYUFBYSxHQUMxQztBQUNBLGFBQUssZUFBZSxnQkFBZ0IsT0FBTyxhQUFhLEtBQUs7QUFBQSxNQUMvRCxPQUFPO0FBQ0wsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFFQSxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsVUFBSSxLQUFLLGNBQWM7QUFDckIsYUFBSyxZQUFZLElBQUksS0FBSyxhQUFhLEVBQUU7QUFDekMsYUFBSyxlQUFlO0FBQ3BCLGFBQUssTUFBTSxZQUFZO0FBQ3ZCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFBQSxJQUNGO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsV0FBSztBQUNMLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFVBQUksYUFBYTtBQUNqQixpQkFBVyxLQUFLLE9BQU8sVUFBVTtBQUMvQixhQUFLLEVBQUUsYUFBYSxPQUFPLEtBQUssYUFBYTtBQUMzQyxnQkFBTSxLQUFLLEtBQUssY0FBYyxJQUFJLEVBQUUsRUFBRTtBQUN0QyxjQUFJLE1BQU0sQ0FBQyxHQUFHLFNBQVM7QUFDckIsZUFBRyxVQUFVO0FBQ2I7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxXQUFLLFlBQVksT0FBTztBQUN4QixVQUFJLGFBQWEsR0FBRztBQUNsQixhQUFLLE1BQU0sb0JBQW9CO0FBQy9CLGFBQUssUUFBUSxpQkFBaUI7QUFDOUIsYUFBSztBQUFBLFVBQ0gsb0JBQW9CLFVBQVUsZUFBZSxlQUFlLElBQUksVUFBVSxTQUFTO0FBQUEsVUFDbkY7QUFBQSxRQUNGO0FBQ0EsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQWMsV0FBeUI7QUFDN0MsWUFBTSxLQUFLLEtBQUssY0FBYyxJQUFJLFNBQVM7QUFDM0MsVUFBSSxDQUFDLE1BQU0sR0FBRyxXQUFXLFNBQVU7QUFFbkMsV0FBSyxNQUFNLFlBQVk7QUFDdkIsV0FBSyxZQUFZO0FBQUEsUUFDZjtBQUFBLFFBQ0EsTUFBTTtBQUFBLFFBQ04sY0FBYyxLQUFLLGNBQWMsY0FBYyxjQUFjLFVBQ3pELGtGQUNBO0FBQUEsUUFDSixjQUFjO0FBQUEsUUFDZCxjQUFjO0FBQUEsUUFDZCxlQUFlO0FBQUEsUUFDZixzQkFBc0I7QUFBQSxNQUN4QjtBQUNBLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLGlCQUFpQixTQUFzQixTQUF1QjtBQUNwRSxZQUFNLFFBQVEsUUFBUSxRQUFRLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxPQUFPO0FBQzFELFVBQUksQ0FBQyxTQUFTLENBQUMsTUFBTSxVQUFXO0FBRWhDLFVBQUksTUFBTSxZQUFZO0FBQ3BCLGFBQUssTUFBTSxtQkFBbUI7QUFDOUIsYUFBSyxTQUFTO0FBQ2QsYUFBSyxVQUFVLE9BQU87QUFDdEIsYUFBSyxVQUFVLGVBQWU7QUFDOUIsYUFBSyxVQUFVLGVBQ2IsUUFBUSx1QkFBdUI7QUFDakMsYUFBSyxVQUFVLGVBQWU7QUFDOUIsa0JBQVUsVUFBVSxFQUFFO0FBQUEsTUFDeEIsT0FBTztBQUNMLGFBQUssTUFBTSxlQUFlO0FBQzFCLGFBQUs7QUFDTCxhQUFLLFVBQVUsZUFBZTtBQUM5QixhQUFLLFVBQVUsZUFDYixNQUFNLFlBQVk7QUFDcEIsYUFBSyxVQUFVLGVBQWU7QUFBQSxNQUNoQztBQUNBLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLHFCQUFxQixTQUFzQixVQUF3QjtBQUN6RSxZQUFNLE1BQU0sUUFBUSxpQkFBaUIsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLFFBQVE7QUFDbEUsVUFBSSxDQUFDLElBQUs7QUFFVixVQUFJLElBQUksV0FBVztBQUNqQixhQUFLLE1BQU0sbUJBQW1CO0FBQzlCLGFBQUssU0FBUztBQUNkLGFBQUssVUFBVSxPQUFPO0FBQ3RCLGFBQUssVUFBVSxnQkFBZ0I7QUFDL0IsYUFBSyxVQUFVLHVCQUF1QixJQUFJO0FBQzFDLGFBQUssVUFBVSxlQUFlLElBQUk7QUFDbEMsYUFBSyxVQUFVLGVBQWU7QUFDOUIsa0JBQVUsVUFBVSxFQUFFO0FBQUEsTUFDeEIsT0FBTztBQUNMLGFBQUssTUFBTSxlQUFlO0FBQzFCLGFBQUs7QUFDTCxhQUFLLFVBQVUsZ0JBQWdCO0FBQy9CLGFBQUssVUFBVSxlQUFlLElBQUk7QUFDbEMsYUFBSyxVQUFVLGVBQWU7QUFDOUIsWUFBSSxDQUFDLEtBQUssY0FBYyxZQUFZO0FBQ2xDLGVBQUssUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLFFBQVEsQ0FBQztBQUFBLFFBQ3pDO0FBQUEsTUFDRjtBQUNBLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLHFCQUFxQixTQUFzQixVQUF3QjtBQUN6RSxZQUFNLE1BQU0sUUFBUSxpQkFBaUIsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLFFBQVE7QUFDbEUsVUFBSSxDQUFDLElBQUs7QUFFVixVQUFJLElBQUksV0FBVztBQUNqQixhQUFLLDhCQUE4QixPQUFPO0FBQUEsTUFDNUMsT0FBTztBQUNMLGFBQUssTUFBTSxlQUFlO0FBQzFCLGFBQUs7QUFDTCxhQUFLLFVBQVUsZ0JBQWdCO0FBQy9CLGFBQUssVUFBVSxlQUFlLElBQUk7QUFDbEMsYUFBSyxVQUFVLGVBQWU7QUFDOUIsWUFBSSxDQUFDLEtBQUssY0FBYyxZQUFZO0FBQ2xDLGVBQUssUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLFFBQVEsQ0FBQztBQUFBLFFBQ3pDO0FBQ0EsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLDhCQUE4QixTQUE0QjtBQUNoRSxZQUFNLEtBQUssS0FBSyxjQUFjLElBQUksUUFBUSxFQUFFO0FBQzVDLFVBQUksQ0FBQyxHQUFJO0FBRVQsU0FBRyxTQUFTO0FBQ1osU0FBRyxrQkFBa0I7QUFFckIsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixXQUFLLFFBQVEsVUFBVSxNQUFNLElBQUk7QUFDakMsZ0JBQVUsVUFBVSxFQUFFO0FBRXRCLFdBQUssU0FBUztBQUNkLFdBQUssUUFBUSxLQUFLLElBQUksS0FBSyxLQUFLLFFBQVEsRUFBRTtBQUMxQyxXQUFLLFdBQVcsS0FBSyxJQUFJLEtBQUssS0FBSyxXQUFXLEVBQUU7QUFFaEQsV0FBSyxZQUFZO0FBQUEsUUFDZixXQUFXO0FBQUEsUUFDWCxNQUFNO0FBQUEsUUFDTixjQUFjO0FBQUEsUUFDZCxjQUFjO0FBQUEsUUFDZCxjQUFjO0FBQUEsUUFDZCxlQUFlO0FBQUEsUUFDZixzQkFBc0I7QUFBQSxNQUN4QjtBQUVBLFdBQUssVUFBVSxlQUFlLFFBQVEsTUFBTSx1Q0FBa0MsUUFBUTtBQUd0RixZQUFNLG1CQUFtQixLQUFLLGNBQWMsU0FBUyxLQUFLLENBQUMsTUFBTTtBQUMvRCxjQUFNLEtBQUssS0FBSyxjQUFjLElBQUksRUFBRSxFQUFFO0FBQ3RDLGVBQU8sTUFBTSxHQUFHLFdBQVcsR0FBRyxXQUFXO0FBQUEsTUFDM0MsQ0FBQztBQUVELFVBQUksQ0FBQyxvQkFBb0IsS0FBSyxjQUFjLEtBQUssaUJBQWlCO0FBQ2hFLGFBQUssWUFBWSxLQUFLLElBQUksS0FBSyxXQUFXLEdBQUc7QUFBQSxNQUMvQztBQUVBLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssT0FBTztBQUVaLGFBQU8sV0FBVyxNQUFNO0FBQ3RCLFdBQUcsa0JBQWtCO0FBQUEsTUFDdkIsR0FBRyxJQUFJO0FBQUEsSUFDVDtBQUFBLElBRVEsVUFBVSxPQUFxQjtBQUNyQyxVQUFJLEtBQUssZUFBZSxJQUFJLEtBQUssRUFBRztBQUNwQyxZQUFNLE1BQU0sS0FBSyxjQUFjLEtBQUssS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEtBQUs7QUFDOUQsVUFBSSxDQUFDLElBQUs7QUFFVixXQUFLLGVBQWUsSUFBSSxLQUFLO0FBQzdCLFdBQUssTUFBTSxhQUFhO0FBQ3hCLFdBQUssUUFBUSxTQUFTLE1BQU0sSUFBSTtBQUNoQyxnQkFBVSxVQUFVLEVBQUU7QUFFdEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxRQUFRLEtBQUssSUFBSSxLQUFLLEtBQUssUUFBUSxJQUFJLFVBQVU7QUFDdEQsV0FBSyxXQUFXLEtBQUssSUFBSSxLQUFLLEtBQUssV0FBVyxFQUFFO0FBRWhELFdBQUssVUFBVSxXQUFXLElBQUksTUFBTSxPQUFPLElBQUksVUFBVSxpQ0FBaUMsUUFBUTtBQUNsRyxXQUFLLHNCQUFzQjtBQUMzQixXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSx3QkFBOEI7QUFDcEMsWUFBTSxTQUFTLEtBQUs7QUFDcEIsWUFBTSxvQkFBb0IsT0FBTyxTQUM5QixPQUFPLENBQUMsTUFBTSxDQUFDLEVBQUUsYUFBYSxFQUM5QixNQUFNLENBQUMsTUFBTSxLQUFLLGNBQWMsSUFBSSxFQUFFLEVBQUUsR0FBRyxXQUFXLGFBQWE7QUFFdEUsVUFBSSxDQUFDLGtCQUFtQjtBQUd4QixVQUFJLEtBQUssUUFBUSxPQUFPLGVBQWUsS0FBSyxlQUFlLE9BQU8sT0FBTyxLQUFLLFFBQVE7QUFDcEYsYUFBSztBQUFBLFVBQ0gsMEVBQTBFLE9BQU8sV0FBVztBQUFBLFVBQzVGO0FBQUEsUUFDRjtBQUNBO0FBQUEsTUFDRjtBQUdBLFdBQUssUUFBUSxLQUFLLElBQUksS0FBSyxPQUFPLE9BQU8sV0FBVztBQUNwRCxXQUFLLFdBQVc7QUFDaEIsV0FBSyxTQUFTO0FBRWQsVUFBSSxDQUFDLEtBQUssU0FBUyxtQkFBbUIsU0FBUyxPQUFPLEVBQUUsR0FBRztBQUN6RCxhQUFLLFNBQVMsbUJBQW1CLEtBQUssT0FBTyxFQUFFO0FBQUEsTUFDakQ7QUFDQSxVQUFJLENBQUMsS0FBSyxTQUFTLGFBQWEsU0FBUyxPQUFPLFNBQVMsR0FBRztBQUMxRCxhQUFLLFNBQVMsYUFBYSxLQUFLLE9BQU8sU0FBUztBQUFBLE1BQ2xEO0FBQ0EsVUFBSSxLQUFLLFFBQVEsS0FBSyxTQUFTLFdBQVc7QUFDeEMsYUFBSyxTQUFTLFlBQVksS0FBSztBQUFBLE1BQ2pDO0FBQ0EsV0FBSyxnQkFBZ0I7QUFFckIsV0FBSyxNQUFNLGdCQUFnQjtBQUMzQixXQUFLLFFBQVEsVUFBVSxLQUFLLElBQUk7QUFDaEMsV0FBSyxTQUFTLEtBQUssZUFBZSxjQUFjLFNBQVMsSUFBSSxZQUFZO0FBQUEsSUFDM0U7QUFBQSxJQUVRLFVBQVUsTUFBYyxNQUErQjtBQUM3RCxZQUFNLEtBQUssS0FBSztBQUNoQixXQUFLLE9BQU8sS0FBSyxFQUFFLElBQUksTUFBTSxLQUFLLENBQUM7QUFDbkMsVUFBSSxLQUFLLE9BQU8sU0FBUyxHQUFHO0FBQzFCLGFBQUssT0FBTyxNQUFNO0FBQUEsTUFDcEI7QUFDQSxXQUFLLGFBQWE7QUFDbEIsYUFBTyxXQUFXLE1BQU07QUFDdEIsYUFBSyxTQUFTLEtBQUssT0FBTyxPQUFPLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUNuRCxhQUFLLGFBQWE7QUFBQSxNQUNwQixHQUFHLElBQUk7QUFBQSxJQUNUO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixVQUFJLFlBQVksU0FBUyxlQUFlLGlCQUFpQjtBQUN6RCxVQUFJLENBQUMsV0FBVztBQUNkLG9CQUFZLFNBQVMsY0FBYyxLQUFLO0FBQ3hDLGtCQUFVLEtBQUs7QUFDZixrQkFBVSxZQUFZO0FBQ3RCLGlCQUFTLEtBQUssWUFBWSxTQUFTO0FBQUEsTUFDckM7QUFDQSxnQkFBVSxZQUFZLEtBQUssT0FDeEIsSUFBSSxDQUFDLE1BQU0scUJBQXFCLEVBQUUsU0FBUyxTQUFTLFNBQVMsRUFBRSxLQUFLLFdBQVcsRUFBRSxJQUFJLENBQUMsUUFBUSxFQUM5RixLQUFLLEVBQUU7QUFBQSxJQUNaO0FBQUE7QUFBQSxJQUdRLFNBQWU7QUFDckIsVUFBSSxLQUFLLFdBQVcsU0FBUztBQUMzQixhQUFLLE1BQU0sWUFBWSxLQUFLLGVBQ3hCLEtBQUssb0JBQW9CLElBQ3pCLEtBQUssa0JBQWtCO0FBQzNCLGFBQUssZ0JBQWdCO0FBQ3JCO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxjQUFjO0FBQ3JCLGFBQUssTUFBTSxZQUFZLEtBQUssa0JBQWtCLEtBQUssWUFBWTtBQUMvRCxhQUFLLG1CQUFtQjtBQUN4QjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssY0FBYztBQUNyQixhQUFLLE1BQU0sWUFBWSxLQUFLLG9CQUFvQjtBQUNoRCxhQUFLLG1CQUFtQjtBQUN4QjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssV0FBVyxpQkFBaUI7QUFDbkMsYUFBSyxNQUFNLFlBQVksS0FBSyx5QkFBeUI7QUFDckQsYUFBSyxtQkFBbUI7QUFDeEI7QUFBQSxNQUNGO0FBQ0EsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixhQUFLLE1BQU0sWUFBWSxLQUFLLG1CQUFtQjtBQUMvQyxhQUFLLG1CQUFtQjtBQUN4QjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssV0FBVyxZQUFZO0FBQzlCLGFBQUssTUFBTSxZQUFZLEtBQUssb0JBQW9CO0FBQ2hELGFBQUssbUJBQW1CO0FBQ3hCO0FBQUEsTUFDRjtBQUVBLFdBQUssTUFBTSxZQUFZO0FBQUEsUUFDbkIsS0FBSyxhQUFhLENBQUM7QUFBQTtBQUFBLFVBRWpCLEtBQUssa0JBQWtCLENBQUM7QUFBQSxVQUN4QixLQUFLLHNCQUFzQixDQUFDO0FBQUE7QUFBQTtBQUlsQyxXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGlCQUFpQjtBQUFBLElBQ3hCO0FBQUEsSUFFUSxvQkFBNEI7QUFDbEMsWUFBTSxhQUFhLEtBQUssU0FBUyxhQUFhO0FBQzlDLFlBQU0sY0FBYyxjQUFjO0FBQ2xDLFlBQU0sYUFBYSxLQUFLLGdCQUFnQixRQUFRO0FBRWhELGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsc0JBcUJXLFVBQVU7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxrQkFpQmQsYUFBYSxJQUNULFdBQVcsVUFBVSxJQUFJLFdBQVcscUNBQ3BDLGlFQUNOO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGtCQU1FLGFBQWEsS0FBSyxhQUFhLGNBQWMsd0JBQXdCLGtCQUFrQjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU1qRyxLQUFLLGVBQWUsS0FBSyxvQkFBb0IsSUFBSSxFQUFFO0FBQUE7QUFBQSxJQUV6RDtBQUFBLElBRVEsZUFBdUI7QUFDN0IsWUFBTSxTQUFTLEtBQUs7QUFDcEIsWUFBTSxRQUFRLEtBQUssTUFBTSxRQUFRO0FBQ2pDLFlBQU0sZUFBZSxLQUFLLE1BQU0sS0FBSyxLQUFLO0FBQzFDLFlBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxRQUFRO0FBRXJDLGFBQU87QUFBQTtBQUFBO0FBQUEsaURBR3NDLE9BQU8sV0FBVyxJQUFJLGNBQWMsTUFBTTtBQUFBLDBDQUNqRCxXQUFXLE9BQU8sS0FBSyxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUEscUVBSUcsT0FBTyxXQUFXO0FBQUE7QUFBQTtBQUFBLDJEQUc1QixZQUFZO0FBQUE7QUFBQTtBQUFBLDZDQUcxQixlQUFlLEtBQUssU0FBUyxFQUFFLHNDQUFzQyxZQUFZO0FBQUEsNkRBQ2pFLE9BQU8sV0FBVyxtQkFBbUIsT0FBTyxXQUFXO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsZ0ZBT3BDLElBQUk7QUFBQTtBQUFBO0FBQUEsK0RBR3JCLEtBQUssYUFBYSxJQUFJLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxvQkFPbEUsS0FBSyxTQUFTLGFBQWEsTUFBTSxJQUFJLGNBQWMsTUFBTTtBQUFBO0FBQUE7QUFBQSxpRkFHSSxRQUFRLGlCQUFpQixZQUFZO0FBQUEsY0FDeEcsUUFBUSxVQUFVLE9BQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS3JDO0FBQUEsSUFFUSxvQkFBNEI7QUFDbEMsWUFBTSxTQUFTLEtBQUs7QUFDcEIsWUFBTSxjQUFjLE9BQU8sU0FBUyxPQUFPLENBQUMsTUFBTSxDQUFDLEVBQUUsYUFBYSxFQUFFO0FBQ3BFLFlBQU0sV0FBVyxPQUFPLFNBQVM7QUFBQSxRQUMvQixDQUFDLE1BQU0sQ0FBQyxFQUFFLGlCQUFpQixLQUFLLGNBQWMsSUFBSSxFQUFFLEVBQUUsR0FBRyxXQUFXO0FBQUEsTUFDdEUsRUFBRTtBQUVGLFlBQU0sZUFBZSxPQUFPLEtBQUssT0FBTyxDQUFDLE1BQU0sS0FBSyxlQUFlLElBQUksRUFBRSxFQUFFLENBQUM7QUFDNUUsWUFBTSxXQUFXLE9BQU8sa0JBQWtCLEtBQUssS0FBSyxjQUFjLEtBQUs7QUFDdkUsWUFBTSxPQUFPLEtBQUssZ0JBQWdCLFFBQVE7QUFFMUMsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBLDZDQUlrQyxXQUFXLE9BQU8sS0FBSyxDQUFDO0FBQUE7QUFBQSxtREFFbEIsUUFBUSxJQUFJLFdBQVc7QUFBQSxnQkFFMUQsV0FDSSw2REFBNkQsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLEtBQUssU0FBUyxDQUFDLENBQUMsYUFDbkcsRUFDTjtBQUFBLGdCQUVFLGFBQWEsU0FBUyxJQUNsQiwrQ0FBNEMsYUFBYSxNQUFNLFlBQy9ELEVBQ047QUFBQTtBQUFBO0FBQUEsMENBRzRCLFdBQVcsT0FBTyxRQUFRLENBQUM7QUFBQSxZQUV6RCxhQUFhLFNBQVMsSUFDbEI7QUFBQSxvQkFDSSxhQUNDO0FBQUEsUUFDQyxDQUFDLE1BQU07QUFBQTtBQUFBO0FBQUEsMENBR2EsV0FBVyxFQUFFLE1BQU0sQ0FBQyxjQUFjLFdBQVcsRUFBRSxPQUFPLENBQUM7QUFBQTtBQUFBO0FBQUEsTUFHN0UsRUFDQyxLQUFLLEVBQUUsQ0FBQztBQUFBLDBCQUViLEVBQ047QUFBQTtBQUFBO0FBQUEsVUFJQSxPQUFPLEtBQUssU0FBUyxJQUNqQjtBQUFBO0FBQUE7QUFBQSx3Q0FHMEIsSUFBSTtBQUFBO0FBQUE7QUFBQSxvQkFHeEIsT0FBTyxLQUFLLElBQUksQ0FBQyxNQUFNLEtBQUssZ0JBQWdCLENBQUMsQ0FBQyxFQUFFLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSx3QkFHOUQsRUFDTjtBQUFBO0FBQUE7QUFBQSxZQUdJLE9BQU8sU0FDTixPQUFPLENBQUMsTUFBTSxLQUFLLGNBQWMsSUFBSSxFQUFFLEVBQUUsR0FBRyxPQUFPLEVBQ25ELElBQUksQ0FBQyxNQUFNLEtBQUssa0JBQWtCLENBQUMsQ0FBQyxFQUNwQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBLElBSW5CO0FBQUEsSUFFUSxnQkFBZ0IsS0FBNkI7QUFDbkQsWUFBTSxPQUFPLEtBQUssZUFBZSxJQUFJLElBQUksRUFBRTtBQUMzQyxhQUFPO0FBQUE7QUFBQSx5QkFFYyxPQUFPLFNBQVMsRUFBRTtBQUFBO0FBQUEsdUJBRXBCLElBQUksRUFBRTtBQUFBLHFCQUNSLE9BQU8sVUFBVSxNQUFNO0FBQUEsVUFDbEMsT0FBTyxhQUFhLEVBQUU7QUFBQSxpQkFDZixXQUFXLElBQUksT0FBTyxDQUFDO0FBQUE7QUFBQSxnQkFFeEIsT0FBTyxZQUFZLEdBQUcsSUFBSSxXQUFXLElBQUksTUFBTSxRQUFRLFlBQVksRUFBRSxDQUFDLENBQUM7QUFBQTtBQUFBO0FBQUEsSUFHckY7QUFBQSxJQUVRLGtCQUFrQixTQUE4QjtBQUN0RCxZQUFNLEtBQUssS0FBSyxjQUFjLElBQUksUUFBUSxFQUFFO0FBQzVDLFlBQU0sU0FBUyxJQUFJLFVBQVU7QUFDN0IsWUFBTSxhQUFhLEtBQUssVUFBVSxjQUFjLFFBQVE7QUFDeEQsWUFBTSxrQkFDSixLQUFLLGNBQWMsY0FDbkIsUUFBUSxPQUFPLFdBQ2YsV0FBVyxZQUNYLENBQUM7QUFDSCxZQUFNLE9BQU8sS0FBSyxnQkFBZ0IsUUFBUTtBQUUxQyxZQUFNLGNBQWM7QUFBQSxRQUNsQjtBQUFBLFFBQ0EsV0FBVyxZQUFZLGVBQWU7QUFBQSxRQUN0QyxhQUFhLGFBQWE7QUFBQSxRQUMxQixJQUFJLGtCQUFrQixxQkFBcUI7QUFBQSxRQUMzQyxrQkFBa0IsbUJBQW1CO0FBQUEsTUFDdkMsRUFDRyxPQUFPLE9BQU8sRUFDZCxLQUFLLEdBQUc7QUFFWCxZQUFNLFlBQ0osV0FBVyxXQUNQLHdEQUNBLFdBQVcsZ0JBQ1gsNERBQ0E7QUFFTixhQUFPO0FBQUE7QUFBQSxpQkFFTSxXQUFXO0FBQUEsMkJBQ0QsUUFBUSxFQUFFO0FBQUEsVUFDM0IsV0FBVyxXQUFXLCtCQUErQixFQUFFO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxnREFLakIsUUFBUSxXQUFXLGNBQWMsV0FBVyxRQUFRLE1BQU0sQ0FBQztBQUFBO0FBQUE7QUFBQSxrREFHekQsV0FBVyxRQUFRLE1BQU0sQ0FBQztBQUFBLGtEQUMxQixXQUFXLFFBQVEsSUFBSSxDQUFDO0FBQUE7QUFBQTtBQUFBLFlBRzlELFNBQVM7QUFBQTtBQUFBO0FBQUEsa0NBR2EsV0FBVyxRQUFRLE9BQU8sQ0FBQztBQUFBO0FBQUEsVUFHbkQsV0FBVyxXQUNQO0FBQUEsd0JBQ1UsYUFBYSxvQ0FBb0MsR0FBRyxJQUFJLGdDQUEyQjtBQUFBLHdCQUU3RixFQUNOO0FBQUE7QUFBQSxVQUdFLFdBQVcsZ0JBQ1A7QUFBQTtBQUFBO0FBQUEsb0JBR00sV0FBVyxRQUFRLHNCQUFzQixFQUFFLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQSxvQkFJNUMsV0FBVyxRQUFRLGdCQUFnQixFQUFFLENBQUM7QUFBQTtBQUFBLHdCQUc1QyxFQUNOO0FBQUE7QUFBQTtBQUFBLElBR047QUFBQSxJQUVRLHdCQUFnQztBQUN0QyxZQUFNLFVBQVUsS0FBSyxZQUFZLEtBQUssVUFBVSxTQUFTO0FBQ3pELFlBQU0sYUFBYSxVQUFVLGdCQUFnQjtBQUU3QyxVQUFJLENBQUMsU0FBUztBQUNaLGNBQU0sYUFBYSxLQUFLLGNBQWMsU0FBUyxLQUFLLENBQUMsTUFBTTtBQUN6RCxnQkFBTSxLQUFLLEtBQUssY0FBYyxJQUFJLEVBQUUsRUFBRTtBQUN0QyxpQkFBTyxNQUFNLEdBQUcsV0FBVyxHQUFHLFdBQVc7QUFBQSxRQUMzQyxDQUFDO0FBQ0QsY0FBTSxPQUFPLEtBQUssZ0JBQWdCLFFBQVE7QUFFMUMsY0FBTSxpQkFBaUIsS0FBSyxjQUFjO0FBRTFDLGVBQU87QUFBQTtBQUFBO0FBQUE7QUFBQSxvQkFJTyxpQkFBaUIsbUNBQWdDLG1CQUFtQjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxvQkFPeEUsa0JBQWtCLGFBQ2QsZ0NBQ0EsYUFDQSx3QkFDQSxtQkFDTjtBQUFBO0FBQUEsa0JBR0ksa0JBQWtCLGFBQ2Qsa0xBQ0EsYUFDQSxHQUFHLElBQUksWUFBWSxXQUFXLFdBQVcsTUFBTSxDQUFDLDZHQUNoRCxvRkFDTjtBQUFBO0FBQUEsZ0JBR0EsYUFDSSxzRUFBc0UsV0FBVyxFQUFFO0FBQUEsd0JBQy9FLGlCQUFpQixZQUFZLE9BQU8sR0FBRyxXQUFXLFdBQVcsTUFBTSxDQUFDO0FBQUEsaUNBRXhFLEVBQ047QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLE1BS1Y7QUFFQSxZQUFNLE9BQU8sS0FBSyxVQUFVO0FBRTVCLGFBQU87QUFBQSxvQ0FDeUIsVUFBVTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxrQ0FTWixTQUFTLElBQUksV0FBVyxNQUFNO0FBQUEsa0NBQzlCLFNBQVMsSUFBSSxXQUFXLE9BQU8sSUFBSSxTQUFTLEVBQUU7QUFBQSxrQ0FDOUMsU0FBUyxJQUFJLFdBQVcsRUFBRTtBQUFBO0FBQUE7QUFBQTtBQUFBLFlBSWhELEtBQUssMkJBQTJCLFNBQVMsSUFBSSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFJeEQ7QUFBQSxJQUVRLDJCQUEyQixTQUFzQixNQUF5QjtBQUNoRixZQUFNLGdCQUFnQixLQUFLLGNBQWMsY0FBYyxRQUFRLE9BQU87QUFDdEUsWUFBTSxPQUFPLEtBQUssZ0JBQWdCLFFBQVE7QUFFMUMsWUFBTSxlQUFlLEtBQUssVUFBVSxlQUNoQywrQkFBK0IsS0FBSyxVQUFVLFlBQVksS0FBSyxXQUFXLEtBQUssVUFBVSxZQUFZLENBQUMsV0FDdEc7QUFFSixVQUFJLFNBQVMsR0FBRztBQUNkLGVBQU87QUFBQTtBQUFBO0FBQUE7QUFBQSxnRUFJOEMsSUFBSTtBQUFBLGtCQUM3QyxXQUFXLFFBQVEsTUFBTSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxhQUsvQixRQUFRLFVBQVUsQ0FBQyxHQUNuQixJQUFJLENBQUMsTUFBTTtBQUNWLGdCQUFNLFVBQVU7QUFBQSxZQUNkO0FBQUEsWUFDQSxpQkFBaUIsRUFBRSxhQUFhLGNBQWM7QUFBQSxZQUM5QyxLQUFLLFVBQVUsaUJBQWlCLEVBQUUsS0FBSyxnQkFBZ0I7QUFBQSxVQUN6RCxFQUNHLE9BQU8sT0FBTyxFQUNkLEtBQUssR0FBRztBQUNYLGlCQUFPLGdCQUFnQixPQUFPLG9CQUFvQixFQUFFLEVBQUUsZ0NBQWdDLFdBQVcsRUFBRSxJQUFJLENBQUM7QUFBQSxRQUMxRyxDQUFDLEVBQ0EsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBO0FBQUEsVUFHWCxZQUFZO0FBQUE7QUFBQSxNQUVsQjtBQUVBLFVBQUksU0FBUyxHQUFHO0FBQ2QsZUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsa0JBS0ssV0FBVyxRQUFRLE1BQU0sQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBLFVBSWxDLFlBQVk7QUFBQTtBQUFBO0FBQUEsYUFHVCxRQUFRLG1CQUFtQixDQUFDLEdBQzVCO0FBQUEsVUFDQyxDQUFDLEtBQUssUUFBUTtBQUFBO0FBQUEsdUNBRVcsS0FBSyxVQUFVLGtCQUFrQixJQUFJLEtBQUssVUFBVSxFQUFFO0FBQUE7QUFBQSxzQ0FFdkQsSUFBSSxFQUFFO0FBQUE7QUFBQSw0QkFFaEIsTUFBTSxDQUFDLGNBQWMsV0FBVyxJQUFJLElBQUksQ0FBQztBQUFBO0FBQUE7QUFBQSxRQUd6RCxFQUNDLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBLE1BR2pCO0FBRUEsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFRSCxZQUFZO0FBQUE7QUFBQTtBQUFBLFdBR1QsUUFBUSxtQkFBbUIsQ0FBQyxHQUM1QjtBQUFBLFFBQ0MsQ0FBQyxLQUFLLFFBQVE7QUFBQTtBQUFBLHFDQUVXLEtBQUssVUFBVSxrQkFBa0IsSUFBSSxLQUFLLFVBQVUsRUFBRTtBQUFBO0FBQUEsb0NBRXZELElBQUksRUFBRTtBQUFBO0FBQUEsMEJBRWhCLE1BQU0sQ0FBQyxjQUFjLFdBQVcsSUFBSSxJQUFJLENBQUM7QUFBQTtBQUFBO0FBQUEsTUFHekQsRUFDQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQSxJQUdqQjtBQUFBLElBRVEsa0JBQWtCLFFBQW1DO0FBQzNELFlBQU0sVUFDSixPQUFPLFNBQVMsUUFDWixtQ0FDQSxPQUFPLFNBQVMsVUFDaEIsc0NBQ0E7QUFFTixhQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSwwQkFLZSxPQUFPO0FBQUEsc0NBQ0ssV0FBVyxPQUFPLEtBQUssQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBLDJGQUk2QixXQUFXLE9BQU8sUUFBUSxDQUFDO0FBQUEsY0FDeEcsT0FBTyxXQUFXLElBQUksQ0FBQyxNQUFNLHdCQUF3QixXQUFXLENBQUMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBLGdCQUVoRixPQUFPLFdBQVcsSUFBSSxDQUFDLE1BQU0sdUNBQWtDLFdBQVcsQ0FBQyxDQUFDLFFBQVEsRUFBRSxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBLG9GQUkxQixXQUFXLE9BQU8sV0FBVyxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUtoSDtBQUFBLElBRVEsc0JBQThCO0FBQ3BDLGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGNBY0csaUJBQWlCO0FBQUEsUUFDakIsQ0FBQyxVQUFVO0FBQUE7QUFBQSx3QkFFRCxXQUFXLE1BQU0sSUFBSSxDQUFDO0FBQUEsdUJBQ3ZCLFdBQVcsTUFBTSxRQUFRLENBQUM7QUFBQSxrREFDQyxXQUFXLE1BQU0sT0FBTyxDQUFDO0FBQUE7QUFBQTtBQUFBLE1BRy9ELEVBQUUsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBUXBCO0FBQUEsSUFFUSwyQkFBbUM7QUFDekMsWUFBTSxTQUFTLEtBQUs7QUFDcEIsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxxR0FZMEYsV0FBVyxPQUFPLFNBQVMsQ0FBQztBQUFBLGdFQUNqRSxXQUFXLE9BQU8sU0FBUyxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSx5Q0FLbkQsS0FBSyxNQUFNLEtBQUssS0FBSyxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUEseUNBSXRCLEtBQUssS0FBSztBQUFBO0FBQUE7QUFBQTtBQUFBLHlDQUlWLEtBQUssU0FBUyxhQUFhLE1BQU0sSUFBSSxjQUFjLE1BQU07QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsc0RBTTVDLFdBQVcsT0FBTyxhQUFhLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQVVwRjtBQUFBLElBRVEscUJBQTZCO0FBQ25DLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEseUZBWThFLGNBQWMsTUFBTTtBQUFBO0FBQUEseUNBRXBFLFdBQVcsT0FBTyxTQUFTLENBQUM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEseUNBTTVCLEtBQUssTUFBTSxLQUFLLEtBQUssQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBLHlDQUl0QixLQUFLLEtBQUs7QUFBQTtBQUFBO0FBQUE7QUFBQSx5Q0FJVixLQUFLLFNBQVMsYUFBYSxNQUFNLElBQUksY0FBYyxNQUFNO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFnQmhHO0FBQUEsSUFFUSxzQkFBOEI7QUFDcEMsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQXdCVDtBQUFBO0FBQUEsSUFHUSxrQkFBd0I7QUFDOUIsZUFBUyxlQUFlLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDekUsYUFBSyxLQUFLLE1BQU0sa0JBQWtCO0FBQ2xDLGFBQUssTUFBTSxZQUFZO0FBQ3ZCLGNBQU0saUJBQWlCLGNBQWM7QUFBQSxVQUNuQyxDQUFDLE1BQU0sQ0FBQyxLQUFLLFNBQVMsbUJBQW1CLFNBQVMsRUFBRSxFQUFFO0FBQUEsUUFDeEQ7QUFDQSxhQUFLLFdBQVcsa0JBQWtCLElBQUksaUJBQWlCLEdBQUcsSUFBSTtBQUFBLE1BQ2hFLENBQUM7QUFFRCxlQUFTLGVBQWUsb0JBQW9CLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUM3RSxhQUFLLEtBQUssTUFBTSxrQkFBa0I7QUFDbEMsYUFBSyxNQUFNLFlBQVk7QUFDdkIsYUFBSyxlQUFlO0FBQ3BCLGFBQUssT0FBTztBQUFBLE1BQ2QsQ0FBQztBQUVELFdBQUsscUJBQXFCO0FBQUEsSUFDNUI7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxlQUFTLGVBQWUsY0FBYyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDdkUsYUFBSyxNQUFNLFlBQVk7QUFDdkIsYUFBSyxlQUFlO0FBQ3BCLGFBQUssT0FBTztBQUFBLE1BQ2QsQ0FBQztBQUVELGVBQVMsZUFBZSxVQUFVLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNuRSxhQUFLLE1BQU0sV0FBVztBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkLENBQUM7QUFFRCxlQUFTLGVBQWUsa0JBQWtCLEdBQUcsaUJBQWlCLFNBQVMsQ0FBQyxNQUFNO0FBQzVFLGNBQU0sV0FBWSxFQUFFLGNBQThCLFFBQVE7QUFDMUQsWUFBSSxTQUFVLE1BQUssY0FBYyxRQUFRO0FBQUEsTUFDM0MsQ0FBQztBQUVELGVBQVMsZUFBZSxxQkFBcUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlFLGFBQUssTUFBTSxZQUFZO0FBQ3ZCLGFBQUssVUFBVSxZQUFZO0FBQzNCLGFBQUssT0FBTztBQUFBLE1BQ2QsQ0FBQztBQUdELFdBQUssTUFBTSxpQkFBOEIsc0JBQXNCLEVBQUUsUUFBUSxDQUFDLE9BQU87QUFDL0UsY0FBTSxLQUFLLEdBQUcsUUFBUTtBQUN0QixZQUFJLENBQUMsR0FBSTtBQUNULFdBQUcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLGNBQWMsRUFBRSxDQUFDO0FBQ3pELFdBQUcsaUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3BDLGNBQUksRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLEtBQUs7QUFDdEMsY0FBRSxlQUFlO0FBQ2pCLGlCQUFLLGNBQWMsRUFBRTtBQUFBLFVBQ3ZCO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSCxDQUFDO0FBR0QsV0FBSyxNQUFNLGlCQUFvQyxxQkFBcUIsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUNyRixjQUFNLFFBQVEsSUFBSSxRQUFRO0FBQzFCLFlBQUksQ0FBQyxNQUFPO0FBQ1osWUFBSSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxLQUFLLENBQUM7QUFDekQsWUFBSSxpQkFBaUIsYUFBYSxDQUFDLE1BQU07QUFDdkMsWUFBRSxjQUFjLFFBQVEsY0FBYyxLQUFLO0FBQUEsUUFDN0MsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUVELFlBQU0sV0FBVyxTQUFTLGVBQWUsY0FBYztBQUN2RCxVQUFJLFVBQVU7QUFDWixpQkFBUyxpQkFBaUIsWUFBWSxDQUFDLE1BQU07QUFDM0MsWUFBRSxlQUFlO0FBQUEsUUFDbkIsQ0FBQztBQUNELGlCQUFTLGlCQUFpQixRQUFRLENBQUMsTUFBTTtBQUN2QyxZQUFFLGVBQWU7QUFDakIsZ0JBQU0sUUFBUSxFQUFFLGNBQWMsUUFBUSxZQUFZO0FBQ2xELGNBQUksTUFBTyxNQUFLLFVBQVUsS0FBSztBQUFBLFFBQ2pDLENBQUM7QUFBQSxNQUNIO0FBR0EsWUFBTSxnQkFBZ0IsS0FBSyxZQUFZLEtBQUssVUFBVSxTQUFTO0FBQy9ELFVBQUksZUFBZTtBQUNqQixhQUFLLE1BQU0saUJBQThCLGlCQUFpQixFQUFFLFFBQVEsQ0FBQyxPQUFPO0FBQzFFLGdCQUFNLFVBQVUsR0FBRyxRQUFRO0FBQzNCLGNBQUksQ0FBQyxRQUFTO0FBQ2QsYUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssaUJBQWlCLGVBQWUsT0FBTyxDQUFDO0FBQ2hGLGFBQUcsaUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3BDLGdCQUFJLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxLQUFLO0FBQ3RDLGdCQUFFLGVBQWU7QUFDakIsbUJBQUssaUJBQWlCLGVBQWUsT0FBTztBQUFBLFlBQzlDO0FBQUEsVUFDRixDQUFDO0FBQUEsUUFDSCxDQUFDO0FBRUQsYUFBSyxNQUFNLGlCQUFvQyxvQkFBb0IsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUNwRixnQkFBTSxRQUFRLElBQUksUUFBUTtBQUMxQixjQUFJLENBQUMsTUFBTztBQUNaLGNBQUksaUJBQWlCLFNBQVMsTUFBTSxLQUFLLHFCQUFxQixlQUFlLEtBQUssQ0FBQztBQUFBLFFBQ3JGLENBQUM7QUFFRCxhQUFLLE1BQU0saUJBQW9DLG9CQUFvQixFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQ3BGLGdCQUFNLFFBQVEsSUFBSSxRQUFRO0FBQzFCLGNBQUksQ0FBQyxNQUFPO0FBQ1osY0FBSSxpQkFBaUIsU0FBUyxNQUFNLEtBQUsscUJBQXFCLGVBQWUsS0FBSyxDQUFDO0FBQUEsUUFDckYsQ0FBQztBQUFBLE1BQ0g7QUFHQSxlQUFTLGVBQWUsb0JBQW9CLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUM3RSxhQUFLLGNBQWM7QUFBQSxNQUNyQixDQUFDO0FBRUQsZUFBUyxlQUFlLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDekUsYUFBSyxNQUFNLFlBQVk7QUFDdkIsYUFBSyxXQUFXLEtBQUssYUFBYSxHQUFHLElBQUk7QUFBQSxNQUMzQyxDQUFDO0FBRUQsZUFBUyxlQUFlLGtCQUFrQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDM0UsYUFBSyxNQUFNLFlBQVk7QUFDdkIsYUFBSyxXQUFXLEtBQUssWUFBWSxLQUFLO0FBQUEsTUFDeEMsQ0FBQztBQUVELGVBQVMsZUFBZSxpQkFBaUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzFFLGFBQUssTUFBTSxZQUFZO0FBQ3ZCLGFBQUssV0FBVyxLQUFLLFlBQVksS0FBSztBQUFBLE1BQ3hDLENBQUM7QUFFRCxlQUFTLGVBQWUsZ0JBQWdCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN6RSxhQUFLLE1BQU0sWUFBWTtBQUN2QixhQUFLLFFBQVE7QUFDYixhQUFLLFdBQVcsR0FBRyxLQUFLO0FBQUEsTUFDMUIsQ0FBQztBQUVELGVBQVMsZUFBZSxnQkFBZ0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3pFLGFBQUssTUFBTSxZQUFZO0FBQ3ZCLGFBQUssU0FBUztBQUNkLGFBQUssT0FBTztBQUFBLE1BQ2QsQ0FBQztBQUVELFdBQUsscUJBQXFCO0FBQUEsSUFDNUI7QUFBQSxJQUVRLHVCQUE2QjtBQUNuQyxZQUFNLGdCQUFnQixNQUFNO0FBQzFCLGFBQUssZUFBZTtBQUNwQixhQUFLLE1BQU0sWUFBWTtBQUN2QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsZUFBUyxlQUFlLG9CQUFvQixHQUFHLGlCQUFpQixTQUFTLGFBQWE7QUFDdEYsZUFBUyxlQUFlLDJCQUEyQixHQUFHLGlCQUFpQixTQUFTLGFBQWE7QUFDN0YsZUFBUyxlQUFlLG1CQUFtQixHQUFHLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUM3RSxZQUFJLEVBQUUsV0FBVyxFQUFFLGNBQWUsZUFBYztBQUFBLE1BQ2xELENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjtBQUVBLFNBQU8saUJBQWlCLG9CQUFvQixNQUFNO0FBQ2hELFFBQUksb0JBQW9CO0FBQUEsRUFDMUIsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
