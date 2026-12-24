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

  // src/audio/SoundController.ts
  var SoundController = class {
    audio;
    loaded = false;
    unlocked = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "duty_outcome_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/bgm_treaty.mp3",
          card: "assets/audio/sfx_card.wav",
          lens: "assets/audio/sfx_lens.wav",
          seal: "assets/audio/sfx_seal.wav",
          chime: "assets/audio/sfx_chime.wav",
          agree: "assets/audio/sfx_agree.wav",
          clash: "assets/audio/sfx_clash.wav",
          unlock: "assets/audio/sfx_unlock.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        void this.audio.unlock();
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
      }
    }
    play(key, rate = 1) {
      if (!this.unlocked) return;
      this.audio.playSfx(key, { rate, jitter: 0.03 });
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.unlockAndStartBgm();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/canvas/TableBackdrop.ts
  var FRAMEWORK_COLORS = {
    utilitarian: "rgba(26, 122, 86, 0.36)",
    kantian: "rgba(34, 78, 152, 0.36)",
    virtue: "rgba(186, 98, 38, 0.36)"
  };
  var TableBackdrop = class {
    canvas;
    ctx;
    bgImg;
    bgLoaded = false;
    width = 1280;
    height = 720;
    dpr = 1;
    elapsed = 0;
    motes = [];
    ripples = [];
    activeLenses = {
      utilitarian: false,
      kantian: false,
      virtue: false
    };
    onResizeBound;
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
      this.bgImg.src = "assets/backgrounds/treaty_table.png";
      this.initMotes();
      this.resize();
      this.onResizeBound = () => this.resize();
      window.addEventListener("resize", this.onResizeBound);
    }
    initMotes() {
      this.motes = [];
      for (let i = 0; i < 28; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.2 + Math.random() * 2.4,
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -4e-3 - Math.random() * 8e-3,
          alpha: 0.14 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 720;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    setActiveLenses(lenses) {
      this.activeLenses = { ...lenses };
    }
    triggerLensPulse(lens) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 24,
        maxRadius: Math.max(this.width, this.height) * 0.55,
        color: FRAMEWORK_COLORS[lens],
        alpha: 0.65
      });
    }
    triggerSealBurst() {
      const cx = this.width * 0.5;
      const cy = this.height * 0.52;
      this.ripples.push(
        {
          x: cx,
          y: cy,
          radius: 16,
          maxRadius: Math.max(this.width, this.height) * 0.48,
          color: "rgba(155, 35, 42, 0.45)",
          alpha: 0.85
        },
        {
          x: cx,
          y: cy,
          radius: 8,
          maxRadius: Math.max(this.width, this.height) * 0.34,
          color: "rgba(196, 154, 68, 0.5)",
          alpha: 0.9
        }
      );
    }
    update(dt) {
      const clamped = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += clamped;
      for (const m of this.motes) {
        m.x += m.vx * clamped;
        m.y += m.vy * clamped;
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
        if (m.x < -0.02) m.x = 1.02;
        if (m.x > 1.02) m.x = -0.02;
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.radius += (rp.maxRadius - rp.radius) * Math.min(1, clamped * 3.6) + 90 * clamped;
        rp.alpha -= clamped * 1.1;
        if (rp.alpha <= 0.01 || rp.radius >= rp.maxRadius) {
          this.ripples.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = "#f3eee4";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
        const iw = this.bgImg.naturalWidth;
        const ih = this.bgImg.naturalHeight;
        const scale = Math.max(this.width / iw, this.height / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      }
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const maxR = Math.hypot(cx, cy);
      const vig = ctx.createRadialGradient(cx, cy, maxR * 0.25, cx, cy, maxR);
      vig.addColorStop(0, "rgba(252, 249, 242, 0.14)");
      vig.addColorStop(1, "rgba(26, 36, 52, 0.22)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.save();
      ctx.translate(cx, cy);
      const ringR = Math.min(this.width, this.height) * 0.34;
      ctx.rotate(this.elapsed * 0.035);
      ctx.strokeStyle = "rgba(176, 138, 66, 0.16)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-this.elapsed * 0.06);
      ctx.setLineDash([3, 9]);
      ctx.strokeStyle = "rgba(42, 62, 86, 0.13)";
      ctx.beginPath();
      ctx.arc(0, 0, ringR * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      const activeList = ["utilitarian", "kantian", "virtue"].filter(
        (k) => this.activeLenses[k]
      );
      if (activeList.length > 0) {
        activeList.forEach((lens, idx) => {
          const frac = (idx + 1) / (activeList.length + 1);
          const gx = this.width * frac;
          const gy = this.height * 0.18;
          const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.min(this.width, this.height) * 0.38);
          g.addColorStop(0, FRAMEWORK_COLORS[lens]);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, this.width, this.height);
        });
      }
      for (const rp of this.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const m of this.motes) {
        const shimmer = 0.6 + 0.4 * Math.sin(this.elapsed * 1.4 + m.phase);
        ctx.fillStyle = `rgba(196, 160, 88, ${(m.alpha * shimmer).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    dispose() {
      window.removeEventListener("resize", this.onResizeBound);
    }
  };

  // src/data/dilemmas.ts
  var TUTORIAL_DILEMMAS = [
    {
      id: "tut_1_utilitarian",
      index: 0,
      isTutorial: true,
      tutorialStep: 1,
      tutorialLensFocus: "utilitarian",
      category: "tech",
      categoryLabel: "Tutorial 1 \xB7 Utilitarian Lens",
      title: "The Rainy Crosswalk",
      subtitle: "Autonomous-Car Routing & Net Well-Being",
      briefing: "A self-driving city shuttle loses traction on a rain-slicked hill. Straight ahead, 4 students are stepping into a crosswalk. Swerving onto the empty shoulder will dent the shuttle and bruise its 1 strapped-in passenger, but spare the crosswalk.",
      stakeholders: ["4 Crosswalk Pedestrians", "1 Shuttle Passenger", "City Transit Engineers"],
      newConcepts: ["utilitarianism", "autonomous_routing"],
      frameworkAgreement: "agree",
      agreementSummary: "All three frameworks point toward swerving to the safe shoulder\u2014preventing severe harm to 4 people at the cost of a minor bruise.",
      options: [
        {
          id: "swerve_shoulder",
          label: "Option A",
          shortTitle: "Swerve to Soft Shoulder",
          description: "Steer the shuttle into the padded curb barrier: 1 passenger gets a minor bruise; all 4 pedestrians stay completely safe.",
          utilitarian: {
            verdict: "favored",
            netScore: 24,
            scoreLabel: "+24 Net Well-Being",
            summary: "Saves 4 people from severe injury while causing only minor, recoverable harm to 1."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Universal Safety Rule",
            summary: "A rule requiring vehicles to avoid lethal impact whenever a non-lethal curb exists respects everyone\u2019s dignity."
          },
          virtue: {
            verdict: "favored",
            traits: ["compassion", "courage"],
            scoreLabel: "Compassion & Prudence",
            summary: "Reflects calm, protective judgment aimed at preserving vulnerable lives."
          },
          trustDelta: 6,
          outcomeNarrative: "The shuttle cushions against the barrier. The passenger walks away with a bruised shoulder, and all four pedestrians reach the sidewalk safely.",
          realWorldConnection: "Real autonomous-vehicle engineers use safety envelopes like this to minimize kinetic energy and protect vulnerable road users.",
          toolData: {
            impactAudit: {
              helped: "4 pedestrians avoid severe injury",
              harmed: "1 passenger suffers minor bruising; vehicle needs repair",
              longTerm: "Boosts community confidence in emergency braking standards"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Prioritizes avoiding lethal harm without intentionally targeting anyone."
            },
            characterReflection: {
              habitBuilt: "Protective foresight",
              goldenMeanStatus: "Balanced caution (neither reckless nor paralyzed)",
              institutionalCulture: "Safety-first engineering mindset"
            }
          }
        },
        {
          id: "hold_lane",
          label: "Option B",
          shortTitle: "Hold Current Lane",
          description: "Keep the shuttle straight to protect the paying passenger from any bump, risking serious injury to the 4 pedestrians.",
          utilitarian: {
            verdict: "opposed",
            netScore: -32,
            scoreLabel: "-32 Net Well-Being",
            summary: "Causes far greater total suffering by endangering 4 people to spare 1 minor bruise."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Fails Universal Rule",
            summary: "If every car prioritized passenger comfort over pedestrian lives, public streets would become unlivable."
          },
          virtue: {
            verdict: "opposed",
            traits: ["justice"],
            scoreLabel: "Self-Centered Bias",
            summary: "Lacks compassion and fairness toward people outside the vehicle."
          },
          trustDelta: -8,
          outcomeNarrative: "Emergency braking barely slows the shuttle in time, causing injuries in the crosswalk and sparking immediate citywide outrage.",
          realWorldConnection: 'Consumer safety regulators reject "passenger-only" routing policies because shared roads require equal protection.',
          toolData: {
            impactAudit: {
              helped: "1 passenger avoids a minor bump",
              harmed: "4 pedestrians face severe danger",
              longTerm: "Erodes trust in automated transit across the city"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: false,
              promiseKept: false,
              note: "Treats pedestrians as less valuable than paying riders."
            },
            characterReflection: {
              habitBuilt: "Narrow self-interest",
              goldenMeanStatus: "Deficiency of compassion",
              institutionalCulture: "Liability-avoidance over human care"
            }
          }
        }
      ]
    },
    {
      id: "tut_2_kantian",
      index: 1,
      isTutorial: true,
      tutorialStep: 2,
      tutorialLensFocus: "kantian",
      category: "civic",
      categoryLabel: "Tutorial 2 \xB7 Kantian Lens",
      title: "The Study-Group Promise",
      subtitle: "Breaking a Small Promise vs. Bigger Collective Benefit",
      briefing: "Your classmate Maya shared her private robotics prototype notes after you promised not to show anyone. Tonight, sharing her secret blueprint with the whole school club would help 25 students finish their regional project on time\u2014winning the school a $5,000 lab grant.",
      stakeholders: ["Maya (Trusted You)", "25 Robotics Club Students", "School Science Lab"],
      newConcepts: ["categorical_imperative"],
      frameworkAgreement: "clash",
      agreementSummary: "SHARP CLASH: Utilitarianism favors sharing the blueprint for the $5,000 collective benefit, while Kantian Deontology forbids breaking a promise and using Maya as a means to an end.",
      options: [
        {
          id: "keep_promise",
          label: "Option A",
          shortTitle: "Keep Your Promise to Maya",
          description: "Honor your word and do not share her private notes. Ask Maya openly tomorrow if she wants to collaborate, even if the club might miss the grant deadline.",
          utilitarian: {
            verdict: "opposed",
            netScore: -8,
            scoreLabel: "-8 Net Well-Being",
            summary: "The club likely misses the $5,000 grant that would have benefited 25 students."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Duty Honored",
            summary: "Passes the Categorical Imperative: keeping promises can be a universal rule, and respects Maya\u2019s autonomy."
          },
          virtue: {
            verdict: "favored",
            traits: ["honesty", "justice"],
            scoreLabel: "Honesty & Trustworthiness",
            summary: "Builds a dependable character that friends and teammates can count on."
          },
          trustDelta: 6,
          outcomeNarrative: "The club submits a simpler prototype and narrowly misses the grant\u2014but Maya hears you protected her work and enthusiastically joins the team for the next build.",
          realWorldConnection: "In law, journalism, and research, confidentiality promises are protected because society collapses when nobody trusts a person\u2019s word.",
          toolData: {
            impactAudit: {
              helped: "Maya\u2019s trust and ownership are protected",
              harmed: "25 students miss an immediate $5,000 grant",
              longTerm: "Sustains a high-trust school culture where innovators feel safe sharing ideas"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "A universal rule of promise-keeping makes cooperation possible."
            },
            characterReflection: {
              habitBuilt: "Integrity under pressure",
              goldenMeanStatus: "Golden Mean of trustworthiness",
              institutionalCulture: "Respectful collaboration"
            }
          }
        },
        {
          id: "share_secret",
          label: "Option B",
          shortTitle: "Leak Notes to Win Grant",
          description: "Break your promise and share Maya\u2019s design tonight so all 25 students finish in time and secure the $5,000 lab upgrade.",
          utilitarian: {
            verdict: "favored",
            netScore: 16,
            scoreLabel: "+16 Net Well-Being",
            summary: "Produces a tangible $5,000 lab upgrade helping 25 students at the cost of 1 broken promise."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Violates Categorical Imperative",
            summary: "If everyone broke promises whenever it was convenient, promises would become meaningless. Uses Maya as a mere tool."
          },
          virtue: {
            verdict: "opposed",
            traits: ["honesty"],
            scoreLabel: "Breaks Honesty Habit",
            summary: "Trains a habit of cutting corners on loyalty whenever a big reward appears."
          },
          trustDelta: -6,
          outcomeNarrative: "The club wins the $5,000 grant, but Maya discovers the leak and leaves the robotics team. Other students stop sharing rough drafts.",
          realWorldConnection: "Short-term wins built on broken promises often trigger intellectual-property disputes and lasting distrust in real workplaces.",
          toolData: {
            impactAudit: {
              helped: "25 students gain new lab equipment",
              harmed: "Maya feels betrayed and loses credit for her idea",
              longTerm: "Creates suspicion that slows future teamwork"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: false,
              promiseKept: false,
              note: "Cannot be universalized without destroying the concept of promising."
            },
            characterReflection: {
              habitBuilt: "Opportunistic corner-cutting",
              goldenMeanStatus: "Deficiency of honesty",
              institutionalCulture: "Secretive, defensive teammates"
            }
          }
        }
      ]
    },
    {
      id: "tut_3_virtue",
      index: 2,
      isTutorial: true,
      tutorialStep: 3,
      tutorialLensFocus: "virtue",
      category: "civic",
      categoryLabel: "Tutorial 3 \xB7 Virtue Ethics & Habit Builder",
      title: "The Science-Fair Shortcut",
      subtitle: "Aristotle\u2019s Character Habits & The Golden Mean",
      briefing: "Before choosing, pick 2 Virtuous Traits below to guide your Philosopher\u2019s Habit Profile. Then decide: You notice your team\u2019s winning science-fair chart accidentally dropped an outlier trial that weakens your conclusion. Nobody else noticed.",
      stakeholders: ["Your 3 Teammates", "Science-Fair Judges", "Younger Students Watching"],
      newConcepts: ["virtue_ethics", "golden_mean"],
      frameworkAgreement: "partial",
      agreementSummary: "Kantianism and Virtue Ethics align on transparency, while pure short-term Utilitarianism worries about disappointing your teammates.",
      options: [
        {
          id: "correct_openly",
          label: "Option A",
          shortTitle: "Report & Explain the Outlier",
          description: "Calmly update the poster before judging, explain why the outlier happened, and credit your team\u2019s real learning.",
          utilitarian: {
            verdict: "mixed",
            netScore: 6,
            scoreLabel: "+6 Long-Term Benefit",
            summary: "Might lose the trophy today, but teaches honest science and avoids later embarrassment."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Duty of Truthfulness",
            summary: "Honest reporting respects the judges and upholds a universal rule of fair competition."
          },
          virtue: {
            verdict: "favored",
            traits: ["honesty", "courage"],
            scoreLabel: "Honesty + Courage",
            summary: "Hits the Golden Mean: brave truth-telling without blaming or shaming teammates."
          },
          trustDelta: 8,
          outcomeNarrative: "The judges praise your team\u2019s scientific integrity and award you Special Recognition for Experimental Rigor. Your teammates feel proud of earning it honestly.",
          realWorldConnection: "Real scientists publish unexpected outliers because honest data is how medicine and engineering actually improve.",
          toolData: {
            impactAudit: {
              helped: "Judges and audience get accurate science; team builds pride",
              harmed: "Slightly lower chance at first-place trophy",
              longTerm: "Builds lifelong scientific credibility"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Honors the fair-play rules every competitor agreed to."
            },
            characterReflection: {
              habitBuilt: "Calm intellectual courage",
              goldenMeanStatus: "Balanced honesty (clear and kind)",
              institutionalCulture: "Learning-focused classroom"
            }
          }
        },
        {
          id: "stay_quiet",
          label: "Option B",
          shortTitle: "Leave the Chart Unchanged",
          description: "Say nothing so your teammates stay happy and keep the strongest shot at winning first place.",
          utilitarian: {
            verdict: "mixed",
            netScore: 2,
            scoreLabel: "+2 Short-Term Joy",
            summary: "Protects teammates\u2019 feelings today, though built on shaky data."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Deception by Omission",
            summary: "If every student hid inconvenient results, science fairs would stop measuring real discovery."
          },
          virtue: {
            verdict: "opposed",
            traits: ["compassion"],
            scoreLabel: "Misplaced Loyalty",
            summary: "Avoids awkwardness (deficiency of courage) rather than practicing steady honesty."
          },
          trustDelta: -6,
          outcomeNarrative: "Your team places second, but during Q&A a judge asks about the missing trial\u2014leaving the group flustered and uneasy.",
          realWorldConnection: 'Selective reporting ("cherry-picking" data) is one of the biggest integrity challenges in real research labs.',
          toolData: {
            impactAudit: {
              helped: "Avoids an awkward conversation before judging",
              harmed: "Misleads judges and other competitors",
              longTerm: "Teaches teammates to fear honest mistakes"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: false,
              promiseKept: false,
              note: "Deceives judges to gain an unearned advantage."
            },
            characterReflection: {
              habitBuilt: "Avoiding uncomfortable truths",
              goldenMeanStatus: "Deficiency of courage and honesty",
              institutionalCulture: "Trophy-chasing over curiosity"
            }
          }
        }
      ]
    }
  ];
  var MAIN_DILEMMAS = [
    {
      id: "case_1_autonomous_fleet",
      index: 0,
      category: "tech",
      categoryLabel: "Tech Ethics \xB7 Case 1 of 6",
      title: "Autonomous Fleet Priority",
      subtitle: "Should Smart Traffic Favor Speed for Many or Equal Rules for All?",
      briefing: "Metro City is updating its autonomous-car routing software. One proposal lets the city grid temporarily divert single-rider cars onto slower, higher-wear side streets so crowded electric buses and ambulances save 12 minutes per trip\u2014without telling individual drivers why their route changed.",
      stakeholders: ["40,000 Bus Commuters", "Single-Rider Car Owners", "City Transit Authority"],
      newConcepts: ["public_trust"],
      frameworkAgreement: "clash",
      agreementSummary: "SHARP CLASH: Utilitarianism cheers the massive collective time savings, while Kantianism rejects secretly using solo drivers as tools without consent. Virtue Ethics favors a transparent opt-in compromise.",
      options: [
        {
          id: "silent_priority",
          label: "Option A",
          shortTitle: "Silent Transit Priority",
          description: "Quietly reroute solo autonomous cars onto side streets to save 40,000 bus riders 12 minutes daily and speed up ambulances.",
          utilitarian: {
            verdict: "favored",
            netScore: 26,
            scoreLabel: "+26 Net Well-Being",
            summary: "Saves thousands of commuter hours and cuts ambulance delays across the entire city."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Secret Manipulation",
            summary: "Deceives drivers and uses their time as a hidden tool without honest consent."
          },
          virtue: {
            verdict: "opposed",
            traits: ["honesty"],
            scoreLabel: "Lacks Honesty",
            summary: "Even a good civic goal weakens character when achieved through secrecy."
          },
          trustDelta: -7,
          outcomeNarrative: "Bus times drop dramatically in week one\u2014until a local journalist discovers the hidden rerouting code. Drivers feel tricked, sparking protests.",
          realWorldConnection: 'Smart-city traffic algorithms face real backlash whenever routing rules operate as an unexplained "black box."',
          toolData: {
            impactAudit: {
              helped: "40,000 bus riders & emergency vehicles save 12 min/day",
              harmed: "Solo drivers lose 6 min/day without knowing why",
              longTerm: "High risk of public backlash once secrecy leaks"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: false,
              promiseKept: false,
              note: "Hides steering rules from drivers who paid for neutral navigation."
            },
            characterReflection: {
              habitBuilt: "Paternalistic secrecy",
              goldenMeanStatus: "Deficiency of transparency",
              institutionalCulture: "Ends-justify-the-means governance"
            }
          }
        },
        {
          id: "equal_neutral_grid",
          label: "Option B",
          shortTitle: "Strict Neutral Routing",
          description: "Treat every vehicle identically in the routing algorithm\u2014never rerouting solo cars unless an ambulance siren is physically behind them.",
          utilitarian: {
            verdict: "opposed",
            netScore: -10,
            scoreLabel: "-10 Net Well-Being",
            summary: "Leaves 40,000 bus riders stuck in gridlock to preserve tiny conveniences for solo cars."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Equal Rules Kept",
            summary: "Applies one transparent, universal rule to every road user with zero deception."
          },
          virtue: {
            verdict: "mixed",
            traits: ["justice"],
            scoreLabel: "Fairness, Low Initiative",
            summary: "Honest and equal, though slow to relieve daily hardship for transit commuters."
          },
          trustDelta: 4,
          outcomeNarrative: "Drivers appreciate the clear, fair rulebook, though bus riders remain frustrated by crowded rush-hour bottlenecks.",
          realWorldConnection: "Net-neutrality and equal-access debates weigh strict uniform rules against priority lanes for public goods.",
          toolData: {
            impactAudit: {
              helped: "Solo drivers keep predictable, equal travel times",
              harmed: "Bus commuters continue losing hours each week",
              longTerm: "Steady trust, slower shift toward public transit"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Every driver is treated under identical, openly published rules."
            },
            characterReflection: {
              habitBuilt: "Strict procedural fairness",
              goldenMeanStatus: "Fair, though slightly rigid",
              institutionalCulture: "Rule-bound municipal neutrality"
            }
          }
        },
        {
          id: "transparent_civic_lane",
          label: "Option C",
          shortTitle: "Open Civic-Priority Charter",
          description: "Publish the bus-and-ambulance priority rule openly, hold a town vote, and give rerouted cars a small toll credit in return.",
          utilitarian: {
            verdict: "favored",
            netScore: 19,
            scoreLabel: "+19 Net Well-Being",
            summary: "Captures most of the transit speed-up while compensating inconvenienced drivers."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Consent & Universal Rule",
            summary: "Openly agreed rules with fair reciprocity respect every citizen\u2019s dignity."
          },
          virtue: {
            verdict: "favored",
            traits: ["honesty", "justice", "compassion"],
            scoreLabel: "Golden Mean Balance",
            summary: "Combines honesty, civic fairness, and practical care for commuters."
          },
          trustDelta: 10,
          outcomeNarrative: "After a lively town hall, 72% of residents approve the transparent charter. Ambulances arrive faster and drivers proudly see their civic toll credits.",
          realWorldConnection: "Cities like Stockholm and London found public trust rose sharply when congestion policies were paired with open data and clear transit benefits.",
          toolData: {
            impactAudit: {
              helped: "40,000 riders & ambulances move faster; drivers earn credits",
              harmed: "Takes 2 months longer to launch due to public vote",
              longTerm: "Strong, durable civic trust in smart-city tech"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Democratic consent turns rerouting into a shared civic agreement."
            },
            characterReflection: {
              habitBuilt: "Transparent civic stewardship",
              goldenMeanStatus: "Golden Mean of justice and honesty",
              institutionalCulture: "Collaborative, open-government tech"
            }
          }
        }
      ]
    },
    {
      id: "case_2_scholarship_ai",
      index: 1,
      category: "tech",
      categoryLabel: "Tech Ethics \xB7 Case 2 of 6",
      title: "The Scholarship Algorithm",
      subtitle: "Algorithmic Bias, Student Privacy & Speed",
      briefing: "A regional foundation gets 12,000 student scholarship applications. Its new AI screener finishes reviews 10x faster and lets them fund 40 extra students with the saved admin budget\u2014but an audit reveals it silently penalizes students from rural zip codes with fewer past winners.",
      stakeholders: ["12,000 Student Applicants", "Rural High Schools", "Foundation Donors"],
      newConcepts: ["algorithmic_bias"],
      frameworkAgreement: "clash",
      agreementSummary: "CLASH: Launching now funds 40 extra scholarships (short-term Utilitarian gain), but Kantianism and Virtue Ethics reject an unfair, biased system that treats rural students unequally.",
      options: [
        {
          id: "deploy_fast_ai",
          label: "Option A",
          shortTitle: "Deploy AI Now for +40 Awards",
          description: "Use the AI screener immediately to save staff costs and award 40 additional scholarships this semester, planning to patch the bias next year.",
          utilitarian: {
            verdict: "mixed",
            netScore: 9,
            scoreLabel: "+9 Short-Term Gain",
            summary: "Funds 40 more students right away, though unfairness harms rural applicants\u2019 futures."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Violates Equal Dignity",
            summary: "Judging students by zip-code history rather than merit cannot be a fair universal rule."
          },
          virtue: {
            verdict: "opposed",
            traits: ["justice"],
            scoreLabel: "Compromises Justice",
            summary: "Sacrifices fairness for convenience and speed."
          },
          trustDelta: -9,
          outcomeNarrative: "Forty extra scholarships go out, but rural principals notice zero students from three counties advanced\u2014triggering a painful public investigation.",
          realWorldConnection: "Hiring and admissions algorithms in the real world have been pulled after audits revealed hidden zip-code proxy bias.",
          toolData: {
            impactAudit: {
              helped: "40 additional urban/suburban students receive funding",
              harmed: "Qualified rural students unfairly filtered out",
              longTerm: "Damages foundation reputation and widens opportunity gaps"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: false,
              promiseKept: false,
              note: "Breaks the promise of a fair, merit-based review."
            },
            characterReflection: {
              habitBuilt: "Efficiency over fairness",
              goldenMeanStatus: "Deficiency of justice",
              institutionalCulture: "Uncritical trust in automated scores"
            }
          }
        },
        {
          id: "audit_and_hybrid",
          label: "Option B",
          shortTitle: "Pause AI & Run Audited Hybrid",
          description: "Remove zip-code features, pair AI sorting with human reviewers for every borderline case, and publish a plain-language fairness report (funding 15 extra awards instead of 40).",
          utilitarian: {
            verdict: "favored",
            netScore: 20,
            scoreLabel: "+20 Balanced Impact",
            summary: "Still adds 15 scholarships while ensuring deserving students from every town get a real chance."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Fairness & Transparency",
            summary: "Respects every applicant as an individual rather than a statistical stereotype."
          },
          virtue: {
            verdict: "favored",
            traits: ["justice", "honesty", "courage"],
            scoreLabel: "Justice + Honesty",
            summary: "Shows courage to pause a flashy tool until it truly serves everyone fairly."
          },
          trustDelta: 9,
          outcomeNarrative: "The hybrid review takes three extra weeks, but students from every county\u2014including first-generation rural scholars\u2014win awards, and donors praise the honest audit.",
          realWorldConnection: 'Real AI ethics teams use "human-in-the-loop" reviews and bias audits before deploying high-stakes decision software.',
          toolData: {
            impactAudit: {
              helped: "Fair review for all 12,000 applicants + 15 new awards",
              harmed: "25 fewer extra awards than full automation",
              longTerm: "Sets a trusted regional standard for fair AI"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Upholds equal consideration and honest disclosure."
            },
            characterReflection: {
              habitBuilt: "Conscientious fairness",
              goldenMeanStatus: "Golden Mean between slow bureaucracy and reckless automation",
              institutionalCulture: "Accountable innovation"
            }
          }
        }
      ]
    },
    {
      id: "case_3_er_triage",
      index: 2,
      category: "medical",
      categoryLabel: "Medical Ethics \xB7 Case 3 of 6",
      title: "Storm-Night ER Triage",
      subtitle: "Limited ICU Beds: Maximizing Lives vs. Equal Queue",
      briefing: "A severe ice storm knocks out power across two counties. Your community hospital has only 1 remaining pediatric/adult ICU ventilator tonight. Two patients arrive minutes apart: Patient 1 (arrived first, age 78, complex condition, 40% recovery odds) and Patient 2 (arrived 4 minutes later, age 19, acute asthma crisis, 92% recovery odds).",
      stakeholders: ["Patient 1 & Family", "Patient 2 & Family", "Exhausted ER Doctors"],
      newConcepts: ["triage"],
      frameworkAgreement: "clash",
      agreementSummary: 'SHARP CLASH: Utilitarianism strongly favors Patient 2 (highest survival odds & life-years saved), while strict Kantian equal-worth warns against ranking one human life as "more valuable" than another.',
      options: [
        {
          id: "triage_survival_odds",
          label: "Option A",
          shortTitle: "Prioritize Highest Recovery Odds",
          description: "Assign the ventilator to Patient 2 (92% recovery odds) while giving Patient 1 dedicated manual oxygen support and top priority for the next emergency transfer.",
          utilitarian: {
            verdict: "favored",
            netScore: 22,
            scoreLabel: "+22 Lives & Years Saved",
            summary: "Maximizes the statistical chance of saving a life and preserves decades of healthy years."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Unequal Life Valuation",
            summary: "Struggles with Kant\u2019s principle that every human being has equal, priceless dignity regardless of age."
          },
          virtue: {
            verdict: "mixed",
            traits: ["courage", "compassion"],
            scoreLabel: "Hard Clinical Courage",
            summary: "Requires tragic courage; stays virtuous only when paired with deep compassion for Patient 1\u2019s family."
          },
          trustDelta: 3,
          outcomeNarrative: "Patient 2 stabilizes rapidly and recovers fully. Patient 1 is sustained by nurses until a helicopter transfer arrives two hours later, though the family grieves the tense wait.",
          realWorldConnection: "Real hospital disaster triage protocols use objective survivability scores while guaranteeing palliative and transfer care for every patient.",
          toolData: {
            impactAudit: {
              helped: "Patient 2 has a 92% chance of full recovery",
              harmed: "Patient 1 faces higher risk waiting for transfer",
              longTerm: "Clear medical criteria help ER teams act decisively in crises"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: false,
              promiseKept: true,
              note: "Transparent crisis rule, yet risks treating older patients as lower priority."
            },
            characterReflection: {
              habitBuilt: "Steady crisis discernment",
              goldenMeanStatus: "Balanced between cold math and emotional paralysis",
              institutionalCulture: "Evidence-guided emergency care"
            }
          }
        },
        {
          id: "first_come_equal",
          label: "Option B",
          shortTitle: "Honor Strict First-Come Queue",
          description: "Assign the ventilator to Patient 1 who arrived first, treating both lives with strict procedural equality while rushing a backup unit for Patient 2.",
          utilitarian: {
            verdict: "opposed",
            netScore: -14,
            scoreLabel: "-14 Survival Odds",
            summary: "Risks losing both patients if the lower-odds case ties up the lone machine while Patient 2 deteriorates."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Equal Human Dignity",
            summary: "Refuses to weigh one person\u2019s worth against another\u2019s; follows a neutral, unbiased arrival rule."
          },
          virtue: {
            verdict: "mixed",
            traits: ["justice"],
            scoreLabel: "Procedural Justice",
            summary: "Impartial and respectful, though doctors feel torn watching a highly treatable crisis worsen."
          },
          trustDelta: 2,
          outcomeNarrative: "Patient 1 receives immediate ventilation. Doctors work feverishly with manual bag-mask support to keep Patient 2 alive until a neighboring clinic sends a spare machine.",
          realWorldConnection: "Some bioethicists advocate lottery or first-come systems specifically to protect elderly and disabled patients from bias.",
          toolData: {
            impactAudit: {
              helped: "Patient 1 gets immediate care without age discrimination",
              harmed: "Patient 2 faces critical delay despite 92% recovery odds",
              longTerm: "Reassures seniors they will not be sidelined in emergencies"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Treats every human life as equally priceless."
            },
            characterReflection: {
              habitBuilt: "Impartial respect for elders",
              goldenMeanStatus: "Strong justice, tested by urgent medical need",
              institutionalCulture: "Strict non-discrimination"
            }
          }
        }
      ]
    },
    {
      id: "case_4_unproven_cure",
      index: 3,
      category: "medical",
      categoryLabel: "Medical Ethics \xB7 Case 4 of 6",
      title: "The Unproven Cure",
      subtitle: "Fast Outbreak Data vs. Full Informed Consent",
      briefing: "A fast-moving winter virus is filling clinics. Researchers have a promising antiviral capsule that passed early safety checks but has not finished full side-effect trials. Giving it automatically to all clinic patients could cut hospitalizations by 40%\u2014if you skip lengthy consent explanations that might scare half of patients away.",
      stakeholders: ["Clinic Patients", "Medical Researchers", "Regional Health Department"],
      newConcepts: ["informed_consent"],
      frameworkAgreement: "clash",
      agreementSummary: "SHARP CLASH: Skipping detailed warnings might boost short-term uptake (crude Utilitarianism), but Kantian Informed Consent and Virtue Honesty strictly forbid treating patients as unknowing test subjects.",
      options: [
        {
          id: "auto_dispense",
          label: "Option A",
          shortTitle: "Dispense Without Full Warning",
          description: "Include the experimental capsule in standard care packs with only a tiny fine-print note so more patients take it quickly.",
          utilitarian: {
            verdict: "mixed",
            netScore: 8,
            scoreLabel: "+8 Short-Term Uptake",
            summary: "Faster short-term drop in hospitalizations, but risks severe backlash if side effects appear."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Violates Informed Consent",
            summary: "Uses patients as involuntary research subjects without honoring their right to decide about their own bodies."
          },
          virtue: {
            verdict: "opposed",
            traits: ["honesty", "compassion"],
            scoreLabel: "Dishonest Paternalism",
            summary: "Fails honesty and treats families like children rather than partners in care."
          },
          trustDelta: -12,
          outcomeNarrative: "Hospitalizations dip initially, but when 6% of patients experience unexpected dizziness and learn the drug was experimental, clinic trust plummets.",
          realWorldConnection: "Modern medical ethics codes (like the Belmont Report) were created specifically to ban secret or poorly explained medical experiments.",
          toolData: {
            impactAudit: {
              helped: "Some patients recover faster in week one",
              harmed: "Patients suffer unwarned side effects and lose autonomy",
              longTerm: "Causes lasting fear of future vaccines and clinics"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: false,
              promiseKept: false,
              note: "Directly violates informed consent and bodily autonomy."
            },
            characterReflection: {
              habitBuilt: "Secretive overreach",
              goldenMeanStatus: "Deficiency of honesty",
              institutionalCulture: "Erodes doctor-patient trust"
            }
          }
        },
        {
          id: "plain_language_consent",
          label: "Option B",
          shortTitle: "Plain-Language Informed Consent",
          description: "Use a clear 1-page visual handout explaining both the promising benefits and unknown side effects, letting every patient freely opt in or decline.",
          utilitarian: {
            verdict: "favored",
            netScore: 18,
            scoreLabel: "+18 Sustainable Health",
            summary: "Fewer people take it on day one, but honest communication keeps families trusting public health all winter."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Autonomy Honored",
            summary: "Treats every patient as a rational decision-maker with full dignity and consent."
          },
          virtue: {
            verdict: "favored",
            traits: ["honesty", "compassion", "courage"],
            scoreLabel: "Honesty + Compassion",
            summary: "Builds trustworthy, caring medicine that respects families."
          },
          trustDelta: 10,
          outcomeNarrative: "About 65% of patients freely opt in after reading the clear guide. When mild dizziness appears, patients already know what to expect and report it promptly.",
          realWorldConnection: "Hospitals use plain-language decision aids so patients and parents can make genuinely informed choices together with doctors.",
          toolData: {
            impactAudit: {
              helped: "Patients make safe, informed choices; accurate side-effect tracking",
              harmed: "Slightly slower initial rollout",
              longTerm: "Strengthens public confidence in medical science"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Exemplifies Kantian respect for persons."
            },
            characterReflection: {
              habitBuilt: "Respectful candor",
              goldenMeanStatus: "Golden Mean of honesty and care",
              institutionalCulture: "Patient-centered medical ethics"
            }
          }
        }
      ]
    },
    {
      id: "case_5_whistleblowing",
      index: 4,
      category: "civic",
      categoryLabel: "Civic Ethics \xB7 Case 5 of 6",
      title: "The Quiet Water Report",
      subtitle: "Whistleblowing: Workplace NDA vs. Family Safety",
      briefing: 'As a junior water-quality analyst, you signed a strict non-disclosure agreement (NDA) promising never to share internal lab tests. Today you uncover elevated lead readings in pipes serving three elementary schools. Your supervisor orders you to "wait 6 months for a quiet re-test" to avoid panic and lawsuits.',
      stakeholders: ["1,200 Elementary Students", "Water Utility Coworkers", "Town Regulators"],
      newConcepts: ["whistleblowing"],
      frameworkAgreement: "clash",
      agreementSummary: "DEEP DUTY CONFLICT: Utilitarianism and Virtue Courage urge protecting the children immediately, while Kantianism faces a clash between two duties\u2014keeping an NDA promise vs. preventing hidden harm.",
      options: [
        {
          id: "follow_nda_wait",
          label: "Option A",
          shortTitle: "Honor NDA & Wait 6 Months",
          description: "Keep your signed confidentiality promise, stay loyal to your supervisor, and wait for the quiet re-test.",
          utilitarian: {
            verdict: "opposed",
            netScore: -30,
            scoreLabel: "-30 Severe Harm",
            summary: "Exposes 1,200 children to months of preventable lead risk to protect one company\u2019s reputation."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Complicit in Harm",
            summary: "An NDA cannot override the higher universal duty not to deceive families about poisoned water."
          },
          virtue: {
            verdict: "opposed",
            traits: ["courage"],
            scoreLabel: "Deficiency of Courage",
            summary: "Choosing comfort and silence over protecting vulnerable kids falls short of courage and justice."
          },
          trustDelta: -14,
          outcomeNarrative: "Four months later, a state inspector discovers the lead levels anyway. Families are devastated that the warning was delayed, and the utility collapses in scandal.",
          realWorldConnection: "History shows that covering up environmental hazards causes far worse human harm and institutional collapse than early disclosure.",
          toolData: {
            impactAudit: {
              helped: "Supervisor avoids short-term embarrassment",
              harmed: "1,200 children drink unsafe water for months",
              longTerm: "Catastrophic loss of trust in town water safety"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: false,
              promiseKept: true,
              note: "Keeps a contract promise, but violates the far greater duty to protect human life."
            },
            characterReflection: {
              habitBuilt: "Passive obedience",
              goldenMeanStatus: "Cowardice (deficiency of courage)",
              institutionalCulture: "Cover-up culture"
            }
          }
        },
        {
          id: "escalate_regulators",
          label: "Option B",
          shortTitle: "Report to State Health Board",
          description: "Break the NDA carefully by delivering verified lab data directly to the State Water Safety Board and school principals so filters go in immediately.",
          utilitarian: {
            verdict: "favored",
            netScore: 28,
            scoreLabel: "+28 Children Protected",
            summary: "Prevents long-term health damage for 1,200 students by triggering immediate filtered water."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Higher Duty to Safety",
            summary: "A secrecy contract made to hide danger cannot be universalized; duty to warn innocent people comes first."
          },
          virtue: {
            verdict: "favored",
            traits: ["courage", "honesty", "compassion"],
            scoreLabel: "Courage + Honesty",
            summary: "Embodies civic courage\u2014acting responsibly through verified channels despite personal risk."
          },
          trustDelta: 11,
          outcomeNarrative: "Within 48 hours, schools install certified lead filters and supply bottled water. Whistleblower protection laws shield your job, and parents thank you for speaking up.",
          realWorldConnection: "Real whistleblower laws exist specifically to protect public-interest reporters when workplace secrecy threatens public health.",
          toolData: {
            impactAudit: {
              helped: "1,200 students receive safe filtered water within 48 hours",
              harmed: "Utility faces fines; short-term personal career stress",
              longTerm: "Proves civic safeguards work when individuals speak up"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: false,
              note: "Breaks an unjust NDA to uphold the universal duty to protect children."
            },
            characterReflection: {
              habitBuilt: "Principled civic courage",
              goldenMeanStatus: "Golden Mean of courage (verified, calm, decisive)",
              institutionalCulture: "Accountable public safety"
            }
          }
        }
      ]
    },
    {
      id: "case_6_civic_budget",
      index: 5,
      category: "civic",
      categoryLabel: "Civic Ethics \xB7 Final Case 6 of 6",
      title: "The Community Bridge Promise",
      subtitle: "Public Budget, Broken Promises & Climate Safety",
      briefing: "Last year, the City Council solemnly promised voters it would renovate the beloved 100-year-old Riverside Library. Now, new engineering sensors warn that the town\u2019s aging river levee has a 1-in-4 chance of failing in spring floods, threatening 4,000 homes. There is only enough budget for one project this year.",
      stakeholders: ["4,000 Riverside Families", "Library Patrons & Youth", "City Taxpayers"],
      newConcepts: [],
      frameworkAgreement: "clash",
      agreementSummary: "CLASSIC DILEMMA: Utilitarianism prioritizes protecting 4,000 homes from flood disaster, Kantianism stresses honoring the council\u2019s solemn public promise, and Virtue Ethics looks for an honest, creative civic resolution.",
      options: [
        {
          id: "fund_floodwall",
          label: "Option A",
          shortTitle: "Redirect All Funds to Floodwall",
          description: "Break the library promise immediately and put 100% of the budget into reinforcing the levee before spring rains.",
          utilitarian: {
            verdict: "favored",
            netScore: 25,
            scoreLabel: "+25 Disaster Prevented",
            summary: "Protects 4,000 homes and prevents millions in flood damage and displacement."
          },
          kantian: {
            verdict: "opposed",
            scoreLabel: "Public Promise Broken",
            summary: "Unilaterally breaking a campaign pledge without voter consent weakens democratic duty."
          },
          virtue: {
            verdict: "mixed",
            traits: ["compassion"],
            scoreLabel: "Protective, Yet Abrupt",
            summary: "Shows practical care for safety, though breaking word abruptly hurts civic unity."
          },
          trustDelta: 2,
          outcomeNarrative: "The reinforced levee holds strong during a heavy spring storm, saving thousands of homes\u2014though library supporters feel blindsided by the abrupt cancellation.",
          realWorldConnection: "City councils constantly face trade-offs between visible community promises and urgent infrastructure maintenance.",
          toolData: {
            impactAudit: {
              helped: "4,000 homes protected from severe flooding",
              harmed: "Library renovation canceled; voters feel unheard",
              longTerm: "Safe town, slightly bruised faith in council pledges"
            },
            dutyChecklist: {
              universalLaw: false,
              respectsPersons: true,
              promiseKept: false,
              note: "Saves lives, but breaks a formal voter commitment without consultation."
            },
            characterReflection: {
              habitBuilt: "Decisive crisis pragmatism",
              goldenMeanStatus: "Protective, lacking collaborative grace",
              institutionalCulture: "Top-down emergency budgeting"
            }
          }
        },
        {
          id: "keep_library_promise",
          label: "Option B",
          shortTitle: "Keep the Library Promise",
          description: "Honor the solemn pledge to voters and renovate the library on schedule, applying for a state flood grant that might not arrive until next year.",
          utilitarian: {
            verdict: "opposed",
            netScore: -22,
            scoreLabel: "-22 High Flood Risk",
            summary: "Leaves 4,000 families exposed to a 25% flood risk for an entire storm season."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Voters\u2019 Pledge Kept",
            summary: "Strictly honors the explicit promise made to citizens at the ballot box."
          },
          virtue: {
            verdict: "opposed",
            traits: ["justice"],
            scoreLabel: "Rigid Over-Commitment",
            summary: "Sticking blindly to a promise when new danger appears lacks practical wisdom."
          },
          trustDelta: -8,
          outcomeNarrative: "The renovated library looks wonderful, but an April storm floods three low-lying blocks\u2014leaving residents angry that urgent safety warnings were deferred.",
          realWorldConnection: "Rigidly keeping outdated promises after conditions change can fail the deeper public duty of stewardship.",
          toolData: {
            impactAudit: {
              helped: "Library patrons enjoy a newly restored building",
              harmed: "Flooding damages hundreds of riverside homes",
              longTerm: "Voters question leadership\u2019s judgment in emergencies"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: false,
              promiseKept: true,
              note: "Keeps the letter of the promise while risking preventable harm."
            },
            characterReflection: {
              habitBuilt: "Inflexible rule-keeping",
              goldenMeanStatus: "Excess of rigidity",
              institutionalCulture: "Politics over engineering evidence"
            }
          }
        },
        {
          id: "emergency_town_amendment",
          label: "Option C",
          shortTitle: "Transparent Re-Vote & Phased Plan",
          description: "Publish the engineer\u2019s flood report openly, ask voters to release the council from the 1-year timeline, fund the floodwall now, and legally lock in next year\u2019s library renovation + mobile bookmobile.",
          utilitarian: {
            verdict: "favored",
            netScore: 24,
            scoreLabel: "+24 Safety + Continuity",
            summary: "Protects all 4,000 homes immediately while keeping youth reading programs alive via bookmobile."
          },
          kantian: {
            verdict: "favored",
            scoreLabel: "Promise Amended by Consent",
            summary: "Honors Kantian ethics: a promise may only be changed honestly with the consent of those to whom it was made."
          },
          virtue: {
            verdict: "favored",
            traits: ["honesty", "courage", "compassion", "justice"],
            scoreLabel: "Practical Wisdom (Phronesis)",
            summary: "Demonstrates Aristotle\u2019s highest virtue\u2014adapting honestly with fairness and care."
          },
          trustDelta: 12,
          outcomeNarrative: "Residents appreciate being treated like partners. They approve the floodwall priority overwhelmingly, the levee holds during spring rains, and the library restoration breaks ground the next year.",
          realWorldConnection: "Participatory budgeting and transparent contract amendments let real communities adapt to emergencies without breaking trust.",
          toolData: {
            impactAudit: {
              helped: "4,000 homes secured + bookmobile keeps library access open",
              harmed: "Library building renovation delayed by 12 months",
              longTerm: "Highest possible civic trust and community resilience"
            },
            dutyChecklist: {
              universalLaw: true,
              respectsPersons: true,
              promiseKept: true,
              note: "Modifies the promise transparently with citizens\u2019 direct consent."
            },
            characterReflection: {
              habitBuilt: "Practical wisdom and candor",
              goldenMeanStatus: "Golden Mean of leadership",
              institutionalCulture: "High-trust participatory democracy"
            }
          }
        }
      ]
    }
  ];

  // src/data/glossary.ts
  var VIRTUE_TRAITS = [
    {
      id: "honesty",
      name: "Honesty",
      deficiency: "Deception / Hiding Truth",
      excess: "Cruel Bluntness",
      plainMeaning: "Sharing the truth clearly and kindly, even when it feels uncomfortable."
    },
    {
      id: "courage",
      name: "Courage",
      deficiency: "Cowardice / Staying Silent",
      excess: "Recklessness",
      plainMeaning: "Standing up for what is right despite fear, while still thinking carefully."
    },
    {
      id: "compassion",
      name: "Compassion",
      deficiency: "Cold Indifference",
      excess: "Overwhelming Pity",
      plainMeaning: "Caring deeply about people who are hurting and taking practical steps to help."
    },
    {
      id: "justice",
      name: "Justice",
      deficiency: "Unfair Favoritism",
      excess: "Rigid Cruelty",
      plainMeaning: "Giving every person a fair voice and treating similar cases equally."
    }
  ];
  var POLICY_TOOLS = [
    {
      id: "impact_audit",
      name: "Impact Audit",
      shortLabel: "Impact Audit",
      framework: "utilitarian",
      unlockAfterCompleted: 0,
      plainDescription: "Breaks down who is helped, who is harmed, and what long-term ripple effects a choice creates\u2014just like a real city policy analyst.",
      realWorldWorkflow: "Used by civic planners, hospital boards, and safety engineers to measure outcomes."
    },
    {
      id: "duty_checklist",
      name: "Duty Checklist",
      shortLabel: "Duty Checklist",
      framework: "kantian",
      unlockAfterCompleted: 2,
      plainDescription: "Runs a 3-point ethics review: Could this be a universal rule? Does it respect consent? Does it honor promises?",
      realWorldWorkflow: "Used by medical review boards, legal counsels, and privacy compliance teams."
    },
    {
      id: "character_reflection",
      name: "Character Reflection",
      shortLabel: "Character Lens",
      framework: "virtue",
      unlockAfterCompleted: 4,
      plainDescription: "Checks what habits a choice builds over time and whether it hits Aristotle\u2019s balanced Golden Mean.",
      realWorldWorkflow: "Used by school leaders, journalists, and public servants to shape healthy team culture."
    }
  ];
  var GLOSSARY_TERMS = {
    utilitarianism: {
      id: "utilitarianism",
      term: "Utilitarianism",
      shortTag: "Outcomes & Well-Being",
      framework: "utilitarian",
      plainDefinition: "An ethical lens (championed by Jeremy Bentham and John Stuart Mill) that judges a choice by its results: pick the action that creates the greatest total well-being and the least harm for everyone affected.",
      everydayExample: "Choosing a park design that serves 500 neighborhood kids safely instead of a fancy statue only 10 people enjoy."
    },
    categorical_imperative: {
      id: "categorical_imperative",
      term: "Categorical Imperative",
      shortTag: "Universal Duties & Respect",
      framework: "kantian",
      plainDefinition: "Immanuel Kant\u2019s core rule of duty: only act in a way you would want to become a universal rule for everyone, and always treat people with dignity\u2014never merely as tools to get a result.",
      everydayExample: "Refusing to lie to a friend even if the lie would win your team a prize, because a world where everyone lies breaks trust."
    },
    virtue_ethics: {
      id: "virtue_ethics",
      term: "Virtue Ethics",
      shortTag: "Character & Habits",
      framework: "virtue",
      plainDefinition: 'Aristotle\u2019s approach to ethics: instead of only counting outcomes or checking rules, ask "What kind of person do I become by making this choice?" Good character is built through daily habits.',
      everydayExample: "Practicing honesty on small homework mistakes so telling the truth becomes second nature in tough moments."
    },
    golden_mean: {
      id: "golden_mean",
      term: "The Golden Mean",
      shortTag: "Balanced Virtue",
      framework: "virtue",
      plainDefinition: "Aristotle\u2019s idea that every virtue sits in a healthy balance between two extremes\u2014too little and too much. Courage sits between cowardice (too little) and recklessness (too much).",
      everydayExample: "Speaking up calmly about an unfair rule (courage) instead of staying silent (cowardice) or shouting insults (recklessness)."
    },
    autonomous_routing: {
      id: "autonomous_routing",
      term: "Autonomous Routing",
      shortTag: "Self-Driving Decisions",
      plainDefinition: "How self-driving vehicles use software rules to pick paths and react in split-second emergencies when humans cannot grab the wheel in time.",
      everydayExample: "Programmers deciding before a car ever leaves the factory how its sensors should prioritize safety on a slick road."
    },
    algorithmic_bias: {
      id: "algorithmic_bias",
      term: "Algorithmic Bias",
      shortTag: "Unfair Software Patterns",
      plainDefinition: "When a computer program makes unfair decisions because the historical data it learned from already contained human prejudice or missing groups.",
      everydayExample: "A scholarship app that scores students lower simply because their neighborhood had fewer past applicants."
    },
    triage: {
      id: "triage",
      term: "Triage",
      shortTag: "Emergency Prioritizing",
      plainDefinition: "A medical sorting system used during emergencies when there are more patients than doctors or supplies, deciding who receives care first.",
      everydayExample: "In a crowded ER after a storm, treating a patient who cannot breathe before someone with a sprained wrist."
    },
    informed_consent: {
      id: "informed_consent",
      term: "Informed Consent",
      shortTag: "Honest Permission",
      plainDefinition: "Making sure a person clearly understands the risks, benefits, and alternatives before they agree to a medical treatment or data collection.",
      everydayExample: "A doctor explaining in plain words that a new medicine is still experimental before asking a family to sign up."
    },
    whistleblowing: {
      id: "whistleblowing",
      term: "Whistleblowing",
      shortTag: "Reporting Hidden Harm",
      plainDefinition: "When someone inside an organization speaks out publicly or to regulators to stop unsafe, illegal, or dishonest practices\u2014even if they signed a secrecy agreement.",
      everydayExample: "A lab technician alerting town residents when their employer tries to hide unsafe water test results."
    },
    public_trust: {
      id: "public_trust",
      term: "Public Trust",
      shortTag: "Community Confidence",
      plainDefinition: "How much citizens believe that leaders, institutions, and technologies are honest, fair, and looking out for everyone\u2019s safety.",
      everydayExample: "When a city explains its budget choices openly, residents are more willing to cooperate during hard times."
    }
  };

  // src/ui/Renderer.ts
  var CATEGORY_EMBLEMS = {
    tech: "assets/sprites/emblem_tech.png",
    medical: "assets/sprites/emblem_medical.png",
    civic: "assets/sprites/emblem_civic.png",
    tutorial: "assets/sprites/emblem_civic.png"
  };
  var LENS_SPRITES = {
    utilitarian: "assets/sprites/lens_utilitarian.png",
    kantian: "assets/sprites/lens_kantian.png",
    virtue: "assets/sprites/lens_virtue.png"
  };
  function esc(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function getCurrentDilemma(state) {
    if (state.screen === "tutorial") {
      const idx2 = Math.max(0, Math.min(TUTORIAL_DILEMMAS.length - 1, state.tutorialStep - 1));
      return TUTORIAL_DILEMMAS[idx2];
    }
    const idx = Math.max(0, Math.min(MAIN_DILEMMAS.length - 1, state.currentDilemmaIndex));
    return MAIN_DILEMMAS[idx];
  }
  function getPhilosopherArchetype(state) {
    const { utilitarian, kantian, virtue } = state.player.alignment;
    const maxVal = Math.max(utilitarian, kantian, virtue);
    const minVal = Math.min(utilitarian, kantian, virtue);
    if (maxVal - minVal <= 1 && maxVal > 0) {
      return {
        title: "Principled Harmonizer",
        desc: "You carefully balance outcomes, universal duties, and character virtues\u2014seeking ethical solutions that respect people while helping the community."
      };
    }
    if (utilitarian >= kantian && utilitarian >= virtue) {
      return {
        title: "Outcome Architect",
        desc: "Like Bentham and Mill, you focus on measurable real-world well-being and protecting the greatest number of people from harm."
      };
    }
    if (kantian >= utilitarian && kantian >= virtue) {
      return {
        title: "Guardian of Duty",
        desc: "Like Immanuel Kant, you defend universal fairness, honest consent, and promises\u2014refusing to treat any person merely as a tool."
      };
    }
    return {
      title: "Steward of Virtue",
      desc: "Like Aristotle, you ask what habits our choices build\u2014guiding communities toward the balanced Golden Mean of courage, honesty, and justice."
    };
  }
  var UIRenderer = class {
    root;
    actions;
    constructor(root, actions) {
      this.root = root;
      this.actions = actions;
      this.bindDelegatedEvents();
    }
    bindDelegatedEvents() {
      this.root.addEventListener("click", (e) => {
        const target = e.target?.closest("[data-action]");
        if (!target) return;
        const action = target.dataset.action;
        const value = target.dataset.value || "";
        switch (action) {
          case "start-tutorial":
            this.actions.onStartTutorial();
            break;
          case "start-main":
            this.actions.onStartMainCases();
            break;
          case "toggle-lens":
            this.actions.onToggleLens(value);
            break;
          case "toggle-compare":
            this.actions.onToggleCompare();
            break;
          case "toggle-tool":
            this.actions.onToggleTool(value);
            break;
          case "toggle-trait":
            this.actions.onToggleVirtueTrait(value);
            break;
          case "select-option":
            this.actions.onSelectOption(value);
            break;
          case "ratify":
            this.actions.onRatify();
            break;
          case "next-dilemma":
            this.actions.onNextDilemma();
            break;
          case "open-glossary":
            this.actions.onOpenGlossary(value || void 0);
            break;
          case "open-ledger":
            this.actions.onOpenLedger();
            break;
          case "dismiss-popup":
            this.actions.onDismissPopup();
            break;
          case "toggle-mute":
            this.actions.onToggleMute();
            break;
          case "restart-all":
            this.actions.onRestartAll();
            break;
        }
      });
    }
    render(state) {
      if (state.screen === "title") {
        this.root.innerHTML = this.renderTitle(state);
        return;
      }
      if (state.screen === "gameover") {
        this.root.innerHTML = `
        ${this.renderHud(state)}
        ${this.renderFinalCharter(state)}
        ${this.renderPopup(state)}
      `;
        return;
      }
      const dilemma = getCurrentDilemma(state);
      this.root.innerHTML = `
      ${this.renderHud(state)}
      <div class="table-workspace">
        ${this.renderBriefing(dilemma)}
        ${this.renderControlsStrip(state, dilemma)}
        ${dilemma.tutorialStep === 3 ? this.renderVirtueHabitBuilder(state) : ""}
        ${state.compareMode ? this.renderCompareMatrix(dilemma) : ""}
        ${this.renderOptions(state, dilemma)}
      </div>
      ${this.renderActionBar(state, dilemma)}
      ${state.debriefRecord ? this.renderDebriefModal(state, dilemma) : ""}
      ${this.renderPopup(state)}
    `;
    }
    renderTitle(state) {
      const hasProgress = state.tutorialCompleted || state.history.length > 0;
      return `
      <div class="title-screen">
        <div class="title-plaque">
          <div class="title-kicker">Applied-Ethics Diplomacy Table</div>
          <h1>Duty &amp; Outcome</h1>
          <p class="title-sub">
            Should you break a small promise for a bigger collective benefit, or are some duties inviolable?
            Weigh real-world Tech, Medical, and Civic dilemmas across three classic moral lenses.
          </p>
          <div class="title-medallions">
            <div class="medallion-preview">
              <img src="${LENS_SPRITES.utilitarian}" alt="Utilitarian Balance Scales" />
              <span>Utilitarian</span>
              <small>Total Well-Being &amp; Outcomes</small>
            </div>
            <div class="medallion-preview">
              <img src="${LENS_SPRITES.kantian}" alt="Kantian Column and Law Tablet" />
              <span>Kantian Duty</span>
              <small>Universal Rules &amp; Respect</small>
            </div>
            <div class="medallion-preview">
              <img src="${LENS_SPRITES.virtue}" alt="Aristotelian Laurel and Compass" />
              <span>Virtue Ethics</span>
              <small>Character Habits &amp; Golden Mean</small>
            </div>
          </div>
          <div class="title-actions">
            <button class="btn btn-primary" data-action="start-tutorial" id="start-btn">
              ${hasProgress ? "Replay Guided Tutorial" : "Start Guided Table"}
            </button>
            <button class="btn btn-secondary" data-action="start-main">
              ${hasProgress ? "Continue Main Cases" : "Jump to 6 Main Cases"}
            </button>
            <button class="btn btn-pill" data-action="toggle-mute" aria-label="Toggle Sound">
              ${state.muted ? "Sound: Off" : "Sound: On"}
            </button>
          </div>
        </div>
      </div>
    `;
    }
    renderHud(state) {
      const stageLabel = state.screen === "tutorial" ? `Guided Tutorial ${state.tutorialStep}/3` : state.screen === "gameover" ? "Charter Complete" : `Case ${state.currentDilemmaIndex + 1} of ${MAIN_DILEMMAS.length}`;
      return `
      <header class="hud-bar">
        <div class="hud-left">
          <span class="hud-brand">Duty &amp; Outcome</span>
          <span class="hud-progress">${esc(stageLabel)}</span>
          <div class="hud-trust" title="Public Trust reflects community confidence in your ethical leadership">
            <span>Public Trust: ${state.player.publicTrust}%</span>
            <div class="trust-track">
              <div class="trust-fill" style="width:${Math.max(0, Math.min(100, state.player.publicTrust))}%"></div>
            </div>
          </div>
        </div>
        <div class="hud-actions">
          <button class="btn-pill" data-action="open-ledger">Ledger</button>
          <button class="btn-pill" data-action="open-glossary">Glossary</button>
          <button class="btn-pill" data-action="toggle-mute">${state.muted ? "Muted" : "Audio On"}</button>
        </div>
      </header>
    `;
    }
    renderBriefing(dilemma) {
      const agreementText = dilemma.frameworkAgreement === "agree" ? "Frameworks Agree" : dilemma.frameworkAgreement === "clash" ? "Sharp Framework Clash" : "Partial Tension";
      const conceptPills = dilemma.newConcepts.map((cid) => GLOSSARY_TERMS[cid]).filter(Boolean).map(
        (term) => `<button class="glossary-inline" data-action="open-glossary" data-value="${esc(term.id)}">? ${esc(term.term)}</button>`
      ).join(" ");
      return `
      <section class="briefing-card">
        <img class="briefing-emblem" src="${CATEGORY_EMBLEMS[dilemma.category]}" alt="${esc(dilemma.categoryLabel)}" />
        <div>
          <div class="briefing-meta">
            <span class="category-tag">${esc(dilemma.categoryLabel)}</span>
            <span class="agreement-chip ${dilemma.frameworkAgreement}">${agreementText}</span>
          </div>
          <h2>${esc(dilemma.title)}</h2>
          <p class="briefing-text">${esc(dilemma.briefing)}</p>
          <div class="stakeholder-row">
            <strong>Stakeholders:</strong>
            ${dilemma.stakeholders.map((s) => `<span class="stakeholder-pill">${esc(s)}</span>`).join("")}
            ${conceptPills ? `<span style="margin-left:6px"><strong>Key Terms:</strong> ${conceptPills}</span>` : ""}
          </div>
        </div>
      </section>
    `;
    }
    renderControlsStrip(state, dilemma) {
      const lenses = [
        { id: "utilitarian", name: "Utilitarian" },
        { id: "kantian", name: "Kantian" },
        { id: "virtue", name: "Virtue" }
      ];
      const lensButtons = lenses.map((l) => {
        const isActive = state.activeLenses[l.id];
        const isFocus = dilemma.tutorialLensFocus === l.id;
        return `
          <button
            class="lens-btn ${isActive ? `active-${l.id}` : ""}"
            data-action="toggle-lens"
            data-value="${l.id}"
            aria-pressed="${isActive}"
          >
            <img src="${LENS_SPRITES[l.id]}" alt="${l.name} lens" />
            <span>${l.name}${isFocus ? " \u2605" : ""}</span>
          </button>
        `;
      }).join("");
      const toolButtons = POLICY_TOOLS.map((tool) => {
        const unlocked = state.player.unlockedTools.includes(tool.id);
        const active = state.activeTools[tool.id];
        if (!unlocked) {
          return `
          <button class="tool-btn locked" disabled title="Unlocks after Case ${tool.unlockAfterCompleted}">
            \u{1F512} ${esc(tool.shortLabel)}
          </button>
        `;
        }
        return `
        <button
          class="tool-btn ${active ? "active" : ""}"
          data-action="toggle-tool"
          data-value="${tool.id}"
        >
          ${active ? "\u2713 " : ""}${esc(tool.shortLabel)}
        </button>
      `;
      }).join("");
      return `
      <div class="controls-strip">
        <div class="lens-group">
          ${lensButtons}
          <button
            class="lens-btn ${state.compareMode ? "compare-active" : ""}"
            data-action="toggle-compare"
            aria-pressed="${state.compareMode}"
          >
            <span>${state.compareMode ? "Hide Matrix" : "Compare All 3"}</span>
          </button>
        </div>
        <div class="tools-group">
          ${toolButtons}
        </div>
      </div>
    `;
    }
    renderVirtueHabitBuilder(state) {
      const chosen = state.player.chosenVirtues;
      return `
      <section class="habit-builder">
        <div class="habit-builder-head">
          <div>
            <strong class="serif" style="font-size:18px;color:var(--virtue)">Aristotelian Character Habit Builder</strong>
            <span style="font-size:13px;color:var(--slate-muted);margin-left:8px">
              Pick 2 Virtuous Traits (${chosen.length}/2 selected) to guide your Virtue Lens across all cases:
            </span>
          </div>
          <button class="glossary-inline" data-action="open-glossary" data-value="golden_mean">? What is the Golden Mean?</button>
        </div>
        <div class="habit-grid">
          ${VIRTUE_TRAITS.map((t) => {
        const isSelected = chosen.includes(t.id);
        return `
              <button class="trait-card ${isSelected ? "selected" : ""}" data-action="toggle-trait" data-value="${t.id}">
                <strong>${isSelected ? "\u2713 " : ""}${esc(t.name)}</strong>
                <small>${esc(t.plainMeaning)}</small>
                <small style="color:var(--virtue)">Mean between ${esc(t.deficiency)} &amp; ${esc(t.excess)}</small>
              </button>
            `;
      }).join("")}
        </div>
      </section>
    `;
    }
    renderCompareMatrix(dilemma) {
      return `
      <section class="compare-panel">
        <div class="compare-head">
          <strong class="serif" style="font-size:18px">Framework Comparison Matrix</strong>
          <span class="agreement-chip ${dilemma.frameworkAgreement}">${esc(dilemma.agreementSummary)}</span>
        </div>
        <div style="overflow-x:auto">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Choice</th>
                <th style="color:var(--util)">Utilitarian (Outcomes)</th>
                <th style="color:var(--kant)">Kantian (Duty)</th>
                <th style="color:var(--virtue)">Virtue (Character)</th>
              </tr>
            </thead>
            <tbody>
              ${dilemma.options.map(
        (opt) => `
                  <tr>
                    <td><strong>${esc(opt.label)}:</strong> ${esc(opt.shortTitle)}</td>
                    <td><span class="verdict-pill verdict-${opt.utilitarian.verdict}">${opt.utilitarian.verdict}</span><br/>${esc(opt.utilitarian.scoreLabel)}</td>
                    <td><span class="verdict-pill verdict-${opt.kantian.verdict}">${opt.kantian.verdict}</span><br/>${esc(opt.kantian.scoreLabel)}</td>
                    <td><span class="verdict-pill verdict-${opt.virtue.verdict}">${opt.virtue.verdict}</span><br/>${esc(opt.virtue.scoreLabel)}</td>
                  </tr>
                `
      ).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
    }
    renderOptions(state, dilemma) {
      return `
      <section class="options-grid">
        ${dilemma.options.map((opt) => this.renderOptionCard(state, opt)).join("")}
      </section>
    `;
    }
    renderOptionCard(state, opt) {
      const selected = state.selectedOptionId === opt.id;
      const matchedVirtues = opt.virtue.traits.filter((t) => state.player.chosenVirtues.includes(t));
      const lensHtml = [];
      if (state.activeLenses.utilitarian) {
        lensHtml.push(`
        <div class="readout-box readout-util">
          <div class="readout-top">
            <span>Utilitarian: ${esc(opt.utilitarian.scoreLabel)}</span>
            <span class="verdict-pill verdict-${opt.utilitarian.verdict}">${opt.utilitarian.verdict}</span>
          </div>
          <div>${esc(opt.utilitarian.summary)}</div>
        </div>
      `);
      }
      if (state.activeLenses.kantian) {
        lensHtml.push(`
        <div class="readout-box readout-kant">
          <div class="readout-top">
            <span>Kantian: ${esc(opt.kantian.scoreLabel)}</span>
            <span class="verdict-pill verdict-${opt.kantian.verdict}">${opt.kantian.verdict}</span>
          </div>
          <div>${esc(opt.kantian.summary)}</div>
        </div>
      `);
      }
      if (state.activeLenses.virtue) {
        const habitTag = matchedVirtues.length > 0 ? ` \xB7 Matches your ${matchedVirtues.map((v) => v[0].toUpperCase() + v.slice(1)).join(" & ")}` : "";
        lensHtml.push(`
        <div class="readout-box readout-virtue">
          <div class="readout-top">
            <span>Virtue: ${esc(opt.virtue.scoreLabel)}${esc(habitTag)}</span>
            <span class="verdict-pill verdict-${opt.virtue.verdict}">${opt.virtue.verdict}</span>
          </div>
          <div>${esc(opt.virtue.summary)}</div>
        </div>
      `);
      }
      const toolHtml = [];
      if (state.activeTools.impact_audit) {
        toolHtml.push(`
        <div class="tool-readout">
          <strong>Impact Audit</strong>
          <div><b>Helped:</b> ${esc(opt.toolData.impactAudit.helped)}</div>
          <div><b>Harmed:</b> ${esc(opt.toolData.impactAudit.harmed)}</div>
          <div><b>Long-Term:</b> ${esc(opt.toolData.impactAudit.longTerm)}</div>
        </div>
      `);
      }
      if (state.activeTools.duty_checklist) {
        const dc = opt.toolData.dutyChecklist;
        toolHtml.push(`
        <div class="tool-readout">
          <strong>Duty Checklist</strong>
          <div>Universal Law: ${dc.universalLaw ? "\u2713 Pass" : "\u2717 Fail"} \xB7 Respects Persons: ${dc.respectsPersons ? "\u2713 Pass" : "\u2717 Fail"} \xB7 Promise: ${dc.promiseKept ? "\u2713 Kept" : "\u2717 Broken"}</div>
          <div>${esc(dc.note)}</div>
        </div>
      `);
      }
      if (state.activeTools.character_reflection) {
        const cr = opt.toolData.characterReflection;
        toolHtml.push(`
        <div class="tool-readout">
          <strong>Character Reflection</strong>
          <div><b>Habit:</b> ${esc(cr.habitBuilt)} (${esc(cr.goldenMeanStatus)})</div>
          <div><b>Culture:</b> ${esc(cr.institutionalCulture)}</div>
        </div>
      `);
      }
      return `
      <div
        class="option-card ${selected ? "selected" : ""}"
        role="button"
        tabindex="0"
        data-action="select-option"
        data-value="${esc(opt.id)}"
      >
        <div class="option-header">
          <span class="option-badge">${esc(opt.label)}</span>
          ${selected ? '<img class="seal-indicator" src="assets/sprites/wax_seal.png" alt="Selected" />' : ""}
        </div>
        <h3>${esc(opt.shortTitle)}</h3>
        <p class="option-desc">${esc(opt.description)}</p>
        ${lensHtml.length > 0 ? `<div class="lens-readouts">${lensHtml.join("")}</div>` : '<div style="font-size:12.5px;color:var(--brass)">Toggle an Ethical Lens above to inspect this choice.</div>'}
        ${toolHtml.join("")}
      </div>
    `;
    }
    renderActionBar(state, dilemma) {
      const selectedOpt = dilemma.options.find((o) => o.id === state.selectedOptionId);
      const needsTraits = dilemma.tutorialStep === 3 && state.player.chosenVirtues.length < 2;
      const canRatify = Boolean(selectedOpt) && !needsTraits;
      let hint = "Toggle lenses to compare frameworks, then select an option card.";
      if (needsTraits) {
        hint = "First select 2 Virtuous Traits in the Habit Builder above, then pick your option.";
      } else if (selectedOpt) {
        hint = `Ready to stamp: ${selectedOpt.label} \u2014 "${selectedOpt.shortTitle}"`;
      }
      return `
      <footer class="action-bar">
        <div class="action-hint">${esc(hint)}</div>
        <button class="btn btn-seal" data-action="ratify" ${canRatify ? "" : "disabled"}>
          <img src="assets/sprites/wax_seal.png" alt="" style="width:22px;height:22px;object-fit:contain" />
          <span>Ratify with Seal</span>
        </button>
      </footer>
    `;
    }
    renderDebriefModal(state, dilemma) {
      const rec = state.debriefRecord;
      if (!rec) return "";
      const opt = dilemma.options.find((o) => o.id === rec.optionId);
      if (!opt) return "";
      const trustStr = rec.trustDelta >= 0 ? `+${rec.trustDelta}%` : `${rec.trustDelta}%`;
      const nextLabel = state.screen === "tutorial" ? state.tutorialStep < 3 ? `Next Tutorial Step (${state.tutorialStep + 1}/3)` : "Enter Main Ethics Table" : state.currentDilemmaIndex + 1 < MAIN_DILEMMAS.length ? `Next Case (${state.currentDilemmaIndex + 2}/${MAIN_DILEMMAS.length})` : "View Final Charter";
      return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">Treaty Decision Ratified</div>
          <h2>${esc(opt.shortTitle)}</h2>
          <p>${esc(opt.outcomeNarrative)}</p>
          <div class="debrief-grid">
            <div class="stat-tile">
              <div class="val" style="color:${rec.trustDelta >= 0 ? "var(--util)" : "var(--crimson)"}">${trustStr}</div>
              <div class="lbl">Public Trust Shift</div>
            </div>
            <div class="stat-tile">
              <div class="val">${rec.alignedFrameworks.length}/3</div>
              <div class="lbl">Frameworks Aligned</div>
            </div>
            <div class="stat-tile">
              <div class="val">${state.player.publicTrust}%</div>
              <div class="lbl">Total Public Trust</div>
            </div>
          </div>
          <div class="concept-box">
            <strong>Where the Frameworks Stood:</strong>
            <div style="margin-top:4px;font-size:13.5px">${esc(dilemma.agreementSummary)}</div>
            <div class="concept-example"><b>Real-World Connection:</b> ${esc(opt.realWorldConnection)}</div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" data-action="next-dilemma">${esc(nextLabel)}</button>
          </div>
        </div>
      </div>
    `;
    }
    renderFinalCharter(state) {
      const arch = getPhilosopherArchetype(state);
      const clashes = state.history.filter((h) => h.agreementType === "clash").length;
      const agrees = state.history.filter((h) => h.agreementType === "agree").length;
      return `
      <div class="table-workspace" style="justify-content:center">
        <div class="title-plaque" style="margin:0 auto;max-width:740px;text-align:left">
          <div class="title-kicker">Session Complete \xB7 Philosopher's Charter</div>
          <h2 style="font-size:32px;margin-bottom:6px">${esc(arch.title)}</h2>
          <p style="margin-top:0;color:var(--slate-muted)">${esc(arch.desc)}</p>
          <div class="debrief-grid">
            <div class="stat-tile">
              <div class="val">${state.player.publicTrust}%</div>
              <div class="lbl">Final Public Trust</div>
            </div>
            <div class="stat-tile">
              <div class="val" style="color:var(--util)">${state.player.alignment.utilitarian}</div>
              <div class="lbl">Utilitarian Matches</div>
            </div>
            <div class="stat-tile">
              <div class="val" style="color:var(--kant)">${state.player.alignment.kantian}</div>
              <div class="lbl">Kantian Matches</div>
            </div>
            <div class="stat-tile">
              <div class="val" style="color:var(--virtue)">${state.player.alignment.virtue}</div>
              <div class="lbl">Virtue Matches</div>
            </div>
          </div>
          <div class="concept-box">
            <strong>Frameworks in Action (${state.history.length} Decisions Recorded):</strong>
            <div style="margin-top:4px;font-size:14px">
              You navigated <b>${clashes} sharp framework clashes</b> and <b>${agrees} consensus cases</b>,
              guiding decisions with your chosen virtues:
              <b>${state.player.chosenVirtues.map((v) => v[0].toUpperCase() + v.slice(1)).join(" & ") || "Balanced Inquiry"}</b>.
            </div>
          </div>
          <div class="modal-footer" style="justify-content:flex-start">
            <button class="btn btn-primary" data-action="restart-all">Play New Session</button>
            <button class="btn btn-secondary" data-action="open-ledger">Inspect Full Ledger</button>
            <button class="btn btn-secondary" data-action="open-glossary">Review Glossary</button>
          </div>
        </div>
      </div>
    `;
    }
    renderPopup(state) {
      const popup = state.popup;
      if (!popup) return "";
      if (popup.kind === "concept" && popup.conceptIds && popup.conceptIds.length > 0) {
        const items = popup.conceptIds.map((id) => GLOSSARY_TERMS[id]).filter(Boolean).map(
          (t) => `
          <div class="concept-box">
            <strong>${esc(t.term)}</strong> <span style="color:var(--brass);font-size:12.5px">(${esc(t.shortTag)})</span>
            <div style="margin-top:4px">${esc(t.plainDefinition)}</div>
            <div class="concept-example"><b>Everyday Example:</b> ${esc(t.everydayExample)}</div>
          </div>
        `
        ).join("");
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">Plain-Language Concept Guide</div>
            <h2>New Idea on the Table</h2>
            ${items}
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Got It \u2014 Continue</button>
            </div>
          </div>
        </div>
      `;
      }
      if (popup.kind === "tool_unlock" && popup.toolId) {
        const tool = POLICY_TOOLS.find((t) => t.id === popup.toolId);
        if (!tool) return "";
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">Real-World Policy Tool Unlocked</div>
            <h2>${esc(tool.name)}</h2>
            <div class="concept-box">
              <strong>How It Works:</strong>
              <div style="margin-top:4px">${esc(tool.plainDescription)}</div>
              <div class="concept-example"><b>In Real Life:</b> ${esc(tool.realWorldWorkflow)}</div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Activate Tool on Table</button>
            </div>
          </div>
        </div>
      `;
      }
      if (popup.kind === "glossary") {
        const terms = Object.values(GLOSSARY_TERMS);
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">K\u201312 &amp; Family Plain-Language Reference</div>
            <h2>Applied-Ethics Glossary</h2>
            <div class="glossary-list">
              ${terms.map(
          (t) => `
                  <div class="concept-box" style="${popup.highlightTermId === t.id ? "border-left-color:var(--crimson);background:#fff8ec" : ""}">
                    <strong>${esc(t.term)}</strong> <span style="color:var(--brass);font-size:12px">\xB7 ${esc(t.shortTag)}</span>
                    <div style="margin-top:4px;font-size:14px">${esc(t.plainDefinition)}</div>
                    <div class="concept-example"><b>Example:</b> ${esc(t.everydayExample)}</div>
                  </div>
                `
        ).join("")}
            </div>
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Close Glossary</button>
            </div>
          </div>
        </div>
      `;
      }
      if (popup.kind === "ledger") {
        const arch = getPhilosopherArchetype(state);
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">Philosopher's Ledger</div>
            <h2>${esc(arch.title)}</h2>
            <div class="debrief-grid">
              <div class="stat-tile"><div class="val">${state.player.publicTrust}%</div><div class="lbl">Public Trust</div></div>
              <div class="stat-tile"><div class="val" style="color:var(--util)">${state.player.alignment.utilitarian}</div><div class="lbl">Utilitarian</div></div>
              <div class="stat-tile"><div class="val" style="color:var(--kant)">${state.player.alignment.kantian}</div><div class="lbl">Kantian</div></div>
              <div class="stat-tile"><div class="val" style="color:var(--virtue)">${state.player.alignment.virtue}</div><div class="lbl">Virtue</div></div>
            </div>
            <div style="font-size:13.5px;margin-bottom:8px">
              <b>Chosen Virtuous Habits:</b>
              ${state.player.chosenVirtues.length > 0 ? state.player.chosenVirtues.map((v) => v[0].toUpperCase() + v.slice(1)).join(", ") : "Not yet chosen (Tutorial Step 3)"}
            </div>
            ${state.history.length === 0 ? '<p style="color:var(--slate-muted)">No treaty decisions ratified yet.</p>' : state.history.map(
          (h) => `
                      <div class="concept-box" style="margin:6px 0;padding:8px 12px">
                        <strong>${esc(h.dilemmaTitle)}</strong> \u2192 ${esc(h.optionTitle)}
                        <div style="font-size:12.5px;color:var(--slate-muted)">Trust ${h.trustDelta >= 0 ? "+" : ""}${h.trustDelta}% \xB7 Aligned: ${h.alignedFrameworks.join(", ") || "None"}</div>
                      </div>
                    `
        ).join("")}
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Close Ledger</button>
            </div>
          </div>
        </div>
      `;
      }
      return "";
    }
  };

  // src/main.ts
  var SAVE_KEY = "duty_outcome_ledger_v1";
  var DEFAULT_LEDGER = {
    schemaVersion: 1,
    tutorialCompleted: false,
    chosenVirtues: ["honesty", "courage"],
    currentDilemmaIndex: 0,
    publicTrust: 65,
    alignment: { utilitarian: 0, kantian: 0, virtue: 0 },
    unlockedTools: [],
    seenConcepts: [],
    history: [],
    sessionsCompleted: 0,
    bestPublicTrust: 65
  };
  function sanitizeLedger(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_LEDGER);
    const obj = raw;
    const align = obj.alignment && typeof obj.alignment === "object" ? obj.alignment : DEFAULT_LEDGER.alignment;
    return {
      schemaVersion: 1,
      tutorialCompleted: Boolean(obj.tutorialCompleted),
      chosenVirtues: Array.isArray(obj.chosenVirtues) && obj.chosenVirtues.length > 0 ? obj.chosenVirtues.slice(0, 2) : [...DEFAULT_LEDGER.chosenVirtues],
      currentDilemmaIndex: typeof obj.currentDilemmaIndex === "number" && Number.isFinite(obj.currentDilemmaIndex) ? Math.max(0, Math.min(MAIN_DILEMMAS.length - 1, Math.floor(obj.currentDilemmaIndex))) : 0,
      publicTrust: typeof obj.publicTrust === "number" && Number.isFinite(obj.publicTrust) ? Math.max(0, Math.min(100, Math.round(obj.publicTrust))) : DEFAULT_LEDGER.publicTrust,
      alignment: {
        utilitarian: Number.isFinite(align.utilitarian) ? align.utilitarian : 0,
        kantian: Number.isFinite(align.kantian) ? align.kantian : 0,
        virtue: Number.isFinite(align.virtue) ? align.virtue : 0
      },
      unlockedTools: Array.isArray(obj.unlockedTools) ? obj.unlockedTools : [],
      seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts : [],
      history: Array.isArray(obj.history) ? obj.history : [],
      sessionsCompleted: Number.isFinite(obj.sessionsCompleted) ? obj.sessionsCompleted : 0,
      bestPublicTrust: Number.isFinite(obj.bestPublicTrust) ? obj.bestPublicTrust : 65
    };
  }
  var DutyAndOutcomeGame = class {
    backdrop;
    sound;
    ui;
    state;
    ledger = structuredClone(DEFAULT_LEDGER);
    paused = false;
    rafId = 0;
    lastTs = 0;
    constructor() {
      const canvas = document.getElementById("table-canvas");
      const appLayer = document.getElementById("app-layer");
      this.backdrop = new TableBackdrop(canvas);
      this.sound = new SoundController();
      this.state = {
        screen: "title",
        score: 65,
        lives: MAIN_DILEMMAS.length,
        player: {
          publicTrust: 65,
          alignment: { utilitarian: 0, kantian: 0, virtue: 0 },
          chosenVirtues: ["honesty", "courage"],
          unlockedTools: []
        },
        tutorialStep: 1,
        tutorialCompleted: false,
        currentDilemmaIndex: 0,
        activeLenses: { utilitarian: true, kantian: false, virtue: false },
        compareMode: false,
        activeTools: {
          impact_audit: false,
          duty_checklist: false,
          character_reflection: false
        },
        selectedOptionId: null,
        debriefRecord: null,
        popup: null,
        seenConcepts: [],
        history: [],
        muted: this.sound.isMuted(),
        ready: false
      };
      this.ui = new UIRenderer(appLayer, {
        onStartTutorial: () => this.startTutorial(),
        onStartMainCases: () => this.startMainCases(),
        onToggleLens: (l) => this.toggleLens(l),
        onToggleCompare: () => this.toggleCompare(),
        onToggleTool: (t) => this.toggleTool(t),
        onToggleVirtueTrait: (tr) => this.toggleVirtueTrait(tr),
        onSelectOption: (id) => this.selectOption(id),
        onRatify: () => this.ratifySelection(),
        onNextDilemma: () => this.nextDilemma(),
        onOpenGlossary: (termId) => this.openGlossary(termId),
        onOpenLedger: () => this.openLedger(),
        onDismissPopup: () => this.dismissPopup(),
        onToggleMute: () => this.toggleMute(),
        onRestartAll: () => this.restartAll()
      });
      this.bindGlobalInputs();
      this.registerWindowHandle();
      void this.init();
    }
    async init() {
      await Promise.allSettled([
        this.sound.preload(),
        document.fonts?.ready ?? Promise.resolve(),
        this.hydrateSave()
      ]);
      this.state.ready = true;
      this.render();
      this.lastTs = performance.now();
      this.loop(this.lastTs);
      registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
        intervalMs: 12e3
      });
    }
    async hydrateSave() {
      const loaded = await loadState(SAVE_KEY, DEFAULT_LEDGER);
      this.ledger = sanitizeLedger(loaded);
      this.state.tutorialCompleted = this.ledger.tutorialCompleted;
      this.state.currentDilemmaIndex = this.ledger.currentDilemmaIndex;
      this.state.player.publicTrust = this.ledger.publicTrust;
      this.state.score = this.ledger.publicTrust;
      this.state.player.alignment = { ...this.ledger.alignment };
      this.state.player.chosenVirtues = [...this.ledger.chosenVirtues];
      this.state.player.unlockedTools = [...this.ledger.unlockedTools];
      this.state.seenConcepts = [...this.ledger.seenConcepts];
      this.state.history = [...this.ledger.history];
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        tutorialCompleted: this.state.tutorialCompleted,
        chosenVirtues: [...this.state.player.chosenVirtues],
        currentDilemmaIndex: this.state.currentDilemmaIndex,
        publicTrust: this.state.player.publicTrust,
        alignment: { ...this.state.player.alignment },
        unlockedTools: [...this.state.player.unlockedTools],
        seenConcepts: [...this.state.seenConcepts],
        history: [...this.state.history],
        sessionsCompleted: this.ledger.sessionsCompleted,
        bestPublicTrust: Math.max(this.ledger.bestPublicTrust, this.state.player.publicTrust)
      };
    }
    persist() {
      void saveState(SAVE_KEY, this.buildSaveSnapshot());
    }
    bindGlobalInputs() {
      const unlockOnce = () => {
        this.sound.unlockAndStartBgm();
      };
      window.addEventListener("pointerdown", unlockOnce, { passive: true });
      window.addEventListener("keydown", (e) => {
        this.sound.unlockAndStartBgm();
        if (e.key === "m" || e.key === "M") {
          this.toggleMute();
          return;
        }
        if (e.key === "Escape" && this.state.popup) {
          this.dismissPopup();
          return;
        }
        if (this.state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          this.startTutorial();
          return;
        }
        if (this.state.popup && e.key === "Enter") {
          this.dismissPopup();
          return;
        }
        if (this.state.debriefRecord && e.key === "Enter") {
          this.nextDilemma();
          return;
        }
        if (this.state.screen === "tutorial" || this.state.screen === "playing") {
          if (e.key === "u" || e.key === "U") this.toggleLens("utilitarian");
          else if (e.key === "k" || e.key === "K") this.toggleLens("kantian");
          else if (e.key === "v" || e.key === "V") this.toggleLens("virtue");
          else if (e.key === "c" || e.key === "C") this.toggleCompare();
          else if (e.key === "1" || e.key === "2" || e.key === "3") {
            const dilemma = this.getActiveDilemma();
            const idx = Number(e.key) - 1;
            if (dilemma.options[idx]) {
              this.selectOption(dilemma.options[idx].id);
            }
          } else if (e.key === "Enter" && this.state.selectedOptionId) {
            this.ratifySelection();
          }
        }
      });
    }
    getActiveDilemma() {
      if (this.state.screen === "tutorial") {
        return TUTORIAL_DILEMMAS[Math.max(0, Math.min(TUTORIAL_DILEMMAS.length - 1, this.state.tutorialStep - 1))];
      }
      return MAIN_DILEMMAS[Math.max(0, Math.min(MAIN_DILEMMAS.length - 1, this.state.currentDilemmaIndex))];
    }
    triggerNewConceptsFor(dilemma) {
      const unseen = dilemma.newConcepts.filter((c) => !this.state.seenConcepts.includes(c));
      if (unseen.length > 0) {
        this.state.seenConcepts.push(...unseen);
        this.state.popup = { kind: "concept", conceptIds: unseen };
        this.sound.play("chime");
      }
    }
    startTutorial() {
      this.sound.unlockAndStartBgm();
      this.sound.play("card");
      this.state.screen = "tutorial";
      this.state.tutorialStep = 1;
      this.state.selectedOptionId = null;
      this.state.debriefRecord = null;
      this.state.compareMode = false;
      this.state.activeLenses = { utilitarian: true, kantian: false, virtue: false };
      this.backdrop.setActiveLenses(this.state.activeLenses);
      this.backdrop.triggerLensPulse("utilitarian");
      this.triggerNewConceptsFor(TUTORIAL_DILEMMAS[0]);
      this.render();
    }
    startMainCases() {
      this.sound.unlockAndStartBgm();
      this.sound.play("card");
      this.state.screen = "playing";
      this.state.selectedOptionId = null;
      this.state.debriefRecord = null;
      this.state.activeLenses = { utilitarian: true, kantian: true, virtue: true };
      this.backdrop.setActiveLenses(this.state.activeLenses);
      if (!this.state.player.unlockedTools.includes("impact_audit")) {
        this.state.player.unlockedTools.push("impact_audit");
        this.state.activeTools.impact_audit = true;
        this.state.popup = { kind: "tool_unlock", toolId: "impact_audit" };
        this.sound.play("unlock");
      } else {
        this.triggerNewConceptsFor(this.getActiveDilemma());
      }
      this.render();
    }
    toggleLens(lens) {
      this.sound.unlockAndStartBgm();
      this.state.activeLenses[lens] = !this.state.activeLenses[lens];
      this.backdrop.setActiveLenses(this.state.activeLenses);
      if (this.state.activeLenses[lens]) {
        this.backdrop.triggerLensPulse(lens);
      }
      this.sound.play("lens", lens === "utilitarian" ? 1 : lens === "kantian" ? 0.92 : 1.08);
      this.render();
    }
    toggleCompare() {
      this.sound.unlockAndStartBgm();
      this.state.compareMode = !this.state.compareMode;
      if (this.state.compareMode) {
        const dilemma = this.getActiveDilemma();
        this.sound.play(dilemma.frameworkAgreement === "clash" ? "clash" : "agree");
      } else {
        this.sound.play("card");
      }
      this.render();
    }
    toggleTool(tool) {
      if (!this.state.player.unlockedTools.includes(tool)) return;
      this.sound.unlockAndStartBgm();
      this.state.activeTools[tool] = !this.state.activeTools[tool];
      this.sound.play("card", 1.08);
      this.render();
    }
    toggleVirtueTrait(trait) {
      this.sound.unlockAndStartBgm();
      const list = this.state.player.chosenVirtues;
      const idx = list.indexOf(trait);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        if (list.length >= 2) {
          list.shift();
        }
        list.push(trait);
      }
      this.sound.play("lens", 1.12);
      this.persist();
      this.render();
    }
    selectOption(optionId) {
      this.sound.unlockAndStartBgm();
      this.state.selectedOptionId = optionId;
      this.sound.play("card");
      this.render();
    }
    ratifySelection() {
      const dilemma = this.getActiveDilemma();
      const opt = dilemma.options.find((o) => o.id === this.state.selectedOptionId);
      if (!opt) return;
      if (dilemma.tutorialStep === 3 && this.state.player.chosenVirtues.length < 2) return;
      this.sound.unlockAndStartBgm();
      this.sound.play("seal");
      this.backdrop.triggerSealBurst();
      const aligned = [];
      const clashed = [];
      ["utilitarian", "kantian", "virtue"].forEach((fw) => {
        if (opt[fw].verdict === "favored") {
          aligned.push(fw);
          this.state.player.alignment[fw] += 1;
        } else if (opt[fw].verdict === "opposed") {
          clashed.push(fw);
        }
      });
      this.state.player.publicTrust = Math.max(
        0,
        Math.min(100, this.state.player.publicTrust + opt.trustDelta)
      );
      this.state.score = this.state.player.publicTrust;
      const record = {
        dilemmaId: dilemma.id,
        dilemmaTitle: dilemma.title,
        category: dilemma.category,
        optionId: opt.id,
        optionTitle: opt.shortTitle,
        trustDelta: opt.trustDelta,
        alignedFrameworks: aligned,
        clashedFrameworks: clashed,
        agreementType: dilemma.frameworkAgreement
      };
      this.state.history.push(record);
      this.state.debriefRecord = record;
      this.persist();
      this.render();
    }
    nextDilemma() {
      this.sound.unlockAndStartBgm();
      this.sound.play("card");
      this.state.debriefRecord = null;
      this.state.selectedOptionId = null;
      this.state.compareMode = false;
      if (this.state.screen === "tutorial") {
        if (this.state.tutorialStep < 3) {
          this.state.tutorialStep = this.state.tutorialStep + 1;
          if (this.state.tutorialStep === 2) {
            this.state.activeLenses = { utilitarian: true, kantian: true, virtue: false };
            this.backdrop.triggerLensPulse("kantian");
          } else if (this.state.tutorialStep === 3) {
            this.state.activeLenses = { utilitarian: false, kantian: false, virtue: true };
            this.backdrop.triggerLensPulse("virtue");
          }
          this.backdrop.setActiveLenses(this.state.activeLenses);
          this.triggerNewConceptsFor(TUTORIAL_DILEMMAS[this.state.tutorialStep - 1]);
          this.render();
          return;
        }
        this.state.tutorialCompleted = true;
        this.state.currentDilemmaIndex = 0;
        this.state.lives = MAIN_DILEMMAS.length;
        this.persist();
        this.startMainCases();
        return;
      }
      const completedMainCount = this.state.currentDilemmaIndex + 1;
      if (completedMainCount >= MAIN_DILEMMAS.length) {
        this.state.screen = "gameover";
        this.state.lives = 0;
        this.ledger.sessionsCompleted += 1;
        this.sound.play("agree");
        this.persist();
        this.render();
        return;
      }
      this.state.currentDilemmaIndex = completedMainCount;
      this.state.lives = MAIN_DILEMMAS.length - completedMainCount;
      const newlyUnlocked = POLICY_TOOLS.find(
        (t) => t.unlockAfterCompleted === completedMainCount && !this.state.player.unlockedTools.includes(t.id)
      );
      if (newlyUnlocked) {
        this.state.player.unlockedTools.push(newlyUnlocked.id);
        this.state.activeTools[newlyUnlocked.id] = true;
        this.state.popup = { kind: "tool_unlock", toolId: newlyUnlocked.id };
        this.sound.play("unlock");
      } else {
        this.triggerNewConceptsFor(MAIN_DILEMMAS[this.state.currentDilemmaIndex]);
      }
      this.persist();
      this.render();
    }
    openGlossary(termId) {
      this.sound.unlockAndStartBgm();
      this.sound.play("chime");
      this.state.popup = { kind: "glossary", highlightTermId: termId };
      this.render();
    }
    openLedger() {
      this.sound.unlockAndStartBgm();
      this.sound.play("card");
      this.state.popup = { kind: "ledger" };
      this.render();
    }
    dismissPopup() {
      this.sound.unlockAndStartBgm();
      this.sound.play("card", 0.96);
      const wasToolUnlock = this.state.popup?.kind === "tool_unlock";
      this.state.popup = null;
      if (wasToolUnlock && (this.state.screen === "playing" || this.state.screen === "tutorial")) {
        this.triggerNewConceptsFor(this.getActiveDilemma());
      }
      this.render();
    }
    toggleMute() {
      this.state.muted = this.sound.toggleMute();
      this.render();
    }
    restartAll() {
      this.sound.unlockAndStartBgm();
      this.sound.play("card");
      this.state.player.publicTrust = 65;
      this.state.score = 65;
      this.state.player.alignment = { utilitarian: 0, kantian: 0, virtue: 0 };
      this.state.currentDilemmaIndex = 0;
      this.state.lives = MAIN_DILEMMAS.length;
      this.state.history = [];
      this.state.debriefRecord = null;
      this.state.selectedOptionId = null;
      this.state.popup = null;
      this.state.screen = "playing";
      this.persist();
      this.render();
    }
    render() {
      this.ui.render(this.state);
    }
    loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1e3));
      this.lastTs = ts;
      if (!this.paused) {
        this.backdrop.update(dt);
        this.backdrop.render();
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    registerWindowHandle() {
      const handle = {
        state: this.state,
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.backdrop.update(dt);
          }
          this.backdrop.render();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastTs = performance.now();
        },
        startTutorial: () => this.startTutorial(),
        startMainCases: () => this.startMainCases(),
        toggleLens: (l) => this.toggleLens(l),
        selectOption: (id) => this.selectOption(id),
        ratifySelection: () => this.ratifySelection(),
        dismissPopup: () => this.dismissPopup(),
        nextDilemma: () => this.nextDilemma()
      };
      window.game = handle;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.backdrop.dispose();
      this.sound.dispose();
    }
  };
  new DutyAndOutcomeGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9Tb3VuZENvbnRyb2xsZXIudHMiLCAiLi4vc3JjL2NhbnZhcy9UYWJsZUJhY2tkcm9wLnRzIiwgIi4uL3NyYy9kYXRhL2RpbGVtbWFzLnRzIiwgIi4uL3NyYy9kYXRhL2dsb3NzYXJ5LnRzIiwgIi4uL3NyYy91aS9SZW5kZXJlci50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPSAnY2FyZCcgfCAnbGVucycgfCAnc2VhbCcgfCAnY2hpbWUnIHwgJ2FncmVlJyB8ICdjbGFzaCcgfCAndW5sb2NrJztcblxuZXhwb3J0IGNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdkdXR5X291dGNvbWVfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV90cmVhdHkubXAzJyxcbiAgICAgICAgY2FyZDogJ2Fzc2V0cy9hdWRpby9zZnhfY2FyZC53YXYnLFxuICAgICAgICBsZW5zOiAnYXNzZXRzL2F1ZGlvL3NmeF9sZW5zLndhdicsXG4gICAgICAgIHNlYWw6ICdhc3NldHMvYXVkaW8vc2Z4X3NlYWwud2F2JyxcbiAgICAgICAgY2hpbWU6ICdhc3NldHMvYXVkaW8vc2Z4X2NoaW1lLndhdicsXG4gICAgICAgIGFncmVlOiAnYXNzZXRzL2F1ZGlvL3NmeF9hZ3JlZS53YXYnLFxuICAgICAgICBjbGFzaDogJ2Fzc2V0cy9hdWRpby9zZnhfY2xhc2gud2F2JyxcbiAgICAgICAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF91bmxvY2sud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1ZGlvIGxvYWQgZXJyb3JzIGluIGhlYWRsZXNzIG9yIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXksIHJhdGUgPSAxKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgeyByYXRlLCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEZyYW1ld29ya0lkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUmlwcGxlV2F2ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmNvbnN0IEZSQU1FV09SS19DT0xPUlM6IFJlY29yZDxGcmFtZXdvcmtJZCwgc3RyaW5nPiA9IHtcbiAgdXRpbGl0YXJpYW46ICdyZ2JhKDI2LCAxMjIsIDg2LCAwLjM2KScsXG4gIGthbnRpYW46ICdyZ2JhKDM0LCA3OCwgMTUyLCAwLjM2KScsXG4gIHZpcnR1ZTogJ3JnYmEoMTg2LCA5OCwgMzgsIDAuMzYpJyxcbn07XG5cbmV4cG9ydCBjbGFzcyBUYWJsZUJhY2tkcm9wIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIG1vdGVzOiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgcmlwcGxlczogUmlwcGxlV2F2ZVtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlTGVuc2VzOiBSZWNvcmQ8RnJhbWV3b3JrSWQsIGJvb2xlYW4+ID0ge1xuICAgIHV0aWxpdGFyaWFuOiBmYWxzZSxcbiAgICBrYW50aWFuOiBmYWxzZSxcbiAgICB2aXJ0dWU6IGZhbHNlLFxuICB9O1xuICBwcml2YXRlIG9uUmVzaXplQm91bmQ6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvdHJlYXR5X3RhYmxlLnBuZyc7XG5cbiAgICB0aGlzLmluaXRNb3RlcygpO1xuICAgIHRoaXMucmVzaXplKCk7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0TW90ZXMoKTogdm9pZCB7XG4gICAgdGhpcy5tb3RlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjg7IGkrKykge1xuICAgICAgdGhpcy5tb3Rlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcjogMS4yICsgTWF0aC5yYW5kb20oKSAqIDIuNCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDA4LFxuICAgICAgICB2eTogLTAuMDA0IC0gTWF0aC5yYW5kb20oKSAqIDAuMDA4LFxuICAgICAgICBhbHBoYTogMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwO1xuICAgIHRoaXMuaGVpZ2h0ID0gd2luZG93LmlubmVySGVpZ2h0IHx8IDcyMDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICBwdWJsaWMgc2V0QWN0aXZlTGVuc2VzKGxlbnNlczogUmVjb3JkPEZyYW1ld29ya0lkLCBib29sZWFuPik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTGVuc2VzID0geyAuLi5sZW5zZXMgfTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTGVuc1B1bHNlKGxlbnM6IEZyYW1ld29ya0lkKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjU7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIHJhZGl1czogMjQsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNTUsXG4gICAgICBjb2xvcjogRlJBTUVXT1JLX0NPTE9SU1tsZW5zXSxcbiAgICAgIGFscGhhOiAwLjY1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTZWFsQnVyc3QoKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjUyO1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKFxuICAgICAge1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHJhZGl1czogMTYsXG4gICAgICAgIG1heFJhZGl1czogTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC40OCxcbiAgICAgICAgY29sb3I6ICdyZ2JhKDE1NSwgMzUsIDQyLCAwLjQ1KScsXG4gICAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICByYWRpdXM6IDgsXG4gICAgICAgIG1heFJhZGl1czogTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4zNCxcbiAgICAgICAgY29sb3I6ICdyZ2JhKDE5NiwgMTU0LCA2OCwgMC41KScsXG4gICAgICAgIGFscGhhOiAwLjksXG4gICAgICB9XG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWQ7XG5cbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgbS54ICs9IG0udnggKiBjbGFtcGVkO1xuICAgICAgbS55ICs9IG0udnkgKiBjbGFtcGVkO1xuICAgICAgaWYgKG0ueSA8IC0wLjAyKSB7XG4gICAgICAgIG0ueSA9IDEuMDI7XG4gICAgICAgIG0ueCA9IE1hdGgucmFuZG9tKCk7XG4gICAgICB9XG4gICAgICBpZiAobS54IDwgLTAuMDIpIG0ueCA9IDEuMDI7XG4gICAgICBpZiAobS54ID4gMS4wMikgbS54ID0gLTAuMDI7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmlwcGxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcnAgPSB0aGlzLnJpcHBsZXNbaV07XG4gICAgICBycC5yYWRpdXMgKz0gKHJwLm1heFJhZGl1cyAtIHJwLnJhZGl1cykgKiBNYXRoLm1pbigxLCBjbGFtcGVkICogMy42KSArIDkwICogY2xhbXBlZDtcbiAgICAgIHJwLmFscGhhIC09IGNsYW1wZWQgKiAxLjE7XG4gICAgICBpZiAocnAuYWxwaGEgPD0gMC4wMSB8fCBycC5yYWRpdXMgPj0gcnAubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gV2FybSBtYXJibGUgYmFzZSBmYWxsYmFja1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2YzZWVlNCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIERyYXcgZ2VuZXJhdGVkIGRpcGxvbWFjeSB0cmVhdHkgdGFibGUgYmFja2dyb3VuZCAoY292ZXIgbW9kZSlcbiAgICBpZiAodGhpcy5iZ0xvYWRlZCAmJiB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IGl3ID0gdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGg7XG4gICAgICBjb25zdCBpaCA9IHRoaXMuYmdJbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy53aWR0aCAvIGl3LCB0aGlzLmhlaWdodCAvIGloKTtcbiAgICAgIGNvbnN0IGR3ID0gaXcgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaWggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGR4ID0gKHRoaXMud2lkdGggLSBkdykgKiAwLjU7XG4gICAgICBjb25zdCBkeSA9ICh0aGlzLmhlaWdodCAtIGRoKSAqIDAuNTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgZHgsIGR5LCBkdywgZGgpO1xuICAgIH1cblxuICAgIC8vIFNvZnQgbXVzZXVtIHZpZ25ldHRlIGZvciBmb3JlZ3JvdW5kIGNhcmQgcmVhZGFiaWxpdHlcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNTtcbiAgICBjb25zdCBtYXhSID0gTWF0aC5oeXBvdChjeCwgY3kpO1xuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIG1heFIgKiAwLjI1LCBjeCwgY3ksIG1heFIpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjUyLCAyNDksIDI0MiwgMC4xNCknKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI2LCAzNiwgNTIsIDAuMjIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHZpZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIHNsb3ctcm90YXRpbmcgYnJhc3MgaW5mb2dyYXBoaWMgY29tcGFzcyByaW5ncyBpbiBjZW50ZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICBjb25zdCByaW5nUiA9IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMzQ7XG4gICAgY3R4LnJvdGF0ZSh0aGlzLmVsYXBzZWQgKiAwLjAzNSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTc2LCAxMzgsIDY2LCAwLjE2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LnNldExpbmVEYXNoKFs4LCAxMl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJpbmdSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnJvdGF0ZSgtdGhpcy5lbGFwc2VkICogMC4wNik7XG4gICAgY3R4LnNldExpbmVEYXNoKFszLCA5XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNDIsIDYyLCA4NiwgMC4xMyknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJpbmdSICogMC44MiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBTdWJ0bGUgYWN0aXZlLWxlbnMgaGFsbyBnbG93IGFsb25nIHRvcCBlZGdlXG4gICAgY29uc3QgYWN0aXZlTGlzdCA9IChbJ3V0aWxpdGFyaWFuJywgJ2thbnRpYW4nLCAndmlydHVlJ10gYXMgRnJhbWV3b3JrSWRbXSkuZmlsdGVyKFxuICAgICAgKGspID0+IHRoaXMuYWN0aXZlTGVuc2VzW2tdXG4gICAgKTtcbiAgICBpZiAoYWN0aXZlTGlzdC5sZW5ndGggPiAwKSB7XG4gICAgICBhY3RpdmVMaXN0LmZvckVhY2goKGxlbnMsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBmcmFjID0gKGlkeCArIDEpIC8gKGFjdGl2ZUxpc3QubGVuZ3RoICsgMSk7XG4gICAgICAgIGNvbnN0IGd4ID0gdGhpcy53aWR0aCAqIGZyYWM7XG4gICAgICAgIGNvbnN0IGd5ID0gdGhpcy5oZWlnaHQgKiAwLjE4O1xuICAgICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGd4LCBneSwgMTAsIGd4LCBneSwgTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4zOCk7XG4gICAgICAgIGcuYWRkQ29sb3JTdG9wKDAsIEZSQU1FV09SS19DT0xPUlNbbGVuc10pO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTUsMjU1LDI1NSwwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEFuaW1hdGVkIHJpcHBsZXMgZnJvbSBsZW5zIHRvZ2dsZXMgJiB3YXggc2VhbCBzdGFtcHNcbiAgICBmb3IgKGNvbnN0IHJwIG9mIHRoaXMucmlwcGxlcykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIHJwLmFscGhhKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHJwLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHJwLngsIHJwLnksIHJwLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBGbG9hdGluZyBzdW5saXQgbWFyYmxlIGR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgY29uc3Qgc2hpbW1lciA9IDAuNiArIDAuNCAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNCArIG0ucGhhc2UpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDE5NiwgMTYwLCA4OCwgJHsobS5hbHBoYSAqIHNoaW1tZXIpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG0ueCAqIHRoaXMud2lkdGgsIG0ueSAqIHRoaXMuaGVpZ2h0LCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBEaWxlbW1hIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfRElMRU1NQVM6IERpbGVtbWFbXSA9IFtcbiAge1xuICAgIGlkOiAndHV0XzFfdXRpbGl0YXJpYW4nLFxuICAgIGluZGV4OiAwLFxuICAgIGlzVHV0b3JpYWw6IHRydWUsXG4gICAgdHV0b3JpYWxTdGVwOiAxLFxuICAgIHR1dG9yaWFsTGVuc0ZvY3VzOiAndXRpbGl0YXJpYW4nLFxuICAgIGNhdGVnb3J5OiAndGVjaCcsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ1R1dG9yaWFsIDEgXHUwMEI3IFV0aWxpdGFyaWFuIExlbnMnLFxuICAgIHRpdGxlOiAnVGhlIFJhaW55IENyb3Nzd2FsaycsXG4gICAgc3VidGl0bGU6ICdBdXRvbm9tb3VzLUNhciBSb3V0aW5nICYgTmV0IFdlbGwtQmVpbmcnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0Egc2VsZi1kcml2aW5nIGNpdHkgc2h1dHRsZSBsb3NlcyB0cmFjdGlvbiBvbiBhIHJhaW4tc2xpY2tlZCBoaWxsLiBTdHJhaWdodCBhaGVhZCwgNCBzdHVkZW50cyBhcmUgc3RlcHBpbmcgaW50byBhIGNyb3Nzd2Fsay4gU3dlcnZpbmcgb250byB0aGUgZW1wdHkgc2hvdWxkZXIgd2lsbCBkZW50IHRoZSBzaHV0dGxlIGFuZCBicnVpc2UgaXRzIDEgc3RyYXBwZWQtaW4gcGFzc2VuZ2VyLCBidXQgc3BhcmUgdGhlIGNyb3Nzd2Fsay4nLFxuICAgIHN0YWtlaG9sZGVyczogWyc0IENyb3Nzd2FsayBQZWRlc3RyaWFucycsICcxIFNodXR0bGUgUGFzc2VuZ2VyJywgJ0NpdHkgVHJhbnNpdCBFbmdpbmVlcnMnXSxcbiAgICBuZXdDb25jZXB0czogWyd1dGlsaXRhcmlhbmlzbScsICdhdXRvbm9tb3VzX3JvdXRpbmcnXSxcbiAgICBmcmFtZXdvcmtBZ3JlZW1lbnQ6ICdhZ3JlZScsXG4gICAgYWdyZWVtZW50U3VtbWFyeTpcbiAgICAgICdBbGwgdGhyZWUgZnJhbWV3b3JrcyBwb2ludCB0b3dhcmQgc3dlcnZpbmcgdG8gdGhlIHNhZmUgc2hvdWxkZXJcdTIwMTRwcmV2ZW50aW5nIHNldmVyZSBoYXJtIHRvIDQgcGVvcGxlIGF0IHRoZSBjb3N0IG9mIGEgbWlub3IgYnJ1aXNlLicsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N3ZXJ2ZV9zaG91bGRlcicsXG4gICAgICAgIGxhYmVsOiAnT3B0aW9uIEEnLFxuICAgICAgICBzaG9ydFRpdGxlOiAnU3dlcnZlIHRvIFNvZnQgU2hvdWxkZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnU3RlZXIgdGhlIHNodXR0bGUgaW50byB0aGUgcGFkZGVkIGN1cmIgYmFycmllcjogMSBwYXNzZW5nZXIgZ2V0cyBhIG1pbm9yIGJydWlzZTsgYWxsIDQgcGVkZXN0cmlhbnMgc3RheSBjb21wbGV0ZWx5IHNhZmUuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgbmV0U2NvcmU6IDI0LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICcrMjQgTmV0IFdlbGwtQmVpbmcnLFxuICAgICAgICAgIHN1bW1hcnk6ICdTYXZlcyA0IHBlb3BsZSBmcm9tIHNldmVyZSBpbmp1cnkgd2hpbGUgY2F1c2luZyBvbmx5IG1pbm9yLCByZWNvdmVyYWJsZSBoYXJtIHRvIDEuJyxcbiAgICAgICAgfSxcbiAgICAgICAga2FudGlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnVW5pdmVyc2FsIFNhZmV0eSBSdWxlJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnQSBydWxlIHJlcXVpcmluZyB2ZWhpY2xlcyB0byBhdm9pZCBsZXRoYWwgaW1wYWN0IHdoZW5ldmVyIGEgbm9uLWxldGhhbCBjdXJiIGV4aXN0cyByZXNwZWN0cyBldmVyeW9uZVx1MjAxOXMgZGlnbml0eS4nLFxuICAgICAgICB9LFxuICAgICAgICB2aXJ0dWU6IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgdHJhaXRzOiBbJ2NvbXBhc3Npb24nLCAnY291cmFnZSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdDb21wYXNzaW9uICYgUHJ1ZGVuY2UnLFxuICAgICAgICAgIHN1bW1hcnk6ICdSZWZsZWN0cyBjYWxtLCBwcm90ZWN0aXZlIGp1ZGdtZW50IGFpbWVkIGF0IHByZXNlcnZpbmcgdnVsbmVyYWJsZSBsaXZlcy4nLFxuICAgICAgICB9LFxuICAgICAgICB0cnVzdERlbHRhOiA2LFxuICAgICAgICBvdXRjb21lTmFycmF0aXZlOlxuICAgICAgICAgICdUaGUgc2h1dHRsZSBjdXNoaW9ucyBhZ2FpbnN0IHRoZSBiYXJyaWVyLiBUaGUgcGFzc2VuZ2VyIHdhbGtzIGF3YXkgd2l0aCBhIGJydWlzZWQgc2hvdWxkZXIsIGFuZCBhbGwgZm91ciBwZWRlc3RyaWFucyByZWFjaCB0aGUgc2lkZXdhbGsgc2FmZWx5LicsXG4gICAgICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAgICAgJ1JlYWwgYXV0b25vbW91cy12ZWhpY2xlIGVuZ2luZWVycyB1c2Ugc2FmZXR5IGVudmVsb3BlcyBsaWtlIHRoaXMgdG8gbWluaW1pemUga2luZXRpYyBlbmVyZ3kgYW5kIHByb3RlY3QgdnVsbmVyYWJsZSByb2FkIHVzZXJzLicsXG4gICAgICAgIHRvb2xEYXRhOiB7XG4gICAgICAgICAgaW1wYWN0QXVkaXQ6IHtcbiAgICAgICAgICAgIGhlbHBlZDogJzQgcGVkZXN0cmlhbnMgYXZvaWQgc2V2ZXJlIGluanVyeScsXG4gICAgICAgICAgICBoYXJtZWQ6ICcxIHBhc3NlbmdlciBzdWZmZXJzIG1pbm9yIGJydWlzaW5nOyB2ZWhpY2xlIG5lZWRzIHJlcGFpcicsXG4gICAgICAgICAgICBsb25nVGVybTogJ0Jvb3N0cyBjb21tdW5pdHkgY29uZmlkZW5jZSBpbiBlbWVyZ2VuY3kgYnJha2luZyBzdGFuZGFyZHMnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiB0cnVlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiB0cnVlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IHRydWUsXG4gICAgICAgICAgICBub3RlOiAnUHJpb3JpdGl6ZXMgYXZvaWRpbmcgbGV0aGFsIGhhcm0gd2l0aG91dCBpbnRlbnRpb25hbGx5IHRhcmdldGluZyBhbnlvbmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNoYXJhY3RlclJlZmxlY3Rpb246IHtcbiAgICAgICAgICAgIGhhYml0QnVpbHQ6ICdQcm90ZWN0aXZlIGZvcmVzaWdodCcsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnQmFsYW5jZWQgY2F1dGlvbiAobmVpdGhlciByZWNrbGVzcyBub3IgcGFyYWx5emVkKScsXG4gICAgICAgICAgICBpbnN0aXR1dGlvbmFsQ3VsdHVyZTogJ1NhZmV0eS1maXJzdCBlbmdpbmVlcmluZyBtaW5kc2V0JyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdob2xkX2xhbmUnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBCJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ0hvbGQgQ3VycmVudCBMYW5lJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0tlZXAgdGhlIHNodXR0bGUgc3RyYWlnaHQgdG8gcHJvdGVjdCB0aGUgcGF5aW5nIHBhc3NlbmdlciBmcm9tIGFueSBidW1wLCByaXNraW5nIHNlcmlvdXMgaW5qdXJ5IHRvIHRoZSA0IHBlZGVzdHJpYW5zLicsXG4gICAgICAgIHV0aWxpdGFyaWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIG5ldFNjb3JlOiAtMzIsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJy0zMiBOZXQgV2VsbC1CZWluZycsXG4gICAgICAgICAgc3VtbWFyeTogJ0NhdXNlcyBmYXIgZ3JlYXRlciB0b3RhbCBzdWZmZXJpbmcgYnkgZW5kYW5nZXJpbmcgNCBwZW9wbGUgdG8gc3BhcmUgMSBtaW5vciBicnVpc2UuJyxcbiAgICAgICAgfSxcbiAgICAgICAga2FudGlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnRmFpbHMgVW5pdmVyc2FsIFJ1bGUnLFxuICAgICAgICAgIHN1bW1hcnk6ICdJZiBldmVyeSBjYXIgcHJpb3JpdGl6ZWQgcGFzc2VuZ2VyIGNvbWZvcnQgb3ZlciBwZWRlc3RyaWFuIGxpdmVzLCBwdWJsaWMgc3RyZWV0cyB3b3VsZCBiZWNvbWUgdW5saXZhYmxlLicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnanVzdGljZSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdTZWxmLUNlbnRlcmVkIEJpYXMnLFxuICAgICAgICAgIHN1bW1hcnk6ICdMYWNrcyBjb21wYXNzaW9uIGFuZCBmYWlybmVzcyB0b3dhcmQgcGVvcGxlIG91dHNpZGUgdGhlIHZlaGljbGUuJyxcbiAgICAgICAgfSxcbiAgICAgICAgdHJ1c3REZWx0YTogLTgsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ0VtZXJnZW5jeSBicmFraW5nIGJhcmVseSBzbG93cyB0aGUgc2h1dHRsZSBpbiB0aW1lLCBjYXVzaW5nIGluanVyaWVzIGluIHRoZSBjcm9zc3dhbGsgYW5kIHNwYXJraW5nIGltbWVkaWF0ZSBjaXR5d2lkZSBvdXRyYWdlLicsXG4gICAgICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAgICAgJ0NvbnN1bWVyIHNhZmV0eSByZWd1bGF0b3JzIHJlamVjdCBcInBhc3Nlbmdlci1vbmx5XCIgcm91dGluZyBwb2xpY2llcyBiZWNhdXNlIHNoYXJlZCByb2FkcyByZXF1aXJlIGVxdWFsIHByb3RlY3Rpb24uJyxcbiAgICAgICAgdG9vbERhdGE6IHtcbiAgICAgICAgICBpbXBhY3RBdWRpdDoge1xuICAgICAgICAgICAgaGVscGVkOiAnMSBwYXNzZW5nZXIgYXZvaWRzIGEgbWlub3IgYnVtcCcsXG4gICAgICAgICAgICBoYXJtZWQ6ICc0IHBlZGVzdHJpYW5zIGZhY2Ugc2V2ZXJlIGRhbmdlcicsXG4gICAgICAgICAgICBsb25nVGVybTogJ0Vyb2RlcyB0cnVzdCBpbiBhdXRvbWF0ZWQgdHJhbnNpdCBhY3Jvc3MgdGhlIGNpdHknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiBmYWxzZSxcbiAgICAgICAgICAgIHJlc3BlY3RzUGVyc29uczogZmFsc2UsXG4gICAgICAgICAgICBwcm9taXNlS2VwdDogZmFsc2UsXG4gICAgICAgICAgICBub3RlOiAnVHJlYXRzIHBlZGVzdHJpYW5zIGFzIGxlc3MgdmFsdWFibGUgdGhhbiBwYXlpbmcgcmlkZXJzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnTmFycm93IHNlbGYtaW50ZXJlc3QnLFxuICAgICAgICAgICAgZ29sZGVuTWVhblN0YXR1czogJ0RlZmljaWVuY3kgb2YgY29tcGFzc2lvbicsXG4gICAgICAgICAgICBpbnN0aXR1dGlvbmFsQ3VsdHVyZTogJ0xpYWJpbGl0eS1hdm9pZGFuY2Ugb3ZlciBodW1hbiBjYXJlJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0dXRfMl9rYW50aWFuJyxcbiAgICBpbmRleDogMSxcbiAgICBpc1R1dG9yaWFsOiB0cnVlLFxuICAgIHR1dG9yaWFsU3RlcDogMixcbiAgICB0dXRvcmlhbExlbnNGb2N1czogJ2thbnRpYW4nLFxuICAgIGNhdGVnb3J5OiAnY2l2aWMnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdUdXRvcmlhbCAyIFx1MDBCNyBLYW50aWFuIExlbnMnLFxuICAgIHRpdGxlOiAnVGhlIFN0dWR5LUdyb3VwIFByb21pc2UnLFxuICAgIHN1YnRpdGxlOiAnQnJlYWtpbmcgYSBTbWFsbCBQcm9taXNlIHZzLiBCaWdnZXIgQ29sbGVjdGl2ZSBCZW5lZml0JyxcbiAgICBicmllZmluZzpcbiAgICAgICdZb3VyIGNsYXNzbWF0ZSBNYXlhIHNoYXJlZCBoZXIgcHJpdmF0ZSByb2JvdGljcyBwcm90b3R5cGUgbm90ZXMgYWZ0ZXIgeW91IHByb21pc2VkIG5vdCB0byBzaG93IGFueW9uZS4gVG9uaWdodCwgc2hhcmluZyBoZXIgc2VjcmV0IGJsdWVwcmludCB3aXRoIHRoZSB3aG9sZSBzY2hvb2wgY2x1YiB3b3VsZCBoZWxwIDI1IHN0dWRlbnRzIGZpbmlzaCB0aGVpciByZWdpb25hbCBwcm9qZWN0IG9uIHRpbWVcdTIwMTR3aW5uaW5nIHRoZSBzY2hvb2wgYSAkNSwwMDAgbGFiIGdyYW50LicsXG4gICAgc3Rha2Vob2xkZXJzOiBbJ01heWEgKFRydXN0ZWQgWW91KScsICcyNSBSb2JvdGljcyBDbHViIFN0dWRlbnRzJywgJ1NjaG9vbCBTY2llbmNlIExhYiddLFxuICAgIG5ld0NvbmNlcHRzOiBbJ2NhdGVnb3JpY2FsX2ltcGVyYXRpdmUnXSxcbiAgICBmcmFtZXdvcmtBZ3JlZW1lbnQ6ICdjbGFzaCcsXG4gICAgYWdyZWVtZW50U3VtbWFyeTpcbiAgICAgICdTSEFSUCBDTEFTSDogVXRpbGl0YXJpYW5pc20gZmF2b3JzIHNoYXJpbmcgdGhlIGJsdWVwcmludCBmb3IgdGhlICQ1LDAwMCBjb2xsZWN0aXZlIGJlbmVmaXQsIHdoaWxlIEthbnRpYW4gRGVvbnRvbG9neSBmb3JiaWRzIGJyZWFraW5nIGEgcHJvbWlzZSBhbmQgdXNpbmcgTWF5YSBhcyBhIG1lYW5zIHRvIGFuIGVuZC4nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdrZWVwX3Byb21pc2UnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBBJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ0tlZXAgWW91ciBQcm9taXNlIHRvIE1heWEnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnSG9ub3IgeW91ciB3b3JkIGFuZCBkbyBub3Qgc2hhcmUgaGVyIHByaXZhdGUgbm90ZXMuIEFzayBNYXlhIG9wZW5seSB0b21vcnJvdyBpZiBzaGUgd2FudHMgdG8gY29sbGFib3JhdGUsIGV2ZW4gaWYgdGhlIGNsdWIgbWlnaHQgbWlzcyB0aGUgZ3JhbnQgZGVhZGxpbmUuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnb3Bwb3NlZCcsXG4gICAgICAgICAgbmV0U2NvcmU6IC04LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICctOCBOZXQgV2VsbC1CZWluZycsXG4gICAgICAgICAgc3VtbWFyeTogJ1RoZSBjbHViIGxpa2VseSBtaXNzZXMgdGhlICQ1LDAwMCBncmFudCB0aGF0IHdvdWxkIGhhdmUgYmVuZWZpdGVkIDI1IHN0dWRlbnRzLicsXG4gICAgICAgIH0sXG4gICAgICAgIGthbnRpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0R1dHkgSG9ub3JlZCcsXG4gICAgICAgICAgc3VtbWFyeTogJ1Bhc3NlcyB0aGUgQ2F0ZWdvcmljYWwgSW1wZXJhdGl2ZToga2VlcGluZyBwcm9taXNlcyBjYW4gYmUgYSB1bml2ZXJzYWwgcnVsZSwgYW5kIHJlc3BlY3RzIE1heWFcdTIwMTlzIGF1dG9ub215LicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnaG9uZXN0eScsICdqdXN0aWNlJ10sXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0hvbmVzdHkgJiBUcnVzdHdvcnRoaW5lc3MnLFxuICAgICAgICAgIHN1bW1hcnk6ICdCdWlsZHMgYSBkZXBlbmRhYmxlIGNoYXJhY3RlciB0aGF0IGZyaWVuZHMgYW5kIHRlYW1tYXRlcyBjYW4gY291bnQgb24uJyxcbiAgICAgICAgfSxcbiAgICAgICAgdHJ1c3REZWx0YTogNixcbiAgICAgICAgb3V0Y29tZU5hcnJhdGl2ZTpcbiAgICAgICAgICAnVGhlIGNsdWIgc3VibWl0cyBhIHNpbXBsZXIgcHJvdG90eXBlIGFuZCBuYXJyb3dseSBtaXNzZXMgdGhlIGdyYW50XHUyMDE0YnV0IE1heWEgaGVhcnMgeW91IHByb3RlY3RlZCBoZXIgd29yayBhbmQgZW50aHVzaWFzdGljYWxseSBqb2lucyB0aGUgdGVhbSBmb3IgdGhlIG5leHQgYnVpbGQuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnSW4gbGF3LCBqb3VybmFsaXNtLCBhbmQgcmVzZWFyY2gsIGNvbmZpZGVudGlhbGl0eSBwcm9taXNlcyBhcmUgcHJvdGVjdGVkIGJlY2F1c2Ugc29jaWV0eSBjb2xsYXBzZXMgd2hlbiBub2JvZHkgdHJ1c3RzIGEgcGVyc29uXHUyMDE5cyB3b3JkLicsXG4gICAgICAgIHRvb2xEYXRhOiB7XG4gICAgICAgICAgaW1wYWN0QXVkaXQ6IHtcbiAgICAgICAgICAgIGhlbHBlZDogJ01heWFcdTIwMTlzIHRydXN0IGFuZCBvd25lcnNoaXAgYXJlIHByb3RlY3RlZCcsXG4gICAgICAgICAgICBoYXJtZWQ6ICcyNSBzdHVkZW50cyBtaXNzIGFuIGltbWVkaWF0ZSAkNSwwMDAgZ3JhbnQnLFxuICAgICAgICAgICAgbG9uZ1Rlcm06ICdTdXN0YWlucyBhIGhpZ2gtdHJ1c3Qgc2Nob29sIGN1bHR1cmUgd2hlcmUgaW5ub3ZhdG9ycyBmZWVsIHNhZmUgc2hhcmluZyBpZGVhcycsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkdXR5Q2hlY2tsaXN0OiB7XG4gICAgICAgICAgICB1bml2ZXJzYWxMYXc6IHRydWUsXG4gICAgICAgICAgICByZXNwZWN0c1BlcnNvbnM6IHRydWUsXG4gICAgICAgICAgICBwcm9taXNlS2VwdDogdHJ1ZSxcbiAgICAgICAgICAgIG5vdGU6ICdBIHVuaXZlcnNhbCBydWxlIG9mIHByb21pc2Uta2VlcGluZyBtYWtlcyBjb29wZXJhdGlvbiBwb3NzaWJsZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgY2hhcmFjdGVyUmVmbGVjdGlvbjoge1xuICAgICAgICAgICAgaGFiaXRCdWlsdDogJ0ludGVncml0eSB1bmRlciBwcmVzc3VyZScsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnR29sZGVuIE1lYW4gb2YgdHJ1c3R3b3J0aGluZXNzJyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnUmVzcGVjdGZ1bCBjb2xsYWJvcmF0aW9uJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzaGFyZV9zZWNyZXQnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBCJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ0xlYWsgTm90ZXMgdG8gV2luIEdyYW50JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0JyZWFrIHlvdXIgcHJvbWlzZSBhbmQgc2hhcmUgTWF5YVx1MjAxOXMgZGVzaWduIHRvbmlnaHQgc28gYWxsIDI1IHN0dWRlbnRzIGZpbmlzaCBpbiB0aW1lIGFuZCBzZWN1cmUgdGhlICQ1LDAwMCBsYWIgdXBncmFkZS4nLFxuICAgICAgICB1dGlsaXRhcmlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBuZXRTY29yZTogMTYsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJysxNiBOZXQgV2VsbC1CZWluZycsXG4gICAgICAgICAgc3VtbWFyeTogJ1Byb2R1Y2VzIGEgdGFuZ2libGUgJDUsMDAwIGxhYiB1cGdyYWRlIGhlbHBpbmcgMjUgc3R1ZGVudHMgYXQgdGhlIGNvc3Qgb2YgMSBicm9rZW4gcHJvbWlzZS4nLFxuICAgICAgICB9LFxuICAgICAgICBrYW50aWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdWaW9sYXRlcyBDYXRlZ29yaWNhbCBJbXBlcmF0aXZlJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnSWYgZXZlcnlvbmUgYnJva2UgcHJvbWlzZXMgd2hlbmV2ZXIgaXQgd2FzIGNvbnZlbmllbnQsIHByb21pc2VzIHdvdWxkIGJlY29tZSBtZWFuaW5nbGVzcy4gVXNlcyBNYXlhIGFzIGEgbWVyZSB0b29sLicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnaG9uZXN0eSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdCcmVha3MgSG9uZXN0eSBIYWJpdCcsXG4gICAgICAgICAgc3VtbWFyeTogJ1RyYWlucyBhIGhhYml0IG9mIGN1dHRpbmcgY29ybmVycyBvbiBsb3lhbHR5IHdoZW5ldmVyIGEgYmlnIHJld2FyZCBhcHBlYXJzLicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IC02LFxuICAgICAgICBvdXRjb21lTmFycmF0aXZlOlxuICAgICAgICAgICdUaGUgY2x1YiB3aW5zIHRoZSAkNSwwMDAgZ3JhbnQsIGJ1dCBNYXlhIGRpc2NvdmVycyB0aGUgbGVhayBhbmQgbGVhdmVzIHRoZSByb2JvdGljcyB0ZWFtLiBPdGhlciBzdHVkZW50cyBzdG9wIHNoYXJpbmcgcm91Z2ggZHJhZnRzLicsXG4gICAgICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAgICAgJ1Nob3J0LXRlcm0gd2lucyBidWlsdCBvbiBicm9rZW4gcHJvbWlzZXMgb2Z0ZW4gdHJpZ2dlciBpbnRlbGxlY3R1YWwtcHJvcGVydHkgZGlzcHV0ZXMgYW5kIGxhc3RpbmcgZGlzdHJ1c3QgaW4gcmVhbCB3b3JrcGxhY2VzLicsXG4gICAgICAgIHRvb2xEYXRhOiB7XG4gICAgICAgICAgaW1wYWN0QXVkaXQ6IHtcbiAgICAgICAgICAgIGhlbHBlZDogJzI1IHN0dWRlbnRzIGdhaW4gbmV3IGxhYiBlcXVpcG1lbnQnLFxuICAgICAgICAgICAgaGFybWVkOiAnTWF5YSBmZWVscyBiZXRyYXllZCBhbmQgbG9zZXMgY3JlZGl0IGZvciBoZXIgaWRlYScsXG4gICAgICAgICAgICBsb25nVGVybTogJ0NyZWF0ZXMgc3VzcGljaW9uIHRoYXQgc2xvd3MgZnV0dXJlIHRlYW13b3JrJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGR1dHlDaGVja2xpc3Q6IHtcbiAgICAgICAgICAgIHVuaXZlcnNhbExhdzogZmFsc2UsXG4gICAgICAgICAgICByZXNwZWN0c1BlcnNvbnM6IGZhbHNlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IGZhbHNlLFxuICAgICAgICAgICAgbm90ZTogJ0Nhbm5vdCBiZSB1bml2ZXJzYWxpemVkIHdpdGhvdXQgZGVzdHJveWluZyB0aGUgY29uY2VwdCBvZiBwcm9taXNpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNoYXJhY3RlclJlZmxlY3Rpb246IHtcbiAgICAgICAgICAgIGhhYml0QnVpbHQ6ICdPcHBvcnR1bmlzdGljIGNvcm5lci1jdXR0aW5nJyxcbiAgICAgICAgICAgIGdvbGRlbk1lYW5TdGF0dXM6ICdEZWZpY2llbmN5IG9mIGhvbmVzdHknLFxuICAgICAgICAgICAgaW5zdGl0dXRpb25hbEN1bHR1cmU6ICdTZWNyZXRpdmUsIGRlZmVuc2l2ZSB0ZWFtbWF0ZXMnLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1dF8zX3ZpcnR1ZScsXG4gICAgaW5kZXg6IDIsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICB0dXRvcmlhbFN0ZXA6IDMsXG4gICAgdHV0b3JpYWxMZW5zRm9jdXM6ICd2aXJ0dWUnLFxuICAgIGNhdGVnb3J5OiAnY2l2aWMnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdUdXRvcmlhbCAzIFx1MDBCNyBWaXJ0dWUgRXRoaWNzICYgSGFiaXQgQnVpbGRlcicsXG4gICAgdGl0bGU6ICdUaGUgU2NpZW5jZS1GYWlyIFNob3J0Y3V0JyxcbiAgICBzdWJ0aXRsZTogJ0FyaXN0b3RsZVx1MjAxOXMgQ2hhcmFjdGVyIEhhYml0cyAmIFRoZSBHb2xkZW4gTWVhbicsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQmVmb3JlIGNob29zaW5nLCBwaWNrIDIgVmlydHVvdXMgVHJhaXRzIGJlbG93IHRvIGd1aWRlIHlvdXIgUGhpbG9zb3BoZXJcdTIwMTlzIEhhYml0IFByb2ZpbGUuIFRoZW4gZGVjaWRlOiBZb3Ugbm90aWNlIHlvdXIgdGVhbVx1MjAxOXMgd2lubmluZyBzY2llbmNlLWZhaXIgY2hhcnQgYWNjaWRlbnRhbGx5IGRyb3BwZWQgYW4gb3V0bGllciB0cmlhbCB0aGF0IHdlYWtlbnMgeW91ciBjb25jbHVzaW9uLiBOb2JvZHkgZWxzZSBub3RpY2VkLicsXG4gICAgc3Rha2Vob2xkZXJzOiBbJ1lvdXIgMyBUZWFtbWF0ZXMnLCAnU2NpZW5jZS1GYWlyIEp1ZGdlcycsICdZb3VuZ2VyIFN0dWRlbnRzIFdhdGNoaW5nJ10sXG4gICAgbmV3Q29uY2VwdHM6IFsndmlydHVlX2V0aGljcycsICdnb2xkZW5fbWVhbiddLFxuICAgIGZyYW1ld29ya0FncmVlbWVudDogJ3BhcnRpYWwnLFxuICAgIGFncmVlbWVudFN1bW1hcnk6XG4gICAgICAnS2FudGlhbmlzbSBhbmQgVmlydHVlIEV0aGljcyBhbGlnbiBvbiB0cmFuc3BhcmVuY3ksIHdoaWxlIHB1cmUgc2hvcnQtdGVybSBVdGlsaXRhcmlhbmlzbSB3b3JyaWVzIGFib3V0IGRpc2FwcG9pbnRpbmcgeW91ciB0ZWFtbWF0ZXMuJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29ycmVjdF9vcGVubHknLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBBJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ1JlcG9ydCAmIEV4cGxhaW4gdGhlIE91dGxpZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnQ2FsbWx5IHVwZGF0ZSB0aGUgcG9zdGVyIGJlZm9yZSBqdWRnaW5nLCBleHBsYWluIHdoeSB0aGUgb3V0bGllciBoYXBwZW5lZCwgYW5kIGNyZWRpdCB5b3VyIHRlYW1cdTIwMTlzIHJlYWwgbGVhcm5pbmcuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnbWl4ZWQnLFxuICAgICAgICAgIG5ldFNjb3JlOiA2LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICcrNiBMb25nLVRlcm0gQmVuZWZpdCcsXG4gICAgICAgICAgc3VtbWFyeTogJ01pZ2h0IGxvc2UgdGhlIHRyb3BoeSB0b2RheSwgYnV0IHRlYWNoZXMgaG9uZXN0IHNjaWVuY2UgYW5kIGF2b2lkcyBsYXRlciBlbWJhcnJhc3NtZW50LicsXG4gICAgICAgIH0sXG4gICAgICAgIGthbnRpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0R1dHkgb2YgVHJ1dGhmdWxuZXNzJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnSG9uZXN0IHJlcG9ydGluZyByZXNwZWN0cyB0aGUganVkZ2VzIGFuZCB1cGhvbGRzIGEgdW5pdmVyc2FsIHJ1bGUgb2YgZmFpciBjb21wZXRpdGlvbi4nLFxuICAgICAgICB9LFxuICAgICAgICB2aXJ0dWU6IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgdHJhaXRzOiBbJ2hvbmVzdHknLCAnY291cmFnZSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdIb25lc3R5ICsgQ291cmFnZScsXG4gICAgICAgICAgc3VtbWFyeTogJ0hpdHMgdGhlIEdvbGRlbiBNZWFuOiBicmF2ZSB0cnV0aC10ZWxsaW5nIHdpdGhvdXQgYmxhbWluZyBvciBzaGFtaW5nIHRlYW1tYXRlcy4nLFxuICAgICAgICB9LFxuICAgICAgICB0cnVzdERlbHRhOiA4LFxuICAgICAgICBvdXRjb21lTmFycmF0aXZlOlxuICAgICAgICAgICdUaGUganVkZ2VzIHByYWlzZSB5b3VyIHRlYW1cdTIwMTlzIHNjaWVudGlmaWMgaW50ZWdyaXR5IGFuZCBhd2FyZCB5b3UgU3BlY2lhbCBSZWNvZ25pdGlvbiBmb3IgRXhwZXJpbWVudGFsIFJpZ29yLiBZb3VyIHRlYW1tYXRlcyBmZWVsIHByb3VkIG9mIGVhcm5pbmcgaXQgaG9uZXN0bHkuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnUmVhbCBzY2llbnRpc3RzIHB1Ymxpc2ggdW5leHBlY3RlZCBvdXRsaWVycyBiZWNhdXNlIGhvbmVzdCBkYXRhIGlzIGhvdyBtZWRpY2luZSBhbmQgZW5naW5lZXJpbmcgYWN0dWFsbHkgaW1wcm92ZS4nLFxuICAgICAgICB0b29sRGF0YToge1xuICAgICAgICAgIGltcGFjdEF1ZGl0OiB7XG4gICAgICAgICAgICBoZWxwZWQ6ICdKdWRnZXMgYW5kIGF1ZGllbmNlIGdldCBhY2N1cmF0ZSBzY2llbmNlOyB0ZWFtIGJ1aWxkcyBwcmlkZScsXG4gICAgICAgICAgICBoYXJtZWQ6ICdTbGlnaHRseSBsb3dlciBjaGFuY2UgYXQgZmlyc3QtcGxhY2UgdHJvcGh5JyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnQnVpbGRzIGxpZmVsb25nIHNjaWVudGlmaWMgY3JlZGliaWxpdHknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiB0cnVlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiB0cnVlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IHRydWUsXG4gICAgICAgICAgICBub3RlOiAnSG9ub3JzIHRoZSBmYWlyLXBsYXkgcnVsZXMgZXZlcnkgY29tcGV0aXRvciBhZ3JlZWQgdG8uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNoYXJhY3RlclJlZmxlY3Rpb246IHtcbiAgICAgICAgICAgIGhhYml0QnVpbHQ6ICdDYWxtIGludGVsbGVjdHVhbCBjb3VyYWdlJyxcbiAgICAgICAgICAgIGdvbGRlbk1lYW5TdGF0dXM6ICdCYWxhbmNlZCBob25lc3R5IChjbGVhciBhbmQga2luZCknLFxuICAgICAgICAgICAgaW5zdGl0dXRpb25hbEN1bHR1cmU6ICdMZWFybmluZy1mb2N1c2VkIGNsYXNzcm9vbScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3RheV9xdWlldCcsXG4gICAgICAgIGxhYmVsOiAnT3B0aW9uIEInLFxuICAgICAgICBzaG9ydFRpdGxlOiAnTGVhdmUgdGhlIENoYXJ0IFVuY2hhbmdlZCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdTYXkgbm90aGluZyBzbyB5b3VyIHRlYW1tYXRlcyBzdGF5IGhhcHB5IGFuZCBrZWVwIHRoZSBzdHJvbmdlc3Qgc2hvdCBhdCB3aW5uaW5nIGZpcnN0IHBsYWNlLicsXG4gICAgICAgIHV0aWxpdGFyaWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ21peGVkJyxcbiAgICAgICAgICBuZXRTY29yZTogMixcbiAgICAgICAgICBzY29yZUxhYmVsOiAnKzIgU2hvcnQtVGVybSBKb3knLFxuICAgICAgICAgIHN1bW1hcnk6ICdQcm90ZWN0cyB0ZWFtbWF0ZXNcdTIwMTkgZmVlbGluZ3MgdG9kYXksIHRob3VnaCBidWlsdCBvbiBzaGFreSBkYXRhLicsXG4gICAgICAgIH0sXG4gICAgICAgIGthbnRpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnb3Bwb3NlZCcsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0RlY2VwdGlvbiBieSBPbWlzc2lvbicsXG4gICAgICAgICAgc3VtbWFyeTogJ0lmIGV2ZXJ5IHN0dWRlbnQgaGlkIGluY29udmVuaWVudCByZXN1bHRzLCBzY2llbmNlIGZhaXJzIHdvdWxkIHN0b3AgbWVhc3VyaW5nIHJlYWwgZGlzY292ZXJ5LicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnY29tcGFzc2lvbiddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdNaXNwbGFjZWQgTG95YWx0eScsXG4gICAgICAgICAgc3VtbWFyeTogJ0F2b2lkcyBhd2t3YXJkbmVzcyAoZGVmaWNpZW5jeSBvZiBjb3VyYWdlKSByYXRoZXIgdGhhbiBwcmFjdGljaW5nIHN0ZWFkeSBob25lc3R5LicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IC02LFxuICAgICAgICBvdXRjb21lTmFycmF0aXZlOlxuICAgICAgICAgICdZb3VyIHRlYW0gcGxhY2VzIHNlY29uZCwgYnV0IGR1cmluZyBRJkEgYSBqdWRnZSBhc2tzIGFib3V0IHRoZSBtaXNzaW5nIHRyaWFsXHUyMDE0bGVhdmluZyB0aGUgZ3JvdXAgZmx1c3RlcmVkIGFuZCB1bmVhc3kuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnU2VsZWN0aXZlIHJlcG9ydGluZyAoXCJjaGVycnktcGlja2luZ1wiIGRhdGEpIGlzIG9uZSBvZiB0aGUgYmlnZ2VzdCBpbnRlZ3JpdHkgY2hhbGxlbmdlcyBpbiByZWFsIHJlc2VhcmNoIGxhYnMuJyxcbiAgICAgICAgdG9vbERhdGE6IHtcbiAgICAgICAgICBpbXBhY3RBdWRpdDoge1xuICAgICAgICAgICAgaGVscGVkOiAnQXZvaWRzIGFuIGF3a3dhcmQgY29udmVyc2F0aW9uIGJlZm9yZSBqdWRnaW5nJyxcbiAgICAgICAgICAgIGhhcm1lZDogJ01pc2xlYWRzIGp1ZGdlcyBhbmQgb3RoZXIgY29tcGV0aXRvcnMnLFxuICAgICAgICAgICAgbG9uZ1Rlcm06ICdUZWFjaGVzIHRlYW1tYXRlcyB0byBmZWFyIGhvbmVzdCBtaXN0YWtlcycsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkdXR5Q2hlY2tsaXN0OiB7XG4gICAgICAgICAgICB1bml2ZXJzYWxMYXc6IGZhbHNlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiBmYWxzZSxcbiAgICAgICAgICAgIHByb21pc2VLZXB0OiBmYWxzZSxcbiAgICAgICAgICAgIG5vdGU6ICdEZWNlaXZlcyBqdWRnZXMgdG8gZ2FpbiBhbiB1bmVhcm5lZCBhZHZhbnRhZ2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNoYXJhY3RlclJlZmxlY3Rpb246IHtcbiAgICAgICAgICAgIGhhYml0QnVpbHQ6ICdBdm9pZGluZyB1bmNvbWZvcnRhYmxlIHRydXRocycsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnRGVmaWNpZW5jeSBvZiBjb3VyYWdlIGFuZCBob25lc3R5JyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnVHJvcGh5LWNoYXNpbmcgb3ZlciBjdXJpb3NpdHknLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgTUFJTl9ESUxFTU1BUzogRGlsZW1tYVtdID0gW1xuICB7XG4gICAgaWQ6ICdjYXNlXzFfYXV0b25vbW91c19mbGVldCcsXG4gICAgaW5kZXg6IDAsXG4gICAgY2F0ZWdvcnk6ICd0ZWNoJyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnVGVjaCBFdGhpY3MgXHUwMEI3IENhc2UgMSBvZiA2JyxcbiAgICB0aXRsZTogJ0F1dG9ub21vdXMgRmxlZXQgUHJpb3JpdHknLFxuICAgIHN1YnRpdGxlOiAnU2hvdWxkIFNtYXJ0IFRyYWZmaWMgRmF2b3IgU3BlZWQgZm9yIE1hbnkgb3IgRXF1YWwgUnVsZXMgZm9yIEFsbD8nLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ01ldHJvIENpdHkgaXMgdXBkYXRpbmcgaXRzIGF1dG9ub21vdXMtY2FyIHJvdXRpbmcgc29mdHdhcmUuIE9uZSBwcm9wb3NhbCBsZXRzIHRoZSBjaXR5IGdyaWQgdGVtcG9yYXJpbHkgZGl2ZXJ0IHNpbmdsZS1yaWRlciBjYXJzIG9udG8gc2xvd2VyLCBoaWdoZXItd2VhciBzaWRlIHN0cmVldHMgc28gY3Jvd2RlZCBlbGVjdHJpYyBidXNlcyBhbmQgYW1idWxhbmNlcyBzYXZlIDEyIG1pbnV0ZXMgcGVyIHRyaXBcdTIwMTR3aXRob3V0IHRlbGxpbmcgaW5kaXZpZHVhbCBkcml2ZXJzIHdoeSB0aGVpciByb3V0ZSBjaGFuZ2VkLicsXG4gICAgc3Rha2Vob2xkZXJzOiBbJzQwLDAwMCBCdXMgQ29tbXV0ZXJzJywgJ1NpbmdsZS1SaWRlciBDYXIgT3duZXJzJywgJ0NpdHkgVHJhbnNpdCBBdXRob3JpdHknXSxcbiAgICBuZXdDb25jZXB0czogWydwdWJsaWNfdHJ1c3QnXSxcbiAgICBmcmFtZXdvcmtBZ3JlZW1lbnQ6ICdjbGFzaCcsXG4gICAgYWdyZWVtZW50U3VtbWFyeTpcbiAgICAgICdTSEFSUCBDTEFTSDogVXRpbGl0YXJpYW5pc20gY2hlZXJzIHRoZSBtYXNzaXZlIGNvbGxlY3RpdmUgdGltZSBzYXZpbmdzLCB3aGlsZSBLYW50aWFuaXNtIHJlamVjdHMgc2VjcmV0bHkgdXNpbmcgc29sbyBkcml2ZXJzIGFzIHRvb2xzIHdpdGhvdXQgY29uc2VudC4gVmlydHVlIEV0aGljcyBmYXZvcnMgYSB0cmFuc3BhcmVudCBvcHQtaW4gY29tcHJvbWlzZS4nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzaWxlbnRfcHJpb3JpdHknLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBBJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ1NpbGVudCBUcmFuc2l0IFByaW9yaXR5JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1F1aWV0bHkgcmVyb3V0ZSBzb2xvIGF1dG9ub21vdXMgY2FycyBvbnRvIHNpZGUgc3RyZWV0cyB0byBzYXZlIDQwLDAwMCBidXMgcmlkZXJzIDEyIG1pbnV0ZXMgZGFpbHkgYW5kIHNwZWVkIHVwIGFtYnVsYW5jZXMuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgbmV0U2NvcmU6IDI2LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICcrMjYgTmV0IFdlbGwtQmVpbmcnLFxuICAgICAgICAgIHN1bW1hcnk6ICdTYXZlcyB0aG91c2FuZHMgb2YgY29tbXV0ZXIgaG91cnMgYW5kIGN1dHMgYW1idWxhbmNlIGRlbGF5cyBhY3Jvc3MgdGhlIGVudGlyZSBjaXR5LicsXG4gICAgICAgIH0sXG4gICAgICAgIGthbnRpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnb3Bwb3NlZCcsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ1NlY3JldCBNYW5pcHVsYXRpb24nLFxuICAgICAgICAgIHN1bW1hcnk6ICdEZWNlaXZlcyBkcml2ZXJzIGFuZCB1c2VzIHRoZWlyIHRpbWUgYXMgYSBoaWRkZW4gdG9vbCB3aXRob3V0IGhvbmVzdCBjb25zZW50LicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnaG9uZXN0eSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdMYWNrcyBIb25lc3R5JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnRXZlbiBhIGdvb2QgY2l2aWMgZ29hbCB3ZWFrZW5zIGNoYXJhY3RlciB3aGVuIGFjaGlldmVkIHRocm91Z2ggc2VjcmVjeS4nLFxuICAgICAgICB9LFxuICAgICAgICB0cnVzdERlbHRhOiAtNyxcbiAgICAgICAgb3V0Y29tZU5hcnJhdGl2ZTpcbiAgICAgICAgICAnQnVzIHRpbWVzIGRyb3AgZHJhbWF0aWNhbGx5IGluIHdlZWsgb25lXHUyMDE0dW50aWwgYSBsb2NhbCBqb3VybmFsaXN0IGRpc2NvdmVycyB0aGUgaGlkZGVuIHJlcm91dGluZyBjb2RlLiBEcml2ZXJzIGZlZWwgdHJpY2tlZCwgc3BhcmtpbmcgcHJvdGVzdHMuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnU21hcnQtY2l0eSB0cmFmZmljIGFsZ29yaXRobXMgZmFjZSByZWFsIGJhY2tsYXNoIHdoZW5ldmVyIHJvdXRpbmcgcnVsZXMgb3BlcmF0ZSBhcyBhbiB1bmV4cGxhaW5lZCBcImJsYWNrIGJveC5cIicsXG4gICAgICAgIHRvb2xEYXRhOiB7XG4gICAgICAgICAgaW1wYWN0QXVkaXQ6IHtcbiAgICAgICAgICAgIGhlbHBlZDogJzQwLDAwMCBidXMgcmlkZXJzICYgZW1lcmdlbmN5IHZlaGljbGVzIHNhdmUgMTIgbWluL2RheScsXG4gICAgICAgICAgICBoYXJtZWQ6ICdTb2xvIGRyaXZlcnMgbG9zZSA2IG1pbi9kYXkgd2l0aG91dCBrbm93aW5nIHdoeScsXG4gICAgICAgICAgICBsb25nVGVybTogJ0hpZ2ggcmlzayBvZiBwdWJsaWMgYmFja2xhc2ggb25jZSBzZWNyZWN5IGxlYWtzJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGR1dHlDaGVja2xpc3Q6IHtcbiAgICAgICAgICAgIHVuaXZlcnNhbExhdzogZmFsc2UsXG4gICAgICAgICAgICByZXNwZWN0c1BlcnNvbnM6IGZhbHNlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IGZhbHNlLFxuICAgICAgICAgICAgbm90ZTogJ0hpZGVzIHN0ZWVyaW5nIHJ1bGVzIGZyb20gZHJpdmVycyB3aG8gcGFpZCBmb3IgbmV1dHJhbCBuYXZpZ2F0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnUGF0ZXJuYWxpc3RpYyBzZWNyZWN5JyxcbiAgICAgICAgICAgIGdvbGRlbk1lYW5TdGF0dXM6ICdEZWZpY2llbmN5IG9mIHRyYW5zcGFyZW5jeScsXG4gICAgICAgICAgICBpbnN0aXR1dGlvbmFsQ3VsdHVyZTogJ0VuZHMtanVzdGlmeS10aGUtbWVhbnMgZ292ZXJuYW5jZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXF1YWxfbmV1dHJhbF9ncmlkJyxcbiAgICAgICAgbGFiZWw6ICdPcHRpb24gQicsXG4gICAgICAgIHNob3J0VGl0bGU6ICdTdHJpY3QgTmV1dHJhbCBSb3V0aW5nJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1RyZWF0IGV2ZXJ5IHZlaGljbGUgaWRlbnRpY2FsbHkgaW4gdGhlIHJvdXRpbmcgYWxnb3JpdGhtXHUyMDE0bmV2ZXIgcmVyb3V0aW5nIHNvbG8gY2FycyB1bmxlc3MgYW4gYW1idWxhbmNlIHNpcmVuIGlzIHBoeXNpY2FsbHkgYmVoaW5kIHRoZW0uJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnb3Bwb3NlZCcsXG4gICAgICAgICAgbmV0U2NvcmU6IC0xMCxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnLTEwIE5ldCBXZWxsLUJlaW5nJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnTGVhdmVzIDQwLDAwMCBidXMgcmlkZXJzIHN0dWNrIGluIGdyaWRsb2NrIHRvIHByZXNlcnZlIHRpbnkgY29udmVuaWVuY2VzIGZvciBzb2xvIGNhcnMuJyxcbiAgICAgICAgfSxcbiAgICAgICAga2FudGlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnRXF1YWwgUnVsZXMgS2VwdCcsXG4gICAgICAgICAgc3VtbWFyeTogJ0FwcGxpZXMgb25lIHRyYW5zcGFyZW50LCB1bml2ZXJzYWwgcnVsZSB0byBldmVyeSByb2FkIHVzZXIgd2l0aCB6ZXJvIGRlY2VwdGlvbi4nLFxuICAgICAgICB9LFxuICAgICAgICB2aXJ0dWU6IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnbWl4ZWQnLFxuICAgICAgICAgIHRyYWl0czogWydqdXN0aWNlJ10sXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0ZhaXJuZXNzLCBMb3cgSW5pdGlhdGl2ZScsXG4gICAgICAgICAgc3VtbWFyeTogJ0hvbmVzdCBhbmQgZXF1YWwsIHRob3VnaCBzbG93IHRvIHJlbGlldmUgZGFpbHkgaGFyZHNoaXAgZm9yIHRyYW5zaXQgY29tbXV0ZXJzLicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IDQsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ0RyaXZlcnMgYXBwcmVjaWF0ZSB0aGUgY2xlYXIsIGZhaXIgcnVsZWJvb2ssIHRob3VnaCBidXMgcmlkZXJzIHJlbWFpbiBmcnVzdHJhdGVkIGJ5IGNyb3dkZWQgcnVzaC1ob3VyIGJvdHRsZW5lY2tzLicsXG4gICAgICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAgICAgJ05ldC1uZXV0cmFsaXR5IGFuZCBlcXVhbC1hY2Nlc3MgZGViYXRlcyB3ZWlnaCBzdHJpY3QgdW5pZm9ybSBydWxlcyBhZ2FpbnN0IHByaW9yaXR5IGxhbmVzIGZvciBwdWJsaWMgZ29vZHMuJyxcbiAgICAgICAgdG9vbERhdGE6IHtcbiAgICAgICAgICBpbXBhY3RBdWRpdDoge1xuICAgICAgICAgICAgaGVscGVkOiAnU29sbyBkcml2ZXJzIGtlZXAgcHJlZGljdGFibGUsIGVxdWFsIHRyYXZlbCB0aW1lcycsXG4gICAgICAgICAgICBoYXJtZWQ6ICdCdXMgY29tbXV0ZXJzIGNvbnRpbnVlIGxvc2luZyBob3VycyBlYWNoIHdlZWsnLFxuICAgICAgICAgICAgbG9uZ1Rlcm06ICdTdGVhZHkgdHJ1c3QsIHNsb3dlciBzaGlmdCB0b3dhcmQgcHVibGljIHRyYW5zaXQnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiB0cnVlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiB0cnVlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IHRydWUsXG4gICAgICAgICAgICBub3RlOiAnRXZlcnkgZHJpdmVyIGlzIHRyZWF0ZWQgdW5kZXIgaWRlbnRpY2FsLCBvcGVubHkgcHVibGlzaGVkIHJ1bGVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnU3RyaWN0IHByb2NlZHVyYWwgZmFpcm5lc3MnLFxuICAgICAgICAgICAgZ29sZGVuTWVhblN0YXR1czogJ0ZhaXIsIHRob3VnaCBzbGlnaHRseSByaWdpZCcsXG4gICAgICAgICAgICBpbnN0aXR1dGlvbmFsQ3VsdHVyZTogJ1J1bGUtYm91bmQgbXVuaWNpcGFsIG5ldXRyYWxpdHknLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RyYW5zcGFyZW50X2NpdmljX2xhbmUnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBDJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ09wZW4gQ2l2aWMtUHJpb3JpdHkgQ2hhcnRlcicsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdQdWJsaXNoIHRoZSBidXMtYW5kLWFtYnVsYW5jZSBwcmlvcml0eSBydWxlIG9wZW5seSwgaG9sZCBhIHRvd24gdm90ZSwgYW5kIGdpdmUgcmVyb3V0ZWQgY2FycyBhIHNtYWxsIHRvbGwgY3JlZGl0IGluIHJldHVybi4nLFxuICAgICAgICB1dGlsaXRhcmlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBuZXRTY29yZTogMTksXG4gICAgICAgICAgc2NvcmVMYWJlbDogJysxOSBOZXQgV2VsbC1CZWluZycsXG4gICAgICAgICAgc3VtbWFyeTogJ0NhcHR1cmVzIG1vc3Qgb2YgdGhlIHRyYW5zaXQgc3BlZWQtdXAgd2hpbGUgY29tcGVuc2F0aW5nIGluY29udmVuaWVuY2VkIGRyaXZlcnMuJyxcbiAgICAgICAgfSxcbiAgICAgICAga2FudGlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnQ29uc2VudCAmIFVuaXZlcnNhbCBSdWxlJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnT3Blbmx5IGFncmVlZCBydWxlcyB3aXRoIGZhaXIgcmVjaXByb2NpdHkgcmVzcGVjdCBldmVyeSBjaXRpemVuXHUyMDE5cyBkaWduaXR5LicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnaG9uZXN0eScsICdqdXN0aWNlJywgJ2NvbXBhc3Npb24nXSxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnR29sZGVuIE1lYW4gQmFsYW5jZScsXG4gICAgICAgICAgc3VtbWFyeTogJ0NvbWJpbmVzIGhvbmVzdHksIGNpdmljIGZhaXJuZXNzLCBhbmQgcHJhY3RpY2FsIGNhcmUgZm9yIGNvbW11dGVycy4nLFxuICAgICAgICB9LFxuICAgICAgICB0cnVzdERlbHRhOiAxMCxcbiAgICAgICAgb3V0Y29tZU5hcnJhdGl2ZTpcbiAgICAgICAgICAnQWZ0ZXIgYSBsaXZlbHkgdG93biBoYWxsLCA3MiUgb2YgcmVzaWRlbnRzIGFwcHJvdmUgdGhlIHRyYW5zcGFyZW50IGNoYXJ0ZXIuIEFtYnVsYW5jZXMgYXJyaXZlIGZhc3RlciBhbmQgZHJpdmVycyBwcm91ZGx5IHNlZSB0aGVpciBjaXZpYyB0b2xsIGNyZWRpdHMuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnQ2l0aWVzIGxpa2UgU3RvY2tob2xtIGFuZCBMb25kb24gZm91bmQgcHVibGljIHRydXN0IHJvc2Ugc2hhcnBseSB3aGVuIGNvbmdlc3Rpb24gcG9saWNpZXMgd2VyZSBwYWlyZWQgd2l0aCBvcGVuIGRhdGEgYW5kIGNsZWFyIHRyYW5zaXQgYmVuZWZpdHMuJyxcbiAgICAgICAgdG9vbERhdGE6IHtcbiAgICAgICAgICBpbXBhY3RBdWRpdDoge1xuICAgICAgICAgICAgaGVscGVkOiAnNDAsMDAwIHJpZGVycyAmIGFtYnVsYW5jZXMgbW92ZSBmYXN0ZXI7IGRyaXZlcnMgZWFybiBjcmVkaXRzJyxcbiAgICAgICAgICAgIGhhcm1lZDogJ1Rha2VzIDIgbW9udGhzIGxvbmdlciB0byBsYXVuY2ggZHVlIHRvIHB1YmxpYyB2b3RlJyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnU3Ryb25nLCBkdXJhYmxlIGNpdmljIHRydXN0IGluIHNtYXJ0LWNpdHkgdGVjaCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkdXR5Q2hlY2tsaXN0OiB7XG4gICAgICAgICAgICB1bml2ZXJzYWxMYXc6IHRydWUsXG4gICAgICAgICAgICByZXNwZWN0c1BlcnNvbnM6IHRydWUsXG4gICAgICAgICAgICBwcm9taXNlS2VwdDogdHJ1ZSxcbiAgICAgICAgICAgIG5vdGU6ICdEZW1vY3JhdGljIGNvbnNlbnQgdHVybnMgcmVyb3V0aW5nIGludG8gYSBzaGFyZWQgY2l2aWMgYWdyZWVtZW50LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnVHJhbnNwYXJlbnQgY2l2aWMgc3Rld2FyZHNoaXAnLFxuICAgICAgICAgICAgZ29sZGVuTWVhblN0YXR1czogJ0dvbGRlbiBNZWFuIG9mIGp1c3RpY2UgYW5kIGhvbmVzdHknLFxuICAgICAgICAgICAgaW5zdGl0dXRpb25hbEN1bHR1cmU6ICdDb2xsYWJvcmF0aXZlLCBvcGVuLWdvdmVybm1lbnQgdGVjaCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8yX3NjaG9sYXJzaGlwX2FpJyxcbiAgICBpbmRleDogMSxcbiAgICBjYXRlZ29yeTogJ3RlY2gnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdUZWNoIEV0aGljcyBcdTAwQjcgQ2FzZSAyIG9mIDYnLFxuICAgIHRpdGxlOiAnVGhlIFNjaG9sYXJzaGlwIEFsZ29yaXRobScsXG4gICAgc3VidGl0bGU6ICdBbGdvcml0aG1pYyBCaWFzLCBTdHVkZW50IFByaXZhY3kgJiBTcGVlZCcsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQSByZWdpb25hbCBmb3VuZGF0aW9uIGdldHMgMTIsMDAwIHN0dWRlbnQgc2Nob2xhcnNoaXAgYXBwbGljYXRpb25zLiBJdHMgbmV3IEFJIHNjcmVlbmVyIGZpbmlzaGVzIHJldmlld3MgMTB4IGZhc3RlciBhbmQgbGV0cyB0aGVtIGZ1bmQgNDAgZXh0cmEgc3R1ZGVudHMgd2l0aCB0aGUgc2F2ZWQgYWRtaW4gYnVkZ2V0XHUyMDE0YnV0IGFuIGF1ZGl0IHJldmVhbHMgaXQgc2lsZW50bHkgcGVuYWxpemVzIHN0dWRlbnRzIGZyb20gcnVyYWwgemlwIGNvZGVzIHdpdGggZmV3ZXIgcGFzdCB3aW5uZXJzLicsXG4gICAgc3Rha2Vob2xkZXJzOiBbJzEyLDAwMCBTdHVkZW50IEFwcGxpY2FudHMnLCAnUnVyYWwgSGlnaCBTY2hvb2xzJywgJ0ZvdW5kYXRpb24gRG9ub3JzJ10sXG4gICAgbmV3Q29uY2VwdHM6IFsnYWxnb3JpdGhtaWNfYmlhcyddLFxuICAgIGZyYW1ld29ya0FncmVlbWVudDogJ2NsYXNoJyxcbiAgICBhZ3JlZW1lbnRTdW1tYXJ5OlxuICAgICAgJ0NMQVNIOiBMYXVuY2hpbmcgbm93IGZ1bmRzIDQwIGV4dHJhIHNjaG9sYXJzaGlwcyAoc2hvcnQtdGVybSBVdGlsaXRhcmlhbiBnYWluKSwgYnV0IEthbnRpYW5pc20gYW5kIFZpcnR1ZSBFdGhpY3MgcmVqZWN0IGFuIHVuZmFpciwgYmlhc2VkIHN5c3RlbSB0aGF0IHRyZWF0cyBydXJhbCBzdHVkZW50cyB1bmVxdWFsbHkuJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZGVwbG95X2Zhc3RfYWknLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBBJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ0RlcGxveSBBSSBOb3cgZm9yICs0MCBBd2FyZHMnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnVXNlIHRoZSBBSSBzY3JlZW5lciBpbW1lZGlhdGVseSB0byBzYXZlIHN0YWZmIGNvc3RzIGFuZCBhd2FyZCA0MCBhZGRpdGlvbmFsIHNjaG9sYXJzaGlwcyB0aGlzIHNlbWVzdGVyLCBwbGFubmluZyB0byBwYXRjaCB0aGUgYmlhcyBuZXh0IHllYXIuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnbWl4ZWQnLFxuICAgICAgICAgIG5ldFNjb3JlOiA5LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICcrOSBTaG9ydC1UZXJtIEdhaW4nLFxuICAgICAgICAgIHN1bW1hcnk6ICdGdW5kcyA0MCBtb3JlIHN0dWRlbnRzIHJpZ2h0IGF3YXksIHRob3VnaCB1bmZhaXJuZXNzIGhhcm1zIHJ1cmFsIGFwcGxpY2FudHNcdTIwMTkgZnV0dXJlcy4nLFxuICAgICAgICB9LFxuICAgICAgICBrYW50aWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdWaW9sYXRlcyBFcXVhbCBEaWduaXR5JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnSnVkZ2luZyBzdHVkZW50cyBieSB6aXAtY29kZSBoaXN0b3J5IHJhdGhlciB0aGFuIG1lcml0IGNhbm5vdCBiZSBhIGZhaXIgdW5pdmVyc2FsIHJ1bGUuJyxcbiAgICAgICAgfSxcbiAgICAgICAgdmlydHVlOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIHRyYWl0czogWydqdXN0aWNlJ10sXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0NvbXByb21pc2VzIEp1c3RpY2UnLFxuICAgICAgICAgIHN1bW1hcnk6ICdTYWNyaWZpY2VzIGZhaXJuZXNzIGZvciBjb252ZW5pZW5jZSBhbmQgc3BlZWQuJyxcbiAgICAgICAgfSxcbiAgICAgICAgdHJ1c3REZWx0YTogLTksXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ0ZvcnR5IGV4dHJhIHNjaG9sYXJzaGlwcyBnbyBvdXQsIGJ1dCBydXJhbCBwcmluY2lwYWxzIG5vdGljZSB6ZXJvIHN0dWRlbnRzIGZyb20gdGhyZWUgY291bnRpZXMgYWR2YW5jZWRcdTIwMTR0cmlnZ2VyaW5nIGEgcGFpbmZ1bCBwdWJsaWMgaW52ZXN0aWdhdGlvbi4nLFxuICAgICAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgICAgICdIaXJpbmcgYW5kIGFkbWlzc2lvbnMgYWxnb3JpdGhtcyBpbiB0aGUgcmVhbCB3b3JsZCBoYXZlIGJlZW4gcHVsbGVkIGFmdGVyIGF1ZGl0cyByZXZlYWxlZCBoaWRkZW4gemlwLWNvZGUgcHJveHkgYmlhcy4nLFxuICAgICAgICB0b29sRGF0YToge1xuICAgICAgICAgIGltcGFjdEF1ZGl0OiB7XG4gICAgICAgICAgICBoZWxwZWQ6ICc0MCBhZGRpdGlvbmFsIHVyYmFuL3N1YnVyYmFuIHN0dWRlbnRzIHJlY2VpdmUgZnVuZGluZycsXG4gICAgICAgICAgICBoYXJtZWQ6ICdRdWFsaWZpZWQgcnVyYWwgc3R1ZGVudHMgdW5mYWlybHkgZmlsdGVyZWQgb3V0JyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnRGFtYWdlcyBmb3VuZGF0aW9uIHJlcHV0YXRpb24gYW5kIHdpZGVucyBvcHBvcnR1bml0eSBnYXBzJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGR1dHlDaGVja2xpc3Q6IHtcbiAgICAgICAgICAgIHVuaXZlcnNhbExhdzogZmFsc2UsXG4gICAgICAgICAgICByZXNwZWN0c1BlcnNvbnM6IGZhbHNlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IGZhbHNlLFxuICAgICAgICAgICAgbm90ZTogJ0JyZWFrcyB0aGUgcHJvbWlzZSBvZiBhIGZhaXIsIG1lcml0LWJhc2VkIHJldmlldy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgY2hhcmFjdGVyUmVmbGVjdGlvbjoge1xuICAgICAgICAgICAgaGFiaXRCdWlsdDogJ0VmZmljaWVuY3kgb3ZlciBmYWlybmVzcycsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnRGVmaWNpZW5jeSBvZiBqdXN0aWNlJyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnVW5jcml0aWNhbCB0cnVzdCBpbiBhdXRvbWF0ZWQgc2NvcmVzJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhdWRpdF9hbmRfaHlicmlkJyxcbiAgICAgICAgbGFiZWw6ICdPcHRpb24gQicsXG4gICAgICAgIHNob3J0VGl0bGU6ICdQYXVzZSBBSSAmIFJ1biBBdWRpdGVkIEh5YnJpZCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdSZW1vdmUgemlwLWNvZGUgZmVhdHVyZXMsIHBhaXIgQUkgc29ydGluZyB3aXRoIGh1bWFuIHJldmlld2VycyBmb3IgZXZlcnkgYm9yZGVybGluZSBjYXNlLCBhbmQgcHVibGlzaCBhIHBsYWluLWxhbmd1YWdlIGZhaXJuZXNzIHJlcG9ydCAoZnVuZGluZyAxNSBleHRyYSBhd2FyZHMgaW5zdGVhZCBvZiA0MCkuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgbmV0U2NvcmU6IDIwLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICcrMjAgQmFsYW5jZWQgSW1wYWN0JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnU3RpbGwgYWRkcyAxNSBzY2hvbGFyc2hpcHMgd2hpbGUgZW5zdXJpbmcgZGVzZXJ2aW5nIHN0dWRlbnRzIGZyb20gZXZlcnkgdG93biBnZXQgYSByZWFsIGNoYW5jZS4nLFxuICAgICAgICB9LFxuICAgICAgICBrYW50aWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ2Zhdm9yZWQnLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdGYWlybmVzcyAmIFRyYW5zcGFyZW5jeScsXG4gICAgICAgICAgc3VtbWFyeTogJ1Jlc3BlY3RzIGV2ZXJ5IGFwcGxpY2FudCBhcyBhbiBpbmRpdmlkdWFsIHJhdGhlciB0aGFuIGEgc3RhdGlzdGljYWwgc3RlcmVvdHlwZS4nLFxuICAgICAgICB9LFxuICAgICAgICB2aXJ0dWU6IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgdHJhaXRzOiBbJ2p1c3RpY2UnLCAnaG9uZXN0eScsICdjb3VyYWdlJ10sXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0p1c3RpY2UgKyBIb25lc3R5JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnU2hvd3MgY291cmFnZSB0byBwYXVzZSBhIGZsYXNoeSB0b29sIHVudGlsIGl0IHRydWx5IHNlcnZlcyBldmVyeW9uZSBmYWlybHkuJyxcbiAgICAgICAgfSxcbiAgICAgICAgdHJ1c3REZWx0YTogOSxcbiAgICAgICAgb3V0Y29tZU5hcnJhdGl2ZTpcbiAgICAgICAgICAnVGhlIGh5YnJpZCByZXZpZXcgdGFrZXMgdGhyZWUgZXh0cmEgd2Vla3MsIGJ1dCBzdHVkZW50cyBmcm9tIGV2ZXJ5IGNvdW50eVx1MjAxNGluY2x1ZGluZyBmaXJzdC1nZW5lcmF0aW9uIHJ1cmFsIHNjaG9sYXJzXHUyMDE0d2luIGF3YXJkcywgYW5kIGRvbm9ycyBwcmFpc2UgdGhlIGhvbmVzdCBhdWRpdC4nLFxuICAgICAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgICAgICdSZWFsIEFJIGV0aGljcyB0ZWFtcyB1c2UgXCJodW1hbi1pbi10aGUtbG9vcFwiIHJldmlld3MgYW5kIGJpYXMgYXVkaXRzIGJlZm9yZSBkZXBsb3lpbmcgaGlnaC1zdGFrZXMgZGVjaXNpb24gc29mdHdhcmUuJyxcbiAgICAgICAgdG9vbERhdGE6IHtcbiAgICAgICAgICBpbXBhY3RBdWRpdDoge1xuICAgICAgICAgICAgaGVscGVkOiAnRmFpciByZXZpZXcgZm9yIGFsbCAxMiwwMDAgYXBwbGljYW50cyArIDE1IG5ldyBhd2FyZHMnLFxuICAgICAgICAgICAgaGFybWVkOiAnMjUgZmV3ZXIgZXh0cmEgYXdhcmRzIHRoYW4gZnVsbCBhdXRvbWF0aW9uJyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnU2V0cyBhIHRydXN0ZWQgcmVnaW9uYWwgc3RhbmRhcmQgZm9yIGZhaXIgQUknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiB0cnVlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiB0cnVlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IHRydWUsXG4gICAgICAgICAgICBub3RlOiAnVXBob2xkcyBlcXVhbCBjb25zaWRlcmF0aW9uIGFuZCBob25lc3QgZGlzY2xvc3VyZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgY2hhcmFjdGVyUmVmbGVjdGlvbjoge1xuICAgICAgICAgICAgaGFiaXRCdWlsdDogJ0NvbnNjaWVudGlvdXMgZmFpcm5lc3MnLFxuICAgICAgICAgICAgZ29sZGVuTWVhblN0YXR1czogJ0dvbGRlbiBNZWFuIGJldHdlZW4gc2xvdyBidXJlYXVjcmFjeSBhbmQgcmVja2xlc3MgYXV0b21hdGlvbicsXG4gICAgICAgICAgICBpbnN0aXR1dGlvbmFsQ3VsdHVyZTogJ0FjY291bnRhYmxlIGlubm92YXRpb24nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfM19lcl90cmlhZ2UnLFxuICAgIGluZGV4OiAyLFxuICAgIGNhdGVnb3J5OiAnbWVkaWNhbCcsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ01lZGljYWwgRXRoaWNzIFx1MDBCNyBDYXNlIDMgb2YgNicsXG4gICAgdGl0bGU6ICdTdG9ybS1OaWdodCBFUiBUcmlhZ2UnLFxuICAgIHN1YnRpdGxlOiAnTGltaXRlZCBJQ1UgQmVkczogTWF4aW1pemluZyBMaXZlcyB2cy4gRXF1YWwgUXVldWUnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0Egc2V2ZXJlIGljZSBzdG9ybSBrbm9ja3Mgb3V0IHBvd2VyIGFjcm9zcyB0d28gY291bnRpZXMuIFlvdXIgY29tbXVuaXR5IGhvc3BpdGFsIGhhcyBvbmx5IDEgcmVtYWluaW5nIHBlZGlhdHJpYy9hZHVsdCBJQ1UgdmVudGlsYXRvciB0b25pZ2h0LiBUd28gcGF0aWVudHMgYXJyaXZlIG1pbnV0ZXMgYXBhcnQ6IFBhdGllbnQgMSAoYXJyaXZlZCBmaXJzdCwgYWdlIDc4LCBjb21wbGV4IGNvbmRpdGlvbiwgNDAlIHJlY292ZXJ5IG9kZHMpIGFuZCBQYXRpZW50IDIgKGFycml2ZWQgNCBtaW51dGVzIGxhdGVyLCBhZ2UgMTksIGFjdXRlIGFzdGhtYSBjcmlzaXMsIDkyJSByZWNvdmVyeSBvZGRzKS4nLFxuICAgIHN0YWtlaG9sZGVyczogWydQYXRpZW50IDEgJiBGYW1pbHknLCAnUGF0aWVudCAyICYgRmFtaWx5JywgJ0V4aGF1c3RlZCBFUiBEb2N0b3JzJ10sXG4gICAgbmV3Q29uY2VwdHM6IFsndHJpYWdlJ10sXG4gICAgZnJhbWV3b3JrQWdyZWVtZW50OiAnY2xhc2gnLFxuICAgIGFncmVlbWVudFN1bW1hcnk6XG4gICAgICAnU0hBUlAgQ0xBU0g6IFV0aWxpdGFyaWFuaXNtIHN0cm9uZ2x5IGZhdm9ycyBQYXRpZW50IDIgKGhpZ2hlc3Qgc3Vydml2YWwgb2RkcyAmIGxpZmUteWVhcnMgc2F2ZWQpLCB3aGlsZSBzdHJpY3QgS2FudGlhbiBlcXVhbC13b3J0aCB3YXJucyBhZ2FpbnN0IHJhbmtpbmcgb25lIGh1bWFuIGxpZmUgYXMgXCJtb3JlIHZhbHVhYmxlXCIgdGhhbiBhbm90aGVyLicsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3RyaWFnZV9zdXJ2aXZhbF9vZGRzJyxcbiAgICAgICAgbGFiZWw6ICdPcHRpb24gQScsXG4gICAgICAgIHNob3J0VGl0bGU6ICdQcmlvcml0aXplIEhpZ2hlc3QgUmVjb3ZlcnkgT2RkcycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdBc3NpZ24gdGhlIHZlbnRpbGF0b3IgdG8gUGF0aWVudCAyICg5MiUgcmVjb3Zlcnkgb2Rkcykgd2hpbGUgZ2l2aW5nIFBhdGllbnQgMSBkZWRpY2F0ZWQgbWFudWFsIG94eWdlbiBzdXBwb3J0IGFuZCB0b3AgcHJpb3JpdHkgZm9yIHRoZSBuZXh0IGVtZXJnZW5jeSB0cmFuc2Zlci4nLFxuICAgICAgICB1dGlsaXRhcmlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBuZXRTY29yZTogMjIsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJysyMiBMaXZlcyAmIFllYXJzIFNhdmVkJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnTWF4aW1pemVzIHRoZSBzdGF0aXN0aWNhbCBjaGFuY2Ugb2Ygc2F2aW5nIGEgbGlmZSBhbmQgcHJlc2VydmVzIGRlY2FkZXMgb2YgaGVhbHRoeSB5ZWFycy4nLFxuICAgICAgICB9LFxuICAgICAgICBrYW50aWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdVbmVxdWFsIExpZmUgVmFsdWF0aW9uJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnU3RydWdnbGVzIHdpdGggS2FudFx1MjAxOXMgcHJpbmNpcGxlIHRoYXQgZXZlcnkgaHVtYW4gYmVpbmcgaGFzIGVxdWFsLCBwcmljZWxlc3MgZGlnbml0eSByZWdhcmRsZXNzIG9mIGFnZS4nLFxuICAgICAgICB9LFxuICAgICAgICB2aXJ0dWU6IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnbWl4ZWQnLFxuICAgICAgICAgIHRyYWl0czogWydjb3VyYWdlJywgJ2NvbXBhc3Npb24nXSxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnSGFyZCBDbGluaWNhbCBDb3VyYWdlJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnUmVxdWlyZXMgdHJhZ2ljIGNvdXJhZ2U7IHN0YXlzIHZpcnR1b3VzIG9ubHkgd2hlbiBwYWlyZWQgd2l0aCBkZWVwIGNvbXBhc3Npb24gZm9yIFBhdGllbnQgMVx1MjAxOXMgZmFtaWx5LicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IDMsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ1BhdGllbnQgMiBzdGFiaWxpemVzIHJhcGlkbHkgYW5kIHJlY292ZXJzIGZ1bGx5LiBQYXRpZW50IDEgaXMgc3VzdGFpbmVkIGJ5IG51cnNlcyB1bnRpbCBhIGhlbGljb3B0ZXIgdHJhbnNmZXIgYXJyaXZlcyB0d28gaG91cnMgbGF0ZXIsIHRob3VnaCB0aGUgZmFtaWx5IGdyaWV2ZXMgdGhlIHRlbnNlIHdhaXQuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnUmVhbCBob3NwaXRhbCBkaXNhc3RlciB0cmlhZ2UgcHJvdG9jb2xzIHVzZSBvYmplY3RpdmUgc3Vydml2YWJpbGl0eSBzY29yZXMgd2hpbGUgZ3VhcmFudGVlaW5nIHBhbGxpYXRpdmUgYW5kIHRyYW5zZmVyIGNhcmUgZm9yIGV2ZXJ5IHBhdGllbnQuJyxcbiAgICAgICAgdG9vbERhdGE6IHtcbiAgICAgICAgICBpbXBhY3RBdWRpdDoge1xuICAgICAgICAgICAgaGVscGVkOiAnUGF0aWVudCAyIGhhcyBhIDkyJSBjaGFuY2Ugb2YgZnVsbCByZWNvdmVyeScsXG4gICAgICAgICAgICBoYXJtZWQ6ICdQYXRpZW50IDEgZmFjZXMgaGlnaGVyIHJpc2sgd2FpdGluZyBmb3IgdHJhbnNmZXInLFxuICAgICAgICAgICAgbG9uZ1Rlcm06ICdDbGVhciBtZWRpY2FsIGNyaXRlcmlhIGhlbHAgRVIgdGVhbXMgYWN0IGRlY2lzaXZlbHkgaW4gY3Jpc2VzJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGR1dHlDaGVja2xpc3Q6IHtcbiAgICAgICAgICAgIHVuaXZlcnNhbExhdzogdHJ1ZSxcbiAgICAgICAgICAgIHJlc3BlY3RzUGVyc29uczogZmFsc2UsXG4gICAgICAgICAgICBwcm9taXNlS2VwdDogdHJ1ZSxcbiAgICAgICAgICAgIG5vdGU6ICdUcmFuc3BhcmVudCBjcmlzaXMgcnVsZSwgeWV0IHJpc2tzIHRyZWF0aW5nIG9sZGVyIHBhdGllbnRzIGFzIGxvd2VyIHByaW9yaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnU3RlYWR5IGNyaXNpcyBkaXNjZXJubWVudCcsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnQmFsYW5jZWQgYmV0d2VlbiBjb2xkIG1hdGggYW5kIGVtb3Rpb25hbCBwYXJhbHlzaXMnLFxuICAgICAgICAgICAgaW5zdGl0dXRpb25hbEN1bHR1cmU6ICdFdmlkZW5jZS1ndWlkZWQgZW1lcmdlbmN5IGNhcmUnLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZpcnN0X2NvbWVfZXF1YWwnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBCJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ0hvbm9yIFN0cmljdCBGaXJzdC1Db21lIFF1ZXVlJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0Fzc2lnbiB0aGUgdmVudGlsYXRvciB0byBQYXRpZW50IDEgd2hvIGFycml2ZWQgZmlyc3QsIHRyZWF0aW5nIGJvdGggbGl2ZXMgd2l0aCBzdHJpY3QgcHJvY2VkdXJhbCBlcXVhbGl0eSB3aGlsZSBydXNoaW5nIGEgYmFja3VwIHVuaXQgZm9yIFBhdGllbnQgMi4nLFxuICAgICAgICB1dGlsaXRhcmlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICBuZXRTY29yZTogLTE0LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICctMTQgU3Vydml2YWwgT2RkcycsXG4gICAgICAgICAgc3VtbWFyeTogJ1Jpc2tzIGxvc2luZyBib3RoIHBhdGllbnRzIGlmIHRoZSBsb3dlci1vZGRzIGNhc2UgdGllcyB1cCB0aGUgbG9uZSBtYWNoaW5lIHdoaWxlIFBhdGllbnQgMiBkZXRlcmlvcmF0ZXMuJyxcbiAgICAgICAgfSxcbiAgICAgICAga2FudGlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnRXF1YWwgSHVtYW4gRGlnbml0eScsXG4gICAgICAgICAgc3VtbWFyeTogJ1JlZnVzZXMgdG8gd2VpZ2ggb25lIHBlcnNvblx1MjAxOXMgd29ydGggYWdhaW5zdCBhbm90aGVyXHUyMDE5czsgZm9sbG93cyBhIG5ldXRyYWwsIHVuYmlhc2VkIGFycml2YWwgcnVsZS4nLFxuICAgICAgICB9LFxuICAgICAgICB2aXJ0dWU6IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnbWl4ZWQnLFxuICAgICAgICAgIHRyYWl0czogWydqdXN0aWNlJ10sXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ1Byb2NlZHVyYWwgSnVzdGljZScsXG4gICAgICAgICAgc3VtbWFyeTogJ0ltcGFydGlhbCBhbmQgcmVzcGVjdGZ1bCwgdGhvdWdoIGRvY3RvcnMgZmVlbCB0b3JuIHdhdGNoaW5nIGEgaGlnaGx5IHRyZWF0YWJsZSBjcmlzaXMgd29yc2VuLicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IDIsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ1BhdGllbnQgMSByZWNlaXZlcyBpbW1lZGlhdGUgdmVudGlsYXRpb24uIERvY3RvcnMgd29yayBmZXZlcmlzaGx5IHdpdGggbWFudWFsIGJhZy1tYXNrIHN1cHBvcnQgdG8ga2VlcCBQYXRpZW50IDIgYWxpdmUgdW50aWwgYSBuZWlnaGJvcmluZyBjbGluaWMgc2VuZHMgYSBzcGFyZSBtYWNoaW5lLicsXG4gICAgICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAgICAgJ1NvbWUgYmlvZXRoaWNpc3RzIGFkdm9jYXRlIGxvdHRlcnkgb3IgZmlyc3QtY29tZSBzeXN0ZW1zIHNwZWNpZmljYWxseSB0byBwcm90ZWN0IGVsZGVybHkgYW5kIGRpc2FibGVkIHBhdGllbnRzIGZyb20gYmlhcy4nLFxuICAgICAgICB0b29sRGF0YToge1xuICAgICAgICAgIGltcGFjdEF1ZGl0OiB7XG4gICAgICAgICAgICBoZWxwZWQ6ICdQYXRpZW50IDEgZ2V0cyBpbW1lZGlhdGUgY2FyZSB3aXRob3V0IGFnZSBkaXNjcmltaW5hdGlvbicsXG4gICAgICAgICAgICBoYXJtZWQ6ICdQYXRpZW50IDIgZmFjZXMgY3JpdGljYWwgZGVsYXkgZGVzcGl0ZSA5MiUgcmVjb3Zlcnkgb2RkcycsXG4gICAgICAgICAgICBsb25nVGVybTogJ1JlYXNzdXJlcyBzZW5pb3JzIHRoZXkgd2lsbCBub3QgYmUgc2lkZWxpbmVkIGluIGVtZXJnZW5jaWVzJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGR1dHlDaGVja2xpc3Q6IHtcbiAgICAgICAgICAgIHVuaXZlcnNhbExhdzogdHJ1ZSxcbiAgICAgICAgICAgIHJlc3BlY3RzUGVyc29uczogdHJ1ZSxcbiAgICAgICAgICAgIHByb21pc2VLZXB0OiB0cnVlLFxuICAgICAgICAgICAgbm90ZTogJ1RyZWF0cyBldmVyeSBodW1hbiBsaWZlIGFzIGVxdWFsbHkgcHJpY2VsZXNzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnSW1wYXJ0aWFsIHJlc3BlY3QgZm9yIGVsZGVycycsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnU3Ryb25nIGp1c3RpY2UsIHRlc3RlZCBieSB1cmdlbnQgbWVkaWNhbCBuZWVkJyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnU3RyaWN0IG5vbi1kaXNjcmltaW5hdGlvbicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV80X3VucHJvdmVuX2N1cmUnLFxuICAgIGluZGV4OiAzLFxuICAgIGNhdGVnb3J5OiAnbWVkaWNhbCcsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ01lZGljYWwgRXRoaWNzIFx1MDBCNyBDYXNlIDQgb2YgNicsXG4gICAgdGl0bGU6ICdUaGUgVW5wcm92ZW4gQ3VyZScsXG4gICAgc3VidGl0bGU6ICdGYXN0IE91dGJyZWFrIERhdGEgdnMuIEZ1bGwgSW5mb3JtZWQgQ29uc2VudCcsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQSBmYXN0LW1vdmluZyB3aW50ZXIgdmlydXMgaXMgZmlsbGluZyBjbGluaWNzLiBSZXNlYXJjaGVycyBoYXZlIGEgcHJvbWlzaW5nIGFudGl2aXJhbCBjYXBzdWxlIHRoYXQgcGFzc2VkIGVhcmx5IHNhZmV0eSBjaGVja3MgYnV0IGhhcyBub3QgZmluaXNoZWQgZnVsbCBzaWRlLWVmZmVjdCB0cmlhbHMuIEdpdmluZyBpdCBhdXRvbWF0aWNhbGx5IHRvIGFsbCBjbGluaWMgcGF0aWVudHMgY291bGQgY3V0IGhvc3BpdGFsaXphdGlvbnMgYnkgNDAlXHUyMDE0aWYgeW91IHNraXAgbGVuZ3RoeSBjb25zZW50IGV4cGxhbmF0aW9ucyB0aGF0IG1pZ2h0IHNjYXJlIGhhbGYgb2YgcGF0aWVudHMgYXdheS4nLFxuICAgIHN0YWtlaG9sZGVyczogWydDbGluaWMgUGF0aWVudHMnLCAnTWVkaWNhbCBSZXNlYXJjaGVycycsICdSZWdpb25hbCBIZWFsdGggRGVwYXJ0bWVudCddLFxuICAgIG5ld0NvbmNlcHRzOiBbJ2luZm9ybWVkX2NvbnNlbnQnXSxcbiAgICBmcmFtZXdvcmtBZ3JlZW1lbnQ6ICdjbGFzaCcsXG4gICAgYWdyZWVtZW50U3VtbWFyeTpcbiAgICAgICdTSEFSUCBDTEFTSDogU2tpcHBpbmcgZGV0YWlsZWQgd2FybmluZ3MgbWlnaHQgYm9vc3Qgc2hvcnQtdGVybSB1cHRha2UgKGNydWRlIFV0aWxpdGFyaWFuaXNtKSwgYnV0IEthbnRpYW4gSW5mb3JtZWQgQ29uc2VudCBhbmQgVmlydHVlIEhvbmVzdHkgc3RyaWN0bHkgZm9yYmlkIHRyZWF0aW5nIHBhdGllbnRzIGFzIHVua25vd2luZyB0ZXN0IHN1YmplY3RzLicsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2F1dG9fZGlzcGVuc2UnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBBJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ0Rpc3BlbnNlIFdpdGhvdXQgRnVsbCBXYXJuaW5nJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0luY2x1ZGUgdGhlIGV4cGVyaW1lbnRhbCBjYXBzdWxlIGluIHN0YW5kYXJkIGNhcmUgcGFja3Mgd2l0aCBvbmx5IGEgdGlueSBmaW5lLXByaW50IG5vdGUgc28gbW9yZSBwYXRpZW50cyB0YWtlIGl0IHF1aWNrbHkuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnbWl4ZWQnLFxuICAgICAgICAgIG5ldFNjb3JlOiA4LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICcrOCBTaG9ydC1UZXJtIFVwdGFrZScsXG4gICAgICAgICAgc3VtbWFyeTogJ0Zhc3RlciBzaG9ydC10ZXJtIGRyb3AgaW4gaG9zcGl0YWxpemF0aW9ucywgYnV0IHJpc2tzIHNldmVyZSBiYWNrbGFzaCBpZiBzaWRlIGVmZmVjdHMgYXBwZWFyLicsXG4gICAgICAgIH0sXG4gICAgICAgIGthbnRpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnb3Bwb3NlZCcsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ1Zpb2xhdGVzIEluZm9ybWVkIENvbnNlbnQnLFxuICAgICAgICAgIHN1bW1hcnk6ICdVc2VzIHBhdGllbnRzIGFzIGludm9sdW50YXJ5IHJlc2VhcmNoIHN1YmplY3RzIHdpdGhvdXQgaG9ub3JpbmcgdGhlaXIgcmlnaHQgdG8gZGVjaWRlIGFib3V0IHRoZWlyIG93biBib2RpZXMuJyxcbiAgICAgICAgfSxcbiAgICAgICAgdmlydHVlOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIHRyYWl0czogWydob25lc3R5JywgJ2NvbXBhc3Npb24nXSxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnRGlzaG9uZXN0IFBhdGVybmFsaXNtJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnRmFpbHMgaG9uZXN0eSBhbmQgdHJlYXRzIGZhbWlsaWVzIGxpa2UgY2hpbGRyZW4gcmF0aGVyIHRoYW4gcGFydG5lcnMgaW4gY2FyZS4nLFxuICAgICAgICB9LFxuICAgICAgICB0cnVzdERlbHRhOiAtMTIsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ0hvc3BpdGFsaXphdGlvbnMgZGlwIGluaXRpYWxseSwgYnV0IHdoZW4gNiUgb2YgcGF0aWVudHMgZXhwZXJpZW5jZSB1bmV4cGVjdGVkIGRpenppbmVzcyBhbmQgbGVhcm4gdGhlIGRydWcgd2FzIGV4cGVyaW1lbnRhbCwgY2xpbmljIHRydXN0IHBsdW1tZXRzLicsXG4gICAgICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAgICAgJ01vZGVybiBtZWRpY2FsIGV0aGljcyBjb2RlcyAobGlrZSB0aGUgQmVsbW9udCBSZXBvcnQpIHdlcmUgY3JlYXRlZCBzcGVjaWZpY2FsbHkgdG8gYmFuIHNlY3JldCBvciBwb29ybHkgZXhwbGFpbmVkIG1lZGljYWwgZXhwZXJpbWVudHMuJyxcbiAgICAgICAgdG9vbERhdGE6IHtcbiAgICAgICAgICBpbXBhY3RBdWRpdDoge1xuICAgICAgICAgICAgaGVscGVkOiAnU29tZSBwYXRpZW50cyByZWNvdmVyIGZhc3RlciBpbiB3ZWVrIG9uZScsXG4gICAgICAgICAgICBoYXJtZWQ6ICdQYXRpZW50cyBzdWZmZXIgdW53YXJuZWQgc2lkZSBlZmZlY3RzIGFuZCBsb3NlIGF1dG9ub215JyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnQ2F1c2VzIGxhc3RpbmcgZmVhciBvZiBmdXR1cmUgdmFjY2luZXMgYW5kIGNsaW5pY3MnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiBmYWxzZSxcbiAgICAgICAgICAgIHJlc3BlY3RzUGVyc29uczogZmFsc2UsXG4gICAgICAgICAgICBwcm9taXNlS2VwdDogZmFsc2UsXG4gICAgICAgICAgICBub3RlOiAnRGlyZWN0bHkgdmlvbGF0ZXMgaW5mb3JtZWQgY29uc2VudCBhbmQgYm9kaWx5IGF1dG9ub215LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnU2VjcmV0aXZlIG92ZXJyZWFjaCcsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnRGVmaWNpZW5jeSBvZiBob25lc3R5JyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnRXJvZGVzIGRvY3Rvci1wYXRpZW50IHRydXN0JyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwbGFpbl9sYW5ndWFnZV9jb25zZW50JyxcbiAgICAgICAgbGFiZWw6ICdPcHRpb24gQicsXG4gICAgICAgIHNob3J0VGl0bGU6ICdQbGFpbi1MYW5ndWFnZSBJbmZvcm1lZCBDb25zZW50JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1VzZSBhIGNsZWFyIDEtcGFnZSB2aXN1YWwgaGFuZG91dCBleHBsYWluaW5nIGJvdGggdGhlIHByb21pc2luZyBiZW5lZml0cyBhbmQgdW5rbm93biBzaWRlIGVmZmVjdHMsIGxldHRpbmcgZXZlcnkgcGF0aWVudCBmcmVlbHkgb3B0IGluIG9yIGRlY2xpbmUuJyxcbiAgICAgICAgdXRpbGl0YXJpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgbmV0U2NvcmU6IDE4LFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICcrMTggU3VzdGFpbmFibGUgSGVhbHRoJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnRmV3ZXIgcGVvcGxlIHRha2UgaXQgb24gZGF5IG9uZSwgYnV0IGhvbmVzdCBjb21tdW5pY2F0aW9uIGtlZXBzIGZhbWlsaWVzIHRydXN0aW5nIHB1YmxpYyBoZWFsdGggYWxsIHdpbnRlci4nLFxuICAgICAgICB9LFxuICAgICAgICBrYW50aWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ2Zhdm9yZWQnLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdBdXRvbm9teSBIb25vcmVkJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnVHJlYXRzIGV2ZXJ5IHBhdGllbnQgYXMgYSByYXRpb25hbCBkZWNpc2lvbi1tYWtlciB3aXRoIGZ1bGwgZGlnbml0eSBhbmQgY29uc2VudC4nLFxuICAgICAgICB9LFxuICAgICAgICB2aXJ0dWU6IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgdHJhaXRzOiBbJ2hvbmVzdHknLCAnY29tcGFzc2lvbicsICdjb3VyYWdlJ10sXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0hvbmVzdHkgKyBDb21wYXNzaW9uJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnQnVpbGRzIHRydXN0d29ydGh5LCBjYXJpbmcgbWVkaWNpbmUgdGhhdCByZXNwZWN0cyBmYW1pbGllcy4nLFxuICAgICAgICB9LFxuICAgICAgICB0cnVzdERlbHRhOiAxMCxcbiAgICAgICAgb3V0Y29tZU5hcnJhdGl2ZTpcbiAgICAgICAgICAnQWJvdXQgNjUlIG9mIHBhdGllbnRzIGZyZWVseSBvcHQgaW4gYWZ0ZXIgcmVhZGluZyB0aGUgY2xlYXIgZ3VpZGUuIFdoZW4gbWlsZCBkaXp6aW5lc3MgYXBwZWFycywgcGF0aWVudHMgYWxyZWFkeSBrbm93IHdoYXQgdG8gZXhwZWN0IGFuZCByZXBvcnQgaXQgcHJvbXB0bHkuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnSG9zcGl0YWxzIHVzZSBwbGFpbi1sYW5ndWFnZSBkZWNpc2lvbiBhaWRzIHNvIHBhdGllbnRzIGFuZCBwYXJlbnRzIGNhbiBtYWtlIGdlbnVpbmVseSBpbmZvcm1lZCBjaG9pY2VzIHRvZ2V0aGVyIHdpdGggZG9jdG9ycy4nLFxuICAgICAgICB0b29sRGF0YToge1xuICAgICAgICAgIGltcGFjdEF1ZGl0OiB7XG4gICAgICAgICAgICBoZWxwZWQ6ICdQYXRpZW50cyBtYWtlIHNhZmUsIGluZm9ybWVkIGNob2ljZXM7IGFjY3VyYXRlIHNpZGUtZWZmZWN0IHRyYWNraW5nJyxcbiAgICAgICAgICAgIGhhcm1lZDogJ1NsaWdodGx5IHNsb3dlciBpbml0aWFsIHJvbGxvdXQnLFxuICAgICAgICAgICAgbG9uZ1Rlcm06ICdTdHJlbmd0aGVucyBwdWJsaWMgY29uZmlkZW5jZSBpbiBtZWRpY2FsIHNjaWVuY2UnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiB0cnVlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiB0cnVlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IHRydWUsXG4gICAgICAgICAgICBub3RlOiAnRXhlbXBsaWZpZXMgS2FudGlhbiByZXNwZWN0IGZvciBwZXJzb25zLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnUmVzcGVjdGZ1bCBjYW5kb3InLFxuICAgICAgICAgICAgZ29sZGVuTWVhblN0YXR1czogJ0dvbGRlbiBNZWFuIG9mIGhvbmVzdHkgYW5kIGNhcmUnLFxuICAgICAgICAgICAgaW5zdGl0dXRpb25hbEN1bHR1cmU6ICdQYXRpZW50LWNlbnRlcmVkIG1lZGljYWwgZXRoaWNzJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzVfd2hpc3RsZWJsb3dpbmcnLFxuICAgIGluZGV4OiA0LFxuICAgIGNhdGVnb3J5OiAnY2l2aWMnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdDaXZpYyBFdGhpY3MgXHUwMEI3IENhc2UgNSBvZiA2JyxcbiAgICB0aXRsZTogJ1RoZSBRdWlldCBXYXRlciBSZXBvcnQnLFxuICAgIHN1YnRpdGxlOiAnV2hpc3RsZWJsb3dpbmc6IFdvcmtwbGFjZSBOREEgdnMuIEZhbWlseSBTYWZldHknLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0FzIGEganVuaW9yIHdhdGVyLXF1YWxpdHkgYW5hbHlzdCwgeW91IHNpZ25lZCBhIHN0cmljdCBub24tZGlzY2xvc3VyZSBhZ3JlZW1lbnQgKE5EQSkgcHJvbWlzaW5nIG5ldmVyIHRvIHNoYXJlIGludGVybmFsIGxhYiB0ZXN0cy4gVG9kYXkgeW91IHVuY292ZXIgZWxldmF0ZWQgbGVhZCByZWFkaW5ncyBpbiBwaXBlcyBzZXJ2aW5nIHRocmVlIGVsZW1lbnRhcnkgc2Nob29scy4gWW91ciBzdXBlcnZpc29yIG9yZGVycyB5b3UgdG8gXCJ3YWl0IDYgbW9udGhzIGZvciBhIHF1aWV0IHJlLXRlc3RcIiB0byBhdm9pZCBwYW5pYyBhbmQgbGF3c3VpdHMuJyxcbiAgICBzdGFrZWhvbGRlcnM6IFsnMSwyMDAgRWxlbWVudGFyeSBTdHVkZW50cycsICdXYXRlciBVdGlsaXR5IENvd29ya2VycycsICdUb3duIFJlZ3VsYXRvcnMnXSxcbiAgICBuZXdDb25jZXB0czogWyd3aGlzdGxlYmxvd2luZyddLFxuICAgIGZyYW1ld29ya0FncmVlbWVudDogJ2NsYXNoJyxcbiAgICBhZ3JlZW1lbnRTdW1tYXJ5OlxuICAgICAgJ0RFRVAgRFVUWSBDT05GTElDVDogVXRpbGl0YXJpYW5pc20gYW5kIFZpcnR1ZSBDb3VyYWdlIHVyZ2UgcHJvdGVjdGluZyB0aGUgY2hpbGRyZW4gaW1tZWRpYXRlbHksIHdoaWxlIEthbnRpYW5pc20gZmFjZXMgYSBjbGFzaCBiZXR3ZWVuIHR3byBkdXRpZXNcdTIwMTRrZWVwaW5nIGFuIE5EQSBwcm9taXNlIHZzLiBwcmV2ZW50aW5nIGhpZGRlbiBoYXJtLicsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2ZvbGxvd19uZGFfd2FpdCcsXG4gICAgICAgIGxhYmVsOiAnT3B0aW9uIEEnLFxuICAgICAgICBzaG9ydFRpdGxlOiAnSG9ub3IgTkRBICYgV2FpdCA2IE1vbnRocycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdLZWVwIHlvdXIgc2lnbmVkIGNvbmZpZGVudGlhbGl0eSBwcm9taXNlLCBzdGF5IGxveWFsIHRvIHlvdXIgc3VwZXJ2aXNvciwgYW5kIHdhaXQgZm9yIHRoZSBxdWlldCByZS10ZXN0LicsXG4gICAgICAgIHV0aWxpdGFyaWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIG5ldFNjb3JlOiAtMzAsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJy0zMCBTZXZlcmUgSGFybScsXG4gICAgICAgICAgc3VtbWFyeTogJ0V4cG9zZXMgMSwyMDAgY2hpbGRyZW4gdG8gbW9udGhzIG9mIHByZXZlbnRhYmxlIGxlYWQgcmlzayB0byBwcm90ZWN0IG9uZSBjb21wYW55XHUyMDE5cyByZXB1dGF0aW9uLicsXG4gICAgICAgIH0sXG4gICAgICAgIGthbnRpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnb3Bwb3NlZCcsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ0NvbXBsaWNpdCBpbiBIYXJtJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnQW4gTkRBIGNhbm5vdCBvdmVycmlkZSB0aGUgaGlnaGVyIHVuaXZlcnNhbCBkdXR5IG5vdCB0byBkZWNlaXZlIGZhbWlsaWVzIGFib3V0IHBvaXNvbmVkIHdhdGVyLicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnY291cmFnZSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdEZWZpY2llbmN5IG9mIENvdXJhZ2UnLFxuICAgICAgICAgIHN1bW1hcnk6ICdDaG9vc2luZyBjb21mb3J0IGFuZCBzaWxlbmNlIG92ZXIgcHJvdGVjdGluZyB2dWxuZXJhYmxlIGtpZHMgZmFsbHMgc2hvcnQgb2YgY291cmFnZSBhbmQganVzdGljZS4nLFxuICAgICAgICB9LFxuICAgICAgICB0cnVzdERlbHRhOiAtMTQsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ0ZvdXIgbW9udGhzIGxhdGVyLCBhIHN0YXRlIGluc3BlY3RvciBkaXNjb3ZlcnMgdGhlIGxlYWQgbGV2ZWxzIGFueXdheS4gRmFtaWxpZXMgYXJlIGRldmFzdGF0ZWQgdGhhdCB0aGUgd2FybmluZyB3YXMgZGVsYXllZCwgYW5kIHRoZSB1dGlsaXR5IGNvbGxhcHNlcyBpbiBzY2FuZGFsLicsXG4gICAgICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAgICAgJ0hpc3Rvcnkgc2hvd3MgdGhhdCBjb3ZlcmluZyB1cCBlbnZpcm9ubWVudGFsIGhhemFyZHMgY2F1c2VzIGZhciB3b3JzZSBodW1hbiBoYXJtIGFuZCBpbnN0aXR1dGlvbmFsIGNvbGxhcHNlIHRoYW4gZWFybHkgZGlzY2xvc3VyZS4nLFxuICAgICAgICB0b29sRGF0YToge1xuICAgICAgICAgIGltcGFjdEF1ZGl0OiB7XG4gICAgICAgICAgICBoZWxwZWQ6ICdTdXBlcnZpc29yIGF2b2lkcyBzaG9ydC10ZXJtIGVtYmFycmFzc21lbnQnLFxuICAgICAgICAgICAgaGFybWVkOiAnMSwyMDAgY2hpbGRyZW4gZHJpbmsgdW5zYWZlIHdhdGVyIGZvciBtb250aHMnLFxuICAgICAgICAgICAgbG9uZ1Rlcm06ICdDYXRhc3Ryb3BoaWMgbG9zcyBvZiB0cnVzdCBpbiB0b3duIHdhdGVyIHNhZmV0eScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkdXR5Q2hlY2tsaXN0OiB7XG4gICAgICAgICAgICB1bml2ZXJzYWxMYXc6IGZhbHNlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiBmYWxzZSxcbiAgICAgICAgICAgIHByb21pc2VLZXB0OiB0cnVlLFxuICAgICAgICAgICAgbm90ZTogJ0tlZXBzIGEgY29udHJhY3QgcHJvbWlzZSwgYnV0IHZpb2xhdGVzIHRoZSBmYXIgZ3JlYXRlciBkdXR5IHRvIHByb3RlY3QgaHVtYW4gbGlmZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgY2hhcmFjdGVyUmVmbGVjdGlvbjoge1xuICAgICAgICAgICAgaGFiaXRCdWlsdDogJ1Bhc3NpdmUgb2JlZGllbmNlJyxcbiAgICAgICAgICAgIGdvbGRlbk1lYW5TdGF0dXM6ICdDb3dhcmRpY2UgKGRlZmljaWVuY3kgb2YgY291cmFnZSknLFxuICAgICAgICAgICAgaW5zdGl0dXRpb25hbEN1bHR1cmU6ICdDb3Zlci11cCBjdWx0dXJlJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlc2NhbGF0ZV9yZWd1bGF0b3JzJyxcbiAgICAgICAgbGFiZWw6ICdPcHRpb24gQicsXG4gICAgICAgIHNob3J0VGl0bGU6ICdSZXBvcnQgdG8gU3RhdGUgSGVhbHRoIEJvYXJkJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0JyZWFrIHRoZSBOREEgY2FyZWZ1bGx5IGJ5IGRlbGl2ZXJpbmcgdmVyaWZpZWQgbGFiIGRhdGEgZGlyZWN0bHkgdG8gdGhlIFN0YXRlIFdhdGVyIFNhZmV0eSBCb2FyZCBhbmQgc2Nob29sIHByaW5jaXBhbHMgc28gZmlsdGVycyBnbyBpbiBpbW1lZGlhdGVseS4nLFxuICAgICAgICB1dGlsaXRhcmlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBuZXRTY29yZTogMjgsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJysyOCBDaGlsZHJlbiBQcm90ZWN0ZWQnLFxuICAgICAgICAgIHN1bW1hcnk6ICdQcmV2ZW50cyBsb25nLXRlcm0gaGVhbHRoIGRhbWFnZSBmb3IgMSwyMDAgc3R1ZGVudHMgYnkgdHJpZ2dlcmluZyBpbW1lZGlhdGUgZmlsdGVyZWQgd2F0ZXIuJyxcbiAgICAgICAgfSxcbiAgICAgICAga2FudGlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnSGlnaGVyIER1dHkgdG8gU2FmZXR5JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnQSBzZWNyZWN5IGNvbnRyYWN0IG1hZGUgdG8gaGlkZSBkYW5nZXIgY2Fubm90IGJlIHVuaXZlcnNhbGl6ZWQ7IGR1dHkgdG8gd2FybiBpbm5vY2VudCBwZW9wbGUgY29tZXMgZmlyc3QuJyxcbiAgICAgICAgfSxcbiAgICAgICAgdmlydHVlOiB7XG4gICAgICAgICAgdmVyZGljdDogJ2Zhdm9yZWQnLFxuICAgICAgICAgIHRyYWl0czogWydjb3VyYWdlJywgJ2hvbmVzdHknLCAnY29tcGFzc2lvbiddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdDb3VyYWdlICsgSG9uZXN0eScsXG4gICAgICAgICAgc3VtbWFyeTogJ0VtYm9kaWVzIGNpdmljIGNvdXJhZ2VcdTIwMTRhY3RpbmcgcmVzcG9uc2libHkgdGhyb3VnaCB2ZXJpZmllZCBjaGFubmVscyBkZXNwaXRlIHBlcnNvbmFsIHJpc2suJyxcbiAgICAgICAgfSxcbiAgICAgICAgdHJ1c3REZWx0YTogMTEsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ1dpdGhpbiA0OCBob3Vycywgc2Nob29scyBpbnN0YWxsIGNlcnRpZmllZCBsZWFkIGZpbHRlcnMgYW5kIHN1cHBseSBib3R0bGVkIHdhdGVyLiBXaGlzdGxlYmxvd2VyIHByb3RlY3Rpb24gbGF3cyBzaGllbGQgeW91ciBqb2IsIGFuZCBwYXJlbnRzIHRoYW5rIHlvdSBmb3Igc3BlYWtpbmcgdXAuJyxcbiAgICAgICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICAgICAnUmVhbCB3aGlzdGxlYmxvd2VyIGxhd3MgZXhpc3Qgc3BlY2lmaWNhbGx5IHRvIHByb3RlY3QgcHVibGljLWludGVyZXN0IHJlcG9ydGVycyB3aGVuIHdvcmtwbGFjZSBzZWNyZWN5IHRocmVhdGVucyBwdWJsaWMgaGVhbHRoLicsXG4gICAgICAgIHRvb2xEYXRhOiB7XG4gICAgICAgICAgaW1wYWN0QXVkaXQ6IHtcbiAgICAgICAgICAgIGhlbHBlZDogJzEsMjAwIHN0dWRlbnRzIHJlY2VpdmUgc2FmZSBmaWx0ZXJlZCB3YXRlciB3aXRoaW4gNDggaG91cnMnLFxuICAgICAgICAgICAgaGFybWVkOiAnVXRpbGl0eSBmYWNlcyBmaW5lczsgc2hvcnQtdGVybSBwZXJzb25hbCBjYXJlZXIgc3RyZXNzJyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnUHJvdmVzIGNpdmljIHNhZmVndWFyZHMgd29yayB3aGVuIGluZGl2aWR1YWxzIHNwZWFrIHVwJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGR1dHlDaGVja2xpc3Q6IHtcbiAgICAgICAgICAgIHVuaXZlcnNhbExhdzogdHJ1ZSxcbiAgICAgICAgICAgIHJlc3BlY3RzUGVyc29uczogdHJ1ZSxcbiAgICAgICAgICAgIHByb21pc2VLZXB0OiBmYWxzZSxcbiAgICAgICAgICAgIG5vdGU6ICdCcmVha3MgYW4gdW5qdXN0IE5EQSB0byB1cGhvbGQgdGhlIHVuaXZlcnNhbCBkdXR5IHRvIHByb3RlY3QgY2hpbGRyZW4uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNoYXJhY3RlclJlZmxlY3Rpb246IHtcbiAgICAgICAgICAgIGhhYml0QnVpbHQ6ICdQcmluY2lwbGVkIGNpdmljIGNvdXJhZ2UnLFxuICAgICAgICAgICAgZ29sZGVuTWVhblN0YXR1czogJ0dvbGRlbiBNZWFuIG9mIGNvdXJhZ2UgKHZlcmlmaWVkLCBjYWxtLCBkZWNpc2l2ZSknLFxuICAgICAgICAgICAgaW5zdGl0dXRpb25hbEN1bHR1cmU6ICdBY2NvdW50YWJsZSBwdWJsaWMgc2FmZXR5JyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzZfY2l2aWNfYnVkZ2V0JyxcbiAgICBpbmRleDogNSxcbiAgICBjYXRlZ29yeTogJ2NpdmljJyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnQ2l2aWMgRXRoaWNzIFx1MDBCNyBGaW5hbCBDYXNlIDYgb2YgNicsXG4gICAgdGl0bGU6ICdUaGUgQ29tbXVuaXR5IEJyaWRnZSBQcm9taXNlJyxcbiAgICBzdWJ0aXRsZTogJ1B1YmxpYyBCdWRnZXQsIEJyb2tlbiBQcm9taXNlcyAmIENsaW1hdGUgU2FmZXR5JyxcbiAgICBicmllZmluZzpcbiAgICAgICdMYXN0IHllYXIsIHRoZSBDaXR5IENvdW5jaWwgc29sZW1ubHkgcHJvbWlzZWQgdm90ZXJzIGl0IHdvdWxkIHJlbm92YXRlIHRoZSBiZWxvdmVkIDEwMC15ZWFyLW9sZCBSaXZlcnNpZGUgTGlicmFyeS4gTm93LCBuZXcgZW5naW5lZXJpbmcgc2Vuc29ycyB3YXJuIHRoYXQgdGhlIHRvd25cdTIwMTlzIGFnaW5nIHJpdmVyIGxldmVlIGhhcyBhIDEtaW4tNCBjaGFuY2Ugb2YgZmFpbGluZyBpbiBzcHJpbmcgZmxvb2RzLCB0aHJlYXRlbmluZyA0LDAwMCBob21lcy4gVGhlcmUgaXMgb25seSBlbm91Z2ggYnVkZ2V0IGZvciBvbmUgcHJvamVjdCB0aGlzIHllYXIuJyxcbiAgICBzdGFrZWhvbGRlcnM6IFsnNCwwMDAgUml2ZXJzaWRlIEZhbWlsaWVzJywgJ0xpYnJhcnkgUGF0cm9ucyAmIFlvdXRoJywgJ0NpdHkgVGF4cGF5ZXJzJ10sXG4gICAgbmV3Q29uY2VwdHM6IFtdLFxuICAgIGZyYW1ld29ya0FncmVlbWVudDogJ2NsYXNoJyxcbiAgICBhZ3JlZW1lbnRTdW1tYXJ5OlxuICAgICAgJ0NMQVNTSUMgRElMRU1NQTogVXRpbGl0YXJpYW5pc20gcHJpb3JpdGl6ZXMgcHJvdGVjdGluZyA0LDAwMCBob21lcyBmcm9tIGZsb29kIGRpc2FzdGVyLCBLYW50aWFuaXNtIHN0cmVzc2VzIGhvbm9yaW5nIHRoZSBjb3VuY2lsXHUyMDE5cyBzb2xlbW4gcHVibGljIHByb21pc2UsIGFuZCBWaXJ0dWUgRXRoaWNzIGxvb2tzIGZvciBhbiBob25lc3QsIGNyZWF0aXZlIGNpdmljIHJlc29sdXRpb24uJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZnVuZF9mbG9vZHdhbGwnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBBJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ1JlZGlyZWN0IEFsbCBGdW5kcyB0byBGbG9vZHdhbGwnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnQnJlYWsgdGhlIGxpYnJhcnkgcHJvbWlzZSBpbW1lZGlhdGVseSBhbmQgcHV0IDEwMCUgb2YgdGhlIGJ1ZGdldCBpbnRvIHJlaW5mb3JjaW5nIHRoZSBsZXZlZSBiZWZvcmUgc3ByaW5nIHJhaW5zLicsXG4gICAgICAgIHV0aWxpdGFyaWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ2Zhdm9yZWQnLFxuICAgICAgICAgIG5ldFNjb3JlOiAyNSxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnKzI1IERpc2FzdGVyIFByZXZlbnRlZCcsXG4gICAgICAgICAgc3VtbWFyeTogJ1Byb3RlY3RzIDQsMDAwIGhvbWVzIGFuZCBwcmV2ZW50cyBtaWxsaW9ucyBpbiBmbG9vZCBkYW1hZ2UgYW5kIGRpc3BsYWNlbWVudC4nLFxuICAgICAgICB9LFxuICAgICAgICBrYW50aWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdQdWJsaWMgUHJvbWlzZSBCcm9rZW4nLFxuICAgICAgICAgIHN1bW1hcnk6ICdVbmlsYXRlcmFsbHkgYnJlYWtpbmcgYSBjYW1wYWlnbiBwbGVkZ2Ugd2l0aG91dCB2b3RlciBjb25zZW50IHdlYWtlbnMgZGVtb2NyYXRpYyBkdXR5LicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdtaXhlZCcsXG4gICAgICAgICAgdHJhaXRzOiBbJ2NvbXBhc3Npb24nXSxcbiAgICAgICAgICBzY29yZUxhYmVsOiAnUHJvdGVjdGl2ZSwgWWV0IEFicnVwdCcsXG4gICAgICAgICAgc3VtbWFyeTogJ1Nob3dzIHByYWN0aWNhbCBjYXJlIGZvciBzYWZldHksIHRob3VnaCBicmVha2luZyB3b3JkIGFicnVwdGx5IGh1cnRzIGNpdmljIHVuaXR5LicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IDIsXG4gICAgICAgIG91dGNvbWVOYXJyYXRpdmU6XG4gICAgICAgICAgJ1RoZSByZWluZm9yY2VkIGxldmVlIGhvbGRzIHN0cm9uZyBkdXJpbmcgYSBoZWF2eSBzcHJpbmcgc3Rvcm0sIHNhdmluZyB0aG91c2FuZHMgb2YgaG9tZXNcdTIwMTR0aG91Z2ggbGlicmFyeSBzdXBwb3J0ZXJzIGZlZWwgYmxpbmRzaWRlZCBieSB0aGUgYWJydXB0IGNhbmNlbGxhdGlvbi4nLFxuICAgICAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgICAgICdDaXR5IGNvdW5jaWxzIGNvbnN0YW50bHkgZmFjZSB0cmFkZS1vZmZzIGJldHdlZW4gdmlzaWJsZSBjb21tdW5pdHkgcHJvbWlzZXMgYW5kIHVyZ2VudCBpbmZyYXN0cnVjdHVyZSBtYWludGVuYW5jZS4nLFxuICAgICAgICB0b29sRGF0YToge1xuICAgICAgICAgIGltcGFjdEF1ZGl0OiB7XG4gICAgICAgICAgICBoZWxwZWQ6ICc0LDAwMCBob21lcyBwcm90ZWN0ZWQgZnJvbSBzZXZlcmUgZmxvb2RpbmcnLFxuICAgICAgICAgICAgaGFybWVkOiAnTGlicmFyeSByZW5vdmF0aW9uIGNhbmNlbGVkOyB2b3RlcnMgZmVlbCB1bmhlYXJkJyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnU2FmZSB0b3duLCBzbGlnaHRseSBicnVpc2VkIGZhaXRoIGluIGNvdW5jaWwgcGxlZGdlcycsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkdXR5Q2hlY2tsaXN0OiB7XG4gICAgICAgICAgICB1bml2ZXJzYWxMYXc6IGZhbHNlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiB0cnVlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IGZhbHNlLFxuICAgICAgICAgICAgbm90ZTogJ1NhdmVzIGxpdmVzLCBidXQgYnJlYWtzIGEgZm9ybWFsIHZvdGVyIGNvbW1pdG1lbnQgd2l0aG91dCBjb25zdWx0YXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNoYXJhY3RlclJlZmxlY3Rpb246IHtcbiAgICAgICAgICAgIGhhYml0QnVpbHQ6ICdEZWNpc2l2ZSBjcmlzaXMgcHJhZ21hdGlzbScsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnUHJvdGVjdGl2ZSwgbGFja2luZyBjb2xsYWJvcmF0aXZlIGdyYWNlJyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnVG9wLWRvd24gZW1lcmdlbmN5IGJ1ZGdldGluZycsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAna2VlcF9saWJyYXJ5X3Byb21pc2UnLFxuICAgICAgICBsYWJlbDogJ09wdGlvbiBCJyxcbiAgICAgICAgc2hvcnRUaXRsZTogJ0tlZXAgdGhlIExpYnJhcnkgUHJvbWlzZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdIb25vciB0aGUgc29sZW1uIHBsZWRnZSB0byB2b3RlcnMgYW5kIHJlbm92YXRlIHRoZSBsaWJyYXJ5IG9uIHNjaGVkdWxlLCBhcHBseWluZyBmb3IgYSBzdGF0ZSBmbG9vZCBncmFudCB0aGF0IG1pZ2h0IG5vdCBhcnJpdmUgdW50aWwgbmV4dCB5ZWFyLicsXG4gICAgICAgIHV0aWxpdGFyaWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ29wcG9zZWQnLFxuICAgICAgICAgIG5ldFNjb3JlOiAtMjIsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJy0yMiBIaWdoIEZsb29kIFJpc2snLFxuICAgICAgICAgIHN1bW1hcnk6ICdMZWF2ZXMgNCwwMDAgZmFtaWxpZXMgZXhwb3NlZCB0byBhIDI1JSBmbG9vZCByaXNrIGZvciBhbiBlbnRpcmUgc3Rvcm0gc2Vhc29uLicsXG4gICAgICAgIH0sXG4gICAgICAgIGthbnRpYW46IHtcbiAgICAgICAgICB2ZXJkaWN0OiAnZmF2b3JlZCcsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJ1ZvdGVyc1x1MjAxOSBQbGVkZ2UgS2VwdCcsXG4gICAgICAgICAgc3VtbWFyeTogJ1N0cmljdGx5IGhvbm9ycyB0aGUgZXhwbGljaXQgcHJvbWlzZSBtYWRlIHRvIGNpdGl6ZW5zIGF0IHRoZSBiYWxsb3QgYm94LicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdvcHBvc2VkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnanVzdGljZSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdSaWdpZCBPdmVyLUNvbW1pdG1lbnQnLFxuICAgICAgICAgIHN1bW1hcnk6ICdTdGlja2luZyBibGluZGx5IHRvIGEgcHJvbWlzZSB3aGVuIG5ldyBkYW5nZXIgYXBwZWFycyBsYWNrcyBwcmFjdGljYWwgd2lzZG9tLicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IC04LFxuICAgICAgICBvdXRjb21lTmFycmF0aXZlOlxuICAgICAgICAgICdUaGUgcmVub3ZhdGVkIGxpYnJhcnkgbG9va3Mgd29uZGVyZnVsLCBidXQgYW4gQXByaWwgc3Rvcm0gZmxvb2RzIHRocmVlIGxvdy1seWluZyBibG9ja3NcdTIwMTRsZWF2aW5nIHJlc2lkZW50cyBhbmdyeSB0aGF0IHVyZ2VudCBzYWZldHkgd2FybmluZ3Mgd2VyZSBkZWZlcnJlZC4nLFxuICAgICAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgICAgICdSaWdpZGx5IGtlZXBpbmcgb3V0ZGF0ZWQgcHJvbWlzZXMgYWZ0ZXIgY29uZGl0aW9ucyBjaGFuZ2UgY2FuIGZhaWwgdGhlIGRlZXBlciBwdWJsaWMgZHV0eSBvZiBzdGV3YXJkc2hpcC4nLFxuICAgICAgICB0b29sRGF0YToge1xuICAgICAgICAgIGltcGFjdEF1ZGl0OiB7XG4gICAgICAgICAgICBoZWxwZWQ6ICdMaWJyYXJ5IHBhdHJvbnMgZW5qb3kgYSBuZXdseSByZXN0b3JlZCBidWlsZGluZycsXG4gICAgICAgICAgICBoYXJtZWQ6ICdGbG9vZGluZyBkYW1hZ2VzIGh1bmRyZWRzIG9mIHJpdmVyc2lkZSBob21lcycsXG4gICAgICAgICAgICBsb25nVGVybTogJ1ZvdGVycyBxdWVzdGlvbiBsZWFkZXJzaGlwXHUyMDE5cyBqdWRnbWVudCBpbiBlbWVyZ2VuY2llcycsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkdXR5Q2hlY2tsaXN0OiB7XG4gICAgICAgICAgICB1bml2ZXJzYWxMYXc6IHRydWUsXG4gICAgICAgICAgICByZXNwZWN0c1BlcnNvbnM6IGZhbHNlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IHRydWUsXG4gICAgICAgICAgICBub3RlOiAnS2VlcHMgdGhlIGxldHRlciBvZiB0aGUgcHJvbWlzZSB3aGlsZSByaXNraW5nIHByZXZlbnRhYmxlIGhhcm0uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNoYXJhY3RlclJlZmxlY3Rpb246IHtcbiAgICAgICAgICAgIGhhYml0QnVpbHQ6ICdJbmZsZXhpYmxlIHJ1bGUta2VlcGluZycsXG4gICAgICAgICAgICBnb2xkZW5NZWFuU3RhdHVzOiAnRXhjZXNzIG9mIHJpZ2lkaXR5JyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnUG9saXRpY3Mgb3ZlciBlbmdpbmVlcmluZyBldmlkZW5jZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZW1lcmdlbmN5X3Rvd25fYW1lbmRtZW50JyxcbiAgICAgICAgbGFiZWw6ICdPcHRpb24gQycsXG4gICAgICAgIHNob3J0VGl0bGU6ICdUcmFuc3BhcmVudCBSZS1Wb3RlICYgUGhhc2VkIFBsYW4nLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnUHVibGlzaCB0aGUgZW5naW5lZXJcdTIwMTlzIGZsb29kIHJlcG9ydCBvcGVubHksIGFzayB2b3RlcnMgdG8gcmVsZWFzZSB0aGUgY291bmNpbCBmcm9tIHRoZSAxLXllYXIgdGltZWxpbmUsIGZ1bmQgdGhlIGZsb29kd2FsbCBub3csIGFuZCBsZWdhbGx5IGxvY2sgaW4gbmV4dCB5ZWFyXHUyMDE5cyBsaWJyYXJ5IHJlbm92YXRpb24gKyBtb2JpbGUgYm9va21vYmlsZS4nLFxuICAgICAgICB1dGlsaXRhcmlhbjoge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICBuZXRTY29yZTogMjQsXG4gICAgICAgICAgc2NvcmVMYWJlbDogJysyNCBTYWZldHkgKyBDb250aW51aXR5JyxcbiAgICAgICAgICBzdW1tYXJ5OiAnUHJvdGVjdHMgYWxsIDQsMDAwIGhvbWVzIGltbWVkaWF0ZWx5IHdoaWxlIGtlZXBpbmcgeW91dGggcmVhZGluZyBwcm9ncmFtcyBhbGl2ZSB2aWEgYm9va21vYmlsZS4nLFxuICAgICAgICB9LFxuICAgICAgICBrYW50aWFuOiB7XG4gICAgICAgICAgdmVyZGljdDogJ2Zhdm9yZWQnLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdQcm9taXNlIEFtZW5kZWQgYnkgQ29uc2VudCcsXG4gICAgICAgICAgc3VtbWFyeTogJ0hvbm9ycyBLYW50aWFuIGV0aGljczogYSBwcm9taXNlIG1heSBvbmx5IGJlIGNoYW5nZWQgaG9uZXN0bHkgd2l0aCB0aGUgY29uc2VudCBvZiB0aG9zZSB0byB3aG9tIGl0IHdhcyBtYWRlLicsXG4gICAgICAgIH0sXG4gICAgICAgIHZpcnR1ZToge1xuICAgICAgICAgIHZlcmRpY3Q6ICdmYXZvcmVkJyxcbiAgICAgICAgICB0cmFpdHM6IFsnaG9uZXN0eScsICdjb3VyYWdlJywgJ2NvbXBhc3Npb24nLCAnanVzdGljZSddLFxuICAgICAgICAgIHNjb3JlTGFiZWw6ICdQcmFjdGljYWwgV2lzZG9tIChQaHJvbmVzaXMpJyxcbiAgICAgICAgICBzdW1tYXJ5OiAnRGVtb25zdHJhdGVzIEFyaXN0b3RsZVx1MjAxOXMgaGlnaGVzdCB2aXJ0dWVcdTIwMTRhZGFwdGluZyBob25lc3RseSB3aXRoIGZhaXJuZXNzIGFuZCBjYXJlLicsXG4gICAgICAgIH0sXG4gICAgICAgIHRydXN0RGVsdGE6IDEyLFxuICAgICAgICBvdXRjb21lTmFycmF0aXZlOlxuICAgICAgICAgICdSZXNpZGVudHMgYXBwcmVjaWF0ZSBiZWluZyB0cmVhdGVkIGxpa2UgcGFydG5lcnMuIFRoZXkgYXBwcm92ZSB0aGUgZmxvb2R3YWxsIHByaW9yaXR5IG92ZXJ3aGVsbWluZ2x5LCB0aGUgbGV2ZWUgaG9sZHMgZHVyaW5nIHNwcmluZyByYWlucywgYW5kIHRoZSBsaWJyYXJ5IHJlc3RvcmF0aW9uIGJyZWFrcyBncm91bmQgdGhlIG5leHQgeWVhci4nLFxuICAgICAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgICAgICdQYXJ0aWNpcGF0b3J5IGJ1ZGdldGluZyBhbmQgdHJhbnNwYXJlbnQgY29udHJhY3QgYW1lbmRtZW50cyBsZXQgcmVhbCBjb21tdW5pdGllcyBhZGFwdCB0byBlbWVyZ2VuY2llcyB3aXRob3V0IGJyZWFraW5nIHRydXN0LicsXG4gICAgICAgIHRvb2xEYXRhOiB7XG4gICAgICAgICAgaW1wYWN0QXVkaXQ6IHtcbiAgICAgICAgICAgIGhlbHBlZDogJzQsMDAwIGhvbWVzIHNlY3VyZWQgKyBib29rbW9iaWxlIGtlZXBzIGxpYnJhcnkgYWNjZXNzIG9wZW4nLFxuICAgICAgICAgICAgaGFybWVkOiAnTGlicmFyeSBidWlsZGluZyByZW5vdmF0aW9uIGRlbGF5ZWQgYnkgMTIgbW9udGhzJyxcbiAgICAgICAgICAgIGxvbmdUZXJtOiAnSGlnaGVzdCBwb3NzaWJsZSBjaXZpYyB0cnVzdCBhbmQgY29tbXVuaXR5IHJlc2lsaWVuY2UnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZHV0eUNoZWNrbGlzdDoge1xuICAgICAgICAgICAgdW5pdmVyc2FsTGF3OiB0cnVlLFxuICAgICAgICAgICAgcmVzcGVjdHNQZXJzb25zOiB0cnVlLFxuICAgICAgICAgICAgcHJvbWlzZUtlcHQ6IHRydWUsXG4gICAgICAgICAgICBub3RlOiAnTW9kaWZpZXMgdGhlIHByb21pc2UgdHJhbnNwYXJlbnRseSB3aXRoIGNpdGl6ZW5zXHUyMDE5IGRpcmVjdCBjb25zZW50LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGFyYWN0ZXJSZWZsZWN0aW9uOiB7XG4gICAgICAgICAgICBoYWJpdEJ1aWx0OiAnUHJhY3RpY2FsIHdpc2RvbSBhbmQgY2FuZG9yJyxcbiAgICAgICAgICAgIGdvbGRlbk1lYW5TdGF0dXM6ICdHb2xkZW4gTWVhbiBvZiBsZWFkZXJzaGlwJyxcbiAgICAgICAgICAgIGluc3RpdHV0aW9uYWxDdWx0dXJlOiAnSGlnaC10cnVzdCBwYXJ0aWNpcGF0b3J5IGRlbW9jcmFjeScsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBHbG9zc2FyeVRlcm0sIFBvbGljeVRvb2xEZWYsIFZpcnR1ZVRyYWl0IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVklSVFVFX1RSQUlUUzogVmlydHVlVHJhaXRbXSA9IFtcbiAge1xuICAgIGlkOiAnaG9uZXN0eScsXG4gICAgbmFtZTogJ0hvbmVzdHknLFxuICAgIGRlZmljaWVuY3k6ICdEZWNlcHRpb24gLyBIaWRpbmcgVHJ1dGgnLFxuICAgIGV4Y2VzczogJ0NydWVsIEJsdW50bmVzcycsXG4gICAgcGxhaW5NZWFuaW5nOiAnU2hhcmluZyB0aGUgdHJ1dGggY2xlYXJseSBhbmQga2luZGx5LCBldmVuIHdoZW4gaXQgZmVlbHMgdW5jb21mb3J0YWJsZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3VyYWdlJyxcbiAgICBuYW1lOiAnQ291cmFnZScsXG4gICAgZGVmaWNpZW5jeTogJ0Nvd2FyZGljZSAvIFN0YXlpbmcgU2lsZW50JyxcbiAgICBleGNlc3M6ICdSZWNrbGVzc25lc3MnLFxuICAgIHBsYWluTWVhbmluZzogJ1N0YW5kaW5nIHVwIGZvciB3aGF0IGlzIHJpZ2h0IGRlc3BpdGUgZmVhciwgd2hpbGUgc3RpbGwgdGhpbmtpbmcgY2FyZWZ1bGx5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbXBhc3Npb24nLFxuICAgIG5hbWU6ICdDb21wYXNzaW9uJyxcbiAgICBkZWZpY2llbmN5OiAnQ29sZCBJbmRpZmZlcmVuY2UnLFxuICAgIGV4Y2VzczogJ092ZXJ3aGVsbWluZyBQaXR5JyxcbiAgICBwbGFpbk1lYW5pbmc6ICdDYXJpbmcgZGVlcGx5IGFib3V0IHBlb3BsZSB3aG8gYXJlIGh1cnRpbmcgYW5kIHRha2luZyBwcmFjdGljYWwgc3RlcHMgdG8gaGVscC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdqdXN0aWNlJyxcbiAgICBuYW1lOiAnSnVzdGljZScsXG4gICAgZGVmaWNpZW5jeTogJ1VuZmFpciBGYXZvcml0aXNtJyxcbiAgICBleGNlc3M6ICdSaWdpZCBDcnVlbHR5JyxcbiAgICBwbGFpbk1lYW5pbmc6ICdHaXZpbmcgZXZlcnkgcGVyc29uIGEgZmFpciB2b2ljZSBhbmQgdHJlYXRpbmcgc2ltaWxhciBjYXNlcyBlcXVhbGx5LicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUE9MSUNZX1RPT0xTOiBQb2xpY3lUb29sRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ2ltcGFjdF9hdWRpdCcsXG4gICAgbmFtZTogJ0ltcGFjdCBBdWRpdCcsXG4gICAgc2hvcnRMYWJlbDogJ0ltcGFjdCBBdWRpdCcsXG4gICAgZnJhbWV3b3JrOiAndXRpbGl0YXJpYW4nLFxuICAgIHVubG9ja0FmdGVyQ29tcGxldGVkOiAwLFxuICAgIHBsYWluRGVzY3JpcHRpb246XG4gICAgICAnQnJlYWtzIGRvd24gd2hvIGlzIGhlbHBlZCwgd2hvIGlzIGhhcm1lZCwgYW5kIHdoYXQgbG9uZy10ZXJtIHJpcHBsZSBlZmZlY3RzIGEgY2hvaWNlIGNyZWF0ZXNcdTIwMTRqdXN0IGxpa2UgYSByZWFsIGNpdHkgcG9saWN5IGFuYWx5c3QuJyxcbiAgICByZWFsV29ybGRXb3JrZmxvdzogJ1VzZWQgYnkgY2l2aWMgcGxhbm5lcnMsIGhvc3BpdGFsIGJvYXJkcywgYW5kIHNhZmV0eSBlbmdpbmVlcnMgdG8gbWVhc3VyZSBvdXRjb21lcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkdXR5X2NoZWNrbGlzdCcsXG4gICAgbmFtZTogJ0R1dHkgQ2hlY2tsaXN0JyxcbiAgICBzaG9ydExhYmVsOiAnRHV0eSBDaGVja2xpc3QnLFxuICAgIGZyYW1ld29yazogJ2thbnRpYW4nLFxuICAgIHVubG9ja0FmdGVyQ29tcGxldGVkOiAyLFxuICAgIHBsYWluRGVzY3JpcHRpb246XG4gICAgICAnUnVucyBhIDMtcG9pbnQgZXRoaWNzIHJldmlldzogQ291bGQgdGhpcyBiZSBhIHVuaXZlcnNhbCBydWxlPyBEb2VzIGl0IHJlc3BlY3QgY29uc2VudD8gRG9lcyBpdCBob25vciBwcm9taXNlcz8nLFxuICAgIHJlYWxXb3JsZFdvcmtmbG93OiAnVXNlZCBieSBtZWRpY2FsIHJldmlldyBib2FyZHMsIGxlZ2FsIGNvdW5zZWxzLCBhbmQgcHJpdmFjeSBjb21wbGlhbmNlIHRlYW1zLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NoYXJhY3Rlcl9yZWZsZWN0aW9uJyxcbiAgICBuYW1lOiAnQ2hhcmFjdGVyIFJlZmxlY3Rpb24nLFxuICAgIHNob3J0TGFiZWw6ICdDaGFyYWN0ZXIgTGVucycsXG4gICAgZnJhbWV3b3JrOiAndmlydHVlJyxcbiAgICB1bmxvY2tBZnRlckNvbXBsZXRlZDogNCxcbiAgICBwbGFpbkRlc2NyaXB0aW9uOlxuICAgICAgJ0NoZWNrcyB3aGF0IGhhYml0cyBhIGNob2ljZSBidWlsZHMgb3ZlciB0aW1lIGFuZCB3aGV0aGVyIGl0IGhpdHMgQXJpc3RvdGxlXHUyMDE5cyBiYWxhbmNlZCBHb2xkZW4gTWVhbi4nLFxuICAgIHJlYWxXb3JsZFdvcmtmbG93OiAnVXNlZCBieSBzY2hvb2wgbGVhZGVycywgam91cm5hbGlzdHMsIGFuZCBwdWJsaWMgc2VydmFudHMgdG8gc2hhcGUgaGVhbHRoeSB0ZWFtIGN1bHR1cmUuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogUmVjb3JkPHN0cmluZywgR2xvc3NhcnlUZXJtPiA9IHtcbiAgdXRpbGl0YXJpYW5pc206IHtcbiAgICBpZDogJ3V0aWxpdGFyaWFuaXNtJyxcbiAgICB0ZXJtOiAnVXRpbGl0YXJpYW5pc20nLFxuICAgIHNob3J0VGFnOiAnT3V0Y29tZXMgJiBXZWxsLUJlaW5nJyxcbiAgICBmcmFtZXdvcms6ICd1dGlsaXRhcmlhbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FuIGV0aGljYWwgbGVucyAoY2hhbXBpb25lZCBieSBKZXJlbXkgQmVudGhhbSBhbmQgSm9obiBTdHVhcnQgTWlsbCkgdGhhdCBqdWRnZXMgYSBjaG9pY2UgYnkgaXRzIHJlc3VsdHM6IHBpY2sgdGhlIGFjdGlvbiB0aGF0IGNyZWF0ZXMgdGhlIGdyZWF0ZXN0IHRvdGFsIHdlbGwtYmVpbmcgYW5kIHRoZSBsZWFzdCBoYXJtIGZvciBldmVyeW9uZSBhZmZlY3RlZC4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdDaG9vc2luZyBhIHBhcmsgZGVzaWduIHRoYXQgc2VydmVzIDUwMCBuZWlnaGJvcmhvb2Qga2lkcyBzYWZlbHkgaW5zdGVhZCBvZiBhIGZhbmN5IHN0YXR1ZSBvbmx5IDEwIHBlb3BsZSBlbmpveS4nLFxuICB9LFxuICBjYXRlZ29yaWNhbF9pbXBlcmF0aXZlOiB7XG4gICAgaWQ6ICdjYXRlZ29yaWNhbF9pbXBlcmF0aXZlJyxcbiAgICB0ZXJtOiAnQ2F0ZWdvcmljYWwgSW1wZXJhdGl2ZScsXG4gICAgc2hvcnRUYWc6ICdVbml2ZXJzYWwgRHV0aWVzICYgUmVzcGVjdCcsXG4gICAgZnJhbWV3b3JrOiAna2FudGlhbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0ltbWFudWVsIEthbnRcdTIwMTlzIGNvcmUgcnVsZSBvZiBkdXR5OiBvbmx5IGFjdCBpbiBhIHdheSB5b3Ugd291bGQgd2FudCB0byBiZWNvbWUgYSB1bml2ZXJzYWwgcnVsZSBmb3IgZXZlcnlvbmUsIGFuZCBhbHdheXMgdHJlYXQgcGVvcGxlIHdpdGggZGlnbml0eVx1MjAxNG5ldmVyIG1lcmVseSBhcyB0b29scyB0byBnZXQgYSByZXN1bHQuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnUmVmdXNpbmcgdG8gbGllIHRvIGEgZnJpZW5kIGV2ZW4gaWYgdGhlIGxpZSB3b3VsZCB3aW4geW91ciB0ZWFtIGEgcHJpemUsIGJlY2F1c2UgYSB3b3JsZCB3aGVyZSBldmVyeW9uZSBsaWVzIGJyZWFrcyB0cnVzdC4nLFxuICB9LFxuICB2aXJ0dWVfZXRoaWNzOiB7XG4gICAgaWQ6ICd2aXJ0dWVfZXRoaWNzJyxcbiAgICB0ZXJtOiAnVmlydHVlIEV0aGljcycsXG4gICAgc2hvcnRUYWc6ICdDaGFyYWN0ZXIgJiBIYWJpdHMnLFxuICAgIGZyYW1ld29yazogJ3ZpcnR1ZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FyaXN0b3RsZVx1MjAxOXMgYXBwcm9hY2ggdG8gZXRoaWNzOiBpbnN0ZWFkIG9mIG9ubHkgY291bnRpbmcgb3V0Y29tZXMgb3IgY2hlY2tpbmcgcnVsZXMsIGFzayBcIldoYXQga2luZCBvZiBwZXJzb24gZG8gSSBiZWNvbWUgYnkgbWFraW5nIHRoaXMgY2hvaWNlP1wiIEdvb2QgY2hhcmFjdGVyIGlzIGJ1aWx0IHRocm91Z2ggZGFpbHkgaGFiaXRzLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1ByYWN0aWNpbmcgaG9uZXN0eSBvbiBzbWFsbCBob21ld29yayBtaXN0YWtlcyBzbyB0ZWxsaW5nIHRoZSB0cnV0aCBiZWNvbWVzIHNlY29uZCBuYXR1cmUgaW4gdG91Z2ggbW9tZW50cy4nLFxuICB9LFxuICBnb2xkZW5fbWVhbjoge1xuICAgIGlkOiAnZ29sZGVuX21lYW4nLFxuICAgIHRlcm06ICdUaGUgR29sZGVuIE1lYW4nLFxuICAgIHNob3J0VGFnOiAnQmFsYW5jZWQgVmlydHVlJyxcbiAgICBmcmFtZXdvcms6ICd2aXJ0dWUnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBcmlzdG90bGVcdTIwMTlzIGlkZWEgdGhhdCBldmVyeSB2aXJ0dWUgc2l0cyBpbiBhIGhlYWx0aHkgYmFsYW5jZSBiZXR3ZWVuIHR3byBleHRyZW1lc1x1MjAxNHRvbyBsaXR0bGUgYW5kIHRvbyBtdWNoLiBDb3VyYWdlIHNpdHMgYmV0d2VlbiBjb3dhcmRpY2UgKHRvbyBsaXR0bGUpIGFuZCByZWNrbGVzc25lc3MgKHRvbyBtdWNoKS4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdTcGVha2luZyB1cCBjYWxtbHkgYWJvdXQgYW4gdW5mYWlyIHJ1bGUgKGNvdXJhZ2UpIGluc3RlYWQgb2Ygc3RheWluZyBzaWxlbnQgKGNvd2FyZGljZSkgb3Igc2hvdXRpbmcgaW5zdWx0cyAocmVja2xlc3NuZXNzKS4nLFxuICB9LFxuICBhdXRvbm9tb3VzX3JvdXRpbmc6IHtcbiAgICBpZDogJ2F1dG9ub21vdXNfcm91dGluZycsXG4gICAgdGVybTogJ0F1dG9ub21vdXMgUm91dGluZycsXG4gICAgc2hvcnRUYWc6ICdTZWxmLURyaXZpbmcgRGVjaXNpb25zJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnSG93IHNlbGYtZHJpdmluZyB2ZWhpY2xlcyB1c2Ugc29mdHdhcmUgcnVsZXMgdG8gcGljayBwYXRocyBhbmQgcmVhY3QgaW4gc3BsaXQtc2Vjb25kIGVtZXJnZW5jaWVzIHdoZW4gaHVtYW5zIGNhbm5vdCBncmFiIHRoZSB3aGVlbCBpbiB0aW1lLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1Byb2dyYW1tZXJzIGRlY2lkaW5nIGJlZm9yZSBhIGNhciBldmVyIGxlYXZlcyB0aGUgZmFjdG9yeSBob3cgaXRzIHNlbnNvcnMgc2hvdWxkIHByaW9yaXRpemUgc2FmZXR5IG9uIGEgc2xpY2sgcm9hZC4nLFxuICB9LFxuICBhbGdvcml0aG1pY19iaWFzOiB7XG4gICAgaWQ6ICdhbGdvcml0aG1pY19iaWFzJyxcbiAgICB0ZXJtOiAnQWxnb3JpdGhtaWMgQmlhcycsXG4gICAgc2hvcnRUYWc6ICdVbmZhaXIgU29mdHdhcmUgUGF0dGVybnMnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIGEgY29tcHV0ZXIgcHJvZ3JhbSBtYWtlcyB1bmZhaXIgZGVjaXNpb25zIGJlY2F1c2UgdGhlIGhpc3RvcmljYWwgZGF0YSBpdCBsZWFybmVkIGZyb20gYWxyZWFkeSBjb250YWluZWQgaHVtYW4gcHJlanVkaWNlIG9yIG1pc3NpbmcgZ3JvdXBzLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0Egc2Nob2xhcnNoaXAgYXBwIHRoYXQgc2NvcmVzIHN0dWRlbnRzIGxvd2VyIHNpbXBseSBiZWNhdXNlIHRoZWlyIG5laWdoYm9yaG9vZCBoYWQgZmV3ZXIgcGFzdCBhcHBsaWNhbnRzLicsXG4gIH0sXG4gIHRyaWFnZToge1xuICAgIGlkOiAndHJpYWdlJyxcbiAgICB0ZXJtOiAnVHJpYWdlJyxcbiAgICBzaG9ydFRhZzogJ0VtZXJnZW5jeSBQcmlvcml0aXppbmcnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIG1lZGljYWwgc29ydGluZyBzeXN0ZW0gdXNlZCBkdXJpbmcgZW1lcmdlbmNpZXMgd2hlbiB0aGVyZSBhcmUgbW9yZSBwYXRpZW50cyB0aGFuIGRvY3RvcnMgb3Igc3VwcGxpZXMsIGRlY2lkaW5nIHdobyByZWNlaXZlcyBjYXJlIGZpcnN0LicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0luIGEgY3Jvd2RlZCBFUiBhZnRlciBhIHN0b3JtLCB0cmVhdGluZyBhIHBhdGllbnQgd2hvIGNhbm5vdCBicmVhdGhlIGJlZm9yZSBzb21lb25lIHdpdGggYSBzcHJhaW5lZCB3cmlzdC4nLFxuICB9LFxuICBpbmZvcm1lZF9jb25zZW50OiB7XG4gICAgaWQ6ICdpbmZvcm1lZF9jb25zZW50JyxcbiAgICB0ZXJtOiAnSW5mb3JtZWQgQ29uc2VudCcsXG4gICAgc2hvcnRUYWc6ICdIb25lc3QgUGVybWlzc2lvbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ01ha2luZyBzdXJlIGEgcGVyc29uIGNsZWFybHkgdW5kZXJzdGFuZHMgdGhlIHJpc2tzLCBiZW5lZml0cywgYW5kIGFsdGVybmF0aXZlcyBiZWZvcmUgdGhleSBhZ3JlZSB0byBhIG1lZGljYWwgdHJlYXRtZW50IG9yIGRhdGEgY29sbGVjdGlvbi4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdBIGRvY3RvciBleHBsYWluaW5nIGluIHBsYWluIHdvcmRzIHRoYXQgYSBuZXcgbWVkaWNpbmUgaXMgc3RpbGwgZXhwZXJpbWVudGFsIGJlZm9yZSBhc2tpbmcgYSBmYW1pbHkgdG8gc2lnbiB1cC4nLFxuICB9LFxuICB3aGlzdGxlYmxvd2luZzoge1xuICAgIGlkOiAnd2hpc3RsZWJsb3dpbmcnLFxuICAgIHRlcm06ICdXaGlzdGxlYmxvd2luZycsXG4gICAgc2hvcnRUYWc6ICdSZXBvcnRpbmcgSGlkZGVuIEhhcm0nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIHNvbWVvbmUgaW5zaWRlIGFuIG9yZ2FuaXphdGlvbiBzcGVha3Mgb3V0IHB1YmxpY2x5IG9yIHRvIHJlZ3VsYXRvcnMgdG8gc3RvcCB1bnNhZmUsIGlsbGVnYWwsIG9yIGRpc2hvbmVzdCBwcmFjdGljZXNcdTIwMTRldmVuIGlmIHRoZXkgc2lnbmVkIGEgc2VjcmVjeSBhZ3JlZW1lbnQuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnQSBsYWIgdGVjaG5pY2lhbiBhbGVydGluZyB0b3duIHJlc2lkZW50cyB3aGVuIHRoZWlyIGVtcGxveWVyIHRyaWVzIHRvIGhpZGUgdW5zYWZlIHdhdGVyIHRlc3QgcmVzdWx0cy4nLFxuICB9LFxuICBwdWJsaWNfdHJ1c3Q6IHtcbiAgICBpZDogJ3B1YmxpY190cnVzdCcsXG4gICAgdGVybTogJ1B1YmxpYyBUcnVzdCcsXG4gICAgc2hvcnRUYWc6ICdDb21tdW5pdHkgQ29uZmlkZW5jZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0hvdyBtdWNoIGNpdGl6ZW5zIGJlbGlldmUgdGhhdCBsZWFkZXJzLCBpbnN0aXR1dGlvbnMsIGFuZCB0ZWNobm9sb2dpZXMgYXJlIGhvbmVzdCwgZmFpciwgYW5kIGxvb2tpbmcgb3V0IGZvciBldmVyeW9uZVx1MjAxOXMgc2FmZXR5LicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1doZW4gYSBjaXR5IGV4cGxhaW5zIGl0cyBidWRnZXQgY2hvaWNlcyBvcGVubHksIHJlc2lkZW50cyBhcmUgbW9yZSB3aWxsaW5nIHRvIGNvb3BlcmF0ZSBkdXJpbmcgaGFyZCB0aW1lcy4nLFxuICB9LFxufTtcbiIsICJpbXBvcnQgeyBNQUlOX0RJTEVNTUFTLCBUVVRPUklBTF9ESUxFTU1BUyB9IGZyb20gJy4uL2RhdGEvZGlsZW1tYXMnO1xuaW1wb3J0IHsgR0xPU1NBUllfVEVSTVMsIFBPTElDWV9UT09MUywgVklSVFVFX1RSQUlUUyB9IGZyb20gJy4uL2RhdGEvZ2xvc3NhcnknO1xuaW1wb3J0IHR5cGUge1xuICBEaWxlbW1hLFxuICBEaWxlbW1hT3B0aW9uLFxuICBGcmFtZXdvcmtJZCxcbiAgR2FtZVN0YXRlLFxuICBUb29sSWQsXG4gIFZpcnR1ZVRyYWl0SWQsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJlckFjdGlvbnMge1xuICBvblN0YXJ0VHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uU3RhcnRNYWluQ2FzZXM6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTGVuczogKGxlbnM6IEZyYW1ld29ya0lkKSA9PiB2b2lkO1xuICBvblRvZ2dsZUNvbXBhcmU6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlVG9vbDogKHRvb2w6IFRvb2xJZCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVWaXJ0dWVUcmFpdDogKHRyYWl0OiBWaXJ0dWVUcmFpdElkKSA9PiB2b2lkO1xuICBvblNlbGVjdE9wdGlvbjogKG9wdGlvbklkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uUmF0aWZ5OiAoKSA9PiB2b2lkO1xuICBvbk5leHREaWxlbW1hOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5HbG9zc2FyeTogKHRlcm1JZD86IHN0cmluZykgPT4gdm9pZDtcbiAgb25PcGVuTGVkZ2VyOiAoKSA9PiB2b2lkO1xuICBvbkRpc21pc3NQb3B1cDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnRBbGw6ICgpID0+IHZvaWQ7XG59XG5cbmNvbnN0IENBVEVHT1JZX0VNQkxFTVM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIHRlY2g6ICdhc3NldHMvc3ByaXRlcy9lbWJsZW1fdGVjaC5wbmcnLFxuICBtZWRpY2FsOiAnYXNzZXRzL3Nwcml0ZXMvZW1ibGVtX21lZGljYWwucG5nJyxcbiAgY2l2aWM6ICdhc3NldHMvc3ByaXRlcy9lbWJsZW1fY2l2aWMucG5nJyxcbiAgdHV0b3JpYWw6ICdhc3NldHMvc3ByaXRlcy9lbWJsZW1fY2l2aWMucG5nJyxcbn07XG5cbmNvbnN0IExFTlNfU1BSSVRFUzogUmVjb3JkPEZyYW1ld29ya0lkLCBzdHJpbmc+ID0ge1xuICB1dGlsaXRhcmlhbjogJ2Fzc2V0cy9zcHJpdGVzL2xlbnNfdXRpbGl0YXJpYW4ucG5nJyxcbiAga2FudGlhbjogJ2Fzc2V0cy9zcHJpdGVzL2xlbnNfa2FudGlhbi5wbmcnLFxuICB2aXJ0dWU6ICdhc3NldHMvc3ByaXRlcy9sZW5zX3ZpcnR1ZS5wbmcnLFxufTtcblxuZnVuY3Rpb24gZXNjKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5mdW5jdGlvbiBnZXRDdXJyZW50RGlsZW1tYShzdGF0ZTogR2FtZVN0YXRlKTogRGlsZW1tYSB7XG4gIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0dXRvcmlhbCcpIHtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihUVVRPUklBTF9ESUxFTU1BUy5sZW5ndGggLSAxLCBzdGF0ZS50dXRvcmlhbFN0ZXAgLSAxKSk7XG4gICAgcmV0dXJuIFRVVE9SSUFMX0RJTEVNTUFTW2lkeF07XG4gIH1cbiAgY29uc3QgaWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUFJTl9ESUxFTU1BUy5sZW5ndGggLSAxLCBzdGF0ZS5jdXJyZW50RGlsZW1tYUluZGV4KSk7XG4gIHJldHVybiBNQUlOX0RJTEVNTUFTW2lkeF07XG59XG5cbmZ1bmN0aW9uIGdldFBoaWxvc29waGVyQXJjaGV0eXBlKHN0YXRlOiBHYW1lU3RhdGUpOiB7IHRpdGxlOiBzdHJpbmc7IGRlc2M6IHN0cmluZyB9IHtcbiAgY29uc3QgeyB1dGlsaXRhcmlhbiwga2FudGlhbiwgdmlydHVlIH0gPSBzdGF0ZS5wbGF5ZXIuYWxpZ25tZW50O1xuICBjb25zdCBtYXhWYWwgPSBNYXRoLm1heCh1dGlsaXRhcmlhbiwga2FudGlhbiwgdmlydHVlKTtcbiAgY29uc3QgbWluVmFsID0gTWF0aC5taW4odXRpbGl0YXJpYW4sIGthbnRpYW4sIHZpcnR1ZSk7XG4gIGlmIChtYXhWYWwgLSBtaW5WYWwgPD0gMSAmJiBtYXhWYWwgPiAwKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRpdGxlOiAnUHJpbmNpcGxlZCBIYXJtb25pemVyJyxcbiAgICAgIGRlc2M6ICdZb3UgY2FyZWZ1bGx5IGJhbGFuY2Ugb3V0Y29tZXMsIHVuaXZlcnNhbCBkdXRpZXMsIGFuZCBjaGFyYWN0ZXIgdmlydHVlc1x1MjAxNHNlZWtpbmcgZXRoaWNhbCBzb2x1dGlvbnMgdGhhdCByZXNwZWN0IHBlb3BsZSB3aGlsZSBoZWxwaW5nIHRoZSBjb21tdW5pdHkuJyxcbiAgICB9O1xuICB9XG4gIGlmICh1dGlsaXRhcmlhbiA+PSBrYW50aWFuICYmIHV0aWxpdGFyaWFuID49IHZpcnR1ZSkge1xuICAgIHJldHVybiB7XG4gICAgICB0aXRsZTogJ091dGNvbWUgQXJjaGl0ZWN0JyxcbiAgICAgIGRlc2M6ICdMaWtlIEJlbnRoYW0gYW5kIE1pbGwsIHlvdSBmb2N1cyBvbiBtZWFzdXJhYmxlIHJlYWwtd29ybGQgd2VsbC1iZWluZyBhbmQgcHJvdGVjdGluZyB0aGUgZ3JlYXRlc3QgbnVtYmVyIG9mIHBlb3BsZSBmcm9tIGhhcm0uJyxcbiAgICB9O1xuICB9XG4gIGlmIChrYW50aWFuID49IHV0aWxpdGFyaWFuICYmIGthbnRpYW4gPj0gdmlydHVlKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRpdGxlOiAnR3VhcmRpYW4gb2YgRHV0eScsXG4gICAgICBkZXNjOiAnTGlrZSBJbW1hbnVlbCBLYW50LCB5b3UgZGVmZW5kIHVuaXZlcnNhbCBmYWlybmVzcywgaG9uZXN0IGNvbnNlbnQsIGFuZCBwcm9taXNlc1x1MjAxNHJlZnVzaW5nIHRvIHRyZWF0IGFueSBwZXJzb24gbWVyZWx5IGFzIGEgdG9vbC4nLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICB0aXRsZTogJ1N0ZXdhcmQgb2YgVmlydHVlJyxcbiAgICBkZXNjOiAnTGlrZSBBcmlzdG90bGUsIHlvdSBhc2sgd2hhdCBoYWJpdHMgb3VyIGNob2ljZXMgYnVpbGRcdTIwMTRndWlkaW5nIGNvbW11bml0aWVzIHRvd2FyZCB0aGUgYmFsYW5jZWQgR29sZGVuIE1lYW4gb2YgY291cmFnZSwgaG9uZXN0eSwgYW5kIGp1c3RpY2UuJyxcbiAgfTtcbn1cblxuZXhwb3J0IGNsYXNzIFVJUmVuZGVyZXIge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFjdGlvbnM6IFJlbmRlcmVyQWN0aW9ucztcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgYWN0aW9uczogUmVuZGVyZXJBY3Rpb25zKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmFjdGlvbnMgPSBhY3Rpb25zO1xuICAgIHRoaXMuYmluZERlbGVnYXRlZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRGVsZWdhdGVkRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBjb25zdCB0YXJnZXQgPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsKT8uY2xvc2VzdDxIVE1MRWxlbWVudD4oJ1tkYXRhLWFjdGlvbl0nKTtcbiAgICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG4gICAgICBjb25zdCBhY3Rpb24gPSB0YXJnZXQuZGF0YXNldC5hY3Rpb247XG4gICAgICBjb25zdCB2YWx1ZSA9IHRhcmdldC5kYXRhc2V0LnZhbHVlIHx8ICcnO1xuXG4gICAgICBzd2l0Y2ggKGFjdGlvbikge1xuICAgICAgICBjYXNlICdzdGFydC10dXRvcmlhbCc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhcnRUdXRvcmlhbCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdzdGFydC1tYWluJzpcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25TdGFydE1haW5DYXNlcygpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd0b2dnbGUtbGVucyc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlTGVucyh2YWx1ZSBhcyBGcmFtZXdvcmtJZCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3RvZ2dsZS1jb21wYXJlJzpcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25Ub2dnbGVDb21wYXJlKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3RvZ2dsZS10b29sJzpcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25Ub2dnbGVUb29sKHZhbHVlIGFzIFRvb2xJZCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3RvZ2dsZS10cmFpdCc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlVmlydHVlVHJhaXQodmFsdWUgYXMgVmlydHVlVHJhaXRJZCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3NlbGVjdC1vcHRpb24nOlxuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblNlbGVjdE9wdGlvbih2YWx1ZSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3JhdGlmeSc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uUmF0aWZ5KCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ25leHQtZGlsZW1tYSc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uTmV4dERpbGVtbWEoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnb3Blbi1nbG9zc2FyeSc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uT3Blbkdsb3NzYXJ5KHZhbHVlIHx8IHVuZGVmaW5lZCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ29wZW4tbGVkZ2VyJzpcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25PcGVuTGVkZ2VyKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2Rpc21pc3MtcG9wdXAnOlxuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vbkRpc21pc3NQb3B1cCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd0b2dnbGUtbXV0ZSc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdyZXN0YXJ0LWFsbCc6XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uUmVzdGFydEFsbCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogR2FtZVN0YXRlKTogdm9pZCB7XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IHRoaXMucmVuZGVyVGl0bGUoc3RhdGUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICAgICR7dGhpcy5yZW5kZXJIdWQoc3RhdGUpfVxuICAgICAgICAke3RoaXMucmVuZGVyRmluYWxDaGFydGVyKHN0YXRlKX1cbiAgICAgICAgJHt0aGlzLnJlbmRlclBvcHVwKHN0YXRlKX1cbiAgICAgIGA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgZGlsZW1tYSA9IGdldEN1cnJlbnREaWxlbW1hKHN0YXRlKTtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgJHt0aGlzLnJlbmRlckh1ZChzdGF0ZSl9XG4gICAgICA8ZGl2IGNsYXNzPVwidGFibGUtd29ya3NwYWNlXCI+XG4gICAgICAgICR7dGhpcy5yZW5kZXJCcmllZmluZyhkaWxlbW1hKX1cbiAgICAgICAgJHt0aGlzLnJlbmRlckNvbnRyb2xzU3RyaXAoc3RhdGUsIGRpbGVtbWEpfVxuICAgICAgICAke2RpbGVtbWEudHV0b3JpYWxTdGVwID09PSAzID8gdGhpcy5yZW5kZXJWaXJ0dWVIYWJpdEJ1aWxkZXIoc3RhdGUpIDogJyd9XG4gICAgICAgICR7c3RhdGUuY29tcGFyZU1vZGUgPyB0aGlzLnJlbmRlckNvbXBhcmVNYXRyaXgoZGlsZW1tYSkgOiAnJ31cbiAgICAgICAgJHt0aGlzLnJlbmRlck9wdGlvbnMoc3RhdGUsIGRpbGVtbWEpfVxuICAgICAgPC9kaXY+XG4gICAgICAke3RoaXMucmVuZGVyQWN0aW9uQmFyKHN0YXRlLCBkaWxlbW1hKX1cbiAgICAgICR7c3RhdGUuZGVicmllZlJlY29yZCA/IHRoaXMucmVuZGVyRGVicmllZk1vZGFsKHN0YXRlLCBkaWxlbW1hKSA6ICcnfVxuICAgICAgJHt0aGlzLnJlbmRlclBvcHVwKHN0YXRlKX1cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZShzdGF0ZTogR2FtZVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBoYXNQcm9ncmVzcyA9IHN0YXRlLnR1dG9yaWFsQ29tcGxldGVkIHx8IHN0YXRlLmhpc3RvcnkubGVuZ3RoID4gMDtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXNjcmVlblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGxhcXVlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWtpY2tlclwiPkFwcGxpZWQtRXRoaWNzIERpcGxvbWFjeSBUYWJsZTwvZGl2PlxuICAgICAgICAgIDxoMT5EdXR5ICZhbXA7IE91dGNvbWU8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICBTaG91bGQgeW91IGJyZWFrIGEgc21hbGwgcHJvbWlzZSBmb3IgYSBiaWdnZXIgY29sbGVjdGl2ZSBiZW5lZml0LCBvciBhcmUgc29tZSBkdXRpZXMgaW52aW9sYWJsZT9cbiAgICAgICAgICAgIFdlaWdoIHJlYWwtd29ybGQgVGVjaCwgTWVkaWNhbCwgYW5kIENpdmljIGRpbGVtbWFzIGFjcm9zcyB0aHJlZSBjbGFzc2ljIG1vcmFsIGxlbnNlcy5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLW1lZGFsbGlvbnNcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZWRhbGxpb24tcHJldmlld1wiPlxuICAgICAgICAgICAgICA8aW1nIHNyYz1cIiR7TEVOU19TUFJJVEVTLnV0aWxpdGFyaWFufVwiIGFsdD1cIlV0aWxpdGFyaWFuIEJhbGFuY2UgU2NhbGVzXCIgLz5cbiAgICAgICAgICAgICAgPHNwYW4+VXRpbGl0YXJpYW48L3NwYW4+XG4gICAgICAgICAgICAgIDxzbWFsbD5Ub3RhbCBXZWxsLUJlaW5nICZhbXA7IE91dGNvbWVzPC9zbWFsbD5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1lZGFsbGlvbi1wcmV2aWV3XCI+XG4gICAgICAgICAgICAgIDxpbWcgc3JjPVwiJHtMRU5TX1NQUklURVMua2FudGlhbn1cIiBhbHQ9XCJLYW50aWFuIENvbHVtbiBhbmQgTGF3IFRhYmxldFwiIC8+XG4gICAgICAgICAgICAgIDxzcGFuPkthbnRpYW4gRHV0eTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNtYWxsPlVuaXZlcnNhbCBSdWxlcyAmYW1wOyBSZXNwZWN0PC9zbWFsbD5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1lZGFsbGlvbi1wcmV2aWV3XCI+XG4gICAgICAgICAgICAgIDxpbWcgc3JjPVwiJHtMRU5TX1NQUklURVMudmlydHVlfVwiIGFsdD1cIkFyaXN0b3RlbGlhbiBMYXVyZWwgYW5kIENvbXBhc3NcIiAvPlxuICAgICAgICAgICAgICA8c3Bhbj5WaXJ0dWUgRXRoaWNzPC9zcGFuPlxuICAgICAgICAgICAgICA8c21hbGw+Q2hhcmFjdGVyIEhhYml0cyAmYW1wOyBHb2xkZW4gTWVhbjwvc21hbGw+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwic3RhcnQtdHV0b3JpYWxcIiBpZD1cInN0YXJ0LWJ0blwiPlxuICAgICAgICAgICAgICAke2hhc1Byb2dyZXNzID8gJ1JlcGxheSBHdWlkZWQgVHV0b3JpYWwnIDogJ1N0YXJ0IEd1aWRlZCBUYWJsZSd9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwic3RhcnQtbWFpblwiPlxuICAgICAgICAgICAgICAke2hhc1Byb2dyZXNzID8gJ0NvbnRpbnVlIE1haW4gQ2FzZXMnIDogJ0p1bXAgdG8gNiBNYWluIENhc2VzJ31cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcGlsbFwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLW11dGVcIiBhcmlhLWxhYmVsPVwiVG9nZ2xlIFNvdW5kXCI+XG4gICAgICAgICAgICAgICR7c3RhdGUubXV0ZWQgPyAnU291bmQ6IE9mZicgOiAnU291bmQ6IE9uJ31cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckh1ZChzdGF0ZTogR2FtZVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBzdGFnZUxhYmVsID1cbiAgICAgIHN0YXRlLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJ1xuICAgICAgICA/IGBHdWlkZWQgVHV0b3JpYWwgJHtzdGF0ZS50dXRvcmlhbFN0ZXB9LzNgXG4gICAgICAgIDogc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInXG4gICAgICAgICAgPyAnQ2hhcnRlciBDb21wbGV0ZSdcbiAgICAgICAgICA6IGBDYXNlICR7c3RhdGUuY3VycmVudERpbGVtbWFJbmRleCArIDF9IG9mICR7TUFJTl9ESUxFTU1BUy5sZW5ndGh9YDtcblxuICAgIHJldHVybiBgXG4gICAgICA8aGVhZGVyIGNsYXNzPVwiaHVkLWJhclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxlZnRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1icmFuZFwiPkR1dHkgJmFtcDsgT3V0Y29tZTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1wcm9ncmVzc1wiPiR7ZXNjKHN0YWdlTGFiZWwpfTwvc3Bhbj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRydXN0XCIgdGl0bGU9XCJQdWJsaWMgVHJ1c3QgcmVmbGVjdHMgY29tbXVuaXR5IGNvbmZpZGVuY2UgaW4geW91ciBldGhpY2FsIGxlYWRlcnNoaXBcIj5cbiAgICAgICAgICAgIDxzcGFuPlB1YmxpYyBUcnVzdDogJHtzdGF0ZS5wbGF5ZXIucHVibGljVHJ1c3R9JTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cnVzdC10cmFja1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidHJ1c3QtZmlsbFwiIHN0eWxlPVwid2lkdGg6JHtNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHN0YXRlLnBsYXllci5wdWJsaWNUcnVzdCkpfSVcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1waWxsXCIgZGF0YS1hY3Rpb249XCJvcGVuLWxlZGdlclwiPkxlZGdlcjwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcGlsbFwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiPkdsb3NzYXJ5PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1waWxsXCIgZGF0YS1hY3Rpb249XCJ0b2dnbGUtbXV0ZVwiPiR7c3RhdGUubXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvIE9uJ308L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2hlYWRlcj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCcmllZmluZyhkaWxlbW1hOiBEaWxlbW1hKTogc3RyaW5nIHtcbiAgICBjb25zdCBhZ3JlZW1lbnRUZXh0ID1cbiAgICAgIGRpbGVtbWEuZnJhbWV3b3JrQWdyZWVtZW50ID09PSAnYWdyZWUnXG4gICAgICAgID8gJ0ZyYW1ld29ya3MgQWdyZWUnXG4gICAgICAgIDogZGlsZW1tYS5mcmFtZXdvcmtBZ3JlZW1lbnQgPT09ICdjbGFzaCdcbiAgICAgICAgICA/ICdTaGFycCBGcmFtZXdvcmsgQ2xhc2gnXG4gICAgICAgICAgOiAnUGFydGlhbCBUZW5zaW9uJztcblxuICAgIGNvbnN0IGNvbmNlcHRQaWxscyA9IGRpbGVtbWEubmV3Q29uY2VwdHNcbiAgICAgIC5tYXAoKGNpZCkgPT4gR0xPU1NBUllfVEVSTVNbY2lkXSlcbiAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgIC5tYXAoXG4gICAgICAgICh0ZXJtKSA9PlxuICAgICAgICAgIGA8YnV0dG9uIGNsYXNzPVwiZ2xvc3NhcnktaW5saW5lXCIgZGF0YS1hY3Rpb249XCJvcGVuLWdsb3NzYXJ5XCIgZGF0YS12YWx1ZT1cIiR7ZXNjKHRlcm0uaWQpfVwiPj8gJHtlc2ModGVybS50ZXJtKX08L2J1dHRvbj5gXG4gICAgICApXG4gICAgICAuam9pbignICcpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxzZWN0aW9uIGNsYXNzPVwiYnJpZWZpbmctY2FyZFwiPlxuICAgICAgICA8aW1nIGNsYXNzPVwiYnJpZWZpbmctZW1ibGVtXCIgc3JjPVwiJHtDQVRFR09SWV9FTUJMRU1TW2RpbGVtbWEuY2F0ZWdvcnldfVwiIGFsdD1cIiR7ZXNjKGRpbGVtbWEuY2F0ZWdvcnlMYWJlbCl9XCIgLz5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnJpZWZpbmctbWV0YVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXRlZ29yeS10YWdcIj4ke2VzYyhkaWxlbW1hLmNhdGVnb3J5TGFiZWwpfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYWdyZWVtZW50LWNoaXAgJHtkaWxlbW1hLmZyYW1ld29ya0FncmVlbWVudH1cIj4ke2FncmVlbWVudFRleHR9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxoMj4ke2VzYyhkaWxlbW1hLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwiYnJpZWZpbmctdGV4dFwiPiR7ZXNjKGRpbGVtbWEuYnJpZWZpbmcpfTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3Rha2Vob2xkZXItcm93XCI+XG4gICAgICAgICAgICA8c3Ryb25nPlN0YWtlaG9sZGVyczo8L3N0cm9uZz5cbiAgICAgICAgICAgICR7ZGlsZW1tYS5zdGFrZWhvbGRlcnMubWFwKChzKSA9PiBgPHNwYW4gY2xhc3M9XCJzdGFrZWhvbGRlci1waWxsXCI+JHtlc2Mocyl9PC9zcGFuPmApLmpvaW4oJycpfVxuICAgICAgICAgICAgJHtjb25jZXB0UGlsbHMgPyBgPHNwYW4gc3R5bGU9XCJtYXJnaW4tbGVmdDo2cHhcIj48c3Ryb25nPktleSBUZXJtczo8L3N0cm9uZz4gJHtjb25jZXB0UGlsbHN9PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L3NlY3Rpb24+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29udHJvbHNTdHJpcChzdGF0ZTogR2FtZVN0YXRlLCBkaWxlbW1hOiBEaWxlbW1hKTogc3RyaW5nIHtcbiAgICBjb25zdCBsZW5zZXM6IHsgaWQ6IEZyYW1ld29ya0lkOyBuYW1lOiBzdHJpbmcgfVtdID0gW1xuICAgICAgeyBpZDogJ3V0aWxpdGFyaWFuJywgbmFtZTogJ1V0aWxpdGFyaWFuJyB9LFxuICAgICAgeyBpZDogJ2thbnRpYW4nLCBuYW1lOiAnS2FudGlhbicgfSxcbiAgICAgIHsgaWQ6ICd2aXJ0dWUnLCBuYW1lOiAnVmlydHVlJyB9LFxuICAgIF07XG5cbiAgICBjb25zdCBsZW5zQnV0dG9ucyA9IGxlbnNlc1xuICAgICAgLm1hcCgobCkgPT4ge1xuICAgICAgICBjb25zdCBpc0FjdGl2ZSA9IHN0YXRlLmFjdGl2ZUxlbnNlc1tsLmlkXTtcbiAgICAgICAgY29uc3QgaXNGb2N1cyA9IGRpbGVtbWEudHV0b3JpYWxMZW5zRm9jdXMgPT09IGwuaWQ7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGJ1dHRvblxuICAgICAgICAgICAgY2xhc3M9XCJsZW5zLWJ0biAke2lzQWN0aXZlID8gYGFjdGl2ZS0ke2wuaWR9YCA6ICcnfVwiXG4gICAgICAgICAgICBkYXRhLWFjdGlvbj1cInRvZ2dsZS1sZW5zXCJcbiAgICAgICAgICAgIGRhdGEtdmFsdWU9XCIke2wuaWR9XCJcbiAgICAgICAgICAgIGFyaWEtcHJlc3NlZD1cIiR7aXNBY3RpdmV9XCJcbiAgICAgICAgICA+XG4gICAgICAgICAgICA8aW1nIHNyYz1cIiR7TEVOU19TUFJJVEVTW2wuaWRdfVwiIGFsdD1cIiR7bC5uYW1lfSBsZW5zXCIgLz5cbiAgICAgICAgICAgIDxzcGFuPiR7bC5uYW1lfSR7aXNGb2N1cyA/ICcgXHUyNjA1JyA6ICcnfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCB0b29sQnV0dG9ucyA9IFBPTElDWV9UT09MUy5tYXAoKHRvb2wpID0+IHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gc3RhdGUucGxheWVyLnVubG9ja2VkVG9vbHMuaW5jbHVkZXModG9vbC5pZCk7XG4gICAgICBjb25zdCBhY3RpdmUgPSBzdGF0ZS5hY3RpdmVUb29sc1t0b29sLmlkXTtcbiAgICAgIGlmICghdW5sb2NrZWQpIHtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwidG9vbC1idG4gbG9ja2VkXCIgZGlzYWJsZWQgdGl0bGU9XCJVbmxvY2tzIGFmdGVyIENhc2UgJHt0b29sLnVubG9ja0FmdGVyQ29tcGxldGVkfVwiPlxuICAgICAgICAgICAgXHVEODNEXHVERDEyICR7ZXNjKHRvb2wuc2hvcnRMYWJlbCl9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgY2xhc3M9XCJ0b29sLWJ0biAke2FjdGl2ZSA/ICdhY3RpdmUnIDogJyd9XCJcbiAgICAgICAgICBkYXRhLWFjdGlvbj1cInRvZ2dsZS10b29sXCJcbiAgICAgICAgICBkYXRhLXZhbHVlPVwiJHt0b29sLmlkfVwiXG4gICAgICAgID5cbiAgICAgICAgICAke2FjdGl2ZSA/ICdcdTI3MTMgJyA6ICcnfSR7ZXNjKHRvb2wuc2hvcnRMYWJlbCl9XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbHMtc3RyaXBcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxlbnMtZ3JvdXBcIj5cbiAgICAgICAgICAke2xlbnNCdXR0b25zfVxuICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgIGNsYXNzPVwibGVucy1idG4gJHtzdGF0ZS5jb21wYXJlTW9kZSA/ICdjb21wYXJlLWFjdGl2ZScgOiAnJ31cIlxuICAgICAgICAgICAgZGF0YS1hY3Rpb249XCJ0b2dnbGUtY29tcGFyZVwiXG4gICAgICAgICAgICBhcmlhLXByZXNzZWQ9XCIke3N0YXRlLmNvbXBhcmVNb2RlfVwiXG4gICAgICAgICAgPlxuICAgICAgICAgICAgPHNwYW4+JHtzdGF0ZS5jb21wYXJlTW9kZSA/ICdIaWRlIE1hdHJpeCcgOiAnQ29tcGFyZSBBbGwgMyd9PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRvb2xzLWdyb3VwXCI+XG4gICAgICAgICAgJHt0b29sQnV0dG9uc31cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJWaXJ0dWVIYWJpdEJ1aWxkZXIoc3RhdGU6IEdhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgY2hvc2VuID0gc3RhdGUucGxheWVyLmNob3NlblZpcnR1ZXM7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxzZWN0aW9uIGNsYXNzPVwiaGFiaXQtYnVpbGRlclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaGFiaXQtYnVpbGRlci1oZWFkXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxzdHJvbmcgY2xhc3M9XCJzZXJpZlwiIHN0eWxlPVwiZm9udC1zaXplOjE4cHg7Y29sb3I6dmFyKC0tdmlydHVlKVwiPkFyaXN0b3RlbGlhbiBDaGFyYWN0ZXIgSGFiaXQgQnVpbGRlcjwvc3Ryb25nPlxuICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTNweDtjb2xvcjp2YXIoLS1zbGF0ZS1tdXRlZCk7bWFyZ2luLWxlZnQ6OHB4XCI+XG4gICAgICAgICAgICAgIFBpY2sgMiBWaXJ0dW91cyBUcmFpdHMgKCR7Y2hvc2VuLmxlbmd0aH0vMiBzZWxlY3RlZCkgdG8gZ3VpZGUgeW91ciBWaXJ0dWUgTGVucyBhY3Jvc3MgYWxsIGNhc2VzOlxuICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJnbG9zc2FyeS1pbmxpbmVcIiBkYXRhLWFjdGlvbj1cIm9wZW4tZ2xvc3NhcnlcIiBkYXRhLXZhbHVlPVwiZ29sZGVuX21lYW5cIj4/IFdoYXQgaXMgdGhlIEdvbGRlbiBNZWFuPzwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImhhYml0LWdyaWRcIj5cbiAgICAgICAgICAke1ZJUlRVRV9UUkFJVFMubWFwKCh0KSA9PiB7XG4gICAgICAgICAgICBjb25zdCBpc1NlbGVjdGVkID0gY2hvc2VuLmluY2x1ZGVzKHQuaWQpO1xuICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRyYWl0LWNhcmQgJHtpc1NlbGVjdGVkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLXRyYWl0XCIgZGF0YS12YWx1ZT1cIiR7dC5pZH1cIj5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7aXNTZWxlY3RlZCA/ICdcdTI3MTMgJyA6ICcnfSR7ZXNjKHQubmFtZSl9PC9zdHJvbmc+XG4gICAgICAgICAgICAgICAgPHNtYWxsPiR7ZXNjKHQucGxhaW5NZWFuaW5nKX08L3NtYWxsPlxuICAgICAgICAgICAgICAgIDxzbWFsbCBzdHlsZT1cImNvbG9yOnZhcigtLXZpcnR1ZSlcIj5NZWFuIGJldHdlZW4gJHtlc2ModC5kZWZpY2llbmN5KX0gJmFtcDsgJHtlc2ModC5leGNlc3MpfTwvc21hbGw+XG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgYDtcbiAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L3NlY3Rpb24+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29tcGFyZU1hdHJpeChkaWxlbW1hOiBEaWxlbW1hKTogc3RyaW5nIHtcbiAgICByZXR1cm4gYFxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJjb21wYXJlLXBhbmVsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLWhlYWRcIj5cbiAgICAgICAgICA8c3Ryb25nIGNsYXNzPVwic2VyaWZcIiBzdHlsZT1cImZvbnQtc2l6ZToxOHB4XCI+RnJhbWV3b3JrIENvbXBhcmlzb24gTWF0cml4PC9zdHJvbmc+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJhZ3JlZW1lbnQtY2hpcCAke2RpbGVtbWEuZnJhbWV3b3JrQWdyZWVtZW50fVwiPiR7ZXNjKGRpbGVtbWEuYWdyZWVtZW50U3VtbWFyeSl9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cIm92ZXJmbG93LXg6YXV0b1wiPlxuICAgICAgICAgIDx0YWJsZSBjbGFzcz1cImNvbXBhcmUtdGFibGVcIj5cbiAgICAgICAgICAgIDx0aGVhZD5cbiAgICAgICAgICAgICAgPHRyPlxuICAgICAgICAgICAgICAgIDx0aD5DaG9pY2U8L3RoPlxuICAgICAgICAgICAgICAgIDx0aCBzdHlsZT1cImNvbG9yOnZhcigtLXV0aWwpXCI+VXRpbGl0YXJpYW4gKE91dGNvbWVzKTwvdGg+XG4gICAgICAgICAgICAgICAgPHRoIHN0eWxlPVwiY29sb3I6dmFyKC0ta2FudClcIj5LYW50aWFuIChEdXR5KTwvdGg+XG4gICAgICAgICAgICAgICAgPHRoIHN0eWxlPVwiY29sb3I6dmFyKC0tdmlydHVlKVwiPlZpcnR1ZSAoQ2hhcmFjdGVyKTwvdGg+XG4gICAgICAgICAgICAgIDwvdHI+XG4gICAgICAgICAgICA8L3RoZWFkPlxuICAgICAgICAgICAgPHRib2R5PlxuICAgICAgICAgICAgICAke2RpbGVtbWEub3B0aW9uc1xuICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAob3B0KSA9PiBgXG4gICAgICAgICAgICAgICAgICA8dHI+XG4gICAgICAgICAgICAgICAgICAgIDx0ZD48c3Ryb25nPiR7ZXNjKG9wdC5sYWJlbCl9Ojwvc3Ryb25nPiAke2VzYyhvcHQuc2hvcnRUaXRsZSl9PC90ZD5cbiAgICAgICAgICAgICAgICAgICAgPHRkPjxzcGFuIGNsYXNzPVwidmVyZGljdC1waWxsIHZlcmRpY3QtJHtvcHQudXRpbGl0YXJpYW4udmVyZGljdH1cIj4ke29wdC51dGlsaXRhcmlhbi52ZXJkaWN0fTwvc3Bhbj48YnIvPiR7ZXNjKG9wdC51dGlsaXRhcmlhbi5zY29yZUxhYmVsKX08L3RkPlxuICAgICAgICAgICAgICAgICAgICA8dGQ+PHNwYW4gY2xhc3M9XCJ2ZXJkaWN0LXBpbGwgdmVyZGljdC0ke29wdC5rYW50aWFuLnZlcmRpY3R9XCI+JHtvcHQua2FudGlhbi52ZXJkaWN0fTwvc3Bhbj48YnIvPiR7ZXNjKG9wdC5rYW50aWFuLnNjb3JlTGFiZWwpfTwvdGQ+XG4gICAgICAgICAgICAgICAgICAgIDx0ZD48c3BhbiBjbGFzcz1cInZlcmRpY3QtcGlsbCB2ZXJkaWN0LSR7b3B0LnZpcnR1ZS52ZXJkaWN0fVwiPiR7b3B0LnZpcnR1ZS52ZXJkaWN0fTwvc3Bhbj48YnIvPiR7ZXNjKG9wdC52aXJ0dWUuc2NvcmVMYWJlbCl9PC90ZD5cbiAgICAgICAgICAgICAgICAgIDwvdHI+XG4gICAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgICA8L3Rib2R5PlxuICAgICAgICAgIDwvdGFibGU+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck9wdGlvbnMoc3RhdGU6IEdhbWVTdGF0ZSwgZGlsZW1tYTogRGlsZW1tYSk6IHN0cmluZyB7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxzZWN0aW9uIGNsYXNzPVwib3B0aW9ucy1ncmlkXCI+XG4gICAgICAgICR7ZGlsZW1tYS5vcHRpb25zLm1hcCgob3B0KSA9PiB0aGlzLnJlbmRlck9wdGlvbkNhcmQoc3RhdGUsIG9wdCkpLmpvaW4oJycpfVxuICAgICAgPC9zZWN0aW9uPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck9wdGlvbkNhcmQoc3RhdGU6IEdhbWVTdGF0ZSwgb3B0OiBEaWxlbW1hT3B0aW9uKTogc3RyaW5nIHtcbiAgICBjb25zdCBzZWxlY3RlZCA9IHN0YXRlLnNlbGVjdGVkT3B0aW9uSWQgPT09IG9wdC5pZDtcbiAgICBjb25zdCBtYXRjaGVkVmlydHVlcyA9IG9wdC52aXJ0dWUudHJhaXRzLmZpbHRlcigodCkgPT4gc3RhdGUucGxheWVyLmNob3NlblZpcnR1ZXMuaW5jbHVkZXModCkpO1xuXG4gICAgY29uc3QgbGVuc0h0bWw6IHN0cmluZ1tdID0gW107XG4gICAgaWYgKHN0YXRlLmFjdGl2ZUxlbnNlcy51dGlsaXRhcmlhbikge1xuICAgICAgbGVuc0h0bWwucHVzaChgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LWJveCByZWFkb3V0LXV0aWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC10b3BcIj5cbiAgICAgICAgICAgIDxzcGFuPlV0aWxpdGFyaWFuOiAke2VzYyhvcHQudXRpbGl0YXJpYW4uc2NvcmVMYWJlbCl9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2ZXJkaWN0LXBpbGwgdmVyZGljdC0ke29wdC51dGlsaXRhcmlhbi52ZXJkaWN0fVwiPiR7b3B0LnV0aWxpdGFyaWFuLnZlcmRpY3R9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXY+JHtlc2Mob3B0LnV0aWxpdGFyaWFuLnN1bW1hcnkpfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGApO1xuICAgIH1cbiAgICBpZiAoc3RhdGUuYWN0aXZlTGVuc2VzLmthbnRpYW4pIHtcbiAgICAgIGxlbnNIdG1sLnB1c2goYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1ib3ggcmVhZG91dC1rYW50XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtdG9wXCI+XG4gICAgICAgICAgICA8c3Bhbj5LYW50aWFuOiAke2VzYyhvcHQua2FudGlhbi5zY29yZUxhYmVsKX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInZlcmRpY3QtcGlsbCB2ZXJkaWN0LSR7b3B0LmthbnRpYW4udmVyZGljdH1cIj4ke29wdC5rYW50aWFuLnZlcmRpY3R9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXY+JHtlc2Mob3B0LmthbnRpYW4uc3VtbWFyeSl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYCk7XG4gICAgfVxuICAgIGlmIChzdGF0ZS5hY3RpdmVMZW5zZXMudmlydHVlKSB7XG4gICAgICBjb25zdCBoYWJpdFRhZyA9XG4gICAgICAgIG1hdGNoZWRWaXJ0dWVzLmxlbmd0aCA+IDBcbiAgICAgICAgICA/IGAgXHUwMEI3IE1hdGNoZXMgeW91ciAke21hdGNoZWRWaXJ0dWVzLm1hcCgodikgPT4gdlswXS50b1VwcGVyQ2FzZSgpICsgdi5zbGljZSgxKSkuam9pbignICYgJyl9YFxuICAgICAgICAgIDogJyc7XG4gICAgICBsZW5zSHRtbC5wdXNoKGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtYm94IHJlYWRvdXQtdmlydHVlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtdG9wXCI+XG4gICAgICAgICAgICA8c3Bhbj5WaXJ0dWU6ICR7ZXNjKG9wdC52aXJ0dWUuc2NvcmVMYWJlbCl9JHtlc2MoaGFiaXRUYWcpfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidmVyZGljdC1waWxsIHZlcmRpY3QtJHtvcHQudmlydHVlLnZlcmRpY3R9XCI+JHtvcHQudmlydHVlLnZlcmRpY3R9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXY+JHtlc2Mob3B0LnZpcnR1ZS5zdW1tYXJ5KX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b29sSHRtbDogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAoc3RhdGUuYWN0aXZlVG9vbHMuaW1wYWN0X2F1ZGl0KSB7XG4gICAgICB0b29sSHRtbC5wdXNoKGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInRvb2wtcmVhZG91dFwiPlxuICAgICAgICAgIDxzdHJvbmc+SW1wYWN0IEF1ZGl0PC9zdHJvbmc+XG4gICAgICAgICAgPGRpdj48Yj5IZWxwZWQ6PC9iPiAke2VzYyhvcHQudG9vbERhdGEuaW1wYWN0QXVkaXQuaGVscGVkKX08L2Rpdj5cbiAgICAgICAgICA8ZGl2PjxiPkhhcm1lZDo8L2I+ICR7ZXNjKG9wdC50b29sRGF0YS5pbXBhY3RBdWRpdC5oYXJtZWQpfTwvZGl2PlxuICAgICAgICAgIDxkaXY+PGI+TG9uZy1UZXJtOjwvYj4gJHtlc2Mob3B0LnRvb2xEYXRhLmltcGFjdEF1ZGl0LmxvbmdUZXJtKX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgKTtcbiAgICB9XG4gICAgaWYgKHN0YXRlLmFjdGl2ZVRvb2xzLmR1dHlfY2hlY2tsaXN0KSB7XG4gICAgICBjb25zdCBkYyA9IG9wdC50b29sRGF0YS5kdXR5Q2hlY2tsaXN0O1xuICAgICAgdG9vbEh0bWwucHVzaChgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0b29sLXJlYWRvdXRcIj5cbiAgICAgICAgICA8c3Ryb25nPkR1dHkgQ2hlY2tsaXN0PC9zdHJvbmc+XG4gICAgICAgICAgPGRpdj5Vbml2ZXJzYWwgTGF3OiAke2RjLnVuaXZlcnNhbExhdyA/ICdcdTI3MTMgUGFzcycgOiAnXHUyNzE3IEZhaWwnfSBcdTAwQjcgUmVzcGVjdHMgUGVyc29uczogJHtkYy5yZXNwZWN0c1BlcnNvbnMgPyAnXHUyNzEzIFBhc3MnIDogJ1x1MjcxNyBGYWlsJ30gXHUwMEI3IFByb21pc2U6ICR7ZGMucHJvbWlzZUtlcHQgPyAnXHUyNzEzIEtlcHQnIDogJ1x1MjcxNyBCcm9rZW4nfTwvZGl2PlxuICAgICAgICAgIDxkaXY+JHtlc2MoZGMubm90ZSl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYCk7XG4gICAgfVxuICAgIGlmIChzdGF0ZS5hY3RpdmVUb29scy5jaGFyYWN0ZXJfcmVmbGVjdGlvbikge1xuICAgICAgY29uc3QgY3IgPSBvcHQudG9vbERhdGEuY2hhcmFjdGVyUmVmbGVjdGlvbjtcbiAgICAgIHRvb2xIdG1sLnB1c2goYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidG9vbC1yZWFkb3V0XCI+XG4gICAgICAgICAgPHN0cm9uZz5DaGFyYWN0ZXIgUmVmbGVjdGlvbjwvc3Ryb25nPlxuICAgICAgICAgIDxkaXY+PGI+SGFiaXQ6PC9iPiAke2VzYyhjci5oYWJpdEJ1aWx0KX0gKCR7ZXNjKGNyLmdvbGRlbk1lYW5TdGF0dXMpfSk8L2Rpdj5cbiAgICAgICAgICA8ZGl2PjxiPkN1bHR1cmU6PC9iPiAke2VzYyhjci5pbnN0aXR1dGlvbmFsQ3VsdHVyZSl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXZcbiAgICAgICAgY2xhc3M9XCJvcHRpb24tY2FyZCAke3NlbGVjdGVkID8gJ3NlbGVjdGVkJyA6ICcnfVwiXG4gICAgICAgIHJvbGU9XCJidXR0b25cIlxuICAgICAgICB0YWJpbmRleD1cIjBcIlxuICAgICAgICBkYXRhLWFjdGlvbj1cInNlbGVjdC1vcHRpb25cIlxuICAgICAgICBkYXRhLXZhbHVlPVwiJHtlc2Mob3B0LmlkKX1cIlxuICAgICAgPlxuICAgICAgICA8ZGl2IGNsYXNzPVwib3B0aW9uLWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwib3B0aW9uLWJhZGdlXCI+JHtlc2Mob3B0LmxhYmVsKX08L3NwYW4+XG4gICAgICAgICAgJHtzZWxlY3RlZCA/ICc8aW1nIGNsYXNzPVwic2VhbC1pbmRpY2F0b3JcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy93YXhfc2VhbC5wbmdcIiBhbHQ9XCJTZWxlY3RlZFwiIC8+JyA6ICcnfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGgzPiR7ZXNjKG9wdC5zaG9ydFRpdGxlKX08L2gzPlxuICAgICAgICA8cCBjbGFzcz1cIm9wdGlvbi1kZXNjXCI+JHtlc2Mob3B0LmRlc2NyaXB0aW9uKX08L3A+XG4gICAgICAgICR7bGVuc0h0bWwubGVuZ3RoID4gMCA/IGA8ZGl2IGNsYXNzPVwibGVucy1yZWFkb3V0c1wiPiR7bGVuc0h0bWwuam9pbignJyl9PC9kaXY+YCA6ICc8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEyLjVweDtjb2xvcjp2YXIoLS1icmFzcylcIj5Ub2dnbGUgYW4gRXRoaWNhbCBMZW5zIGFib3ZlIHRvIGluc3BlY3QgdGhpcyBjaG9pY2UuPC9kaXY+J31cbiAgICAgICAgJHt0b29sSHRtbC5qb2luKCcnKX1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFjdGlvbkJhcihzdGF0ZTogR2FtZVN0YXRlLCBkaWxlbW1hOiBEaWxlbW1hKTogc3RyaW5nIHtcbiAgICBjb25zdCBzZWxlY3RlZE9wdCA9IGRpbGVtbWEub3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSBzdGF0ZS5zZWxlY3RlZE9wdGlvbklkKTtcbiAgICBjb25zdCBuZWVkc1RyYWl0cyA9IGRpbGVtbWEudHV0b3JpYWxTdGVwID09PSAzICYmIHN0YXRlLnBsYXllci5jaG9zZW5WaXJ0dWVzLmxlbmd0aCA8IDI7XG4gICAgY29uc3QgY2FuUmF0aWZ5ID0gQm9vbGVhbihzZWxlY3RlZE9wdCkgJiYgIW5lZWRzVHJhaXRzO1xuXG4gICAgbGV0IGhpbnQgPSAnVG9nZ2xlIGxlbnNlcyB0byBjb21wYXJlIGZyYW1ld29ya3MsIHRoZW4gc2VsZWN0IGFuIG9wdGlvbiBjYXJkLic7XG4gICAgaWYgKG5lZWRzVHJhaXRzKSB7XG4gICAgICBoaW50ID0gJ0ZpcnN0IHNlbGVjdCAyIFZpcnR1b3VzIFRyYWl0cyBpbiB0aGUgSGFiaXQgQnVpbGRlciBhYm92ZSwgdGhlbiBwaWNrIHlvdXIgb3B0aW9uLic7XG4gICAgfSBlbHNlIGlmIChzZWxlY3RlZE9wdCkge1xuICAgICAgaGludCA9IGBSZWFkeSB0byBzdGFtcDogJHtzZWxlY3RlZE9wdC5sYWJlbH0gXHUyMDE0IFwiJHtzZWxlY3RlZE9wdC5zaG9ydFRpdGxlfVwiYDtcbiAgICB9XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGZvb3RlciBjbGFzcz1cImFjdGlvbi1iYXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImFjdGlvbi1oaW50XCI+JHtlc2MoaGludCl9PC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNlYWxcIiBkYXRhLWFjdGlvbj1cInJhdGlmeVwiICR7Y2FuUmF0aWZ5ID8gJycgOiAnZGlzYWJsZWQnfT5cbiAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3dheF9zZWFsLnBuZ1wiIGFsdD1cIlwiIHN0eWxlPVwid2lkdGg6MjJweDtoZWlnaHQ6MjJweDtvYmplY3QtZml0OmNvbnRhaW5cIiAvPlxuICAgICAgICAgIDxzcGFuPlJhdGlmeSB3aXRoIFNlYWw8L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgPC9mb290ZXI+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGVicmllZk1vZGFsKHN0YXRlOiBHYW1lU3RhdGUsIGRpbGVtbWE6IERpbGVtbWEpOiBzdHJpbmcge1xuICAgIGNvbnN0IHJlYyA9IHN0YXRlLmRlYnJpZWZSZWNvcmQ7XG4gICAgaWYgKCFyZWMpIHJldHVybiAnJztcbiAgICBjb25zdCBvcHQgPSBkaWxlbW1hLm9wdGlvbnMuZmluZCgobykgPT4gby5pZCA9PT0gcmVjLm9wdGlvbklkKTtcbiAgICBpZiAoIW9wdCkgcmV0dXJuICcnO1xuXG4gICAgY29uc3QgdHJ1c3RTdHIgPSByZWMudHJ1c3REZWx0YSA+PSAwID8gYCske3JlYy50cnVzdERlbHRhfSVgIDogYCR7cmVjLnRydXN0RGVsdGF9JWA7XG4gICAgY29uc3QgbmV4dExhYmVsID1cbiAgICAgIHN0YXRlLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJ1xuICAgICAgICA/IHN0YXRlLnR1dG9yaWFsU3RlcCA8IDNcbiAgICAgICAgICA/IGBOZXh0IFR1dG9yaWFsIFN0ZXAgKCR7c3RhdGUudHV0b3JpYWxTdGVwICsgMX0vMylgXG4gICAgICAgICAgOiAnRW50ZXIgTWFpbiBFdGhpY3MgVGFibGUnXG4gICAgICAgIDogc3RhdGUuY3VycmVudERpbGVtbWFJbmRleCArIDEgPCBNQUlOX0RJTEVNTUFTLmxlbmd0aFxuICAgICAgICAgID8gYE5leHQgQ2FzZSAoJHtzdGF0ZS5jdXJyZW50RGlsZW1tYUluZGV4ICsgMn0vJHtNQUlOX0RJTEVNTUFTLmxlbmd0aH0pYFxuICAgICAgICAgIDogJ1ZpZXcgRmluYWwgQ2hhcnRlcic7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPlRyZWF0eSBEZWNpc2lvbiBSYXRpZmllZDwvZGl2PlxuICAgICAgICAgIDxoMj4ke2VzYyhvcHQuc2hvcnRUaXRsZSl9PC9oMj5cbiAgICAgICAgICA8cD4ke2VzYyhvcHQub3V0Y29tZU5hcnJhdGl2ZSl9PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWJyaWVmLWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInZhbFwiIHN0eWxlPVwiY29sb3I6JHtyZWMudHJ1c3REZWx0YSA+PSAwID8gJ3ZhcigtLXV0aWwpJyA6ICd2YXIoLS1jcmltc29uKSd9XCI+JHt0cnVzdFN0cn08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxibFwiPlB1YmxpYyBUcnVzdCBTaGlmdDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2YWxcIj4ke3JlYy5hbGlnbmVkRnJhbWV3b3Jrcy5sZW5ndGh9LzM8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxibFwiPkZyYW1ld29ya3MgQWxpZ25lZDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2YWxcIj4ke3N0YXRlLnBsYXllci5wdWJsaWNUcnVzdH0lPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYmxcIj5Ub3RhbCBQdWJsaWMgVHJ1c3Q8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz5XaGVyZSB0aGUgRnJhbWV3b3JrcyBTdG9vZDo8L3N0cm9uZz5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjRweDtmb250LXNpemU6MTMuNXB4XCI+JHtlc2MoZGlsZW1tYS5hZ3JlZW1lbnRTdW1tYXJ5KX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWV4YW1wbGVcIj48Yj5SZWFsLVdvcmxkIENvbm5lY3Rpb246PC9iPiAke2VzYyhvcHQucmVhbFdvcmxkQ29ubmVjdGlvbil9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwibmV4dC1kaWxlbW1hXCI+JHtlc2MobmV4dExhYmVsKX08L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGaW5hbENoYXJ0ZXIoc3RhdGU6IEdhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgYXJjaCA9IGdldFBoaWxvc29waGVyQXJjaGV0eXBlKHN0YXRlKTtcbiAgICBjb25zdCBjbGFzaGVzID0gc3RhdGUuaGlzdG9yeS5maWx0ZXIoKGgpID0+IGguYWdyZWVtZW50VHlwZSA9PT0gJ2NsYXNoJykubGVuZ3RoO1xuICAgIGNvbnN0IGFncmVlcyA9IHN0YXRlLmhpc3RvcnkuZmlsdGVyKChoKSA9PiBoLmFncmVlbWVudFR5cGUgPT09ICdhZ3JlZScpLmxlbmd0aDtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInRhYmxlLXdvcmtzcGFjZVwiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmNlbnRlclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGxhcXVlXCIgc3R5bGU9XCJtYXJnaW46MCBhdXRvO21heC13aWR0aDo3NDBweDt0ZXh0LWFsaWduOmxlZnRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCI+U2Vzc2lvbiBDb21wbGV0ZSBcdTAwQjcgUGhpbG9zb3BoZXIncyBDaGFydGVyPC9kaXY+XG4gICAgICAgICAgPGgyIHN0eWxlPVwiZm9udC1zaXplOjMycHg7bWFyZ2luLWJvdHRvbTo2cHhcIj4ke2VzYyhhcmNoLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luLXRvcDowO2NvbG9yOnZhcigtLXNsYXRlLW11dGVkKVwiPiR7ZXNjKGFyY2guZGVzYyl9PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWJyaWVmLWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInZhbFwiPiR7c3RhdGUucGxheWVyLnB1YmxpY1RydXN0fSU8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxibFwiPkZpbmFsIFB1YmxpYyBUcnVzdDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2YWxcIiBzdHlsZT1cImNvbG9yOnZhcigtLXV0aWwpXCI+JHtzdGF0ZS5wbGF5ZXIuYWxpZ25tZW50LnV0aWxpdGFyaWFufTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGJsXCI+VXRpbGl0YXJpYW4gTWF0Y2hlczwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2YWxcIiBzdHlsZT1cImNvbG9yOnZhcigtLWthbnQpXCI+JHtzdGF0ZS5wbGF5ZXIuYWxpZ25tZW50LmthbnRpYW59PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYmxcIj5LYW50aWFuIE1hdGNoZXM8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidmFsXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS12aXJ0dWUpXCI+JHtzdGF0ZS5wbGF5ZXIuYWxpZ25tZW50LnZpcnR1ZX08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxibFwiPlZpcnR1ZSBNYXRjaGVzPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+RnJhbWV3b3JrcyBpbiBBY3Rpb24gKCR7c3RhdGUuaGlzdG9yeS5sZW5ndGh9IERlY2lzaW9ucyBSZWNvcmRlZCk6PC9zdHJvbmc+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7Zm9udC1zaXplOjE0cHhcIj5cbiAgICAgICAgICAgICAgWW91IG5hdmlnYXRlZCA8Yj4ke2NsYXNoZXN9IHNoYXJwIGZyYW1ld29yayBjbGFzaGVzPC9iPiBhbmQgPGI+JHthZ3JlZXN9IGNvbnNlbnN1cyBjYXNlczwvYj4sXG4gICAgICAgICAgICAgIGd1aWRpbmcgZGVjaXNpb25zIHdpdGggeW91ciBjaG9zZW4gdmlydHVlczpcbiAgICAgICAgICAgICAgPGI+JHtzdGF0ZS5wbGF5ZXIuY2hvc2VuVmlydHVlcy5tYXAoKHYpID0+IHZbMF0udG9VcHBlckNhc2UoKSArIHYuc2xpY2UoMSkpLmpvaW4oJyAmICcpIHx8ICdCYWxhbmNlZCBJbnF1aXJ5J308L2I+LlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmZsZXgtc3RhcnRcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cInJlc3RhcnQtYWxsXCI+UGxheSBOZXcgU2Vzc2lvbjwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5XCIgZGF0YS1hY3Rpb249XCJvcGVuLWxlZGdlclwiPkluc3BlY3QgRnVsbCBMZWRnZXI8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiPlJldmlldyBHbG9zc2FyeTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBvcHVwKHN0YXRlOiBHYW1lU3RhdGUpOiBzdHJpbmcge1xuICAgIGNvbnN0IHBvcHVwID0gc3RhdGUucG9wdXA7XG4gICAgaWYgKCFwb3B1cCkgcmV0dXJuICcnO1xuXG4gICAgaWYgKHBvcHVwLmtpbmQgPT09ICdjb25jZXB0JyAmJiBwb3B1cC5jb25jZXB0SWRzICYmIHBvcHVwLmNvbmNlcHRJZHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgaXRlbXMgPSBwb3B1cC5jb25jZXB0SWRzXG4gICAgICAgIC5tYXAoKGlkKSA9PiBHTE9TU0FSWV9URVJNU1tpZF0pXG4gICAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgICAgLm1hcChcbiAgICAgICAgICAodCkgPT4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz4ke2VzYyh0LnRlcm0pfTwvc3Ryb25nPiA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWJyYXNzKTtmb250LXNpemU6MTIuNXB4XCI+KCR7ZXNjKHQuc2hvcnRUYWcpfSk8L3NwYW4+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDo0cHhcIj4ke2VzYyh0LnBsYWluRGVmaW5pdGlvbil9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1leGFtcGxlXCI+PGI+RXZlcnlkYXkgRXhhbXBsZTo8L2I+ICR7ZXNjKHQuZXZlcnlkYXlFeGFtcGxlKX08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYFxuICAgICAgICApXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5QbGFpbi1MYW5ndWFnZSBDb25jZXB0IEd1aWRlPC9kaXY+XG4gICAgICAgICAgICA8aDI+TmV3IElkZWEgb24gdGhlIFRhYmxlPC9oMj5cbiAgICAgICAgICAgICR7aXRlbXN9XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cImRpc21pc3MtcG9wdXBcIj5Hb3QgSXQgXHUyMDE0IENvbnRpbnVlPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGlmIChwb3B1cC5raW5kID09PSAndG9vbF91bmxvY2snICYmIHBvcHVwLnRvb2xJZCkge1xuICAgICAgY29uc3QgdG9vbCA9IFBPTElDWV9UT09MUy5maW5kKCh0KSA9PiB0LmlkID09PSBwb3B1cC50b29sSWQpO1xuICAgICAgaWYgKCF0b29sKSByZXR1cm4gJyc7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPlJlYWwtV29ybGQgUG9saWN5IFRvb2wgVW5sb2NrZWQ8L2Rpdj5cbiAgICAgICAgICAgIDxoMj4ke2VzYyh0b29sLm5hbWUpfTwvaDI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5Ib3cgSXQgV29ya3M6PC9zdHJvbmc+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjRweFwiPiR7ZXNjKHRvb2wucGxhaW5EZXNjcmlwdGlvbil9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWV4YW1wbGVcIj48Yj5JbiBSZWFsIExpZmU6PC9iPiAke2VzYyh0b29sLnJlYWxXb3JsZFdvcmtmbG93KX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgZGF0YS1hY3Rpb249XCJkaXNtaXNzLXBvcHVwXCI+QWN0aXZhdGUgVG9vbCBvbiBUYWJsZTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBpZiAocG9wdXAua2luZCA9PT0gJ2dsb3NzYXJ5Jykge1xuICAgICAgY29uc3QgdGVybXMgPSBPYmplY3QudmFsdWVzKEdMT1NTQVJZX1RFUk1TKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+S1x1MjAxMzEyICZhbXA7IEZhbWlseSBQbGFpbi1MYW5ndWFnZSBSZWZlcmVuY2U8L2Rpdj5cbiAgICAgICAgICAgIDxoMj5BcHBsaWVkLUV0aGljcyBHbG9zc2FyeTwvaDI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPlxuICAgICAgICAgICAgICAke3Rlcm1zXG4gICAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAgICh0KSA9PiBgXG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIiBzdHlsZT1cIiR7cG9wdXAuaGlnaGxpZ2h0VGVybUlkID09PSB0LmlkID8gJ2JvcmRlci1sZWZ0LWNvbG9yOnZhcigtLWNyaW1zb24pO2JhY2tncm91bmQ6I2ZmZjhlYycgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICAgICAgPHN0cm9uZz4ke2VzYyh0LnRlcm0pfTwvc3Ryb25nPiA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWJyYXNzKTtmb250LXNpemU6MTJweFwiPlx1MDBCNyAke2VzYyh0LnNob3J0VGFnKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjRweDtmb250LXNpemU6MTRweFwiPiR7ZXNjKHQucGxhaW5EZWZpbml0aW9uKX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtZXhhbXBsZVwiPjxiPkV4YW1wbGU6PC9iPiAke2VzYyh0LmV2ZXJ5ZGF5RXhhbXBsZSl9PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICBgXG4gICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgZGF0YS1hY3Rpb249XCJkaXNtaXNzLXBvcHVwXCI+Q2xvc2UgR2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgaWYgKHBvcHVwLmtpbmQgPT09ICdsZWRnZXInKSB7XG4gICAgICBjb25zdCBhcmNoID0gZ2V0UGhpbG9zb3BoZXJBcmNoZXR5cGUoc3RhdGUpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5QaGlsb3NvcGhlcidzIExlZGdlcjwvZGl2PlxuICAgICAgICAgICAgPGgyPiR7ZXNjKGFyY2gudGl0bGUpfTwvaDI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVicmllZi1ncmlkXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj48ZGl2IGNsYXNzPVwidmFsXCI+JHtzdGF0ZS5wbGF5ZXIucHVibGljVHJ1c3R9JTwvZGl2PjxkaXYgY2xhc3M9XCJsYmxcIj5QdWJsaWMgVHJ1c3Q8L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPjxkaXYgY2xhc3M9XCJ2YWxcIiBzdHlsZT1cImNvbG9yOnZhcigtLXV0aWwpXCI+JHtzdGF0ZS5wbGF5ZXIuYWxpZ25tZW50LnV0aWxpdGFyaWFufTwvZGl2PjxkaXYgY2xhc3M9XCJsYmxcIj5VdGlsaXRhcmlhbjwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+PGRpdiBjbGFzcz1cInZhbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0ta2FudClcIj4ke3N0YXRlLnBsYXllci5hbGlnbm1lbnQua2FudGlhbn08L2Rpdj48ZGl2IGNsYXNzPVwibGJsXCI+S2FudGlhbjwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+PGRpdiBjbGFzcz1cInZhbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tdmlydHVlKVwiPiR7c3RhdGUucGxheWVyLmFsaWdubWVudC52aXJ0dWV9PC9kaXY+PGRpdiBjbGFzcz1cImxibFwiPlZpcnR1ZTwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEzLjVweDttYXJnaW4tYm90dG9tOjhweFwiPlxuICAgICAgICAgICAgICA8Yj5DaG9zZW4gVmlydHVvdXMgSGFiaXRzOjwvYj5cbiAgICAgICAgICAgICAgJHtzdGF0ZS5wbGF5ZXIuY2hvc2VuVmlydHVlcy5sZW5ndGggPiAwID8gc3RhdGUucGxheWVyLmNob3NlblZpcnR1ZXMubWFwKCh2KSA9PiB2WzBdLnRvVXBwZXJDYXNlKCkgKyB2LnNsaWNlKDEpKS5qb2luKCcsICcpIDogJ05vdCB5ZXQgY2hvc2VuIChUdXRvcmlhbCBTdGVwIDMpJ31cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgc3RhdGUuaGlzdG9yeS5sZW5ndGggPT09IDBcbiAgICAgICAgICAgICAgICA/ICc8cCBzdHlsZT1cImNvbG9yOnZhcigtLXNsYXRlLW11dGVkKVwiPk5vIHRyZWF0eSBkZWNpc2lvbnMgcmF0aWZpZWQgeWV0LjwvcD4nXG4gICAgICAgICAgICAgICAgOiBzdGF0ZS5oaXN0b3J5XG4gICAgICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAgICAgKGgpID0+IGBcbiAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIiBzdHlsZT1cIm1hcmdpbjo2cHggMDtwYWRkaW5nOjhweCAxMnB4XCI+XG4gICAgICAgICAgICAgICAgICAgICAgICA8c3Ryb25nPiR7ZXNjKGguZGlsZW1tYVRpdGxlKX08L3N0cm9uZz4gXHUyMTkyICR7ZXNjKGgub3B0aW9uVGl0bGUpfVxuICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMi41cHg7Y29sb3I6dmFyKC0tc2xhdGUtbXV0ZWQpXCI+VHJ1c3QgJHtoLnRydXN0RGVsdGEgPj0gMCA/ICcrJyA6ICcnfSR7aC50cnVzdERlbHRhfSUgXHUwMEI3IEFsaWduZWQ6ICR7aC5hbGlnbmVkRnJhbWV3b3Jrcy5qb2luKCcsICcpIHx8ICdOb25lJ308L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgICAgIC5qb2luKCcnKVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgZGF0YS1hY3Rpb249XCJkaXNtaXNzLXBvcHVwXCI+Q2xvc2UgTGVkZ2VyPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIHJldHVybiAnJztcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvL1NvdW5kQ29udHJvbGxlcic7XG5pbXBvcnQgeyBUYWJsZUJhY2tkcm9wIH0gZnJvbSAnLi9jYW52YXMvVGFibGVCYWNrZHJvcCc7XG5pbXBvcnQgeyBNQUlOX0RJTEVNTUFTLCBUVVRPUklBTF9ESUxFTU1BUyB9IGZyb20gJy4vZGF0YS9kaWxlbW1hcyc7XG5pbXBvcnQgeyBQT0xJQ1lfVE9PTFMgfSBmcm9tICcuL2RhdGEvZ2xvc3NhcnknO1xuaW1wb3J0IHR5cGUge1xuICBEZWNpc2lvblJlY29yZCxcbiAgRGlsZW1tYSxcbiAgRnJhbWV3b3JrSWQsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTdGF0ZSxcbiAgU2F2ZWRMZWRnZXIsXG4gIFRvb2xJZCxcbiAgVmlydHVlVHJhaXRJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBVSVJlbmRlcmVyIH0gZnJvbSAnLi91aS9SZW5kZXJlcic7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2R1dHlfb3V0Y29tZV9sZWRnZXJfdjEnO1xuXG5jb25zdCBERUZBVUxUX0xFREdFUjogU2F2ZWRMZWRnZXIgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbiAgY2hvc2VuVmlydHVlczogWydob25lc3R5JywgJ2NvdXJhZ2UnXSxcbiAgY3VycmVudERpbGVtbWFJbmRleDogMCxcbiAgcHVibGljVHJ1c3Q6IDY1LFxuICBhbGlnbm1lbnQ6IHsgdXRpbGl0YXJpYW46IDAsIGthbnRpYW46IDAsIHZpcnR1ZTogMCB9LFxuICB1bmxvY2tlZFRvb2xzOiBbXSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgaGlzdG9yeTogW10sXG4gIHNlc3Npb25zQ29tcGxldGVkOiAwLFxuICBiZXN0UHVibGljVHJ1c3Q6IDY1LFxufTtcblxuZnVuY3Rpb24gc2FuaXRpemVMZWRnZXIocmF3OiB1bmtub3duKTogU2F2ZWRMZWRnZXIge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX0xFREdFUik7XG4gIGNvbnN0IG9iaiA9IHJhdyBhcyBQYXJ0aWFsPFNhdmVkTGVkZ2VyPjtcbiAgY29uc3QgYWxpZ24gPSBvYmouYWxpZ25tZW50ICYmIHR5cGVvZiBvYmouYWxpZ25tZW50ID09PSAnb2JqZWN0JyA/IG9iai5hbGlnbm1lbnQgOiBERUZBVUxUX0xFREdFUi5hbGlnbm1lbnQ7XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICB0dXRvcmlhbENvbXBsZXRlZDogQm9vbGVhbihvYmoudHV0b3JpYWxDb21wbGV0ZWQpLFxuICAgIGNob3NlblZpcnR1ZXM6IEFycmF5LmlzQXJyYXkob2JqLmNob3NlblZpcnR1ZXMpICYmIG9iai5jaG9zZW5WaXJ0dWVzLmxlbmd0aCA+IDBcbiAgICAgID8gKG9iai5jaG9zZW5WaXJ0dWVzLnNsaWNlKDAsIDIpIGFzIFZpcnR1ZVRyYWl0SWRbXSlcbiAgICAgIDogWy4uLkRFRkFVTFRfTEVER0VSLmNob3NlblZpcnR1ZXNdLFxuICAgIGN1cnJlbnREaWxlbW1hSW5kZXg6XG4gICAgICB0eXBlb2Ygb2JqLmN1cnJlbnREaWxlbW1hSW5kZXggPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShvYmouY3VycmVudERpbGVtbWFJbmRleClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihNQUlOX0RJTEVNTUFTLmxlbmd0aCAtIDEsIE1hdGguZmxvb3Iob2JqLmN1cnJlbnREaWxlbW1hSW5kZXgpKSlcbiAgICAgICAgOiAwLFxuICAgIHB1YmxpY1RydXN0OlxuICAgICAgdHlwZW9mIG9iai5wdWJsaWNUcnVzdCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKG9iai5wdWJsaWNUcnVzdClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQob2JqLnB1YmxpY1RydXN0KSkpXG4gICAgICAgIDogREVGQVVMVF9MRURHRVIucHVibGljVHJ1c3QsXG4gICAgYWxpZ25tZW50OiB7XG4gICAgICB1dGlsaXRhcmlhbjogTnVtYmVyLmlzRmluaXRlKGFsaWduLnV0aWxpdGFyaWFuKSA/IGFsaWduLnV0aWxpdGFyaWFuIDogMCxcbiAgICAgIGthbnRpYW46IE51bWJlci5pc0Zpbml0ZShhbGlnbi5rYW50aWFuKSA/IGFsaWduLmthbnRpYW4gOiAwLFxuICAgICAgdmlydHVlOiBOdW1iZXIuaXNGaW5pdGUoYWxpZ24udmlydHVlKSA/IGFsaWduLnZpcnR1ZSA6IDAsXG4gICAgfSxcbiAgICB1bmxvY2tlZFRvb2xzOiBBcnJheS5pc0FycmF5KG9iai51bmxvY2tlZFRvb2xzKSA/IChvYmoudW5sb2NrZWRUb29scyBhcyBUb29sSWRbXSkgOiBbXSxcbiAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkob2JqLnNlZW5Db25jZXB0cykgPyBvYmouc2VlbkNvbmNlcHRzIDogW10sXG4gICAgaGlzdG9yeTogQXJyYXkuaXNBcnJheShvYmouaGlzdG9yeSkgPyBvYmouaGlzdG9yeSA6IFtdLFxuICAgIHNlc3Npb25zQ29tcGxldGVkOiBOdW1iZXIuaXNGaW5pdGUob2JqLnNlc3Npb25zQ29tcGxldGVkKSA/IChvYmouc2Vzc2lvbnNDb21wbGV0ZWQgYXMgbnVtYmVyKSA6IDAsXG4gICAgYmVzdFB1YmxpY1RydXN0OiBOdW1iZXIuaXNGaW5pdGUob2JqLmJlc3RQdWJsaWNUcnVzdCkgPyAob2JqLmJlc3RQdWJsaWNUcnVzdCBhcyBudW1iZXIpIDogNjUsXG4gIH07XG59XG5cbmNsYXNzIER1dHlBbmRPdXRjb21lR2FtZSB7XG4gIHByaXZhdGUgYmFja2Ryb3A6IFRhYmxlQmFja2Ryb3A7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSB1aTogVUlSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzdGF0ZTogR2FtZVN0YXRlO1xuICBwcml2YXRlIGxlZGdlcjogU2F2ZWRMZWRnZXIgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9MRURHRVIpO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VHMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJsZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCBhcHBMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAtbGF5ZXInKSBhcyBIVE1MRWxlbWVudDtcblxuICAgIHRoaXMuYmFja2Ryb3AgPSBuZXcgVGFibGVCYWNrZHJvcChjYW52YXMpO1xuICAgIHRoaXMuc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG5cbiAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgc2NvcmU6IDY1LFxuICAgICAgbGl2ZXM6IE1BSU5fRElMRU1NQVMubGVuZ3RoLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHB1YmxpY1RydXN0OiA2NSxcbiAgICAgICAgYWxpZ25tZW50OiB7IHV0aWxpdGFyaWFuOiAwLCBrYW50aWFuOiAwLCB2aXJ0dWU6IDAgfSxcbiAgICAgICAgY2hvc2VuVmlydHVlczogWydob25lc3R5JywgJ2NvdXJhZ2UnXSxcbiAgICAgICAgdW5sb2NrZWRUb29sczogW10sXG4gICAgICB9LFxuICAgICAgdHV0b3JpYWxTdGVwOiAxLFxuICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICAgICAgY3VycmVudERpbGVtbWFJbmRleDogMCxcbiAgICAgIGFjdGl2ZUxlbnNlczogeyB1dGlsaXRhcmlhbjogdHJ1ZSwga2FudGlhbjogZmFsc2UsIHZpcnR1ZTogZmFsc2UgfSxcbiAgICAgIGNvbXBhcmVNb2RlOiBmYWxzZSxcbiAgICAgIGFjdGl2ZVRvb2xzOiB7XG4gICAgICAgIGltcGFjdF9hdWRpdDogZmFsc2UsXG4gICAgICAgIGR1dHlfY2hlY2tsaXN0OiBmYWxzZSxcbiAgICAgICAgY2hhcmFjdGVyX3JlZmxlY3Rpb246IGZhbHNlLFxuICAgICAgfSxcbiAgICAgIHNlbGVjdGVkT3B0aW9uSWQ6IG51bGwsXG4gICAgICBkZWJyaWVmUmVjb3JkOiBudWxsLFxuICAgICAgcG9wdXA6IG51bGwsXG4gICAgICBzZWVuQ29uY2VwdHM6IFtdLFxuICAgICAgaGlzdG9yeTogW10sXG4gICAgICBtdXRlZDogdGhpcy5zb3VuZC5pc011dGVkKCksXG4gICAgICByZWFkeTogZmFsc2UsXG4gICAgfTtcblxuICAgIHRoaXMudWkgPSBuZXcgVUlSZW5kZXJlcihhcHBMYXllciwge1xuICAgICAgb25TdGFydFR1dG9yaWFsOiAoKSA9PiB0aGlzLnN0YXJ0VHV0b3JpYWwoKSxcbiAgICAgIG9uU3RhcnRNYWluQ2FzZXM6ICgpID0+IHRoaXMuc3RhcnRNYWluQ2FzZXMoKSxcbiAgICAgIG9uVG9nZ2xlTGVuczogKGwpID0+IHRoaXMudG9nZ2xlTGVucyhsKSxcbiAgICAgIG9uVG9nZ2xlQ29tcGFyZTogKCkgPT4gdGhpcy50b2dnbGVDb21wYXJlKCksXG4gICAgICBvblRvZ2dsZVRvb2w6ICh0KSA9PiB0aGlzLnRvZ2dsZVRvb2wodCksXG4gICAgICBvblRvZ2dsZVZpcnR1ZVRyYWl0OiAodHIpID0+IHRoaXMudG9nZ2xlVmlydHVlVHJhaXQodHIpLFxuICAgICAgb25TZWxlY3RPcHRpb246IChpZCkgPT4gdGhpcy5zZWxlY3RPcHRpb24oaWQpLFxuICAgICAgb25SYXRpZnk6ICgpID0+IHRoaXMucmF0aWZ5U2VsZWN0aW9uKCksXG4gICAgICBvbk5leHREaWxlbW1hOiAoKSA9PiB0aGlzLm5leHREaWxlbW1hKCksXG4gICAgICBvbk9wZW5HbG9zc2FyeTogKHRlcm1JZCkgPT4gdGhpcy5vcGVuR2xvc3NhcnkodGVybUlkKSxcbiAgICAgIG9uT3BlbkxlZGdlcjogKCkgPT4gdGhpcy5vcGVuTGVkZ2VyKCksXG4gICAgICBvbkRpc21pc3NQb3B1cDogKCkgPT4gdGhpcy5kaXNtaXNzUG9wdXAoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgICBvblJlc3RhcnRBbGw6ICgpID0+IHRoaXMucmVzdGFydEFsbCgpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kR2xvYmFsSW5wdXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5pbml0KCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGxTZXR0bGVkKFtcbiAgICAgIHRoaXMuc291bmQucHJlbG9hZCgpLFxuICAgICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5ID8/IFByb21pc2UucmVzb2x2ZSgpLFxuICAgICAgdGhpcy5oeWRyYXRlU2F2ZSgpLFxuICAgIF0pO1xuXG4gICAgdGhpcy5zdGF0ZS5yZWFkeSA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMubG9vcCh0aGlzLmxhc3RUcyk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZExlZGdlcj4oU0FWRV9LRVksIERFRkFVTFRfTEVER0VSKTtcbiAgICB0aGlzLmxlZGdlciA9IHNhbml0aXplTGVkZ2VyKGxvYWRlZCk7XG4gICAgdGhpcy5zdGF0ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRoaXMubGVkZ2VyLnR1dG9yaWFsQ29tcGxldGVkO1xuICAgIHRoaXMuc3RhdGUuY3VycmVudERpbGVtbWFJbmRleCA9IHRoaXMubGVkZ2VyLmN1cnJlbnREaWxlbW1hSW5kZXg7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIucHVibGljVHJ1c3QgPSB0aGlzLmxlZGdlci5wdWJsaWNUcnVzdDtcbiAgICB0aGlzLnN0YXRlLnNjb3JlID0gdGhpcy5sZWRnZXIucHVibGljVHJ1c3Q7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuYWxpZ25tZW50ID0geyAuLi50aGlzLmxlZGdlci5hbGlnbm1lbnQgfTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5jaG9zZW5WaXJ0dWVzID0gWy4uLnRoaXMubGVkZ2VyLmNob3NlblZpcnR1ZXNdO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnVubG9ja2VkVG9vbHMgPSBbLi4udGhpcy5sZWRnZXIudW5sb2NrZWRUb29sc107XG4gICAgdGhpcy5zdGF0ZS5zZWVuQ29uY2VwdHMgPSBbLi4udGhpcy5sZWRnZXIuc2VlbkNvbmNlcHRzXTtcbiAgICB0aGlzLnN0YXRlLmhpc3RvcnkgPSBbLi4udGhpcy5sZWRnZXIuaGlzdG9yeV07XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVkTGVkZ2VyIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiB0aGlzLnN0YXRlLnR1dG9yaWFsQ29tcGxldGVkLFxuICAgICAgY2hvc2VuVmlydHVlczogWy4uLnRoaXMuc3RhdGUucGxheWVyLmNob3NlblZpcnR1ZXNdLFxuICAgICAgY3VycmVudERpbGVtbWFJbmRleDogdGhpcy5zdGF0ZS5jdXJyZW50RGlsZW1tYUluZGV4LFxuICAgICAgcHVibGljVHJ1c3Q6IHRoaXMuc3RhdGUucGxheWVyLnB1YmxpY1RydXN0LFxuICAgICAgYWxpZ25tZW50OiB7IC4uLnRoaXMuc3RhdGUucGxheWVyLmFsaWdubWVudCB9LFxuICAgICAgdW5sb2NrZWRUb29sczogWy4uLnRoaXMuc3RhdGUucGxheWVyLnVubG9ja2VkVG9vbHNdLFxuICAgICAgc2VlbkNvbmNlcHRzOiBbLi4udGhpcy5zdGF0ZS5zZWVuQ29uY2VwdHNdLFxuICAgICAgaGlzdG9yeTogWy4uLnRoaXMuc3RhdGUuaGlzdG9yeV0sXG4gICAgICBzZXNzaW9uc0NvbXBsZXRlZDogdGhpcy5sZWRnZXIuc2Vzc2lvbnNDb21wbGV0ZWQsXG4gICAgICBiZXN0UHVibGljVHJ1c3Q6IE1hdGgubWF4KHRoaXMubGVkZ2VyLmJlc3RQdWJsaWNUcnVzdCwgdGhpcy5zdGF0ZS5wbGF5ZXIucHVibGljVHJ1c3QpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3QoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRHbG9iYWxJbnB1dHMoKTogdm9pZCB7XG4gICAgY29uc3QgdW5sb2NrT25jZSA9ICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmIHRoaXMuc3RhdGUucG9wdXApIHtcbiAgICAgICAgdGhpcy5kaXNtaXNzUG9wdXAoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RhdGUucG9wdXAgJiYgZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgdGhpcy5kaXNtaXNzUG9wdXAoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RhdGUuZGVicmllZlJlY29yZCAmJiBlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICB0aGlzLm5leHREaWxlbW1hKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJyB8fCB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ3UnIHx8IGUua2V5ID09PSAnVScpIHRoaXMudG9nZ2xlTGVucygndXRpbGl0YXJpYW4nKTtcbiAgICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICdrJyB8fCBlLmtleSA9PT0gJ0snKSB0aGlzLnRvZ2dsZUxlbnMoJ2thbnRpYW4nKTtcbiAgICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICd2JyB8fCBlLmtleSA9PT0gJ1YnKSB0aGlzLnRvZ2dsZUxlbnMoJ3ZpcnR1ZScpO1xuICAgICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ2MnIHx8IGUua2V5ID09PSAnQycpIHRoaXMudG9nZ2xlQ29tcGFyZSgpO1xuICAgICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzEnIHx8IGUua2V5ID09PSAnMicgfHwgZS5rZXkgPT09ICczJykge1xuICAgICAgICAgIGNvbnN0IGRpbGVtbWEgPSB0aGlzLmdldEFjdGl2ZURpbGVtbWEoKTtcbiAgICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgICAgICBpZiAoZGlsZW1tYS5vcHRpb25zW2lkeF0pIHtcbiAgICAgICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKGRpbGVtbWEub3B0aW9uc1tpZHhdLmlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgJiYgdGhpcy5zdGF0ZS5zZWxlY3RlZE9wdGlvbklkKSB7XG4gICAgICAgICAgdGhpcy5yYXRpZnlTZWxlY3Rpb24oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVEaWxlbW1hKCk6IERpbGVtbWEge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgcmV0dXJuIFRVVE9SSUFMX0RJTEVNTUFTW01hdGgubWF4KDAsIE1hdGgubWluKFRVVE9SSUFMX0RJTEVNTUFTLmxlbmd0aCAtIDEsIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwIC0gMSkpXTtcbiAgICB9XG4gICAgcmV0dXJuIE1BSU5fRElMRU1NQVNbTWF0aC5tYXgoMCwgTWF0aC5taW4oTUFJTl9ESUxFTU1BUy5sZW5ndGggLSAxLCB0aGlzLnN0YXRlLmN1cnJlbnREaWxlbW1hSW5kZXgpKV07XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJOZXdDb25jZXB0c0ZvcihkaWxlbW1hOiBEaWxlbW1hKTogdm9pZCB7XG4gICAgY29uc3QgdW5zZWVuID0gZGlsZW1tYS5uZXdDb25jZXB0cy5maWx0ZXIoKGMpID0+ICF0aGlzLnN0YXRlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjKSk7XG4gICAgaWYgKHVuc2Vlbi5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnN0YXRlLnNlZW5Db25jZXB0cy5wdXNoKC4uLnVuc2Vlbik7XG4gICAgICB0aGlzLnN0YXRlLnBvcHVwID0geyBraW5kOiAnY29uY2VwdCcsIGNvbmNlcHRJZHM6IHVuc2VlbiB9O1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjaGltZScpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ2NhcmQnKTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICd0dXRvcmlhbCc7XG4gICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAxO1xuICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRPcHRpb25JZCA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5kZWJyaWVmUmVjb3JkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLmNvbXBhcmVNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVMZW5zZXMgPSB7IHV0aWxpdGFyaWFuOiB0cnVlLCBrYW50aWFuOiBmYWxzZSwgdmlydHVlOiBmYWxzZSB9O1xuICAgIHRoaXMuYmFja2Ryb3Auc2V0QWN0aXZlTGVuc2VzKHRoaXMuc3RhdGUuYWN0aXZlTGVuc2VzKTtcbiAgICB0aGlzLmJhY2tkcm9wLnRyaWdnZXJMZW5zUHVsc2UoJ3V0aWxpdGFyaWFuJyk7XG4gICAgdGhpcy50cmlnZ2VyTmV3Q29uY2VwdHNGb3IoVFVUT1JJQUxfRElMRU1NQVNbMF0pO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRNYWluQ2FzZXMoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheSgnY2FyZCcpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRPcHRpb25JZCA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5kZWJyaWVmUmVjb3JkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZUxlbnNlcyA9IHsgdXRpbGl0YXJpYW46IHRydWUsIGthbnRpYW46IHRydWUsIHZpcnR1ZTogdHJ1ZSB9O1xuICAgIHRoaXMuYmFja2Ryb3Auc2V0QWN0aXZlTGVuc2VzKHRoaXMuc3RhdGUuYWN0aXZlTGVuc2VzKTtcblxuICAgIC8vIEVuc3VyZSBJbXBhY3QgQXVkaXQgaXMgdW5sb2NrZWQgd2hlbiBlbnRlcmluZyBtYWluIGNhc2VzXG4gICAgaWYgKCF0aGlzLnN0YXRlLnBsYXllci51bmxvY2tlZFRvb2xzLmluY2x1ZGVzKCdpbXBhY3RfYXVkaXQnKSkge1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIudW5sb2NrZWRUb29scy5wdXNoKCdpbXBhY3RfYXVkaXQnKTtcbiAgICAgIHRoaXMuc3RhdGUuYWN0aXZlVG9vbHMuaW1wYWN0X2F1ZGl0ID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3RhdGUucG9wdXAgPSB7IGtpbmQ6ICd0b29sX3VubG9jaycsIHRvb2xJZDogJ2ltcGFjdF9hdWRpdCcgfTtcbiAgICAgIHRoaXMuc291bmQucGxheSgndW5sb2NrJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHJpZ2dlck5ld0NvbmNlcHRzRm9yKHRoaXMuZ2V0QWN0aXZlRGlsZW1tYSgpKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVMZW5zKGxlbnM6IEZyYW1ld29ya0lkKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlTGVuc2VzW2xlbnNdID0gIXRoaXMuc3RhdGUuYWN0aXZlTGVuc2VzW2xlbnNdO1xuICAgIHRoaXMuYmFja2Ryb3Auc2V0QWN0aXZlTGVuc2VzKHRoaXMuc3RhdGUuYWN0aXZlTGVuc2VzKTtcbiAgICBpZiAodGhpcy5zdGF0ZS5hY3RpdmVMZW5zZXNbbGVuc10pIHtcbiAgICAgIHRoaXMuYmFja2Ryb3AudHJpZ2dlckxlbnNQdWxzZShsZW5zKTtcbiAgICB9XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdsZW5zJywgbGVucyA9PT0gJ3V0aWxpdGFyaWFuJyA/IDEuMCA6IGxlbnMgPT09ICdrYW50aWFuJyA/IDAuOTIgOiAxLjA4KTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUNvbXBhcmUoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc3RhdGUuY29tcGFyZU1vZGUgPSAhdGhpcy5zdGF0ZS5jb21wYXJlTW9kZTtcbiAgICBpZiAodGhpcy5zdGF0ZS5jb21wYXJlTW9kZSkge1xuICAgICAgY29uc3QgZGlsZW1tYSA9IHRoaXMuZ2V0QWN0aXZlRGlsZW1tYSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KGRpbGVtbWEuZnJhbWV3b3JrQWdyZWVtZW50ID09PSAnY2xhc2gnID8gJ2NsYXNoJyA6ICdhZ3JlZScpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NhcmQnKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZS5wbGF5ZXIudW5sb2NrZWRUb29scy5pbmNsdWRlcyh0b29sKSkgcmV0dXJuO1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVRvb2xzW3Rvb2xdID0gIXRoaXMuc3RhdGUuYWN0aXZlVG9vbHNbdG9vbF07XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdjYXJkJywgMS4wOCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVWaXJ0dWVUcmFpdCh0cmFpdDogVmlydHVlVHJhaXRJZCk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5zdGF0ZS5wbGF5ZXIuY2hvc2VuVmlydHVlcztcbiAgICBjb25zdCBpZHggPSBsaXN0LmluZGV4T2YodHJhaXQpO1xuICAgIGlmIChpZHggPj0gMCkge1xuICAgICAgbGlzdC5zcGxpY2UoaWR4LCAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKGxpc3QubGVuZ3RoID49IDIpIHtcbiAgICAgICAgbGlzdC5zaGlmdCgpO1xuICAgICAgfVxuICAgICAgbGlzdC5wdXNoKHRyYWl0KTtcbiAgICB9XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdsZW5zJywgMS4xMik7XG4gICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RPcHRpb24ob3B0aW9uSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkT3B0aW9uSWQgPSBvcHRpb25JZDtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ2NhcmQnKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHJhdGlmeVNlbGVjdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBkaWxlbW1hID0gdGhpcy5nZXRBY3RpdmVEaWxlbW1hKCk7XG4gICAgY29uc3Qgb3B0ID0gZGlsZW1tYS5vcHRpb25zLmZpbmQoKG8pID0+IG8uaWQgPT09IHRoaXMuc3RhdGUuc2VsZWN0ZWRPcHRpb25JZCk7XG4gICAgaWYgKCFvcHQpIHJldHVybjtcbiAgICBpZiAoZGlsZW1tYS50dXRvcmlhbFN0ZXAgPT09IDMgJiYgdGhpcy5zdGF0ZS5wbGF5ZXIuY2hvc2VuVmlydHVlcy5sZW5ndGggPCAyKSByZXR1cm47XG5cbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdzZWFsJyk7XG4gICAgdGhpcy5iYWNrZHJvcC50cmlnZ2VyU2VhbEJ1cnN0KCk7XG5cbiAgICBjb25zdCBhbGlnbmVkOiBGcmFtZXdvcmtJZFtdID0gW107XG4gICAgY29uc3QgY2xhc2hlZDogRnJhbWV3b3JrSWRbXSA9IFtdO1xuICAgIChbJ3V0aWxpdGFyaWFuJywgJ2thbnRpYW4nLCAndmlydHVlJ10gYXMgRnJhbWV3b3JrSWRbXSkuZm9yRWFjaCgoZncpID0+IHtcbiAgICAgIGlmIChvcHRbZnddLnZlcmRpY3QgPT09ICdmYXZvcmVkJykge1xuICAgICAgICBhbGlnbmVkLnB1c2goZncpO1xuICAgICAgICB0aGlzLnN0YXRlLnBsYXllci5hbGlnbm1lbnRbZnddICs9IDE7XG4gICAgICB9IGVsc2UgaWYgKG9wdFtmd10udmVyZGljdCA9PT0gJ29wcG9zZWQnKSB7XG4gICAgICAgIGNsYXNoZWQucHVzaChmdyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YXRlLnBsYXllci5wdWJsaWNUcnVzdCA9IE1hdGgubWF4KFxuICAgICAgMCxcbiAgICAgIE1hdGgubWluKDEwMCwgdGhpcy5zdGF0ZS5wbGF5ZXIucHVibGljVHJ1c3QgKyBvcHQudHJ1c3REZWx0YSlcbiAgICApO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgPSB0aGlzLnN0YXRlLnBsYXllci5wdWJsaWNUcnVzdDtcblxuICAgIGNvbnN0IHJlY29yZDogRGVjaXNpb25SZWNvcmQgPSB7XG4gICAgICBkaWxlbW1hSWQ6IGRpbGVtbWEuaWQsXG4gICAgICBkaWxlbW1hVGl0bGU6IGRpbGVtbWEudGl0bGUsXG4gICAgICBjYXRlZ29yeTogZGlsZW1tYS5jYXRlZ29yeSxcbiAgICAgIG9wdGlvbklkOiBvcHQuaWQsXG4gICAgICBvcHRpb25UaXRsZTogb3B0LnNob3J0VGl0bGUsXG4gICAgICB0cnVzdERlbHRhOiBvcHQudHJ1c3REZWx0YSxcbiAgICAgIGFsaWduZWRGcmFtZXdvcmtzOiBhbGlnbmVkLFxuICAgICAgY2xhc2hlZEZyYW1ld29ya3M6IGNsYXNoZWQsXG4gICAgICBhZ3JlZW1lbnRUeXBlOiBkaWxlbW1hLmZyYW1ld29ya0FncmVlbWVudCxcbiAgICB9O1xuXG4gICAgdGhpcy5zdGF0ZS5oaXN0b3J5LnB1c2gocmVjb3JkKTtcbiAgICB0aGlzLnN0YXRlLmRlYnJpZWZSZWNvcmQgPSByZWNvcmQ7XG4gICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0RGlsZW1tYSgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdjYXJkJyk7XG4gICAgdGhpcy5zdGF0ZS5kZWJyaWVmUmVjb3JkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkT3B0aW9uSWQgPSBudWxsO1xuICAgIHRoaXMuc3RhdGUuY29tcGFyZU1vZGUgPSBmYWxzZTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwIDwgMykge1xuICAgICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9ICh0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCArIDEpIGFzIDEgfCAyIHwgMztcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5hY3RpdmVMZW5zZXMgPSB7IHV0aWxpdGFyaWFuOiB0cnVlLCBrYW50aWFuOiB0cnVlLCB2aXJ0dWU6IGZhbHNlIH07XG4gICAgICAgICAgdGhpcy5iYWNrZHJvcC50cmlnZ2VyTGVuc1B1bHNlKCdrYW50aWFuJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDMpIHtcbiAgICAgICAgICB0aGlzLnN0YXRlLmFjdGl2ZUxlbnNlcyA9IHsgdXRpbGl0YXJpYW46IGZhbHNlLCBrYW50aWFuOiBmYWxzZSwgdmlydHVlOiB0cnVlIH07XG4gICAgICAgICAgdGhpcy5iYWNrZHJvcC50cmlnZ2VyTGVuc1B1bHNlKCd2aXJ0dWUnKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmJhY2tkcm9wLnNldEFjdGl2ZUxlbnNlcyh0aGlzLnN0YXRlLmFjdGl2ZUxlbnNlcyk7XG4gICAgICAgIHRoaXMudHJpZ2dlck5ld0NvbmNlcHRzRm9yKFRVVE9SSUFMX0RJTEVNTUFTW3RoaXMuc3RhdGUudHV0b3JpYWxTdGVwIC0gMV0pO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIFR1dG9yaWFsIGZpbmlzaGVkIC0+IGVudGVyIG1haW4gY2FzZXMgJiB1bmxvY2sgSW1wYWN0IEF1ZGl0XG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3RhdGUuY3VycmVudERpbGVtbWFJbmRleCA9IDA7XG4gICAgICB0aGlzLnN0YXRlLmxpdmVzID0gTUFJTl9ESUxFTU1BUy5sZW5ndGg7XG4gICAgICB0aGlzLnBlcnNpc3QoKTtcbiAgICAgIHRoaXMuc3RhcnRNYWluQ2FzZXMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBNYWluIGNhc2VzIHByb2dyZXNzaW9uXG4gICAgY29uc3QgY29tcGxldGVkTWFpbkNvdW50ID0gdGhpcy5zdGF0ZS5jdXJyZW50RGlsZW1tYUluZGV4ICsgMTtcbiAgICBpZiAoY29tcGxldGVkTWFpbkNvdW50ID49IE1BSU5fRElMRU1NQVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnN0YXRlLmxpdmVzID0gMDtcbiAgICAgIHRoaXMubGVkZ2VyLnNlc3Npb25zQ29tcGxldGVkICs9IDE7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2FncmVlJyk7XG4gICAgICB0aGlzLnBlcnNpc3QoKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5jdXJyZW50RGlsZW1tYUluZGV4ID0gY29tcGxldGVkTWFpbkNvdW50O1xuICAgIHRoaXMuc3RhdGUubGl2ZXMgPSBNQUlOX0RJTEVNTUFTLmxlbmd0aCAtIGNvbXBsZXRlZE1haW5Db3VudDtcblxuICAgIC8vIENoZWNrIGlmIGEgbmV3IHJlYWxpc3RpYyBQb2xpY3kgVG9vbCB1bmxvY2tzXG4gICAgY29uc3QgbmV3bHlVbmxvY2tlZCA9IFBPTElDWV9UT09MUy5maW5kKFxuICAgICAgKHQpID0+XG4gICAgICAgIHQudW5sb2NrQWZ0ZXJDb21wbGV0ZWQgPT09IGNvbXBsZXRlZE1haW5Db3VudCAmJlxuICAgICAgICAhdGhpcy5zdGF0ZS5wbGF5ZXIudW5sb2NrZWRUb29scy5pbmNsdWRlcyh0LmlkKVxuICAgICk7XG4gICAgaWYgKG5ld2x5VW5sb2NrZWQpIHtcbiAgICAgIHRoaXMuc3RhdGUucGxheWVyLnVubG9ja2VkVG9vbHMucHVzaChuZXdseVVubG9ja2VkLmlkKTtcbiAgICAgIHRoaXMuc3RhdGUuYWN0aXZlVG9vbHNbbmV3bHlVbmxvY2tlZC5pZF0gPSB0cnVlO1xuICAgICAgdGhpcy5zdGF0ZS5wb3B1cCA9IHsga2luZDogJ3Rvb2xfdW5sb2NrJywgdG9vbElkOiBuZXdseVVubG9ja2VkLmlkIH07XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3VubG9jaycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRyaWdnZXJOZXdDb25jZXB0c0ZvcihNQUlOX0RJTEVNTUFTW3RoaXMuc3RhdGUuY3VycmVudERpbGVtbWFJbmRleF0pO1xuICAgIH1cblxuICAgIHRoaXMucGVyc2lzdCgpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgb3Blbkdsb3NzYXJ5KHRlcm1JZD86IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ2NoaW1lJyk7XG4gICAgdGhpcy5zdGF0ZS5wb3B1cCA9IHsga2luZDogJ2dsb3NzYXJ5JywgaGlnaGxpZ2h0VGVybUlkOiB0ZXJtSWQgfTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIG9wZW5MZWRnZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheSgnY2FyZCcpO1xuICAgIHRoaXMuc3RhdGUucG9wdXAgPSB7IGtpbmQ6ICdsZWRnZXInIH07XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzUG9wdXAoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheSgnY2FyZCcsIDAuOTYpO1xuICAgIGNvbnN0IHdhc1Rvb2xVbmxvY2sgPSB0aGlzLnN0YXRlLnBvcHVwPy5raW5kID09PSAndG9vbF91bmxvY2snO1xuICAgIHRoaXMuc3RhdGUucG9wdXAgPSBudWxsO1xuICAgIGlmICh3YXNUb29sVW5sb2NrICYmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUuc2NyZWVuID09PSAndHV0b3JpYWwnKSkge1xuICAgICAgdGhpcy50cmlnZ2VyTmV3Q29uY2VwdHNGb3IodGhpcy5nZXRBY3RpdmVEaWxlbW1hKCkpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5tdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydEFsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdjYXJkJyk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIucHVibGljVHJ1c3QgPSA2NTtcbiAgICB0aGlzLnN0YXRlLnNjb3JlID0gNjU7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuYWxpZ25tZW50ID0geyB1dGlsaXRhcmlhbjogMCwga2FudGlhbjogMCwgdmlydHVlOiAwIH07XG4gICAgdGhpcy5zdGF0ZS5jdXJyZW50RGlsZW1tYUluZGV4ID0gMDtcbiAgICB0aGlzLnN0YXRlLmxpdmVzID0gTUFJTl9ESUxFTU1BUy5sZW5ndGg7XG4gICAgdGhpcy5zdGF0ZS5oaXN0b3J5ID0gW107XG4gICAgdGhpcy5zdGF0ZS5kZWJyaWVmUmVjb3JkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkT3B0aW9uSWQgPSBudWxsO1xuICAgIHRoaXMuc3RhdGUucG9wdXAgPSBudWxsO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGVyc2lzdCgpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9ICh0czogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAodHMgLSB0aGlzLmxhc3RUcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0VHMgPSB0cztcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLmJhY2tkcm9wLnVwZGF0ZShkdCk7XG4gICAgICB0aGlzLmJhY2tkcm9wLnJlbmRlcigpO1xuICAgIH1cbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5zdGF0ZSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuYmFja2Ryb3AudXBkYXRlKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmJhY2tkcm9wLnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzdGFydFR1dG9yaWFsOiAoKSA9PiB0aGlzLnN0YXJ0VHV0b3JpYWwoKSxcbiAgICAgIHN0YXJ0TWFpbkNhc2VzOiAoKSA9PiB0aGlzLnN0YXJ0TWFpbkNhc2VzKCksXG4gICAgICB0b2dnbGVMZW5zOiAobDogRnJhbWV3b3JrSWQpID0+IHRoaXMudG9nZ2xlTGVucyhsKSxcbiAgICAgIHNlbGVjdE9wdGlvbjogKGlkOiBzdHJpbmcpID0+IHRoaXMuc2VsZWN0T3B0aW9uKGlkKSxcbiAgICAgIHJhdGlmeVNlbGVjdGlvbjogKCkgPT4gdGhpcy5yYXRpZnlTZWxlY3Rpb24oKSxcbiAgICAgIGRpc21pc3NQb3B1cDogKCkgPT4gdGhpcy5kaXNtaXNzUG9wdXAoKSxcbiAgICAgIG5leHREaWxlbW1hOiAoKSA9PiB0aGlzLm5leHREaWxlbW1hKCksXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMuYmFja2Ryb3AuZGlzcG9zZSgpO1xuICAgIHRoaXMuc291bmQuZGlzcG9zZSgpO1xuICB9XG59XG5cbm5ldyBEdXR5QW5kT3V0Y29tZUdhbWUoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FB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
