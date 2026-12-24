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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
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
  var TRACK_URLS = {
    bgm_desk: "assets/audio/bgm_desk.mp3",
    paper_rustle: "assets/audio/paper_rustle.wav",
    radar_ping: "assets/audio/radar_ping.wav",
    check_tick: "assets/audio/check_tick.wav",
    stamp_thud: "assets/audio/stamp_thud.wav",
    unlock_chime: "assets/audio/unlock_chime.wav",
    error_buzz: "assets/audio/error_buzz.wav",
    clock_tick: "assets/audio/clock_tick.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "cbr_audio_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async ensureLoaded() {
      if (this.loaded) return;
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load(TRACK_URLS).then(() => {
          this.loaded = true;
        }).catch(() => {
          this.loaded = true;
        });
      }
      return this.loadingPromise;
    }
    async unlockAndStartBgm() {
      try {
        await this.manager.unlock();
        await this.ensureLoaded();
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm_desk", { loop: true, volume: 0.28, fadeMs: 600 });
        }
      } catch {
      }
    }
    playSfx(key, opts) {
      try {
        this.manager.playSfx(this.loaded ? key : TRACK_URLS[key], opts);
      } catch {
      }
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/canvas/deskCanvas.ts
  var DeskCanvas = class {
    canvas;
    ctx;
    bgImage;
    bgLoaded = false;
    width = 1280;
    height = 720;
    dpr = 1;
    elapsed = 0;
    particles = [];
    rings = [];
    motes = [];
    shakeIntensity = 0;
    shakeTimer = 0;
    boundResize;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D context for desk canvas");
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/backgrounds/desk_bg.png";
      for (let i = 0; i < 28; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -4e-3 - Math.random() * 8e-3,
          r: 1.1 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.boundResize = () => this.resize();
      window.addEventListener("resize", this.boundResize);
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    triggerRadarPing(normX = 0.72, normY = 0.38, color = "#1CA3A3") {
      const x = this.width * normX;
      const y = this.height * normY;
      this.rings.push({
        x,
        y,
        radius: 16,
        maxRadius: Math.min(this.width, this.height) * 0.32,
        color,
        alpha: 0.75,
        lineWidth: 3
      });
    }
    triggerStampBurst(normX = 0.5, normY = 0.52, celebrate = true) {
      const x = this.width * normX;
      const y = this.height * normY;
      this.shakeIntensity = celebrate ? 7 : 4;
      this.shakeTimer = celebrate ? 0.24 : 0.16;
      this.rings.push({
        x,
        y,
        radius: 20,
        maxRadius: Math.min(this.width, this.height) * 0.42,
        color: celebrate ? "#1CA3A3" : "#F26A4F",
        alpha: 0.9,
        lineWidth: 5
      });
      if (celebrate) {
        this.rings.push({
          x,
          y,
          radius: 8,
          maxRadius: Math.min(this.width, this.height) * 0.28,
          color: "#F4A259",
          alpha: 0.8,
          lineWidth: 3
        });
      }
      const palette = celebrate ? ["#1CA3A3", "#29C7AC", "#F4A259", "#FFD166", "#FFFDF5"] : ["#F26A4F", "#F4A259", "#FFB4A2"];
      const count = celebrate ? 42 : 16;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 110 + Math.random() * (celebrate ? 300 : 160);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (celebrate ? 40 : 0),
          size: 3.5 + Math.random() * 5.5,
          color: palette[i % palette.length],
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.55,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          shape: celebrate && i % 3 === 0 ? "rect" : "drop"
        });
      }
    }
    step(dt) {
      const clamped = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += clamped;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - clamped);
      }
      for (const m of this.motes) {
        m.x += m.vx * clamped;
        m.y += m.vy * clamped;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = Math.random();
        }
        if (m.x < -0.05) m.x = 1.05;
        if (m.x > 1.05) m.x = -0.05;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, clamped * 6.5) + 45 * clamped;
        r.alpha -= clamped * 1.45;
        if (r.alpha <= 0.01) {
          this.rings.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clamped;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clamped;
        p.y += p.vy * clamped;
        p.vx *= 1 - clamped * 2.4;
        p.vy = p.vy * (1 - clamped * 2) + 180 * clamped;
        p.rotation += p.vRot * clamped;
        p.alpha = 1 - p.life / p.maxLife;
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      let sx = 0;
      let sy = 0;
      if (this.shakeTimer > 0) {
        const decay = this.shakeTimer / 0.24;
        sx = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
        sy = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
        ctx.translate(sx, sy);
      }
      ctx.fillStyle = "#152236";
      ctx.fillRect(-12, -12, this.width + 24, this.height + 24);
      if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
        const imgW = this.bgImage.naturalWidth;
        const imgH = this.bgImage.naturalHeight;
        const scale = Math.max((this.width + 20) / imgW, (this.height + 20) / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const dx = (this.width - drawW) * 0.5;
        const dy = (this.height - drawH) * 0.5;
        ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
      }
      const lamp = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.35,
        30,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      lamp.addColorStop(0, "rgba(255, 244, 214, 0.08)");
      lamp.addColorStop(0.55, "rgba(28, 163, 163, 0.03)");
      lamp.addColorStop(1, "rgba(10, 18, 30, 0.36)");
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, this.width, this.height);
      const cx = this.width * 0.5;
      const cy = this.height * 0.52;
      const sweepAngle = this.elapsed * 0.45;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(sweepAngle);
      const sweepGrad = ctx.createLinearGradient(0, 0, Math.max(this.width, this.height) * 0.45, 0);
      sweepGrad.addColorStop(0, "rgba(28, 163, 163, 0.07)");
      sweepGrad.addColorStop(1, "rgba(28, 163, 163, 0)");
      ctx.strokeStyle = sweepGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.max(this.width, this.height) * 0.45, 0);
      ctx.stroke();
      ctx.restore();
      for (const m of this.motes) {
        const pulse = 0.2 + 0.25 * Math.sin(this.elapsed * 1.4 + m.phase);
        ctx.fillStyle = `rgba(255, 236, 198, ${pulse.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const r of this.rings) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    dispose() {
      window.removeEventListener("resize", this.boundResize);
    }
  };

  // src/data/cases.ts
  var CASES = [
    // CASE 0 — INTERACTIVE TUTORIAL (Consumer / Anchoring)
    {
      id: "case-0-jacket",
      caseNumber: 0,
      code: "CASE 00 \u2022 TUTORIAL",
      title: 'The $999 "Steal" Jacket',
      domain: "consumer",
      isTutorial: true,
      deadlineSeconds: 0,
      defaultClockOn: false,
      introConcepts: ["dual_track", "anchoring"],
      system1Quote: '"Whoa! It was $999 and now it is $399\u2014I am saving $600 if I buy it right now!"',
      scenarioBrief: 'At a weekend pop-up sale, a shiny winter jacket hangs under a giant red sign: "WAS $999 \u2014 TODAY ONLY $399!" A shopper feels a rush of excitement and reaches for their wallet. Audit the clues to spot the System 1 shortcut and deploy System 2!',
      clues: [
        {
          id: "c0-1",
          label: 'Giant "$999" Crossed-Out Tag',
          detail: "Printed in bold red letters three times larger than the actual $399 price.",
          isMisdirection: false,
          analystNote: "Core Evidence! This sky-high first number acts as an anchor to make $399 feel tiny."
        },
        {
          id: "c0-2",
          label: "Independent Store Price Check",
          detail: "Three local outdoor shops sell nearly identical winter jackets every day for $180\u2013$220.",
          isMisdirection: false,
          analystNote: "Core Evidence! Real market prices show $399 is actually overpriced, not a bargain."
        },
        {
          id: "c0-3",
          label: "Free Cloth Tote Bag",
          detail: "Every shopper at the mall entrance gets a free logo tote bag.",
          isMisdirection: true,
          analystNote: "Red Herring! Nice bonus, but it does not change whether the jacket price is fair."
        }
      ],
      correctBias: "anchoring",
      checklist: [
        {
          id: "c0-k1",
          text: 'Ignore the crossed-out "$999" tag and check real prices at other stores.',
          isCorrect: true,
          coachTip: "Yes! Independent benchmarks break the pull of an inflated anchor."
        },
        {
          id: "c0-k2",
          text: "Decide the jacket's true value to your budget before looking at the discount.",
          isCorrect: true,
          coachTip: "Spot on! Setting your own limit first puts System 2 in charge."
        },
        {
          id: "c0-k3",
          text: 'Buy it quickly because saving "$600" is too good to pass up.',
          isCorrect: false,
          coachTip: 'Careful! Treating a made-up discount as "savings" is System 1 falling for the anchor.'
        }
      ],
      successSummary: "You disarmed the Anchoring trap! By ignoring the inflated $999 tag and checking real $200 market prices, System 2 saved the shopper from overpaying by $199.",
      realWorldTakeaway: 'Next time you see a huge "Was $___" price tag, cover it up and ask: "Would I happily pay the current price on its own?"'
    },
    // CASE 1 — Consumer / Framing
    {
      id: "case-1-snack",
      caseNumber: 1,
      code: "CASE 01 \u2022 CONSUMER",
      title: 'The "90% Fat-Free" Snack Bar',
      domain: "consumer",
      deadlineSeconds: 0,
      defaultClockOn: false,
      introConcepts: ["framing"],
      system1Quote: '"90% Fat-Free sounds super healthy! I will pay double instead of that 10% fat bar."',
      scenarioBrief: 'In the school store, Snack Brand A costs $3.50 and shouts "90% FAT-FREE!" in bright green letters. Right beside it, Plain Brand B costs $1.75 and simply notes "Contains 10% fat" on the label. Audit why shoppers are paying twice as much.',
      clues: [
        {
          id: "c1-1",
          label: "Nutrition Facts Comparison",
          detail: "Both bars have 200 calories, 10% fat, 6g protein, and identical oat ingredients.",
          isMisdirection: false,
          analystNote: "Core Evidence! The two bars are nutritionally identical\u2014only the wording changed."
        },
        {
          id: "c1-2",
          label: "Positive Green Label Wording",
          detail: "Brand A highlights the 90% without fat instead of the 10% with fat.",
          isMisdirection: false,
          analystNote: "Core Evidence! Positive gain wording triggers a warm System 1 halo."
        },
        {
          id: "c1-3",
          label: "Snack Shelf Height",
          detail: "Both bars are stocked on the exact same middle shelf near the register.",
          isMisdirection: true,
          analystNote: "Red Herring! Since both are on the same shelf, placement is not the trick here."
        }
      ],
      correctBias: "framing",
      checklist: [
        {
          id: "c1-k1",
          text: 'Flip the wording: rewrite "90% fat-free" as "10% fat" to compare fairly.',
          isCorrect: true,
          coachTip: "Great move! Translating both claims into the same frame exposes the illusion."
        },
        {
          id: "c1-k2",
          text: "Check the plain nutrition facts table instead of the front-of-box slogan.",
          isCorrect: true,
          coachTip: "Exactly right! Raw numbers cut straight through marketing spin."
        },
        {
          id: "c1-k3",
          text: "Trust the pricier bar because green packaging usually means healthier food.",
          isCorrect: false,
          coachTip: "Watch out! Package color and price are System 1 cues, not nutrition facts."
        }
      ],
      successSummary: "Framing neutralised! Both bars have 10% fat\u2014flipping the wording revealed that Brand A was charging double for a brighter slogan.",
      realWorldTakeaway: 'Whenever an ad brags "90% X-free" or "4 out of 5 agree," flip the number in your head to see the hidden side.'
    },
    // CASE 2 — Consumer / Sunk Cost + Tool: Cost-Benefit Sheet
    {
      id: "case-2-concert",
      caseNumber: 2,
      code: "CASE 02 \u2022 CONSUMER",
      title: "The $80 Rain-Soaked Concert",
      domain: "consumer",
      deadlineSeconds: 0,
      defaultClockOn: false,
      introConcepts: ["sunk_cost", "cost_benefit_sheet"],
      unlockedTool: "cost_benefit_sheet",
      system1Quote: '"I already paid $80 for this ticket! If I stay home, that $80 is totally wasted!"',
      scenarioBrief: "Maya bought a non-refundable $80 outdoor concert ticket last month. Tonight, a freezing rainstorm hits and Maya has a nasty cold. Standing in the mud will make her sicker before Monday's big game, yet she feels forced to go.",
      clues: [
        {
          id: "c2-1",
          label: "Non-Refundable Ticket Receipt",
          detail: "The $80 is already gone whether Maya goes into the rainstorm or stays warm at home.",
          isMisdirection: false,
          analystNote: "Core Evidence! Past spending that cannot be recovered is a classic Sunk Cost."
        },
        {
          id: "c2-2",
          label: "Weather & Health Forecast",
          detail: "42\xB0F pouring rain; Maya has a fever and wants to be healthy for Monday's tournament.",
          isMisdirection: false,
          analystNote: "Core Evidence! Going adds future misery and missed tournament play."
        },
        {
          id: "c2-3",
          label: "Band's Opening Song Rumor",
          detail: "A fan blog guesses the band might play a cover song during soundcheck.",
          isMisdirection: true,
          analystNote: "Red Herring! A minor rumor does not outweigh freezing rain with a fever."
        }
      ],
      correctBias: "sunk_cost",
      checklist: [
        {
          id: "c2-k1",
          text: "Cross out the already-spent $80\u2014it stays spent no matter what you pick.",
          isCorrect: true,
          coachTip: "Yes! Separating past sunk costs from future choices is the #1 cure."
        },
        {
          id: "c2-k2",
          text: "Compare only future outcomes: warm rest tonight vs. freezing rain while sick.",
          isCorrect: true,
          coachTip: "Smart System 2 thinking! Future well-being beats chasing past money."
        },
        {
          id: "c2-k3",
          text: "Go for at least an hour so you get your money's worth.",
          isCorrect: false,
          coachTip: "That is the Sunk Cost trap talking\u2014suffering in the rain will not refund the $80!"
        }
      ],
      toolData: {
        toolId: "cost_benefit_sheet",
        title: "Cost-Benefit Comparison Sheet",
        prompt: "Strip away past sunk costs to compare only what happens from right now forward.",
        beforeLabel: "System 1 View (Includes Sunk Cost)",
        beforeText: 'Stay Home = Lose $80! Go to Concert = "Save" my $80 ticket.',
        afterLabel: "System 2 View (Future-Only Sheet)",
        afterText: "The $80 is already gone in BOTH choices. Stay Home = Cozy rest + healthy for Monday. Go = Freezing rain + worse cold.",
        takeaway: "Once past costs are crossed off, staying home is the clear winner!"
      },
      successSummary: "Sunk Cost disarmed! Using the Cost-Benefit Sheet showed that the $80 is gone either way\u2014staying warm protects Maya's health and Monday's game.",
      realWorldTakeaway: 'When stuck in a bad subscription, boring book, or ruined plan, ask: "Would I choose this today if it were free?"'
    },
    // CASE 3 — Medical / Availability + Deadline Clock
    {
      id: "case-3-headline",
      caseNumber: 3,
      code: "CASE 03 \u2022 MEDICAL",
      title: "The Viral Clinic Headline",
      domain: "medical",
      deadlineSeconds: 95,
      defaultClockOn: true,
      introConcepts: ["availability", "deadline_clock"],
      system1Quote: '"I just saw a scary viral video about a bad side effect\u2014it must happen all the time!"',
      scenarioBrief: "Flu season is peaking at school. A dramatic social-media clip went viral showing 1 person who had a rare allergic reaction to a flu shot. Now dozens of families are cancelling appointments, even though clinic nurses are busy and need a clear audit fast.",
      clues: [
        {
          id: "c3-1",
          label: "Viral Video Replay Count",
          detail: "Shared 400,000 times with dramatic music, making the story instantly jump to mind.",
          isMisdirection: false,
          analystNote: "Core Evidence! High emotional vividness tricks System 1 into overestimating risk."
        },
        {
          id: "c3-2",
          label: "Health Department Safety Log",
          detail: "250,000 flu shots given this year: 1 severe reaction (0.0004%) vs. 1,800 hospitalized from untreated flu.",
          isMisdirection: false,
          analystNote: "Core Evidence! Real numbers show untreated flu is thousands of times riskier."
        },
        {
          id: "c3-3",
          label: "Clinic Waiting Room Posters",
          detail: "The clinic recently repainted its hallway light blue.",
          isMisdirection: true,
          analystNote: "Red Herring! Hallway paint has nothing to do with medical risk perception."
        }
      ],
      correctBias: "availability",
      checklist: [
        {
          id: "c3-k1",
          text: "Separate how vivid a story feels from how often it actually happens.",
          isCorrect: true,
          coachTip: "Yes! Viral clips are memorable precisely because they are rare."
        },
        {
          id: "c3-k2",
          text: "Compare the real total numbers: 1 in 250,000 vs. 1,800 flu hospitalizations.",
          isCorrect: true,
          coachTip: "Excellent! Comparing denominators grounds fear in real probability."
        },
        {
          id: "c3-k3",
          text: "Cancel the shot because if a video got 400,000 views, the danger must be huge.",
          isCorrect: false,
          coachTip: "Watch out! Views measure attention and shock value, not real-world probability."
        }
      ],
      toolData: {
        toolId: "cost_benefit_sheet",
        title: "Risk vs. Benefit Comparison",
        prompt: "Compare the actual odds of getting protected vs. skipping protection.",
        beforeLabel: "System 1 Fear (Viral Clip)",
        beforeText: '"That scary reaction video is all I can picture\u2014it feels like a 50/50 risk!"',
        afterLabel: "System 2 Facts (Full Clinic Data)",
        afterText: "Severe reaction risk: 0.0004% (1 in 250,000). Skipping during peak flu: 1,800 local hospital visits.",
        takeaway: "Comparing real totals turns a scary headline into a clear, calm decision."
      },
      successSummary: "Availability Heuristic spotted! One vivid viral clip made a 1-in-250,000 event feel common, while the real clinic data kept everyone safe.",
      realWorldTakeaway: "News and social feeds show rare, dramatic stories because ordinary safe days do not go viral. Always ask for the total numbers!"
    },
    // CASE 4 — Medical / Representativeness + Tool: Base-Rate Calculator
    {
      id: "case-4-athlete",
      caseNumber: 4,
      code: "CASE 04 \u2022 MEDICAL",
      title: "The Varsity Runner's Cough",
      domain: "medical",
      deadlineSeconds: 95,
      defaultClockOn: true,
      introConcepts: ["representativeness", "base_rate_calc"],
      unlockedTool: "base_rate_calc",
      system1Quote: '"He is a star track runner who looks super fit\u2014no way he has real bronchitis, probably just mild allergies!"',
      scenarioBrief: 'Leo, a varsity distance runner, visits the urgent care clinic with a deep cough, chest tightness, and 10 days of fatigue during a winter respiratory outbreak. A rushed intake note dismisses it as "mild pollen allergies" because Leo looks athletic and healthy.',
      clues: [
        {
          id: "c4-1",
          label: "Winter Clinic Base-Rate Chart",
          detail: "In January, 78% of patients with a 10-day deep cough + fatigue have viral bronchitis; only 4% have pollen allergies.",
          isMisdirection: false,
          analystNote: "Core Evidence! Ignoring the 78% winter base rate because of how Leo looks is a classic bias."
        },
        {
          id: "c4-2",
          label: "Intake Stereotype Note",
          detail: 'Note reads: "Varsity track captain, very athletic build\u2014does not look like a bronchitis patient."',
          isMisdirection: false,
          analystNote: 'Core Evidence! Judging by a "healthy athlete" stereotype instead of symptoms and base rates.'
        },
        {
          id: "c4-3",
          label: "Leo's Running Shoes",
          detail: "Leo arrived wearing bright neon track spikes in his gym bag.",
          isMisdirection: true,
          analystNote: "Red Herring! His gear reinforces the athlete stereotype, not a medical diagnosis."
        }
      ],
      correctBias: "representativeness",
      checklist: [
        {
          id: "c4-k1",
          text: "Check the winter base rate (78% bronchitis vs. 4% pollen allergy) first.",
          isCorrect: true,
          coachTip: "Yes! Starting with base rates prevents stereotypes from hijacking diagnosis."
        },
        {
          id: "c4-k2",
          text: "Evaluate Leo's actual symptoms (10-day deep cough + fatigue) instead of his athletic look.",
          isCorrect: true,
          coachTip: "Spot on! Anyone\u2014even top athletes\u2014can catch winter bronchitis."
        },
        {
          id: "c4-k3",
          text: "Send Leo back to track practice since fit runners rarely get sick.",
          isCorrect: false,
          coachTip: "That is the Representativeness stereotype! Surface appearance cannot override clinical odds."
        }
      ],
      toolData: {
        toolId: "base_rate_calc",
        title: "Base-Rate Calculator",
        prompt: "Visualize 100 winter clinic patients with Leo's exact symptoms (10-day deep cough + fatigue).",
        beforeLabel: "System 1 Stereotype Guess",
        beforeText: '"Fit runner = mild allergies. Bronchitis happens to other people."',
        afterLabel: "System 2 Base-Rate Reality",
        afterText: "78 out of 100 patients with these winter symptoms have bronchitis. Only 4 out of 100 have pollen allergies!",
        takeaway: "Base rates beat stereotypes\u2014Leo gets a proper lung check and recovers fast!",
        baseRatePercent: 78,
        baseRateCaption: "78 of 100 winter patients with these symptoms have bronchitis"
      },
      successSummary: 'Representativeness caught! Checking the Base-Rate Calculator ensured Leo got proper care instead of being brushed off because he "looked too fit."',
      realWorldTakeaway: 'Before judging someone by how well they "fit the picture," always check the real background odds and actual facts.'
    },
    // CASE 5 — Hiring / Anchoring
    {
      id: "case-5-salary",
      caseNumber: 5,
      code: "CASE 05 \u2022 HIRING",
      title: "The Past-Pay Internship Offer",
      domain: "hiring",
      deadlineSeconds: 90,
      defaultClockOn: true,
      introConcepts: [],
      system1Quote: '"She only made $11/hr babysitting last summer, so offering $12/hr for our coding internship seems generous!"',
      scenarioBrief: 'Priya built two award-winning school apps and applied for a summer web-development internship. Standard pay for this role is $20/hr. After seeing "$11/hr babysitting" on her old job form, the hiring manager proposes $12/hr.',
      clues: [
        {
          id: "c5-1",
          label: "Old Job Pay Stub ($11/hr)",
          detail: "Unrelated babysitting pay from age 14 was listed at the top of the application form.",
          isMisdirection: false,
          analystNote: "Core Evidence! The unrelated $11/hr number anchored the manager's offer way too low."
        },
        {
          id: "c5-2",
          label: "Company Role Pay Band",
          detail: "Every other summer web-development intern in the department earns $19\u2013$21/hr.",
          isMisdirection: false,
          analystNote: "Core Evidence! Fair market value for the actual role is $20/hr."
        },
        {
          id: "c5-3",
          label: "Resume Font Choice",
          detail: "Priya formatted her resume cleanly in dark navy headings.",
          isMisdirection: true,
          analystNote: "Red Herring! Nice design, but unrelated to the pay-anchoring error."
        }
      ],
      correctBias: "anchoring",
      checklist: [
        {
          id: "c5-k1",
          text: "Remove past unrelated pay from the offer formula and use the $20/hr role pay band.",
          isCorrect: true,
          coachTip: "Yes! Pay should match the job's value, not an unrelated past anchor."
        },
        {
          id: "c5-k2",
          text: "Compare Priya's coding portfolio against the standard intern rubric.",
          isCorrect: true,
          coachTip: "Spot on! Objective job benchmarks replace unfair anchors."
        },
        {
          id: "c5-k3",
          text: "Offer $12/hr because it is $1 more than her old babysitting job.",
          isCorrect: false,
          coachTip: "Careful! Comparing to $11/hr keeps the anchor firmly in charge."
        }
      ],
      toolData: {
        toolId: "cost_benefit_sheet",
        title: "Fair Pay Benchmark Sheet",
        prompt: "Strip out unrelated past pay to see the true role benchmark.",
        beforeLabel: "Anchored Offer",
        beforeText: "Old babysitting pay ($11/hr) + $1 bump = $12/hr (40% below teammates!).",
        afterLabel: "Market Benchmark Offer",
        afterText: "Web Dev Intern Band = $20/hr. Fair pay keeps top talent and avoids bias.",
        takeaway: "Always anchor offers to the value of the work\u2014never to an unrelated past number!"
      },
      successSummary: "Salary Anchoring disarmed! Many states even ban asking for past salary for this exact reason\u2014Priya receives a fair $20/hr offer.",
      realWorldTakeaway: "In negotiations (allowance, freelance work, or future jobs), research the real market rate first so lowball numbers do not anchor you."
    },
    // CASE 6 — Hiring / Representativeness + Tool: Blind-Review Filter
    {
      id: "case-6-robotics",
      caseNumber: 6,
      code: "CASE 06 \u2022 HIRING",
      title: "The Sharp Blazer vs. Real Bots",
      domain: "hiring",
      deadlineSeconds: 90,
      defaultClockOn: true,
      introConcepts: ["blind_review_filter"],
      unlockedTool: "blind_review_filter",
      system1Quote: '"Candidate A wore a sharp blazer and sounded just like a tech CEO\u2014they must be the best robotics captain!"',
      scenarioBrief: "The school robotics club is picking its Lead Engineer. Candidate A gave a charismatic speech in a tailored blazer, while Candidate B spoke quietly in a hoodie. Use your new Blind-Review Filter to audit who actually delivers.",
      clues: [
        {
          id: "c6-1",
          label: "First-Impression Scorecard",
          detail: 'Judge wrote: "Candidate A looks like a born leader\u2014reminds me of founders on TV!"',
          isMisdirection: false,
          analystNote: 'Core Evidence! Matching a TV "leader stereotype" is the Representativeness trap.'
        },
        {
          id: "c6-2",
          label: "Lab Build & Test Logs",
          detail: "Candidate A: 0 finished bots, 2 missed deadlines. Candidate B: 3 working bots, 98% code test pass rate.",
          isMisdirection: false,
          analystNote: "Core Evidence! Objective engineering logs tell a completely different story."
        },
        {
          id: "c6-3",
          label: "Club T-Shirt Color",
          detail: "This year's robotics club shirts are teal with gold gears.",
          isMisdirection: true,
          analystNote: "Red Herring! Fun club merch, zero relevance to engineering skill."
        }
      ],
      correctBias: "representativeness",
      checklist: [
        {
          id: "c6-k1",
          text: "Turn on Blind Review to hide outfits and charisma while scoring actual build logs.",
          isCorrect: true,
          coachTip: 'Yes! Blind review stops "looks the part" stereotypes from overriding skill.'
        },
        {
          id: "c6-k2",
          text: "Weight verified test results (3 working bots, 98% pass rate) over interview polish.",
          isCorrect: true,
          coachTip: "Great System 2 calibration! Past performance predicts engineering success."
        },
        {
          id: "c6-k3",
          text: "Pick Candidate A because looking confident guarantees technical skill.",
          isCorrect: false,
          coachTip: "Watch out! Confident style does not equal engineering reliability."
        }
      ],
      toolData: {
        toolId: "blind_review_filter",
        title: "Blind-Review Filter",
        prompt: "Redact surface traits (outfits, speaking style) to compare pure engineering evidence.",
        beforeLabel: "Unfiltered View (Stereotype Active)",
        beforeText: "Candidate A: Sharp blazer, charismatic pitch! Candidate B: Quiet, plain hoodie.",
        afterLabel: "Blind-Filtered View (Work Only)",
        afterText: "Applicant #1: 0 completed bots, 2 missed deadlines. Applicant #2: 3 working bots, 98% test pass rate.",
        takeaway: "With surface stereotypes hidden, Applicant #2 (Candidate B) is the undeniable choice!"
      },
      successSummary: "Representativeness disarmed! The Blind-Review Filter revealed that Candidate B's actual engineering work towered over Candidate A's flashy pitch.",
      realWorldTakeaway: "When picking teammates or judging ideas, cover up who said it or how fancy they look\u2014judge the work itself!"
    },
    // CASE 7 — Hiring / Availability (Final Master Audit)
    {
      id: "case-7-tutor",
      caseNumber: 7,
      code: "CASE 07 \u2022 FINAL AUDIT",
      title: "The Memorable Flashcard Flop",
      domain: "hiring",
      deadlineSeconds: 85,
      defaultClockOn: true,
      introConcepts: [],
      system1Quote: '"Last week a 9th-grader forgot their flashcards during tutoring\u2014I cannot risk hiring another 9th-grader!"',
      scenarioBrief: "The tutoring center needs a Math Peer Tutor. Sam, a 9th-grader, has 40 logged tutoring hours and a 4.9/5 student rating. However, last Tuesday a different 9th-grader dramatically spilled coffee on the math flashcards right in front of the coordinator, who now wants to reject Sam.",
      clues: [
        {
          id: "c7-1",
          label: "Last Tuesday's Vivid Mishap",
          detail: "A completely different student spilled coffee on flashcards\u2014it was messy and unforgettable.",
          isMisdirection: false,
          analystNote: "Core Evidence! One fresh, vivid memory is distorting the coordinator's judgment."
        },
        {
          id: "c7-2",
          label: "Tutoring Center Track Record",
          detail: "Out of 50 ninth-grade tutors this year, 48 earned 4.5+ ratings; Sam has 40 flawless hours.",
          isMisdirection: false,
          analystNote: "Core Evidence! Both group data (96% reliable) and Sam's own record are stellar."
        },
        {
          id: "c7-3",
          label: "Tutoring Room Whiteboard Markers",
          detail: "The math room recently switched to low-odor blue markers.",
          isMisdirection: true,
          analystNote: "Red Herring! Totally unrelated to hiring fairness."
        }
      ],
      correctBias: "availability",
      checklist: [
        {
          id: "c7-k1",
          text: "Recognize that one vivid memory from last Tuesday does not represent all 50 tutors.",
          isCorrect: true,
          coachTip: "Master-level System 2 thinking! Recent dramatic events feel bigger than they are."
        },
        {
          id: "c7-k2",
          text: "Use the Base-Rate data (48/50 strong tutors) and Sam's personal 40-hour log.",
          isCorrect: true,
          coachTip: "Yes! Full data and individual evidence beat a single fresh anecdote."
        },
        {
          id: "c7-k3",
          text: "Ban all 9th-grade applicants so the coffee spill never happens again.",
          isCorrect: false,
          coachTip: "Overreacting to one memorable incident is the classic Availability Heuristic!"
        }
      ],
      toolData: {
        toolId: "base_rate_calc",
        title: "Tutor Reliability Base-Rate Grid",
        prompt: "Check how 9th-grade tutors actually perform across the whole school year.",
        beforeLabel: "System 1 Vivid Memory",
        beforeText: '"All I can picture is that coffee-soaked flashcard disaster from Tuesday!"',
        afterLabel: "System 2 Full-Year Data",
        afterText: "48 of 50 (96%) ninth-grade tutors earned 4.5+ ratings\u2014and Sam has 40 top-rated hours!",
        takeaway: "One memorable flop is just 2% of the story. Sam is hired!",
        baseRatePercent: 96,
        baseRateCaption: "96% of 9th-grade tutors (48 of 50) earned top ratings"
      },
      successSummary: "Final Audit Complete! You caught how one vivid, recent mishap hijacked the coordinator's memory, and used full-year data to make a fair hire.",
      realWorldTakeaway: 'Whenever one recent disaster makes you want to say "Never again!", zoom out and check the whole track record.'
    }
  ];

  // src/data/glossary.ts
  var BIAS_LIST = [
    { id: "anchoring", name: "Anchoring", shortTag: "First number pulls you" },
    { id: "framing", name: "Framing", shortTag: "Wording spins the facts" },
    { id: "sunk_cost", name: "Sunk Cost", shortTag: "Chasing past spending" },
    { id: "availability", name: "Availability", shortTag: "Vivid story feels common" },
    { id: "representativeness", name: "Representativeness", shortTag: "Judging by stereotypes" }
  ];
  var CONCEPTS = {
    dual_track: {
      id: "dual_track",
      badge: "CORE RULE",
      track: "system2",
      title: "System 1 vs. System 2 Thinking",
      plainDefinition: "Your brain runs on two tracks! System 1 (warm coral) is fast, automatic gut feeling\u2014great for dodging a flying ball, but easily tricked by shortcuts. System 2 (cool teal) is slow, careful detective thinking that checks the facts.",
      everydayExample: 'Seeing a huge "70% OFF!" sign makes System 1 shout "Buy it now!" System 2 pauses to ask, "Wait\u2014do I actually need this, and is the price really fair?"',
      debiasTip: "Whenever a choice involves money, health, or fairness, switch on System 2 and run your checklist before deciding."
    },
    anchoring: {
      id: "anchoring",
      badge: "SYSTEM 1 SHORTCUT",
      track: "system1",
      title: "Anchoring Heuristic",
      plainDefinition: "Anchoring happens when the very first number you see acts like a heavy ship anchor, pulling your estimate toward it\u2014even if that first number is totally made up or inflated!",
      everydayExample: 'A sneaker tag says "Was $300, Now $160!" Even if the sneakers are really worth $90, the $300 anchor makes $160 feel like a bargain.',
      debiasTip: 'Ignore the first "suggested" or "was" price. Look up independent prices from other stores to set your own fair benchmark.'
    },
    framing: {
      id: "framing",
      badge: "SYSTEM 1 SHORTCUT",
      track: "system1",
      title: "Framing Effect",
      plainDefinition: 'Framing means reacting differently to the exact same facts depending on whether they are dressed up in positive words ("90% success!") or scary negative words ("10% failure!").',
      everydayExample: 'Yogurt labeled "90% Fat-Free" sounds much healthier than "Contains 10% Fat," even though both cups have the exact same nutrition!',
      debiasTip: "Flip the frame! Rewrite the claim in the opposite way (gain \u2194 loss) to see if the deal still looks good."
    },
    sunk_cost: {
      id: "sunk_cost",
      badge: "SYSTEM 1 SHORTCUT",
      track: "system1",
      title: "Sunk Cost Fallacy",
      plainDefinition: 'A "sunk cost" is time, money, or effort you already spent and cannot get back. The trap is sticking with a miserable or bad choice just so you do not feel like you wasted the past.',
      everydayExample: "Keeping on watching a boring 2-hour movie you hate just because you already paid for the ticket\u2014losing both your money AND your free time.",
      debiasTip: 'Ask yourself: "If I had not spent anything yet, would I choose this today?" Base your decision only on future value.'
    },
    availability: {
      id: "availability",
      badge: "SYSTEM 1 SHORTCUT",
      track: "system1",
      title: "Availability Heuristic",
      plainDefinition: "Your brain judges how likely something is by how easily a dramatic memory or viral news story pops into your head\u2014making rare, scary events feel way more common than they really are.",
      everydayExample: "After watching a viral clip about a shark sighting, a swimmer panics at the beach even though getting sunburned or slipping on wet stairs is thousands of times more likely.",
      debiasTip: "Pause when a story feels super vivid or scary. Check real statistics and total numbers instead of one viral headline."
    },
    representativeness: {
      id: "representativeness",
      badge: "SYSTEM 1 SHORTCUT",
      track: "system1",
      title: "Representativeness Heuristic",
      plainDefinition: 'Judging someone or something by how closely they match a mental stereotype or "look the part," while ignoring the real background odds (called base rates) or actual track record.',
      everydayExample: "Assuming a tall student wearing a jersey must be the team captain instead of checking who actually leads practice and knows the plays.",
      debiasTip: "Look past surface appearances and stereotypes. Check actual evidence, skill records, and base rates."
    },
    cost_benefit_sheet: {
      id: "cost_benefit_sheet",
      badge: "ANALYST TOOL UNLOCKED",
      track: "tool",
      title: "Cost-Benefit Comparison Sheet",
      plainDefinition: 'A real-world decision worksheet that separates past "sunk" expenses from future gains and costs\u2014so you only weigh what happens next.',
      everydayExample: "Families and businesses use cost-benefit sheets to decide whether to repair an old bike or buy a reliable replacement.",
      debiasTip: 'Open the "Analyst Tools" tab inside your Case File to strip away sunk costs and compare real future outcomes!'
    },
    base_rate_calc: {
      id: "base_rate_calc",
      badge: "ANALYST TOOL UNLOCKED",
      track: "tool",
      title: "Base-Rate Calculator",
      plainDefinition: 'A probability tool that shows how common something really is across a whole group (the "base rate") before you let one stereotype or headline steer your judgment.',
      everydayExample: "Doctors check how common flu vs. rare conditions are in winter before ordering unusual tests.",
      debiasTip: 'Open the "Analyst Tools" tab inside your Case File to visualize the real 100-person odds grid!'
    },
    blind_review_filter: {
      id: "blind_review_filter",
      badge: "ANALYST TOOL UNLOCKED",
      track: "tool",
      title: "Blind-Review Filter",
      plainDefinition: "A fairness tool used by orchestras, schools, and hiring teams that hides distracting personal traits (outfits, names, or past pay) so everyone is judged strictly on real work.",
      everydayExample: "Symphony orchestras hold auditions behind a curtain so judges hear only the music, not who is playing.",
      debiasTip: 'Open the "Analyst Tools" tab to apply the Blind-Review Filter and compare pure performance data!'
    },
    deadline_clock: {
      id: "deadline_clock",
      badge: "NEW CHALLENGE",
      track: "clock",
      title: "Deadline Pressure Clock",
      plainDefinition: "Real-world decisions often happen under a ticking clock! Time pressure pushes your brain toward fast System 1 shortcuts\u2014your job is to stay calm and still run System 2.",
      everydayExample: `A "Sale ends in 5 minutes!" countdown or a busy doctor's waiting room can rush people into snap judgments.`,
      debiasTip: "Beat the clock for a Speed Calibration bonus\u2014or toggle the Deadline Clock OFF in the top bar anytime for relaxed practice!"
    }
  };
  var ANALYST_RANKS = [
    {
      id: "junior",
      title: "Junior Observer",
      minScore: 0,
      tagline: "Learning to spot fast System 1 shortcuts."
    },
    {
      id: "spotter",
      title: "Bias Spotter",
      minScore: 150,
      tagline: "Catching consumer traps before they hook you."
    },
    {
      id: "auditor",
      title: "System-2 Auditor",
      minScore: 350,
      tagline: "Applying real tools to medical and everyday evidence."
    },
    {
      id: "senior",
      title: "Senior Decision Analyst",
      minScore: 600,
      tagline: "Disarming complex hiring and statistical traps."
    },
    {
      id: "chief",
      title: "Chief Calibration Officer",
      minScore: 850,
      tagline: "Master of calm, fair, evidence-based thinking!"
    }
  ];
  function getRankForScore(score) {
    let current = ANALYST_RANKS[0];
    for (const rank of ANALYST_RANKS) {
      if (score >= rank.minScore) {
        current = rank;
      }
    }
    return current;
  }

  // src/state.ts
  var SAVE_KEY = "cbr_save_v1";
  var HIGH_SCORE_KEY = "cbr_high_score_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    score: 0,
    completedCases: [],
    results: {},
    seenConcepts: [],
    unlockedTools: [],
    clockEnabled: true,
    currentCaseIndex: 0
  };
  var GameState = class {
    screen = "title";
    save = structuredClone(DEFAULT_SAVE);
    highScore = 0;
    // Per-case active workspace state
    currentCaseIndex = 0;
    activeTab = "brief";
    inspectedClues = /* @__PURE__ */ new Set();
    toolActivated = false;
    selectedBias = null;
    checkedItems = /* @__PURE__ */ new Set();
    caseAttempts = 0;
    caseStamped = false;
    lastFeedback = null;
    // Explanation popup queue
    conceptQueue = [];
    activeConceptModal = null;
    // Deadline clock runtime
    timeLeft = 0;
    clockRunning = false;
    clockExpired = false;
    paused = false;
    // Listeners
    listeners = /* @__PURE__ */ new Set();
    unsubscribeAutoSave = null;
    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }
    notify() {
      for (const fn of this.listeners) fn();
    }
    async hydrate() {
      try {
        const raw = await loadState(SAVE_KEY, null);
        const hs = await loadState(HIGH_SCORE_KEY, 0);
        this.highScore = Number.isFinite(hs) ? hs : 0;
        if (raw && typeof raw === "object") {
          this.save = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            score: Number.isFinite(raw.score) ? Number(raw.score) : 0,
            completedCases: Array.isArray(raw.completedCases) ? raw.completedCases.filter((id) => CASES.some((c) => c.id === id)) : [],
            results: raw.results && typeof raw.results === "object" ? raw.results : {},
            seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
            unlockedTools: Array.isArray(raw.unlockedTools) ? raw.unlockedTools : [],
            clockEnabled: typeof raw.clockEnabled === "boolean" ? raw.clockEnabled : true,
            currentCaseIndex: Number.isFinite(raw.currentCaseIndex) ? Math.max(0, Math.min(CASES.length - 1, Number(raw.currentCaseIndex))) : 0
          };
        }
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
      this.currentCaseIndex = this.save.currentCaseIndex;
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          [SAVE_KEY]: this.save,
          [HIGH_SCORE_KEY]: Math.max(this.highScore, this.save.score)
        }),
        { intervalMs: 12e3 }
      );
      this.notify();
    }
    persist() {
      this.save.currentCaseIndex = this.currentCaseIndex;
      this.highScore = Math.max(this.highScore, this.save.score);
      void saveState(SAVE_KEY, this.save);
      void saveState(HIGH_SCORE_KEY, this.highScore);
    }
    async resetProgress() {
      this.save = structuredClone(DEFAULT_SAVE);
      this.currentCaseIndex = 0;
      await deleteState(SAVE_KEY);
      this.startCase(0);
    }
    get currentCase() {
      return CASES[this.currentCaseIndex] ?? CASES[0];
    }
    get maxUnlockedIndex() {
      return Math.min(CASES.length - 1, this.save.completedCases.length);
    }
    get rank() {
      return getRankForScore(this.save.score);
    }
    get calibrationPct() {
      const completed = Object.values(this.save.results).filter((r) => r.completed);
      if (completed.length === 0) return 100;
      const totalAttempts = completed.reduce((sum, r) => sum + Math.max(1, r.attempts), 0);
      return Math.max(40, Math.min(100, Math.round(completed.length / totalAttempts * 100)));
    }
    /** Returns 1..4 on Case 0 tutorial to guide the player step by step, or 0 outside tutorial */
    get tutorialStep() {
      const c = this.currentCase;
      if (!c.isTutorial || this.caseStamped) return 0;
      if (this.inspectedClues.size === 0) return 1;
      if (this.selectedBias !== c.correctBias) return 2;
      const correctIds = c.checklist.filter((i) => i.isCorrect).map((i) => i.id);
      const wrongChecked = c.checklist.some((i) => !i.isCorrect && this.checkedItems.has(i.id));
      const allCorrectChecked = correctIds.every((id) => this.checkedItems.has(id));
      if (!allCorrectChecked || wrongChecked) return 3;
      return 4;
    }
    startShift() {
      this.screen = "playing";
      const nextIncomplete = CASES.findIndex(
        (c) => !this.save.completedCases.includes(c.id)
      );
      const startIdx = nextIncomplete >= 0 ? nextIncomplete : 0;
      this.startCase(startIdx);
    }
    startCase(index) {
      const clamped = Math.max(0, Math.min(CASES.length - 1, index));
      this.currentCaseIndex = clamped;
      this.save.currentCaseIndex = clamped;
      this.screen = "playing";
      const c = this.currentCase;
      this.activeTab = "brief";
      this.inspectedClues.clear();
      this.toolActivated = false;
      this.selectedBias = null;
      this.checkedItems.clear();
      this.caseAttempts = 0;
      this.caseStamped = false;
      this.lastFeedback = null;
      if (c.unlockedTool && !this.save.unlockedTools.includes(c.unlockedTool)) {
        this.save.unlockedTools.push(c.unlockedTool);
      }
      if (c.deadlineSeconds > 0) {
        this.timeLeft = c.deadlineSeconds;
        this.clockExpired = false;
        this.clockRunning = this.save.clockEnabled;
      } else {
        this.timeLeft = 0;
        this.clockExpired = false;
        this.clockRunning = false;
      }
      this.conceptQueue = c.introConcepts.filter(
        (cid) => !this.save.seenConcepts.includes(cid)
      );
      this.openNextConceptInQueue();
      this.persist();
      this.notify();
    }
    openNextConceptInQueue() {
      if (this.conceptQueue.length > 0) {
        const next = this.conceptQueue.shift();
        this.activeConceptModal = next;
        if (!this.save.seenConcepts.includes(next)) {
          this.save.seenConcepts.push(next);
          this.persist();
        }
      } else {
        this.activeConceptModal = null;
      }
      this.notify();
    }
    openConceptHelp(id) {
      this.activeConceptModal = id;
      this.notify();
    }
    dismissConceptModal() {
      if (this.conceptQueue.length > 0) {
        this.openNextConceptInQueue();
      } else {
        this.activeConceptModal = null;
        this.notify();
      }
    }
    setTab(tab) {
      this.activeTab = tab;
      this.notify();
    }
    inspectClue(clueId) {
      const isNew = !this.inspectedClues.has(clueId);
      this.inspectedClues.add(clueId);
      this.notify();
      return isNew;
    }
    toggleToolActivated() {
      this.toolActivated = !this.toolActivated;
      this.notify();
    }
    selectBias(bias) {
      if (this.caseStamped) return;
      this.selectedBias = bias;
      this.lastFeedback = null;
      this.notify();
    }
    toggleChecklistItem(itemId) {
      if (this.caseStamped) return;
      if (this.checkedItems.has(itemId)) {
        this.checkedItems.delete(itemId);
      } else {
        this.checkedItems.add(itemId);
      }
      this.lastFeedback = null;
      this.notify();
    }
    toggleDeadlineClock() {
      this.save.clockEnabled = !this.save.clockEnabled;
      const c = this.currentCase;
      if (c.deadlineSeconds > 0 && !this.caseStamped) {
        this.clockRunning = this.save.clockEnabled && !this.clockExpired;
        if (this.save.clockEnabled && this.timeLeft <= 0) {
          this.timeLeft = c.deadlineSeconds;
          this.clockExpired = false;
          this.clockRunning = true;
        }
      }
      this.persist();
      this.notify();
      return this.save.clockEnabled;
    }
    /** Step clock deterministically. Returns true if a low-time warning tick occurred. */
    tick(dt) {
      if (this.screen !== "playing" || this.paused || this.caseStamped || this.activeConceptModal !== null || !this.clockRunning || !this.save.clockEnabled || this.currentCase.deadlineSeconds <= 0) {
        return false;
      }
      const prevSec = Math.ceil(this.timeLeft);
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const nextSec = Math.ceil(this.timeLeft);
      if (this.timeLeft <= 0 && !this.clockExpired) {
        this.clockExpired = true;
        this.clockRunning = false;
        this.notify();
        return true;
      }
      if (nextSec !== prevSec) {
        this.notify();
        return nextSec <= 15 && nextSec > 0;
      }
      return false;
    }
    submitAudit() {
      const c = this.currentCase;
      this.caseAttempts += 1;
      const coachHints = [];
      const biasCorrect = this.selectedBias === c.correctBias;
      if (!this.selectedBias) {
        coachHints.push("First, tap a heuristic on the Bias Radar to spot which System 1 shortcut is active.");
      } else if (!biasCorrect) {
        coachHints.push(
          'Not quite that shortcut\u2014re-read the System 1 quote and clues! Tap the "?" icons on the radar if you want a quick hint.'
        );
      }
      const requiredIds = c.checklist.filter((i) => i.isCorrect).map((i) => i.id);
      const wrongCheckedItems = c.checklist.filter(
        (i) => !i.isCorrect && this.checkedItems.has(i.id)
      );
      const missingRequired = requiredIds.filter((id) => !this.checkedItems.has(id));
      if (wrongCheckedItems.length > 0) {
        coachHints.push(wrongCheckedItems[0].coachTip);
      } else if (missingRequired.length > 0) {
        coachHints.push(
          `Check off all ${requiredIds.length} System 2 debiasing steps before stamping!`
        );
      }
      if (!biasCorrect || wrongCheckedItems.length > 0 || missingRequired.length > 0) {
        const feedback2 = {
          ok: false,
          headline: "System 1 Still Sneaking In!",
          body: "Good analysts double-check their work. Review the coaching tip below and adjust your audit:",
          coachHints,
          scoreEarned: 0
        };
        this.lastFeedback = feedback2;
        this.notify();
        return feedback2;
      }
      this.caseStamped = true;
      this.clockRunning = false;
      const prevRank = this.rank;
      const alreadyCompleted = this.save.completedCases.includes(c.id);
      const basePoints = c.isTutorial ? 100 : 120;
      const firstTryBonus = this.caseAttempts === 1 ? 30 : 10;
      const speedBonus = c.deadlineSeconds > 0 && this.save.clockEnabled && !this.clockExpired ? Math.round(this.timeLeft / c.deadlineSeconds * 25) : 0;
      const scoreEarned = alreadyCompleted ? 0 : basePoints + firstTryBonus + speedBonus;
      if (!alreadyCompleted) {
        this.save.score += scoreEarned;
        this.save.completedCases.push(c.id);
      }
      this.save.results[c.id] = {
        caseId: c.id,
        completed: true,
        firstTryPerfect: this.caseAttempts === 1,
        attempts: this.caseAttempts,
        scoreEarned: alreadyCompleted ? this.save.results[c.id]?.scoreEarned ?? 0 : scoreEarned,
        timeRemaining: Math.round(this.timeLeft)
      };
      const newRank = this.rank;
      const rankUpTitle = newRank.id !== prevRank.id ? newRank.title : void 0;
      const nextCaseUnlocked = !alreadyCompleted && this.currentCaseIndex + 1 < CASES.length;
      const allComplete = this.save.completedCases.length >= CASES.length;
      const feedback = {
        ok: true,
        headline: "DEBIASED \u2022 AUDIT APPROVED!",
        body: c.successSummary,
        coachHints: [c.realWorldTakeaway],
        scoreEarned,
        rankUpTitle,
        nextCaseUnlocked,
        allComplete
      };
      this.lastFeedback = feedback;
      this.persist();
      this.notify();
      return feedback;
    }
    finishShift() {
      this.screen = "gameover";
      this.persist();
      this.notify();
    }
    hasToolUnlocked(toolId) {
      return this.save.unlockedTools.includes(toolId) || this.currentCase.unlockedTool === toolId || this.currentCase.toolData?.toolId === toolId;
    }
    dispose() {
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
      }
    }
  };

  // src/ui/DeskUI.ts
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function formatClock(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, "0")}`;
  }
  var DeskUI = class {
    root;
    state;
    audio;
    canvas;
    showQueueDrawer = false;
    showGlossaryModal = false;
    lastStampAnimKey = "";
    isCoarsePointer = false;
    constructor(root, state, audio, canvas) {
      this.root = root;
      this.state = state;
      this.audio = audio;
      this.canvas = canvas;
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.state.subscribe(() => this.render());
      this.root.addEventListener("click", (e) => this.handleClick(e));
      this.render();
    }
    handleClick(e) {
      const target = e.target?.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      if (!action) return;
      void this.audio.unlockAndStartBgm();
      switch (action) {
        case "start-shift": {
          this.audio.playSfx("paper_rustle");
          this.canvas.triggerRadarPing(0.5, 0.5, "#1CA3A3");
          this.state.startShift();
          break;
        }
        case "reset-progress": {
          this.audio.playSfx("paper_rustle");
          this.showQueueDrawer = false;
          void this.state.resetProgress();
          break;
        }
        case "toggle-mute": {
          this.audio.toggleMute();
          this.render();
          break;
        }
        case "toggle-clock": {
          this.audio.playSfx("check_tick");
          this.state.toggleDeadlineClock();
          break;
        }
        case "toggle-queue": {
          this.audio.playSfx("paper_rustle");
          this.showQueueDrawer = !this.showQueueDrawer;
          this.showGlossaryModal = false;
          this.render();
          break;
        }
        case "close-queue": {
          this.showQueueDrawer = false;
          this.render();
          break;
        }
        case "open-case": {
          const idx = Number(target.dataset.index);
          if (Number.isFinite(idx) && idx <= this.state.maxUnlockedIndex) {
            this.audio.playSfx("paper_rustle");
            this.showQueueDrawer = false;
            this.state.startCase(idx);
          }
          break;
        }
        case "open-glossary": {
          this.audio.playSfx("paper_rustle");
          this.showGlossaryModal = true;
          this.showQueueDrawer = false;
          this.render();
          break;
        }
        case "close-glossary": {
          this.showGlossaryModal = false;
          this.render();
          break;
        }
        case "set-tab": {
          const tab = target.dataset.tab;
          if (tab) {
            this.audio.playSfx("paper_rustle");
            this.state.setTab(tab);
          }
          break;
        }
        case "inspect-clue": {
          const clueId = target.dataset.clueId;
          if (clueId) {
            const isNew = this.state.inspectClue(clueId);
            this.audio.playSfx(isNew ? "radar_ping" : "check_tick", {
              rate: isNew ? 1.08 : 1
            });
            if (isNew) {
              this.canvas.triggerRadarPing(0.32, 0.52, "#F4A259");
            }
          }
          break;
        }
        case "toggle-tool": {
          this.audio.playSfx("radar_ping", { rate: 1.15 });
          this.canvas.triggerRadarPing(0.34, 0.56, "#1CA3A3");
          this.state.toggleToolActivated();
          break;
        }
        case "select-bias": {
          const bias = target.dataset.bias;
          if (bias) {
            this.audio.playSfx("radar_ping");
            this.canvas.triggerRadarPing(0.72, 0.36, "#F26A4F");
            this.state.selectBias(bias);
          }
          break;
        }
        case "peek-concept": {
          e.stopPropagation();
          const cid = target.dataset.concept;
          if (cid && CONCEPTS[cid]) {
            this.audio.playSfx("paper_rustle");
            this.state.openConceptHelp(cid);
          }
          break;
        }
        case "dismiss-concept": {
          this.audio.playSfx("check_tick");
          this.state.dismissConceptModal();
          break;
        }
        case "toggle-check": {
          const itemId = target.dataset.itemId;
          if (itemId) {
            this.audio.playSfx("check_tick");
            this.state.toggleChecklistItem(itemId);
          }
          break;
        }
        case "slam-stamp": {
          if (this.state.caseStamped) return;
          const result = this.state.submitAudit();
          if (result.ok) {
            this.lastStampAnimKey = `${this.state.currentCase.id}-${Date.now()}`;
            this.audio.playSfx("stamp_thud");
            if (result.rankUpTitle || result.nextCaseUnlocked || result.allComplete) {
              setTimeout(() => this.audio.playSfx("unlock_chime"), 240);
            }
            this.canvas.triggerStampBurst(0.42, 0.45, true);
            navigator.vibrate?.(25);
          } else {
            this.audio.playSfx("error_buzz");
            this.canvas.triggerStampBurst(0.72, 0.72, false);
            navigator.vibrate?.(12);
          }
          this.render();
          break;
        }
        case "next-case": {
          this.audio.playSfx("paper_rustle");
          if (this.state.currentCaseIndex + 1 < CASES.length) {
            this.state.startCase(this.state.currentCaseIndex + 1);
          } else {
            this.audio.playSfx("unlock_chime");
            this.state.finishShift();
          }
          break;
        }
        case "finish-shift": {
          this.audio.playSfx("unlock_chime");
          this.state.finishShift();
          break;
        }
        case "return-desk": {
          this.audio.playSfx("paper_rustle");
          this.state.startCase(0);
          break;
        }
      }
    }
    render() {
      if (this.state.screen === "title") {
        this.root.innerHTML = this.renderTitleScreen();
        return;
      }
      if (this.state.screen === "gameover") {
        this.root.innerHTML = this.renderShiftCompleteScreen();
        return;
      }
      this.root.innerHTML = `
      <div class="desk-shell">
        ${this.renderHud()}
        ${this.renderTutorialBar()}
        <main class="desk-workspace">
          ${this.renderCaseFolder()}
          ${this.renderRadarPanel()}
        </main>
      </div>
      ${this.showQueueDrawer ? this.renderQueueDrawer() : ""}
      ${this.showGlossaryModal ? this.renderGlossaryModal() : ""}
      ${this.state.activeConceptModal ? this.renderConceptModal(this.state.activeConceptModal) : ""}
    `;
      if (this.state.lastFeedback) {
        const rp = this.root.querySelector(".radar-panel");
        if (rp) {
          rp.scrollTop = rp.scrollHeight;
        }
      }
    }
    renderTitleScreen() {
      const hasProgress = this.state.save.completedCases.length > 0;
      const ctaLabel = hasProgress ? `Continue Shift (${this.state.save.completedCases.length}/${CASES.length})` : "Start Analyst Shift";
      const actionWord = this.isCoarsePointer ? "Tap" : "Click";
      return `
      <div class="overlay-screen">
        <div class="title-card">
          <div class="dual-pill-row">
            <span class="pill pill-s1">SYSTEM 1 \u2022 FAST INTUITION</span>
            <span class="pill-vs">\u21C4</span>
            <span class="pill pill-s2">SYSTEM 2 \u2022 SLOW DELIBERATION</span>
          </div>
          <div class="title-emblem-wrap">
            <img class="title-emblem" src="assets/sprites/radar_emblem.png" alt="Cognitive Bias Radar Emblem" />
          </div>
          <h1 class="title-heading">COGNITIVE BIAS RADAR</h1>
          <p class="title-sub">
            Step up to the Evidence Desk! Spot sneaky mental shortcuts across everyday shopping, medical, and hiring cases\u2014then run your System 2 checklist and slam the official approval stamp.
          </p>
          <div class="title-actions">
            <button class="btn-primary btn-lg" data-action="start-shift">${escapeHtml(ctaLabel)}</button>
            ${hasProgress ? `<button class="btn-ghost" data-action="reset-progress">Start Fresh</button>` : ""}
          </div>
          <p class="title-hint">${actionWord} Start to open Case 00 (Guided Tutorial) \u2022 Sound on after start</p>
        </div>
      </div>
    `;
    }
    renderShiftCompleteScreen() {
      const rank = this.state.rank;
      const cal = this.state.calibrationPct;
      const completed = this.state.save.completedCases.length;
      return `
      <div class="overlay-screen">
        <div class="title-card complete-card">
          <span class="pill pill-s2">AUDIT SHIFT COMPLETE</span>
          <div class="title-emblem-wrap">
            <img class="title-emblem badge-emblem" src="assets/sprites/analyst_badge.png" alt="Analyst Credential Badge" />
          </div>
          <h1 class="title-heading">${escapeHtml(rank.title)}</h1>
          <p class="title-sub">${escapeHtml(rank.tagline)}</p>
          <div class="summary-stats">
            <div class="stat-box">
              <span class="stat-label">TOTAL SCORE</span>
              <span class="stat-val">${this.state.save.score}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">CALIBRATION</span>
              <span class="stat-val">${cal}%</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">CASES AUDITED</span>
              <span class="stat-val">${completed}/${CASES.length}</span>
            </div>
          </div>
          <div class="title-actions">
            <button class="btn-primary btn-lg" data-action="return-desk">Replay Cases</button>
            <button class="btn-ghost" data-action="reset-progress">New Analyst Career</button>
          </div>
        </div>
      </div>
    `;
    }
    renderHud() {
      const c = this.state.currentCase;
      const rank = this.state.rank;
      const cal = this.state.calibrationPct;
      const completed = this.state.save.completedCases.length;
      const muted = this.audio.isMuted();
      let clockLabel = "RELAXED";
      let clockClass = "hud-clock-off";
      if (c.deadlineSeconds > 0 && this.state.save.clockEnabled) {
        clockLabel = this.state.clockExpired ? "OVERTIME" : formatClock(this.state.timeLeft);
        clockClass = this.state.clockExpired || this.state.timeLeft <= 15 ? "hud-clock-warn" : "hud-clock-on";
      } else if (c.deadlineSeconds === 0) {
        clockLabel = this.state.save.clockEnabled ? "TUTORIAL" : "CLOCK OFF";
      }
      return `
      <header class="hud-bar">
        <div class="hud-group hud-brand">
          <img class="hud-badge-img" src="assets/sprites/analyst_badge.png" alt="Rank Badge" />
          <div class="hud-rank-text">
            <span class="hud-rank-title">${escapeHtml(rank.title)}</span>
            <span class="hud-rank-sub">SCORE ${this.state.save.score} \u2022 CAL ${cal}%</span>
          </div>
        </div>

        <div class="hud-group hud-controls">
          <button class="hud-pill hud-queue-btn" data-action="toggle-queue" title="Open Audit Queue">
            <span class="hud-pill-k">QUEUE</span>
            <span class="hud-pill-v">${completed}/${CASES.length} \u25BE</span>
          </button>

          <button class="hud-pill ${clockClass}" data-action="toggle-clock" title="Toggle Deadline Pressure Clock">
            <span class="hud-pill-k">CLOCK</span>
            <span class="hud-pill-v mono">${clockLabel}</span>
          </button>

          <button class="hud-icon-btn" data-action="open-glossary" title="Bias & Tool Glossary" aria-label="Glossary">?</button>
          <button class="hud-icon-btn" data-action="toggle-mute" title="${muted ? "Unmute Audio" : "Mute Audio"}" aria-label="Toggle Audio">${muted ? "\u{1F507}" : "\u{1F50A}"}</button>
        </div>
      </header>
    `;
    }
    renderTutorialBar() {
      const step = this.state.tutorialStep;
      if (step === 0) return "";
      const steps = [
        { n: 1, label: "Inspect Evidence Clues" },
        { n: 2, label: "Spot Bias on Radar" },
        { n: 3, label: "Check System 2 Steps" },
        { n: 4, label: "Slam Approval Stamp!" }
      ];
      const hints = {
        1: 'Step 1: Open the "Evidence Clues" tab and tap a clue card to inspect it!',
        2: 'Step 2: On the Bias Radar (right), select "Anchoring" \u2014 the inflated $999 tag!',
        3: "Step 3: Check off the 2 smart System 2 steps (skip the rushed System 1 trap!).",
        4: "Step 4: Ready! Click the official Approval Stamp to certify your first case!"
      };
      return `
      <div class="tutorial-banner">
        <div class="tutorial-steps">
          ${steps.map(
        (s) => `
            <span class="tut-chip ${s.n < step ? "done" : s.n === step ? "active" : ""}">
              ${s.n < step ? "\u2713" : s.n}. ${s.label}
            </span>`
      ).join("")}
        </div>
        <div class="tutorial-hint">${escapeHtml(hints[step] ?? "")}</div>
      </div>
    `;
    }
    renderCaseFolder() {
      const c = this.state.currentCase;
      const tab = this.state.activeTab;
      const inspectedCount = this.state.inspectedClues.size;
      const totalClues = c.clues.length;
      const hasTool = Boolean(c.toolData);
      const tutStep = this.state.tutorialStep;
      const domainMeta = {
        consumer: { label: "CONSUMER", cls: "dom-consumer" },
        medical: { label: "MEDICAL", cls: "dom-medical" },
        hiring: { label: "HIRING", cls: "dom-hiring" }
      };
      const dom = domainMeta[c.domain] ?? domainMeta.consumer;
      return `
      <section class="folder-panel">
        <div class="folder-tabs" role="tablist">
          <button class="folder-tab ${tab === "brief" ? "active" : ""}" data-action="set-tab" data-tab="brief">
            1. Brief
          </button>
          <button class="folder-tab ${tab === "clues" ? "active" : ""} ${tutStep === 1 && tab !== "clues" ? "pulse-guide" : ""}" data-action="set-tab" data-tab="clues">
            2. Clues (${inspectedCount}/${totalClues})
          </button>
          ${hasTool ? `<button class="folder-tab tab-tool ${tab === "tools" ? "active" : ""}" data-action="set-tab" data-tab="tools">
                  3. Analyst Tool \u2605
                </button>` : ""}
        </div>

        <div class="folder-body">
          ${this.state.caseStamped ? `<div class="stamp-ink-mark" data-anim="${escapeHtml(this.lastStampAnimKey)}">
                  <div class="stamp-ink-inner">
                    <span class="stamp-ink-top">SYSTEM 2 VERIFIED</span>
                    <span class="stamp-ink-main">DEBIASED</span>
                    <span class="stamp-ink-bot">APPROVED</span>
                  </div>
                </div>` : ""}

          <div class="case-header">
            <div class="case-meta-row">
              <span class="case-code mono">${escapeHtml(c.code)}</span>
              <span class="domain-tag ${dom.cls}">${dom.label}</span>
            </div>
            <h2 class="case-title">${escapeHtml(c.title)}</h2>
          </div>

          ${tab === "brief" ? this.renderBriefTab() : tab === "clues" ? this.renderCluesTab() : this.renderToolsTab()}
        </div>
      </section>
    `;
    }
    renderBriefTab() {
      const c = this.state.currentCase;
      const tutStep = this.state.tutorialStep;
      return `
      <div class="tab-content">
        <div class="s1-quote-box">
          <div class="track-label s1-label">\u26A1 SYSTEM 1 GUT REACTION</div>
          <p class="s1-quote">${escapeHtml(c.system1Quote)}</p>
        </div>

        <div class="brief-copy">
          <div class="track-label s2-label">\u{1F4CB} SCENARIO BRIEF</div>
          <p>${escapeHtml(c.scenarioBrief)}</p>
        </div>

        <div class="brief-footer">
          <button class="btn-secondary ${tutStep === 1 ? "pulse-guide" : ""}" data-action="set-tab" data-tab="clues">
            Inspect Evidence Clues (${this.state.inspectedClues.size}/${c.clues.length}) \u2192
          </button>
          ${c.toolData ? `<button class="btn-tool-cta" data-action="set-tab" data-tab="tools">Open ${escapeHtml(c.toolData.title)}</button>` : ""}
        </div>
      </div>
    `;
    }
    renderCluesTab() {
      const c = this.state.currentCase;
      const tutStep = this.state.tutorialStep;
      return `
      <div class="tab-content">
        <p class="tab-intro">
          Tap each evidence card to inspect it. Watch out for <strong>Red Herrings</strong> (distracting details that do not cause the bias)!
        </p>
        <div class="clue-list">
          ${c.clues.map((clue, i) => {
        const inspected = this.state.inspectedClues.has(clue.id);
        const badge = inspected ? clue.isMisdirection ? '<span class="clue-badge badge-herring">RED HERRING</span>' : '<span class="clue-badge badge-core">CORE EVIDENCE</span>' : '<span class="clue-badge badge-unseen">TAP TO INSPECT</span>';
        return `
                <button class="clue-card ${inspected ? clue.isMisdirection ? "is-herring" : "is-core" : ""} ${tutStep === 1 && i === 0 ? "pulse-guide" : ""}"
                  data-action="inspect-clue" data-clue-id="${escapeHtml(clue.id)}">
                  <div class="clue-top">
                    <span class="clue-name">${escapeHtml(clue.label)}</span>
                    ${badge}
                  </div>
                  <p class="clue-detail">${escapeHtml(clue.detail)}</p>
                  ${inspected ? `<div class="clue-note"><strong>Analyst Note:</strong> ${escapeHtml(clue.analystNote)}</div>` : ""}
                </button>
              `;
      }).join("")}
        </div>
      </div>
    `;
    }
    renderToolsTab() {
      const tool = this.state.currentCase.toolData;
      if (!tool) return '<div class="tab-content"><p>No extra tool needed on this case.</p></div>';
      const active = this.state.toolActivated;
      let baseRateHtml = "";
      if (active && typeof tool.baseRatePercent === "number") {
        const pct = Math.max(0, Math.min(100, Math.round(tool.baseRatePercent)));
        const dots = Array.from(
          { length: 100 },
          (_, i) => `<span class="br-dot ${i < pct ? "br-hit" : ""}"></span>`
        ).join("");
        baseRateHtml = `
        <div class="base-rate-box">
          <div class="br-grid">${dots}</div>
          <div class="br-caption">${escapeHtml(tool.baseRateCaption ?? `${pct}% base rate`)}</div>
        </div>
      `;
      }
      return `
      <div class="tab-content">
        <div class="tool-card">
          <div class="tool-head">
            <span class="track-label s2-label">\u{1F9F0} REAL-WORLD ANALYST TOOL</span>
            <h3 class="tool-title">${escapeHtml(tool.title)}</h3>
            <p class="tool-prompt">${escapeHtml(tool.prompt)}</p>
          </div>

          <button class="btn-tool-toggle ${active ? "is-on" : ""}" data-action="toggle-tool">
            ${active ? "\u2713 System 2 Filter Active (Tap to Compare)" : "\u25B6 Run " + escapeHtml(tool.title)}
          </button>

          <div class="tool-compare ${active ? "show-after" : "show-before"}">
            <div class="tool-pane pane-before">
              <div class="pane-tag s1-label">${escapeHtml(tool.beforeLabel)}</div>
              <p>${escapeHtml(tool.beforeText)}</p>
            </div>
            ${active ? `
              <div class="tool-pane pane-after">
                <div class="pane-tag s2-label">${escapeHtml(tool.afterLabel)}</div>
                <p>${escapeHtml(tool.afterText)}</p>
                ${baseRateHtml}
                <div class="tool-takeaway">\u{1F4A1} ${escapeHtml(tool.takeaway)}</div>
              </div>` : ""}
          </div>
        </div>
      </div>
    `;
    }
    renderRadarPanel() {
      const c = this.state.currentCase;
      const tutStep = this.state.tutorialStep;
      const feedback = this.state.lastFeedback;
      const readyToStamp = Boolean(this.state.selectedBias) && this.state.checkedItems.size > 0 && !this.state.caseStamped;
      return `
      <section class="radar-panel">
        <!-- SYSTEM 1 BIAS RADAR -->
        <div class="panel-card radar-card">
          <div class="panel-card-head">
            <img class="mini-radar-icon ${this.state.selectedBias ? "locked" : ""}" src="assets/sprites/radar_emblem.png" alt="Radar" />
            <div>
              <div class="track-label s1-label">STEP A \u2022 SYSTEM 1 BIAS RADAR</div>
              <div class="panel-card-sub">Which mental shortcut is steering System 1?</div>
            </div>
          </div>

          <div class="bias-grid">
            ${BIAS_LIST.map((b) => {
        const selected = this.state.selectedBias === b.id;
        const guidePulse = tutStep === 2 && b.id === c.correctBias;
        return `
                <div class="bias-btn-wrap ${selected ? "selected" : ""} ${guidePulse ? "pulse-guide" : ""}">
                  <button class="bias-btn" data-action="select-bias" data-bias="${b.id}" ${this.state.caseStamped ? "disabled" : ""}>
                    <span class="bias-name">${escapeHtml(b.name)}</span>
                    <span class="bias-tag">${escapeHtml(b.shortTag)}</span>
                  </button>
                  <button class="bias-peek" data-action="peek-concept" data-concept="${b.id}" title="Explain ${escapeHtml(b.name)}" aria-label="Explain ${escapeHtml(b.name)}">?</button>
                </div>
              `;
      }).join("")}
          </div>
        </div>

        <!-- SYSTEM 2 DEBIASING CHECKLIST -->
        <div class="panel-card checklist-card">
          <div class="panel-card-head compact-head">
            <div>
              <div class="track-label s2-label">STEP B \u2022 SYSTEM 2 DEBIASING CHECKLIST</div>
              <div class="panel-card-sub">Check the smart System 2 steps (skip any System 1 traps):</div>
            </div>
          </div>

          <div class="checklist-list">
            ${c.checklist.map((item) => {
        const checked = this.state.checkedItems.has(item.id);
        const guidePulse = tutStep === 3 && item.isCorrect && !checked;
        return `
                  <button class="check-row ${checked ? "checked" : ""} ${guidePulse ? "pulse-guide" : ""}"
                    data-action="toggle-check" data-item-id="${escapeHtml(item.id)}" ${this.state.caseStamped ? "disabled" : ""}>
                    <span class="check-box">${checked ? "\u2713" : ""}</span>
                    <span class="check-text">${escapeHtml(item.text)}</span>
                  </button>
                `;
      }).join("")}
          </div>
        </div>

        <!-- FEEDBACK / STAMP DOCK -->
        ${feedback ? this.renderFeedbackCard() : `
          <div class="stamp-dock">
            <button class="stamp-btn ${readyToStamp ? "ready" : ""} ${tutStep === 4 ? "pulse-guide" : ""}"
              data-action="slam-stamp" ${this.state.caseStamped ? "disabled" : ""}>
              <img class="stamp-sprite" src="assets/sprites/stamp_approved.png" alt="Approval Stamp" />
              <div class="stamp-btn-copy">
                <span class="stamp-btn-title">SLAM APPROVAL STAMP</span>
                <span class="stamp-btn-sub">Certify System 2 Debiased Audit</span>
              </div>
            </button>
          </div>`}
      </section>
    `;
    }
    renderFeedbackCard() {
      const fb = this.state.lastFeedback;
      if (!fb) return "";
      if (!fb.ok) {
        return `
        <div class="feedback-card fb-coach">
          <div class="fb-head">\u{1F9ED} ${escapeHtml(fb.headline)}</div>
          <p class="fb-body">${escapeHtml(fb.body)}</p>
          <ul class="fb-hints">
            ${fb.coachHints.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
          <button class="stamp-btn ready compact-stamp" data-action="slam-stamp">
            <img class="stamp-sprite sm" src="assets/sprites/stamp_approved.png" alt="Stamp" />
            <span>Try Stamping Again</span>
          </button>
        </div>
      `;
      }
      const hasNext = this.state.currentCaseIndex + 1 < CASES.length;
      return `
      <div class="feedback-card fb-success">
        <div class="fb-top-row">
          <span class="fb-head">\u2713 ${escapeHtml(fb.headline)}</span>
          ${fb.scoreEarned > 0 ? `<span class="fb-pts mono">+${fb.scoreEarned} PTS</span>` : ""}
        </div>
        ${fb.rankUpTitle ? `<div class="rank-up-pill">\u{1F3C5} PROMOTED TO ${escapeHtml(fb.rankUpTitle.toUpperCase())}!</div>` : ""}
        <p class="fb-body">${escapeHtml(fb.body)}</p>
        <div class="fb-takeaway">
          <strong>Real-Life Tip:</strong> ${escapeHtml(fb.coachHints[0] ?? "")}
        </div>
        <div class="fb-actions">
          ${hasNext ? `<button class="btn-primary" data-action="next-case">Next Case File \u2192</button>` : `<button class="btn-primary" data-action="finish-shift">View Final Credentials \u2192</button>`}
        </div>
      </div>
    `;
    }
    renderConceptModal(conceptId) {
      const info = CONCEPTS[conceptId];
      if (!info) return "";
      const remaining = this.state.conceptQueue.length;
      return `
      <div class="modal-backdrop">
        <div class="modal-card track-${info.track}">
          <div class="modal-badge">${escapeHtml(info.badge)}</div>
          <h2 class="modal-title">${escapeHtml(info.title)}</h2>
          <p class="modal-def">${escapeHtml(info.plainDefinition)}</p>
          <div class="modal-box">
            <div class="modal-box-label">EVERYDAY EXAMPLE</div>
            <p>${escapeHtml(info.everydayExample)}</p>
          </div>
          <div class="modal-box tip-box">
            <div class="modal-box-label">SYSTEM 2 SUPERPOWER TIP</div>
            <p>${escapeHtml(info.debiasTip)}</p>
          </div>
          <button class="btn-primary btn-lg modal-cta" data-action="dismiss-concept">
            ${remaining > 0 ? `Next Tip (${remaining} more) \u2192` : "Got It \u2014 Let's Audit!"}
          </button>
        </div>
      </div>
    `;
    }
    renderQueueDrawer() {
      const maxUnlocked = this.state.maxUnlockedIndex;
      return `
      <div class="modal-backdrop" data-action="close-queue">
        <div class="drawer-card" onclick="event.stopPropagation()">
          <div class="drawer-head">
            <h3>Audit Case Queue</h3>
            <button class="hud-icon-btn" data-action="close-queue" aria-label="Close">\u2715</button>
          </div>
          <div class="queue-list">
            ${CASES.map((c, idx) => {
        const done = this.state.save.completedCases.includes(c.id);
        const unlocked = idx <= maxUnlocked;
        const current = idx === this.state.currentCaseIndex;
        return `
                <button class="queue-item ${current ? "current" : ""} ${done ? "done" : ""} ${!unlocked ? "locked" : ""}"
                  data-action="open-case" data-index="${idx}" ${!unlocked ? "disabled" : ""}>
                  <div class="q-left">
                    <span class="q-code mono">${escapeHtml(c.code)}</span>
                    <span class="q-title">${escapeHtml(c.title)}</span>
                  </div>
                  <span class="q-status">${done ? "\u2713 Audited" : unlocked ? "Open" : "\u{1F512} Locked"}</span>
                </button>
              `;
      }).join("")}
          </div>
        </div>
      </div>
    `;
    }
    renderGlossaryModal() {
      const keys = [
        "dual_track",
        "anchoring",
        "framing",
        "sunk_cost",
        "availability",
        "representativeness",
        "cost_benefit_sheet",
        "base_rate_calc",
        "blind_review_filter"
      ];
      return `
      <div class="modal-backdrop" data-action="close-glossary">
        <div class="drawer-card glossary-card" onclick="event.stopPropagation()">
          <div class="drawer-head">
            <h3>Analyst Field Glossary</h3>
            <button class="hud-icon-btn" data-action="close-glossary" aria-label="Close">\u2715</button>
          </div>
          <div class="glossary-list">
            ${keys.map((k) => {
        const c = CONCEPTS[k];
        return `
                  <div class="gloss-entry track-${c.track}">
                    <div class="gloss-title">${escapeHtml(c.title)}</div>
                    <p class="gloss-def">${escapeHtml(c.plainDefinition)}</p>
                  </div>
                `;
      }).join("")}
          </div>
        </div>
      </div>
    `;
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const canvasEl = document.getElementById("desk-canvas");
    const appEl = document.getElementById("app");
    if (!canvasEl || !appEl) {
      throw new Error("Missing #desk-canvas or #app mount elements");
    }
    const audio = new GameAudio();
    const deskCanvas = new DeskCanvas(canvasEl);
    const state = new GameState();
    const ui = new DeskUI(appEl, state, audio, deskCanvas);
    void state.hydrate();
    window.addEventListener("keydown", (e) => {
      if (e.key === "m" || e.key === "M") {
        audio.toggleMute();
        ui.render();
        return;
      }
      if (state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        void audio.unlockAndStartBgm();
        audio.playSfx("paper_rustle");
        state.startShift();
        return;
      }
      if (state.screen === "playing") {
        if (state.activeConceptModal && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          audio.playSfx("check_tick");
          state.dismissConceptModal();
          return;
        }
        if (!state.activeConceptModal && !state.caseStamped) {
          const num = Number(e.key);
          if (num >= 1 && num <= BIAS_LIST.length) {
            void audio.unlockAndStartBgm();
            audio.playSfx("radar_ping");
            deskCanvas.triggerRadarPing(0.72, 0.36, "#F26A4F");
            state.selectBias(BIAS_LIST[num - 1].id);
          }
        }
      }
    });
    let lastTs = performance.now();
    let rafId = 0;
    const stepFrame = (dt) => {
      deskCanvas.step(dt);
      const lowTick = state.tick(dt);
      if (lowTick) {
        audio.playSfx("clock_tick", { volume: 0.45 });
      }
    };
    const loop = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1e3));
      lastTs = now;
      if (!state.paused) {
        stepFrame(dt);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    window.addEventListener("beforeunload", () => {
      window.cancelAnimationFrame(rafId);
      deskCanvas.dispose();
      state.dispose();
      audio.dispose();
    });
    window.game = {
      get state() {
        return {
          screen: state.screen,
          score: state.save.score,
          lives: 3,
          player: {
            rank: state.rank.title,
            caseIndex: state.currentCaseIndex,
            caseId: state.currentCase.id,
            calibrationPct: state.calibrationPct,
            completedCount: state.save.completedCases.length,
            totalCases: CASES.length,
            tutorialStep: state.tutorialStep,
            selectedBias: state.selectedBias,
            checkedCount: state.checkedItems.size,
            clockEnabled: state.save.clockEnabled,
            timeLeft: Math.round(state.timeLeft)
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          stepFrame(dt);
        }
      },
      pause() {
        state.paused = true;
      },
      resume() {
        state.paused = false;
        lastTs = performance.now();
      },
      openCase(index) {
        state.startCase(index);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzL2Rlc2tDYW52YXMudHMiLCAiLi4vc3JjL2RhdGEvY2FzZXMudHMiLCAiLi4vc3JjL2RhdGEvZ2xvc3NhcnkudHMiLCAiLi4vc3JjL3N0YXRlLnRzIiwgIi4uL3NyYy91aS9EZXNrVUkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAncGFwZXJfcnVzdGxlJ1xuICB8ICdyYWRhcl9waW5nJ1xuICB8ICdjaGVja190aWNrJ1xuICB8ICdzdGFtcF90aHVkJ1xuICB8ICd1bmxvY2tfY2hpbWUnXG4gIHwgJ2Vycm9yX2J1enonXG4gIHwgJ2Nsb2NrX3RpY2snO1xuXG5jb25zdCBUUkFDS19VUkxTOiBSZWNvcmQ8U2Z4S2V5IHwgJ2JnbV9kZXNrJywgc3RyaW5nPiA9IHtcbiAgYmdtX2Rlc2s6ICdhc3NldHMvYXVkaW8vYmdtX2Rlc2subXAzJyxcbiAgcGFwZXJfcnVzdGxlOiAnYXNzZXRzL2F1ZGlvL3BhcGVyX3J1c3RsZS53YXYnLFxuICByYWRhcl9waW5nOiAnYXNzZXRzL2F1ZGlvL3JhZGFyX3Bpbmcud2F2JyxcbiAgY2hlY2tfdGljazogJ2Fzc2V0cy9hdWRpby9jaGVja190aWNrLndhdicsXG4gIHN0YW1wX3RodWQ6ICdhc3NldHMvYXVkaW8vc3RhbXBfdGh1ZC53YXYnLFxuICB1bmxvY2tfY2hpbWU6ICdhc3NldHMvYXVkaW8vdW5sb2NrX2NoaW1lLndhdicsXG4gIGVycm9yX2J1eno6ICdhc3NldHMvYXVkaW8vZXJyb3JfYnV6ei53YXYnLFxuICBjbG9ja190aWNrOiAnYXNzZXRzL2F1ZGlvL2Nsb2NrX3RpY2sud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2Nicl9hdWRpb19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgZW5zdXJlTG9hZGVkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWFuYWdlclxuICAgICAgICAubG9hZChUUkFDS19VUkxTKVxuICAgICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLmxvYWRpbmdQcm9taXNlO1xuICB9XG5cbiAgYXN5bmMgdW5sb2NrQW5kU3RhcnRCZ20oKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICAgIGF3YWl0IHRoaXMuZW5zdXJlTG9hZGVkKCk7XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtX2Rlc2snLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXV0b3BsYXkgZXJyb3JzIGJlZm9yZSB1c2VyIGdlc3R1cmVcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KHRoaXMubG9hZGVkID8ga2V5IDogVFJBQ0tfVVJMU1trZXldLCBvcHRzKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBhdWRpbyBlcnJvcnMgaWYgbm90IHVubG9ja2VkIHlldFxuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgcm90YXRpb246IG51bWJlcjtcbiAgdlJvdDogbnVtYmVyO1xuICBzaGFwZTogJ2NpcmNsZScgfCAncmVjdCcgfCAnZHJvcCc7XG59XG5cbmludGVyZmFjZSBQdWxzZVJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaW5lV2lkdGg6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWFnZTogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuXG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcmluZ3M6IFB1bHNlUmluZ1tdID0gW107XG4gIHByaXZhdGUgbW90ZXM6IER1c3RNb3RlW10gPSBbXTtcblxuICBwcml2YXRlIHNoYWtlSW50ZW5zaXR5ID0gMDtcbiAgcHJpdmF0ZSBzaGFrZVRpbWVyID0gMDtcblxuICBwcml2YXRlIGJvdW5kUmVzaXplOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjb250ZXh0IGZvciBkZXNrIGNhbnZhcycpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltYWdlLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltYWdlLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvZGVza19iZy5wbmcnO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMDgsXG4gICAgICAgIHZ5OiAtMC4wMDQgLSBNYXRoLnJhbmRvbSgpICogMC4wMDgsXG4gICAgICAgIHI6IDEuMSArIE1hdGgucmFuZG9tKCkgKiAxLjgsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJvdW5kUmVzaXplID0gKCkgPT4gdGhpcy5yZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICB0cmlnZ2VyUmFkYXJQaW5nKG5vcm1YID0gMC43Miwgbm9ybVkgPSAwLjM4LCBjb2xvciA9ICcjMUNBM0EzJyk6IHZvaWQge1xuICAgIGNvbnN0IHggPSB0aGlzLndpZHRoICogbm9ybVg7XG4gICAgY29uc3QgeSA9IHRoaXMuaGVpZ2h0ICogbm9ybVk7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiAxNixcbiAgICAgIG1heFJhZGl1czogTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4zMixcbiAgICAgIGNvbG9yLFxuICAgICAgYWxwaGE6IDAuNzUsXG4gICAgICBsaW5lV2lkdGg6IDMsXG4gICAgfSk7XG4gIH1cblxuICB0cmlnZ2VyU3RhbXBCdXJzdChub3JtWCA9IDAuNSwgbm9ybVkgPSAwLjUyLCBjZWxlYnJhdGUgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgeCA9IHRoaXMud2lkdGggKiBub3JtWDtcbiAgICBjb25zdCB5ID0gdGhpcy5oZWlnaHQgKiBub3JtWTtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gY2VsZWJyYXRlID8gNyA6IDQ7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gY2VsZWJyYXRlID8gMC4yNCA6IDAuMTY7XG5cbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDIwLFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjQyLFxuICAgICAgY29sb3I6IGNlbGVicmF0ZSA/ICcjMUNBM0EzJyA6ICcjRjI2QTRGJyxcbiAgICAgIGFscGhhOiAwLjksXG4gICAgICBsaW5lV2lkdGg6IDUsXG4gICAgfSk7XG4gICAgaWYgKGNlbGVicmF0ZSkge1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgcmFkaXVzOiA4LFxuICAgICAgICBtYXhSYWRpdXM6IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMjgsXG4gICAgICAgIGNvbG9yOiAnI0Y0QTI1OScsXG4gICAgICAgIGFscGhhOiAwLjgsXG4gICAgICAgIGxpbmVXaWR0aDogMyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IHBhbGV0dGUgPSBjZWxlYnJhdGVcbiAgICAgID8gWycjMUNBM0EzJywgJyMyOUM3QUMnLCAnI0Y0QTI1OScsICcjRkZEMTY2JywgJyNGRkZERjUnXVxuICAgICAgOiBbJyNGMjZBNEYnLCAnI0Y0QTI1OScsICcjRkZCNEEyJ107XG5cbiAgICBjb25zdCBjb3VudCA9IGNlbGVicmF0ZSA/IDQyIDogMTY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1O1xuICAgICAgY29uc3Qgc3BlZWQgPSAxMTAgKyBNYXRoLnJhbmRvbSgpICogKGNlbGVicmF0ZSA/IDMwMCA6IDE2MCk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAoY2VsZWJyYXRlID8gNDAgOiAwKSxcbiAgICAgICAgc2l6ZTogMy41ICsgTWF0aC5yYW5kb20oKSAqIDUuNSxcbiAgICAgICAgY29sb3I6IHBhbGV0dGVbaSAlIHBhbGV0dGUubGVuZ3RoXSxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICAgICAgcm90YXRpb246IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdlJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOSxcbiAgICAgICAgc2hhcGU6IGNlbGVicmF0ZSAmJiBpICUgMyA9PT0gMCA/ICdyZWN0JyA6ICdkcm9wJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWQ7XG5cbiAgICBpZiAodGhpcy5zaGFrZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWVyIC0gY2xhbXBlZCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZDtcbiAgICAgIG0ueSArPSBtLnZ5ICogY2xhbXBlZDtcbiAgICAgIGlmIChtLnkgPCAtMC4wNSkge1xuICAgICAgICBtLnkgPSAxLjA1O1xuICAgICAgICBtLnggPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0wLjA1KSBtLnggPSAxLjA1O1xuICAgICAgaWYgKG0ueCA+IDEuMDUpIG0ueCA9IC0wLjA1O1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpbmdzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaW5nc1tpXTtcbiAgICAgIHIucmFkaXVzICs9IChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIE1hdGgubWluKDEsIGNsYW1wZWQgKiA2LjUpICsgNDUgKiBjbGFtcGVkO1xuICAgICAgci5hbHBoYSAtPSBjbGFtcGVkICogMS40NTtcbiAgICAgIGlmIChyLmFscGhhIDw9IDAuMDEpIHtcbiAgICAgICAgdGhpcy5yaW5ncy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gY2xhbXBlZDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWQ7XG4gICAgICBwLnZ4ICo9IDEgLSBjbGFtcGVkICogMi40O1xuICAgICAgcC52eSA9IHAudnkgKiAoMSAtIGNsYW1wZWQgKiAyLjApICsgMTgwICogY2xhbXBlZDtcbiAgICAgIHAucm90YXRpb24gKz0gcC52Um90ICogY2xhbXBlZDtcbiAgICAgIHAuYWxwaGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgbGV0IHN4ID0gMDtcbiAgICBsZXQgc3kgPSAwO1xuICAgIGlmICh0aGlzLnNoYWtlVGltZXIgPiAwKSB7XG4gICAgICBjb25zdCBkZWNheSA9IHRoaXMuc2hha2VUaW1lciAvIDAuMjQ7XG4gICAgICBzeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5ICogZGVjYXk7XG4gICAgICBzeSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5ICogZGVjYXk7XG4gICAgICBjdHgudHJhbnNsYXRlKHN4LCBzeSk7XG4gICAgfVxuXG4gICAgLy8gRmFsbGJhY2sgc2xhdGUgZGVzayBiYXNlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMTUyMjM2JztcbiAgICBjdHguZmlsbFJlY3QoLTEyLCAtMTIsIHRoaXMud2lkdGggKyAyNCwgdGhpcy5oZWlnaHQgKyAyNCk7XG5cbiAgICAvLyBEcmF3IGdlbmVyYXRlZCB0b3AtZG93biBldmlkZW5jZSBkZXNrIGJhY2tncm91bmQgd2l0aCBjb3ZlciBmaXRcbiAgICBpZiAodGhpcy5iZ0xvYWRlZCAmJiB0aGlzLmJnSW1hZ2UubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nVyA9IHRoaXMuYmdJbWFnZS5uYXR1cmFsV2lkdGg7XG4gICAgICBjb25zdCBpbWdIID0gdGhpcy5iZ0ltYWdlLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KCh0aGlzLndpZHRoICsgMjApIC8gaW1nVywgKHRoaXMuaGVpZ2h0ICsgMjApIC8gaW1nSCk7XG4gICAgICBjb25zdCBkcmF3VyA9IGltZ1cgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRyYXdIID0gaW1nSCAqIHNjYWxlO1xuICAgICAgY29uc3QgZHggPSAodGhpcy53aWR0aCAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gKHRoaXMuaGVpZ2h0IC0gZHJhd0gpICogMC41O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1hZ2UsIGR4LCBkeSwgZHJhd1csIGRyYXdIKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgb3ZlcmhlYWQgd2FybSBhbmFseXN0IGRlc2sgbGFtcCBnbG93XG4gICAgY29uc3QgbGFtcCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuMzUsXG4gICAgICAzMCxcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNzJcbiAgICApO1xuICAgIGxhbXAuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjQ0LCAyMTQsIDAuMDgpJyk7XG4gICAgbGFtcC5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMjgsIDE2MywgMTYzLCAwLjAzKScpO1xuICAgIGxhbXAuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwLCAxOCwgMzAsIDAuMzYpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGxhbXA7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIFN1YnRsZSBhbWJpZW50IGR1YWwtdHJhY2sgcmFkYXIgc3dlZXAgbGluZSBpbiBiYWNrZ3JvdW5kXG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjUyO1xuICAgIGNvbnN0IHN3ZWVwQW5nbGUgPSB0aGlzLmVsYXBzZWQgKiAwLjQ1O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgIGN0eC5yb3RhdGUoc3dlZXBBbmdsZSk7XG4gICAgY29uc3Qgc3dlZXBHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNDUsIDApO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjgsIDE2MywgMTYzLCAwLjA3KScpO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjgsIDE2MywgMTYzLCAwKScpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN3ZWVwR3JhZDtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICBjdHgubGluZVRvKE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNDUsIDApO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxvYXRpbmcgd2FybSBkdXN0IG1vdGVzXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4yICsgMC4yNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNCArIG0ucGhhc2UpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjM2LCAxOTgsICR7cHVsc2UudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobS54ICogdGhpcy53aWR0aCwgbS55ICogdGhpcy5oZWlnaHQsIG0uciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBSYWRhciAvIFN0YW1wIHB1bHNlIHJpbmdzXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmluZ3MpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSByLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgci5hbHBoYSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gci5saW5lV2lkdGg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHIueCwgci55LCByLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBJbmsgLyBjZWxlYnJhdGlvbiBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgIGN0eC5yb3RhdGUocC5yb3RhdGlvbik7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBwLmFscGhhKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgaWYgKHAuc2hhcGUgPT09ICdyZWN0Jykge1xuICAgICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAqIDAuNiwgLXAuc2l6ZSAqIDAuMzUsIHAuc2l6ZSAqIDEuMiwgcC5zaXplICogMC43KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBwLnNpemUgKiAwLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ2FzZUZpbGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDQVNFUzogQ2FzZUZpbGVbXSA9IFtcbiAgLy8gQ0FTRSAwIFx1MjAxNCBJTlRFUkFDVElWRSBUVVRPUklBTCAoQ29uc3VtZXIgLyBBbmNob3JpbmcpXG4gIHtcbiAgICBpZDogJ2Nhc2UtMC1qYWNrZXQnLFxuICAgIGNhc2VOdW1iZXI6IDAsXG4gICAgY29kZTogJ0NBU0UgMDAgXHUyMDIyIFRVVE9SSUFMJyxcbiAgICB0aXRsZTogJ1RoZSAkOTk5IFwiU3RlYWxcIiBKYWNrZXQnLFxuICAgIGRvbWFpbjogJ2NvbnN1bWVyJyxcbiAgICBpc1R1dG9yaWFsOiB0cnVlLFxuICAgIGRlYWRsaW5lU2Vjb25kczogMCxcbiAgICBkZWZhdWx0Q2xvY2tPbjogZmFsc2UsXG4gICAgaW50cm9Db25jZXB0czogWydkdWFsX3RyYWNrJywgJ2FuY2hvcmluZyddLFxuICAgIHN5c3RlbTFRdW90ZTogJ1wiV2hvYSEgSXQgd2FzICQ5OTkgYW5kIG5vdyBpdCBpcyAkMzk5XHUyMDE0SSBhbSBzYXZpbmcgJDYwMCBpZiBJIGJ1eSBpdCByaWdodCBub3chXCInLFxuICAgIHNjZW5hcmlvQnJpZWY6XG4gICAgICAnQXQgYSB3ZWVrZW5kIHBvcC11cCBzYWxlLCBhIHNoaW55IHdpbnRlciBqYWNrZXQgaGFuZ3MgdW5kZXIgYSBnaWFudCByZWQgc2lnbjogXCJXQVMgJDk5OSBcdTIwMTQgVE9EQVkgT05MWSAkMzk5IVwiIEEgc2hvcHBlciBmZWVscyBhIHJ1c2ggb2YgZXhjaXRlbWVudCBhbmQgcmVhY2hlcyBmb3IgdGhlaXIgd2FsbGV0LiBBdWRpdCB0aGUgY2x1ZXMgdG8gc3BvdCB0aGUgU3lzdGVtIDEgc2hvcnRjdXQgYW5kIGRlcGxveSBTeXN0ZW0gMiEnLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzAtMScsXG4gICAgICAgIGxhYmVsOiAnR2lhbnQgXCIkOTk5XCIgQ3Jvc3NlZC1PdXQgVGFnJyxcbiAgICAgICAgZGV0YWlsOiAnUHJpbnRlZCBpbiBib2xkIHJlZCBsZXR0ZXJzIHRocmVlIHRpbWVzIGxhcmdlciB0aGFuIHRoZSBhY3R1YWwgJDM5OSBwcmljZS4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgVGhpcyBza3ktaGlnaCBmaXJzdCBudW1iZXIgYWN0cyBhcyBhbiBhbmNob3IgdG8gbWFrZSAkMzk5IGZlZWwgdGlueS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMC0yJyxcbiAgICAgICAgbGFiZWw6ICdJbmRlcGVuZGVudCBTdG9yZSBQcmljZSBDaGVjaycsXG4gICAgICAgIGRldGFpbDogJ1RocmVlIGxvY2FsIG91dGRvb3Igc2hvcHMgc2VsbCBuZWFybHkgaWRlbnRpY2FsIHdpbnRlciBqYWNrZXRzIGV2ZXJ5IGRheSBmb3IgJDE4MFx1MjAxMyQyMjAuJyxcbiAgICAgICAgaXNNaXNkaXJlY3Rpb246IGZhbHNlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ0NvcmUgRXZpZGVuY2UhIFJlYWwgbWFya2V0IHByaWNlcyBzaG93ICQzOTkgaXMgYWN0dWFsbHkgb3ZlcnByaWNlZCwgbm90IGEgYmFyZ2Fpbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMC0zJyxcbiAgICAgICAgbGFiZWw6ICdGcmVlIENsb3RoIFRvdGUgQmFnJyxcbiAgICAgICAgZGV0YWlsOiAnRXZlcnkgc2hvcHBlciBhdCB0aGUgbWFsbCBlbnRyYW5jZSBnZXRzIGEgZnJlZSBsb2dvIHRvdGUgYmFnLicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiB0cnVlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ1JlZCBIZXJyaW5nISBOaWNlIGJvbnVzLCBidXQgaXQgZG9lcyBub3QgY2hhbmdlIHdoZXRoZXIgdGhlIGphY2tldCBwcmljZSBpcyBmYWlyLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdEJpYXM6ICdhbmNob3JpbmcnLFxuICAgIGNoZWNrbGlzdDogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MwLWsxJyxcbiAgICAgICAgdGV4dDogJ0lnbm9yZSB0aGUgY3Jvc3NlZC1vdXQgXCIkOTk5XCIgdGFnIGFuZCBjaGVjayByZWFsIHByaWNlcyBhdCBvdGhlciBzdG9yZXMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBjb2FjaFRpcDogJ1llcyEgSW5kZXBlbmRlbnQgYmVuY2htYXJrcyBicmVhayB0aGUgcHVsbCBvZiBhbiBpbmZsYXRlZCBhbmNob3IuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzAtazInLFxuICAgICAgICB0ZXh0OiAnRGVjaWRlIHRoZSBqYWNrZXRcXCdzIHRydWUgdmFsdWUgdG8geW91ciBidWRnZXQgYmVmb3JlIGxvb2tpbmcgYXQgdGhlIGRpc2NvdW50LicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgY29hY2hUaXA6ICdTcG90IG9uISBTZXR0aW5nIHlvdXIgb3duIGxpbWl0IGZpcnN0IHB1dHMgU3lzdGVtIDIgaW4gY2hhcmdlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MwLWszJyxcbiAgICAgICAgdGV4dDogJ0J1eSBpdCBxdWlja2x5IGJlY2F1c2Ugc2F2aW5nIFwiJDYwMFwiIGlzIHRvbyBnb29kIHRvIHBhc3MgdXAuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgY29hY2hUaXA6ICdDYXJlZnVsISBUcmVhdGluZyBhIG1hZGUtdXAgZGlzY291bnQgYXMgXCJzYXZpbmdzXCIgaXMgU3lzdGVtIDEgZmFsbGluZyBmb3IgdGhlIGFuY2hvci4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHN1Y2Nlc3NTdW1tYXJ5OlxuICAgICAgJ1lvdSBkaXNhcm1lZCB0aGUgQW5jaG9yaW5nIHRyYXAhIEJ5IGlnbm9yaW5nIHRoZSBpbmZsYXRlZCAkOTk5IHRhZyBhbmQgY2hlY2tpbmcgcmVhbCAkMjAwIG1hcmtldCBwcmljZXMsIFN5c3RlbSAyIHNhdmVkIHRoZSBzaG9wcGVyIGZyb20gb3ZlcnBheWluZyBieSAkMTk5LicsXG4gICAgcmVhbFdvcmxkVGFrZWF3YXk6XG4gICAgICAnTmV4dCB0aW1lIHlvdSBzZWUgYSBodWdlIFwiV2FzICRfX19cIiBwcmljZSB0YWcsIGNvdmVyIGl0IHVwIGFuZCBhc2s6IFwiV291bGQgSSBoYXBwaWx5IHBheSB0aGUgY3VycmVudCBwcmljZSBvbiBpdHMgb3duP1wiJyxcbiAgfSxcblxuICAvLyBDQVNFIDEgXHUyMDE0IENvbnN1bWVyIC8gRnJhbWluZ1xuICB7XG4gICAgaWQ6ICdjYXNlLTEtc25hY2snLFxuICAgIGNhc2VOdW1iZXI6IDEsXG4gICAgY29kZTogJ0NBU0UgMDEgXHUyMDIyIENPTlNVTUVSJyxcbiAgICB0aXRsZTogJ1RoZSBcIjkwJSBGYXQtRnJlZVwiIFNuYWNrIEJhcicsXG4gICAgZG9tYWluOiAnY29uc3VtZXInLFxuICAgIGRlYWRsaW5lU2Vjb25kczogMCxcbiAgICBkZWZhdWx0Q2xvY2tPbjogZmFsc2UsXG4gICAgaW50cm9Db25jZXB0czogWydmcmFtaW5nJ10sXG4gICAgc3lzdGVtMVF1b3RlOiAnXCI5MCUgRmF0LUZyZWUgc291bmRzIHN1cGVyIGhlYWx0aHkhIEkgd2lsbCBwYXkgZG91YmxlIGluc3RlYWQgb2YgdGhhdCAxMCUgZmF0IGJhci5cIicsXG4gICAgc2NlbmFyaW9CcmllZjpcbiAgICAgICdJbiB0aGUgc2Nob29sIHN0b3JlLCBTbmFjayBCcmFuZCBBIGNvc3RzICQzLjUwIGFuZCBzaG91dHMgXCI5MCUgRkFULUZSRUUhXCIgaW4gYnJpZ2h0IGdyZWVuIGxldHRlcnMuIFJpZ2h0IGJlc2lkZSBpdCwgUGxhaW4gQnJhbmQgQiBjb3N0cyAkMS43NSBhbmQgc2ltcGx5IG5vdGVzIFwiQ29udGFpbnMgMTAlIGZhdFwiIG9uIHRoZSBsYWJlbC4gQXVkaXQgd2h5IHNob3BwZXJzIGFyZSBwYXlpbmcgdHdpY2UgYXMgbXVjaC4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtMScsXG4gICAgICAgIGxhYmVsOiAnTnV0cml0aW9uIEZhY3RzIENvbXBhcmlzb24nLFxuICAgICAgICBkZXRhaWw6ICdCb3RoIGJhcnMgaGF2ZSAyMDAgY2Fsb3JpZXMsIDEwJSBmYXQsIDZnIHByb3RlaW4sIGFuZCBpZGVudGljYWwgb2F0IGluZ3JlZGllbnRzLicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiBmYWxzZSxcbiAgICAgICAgYW5hbHlzdE5vdGU6ICdDb3JlIEV2aWRlbmNlISBUaGUgdHdvIGJhcnMgYXJlIG51dHJpdGlvbmFsbHkgaWRlbnRpY2FsXHUyMDE0b25seSB0aGUgd29yZGluZyBjaGFuZ2VkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLTInLFxuICAgICAgICBsYWJlbDogJ1Bvc2l0aXZlIEdyZWVuIExhYmVsIFdvcmRpbmcnLFxuICAgICAgICBkZXRhaWw6ICdCcmFuZCBBIGhpZ2hsaWdodHMgdGhlIDkwJSB3aXRob3V0IGZhdCBpbnN0ZWFkIG9mIHRoZSAxMCUgd2l0aCBmYXQuJyxcbiAgICAgICAgaXNNaXNkaXJlY3Rpb246IGZhbHNlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ0NvcmUgRXZpZGVuY2UhIFBvc2l0aXZlIGdhaW4gd29yZGluZyB0cmlnZ2VycyBhIHdhcm0gU3lzdGVtIDEgaGFsby4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS0zJyxcbiAgICAgICAgbGFiZWw6ICdTbmFjayBTaGVsZiBIZWlnaHQnLFxuICAgICAgICBkZXRhaWw6ICdCb3RoIGJhcnMgYXJlIHN0b2NrZWQgb24gdGhlIGV4YWN0IHNhbWUgbWlkZGxlIHNoZWxmIG5lYXIgdGhlIHJlZ2lzdGVyLicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiB0cnVlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ1JlZCBIZXJyaW5nISBTaW5jZSBib3RoIGFyZSBvbiB0aGUgc2FtZSBzaGVsZiwgcGxhY2VtZW50IGlzIG5vdCB0aGUgdHJpY2sgaGVyZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RCaWFzOiAnZnJhbWluZycsXG4gICAgY2hlY2tsaXN0OiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtazEnLFxuICAgICAgICB0ZXh0OiAnRmxpcCB0aGUgd29yZGluZzogcmV3cml0ZSBcIjkwJSBmYXQtZnJlZVwiIGFzIFwiMTAlIGZhdFwiIHRvIGNvbXBhcmUgZmFpcmx5LicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgY29hY2hUaXA6ICdHcmVhdCBtb3ZlISBUcmFuc2xhdGluZyBib3RoIGNsYWltcyBpbnRvIHRoZSBzYW1lIGZyYW1lIGV4cG9zZXMgdGhlIGlsbHVzaW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLWsyJyxcbiAgICAgICAgdGV4dDogJ0NoZWNrIHRoZSBwbGFpbiBudXRyaXRpb24gZmFjdHMgdGFibGUgaW5zdGVhZCBvZiB0aGUgZnJvbnQtb2YtYm94IHNsb2dhbi4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGNvYWNoVGlwOiAnRXhhY3RseSByaWdodCEgUmF3IG51bWJlcnMgY3V0IHN0cmFpZ2h0IHRocm91Z2ggbWFya2V0aW5nIHNwaW4uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtazMnLFxuICAgICAgICB0ZXh0OiAnVHJ1c3QgdGhlIHByaWNpZXIgYmFyIGJlY2F1c2UgZ3JlZW4gcGFja2FnaW5nIHVzdWFsbHkgbWVhbnMgaGVhbHRoaWVyIGZvb2QuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgY29hY2hUaXA6ICdXYXRjaCBvdXQhIFBhY2thZ2UgY29sb3IgYW5kIHByaWNlIGFyZSBTeXN0ZW0gMSBjdWVzLCBub3QgbnV0cml0aW9uIGZhY3RzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgc3VjY2Vzc1N1bW1hcnk6XG4gICAgICAnRnJhbWluZyBuZXV0cmFsaXNlZCEgQm90aCBiYXJzIGhhdmUgMTAlIGZhdFx1MjAxNGZsaXBwaW5nIHRoZSB3b3JkaW5nIHJldmVhbGVkIHRoYXQgQnJhbmQgQSB3YXMgY2hhcmdpbmcgZG91YmxlIGZvciBhIGJyaWdodGVyIHNsb2dhbi4nLFxuICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgJ1doZW5ldmVyIGFuIGFkIGJyYWdzIFwiOTAlIFgtZnJlZVwiIG9yIFwiNCBvdXQgb2YgNSBhZ3JlZSxcIiBmbGlwIHRoZSBudW1iZXIgaW4geW91ciBoZWFkIHRvIHNlZSB0aGUgaGlkZGVuIHNpZGUuJyxcbiAgfSxcblxuICAvLyBDQVNFIDIgXHUyMDE0IENvbnN1bWVyIC8gU3VuayBDb3N0ICsgVG9vbDogQ29zdC1CZW5lZml0IFNoZWV0XG4gIHtcbiAgICBpZDogJ2Nhc2UtMi1jb25jZXJ0JyxcbiAgICBjYXNlTnVtYmVyOiAyLFxuICAgIGNvZGU6ICdDQVNFIDAyIFx1MjAyMiBDT05TVU1FUicsXG4gICAgdGl0bGU6ICdUaGUgJDgwIFJhaW4tU29ha2VkIENvbmNlcnQnLFxuICAgIGRvbWFpbjogJ2NvbnN1bWVyJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDAsXG4gICAgZGVmYXVsdENsb2NrT246IGZhbHNlLFxuICAgIGludHJvQ29uY2VwdHM6IFsnc3Vua19jb3N0JywgJ2Nvc3RfYmVuZWZpdF9zaGVldCddLFxuICAgIHVubG9ja2VkVG9vbDogJ2Nvc3RfYmVuZWZpdF9zaGVldCcsXG4gICAgc3lzdGVtMVF1b3RlOiAnXCJJIGFscmVhZHkgcGFpZCAkODAgZm9yIHRoaXMgdGlja2V0ISBJZiBJIHN0YXkgaG9tZSwgdGhhdCAkODAgaXMgdG90YWxseSB3YXN0ZWQhXCInLFxuICAgIHNjZW5hcmlvQnJpZWY6XG4gICAgICAnTWF5YSBib3VnaHQgYSBub24tcmVmdW5kYWJsZSAkODAgb3V0ZG9vciBjb25jZXJ0IHRpY2tldCBsYXN0IG1vbnRoLiBUb25pZ2h0LCBhIGZyZWV6aW5nIHJhaW5zdG9ybSBoaXRzIGFuZCBNYXlhIGhhcyBhIG5hc3R5IGNvbGQuIFN0YW5kaW5nIGluIHRoZSBtdWQgd2lsbCBtYWtlIGhlciBzaWNrZXIgYmVmb3JlIE1vbmRheVxcJ3MgYmlnIGdhbWUsIHlldCBzaGUgZmVlbHMgZm9yY2VkIHRvIGdvLicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi0xJyxcbiAgICAgICAgbGFiZWw6ICdOb24tUmVmdW5kYWJsZSBUaWNrZXQgUmVjZWlwdCcsXG4gICAgICAgIGRldGFpbDogJ1RoZSAkODAgaXMgYWxyZWFkeSBnb25lIHdoZXRoZXIgTWF5YSBnb2VzIGludG8gdGhlIHJhaW5zdG9ybSBvciBzdGF5cyB3YXJtIGF0IGhvbWUuJyxcbiAgICAgICAgaXNNaXNkaXJlY3Rpb246IGZhbHNlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ0NvcmUgRXZpZGVuY2UhIFBhc3Qgc3BlbmRpbmcgdGhhdCBjYW5ub3QgYmUgcmVjb3ZlcmVkIGlzIGEgY2xhc3NpYyBTdW5rIENvc3QuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItMicsXG4gICAgICAgIGxhYmVsOiAnV2VhdGhlciAmIEhlYWx0aCBGb3JlY2FzdCcsXG4gICAgICAgIGRldGFpbDogJzQyXHUwMEIwRiBwb3VyaW5nIHJhaW47IE1heWEgaGFzIGEgZmV2ZXIgYW5kIHdhbnRzIHRvIGJlIGhlYWx0aHkgZm9yIE1vbmRheVxcJ3MgdG91cm5hbWVudC4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgR29pbmcgYWRkcyBmdXR1cmUgbWlzZXJ5IGFuZCBtaXNzZWQgdG91cm5hbWVudCBwbGF5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLTMnLFxuICAgICAgICBsYWJlbDogJ0JhbmRcXCdzIE9wZW5pbmcgU29uZyBSdW1vcicsXG4gICAgICAgIGRldGFpbDogJ0EgZmFuIGJsb2cgZ3Vlc3NlcyB0aGUgYmFuZCBtaWdodCBwbGF5IGEgY292ZXIgc29uZyBkdXJpbmcgc291bmRjaGVjay4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogdHJ1ZSxcbiAgICAgICAgYW5hbHlzdE5vdGU6ICdSZWQgSGVycmluZyEgQSBtaW5vciBydW1vciBkb2VzIG5vdCBvdXR3ZWlnaCBmcmVlemluZyByYWluIHdpdGggYSBmZXZlci4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RCaWFzOiAnc3Vua19jb3N0JyxcbiAgICBjaGVja2xpc3Q6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1rMScsXG4gICAgICAgIHRleHQ6ICdDcm9zcyBvdXQgdGhlIGFscmVhZHktc3BlbnQgJDgwXHUyMDE0aXQgc3RheXMgc3BlbnQgbm8gbWF0dGVyIHdoYXQgeW91IHBpY2suJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBjb2FjaFRpcDogJ1llcyEgU2VwYXJhdGluZyBwYXN0IHN1bmsgY29zdHMgZnJvbSBmdXR1cmUgY2hvaWNlcyBpcyB0aGUgIzEgY3VyZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1rMicsXG4gICAgICAgIHRleHQ6ICdDb21wYXJlIG9ubHkgZnV0dXJlIG91dGNvbWVzOiB3YXJtIHJlc3QgdG9uaWdodCB2cy4gZnJlZXppbmcgcmFpbiB3aGlsZSBzaWNrLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgY29hY2hUaXA6ICdTbWFydCBTeXN0ZW0gMiB0aGlua2luZyEgRnV0dXJlIHdlbGwtYmVpbmcgYmVhdHMgY2hhc2luZyBwYXN0IG1vbmV5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLWszJyxcbiAgICAgICAgdGV4dDogJ0dvIGZvciBhdCBsZWFzdCBhbiBob3VyIHNvIHlvdSBnZXQgeW91ciBtb25leVxcJ3Mgd29ydGguJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgY29hY2hUaXA6ICdUaGF0IGlzIHRoZSBTdW5rIENvc3QgdHJhcCB0YWxraW5nXHUyMDE0c3VmZmVyaW5nIGluIHRoZSByYWluIHdpbGwgbm90IHJlZnVuZCB0aGUgJDgwIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdG9vbERhdGE6IHtcbiAgICAgIHRvb2xJZDogJ2Nvc3RfYmVuZWZpdF9zaGVldCcsXG4gICAgICB0aXRsZTogJ0Nvc3QtQmVuZWZpdCBDb21wYXJpc29uIFNoZWV0JyxcbiAgICAgIHByb21wdDogJ1N0cmlwIGF3YXkgcGFzdCBzdW5rIGNvc3RzIHRvIGNvbXBhcmUgb25seSB3aGF0IGhhcHBlbnMgZnJvbSByaWdodCBub3cgZm9yd2FyZC4nLFxuICAgICAgYmVmb3JlTGFiZWw6ICdTeXN0ZW0gMSBWaWV3IChJbmNsdWRlcyBTdW5rIENvc3QpJyxcbiAgICAgIGJlZm9yZVRleHQ6ICdTdGF5IEhvbWUgPSBMb3NlICQ4MCEgR28gdG8gQ29uY2VydCA9IFwiU2F2ZVwiIG15ICQ4MCB0aWNrZXQuJyxcbiAgICAgIGFmdGVyTGFiZWw6ICdTeXN0ZW0gMiBWaWV3IChGdXR1cmUtT25seSBTaGVldCknLFxuICAgICAgYWZ0ZXJUZXh0OiAnVGhlICQ4MCBpcyBhbHJlYWR5IGdvbmUgaW4gQk9USCBjaG9pY2VzLiBTdGF5IEhvbWUgPSBDb3p5IHJlc3QgKyBoZWFsdGh5IGZvciBNb25kYXkuIEdvID0gRnJlZXppbmcgcmFpbiArIHdvcnNlIGNvbGQuJyxcbiAgICAgIHRha2Vhd2F5OiAnT25jZSBwYXN0IGNvc3RzIGFyZSBjcm9zc2VkIG9mZiwgc3RheWluZyBob21lIGlzIHRoZSBjbGVhciB3aW5uZXIhJyxcbiAgICB9LFxuICAgIHN1Y2Nlc3NTdW1tYXJ5OlxuICAgICAgJ1N1bmsgQ29zdCBkaXNhcm1lZCEgVXNpbmcgdGhlIENvc3QtQmVuZWZpdCBTaGVldCBzaG93ZWQgdGhhdCB0aGUgJDgwIGlzIGdvbmUgZWl0aGVyIHdheVx1MjAxNHN0YXlpbmcgd2FybSBwcm90ZWN0cyBNYXlhXFwncyBoZWFsdGggYW5kIE1vbmRheVxcJ3MgZ2FtZS4nLFxuICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgJ1doZW4gc3R1Y2sgaW4gYSBiYWQgc3Vic2NyaXB0aW9uLCBib3JpbmcgYm9vaywgb3IgcnVpbmVkIHBsYW4sIGFzazogXCJXb3VsZCBJIGNob29zZSB0aGlzIHRvZGF5IGlmIGl0IHdlcmUgZnJlZT9cIicsXG4gIH0sXG5cbiAgLy8gQ0FTRSAzIFx1MjAxNCBNZWRpY2FsIC8gQXZhaWxhYmlsaXR5ICsgRGVhZGxpbmUgQ2xvY2tcbiAge1xuICAgIGlkOiAnY2FzZS0zLWhlYWRsaW5lJyxcbiAgICBjYXNlTnVtYmVyOiAzLFxuICAgIGNvZGU6ICdDQVNFIDAzIFx1MjAyMiBNRURJQ0FMJyxcbiAgICB0aXRsZTogJ1RoZSBWaXJhbCBDbGluaWMgSGVhZGxpbmUnLFxuICAgIGRvbWFpbjogJ21lZGljYWwnLFxuICAgIGRlYWRsaW5lU2Vjb25kczogOTUsXG4gICAgZGVmYXVsdENsb2NrT246IHRydWUsXG4gICAgaW50cm9Db25jZXB0czogWydhdmFpbGFiaWxpdHknLCAnZGVhZGxpbmVfY2xvY2snXSxcbiAgICBzeXN0ZW0xUXVvdGU6ICdcIkkganVzdCBzYXcgYSBzY2FyeSB2aXJhbCB2aWRlbyBhYm91dCBhIGJhZCBzaWRlIGVmZmVjdFx1MjAxNGl0IG11c3QgaGFwcGVuIGFsbCB0aGUgdGltZSFcIicsXG4gICAgc2NlbmFyaW9CcmllZjpcbiAgICAgICdGbHUgc2Vhc29uIGlzIHBlYWtpbmcgYXQgc2Nob29sLiBBIGRyYW1hdGljIHNvY2lhbC1tZWRpYSBjbGlwIHdlbnQgdmlyYWwgc2hvd2luZyAxIHBlcnNvbiB3aG8gaGFkIGEgcmFyZSBhbGxlcmdpYyByZWFjdGlvbiB0byBhIGZsdSBzaG90LiBOb3cgZG96ZW5zIG9mIGZhbWlsaWVzIGFyZSBjYW5jZWxsaW5nIGFwcG9pbnRtZW50cywgZXZlbiB0aG91Z2ggY2xpbmljIG51cnNlcyBhcmUgYnVzeSBhbmQgbmVlZCBhIGNsZWFyIGF1ZGl0IGZhc3QuJyxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MzLTEnLFxuICAgICAgICBsYWJlbDogJ1ZpcmFsIFZpZGVvIFJlcGxheSBDb3VudCcsXG4gICAgICAgIGRldGFpbDogJ1NoYXJlZCA0MDAsMDAwIHRpbWVzIHdpdGggZHJhbWF0aWMgbXVzaWMsIG1ha2luZyB0aGUgc3RvcnkgaW5zdGFudGx5IGp1bXAgdG8gbWluZC4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgSGlnaCBlbW90aW9uYWwgdml2aWRuZXNzIHRyaWNrcyBTeXN0ZW0gMSBpbnRvIG92ZXJlc3RpbWF0aW5nIHJpc2suJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtMicsXG4gICAgICAgIGxhYmVsOiAnSGVhbHRoIERlcGFydG1lbnQgU2FmZXR5IExvZycsXG4gICAgICAgIGRldGFpbDogJzI1MCwwMDAgZmx1IHNob3RzIGdpdmVuIHRoaXMgeWVhcjogMSBzZXZlcmUgcmVhY3Rpb24gKDAuMDAwNCUpIHZzLiAxLDgwMCBob3NwaXRhbGl6ZWQgZnJvbSB1bnRyZWF0ZWQgZmx1LicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiBmYWxzZSxcbiAgICAgICAgYW5hbHlzdE5vdGU6ICdDb3JlIEV2aWRlbmNlISBSZWFsIG51bWJlcnMgc2hvdyB1bnRyZWF0ZWQgZmx1IGlzIHRob3VzYW5kcyBvZiB0aW1lcyByaXNraWVyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzLTMnLFxuICAgICAgICBsYWJlbDogJ0NsaW5pYyBXYWl0aW5nIFJvb20gUG9zdGVycycsXG4gICAgICAgIGRldGFpbDogJ1RoZSBjbGluaWMgcmVjZW50bHkgcmVwYWludGVkIGl0cyBoYWxsd2F5IGxpZ2h0IGJsdWUuJyxcbiAgICAgICAgaXNNaXNkaXJlY3Rpb246IHRydWUsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnUmVkIEhlcnJpbmchIEhhbGx3YXkgcGFpbnQgaGFzIG5vdGhpbmcgdG8gZG8gd2l0aCBtZWRpY2FsIHJpc2sgcGVyY2VwdGlvbi4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RCaWFzOiAnYXZhaWxhYmlsaXR5JyxcbiAgICBjaGVja2xpc3Q6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1rMScsXG4gICAgICAgIHRleHQ6ICdTZXBhcmF0ZSBob3cgdml2aWQgYSBzdG9yeSBmZWVscyBmcm9tIGhvdyBvZnRlbiBpdCBhY3R1YWxseSBoYXBwZW5zLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgY29hY2hUaXA6ICdZZXMhIFZpcmFsIGNsaXBzIGFyZSBtZW1vcmFibGUgcHJlY2lzZWx5IGJlY2F1c2UgdGhleSBhcmUgcmFyZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1rMicsXG4gICAgICAgIHRleHQ6ICdDb21wYXJlIHRoZSByZWFsIHRvdGFsIG51bWJlcnM6IDEgaW4gMjUwLDAwMCB2cy4gMSw4MDAgZmx1IGhvc3BpdGFsaXphdGlvbnMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBjb2FjaFRpcDogJ0V4Y2VsbGVudCEgQ29tcGFyaW5nIGRlbm9taW5hdG9ycyBncm91bmRzIGZlYXIgaW4gcmVhbCBwcm9iYWJpbGl0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1rMycsXG4gICAgICAgIHRleHQ6ICdDYW5jZWwgdGhlIHNob3QgYmVjYXVzZSBpZiBhIHZpZGVvIGdvdCA0MDAsMDAwIHZpZXdzLCB0aGUgZGFuZ2VyIG11c3QgYmUgaHVnZS4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBjb2FjaFRpcDogJ1dhdGNoIG91dCEgVmlld3MgbWVhc3VyZSBhdHRlbnRpb24gYW5kIHNob2NrIHZhbHVlLCBub3QgcmVhbC13b3JsZCBwcm9iYWJpbGl0eS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRvb2xEYXRhOiB7XG4gICAgICB0b29sSWQ6ICdjb3N0X2JlbmVmaXRfc2hlZXQnLFxuICAgICAgdGl0bGU6ICdSaXNrIHZzLiBCZW5lZml0IENvbXBhcmlzb24nLFxuICAgICAgcHJvbXB0OiAnQ29tcGFyZSB0aGUgYWN0dWFsIG9kZHMgb2YgZ2V0dGluZyBwcm90ZWN0ZWQgdnMuIHNraXBwaW5nIHByb3RlY3Rpb24uJyxcbiAgICAgIGJlZm9yZUxhYmVsOiAnU3lzdGVtIDEgRmVhciAoVmlyYWwgQ2xpcCknLFxuICAgICAgYmVmb3JlVGV4dDogJ1wiVGhhdCBzY2FyeSByZWFjdGlvbiB2aWRlbyBpcyBhbGwgSSBjYW4gcGljdHVyZVx1MjAxNGl0IGZlZWxzIGxpa2UgYSA1MC81MCByaXNrIVwiJyxcbiAgICAgIGFmdGVyTGFiZWw6ICdTeXN0ZW0gMiBGYWN0cyAoRnVsbCBDbGluaWMgRGF0YSknLFxuICAgICAgYWZ0ZXJUZXh0OiAnU2V2ZXJlIHJlYWN0aW9uIHJpc2s6IDAuMDAwNCUgKDEgaW4gMjUwLDAwMCkuIFNraXBwaW5nIGR1cmluZyBwZWFrIGZsdTogMSw4MDAgbG9jYWwgaG9zcGl0YWwgdmlzaXRzLicsXG4gICAgICB0YWtlYXdheTogJ0NvbXBhcmluZyByZWFsIHRvdGFscyB0dXJucyBhIHNjYXJ5IGhlYWRsaW5lIGludG8gYSBjbGVhciwgY2FsbSBkZWNpc2lvbi4nLFxuICAgIH0sXG4gICAgc3VjY2Vzc1N1bW1hcnk6XG4gICAgICAnQXZhaWxhYmlsaXR5IEhldXJpc3RpYyBzcG90dGVkISBPbmUgdml2aWQgdmlyYWwgY2xpcCBtYWRlIGEgMS1pbi0yNTAsMDAwIGV2ZW50IGZlZWwgY29tbW9uLCB3aGlsZSB0aGUgcmVhbCBjbGluaWMgZGF0YSBrZXB0IGV2ZXJ5b25lIHNhZmUuJyxcbiAgICByZWFsV29ybGRUYWtlYXdheTpcbiAgICAgICdOZXdzIGFuZCBzb2NpYWwgZmVlZHMgc2hvdyByYXJlLCBkcmFtYXRpYyBzdG9yaWVzIGJlY2F1c2Ugb3JkaW5hcnkgc2FmZSBkYXlzIGRvIG5vdCBnbyB2aXJhbC4gQWx3YXlzIGFzayBmb3IgdGhlIHRvdGFsIG51bWJlcnMhJyxcbiAgfSxcblxuICAvLyBDQVNFIDQgXHUyMDE0IE1lZGljYWwgLyBSZXByZXNlbnRhdGl2ZW5lc3MgKyBUb29sOiBCYXNlLVJhdGUgQ2FsY3VsYXRvclxuICB7XG4gICAgaWQ6ICdjYXNlLTQtYXRobGV0ZScsXG4gICAgY2FzZU51bWJlcjogNCxcbiAgICBjb2RlOiAnQ0FTRSAwNCBcdTIwMjIgTUVESUNBTCcsXG4gICAgdGl0bGU6ICdUaGUgVmFyc2l0eSBSdW5uZXJcXCdzIENvdWdoJyxcbiAgICBkb21haW46ICdtZWRpY2FsJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDk1LFxuICAgIGRlZmF1bHRDbG9ja09uOiB0cnVlLFxuICAgIGludHJvQ29uY2VwdHM6IFsncmVwcmVzZW50YXRpdmVuZXNzJywgJ2Jhc2VfcmF0ZV9jYWxjJ10sXG4gICAgdW5sb2NrZWRUb29sOiAnYmFzZV9yYXRlX2NhbGMnLFxuICAgIHN5c3RlbTFRdW90ZTogJ1wiSGUgaXMgYSBzdGFyIHRyYWNrIHJ1bm5lciB3aG8gbG9va3Mgc3VwZXIgZml0XHUyMDE0bm8gd2F5IGhlIGhhcyByZWFsIGJyb25jaGl0aXMsIHByb2JhYmx5IGp1c3QgbWlsZCBhbGxlcmdpZXMhXCInLFxuICAgIHNjZW5hcmlvQnJpZWY6XG4gICAgICAnTGVvLCBhIHZhcnNpdHkgZGlzdGFuY2UgcnVubmVyLCB2aXNpdHMgdGhlIHVyZ2VudCBjYXJlIGNsaW5pYyB3aXRoIGEgZGVlcCBjb3VnaCwgY2hlc3QgdGlnaHRuZXNzLCBhbmQgMTAgZGF5cyBvZiBmYXRpZ3VlIGR1cmluZyBhIHdpbnRlciByZXNwaXJhdG9yeSBvdXRicmVhay4gQSBydXNoZWQgaW50YWtlIG5vdGUgZGlzbWlzc2VzIGl0IGFzIFwibWlsZCBwb2xsZW4gYWxsZXJnaWVzXCIgYmVjYXVzZSBMZW8gbG9va3MgYXRobGV0aWMgYW5kIGhlYWx0aHkuJyxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0LTEnLFxuICAgICAgICBsYWJlbDogJ1dpbnRlciBDbGluaWMgQmFzZS1SYXRlIENoYXJ0JyxcbiAgICAgICAgZGV0YWlsOiAnSW4gSmFudWFyeSwgNzglIG9mIHBhdGllbnRzIHdpdGggYSAxMC1kYXkgZGVlcCBjb3VnaCArIGZhdGlndWUgaGF2ZSB2aXJhbCBicm9uY2hpdGlzOyBvbmx5IDQlIGhhdmUgcG9sbGVuIGFsbGVyZ2llcy4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgSWdub3JpbmcgdGhlIDc4JSB3aW50ZXIgYmFzZSByYXRlIGJlY2F1c2Ugb2YgaG93IExlbyBsb29rcyBpcyBhIGNsYXNzaWMgYmlhcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC0yJyxcbiAgICAgICAgbGFiZWw6ICdJbnRha2UgU3RlcmVvdHlwZSBOb3RlJyxcbiAgICAgICAgZGV0YWlsOiAnTm90ZSByZWFkczogXCJWYXJzaXR5IHRyYWNrIGNhcHRhaW4sIHZlcnkgYXRobGV0aWMgYnVpbGRcdTIwMTRkb2VzIG5vdCBsb29rIGxpa2UgYSBicm9uY2hpdGlzIHBhdGllbnQuXCInLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgSnVkZ2luZyBieSBhIFwiaGVhbHRoeSBhdGhsZXRlXCIgc3RlcmVvdHlwZSBpbnN0ZWFkIG9mIHN5bXB0b21zIGFuZCBiYXNlIHJhdGVzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0LTMnLFxuICAgICAgICBsYWJlbDogJ0xlb1xcJ3MgUnVubmluZyBTaG9lcycsXG4gICAgICAgIGRldGFpbDogJ0xlbyBhcnJpdmVkIHdlYXJpbmcgYnJpZ2h0IG5lb24gdHJhY2sgc3Bpa2VzIGluIGhpcyBneW0gYmFnLicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiB0cnVlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ1JlZCBIZXJyaW5nISBIaXMgZ2VhciByZWluZm9yY2VzIHRoZSBhdGhsZXRlIHN0ZXJlb3R5cGUsIG5vdCBhIG1lZGljYWwgZGlhZ25vc2lzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdEJpYXM6ICdyZXByZXNlbnRhdGl2ZW5lc3MnLFxuICAgIGNoZWNrbGlzdDogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0LWsxJyxcbiAgICAgICAgdGV4dDogJ0NoZWNrIHRoZSB3aW50ZXIgYmFzZSByYXRlICg3OCUgYnJvbmNoaXRpcyB2cy4gNCUgcG9sbGVuIGFsbGVyZ3kpIGZpcnN0LicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgY29hY2hUaXA6ICdZZXMhIFN0YXJ0aW5nIHdpdGggYmFzZSByYXRlcyBwcmV2ZW50cyBzdGVyZW90eXBlcyBmcm9tIGhpamFja2luZyBkaWFnbm9zaXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtazInLFxuICAgICAgICB0ZXh0OiAnRXZhbHVhdGUgTGVvXFwncyBhY3R1YWwgc3ltcHRvbXMgKDEwLWRheSBkZWVwIGNvdWdoICsgZmF0aWd1ZSkgaW5zdGVhZCBvZiBoaXMgYXRobGV0aWMgbG9vay4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGNvYWNoVGlwOiAnU3BvdCBvbiEgQW55b25lXHUyMDE0ZXZlbiB0b3AgYXRobGV0ZXNcdTIwMTRjYW4gY2F0Y2ggd2ludGVyIGJyb25jaGl0aXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtazMnLFxuICAgICAgICB0ZXh0OiAnU2VuZCBMZW8gYmFjayB0byB0cmFjayBwcmFjdGljZSBzaW5jZSBmaXQgcnVubmVycyByYXJlbHkgZ2V0IHNpY2suJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgY29hY2hUaXA6ICdUaGF0IGlzIHRoZSBSZXByZXNlbnRhdGl2ZW5lc3Mgc3RlcmVvdHlwZSEgU3VyZmFjZSBhcHBlYXJhbmNlIGNhbm5vdCBvdmVycmlkZSBjbGluaWNhbCBvZGRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdG9vbERhdGE6IHtcbiAgICAgIHRvb2xJZDogJ2Jhc2VfcmF0ZV9jYWxjJyxcbiAgICAgIHRpdGxlOiAnQmFzZS1SYXRlIENhbGN1bGF0b3InLFxuICAgICAgcHJvbXB0OiAnVmlzdWFsaXplIDEwMCB3aW50ZXIgY2xpbmljIHBhdGllbnRzIHdpdGggTGVvXFwncyBleGFjdCBzeW1wdG9tcyAoMTAtZGF5IGRlZXAgY291Z2ggKyBmYXRpZ3VlKS4nLFxuICAgICAgYmVmb3JlTGFiZWw6ICdTeXN0ZW0gMSBTdGVyZW90eXBlIEd1ZXNzJyxcbiAgICAgIGJlZm9yZVRleHQ6ICdcIkZpdCBydW5uZXIgPSBtaWxkIGFsbGVyZ2llcy4gQnJvbmNoaXRpcyBoYXBwZW5zIHRvIG90aGVyIHBlb3BsZS5cIicsXG4gICAgICBhZnRlckxhYmVsOiAnU3lzdGVtIDIgQmFzZS1SYXRlIFJlYWxpdHknLFxuICAgICAgYWZ0ZXJUZXh0OiAnNzggb3V0IG9mIDEwMCBwYXRpZW50cyB3aXRoIHRoZXNlIHdpbnRlciBzeW1wdG9tcyBoYXZlIGJyb25jaGl0aXMuIE9ubHkgNCBvdXQgb2YgMTAwIGhhdmUgcG9sbGVuIGFsbGVyZ2llcyEnLFxuICAgICAgdGFrZWF3YXk6ICdCYXNlIHJhdGVzIGJlYXQgc3RlcmVvdHlwZXNcdTIwMTRMZW8gZ2V0cyBhIHByb3BlciBsdW5nIGNoZWNrIGFuZCByZWNvdmVycyBmYXN0IScsXG4gICAgICBiYXNlUmF0ZVBlcmNlbnQ6IDc4LFxuICAgICAgYmFzZVJhdGVDYXB0aW9uOiAnNzggb2YgMTAwIHdpbnRlciBwYXRpZW50cyB3aXRoIHRoZXNlIHN5bXB0b21zIGhhdmUgYnJvbmNoaXRpcycsXG4gICAgfSxcbiAgICBzdWNjZXNzU3VtbWFyeTpcbiAgICAgICdSZXByZXNlbnRhdGl2ZW5lc3MgY2F1Z2h0ISBDaGVja2luZyB0aGUgQmFzZS1SYXRlIENhbGN1bGF0b3IgZW5zdXJlZCBMZW8gZ290IHByb3BlciBjYXJlIGluc3RlYWQgb2YgYmVpbmcgYnJ1c2hlZCBvZmYgYmVjYXVzZSBoZSBcImxvb2tlZCB0b28gZml0LlwiJyxcbiAgICByZWFsV29ybGRUYWtlYXdheTpcbiAgICAgICdCZWZvcmUganVkZ2luZyBzb21lb25lIGJ5IGhvdyB3ZWxsIHRoZXkgXCJmaXQgdGhlIHBpY3R1cmUsXCIgYWx3YXlzIGNoZWNrIHRoZSByZWFsIGJhY2tncm91bmQgb2RkcyBhbmQgYWN0dWFsIGZhY3RzLicsXG4gIH0sXG5cbiAgLy8gQ0FTRSA1IFx1MjAxNCBIaXJpbmcgLyBBbmNob3JpbmdcbiAge1xuICAgIGlkOiAnY2FzZS01LXNhbGFyeScsXG4gICAgY2FzZU51bWJlcjogNSxcbiAgICBjb2RlOiAnQ0FTRSAwNSBcdTIwMjIgSElSSU5HJyxcbiAgICB0aXRsZTogJ1RoZSBQYXN0LVBheSBJbnRlcm5zaGlwIE9mZmVyJyxcbiAgICBkb21haW46ICdoaXJpbmcnLFxuICAgIGRlYWRsaW5lU2Vjb25kczogOTAsXG4gICAgZGVmYXVsdENsb2NrT246IHRydWUsXG4gICAgaW50cm9Db25jZXB0czogW10sXG4gICAgc3lzdGVtMVF1b3RlOiAnXCJTaGUgb25seSBtYWRlICQxMS9ociBiYWJ5c2l0dGluZyBsYXN0IHN1bW1lciwgc28gb2ZmZXJpbmcgJDEyL2hyIGZvciBvdXIgY29kaW5nIGludGVybnNoaXAgc2VlbXMgZ2VuZXJvdXMhXCInLFxuICAgIHNjZW5hcmlvQnJpZWY6XG4gICAgICAnUHJpeWEgYnVpbHQgdHdvIGF3YXJkLXdpbm5pbmcgc2Nob29sIGFwcHMgYW5kIGFwcGxpZWQgZm9yIGEgc3VtbWVyIHdlYi1kZXZlbG9wbWVudCBpbnRlcm5zaGlwLiBTdGFuZGFyZCBwYXkgZm9yIHRoaXMgcm9sZSBpcyAkMjAvaHIuIEFmdGVyIHNlZWluZyBcIiQxMS9ociBiYWJ5c2l0dGluZ1wiIG9uIGhlciBvbGQgam9iIGZvcm0sIHRoZSBoaXJpbmcgbWFuYWdlciBwcm9wb3NlcyAkMTIvaHIuJyxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M1LTEnLFxuICAgICAgICBsYWJlbDogJ09sZCBKb2IgUGF5IFN0dWIgKCQxMS9ociknLFxuICAgICAgICBkZXRhaWw6ICdVbnJlbGF0ZWQgYmFieXNpdHRpbmcgcGF5IGZyb20gYWdlIDE0IHdhcyBsaXN0ZWQgYXQgdGhlIHRvcCBvZiB0aGUgYXBwbGljYXRpb24gZm9ybS4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgVGhlIHVucmVsYXRlZCAkMTEvaHIgbnVtYmVyIGFuY2hvcmVkIHRoZSBtYW5hZ2VyXFwncyBvZmZlciB3YXkgdG9vIGxvdy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS0yJyxcbiAgICAgICAgbGFiZWw6ICdDb21wYW55IFJvbGUgUGF5IEJhbmQnLFxuICAgICAgICBkZXRhaWw6ICdFdmVyeSBvdGhlciBzdW1tZXIgd2ViLWRldmVsb3BtZW50IGludGVybiBpbiB0aGUgZGVwYXJ0bWVudCBlYXJucyAkMTlcdTIwMTMkMjEvaHIuJyxcbiAgICAgICAgaXNNaXNkaXJlY3Rpb246IGZhbHNlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ0NvcmUgRXZpZGVuY2UhIEZhaXIgbWFya2V0IHZhbHVlIGZvciB0aGUgYWN0dWFsIHJvbGUgaXMgJDIwL2hyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1LTMnLFxuICAgICAgICBsYWJlbDogJ1Jlc3VtZSBGb250IENob2ljZScsXG4gICAgICAgIGRldGFpbDogJ1ByaXlhIGZvcm1hdHRlZCBoZXIgcmVzdW1lIGNsZWFubHkgaW4gZGFyayBuYXZ5IGhlYWRpbmdzLicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiB0cnVlLFxuICAgICAgICBhbmFseXN0Tm90ZTogJ1JlZCBIZXJyaW5nISBOaWNlIGRlc2lnbiwgYnV0IHVucmVsYXRlZCB0byB0aGUgcGF5LWFuY2hvcmluZyBlcnJvci4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RCaWFzOiAnYW5jaG9yaW5nJyxcbiAgICBjaGVja2xpc3Q6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1rMScsXG4gICAgICAgIHRleHQ6ICdSZW1vdmUgcGFzdCB1bnJlbGF0ZWQgcGF5IGZyb20gdGhlIG9mZmVyIGZvcm11bGEgYW5kIHVzZSB0aGUgJDIwL2hyIHJvbGUgcGF5IGJhbmQuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBjb2FjaFRpcDogJ1llcyEgUGF5IHNob3VsZCBtYXRjaCB0aGUgam9iXFwncyB2YWx1ZSwgbm90IGFuIHVucmVsYXRlZCBwYXN0IGFuY2hvci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1rMicsXG4gICAgICAgIHRleHQ6ICdDb21wYXJlIFByaXlhXFwncyBjb2RpbmcgcG9ydGZvbGlvIGFnYWluc3QgdGhlIHN0YW5kYXJkIGludGVybiBydWJyaWMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBjb2FjaFRpcDogJ1Nwb3Qgb24hIE9iamVjdGl2ZSBqb2IgYmVuY2htYXJrcyByZXBsYWNlIHVuZmFpciBhbmNob3JzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1LWszJyxcbiAgICAgICAgdGV4dDogJ09mZmVyICQxMi9ociBiZWNhdXNlIGl0IGlzICQxIG1vcmUgdGhhbiBoZXIgb2xkIGJhYnlzaXR0aW5nIGpvYi4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBjb2FjaFRpcDogJ0NhcmVmdWwhIENvbXBhcmluZyB0byAkMTEvaHIga2VlcHMgdGhlIGFuY2hvciBmaXJtbHkgaW4gY2hhcmdlLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdG9vbERhdGE6IHtcbiAgICAgIHRvb2xJZDogJ2Nvc3RfYmVuZWZpdF9zaGVldCcsXG4gICAgICB0aXRsZTogJ0ZhaXIgUGF5IEJlbmNobWFyayBTaGVldCcsXG4gICAgICBwcm9tcHQ6ICdTdHJpcCBvdXQgdW5yZWxhdGVkIHBhc3QgcGF5IHRvIHNlZSB0aGUgdHJ1ZSByb2xlIGJlbmNobWFyay4nLFxuICAgICAgYmVmb3JlTGFiZWw6ICdBbmNob3JlZCBPZmZlcicsXG4gICAgICBiZWZvcmVUZXh0OiAnT2xkIGJhYnlzaXR0aW5nIHBheSAoJDExL2hyKSArICQxIGJ1bXAgPSAkMTIvaHIgKDQwJSBiZWxvdyB0ZWFtbWF0ZXMhKS4nLFxuICAgICAgYWZ0ZXJMYWJlbDogJ01hcmtldCBCZW5jaG1hcmsgT2ZmZXInLFxuICAgICAgYWZ0ZXJUZXh0OiAnV2ViIERldiBJbnRlcm4gQmFuZCA9ICQyMC9oci4gRmFpciBwYXkga2VlcHMgdG9wIHRhbGVudCBhbmQgYXZvaWRzIGJpYXMuJyxcbiAgICAgIHRha2Vhd2F5OiAnQWx3YXlzIGFuY2hvciBvZmZlcnMgdG8gdGhlIHZhbHVlIG9mIHRoZSB3b3JrXHUyMDE0bmV2ZXIgdG8gYW4gdW5yZWxhdGVkIHBhc3QgbnVtYmVyIScsXG4gICAgfSxcbiAgICBzdWNjZXNzU3VtbWFyeTpcbiAgICAgICdTYWxhcnkgQW5jaG9yaW5nIGRpc2FybWVkISBNYW55IHN0YXRlcyBldmVuIGJhbiBhc2tpbmcgZm9yIHBhc3Qgc2FsYXJ5IGZvciB0aGlzIGV4YWN0IHJlYXNvblx1MjAxNFByaXlhIHJlY2VpdmVzIGEgZmFpciAkMjAvaHIgb2ZmZXIuJyxcbiAgICByZWFsV29ybGRUYWtlYXdheTpcbiAgICAgICdJbiBuZWdvdGlhdGlvbnMgKGFsbG93YW5jZSwgZnJlZWxhbmNlIHdvcmssIG9yIGZ1dHVyZSBqb2JzKSwgcmVzZWFyY2ggdGhlIHJlYWwgbWFya2V0IHJhdGUgZmlyc3Qgc28gbG93YmFsbCBudW1iZXJzIGRvIG5vdCBhbmNob3IgeW91LicsXG4gIH0sXG5cbiAgLy8gQ0FTRSA2IFx1MjAxNCBIaXJpbmcgLyBSZXByZXNlbnRhdGl2ZW5lc3MgKyBUb29sOiBCbGluZC1SZXZpZXcgRmlsdGVyXG4gIHtcbiAgICBpZDogJ2Nhc2UtNi1yb2JvdGljcycsXG4gICAgY2FzZU51bWJlcjogNixcbiAgICBjb2RlOiAnQ0FTRSAwNiBcdTIwMjIgSElSSU5HJyxcbiAgICB0aXRsZTogJ1RoZSBTaGFycCBCbGF6ZXIgdnMuIFJlYWwgQm90cycsXG4gICAgZG9tYWluOiAnaGlyaW5nJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDkwLFxuICAgIGRlZmF1bHRDbG9ja09uOiB0cnVlLFxuICAgIGludHJvQ29uY2VwdHM6IFsnYmxpbmRfcmV2aWV3X2ZpbHRlciddLFxuICAgIHVubG9ja2VkVG9vbDogJ2JsaW5kX3Jldmlld19maWx0ZXInLFxuICAgIHN5c3RlbTFRdW90ZTogJ1wiQ2FuZGlkYXRlIEEgd29yZSBhIHNoYXJwIGJsYXplciBhbmQgc291bmRlZCBqdXN0IGxpa2UgYSB0ZWNoIENFT1x1MjAxNHRoZXkgbXVzdCBiZSB0aGUgYmVzdCByb2JvdGljcyBjYXB0YWluIVwiJyxcbiAgICBzY2VuYXJpb0JyaWVmOlxuICAgICAgJ1RoZSBzY2hvb2wgcm9ib3RpY3MgY2x1YiBpcyBwaWNraW5nIGl0cyBMZWFkIEVuZ2luZWVyLiBDYW5kaWRhdGUgQSBnYXZlIGEgY2hhcmlzbWF0aWMgc3BlZWNoIGluIGEgdGFpbG9yZWQgYmxhemVyLCB3aGlsZSBDYW5kaWRhdGUgQiBzcG9rZSBxdWlldGx5IGluIGEgaG9vZGllLiBVc2UgeW91ciBuZXcgQmxpbmQtUmV2aWV3IEZpbHRlciB0byBhdWRpdCB3aG8gYWN0dWFsbHkgZGVsaXZlcnMuJyxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M2LTEnLFxuICAgICAgICBsYWJlbDogJ0ZpcnN0LUltcHJlc3Npb24gU2NvcmVjYXJkJyxcbiAgICAgICAgZGV0YWlsOiAnSnVkZ2Ugd3JvdGU6IFwiQ2FuZGlkYXRlIEEgbG9va3MgbGlrZSBhIGJvcm4gbGVhZGVyXHUyMDE0cmVtaW5kcyBtZSBvZiBmb3VuZGVycyBvbiBUViFcIicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiBmYWxzZSxcbiAgICAgICAgYW5hbHlzdE5vdGU6ICdDb3JlIEV2aWRlbmNlISBNYXRjaGluZyBhIFRWIFwibGVhZGVyIHN0ZXJlb3R5cGVcIiBpcyB0aGUgUmVwcmVzZW50YXRpdmVuZXNzIHRyYXAuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzYtMicsXG4gICAgICAgIGxhYmVsOiAnTGFiIEJ1aWxkICYgVGVzdCBMb2dzJyxcbiAgICAgICAgZGV0YWlsOiAnQ2FuZGlkYXRlIEE6IDAgZmluaXNoZWQgYm90cywgMiBtaXNzZWQgZGVhZGxpbmVzLiBDYW5kaWRhdGUgQjogMyB3b3JraW5nIGJvdHMsIDk4JSBjb2RlIHRlc3QgcGFzcyByYXRlLicsXG4gICAgICAgIGlzTWlzZGlyZWN0aW9uOiBmYWxzZSxcbiAgICAgICAgYW5hbHlzdE5vdGU6ICdDb3JlIEV2aWRlbmNlISBPYmplY3RpdmUgZW5naW5lZXJpbmcgbG9ncyB0ZWxsIGEgY29tcGxldGVseSBkaWZmZXJlbnQgc3RvcnkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzYtMycsXG4gICAgICAgIGxhYmVsOiAnQ2x1YiBULVNoaXJ0IENvbG9yJyxcbiAgICAgICAgZGV0YWlsOiAnVGhpcyB5ZWFyXFwncyByb2JvdGljcyBjbHViIHNoaXJ0cyBhcmUgdGVhbCB3aXRoIGdvbGQgZ2VhcnMuJyxcbiAgICAgICAgaXNNaXNkaXJlY3Rpb246IHRydWUsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnUmVkIEhlcnJpbmchIEZ1biBjbHViIG1lcmNoLCB6ZXJvIHJlbGV2YW5jZSB0byBlbmdpbmVlcmluZyBza2lsbC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RCaWFzOiAncmVwcmVzZW50YXRpdmVuZXNzJyxcbiAgICBjaGVja2xpc3Q6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNi1rMScsXG4gICAgICAgIHRleHQ6ICdUdXJuIG9uIEJsaW5kIFJldmlldyB0byBoaWRlIG91dGZpdHMgYW5kIGNoYXJpc21hIHdoaWxlIHNjb3JpbmcgYWN0dWFsIGJ1aWxkIGxvZ3MuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBjb2FjaFRpcDogJ1llcyEgQmxpbmQgcmV2aWV3IHN0b3BzIFwibG9va3MgdGhlIHBhcnRcIiBzdGVyZW90eXBlcyBmcm9tIG92ZXJyaWRpbmcgc2tpbGwuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzYtazInLFxuICAgICAgICB0ZXh0OiAnV2VpZ2h0IHZlcmlmaWVkIHRlc3QgcmVzdWx0cyAoMyB3b3JraW5nIGJvdHMsIDk4JSBwYXNzIHJhdGUpIG92ZXIgaW50ZXJ2aWV3IHBvbGlzaC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGNvYWNoVGlwOiAnR3JlYXQgU3lzdGVtIDIgY2FsaWJyYXRpb24hIFBhc3QgcGVyZm9ybWFuY2UgcHJlZGljdHMgZW5naW5lZXJpbmcgc3VjY2Vzcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNi1rMycsXG4gICAgICAgIHRleHQ6ICdQaWNrIENhbmRpZGF0ZSBBIGJlY2F1c2UgbG9va2luZyBjb25maWRlbnQgZ3VhcmFudGVlcyB0ZWNobmljYWwgc2tpbGwuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgY29hY2hUaXA6ICdXYXRjaCBvdXQhIENvbmZpZGVudCBzdHlsZSBkb2VzIG5vdCBlcXVhbCBlbmdpbmVlcmluZyByZWxpYWJpbGl0eS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRvb2xEYXRhOiB7XG4gICAgICB0b29sSWQ6ICdibGluZF9yZXZpZXdfZmlsdGVyJyxcbiAgICAgIHRpdGxlOiAnQmxpbmQtUmV2aWV3IEZpbHRlcicsXG4gICAgICBwcm9tcHQ6ICdSZWRhY3Qgc3VyZmFjZSB0cmFpdHMgKG91dGZpdHMsIHNwZWFraW5nIHN0eWxlKSB0byBjb21wYXJlIHB1cmUgZW5naW5lZXJpbmcgZXZpZGVuY2UuJyxcbiAgICAgIGJlZm9yZUxhYmVsOiAnVW5maWx0ZXJlZCBWaWV3IChTdGVyZW90eXBlIEFjdGl2ZSknLFxuICAgICAgYmVmb3JlVGV4dDogJ0NhbmRpZGF0ZSBBOiBTaGFycCBibGF6ZXIsIGNoYXJpc21hdGljIHBpdGNoISBDYW5kaWRhdGUgQjogUXVpZXQsIHBsYWluIGhvb2RpZS4nLFxuICAgICAgYWZ0ZXJMYWJlbDogJ0JsaW5kLUZpbHRlcmVkIFZpZXcgKFdvcmsgT25seSknLFxuICAgICAgYWZ0ZXJUZXh0OiAnQXBwbGljYW50ICMxOiAwIGNvbXBsZXRlZCBib3RzLCAyIG1pc3NlZCBkZWFkbGluZXMuIEFwcGxpY2FudCAjMjogMyB3b3JraW5nIGJvdHMsIDk4JSB0ZXN0IHBhc3MgcmF0ZS4nLFxuICAgICAgdGFrZWF3YXk6ICdXaXRoIHN1cmZhY2Ugc3RlcmVvdHlwZXMgaGlkZGVuLCBBcHBsaWNhbnQgIzIgKENhbmRpZGF0ZSBCKSBpcyB0aGUgdW5kZW5pYWJsZSBjaG9pY2UhJyxcbiAgICB9LFxuICAgIHN1Y2Nlc3NTdW1tYXJ5OlxuICAgICAgJ1JlcHJlc2VudGF0aXZlbmVzcyBkaXNhcm1lZCEgVGhlIEJsaW5kLVJldmlldyBGaWx0ZXIgcmV2ZWFsZWQgdGhhdCBDYW5kaWRhdGUgQlxcJ3MgYWN0dWFsIGVuZ2luZWVyaW5nIHdvcmsgdG93ZXJlZCBvdmVyIENhbmRpZGF0ZSBBXFwncyBmbGFzaHkgcGl0Y2guJyxcbiAgICByZWFsV29ybGRUYWtlYXdheTpcbiAgICAgICdXaGVuIHBpY2tpbmcgdGVhbW1hdGVzIG9yIGp1ZGdpbmcgaWRlYXMsIGNvdmVyIHVwIHdobyBzYWlkIGl0IG9yIGhvdyBmYW5jeSB0aGV5IGxvb2tcdTIwMTRqdWRnZSB0aGUgd29yayBpdHNlbGYhJyxcbiAgfSxcblxuICAvLyBDQVNFIDcgXHUyMDE0IEhpcmluZyAvIEF2YWlsYWJpbGl0eSAoRmluYWwgTWFzdGVyIEF1ZGl0KVxuICB7XG4gICAgaWQ6ICdjYXNlLTctdHV0b3InLFxuICAgIGNhc2VOdW1iZXI6IDcsXG4gICAgY29kZTogJ0NBU0UgMDcgXHUyMDIyIEZJTkFMIEFVRElUJyxcbiAgICB0aXRsZTogJ1RoZSBNZW1vcmFibGUgRmxhc2hjYXJkIEZsb3AnLFxuICAgIGRvbWFpbjogJ2hpcmluZycsXG4gICAgZGVhZGxpbmVTZWNvbmRzOiA4NSxcbiAgICBkZWZhdWx0Q2xvY2tPbjogdHJ1ZSxcbiAgICBpbnRyb0NvbmNlcHRzOiBbXSxcbiAgICBzeXN0ZW0xUXVvdGU6ICdcIkxhc3Qgd2VlayBhIDl0aC1ncmFkZXIgZm9yZ290IHRoZWlyIGZsYXNoY2FyZHMgZHVyaW5nIHR1dG9yaW5nXHUyMDE0SSBjYW5ub3QgcmlzayBoaXJpbmcgYW5vdGhlciA5dGgtZ3JhZGVyIVwiJyxcbiAgICBzY2VuYXJpb0JyaWVmOlxuICAgICAgJ1RoZSB0dXRvcmluZyBjZW50ZXIgbmVlZHMgYSBNYXRoIFBlZXIgVHV0b3IuIFNhbSwgYSA5dGgtZ3JhZGVyLCBoYXMgNDAgbG9nZ2VkIHR1dG9yaW5nIGhvdXJzIGFuZCBhIDQuOS81IHN0dWRlbnQgcmF0aW5nLiBIb3dldmVyLCBsYXN0IFR1ZXNkYXkgYSBkaWZmZXJlbnQgOXRoLWdyYWRlciBkcmFtYXRpY2FsbHkgc3BpbGxlZCBjb2ZmZWUgb24gdGhlIG1hdGggZmxhc2hjYXJkcyByaWdodCBpbiBmcm9udCBvZiB0aGUgY29vcmRpbmF0b3IsIHdobyBub3cgd2FudHMgdG8gcmVqZWN0IFNhbS4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzctMScsXG4gICAgICAgIGxhYmVsOiAnTGFzdCBUdWVzZGF5XFwncyBWaXZpZCBNaXNoYXAnLFxuICAgICAgICBkZXRhaWw6ICdBIGNvbXBsZXRlbHkgZGlmZmVyZW50IHN0dWRlbnQgc3BpbGxlZCBjb2ZmZWUgb24gZmxhc2hjYXJkc1x1MjAxNGl0IHdhcyBtZXNzeSBhbmQgdW5mb3JnZXR0YWJsZS4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgT25lIGZyZXNoLCB2aXZpZCBtZW1vcnkgaXMgZGlzdG9ydGluZyB0aGUgY29vcmRpbmF0b3JcXCdzIGp1ZGdtZW50LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M3LTInLFxuICAgICAgICBsYWJlbDogJ1R1dG9yaW5nIENlbnRlciBUcmFjayBSZWNvcmQnLFxuICAgICAgICBkZXRhaWw6ICdPdXQgb2YgNTAgbmludGgtZ3JhZGUgdHV0b3JzIHRoaXMgeWVhciwgNDggZWFybmVkIDQuNSsgcmF0aW5nczsgU2FtIGhhcyA0MCBmbGF3bGVzcyBob3Vycy4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogZmFsc2UsXG4gICAgICAgIGFuYWx5c3ROb3RlOiAnQ29yZSBFdmlkZW5jZSEgQm90aCBncm91cCBkYXRhICg5NiUgcmVsaWFibGUpIGFuZCBTYW1cXCdzIG93biByZWNvcmQgYXJlIHN0ZWxsYXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzctMycsXG4gICAgICAgIGxhYmVsOiAnVHV0b3JpbmcgUm9vbSBXaGl0ZWJvYXJkIE1hcmtlcnMnLFxuICAgICAgICBkZXRhaWw6ICdUaGUgbWF0aCByb29tIHJlY2VudGx5IHN3aXRjaGVkIHRvIGxvdy1vZG9yIGJsdWUgbWFya2Vycy4nLFxuICAgICAgICBpc01pc2RpcmVjdGlvbjogdHJ1ZSxcbiAgICAgICAgYW5hbHlzdE5vdGU6ICdSZWQgSGVycmluZyEgVG90YWxseSB1bnJlbGF0ZWQgdG8gaGlyaW5nIGZhaXJuZXNzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdEJpYXM6ICdhdmFpbGFiaWxpdHknLFxuICAgIGNoZWNrbGlzdDogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M3LWsxJyxcbiAgICAgICAgdGV4dDogJ1JlY29nbml6ZSB0aGF0IG9uZSB2aXZpZCBtZW1vcnkgZnJvbSBsYXN0IFR1ZXNkYXkgZG9lcyBub3QgcmVwcmVzZW50IGFsbCA1MCB0dXRvcnMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBjb2FjaFRpcDogJ01hc3Rlci1sZXZlbCBTeXN0ZW0gMiB0aGlua2luZyEgUmVjZW50IGRyYW1hdGljIGV2ZW50cyBmZWVsIGJpZ2dlciB0aGFuIHRoZXkgYXJlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M3LWsyJyxcbiAgICAgICAgdGV4dDogJ1VzZSB0aGUgQmFzZS1SYXRlIGRhdGEgKDQ4LzUwIHN0cm9uZyB0dXRvcnMpIGFuZCBTYW1cXCdzIHBlcnNvbmFsIDQwLWhvdXIgbG9nLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgY29hY2hUaXA6ICdZZXMhIEZ1bGwgZGF0YSBhbmQgaW5kaXZpZHVhbCBldmlkZW5jZSBiZWF0IGEgc2luZ2xlIGZyZXNoIGFuZWNkb3RlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M3LWszJyxcbiAgICAgICAgdGV4dDogJ0JhbiBhbGwgOXRoLWdyYWRlIGFwcGxpY2FudHMgc28gdGhlIGNvZmZlZSBzcGlsbCBuZXZlciBoYXBwZW5zIGFnYWluLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGNvYWNoVGlwOiAnT3ZlcnJlYWN0aW5nIHRvIG9uZSBtZW1vcmFibGUgaW5jaWRlbnQgaXMgdGhlIGNsYXNzaWMgQXZhaWxhYmlsaXR5IEhldXJpc3RpYyEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRvb2xEYXRhOiB7XG4gICAgICB0b29sSWQ6ICdiYXNlX3JhdGVfY2FsYycsXG4gICAgICB0aXRsZTogJ1R1dG9yIFJlbGlhYmlsaXR5IEJhc2UtUmF0ZSBHcmlkJyxcbiAgICAgIHByb21wdDogJ0NoZWNrIGhvdyA5dGgtZ3JhZGUgdHV0b3JzIGFjdHVhbGx5IHBlcmZvcm0gYWNyb3NzIHRoZSB3aG9sZSBzY2hvb2wgeWVhci4nLFxuICAgICAgYmVmb3JlTGFiZWw6ICdTeXN0ZW0gMSBWaXZpZCBNZW1vcnknLFxuICAgICAgYmVmb3JlVGV4dDogJ1wiQWxsIEkgY2FuIHBpY3R1cmUgaXMgdGhhdCBjb2ZmZWUtc29ha2VkIGZsYXNoY2FyZCBkaXNhc3RlciBmcm9tIFR1ZXNkYXkhXCInLFxuICAgICAgYWZ0ZXJMYWJlbDogJ1N5c3RlbSAyIEZ1bGwtWWVhciBEYXRhJyxcbiAgICAgIGFmdGVyVGV4dDogJzQ4IG9mIDUwICg5NiUpIG5pbnRoLWdyYWRlIHR1dG9ycyBlYXJuZWQgNC41KyByYXRpbmdzXHUyMDE0YW5kIFNhbSBoYXMgNDAgdG9wLXJhdGVkIGhvdXJzIScsXG4gICAgICB0YWtlYXdheTogJ09uZSBtZW1vcmFibGUgZmxvcCBpcyBqdXN0IDIlIG9mIHRoZSBzdG9yeS4gU2FtIGlzIGhpcmVkIScsXG4gICAgICBiYXNlUmF0ZVBlcmNlbnQ6IDk2LFxuICAgICAgYmFzZVJhdGVDYXB0aW9uOiAnOTYlIG9mIDl0aC1ncmFkZSB0dXRvcnMgKDQ4IG9mIDUwKSBlYXJuZWQgdG9wIHJhdGluZ3MnLFxuICAgIH0sXG4gICAgc3VjY2Vzc1N1bW1hcnk6XG4gICAgICAnRmluYWwgQXVkaXQgQ29tcGxldGUhIFlvdSBjYXVnaHQgaG93IG9uZSB2aXZpZCwgcmVjZW50IG1pc2hhcCBoaWphY2tlZCB0aGUgY29vcmRpbmF0b3JcXCdzIG1lbW9yeSwgYW5kIHVzZWQgZnVsbC15ZWFyIGRhdGEgdG8gbWFrZSBhIGZhaXIgaGlyZS4nLFxuICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgJ1doZW5ldmVyIG9uZSByZWNlbnQgZGlzYXN0ZXIgbWFrZXMgeW91IHdhbnQgdG8gc2F5IFwiTmV2ZXIgYWdhaW4hXCIsIHpvb20gb3V0IGFuZCBjaGVjayB0aGUgd2hvbGUgdHJhY2sgcmVjb3JkLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IEFuYWx5c3RSYW5rLCBCaWFzSWQsIENvbmNlcHRFeHBsYW5hdGlvbiwgQ29uY2VwdElkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQklBU19MSVNUOiB7IGlkOiBCaWFzSWQ7IG5hbWU6IHN0cmluZzsgc2hvcnRUYWc6IHN0cmluZyB9W10gPSBbXG4gIHsgaWQ6ICdhbmNob3JpbmcnLCBuYW1lOiAnQW5jaG9yaW5nJywgc2hvcnRUYWc6ICdGaXJzdCBudW1iZXIgcHVsbHMgeW91JyB9LFxuICB7IGlkOiAnZnJhbWluZycsIG5hbWU6ICdGcmFtaW5nJywgc2hvcnRUYWc6ICdXb3JkaW5nIHNwaW5zIHRoZSBmYWN0cycgfSxcbiAgeyBpZDogJ3N1bmtfY29zdCcsIG5hbWU6ICdTdW5rIENvc3QnLCBzaG9ydFRhZzogJ0NoYXNpbmcgcGFzdCBzcGVuZGluZycgfSxcbiAgeyBpZDogJ2F2YWlsYWJpbGl0eScsIG5hbWU6ICdBdmFpbGFiaWxpdHknLCBzaG9ydFRhZzogJ1ZpdmlkIHN0b3J5IGZlZWxzIGNvbW1vbicgfSxcbiAgeyBpZDogJ3JlcHJlc2VudGF0aXZlbmVzcycsIG5hbWU6ICdSZXByZXNlbnRhdGl2ZW5lc3MnLCBzaG9ydFRhZzogJ0p1ZGdpbmcgYnkgc3RlcmVvdHlwZXMnIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFeHBsYW5hdGlvbj4gPSB7XG4gIGR1YWxfdHJhY2s6IHtcbiAgICBpZDogJ2R1YWxfdHJhY2snLFxuICAgIGJhZGdlOiAnQ09SRSBSVUxFJyxcbiAgICB0cmFjazogJ3N5c3RlbTInLFxuICAgIHRpdGxlOiAnU3lzdGVtIDEgdnMuIFN5c3RlbSAyIFRoaW5raW5nJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnWW91ciBicmFpbiBydW5zIG9uIHR3byB0cmFja3MhIFN5c3RlbSAxICh3YXJtIGNvcmFsKSBpcyBmYXN0LCBhdXRvbWF0aWMgZ3V0IGZlZWxpbmdcdTIwMTRncmVhdCBmb3IgZG9kZ2luZyBhIGZseWluZyBiYWxsLCBidXQgZWFzaWx5IHRyaWNrZWQgYnkgc2hvcnRjdXRzLiBTeXN0ZW0gMiAoY29vbCB0ZWFsKSBpcyBzbG93LCBjYXJlZnVsIGRldGVjdGl2ZSB0aGlua2luZyB0aGF0IGNoZWNrcyB0aGUgZmFjdHMuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnU2VlaW5nIGEgaHVnZSBcIjcwJSBPRkYhXCIgc2lnbiBtYWtlcyBTeXN0ZW0gMSBzaG91dCBcIkJ1eSBpdCBub3chXCIgU3lzdGVtIDIgcGF1c2VzIHRvIGFzaywgXCJXYWl0XHUyMDE0ZG8gSSBhY3R1YWxseSBuZWVkIHRoaXMsIGFuZCBpcyB0aGUgcHJpY2UgcmVhbGx5IGZhaXI/XCInLFxuICAgIGRlYmlhc1RpcDpcbiAgICAgICdXaGVuZXZlciBhIGNob2ljZSBpbnZvbHZlcyBtb25leSwgaGVhbHRoLCBvciBmYWlybmVzcywgc3dpdGNoIG9uIFN5c3RlbSAyIGFuZCBydW4geW91ciBjaGVja2xpc3QgYmVmb3JlIGRlY2lkaW5nLicsXG4gIH0sXG4gIGFuY2hvcmluZzoge1xuICAgIGlkOiAnYW5jaG9yaW5nJyxcbiAgICBiYWRnZTogJ1NZU1RFTSAxIFNIT1JUQ1VUJyxcbiAgICB0cmFjazogJ3N5c3RlbTEnLFxuICAgIHRpdGxlOiAnQW5jaG9yaW5nIEhldXJpc3RpYycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FuY2hvcmluZyBoYXBwZW5zIHdoZW4gdGhlIHZlcnkgZmlyc3QgbnVtYmVyIHlvdSBzZWUgYWN0cyBsaWtlIGEgaGVhdnkgc2hpcCBhbmNob3IsIHB1bGxpbmcgeW91ciBlc3RpbWF0ZSB0b3dhcmQgaXRcdTIwMTRldmVuIGlmIHRoYXQgZmlyc3QgbnVtYmVyIGlzIHRvdGFsbHkgbWFkZSB1cCBvciBpbmZsYXRlZCEnLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdBIHNuZWFrZXIgdGFnIHNheXMgXCJXYXMgJDMwMCwgTm93ICQxNjAhXCIgRXZlbiBpZiB0aGUgc25lYWtlcnMgYXJlIHJlYWxseSB3b3J0aCAkOTAsIHRoZSAkMzAwIGFuY2hvciBtYWtlcyAkMTYwIGZlZWwgbGlrZSBhIGJhcmdhaW4uJyxcbiAgICBkZWJpYXNUaXA6XG4gICAgICAnSWdub3JlIHRoZSBmaXJzdCBcInN1Z2dlc3RlZFwiIG9yIFwid2FzXCIgcHJpY2UuIExvb2sgdXAgaW5kZXBlbmRlbnQgcHJpY2VzIGZyb20gb3RoZXIgc3RvcmVzIHRvIHNldCB5b3VyIG93biBmYWlyIGJlbmNobWFyay4nLFxuICB9LFxuICBmcmFtaW5nOiB7XG4gICAgaWQ6ICdmcmFtaW5nJyxcbiAgICBiYWRnZTogJ1NZU1RFTSAxIFNIT1JUQ1VUJyxcbiAgICB0cmFjazogJ3N5c3RlbTEnLFxuICAgIHRpdGxlOiAnRnJhbWluZyBFZmZlY3QnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdGcmFtaW5nIG1lYW5zIHJlYWN0aW5nIGRpZmZlcmVudGx5IHRvIHRoZSBleGFjdCBzYW1lIGZhY3RzIGRlcGVuZGluZyBvbiB3aGV0aGVyIHRoZXkgYXJlIGRyZXNzZWQgdXAgaW4gcG9zaXRpdmUgd29yZHMgKFwiOTAlIHN1Y2Nlc3MhXCIpIG9yIHNjYXJ5IG5lZ2F0aXZlIHdvcmRzIChcIjEwJSBmYWlsdXJlIVwiKS4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdZb2d1cnQgbGFiZWxlZCBcIjkwJSBGYXQtRnJlZVwiIHNvdW5kcyBtdWNoIGhlYWx0aGllciB0aGFuIFwiQ29udGFpbnMgMTAlIEZhdCxcIiBldmVuIHRob3VnaCBib3RoIGN1cHMgaGF2ZSB0aGUgZXhhY3Qgc2FtZSBudXRyaXRpb24hJyxcbiAgICBkZWJpYXNUaXA6XG4gICAgICAnRmxpcCB0aGUgZnJhbWUhIFJld3JpdGUgdGhlIGNsYWltIGluIHRoZSBvcHBvc2l0ZSB3YXkgKGdhaW4gXHUyMTk0IGxvc3MpIHRvIHNlZSBpZiB0aGUgZGVhbCBzdGlsbCBsb29rcyBnb29kLicsXG4gIH0sXG4gIHN1bmtfY29zdDoge1xuICAgIGlkOiAnc3Vua19jb3N0JyxcbiAgICBiYWRnZTogJ1NZU1RFTSAxIFNIT1JUQ1VUJyxcbiAgICB0cmFjazogJ3N5c3RlbTEnLFxuICAgIHRpdGxlOiAnU3VuayBDb3N0IEZhbGxhY3knLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIFwic3VuayBjb3N0XCIgaXMgdGltZSwgbW9uZXksIG9yIGVmZm9ydCB5b3UgYWxyZWFkeSBzcGVudCBhbmQgY2Fubm90IGdldCBiYWNrLiBUaGUgdHJhcCBpcyBzdGlja2luZyB3aXRoIGEgbWlzZXJhYmxlIG9yIGJhZCBjaG9pY2UganVzdCBzbyB5b3UgZG8gbm90IGZlZWwgbGlrZSB5b3Ugd2FzdGVkIHRoZSBwYXN0LicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0tlZXBpbmcgb24gd2F0Y2hpbmcgYSBib3JpbmcgMi1ob3VyIG1vdmllIHlvdSBoYXRlIGp1c3QgYmVjYXVzZSB5b3UgYWxyZWFkeSBwYWlkIGZvciB0aGUgdGlja2V0XHUyMDE0bG9zaW5nIGJvdGggeW91ciBtb25leSBBTkQgeW91ciBmcmVlIHRpbWUuJyxcbiAgICBkZWJpYXNUaXA6XG4gICAgICAnQXNrIHlvdXJzZWxmOiBcIklmIEkgaGFkIG5vdCBzcGVudCBhbnl0aGluZyB5ZXQsIHdvdWxkIEkgY2hvb3NlIHRoaXMgdG9kYXk/XCIgQmFzZSB5b3VyIGRlY2lzaW9uIG9ubHkgb24gZnV0dXJlIHZhbHVlLicsXG4gIH0sXG4gIGF2YWlsYWJpbGl0eToge1xuICAgIGlkOiAnYXZhaWxhYmlsaXR5JyxcbiAgICBiYWRnZTogJ1NZU1RFTSAxIFNIT1JUQ1VUJyxcbiAgICB0cmFjazogJ3N5c3RlbTEnLFxuICAgIHRpdGxlOiAnQXZhaWxhYmlsaXR5IEhldXJpc3RpYycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1lvdXIgYnJhaW4ganVkZ2VzIGhvdyBsaWtlbHkgc29tZXRoaW5nIGlzIGJ5IGhvdyBlYXNpbHkgYSBkcmFtYXRpYyBtZW1vcnkgb3IgdmlyYWwgbmV3cyBzdG9yeSBwb3BzIGludG8geW91ciBoZWFkXHUyMDE0bWFraW5nIHJhcmUsIHNjYXJ5IGV2ZW50cyBmZWVsIHdheSBtb3JlIGNvbW1vbiB0aGFuIHRoZXkgcmVhbGx5IGFyZS4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdBZnRlciB3YXRjaGluZyBhIHZpcmFsIGNsaXAgYWJvdXQgYSBzaGFyayBzaWdodGluZywgYSBzd2ltbWVyIHBhbmljcyBhdCB0aGUgYmVhY2ggZXZlbiB0aG91Z2ggZ2V0dGluZyBzdW5idXJuZWQgb3Igc2xpcHBpbmcgb24gd2V0IHN0YWlycyBpcyB0aG91c2FuZHMgb2YgdGltZXMgbW9yZSBsaWtlbHkuJyxcbiAgICBkZWJpYXNUaXA6XG4gICAgICAnUGF1c2Ugd2hlbiBhIHN0b3J5IGZlZWxzIHN1cGVyIHZpdmlkIG9yIHNjYXJ5LiBDaGVjayByZWFsIHN0YXRpc3RpY3MgYW5kIHRvdGFsIG51bWJlcnMgaW5zdGVhZCBvZiBvbmUgdmlyYWwgaGVhZGxpbmUuJyxcbiAgfSxcbiAgcmVwcmVzZW50YXRpdmVuZXNzOiB7XG4gICAgaWQ6ICdyZXByZXNlbnRhdGl2ZW5lc3MnLFxuICAgIGJhZGdlOiAnU1lTVEVNIDEgU0hPUlRDVVQnLFxuICAgIHRyYWNrOiAnc3lzdGVtMScsXG4gICAgdGl0bGU6ICdSZXByZXNlbnRhdGl2ZW5lc3MgSGV1cmlzdGljJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnSnVkZ2luZyBzb21lb25lIG9yIHNvbWV0aGluZyBieSBob3cgY2xvc2VseSB0aGV5IG1hdGNoIGEgbWVudGFsIHN0ZXJlb3R5cGUgb3IgXCJsb29rIHRoZSBwYXJ0LFwiIHdoaWxlIGlnbm9yaW5nIHRoZSByZWFsIGJhY2tncm91bmQgb2RkcyAoY2FsbGVkIGJhc2UgcmF0ZXMpIG9yIGFjdHVhbCB0cmFjayByZWNvcmQuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnQXNzdW1pbmcgYSB0YWxsIHN0dWRlbnQgd2VhcmluZyBhIGplcnNleSBtdXN0IGJlIHRoZSB0ZWFtIGNhcHRhaW4gaW5zdGVhZCBvZiBjaGVja2luZyB3aG8gYWN0dWFsbHkgbGVhZHMgcHJhY3RpY2UgYW5kIGtub3dzIHRoZSBwbGF5cy4nLFxuICAgIGRlYmlhc1RpcDpcbiAgICAgICdMb29rIHBhc3Qgc3VyZmFjZSBhcHBlYXJhbmNlcyBhbmQgc3RlcmVvdHlwZXMuIENoZWNrIGFjdHVhbCBldmlkZW5jZSwgc2tpbGwgcmVjb3JkcywgYW5kIGJhc2UgcmF0ZXMuJyxcbiAgfSxcbiAgY29zdF9iZW5lZml0X3NoZWV0OiB7XG4gICAgaWQ6ICdjb3N0X2JlbmVmaXRfc2hlZXQnLFxuICAgIGJhZGdlOiAnQU5BTFlTVCBUT09MIFVOTE9DS0VEJyxcbiAgICB0cmFjazogJ3Rvb2wnLFxuICAgIHRpdGxlOiAnQ29zdC1CZW5lZml0IENvbXBhcmlzb24gU2hlZXQnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHJlYWwtd29ybGQgZGVjaXNpb24gd29ya3NoZWV0IHRoYXQgc2VwYXJhdGVzIHBhc3QgXCJzdW5rXCIgZXhwZW5zZXMgZnJvbSBmdXR1cmUgZ2FpbnMgYW5kIGNvc3RzXHUyMDE0c28geW91IG9ubHkgd2VpZ2ggd2hhdCBoYXBwZW5zIG5leHQuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnRmFtaWxpZXMgYW5kIGJ1c2luZXNzZXMgdXNlIGNvc3QtYmVuZWZpdCBzaGVldHMgdG8gZGVjaWRlIHdoZXRoZXIgdG8gcmVwYWlyIGFuIG9sZCBiaWtlIG9yIGJ1eSBhIHJlbGlhYmxlIHJlcGxhY2VtZW50LicsXG4gICAgZGViaWFzVGlwOlxuICAgICAgJ09wZW4gdGhlIFwiQW5hbHlzdCBUb29sc1wiIHRhYiBpbnNpZGUgeW91ciBDYXNlIEZpbGUgdG8gc3RyaXAgYXdheSBzdW5rIGNvc3RzIGFuZCBjb21wYXJlIHJlYWwgZnV0dXJlIG91dGNvbWVzIScsXG4gIH0sXG4gIGJhc2VfcmF0ZV9jYWxjOiB7XG4gICAgaWQ6ICdiYXNlX3JhdGVfY2FsYycsXG4gICAgYmFkZ2U6ICdBTkFMWVNUIFRPT0wgVU5MT0NLRUQnLFxuICAgIHRyYWNrOiAndG9vbCcsXG4gICAgdGl0bGU6ICdCYXNlLVJhdGUgQ2FsY3VsYXRvcicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgcHJvYmFiaWxpdHkgdG9vbCB0aGF0IHNob3dzIGhvdyBjb21tb24gc29tZXRoaW5nIHJlYWxseSBpcyBhY3Jvc3MgYSB3aG9sZSBncm91cCAodGhlIFwiYmFzZSByYXRlXCIpIGJlZm9yZSB5b3UgbGV0IG9uZSBzdGVyZW90eXBlIG9yIGhlYWRsaW5lIHN0ZWVyIHlvdXIganVkZ21lbnQuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnRG9jdG9ycyBjaGVjayBob3cgY29tbW9uIGZsdSB2cy4gcmFyZSBjb25kaXRpb25zIGFyZSBpbiB3aW50ZXIgYmVmb3JlIG9yZGVyaW5nIHVudXN1YWwgdGVzdHMuJyxcbiAgICBkZWJpYXNUaXA6XG4gICAgICAnT3BlbiB0aGUgXCJBbmFseXN0IFRvb2xzXCIgdGFiIGluc2lkZSB5b3VyIENhc2UgRmlsZSB0byB2aXN1YWxpemUgdGhlIHJlYWwgMTAwLXBlcnNvbiBvZGRzIGdyaWQhJyxcbiAgfSxcbiAgYmxpbmRfcmV2aWV3X2ZpbHRlcjoge1xuICAgIGlkOiAnYmxpbmRfcmV2aWV3X2ZpbHRlcicsXG4gICAgYmFkZ2U6ICdBTkFMWVNUIFRPT0wgVU5MT0NLRUQnLFxuICAgIHRyYWNrOiAndG9vbCcsXG4gICAgdGl0bGU6ICdCbGluZC1SZXZpZXcgRmlsdGVyJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBmYWlybmVzcyB0b29sIHVzZWQgYnkgb3JjaGVzdHJhcywgc2Nob29scywgYW5kIGhpcmluZyB0ZWFtcyB0aGF0IGhpZGVzIGRpc3RyYWN0aW5nIHBlcnNvbmFsIHRyYWl0cyAob3V0Zml0cywgbmFtZXMsIG9yIHBhc3QgcGF5KSBzbyBldmVyeW9uZSBpcyBqdWRnZWQgc3RyaWN0bHkgb24gcmVhbCB3b3JrLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1N5bXBob255IG9yY2hlc3RyYXMgaG9sZCBhdWRpdGlvbnMgYmVoaW5kIGEgY3VydGFpbiBzbyBqdWRnZXMgaGVhciBvbmx5IHRoZSBtdXNpYywgbm90IHdobyBpcyBwbGF5aW5nLicsXG4gICAgZGViaWFzVGlwOlxuICAgICAgJ09wZW4gdGhlIFwiQW5hbHlzdCBUb29sc1wiIHRhYiB0byBhcHBseSB0aGUgQmxpbmQtUmV2aWV3IEZpbHRlciBhbmQgY29tcGFyZSBwdXJlIHBlcmZvcm1hbmNlIGRhdGEhJyxcbiAgfSxcbiAgZGVhZGxpbmVfY2xvY2s6IHtcbiAgICBpZDogJ2RlYWRsaW5lX2Nsb2NrJyxcbiAgICBiYWRnZTogJ05FVyBDSEFMTEVOR0UnLFxuICAgIHRyYWNrOiAnY2xvY2snLFxuICAgIHRpdGxlOiAnRGVhZGxpbmUgUHJlc3N1cmUgQ2xvY2snLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdSZWFsLXdvcmxkIGRlY2lzaW9ucyBvZnRlbiBoYXBwZW4gdW5kZXIgYSB0aWNraW5nIGNsb2NrISBUaW1lIHByZXNzdXJlIHB1c2hlcyB5b3VyIGJyYWluIHRvd2FyZCBmYXN0IFN5c3RlbSAxIHNob3J0Y3V0c1x1MjAxNHlvdXIgam9iIGlzIHRvIHN0YXkgY2FsbSBhbmQgc3RpbGwgcnVuIFN5c3RlbSAyLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0EgXCJTYWxlIGVuZHMgaW4gNSBtaW51dGVzIVwiIGNvdW50ZG93biBvciBhIGJ1c3kgZG9jdG9yXFwncyB3YWl0aW5nIHJvb20gY2FuIHJ1c2ggcGVvcGxlIGludG8gc25hcCBqdWRnbWVudHMuJyxcbiAgICBkZWJpYXNUaXA6XG4gICAgICAnQmVhdCB0aGUgY2xvY2sgZm9yIGEgU3BlZWQgQ2FsaWJyYXRpb24gYm9udXNcdTIwMTRvciB0b2dnbGUgdGhlIERlYWRsaW5lIENsb2NrIE9GRiBpbiB0aGUgdG9wIGJhciBhbnl0aW1lIGZvciByZWxheGVkIHByYWN0aWNlIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQU5BTFlTVF9SQU5LUzogQW5hbHlzdFJhbmtbXSA9IFtcbiAge1xuICAgIGlkOiAnanVuaW9yJyxcbiAgICB0aXRsZTogJ0p1bmlvciBPYnNlcnZlcicsXG4gICAgbWluU2NvcmU6IDAsXG4gICAgdGFnbGluZTogJ0xlYXJuaW5nIHRvIHNwb3QgZmFzdCBTeXN0ZW0gMSBzaG9ydGN1dHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3BvdHRlcicsXG4gICAgdGl0bGU6ICdCaWFzIFNwb3R0ZXInLFxuICAgIG1pblNjb3JlOiAxNTAsXG4gICAgdGFnbGluZTogJ0NhdGNoaW5nIGNvbnN1bWVyIHRyYXBzIGJlZm9yZSB0aGV5IGhvb2sgeW91LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2F1ZGl0b3InLFxuICAgIHRpdGxlOiAnU3lzdGVtLTIgQXVkaXRvcicsXG4gICAgbWluU2NvcmU6IDM1MCxcbiAgICB0YWdsaW5lOiAnQXBwbHlpbmcgcmVhbCB0b29scyB0byBtZWRpY2FsIGFuZCBldmVyeWRheSBldmlkZW5jZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzZW5pb3InLFxuICAgIHRpdGxlOiAnU2VuaW9yIERlY2lzaW9uIEFuYWx5c3QnLFxuICAgIG1pblNjb3JlOiA2MDAsXG4gICAgdGFnbGluZTogJ0Rpc2FybWluZyBjb21wbGV4IGhpcmluZyBhbmQgc3RhdGlzdGljYWwgdHJhcHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hpZWYnLFxuICAgIHRpdGxlOiAnQ2hpZWYgQ2FsaWJyYXRpb24gT2ZmaWNlcicsXG4gICAgbWluU2NvcmU6IDg1MCxcbiAgICB0YWdsaW5lOiAnTWFzdGVyIG9mIGNhbG0sIGZhaXIsIGV2aWRlbmNlLWJhc2VkIHRoaW5raW5nIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UmFua0ZvclNjb3JlKHNjb3JlOiBudW1iZXIpOiBBbmFseXN0UmFuayB7XG4gIGxldCBjdXJyZW50ID0gQU5BTFlTVF9SQU5LU1swXTtcbiAgZm9yIChjb25zdCByYW5rIG9mIEFOQUxZU1RfUkFOS1MpIHtcbiAgICBpZiAoc2NvcmUgPj0gcmFuay5taW5TY29yZSkge1xuICAgICAgY3VycmVudCA9IHJhbms7XG4gICAgfVxuICB9XG4gIHJldHVybiBjdXJyZW50O1xufVxuIiwgImltcG9ydCB7XG4gIGRlbGV0ZVN0YXRlLFxuICBsb2FkU3RhdGUsXG4gIHJlZ2lzdGVyQXV0b1NhdmUsXG4gIHNhdmVTdGF0ZSxcbn0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDQVNFUyB9IGZyb20gJy4vZGF0YS9jYXNlcyc7XG5pbXBvcnQgeyBnZXRSYW5rRm9yU2NvcmUgfSBmcm9tICcuL2RhdGEvZ2xvc3NhcnknO1xuaW1wb3J0IHtcbiAgQmlhc0lkLFxuICBDYXNlRmlsZSxcbiAgQ29uY2VwdElkLFxuICBGb2xkZXJUYWIsXG4gIFNhdmVEYXRhLFxuICBUb29sSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjYnJfc2F2ZV92MSc7XG5jb25zdCBISUdIX1NDT1JFX0tFWSA9ICdjYnJfaGlnaF9zY29yZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHNjb3JlOiAwLFxuICBjb21wbGV0ZWRDYXNlczogW10sXG4gIHJlc3VsdHM6IHt9LFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB1bmxvY2tlZFRvb2xzOiBbXSxcbiAgY2xvY2tFbmFibGVkOiB0cnVlLFxuICBjdXJyZW50Q2FzZUluZGV4OiAwLFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBBdWRpdEZlZWRiYWNrIHtcbiAgb2s6IGJvb2xlYW47XG4gIGhlYWRsaW5lOiBzdHJpbmc7XG4gIGJvZHk6IHN0cmluZztcbiAgY29hY2hIaW50czogc3RyaW5nW107XG4gIHNjb3JlRWFybmVkOiBudW1iZXI7XG4gIHJhbmtVcFRpdGxlPzogc3RyaW5nO1xuICBuZXh0Q2FzZVVubG9ja2VkPzogYm9vbGVhbjtcbiAgYWxsQ29tcGxldGU/OiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVN0YXRlIHtcbiAgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIGhpZ2hTY29yZSA9IDA7XG5cbiAgLy8gUGVyLWNhc2UgYWN0aXZlIHdvcmtzcGFjZSBzdGF0ZVxuICBjdXJyZW50Q2FzZUluZGV4ID0gMDtcbiAgYWN0aXZlVGFiOiBGb2xkZXJUYWIgPSAnYnJpZWYnO1xuICBpbnNwZWN0ZWRDbHVlcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICB0b29sQWN0aXZhdGVkID0gZmFsc2U7XG4gIHNlbGVjdGVkQmlhczogQmlhc0lkIHwgbnVsbCA9IG51bGw7XG4gIGNoZWNrZWRJdGVtcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjYXNlQXR0ZW1wdHMgPSAwO1xuICBjYXNlU3RhbXBlZCA9IGZhbHNlO1xuICBsYXN0RmVlZGJhY2s6IEF1ZGl0RmVlZGJhY2sgfCBudWxsID0gbnVsbDtcblxuICAvLyBFeHBsYW5hdGlvbiBwb3B1cCBxdWV1ZVxuICBjb25jZXB0UXVldWU6IENvbmNlcHRJZFtdID0gW107XG4gIGFjdGl2ZUNvbmNlcHRNb2RhbDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRGVhZGxpbmUgY2xvY2sgcnVudGltZVxuICB0aW1lTGVmdCA9IDA7XG4gIGNsb2NrUnVubmluZyA9IGZhbHNlO1xuICBjbG9ja0V4cGlyZWQgPSBmYWxzZTtcbiAgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gTGlzdGVuZXJzXG4gIHByaXZhdGUgbGlzdGVuZXJzID0gbmV3IFNldDwoKSA9PiB2b2lkPigpO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIHN1YnNjcmliZShmbjogKCkgPT4gdm9pZCk6ICgpID0+IHZvaWQge1xuICAgIHRoaXMubGlzdGVuZXJzLmFkZChmbik7XG4gICAgcmV0dXJuICgpID0+IHRoaXMubGlzdGVuZXJzLmRlbGV0ZShmbik7XG4gIH1cblxuICBub3RpZnkoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBmbiBvZiB0aGlzLmxpc3RlbmVycykgZm4oKTtcbiAgfVxuXG4gIGFzeW5jIGh5ZHJhdGUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPiB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgICAgIGNvbnN0IGhzID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oSElHSF9TQ09SRV9LRVksIDApO1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUoaHMpID8gaHMgOiAwO1xuXG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuc2F2ZSA9IHtcbiAgICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgICAuLi5yYXcsXG4gICAgICAgICAgc2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuc2NvcmUpID8gTnVtYmVyKHJhdy5zY29yZSkgOiAwLFxuICAgICAgICAgIGNvbXBsZXRlZENhc2VzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRDYXNlcylcbiAgICAgICAgICAgID8gcmF3LmNvbXBsZXRlZENhc2VzLmZpbHRlcigoaWQpID0+IENBU0VTLnNvbWUoKGMpID0+IGMuaWQgPT09IGlkKSlcbiAgICAgICAgICAgIDogW10sXG4gICAgICAgICAgcmVzdWx0czpcbiAgICAgICAgICAgIHJhdy5yZXN1bHRzICYmIHR5cGVvZiByYXcucmVzdWx0cyA9PT0gJ29iamVjdCcgPyByYXcucmVzdWx0cyA6IHt9LFxuICAgICAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKSA/IHJhdy5zZWVuQ29uY2VwdHMgOiBbXSxcbiAgICAgICAgICB1bmxvY2tlZFRvb2xzOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZFRvb2xzKVxuICAgICAgICAgICAgPyByYXcudW5sb2NrZWRUb29sc1xuICAgICAgICAgICAgOiBbXSxcbiAgICAgICAgICBjbG9ja0VuYWJsZWQ6XG4gICAgICAgICAgICB0eXBlb2YgcmF3LmNsb2NrRW5hYmxlZCA9PT0gJ2Jvb2xlYW4nID8gcmF3LmNsb2NrRW5hYmxlZCA6IHRydWUsXG4gICAgICAgICAgY3VycmVudENhc2VJbmRleDogTnVtYmVyLmlzRmluaXRlKHJhdy5jdXJyZW50Q2FzZUluZGV4KVxuICAgICAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihDQVNFUy5sZW5ndGggLSAxLCBOdW1iZXIocmF3LmN1cnJlbnRDYXNlSW5kZXgpKSlcbiAgICAgICAgICAgIDogMCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuc2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIH1cblxuICAgIHRoaXMuY3VycmVudENhc2VJbmRleCA9IHRoaXMuc2F2ZS5jdXJyZW50Q2FzZUluZGV4O1xuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBbU0FWRV9LRVldOiB0aGlzLnNhdmUsXG4gICAgICAgIFtISUdIX1NDT1JFX0tFWV06IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNhdmUuc2NvcmUpLFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBwZXJzaXN0KCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZS5jdXJyZW50Q2FzZUluZGV4ID0gdGhpcy5jdXJyZW50Q2FzZUluZGV4O1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2F2ZS5zY29yZSk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gICAgdm9pZCBzYXZlU3RhdGUoSElHSF9TQ09SRV9LRVksIHRoaXMuaGlnaFNjb3JlKTtcbiAgfVxuXG4gIGFzeW5jIHJlc2V0UHJvZ3Jlc3MoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5zYXZlID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gICAgdGhpcy5jdXJyZW50Q2FzZUluZGV4ID0gMDtcbiAgICBhd2FpdCBkZWxldGVTdGF0ZShTQVZFX0tFWSk7XG4gICAgdGhpcy5zdGFydENhc2UoMCk7XG4gIH1cblxuICBnZXQgY3VycmVudENhc2UoKTogQ2FzZUZpbGUge1xuICAgIHJldHVybiBDQVNFU1t0aGlzLmN1cnJlbnRDYXNlSW5kZXhdID8/IENBU0VTWzBdO1xuICB9XG5cbiAgZ2V0IG1heFVubG9ja2VkSW5kZXgoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5taW4oQ0FTRVMubGVuZ3RoIC0gMSwgdGhpcy5zYXZlLmNvbXBsZXRlZENhc2VzLmxlbmd0aCk7XG4gIH1cblxuICBnZXQgcmFuaygpIHtcbiAgICByZXR1cm4gZ2V0UmFua0ZvclNjb3JlKHRoaXMuc2F2ZS5zY29yZSk7XG4gIH1cblxuICBnZXQgY2FsaWJyYXRpb25QY3QoKTogbnVtYmVyIHtcbiAgICBjb25zdCBjb21wbGV0ZWQgPSBPYmplY3QudmFsdWVzKHRoaXMuc2F2ZS5yZXN1bHRzKS5maWx0ZXIoKHIpID0+IHIuY29tcGxldGVkKTtcbiAgICBpZiAoY29tcGxldGVkLmxlbmd0aCA9PT0gMCkgcmV0dXJuIDEwMDtcbiAgICBjb25zdCB0b3RhbEF0dGVtcHRzID0gY29tcGxldGVkLnJlZHVjZSgoc3VtLCByKSA9PiBzdW0gKyBNYXRoLm1heCgxLCByLmF0dGVtcHRzKSwgMCk7XG4gICAgcmV0dXJuIE1hdGgubWF4KDQwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKGNvbXBsZXRlZC5sZW5ndGggLyB0b3RhbEF0dGVtcHRzKSAqIDEwMCkpKTtcbiAgfVxuXG4gIC8qKiBSZXR1cm5zIDEuLjQgb24gQ2FzZSAwIHR1dG9yaWFsIHRvIGd1aWRlIHRoZSBwbGF5ZXIgc3RlcCBieSBzdGVwLCBvciAwIG91dHNpZGUgdHV0b3JpYWwgKi9cbiAgZ2V0IHR1dG9yaWFsU3RlcCgpOiBudW1iZXIge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGlmICghYy5pc1R1dG9yaWFsIHx8IHRoaXMuY2FzZVN0YW1wZWQpIHJldHVybiAwO1xuICAgIGlmICh0aGlzLmluc3BlY3RlZENsdWVzLnNpemUgPT09IDApIHJldHVybiAxO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkQmlhcyAhPT0gYy5jb3JyZWN0QmlhcykgcmV0dXJuIDI7XG4gICAgY29uc3QgY29ycmVjdElkcyA9IGMuY2hlY2tsaXN0LmZpbHRlcigoaSkgPT4gaS5pc0NvcnJlY3QpLm1hcCgoaSkgPT4gaS5pZCk7XG4gICAgY29uc3Qgd3JvbmdDaGVja2VkID0gYy5jaGVja2xpc3Quc29tZSgoaSkgPT4gIWkuaXNDb3JyZWN0ICYmIHRoaXMuY2hlY2tlZEl0ZW1zLmhhcyhpLmlkKSk7XG4gICAgY29uc3QgYWxsQ29ycmVjdENoZWNrZWQgPSBjb3JyZWN0SWRzLmV2ZXJ5KChpZCkgPT4gdGhpcy5jaGVja2VkSXRlbXMuaGFzKGlkKSk7XG4gICAgaWYgKCFhbGxDb3JyZWN0Q2hlY2tlZCB8fCB3cm9uZ0NoZWNrZWQpIHJldHVybiAzO1xuICAgIHJldHVybiA0O1xuICB9XG5cbiAgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBjb25zdCBuZXh0SW5jb21wbGV0ZSA9IENBU0VTLmZpbmRJbmRleChcbiAgICAgIChjKSA9PiAhdGhpcy5zYXZlLmNvbXBsZXRlZENhc2VzLmluY2x1ZGVzKGMuaWQpXG4gICAgKTtcbiAgICBjb25zdCBzdGFydElkeCA9IG5leHRJbmNvbXBsZXRlID49IDAgPyBuZXh0SW5jb21wbGV0ZSA6IDA7XG4gICAgdGhpcy5zdGFydENhc2Uoc3RhcnRJZHgpO1xuICB9XG5cbiAgc3RhcnRDYXNlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oQ0FTRVMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmN1cnJlbnRDYXNlSW5kZXggPSBjbGFtcGVkO1xuICAgIHRoaXMuc2F2ZS5jdXJyZW50Q2FzZUluZGV4ID0gY2xhbXBlZDtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIHRoaXMuYWN0aXZlVGFiID0gJ2JyaWVmJztcbiAgICB0aGlzLmluc3BlY3RlZENsdWVzLmNsZWFyKCk7XG4gICAgdGhpcy50b29sQWN0aXZhdGVkID0gZmFsc2U7XG4gICAgdGhpcy5zZWxlY3RlZEJpYXMgPSBudWxsO1xuICAgIHRoaXMuY2hlY2tlZEl0ZW1zLmNsZWFyKCk7XG4gICAgdGhpcy5jYXNlQXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuY2FzZVN0YW1wZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RGZWVkYmFjayA9IG51bGw7XG5cbiAgICBpZiAoYy51bmxvY2tlZFRvb2wgJiYgIXRoaXMuc2F2ZS51bmxvY2tlZFRvb2xzLmluY2x1ZGVzKGMudW5sb2NrZWRUb29sKSkge1xuICAgICAgdGhpcy5zYXZlLnVubG9ja2VkVG9vbHMucHVzaChjLnVubG9ja2VkVG9vbCk7XG4gICAgfVxuXG4gICAgLy8gU2V0dXAgRGVhZGxpbmUgQ2xvY2sgZm9yIHRoaXMgY2FzZVxuICAgIGlmIChjLmRlYWRsaW5lU2Vjb25kcyA+IDApIHtcbiAgICAgIHRoaXMudGltZUxlZnQgPSBjLmRlYWRsaW5lU2Vjb25kcztcbiAgICAgIHRoaXMuY2xvY2tFeHBpcmVkID0gZmFsc2U7XG4gICAgICB0aGlzLmNsb2NrUnVubmluZyA9IHRoaXMuc2F2ZS5jbG9ja0VuYWJsZWQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGltZUxlZnQgPSAwO1xuICAgICAgdGhpcy5jbG9ja0V4cGlyZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xvY2tSdW5uaW5nID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gUXVldWUgdW5zZWVuIEstMTIgZXhwbGFuYXRpb24gY2FyZHMgZm9yIHRoaXMgY2FzZVxuICAgIHRoaXMuY29uY2VwdFF1ZXVlID0gYy5pbnRyb0NvbmNlcHRzLmZpbHRlcihcbiAgICAgIChjaWQpID0+ICF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGNpZClcbiAgICApO1xuICAgIHRoaXMub3Blbk5leHRDb25jZXB0SW5RdWV1ZSgpO1xuXG4gICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIG9wZW5OZXh0Q29uY2VwdEluUXVldWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY29uY2VwdFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpITtcbiAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdE1vZGFsID0gbmV4dDtcbiAgICAgIGlmICghdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhuZXh0KSkge1xuICAgICAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2gobmV4dCk7XG4gICAgICAgIHRoaXMucGVyc2lzdCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFjdGl2ZUNvbmNlcHRNb2RhbCA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBvcGVuQ29uY2VwdEhlbHAoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdE1vZGFsID0gaWQ7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIGRpc21pc3NDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY29uY2VwdFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMub3Blbk5leHRDb25jZXB0SW5RdWV1ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFjdGl2ZUNvbmNlcHRNb2RhbCA9IG51bGw7XG4gICAgICB0aGlzLm5vdGlmeSgpO1xuICAgIH1cbiAgfVxuXG4gIHNldFRhYih0YWI6IEZvbGRlclRhYik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlVGFiID0gdGFiO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBpbnNwZWN0Q2x1ZShjbHVlSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGlzTmV3ID0gIXRoaXMuaW5zcGVjdGVkQ2x1ZXMuaGFzKGNsdWVJZCk7XG4gICAgdGhpcy5pbnNwZWN0ZWRDbHVlcy5hZGQoY2x1ZUlkKTtcbiAgICB0aGlzLm5vdGlmeSgpO1xuICAgIHJldHVybiBpc05ldztcbiAgfVxuXG4gIHRvZ2dsZVRvb2xBY3RpdmF0ZWQoKTogdm9pZCB7XG4gICAgdGhpcy50b29sQWN0aXZhdGVkID0gIXRoaXMudG9vbEFjdGl2YXRlZDtcbiAgICB0aGlzLm5vdGlmeSgpO1xuICB9XG5cbiAgc2VsZWN0QmlhcyhiaWFzOiBCaWFzSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jYXNlU3RhbXBlZCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRCaWFzID0gYmlhcztcbiAgICB0aGlzLmxhc3RGZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHRvZ2dsZUNoZWNrbGlzdEl0ZW0oaXRlbUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jYXNlU3RhbXBlZCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmNoZWNrZWRJdGVtcy5oYXMoaXRlbUlkKSkge1xuICAgICAgdGhpcy5jaGVja2VkSXRlbXMuZGVsZXRlKGl0ZW1JZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2hlY2tlZEl0ZW1zLmFkZChpdGVtSWQpO1xuICAgIH1cbiAgICB0aGlzLmxhc3RGZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHRvZ2dsZURlYWRsaW5lQ2xvY2soKTogYm9vbGVhbiB7XG4gICAgdGhpcy5zYXZlLmNsb2NrRW5hYmxlZCA9ICF0aGlzLnNhdmUuY2xvY2tFbmFibGVkO1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGlmIChjLmRlYWRsaW5lU2Vjb25kcyA+IDAgJiYgIXRoaXMuY2FzZVN0YW1wZWQpIHtcbiAgICAgIHRoaXMuY2xvY2tSdW5uaW5nID0gdGhpcy5zYXZlLmNsb2NrRW5hYmxlZCAmJiAhdGhpcy5jbG9ja0V4cGlyZWQ7XG4gICAgICBpZiAodGhpcy5zYXZlLmNsb2NrRW5hYmxlZCAmJiB0aGlzLnRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy50aW1lTGVmdCA9IGMuZGVhZGxpbmVTZWNvbmRzO1xuICAgICAgICB0aGlzLmNsb2NrRXhwaXJlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmNsb2NrUnVubmluZyA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucGVyc2lzdCgpO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gICAgcmV0dXJuIHRoaXMuc2F2ZS5jbG9ja0VuYWJsZWQ7XG4gIH1cblxuICAvKiogU3RlcCBjbG9jayBkZXRlcm1pbmlzdGljYWxseS4gUmV0dXJucyB0cnVlIGlmIGEgbG93LXRpbWUgd2FybmluZyB0aWNrIG9jY3VycmVkLiAqL1xuICB0aWNrKGR0OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAoXG4gICAgICB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8XG4gICAgICB0aGlzLnBhdXNlZCB8fFxuICAgICAgdGhpcy5jYXNlU3RhbXBlZCB8fFxuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0TW9kYWwgIT09IG51bGwgfHxcbiAgICAgICF0aGlzLmNsb2NrUnVubmluZyB8fFxuICAgICAgIXRoaXMuc2F2ZS5jbG9ja0VuYWJsZWQgfHxcbiAgICAgIHRoaXMuY3VycmVudENhc2UuZGVhZGxpbmVTZWNvbmRzIDw9IDBcbiAgICApIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCBwcmV2U2VjID0gTWF0aC5jZWlsKHRoaXMudGltZUxlZnQpO1xuICAgIHRoaXMudGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0IC0gZHQpO1xuICAgIGNvbnN0IG5leHRTZWMgPSBNYXRoLmNlaWwodGhpcy50aW1lTGVmdCk7XG5cbiAgICBpZiAodGhpcy50aW1lTGVmdCA8PSAwICYmICF0aGlzLmNsb2NrRXhwaXJlZCkge1xuICAgICAgdGhpcy5jbG9ja0V4cGlyZWQgPSB0cnVlO1xuICAgICAgdGhpcy5jbG9ja1J1bm5pbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMubm90aWZ5KCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAobmV4dFNlYyAhPT0gcHJldlNlYykge1xuICAgICAgdGhpcy5ub3RpZnkoKTtcbiAgICAgIHJldHVybiBuZXh0U2VjIDw9IDE1ICYmIG5leHRTZWMgPiAwO1xuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBzdWJtaXRBdWRpdCgpOiBBdWRpdEZlZWRiYWNrIHtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZTtcbiAgICB0aGlzLmNhc2VBdHRlbXB0cyArPSAxO1xuXG4gICAgY29uc3QgY29hY2hIaW50czogc3RyaW5nW10gPSBbXTtcbiAgICBjb25zdCBiaWFzQ29ycmVjdCA9IHRoaXMuc2VsZWN0ZWRCaWFzID09PSBjLmNvcnJlY3RCaWFzO1xuICAgIGlmICghdGhpcy5zZWxlY3RlZEJpYXMpIHtcbiAgICAgIGNvYWNoSGludHMucHVzaCgnRmlyc3QsIHRhcCBhIGhldXJpc3RpYyBvbiB0aGUgQmlhcyBSYWRhciB0byBzcG90IHdoaWNoIFN5c3RlbSAxIHNob3J0Y3V0IGlzIGFjdGl2ZS4nKTtcbiAgICB9IGVsc2UgaWYgKCFiaWFzQ29ycmVjdCkge1xuICAgICAgY29hY2hIaW50cy5wdXNoKFxuICAgICAgICAnTm90IHF1aXRlIHRoYXQgc2hvcnRjdXRcdTIwMTRyZS1yZWFkIHRoZSBTeXN0ZW0gMSBxdW90ZSBhbmQgY2x1ZXMhIFRhcCB0aGUgXCI/XCIgaWNvbnMgb24gdGhlIHJhZGFyIGlmIHlvdSB3YW50IGEgcXVpY2sgaGludC4nXG4gICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IHJlcXVpcmVkSWRzID0gYy5jaGVja2xpc3QuZmlsdGVyKChpKSA9PiBpLmlzQ29ycmVjdCkubWFwKChpKSA9PiBpLmlkKTtcbiAgICBjb25zdCB3cm9uZ0NoZWNrZWRJdGVtcyA9IGMuY2hlY2tsaXN0LmZpbHRlcihcbiAgICAgIChpKSA9PiAhaS5pc0NvcnJlY3QgJiYgdGhpcy5jaGVja2VkSXRlbXMuaGFzKGkuaWQpXG4gICAgKTtcbiAgICBjb25zdCBtaXNzaW5nUmVxdWlyZWQgPSByZXF1aXJlZElkcy5maWx0ZXIoKGlkKSA9PiAhdGhpcy5jaGVja2VkSXRlbXMuaGFzKGlkKSk7XG5cbiAgICBpZiAod3JvbmdDaGVja2VkSXRlbXMubGVuZ3RoID4gMCkge1xuICAgICAgY29hY2hIaW50cy5wdXNoKHdyb25nQ2hlY2tlZEl0ZW1zWzBdLmNvYWNoVGlwKTtcbiAgICB9IGVsc2UgaWYgKG1pc3NpbmdSZXF1aXJlZC5sZW5ndGggPiAwKSB7XG4gICAgICBjb2FjaEhpbnRzLnB1c2goXG4gICAgICAgIGBDaGVjayBvZmYgYWxsICR7cmVxdWlyZWRJZHMubGVuZ3RofSBTeXN0ZW0gMiBkZWJpYXNpbmcgc3RlcHMgYmVmb3JlIHN0YW1waW5nIWBcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKCFiaWFzQ29ycmVjdCB8fCB3cm9uZ0NoZWNrZWRJdGVtcy5sZW5ndGggPiAwIHx8IG1pc3NpbmdSZXF1aXJlZC5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBmZWVkYmFjazogQXVkaXRGZWVkYmFjayA9IHtcbiAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICBoZWFkbGluZTogJ1N5c3RlbSAxIFN0aWxsIFNuZWFraW5nIEluIScsXG4gICAgICAgIGJvZHk6ICdHb29kIGFuYWx5c3RzIGRvdWJsZS1jaGVjayB0aGVpciB3b3JrLiBSZXZpZXcgdGhlIGNvYWNoaW5nIHRpcCBiZWxvdyBhbmQgYWRqdXN0IHlvdXIgYXVkaXQ6JyxcbiAgICAgICAgY29hY2hIaW50cyxcbiAgICAgICAgc2NvcmVFYXJuZWQ6IDAsXG4gICAgICB9O1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2sgPSBmZWVkYmFjaztcbiAgICAgIHRoaXMubm90aWZ5KCk7XG4gICAgICByZXR1cm4gZmVlZGJhY2s7XG4gICAgfVxuXG4gICAgLy8gU1VDQ0VTUyFcbiAgICB0aGlzLmNhc2VTdGFtcGVkID0gdHJ1ZTtcbiAgICB0aGlzLmNsb2NrUnVubmluZyA9IGZhbHNlO1xuXG4gICAgY29uc3QgcHJldlJhbmsgPSB0aGlzLnJhbms7XG4gICAgY29uc3QgYWxyZWFkeUNvbXBsZXRlZCA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRDYXNlcy5pbmNsdWRlcyhjLmlkKTtcbiAgICBjb25zdCBiYXNlUG9pbnRzID0gYy5pc1R1dG9yaWFsID8gMTAwIDogMTIwO1xuICAgIGNvbnN0IGZpcnN0VHJ5Qm9udXMgPSB0aGlzLmNhc2VBdHRlbXB0cyA9PT0gMSA/IDMwIDogMTA7XG4gICAgY29uc3Qgc3BlZWRCb251cyA9XG4gICAgICBjLmRlYWRsaW5lU2Vjb25kcyA+IDAgJiYgdGhpcy5zYXZlLmNsb2NrRW5hYmxlZCAmJiAhdGhpcy5jbG9ja0V4cGlyZWRcbiAgICAgICAgPyBNYXRoLnJvdW5kKCh0aGlzLnRpbWVMZWZ0IC8gYy5kZWFkbGluZVNlY29uZHMpICogMjUpXG4gICAgICAgIDogMDtcbiAgICBjb25zdCBzY29yZUVhcm5lZCA9IGFscmVhZHlDb21wbGV0ZWQgPyAwIDogYmFzZVBvaW50cyArIGZpcnN0VHJ5Qm9udXMgKyBzcGVlZEJvbnVzO1xuXG4gICAgaWYgKCFhbHJlYWR5Q29tcGxldGVkKSB7XG4gICAgICB0aGlzLnNhdmUuc2NvcmUgKz0gc2NvcmVFYXJuZWQ7XG4gICAgICB0aGlzLnNhdmUuY29tcGxldGVkQ2FzZXMucHVzaChjLmlkKTtcbiAgICB9XG4gICAgdGhpcy5zYXZlLnJlc3VsdHNbYy5pZF0gPSB7XG4gICAgICBjYXNlSWQ6IGMuaWQsXG4gICAgICBjb21wbGV0ZWQ6IHRydWUsXG4gICAgICBmaXJzdFRyeVBlcmZlY3Q6IHRoaXMuY2FzZUF0dGVtcHRzID09PSAxLFxuICAgICAgYXR0ZW1wdHM6IHRoaXMuY2FzZUF0dGVtcHRzLFxuICAgICAgc2NvcmVFYXJuZWQ6IGFscmVhZHlDb21wbGV0ZWRcbiAgICAgICAgPyB0aGlzLnNhdmUucmVzdWx0c1tjLmlkXT8uc2NvcmVFYXJuZWQgPz8gMFxuICAgICAgICA6IHNjb3JlRWFybmVkLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVMZWZ0KSxcbiAgICB9O1xuXG4gICAgY29uc3QgbmV3UmFuayA9IHRoaXMucmFuaztcbiAgICBjb25zdCByYW5rVXBUaXRsZSA9XG4gICAgICBuZXdSYW5rLmlkICE9PSBwcmV2UmFuay5pZCA/IG5ld1JhbmsudGl0bGUgOiB1bmRlZmluZWQ7XG4gICAgY29uc3QgbmV4dENhc2VVbmxvY2tlZCA9XG4gICAgICAhYWxyZWFkeUNvbXBsZXRlZCAmJiB0aGlzLmN1cnJlbnRDYXNlSW5kZXggKyAxIDwgQ0FTRVMubGVuZ3RoO1xuICAgIGNvbnN0IGFsbENvbXBsZXRlID0gdGhpcy5zYXZlLmNvbXBsZXRlZENhc2VzLmxlbmd0aCA+PSBDQVNFUy5sZW5ndGg7XG5cbiAgICBjb25zdCBmZWVkYmFjazogQXVkaXRGZWVkYmFjayA9IHtcbiAgICAgIG9rOiB0cnVlLFxuICAgICAgaGVhZGxpbmU6ICdERUJJQVNFRCBcdTIwMjIgQVVESVQgQVBQUk9WRUQhJyxcbiAgICAgIGJvZHk6IGMuc3VjY2Vzc1N1bW1hcnksXG4gICAgICBjb2FjaEhpbnRzOiBbYy5yZWFsV29ybGRUYWtlYXdheV0sXG4gICAgICBzY29yZUVhcm5lZCxcbiAgICAgIHJhbmtVcFRpdGxlLFxuICAgICAgbmV4dENhc2VVbmxvY2tlZCxcbiAgICAgIGFsbENvbXBsZXRlLFxuICAgIH07XG5cbiAgICB0aGlzLmxhc3RGZWVkYmFjayA9IGZlZWRiYWNrO1xuICAgIHRoaXMucGVyc2lzdCgpO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gICAgcmV0dXJuIGZlZWRiYWNrO1xuICB9XG5cbiAgZmluaXNoU2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucGVyc2lzdCgpO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBoYXNUb29sVW5sb2NrZWQodG9vbElkOiBUb29sSWQpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgdGhpcy5zYXZlLnVubG9ja2VkVG9vbHMuaW5jbHVkZXModG9vbElkKSB8fFxuICAgICAgdGhpcy5jdXJyZW50Q2FzZS51bmxvY2tlZFRvb2wgPT09IHRvb2xJZCB8fFxuICAgICAgdGhpcy5jdXJyZW50Q2FzZS50b29sRGF0YT8udG9vbElkID09PSB0b29sSWRcbiAgICApO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKSB7XG4gICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBEZXNrQ2FudmFzIH0gZnJvbSAnLi4vY2FudmFzL2Rlc2tDYW52YXMnO1xuaW1wb3J0IHsgQ0FTRVMgfSBmcm9tICcuLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7IEJJQVNfTElTVCwgQ09OQ0VQVFMgfSBmcm9tICcuLi9kYXRhL2dsb3NzYXJ5JztcbmltcG9ydCB7IEdhbWVTdGF0ZSB9IGZyb20gJy4uL3N0YXRlJztcbmltcG9ydCB7IEJpYXNJZCwgQ29uY2VwdElkLCBGb2xkZXJUYWIgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGVzY2FwZUh0bWwodGV4dDogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHRleHRcbiAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgIC5yZXBsYWNlKC88L2csICcmbHQ7JylcbiAgICAucmVwbGFjZSgvPi9nLCAnJmd0OycpXG4gICAgLnJlcGxhY2UoL1wiL2csICcmcXVvdDsnKTtcbn1cblxuZnVuY3Rpb24gZm9ybWF0Q2xvY2soc2Vjb25kczogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzZWNvbmRzKSk7XG4gIGNvbnN0IG0gPSBNYXRoLmZsb29yKHMgLyA2MCk7XG4gIGNvbnN0IHJlbSA9IHMgJSA2MDtcbiAgcmV0dXJuIGAke219OiR7cmVtLnRvU3RyaW5nKCkucGFkU3RhcnQoMiwgJzAnKX1gO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza1VJIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0ZTogR2FtZVN0YXRlO1xuICBwcml2YXRlIGF1ZGlvOiBHYW1lQXVkaW87XG4gIHByaXZhdGUgY2FudmFzOiBEZXNrQ2FudmFzO1xuXG4gIHByaXZhdGUgc2hvd1F1ZXVlRHJhd2VyID0gZmFsc2U7XG4gIHByaXZhdGUgc2hvd0dsb3NzYXJ5TW9kYWwgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0U3RhbXBBbmltS2V5ID0gJyc7XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcm9vdDogSFRNTEVsZW1lbnQsXG4gICAgc3RhdGU6IEdhbWVTdGF0ZSxcbiAgICBhdWRpbzogR2FtZUF1ZGlvLFxuICAgIGNhbnZhczogRGVza0NhbnZhc1xuICApIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuc3RhdGUgPSBzdGF0ZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIHRoaXMuc3RhdGUuc3Vic2NyaWJlKCgpID0+IHRoaXMucmVuZGVyKCkpO1xuICAgIHRoaXMucm9vdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB0aGlzLmhhbmRsZUNsaWNrKGUpKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDbGljayhlOiBNb3VzZUV2ZW50KTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50IHwgbnVsbCk/LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCdbZGF0YS1hY3Rpb25dJyk7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcblxuICAgIGNvbnN0IGFjdGlvbiA9IHRhcmdldC5kYXRhc2V0LmFjdGlvbjtcbiAgICBpZiAoIWFjdGlvbikgcmV0dXJuO1xuXG4gICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBzd2l0Y2ggKGFjdGlvbikge1xuICAgICAgY2FzZSAnc3RhcnQtc2hpZnQnOiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgICAgIHRoaXMuY2FudmFzLnRyaWdnZXJSYWRhclBpbmcoMC41LCAwLjUsICcjMUNBM0EzJyk7XG4gICAgICAgIHRoaXMuc3RhdGUuc3RhcnRTaGlmdCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3Jlc2V0LXByb2dyZXNzJzoge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BhcGVyX3J1c3RsZScpO1xuICAgICAgICB0aGlzLnNob3dRdWV1ZURyYXdlciA9IGZhbHNlO1xuICAgICAgICB2b2lkIHRoaXMuc3RhdGUucmVzZXRQcm9ncmVzcygpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3RvZ2dsZS1tdXRlJzoge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICd0b2dnbGUtY2xvY2snOiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2hlY2tfdGljaycpO1xuICAgICAgICB0aGlzLnN0YXRlLnRvZ2dsZURlYWRsaW5lQ2xvY2soKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICd0b2dnbGUtcXVldWUnOiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgICAgIHRoaXMuc2hvd1F1ZXVlRHJhd2VyID0gIXRoaXMuc2hvd1F1ZXVlRHJhd2VyO1xuICAgICAgICB0aGlzLnNob3dHbG9zc2FyeU1vZGFsID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnY2xvc2UtcXVldWUnOiB7XG4gICAgICAgIHRoaXMuc2hvd1F1ZXVlRHJhd2VyID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnb3Blbi1jYXNlJzoge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIodGFyZ2V0LmRhdGFzZXQuaW5kZXgpO1xuICAgICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKGlkeCkgJiYgaWR4IDw9IHRoaXMuc3RhdGUubWF4VW5sb2NrZWRJbmRleCkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgICAgICAgdGhpcy5zaG93UXVldWVEcmF3ZXIgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnN0YXRlLnN0YXJ0Q2FzZShpZHgpO1xuICAgICAgICB9XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnb3Blbi1nbG9zc2FyeSc6IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcl9ydXN0bGUnKTtcbiAgICAgICAgdGhpcy5zaG93R2xvc3NhcnlNb2RhbCA9IHRydWU7XG4gICAgICAgIHRoaXMuc2hvd1F1ZXVlRHJhd2VyID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnY2xvc2UtZ2xvc3NhcnknOiB7XG4gICAgICAgIHRoaXMuc2hvd0dsb3NzYXJ5TW9kYWwgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdzZXQtdGFiJzoge1xuICAgICAgICBjb25zdCB0YWIgPSB0YXJnZXQuZGF0YXNldC50YWIgYXMgRm9sZGVyVGFiO1xuICAgICAgICBpZiAodGFiKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcl9ydXN0bGUnKTtcbiAgICAgICAgICB0aGlzLnN0YXRlLnNldFRhYih0YWIpO1xuICAgICAgICB9XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnaW5zcGVjdC1jbHVlJzoge1xuICAgICAgICBjb25zdCBjbHVlSWQgPSB0YXJnZXQuZGF0YXNldC5jbHVlSWQ7XG4gICAgICAgIGlmIChjbHVlSWQpIHtcbiAgICAgICAgICBjb25zdCBpc05ldyA9IHRoaXMuc3RhdGUuaW5zcGVjdENsdWUoY2x1ZUlkKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoaXNOZXcgPyAncmFkYXJfcGluZycgOiAnY2hlY2tfdGljaycsIHtcbiAgICAgICAgICAgIHJhdGU6IGlzTmV3ID8gMS4wOCA6IDEuMCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBpZiAoaXNOZXcpIHtcbiAgICAgICAgICAgIHRoaXMuY2FudmFzLnRyaWdnZXJSYWRhclBpbmcoMC4zMiwgMC41MiwgJyNGNEEyNTknKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICd0b2dnbGUtdG9vbCc6IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyYWRhcl9waW5nJywgeyByYXRlOiAxLjE1IH0pO1xuICAgICAgICB0aGlzLmNhbnZhcy50cmlnZ2VyUmFkYXJQaW5nKDAuMzQsIDAuNTYsICcjMUNBM0EzJyk7XG4gICAgICAgIHRoaXMuc3RhdGUudG9nZ2xlVG9vbEFjdGl2YXRlZCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3NlbGVjdC1iaWFzJzoge1xuICAgICAgICBjb25zdCBiaWFzID0gdGFyZ2V0LmRhdGFzZXQuYmlhcyBhcyBCaWFzSWQ7XG4gICAgICAgIGlmIChiaWFzKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyYWRhcl9waW5nJyk7XG4gICAgICAgICAgdGhpcy5jYW52YXMudHJpZ2dlclJhZGFyUGluZygwLjcyLCAwLjM2LCAnI0YyNkE0RicpO1xuICAgICAgICAgIHRoaXMuc3RhdGUuc2VsZWN0QmlhcyhiaWFzKTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3BlZWstY29uY2VwdCc6IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgY29uc3QgY2lkID0gdGFyZ2V0LmRhdGFzZXQuY29uY2VwdCBhcyBDb25jZXB0SWQ7XG4gICAgICAgIGlmIChjaWQgJiYgQ09OQ0VQVFNbY2lkXSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5vcGVuQ29uY2VwdEhlbHAoY2lkKTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2Rpc21pc3MtY29uY2VwdCc6IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaGVja190aWNrJyk7XG4gICAgICAgIHRoaXMuc3RhdGUuZGlzbWlzc0NvbmNlcHRNb2RhbCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3RvZ2dsZS1jaGVjayc6IHtcbiAgICAgICAgY29uc3QgaXRlbUlkID0gdGFyZ2V0LmRhdGFzZXQuaXRlbUlkO1xuICAgICAgICBpZiAoaXRlbUlkKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaGVja190aWNrJyk7XG4gICAgICAgICAgdGhpcy5zdGF0ZS50b2dnbGVDaGVja2xpc3RJdGVtKGl0ZW1JZCk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdzbGFtLXN0YW1wJzoge1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5jYXNlU3RhbXBlZCkgcmV0dXJuO1xuICAgICAgICBjb25zdCByZXN1bHQgPSB0aGlzLnN0YXRlLnN1Ym1pdEF1ZGl0KCk7XG4gICAgICAgIGlmIChyZXN1bHQub2spIHtcbiAgICAgICAgICB0aGlzLmxhc3RTdGFtcEFuaW1LZXkgPSBgJHt0aGlzLnN0YXRlLmN1cnJlbnRDYXNlLmlkfS0ke0RhdGUubm93KCl9YDtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3N0YW1wX3RodWQnKTtcbiAgICAgICAgICBpZiAocmVzdWx0LnJhbmtVcFRpdGxlIHx8IHJlc3VsdC5uZXh0Q2FzZVVubG9ja2VkIHx8IHJlc3VsdC5hbGxDb21wbGV0ZSkge1xuICAgICAgICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VubG9ja19jaGltZScpLCAyNDApO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLmNhbnZhcy50cmlnZ2VyU3RhbXBCdXJzdCgwLjQyLCAwLjQ1LCB0cnVlKTtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Vycm9yX2J1enonKTtcbiAgICAgICAgICB0aGlzLmNhbnZhcy50cmlnZ2VyU3RhbXBCdXJzdCgwLjcyLCAwLjcyLCBmYWxzZSk7XG4gICAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICduZXh0LWNhc2UnOiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLmN1cnJlbnRDYXNlSW5kZXggKyAxIDwgQ0FTRVMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zdGFydENhc2UodGhpcy5zdGF0ZS5jdXJyZW50Q2FzZUluZGV4ICsgMSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1bmxvY2tfY2hpbWUnKTtcbiAgICAgICAgICB0aGlzLnN0YXRlLmZpbmlzaFNoaWZ0KCk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdmaW5pc2gtc2hpZnQnOiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndW5sb2NrX2NoaW1lJyk7XG4gICAgICAgIHRoaXMuc3RhdGUuZmluaXNoU2hpZnQoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdyZXR1cm4tZGVzayc6IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcl9ydXN0bGUnKTtcbiAgICAgICAgdGhpcy5zdGF0ZS5zdGFydENhc2UoMCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlclRpdGxlU2NyZWVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gdGhpcy5yZW5kZXJTaGlmdENvbXBsZXRlU2NyZWVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJkZXNrLXNoZWxsXCI+XG4gICAgICAgICR7dGhpcy5yZW5kZXJIdWQoKX1cbiAgICAgICAgJHt0aGlzLnJlbmRlclR1dG9yaWFsQmFyKCl9XG4gICAgICAgIDxtYWluIGNsYXNzPVwiZGVzay13b3Jrc3BhY2VcIj5cbiAgICAgICAgICAke3RoaXMucmVuZGVyQ2FzZUZvbGRlcigpfVxuICAgICAgICAgICR7dGhpcy5yZW5kZXJSYWRhclBhbmVsKCl9XG4gICAgICAgIDwvbWFpbj5cbiAgICAgIDwvZGl2PlxuICAgICAgJHt0aGlzLnNob3dRdWV1ZURyYXdlciA/IHRoaXMucmVuZGVyUXVldWVEcmF3ZXIoKSA6ICcnfVxuICAgICAgJHt0aGlzLnNob3dHbG9zc2FyeU1vZGFsID8gdGhpcy5yZW5kZXJHbG9zc2FyeU1vZGFsKCkgOiAnJ31cbiAgICAgICR7dGhpcy5zdGF0ZS5hY3RpdmVDb25jZXB0TW9kYWwgPyB0aGlzLnJlbmRlckNvbmNlcHRNb2RhbCh0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHRNb2RhbCkgOiAnJ31cbiAgICBgO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUubGFzdEZlZWRiYWNrKSB7XG4gICAgICBjb25zdCBycCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignLnJhZGFyLXBhbmVsJyk7XG4gICAgICBpZiAocnApIHtcbiAgICAgICAgcnAuc2Nyb2xsVG9wID0gcnAuc2Nyb2xsSGVpZ2h0O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGVTY3JlZW4oKTogc3RyaW5nIHtcbiAgICBjb25zdCBoYXNQcm9ncmVzcyA9IHRoaXMuc3RhdGUuc2F2ZS5jb21wbGV0ZWRDYXNlcy5sZW5ndGggPiAwO1xuICAgIGNvbnN0IGN0YUxhYmVsID0gaGFzUHJvZ3Jlc3NcbiAgICAgID8gYENvbnRpbnVlIFNoaWZ0ICgke3RoaXMuc3RhdGUuc2F2ZS5jb21wbGV0ZWRDYXNlcy5sZW5ndGh9LyR7Q0FTRVMubGVuZ3RofSlgXG4gICAgICA6ICdTdGFydCBBbmFseXN0IFNoaWZ0JztcbiAgICBjb25zdCBhY3Rpb25Xb3JkID0gdGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnVGFwJyA6ICdDbGljayc7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm92ZXJsYXktc2NyZWVuXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImR1YWwtcGlsbC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbCBwaWxsLXMxXCI+U1lTVEVNIDEgXHUyMDIyIEZBU1QgSU5UVUlUSU9OPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsLXZzXCI+XHUyMUM0PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsIHBpbGwtczJcIj5TWVNURU0gMiBcdTIwMjIgU0xPVyBERUxJQkVSQVRJT048L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWVtYmxlbS13cmFwXCI+XG4gICAgICAgICAgICA8aW1nIGNsYXNzPVwidGl0bGUtZW1ibGVtXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcmFkYXJfZW1ibGVtLnBuZ1wiIGFsdD1cIkNvZ25pdGl2ZSBCaWFzIFJhZGFyIEVtYmxlbVwiIC8+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPkNPR05JVElWRSBCSUFTIFJBREFSPC9oMT5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiPlxuICAgICAgICAgICAgU3RlcCB1cCB0byB0aGUgRXZpZGVuY2UgRGVzayEgU3BvdCBzbmVha3kgbWVudGFsIHNob3J0Y3V0cyBhY3Jvc3MgZXZlcnlkYXkgc2hvcHBpbmcsIG1lZGljYWwsIGFuZCBoaXJpbmcgY2FzZXNcdTIwMTR0aGVuIHJ1biB5b3VyIFN5c3RlbSAyIGNoZWNrbGlzdCBhbmQgc2xhbSB0aGUgb2ZmaWNpYWwgYXBwcm92YWwgc3RhbXAuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLWxnXCIgZGF0YS1hY3Rpb249XCJzdGFydC1zaGlmdFwiPiR7ZXNjYXBlSHRtbChjdGFMYWJlbCl9PC9idXR0b24+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBoYXNQcm9ncmVzc1xuICAgICAgICAgICAgICAgID8gYDxidXR0b24gY2xhc3M9XCJidG4tZ2hvc3RcIiBkYXRhLWFjdGlvbj1cInJlc2V0LXByb2dyZXNzXCI+U3RhcnQgRnJlc2g8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtaGludFwiPiR7YWN0aW9uV29yZH0gU3RhcnQgdG8gb3BlbiBDYXNlIDAwIChHdWlkZWQgVHV0b3JpYWwpIFx1MjAyMiBTb3VuZCBvbiBhZnRlciBzdGFydDwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTaGlmdENvbXBsZXRlU2NyZWVuKCk6IHN0cmluZyB7XG4gICAgY29uc3QgcmFuayA9IHRoaXMuc3RhdGUucmFuaztcbiAgICBjb25zdCBjYWwgPSB0aGlzLnN0YXRlLmNhbGlicmF0aW9uUGN0O1xuICAgIGNvbnN0IGNvbXBsZXRlZCA9IHRoaXMuc3RhdGUuc2F2ZS5jb21wbGV0ZWRDYXNlcy5sZW5ndGg7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm92ZXJsYXktc2NyZWVuXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkIGNvbXBsZXRlLWNhcmRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwgcGlsbC1zMlwiPkFVRElUIFNISUZUIENPTVBMRVRFPC9zcGFuPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1lbWJsZW0td3JhcFwiPlxuICAgICAgICAgICAgPGltZyBjbGFzcz1cInRpdGxlLWVtYmxlbSBiYWRnZS1lbWJsZW1cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9hbmFseXN0X2JhZGdlLnBuZ1wiIGFsdD1cIkFuYWx5c3QgQ3JlZGVudGlhbCBCYWRnZVwiIC8+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPiR7ZXNjYXBlSHRtbChyYW5rLnRpdGxlKX08L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+JHtlc2NhcGVIdG1sKHJhbmsudGFnbGluZSl9PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWxhYmVsXCI+VE9UQUwgU0NPUkU8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC12YWxcIj4ke3RoaXMuc3RhdGUuc2F2ZS5zY29yZX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtbGFiZWxcIj5DQUxJQlJBVElPTjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LXZhbFwiPiR7Y2FsfSU8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtbGFiZWxcIj5DQVNFUyBBVURJVEVEPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtdmFsXCI+JHtjb21wbGV0ZWR9LyR7Q0FTRVMubGVuZ3RofTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLWxnXCIgZGF0YS1hY3Rpb249XCJyZXR1cm4tZGVza1wiPlJlcGxheSBDYXNlczwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1naG9zdFwiIGRhdGEtYWN0aW9uPVwicmVzZXQtcHJvZ3Jlc3NcIj5OZXcgQW5hbHlzdCBDYXJlZXI8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWQoKTogc3RyaW5nIHtcbiAgICBjb25zdCBjID0gdGhpcy5zdGF0ZS5jdXJyZW50Q2FzZTtcbiAgICBjb25zdCByYW5rID0gdGhpcy5zdGF0ZS5yYW5rO1xuICAgIGNvbnN0IGNhbCA9IHRoaXMuc3RhdGUuY2FsaWJyYXRpb25QY3Q7XG4gICAgY29uc3QgY29tcGxldGVkID0gdGhpcy5zdGF0ZS5zYXZlLmNvbXBsZXRlZENhc2VzLmxlbmd0aDtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuXG4gICAgbGV0IGNsb2NrTGFiZWwgPSAnUkVMQVhFRCc7XG4gICAgbGV0IGNsb2NrQ2xhc3MgPSAnaHVkLWNsb2NrLW9mZic7XG4gICAgaWYgKGMuZGVhZGxpbmVTZWNvbmRzID4gMCAmJiB0aGlzLnN0YXRlLnNhdmUuY2xvY2tFbmFibGVkKSB7XG4gICAgICBjbG9ja0xhYmVsID0gdGhpcy5zdGF0ZS5jbG9ja0V4cGlyZWRcbiAgICAgICAgPyAnT1ZFUlRJTUUnXG4gICAgICAgIDogZm9ybWF0Q2xvY2sodGhpcy5zdGF0ZS50aW1lTGVmdCk7XG4gICAgICBjbG9ja0NsYXNzID1cbiAgICAgICAgdGhpcy5zdGF0ZS5jbG9ja0V4cGlyZWQgfHwgdGhpcy5zdGF0ZS50aW1lTGVmdCA8PSAxNVxuICAgICAgICAgID8gJ2h1ZC1jbG9jay13YXJuJ1xuICAgICAgICAgIDogJ2h1ZC1jbG9jay1vbic7XG4gICAgfSBlbHNlIGlmIChjLmRlYWRsaW5lU2Vjb25kcyA9PT0gMCkge1xuICAgICAgY2xvY2tMYWJlbCA9IHRoaXMuc3RhdGUuc2F2ZS5jbG9ja0VuYWJsZWQgPyAnVFVUT1JJQUwnIDogJ0NMT0NLIE9GRic7XG4gICAgfVxuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtYmFyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtZ3JvdXAgaHVkLWJyYW5kXCI+XG4gICAgICAgICAgPGltZyBjbGFzcz1cImh1ZC1iYWRnZS1pbWdcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9hbmFseXN0X2JhZGdlLnBuZ1wiIGFsdD1cIlJhbmsgQmFkZ2VcIiAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcmFuay10ZXh0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1yYW5rLXRpdGxlXCI+JHtlc2NhcGVIdG1sKHJhbmsudGl0bGUpfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXJhbmstc3ViXCI+U0NPUkUgJHt0aGlzLnN0YXRlLnNhdmUuc2NvcmV9IFx1MjAyMiBDQUwgJHtjYWx9JTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cCBodWQtY29udHJvbHNcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLXBpbGwgaHVkLXF1ZXVlLWJ0blwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLXF1ZXVlXCIgdGl0bGU9XCJPcGVuIEF1ZGl0IFF1ZXVlXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1waWxsLWtcIj5RVUVVRTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXBpbGwtdlwiPiR7Y29tcGxldGVkfS8ke0NBU0VTLmxlbmd0aH0gXHUyNUJFPC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuXG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1waWxsICR7Y2xvY2tDbGFzc31cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1jbG9ja1wiIHRpdGxlPVwiVG9nZ2xlIERlYWRsaW5lIFByZXNzdXJlIENsb2NrXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1waWxsLWtcIj5DTE9DSzwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXBpbGwtdiBtb25vXCI+JHtjbG9ja0xhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cblxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJodWQtaWNvbi1idG5cIiBkYXRhLWFjdGlvbj1cIm9wZW4tZ2xvc3NhcnlcIiB0aXRsZT1cIkJpYXMgJiBUb29sIEdsb3NzYXJ5XCIgYXJpYS1sYWJlbD1cIkdsb3NzYXJ5XCI+PzwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJodWQtaWNvbi1idG5cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1tdXRlXCIgdGl0bGU9XCIke211dGVkID8gJ1VubXV0ZSBBdWRpbycgOiAnTXV0ZSBBdWRpbyd9XCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBBdWRpb1wiPiR7bXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnfTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsQmFyKCk6IHN0cmluZyB7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwO1xuICAgIGlmIChzdGVwID09PSAwKSByZXR1cm4gJyc7XG5cbiAgICBjb25zdCBzdGVwcyA9IFtcbiAgICAgIHsgbjogMSwgbGFiZWw6ICdJbnNwZWN0IEV2aWRlbmNlIENsdWVzJyB9LFxuICAgICAgeyBuOiAyLCBsYWJlbDogJ1Nwb3QgQmlhcyBvbiBSYWRhcicgfSxcbiAgICAgIHsgbjogMywgbGFiZWw6ICdDaGVjayBTeXN0ZW0gMiBTdGVwcycgfSxcbiAgICAgIHsgbjogNCwgbGFiZWw6ICdTbGFtIEFwcHJvdmFsIFN0YW1wIScgfSxcbiAgICBdO1xuXG4gICAgY29uc3QgaGludHM6IFJlY29yZDxudW1iZXIsIHN0cmluZz4gPSB7XG4gICAgICAxOiAnU3RlcCAxOiBPcGVuIHRoZSBcIkV2aWRlbmNlIENsdWVzXCIgdGFiIGFuZCB0YXAgYSBjbHVlIGNhcmQgdG8gaW5zcGVjdCBpdCEnLFxuICAgICAgMjogJ1N0ZXAgMjogT24gdGhlIEJpYXMgUmFkYXIgKHJpZ2h0KSwgc2VsZWN0IFwiQW5jaG9yaW5nXCIgXHUyMDE0IHRoZSBpbmZsYXRlZCAkOTk5IHRhZyEnLFxuICAgICAgMzogJ1N0ZXAgMzogQ2hlY2sgb2ZmIHRoZSAyIHNtYXJ0IFN5c3RlbSAyIHN0ZXBzIChza2lwIHRoZSBydXNoZWQgU3lzdGVtIDEgdHJhcCEpLicsXG4gICAgICA0OiAnU3RlcCA0OiBSZWFkeSEgQ2xpY2sgdGhlIG9mZmljaWFsIEFwcHJvdmFsIFN0YW1wIHRvIGNlcnRpZnkgeW91ciBmaXJzdCBjYXNlIScsXG4gICAgfTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtYmFubmVyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1zdGVwc1wiPlxuICAgICAgICAgICR7c3RlcHNcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChzKSA9PiBgXG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInR1dC1jaGlwICR7cy5uIDwgc3RlcCA/ICdkb25lJyA6IHMubiA9PT0gc3RlcCA/ICdhY3RpdmUnIDogJyd9XCI+XG4gICAgICAgICAgICAgICR7cy5uIDwgc3RlcCA/ICdcdTI3MTMnIDogcy5ufS4gJHtzLmxhYmVsfVxuICAgICAgICAgICAgPC9zcGFuPmBcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1oaW50XCI+JHtlc2NhcGVIdG1sKGhpbnRzW3N0ZXBdID8/ICcnKX08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNhc2VGb2xkZXIoKTogc3RyaW5nIHtcbiAgICBjb25zdCBjID0gdGhpcy5zdGF0ZS5jdXJyZW50Q2FzZTtcbiAgICBjb25zdCB0YWIgPSB0aGlzLnN0YXRlLmFjdGl2ZVRhYjtcbiAgICBjb25zdCBpbnNwZWN0ZWRDb3VudCA9IHRoaXMuc3RhdGUuaW5zcGVjdGVkQ2x1ZXMuc2l6ZTtcbiAgICBjb25zdCB0b3RhbENsdWVzID0gYy5jbHVlcy5sZW5ndGg7XG4gICAgY29uc3QgaGFzVG9vbCA9IEJvb2xlYW4oYy50b29sRGF0YSk7XG4gICAgY29uc3QgdHV0U3RlcCA9IHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwO1xuXG4gICAgY29uc3QgZG9tYWluTWV0YTogUmVjb3JkPHN0cmluZywgeyBsYWJlbDogc3RyaW5nOyBjbHM6IHN0cmluZyB9PiA9IHtcbiAgICAgIGNvbnN1bWVyOiB7IGxhYmVsOiAnQ09OU1VNRVInLCBjbHM6ICdkb20tY29uc3VtZXInIH0sXG4gICAgICBtZWRpY2FsOiB7IGxhYmVsOiAnTUVESUNBTCcsIGNsczogJ2RvbS1tZWRpY2FsJyB9LFxuICAgICAgaGlyaW5nOiB7IGxhYmVsOiAnSElSSU5HJywgY2xzOiAnZG9tLWhpcmluZycgfSxcbiAgICB9O1xuICAgIGNvbnN0IGRvbSA9IGRvbWFpbk1ldGFbYy5kb21haW5dID8/IGRvbWFpbk1ldGEuY29uc3VtZXI7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJmb2xkZXItcGFuZWxcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZvbGRlci10YWJzXCIgcm9sZT1cInRhYmxpc3RcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZm9sZGVyLXRhYiAke3RhYiA9PT0gJ2JyaWVmJyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1hY3Rpb249XCJzZXQtdGFiXCIgZGF0YS10YWI9XCJicmllZlwiPlxuICAgICAgICAgICAgMS4gQnJpZWZcbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZm9sZGVyLXRhYiAke3RhYiA9PT0gJ2NsdWVzJyA/ICdhY3RpdmUnIDogJyd9ICR7dHV0U3RlcCA9PT0gMSAmJiB0YWIgIT09ICdjbHVlcycgPyAncHVsc2UtZ3VpZGUnIDogJyd9XCIgZGF0YS1hY3Rpb249XCJzZXQtdGFiXCIgZGF0YS10YWI9XCJjbHVlc1wiPlxuICAgICAgICAgICAgMi4gQ2x1ZXMgKCR7aW5zcGVjdGVkQ291bnR9LyR7dG90YWxDbHVlc30pXG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIGhhc1Rvb2xcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImZvbGRlci10YWIgdGFiLXRvb2wgJHt0YWIgPT09ICd0b29scycgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwic2V0LXRhYlwiIGRhdGEtdGFiPVwidG9vbHNcIj5cbiAgICAgICAgICAgICAgICAgIDMuIEFuYWx5c3QgVG9vbCBcdTI2MDVcbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmb2xkZXItYm9keVwiPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICB0aGlzLnN0YXRlLmNhc2VTdGFtcGVkXG4gICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJzdGFtcC1pbmstbWFya1wiIGRhdGEtYW5pbT1cIiR7ZXNjYXBlSHRtbCh0aGlzLmxhc3RTdGFtcEFuaW1LZXkpfVwiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YW1wLWluay1pbm5lclwiPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YW1wLWluay10b3BcIj5TWVNURU0gMiBWRVJJRklFRDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFtcC1pbmstbWFpblwiPkRFQklBU0VEPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YW1wLWluay1ib3RcIj5BUFBST1ZFRDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgIH1cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXNlLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhc2UtbWV0YS1yb3dcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXNlLWNvZGUgbW9ub1wiPiR7ZXNjYXBlSHRtbChjLmNvZGUpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkb21haW4tdGFnICR7ZG9tLmNsc31cIj4ke2RvbS5sYWJlbH08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cImNhc2UtdGl0bGVcIj4ke2VzY2FwZUh0bWwoYy50aXRsZSl9PC9oMj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICR7XG4gICAgICAgICAgICB0YWIgPT09ICdicmllZidcbiAgICAgICAgICAgICAgPyB0aGlzLnJlbmRlckJyaWVmVGFiKClcbiAgICAgICAgICAgICAgOiB0YWIgPT09ICdjbHVlcydcbiAgICAgICAgICAgICAgPyB0aGlzLnJlbmRlckNsdWVzVGFiKClcbiAgICAgICAgICAgICAgOiB0aGlzLnJlbmRlclRvb2xzVGFiKClcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJyaWVmVGFiKCk6IHN0cmluZyB7XG4gICAgY29uc3QgYyA9IHRoaXMuc3RhdGUuY3VycmVudENhc2U7XG4gICAgY29uc3QgdHV0U3RlcCA9IHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGFiLWNvbnRlbnRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInMxLXF1b3RlLWJveFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmFjay1sYWJlbCBzMS1sYWJlbFwiPlx1MjZBMSBTWVNURU0gMSBHVVQgUkVBQ1RJT048L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cInMxLXF1b3RlXCI+JHtlc2NhcGVIdG1sKGMuc3lzdGVtMVF1b3RlKX08L3A+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJicmllZi1jb3B5XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRyYWNrLWxhYmVsIHMyLWxhYmVsXCI+XHVEODNEXHVEQ0NCIFNDRU5BUklPIEJSSUVGPC9kaXY+XG4gICAgICAgICAgPHA+JHtlc2NhcGVIdG1sKGMuc2NlbmFyaW9CcmllZil9PC9wPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiYnJpZWYtZm9vdGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1zZWNvbmRhcnkgJHt0dXRTdGVwID09PSAxID8gJ3B1bHNlLWd1aWRlJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwic2V0LXRhYlwiIGRhdGEtdGFiPVwiY2x1ZXNcIj5cbiAgICAgICAgICAgIEluc3BlY3QgRXZpZGVuY2UgQ2x1ZXMgKCR7dGhpcy5zdGF0ZS5pbnNwZWN0ZWRDbHVlcy5zaXplfS8ke2MuY2x1ZXMubGVuZ3RofSkgXHUyMTkyXG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIGMudG9vbERhdGFcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImJ0bi10b29sLWN0YVwiIGRhdGEtYWN0aW9uPVwic2V0LXRhYlwiIGRhdGEtdGFiPVwidG9vbHNcIj5PcGVuICR7ZXNjYXBlSHRtbChjLnRvb2xEYXRhLnRpdGxlKX08L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2x1ZXNUYWIoKTogc3RyaW5nIHtcbiAgICBjb25zdCBjID0gdGhpcy5zdGF0ZS5jdXJyZW50Q2FzZTtcbiAgICBjb25zdCB0dXRTdGVwID0gdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXA7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0YWItY29udGVudFwiPlxuICAgICAgICA8cCBjbGFzcz1cInRhYi1pbnRyb1wiPlxuICAgICAgICAgIFRhcCBlYWNoIGV2aWRlbmNlIGNhcmQgdG8gaW5zcGVjdCBpdC4gV2F0Y2ggb3V0IGZvciA8c3Ryb25nPlJlZCBIZXJyaW5nczwvc3Ryb25nPiAoZGlzdHJhY3RpbmcgZGV0YWlscyB0aGF0IGRvIG5vdCBjYXVzZSB0aGUgYmlhcykhXG4gICAgICAgIDwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNsdWUtbGlzdFwiPlxuICAgICAgICAgICR7Yy5jbHVlc1xuICAgICAgICAgICAgLm1hcCgoY2x1ZSwgaSkgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBpbnNwZWN0ZWQgPSB0aGlzLnN0YXRlLmluc3BlY3RlZENsdWVzLmhhcyhjbHVlLmlkKTtcbiAgICAgICAgICAgICAgY29uc3QgYmFkZ2UgPSBpbnNwZWN0ZWRcbiAgICAgICAgICAgICAgICA/IGNsdWUuaXNNaXNkaXJlY3Rpb25cbiAgICAgICAgICAgICAgICAgID8gJzxzcGFuIGNsYXNzPVwiY2x1ZS1iYWRnZSBiYWRnZS1oZXJyaW5nXCI+UkVEIEhFUlJJTkc8L3NwYW4+J1xuICAgICAgICAgICAgICAgICAgOiAnPHNwYW4gY2xhc3M9XCJjbHVlLWJhZGdlIGJhZGdlLWNvcmVcIj5DT1JFIEVWSURFTkNFPC9zcGFuPidcbiAgICAgICAgICAgICAgICA6ICc8c3BhbiBjbGFzcz1cImNsdWUtYmFkZ2UgYmFkZ2UtdW5zZWVuXCI+VEFQIFRPIElOU1BFQ1Q8L3NwYW4+JztcbiAgICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2x1ZS1jYXJkICR7aW5zcGVjdGVkID8gKGNsdWUuaXNNaXNkaXJlY3Rpb24gPyAnaXMtaGVycmluZycgOiAnaXMtY29yZScpIDogJyd9ICR7dHV0U3RlcCA9PT0gMSAmJiBpID09PSAwID8gJ3B1bHNlLWd1aWRlJyA6ICcnfVwiXG4gICAgICAgICAgICAgICAgICBkYXRhLWFjdGlvbj1cImluc3BlY3QtY2x1ZVwiIGRhdGEtY2x1ZS1pZD1cIiR7ZXNjYXBlSHRtbChjbHVlLmlkKX1cIj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjbHVlLXRvcFwiPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNsdWUtbmFtZVwiPiR7ZXNjYXBlSHRtbChjbHVlLmxhYmVsKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICR7YmFkZ2V9XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwiY2x1ZS1kZXRhaWxcIj4ke2VzY2FwZUh0bWwoY2x1ZS5kZXRhaWwpfTwvcD5cbiAgICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICAgIGluc3BlY3RlZFxuICAgICAgICAgICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJjbHVlLW5vdGVcIj48c3Ryb25nPkFuYWx5c3QgTm90ZTo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKGNsdWUuYW5hbHlzdE5vdGUpfTwvZGl2PmBcbiAgICAgICAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvb2xzVGFiKCk6IHN0cmluZyB7XG4gICAgY29uc3QgdG9vbCA9IHRoaXMuc3RhdGUuY3VycmVudENhc2UudG9vbERhdGE7XG4gICAgaWYgKCF0b29sKSByZXR1cm4gJzxkaXYgY2xhc3M9XCJ0YWItY29udGVudFwiPjxwPk5vIGV4dHJhIHRvb2wgbmVlZGVkIG9uIHRoaXMgY2FzZS48L3A+PC9kaXY+JztcblxuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc3RhdGUudG9vbEFjdGl2YXRlZDtcbiAgICBsZXQgYmFzZVJhdGVIdG1sID0gJyc7XG4gICAgaWYgKGFjdGl2ZSAmJiB0eXBlb2YgdG9vbC5iYXNlUmF0ZVBlcmNlbnQgPT09ICdudW1iZXInKSB7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQodG9vbC5iYXNlUmF0ZVBlcmNlbnQpKSk7XG4gICAgICBjb25zdCBkb3RzID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogMTAwIH0sIChfLCBpKSA9PlxuICAgICAgICBgPHNwYW4gY2xhc3M9XCJici1kb3QgJHtpIDwgcGN0ID8gJ2JyLWhpdCcgOiAnJ31cIj48L3NwYW4+YFxuICAgICAgKS5qb2luKCcnKTtcbiAgICAgIGJhc2VSYXRlSHRtbCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImJhc2UtcmF0ZS1ib3hcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnItZ3JpZFwiPiR7ZG90c308L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnItY2FwdGlvblwiPiR7ZXNjYXBlSHRtbCh0b29sLmJhc2VSYXRlQ2FwdGlvbiA/PyBgJHtwY3R9JSBiYXNlIHJhdGVgKX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGFiLWNvbnRlbnRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRvb2wtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b29sLWhlYWRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJhY2stbGFiZWwgczItbGFiZWxcIj5cdUQ4M0VcdURERjAgUkVBTC1XT1JMRCBBTkFMWVNUIFRPT0w8L3NwYW4+XG4gICAgICAgICAgICA8aDMgY2xhc3M9XCJ0b29sLXRpdGxlXCI+JHtlc2NhcGVIdG1sKHRvb2wudGl0bGUpfTwvaDM+XG4gICAgICAgICAgICA8cCBjbGFzcz1cInRvb2wtcHJvbXB0XCI+JHtlc2NhcGVIdG1sKHRvb2wucHJvbXB0KX08L3A+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXRvb2wtdG9nZ2xlICR7YWN0aXZlID8gJ2lzLW9uJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLXRvb2xcIj5cbiAgICAgICAgICAgICR7YWN0aXZlID8gJ1x1MjcxMyBTeXN0ZW0gMiBGaWx0ZXIgQWN0aXZlIChUYXAgdG8gQ29tcGFyZSknIDogJ1x1MjVCNiBSdW4gJyArIGVzY2FwZUh0bWwodG9vbC50aXRsZSl9XG4gICAgICAgICAgPC9idXR0b24+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9vbC1jb21wYXJlICR7YWN0aXZlID8gJ3Nob3ctYWZ0ZXInIDogJ3Nob3ctYmVmb3JlJ31cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b29sLXBhbmUgcGFuZS1iZWZvcmVcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmUtdGFnIHMxLWxhYmVsXCI+JHtlc2NhcGVIdG1sKHRvb2wuYmVmb3JlTGFiZWwpfTwvZGl2PlxuICAgICAgICAgICAgICA8cD4ke2VzY2FwZUh0bWwodG9vbC5iZWZvcmVUZXh0KX08L3A+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIGFjdGl2ZVxuICAgICAgICAgICAgICAgID8gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9vbC1wYW5lIHBhbmUtYWZ0ZXJcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZS10YWcgczItbGFiZWxcIj4ke2VzY2FwZUh0bWwodG9vbC5hZnRlckxhYmVsKX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8cD4ke2VzY2FwZUh0bWwodG9vbC5hZnRlclRleHQpfTwvcD5cbiAgICAgICAgICAgICAgICAke2Jhc2VSYXRlSHRtbH1cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9vbC10YWtlYXdheVwiPlx1RDgzRFx1RENBMSAke2VzY2FwZUh0bWwodG9vbC50YWtlYXdheSl9PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUmFkYXJQYW5lbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGMgPSB0aGlzLnN0YXRlLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IHR1dFN0ZXAgPSB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcDtcbiAgICBjb25zdCBmZWVkYmFjayA9IHRoaXMuc3RhdGUubGFzdEZlZWRiYWNrO1xuICAgIGNvbnN0IHJlYWR5VG9TdGFtcCA9XG4gICAgICBCb29sZWFuKHRoaXMuc3RhdGUuc2VsZWN0ZWRCaWFzKSAmJlxuICAgICAgdGhpcy5zdGF0ZS5jaGVja2VkSXRlbXMuc2l6ZSA+IDAgJiZcbiAgICAgICF0aGlzLnN0YXRlLmNhc2VTdGFtcGVkO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxzZWN0aW9uIGNsYXNzPVwicmFkYXItcGFuZWxcIj5cbiAgICAgICAgPCEtLSBTWVNURU0gMSBCSUFTIFJBREFSIC0tPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZCByYWRhci1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmQtaGVhZFwiPlxuICAgICAgICAgICAgPGltZyBjbGFzcz1cIm1pbmktcmFkYXItaWNvbiAke3RoaXMuc3RhdGUuc2VsZWN0ZWRCaWFzID8gJ2xvY2tlZCcgOiAnJ31cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9yYWRhcl9lbWJsZW0ucG5nXCIgYWx0PVwiUmFkYXJcIiAvPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRyYWNrLWxhYmVsIHMxLWxhYmVsXCI+U1RFUCBBIFx1MjAyMiBTWVNURU0gMSBCSUFTIFJBREFSPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkLXN1YlwiPldoaWNoIG1lbnRhbCBzaG9ydGN1dCBpcyBzdGVlcmluZyBTeXN0ZW0gMT88L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJpYXMtZ3JpZFwiPlxuICAgICAgICAgICAgJHtCSUFTX0xJU1QubWFwKChiKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IHNlbGVjdGVkID0gdGhpcy5zdGF0ZS5zZWxlY3RlZEJpYXMgPT09IGIuaWQ7XG4gICAgICAgICAgICAgIGNvbnN0IGd1aWRlUHVsc2UgPSB0dXRTdGVwID09PSAyICYmIGIuaWQgPT09IGMuY29ycmVjdEJpYXM7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJpYXMtYnRuLXdyYXAgJHtzZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ30gJHtndWlkZVB1bHNlID8gJ3B1bHNlLWd1aWRlJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJpYXMtYnRuXCIgZGF0YS1hY3Rpb249XCJzZWxlY3QtYmlhc1wiIGRhdGEtYmlhcz1cIiR7Yi5pZH1cIiAke3RoaXMuc3RhdGUuY2FzZVN0YW1wZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImJpYXMtbmFtZVwiPiR7ZXNjYXBlSHRtbChiLm5hbWUpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJiaWFzLXRhZ1wiPiR7ZXNjYXBlSHRtbChiLnNob3J0VGFnKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJiaWFzLXBlZWtcIiBkYXRhLWFjdGlvbj1cInBlZWstY29uY2VwdFwiIGRhdGEtY29uY2VwdD1cIiR7Yi5pZH1cIiB0aXRsZT1cIkV4cGxhaW4gJHtlc2NhcGVIdG1sKGIubmFtZSl9XCIgYXJpYS1sYWJlbD1cIkV4cGxhaW4gJHtlc2NhcGVIdG1sKGIubmFtZSl9XCI+PzwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgfSkuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDwhLS0gU1lTVEVNIDIgREVCSUFTSU5HIENIRUNLTElTVCAtLT5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmQgY2hlY2tsaXN0LWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZC1oZWFkIGNvbXBhY3QtaGVhZFwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRyYWNrLWxhYmVsIHMyLWxhYmVsXCI+U1RFUCBCIFx1MjAyMiBTWVNURU0gMiBERUJJQVNJTkcgQ0hFQ0tMSVNUPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkLXN1YlwiPkNoZWNrIHRoZSBzbWFydCBTeXN0ZW0gMiBzdGVwcyAoc2tpcCBhbnkgU3lzdGVtIDEgdHJhcHMpOjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hlY2tsaXN0LWxpc3RcIj5cbiAgICAgICAgICAgICR7Yy5jaGVja2xpc3RcbiAgICAgICAgICAgICAgLm1hcCgoaXRlbSkgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNoZWNrZWQgPSB0aGlzLnN0YXRlLmNoZWNrZWRJdGVtcy5oYXMoaXRlbS5pZCk7XG4gICAgICAgICAgICAgICAgY29uc3QgZ3VpZGVQdWxzZSA9IHR1dFN0ZXAgPT09IDMgJiYgaXRlbS5pc0NvcnJlY3QgJiYgIWNoZWNrZWQ7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaGVjay1yb3cgJHtjaGVja2VkID8gJ2NoZWNrZWQnIDogJyd9ICR7Z3VpZGVQdWxzZSA/ICdwdWxzZS1ndWlkZScgOiAnJ31cIlxuICAgICAgICAgICAgICAgICAgICBkYXRhLWFjdGlvbj1cInRvZ2dsZS1jaGVja1wiIGRhdGEtaXRlbS1pZD1cIiR7ZXNjYXBlSHRtbChpdGVtLmlkKX1cIiAke3RoaXMuc3RhdGUuY2FzZVN0YW1wZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNoZWNrLWJveFwiPiR7Y2hlY2tlZCA/ICdcdTI3MTMnIDogJyd9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNoZWNrLXRleHRcIj4ke2VzY2FwZUh0bWwoaXRlbS50ZXh0KX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDwhLS0gRkVFREJBQ0sgLyBTVEFNUCBET0NLIC0tPlxuICAgICAgICAke1xuICAgICAgICAgIGZlZWRiYWNrXG4gICAgICAgICAgICA/IHRoaXMucmVuZGVyRmVlZGJhY2tDYXJkKClcbiAgICAgICAgICAgIDogYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGFtcC1kb2NrXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwic3RhbXAtYnRuICR7cmVhZHlUb1N0YW1wID8gJ3JlYWR5JyA6ICcnfSAke3R1dFN0ZXAgPT09IDQgPyAncHVsc2UtZ3VpZGUnIDogJyd9XCJcbiAgICAgICAgICAgICAgZGF0YS1hY3Rpb249XCJzbGFtLXN0YW1wXCIgJHt0aGlzLnN0YXRlLmNhc2VTdGFtcGVkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgPGltZyBjbGFzcz1cInN0YW1wLXNwcml0ZVwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL3N0YW1wX2FwcHJvdmVkLnBuZ1wiIGFsdD1cIkFwcHJvdmFsIFN0YW1wXCIgLz5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YW1wLWJ0bi1jb3B5XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFtcC1idG4tdGl0bGVcIj5TTEFNIEFQUFJPVkFMIFNUQU1QPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhbXAtYnRuLXN1YlwiPkNlcnRpZnkgU3lzdGVtIDIgRGViaWFzZWQgQXVkaXQ8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+YFxuICAgICAgICB9XG4gICAgICA8L3NlY3Rpb24+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRmVlZGJhY2tDYXJkKCk6IHN0cmluZyB7XG4gICAgY29uc3QgZmIgPSB0aGlzLnN0YXRlLmxhc3RGZWVkYmFjaztcbiAgICBpZiAoIWZiKSByZXR1cm4gJyc7XG5cbiAgICBpZiAoIWZiLm9rKSB7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stY2FyZCBmYi1jb2FjaFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmYi1oZWFkXCI+XHVEODNFXHVEREVEICR7ZXNjYXBlSHRtbChmYi5oZWFkbGluZSl9PC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJmYi1ib2R5XCI+JHtlc2NhcGVIdG1sKGZiLmJvZHkpfTwvcD5cbiAgICAgICAgICA8dWwgY2xhc3M9XCJmYi1oaW50c1wiPlxuICAgICAgICAgICAgJHtmYi5jb2FjaEhpbnRzLm1hcCgoaCkgPT4gYDxsaT4ke2VzY2FwZUh0bWwoaCl9PC9saT5gKS5qb2luKCcnKX1cbiAgICAgICAgICA8L3VsPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGFtcC1idG4gcmVhZHkgY29tcGFjdC1zdGFtcFwiIGRhdGEtYWN0aW9uPVwic2xhbS1zdGFtcFwiPlxuICAgICAgICAgICAgPGltZyBjbGFzcz1cInN0YW1wLXNwcml0ZSBzbVwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL3N0YW1wX2FwcHJvdmVkLnBuZ1wiIGFsdD1cIlN0YW1wXCIgLz5cbiAgICAgICAgICAgIDxzcGFuPlRyeSBTdGFtcGluZyBBZ2Fpbjwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnN0IGhhc05leHQgPSB0aGlzLnN0YXRlLmN1cnJlbnRDYXNlSW5kZXggKyAxIDwgQ0FTRVMubGVuZ3RoO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stY2FyZCBmYi1zdWNjZXNzXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJmYi10b3Atcm93XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJmYi1oZWFkXCI+XHUyNzEzICR7ZXNjYXBlSHRtbChmYi5oZWFkbGluZSl9PC9zcGFuPlxuICAgICAgICAgICR7ZmIuc2NvcmVFYXJuZWQgPiAwID8gYDxzcGFuIGNsYXNzPVwiZmItcHRzIG1vbm9cIj4rJHtmYi5zY29yZUVhcm5lZH0gUFRTPC9zcGFuPmAgOiAnJ31cbiAgICAgICAgPC9kaXY+XG4gICAgICAgICR7XG4gICAgICAgICAgZmIucmFua1VwVGl0bGVcbiAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJyYW5rLXVwLXBpbGxcIj5cdUQ4M0NcdURGQzUgUFJPTU9URUQgVE8gJHtlc2NhcGVIdG1sKGZiLnJhbmtVcFRpdGxlLnRvVXBwZXJDYXNlKCkpfSE8L2Rpdj5gXG4gICAgICAgICAgICA6ICcnXG4gICAgICAgIH1cbiAgICAgICAgPHAgY2xhc3M9XCJmYi1ib2R5XCI+JHtlc2NhcGVIdG1sKGZiLmJvZHkpfTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZiLXRha2Vhd2F5XCI+XG4gICAgICAgICAgPHN0cm9uZz5SZWFsLUxpZmUgVGlwOjwvc3Ryb25nPiAke2VzY2FwZUh0bWwoZmIuY29hY2hIaW50c1swXSA/PyAnJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZmItYWN0aW9uc1wiPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBoYXNOZXh0XG4gICAgICAgICAgICAgID8gYDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwibmV4dC1jYXNlXCI+TmV4dCBDYXNlIEZpbGUgXHUyMTkyPC9idXR0b24+YFxuICAgICAgICAgICAgICA6IGA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cImZpbmlzaC1zaGlmdFwiPlZpZXcgRmluYWwgQ3JlZGVudGlhbHMgXHUyMTkyPC9idXR0b24+YFxuICAgICAgICAgIH1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb25jZXB0TW9kYWwoY29uY2VwdElkOiBDb25jZXB0SWQpOiBzdHJpbmcge1xuICAgIGNvbnN0IGluZm8gPSBDT05DRVBUU1tjb25jZXB0SWRdO1xuICAgIGlmICghaW5mbykgcmV0dXJuICcnO1xuICAgIGNvbnN0IHJlbWFpbmluZyA9IHRoaXMuc3RhdGUuY29uY2VwdFF1ZXVlLmxlbmd0aDtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgdHJhY2stJHtpbmZvLnRyYWNrfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWRnZVwiPiR7ZXNjYXBlSHRtbChpbmZvLmJhZGdlKX08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7ZXNjYXBlSHRtbChpbmZvLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtZGVmXCI+JHtlc2NhcGVIdG1sKGluZm8ucGxhaW5EZWZpbml0aW9uKX08L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJveFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJveC1sYWJlbFwiPkVWRVJZREFZIEVYQU1QTEU8L2Rpdj5cbiAgICAgICAgICAgIDxwPiR7ZXNjYXBlSHRtbChpbmZvLmV2ZXJ5ZGF5RXhhbXBsZSl9PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib3ggdGlwLWJveFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJveC1sYWJlbFwiPlNZU1RFTSAyIFNVUEVSUE9XRVIgVElQPC9kaXY+XG4gICAgICAgICAgICA8cD4ke2VzY2FwZUh0bWwoaW5mby5kZWJpYXNUaXApfTwvcD5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLWxnIG1vZGFsLWN0YVwiIGRhdGEtYWN0aW9uPVwiZGlzbWlzcy1jb25jZXB0XCI+XG4gICAgICAgICAgICAke3JlbWFpbmluZyA+IDAgPyBgTmV4dCBUaXAgKCR7cmVtYWluaW5nfSBtb3JlKSBcdTIxOTJgIDogXCJHb3QgSXQgXHUyMDE0IExldCdzIEF1ZGl0IVwifVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclF1ZXVlRHJhd2VyKCk6IHN0cmluZyB7XG4gICAgY29uc3QgbWF4VW5sb2NrZWQgPSB0aGlzLnN0YXRlLm1heFVubG9ja2VkSW5kZXg7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtcXVldWVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRyYXdlci1jYXJkXCIgb25jbGljaz1cImV2ZW50LnN0b3BQcm9wYWdhdGlvbigpXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRyYXdlci1oZWFkXCI+XG4gICAgICAgICAgICA8aDM+QXVkaXQgQ2FzZSBRdWV1ZTwvaDM+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWljb24tYnRuXCIgZGF0YS1hY3Rpb249XCJjbG9zZS1xdWV1ZVwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJxdWV1ZS1saXN0XCI+XG4gICAgICAgICAgICAke0NBU0VTLm1hcCgoYywgaWR4KSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLnN0YXRlLnNhdmUuY29tcGxldGVkQ2FzZXMuaW5jbHVkZXMoYy5pZCk7XG4gICAgICAgICAgICAgIGNvbnN0IHVubG9ja2VkID0gaWR4IDw9IG1heFVubG9ja2VkO1xuICAgICAgICAgICAgICBjb25zdCBjdXJyZW50ID0gaWR4ID09PSB0aGlzLnN0YXRlLmN1cnJlbnRDYXNlSW5kZXg7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInF1ZXVlLWl0ZW0gJHtjdXJyZW50ID8gJ2N1cnJlbnQnIDogJyd9ICR7ZG9uZSA/ICdkb25lJyA6ICcnfSAkeyF1bmxvY2tlZCA/ICdsb2NrZWQnIDogJyd9XCJcbiAgICAgICAgICAgICAgICAgIGRhdGEtYWN0aW9uPVwib3Blbi1jYXNlXCIgZGF0YS1pbmRleD1cIiR7aWR4fVwiICR7IXVubG9ja2VkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJxLWxlZnRcIj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJxLWNvZGUgbW9ub1wiPiR7ZXNjYXBlSHRtbChjLmNvZGUpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJxLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGMudGl0bGUpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJxLXN0YXR1c1wiPiR7ZG9uZSA/ICdcdTI3MTMgQXVkaXRlZCcgOiB1bmxvY2tlZCA/ICdPcGVuJyA6ICdcdUQ4M0RcdUREMTIgTG9ja2VkJ308L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHbG9zc2FyeU1vZGFsKCk6IHN0cmluZyB7XG4gICAgY29uc3Qga2V5czogQ29uY2VwdElkW10gPSBbXG4gICAgICAnZHVhbF90cmFjaycsXG4gICAgICAnYW5jaG9yaW5nJyxcbiAgICAgICdmcmFtaW5nJyxcbiAgICAgICdzdW5rX2Nvc3QnLFxuICAgICAgJ2F2YWlsYWJpbGl0eScsXG4gICAgICAncmVwcmVzZW50YXRpdmVuZXNzJyxcbiAgICAgICdjb3N0X2JlbmVmaXRfc2hlZXQnLFxuICAgICAgJ2Jhc2VfcmF0ZV9jYWxjJyxcbiAgICAgICdibGluZF9yZXZpZXdfZmlsdGVyJyxcbiAgICBdO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIiBkYXRhLWFjdGlvbj1cImNsb3NlLWdsb3NzYXJ5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkcmF3ZXItY2FyZCBnbG9zc2FyeS1jYXJkXCIgb25jbGljaz1cImV2ZW50LnN0b3BQcm9wYWdhdGlvbigpXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRyYXdlci1oZWFkXCI+XG4gICAgICAgICAgICA8aDM+QW5hbHlzdCBGaWVsZCBHbG9zc2FyeTwvaDM+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWljb24tYnRuXCIgZGF0YS1hY3Rpb249XCJjbG9zZS1nbG9zc2FyeVwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1saXN0XCI+XG4gICAgICAgICAgICAke2tleXNcbiAgICAgICAgICAgICAgLm1hcCgoaykgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGMgPSBDT05DRVBUU1trXTtcbiAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzLWVudHJ5IHRyYWNrLSR7Yy50cmFja31cIj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGMudGl0bGUpfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8cCBjbGFzcz1cImdsb3NzLWRlZlwiPiR7ZXNjYXBlSHRtbChjLnBsYWluRGVmaW5pdGlvbil9PC9wPlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERlc2tDYW52YXMgfSBmcm9tICcuL2NhbnZhcy9kZXNrQ2FudmFzJztcbmltcG9ydCB7IENBU0VTIH0gZnJvbSAnLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7IEJJQVNfTElTVCB9IGZyb20gJy4vZGF0YS9nbG9zc2FyeSc7XG5pbXBvcnQgeyBHYW1lU3RhdGUgfSBmcm9tICcuL3N0YXRlJztcbmltcG9ydCB7IERlc2tVSSB9IGZyb20gJy4vdWkvRGVza1VJJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBDb250aW51ZSBldmVuIGlmIEZvbnRGYWNlU2V0IGNoZWNrIGZhaWxzXG4gIH1cblxuICBjb25zdCBjYW52YXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgY29uc3QgYXBwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICBpZiAoIWNhbnZhc0VsIHx8ICFhcHBFbCkge1xuICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjZGVzay1jYW52YXMgb3IgI2FwcCBtb3VudCBlbGVtZW50cycpO1xuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4gIGNvbnN0IGRlc2tDYW52YXMgPSBuZXcgRGVza0NhbnZhcyhjYW52YXNFbCk7XG4gIGNvbnN0IHN0YXRlID0gbmV3IEdhbWVTdGF0ZSgpO1xuICBjb25zdCB1aSA9IG5ldyBEZXNrVUkoYXBwRWwsIHN0YXRlLCBhdWRpbywgZGVza0NhbnZhcyk7XG5cbiAgdm9pZCBzdGF0ZS5oeWRyYXRlKCk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGFuYWx5c3RzXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB1aS5yZW5kZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdm9pZCBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgICBzdGF0ZS5zdGFydFNoaWZ0KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoc3RhdGUuYWN0aXZlQ29uY2VwdE1vZGFsICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCdjaGVja190aWNrJyk7XG4gICAgICAgIHN0YXRlLmRpc21pc3NDb25jZXB0TW9kYWwoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXN0YXRlLmFjdGl2ZUNvbmNlcHRNb2RhbCAmJiAhc3RhdGUuY2FzZVN0YW1wZWQpIHtcbiAgICAgICAgY29uc3QgbnVtID0gTnVtYmVyKGUua2V5KTtcbiAgICAgICAgaWYgKG51bSA+PSAxICYmIG51bSA8PSBCSUFTX0xJU1QubGVuZ3RoKSB7XG4gICAgICAgICAgdm9pZCBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIGF1ZGlvLnBsYXlTZngoJ3JhZGFyX3BpbmcnKTtcbiAgICAgICAgICBkZXNrQ2FudmFzLnRyaWdnZXJSYWRhclBpbmcoMC43MiwgMC4zNiwgJyNGMjZBNEYnKTtcbiAgICAgICAgICBzdGF0ZS5zZWxlY3RCaWFzKEJJQVNfTElTVFtudW0gLSAxXS5pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uICYgY2xvY2sgbG9vcFxuICBsZXQgbGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGxldCByYWZJZCA9IDA7XG5cbiAgY29uc3Qgc3RlcEZyYW1lID0gKGR0OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBkZXNrQ2FudmFzLnN0ZXAoZHQpO1xuICAgIGNvbnN0IGxvd1RpY2sgPSBzdGF0ZS50aWNrKGR0KTtcbiAgICBpZiAobG93VGljaykge1xuICAgICAgYXVkaW8ucGxheVNmeCgnY2xvY2tfdGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBsb29wID0gKG5vdzogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSBsYXN0VHMpIC8gMTAwMCkpO1xuICAgIGxhc3RUcyA9IG5vdztcbiAgICBpZiAoIXN0YXRlLnBhdXNlZCkge1xuICAgICAgc3RlcEZyYW1lKGR0KTtcbiAgICB9XG4gICAgcmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICB9O1xuICByYWZJZCA9IHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXVubG9hZCcsICgpID0+IHtcbiAgICB3aW5kb3cuY2FuY2VsQW5pbWF0aW9uRnJhbWUocmFmSWQpO1xuICAgIGRlc2tDYW52YXMuZGlzcG9zZSgpO1xuICAgIHN0YXRlLmRpc3Bvc2UoKTtcbiAgICBhdWRpby5kaXNwb3NlKCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgcGxheXRlc3QgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHN0YXRlLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHN0YXRlLnNhdmUuc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICByYW5rOiBzdGF0ZS5yYW5rLnRpdGxlLFxuICAgICAgICAgIGNhc2VJbmRleDogc3RhdGUuY3VycmVudENhc2VJbmRleCxcbiAgICAgICAgICBjYXNlSWQ6IHN0YXRlLmN1cnJlbnRDYXNlLmlkLFxuICAgICAgICAgIGNhbGlicmF0aW9uUGN0OiBzdGF0ZS5jYWxpYnJhdGlvblBjdCxcbiAgICAgICAgICBjb21wbGV0ZWRDb3VudDogc3RhdGUuc2F2ZS5jb21wbGV0ZWRDYXNlcy5sZW5ndGgsXG4gICAgICAgICAgdG90YWxDYXNlczogQ0FTRVMubGVuZ3RoLFxuICAgICAgICAgIHR1dG9yaWFsU3RlcDogc3RhdGUudHV0b3JpYWxTdGVwLFxuICAgICAgICAgIHNlbGVjdGVkQmlhczogc3RhdGUuc2VsZWN0ZWRCaWFzLFxuICAgICAgICAgIGNoZWNrZWRDb3VudDogc3RhdGUuY2hlY2tlZEl0ZW1zLnNpemUsXG4gICAgICAgICAgY2xvY2tFbmFibGVkOiBzdGF0ZS5zYXZlLmNsb2NrRW5hYmxlZCxcbiAgICAgICAgICB0aW1lTGVmdDogTWF0aC5yb3VuZChzdGF0ZS50aW1lTGVmdCksXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc3RlcEZyYW1lKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc3RhdGUucGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgbGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgfSxcbiAgICBvcGVuQ2FzZShpbmRleDogbnVtYmVyKSB7XG4gICAgICBzdGF0ZS5zdGFydENhc2UoaW5kZXgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFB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QUssS0FBSyxJQUFJLElBQUksTUFBTSxVQUFVLEdBQUksQ0FBQztBQUMzRCxlQUFTO0FBQ1QsVUFBSSxDQUFDLE1BQU0sUUFBUTtBQUNqQixrQkFBVSxFQUFFO0FBQUEsTUFDZDtBQUNBLGNBQVEsT0FBTyxzQkFBc0IsSUFBSTtBQUFBLElBQzNDO0FBQ0EsWUFBUSxPQUFPLHNCQUFzQixJQUFJO0FBRXpDLFdBQU8saUJBQWlCLGdCQUFnQixNQUFNO0FBQzVDLGFBQU8scUJBQXFCLEtBQUs7QUFDakMsaUJBQVcsUUFBUTtBQUNuQixZQUFNLFFBQVE7QUFDZCxZQUFNLFFBQVE7QUFBQSxJQUNoQixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPO0FBQUEsVUFDTCxRQUFRLE1BQU07QUFBQSxVQUNkLE9BQU8sTUFBTSxLQUFLO0FBQUEsVUFDbEIsT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFlBQ04sTUFBTSxNQUFNLEtBQUs7QUFBQSxZQUNqQixXQUFXLE1BQU07QUFBQSxZQUNqQixRQUFRLE1BQU0sWUFBWTtBQUFBLFlBQzFCLGdCQUFnQixNQUFNO0FBQUEsWUFDdEIsZ0JBQWdCLE1BQU0sS0FBSyxlQUFlO0FBQUEsWUFDMUMsWUFBWSxNQUFNO0FBQUEsWUFDbEIsY0FBYyxNQUFNO0FBQUEsWUFDcEIsY0FBYyxNQUFNO0FBQUEsWUFDcEIsY0FBYyxNQUFNLGFBQWE7QUFBQSxZQUNqQyxjQUFjLE1BQU0sS0FBSztBQUFBLFlBQ3pCLFVBQVUsS0FBSyxNQUFNLE1BQU0sUUFBUTtBQUFBLFVBQ3JDO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsb0JBQVUsRUFBRTtBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxTQUFTO0FBQUEsTUFDakI7QUFBQSxNQUNBLFNBQVM7QUFDUCxjQUFNLFNBQVM7QUFDZixpQkFBUyxZQUFZLElBQUk7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsU0FBUyxPQUFlO0FBQ3RCLGNBQU0sVUFBVSxLQUFLO0FBQUEsTUFDdkI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiZmVlZGJhY2siXQp9Cg==
