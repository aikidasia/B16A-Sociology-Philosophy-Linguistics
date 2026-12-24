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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.32,
    sfxVolume: 0.72,
    muteStorageKey: "sponsor_sleuth_muted",
    defaultSfxMinGapMs: 45
  });
  var loaded = false;
  var unlocked = false;
  async function initAudio() {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: "assets/audio/bgm_sleuth.mp3",
      click: "assets/audio/click.wav",
      scan: "assets/audio/scan_beep.wav",
      clue: "assets/audio/clue_found.wav",
      stamp_ad: "assets/audio/stamp_ad.wav",
      stamp_ok: "assets/audio/stamp_ok.wav",
      error: "assets/audio/error_buzz.wav",
      shift_clear: "assets/audio/shift_clear.wav"
    });
  }
  function unlockAndStartBgm() {
    if (!unlocked) {
      unlocked = true;
      audio.unlock();
    }
    audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 400 });
  }
  function playSfx(key, volume = 1) {
    if (!unlocked) {
      unlocked = true;
      audio.unlock();
    }
    audio.playSfx(key, { volume, jitter: 0.04 });
  }
  function toggleMute() {
    return audio.toggleMute();
  }
  function isMuted() {
    return audio.isMuted();
  }

  // src/canvas.ts
  var WorkstationCanvas = class {
    canvas;
    ctx;
    bgImg;
    bgLoaded = false;
    width = 1280;
    height = 720;
    dpr = 1;
    beltOffset = 0;
    pulseTime = 0;
    pointerX = -999;
    pointerY = -999;
    pointerActive = false;
    particles = [];
    waves = [];
    beltSpeedPx = 42;
    gateUrgency = 0;
    // 0..1
    isPaused = false;
    onResizeBound;
    onPointerMoveBound;
    onPointerLeaveBound;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/backgrounds/audit_desk_bg.png";
      this.onResizeBound = () => this.resize();
      this.onPointerMoveBound = (e) => {
        this.pointerX = e.clientX;
        this.pointerY = e.clientY;
        this.pointerActive = true;
      };
      this.onPointerLeaveBound = () => {
        this.pointerActive = false;
      };
      window.addEventListener("resize", this.onResizeBound);
      window.addEventListener("pointermove", this.onPointerMoveBound);
      window.addEventListener("pointerleave", this.onPointerLeaveBound);
      this.resize();
    }
    resize() {
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    setMotionState(beltSpeedPx, gateUrgency, isPaused) {
      this.beltSpeedPx = beltSpeedPx;
      this.gateUrgency = Math.max(0, Math.min(1, gateUrgency));
      this.isPaused = isPaused;
    }
    triggerScanWave(x, y, color = "#4ade80") {
      this.waves.push({
        x,
        y,
        radius: 12,
        maxRadius: 150,
        color
      });
    }
    spawnBurst(x, y, color, count = 22) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const speed = 70 + Math.random() * 190;
        const maxLife = 0.45 + Math.random() * 0.4;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          size: 3 + Math.random() * 4,
          alpha: 1,
          life: 0,
          maxLife,
          color
        });
      }
    }
    step(dt) {
      const safeDt = Math.min(dt, 0.1);
      this.pulseTime += safeDt;
      if (!this.isPaused) {
        this.beltOffset = (this.beltOffset + this.beltSpeedPx * safeDt) % 56;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += safeDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.vy += 260 * safeDt;
        p.alpha = 1 - p.life / p.maxLife;
      }
      for (let i = this.waves.length - 1; i >= 0; i--) {
        const w = this.waves[i];
        w.radius += 360 * safeDt;
        if (w.radius >= w.maxRadius) {
          this.waves.splice(i, 1);
        }
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#0b1220";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded) {
        const imgAspect = this.bgImg.width / this.bgImg.height;
        const viewAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (viewAspect > imgAspect) {
          dh = w / imgAspect;
          dy = (h - dh) * 0.5;
        } else {
          dw = h * imgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.18, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      grad.addColorStop(0, "rgba(15, 23, 42, 0.18)");
      grad.addColorStop(1, "rgba(5, 10, 20, 0.72)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      const trackY = h * 0.5;
      const trackH = Math.min(260, Math.max(130, h * 0.36));
      const trackTop = trackY - trackH * 0.5;
      ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(0, trackTop, w, trackH);
      ctx.fillStyle = "rgba(51, 65, 85, 0.85)";
      ctx.fillRect(0, trackTop, w, 6);
      ctx.fillRect(0, trackTop + trackH - 6, w, 6);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, trackTop + 6, w, trackH - 12);
      ctx.clip();
      const step = 56;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.13)";
      ctx.lineWidth = 3;
      for (let x = -step + this.beltOffset; x < w + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, trackTop + 8);
        ctx.lineTo(x, trackTop + trackH - 8);
        ctx.stroke();
        ctx.strokeStyle = "rgba(74, 222, 128, 0.14)";
        ctx.beginPath();
        ctx.moveTo(x + 14, trackY - 22);
        ctx.lineTo(x + 28, trackY);
        ctx.lineTo(x + 14, trackY + 22);
        ctx.stroke();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.13)";
      }
      ctx.restore();
      const gateX = w - Math.max(22, w * 0.035);
      const pulse = 0.65 + 0.35 * Math.sin(this.pulseTime * (this.gateUrgency > 0.7 ? 12 : 4));
      const gateColor = this.gateUrgency > 0.72 ? `rgba(239, 68, 68, ${0.55 * pulse})` : this.gateUrgency > 0.45 ? `rgba(245, 158, 11, ${0.45 * pulse})` : `rgba(56, 189, 248, ${0.35 * pulse})`;
      ctx.save();
      ctx.strokeStyle = gateColor;
      ctx.lineWidth = 4;
      ctx.shadowColor = this.gateUrgency > 0.72 ? "#ef4444" : "#38bdf8";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(gateX, trackTop - 16);
      ctx.lineTo(gateX, trackTop + trackH + 16);
      ctx.stroke();
      ctx.restore();
      for (const wave of this.waves) {
        const alpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
        ctx.save();
        ctx.strokeStyle = wave.color;
        ctx.globalAlpha = alpha * 0.75;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (this.pointerActive && this.pointerX > 0 && this.pointerY > 0) {
        ctx.save();
        const g = ctx.createRadialGradient(
          this.pointerX,
          this.pointerY,
          4,
          this.pointerX,
          this.pointerY,
          74
        );
        g.addColorStop(0, "rgba(74, 222, 128, 0.16)");
        g.addColorStop(0.6, "rgba(34, 197, 94, 0.06)");
        g.addColorStop(1, "rgba(34, 197, 94, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(this.pointerX, this.pointerY, 74, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    dispose() {
      window.removeEventListener("resize", this.onResizeBound);
      window.removeEventListener("pointermove", this.onPointerMoveBound);
      window.removeEventListener("pointerleave", this.onPointerLeaveBound);
    }
  };

  // src/data/cards.ts
  var TUTORIAL_CARDS = [
    {
      id: "tut_ad_1",
      shift: 0,
      format: "lifestyle_article",
      formatLabel: "LIFESTYLE ARTICLE",
      conceptId: "native_advertorial",
      publication: "SunnyDay Living",
      domain: "sunnydayliving.example",
      urlPath: "/wellness/5-morning-hydration-hacks",
      author: "By Brand Studio Team",
      headline: "5 Easy Morning Hydration Hacks Every Student Needs",
      snippet: "Starting your morning with crisp cold water boosts energy! Most experts agree that carrying a GlowSip Thermal Flask makes hydration effortless all day.",
      thumbnail: "assets/sprites/thumb_lifestyle.png",
      isSponsored: true,
      clues: [
        {
          id: "tut1_badge",
          slot: "badge",
          label: "Header Micro-Tag",
          surfaceText: "Wellness \u2022 3 min read",
          revealedText: "PAID PARTNER CONTENT \u2014 GlowSip Co.",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: 'Tiny grey micro-label reveals GlowSip Co. paid for this "article".'
        },
        {
          id: "tut1_foot",
          slot: "footnote",
          label: "Author & Funding Note",
          surfaceText: "Written by SunnyDay Studio",
          revealedText: "Created with GlowSip Marketing Desk (Not newsroom staff)",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: '"Brand Studio" means advertisers\u2014not independent reporters\u2014wrote it.'
        }
      ],
      factCheckTitle: "Native Advertorial Caught!",
      factCheckNote: "This looked like a helpful lifestyle tip list, but GlowSip Co. paid the Brand Studio to promote their water bottle.",
      sourceNote: 'Source Check: "Partner Content" micro-tag + Brand Studio byline.'
    },
    {
      id: "tut_ind_1",
      shift: 0,
      format: "consumer_report",
      formatLabel: "CONSUMER REPORT",
      conceptId: "independent_reporting",
      publication: "Civic Lens Weekly",
      domain: "civiclens.example",
      urlPath: "/tests/school-backpacks-durability-2026",
      author: "By Maya Lin, Staff Reporter",
      headline: "We Drop-Tested 12 School Backpacks for 6 Months\u20143 Zippers Failed",
      snippet: "Our lab loaded each backpack with 15 pounds of textbooks. Two budget packs outlasted pricey designer models, though every pack had strap wear.",
      thumbnail: "assets/sprites/thumb_journalism.png",
      isSponsored: false,
      clues: [
        {
          id: "tut2_badge",
          slot: "badge",
          label: "Editorial Tag",
          surfaceText: "Consumer Lab \u2022 Tested",
          revealedText: "INDEPENDENT DESK \u2014 Reader-Supported",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Verified independent reporting desk with no advertiser control."
        },
        {
          id: "tut2_foot",
          slot: "footnote",
          label: "Funding Disclosure",
          surfaceText: "Testing Methodology Note",
          revealedText: "All 12 backpacks bought anonymously at retail stores. Zero brand funding.",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Reporters bought every item themselves and reported both pros and flaws."
        }
      ],
      factCheckTitle: "Independent Journalism Preserved!",
      factCheckNote: "No brand paid for this test\u2014reporters bought the backpacks anonymously and shared honest flaws alongside strengths.",
      sourceNote: "Source Check: Reader-funded lab + anonymous retail purchases."
    }
  ];
  var SHIFT_CARDS = [
    // ================= SHIFT 1: LIFESTYLE BLOGS & SOCIAL FEEDS =================
    {
      id: "s1_c1",
      shift: 1,
      format: "lifestyle_article",
      formatLabel: "LIFESTYLE BLOG",
      conceptId: "native_advertorial",
      publication: "FreshNest Daily",
      domain: "freshnest.example",
      urlPath: "/breakfast/berry-bowls-better-grades",
      author: "By Creative Partner Desk",
      headline: "Why Switching to CrunchBerry Granola Could Upgrade Your Study Mornings",
      snippet: "Busy families are raving about crisp berry bowls. Just one scoop of CrunchBerry Gold adds sweet crunch that keeps homework stress away.",
      thumbnail: "assets/sprites/thumb_lifestyle.png",
      isSponsored: true,
      clues: [
        {
          id: "s1_c1_badge",
          slot: "badge",
          label: "Header Micro-Tag",
          surfaceText: "Family Food \u2022 Featured",
          revealedText: "SPONSORED POST \u2014 CrunchBerry Foods",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: '"Featured" hides a paid placement bought by CrunchBerry Foods.'
        },
        {
          id: "s1_c1_foot",
          slot: "footnote",
          label: "Editorial Footnote",
          surfaceText: "FreshNest Partner Network",
          revealedText: "Paid advertorial \u2014 CrunchBerry approved all product claims.",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: "The snack company had final approval over the article text."
        }
      ],
      factCheckTitle: "Paid Food Advertorial Flagged!",
      factCheckNote: "Even though it reads like a family breakfast blog, CrunchBerry Foods paid for and approved the story.",
      sourceNote: 'Source Check: Hidden "Sponsored Post" header + brand-approved copy.'
    },
    {
      id: "s1_c2",
      shift: 1,
      format: "consumer_report",
      formatLabel: "LOCAL JOURNALISM",
      conceptId: "independent_reporting",
      publication: "Oakridge Youth Chronicle",
      domain: "oakridgechronicle.example",
      urlPath: "/schools/cafeteria-water-fountain-audit",
      author: "By Devon Ortiz, Education Desk",
      headline: "City Tests Show 4 Middle-School Water Fountains Need Filter Upgrades",
      snippet: "Public water-quality logs obtained by reporters show most schools passed cleanly, while four older hallways are scheduled for free city filter swaps.",
      thumbnail: "assets/sprites/thumb_journalism.png",
      isSponsored: false,
      clues: [
        {
          id: "s1_c2_badge",
          slot: "badge",
          label: "Section Label",
          surfaceText: "Local News \u2022 Verified",
          revealedText: "PUBLIC RECORDS REPORT \u2014 No Sponsors",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Backed by public city testing logs with no product promotion."
        },
        {
          id: "s1_c2_foot",
          slot: "footnote",
          label: "Source Citation",
          surfaceText: "Data Source: City Water Lab",
          revealedText: "Open municipal dataset + interviews with parents and school nurses.",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Transparent public data and multiple independent interviews."
        }
      ],
      factCheckTitle: "Independent Local Reporting Verified!",
      factCheckNote: "This report cites public city test records and does not sell or promote any commercial product.",
      sourceNote: "Source Check: Public municipal water records + local newsroom."
    },
    {
      id: "s1_c3",
      shift: 1,
      format: "social_post",
      formatLabel: "SOCIAL FEED",
      conceptId: "native_advertorial",
      publication: "SnapTrend Feed",
      domain: "snaptrend.example",
      urlPath: "/posts/sunny-shades-summer-must-have",
      author: "@StyleScoutDaily",
      headline: "Everyone at the Park Is Suddenly Wearing SunBeam Shades\u2014Here Is Why",
      snippet: "We spotted these tortoiseshell frames everywhere this weekend! Tap below before their flash drop sells out tonight.",
      thumbnail: "assets/sprites/thumb_lifestyle.png",
      isSponsored: true,
      clues: [
        {
          id: "s1_c3_badge",
          slot: "badge",
          label: "Post Tag",
          surfaceText: "Trending Now \u2022 Style",
          revealedText: "PROMOTED PLACEMENT \u2014 Paid by SunBeam Optics",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: '"Trending Now" is actually a paid boost from SunBeam Optics.'
        },
        {
          id: "s1_c3_body",
          slot: "body",
          label: "Urgency Hook",
          surfaceText: "Tap before flash drop ends!",
          revealedText: "AD COPY: Artificial countdown script supplied by brand.",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: 'Fake urgency ("sells out tonight") is a classic disguised-ad tactic.'
        }
      ],
      factCheckTitle: "Stealth Promoted Post Caught!",
      factCheckNote: 'A "Trending" style post was actually paid for by SunBeam Optics using urgency language to push quick clicks.',
      sourceNote: "Source Check: Promoted placement tag + brand ad script."
    },
    {
      id: "s1_c4",
      shift: 1,
      format: "consumer_report",
      formatLabel: "CONSUMER GUIDE",
      conceptId: "independent_reporting",
      publication: "Parent & Kid Consumer Watch",
      domain: "pkconsumerwatch.example",
      urlPath: "/guides/insulated-bottle-leak-test",
      author: "By Priya Nair, Product Tester",
      headline: "Leak-Proof Lunchbox Bottles: 8 Brands Tested in Real School Bags",
      snippet: "We tossed 8 stainless bottles into tumbling backpacks for a week. Three leaked near the lid latch; our top pick costs $14 and has no fancy logo.",
      thumbnail: "assets/sprites/thumb_journalism.png",
      isSponsored: false,
      clues: [
        {
          id: "s1_c4_badge",
          slot: "badge",
          label: "Editorial Policy",
          surfaceText: "Independent Lab Review",
          revealedText: "NONPROFIT LAB \u2014 Zero Ads Accepted",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Nonprofit consumer testing organization that accepts no brand payments."
        },
        {
          id: "s1_c4_foot",
          slot: "footnote",
          label: "Purchase Note",
          surfaceText: "How we tested these bottles",
          revealedText: "Purchased at 3 local stores; full leak scores published for all 8 models.",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Clear testing method and fair comparison across multiple brands."
        }
      ],
      factCheckTitle: "Trustworthy Consumer Guide Approved!",
      factCheckNote: "This nonprofit lab tested 8 competing brands fairly, bought them at retail, and clearly showed which ones leaked.",
      sourceNote: "Source Check: Nonprofit consumer lab + full comparison data."
    },
    // ================= SHIFT 2: INFLUENCER UNBOXINGS & AFFILIATE LINKS =================
    {
      id: "s2_c1",
      shift: 2,
      format: "influencer_unboxing",
      formatLabel: "INFLUENCER UNBOXING",
      conceptId: "influencer_unboxing",
      publication: "VibeStream Shorts",
      domain: "vibestream.example",
      urlPath: "/watch/zoe-honest-headphones-unboxing",
      author: "@ZoePlaysDaily (1.2M followers)",
      headline: "OMG!! Unbox These Mystery Neon Headphones With Me!!",
      snippet: "Besties, I literally just found this box on my porch! The bass on PulsePop Air is unreal\u201410/10 no flaws at all, go grab a pair!",
      thumbnail: "assets/sprites/thumb_unboxing.png",
      isSponsored: true,
      clues: [
        {
          id: "s2_c1_badge",
          slot: "badge",
          label: "Hidden Hashtag",
          surfaceText: "#unboxing #tech #music ...more",
          revealedText: "BURIED TAG: #PulsePopPartner #PaidReview #Gifted",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: 'Paid sponsorship hashtags were buried behind "...more".'
        },
        {
          id: "s2_c1_foot",
          slot: "footnote",
          label: "Creator Disclosure",
          surfaceText: "Links in bio!",
          revealedText: "Brand sent free pre-release kit + paid $4,500 creator fee.",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: 'Calling a paid PR kit a "surprise porch box" misleads viewers.'
        }
      ],
      factCheckTitle: "Undisclosed Influencer Ad Flagged!",
      factCheckNote: 'The creator was paid and gifted a pre-release PR box by PulsePop, but hid #PaidReview behind the "...more" fold.',
      sourceNote: "Source Check: Buried #PulsePopPartner tag + paid creator fee."
    },
    {
      id: "s2_c2",
      shift: 2,
      format: "lifestyle_article",
      formatLabel: "TECH ROUNDUP",
      conceptId: "affiliate_link",
      publication: "GadgetScout List",
      domain: "gadgetscout.example",
      urlPath: "/best-study-headphones?ref=scout_comm20&aff_id=994",
      author: "By Deal Editor",
      headline: "Top 3 Study Headphones You Should Click & Buy Today",
      snippet: "Skip reading long reviews\u2014just click our special green checkout buttons below for the hottest headphones we picked from online catalogs.",
      thumbnail: "assets/sprites/thumb_unboxing.png",
      isSponsored: true,
      clues: [
        {
          id: "s2_c2_url",
          slot: "url",
          label: "Browser Address Bar",
          surfaceText: "gadgetscout.example/best-study-headphones...",
          revealedText: "AFFILIATE CODE: ?ref=scout_comm20&aff_id=994 (12% payout!)",
          isSuspicious: true,
          requiredTool: "url_inspector",
          explanation: "The URL contains hidden affiliate tracking codes that pay a 12% commission."
        },
        {
          id: "s2_c2_foot",
          slot: "footnote",
          label: "Testing Note",
          surfaceText: "Curated by Deal Editor",
          revealedText: "Items were NOT physically tested\u2014ranked by highest affiliate payout.",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: "Ranking products by commission payout instead of real testing is a conflict of interest."
        }
      ],
      factCheckTitle: "Hidden Affiliate Link Trap Caught!",
      factCheckNote: "The URL carried ?ref=scout_comm20&aff_id=994, and the site ranked headphones by sales commission without ever testing them.",
      sourceNote: "Source Check: URL Inspector caught ?ref= & ?aff_id= tracking codes."
    },
    {
      id: "s2_c3",
      shift: 2,
      format: "consumer_report",
      formatLabel: "TECH BENCHMARK",
      conceptId: "independent_reporting",
      publication: "SoundCheck Civic Lab",
      domain: "soundchecklab.example",
      urlPath: "/reviews/kids-volume-limited-headphones",
      author: "By Samira Haddad, Audio Engineer",
      headline: "Do Volume-Limited Kids Headphones Really Stay Under 85 Decibels?",
      snippet: "Using an acoustic test rig, we measured 10 kids headphones. Four exceeded safe volume limits by 9 dB\u2014here is the full chart so parents can check.",
      thumbnail: "assets/sprites/thumb_journalism.png",
      isSponsored: false,
      clues: [
        {
          id: "s2_c3_url",
          slot: "url",
          label: "Browser Address Bar",
          surfaceText: "soundchecklab.example/reviews/kids-volume...",
          revealedText: "CLEAN URL \u2014 Zero affiliate parameters or tracking referrals.",
          isSuspicious: false,
          requiredTool: "url_inspector",
          explanation: "No ?ref= or commission tracking parameters in the address."
        },
        {
          id: "s2_c3_foot",
          slot: "footnote",
          label: "Lab Funding Note",
          surfaceText: "Methodology & Funding",
          revealedText: "Funded by hearing-safety nonprofit grant. No shopping links.",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Independent lab testing focused on student hearing safety."
        }
      ],
      factCheckTitle: "Independent Safety Test Approved!",
      factCheckNote: "Clean URL, transparent acoustic measurements, and zero shopping commissions\u2014classic independent consumer reporting.",
      sourceNote: "Source Check: Clean URL + nonprofit hearing-safety lab."
    },
    {
      id: "s2_c4",
      shift: 2,
      format: "influencer_unboxing",
      formatLabel: "CREATOR POST",
      conceptId: "affiliate_link",
      publication: "StudyTok Clips",
      domain: "studytok.example",
      urlPath: "/linkout/desk-lamp?partner=creator_leo&code=LEO15",
      author: "@LeoStudiesHard",
      headline: "My Secret Desk Lamp That Doubled My Reading Speed!",
      snippet: "Everyone keeps asking about my lamp! Use my special link in the bar above\u2014I just really love helping you guys study better!",
      thumbnail: "assets/sprites/thumb_unboxing.png",
      isSponsored: true,
      clues: [
        {
          id: "s2_c4_url",
          slot: "url",
          label: "Browser Address Bar",
          surfaceText: "studytok.example/linkout/desk-lamp...",
          revealedText: "AFFILIATE TAG: ?partner=creator_leo&code=LEO15",
          isSuspicious: true,
          requiredTool: "url_inspector",
          explanation: "Both ?partner= and ?code=LEO15 pay the creator on every purchase."
        },
        {
          id: "s2_c4_body",
          slot: "body",
          label: "Disclosure Check",
          surfaceText: "I just really love helping you!",
          revealedText: "MISSING DISCLOSURE: Creator earns $9 per lamp sold.",
          isSuspicious: true,
          requiredTool: "tag_scanner",
          explanation: "Failing to disclose a financial commission makes this an undisclosed ad."
        }
      ],
      factCheckTitle: "Undisclosed Affiliate Promo Flagged!",
      factCheckNote: "The creator framed the link as a casual study tip, while earning $9 per sale through ?partner=creator_leo.",
      sourceNote: "Source Check: URL Inspector found ?partner= & promo code."
    },
    // ================= SHIFT 3: FUNDED HEALTH WHITEPAPERS & PODCASTS =================
    {
      id: "s3_c1",
      shift: 3,
      format: "health_whitepaper",
      formatLabel: "RESEARCH WHITEPAPER",
      conceptId: "funded_whitepaper",
      publication: "Vitality Science Digest",
      domain: "vitalitydigest.example",
      urlPath: "/whitepapers/peakleaf-focus-drops-2026",
      author: "By Dr. T. Vance, Wellness Fellow",
      headline: "2026 Whitepaper: PeakLeaf Herbal Drops Linked to 40% Faster Focus",
      snippet: "A new 14-day survey of 18 volunteers suggests PeakLeaf Focus Drops support sharper classroom attention with an impressive upward chart.",
      thumbnail: "assets/sprites/thumb_whitepaper.png",
      isSponsored: true,
      clues: [
        {
          id: "s3_c1_foot",
          slot: "footnote",
          label: "Funding Footnote",
          surfaceText: "Citation & Study Registry [1]",
          revealedText: "CONFLICT OF INTEREST: Funded 100% by PeakLeaf Botanical Trade Group.",
          isSuspicious: true,
          requiredTool: "sponsor_registry",
          explanation: 'The supplement seller itself paid for the "whitepaper"\u2014not an independent lab!'
        },
        {
          id: "s3_c1_body",
          slot: "body",
          label: "Study Design Check",
          surfaceText: "14-day survey of 18 volunteers",
          revealedText: "NO PEER REVIEW: Tiny unblinded survey with no control group.",
          isSuspicious: true,
          requiredTool: "sponsor_registry",
          explanation: "Real medical research uses peer review and control groups, not tiny company surveys."
        }
      ],
      factCheckTitle: "Industry-Funded Whitepaper Unmasked!",
      factCheckNote: "This dressed up like neutral health science, but it was paid for by the PeakLeaf supplement trade group with no peer review.",
      sourceNote: "Source Check: Sponsor Registry matched PeakLeaf Botanical Trade Group."
    },
    {
      id: "s3_c2",
      shift: 3,
      format: "podcast_clip",
      formatLabel: "PODCAST TRANSCRIPT",
      conceptId: "podcast_sponsorship",
      publication: "Curiosity Cast \u2014 Ep. 84",
      domain: "curiositycast.example",
      urlPath: "/episodes/84-teen-sleep-habits?promo=CURIOUS25",
      author: "Host: Marcus Hale",
      headline: '"Before we talk sleep science, let me tell you about DreamFizz Gummies..."',
      snippet: '"Honestly, my whole family takes DreamFizz every night\u2014it is just my personal routine! Oh, and type CURIOUS25 at checkout for 25% off."',
      thumbnail: "assets/sprites/thumb_podcast.png",
      isSponsored: true,
      clues: [
        {
          id: "s3_c2_url",
          slot: "url",
          label: "Episode Link",
          surfaceText: "curiositycast.example/episodes/84...",
          revealedText: "SPONSOR TRACKER: ?promo=CURIOUS25 (Paid host-read ad)",
          isSuspicious: true,
          requiredTool: "url_inspector",
          explanation: "Personal promo codes track how many listeners buy from the host."
        },
        {
          id: "s3_c2_foot",
          slot: "footnote",
          label: "Show Notes Registry",
          surfaceText: "Episode Credits & Music",
          revealedText: "SPONSOR CONTRACT: DreamFizz Nutrition paid for 60-sec host read.",
          isSuspicious: true,
          requiredTool: "sponsor_registry",
          explanation: 'Presenting a paid ad script as "just my personal routine" without saying "Ad" is misleading.'
        }
      ],
      factCheckTitle: "Stealth Podcast Host-Read Ad Caught!",
      factCheckNote: "The host blended a paid DreamFizz script right into casual conversation with a tracking promo code (CURIOUS25).",
      sourceNote: "Source Check: Sponsor contract in show notes + ?promo= code."
    },
    {
      id: "s3_c3",
      shift: 3,
      format: "health_whitepaper",
      formatLabel: "PUBLIC HEALTH STUDY",
      conceptId: "independent_reporting",
      publication: "National Youth Health Bulletin",
      domain: "youthhealthbulletin.example",
      urlPath: "/studies/screen-brightness-sleep-peer-reviewed",
      author: "By Prof. Elena Cho & Pediatric Sleep Team",
      headline: "Peer-Reviewed Study: Dimming Screens 45 Minutes Before Bed Improves Sleep",
      snippet: "Across 620 middle- and high-schoolers in three public districts, students who dimmed devices earlier gained 28 minutes of sleep. No products are endorsed.",
      thumbnail: "assets/sprites/thumb_journalism.png",
      isSponsored: false,
      clues: [
        {
          id: "s3_c3_url",
          slot: "url",
          label: "Browser Address Bar",
          surfaceText: "youthhealthbulletin.example/studies/screen...",
          revealedText: "CLEAN ARCHIVE URL \u2014 Public university repository.",
          isSuspicious: false,
          requiredTool: "url_inspector",
          explanation: "No commercial redirects or affiliate codes."
        },
        {
          id: "s3_c3_foot",
          slot: "footnote",
          label: "Funding & Peer Review",
          surfaceText: "Grant & Conflict Disclosure",
          revealedText: "VERIFIED CLEAN: Public university grant; zero industry ties; peer-reviewed.",
          isSuspicious: false,
          requiredTool: "sponsor_registry",
          explanation: "Large sample, peer-reviewed journal, and zero corporate sponsors."
        }
      ],
      factCheckTitle: "Independent Science Report Preserved!",
      factCheckNote: "Peer-reviewed with 620 students, publicly funded, and sells zero products\u2014this is reliable health reporting.",
      sourceNote: "Source Check: Sponsor Registry confirmed zero commercial conflicts."
    },
    {
      id: "s3_c4",
      shift: 3,
      format: "podcast_clip",
      formatLabel: "PUBLIC RADIO CLIP",
      conceptId: "independent_reporting",
      publication: "Civic Science Radio",
      domain: "civicscienceradio.example",
      urlPath: "/segments/how-food-labels-work",
      author: "Host: Nadia Brooks",
      headline: "Audio Report: How to Read Added-Sugar Labels on Everyday Snacks",
      snippet: "We interviewed two registered dietitians and a high-school chemistry teacher about how snack makers split sugar into three names on ingredient lists.",
      thumbnail: "assets/sprites/thumb_podcast.png",
      isSponsored: false,
      clues: [
        {
          id: "s3_c4_badge",
          slot: "badge",
          label: "Broadcast Tag",
          surfaceText: "Listener-Supported Radio",
          revealedText: "INDEPENDENT BROADCAST \u2014 No Brand Sponsors",
          isSuspicious: false,
          requiredTool: "tag_scanner",
          explanation: "Public listener-supported journalism with clear editorial walls."
        },
        {
          id: "s3_c4_foot",
          slot: "footnote",
          label: "Sponsor Registry Check",
          surfaceText: "Transcript & Guest Credentials",
          revealedText: "VERIFIED CLEAN: Dietitians have zero snack-industry funding.",
          isSuspicious: false,
          requiredTool: "sponsor_registry",
          explanation: "All interviewed experts were vetted for conflicts of interest."
        }
      ],
      factCheckTitle: "Independent Podcast Reporting Approved!",
      factCheckNote: "Listener-supported journalism with vetted independent experts and zero product promos or hidden codes.",
      sourceNote: "Source Check: Verified independent broadcast + vetted guests."
    }
  ];

  // src/data/concepts.ts
  var CONCEPTS = {
    native_advertorial: {
      id: "native_advertorial",
      title: "Native Advertorial",
      badge: "AD DISGUISE #1",
      plainDefinition: "A paid advertisement dressed up to look just like a regular news story or helpful lifestyle article.",
      howToSpot: 'Scan the top corner and fine print for tiny tags like "Partner Content", "Paid Post", or "Brand Studio".',
      realWorldTip: "When an article reads like a friendly tip list but repeatedly praises one specific product, check who paid for the page!",
      unlocksTool: {
        id: "tag_scanner",
        name: "Disclosure Tag Scanner",
        description: 'Highlights tiny "Partner Content" and "Sponsored" micro-labels.'
      }
    },
    independent_reporting: {
      id: "independent_reporting",
      title: "Independent Journalism",
      badge: "PROTECT THIS!",
      plainDefinition: "Consumer reporting funded by readers or public grants, where reporters buy products themselves and share both pros and cons.",
      howToSpot: 'Look for clear funding notes ("Bought at retail", "No brand sponsors"), clean URLs, and balanced testing.',
      realWorldTip: "Good media literacy is not about doubting everything\u2014it is about spotting trustworthy sources and protecting them!"
    },
    influencer_unboxing: {
      id: "influencer_unboxing",
      title: "Influencer Unboxing & Gifted Gear",
      badge: "AD DISGUISE #2",
      plainDefinition: "A social video or post where a creator opens free gear or gets paid by a brand to act excited about a product.",
      howToSpot: "Check captions, hashtags (#gifted, #brandpartner), and whether the creator received the item free before launch.",
      realWorldTip: "Creators are required to tell viewers clearly when a company pays them or sends free products\u2014not hide it in tiny hashtags."
    },
    affiliate_link: {
      id: "affiliate_link",
      title: "Affiliate Tracking Links",
      badge: "NEW TOOL UNLOCKED",
      plainDefinition: "Special shopping links that pay the website or creator a commission every time a viewer clicks and buys something.",
      howToSpot: "Use your new URL Inspector on the browser bar! Watch for codes like ?ref=creator20, ?aff_id=, or ?partner=.",
      realWorldTip: "Affiliate links do not automatically mean a product is bad, but readers deserve to know the reviewer earns money if they buy it.",
      unlocksTool: {
        id: "url_inspector",
        name: "URL Link Inspector",
        description: "Decodes hidden ?ref= and ?aff= commission codes in web addresses."
      }
    },
    funded_whitepaper: {
      id: "funded_whitepaper",
      title: "Industry-Funded Research Whitepaper",
      badge: "NEW TOOL UNLOCKED",
      plainDefinition: "A shiny report that looks like neutral science, but was actually paid for by the company or trade group selling the product.",
      howToSpot: "Use your Sponsor Registry & Footnote Magnifier! Check who funded the study and whether it was peer-reviewed.",
      realWorldTip: 'Always ask "Who paid for this study?" Independent university or public-health studies disclose grants and report side effects too.',
      unlocksTool: {
        id: "sponsor_registry",
        name: "Sponsor Registry & Footnote Magnifier",
        description: "Cross-checks footnotes and trade groups against commercial sponsors."
      }
    },
    podcast_sponsorship: {
      id: "podcast_sponsorship",
      title: "Undisclosed Podcast Host-Read Ad",
      badge: "AD DISGUISE #5",
      plainDefinition: 'When a podcast host smoothly switches from chatting into praising a sponsor product without clearly saying "This is an ad."',
      howToSpot: 'Watch for personal promo codes (like "Use code POD25"), sudden product scripts, and sponsor credits buried in show notes.',
      realWorldTip: "Because podcast hosts sound like friends, host-read ads feel extra personal. Listen for promo codes and sponsor transitions!"
    }
  };
  var SHIFTS = [
    {
      shift: 1,
      title: "Shift 1: Lifestyle Blogs & Social Feeds",
      subtitle: 'Spot hidden "Partner Content" tags while protecting real consumer guides.',
      beltDurationSeconds: 26,
      unlockedTools: ["tag_scanner"],
      takeawayTip: 'Real-World Habit: Always glance above the headline and below the article for tiny "Sponsored" or "Partner Content" labels.'
    },
    {
      shift: 2,
      title: "Shift 2: Influencer Unboxings & Affiliate Links",
      subtitle: "URL Inspector unlocked! Catch ?ref= commission codes and gifted unboxings.",
      beltDurationSeconds: 23,
      unlockedTools: ["tag_scanner", "url_inspector"],
      takeawayTip: "Real-World Habit: Hover or peek at shopping links\u2014codes like ?ref= or ?aff= mean the poster earns a cut when you buy."
    },
    {
      shift: 3,
      title: "Shift 3: Funded Health Whitepapers & Podcasts",
      subtitle: "Sponsor Registry unlocked! Unmask industry-funded studies and stealth podcast ads.",
      beltDurationSeconds: 21,
      unlockedTools: ["tag_scanner", "url_inspector", "sponsor_registry"],
      takeawayTip: 'Real-World Habit: Before trusting a "breakthrough study" or podcast plug, check the footnote to see who funded the research.'
    }
  ];

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestAccuracy: 0,
    highestShiftCleared: 0,
    seenConcepts: [],
    tutorialCompleted: false
  };
  var SAVE_KEY = "sponsor_sleuth_save_v1";
  var SponsorSleuthGame = class {
    canvasView;
    // Core game state
    screen = "title";
    score = 0;
    highScore = 0;
    lives = 5;
    maxLives = 5;
    streak = 0;
    bestStreak = 0;
    shift = 1;
    cardIndex = 0;
    currentDeck = [];
    currentCard = null;
    beltProgress = 0;
    // 0..1
    scannedClueIds = /* @__PURE__ */ new Set();
    correctCount = 0;
    wrongCount = 0;
    shiftCorrect = 0;
    shiftTotal = 0;
    activeTool = "tag_scanner";
    unlockedTools = ["tag_scanner"];
    // Tutorial & educational concept modals
    tutorialStep = 0;
    // 0 = intro card, 1 = practice ad, 2 = practice independent
    seenConcepts = /* @__PURE__ */ new Set();
    activeConceptId = null;
    saveData = structuredClone(DEFAULT_SAVE);
    // Stamp toast & card transition state
    feedbackTimer = 0;
    resolvingCard = false;
    isPaused = false;
    lastRafTime = 0;
    unsubscribeAutoSave = null;
    // DOM references
    elTitleOverlay;
    elHud;
    elStage;
    elActionBar;
    elCardHost;
    elBeltFill;
    elBeltStatus;
    elStampOverlay;
    elModalOverlay;
    elTutorialBanner;
    elScore;
    elStreak;
    elShiftBadge;
    elCredibility;
    elToolStrip;
    elMuteBtn;
    elHighScoreTag;
    elFlagBtn;
    elApproveBtn;
    elScanAllBtn;
    constructor() {
      const canvas = document.getElementById("bg-canvas");
      this.canvasView = new WorkstationCanvas(canvas);
      this.bindDom();
      this.bindEvents();
      this.registerWindowHandle();
      void this.bootstrap();
    }
    bindDom() {
      this.elTitleOverlay = document.getElementById("title-overlay");
      this.elHud = document.getElementById("hud-bar");
      this.elStage = document.getElementById("conveyor-stage");
      this.elActionBar = document.getElementById("action-bar");
      this.elCardHost = document.getElementById("card-host");
      this.elBeltFill = document.getElementById("belt-progress-fill");
      this.elBeltStatus = document.getElementById("belt-status-label");
      this.elStampOverlay = document.getElementById("stamp-overlay");
      this.elModalOverlay = document.getElementById("modal-overlay");
      this.elTutorialBanner = document.getElementById("tutorial-banner");
      this.elScore = document.getElementById("hud-score");
      this.elStreak = document.getElementById("hud-streak");
      this.elShiftBadge = document.getElementById("hud-shift");
      this.elCredibility = document.getElementById("hud-credibility");
      this.elToolStrip = document.getElementById("tool-strip");
      this.elMuteBtn = document.getElementById("btn-mute");
      this.elHighScoreTag = document.getElementById("title-highscore");
      this.elFlagBtn = document.getElementById("btn-flag-ad");
      this.elApproveBtn = document.getElementById("btn-approve");
      this.elScanAllBtn = document.getElementById("btn-scan-all");
    }
    bindEvents() {
      const startBtn = document.getElementById("btn-start");
      const skipTutBtn = document.getElementById("btn-skip-tutorial");
      startBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("click");
        this.startGame(false);
      });
      skipTutBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("click");
        this.startGame(true);
      });
      this.elMuteBtn.addEventListener("click", () => {
        const muted = toggleMute();
        this.updateMuteButton(muted);
      });
      this.elFlagBtn.addEventListener("click", () => {
        this.decide(true);
      });
      this.elApproveBtn.addEventListener("click", () => {
        this.decide(false);
      });
      this.elScanAllBtn.addEventListener("click", () => {
        this.scanAllClues();
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          unlockAndStartBgm();
          playSfx("click");
          this.startGame(false);
          return;
        }
        if (this.screen === "concept_modal" && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          this.dismissModal();
          return;
        }
        if (this.screen === "playing" || this.screen === "tutorial") {
          if (e.key === "f" || e.key === "F" || e.key === "ArrowLeft") {
            e.preventDefault();
            this.decide(true);
          } else if (e.key === "a" || e.key === "A" || e.key === "ArrowRight") {
            e.preventDefault();
            this.decide(false);
          } else if (e.key === " ") {
            e.preventDefault();
            this.scanAllClues();
          }
        }
      });
    }
    async bootstrap() {
      await Promise.allSettled([document.fonts.ready, initAudio(), this.hydrateSave()]);
      this.updateMuteButton(isMuted());
      this.updateTitleHighScore();
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({ [SAVE_KEY]: this.buildSaveSnapshot() }),
        { intervalMs: 12e3 }
      );
      this.lastRafTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1e3));
        this.lastRafTime = now;
        this.update(dt);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    async hydrateSave() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.saveData = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
            bestAccuracy: Number.isFinite(raw.bestAccuracy) ? Number(raw.bestAccuracy) : 0,
            highestShiftCleared: Number.isFinite(raw.highestShiftCleared) ? Number(raw.highestShiftCleared) : 0,
            seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
            tutorialCompleted: Boolean(raw.tutorialCompleted)
          };
          this.highScore = this.saveData.highScore;
        }
      } catch {
        this.saveData = structuredClone(DEFAULT_SAVE);
      }
    }
    buildSaveSnapshot() {
      const total = this.correctCount + this.wrongCount;
      const acc = total > 0 ? Math.round(this.correctCount / total * 100) : 0;
      return {
        schemaVersion: 1,
        highScore: Math.max(this.highScore, this.score),
        bestAccuracy: Math.max(this.saveData.bestAccuracy, acc),
        highestShiftCleared: this.saveData.highestShiftCleared,
        seenConcepts: Array.from(this.seenConcepts),
        tutorialCompleted: this.saveData.tutorialCompleted
      };
    }
    persistProgress() {
      this.highScore = Math.max(this.highScore, this.score);
      this.saveData = this.buildSaveSnapshot();
      void saveState(SAVE_KEY, this.saveData).catch(() => {
      });
    }
    updateMuteButton(muted) {
      this.elMuteBtn.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
      this.elMuteBtn.setAttribute("aria-pressed", String(muted));
    }
    updateTitleHighScore() {
      if (this.highScore > 0) {
        this.elHighScoreTag.textContent = `Best Audit Score: ${this.highScore} pts`;
        this.elHighScoreTag.classList.remove("hidden");
      } else {
        this.elHighScoreTag.classList.add("hidden");
      }
    }
    startGame(skipTutorial = false) {
      this.score = 0;
      this.lives = this.maxLives;
      this.streak = 0;
      this.bestStreak = 0;
      this.correctCount = 0;
      this.wrongCount = 0;
      this.seenConcepts.clear();
      this.resolvingCard = false;
      this.feedbackTimer = 0;
      this.elStampOverlay.classList.add("hidden");
      this.elModalOverlay.classList.add("hidden");
      this.elTitleOverlay.classList.add("hidden");
      this.elHud.classList.remove("hidden");
      this.elStage.classList.remove("hidden");
      this.elActionBar.classList.remove("hidden");
      if (!skipTutorial) {
        this.startTutorial();
      } else {
        this.startShift(1);
      }
    }
    startTutorial() {
      this.screen = "tutorial";
      this.shift = 0;
      this.tutorialStep = 0;
      this.unlockedTools = ["tag_scanner"];
      this.activeTool = "tag_scanner";
      this.currentDeck = [...TUTORIAL_CARDS];
      this.cardIndex = 0;
      this.renderHud();
      this.renderToolStrip();
      this.loadCard(this.currentDeck[0], false);
      this.renderTutorialBanner();
    }
    renderTutorialBanner() {
      if (this.screen !== "tutorial") {
        this.elTutorialBanner.classList.add("hidden");
        return;
      }
      this.elTutorialBanner.classList.remove("hidden");
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      const verb = isCoarse ? "Tap" : "Hover or click";
      if (this.tutorialStep === 0) {
        this.elTutorialBanner.innerHTML = `
        <div class="tut-row">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mentor" class="tut-avatar" />
          <div class="tut-copy">
            <strong>TRAINING STEP 1 OF 2 \u2014 SPOT A STEALTH AD:</strong>
            ${verb} the glowing green scanner zones on this lifestyle article (or press <em>Scan Card</em>) to uncover the hidden sponsor tag, then hit <strong>FLAG SPONSORED AD</strong>!
          </div>
          <button type="button" class="tut-skip-mini" id="btn-tut-skip-inline">Skip Training</button>
        </div>
      `;
      } else {
        this.elTutorialBanner.innerHTML = `
        <div class="tut-row">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mentor" class="tut-avatar" />
          <div class="tut-copy">
            <strong>TRAINING STEP 2 OF 2 \u2014 PROTECT REAL JOURNALISM:</strong>
            Scan this consumer backpack report to verify its independent funding, then hit <strong>APPROVE INDEPENDENT</strong> to let trustworthy reporting pass!
          </div>
          <button type="button" class="tut-skip-mini" id="btn-tut-skip-inline">Skip Training</button>
        </div>
      `;
      }
      const skipInline = document.getElementById("btn-tut-skip-inline");
      if (skipInline) {
        skipInline.addEventListener("click", () => {
          playSfx("click");
          this.saveData.tutorialCompleted = true;
          this.startShift(1);
        });
      }
    }
    startShift(shiftNumber) {
      const cfg = SHIFTS.find((s) => s.shift === shiftNumber) ?? SHIFTS[0];
      this.shift = cfg.shift;
      this.screen = "playing";
      this.unlockedTools = [...cfg.unlockedTools];
      this.activeTool = cfg.unlockedTools[cfg.unlockedTools.length - 1];
      this.currentDeck = SHIFT_CARDS.filter((c) => c.shift === cfg.shift);
      this.cardIndex = 0;
      this.shiftCorrect = 0;
      this.shiftTotal = this.currentDeck.length;
      this.elTutorialBanner.classList.add("hidden");
      this.elModalOverlay.classList.add("hidden");
      this.renderHud();
      this.renderToolStrip();
      this.loadCard(this.currentDeck[0], true);
    }
    loadCard(card, allowConceptModal) {
      this.currentCard = card;
      this.beltProgress = 0;
      this.scannedClueIds.clear();
      this.resolvingCard = false;
      this.elStampOverlay.classList.add("hidden");
      this.renderCard(card);
      this.renderHud();
      this.updateConveyorVisuals();
      if (allowConceptModal && !this.seenConcepts.has(card.conceptId)) {
        this.seenConcepts.add(card.conceptId);
        this.showConceptModal(card.conceptId);
      }
    }
    showConceptModal(conceptId) {
      const concept = CONCEPTS[conceptId];
      if (!concept) return;
      this.activeConceptId = conceptId;
      this.screen = "concept_modal";
      const toolHtml = concept.unlocksTool ? `<div class="modal-tool-unlock">
           <span class="tool-unlock-pill">TOOL READY</span>
           <div><strong>${concept.unlocksTool.name}:</strong> ${concept.unlocksTool.description}</div>
         </div>` : "";
      this.elModalOverlay.innerHTML = `
      <div class="modal-card concept-modal">
        <div class="modal-header">
          <img src="assets/sprites/auditor_mascot.png" alt="Mentor" class="modal-mascot" />
          <div>
            <div class="modal-badge">${concept.badge}</div>
            <h2>${concept.title}</h2>
          </div>
        </div>
        <p class="modal-lead">${concept.plainDefinition}</p>
        <div class="modal-info-box">
          <div class="info-label">HOW TO SPOT IT</div>
          <p>${concept.howToSpot}</p>
        </div>
        <div class="modal-info-box tip-box">
          <div class="info-label">REAL-WORLD FAMILY TIP</div>
          <p>${concept.realWorldTip}</p>
        </div>
        ${toolHtml}
        <button type="button" class="btn-primary modal-cta" id="btn-modal-continue">Got It \u2014 Resume Audit</button>
      </div>
    `;
      this.elModalOverlay.classList.remove("hidden");
      document.getElementById("btn-modal-continue")?.addEventListener("click", () => {
        this.dismissModal();
      });
    }
    dismissModal() {
      if (this.screen === "concept_modal") {
        playSfx("click");
        this.activeConceptId = null;
        this.elModalOverlay.classList.add("hidden");
        this.screen = "playing";
        return;
      }
    }
    renderCard(card) {
      const urlClue = card.clues.find((c) => c.slot === "url");
      const badgeClue = card.clues.find((c) => c.slot === "badge");
      const bodyClue = card.clues.find((c) => c.slot === "body");
      const footClue = card.clues.find((c) => c.slot === "footnote");
      const renderClueChip = (clue, extraClass = "") => {
        if (!clue) return "";
        return `
        <button type="button" class="clue-zone ${extraClass}" data-clue-id="${clue.id}" aria-label="Scan ${clue.label}">
          <span class="clue-scanner-dot"></span>
          <span class="clue-label">${clue.label}:</span>
          <span class="clue-text">${clue.surfaceText}</span>
          <span class="clue-hint">SCAN</span>
        </button>
      `;
      };
      const urlDisplay = urlClue ? `<button type="button" class="browser-url clue-zone clue-url" data-clue-id="${urlClue.id}">
           <span class="url-lock">\u{1F512}</span>
           <span class="clue-text">${card.domain}${card.urlPath}</span>
           <span class="clue-hint">INSPECT URL</span>
         </button>` : `<div class="browser-url static-url"><span class="url-lock">\u{1F512}</span> https://${card.domain}${card.urlPath}</div>`;
      this.elCardHost.innerHTML = `
      <article class="browser-card" id="active-media-card">
        <div class="browser-chrome">
          <div class="browser-dots" aria-hidden="true">
            <span class="dot red"></span><span class="dot amber"></span><span class="dot green"></span>
          </div>
          ${urlDisplay}
          <span class="format-pill">${card.formatLabel}</span>
        </div>

        <div class="browser-body">
          <div class="card-meta-row">
            <div class="pub-block">
              <span class="pub-name">${card.publication}</span>
              <span class="pub-author">${card.author}</span>
            </div>
            ${renderClueChip(badgeClue, "clue-badge")}
          </div>

          <div class="card-content-grid">
            <div class="card-thumb-wrap">
              <img src="${card.thumbnail}" alt="${card.formatLabel}" class="card-thumb" />
            </div>
            <div class="card-text-col">
              <h3 class="card-headline">${card.headline}</h3>
              <p class="card-snippet">${card.snippet}</p>
              ${renderClueChip(bodyClue, "clue-body")}
            </div>
          </div>

          <div class="card-footer-row">
            ${renderClueChip(footClue, "clue-footnote")}
            <div class="scan-counter" id="card-scan-counter">
              Clues Scanned: 0 / ${card.clues.length}
            </div>
          </div>
        </div>
      </article>
    `;
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      const zones = this.elCardHost.querySelectorAll(".clue-zone");
      zones.forEach((zoneEl) => {
        const clueId = zoneEl.dataset.clueId;
        if (!clueId) return;
        const triggerScan = () => this.scanClue(clueId, zoneEl);
        zoneEl.addEventListener("click", (e) => {
          e.stopPropagation();
          triggerScan();
        });
        if (!isCoarse) {
          zoneEl.addEventListener("pointerenter", () => {
            triggerScan();
          });
        }
      });
    }
    scanClue(clueId, zoneEl) {
      if (!this.currentCard || this.resolvingCard) return;
      if (this.screen !== "playing" && this.screen !== "tutorial") return;
      if (this.scannedClueIds.has(clueId)) return;
      const clue = this.currentCard.clues.find((c) => c.id === clueId);
      if (!clue) return;
      this.scannedClueIds.add(clueId);
      const targetEl = zoneEl ?? this.elCardHost.querySelector(`.clue-zone[data-clue-id="${clueId}"]`);
      if (targetEl) {
        targetEl.classList.add("scanned");
        targetEl.classList.add(clue.isSuspicious ? "clue-suspicious" : "clue-clean");
        const textSpan = targetEl.querySelector(".clue-text");
        const hintSpan = targetEl.querySelector(".clue-hint");
        if (textSpan) textSpan.textContent = clue.revealedText;
        if (hintSpan) hintSpan.textContent = clue.isSuspicious ? "AD CLUE!" : "CLEAN";
        const rect = targetEl.getBoundingClientRect();
        this.canvasView.triggerScanWave(
          rect.left + rect.width * 0.5,
          rect.top + rect.height * 0.5,
          clue.isSuspicious ? "#4ade80" : "#38bdf8"
        );
      }
      const cardEl = document.getElementById("active-media-card");
      if (cardEl && clue.isSuspicious) {
        cardEl.classList.add("ad-spotted-glow");
      }
      const counterEl = document.getElementById("card-scan-counter");
      if (counterEl) {
        counterEl.textContent = `Clues Scanned: ${this.scannedClueIds.size} / ${this.currentCard.clues.length}`;
      }
      playSfx(clue.isSuspicious ? "clue" : "scan", 0.9);
      navigator.vibrate?.(12);
    }
    scanAllClues() {
      if (!this.currentCard || this.resolvingCard) return;
      if (this.screen !== "playing" && this.screen !== "tutorial") return;
      let foundAny = false;
      for (const clue of this.currentCard.clues) {
        if (!this.scannedClueIds.has(clue.id)) {
          this.scanClue(clue.id);
          foundAny = true;
        }
      }
      if (!foundAny) {
        playSfx("scan", 0.5);
      }
    }
    decide(flagAsSponsored) {
      if (!this.currentCard || this.resolvingCard) return;
      if (this.screen !== "playing" && this.screen !== "tutorial") return;
      const card = this.currentCard;
      for (const clue of card.clues) {
        if (!this.scannedClueIds.has(clue.id)) {
          this.scanClue(clue.id);
        }
      }
      const isCorrect = flagAsSponsored === card.isSponsored;
      if (this.screen === "tutorial" && !isCorrect) {
        playSfx("error");
        this.showStampFeedback({
          kind: "mistake",
          stampText: "TRY AGAIN",
          title: card.isSponsored ? "Look closely at the green clues!" : "No sponsor here!",
          note: card.isSponsored ? "The scanner uncovered a paid sponsor tag\u2014click FLAG SPONSORED AD to catch it!" : "This report has independent funding and zero brand sponsors\u2014click APPROVE INDEPENDENT!",
          sourceNote: card.sourceNote,
          pointsDelta: 0
        }, false);
        return;
      }
      this.resolvingCard = true;
      const cardEl = document.getElementById("active-media-card");
      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.48;
      if (isCorrect) {
        this.correctCount += 1;
        if (this.screen === "playing") this.shiftCorrect += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const speedBonus = Math.round((1 - this.beltProgress) * 60);
        const streakBonus = Math.min(100, (this.streak - 1) * 20);
        const points = this.screen === "tutorial" ? 50 : 100 + speedBonus + streakBonus;
        this.score += points;
        if (card.isSponsored) {
          cardEl?.classList.add("ad-spotted-glow", "route-ad");
          playSfx("stamp_ad");
          this.canvasView.spawnBurst(cx, cy, "#4ade80", 26);
          this.showStampFeedback({
            kind: "ad_flagged",
            stampText: "VERIFIED FACT-CHECK: AD FLAGGED",
            title: card.factCheckTitle,
            note: card.factCheckNote,
            sourceNote: card.sourceNote,
            pointsDelta: points
          }, true);
        } else {
          cardEl?.classList.add("route-independent");
          playSfx("stamp_ok");
          this.canvasView.spawnBurst(cx, cy, "#38bdf8", 22);
          this.showStampFeedback({
            kind: "independent_approved",
            stampText: "INDEPENDENT VERIFIED",
            title: card.factCheckTitle,
            note: card.factCheckNote,
            sourceNote: card.sourceNote,
            pointsDelta: points
          }, true);
        }
        navigator.vibrate?.(18);
      } else {
        this.wrongCount += 1;
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        cardEl?.classList.add("card-shake");
        playSfx("error");
        this.canvasView.spawnBurst(cx, cy, "#ef4444", 18);
        this.showStampFeedback({
          kind: "mistake",
          stampText: card.isSponsored ? "STEALTH AD SLIPPED!" : "WRONG FLAG!",
          title: card.isSponsored ? "Oops\u2014that was a disguised ad!" : "Oops\u2014that was independent journalism!",
          note: card.factCheckNote,
          sourceNote: card.sourceNote,
          pointsDelta: 0
        }, true);
        navigator.vibrate?.([30, 40, 30]);
      }
      this.renderHud();
      this.persistProgress();
    }
    handleGateTimeout() {
      if (!this.currentCard || this.resolvingCard) return;
      const card = this.currentCard;
      this.resolvingCard = true;
      this.wrongCount += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      playSfx("error");
      this.canvasView.spawnBurst(window.innerWidth * 0.85, window.innerHeight * 0.5, "#f59e0b", 18);
      this.showStampFeedback({
        kind: "missed_gate",
        stampText: "PASSED AUDIT GATE!",
        title: card.isSponsored ? "A stealth ad reached readers unaudited!" : "Time ran out before approval!",
        note: card.factCheckNote,
        sourceNote: card.sourceNote,
        pointsDelta: 0
      }, true);
      this.renderHud();
      this.persistProgress();
    }
    showStampFeedback(fb, advanceAfter) {
      const kindClass = fb.kind === "ad_flagged" ? "stamp-green" : fb.kind === "independent_approved" ? "stamp-blue" : "stamp-red";
      const pointsHtml = fb.pointsDelta > 0 ? `<span class="stamp-points">+${fb.pointsDelta} pts</span>` : "";
      this.elStampOverlay.innerHTML = `
      <div class="stamp-card ${kindClass}">
        <div class="stamp-header">
          <span class="stamp-seal">${fb.stampText}</span>
          ${pointsHtml}
        </div>
        <div class="stamp-title">${fb.title}</div>
        <p class="stamp-note">${fb.note}</p>
        <div class="stamp-source">${fb.sourceNote}</div>
      </div>
    `;
      this.elStage.classList.add("stage-hidden");
      this.elStampOverlay.classList.remove("hidden");
      this.feedbackTimer = advanceAfter ? 1.85 : 1.4;
      if (!advanceAfter) {
        this.resolvingCard = true;
        this.feedbackTimer = -1.4;
      }
    }
    advanceAfterFeedback() {
      this.elStampOverlay.classList.add("hidden");
      this.elStage.classList.remove("stage-hidden");
      this.resolvingCard = false;
      if (this.lives <= 0) {
        this.showGameOver();
        return;
      }
      if (this.screen === "tutorial") {
        this.tutorialStep += 1;
        if (this.tutorialStep < this.currentDeck.length) {
          this.cardIndex = this.tutorialStep;
          this.loadCard(this.currentDeck[this.tutorialStep], false);
          this.renderTutorialBanner();
        } else {
          this.saveData.tutorialCompleted = true;
          this.persistProgress();
          playSfx("shift_clear");
          this.startShift(1);
        }
        return;
      }
      this.cardIndex += 1;
      if (this.cardIndex < this.currentDeck.length) {
        this.loadCard(this.currentDeck[this.cardIndex], true);
      } else {
        this.onShiftCleared();
      }
    }
    onShiftCleared() {
      playSfx("shift_clear");
      this.saveData.highestShiftCleared = Math.max(this.saveData.highestShiftCleared, this.shift);
      this.persistProgress();
      const cfg = SHIFTS.find((s) => s.shift === this.shift) ?? SHIFTS[0];
      const hasNext = this.shift < SHIFTS.length;
      this.screen = hasNext ? "shift_complete" : "victory";
      const total = this.correctCount + this.wrongCount;
      const acc = total > 0 ? Math.round(this.correctCount / total * 100) : 100;
      this.elModalOverlay.innerHTML = `
      <div class="modal-card summary-modal">
        <div class="modal-header">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mascot" class="modal-mascot" />
          <div>
            <div class="modal-badge">${hasNext ? `SHIFT ${this.shift} COMPLETE` : "ALL SHIFTS CLEARED!"}</div>
            <h2>${hasNext ? "Great Audit Work!" : "Certified Sponsor Sleuth!"}</h2>
          </div>
        </div>
        <div class="summary-stats">
          <div class="stat-pill"><span>Score</span><strong>${this.score}</strong></div>
          <div class="stat-pill"><span>Accuracy</span><strong>${acc}%</strong></div>
          <div class="stat-pill"><span>Best Streak</span><strong>${this.bestStreak}</strong></div>
          <div class="stat-pill"><span>Credibility</span><strong>${this.lives}/${this.maxLives}</strong></div>
        </div>
        <div class="modal-info-box tip-box">
          <div class="info-label">FAMILY MEDIA LITERACY TAKEAWAY</div>
          <p>${cfg.takeawayTip}</p>
        </div>
        <div class="modal-actions">
          ${hasNext ? `<button type="button" class="btn-primary modal-cta" id="btn-next-shift">Start Shift ${this.shift + 1}</button>` : `<button type="button" class="btn-primary modal-cta" id="btn-play-again">Play Again</button>`}
        </div>
      </div>
    `;
      this.elModalOverlay.classList.remove("hidden");
      document.getElementById("btn-next-shift")?.addEventListener("click", () => {
        playSfx("click");
        this.startShift(this.shift + 1);
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        playSfx("click");
        this.startGame(true);
      });
    }
    showGameOver() {
      this.screen = "gameover";
      this.persistProgress();
      const total = this.correctCount + this.wrongCount;
      const acc = total > 0 ? Math.round(this.correctCount / total * 100) : 0;
      this.elModalOverlay.innerHTML = `
      <div class="modal-card summary-modal gameover-modal">
        <div class="modal-header">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mascot" class="modal-mascot" />
          <div>
            <div class="modal-badge badge-danger">CREDIBILITY DEPLETED</div>
            <h2>Newsroom Audit Paused</h2>
          </div>
        </div>
        <p class="modal-lead">
          Too many stealth ads slipped past the gate or independent stories were flagged. Remember to scan URLs, micro-tags, and funding footnotes before deciding!
        </p>
        <div class="summary-stats">
          <div class="stat-pill"><span>Final Score</span><strong>${this.score}</strong></div>
          <div class="stat-pill"><span>High Score</span><strong>${this.highScore}</strong></div>
          <div class="stat-pill"><span>Accuracy</span><strong>${acc}%</strong></div>
          <div class="stat-pill"><span>Best Streak</span><strong>${this.bestStreak}</strong></div>
        </div>
        <button type="button" class="btn-primary modal-cta" id="btn-retry-shift">Retry Audit</button>
      </div>
    `;
      this.elModalOverlay.classList.remove("hidden");
      document.getElementById("btn-retry-shift")?.addEventListener("click", () => {
        playSfx("click");
        this.startGame(true);
      });
    }
    renderHud() {
      this.elScore.textContent = `${this.score}`;
      this.elStreak.textContent = `${this.streak}x`;
      this.elShiftBadge.textContent = this.screen === "tutorial" ? `TRAINING (${this.cardIndex + 1}/${this.currentDeck.length})` : `SHIFT ${this.shift} \u2022 ${Math.min(this.cardIndex + 1, this.currentDeck.length)}/${this.currentDeck.length}`;
      let shields = "";
      for (let i = 0; i < this.maxLives; i++) {
        shields += `<span class="cred-pip ${i < this.lives ? "active" : "lost"}" aria-hidden="true"></span>`;
      }
      this.elCredibility.innerHTML = shields;
      this.elCredibility.setAttribute("aria-label", `Credibility ${this.lives} of ${this.maxLives}`);
    }
    renderToolStrip() {
      const tools = [
        { id: "tag_scanner", label: "Tag Scanner", icon: "\u{1F50D}" },
        { id: "url_inspector", label: "URL Inspector", icon: "\u{1F517}" },
        { id: "sponsor_registry", label: "Sponsor Registry", icon: "\u{1F4CB}" }
      ];
      this.elToolStrip.innerHTML = tools.map((t) => {
        const unlocked2 = this.unlockedTools.includes(t.id);
        return `<span class="tool-chip ${unlocked2 ? "unlocked" : "locked"}">${t.icon} ${t.label}${unlocked2 ? "" : " (Locked)"}</span>`;
      }).join("");
    }
    updateConveyorVisuals() {
      const pct = Math.min(100, Math.max(0, Math.round(this.beltProgress * 100)));
      this.elBeltFill.style.width = `${pct}%`;
      if (this.beltProgress > 0.72) {
        this.elBeltFill.className = "belt-fill danger";
        this.elBeltStatus.textContent = "\u26A0 APPROACHING PUBLICATION GATE!";
      } else if (this.beltProgress > 0.45) {
        this.elBeltFill.className = "belt-fill warn";
        this.elBeltStatus.textContent = "SCANNING ON CONVEYOR...";
      } else {
        this.elBeltFill.className = "belt-fill safe";
        this.elBeltStatus.textContent = this.screen === "tutorial" ? "TRAINING BELT (NO TIME LIMIT)" : "INCOMING FEED ITEM \u2192 AUDIT GATE";
      }
    }
    update(dt) {
      const beltMoving = this.screen === "playing" && !this.resolvingCard && !this.isPaused;
      this.canvasView.setMotionState(beltMoving ? 58 : 16, this.beltProgress, this.isPaused);
      this.canvasView.step(dt);
      if (this.isPaused) return;
      if (this.resolvingCard && this.feedbackTimer !== 0) {
        if (this.feedbackTimer > 0) {
          this.feedbackTimer -= dt;
          if (this.feedbackTimer <= 0) {
            this.feedbackTimer = 0;
            this.advanceAfterFeedback();
          }
        } else {
          this.feedbackTimer += dt;
          if (this.feedbackTimer >= 0) {
            this.feedbackTimer = 0;
            this.elStampOverlay.classList.add("hidden");
            this.elStage.classList.remove("stage-hidden");
            this.resolvingCard = false;
          }
        }
        return;
      }
      if (this.screen === "playing" && this.currentCard && !this.resolvingCard) {
        const cfg = SHIFTS.find((s) => s.shift === this.shift) ?? SHIFTS[0];
        this.beltProgress += dt / cfg.beltDurationSeconds;
        this.updateConveyorVisuals();
        if (this.beltProgress >= 1) {
          this.beltProgress = 1;
          this.handleGateTimeout();
        }
      }
    }
    getStateSnapshot() {
      const mappedScreen = this.screen === "victory" ? "gameover" : this.screen === "tutorial" || this.screen === "concept_modal" || this.screen === "shift_complete" ? "playing" : this.screen;
      return {
        screen: mappedScreen,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: this.maxLives,
        streak: this.streak,
        bestStreak: this.bestStreak,
        shift: this.shift,
        cardIndex: this.cardIndex,
        totalCardsInShift: this.currentDeck.length,
        beltProgress: Math.round(this.beltProgress * 1e3) / 1e3,
        currentCardId: this.currentCard?.id ?? null,
        scannedClueIds: Array.from(this.scannedClueIds),
        correctCount: this.correctCount,
        wrongCount: this.wrongCount,
        tutorialStep: this.tutorialStep,
        player: {
          role: "Consumer-Media Auditor",
          activeTool: this.activeTool,
          unlockedTools: [...this.unlockedTools]
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.update(dt);
          }
        },
        pause() {
          self.isPaused = true;
        },
        resume() {
          self.isPaused = false;
        },
        startGame(skipTutorial = false) {
          self.startGame(skipTutorial);
        },
        scanAllClues() {
          self.scanAllClues();
        },
        decide(flagAsSponsored) {
          self.decide(flagAsSponsored);
        },
        dismissModal() {
          self.dismissModal();
        }
      };
      window.game = handle;
    }
  };
  new SponsorSleuthGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzLnRzIiwgIi4uL3NyYy9kYXRhL2NhcmRzLnRzIiwgIi4uL3NyYy9kYXRhL2NvbmNlcHRzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gIGJnbVZvbHVtZTogMC4zMixcbiAgc2Z4Vm9sdW1lOiAwLjcyLFxuICBtdXRlU3RvcmFnZUtleTogJ3Nwb25zb3Jfc2xldXRoX211dGVkJyxcbiAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbn0pO1xuXG5sZXQgbG9hZGVkID0gZmFsc2U7XG5sZXQgdW5sb2NrZWQgPSBmYWxzZTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGluaXRBdWRpbygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGxvYWRlZCkgcmV0dXJuO1xuICBsb2FkZWQgPSB0cnVlO1xuICBhd2FpdCBhdWRpby5sb2FkKHtcbiAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3NsZXV0aC5tcDMnLFxuICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgc2NhbjogJ2Fzc2V0cy9hdWRpby9zY2FuX2JlZXAud2F2JyxcbiAgICBjbHVlOiAnYXNzZXRzL2F1ZGlvL2NsdWVfZm91bmQud2F2JyxcbiAgICBzdGFtcF9hZDogJ2Fzc2V0cy9hdWRpby9zdGFtcF9hZC53YXYnLFxuICAgIHN0YW1wX29rOiAnYXNzZXRzL2F1ZGlvL3N0YW1wX29rLndhdicsXG4gICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vZXJyb3JfYnV6ei53YXYnLFxuICAgIHNoaWZ0X2NsZWFyOiAnYXNzZXRzL2F1ZGlvL3NoaWZ0X2NsZWFyLndhdicsXG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gIGlmICghdW5sb2NrZWQpIHtcbiAgICB1bmxvY2tlZCA9IHRydWU7XG4gICAgYXVkaW8udW5sb2NrKCk7XG4gIH1cbiAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNDAwIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVNmeChcbiAga2V5OiAnY2xpY2snIHwgJ3NjYW4nIHwgJ2NsdWUnIHwgJ3N0YW1wX2FkJyB8ICdzdGFtcF9vaycgfCAnZXJyb3InIHwgJ3NoaWZ0X2NsZWFyJyxcbiAgdm9sdW1lID0gMS4wXG4pOiB2b2lkIHtcbiAgaWYgKCF1bmxvY2tlZCkge1xuICAgIHVubG9ja2VkID0gdHJ1ZTtcbiAgICBhdWRpby51bmxvY2soKTtcbiAgfVxuICBhdWRpby5wbGF5U2Z4KGtleSwgeyB2b2x1bWUsIGppdHRlcjogMC4wNCB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gIHJldHVybiBhdWRpby50b2dnbGVNdXRlKCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc011dGVkKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gYXVkaW8uaXNNdXRlZCgpO1xufVxuIiwgImludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5pbnRlcmZhY2UgU2NhbldhdmUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgV29ya3N0YXRpb25DYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICBwcml2YXRlIGJlbHRPZmZzZXQgPSAwO1xuICBwcml2YXRlIHB1bHNlVGltZSA9IDA7XG4gIHByaXZhdGUgcG9pbnRlclggPSAtOTk5O1xuICBwcml2YXRlIHBvaW50ZXJZID0gLTk5OTtcbiAgcHJpdmF0ZSBwb2ludGVyQWN0aXZlID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSB3YXZlczogU2NhbldhdmVbXSA9IFtdO1xuXG4gIHByaXZhdGUgYmVsdFNwZWVkUHggPSA0MjtcbiAgcHJpdmF0ZSBnYXRlVXJnZW5jeSA9IDA7IC8vIDAuLjFcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZDogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlQm91bmQ6IChlOiBQb2ludGVyRXZlbnQpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Qb2ludGVyTGVhdmVCb3VuZDogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmJnSW1nID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWcuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9hdWRpdF9kZXNrX2JnLnBuZyc7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHRoaXMub25Qb2ludGVyTW92ZUJvdW5kID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyWCA9IGUuY2xpZW50WDtcbiAgICAgIHRoaXMucG9pbnRlclkgPSBlLmNsaWVudFk7XG4gICAgICB0aGlzLnBvaW50ZXJBY3RpdmUgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5vblBvaW50ZXJMZWF2ZUJvdW5kID0gKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyQWN0aXZlID0gZmFsc2U7XG4gICAgfTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMub25Qb2ludGVyTW92ZUJvdW5kKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgdGhpcy5vblBvaW50ZXJMZWF2ZUJvdW5kKTtcblxuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke3RoaXMuaGVpZ2h0fXB4YDtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNb3Rpb25TdGF0ZShiZWx0U3BlZWRQeDogbnVtYmVyLCBnYXRlVXJnZW5jeTogbnVtYmVyLCBpc1BhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYmVsdFNwZWVkUHggPSBiZWx0U3BlZWRQeDtcbiAgICB0aGlzLmdhdGVVcmdlbmN5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgZ2F0ZVVyZ2VuY3kpKTtcbiAgICB0aGlzLmlzUGF1c2VkID0gaXNQYXVzZWQ7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclNjYW5XYXZlKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvciA9ICcjNGFkZTgwJyk6IHZvaWQge1xuICAgIHRoaXMud2F2ZXMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJhZGl1czogMTIsXG4gICAgICBtYXhSYWRpdXM6IDE1MCxcbiAgICAgIGNvbG9yLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcsIGNvdW50ID0gMjIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTkwO1xuICAgICAgY29uc3QgbWF4TGlmZSA9IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gMjAsXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogNCxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKGR0LCAwLjEpO1xuICAgIHRoaXMucHVsc2VUaW1lICs9IHNhZmVEdDtcblxuICAgIGlmICghdGhpcy5pc1BhdXNlZCkge1xuICAgICAgdGhpcy5iZWx0T2Zmc2V0ID0gKHRoaXMuYmVsdE9mZnNldCArIHRoaXMuYmVsdFNwZWVkUHggKiBzYWZlRHQpICUgNTY7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gc2FmZUR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogc2FmZUR0O1xuICAgICAgcC55ICs9IHAudnkgKiBzYWZlRHQ7XG4gICAgICBwLnZ5ICs9IDI2MCAqIHNhZmVEdDtcbiAgICAgIHAuYWxwaGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLndhdmVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB3ID0gdGhpcy53YXZlc1tpXTtcbiAgICAgIHcucmFkaXVzICs9IDM2MCAqIHNhZmVEdDtcbiAgICAgIGlmICh3LnJhZGl1cyA+PSB3Lm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLndhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgLy8gMS4gQmFzZSBiYWNrZ3JvdW5kXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGIxMjIwJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBpZiAodGhpcy5iZ0xvYWRlZCkge1xuICAgICAgLy8gQ292ZXItZml0IHRoZSBiYWNrZ3JvdW5kIGltYWdlXG4gICAgICBjb25zdCBpbWdBc3BlY3QgPSB0aGlzLmJnSW1nLndpZHRoIC8gdGhpcy5iZ0ltZy5oZWlnaHQ7XG4gICAgICBjb25zdCB2aWV3QXNwZWN0ID0gdyAvIGg7XG4gICAgICBsZXQgZHcgPSB3O1xuICAgICAgbGV0IGRoID0gaDtcbiAgICAgIGxldCBkeCA9IDA7XG4gICAgICBsZXQgZHkgPSAwO1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZGggPSB3IC8gaW1nQXNwZWN0O1xuICAgICAgICBkeSA9IChoIC0gZGgpICogMC41O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHcgPSBoICogaW1nQXNwZWN0O1xuICAgICAgICBkeCA9ICh3IC0gZHcpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgZHgsIGR5LCBkdywgZGgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZGFyayB2aWduZXR0ZSBmb3IgY3Jpc3AgY2FyZCBjb250cmFzdFxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNSwgTWF0aC5taW4odywgaCkgKiAwLjE4LCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzgpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE1LCAyMywgNDIsIDAuMTgpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNSwgMTAsIDIwLCAwLjcyKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIDIuIEFuaW1hdGVkIENvbnZleW9yIFRyYWNrIEJhbmRcbiAgICBjb25zdCB0cmFja1kgPSBoICogMC41O1xuICAgIGNvbnN0IHRyYWNrSCA9IE1hdGgubWluKDI2MCwgTWF0aC5tYXgoMTMwLCBoICogMC4zNikpO1xuICAgIGNvbnN0IHRyYWNrVG9wID0gdHJhY2tZIC0gdHJhY2tIICogMC41O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuNjUpJztcbiAgICBjdHguZmlsbFJlY3QoMCwgdHJhY2tUb3AsIHcsIHRyYWNrSCk7XG5cbiAgICAvLyBNZXRhbGxpYyByYWlsc1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg1MSwgNjUsIDg1LCAwLjg1KSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIHRyYWNrVG9wLCB3LCA2KTtcbiAgICBjdHguZmlsbFJlY3QoMCwgdHJhY2tUb3AgKyB0cmFja0ggLSA2LCB3LCA2KTtcblxuICAgIC8vIE1vdmluZyBjb252ZXlvciBjaGV2cm9ucyAmIHJvbGxlciBiYXJzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QoMCwgdHJhY2tUb3AgKyA2LCB3LCB0cmFja0ggLSAxMik7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIGNvbnN0IHN0ZXAgPSA1NjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTMpJztcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBmb3IgKGxldCB4ID0gLXN0ZXAgKyB0aGlzLmJlbHRPZmZzZXQ7IHggPCB3ICsgc3RlcDsgeCArPSBzdGVwKSB7XG4gICAgICAvLyBSb2xsZXIgdmVydGljYWwgbGluZVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCB0cmFja1RvcCArIDgpO1xuICAgICAgY3R4LmxpbmVUbyh4LCB0cmFja1RvcCArIHRyYWNrSCAtIDgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTdWJ0bGUgZGlyZWN0aW9uYWwgY2hldnJvblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzQsIDIyMiwgMTI4LCAwLjE0KSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHggKyAxNCwgdHJhY2tZIC0gMjIpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMjgsIHRyYWNrWSk7XG4gICAgICBjdHgubGluZVRvKHggKyAxNCwgdHJhY2tZICsgMjIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjEzKSc7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAzLiBQdWJsaWNhdGlvbiAvIEF1ZGl0IExhc2VyIEdhdGUgb24gdGhlIHJpZ2h0IGVkZ2VcbiAgICBjb25zdCBnYXRlWCA9IHcgLSBNYXRoLm1heCgyMiwgdyAqIDAuMDM1KTtcbiAgICBjb25zdCBwdWxzZSA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiAodGhpcy5nYXRlVXJnZW5jeSA+IDAuNyA/IDEyIDogNCkpO1xuICAgIGNvbnN0IGdhdGVDb2xvciA9XG4gICAgICB0aGlzLmdhdGVVcmdlbmN5ID4gMC43MlxuICAgICAgICA/IGByZ2JhKDIzOSwgNjgsIDY4LCAkezAuNTUgKiBwdWxzZX0pYFxuICAgICAgICA6IHRoaXMuZ2F0ZVVyZ2VuY3kgPiAwLjQ1XG4gICAgICAgICAgPyBgcmdiYSgyNDUsIDE1OCwgMTEsICR7MC40NSAqIHB1bHNlfSlgXG4gICAgICAgICAgOiBgcmdiYSg1NiwgMTg5LCAyNDgsICR7MC4zNSAqIHB1bHNlfSlgO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBnYXRlQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gdGhpcy5nYXRlVXJnZW5jeSA+IDAuNzIgPyAnI2VmNDQ0NCcgOiAnIzM4YmRmOCc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhnYXRlWCwgdHJhY2tUb3AgLSAxNik7XG4gICAgY3R4LmxpbmVUbyhnYXRlWCwgdHJhY2tUb3AgKyB0cmFja0ggKyAxNik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA0LiBTY2FuIHdhdmVzXG4gICAgZm9yIChjb25zdCB3YXZlIG9mIHRoaXMud2F2ZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHdhdmUucmFkaXVzIC8gd2F2ZS5tYXhSYWRpdXMpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHdhdmUuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYSAqIDAuNzU7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMod2F2ZS54LCB3YXZlLnksIHdhdmUucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDUuIFN1YnRsZSBnbG93aW5nIHNjYW5uZXIgcmV0aWNsZSB1bmRlciBwb2ludGVyIChkZXNrdG9wKVxuICAgIGlmICh0aGlzLnBvaW50ZXJBY3RpdmUgJiYgdGhpcy5wb2ludGVyWCA+IDAgJiYgdGhpcy5wb2ludGVyWSA+IDApIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgICB0aGlzLnBvaW50ZXJYLFxuICAgICAgICB0aGlzLnBvaW50ZXJZLFxuICAgICAgICA0LFxuICAgICAgICB0aGlzLnBvaW50ZXJYLFxuICAgICAgICB0aGlzLnBvaW50ZXJZLFxuICAgICAgICA3NFxuICAgICAgKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDc0LCAyMjIsIDEyOCwgMC4xNiknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNiwgJ3JnYmEoMzQsIDE5NywgOTQsIDAuMDYpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNCwgMTk3LCA5NCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0aGlzLnBvaW50ZXJYLCB0aGlzLnBvaW50ZXJZLCA3NCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNi4gQ2VsZWJyYXRpb24gLyBhbGVydCBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBwLmFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMub25Qb2ludGVyTW92ZUJvdW5kKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgdGhpcy5vblBvaW50ZXJMZWF2ZUJvdW5kKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTWVkaWFDYXJkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfQ0FSRFM6IE1lZGlhQ2FyZFtdID0gW1xuICB7XG4gICAgaWQ6ICd0dXRfYWRfMScsXG4gICAgc2hpZnQ6IDAsXG4gICAgZm9ybWF0OiAnbGlmZXN0eWxlX2FydGljbGUnLFxuICAgIGZvcm1hdExhYmVsOiAnTElGRVNUWUxFIEFSVElDTEUnLFxuICAgIGNvbmNlcHRJZDogJ25hdGl2ZV9hZHZlcnRvcmlhbCcsXG4gICAgcHVibGljYXRpb246ICdTdW5ueURheSBMaXZpbmcnLFxuICAgIGRvbWFpbjogJ3N1bm55ZGF5bGl2aW5nLmV4YW1wbGUnLFxuICAgIHVybFBhdGg6ICcvd2VsbG5lc3MvNS1tb3JuaW5nLWh5ZHJhdGlvbi1oYWNrcycsXG4gICAgYXV0aG9yOiAnQnkgQnJhbmQgU3R1ZGlvIFRlYW0nLFxuICAgIGhlYWRsaW5lOiAnNSBFYXN5IE1vcm5pbmcgSHlkcmF0aW9uIEhhY2tzIEV2ZXJ5IFN0dWRlbnQgTmVlZHMnLFxuICAgIHNuaXBwZXQ6XG4gICAgICAnU3RhcnRpbmcgeW91ciBtb3JuaW5nIHdpdGggY3Jpc3AgY29sZCB3YXRlciBib29zdHMgZW5lcmd5ISBNb3N0IGV4cGVydHMgYWdyZWUgdGhhdCBjYXJyeWluZyBhIEdsb3dTaXAgVGhlcm1hbCBGbGFzayBtYWtlcyBoeWRyYXRpb24gZWZmb3J0bGVzcyBhbGwgZGF5LicsXG4gICAgdGh1bWJuYWlsOiAnYXNzZXRzL3Nwcml0ZXMvdGh1bWJfbGlmZXN0eWxlLnBuZycsXG4gICAgaXNTcG9uc29yZWQ6IHRydWUsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0dXQxX2JhZGdlJyxcbiAgICAgICAgc2xvdDogJ2JhZGdlJyxcbiAgICAgICAgbGFiZWw6ICdIZWFkZXIgTWljcm8tVGFnJyxcbiAgICAgICAgc3VyZmFjZVRleHQ6ICdXZWxsbmVzcyBcdTIwMjIgMyBtaW4gcmVhZCcsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ1BBSUQgUEFSVE5FUiBDT05URU5UIFx1MjAxNCBHbG93U2lwIENvLicsXG4gICAgICAgIGlzU3VzcGljaW91czogdHJ1ZSxcbiAgICAgICAgcmVxdWlyZWRUb29sOiAndGFnX3NjYW5uZXInLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1RpbnkgZ3JleSBtaWNyby1sYWJlbCByZXZlYWxzIEdsb3dTaXAgQ28uIHBhaWQgZm9yIHRoaXMgXCJhcnRpY2xlXCIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHV0MV9mb290JyxcbiAgICAgICAgc2xvdDogJ2Zvb3Rub3RlJyxcbiAgICAgICAgbGFiZWw6ICdBdXRob3IgJiBGdW5kaW5nIE5vdGUnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ1dyaXR0ZW4gYnkgU3VubnlEYXkgU3R1ZGlvJyxcbiAgICAgICAgcmV2ZWFsZWRUZXh0OiAnQ3JlYXRlZCB3aXRoIEdsb3dTaXAgTWFya2V0aW5nIERlc2sgKE5vdCBuZXdzcm9vbSBzdGFmZiknLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IHRydWUsXG4gICAgICAgIHJlcXVpcmVkVG9vbDogJ3RhZ19zY2FubmVyJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkJyYW5kIFN0dWRpb1wiIG1lYW5zIGFkdmVydGlzZXJzXHUyMDE0bm90IGluZGVwZW5kZW50IHJlcG9ydGVyc1x1MjAxNHdyb3RlIGl0LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmFjdENoZWNrVGl0bGU6ICdOYXRpdmUgQWR2ZXJ0b3JpYWwgQ2F1Z2h0IScsXG4gICAgZmFjdENoZWNrTm90ZTpcbiAgICAgICdUaGlzIGxvb2tlZCBsaWtlIGEgaGVscGZ1bCBsaWZlc3R5bGUgdGlwIGxpc3QsIGJ1dCBHbG93U2lwIENvLiBwYWlkIHRoZSBCcmFuZCBTdHVkaW8gdG8gcHJvbW90ZSB0aGVpciB3YXRlciBib3R0bGUuJyxcbiAgICBzb3VyY2VOb3RlOiAnU291cmNlIENoZWNrOiBcIlBhcnRuZXIgQ29udGVudFwiIG1pY3JvLXRhZyArIEJyYW5kIFN0dWRpbyBieWxpbmUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHV0X2luZF8xJyxcbiAgICBzaGlmdDogMCxcbiAgICBmb3JtYXQ6ICdjb25zdW1lcl9yZXBvcnQnLFxuICAgIGZvcm1hdExhYmVsOiAnQ09OU1VNRVIgUkVQT1JUJyxcbiAgICBjb25jZXB0SWQ6ICdpbmRlcGVuZGVudF9yZXBvcnRpbmcnLFxuICAgIHB1YmxpY2F0aW9uOiAnQ2l2aWMgTGVucyBXZWVrbHknLFxuICAgIGRvbWFpbjogJ2NpdmljbGVucy5leGFtcGxlJyxcbiAgICB1cmxQYXRoOiAnL3Rlc3RzL3NjaG9vbC1iYWNrcGFja3MtZHVyYWJpbGl0eS0yMDI2JyxcbiAgICBhdXRob3I6ICdCeSBNYXlhIExpbiwgU3RhZmYgUmVwb3J0ZXInLFxuICAgIGhlYWRsaW5lOiAnV2UgRHJvcC1UZXN0ZWQgMTIgU2Nob29sIEJhY2twYWNrcyBmb3IgNiBNb250aHNcdTIwMTQzIFppcHBlcnMgRmFpbGVkJyxcbiAgICBzbmlwcGV0OlxuICAgICAgJ091ciBsYWIgbG9hZGVkIGVhY2ggYmFja3BhY2sgd2l0aCAxNSBwb3VuZHMgb2YgdGV4dGJvb2tzLiBUd28gYnVkZ2V0IHBhY2tzIG91dGxhc3RlZCBwcmljZXkgZGVzaWduZXIgbW9kZWxzLCB0aG91Z2ggZXZlcnkgcGFjayBoYWQgc3RyYXAgd2Vhci4nLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL3RodW1iX2pvdXJuYWxpc20ucG5nJyxcbiAgICBpc1Nwb25zb3JlZDogZmFsc2UsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0dXQyX2JhZGdlJyxcbiAgICAgICAgc2xvdDogJ2JhZGdlJyxcbiAgICAgICAgbGFiZWw6ICdFZGl0b3JpYWwgVGFnJyxcbiAgICAgICAgc3VyZmFjZVRleHQ6ICdDb25zdW1lciBMYWIgXHUyMDIyIFRlc3RlZCcsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ0lOREVQRU5ERU5UIERFU0sgXHUyMDE0IFJlYWRlci1TdXBwb3J0ZWQnLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVmVyaWZpZWQgaW5kZXBlbmRlbnQgcmVwb3J0aW5nIGRlc2sgd2l0aCBubyBhZHZlcnRpc2VyIGNvbnRyb2wuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHV0Ml9mb290JyxcbiAgICAgICAgc2xvdDogJ2Zvb3Rub3RlJyxcbiAgICAgICAgbGFiZWw6ICdGdW5kaW5nIERpc2Nsb3N1cmUnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ1Rlc3RpbmcgTWV0aG9kb2xvZ3kgTm90ZScsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ0FsbCAxMiBiYWNrcGFja3MgYm91Z2h0IGFub255bW91c2x5IGF0IHJldGFpbCBzdG9yZXMuIFplcm8gYnJhbmQgZnVuZGluZy4nLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnUmVwb3J0ZXJzIGJvdWdodCBldmVyeSBpdGVtIHRoZW1zZWx2ZXMgYW5kIHJlcG9ydGVkIGJvdGggcHJvcyBhbmQgZmxhd3MuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBmYWN0Q2hlY2tUaXRsZTogJ0luZGVwZW5kZW50IEpvdXJuYWxpc20gUHJlc2VydmVkIScsXG4gICAgZmFjdENoZWNrTm90ZTpcbiAgICAgICdObyBicmFuZCBwYWlkIGZvciB0aGlzIHRlc3RcdTIwMTRyZXBvcnRlcnMgYm91Z2h0IHRoZSBiYWNrcGFja3MgYW5vbnltb3VzbHkgYW5kIHNoYXJlZCBob25lc3QgZmxhd3MgYWxvbmdzaWRlIHN0cmVuZ3Rocy4nLFxuICAgIHNvdXJjZU5vdGU6ICdTb3VyY2UgQ2hlY2s6IFJlYWRlci1mdW5kZWQgbGFiICsgYW5vbnltb3VzIHJldGFpbCBwdXJjaGFzZXMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBTSElGVF9DQVJEUzogTWVkaWFDYXJkW10gPSBbXG4gIC8vID09PT09PT09PT09PT09PT09IFNISUZUIDE6IExJRkVTVFlMRSBCTE9HUyAmIFNPQ0lBTCBGRUVEUyA9PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdzMV9jMScsXG4gICAgc2hpZnQ6IDEsXG4gICAgZm9ybWF0OiAnbGlmZXN0eWxlX2FydGljbGUnLFxuICAgIGZvcm1hdExhYmVsOiAnTElGRVNUWUxFIEJMT0cnLFxuICAgIGNvbmNlcHRJZDogJ25hdGl2ZV9hZHZlcnRvcmlhbCcsXG4gICAgcHVibGljYXRpb246ICdGcmVzaE5lc3QgRGFpbHknLFxuICAgIGRvbWFpbjogJ2ZyZXNobmVzdC5leGFtcGxlJyxcbiAgICB1cmxQYXRoOiAnL2JyZWFrZmFzdC9iZXJyeS1ib3dscy1iZXR0ZXItZ3JhZGVzJyxcbiAgICBhdXRob3I6ICdCeSBDcmVhdGl2ZSBQYXJ0bmVyIERlc2snLFxuICAgIGhlYWRsaW5lOiAnV2h5IFN3aXRjaGluZyB0byBDcnVuY2hCZXJyeSBHcmFub2xhIENvdWxkIFVwZ3JhZGUgWW91ciBTdHVkeSBNb3JuaW5ncycsXG4gICAgc25pcHBldDpcbiAgICAgICdCdXN5IGZhbWlsaWVzIGFyZSByYXZpbmcgYWJvdXQgY3Jpc3AgYmVycnkgYm93bHMuIEp1c3Qgb25lIHNjb29wIG9mIENydW5jaEJlcnJ5IEdvbGQgYWRkcyBzd2VldCBjcnVuY2ggdGhhdCBrZWVwcyBob21ld29yayBzdHJlc3MgYXdheS4nLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL3RodW1iX2xpZmVzdHlsZS5wbmcnLFxuICAgIGlzU3BvbnNvcmVkOiB0cnVlLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfYzFfYmFkZ2UnLFxuICAgICAgICBzbG90OiAnYmFkZ2UnLFxuICAgICAgICBsYWJlbDogJ0hlYWRlciBNaWNyby1UYWcnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0ZhbWlseSBGb29kIFx1MjAyMiBGZWF0dXJlZCcsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ1NQT05TT1JFRCBQT1NUIFx1MjAxNCBDcnVuY2hCZXJyeSBGb29kcycsXG4gICAgICAgIGlzU3VzcGljaW91czogdHJ1ZSxcbiAgICAgICAgcmVxdWlyZWRUb29sOiAndGFnX3NjYW5uZXInLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiRmVhdHVyZWRcIiBoaWRlcyBhIHBhaWQgcGxhY2VtZW50IGJvdWdodCBieSBDcnVuY2hCZXJyeSBGb29kcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9jMV9mb290JyxcbiAgICAgICAgc2xvdDogJ2Zvb3Rub3RlJyxcbiAgICAgICAgbGFiZWw6ICdFZGl0b3JpYWwgRm9vdG5vdGUnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0ZyZXNoTmVzdCBQYXJ0bmVyIE5ldHdvcmsnLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdQYWlkIGFkdmVydG9yaWFsIFx1MjAxNCBDcnVuY2hCZXJyeSBhcHByb3ZlZCBhbGwgcHJvZHVjdCBjbGFpbXMuJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlIHNuYWNrIGNvbXBhbnkgaGFkIGZpbmFsIGFwcHJvdmFsIG92ZXIgdGhlIGFydGljbGUgdGV4dC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGZhY3RDaGVja1RpdGxlOiAnUGFpZCBGb29kIEFkdmVydG9yaWFsIEZsYWdnZWQhJyxcbiAgICBmYWN0Q2hlY2tOb3RlOlxuICAgICAgJ0V2ZW4gdGhvdWdoIGl0IHJlYWRzIGxpa2UgYSBmYW1pbHkgYnJlYWtmYXN0IGJsb2csIENydW5jaEJlcnJ5IEZvb2RzIHBhaWQgZm9yIGFuZCBhcHByb3ZlZCB0aGUgc3RvcnkuJyxcbiAgICBzb3VyY2VOb3RlOiAnU291cmNlIENoZWNrOiBIaWRkZW4gXCJTcG9uc29yZWQgUG9zdFwiIGhlYWRlciArIGJyYW5kLWFwcHJvdmVkIGNvcHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczFfYzInLFxuICAgIHNoaWZ0OiAxLFxuICAgIGZvcm1hdDogJ2NvbnN1bWVyX3JlcG9ydCcsXG4gICAgZm9ybWF0TGFiZWw6ICdMT0NBTCBKT1VSTkFMSVNNJyxcbiAgICBjb25jZXB0SWQ6ICdpbmRlcGVuZGVudF9yZXBvcnRpbmcnLFxuICAgIHB1YmxpY2F0aW9uOiAnT2FrcmlkZ2UgWW91dGggQ2hyb25pY2xlJyxcbiAgICBkb21haW46ICdvYWtyaWRnZWNocm9uaWNsZS5leGFtcGxlJyxcbiAgICB1cmxQYXRoOiAnL3NjaG9vbHMvY2FmZXRlcmlhLXdhdGVyLWZvdW50YWluLWF1ZGl0JyxcbiAgICBhdXRob3I6ICdCeSBEZXZvbiBPcnRpeiwgRWR1Y2F0aW9uIERlc2snLFxuICAgIGhlYWRsaW5lOiAnQ2l0eSBUZXN0cyBTaG93IDQgTWlkZGxlLVNjaG9vbCBXYXRlciBGb3VudGFpbnMgTmVlZCBGaWx0ZXIgVXBncmFkZXMnLFxuICAgIHNuaXBwZXQ6XG4gICAgICAnUHVibGljIHdhdGVyLXF1YWxpdHkgbG9ncyBvYnRhaW5lZCBieSByZXBvcnRlcnMgc2hvdyBtb3N0IHNjaG9vbHMgcGFzc2VkIGNsZWFubHksIHdoaWxlIGZvdXIgb2xkZXIgaGFsbHdheXMgYXJlIHNjaGVkdWxlZCBmb3IgZnJlZSBjaXR5IGZpbHRlciBzd2Fwcy4nLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL3RodW1iX2pvdXJuYWxpc20ucG5nJyxcbiAgICBpc1Nwb25zb3JlZDogZmFsc2UsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9jMl9iYWRnZScsXG4gICAgICAgIHNsb3Q6ICdiYWRnZScsXG4gICAgICAgIGxhYmVsOiAnU2VjdGlvbiBMYWJlbCcsXG4gICAgICAgIHN1cmZhY2VUZXh0OiAnTG9jYWwgTmV3cyBcdTIwMjIgVmVyaWZpZWQnLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdQVUJMSUMgUkVDT1JEUyBSRVBPUlQgXHUyMDE0IE5vIFNwb25zb3JzJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiBmYWxzZSxcbiAgICAgICAgcmVxdWlyZWRUb29sOiAndGFnX3NjYW5uZXInLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0JhY2tlZCBieSBwdWJsaWMgY2l0eSB0ZXN0aW5nIGxvZ3Mgd2l0aCBubyBwcm9kdWN0IHByb21vdGlvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9jMl9mb290JyxcbiAgICAgICAgc2xvdDogJ2Zvb3Rub3RlJyxcbiAgICAgICAgbGFiZWw6ICdTb3VyY2UgQ2l0YXRpb24nLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0RhdGEgU291cmNlOiBDaXR5IFdhdGVyIExhYicsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ09wZW4gbXVuaWNpcGFsIGRhdGFzZXQgKyBpbnRlcnZpZXdzIHdpdGggcGFyZW50cyBhbmQgc2Nob29sIG51cnNlcy4nLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVHJhbnNwYXJlbnQgcHVibGljIGRhdGEgYW5kIG11bHRpcGxlIGluZGVwZW5kZW50IGludGVydmlld3MuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBmYWN0Q2hlY2tUaXRsZTogJ0luZGVwZW5kZW50IExvY2FsIFJlcG9ydGluZyBWZXJpZmllZCEnLFxuICAgIGZhY3RDaGVja05vdGU6XG4gICAgICAnVGhpcyByZXBvcnQgY2l0ZXMgcHVibGljIGNpdHkgdGVzdCByZWNvcmRzIGFuZCBkb2VzIG5vdCBzZWxsIG9yIHByb21vdGUgYW55IGNvbW1lcmNpYWwgcHJvZHVjdC4nLFxuICAgIHNvdXJjZU5vdGU6ICdTb3VyY2UgQ2hlY2s6IFB1YmxpYyBtdW5pY2lwYWwgd2F0ZXIgcmVjb3JkcyArIGxvY2FsIG5ld3Nyb29tLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MxX2MzJyxcbiAgICBzaGlmdDogMSxcbiAgICBmb3JtYXQ6ICdzb2NpYWxfcG9zdCcsXG4gICAgZm9ybWF0TGFiZWw6ICdTT0NJQUwgRkVFRCcsXG4gICAgY29uY2VwdElkOiAnbmF0aXZlX2FkdmVydG9yaWFsJyxcbiAgICBwdWJsaWNhdGlvbjogJ1NuYXBUcmVuZCBGZWVkJyxcbiAgICBkb21haW46ICdzbmFwdHJlbmQuZXhhbXBsZScsXG4gICAgdXJsUGF0aDogJy9wb3N0cy9zdW5ueS1zaGFkZXMtc3VtbWVyLW11c3QtaGF2ZScsXG4gICAgYXV0aG9yOiAnQFN0eWxlU2NvdXREYWlseScsXG4gICAgaGVhZGxpbmU6ICdFdmVyeW9uZSBhdCB0aGUgUGFyayBJcyBTdWRkZW5seSBXZWFyaW5nIFN1bkJlYW0gU2hhZGVzXHUyMDE0SGVyZSBJcyBXaHknLFxuICAgIHNuaXBwZXQ6XG4gICAgICAnV2Ugc3BvdHRlZCB0aGVzZSB0b3J0b2lzZXNoZWxsIGZyYW1lcyBldmVyeXdoZXJlIHRoaXMgd2Vla2VuZCEgVGFwIGJlbG93IGJlZm9yZSB0aGVpciBmbGFzaCBkcm9wIHNlbGxzIG91dCB0b25pZ2h0LicsXG4gICAgdGh1bWJuYWlsOiAnYXNzZXRzL3Nwcml0ZXMvdGh1bWJfbGlmZXN0eWxlLnBuZycsXG4gICAgaXNTcG9uc29yZWQ6IHRydWUsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9jM19iYWRnZScsXG4gICAgICAgIHNsb3Q6ICdiYWRnZScsXG4gICAgICAgIGxhYmVsOiAnUG9zdCBUYWcnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ1RyZW5kaW5nIE5vdyBcdTIwMjIgU3R5bGUnLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdQUk9NT1RFRCBQTEFDRU1FTlQgXHUyMDE0IFBhaWQgYnkgU3VuQmVhbSBPcHRpY3MnLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IHRydWUsXG4gICAgICAgIHJlcXVpcmVkVG9vbDogJ3RhZ19zY2FubmVyJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIlRyZW5kaW5nIE5vd1wiIGlzIGFjdHVhbGx5IGEgcGFpZCBib29zdCBmcm9tIFN1bkJlYW0gT3B0aWNzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxX2MzX2JvZHknLFxuICAgICAgICBzbG90OiAnYm9keScsXG4gICAgICAgIGxhYmVsOiAnVXJnZW5jeSBIb29rJyxcbiAgICAgICAgc3VyZmFjZVRleHQ6ICdUYXAgYmVmb3JlIGZsYXNoIGRyb3AgZW5kcyEnLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdBRCBDT1BZOiBBcnRpZmljaWFsIGNvdW50ZG93biBzY3JpcHQgc3VwcGxpZWQgYnkgYnJhbmQuJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnRmFrZSB1cmdlbmN5IChcInNlbGxzIG91dCB0b25pZ2h0XCIpIGlzIGEgY2xhc3NpYyBkaXNndWlzZWQtYWQgdGFjdGljLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmFjdENoZWNrVGl0bGU6ICdTdGVhbHRoIFByb21vdGVkIFBvc3QgQ2F1Z2h0IScsXG4gICAgZmFjdENoZWNrTm90ZTpcbiAgICAgICdBIFwiVHJlbmRpbmdcIiBzdHlsZSBwb3N0IHdhcyBhY3R1YWxseSBwYWlkIGZvciBieSBTdW5CZWFtIE9wdGljcyB1c2luZyB1cmdlbmN5IGxhbmd1YWdlIHRvIHB1c2ggcXVpY2sgY2xpY2tzLicsXG4gICAgc291cmNlTm90ZTogJ1NvdXJjZSBDaGVjazogUHJvbW90ZWQgcGxhY2VtZW50IHRhZyArIGJyYW5kIGFkIHNjcmlwdC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzMV9jNCcsXG4gICAgc2hpZnQ6IDEsXG4gICAgZm9ybWF0OiAnY29uc3VtZXJfcmVwb3J0JyxcbiAgICBmb3JtYXRMYWJlbDogJ0NPTlNVTUVSIEdVSURFJyxcbiAgICBjb25jZXB0SWQ6ICdpbmRlcGVuZGVudF9yZXBvcnRpbmcnLFxuICAgIHB1YmxpY2F0aW9uOiAnUGFyZW50ICYgS2lkIENvbnN1bWVyIFdhdGNoJyxcbiAgICBkb21haW46ICdwa2NvbnN1bWVyd2F0Y2guZXhhbXBsZScsXG4gICAgdXJsUGF0aDogJy9ndWlkZXMvaW5zdWxhdGVkLWJvdHRsZS1sZWFrLXRlc3QnLFxuICAgIGF1dGhvcjogJ0J5IFByaXlhIE5haXIsIFByb2R1Y3QgVGVzdGVyJyxcbiAgICBoZWFkbGluZTogJ0xlYWstUHJvb2YgTHVuY2hib3ggQm90dGxlczogOCBCcmFuZHMgVGVzdGVkIGluIFJlYWwgU2Nob29sIEJhZ3MnLFxuICAgIHNuaXBwZXQ6XG4gICAgICAnV2UgdG9zc2VkIDggc3RhaW5sZXNzIGJvdHRsZXMgaW50byB0dW1ibGluZyBiYWNrcGFja3MgZm9yIGEgd2Vlay4gVGhyZWUgbGVha2VkIG5lYXIgdGhlIGxpZCBsYXRjaDsgb3VyIHRvcCBwaWNrIGNvc3RzICQxNCBhbmQgaGFzIG5vIGZhbmN5IGxvZ28uJyxcbiAgICB0aHVtYm5haWw6ICdhc3NldHMvc3ByaXRlcy90aHVtYl9qb3VybmFsaXNtLnBuZycsXG4gICAgaXNTcG9uc29yZWQ6IGZhbHNlLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfYzRfYmFkZ2UnLFxuICAgICAgICBzbG90OiAnYmFkZ2UnLFxuICAgICAgICBsYWJlbDogJ0VkaXRvcmlhbCBQb2xpY3knLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0luZGVwZW5kZW50IExhYiBSZXZpZXcnLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdOT05QUk9GSVQgTEFCIFx1MjAxNCBaZXJvIEFkcyBBY2NlcHRlZCcsXG4gICAgICAgIGlzU3VzcGljaW91czogZmFsc2UsXG4gICAgICAgIHJlcXVpcmVkVG9vbDogJ3RhZ19zY2FubmVyJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdOb25wcm9maXQgY29uc3VtZXIgdGVzdGluZyBvcmdhbml6YXRpb24gdGhhdCBhY2NlcHRzIG5vIGJyYW5kIHBheW1lbnRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxX2M0X2Zvb3QnLFxuICAgICAgICBzbG90OiAnZm9vdG5vdGUnLFxuICAgICAgICBsYWJlbDogJ1B1cmNoYXNlIE5vdGUnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0hvdyB3ZSB0ZXN0ZWQgdGhlc2UgYm90dGxlcycsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ1B1cmNoYXNlZCBhdCAzIGxvY2FsIHN0b3JlczsgZnVsbCBsZWFrIHNjb3JlcyBwdWJsaXNoZWQgZm9yIGFsbCA4IG1vZGVscy4nLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnQ2xlYXIgdGVzdGluZyBtZXRob2QgYW5kIGZhaXIgY29tcGFyaXNvbiBhY3Jvc3MgbXVsdGlwbGUgYnJhbmRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmFjdENoZWNrVGl0bGU6ICdUcnVzdHdvcnRoeSBDb25zdW1lciBHdWlkZSBBcHByb3ZlZCEnLFxuICAgIGZhY3RDaGVja05vdGU6XG4gICAgICAnVGhpcyBub25wcm9maXQgbGFiIHRlc3RlZCA4IGNvbXBldGluZyBicmFuZHMgZmFpcmx5LCBib3VnaHQgdGhlbSBhdCByZXRhaWwsIGFuZCBjbGVhcmx5IHNob3dlZCB3aGljaCBvbmVzIGxlYWtlZC4nLFxuICAgIHNvdXJjZU5vdGU6ICdTb3VyY2UgQ2hlY2s6IE5vbnByb2ZpdCBjb25zdW1lciBsYWIgKyBmdWxsIGNvbXBhcmlzb24gZGF0YS4nLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09IFNISUZUIDI6IElORkxVRU5DRVIgVU5CT1hJTkdTICYgQUZGSUxJQVRFIExJTktTID09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3MyX2MxJyxcbiAgICBzaGlmdDogMixcbiAgICBmb3JtYXQ6ICdpbmZsdWVuY2VyX3VuYm94aW5nJyxcbiAgICBmb3JtYXRMYWJlbDogJ0lORkxVRU5DRVIgVU5CT1hJTkcnLFxuICAgIGNvbmNlcHRJZDogJ2luZmx1ZW5jZXJfdW5ib3hpbmcnLFxuICAgIHB1YmxpY2F0aW9uOiAnVmliZVN0cmVhbSBTaG9ydHMnLFxuICAgIGRvbWFpbjogJ3ZpYmVzdHJlYW0uZXhhbXBsZScsXG4gICAgdXJsUGF0aDogJy93YXRjaC96b2UtaG9uZXN0LWhlYWRwaG9uZXMtdW5ib3hpbmcnLFxuICAgIGF1dGhvcjogJ0Bab2VQbGF5c0RhaWx5ICgxLjJNIGZvbGxvd2VycyknLFxuICAgIGhlYWRsaW5lOiAnT01HISEgVW5ib3ggVGhlc2UgTXlzdGVyeSBOZW9uIEhlYWRwaG9uZXMgV2l0aCBNZSEhJyxcbiAgICBzbmlwcGV0OlxuICAgICAgJ0Jlc3RpZXMsIEkgbGl0ZXJhbGx5IGp1c3QgZm91bmQgdGhpcyBib3ggb24gbXkgcG9yY2ghIFRoZSBiYXNzIG9uIFB1bHNlUG9wIEFpciBpcyB1bnJlYWxcdTIwMTQxMC8xMCBubyBmbGF3cyBhdCBhbGwsIGdvIGdyYWIgYSBwYWlyIScsXG4gICAgdGh1bWJuYWlsOiAnYXNzZXRzL3Nwcml0ZXMvdGh1bWJfdW5ib3hpbmcucG5nJyxcbiAgICBpc1Nwb25zb3JlZDogdHJ1ZSxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MyX2MxX2JhZGdlJyxcbiAgICAgICAgc2xvdDogJ2JhZGdlJyxcbiAgICAgICAgbGFiZWw6ICdIaWRkZW4gSGFzaHRhZycsXG4gICAgICAgIHN1cmZhY2VUZXh0OiAnI3VuYm94aW5nICN0ZWNoICNtdXNpYyAuLi5tb3JlJyxcbiAgICAgICAgcmV2ZWFsZWRUZXh0OiAnQlVSSUVEIFRBRzogI1B1bHNlUG9wUGFydG5lciAjUGFpZFJldmlldyAjR2lmdGVkJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnUGFpZCBzcG9uc29yc2hpcCBoYXNodGFncyB3ZXJlIGJ1cmllZCBiZWhpbmQgXCIuLi5tb3JlXCIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfYzFfZm9vdCcsXG4gICAgICAgIHNsb3Q6ICdmb290bm90ZScsXG4gICAgICAgIGxhYmVsOiAnQ3JlYXRvciBEaXNjbG9zdXJlJyxcbiAgICAgICAgc3VyZmFjZVRleHQ6ICdMaW5rcyBpbiBiaW8hJyxcbiAgICAgICAgcmV2ZWFsZWRUZXh0OiAnQnJhbmQgc2VudCBmcmVlIHByZS1yZWxlYXNlIGtpdCArIHBhaWQgJDQsNTAwIGNyZWF0b3IgZmVlLicsXG4gICAgICAgIGlzU3VzcGljaW91czogdHJ1ZSxcbiAgICAgICAgcmVxdWlyZWRUb29sOiAndGFnX3NjYW5uZXInLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0NhbGxpbmcgYSBwYWlkIFBSIGtpdCBhIFwic3VycHJpc2UgcG9yY2ggYm94XCIgbWlzbGVhZHMgdmlld2Vycy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGZhY3RDaGVja1RpdGxlOiAnVW5kaXNjbG9zZWQgSW5mbHVlbmNlciBBZCBGbGFnZ2VkIScsXG4gICAgZmFjdENoZWNrTm90ZTpcbiAgICAgICdUaGUgY3JlYXRvciB3YXMgcGFpZCBhbmQgZ2lmdGVkIGEgcHJlLXJlbGVhc2UgUFIgYm94IGJ5IFB1bHNlUG9wLCBidXQgaGlkICNQYWlkUmV2aWV3IGJlaGluZCB0aGUgXCIuLi5tb3JlXCIgZm9sZC4nLFxuICAgIHNvdXJjZU5vdGU6ICdTb3VyY2UgQ2hlY2s6IEJ1cmllZCAjUHVsc2VQb3BQYXJ0bmVyIHRhZyArIHBhaWQgY3JlYXRvciBmZWUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczJfYzInLFxuICAgIHNoaWZ0OiAyLFxuICAgIGZvcm1hdDogJ2xpZmVzdHlsZV9hcnRpY2xlJyxcbiAgICBmb3JtYXRMYWJlbDogJ1RFQ0ggUk9VTkRVUCcsXG4gICAgY29uY2VwdElkOiAnYWZmaWxpYXRlX2xpbmsnLFxuICAgIHB1YmxpY2F0aW9uOiAnR2FkZ2V0U2NvdXQgTGlzdCcsXG4gICAgZG9tYWluOiAnZ2FkZ2V0c2NvdXQuZXhhbXBsZScsXG4gICAgdXJsUGF0aDogJy9iZXN0LXN0dWR5LWhlYWRwaG9uZXM/cmVmPXNjb3V0X2NvbW0yMCZhZmZfaWQ9OTk0JyxcbiAgICBhdXRob3I6ICdCeSBEZWFsIEVkaXRvcicsXG4gICAgaGVhZGxpbmU6ICdUb3AgMyBTdHVkeSBIZWFkcGhvbmVzIFlvdSBTaG91bGQgQ2xpY2sgJiBCdXkgVG9kYXknLFxuICAgIHNuaXBwZXQ6XG4gICAgICAnU2tpcCByZWFkaW5nIGxvbmcgcmV2aWV3c1x1MjAxNGp1c3QgY2xpY2sgb3VyIHNwZWNpYWwgZ3JlZW4gY2hlY2tvdXQgYnV0dG9ucyBiZWxvdyBmb3IgdGhlIGhvdHRlc3QgaGVhZHBob25lcyB3ZSBwaWNrZWQgZnJvbSBvbmxpbmUgY2F0YWxvZ3MuJyxcbiAgICB0aHVtYm5haWw6ICdhc3NldHMvc3ByaXRlcy90aHVtYl91bmJveGluZy5wbmcnLFxuICAgIGlzU3BvbnNvcmVkOiB0cnVlLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfYzJfdXJsJyxcbiAgICAgICAgc2xvdDogJ3VybCcsXG4gICAgICAgIGxhYmVsOiAnQnJvd3NlciBBZGRyZXNzIEJhcicsXG4gICAgICAgIHN1cmZhY2VUZXh0OiAnZ2FkZ2V0c2NvdXQuZXhhbXBsZS9iZXN0LXN0dWR5LWhlYWRwaG9uZXMuLi4nLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdBRkZJTElBVEUgQ09ERTogP3JlZj1zY291dF9jb21tMjAmYWZmX2lkPTk5NCAoMTIlIHBheW91dCEpJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd1cmxfaW5zcGVjdG9yJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdUaGUgVVJMIGNvbnRhaW5zIGhpZGRlbiBhZmZpbGlhdGUgdHJhY2tpbmcgY29kZXMgdGhhdCBwYXkgYSAxMiUgY29tbWlzc2lvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl9jMl9mb290JyxcbiAgICAgICAgc2xvdDogJ2Zvb3Rub3RlJyxcbiAgICAgICAgbGFiZWw6ICdUZXN0aW5nIE5vdGUnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0N1cmF0ZWQgYnkgRGVhbCBFZGl0b3InLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdJdGVtcyB3ZXJlIE5PVCBwaHlzaWNhbGx5IHRlc3RlZFx1MjAxNHJhbmtlZCBieSBoaWdoZXN0IGFmZmlsaWF0ZSBwYXlvdXQuJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnUmFua2luZyBwcm9kdWN0cyBieSBjb21taXNzaW9uIHBheW91dCBpbnN0ZWFkIG9mIHJlYWwgdGVzdGluZyBpcyBhIGNvbmZsaWN0IG9mIGludGVyZXN0LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmFjdENoZWNrVGl0bGU6ICdIaWRkZW4gQWZmaWxpYXRlIExpbmsgVHJhcCBDYXVnaHQhJyxcbiAgICBmYWN0Q2hlY2tOb3RlOlxuICAgICAgJ1RoZSBVUkwgY2FycmllZCA/cmVmPXNjb3V0X2NvbW0yMCZhZmZfaWQ9OTk0LCBhbmQgdGhlIHNpdGUgcmFua2VkIGhlYWRwaG9uZXMgYnkgc2FsZXMgY29tbWlzc2lvbiB3aXRob3V0IGV2ZXIgdGVzdGluZyB0aGVtLicsXG4gICAgc291cmNlTm90ZTogJ1NvdXJjZSBDaGVjazogVVJMIEluc3BlY3RvciBjYXVnaHQgP3JlZj0gJiA/YWZmX2lkPSB0cmFja2luZyBjb2Rlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzMl9jMycsXG4gICAgc2hpZnQ6IDIsXG4gICAgZm9ybWF0OiAnY29uc3VtZXJfcmVwb3J0JyxcbiAgICBmb3JtYXRMYWJlbDogJ1RFQ0ggQkVOQ0hNQVJLJyxcbiAgICBjb25jZXB0SWQ6ICdpbmRlcGVuZGVudF9yZXBvcnRpbmcnLFxuICAgIHB1YmxpY2F0aW9uOiAnU291bmRDaGVjayBDaXZpYyBMYWInLFxuICAgIGRvbWFpbjogJ3NvdW5kY2hlY2tsYWIuZXhhbXBsZScsXG4gICAgdXJsUGF0aDogJy9yZXZpZXdzL2tpZHMtdm9sdW1lLWxpbWl0ZWQtaGVhZHBob25lcycsXG4gICAgYXV0aG9yOiAnQnkgU2FtaXJhIEhhZGRhZCwgQXVkaW8gRW5naW5lZXInLFxuICAgIGhlYWRsaW5lOiAnRG8gVm9sdW1lLUxpbWl0ZWQgS2lkcyBIZWFkcGhvbmVzIFJlYWxseSBTdGF5IFVuZGVyIDg1IERlY2liZWxzPycsXG4gICAgc25pcHBldDpcbiAgICAgICdVc2luZyBhbiBhY291c3RpYyB0ZXN0IHJpZywgd2UgbWVhc3VyZWQgMTAga2lkcyBoZWFkcGhvbmVzLiBGb3VyIGV4Y2VlZGVkIHNhZmUgdm9sdW1lIGxpbWl0cyBieSA5IGRCXHUyMDE0aGVyZSBpcyB0aGUgZnVsbCBjaGFydCBzbyBwYXJlbnRzIGNhbiBjaGVjay4nLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL3RodW1iX2pvdXJuYWxpc20ucG5nJyxcbiAgICBpc1Nwb25zb3JlZDogZmFsc2UsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl9jM191cmwnLFxuICAgICAgICBzbG90OiAndXJsJyxcbiAgICAgICAgbGFiZWw6ICdCcm93c2VyIEFkZHJlc3MgQmFyJyxcbiAgICAgICAgc3VyZmFjZVRleHQ6ICdzb3VuZGNoZWNrbGFiLmV4YW1wbGUvcmV2aWV3cy9raWRzLXZvbHVtZS4uLicsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ0NMRUFOIFVSTCBcdTIwMTQgWmVybyBhZmZpbGlhdGUgcGFyYW1ldGVycyBvciB0cmFja2luZyByZWZlcnJhbHMuJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiBmYWxzZSxcbiAgICAgICAgcmVxdWlyZWRUb29sOiAndXJsX2luc3BlY3RvcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnTm8gP3JlZj0gb3IgY29tbWlzc2lvbiB0cmFja2luZyBwYXJhbWV0ZXJzIGluIHRoZSBhZGRyZXNzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyX2MzX2Zvb3QnLFxuICAgICAgICBzbG90OiAnZm9vdG5vdGUnLFxuICAgICAgICBsYWJlbDogJ0xhYiBGdW5kaW5nIE5vdGUnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ01ldGhvZG9sb2d5ICYgRnVuZGluZycsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ0Z1bmRlZCBieSBoZWFyaW5nLXNhZmV0eSBub25wcm9maXQgZ3JhbnQuIE5vIHNob3BwaW5nIGxpbmtzLicsXG4gICAgICAgIGlzU3VzcGljaW91czogZmFsc2UsXG4gICAgICAgIHJlcXVpcmVkVG9vbDogJ3RhZ19zY2FubmVyJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdJbmRlcGVuZGVudCBsYWIgdGVzdGluZyBmb2N1c2VkIG9uIHN0dWRlbnQgaGVhcmluZyBzYWZldHkuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBmYWN0Q2hlY2tUaXRsZTogJ0luZGVwZW5kZW50IFNhZmV0eSBUZXN0IEFwcHJvdmVkIScsXG4gICAgZmFjdENoZWNrTm90ZTpcbiAgICAgICdDbGVhbiBVUkwsIHRyYW5zcGFyZW50IGFjb3VzdGljIG1lYXN1cmVtZW50cywgYW5kIHplcm8gc2hvcHBpbmcgY29tbWlzc2lvbnNcdTIwMTRjbGFzc2ljIGluZGVwZW5kZW50IGNvbnN1bWVyIHJlcG9ydGluZy4nLFxuICAgIHNvdXJjZU5vdGU6ICdTb3VyY2UgQ2hlY2s6IENsZWFuIFVSTCArIG5vbnByb2ZpdCBoZWFyaW5nLXNhZmV0eSBsYWIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczJfYzQnLFxuICAgIHNoaWZ0OiAyLFxuICAgIGZvcm1hdDogJ2luZmx1ZW5jZXJfdW5ib3hpbmcnLFxuICAgIGZvcm1hdExhYmVsOiAnQ1JFQVRPUiBQT1NUJyxcbiAgICBjb25jZXB0SWQ6ICdhZmZpbGlhdGVfbGluaycsXG4gICAgcHVibGljYXRpb246ICdTdHVkeVRvayBDbGlwcycsXG4gICAgZG9tYWluOiAnc3R1ZHl0b2suZXhhbXBsZScsXG4gICAgdXJsUGF0aDogJy9saW5rb3V0L2Rlc2stbGFtcD9wYXJ0bmVyPWNyZWF0b3JfbGVvJmNvZGU9TEVPMTUnLFxuICAgIGF1dGhvcjogJ0BMZW9TdHVkaWVzSGFyZCcsXG4gICAgaGVhZGxpbmU6ICdNeSBTZWNyZXQgRGVzayBMYW1wIFRoYXQgRG91YmxlZCBNeSBSZWFkaW5nIFNwZWVkIScsXG4gICAgc25pcHBldDpcbiAgICAgICdFdmVyeW9uZSBrZWVwcyBhc2tpbmcgYWJvdXQgbXkgbGFtcCEgVXNlIG15IHNwZWNpYWwgbGluayBpbiB0aGUgYmFyIGFib3ZlXHUyMDE0SSBqdXN0IHJlYWxseSBsb3ZlIGhlbHBpbmcgeW91IGd1eXMgc3R1ZHkgYmV0dGVyIScsXG4gICAgdGh1bWJuYWlsOiAnYXNzZXRzL3Nwcml0ZXMvdGh1bWJfdW5ib3hpbmcucG5nJyxcbiAgICBpc1Nwb25zb3JlZDogdHJ1ZSxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MyX2M0X3VybCcsXG4gICAgICAgIHNsb3Q6ICd1cmwnLFxuICAgICAgICBsYWJlbDogJ0Jyb3dzZXIgQWRkcmVzcyBCYXInLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ3N0dWR5dG9rLmV4YW1wbGUvbGlua291dC9kZXNrLWxhbXAuLi4nLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdBRkZJTElBVEUgVEFHOiA/cGFydG5lcj1jcmVhdG9yX2xlbyZjb2RlPUxFTzE1JyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd1cmxfaW5zcGVjdG9yJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdCb3RoID9wYXJ0bmVyPSBhbmQgP2NvZGU9TEVPMTUgcGF5IHRoZSBjcmVhdG9yIG9uIGV2ZXJ5IHB1cmNoYXNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyX2M0X2JvZHknLFxuICAgICAgICBzbG90OiAnYm9keScsXG4gICAgICAgIGxhYmVsOiAnRGlzY2xvc3VyZSBDaGVjaycsXG4gICAgICAgIHN1cmZhY2VUZXh0OiAnSSBqdXN0IHJlYWxseSBsb3ZlIGhlbHBpbmcgeW91IScsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ01JU1NJTkcgRElTQ0xPU1VSRTogQ3JlYXRvciBlYXJucyAkOSBwZXIgbGFtcCBzb2xkLicsXG4gICAgICAgIGlzU3VzcGljaW91czogdHJ1ZSxcbiAgICAgICAgcmVxdWlyZWRUb29sOiAndGFnX3NjYW5uZXInLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0ZhaWxpbmcgdG8gZGlzY2xvc2UgYSBmaW5hbmNpYWwgY29tbWlzc2lvbiBtYWtlcyB0aGlzIGFuIHVuZGlzY2xvc2VkIGFkLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmFjdENoZWNrVGl0bGU6ICdVbmRpc2Nsb3NlZCBBZmZpbGlhdGUgUHJvbW8gRmxhZ2dlZCEnLFxuICAgIGZhY3RDaGVja05vdGU6XG4gICAgICAnVGhlIGNyZWF0b3IgZnJhbWVkIHRoZSBsaW5rIGFzIGEgY2FzdWFsIHN0dWR5IHRpcCwgd2hpbGUgZWFybmluZyAkOSBwZXIgc2FsZSB0aHJvdWdoID9wYXJ0bmVyPWNyZWF0b3JfbGVvLicsXG4gICAgc291cmNlTm90ZTogJ1NvdXJjZSBDaGVjazogVVJMIEluc3BlY3RvciBmb3VuZCA/cGFydG5lcj0gJiBwcm9tbyBjb2RlLicsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT0gU0hJRlQgMzogRlVOREVEIEhFQUxUSCBXSElURVBBUEVSUyAmIFBPRENBU1RTID09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3MzX2MxJyxcbiAgICBzaGlmdDogMyxcbiAgICBmb3JtYXQ6ICdoZWFsdGhfd2hpdGVwYXBlcicsXG4gICAgZm9ybWF0TGFiZWw6ICdSRVNFQVJDSCBXSElURVBBUEVSJyxcbiAgICBjb25jZXB0SWQ6ICdmdW5kZWRfd2hpdGVwYXBlcicsXG4gICAgcHVibGljYXRpb246ICdWaXRhbGl0eSBTY2llbmNlIERpZ2VzdCcsXG4gICAgZG9tYWluOiAndml0YWxpdHlkaWdlc3QuZXhhbXBsZScsXG4gICAgdXJsUGF0aDogJy93aGl0ZXBhcGVycy9wZWFrbGVhZi1mb2N1cy1kcm9wcy0yMDI2JyxcbiAgICBhdXRob3I6ICdCeSBEci4gVC4gVmFuY2UsIFdlbGxuZXNzIEZlbGxvdycsXG4gICAgaGVhZGxpbmU6ICcyMDI2IFdoaXRlcGFwZXI6IFBlYWtMZWFmIEhlcmJhbCBEcm9wcyBMaW5rZWQgdG8gNDAlIEZhc3RlciBGb2N1cycsXG4gICAgc25pcHBldDpcbiAgICAgICdBIG5ldyAxNC1kYXkgc3VydmV5IG9mIDE4IHZvbHVudGVlcnMgc3VnZ2VzdHMgUGVha0xlYWYgRm9jdXMgRHJvcHMgc3VwcG9ydCBzaGFycGVyIGNsYXNzcm9vbSBhdHRlbnRpb24gd2l0aCBhbiBpbXByZXNzaXZlIHVwd2FyZCBjaGFydC4nLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL3RodW1iX3doaXRlcGFwZXIucG5nJyxcbiAgICBpc1Nwb25zb3JlZDogdHJ1ZSxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MzX2MxX2Zvb3QnLFxuICAgICAgICBzbG90OiAnZm9vdG5vdGUnLFxuICAgICAgICBsYWJlbDogJ0Z1bmRpbmcgRm9vdG5vdGUnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0NpdGF0aW9uICYgU3R1ZHkgUmVnaXN0cnkgWzFdJyxcbiAgICAgICAgcmV2ZWFsZWRUZXh0OiAnQ09ORkxJQ1QgT0YgSU5URVJFU1Q6IEZ1bmRlZCAxMDAlIGJ5IFBlYWtMZWFmIEJvdGFuaWNhbCBUcmFkZSBHcm91cC4nLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IHRydWUsXG4gICAgICAgIHJlcXVpcmVkVG9vbDogJ3Nwb25zb3JfcmVnaXN0cnknLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1RoZSBzdXBwbGVtZW50IHNlbGxlciBpdHNlbGYgcGFpZCBmb3IgdGhlIFwid2hpdGVwYXBlclwiXHUyMDE0bm90IGFuIGluZGVwZW5kZW50IGxhYiEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19jMV9ib2R5JyxcbiAgICAgICAgc2xvdDogJ2JvZHknLFxuICAgICAgICBsYWJlbDogJ1N0dWR5IERlc2lnbiBDaGVjaycsXG4gICAgICAgIHN1cmZhY2VUZXh0OiAnMTQtZGF5IHN1cnZleSBvZiAxOCB2b2x1bnRlZXJzJyxcbiAgICAgICAgcmV2ZWFsZWRUZXh0OiAnTk8gUEVFUiBSRVZJRVc6IFRpbnkgdW5ibGluZGVkIHN1cnZleSB3aXRoIG5vIGNvbnRyb2wgZ3JvdXAuJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICdzcG9uc29yX3JlZ2lzdHJ5JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdSZWFsIG1lZGljYWwgcmVzZWFyY2ggdXNlcyBwZWVyIHJldmlldyBhbmQgY29udHJvbCBncm91cHMsIG5vdCB0aW55IGNvbXBhbnkgc3VydmV5cy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGZhY3RDaGVja1RpdGxlOiAnSW5kdXN0cnktRnVuZGVkIFdoaXRlcGFwZXIgVW5tYXNrZWQhJyxcbiAgICBmYWN0Q2hlY2tOb3RlOlxuICAgICAgJ1RoaXMgZHJlc3NlZCB1cCBsaWtlIG5ldXRyYWwgaGVhbHRoIHNjaWVuY2UsIGJ1dCBpdCB3YXMgcGFpZCBmb3IgYnkgdGhlIFBlYWtMZWFmIHN1cHBsZW1lbnQgdHJhZGUgZ3JvdXAgd2l0aCBubyBwZWVyIHJldmlldy4nLFxuICAgIHNvdXJjZU5vdGU6ICdTb3VyY2UgQ2hlY2s6IFNwb25zb3IgUmVnaXN0cnkgbWF0Y2hlZCBQZWFrTGVhZiBCb3RhbmljYWwgVHJhZGUgR3JvdXAuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczNfYzInLFxuICAgIHNoaWZ0OiAzLFxuICAgIGZvcm1hdDogJ3BvZGNhc3RfY2xpcCcsXG4gICAgZm9ybWF0TGFiZWw6ICdQT0RDQVNUIFRSQU5TQ1JJUFQnLFxuICAgIGNvbmNlcHRJZDogJ3BvZGNhc3Rfc3BvbnNvcnNoaXAnLFxuICAgIHB1YmxpY2F0aW9uOiAnQ3VyaW9zaXR5IENhc3QgXHUyMDE0IEVwLiA4NCcsXG4gICAgZG9tYWluOiAnY3VyaW9zaXR5Y2FzdC5leGFtcGxlJyxcbiAgICB1cmxQYXRoOiAnL2VwaXNvZGVzLzg0LXRlZW4tc2xlZXAtaGFiaXRzP3Byb21vPUNVUklPVVMyNScsXG4gICAgYXV0aG9yOiAnSG9zdDogTWFyY3VzIEhhbGUnLFxuICAgIGhlYWRsaW5lOiAnXCJCZWZvcmUgd2UgdGFsayBzbGVlcCBzY2llbmNlLCBsZXQgbWUgdGVsbCB5b3UgYWJvdXQgRHJlYW1GaXp6IEd1bW1pZXMuLi5cIicsXG4gICAgc25pcHBldDpcbiAgICAgICdcIkhvbmVzdGx5LCBteSB3aG9sZSBmYW1pbHkgdGFrZXMgRHJlYW1GaXp6IGV2ZXJ5IG5pZ2h0XHUyMDE0aXQgaXMganVzdCBteSBwZXJzb25hbCByb3V0aW5lISBPaCwgYW5kIHR5cGUgQ1VSSU9VUzI1IGF0IGNoZWNrb3V0IGZvciAyNSUgb2ZmLlwiJyxcbiAgICB0aHVtYm5haWw6ICdhc3NldHMvc3ByaXRlcy90aHVtYl9wb2RjYXN0LnBuZycsXG4gICAgaXNTcG9uc29yZWQ6IHRydWUsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19jMl91cmwnLFxuICAgICAgICBzbG90OiAndXJsJyxcbiAgICAgICAgbGFiZWw6ICdFcGlzb2RlIExpbmsnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ2N1cmlvc2l0eWNhc3QuZXhhbXBsZS9lcGlzb2Rlcy84NC4uLicsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ1NQT05TT1IgVFJBQ0tFUjogP3Byb21vPUNVUklPVVMyNSAoUGFpZCBob3N0LXJlYWQgYWQpJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd1cmxfaW5zcGVjdG9yJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdQZXJzb25hbCBwcm9tbyBjb2RlcyB0cmFjayBob3cgbWFueSBsaXN0ZW5lcnMgYnV5IGZyb20gdGhlIGhvc3QuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfYzJfZm9vdCcsXG4gICAgICAgIHNsb3Q6ICdmb290bm90ZScsXG4gICAgICAgIGxhYmVsOiAnU2hvdyBOb3RlcyBSZWdpc3RyeScsXG4gICAgICAgIHN1cmZhY2VUZXh0OiAnRXBpc29kZSBDcmVkaXRzICYgTXVzaWMnLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdTUE9OU09SIENPTlRSQUNUOiBEcmVhbUZpenogTnV0cml0aW9uIHBhaWQgZm9yIDYwLXNlYyBob3N0IHJlYWQuJyxcbiAgICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICdzcG9uc29yX3JlZ2lzdHJ5JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdQcmVzZW50aW5nIGEgcGFpZCBhZCBzY3JpcHQgYXMgXCJqdXN0IG15IHBlcnNvbmFsIHJvdXRpbmVcIiB3aXRob3V0IHNheWluZyBcIkFkXCIgaXMgbWlzbGVhZGluZy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGZhY3RDaGVja1RpdGxlOiAnU3RlYWx0aCBQb2RjYXN0IEhvc3QtUmVhZCBBZCBDYXVnaHQhJyxcbiAgICBmYWN0Q2hlY2tOb3RlOlxuICAgICAgJ1RoZSBob3N0IGJsZW5kZWQgYSBwYWlkIERyZWFtRml6eiBzY3JpcHQgcmlnaHQgaW50byBjYXN1YWwgY29udmVyc2F0aW9uIHdpdGggYSB0cmFja2luZyBwcm9tbyBjb2RlIChDVVJJT1VTMjUpLicsXG4gICAgc291cmNlTm90ZTogJ1NvdXJjZSBDaGVjazogU3BvbnNvciBjb250cmFjdCBpbiBzaG93IG5vdGVzICsgP3Byb21vPSBjb2RlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MzX2MzJyxcbiAgICBzaGlmdDogMyxcbiAgICBmb3JtYXQ6ICdoZWFsdGhfd2hpdGVwYXBlcicsXG4gICAgZm9ybWF0TGFiZWw6ICdQVUJMSUMgSEVBTFRIIFNUVURZJyxcbiAgICBjb25jZXB0SWQ6ICdpbmRlcGVuZGVudF9yZXBvcnRpbmcnLFxuICAgIHB1YmxpY2F0aW9uOiAnTmF0aW9uYWwgWW91dGggSGVhbHRoIEJ1bGxldGluJyxcbiAgICBkb21haW46ICd5b3V0aGhlYWx0aGJ1bGxldGluLmV4YW1wbGUnLFxuICAgIHVybFBhdGg6ICcvc3R1ZGllcy9zY3JlZW4tYnJpZ2h0bmVzcy1zbGVlcC1wZWVyLXJldmlld2VkJyxcbiAgICBhdXRob3I6ICdCeSBQcm9mLiBFbGVuYSBDaG8gJiBQZWRpYXRyaWMgU2xlZXAgVGVhbScsXG4gICAgaGVhZGxpbmU6ICdQZWVyLVJldmlld2VkIFN0dWR5OiBEaW1taW5nIFNjcmVlbnMgNDUgTWludXRlcyBCZWZvcmUgQmVkIEltcHJvdmVzIFNsZWVwJyxcbiAgICBzbmlwcGV0OlxuICAgICAgJ0Fjcm9zcyA2MjAgbWlkZGxlLSBhbmQgaGlnaC1zY2hvb2xlcnMgaW4gdGhyZWUgcHVibGljIGRpc3RyaWN0cywgc3R1ZGVudHMgd2hvIGRpbW1lZCBkZXZpY2VzIGVhcmxpZXIgZ2FpbmVkIDI4IG1pbnV0ZXMgb2Ygc2xlZXAuIE5vIHByb2R1Y3RzIGFyZSBlbmRvcnNlZC4nLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL3RodW1iX2pvdXJuYWxpc20ucG5nJyxcbiAgICBpc1Nwb25zb3JlZDogZmFsc2UsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19jM191cmwnLFxuICAgICAgICBzbG90OiAndXJsJyxcbiAgICAgICAgbGFiZWw6ICdCcm93c2VyIEFkZHJlc3MgQmFyJyxcbiAgICAgICAgc3VyZmFjZVRleHQ6ICd5b3V0aGhlYWx0aGJ1bGxldGluLmV4YW1wbGUvc3R1ZGllcy9zY3JlZW4uLi4nLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdDTEVBTiBBUkNISVZFIFVSTCBcdTIwMTQgUHVibGljIHVuaXZlcnNpdHkgcmVwb3NpdG9yeS4nLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd1cmxfaW5zcGVjdG9yJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdObyBjb21tZXJjaWFsIHJlZGlyZWN0cyBvciBhZmZpbGlhdGUgY29kZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfYzNfZm9vdCcsXG4gICAgICAgIHNsb3Q6ICdmb290bm90ZScsXG4gICAgICAgIGxhYmVsOiAnRnVuZGluZyAmIFBlZXIgUmV2aWV3JyxcbiAgICAgICAgc3VyZmFjZVRleHQ6ICdHcmFudCAmIENvbmZsaWN0IERpc2Nsb3N1cmUnLFxuICAgICAgICByZXZlYWxlZFRleHQ6ICdWRVJJRklFRCBDTEVBTjogUHVibGljIHVuaXZlcnNpdHkgZ3JhbnQ7IHplcm8gaW5kdXN0cnkgdGllczsgcGVlci1yZXZpZXdlZC4nLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICdzcG9uc29yX3JlZ2lzdHJ5JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdMYXJnZSBzYW1wbGUsIHBlZXItcmV2aWV3ZWQgam91cm5hbCwgYW5kIHplcm8gY29ycG9yYXRlIHNwb25zb3JzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmFjdENoZWNrVGl0bGU6ICdJbmRlcGVuZGVudCBTY2llbmNlIFJlcG9ydCBQcmVzZXJ2ZWQhJyxcbiAgICBmYWN0Q2hlY2tOb3RlOlxuICAgICAgJ1BlZXItcmV2aWV3ZWQgd2l0aCA2MjAgc3R1ZGVudHMsIHB1YmxpY2x5IGZ1bmRlZCwgYW5kIHNlbGxzIHplcm8gcHJvZHVjdHNcdTIwMTR0aGlzIGlzIHJlbGlhYmxlIGhlYWx0aCByZXBvcnRpbmcuJyxcbiAgICBzb3VyY2VOb3RlOiAnU291cmNlIENoZWNrOiBTcG9uc29yIFJlZ2lzdHJ5IGNvbmZpcm1lZCB6ZXJvIGNvbW1lcmNpYWwgY29uZmxpY3RzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MzX2M0JyxcbiAgICBzaGlmdDogMyxcbiAgICBmb3JtYXQ6ICdwb2RjYXN0X2NsaXAnLFxuICAgIGZvcm1hdExhYmVsOiAnUFVCTElDIFJBRElPIENMSVAnLFxuICAgIGNvbmNlcHRJZDogJ2luZGVwZW5kZW50X3JlcG9ydGluZycsXG4gICAgcHVibGljYXRpb246ICdDaXZpYyBTY2llbmNlIFJhZGlvJyxcbiAgICBkb21haW46ICdjaXZpY3NjaWVuY2VyYWRpby5leGFtcGxlJyxcbiAgICB1cmxQYXRoOiAnL3NlZ21lbnRzL2hvdy1mb29kLWxhYmVscy13b3JrJyxcbiAgICBhdXRob3I6ICdIb3N0OiBOYWRpYSBCcm9va3MnLFxuICAgIGhlYWRsaW5lOiAnQXVkaW8gUmVwb3J0OiBIb3cgdG8gUmVhZCBBZGRlZC1TdWdhciBMYWJlbHMgb24gRXZlcnlkYXkgU25hY2tzJyxcbiAgICBzbmlwcGV0OlxuICAgICAgJ1dlIGludGVydmlld2VkIHR3byByZWdpc3RlcmVkIGRpZXRpdGlhbnMgYW5kIGEgaGlnaC1zY2hvb2wgY2hlbWlzdHJ5IHRlYWNoZXIgYWJvdXQgaG93IHNuYWNrIG1ha2VycyBzcGxpdCBzdWdhciBpbnRvIHRocmVlIG5hbWVzIG9uIGluZ3JlZGllbnQgbGlzdHMuJyxcbiAgICB0aHVtYm5haWw6ICdhc3NldHMvc3ByaXRlcy90aHVtYl9wb2RjYXN0LnBuZycsXG4gICAgaXNTcG9uc29yZWQ6IGZhbHNlLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfYzRfYmFkZ2UnLFxuICAgICAgICBzbG90OiAnYmFkZ2UnLFxuICAgICAgICBsYWJlbDogJ0Jyb2FkY2FzdCBUYWcnLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ0xpc3RlbmVyLVN1cHBvcnRlZCBSYWRpbycsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ0lOREVQRU5ERU5UIEJST0FEQ0FTVCBcdTIwMTQgTm8gQnJhbmQgU3BvbnNvcnMnLFxuICAgICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgICByZXF1aXJlZFRvb2w6ICd0YWdfc2Nhbm5lcicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnUHVibGljIGxpc3RlbmVyLXN1cHBvcnRlZCBqb3VybmFsaXNtIHdpdGggY2xlYXIgZWRpdG9yaWFsIHdhbGxzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzX2M0X2Zvb3QnLFxuICAgICAgICBzbG90OiAnZm9vdG5vdGUnLFxuICAgICAgICBsYWJlbDogJ1Nwb25zb3IgUmVnaXN0cnkgQ2hlY2snLFxuICAgICAgICBzdXJmYWNlVGV4dDogJ1RyYW5zY3JpcHQgJiBHdWVzdCBDcmVkZW50aWFscycsXG4gICAgICAgIHJldmVhbGVkVGV4dDogJ1ZFUklGSUVEIENMRUFOOiBEaWV0aXRpYW5zIGhhdmUgemVybyBzbmFjay1pbmR1c3RyeSBmdW5kaW5nLicsXG4gICAgICAgIGlzU3VzcGljaW91czogZmFsc2UsXG4gICAgICAgIHJlcXVpcmVkVG9vbDogJ3Nwb25zb3JfcmVnaXN0cnknLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0FsbCBpbnRlcnZpZXdlZCBleHBlcnRzIHdlcmUgdmV0dGVkIGZvciBjb25mbGljdHMgb2YgaW50ZXJlc3QuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBmYWN0Q2hlY2tUaXRsZTogJ0luZGVwZW5kZW50IFBvZGNhc3QgUmVwb3J0aW5nIEFwcHJvdmVkIScsXG4gICAgZmFjdENoZWNrTm90ZTpcbiAgICAgICdMaXN0ZW5lci1zdXBwb3J0ZWQgam91cm5hbGlzbSB3aXRoIHZldHRlZCBpbmRlcGVuZGVudCBleHBlcnRzIGFuZCB6ZXJvIHByb2R1Y3QgcHJvbW9zIG9yIGhpZGRlbiBjb2Rlcy4nLFxuICAgIHNvdXJjZU5vdGU6ICdTb3VyY2UgQ2hlY2s6IFZlcmlmaWVkIGluZGVwZW5kZW50IGJyb2FkY2FzdCArIHZldHRlZCBndWVzdHMuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0RGVmaW5pdGlvbiwgQ29uY2VwdElkLCBTaGlmdENvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RGVmaW5pdGlvbj4gPSB7XG4gIG5hdGl2ZV9hZHZlcnRvcmlhbDoge1xuICAgIGlkOiAnbmF0aXZlX2FkdmVydG9yaWFsJyxcbiAgICB0aXRsZTogJ05hdGl2ZSBBZHZlcnRvcmlhbCcsXG4gICAgYmFkZ2U6ICdBRCBESVNHVUlTRSAjMScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgcGFpZCBhZHZlcnRpc2VtZW50IGRyZXNzZWQgdXAgdG8gbG9vayBqdXN0IGxpa2UgYSByZWd1bGFyIG5ld3Mgc3Rvcnkgb3IgaGVscGZ1bCBsaWZlc3R5bGUgYXJ0aWNsZS4nLFxuICAgIGhvd1RvU3BvdDpcbiAgICAgICdTY2FuIHRoZSB0b3AgY29ybmVyIGFuZCBmaW5lIHByaW50IGZvciB0aW55IHRhZ3MgbGlrZSBcIlBhcnRuZXIgQ29udGVudFwiLCBcIlBhaWQgUG9zdFwiLCBvciBcIkJyYW5kIFN0dWRpb1wiLicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1doZW4gYW4gYXJ0aWNsZSByZWFkcyBsaWtlIGEgZnJpZW5kbHkgdGlwIGxpc3QgYnV0IHJlcGVhdGVkbHkgcHJhaXNlcyBvbmUgc3BlY2lmaWMgcHJvZHVjdCwgY2hlY2sgd2hvIHBhaWQgZm9yIHRoZSBwYWdlIScsXG4gICAgdW5sb2Nrc1Rvb2w6IHtcbiAgICAgIGlkOiAndGFnX3NjYW5uZXInLFxuICAgICAgbmFtZTogJ0Rpc2Nsb3N1cmUgVGFnIFNjYW5uZXInLFxuICAgICAgZGVzY3JpcHRpb246ICdIaWdobGlnaHRzIHRpbnkgXCJQYXJ0bmVyIENvbnRlbnRcIiBhbmQgXCJTcG9uc29yZWRcIiBtaWNyby1sYWJlbHMuJyxcbiAgICB9LFxuICB9LFxuICBpbmRlcGVuZGVudF9yZXBvcnRpbmc6IHtcbiAgICBpZDogJ2luZGVwZW5kZW50X3JlcG9ydGluZycsXG4gICAgdGl0bGU6ICdJbmRlcGVuZGVudCBKb3VybmFsaXNtJyxcbiAgICBiYWRnZTogJ1BST1RFQ1QgVEhJUyEnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdDb25zdW1lciByZXBvcnRpbmcgZnVuZGVkIGJ5IHJlYWRlcnMgb3IgcHVibGljIGdyYW50cywgd2hlcmUgcmVwb3J0ZXJzIGJ1eSBwcm9kdWN0cyB0aGVtc2VsdmVzIGFuZCBzaGFyZSBib3RoIHByb3MgYW5kIGNvbnMuJyxcbiAgICBob3dUb1Nwb3Q6XG4gICAgICAnTG9vayBmb3IgY2xlYXIgZnVuZGluZyBub3RlcyAoXCJCb3VnaHQgYXQgcmV0YWlsXCIsIFwiTm8gYnJhbmQgc3BvbnNvcnNcIiksIGNsZWFuIFVSTHMsIGFuZCBiYWxhbmNlZCB0ZXN0aW5nLicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ0dvb2QgbWVkaWEgbGl0ZXJhY3kgaXMgbm90IGFib3V0IGRvdWJ0aW5nIGV2ZXJ5dGhpbmdcdTIwMTRpdCBpcyBhYm91dCBzcG90dGluZyB0cnVzdHdvcnRoeSBzb3VyY2VzIGFuZCBwcm90ZWN0aW5nIHRoZW0hJyxcbiAgfSxcbiAgaW5mbHVlbmNlcl91bmJveGluZzoge1xuICAgIGlkOiAnaW5mbHVlbmNlcl91bmJveGluZycsXG4gICAgdGl0bGU6ICdJbmZsdWVuY2VyIFVuYm94aW5nICYgR2lmdGVkIEdlYXInLFxuICAgIGJhZGdlOiAnQUQgRElTR1VJU0UgIzInLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHNvY2lhbCB2aWRlbyBvciBwb3N0IHdoZXJlIGEgY3JlYXRvciBvcGVucyBmcmVlIGdlYXIgb3IgZ2V0cyBwYWlkIGJ5IGEgYnJhbmQgdG8gYWN0IGV4Y2l0ZWQgYWJvdXQgYSBwcm9kdWN0LicsXG4gICAgaG93VG9TcG90OlxuICAgICAgJ0NoZWNrIGNhcHRpb25zLCBoYXNodGFncyAoI2dpZnRlZCwgI2JyYW5kcGFydG5lciksIGFuZCB3aGV0aGVyIHRoZSBjcmVhdG9yIHJlY2VpdmVkIHRoZSBpdGVtIGZyZWUgYmVmb3JlIGxhdW5jaC4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdDcmVhdG9ycyBhcmUgcmVxdWlyZWQgdG8gdGVsbCB2aWV3ZXJzIGNsZWFybHkgd2hlbiBhIGNvbXBhbnkgcGF5cyB0aGVtIG9yIHNlbmRzIGZyZWUgcHJvZHVjdHNcdTIwMTRub3QgaGlkZSBpdCBpbiB0aW55IGhhc2h0YWdzLicsXG4gIH0sXG4gIGFmZmlsaWF0ZV9saW5rOiB7XG4gICAgaWQ6ICdhZmZpbGlhdGVfbGluaycsXG4gICAgdGl0bGU6ICdBZmZpbGlhdGUgVHJhY2tpbmcgTGlua3MnLFxuICAgIGJhZGdlOiAnTkVXIFRPT0wgVU5MT0NLRUQnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdTcGVjaWFsIHNob3BwaW5nIGxpbmtzIHRoYXQgcGF5IHRoZSB3ZWJzaXRlIG9yIGNyZWF0b3IgYSBjb21taXNzaW9uIGV2ZXJ5IHRpbWUgYSB2aWV3ZXIgY2xpY2tzIGFuZCBidXlzIHNvbWV0aGluZy4nLFxuICAgIGhvd1RvU3BvdDpcbiAgICAgICdVc2UgeW91ciBuZXcgVVJMIEluc3BlY3RvciBvbiB0aGUgYnJvd3NlciBiYXIhIFdhdGNoIGZvciBjb2RlcyBsaWtlID9yZWY9Y3JlYXRvcjIwLCA/YWZmX2lkPSwgb3IgP3BhcnRuZXI9LicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ0FmZmlsaWF0ZSBsaW5rcyBkbyBub3QgYXV0b21hdGljYWxseSBtZWFuIGEgcHJvZHVjdCBpcyBiYWQsIGJ1dCByZWFkZXJzIGRlc2VydmUgdG8ga25vdyB0aGUgcmV2aWV3ZXIgZWFybnMgbW9uZXkgaWYgdGhleSBidXkgaXQuJyxcbiAgICB1bmxvY2tzVG9vbDoge1xuICAgICAgaWQ6ICd1cmxfaW5zcGVjdG9yJyxcbiAgICAgIG5hbWU6ICdVUkwgTGluayBJbnNwZWN0b3InLFxuICAgICAgZGVzY3JpcHRpb246ICdEZWNvZGVzIGhpZGRlbiA/cmVmPSBhbmQgP2FmZj0gY29tbWlzc2lvbiBjb2RlcyBpbiB3ZWIgYWRkcmVzc2VzLicsXG4gICAgfSxcbiAgfSxcbiAgZnVuZGVkX3doaXRlcGFwZXI6IHtcbiAgICBpZDogJ2Z1bmRlZF93aGl0ZXBhcGVyJyxcbiAgICB0aXRsZTogJ0luZHVzdHJ5LUZ1bmRlZCBSZXNlYXJjaCBXaGl0ZXBhcGVyJyxcbiAgICBiYWRnZTogJ05FVyBUT09MIFVOTE9DS0VEJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBzaGlueSByZXBvcnQgdGhhdCBsb29rcyBsaWtlIG5ldXRyYWwgc2NpZW5jZSwgYnV0IHdhcyBhY3R1YWxseSBwYWlkIGZvciBieSB0aGUgY29tcGFueSBvciB0cmFkZSBncm91cCBzZWxsaW5nIHRoZSBwcm9kdWN0LicsXG4gICAgaG93VG9TcG90OlxuICAgICAgJ1VzZSB5b3VyIFNwb25zb3IgUmVnaXN0cnkgJiBGb290bm90ZSBNYWduaWZpZXIhIENoZWNrIHdobyBmdW5kZWQgdGhlIHN0dWR5IGFuZCB3aGV0aGVyIGl0IHdhcyBwZWVyLXJldmlld2VkLicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ0Fsd2F5cyBhc2sgXCJXaG8gcGFpZCBmb3IgdGhpcyBzdHVkeT9cIiBJbmRlcGVuZGVudCB1bml2ZXJzaXR5IG9yIHB1YmxpYy1oZWFsdGggc3R1ZGllcyBkaXNjbG9zZSBncmFudHMgYW5kIHJlcG9ydCBzaWRlIGVmZmVjdHMgdG9vLicsXG4gICAgdW5sb2Nrc1Rvb2w6IHtcbiAgICAgIGlkOiAnc3BvbnNvcl9yZWdpc3RyeScsXG4gICAgICBuYW1lOiAnU3BvbnNvciBSZWdpc3RyeSAmIEZvb3Rub3RlIE1hZ25pZmllcicsXG4gICAgICBkZXNjcmlwdGlvbjogJ0Nyb3NzLWNoZWNrcyBmb290bm90ZXMgYW5kIHRyYWRlIGdyb3VwcyBhZ2FpbnN0IGNvbW1lcmNpYWwgc3BvbnNvcnMuJyxcbiAgICB9LFxuICB9LFxuICBwb2RjYXN0X3Nwb25zb3JzaGlwOiB7XG4gICAgaWQ6ICdwb2RjYXN0X3Nwb25zb3JzaGlwJyxcbiAgICB0aXRsZTogJ1VuZGlzY2xvc2VkIFBvZGNhc3QgSG9zdC1SZWFkIEFkJyxcbiAgICBiYWRnZTogJ0FEIERJU0dVSVNFICM1JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnV2hlbiBhIHBvZGNhc3QgaG9zdCBzbW9vdGhseSBzd2l0Y2hlcyBmcm9tIGNoYXR0aW5nIGludG8gcHJhaXNpbmcgYSBzcG9uc29yIHByb2R1Y3Qgd2l0aG91dCBjbGVhcmx5IHNheWluZyBcIlRoaXMgaXMgYW4gYWQuXCInLFxuICAgIGhvd1RvU3BvdDpcbiAgICAgICdXYXRjaCBmb3IgcGVyc29uYWwgcHJvbW8gY29kZXMgKGxpa2UgXCJVc2UgY29kZSBQT0QyNVwiKSwgc3VkZGVuIHByb2R1Y3Qgc2NyaXB0cywgYW5kIHNwb25zb3IgY3JlZGl0cyBidXJpZWQgaW4gc2hvdyBub3Rlcy4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdCZWNhdXNlIHBvZGNhc3QgaG9zdHMgc291bmQgbGlrZSBmcmllbmRzLCBob3N0LXJlYWQgYWRzIGZlZWwgZXh0cmEgcGVyc29uYWwuIExpc3RlbiBmb3IgcHJvbW8gY29kZXMgYW5kIHNwb25zb3IgdHJhbnNpdGlvbnMhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTSElGVFM6IFNoaWZ0Q29uZmlnW10gPSBbXG4gIHtcbiAgICBzaGlmdDogMSxcbiAgICB0aXRsZTogJ1NoaWZ0IDE6IExpZmVzdHlsZSBCbG9ncyAmIFNvY2lhbCBGZWVkcycsXG4gICAgc3VidGl0bGU6ICdTcG90IGhpZGRlbiBcIlBhcnRuZXIgQ29udGVudFwiIHRhZ3Mgd2hpbGUgcHJvdGVjdGluZyByZWFsIGNvbnN1bWVyIGd1aWRlcy4nLFxuICAgIGJlbHREdXJhdGlvblNlY29uZHM6IDI2LFxuICAgIHVubG9ja2VkVG9vbHM6IFsndGFnX3NjYW5uZXInXSxcbiAgICB0YWtlYXdheVRpcDpcbiAgICAgICdSZWFsLVdvcmxkIEhhYml0OiBBbHdheXMgZ2xhbmNlIGFib3ZlIHRoZSBoZWFkbGluZSBhbmQgYmVsb3cgdGhlIGFydGljbGUgZm9yIHRpbnkgXCJTcG9uc29yZWRcIiBvciBcIlBhcnRuZXIgQ29udGVudFwiIGxhYmVscy4nLFxuICB9LFxuICB7XG4gICAgc2hpZnQ6IDIsXG4gICAgdGl0bGU6ICdTaGlmdCAyOiBJbmZsdWVuY2VyIFVuYm94aW5ncyAmIEFmZmlsaWF0ZSBMaW5rcycsXG4gICAgc3VidGl0bGU6ICdVUkwgSW5zcGVjdG9yIHVubG9ja2VkISBDYXRjaCA/cmVmPSBjb21taXNzaW9uIGNvZGVzIGFuZCBnaWZ0ZWQgdW5ib3hpbmdzLicsXG4gICAgYmVsdER1cmF0aW9uU2Vjb25kczogMjMsXG4gICAgdW5sb2NrZWRUb29sczogWyd0YWdfc2Nhbm5lcicsICd1cmxfaW5zcGVjdG9yJ10sXG4gICAgdGFrZWF3YXlUaXA6XG4gICAgICAnUmVhbC1Xb3JsZCBIYWJpdDogSG92ZXIgb3IgcGVlayBhdCBzaG9wcGluZyBsaW5rc1x1MjAxNGNvZGVzIGxpa2UgP3JlZj0gb3IgP2FmZj0gbWVhbiB0aGUgcG9zdGVyIGVhcm5zIGEgY3V0IHdoZW4geW91IGJ1eS4nLFxuICB9LFxuICB7XG4gICAgc2hpZnQ6IDMsXG4gICAgdGl0bGU6ICdTaGlmdCAzOiBGdW5kZWQgSGVhbHRoIFdoaXRlcGFwZXJzICYgUG9kY2FzdHMnLFxuICAgIHN1YnRpdGxlOiAnU3BvbnNvciBSZWdpc3RyeSB1bmxvY2tlZCEgVW5tYXNrIGluZHVzdHJ5LWZ1bmRlZCBzdHVkaWVzIGFuZCBzdGVhbHRoIHBvZGNhc3QgYWRzLicsXG4gICAgYmVsdER1cmF0aW9uU2Vjb25kczogMjEsXG4gICAgdW5sb2NrZWRUb29sczogWyd0YWdfc2Nhbm5lcicsICd1cmxfaW5zcGVjdG9yJywgJ3Nwb25zb3JfcmVnaXN0cnknXSxcbiAgICB0YWtlYXdheVRpcDpcbiAgICAgICdSZWFsLVdvcmxkIEhhYml0OiBCZWZvcmUgdHJ1c3RpbmcgYSBcImJyZWFrdGhyb3VnaCBzdHVkeVwiIG9yIHBvZGNhc3QgcGx1ZywgY2hlY2sgdGhlIGZvb3Rub3RlIHRvIHNlZSB3aG8gZnVuZGVkIHRoZSByZXNlYXJjaC4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgaW5pdEF1ZGlvLCBpc011dGVkLCBwbGF5U2Z4LCB0b2dnbGVNdXRlLCB1bmxvY2tBbmRTdGFydEJnbSB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgV29ya3N0YXRpb25DYW52YXMgfSBmcm9tICcuL2NhbnZhcyc7XG5pbXBvcnQgeyBTSElGVF9DQVJEUywgVFVUT1JJQUxfQ0FSRFMgfSBmcm9tICcuL2RhdGEvY2FyZHMnO1xuaW1wb3J0IHsgQ09OQ0VQVFMsIFNISUZUUyB9IGZyb20gJy4vZGF0YS9jb25jZXB0cyc7XG5pbXBvcnQgdHlwZSB7XG4gIEF1ZGl0VG9vbElkLFxuICBDbHVlWm9uZSxcbiAgQ29uY2VwdElkLFxuICBHYW1lSGFuZGxlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTWVkaWFDYXJkLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG4gIFN0YW1wRmVlZGJhY2ssXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RBY2N1cmFjeTogMCxcbiAgaGlnaGVzdFNoaWZ0Q2xlYXJlZDogMCxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuY29uc3QgU0FWRV9LRVkgPSAnc3BvbnNvcl9zbGV1dGhfc2F2ZV92MSc7XG5cbmNsYXNzIFNwb25zb3JTbGV1dGhHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXNWaWV3OiBXb3Jrc3RhdGlvbkNhbnZhcztcblxuICAvLyBDb3JlIGdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDU7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWF4TGl2ZXMgPSA1O1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgc2hpZnQgPSAxO1xuICBwcml2YXRlIGNhcmRJbmRleCA9IDA7XG4gIHByaXZhdGUgY3VycmVudERlY2s6IE1lZGlhQ2FyZFtdID0gW107XG4gIHByaXZhdGUgY3VycmVudENhcmQ6IE1lZGlhQ2FyZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJlbHRQcm9ncmVzcyA9IDA7IC8vIDAuLjFcbiAgcHJpdmF0ZSBzY2FubmVkQ2x1ZUlkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGNvcnJlY3RDb3VudCA9IDA7XG4gIHByaXZhdGUgd3JvbmdDb3VudCA9IDA7XG4gIHByaXZhdGUgc2hpZnRDb3JyZWN0ID0gMDtcbiAgcHJpdmF0ZSBzaGlmdFRvdGFsID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVUb29sOiBBdWRpdFRvb2xJZCA9ICd0YWdfc2Nhbm5lcic7XG4gIHByaXZhdGUgdW5sb2NrZWRUb29sczogQXVkaXRUb29sSWRbXSA9IFsndGFnX3NjYW5uZXInXTtcblxuICAvLyBUdXRvcmlhbCAmIGVkdWNhdGlvbmFsIGNvbmNlcHQgbW9kYWxzXG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDsgLy8gMCA9IGludHJvIGNhcmQsIDEgPSBwcmFjdGljZSBhZCwgMiA9IHByYWN0aWNlIGluZGVwZW5kZW50XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0SWQ+KCk7XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdElkOiBDb25jZXB0SWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcblxuICAvLyBTdGFtcCB0b2FzdCAmIGNhcmQgdHJhbnNpdGlvbiBzdGF0ZVxuICBwcml2YXRlIGZlZWRiYWNrVGltZXIgPSAwO1xuICBwcml2YXRlIHJlc29sdmluZ0NhcmQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN0YWdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBY3Rpb25CYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENhcmRIb3N0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCZWx0RmlsbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQmVsdFN0YXR1cyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RhbXBPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNb2RhbE92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dG9yaWFsQmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTY29yZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RyZWFrITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTaGlmdEJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDcmVkaWJpbGl0eSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVG9vbFN0cmlwITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNdXRlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIaWdoU2NvcmVUYWchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEZsYWdCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEFwcHJvdmVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNjYW5BbGxCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmctY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5jYW52YXNWaWV3ID0gbmV3IFdvcmtzdGF0aW9uQ2FudmFzKGNhbnZhcyk7XG4gICAgdGhpcy5iaW5kRG9tKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5ib290c3RyYXAoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5lbEh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykhO1xuICAgIHRoaXMuZWxTdGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb252ZXlvci1zdGFnZScpITtcbiAgICB0aGlzLmVsQWN0aW9uQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FjdGlvbi1iYXInKSE7XG4gICAgdGhpcy5lbENhcmRIb3N0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtaG9zdCcpITtcbiAgICB0aGlzLmVsQmVsdEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmVsdC1wcm9ncmVzcy1maWxsJykhO1xuICAgIHRoaXMuZWxCZWx0U3RhdHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JlbHQtc3RhdHVzLWxhYmVsJykhO1xuICAgIHRoaXMuZWxTdGFtcE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhbXAtb3ZlcmxheScpITtcbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW92ZXJsYXknKSE7XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhbm5lcicpITtcbiAgICB0aGlzLmVsU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuZWxTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpITtcbiAgICB0aGlzLmVsU2hpZnRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZnQnKSE7XG4gICAgdGhpcy5lbENyZWRpYmlsaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jcmVkaWJpbGl0eScpITtcbiAgICB0aGlzLmVsVG9vbFN0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtc3RyaXAnKSE7XG4gICAgdGhpcy5lbE11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmVsSGlnaFNjb3JlVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpZ2hzY29yZScpITtcbiAgICB0aGlzLmVsRmxhZ0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmxhZy1hZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxBcHByb3ZlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hcHByb3ZlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbFNjYW5BbGxCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNjYW4tYWxsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICAgIGNvbnN0IHNraXBUdXRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtdHV0b3JpYWwnKSE7XG5cbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgc2tpcFR1dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydEdhbWUodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsTXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxGbGFnQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5kZWNpZGUodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQXBwcm92ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZGVjaWRlKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxTY2FuQWxsQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FuQWxsQ2x1ZXMoKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZShmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2NvbmNlcHRfbW9kYWwnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmRpc21pc3NNb2RhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdmJyB8fCBlLmtleSA9PT0gJ0YnIHx8IGUua2V5ID09PSAnQXJyb3dMZWZ0Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmRlY2lkZSh0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScgfHwgZS5rZXkgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmRlY2lkZShmYWxzZSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNjYW5BbGxDbHVlcygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbFNldHRsZWQoW2RvY3VtZW50LmZvbnRzLnJlYWR5LCBpbml0QXVkaW8oKSwgdGhpcy5oeWRyYXRlU2F2ZSgpXSk7XG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKGlzTXV0ZWQoKSk7XG4gICAgdGhpcy51cGRhdGVUaXRsZUhpZ2hTY29yZSgpO1xuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICAgICk7XG5cbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSB0aGlzLmxhc3RSYWZUaW1lKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdFJhZlRpbWUgPSBub3c7XG4gICAgICB0aGlzLnVwZGF0ZShkdCk7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgICAgICAgIC4uLnJhdyxcbiAgICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE51bWJlcihyYXcuaGlnaFNjb3JlKSA6IDAsXG4gICAgICAgICAgYmVzdEFjY3VyYWN5OiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RBY2N1cmFjeSkgPyBOdW1iZXIocmF3LmJlc3RBY2N1cmFjeSkgOiAwLFxuICAgICAgICAgIGhpZ2hlc3RTaGlmdENsZWFyZWQ6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaGVzdFNoaWZ0Q2xlYXJlZClcbiAgICAgICAgICAgID8gTnVtYmVyKHJhdy5oaWdoZXN0U2hpZnRDbGVhcmVkKVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKSA/IHJhdy5zZWVuQ29uY2VwdHMgOiBbXSxcbiAgICAgICAgICB0dXRvcmlhbENvbXBsZXRlZDogQm9vbGVhbihyYXcudHV0b3JpYWxDb21wbGV0ZWQpLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTYXZlU25hcHNob3QoKTogU2F2ZURhdGEge1xuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5jb3JyZWN0Q291bnQgKyB0aGlzLndyb25nQ291bnQ7XG4gICAgY29uc3QgYWNjID0gdG90YWwgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5jb3JyZWN0Q291bnQgLyB0b3RhbCkgKiAxMDApIDogMDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgYmVzdEFjY3VyYWN5OiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RBY2N1cmFjeSwgYWNjKSxcbiAgICAgIGhpZ2hlc3RTaGlmdENsZWFyZWQ6IHRoaXMuc2F2ZURhdGEuaGlnaGVzdFNoaWZ0Q2xlYXJlZCxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuZnJvbSh0aGlzLnNlZW5Db25jZXB0cyksXG4gICAgICB0dXRvcmlhbENvbXBsZXRlZDogdGhpcy5zYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5zYXZlRGF0YSA9IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5zYXZlRGF0YSkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5lbE11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcgTXV0ZWQnIDogJ1x1RDgzRFx1REQwQSBTb3VuZCc7XG4gICAgdGhpcy5lbE11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGl0bGVIaWdoU2NvcmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaGlnaFNjb3JlID4gMCkge1xuICAgICAgdGhpcy5lbEhpZ2hTY29yZVRhZy50ZXh0Q29udGVudCA9IGBCZXN0IEF1ZGl0IFNjb3JlOiAke3RoaXMuaGlnaFNjb3JlfSBwdHNgO1xuICAgICAgdGhpcy5lbEhpZ2hTY29yZVRhZy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbEhpZ2hTY29yZVRhZy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKHNraXBUdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IHRoaXMubWF4TGl2ZXM7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMud3JvbmdDb3VudCA9IDA7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuY2xlYXIoKTtcbiAgICB0aGlzLnJlc29sdmluZ0NhcmQgPSBmYWxzZTtcbiAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSAwO1xuICAgIHRoaXMuZWxTdGFtcE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFN0YWdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxBY3Rpb25CYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAoIXNraXBUdXRvcmlhbCkge1xuICAgICAgdGhpcy5zdGFydFR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCgxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0VHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndHV0b3JpYWwnO1xuICAgIHRoaXMuc2hpZnQgPSAwO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLnVubG9ja2VkVG9vbHMgPSBbJ3RhZ19zY2FubmVyJ107XG4gICAgdGhpcy5hY3RpdmVUb29sID0gJ3RhZ19zY2FubmVyJztcbiAgICB0aGlzLmN1cnJlbnREZWNrID0gWy4uLlRVVE9SSUFMX0NBUkRTXTtcbiAgICB0aGlzLmNhcmRJbmRleCA9IDA7XG4gICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICB0aGlzLnJlbmRlclRvb2xTdHJpcCgpO1xuICAgIHRoaXMubG9hZENhcmQodGhpcy5jdXJyZW50RGVja1swXSwgZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWxCYW5uZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHV0b3JpYWxCYW5uZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndHV0b3JpYWwnKSB7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZWxUdXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgdmVyYiA9IGlzQ29hcnNlID8gJ1RhcCcgOiAnSG92ZXIgb3IgY2xpY2snO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxCYW5uZXIuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0LXJvd1wiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYXVkaXRvcl9tYXNjb3QucG5nXCIgYWx0PVwiQXVkaXRvciBNZW50b3JcIiBjbGFzcz1cInR1dC1hdmF0YXJcIiAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0dXQtY29weVwiPlxuICAgICAgICAgICAgPHN0cm9uZz5UUkFJTklORyBTVEVQIDEgT0YgMiBcdTIwMTQgU1BPVCBBIFNURUFMVEggQUQ6PC9zdHJvbmc+XG4gICAgICAgICAgICAke3ZlcmJ9IHRoZSBnbG93aW5nIGdyZWVuIHNjYW5uZXIgem9uZXMgb24gdGhpcyBsaWZlc3R5bGUgYXJ0aWNsZSAob3IgcHJlc3MgPGVtPlNjYW4gQ2FyZDwvZW0+KSB0byB1bmNvdmVyIHRoZSBoaWRkZW4gc3BvbnNvciB0YWcsIHRoZW4gaGl0IDxzdHJvbmc+RkxBRyBTUE9OU09SRUQgQUQ8L3N0cm9uZz4hXG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ0dXQtc2tpcC1taW5pXCIgaWQ9XCJidG4tdHV0LXNraXAtaW5saW5lXCI+U2tpcCBUcmFpbmluZzwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxUdXRvcmlhbEJhbm5lci5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0dXQtcm93XCI+XG4gICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9hdWRpdG9yX21hc2NvdC5wbmdcIiBhbHQ9XCJBdWRpdG9yIE1lbnRvclwiIGNsYXNzPVwidHV0LWF2YXRhclwiIC8+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInR1dC1jb3B5XCI+XG4gICAgICAgICAgICA8c3Ryb25nPlRSQUlOSU5HIFNURVAgMiBPRiAyIFx1MjAxNCBQUk9URUNUIFJFQUwgSk9VUk5BTElTTTo8L3N0cm9uZz5cbiAgICAgICAgICAgIFNjYW4gdGhpcyBjb25zdW1lciBiYWNrcGFjayByZXBvcnQgdG8gdmVyaWZ5IGl0cyBpbmRlcGVuZGVudCBmdW5kaW5nLCB0aGVuIGhpdCA8c3Ryb25nPkFQUFJPVkUgSU5ERVBFTkRFTlQ8L3N0cm9uZz4gdG8gbGV0IHRydXN0d29ydGh5IHJlcG9ydGluZyBwYXNzIVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwidHV0LXNraXAtbWluaVwiIGlkPVwiYnRuLXR1dC1za2lwLWlubGluZVwiPlNraXAgVHJhaW5pbmc8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnN0IHNraXBJbmxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1za2lwLWlubGluZScpO1xuICAgIGlmIChza2lwSW5saW5lKSB7XG4gICAgICBza2lwSW5saW5lLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KDEpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFNoaWZ0KHNoaWZ0TnVtYmVyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBTSElGVFMuZmluZCgocykgPT4gcy5zaGlmdCA9PT0gc2hpZnROdW1iZXIpID8/IFNISUZUU1swXTtcbiAgICB0aGlzLnNoaWZ0ID0gY2ZnLnNoaWZ0O1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudW5sb2NrZWRUb29scyA9IFsuLi5jZmcudW5sb2NrZWRUb29sc107XG4gICAgdGhpcy5hY3RpdmVUb29sID0gY2ZnLnVubG9ja2VkVG9vbHNbY2ZnLnVubG9ja2VkVG9vbHMubGVuZ3RoIC0gMV07XG4gICAgdGhpcy5jdXJyZW50RGVjayA9IFNISUZUX0NBUkRTLmZpbHRlcigoYykgPT4gYy5zaGlmdCA9PT0gY2ZnLnNoaWZ0KTtcbiAgICB0aGlzLmNhcmRJbmRleCA9IDA7XG4gICAgdGhpcy5zaGlmdENvcnJlY3QgPSAwO1xuICAgIHRoaXMuc2hpZnRUb3RhbCA9IHRoaXMuY3VycmVudERlY2subGVuZ3RoO1xuICAgIHRoaXMuZWxUdXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVuZGVySHVkKCk7XG4gICAgdGhpcy5yZW5kZXJUb29sU3RyaXAoKTtcbiAgICB0aGlzLmxvYWRDYXJkKHRoaXMuY3VycmVudERlY2tbMF0sIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ2FyZChjYXJkOiBNZWRpYUNhcmQsIGFsbG93Q29uY2VwdE1vZGFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50Q2FyZCA9IGNhcmQ7XG4gICAgdGhpcy5iZWx0UHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc2Nhbm5lZENsdWVJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnJlc29sdmluZ0NhcmQgPSBmYWxzZTtcbiAgICB0aGlzLmVsU3RhbXBPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVuZGVyQ2FyZChjYXJkKTtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMudXBkYXRlQ29udmV5b3JWaXN1YWxzKCk7XG5cbiAgICAvLyBBdXRvbWF0aWNhbGx5IHRyaWdnZXIgcGxhaW4tbGFuZ3VhZ2UgZXhwbGFuYXRpb24gbW9kYWwgd2hlbiBhIG5ldyBhZCBjb25jZXB0IG9yIHRvb2wgYXBwZWFyc1xuICAgIGlmIChhbGxvd0NvbmNlcHRNb2RhbCAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNhcmQuY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGNhcmQuY29uY2VwdElkKTtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHRNb2RhbChjYXJkLmNvbmNlcHRJZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93Q29uY2VwdE1vZGFsKGNvbmNlcHRJZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgY29uY2VwdCA9IENPTkNFUFRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFjb25jZXB0KSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBjb25jZXB0SWQ7XG4gICAgdGhpcy5zY3JlZW4gPSAnY29uY2VwdF9tb2RhbCc7XG5cbiAgICBjb25zdCB0b29sSHRtbCA9IGNvbmNlcHQudW5sb2Nrc1Rvb2xcbiAgICAgID8gYDxkaXYgY2xhc3M9XCJtb2RhbC10b29sLXVubG9ja1wiPlxuICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRvb2wtdW5sb2NrLXBpbGxcIj5UT09MIFJFQURZPC9zcGFuPlxuICAgICAgICAgICA8ZGl2PjxzdHJvbmc+JHtjb25jZXB0LnVubG9ja3NUb29sLm5hbWV9Ojwvc3Ryb25nPiAke2NvbmNlcHQudW5sb2Nrc1Rvb2wuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgICA8L2Rpdj5gXG4gICAgICA6ICcnO1xuXG4gICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBjb25jZXB0LW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2F1ZGl0b3JfbWFzY290LnBuZ1wiIGFsdD1cIk1lbnRvclwiIGNsYXNzPVwibW9kYWwtbWFzY290XCIgLz5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhZGdlXCI+JHtjb25jZXB0LmJhZGdlfTwvZGl2PlxuICAgICAgICAgICAgPGgyPiR7Y29uY2VwdC50aXRsZX08L2gyPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1sZWFkXCI+JHtjb25jZXB0LnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1pbmZvLWJveFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbmZvLWxhYmVsXCI+SE9XIFRPIFNQT1QgSVQ8L2Rpdj5cbiAgICAgICAgICA8cD4ke2NvbmNlcHQuaG93VG9TcG90fTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1pbmZvLWJveCB0aXAtYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImluZm8tbGFiZWxcIj5SRUFMLVdPUkxEIEZBTUlMWSBUSVA8L2Rpdj5cbiAgICAgICAgICA8cD4ke2NvbmNlcHQucmVhbFdvcmxkVGlwfTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgICR7dG9vbEh0bWx9XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnkgbW9kYWwtY3RhXCIgaWQ9XCJidG4tbW9kYWwtY29udGludWVcIj5Hb3QgSXQgXHUyMDE0IFJlc3VtZSBBdWRpdDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RhbC1jb250aW51ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZGlzbWlzc01vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc01vZGFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2NvbmNlcHRfbW9kYWwnKSB7XG4gICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2FyZChjYXJkOiBNZWRpYUNhcmQpOiB2b2lkIHtcbiAgICBjb25zdCB1cmxDbHVlID0gY2FyZC5jbHVlcy5maW5kKChjKSA9PiBjLnNsb3QgPT09ICd1cmwnKTtcbiAgICBjb25zdCBiYWRnZUNsdWUgPSBjYXJkLmNsdWVzLmZpbmQoKGMpID0+IGMuc2xvdCA9PT0gJ2JhZGdlJyk7XG4gICAgY29uc3QgYm9keUNsdWUgPSBjYXJkLmNsdWVzLmZpbmQoKGMpID0+IGMuc2xvdCA9PT0gJ2JvZHknKTtcbiAgICBjb25zdCBmb290Q2x1ZSA9IGNhcmQuY2x1ZXMuZmluZCgoYykgPT4gYy5zbG90ID09PSAnZm9vdG5vdGUnKTtcblxuICAgIGNvbnN0IHJlbmRlckNsdWVDaGlwID0gKGNsdWU6IENsdWVab25lIHwgdW5kZWZpbmVkLCBleHRyYUNsYXNzID0gJycpID0+IHtcbiAgICAgIGlmICghY2x1ZSkgcmV0dXJuICcnO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJjbHVlLXpvbmUgJHtleHRyYUNsYXNzfVwiIGRhdGEtY2x1ZS1pZD1cIiR7Y2x1ZS5pZH1cIiBhcmlhLWxhYmVsPVwiU2NhbiAke2NsdWUubGFiZWx9XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjbHVlLXNjYW5uZXItZG90XCI+PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2x1ZS1sYWJlbFwiPiR7Y2x1ZS5sYWJlbH06PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2x1ZS10ZXh0XCI+JHtjbHVlLnN1cmZhY2VUZXh0fTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNsdWUtaGludFwiPlNDQU48L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9O1xuXG4gICAgY29uc3QgdXJsRGlzcGxheSA9IHVybENsdWVcbiAgICAgID8gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnJvd3Nlci11cmwgY2x1ZS16b25lIGNsdWUtdXJsXCIgZGF0YS1jbHVlLWlkPVwiJHt1cmxDbHVlLmlkfVwiPlxuICAgICAgICAgICA8c3BhbiBjbGFzcz1cInVybC1sb2NrXCI+XHVEODNEXHVERDEyPC9zcGFuPlxuICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNsdWUtdGV4dFwiPiR7Y2FyZC5kb21haW59JHtjYXJkLnVybFBhdGh9PC9zcGFuPlxuICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNsdWUtaGludFwiPklOU1BFQ1QgVVJMPC9zcGFuPlxuICAgICAgICAgPC9idXR0b24+YFxuICAgICAgOiBgPGRpdiBjbGFzcz1cImJyb3dzZXItdXJsIHN0YXRpYy11cmxcIj48c3BhbiBjbGFzcz1cInVybC1sb2NrXCI+XHVEODNEXHVERDEyPC9zcGFuPiBodHRwczovLyR7Y2FyZC5kb21haW59JHtjYXJkLnVybFBhdGh9PC9kaXY+YDtcblxuICAgIHRoaXMuZWxDYXJkSG9zdC5pbm5lckhUTUwgPSBgXG4gICAgICA8YXJ0aWNsZSBjbGFzcz1cImJyb3dzZXItY2FyZFwiIGlkPVwiYWN0aXZlLW1lZGlhLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJyb3dzZXItY2hyb21lXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJyb3dzZXItZG90c1wiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkb3QgcmVkXCI+PC9zcGFuPjxzcGFuIGNsYXNzPVwiZG90IGFtYmVyXCI+PC9zcGFuPjxzcGFuIGNsYXNzPVwiZG90IGdyZWVuXCI+PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7dXJsRGlzcGxheX1cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImZvcm1hdC1waWxsXCI+JHtjYXJkLmZvcm1hdExhYmVsfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJyb3dzZXItYm9keVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLW1ldGEtcm93XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHViLWJsb2NrXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicHViLW5hbWVcIj4ke2NhcmQucHVibGljYXRpb259PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInB1Yi1hdXRob3JcIj4ke2NhcmQuYXV0aG9yfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgJHtyZW5kZXJDbHVlQ2hpcChiYWRnZUNsdWUsICdjbHVlLWJhZGdlJyl9XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1jb250ZW50LWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXRodW1iLXdyYXBcIj5cbiAgICAgICAgICAgICAgPGltZyBzcmM9XCIke2NhcmQudGh1bWJuYWlsfVwiIGFsdD1cIiR7Y2FyZC5mb3JtYXRMYWJlbH1cIiBjbGFzcz1cImNhcmQtdGh1bWJcIiAvPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC10ZXh0LWNvbFwiPlxuICAgICAgICAgICAgICA8aDMgY2xhc3M9XCJjYXJkLWhlYWRsaW5lXCI+JHtjYXJkLmhlYWRsaW5lfTwvaDM+XG4gICAgICAgICAgICAgIDxwIGNsYXNzPVwiY2FyZC1zbmlwcGV0XCI+JHtjYXJkLnNuaXBwZXR9PC9wPlxuICAgICAgICAgICAgICAke3JlbmRlckNsdWVDaGlwKGJvZHlDbHVlLCAnY2x1ZS1ib2R5Jyl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWZvb3Rlci1yb3dcIj5cbiAgICAgICAgICAgICR7cmVuZGVyQ2x1ZUNoaXAoZm9vdENsdWUsICdjbHVlLWZvb3Rub3RlJyl9XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2Nhbi1jb3VudGVyXCIgaWQ9XCJjYXJkLXNjYW4tY291bnRlclwiPlxuICAgICAgICAgICAgICBDbHVlcyBTY2FubmVkOiAwIC8gJHtjYXJkLmNsdWVzLmxlbmd0aH1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvYXJ0aWNsZT5cbiAgICBgO1xuXG4gICAgLy8gV2lyZSBpbnRlcmFjdGl2ZSBzY2FubmVyIGhvdmVyIChkZXNrdG9wKSArIGNsaWNrL3RhcCAoYWxsIGRldmljZXMpXG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IHpvbmVzID0gdGhpcy5lbENhcmRIb3N0LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuY2x1ZS16b25lJyk7XG4gICAgem9uZXMuZm9yRWFjaCgoem9uZUVsKSA9PiB7XG4gICAgICBjb25zdCBjbHVlSWQgPSB6b25lRWwuZGF0YXNldC5jbHVlSWQ7XG4gICAgICBpZiAoIWNsdWVJZCkgcmV0dXJuO1xuXG4gICAgICBjb25zdCB0cmlnZ2VyU2NhbiA9ICgpID0+IHRoaXMuc2NhbkNsdWUoY2x1ZUlkLCB6b25lRWwpO1xuXG4gICAgICB6b25lRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0cmlnZ2VyU2NhbigpO1xuICAgICAgfSk7XG5cbiAgICAgIGlmICghaXNDb2Fyc2UpIHtcbiAgICAgICAgem9uZUVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsICgpID0+IHtcbiAgICAgICAgICB0cmlnZ2VyU2NhbigpO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2NhbkNsdWUoY2x1ZUlkOiBzdHJpbmcsIHpvbmVFbD86IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRDYXJkIHx8IHRoaXMucmVzb2x2aW5nQ2FyZCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnICYmIHRoaXMuc2NyZWVuICE9PSAndHV0b3JpYWwnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc2Nhbm5lZENsdWVJZHMuaGFzKGNsdWVJZCkpIHJldHVybjtcblxuICAgIGNvbnN0IGNsdWUgPSB0aGlzLmN1cnJlbnRDYXJkLmNsdWVzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNsdWVJZCk7XG4gICAgaWYgKCFjbHVlKSByZXR1cm47XG5cbiAgICB0aGlzLnNjYW5uZWRDbHVlSWRzLmFkZChjbHVlSWQpO1xuICAgIGNvbnN0IHRhcmdldEVsID1cbiAgICAgIHpvbmVFbCA/PyB0aGlzLmVsQ2FyZEhvc3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYC5jbHVlLXpvbmVbZGF0YS1jbHVlLWlkPVwiJHtjbHVlSWR9XCJdYCk7XG5cbiAgICBpZiAodGFyZ2V0RWwpIHtcbiAgICAgIHRhcmdldEVsLmNsYXNzTGlzdC5hZGQoJ3NjYW5uZWQnKTtcbiAgICAgIHRhcmdldEVsLmNsYXNzTGlzdC5hZGQoY2x1ZS5pc1N1c3BpY2lvdXMgPyAnY2x1ZS1zdXNwaWNpb3VzJyA6ICdjbHVlLWNsZWFuJyk7XG4gICAgICBjb25zdCB0ZXh0U3BhbiA9IHRhcmdldEVsLnF1ZXJ5U2VsZWN0b3IoJy5jbHVlLXRleHQnKTtcbiAgICAgIGNvbnN0IGhpbnRTcGFuID0gdGFyZ2V0RWwucXVlcnlTZWxlY3RvcignLmNsdWUtaGludCcpO1xuICAgICAgaWYgKHRleHRTcGFuKSB0ZXh0U3Bhbi50ZXh0Q29udGVudCA9IGNsdWUucmV2ZWFsZWRUZXh0O1xuICAgICAgaWYgKGhpbnRTcGFuKSBoaW50U3Bhbi50ZXh0Q29udGVudCA9IGNsdWUuaXNTdXNwaWNpb3VzID8gJ0FEIENMVUUhJyA6ICdDTEVBTic7XG5cbiAgICAgIGNvbnN0IHJlY3QgPSB0YXJnZXRFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHRoaXMuY2FudmFzVmlldy50cmlnZ2VyU2NhbldhdmUoXG4gICAgICAgIHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjUsXG4gICAgICAgIHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjUsXG4gICAgICAgIGNsdWUuaXNTdXNwaWNpb3VzID8gJyM0YWRlODAnIDogJyMzOGJkZjgnXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIEhpZ2hsaWdodCBlbnRpcmUgY2FyZCB3aXRoIG5lb24gZ3JlZW4gb3V0bGluZSB3aGVuIGFueSBzdXNwaWNpb3VzIGFkIGNsdWUgaXMgZm91bmRcbiAgICBjb25zdCBjYXJkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWN0aXZlLW1lZGlhLWNhcmQnKTtcbiAgICBpZiAoY2FyZEVsICYmIGNsdWUuaXNTdXNwaWNpb3VzKSB7XG4gICAgICBjYXJkRWwuY2xhc3NMaXN0LmFkZCgnYWQtc3BvdHRlZC1nbG93Jyk7XG4gICAgfVxuXG4gICAgY29uc3QgY291bnRlckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtc2Nhbi1jb3VudGVyJyk7XG4gICAgaWYgKGNvdW50ZXJFbCkge1xuICAgICAgY291bnRlckVsLnRleHRDb250ZW50ID0gYENsdWVzIFNjYW5uZWQ6ICR7dGhpcy5zY2FubmVkQ2x1ZUlkcy5zaXplfSAvICR7dGhpcy5jdXJyZW50Q2FyZC5jbHVlcy5sZW5ndGh9YDtcbiAgICB9XG5cbiAgICBwbGF5U2Z4KGNsdWUuaXNTdXNwaWNpb3VzID8gJ2NsdWUnIDogJ3NjYW4nLCAwLjkpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICB9XG5cbiAgcHVibGljIHNjYW5BbGxDbHVlcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudENhcmQgfHwgdGhpcy5yZXNvbHZpbmdDYXJkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgJiYgdGhpcy5zY3JlZW4gIT09ICd0dXRvcmlhbCcpIHJldHVybjtcbiAgICBsZXQgZm91bmRBbnkgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IGNsdWUgb2YgdGhpcy5jdXJyZW50Q2FyZC5jbHVlcykge1xuICAgICAgaWYgKCF0aGlzLnNjYW5uZWRDbHVlSWRzLmhhcyhjbHVlLmlkKSkge1xuICAgICAgICB0aGlzLnNjYW5DbHVlKGNsdWUuaWQpO1xuICAgICAgICBmb3VuZEFueSA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICghZm91bmRBbnkpIHtcbiAgICAgIHBsYXlTZngoJ3NjYW4nLCAwLjUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkZWNpZGUoZmxhZ0FzU3BvbnNvcmVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRDYXJkIHx8IHRoaXMucmVzb2x2aW5nQ2FyZCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnICYmIHRoaXMuc2NyZWVuICE9PSAndHV0b3JpYWwnKSByZXR1cm47XG5cbiAgICBjb25zdCBjYXJkID0gdGhpcy5jdXJyZW50Q2FyZDtcbiAgICAvLyBSZXZlYWwgYW55IHVuc2Nhbm5lZCBjbHVlcyBzbyB0aGUgcGxheWVyIHNlZXMgdGhlIGV2aWRlbmNlXG4gICAgZm9yIChjb25zdCBjbHVlIG9mIGNhcmQuY2x1ZXMpIHtcbiAgICAgIGlmICghdGhpcy5zY2FubmVkQ2x1ZUlkcy5oYXMoY2x1ZS5pZCkpIHtcbiAgICAgICAgdGhpcy5zY2FuQ2x1ZShjbHVlLmlkKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBpc0NvcnJlY3QgPSBmbGFnQXNTcG9uc29yZWQgPT09IGNhcmQuaXNTcG9uc29yZWQ7XG5cbiAgICAvLyBJbiB0dXRvcmlhbCwgZ2VudGx5IGd1aWRlIGlmIHRoZXkgcHJlc3MgdGhlIHdyb25nIGJ1dHRvbiB3aXRob3V0IGxvc2luZyBsaXZlc1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJyAmJiAhaXNDb3JyZWN0KSB7XG4gICAgICBwbGF5U2Z4KCdlcnJvcicpO1xuICAgICAgdGhpcy5zaG93U3RhbXBGZWVkYmFjayh7XG4gICAgICAgIGtpbmQ6ICdtaXN0YWtlJyxcbiAgICAgICAgc3RhbXBUZXh0OiAnVFJZIEFHQUlOJyxcbiAgICAgICAgdGl0bGU6IGNhcmQuaXNTcG9uc29yZWQgPyAnTG9vayBjbG9zZWx5IGF0IHRoZSBncmVlbiBjbHVlcyEnIDogJ05vIHNwb25zb3IgaGVyZSEnLFxuICAgICAgICBub3RlOiBjYXJkLmlzU3BvbnNvcmVkXG4gICAgICAgICAgPyAnVGhlIHNjYW5uZXIgdW5jb3ZlcmVkIGEgcGFpZCBzcG9uc29yIHRhZ1x1MjAxNGNsaWNrIEZMQUcgU1BPTlNPUkVEIEFEIHRvIGNhdGNoIGl0ISdcbiAgICAgICAgICA6ICdUaGlzIHJlcG9ydCBoYXMgaW5kZXBlbmRlbnQgZnVuZGluZyBhbmQgemVybyBicmFuZCBzcG9uc29yc1x1MjAxNGNsaWNrIEFQUFJPVkUgSU5ERVBFTkRFTlQhJyxcbiAgICAgICAgc291cmNlTm90ZTogY2FyZC5zb3VyY2VOb3RlLFxuICAgICAgICBwb2ludHNEZWx0YTogMCxcbiAgICAgIH0sIGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnJlc29sdmluZ0NhcmQgPSB0cnVlO1xuICAgIGNvbnN0IGNhcmRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhY3RpdmUtbWVkaWEtY2FyZCcpO1xuICAgIGNvbnN0IGN4ID0gd2luZG93LmlubmVyV2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjQ4O1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5jb3JyZWN0Q291bnQgKz0gMTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnNoaWZ0Q29ycmVjdCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuXG4gICAgICBjb25zdCBzcGVlZEJvbnVzID0gTWF0aC5yb3VuZCgoMSAtIHRoaXMuYmVsdFByb2dyZXNzKSAqIDYwKTtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4oMTAwLCAodGhpcy5zdHJlYWsgLSAxKSAqIDIwKTtcbiAgICAgIGNvbnN0IHBvaW50cyA9IHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnID8gNTAgOiAxMDAgKyBzcGVlZEJvbnVzICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcblxuICAgICAgaWYgKGNhcmQuaXNTcG9uc29yZWQpIHtcbiAgICAgICAgY2FyZEVsPy5jbGFzc0xpc3QuYWRkKCdhZC1zcG90dGVkLWdsb3cnLCAncm91dGUtYWQnKTtcbiAgICAgICAgcGxheVNmeCgnc3RhbXBfYWQnKTtcbiAgICAgICAgdGhpcy5jYW52YXNWaWV3LnNwYXduQnVyc3QoY3gsIGN5LCAnIzRhZGU4MCcsIDI2KTtcbiAgICAgICAgdGhpcy5zaG93U3RhbXBGZWVkYmFjayh7XG4gICAgICAgICAga2luZDogJ2FkX2ZsYWdnZWQnLFxuICAgICAgICAgIHN0YW1wVGV4dDogJ1ZFUklGSUVEIEZBQ1QtQ0hFQ0s6IEFEIEZMQUdHRUQnLFxuICAgICAgICAgIHRpdGxlOiBjYXJkLmZhY3RDaGVja1RpdGxlLFxuICAgICAgICAgIG5vdGU6IGNhcmQuZmFjdENoZWNrTm90ZSxcbiAgICAgICAgICBzb3VyY2VOb3RlOiBjYXJkLnNvdXJjZU5vdGUsXG4gICAgICAgICAgcG9pbnRzRGVsdGE6IHBvaW50cyxcbiAgICAgICAgfSwgdHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjYXJkRWw/LmNsYXNzTGlzdC5hZGQoJ3JvdXRlLWluZGVwZW5kZW50Jyk7XG4gICAgICAgIHBsYXlTZngoJ3N0YW1wX29rJyk7XG4gICAgICAgIHRoaXMuY2FudmFzVmlldy5zcGF3bkJ1cnN0KGN4LCBjeSwgJyMzOGJkZjgnLCAyMik7XG4gICAgICAgIHRoaXMuc2hvd1N0YW1wRmVlZGJhY2soe1xuICAgICAgICAgIGtpbmQ6ICdpbmRlcGVuZGVudF9hcHByb3ZlZCcsXG4gICAgICAgICAgc3RhbXBUZXh0OiAnSU5ERVBFTkRFTlQgVkVSSUZJRUQnLFxuICAgICAgICAgIHRpdGxlOiBjYXJkLmZhY3RDaGVja1RpdGxlLFxuICAgICAgICAgIG5vdGU6IGNhcmQuZmFjdENoZWNrTm90ZSxcbiAgICAgICAgICBzb3VyY2VOb3RlOiBjYXJkLnNvdXJjZU5vdGUsXG4gICAgICAgICAgcG9pbnRzRGVsdGE6IHBvaW50cyxcbiAgICAgICAgfSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53cm9uZ0NvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgY2FyZEVsPy5jbGFzc0xpc3QuYWRkKCdjYXJkLXNoYWtlJyk7XG4gICAgICBwbGF5U2Z4KCdlcnJvcicpO1xuICAgICAgdGhpcy5jYW52YXNWaWV3LnNwYXduQnVyc3QoY3gsIGN5LCAnI2VmNDQ0NCcsIDE4KTtcbiAgICAgIHRoaXMuc2hvd1N0YW1wRmVlZGJhY2soe1xuICAgICAgICBraW5kOiAnbWlzdGFrZScsXG4gICAgICAgIHN0YW1wVGV4dDogY2FyZC5pc1Nwb25zb3JlZCA/ICdTVEVBTFRIIEFEIFNMSVBQRUQhJyA6ICdXUk9ORyBGTEFHIScsXG4gICAgICAgIHRpdGxlOiBjYXJkLmlzU3BvbnNvcmVkXG4gICAgICAgICAgPyAnT29wc1x1MjAxNHRoYXQgd2FzIGEgZGlzZ3Vpc2VkIGFkISdcbiAgICAgICAgICA6ICdPb3BzXHUyMDE0dGhhdCB3YXMgaW5kZXBlbmRlbnQgam91cm5hbGlzbSEnLFxuICAgICAgICBub3RlOiBjYXJkLmZhY3RDaGVja05vdGUsXG4gICAgICAgIHNvdXJjZU5vdGU6IGNhcmQuc291cmNlTm90ZSxcbiAgICAgICAgcG9pbnRzRGVsdGE6IDAsXG4gICAgICB9LCB0cnVlKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzMwLCA0MCwgMzBdKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdhdGVUaW1lb3V0KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdXJyZW50Q2FyZCB8fCB0aGlzLnJlc29sdmluZ0NhcmQpIHJldHVybjtcbiAgICBjb25zdCBjYXJkID0gdGhpcy5jdXJyZW50Q2FyZDtcbiAgICB0aGlzLnJlc29sdmluZ0NhcmQgPSB0cnVlO1xuICAgIHRoaXMud3JvbmdDb3VudCArPSAxO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHBsYXlTZngoJ2Vycm9yJyk7XG4gICAgdGhpcy5jYW52YXNWaWV3LnNwYXduQnVyc3Qod2luZG93LmlubmVyV2lkdGggKiAwLjg1LCB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjUsICcjZjU5ZTBiJywgMTgpO1xuXG4gICAgdGhpcy5zaG93U3RhbXBGZWVkYmFjayh7XG4gICAgICBraW5kOiAnbWlzc2VkX2dhdGUnLFxuICAgICAgc3RhbXBUZXh0OiAnUEFTU0VEIEFVRElUIEdBVEUhJyxcbiAgICAgIHRpdGxlOiBjYXJkLmlzU3BvbnNvcmVkXG4gICAgICAgID8gJ0Egc3RlYWx0aCBhZCByZWFjaGVkIHJlYWRlcnMgdW5hdWRpdGVkISdcbiAgICAgICAgOiAnVGltZSByYW4gb3V0IGJlZm9yZSBhcHByb3ZhbCEnLFxuICAgICAgbm90ZTogY2FyZC5mYWN0Q2hlY2tOb3RlLFxuICAgICAgc291cmNlTm90ZTogY2FyZC5zb3VyY2VOb3RlLFxuICAgICAgcG9pbnRzRGVsdGE6IDAsXG4gICAgfSwgdHJ1ZSk7XG5cbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dTdGFtcEZlZWRiYWNrKGZiOiBTdGFtcEZlZWRiYWNrLCBhZHZhbmNlQWZ0ZXI6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBraW5kQ2xhc3MgPVxuICAgICAgZmIua2luZCA9PT0gJ2FkX2ZsYWdnZWQnXG4gICAgICAgID8gJ3N0YW1wLWdyZWVuJ1xuICAgICAgICA6IGZiLmtpbmQgPT09ICdpbmRlcGVuZGVudF9hcHByb3ZlZCdcbiAgICAgICAgICA/ICdzdGFtcC1ibHVlJ1xuICAgICAgICAgIDogJ3N0YW1wLXJlZCc7XG5cbiAgICBjb25zdCBwb2ludHNIdG1sID1cbiAgICAgIGZiLnBvaW50c0RlbHRhID4gMCA/IGA8c3BhbiBjbGFzcz1cInN0YW1wLXBvaW50c1wiPiske2ZiLnBvaW50c0RlbHRhfSBwdHM8L3NwYW4+YCA6ICcnO1xuXG4gICAgdGhpcy5lbFN0YW1wT3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhbXAtY2FyZCAke2tpbmRDbGFzc31cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YW1wLWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhbXAtc2VhbFwiPiR7ZmIuc3RhbXBUZXh0fTwvc3Bhbj5cbiAgICAgICAgICAke3BvaW50c0h0bWx9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhbXAtdGl0bGVcIj4ke2ZiLnRpdGxlfTwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cInN0YW1wLW5vdGVcIj4ke2ZiLm5vdGV9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhbXAtc291cmNlXCI+JHtmYi5zb3VyY2VOb3RlfTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmVsU3RhZ2UuY2xhc3NMaXN0LmFkZCgnc3RhZ2UtaGlkZGVuJyk7XG4gICAgdGhpcy5lbFN0YW1wT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IGFkdmFuY2VBZnRlciA/IDEuODUgOiAxLjQ7XG4gICAgaWYgKCFhZHZhbmNlQWZ0ZXIpIHtcbiAgICAgIC8vIFR1dG9yaWFsIGdlbnRsZSB0cnktYWdhaW46IHJlc3RvcmUgdGhlIGNhcmQgYWZ0ZXIgc2hvd2luZyBoaW50XG4gICAgICB0aGlzLnJlc29sdmluZ0NhcmQgPSB0cnVlO1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gLTEuNDsgLy8gbmVnYXRpdmUgc2VudGluZWwgPSByZXN0b3JlIGNhcmQgd2l0aG91dCBhZHZhbmNpbmdcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VBZnRlckZlZWRiYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZWxTdGFtcE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFN0YWdlLmNsYXNzTGlzdC5yZW1vdmUoJ3N0YWdlLWhpZGRlbicpO1xuICAgIHRoaXMucmVzb2x2aW5nQ2FyZCA9IGZhbHNlO1xuXG4gICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgdGhpcy5zaG93R2FtZU92ZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCB0aGlzLmN1cnJlbnREZWNrLmxlbmd0aCkge1xuICAgICAgICB0aGlzLmNhcmRJbmRleCA9IHRoaXMudHV0b3JpYWxTdGVwO1xuICAgICAgICB0aGlzLmxvYWRDYXJkKHRoaXMuY3VycmVudERlY2tbdGhpcy50dXRvcmlhbFN0ZXBdLCBmYWxzZSk7XG4gICAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxCYW5uZXIoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgICBwbGF5U2Z4KCdzaGlmdF9jbGVhcicpO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoMSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5jYXJkSW5kZXggKz0gMTtcbiAgICBpZiAodGhpcy5jYXJkSW5kZXggPCB0aGlzLmN1cnJlbnREZWNrLmxlbmd0aCkge1xuICAgICAgdGhpcy5sb2FkQ2FyZCh0aGlzLmN1cnJlbnREZWNrW3RoaXMuY2FyZEluZGV4XSwgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMub25TaGlmdENsZWFyZWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uU2hpZnRDbGVhcmVkKCk6IHZvaWQge1xuICAgIHBsYXlTZngoJ3NoaWZ0X2NsZWFyJyk7XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoZXN0U2hpZnRDbGVhcmVkID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoZXN0U2hpZnRDbGVhcmVkLCB0aGlzLnNoaWZ0KTtcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuXG4gICAgY29uc3QgY2ZnID0gU0hJRlRTLmZpbmQoKHMpID0+IHMuc2hpZnQgPT09IHRoaXMuc2hpZnQpID8/IFNISUZUU1swXTtcbiAgICBjb25zdCBoYXNOZXh0ID0gdGhpcy5zaGlmdCA8IFNISUZUUy5sZW5ndGg7XG4gICAgdGhpcy5zY3JlZW4gPSBoYXNOZXh0ID8gJ3NoaWZ0X2NvbXBsZXRlJyA6ICd2aWN0b3J5JztcblxuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5jb3JyZWN0Q291bnQgKyB0aGlzLndyb25nQ291bnQ7XG4gICAgY29uc3QgYWNjID0gdG90YWwgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5jb3JyZWN0Q291bnQgLyB0b3RhbCkgKiAxMDApIDogMTAwO1xuXG4gICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBzdW1tYXJ5LW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2F1ZGl0b3JfbWFzY290LnBuZ1wiIGFsdD1cIkF1ZGl0b3IgTWFzY290XCIgY2xhc3M9XCJtb2RhbC1tYXNjb3RcIiAvPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj4ke2hhc05leHQgPyBgU0hJRlQgJHt0aGlzLnNoaWZ0fSBDT01QTEVURWAgOiAnQUxMIFNISUZUUyBDTEVBUkVEISd9PC9kaXY+XG4gICAgICAgICAgICA8aDI+JHtoYXNOZXh0ID8gJ0dyZWF0IEF1ZGl0IFdvcmshJyA6ICdDZXJ0aWZpZWQgU3BvbnNvciBTbGV1dGghJ308L2gyPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdHNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1waWxsXCI+PHNwYW4+U2NvcmU8L3NwYW4+PHN0cm9uZz4ke3RoaXMuc2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuPkFjY3VyYWN5PC9zcGFuPjxzdHJvbmc+JHthY2N9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGxcIj48c3Bhbj5CZXN0IFN0cmVhazwvc3Bhbj48c3Ryb25nPiR7dGhpcy5iZXN0U3RyZWFrfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGxcIj48c3Bhbj5DcmVkaWJpbGl0eTwvc3Bhbj48c3Ryb25nPiR7dGhpcy5saXZlc30vJHt0aGlzLm1heExpdmVzfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWluZm8tYm94IHRpcC1ib3hcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5mby1sYWJlbFwiPkZBTUlMWSBNRURJQSBMSVRFUkFDWSBUQUtFQVdBWTwvZGl2PlxuICAgICAgICAgIDxwPiR7Y2ZnLnRha2Vhd2F5VGlwfTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIGhhc05leHRcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeSBtb2RhbC1jdGFcIiBpZD1cImJ0bi1uZXh0LXNoaWZ0XCI+U3RhcnQgU2hpZnQgJHt0aGlzLnNoaWZ0ICsgMX08L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnkgbW9kYWwtY3RhXCIgaWQ9XCJidG4tcGxheS1hZ2FpblwiPlBsYXkgQWdhaW48L2J1dHRvbj5gXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1zaGlmdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQodGhpcy5zaGlmdCArIDEpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSh0cnVlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0dhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5jb3JyZWN0Q291bnQgKyB0aGlzLndyb25nQ291bnQ7XG4gICAgY29uc3QgYWNjID0gdG90YWwgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5jb3JyZWN0Q291bnQgLyB0b3RhbCkgKiAxMDApIDogMDtcblxuICAgIHRoaXMuZWxNb2RhbE92ZXJsYXkuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgc3VtbWFyeS1tb2RhbCBnYW1lb3Zlci1tb2RhbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9hdWRpdG9yX21hc2NvdC5wbmdcIiBhbHQ9XCJBdWRpdG9yIE1hc2NvdFwiIGNsYXNzPVwibW9kYWwtbWFzY290XCIgLz5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhZGdlIGJhZGdlLWRhbmdlclwiPkNSRURJQklMSVRZIERFUExFVEVEPC9kaXY+XG4gICAgICAgICAgICA8aDI+TmV3c3Jvb20gQXVkaXQgUGF1c2VkPC9oMj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwibW9kYWwtbGVhZFwiPlxuICAgICAgICAgIFRvbyBtYW55IHN0ZWFsdGggYWRzIHNsaXBwZWQgcGFzdCB0aGUgZ2F0ZSBvciBpbmRlcGVuZGVudCBzdG9yaWVzIHdlcmUgZmxhZ2dlZC4gUmVtZW1iZXIgdG8gc2NhbiBVUkxzLCBtaWNyby10YWdzLCBhbmQgZnVuZGluZyBmb290bm90ZXMgYmVmb3JlIGRlY2lkaW5nIVxuICAgICAgICA8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuPkZpbmFsIFNjb3JlPC9zcGFuPjxzdHJvbmc+JHt0aGlzLnNjb3JlfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGxcIj48c3Bhbj5IaWdoIFNjb3JlPC9zcGFuPjxzdHJvbmc+JHt0aGlzLmhpZ2hTY29yZX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1waWxsXCI+PHNwYW4+QWNjdXJhY3k8L3NwYW4+PHN0cm9uZz4ke2FjY30lPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuPkJlc3QgU3RyZWFrPC9zcGFuPjxzdHJvbmc+JHt0aGlzLmJlc3RTdHJlYWt9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5IG1vZGFsLWN0YVwiIGlkPVwiYnRuLXJldHJ5LXNoaWZ0XCI+UmV0cnkgQXVkaXQ8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5lbE1vZGFsT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmV0cnktc2hpZnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydEdhbWUodHJ1ZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsU2NvcmUudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNjb3JlfWA7XG4gICAgdGhpcy5lbFN0cmVhay50ZXh0Q29udGVudCA9IGAke3RoaXMuc3RyZWFrfXhgO1xuICAgIHRoaXMuZWxTaGlmdEJhZGdlLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnXG4gICAgICAgID8gYFRSQUlOSU5HICgke3RoaXMuY2FyZEluZGV4ICsgMX0vJHt0aGlzLmN1cnJlbnREZWNrLmxlbmd0aH0pYFxuICAgICAgICA6IGBTSElGVCAke3RoaXMuc2hpZnR9IFx1MjAyMiAke01hdGgubWluKHRoaXMuY2FyZEluZGV4ICsgMSwgdGhpcy5jdXJyZW50RGVjay5sZW5ndGgpfS8ke3RoaXMuY3VycmVudERlY2subGVuZ3RofWA7XG5cbiAgICAvLyBDcmVkaWJpbGl0eSBzaGllbGRzXG4gICAgbGV0IHNoaWVsZHMgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubWF4TGl2ZXM7IGkrKykge1xuICAgICAgc2hpZWxkcyArPSBgPHNwYW4gY2xhc3M9XCJjcmVkLXBpcCAke2kgPCB0aGlzLmxpdmVzID8gJ2FjdGl2ZScgOiAnbG9zdCd9XCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PC9zcGFuPmA7XG4gICAgfVxuICAgIHRoaXMuZWxDcmVkaWJpbGl0eS5pbm5lckhUTUwgPSBzaGllbGRzO1xuICAgIHRoaXMuZWxDcmVkaWJpbGl0eS5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgQ3JlZGliaWxpdHkgJHt0aGlzLmxpdmVzfSBvZiAke3RoaXMubWF4TGl2ZXN9YCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvb2xTdHJpcCgpOiB2b2lkIHtcbiAgICBjb25zdCB0b29sczogeyBpZDogQXVkaXRUb29sSWQ7IGxhYmVsOiBzdHJpbmc7IGljb246IHN0cmluZyB9W10gPSBbXG4gICAgICB7IGlkOiAndGFnX3NjYW5uZXInLCBsYWJlbDogJ1RhZyBTY2FubmVyJywgaWNvbjogJ1x1RDgzRFx1REQwRCcgfSxcbiAgICAgIHsgaWQ6ICd1cmxfaW5zcGVjdG9yJywgbGFiZWw6ICdVUkwgSW5zcGVjdG9yJywgaWNvbjogJ1x1RDgzRFx1REQxNycgfSxcbiAgICAgIHsgaWQ6ICdzcG9uc29yX3JlZ2lzdHJ5JywgbGFiZWw6ICdTcG9uc29yIFJlZ2lzdHJ5JywgaWNvbjogJ1x1RDgzRFx1RENDQicgfSxcbiAgICBdO1xuICAgIHRoaXMuZWxUb29sU3RyaXAuaW5uZXJIVE1MID0gdG9vbHNcbiAgICAgIC5tYXAoKHQpID0+IHtcbiAgICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnVubG9ja2VkVG9vbHMuaW5jbHVkZXModC5pZCk7XG4gICAgICAgIHJldHVybiBgPHNwYW4gY2xhc3M9XCJ0b29sLWNoaXAgJHt1bmxvY2tlZCA/ICd1bmxvY2tlZCcgOiAnbG9ja2VkJ31cIj4ke3QuaWNvbn0gJHt0LmxhYmVsfSR7dW5sb2NrZWQgPyAnJyA6ICcgKExvY2tlZCknfTwvc3Bhbj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29udmV5b3JWaXN1YWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCh0aGlzLmJlbHRQcm9ncmVzcyAqIDEwMCkpKTtcbiAgICB0aGlzLmVsQmVsdEZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG5cbiAgICBpZiAodGhpcy5iZWx0UHJvZ3Jlc3MgPiAwLjcyKSB7XG4gICAgICB0aGlzLmVsQmVsdEZpbGwuY2xhc3NOYW1lID0gJ2JlbHQtZmlsbCBkYW5nZXInO1xuICAgICAgdGhpcy5lbEJlbHRTdGF0dXMudGV4dENvbnRlbnQgPSAnXHUyNkEwIEFQUFJPQUNISU5HIFBVQkxJQ0FUSU9OIEdBVEUhJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuYmVsdFByb2dyZXNzID4gMC40NSkge1xuICAgICAgdGhpcy5lbEJlbHRGaWxsLmNsYXNzTmFtZSA9ICdiZWx0LWZpbGwgd2Fybic7XG4gICAgICB0aGlzLmVsQmVsdFN0YXR1cy50ZXh0Q29udGVudCA9ICdTQ0FOTklORyBPTiBDT05WRVlPUi4uLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxCZWx0RmlsbC5jbGFzc05hbWUgPSAnYmVsdC1maWxsIHNhZmUnO1xuICAgICAgdGhpcy5lbEJlbHRTdGF0dXMudGV4dENvbnRlbnQgPVxuICAgICAgICB0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJ1xuICAgICAgICAgID8gJ1RSQUlOSU5HIEJFTFQgKE5PIFRJTUUgTElNSVQpJ1xuICAgICAgICAgIDogJ0lOQ09NSU5HIEZFRUQgSVRFTSBcdTIxOTIgQVVESVQgR0FURSc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYmVsdE1vdmluZyA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucmVzb2x2aW5nQ2FyZCAmJiAhdGhpcy5pc1BhdXNlZDtcbiAgICB0aGlzLmNhbnZhc1ZpZXcuc2V0TW90aW9uU3RhdGUoYmVsdE1vdmluZyA/IDU4IDogMTYsIHRoaXMuYmVsdFByb2dyZXNzLCB0aGlzLmlzUGF1c2VkKTtcbiAgICB0aGlzLmNhbnZhc1ZpZXcuc3RlcChkdCk7XG5cbiAgICBpZiAodGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMucmVzb2x2aW5nQ2FyZCAmJiB0aGlzLmZlZWRiYWNrVGltZXIgIT09IDApIHtcbiAgICAgIGlmICh0aGlzLmZlZWRiYWNrVGltZXIgPiAwKSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMDtcbiAgICAgICAgICB0aGlzLmFkdmFuY2VBZnRlckZlZWRiYWNrKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUaW1lciArPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA+PSAwKSB7XG4gICAgICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMDtcbiAgICAgICAgICB0aGlzLmVsU3RhbXBPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMuZWxTdGFnZS5jbGFzc0xpc3QucmVtb3ZlKCdzdGFnZS1oaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLnJlc29sdmluZ0NhcmQgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuY3VycmVudENhcmQgJiYgIXRoaXMucmVzb2x2aW5nQ2FyZCkge1xuICAgICAgY29uc3QgY2ZnID0gU0hJRlRTLmZpbmQoKHMpID0+IHMuc2hpZnQgPT09IHRoaXMuc2hpZnQpID8/IFNISUZUU1swXTtcbiAgICAgIHRoaXMuYmVsdFByb2dyZXNzICs9IGR0IC8gY2ZnLmJlbHREdXJhdGlvblNlY29uZHM7XG4gICAgICB0aGlzLnVwZGF0ZUNvbnZleW9yVmlzdWFscygpO1xuICAgICAgaWYgKHRoaXMuYmVsdFByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5iZWx0UHJvZ3Jlc3MgPSAxO1xuICAgICAgICB0aGlzLmhhbmRsZUdhdGVUaW1lb3V0KCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBtYXBwZWRTY3JlZW4gPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5J1xuICAgICAgICA/ICdnYW1lb3ZlcidcbiAgICAgICAgOiB0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2NvbmNlcHRfbW9kYWwnIHx8IHRoaXMuc2NyZWVuID09PSAnc2hpZnRfY29tcGxldGUnXG4gICAgICAgICAgPyAncGxheWluZydcbiAgICAgICAgICA6IHRoaXMuc2NyZWVuO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogbWFwcGVkU2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IHRoaXMuaGlnaFNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBtYXhMaXZlczogdGhpcy5tYXhMaXZlcyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBzaGlmdDogdGhpcy5zaGlmdCxcbiAgICAgIGNhcmRJbmRleDogdGhpcy5jYXJkSW5kZXgsXG4gICAgICB0b3RhbENhcmRzSW5TaGlmdDogdGhpcy5jdXJyZW50RGVjay5sZW5ndGgsXG4gICAgICBiZWx0UHJvZ3Jlc3M6IE1hdGgucm91bmQodGhpcy5iZWx0UHJvZ3Jlc3MgKiAxMDAwKSAvIDEwMDAsXG4gICAgICBjdXJyZW50Q2FyZElkOiB0aGlzLmN1cnJlbnRDYXJkPy5pZCA/PyBudWxsLFxuICAgICAgc2Nhbm5lZENsdWVJZHM6IEFycmF5LmZyb20odGhpcy5zY2FubmVkQ2x1ZUlkcyksXG4gICAgICBjb3JyZWN0Q291bnQ6IHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgd3JvbmdDb3VudDogdGhpcy53cm9uZ0NvdW50LFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByb2xlOiAnQ29uc3VtZXItTWVkaWEgQXVkaXRvcicsXG4gICAgICAgIGFjdGl2ZVRvb2w6IHRoaXMuYWN0aXZlVG9vbCxcbiAgICAgICAgdW5sb2NrZWRUb29sczogWy4uLnRoaXMudW5sb2NrZWRUb29sc10sXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnVwZGF0ZShkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5pc1BhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLmlzUGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKHNraXBUdXRvcmlhbCA9IGZhbHNlKSB7XG4gICAgICAgIHNlbGYuc3RhcnRHYW1lKHNraXBUdXRvcmlhbCk7XG4gICAgICB9LFxuICAgICAgc2NhbkFsbENsdWVzKCkge1xuICAgICAgICBzZWxmLnNjYW5BbGxDbHVlcygpO1xuICAgICAgfSxcbiAgICAgIGRlY2lkZShmbGFnQXNTcG9uc29yZWQ6IGJvb2xlYW4pIHtcbiAgICAgICAgc2VsZi5kZWNpZGUoZmxhZ0FzU3BvbnNvcmVkKTtcbiAgICAgIH0sXG4gICAgICBkaXNtaXNzTW9kYWwoKSB7XG4gICAgICAgIHNlbGYuZGlzbWlzc01vZGFsKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxubmV3IFNwb25zb3JTbGV1dGhHYW1lKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FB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
