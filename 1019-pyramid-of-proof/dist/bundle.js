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
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "pyramid_of_proof_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_pyramid.mp3",
        pickup: "assets/audio/pickup.wav",
        lock: "assets/audio/lock.wav",
        discard: "assets/audio/discard.wav",
        shatter: "assets/audio/shatter.wav",
        wave: "assets/audio/wave.wav",
        tier_clear: "assets/audio/tier_clear.wav",
        lens: "assets/audio/lens.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };
  var sound = new SoundController();

  // src/canvas/PyramidRenderer.ts
  var PyramidRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    bgImg = null;
    demonImg = null;
    capstoneImg = null;
    particles = [];
    pulses = [];
    doubtWaves = [];
    shakeTime = 0;
    shakeMagnitude = 0;
    flashAlpha = 0;
    flashColor = "#f5c542";
    lockedBlocks = [];
    demonActive = false;
    demonBanished = false;
    mode = "title";
    pyramidCenterYRatio = 0.29;
    // Ambient floating dust motes
    motes = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
      for (let i = 0; i < 36; i++) {
        this.motes.push({
          x: i * 97.3 % 100,
          y: i * 53.7 % 100,
          r: 1.1 + i % 3 * 0.7,
          speed: 8e-3 + i % 5 * 4e-3,
          phase: i * 0.9
        });
      }
      this.loadImage("assets/backgrounds/observatory_bg.png", (img) => {
        this.bgImg = img;
      });
      this.loadImage("assets/sprites/demon_emblem.png", (img) => {
        this.demonImg = img;
      });
      this.loadImage("assets/sprites/prism_capstone.png", (img) => {
        this.capstoneImg = img;
      });
      this.resize();
    }
    loadImage(src, onLoad) {
      const img = new Image();
      img.onload = () => onLoad(img);
      img.src = src;
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.height < 460) {
        this.pyramidCenterYRatio = 0.27;
      } else if (this.width < 600) {
        this.pyramidCenterYRatio = 0.31;
      } else {
        this.pyramidCenterYRatio = 0.28;
      }
    }
    setMode(mode) {
      this.mode = mode;
    }
    setState(blocks, demonActive, demonBanished) {
      this.lockedBlocks = blocks;
      this.demonActive = demonActive;
      this.demonBanished = demonBanished;
    }
    getPyramidGeometry() {
      const cx = this.width * 0.5;
      const isShort = this.height < 460;
      const isPortrait = this.width < 600;
      let pyrHeight;
      if (this.mode === "title" || this.mode === "victory") {
        pyrHeight = Math.min(this.height * 0.42, this.width * 0.55, 300);
      } else if (isShort) {
        pyrHeight = Math.min(this.height * 0.34, 130);
      } else if (isPortrait) {
        pyrHeight = Math.min(this.height * 0.2, 165);
      } else {
        pyrHeight = Math.min(this.height * 0.31, 220);
      }
      const pyrWidth = pyrHeight * 1.56;
      const centerY = this.mode === "title" ? this.height * 0.46 : this.mode === "victory" ? this.height * 0.31 : this.height * this.pyramidCenterYRatio;
      const baseY = centerY + pyrHeight * 0.52;
      const rowHeight = pyrHeight / 4;
      return { cx, baseY, pyrWidth, pyrHeight, rowHeight };
    }
    triggerGoldenPulse(tierIndex, category, isCogito = false) {
      const { cx, baseY, rowHeight } = this.getPyramidGeometry();
      const y = baseY - (tierIndex + 0.5) * rowHeight;
      const accent = isCogito ? "#ffd97d" : category === "empirical" ? "#38e8ff" : "#b87aff";
      this.pulses.push({
        x: cx,
        y,
        radius: 16,
        maxRadius: isCogito ? 340 : 190,
        alpha: 0.95,
        color: "#f5c542",
        lineWidth: isCogito ? 5 : 3
      });
      this.pulses.push({
        x: cx,
        y,
        radius: 8,
        maxRadius: isCogito ? 260 : 140,
        alpha: 0.85,
        color: accent,
        lineWidth: 2
      });
      this.flashColor = "#f5c542";
      this.flashAlpha = isCogito ? 0.24 : 0.11;
      const count = isCogito ? 36 : 18;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.2;
        const spd = 70 + Math.random() * (isCogito ? 200 : 120);
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 60,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          size: 3 + Math.random() * 4,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 6,
          alpha: 1,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.45,
          color: i % 2 === 0 ? "#ffd97d" : accent,
          shape: "spark"
        });
      }
    }
    triggerShatter(originX, originY) {
      const { cx, baseY, pyrHeight } = this.getPyramidGeometry();
      const x = originX ?? cx;
      const y = originY ?? baseY - pyrHeight * 0.4;
      this.shakeTime = 0.42;
      this.shakeMagnitude = 11;
      this.flashColor = "#e86f7c";
      this.flashAlpha = 0.18;
      const colors = ["#e86f7c", "#ff9c47", "#ffd97d", "#94a3b8"];
      for (let i = 0; i < 26; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 110 + Math.random() * 240;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 50,
          y: y + (Math.random() - 0.5) * 30,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          size: 6 + Math.random() * 9,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 14,
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          color: colors[i % colors.length],
          shape: "shard"
        });
      }
    }
    triggerDiscardPuff(color) {
      const x = this.width * 0.5;
      const y = this.height * 0.65;
      for (let i = 0; i < 12; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 50 + Math.random() * 90;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: 3 + Math.random() * 3,
          angle: 0,
          vAngle: 3,
          alpha: 0.9,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.2,
          color,
          shape: "spark"
        });
      }
    }
    spawnDoubtWave() {
      const { baseY, pyrHeight } = this.getPyramidGeometry();
      const startY = Math.max(48, baseY - pyrHeight - 54);
      this.doubtWaves.push({
        y: startY,
        targetY: baseY + 24,
        speed: 135,
        alpha: 0.95,
        phase: Math.random() * Math.PI * 2,
        hitPyramid: false
      });
    }
    update(dt) {
      const clampedDt = Math.min(dt, 0.1);
      this.time += clampedDt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - clampedDt * 0.55);
      }
      for (const block of this.lockedBlocks) {
        if (block.lockAnim < 1) {
          block.lockAnim = Math.min(1, block.lockAnim + clampedDt * 3.2);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += (p.shape === "shard" ? 420 : 60) * clampedDt;
        p.angle += p.vAngle * clampedDt;
        p.alpha = 1 - p.life / p.maxLife;
      }
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const w = this.pulses[i];
        w.radius += (w.maxRadius - w.radius) * Math.min(1, clampedDt * 4.5) + 40 * clampedDt;
        w.alpha -= clampedDt * 1.25;
        if (w.alpha <= 0 || w.radius >= w.maxRadius) {
          this.pulses.splice(i, 1);
        }
      }
      const { cx, baseY, pyrHeight } = this.getPyramidGeometry();
      for (let i = this.doubtWaves.length - 1; i >= 0; i--) {
        const dw = this.doubtWaves[i];
        dw.y += dw.speed * clampedDt;
        dw.phase += clampedDt * 8;
        if (!dw.hitPyramid && dw.y >= baseY - pyrHeight * 0.55) {
          dw.hitPyramid = true;
          for (let k = 0; k < 10; k++) {
            this.particles.push({
              x: cx + (Math.random() - 0.5) * 140,
              y: dw.y,
              vx: (Math.random() - 0.5) * 110,
              vy: -40 - Math.random() * 80,
              size: 2.5 + Math.random() * 3,
              angle: 0,
              vAngle: 4,
              alpha: 0.9,
              life: 0,
              maxLife: 0.45,
              color: "#ffd97d",
              shape: "spark"
            });
          }
        }
        if (dw.y > dw.targetY) {
          dw.alpha -= clampedDt * 2.5;
        }
        if (dw.alpha <= 0) {
          this.doubtWaves.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      if (this.shakeTime > 0) {
        const intensity = this.shakeTime / 0.42 * this.shakeMagnitude;
        const sx = (Math.random() - 0.5) * 2 * intensity;
        const sy = (Math.random() - 0.5) * 2 * intensity;
        ctx.translate(sx, sy);
      }
      this.drawBackground(ctx);
      this.drawMotes(ctx);
      this.drawPyramid(ctx);
      if (this.demonActive && !this.demonBanished) {
        this.drawDemon(ctx);
      }
      this.drawDoubtWaves(ctx);
      this.drawPulses(ctx);
      this.drawParticles(ctx);
      if (this.flashAlpha > 5e-3) {
        ctx.fillStyle = this.flashColor;
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillRect(-20, -20, this.width + 40, this.height + 40);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    drawBackground(ctx) {
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.3,
        40,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.85
      );
      grad.addColorStop(0, "#16213e");
      grad.addColorStop(0.55, "#0e1529");
      grad.addColorStop(1, "#070b16");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
        const imgAspect = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const canvasAspect = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let drawX = 0;
        let drawY = 0;
        if (canvasAspect > imgAspect) {
          drawH = this.width / imgAspect;
          drawY = (this.height - drawH) * 0.5;
        } else {
          drawW = this.height * imgAspect;
          drawX = (this.width - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
        ctx.restore();
      }
      const vig = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        Math.min(this.width, this.height) * 0.25,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      vig.addColorStop(0, "rgba(11, 16, 32, 0.10)");
      vig.addColorStop(1, "rgba(6, 9, 20, 0.74)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawMotes(ctx) {
      ctx.save();
      for (const m of this.motes) {
        const mx = (m.x + this.time * m.speed * 18) % 100 * 0.01 * this.width;
        const my = (m.y - this.time * m.speed * 26 + 1e3) % 100 * 0.01 * this.height + Math.sin(this.time * 1.2 + m.phase) * 6;
        const alpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(this.time * 1.8 + m.phase));
        ctx.fillStyle = `rgba(255, 217, 125, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawPyramid(ctx) {
      const { cx, baseY, pyrWidth, pyrHeight, rowHeight } = this.getPyramidGeometry();
      const apexY = baseY - pyrHeight;
      ctx.save();
      const aura = ctx.createRadialGradient(
        cx,
        baseY - pyrHeight * 0.45,
        10,
        cx,
        baseY - pyrHeight * 0.45,
        pyrWidth * 0.75
      );
      const auraIntensity = this.mode === "victory" ? 0.34 : 0.16;
      aura.addColorStop(0, `rgba(245, 197, 66, ${auraIntensity})`);
      aura.addColorStop(0.55, "rgba(56, 232, 255, 0.07)");
      aura.addColorStop(1, "rgba(11, 16, 32, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, baseY - pyrHeight * 0.45, pyrWidth * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 197, 66, 0.18)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(cx, baseY - pyrHeight * 0.45, pyrHeight * 0.64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(245, 197, 66, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - pyrWidth * 0.58, baseY + 4);
      ctx.lineTo(cx + pyrWidth * 0.58, baseY + 4);
      ctx.stroke();
      const rowSlotCounts = [4, 3, 2, 1];
      for (let row = 0; row < 4; row++) {
        const slots = rowSlotCounts[row];
        const yBottom = baseY - row * rowHeight;
        const yTop = yBottom - rowHeight;
        const tBot = row / 4;
        const tTop = (row + 1) / 4;
        const halfWBot = pyrWidth * 0.5 * (1 - tBot);
        const halfWTop = pyrWidth * 0.5 * (1 - tTop);
        for (let slot = 0; slot < slots; slot++) {
          const f0 = slot / slots;
          const f1 = (slot + 1) / slots;
          const blX = cx - halfWBot + f0 * halfWBot * 2;
          const brX = cx - halfWBot + f1 * halfWBot * 2;
          const tlX = cx - halfWTop + f0 * halfWTop * 2;
          const trX = cx - halfWTop + f1 * halfWTop * 2;
          const pad = 2.5;
          const locked = this.lockedBlocks.find(
            (b) => b.tierIndex === row && b.slotIndex === slot
          );
          const titleDemo = this.mode === "title";
          ctx.beginPath();
          if (row === 3) {
            ctx.moveTo(cx, yTop + pad);
            ctx.lineTo(brX - pad, yBottom - pad);
            ctx.lineTo(blX + pad, yBottom - pad);
          } else {
            ctx.moveTo(tlX + pad, yTop + pad);
            ctx.lineTo(trX - pad, yTop + pad);
            ctx.lineTo(brX - pad, yBottom - pad);
            ctx.lineTo(blX + pad, yBottom - pad);
          }
          ctx.closePath();
          if (locked) {
            const anim = locked.lockAnim;
            const isEmp = locked.category === "empirical";
            const isCap = Boolean(locked.isCogito) || row === 3;
            const fillGrad = ctx.createLinearGradient(cx, yTop, cx, yBottom);
            if (isCap) {
              fillGrad.addColorStop(0, "#fff3b0");
              fillGrad.addColorStop(0.5, "#f5c542");
              fillGrad.addColorStop(1, "#c88a1e");
            } else if (isEmp) {
              fillGrad.addColorStop(0, "rgba(56, 232, 255, 0.85)");
              fillGrad.addColorStop(1, "rgba(18, 92, 138, 0.92)");
            } else {
              fillGrad.addColorStop(0, "rgba(184, 122, 255, 0.86)");
              fillGrad.addColorStop(1, "rgba(78, 38, 138, 0.94)");
            }
            ctx.save();
            ctx.globalAlpha = 0.25 + 0.75 * anim;
            ctx.fillStyle = fillGrad;
            ctx.fill();
            ctx.strokeStyle = isCap ? "#fff5c0" : "#f5c542";
            ctx.lineWidth = isCap ? 2.5 : 1.75;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            if (row === 3) {
              ctx.moveTo(cx, yTop + pad + 4);
              ctx.lineTo(cx, yBottom - pad - 4);
            } else {
              ctx.moveTo((tlX + trX) * 0.5, yTop + pad + 3);
              ctx.lineTo((blX + brX) * 0.5, yBottom - pad - 3);
            }
            ctx.stroke();
            ctx.restore();
            if (row === 3 && this.capstoneImg && this.capstoneImg.complete) {
              const capSize = rowHeight * 1.48;
              ctx.save();
              ctx.shadowColor = "#ffd97d";
              ctx.shadowBlur = 18 + Math.sin(this.time * 3) * 6;
              ctx.drawImage(
                this.capstoneImg,
                cx - capSize * 0.5,
                yTop - capSize * 0.14,
                capSize,
                capSize
              );
              ctx.restore();
            }
          } else {
            const shimmer = titleDemo ? 0.14 + 0.08 * Math.sin(this.time * 2 + row * 0.8 + slot * 0.6) : 0.09;
            ctx.fillStyle = `rgba(30, 48, 86, ${shimmer + 0.24})`;
            ctx.fill();
            ctx.strokeStyle = titleDemo ? "rgba(245, 197, 66, 0.55)" : "rgba(148, 178, 224, 0.34)";
            ctx.lineWidth = 1.25;
            ctx.stroke();
            if (row < 3) {
              ctx.strokeStyle = "rgba(148, 178, 224, 0.14)";
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(tlX + pad, yTop + pad);
              ctx.lineTo(brX - pad, yBottom - pad);
              ctx.moveTo(trX - pad, yTop + pad);
              ctx.lineTo(blX + pad, yBottom - pad);
              ctx.stroke();
            }
          }
        }
      }
      ctx.strokeStyle = "rgba(245, 197, 66, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, apexY);
      ctx.lineTo(cx + pyrWidth * 0.5, baseY);
      ctx.lineTo(cx - pyrWidth * 0.5, baseY);
      ctx.closePath();
      ctx.stroke();
      if (this.mode === "title" && this.capstoneImg && this.capstoneImg.complete) {
        const hover = Math.sin(this.time * 2.1) * 5;
        const capSize = rowHeight * 1.45;
        ctx.save();
        ctx.shadowColor = "#ffd97d";
        ctx.shadowBlur = 16;
        ctx.drawImage(
          this.capstoneImg,
          cx - capSize * 0.5,
          apexY - capSize * 0.28 + hover,
          capSize,
          capSize
        );
        ctx.restore();
      }
      ctx.restore();
    }
    drawDemon(ctx) {
      const { cx, baseY, pyrHeight } = this.getPyramidGeometry();
      const hoverX = cx + Math.sin(this.time * 1.4) * 28;
      const hoverY = Math.max(58, baseY - pyrHeight - 36) + Math.cos(this.time * 2.3) * 5;
      const size = this.height < 460 ? 54 : 76;
      ctx.save();
      const halo = ctx.createRadialGradient(hoverX, hoverY, 4, hoverX, hoverY, size * 0.9);
      halo.addColorStop(0, "rgba(184, 122, 255, 0.45)");
      halo.addColorStop(0.6, "rgba(232, 111, 124, 0.16)");
      halo.addColorStop(1, "rgba(11, 16, 32, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(hoverX, hoverY, size * 0.9, 0, Math.PI * 2);
      ctx.fill();
      if (this.demonImg && this.demonImg.complete && this.demonImg.naturalWidth > 0) {
        ctx.drawImage(this.demonImg, hoverX - size * 0.5, hoverY - size * 0.5, size, size);
      } else {
        ctx.fillStyle = "#b87aff";
        ctx.beginPath();
        ctx.arc(hoverX, hoverY, size * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawDoubtWaves(ctx) {
      if (this.doubtWaves.length === 0) return;
      const { cx, pyrWidth } = this.getPyramidGeometry();
      ctx.save();
      for (const dw of this.doubtWaves) {
        const halfSpan = pyrWidth * 0.72;
        ctx.strokeStyle = `rgba(184, 122, 255, ${(dw.alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const steps = 28;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = cx - halfSpan + t * halfSpan * 2;
          const waveY = dw.y + Math.sin(t * Math.PI * 5 + dw.phase) * 7;
          if (i === 0) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.stroke();
        ctx.strokeStyle = `rgba(232, 111, 124, ${(dw.alpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = cx - halfSpan + t * halfSpan * 2;
          const waveY = dw.y - 5 + Math.cos(t * Math.PI * 5 + dw.phase) * 5;
          if (i === 0) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    drawPulses(ctx) {
      ctx.save();
      for (const w of this.pulses) {
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.lineWidth = w.lineWidth;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawParticles(ctx) {
      ctx.save();
      for (const p of this.particles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        if (p.shape === "shard") {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.72, p.size * 0.65);
          ctx.lineTo(-p.size * 0.6, p.size * 0.4);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.65, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // src/data/content.ts
  var CATEGORY_META = {
    empirical: {
      id: "empirical",
      title: "Empirical Evidence",
      shortTitle: "Empirical",
      role: "Pyramid Stone",
      keyHint: "1",
      tagline: "Tested by senses & experiments",
      colorHex: "#38e8ff",
      isPyramid: true
    },
    rational: {
      id: "rational",
      title: "Deductive Rational Proof",
      shortTitle: "Rational Proof",
      role: "Pyramid Stone",
      keyHint: "2",
      tagline: "Proven by pure logic & math",
      colorHex: "#b87aff",
      isPyramid: true
    },
    opinion: {
      id: "opinion",
      title: "Mere Opinion",
      shortTitle: "Mere Opinion",
      role: "Discard Bin",
      keyHint: "3",
      tagline: "Guesses, tastes & rumors",
      colorHex: "#e86f7c",
      isPyramid: false
    },
    gettier: {
      id: "gettier",
      title: "Lucky Gettier Coincidence",
      shortTitle: "Gettier Luck",
      role: "Discard Bin",
      keyHint: "4",
      tagline: "Right only by sheer accident",
      colorHex: "#ff9c47",
      isPyramid: false
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Epistemology",
      tag: "Core Study",
      color: "gold",
      plainDefinition: "The study of knowledge \u2014 how we tell the difference between what we truly know and what we merely guess.",
      example: 'Asking "How can we prove this claim is reliable?" before building on it.'
    },
    {
      term: "Empirical Evidence",
      tag: "Empiricism",
      color: "cyan",
      plainDefinition: "Knowledge gained by observing the world with our senses, measuring carefully, and running repeatable experiments.",
      example: "Measuring with a thermometer that water boils at 100\xB0C at sea level."
    },
    {
      term: "Deductive Rational Proof",
      tag: "Rationalism",
      color: "violet",
      plainDefinition: "Knowledge built from pure logic and math. If the starting rules (premises) are true, the conclusion MUST be true.",
      example: "All triangles have 3 sides; this shape is a triangle; therefore it has 3 sides."
    },
    {
      term: "Mere Opinion",
      tag: "Unstable",
      color: "rose",
      plainDefinition: "Personal preferences, hunches, or unverified rumors. Fine for conversation, but too shaky to support truth.",
      example: '"Mint chocolate chip is the best ice cream flavor."'
    },
    {
      term: "Gettier Case",
      tag: "Lucky Coincidence",
      color: "amber",
      plainDefinition: "A belief that happens to be true ONLY by pure luck, using a broken or accidental clue. Being right by accident is not real knowledge!",
      example: "Glancing at a stopped clock at 3:00 when it happens to actually be 3:00."
    },
    {
      term: "Descartes's Demon & Cogito",
      tag: "Ultimate Test",
      color: "gold",
      plainDefinition: 'A famous thought experiment: "What if a trickster makes my senses dream everything?" Even then, doubting proves you are thinking \u2014 "I think, therefore I am" (the Cogito).',
      example: "You cannot doubt that a thinking mind is doing the doubting right now."
    }
  ];
  var TUTORIAL_CARDS = [
    {
      id: "tut-1",
      statement: "Water boils at 100\xB0C at sea level when measured with a thermometer.",
      category: "empirical",
      sourceMethod: "Repeatable lab measurement using a calibrated thermometer.",
      mistakeHint: "This can be measured and tested in the real world \u2014 drag or send it to Empirical Evidence!",
      successNote: "Solid! Repeatable sensory measurements lock right into your Pyramid foundation."
    },
    {
      id: "tut-2",
      statement: "Pineapple is definitely the greatest pizza topping in history.",
      category: "opinion",
      sourceMethod: "Personal taste preference \u2014 varies from person to person.",
      mistakeHint: "Personal taste cannot be proven true for everyone. Send it to the Mere Opinion discard bin!",
      successNote: "Clean sort! Keeping personal opinions out keeps your Knowledge Pyramid pure."
    }
  ];
  var TIERS = [
    {
      id: 1,
      name: "Tier 1: Senses & Logic",
      subtitle: "Build the 4-block base of your Knowledge Pyramid",
      unlockedCategories: ["empirical", "rational", "opinion"],
      hasLens: false,
      hasDemon: false,
      intro: {
        badge: "TIER 1 \u2022 TWO PILLARS OF KNOWLEDGE",
        title: "Empiricism vs. Rationalism",
        summary: "Philosophers discovered two sturdy ways to build real knowledge. Sort solid truths into the Pyramid and toss shaky guesses into Mere Opinion.",
        bullets: [
          {
            label: "Empirical Evidence",
            text: "Facts checked by observation, measurement, and repeatable experiments.",
            color: "cyan"
          },
          {
            label: "Deductive Rational Proof",
            text: "Truths proven by pure logic or math \u2014 if the premises hold, the conclusion must follow.",
            color: "violet"
          },
          {
            label: "Mere Opinion (Discard)",
            text: "Personal preferences, guesses, or rumors without solid proof.",
            color: "rose"
          }
        ],
        ctaLabel: "Build Tier 1"
      },
      cards: [
        {
          id: "t1-1",
          statement: "All triangles have 3 sides. This prism face is a triangle, so it has 3 sides.",
          category: "rational",
          sourceMethod: "Logical deduction from the geometric definition of a triangle.",
          mistakeHint: 'Notice the "All X are Y; this is X; so Y" structure \u2014 that is a Deductive Rational Proof!',
          successNote: "Deductive logic locked! The conclusion follows necessarily from the premises."
        },
        {
          id: "t1-2",
          statement: "A magnet attracts iron filings every time we bring it close in science class.",
          category: "empirical",
          sourceMethod: "Direct, repeatable classroom observation.",
          mistakeHint: "We know this by observing and testing magnets in the physical world \u2014 Empirical Evidence!",
          successNote: "Empirical stone set! Repeatable observation builds a sturdy base."
        },
        {
          id: "t1-3",
          statement: "My neighbor swears that wearing blue socks always makes the home team win.",
          category: "opinion",
          sourceMethod: "Superstition / unverified personal hunch with no causal evidence.",
          mistakeHint: "Lucky-sock hunches have no proof or controlled test. Discard to Mere Opinion!",
          successNote: "Good catch! Superstitions belong in Mere Opinion, not the pyramid."
        },
        {
          id: "t1-4",
          statement: "If 2x + 4 = 10, then x must equal 3.",
          category: "rational",
          sourceMethod: "Algebraic deduction using mathematical rules of equality.",
          mistakeHint: "Math equations are proven through pure logical steps \u2014 Deductive Rational Proof!",
          successNote: "Pure mathematical proof locked cleanly into the foundation!"
        },
        {
          id: "t1-5",
          statement: "Plants grown in sunlight produce more leaves than identical plants kept in total darkness.",
          category: "empirical",
          sourceMethod: "Controlled biology experiment comparing sunlight vs. darkness.",
          mistakeHint: "This comes from a controlled experiment measuring plant growth \u2014 Empirical Evidence!",
          successNote: "Controlled experiment verified! Base tier reinforced."
        },
        {
          id: "t1-6",
          statement: "Mondays are objectively the worst day of the week.",
          category: "opinion",
          sourceMethod: "Subjective feeling \u2014 different people feel differently about Mondays.",
          mistakeHint: 'Calling a day "the worst" is a personal feeling, not a testable fact \u2014 Mere Opinion!',
          successNote: "Sorted out! Separating feelings from facts keeps your tower steady."
        }
      ]
    },
    {
      id: 2,
      name: "Tier 2: The Gettier Trap",
      subtitle: "Spot beliefs that are only right by pure accident",
      unlockedCategories: ["empirical", "rational", "opinion", "gettier"],
      hasLens: false,
      hasDemon: false,
      intro: {
        badge: "TIER 2 \u2022 NEW CONCEPT UNLOCKED",
        title: "What Is a Gettier Case?",
        summary: "Being right by accident is NOT real knowledge! Philosopher Edmund Gettier showed that a lucky guess or broken clue can stumble onto the right answer without truly justifying it.",
        bullets: [
          {
            label: "The Stopped Clock Example",
            text: "You glance at a broken clock stuck at 3:00 \u2014 and by pure coincidence, it really IS 3:00! Your belief is true, yet it was only luck.",
            color: "amber"
          },
          {
            label: "New Zone: Lucky Gettier Coincidence",
            text: "Discard accidental truths here so faulty reasoning never cracks your pyramid.",
            color: "amber"
          }
        ],
        ctaLabel: "Watch for Traps"
      },
      cards: [
        {
          id: "t2-1",
          statement: "You glance at a broken wall clock stuck at 3:00, and by pure chance it really is 3:00 right now.",
          category: "gettier",
          sourceMethod: "Broken instrument \u2014 matches reality purely by coincidence.",
          mistakeHint: "The clock is broken! Even though it happens to be 3:00, that is a Lucky Gettier Coincidence.",
          successNote: "Classic Gettier trap avoided! True by luck is not true knowledge."
        },
        {
          id: "t2-2",
          statement: "Sound travels slower than light: we see lightning flash before we hear thunder.",
          category: "empirical",
          sourceMethod: "Observable physical phenomenon measured with timers and sensors.",
          mistakeHint: "We verify the speed of light vs. sound through real-world measurements \u2014 Empirical Evidence!",
          successNote: "Verified observation locked into Tier 2!"
        },
        {
          id: "t2-3",
          statement: "You mistake a cardboard cow cutout for a real cow, not knowing a real cow is hiding behind it.",
          category: "gettier",
          sourceMethod: "Misleading evidence (a cutout) that accidentally coincides with a hidden cow.",
          mistakeHint: 'You thought "there is a cow in the field" because of a fake cutout \u2014 a Lucky Gettier Coincidence!',
          successNote: "Sharp eye! A fake clue that happens to be right is still a Gettier coincidence."
        },
        {
          id: "t2-4",
          statement: "Every square is a rectangle. Every rectangle has 4 right angles. So every square has 4 right angles.",
          category: "rational",
          sourceMethod: "Valid deductive syllogism linking geometric definitions.",
          mistakeHint: "This conclusion follows inevitably from logical definitions \u2014 Deductive Rational Proof!",
          successNote: "Rock-solid deduction! Tier 2 prisms align."
        },
        {
          id: "t2-5",
          statement: "I bet it will snow next July just because I have a funny feeling.",
          category: "opinion",
          sourceMethod: "Unfounded personal hunch with zero meteorological data.",
          mistakeHint: 'A random "funny feeling" with no evidence is Mere Opinion, not a Gettier coincidence.',
          successNote: "Tossed cleanly into Mere Opinion!"
        },
        {
          id: "t2-6",
          statement: "Fossil layers in canyon rock show older marine shells beneath younger land fossils.",
          category: "empirical",
          sourceMethod: "Field geology observations replicated across multiple dig sites.",
          mistakeHint: "Geologists physically observe and catalog rock strata \u2014 that is Empirical Evidence!",
          successNote: "Tier 2 complete! Your pyramid rises above lucky guesses."
        }
      ]
    },
    {
      id: 3,
      name: "Tier 3: Real-World Fact-Check Lab",
      subtitle: "Use the Architect's Lens to inspect sources & methods",
      unlockedCategories: ["empirical", "rational", "opinion", "gettier"],
      hasLens: true,
      hasDemon: false,
      intro: {
        badge: "TIER 3 \u2022 REAL-WORLD TOOL UNLOCKED",
        title: "The Architect's Lens",
        summary: "In everyday life \u2014 from news feeds to science labs \u2014 claims rarely come labeled. Toggle the Architect's Lens (or press L) to inspect HOW a belief was formed!",
        bullets: [
          {
            label: "Inspect the Source & Method",
            text: 'Real-world critical thinking asks: "Was this tested repeatedly, proven logically, guessed, or stumbled upon by luck?"',
            color: "gold"
          },
          {
            label: "Upper Tier Precision",
            text: "Only verified Empirical and Rational blocks can support the narrow upper tier.",
            color: "cyan"
          }
        ],
        ctaLabel: "Activate Lens"
      },
      cards: [
        {
          id: "t3-1",
          statement: "A viral post with zero citations claims drinking glow-stick juice boosts test scores.",
          category: "opinion",
          sourceMethod: "Anonymous social media rumor \u2014 zero studies, zero credible source.",
          mistakeHint: "Use the Architect's Lens! An unverified viral rumor is Mere Opinion (and unsafe!).",
          successNote: "Fact-checked! Never build knowledge on unverified viral rumors."
        },
        {
          id: "t3-2",
          statement: "A double-blind clinical study across 12 hospitals shows handwashing cuts flu spread by 40%.",
          category: "empirical",
          sourceMethod: "Peer-reviewed, repeatable controlled study with large sample size.",
          mistakeHint: "Measured data across 12 hospitals in a controlled study is strong Empirical Evidence!",
          successNote: "Real-world scientific method locked into Tier 3!"
        },
        {
          id: "t3-3",
          statement: 'Sam guesses "Paris" on a quiz because he misread "Peru", yet the teacher had accidentally printed a question about France.',
          category: "gettier",
          sourceMethod: "Misreading error that accidentally matched a typo \u2014 pure luck.",
          mistakeHint: "Sam got the right answer purely by two mistakes canceling out \u2014 a Lucky Gettier Coincidence!",
          successNote: "Brilliant spot! Two lucky mistakes do not equal real understanding."
        },
        {
          id: "t3-4",
          statement: "No even number greater than 2 is prime, because every even number > 2 is divisible by 2.",
          category: "rational",
          sourceMethod: "Direct mathematical proof by definition of even and prime numbers.",
          mistakeHint: "This is proven strictly by the definitions of math \u2014 Deductive Rational Proof!",
          successNote: "Upper tier complete! Only the Apex Capstone remains."
        },
        {
          id: "t3-5",
          statement: "You think your friend is in the library because you see her twin sister there \u2014 and by chance your friend is asleep upstairs.",
          category: "gettier",
          sourceMethod: "Mistaken identity that happens to coincide with the friend being in the building.",
          mistakeHint: "Seeing the twin gave a false reason that happened to be true by luck \u2014 Lucky Gettier Coincidence!",
          successNote: "Cleanly filtered! Your pyramid is ready for the ultimate test."
        }
      ]
    },
    {
      id: 4,
      name: "Tier 4: Descartes's Demon",
      subtitle: "Withstand the Doubt-Waves & lock the Cogito Capstone!",
      unlockedCategories: ["empirical", "rational", "opinion", "gettier"],
      hasLens: true,
      hasDemon: true,
      intro: {
        badge: "FINAL TIER \u2022 DESCARTES'S DEMON",
        title: "Can You Trust Anything?",
        summary: "Ren\xE9 Descartes imagined a clever Demon trying to trick our senses with illusions and dreams. Its Doubt-Waves will test your pyramid \u2014 only rock-solid truth holds firm!",
        bullets: [
          {
            label: "Survive the Doubt-Waves",
            text: "The Demon sends pulsing waves of doubt. Sort carefully \u2014 mistakes weaken your shield!",
            color: "violet"
          },
          {
            label: "The Cogito Capstone",
            text: 'Even if a Demon tricks your eyes, you cannot doubt that YOU are thinking right now: "I think, therefore I am."',
            color: "gold"
          }
        ],
        ctaLabel: "Face the Demon"
      },
      cards: [
        {
          id: "t4-1",
          statement: "A mirage makes desert sand shimmer like water, yet a real oasis happens to lie hidden behind the dune.",
          category: "gettier",
          sourceMethod: "Optical illusion (mirage) coinciding accidentally with real water nearby.",
          mistakeHint: "The mirage was a trick of light, not reliable proof of the hidden oasis \u2014 Lucky Gettier Coincidence!",
          successNote: "Illusion shattered! The Demon cannot fool your Gettier filter."
        },
        {
          id: "t4-2",
          statement: "Independent space telescopes and ground observatories measure the same orbit for Jupiter's moon Europa.",
          category: "empirical",
          sourceMethod: "Cross-checked, independent scientific observations from multiple instruments.",
          mistakeHint: "Multiple independent telescopes measuring an orbit is gold-standard Empirical Evidence!",
          successNote: "Cross-checked evidence reinforces the pyramid against the Demon!"
        },
        {
          id: "t4-3",
          statement: "My cousin insists dreams can predict lottery numbers if you eat cheese at midnight.",
          category: "opinion",
          sourceMethod: "Folklore rumor with no logical proof or controlled evidence.",
          mistakeHint: "Midnight-cheese lottery dreams have no evidence at all \u2014 toss into Mere Opinion!",
          successNote: "Rumor banished! One more proof before the Capstone."
        },
        {
          id: "t4-4",
          statement: "A statement cannot be both completely true and completely false in the exact same way at once.",
          category: "rational",
          sourceMethod: "Law of Non-Contradiction \u2014 a foundational rule of deductive logic.",
          mistakeHint: "The Law of Non-Contradiction is pure foundational logic \u2014 Deductive Rational Proof!",
          successNote: "Logic holds firm! The Apex slot opens for the final Capstone!"
        },
        {
          id: "t4-5",
          statement: `Even if Descartes's Demon deceives my senses, I must exist as a thinking mind in order to doubt: "I think, therefore I am."`,
          category: "rational",
          sourceMethod: "Descartes's Cogito \u2014 self-verifying deductive certainty.",
          mistakeHint: 'The Cogito ("I think, therefore I am") is proven by pure inescapable logic \u2014 Deductive Rational Proof!',
          successNote: "THE COGITO CAPSTONE LOCKS IN! Descartes's Demon is vanquished!",
          isCogito: true
        }
      ]
    }
  ];
  var REAL_WORLD_TAKEAWAYS = [
    {
      title: "Check the Method, Not Just the Answer",
      text: "Like a stopped clock (Gettier Case), a bad source can get lucky once. Real knowledge relies on repeatable evidence or sound logic."
    },
    {
      title: "Pair Senses with Logic",
      text: "Empirical experiments show how the world behaves; deductive logic checks whether conclusions actually follow from the facts."
    },
    {
      title: "Question with Curiosity, Not Cynicism",
      text: "Healthy doubt \u2014 like testing claims against Descartes's Demon \u2014 protects you from rumors while helping you build ideas you can truly trust."
    }
  ];

  // src/main.ts
  var MAX_STABILITY = 5;
  var TOTAL_PYRAMID_BLOCKS = 10;
  var PyramidOfProofGame = class {
    renderer;
    screen = "title";
    paused = false;
    // Progression state
    tutorialActive = false;
    tutorialStep = 0;
    tierIndex = 0;
    // 0..3 corresponding to TIERS[0..3]
    cardQueue = [];
    activeCard = null;
    cardTotalInStage = 0;
    cardsCompletedInStage = 0;
    lockedBlocks = [];
    tierSlotsFilled = [0, 0, 0, 0];
    score = 0;
    lives = MAX_STABILITY;
    streak = 0;
    totalCorrect = 0;
    totalMistakes = 0;
    lensUnlocked = false;
    lensActive = false;
    demonActive = false;
    demonBanished = false;
    demonWaveTimer = 0;
    demonBannerTimer = 0;
    modalOpen = false;
    glossaryOpen = false;
    pendingOnModalClose = null;
    saved = { bestScore: 0, victories: 0 };
    // Drag state
    dragging = false;
    dragPointerId = null;
    dragStartX = 0;
    dragStartY = 0;
    hoveredZone = null;
    // Gamepad edge-detection
    prevGamepadButtons = [];
    // Animation loop
    rafId = 0;
    lastTimestamp = 0;
    simClock = 0;
    // DOM refs
    elTitleScreen = document.getElementById("title-screen");
    elGameplayUi = document.getElementById("gameplay-ui");
    elBestScorePill = document.getElementById("best-score-pill");
    elTitleControlHint = document.getElementById("title-control-hint");
    elHudTier = document.getElementById("hud-tier-label");
    elHudProgress = document.getElementById("hud-progress-label");
    elHudScore = document.getElementById("hud-score");
    elStabilityPillars = document.getElementById("stability-pillars");
    elBtnLens = document.getElementById("btn-lens");
    elBtnGlossary = document.getElementById("btn-glossary");
    elBtnMute = document.getElementById("btn-mute");
    elDemonBanner = document.getElementById("demon-banner");
    elFeedbackStrip = document.getElementById("feedback-strip");
    elFeedbackText = document.getElementById("feedback-text");
    elBtnSkipTutorial = document.getElementById("btn-skip-tutorial");
    elBeliefCard = document.getElementById("belief-card");
    elCardBadge = document.getElementById("card-badge");
    elCardCounter = document.getElementById("card-counter");
    elCardStatement = document.getElementById("card-statement");
    elCardLensBox = document.getElementById("card-lens-box");
    elCardLensText = document.getElementById("card-lens-text");
    elCardDragHint = document.getElementById("card-drag-hint");
    elDragGhost = document.getElementById("drag-ghost");
    elZoneButtons = Array.from(
      document.querySelectorAll(".drop-zone")
    );
    // Modals
    elConceptModal = document.getElementById("concept-modal");
    elConceptBadge = document.getElementById("concept-badge");
    elConceptTitle = document.getElementById("concept-title");
    elConceptSummary = document.getElementById("concept-summary");
    elConceptBullets = document.getElementById("concept-bullets");
    elBtnConceptContinue = document.getElementById("btn-concept-continue");
    elGlossaryModal = document.getElementById("glossary-modal");
    elGlossaryList = document.getElementById("glossary-list");
    elGameoverModal = document.getElementById("gameover-modal");
    elGameoverStats = document.getElementById("gameover-stats");
    elVictoryModal = document.getElementById("victory-modal");
    elVictoryStats = document.getElementById("victory-stats");
    elTakeawaysGrid = document.getElementById("takeaways-grid");
    constructor() {
      const canvas = document.getElementById("pyramid-canvas");
      this.renderer = new PyramidRenderer(canvas);
      this.populateGlossary();
      this.populateTakeaways();
      this.applyDeviceCopy();
      this.bindEvents();
      this.exposeWindowHandle();
      void this.initAsync();
      this.startLoop();
    }
    async initAsync() {
      try {
        await document.fonts.ready;
      } catch {
      }
      try {
        this.saved = await loadState("pyramid_of_proof_save_v1", {
          bestScore: 0,
          victories: 0
        });
        this.renderBestScorePill();
      } catch {
      }
      try {
        await sound.init();
        this.updateMuteIcon();
      } catch {
      }
    }
    applyDeviceCopy() {
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      if (isCoarse) {
        this.elTitleControlHint.textContent = "Drag belief tiles into zones or tap any zone directly to sort.";
        this.elCardDragHint.textContent = "Drag into a zone or tap a zone below";
      }
    }
    renderBestScorePill() {
      if (this.saved.bestScore > 0) {
        this.elBestScorePill.textContent = `Best Score: ${this.saved.bestScore}  \u2022  Pyramids Built: ${this.saved.victories}`;
        this.elBestScorePill.classList.remove("hidden");
      }
    }
    populateGlossary() {
      this.elGlossaryList.innerHTML = GLOSSARY_ENTRIES.map(
        (entry) => `
      <div class="glossary-item">
        <div class="glossary-item-head">
          <span class="glossary-term">${entry.term}</span>
          <span class="glossary-tag">${entry.tag}</span>
        </div>
        <p class="glossary-def">${entry.plainDefinition}</p>
        <p class="glossary-ex">Example: ${entry.example}</p>
      </div>
    `
      ).join("");
    }
    populateTakeaways() {
      this.elTakeawaysGrid.innerHTML = REAL_WORLD_TAKEAWAYS.map(
        (t) => `
      <div class="takeaway-card">
        <strong>${t.title}</strong>
        <span>${t.text}</span>
      </div>
    `
      ).join("");
    }
    bindEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      document.getElementById("btn-start").addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.startNewGame(false);
      });
      document.getElementById("btn-skip-tut-title").addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.startNewGame(true);
      });
      this.elBtnLens.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.toggleLens();
      });
      this.elBtnGlossary.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.openGlossary();
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.closeGlossary();
      });
      this.elBtnMute.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        sound.toggleMute();
        this.updateMuteIcon();
      });
      this.elBtnSkipTutorial.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.skipTutorial();
      });
      this.elBtnConceptContinue.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.dismissConceptModal();
      });
      document.getElementById("btn-retry-tier").addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.retryCurrentTier();
      });
      document.getElementById("btn-restart-all").addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.startNewGame(true);
      });
      document.getElementById("btn-play-again").addEventListener("click", () => {
        sound.unlockAndStartBgm();
        this.startNewGame(true);
      });
      for (const btn of this.elZoneButtons) {
        btn.addEventListener("click", () => {
          if (this.dragging) return;
          const cat = btn.dataset.category;
          if (!cat) return;
          sound.unlockAndStartBgm();
          this.attemptSort(cat);
        });
      }
      this.elBeliefCard.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.modalOpen || this.glossaryOpen || !this.activeCard) {
          return;
        }
        sound.unlockAndStartBgm();
        this.dragPointerId = e.pointerId;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragging = true;
        this.elBeliefCard.setPointerCapture(e.pointerId);
        this.elBeliefCard.classList.add("dragging");
        this.elDragGhost.textContent = this.activeCard.statement;
        this.elDragGhost.classList.remove("hidden");
        this.updateDragPosition(e.clientX, e.clientY);
        sound.playSfx("pickup", { rate: 1, jitter: 0.05 });
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.dragging || e.pointerId !== this.dragPointerId) return;
        this.updateDragPosition(e.clientX, e.clientY);
      });
      const finishDrag = (e) => {
        if (!this.dragging || e.pointerId !== this.dragPointerId) return;
        this.dragging = false;
        this.dragPointerId = null;
        this.elBeliefCard.classList.remove("dragging");
        this.elDragGhost.classList.add("hidden");
        const targetCat = this.hoveredZone;
        this.clearHoveredZones();
        if (targetCat) {
          this.attemptSort(targetCat, e.clientX, e.clientY);
        } else {
          const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
          if (dist > 40) {
            sound.playSfx("pickup", { rate: 0.8 });
          }
        }
      };
      window.addEventListener("pointerup", finishDrag);
      window.addEventListener("pointercancel", finishDrag);
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          sound.unlockAndStartBgm();
          this.startNewGame(false);
          return;
        }
        if (this.glossaryOpen) {
          if (e.key === "Escape" || e.key.toLowerCase() === "g") {
            e.preventDefault();
            this.closeGlossary();
          }
          return;
        }
        if (this.modalOpen) {
          if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
            e.preventDefault();
            this.dismissConceptModal();
          }
          return;
        }
        if (this.screen !== "playing") return;
        const key = e.key.toLowerCase();
        if (key === "1") this.attemptSort("empirical");
        else if (key === "2") this.attemptSort("rational");
        else if (key === "3") this.attemptSort("opinion");
        else if (key === "4") this.attemptSort("gettier");
        else if (key === "l" && this.lensUnlocked) this.toggleLens();
        else if (key === "g") this.openGlossary();
        else if (key === "m") {
          sound.toggleMute();
          this.updateMuteIcon();
        }
      });
    }
    updateDragPosition(x, y) {
      this.elDragGhost.style.left = `${x}px`;
      this.elDragGhost.style.top = `${y}px`;
      let found = null;
      for (const btn of this.elZoneButtons) {
        if (btn.classList.contains("locked")) continue;
        const rect = btn.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          found = btn.dataset.category;
          btn.classList.add("drag-over");
        } else {
          btn.classList.remove("drag-over");
        }
      }
      this.hoveredZone = found;
    }
    clearHoveredZones() {
      this.hoveredZone = null;
      for (const btn of this.elZoneButtons) {
        btn.classList.remove("drag-over");
      }
    }
    updateMuteIcon() {
      const muted = sound.isMuted();
      this.elBtnMute.innerHTML = muted ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
      this.elBtnMute.setAttribute("aria-pressed", String(muted));
    }
    // ==================== GAME FLOW ====================
    startNewGame(skipTutorial = false) {
      this.screen = "playing";
      this.score = 0;
      this.lives = MAX_STABILITY;
      this.streak = 0;
      this.totalCorrect = 0;
      this.totalMistakes = 0;
      this.lockedBlocks = [];
      this.tierSlotsFilled = [0, 0, 0, 0];
      this.lensUnlocked = false;
      this.lensActive = false;
      this.demonActive = false;
      this.demonBanished = false;
      this.demonWaveTimer = 0;
      this.demonBannerTimer = 0;
      this.elTitleScreen.classList.add("hidden");
      this.elGameoverModal.classList.add("hidden");
      this.elVictoryModal.classList.add("hidden");
      this.elGameplayUi.classList.remove("hidden");
      this.elDemonBanner.classList.add("hidden");
      this.elBtnLens.classList.add("hidden");
      this.elBtnLens.classList.remove("active");
      this.renderer.setMode("playing");
      this.renderer.setState(this.lockedBlocks, false, false);
      this.renderHud();
      if (skipTutorial) {
        this.tutorialActive = false;
        this.startTier(0);
      } else {
        this.startTutorial();
      }
    }
    startTutorial() {
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.cardQueue = [...TUTORIAL_CARDS];
      this.cardTotalInStage = TUTORIAL_CARDS.length;
      this.cardsCompletedInStage = 0;
      this.activeCard = this.cardQueue.shift() ?? null;
      this.showConceptModal(
        {
          badge: "WELCOME \u2022 EPISTEMOLOGY ARCHITECT",
          title: "Build the Pyramid of Proof",
          summary: "Epistemology is the study of how we know what is truly true. Let's practice sorting 2 beliefs before we build the real pyramid!",
          bullets: [
            {
              label: "Step 1: Lock Solid Evidence",
              text: 'Drag or tap "Empirical Evidence" for facts we can measure and test with our senses.',
              color: "cyan"
            },
            {
              label: "Step 2: Toss Out Mere Opinion",
              text: 'Drag or tap "Mere Opinion" to discard personal tastes and guesses so they never weaken your tower.',
              color: "rose"
            }
          ],
          ctaLabel: "Start Practice"
        },
        () => {
          this.renderTutorialState();
        }
      );
    }
    renderTutorialState() {
      this.updateZoneAvailability(["empirical", "opinion"]);
      this.renderActiveCard();
      this.renderHud();
      if (this.tutorialStep === 0) {
        this.setFeedback(
          "Practice 1 of 2: This fact can be measured with a thermometer. Drag it into Empirical Evidence (or tap the cyan zone)!",
          "tutorial",
          true
        );
        this.setTutorialSpotlight("empirical");
      } else {
        this.setFeedback(
          "Practice 2 of 2: Pizza toppings are personal taste, not testable truth. Send it to the Mere Opinion discard bin!",
          "tutorial",
          true
        );
        this.setTutorialSpotlight("opinion");
      }
    }
    skipTutorial() {
      if (!this.tutorialActive) return;
      this.tutorialActive = false;
      this.clearTutorialSpotlight();
      this.lockedBlocks = [];
      this.tierSlotsFilled = [0, 0, 0, 0];
      this.renderer.setState(this.lockedBlocks, false, false);
      this.startTier(0);
    }
    startTier(index) {
      this.tierIndex = index;
      const tier = TIERS[index];
      this.tutorialActive = false;
      this.clearTutorialSpotlight();
      if (index > 0 && this.lives < MAX_STABILITY) {
        this.lives = Math.min(MAX_STABILITY, this.lives + 1);
      }
      this.cardQueue = [...tier.cards];
      this.cardTotalInStage = tier.cards.length;
      this.cardsCompletedInStage = 0;
      this.activeCard = this.cardQueue.shift() ?? null;
      if (tier.hasLens && !this.lensUnlocked) {
        this.lensUnlocked = true;
        this.lensActive = true;
        this.elBtnLens.classList.remove("hidden");
        this.elBtnLens.classList.add("active");
      }
      this.demonActive = tier.hasDemon;
      this.demonBanished = false;
      this.demonWaveTimer = 4.2;
      this.renderer.setState(this.lockedBlocks, this.demonActive, this.demonBanished);
      this.updateZoneAvailability(tier.unlockedCategories);
      this.renderActiveCard();
      this.renderHud();
      this.hideFeedback();
      this.showConceptModal(tier.intro, () => {
        this.renderActiveCard();
        this.renderHud();
        if (tier.hasDemon) {
          this.setFeedback(
            "Descartes's Demon is watching! Sort each belief carefully to reach the Cogito Capstone.",
            "tutorial",
            false
          );
        }
      });
    }
    retryCurrentTier() {
      this.elGameoverModal.classList.add("hidden");
      this.screen = "playing";
      this.lives = MAX_STABILITY;
      this.streak = 0;
      this.lockedBlocks = this.lockedBlocks.filter((b) => b.tierIndex < this.tierIndex);
      this.tierSlotsFilled[this.tierIndex] = 0;
      this.renderer.setMode("playing");
      this.renderer.setState(this.lockedBlocks, this.demonActive, false);
      this.startTier(this.tierIndex);
    }
    updateZoneAvailability(unlocked) {
      for (const btn of this.elZoneButtons) {
        const cat = btn.dataset.category;
        const isUnlocked = unlocked.includes(cat);
        btn.classList.toggle("locked", !isUnlocked);
        btn.disabled = !isUnlocked;
        const lockLabel = btn.querySelector(".zone-lock-label");
        if (lockLabel) {
          lockLabel.classList.toggle("hidden", isUnlocked);
        }
      }
    }
    setTutorialSpotlight(cat) {
      for (const btn of this.elZoneButtons) {
        btn.classList.toggle("tutorial-spotlight", btn.dataset.category === cat);
      }
    }
    clearTutorialSpotlight() {
      for (const btn of this.elZoneButtons) {
        btn.classList.remove("tutorial-spotlight");
      }
    }
    // ==================== SORTING LOGIC ====================
    attemptSort(chosen, originX, originY) {
      if (this.screen !== "playing" || this.modalOpen || this.glossaryOpen || !this.activeCard) {
        return false;
      }
      const allowed = this.tutorialActive ? ["empirical", "opinion"] : TIERS[this.tierIndex].unlockedCategories;
      if (!allowed.includes(chosen)) return false;
      const card = this.activeCard;
      if (chosen === card.category) {
        this.totalCorrect += 1;
        this.streak += 1;
        const points = this.tutorialActive ? 50 : 100 + Math.min(this.streak - 1, 5) * 20;
        this.score += points;
        this.cardsCompletedInStage += 1;
        const isPyramidStone = chosen === "empirical" || chosen === "rational";
        if (isPyramidStone) {
          if (this.tutorialActive) {
            this.renderer.triggerGoldenPulse(0, chosen, false);
            sound.playSfx("lock");
          } else {
            this.lockPyramidBlock(card, chosen);
          }
        } else {
          sound.playSfx("discard");
          this.renderer.triggerDiscardPuff(CATEGORY_META[chosen].colorHex);
        }
        if (navigator.vibrate) {
          try {
            navigator.vibrate(14);
          } catch {
          }
        }
        this.setFeedback(card.successNote, "success", this.tutorialActive);
        this.advanceCard();
        return true;
      } else {
        this.totalMistakes += 1;
        this.streak = 0;
        sound.playSfx("shatter");
        this.renderer.triggerShatter(originX, originY);
        if (navigator.vibrate) {
          try {
            navigator.vibrate([25, 30, 25]);
          } catch {
          }
        }
        this.elBeliefCard.classList.remove("shake-error");
        void this.elBeliefCard.offsetWidth;
        this.elBeliefCard.classList.add("shake-error");
        this.setFeedback(card.mistakeHint, "error", this.tutorialActive);
        if (!this.tutorialActive) {
          this.lives = Math.max(0, this.lives - 1);
          this.renderHud();
          if (this.lives <= 0) {
            this.triggerGameOver();
          }
        }
        return false;
      }
    }
    lockPyramidBlock(card, category) {
      const rowCapacities = [4, 3, 2, 1];
      let targetRow = this.tierIndex;
      if (card.isCogito) {
        targetRow = 3;
        this.tierSlotsFilled[3] = 1;
        this.lockedBlocks.push({
          tierIndex: 3,
          slotIndex: 0,
          category: "rational",
          label: "Cogito",
          isCogito: true,
          lockAnim: 0
        });
        this.demonBanished = true;
        this.demonActive = false;
        this.elDemonBanner.classList.add("hidden");
        this.renderer.setState(this.lockedBlocks, false, true);
        this.renderer.triggerGoldenPulse(3, "rational", true);
        sound.playSfx("tier_clear");
        return;
      }
      if (this.tierIndex === 3) {
        this.renderer.triggerGoldenPulse(2, category, false);
        sound.playSfx("lock", { rate: 1.08 });
        return;
      }
      const slot = this.tierSlotsFilled[targetRow];
      if (slot < rowCapacities[targetRow]) {
        this.tierSlotsFilled[targetRow] += 1;
        this.lockedBlocks.push({
          tierIndex: targetRow,
          slotIndex: slot,
          category,
          label: CATEGORY_META[category].shortTitle,
          lockAnim: 0
        });
        this.renderer.setState(this.lockedBlocks, this.demonActive, this.demonBanished);
        this.renderer.triggerGoldenPulse(targetRow, category, false);
        sound.playSfx("lock", { rate: 0.96 + slot * 0.04 });
      }
    }
    advanceCard() {
      if (this.cardQueue.length > 0) {
        this.activeCard = this.cardQueue.shift() ?? null;
        if (this.tutorialActive) {
          this.tutorialStep += 1;
          this.renderTutorialState();
        } else {
          this.renderActiveCard();
          this.renderHud();
        }
        return;
      }
      this.activeCard = null;
      if (this.tutorialActive) {
        this.tutorialActive = false;
        this.clearTutorialSpotlight();
        sound.playSfx("tier_clear");
        this.startTier(0);
      } else if (this.tierIndex + 1 < TIERS.length) {
        sound.playSfx("tier_clear");
        this.startTier(this.tierIndex + 1);
      } else {
        this.triggerVictory();
      }
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.renderer.setMode("gameover");
      this.elGameoverStats.innerHTML = `
      <div class="stat-box"><div class="stat-value">${this.score}</div><div class="stat-label">Score</div></div>
      <div class="stat-box"><div class="stat-value">${this.lockedBlocks.length} / ${TOTAL_PYRAMID_BLOCKS}</div><div class="stat-label">Blocks Locked</div></div>
      <div class="stat-box"><div class="stat-value">Tier ${this.tierIndex + 1}</div><div class="stat-label">Current Tier</div></div>
    `;
      this.elGameoverModal.classList.remove("hidden");
    }
    triggerVictory() {
      this.screen = "victory";
      this.demonActive = false;
      this.demonBanished = true;
      const stabilityBonus = this.lives * 120;
      this.score += stabilityBonus;
      const totalAttempts = this.totalCorrect + this.totalMistakes;
      const accuracy = totalAttempts > 0 ? Math.round(this.totalCorrect / totalAttempts * 100) : 100;
      this.renderer.setMode("victory");
      this.renderer.setState(this.lockedBlocks, false, true);
      this.renderHud();
      this.saved = {
        bestScore: Math.max(this.saved.bestScore, this.score),
        victories: this.saved.victories + 1
      };
      void saveState("pyramid_of_proof_save_v1", this.saved);
      this.elVictoryStats.innerHTML = `
      <div class="stat-box"><div class="stat-value">${this.score}</div><div class="stat-label">Final Score</div></div>
      <div class="stat-box"><div class="stat-value">${accuracy}%</div><div class="stat-label">Accuracy</div></div>
      <div class="stat-box"><div class="stat-value">+${stabilityBonus}</div><div class="stat-label">Stability Bonus</div></div>
    `;
      this.elVictoryModal.classList.remove("hidden");
    }
    // ==================== UI RENDERING ====================
    renderHud() {
      const tierName = this.tutorialActive ? "Interactive Tutorial" : TIERS[this.tierIndex].name;
      this.elHudTier.textContent = tierName;
      this.elHudProgress.textContent = `${this.lockedBlocks.length} / ${TOTAL_PYRAMID_BLOCKS} Blocks`;
      this.elHudScore.textContent = String(this.score);
      this.elStabilityPillars.innerHTML = "";
      for (let i = 0; i < MAX_STABILITY; i++) {
        const pip = document.createElement("span");
        pip.className = i < this.lives ? "pillar-pip" : "pillar-pip cracked";
        this.elStabilityPillars.appendChild(pip);
      }
    }
    renderActiveCard() {
      const card = this.activeCard;
      if (!card) return;
      this.elCardBadge.textContent = card.isCogito ? "FINAL CAPSTONE \u2022 THE COGITO" : this.tutorialActive ? "PRACTICE BELIEF" : "INCOMING BELIEF";
      this.elCardCounter.textContent = `${Math.min(this.cardsCompletedInStage + 1, this.cardTotalInStage)} / ${this.cardTotalInStage}`;
      this.elCardStatement.textContent = card.statement;
      this.elBeliefCard.classList.toggle("cogito-card", Boolean(card.isCogito));
      if (this.lensUnlocked && this.lensActive) {
        this.elCardLensBox.classList.remove("hidden");
        this.elCardLensText.textContent = card.sourceMethod;
      } else {
        this.elCardLensBox.classList.add("hidden");
      }
    }
    toggleLens() {
      if (!this.lensUnlocked) return;
      this.lensActive = !this.lensActive;
      this.elBtnLens.classList.toggle("active", this.lensActive);
      sound.playSfx("lens");
      this.renderActiveCard();
    }
    setFeedback(text, tone, showSkipTutorial) {
      this.elFeedbackText.textContent = text;
      this.elFeedbackStrip.classList.remove("hidden", "tone-success", "tone-error", "tone-tutorial");
      this.elFeedbackStrip.classList.add(`tone-${tone}`);
      this.elBtnSkipTutorial.classList.toggle("hidden", !showSkipTutorial);
    }
    hideFeedback() {
      this.elFeedbackStrip.classList.add("hidden");
    }
    // ==================== MODALS ====================
    showConceptModal(intro, onClose) {
      this.modalOpen = true;
      this.pendingOnModalClose = onClose;
      this.elConceptBadge.textContent = intro.badge;
      this.elConceptTitle.textContent = intro.title;
      this.elConceptSummary.textContent = intro.summary;
      this.elBtnConceptContinue.textContent = intro.ctaLabel;
      this.elConceptBullets.innerHTML = intro.bullets.map(
        (b) => `
      <div class="concept-bullet color-${b.color}">
        <strong>${b.label}</strong>
        <span>${b.text}</span>
      </div>
    `
      ).join("");
      this.elConceptModal.classList.remove("hidden");
    }
    dismissConceptModal() {
      if (!this.modalOpen) return;
      this.modalOpen = false;
      this.elConceptModal.classList.add("hidden");
      const cb = this.pendingOnModalClose;
      this.pendingOnModalClose = null;
      if (cb) cb();
    }
    openGlossary() {
      this.glossaryOpen = true;
      this.elGlossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryOpen = false;
      this.elGlossaryModal.classList.add("hidden");
    }
    // ==================== SIMULATION & LOOP ====================
    stepSimulation(dt) {
      this.simClock += dt;
      this.renderer.update(dt);
      if (this.screen === "playing" && this.demonActive && !this.demonBanished && !this.modalOpen && !this.glossaryOpen) {
        this.demonWaveTimer -= dt;
        if (this.demonWaveTimer <= 0) {
          this.demonWaveTimer = 7.5;
          this.renderer.spawnDoubtWave();
          sound.playSfx("wave", { volume: 0.55 });
          this.demonBannerTimer = 2.8;
          this.elDemonBanner.classList.remove("hidden");
        }
      }
      if (this.demonBannerTimer > 0) {
        this.demonBannerTimer -= dt;
        if (this.demonBannerTimer <= 0) {
          this.elDemonBanner.classList.add("hidden");
        }
      }
      this.pollGamepad();
    }
    pollGamepad() {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => pressed[idx] && !this.prevGamepadButtons[idx];
      if (this.screen === "title" && (justPressed(0) || justPressed(9))) {
        sound.unlockAndStartBgm();
        this.startNewGame(false);
      } else if (this.modalOpen && (justPressed(0) || justPressed(1))) {
        this.dismissConceptModal();
      } else if (this.screen === "playing" && !this.modalOpen && !this.glossaryOpen) {
        if (justPressed(0)) this.attemptSort("empirical");
        else if (justPressed(2)) this.attemptSort("rational");
        else if (justPressed(1)) this.attemptSort("opinion");
        else if (justPressed(3)) this.attemptSort("gettier");
        else if (justPressed(4) && this.lensUnlocked) this.toggleLens();
      }
      this.prevGamepadButtons = pressed;
    }
    startLoop() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastTimestamp) / 1e3, 0.05);
        this.lastTimestamp = now;
        if (!this.paused) {
          this.stepSimulation(dt);
        }
        this.renderer.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    // ==================== WINDOW.GAME DEBUG/PLAYTEST HANDLE ====================
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        maxLives: MAX_STABILITY,
        tierIndex: this.tierIndex,
        tierName: this.tutorialActive ? "Tutorial" : TIERS[this.tierIndex].name,
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        modalOpen: this.modalOpen,
        glossaryOpen: this.glossaryOpen,
        lensActive: this.lensActive,
        lensUnlocked: this.lensUnlocked,
        cardsRemaining: (this.activeCard ? 1 : 0) + this.cardQueue.length,
        blocksLocked: this.lockedBlocks.length,
        totalMistakes: this.totalMistakes,
        totalCorrect: this.totalCorrect,
        streak: this.streak,
        demonActive: this.demonActive,
        player: {
          x: Math.round(this.simClock * 10),
          y: this.lockedBlocks.length * 40,
          activeCardId: this.activeCard?.id ?? null
        }
      };
    }
    exposeWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderer.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        skipTutorial() {
          self.skipTutorial();
        },
        dismissModal() {
          self.dismissConceptModal();
        },
        sortActiveCard(category) {
          return self.attemptSort(category);
        },
        startNewGame(skipTut = false) {
          self.startNewGame(skipTut);
        }
      };
      window.game = handle;
    }
  };
  new PyramidOfProofGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzL1B5cmFtaWRSZW5kZXJlci50cyIsICIuLi9zcmMvZGF0YS9jb250ZW50LnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3BpY2t1cCdcbiAgfCAnbG9jaydcbiAgfCAnZGlzY2FyZCdcbiAgfCAnc2hhdHRlcidcbiAgfCAnd2F2ZSdcbiAgfCAndGllcl9jbGVhcidcbiAgfCAnbGVucyc7XG5cbmNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncHlyYW1pZF9vZl9wcm9vZl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fcHlyYW1pZC5tcDMnLFxuICAgICAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3BpY2t1cC53YXYnLFxuICAgICAgbG9jazogJ2Fzc2V0cy9hdWRpby9sb2NrLndhdicsXG4gICAgICBkaXNjYXJkOiAnYXNzZXRzL2F1ZGlvL2Rpc2NhcmQud2F2JyxcbiAgICAgIHNoYXR0ZXI6ICdhc3NldHMvYXVkaW8vc2hhdHRlci53YXYnLFxuICAgICAgd2F2ZTogJ2Fzc2V0cy9hdWRpby93YXZlLndhdicsXG4gICAgICB0aWVyX2NsZWFyOiAnYXNzZXRzL2F1ZGlvL3RpZXJfY2xlYXIud2F2JyxcbiAgICAgIGxlbnM6ICdhc3NldHMvYXVkaW8vbGVucy53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlcjsgdm9sdW1lPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiIsICJpbXBvcnQgdHlwZSB7IExvY2tlZEJsb2NrIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBhbmdsZTogbnVtYmVyO1xuICB2QW5nbGU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNoYXBlOiAnc2hhcmQnIHwgJ3NwYXJrJyB8ICdyaW5nJztcbn1cblxuaW50ZXJmYWNlIFB1bHNlV2F2ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGxpbmVXaWR0aDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRG91YnRXYXZlIHtcbiAgeTogbnVtYmVyO1xuICB0YXJnZXRZOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGhpdFB5cmFtaWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBQeXJhbWlkUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkZW1vbkltZzogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhcHN0b25lSW1nOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBwdWxzZXM6IFB1bHNlV2F2ZVtdID0gW107XG4gIHByaXZhdGUgZG91YnRXYXZlczogRG91YnRXYXZlW10gPSBbXTtcblxuICBwcml2YXRlIHNoYWtlVGltZSA9IDA7XG4gIHByaXZhdGUgc2hha2VNYWduaXR1ZGUgPSAwO1xuICBwcml2YXRlIGZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIGZsYXNoQ29sb3IgPSAnI2Y1YzU0Mic7XG5cbiAgcHJpdmF0ZSBsb2NrZWRCbG9ja3M6IExvY2tlZEJsb2NrW10gPSBbXTtcbiAgcHJpdmF0ZSBkZW1vbkFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGRlbW9uQmFuaXNoZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtb2RlOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyB8ICd2aWN0b3J5JyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcHlyYW1pZENlbnRlcllSYXRpbyA9IDAuMjk7XG5cbiAgLy8gQW1iaWVudCBmbG9hdGluZyBkdXN0IG1vdGVzXG4gIHByaXZhdGUgbW90ZXM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHI6IG51bWJlcjsgc3BlZWQ6IG51bWJlcjsgcGhhc2U6IG51bWJlciB9PiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiAoaSAqIDk3LjMpICUgMTAwLFxuICAgICAgICB5OiAoaSAqIDUzLjcpICUgMTAwLFxuICAgICAgICByOiAxLjEgKyAoaSAlIDMpICogMC43LFxuICAgICAgICBzcGVlZDogMC4wMDggKyAoaSAlIDUpICogMC4wMDQsXG4gICAgICAgIHBoYXNlOiBpICogMC45LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkSW1hZ2UoJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9vYnNlcnZhdG9yeV9iZy5wbmcnLCAoaW1nKSA9PiB7XG4gICAgICB0aGlzLmJnSW1nID0gaW1nO1xuICAgIH0pO1xuICAgIHRoaXMubG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9kZW1vbl9lbWJsZW0ucG5nJywgKGltZykgPT4ge1xuICAgICAgdGhpcy5kZW1vbkltZyA9IGltZztcbiAgICB9KTtcbiAgICB0aGlzLmxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvcHJpc21fY2Fwc3RvbmUucG5nJywgKGltZykgPT4ge1xuICAgICAgdGhpcy5jYXBzdG9uZUltZyA9IGltZztcbiAgICB9KTtcblxuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRJbWFnZShzcmM6IHN0cmluZywgb25Mb2FkOiAoaW1nOiBIVE1MSW1hZ2VFbGVtZW50KSA9PiB2b2lkKTogdm9pZCB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLm9ubG9hZCA9ICgpID0+IG9uTG9hZChpbWcpO1xuICAgIGltZy5zcmMgPSBzcmM7XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke3RoaXMuaGVpZ2h0fXB4YDtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcblxuICAgIC8vIEFkanVzdCBweXJhbWlkIHZlcnRpY2FsIHBsYWNlbWVudCBiYXNlZCBvbiBhc3BlY3QgcmF0aW9cbiAgICBpZiAodGhpcy5oZWlnaHQgPCA0NjApIHtcbiAgICAgIHRoaXMucHlyYW1pZENlbnRlcllSYXRpbyA9IDAuMjc7XG4gICAgfSBlbHNlIGlmICh0aGlzLndpZHRoIDwgNjAwKSB7XG4gICAgICB0aGlzLnB5cmFtaWRDZW50ZXJZUmF0aW8gPSAwLjMxO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnB5cmFtaWRDZW50ZXJZUmF0aW8gPSAwLjI4O1xuICAgIH1cbiAgfVxuXG4gIHNldE1vZGUobW9kZTogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgfCAndmljdG9yeScpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGUgPSBtb2RlO1xuICB9XG5cbiAgc2V0U3RhdGUoYmxvY2tzOiBMb2NrZWRCbG9ja1tdLCBkZW1vbkFjdGl2ZTogYm9vbGVhbiwgZGVtb25CYW5pc2hlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubG9ja2VkQmxvY2tzID0gYmxvY2tzO1xuICAgIHRoaXMuZGVtb25BY3RpdmUgPSBkZW1vbkFjdGl2ZTtcbiAgICB0aGlzLmRlbW9uQmFuaXNoZWQgPSBkZW1vbkJhbmlzaGVkO1xuICB9XG5cbiAgZ2V0UHlyYW1pZEdlb21ldHJ5KCk6IHtcbiAgICBjeDogbnVtYmVyO1xuICAgIGJhc2VZOiBudW1iZXI7XG4gICAgcHlyV2lkdGg6IG51bWJlcjtcbiAgICBweXJIZWlnaHQ6IG51bWJlcjtcbiAgICByb3dIZWlnaHQ6IG51bWJlcjtcbiAgfSB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgIGNvbnN0IGlzU2hvcnQgPSB0aGlzLmhlaWdodCA8IDQ2MDtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gdGhpcy53aWR0aCA8IDYwMDtcbiAgICBsZXQgcHlySGVpZ2h0OiBudW1iZXI7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3RpdGxlJyB8fCB0aGlzLm1vZGUgPT09ICd2aWN0b3J5Jykge1xuICAgICAgcHlySGVpZ2h0ID0gTWF0aC5taW4odGhpcy5oZWlnaHQgKiAwLjQyLCB0aGlzLndpZHRoICogMC41NSwgMzAwKTtcbiAgICB9IGVsc2UgaWYgKGlzU2hvcnQpIHtcbiAgICAgIHB5ckhlaWdodCA9IE1hdGgubWluKHRoaXMuaGVpZ2h0ICogMC4zNCwgMTMwKTtcbiAgICB9IGVsc2UgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIHB5ckhlaWdodCA9IE1hdGgubWluKHRoaXMuaGVpZ2h0ICogMC4yMCwgMTY1KTtcbiAgICB9IGVsc2Uge1xuICAgICAgcHlySGVpZ2h0ID0gTWF0aC5taW4odGhpcy5oZWlnaHQgKiAwLjMxLCAyMjApO1xuICAgIH1cbiAgICBjb25zdCBweXJXaWR0aCA9IHB5ckhlaWdodCAqIDEuNTY7XG4gICAgY29uc3QgY2VudGVyWSA9XG4gICAgICB0aGlzLm1vZGUgPT09ICd0aXRsZSdcbiAgICAgICAgPyB0aGlzLmhlaWdodCAqIDAuNDZcbiAgICAgICAgOiB0aGlzLm1vZGUgPT09ICd2aWN0b3J5J1xuICAgICAgICAgID8gdGhpcy5oZWlnaHQgKiAwLjMxXG4gICAgICAgICAgOiB0aGlzLmhlaWdodCAqIHRoaXMucHlyYW1pZENlbnRlcllSYXRpbztcbiAgICBjb25zdCBiYXNlWSA9IGNlbnRlclkgKyBweXJIZWlnaHQgKiAwLjUyO1xuICAgIGNvbnN0IHJvd0hlaWdodCA9IHB5ckhlaWdodCAvIDQ7XG4gICAgcmV0dXJuIHsgY3gsIGJhc2VZLCBweXJXaWR0aCwgcHlySGVpZ2h0LCByb3dIZWlnaHQgfTtcbiAgfVxuXG4gIHRyaWdnZXJHb2xkZW5QdWxzZSh0aWVySW5kZXg6IG51bWJlciwgY2F0ZWdvcnk6ICdlbXBpcmljYWwnIHwgJ3JhdGlvbmFsJywgaXNDb2dpdG8gPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIGJhc2VZLCByb3dIZWlnaHQgfSA9IHRoaXMuZ2V0UHlyYW1pZEdlb21ldHJ5KCk7XG4gICAgY29uc3QgeSA9IGJhc2VZIC0gKHRpZXJJbmRleCArIDAuNSkgKiByb3dIZWlnaHQ7XG4gICAgY29uc3QgYWNjZW50ID0gaXNDb2dpdG8gPyAnI2ZmZDk3ZCcgOiBjYXRlZ29yeSA9PT0gJ2VtcGlyaWNhbCcgPyAnIzM4ZThmZicgOiAnI2I4N2FmZic7XG5cbiAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeSxcbiAgICAgIHJhZGl1czogMTYsXG4gICAgICBtYXhSYWRpdXM6IGlzQ29naXRvID8gMzQwIDogMTkwLFxuICAgICAgYWxwaGE6IDAuOTUsXG4gICAgICBjb2xvcjogJyNmNWM1NDInLFxuICAgICAgbGluZVdpZHRoOiBpc0NvZ2l0byA/IDUgOiAzLFxuICAgIH0pO1xuICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiA4LFxuICAgICAgbWF4UmFkaXVzOiBpc0NvZ2l0byA/IDI2MCA6IDE0MCxcbiAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgY29sb3I6IGFjY2VudCxcbiAgICAgIGxpbmVXaWR0aDogMixcbiAgICB9KTtcblxuICAgIHRoaXMuZmxhc2hDb2xvciA9ICcjZjVjNTQyJztcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSBpc0NvZ2l0byA/IDAuMjQgOiAwLjExO1xuXG4gICAgY29uc3QgY291bnQgPSBpc0NvZ2l0byA/IDM2IDogMTg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yO1xuICAgICAgY29uc3Qgc3BkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogKGlzQ29naXRvID8gMjAwIDogMTIwKTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYwLFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQgLSAzMCxcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0LFxuICAgICAgICBhbmdsZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2QW5nbGU6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIGNvbG9yOiBpICUgMiA9PT0gMCA/ICcjZmZkOTdkJyA6IGFjY2VudCxcbiAgICAgICAgc2hhcGU6ICdzcGFyaycsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB0cmlnZ2VyU2hhdHRlcihvcmlnaW5YPzogbnVtYmVyLCBvcmlnaW5ZPzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgeyBjeCwgYmFzZVksIHB5ckhlaWdodCB9ID0gdGhpcy5nZXRQeXJhbWlkR2VvbWV0cnkoKTtcbiAgICBjb25zdCB4ID0gb3JpZ2luWCA/PyBjeDtcbiAgICBjb25zdCB5ID0gb3JpZ2luWSA/PyBiYXNlWSAtIHB5ckhlaWdodCAqIDAuNDtcblxuICAgIHRoaXMuc2hha2VUaW1lID0gMC40MjtcbiAgICB0aGlzLnNoYWtlTWFnbml0dWRlID0gMTE7XG4gICAgdGhpcy5mbGFzaENvbG9yID0gJyNlODZmN2MnO1xuICAgIHRoaXMuZmxhc2hBbHBoYSA9IDAuMTg7XG5cbiAgICBjb25zdCBjb2xvcnMgPSBbJyNlODZmN2MnLCAnI2ZmOWM0NycsICcjZmZkOTdkJywgJyM5NGEzYjgnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI2OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDExMCArIE1hdGgucmFuZG9tKCkgKiAyNDA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDUwLFxuICAgICAgICB5OiB5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMzAsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCAtIDY1LFxuICAgICAgICBzaXplOiA2ICsgTWF0aC5yYW5kb20oKSAqIDksXG4gICAgICAgIGFuZ2xlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHZBbmdsZTogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBzaGFwZTogJ3NoYXJkJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRyaWdnZXJEaXNjYXJkUHVmZihjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgeSA9IHRoaXMuaGVpZ2h0ICogMC42NTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDUwICsgTWF0aC5yYW5kb20oKSAqIDkwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCAtIDIwLFxuICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICAgIGFuZ2xlOiAwLFxuICAgICAgICB2QW5nbGU6IDMsXG4gICAgICAgIGFscGhhOiAwLjksXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNCArIE1hdGgucmFuZG9tKCkgKiAwLjIsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaGFwZTogJ3NwYXJrJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHNwYXduRG91YnRXYXZlKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgYmFzZVksIHB5ckhlaWdodCB9ID0gdGhpcy5nZXRQeXJhbWlkR2VvbWV0cnkoKTtcbiAgICBjb25zdCBzdGFydFkgPSBNYXRoLm1heCg0OCwgYmFzZVkgLSBweXJIZWlnaHQgLSA1NCk7XG4gICAgdGhpcy5kb3VidFdhdmVzLnB1c2goe1xuICAgICAgeTogc3RhcnRZLFxuICAgICAgdGFyZ2V0WTogYmFzZVkgKyAyNCxcbiAgICAgIHNwZWVkOiAxMzUsXG4gICAgICBhbHBoYTogMC45NSxcbiAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBoaXRQeXJhbWlkOiBmYWxzZSxcbiAgICB9KTtcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcblxuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWUgLSBjbGFtcGVkRHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5mbGFzaEFscGhhID4gMCkge1xuICAgICAgdGhpcy5mbGFzaEFscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5mbGFzaEFscGhhIC0gY2xhbXBlZER0ICogMC41NSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBibG9jayBvZiB0aGlzLmxvY2tlZEJsb2Nrcykge1xuICAgICAgaWYgKGJsb2NrLmxvY2tBbmltIDwgMSkge1xuICAgICAgICBibG9jay5sb2NrQW5pbSA9IE1hdGgubWluKDEsIGJsb2NrLmxvY2tBbmltICsgY2xhbXBlZER0ICogMy4yKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogY2xhbXBlZER0O1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBwLnZ5ICs9IChwLnNoYXBlID09PSAnc2hhcmQnID8gNDIwIDogNjApICogY2xhbXBlZER0O1xuICAgICAgcC5hbmdsZSArPSBwLnZBbmdsZSAqIGNsYW1wZWREdDtcbiAgICAgIHAuYWxwaGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwdWxzZSB3YXZlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnB1bHNlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMucHVsc2VzW2ldO1xuICAgICAgdy5yYWRpdXMgKz0gKHcubWF4UmFkaXVzIC0gdy5yYWRpdXMpICogTWF0aC5taW4oMSwgY2xhbXBlZER0ICogNC41KSArIDQwICogY2xhbXBlZER0O1xuICAgICAgdy5hbHBoYSAtPSBjbGFtcGVkRHQgKiAxLjI1O1xuICAgICAgaWYgKHcuYWxwaGEgPD0gMCB8fCB3LnJhZGl1cyA+PSB3Lm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLnB1bHNlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIERlc2NhcnRlcydzIERlbW9uIGRvdWJ0IHdhdmVzXG4gICAgY29uc3QgeyBjeCwgYmFzZVksIHB5ckhlaWdodCB9ID0gdGhpcy5nZXRQeXJhbWlkR2VvbWV0cnkoKTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5kb3VidFdhdmVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBkdyA9IHRoaXMuZG91YnRXYXZlc1tpXTtcbiAgICAgIGR3LnkgKz0gZHcuc3BlZWQgKiBjbGFtcGVkRHQ7XG4gICAgICBkdy5waGFzZSArPSBjbGFtcGVkRHQgKiA4O1xuICAgICAgaWYgKCFkdy5oaXRQeXJhbWlkICYmIGR3LnkgPj0gYmFzZVkgLSBweXJIZWlnaHQgKiAwLjU1KSB7XG4gICAgICAgIGR3LmhpdFB5cmFtaWQgPSB0cnVlO1xuICAgICAgICAvLyBHb2xkZW4gZGVmbGVjdGlvbiBzcGFya3Mgb2ZmIHRoZSBzdHVyZHkga25vd2xlZGdlIGJsb2NrcyFcbiAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAxMDsgaysrKSB7XG4gICAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgICB4OiBjeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0MCxcbiAgICAgICAgICAgIHk6IGR3LnksXG4gICAgICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTEwLFxuICAgICAgICAgICAgdnk6IC00MCAtIE1hdGgucmFuZG9tKCkgKiA4MCxcbiAgICAgICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICAgICAgYW5nbGU6IDAsXG4gICAgICAgICAgICB2QW5nbGU6IDQsXG4gICAgICAgICAgICBhbHBoYTogMC45LFxuICAgICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICAgIG1heExpZmU6IDAuNDUsXG4gICAgICAgICAgICBjb2xvcjogJyNmZmQ5N2QnLFxuICAgICAgICAgICAgc2hhcGU6ICdzcGFyaycsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChkdy55ID4gZHcudGFyZ2V0WSkge1xuICAgICAgICBkdy5hbHBoYSAtPSBjbGFtcGVkRHQgKiAyLjU7XG4gICAgICB9XG4gICAgICBpZiAoZHcuYWxwaGEgPD0gMCkge1xuICAgICAgICB0aGlzLmRvdWJ0V2F2ZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gU2NyZWVuIHNoYWtlIHRyYW5zZm9ybVxuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIGNvbnN0IGludGVuc2l0eSA9ICh0aGlzLnNoYWtlVGltZSAvIDAuNDIpICogdGhpcy5zaGFrZU1hZ25pdHVkZTtcbiAgICAgIGNvbnN0IHN4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMiAqIGludGVuc2l0eTtcbiAgICAgIGNvbnN0IHN5ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMiAqIGludGVuc2l0eTtcbiAgICAgIGN0eC50cmFuc2xhdGUoc3gsIHN5KTtcbiAgICB9XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIHBsYXRlXG4gICAgdGhpcy5kcmF3QmFja2dyb3VuZChjdHgpO1xuXG4gICAgLy8gMi4gQW1iaWVudCBwcmlzbSBkdXN0IG1vdGVzXG4gICAgdGhpcy5kcmF3TW90ZXMoY3R4KTtcblxuICAgIC8vIDMuIENsYXNzaWNhbCBLbm93bGVkZ2UgUHlyYW1pZCBUcnVzcyAmIExvY2tlZCBQcmlzbSBCbG9ja3NcbiAgICB0aGlzLmRyYXdQeXJhbWlkKGN0eCk7XG5cbiAgICAvLyA0LiBEZXNjYXJ0ZXMncyBEZW1vbiAmIERvdWJ0LVdhdmVzIChUaWVyIDQpXG4gICAgaWYgKHRoaXMuZGVtb25BY3RpdmUgJiYgIXRoaXMuZGVtb25CYW5pc2hlZCkge1xuICAgICAgdGhpcy5kcmF3RGVtb24oY3R4KTtcbiAgICB9XG4gICAgdGhpcy5kcmF3RG91YnRXYXZlcyhjdHgpO1xuXG4gICAgLy8gNS4gR29sZGVuIHB1bHNlIHJpbmdzICYgc2hhdHRlciBwYXJ0aWNsZXNcbiAgICB0aGlzLmRyYXdQdWxzZXMoY3R4KTtcbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXMoY3R4KTtcblxuICAgIC8vIDYuIFN1YnRsZSBzY3JlZW4gZmxhc2ggb24gbG9jayBvciBzaGF0dGVyXG4gICAgaWYgKHRoaXMuZmxhc2hBbHBoYSA+IDAuMDA1KSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gdGhpcy5mbGFzaENvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gdGhpcy5mbGFzaEFscGhhO1xuICAgICAgY3R4LmZpbGxSZWN0KC0yMCwgLTIwLCB0aGlzLndpZHRoICsgNDAsIHRoaXMuaGVpZ2h0ICsgNDApO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2dyb3VuZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjMsXG4gICAgICA0MCxcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuODVcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMTYyMTNlJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJyMwZTE1MjknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzA3MGIxNicpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5iZ0ltZyAmJiB0aGlzLmJnSW1nLmNvbXBsZXRlICYmIHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggLyB0aGlzLmJnSW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCBjYW52YXNBc3BlY3QgPSB0aGlzLndpZHRoIC8gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHJhd1cgPSB0aGlzLndpZHRoO1xuICAgICAgbGV0IGRyYXdIID0gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHJhd1ggPSAwO1xuICAgICAgbGV0IGRyYXdZID0gMDtcbiAgICAgIGlmIChjYW52YXNBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd0ggPSB0aGlzLndpZHRoIC8gaW1nQXNwZWN0O1xuICAgICAgICBkcmF3WSA9ICh0aGlzLmhlaWdodCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gdGhpcy5oZWlnaHQgKiBpbWdBc3BlY3Q7XG4gICAgICAgIGRyYXdYID0gKHRoaXMud2lkdGggLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC40MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgZHJhd1gsIGRyYXdZLCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZGFyayB2aWduZXR0ZSBmb3IgZm9yZWdyb3VuZCBjYXJkIHJlYWRhYmlsaXR5XG4gICAgY29uc3QgdmlnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC40NSxcbiAgICAgIE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMjUsXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjcyXG4gICAgKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDExLCAxNiwgMzIsIDAuMTApJyk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgxLCAncmdiYSg2LCA5LCAyMCwgMC43NCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdmlnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdNb3RlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIGNvbnN0IG14ID0gKChtLnggKyB0aGlzLnRpbWUgKiBtLnNwZWVkICogMTgpICUgMTAwKSAqIDAuMDEgKiB0aGlzLndpZHRoO1xuICAgICAgY29uc3QgbXkgPVxuICAgICAgICAoKG0ueSAtIHRoaXMudGltZSAqIG0uc3BlZWQgKiAyNiArIDEwMDApICUgMTAwKSAqIDAuMDEgKiB0aGlzLmhlaWdodCArXG4gICAgICAgIE1hdGguc2luKHRoaXMudGltZSAqIDEuMiArIG0ucGhhc2UpICogNjtcbiAgICAgIGNvbnN0IGFscGhhID0gMC4xOCArIDAuMjIgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogMS44ICsgbS5waGFzZSkpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjE3LCAxMjUsICR7YWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobXgsIG15LCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQeXJhbWlkKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgeyBjeCwgYmFzZVksIHB5cldpZHRoLCBweXJIZWlnaHQsIHJvd0hlaWdodCB9ID0gdGhpcy5nZXRQeXJhbWlkR2VvbWV0cnkoKTtcbiAgICBjb25zdCBhcGV4WSA9IGJhc2VZIC0gcHlySGVpZ2h0O1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIFNvZnQgZ29sZGVuIGF1cmEgYmVoaW5kIHB5cmFtaWRcbiAgICBjb25zdCBhdXJhID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgY3gsXG4gICAgICBiYXNlWSAtIHB5ckhlaWdodCAqIDAuNDUsXG4gICAgICAxMCxcbiAgICAgIGN4LFxuICAgICAgYmFzZVkgLSBweXJIZWlnaHQgKiAwLjQ1LFxuICAgICAgcHlyV2lkdGggKiAwLjc1XG4gICAgKTtcbiAgICBjb25zdCBhdXJhSW50ZW5zaXR5ID0gdGhpcy5tb2RlID09PSAndmljdG9yeScgPyAwLjM0IDogMC4xNjtcbiAgICBhdXJhLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNDUsIDE5NywgNjYsICR7YXVyYUludGVuc2l0eX0pYCk7XG4gICAgYXVyYS5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjA3KScpO1xuICAgIGF1cmEuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDExLCAxNiwgMzIsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGF1cmE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGJhc2VZIC0gcHlySGVpZ2h0ICogMC40NSwgcHlyV2lkdGggKiAwLjc1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENsYXNzaWNhbCBibHVlcHJpbnQgY29tcGFzcyBhcmMgYmVoaW5kIGFwZXhcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDE5NywgNjYsIDAuMTgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgYmFzZVkgLSBweXJIZWlnaHQgKiAwLjQ1LCBweXJIZWlnaHQgKiAwLjY0LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBCYXNlIHBlZGVzdGFsIGxpbmVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDE5NywgNjYsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIHB5cldpZHRoICogMC41OCwgYmFzZVkgKyA0KTtcbiAgICBjdHgubGluZVRvKGN4ICsgcHlyV2lkdGggKiAwLjU4LCBiYXNlWSArIDQpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIERyYXcgdGhlIDQgcHlyYW1pZCB0aWVyczogcm93IDAgKDQgc2xvdHMpLCByb3cgMSAoMyBzbG90cyksIHJvdyAyICgyIHNsb3RzKSwgcm93IDMgKDEgY2Fwc3RvbmUpXG4gICAgY29uc3Qgcm93U2xvdENvdW50cyA9IFs0LCAzLCAyLCAxXTtcblxuICAgIGZvciAobGV0IHJvdyA9IDA7IHJvdyA8IDQ7IHJvdysrKSB7XG4gICAgICBjb25zdCBzbG90cyA9IHJvd1Nsb3RDb3VudHNbcm93XTtcbiAgICAgIGNvbnN0IHlCb3R0b20gPSBiYXNlWSAtIHJvdyAqIHJvd0hlaWdodDtcbiAgICAgIGNvbnN0IHlUb3AgPSB5Qm90dG9tIC0gcm93SGVpZ2h0O1xuXG4gICAgICAvLyBJbnRlcnBvbGF0ZSBsZWZ0L3JpZ2h0IHB5cmFtaWQgZWRnZXMgYXQgeUJvdHRvbSBhbmQgeVRvcFxuICAgICAgY29uc3QgdEJvdCA9IHJvdyAvIDQ7XG4gICAgICBjb25zdCB0VG9wID0gKHJvdyArIDEpIC8gNDtcbiAgICAgIGNvbnN0IGhhbGZXQm90ID0gKHB5cldpZHRoICogMC41KSAqICgxIC0gdEJvdCk7XG4gICAgICBjb25zdCBoYWxmV1RvcCA9IChweXJXaWR0aCAqIDAuNSkgKiAoMSAtIHRUb3ApO1xuXG4gICAgICBmb3IgKGxldCBzbG90ID0gMDsgc2xvdCA8IHNsb3RzOyBzbG90KyspIHtcbiAgICAgICAgY29uc3QgZjAgPSBzbG90IC8gc2xvdHM7XG4gICAgICAgIGNvbnN0IGYxID0gKHNsb3QgKyAxKSAvIHNsb3RzO1xuXG4gICAgICAgIGNvbnN0IGJsWCA9IGN4IC0gaGFsZldCb3QgKyBmMCAqIGhhbGZXQm90ICogMjtcbiAgICAgICAgY29uc3QgYnJYID0gY3ggLSBoYWxmV0JvdCArIGYxICogaGFsZldCb3QgKiAyO1xuICAgICAgICBjb25zdCB0bFggPSBjeCAtIGhhbGZXVG9wICsgZjAgKiBoYWxmV1RvcCAqIDI7XG4gICAgICAgIGNvbnN0IHRyWCA9IGN4IC0gaGFsZldUb3AgKyBmMSAqIGhhbGZXVG9wICogMjtcblxuICAgICAgICAvLyBTbGlnaHQgYmV2ZWwgaW5zZXQgYmV0d2VlbiBibG9ja3NcbiAgICAgICAgY29uc3QgcGFkID0gMi41O1xuICAgICAgICBjb25zdCBsb2NrZWQgPSB0aGlzLmxvY2tlZEJsb2Nrcy5maW5kKFxuICAgICAgICAgIChiKSA9PiBiLnRpZXJJbmRleCA9PT0gcm93ICYmIGIuc2xvdEluZGV4ID09PSBzbG90XG4gICAgICAgICk7XG5cbiAgICAgICAgLy8gT24gdGl0bGUgc2NyZWVuLCBhbmltYXRlIGEgZ2VudGxlIGRlbW8gc2hpbW1lclxuICAgICAgICBjb25zdCB0aXRsZURlbW8gPSB0aGlzLm1vZGUgPT09ICd0aXRsZSc7XG5cbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBpZiAocm93ID09PSAzKSB7XG4gICAgICAgICAgLy8gVHJpYW5ndWxhciBjYXBzdG9uZVxuICAgICAgICAgIGN0eC5tb3ZlVG8oY3gsIHlUb3AgKyBwYWQpO1xuICAgICAgICAgIGN0eC5saW5lVG8oYnJYIC0gcGFkLCB5Qm90dG9tIC0gcGFkKTtcbiAgICAgICAgICBjdHgubGluZVRvKGJsWCArIHBhZCwgeUJvdHRvbSAtIHBhZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3R4Lm1vdmVUbyh0bFggKyBwYWQsIHlUb3AgKyBwYWQpO1xuICAgICAgICAgIGN0eC5saW5lVG8odHJYIC0gcGFkLCB5VG9wICsgcGFkKTtcbiAgICAgICAgICBjdHgubGluZVRvKGJyWCAtIHBhZCwgeUJvdHRvbSAtIHBhZCk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhibFggKyBwYWQsIHlCb3R0b20gLSBwYWQpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgICAgICBpZiAobG9ja2VkKSB7XG4gICAgICAgICAgY29uc3QgYW5pbSA9IGxvY2tlZC5sb2NrQW5pbTtcbiAgICAgICAgICBjb25zdCBpc0VtcCA9IGxvY2tlZC5jYXRlZ29yeSA9PT0gJ2VtcGlyaWNhbCc7XG4gICAgICAgICAgY29uc3QgaXNDYXAgPSBCb29sZWFuKGxvY2tlZC5pc0NvZ2l0bykgfHwgcm93ID09PSAzO1xuICAgICAgICAgIGNvbnN0IGZpbGxHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KGN4LCB5VG9wLCBjeCwgeUJvdHRvbSk7XG4gICAgICAgICAgaWYgKGlzQ2FwKSB7XG4gICAgICAgICAgICBmaWxsR3JhZC5hZGRDb2xvclN0b3AoMCwgJyNmZmYzYjAnKTtcbiAgICAgICAgICAgIGZpbGxHcmFkLmFkZENvbG9yU3RvcCgwLjUsICcjZjVjNTQyJyk7XG4gICAgICAgICAgICBmaWxsR3JhZC5hZGRDb2xvclN0b3AoMSwgJyNjODhhMWUnKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKGlzRW1wKSB7XG4gICAgICAgICAgICBmaWxsR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjg1KScpO1xuICAgICAgICAgICAgZmlsbEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4LCA5MiwgMTM4LCAwLjkyKScpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBmaWxsR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTg0LCAxMjIsIDI1NSwgMC44NiknKTtcbiAgICAgICAgICAgIGZpbGxHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg3OCwgMzgsIDEzOCwgMC45NCknKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMjUgKyAwLjc1ICogYW5pbTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gZmlsbEdyYWQ7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICAgIC8vIEx1bWlub3VzIGdvbGQgYmV2ZWwgc3Ryb2tlXG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNDYXAgPyAnI2ZmZjVjMCcgOiAnI2Y1YzU0Mic7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzQ2FwID8gMi41IDogMS43NTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgICAvLyBJbnRlcm5hbCBwcmlzbSBoaWdobGlnaHQgZmFjZXRcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjMyKSc7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGlmIChyb3cgPT09IDMpIHtcbiAgICAgICAgICAgIGN0eC5tb3ZlVG8oY3gsIHlUb3AgKyBwYWQgKyA0KTtcbiAgICAgICAgICAgIGN0eC5saW5lVG8oY3gsIHlCb3R0b20gLSBwYWQgLSA0KTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY3R4Lm1vdmVUbygodGxYICsgdHJYKSAqIDAuNSwgeVRvcCArIHBhZCArIDMpO1xuICAgICAgICAgICAgY3R4LmxpbmVUbygoYmxYICsgYnJYKSAqIDAuNSwgeUJvdHRvbSAtIHBhZCAtIDMpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgICAgIC8vIElmIGNhcHN0b25lIGlzIGxvY2tlZCBhbmQgc3ByaXRlIGlzIGxvYWRlZCwgZHJhdyByYWRpYW50IHByaXNtX2NhcHN0b25lIHNwcml0ZVxuICAgICAgICAgIGlmIChyb3cgPT09IDMgJiYgdGhpcy5jYXBzdG9uZUltZyAmJiB0aGlzLmNhcHN0b25lSW1nLmNvbXBsZXRlKSB7XG4gICAgICAgICAgICBjb25zdCBjYXBTaXplID0gcm93SGVpZ2h0ICogMS40ODtcbiAgICAgICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZmZDk3ZCc7XG4gICAgICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDE4ICsgTWF0aC5zaW4odGhpcy50aW1lICogMykgKiA2O1xuICAgICAgICAgICAgY3R4LmRyYXdJbWFnZShcbiAgICAgICAgICAgICAgdGhpcy5jYXBzdG9uZUltZyxcbiAgICAgICAgICAgICAgY3ggLSBjYXBTaXplICogMC41LFxuICAgICAgICAgICAgICB5VG9wIC0gY2FwU2l6ZSAqIDAuMTQsXG4gICAgICAgICAgICAgIGNhcFNpemUsXG4gICAgICAgICAgICAgIGNhcFNpemVcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBCbHVlcHJpbnQgdHJ1c3MgZW1wdHkgc2xvdFxuICAgICAgICAgIGNvbnN0IHNoaW1tZXIgPSB0aXRsZURlbW9cbiAgICAgICAgICAgID8gMC4xNCArIDAuMDggKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAyICsgcm93ICogMC44ICsgc2xvdCAqIDAuNilcbiAgICAgICAgICAgIDogMC4wOTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMzAsIDQ4LCA4NiwgJHtzaGltbWVyICsgMC4yNH0pYDtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHRpdGxlRGVtb1xuICAgICAgICAgICAgPyAncmdiYSgyNDUsIDE5NywgNjYsIDAuNTUpJ1xuICAgICAgICAgICAgOiAncmdiYSgxNDgsIDE3OCwgMjI0LCAwLjM0KSc7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgICAgLy8gRGlhZ29uYWwgdHJ1c3MgY3Jvc3MtYnJhY2UgaW5zaWRlIGVtcHR5IGJsdWVwcmludCBzbG90XG4gICAgICAgICAgaWYgKHJvdyA8IDMpIHtcbiAgICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTc4LCAyMjQsIDAuMTQpJztcbiAgICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAwLjk7XG4gICAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgICBjdHgubW92ZVRvKHRsWCArIHBhZCwgeVRvcCArIHBhZCk7XG4gICAgICAgICAgICBjdHgubGluZVRvKGJyWCAtIHBhZCwgeUJvdHRvbSAtIHBhZCk7XG4gICAgICAgICAgICBjdHgubW92ZVRvKHRyWCAtIHBhZCwgeVRvcCArIHBhZCk7XG4gICAgICAgICAgICBjdHgubGluZVRvKGJsWCArIHBhZCwgeUJvdHRvbSAtIHBhZCk7XG4gICAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgY2xhc3NpY2FsIGdvbGRlbiBweXJhbWlkIG91dGxpbmVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDE5NywgNjYsIDAuNjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBhcGV4WSk7XG4gICAgY3R4LmxpbmVUbyhjeCArIHB5cldpZHRoICogMC41LCBiYXNlWSk7XG4gICAgY3R4LmxpbmVUbyhjeCAtIHB5cldpZHRoICogMC41LCBiYXNlWSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEZsb2F0aW5nIGNhcHN0b25lIHByZXZpZXcgb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3RpdGxlJyAmJiB0aGlzLmNhcHN0b25lSW1nICYmIHRoaXMuY2Fwc3RvbmVJbWcuY29tcGxldGUpIHtcbiAgICAgIGNvbnN0IGhvdmVyID0gTWF0aC5zaW4odGhpcy50aW1lICogMi4xKSAqIDU7XG4gICAgICBjb25zdCBjYXBTaXplID0gcm93SGVpZ2h0ICogMS40NTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZmZDk3ZCc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgICAgY3R4LmRyYXdJbWFnZShcbiAgICAgICAgdGhpcy5jYXBzdG9uZUltZyxcbiAgICAgICAgY3ggLSBjYXBTaXplICogMC41LFxuICAgICAgICBhcGV4WSAtIGNhcFNpemUgKiAwLjI4ICsgaG92ZXIsXG4gICAgICAgIGNhcFNpemUsXG4gICAgICAgIGNhcFNpemVcbiAgICAgICk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEZW1vbihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIGJhc2VZLCBweXJIZWlnaHQgfSA9IHRoaXMuZ2V0UHlyYW1pZEdlb21ldHJ5KCk7XG4gICAgY29uc3QgaG92ZXJYID0gY3ggKyBNYXRoLnNpbih0aGlzLnRpbWUgKiAxLjQpICogMjg7XG4gICAgY29uc3QgaG92ZXJZID0gTWF0aC5tYXgoNTgsIGJhc2VZIC0gcHlySGVpZ2h0IC0gMzYpICsgTWF0aC5jb3ModGhpcy50aW1lICogMi4zKSAqIDU7XG4gICAgY29uc3Qgc2l6ZSA9IHRoaXMuaGVpZ2h0IDwgNDYwID8gNTQgOiA3NjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gRWVyaWUgdmlvbGV0IGhhbG8gYmVoaW5kIERlc2NhcnRlcydzIERlbW9uXG4gICAgY29uc3QgaGFsbyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChob3ZlclgsIGhvdmVyWSwgNCwgaG92ZXJYLCBob3ZlclksIHNpemUgKiAwLjkpO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE4NCwgMTIyLCAyNTUsIDAuNDUpJyk7XG4gICAgaGFsby5hZGRDb2xvclN0b3AoMC42LCAncmdiYSgyMzIsIDExMSwgMTI0LCAwLjE2KScpO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDExLCAxNiwgMzIsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGhhbG87XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoaG92ZXJYLCBob3ZlclksIHNpemUgKiAwLjksIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgaWYgKHRoaXMuZGVtb25JbWcgJiYgdGhpcy5kZW1vbkltZy5jb21wbGV0ZSAmJiB0aGlzLmRlbW9uSW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5kZW1vbkltZywgaG92ZXJYIC0gc2l6ZSAqIDAuNSwgaG92ZXJZIC0gc2l6ZSAqIDAuNSwgc2l6ZSwgc2l6ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2I4N2FmZic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGhvdmVyWCwgaG92ZXJZLCBzaXplICogMC4zNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RvdWJ0V2F2ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kb3VidFdhdmVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3gsIHB5cldpZHRoIH0gPSB0aGlzLmdldFB5cmFtaWRHZW9tZXRyeSgpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBkdyBvZiB0aGlzLmRvdWJ0V2F2ZXMpIHtcbiAgICAgIGNvbnN0IGhhbGZTcGFuID0gcHlyV2lkdGggKiAwLjcyO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTg0LCAxMjIsIDI1NSwgJHsoZHcuYWxwaGEgKiAwLjg1KS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzdGVwcyA9IDI4O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgICBjb25zdCB4ID0gY3ggLSBoYWxmU3BhbiArIHQgKiBoYWxmU3BhbiAqIDI7XG4gICAgICAgIGNvbnN0IHdhdmVZID0gZHcueSArIE1hdGguc2luKHQgKiBNYXRoLlBJICogNSArIGR3LnBoYXNlKSAqIDc7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHdhdmVZKTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHdhdmVZKTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjMyLCAxMTEsIDEyNCwgJHsoZHcuYWxwaGEgKiAwLjQ1KS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IGkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgeCA9IGN4IC0gaGFsZlNwYW4gKyB0ICogaGFsZlNwYW4gKiAyO1xuICAgICAgICBjb25zdCB3YXZlWSA9IGR3LnkgLSA1ICsgTWF0aC5jb3ModCAqIE1hdGguUEkgKiA1ICsgZHcucGhhc2UpICogNTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgd2F2ZVkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgd2F2ZVkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UHVsc2VzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy5wdWxzZXMpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHcuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCB3LmFscGhhKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSB3LmxpbmVXaWR0aDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMody54LCB3LnksIHcucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocC54LCBwLnkpO1xuICAgICAgY3R4LnJvdGF0ZShwLmFuZ2xlKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIHAuYWxwaGEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBpZiAocC5zaGFwZSA9PT0gJ3NoYXJkJykge1xuICAgICAgICAvLyBTaGFycCB0cmlhbmd1bGFyIHByaXNtIHNoYXJkXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAtcC5zaXplKTtcbiAgICAgICAgY3R4LmxpbmVUbyhwLnNpemUgKiAwLjcyLCBwLnNpemUgKiAwLjY1KTtcbiAgICAgICAgY3R4LmxpbmVUbygtcC5zaXplICogMC42LCBwLnNpemUgKiAwLjQpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBHbG93aW5nIGRpYW1vbmQgc3BhcmtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKDAsIC1wLnNpemUpO1xuICAgICAgICBjdHgubGluZVRvKHAuc2l6ZSAqIDAuNjUsIDApO1xuICAgICAgICBjdHgubGluZVRvKDAsIHAuc2l6ZSk7XG4gICAgICAgIGN0eC5saW5lVG8oLXAuc2l6ZSAqIDAuNjUsIDApO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBCZWxpZWZDYXJkLCBHbG9zc2FyeUVudHJ5LCBUaWVyQ29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ0FURUdPUllfTUVUQSA9IHtcbiAgZW1waXJpY2FsOiB7XG4gICAgaWQ6ICdlbXBpcmljYWwnIGFzIGNvbnN0LFxuICAgIHRpdGxlOiAnRW1waXJpY2FsIEV2aWRlbmNlJyxcbiAgICBzaG9ydFRpdGxlOiAnRW1waXJpY2FsJyxcbiAgICByb2xlOiAnUHlyYW1pZCBTdG9uZScsXG4gICAga2V5SGludDogJzEnLFxuICAgIHRhZ2xpbmU6ICdUZXN0ZWQgYnkgc2Vuc2VzICYgZXhwZXJpbWVudHMnLFxuICAgIGNvbG9ySGV4OiAnIzM4ZThmZicsXG4gICAgaXNQeXJhbWlkOiB0cnVlLFxuICB9LFxuICByYXRpb25hbDoge1xuICAgIGlkOiAncmF0aW9uYWwnIGFzIGNvbnN0LFxuICAgIHRpdGxlOiAnRGVkdWN0aXZlIFJhdGlvbmFsIFByb29mJyxcbiAgICBzaG9ydFRpdGxlOiAnUmF0aW9uYWwgUHJvb2YnLFxuICAgIHJvbGU6ICdQeXJhbWlkIFN0b25lJyxcbiAgICBrZXlIaW50OiAnMicsXG4gICAgdGFnbGluZTogJ1Byb3ZlbiBieSBwdXJlIGxvZ2ljICYgbWF0aCcsXG4gICAgY29sb3JIZXg6ICcjYjg3YWZmJyxcbiAgICBpc1B5cmFtaWQ6IHRydWUsXG4gIH0sXG4gIG9waW5pb246IHtcbiAgICBpZDogJ29waW5pb24nIGFzIGNvbnN0LFxuICAgIHRpdGxlOiAnTWVyZSBPcGluaW9uJyxcbiAgICBzaG9ydFRpdGxlOiAnTWVyZSBPcGluaW9uJyxcbiAgICByb2xlOiAnRGlzY2FyZCBCaW4nLFxuICAgIGtleUhpbnQ6ICczJyxcbiAgICB0YWdsaW5lOiAnR3Vlc3NlcywgdGFzdGVzICYgcnVtb3JzJyxcbiAgICBjb2xvckhleDogJyNlODZmN2MnLFxuICAgIGlzUHlyYW1pZDogZmFsc2UsXG4gIH0sXG4gIGdldHRpZXI6IHtcbiAgICBpZDogJ2dldHRpZXInIGFzIGNvbnN0LFxuICAgIHRpdGxlOiAnTHVja3kgR2V0dGllciBDb2luY2lkZW5jZScsXG4gICAgc2hvcnRUaXRsZTogJ0dldHRpZXIgTHVjaycsXG4gICAgcm9sZTogJ0Rpc2NhcmQgQmluJyxcbiAgICBrZXlIaW50OiAnNCcsXG4gICAgdGFnbGluZTogJ1JpZ2h0IG9ubHkgYnkgc2hlZXIgYWNjaWRlbnQnLFxuICAgIGNvbG9ySGV4OiAnI2ZmOWM0NycsXG4gICAgaXNQeXJhbWlkOiBmYWxzZSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnRXBpc3RlbW9sb2d5JyxcbiAgICB0YWc6ICdDb3JlIFN0dWR5JyxcbiAgICBjb2xvcjogJ2dvbGQnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgc3R1ZHkgb2Yga25vd2xlZGdlIFx1MjAxNCBob3cgd2UgdGVsbCB0aGUgZGlmZmVyZW5jZSBiZXR3ZWVuIHdoYXQgd2UgdHJ1bHkga25vdyBhbmQgd2hhdCB3ZSBtZXJlbHkgZ3Vlc3MuJyxcbiAgICBleGFtcGxlOiAnQXNraW5nIFwiSG93IGNhbiB3ZSBwcm92ZSB0aGlzIGNsYWltIGlzIHJlbGlhYmxlP1wiIGJlZm9yZSBidWlsZGluZyBvbiBpdC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0VtcGlyaWNhbCBFdmlkZW5jZScsXG4gICAgdGFnOiAnRW1waXJpY2lzbScsXG4gICAgY29sb3I6ICdjeWFuJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnS25vd2xlZGdlIGdhaW5lZCBieSBvYnNlcnZpbmcgdGhlIHdvcmxkIHdpdGggb3VyIHNlbnNlcywgbWVhc3VyaW5nIGNhcmVmdWxseSwgYW5kIHJ1bm5pbmcgcmVwZWF0YWJsZSBleHBlcmltZW50cy4nLFxuICAgIGV4YW1wbGU6ICdNZWFzdXJpbmcgd2l0aCBhIHRoZXJtb21ldGVyIHRoYXQgd2F0ZXIgYm9pbHMgYXQgMTAwXHUwMEIwQyBhdCBzZWEgbGV2ZWwuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdEZWR1Y3RpdmUgUmF0aW9uYWwgUHJvb2YnLFxuICAgIHRhZzogJ1JhdGlvbmFsaXNtJyxcbiAgICBjb2xvcjogJ3Zpb2xldCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0tub3dsZWRnZSBidWlsdCBmcm9tIHB1cmUgbG9naWMgYW5kIG1hdGguIElmIHRoZSBzdGFydGluZyBydWxlcyAocHJlbWlzZXMpIGFyZSB0cnVlLCB0aGUgY29uY2x1c2lvbiBNVVNUIGJlIHRydWUuJyxcbiAgICBleGFtcGxlOiAnQWxsIHRyaWFuZ2xlcyBoYXZlIDMgc2lkZXM7IHRoaXMgc2hhcGUgaXMgYSB0cmlhbmdsZTsgdGhlcmVmb3JlIGl0IGhhcyAzIHNpZGVzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTWVyZSBPcGluaW9uJyxcbiAgICB0YWc6ICdVbnN0YWJsZScsXG4gICAgY29sb3I6ICdyb3NlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnUGVyc29uYWwgcHJlZmVyZW5jZXMsIGh1bmNoZXMsIG9yIHVudmVyaWZpZWQgcnVtb3JzLiBGaW5lIGZvciBjb252ZXJzYXRpb24sIGJ1dCB0b28gc2hha3kgdG8gc3VwcG9ydCB0cnV0aC4nLFxuICAgIGV4YW1wbGU6ICdcIk1pbnQgY2hvY29sYXRlIGNoaXAgaXMgdGhlIGJlc3QgaWNlIGNyZWFtIGZsYXZvci5cIicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnR2V0dGllciBDYXNlJyxcbiAgICB0YWc6ICdMdWNreSBDb2luY2lkZW5jZScsXG4gICAgY29sb3I6ICdhbWJlcicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgYmVsaWVmIHRoYXQgaGFwcGVucyB0byBiZSB0cnVlIE9OTFkgYnkgcHVyZSBsdWNrLCB1c2luZyBhIGJyb2tlbiBvciBhY2NpZGVudGFsIGNsdWUuIEJlaW5nIHJpZ2h0IGJ5IGFjY2lkZW50IGlzIG5vdCByZWFsIGtub3dsZWRnZSEnLFxuICAgIGV4YW1wbGU6ICdHbGFuY2luZyBhdCBhIHN0b3BwZWQgY2xvY2sgYXQgMzowMCB3aGVuIGl0IGhhcHBlbnMgdG8gYWN0dWFsbHkgYmUgMzowMC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogXCJEZXNjYXJ0ZXMncyBEZW1vbiAmIENvZ2l0b1wiLFxuICAgIHRhZzogJ1VsdGltYXRlIFRlc3QnLFxuICAgIGNvbG9yOiAnZ29sZCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgZmFtb3VzIHRob3VnaHQgZXhwZXJpbWVudDogXCJXaGF0IGlmIGEgdHJpY2tzdGVyIG1ha2VzIG15IHNlbnNlcyBkcmVhbSBldmVyeXRoaW5nP1wiIEV2ZW4gdGhlbiwgZG91YnRpbmcgcHJvdmVzIHlvdSBhcmUgdGhpbmtpbmcgXHUyMDE0IFwiSSB0aGluaywgdGhlcmVmb3JlIEkgYW1cIiAodGhlIENvZ2l0bykuJyxcbiAgICBleGFtcGxlOiAnWW91IGNhbm5vdCBkb3VidCB0aGF0IGEgdGhpbmtpbmcgbWluZCBpcyBkb2luZyB0aGUgZG91YnRpbmcgcmlnaHQgbm93LicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfQ0FSRFM6IEJlbGllZkNhcmRbXSA9IFtcbiAge1xuICAgIGlkOiAndHV0LTEnLFxuICAgIHN0YXRlbWVudDogJ1dhdGVyIGJvaWxzIGF0IDEwMFx1MDBCMEMgYXQgc2VhIGxldmVsIHdoZW4gbWVhc3VyZWQgd2l0aCBhIHRoZXJtb21ldGVyLicsXG4gICAgY2F0ZWdvcnk6ICdlbXBpcmljYWwnLFxuICAgIHNvdXJjZU1ldGhvZDogJ1JlcGVhdGFibGUgbGFiIG1lYXN1cmVtZW50IHVzaW5nIGEgY2FsaWJyYXRlZCB0aGVybW9tZXRlci4nLFxuICAgIG1pc3Rha2VIaW50OlxuICAgICAgJ1RoaXMgY2FuIGJlIG1lYXN1cmVkIGFuZCB0ZXN0ZWQgaW4gdGhlIHJlYWwgd29ybGQgXHUyMDE0IGRyYWcgb3Igc2VuZCBpdCB0byBFbXBpcmljYWwgRXZpZGVuY2UhJyxcbiAgICBzdWNjZXNzTm90ZTogJ1NvbGlkISBSZXBlYXRhYmxlIHNlbnNvcnkgbWVhc3VyZW1lbnRzIGxvY2sgcmlnaHQgaW50byB5b3VyIFB5cmFtaWQgZm91bmRhdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0dXQtMicsXG4gICAgc3RhdGVtZW50OiAnUGluZWFwcGxlIGlzIGRlZmluaXRlbHkgdGhlIGdyZWF0ZXN0IHBpenphIHRvcHBpbmcgaW4gaGlzdG9yeS4nLFxuICAgIGNhdGVnb3J5OiAnb3BpbmlvbicsXG4gICAgc291cmNlTWV0aG9kOiAnUGVyc29uYWwgdGFzdGUgcHJlZmVyZW5jZSBcdTIwMTQgdmFyaWVzIGZyb20gcGVyc29uIHRvIHBlcnNvbi4nLFxuICAgIG1pc3Rha2VIaW50OlxuICAgICAgJ1BlcnNvbmFsIHRhc3RlIGNhbm5vdCBiZSBwcm92ZW4gdHJ1ZSBmb3IgZXZlcnlvbmUuIFNlbmQgaXQgdG8gdGhlIE1lcmUgT3BpbmlvbiBkaXNjYXJkIGJpbiEnLFxuICAgIHN1Y2Nlc3NOb3RlOiAnQ2xlYW4gc29ydCEgS2VlcGluZyBwZXJzb25hbCBvcGluaW9ucyBvdXQga2VlcHMgeW91ciBLbm93bGVkZ2UgUHlyYW1pZCBwdXJlLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVElFUlM6IFRpZXJDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdUaWVyIDE6IFNlbnNlcyAmIExvZ2ljJyxcbiAgICBzdWJ0aXRsZTogJ0J1aWxkIHRoZSA0LWJsb2NrIGJhc2Ugb2YgeW91ciBLbm93bGVkZ2UgUHlyYW1pZCcsXG4gICAgdW5sb2NrZWRDYXRlZ29yaWVzOiBbJ2VtcGlyaWNhbCcsICdyYXRpb25hbCcsICdvcGluaW9uJ10sXG4gICAgaGFzTGVuczogZmFsc2UsXG4gICAgaGFzRGVtb246IGZhbHNlLFxuICAgIGludHJvOiB7XG4gICAgICBiYWRnZTogJ1RJRVIgMSBcdTIwMjIgVFdPIFBJTExBUlMgT0YgS05PV0xFREdFJyxcbiAgICAgIHRpdGxlOiAnRW1waXJpY2lzbSB2cy4gUmF0aW9uYWxpc20nLFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgJ1BoaWxvc29waGVycyBkaXNjb3ZlcmVkIHR3byBzdHVyZHkgd2F5cyB0byBidWlsZCByZWFsIGtub3dsZWRnZS4gU29ydCBzb2xpZCB0cnV0aHMgaW50byB0aGUgUHlyYW1pZCBhbmQgdG9zcyBzaGFreSBndWVzc2VzIGludG8gTWVyZSBPcGluaW9uLicsXG4gICAgICBidWxsZXRzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ0VtcGlyaWNhbCBFdmlkZW5jZScsXG4gICAgICAgICAgdGV4dDogJ0ZhY3RzIGNoZWNrZWQgYnkgb2JzZXJ2YXRpb24sIG1lYXN1cmVtZW50LCBhbmQgcmVwZWF0YWJsZSBleHBlcmltZW50cy4nLFxuICAgICAgICAgIGNvbG9yOiAnY3lhbicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ0RlZHVjdGl2ZSBSYXRpb25hbCBQcm9vZicsXG4gICAgICAgICAgdGV4dDogJ1RydXRocyBwcm92ZW4gYnkgcHVyZSBsb2dpYyBvciBtYXRoIFx1MjAxNCBpZiB0aGUgcHJlbWlzZXMgaG9sZCwgdGhlIGNvbmNsdXNpb24gbXVzdCBmb2xsb3cuJyxcbiAgICAgICAgICBjb2xvcjogJ3Zpb2xldCcsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ01lcmUgT3BpbmlvbiAoRGlzY2FyZCknLFxuICAgICAgICAgIHRleHQ6ICdQZXJzb25hbCBwcmVmZXJlbmNlcywgZ3Vlc3Nlcywgb3IgcnVtb3JzIHdpdGhvdXQgc29saWQgcHJvb2YuJyxcbiAgICAgICAgICBjb2xvcjogJ3Jvc2UnLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIGN0YUxhYmVsOiAnQnVpbGQgVGllciAxJyxcbiAgICB9LFxuICAgIGNhcmRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtMScsXG4gICAgICAgIHN0YXRlbWVudDogJ0FsbCB0cmlhbmdsZXMgaGF2ZSAzIHNpZGVzLiBUaGlzIHByaXNtIGZhY2UgaXMgYSB0cmlhbmdsZSwgc28gaXQgaGFzIDMgc2lkZXMuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdyYXRpb25hbCcsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ0xvZ2ljYWwgZGVkdWN0aW9uIGZyb20gdGhlIGdlb21ldHJpYyBkZWZpbml0aW9uIG9mIGEgdHJpYW5nbGUuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ05vdGljZSB0aGUgXCJBbGwgWCBhcmUgWTsgdGhpcyBpcyBYOyBzbyBZXCIgc3RydWN0dXJlIFx1MjAxNCB0aGF0IGlzIGEgRGVkdWN0aXZlIFJhdGlvbmFsIFByb29mIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnRGVkdWN0aXZlIGxvZ2ljIGxvY2tlZCEgVGhlIGNvbmNsdXNpb24gZm9sbG93cyBuZWNlc3NhcmlseSBmcm9tIHRoZSBwcmVtaXNlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS0yJyxcbiAgICAgICAgc3RhdGVtZW50OiAnQSBtYWduZXQgYXR0cmFjdHMgaXJvbiBmaWxpbmdzIGV2ZXJ5IHRpbWUgd2UgYnJpbmcgaXQgY2xvc2UgaW4gc2NpZW5jZSBjbGFzcy4nLFxuICAgICAgICBjYXRlZ29yeTogJ2VtcGlyaWNhbCcsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ0RpcmVjdCwgcmVwZWF0YWJsZSBjbGFzc3Jvb20gb2JzZXJ2YXRpb24uJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ1dlIGtub3cgdGhpcyBieSBvYnNlcnZpbmcgYW5kIHRlc3RpbmcgbWFnbmV0cyBpbiB0aGUgcGh5c2ljYWwgd29ybGQgXHUyMDE0IEVtcGlyaWNhbCBFdmlkZW5jZSEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0VtcGlyaWNhbCBzdG9uZSBzZXQhIFJlcGVhdGFibGUgb2JzZXJ2YXRpb24gYnVpbGRzIGEgc3R1cmR5IGJhc2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtMycsXG4gICAgICAgIHN0YXRlbWVudDogJ015IG5laWdoYm9yIHN3ZWFycyB0aGF0IHdlYXJpbmcgYmx1ZSBzb2NrcyBhbHdheXMgbWFrZXMgdGhlIGhvbWUgdGVhbSB3aW4uJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdvcGluaW9uJyxcbiAgICAgICAgc291cmNlTWV0aG9kOiAnU3VwZXJzdGl0aW9uIC8gdW52ZXJpZmllZCBwZXJzb25hbCBodW5jaCB3aXRoIG5vIGNhdXNhbCBldmlkZW5jZS4nLFxuICAgICAgICBtaXN0YWtlSGludDpcbiAgICAgICAgICAnTHVja3ktc29jayBodW5jaGVzIGhhdmUgbm8gcHJvb2Ygb3IgY29udHJvbGxlZCB0ZXN0LiBEaXNjYXJkIHRvIE1lcmUgT3BpbmlvbiEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0dvb2QgY2F0Y2ghIFN1cGVyc3RpdGlvbnMgYmVsb25nIGluIE1lcmUgT3Bpbmlvbiwgbm90IHRoZSBweXJhbWlkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QxLTQnLFxuICAgICAgICBzdGF0ZW1lbnQ6ICdJZiAyeCArIDQgPSAxMCwgdGhlbiB4IG11c3QgZXF1YWwgMy4nLFxuICAgICAgICBjYXRlZ29yeTogJ3JhdGlvbmFsJyxcbiAgICAgICAgc291cmNlTWV0aG9kOiAnQWxnZWJyYWljIGRlZHVjdGlvbiB1c2luZyBtYXRoZW1hdGljYWwgcnVsZXMgb2YgZXF1YWxpdHkuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ01hdGggZXF1YXRpb25zIGFyZSBwcm92ZW4gdGhyb3VnaCBwdXJlIGxvZ2ljYWwgc3RlcHMgXHUyMDE0IERlZHVjdGl2ZSBSYXRpb25hbCBQcm9vZiEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1B1cmUgbWF0aGVtYXRpY2FsIHByb29mIGxvY2tlZCBjbGVhbmx5IGludG8gdGhlIGZvdW5kYXRpb24hJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtNScsXG4gICAgICAgIHN0YXRlbWVudDogJ1BsYW50cyBncm93biBpbiBzdW5saWdodCBwcm9kdWNlIG1vcmUgbGVhdmVzIHRoYW4gaWRlbnRpY2FsIHBsYW50cyBrZXB0IGluIHRvdGFsIGRhcmtuZXNzLicsXG4gICAgICAgIGNhdGVnb3J5OiAnZW1waXJpY2FsJyxcbiAgICAgICAgc291cmNlTWV0aG9kOiAnQ29udHJvbGxlZCBiaW9sb2d5IGV4cGVyaW1lbnQgY29tcGFyaW5nIHN1bmxpZ2h0IHZzLiBkYXJrbmVzcy4nLFxuICAgICAgICBtaXN0YWtlSGludDpcbiAgICAgICAgICAnVGhpcyBjb21lcyBmcm9tIGEgY29udHJvbGxlZCBleHBlcmltZW50IG1lYXN1cmluZyBwbGFudCBncm93dGggXHUyMDE0IEVtcGlyaWNhbCBFdmlkZW5jZSEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0NvbnRyb2xsZWQgZXhwZXJpbWVudCB2ZXJpZmllZCEgQmFzZSB0aWVyIHJlaW5mb3JjZWQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtNicsXG4gICAgICAgIHN0YXRlbWVudDogJ01vbmRheXMgYXJlIG9iamVjdGl2ZWx5IHRoZSB3b3JzdCBkYXkgb2YgdGhlIHdlZWsuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdvcGluaW9uJyxcbiAgICAgICAgc291cmNlTWV0aG9kOiAnU3ViamVjdGl2ZSBmZWVsaW5nIFx1MjAxNCBkaWZmZXJlbnQgcGVvcGxlIGZlZWwgZGlmZmVyZW50bHkgYWJvdXQgTW9uZGF5cy4nLFxuICAgICAgICBtaXN0YWtlSGludDpcbiAgICAgICAgICAnQ2FsbGluZyBhIGRheSBcInRoZSB3b3JzdFwiIGlzIGEgcGVyc29uYWwgZmVlbGluZywgbm90IGEgdGVzdGFibGUgZmFjdCBcdTIwMTQgTWVyZSBPcGluaW9uIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnU29ydGVkIG91dCEgU2VwYXJhdGluZyBmZWVsaW5ncyBmcm9tIGZhY3RzIGtlZXBzIHlvdXIgdG93ZXIgc3RlYWR5LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBuYW1lOiAnVGllciAyOiBUaGUgR2V0dGllciBUcmFwJyxcbiAgICBzdWJ0aXRsZTogJ1Nwb3QgYmVsaWVmcyB0aGF0IGFyZSBvbmx5IHJpZ2h0IGJ5IHB1cmUgYWNjaWRlbnQnLFxuICAgIHVubG9ja2VkQ2F0ZWdvcmllczogWydlbXBpcmljYWwnLCAncmF0aW9uYWwnLCAnb3BpbmlvbicsICdnZXR0aWVyJ10sXG4gICAgaGFzTGVuczogZmFsc2UsXG4gICAgaGFzRGVtb246IGZhbHNlLFxuICAgIGludHJvOiB7XG4gICAgICBiYWRnZTogJ1RJRVIgMiBcdTIwMjIgTkVXIENPTkNFUFQgVU5MT0NLRUQnLFxuICAgICAgdGl0bGU6ICdXaGF0IElzIGEgR2V0dGllciBDYXNlPycsXG4gICAgICBzdW1tYXJ5OlxuICAgICAgICAnQmVpbmcgcmlnaHQgYnkgYWNjaWRlbnQgaXMgTk9UIHJlYWwga25vd2xlZGdlISBQaGlsb3NvcGhlciBFZG11bmQgR2V0dGllciBzaG93ZWQgdGhhdCBhIGx1Y2t5IGd1ZXNzIG9yIGJyb2tlbiBjbHVlIGNhbiBzdHVtYmxlIG9udG8gdGhlIHJpZ2h0IGFuc3dlciB3aXRob3V0IHRydWx5IGp1c3RpZnlpbmcgaXQuJyxcbiAgICAgIGJ1bGxldHM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnVGhlIFN0b3BwZWQgQ2xvY2sgRXhhbXBsZScsXG4gICAgICAgICAgdGV4dDogJ1lvdSBnbGFuY2UgYXQgYSBicm9rZW4gY2xvY2sgc3R1Y2sgYXQgMzowMCBcdTIwMTQgYW5kIGJ5IHB1cmUgY29pbmNpZGVuY2UsIGl0IHJlYWxseSBJUyAzOjAwISBZb3VyIGJlbGllZiBpcyB0cnVlLCB5ZXQgaXQgd2FzIG9ubHkgbHVjay4nLFxuICAgICAgICAgIGNvbG9yOiAnYW1iZXInLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdOZXcgWm9uZTogTHVja3kgR2V0dGllciBDb2luY2lkZW5jZScsXG4gICAgICAgICAgdGV4dDogJ0Rpc2NhcmQgYWNjaWRlbnRhbCB0cnV0aHMgaGVyZSBzbyBmYXVsdHkgcmVhc29uaW5nIG5ldmVyIGNyYWNrcyB5b3VyIHB5cmFtaWQuJyxcbiAgICAgICAgICBjb2xvcjogJ2FtYmVyJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBjdGFMYWJlbDogJ1dhdGNoIGZvciBUcmFwcycsXG4gICAgfSxcbiAgICBjYXJkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3QyLTEnLFxuICAgICAgICBzdGF0ZW1lbnQ6XG4gICAgICAgICAgJ1lvdSBnbGFuY2UgYXQgYSBicm9rZW4gd2FsbCBjbG9jayBzdHVjayBhdCAzOjAwLCBhbmQgYnkgcHVyZSBjaGFuY2UgaXQgcmVhbGx5IGlzIDM6MDAgcmlnaHQgbm93LicsXG4gICAgICAgIGNhdGVnb3J5OiAnZ2V0dGllcicsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ0Jyb2tlbiBpbnN0cnVtZW50IFx1MjAxNCBtYXRjaGVzIHJlYWxpdHkgcHVyZWx5IGJ5IGNvaW5jaWRlbmNlLicsXG4gICAgICAgIG1pc3Rha2VIaW50OlxuICAgICAgICAgICdUaGUgY2xvY2sgaXMgYnJva2VuISBFdmVuIHRob3VnaCBpdCBoYXBwZW5zIHRvIGJlIDM6MDAsIHRoYXQgaXMgYSBMdWNreSBHZXR0aWVyIENvaW5jaWRlbmNlLicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQ2xhc3NpYyBHZXR0aWVyIHRyYXAgYXZvaWRlZCEgVHJ1ZSBieSBsdWNrIGlzIG5vdCB0cnVlIGtub3dsZWRnZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi0yJyxcbiAgICAgICAgc3RhdGVtZW50OiAnU291bmQgdHJhdmVscyBzbG93ZXIgdGhhbiBsaWdodDogd2Ugc2VlIGxpZ2h0bmluZyBmbGFzaCBiZWZvcmUgd2UgaGVhciB0aHVuZGVyLicsXG4gICAgICAgIGNhdGVnb3J5OiAnZW1waXJpY2FsJyxcbiAgICAgICAgc291cmNlTWV0aG9kOiAnT2JzZXJ2YWJsZSBwaHlzaWNhbCBwaGVub21lbm9uIG1lYXN1cmVkIHdpdGggdGltZXJzIGFuZCBzZW5zb3JzLicsXG4gICAgICAgIG1pc3Rha2VIaW50OlxuICAgICAgICAgICdXZSB2ZXJpZnkgdGhlIHNwZWVkIG9mIGxpZ2h0IHZzLiBzb3VuZCB0aHJvdWdoIHJlYWwtd29ybGQgbWVhc3VyZW1lbnRzIFx1MjAxNCBFbXBpcmljYWwgRXZpZGVuY2UhJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdWZXJpZmllZCBvYnNlcnZhdGlvbiBsb2NrZWQgaW50byBUaWVyIDIhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItMycsXG4gICAgICAgIHN0YXRlbWVudDogJ1lvdSBtaXN0YWtlIGEgY2FyZGJvYXJkIGNvdyBjdXRvdXQgZm9yIGEgcmVhbCBjb3csIG5vdCBrbm93aW5nIGEgcmVhbCBjb3cgaXMgaGlkaW5nIGJlaGluZCBpdC4nLFxuICAgICAgICBjYXRlZ29yeTogJ2dldHRpZXInLFxuICAgICAgICBzb3VyY2VNZXRob2Q6ICdNaXNsZWFkaW5nIGV2aWRlbmNlIChhIGN1dG91dCkgdGhhdCBhY2NpZGVudGFsbHkgY29pbmNpZGVzIHdpdGggYSBoaWRkZW4gY293LicsXG4gICAgICAgIG1pc3Rha2VIaW50OlxuICAgICAgICAgICdZb3UgdGhvdWdodCBcInRoZXJlIGlzIGEgY293IGluIHRoZSBmaWVsZFwiIGJlY2F1c2Ugb2YgYSBmYWtlIGN1dG91dCBcdTIwMTQgYSBMdWNreSBHZXR0aWVyIENvaW5jaWRlbmNlIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnU2hhcnAgZXllISBBIGZha2UgY2x1ZSB0aGF0IGhhcHBlbnMgdG8gYmUgcmlnaHQgaXMgc3RpbGwgYSBHZXR0aWVyIGNvaW5jaWRlbmNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QyLTQnLFxuICAgICAgICBzdGF0ZW1lbnQ6ICdFdmVyeSBzcXVhcmUgaXMgYSByZWN0YW5nbGUuIEV2ZXJ5IHJlY3RhbmdsZSBoYXMgNCByaWdodCBhbmdsZXMuIFNvIGV2ZXJ5IHNxdWFyZSBoYXMgNCByaWdodCBhbmdsZXMuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdyYXRpb25hbCcsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ1ZhbGlkIGRlZHVjdGl2ZSBzeWxsb2dpc20gbGlua2luZyBnZW9tZXRyaWMgZGVmaW5pdGlvbnMuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ1RoaXMgY29uY2x1c2lvbiBmb2xsb3dzIGluZXZpdGFibHkgZnJvbSBsb2dpY2FsIGRlZmluaXRpb25zIFx1MjAxNCBEZWR1Y3RpdmUgUmF0aW9uYWwgUHJvb2YhJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdSb2NrLXNvbGlkIGRlZHVjdGlvbiEgVGllciAyIHByaXNtcyBhbGlnbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi01JyxcbiAgICAgICAgc3RhdGVtZW50OiAnSSBiZXQgaXQgd2lsbCBzbm93IG5leHQgSnVseSBqdXN0IGJlY2F1c2UgSSBoYXZlIGEgZnVubnkgZmVlbGluZy4nLFxuICAgICAgICBjYXRlZ29yeTogJ29waW5pb24nLFxuICAgICAgICBzb3VyY2VNZXRob2Q6ICdVbmZvdW5kZWQgcGVyc29uYWwgaHVuY2ggd2l0aCB6ZXJvIG1ldGVvcm9sb2dpY2FsIGRhdGEuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ0EgcmFuZG9tIFwiZnVubnkgZmVlbGluZ1wiIHdpdGggbm8gZXZpZGVuY2UgaXMgTWVyZSBPcGluaW9uLCBub3QgYSBHZXR0aWVyIGNvaW5jaWRlbmNlLicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnVG9zc2VkIGNsZWFubHkgaW50byBNZXJlIE9waW5pb24hJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItNicsXG4gICAgICAgIHN0YXRlbWVudDogJ0Zvc3NpbCBsYXllcnMgaW4gY2FueW9uIHJvY2sgc2hvdyBvbGRlciBtYXJpbmUgc2hlbGxzIGJlbmVhdGggeW91bmdlciBsYW5kIGZvc3NpbHMuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdlbXBpcmljYWwnLFxuICAgICAgICBzb3VyY2VNZXRob2Q6ICdGaWVsZCBnZW9sb2d5IG9ic2VydmF0aW9ucyByZXBsaWNhdGVkIGFjcm9zcyBtdWx0aXBsZSBkaWcgc2l0ZXMuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ0dlb2xvZ2lzdHMgcGh5c2ljYWxseSBvYnNlcnZlIGFuZCBjYXRhbG9nIHJvY2sgc3RyYXRhIFx1MjAxNCB0aGF0IGlzIEVtcGlyaWNhbCBFdmlkZW5jZSEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1RpZXIgMiBjb21wbGV0ZSEgWW91ciBweXJhbWlkIHJpc2VzIGFib3ZlIGx1Y2t5IGd1ZXNzZXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdUaWVyIDM6IFJlYWwtV29ybGQgRmFjdC1DaGVjayBMYWInLFxuICAgIHN1YnRpdGxlOiBcIlVzZSB0aGUgQXJjaGl0ZWN0J3MgTGVucyB0byBpbnNwZWN0IHNvdXJjZXMgJiBtZXRob2RzXCIsXG4gICAgdW5sb2NrZWRDYXRlZ29yaWVzOiBbJ2VtcGlyaWNhbCcsICdyYXRpb25hbCcsICdvcGluaW9uJywgJ2dldHRpZXInXSxcbiAgICBoYXNMZW5zOiB0cnVlLFxuICAgIGhhc0RlbW9uOiBmYWxzZSxcbiAgICBpbnRybzoge1xuICAgICAgYmFkZ2U6ICdUSUVSIDMgXHUyMDIyIFJFQUwtV09STEQgVE9PTCBVTkxPQ0tFRCcsXG4gICAgICB0aXRsZTogXCJUaGUgQXJjaGl0ZWN0J3MgTGVuc1wiLFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgJ0luIGV2ZXJ5ZGF5IGxpZmUgXHUyMDE0IGZyb20gbmV3cyBmZWVkcyB0byBzY2llbmNlIGxhYnMgXHUyMDE0IGNsYWltcyByYXJlbHkgY29tZSBsYWJlbGVkLiBUb2dnbGUgdGhlIEFyY2hpdGVjdFxcJ3MgTGVucyAob3IgcHJlc3MgTCkgdG8gaW5zcGVjdCBIT1cgYSBiZWxpZWYgd2FzIGZvcm1lZCEnLFxuICAgICAgYnVsbGV0czogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdJbnNwZWN0IHRoZSBTb3VyY2UgJiBNZXRob2QnLFxuICAgICAgICAgIHRleHQ6ICdSZWFsLXdvcmxkIGNyaXRpY2FsIHRoaW5raW5nIGFza3M6IFwiV2FzIHRoaXMgdGVzdGVkIHJlcGVhdGVkbHksIHByb3ZlbiBsb2dpY2FsbHksIGd1ZXNzZWQsIG9yIHN0dW1ibGVkIHVwb24gYnkgbHVjaz9cIicsXG4gICAgICAgICAgY29sb3I6ICdnb2xkJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnVXBwZXIgVGllciBQcmVjaXNpb24nLFxuICAgICAgICAgIHRleHQ6ICdPbmx5IHZlcmlmaWVkIEVtcGlyaWNhbCBhbmQgUmF0aW9uYWwgYmxvY2tzIGNhbiBzdXBwb3J0IHRoZSBuYXJyb3cgdXBwZXIgdGllci4nLFxuICAgICAgICAgIGNvbG9yOiAnY3lhbicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgICAgY3RhTGFiZWw6ICdBY3RpdmF0ZSBMZW5zJyxcbiAgICB9LFxuICAgIGNhcmRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndDMtMScsXG4gICAgICAgIHN0YXRlbWVudDpcbiAgICAgICAgICAnQSB2aXJhbCBwb3N0IHdpdGggemVybyBjaXRhdGlvbnMgY2xhaW1zIGRyaW5raW5nIGdsb3ctc3RpY2sganVpY2UgYm9vc3RzIHRlc3Qgc2NvcmVzLicsXG4gICAgICAgIGNhdGVnb3J5OiAnb3BpbmlvbicsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ0Fub255bW91cyBzb2NpYWwgbWVkaWEgcnVtb3IgXHUyMDE0IHplcm8gc3R1ZGllcywgemVybyBjcmVkaWJsZSBzb3VyY2UuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ1VzZSB0aGUgQXJjaGl0ZWN0XFwncyBMZW5zISBBbiB1bnZlcmlmaWVkIHZpcmFsIHJ1bW9yIGlzIE1lcmUgT3BpbmlvbiAoYW5kIHVuc2FmZSEpLicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnRmFjdC1jaGVja2VkISBOZXZlciBidWlsZCBrbm93bGVkZ2Ugb24gdW52ZXJpZmllZCB2aXJhbCBydW1vcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDMtMicsXG4gICAgICAgIHN0YXRlbWVudDpcbiAgICAgICAgICAnQSBkb3VibGUtYmxpbmQgY2xpbmljYWwgc3R1ZHkgYWNyb3NzIDEyIGhvc3BpdGFscyBzaG93cyBoYW5kd2FzaGluZyBjdXRzIGZsdSBzcHJlYWQgYnkgNDAlLicsXG4gICAgICAgIGNhdGVnb3J5OiAnZW1waXJpY2FsJyxcbiAgICAgICAgc291cmNlTWV0aG9kOiAnUGVlci1yZXZpZXdlZCwgcmVwZWF0YWJsZSBjb250cm9sbGVkIHN0dWR5IHdpdGggbGFyZ2Ugc2FtcGxlIHNpemUuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ01lYXN1cmVkIGRhdGEgYWNyb3NzIDEyIGhvc3BpdGFscyBpbiBhIGNvbnRyb2xsZWQgc3R1ZHkgaXMgc3Ryb25nIEVtcGlyaWNhbCBFdmlkZW5jZSEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1JlYWwtd29ybGQgc2NpZW50aWZpYyBtZXRob2QgbG9ja2VkIGludG8gVGllciAzIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QzLTMnLFxuICAgICAgICBzdGF0ZW1lbnQ6XG4gICAgICAgICAgJ1NhbSBndWVzc2VzIFwiUGFyaXNcIiBvbiBhIHF1aXogYmVjYXVzZSBoZSBtaXNyZWFkIFwiUGVydVwiLCB5ZXQgdGhlIHRlYWNoZXIgaGFkIGFjY2lkZW50YWxseSBwcmludGVkIGEgcXVlc3Rpb24gYWJvdXQgRnJhbmNlLicsXG4gICAgICAgIGNhdGVnb3J5OiAnZ2V0dGllcicsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ01pc3JlYWRpbmcgZXJyb3IgdGhhdCBhY2NpZGVudGFsbHkgbWF0Y2hlZCBhIHR5cG8gXHUyMDE0IHB1cmUgbHVjay4nLFxuICAgICAgICBtaXN0YWtlSGludDpcbiAgICAgICAgICAnU2FtIGdvdCB0aGUgcmlnaHQgYW5zd2VyIHB1cmVseSBieSB0d28gbWlzdGFrZXMgY2FuY2VsaW5nIG91dCBcdTIwMTQgYSBMdWNreSBHZXR0aWVyIENvaW5jaWRlbmNlIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQnJpbGxpYW50IHNwb3QhIFR3byBsdWNreSBtaXN0YWtlcyBkbyBub3QgZXF1YWwgcmVhbCB1bmRlcnN0YW5kaW5nLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QzLTQnLFxuICAgICAgICBzdGF0ZW1lbnQ6XG4gICAgICAgICAgJ05vIGV2ZW4gbnVtYmVyIGdyZWF0ZXIgdGhhbiAyIGlzIHByaW1lLCBiZWNhdXNlIGV2ZXJ5IGV2ZW4gbnVtYmVyID4gMiBpcyBkaXZpc2libGUgYnkgMi4nLFxuICAgICAgICBjYXRlZ29yeTogJ3JhdGlvbmFsJyxcbiAgICAgICAgc291cmNlTWV0aG9kOiAnRGlyZWN0IG1hdGhlbWF0aWNhbCBwcm9vZiBieSBkZWZpbml0aW9uIG9mIGV2ZW4gYW5kIHByaW1lIG51bWJlcnMuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ1RoaXMgaXMgcHJvdmVuIHN0cmljdGx5IGJ5IHRoZSBkZWZpbml0aW9ucyBvZiBtYXRoIFx1MjAxNCBEZWR1Y3RpdmUgUmF0aW9uYWwgUHJvb2YhJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdVcHBlciB0aWVyIGNvbXBsZXRlISBPbmx5IHRoZSBBcGV4IENhcHN0b25lIHJlbWFpbnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDMtNScsXG4gICAgICAgIHN0YXRlbWVudDpcbiAgICAgICAgICAnWW91IHRoaW5rIHlvdXIgZnJpZW5kIGlzIGluIHRoZSBsaWJyYXJ5IGJlY2F1c2UgeW91IHNlZSBoZXIgdHdpbiBzaXN0ZXIgdGhlcmUgXHUyMDE0IGFuZCBieSBjaGFuY2UgeW91ciBmcmllbmQgaXMgYXNsZWVwIHVwc3RhaXJzLicsXG4gICAgICAgIGNhdGVnb3J5OiAnZ2V0dGllcicsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ01pc3Rha2VuIGlkZW50aXR5IHRoYXQgaGFwcGVucyB0byBjb2luY2lkZSB3aXRoIHRoZSBmcmllbmQgYmVpbmcgaW4gdGhlIGJ1aWxkaW5nLicsXG4gICAgICAgIG1pc3Rha2VIaW50OlxuICAgICAgICAgICdTZWVpbmcgdGhlIHR3aW4gZ2F2ZSBhIGZhbHNlIHJlYXNvbiB0aGF0IGhhcHBlbmVkIHRvIGJlIHRydWUgYnkgbHVjayBcdTIwMTQgTHVja3kgR2V0dGllciBDb2luY2lkZW5jZSEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0NsZWFubHkgZmlsdGVyZWQhIFlvdXIgcHlyYW1pZCBpcyByZWFkeSBmb3IgdGhlIHVsdGltYXRlIHRlc3QuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6IFwiVGllciA0OiBEZXNjYXJ0ZXMncyBEZW1vblwiLFxuICAgIHN1YnRpdGxlOiAnV2l0aHN0YW5kIHRoZSBEb3VidC1XYXZlcyAmIGxvY2sgdGhlIENvZ2l0byBDYXBzdG9uZSEnLFxuICAgIHVubG9ja2VkQ2F0ZWdvcmllczogWydlbXBpcmljYWwnLCAncmF0aW9uYWwnLCAnb3BpbmlvbicsICdnZXR0aWVyJ10sXG4gICAgaGFzTGVuczogdHJ1ZSxcbiAgICBoYXNEZW1vbjogdHJ1ZSxcbiAgICBpbnRybzoge1xuICAgICAgYmFkZ2U6IFwiRklOQUwgVElFUiBcdTIwMjIgREVTQ0FSVEVTJ1MgREVNT05cIixcbiAgICAgIHRpdGxlOiAnQ2FuIFlvdSBUcnVzdCBBbnl0aGluZz8nLFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgJ1Jlblx1MDBFOSBEZXNjYXJ0ZXMgaW1hZ2luZWQgYSBjbGV2ZXIgRGVtb24gdHJ5aW5nIHRvIHRyaWNrIG91ciBzZW5zZXMgd2l0aCBpbGx1c2lvbnMgYW5kIGRyZWFtcy4gSXRzIERvdWJ0LVdhdmVzIHdpbGwgdGVzdCB5b3VyIHB5cmFtaWQgXHUyMDE0IG9ubHkgcm9jay1zb2xpZCB0cnV0aCBob2xkcyBmaXJtIScsXG4gICAgICBidWxsZXRzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1N1cnZpdmUgdGhlIERvdWJ0LVdhdmVzJyxcbiAgICAgICAgICB0ZXh0OiAnVGhlIERlbW9uIHNlbmRzIHB1bHNpbmcgd2F2ZXMgb2YgZG91YnQuIFNvcnQgY2FyZWZ1bGx5IFx1MjAxNCBtaXN0YWtlcyB3ZWFrZW4geW91ciBzaGllbGQhJyxcbiAgICAgICAgICBjb2xvcjogJ3Zpb2xldCcsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1RoZSBDb2dpdG8gQ2Fwc3RvbmUnLFxuICAgICAgICAgIHRleHQ6ICdFdmVuIGlmIGEgRGVtb24gdHJpY2tzIHlvdXIgZXllcywgeW91IGNhbm5vdCBkb3VidCB0aGF0IFlPVSBhcmUgdGhpbmtpbmcgcmlnaHQgbm93OiBcIkkgdGhpbmssIHRoZXJlZm9yZSBJIGFtLlwiJyxcbiAgICAgICAgICBjb2xvcjogJ2dvbGQnLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIGN0YUxhYmVsOiAnRmFjZSB0aGUgRGVtb24nLFxuICAgIH0sXG4gICAgY2FyZHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NC0xJyxcbiAgICAgICAgc3RhdGVtZW50OlxuICAgICAgICAgICdBIG1pcmFnZSBtYWtlcyBkZXNlcnQgc2FuZCBzaGltbWVyIGxpa2Ugd2F0ZXIsIHlldCBhIHJlYWwgb2FzaXMgaGFwcGVucyB0byBsaWUgaGlkZGVuIGJlaGluZCB0aGUgZHVuZS4nLFxuICAgICAgICBjYXRlZ29yeTogJ2dldHRpZXInLFxuICAgICAgICBzb3VyY2VNZXRob2Q6ICdPcHRpY2FsIGlsbHVzaW9uIChtaXJhZ2UpIGNvaW5jaWRpbmcgYWNjaWRlbnRhbGx5IHdpdGggcmVhbCB3YXRlciBuZWFyYnkuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ1RoZSBtaXJhZ2Ugd2FzIGEgdHJpY2sgb2YgbGlnaHQsIG5vdCByZWxpYWJsZSBwcm9vZiBvZiB0aGUgaGlkZGVuIG9hc2lzIFx1MjAxNCBMdWNreSBHZXR0aWVyIENvaW5jaWRlbmNlIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnSWxsdXNpb24gc2hhdHRlcmVkISBUaGUgRGVtb24gY2Fubm90IGZvb2wgeW91ciBHZXR0aWVyIGZpbHRlci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NC0yJyxcbiAgICAgICAgc3RhdGVtZW50OlxuICAgICAgICAgICdJbmRlcGVuZGVudCBzcGFjZSB0ZWxlc2NvcGVzIGFuZCBncm91bmQgb2JzZXJ2YXRvcmllcyBtZWFzdXJlIHRoZSBzYW1lIG9yYml0IGZvciBKdXBpdGVyXFwncyBtb29uIEV1cm9wYS4nLFxuICAgICAgICBjYXRlZ29yeTogJ2VtcGlyaWNhbCcsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ0Nyb3NzLWNoZWNrZWQsIGluZGVwZW5kZW50IHNjaWVudGlmaWMgb2JzZXJ2YXRpb25zIGZyb20gbXVsdGlwbGUgaW5zdHJ1bWVudHMuJyxcbiAgICAgICAgbWlzdGFrZUhpbnQ6XG4gICAgICAgICAgJ011bHRpcGxlIGluZGVwZW5kZW50IHRlbGVzY29wZXMgbWVhc3VyaW5nIGFuIG9yYml0IGlzIGdvbGQtc3RhbmRhcmQgRW1waXJpY2FsIEV2aWRlbmNlIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQ3Jvc3MtY2hlY2tlZCBldmlkZW5jZSByZWluZm9yY2VzIHRoZSBweXJhbWlkIGFnYWluc3QgdGhlIERlbW9uIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Q0LTMnLFxuICAgICAgICBzdGF0ZW1lbnQ6ICdNeSBjb3VzaW4gaW5zaXN0cyBkcmVhbXMgY2FuIHByZWRpY3QgbG90dGVyeSBudW1iZXJzIGlmIHlvdSBlYXQgY2hlZXNlIGF0IG1pZG5pZ2h0LicsXG4gICAgICAgIGNhdGVnb3J5OiAnb3BpbmlvbicsXG4gICAgICAgIHNvdXJjZU1ldGhvZDogJ0ZvbGtsb3JlIHJ1bW9yIHdpdGggbm8gbG9naWNhbCBwcm9vZiBvciBjb250cm9sbGVkIGV2aWRlbmNlLicsXG4gICAgICAgIG1pc3Rha2VIaW50OlxuICAgICAgICAgICdNaWRuaWdodC1jaGVlc2UgbG90dGVyeSBkcmVhbXMgaGF2ZSBubyBldmlkZW5jZSBhdCBhbGwgXHUyMDE0IHRvc3MgaW50byBNZXJlIE9waW5pb24hJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdSdW1vciBiYW5pc2hlZCEgT25lIG1vcmUgcHJvb2YgYmVmb3JlIHRoZSBDYXBzdG9uZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0NC00JyxcbiAgICAgICAgc3RhdGVtZW50OiAnQSBzdGF0ZW1lbnQgY2Fubm90IGJlIGJvdGggY29tcGxldGVseSB0cnVlIGFuZCBjb21wbGV0ZWx5IGZhbHNlIGluIHRoZSBleGFjdCBzYW1lIHdheSBhdCBvbmNlLicsXG4gICAgICAgIGNhdGVnb3J5OiAncmF0aW9uYWwnLFxuICAgICAgICBzb3VyY2VNZXRob2Q6ICdMYXcgb2YgTm9uLUNvbnRyYWRpY3Rpb24gXHUyMDE0IGEgZm91bmRhdGlvbmFsIHJ1bGUgb2YgZGVkdWN0aXZlIGxvZ2ljLicsXG4gICAgICAgIG1pc3Rha2VIaW50OlxuICAgICAgICAgICdUaGUgTGF3IG9mIE5vbi1Db250cmFkaWN0aW9uIGlzIHB1cmUgZm91bmRhdGlvbmFsIGxvZ2ljIFx1MjAxNCBEZWR1Y3RpdmUgUmF0aW9uYWwgUHJvb2YhJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdMb2dpYyBob2xkcyBmaXJtISBUaGUgQXBleCBzbG90IG9wZW5zIGZvciB0aGUgZmluYWwgQ2Fwc3RvbmUhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDQtNScsXG4gICAgICAgIHN0YXRlbWVudDpcbiAgICAgICAgICAnRXZlbiBpZiBEZXNjYXJ0ZXNcXCdzIERlbW9uIGRlY2VpdmVzIG15IHNlbnNlcywgSSBtdXN0IGV4aXN0IGFzIGEgdGhpbmtpbmcgbWluZCBpbiBvcmRlciB0byBkb3VidDogXCJJIHRoaW5rLCB0aGVyZWZvcmUgSSBhbS5cIicsXG4gICAgICAgIGNhdGVnb3J5OiAncmF0aW9uYWwnLFxuICAgICAgICBzb3VyY2VNZXRob2Q6IFwiRGVzY2FydGVzJ3MgQ29naXRvIFx1MjAxNCBzZWxmLXZlcmlmeWluZyBkZWR1Y3RpdmUgY2VydGFpbnR5LlwiLFxuICAgICAgICBtaXN0YWtlSGludDpcbiAgICAgICAgICAnVGhlIENvZ2l0byAoXCJJIHRoaW5rLCB0aGVyZWZvcmUgSSBhbVwiKSBpcyBwcm92ZW4gYnkgcHVyZSBpbmVzY2FwYWJsZSBsb2dpYyBcdTIwMTQgRGVkdWN0aXZlIFJhdGlvbmFsIFByb29mIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnVEhFIENPR0lUTyBDQVBTVE9ORSBMT0NLUyBJTiEgRGVzY2FydGVzXFwncyBEZW1vbiBpcyB2YW5xdWlzaGVkIScsXG4gICAgICAgIGlzQ29naXRvOiB0cnVlLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFJFQUxfV09STERfVEFLRUFXQVlTID0gW1xuICB7XG4gICAgdGl0bGU6ICdDaGVjayB0aGUgTWV0aG9kLCBOb3QgSnVzdCB0aGUgQW5zd2VyJyxcbiAgICB0ZXh0OiAnTGlrZSBhIHN0b3BwZWQgY2xvY2sgKEdldHRpZXIgQ2FzZSksIGEgYmFkIHNvdXJjZSBjYW4gZ2V0IGx1Y2t5IG9uY2UuIFJlYWwga25vd2xlZGdlIHJlbGllcyBvbiByZXBlYXRhYmxlIGV2aWRlbmNlIG9yIHNvdW5kIGxvZ2ljLicsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1BhaXIgU2Vuc2VzIHdpdGggTG9naWMnLFxuICAgIHRleHQ6ICdFbXBpcmljYWwgZXhwZXJpbWVudHMgc2hvdyBob3cgdGhlIHdvcmxkIGJlaGF2ZXM7IGRlZHVjdGl2ZSBsb2dpYyBjaGVja3Mgd2hldGhlciBjb25jbHVzaW9ucyBhY3R1YWxseSBmb2xsb3cgZnJvbSB0aGUgZmFjdHMuJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnUXVlc3Rpb24gd2l0aCBDdXJpb3NpdHksIE5vdCBDeW5pY2lzbScsXG4gICAgdGV4dDogJ0hlYWx0aHkgZG91YnQgXHUyMDE0IGxpa2UgdGVzdGluZyBjbGFpbXMgYWdhaW5zdCBEZXNjYXJ0ZXNcXCdzIERlbW9uIFx1MjAxNCBwcm90ZWN0cyB5b3UgZnJvbSBydW1vcnMgd2hpbGUgaGVscGluZyB5b3UgYnVpbGQgaWRlYXMgeW91IGNhbiB0cnVseSB0cnVzdC4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgc291bmQgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFB5cmFtaWRSZW5kZXJlciB9IGZyb20gJy4vY2FudmFzL1B5cmFtaWRSZW5kZXJlcic7XG5pbXBvcnQge1xuICBDQVRFR09SWV9NRVRBLFxuICBHTE9TU0FSWV9FTlRSSUVTLFxuICBSRUFMX1dPUkxEX1RBS0VBV0FZUyxcbiAgVElFUlMsXG4gIFRVVE9SSUFMX0NBUkRTLFxufSBmcm9tICcuL2RhdGEvY29udGVudCc7XG5pbXBvcnQgdHlwZSB7XG4gIEJlbGllZkNhcmQsXG4gIEJlbGllZkNhdGVnb3J5LFxuICBDb25jZXB0SW50cm8sXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBMb2NrZWRCbG9jayxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgYmVzdFNjb3JlOiBudW1iZXI7XG4gIHZpY3RvcmllczogbnVtYmVyO1xufVxuXG5jb25zdCBNQVhfU1RBQklMSVRZID0gNTtcbmNvbnN0IFRPVEFMX1BZUkFNSURfQkxPQ0tTID0gMTA7XG5cbmNsYXNzIFB5cmFtaWRPZlByb29mR2FtZSB7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFB5cmFtaWRSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIFByb2dyZXNzaW9uIHN0YXRlXG4gIHByaXZhdGUgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIHRpZXJJbmRleCA9IDA7IC8vIDAuLjMgY29ycmVzcG9uZGluZyB0byBUSUVSU1swLi4zXVxuICBwcml2YXRlIGNhcmRRdWV1ZTogQmVsaWVmQ2FyZFtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlQ2FyZDogQmVsaWVmQ2FyZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhcmRUb3RhbEluU3RhZ2UgPSAwO1xuICBwcml2YXRlIGNhcmRzQ29tcGxldGVkSW5TdGFnZSA9IDA7XG5cbiAgcHJpdmF0ZSBsb2NrZWRCbG9ja3M6IExvY2tlZEJsb2NrW10gPSBbXTtcbiAgcHJpdmF0ZSB0aWVyU2xvdHNGaWxsZWQgPSBbMCwgMCwgMCwgMF07XG5cbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSBNQVhfU1RBQklMSVRZO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgdG90YWxDb3JyZWN0ID0gMDtcbiAgcHJpdmF0ZSB0b3RhbE1pc3Rha2VzID0gMDtcbiAgcHJpdmF0ZSBsZW5zVW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsZW5zQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgZGVtb25BY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkZW1vbkJhbmlzaGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZGVtb25XYXZlVGltZXIgPSAwO1xuICBwcml2YXRlIGRlbW9uQmFubmVyVGltZXIgPSAwO1xuXG4gIHByaXZhdGUgbW9kYWxPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgcGVuZGluZ09uTW9kYWxDbG9zZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBzYXZlZDogU2F2ZWRQcm9ncmVzcyA9IHsgYmVzdFNjb3JlOiAwLCB2aWN0b3JpZXM6IDAgfTtcblxuICAvLyBEcmFnIHN0YXRlXG4gIHByaXZhdGUgZHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnUG9pbnRlcklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcbiAgcHJpdmF0ZSBob3ZlcmVkWm9uZTogQmVsaWVmQ2F0ZWdvcnkgfCBudWxsID0gbnVsbDtcblxuICAvLyBHYW1lcGFkIGVkZ2UtZGV0ZWN0aW9uXG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICAvLyBBbmltYXRpb24gbG9vcFxuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcbiAgcHJpdmF0ZSBzaW1DbG9jayA9IDA7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSBlbFRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgcHJpdmF0ZSBlbEdhbWVwbGF5VWkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZXBsYXktdWknKSE7XG4gIHByaXZhdGUgZWxCZXN0U2NvcmVQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jlc3Qtc2NvcmUtcGlsbCcpITtcbiAgcHJpdmF0ZSBlbFRpdGxlQ29udHJvbEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbC1oaW50JykhO1xuXG4gIHByaXZhdGUgZWxIdWRUaWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aWVyLWxhYmVsJykhO1xuICBwcml2YXRlIGVsSHVkUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzLWxhYmVsJykhO1xuICBwcml2YXRlIGVsSHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGVsU3RhYmlsaXR5UGlsbGFycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFiaWxpdHktcGlsbGFycycpITtcbiAgcHJpdmF0ZSBlbEJ0bkxlbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxlbnMnKSE7XG4gIHByaXZhdGUgZWxCdG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSE7XG4gIHByaXZhdGUgZWxCdG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuICBwcml2YXRlIGVsRGVtb25CYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVtb24tYmFubmVyJykhO1xuXG4gIHByaXZhdGUgZWxGZWVkYmFja1N0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXN0cmlwJykhO1xuICBwcml2YXRlIGVsRmVlZGJhY2tUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRleHQnKSE7XG4gIHByaXZhdGUgZWxCdG5Ta2lwVHV0b3JpYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtdHV0b3JpYWwnKSE7XG5cbiAgcHJpdmF0ZSBlbEJlbGllZkNhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmVsaWVmLWNhcmQnKSE7XG4gIHByaXZhdGUgZWxDYXJkQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC1iYWRnZScpITtcbiAgcHJpdmF0ZSBlbENhcmRDb3VudGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtY291bnRlcicpITtcbiAgcHJpdmF0ZSBlbENhcmRTdGF0ZW1lbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC1zdGF0ZW1lbnQnKSE7XG4gIHByaXZhdGUgZWxDYXJkTGVuc0JveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWxlbnMtYm94JykhO1xuICBwcml2YXRlIGVsQ2FyZExlbnNUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtbGVucy10ZXh0JykhO1xuICBwcml2YXRlIGVsQ2FyZERyYWdIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtZHJhZy1oaW50JykhO1xuICBwcml2YXRlIGVsRHJhZ0dob3N0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYWctZ2hvc3QnKSE7XG5cbiAgcHJpdmF0ZSBlbFpvbmVCdXR0b25zID0gQXJyYXkuZnJvbShcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmRyb3Atem9uZScpXG4gICk7XG5cbiAgLy8gTW9kYWxzXG4gIHByaXZhdGUgZWxDb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBlbENvbmNlcHRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJhZGdlJykhO1xuICBwcml2YXRlIGVsQ29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0U3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXN1bW1hcnknKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0QnVsbGV0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJ1bGxldHMnKSE7XG4gIHByaXZhdGUgZWxCdG5Db25jZXB0Q29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtY29udGludWUnKSE7XG5cbiAgcHJpdmF0ZSBlbEdsb3NzYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgZWxHbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcblxuICBwcml2YXRlIGVsR2FtZW92ZXJNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1tb2RhbCcpITtcbiAgcHJpdmF0ZSBlbEdhbWVvdmVyU3RhdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItc3RhdHMnKSE7XG5cbiAgcHJpdmF0ZSBlbFZpY3RvcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LW1vZGFsJykhO1xuICBwcml2YXRlIGVsVmljdG9yeVN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc3RhdHMnKSE7XG4gIHByaXZhdGUgZWxUYWtlYXdheXNHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rha2Vhd2F5cy1ncmlkJykhO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdweXJhbWlkLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgUHlyYW1pZFJlbmRlcmVyKGNhbnZhcyk7XG5cbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLnBvcHVsYXRlVGFrZWF3YXlzKCk7XG4gICAgdGhpcy5hcHBseURldmljZUNvcHkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLmV4cG9zZVdpbmRvd0hhbmRsZSgpO1xuXG4gICAgLy8gTG9hZCBzYXZlZCBwcm9ncmVzcyBhbmQgYXVkaW8gYXN5bmNocm9ub3VzbHlcbiAgICB2b2lkIHRoaXMuaW5pdEFzeW5jKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaW5pdEFzeW5jKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGlnbm9yZVxuICAgIH1cbiAgICB0cnkge1xuICAgICAgdGhpcy5zYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPigncHlyYW1pZF9vZl9wcm9vZl9zYXZlX3YxJywge1xuICAgICAgICBiZXN0U2NvcmU6IDAsXG4gICAgICAgIHZpY3RvcmllczogMCxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yZW5kZXJCZXN0U2NvcmVQaWxsKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgc3RvcmFnZSBlcnJvcnNcbiAgICB9XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHNvdW5kLmluaXQoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGlnbm9yZSBhdWRpbyBsb2FkIGZhaWx1cmVzXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseURldmljZUNvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgdGhpcy5lbFRpdGxlQ29udHJvbEhpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICAnRHJhZyBiZWxpZWYgdGlsZXMgaW50byB6b25lcyBvciB0YXAgYW55IHpvbmUgZGlyZWN0bHkgdG8gc29ydC4nO1xuICAgICAgdGhpcy5lbENhcmREcmFnSGludC50ZXh0Q29udGVudCA9ICdEcmFnIGludG8gYSB6b25lIG9yIHRhcCBhIHpvbmUgYmVsb3cnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQmVzdFNjb3JlUGlsbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zYXZlZC5iZXN0U2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLmVsQmVzdFNjb3JlUGlsbC50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3RoaXMuc2F2ZWQuYmVzdFNjb3JlfSAgXHUyMDIyICBQeXJhbWlkcyBCdWlsdDogJHt0aGlzLnNhdmVkLnZpY3Rvcmllc31gO1xuICAgICAgdGhpcy5lbEJlc3RTY29yZVBpbGwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZWxHbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gR0xPU1NBUllfRU5UUklFUy5tYXAoXG4gICAgICAoZW50cnkpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtLWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2VudHJ5LnRlcm19PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktdGFnXCI+JHtlbnRyeS50YWd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2VudHJ5LnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZXhcIj5FeGFtcGxlOiAke2VudHJ5LmV4YW1wbGV9PC9wPlxuICAgICAgPC9kaXY+XG4gICAgYFxuICAgICkuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlVGFrZWF3YXlzKCk6IHZvaWQge1xuICAgIHRoaXMuZWxUYWtlYXdheXNHcmlkLmlubmVySFRNTCA9IFJFQUxfV09STERfVEFLRUFXQVlTLm1hcChcbiAgICAgICh0KSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGFrZWF3YXktY2FyZFwiPlxuICAgICAgICA8c3Ryb25nPiR7dC50aXRsZX08L3N0cm9uZz5cbiAgICAgICAgPHNwYW4+JHt0LnRleHR9PC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgYFxuICAgICkuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuXG4gICAgLy8gVGl0bGUgYWN0aW9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydE5ld0dhbWUoZmFsc2UpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2tpcC10dXQtdGl0bGUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydE5ld0dhbWUodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBIVUQgYnV0dG9uc1xuICAgIHRoaXMuZWxCdG5MZW5zLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudG9nZ2xlTGVucygpO1xuICAgIH0pO1xuICAgIHRoaXMuZWxCdG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0blNraXBUdXRvcmlhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNraXBUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29uY2VwdCBtb2RhbFxuICAgIHRoaXMuZWxCdG5Db25jZXB0Q29udGludWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5kaXNtaXNzQ29uY2VwdE1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBHYW1lb3ZlciAmIFZpY3RvcnlcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJldHJ5LXRpZXInKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5yZXRyeUN1cnJlbnRUaWVyKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0LWFsbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3R2FtZSh0cnVlKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydE5ld0dhbWUodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBab25lIGRpcmVjdCBjbGljay90YXBcbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLmVsWm9uZUJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuZHJhZ2dpbmcpIHJldHVybjtcbiAgICAgICAgY29uc3QgY2F0ID0gYnRuLmRhdGFzZXQuY2F0ZWdvcnkgYXMgQmVsaWVmQ2F0ZWdvcnk7XG4gICAgICAgIGlmICghY2F0KSByZXR1cm47XG4gICAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXR0ZW1wdFNvcnQoY2F0KTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFBvaW50ZXIgRHJhZyAmIERyb3Agb24gQWN0aXZlIEJlbGllZiBDYXJkXG4gICAgdGhpcy5lbEJlbGllZkNhcmQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5tb2RhbE9wZW4gfHwgdGhpcy5nbG9zc2FyeU9wZW4gfHwgIXRoaXMuYWN0aXZlQ2FyZCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5kcmFnUG9pbnRlcklkID0gZS5wb2ludGVySWQ7XG4gICAgICB0aGlzLmRyYWdTdGFydFggPSBlLmNsaWVudFg7XG4gICAgICB0aGlzLmRyYWdTdGFydFkgPSBlLmNsaWVudFk7XG4gICAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMuZWxCZWxpZWZDYXJkLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIHRoaXMuZWxCZWxpZWZDYXJkLmNsYXNzTGlzdC5hZGQoJ2RyYWdnaW5nJyk7XG4gICAgICB0aGlzLmVsRHJhZ0dob3N0LnRleHRDb250ZW50ID0gdGhpcy5hY3RpdmVDYXJkLnN0YXRlbWVudDtcbiAgICAgIHRoaXMuZWxEcmFnR2hvc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnVwZGF0ZURyYWdQb3NpdGlvbihlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdwaWNrdXAnLCB7IHJhdGU6IDEuMCwgaml0dGVyOiAwLjA1IH0pO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZyB8fCBlLnBvaW50ZXJJZCAhPT0gdGhpcy5kcmFnUG9pbnRlcklkKSByZXR1cm47XG4gICAgICB0aGlzLnVwZGF0ZURyYWdQb3NpdGlvbihlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmaW5pc2hEcmFnID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nIHx8IGUucG9pbnRlcklkICE9PSB0aGlzLmRyYWdQb2ludGVySWQpIHJldHVybjtcbiAgICAgIHRoaXMuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ1BvaW50ZXJJZCA9IG51bGw7XG4gICAgICB0aGlzLmVsQmVsaWVmQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnZ2luZycpO1xuICAgICAgdGhpcy5lbERyYWdHaG9zdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IHRhcmdldENhdCA9IHRoaXMuaG92ZXJlZFpvbmU7XG4gICAgICB0aGlzLmNsZWFySG92ZXJlZFpvbmVzKCk7XG5cbiAgICAgIGlmICh0YXJnZXRDYXQpIHtcbiAgICAgICAgdGhpcy5hdHRlbXB0U29ydCh0YXJnZXRDYXQsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIElmIHVzZXIganVzdCBjbGlja2VkIHRoZSBjYXJkIHdpdGhvdXQgZHJhZ2dpbmcsIGRvIG5vdGhpbmdcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRYLCBlLmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFkpO1xuICAgICAgICBpZiAoZGlzdCA+IDQwKSB7XG4gICAgICAgICAgc291bmQucGxheVNmeCgncGlja3VwJywgeyByYXRlOiAwLjggfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGZpbmlzaERyYWcpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZmluaXNoRHJhZyk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdHYW1lKGZhbHNlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5nbG9zc2FyeU9wZW4pIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCBlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZycpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jbG9zZUdsb3NzYXJ5KCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5tb2RhbE9wZW4pIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZGlzbWlzc0NvbmNlcHRNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgY29uc3Qga2V5ID0gZS5rZXkudG9Mb3dlckNhc2UoKTtcbiAgICAgIGlmIChrZXkgPT09ICcxJykgdGhpcy5hdHRlbXB0U29ydCgnZW1waXJpY2FsJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICcyJykgdGhpcy5hdHRlbXB0U29ydCgncmF0aW9uYWwnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJzMnKSB0aGlzLmF0dGVtcHRTb3J0KCdvcGluaW9uJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICc0JykgdGhpcy5hdHRlbXB0U29ydCgnZ2V0dGllcicpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAnbCcgJiYgdGhpcy5sZW5zVW5sb2NrZWQpIHRoaXMudG9nZ2xlTGVucygpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAnZycpIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICdtJykge1xuICAgICAgICBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRHJhZ1Bvc2l0aW9uKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbERyYWdHaG9zdC5zdHlsZS5sZWZ0ID0gYCR7eH1weGA7XG4gICAgdGhpcy5lbERyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHt5fXB4YDtcblxuICAgIGxldCBmb3VuZDogQmVsaWVmQ2F0ZWdvcnkgfCBudWxsID0gbnVsbDtcbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLmVsWm9uZUJ1dHRvbnMpIHtcbiAgICAgIGlmIChidG4uY2xhc3NMaXN0LmNvbnRhaW5zKCdsb2NrZWQnKSkgY29udGludWU7XG4gICAgICBjb25zdCByZWN0ID0gYnRuLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHggPj0gcmVjdC5sZWZ0ICYmIHggPD0gcmVjdC5yaWdodCAmJiB5ID49IHJlY3QudG9wICYmIHkgPD0gcmVjdC5ib3R0b20pIHtcbiAgICAgICAgZm91bmQgPSBidG4uZGF0YXNldC5jYXRlZ29yeSBhcyBCZWxpZWZDYXRlZ29yeTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2RyYWctb3ZlcicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWctb3ZlcicpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmhvdmVyZWRab25lID0gZm91bmQ7XG4gIH1cblxuICBwcml2YXRlIGNsZWFySG92ZXJlZFpvbmVzKCk6IHZvaWQge1xuICAgIHRoaXMuaG92ZXJlZFpvbmUgPSBudWxsO1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuZWxab25lQnV0dG9ucykge1xuICAgICAgYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWctb3ZlcicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUljb24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSBzb3VuZC5pc011dGVkKCk7XG4gICAgdGhpcy5lbEJ0bk11dGUuaW5uZXJIVE1MID0gbXV0ZWRcbiAgICAgID8gJzxzdmcgd2lkdGg9XCIxOFwiIGhlaWdodD1cIjE4XCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPjxwb2x5Z29uIHBvaW50cz1cIjExIDUgNiA5IDIgOSAyIDE1IDYgMTUgMTEgMTkgMTEgNVwiPjwvcG9seWdvbj48bGluZSB4MT1cIjIzXCIgeTE9XCI5XCIgeDI9XCIxN1wiIHkyPVwiMTVcIj48L2xpbmU+PGxpbmUgeDE9XCIxN1wiIHkxPVwiOVwiIHgyPVwiMjNcIiB5Mj1cIjE1XCI+PC9saW5lPjwvc3ZnPidcbiAgICAgIDogJzxzdmcgd2lkdGg9XCIxOFwiIGhlaWdodD1cIjE4XCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPjxwb2x5Z29uIHBvaW50cz1cIjExIDUgNiA5IDIgOSAyIDE1IDYgMTUgMTEgMTkgMTEgNVwiPjwvcG9seWdvbj48cGF0aCBkPVwiTTE1LjU0IDguNDZhNSA1IDAgMCAxIDAgNy4wN1wiPjwvcGF0aD48cGF0aCBkPVwiTTE5LjA3IDQuOTNhMTAgMTAgMCAwIDEgMCAxNC4xNFwiPjwvcGF0aD48L3N2Zz4nO1xuICAgIHRoaXMuZWxCdG5NdXRlLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKG11dGVkKSk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBHQU1FIEZMT1cgPT09PT09PT09PT09PT09PT09PT1cblxuICBzdGFydE5ld0dhbWUoc2tpcFR1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gTUFYX1NUQUJJTElUWTtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy50b3RhbENvcnJlY3QgPSAwO1xuICAgIHRoaXMudG90YWxNaXN0YWtlcyA9IDA7XG4gICAgdGhpcy5sb2NrZWRCbG9ja3MgPSBbXTtcbiAgICB0aGlzLnRpZXJTbG90c0ZpbGxlZCA9IFswLCAwLCAwLCAwXTtcbiAgICB0aGlzLmxlbnNVbmxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMubGVuc0FjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZGVtb25BY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmRlbW9uQmFuaXNoZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRlbW9uV2F2ZVRpbWVyID0gMDtcbiAgICB0aGlzLmRlbW9uQmFubmVyVGltZXIgPSAwO1xuXG4gICAgdGhpcy5lbFRpdGxlU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxHYW1lb3Zlck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxWaWN0b3J5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEdhbWVwbGF5VWkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbERlbW9uQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxCdG5MZW5zLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxCdG5MZW5zLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuXG4gICAgdGhpcy5yZW5kZXJlci5zZXRNb2RlKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTdGF0ZSh0aGlzLmxvY2tlZEJsb2NrcywgZmFsc2UsIGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuXG4gICAgaWYgKHNraXBUdXRvcmlhbCkge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zdGFydFRpZXIoMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhcnRUdXRvcmlhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5jYXJkUXVldWUgPSBbLi4uVFVUT1JJQUxfQ0FSRFNdO1xuICAgIHRoaXMuY2FyZFRvdGFsSW5TdGFnZSA9IFRVVE9SSUFMX0NBUkRTLmxlbmd0aDtcbiAgICB0aGlzLmNhcmRzQ29tcGxldGVkSW5TdGFnZSA9IDA7XG4gICAgdGhpcy5hY3RpdmVDYXJkID0gdGhpcy5jYXJkUXVldWUuc2hpZnQoKSA/PyBudWxsO1xuXG4gICAgdGhpcy5zaG93Q29uY2VwdE1vZGFsKFxuICAgICAge1xuICAgICAgICBiYWRnZTogJ1dFTENPTUUgXHUyMDIyIEVQSVNURU1PTE9HWSBBUkNISVRFQ1QnLFxuICAgICAgICB0aXRsZTogJ0J1aWxkIHRoZSBQeXJhbWlkIG9mIFByb29mJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnRXBpc3RlbW9sb2d5IGlzIHRoZSBzdHVkeSBvZiBob3cgd2Uga25vdyB3aGF0IGlzIHRydWx5IHRydWUuIExldFxcJ3MgcHJhY3RpY2Ugc29ydGluZyAyIGJlbGllZnMgYmVmb3JlIHdlIGJ1aWxkIHRoZSByZWFsIHB5cmFtaWQhJyxcbiAgICAgICAgYnVsbGV0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGxhYmVsOiAnU3RlcCAxOiBMb2NrIFNvbGlkIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdEcmFnIG9yIHRhcCBcIkVtcGlyaWNhbCBFdmlkZW5jZVwiIGZvciBmYWN0cyB3ZSBjYW4gbWVhc3VyZSBhbmQgdGVzdCB3aXRoIG91ciBzZW5zZXMuJyxcbiAgICAgICAgICAgIGNvbG9yOiAnY3lhbicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBsYWJlbDogJ1N0ZXAgMjogVG9zcyBPdXQgTWVyZSBPcGluaW9uJyxcbiAgICAgICAgICAgIHRleHQ6ICdEcmFnIG9yIHRhcCBcIk1lcmUgT3BpbmlvblwiIHRvIGRpc2NhcmQgcGVyc29uYWwgdGFzdGVzIGFuZCBndWVzc2VzIHNvIHRoZXkgbmV2ZXIgd2Vha2VuIHlvdXIgdG93ZXIuJyxcbiAgICAgICAgICAgIGNvbG9yOiAncm9zZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY3RhTGFiZWw6ICdTdGFydCBQcmFjdGljZScsXG4gICAgICB9LFxuICAgICAgKCkgPT4ge1xuICAgICAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RhdGUoKTtcbiAgICAgIH1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMudXBkYXRlWm9uZUF2YWlsYWJpbGl0eShbJ2VtcGlyaWNhbCcsICdvcGluaW9uJ10pO1xuICAgIHRoaXMucmVuZGVyQWN0aXZlQ2FyZCgpO1xuICAgIHRoaXMucmVuZGVySHVkKCk7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICAgICdQcmFjdGljZSAxIG9mIDI6IFRoaXMgZmFjdCBjYW4gYmUgbWVhc3VyZWQgd2l0aCBhIHRoZXJtb21ldGVyLiBEcmFnIGl0IGludG8gRW1waXJpY2FsIEV2aWRlbmNlIChvciB0YXAgdGhlIGN5YW4gem9uZSkhJyxcbiAgICAgICAgJ3R1dG9yaWFsJyxcbiAgICAgICAgdHJ1ZVxuICAgICAgKTtcbiAgICAgIHRoaXMuc2V0VHV0b3JpYWxTcG90bGlnaHQoJ2VtcGlyaWNhbCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNldEZlZWRiYWNrKFxuICAgICAgICAnUHJhY3RpY2UgMiBvZiAyOiBQaXp6YSB0b3BwaW5ncyBhcmUgcGVyc29uYWwgdGFzdGUsIG5vdCB0ZXN0YWJsZSB0cnV0aC4gU2VuZCBpdCB0byB0aGUgTWVyZSBPcGluaW9uIGRpc2NhcmQgYmluIScsXG4gICAgICAgICd0dXRvcmlhbCcsXG4gICAgICAgIHRydWVcbiAgICAgICk7XG4gICAgICB0aGlzLnNldFR1dG9yaWFsU3BvdGxpZ2h0KCdvcGluaW9uJyk7XG4gICAgfVxuICB9XG5cbiAgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmNsZWFyVHV0b3JpYWxTcG90bGlnaHQoKTtcbiAgICB0aGlzLmxvY2tlZEJsb2NrcyA9IFtdO1xuICAgIHRoaXMudGllclNsb3RzRmlsbGVkID0gWzAsIDAsIDAsIDBdO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U3RhdGUodGhpcy5sb2NrZWRCbG9ja3MsIGZhbHNlLCBmYWxzZSk7XG4gICAgdGhpcy5zdGFydFRpZXIoMCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0VGllcihpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aWVySW5kZXggPSBpbmRleDtcbiAgICBjb25zdCB0aWVyID0gVElFUlNbaW5kZXhdO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmNsZWFyVHV0b3JpYWxTcG90bGlnaHQoKTtcblxuICAgIC8vIFJlc3RvcmUgMSBzdGFiaWxpdHkgcGlsbGFyIGJldHdlZW4gdGllcnMgKHVwIHRvIG1heClcbiAgICBpZiAoaW5kZXggPiAwICYmIHRoaXMubGl2ZXMgPCBNQVhfU1RBQklMSVRZKSB7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5taW4oTUFYX1NUQUJJTElUWSwgdGhpcy5saXZlcyArIDEpO1xuICAgIH1cblxuICAgIHRoaXMuY2FyZFF1ZXVlID0gWy4uLnRpZXIuY2FyZHNdO1xuICAgIHRoaXMuY2FyZFRvdGFsSW5TdGFnZSA9IHRpZXIuY2FyZHMubGVuZ3RoO1xuICAgIHRoaXMuY2FyZHNDb21wbGV0ZWRJblN0YWdlID0gMDtcbiAgICB0aGlzLmFjdGl2ZUNhcmQgPSB0aGlzLmNhcmRRdWV1ZS5zaGlmdCgpID8/IG51bGw7XG5cbiAgICBpZiAodGllci5oYXNMZW5zICYmICF0aGlzLmxlbnNVbmxvY2tlZCkge1xuICAgICAgdGhpcy5sZW5zVW5sb2NrZWQgPSB0cnVlO1xuICAgICAgdGhpcy5sZW5zQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMuZWxCdG5MZW5zLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbEJ0bkxlbnMuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgfVxuXG4gICAgdGhpcy5kZW1vbkFjdGl2ZSA9IHRpZXIuaGFzRGVtb247XG4gICAgdGhpcy5kZW1vbkJhbmlzaGVkID0gZmFsc2U7XG4gICAgdGhpcy5kZW1vbldhdmVUaW1lciA9IDQuMjtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFN0YXRlKHRoaXMubG9ja2VkQmxvY2tzLCB0aGlzLmRlbW9uQWN0aXZlLCB0aGlzLmRlbW9uQmFuaXNoZWQpO1xuXG4gICAgdGhpcy51cGRhdGVab25lQXZhaWxhYmlsaXR5KHRpZXIudW5sb2NrZWRDYXRlZ29yaWVzKTtcbiAgICB0aGlzLnJlbmRlckFjdGl2ZUNhcmQoKTtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMuaGlkZUZlZWRiYWNrKCk7XG5cbiAgICB0aGlzLnNob3dDb25jZXB0TW9kYWwodGllci5pbnRybywgKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJBY3RpdmVDYXJkKCk7XG4gICAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgICAgaWYgKHRpZXIuaGFzRGVtb24pIHtcbiAgICAgICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgICAgICBcIkRlc2NhcnRlcydzIERlbW9uIGlzIHdhdGNoaW5nISBTb3J0IGVhY2ggYmVsaWVmIGNhcmVmdWxseSB0byByZWFjaCB0aGUgQ29naXRvIENhcHN0b25lLlwiLFxuICAgICAgICAgICd0dXRvcmlhbCcsXG4gICAgICAgICAgZmFsc2VcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmV0cnlDdXJyZW50VGllcigpOiB2b2lkIHtcbiAgICB0aGlzLmVsR2FtZW92ZXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxpdmVzID0gTUFYX1NUQUJJTElUWTtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgLy8gUmVtb3ZlIG9ubHkgYmxvY2tzIGxvY2tlZCBpbiB0aGUgY3VycmVudCB0aWVyIHNvIGVhcmxpZXIgdGllcnMgc3RheSBpbnRhY3RcbiAgICB0aGlzLmxvY2tlZEJsb2NrcyA9IHRoaXMubG9ja2VkQmxvY2tzLmZpbHRlcigoYikgPT4gYi50aWVySW5kZXggPCB0aGlzLnRpZXJJbmRleCk7XG4gICAgdGhpcy50aWVyU2xvdHNGaWxsZWRbdGhpcy50aWVySW5kZXhdID0gMDtcbiAgICB0aGlzLnJlbmRlcmVyLnNldE1vZGUoJ3BsYXlpbmcnKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFN0YXRlKHRoaXMubG9ja2VkQmxvY2tzLCB0aGlzLmRlbW9uQWN0aXZlLCBmYWxzZSk7XG4gICAgdGhpcy5zdGFydFRpZXIodGhpcy50aWVySW5kZXgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVab25lQXZhaWxhYmlsaXR5KHVubG9ja2VkOiBCZWxpZWZDYXRlZ29yeVtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5lbFpvbmVCdXR0b25zKSB7XG4gICAgICBjb25zdCBjYXQgPSBidG4uZGF0YXNldC5jYXRlZ29yeSBhcyBCZWxpZWZDYXRlZ29yeTtcbiAgICAgIGNvbnN0IGlzVW5sb2NrZWQgPSB1bmxvY2tlZC5pbmNsdWRlcyhjYXQpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsICFpc1VubG9ja2VkKTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICFpc1VubG9ja2VkO1xuICAgICAgY29uc3QgbG9ja0xhYmVsID0gYnRuLnF1ZXJ5U2VsZWN0b3IoJy56b25lLWxvY2stbGFiZWwnKTtcbiAgICAgIGlmIChsb2NrTGFiZWwpIHtcbiAgICAgICAgbG9ja0xhYmVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVW5sb2NrZWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0VHV0b3JpYWxTcG90bGlnaHQoY2F0OiBCZWxpZWZDYXRlZ29yeSk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuZWxab25lQnV0dG9ucykge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3R1dG9yaWFsLXNwb3RsaWdodCcsIGJ0bi5kYXRhc2V0LmNhdGVnb3J5ID09PSBjYXQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJUdXRvcmlhbFNwb3RsaWdodCgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLmVsWm9uZUJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCd0dXRvcmlhbC1zcG90bGlnaHQnKTtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBTT1JUSU5HIExPR0lDID09PT09PT09PT09PT09PT09PT09XG5cbiAgYXR0ZW1wdFNvcnQoY2hvc2VuOiBCZWxpZWZDYXRlZ29yeSwgb3JpZ2luWD86IG51bWJlciwgb3JpZ2luWT86IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxPcGVuIHx8IHRoaXMuZ2xvc3NhcnlPcGVuIHx8ICF0aGlzLmFjdGl2ZUNhcmQpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZ25vcmUgY2xpY2tzIG9uIGxvY2tlZCB6b25lc1xuICAgIGNvbnN0IGFsbG93ZWQgPSB0aGlzLnR1dG9yaWFsQWN0aXZlXG4gICAgICA/IChbJ2VtcGlyaWNhbCcsICdvcGluaW9uJ10gYXMgQmVsaWVmQ2F0ZWdvcnlbXSlcbiAgICAgIDogVElFUlNbdGhpcy50aWVySW5kZXhdLnVubG9ja2VkQ2F0ZWdvcmllcztcbiAgICBpZiAoIWFsbG93ZWQuaW5jbHVkZXMoY2hvc2VuKSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgY2FyZCA9IHRoaXMuYWN0aXZlQ2FyZDtcblxuICAgIGlmIChjaG9zZW4gPT09IGNhcmQuY2F0ZWdvcnkpIHtcbiAgICAgIC8vIENPUlJFQ1QhXG4gICAgICB0aGlzLnRvdGFsQ29ycmVjdCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIGNvbnN0IHBvaW50cyA9IHRoaXMudHV0b3JpYWxBY3RpdmUgPyA1MCA6IDEwMCArIE1hdGgubWluKHRoaXMuc3RyZWFrIC0gMSwgNSkgKiAyMDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcG9pbnRzO1xuICAgICAgdGhpcy5jYXJkc0NvbXBsZXRlZEluU3RhZ2UgKz0gMTtcblxuICAgICAgY29uc3QgaXNQeXJhbWlkU3RvbmUgPSBjaG9zZW4gPT09ICdlbXBpcmljYWwnIHx8IGNob3NlbiA9PT0gJ3JhdGlvbmFsJztcblxuICAgICAgaWYgKGlzUHlyYW1pZFN0b25lKSB7XG4gICAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICAgICAgLy8gUHJhY3RpY2Ugc3RvbmUgcHVsc2VcbiAgICAgICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJHb2xkZW5QdWxzZSgwLCBjaG9zZW4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZC5wbGF5U2Z4KCdsb2NrJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5sb2NrUHlyYW1pZEJsb2NrKGNhcmQsIGNob3Nlbik7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLnBsYXlTZngoJ2Rpc2NhcmQnKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyRGlzY2FyZFB1ZmYoQ0FURUdPUllfTUVUQVtjaG9zZW5dLmNvbG9ySGV4KTtcbiAgICAgIH1cblxuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTQpO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBpZ25vcmVcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLnNldEZlZWRiYWNrKGNhcmQuc3VjY2Vzc05vdGUsICdzdWNjZXNzJywgdGhpcy50dXRvcmlhbEFjdGl2ZSk7XG4gICAgICB0aGlzLmFkdmFuY2VDYXJkKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTUlTVEFLRSFcbiAgICAgIHRoaXMudG90YWxNaXN0YWtlcyArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgc291bmQucGxheVNmeCgnc2hhdHRlcicpO1xuICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyU2hhdHRlcihvcmlnaW5YLCBvcmlnaW5ZKTtcblxuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoWzI1LCAzMCwgMjVdKTtcbiAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgLy8gaWdub3JlXG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gU2hha2UgYmVsaWVmIGNhcmRcbiAgICAgIHRoaXMuZWxCZWxpZWZDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYWtlLWVycm9yJyk7XG4gICAgICB2b2lkIHRoaXMuZWxCZWxpZWZDYXJkLm9mZnNldFdpZHRoO1xuICAgICAgdGhpcy5lbEJlbGllZkNhcmQuY2xhc3NMaXN0LmFkZCgnc2hha2UtZXJyb3InKTtcblxuICAgICAgdGhpcy5zZXRGZWVkYmFjayhjYXJkLm1pc3Rha2VIaW50LCAnZXJyb3InLCB0aGlzLnR1dG9yaWFsQWN0aXZlKTtcblxuICAgICAgLy8gSW4gdHV0b3JpYWwsIGRvbid0IHBlbmFsaXplIHN0YWJpbGl0eTsgaW4gZ2FtZXBsYXksIHN0YWJpbGl0eSBkcm9wcyBieSAxXG4gICAgICBpZiAoIXRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvY2tQeXJhbWlkQmxvY2soY2FyZDogQmVsaWVmQ2FyZCwgY2F0ZWdvcnk6ICdlbXBpcmljYWwnIHwgJ3JhdGlvbmFsJyk6IHZvaWQge1xuICAgIGNvbnN0IHJvd0NhcGFjaXRpZXMgPSBbNCwgMywgMiwgMV07XG4gICAgbGV0IHRhcmdldFJvdyA9IHRoaXMudGllckluZGV4O1xuXG4gICAgaWYgKGNhcmQuaXNDb2dpdG8pIHtcbiAgICAgIHRhcmdldFJvdyA9IDM7XG4gICAgICB0aGlzLnRpZXJTbG90c0ZpbGxlZFszXSA9IDE7XG4gICAgICB0aGlzLmxvY2tlZEJsb2Nrcy5wdXNoKHtcbiAgICAgICAgdGllckluZGV4OiAzLFxuICAgICAgICBzbG90SW5kZXg6IDAsXG4gICAgICAgIGNhdGVnb3J5OiAncmF0aW9uYWwnLFxuICAgICAgICBsYWJlbDogJ0NvZ2l0bycsXG4gICAgICAgIGlzQ29naXRvOiB0cnVlLFxuICAgICAgICBsb2NrQW5pbTogMCxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5kZW1vbkJhbmlzaGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZGVtb25BY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuZWxEZW1vbkJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucmVuZGVyZXIuc2V0U3RhdGUodGhpcy5sb2NrZWRCbG9ja3MsIGZhbHNlLCB0cnVlKTtcbiAgICAgIHRoaXMucmVuZGVyZXIudHJpZ2dlckdvbGRlblB1bHNlKDMsICdyYXRpb25hbCcsIHRydWUpO1xuICAgICAgc291bmQucGxheVNmeCgndGllcl9jbGVhcicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEZvciBUaWVyIDQgbm9uLUNvZ2l0byBwcm9vZnMsIHRoZXkgcmVpbmZvcmNlIHRoZSBweXJhbWlkIHdpdGggYSBnb2xkZW4gc2hpZWxkIHB1bHNlXG4gICAgaWYgKHRoaXMudGllckluZGV4ID09PSAzKSB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJHb2xkZW5QdWxzZSgyLCBjYXRlZ29yeSwgZmFsc2UpO1xuICAgICAgc291bmQucGxheVNmeCgnbG9jaycsIHsgcmF0ZTogMS4wOCB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzbG90ID0gdGhpcy50aWVyU2xvdHNGaWxsZWRbdGFyZ2V0Um93XTtcbiAgICBpZiAoc2xvdCA8IHJvd0NhcGFjaXRpZXNbdGFyZ2V0Um93XSkge1xuICAgICAgdGhpcy50aWVyU2xvdHNGaWxsZWRbdGFyZ2V0Um93XSArPSAxO1xuICAgICAgdGhpcy5sb2NrZWRCbG9ja3MucHVzaCh7XG4gICAgICAgIHRpZXJJbmRleDogdGFyZ2V0Um93LFxuICAgICAgICBzbG90SW5kZXg6IHNsb3QsXG4gICAgICAgIGNhdGVnb3J5LFxuICAgICAgICBsYWJlbDogQ0FURUdPUllfTUVUQVtjYXRlZ29yeV0uc2hvcnRUaXRsZSxcbiAgICAgICAgbG9ja0FuaW06IDAsXG4gICAgICB9KTtcbiAgICAgIHRoaXMucmVuZGVyZXIuc2V0U3RhdGUodGhpcy5sb2NrZWRCbG9ja3MsIHRoaXMuZGVtb25BY3RpdmUsIHRoaXMuZGVtb25CYW5pc2hlZCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJHb2xkZW5QdWxzZSh0YXJnZXRSb3csIGNhdGVnb3J5LCBmYWxzZSk7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdsb2NrJywgeyByYXRlOiAwLjk2ICsgc2xvdCAqIDAuMDQgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlQ2FyZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jYXJkUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hY3RpdmVDYXJkID0gdGhpcy5jYXJkUXVldWUuc2hpZnQoKSA/PyBudWxsO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgKz0gMTtcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0YXRlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJlbmRlckFjdGl2ZUNhcmQoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdGFnZSBjb21wbGV0ZSFcbiAgICB0aGlzLmFjdGl2ZUNhcmQgPSBudWxsO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLmNsZWFyVHV0b3JpYWxTcG90bGlnaHQoKTtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ3RpZXJfY2xlYXInKTtcbiAgICAgIHRoaXMuc3RhcnRUaWVyKDApO1xuICAgIH0gZWxzZSBpZiAodGhpcy50aWVySW5kZXggKyAxIDwgVElFUlMubGVuZ3RoKSB7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCd0aWVyX2NsZWFyJyk7XG4gICAgICB0aGlzLnN0YXJ0VGllcih0aGlzLnRpZXJJbmRleCArIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRyaWdnZXJWaWN0b3J5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0TW9kZSgnZ2FtZW92ZXInKTtcbiAgICB0aGlzLmVsR2FtZW92ZXJTdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwic3RhdC12YWx1ZVwiPiR7dGhpcy5zY29yZX08L2Rpdj48ZGl2IGNsYXNzPVwic3RhdC1sYWJlbFwiPlNjb3JlPC9kaXY+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwic3RhdC12YWx1ZVwiPiR7dGhpcy5sb2NrZWRCbG9ja3MubGVuZ3RofSAvICR7VE9UQUxfUFlSQU1JRF9CTE9DS1N9PC9kaXY+PGRpdiBjbGFzcz1cInN0YXQtbGFiZWxcIj5CbG9ja3MgTG9ja2VkPC9kaXY+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwic3RhdC12YWx1ZVwiPlRpZXIgJHt0aGlzLnRpZXJJbmRleCArIDF9PC9kaXY+PGRpdiBjbGFzcz1cInN0YXQtbGFiZWxcIj5DdXJyZW50IFRpZXI8L2Rpdj48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuZWxHYW1lb3Zlck1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyVmljdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICB0aGlzLmRlbW9uQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5kZW1vbkJhbmlzaGVkID0gdHJ1ZTtcbiAgICBjb25zdCBzdGFiaWxpdHlCb251cyA9IHRoaXMubGl2ZXMgKiAxMjA7XG4gICAgdGhpcy5zY29yZSArPSBzdGFiaWxpdHlCb251cztcbiAgICBjb25zdCB0b3RhbEF0dGVtcHRzID0gdGhpcy50b3RhbENvcnJlY3QgKyB0aGlzLnRvdGFsTWlzdGFrZXM7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0b3RhbEF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHRoaXMudG90YWxDb3JyZWN0IC8gdG90YWxBdHRlbXB0cykgKiAxMDApIDogMTAwO1xuXG4gICAgdGhpcy5yZW5kZXJlci5zZXRNb2RlKCd2aWN0b3J5Jyk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTdGF0ZSh0aGlzLmxvY2tlZEJsb2NrcywgZmFsc2UsIHRydWUpO1xuICAgIHRoaXMucmVuZGVySHVkKCk7XG5cbiAgICAvLyBQZXJzaXN0IGJlc3Qgc2NvcmVcbiAgICB0aGlzLnNhdmVkID0ge1xuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmVkLmJlc3RTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICB2aWN0b3JpZXM6IHRoaXMuc2F2ZWQudmljdG9yaWVzICsgMSxcbiAgICB9O1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdweXJhbWlkX29mX3Byb29mX3NhdmVfdjEnLCB0aGlzLnNhdmVkKTtcblxuICAgIHRoaXMuZWxWaWN0b3J5U3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInN0YXQtdmFsdWVcIj4ke3RoaXMuc2NvcmV9PC9kaXY+PGRpdiBjbGFzcz1cInN0YXQtbGFiZWxcIj5GaW5hbCBTY29yZTwvZGl2PjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInN0YXQtdmFsdWVcIj4ke2FjY3VyYWN5fSU8L2Rpdj48ZGl2IGNsYXNzPVwic3RhdC1sYWJlbFwiPkFjY3VyYWN5PC9kaXY+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwic3RhdC12YWx1ZVwiPiske3N0YWJpbGl0eUJvbnVzfTwvZGl2PjxkaXYgY2xhc3M9XCJzdGF0LWxhYmVsXCI+U3RhYmlsaXR5IEJvbnVzPC9kaXY+PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmVsVmljdG9yeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gVUkgUkVOREVSSU5HID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgdGllck5hbWUgPSB0aGlzLnR1dG9yaWFsQWN0aXZlID8gJ0ludGVyYWN0aXZlIFR1dG9yaWFsJyA6IFRJRVJTW3RoaXMudGllckluZGV4XS5uYW1lO1xuICAgIHRoaXMuZWxIdWRUaWVyLnRleHRDb250ZW50ID0gdGllck5hbWU7XG4gICAgdGhpcy5lbEh1ZFByb2dyZXNzLnRleHRDb250ZW50ID0gYCR7dGhpcy5sb2NrZWRCbG9ja3MubGVuZ3RofSAvICR7VE9UQUxfUFlSQU1JRF9CTE9DS1N9IEJsb2Nrc2A7XG4gICAgdGhpcy5lbEh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuXG4gICAgdGhpcy5lbFN0YWJpbGl0eVBpbGxhcnMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNQVhfU1RBQklMSVRZOyBpKyspIHtcbiAgICAgIGNvbnN0IHBpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHBpcC5jbGFzc05hbWUgPSBpIDwgdGhpcy5saXZlcyA/ICdwaWxsYXItcGlwJyA6ICdwaWxsYXItcGlwIGNyYWNrZWQnO1xuICAgICAgdGhpcy5lbFN0YWJpbGl0eVBpbGxhcnMuYXBwZW5kQ2hpbGQocGlwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFjdGl2ZUNhcmQoKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZCA9IHRoaXMuYWN0aXZlQ2FyZDtcbiAgICBpZiAoIWNhcmQpIHJldHVybjtcblxuICAgIHRoaXMuZWxDYXJkQmFkZ2UudGV4dENvbnRlbnQgPSBjYXJkLmlzQ29naXRvXG4gICAgICA/ICdGSU5BTCBDQVBTVE9ORSBcdTIwMjIgVEhFIENPR0lUTydcbiAgICAgIDogdGhpcy50dXRvcmlhbEFjdGl2ZVxuICAgICAgICA/ICdQUkFDVElDRSBCRUxJRUYnXG4gICAgICAgIDogJ0lOQ09NSU5HIEJFTElFRic7XG4gICAgdGhpcy5lbENhcmRDb3VudGVyLnRleHRDb250ZW50ID0gYCR7TWF0aC5taW4odGhpcy5jYXJkc0NvbXBsZXRlZEluU3RhZ2UgKyAxLCB0aGlzLmNhcmRUb3RhbEluU3RhZ2UpfSAvICR7dGhpcy5jYXJkVG90YWxJblN0YWdlfWA7XG4gICAgdGhpcy5lbENhcmRTdGF0ZW1lbnQudGV4dENvbnRlbnQgPSBjYXJkLnN0YXRlbWVudDtcbiAgICB0aGlzLmVsQmVsaWVmQ2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdjb2dpdG8tY2FyZCcsIEJvb2xlYW4oY2FyZC5pc0NvZ2l0bykpO1xuXG4gICAgaWYgKHRoaXMubGVuc1VubG9ja2VkICYmIHRoaXMubGVuc0FjdGl2ZSkge1xuICAgICAgdGhpcy5lbENhcmRMZW5zQm94LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbENhcmRMZW5zVGV4dC50ZXh0Q29udGVudCA9IGNhcmQuc291cmNlTWV0aG9kO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsQ2FyZExlbnNCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVMZW5zKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sZW5zVW5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmxlbnNBY3RpdmUgPSAhdGhpcy5sZW5zQWN0aXZlO1xuICAgIHRoaXMuZWxCdG5MZW5zLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMubGVuc0FjdGl2ZSk7XG4gICAgc291bmQucGxheVNmeCgnbGVucycpO1xuICAgIHRoaXMucmVuZGVyQWN0aXZlQ2FyZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRGZWVkYmFjayhcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgdG9uZTogJ3N1Y2Nlc3MnIHwgJ2Vycm9yJyB8ICd0dXRvcmlhbCcsXG4gICAgc2hvd1NraXBUdXRvcmlhbDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICB0aGlzLmVsRmVlZGJhY2tUZXh0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmVsRmVlZGJhY2tTdHJpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAndG9uZS1zdWNjZXNzJywgJ3RvbmUtZXJyb3InLCAndG9uZS10dXRvcmlhbCcpO1xuICAgIHRoaXMuZWxGZWVkYmFja1N0cmlwLmNsYXNzTGlzdC5hZGQoYHRvbmUtJHt0b25lfWApO1xuICAgIHRoaXMuZWxCdG5Ta2lwVHV0b3JpYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dTa2lwVHV0b3JpYWwpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlRmVlZGJhY2soKTogdm9pZCB7XG4gICAgdGhpcy5lbEZlZWRiYWNrU3RyaXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBNT0RBTFMgPT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIHNob3dDb25jZXB0TW9kYWwoaW50cm86IENvbmNlcHRJbnRybywgb25DbG9zZTogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLnBlbmRpbmdPbk1vZGFsQ2xvc2UgPSBvbkNsb3NlO1xuICAgIHRoaXMuZWxDb25jZXB0QmFkZ2UudGV4dENvbnRlbnQgPSBpbnRyby5iYWRnZTtcbiAgICB0aGlzLmVsQ29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gaW50cm8udGl0bGU7XG4gICAgdGhpcy5lbENvbmNlcHRTdW1tYXJ5LnRleHRDb250ZW50ID0gaW50cm8uc3VtbWFyeTtcbiAgICB0aGlzLmVsQnRuQ29uY2VwdENvbnRpbnVlLnRleHRDb250ZW50ID0gaW50cm8uY3RhTGFiZWw7XG4gICAgdGhpcy5lbENvbmNlcHRCdWxsZXRzLmlubmVySFRNTCA9IGludHJvLmJ1bGxldHNcbiAgICAgIC5tYXAoXG4gICAgICAgIChiKSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1idWxsZXQgY29sb3ItJHtiLmNvbG9yfVwiPlxuICAgICAgICA8c3Ryb25nPiR7Yi5sYWJlbH08L3N0cm9uZz5cbiAgICAgICAgPHNwYW4+JHtiLnRleHR9PC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgYFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBkaXNtaXNzQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5tb2RhbE9wZW4pIHJldHVybjtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgY29uc3QgY2IgPSB0aGlzLnBlbmRpbmdPbk1vZGFsQ2xvc2U7XG4gICAgdGhpcy5wZW5kaW5nT25Nb2RhbENsb3NlID0gbnVsbDtcbiAgICBpZiAoY2IpIGNiKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IHRydWU7XG4gICAgdGhpcy5lbEdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmVsR2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFNJTVVMQVRJT04gJiBMT09QID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1DbG9jayArPSBkdDtcbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZShkdCk7XG5cbiAgICAvLyBEZXNjYXJ0ZXMncyBEZW1vbiBwZXJpb2RpYyBkb3VidC13YXZlcyBpbiBUaWVyIDRcbiAgICBpZiAoXG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmXG4gICAgICB0aGlzLmRlbW9uQWN0aXZlICYmXG4gICAgICAhdGhpcy5kZW1vbkJhbmlzaGVkICYmXG4gICAgICAhdGhpcy5tb2RhbE9wZW4gJiZcbiAgICAgICF0aGlzLmdsb3NzYXJ5T3BlblxuICAgICkge1xuICAgICAgdGhpcy5kZW1vbldhdmVUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmRlbW9uV2F2ZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5kZW1vbldhdmVUaW1lciA9IDcuNTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5zcGF3bkRvdWJ0V2F2ZSgpO1xuICAgICAgICBzb3VuZC5wbGF5U2Z4KCd3YXZlJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgICAgIHRoaXMuZGVtb25CYW5uZXJUaW1lciA9IDIuODtcbiAgICAgICAgdGhpcy5lbERlbW9uQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmRlbW9uQmFubmVyVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmRlbW9uQmFubmVyVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5kZW1vbkJhbm5lclRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5lbERlbW9uQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKCFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICAgIGNvbnN0IGp1c3RQcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBwcmVzc2VkW2lkeF0gJiYgIXRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF07XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGp1c3RQcmVzc2VkKDApIHx8IGp1c3RQcmVzc2VkKDkpKSkge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnROZXdHYW1lKGZhbHNlKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMubW9kYWxPcGVuICYmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCgxKSkpIHtcbiAgICAgIHRoaXMuZGlzbWlzc0NvbmNlcHRNb2RhbCgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5tb2RhbE9wZW4gJiYgIXRoaXMuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICAvLyBGYWNlIGJ1dHRvbnM6IEEoMCk9RW1waXJpY2FsLCBCKDEpPU9waW5pb24sIFgoMik9UmF0aW9uYWwsIFkoMyk9R2V0dGllclxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDApKSB0aGlzLmF0dGVtcHRTb3J0KCdlbXBpcmljYWwnKTtcbiAgICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDIpKSB0aGlzLmF0dGVtcHRTb3J0KCdyYXRpb25hbCcpO1xuICAgICAgZWxzZSBpZiAoanVzdFByZXNzZWQoMSkpIHRoaXMuYXR0ZW1wdFNvcnQoJ29waW5pb24nKTtcbiAgICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDMpKSB0aGlzLmF0dGVtcHRTb3J0KCdnZXR0aWVyJyk7XG4gICAgICBlbHNlIGlmIChqdXN0UHJlc3NlZCg0KSAmJiB0aGlzLmxlbnNVbmxvY2tlZCkgdGhpcy50b2dnbGVMZW5zKCk7XG4gICAgfVxuXG4gICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBwcmVzc2VkO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0VGltZXN0YW1wID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigobm93IC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDAsIDAuMDUpO1xuICAgICAgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFdJTkRPVy5HQU1FIERFQlVHL1BMQVlURVNUIEhBTkRMRSA9PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgbWF4TGl2ZXM6IE1BWF9TVEFCSUxJVFksXG4gICAgICB0aWVySW5kZXg6IHRoaXMudGllckluZGV4LFxuICAgICAgdGllck5hbWU6IHRoaXMudHV0b3JpYWxBY3RpdmUgPyAnVHV0b3JpYWwnIDogVElFUlNbdGhpcy50aWVySW5kZXhdLm5hbWUsXG4gICAgICB0dXRvcmlhbEFjdGl2ZTogdGhpcy50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBtb2RhbE9wZW46IHRoaXMubW9kYWxPcGVuLFxuICAgICAgZ2xvc3NhcnlPcGVuOiB0aGlzLmdsb3NzYXJ5T3BlbixcbiAgICAgIGxlbnNBY3RpdmU6IHRoaXMubGVuc0FjdGl2ZSxcbiAgICAgIGxlbnNVbmxvY2tlZDogdGhpcy5sZW5zVW5sb2NrZWQsXG4gICAgICBjYXJkc1JlbWFpbmluZzogKHRoaXMuYWN0aXZlQ2FyZCA/IDEgOiAwKSArIHRoaXMuY2FyZFF1ZXVlLmxlbmd0aCxcbiAgICAgIGJsb2Nrc0xvY2tlZDogdGhpcy5sb2NrZWRCbG9ja3MubGVuZ3RoLFxuICAgICAgdG90YWxNaXN0YWtlczogdGhpcy50b3RhbE1pc3Rha2VzLFxuICAgICAgdG90YWxDb3JyZWN0OiB0aGlzLnRvdGFsQ29ycmVjdCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBkZW1vbkFjdGl2ZTogdGhpcy5kZW1vbkFjdGl2ZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuc2ltQ2xvY2sgKiAxMCksXG4gICAgICAgIHk6IHRoaXMubG9ja2VkQmxvY2tzLmxlbmd0aCAqIDQwLFxuICAgICAgICBhY3RpdmVDYXJkSWQ6IHRoaXMuYWN0aXZlQ2FyZD8uaWQgPz8gbnVsbCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZXhwb3NlV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJlci5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBza2lwVHV0b3JpYWwoKSB7XG4gICAgICAgIHNlbGYuc2tpcFR1dG9yaWFsKCk7XG4gICAgICB9LFxuICAgICAgZGlzbWlzc01vZGFsKCkge1xuICAgICAgICBzZWxmLmRpc21pc3NDb25jZXB0TW9kYWwoKTtcbiAgICAgIH0sXG4gICAgICBzb3J0QWN0aXZlQ2FyZChjYXRlZ29yeTogQmVsaWVmQ2F0ZWdvcnkpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuYXR0ZW1wdFNvcnQoY2F0ZWdvcnkpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TmV3R2FtZShza2lwVHV0ID0gZmFsc2UpIHtcbiAgICAgICAgc2VsZi5zdGFydE5ld0dhbWUoc2tpcFR1dCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxubmV3IFB5cmFtaWRPZlByb29mR2FtZSgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIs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
