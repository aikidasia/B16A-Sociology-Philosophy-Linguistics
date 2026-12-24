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

  // src/audioManager.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_studio.mp3",
    click: "assets/audio/sfx_click.wav",
    flip: "assets/audio/sfx_card_flip.wav",
    snap: "assets/audio/sfx_slot_snap.wav",
    consult: "assets/audio/sfx_consult.wav",
    concept: "assets/audio/sfx_concept.wav",
    grumble: "assets/audio/sfx_grumble.wav",
    greenlight: "assets/audio/sfx_greenlight.wav",
    applause: "assets/audio/sfx_applause.wav",
    tick: "assets/audio/sfx_tick.wav"
  };
  var StudioAudio = class {
    audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: "beyond_the_trope_muted",
      defaultSfxMinGapMs: 40
    });
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    async unlockAndStart() {
      this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(TRACKS).then(() => {
          this.loaded = true;
        }).catch(() => {
        });
      }
      await this.loadingPromise;
      if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.75,
        jitter: opts?.jitter ?? 0.03
      });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/canvasBackdrop.ts
  var StudioCanvasBackdrop = class {
    canvas;
    ctx;
    bgImg;
    bgLoaded = false;
    width = 1280;
    height = 720;
    time = 0;
    motes = [];
    confetti = [];
    onResizeBound;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/bg_studio.png";
      this.initMotes();
      this.onResizeBound = () => this.resize();
      window.addEventListener("resize", this.onResizeBound);
      this.resize();
    }
    initMotes() {
      this.motes = [];
      for (let i = 0; i < 36; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.012,
          vy: -8e-3 - Math.random() * 0.012,
          r: 1.5 + Math.random() * 3,
          alpha: 0.2 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    triggerConfetti() {
      const colors = ["#f5b82e", "#2ea89c", "#e65f5c", "#5c7cfa", "#f7f1e1", "#88c94b"];
      for (let i = 0; i < 90; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
        const speed = 260 + Math.random() * 380;
        this.confetti.push({
          x: this.width * (0.25 + Math.random() * 0.5),
          y: this.height * 0.55,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          w: 7 + Math.random() * 7,
          h: 4 + Math.random() * 5,
          color: colors[i % colors.length],
          life: 2.2 + Math.random() * 1.4
        });
      }
    }
    step(dt) {
      const clamped = Math.min(dt, 0.1);
      this.time += clamped;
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
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.x += c.vx * clamped;
        c.y += c.vy * clamped;
        c.vy += 420 * clamped;
        c.vx *= 0.99;
        c.rot += c.vrot * clamped;
        c.life -= clamped;
        if (c.life <= 0) {
          this.confetti.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
      baseGrad.addColorStop(0, "#3e291d");
      baseGrad.addColorStop(1, "#261811");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
        const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewRatio = w / h;
        let drawW = w;
        let drawH = h;
        let offsetX = 0;
        let offsetY = 0;
        if (viewRatio > imgRatio) {
          drawW = w;
          drawH = w / imgRatio;
          offsetY = (h - drawH) * 0.45;
        } else {
          drawH = h;
          drawW = h * imgRatio;
          offsetX = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImg, offsetX, offsetY, drawW, drawH);
      }
      const beamShift = Math.sin(this.time * 0.35) * w * 0.04;
      const beamGrad = ctx.createRadialGradient(
        w * 0.78 + beamShift,
        h * 0.18,
        20,
        w * 0.65 + beamShift,
        h * 0.45,
        Math.max(w, h) * 0.72
      );
      beamGrad.addColorStop(0, "rgba(255, 232, 168, 0.22)");
      beamGrad.addColorStop(0.5, "rgba(255, 200, 120, 0.07)");
      beamGrad.addColorStop(1, "rgba(30, 18, 12, 0.36)");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, w, h);
      for (const m of this.motes) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.time * 1.8 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 240, 195, ${(m.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }
      for (const c of this.confetti) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.restore();
      }
    }
    destroy() {
      window.removeEventListener("resize", this.onResizeBound);
    }
  };

  // src/data/glossary.ts
  var GLOSSARY = {
    trope: {
      id: "trope",
      term: "Trope",
      shortTag: "Story Pattern",
      plainDefinition: 'A familiar storytelling pattern or character shortcut that shows up again and again in movies, TV, and books (like "the fearless hero who never asks for help").',
      whyItMatters: "Tropes are not automatically bad\u2014they help audiences recognize a genre fast. They become a problem when writers rely on them lazily instead of creating real, believable people.",
      realWorldExample: "Think of every sci-fi movie where one scientist only appears for two minutes to explain a space engine and then disappears from the story."
    },
    stereotype: {
      id: "stereotype",
      term: "Stereotype",
      shortTag: "Unfair Label",
      plainDefinition: "An oversimplified, unfair idea about an entire group of people based on their background, gender, age, or job\u2014treating everyone in that group as if they are the same.",
      whyItMatters: "When media repeats the same narrow stereotypes, viewers can start believing those labels in real life\u2014affecting who kids imagine they can become.",
      realWorldExample: "Always portraying older characters as forgetful comic relief instead of skilled mentors or problem-solvers."
    },
    gatekeeping: {
      id: "gatekeeping",
      term: "Gatekeeping",
      shortTag: "Who Decides",
      plainDefinition: "When a small group of decision-makers controls which stories get funded, who gets hired in the writers' room, and whose perspectives are left out.",
      whyItMatters: "Bringing diverse writers and consultants into the room opens the gate to fresh, specific details that a single viewpoint might miss.",
      realWorldExample: 'A studio executive insisting "we only make movies the old way" until a producer brings in new co-writers and test-audience proof.'
    },
    agency: {
      id: "agency",
      term: "Character Agency",
      shortTag: "Real Choices",
      plainDefinition: "When a character has their own goals and makes meaningful decisions that actually change what happens in the plot.",
      whyItMatters: "Characters with agency feel alive and memorable. Without agency, a character is just a prop waiting for someone else to move the story forward.",
      realWorldExample: "Instead of only cheering from the sidelines, a student journalist uncovers a key clue and chooses to broadcast the truth."
    },
    tokenism: {
      id: "tokenism",
      term: "Tokenism",
      shortTag: "Surface Inclusion",
      plainDefinition: 'Adding a character from an underrepresented group just to "check a box" on a poster, without giving them real motivations, flaws, or story impact.',
      whyItMatters: "Audiences can immediately tell when a character feels tacked on. True representation means giving every cast member genuine depth and purpose.",
      realWorldExample: "Putting a brilliant doctor on the movie poster, but cutting all of her personal stakes and decisions from the script."
    },
    focusGroup: {
      id: "focusGroup",
      term: "Focus Group",
      shortTag: "Test Audience",
      plainDefinition: "A diverse group of everyday viewers who watch an early version of a film or pitch and give honest feedback on what felt exciting, authentic, or boring.",
      whyItMatters: "In real studios, producers use focus-group data to prove to cautious executives that fresh, authentic stories attract bigger, happier global audiences.",
      realWorldExample: "Test screenings showing that audiences connect most with flawed, relatable characters who grow over time."
    }
  };
  var CONSULTANTS = [
    {
      id: "cultural",
      name: "Elena Morales",
      role: "Cultural & Regional Consultant",
      cost: 2,
      specialty: "Unlocks authentic cultural, family, and heritage details that break flat regional clich\xE9s.",
      icon: "\u{1F30D}",
      resonanceBonus: 7,
      glossaryId: "gatekeeping"
    },
    {
      id: "lived",
      name: "Devon Brooks",
      role: "Lived-Experience Co-Writer",
      cost: 2,
      specialty: "Unlocks nuanced flaws, emotional growth, and genuine character agency.",
      icon: "\u270D\uFE0F",
      resonanceBonus: 7,
      glossaryId: "agency"
    },
    {
      id: "youth",
      name: "Samira Patel",
      role: "Youth & Peer Advisor",
      cost: 2,
      specialty: "Spotlights relatable teen & community dynamics beyond one-note school cliques.",
      icon: "\u{1F399}\uFE0F",
      resonanceBonus: 6,
      glossaryId: "tokenism"
    },
    {
      id: "age",
      name: "Prof. Hector Lin",
      role: "Accessibility & Generations Advisor",
      cost: 2,
      specialty: "Challenges age and ability stereotypes with sharp, multi-generational expertise.",
      icon: "\u{1F9ED}",
      resonanceBonus: 6,
      glossaryId: "stereotype"
    }
  ];

  // src/data/projects.ts
  var PROJECTS = [
    {
      id: "starlight-drift",
      episodeLabel: "Project 1 of 3 \u2022 Sci-Fi Adventure",
      title: "Starlight Drift",
      genre: "Sci-Fi Adventure",
      studio: "Sunbeam Pictures",
      logline: "A deep-space survey crew discovers a living nebula\u2014but the first draft leans on tired space-movie clich\xE9s.",
      budget: 4,
      passThreshold: 76,
      execObjection: "Hold on, producer! Audiences know what they want in a space flick: a fearless lone-wolf captain, a goofy sidekick, and a science whiz who just reads radar screens. Why mess with a safe formula?",
      execWinLine: "Whoa\u2014look at those focus-group numbers! Families and critics BOTH loved the crew working together. You proved me wrong\u2014let's GREENLIGHT Starlight Drift!",
      execRejectLine: "Hmm, the test audience still spotted some flat cardboard tropes. Head back to the storyboard, hire a writers' room consultant, and deepen those character arcs!",
      characters: [
        {
          id: "rayna",
          name: "Capt. Rayna Solis",
          role: "Starship Navigator & Captain",
          portrait: "assets/portraits/rayna.png",
          accentColor: "#1f8a8c",
          flatSummary: "Draft 1: Never feels doubt, ignores her crew, and solves every crisis single-handedly with stoic one-liners.",
          flatTropeName: "The Stoic Invincible Hero",
          auditPrompt: "Which flat trope is making Capt. Rayna feel unbelievable in Draft 1?",
          auditChoices: [
            {
              id: "invincible",
              label: "Stoic Invincible Hero (no doubts, solves everything alone)",
              isCorrect: true,
              feedback: "Spot on! Heroes with zero vulnerability or teamwork feel like cardboard cutouts instead of real leaders."
            },
            {
              id: "villain",
              label: "Secret Villain Twist (betrays the ship in Act 2)",
              isCorrect: false,
              feedback: "Not quite\u2014check Draft 1 again. She isn't a villain; she's written as unrealistically flawless and isolated."
            },
            {
              id: "comic",
              label: "Clumsy Comic Relief (trips over buttons for laughs)",
              isCorrect: false,
              feedback: "Close look! That's a different trope. Rayna's issue is acting overly stoic and never relying on her crew."
            }
          ],
          traits: {
            motivation: [
              {
                id: "rayna-m-cliche",
                slot: "motivation",
                title: "Win Solo Glory",
                description: "Chases medals alone just to prove she is the toughest pilot in space.",
                isCliche: true,
                depthPoints: 10,
                criticalBonus: 4,
                audienceBonus: 5,
                focusQuote: "Rayna felt a little generic\u2014like every other action captain."
              },
              {
                id: "rayna-m-auth",
                slot: "motivation",
                title: "Bring Every Crew Member Home",
                description: "Charts safer routes so exploration never costs her team their curiosity or safety.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 14,
                audienceBonus: 14,
                focusQuote: "I immediately rooted for Capt. Rayna because she genuinely cares about her crew!"
              }
            ],
            flawGrowth: [
              {
                id: "rayna-f-cliche",
                slot: "flawGrowth",
                title: "Zero Flaws Whatsoever",
                description: "Never makes a mistake and lectures everyone else when things go wrong.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Without any real struggle, Rayna's scenes had no tension."
              },
              {
                id: "rayna-f-auth",
                slot: "flawGrowth",
                title: "Over-Controls After Past Scare",
                description: "Struggles to delegate after an old mission went sideways, then learns to trust her crew's judgment.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 13,
                requiresConsultant: "lived",
                focusQuote: "Watching Rayna learn to trust her team was the emotional heart of the movie!"
              }
            ],
            authenticDetail: [
              {
                id: "rayna-d-cliche",
                slot: "authenticDetail",
                title: "Generic Space Slang",
                description: "Repeats stiff sci-fi catchphrases with no personal history.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 4,
                audienceBonus: 4,
                focusQuote: "Her dialogue sounded copied from an old sci-fi manual."
              },
              {
                id: "rayna-d-auth",
                slot: "authenticDetail",
                title: "Grandmother's Star-Chart Compass",
                description: "Keeps her abuela's coastal navigation notebook beside the holographic helm.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 13,
                audienceBonus: 15,
                requiresConsultant: "cultural",
                focusQuote: "That detail with her abuela's navigation notebook made her feel so real!"
              }
            ]
          }
        },
        {
          id: "toby",
          name: 'Toby "Sparks" Park',
          role: "Chief Aerospace Engineer",
          portrait: "assets/portraits/toby.png",
          accentColor: "#e09124",
          flatSummary: "Draft 1: Exists only to trip over cables, panic during danger, and crack goofy jokes while the captain does the real work.",
          flatTropeName: "The Bumbling Comic Sidekick",
          auditPrompt: "What flat clich\xE9 is limiting Toby in Draft 1?",
          auditChoices: [
            {
              id: "sidekick",
              label: "Bumbling Comic Sidekick (only jokes & mistakes, no real skill)",
              isCorrect: true,
              feedback: "Exactly! Humor is great, but reducing a character to a punchline strips away their competence and agency."
            },
            {
              id: "mentor",
              label: "Cryptic Ancient Mentor (speaks only in riddles)",
              isCorrect: false,
              feedback: "Not quite\u2014Toby is written as the clumsy laugh-track rather than a mysterious sage."
            },
            {
              id: "tycoon",
              label: "Greedy Corporate Rival (sabotages the launch)",
              isCorrect: false,
              feedback: "Look closely at Draft 1: Toby is on the crew, just reduced to goofy slapstick."
            }
          ],
          traits: {
            motivation: [
              {
                id: "toby-m-cliche",
                slot: "motivation",
                title: "Tag Along for Snacks",
                description: "Has no real goal except complaining about space rations.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 5,
                focusQuote: "Toby's snack jokes got old after five minutes."
              },
              {
                id: "toby-m-auth",
                slot: "motivation",
                title: "Build Clean Ion-Shield Tech",
                description: "Designs a zero-waste shield so ships can study nebulae without harming space ecosystems.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 14,
                audienceBonus: 14,
                focusQuote: "Toby inventing the eco-friendly shield gave him real agency in the climax!"
              }
            ],
            flawGrowth: [
              {
                id: "toby-f-cliche",
                slot: "flawGrowth",
                title: "Always Clumsy for Laughs",
                description: "Drops tools every scene and never grows more confident.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "It felt unfair that Toby was always the butt of every joke."
              },
              {
                id: "toby-f-auth",
                slot: "flawGrowth",
                title: "Uses Humor to Hide Impostor Nerves",
                description: "Cracks jokes to calm the crew when he doubts his own ideas\u2014until he speaks up to save the ship.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                requiresConsultant: "lived",
                focusQuote: "Toby being both genuinely funny AND a brilliant engineer was awesome!"
              }
            ],
            authenticDetail: [
              {
                id: "toby-d-cliche",
                slot: "authenticDetail",
                title: "Generic Tech Babble",
                description: 'Just says "reversing polarity!" without personality.',
                isCliche: true,
                depthPoints: 10,
                criticalBonus: 4,
                audienceBonus: 4,
                focusQuote: "His engineering lines felt copy-pasted."
              },
              {
                id: "toby-d-auth",
                slot: "authenticDetail",
                title: "Busan Shipyard Tinkering Roots",
                description: "Learned creative problem-solving fixing fishing-boat motors with his uncle in Busan.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 13,
                audienceBonus: 14,
                requiresConsultant: "cultural",
                focusQuote: "The backstory about fixing boat motors gave Toby real warmth and originality."
              }
            ]
          }
        },
        {
          id: "amara",
          name: "Dr. Amara Okafor",
          role: "Lead Astrobiologist",
          portrait: "assets/portraits/amara.png",
          accentColor: "#7b4ca0",
          flatSummary: "Draft 1: Appears briefly on the bridge to explain alien science in two lines, then vanishes while others make every big choice.",
          flatTropeName: "Exposition-Only Token Expert",
          glossaryOnOpen: "tokenism",
          auditPrompt: "Which representation issue is holding Dr. Amara back in Draft 1?",
          auditChoices: [
            {
              id: "exposition",
              label: "Exposition-Only Token Expert (explains facts, zero story choices)",
              isCorrect: true,
              feedback: "Great catch! Giving a character an impressive title without real story agency is a classic example of tokenism."
            },
            {
              id: "bully",
              label: "High School Mean Rival (starts hallway rumors)",
              isCorrect: false,
              feedback: "Wrong genre! Check how Draft 1 sidelines Amara after she delivers science facts."
            },
            {
              id: "retired",
              label: "Grumpy Retired Officer (refuses modern tools)",
              isCorrect: false,
              feedback: "Not quite\u2014Amara is sidelined into just delivering exposition instead of driving the plot."
            }
          ],
          traits: {
            motivation: [
              {
                id: "amara-m-cliche",
                slot: "motivation",
                title: "Read Scanner Outputs",
                description: "Stands near a console repeating warning percentages.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Dr. Amara deserved way more to do than reading computer screens."
              },
              {
                id: "amara-m-auth",
                slot: "motivation",
                title: "Protect the Living Nebula",
                description: "Challenges the crew's risky shortcut to prove the nebula is a living ecosystem worth preserving.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                focusQuote: "Dr. Amara standing up for the alien ecosystem made the plot twice as exciting!"
              }
            ],
            flawGrowth: [
              {
                id: "amara-f-cliche",
                slot: "flawGrowth",
                title: "Cold Robotic Genius",
                description: "Shows zero emotion and talks like an encyclopedia.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "She felt like a walking textbook instead of a person."
              },
              {
                id: "amara-f-auth",
                slot: "flawGrowth",
                title: "Impatient with Bureaucracy",
                description: "Sometimes rushes ahead to protect samples, then learns how clear storytelling wins allies.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 14,
                audienceBonus: 14,
                requiresConsultant: "lived",
                focusQuote: "Seeing a passionate scientist who also has to win people over felt super authentic."
              }
            ],
            authenticDetail: [
              {
                id: "amara-d-cliche",
                slot: "authenticDetail",
                title: "Plain White Lab Coat",
                description: "No personal hobbies, sketches, or voice outside work.",
                isCliche: true,
                depthPoints: 10,
                criticalBonus: 4,
                audienceBonus: 4,
                focusQuote: "We barely learned anything personal about Dr. Amara."
              },
              {
                id: "amara-d-auth",
                slot: "authenticDetail",
                title: "Field-Sketch Botanical Journal",
                description: "Hand-paints alien spores alongside medicinal plants from her Lagos childhood garden.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 14,
                audienceBonus: 14,
                requiresConsultant: "cultural",
                focusQuote: "Kids in our focus group LOVED her hand-painted space botany journal!"
              }
            ]
          }
        }
      ]
    },
    {
      id: "bellflower-high",
      episodeLabel: "Project 2 of 3 \u2022 High School Drama",
      title: "Bellflower High",
      genre: "Coming-of-Age Drama",
      studio: "Sunbeam Pictures",
      logline: "When the district threatens to close the school arts wing, three students from different cliques must team up\u2014if the script stops boxing them into teen stereotypes.",
      budget: 4,
      passThreshold: 78,
      execObjection: "Listen kid, teen movies are simple! Give me a mean cheerleader, a brooding rebel dropout, and a shy glasses-wearing nerd. Every teen movie since the 1980s does it!",
      execWinLine: "Unbelievable! Teen focus groups gave this a standing ovation because the characters felt like actual students! GREENLIGHT Bellflower High!",
      execRejectLine: "Students in the test screening rolled their eyes at the school-clique clich\xE9s. Rework the storyboard with a Youth Advisor or Co-Writer!",
      characters: [
        {
          id: "chloe",
          name: "Chloe Vance",
          role: "Varsity Cheer Captain",
          portrait: "assets/portraits/chloe.png",
          accentColor: "#d95757",
          flatSummary: "Draft 1: Shallow queen-bee who gossips in the hallway and cares only about prom crowns.",
          flatTropeName: "The Shallow Mean Cheerleader",
          auditPrompt: "Which tired teen-movie stereotype traps Chloe in Draft 1?",
          auditChoices: [
            {
              id: "mean-girl",
              label: "Shallow Mean Popular Girl (zero kindness or inner pressure)",
              isCorrect: true,
              feedback: 'Right! Teen media often pits girls against each other with flat "mean popular" labels instead of showing real pressures.'
            },
            {
              id: "hacker",
              label: "Basement Tech Genius (never leaves a dark room)",
              isCorrect: false,
              feedback: 'Look at Draft 1: Chloe is boxed into the "shallow queen-bee" stereotype.'
            },
            {
              id: "detective",
              label: "Hardboiled Lone Detective (works outside the law)",
              isCorrect: false,
              feedback: "That's a mystery clich\xE9\u2014here Chloe is stuck in a high-school popularity stereotype."
            }
          ],
          traits: {
            motivation: [
              {
                id: "chloe-m-cliche",
                slot: "motivation",
                title: "Protect Her Popularity Rank",
                description: "Only cares about staying at the top of the lunchroom hierarchy.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: `We've seen the "obsessed with popularity" cheerleader a hundred times.`
              },
              {
                id: "chloe-m-auth",
                slot: "motivation",
                title: "Keep Her Team & Family Afloat",
                description: "Organizes a community showcase to save the arts wing where her squad practices choreography.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 14,
                audienceBonus: 15,
                focusQuote: "Chloe using her leadership skills to unite the school felt SO refreshing!"
              }
            ],
            flawGrowth: [
              {
                id: "chloe-f-cliche",
                slot: "flawGrowth",
                title: "Stays Petty Until the End",
                description: "Never apologizes or reflects on how she treats classmates.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Chloe felt like a cartoon villain rather than a real teenager."
              },
              {
                id: "chloe-f-auth",
                slot: "flawGrowth",
                title: "Hides Burnout Behind Perfection",
                description: "Acts prickly because she's exhausted juggling practice and family shifts\u2014then learns to ask for help.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                requiresConsultant: "youth",
                focusQuote: "High schoolers in the focus group totally related to Chloe hiding her stress!"
              }
            ],
            authenticDetail: [
              {
                id: "chloe-d-cliche",
                slot: "authenticDetail",
                title: "Obsessed with Mirror Checks",
                description: "Only talks about shoes and gossip.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Her hobbies felt completely one-dimensional."
              },
              {
                id: "chloe-d-auth",
                slot: "authenticDetail",
                title: "5 AM Family Bakery Sourdough",
                description: "Wakes up before dawn to knead dough at her parents' neighborhood bakery and brings warm rolls to rehearsal.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 14,
                audienceBonus: 15,
                requiresConsultant: "lived",
                focusQuote: "The flour smudge and 5 AM bakery detail gave Chloe instant heart!"
              }
            ]
          }
        },
        {
          id: "mateo",
          name: "Mateo Cruz",
          role: "Student Muralist",
          portrait: "assets/portraits/mateo.png",
          accentColor: "#c96a2b",
          flatSummary: 'Draft 1: Wears a leather jacket, skips class, and scowls at teachers just to look "edgy" with no backstory.',
          flatTropeName: "The Angry Rebellious Dropout",
          auditPrompt: "Which harmful stereotype is flattening Mateo in Draft 1?",
          auditChoices: [
            {
              id: "rebel",
              label: "Angry Rebellious Dropout (aggressive with no real dreams or care)",
              isCorrect: true,
              feedback: 'Yes! Labeling creative or working-class teens as "angry troublemakers" ignores their real responsibilities and talent.'
            },
            {
              id: "nerdy",
              label: "Overachieving Class President (obsessed with test scores)",
              isCorrect: false,
              feedback: "Not quite\u2014Draft 1 paints Mateo as an angry slacker rather than an overachiever."
            },
            {
              id: "royalty",
              label: "Spoiled Rich Heir (throws lavish parties)",
              isCorrect: false,
              feedback: 'Check Draft 1 again: Mateo is boxed into the "angry rebellious dropout" clich\xE9.'
            }
          ],
          traits: {
            motivation: [
              {
                id: "mateo-m-cliche",
                slot: "motivation",
                title: "Break Rules Just Because",
                description: "Picks fights with the principal for no clear reason.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Mateo had no real reason to be mad all the time."
              },
              {
                id: "mateo-m-auth",
                slot: "motivation",
                title: "Save the Community Mural Wing",
                description: "Leads a neighborhood mural exhibition to prove the arts wing inspires younger kids like his sister.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                focusQuote: "Mateo fighting for the community art wing made him my favorite character!"
              }
            ],
            flawGrowth: [
              {
                id: "mateo-f-cliche",
                slot: "flawGrowth",
                title: "Refuses All Advice",
                description: "Stays brooding and distant through the entire film.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "He never actually grew or changed by the ending."
              },
              {
                id: "mateo-f-auth",
                slot: "flawGrowth",
                title: "Assumes Adults Won't Listen",
                description: "Expects doors to close on him, then learns to pitch his vision boldly to the school board.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                requiresConsultant: "lived",
                focusQuote: "Seeing Mateo find the courage to speak at the board meeting gave me chills!"
              }
            ],
            authenticDetail: [
              {
                id: "mateo-d-cliche",
                slot: "authenticDetail",
                title: "Generic Moody Glare",
                description: "Just leans against lockers looking tough.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "He felt like a poster pose, not a real teenager."
              },
              {
                id: "mateo-d-auth",
                slot: "authenticDetail",
                title: "Walks Little Sister to Art Club",
                description: "Carries his sister's watercolor box in his backpack and paints neighborhood stories together on weekends.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 14,
                audienceBonus: 15,
                requiresConsultant: "cultural",
                focusQuote: "His bond with his younger sister broke every tough-guy stereotype!"
              }
            ]
          }
        },
        {
          id: "priya",
          name: "Priya Nair",
          role: "Student Podcast Journalist",
          portrait: "assets/portraits/priya.png",
          accentColor: "#3a5bb5",
          flatSummary: `Draft 1: Sits silently in the library doing everyone's homework, too shy to speak until a popular student "gives her a makeover."`,
          flatTropeName: "The Voiceless Bookish Nerd",
          auditPrompt: "Which clich\xE9 is robbing Priya of agency in Draft 1?",
          auditChoices: [
            {
              id: "voiceless-nerd",
              label: "Voiceless Bookish Nerd (quiet homework machine needing a makeover)",
              isCorrect: true,
              feedback: "Spot on! Smart students don't need a makeover to have a voice\u2014they deserve curiosity, boldness, and agency."
            },
            {
              id: "jock",
              label: "Arrogant Star Athlete (ignores classes for trophies)",
              isCorrect: false,
              feedback: "Not quite\u2014Draft 1 portrays Priya as an overly quiet stereotype waiting to be rescued."
            },
            {
              id: "trickster",
              label: "Prankster Class Clown (disrupts every assembly)",
              isCorrect: false,
              feedback: 'Look at Draft 1 again: Priya is silenced into the "timid bookworm" clich\xE9.'
            }
          ],
          traits: {
            motivation: [
              {
                id: "priya-m-cliche",
                slot: "motivation",
                title: "Just Get Straight A's",
                description: "Worries only about memorizing flashcards in the background.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Priya felt like a background extra instead of a co-lead."
              },
              {
                id: "priya-m-auth",
                slot: "motivation",
                title: "Investigate the Missing Arts Budget",
                description: "Launches an investigative school podcast that uncovers where the district's arts funding actually went.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                focusQuote: "Priya's investigative podcast drove the whole mystery\u2014so smart and empowering!"
              }
            ],
            flawGrowth: [
              {
                id: "priya-f-cliche",
                slot: "flawGrowth",
                title: "Magically Confident After Makeover",
                description: "Changes her outfit once and suddenly all problems vanish.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "The makeover clich\xE9 sends a weak message\u2014we wanted real growth."
              },
              {
                id: "priya-f-auth",
                slot: "flawGrowth",
                title: "Over-Edits Before Going Live",
                description: "Hesitates to publish imperfect drafts, then learns that honest journalism matters more than perfection.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 14,
                audienceBonus: 15,
                requiresConsultant: "youth",
                focusQuote: "Students loved seeing Priya overcome stage fright through practice, not a makeover!"
              }
            ],
            authenticDetail: [
              {
                id: "priya-d-cliche",
                slot: "authenticDetail",
                title: "Carries Giant Stack of Textbooks",
                description: "Only visual trait is dropping heavy books in the hall.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 4,
                audienceBonus: 4,
                focusQuote: "Dropping textbooks is such an overused visual gag."
              },
              {
                id: "priya-d-auth",
                slot: "authenticDetail",
                title: "DIY Closet Recording Booth",
                description: "Records crisp interviews draped under colorful quilts at home while interviewing neighborhood elders.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 14,
                audienceBonus: 14,
                requiresConsultant: "cultural",
                focusQuote: "The quilt podcast booth was such a charming, relatable real-world detail!"
              }
            ]
          }
        }
      ]
    },
    {
      id: "midnight-veridia",
      episodeLabel: "Project 3 of 3 \u2022 Global Mystery",
      title: "Midnight Express to Veridia",
      genre: "Mystery Thriller",
      studio: "Sunbeam Pictures",
      logline: "A priceless astrolabe vanishes aboard a cross-continental night train. Redesign the classic whodunit cast so every voice\u2014and generation\u2014matters.",
      budget: 4,
      passThreshold: 80,
      execObjection: "A train mystery needs classic noir tropes! One brooding lone detective, a cryptic foreign informant speaking in riddles, and a clueless old guard for comic relief. Don't overthink it!",
      execWinLine: "Critics are calling this the smartest mystery of the decade! Global audiences are thrilled\u2014GREENLIGHT Midnight Express to Veridia!",
      execRejectLine: "Focus groups spotted exoticized and ageist clich\xE9s in this mystery draft. Bring in our Cultural and Generations Advisors and sharpen the cast!",
      characters: [
        {
          id: "kenji",
          name: "Inspector Kenji Sato",
          role: "Forensic Archive Inspector",
          portrait: "assets/portraits/kenji.png",
          accentColor: "#3f7a5a",
          flatSummary: "Draft 1: Broods alone in the rain, snaps at assistants, and solves everything through impossible solo intuition.",
          flatTropeName: "The Brooding Lone-Wolf Detective",
          auditPrompt: "Which mystery clich\xE9 makes Inspector Kenji feel stale in Draft 1?",
          auditChoices: [
            {
              id: "lone-wolf",
              label: "Brooding Lone-Wolf Detective (refuses teamwork, snaps at everyone)",
              isCorrect: true,
              feedback: "Exactly! Real investigations rely on listening, collaboration, and respecting people who know the setting best."
            },
            {
              id: "sidekick",
              label: "Goofy Comic Sidekick (accidentally drops clues)",
              isCorrect: false,
              feedback: 'Not quite\u2014Kenji is written as an overly grumpy, isolated "lone wolf."'
            },
            {
              id: "cheer",
              label: "Popular Campus Star (only cares about parties)",
              isCorrect: false,
              feedback: "Check Draft 1 again: Kenji is trapped in the brooding lone-detective clich\xE9."
            }
          ],
          traits: {
            motivation: [
              {
                id: "kenji-m-cliche",
                slot: "motivation",
                title: "Prove He's Smarter Than Everyone",
                description: "Treats the theft like a personal ego contest.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Kenji came off arrogant and hard to root for."
              },
              {
                id: "kenji-m-auth",
                slot: "motivation",
                title: "Return Cultural Artifacts to Communities",
                description: "Specializes in museum restitution so stolen heritage returns safely to the people who cherish it.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 15,
                focusQuote: "An inspector focused on returning stolen heritage felt super fresh and meaningful!"
              }
            ],
            flawGrowth: [
              {
                id: "kenji-f-cliche",
                slot: "flawGrowth",
                title: "Emotionless Super-Genius",
                description: "Never misses a beat or admits when he overlooks a clue.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "No suspense when the detective already knows everything."
              },
              {
                id: "kenji-f-auth",
                slot: "flawGrowth",
                title: "Over-Relies on Paperwork Until Listening",
                description: "Initially trusts official manifests too much, then solves the case by truly listening to train staff.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                requiresConsultant: "lived",
                focusQuote: "Watching Kenji team up with the crew instead of acting superior was awesome!"
              }
            ],
            authenticDetail: [
              {
                id: "kenji-d-cliche",
                slot: "authenticDetail",
                title: "Broods in Shadows with Collar Up",
                description: "Only personality trait is staring dramatically out windows.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 4,
                audienceBonus: 4,
                focusQuote: "Standard noir pose with zero human warmth."
              },
              {
                id: "kenji-d-auth",
                slot: "authenticDetail",
                title: "Sketches Floor Plans with Tea Notes",
                description: "Shares thermos green tea with witnesses while sketching detailed, color-coded carriage timelines.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 14,
                audienceBonus: 14,
                requiresConsultant: "cultural",
                focusQuote: "Sharing tea with witnesses made his interview scenes feel warm and clever."
              }
            ]
          }
        },
        {
          id: "nadia",
          name: "Nadia Al-Mansoor",
          role: "Heritage Art Conservator",
          portrait: "assets/portraits/nadia.png",
          accentColor: "#1d7a64",
          flatSummary: 'Draft 1: Lurks in velvet shadows speaking cryptic riddles as a "mysterious exotic informant" with no clear profession.',
          flatTropeName: "Exoticized Cryptic Informant",
          auditPrompt: "Which harmful media trope is reducing Nadia in Draft 1?",
          auditChoices: [
            {
              id: "exotic",
              label: "Exoticized Cryptic Informant (treated as mysterious prop instead of expert)",
              isCorrect: true,
              feedback: 'Spot on! Treating characters from other regions as "mysterious" or "cryptic" turns real professionals into stereotypes.'
            },
            {
              id: "clown",
              label: "Slapstick Class Clown (tells knock-knock jokes)",
              isCorrect: false,
              feedback: "Look at Draft 1: Nadia is written as a shadowy, exoticized riddle-teller rather than a comedian."
            },
            {
              id: "athlete",
              label: "Overcompetitive Coach (yells from sidelines)",
              isCorrect: false,
              feedback: 'Not quite\u2014check how Draft 1 hides her real expertise behind "cryptic mystery."'
            }
          ],
          traits: {
            motivation: [
              {
                id: "nadia-m-cliche",
                slot: "motivation",
                title: "Drop Vague Riddles and Vanish",
                description: "Hands the detective a cryptic note and disappears from Act 2.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Why was Nadia so weirdly secretive instead of just helping solve the theft?"
              },
              {
                id: "nadia-m-auth",
                slot: "motivation",
                title: "Authenticate & Safeguard the Astrolabe",
                description: "Tracks the brass astrolabe her museum restored, using metallurgy expertise to spot the forged decoy.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 15,
                focusQuote: "Nadia spotting the forged brass decoy with science was the coolest twist!"
              }
            ],
            flawGrowth: [
              {
                id: "nadia-f-cliche",
                slot: "flawGrowth",
                title: "Secretive for No Reason",
                description: "Hides facts just to stretch out the movie runtime.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Her secrecy felt forced by the plot rather than motivated."
              },
              {
                id: "nadia-f-auth",
                slot: "flawGrowth",
                title: "Guarded After Past Museum Snub",
                description: "Hesitates to share her findings with outside inspectors until Kenji proves he respects her authority.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 14,
                requiresConsultant: "cultural",
                focusQuote: "Nadia earning full partnership in the investigation felt completely grounded."
              }
            ],
            authenticDetail: [
              {
                id: "nadia-d-cliche",
                slot: "authenticDetail",
                title: "Generic Mysterious Cloak",
                description: "Wears a clich\xE9d shadowy disguise with no professional tools.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: 'The "mysterious stranger" costume felt outdated.'
              },
              {
                id: "nadia-d-auth",
                slot: "authenticDetail",
                title: "Pocket Conservation Kit & Compass",
                description: "Carries precision brass calipers and a bilingual restoration journal from her Amman conservation lab.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 14,
                audienceBonus: 15,
                requiresConsultant: "lived",
                focusQuote: "Global viewers praised the realistic museum-conservation details!"
              }
            ]
          }
        },
        {
          id: "arthur",
          name: 'Arthur "Biff" Miller',
          role: "Retired Railway Historian",
          portrait: "assets/portraits/arthur.png",
          accentColor: "#7c5c3e",
          flatSummary: 'Draft 1: Dismissed as a "clueless, snoozing old guard" who forgets where his keys are while younger characters ignore him.',
          flatTropeName: "Bumbling Senior Comic Foil",
          glossaryOnOpen: "stereotype",
          auditPrompt: "Which age-based stereotype is unfairly flattening Arthur in Draft 1?",
          auditChoices: [
            {
              id: "ageist",
              label: "Bumbling Senior Comic Foil (dismissed as clueless because of age)",
              isCorrect: true,
              feedback: "Well spotted! Age stereotypes hide the real wisdom, sharp memory, and agency older adults bring to stories."
            },
            {
              id: "villain",
              label: "Mastermind Hacker (controls satellites from a watch)",
              isCorrect: false,
              feedback: "Not quite\u2014Draft 1 dismisses Arthur as forgetful comic relief because of his age."
            },
            {
              id: "rebel",
              label: "Rebellious Teen Racer (sneaks onto the roof)",
              isCorrect: false,
              feedback: "Check Draft 1 again: Arthur is stereotyped as a bumbling senior."
            }
          ],
          traits: {
            motivation: [
              {
                id: "arthur-m-cliche",
                slot: "motivation",
                title: "Just Wants a Nap",
                description: "Sleeps through the robbery and wakes up confused.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Making the older character just sleep through the mystery felt lazy."
              },
              {
                id: "arthur-m-auth",
                slot: "motivation",
                title: "Protect the Historic Express Line",
                description: "Documents 40 years of mountain rail routes and refuses to let a thief tarnish the crew's legacy.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 15,
                focusQuote: "Arthur's pride in railway history made him an unforgettable hero!"
              }
            ],
            flawGrowth: [
              {
                id: "arthur-f-cliche",
                slot: "flawGrowth",
                title: "Forgetful Every Scene",
                description: "Loses his glasses and stumbles into luggage for cheap laughs.",
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Ageist jokes aren't funny\u2014they waste a great character."
              },
              {
                id: "arthur-f-auth",
                slot: "flawGrowth",
                title: "Quiet Until Invited to Lead",
                description: "Used to passengers brushing past him, then steps forward boldly to expose the fake timetable alibi.",
                isCliche: false,
                depthPoints: 34,
                criticalBonus: 15,
                audienceBonus: 15,
                requiresConsultant: "age",
                focusQuote: "When Arthur cracked the timetable alibi, the whole focus group cheered!"
              }
            ],
            authenticDetail: [
              {
                id: "arthur-d-cliche",
                slot: "authenticDetail",
                title: "Shakes Cane and Grumbles",
                description: 'Complains vaguely about "kids these days."',
                isCliche: true,
                depthPoints: 8,
                criticalBonus: 3,
                audienceBonus: 4,
                focusQuote: "Grumpy-elder clich\xE9s feel stale and one-note."
              },
              {
                id: "arthur-d-auth",
                slot: "authenticDetail",
                title: "1984 Brass Pocket Watch & Route Log",
                description: "Times mountain tunnel echoes to the second using his grandfather's engraved conductor watch.",
                isCliche: false,
                depthPoints: 32,
                criticalBonus: 15,
                audienceBonus: 14,
                requiresConsultant: "age",
                focusQuote: "Multi-generational audiences LOVED Arthur's tunnel-echo clue!"
              }
            ]
          }
        }
      ]
    }
  ];

  // src/gameEngine.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    bestSpeedrunScore: 0,
    greenlitProjects: [],
    unlockedGlossary: []
  };
  var SAVE_KEY = "beyond_the_trope_save_v1";
  var SPEEDRUN_SECONDS = 120;
  var GameEngine = class {
    screen = "title";
    mode = "story";
    projectIndex = 0;
    currentProject = PROJECTS[0];
    budget = PROJECTS[0].budget;
    hiredConsultants = /* @__PURE__ */ new Set();
    progress = {};
    score = 0;
    lives = 3;
    timerSeconds = 0;
    lastTickSecond = -1;
    paused = false;
    // Interactive tutorial steps (Project 1 in Story Mode):
    // 0 = disabled / done
    // 1 = click Capt. Rayna & flag flat trope
    // 2 = hire a writers'-room consultant
    // 3 = slot 3 authentic arc tiles on Capt. Rayna
    // 4 = audit & upgrade Toby & Dr. Amara, then open Pitch Room
    // 5 = run Focus Group & Greenlight the film!
    tutorialStep = 0;
    // Active modals / UI state
    activeCharacterId = null;
    showWritersRoom = false;
    showPitchModal = false;
    showGlossaryModal = false;
    activeConceptId = null;
    conceptQueue = [];
    lastFocusResult = null;
    projectGreenlit = false;
    auditFeedback = null;
    toastMessage = null;
    toastTimer = 0;
    greenlitThisRun = [];
    saveData = structuredClone(DEFAULT_SAVE);
    listeners = /* @__PURE__ */ new Set();
    unsubscribeAutoSave = null;
    onAudioEvent;
    onGreenlightConfetti;
    async init() {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        this.saveData = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          bestScore: Number.isFinite(raw.bestScore) ? Number(raw.bestScore) : 0,
          bestSpeedrunScore: Number.isFinite(raw.bestSpeedrunScore) ? Number(raw.bestSpeedrunScore) : 0,
          greenlitProjects: Array.isArray(raw.greenlitProjects) ? raw.greenlitProjects.filter((x) => typeof x === "string") : [],
          unlockedGlossary: Array.isArray(raw.unlockedGlossary) ? raw.unlockedGlossary.filter((x) => typeof x === "string") : []
        };
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => this.saveData,
        { intervalMs: 12e3, key: SAVE_KEY }
      );
      this.notify();
    }
    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }
    notify() {
      for (const fn of this.listeners) fn();
    }
    persistSave() {
      saveState(SAVE_KEY, this.saveData).catch(() => {
      });
    }
    unlockConcept(id, showPopup = true) {
      if (!GLOSSARY[id]) return;
      const alreadyUnlocked = this.saveData.unlockedGlossary.includes(id);
      if (!alreadyUnlocked) {
        this.saveData.unlockedGlossary.push(id);
        this.persistSave();
        if (showPopup && this.mode === "story") {
          if (!this.activeConceptId) {
            this.activeConceptId = id;
            this.onAudioEvent?.("concept");
          } else if (this.activeConceptId !== id && !this.conceptQueue.includes(id)) {
            this.conceptQueue.push(id);
          }
        }
      }
    }
    dismissConcept() {
      this.onAudioEvent?.("click");
      if (this.conceptQueue.length > 0) {
        this.activeConceptId = this.conceptQueue.shift() ?? null;
        this.onAudioEvent?.("concept");
      } else {
        this.activeConceptId = null;
      }
      this.notify();
    }
    showToast(msg) {
      this.toastMessage = msg;
      this.toastTimer = 3.2;
      this.notify();
    }
    startStory() {
      this.mode = "story";
      this.screen = "playing";
      this.score = 0;
      this.lives = 3;
      this.greenlitThisRun = [];
      this.loadProject(0);
      this.tutorialStep = 1;
      this.onAudioEvent?.("flip");
      this.notify();
    }
    startSpeedrun() {
      this.mode = "speedrun";
      this.screen = "playing";
      this.score = 0;
      this.lives = 3;
      this.greenlitThisRun = [];
      this.tutorialStep = 0;
      this.timerSeconds = SPEEDRUN_SECONDS;
      this.lastTickSecond = Math.ceil(SPEEDRUN_SECONDS);
      const allChars = PROJECTS.flatMap((p) => p.characters);
      const shuffled = [...allChars].sort(() => Math.random() - 0.5).slice(0, 3);
      const speedProject = {
        id: "speedrun-rush",
        episodeLabel: "Speed-Run Casting Challenge",
        title: "Studio Rush: Festival Cut",
        genre: "Mixed Genre Showcase",
        studio: "Sunbeam Pictures",
        logline: "The film festival deadline is in 2 minutes! Audit all 3 shuffled characters, diversify the writers' room, and win over Rex before time expires!",
        budget: 6,
        passThreshold: 78,
        execObjection: "Clock is ticking, producer! Just stamp the safe clich\xE9s and ship it before the festival deadline!",
        execWinLine: "In under two minutes?! That focus-group score is electric\u2014GREENLIT for the festival!",
        execRejectLine: "Still too clich\xE9 for the festival jury! Quick\u2014swap in authentic traits before the clock hits zero!",
        characters: shuffled
      };
      this.projectIndex = 0;
      this.currentProject = speedProject;
      this.resetProjectState(speedProject);
      this.onAudioEvent?.("flip");
      this.notify();
    }
    loadProject(index) {
      this.projectIndex = index;
      const project = PROJECTS[index] ?? PROJECTS[0];
      this.currentProject = project;
      this.tutorialStep = this.mode === "story" && index === 0 ? 1 : 0;
      this.resetProjectState(project);
    }
    resetProjectState(project) {
      this.budget = project.budget;
      this.hiredConsultants = /* @__PURE__ */ new Set();
      this.progress = {};
      for (const ch of project.characters) {
        this.progress[ch.id] = {
          audited: false,
          selectedTraits: {}
        };
      }
      this.activeCharacterId = null;
      this.showWritersRoom = false;
      this.showPitchModal = false;
      this.showGlossaryModal = false;
      this.lastFocusResult = null;
      this.projectGreenlit = false;
      this.auditFeedback = null;
    }
    returnToTitle() {
      this.screen = "title";
      this.activeCharacterId = null;
      this.showWritersRoom = false;
      this.showPitchModal = false;
      this.showGlossaryModal = false;
      this.activeConceptId = null;
      this.conceptQueue = [];
      this.onAudioEvent?.("click");
      this.notify();
    }
    openCharacter(charId) {
      const ch = this.currentProject.characters.find((c) => c.id === charId);
      if (!ch) return;
      this.activeCharacterId = charId;
      this.showWritersRoom = false;
      this.showPitchModal = false;
      this.auditFeedback = null;
      this.onAudioEvent?.("flip");
      if (ch.glossaryOnOpen) {
        this.unlockConcept(ch.glossaryOnOpen, true);
      }
      this.notify();
    }
    closeCharacter() {
      this.activeCharacterId = null;
      this.auditFeedback = null;
      this.onAudioEvent?.("click");
      this.notify();
    }
    submitTropeAudit(charId, choiceId) {
      const ch = this.currentProject.characters.find((c) => c.id === charId);
      const prog = this.progress[charId];
      if (!ch || !prog) return;
      const choice = ch.auditChoices.find((c) => c.id === choiceId);
      if (!choice) return;
      if (choice.isCorrect) {
        if (!prog.audited) {
          prog.audited = true;
          this.score += 100;
        }
        this.auditFeedback = { text: choice.feedback, ok: true };
        this.onAudioEvent?.("snap");
        this.unlockConcept("trope", true);
        if (this.tutorialStep === 1) {
          this.tutorialStep = 2;
        }
      } else {
        this.auditFeedback = { text: choice.feedback, ok: false };
        this.onAudioEvent?.("grumble");
      }
      this.notify();
    }
    hireConsultant(id) {
      const c = CONSULTANTS.find((item) => item.id === id);
      if (!c) return false;
      if (this.hiredConsultants.has(id)) return true;
      if (this.budget < c.cost) {
        this.onAudioEvent?.("grumble");
        this.showToast("Not enough Studio Budget tokens left for this project!");
        return false;
      }
      this.budget -= c.cost;
      this.hiredConsultants.add(id);
      this.score += 120;
      this.onAudioEvent?.("consult");
      this.showToast(`Hired ${c.name} (${c.role})! New authentic traits unlocked.`);
      if (c.glossaryId) {
        this.unlockConcept(c.glossaryId, true);
      }
      if (this.tutorialStep === 2) {
        this.tutorialStep = 3;
      }
      this.notify();
      return true;
    }
    selectTrait(charId, slot, traitId) {
      const ch = this.currentProject.characters.find((c) => c.id === charId);
      const prog = this.progress[charId];
      if (!ch || !prog) return;
      const option = ch.traits[slot].find((t) => t.id === traitId);
      if (!option) return;
      if (option.requiresConsultant && !this.hiredConsultants.has(option.requiresConsultant)) {
        this.onAudioEvent?.("grumble");
        this.showToast("Hire the matching Writers' Room perspective to unlock this trait!");
        return;
      }
      const prev = prog.selectedTraits[slot];
      prog.selectedTraits[slot] = traitId;
      if (!prev) {
        this.score += option.isCliche ? 20 : 80;
      }
      this.onAudioEvent?.(option.isCliche ? "click" : "snap");
      if (!option.isCliche) {
        this.unlockConcept("agency", true);
      }
      if (this.tutorialStep === 3 && charId === "rayna") {
        const filledCount = Object.keys(prog.selectedTraits).length;
        if (filledCount >= 3) {
          this.tutorialStep = 4;
        }
      } else if (this.tutorialStep === 4 && this.areAllCharactersReady()) {
        this.tutorialStep = 5;
      }
      this.notify();
    }
    getCharacterDepth(charId) {
      const ch = this.currentProject.characters.find((c) => c.id === charId);
      const prog = this.progress[charId];
      if (!ch || !prog) return 0;
      let total = 0;
      const slots = ["motivation", "flawGrowth", "authenticDetail"];
      for (const slot of slots) {
        const tid = prog.selectedTraits[slot];
        if (!tid) continue;
        const opt = ch.traits[slot].find((t) => t.id === tid);
        if (opt) total += opt.depthPoints;
      }
      return Math.min(100, total);
    }
    getCharacterStars(charId) {
      const d = this.getCharacterDepth(charId);
      if (d >= 90) return 3;
      if (d >= 60) return 2;
      if (d >= 30) return 1;
      return 0;
    }
    getSelectedTrait(charId, slot) {
      const ch = this.currentProject.characters.find((c) => c.id === charId);
      const prog = this.progress[charId];
      if (!ch || !prog) return null;
      const tid = prog.selectedTraits[slot];
      if (!tid) return null;
      return ch.traits[slot].find((t) => t.id === tid) ?? null;
    }
    getLineupAuthenticity() {
      const chars = this.currentProject.characters;
      if (chars.length === 0) return 0;
      let sum = 0;
      for (const ch of chars) {
        sum += this.getCharacterDepth(ch.id);
      }
      return Math.round(sum / chars.length);
    }
    areAllCharactersReady() {
      return this.currentProject.characters.every((ch) => {
        const p = this.progress[ch.id];
        return p && p.audited && Boolean(p.selectedTraits.motivation) && Boolean(p.selectedTraits.flawGrowth) && Boolean(p.selectedTraits.authenticDetail);
      });
    }
    openWritersRoom() {
      this.showWritersRoom = true;
      this.activeCharacterId = null;
      this.showPitchModal = false;
      this.onAudioEvent?.("flip");
      this.unlockConcept("gatekeeping", true);
      this.notify();
    }
    closeWritersRoom() {
      this.showWritersRoom = false;
      this.onAudioEvent?.("click");
      this.notify();
    }
    openPitch() {
      this.showPitchModal = true;
      this.activeCharacterId = null;
      this.showWritersRoom = false;
      this.lastFocusResult = null;
      this.onAudioEvent?.("flip");
      this.unlockConcept("focusGroup", true);
      this.notify();
    }
    closePitch() {
      this.showPitchModal = false;
      this.onAudioEvent?.("click");
      this.notify();
    }
    toggleGlossary(open) {
      this.showGlossaryModal = open ?? !this.showGlossaryModal;
      this.onAudioEvent?.("click");
      this.notify();
    }
    runFocusGroup() {
      const chars = this.currentProject.characters;
      let critTotal = 0;
      let audTotal = 0;
      let authCount = 0;
      let clicheCount = 0;
      const quotes = [];
      const segments = ["Film Critics", "Youth & Families", "Global Audience"];
      chars.forEach((ch, idx) => {
        const prog = this.progress[ch.id];
        const slots = ["motivation", "flawGrowth", "authenticDetail"];
        let pickedQuote = null;
        for (const slot of slots) {
          const tid = prog?.selectedTraits[slot];
          const opt = ch.traits[slot].find((t) => t.id === tid);
          if (opt) {
            critTotal += opt.criticalBonus;
            audTotal += opt.audienceBonus;
            if (opt.isCliche) {
              clicheCount++;
              if (!pickedQuote) pickedQuote = { text: opt.focusQuote, positive: false };
            } else {
              authCount++;
              pickedQuote = { text: opt.focusQuote, positive: true };
            }
          }
        }
        if (pickedQuote) {
          quotes.push({
            segment: segments[idx % segments.length],
            quote: pickedQuote.text,
            positive: pickedQuote.positive
          });
        } else {
          quotes.push({
            segment: segments[idx % segments.length],
            quote: `${ch.name} still feels unfinished in the script draft.`,
            positive: false
          });
        }
      });
      let consultBonus = 0;
      for (const cid of this.hiredConsultants) {
        const c = CONSULTANTS.find((item) => item.id === cid);
        if (c) consultBonus += c.resonanceBonus;
      }
      const maxCrit = chars.length * 44;
      const maxAud = chars.length * 44;
      const criticsScore = Math.min(
        100,
        Math.max(18, Math.round(critTotal / maxCrit * 86 + consultBonus * 1.1))
      );
      const globalScore = Math.min(
        100,
        Math.max(20, Math.round(audTotal / maxAud * 85 + consultBonus * 1.25))
      );
      const youthScore = Math.min(
        100,
        Math.max(22, Math.round((audTotal + critTotal) / (maxAud + maxCrit) * 84 + consultBonus * 1.15))
      );
      const buzzScore = Math.min(
        100,
        Math.max(15, Math.round(authCount / Math.max(1, chars.length * 3) * 88 + consultBonus - clicheCount * 4))
      );
      const overallScore = Math.round((criticsScore + globalScore + youthScore + buzzScore) / 4);
      const passed = overallScore >= this.currentProject.passThreshold && this.areAllCharactersReady();
      const result = {
        globalScore,
        youthScore,
        criticsScore,
        buzzScore,
        overallScore,
        passed,
        quotes
      };
      this.lastFocusResult = result;
      this.onAudioEvent?.(passed ? "applause" : "grumble");
      this.notify();
      return result;
    }
    greenlightProject() {
      if (!this.lastFocusResult?.passed || this.projectGreenlit) return;
      this.projectGreenlit = true;
      const bonus = this.lastFocusResult.overallScore * 5 + (this.mode === "speedrun" ? Math.round(this.timerSeconds * 8) : 0);
      this.score += bonus;
      if (!this.greenlitThisRun.includes(this.currentProject.id)) {
        this.greenlitThisRun.push(this.currentProject.id);
      }
      if (!this.saveData.greenlitProjects.includes(this.currentProject.id)) {
        this.saveData.greenlitProjects.push(this.currentProject.id);
      }
      if (this.mode === "speedrun") {
        this.saveData.bestSpeedrunScore = Math.max(this.saveData.bestSpeedrunScore, this.score);
      } else {
        this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
      }
      this.persistSave();
      this.tutorialStep = 0;
      this.onAudioEvent?.("greenlight");
      this.onGreenlightConfetti?.();
      this.notify();
    }
    advanceAfterGreenlight() {
      this.onAudioEvent?.("flip");
      if (this.mode === "speedrun" || this.projectIndex >= PROJECTS.length - 1) {
        this.showPitchModal = false;
        this.screen = "gameover";
        this.notify();
        return;
      }
      this.loadProject(this.projectIndex + 1);
      this.notify();
    }
    step(dt) {
      if (this.paused) return;
      if (this.toastTimer > 0) {
        this.toastTimer = Math.max(0, this.toastTimer - dt);
        if (this.toastTimer === 0) {
          this.toastMessage = null;
          this.notify();
        }
      }
      if (this.screen === "playing" && this.mode === "speedrun" && !this.projectGreenlit) {
        this.timerSeconds = Math.max(0, this.timerSeconds - dt);
        const ceilSec = Math.ceil(this.timerSeconds);
        if (ceilSec !== this.lastTickSecond) {
          this.lastTickSecond = ceilSec;
          if (ceilSec <= 15 && ceilSec > 0) {
            this.onAudioEvent?.("tick");
          }
          this.notify();
        }
        if (this.timerSeconds <= 0) {
          this.lives = 0;
          this.screen = "gameover";
          this.showPitchModal = false;
          this.activeCharacterId = null;
          this.showWritersRoom = false;
          this.onAudioEvent?.("grumble");
          this.notify();
        }
      }
    }
    dispose() {
      this.unsubscribeAutoSave?.();
    }
  };

  // src/ui.ts
  var SLOT_META = [
    { key: "motivation", label: "Core Motivation", icon: "\u{1F3AF}" },
    { key: "flawGrowth", label: "Flaw & Growth Arc", icon: "\u{1F331}" },
    { key: "authenticDetail", label: "Authentic Detail", icon: "\u2728" }
  ];
  function esc(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function formatTimer(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, "0")}`;
  }
  var StoryboardUI = class {
    root;
    engine;
    audio;
    constructor(root, engine, audio) {
      this.root = root;
      this.engine = engine;
      this.audio = audio;
      this.root.addEventListener("click", (e) => this.handleClick(e));
      this.engine.subscribe(() => this.render());
      this.render();
    }
    handleClick(e) {
      this.audio.unlockAndStart();
      const target = e.target?.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      if (!action) return;
      switch (action) {
        case "start-story":
          this.engine.startStory();
          break;
        case "start-speedrun":
          this.engine.startSpeedrun();
          break;
        case "return-title":
          this.engine.returnToTitle();
          break;
        case "toggle-mute":
          this.audio.toggleMute();
          this.render();
          break;
        case "open-char": {
          const id = target.dataset.charId;
          if (id) this.engine.openCharacter(id);
          break;
        }
        case "close-char":
          this.engine.closeCharacter();
          break;
        case "audit-choice": {
          const cid = target.dataset.charId;
          const choiceId = target.dataset.choiceId;
          if (cid && choiceId) this.engine.submitTropeAudit(cid, choiceId);
          break;
        }
        case "select-trait": {
          const cid = target.dataset.charId;
          const slot = target.dataset.slot;
          const tid = target.dataset.traitId;
          if (cid && slot && tid) this.engine.selectTrait(cid, slot, tid);
          break;
        }
        case "open-writers":
          this.engine.openWritersRoom();
          break;
        case "close-writers":
          this.engine.closeWritersRoom();
          break;
        case "hire-consultant": {
          const id = target.dataset.consultantId;
          if (id) this.engine.hireConsultant(id);
          break;
        }
        case "open-pitch":
          this.engine.openPitch();
          break;
        case "close-pitch":
          this.engine.closePitch();
          break;
        case "run-focus":
          this.engine.runFocusGroup();
          break;
        case "greenlight":
          this.engine.greenlightProject();
          break;
        case "next-project":
          this.engine.advanceAfterGreenlight();
          break;
        case "open-glossary":
          this.engine.toggleGlossary(true);
          break;
        case "close-glossary":
          this.engine.toggleGlossary(false);
          break;
        case "dismiss-concept":
          this.engine.dismissConcept();
          break;
      }
    }
    render() {
      const e = this.engine;
      const parts = [];
      if (e.screen === "title") {
        parts.push(this.renderTitleScreen());
      } else if (e.screen === "playing") {
        if (e.activeConceptId) {
          parts.push(this.renderConceptPopup(e.activeConceptId));
        } else if (e.showGlossaryModal) {
          parts.push(this.renderGlossaryModal());
        } else if (e.activeCharacterId) {
          parts.push(this.renderCharacterModal(e.activeCharacterId));
        } else if (e.showWritersRoom) {
          parts.push(this.renderWritersRoomModal());
        } else if (e.showPitchModal) {
          parts.push(this.renderPitchModal());
        } else {
          parts.push(this.renderPlayScreen());
        }
        if (e.toastMessage) {
          parts.push(`<div class="toast-banner" role="status">${esc(e.toastMessage)}</div>`);
        }
      } else if (e.screen === "gameover") {
        parts.push(this.renderGameOverScreen());
      }
      this.root.innerHTML = parts.join("");
    }
    renderTitleScreen() {
      const { saveData } = this.engine;
      const muted = this.audio.isMuted();
      const greenlitCount = saveData.greenlitProjects.length;
      return `
      <div class="title-overlay">
        <div class="title-top-actions">
          <button class="icon-pill" data-action="toggle-mute" aria-label="Toggle Sound">
            ${muted ? "\u{1F507} Muted" : "\u{1F50A} Sound On"}
          </button>
        </div>

        <div class="title-marquee">
          <div class="clapper-badge">\u{1F3AC} SUNBEAM PICTURES \u2022 MEDIA LITERACY STUDIO</div>
          <h1 class="game-title">BEYOND THE TROPE</h1>
          <p class="game-subtitle">
            Audit flat film clich\xE9s, diversify your writers' room, and craft authentic characters that win over tough studio executives.
          </p>

          <div class="title-cast-strip" aria-hidden="true">
            <img src="assets/portraits/rayna.png" alt="" />
            <img src="assets/portraits/toby.png" alt="" />
            <img src="assets/portraits/amara.png" alt="" />
            <img src="assets/portraits/maya.png" alt="" />
            <img src="assets/portraits/rex.png" alt="" />
          </div>

          <div class="title-cta-row">
            <button class="btn-primary btn-lg" data-action="start-story">
              \u25B6 Start Studio Campaign
            </button>
            <button class="btn-secondary btn-lg" data-action="start-speedrun">
              \u26A1 Speed-Run Casting (2:00)
            </button>
          </div>

          <div class="title-stats-row">
            <span class="stat-chip">\u{1F3C6} Best Score: <strong>${saveData.bestScore}</strong></span>
            <span class="stat-chip">\u{1F3AC} Films Greenlit: <strong>${greenlitCount}/3</strong></span>
            <span class="stat-chip">\u{1F4DA} Terms Learned: <strong>${saveData.unlockedGlossary.length}/${Object.keys(GLOSSARY).length}</strong></span>
          </div>
        </div>
      </div>
    `;
    }
    renderTutorialBanner() {
      const step = this.engine.tutorialStep;
      if (step === 0) return "";
      const steps = {
        1: {
          title: "Step 1 of 4 \u2022 Spot the Flat Trope",
          text: "Welcome, Producer! Click Capt. Rayna Solis's storyboard card below and audit the clich\xE9 flattening her character."
        },
        2: {
          title: "Step 2 of 4 \u2022 Diversify the Writers' Room",
          text: "Great catch! Now hire a Writers' Room perspective (either inside the card or via the Writers' Room button) to unlock authentic traits."
        },
        3: {
          title: "Step 3 of 4 \u2022 Build a Nuanced Arc",
          text: "Slot all 3 authentic arc tiles (Motivation, Flaw & Growth, Authentic Detail) onto Capt. Rayna's card to raise her Depth Meter."
        },
        4: {
          title: "Step 4 of 4 \u2022 Redesign the Full Cast",
          text: "Awesome work on Rayna! Audit and upgrade Toby & Dr. Amara too, then click Pitch to Executive to present Focus Group proof!"
        },
        5: {
          title: "Final Step \u2022 Pitch to Studio Exec Rex!",
          text: "All 3 characters are ready! Click Pitch to Executive below, run the Focus Group simulation, and earn the GREENLIGHT stamp!"
        }
      };
      const current = steps[step];
      if (!current) return "";
      return `
      <div class="tutorial-banner" role="region" aria-label="Producer Tutorial Guide">
        <img class="tutorial-avatar" src="assets/portraits/maya.png" alt="Mentor Maya Chen" />
        <div class="tutorial-copy">
          <div class="tutorial-title">${esc(current.title)}</div>
          <div class="tutorial-text">${esc(current.text)}</div>
        </div>
      </div>
    `;
    }
    renderPlayScreen() {
      const e = this.engine;
      const project = e.currentProject;
      const auth = e.getLineupAuthenticity();
      const allReady = e.areAllCharactersReady();
      const muted = this.audio.isMuted();
      const glossaryCount = e.saveData.unlockedGlossary.length;
      const totalGlossary = Object.keys(GLOSSARY).length;
      const timerHtml = e.mode === "speedrun" ? `<div class="hud-pill hud-timer ${e.timerSeconds <= 20 ? "timer-urgent" : ""}">\u23F1 ${formatTimer(e.timerSeconds)}</div>` : "";
      const cardsHtml = project.characters.map((ch) => this.renderStoryboardCard(ch)).join("");
      const hiredPills = e.hiredConsultants.size > 0 ? Array.from(e.hiredConsultants).map((id) => {
        const c = CONSULTANTS.find((x) => x.id === id);
        return c ? `<span class="hired-tag">${c.icon} ${esc(c.name.split(" ")[0])}</span>` : "";
      }).join("") : '<span class="muted-hint">No perspectives hired yet</span>';
      const writersPulse = e.tutorialStep === 2 ? "tutorial-pulse" : "";
      const pitchPulse = allReady || e.tutorialStep === 5 ? "tutorial-pulse" : "";
      return `
      <div class="play-shell">
        <header class="top-hud">
          <div class="hud-left">
            <button class="hud-btn" data-action="return-title" title="Main Menu">\u{1F3AC} Menu</button>
            <div class="project-badge">
              <span class="project-ep">${esc(project.episodeLabel)}</span>
              <strong class="project-title">${esc(project.title)}</strong>
            </div>
          </div>

          <div class="hud-center">
            ${timerHtml}
            <div class="hud-pill" title="Studio Budget Tokens for hiring Writers' Room Perspectives">
              \u{1F39F} Budget: <strong>${e.budget}</strong>
            </div>
            <div class="hud-pill hud-meter-pill" title="Average character depth across your lineup">
              <span>Authenticity</span>
              <div class="mini-meter"><div class="mini-meter-fill" style="width:${auth}%"></div></div>
              <strong>${auth}%</strong>
            </div>
            <div class="hud-pill">\u2B50 <strong>${e.score}</strong></div>
          </div>

          <div class="hud-right">
            <button class="hud-btn" data-action="open-glossary">\u{1F4DA} Glossary (${glossaryCount}/${totalGlossary})</button>
            <button class="hud-btn" data-action="toggle-mute" aria-label="Toggle Audio">${muted ? "\u{1F507}" : "\u{1F50A}"}</button>
          </div>
        </header>

        ${this.renderTutorialBanner()}

        <main class="storyboard-stage">
          <div class="logline-strip">
            <span class="logline-tag">SCRIPT LOGLINE</span>
            <span class="logline-text">${esc(project.logline)}</span>
          </div>

          <div class="storyboard-grid">
            ${cardsHtml}
          </div>
        </main>

        <footer class="bottom-dock">
          <div class="dock-writers">
            <button class="btn-writers ${writersPulse}" data-action="open-writers">
              \u270D\uFE0F Writers' Room (${e.hiredConsultants.size}/4)
            </button>
            <div class="hired-list">${hiredPills}</div>
          </div>

          <div class="dock-pitch">
            <button class="btn-pitch ${pitchPulse}" data-action="open-pitch">
              \u{1F3A5} Pitch to Executive ${allReady ? "\u2713" : ""}
            </button>
          </div>
        </footer>
      </div>
    `;
    }
    renderStoryboardCard(ch) {
      const e = this.engine;
      const prog = e.progress[ch.id];
      const depth = e.getCharacterDepth(ch.id);
      const stars = e.getCharacterStars(ch.id);
      const slotCount = prog ? Object.keys(prog.selectedTraits).length : 0;
      const isComplete = Boolean(prog?.audited && slotCount === 3);
      const statusBadge = isComplete ? `<span class="status-pill status-done">\u2713 Authentic Arc</span>` : prog?.audited ? `<span class="status-pill status-progress">Trope Flagged (${slotCount}/3)</span>` : `<span class="status-pill status-flat">\u26A0 Flat Clich\xE9</span>`;
      const starStr = "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
      const shouldPulse = e.tutorialStep === 1 && ch.id === "rayna";
      const selectedSummary = SLOT_META.map((s) => {
        const trait = e.getSelectedTrait(ch.id, s.key);
        if (!trait) {
          return `<div class="card-slot-row empty">${s.icon} ${s.label}: <em>Not slotted</em></div>`;
        }
        return `<div class="card-slot-row ${trait.isCliche ? "cliche" : "auth"}">${s.icon} <strong>${esc(trait.title)}</strong></div>`;
      }).join("");
      return `
      <article class="storyboard-card ${isComplete ? "card-complete" : ""} ${shouldPulse ? "tutorial-pulse" : ""}" data-action="open-char" data-char-id="${ch.id}" tabindex="0" role="button">
        <div class="card-pin" aria-hidden="true"></div>
        <div class="card-header">
          <div class="portrait-frame" style="--accent:${ch.accentColor}">
            <img src="${ch.portrait}" alt="${esc(ch.name)}" />
          </div>
          <div class="card-id">
            <div class="card-role">${esc(ch.role)}</div>
            <h2 class="card-name">${esc(ch.name)}</h2>
            ${statusBadge}
          </div>
        </div>

        <div class="card-body">
          ${!prog?.audited ? `<p class="flat-draft-box"><strong>${esc(ch.flatTropeName)}:</strong> ${esc(ch.flatSummary)}</p>` : `<div class="card-slots-preview">${selectedSummary}</div>`}
        </div>

        <div class="card-footer">
          <div class="depth-row">
            <span class="stars" aria-label="${stars} of 3 depth stars">${starStr}</span>
            <span class="depth-num">Depth ${depth}%</span>
          </div>
          <span class="card-cta">${isComplete ? "Refine Card \u2192" : prog?.audited ? "Build Arc \u2192" : "Audit Trope \u2192"}</span>
        </div>
      </article>
    `;
    }
    renderCharacterModal(charId) {
      const e = this.engine;
      const ch = e.currentProject.characters.find((c) => c.id === charId);
      const prog = e.progress[charId];
      if (!ch || !prog) return "";
      const depth = e.getCharacterDepth(charId);
      const auditHtml = prog.audited ? `
        <div class="audit-solved-box">
          <strong>\u2713 Flat Trope Flagged:</strong> ${esc(ch.flatTropeName)}
          <p>${esc(e.auditFeedback?.text ?? "You identified the stereotype holding this character back. Now replace it with authentic arc tiles!")}</p>
        </div>
      ` : `
        <div class="audit-box">
          <div class="step-label">STEP 1 \u2022 SPOT THE FLAT TROPE</div>
          <p class="audit-prompt">${esc(ch.auditPrompt)}</p>
          <div class="audit-choices">
            ${ch.auditChoices.map(
        (choice) => `
              <button class="audit-choice-btn" data-action="audit-choice" data-char-id="${ch.id}" data-choice-id="${choice.id}">
                ${esc(choice.label)}
              </button>
            `
      ).join("")}
          </div>
          ${e.auditFeedback ? `<div class="audit-feedback ${e.auditFeedback.ok ? "ok" : "err"}">${esc(e.auditFeedback.text)}</div>` : ""}
        </div>
      `;
      const slotsHtml = SLOT_META.map((slotMeta) => {
        const options = ch.traits[slotMeta.key];
        const currentId = prog.selectedTraits[slotMeta.key];
        const optionsHtml = options.map((opt) => {
          const isSelected = currentId === opt.id;
          const reqConsultant = opt.requiresConsultant ? CONSULTANTS.find((c) => c.id === opt.requiresConsultant) : null;
          const isLocked = Boolean(
            opt.requiresConsultant && !e.hiredConsultants.has(opt.requiresConsultant)
          );
          if (isLocked && reqConsultant) {
            const canAfford = e.budget >= reqConsultant.cost;
            return `
              <div class="trait-tile locked">
                <div class="trait-top">
                  <span class="trait-title">\u{1F512} ${esc(opt.title)}</span>
                  <span class="trait-badge badge-locked">Needs ${esc(reqConsultant.role)}</span>
                </div>
                <p class="trait-desc">${esc(opt.description)}</p>
                <button class="btn-hire-inline" data-action="hire-consultant" data-consultant-id="${reqConsultant.id}" ${canAfford ? "" : "disabled"}>
                  ${reqConsultant.icon} Hire ${esc(reqConsultant.name)} (${reqConsultant.cost} Budget)
                </button>
              </div>
            `;
          }
          return `
            <button class="trait-tile ${isSelected ? "selected" : ""} ${opt.isCliche ? "tile-cliche" : "tile-auth"}"
              data-action="select-trait"
              data-char-id="${ch.id}"
              data-slot="${slotMeta.key}"
              data-trait-id="${opt.id}"
              ${!prog.audited ? "disabled" : ""}>
              <div class="trait-top">
                <span class="trait-title">${isSelected ? "\u2713 " : ""}${esc(opt.title)}</span>
                <span class="trait-badge ${opt.isCliche ? "badge-cliche" : "badge-auth"}">
                  ${opt.isCliche ? "Safe Clich\xE9" : `+${opt.depthPoints} Depth`}
                </span>
              </div>
              <p class="trait-desc">${esc(opt.description)}</p>
            </button>
          `;
        }).join("");
        return `
        <div class="slot-group">
          <div class="slot-heading">${slotMeta.icon} ${slotMeta.label}</div>
          <div class="trait-grid">${optionsHtml}</div>
        </div>
      `;
      }).join("");
      return `
      <div class="modal-backdrop">
        <div class="modal-card char-modal" role="dialog" aria-label="${esc(ch.name)} Character Depth Card">
          <div class="modal-header">
            <div class="char-modal-title">
              <span class="modal-eyebrow">CHARACTER-DEPTH CARD</span>
              <h2>${esc(ch.name)} <span class="role-sub">\u2022 ${esc(ch.role)}</span></h2>
            </div>
            <div class="char-modal-right">
              <div class="depth-meter-wrap">
                <span>Depth <strong>${depth}%</strong></span>
                <div class="depth-bar"><div class="depth-bar-fill" style="width:${depth}%"></div></div>
              </div>
              <button class="btn-close" data-action="close-char" aria-label="Close">\u2715</button>
            </div>
          </div>

          <div class="char-modal-body">
            <div class="char-col-left">
              <div class="char-portrait-lg" style="--accent:${ch.accentColor}">
                <img src="${ch.portrait}" alt="${esc(ch.name)}" />
              </div>
              <div class="draft-note">
                <div class="draft-note-label">ORIGINAL DRAFT 1</div>
                <p>${esc(ch.flatSummary)}</p>
              </div>
              ${auditHtml}
            </div>

            <div class="char-col-right ${!prog.audited ? "slots-dimmed" : ""}">
              <div class="step-label">
                STEP 2 \u2022 BUILD A MULTI-DIMENSIONAL ARC ${!prog.audited ? "(Complete Step 1 First)" : ""}
              </div>
              ${slotsHtml}
            </div>
          </div>

          <div class="modal-footer">
            <span class="footer-tip">\u{1F39F} Remaining Writers' Room Budget: <strong>${e.budget}</strong></span>
            <button class="btn-primary" data-action="close-char">Save &amp; Close \u2713</button>
          </div>
        </div>
      </div>
    `;
    }
    renderWritersRoomModal() {
      const e = this.engine;
      const cards = CONSULTANTS.map((c) => {
        const hired = e.hiredConsultants.has(c.id);
        const canAfford = e.budget >= c.cost;
        return `
        <div class="consultant-card ${hired ? "hired" : ""}">
          <div class="consultant-icon">${c.icon}</div>
          <div class="consultant-info">
            <h3>${esc(c.name)}</h3>
            <div class="consultant-role">${esc(c.role)}</div>
            <p>${esc(c.specialty)}</p>
            <div class="consultant-meta">Focus Group Bonus: +${c.resonanceBonus}% Audience Resonance</div>
          </div>
          <div class="consultant-action">
            ${hired ? `<span class="hired-badge">\u2713 In Room</span>` : `<button class="btn-primary" data-action="hire-consultant" data-consultant-id="${c.id}" ${canAfford ? "" : "disabled"}>
                    Hire (${c.cost} \u{1F39F})
                  </button>`}
          </div>
        </div>
      `;
      }).join("");
      return `
      <div class="modal-backdrop">
        <div class="modal-card writers-modal" role="dialog" aria-label="Writers Room Perspectives">
          <div class="modal-header">
            <div>
              <span class="modal-eyebrow">OPEN THE GATE \u2022 DIVERSIFY PERSPECTIVES</span>
              <h2>Writers' Room Consultants</h2>
            </div>
            <div class="char-modal-right">
              <span class="hud-pill">\u{1F39F} Budget: <strong>${e.budget}</strong></span>
              <button class="btn-close" data-action="close-writers" aria-label="Close">\u2715</button>
            </div>
          </div>

          <div class="modal-body-scroll">
            <p class="modal-intro">
              Great stories come from a room full of different life experiences. Hire perspectives below to unlock authentic character traits and boost Focus Group resonance!
            </p>
            <div class="consultants-grid">${cards}</div>
          </div>

          <div class="modal-footer">
            <span class="footer-tip">Tip: You can also hire consultants directly from locked trait slots.</span>
            <button class="btn-secondary" data-action="close-writers">Back to Storyboard</button>
          </div>
        </div>
      </div>
    `;
    }
    renderPitchModal() {
      const e = this.engine;
      const project = e.currentProject;
      const res = e.lastFocusResult;
      const allReady = e.areAllCharactersReady();
      let rexLine = project.execObjection;
      if (e.projectGreenlit) {
        rexLine = project.execWinLine;
      } else if (res) {
        rexLine = res.passed ? project.execWinLine : project.execRejectLine;
      }
      const focusHtml = res ? `
        <div class="focus-results">
          <div class="focus-overall ${res.passed ? "pass" : "fail"}">
            <div>
              <span class="overall-label">FOCUS GROUP OVERALL SCORE</span>
              <div class="overall-score">${res.overallScore}%</div>
            </div>
            <div class="threshold-tag">Target: ${project.passThreshold}%</div>
          </div>

          <div class="bars-grid">
            ${this.renderBar("\u{1F30D} Global Audiences", res.globalScore)}
            ${this.renderBar("\u{1F468}\u200D\u{1F469}\u200D\u{1F467} Youth & Families", res.youthScore)}
            ${this.renderBar("\u{1F3C6} Film Critics", res.criticsScore)}
            ${this.renderBar("\u{1F525} Box Office Buzz", res.buzzScore)}
          </div>

          <div class="quotes-list">
            ${res.quotes.map(
        (q) => `
              <div class="quote-item ${q.positive ? "pos" : "neg"}">
                <span class="quote-seg">${esc(q.segment)}:</span> "${esc(q.quote)}"
              </div>
            `
      ).join("")}
          </div>
        </div>
      ` : `
        <div class="focus-prompt-box">
          <h3>Prove Authenticity with Focus Group Data!</h3>
          <p>
            Rex thinks safe clich\xE9s are the only way to sell tickets. Run a diverse Test Audience screening to measure how critics and global viewers react to your revised cast.
          </p>
          ${!allReady ? `<div class="warn-box">\u26A0 Heads up: Some characters on your storyboard aren't fully audited & slotted yet! Finish all 3 cards for the strongest score.</div>` : `<div class="ready-box">\u2713 All 3 characters are audited and redesigned\u2014ready to test!</div>`}
          <button class="btn-primary btn-lg" data-action="run-focus">
            \u{1F4CA} Run Focus Group Simulation
          </button>
        </div>
      `;
      let footerCta = `<button class="btn-secondary" data-action="close-pitch">Back to Storyboard</button>`;
      if (e.projectGreenlit) {
        const isLast = e.mode === "speedrun" || e.projectIndex >= 2;
        footerCta = `
        <button class="btn-greenlight btn-lg" data-action="next-project">
          ${isLast ? "\u{1F3C6} View Studio Summary \u2192" : "\u{1F3AC} Next Film Project \u2192"}
        </button>
      `;
      } else if (res?.passed) {
        footerCta = `
        <button class="btn-secondary" data-action="close-pitch">Review Cast</button>
        <button class="btn-greenlight btn-lg tutorial-pulse" data-action="greenlight">
          \u2705 STAMP GREENLIGHT!
        </button>
      `;
      } else if (res && !res.passed) {
        footerCta = `
        <button class="btn-primary" data-action="close-pitch">\u2190 Improve Storyboard Cast</button>
      `;
      }
      return `
      <div class="modal-backdrop">
        <div class="modal-card pitch-modal ${e.projectGreenlit ? "is-greenlit" : ""}" role="dialog" aria-label="Studio Executive Pitch Room">
          ${e.projectGreenlit ? '<div class="greenlight-stamp" aria-label="Greenlit">GREENLIT!</div>' : ""}
          <div class="modal-header">
            <div>
              <span class="modal-eyebrow">EXECUTIVE PITCH ROOM \u2022 ${esc(project.studio.toUpperCase())}</span>
              <h2>Pitching "${esc(project.title)}"</h2>
            </div>
            <button class="btn-close" data-action="close-pitch" aria-label="Close">\u2715</button>
          </div>

          <div class="pitch-body">
            <div class="exec-column">
              <div class="exec-portrait-wrap">
                <img src="assets/portraits/rex.png" alt="Studio Executive Rex Goldwyn" />
              </div>
              <div class="exec-name">Rex Goldwyn</div>
              <div class="exec-role">Senior Studio Executive</div>
              <blockquote class="exec-bubble">"${esc(rexLine)}"</blockquote>
            </div>

            <div class="focus-column">
              ${focusHtml}
            </div>
          </div>

          <div class="modal-footer">
            ${footerCta}
          </div>
        </div>
      </div>
    `;
    }
    renderBar(label, val) {
      const cls = val >= 78 ? "bar-high" : val >= 55 ? "bar-mid" : "bar-low";
      return `
      <div class="score-bar-row">
        <div class="score-bar-head">
          <span>${label}</span>
          <strong>${val}%</strong>
        </div>
        <div class="score-bar-track">
          <div class="score-bar-fill ${cls}" style="width:${val}%"></div>
        </div>
      </div>
    `;
    }
    renderConceptPopup(conceptId) {
      const entry = GLOSSARY[conceptId];
      if (!entry) return "";
      return `
      <div class="modal-backdrop concept-backdrop">
        <div class="modal-card concept-modal" role="dialog" aria-label="Media Literacy Concept: ${esc(entry.term)}">
          <div class="concept-header">
            <img src="assets/portraits/maya.png" alt="Mentor Maya Chen" class="concept-avatar" />
            <div>
              <span class="concept-eyebrow">\u{1F4A1} MEDIA LITERACY SPOTLIGHT \u2022 ${esc(entry.shortTag.toUpperCase())}</span>
              <h2>${esc(entry.term)}</h2>
            </div>
          </div>

          <div class="concept-body">
            <p class="concept-def">${esc(entry.plainDefinition)}</p>
            <div class="concept-box">
              <strong>Why it matters:</strong> ${esc(entry.whyItMatters)}
            </div>
            <div class="concept-box example">
              <strong>Real-world example:</strong> ${esc(entry.realWorldExample)}
            </div>
          </div>

          <div class="modal-footer">
            <span class="footer-tip">Saved to your Studio Glossary!</span>
            <button class="btn-primary" data-action="dismiss-concept">Got It! \u2713</button>
          </div>
        </div>
      </div>
    `;
    }
    renderGlossaryModal() {
      const unlocked = this.engine.saveData.unlockedGlossary;
      const entries = Object.values(GLOSSARY).map((entry) => {
        const isUnlocked = unlocked.includes(entry.id);
        return `
          <div class="glossary-item ${isUnlocked ? "unlocked" : "locked"}">
            <div class="glossary-item-head">
              <h3>${isUnlocked ? "\u{1F4A1} " : "\u{1F512} "}${esc(entry.term)}</h3>
              <span class="glossary-tag">${esc(entry.shortTag)}</span>
            </div>
            ${isUnlocked ? `<p>${esc(entry.plainDefinition)}</p><p class="glossary-sub"><strong>Why it matters:</strong> ${esc(entry.whyItMatters)}</p>` : `<p class="muted-hint">Keep auditing characters, diversifying the writers' room, and pitching projects to unlock this concept!</p>`}
          </div>
        `;
      }).join("");
      return `
      <div class="modal-backdrop">
        <div class="modal-card glossary-modal" role="dialog" aria-label="Media Literacy Glossary">
          <div class="modal-header">
            <div>
              <span class="modal-eyebrow">K\u201312 PRODUCER FIELD GUIDE</span>
              <h2>Media Literacy Glossary</h2>
            </div>
            <button class="btn-close" data-action="close-glossary" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-body-scroll">
            <div class="glossary-grid">${entries}</div>
          </div>
          <div class="modal-footer">
            <button class="btn-primary" data-action="close-glossary">Close Glossary</button>
          </div>
        </div>
      </div>
    `;
    }
    renderGameOverScreen() {
      const e = this.engine;
      const isWin = e.greenlitThisRun.length > 0;
      const isSpeed = e.mode === "speedrun";
      const title = isWin ? isSpeed ? "FESTIVAL SPEED-RUN GREENLIT!" : "STUDIO SEASON GREENLIT!" : "TIME UP ON THE STUDIO FLOOR!";
      const subtitle = isWin ? "You replaced flat stereotypes with authentic, multi-dimensional characters and proved to studio executives that inclusive stories win audiences worldwide." : "The festival deadline passed before Rex signed off\u2014jump back into the writers' room and try another speed-run!";
      return `
      <div class="title-overlay">
        <div class="title-marquee gameover-card">
          <div class="clapper-badge">${isWin ? "\u{1F3C6} PRODUCER HONOR ROLL" : "\u23F1 DEADLINE REACHED"}</div>
          <h1 class="game-title">${title}</h1>
          <p class="game-subtitle">${subtitle}</p>

          <div class="summary-stats">
            <div class="summary-box">
              <span>Final Score</span>
              <strong>${e.score}</strong>
            </div>
            <div class="summary-box">
              <span>Films Greenlit</span>
              <strong>${e.greenlitThisRun.length}</strong>
            </div>
            <div class="summary-box">
              <span>Terms Mastered</span>
              <strong>${e.saveData.unlockedGlossary.length}/${Object.keys(GLOSSARY).length}</strong>
            </div>
          </div>

          <div class="title-cta-row">
            <button class="btn-primary btn-lg" data-action="start-story">
              \u25B6 Play Story Campaign
            </button>
            <button class="btn-secondary btn-lg" data-action="start-speedrun">
              \u26A1 Play Speed-Run (2:00)
            </button>
            <button class="hud-btn" data-action="return-title">
              Main Menu
            </button>
          </div>
        </div>
      </div>
    `;
    }
  };

  // src/main.ts
  async function bootstrap() {
    const canvas = document.getElementById("studio-canvas");
    const uiRoot = document.getElementById("ui-root");
    if (!canvas || !uiRoot) {
      throw new Error("Missing #studio-canvas or #ui-root in index.html");
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {
      });
    }
    const backdrop = new StudioCanvasBackdrop(canvas);
    const audio = new StudioAudio();
    const engine = new GameEngine();
    engine.onAudioEvent = (kind) => audio.play(kind);
    engine.onGreenlightConfetti = () => backdrop.triggerConfetti();
    await engine.init();
    new StoryboardUI(uiRoot, engine, audio);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (engine.activeConceptId) {
          engine.dismissConcept();
        } else if (engine.showGlossaryModal) {
          engine.toggleGlossary(false);
        } else if (engine.activeCharacterId) {
          engine.closeCharacter();
        } else if (engine.showWritersRoom) {
          engine.closeWritersRoom();
        } else if (engine.showPitchModal) {
          engine.closePitch();
        }
      } else if (e.key === "m" || e.key === "M") {
        audio.toggleMute();
        engine.notify();
      }
    });
    const gameHandle = {
      get state() {
        return {
          screen: engine.screen,
          mode: engine.mode,
          score: engine.score,
          lives: engine.lives,
          projectIndex: engine.projectIndex,
          projectTitle: engine.currentProject.title,
          budget: engine.budget,
          lineupAuthenticity: engine.getLineupAuthenticity(),
          tutorialStep: engine.tutorialStep,
          timerSeconds: Math.round(engine.timerSeconds * 10) / 10,
          player: {
            role: "Producer",
            greenlitCount: engine.greenlitThisRun.length,
            consultantsHired: engine.hiredConsultants.size
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          engine.step(dt);
          backdrop.step(dt);
        }
        backdrop.render();
      },
      pause() {
        engine.paused = true;
      },
      resume() {
        engine.paused = false;
      },
      startStory() {
        engine.startStory();
      },
      startSpeedrun() {
        engine.startSpeedrun();
      },
      openCharacter(charId) {
        engine.openCharacter(charId);
      },
      openPitch() {
        engine.openPitch();
      }
    };
    window.game = gameHandle;
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      engine.step(dt);
      backdrop.step(dt);
      backdrop.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  bootstrap().catch((err) => {
    console.error("Failed to boot Beyond the Trope:", err);
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpb01hbmFnZXIudHMiLCAiLi4vc3JjL2NhbnZhc0JhY2tkcm9wLnRzIiwgIi4uL3NyYy9kYXRhL2dsb3NzYXJ5LnRzIiwgIi4uL3NyYy9kYXRhL3Byb2plY3RzLnRzIiwgIi4uL3NyYy9nYW1lRW5naW5lLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUyA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9zdHVkaW8ubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIGZsaXA6ICdhc3NldHMvYXVkaW8vc2Z4X2NhcmRfZmxpcC53YXYnLFxuICBzbmFwOiAnYXNzZXRzL2F1ZGlvL3NmeF9zbG90X3NuYXAud2F2JyxcbiAgY29uc3VsdDogJ2Fzc2V0cy9hdWRpby9zZnhfY29uc3VsdC53YXYnLFxuICBjb25jZXB0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb25jZXB0LndhdicsXG4gIGdydW1ibGU6ICdhc3NldHMvYXVkaW8vc2Z4X2dydW1ibGUud2F2JyxcbiAgZ3JlZW5saWdodDogJ2Fzc2V0cy9hdWRpby9zZnhfZ3JlZW5saWdodC53YXYnLFxuICBhcHBsYXVzZTogJ2Fzc2V0cy9hdWRpby9zZnhfYXBwbGF1c2Uud2F2JyxcbiAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFN0dWRpb0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgIG11dGVTdG9yYWdlS2V5OiAnYmV5b25kX3RoZV90cm9wZV9tdXRlZCcsXG4gICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgfSk7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5hdWRpb1xuICAgICAgICAubG9hZChUUkFDS1MpXG4gICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIH0pXG4gICAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgICAgLy8gQXVkaW8gbG9hZCBmYWlsdXJlIHNob3VsZCBuZXZlciBibG9jayBnYW1lcGxheVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgYXdhaXQgdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgICBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KFxuICAgIGtleTogRXhjbHVkZTxrZXlvZiB0eXBlb2YgVFJBQ0tTLCAnYmdtJz4sXG4gICAgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSxcbiAgKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNzUsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjAzLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMubG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ29uZmV0dGlQaWVjZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByb3Q6IG51bWJlcjtcbiAgdnJvdDogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgbGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgU3R1ZGlvQ2FudmFzQmFja2Ryb3Age1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIG1vdGVzOiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgY29uZmV0dGk6IENvbmZldHRpUGllY2VbXSA9IFtdO1xuICBwcml2YXRlIG9uUmVzaXplQm91bmQ6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmdfc3R1ZGlvLnBuZyc7XG5cbiAgICB0aGlzLmluaXRNb3RlcygpO1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9ICgpID0+IHRoaXMucmVzaXplKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjAxMixcbiAgICAgICAgdnk6IC0wLjAwOCAtIE1hdGgucmFuZG9tKCkgKiAwLjAxMixcbiAgICAgICAgcjogMS41ICsgTWF0aC5yYW5kb20oKSAqIDMuMCxcbiAgICAgICAgYWxwaGE6IDAuMiArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMud2lkdGggPSB3O1xuICAgIHRoaXMuaGVpZ2h0ID0gaDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDb25mZXR0aSgpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyNmNWI4MmUnLCAnIzJlYTg5YycsICcjZTY1ZjVjJywgJyM1YzdjZmEnLCAnI2Y3ZjFlMScsICcjODhjOTRiJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA5MDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IC1NYXRoLlBJIC8gMiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuNDtcbiAgICAgIGNvbnN0IHNwZWVkID0gMjYwICsgTWF0aC5yYW5kb20oKSAqIDM4MDtcbiAgICAgIHRoaXMuY29uZmV0dGkucHVzaCh7XG4gICAgICAgIHg6IHRoaXMud2lkdGggKiAoMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjUpLFxuICAgICAgICB5OiB0aGlzLmhlaWdodCAqIDAuNTUsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gNjAsXG4gICAgICAgIHJvdDogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2cm90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgICAgdzogNyArIE1hdGgucmFuZG9tKCkgKiA3LFxuICAgICAgICBoOiA0ICsgTWF0aC5yYW5kb20oKSAqIDUsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBsaWZlOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMS40LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1pbihkdCwgMC4xKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZDtcblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLnggKz0gbS52eCAqIGNsYW1wZWQ7XG4gICAgICBtLnkgKz0gbS52eSAqIGNsYW1wZWQ7XG4gICAgICBpZiAobS55IDwgLTAuMDUpIHtcbiAgICAgICAgbS55ID0gMS4wNTtcbiAgICAgICAgbS54ID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIH1cbiAgICAgIGlmIChtLnggPCAtMC4wNSkgbS54ID0gMS4wNTtcbiAgICAgIGlmIChtLnggPiAxLjA1KSBtLnggPSAtMC4wNTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5jb25mZXR0aS5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY29uZmV0dGlbaV07XG4gICAgICBjLnggKz0gYy52eCAqIGNsYW1wZWQ7XG4gICAgICBjLnkgKz0gYy52eSAqIGNsYW1wZWQ7XG4gICAgICBjLnZ5ICs9IDQyMCAqIGNsYW1wZWQ7XG4gICAgICBjLnZ4ICo9IDAuOTk7XG4gICAgICBjLnJvdCArPSBjLnZyb3QgKiBjbGFtcGVkO1xuICAgICAgYy5saWZlIC09IGNsYW1wZWQ7XG4gICAgICBpZiAoYy5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5jb25mZXR0aS5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyBXYXJtIGJhc2UgZmlsbCB3aGlsZSBpbWFnZSBsb2Fkc1xuICAgIGNvbnN0IGJhc2VHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgIGJhc2VHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzNlMjkxZCcpO1xuICAgIGJhc2VHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzI2MTgxMScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiYXNlR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBEcmF3IHN0dWRpbyBzdG9yeWJvYXJkIGJhY2tncm91bmQgd2l0aCBjb3ZlciBzY2FsaW5nXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQgJiYgdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpbWdSYXRpbyA9IHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoIC8gdGhpcy5iZ0ltZy5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld1JhdGlvID0gdyAvIGg7XG4gICAgICBsZXQgZHJhd1cgPSB3O1xuICAgICAgbGV0IGRyYXdIID0gaDtcbiAgICAgIGxldCBvZmZzZXRYID0gMDtcbiAgICAgIGxldCBvZmZzZXRZID0gMDtcbiAgICAgIGlmICh2aWV3UmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkcmF3VyA9IHc7XG4gICAgICAgIGRyYXdIID0gdyAvIGltZ1JhdGlvO1xuICAgICAgICBvZmZzZXRZID0gKGggLSBkcmF3SCkgKiAwLjQ1O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd0ggPSBoO1xuICAgICAgICBkcmF3VyA9IGggKiBpbWdSYXRpbztcbiAgICAgICAgb2Zmc2V0WCA9ICh3IC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBvZmZzZXRYLCBvZmZzZXRZLCBkcmF3VywgZHJhd0gpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSB3YXJtIHN1bmxpdCBiZWFtIHN3ZWVwaW5nIGdlbnRseSBhY3Jvc3MgdGhlIHN0dWRpb1xuICAgIGNvbnN0IGJlYW1TaGlmdCA9IE1hdGguc2luKHRoaXMudGltZSAqIDAuMzUpICogdyAqIDAuMDQ7XG4gICAgY29uc3QgYmVhbUdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB3ICogMC43OCArIGJlYW1TaGlmdCxcbiAgICAgIGggKiAwLjE4LFxuICAgICAgMjAsXG4gICAgICB3ICogMC42NSArIGJlYW1TaGlmdCxcbiAgICAgIGggKiAwLjQ1LFxuICAgICAgTWF0aC5tYXgodywgaCkgKiAwLjcyLFxuICAgICk7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjMyLCAxNjgsIDAuMjIpJyk7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMjU1LCAyMDAsIDEyMCwgMC4wNyknKTtcbiAgICBiZWFtR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMzAsIDE4LCAxMiwgMC4zNiknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmVhbUdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIGRyaWZ0aW5nIGNpbmVtYSBkdXN0IG1vdGVzXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMudGltZSAqIDEuOCArIG0ucGhhc2UpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhtLnggKiB3LCBtLnkgKiBoLCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDI0MCwgMTk1LCAkeyhtLmFscGhhICogdHdpbmtsZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VsZWJyYXRvcnkgY29uZmV0dGkgb24gZ3JlZW5saWdodFxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNvbmZldHRpKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShjLngsIGMueSk7XG4gICAgICBjdHgucm90YXRlKGMucm90KTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGMubGlmZSkpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGMuY29sb3I7XG4gICAgICBjdHguZmlsbFJlY3QoLWMudyAqIDAuNSwgLWMuaCAqIDAuNSwgYy53LCBjLmgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGVzdHJveSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uc3VsdGFudERlZiwgR2xvc3NhcnlFbnRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeUVudHJ5PiA9IHtcbiAgdHJvcGU6IHtcbiAgICBpZDogJ3Ryb3BlJyxcbiAgICB0ZXJtOiAnVHJvcGUnLFxuICAgIHNob3J0VGFnOiAnU3RvcnkgUGF0dGVybicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgZmFtaWxpYXIgc3Rvcnl0ZWxsaW5nIHBhdHRlcm4gb3IgY2hhcmFjdGVyIHNob3J0Y3V0IHRoYXQgc2hvd3MgdXAgYWdhaW4gYW5kIGFnYWluIGluIG1vdmllcywgVFYsIGFuZCBib29rcyAobGlrZSBcInRoZSBmZWFybGVzcyBoZXJvIHdobyBuZXZlciBhc2tzIGZvciBoZWxwXCIpLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ1Ryb3BlcyBhcmUgbm90IGF1dG9tYXRpY2FsbHkgYmFkXHUyMDE0dGhleSBoZWxwIGF1ZGllbmNlcyByZWNvZ25pemUgYSBnZW5yZSBmYXN0LiBUaGV5IGJlY29tZSBhIHByb2JsZW0gd2hlbiB3cml0ZXJzIHJlbHkgb24gdGhlbSBsYXppbHkgaW5zdGVhZCBvZiBjcmVhdGluZyByZWFsLCBiZWxpZXZhYmxlIHBlb3BsZS4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnVGhpbmsgb2YgZXZlcnkgc2NpLWZpIG1vdmllIHdoZXJlIG9uZSBzY2llbnRpc3Qgb25seSBhcHBlYXJzIGZvciB0d28gbWludXRlcyB0byBleHBsYWluIGEgc3BhY2UgZW5naW5lIGFuZCB0aGVuIGRpc2FwcGVhcnMgZnJvbSB0aGUgc3RvcnkuJyxcbiAgfSxcbiAgc3RlcmVvdHlwZToge1xuICAgIGlkOiAnc3RlcmVvdHlwZScsXG4gICAgdGVybTogJ1N0ZXJlb3R5cGUnLFxuICAgIHNob3J0VGFnOiAnVW5mYWlyIExhYmVsJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQW4gb3ZlcnNpbXBsaWZpZWQsIHVuZmFpciBpZGVhIGFib3V0IGFuIGVudGlyZSBncm91cCBvZiBwZW9wbGUgYmFzZWQgb24gdGhlaXIgYmFja2dyb3VuZCwgZ2VuZGVyLCBhZ2UsIG9yIGpvYlx1MjAxNHRyZWF0aW5nIGV2ZXJ5b25lIGluIHRoYXQgZ3JvdXAgYXMgaWYgdGhleSBhcmUgdGhlIHNhbWUuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnV2hlbiBtZWRpYSByZXBlYXRzIHRoZSBzYW1lIG5hcnJvdyBzdGVyZW90eXBlcywgdmlld2VycyBjYW4gc3RhcnQgYmVsaWV2aW5nIHRob3NlIGxhYmVscyBpbiByZWFsIGxpZmVcdTIwMTRhZmZlY3Rpbmcgd2hvIGtpZHMgaW1hZ2luZSB0aGV5IGNhbiBiZWNvbWUuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0Fsd2F5cyBwb3J0cmF5aW5nIG9sZGVyIGNoYXJhY3RlcnMgYXMgZm9yZ2V0ZnVsIGNvbWljIHJlbGllZiBpbnN0ZWFkIG9mIHNraWxsZWQgbWVudG9ycyBvciBwcm9ibGVtLXNvbHZlcnMuJyxcbiAgfSxcbiAgZ2F0ZWtlZXBpbmc6IHtcbiAgICBpZDogJ2dhdGVrZWVwaW5nJyxcbiAgICB0ZXJtOiAnR2F0ZWtlZXBpbmcnLFxuICAgIHNob3J0VGFnOiAnV2hvIERlY2lkZXMnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIGEgc21hbGwgZ3JvdXAgb2YgZGVjaXNpb24tbWFrZXJzIGNvbnRyb2xzIHdoaWNoIHN0b3JpZXMgZ2V0IGZ1bmRlZCwgd2hvIGdldHMgaGlyZWQgaW4gdGhlIHdyaXRlcnNcXCcgcm9vbSwgYW5kIHdob3NlIHBlcnNwZWN0aXZlcyBhcmUgbGVmdCBvdXQuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnQnJpbmdpbmcgZGl2ZXJzZSB3cml0ZXJzIGFuZCBjb25zdWx0YW50cyBpbnRvIHRoZSByb29tIG9wZW5zIHRoZSBnYXRlIHRvIGZyZXNoLCBzcGVjaWZpYyBkZXRhaWxzIHRoYXQgYSBzaW5nbGUgdmlld3BvaW50IG1pZ2h0IG1pc3MuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0Egc3R1ZGlvIGV4ZWN1dGl2ZSBpbnNpc3RpbmcgXCJ3ZSBvbmx5IG1ha2UgbW92aWVzIHRoZSBvbGQgd2F5XCIgdW50aWwgYSBwcm9kdWNlciBicmluZ3MgaW4gbmV3IGNvLXdyaXRlcnMgYW5kIHRlc3QtYXVkaWVuY2UgcHJvb2YuJyxcbiAgfSxcbiAgYWdlbmN5OiB7XG4gICAgaWQ6ICdhZ2VuY3knLFxuICAgIHRlcm06ICdDaGFyYWN0ZXIgQWdlbmN5JyxcbiAgICBzaG9ydFRhZzogJ1JlYWwgQ2hvaWNlcycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1doZW4gYSBjaGFyYWN0ZXIgaGFzIHRoZWlyIG93biBnb2FscyBhbmQgbWFrZXMgbWVhbmluZ2Z1bCBkZWNpc2lvbnMgdGhhdCBhY3R1YWxseSBjaGFuZ2Ugd2hhdCBoYXBwZW5zIGluIHRoZSBwbG90LicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0NoYXJhY3RlcnMgd2l0aCBhZ2VuY3kgZmVlbCBhbGl2ZSBhbmQgbWVtb3JhYmxlLiBXaXRob3V0IGFnZW5jeSwgYSBjaGFyYWN0ZXIgaXMganVzdCBhIHByb3Agd2FpdGluZyBmb3Igc29tZW9uZSBlbHNlIHRvIG1vdmUgdGhlIHN0b3J5IGZvcndhcmQuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0luc3RlYWQgb2Ygb25seSBjaGVlcmluZyBmcm9tIHRoZSBzaWRlbGluZXMsIGEgc3R1ZGVudCBqb3VybmFsaXN0IHVuY292ZXJzIGEga2V5IGNsdWUgYW5kIGNob29zZXMgdG8gYnJvYWRjYXN0IHRoZSB0cnV0aC4nLFxuICB9LFxuICB0b2tlbmlzbToge1xuICAgIGlkOiAndG9rZW5pc20nLFxuICAgIHRlcm06ICdUb2tlbmlzbScsXG4gICAgc2hvcnRUYWc6ICdTdXJmYWNlIEluY2x1c2lvbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FkZGluZyBhIGNoYXJhY3RlciBmcm9tIGFuIHVuZGVycmVwcmVzZW50ZWQgZ3JvdXAganVzdCB0byBcImNoZWNrIGEgYm94XCIgb24gYSBwb3N0ZXIsIHdpdGhvdXQgZ2l2aW5nIHRoZW0gcmVhbCBtb3RpdmF0aW9ucywgZmxhd3MsIG9yIHN0b3J5IGltcGFjdC4nLFxuICAgIHdoeUl0TWF0dGVyczpcbiAgICAgICdBdWRpZW5jZXMgY2FuIGltbWVkaWF0ZWx5IHRlbGwgd2hlbiBhIGNoYXJhY3RlciBmZWVscyB0YWNrZWQgb24uIFRydWUgcmVwcmVzZW50YXRpb24gbWVhbnMgZ2l2aW5nIGV2ZXJ5IGNhc3QgbWVtYmVyIGdlbnVpbmUgZGVwdGggYW5kIHB1cnBvc2UuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1B1dHRpbmcgYSBicmlsbGlhbnQgZG9jdG9yIG9uIHRoZSBtb3ZpZSBwb3N0ZXIsIGJ1dCBjdXR0aW5nIGFsbCBvZiBoZXIgcGVyc29uYWwgc3Rha2VzIGFuZCBkZWNpc2lvbnMgZnJvbSB0aGUgc2NyaXB0LicsXG4gIH0sXG4gIGZvY3VzR3JvdXA6IHtcbiAgICBpZDogJ2ZvY3VzR3JvdXAnLFxuICAgIHRlcm06ICdGb2N1cyBHcm91cCcsXG4gICAgc2hvcnRUYWc6ICdUZXN0IEF1ZGllbmNlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBkaXZlcnNlIGdyb3VwIG9mIGV2ZXJ5ZGF5IHZpZXdlcnMgd2hvIHdhdGNoIGFuIGVhcmx5IHZlcnNpb24gb2YgYSBmaWxtIG9yIHBpdGNoIGFuZCBnaXZlIGhvbmVzdCBmZWVkYmFjayBvbiB3aGF0IGZlbHQgZXhjaXRpbmcsIGF1dGhlbnRpYywgb3IgYm9yaW5nLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0luIHJlYWwgc3R1ZGlvcywgcHJvZHVjZXJzIHVzZSBmb2N1cy1ncm91cCBkYXRhIHRvIHByb3ZlIHRvIGNhdXRpb3VzIGV4ZWN1dGl2ZXMgdGhhdCBmcmVzaCwgYXV0aGVudGljIHN0b3JpZXMgYXR0cmFjdCBiaWdnZXIsIGhhcHBpZXIgZ2xvYmFsIGF1ZGllbmNlcy4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnVGVzdCBzY3JlZW5pbmdzIHNob3dpbmcgdGhhdCBhdWRpZW5jZXMgY29ubmVjdCBtb3N0IHdpdGggZmxhd2VkLCByZWxhdGFibGUgY2hhcmFjdGVycyB3aG8gZ3JvdyBvdmVyIHRpbWUuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05TVUxUQU5UUzogQ29uc3VsdGFudERlZltdID0gW1xuICB7XG4gICAgaWQ6ICdjdWx0dXJhbCcsXG4gICAgbmFtZTogJ0VsZW5hIE1vcmFsZXMnLFxuICAgIHJvbGU6ICdDdWx0dXJhbCAmIFJlZ2lvbmFsIENvbnN1bHRhbnQnLFxuICAgIGNvc3Q6IDIsXG4gICAgc3BlY2lhbHR5OiAnVW5sb2NrcyBhdXRoZW50aWMgY3VsdHVyYWwsIGZhbWlseSwgYW5kIGhlcml0YWdlIGRldGFpbHMgdGhhdCBicmVhayBmbGF0IHJlZ2lvbmFsIGNsaWNoXHUwMEU5cy4nLFxuICAgIGljb246ICdcdUQ4M0NcdURGMEQnLFxuICAgIHJlc29uYW5jZUJvbnVzOiA3LFxuICAgIGdsb3NzYXJ5SWQ6ICdnYXRla2VlcGluZycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpdmVkJyxcbiAgICBuYW1lOiAnRGV2b24gQnJvb2tzJyxcbiAgICByb2xlOiAnTGl2ZWQtRXhwZXJpZW5jZSBDby1Xcml0ZXInLFxuICAgIGNvc3Q6IDIsXG4gICAgc3BlY2lhbHR5OiAnVW5sb2NrcyBudWFuY2VkIGZsYXdzLCBlbW90aW9uYWwgZ3Jvd3RoLCBhbmQgZ2VudWluZSBjaGFyYWN0ZXIgYWdlbmN5LicsXG4gICAgaWNvbjogJ1x1MjcwRFx1RkUwRicsXG4gICAgcmVzb25hbmNlQm9udXM6IDcsXG4gICAgZ2xvc3NhcnlJZDogJ2FnZW5jeScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3lvdXRoJyxcbiAgICBuYW1lOiAnU2FtaXJhIFBhdGVsJyxcbiAgICByb2xlOiAnWW91dGggJiBQZWVyIEFkdmlzb3InLFxuICAgIGNvc3Q6IDIsXG4gICAgc3BlY2lhbHR5OiAnU3BvdGxpZ2h0cyByZWxhdGFibGUgdGVlbiAmIGNvbW11bml0eSBkeW5hbWljcyBiZXlvbmQgb25lLW5vdGUgc2Nob29sIGNsaXF1ZXMuJyxcbiAgICBpY29uOiAnXHVEODNDXHVERjk5XHVGRTBGJyxcbiAgICByZXNvbmFuY2VCb251czogNixcbiAgICBnbG9zc2FyeUlkOiAndG9rZW5pc20nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhZ2UnLFxuICAgIG5hbWU6ICdQcm9mLiBIZWN0b3IgTGluJyxcbiAgICByb2xlOiAnQWNjZXNzaWJpbGl0eSAmIEdlbmVyYXRpb25zIEFkdmlzb3InLFxuICAgIGNvc3Q6IDIsXG4gICAgc3BlY2lhbHR5OiAnQ2hhbGxlbmdlcyBhZ2UgYW5kIGFiaWxpdHkgc3RlcmVvdHlwZXMgd2l0aCBzaGFycCwgbXVsdGktZ2VuZXJhdGlvbmFsIGV4cGVydGlzZS4nLFxuICAgIGljb246ICdcdUQ4M0VcdURERUQnLFxuICAgIHJlc29uYW5jZUJvbnVzOiA2LFxuICAgIGdsb3NzYXJ5SWQ6ICdzdGVyZW90eXBlJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBQcm9qZWN0RGVmIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUFJPSkVDVFM6IFByb2plY3REZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnc3RhcmxpZ2h0LWRyaWZ0JyxcbiAgICBlcGlzb2RlTGFiZWw6ICdQcm9qZWN0IDEgb2YgMyBcdTIwMjIgU2NpLUZpIEFkdmVudHVyZScsXG4gICAgdGl0bGU6ICdTdGFybGlnaHQgRHJpZnQnLFxuICAgIGdlbnJlOiAnU2NpLUZpIEFkdmVudHVyZScsXG4gICAgc3R1ZGlvOiAnU3VuYmVhbSBQaWN0dXJlcycsXG4gICAgbG9nbGluZTpcbiAgICAgICdBIGRlZXAtc3BhY2Ugc3VydmV5IGNyZXcgZGlzY292ZXJzIGEgbGl2aW5nIG5lYnVsYVx1MjAxNGJ1dCB0aGUgZmlyc3QgZHJhZnQgbGVhbnMgb24gdGlyZWQgc3BhY2UtbW92aWUgY2xpY2hcdTAwRTlzLicsXG4gICAgYnVkZ2V0OiA0LFxuICAgIHBhc3NUaHJlc2hvbGQ6IDc2LFxuICAgIGV4ZWNPYmplY3Rpb246XG4gICAgICAnSG9sZCBvbiwgcHJvZHVjZXIhIEF1ZGllbmNlcyBrbm93IHdoYXQgdGhleSB3YW50IGluIGEgc3BhY2UgZmxpY2s6IGEgZmVhcmxlc3MgbG9uZS13b2xmIGNhcHRhaW4sIGEgZ29vZnkgc2lkZWtpY2ssIGFuZCBhIHNjaWVuY2Ugd2hpeiB3aG8ganVzdCByZWFkcyByYWRhciBzY3JlZW5zLiBXaHkgbWVzcyB3aXRoIGEgc2FmZSBmb3JtdWxhPycsXG4gICAgZXhlY1dpbkxpbmU6XG4gICAgICAnV2hvYVx1MjAxNGxvb2sgYXQgdGhvc2UgZm9jdXMtZ3JvdXAgbnVtYmVycyEgRmFtaWxpZXMgYW5kIGNyaXRpY3MgQk9USCBsb3ZlZCB0aGUgY3JldyB3b3JraW5nIHRvZ2V0aGVyLiBZb3UgcHJvdmVkIG1lIHdyb25nXHUyMDE0bGV0XFwncyBHUkVFTkxJR0hUIFN0YXJsaWdodCBEcmlmdCEnLFxuICAgIGV4ZWNSZWplY3RMaW5lOlxuICAgICAgJ0htbSwgdGhlIHRlc3QgYXVkaWVuY2Ugc3RpbGwgc3BvdHRlZCBzb21lIGZsYXQgY2FyZGJvYXJkIHRyb3Blcy4gSGVhZCBiYWNrIHRvIHRoZSBzdG9yeWJvYXJkLCBoaXJlIGEgd3JpdGVyc1xcJyByb29tIGNvbnN1bHRhbnQsIGFuZCBkZWVwZW4gdGhvc2UgY2hhcmFjdGVyIGFyY3MhJyxcbiAgICBjaGFyYWN0ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncmF5bmEnLFxuICAgICAgICBuYW1lOiAnQ2FwdC4gUmF5bmEgU29saXMnLFxuICAgICAgICByb2xlOiAnU3RhcnNoaXAgTmF2aWdhdG9yICYgQ2FwdGFpbicsXG4gICAgICAgIHBvcnRyYWl0OiAnYXNzZXRzL3BvcnRyYWl0cy9yYXluYS5wbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogJyMxZjhhOGMnLFxuICAgICAgICBmbGF0U3VtbWFyeTpcbiAgICAgICAgICAnRHJhZnQgMTogTmV2ZXIgZmVlbHMgZG91YnQsIGlnbm9yZXMgaGVyIGNyZXcsIGFuZCBzb2x2ZXMgZXZlcnkgY3Jpc2lzIHNpbmdsZS1oYW5kZWRseSB3aXRoIHN0b2ljIG9uZS1saW5lcnMuJyxcbiAgICAgICAgZmxhdFRyb3BlTmFtZTogJ1RoZSBTdG9pYyBJbnZpbmNpYmxlIEhlcm8nLFxuICAgICAgICBhdWRpdFByb21wdDogJ1doaWNoIGZsYXQgdHJvcGUgaXMgbWFraW5nIENhcHQuIFJheW5hIGZlZWwgdW5iZWxpZXZhYmxlIGluIERyYWZ0IDE/JyxcbiAgICAgICAgYXVkaXRDaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpbnZpbmNpYmxlJyxcbiAgICAgICAgICAgIGxhYmVsOiAnU3RvaWMgSW52aW5jaWJsZSBIZXJvIChubyBkb3VidHMsIHNvbHZlcyBldmVyeXRoaW5nIGFsb25lKScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1Nwb3Qgb24hIEhlcm9lcyB3aXRoIHplcm8gdnVsbmVyYWJpbGl0eSBvciB0ZWFtd29yayBmZWVsIGxpa2UgY2FyZGJvYXJkIGN1dG91dHMgaW5zdGVhZCBvZiByZWFsIGxlYWRlcnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndmlsbGFpbicsXG4gICAgICAgICAgICBsYWJlbDogJ1NlY3JldCBWaWxsYWluIFR3aXN0IChiZXRyYXlzIHRoZSBzaGlwIGluIEFjdCAyKScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdOb3QgcXVpdGVcdTIwMTRjaGVjayBEcmFmdCAxIGFnYWluLiBTaGUgaXNuXFwndCBhIHZpbGxhaW47IHNoZVxcJ3Mgd3JpdHRlbiBhcyB1bnJlYWxpc3RpY2FsbHkgZmxhd2xlc3MgYW5kIGlzb2xhdGVkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2NvbWljJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ2x1bXN5IENvbWljIFJlbGllZiAodHJpcHMgb3ZlciBidXR0b25zIGZvciBsYXVnaHMpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0Nsb3NlIGxvb2shIFRoYXRcXCdzIGEgZGlmZmVyZW50IHRyb3BlLiBSYXluYVxcJ3MgaXNzdWUgaXMgYWN0aW5nIG92ZXJseSBzdG9pYyBhbmQgbmV2ZXIgcmVseWluZyBvbiBoZXIgY3Jldy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRyYWl0czoge1xuICAgICAgICAgIG1vdGl2YXRpb246IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdyYXluYS1tLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdtb3RpdmF0aW9uJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdXaW4gU29sbyBHbG9yeScsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQ2hhc2VzIG1lZGFscyBhbG9uZSBqdXN0IHRvIHByb3ZlIHNoZSBpcyB0aGUgdG91Z2hlc3QgcGlsb3QgaW4gc3BhY2UuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiAxMCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogNCxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNSxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ1JheW5hIGZlbHQgYSBsaXR0bGUgZ2VuZXJpY1x1MjAxNGxpa2UgZXZlcnkgb3RoZXIgYWN0aW9uIGNhcHRhaW4uJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncmF5bmEtbS1hdXRoJyxcbiAgICAgICAgICAgICAgc2xvdDogJ21vdGl2YXRpb24nLFxuICAgICAgICAgICAgICB0aXRsZTogJ0JyaW5nIEV2ZXJ5IENyZXcgTWVtYmVyIEhvbWUnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0NoYXJ0cyBzYWZlciByb3V0ZXMgc28gZXhwbG9yYXRpb24gbmV2ZXIgY29zdHMgaGVyIHRlYW0gdGhlaXIgY3VyaW9zaXR5IG9yIHNhZmV0eS4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogZmFsc2UsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiAzNCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMTQsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDE0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnSSBpbW1lZGlhdGVseSByb290ZWQgZm9yIENhcHQuIFJheW5hIGJlY2F1c2Ugc2hlIGdlbnVpbmVseSBjYXJlcyBhYm91dCBoZXIgY3JldyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGZsYXdHcm93dGg6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdyYXluYS1mLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdaZXJvIEZsYXdzIFdoYXRzb2V2ZXInLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ05ldmVyIG1ha2VzIGEgbWlzdGFrZSBhbmQgbGVjdHVyZXMgZXZlcnlvbmUgZWxzZSB3aGVuIHRoaW5ncyBnbyB3cm9uZy4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdXaXRob3V0IGFueSByZWFsIHN0cnVnZ2xlLCBSYXluYVxcJ3Mgc2NlbmVzIGhhZCBubyB0ZW5zaW9uLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3JheW5hLWYtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdPdmVyLUNvbnRyb2xzIEFmdGVyIFBhc3QgU2NhcmUnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1N0cnVnZ2xlcyB0byBkZWxlZ2F0ZSBhZnRlciBhbiBvbGQgbWlzc2lvbiB3ZW50IHNpZGV3YXlzLCB0aGVuIGxlYXJucyB0byB0cnVzdCBoZXIgY3Jld1xcJ3MganVkZ21lbnQuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE1LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxMyxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnbGl2ZWQnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnV2F0Y2hpbmcgUmF5bmEgbGVhcm4gdG8gdHJ1c3QgaGVyIHRlYW0gd2FzIHRoZSBlbW90aW9uYWwgaGVhcnQgb2YgdGhlIG1vdmllIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgYXV0aGVudGljRGV0YWlsOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncmF5bmEtZC1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdHZW5lcmljIFNwYWNlIFNsYW5nJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdSZXBlYXRzIHN0aWZmIHNjaS1maSBjYXRjaHBocmFzZXMgd2l0aCBubyBwZXJzb25hbCBoaXN0b3J5LicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiB0cnVlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogOCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogNCxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0hlciBkaWFsb2d1ZSBzb3VuZGVkIGNvcGllZCBmcm9tIGFuIG9sZCBzY2ktZmkgbWFudWFsLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3JheW5hLWQtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdhdXRoZW50aWNEZXRhaWwnLFxuICAgICAgICAgICAgICB0aXRsZTogJ0dyYW5kbW90aGVyXFwncyBTdGFyLUNoYXJ0IENvbXBhc3MnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0tlZXBzIGhlciBhYnVlbGFcXCdzIGNvYXN0YWwgbmF2aWdhdGlvbiBub3RlYm9vayBiZXNpZGUgdGhlIGhvbG9ncmFwaGljIGhlbG0uJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzIsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDEzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnY3VsdHVyYWwnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnVGhhdCBkZXRhaWwgd2l0aCBoZXIgYWJ1ZWxhXFwncyBuYXZpZ2F0aW9uIG5vdGVib29rIG1hZGUgaGVyIGZlZWwgc28gcmVhbCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b2J5JyxcbiAgICAgICAgbmFtZTogJ1RvYnkgXCJTcGFya3NcIiBQYXJrJyxcbiAgICAgICAgcm9sZTogJ0NoaWVmIEFlcm9zcGFjZSBFbmdpbmVlcicsXG4gICAgICAgIHBvcnRyYWl0OiAnYXNzZXRzL3BvcnRyYWl0cy90b2J5LnBuZycsXG4gICAgICAgIGFjY2VudENvbG9yOiAnI2UwOTEyNCcsXG4gICAgICAgIGZsYXRTdW1tYXJ5OlxuICAgICAgICAgICdEcmFmdCAxOiBFeGlzdHMgb25seSB0byB0cmlwIG92ZXIgY2FibGVzLCBwYW5pYyBkdXJpbmcgZGFuZ2VyLCBhbmQgY3JhY2sgZ29vZnkgam9rZXMgd2hpbGUgdGhlIGNhcHRhaW4gZG9lcyB0aGUgcmVhbCB3b3JrLicsXG4gICAgICAgIGZsYXRUcm9wZU5hbWU6ICdUaGUgQnVtYmxpbmcgQ29taWMgU2lkZWtpY2snLFxuICAgICAgICBhdWRpdFByb21wdDogJ1doYXQgZmxhdCBjbGljaFx1MDBFOSBpcyBsaW1pdGluZyBUb2J5IGluIERyYWZ0IDE/JyxcbiAgICAgICAgYXVkaXRDaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzaWRla2ljaycsXG4gICAgICAgICAgICBsYWJlbDogJ0J1bWJsaW5nIENvbWljIFNpZGVraWNrIChvbmx5IGpva2VzICYgbWlzdGFrZXMsIG5vIHJlYWwgc2tpbGwpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnRXhhY3RseSEgSHVtb3IgaXMgZ3JlYXQsIGJ1dCByZWR1Y2luZyBhIGNoYXJhY3RlciB0byBhIHB1bmNobGluZSBzdHJpcHMgYXdheSB0aGVpciBjb21wZXRlbmNlIGFuZCBhZ2VuY3kuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbWVudG9yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ3J5cHRpYyBBbmNpZW50IE1lbnRvciAoc3BlYWtzIG9ubHkgaW4gcmlkZGxlcyknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnTm90IHF1aXRlXHUyMDE0VG9ieSBpcyB3cml0dGVuIGFzIHRoZSBjbHVtc3kgbGF1Z2gtdHJhY2sgcmF0aGVyIHRoYW4gYSBteXN0ZXJpb3VzIHNhZ2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndHljb29uJyxcbiAgICAgICAgICAgIGxhYmVsOiAnR3JlZWR5IENvcnBvcmF0ZSBSaXZhbCAoc2Fib3RhZ2VzIHRoZSBsYXVuY2gpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0xvb2sgY2xvc2VseSBhdCBEcmFmdCAxOiBUb2J5IGlzIG9uIHRoZSBjcmV3LCBqdXN0IHJlZHVjZWQgdG8gZ29vZnkgc2xhcHN0aWNrLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdHJhaXRzOiB7XG4gICAgICAgICAgbW90aXZhdGlvbjogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3RvYnktbS1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnVGFnIEFsb25nIGZvciBTbmFja3MnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0hhcyBubyByZWFsIGdvYWwgZXhjZXB0IGNvbXBsYWluaW5nIGFib3V0IHNwYWNlIHJhdGlvbnMuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA1LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnVG9ieVxcJ3Mgc25hY2sgam9rZXMgZ290IG9sZCBhZnRlciBmaXZlIG1pbnV0ZXMuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAndG9ieS1tLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnQnVpbGQgQ2xlYW4gSW9uLVNoaWVsZCBUZWNoJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdEZXNpZ25zIGEgemVyby13YXN0ZSBzaGllbGQgc28gc2hpcHMgY2FuIHN0dWR5IG5lYnVsYWUgd2l0aG91dCBoYXJtaW5nIHNwYWNlIGVjb3N5c3RlbXMuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ1RvYnkgaW52ZW50aW5nIHRoZSBlY28tZnJpZW5kbHkgc2hpZWxkIGdhdmUgaGltIHJlYWwgYWdlbmN5IGluIHRoZSBjbGltYXghJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBmbGF3R3Jvd3RoOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAndG9ieS1mLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdBbHdheXMgQ2x1bXN5IGZvciBMYXVnaHMnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0Ryb3BzIHRvb2xzIGV2ZXJ5IHNjZW5lIGFuZCBuZXZlciBncm93cyBtb3JlIGNvbmZpZGVudC4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdJdCBmZWx0IHVuZmFpciB0aGF0IFRvYnkgd2FzIGFsd2F5cyB0aGUgYnV0dCBvZiBldmVyeSBqb2tlLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3RvYnktZi1hdXRoJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2ZsYXdHcm93dGgnLFxuICAgICAgICAgICAgICB0aXRsZTogJ1VzZXMgSHVtb3IgdG8gSGlkZSBJbXBvc3RvciBOZXJ2ZXMnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0NyYWNrcyBqb2tlcyB0byBjYWxtIHRoZSBjcmV3IHdoZW4gaGUgZG91YnRzIGhpcyBvd24gaWRlYXNcdTIwMTR1bnRpbCBoZSBzcGVha3MgdXAgdG8gc2F2ZSB0aGUgc2hpcC4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogZmFsc2UsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiAzNCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMTUsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDE0LFxuICAgICAgICAgICAgICByZXF1aXJlc0NvbnN1bHRhbnQ6ICdsaXZlZCcsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdUb2J5IGJlaW5nIGJvdGggZ2VudWluZWx5IGZ1bm55IEFORCBhIGJyaWxsaWFudCBlbmdpbmVlciB3YXMgYXdlc29tZSEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGF1dGhlbnRpY0RldGFpbDogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3RvYnktZC1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdHZW5lcmljIFRlY2ggQmFiYmxlJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdKdXN0IHNheXMgXCJyZXZlcnNpbmcgcG9sYXJpdHkhXCIgd2l0aG91dCBwZXJzb25hbGl0eS4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDEwLFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiA0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnSGlzIGVuZ2luZWVyaW5nIGxpbmVzIGZlbHQgY29weS1wYXN0ZWQuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAndG9ieS1kLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdCdXNhbiBTaGlweWFyZCBUaW5rZXJpbmcgUm9vdHMnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0xlYXJuZWQgY3JlYXRpdmUgcHJvYmxlbS1zb2x2aW5nIGZpeGluZyBmaXNoaW5nLWJvYXQgbW90b3JzIHdpdGggaGlzIHVuY2xlIGluIEJ1c2FuLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDMyLFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxMyxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTQsXG4gICAgICAgICAgICAgIHJlcXVpcmVzQ29uc3VsdGFudDogJ2N1bHR1cmFsJyxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ1RoZSBiYWNrc3RvcnkgYWJvdXQgZml4aW5nIGJvYXQgbW90b3JzIGdhdmUgVG9ieSByZWFsIHdhcm10aCBhbmQgb3JpZ2luYWxpdHkuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYW1hcmEnLFxuICAgICAgICBuYW1lOiAnRHIuIEFtYXJhIE9rYWZvcicsXG4gICAgICAgIHJvbGU6ICdMZWFkIEFzdHJvYmlvbG9naXN0JyxcbiAgICAgICAgcG9ydHJhaXQ6ICdhc3NldHMvcG9ydHJhaXRzL2FtYXJhLnBuZycsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzdiNGNhMCcsXG4gICAgICAgIGZsYXRTdW1tYXJ5OlxuICAgICAgICAgICdEcmFmdCAxOiBBcHBlYXJzIGJyaWVmbHkgb24gdGhlIGJyaWRnZSB0byBleHBsYWluIGFsaWVuIHNjaWVuY2UgaW4gdHdvIGxpbmVzLCB0aGVuIHZhbmlzaGVzIHdoaWxlIG90aGVycyBtYWtlIGV2ZXJ5IGJpZyBjaG9pY2UuJyxcbiAgICAgICAgZmxhdFRyb3BlTmFtZTogJ0V4cG9zaXRpb24tT25seSBUb2tlbiBFeHBlcnQnLFxuICAgICAgICBnbG9zc2FyeU9uT3BlbjogJ3Rva2VuaXNtJyxcbiAgICAgICAgYXVkaXRQcm9tcHQ6ICdXaGljaCByZXByZXNlbnRhdGlvbiBpc3N1ZSBpcyBob2xkaW5nIERyLiBBbWFyYSBiYWNrIGluIERyYWZ0IDE/JyxcbiAgICAgICAgYXVkaXRDaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdleHBvc2l0aW9uJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRXhwb3NpdGlvbi1Pbmx5IFRva2VuIEV4cGVydCAoZXhwbGFpbnMgZmFjdHMsIHplcm8gc3RvcnkgY2hvaWNlcyknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdHcmVhdCBjYXRjaCEgR2l2aW5nIGEgY2hhcmFjdGVyIGFuIGltcHJlc3NpdmUgdGl0bGUgd2l0aG91dCByZWFsIHN0b3J5IGFnZW5jeSBpcyBhIGNsYXNzaWMgZXhhbXBsZSBvZiB0b2tlbmlzbS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdidWxseScsXG4gICAgICAgICAgICBsYWJlbDogJ0hpZ2ggU2Nob29sIE1lYW4gUml2YWwgKHN0YXJ0cyBoYWxsd2F5IHJ1bW9ycyknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnV3JvbmcgZ2VucmUhIENoZWNrIGhvdyBEcmFmdCAxIHNpZGVsaW5lcyBBbWFyYSBhZnRlciBzaGUgZGVsaXZlcnMgc2NpZW5jZSBmYWN0cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyZXRpcmVkJyxcbiAgICAgICAgICAgIGxhYmVsOiAnR3J1bXB5IFJldGlyZWQgT2ZmaWNlciAocmVmdXNlcyBtb2Rlcm4gdG9vbHMpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ05vdCBxdWl0ZVx1MjAxNEFtYXJhIGlzIHNpZGVsaW5lZCBpbnRvIGp1c3QgZGVsaXZlcmluZyBleHBvc2l0aW9uIGluc3RlYWQgb2YgZHJpdmluZyB0aGUgcGxvdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRyYWl0czoge1xuICAgICAgICAgIG1vdGl2YXRpb246IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdhbWFyYS1tLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdtb3RpdmF0aW9uJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdSZWFkIFNjYW5uZXIgT3V0cHV0cycsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnU3RhbmRzIG5lYXIgYSBjb25zb2xlIHJlcGVhdGluZyB3YXJuaW5nIHBlcmNlbnRhZ2VzLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiB0cnVlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogOCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMyxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0RyLiBBbWFyYSBkZXNlcnZlZCB3YXkgbW9yZSB0byBkbyB0aGFuIHJlYWRpbmcgY29tcHV0ZXIgc2NyZWVucy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdhbWFyYS1tLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnUHJvdGVjdCB0aGUgTGl2aW5nIE5lYnVsYScsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQ2hhbGxlbmdlcyB0aGUgY3Jld1xcJ3Mgcmlza3kgc2hvcnRjdXQgdG8gcHJvdmUgdGhlIG5lYnVsYSBpcyBhIGxpdmluZyBlY29zeXN0ZW0gd29ydGggcHJlc2VydmluZy4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogZmFsc2UsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiAzNCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMTUsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDE0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnRHIuIEFtYXJhIHN0YW5kaW5nIHVwIGZvciB0aGUgYWxpZW4gZWNvc3lzdGVtIG1hZGUgdGhlIHBsb3QgdHdpY2UgYXMgZXhjaXRpbmchJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBmbGF3R3Jvd3RoOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYW1hcmEtZi1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnZmxhd0dyb3d0aCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnQ29sZCBSb2JvdGljIEdlbml1cycsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnU2hvd3MgemVybyBlbW90aW9uIGFuZCB0YWxrcyBsaWtlIGFuIGVuY3ljbG9wZWRpYS4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdTaGUgZmVsdCBsaWtlIGEgd2Fsa2luZyB0ZXh0Ym9vayBpbnN0ZWFkIG9mIGEgcGVyc29uLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2FtYXJhLWYtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdJbXBhdGllbnQgd2l0aCBCdXJlYXVjcmFjeScsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnU29tZXRpbWVzIHJ1c2hlcyBhaGVhZCB0byBwcm90ZWN0IHNhbXBsZXMsIHRoZW4gbGVhcm5zIGhvdyBjbGVhciBzdG9yeXRlbGxpbmcgd2lucyBhbGxpZXMuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNCxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnbGl2ZWQnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnU2VlaW5nIGEgcGFzc2lvbmF0ZSBzY2llbnRpc3Qgd2hvIGFsc28gaGFzIHRvIHdpbiBwZW9wbGUgb3ZlciBmZWx0IHN1cGVyIGF1dGhlbnRpYy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGF1dGhlbnRpY0RldGFpbDogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2FtYXJhLWQtY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2F1dGhlbnRpY0RldGFpbCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnUGxhaW4gV2hpdGUgTGFiIENvYXQnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ05vIHBlcnNvbmFsIGhvYmJpZXMsIHNrZXRjaGVzLCBvciB2b2ljZSBvdXRzaWRlIHdvcmsuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiAxMCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogNCxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ1dlIGJhcmVseSBsZWFybmVkIGFueXRoaW5nIHBlcnNvbmFsIGFib3V0IERyLiBBbWFyYS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdhbWFyYS1kLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdGaWVsZC1Ta2V0Y2ggQm90YW5pY2FsIEpvdXJuYWwnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0hhbmQtcGFpbnRzIGFsaWVuIHNwb3JlcyBhbG9uZ3NpZGUgbWVkaWNpbmFsIHBsYW50cyBmcm9tIGhlciBMYWdvcyBjaGlsZGhvb2QgZ2FyZGVuLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDMyLFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxNCxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTQsXG4gICAgICAgICAgICAgIHJlcXVpcmVzQ29uc3VsdGFudDogJ2N1bHR1cmFsJyxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0tpZHMgaW4gb3VyIGZvY3VzIGdyb3VwIExPVkVEIGhlciBoYW5kLXBhaW50ZWQgc3BhY2UgYm90YW55IGpvdXJuYWwhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmVsbGZsb3dlci1oaWdoJyxcbiAgICBlcGlzb2RlTGFiZWw6ICdQcm9qZWN0IDIgb2YgMyBcdTIwMjIgSGlnaCBTY2hvb2wgRHJhbWEnLFxuICAgIHRpdGxlOiAnQmVsbGZsb3dlciBIaWdoJyxcbiAgICBnZW5yZTogJ0NvbWluZy1vZi1BZ2UgRHJhbWEnLFxuICAgIHN0dWRpbzogJ1N1bmJlYW0gUGljdHVyZXMnLFxuICAgIGxvZ2xpbmU6XG4gICAgICAnV2hlbiB0aGUgZGlzdHJpY3QgdGhyZWF0ZW5zIHRvIGNsb3NlIHRoZSBzY2hvb2wgYXJ0cyB3aW5nLCB0aHJlZSBzdHVkZW50cyBmcm9tIGRpZmZlcmVudCBjbGlxdWVzIG11c3QgdGVhbSB1cFx1MjAxNGlmIHRoZSBzY3JpcHQgc3RvcHMgYm94aW5nIHRoZW0gaW50byB0ZWVuIHN0ZXJlb3R5cGVzLicsXG4gICAgYnVkZ2V0OiA0LFxuICAgIHBhc3NUaHJlc2hvbGQ6IDc4LFxuICAgIGV4ZWNPYmplY3Rpb246XG4gICAgICAnTGlzdGVuIGtpZCwgdGVlbiBtb3ZpZXMgYXJlIHNpbXBsZSEgR2l2ZSBtZSBhIG1lYW4gY2hlZXJsZWFkZXIsIGEgYnJvb2RpbmcgcmViZWwgZHJvcG91dCwgYW5kIGEgc2h5IGdsYXNzZXMtd2VhcmluZyBuZXJkLiBFdmVyeSB0ZWVuIG1vdmllIHNpbmNlIHRoZSAxOTgwcyBkb2VzIGl0IScsXG4gICAgZXhlY1dpbkxpbmU6XG4gICAgICAnVW5iZWxpZXZhYmxlISBUZWVuIGZvY3VzIGdyb3VwcyBnYXZlIHRoaXMgYSBzdGFuZGluZyBvdmF0aW9uIGJlY2F1c2UgdGhlIGNoYXJhY3RlcnMgZmVsdCBsaWtlIGFjdHVhbCBzdHVkZW50cyEgR1JFRU5MSUdIVCBCZWxsZmxvd2VyIEhpZ2ghJyxcbiAgICBleGVjUmVqZWN0TGluZTpcbiAgICAgICdTdHVkZW50cyBpbiB0aGUgdGVzdCBzY3JlZW5pbmcgcm9sbGVkIHRoZWlyIGV5ZXMgYXQgdGhlIHNjaG9vbC1jbGlxdWUgY2xpY2hcdTAwRTlzLiBSZXdvcmsgdGhlIHN0b3J5Ym9hcmQgd2l0aCBhIFlvdXRoIEFkdmlzb3Igb3IgQ28tV3JpdGVyIScsXG4gICAgY2hhcmFjdGVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NobG9lJyxcbiAgICAgICAgbmFtZTogJ0NobG9lIFZhbmNlJyxcbiAgICAgICAgcm9sZTogJ1ZhcnNpdHkgQ2hlZXIgQ2FwdGFpbicsXG4gICAgICAgIHBvcnRyYWl0OiAnYXNzZXRzL3BvcnRyYWl0cy9jaGxvZS5wbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogJyNkOTU3NTcnLFxuICAgICAgICBmbGF0U3VtbWFyeTpcbiAgICAgICAgICAnRHJhZnQgMTogU2hhbGxvdyBxdWVlbi1iZWUgd2hvIGdvc3NpcHMgaW4gdGhlIGhhbGx3YXkgYW5kIGNhcmVzIG9ubHkgYWJvdXQgcHJvbSBjcm93bnMuJyxcbiAgICAgICAgZmxhdFRyb3BlTmFtZTogJ1RoZSBTaGFsbG93IE1lYW4gQ2hlZXJsZWFkZXInLFxuICAgICAgICBhdWRpdFByb21wdDogJ1doaWNoIHRpcmVkIHRlZW4tbW92aWUgc3RlcmVvdHlwZSB0cmFwcyBDaGxvZSBpbiBEcmFmdCAxPycsXG4gICAgICAgIGF1ZGl0Q2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbWVhbi1naXJsJyxcbiAgICAgICAgICAgIGxhYmVsOiAnU2hhbGxvdyBNZWFuIFBvcHVsYXIgR2lybCAoemVybyBraW5kbmVzcyBvciBpbm5lciBwcmVzc3VyZSknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdSaWdodCEgVGVlbiBtZWRpYSBvZnRlbiBwaXRzIGdpcmxzIGFnYWluc3QgZWFjaCBvdGhlciB3aXRoIGZsYXQgXCJtZWFuIHBvcHVsYXJcIiBsYWJlbHMgaW5zdGVhZCBvZiBzaG93aW5nIHJlYWwgcHJlc3N1cmVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2hhY2tlcicsXG4gICAgICAgICAgICBsYWJlbDogJ0Jhc2VtZW50IFRlY2ggR2VuaXVzIChuZXZlciBsZWF2ZXMgYSBkYXJrIHJvb20pJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0xvb2sgYXQgRHJhZnQgMTogQ2hsb2UgaXMgYm94ZWQgaW50byB0aGUgXCJzaGFsbG93IHF1ZWVuLWJlZVwiIHN0ZXJlb3R5cGUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZGV0ZWN0aXZlJyxcbiAgICAgICAgICAgIGxhYmVsOiAnSGFyZGJvaWxlZCBMb25lIERldGVjdGl2ZSAod29ya3Mgb3V0c2lkZSB0aGUgbGF3KScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGF0XFwncyBhIG15c3RlcnkgY2xpY2hcdTAwRTlcdTIwMTRoZXJlIENobG9lIGlzIHN0dWNrIGluIGEgaGlnaC1zY2hvb2wgcG9wdWxhcml0eSBzdGVyZW90eXBlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdHJhaXRzOiB7XG4gICAgICAgICAgbW90aXZhdGlvbjogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2NobG9lLW0tY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ21vdGl2YXRpb24nLFxuICAgICAgICAgICAgICB0aXRsZTogJ1Byb3RlY3QgSGVyIFBvcHVsYXJpdHkgUmFuaycsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnT25seSBjYXJlcyBhYm91dCBzdGF5aW5nIGF0IHRoZSB0b3Agb2YgdGhlIGx1bmNocm9vbSBoaWVyYXJjaHkuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnV2VcXCd2ZSBzZWVuIHRoZSBcIm9ic2Vzc2VkIHdpdGggcG9wdWxhcml0eVwiIGNoZWVybGVhZGVyIGEgaHVuZHJlZCB0aW1lcy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdjaGxvZS1tLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnS2VlcCBIZXIgVGVhbSAmIEZhbWlseSBBZmxvYXQnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ09yZ2FuaXplcyBhIGNvbW11bml0eSBzaG93Y2FzZSB0byBzYXZlIHRoZSBhcnRzIHdpbmcgd2hlcmUgaGVyIHNxdWFkIHByYWN0aWNlcyBjaG9yZW9ncmFwaHkuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0NobG9lIHVzaW5nIGhlciBsZWFkZXJzaGlwIHNraWxscyB0byB1bml0ZSB0aGUgc2Nob29sIGZlbHQgU08gcmVmcmVzaGluZyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGZsYXdHcm93dGg6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdjaGxvZS1mLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdTdGF5cyBQZXR0eSBVbnRpbCB0aGUgRW5kJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdOZXZlciBhcG9sb2dpemVzIG9yIHJlZmxlY3RzIG9uIGhvdyBzaGUgdHJlYXRzIGNsYXNzbWF0ZXMuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnQ2hsb2UgZmVsdCBsaWtlIGEgY2FydG9vbiB2aWxsYWluIHJhdGhlciB0aGFuIGEgcmVhbCB0ZWVuYWdlci4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdjaGxvZS1mLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnZmxhd0dyb3d0aCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnSGlkZXMgQnVybm91dCBCZWhpbmQgUGVyZmVjdGlvbicsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQWN0cyBwcmlja2x5IGJlY2F1c2Ugc2hlXFwncyBleGhhdXN0ZWQganVnZ2xpbmcgcHJhY3RpY2UgYW5kIGZhbWlseSBzaGlmdHNcdTIwMTR0aGVuIGxlYXJucyB0byBhc2sgZm9yIGhlbHAuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE1LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNCxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAneW91dGgnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnSGlnaCBzY2hvb2xlcnMgaW4gdGhlIGZvY3VzIGdyb3VwIHRvdGFsbHkgcmVsYXRlZCB0byBDaGxvZSBoaWRpbmcgaGVyIHN0cmVzcyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGF1dGhlbnRpY0RldGFpbDogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2NobG9lLWQtY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2F1dGhlbnRpY0RldGFpbCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnT2JzZXNzZWQgd2l0aCBNaXJyb3IgQ2hlY2tzJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdPbmx5IHRhbGtzIGFib3V0IHNob2VzIGFuZCBnb3NzaXAuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnSGVyIGhvYmJpZXMgZmVsdCBjb21wbGV0ZWx5IG9uZS1kaW1lbnNpb25hbC4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdjaGxvZS1kLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICc1IEFNIEZhbWlseSBCYWtlcnkgU291cmRvdWdoJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdXYWtlcyB1cCBiZWZvcmUgZGF3biB0byBrbmVhZCBkb3VnaCBhdCBoZXIgcGFyZW50c1xcJyBuZWlnaGJvcmhvb2QgYmFrZXJ5IGFuZCBicmluZ3Mgd2FybSByb2xscyB0byByZWhlYXJzYWwuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzIsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnbGl2ZWQnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnVGhlIGZsb3VyIHNtdWRnZSBhbmQgNSBBTSBiYWtlcnkgZGV0YWlsIGdhdmUgQ2hsb2UgaW5zdGFudCBoZWFydCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtYXRlbycsXG4gICAgICAgIG5hbWU6ICdNYXRlbyBDcnV6JyxcbiAgICAgICAgcm9sZTogJ1N0dWRlbnQgTXVyYWxpc3QnLFxuICAgICAgICBwb3J0cmFpdDogJ2Fzc2V0cy9wb3J0cmFpdHMvbWF0ZW8ucG5nJyxcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjYzk2YTJiJyxcbiAgICAgICAgZmxhdFN1bW1hcnk6XG4gICAgICAgICAgJ0RyYWZ0IDE6IFdlYXJzIGEgbGVhdGhlciBqYWNrZXQsIHNraXBzIGNsYXNzLCBhbmQgc2Nvd2xzIGF0IHRlYWNoZXJzIGp1c3QgdG8gbG9vayBcImVkZ3lcIiB3aXRoIG5vIGJhY2tzdG9yeS4nLFxuICAgICAgICBmbGF0VHJvcGVOYW1lOiAnVGhlIEFuZ3J5IFJlYmVsbGlvdXMgRHJvcG91dCcsXG4gICAgICAgIGF1ZGl0UHJvbXB0OiAnV2hpY2ggaGFybWZ1bCBzdGVyZW90eXBlIGlzIGZsYXR0ZW5pbmcgTWF0ZW8gaW4gRHJhZnQgMT8nLFxuICAgICAgICBhdWRpdENob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3JlYmVsJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQW5ncnkgUmViZWxsaW91cyBEcm9wb3V0IChhZ2dyZXNzaXZlIHdpdGggbm8gcmVhbCBkcmVhbXMgb3IgY2FyZSknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdZZXMhIExhYmVsaW5nIGNyZWF0aXZlIG9yIHdvcmtpbmctY2xhc3MgdGVlbnMgYXMgXCJhbmdyeSB0cm91YmxlbWFrZXJzXCIgaWdub3JlcyB0aGVpciByZWFsIHJlc3BvbnNpYmlsaXRpZXMgYW5kIHRhbGVudC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICduZXJkeScsXG4gICAgICAgICAgICBsYWJlbDogJ092ZXJhY2hpZXZpbmcgQ2xhc3MgUHJlc2lkZW50IChvYnNlc3NlZCB3aXRoIHRlc3Qgc2NvcmVzKScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdOb3QgcXVpdGVcdTIwMTREcmFmdCAxIHBhaW50cyBNYXRlbyBhcyBhbiBhbmdyeSBzbGFja2VyIHJhdGhlciB0aGFuIGFuIG92ZXJhY2hpZXZlci4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyb3lhbHR5JyxcbiAgICAgICAgICAgIGxhYmVsOiAnU3BvaWxlZCBSaWNoIEhlaXIgKHRocm93cyBsYXZpc2ggcGFydGllcyknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnQ2hlY2sgRHJhZnQgMSBhZ2FpbjogTWF0ZW8gaXMgYm94ZWQgaW50byB0aGUgXCJhbmdyeSByZWJlbGxpb3VzIGRyb3BvdXRcIiBjbGljaFx1MDBFOS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRyYWl0czoge1xuICAgICAgICAgIG1vdGl2YXRpb246IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdtYXRlby1tLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdtb3RpdmF0aW9uJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdCcmVhayBSdWxlcyBKdXN0IEJlY2F1c2UnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1BpY2tzIGZpZ2h0cyB3aXRoIHRoZSBwcmluY2lwYWwgZm9yIG5vIGNsZWFyIHJlYXNvbi4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdNYXRlbyBoYWQgbm8gcmVhbCByZWFzb24gdG8gYmUgbWFkIGFsbCB0aGUgdGltZS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdtYXRlby1tLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnU2F2ZSB0aGUgQ29tbXVuaXR5IE11cmFsIFdpbmcnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0xlYWRzIGEgbmVpZ2hib3Job29kIG11cmFsIGV4aGliaXRpb24gdG8gcHJvdmUgdGhlIGFydHMgd2luZyBpbnNwaXJlcyB5b3VuZ2VyIGtpZHMgbGlrZSBoaXMgc2lzdGVyLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDM0LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdNYXRlbyBmaWdodGluZyBmb3IgdGhlIGNvbW11bml0eSBhcnQgd2luZyBtYWRlIGhpbSBteSBmYXZvcml0ZSBjaGFyYWN0ZXIhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBmbGF3R3Jvd3RoOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnbWF0ZW8tZi1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnZmxhd0dyb3d0aCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnUmVmdXNlcyBBbGwgQWR2aWNlJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdTdGF5cyBicm9vZGluZyBhbmQgZGlzdGFudCB0aHJvdWdoIHRoZSBlbnRpcmUgZmlsbS4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdIZSBuZXZlciBhY3R1YWxseSBncmV3IG9yIGNoYW5nZWQgYnkgdGhlIGVuZGluZy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdtYXRlby1mLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnZmxhd0dyb3d0aCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnQXNzdW1lcyBBZHVsdHMgV29uXFwndCBMaXN0ZW4nLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0V4cGVjdHMgZG9vcnMgdG8gY2xvc2Ugb24gaGltLCB0aGVuIGxlYXJucyB0byBwaXRjaCBoaXMgdmlzaW9uIGJvbGRseSB0byB0aGUgc2Nob29sIGJvYXJkLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDM0LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTQsXG4gICAgICAgICAgICAgIHJlcXVpcmVzQ29uc3VsdGFudDogJ2xpdmVkJyxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ1NlZWluZyBNYXRlbyBmaW5kIHRoZSBjb3VyYWdlIHRvIHNwZWFrIGF0IHRoZSBib2FyZCBtZWV0aW5nIGdhdmUgbWUgY2hpbGxzIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgYXV0aGVudGljRGV0YWlsOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnbWF0ZW8tZC1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdHZW5lcmljIE1vb2R5IEdsYXJlJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdKdXN0IGxlYW5zIGFnYWluc3QgbG9ja2VycyBsb29raW5nIHRvdWdoLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiB0cnVlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogOCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMyxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0hlIGZlbHQgbGlrZSBhIHBvc3RlciBwb3NlLCBub3QgYSByZWFsIHRlZW5hZ2VyLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ21hdGVvLWQtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdhdXRoZW50aWNEZXRhaWwnLFxuICAgICAgICAgICAgICB0aXRsZTogJ1dhbGtzIExpdHRsZSBTaXN0ZXIgdG8gQXJ0IENsdWInLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0NhcnJpZXMgaGlzIHNpc3RlclxcJ3Mgd2F0ZXJjb2xvciBib3ggaW4gaGlzIGJhY2twYWNrIGFuZCBwYWludHMgbmVpZ2hib3Job29kIHN0b3JpZXMgdG9nZXRoZXIgb24gd2Vla2VuZHMuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzIsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnY3VsdHVyYWwnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnSGlzIGJvbmQgd2l0aCBoaXMgeW91bmdlciBzaXN0ZXIgYnJva2UgZXZlcnkgdG91Z2gtZ3V5IHN0ZXJlb3R5cGUhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJpeWEnLFxuICAgICAgICBuYW1lOiAnUHJpeWEgTmFpcicsXG4gICAgICAgIHJvbGU6ICdTdHVkZW50IFBvZGNhc3QgSm91cm5hbGlzdCcsXG4gICAgICAgIHBvcnRyYWl0OiAnYXNzZXRzL3BvcnRyYWl0cy9wcml5YS5wbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogJyMzYTViYjUnLFxuICAgICAgICBmbGF0U3VtbWFyeTpcbiAgICAgICAgICAnRHJhZnQgMTogU2l0cyBzaWxlbnRseSBpbiB0aGUgbGlicmFyeSBkb2luZyBldmVyeW9uZVxcJ3MgaG9tZXdvcmssIHRvbyBzaHkgdG8gc3BlYWsgdW50aWwgYSBwb3B1bGFyIHN0dWRlbnQgXCJnaXZlcyBoZXIgYSBtYWtlb3Zlci5cIicsXG4gICAgICAgIGZsYXRUcm9wZU5hbWU6ICdUaGUgVm9pY2VsZXNzIEJvb2tpc2ggTmVyZCcsXG4gICAgICAgIGF1ZGl0UHJvbXB0OiAnV2hpY2ggY2xpY2hcdTAwRTkgaXMgcm9iYmluZyBQcml5YSBvZiBhZ2VuY3kgaW4gRHJhZnQgMT8nLFxuICAgICAgICBhdWRpdENob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3ZvaWNlbGVzcy1uZXJkJyxcbiAgICAgICAgICAgIGxhYmVsOiAnVm9pY2VsZXNzIEJvb2tpc2ggTmVyZCAocXVpZXQgaG9tZXdvcmsgbWFjaGluZSBuZWVkaW5nIGEgbWFrZW92ZXIpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnU3BvdCBvbiEgU21hcnQgc3R1ZGVudHMgZG9uXFwndCBuZWVkIGEgbWFrZW92ZXIgdG8gaGF2ZSBhIHZvaWNlXHUyMDE0dGhleSBkZXNlcnZlIGN1cmlvc2l0eSwgYm9sZG5lc3MsIGFuZCBhZ2VuY3kuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnam9jaycsXG4gICAgICAgICAgICBsYWJlbDogJ0Fycm9nYW50IFN0YXIgQXRobGV0ZSAoaWdub3JlcyBjbGFzc2VzIGZvciB0cm9waGllcyknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnTm90IHF1aXRlXHUyMDE0RHJhZnQgMSBwb3J0cmF5cyBQcml5YSBhcyBhbiBvdmVybHkgcXVpZXQgc3RlcmVvdHlwZSB3YWl0aW5nIHRvIGJlIHJlc2N1ZWQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndHJpY2tzdGVyJyxcbiAgICAgICAgICAgIGxhYmVsOiAnUHJhbmtzdGVyIENsYXNzIENsb3duIChkaXNydXB0cyBldmVyeSBhc3NlbWJseSknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnTG9vayBhdCBEcmFmdCAxIGFnYWluOiBQcml5YSBpcyBzaWxlbmNlZCBpbnRvIHRoZSBcInRpbWlkIGJvb2t3b3JtXCIgY2xpY2hcdTAwRTkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICB0cmFpdHM6IHtcbiAgICAgICAgICBtb3RpdmF0aW9uOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncHJpeWEtbS1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnSnVzdCBHZXQgU3RyYWlnaHQgQVxcJ3MnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1dvcnJpZXMgb25seSBhYm91dCBtZW1vcml6aW5nIGZsYXNoY2FyZHMgaW4gdGhlIGJhY2tncm91bmQuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnUHJpeWEgZmVsdCBsaWtlIGEgYmFja2dyb3VuZCBleHRyYSBpbnN0ZWFkIG9mIGEgY28tbGVhZC4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdwcml5YS1tLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnSW52ZXN0aWdhdGUgdGhlIE1pc3NpbmcgQXJ0cyBCdWRnZXQnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0xhdW5jaGVzIGFuIGludmVzdGlnYXRpdmUgc2Nob29sIHBvZGNhc3QgdGhhdCB1bmNvdmVycyB3aGVyZSB0aGUgZGlzdHJpY3RcXCdzIGFydHMgZnVuZGluZyBhY3R1YWxseSB3ZW50LicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDM0LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdQcml5YVxcJ3MgaW52ZXN0aWdhdGl2ZSBwb2RjYXN0IGRyb3ZlIHRoZSB3aG9sZSBteXN0ZXJ5XHUyMDE0c28gc21hcnQgYW5kIGVtcG93ZXJpbmchJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBmbGF3R3Jvd3RoOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncHJpeWEtZi1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnZmxhd0dyb3d0aCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnTWFnaWNhbGx5IENvbmZpZGVudCBBZnRlciBNYWtlb3ZlcicsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQ2hhbmdlcyBoZXIgb3V0Zml0IG9uY2UgYW5kIHN1ZGRlbmx5IGFsbCBwcm9ibGVtcyB2YW5pc2guJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnVGhlIG1ha2VvdmVyIGNsaWNoXHUwMEU5IHNlbmRzIGEgd2VhayBtZXNzYWdlXHUyMDE0d2Ugd2FudGVkIHJlYWwgZ3Jvd3RoLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3ByaXlhLWYtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdPdmVyLUVkaXRzIEJlZm9yZSBHb2luZyBMaXZlJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdIZXNpdGF0ZXMgdG8gcHVibGlzaCBpbXBlcmZlY3QgZHJhZnRzLCB0aGVuIGxlYXJucyB0aGF0IGhvbmVzdCBqb3VybmFsaXNtIG1hdHRlcnMgbW9yZSB0aGFuIHBlcmZlY3Rpb24uJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAneW91dGgnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnU3R1ZGVudHMgbG92ZWQgc2VlaW5nIFByaXlhIG92ZXJjb21lIHN0YWdlIGZyaWdodCB0aHJvdWdoIHByYWN0aWNlLCBub3QgYSBtYWtlb3ZlciEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGF1dGhlbnRpY0RldGFpbDogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3ByaXlhLWQtY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2F1dGhlbnRpY0RldGFpbCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnQ2FycmllcyBHaWFudCBTdGFjayBvZiBUZXh0Ym9va3MnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ09ubHkgdmlzdWFsIHRyYWl0IGlzIGRyb3BwaW5nIGhlYXZ5IGJvb2tzIGluIHRoZSBoYWxsLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiB0cnVlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogOCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogNCxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0Ryb3BwaW5nIHRleHRib29rcyBpcyBzdWNoIGFuIG92ZXJ1c2VkIHZpc3VhbCBnYWcuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncHJpeWEtZC1hdXRoJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2F1dGhlbnRpY0RldGFpbCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnRElZIENsb3NldCBSZWNvcmRpbmcgQm9vdGgnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1JlY29yZHMgY3Jpc3AgaW50ZXJ2aWV3cyBkcmFwZWQgdW5kZXIgY29sb3JmdWwgcXVpbHRzIGF0IGhvbWUgd2hpbGUgaW50ZXJ2aWV3aW5nIG5laWdoYm9yaG9vZCBlbGRlcnMuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzIsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNCxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnY3VsdHVyYWwnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnVGhlIHF1aWx0IHBvZGNhc3QgYm9vdGggd2FzIHN1Y2ggYSBjaGFybWluZywgcmVsYXRhYmxlIHJlYWwtd29ybGQgZGV0YWlsIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21pZG5pZ2h0LXZlcmlkaWEnLFxuICAgIGVwaXNvZGVMYWJlbDogJ1Byb2plY3QgMyBvZiAzIFx1MjAyMiBHbG9iYWwgTXlzdGVyeScsXG4gICAgdGl0bGU6ICdNaWRuaWdodCBFeHByZXNzIHRvIFZlcmlkaWEnLFxuICAgIGdlbnJlOiAnTXlzdGVyeSBUaHJpbGxlcicsXG4gICAgc3R1ZGlvOiAnU3VuYmVhbSBQaWN0dXJlcycsXG4gICAgbG9nbGluZTpcbiAgICAgICdBIHByaWNlbGVzcyBhc3Ryb2xhYmUgdmFuaXNoZXMgYWJvYXJkIGEgY3Jvc3MtY29udGluZW50YWwgbmlnaHQgdHJhaW4uIFJlZGVzaWduIHRoZSBjbGFzc2ljIHdob2R1bml0IGNhc3Qgc28gZXZlcnkgdm9pY2VcdTIwMTRhbmQgZ2VuZXJhdGlvblx1MjAxNG1hdHRlcnMuJyxcbiAgICBidWRnZXQ6IDQsXG4gICAgcGFzc1RocmVzaG9sZDogODAsXG4gICAgZXhlY09iamVjdGlvbjpcbiAgICAgICdBIHRyYWluIG15c3RlcnkgbmVlZHMgY2xhc3NpYyBub2lyIHRyb3BlcyEgT25lIGJyb29kaW5nIGxvbmUgZGV0ZWN0aXZlLCBhIGNyeXB0aWMgZm9yZWlnbiBpbmZvcm1hbnQgc3BlYWtpbmcgaW4gcmlkZGxlcywgYW5kIGEgY2x1ZWxlc3Mgb2xkIGd1YXJkIGZvciBjb21pYyByZWxpZWYuIERvblxcJ3Qgb3ZlcnRoaW5rIGl0IScsXG4gICAgZXhlY1dpbkxpbmU6XG4gICAgICAnQ3JpdGljcyBhcmUgY2FsbGluZyB0aGlzIHRoZSBzbWFydGVzdCBteXN0ZXJ5IG9mIHRoZSBkZWNhZGUhIEdsb2JhbCBhdWRpZW5jZXMgYXJlIHRocmlsbGVkXHUyMDE0R1JFRU5MSUdIVCBNaWRuaWdodCBFeHByZXNzIHRvIFZlcmlkaWEhJyxcbiAgICBleGVjUmVqZWN0TGluZTpcbiAgICAgICdGb2N1cyBncm91cHMgc3BvdHRlZCBleG90aWNpemVkIGFuZCBhZ2Vpc3QgY2xpY2hcdTAwRTlzIGluIHRoaXMgbXlzdGVyeSBkcmFmdC4gQnJpbmcgaW4gb3VyIEN1bHR1cmFsIGFuZCBHZW5lcmF0aW9ucyBBZHZpc29ycyBhbmQgc2hhcnBlbiB0aGUgY2FzdCEnLFxuICAgIGNoYXJhY3RlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdrZW5qaScsXG4gICAgICAgIG5hbWU6ICdJbnNwZWN0b3IgS2VuamkgU2F0bycsXG4gICAgICAgIHJvbGU6ICdGb3JlbnNpYyBBcmNoaXZlIEluc3BlY3RvcicsXG4gICAgICAgIHBvcnRyYWl0OiAnYXNzZXRzL3BvcnRyYWl0cy9rZW5qaS5wbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogJyMzZjdhNWEnLFxuICAgICAgICBmbGF0U3VtbWFyeTpcbiAgICAgICAgICAnRHJhZnQgMTogQnJvb2RzIGFsb25lIGluIHRoZSByYWluLCBzbmFwcyBhdCBhc3Npc3RhbnRzLCBhbmQgc29sdmVzIGV2ZXJ5dGhpbmcgdGhyb3VnaCBpbXBvc3NpYmxlIHNvbG8gaW50dWl0aW9uLicsXG4gICAgICAgIGZsYXRUcm9wZU5hbWU6ICdUaGUgQnJvb2RpbmcgTG9uZS1Xb2xmIERldGVjdGl2ZScsXG4gICAgICAgIGF1ZGl0UHJvbXB0OiAnV2hpY2ggbXlzdGVyeSBjbGljaFx1MDBFOSBtYWtlcyBJbnNwZWN0b3IgS2VuamkgZmVlbCBzdGFsZSBpbiBEcmFmdCAxPycsXG4gICAgICAgIGF1ZGl0Q2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbG9uZS13b2xmJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQnJvb2RpbmcgTG9uZS1Xb2xmIERldGVjdGl2ZSAocmVmdXNlcyB0ZWFtd29yaywgc25hcHMgYXQgZXZlcnlvbmUpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnRXhhY3RseSEgUmVhbCBpbnZlc3RpZ2F0aW9ucyByZWx5IG9uIGxpc3RlbmluZywgY29sbGFib3JhdGlvbiwgYW5kIHJlc3BlY3RpbmcgcGVvcGxlIHdobyBrbm93IHRoZSBzZXR0aW5nIGJlc3QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2lkZWtpY2snLFxuICAgICAgICAgICAgbGFiZWw6ICdHb29meSBDb21pYyBTaWRla2ljayAoYWNjaWRlbnRhbGx5IGRyb3BzIGNsdWVzKScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdOb3QgcXVpdGVcdTIwMTRLZW5qaSBpcyB3cml0dGVuIGFzIGFuIG92ZXJseSBncnVtcHksIGlzb2xhdGVkIFwibG9uZSB3b2xmLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnY2hlZXInLFxuICAgICAgICAgICAgbGFiZWw6ICdQb3B1bGFyIENhbXB1cyBTdGFyIChvbmx5IGNhcmVzIGFib3V0IHBhcnRpZXMpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0NoZWNrIERyYWZ0IDEgYWdhaW46IEtlbmppIGlzIHRyYXBwZWQgaW4gdGhlIGJyb29kaW5nIGxvbmUtZGV0ZWN0aXZlIGNsaWNoXHUwMEU5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdHJhaXRzOiB7XG4gICAgICAgICAgbW90aXZhdGlvbjogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2tlbmppLW0tY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ21vdGl2YXRpb24nLFxuICAgICAgICAgICAgICB0aXRsZTogJ1Byb3ZlIEhlXFwncyBTbWFydGVyIFRoYW4gRXZlcnlvbmUnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1RyZWF0cyB0aGUgdGhlZnQgbGlrZSBhIHBlcnNvbmFsIGVnbyBjb250ZXN0LicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiB0cnVlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogOCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMyxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0tlbmppIGNhbWUgb2ZmIGFycm9nYW50IGFuZCBoYXJkIHRvIHJvb3QgZm9yLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2tlbmppLW0tYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdtb3RpdmF0aW9uJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdSZXR1cm4gQ3VsdHVyYWwgQXJ0aWZhY3RzIHRvIENvbW11bml0aWVzJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdTcGVjaWFsaXplcyBpbiBtdXNldW0gcmVzdGl0dXRpb24gc28gc3RvbGVuIGhlcml0YWdlIHJldHVybnMgc2FmZWx5IHRvIHRoZSBwZW9wbGUgd2hvIGNoZXJpc2ggaXQuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE1LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0FuIGluc3BlY3RvciBmb2N1c2VkIG9uIHJldHVybmluZyBzdG9sZW4gaGVyaXRhZ2UgZmVsdCBzdXBlciBmcmVzaCBhbmQgbWVhbmluZ2Z1bCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGZsYXdHcm93dGg6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdrZW5qaS1mLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdFbW90aW9ubGVzcyBTdXBlci1HZW5pdXMnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ05ldmVyIG1pc3NlcyBhIGJlYXQgb3IgYWRtaXRzIHdoZW4gaGUgb3Zlcmxvb2tzIGEgY2x1ZS4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdObyBzdXNwZW5zZSB3aGVuIHRoZSBkZXRlY3RpdmUgYWxyZWFkeSBrbm93cyBldmVyeXRoaW5nLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2tlbmppLWYtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdPdmVyLVJlbGllcyBvbiBQYXBlcndvcmsgVW50aWwgTGlzdGVuaW5nJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdJbml0aWFsbHkgdHJ1c3RzIG9mZmljaWFsIG1hbmlmZXN0cyB0b28gbXVjaCwgdGhlbiBzb2x2ZXMgdGhlIGNhc2UgYnkgdHJ1bHkgbGlzdGVuaW5nIHRvIHRyYWluIHN0YWZmLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDM0LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTQsXG4gICAgICAgICAgICAgIHJlcXVpcmVzQ29uc3VsdGFudDogJ2xpdmVkJyxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ1dhdGNoaW5nIEtlbmppIHRlYW0gdXAgd2l0aCB0aGUgY3JldyBpbnN0ZWFkIG9mIGFjdGluZyBzdXBlcmlvciB3YXMgYXdlc29tZSEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGF1dGhlbnRpY0RldGFpbDogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2tlbmppLWQtY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2F1dGhlbnRpY0RldGFpbCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnQnJvb2RzIGluIFNoYWRvd3Mgd2l0aCBDb2xsYXIgVXAnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ09ubHkgcGVyc29uYWxpdHkgdHJhaXQgaXMgc3RhcmluZyBkcmFtYXRpY2FsbHkgb3V0IHdpbmRvd3MuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiA0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnU3RhbmRhcmQgbm9pciBwb3NlIHdpdGggemVybyBodW1hbiB3YXJtdGguJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAna2VuamktZC1hdXRoJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2F1dGhlbnRpY0RldGFpbCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnU2tldGNoZXMgRmxvb3IgUGxhbnMgd2l0aCBUZWEgTm90ZXMnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1NoYXJlcyB0aGVybW9zIGdyZWVuIHRlYSB3aXRoIHdpdG5lc3NlcyB3aGlsZSBza2V0Y2hpbmcgZGV0YWlsZWQsIGNvbG9yLWNvZGVkIGNhcnJpYWdlIHRpbWVsaW5lcy4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogZmFsc2UsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiAzMixcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMTQsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDE0LFxuICAgICAgICAgICAgICByZXF1aXJlc0NvbnN1bHRhbnQ6ICdjdWx0dXJhbCcsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdTaGFyaW5nIHRlYSB3aXRoIHdpdG5lc3NlcyBtYWRlIGhpcyBpbnRlcnZpZXcgc2NlbmVzIGZlZWwgd2FybSBhbmQgY2xldmVyLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ25hZGlhJyxcbiAgICAgICAgbmFtZTogJ05hZGlhIEFsLU1hbnNvb3InLFxuICAgICAgICByb2xlOiAnSGVyaXRhZ2UgQXJ0IENvbnNlcnZhdG9yJyxcbiAgICAgICAgcG9ydHJhaXQ6ICdhc3NldHMvcG9ydHJhaXRzL25hZGlhLnBuZycsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzFkN2E2NCcsXG4gICAgICAgIGZsYXRTdW1tYXJ5OlxuICAgICAgICAgICdEcmFmdCAxOiBMdXJrcyBpbiB2ZWx2ZXQgc2hhZG93cyBzcGVha2luZyBjcnlwdGljIHJpZGRsZXMgYXMgYSBcIm15c3RlcmlvdXMgZXhvdGljIGluZm9ybWFudFwiIHdpdGggbm8gY2xlYXIgcHJvZmVzc2lvbi4nLFxuICAgICAgICBmbGF0VHJvcGVOYW1lOiAnRXhvdGljaXplZCBDcnlwdGljIEluZm9ybWFudCcsXG4gICAgICAgIGF1ZGl0UHJvbXB0OiAnV2hpY2ggaGFybWZ1bCBtZWRpYSB0cm9wZSBpcyByZWR1Y2luZyBOYWRpYSBpbiBEcmFmdCAxPycsXG4gICAgICAgIGF1ZGl0Q2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZXhvdGljJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRXhvdGljaXplZCBDcnlwdGljIEluZm9ybWFudCAodHJlYXRlZCBhcyBteXN0ZXJpb3VzIHByb3AgaW5zdGVhZCBvZiBleHBlcnQpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnU3BvdCBvbiEgVHJlYXRpbmcgY2hhcmFjdGVycyBmcm9tIG90aGVyIHJlZ2lvbnMgYXMgXCJteXN0ZXJpb3VzXCIgb3IgXCJjcnlwdGljXCIgdHVybnMgcmVhbCBwcm9mZXNzaW9uYWxzIGludG8gc3RlcmVvdHlwZXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnY2xvd24nLFxuICAgICAgICAgICAgbGFiZWw6ICdTbGFwc3RpY2sgQ2xhc3MgQ2xvd24gKHRlbGxzIGtub2NrLWtub2NrIGpva2VzKScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdMb29rIGF0IERyYWZ0IDE6IE5hZGlhIGlzIHdyaXR0ZW4gYXMgYSBzaGFkb3d5LCBleG90aWNpemVkIHJpZGRsZS10ZWxsZXIgcmF0aGVyIHRoYW4gYSBjb21lZGlhbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhdGhsZXRlJyxcbiAgICAgICAgICAgIGxhYmVsOiAnT3ZlcmNvbXBldGl0aXZlIENvYWNoICh5ZWxscyBmcm9tIHNpZGVsaW5lcyknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnTm90IHF1aXRlXHUyMDE0Y2hlY2sgaG93IERyYWZ0IDEgaGlkZXMgaGVyIHJlYWwgZXhwZXJ0aXNlIGJlaGluZCBcImNyeXB0aWMgbXlzdGVyeS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdHJhaXRzOiB7XG4gICAgICAgICAgbW90aXZhdGlvbjogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ25hZGlhLW0tY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ21vdGl2YXRpb24nLFxuICAgICAgICAgICAgICB0aXRsZTogJ0Ryb3AgVmFndWUgUmlkZGxlcyBhbmQgVmFuaXNoJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdIYW5kcyB0aGUgZGV0ZWN0aXZlIGEgY3J5cHRpYyBub3RlIGFuZCBkaXNhcHBlYXJzIGZyb20gQWN0IDIuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnV2h5IHdhcyBOYWRpYSBzbyB3ZWlyZGx5IHNlY3JldGl2ZSBpbnN0ZWFkIG9mIGp1c3QgaGVscGluZyBzb2x2ZSB0aGUgdGhlZnQ/JyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnbmFkaWEtbS1hdXRoJyxcbiAgICAgICAgICAgICAgc2xvdDogJ21vdGl2YXRpb24nLFxuICAgICAgICAgICAgICB0aXRsZTogJ0F1dGhlbnRpY2F0ZSAmIFNhZmVndWFyZCB0aGUgQXN0cm9sYWJlJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdUcmFja3MgdGhlIGJyYXNzIGFzdHJvbGFiZSBoZXIgbXVzZXVtIHJlc3RvcmVkLCB1c2luZyBtZXRhbGx1cmd5IGV4cGVydGlzZSB0byBzcG90IHRoZSBmb3JnZWQgZGVjb3kuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzQsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE1LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ05hZGlhIHNwb3R0aW5nIHRoZSBmb3JnZWQgYnJhc3MgZGVjb3kgd2l0aCBzY2llbmNlIHdhcyB0aGUgY29vbGVzdCB0d2lzdCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGZsYXdHcm93dGg6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICduYWRpYS1mLWNsaWNoZScsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdTZWNyZXRpdmUgZm9yIE5vIFJlYXNvbicsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnSGlkZXMgZmFjdHMganVzdCB0byBzdHJldGNoIG91dCB0aGUgbW92aWUgcnVudGltZS4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdIZXIgc2VjcmVjeSBmZWx0IGZvcmNlZCBieSB0aGUgcGxvdCByYXRoZXIgdGhhbiBtb3RpdmF0ZWQuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnbmFkaWEtZi1hdXRoJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2ZsYXdHcm93dGgnLFxuICAgICAgICAgICAgICB0aXRsZTogJ0d1YXJkZWQgQWZ0ZXIgUGFzdCBNdXNldW0gU251YicsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnSGVzaXRhdGVzIHRvIHNoYXJlIGhlciBmaW5kaW5ncyB3aXRoIG91dHNpZGUgaW5zcGVjdG9ycyB1bnRpbCBLZW5qaSBwcm92ZXMgaGUgcmVzcGVjdHMgaGVyIGF1dGhvcml0eS4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogZmFsc2UsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiAzNCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMTUsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDE0LFxuICAgICAgICAgICAgICByZXF1aXJlc0NvbnN1bHRhbnQ6ICdjdWx0dXJhbCcsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdOYWRpYSBlYXJuaW5nIGZ1bGwgcGFydG5lcnNoaXAgaW4gdGhlIGludmVzdGlnYXRpb24gZmVsdCBjb21wbGV0ZWx5IGdyb3VuZGVkLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgYXV0aGVudGljRGV0YWlsOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnbmFkaWEtZC1jbGljaGUnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdHZW5lcmljIE15c3RlcmlvdXMgQ2xvYWsnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1dlYXJzIGEgY2xpY2hcdTAwRTlkIHNoYWRvd3kgZGlzZ3Vpc2Ugd2l0aCBubyBwcm9mZXNzaW9uYWwgdG9vbHMuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IHRydWUsXG4gICAgICAgICAgICAgIGRlcHRoUG9pbnRzOiA4LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAzLFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiA0LFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnVGhlIFwibXlzdGVyaW91cyBzdHJhbmdlclwiIGNvc3R1bWUgZmVsdCBvdXRkYXRlZC4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICduYWRpYS1kLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnYXV0aGVudGljRGV0YWlsJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdQb2NrZXQgQ29uc2VydmF0aW9uIEtpdCAmIENvbXBhc3MnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0NhcnJpZXMgcHJlY2lzaW9uIGJyYXNzIGNhbGlwZXJzIGFuZCBhIGJpbGluZ3VhbCByZXN0b3JhdGlvbiBqb3VybmFsIGZyb20gaGVyIEFtbWFuIGNvbnNlcnZhdGlvbiBsYWIuJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzIsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE0LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnbGl2ZWQnLFxuICAgICAgICAgICAgICBmb2N1c1F1b3RlOiAnR2xvYmFsIHZpZXdlcnMgcHJhaXNlZCB0aGUgcmVhbGlzdGljIG11c2V1bS1jb25zZXJ2YXRpb24gZGV0YWlscyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhcnRodXInLFxuICAgICAgICBuYW1lOiAnQXJ0aHVyIFwiQmlmZlwiIE1pbGxlcicsXG4gICAgICAgIHJvbGU6ICdSZXRpcmVkIFJhaWx3YXkgSGlzdG9yaWFuJyxcbiAgICAgICAgcG9ydHJhaXQ6ICdhc3NldHMvcG9ydHJhaXRzL2FydGh1ci5wbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogJyM3YzVjM2UnLFxuICAgICAgICBmbGF0U3VtbWFyeTpcbiAgICAgICAgICAnRHJhZnQgMTogRGlzbWlzc2VkIGFzIGEgXCJjbHVlbGVzcywgc25vb3ppbmcgb2xkIGd1YXJkXCIgd2hvIGZvcmdldHMgd2hlcmUgaGlzIGtleXMgYXJlIHdoaWxlIHlvdW5nZXIgY2hhcmFjdGVycyBpZ25vcmUgaGltLicsXG4gICAgICAgIGZsYXRUcm9wZU5hbWU6ICdCdW1ibGluZyBTZW5pb3IgQ29taWMgRm9pbCcsXG4gICAgICAgIGdsb3NzYXJ5T25PcGVuOiAnc3RlcmVvdHlwZScsXG4gICAgICAgIGF1ZGl0UHJvbXB0OiAnV2hpY2ggYWdlLWJhc2VkIHN0ZXJlb3R5cGUgaXMgdW5mYWlybHkgZmxhdHRlbmluZyBBcnRodXIgaW4gRHJhZnQgMT8nLFxuICAgICAgICBhdWRpdENob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2FnZWlzdCcsXG4gICAgICAgICAgICBsYWJlbDogJ0J1bWJsaW5nIFNlbmlvciBDb21pYyBGb2lsIChkaXNtaXNzZWQgYXMgY2x1ZWxlc3MgYmVjYXVzZSBvZiBhZ2UpJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnV2VsbCBzcG90dGVkISBBZ2Ugc3RlcmVvdHlwZXMgaGlkZSB0aGUgcmVhbCB3aXNkb20sIHNoYXJwIG1lbW9yeSwgYW5kIGFnZW5jeSBvbGRlciBhZHVsdHMgYnJpbmcgdG8gc3Rvcmllcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd2aWxsYWluJyxcbiAgICAgICAgICAgIGxhYmVsOiAnTWFzdGVybWluZCBIYWNrZXIgKGNvbnRyb2xzIHNhdGVsbGl0ZXMgZnJvbSBhIHdhdGNoKScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdOb3QgcXVpdGVcdTIwMTREcmFmdCAxIGRpc21pc3NlcyBBcnRodXIgYXMgZm9yZ2V0ZnVsIGNvbWljIHJlbGllZiBiZWNhdXNlIG9mIGhpcyBhZ2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncmViZWwnLFxuICAgICAgICAgICAgbGFiZWw6ICdSZWJlbGxpb3VzIFRlZW4gUmFjZXIgKHNuZWFrcyBvbnRvIHRoZSByb29mKScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdDaGVjayBEcmFmdCAxIGFnYWluOiBBcnRodXIgaXMgc3RlcmVvdHlwZWQgYXMgYSBidW1ibGluZyBzZW5pb3IuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICB0cmFpdHM6IHtcbiAgICAgICAgICBtb3RpdmF0aW9uOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYXJ0aHVyLW0tY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ21vdGl2YXRpb24nLFxuICAgICAgICAgICAgICB0aXRsZTogJ0p1c3QgV2FudHMgYSBOYXAnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1NsZWVwcyB0aHJvdWdoIHRoZSByb2JiZXJ5IGFuZCB3YWtlcyB1cCBjb25mdXNlZC4nLFxuICAgICAgICAgICAgICBpc0NsaWNoZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDgsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDMsXG4gICAgICAgICAgICAgIGF1ZGllbmNlQm9udXM6IDQsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdNYWtpbmcgdGhlIG9sZGVyIGNoYXJhY3RlciBqdXN0IHNsZWVwIHRocm91Z2ggdGhlIG15c3RlcnkgZmVsdCBsYXp5LicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2FydGh1ci1tLWF1dGgnLFxuICAgICAgICAgICAgICBzbG90OiAnbW90aXZhdGlvbicsXG4gICAgICAgICAgICAgIHRpdGxlOiAnUHJvdGVjdCB0aGUgSGlzdG9yaWMgRXhwcmVzcyBMaW5lJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdEb2N1bWVudHMgNDAgeWVhcnMgb2YgbW91bnRhaW4gcmFpbCByb3V0ZXMgYW5kIHJlZnVzZXMgdG8gbGV0IGEgdGhpZWYgdGFybmlzaCB0aGUgY3Jld1xcJ3MgbGVnYWN5LicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDM0LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTUsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdBcnRodXJcXCdzIHByaWRlIGluIHJhaWx3YXkgaGlzdG9yeSBtYWRlIGhpbSBhbiB1bmZvcmdldHRhYmxlIGhlcm8hJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBmbGF3R3Jvd3RoOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYXJ0aHVyLWYtY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2ZsYXdHcm93dGgnLFxuICAgICAgICAgICAgICB0aXRsZTogJ0ZvcmdldGZ1bCBFdmVyeSBTY2VuZScsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnTG9zZXMgaGlzIGdsYXNzZXMgYW5kIHN0dW1ibGVzIGludG8gbHVnZ2FnZSBmb3IgY2hlYXAgbGF1Z2hzLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiB0cnVlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogOCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMyxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0FnZWlzdCBqb2tlcyBhcmVuXFwndCBmdW5ueVx1MjAxNHRoZXkgd2FzdGUgYSBncmVhdCBjaGFyYWN0ZXIuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYXJ0aHVyLWYtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdmbGF3R3Jvd3RoJyxcbiAgICAgICAgICAgICAgdGl0bGU6ICdRdWlldCBVbnRpbCBJbnZpdGVkIHRvIExlYWQnLFxuICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1VzZWQgdG8gcGFzc2VuZ2VycyBicnVzaGluZyBwYXN0IGhpbSwgdGhlbiBzdGVwcyBmb3J3YXJkIGJvbGRseSB0byBleHBvc2UgdGhlIGZha2UgdGltZXRhYmxlIGFsaWJpLicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZGVwdGhQb2ludHM6IDM0LFxuICAgICAgICAgICAgICBjcml0aWNhbEJvbnVzOiAxNSxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogMTUsXG4gICAgICAgICAgICAgIHJlcXVpcmVzQ29uc3VsdGFudDogJ2FnZScsXG4gICAgICAgICAgICAgIGZvY3VzUXVvdGU6ICdXaGVuIEFydGh1ciBjcmFja2VkIHRoZSB0aW1ldGFibGUgYWxpYmksIHRoZSB3aG9sZSBmb2N1cyBncm91cCBjaGVlcmVkIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgYXV0aGVudGljRGV0YWlsOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYXJ0aHVyLWQtY2xpY2hlJyxcbiAgICAgICAgICAgICAgc2xvdDogJ2F1dGhlbnRpY0RldGFpbCcsXG4gICAgICAgICAgICAgIHRpdGxlOiAnU2hha2VzIENhbmUgYW5kIEdydW1ibGVzJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdDb21wbGFpbnMgdmFndWVseSBhYm91dCBcImtpZHMgdGhlc2UgZGF5cy5cIicsXG4gICAgICAgICAgICAgIGlzQ2xpY2hlOiB0cnVlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogOCxcbiAgICAgICAgICAgICAgY3JpdGljYWxCb251czogMyxcbiAgICAgICAgICAgICAgYXVkaWVuY2VCb251czogNCxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ0dydW1weS1lbGRlciBjbGljaFx1MDBFOXMgZmVlbCBzdGFsZSBhbmQgb25lLW5vdGUuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYXJ0aHVyLWQtYXV0aCcsXG4gICAgICAgICAgICAgIHNsb3Q6ICdhdXRoZW50aWNEZXRhaWwnLFxuICAgICAgICAgICAgICB0aXRsZTogJzE5ODQgQnJhc3MgUG9ja2V0IFdhdGNoICYgUm91dGUgTG9nJyxcbiAgICAgICAgICAgICAgZGVzY3JpcHRpb246ICdUaW1lcyBtb3VudGFpbiB0dW5uZWwgZWNob2VzIHRvIHRoZSBzZWNvbmQgdXNpbmcgaGlzIGdyYW5kZmF0aGVyXFwncyBlbmdyYXZlZCBjb25kdWN0b3Igd2F0Y2guJyxcbiAgICAgICAgICAgICAgaXNDbGljaGU6IGZhbHNlLFxuICAgICAgICAgICAgICBkZXB0aFBvaW50czogMzIsXG4gICAgICAgICAgICAgIGNyaXRpY2FsQm9udXM6IDE1LFxuICAgICAgICAgICAgICBhdWRpZW5jZUJvbnVzOiAxNCxcbiAgICAgICAgICAgICAgcmVxdWlyZXNDb25zdWx0YW50OiAnYWdlJyxcbiAgICAgICAgICAgICAgZm9jdXNRdW90ZTogJ011bHRpLWdlbmVyYXRpb25hbCBhdWRpZW5jZXMgTE9WRUQgQXJ0aHVyXFwncyB0dW5uZWwtZWNobyBjbHVlIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDT05TVUxUQU5UUywgR0xPU1NBUlkgfSBmcm9tICcuL2RhdGEvZ2xvc3NhcnknO1xuaW1wb3J0IHsgUFJPSkVDVFMgfSBmcm9tICcuL2RhdGEvcHJvamVjdHMnO1xuaW1wb3J0IHR5cGUge1xuICBDaGFyYWN0ZXJEZWYsXG4gIENoYXJhY3RlclByb2dyZXNzLFxuICBDb25zdWx0YW50SWQsXG4gIEZvY3VzR3JvdXBSZXN1bHQsXG4gIEdhbWVNb2RlLFxuICBQcm9qZWN0RGVmLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuTmFtZSxcbiAgU2xvdENhdGVnb3J5LFxuICBUcmFpdE9wdGlvbixcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGJlc3RTY29yZTogMCxcbiAgYmVzdFNwZWVkcnVuU2NvcmU6IDAsXG4gIGdyZWVubGl0UHJvamVjdHM6IFtdLFxuICB1bmxvY2tlZEdsb3NzYXJ5OiBbXSxcbn07XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2JleW9uZF90aGVfdHJvcGVfc2F2ZV92MSc7XG5jb25zdCBTUEVFRFJVTl9TRUNPTkRTID0gMTIwO1xuXG5leHBvcnQgdHlwZSBHYW1lTGlzdGVuZXIgPSAoKSA9PiB2b2lkO1xuXG5leHBvcnQgY2xhc3MgR2FtZUVuZ2luZSB7XG4gIHB1YmxpYyBzY3JlZW46IFNjcmVlbk5hbWUgPSAndGl0bGUnO1xuICBwdWJsaWMgbW9kZTogR2FtZU1vZGUgPSAnc3RvcnknO1xuICBwdWJsaWMgcHJvamVjdEluZGV4ID0gMDtcbiAgcHVibGljIGN1cnJlbnRQcm9qZWN0OiBQcm9qZWN0RGVmID0gUFJPSkVDVFNbMF07XG4gIHB1YmxpYyBidWRnZXQgPSBQUk9KRUNUU1swXS5idWRnZXQ7XG4gIHB1YmxpYyBoaXJlZENvbnN1bHRhbnRzID0gbmV3IFNldDxDb25zdWx0YW50SWQ+KCk7XG4gIHB1YmxpYyBwcm9ncmVzczogUmVjb3JkPHN0cmluZywgQ2hhcmFjdGVyUHJvZ3Jlc3M+ID0ge307XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBsaXZlcyA9IDM7XG4gIHB1YmxpYyB0aW1lclNlY29uZHMgPSAwO1xuICBwdWJsaWMgbGFzdFRpY2tTZWNvbmQgPSAtMTtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIEludGVyYWN0aXZlIHR1dG9yaWFsIHN0ZXBzIChQcm9qZWN0IDEgaW4gU3RvcnkgTW9kZSk6XG4gIC8vIDAgPSBkaXNhYmxlZCAvIGRvbmVcbiAgLy8gMSA9IGNsaWNrIENhcHQuIFJheW5hICYgZmxhZyBmbGF0IHRyb3BlXG4gIC8vIDIgPSBoaXJlIGEgd3JpdGVycyctcm9vbSBjb25zdWx0YW50XG4gIC8vIDMgPSBzbG90IDMgYXV0aGVudGljIGFyYyB0aWxlcyBvbiBDYXB0LiBSYXluYVxuICAvLyA0ID0gYXVkaXQgJiB1cGdyYWRlIFRvYnkgJiBEci4gQW1hcmEsIHRoZW4gb3BlbiBQaXRjaCBSb29tXG4gIC8vIDUgPSBydW4gRm9jdXMgR3JvdXAgJiBHcmVlbmxpZ2h0IHRoZSBmaWxtIVxuICBwdWJsaWMgdHV0b3JpYWxTdGVwID0gMDtcblxuICAvLyBBY3RpdmUgbW9kYWxzIC8gVUkgc3RhdGVcbiAgcHVibGljIGFjdGl2ZUNoYXJhY3RlcklkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHNob3dXcml0ZXJzUm9vbSA9IGZhbHNlO1xuICBwdWJsaWMgc2hvd1BpdGNoTW9kYWwgPSBmYWxzZTtcbiAgcHVibGljIHNob3dHbG9zc2FyeU1vZGFsID0gZmFsc2U7XG4gIHB1YmxpYyBhY3RpdmVDb25jZXB0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgY29uY2VwdFF1ZXVlOiBzdHJpbmdbXSA9IFtdO1xuICBwdWJsaWMgbGFzdEZvY3VzUmVzdWx0OiBGb2N1c0dyb3VwUmVzdWx0IHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBwcm9qZWN0R3JlZW5saXQgPSBmYWxzZTtcbiAgcHVibGljIGF1ZGl0RmVlZGJhY2s6IHsgdGV4dDogc3RyaW5nOyBvazogYm9vbGVhbiB9IHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyB0b2FzdE1lc3NhZ2U6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgdG9hc3RUaW1lciA9IDA7XG4gIHB1YmxpYyBncmVlbmxpdFRoaXNSdW46IHN0cmluZ1tdID0gW107XG5cbiAgcHVibGljIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIGxpc3RlbmVycyA9IG5ldyBTZXQ8R2FtZUxpc3RlbmVyPigpO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgb25BdWRpb0V2ZW50PzogKFxuICAgIGtpbmQ6XG4gICAgICB8ICdjbGljaydcbiAgICAgIHwgJ2ZsaXAnXG4gICAgICB8ICdzbmFwJ1xuICAgICAgfCAnY29uc3VsdCdcbiAgICAgIHwgJ2NvbmNlcHQnXG4gICAgICB8ICdncnVtYmxlJ1xuICAgICAgfCAnZ3JlZW5saWdodCdcbiAgICAgIHwgJ2FwcGxhdXNlJ1xuICAgICAgfCAndGljaycsXG4gICkgPT4gdm9pZDtcbiAgcHVibGljIG9uR3JlZW5saWdodENvbmZldHRpPzogKCkgPT4gdm9pZDtcblxuICBwdWJsaWMgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgICAgICAuLi5yYXcsXG4gICAgICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U2NvcmUpID8gTnVtYmVyKHJhdy5iZXN0U2NvcmUpIDogMCxcbiAgICAgICAgYmVzdFNwZWVkcnVuU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNwZWVkcnVuU2NvcmUpXG4gICAgICAgICAgPyBOdW1iZXIocmF3LmJlc3RTcGVlZHJ1blNjb3JlKVxuICAgICAgICAgIDogMCxcbiAgICAgICAgZ3JlZW5saXRQcm9qZWN0czogQXJyYXkuaXNBcnJheShyYXcuZ3JlZW5saXRQcm9qZWN0cylcbiAgICAgICAgICA/IHJhdy5ncmVlbmxpdFByb2plY3RzLmZpbHRlcigoeCk6IHggaXMgc3RyaW5nID0+IHR5cGVvZiB4ID09PSAnc3RyaW5nJylcbiAgICAgICAgICA6IFtdLFxuICAgICAgICB1bmxvY2tlZEdsb3NzYXJ5OiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZEdsb3NzYXJ5KVxuICAgICAgICAgID8gcmF3LnVubG9ja2VkR2xvc3NhcnkuZmlsdGVyKCh4KTogeCBpcyBzdHJpbmcgPT4gdHlwZW9mIHggPT09ICdzdHJpbmcnKVxuICAgICAgICAgIDogW10sXG4gICAgICB9O1xuICAgIH1cblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiB0aGlzLnNhdmVEYXRhLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCwga2V5OiBTQVZFX0tFWSB9LFxuICAgICk7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdWJzY3JpYmUoZm46IEdhbWVMaXN0ZW5lcik6ICgpID0+IHZvaWQge1xuICAgIHRoaXMubGlzdGVuZXJzLmFkZChmbik7XG4gICAgcmV0dXJuICgpID0+IHRoaXMubGlzdGVuZXJzLmRlbGV0ZShmbik7XG4gIH1cblxuICBwdWJsaWMgbm90aWZ5KCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgZm4gb2YgdGhpcy5saXN0ZW5lcnMpIGZuKCk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5zYXZlRGF0YSkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0NvbmNlcHQoaWQ6IHN0cmluZywgc2hvd1BvcHVwID0gdHJ1ZSk6IHZvaWQge1xuICAgIGlmICghR0xPU1NBUllbaWRdKSByZXR1cm47XG4gICAgY29uc3QgYWxyZWFkeVVubG9ja2VkID0gdGhpcy5zYXZlRGF0YS51bmxvY2tlZEdsb3NzYXJ5LmluY2x1ZGVzKGlkKTtcbiAgICBpZiAoIWFscmVhZHlVbmxvY2tlZCkge1xuICAgICAgdGhpcy5zYXZlRGF0YS51bmxvY2tlZEdsb3NzYXJ5LnB1c2goaWQpO1xuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgaWYgKHNob3dQb3B1cCAmJiB0aGlzLm1vZGUgPT09ICdzdG9yeScpIHtcbiAgICAgICAgaWYgKCF0aGlzLmFjdGl2ZUNvbmNlcHRJZCkge1xuICAgICAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gaWQ7XG4gICAgICAgICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignY29uY2VwdCcpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlQ29uY2VwdElkICE9PSBpZCAmJiAhdGhpcy5jb25jZXB0UXVldWUuaW5jbHVkZXMoaWQpKSB7XG4gICAgICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaChpZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc0NvbmNlcHQoKTogdm9pZCB7XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignY2xpY2snKTtcbiAgICBpZiAodGhpcy5jb25jZXB0UXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpID8/IG51bGw7XG4gICAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdjb25jZXB0Jyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobXNnOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0TWVzc2FnZSA9IG1zZztcbiAgICB0aGlzLnRvYXN0VGltZXIgPSAzLjI7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFN0b3J5KCk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9ICdzdG9yeSc7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5ncmVlbmxpdFRoaXNSdW4gPSBbXTtcbiAgICB0aGlzLmxvYWRQcm9qZWN0KDApO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdmbGlwJyk7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNwZWVkcnVuKCk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9ICdzcGVlZHJ1bic7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5ncmVlbmxpdFRoaXNSdW4gPSBbXTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy50aW1lclNlY29uZHMgPSBTUEVFRFJVTl9TRUNPTkRTO1xuICAgIHRoaXMubGFzdFRpY2tTZWNvbmQgPSBNYXRoLmNlaWwoU1BFRURSVU5fU0VDT05EUyk7XG5cbiAgICAvLyBCdWlsZCBhIGZhc3QtcGFjZWQgc2h1ZmZsZWQgMy1jaGFyYWN0ZXIgY2FzdCBhY3Jvc3MgYWxsIDMgcHJvamVjdHNcbiAgICBjb25zdCBhbGxDaGFycyA9IFBST0pFQ1RTLmZsYXRNYXAoKHApID0+IHAuY2hhcmFjdGVycyk7XG4gICAgY29uc3Qgc2h1ZmZsZWQgPSBbLi4uYWxsQ2hhcnNdLnNvcnQoKCkgPT4gTWF0aC5yYW5kb20oKSAtIDAuNSkuc2xpY2UoMCwgMyk7XG4gICAgY29uc3Qgc3BlZWRQcm9qZWN0OiBQcm9qZWN0RGVmID0ge1xuICAgICAgaWQ6ICdzcGVlZHJ1bi1ydXNoJyxcbiAgICAgIGVwaXNvZGVMYWJlbDogJ1NwZWVkLVJ1biBDYXN0aW5nIENoYWxsZW5nZScsXG4gICAgICB0aXRsZTogJ1N0dWRpbyBSdXNoOiBGZXN0aXZhbCBDdXQnLFxuICAgICAgZ2VucmU6ICdNaXhlZCBHZW5yZSBTaG93Y2FzZScsXG4gICAgICBzdHVkaW86ICdTdW5iZWFtIFBpY3R1cmVzJyxcbiAgICAgIGxvZ2xpbmU6XG4gICAgICAgICdUaGUgZmlsbSBmZXN0aXZhbCBkZWFkbGluZSBpcyBpbiAyIG1pbnV0ZXMhIEF1ZGl0IGFsbCAzIHNodWZmbGVkIGNoYXJhY3RlcnMsIGRpdmVyc2lmeSB0aGUgd3JpdGVyc1xcJyByb29tLCBhbmQgd2luIG92ZXIgUmV4IGJlZm9yZSB0aW1lIGV4cGlyZXMhJyxcbiAgICAgIGJ1ZGdldDogNixcbiAgICAgIHBhc3NUaHJlc2hvbGQ6IDc4LFxuICAgICAgZXhlY09iamVjdGlvbjpcbiAgICAgICAgJ0Nsb2NrIGlzIHRpY2tpbmcsIHByb2R1Y2VyISBKdXN0IHN0YW1wIHRoZSBzYWZlIGNsaWNoXHUwMEU5cyBhbmQgc2hpcCBpdCBiZWZvcmUgdGhlIGZlc3RpdmFsIGRlYWRsaW5lIScsXG4gICAgICBleGVjV2luTGluZTpcbiAgICAgICAgJ0luIHVuZGVyIHR3byBtaW51dGVzPyEgVGhhdCBmb2N1cy1ncm91cCBzY29yZSBpcyBlbGVjdHJpY1x1MjAxNEdSRUVOTElUIGZvciB0aGUgZmVzdGl2YWwhJyxcbiAgICAgIGV4ZWNSZWplY3RMaW5lOlxuICAgICAgICAnU3RpbGwgdG9vIGNsaWNoXHUwMEU5IGZvciB0aGUgZmVzdGl2YWwganVyeSEgUXVpY2tcdTIwMTRzd2FwIGluIGF1dGhlbnRpYyB0cmFpdHMgYmVmb3JlIHRoZSBjbG9jayBoaXRzIHplcm8hJyxcbiAgICAgIGNoYXJhY3RlcnM6IHNodWZmbGVkLFxuICAgIH07XG5cbiAgICB0aGlzLnByb2plY3RJbmRleCA9IDA7XG4gICAgdGhpcy5jdXJyZW50UHJvamVjdCA9IHNwZWVkUHJvamVjdDtcbiAgICB0aGlzLnJlc2V0UHJvamVjdFN0YXRlKHNwZWVkUHJvamVjdCk7XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignZmxpcCcpO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZFByb2plY3QoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHJvamVjdEluZGV4ID0gaW5kZXg7XG4gICAgY29uc3QgcHJvamVjdCA9IFBST0pFQ1RTW2luZGV4XSA/PyBQUk9KRUNUU1swXTtcbiAgICB0aGlzLmN1cnJlbnRQcm9qZWN0ID0gcHJvamVjdDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IHRoaXMubW9kZSA9PT0gJ3N0b3J5JyAmJiBpbmRleCA9PT0gMCA/IDEgOiAwO1xuICAgIHRoaXMucmVzZXRQcm9qZWN0U3RhdGUocHJvamVjdCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0UHJvamVjdFN0YXRlKHByb2plY3Q6IFByb2plY3REZWYpOiB2b2lkIHtcbiAgICB0aGlzLmJ1ZGdldCA9IHByb2plY3QuYnVkZ2V0O1xuICAgIHRoaXMuaGlyZWRDb25zdWx0YW50cyA9IG5ldyBTZXQ8Q29uc3VsdGFudElkPigpO1xuICAgIHRoaXMucHJvZ3Jlc3MgPSB7fTtcbiAgICBmb3IgKGNvbnN0IGNoIG9mIHByb2plY3QuY2hhcmFjdGVycykge1xuICAgICAgdGhpcy5wcm9ncmVzc1tjaC5pZF0gPSB7XG4gICAgICAgIGF1ZGl0ZWQ6IGZhbHNlLFxuICAgICAgICBzZWxlY3RlZFRyYWl0czoge30sXG4gICAgICB9O1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZUNoYXJhY3RlcklkID0gbnVsbDtcbiAgICB0aGlzLnNob3dXcml0ZXJzUm9vbSA9IGZhbHNlO1xuICAgIHRoaXMuc2hvd1BpdGNoTW9kYWwgPSBmYWxzZTtcbiAgICB0aGlzLnNob3dHbG9zc2FyeU1vZGFsID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0Rm9jdXNSZXN1bHQgPSBudWxsO1xuICAgIHRoaXMucHJvamVjdEdyZWVubGl0ID0gZmFsc2U7XG4gICAgdGhpcy5hdWRpdEZlZWRiYWNrID0gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyByZXR1cm5Ub1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLmFjdGl2ZUNoYXJhY3RlcklkID0gbnVsbDtcbiAgICB0aGlzLnNob3dXcml0ZXJzUm9vbSA9IGZhbHNlO1xuICAgIHRoaXMuc2hvd1BpdGNoTW9kYWwgPSBmYWxzZTtcbiAgICB0aGlzLnNob3dHbG9zc2FyeU1vZGFsID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgIHRoaXMuY29uY2VwdFF1ZXVlID0gW107XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignY2xpY2snKTtcbiAgICB0aGlzLm5vdGlmeSgpO1xuICB9XG5cbiAgcHVibGljIG9wZW5DaGFyYWN0ZXIoY2hhcklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjaCA9IHRoaXMuY3VycmVudFByb2plY3QuY2hhcmFjdGVycy5maW5kKChjKSA9PiBjLmlkID09PSBjaGFySWQpO1xuICAgIGlmICghY2gpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZUNoYXJhY3RlcklkID0gY2hhcklkO1xuICAgIHRoaXMuc2hvd1dyaXRlcnNSb29tID0gZmFsc2U7XG4gICAgdGhpcy5zaG93UGl0Y2hNb2RhbCA9IGZhbHNlO1xuICAgIHRoaXMuYXVkaXRGZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignZmxpcCcpO1xuXG4gICAgaWYgKGNoLmdsb3NzYXJ5T25PcGVuKSB7XG4gICAgICB0aGlzLnVubG9ja0NvbmNlcHQoY2guZ2xvc3NhcnlPbk9wZW4sIHRydWUpO1xuICAgIH1cbiAgICB0aGlzLm5vdGlmeSgpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlQ2hhcmFjdGVyKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ2hhcmFjdGVySWQgPSBudWxsO1xuICAgIHRoaXMuYXVkaXRGZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignY2xpY2snKTtcbiAgICB0aGlzLm5vdGlmeSgpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdFRyb3BlQXVkaXQoY2hhcklkOiBzdHJpbmcsIGNob2ljZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjaCA9IHRoaXMuY3VycmVudFByb2plY3QuY2hhcmFjdGVycy5maW5kKChjKSA9PiBjLmlkID09PSBjaGFySWQpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLnByb2dyZXNzW2NoYXJJZF07XG4gICAgaWYgKCFjaCB8fCAhcHJvZykgcmV0dXJuO1xuICAgIGNvbnN0IGNob2ljZSA9IGNoLmF1ZGl0Q2hvaWNlcy5maW5kKChjKSA9PiBjLmlkID09PSBjaG9pY2VJZCk7XG4gICAgaWYgKCFjaG9pY2UpIHJldHVybjtcblxuICAgIGlmIChjaG9pY2UuaXNDb3JyZWN0KSB7XG4gICAgICBpZiAoIXByb2cuYXVkaXRlZCkge1xuICAgICAgICBwcm9nLmF1ZGl0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIH1cbiAgICAgIHRoaXMuYXVkaXRGZWVkYmFjayA9IHsgdGV4dDogY2hvaWNlLmZlZWRiYWNrLCBvazogdHJ1ZSB9O1xuICAgICAgdGhpcy5vbkF1ZGlvRXZlbnQ/Lignc25hcCcpO1xuICAgICAgdGhpcy51bmxvY2tDb25jZXB0KCd0cm9wZScsIHRydWUpO1xuXG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGl0RmVlZGJhY2sgPSB7IHRleHQ6IGNob2ljZS5mZWVkYmFjaywgb2s6IGZhbHNlIH07XG4gICAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdncnVtYmxlJyk7XG4gICAgfVxuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBwdWJsaWMgaGlyZUNvbnN1bHRhbnQoaWQ6IENvbnN1bHRhbnRJZCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGMgPSBDT05TVUxUQU5UUy5maW5kKChpdGVtKSA9PiBpdGVtLmlkID09PSBpZCk7XG4gICAgaWYgKCFjKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuaGlyZWRDb25zdWx0YW50cy5oYXMoaWQpKSByZXR1cm4gdHJ1ZTtcbiAgICBpZiAodGhpcy5idWRnZXQgPCBjLmNvc3QpIHtcbiAgICAgIHRoaXMub25BdWRpb0V2ZW50Py4oJ2dydW1ibGUnKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdOb3QgZW5vdWdoIFN0dWRpbyBCdWRnZXQgdG9rZW5zIGxlZnQgZm9yIHRoaXMgcHJvamVjdCEnKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmJ1ZGdldCAtPSBjLmNvc3Q7XG4gICAgdGhpcy5oaXJlZENvbnN1bHRhbnRzLmFkZChpZCk7XG4gICAgdGhpcy5zY29yZSArPSAxMjA7XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignY29uc3VsdCcpO1xuICAgIHRoaXMuc2hvd1RvYXN0KGBIaXJlZCAke2MubmFtZX0gKCR7Yy5yb2xlfSkhIE5ldyBhdXRoZW50aWMgdHJhaXRzIHVubG9ja2VkLmApO1xuXG4gICAgaWYgKGMuZ2xvc3NhcnlJZCkge1xuICAgICAgdGhpcy51bmxvY2tDb25jZXB0KGMuZ2xvc3NhcnlJZCwgdHJ1ZSk7XG4gICAgfVxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgIH1cbiAgICB0aGlzLm5vdGlmeSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFRyYWl0KGNoYXJJZDogc3RyaW5nLCBzbG90OiBTbG90Q2F0ZWdvcnksIHRyYWl0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGNoID0gdGhpcy5jdXJyZW50UHJvamVjdC5jaGFyYWN0ZXJzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNoYXJJZCk7XG4gICAgY29uc3QgcHJvZyA9IHRoaXMucHJvZ3Jlc3NbY2hhcklkXTtcbiAgICBpZiAoIWNoIHx8ICFwcm9nKSByZXR1cm47XG4gICAgY29uc3Qgb3B0aW9uID0gY2gudHJhaXRzW3Nsb3RdLmZpbmQoKHQpID0+IHQuaWQgPT09IHRyYWl0SWQpO1xuICAgIGlmICghb3B0aW9uKSByZXR1cm47XG5cbiAgICBpZiAob3B0aW9uLnJlcXVpcmVzQ29uc3VsdGFudCAmJiAhdGhpcy5oaXJlZENvbnN1bHRhbnRzLmhhcyhvcHRpb24ucmVxdWlyZXNDb25zdWx0YW50KSkge1xuICAgICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignZ3J1bWJsZScpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ0hpcmUgdGhlIG1hdGNoaW5nIFdyaXRlcnNcXCcgUm9vbSBwZXJzcGVjdGl2ZSB0byB1bmxvY2sgdGhpcyB0cmFpdCEnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBwcmV2ID0gcHJvZy5zZWxlY3RlZFRyYWl0c1tzbG90XTtcbiAgICBwcm9nLnNlbGVjdGVkVHJhaXRzW3Nsb3RdID0gdHJhaXRJZDtcbiAgICBpZiAoIXByZXYpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gb3B0aW9uLmlzQ2xpY2hlID8gMjAgOiA4MDtcbiAgICB9XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LihvcHRpb24uaXNDbGljaGUgPyAnY2xpY2snIDogJ3NuYXAnKTtcblxuICAgIGlmICghb3B0aW9uLmlzQ2xpY2hlKSB7XG4gICAgICB0aGlzLnVubG9ja0NvbmNlcHQoJ2FnZW5jeScsIHRydWUpO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgdHV0b3JpYWwgd2hlbiBSYXluYSBoYXMgYWxsIDMgc2xvdHMgZmlsbGVkXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAzICYmIGNoYXJJZCA9PT0gJ3JheW5hJykge1xuICAgICAgY29uc3QgZmlsbGVkQ291bnQgPSBPYmplY3Qua2V5cyhwcm9nLnNlbGVjdGVkVHJhaXRzKS5sZW5ndGg7XG4gICAgICBpZiAoZmlsbGVkQ291bnQgPj0gMykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDQ7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gNCAmJiB0aGlzLmFyZUFsbENoYXJhY3RlcnNSZWFkeSgpKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDU7XG4gICAgfVxuXG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDaGFyYWN0ZXJEZXB0aChjaGFySWQ6IHN0cmluZyk6IG51bWJlciB7XG4gICAgY29uc3QgY2ggPSB0aGlzLmN1cnJlbnRQcm9qZWN0LmNoYXJhY3RlcnMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2hhcklkKTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5wcm9ncmVzc1tjaGFySWRdO1xuICAgIGlmICghY2ggfHwgIXByb2cpIHJldHVybiAwO1xuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgY29uc3Qgc2xvdHM6IFNsb3RDYXRlZ29yeVtdID0gWydtb3RpdmF0aW9uJywgJ2ZsYXdHcm93dGgnLCAnYXV0aGVudGljRGV0YWlsJ107XG4gICAgZm9yIChjb25zdCBzbG90IG9mIHNsb3RzKSB7XG4gICAgICBjb25zdCB0aWQgPSBwcm9nLnNlbGVjdGVkVHJhaXRzW3Nsb3RdO1xuICAgICAgaWYgKCF0aWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3Qgb3B0ID0gY2gudHJhaXRzW3Nsb3RdLmZpbmQoKHQpID0+IHQuaWQgPT09IHRpZCk7XG4gICAgICBpZiAob3B0KSB0b3RhbCArPSBvcHQuZGVwdGhQb2ludHM7XG4gICAgfVxuICAgIHJldHVybiBNYXRoLm1pbigxMDAsIHRvdGFsKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDaGFyYWN0ZXJTdGFycyhjaGFySWQ6IHN0cmluZyk6IG51bWJlciB7XG4gICAgY29uc3QgZCA9IHRoaXMuZ2V0Q2hhcmFjdGVyRGVwdGgoY2hhcklkKTtcbiAgICBpZiAoZCA+PSA5MCkgcmV0dXJuIDM7XG4gICAgaWYgKGQgPj0gNjApIHJldHVybiAyO1xuICAgIGlmIChkID49IDMwKSByZXR1cm4gMTtcbiAgICByZXR1cm4gMDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTZWxlY3RlZFRyYWl0KGNoYXJJZDogc3RyaW5nLCBzbG90OiBTbG90Q2F0ZWdvcnkpOiBUcmFpdE9wdGlvbiB8IG51bGwge1xuICAgIGNvbnN0IGNoID0gdGhpcy5jdXJyZW50UHJvamVjdC5jaGFyYWN0ZXJzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNoYXJJZCk7XG4gICAgY29uc3QgcHJvZyA9IHRoaXMucHJvZ3Jlc3NbY2hhcklkXTtcbiAgICBpZiAoIWNoIHx8ICFwcm9nKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCB0aWQgPSBwcm9nLnNlbGVjdGVkVHJhaXRzW3Nsb3RdO1xuICAgIGlmICghdGlkKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gY2gudHJhaXRzW3Nsb3RdLmZpbmQoKHQpID0+IHQuaWQgPT09IHRpZCkgPz8gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRMaW5ldXBBdXRoZW50aWNpdHkoKTogbnVtYmVyIHtcbiAgICBjb25zdCBjaGFycyA9IHRoaXMuY3VycmVudFByb2plY3QuY2hhcmFjdGVycztcbiAgICBpZiAoY2hhcnMubGVuZ3RoID09PSAwKSByZXR1cm4gMDtcbiAgICBsZXQgc3VtID0gMDtcbiAgICBmb3IgKGNvbnN0IGNoIG9mIGNoYXJzKSB7XG4gICAgICBzdW0gKz0gdGhpcy5nZXRDaGFyYWN0ZXJEZXB0aChjaC5pZCk7XG4gICAgfVxuICAgIHJldHVybiBNYXRoLnJvdW5kKHN1bSAvIGNoYXJzLmxlbmd0aCk7XG4gIH1cblxuICBwdWJsaWMgYXJlQWxsQ2hhcmFjdGVyc1JlYWR5KCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmN1cnJlbnRQcm9qZWN0LmNoYXJhY3RlcnMuZXZlcnkoKGNoKSA9PiB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wcm9ncmVzc1tjaC5pZF07XG4gICAgICByZXR1cm4gKFxuICAgICAgICBwICYmXG4gICAgICAgIHAuYXVkaXRlZCAmJlxuICAgICAgICBCb29sZWFuKHAuc2VsZWN0ZWRUcmFpdHMubW90aXZhdGlvbikgJiZcbiAgICAgICAgQm9vbGVhbihwLnNlbGVjdGVkVHJhaXRzLmZsYXdHcm93dGgpICYmXG4gICAgICAgIEJvb2xlYW4ocC5zZWxlY3RlZFRyYWl0cy5hdXRoZW50aWNEZXRhaWwpXG4gICAgICApO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5Xcml0ZXJzUm9vbSgpOiB2b2lkIHtcbiAgICB0aGlzLnNob3dXcml0ZXJzUm9vbSA9IHRydWU7XG4gICAgdGhpcy5hY3RpdmVDaGFyYWN0ZXJJZCA9IG51bGw7XG4gICAgdGhpcy5zaG93UGl0Y2hNb2RhbCA9IGZhbHNlO1xuICAgIHRoaXMub25BdWRpb0V2ZW50Py4oJ2ZsaXAnKTtcbiAgICB0aGlzLnVubG9ja0NvbmNlcHQoJ2dhdGVrZWVwaW5nJywgdHJ1ZSk7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZVdyaXRlcnNSb29tKCk6IHZvaWQge1xuICAgIHRoaXMuc2hvd1dyaXRlcnNSb29tID0gZmFsc2U7XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LignY2xpY2snKTtcbiAgICB0aGlzLm5vdGlmeSgpO1xuICB9XG5cbiAgcHVibGljIG9wZW5QaXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLnNob3dQaXRjaE1vZGFsID0gdHJ1ZTtcbiAgICB0aGlzLmFjdGl2ZUNoYXJhY3RlcklkID0gbnVsbDtcbiAgICB0aGlzLnNob3dXcml0ZXJzUm9vbSA9IGZhbHNlO1xuICAgIHRoaXMubGFzdEZvY3VzUmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdmbGlwJyk7XG4gICAgdGhpcy51bmxvY2tDb25jZXB0KCdmb2N1c0dyb3VwJywgdHJ1ZSk7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZVBpdGNoKCk6IHZvaWQge1xuICAgIHRoaXMuc2hvd1BpdGNoTW9kYWwgPSBmYWxzZTtcbiAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdjbGljaycpO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlR2xvc3Nhcnkob3Blbj86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNob3dHbG9zc2FyeU1vZGFsID0gb3BlbiA/PyAhdGhpcy5zaG93R2xvc3NhcnlNb2RhbDtcbiAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdjbGljaycpO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBwdWJsaWMgcnVuRm9jdXNHcm91cCgpOiBGb2N1c0dyb3VwUmVzdWx0IHtcbiAgICBjb25zdCBjaGFycyA9IHRoaXMuY3VycmVudFByb2plY3QuY2hhcmFjdGVycztcbiAgICBsZXQgY3JpdFRvdGFsID0gMDtcbiAgICBsZXQgYXVkVG90YWwgPSAwO1xuICAgIGxldCBhdXRoQ291bnQgPSAwO1xuICAgIGxldCBjbGljaGVDb3VudCA9IDA7XG4gICAgY29uc3QgcXVvdGVzOiBBcnJheTx7IHNlZ21lbnQ6IHN0cmluZzsgcXVvdGU6IHN0cmluZzsgcG9zaXRpdmU6IGJvb2xlYW4gfT4gPSBbXTtcbiAgICBjb25zdCBzZWdtZW50cyA9IFsnRmlsbSBDcml0aWNzJywgJ1lvdXRoICYgRmFtaWxpZXMnLCAnR2xvYmFsIEF1ZGllbmNlJ107XG5cbiAgICBjaGFycy5mb3JFYWNoKChjaCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBwcm9nID0gdGhpcy5wcm9ncmVzc1tjaC5pZF07XG4gICAgICBjb25zdCBzbG90czogU2xvdENhdGVnb3J5W10gPSBbJ21vdGl2YXRpb24nLCAnZmxhd0dyb3d0aCcsICdhdXRoZW50aWNEZXRhaWwnXTtcbiAgICAgIGxldCBwaWNrZWRRdW90ZTogeyB0ZXh0OiBzdHJpbmc7IHBvc2l0aXZlOiBib29sZWFuIH0gfCBudWxsID0gbnVsbDtcblxuICAgICAgZm9yIChjb25zdCBzbG90IG9mIHNsb3RzKSB7XG4gICAgICAgIGNvbnN0IHRpZCA9IHByb2c/LnNlbGVjdGVkVHJhaXRzW3Nsb3RdO1xuICAgICAgICBjb25zdCBvcHQgPSBjaC50cmFpdHNbc2xvdF0uZmluZCgodCkgPT4gdC5pZCA9PT0gdGlkKTtcbiAgICAgICAgaWYgKG9wdCkge1xuICAgICAgICAgIGNyaXRUb3RhbCArPSBvcHQuY3JpdGljYWxCb251cztcbiAgICAgICAgICBhdWRUb3RhbCArPSBvcHQuYXVkaWVuY2VCb251cztcbiAgICAgICAgICBpZiAob3B0LmlzQ2xpY2hlKSB7XG4gICAgICAgICAgICBjbGljaGVDb3VudCsrO1xuICAgICAgICAgICAgaWYgKCFwaWNrZWRRdW90ZSkgcGlja2VkUXVvdGUgPSB7IHRleHQ6IG9wdC5mb2N1c1F1b3RlLCBwb3NpdGl2ZTogZmFsc2UgfTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgYXV0aENvdW50Kys7XG4gICAgICAgICAgICBwaWNrZWRRdW90ZSA9IHsgdGV4dDogb3B0LmZvY3VzUXVvdGUsIHBvc2l0aXZlOiB0cnVlIH07XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChwaWNrZWRRdW90ZSkge1xuICAgICAgICBxdW90ZXMucHVzaCh7XG4gICAgICAgICAgc2VnbWVudDogc2VnbWVudHNbaWR4ICUgc2VnbWVudHMubGVuZ3RoXSxcbiAgICAgICAgICBxdW90ZTogcGlja2VkUXVvdGUudGV4dCxcbiAgICAgICAgICBwb3NpdGl2ZTogcGlja2VkUXVvdGUucG9zaXRpdmUsXG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcXVvdGVzLnB1c2goe1xuICAgICAgICAgIHNlZ21lbnQ6IHNlZ21lbnRzW2lkeCAlIHNlZ21lbnRzLmxlbmd0aF0sXG4gICAgICAgICAgcXVvdGU6IGAke2NoLm5hbWV9IHN0aWxsIGZlZWxzIHVuZmluaXNoZWQgaW4gdGhlIHNjcmlwdCBkcmFmdC5gLFxuICAgICAgICAgIHBvc2l0aXZlOiBmYWxzZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBDb25zdWx0YW50IGRpdmVyc2l0eSBib251c1xuICAgIGxldCBjb25zdWx0Qm9udXMgPSAwO1xuICAgIGZvciAoY29uc3QgY2lkIG9mIHRoaXMuaGlyZWRDb25zdWx0YW50cykge1xuICAgICAgY29uc3QgYyA9IENPTlNVTFRBTlRTLmZpbmQoKGl0ZW0pID0+IGl0ZW0uaWQgPT09IGNpZCk7XG4gICAgICBpZiAoYykgY29uc3VsdEJvbnVzICs9IGMucmVzb25hbmNlQm9udXM7XG4gICAgfVxuXG4gICAgLy8gTm9ybWFsaXplIHNjb3JlcyB0byAwLi4xMDBcbiAgICBjb25zdCBtYXhDcml0ID0gY2hhcnMubGVuZ3RoICogNDQ7XG4gICAgY29uc3QgbWF4QXVkID0gY2hhcnMubGVuZ3RoICogNDQ7XG4gICAgY29uc3QgY3JpdGljc1Njb3JlID0gTWF0aC5taW4oXG4gICAgICAxMDAsXG4gICAgICBNYXRoLm1heCgxOCwgTWF0aC5yb3VuZCgoY3JpdFRvdGFsIC8gbWF4Q3JpdCkgKiA4NiArIGNvbnN1bHRCb251cyAqIDEuMSkpLFxuICAgICk7XG4gICAgY29uc3QgZ2xvYmFsU2NvcmUgPSBNYXRoLm1pbihcbiAgICAgIDEwMCxcbiAgICAgIE1hdGgubWF4KDIwLCBNYXRoLnJvdW5kKChhdWRUb3RhbCAvIG1heEF1ZCkgKiA4NSArIGNvbnN1bHRCb251cyAqIDEuMjUpKSxcbiAgICApO1xuICAgIGNvbnN0IHlvdXRoU2NvcmUgPSBNYXRoLm1pbihcbiAgICAgIDEwMCxcbiAgICAgIE1hdGgubWF4KDIyLCBNYXRoLnJvdW5kKCgoYXVkVG90YWwgKyBjcml0VG90YWwpIC8gKG1heEF1ZCArIG1heENyaXQpKSAqIDg0ICsgY29uc3VsdEJvbnVzICogMS4xNSkpLFxuICAgICk7XG4gICAgY29uc3QgYnV6elNjb3JlID0gTWF0aC5taW4oXG4gICAgICAxMDAsXG4gICAgICBNYXRoLm1heCgxNSwgTWF0aC5yb3VuZCgoYXV0aENvdW50IC8gTWF0aC5tYXgoMSwgY2hhcnMubGVuZ3RoICogMykpICogODggKyBjb25zdWx0Qm9udXMgLSBjbGljaGVDb3VudCAqIDQpKSxcbiAgICApO1xuXG4gICAgY29uc3Qgb3ZlcmFsbFNjb3JlID0gTWF0aC5yb3VuZCgoY3JpdGljc1Njb3JlICsgZ2xvYmFsU2NvcmUgKyB5b3V0aFNjb3JlICsgYnV6elNjb3JlKSAvIDQpO1xuICAgIGNvbnN0IHBhc3NlZCA9IG92ZXJhbGxTY29yZSA+PSB0aGlzLmN1cnJlbnRQcm9qZWN0LnBhc3NUaHJlc2hvbGQgJiYgdGhpcy5hcmVBbGxDaGFyYWN0ZXJzUmVhZHkoKTtcblxuICAgIGNvbnN0IHJlc3VsdDogRm9jdXNHcm91cFJlc3VsdCA9IHtcbiAgICAgIGdsb2JhbFNjb3JlLFxuICAgICAgeW91dGhTY29yZSxcbiAgICAgIGNyaXRpY3NTY29yZSxcbiAgICAgIGJ1enpTY29yZSxcbiAgICAgIG92ZXJhbGxTY29yZSxcbiAgICAgIHBhc3NlZCxcbiAgICAgIHF1b3RlcyxcbiAgICB9O1xuXG4gICAgdGhpcy5sYXN0Rm9jdXNSZXN1bHQgPSByZXN1bHQ7XG4gICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LihwYXNzZWQgPyAnYXBwbGF1c2UnIDogJ2dydW1ibGUnKTtcbiAgICB0aGlzLm5vdGlmeSgpO1xuICAgIHJldHVybiByZXN1bHQ7XG4gIH1cblxuICBwdWJsaWMgZ3JlZW5saWdodFByb2plY3QoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxhc3RGb2N1c1Jlc3VsdD8ucGFzc2VkIHx8IHRoaXMucHJvamVjdEdyZWVubGl0KSByZXR1cm47XG4gICAgdGhpcy5wcm9qZWN0R3JlZW5saXQgPSB0cnVlO1xuICAgIGNvbnN0IGJvbnVzID0gdGhpcy5sYXN0Rm9jdXNSZXN1bHQub3ZlcmFsbFNjb3JlICogNSArICh0aGlzLm1vZGUgPT09ICdzcGVlZHJ1bicgPyBNYXRoLnJvdW5kKHRoaXMudGltZXJTZWNvbmRzICogOCkgOiAwKTtcbiAgICB0aGlzLnNjb3JlICs9IGJvbnVzO1xuXG4gICAgaWYgKCF0aGlzLmdyZWVubGl0VGhpc1J1bi5pbmNsdWRlcyh0aGlzLmN1cnJlbnRQcm9qZWN0LmlkKSkge1xuICAgICAgdGhpcy5ncmVlbmxpdFRoaXNSdW4ucHVzaCh0aGlzLmN1cnJlbnRQcm9qZWN0LmlkKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnNhdmVEYXRhLmdyZWVubGl0UHJvamVjdHMuaW5jbHVkZXModGhpcy5jdXJyZW50UHJvamVjdC5pZCkpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEuZ3JlZW5saXRQcm9qZWN0cy5wdXNoKHRoaXMuY3VycmVudFByb2plY3QuaWQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzcGVlZHJ1bicpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEuYmVzdFNwZWVkcnVuU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RTcGVlZHJ1blNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgfVxuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcblxuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdncmVlbmxpZ2h0Jyk7XG4gICAgdGhpcy5vbkdyZWVubGlnaHRDb25mZXR0aT8uKCk7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlQWZ0ZXJHcmVlbmxpZ2h0KCk6IHZvaWQge1xuICAgIHRoaXMub25BdWRpb0V2ZW50Py4oJ2ZsaXAnKTtcbiAgICBpZiAodGhpcy5tb2RlID09PSAnc3BlZWRydW4nIHx8IHRoaXMucHJvamVjdEluZGV4ID49IFBST0pFQ1RTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMuc2hvd1BpdGNoTW9kYWwgPSBmYWxzZTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMubm90aWZ5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkUHJvamVjdCh0aGlzLnByb2plY3RJbmRleCArIDEpO1xuICAgIHRoaXMubm90aWZ5KCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy50b2FzdFRpbWVyIC0gZHQpO1xuICAgICAgaWYgKHRoaXMudG9hc3RUaW1lciA9PT0gMCkge1xuICAgICAgICB0aGlzLnRvYXN0TWVzc2FnZSA9IG51bGw7XG4gICAgICAgIHRoaXMubm90aWZ5KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5tb2RlID09PSAnc3BlZWRydW4nICYmICF0aGlzLnByb2plY3RHcmVlbmxpdCkge1xuICAgICAgdGhpcy50aW1lclNlY29uZHMgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVyU2Vjb25kcyAtIGR0KTtcbiAgICAgIGNvbnN0IGNlaWxTZWMgPSBNYXRoLmNlaWwodGhpcy50aW1lclNlY29uZHMpO1xuICAgICAgaWYgKGNlaWxTZWMgIT09IHRoaXMubGFzdFRpY2tTZWNvbmQpIHtcbiAgICAgICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IGNlaWxTZWM7XG4gICAgICAgIGlmIChjZWlsU2VjIDw9IDE1ICYmIGNlaWxTZWMgPiAwKSB7XG4gICAgICAgICAgdGhpcy5vbkF1ZGlvRXZlbnQ/LigndGljaycpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubm90aWZ5KCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy50aW1lclNlY29uZHMgPD0gMCkge1xuICAgICAgICB0aGlzLmxpdmVzID0gMDtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICB0aGlzLnNob3dQaXRjaE1vZGFsID0gZmFsc2U7XG4gICAgICAgIHRoaXMuYWN0aXZlQ2hhcmFjdGVySWQgPSBudWxsO1xuICAgICAgICB0aGlzLnNob3dXcml0ZXJzUm9vbSA9IGZhbHNlO1xuICAgICAgICB0aGlzLm9uQXVkaW9FdmVudD8uKCdncnVtYmxlJyk7XG4gICAgICAgIHRoaXMubm90aWZ5KCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlPy4oKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENPTlNVTFRBTlRTLCBHTE9TU0FSWSB9IGZyb20gJy4vZGF0YS9nbG9zc2FyeSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVFbmdpbmUgfSBmcm9tICcuL2dhbWVFbmdpbmUnO1xuaW1wb3J0IHR5cGUgeyBTdHVkaW9BdWRpbyB9IGZyb20gJy4vYXVkaW9NYW5hZ2VyJztcbmltcG9ydCB0eXBlIHsgQ2hhcmFjdGVyRGVmLCBDb25zdWx0YW50SWQsIFNsb3RDYXRlZ29yeSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTTE9UX01FVEE6IEFycmF5PHsga2V5OiBTbG90Q2F0ZWdvcnk7IGxhYmVsOiBzdHJpbmc7IGljb246IHN0cmluZyB9PiA9IFtcbiAgeyBrZXk6ICdtb3RpdmF0aW9uJywgbGFiZWw6ICdDb3JlIE1vdGl2YXRpb24nLCBpY29uOiAnXHVEODNDXHVERkFGJyB9LFxuICB7IGtleTogJ2ZsYXdHcm93dGgnLCBsYWJlbDogJ0ZsYXcgJiBHcm93dGggQXJjJywgaWNvbjogJ1x1RDgzQ1x1REYzMScgfSxcbiAgeyBrZXk6ICdhdXRoZW50aWNEZXRhaWwnLCBsYWJlbDogJ0F1dGhlbnRpYyBEZXRhaWwnLCBpY29uOiAnXHUyNzI4JyB9LFxuXTtcblxuZnVuY3Rpb24gZXNjKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRUaW1lcihzZWNvbmRzOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBzID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHNlY29uZHMpKTtcbiAgY29uc3QgbSA9IE1hdGguZmxvb3IocyAvIDYwKTtcbiAgY29uc3QgcmVtID0gcyAlIDYwO1xuICByZXR1cm4gYCR7bX06JHtyZW0udG9TdHJpbmcoKS5wYWRTdGFydCgyLCAnMCcpfWA7XG59XG5cbmV4cG9ydCBjbGFzcyBTdG9yeWJvYXJkVUkge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZ2luZTogR2FtZUVuZ2luZTtcbiAgcHJpdmF0ZSBhdWRpbzogU3R1ZGlvQXVkaW87XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGVuZ2luZTogR2FtZUVuZ2luZSwgYXVkaW86IFN0dWRpb0F1ZGlvKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmVuZ2luZSA9IGVuZ2luZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLnJvb3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4gdGhpcy5oYW5kbGVDbGljayhlKSk7XG4gICAgdGhpcy5lbmdpbmUuc3Vic2NyaWJlKCgpID0+IHRoaXMucmVuZGVyKCkpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNsaWNrKGU6IE1vdXNlRXZlbnQpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgY29uc3QgdGFyZ2V0ID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50IHwgbnVsbCk/LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCdbZGF0YS1hY3Rpb25dJyk7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcblxuICAgIGNvbnN0IGFjdGlvbiA9IHRhcmdldC5kYXRhc2V0LmFjdGlvbjtcbiAgICBpZiAoIWFjdGlvbikgcmV0dXJuO1xuXG4gICAgc3dpdGNoIChhY3Rpb24pIHtcbiAgICAgIGNhc2UgJ3N0YXJ0LXN0b3J5JzpcbiAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnRTdG9yeSgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3N0YXJ0LXNwZWVkcnVuJzpcbiAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnRTcGVlZHJ1bigpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3JldHVybi10aXRsZSc6XG4gICAgICAgIHRoaXMuZW5naW5lLnJldHVyblRvVGl0bGUoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0b2dnbGUtbXV0ZSc6XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ29wZW4tY2hhcic6IHtcbiAgICAgICAgY29uc3QgaWQgPSB0YXJnZXQuZGF0YXNldC5jaGFySWQ7XG4gICAgICAgIGlmIChpZCkgdGhpcy5lbmdpbmUub3BlbkNoYXJhY3RlcihpZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnY2xvc2UtY2hhcic6XG4gICAgICAgIHRoaXMuZW5naW5lLmNsb3NlQ2hhcmFjdGVyKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnYXVkaXQtY2hvaWNlJzoge1xuICAgICAgICBjb25zdCBjaWQgPSB0YXJnZXQuZGF0YXNldC5jaGFySWQ7XG4gICAgICAgIGNvbnN0IGNob2ljZUlkID0gdGFyZ2V0LmRhdGFzZXQuY2hvaWNlSWQ7XG4gICAgICAgIGlmIChjaWQgJiYgY2hvaWNlSWQpIHRoaXMuZW5naW5lLnN1Ym1pdFRyb3BlQXVkaXQoY2lkLCBjaG9pY2VJZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnc2VsZWN0LXRyYWl0Jzoge1xuICAgICAgICBjb25zdCBjaWQgPSB0YXJnZXQuZGF0YXNldC5jaGFySWQ7XG4gICAgICAgIGNvbnN0IHNsb3QgPSB0YXJnZXQuZGF0YXNldC5zbG90IGFzIFNsb3RDYXRlZ29yeSB8IHVuZGVmaW5lZDtcbiAgICAgICAgY29uc3QgdGlkID0gdGFyZ2V0LmRhdGFzZXQudHJhaXRJZDtcbiAgICAgICAgaWYgKGNpZCAmJiBzbG90ICYmIHRpZCkgdGhpcy5lbmdpbmUuc2VsZWN0VHJhaXQoY2lkLCBzbG90LCB0aWQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ29wZW4td3JpdGVycyc6XG4gICAgICAgIHRoaXMuZW5naW5lLm9wZW5Xcml0ZXJzUm9vbSgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2Nsb3NlLXdyaXRlcnMnOlxuICAgICAgICB0aGlzLmVuZ2luZS5jbG9zZVdyaXRlcnNSb29tKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnaGlyZS1jb25zdWx0YW50Jzoge1xuICAgICAgICBjb25zdCBpZCA9IHRhcmdldC5kYXRhc2V0LmNvbnN1bHRhbnRJZCBhcyBDb25zdWx0YW50SWQgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChpZCkgdGhpcy5lbmdpbmUuaGlyZUNvbnN1bHRhbnQoaWQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ29wZW4tcGl0Y2gnOlxuICAgICAgICB0aGlzLmVuZ2luZS5vcGVuUGl0Y2goKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjbG9zZS1waXRjaCc6XG4gICAgICAgIHRoaXMuZW5naW5lLmNsb3NlUGl0Y2goKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdydW4tZm9jdXMnOlxuICAgICAgICB0aGlzLmVuZ2luZS5ydW5Gb2N1c0dyb3VwKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZ3JlZW5saWdodCc6XG4gICAgICAgIHRoaXMuZW5naW5lLmdyZWVubGlnaHRQcm9qZWN0KCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnbmV4dC1wcm9qZWN0JzpcbiAgICAgICAgdGhpcy5lbmdpbmUuYWR2YW5jZUFmdGVyR3JlZW5saWdodCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ29wZW4tZ2xvc3NhcnknOlxuICAgICAgICB0aGlzLmVuZ2luZS50b2dnbGVHbG9zc2FyeSh0cnVlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjbG9zZS1nbG9zc2FyeSc6XG4gICAgICAgIHRoaXMuZW5naW5lLnRvZ2dsZUdsb3NzYXJ5KGZhbHNlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdkaXNtaXNzLWNvbmNlcHQnOlxuICAgICAgICB0aGlzLmVuZ2luZS5kaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGUgPSB0aGlzLmVuZ2luZTtcbiAgICBjb25zdCBwYXJ0czogc3RyaW5nW10gPSBbXTtcblxuICAgIGlmIChlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgcGFydHMucHVzaCh0aGlzLnJlbmRlclRpdGxlU2NyZWVuKCkpO1xuICAgIH0gZWxzZSBpZiAoZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGUuYWN0aXZlQ29uY2VwdElkKSB7XG4gICAgICAgIHBhcnRzLnB1c2godGhpcy5yZW5kZXJDb25jZXB0UG9wdXAoZS5hY3RpdmVDb25jZXB0SWQpKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5zaG93R2xvc3NhcnlNb2RhbCkge1xuICAgICAgICBwYXJ0cy5wdXNoKHRoaXMucmVuZGVyR2xvc3NhcnlNb2RhbCgpKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5hY3RpdmVDaGFyYWN0ZXJJZCkge1xuICAgICAgICBwYXJ0cy5wdXNoKHRoaXMucmVuZGVyQ2hhcmFjdGVyTW9kYWwoZS5hY3RpdmVDaGFyYWN0ZXJJZCkpO1xuICAgICAgfSBlbHNlIGlmIChlLnNob3dXcml0ZXJzUm9vbSkge1xuICAgICAgICBwYXJ0cy5wdXNoKHRoaXMucmVuZGVyV3JpdGVyc1Jvb21Nb2RhbCgpKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5zaG93UGl0Y2hNb2RhbCkge1xuICAgICAgICBwYXJ0cy5wdXNoKHRoaXMucmVuZGVyUGl0Y2hNb2RhbCgpKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHBhcnRzLnB1c2godGhpcy5yZW5kZXJQbGF5U2NyZWVuKCkpO1xuICAgICAgfVxuICAgICAgaWYgKGUudG9hc3RNZXNzYWdlKSB7XG4gICAgICAgIHBhcnRzLnB1c2goYDxkaXYgY2xhc3M9XCJ0b2FzdC1iYW5uZXJcIiByb2xlPVwic3RhdHVzXCI+JHtlc2MoZS50b2FzdE1lc3NhZ2UpfTwvZGl2PmApO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHBhcnRzLnB1c2godGhpcy5yZW5kZXJHYW1lT3ZlclNjcmVlbigpKTtcbiAgICB9XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gcGFydHMuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlU2NyZWVuKCk6IHN0cmluZyB7XG4gICAgY29uc3QgeyBzYXZlRGF0YSB9ID0gdGhpcy5lbmdpbmU7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICBjb25zdCBncmVlbmxpdENvdW50ID0gc2F2ZURhdGEuZ3JlZW5saXRQcm9qZWN0cy5sZW5ndGg7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS10b3AtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLXBpbGxcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1tdXRlXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBTb3VuZFwiPlxuICAgICAgICAgICAgJHttdXRlZCA/ICdcdUQ4M0RcdUREMDcgTXV0ZWQnIDogJ1x1RDgzRFx1REQwQSBTb3VuZCBPbid9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1tYXJxdWVlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNsYXBwZXItYmFkZ2VcIj5cdUQ4M0NcdURGQUMgU1VOQkVBTSBQSUNUVVJFUyBcdTIwMjIgTUVESUEgTElURVJBQ1kgU1RVRElPPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwiZ2FtZS10aXRsZVwiPkJFWU9ORCBUSEUgVFJPUEU8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwiZ2FtZS1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgQXVkaXQgZmxhdCBmaWxtIGNsaWNoXHUwMEU5cywgZGl2ZXJzaWZ5IHlvdXIgd3JpdGVycycgcm9vbSwgYW5kIGNyYWZ0IGF1dGhlbnRpYyBjaGFyYWN0ZXJzIHRoYXQgd2luIG92ZXIgdG91Z2ggc3R1ZGlvIGV4ZWN1dGl2ZXMuXG4gICAgICAgICAgPC9wPlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhc3Qtc3RyaXBcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3BvcnRyYWl0cy9yYXluYS5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvcG9ydHJhaXRzL3RvYnkucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3BvcnRyYWl0cy9hbWFyYS5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvcG9ydHJhaXRzL21heWEucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3BvcnRyYWl0cy9yZXgucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jdGEtcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLWxnXCIgZGF0YS1hY3Rpb249XCJzdGFydC1zdG9yeVwiPlxuICAgICAgICAgICAgICBcdTI1QjYgU3RhcnQgU3R1ZGlvIENhbXBhaWduXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5IGJ0bi1sZ1wiIGRhdGEtYWN0aW9uPVwic3RhcnQtc3BlZWRydW5cIj5cbiAgICAgICAgICAgICAgXHUyNkExIFNwZWVkLVJ1biBDYXN0aW5nICgyOjAwKVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtc3RhdHMtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtY2hpcFwiPlx1RDgzQ1x1REZDNiBCZXN0IFNjb3JlOiA8c3Ryb25nPiR7c2F2ZURhdGEuYmVzdFNjb3JlfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1jaGlwXCI+XHVEODNDXHVERkFDIEZpbG1zIEdyZWVubGl0OiA8c3Ryb25nPiR7Z3JlZW5saXRDb3VudH0vMzwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1jaGlwXCI+XHVEODNEXHVEQ0RBIFRlcm1zIExlYXJuZWQ6IDxzdHJvbmc+JHtzYXZlRGF0YS51bmxvY2tlZEdsb3NzYXJ5Lmxlbmd0aH0vJHtPYmplY3Qua2V5cyhHTE9TU0FSWSkubGVuZ3RofTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbEJhbm5lcigpOiBzdHJpbmcge1xuICAgIGNvbnN0IHN0ZXAgPSB0aGlzLmVuZ2luZS50dXRvcmlhbFN0ZXA7XG4gICAgaWYgKHN0ZXAgPT09IDApIHJldHVybiAnJztcblxuICAgIGNvbnN0IHN0ZXBzOiBSZWNvcmQ8bnVtYmVyLCB7IHRpdGxlOiBzdHJpbmc7IHRleHQ6IHN0cmluZyB9PiA9IHtcbiAgICAgIDE6IHtcbiAgICAgICAgdGl0bGU6ICdTdGVwIDEgb2YgNCBcdTIwMjIgU3BvdCB0aGUgRmxhdCBUcm9wZScsXG4gICAgICAgIHRleHQ6ICdXZWxjb21lLCBQcm9kdWNlciEgQ2xpY2sgQ2FwdC4gUmF5bmEgU29saXNcXCdzIHN0b3J5Ym9hcmQgY2FyZCBiZWxvdyBhbmQgYXVkaXQgdGhlIGNsaWNoXHUwMEU5IGZsYXR0ZW5pbmcgaGVyIGNoYXJhY3Rlci4nLFxuICAgICAgfSxcbiAgICAgIDI6IHtcbiAgICAgICAgdGl0bGU6ICdTdGVwIDIgb2YgNCBcdTIwMjIgRGl2ZXJzaWZ5IHRoZSBXcml0ZXJzXFwnIFJvb20nLFxuICAgICAgICB0ZXh0OiAnR3JlYXQgY2F0Y2ghIE5vdyBoaXJlIGEgV3JpdGVyc1xcJyBSb29tIHBlcnNwZWN0aXZlIChlaXRoZXIgaW5zaWRlIHRoZSBjYXJkIG9yIHZpYSB0aGUgV3JpdGVyc1xcJyBSb29tIGJ1dHRvbikgdG8gdW5sb2NrIGF1dGhlbnRpYyB0cmFpdHMuJyxcbiAgICAgIH0sXG4gICAgICAzOiB7XG4gICAgICAgIHRpdGxlOiAnU3RlcCAzIG9mIDQgXHUyMDIyIEJ1aWxkIGEgTnVhbmNlZCBBcmMnLFxuICAgICAgICB0ZXh0OiAnU2xvdCBhbGwgMyBhdXRoZW50aWMgYXJjIHRpbGVzIChNb3RpdmF0aW9uLCBGbGF3ICYgR3Jvd3RoLCBBdXRoZW50aWMgRGV0YWlsKSBvbnRvIENhcHQuIFJheW5hXFwncyBjYXJkIHRvIHJhaXNlIGhlciBEZXB0aCBNZXRlci4nLFxuICAgICAgfSxcbiAgICAgIDQ6IHtcbiAgICAgICAgdGl0bGU6ICdTdGVwIDQgb2YgNCBcdTIwMjIgUmVkZXNpZ24gdGhlIEZ1bGwgQ2FzdCcsXG4gICAgICAgIHRleHQ6ICdBd2Vzb21lIHdvcmsgb24gUmF5bmEhIEF1ZGl0IGFuZCB1cGdyYWRlIFRvYnkgJiBEci4gQW1hcmEgdG9vLCB0aGVuIGNsaWNrIFBpdGNoIHRvIEV4ZWN1dGl2ZSB0byBwcmVzZW50IEZvY3VzIEdyb3VwIHByb29mIScsXG4gICAgICB9LFxuICAgICAgNToge1xuICAgICAgICB0aXRsZTogJ0ZpbmFsIFN0ZXAgXHUyMDIyIFBpdGNoIHRvIFN0dWRpbyBFeGVjIFJleCEnLFxuICAgICAgICB0ZXh0OiAnQWxsIDMgY2hhcmFjdGVycyBhcmUgcmVhZHkhIENsaWNrIFBpdGNoIHRvIEV4ZWN1dGl2ZSBiZWxvdywgcnVuIHRoZSBGb2N1cyBHcm91cCBzaW11bGF0aW9uLCBhbmQgZWFybiB0aGUgR1JFRU5MSUdIVCBzdGFtcCEnLFxuICAgICAgfSxcbiAgICB9O1xuXG4gICAgY29uc3QgY3VycmVudCA9IHN0ZXBzW3N0ZXBdO1xuICAgIGlmICghY3VycmVudCkgcmV0dXJuICcnO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1iYW5uZXJcIiByb2xlPVwicmVnaW9uXCIgYXJpYS1sYWJlbD1cIlByb2R1Y2VyIFR1dG9yaWFsIEd1aWRlXCI+XG4gICAgICAgIDxpbWcgY2xhc3M9XCJ0dXRvcmlhbC1hdmF0YXJcIiBzcmM9XCJhc3NldHMvcG9ydHJhaXRzL21heWEucG5nXCIgYWx0PVwiTWVudG9yIE1heWEgQ2hlblwiIC8+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1jb3B5XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLXRpdGxlXCI+JHtlc2MoY3VycmVudC50aXRsZSl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLXRleHRcIj4ke2VzYyhjdXJyZW50LnRleHQpfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBsYXlTY3JlZW4oKTogc3RyaW5nIHtcbiAgICBjb25zdCBlID0gdGhpcy5lbmdpbmU7XG4gICAgY29uc3QgcHJvamVjdCA9IGUuY3VycmVudFByb2plY3Q7XG4gICAgY29uc3QgYXV0aCA9IGUuZ2V0TGluZXVwQXV0aGVudGljaXR5KCk7XG4gICAgY29uc3QgYWxsUmVhZHkgPSBlLmFyZUFsbENoYXJhY3RlcnNSZWFkeSgpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgY29uc3QgZ2xvc3NhcnlDb3VudCA9IGUuc2F2ZURhdGEudW5sb2NrZWRHbG9zc2FyeS5sZW5ndGg7XG4gICAgY29uc3QgdG90YWxHbG9zc2FyeSA9IE9iamVjdC5rZXlzKEdMT1NTQVJZKS5sZW5ndGg7XG5cbiAgICBjb25zdCB0aW1lckh0bWwgPVxuICAgICAgZS5tb2RlID09PSAnc3BlZWRydW4nXG4gICAgICAgID8gYDxkaXYgY2xhc3M9XCJodWQtcGlsbCBodWQtdGltZXIgJHtlLnRpbWVyU2Vjb25kcyA8PSAyMCA/ICd0aW1lci11cmdlbnQnIDogJyd9XCI+XHUyM0YxICR7Zm9ybWF0VGltZXIoZS50aW1lclNlY29uZHMpfTwvZGl2PmBcbiAgICAgICAgOiAnJztcblxuICAgIGNvbnN0IGNhcmRzSHRtbCA9IHByb2plY3QuY2hhcmFjdGVyc1xuICAgICAgLm1hcCgoY2gpID0+IHRoaXMucmVuZGVyU3Rvcnlib2FyZENhcmQoY2gpKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgaGlyZWRQaWxscyA9XG4gICAgICBlLmhpcmVkQ29uc3VsdGFudHMuc2l6ZSA+IDBcbiAgICAgICAgPyBBcnJheS5mcm9tKGUuaGlyZWRDb25zdWx0YW50cylcbiAgICAgICAgICAgIC5tYXAoKGlkKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IGMgPSBDT05TVUxUQU5UUy5maW5kKCh4KSA9PiB4LmlkID09PSBpZCk7XG4gICAgICAgICAgICAgIHJldHVybiBjID8gYDxzcGFuIGNsYXNzPVwiaGlyZWQtdGFnXCI+JHtjLmljb259ICR7ZXNjKGMubmFtZS5zcGxpdCgnICcpWzBdKX08L3NwYW4+YCA6ICcnO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5qb2luKCcnKVxuICAgICAgICA6ICc8c3BhbiBjbGFzcz1cIm11dGVkLWhpbnRcIj5ObyBwZXJzcGVjdGl2ZXMgaGlyZWQgeWV0PC9zcGFuPic7XG5cbiAgICBjb25zdCB3cml0ZXJzUHVsc2UgPSBlLnR1dG9yaWFsU3RlcCA9PT0gMiA/ICd0dXRvcmlhbC1wdWxzZScgOiAnJztcbiAgICBjb25zdCBwaXRjaFB1bHNlID0gYWxsUmVhZHkgfHwgZS50dXRvcmlhbFN0ZXAgPT09IDUgPyAndHV0b3JpYWwtcHVsc2UnIDogJyc7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInBsYXktc2hlbGxcIj5cbiAgICAgICAgPGhlYWRlciBjbGFzcz1cInRvcC1odWRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxlZnRcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJodWQtYnRuXCIgZGF0YS1hY3Rpb249XCJyZXR1cm4tdGl0bGVcIiB0aXRsZT1cIk1haW4gTWVudVwiPlx1RDgzQ1x1REZBQyBNZW51PC9idXR0b24+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJvamVjdC1iYWRnZVwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInByb2plY3QtZXBcIj4ke2VzYyhwcm9qZWN0LmVwaXNvZGVMYWJlbCl9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3Ryb25nIGNsYXNzPVwicHJvamVjdC10aXRsZVwiPiR7ZXNjKHByb2plY3QudGl0bGUpfTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNlbnRlclwiPlxuICAgICAgICAgICAgJHt0aW1lckh0bWx9XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIiB0aXRsZT1cIlN0dWRpbyBCdWRnZXQgVG9rZW5zIGZvciBoaXJpbmcgV3JpdGVycycgUm9vbSBQZXJzcGVjdGl2ZXNcIj5cbiAgICAgICAgICAgICAgXHVEODNDXHVERjlGIEJ1ZGdldDogPHN0cm9uZz4ke2UuYnVkZ2V0fTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGwgaHVkLW1ldGVyLXBpbGxcIiB0aXRsZT1cIkF2ZXJhZ2UgY2hhcmFjdGVyIGRlcHRoIGFjcm9zcyB5b3VyIGxpbmV1cFwiPlxuICAgICAgICAgICAgICA8c3Bhbj5BdXRoZW50aWNpdHk8L3NwYW4+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLW1ldGVyXCI+PGRpdiBjbGFzcz1cIm1pbmktbWV0ZXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHthdXRofSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4ke2F1dGh9JTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cdTJCNTAgPHN0cm9uZz4ke2Uuc2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXJpZ2h0XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0blwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiPlx1RDgzRFx1RENEQSBHbG9zc2FyeSAoJHtnbG9zc2FyeUNvdW50fS8ke3RvdGFsR2xvc3Nhcnl9KTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1tdXRlXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBBdWRpb1wiPiR7bXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnfTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2hlYWRlcj5cblxuICAgICAgICAke3RoaXMucmVuZGVyVHV0b3JpYWxCYW5uZXIoKX1cblxuICAgICAgICA8bWFpbiBjbGFzcz1cInN0b3J5Ym9hcmQtc3RhZ2VcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibG9nbGluZS1zdHJpcFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2dsaW5lLXRhZ1wiPlNDUklQVCBMT0dMSU5FPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2dsaW5lLXRleHRcIj4ke2VzYyhwcm9qZWN0LmxvZ2xpbmUpfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdG9yeWJvYXJkLWdyaWRcIj5cbiAgICAgICAgICAgICR7Y2FyZHNIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L21haW4+XG5cbiAgICAgICAgPGZvb3RlciBjbGFzcz1cImJvdHRvbS1kb2NrXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRvY2std3JpdGVyc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi13cml0ZXJzICR7d3JpdGVyc1B1bHNlfVwiIGRhdGEtYWN0aW9uPVwib3Blbi13cml0ZXJzXCI+XG4gICAgICAgICAgICAgIFx1MjcwRFx1RkUwRiBXcml0ZXJzJyBSb29tICgke2UuaGlyZWRDb25zdWx0YW50cy5zaXplfS80KVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGlyZWQtbGlzdFwiPiR7aGlyZWRQaWxsc308L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkb2NrLXBpdGNoXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXBpdGNoICR7cGl0Y2hQdWxzZX1cIiBkYXRhLWFjdGlvbj1cIm9wZW4tcGl0Y2hcIj5cbiAgICAgICAgICAgICAgXHVEODNDXHVERkE1IFBpdGNoIHRvIEV4ZWN1dGl2ZSAke2FsbFJlYWR5ID8gJ1x1MjcxMycgOiAnJ31cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Zvb3Rlcj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN0b3J5Ym9hcmRDYXJkKGNoOiBDaGFyYWN0ZXJEZWYpOiBzdHJpbmcge1xuICAgIGNvbnN0IGUgPSB0aGlzLmVuZ2luZTtcbiAgICBjb25zdCBwcm9nID0gZS5wcm9ncmVzc1tjaC5pZF07XG4gICAgY29uc3QgZGVwdGggPSBlLmdldENoYXJhY3RlckRlcHRoKGNoLmlkKTtcbiAgICBjb25zdCBzdGFycyA9IGUuZ2V0Q2hhcmFjdGVyU3RhcnMoY2guaWQpO1xuICAgIGNvbnN0IHNsb3RDb3VudCA9IHByb2cgPyBPYmplY3Qua2V5cyhwcm9nLnNlbGVjdGVkVHJhaXRzKS5sZW5ndGggOiAwO1xuICAgIGNvbnN0IGlzQ29tcGxldGUgPSBCb29sZWFuKHByb2c/LmF1ZGl0ZWQgJiYgc2xvdENvdW50ID09PSAzKTtcblxuICAgIGNvbnN0IHN0YXR1c0JhZGdlID0gaXNDb21wbGV0ZVxuICAgICAgPyBgPHNwYW4gY2xhc3M9XCJzdGF0dXMtcGlsbCBzdGF0dXMtZG9uZVwiPlx1MjcxMyBBdXRoZW50aWMgQXJjPC9zcGFuPmBcbiAgICAgIDogcHJvZz8uYXVkaXRlZFxuICAgICAgICA/IGA8c3BhbiBjbGFzcz1cInN0YXR1cy1waWxsIHN0YXR1cy1wcm9ncmVzc1wiPlRyb3BlIEZsYWdnZWQgKCR7c2xvdENvdW50fS8zKTwvc3Bhbj5gXG4gICAgICAgIDogYDxzcGFuIGNsYXNzPVwic3RhdHVzLXBpbGwgc3RhdHVzLWZsYXRcIj5cdTI2QTAgRmxhdCBDbGljaFx1MDBFOTwvc3Bhbj5gO1xuXG4gICAgY29uc3Qgc3RhclN0ciA9ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKTtcbiAgICBjb25zdCBzaG91bGRQdWxzZSA9IGUudHV0b3JpYWxTdGVwID09PSAxICYmIGNoLmlkID09PSAncmF5bmEnO1xuXG4gICAgY29uc3Qgc2VsZWN0ZWRTdW1tYXJ5ID0gU0xPVF9NRVRBLm1hcCgocykgPT4ge1xuICAgICAgY29uc3QgdHJhaXQgPSBlLmdldFNlbGVjdGVkVHJhaXQoY2guaWQsIHMua2V5KTtcbiAgICAgIGlmICghdHJhaXQpIHtcbiAgICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwiY2FyZC1zbG90LXJvdyBlbXB0eVwiPiR7cy5pY29ufSAke3MubGFiZWx9OiA8ZW0+Tm90IHNsb3R0ZWQ8L2VtPjwvZGl2PmA7XG4gICAgICB9XG4gICAgICByZXR1cm4gYDxkaXYgY2xhc3M9XCJjYXJkLXNsb3Qtcm93ICR7dHJhaXQuaXNDbGljaGUgPyAnY2xpY2hlJyA6ICdhdXRoJ31cIj4ke3MuaWNvbn0gPHN0cm9uZz4ke2VzYyh0cmFpdC50aXRsZSl9PC9zdHJvbmc+PC9kaXY+YDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8YXJ0aWNsZSBjbGFzcz1cInN0b3J5Ym9hcmQtY2FyZCAke2lzQ29tcGxldGUgPyAnY2FyZC1jb21wbGV0ZScgOiAnJ30gJHtzaG91bGRQdWxzZSA/ICd0dXRvcmlhbC1wdWxzZScgOiAnJ31cIiBkYXRhLWFjdGlvbj1cIm9wZW4tY2hhclwiIGRhdGEtY2hhci1pZD1cIiR7Y2guaWR9XCIgdGFiaW5kZXg9XCIwXCIgcm9sZT1cImJ1dHRvblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1waW5cIiBhcmlhLWhpZGRlbj1cInRydWVcIj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtaGVhZGVyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBvcnRyYWl0LWZyYW1lXCIgc3R5bGU9XCItLWFjY2VudDoke2NoLmFjY2VudENvbG9yfVwiPlxuICAgICAgICAgICAgPGltZyBzcmM9XCIke2NoLnBvcnRyYWl0fVwiIGFsdD1cIiR7ZXNjKGNoLm5hbWUpfVwiIC8+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXJvbGVcIj4ke2VzYyhjaC5yb2xlKX08L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cImNhcmQtbmFtZVwiPiR7ZXNjKGNoLm5hbWUpfTwvaDI+XG4gICAgICAgICAgICAke3N0YXR1c0JhZGdlfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ib2R5XCI+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgICFwcm9nPy5hdWRpdGVkXG4gICAgICAgICAgICAgID8gYDxwIGNsYXNzPVwiZmxhdC1kcmFmdC1ib3hcIj48c3Ryb25nPiR7ZXNjKGNoLmZsYXRUcm9wZU5hbWUpfTo8L3N0cm9uZz4gJHtlc2MoY2guZmxhdFN1bW1hcnkpfTwvcD5gXG4gICAgICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJjYXJkLXNsb3RzLXByZXZpZXdcIj4ke3NlbGVjdGVkU3VtbWFyeX08L2Rpdj5gXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1mb290ZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVwdGgtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXJzXCIgYXJpYS1sYWJlbD1cIiR7c3RhcnN9IG9mIDMgZGVwdGggc3RhcnNcIj4ke3N0YXJTdHJ9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkZXB0aC1udW1cIj5EZXB0aCAke2RlcHRofSU8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXJkLWN0YVwiPiR7aXNDb21wbGV0ZSA/ICdSZWZpbmUgQ2FyZCBcdTIxOTInIDogcHJvZz8uYXVkaXRlZCA/ICdCdWlsZCBBcmMgXHUyMTkyJyA6ICdBdWRpdCBUcm9wZSBcdTIxOTInfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2FydGljbGU+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2hhcmFjdGVyTW9kYWwoY2hhcklkOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIGNvbnN0IGUgPSB0aGlzLmVuZ2luZTtcbiAgICBjb25zdCBjaCA9IGUuY3VycmVudFByb2plY3QuY2hhcmFjdGVycy5maW5kKChjKSA9PiBjLmlkID09PSBjaGFySWQpO1xuICAgIGNvbnN0IHByb2cgPSBlLnByb2dyZXNzW2NoYXJJZF07XG4gICAgaWYgKCFjaCB8fCAhcHJvZykgcmV0dXJuICcnO1xuXG4gICAgY29uc3QgZGVwdGggPSBlLmdldENoYXJhY3RlckRlcHRoKGNoYXJJZCk7XG5cbiAgICBjb25zdCBhdWRpdEh0bWwgPSBwcm9nLmF1ZGl0ZWRcbiAgICAgID8gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiYXVkaXQtc29sdmVkLWJveFwiPlxuICAgICAgICAgIDxzdHJvbmc+XHUyNzEzIEZsYXQgVHJvcGUgRmxhZ2dlZDo8L3N0cm9uZz4gJHtlc2MoY2guZmxhdFRyb3BlTmFtZSl9XG4gICAgICAgICAgPHA+JHtlc2MoZS5hdWRpdEZlZWRiYWNrPy50ZXh0ID8/ICdZb3UgaWRlbnRpZmllZCB0aGUgc3RlcmVvdHlwZSBob2xkaW5nIHRoaXMgY2hhcmFjdGVyIGJhY2suIE5vdyByZXBsYWNlIGl0IHdpdGggYXV0aGVudGljIGFyYyB0aWxlcyEnKX08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgOiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhdWRpdC1ib3hcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcC1sYWJlbFwiPlNURVAgMSBcdTIwMjIgU1BPVCBUSEUgRkxBVCBUUk9QRTwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwiYXVkaXQtcHJvbXB0XCI+JHtlc2MoY2guYXVkaXRQcm9tcHQpfTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXVkaXQtY2hvaWNlc1wiPlxuICAgICAgICAgICAgJHtjaC5hdWRpdENob2ljZXNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAoY2hvaWNlKSA9PiBgXG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJhdWRpdC1jaG9pY2UtYnRuXCIgZGF0YS1hY3Rpb249XCJhdWRpdC1jaG9pY2VcIiBkYXRhLWNoYXItaWQ9XCIke2NoLmlkfVwiIGRhdGEtY2hvaWNlLWlkPVwiJHtjaG9pY2UuaWR9XCI+XG4gICAgICAgICAgICAgICAgJHtlc2MoY2hvaWNlLmxhYmVsKX1cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICBgLFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgZS5hdWRpdEZlZWRiYWNrXG4gICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJhdWRpdC1mZWVkYmFjayAke2UuYXVkaXRGZWVkYmFjay5vayA/ICdvaycgOiAnZXJyJ31cIj4ke2VzYyhlLmF1ZGl0RmVlZGJhY2sudGV4dCl9PC9kaXY+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICBjb25zdCBzbG90c0h0bWwgPSBTTE9UX01FVEEubWFwKChzbG90TWV0YSkgPT4ge1xuICAgICAgY29uc3Qgb3B0aW9ucyA9IGNoLnRyYWl0c1tzbG90TWV0YS5rZXldO1xuICAgICAgY29uc3QgY3VycmVudElkID0gcHJvZy5zZWxlY3RlZFRyYWl0c1tzbG90TWV0YS5rZXldO1xuXG4gICAgICBjb25zdCBvcHRpb25zSHRtbCA9IG9wdGlvbnNcbiAgICAgICAgLm1hcCgob3B0KSA9PiB7XG4gICAgICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IGN1cnJlbnRJZCA9PT0gb3B0LmlkO1xuICAgICAgICAgIGNvbnN0IHJlcUNvbnN1bHRhbnQgPSBvcHQucmVxdWlyZXNDb25zdWx0YW50XG4gICAgICAgICAgICA/IENPTlNVTFRBTlRTLmZpbmQoKGMpID0+IGMuaWQgPT09IG9wdC5yZXF1aXJlc0NvbnN1bHRhbnQpXG4gICAgICAgICAgICA6IG51bGw7XG4gICAgICAgICAgY29uc3QgaXNMb2NrZWQgPSBCb29sZWFuKFxuICAgICAgICAgICAgb3B0LnJlcXVpcmVzQ29uc3VsdGFudCAmJiAhZS5oaXJlZENvbnN1bHRhbnRzLmhhcyhvcHQucmVxdWlyZXNDb25zdWx0YW50KSxcbiAgICAgICAgICApO1xuXG4gICAgICAgICAgaWYgKGlzTG9ja2VkICYmIHJlcUNvbnN1bHRhbnQpIHtcbiAgICAgICAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IGUuYnVkZ2V0ID49IHJlcUNvbnN1bHRhbnQuY29zdDtcbiAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmFpdC10aWxlIGxvY2tlZFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmFpdC10b3BcIj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJhaXQtdGl0bGVcIj5cdUQ4M0RcdUREMTIgJHtlc2Mob3B0LnRpdGxlKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyYWl0LWJhZGdlIGJhZGdlLWxvY2tlZFwiPk5lZWRzICR7ZXNjKHJlcUNvbnN1bHRhbnQucm9sZSl9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidHJhaXQtZGVzY1wiPiR7ZXNjKG9wdC5kZXNjcmlwdGlvbil9PC9wPlxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4taGlyZS1pbmxpbmVcIiBkYXRhLWFjdGlvbj1cImhpcmUtY29uc3VsdGFudFwiIGRhdGEtY29uc3VsdGFudC1pZD1cIiR7cmVxQ29uc3VsdGFudC5pZH1cIiAke2NhbkFmZm9yZCA/ICcnIDogJ2Rpc2FibGVkJ30+XG4gICAgICAgICAgICAgICAgICAke3JlcUNvbnN1bHRhbnQuaWNvbn0gSGlyZSAke2VzYyhyZXFDb25zdWx0YW50Lm5hbWUpfSAoJHtyZXFDb25zdWx0YW50LmNvc3R9IEJ1ZGdldClcbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICBgO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwidHJhaXQtdGlsZSAke2lzU2VsZWN0ZWQgPyAnc2VsZWN0ZWQnIDogJyd9ICR7b3B0LmlzQ2xpY2hlID8gJ3RpbGUtY2xpY2hlJyA6ICd0aWxlLWF1dGgnfVwiXG4gICAgICAgICAgICAgIGRhdGEtYWN0aW9uPVwic2VsZWN0LXRyYWl0XCJcbiAgICAgICAgICAgICAgZGF0YS1jaGFyLWlkPVwiJHtjaC5pZH1cIlxuICAgICAgICAgICAgICBkYXRhLXNsb3Q9XCIke3Nsb3RNZXRhLmtleX1cIlxuICAgICAgICAgICAgICBkYXRhLXRyYWl0LWlkPVwiJHtvcHQuaWR9XCJcbiAgICAgICAgICAgICAgJHshcHJvZy5hdWRpdGVkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRyYWl0LXRvcFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJhaXQtdGl0bGVcIj4ke2lzU2VsZWN0ZWQgPyAnXHUyNzEzICcgOiAnJ30ke2VzYyhvcHQudGl0bGUpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyYWl0LWJhZGdlICR7b3B0LmlzQ2xpY2hlID8gJ2JhZGdlLWNsaWNoZScgOiAnYmFkZ2UtYXV0aCd9XCI+XG4gICAgICAgICAgICAgICAgICAke29wdC5pc0NsaWNoZSA/ICdTYWZlIENsaWNoXHUwMEU5JyA6IGArJHtvcHQuZGVwdGhQb2ludHN9IERlcHRoYH1cbiAgICAgICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8cCBjbGFzcz1cInRyYWl0LWRlc2NcIj4ke2VzYyhvcHQuZGVzY3JpcHRpb24pfTwvcD5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIGA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInNsb3QtZ3JvdXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xvdC1oZWFkaW5nXCI+JHtzbG90TWV0YS5pY29ufSAke3Nsb3RNZXRhLmxhYmVsfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmFpdC1ncmlkXCI+JHtvcHRpb25zSHRtbH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBjaGFyLW1vZGFsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCIke2VzYyhjaC5uYW1lKX0gQ2hhcmFjdGVyIERlcHRoIENhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhci1tb2RhbC10aXRsZVwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5DSEFSQUNURVItREVQVEggQ0FSRDwvc3Bhbj5cbiAgICAgICAgICAgICAgPGgyPiR7ZXNjKGNoLm5hbWUpfSA8c3BhbiBjbGFzcz1cInJvbGUtc3ViXCI+XHUyMDIyICR7ZXNjKGNoLnJvbGUpfTwvc3Bhbj48L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhci1tb2RhbC1yaWdodFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVwdGgtbWV0ZXItd3JhcFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuPkRlcHRoIDxzdHJvbmc+JHtkZXB0aH0lPC9zdHJvbmc+PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZXB0aC1iYXJcIj48ZGl2IGNsYXNzPVwiZGVwdGgtYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7ZGVwdGh9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1jbG9zZVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtY2hhclwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhci1tb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhci1jb2wtbGVmdFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhci1wb3J0cmFpdC1sZ1wiIHN0eWxlPVwiLS1hY2NlbnQ6JHtjaC5hY2NlbnRDb2xvcn1cIj5cbiAgICAgICAgICAgICAgICA8aW1nIHNyYz1cIiR7Y2gucG9ydHJhaXR9XCIgYWx0PVwiJHtlc2MoY2gubmFtZSl9XCIgLz5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkcmFmdC1ub3RlXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRyYWZ0LW5vdGUtbGFiZWxcIj5PUklHSU5BTCBEUkFGVCAxPC9kaXY+XG4gICAgICAgICAgICAgICAgPHA+JHtlc2MoY2guZmxhdFN1bW1hcnkpfTwvcD5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICR7YXVkaXRIdG1sfVxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaGFyLWNvbC1yaWdodCAkeyFwcm9nLmF1ZGl0ZWQgPyAnc2xvdHMtZGltbWVkJyA6ICcnfVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcC1sYWJlbFwiPlxuICAgICAgICAgICAgICAgIFNURVAgMiBcdTIwMjIgQlVJTEQgQSBNVUxUSS1ESU1FTlNJT05BTCBBUkMgJHshcHJvZy5hdWRpdGVkID8gJyhDb21wbGV0ZSBTdGVwIDEgRmlyc3QpJyA6ICcnfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgJHtzbG90c0h0bWx9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZm9vdGVyLXRpcFwiPlx1RDgzQ1x1REY5RiBSZW1haW5pbmcgV3JpdGVycycgUm9vbSBCdWRnZXQ6IDxzdHJvbmc+JHtlLmJ1ZGdldH08L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cImNsb3NlLWNoYXJcIj5TYXZlICZhbXA7IENsb3NlIFx1MjcxMzwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldyaXRlcnNSb29tTW9kYWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBlID0gdGhpcy5lbmdpbmU7XG4gICAgY29uc3QgY2FyZHMgPSBDT05TVUxUQU5UUy5tYXAoKGMpID0+IHtcbiAgICAgIGNvbnN0IGhpcmVkID0gZS5oaXJlZENvbnN1bHRhbnRzLmhhcyhjLmlkKTtcbiAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IGUuYnVkZ2V0ID49IGMuY29zdDtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb25zdWx0YW50LWNhcmQgJHtoaXJlZCA/ICdoaXJlZCcgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uc3VsdGFudC1pY29uXCI+JHtjLmljb259PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnN1bHRhbnQtaW5mb1wiPlxuICAgICAgICAgICAgPGgzPiR7ZXNjKGMubmFtZSl9PC9oMz5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zdWx0YW50LXJvbGVcIj4ke2VzYyhjLnJvbGUpfTwvZGl2PlxuICAgICAgICAgICAgPHA+JHtlc2MoYy5zcGVjaWFsdHkpfTwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zdWx0YW50LW1ldGFcIj5Gb2N1cyBHcm91cCBCb251czogKyR7Yy5yZXNvbmFuY2VCb251c30lIEF1ZGllbmNlIFJlc29uYW5jZTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zdWx0YW50LWFjdGlvblwiPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgaGlyZWRcbiAgICAgICAgICAgICAgICA/IGA8c3BhbiBjbGFzcz1cImhpcmVkLWJhZGdlXCI+XHUyNzEzIEluIFJvb208L3NwYW4+YFxuICAgICAgICAgICAgICAgIDogYDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiaGlyZS1jb25zdWx0YW50XCIgZGF0YS1jb25zdWx0YW50LWlkPVwiJHtjLmlkfVwiICR7Y2FuQWZmb3JkID8gJycgOiAnZGlzYWJsZWQnfT5cbiAgICAgICAgICAgICAgICAgICAgSGlyZSAoJHtjLmNvc3R9IFx1RDgzQ1x1REY5RilcbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPmBcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCB3cml0ZXJzLW1vZGFsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJXcml0ZXJzIFJvb20gUGVyc3BlY3RpdmVzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RhbC1leWVicm93XCI+T1BFTiBUSEUgR0FURSBcdTIwMjIgRElWRVJTSUZZIFBFUlNQRUNUSVZFUzwvc3Bhbj5cbiAgICAgICAgICAgICAgPGgyPldyaXRlcnMnIFJvb20gQ29uc3VsdGFudHM8L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhci1tb2RhbC1yaWdodFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1waWxsXCI+XHVEODNDXHVERjlGIEJ1ZGdldDogPHN0cm9uZz4ke2UuYnVkZ2V0fTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1jbG9zZVwiIGRhdGEtYWN0aW9uPVwiY2xvc2Utd3JpdGVyc1wiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keS1zY3JvbGxcIj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtaW50cm9cIj5cbiAgICAgICAgICAgICAgR3JlYXQgc3RvcmllcyBjb21lIGZyb20gYSByb29tIGZ1bGwgb2YgZGlmZmVyZW50IGxpZmUgZXhwZXJpZW5jZXMuIEhpcmUgcGVyc3BlY3RpdmVzIGJlbG93IHRvIHVubG9jayBhdXRoZW50aWMgY2hhcmFjdGVyIHRyYWl0cyBhbmQgYm9vc3QgRm9jdXMgR3JvdXAgcmVzb25hbmNlIVxuICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnN1bHRhbnRzLWdyaWRcIj4ke2NhcmRzfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmb290ZXItdGlwXCI+VGlwOiBZb3UgY2FuIGFsc28gaGlyZSBjb25zdWx0YW50cyBkaXJlY3RseSBmcm9tIGxvY2tlZCB0cmFpdCBzbG90cy48L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwiY2xvc2Utd3JpdGVyc1wiPkJhY2sgdG8gU3Rvcnlib2FyZDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBpdGNoTW9kYWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBlID0gdGhpcy5lbmdpbmU7XG4gICAgY29uc3QgcHJvamVjdCA9IGUuY3VycmVudFByb2plY3Q7XG4gICAgY29uc3QgcmVzID0gZS5sYXN0Rm9jdXNSZXN1bHQ7XG4gICAgY29uc3QgYWxsUmVhZHkgPSBlLmFyZUFsbENoYXJhY3RlcnNSZWFkeSgpO1xuXG4gICAgbGV0IHJleExpbmUgPSBwcm9qZWN0LmV4ZWNPYmplY3Rpb247XG4gICAgaWYgKGUucHJvamVjdEdyZWVubGl0KSB7XG4gICAgICByZXhMaW5lID0gcHJvamVjdC5leGVjV2luTGluZTtcbiAgICB9IGVsc2UgaWYgKHJlcykge1xuICAgICAgcmV4TGluZSA9IHJlcy5wYXNzZWQgPyBwcm9qZWN0LmV4ZWNXaW5MaW5lIDogcHJvamVjdC5leGVjUmVqZWN0TGluZTtcbiAgICB9XG5cbiAgICBjb25zdCBmb2N1c0h0bWwgPSByZXNcbiAgICAgID8gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZm9jdXMtcmVzdWx0c1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmb2N1cy1vdmVyYWxsICR7cmVzLnBhc3NlZCA/ICdwYXNzJyA6ICdmYWlsJ31cIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwib3ZlcmFsbC1sYWJlbFwiPkZPQ1VTIEdST1VQIE9WRVJBTEwgU0NPUkU8L3NwYW4+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJvdmVyYWxsLXNjb3JlXCI+JHtyZXMub3ZlcmFsbFNjb3JlfSU8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRocmVzaG9sZC10YWdcIj5UYXJnZXQ6ICR7cHJvamVjdC5wYXNzVGhyZXNob2xkfSU8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXJzLWdyaWRcIj5cbiAgICAgICAgICAgICR7dGhpcy5yZW5kZXJCYXIoJ1x1RDgzQ1x1REYwRCBHbG9iYWwgQXVkaWVuY2VzJywgcmVzLmdsb2JhbFNjb3JlKX1cbiAgICAgICAgICAgICR7dGhpcy5yZW5kZXJCYXIoJ1x1RDgzRFx1REM2OFx1MjAwRFx1RDgzRFx1REM2OVx1MjAwRFx1RDgzRFx1REM2NyBZb3V0aCAmIEZhbWlsaWVzJywgcmVzLnlvdXRoU2NvcmUpfVxuICAgICAgICAgICAgJHt0aGlzLnJlbmRlckJhcignXHVEODNDXHVERkM2IEZpbG0gQ3JpdGljcycsIHJlcy5jcml0aWNzU2NvcmUpfVxuICAgICAgICAgICAgJHt0aGlzLnJlbmRlckJhcignXHVEODNEXHVERDI1IEJveCBPZmZpY2UgQnV6eicsIHJlcy5idXp6U2NvcmUpfVxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInF1b3Rlcy1saXN0XCI+XG4gICAgICAgICAgICAke3Jlcy5xdW90ZXNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAocSkgPT4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicXVvdGUtaXRlbSAke3EucG9zaXRpdmUgPyAncG9zJyA6ICduZWcnfVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicXVvdGUtc2VnXCI+JHtlc2MocS5zZWdtZW50KX06PC9zcGFuPiBcIiR7ZXNjKHEucXVvdGUpfVwiXG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYCxcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgOiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmb2N1cy1wcm9tcHQtYm94XCI+XG4gICAgICAgICAgPGgzPlByb3ZlIEF1dGhlbnRpY2l0eSB3aXRoIEZvY3VzIEdyb3VwIERhdGEhPC9oMz5cbiAgICAgICAgICA8cD5cbiAgICAgICAgICAgIFJleCB0aGlua3Mgc2FmZSBjbGljaFx1MDBFOXMgYXJlIHRoZSBvbmx5IHdheSB0byBzZWxsIHRpY2tldHMuIFJ1biBhIGRpdmVyc2UgVGVzdCBBdWRpZW5jZSBzY3JlZW5pbmcgdG8gbWVhc3VyZSBob3cgY3JpdGljcyBhbmQgZ2xvYmFsIHZpZXdlcnMgcmVhY3QgdG8geW91ciByZXZpc2VkIGNhc3QuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICAhYWxsUmVhZHlcbiAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cIndhcm4tYm94XCI+XHUyNkEwIEhlYWRzIHVwOiBTb21lIGNoYXJhY3RlcnMgb24geW91ciBzdG9yeWJvYXJkIGFyZW4ndCBmdWxseSBhdWRpdGVkICYgc2xvdHRlZCB5ZXQhIEZpbmlzaCBhbGwgMyBjYXJkcyBmb3IgdGhlIHN0cm9uZ2VzdCBzY29yZS48L2Rpdj5gXG4gICAgICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJyZWFkeS1ib3hcIj5cdTI3MTMgQWxsIDMgY2hhcmFjdGVycyBhcmUgYXVkaXRlZCBhbmQgcmVkZXNpZ25lZFx1MjAxNHJlYWR5IHRvIHRlc3QhPC9kaXY+YFxuICAgICAgICAgIH1cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLWxnXCIgZGF0YS1hY3Rpb249XCJydW4tZm9jdXNcIj5cbiAgICAgICAgICAgIFx1RDgzRFx1RENDQSBSdW4gRm9jdXMgR3JvdXAgU2ltdWxhdGlvblxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICBsZXQgZm9vdGVyQ3RhID0gYDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgZGF0YS1hY3Rpb249XCJjbG9zZS1waXRjaFwiPkJhY2sgdG8gU3Rvcnlib2FyZDwvYnV0dG9uPmA7XG4gICAgaWYgKGUucHJvamVjdEdyZWVubGl0KSB7XG4gICAgICBjb25zdCBpc0xhc3QgPSBlLm1vZGUgPT09ICdzcGVlZHJ1bicgfHwgZS5wcm9qZWN0SW5kZXggPj0gMjtcbiAgICAgIGZvb3RlckN0YSA9IGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1ncmVlbmxpZ2h0IGJ0bi1sZ1wiIGRhdGEtYWN0aW9uPVwibmV4dC1wcm9qZWN0XCI+XG4gICAgICAgICAgJHtpc0xhc3QgPyAnXHVEODNDXHVERkM2IFZpZXcgU3R1ZGlvIFN1bW1hcnkgXHUyMTkyJyA6ICdcdUQ4M0NcdURGQUMgTmV4dCBGaWxtIFByb2plY3QgXHUyMTkyJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuICAgIH0gZWxzZSBpZiAocmVzPy5wYXNzZWQpIHtcbiAgICAgIGZvb3RlckN0YSA9IGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBkYXRhLWFjdGlvbj1cImNsb3NlLXBpdGNoXCI+UmV2aWV3IENhc3Q8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1ncmVlbmxpZ2h0IGJ0bi1sZyB0dXRvcmlhbC1wdWxzZVwiIGRhdGEtYWN0aW9uPVwiZ3JlZW5saWdodFwiPlxuICAgICAgICAgIFx1MjcwNSBTVEFNUCBHUkVFTkxJR0hUIVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIGlmIChyZXMgJiYgIXJlcy5wYXNzZWQpIHtcbiAgICAgIGZvb3RlckN0YSA9IGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgZGF0YS1hY3Rpb249XCJjbG9zZS1waXRjaFwiPlx1MjE5MCBJbXByb3ZlIFN0b3J5Ym9hcmQgQ2FzdDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIHBpdGNoLW1vZGFsICR7ZS5wcm9qZWN0R3JlZW5saXQgPyAnaXMtZ3JlZW5saXQnIDogJyd9XCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJTdHVkaW8gRXhlY3V0aXZlIFBpdGNoIFJvb21cIj5cbiAgICAgICAgICAke2UucHJvamVjdEdyZWVubGl0ID8gJzxkaXYgY2xhc3M9XCJncmVlbmxpZ2h0LXN0YW1wXCIgYXJpYS1sYWJlbD1cIkdyZWVubGl0XCI+R1JFRU5MSVQhPC9kaXY+JyA6ICcnfVxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPkVYRUNVVElWRSBQSVRDSCBST09NIFx1MjAyMiAke2VzYyhwcm9qZWN0LnN0dWRpby50b1VwcGVyQ2FzZSgpKX08L3NwYW4+XG4gICAgICAgICAgICAgIDxoMj5QaXRjaGluZyBcIiR7ZXNjKHByb2plY3QudGl0bGUpfVwiPC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1jbG9zZVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtcGl0Y2hcIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaXRjaC1ib2R5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXhlYy1jb2x1bW5cIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImV4ZWMtcG9ydHJhaXQtd3JhcFwiPlxuICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3BvcnRyYWl0cy9yZXgucG5nXCIgYWx0PVwiU3R1ZGlvIEV4ZWN1dGl2ZSBSZXggR29sZHd5blwiIC8+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXhlYy1uYW1lXCI+UmV4IEdvbGR3eW48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImV4ZWMtcm9sZVwiPlNlbmlvciBTdHVkaW8gRXhlY3V0aXZlPC9kaXY+XG4gICAgICAgICAgICAgIDxibG9ja3F1b3RlIGNsYXNzPVwiZXhlYy1idWJibGVcIj5cIiR7ZXNjKHJleExpbmUpfVwiPC9ibG9ja3F1b3RlPlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmb2N1cy1jb2x1bW5cIj5cbiAgICAgICAgICAgICAgJHtmb2N1c0h0bWx9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgICR7Zm9vdGVyQ3RhfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJhcihsYWJlbDogc3RyaW5nLCB2YWw6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgY2xzID0gdmFsID49IDc4ID8gJ2Jhci1oaWdoJyA6IHZhbCA+PSA1NSA/ICdiYXItbWlkJyA6ICdiYXItbG93JztcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLWJhci1yb3dcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLWJhci1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4+JHtsYWJlbH08L3NwYW4+XG4gICAgICAgICAgPHN0cm9uZz4ke3ZhbH0lPC9zdHJvbmc+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2NvcmUtYmFyLXRyYWNrXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLWJhci1maWxsICR7Y2xzfVwiIHN0eWxlPVwid2lkdGg6JHt2YWx9JVwiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbmNlcHRQb3B1cChjb25jZXB0SWQ6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgY29uc3QgZW50cnkgPSBHTE9TU0FSWVtjb25jZXB0SWRdO1xuICAgIGlmICghZW50cnkpIHJldHVybiAnJztcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGNvbmNlcHQtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgY29uY2VwdC1tb2RhbFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLWxhYmVsPVwiTWVkaWEgTGl0ZXJhY3kgQ29uY2VwdDogJHtlc2MoZW50cnkudGVybSl9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9wb3J0cmFpdHMvbWF5YS5wbmdcIiBhbHQ9XCJNZW50b3IgTWF5YSBDaGVuXCIgY2xhc3M9XCJjb25jZXB0LWF2YXRhclwiIC8+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbmNlcHQtZXllYnJvd1wiPlx1RDgzRFx1RENBMSBNRURJQSBMSVRFUkFDWSBTUE9UTElHSFQgXHUyMDIyICR7ZXNjKGVudHJ5LnNob3J0VGFnLnRvVXBwZXJDYXNlKCkpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPGgyPiR7ZXNjKGVudHJ5LnRlcm0pfTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJvZHlcIj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwiY29uY2VwdC1kZWZcIj4ke2VzYyhlbnRyeS5wbGFpbkRlZmluaXRpb24pfTwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPldoeSBpdCBtYXR0ZXJzOjwvc3Ryb25nPiAke2VzYyhlbnRyeS53aHlJdE1hdHRlcnMpfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3ggZXhhbXBsZVwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPlJlYWwtd29ybGQgZXhhbXBsZTo8L3N0cm9uZz4gJHtlc2MoZW50cnkucmVhbFdvcmxkRXhhbXBsZSl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZm9vdGVyLXRpcFwiPlNhdmVkIHRvIHlvdXIgU3R1ZGlvIEdsb3NzYXJ5ITwvc3Bhbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiZGlzbWlzcy1jb25jZXB0XCI+R290IEl0ISBcdTI3MTM8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHbG9zc2FyeU1vZGFsKCk6IHN0cmluZyB7XG4gICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLmVuZ2luZS5zYXZlRGF0YS51bmxvY2tlZEdsb3NzYXJ5O1xuICAgIGNvbnN0IGVudHJpZXMgPSBPYmplY3QudmFsdWVzKEdMT1NTQVJZKVxuICAgICAgLm1hcCgoZW50cnkpID0+IHtcbiAgICAgICAgY29uc3QgaXNVbmxvY2tlZCA9IHVubG9ja2VkLmluY2x1ZGVzKGVudHJ5LmlkKTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbSAke2lzVW5sb2NrZWQgPyAndW5sb2NrZWQnIDogJ2xvY2tlZCd9XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbS1oZWFkXCI+XG4gICAgICAgICAgICAgIDxoMz4ke2lzVW5sb2NrZWQgPyAnXHVEODNEXHVEQ0ExICcgOiAnXHVEODNEXHVERDEyICd9JHtlc2MoZW50cnkudGVybSl9PC9oMz5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS10YWdcIj4ke2VzYyhlbnRyeS5zaG9ydFRhZyl9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBpc1VubG9ja2VkXG4gICAgICAgICAgICAgICAgPyBgPHA+JHtlc2MoZW50cnkucGxhaW5EZWZpbml0aW9uKX08L3A+PHAgY2xhc3M9XCJnbG9zc2FyeS1zdWJcIj48c3Ryb25nPldoeSBpdCBtYXR0ZXJzOjwvc3Ryb25nPiAke2VzYyhlbnRyeS53aHlJdE1hdHRlcnMpfTwvcD5gXG4gICAgICAgICAgICAgICAgOiBgPHAgY2xhc3M9XCJtdXRlZC1oaW50XCI+S2VlcCBhdWRpdGluZyBjaGFyYWN0ZXJzLCBkaXZlcnNpZnlpbmcgdGhlIHdyaXRlcnMnIHJvb20sIGFuZCBwaXRjaGluZyBwcm9qZWN0cyB0byB1bmxvY2sgdGhpcyBjb25jZXB0ITwvcD5gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBnbG9zc2FyeS1tb2RhbFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLWxhYmVsPVwiTWVkaWEgTGl0ZXJhY3kgR2xvc3NhcnlcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5LXHUyMDEzMTIgUFJPRFVDRVIgRklFTEQgR1VJREU8L3NwYW4+XG4gICAgICAgICAgICAgIDxoMj5NZWRpYSBMaXRlcmFjeSBHbG9zc2FyeTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tY2xvc2VcIiBkYXRhLWFjdGlvbj1cImNsb3NlLWdsb3NzYXJ5XCIgYXJpYS1sYWJlbD1cIkNsb3NlXCI+XHUyNzE1PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHktc2Nyb2xsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZ3JpZFwiPiR7ZW50cmllc308L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cImNsb3NlLWdsb3NzYXJ5XCI+Q2xvc2UgR2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3ZlclNjcmVlbigpOiBzdHJpbmcge1xuICAgIGNvbnN0IGUgPSB0aGlzLmVuZ2luZTtcbiAgICBjb25zdCBpc1dpbiA9IGUuZ3JlZW5saXRUaGlzUnVuLmxlbmd0aCA+IDA7XG4gICAgY29uc3QgaXNTcGVlZCA9IGUubW9kZSA9PT0gJ3NwZWVkcnVuJztcbiAgICBjb25zdCB0aXRsZSA9IGlzV2luXG4gICAgICA/IGlzU3BlZWRcbiAgICAgICAgPyAnRkVTVElWQUwgU1BFRUQtUlVOIEdSRUVOTElUISdcbiAgICAgICAgOiAnU1RVRElPIFNFQVNPTiBHUkVFTkxJVCEnXG4gICAgICA6ICdUSU1FIFVQIE9OIFRIRSBTVFVESU8gRkxPT1IhJztcblxuICAgIGNvbnN0IHN1YnRpdGxlID0gaXNXaW5cbiAgICAgID8gJ1lvdSByZXBsYWNlZCBmbGF0IHN0ZXJlb3R5cGVzIHdpdGggYXV0aGVudGljLCBtdWx0aS1kaW1lbnNpb25hbCBjaGFyYWN0ZXJzIGFuZCBwcm92ZWQgdG8gc3R1ZGlvIGV4ZWN1dGl2ZXMgdGhhdCBpbmNsdXNpdmUgc3RvcmllcyB3aW4gYXVkaWVuY2VzIHdvcmxkd2lkZS4nXG4gICAgICA6ICdUaGUgZmVzdGl2YWwgZGVhZGxpbmUgcGFzc2VkIGJlZm9yZSBSZXggc2lnbmVkIG9mZlx1MjAxNGp1bXAgYmFjayBpbnRvIHRoZSB3cml0ZXJzXFwnIHJvb20gYW5kIHRyeSBhbm90aGVyIHNwZWVkLXJ1biEnO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1tYXJxdWVlIGdhbWVvdmVyLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2xhcHBlci1iYWRnZVwiPiR7aXNXaW4gPyAnXHVEODNDXHVERkM2IFBST0RVQ0VSIEhPTk9SIFJPTEwnIDogJ1x1MjNGMSBERUFETElORSBSRUFDSEVEJ308L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJnYW1lLXRpdGxlXCI+JHt0aXRsZX08L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwiZ2FtZS1zdWJ0aXRsZVwiPiR7c3VidGl0bGV9PC9wPlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdHNcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWJveFwiPlxuICAgICAgICAgICAgICA8c3Bhbj5GaW5hbCBTY29yZTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4ke2Uuc2NvcmV9PC9zdHJvbmc+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWJveFwiPlxuICAgICAgICAgICAgICA8c3Bhbj5GaWxtcyBHcmVlbmxpdDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4ke2UuZ3JlZW5saXRUaGlzUnVuLmxlbmd0aH08L3N0cm9uZz5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktYm94XCI+XG4gICAgICAgICAgICAgIDxzcGFuPlRlcm1zIE1hc3RlcmVkPC9zcGFuPlxuICAgICAgICAgICAgICA8c3Ryb25nPiR7ZS5zYXZlRGF0YS51bmxvY2tlZEdsb3NzYXJ5Lmxlbmd0aH0vJHtPYmplY3Qua2V5cyhHTE9TU0FSWSkubGVuZ3RofTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY3RhLXJvd1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5IGJ0bi1sZ1wiIGRhdGEtYWN0aW9uPVwic3RhcnQtc3RvcnlcIj5cbiAgICAgICAgICAgICAgXHUyNUI2IFBsYXkgU3RvcnkgQ2FtcGFpZ25cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1zZWNvbmRhcnkgYnRuLWxnXCIgZGF0YS1hY3Rpb249XCJzdGFydC1zcGVlZHJ1blwiPlxuICAgICAgICAgICAgICBcdTI2QTEgUGxheSBTcGVlZC1SdW4gKDI6MDApXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJodWQtYnRuXCIgZGF0YS1hY3Rpb249XCJyZXR1cm4tdGl0bGVcIj5cbiAgICAgICAgICAgICAgTWFpbiBNZW51XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvTWFuYWdlcic7XG5pbXBvcnQgeyBTdHVkaW9DYW52YXNCYWNrZHJvcCB9IGZyb20gJy4vY2FudmFzQmFja2Ryb3AnO1xuaW1wb3J0IHsgR2FtZUVuZ2luZSB9IGZyb20gJy4vZ2FtZUVuZ2luZSc7XG5pbXBvcnQgeyBTdG9yeWJvYXJkVUkgfSBmcm9tICcuL3VpJztcbmltcG9ydCB0eXBlIHsgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHVkaW8tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICBpZiAoIWNhbnZhcyB8fCAhdWlSb290KSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNzdHVkaW8tY2FudmFzIG9yICN1aS1yb290IGluIGluZGV4Lmh0bWwnKTtcbiAgfVxuXG4gIC8vIFdhaXQgZm9yIGJ1bmRsZWQgb2ZmbGluZSBmb250cyBzbyBoZWFkaW5ncyBhbmQgSFVEIHJlbmRlciBjbGVhbmx5XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIGNvbnN0IGJhY2tkcm9wID0gbmV3IFN0dWRpb0NhbnZhc0JhY2tkcm9wKGNhbnZhcyk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IFN0dWRpb0F1ZGlvKCk7XG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBHYW1lRW5naW5lKCk7XG5cbiAgZW5naW5lLm9uQXVkaW9FdmVudCA9IChraW5kKSA9PiBhdWRpby5wbGF5KGtpbmQpO1xuICBlbmdpbmUub25HcmVlbmxpZ2h0Q29uZmV0dGkgPSAoKSA9PiBiYWNrZHJvcC50cmlnZ2VyQ29uZmV0dGkoKTtcblxuICBhd2FpdCBlbmdpbmUuaW5pdCgpO1xuICBuZXcgU3Rvcnlib2FyZFVJKHVpUm9vdCwgZW5naW5lLCBhdWRpbyk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICBpZiAoZW5naW5lLmFjdGl2ZUNvbmNlcHRJZCkge1xuICAgICAgICBlbmdpbmUuZGlzbWlzc0NvbmNlcHQoKTtcbiAgICAgIH0gZWxzZSBpZiAoZW5naW5lLnNob3dHbG9zc2FyeU1vZGFsKSB7XG4gICAgICAgIGVuZ2luZS50b2dnbGVHbG9zc2FyeShmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKGVuZ2luZS5hY3RpdmVDaGFyYWN0ZXJJZCkge1xuICAgICAgICBlbmdpbmUuY2xvc2VDaGFyYWN0ZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZW5naW5lLnNob3dXcml0ZXJzUm9vbSkge1xuICAgICAgICBlbmdpbmUuY2xvc2VXcml0ZXJzUm9vbSgpO1xuICAgICAgfSBlbHNlIGlmIChlbmdpbmUuc2hvd1BpdGNoTW9kYWwpIHtcbiAgICAgICAgZW5naW5lLmNsb3NlUGl0Y2goKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgZW5naW5lLm5vdGlmeSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgdmVyaWZpY2F0aW9uXG4gIGNvbnN0IGdhbWVIYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBlbmdpbmUuc2NyZWVuLFxuICAgICAgICBtb2RlOiBlbmdpbmUubW9kZSxcbiAgICAgICAgc2NvcmU6IGVuZ2luZS5zY29yZSxcbiAgICAgICAgbGl2ZXM6IGVuZ2luZS5saXZlcyxcbiAgICAgICAgcHJvamVjdEluZGV4OiBlbmdpbmUucHJvamVjdEluZGV4LFxuICAgICAgICBwcm9qZWN0VGl0bGU6IGVuZ2luZS5jdXJyZW50UHJvamVjdC50aXRsZSxcbiAgICAgICAgYnVkZ2V0OiBlbmdpbmUuYnVkZ2V0LFxuICAgICAgICBsaW5ldXBBdXRoZW50aWNpdHk6IGVuZ2luZS5nZXRMaW5ldXBBdXRoZW50aWNpdHkoKSxcbiAgICAgICAgdHV0b3JpYWxTdGVwOiBlbmdpbmUudHV0b3JpYWxTdGVwLFxuICAgICAgICB0aW1lclNlY29uZHM6IE1hdGgucm91bmQoZW5naW5lLnRpbWVyU2Vjb25kcyAqIDEwKSAvIDEwLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICByb2xlOiAnUHJvZHVjZXInLFxuICAgICAgICAgIGdyZWVubGl0Q291bnQ6IGVuZ2luZS5ncmVlbmxpdFRoaXNSdW4ubGVuZ3RoLFxuICAgICAgICAgIGNvbnN1bHRhbnRzSGlyZWQ6IGVuZ2luZS5oaXJlZENvbnN1bHRhbnRzLnNpemUsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBlbmdpbmUuc3RlcChkdCk7XG4gICAgICAgIGJhY2tkcm9wLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgYmFja2Ryb3AucmVuZGVyKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGVuZ2luZS5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZW5naW5lLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc3RhcnRTdG9yeSgpIHtcbiAgICAgIGVuZ2luZS5zdGFydFN0b3J5KCk7XG4gICAgfSxcbiAgICBzdGFydFNwZWVkcnVuKCkge1xuICAgICAgZW5naW5lLnN0YXJ0U3BlZWRydW4oKTtcbiAgICB9LFxuICAgIG9wZW5DaGFyYWN0ZXIoY2hhcklkOiBzdHJpbmcpIHtcbiAgICAgIGVuZ2luZS5vcGVuQ2hhcmFjdGVyKGNoYXJJZCk7XG4gICAgfSxcbiAgICBvcGVuUGl0Y2goKSB7XG4gICAgICBlbmdpbmUub3BlblBpdGNoKCk7XG4gICAgfSxcbiAgfTtcbiAgd2luZG93LmdhbWUgPSBnYW1lSGFuZGxlO1xuXG4gIC8vIE1haW4gNjAgRlBTIGFuaW1hdGlvbiBsb29wXG4gIGxldCBsYXN0VGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBjb25zdCBsb29wID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSBsYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgbGFzdFRpbWUgPSBub3c7XG4gICAgZW5naW5lLnN0ZXAoZHQpO1xuICAgIGJhY2tkcm9wLnN0ZXAoZHQpO1xuICAgIGJhY2tkcm9wLnJlbmRlcigpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG5ib290c3RyYXAoKS5jYXRjaCgoZXJyKSA9PiB7XG4gIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBib290IEJleW9uZCB0aGUgVHJvcGU6JywgZXJyKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxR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TUFDRixjQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLFlBQVk7QUFBQSxNQUNWLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGlCQUNFO0FBQUEsTUFDRixjQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLGFBQWE7QUFBQSxNQUNYLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGlCQUNFO0FBQUEsTUFDRixjQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGlCQUNFO0FBQUEsTUFDRixjQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGlCQUNFO0FBQUEsTUFDRixjQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLFlBQVk7QUFBQSxNQUNWLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGlCQUNFO0FBQUEsTUFDRixjQUNFO0FBQUEsTUFDRixrQkFDRTtBQUFBLElBQ0o7QUFBQSxFQUNGO0FBRU8sTUFBTSxjQUErQjtBQUFBLElBQzFDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixnQkFBZ0I7QUFBQSxNQUNoQixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxNQUNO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ZTtBQUFBLFVBQ3BDLFFBQVEsT0FBTztBQUFBLFVBQ2Ysb0JBQW9CLE9BQU8sc0JBQXNCO0FBQUEsVUFDakQsY0FBYyxPQUFPO0FBQUEsVUFDckIsY0FBYyxLQUFLLE1BQU0sT0FBTyxlQUFlLEVBQUUsSUFBSTtBQUFBLFVBQ3JELFFBQVE7QUFBQSxZQUNOLE1BQU07QUFBQSxZQUNOLGVBQWUsT0FBTyxnQkFBZ0I7QUFBQSxZQUN0QyxrQkFBa0IsT0FBTyxpQkFBaUI7QUFBQSxVQUM1QztBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssV0FBVyxJQUFJLEdBQUcsQ0FBQztBQUN2RCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQU8sS0FBSyxFQUFFO0FBQ2QsbUJBQVMsS0FBSyxFQUFFO0FBQUEsUUFDbEI7QUFDQSxpQkFBUyxPQUFPO0FBQUEsTUFDbEI7QUFBQSxNQUNBLFFBQVE7QUFDTixlQUFPLFNBQVM7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsU0FBUztBQUNQLGVBQU8sU0FBUztBQUFBLE1BQ2xCO0FBQUEsTUFDQSxhQUFhO0FBQ1gsZUFBTyxXQUFXO0FBQUEsTUFDcEI7QUFBQSxNQUNBLGdCQUFnQjtBQUNkLGVBQU8sY0FBYztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxjQUFjLFFBQWdCO0FBQzVCLGVBQU8sY0FBYyxNQUFNO0FBQUEsTUFDN0I7QUFBQSxNQUNBLFlBQVk7QUFDVixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFDQSxXQUFPLE9BQU87QUFHZCxRQUFJLFdBQVcsWUFBWSxJQUFJO0FBQy9CLFVBQU0sT0FBTyxDQUFDLFFBQWdCO0FBQzVCLFlBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksSUFBSSxNQUFNLFlBQVksR0FBSSxDQUFDO0FBQzdELGlCQUFXO0FBQ1gsYUFBTyxLQUFLLEVBQUU7QUFDZCxlQUFTLEtBQUssRUFBRTtBQUNoQixlQUFTLE9BQU87QUFDaEIsNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUNBLDBCQUFzQixJQUFJO0FBQUEsRUFDNUI7QUFFQSxZQUFVLEVBQUUsTUFBTSxDQUFDLFFBQVE7QUFDekIsWUFBUSxNQUFNLG9DQUFvQyxHQUFHO0FBQUEsRUFDdkQsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
