(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-FrASyx/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-FrASyx/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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

  // src/audio/sfx.ts
  var SFX_TRACKS = {
    bgm: "assets/audio/lab_bgm.mp3",
    grab: "assets/audio/grab.wav",
    snap: "assets/audio/snap.wav",
    encode: "assets/audio/encode.wav",
    review: "assets/audio/review.wav",
    static_warn: "assets/audio/static_warn.wav",
    static_hit: "assets/audio/static_hit.wav",
    shield_clear: "assets/audio/shield_clear.wav",
    overflow: "assets/audio/overflow.wav",
    boost: "assets/audio/boost.wav",
    ui_click: "assets/audio/ui_click.wav"
  };
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "chunk_encode_lab_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async initAndUnlock() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(SFX_TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (key === "bgm") return;
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/curriculum.ts
  var CONCEPTS = {
    chunking: {
      id: "chunking",
      badge: "Memory Science \u2022 Chunking",
      badgeStyle: "cyan",
      title: "Grouping Data Into Chunks",
      body: "Your brain struggles to hold 16 separate digits at once, but grouping them into small, meaningful bundles\u2014called chunks\u2014lets you remember way more with less effort!",
      realLifeTip: "Phone numbers work the same way: 555-019-4826 is 3 easy chunks instead of 10 loose digits."
    },
    working_memory: {
      id: "working_memory",
      badge: "Memory Science \u2022 7\xB12 Limit",
      badgeStyle: "amber",
      title: "Short-Term Buffer Limit (7\xB12)",
      body: "Short-term working memory can only hold about 7 items (give or take 2) at a time. When unbundled tokens pile up past the limit, older items spill out and get forgotten!",
      realLifeTip: "When studying, pause every few facts to group them into notes instead of cramming 15 things at once."
    },
    forgetting_curve: {
      id: "forgetting_curve",
      badge: "Memory Science \u2022 Spaced Review",
      badgeStyle: "cyan",
      title: "Beating the Forgetting Curve",
      body: "Psychologist Hermann Ebbinghaus discovered that new memories fade quickly unless you review them. Tap any Long-Term Vault card when its curve dips to refresh it\u2014each review makes the memory fade slower!",
      realLifeTip: "Reviewing flashcards for 5 minutes today, tomorrow, and next week beats cramming for 2 hours right before a test."
    },
    static_bursts: {
      id: "static_bursts",
      badge: "Lab Hazard \u2022 Static Bursts",
      badgeStyle: "magenta",
      title: "Distractions & Static Bursts",
      body: "Sudden interruptions scramble information before you can encode it. Watch for pulsing red edge warnings on the conveyor\u2014tap the glowing Shield Emitter (or press SPACE) to block static before it scrambles loose tokens!",
      realLifeTip: "Silencing phone notifications during homework acts just like a real-life static shield for your focus."
    },
    attention_filter: {
      id: "attention_filter",
      badge: "Sensory Register \u2022 Filtering",
      badgeStyle: "amber",
      title: "Using Your Attention Filter",
      body: "Your senses take in sights and sounds every second, including junk noise. Red-tinted static tokens (#@!) waste precious buffer slots\u2014tap them to zap them away before they enter working memory!",
      realLifeTip: "Skimming headings and highlighting key terms helps your attention filter ignore filler details."
    }
  };
  var STAGES = [
    {
      stageNumber: 1,
      title: "Phone & PIN Chunking",
      realWorldContext: "Everyday Life Skill: Turning 16 loose digits into 4 easy number chunks",
      conveyorSpeed: 74,
      spawnInterval: 1.55,
      enableStaticBursts: false,
      staticInterval: 18,
      enableDistractors: false,
      distractorChance: 0,
      decayRateMultiplier: 0.72,
      chunks: [
        {
          id: "phone_area",
          tokens: ["5", "5", "5"],
          label: "555",
          story: "555 \u2022 Local Area Code",
          color: 58879,
          hexColor: "#00e5ff"
        },
        {
          id: "phone_mid",
          tokens: ["0", "1", "9"],
          label: "019",
          story: "019 \u2022 Prefix Exchange",
          color: 16758784,
          hexColor: "#ffb800"
        },
        {
          id: "phone_end",
          tokens: ["4", "8", "2", "6"],
          label: "4826",
          story: "4826 \u2022 Home Line PIN",
          color: 2286986,
          hexColor: "#22e58a"
        },
        {
          id: "year_now",
          tokens: ["2", "0", "2", "6"],
          label: "2026",
          story: "2026 \u2022 Current Lab Year",
          color: 16736210,
          hexColor: "#ff5fd2"
        }
      ]
    },
    {
      stageNumber: 2,
      title: "History Timeline",
      realWorldContext: "Social Studies: Anchoring 16 digits to famous milestone years",
      conveyorSpeed: 84,
      spawnInterval: 1.4,
      enableStaticBursts: true,
      staticInterval: 14,
      enableDistractors: false,
      distractorChance: 0,
      decayRateMultiplier: 0.9,
      chunks: [
        {
          id: "hist_1776",
          tokens: ["1", "7", "7", "6"],
          label: "1776",
          story: "1776 \u2022 Declaration Signed",
          color: 58879,
          hexColor: "#00e5ff"
        },
        {
          id: "hist_1969",
          tokens: ["1", "9", "6", "9"],
          label: "1969",
          story: "1969 \u2022 First Moon Landing",
          color: 16758784,
          hexColor: "#ffb800"
        },
        {
          id: "hist_2001",
          tokens: ["2", "0", "0", "1"],
          label: "2001",
          story: "2001 \u2022 Space Station Era",
          color: 2286986,
          hexColor: "#22e58a"
        },
        {
          id: "hist_2026",
          tokens: ["2", "0", "2", "6"],
          label: "2026",
          story: "2026 \u2022 Next-Gen Mars Mission",
          color: 16736210,
          hexColor: "#ff5fd2"
        }
      ]
    },
    {
      stageNumber: 3,
      title: "Science Lab Formulas",
      realWorldContext: "STEM Study: Chunking atoms and molecules into vivid science concepts",
      conveyorSpeed: 92,
      spawnInterval: 1.32,
      enableStaticBursts: true,
      staticInterval: 12.5,
      enableDistractors: false,
      distractorChance: 0,
      decayRateMultiplier: 1.05,
      chunks: [
        {
          id: "sci_h2o",
          tokens: ["H", "2", "O"],
          label: "H2O",
          story: "H2O \u2022 Liquid Water Molecule",
          color: 58879,
          hexColor: "#00e5ff"
        },
        {
          id: "sci_co2",
          tokens: ["C", "O", "2"],
          label: "CO2",
          story: "CO2 \u2022 Plants Breathe It In",
          color: 2286986,
          hexColor: "#22e58a"
        },
        {
          id: "sci_dna",
          tokens: ["D", "N", "A"],
          label: "DNA",
          story: "DNA \u2022 Genetic Blueprint",
          color: 16736210,
          hexColor: "#ff5fd2"
        },
        {
          id: "sci_atp",
          tokens: ["A", "T", "P"],
          label: "ATP",
          story: "ATP \u2022 Cellular Energy Fuel",
          color: 16758784,
          hexColor: "#ffb800"
        }
      ]
    },
    {
      stageNumber: 4,
      title: "Vocabulary Root Builder",
      realWorldContext: "Language Arts: Filtering distractions while chunking Greek & Latin roots",
      conveyorSpeed: 100,
      spawnInterval: 1.22,
      enableStaticBursts: true,
      staticInterval: 11.5,
      enableDistractors: true,
      distractorChance: 0.2,
      decayRateMultiplier: 1.15,
      chunks: [
        {
          id: "voc_bio",
          tokens: ["B", "I", "O"],
          label: "BIO",
          story: 'BIO \u2022 Means "Life" (Biology)',
          color: 2286986,
          hexColor: "#22e58a"
        },
        {
          id: "voc_geo",
          tokens: ["G", "E", "O"],
          label: "GEO",
          story: 'GEO \u2022 Means "Earth" (Geology)',
          color: 16758784,
          hexColor: "#ffb800"
        },
        {
          id: "voc_ast",
          tokens: ["A", "S", "T", "R"],
          label: "ASTR",
          story: 'ASTR \u2022 Means "Star" (Astronomy)',
          color: 58879,
          hexColor: "#00e5ff"
        },
        {
          id: "voc_eco",
          tokens: ["E", "C", "O"],
          label: "ECO",
          story: 'ECO \u2022 Means "Habitat" (Ecology)',
          color: 16736210,
          hexColor: "#ff5fd2"
        }
      ]
    },
    {
      stageNumber: 5,
      title: "Master Study Pipeline",
      realWorldContext: "Full Workflow: Combining dates, formulas & spaced retrieval under pressure",
      conveyorSpeed: 110,
      spawnInterval: 1.12,
      enableStaticBursts: true,
      staticInterval: 10.5,
      enableDistractors: true,
      distractorChance: 0.24,
      decayRateMultiplier: 1.25,
      chunks: [
        {
          id: "mas_1969",
          tokens: ["1", "9", "6", "9"],
          label: "1969",
          story: "1969 \u2022 Apollo Moon Landing",
          color: 58879,
          hexColor: "#00e5ff"
        },
        {
          id: "mas_atom",
          tokens: ["A", "T", "O", "M"],
          label: "ATOM",
          story: "ATOM \u2022 Building Block of Matter",
          color: 16758784,
          hexColor: "#ffb800"
        },
        {
          id: "mas_cell",
          tokens: ["C", "E", "L", "L"],
          label: "CELL",
          story: "CELL \u2022 Basic Unit of Life",
          color: 2286986,
          hexColor: "#22e58a"
        },
        {
          id: "mas_2026",
          tokens: ["2", "0", "2", "6"],
          label: "2026",
          story: "2026 \u2022 Future Lab Milestone",
          color: 16736210,
          hexColor: "#ff5fd2"
        }
      ]
    }
  ];
  var BRAIN_BOOSTS = [
    {
      id: "buffer_plus",
      tag: "Working Memory",
      name: "Expanded Buffer (+2)",
      description: "Raises your Short-Term Buffer capacity by +2 slots (toward the top of 7\xB12).",
      apply: (m) => {
        m.bufferCapacity = Math.min(11, m.bufferCapacity + 2);
      }
    },
    {
      id: "mnemonic_anchor",
      tag: "Long-Term Memory",
      name: "Mnemonic Stories (-28% Decay)",
      description: "Links chunks to vivid mental images so your Ebbinghaus forgetting curve slows down.",
      apply: (m) => {
        m.decayMultiplier *= 0.72;
      }
    },
    {
      id: "calm_conveyor",
      tag: "Pacing Control",
      name: "Focus Pace (-18% Belt Speed)",
      description: "Slows the sensory conveyor belt so you have extra time to sort and bundle tokens.",
      apply: (m) => {
        m.conveyorSlowFactor *= 0.82;
      }
    },
    {
      id: "static_dampener",
      tag: "Distraction Defense",
      name: "Static Dampener (+1.5s Alert)",
      description: "Extends red edge warning time before Static Bursts strike the conveyor.",
      apply: (m) => {
        m.staticWarningBonus += 1.5;
      }
    },
    {
      id: "auto_filter",
      tag: "Attention Filter",
      name: "Smart Noise Filter",
      description: "Automatically zaps distractor (#@!) tokens halfway down the belt for bonus points.",
      apply: (m) => {
        m.autoFilterDistractors = true;
      }
    },
    {
      id: "deep_encode",
      tag: "Mastery Bonus",
      name: "Deep Encoding (+25% Score)",
      description: "Earns 25% more points on every chunk encoded and spaced review completed.",
      apply: (m) => {
        m.scoreMultiplier *= 1.25;
      }
    }
  ];
  function getStageForNumber(stageNum) {
    const idx = (stageNum - 1) % STAGES.length;
    const base = STAGES[idx];
    const loop = Math.floor((stageNum - 1) / STAGES.length);
    if (loop === 0) return base;
    return {
      ...base,
      stageNumber: stageNum,
      title: `${base.title} (Cycle ${loop + 1})`,
      conveyorSpeed: base.conveyorSpeed + loop * 14,
      spawnInterval: Math.max(0.85, base.spawnInterval - loop * 0.1),
      enableStaticBursts: true,
      staticInterval: Math.max(8, base.staticInterval - loop * 1.2),
      enableDistractors: true,
      distractorChance: Math.min(0.32, base.distractorChance + 0.08 * loop),
      decayRateMultiplier: base.decayRateMultiplier + loop * 0.15
    };
  }

  // src/scenes/LabScene.ts
  var LabScene = class extends import_phaser.default.Scene {
    audio;
    overlays;
    save;
    onSaveDirty;
    // Game state
    screen = "title";
    pausedByModal = false;
    score = 0;
    lives = 3;
    stageNumber = 1;
    stageDef = getStageForNumber(1);
    chunksEncodedInStage = 0;
    totalChunksThisRun = 0;
    reviewsCompleted = 0;
    combo = 0;
    mods = this.createDefaultMods();
    // Tutorial state: 0 = inactive, 1 = grab first token, 2 = complete first chunk, 3 = review/vault intro
    tutorialStep = 0;
    tutorialTimer = 0;
    isCoarsePointer = false;
    // Entities
    nextEntityId = 1;
    tokens = [];
    brackets = [];
    ltmCards = [];
    flyingOrbs = [];
    pendingBlueprints = [];
    spawnQueue = [];
    spawnTimer = 0;
    // Static burst state
    staticCooldown = 12;
    staticThreat = "none";
    staticWarnTimer = 0;
    staticWarnDuration = 3.6;
    staticFlashAlpha = 0;
    // Ambient / visual timers
    animTime = 0;
    shakeTimer = 0;
    dragToken = null;
    // Layout & Display Objects
    layout;
    floorTile;
    beltTile;
    bgGraphics;
    fgGraphics;
    bufferGateImg;
    shieldImg;
    shieldLabel;
    shieldZone;
    // HUD text objects (canvas)
    hudStageText;
    hudScoreText;
    hudLivesText;
    hudContextText;
    bufferCountText;
    ltmEmptyText;
    // Dynamic text pools for brackets & LTM cards
    bracketTexts = [];
    ltmTexts = [];
    ltmZones = [];
    // Keyboard & resize cleanup
    onResizeBound;
    keySpace;
    keyQuickSnap;
    keyNums = [];
    gamepadPrevPressed = false;
    constructor(data) {
      super({ key: "LabScene" });
      if (data) {
        this.audio = data.audio;
        this.overlays = data.overlays;
        this.save = data.save;
        this.onSaveDirty = data.onSaveDirty;
      }
    }
    createDefaultMods() {
      return {
        bufferCapacity: 7,
        decayMultiplier: 1,
        staticWarningBonus: 0,
        autoFilterDistractors: false,
        scoreMultiplier: 1,
        conveyorSlowFactor: 1
      };
    }
    init(data) {
      if (data && data.audio) {
        this.audio = data.audio;
        this.overlays = data.overlays;
        this.save = data.save;
        this.onSaveDirty = data.onSaveDirty;
      }
      this.isCoarsePointer = typeof window !== "undefined" && Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    }
    preload() {
      if (!this.textures.exists("lab_floor")) {
        this.load.image("lab_floor", "assets/backgrounds/lab_floor.png");
      }
      if (!this.textures.exists("conveyor_tile")) {
        this.load.image("conveyor_tile", "assets/sprites/conveyor_tile.png");
      }
      if (!this.textures.exists("token_pod")) {
        this.load.image("token_pod", "assets/sprites/token_pod.png");
      }
      if (!this.textures.exists("buffer_gate")) {
        this.load.image("buffer_gate", "assets/sprites/buffer_gate.png");
      }
      if (!this.textures.exists("shield_emitter")) {
        this.load.image("shield_emitter", "assets/sprites/shield_emitter.png");
      }
    }
    create() {
      this.resetRunState();
      this.layout = this.computeLayout(this.scale.width, this.scale.height);
      this.floorTile = this.add.tileSprite(0, 0, this.layout.w, this.layout.h, "lab_floor").setOrigin(0, 0).setDepth(0).setAlpha(0.75);
      this.bgGraphics = this.add.graphics().setDepth(2);
      this.beltTile = this.add.tileSprite(
        this.layout.beltLeft,
        this.layout.beltY,
        Math.max(120, this.layout.beltRight - this.layout.beltLeft),
        this.layout.beltH,
        "conveyor_tile"
      ).setOrigin(0, 0.5).setDepth(4);
      this.bufferGateImg = this.add.image(this.layout.bufferX, this.layout.beltY, "buffer_gate").setOrigin(0.5, 0.5).setDepth(8);
      this.shieldImg = this.add.image(this.layout.w * 0.5, this.layout.beltY - this.layout.beltH * 0.78, "shield_emitter").setOrigin(0.5, 0.5).setDepth(16).setVisible(false);
      this.shieldLabel = this.add.text(0, 0, "TAP SHIELD!", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#ffffff",
        backgroundColor: "#b01038",
        padding: { left: 8, right: 8, top: 3, bottom: 3 }
      }).setOrigin(0.5, 0.5).setDepth(17).setVisible(false);
      this.shieldZone = this.add.zone(0, 0, 120, 96).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true }).setDepth(18);
      this.shieldZone.on("pointerdown", () => {
        if (this.screen === "playing" && !this.pausedByModal && this.staticThreat !== "none") {
          this.activateStaticShield();
        }
      });
      this.fgGraphics = this.add.graphics().setDepth(14);
      this.hudStageText = this.add.text(0, 0, "STAGE 1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        color: "#00e5ff"
      }).setOrigin(0, 0.5).setDepth(20);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        color: "#ffffff"
      }).setOrigin(0.5, 0.5).setDepth(20);
      this.hudLivesText = this.add.text(0, 0, "STABILITY 3/3", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        color: "#22e58a"
      }).setOrigin(1, 0.5).setDepth(20);
      this.hudContextText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        color: "#98b4d4"
      }).setOrigin(0.5, 0.5).setDepth(20);
      this.bufferCountText = this.add.text(0, 0, "BUFFER 0/7", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#ffb800"
      }).setOrigin(0.5, 0.5).setDepth(20);
      this.ltmEmptyText = this.add.text(0, 0, "LONG-TERM MEMORY VAULT \u2014 Encode chunks below to store & review them here", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        color: "#7fa1c7",
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(15);
      this.input.on("pointermove", (pointer) => {
        if (this.dragToken && this.dragToken.dragging) {
          this.dragToken.x = pointer.x;
          this.dragToken.y = pointer.y;
          this.dragToken.container.setPosition(pointer.x, pointer.y);
        }
      });
      this.input.on("pointerup", (pointer) => {
        if (this.dragToken) {
          this.handleTokenRelease(this.dragToken, pointer.x, pointer.y);
          this.dragToken = null;
        }
      });
      if (this.input.keyboard) {
        this.keySpace = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
        this.keyQuickSnap = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E);
        this.keyNums = [
          this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ONE),
          this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TWO),
          this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.THREE),
          this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.FOUR)
        ];
      }
      this.onResizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
      });
      this.applyLayout(this.scale.width, this.scale.height);
      this.setupTitleDemo();
      this.overlays.setReady(true);
      this.overlays.showTitle(this.save);
    }
    resetRunState() {
      this.clearAllTokens();
      this.brackets = [];
      this.ltmCards = [];
      this.flyingOrbs = [];
      this.pendingBlueprints = [];
      this.spawnQueue = [];
      this.clearDynamicLabels();
      this.dragToken = null;
      this.score = 0;
      this.lives = 3;
      this.stageNumber = 1;
      this.chunksEncodedInStage = 0;
      this.totalChunksThisRun = 0;
      this.reviewsCompleted = 0;
      this.combo = 0;
      this.mods = this.createDefaultMods();
      this.staticThreat = "none";
      this.staticWarnTimer = 0;
      this.staticFlashAlpha = 0;
      this.pausedByModal = false;
      this.tutorialStep = 0;
      this.tutorialTimer = 0;
    }
    clearAllTokens() {
      for (const tok of this.tokens) {
        tok.container.destroy();
      }
      this.tokens = [];
    }
    clearDynamicLabels() {
      for (const t of this.bracketTexts) t.destroy();
      this.bracketTexts = [];
      for (const t of this.ltmTexts) t.destroy();
      this.ltmTexts = [];
      for (const z of this.ltmZones) z.destroy();
      this.ltmZones = [];
    }
    setupTitleDemo() {
      this.screen = "title";
      this.stageDef = getStageForNumber(1);
      this.setupStageBrackets(this.stageDef);
      const previewVals = ["1", "9", "6", "9"];
      for (let i = 0; i < previewVals.length; i++) {
        this.spawnTokenEntity({
          value: previewVals[i],
          chunkId: "demo",
          color: i % 2 === 0 ? 58879 : 16758784,
          hexColor: i % 2 === 0 ? "#00e5ff" : "#ffb800",
          isDistractor: false
        });
        const last = this.tokens[this.tokens.length - 1];
        last.x = this.layout.beltLeft + 90 + i * 110;
        last.container.setPosition(last.x, last.y);
      }
    }
    startNewGame(forceTutorial = false) {
      void this.audio.initAndUnlock();
      this.resetRunState();
      this.screen = "playing";
      this.overlays.hideAllModals();
      const runTutorial = forceTutorial || !this.save.tutorialCompleted;
      this.startStage(1, runTutorial);
    }
    returnToTitle() {
      this.resetRunState();
      this.setupTitleDemo();
      this.overlays.showTitle(this.save);
    }
    dismissModal() {
      this.pausedByModal = false;
    }
    skipTutorial() {
      this.tutorialStep = 0;
      this.save.tutorialCompleted = true;
      this.onSaveDirty();
      this.overlays.hideTutorialBanner();
    }
    applyBrainBoost(boost) {
      boost.apply(this.mods);
      this.audio.play("boost");
      this.pausedByModal = false;
      this.stageNumber += 1;
      this.startStage(this.stageNumber, false);
    }
    triggerStaticForTest() {
      if (this.screen === "playing" && this.staticThreat === "none") {
        this.startStaticWarning();
      }
    }
    pauseGame() {
      this.pausedByModal = true;
    }
    resumeGame() {
      this.pausedByModal = false;
    }
    startStage(stageNum, runTutorial) {
      this.stageNumber = stageNum;
      this.stageDef = getStageForNumber(stageNum);
      this.chunksEncodedInStage = 0;
      this.clearAllTokens();
      this.staticThreat = "none";
      this.staticWarnTimer = 0;
      this.staticCooldown = this.stageDef.staticInterval * 0.65;
      this.setupStageBrackets(this.stageDef);
      this.buildSpawnQueueForActiveBrackets();
      this.spawnTimer = 0.25;
      if (runTutorial && stageNum === 1) {
        this.tutorialStep = 1;
        this.tutorialTimer = 0;
        const actionVerb = this.isCoarsePointer ? "Tap or drag" : "Click or drag";
        this.overlays.showTutorialBanner(
          1,
          3,
          `${actionVerb} the glowing '${this.brackets[0].blueprint.tokens[0]}' token into the matching Chunking Bracket!`
        );
      } else {
        this.tutorialStep = 0;
        this.overlays.hideTutorialBanner();
        if (stageNum === 2) {
          this.maybeShowConcept("static_bursts");
        } else if (stageNum === 4) {
          this.maybeShowConcept("attention_filter");
        }
      }
      this.syncHudTexts();
    }
    setupStageBrackets(stage) {
      this.pendingBlueprints = stage.chunks.map((c) => ({ ...c, tokens: [...c.tokens] }));
      this.brackets = [];
      const activeCount = Math.min(2, this.pendingBlueprints.length);
      for (let i = 0; i < activeCount; i++) {
        const bp = this.pendingBlueprints.shift();
        this.brackets.push({
          index: i,
          blueprint: bp,
          filledCount: 0,
          x: 0,
          y: 0,
          width: 240,
          height: 92,
          pulse: 0
        });
      }
      this.layoutBrackets();
      this.rebuildBracketLabels();
    }
    buildSpawnQueueForActiveBrackets() {
      this.spawnQueue = [];
      const maxLen = Math.max(...this.brackets.map((b) => b.blueprint.tokens.length), 0);
      for (let pos = 0; pos < maxLen; pos++) {
        for (const br of this.brackets) {
          if (pos >= br.filledCount && pos < br.blueprint.tokens.length) {
            this.spawnQueue.push({
              value: br.blueprint.tokens[pos],
              chunkId: br.blueprint.id,
              color: br.blueprint.color,
              hexColor: br.blueprint.hexColor,
              isDistractor: false
            });
          }
        }
      }
    }
    maybeShowConcept(id) {
      if (this.save.seenConcepts.includes(id)) return;
      this.save.seenConcepts.push(id);
      this.onSaveDirty();
      this.pausedByModal = true;
      this.overlays.showConcept(CONCEPTS[id]);
    }
    computeLayout(w, h) {
      const isPortrait = h > w * 1.05;
      const hudH = isPortrait ? 58 : 50;
      const ltmTop = hudH + 8;
      const ltmH = Math.max(88, Math.min(132, h * (isPortrait ? 0.19 : 0.21)));
      const beltH = Math.max(66, Math.min(104, h * (isPortrait ? 0.13 : 0.17)));
      const beltY = ltmTop + ltmH + (isPortrait ? 52 : 44) + beltH * 0.5;
      const bufferW = isPortrait ? Math.max(76, w * 0.21) : Math.max(106, w * 0.14);
      const beltLeft = 14;
      const beltRight = w - bufferW - 14;
      const bufferX = w - bufferW * 0.5 - 8;
      const bracketTop = beltY + beltH * 0.5 + (isPortrait ? 30 : 26);
      const bracketH = Math.max(82, Math.min(138, h - bracketTop - 16));
      const tokenRadius = Math.max(21, Math.min(31, beltH * 0.32));
      return {
        w,
        h,
        isPortrait,
        hudH,
        ltmTop,
        ltmH,
        beltY,
        beltH,
        beltLeft,
        beltRight,
        bufferX,
        bufferW,
        bracketTop,
        bracketH,
        tokenRadius
      };
    }
    applyLayout(w, h) {
      if (!this.floorTile) return;
      this.layout = this.computeLayout(w, h);
      const L = this.layout;
      this.floorTile.setSize(L.w, L.h);
      const beltW = Math.max(120, L.beltRight - L.beltLeft);
      this.beltTile.setPosition(L.beltLeft, L.beltY);
      this.beltTile.setSize(beltW, L.beltH);
      this.beltTile.setTileScale(L.beltH / 512, L.beltH / 512);
      const gateScale = Math.min(L.bufferW * 0.86 / 256, L.beltH * 1.15 / 256);
      this.bufferGateImg.setPosition(L.bufferX, L.beltY).setScale(gateScale);
      const shieldScale = Math.max(0.24, Math.min(0.36, L.beltH / 260));
      this.shieldImg.setScale(shieldScale);
      const leftPad = L.w < 540 ? 16 : 20;
      const rightPad = 104;
      this.hudStageText.setPosition(leftPad, L.hudH * 0.36);
      this.hudScoreText.setPosition(L.w * 0.5 - 16, L.hudH * 0.36);
      this.hudLivesText.setPosition(L.w - rightPad, L.hudH * 0.36);
      this.hudContextText.setPosition(L.w * 0.5, L.hudH * 0.78);
      this.hudContextText.setWordWrapWidth(L.w - 32);
      this.bufferCountText.setPosition(L.bufferX, L.beltY - L.beltH * 0.5 - 14);
      this.ltmEmptyText.setPosition(L.w * 0.5, L.ltmTop + L.ltmH * 0.5);
      this.ltmEmptyText.setWordWrapWidth(L.w - 40);
      for (const tok of this.tokens) {
        if (!tok.dragging && !tok.inBuffer) {
          tok.y = L.beltY;
          tok.container.setPosition(tok.x, tok.y);
        }
        const podScale = L.tokenRadius * 2.15 / 256;
        tok.pod.setScale(podScale);
      }
      this.repositionBufferedTokens();
      this.layoutBrackets();
      this.rebuildBracketLabels();
      this.layoutLtmCards();
      this.rebuildLtmInteractives();
    }
    layoutBrackets() {
      const L = this.layout;
      const count = this.brackets.length;
      if (count === 0) return;
      const gap = L.isPortrait ? 10 : 18;
      const sidePad = L.isPortrait ? 12 : Math.max(24, L.w * 0.06);
      const totalW = L.w - sidePad * 2 - gap * (count - 1);
      const bw = Math.min(380, totalW / count);
      const startX = (L.w - (bw * count + gap * (count - 1))) * 0.5;
      const bh = Math.min(116, L.bracketH - 8);
      const by = L.bracketTop + bh * 0.5;
      for (let i = 0; i < count; i++) {
        this.brackets[i].x = startX + i * (bw + gap) + bw * 0.5;
        this.brackets[i].y = by;
        this.brackets[i].width = bw;
        this.brackets[i].height = bh;
      }
    }
    rebuildBracketLabels() {
      for (const t of this.bracketTexts) t.destroy();
      this.bracketTexts = [];
      for (const br of this.brackets) {
        const title = this.add.text(br.x, br.y - br.height * 0.34, br.blueprint.story, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: this.layout.isPortrait ? "12px" : "14px",
          fontStyle: "bold",
          color: br.blueprint.hexColor
        }).setOrigin(0.5, 0.5).setDepth(16);
        this.bracketTexts.push(title);
        const n = br.blueprint.tokens.length;
        const slotGap = 8;
        const slotW = Math.min(44, (br.width - 28 - slotGap * (n - 1)) / n);
        const totalSlotsW = n * slotW + (n - 1) * slotGap;
        const startX = br.x - totalSlotsW * 0.5 + slotW * 0.5;
        const slotY = br.y + br.height * 0.14;
        for (let s = 0; s < n; s++) {
          const filled = s < br.filledCount;
          const isNext = s === br.filledCount;
          const txt = this.add.text(startX + s * (slotW + slotGap), slotY, br.blueprint.tokens[s], {
            fontFamily: "SpaceMono, monospace",
            fontSize: this.layout.isPortrait ? "16px" : "20px",
            color: filled ? "#ffffff" : isNext ? br.blueprint.hexColor : "#4a6285"
          }).setOrigin(0.5, 0.5).setDepth(16);
          this.bracketTexts.push(txt);
        }
      }
    }
    layoutLtmCards() {
      const L = this.layout;
      const maxSlots = Math.max(4, this.ltmCards.length);
      const gap = L.isPortrait ? 8 : 14;
      const padX = L.isPortrait ? 12 : 24;
      const cw = Math.min(240, (L.w - padX * 2 - gap * (maxSlots - 1)) / maxSlots);
      const totalW = this.ltmCards.length * cw + Math.max(0, this.ltmCards.length - 1) * gap;
      const startX = (L.w - totalW) * 0.5;
      const ch = L.ltmH - 12;
      const cy = L.ltmTop + L.ltmH * 0.5;
      for (let i = 0; i < this.ltmCards.length; i++) {
        const c = this.ltmCards[i];
        c.width = cw;
        c.height = ch;
        c.x = startX + i * (cw + gap) + cw * 0.5;
        c.y = cy;
      }
    }
    rebuildLtmInteractives() {
      for (const t of this.ltmTexts) t.destroy();
      this.ltmTexts = [];
      for (const z of this.ltmZones) z.destroy();
      this.ltmZones = [];
      this.ltmEmptyText.setVisible(this.ltmCards.length === 0);
      for (let i = 0; i < this.ltmCards.length; i++) {
        const card = this.ltmCards[i];
        const header = this.add.text(card.x - card.width * 0.42, card.y - card.height * 0.34, card.label, {
          fontFamily: "SpaceMono, monospace",
          fontSize: this.layout.isPortrait ? "14px" : "16px",
          color: "#ffffff"
        }).setOrigin(0, 0.5).setDepth(16);
        const pct = this.add.text(card.x + card.width * 0.42, card.y - card.height * 0.34, `${Math.round(card.retention)}%`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: this.layout.isPortrait ? "12px" : "13px",
          color: card.retention < 65 ? "#ffb800" : "#22e58a"
        }).setOrigin(1, 0.5).setDepth(16);
        const status = this.add.text(
          card.x,
          card.y + card.height * 0.34,
          card.retention < 65 ? "TAP TO REVIEW!" : `REVIEWS: ${card.reviewCount}`,
          {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: "11px",
            fontStyle: "bold",
            color: card.retention < 65 ? "#ff5fd2" : "#8cb3d9"
          }
        ).setOrigin(0.5, 0.5).setDepth(16);
        this.ltmTexts.push(header, pct, status);
        const zone = this.add.zone(card.x, card.y, Math.max(48, card.width), Math.max(48, card.height)).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true }).setDepth(19);
        const cardId = card.id;
        zone.on("pointerdown", () => {
          if (this.screen === "playing" && !this.pausedByModal) {
            this.reviewLtmCard(cardId);
          }
        });
        this.ltmZones.push(zone);
      }
    }
    spawnTokenEntity(spec) {
      const L = this.layout;
      const x = L.beltLeft + L.tokenRadius + 4;
      const y = L.beltY;
      const container = this.add.container(x, y).setDepth(10);
      const pod = this.add.image(0, 0, "token_pod").setOrigin(0.5, 0.5);
      const podScale = L.tokenRadius * 2.15 / 256;
      pod.setScale(podScale);
      pod.setTint(spec.isDistractor ? 16724821 : spec.color);
      const ring = this.add.circle(0, 0, L.tokenRadius + 4).setStrokeStyle(2, spec.isDistractor ? 16724821 : spec.color, 0.65).setFillStyle(0, 0);
      const label = this.add.text(0, 0, spec.value, {
        fontFamily: "SpaceMono, monospace",
        fontSize: spec.value.length > 1 ? "15px" : "22px",
        color: spec.isDistractor ? "#ff8fa3" : "#ffffff"
      }).setOrigin(0.5, 0.5);
      container.add([ring, pod, label]);
      const hitSize = Math.max(54, L.tokenRadius * 2.3);
      container.setSize(hitSize, hitSize);
      container.setInteractive({ useHandCursor: true });
      const token = {
        id: this.nextEntityId++,
        value: spec.value,
        chunkId: spec.chunkId,
        color: spec.color,
        hexColor: spec.hexColor,
        isDistractor: spec.isDistractor,
        x,
        y,
        inBuffer: false,
        bufferIndex: -1,
        scrambledTimer: 0,
        dragging: false,
        container,
        pod,
        label,
        ring
      };
      container.on("pointerdown", () => {
        if (this.screen !== "playing" || this.pausedByModal) return;
        if (token.isDistractor) {
          this.zapDistractorToken(token);
          return;
        }
        if (token.scrambledTimer > 0) {
          token.scrambledTimer = 0;
          token.label.setText(token.value);
          this.audio.play("ui_click");
          return;
        }
        this.audio.play("grab", { jitter: 0.06 });
        token.dragging = true;
        token.container.setDepth(25);
        token.container.setScale(1.14);
        this.dragToken = token;
      });
      this.tokens.push(token);
    }
    handleTokenRelease(token, dropX, dropY) {
      token.dragging = false;
      token.container.setDepth(10);
      token.container.setScale(1);
      for (const br of this.brackets) {
        const hitX = Math.abs(dropX - br.x) <= br.width * 0.55;
        const hitY = Math.abs(dropY - br.y) <= br.height * 0.72;
        if (hitX && hitY && this.canSnapIntoBracket(token, br)) {
          this.snapTokenIntoBracket(token, br);
          return;
        }
      }
      const distMoved = import_phaser.default.Math.Distance.Between(token.x, token.y, dropX, dropY);
      if (distMoved < 28 || dropY > this.layout.beltY + this.layout.beltH * 0.2) {
        const best = this.findMatchingBracket(token);
        if (best) {
          this.snapTokenIntoBracket(token, best);
          return;
        }
      }
      if (token.inBuffer) {
        this.repositionBufferedTokens();
      } else {
        token.y = this.layout.beltY;
        token.container.setPosition(token.x, token.y);
      }
    }
    canSnapIntoBracket(token, br) {
      if (br.filledCount >= br.blueprint.tokens.length) return false;
      const expected = br.blueprint.tokens[br.filledCount];
      return token.value === expected;
    }
    findMatchingBracket(token) {
      for (const br of this.brackets) {
        if (br.blueprint.id === token.chunkId && this.canSnapIntoBracket(token, br)) {
          return br;
        }
      }
      for (const br of this.brackets) {
        if (this.canSnapIntoBracket(token, br)) {
          return br;
        }
      }
      return null;
    }
    snapTokenIntoBracket(token, br) {
      const startX = token.x;
      const startY = token.y;
      this.removeToken(token);
      br.filledCount += 1;
      br.pulse = 1;
      this.combo += 1;
      this.addScore(Math.round(45 * this.mods.scoreMultiplier));
      this.audio.play("snap", { rate: 1 + Math.min(0.3, br.filledCount * 0.08) });
      this.flyingOrbs.push({
        x: startX,
        y: startY,
        startX,
        startY,
        targetX: br.x,
        targetY: br.y,
        t: 0,
        color: br.blueprint.color
      });
      if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
        const rem = br.blueprint.tokens.length - br.filledCount;
        this.overlays.showTutorialBanner(
          2,
          3,
          `Awesome! Bundle ${rem} more token${rem === 1 ? "" : "s"} to finish chunk "${br.blueprint.label}" and encode it!`
        );
      }
      if (br.filledCount >= br.blueprint.tokens.length) {
        this.completeChunkBracket(br);
      } else {
        this.rebuildBracketLabels();
      }
    }
    completeChunkBracket(br) {
      const bp = br.blueprint;
      this.chunksEncodedInStage += 1;
      this.totalChunksThisRun += 1;
      this.save.totalChunksEncoded += 1;
      this.onSaveDirty();
      const bonus = Math.round((160 + this.combo * 15) * this.mods.scoreMultiplier);
      this.addScore(bonus);
      this.audio.play("encode");
      this.showFloatingBanner(br.x, br.y - 34, `ENCODED: ${bp.story}`, bp.hexColor);
      const targetX = this.layout.w * 0.5;
      const targetY = this.layout.ltmTop + this.layout.ltmH * 0.5;
      this.flyingOrbs.push({
        x: br.x,
        y: br.y,
        startX: br.x,
        startY: br.y,
        targetX,
        targetY,
        t: 0,
        color: bp.color,
        onArrive: () => {
          this.addLtmCard(bp);
        }
      });
      if (this.tutorialStep === 2) {
        this.tutorialStep = 3;
        this.tutorialTimer = 5.5;
        this.overlays.showTutorialBanner(
          3,
          3,
          `Encoded "${bp.label}" into Long-Term Memory! Tap stored cards when their curve dips to beat forgetting!`
        );
      } else if (this.totalChunksThisRun === 1) {
        this.maybeShowConcept("chunking");
      }
      if (this.pendingBlueprints.length > 0) {
        br.blueprint = this.pendingBlueprints.shift();
        br.filledCount = 0;
        br.pulse = 1;
        this.buildSpawnQueueForActiveBrackets();
        this.rebuildBracketLabels();
      } else {
        this.brackets = this.brackets.filter((b) => b !== br);
        this.layoutBrackets();
        this.rebuildBracketLabels();
        if (this.brackets.length === 0) {
          this.handleStageComplete();
        }
      }
      this.syncHudTexts();
    }
    addLtmCard(bp) {
      if (this.ltmCards.length >= 4) {
        let bestIdx = 0;
        for (let i = 1; i < this.ltmCards.length; i++) {
          if (this.ltmCards[i].reviewCount > this.ltmCards[bestIdx].reviewCount) {
            bestIdx = i;
          }
        }
        this.ltmCards.splice(bestIdx, 1);
      }
      const baseDecay = 3.2 * this.stageDef.decayRateMultiplier * this.mods.decayMultiplier;
      this.ltmCards.push({
        id: this.nextEntityId++,
        label: bp.label,
        story: bp.story,
        color: bp.color,
        hexColor: bp.hexColor,
        retention: 100,
        decayRate: baseDecay,
        reviewCount: 0,
        age: 0,
        x: 0,
        y: 0,
        width: 180,
        height: 96,
        flash: 1
      });
      this.layoutLtmCards();
      this.rebuildLtmInteractives();
    }
    reviewLtmCard(cardId) {
      const card = this.ltmCards.find((c) => c.id === cardId);
      if (!card) return;
      const optimalWindow = card.retention <= 70;
      card.retention = 100;
      card.reviewCount += 1;
      card.decayRate = Math.max(0.85, card.decayRate * 0.72);
      card.flash = 1;
      this.reviewsCompleted += 1;
      const pts = Math.round((optimalWindow ? 120 : 45) * this.mods.scoreMultiplier);
      this.addScore(pts);
      this.audio.play("review");
      this.showFloatingBanner(
        card.x,
        card.y + 18,
        optimalWindow ? `SPACED RECALL! +${pts}` : `REFRESHED +${pts}`,
        "#22e58a"
      );
      if (this.tutorialStep === 3) {
        this.skipTutorial();
      }
      this.rebuildLtmInteractives();
    }
    zapDistractorToken(token) {
      const x = token.x;
      const y = token.y;
      this.removeToken(token);
      const pts = Math.round(35 * this.mods.scoreMultiplier);
      this.addScore(pts);
      this.audio.play("shield_clear", { rate: 1.35 });
      this.showFloatingBanner(x, y - 24, `FILTERED +${pts}`, "#ffb800");
    }
    removeToken(token) {
      const idx = this.tokens.indexOf(token);
      if (idx !== -1) {
        this.tokens.splice(idx, 1);
      }
      token.container.destroy();
      if (token.inBuffer) {
        this.repositionBufferedTokens();
      }
    }
    repositionBufferedTokens() {
      const L = this.layout;
      const buffered = this.tokens.filter((t) => t.inBuffer);
      const cols = 2;
      const spacing = Math.min(34, L.bufferW * 0.42);
      const startY = L.beltY - L.beltH * 0.42;
      for (let i = 0; i < buffered.length; i++) {
        const tok = buffered[i];
        tok.bufferIndex = i;
        const col = i % cols;
        const row = Math.floor(i / cols);
        tok.x = L.bufferX + (col === 0 ? -spacing * 0.5 : spacing * 0.5);
        tok.y = startY + row * 28;
        if (!tok.dragging) {
          tok.container.setPosition(tok.x, tok.y);
          tok.container.setScale(0.72);
        }
      }
    }
    handleStageComplete() {
      this.pausedByModal = true;
      this.save.highestStage = Math.max(this.save.highestStage, this.stageNumber + 1);
      this.save.highScore = Math.max(this.save.highScore, this.score);
      this.onSaveDirty();
      const pool = [...BRAIN_BOOSTS].filter(
        (b) => !(b.id === "auto_filter" && this.mods.autoFilterDistractors)
      );
      import_phaser.default.Utils.Array.Shuffle(pool);
      const choices = pool.slice(0, 3);
      this.audio.play("boost");
      this.overlays.showBrainBoosts(this.stageNumber, this.stageDef.title, choices);
    }
    startStaticWarning() {
      this.staticThreat = Math.random() < 0.5 ? "top" : "bottom";
      this.staticWarnDuration = 3.5 + this.mods.staticWarningBonus;
      this.staticWarnTimer = this.staticWarnDuration;
      this.audio.play("static_warn");
      const L = this.layout;
      const sy = this.staticThreat === "top" ? L.beltY - L.beltH * 0.66 : L.beltY + L.beltH * 0.66;
      const sx = (L.beltLeft + L.beltRight) * 0.5;
      this.shieldImg.setPosition(sx - 44, sy).setVisible(true);
      this.shieldLabel.setPosition(sx + 48, sy).setText(this.isCoarsePointer ? "TAP SHIELD!" : "SHIELD [SPACE]").setVisible(true);
      this.shieldZone.setPosition(sx, sy).setSize(210, 64);
    }
    activateStaticShield() {
      if (this.staticThreat === "none") return;
      const sx = this.shieldImg.x;
      const sy = this.shieldImg.y;
      this.staticThreat = "none";
      this.staticWarnTimer = 0;
      this.shieldImg.setVisible(false);
      this.shieldLabel.setVisible(false);
      this.staticCooldown = this.stageDef.staticInterval;
      const pts = Math.round(120 * this.mods.scoreMultiplier);
      this.addScore(pts);
      this.audio.play("shield_clear");
      this.showFloatingBanner(sx, sy, `STATIC BLOCKED! +${pts}`, "#00e5ff");
    }
    triggerStaticImpact() {
      this.staticThreat = "none";
      this.staticWarnTimer = 0;
      this.shieldImg.setVisible(false);
      this.shieldLabel.setVisible(false);
      this.staticFlashAlpha = 0.85;
      this.shakeTimer = 0.28;
      this.staticCooldown = this.stageDef.staticInterval;
      this.audio.play("static_hit");
      let scrambled = 0;
      for (const tok of this.tokens) {
        if (!tok.inBuffer && !tok.dragging && !tok.isDistractor) {
          tok.scrambledTimer = 3;
          tok.label.setText("?");
          tok.x = Math.min(this.layout.beltRight - 24, tok.x + 36);
          scrambled += 1;
        }
      }
      this.showFloatingBanner(
        (this.layout.beltLeft + this.layout.beltRight) * 0.5,
        this.layout.beltY - 26,
        scrambled > 0 ? `STATIC SCRAMBLED ${scrambled} TOKENS!` : "STATIC SURGE!",
        "#ff2e93"
      );
    }
    triggerBufferOverflow() {
      this.lives = Math.max(0, this.lives - 1);
      this.combo = 0;
      this.shakeTimer = 0.35;
      this.audio.play("overflow");
      this.showFloatingBanner(
        this.layout.bufferX - 30,
        this.layout.beltY - 36,
        "BUFFER OVERFLOW! (7\xB12 LIMIT)",
        "#ff2e93"
      );
      const buffered = this.tokens.filter((t) => t.inBuffer);
      for (let i = 0; i < Math.min(2, buffered.length); i++) {
        this.removeToken(buffered[i]);
      }
      this.repositionBufferedTokens();
      this.syncHudTexts();
      if (this.lives <= 0) {
        this.triggerGameOver();
      } else {
        this.maybeShowConcept("working_memory");
      }
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.pausedByModal = false;
      const isNewBest = this.score > this.save.highScore;
      if (isNewBest) {
        this.save.highScore = this.score;
        this.onSaveDirty();
      }
      this.overlays.showGameOver({
        victory: false,
        score: this.score,
        chunks: this.totalChunksThisRun,
        reviews: this.reviewsCompleted,
        stage: this.stageNumber,
        isNewBest
      });
    }
    addScore(points) {
      this.score += points;
      if (this.score > this.save.highScore) {
        this.save.highScore = this.score;
      }
      this.syncHudTexts();
    }
    showFloatingBanner(x, y, message, colorHex) {
      const txt = this.add.text(import_phaser.default.Math.Clamp(x, 110, this.layout.w - 110), y, message, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: colorHex,
        stroke: "#060a16",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(30);
      this.tweens.add({
        targets: txt,
        y: y - 34,
        alpha: 0,
        duration: 1150,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    syncHudTexts() {
      if (!this.hudStageText) return;
      const isNarrow = this.layout && this.layout.w < 560;
      const totalInStage = this.stageDef.chunks.length;
      this.hudStageText.setText(
        isNarrow ? `STG ${this.stageNumber} (${this.chunksEncodedInStage}/${totalInStage})` : `STAGE ${this.stageNumber} \u2022 ${this.chunksEncodedInStage}/${totalInStage}`
      );
      this.hudScoreText.setText(isNarrow ? `PTS ${this.score}` : `SCORE ${this.score}`);
      this.hudLivesText.setText(isNarrow ? `HP ${this.lives}/3` : `STABILITY ${this.lives}/3`);
      this.hudLivesText.setColor(this.lives <= 1 ? "#ff2e93" : "#22e58a");
      this.hudContextText.setText(isNarrow ? this.stageDef.title : this.stageDef.realWorldContext);
      const bufCount = this.tokens.filter((t) => t.inBuffer).length;
      this.bufferCountText.setText(`BUFFER ${bufCount}/${this.mods.bufferCapacity}`);
      this.bufferCountText.setColor(bufCount >= this.mods.bufferCapacity - 1 ? "#ff2e93" : "#ffb800");
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.pollInputs();
      this.stepSimulation(dt);
    }
    pollInputs() {
      if (this.screen !== "playing" || this.pausedByModal) return;
      if (this.keySpace && import_phaser.default.Input.Keyboard.JustDown(this.keySpace)) {
        if (this.staticThreat !== "none") {
          this.activateStaticShield();
        }
      }
      if (this.keyQuickSnap && import_phaser.default.Input.Keyboard.JustDown(this.keyQuickSnap)) {
        this.quickSnapBestToken();
      }
      for (let i = 0; i < this.keyNums.length; i++) {
        if (import_phaser.default.Input.Keyboard.JustDown(this.keyNums[i]) && this.ltmCards[i]) {
          this.reviewLtmCard(this.ltmCards[i].id);
        }
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (pad) {
        const pressed = Boolean(pad.buttons?.[0]?.pressed || pad.buttons?.[2]?.pressed);
        if (pressed && !this.gamepadPrevPressed) {
          if (this.staticThreat !== "none") {
            this.activateStaticShield();
          } else {
            this.quickSnapBestToken();
          }
        }
        this.gamepadPrevPressed = pressed;
      }
    }
    quickSnapBestToken() {
      for (const tok of this.tokens) {
        if (tok.isDistractor) {
          this.zapDistractorToken(tok);
          return;
        }
        if (tok.scrambledTimer > 0) continue;
        const br = this.findMatchingBracket(tok);
        if (br) {
          this.snapTokenIntoBracket(tok, br);
          return;
        }
      }
    }
    stepSimulation(dt) {
      this.animTime += dt;
      const beltSpeed = this.screen === "playing" && !this.pausedByModal ? this.stageDef.conveyorSpeed * this.mods.conveyorSlowFactor * (this.tutorialStep === 1 ? 0.45 : 1) : 38;
      if (this.beltTile) {
        this.beltTile.tilePositionX -= beltSpeed * dt;
      }
      if (this.screen === "title") {
        for (const tok of this.tokens) {
          tok.x += beltSpeed * dt;
          if (tok.x > this.layout.beltRight - 10) {
            tok.x = this.layout.beltLeft + 24;
          }
          tok.container.setPosition(tok.x, this.layout.beltY);
        }
        this.redrawSceneGraphics();
        return;
      }
      if (this.screen !== "playing" || this.pausedByModal) {
        this.redrawSceneGraphics();
        return;
      }
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const mag = this.shakeTimer * 18;
        this.cameras.main.setScroll(
          (Math.random() - 0.5) * mag,
          (Math.random() - 0.5) * mag
        );
      } else {
        this.cameras.main.setScroll(0, 0);
      }
      if (this.staticFlashAlpha > 0) {
        this.staticFlashAlpha = Math.max(0, this.staticFlashAlpha - dt * 2.4);
      }
      if (this.tutorialStep === 3) {
        this.tutorialTimer -= dt;
        if (this.tutorialTimer <= 0) {
          this.skipTutorial();
        }
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.brackets.length > 0) {
        if (this.spawnQueue.length === 0) {
          this.buildSpawnQueueForActiveBrackets();
        }
        const nextSpec = this.stageDef.enableDistractors && Math.random() < this.stageDef.distractorChance ? {
          value: "#@!",
          chunkId: "noise",
          color: 16724821,
          hexColor: "#ff3355",
          isDistractor: true
        } : this.spawnQueue.shift();
        if (nextSpec) {
          this.spawnTokenEntity(nextSpec);
        }
        this.spawnTimer = this.stageDef.spawnInterval * (this.tutorialStep === 1 ? 1.4 : 1);
      }
      const toBuffer = [];
      const autoZap = [];
      const midBeltX = (this.layout.beltLeft + this.layout.beltRight) * 0.52;
      for (const tok of this.tokens) {
        if (tok.scrambledTimer > 0) {
          tok.scrambledTimer = Math.max(0, tok.scrambledTimer - dt);
          if (tok.scrambledTimer === 0) {
            tok.label.setText(tok.value);
          }
        }
        if (!tok.inBuffer && !tok.dragging) {
          tok.x += beltSpeed * dt;
          tok.container.setPosition(tok.x, this.layout.beltY);
          if (tok.isDistractor && this.mods.autoFilterDistractors && tok.x >= midBeltX) {
            autoZap.push(tok);
            continue;
          }
          if (tok.x >= this.layout.beltRight - this.layout.tokenRadius * 0.4) {
            toBuffer.push(tok);
          }
        }
      }
      for (const z of autoZap) {
        this.zapDistractorToken(z);
      }
      for (const tok of toBuffer) {
        tok.inBuffer = true;
        this.repositionBufferedTokens();
        const bufCount = this.tokens.filter((t) => t.inBuffer).length;
        if (bufCount === 3) {
          this.maybeShowConcept("working_memory");
        }
        if (bufCount > this.mods.bufferCapacity) {
          this.triggerBufferOverflow();
        } else {
          this.syncHudTexts();
        }
      }
      let ltmDirty = false;
      const forgottenIds = [];
      for (const card of this.ltmCards) {
        card.age += dt;
        card.flash = Math.max(0, card.flash - dt * 2.5);
        const prevBand = card.retention < 65;
        card.retention = Math.max(0, card.retention - card.decayRate * dt);
        const nowBand = card.retention < 65;
        if (!prevBand && nowBand) {
          ltmDirty = true;
          this.maybeShowConcept("forgetting_curve");
        }
        if (card.retention <= 0) {
          forgottenIds.push(card.id);
        }
      }
      if (forgottenIds.length > 0) {
        for (const fid of forgottenIds) {
          const idx = this.ltmCards.findIndex((c) => c.id === fid);
          if (idx !== -1) {
            const c = this.ltmCards[idx];
            this.showFloatingBanner(c.x, c.y + 20, `FORGOTTEN: ${c.label}`, "#ff2e93");
            this.ltmCards.splice(idx, 1);
            this.lives = Math.max(0, this.lives - 1);
            this.audio.play("overflow");
          }
        }
        this.layoutLtmCards();
        this.rebuildLtmInteractives();
        this.syncHudTexts();
        if (this.lives <= 0) {
          this.triggerGameOver();
          return;
        }
      } else if (ltmDirty || Math.floor(this.animTime * 4) !== Math.floor((this.animTime - dt) * 4)) {
        this.updateLtmCardTextValues();
      }
      if (this.stageDef.enableStaticBursts && this.tutorialStep === 0) {
        if (this.staticThreat === "none") {
          this.staticCooldown -= dt;
          if (this.staticCooldown <= 0) {
            this.startStaticWarning();
          }
        } else {
          this.staticWarnTimer -= dt;
          this.shieldImg.setRotation(this.animTime * 2.6);
          if (this.staticWarnTimer <= 0) {
            this.triggerStaticImpact();
          }
        }
      }
      for (const br of this.brackets) {
        br.pulse = Math.max(0, br.pulse - dt * 2.5);
      }
      for (let i = this.flyingOrbs.length - 1; i >= 0; i--) {
        const orb = this.flyingOrbs[i];
        orb.t += dt * 3.2;
        const ease = 1 - Math.pow(1 - Math.min(1, orb.t), 3);
        orb.x = import_phaser.default.Math.Linear(orb.startX, orb.targetX, ease);
        orb.y = import_phaser.default.Math.Linear(orb.startY, orb.targetY, ease) - Math.sin(ease * Math.PI) * 38;
        if (orb.t >= 1) {
          const cb = orb.onArrive;
          this.flyingOrbs.splice(i, 1);
          cb?.();
        }
      }
      this.redrawSceneGraphics();
    }
    updateLtmCardTextValues() {
      for (let i = 0; i < this.ltmCards.length; i++) {
        const card = this.ltmCards[i];
        const pctText = this.ltmTexts[i * 3 + 1];
        const statusText = this.ltmTexts[i * 3 + 2];
        if (pctText) {
          pctText.setText(`${Math.round(card.retention)}%`);
          pctText.setColor(card.retention < 35 ? "#ff2e93" : card.retention < 65 ? "#ffb800" : "#22e58a");
        }
        if (statusText) {
          statusText.setText(card.retention < 65 ? "TAP TO REVIEW!" : `REVIEWS: ${card.reviewCount}`);
          statusText.setColor(card.retention < 65 ? "#ff5fd2" : "#8cb3d9");
        }
      }
    }
    redrawSceneGraphics() {
      const L = this.layout;
      const bg = this.bgGraphics;
      const fg = this.fgGraphics;
      bg.clear();
      fg.clear();
      bg.fillStyle(462110, 0.88);
      bg.fillRect(0, 0, L.w, L.hudH);
      bg.lineStyle(1.5, 58879, 0.35);
      bg.lineBetween(0, L.hudH, L.w, L.hudH);
      bg.fillStyle(660267, 0.78);
      bg.fillRoundedRect(10, L.ltmTop, L.w - 20, L.ltmH, 12);
      bg.lineStyle(1.5, 58879, 0.28);
      bg.strokeRoundedRect(10, L.ltmTop, L.w - 20, L.ltmH, 12);
      const bufX = L.bufferX - L.bufferW * 0.5;
      const bufY = L.beltY - L.beltH * 0.65;
      const bufH = L.beltH * 1.3;
      const bufCount = this.tokens.filter((t) => t.inBuffer).length;
      const nearOverflow = bufCount >= this.mods.bufferCapacity - 1;
      bg.fillStyle(nearOverflow ? 2820893 : 726320, 0.88);
      bg.fillRoundedRect(bufX, bufY, L.bufferW, bufH, 10);
      bg.lineStyle(2, nearOverflow ? 16723603 : 16758784, nearOverflow ? 0.9 : 0.55);
      bg.strokeRoundedRect(bufX, bufY, L.bufferW, bufH, 10);
      fg.lineStyle(2, 58879, 0.55);
      fg.lineBetween(L.beltLeft, L.beltY - L.beltH * 0.5, L.beltRight, L.beltY - L.beltH * 0.5);
      fg.lineBetween(L.beltLeft, L.beltY + L.beltH * 0.5, L.beltRight, L.beltY + L.beltH * 0.5);
      if (this.staticThreat !== "none") {
        const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 14);
        const edgeY = this.staticThreat === "top" ? L.beltY - L.beltH * 0.5 : L.beltY + L.beltH * 0.5;
        const dir = this.staticThreat === "top" ? -1 : 1;
        for (let layer = 0; layer < 3; layer++) {
          const thickness = 10 + layer * 10;
          fg.fillStyle(16719446, (0.34 - layer * 0.09) * pulse);
          fg.fillRect(
            L.beltLeft,
            dir < 0 ? edgeY - thickness : edgeY,
            L.beltRight - L.beltLeft,
            thickness
          );
        }
        fg.lineStyle(3, 16723555, 0.95 * pulse);
        fg.lineBetween(L.beltLeft, edgeY, L.beltRight, edgeY);
        const ratio = import_phaser.default.Math.Clamp(this.staticWarnTimer / Math.max(0.1, this.staticWarnDuration), 0, 1);
        fg.fillStyle(16723555, 0.9);
        fg.fillRect(L.beltLeft, edgeY + dir * 4, (L.beltRight - L.beltLeft) * ratio, 4);
      }
      if (this.staticFlashAlpha > 0) {
        fg.fillStyle(16723555, this.staticFlashAlpha * 0.45);
        fg.fillRect(L.beltLeft, L.beltY - L.beltH * 0.5, L.beltRight - L.beltLeft, L.beltH);
      }
      for (const br of this.brackets) {
        const x0 = br.x - br.width * 0.5;
        const y0 = br.y - br.height * 0.5;
        const glow = 0.55 + br.pulse * 0.45;
        bg.fillStyle(792115, 0.9);
        bg.fillRoundedRect(x0, y0, br.width, br.height, 12);
        fg.lineStyle(3.5, br.blueprint.color, glow);
        const cap = 16;
        fg.beginPath();
        fg.moveTo(x0 + cap, y0);
        fg.lineTo(x0, y0);
        fg.lineTo(x0, y0 + br.height);
        fg.lineTo(x0 + cap, y0 + br.height);
        fg.strokePath();
        fg.beginPath();
        fg.moveTo(x0 + br.width - cap, y0);
        fg.lineTo(x0 + br.width, y0);
        fg.lineTo(x0 + br.width, y0 + br.height);
        fg.lineTo(x0 + br.width - cap, y0 + br.height);
        fg.strokePath();
        const n = br.blueprint.tokens.length;
        const slotGap = 8;
        const slotW = Math.min(44, (br.width - 28 - slotGap * (n - 1)) / n);
        const slotH = Math.min(40, br.height * 0.46);
        const totalSlotsW = n * slotW + (n - 1) * slotGap;
        const startX = br.x - totalSlotsW * 0.5;
        const slotY = br.y + br.height * 0.14 - slotH * 0.5;
        for (let s = 0; s < n; s++) {
          const sx = startX + s * (slotW + slotGap);
          const filled = s < br.filledCount;
          const isNext = s === br.filledCount;
          if (filled) {
            fg.fillStyle(br.blueprint.color, 0.26);
            fg.fillRoundedRect(sx, slotY, slotW, slotH, 7);
            fg.lineStyle(2, br.blueprint.color, 0.95);
            fg.strokeRoundedRect(sx, slotY, slotW, slotH, 7);
          } else if (isNext) {
            const p = 0.55 + 0.45 * Math.sin(this.animTime * 6);
            fg.fillStyle(br.blueprint.color, 0.08 * p);
            fg.fillRoundedRect(sx, slotY, slotW, slotH, 7);
            fg.lineStyle(2, br.blueprint.color, 0.85 * p);
            fg.strokeRoundedRect(sx, slotY, slotW, slotH, 7);
          } else {
            fg.lineStyle(1.5, 3887733, 0.6);
            fg.strokeRoundedRect(sx, slotY, slotW, slotH, 7);
          }
        }
      }
      for (const card of this.ltmCards) {
        const x0 = card.x - card.width * 0.5;
        const y0 = card.y - card.height * 0.5;
        const needsReview = card.retention < 65;
        const pulse = needsReview ? 0.55 + 0.45 * Math.sin(this.animTime * 8) : 1;
        bg.fillStyle(needsReview ? 2363435 : 990269, 0.92);
        bg.fillRoundedRect(x0, y0, card.width, card.height, 10);
        fg.lineStyle(
          needsReview ? 2.5 : 1.5,
          card.flash > 0 ? 16777215 : needsReview ? 16736210 : card.color,
          needsReview ? 0.9 * pulse : 0.65
        );
        fg.strokeRoundedRect(x0, y0, card.width, card.height, 10);
        const gx = x0 + 10;
        const gw = card.width - 20;
        const gy = card.y + card.height * 0.14;
        const gh = card.height * 0.36;
        fg.lineStyle(1, 3427955, 0.65);
        fg.lineBetween(gx, gy, gx + gw, gy);
        const k = 2.4 / (1 + card.reviewCount * 0.55);
        fg.lineStyle(2, needsReview ? 16758784 : card.color, 0.9);
        fg.beginPath();
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const curveVal = Math.exp(-k * u);
          const px = gx + u * gw;
          const py = gy - curveVal * gh;
          if (s === 0) fg.moveTo(px, py);
          else fg.lineTo(px, py);
        }
        fg.strokePath();
        const prog = import_phaser.default.Math.Clamp(1 - card.retention / 100, 0, 1);
        const dotX = gx + prog * gw;
        const dotY = gy - card.retention / 100 * gh;
        fg.fillStyle(needsReview ? 16723603 : 2286986, 1);
        fg.fillCircle(dotX, dotY, 4.2);
      }
      if (this.tutorialStep === 1 && this.brackets.length > 0) {
        const targetVal = this.brackets[0].blueprint.tokens[0];
        const tok = this.tokens.find((t) => !t.inBuffer && t.value === targetVal);
        if (tok) {
          const p = 1 + 0.18 * Math.sin(this.animTime * 8);
          fg.lineStyle(3, 58879, 0.95);
          fg.strokeCircle(tok.x, tok.y, (L.tokenRadius + 10) * p);
        }
      }
      for (const orb of this.flyingOrbs) {
        fg.fillStyle(orb.color, 0.35);
        fg.fillCircle(orb.x, orb.y, 13);
        fg.fillStyle(16777215, 0.95);
        fg.fillCircle(orb.x, orb.y, 5.5);
      }
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        stage: this.stageNumber,
        chunksEncoded: this.totalChunksThisRun,
        reviewsCompleted: this.reviewsCompleted,
        bufferCount: this.tokens.filter((t) => t.inBuffer).length,
        bufferCapacity: this.mods.bufferCapacity,
        activeTokens: this.tokens.length,
        ltmCount: this.ltmCards.length,
        staticThreat: this.staticThreat,
        tutorialStep: this.tutorialStep,
        player: {
          x: Math.round(this.layout?.w * 0.5 || 0),
          y: Math.round(this.layout?.beltY || 0)
        }
      };
    }
  };

  // src/storage/save.ts
  var SAVE_KEY = "chunk_encode_lab_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    highestStage: 1,
    totalChunksEncoded: 0,
    seenConcepts: [],
    tutorialCompleted: false
  };
  async function loadLabSave() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, seenConcepts: [] };
    }
    const seen = Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((c) => typeof c === "string") : [];
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      highestStage: Number.isFinite(raw.highestStage) ? Math.max(1, Number(raw.highestStage)) : 1,
      totalChunksEncoded: Number.isFinite(raw.totalChunksEncoded) ? Math.max(0, Number(raw.totalChunksEncoded)) : 0,
      seenConcepts: seen,
      tutorialCompleted: Boolean(raw.tutorialCompleted)
    };
  }
  async function persistLabSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function attachLabAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // src/ui/overlays.ts
  var LabOverlays = class {
    titleEl;
    conceptEl;
    boostEl;
    gameoverEl;
    tutorialBannerEl;
    audioBtn;
    startBtn;
    tutReplayBtn;
    conceptOkBtn;
    restartBtn;
    menuBtn;
    tutSkipBtn;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleEl = document.getElementById("title-overlay");
      this.conceptEl = document.getElementById("concept-overlay");
      this.boostEl = document.getElementById("boost-overlay");
      this.gameoverEl = document.getElementById("gameover-overlay");
      this.tutorialBannerEl = document.getElementById("tutorial-banner");
      this.audioBtn = document.getElementById("audio-btn");
      this.startBtn = document.getElementById("btn-start");
      this.tutReplayBtn = document.getElementById("btn-tutorial-replay");
      this.conceptOkBtn = document.getElementById("btn-concept-ok");
      this.restartBtn = document.getElementById("btn-restart");
      this.menuBtn = document.getElementById("btn-menu");
      this.tutSkipBtn = document.getElementById("btn-tut-skip");
      this.bindEvents();
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onStart(false);
      });
      this.tutReplayBtn.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onStart(true);
      });
      this.conceptOkBtn.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.hideConcept();
        this.callbacks.onConceptDismiss();
      });
      this.restartBtn.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onRestart();
      });
      this.menuBtn.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onReturnTitle();
      });
      this.tutSkipBtn.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onSkipTutorial();
      });
      this.audioBtn.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuteLabel(muted);
      });
    }
    setReady(ready) {
      this.startBtn.disabled = !ready;
      this.startBtn.textContent = ready ? "START LAB" : "LOADING LAB...";
    }
    setMuteLabel(muted) {
      this.audioBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
    }
    updateTitleStats(save) {
      const bestEl = document.getElementById("title-best-score");
      const chunksEl = document.getElementById("title-total-chunks");
      if (bestEl) bestEl.textContent = String(save.highScore);
      if (chunksEl) chunksEl.textContent = String(save.totalChunksEncoded);
    }
    showTitle(save) {
      this.updateTitleStats(save);
      this.titleEl.classList.remove("hidden");
      this.conceptEl.classList.add("hidden");
      this.boostEl.classList.add("hidden");
      this.gameoverEl.classList.add("hidden");
      this.tutorialBannerEl.classList.add("hidden");
    }
    hideAllModals() {
      this.titleEl.classList.add("hidden");
      this.conceptEl.classList.add("hidden");
      this.boostEl.classList.add("hidden");
      this.gameoverEl.classList.add("hidden");
    }
    showConcept(concept) {
      const badgeEl = document.getElementById("concept-badge");
      const titleEl = document.getElementById("concept-title");
      const bodyEl = document.getElementById("concept-body");
      const tipEl = document.getElementById("concept-tip");
      badgeEl.textContent = concept.badge;
      badgeEl.className = "lab-badge";
      if (concept.badgeStyle === "amber") badgeEl.classList.add("amber");
      if (concept.badgeStyle === "magenta") badgeEl.classList.add("magenta");
      titleEl.textContent = concept.title;
      bodyEl.textContent = concept.body;
      tipEl.textContent = concept.realLifeTip;
      this.conceptEl.classList.remove("hidden");
    }
    hideConcept() {
      this.conceptEl.classList.add("hidden");
    }
    showBrainBoosts(stageNum, stageTitle, choices) {
      const badgeEl = document.getElementById("boost-badge");
      const titleEl = document.getElementById("boost-title");
      const gridEl = document.getElementById("boost-grid");
      badgeEl.textContent = `Stage ${stageNum} Clear \u2022 Brain Boost`;
      titleEl.textContent = `${stageTitle} Mastered!`;
      gridEl.innerHTML = "";
      for (const boost of choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "boost-card";
        btn.innerHTML = `
        <span class="boost-tag">${boost.tag}</span>
        <span class="boost-name">${boost.name}</span>
        <span class="boost-desc">${boost.description}</span>
      `;
        btn.addEventListener("click", () => {
          this.callbacks.onUiClick();
          this.boostEl.classList.add("hidden");
          this.callbacks.onBoostSelect(boost);
        });
        gridEl.appendChild(btn);
      }
      this.boostEl.classList.remove("hidden");
    }
    showTutorialBanner(stepNum, totalSteps, text) {
      const lbl = document.getElementById("tut-step-label");
      const txt = document.getElementById("tut-step-text");
      lbl.textContent = `TUTORIAL ${stepNum}/${totalSteps}`;
      txt.textContent = text;
      this.tutorialBannerEl.classList.remove("hidden");
    }
    hideTutorialBanner() {
      this.tutorialBannerEl.classList.add("hidden");
    }
    showGameOver(params) {
      const badgeEl = document.getElementById("gameover-badge");
      const titleEl = document.getElementById("gameover-title");
      const subEl = document.getElementById("gameover-subtitle");
      const scoreEl = document.getElementById("go-score");
      const chunksEl = document.getElementById("go-chunks");
      const reviewsEl = document.getElementById("go-reviews");
      const takeawayEl = document.getElementById("go-takeaway");
      badgeEl.className = "lab-badge";
      if (params.victory) {
        badgeEl.textContent = "Memory Mastery";
        titleEl.textContent = "PIPELINE OPTIMIZED!";
      } else {
        badgeEl.classList.add("magenta");
        badgeEl.textContent = "Short-Term Buffer Overload";
        titleEl.textContent = "BUFFER OVERFLOW";
      }
      subEl.textContent = params.isNewBest ? `New High Score on Stage ${params.stage}! Your encoding pipeline is getting sharper.` : `Reached Stage ${params.stage}. Keep chunking early and reviewing Long-Term Vault cards!`;
      scoreEl.textContent = String(params.score);
      chunksEl.textContent = String(params.chunks);
      reviewsEl.textContent = String(params.reviews);
      takeawayEl.textContent = params.reviews > 0 ? `You completed ${params.reviews} spaced review${params.reviews === 1 ? "" : "s"}! Each review flattens the Ebbinghaus forgetting curve so memories stick longer.` : "Try tapping Long-Term Vault cards when their curves dip below 65%\u2014spaced retrieval locks memories in!";
      this.tutorialBannerEl.classList.add("hidden");
      this.gameoverEl.classList.remove("hidden");
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const audio = new LabAudio();
    const save = await loadLabSave();
    let sceneRef = null;
    let saveQueued = false;
    const scheduleSave = () => {
      if (saveQueued) return;
      saveQueued = true;
      setTimeout(() => {
        saveQueued = false;
        void persistLabSave(save);
      }, 400);
    };
    attachLabAutoSave(() => save);
    const overlays = new LabOverlays({
      onStart: (withTutorial) => {
        sceneRef?.startNewGame(withTutorial);
      },
      onConceptDismiss: () => {
        sceneRef?.dismissModal();
      },
      onBoostSelect: (boost) => {
        sceneRef?.applyBrainBoost(boost);
      },
      onRestart: () => {
        sceneRef?.startNewGame(false);
      },
      onReturnTitle: () => {
        sceneRef?.returnToTitle();
      },
      onSkipTutorial: () => {
        sceneRef?.skipTutorial();
      },
      onToggleMute: () => {
        void audio.initAndUnlock();
        return audio.toggleMute();
      },
      onUiClick: () => {
        void audio.initAndUnlock();
        audio.play("ui_click");
      }
    });
    overlays.setMuteLabel(audio.isMuted());
    const labScene = new LabScene({
      audio,
      overlays,
      save,
      onSaveDirty: scheduleSave
    });
    sceneRef = labScene;
    new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070b18",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          const canvas = g.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [labScene]
    });
    window.game = {
      get state() {
        return sceneRef?.getStateSnapshot() ?? {
          screen: "title",
          score: 0,
          lives: 3,
          stage: 1,
          chunksEncoded: 0,
          reviewsCompleted: 0,
          bufferCount: 0,
          bufferCapacity: 7,
          activeTokens: 0,
          ltmCount: 0,
          staticThreat: "none",
          tutorialStep: 0,
          player: { x: 0, y: 0 }
        };
      },
      sim(seconds) {
        if (!sceneRef) return;
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sceneRef.stepSimulation(dt);
        }
      },
      pause() {
        sceneRef?.pauseGame();
      },
      resume() {
        sceneRef?.resumeGame();
      },
      startGame(withTutorial = false) {
        sceneRef?.startNewGame(withTutorial);
      },
      triggerStaticForTest() {
        sceneRef?.triggerStaticForTest();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUZyQVN5eC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc2Z4LnRzIiwgIi4uL3NyYy9zY2VuZXMvTGFiU2NlbmUudHMiLCAiLi4vc3JjL2RhdGEvY3VycmljdWx1bS50cyIsICIuLi9zcmMvc3RvcmFnZS9zYXZlLnRzIiwgIi4uL3NyYy91aS9vdmVybGF5cy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8vc2Z4JztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHsgYXR0YWNoTGFiQXV0b1NhdmUsIGxvYWRMYWJTYXZlLCBwZXJzaXN0TGFiU2F2ZSB9IGZyb20gJy4vc3RvcmFnZS9zYXZlJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBMYWJPdmVybGF5cyB9IGZyb20gJy4vdWkvb3ZlcmxheXMnO1xuXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAobmFtZTogc3RyaW5nKSA9PiB1bmtub3duIH0gfSlcbiAgICA/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM/OiB7IHdyYXBGcmFtZTogYm9vbGVhbiB9IH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwge1xuICAgICAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICAgICAgcnVuOiAoY3R4OiB1bmtub3duLCBnbzogeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0sIGVsOiB1bmtub3duKSA9PiB2b2lkO1xuICAgICAgICBmcmFtZT86IHtcbiAgICAgICAgICBzb3VyY2U/OiB7IGdsVGV4dHVyZT86IHsgd3JhcFM6IG51bWJlcjsgd3JhcFQ6IG51bWJlciB9IH07XG4gICAgICAgICAgdTA6IG51bWJlcjtcbiAgICAgICAgICB2MDogbnVtYmVyO1xuICAgICAgICAgIHUxOiBudW1iZXI7XG4gICAgICAgICAgdjE6IG51bWJlcjtcbiAgICAgICAgfTtcbiAgICAgICAgdXZNYXRyaXg/OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gICAgICB9XG4gICAgfCB1bmRlZmluZWQ7XG5cbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHgsIGdvLCBlbCkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBpZiAoc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zKSB7XG4gICAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIH1cbiAgICBpZiAoaHdSZXBlYXQgJiYgdGhpcy51dk1hdHJpeCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiAgY29uc3Qgc2F2ZTogU2F2ZURhdGEgPSBhd2FpdCBsb2FkTGFiU2F2ZSgpO1xuXG4gIGxldCBzY2VuZVJlZjogTGFiU2NlbmUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNhdmVRdWV1ZWQgPSBmYWxzZTtcblxuICBjb25zdCBzY2hlZHVsZVNhdmUgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKHNhdmVRdWV1ZWQpIHJldHVybjtcbiAgICBzYXZlUXVldWVkID0gdHJ1ZTtcbiAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHNhdmVRdWV1ZWQgPSBmYWxzZTtcbiAgICAgIHZvaWQgcGVyc2lzdExhYlNhdmUoc2F2ZSk7XG4gICAgfSwgNDAwKTtcbiAgfTtcblxuICBhdHRhY2hMYWJBdXRvU2F2ZSgoKSA9PiBzYXZlKTtcblxuICBjb25zdCBvdmVybGF5cyA9IG5ldyBMYWJPdmVybGF5cyh7XG4gICAgb25TdGFydDogKHdpdGhUdXRvcmlhbCkgPT4ge1xuICAgICAgc2NlbmVSZWY/LnN0YXJ0TmV3R2FtZSh3aXRoVHV0b3JpYWwpO1xuICAgIH0sXG4gICAgb25Db25jZXB0RGlzbWlzczogKCkgPT4ge1xuICAgICAgc2NlbmVSZWY/LmRpc21pc3NNb2RhbCgpO1xuICAgIH0sXG4gICAgb25Cb29zdFNlbGVjdDogKGJvb3N0KSA9PiB7XG4gICAgICBzY2VuZVJlZj8uYXBwbHlCcmFpbkJvb3N0KGJvb3N0KTtcbiAgICB9LFxuICAgIG9uUmVzdGFydDogKCkgPT4ge1xuICAgICAgc2NlbmVSZWY/LnN0YXJ0TmV3R2FtZShmYWxzZSk7XG4gICAgfSxcbiAgICBvblJldHVyblRpdGxlOiAoKSA9PiB7XG4gICAgICBzY2VuZVJlZj8ucmV0dXJuVG9UaXRsZSgpO1xuICAgIH0sXG4gICAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHtcbiAgICAgIHNjZW5lUmVmPy5za2lwVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgdm9pZCBhdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICByZXR1cm4gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIH0sXG4gICAgb25VaUNsaWNrOiAoKSA9PiB7XG4gICAgICB2b2lkIGF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgfSxcbiAgfSk7XG5cbiAgb3ZlcmxheXMuc2V0TXV0ZUxhYmVsKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgY29uc3QgbGFiU2NlbmUgPSBuZXcgTGFiU2NlbmUoe1xuICAgIGF1ZGlvLFxuICAgIG92ZXJsYXlzLFxuICAgIHNhdmUsXG4gICAgb25TYXZlRGlydHk6IHNjaGVkdWxlU2F2ZSxcbiAgfSk7XG4gIHNjZW5lUmVmID0gbGFiU2NlbmU7XG5cbiAgbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MGIxOCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGcpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGcpO1xuICAgICAgICBjb25zdCBjYW52YXMgPSBnLmNhbnZhcztcbiAgICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9LFxuICAgIHNjZW5lOiBbbGFiU2NlbmVdLFxuICB9KTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gKFxuICAgICAgICBzY2VuZVJlZj8uZ2V0U3RhdGVTbmFwc2hvdCgpID8/IHtcbiAgICAgICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICAgICAgc2NvcmU6IDAsXG4gICAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgICAgc3RhZ2U6IDEsXG4gICAgICAgICAgY2h1bmtzRW5jb2RlZDogMCxcbiAgICAgICAgICByZXZpZXdzQ29tcGxldGVkOiAwLFxuICAgICAgICAgIGJ1ZmZlckNvdW50OiAwLFxuICAgICAgICAgIGJ1ZmZlckNhcGFjaXR5OiA3LFxuICAgICAgICAgIGFjdGl2ZVRva2VuczogMCxcbiAgICAgICAgICBsdG1Db3VudDogMCxcbiAgICAgICAgICBzdGF0aWNUaHJlYXQ6ICdub25lJyxcbiAgICAgICAgICB0dXRvcmlhbFN0ZXA6IDAsXG4gICAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgICAgfVxuICAgICAgKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGlmICghc2NlbmVSZWYpIHJldHVybjtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNjZW5lUmVmLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmVSZWY/LnBhdXNlR2FtZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmVSZWY/LnJlc3VtZUdhbWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSh3aXRoVHV0b3JpYWwgPSBmYWxzZSkge1xuICAgICAgc2NlbmVSZWY/LnN0YXJ0TmV3R2FtZSh3aXRoVHV0b3JpYWwpO1xuICAgIH0sXG4gICAgdHJpZ2dlclN0YXRpY0ZvclRlc3QoKSB7XG4gICAgICBzY2VuZVJlZj8udHJpZ2dlclN0YXRpY0ZvclRlc3QoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFNGWF9UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9sYWJfYmdtLm1wMycsXG4gIGdyYWI6ICdhc3NldHMvYXVkaW8vZ3JhYi53YXYnLFxuICBzbmFwOiAnYXNzZXRzL2F1ZGlvL3NuYXAud2F2JyxcbiAgZW5jb2RlOiAnYXNzZXRzL2F1ZGlvL2VuY29kZS53YXYnLFxuICByZXZpZXc6ICdhc3NldHMvYXVkaW8vcmV2aWV3LndhdicsXG4gIHN0YXRpY193YXJuOiAnYXNzZXRzL2F1ZGlvL3N0YXRpY193YXJuLndhdicsXG4gIHN0YXRpY19oaXQ6ICdhc3NldHMvYXVkaW8vc3RhdGljX2hpdC53YXYnLFxuICBzaGllbGRfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2hpZWxkX2NsZWFyLndhdicsXG4gIG92ZXJmbG93OiAnYXNzZXRzL2F1ZGlvL292ZXJmbG93LndhdicsXG4gIGJvb3N0OiAnYXNzZXRzL2F1ZGlvL2Jvb3N0LndhdicsXG4gIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjaHVua19lbmNvZGVfbGFiX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfVFJBQ0tTKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBrZXlvZiB0eXBlb2YgU0ZYX1RSQUNLUywgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmIChrZXkgPT09ICdiZ20nKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuLi9hdWRpby9zZngnO1xuaW1wb3J0IHsgQlJBSU5fQk9PU1RTLCBDT05DRVBUUywgZ2V0U3RhZ2VGb3JOdW1iZXIgfSBmcm9tICcuLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHtcbiAgQnJhaW5Cb29zdCxcbiAgQ2h1bmtCbHVlcHJpbnQsXG4gIENvbmNlcHRJZCxcbiAgR2FtZUhhbmRsZVN0YXRlLFxuICBHYW1lU2NyZWVuLFxuICBQbGF5ZXJNb2RpZmllcnMsXG4gIFNhdmVEYXRhLFxuICBTdGFnZURlZmluaXRpb24sXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IExhYk92ZXJsYXlzIH0gZnJvbSAnLi4vdWkvb3ZlcmxheXMnO1xuXG5pbnRlcmZhY2UgQmVsdFRva2VuIHtcbiAgaWQ6IG51bWJlcjtcbiAgdmFsdWU6IHN0cmluZztcbiAgY2h1bmtJZDogc3RyaW5nO1xuICBjb2xvcjogbnVtYmVyO1xuICBoZXhDb2xvcjogc3RyaW5nO1xuICBpc0Rpc3RyYWN0b3I6IGJvb2xlYW47XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBpbkJ1ZmZlcjogYm9vbGVhbjtcbiAgYnVmZmVySW5kZXg6IG51bWJlcjtcbiAgc2NyYW1ibGVkVGltZXI6IG51bWJlcjtcbiAgZHJhZ2dpbmc6IGJvb2xlYW47XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcG9kOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbn1cblxuaW50ZXJmYWNlIENodW5rQnJhY2tldCB7XG4gIGluZGV4OiBudW1iZXI7XG4gIGJsdWVwcmludDogQ2h1bmtCbHVlcHJpbnQ7XG4gIGZpbGxlZENvdW50OiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgcHVsc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEx0bUNhcmQge1xuICBpZDogbnVtYmVyO1xuICBsYWJlbDogc3RyaW5nO1xuICBzdG9yeTogc3RyaW5nO1xuICBjb2xvcjogbnVtYmVyO1xuICBoZXhDb2xvcjogc3RyaW5nO1xuICByZXRlbnRpb246IG51bWJlcjsgLy8gMC4uMTAwXG4gIGRlY2F5UmF0ZTogbnVtYmVyOyAvLyBwZXIgc2Vjb25kXG4gIHJldmlld0NvdW50OiBudW1iZXI7XG4gIGFnZTogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIGZsYXNoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbHlpbmdPcmIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgc3RhcnRYOiBudW1iZXI7XG4gIHN0YXJ0WTogbnVtYmVyO1xuICB0YXJnZXRYOiBudW1iZXI7XG4gIHRhcmdldFk6IG51bWJlcjtcbiAgdDogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBvbkFycml2ZT86ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBMYXlvdXRNZXRyaWNzIHtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIGlzUG9ydHJhaXQ6IGJvb2xlYW47XG4gIGh1ZEg6IG51bWJlcjtcbiAgbHRtVG9wOiBudW1iZXI7XG4gIGx0bUg6IG51bWJlcjtcbiAgYmVsdFk6IG51bWJlcjtcbiAgYmVsdEg6IG51bWJlcjtcbiAgYmVsdExlZnQ6IG51bWJlcjtcbiAgYmVsdFJpZ2h0OiBudW1iZXI7XG4gIGJ1ZmZlclg6IG51bWJlcjtcbiAgYnVmZmVyVzogbnVtYmVyO1xuICBicmFja2V0VG9wOiBudW1iZXI7XG4gIGJyYWNrZXRIOiBudW1iZXI7XG4gIHRva2VuUmFkaXVzOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGFiU2NlbmVJbml0RGF0YSB7XG4gIGF1ZGlvOiBMYWJBdWRpbztcbiAgb3ZlcmxheXM6IExhYk92ZXJsYXlzO1xuICBzYXZlOiBTYXZlRGF0YTtcbiAgb25TYXZlRGlydHk6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYXVkaW8hOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSBvdmVybGF5cyE6IExhYk92ZXJsYXlzO1xuICBwcml2YXRlIHNhdmUhOiBTYXZlRGF0YTtcbiAgcHJpdmF0ZSBvblNhdmVEaXJ0eSE6ICgpID0+IHZvaWQ7XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkQnlNb2RhbCA9IGZhbHNlO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgc3RhZ2VOdW1iZXIgPSAxO1xuICBwcml2YXRlIHN0YWdlRGVmOiBTdGFnZURlZmluaXRpb24gPSBnZXRTdGFnZUZvck51bWJlcigxKTtcbiAgcHJpdmF0ZSBjaHVua3NFbmNvZGVkSW5TdGFnZSA9IDA7XG4gIHByaXZhdGUgdG90YWxDaHVua3NUaGlzUnVuID0gMDtcbiAgcHJpdmF0ZSByZXZpZXdzQ29tcGxldGVkID0gMDtcbiAgcHJpdmF0ZSBjb21ibyA9IDA7XG4gIHByaXZhdGUgbW9kczogUGxheWVyTW9kaWZpZXJzID0gdGhpcy5jcmVhdGVEZWZhdWx0TW9kcygpO1xuXG4gIC8vIFR1dG9yaWFsIHN0YXRlOiAwID0gaW5hY3RpdmUsIDEgPSBncmFiIGZpcnN0IHRva2VuLCAyID0gY29tcGxldGUgZmlyc3QgY2h1bmssIDMgPSByZXZpZXcvdmF1bHQgaW50cm9cbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsVGltZXIgPSAwO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIC8vIEVudGl0aWVzXG4gIHByaXZhdGUgbmV4dEVudGl0eUlkID0gMTtcbiAgcHJpdmF0ZSB0b2tlbnM6IEJlbHRUb2tlbltdID0gW107XG4gIHByaXZhdGUgYnJhY2tldHM6IENodW5rQnJhY2tldFtdID0gW107XG4gIHByaXZhdGUgbHRtQ2FyZHM6IEx0bUNhcmRbXSA9IFtdO1xuICBwcml2YXRlIGZseWluZ09yYnM6IEZseWluZ09yYltdID0gW107XG4gIHByaXZhdGUgcGVuZGluZ0JsdWVwcmludHM6IENodW5rQmx1ZXByaW50W10gPSBbXTtcbiAgcHJpdmF0ZSBzcGF3blF1ZXVlOiB7IHZhbHVlOiBzdHJpbmc7IGNodW5rSWQ6IHN0cmluZzsgY29sb3I6IG51bWJlcjsgaGV4Q29sb3I6IHN0cmluZzsgaXNEaXN0cmFjdG9yOiBib29sZWFuIH1bXSA9IFtdO1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwO1xuXG4gIC8vIFN0YXRpYyBidXJzdCBzdGF0ZVxuICBwcml2YXRlIHN0YXRpY0Nvb2xkb3duID0gMTI7XG4gIHByaXZhdGUgc3RhdGljVGhyZWF0OiAnbm9uZScgfCAndG9wJyB8ICdib3R0b20nID0gJ25vbmUnO1xuICBwcml2YXRlIHN0YXRpY1dhcm5UaW1lciA9IDA7XG4gIHByaXZhdGUgc3RhdGljV2FybkR1cmF0aW9uID0gMy42O1xuICBwcml2YXRlIHN0YXRpY0ZsYXNoQWxwaGEgPSAwO1xuXG4gIC8vIEFtYmllbnQgLyB2aXN1YWwgdGltZXJzXG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuICBwcml2YXRlIGRyYWdUb2tlbjogQmVsdFRva2VuIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gTGF5b3V0ICYgRGlzcGxheSBPYmplY3RzXG4gIHByaXZhdGUgbGF5b3V0ITogTGF5b3V0TWV0cmljcztcbiAgcHJpdmF0ZSBmbG9vclRpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBiZWx0VGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGJnR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZmdHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBidWZmZXJHYXRlSW1nITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHNoaWVsZEltZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzaGllbGRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHNoaWVsZFpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcblxuICAvLyBIVUQgdGV4dCBvYmplY3RzIChjYW52YXMpXG4gIHByaXZhdGUgaHVkU3RhZ2VUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU2NvcmVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkTGl2ZXNUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkQ29udGV4dFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBidWZmZXJDb3VudFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsdG1FbXB0eVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBEeW5hbWljIHRleHQgcG9vbHMgZm9yIGJyYWNrZXRzICYgTFRNIGNhcmRzXG4gIHByaXZhdGUgYnJhY2tldFRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgbHRtVGV4dHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBsdG1ab25lczogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmVbXSA9IFtdO1xuXG4gIC8vIEtleWJvYXJkICYgcmVzaXplIGNsZWFudXBcbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIGtleVNwYWNlPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlRdWlja1NuYXA/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleU51bXM6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlbXSA9IFtdO1xuICBwcml2YXRlIGdhbWVwYWRQcmV2UHJlc3NlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGRhdGE/OiBMYWJTY2VuZUluaXREYXRhKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gICAgaWYgKGRhdGEpIHtcbiAgICAgIHRoaXMuYXVkaW8gPSBkYXRhLmF1ZGlvO1xuICAgICAgdGhpcy5vdmVybGF5cyA9IGRhdGEub3ZlcmxheXM7XG4gICAgICB0aGlzLnNhdmUgPSBkYXRhLnNhdmU7XG4gICAgICB0aGlzLm9uU2F2ZURpcnR5ID0gZGF0YS5vblNhdmVEaXJ0eTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZURlZmF1bHRNb2RzKCk6IFBsYXllck1vZGlmaWVycyB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGJ1ZmZlckNhcGFjaXR5OiA3LFxuICAgICAgZGVjYXlNdWx0aXBsaWVyOiAxLjAsXG4gICAgICBzdGF0aWNXYXJuaW5nQm9udXM6IDAsXG4gICAgICBhdXRvRmlsdGVyRGlzdHJhY3RvcnM6IGZhbHNlLFxuICAgICAgc2NvcmVNdWx0aXBsaWVyOiAxLjAsXG4gICAgICBjb252ZXlvclNsb3dGYWN0b3I6IDEuMCxcbiAgICB9O1xuICB9XG5cbiAgaW5pdChkYXRhPzogTGFiU2NlbmVJbml0RGF0YSk6IHZvaWQge1xuICAgIGlmIChkYXRhICYmIGRhdGEuYXVkaW8pIHtcbiAgICAgIHRoaXMuYXVkaW8gPSBkYXRhLmF1ZGlvO1xuICAgICAgdGhpcy5vdmVybGF5cyA9IGRhdGEub3ZlcmxheXM7XG4gICAgICB0aGlzLnNhdmUgPSBkYXRhLnNhdmU7XG4gICAgICB0aGlzLm9uU2F2ZURpcnR5ID0gZGF0YS5vblNhdmVEaXJ0eTtcbiAgICB9XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIEJvb2xlYW4od2luZG93Lm1hdGNoTWVkaWEgJiYgd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2xhYl9mbG9vcicpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9mbG9vcicsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2Zsb29yLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdjb252ZXlvcl90aWxlJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnY29udmV5b3JfdGlsZScsICdhc3NldHMvc3ByaXRlcy9jb252ZXlvcl90aWxlLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCd0b2tlbl9wb2QnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCd0b2tlbl9wb2QnLCAnYXNzZXRzL3Nwcml0ZXMvdG9rZW5fcG9kLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdidWZmZXJfZ2F0ZScpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2J1ZmZlcl9nYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL2J1ZmZlcl9nYXRlLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzaGllbGRfZW1pdHRlcicpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NoaWVsZF9lbWl0dGVyJywgJ2Fzc2V0cy9zcHJpdGVzL3NoaWVsZF9lbWl0dGVyLnBuZycpO1xuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc2V0UnVuU3RhdGUoKTtcbiAgICB0aGlzLmxheW91dCA9IHRoaXMuY29tcHV0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGxhYiBmbG9vciAoVGlsZVNwcml0ZSlcbiAgICB0aGlzLmZsb29yVGlsZSA9IHRoaXMuYWRkXG4gICAgICAudGlsZVNwcml0ZSgwLCAwLCB0aGlzLmxheW91dC53LCB0aGlzLmxheW91dC5oLCAnbGFiX2Zsb29yJylcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXREZXB0aCgwKVxuICAgICAgLnNldEFscGhhKDAuNzUpO1xuXG4gICAgLy8gMi4gVW5kZXJsYXkgZ3JhcGhpY3MgZm9yIEhVRCBwbGF0ZXMsIExUTSB2YXVsdCwgYnJhY2tldHMsIGJ1ZmZlciB0cmF5XG4gICAgdGhpcy5iZ0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIDMuIENvbnZleW9yIGJlbHQgVGlsZVNwcml0ZVxuICAgIHRoaXMuYmVsdFRpbGUgPSB0aGlzLmFkZFxuICAgICAgLnRpbGVTcHJpdGUoXG4gICAgICAgIHRoaXMubGF5b3V0LmJlbHRMZWZ0LFxuICAgICAgICB0aGlzLmxheW91dC5iZWx0WSxcbiAgICAgICAgTWF0aC5tYXgoMTIwLCB0aGlzLmxheW91dC5iZWx0UmlnaHQgLSB0aGlzLmxheW91dC5iZWx0TGVmdCksXG4gICAgICAgIHRoaXMubGF5b3V0LmJlbHRILFxuICAgICAgICAnY29udmV5b3JfdGlsZScsXG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg0KTtcblxuICAgIC8vIDQuIEJ1ZmZlciBpbnRha2UgZ2F0ZSBwcm9wIG9uIHJpZ2h0IHNpZGUgb2YgYmVsdFxuICAgIHRoaXMuYnVmZmVyR2F0ZUltZyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodGhpcy5sYXlvdXQuYnVmZmVyWCwgdGhpcy5sYXlvdXQuYmVsdFksICdidWZmZXJfZ2F0ZScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDgpO1xuXG4gICAgLy8gNS4gU3RhdGljIFNoaWVsZCBFbWl0dGVyIHByb3AgKyBpbnRlcmFjdGl2ZSB0YXAgem9uZVxuICAgIHRoaXMuc2hpZWxkSW1nID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLmxheW91dC53ICogMC41LCB0aGlzLmxheW91dC5iZWx0WSAtIHRoaXMubGF5b3V0LmJlbHRIICogMC43OCwgJ3NoaWVsZF9lbWl0dGVyJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTYpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICB0aGlzLnNoaWVsZExhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdUQVAgU0hJRUxEIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2IwMTAzOCcsXG4gICAgICAgIHBhZGRpbmc6IHsgbGVmdDogOCwgcmlnaHQ6IDgsIHRvcDogMywgYm90dG9tOiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNylcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMuc2hpZWxkWm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZSgwLCAwLCAxMjAsIDk2KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSlcbiAgICAgIC5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy5zaGllbGRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZEJ5TW9kYWwgJiYgdGhpcy5zdGF0aWNUaHJlYXQgIT09ICdub25lJykge1xuICAgICAgICB0aGlzLmFjdGl2YXRlU3RhdGljU2hpZWxkKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyA2LiBGb3JlZ3JvdW5kIGdyYXBoaWNzIChicmFja2V0cyBnbG93LCBFYmJpbmdoYXVzIGRlY2F5IGN1cnZlcywgc3RhdGljIHdhcm5pbmdzLCBmbHlpbmcgb3JicylcbiAgICB0aGlzLmZnR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE0KTtcblxuICAgIC8vIDcuIENhbnZhcyBIVUQgdGV4dHNcbiAgICB0aGlzLmh1ZFN0YWdlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU1RBR0UgMScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3I6ICcjMDBlNWZmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMCk7XG5cbiAgICB0aGlzLmh1ZFNjb3JlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0NPUkUgMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIwKTtcblxuICAgIHRoaXMuaHVkTGl2ZXNUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTVEFCSUxJVFkgMy8zJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyMyMmU1OGEnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgLnNldERlcHRoKDIwKTtcblxuICAgIHRoaXMuaHVkQ29udGV4dFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjOThiNGQ0JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIwKTtcblxuICAgIHRoaXMuYnVmZmVyQ291bnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdCVUZGRVIgMC83Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNmZmI4MDAnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjApO1xuXG4gICAgdGhpcy5sdG1FbXB0eVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0xPTkctVEVSTSBNRU1PUlkgVkFVTFQgXHUyMDE0IEVuY29kZSBjaHVua3MgYmVsb3cgdG8gc3RvcmUgJiByZXZpZXcgdGhlbSBoZXJlJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyM3ZmExYzcnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNSk7XG5cbiAgICAvLyA4LiBJbnB1dCBiaW5kaW5ncyAoZHJhZy9kcm9wICsga2V5Ym9hcmQpXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmRyYWdUb2tlbiAmJiB0aGlzLmRyYWdUb2tlbi5kcmFnZ2luZykge1xuICAgICAgICB0aGlzLmRyYWdUb2tlbi54ID0gcG9pbnRlci54O1xuICAgICAgICB0aGlzLmRyYWdUb2tlbi55ID0gcG9pbnRlci55O1xuICAgICAgICB0aGlzLmRyYWdUb2tlbi5jb250YWluZXIuc2V0UG9zaXRpb24ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnVG9rZW4pIHtcbiAgICAgICAgdGhpcy5oYW5kbGVUb2tlblJlbGVhc2UodGhpcy5kcmFnVG9rZW4sIHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgICAgdGhpcy5kcmFnVG9rZW4gPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMua2V5U3BhY2UgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpO1xuICAgICAgdGhpcy5rZXlRdWlja1NuYXAgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRSk7XG4gICAgICB0aGlzLmtleU51bXMgPSBbXG4gICAgICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5PTkUpLFxuICAgICAgICB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVFdPKSxcbiAgICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlRIUkVFKSxcbiAgICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkZPVVIpLFxuICAgICAgXTtcbiAgICB9XG5cbiAgICAvLyA5LiBSZXNpemUgaGFuZGxlciAod2l0aCBjbGVhbiB1bnN1YnNjcmliZSBvbiBzaHV0ZG93bilcbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuYXBwbHlMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFNwYXduIGRlY29yYXRpdmUgYW1iaWVudCB0b2tlbnMgb24gdGhlIGxpdmUgdGl0bGUgYmFja2dyb3VuZFxuICAgIHRoaXMuYXBwbHlMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc2V0dXBUaXRsZURlbW8oKTtcbiAgICB0aGlzLm92ZXJsYXlzLnNldFJlYWR5KHRydWUpO1xuICAgIHRoaXMub3ZlcmxheXMuc2hvd1RpdGxlKHRoaXMuc2F2ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0UnVuU3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFsbFRva2VucygpO1xuICAgIHRoaXMuYnJhY2tldHMgPSBbXTtcbiAgICB0aGlzLmx0bUNhcmRzID0gW107XG4gICAgdGhpcy5mbHlpbmdPcmJzID0gW107XG4gICAgdGhpcy5wZW5kaW5nQmx1ZXByaW50cyA9IFtdO1xuICAgIHRoaXMuc3Bhd25RdWV1ZSA9IFtdO1xuICAgIHRoaXMuY2xlYXJEeW5hbWljTGFiZWxzKCk7XG4gICAgdGhpcy5kcmFnVG9rZW4gPSBudWxsO1xuXG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5zdGFnZU51bWJlciA9IDE7XG4gICAgdGhpcy5jaHVua3NFbmNvZGVkSW5TdGFnZSA9IDA7XG4gICAgdGhpcy50b3RhbENodW5rc1RoaXNSdW4gPSAwO1xuICAgIHRoaXMucmV2aWV3c0NvbXBsZXRlZCA9IDA7XG4gICAgdGhpcy5jb21ibyA9IDA7XG4gICAgdGhpcy5tb2RzID0gdGhpcy5jcmVhdGVEZWZhdWx0TW9kcygpO1xuICAgIHRoaXMuc3RhdGljVGhyZWF0ID0gJ25vbmUnO1xuICAgIHRoaXMuc3RhdGljV2FyblRpbWVyID0gMDtcbiAgICB0aGlzLnN0YXRpY0ZsYXNoQWxwaGEgPSAwO1xuICAgIHRoaXMucGF1c2VkQnlNb2RhbCA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsVGltZXIgPSAwO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFsbFRva2VucygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHRvayBvZiB0aGlzLnRva2Vucykge1xuICAgICAgdG9rLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMudG9rZW5zID0gW107XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRHluYW1pY0xhYmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy5icmFja2V0VGV4dHMpIHQuZGVzdHJveSgpO1xuICAgIHRoaXMuYnJhY2tldFRleHRzID0gW107XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMubHRtVGV4dHMpIHQuZGVzdHJveSgpO1xuICAgIHRoaXMubHRtVGV4dHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHogb2YgdGhpcy5sdG1ab25lcykgei5kZXN0cm95KCk7XG4gICAgdGhpcy5sdG1ab25lcyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFRpdGxlRGVtbygpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zdGFnZURlZiA9IGdldFN0YWdlRm9yTnVtYmVyKDEpO1xuICAgIHRoaXMuc2V0dXBTdGFnZUJyYWNrZXRzKHRoaXMuc3RhZ2VEZWYpO1xuICAgIC8vIFNwYXduIDMgcHJldmlldyB0b2tlbnMgZHJpZnRpbmcgYWNyb3NzIHRoZSBjb252ZXlvciBiZWhpbmQgdGhlIHRpdGxlIG92ZXJsYXlcbiAgICBjb25zdCBwcmV2aWV3VmFscyA9IFsnMScsICc5JywgJzYnLCAnOSddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJldmlld1ZhbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMuc3Bhd25Ub2tlbkVudGl0eSh7XG4gICAgICAgIHZhbHVlOiBwcmV2aWV3VmFsc1tpXSxcbiAgICAgICAgY2h1bmtJZDogJ2RlbW8nLFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAweDAwZTVmZiA6IDB4ZmZiODAwLFxuICAgICAgICBoZXhDb2xvcjogaSAlIDIgPT09IDAgPyAnIzAwZTVmZicgOiAnI2ZmYjgwMCcsXG4gICAgICAgIGlzRGlzdHJhY3RvcjogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIGNvbnN0IGxhc3QgPSB0aGlzLnRva2Vuc1t0aGlzLnRva2Vucy5sZW5ndGggLSAxXTtcbiAgICAgIGxhc3QueCA9IHRoaXMubGF5b3V0LmJlbHRMZWZ0ICsgOTAgKyBpICogMTEwO1xuICAgICAgbGFzdC5jb250YWluZXIuc2V0UG9zaXRpb24obGFzdC54LCBsYXN0LnkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoZm9yY2VUdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICB0aGlzLnJlc2V0UnVuU3RhdGUoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLm92ZXJsYXlzLmhpZGVBbGxNb2RhbHMoKTtcblxuICAgIGNvbnN0IHJ1blR1dG9yaWFsID0gZm9yY2VUdXRvcmlhbCB8fCAhdGhpcy5zYXZlLnR1dG9yaWFsQ29tcGxldGVkO1xuICAgIHRoaXMuc3RhcnRTdGFnZSgxLCBydW5UdXRvcmlhbCk7XG4gIH1cblxuICBwdWJsaWMgcmV0dXJuVG9UaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc2V0UnVuU3RhdGUoKTtcbiAgICB0aGlzLnNldHVwVGl0bGVEZW1vKCk7XG4gICAgdGhpcy5vdmVybGF5cy5zaG93VGl0bGUodGhpcy5zYXZlKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWRCeU1vZGFsID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLnNhdmUudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgIHRoaXMub25TYXZlRGlydHkoKTtcbiAgICB0aGlzLm92ZXJsYXlzLmhpZGVUdXRvcmlhbEJhbm5lcigpO1xuICB9XG5cbiAgcHVibGljIGFwcGx5QnJhaW5Cb29zdChib29zdDogQnJhaW5Cb29zdCk6IHZvaWQge1xuICAgIGJvb3N0LmFwcGx5KHRoaXMubW9kcyk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdib29zdCcpO1xuICAgIHRoaXMucGF1c2VkQnlNb2RhbCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhZ2VOdW1iZXIgKz0gMTtcbiAgICB0aGlzLnN0YXJ0U3RhZ2UodGhpcy5zdGFnZU51bWJlciwgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTdGF0aWNGb3JUZXN0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuc3RhdGljVGhyZWF0ID09PSAnbm9uZScpIHtcbiAgICAgIHRoaXMuc3RhcnRTdGF0aWNXYXJuaW5nKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBhdXNlR2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZEJ5TW9kYWwgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIHJlc3VtZUdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWRCeU1vZGFsID0gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0U3RhZ2Uoc3RhZ2VOdW06IG51bWJlciwgcnVuVHV0b3JpYWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YWdlTnVtYmVyID0gc3RhZ2VOdW07XG4gICAgdGhpcy5zdGFnZURlZiA9IGdldFN0YWdlRm9yTnVtYmVyKHN0YWdlTnVtKTtcbiAgICB0aGlzLmNodW5rc0VuY29kZWRJblN0YWdlID0gMDtcbiAgICB0aGlzLmNsZWFyQWxsVG9rZW5zKCk7XG4gICAgdGhpcy5zdGF0aWNUaHJlYXQgPSAnbm9uZSc7XG4gICAgdGhpcy5zdGF0aWNXYXJuVGltZXIgPSAwO1xuICAgIHRoaXMuc3RhdGljQ29vbGRvd24gPSB0aGlzLnN0YWdlRGVmLnN0YXRpY0ludGVydmFsICogMC42NTtcblxuICAgIHRoaXMuc2V0dXBTdGFnZUJyYWNrZXRzKHRoaXMuc3RhZ2VEZWYpO1xuICAgIHRoaXMuYnVpbGRTcGF3blF1ZXVlRm9yQWN0aXZlQnJhY2tldHMoKTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjI1O1xuXG4gICAgaWYgKHJ1blR1dG9yaWFsICYmIHN0YWdlTnVtID09PSAxKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICB0aGlzLnR1dG9yaWFsVGltZXIgPSAwO1xuICAgICAgY29uc3QgYWN0aW9uVmVyYiA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RhcCBvciBkcmFnJyA6ICdDbGljayBvciBkcmFnJztcbiAgICAgIHRoaXMub3ZlcmxheXMuc2hvd1R1dG9yaWFsQmFubmVyKFxuICAgICAgICAxLFxuICAgICAgICAzLFxuICAgICAgICBgJHthY3Rpb25WZXJifSB0aGUgZ2xvd2luZyAnJHt0aGlzLmJyYWNrZXRzWzBdLmJsdWVwcmludC50b2tlbnNbMF19JyB0b2tlbiBpbnRvIHRoZSBtYXRjaGluZyBDaHVua2luZyBCcmFja2V0IWAsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgICB0aGlzLm92ZXJsYXlzLmhpZGVUdXRvcmlhbEJhbm5lcigpO1xuICAgICAgaWYgKHN0YWdlTnVtID09PSAyKSB7XG4gICAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnc3RhdGljX2J1cnN0cycpO1xuICAgICAgfSBlbHNlIGlmIChzdGFnZU51bSA9PT0gNCkge1xuICAgICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2F0dGVudGlvbl9maWx0ZXInKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNIdWRUZXh0cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFN0YWdlQnJhY2tldHMoc3RhZ2U6IFN0YWdlRGVmaW5pdGlvbik6IHZvaWQge1xuICAgIHRoaXMucGVuZGluZ0JsdWVwcmludHMgPSBzdGFnZS5jaHVua3MubWFwKChjKSA9PiAoeyAuLi5jLCB0b2tlbnM6IFsuLi5jLnRva2Vuc10gfSkpO1xuICAgIHRoaXMuYnJhY2tldHMgPSBbXTtcblxuICAgIGNvbnN0IGFjdGl2ZUNvdW50ID0gTWF0aC5taW4oMiwgdGhpcy5wZW5kaW5nQmx1ZXByaW50cy5sZW5ndGgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYWN0aXZlQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYnAgPSB0aGlzLnBlbmRpbmdCbHVlcHJpbnRzLnNoaWZ0KCkhO1xuICAgICAgdGhpcy5icmFja2V0cy5wdXNoKHtcbiAgICAgICAgaW5kZXg6IGksXG4gICAgICAgIGJsdWVwcmludDogYnAsXG4gICAgICAgIGZpbGxlZENvdW50OiAwLFxuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICB3aWR0aDogMjQwLFxuICAgICAgICBoZWlnaHQ6IDkyLFxuICAgICAgICBwdWxzZTogMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLmxheW91dEJyYWNrZXRzKCk7XG4gICAgdGhpcy5yZWJ1aWxkQnJhY2tldExhYmVscygpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNwYXduUXVldWVGb3JBY3RpdmVCcmFja2V0cygpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXduUXVldWUgPSBbXTtcbiAgICAvLyBJbnRlcmxlYXZlIHRva2VucyBuZWVkZWQgYnkgYWN0aXZlIGJyYWNrZXRzIHNvIHBsYXllcnMgYWx3YXlzIGhhdmUgdXNlZnVsIHRva2VucyBhcnJpdmluZ1xuICAgIGNvbnN0IG1heExlbiA9IE1hdGgubWF4KC4uLnRoaXMuYnJhY2tldHMubWFwKChiKSA9PiBiLmJsdWVwcmludC50b2tlbnMubGVuZ3RoKSwgMCk7XG4gICAgZm9yIChsZXQgcG9zID0gMDsgcG9zIDwgbWF4TGVuOyBwb3MrKykge1xuICAgICAgZm9yIChjb25zdCBiciBvZiB0aGlzLmJyYWNrZXRzKSB7XG4gICAgICAgIGlmIChwb3MgPj0gYnIuZmlsbGVkQ291bnQgJiYgcG9zIDwgYnIuYmx1ZXByaW50LnRva2Vucy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLnNwYXduUXVldWUucHVzaCh7XG4gICAgICAgICAgICB2YWx1ZTogYnIuYmx1ZXByaW50LnRva2Vuc1twb3NdLFxuICAgICAgICAgICAgY2h1bmtJZDogYnIuYmx1ZXByaW50LmlkLFxuICAgICAgICAgICAgY29sb3I6IGJyLmJsdWVwcmludC5jb2xvcixcbiAgICAgICAgICAgIGhleENvbG9yOiBici5ibHVlcHJpbnQuaGV4Q29sb3IsXG4gICAgICAgICAgICBpc0Rpc3RyYWN0b3I6IGZhbHNlLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtYXliZVNob3dDb25jZXB0KGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhpZCkpIHJldHVybjtcbiAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2goaWQpO1xuICAgIHRoaXMub25TYXZlRGlydHkoKTtcbiAgICB0aGlzLnBhdXNlZEJ5TW9kYWwgPSB0cnVlO1xuICAgIHRoaXMub3ZlcmxheXMuc2hvd0NvbmNlcHQoQ09OQ0VQVFNbaWRdKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IExheW91dE1ldHJpY3Mge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAqIDEuMDU7XG4gICAgY29uc3QgaHVkSCA9IGlzUG9ydHJhaXQgPyA1OCA6IDUwO1xuICAgIGNvbnN0IGx0bVRvcCA9IGh1ZEggKyA4O1xuICAgIGNvbnN0IGx0bUggPSBNYXRoLm1heCg4OCwgTWF0aC5taW4oMTMyLCBoICogKGlzUG9ydHJhaXQgPyAwLjE5IDogMC4yMSkpKTtcbiAgICBjb25zdCBiZWx0SCA9IE1hdGgubWF4KDY2LCBNYXRoLm1pbigxMDQsIGggKiAoaXNQb3J0cmFpdCA/IDAuMTMgOiAwLjE3KSkpO1xuICAgIGNvbnN0IGJlbHRZID0gbHRtVG9wICsgbHRtSCArIChpc1BvcnRyYWl0ID8gNTIgOiA0NCkgKyBiZWx0SCAqIDAuNTtcbiAgICBjb25zdCBidWZmZXJXID0gaXNQb3J0cmFpdCA/IE1hdGgubWF4KDc2LCB3ICogMC4yMSkgOiBNYXRoLm1heCgxMDYsIHcgKiAwLjE0KTtcbiAgICBjb25zdCBiZWx0TGVmdCA9IDE0O1xuICAgIGNvbnN0IGJlbHRSaWdodCA9IHcgLSBidWZmZXJXIC0gMTQ7XG4gICAgY29uc3QgYnVmZmVyWCA9IHcgLSBidWZmZXJXICogMC41IC0gODtcbiAgICBjb25zdCBicmFja2V0VG9wID0gYmVsdFkgKyBiZWx0SCAqIDAuNSArIChpc1BvcnRyYWl0ID8gMzAgOiAyNik7XG4gICAgY29uc3QgYnJhY2tldEggPSBNYXRoLm1heCg4MiwgTWF0aC5taW4oMTM4LCBoIC0gYnJhY2tldFRvcCAtIDE2KSk7XG4gICAgY29uc3QgdG9rZW5SYWRpdXMgPSBNYXRoLm1heCgyMSwgTWF0aC5taW4oMzEsIGJlbHRIICogMC4zMikpO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHcsXG4gICAgICBoLFxuICAgICAgaXNQb3J0cmFpdCxcbiAgICAgIGh1ZEgsXG4gICAgICBsdG1Ub3AsXG4gICAgICBsdG1ILFxuICAgICAgYmVsdFksXG4gICAgICBiZWx0SCxcbiAgICAgIGJlbHRMZWZ0LFxuICAgICAgYmVsdFJpZ2h0LFxuICAgICAgYnVmZmVyWCxcbiAgICAgIGJ1ZmZlclcsXG4gICAgICBicmFja2V0VG9wLFxuICAgICAgYnJhY2tldEgsXG4gICAgICB0b2tlblJhZGl1cyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5mbG9vclRpbGUpIHJldHVybjtcbiAgICB0aGlzLmxheW91dCA9IHRoaXMuY29tcHV0ZUxheW91dCh3LCBoKTtcbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG5cbiAgICB0aGlzLmZsb29yVGlsZS5zZXRTaXplKEwudywgTC5oKTtcbiAgICBjb25zdCBiZWx0VyA9IE1hdGgubWF4KDEyMCwgTC5iZWx0UmlnaHQgLSBMLmJlbHRMZWZ0KTtcbiAgICB0aGlzLmJlbHRUaWxlLnNldFBvc2l0aW9uKEwuYmVsdExlZnQsIEwuYmVsdFkpO1xuICAgIHRoaXMuYmVsdFRpbGUuc2V0U2l6ZShiZWx0VywgTC5iZWx0SCk7XG4gICAgdGhpcy5iZWx0VGlsZS5zZXRUaWxlU2NhbGUoTC5iZWx0SCAvIDUxMiwgTC5iZWx0SCAvIDUxMik7XG5cbiAgICBjb25zdCBnYXRlU2NhbGUgPSBNYXRoLm1pbigoTC5idWZmZXJXICogMC44NikgLyAyNTYsIChMLmJlbHRIICogMS4xNSkgLyAyNTYpO1xuICAgIHRoaXMuYnVmZmVyR2F0ZUltZy5zZXRQb3NpdGlvbihMLmJ1ZmZlclgsIEwuYmVsdFkpLnNldFNjYWxlKGdhdGVTY2FsZSk7XG5cbiAgICBjb25zdCBzaGllbGRTY2FsZSA9IE1hdGgubWF4KDAuMjQsIE1hdGgubWluKDAuMzYsIEwuYmVsdEggLyAyNjApKTtcbiAgICB0aGlzLnNoaWVsZEltZy5zZXRTY2FsZShzaGllbGRTY2FsZSk7XG5cbiAgICAvLyBIVUQgcG9zaXRpb25zIChrZWVwIHRvcC1yaWdodCBjbGVhciBmb3IgYXVkaW8gYnV0dG9uLCB0b3AtbGVmdCBjbGVhciBvbiBuYXJyb3cgcGhvbmVzKVxuICAgIGNvbnN0IGxlZnRQYWQgPSBMLncgPCA1NDAgPyAxNiA6IDIwO1xuICAgIGNvbnN0IHJpZ2h0UGFkID0gMTA0OyAvLyBjbGVhcmFuY2UgZm9yIFNGWCBidXR0b25cbiAgICB0aGlzLmh1ZFN0YWdlVGV4dC5zZXRQb3NpdGlvbihsZWZ0UGFkLCBMLmh1ZEggKiAwLjM2KTtcbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRQb3NpdGlvbihMLncgKiAwLjUgLSAxNiwgTC5odWRIICogMC4zNik7XG4gICAgdGhpcy5odWRMaXZlc1RleHQuc2V0UG9zaXRpb24oTC53IC0gcmlnaHRQYWQsIEwuaHVkSCAqIDAuMzYpO1xuICAgIHRoaXMuaHVkQ29udGV4dFRleHQuc2V0UG9zaXRpb24oTC53ICogMC41LCBMLmh1ZEggKiAwLjc4KTtcbiAgICB0aGlzLmh1ZENvbnRleHRUZXh0LnNldFdvcmRXcmFwV2lkdGgoTC53IC0gMzIpO1xuXG4gICAgdGhpcy5idWZmZXJDb3VudFRleHQuc2V0UG9zaXRpb24oTC5idWZmZXJYLCBMLmJlbHRZIC0gTC5iZWx0SCAqIDAuNSAtIDE0KTtcbiAgICB0aGlzLmx0bUVtcHR5VGV4dC5zZXRQb3NpdGlvbihMLncgKiAwLjUsIEwubHRtVG9wICsgTC5sdG1IICogMC41KTtcbiAgICB0aGlzLmx0bUVtcHR5VGV4dC5zZXRXb3JkV3JhcFdpZHRoKEwudyAtIDQwKTtcblxuICAgIC8vIFJlcG9zaXRpb24gZXhpc3RpbmcgdG9rZW5zIG9uIGJlbHQvYnVmZmVyXG4gICAgZm9yIChjb25zdCB0b2sgb2YgdGhpcy50b2tlbnMpIHtcbiAgICAgIGlmICghdG9rLmRyYWdnaW5nICYmICF0b2suaW5CdWZmZXIpIHtcbiAgICAgICAgdG9rLnkgPSBMLmJlbHRZO1xuICAgICAgICB0b2suY29udGFpbmVyLnNldFBvc2l0aW9uKHRvay54LCB0b2sueSk7XG4gICAgICB9XG4gICAgICBjb25zdCBwb2RTY2FsZSA9IChMLnRva2VuUmFkaXVzICogMi4xNSkgLyAyNTY7XG4gICAgICB0b2sucG9kLnNldFNjYWxlKHBvZFNjYWxlKTtcbiAgICB9XG4gICAgdGhpcy5yZXBvc2l0aW9uQnVmZmVyZWRUb2tlbnMoKTtcbiAgICB0aGlzLmxheW91dEJyYWNrZXRzKCk7XG4gICAgdGhpcy5yZWJ1aWxkQnJhY2tldExhYmVscygpO1xuICAgIHRoaXMubGF5b3V0THRtQ2FyZHMoKTtcbiAgICB0aGlzLnJlYnVpbGRMdG1JbnRlcmFjdGl2ZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0QnJhY2tldHMoKTogdm9pZCB7XG4gICAgY29uc3QgTCA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5icmFja2V0cy5sZW5ndGg7XG4gICAgaWYgKGNvdW50ID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBnYXAgPSBMLmlzUG9ydHJhaXQgPyAxMCA6IDE4O1xuICAgIGNvbnN0IHNpZGVQYWQgPSBMLmlzUG9ydHJhaXQgPyAxMiA6IE1hdGgubWF4KDI0LCBMLncgKiAwLjA2KTtcbiAgICBjb25zdCB0b3RhbFcgPSBMLncgLSBzaWRlUGFkICogMiAtIGdhcCAqIChjb3VudCAtIDEpO1xuICAgIGNvbnN0IGJ3ID0gTWF0aC5taW4oMzgwLCB0b3RhbFcgLyBjb3VudCk7XG4gICAgY29uc3Qgc3RhcnRYID0gKEwudyAtIChidyAqIGNvdW50ICsgZ2FwICogKGNvdW50IC0gMSkpKSAqIDAuNTtcbiAgICBjb25zdCBiaCA9IE1hdGgubWluKDExNiwgTC5icmFja2V0SCAtIDgpO1xuICAgIGNvbnN0IGJ5ID0gTC5icmFja2V0VG9wICsgYmggKiAwLjU7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIHRoaXMuYnJhY2tldHNbaV0ueCA9IHN0YXJ0WCArIGkgKiAoYncgKyBnYXApICsgYncgKiAwLjU7XG4gICAgICB0aGlzLmJyYWNrZXRzW2ldLnkgPSBieTtcbiAgICAgIHRoaXMuYnJhY2tldHNbaV0ud2lkdGggPSBidztcbiAgICAgIHRoaXMuYnJhY2tldHNbaV0uaGVpZ2h0ID0gYmg7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkQnJhY2tldExhYmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy5icmFja2V0VGV4dHMpIHQuZGVzdHJveSgpO1xuICAgIHRoaXMuYnJhY2tldFRleHRzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGJyIG9mIHRoaXMuYnJhY2tldHMpIHtcbiAgICAgIGNvbnN0IHRpdGxlID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoYnIueCwgYnIueSAtIGJyLmhlaWdodCAqIDAuMzQsIGJyLmJsdWVwcmludC5zdG9yeSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IHRoaXMubGF5b3V0LmlzUG9ydHJhaXQgPyAnMTJweCcgOiAnMTRweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IGJyLmJsdWVwcmludC5oZXhDb2xvcixcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE2KTtcbiAgICAgIHRoaXMuYnJhY2tldFRleHRzLnB1c2godGl0bGUpO1xuXG4gICAgICBjb25zdCBuID0gYnIuYmx1ZXByaW50LnRva2Vucy5sZW5ndGg7XG4gICAgICBjb25zdCBzbG90R2FwID0gODtcbiAgICAgIGNvbnN0IHNsb3RXID0gTWF0aC5taW4oNDQsIChici53aWR0aCAtIDI4IC0gc2xvdEdhcCAqIChuIC0gMSkpIC8gbik7XG4gICAgICBjb25zdCB0b3RhbFNsb3RzVyA9IG4gKiBzbG90VyArIChuIC0gMSkgKiBzbG90R2FwO1xuICAgICAgY29uc3Qgc3RhcnRYID0gYnIueCAtIHRvdGFsU2xvdHNXICogMC41ICsgc2xvdFcgKiAwLjU7XG4gICAgICBjb25zdCBzbG90WSA9IGJyLnkgKyBici5oZWlnaHQgKiAwLjE0O1xuXG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8IG47IHMrKykge1xuICAgICAgICBjb25zdCBmaWxsZWQgPSBzIDwgYnIuZmlsbGVkQ291bnQ7XG4gICAgICAgIGNvbnN0IGlzTmV4dCA9IHMgPT09IGJyLmZpbGxlZENvdW50O1xuICAgICAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KHN0YXJ0WCArIHMgKiAoc2xvdFcgKyBzbG90R2FwKSwgc2xvdFksIGJyLmJsdWVwcmludC50b2tlbnNbc10sIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZTogdGhpcy5sYXlvdXQuaXNQb3J0cmFpdCA/ICcxNnB4JyA6ICcyMHB4JyxcbiAgICAgICAgICAgIGNvbG9yOiBmaWxsZWQgPyAnI2ZmZmZmZicgOiBpc05leHQgPyBici5ibHVlcHJpbnQuaGV4Q29sb3IgOiAnIzRhNjI4NScsXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgxNik7XG4gICAgICAgIHRoaXMuYnJhY2tldFRleHRzLnB1c2godHh0KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dEx0bUNhcmRzKCk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBtYXhTbG90cyA9IE1hdGgubWF4KDQsIHRoaXMubHRtQ2FyZHMubGVuZ3RoKTtcbiAgICBjb25zdCBnYXAgPSBMLmlzUG9ydHJhaXQgPyA4IDogMTQ7XG4gICAgY29uc3QgcGFkWCA9IEwuaXNQb3J0cmFpdCA/IDEyIDogMjQ7XG4gICAgY29uc3QgY3cgPSBNYXRoLm1pbigyNDAsIChMLncgLSBwYWRYICogMiAtIGdhcCAqIChtYXhTbG90cyAtIDEpKSAvIG1heFNsb3RzKTtcbiAgICBjb25zdCB0b3RhbFcgPSB0aGlzLmx0bUNhcmRzLmxlbmd0aCAqIGN3ICsgTWF0aC5tYXgoMCwgdGhpcy5sdG1DYXJkcy5sZW5ndGggLSAxKSAqIGdhcDtcbiAgICBjb25zdCBzdGFydFggPSAoTC53IC0gdG90YWxXKSAqIDAuNTtcbiAgICBjb25zdCBjaCA9IEwubHRtSCAtIDEyO1xuICAgIGNvbnN0IGN5ID0gTC5sdG1Ub3AgKyBMLmx0bUggKiAwLjU7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubHRtQ2FyZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmx0bUNhcmRzW2ldO1xuICAgICAgYy53aWR0aCA9IGN3O1xuICAgICAgYy5oZWlnaHQgPSBjaDtcbiAgICAgIGMueCA9IHN0YXJ0WCArIGkgKiAoY3cgKyBnYXApICsgY3cgKiAwLjU7XG4gICAgICBjLnkgPSBjeTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRMdG1JbnRlcmFjdGl2ZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMubHRtVGV4dHMpIHQuZGVzdHJveSgpO1xuICAgIHRoaXMubHRtVGV4dHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHogb2YgdGhpcy5sdG1ab25lcykgei5kZXN0cm95KCk7XG4gICAgdGhpcy5sdG1ab25lcyA9IFtdO1xuXG4gICAgdGhpcy5sdG1FbXB0eVRleHQuc2V0VmlzaWJsZSh0aGlzLmx0bUNhcmRzLmxlbmd0aCA9PT0gMCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubHRtQ2FyZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLmx0bUNhcmRzW2ldO1xuICAgICAgY29uc3QgaGVhZGVyID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoY2FyZC54IC0gY2FyZC53aWR0aCAqIDAuNDIsIGNhcmQueSAtIGNhcmQuaGVpZ2h0ICogMC4zNCwgY2FyZC5sYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6IHRoaXMubGF5b3V0LmlzUG9ydHJhaXQgPyAnMTRweCcgOiAnMTZweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxNik7XG5cbiAgICAgIGNvbnN0IHBjdCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KGNhcmQueCArIGNhcmQud2lkdGggKiAwLjQyLCBjYXJkLnkgLSBjYXJkLmhlaWdodCAqIDAuMzQsIGAke01hdGgucm91bmQoY2FyZC5yZXRlbnRpb24pfSVgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogdGhpcy5sYXlvdXQuaXNQb3J0cmFpdCA/ICcxMnB4JyA6ICcxM3B4JyxcbiAgICAgICAgICBjb2xvcjogY2FyZC5yZXRlbnRpb24gPCA2NSA/ICcjZmZiODAwJyA6ICcjMjJlNThhJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigxLCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxNik7XG5cbiAgICAgIGNvbnN0IHN0YXR1cyA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KFxuICAgICAgICAgIGNhcmQueCxcbiAgICAgICAgICBjYXJkLnkgKyBjYXJkLmhlaWdodCAqIDAuMzQsXG4gICAgICAgICAgY2FyZC5yZXRlbnRpb24gPCA2NSA/ICdUQVAgVE8gUkVWSUVXIScgOiBgUkVWSUVXUzogJHtjYXJkLnJldmlld0NvdW50fWAsXG4gICAgICAgICAge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICAgIGNvbG9yOiBjYXJkLnJldGVudGlvbiA8IDY1ID8gJyNmZjVmZDInIDogJyM4Y2IzZDknLFxuICAgICAgICAgIH0sXG4gICAgICAgIClcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE2KTtcblxuICAgICAgdGhpcy5sdG1UZXh0cy5wdXNoKGhlYWRlciwgcGN0LCBzdGF0dXMpO1xuXG4gICAgICBjb25zdCB6b25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoY2FyZC54LCBjYXJkLnksIE1hdGgubWF4KDQ4LCBjYXJkLndpZHRoKSwgTWF0aC5tYXgoNDgsIGNhcmQuaGVpZ2h0KSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KVxuICAgICAgICAuc2V0RGVwdGgoMTkpO1xuICAgICAgY29uc3QgY2FyZElkID0gY2FyZC5pZDtcbiAgICAgIHpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWRCeU1vZGFsKSB7XG4gICAgICAgICAgdGhpcy5yZXZpZXdMdG1DYXJkKGNhcmRJZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy5sdG1ab25lcy5wdXNoKHpvbmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Ub2tlbkVudGl0eShzcGVjOiB7XG4gICAgdmFsdWU6IHN0cmluZztcbiAgICBjaHVua0lkOiBzdHJpbmc7XG4gICAgY29sb3I6IG51bWJlcjtcbiAgICBoZXhDb2xvcjogc3RyaW5nO1xuICAgIGlzRGlzdHJhY3RvcjogYm9vbGVhbjtcbiAgfSk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCB4ID0gTC5iZWx0TGVmdCArIEwudG9rZW5SYWRpdXMgKyA0O1xuICAgIGNvbnN0IHkgPSBMLmJlbHRZO1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHgsIHkpLnNldERlcHRoKDEwKTtcbiAgICBjb25zdCBwb2QgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndG9rZW5fcG9kJykuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICBjb25zdCBwb2RTY2FsZSA9IChMLnRva2VuUmFkaXVzICogMi4xNSkgLyAyNTY7XG4gICAgcG9kLnNldFNjYWxlKHBvZFNjYWxlKTtcbiAgICBwb2Quc2V0VGludChzcGVjLmlzRGlzdHJhY3RvciA/IDB4ZmYzMzU1IDogc3BlYy5jb2xvcik7XG5cbiAgICBjb25zdCByaW5nID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUoMCwgMCwgTC50b2tlblJhZGl1cyArIDQpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMiwgc3BlYy5pc0Rpc3RyYWN0b3IgPyAweGZmMzM1NSA6IHNwZWMuY29sb3IsIDAuNjUpXG4gICAgICAuc2V0RmlsbFN0eWxlKDB4MDAwMDAwLCAwKTtcblxuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIHNwZWMudmFsdWUsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6IHNwZWMudmFsdWUubGVuZ3RoID4gMSA/ICcxNXB4JyA6ICcyMnB4JyxcbiAgICAgICAgY29sb3I6IHNwZWMuaXNEaXN0cmFjdG9yID8gJyNmZjhmYTMnIDogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29udGFpbmVyLmFkZChbcmluZywgcG9kLCBsYWJlbF0pO1xuICAgIGNvbnN0IGhpdFNpemUgPSBNYXRoLm1heCg1NCwgTC50b2tlblJhZGl1cyAqIDIuMyk7XG4gICAgY29udGFpbmVyLnNldFNpemUoaGl0U2l6ZSwgaGl0U2l6ZSk7XG4gICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIGNvbnN0IHRva2VuOiBCZWx0VG9rZW4gPSB7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHZhbHVlOiBzcGVjLnZhbHVlLFxuICAgICAgY2h1bmtJZDogc3BlYy5jaHVua0lkLFxuICAgICAgY29sb3I6IHNwZWMuY29sb3IsXG4gICAgICBoZXhDb2xvcjogc3BlYy5oZXhDb2xvcixcbiAgICAgIGlzRGlzdHJhY3Rvcjogc3BlYy5pc0Rpc3RyYWN0b3IsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIGluQnVmZmVyOiBmYWxzZSxcbiAgICAgIGJ1ZmZlckluZGV4OiAtMSxcbiAgICAgIHNjcmFtYmxlZFRpbWVyOiAwLFxuICAgICAgZHJhZ2dpbmc6IGZhbHNlLFxuICAgICAgY29udGFpbmVyLFxuICAgICAgcG9kLFxuICAgICAgbGFiZWwsXG4gICAgICByaW5nLFxuICAgIH07XG5cbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWRCeU1vZGFsKSByZXR1cm47XG4gICAgICBpZiAodG9rZW4uaXNEaXN0cmFjdG9yKSB7XG4gICAgICAgIHRoaXMuemFwRGlzdHJhY3RvclRva2VuKHRva2VuKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRva2VuLnNjcmFtYmxlZFRpbWVyID4gMCkge1xuICAgICAgICAvLyBDbGlja2luZyBhIHNjcmFtYmxlZCB0b2tlbiBoZWxwcyB1bi1zY3JhbWJsZSBpdCBxdWlja2x5XG4gICAgICAgIHRva2VuLnNjcmFtYmxlZFRpbWVyID0gMDtcbiAgICAgICAgdG9rZW4ubGFiZWwuc2V0VGV4dCh0b2tlbi52YWx1ZSk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5hdWRpby5wbGF5KCdncmFiJywgeyBqaXR0ZXI6IDAuMDYgfSk7XG4gICAgICB0b2tlbi5kcmFnZ2luZyA9IHRydWU7XG4gICAgICB0b2tlbi5jb250YWluZXIuc2V0RGVwdGgoMjUpO1xuICAgICAgdG9rZW4uY29udGFpbmVyLnNldFNjYWxlKDEuMTQpO1xuICAgICAgdGhpcy5kcmFnVG9rZW4gPSB0b2tlbjtcbiAgICB9KTtcblxuICAgIHRoaXMudG9rZW5zLnB1c2godG9rZW4pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUb2tlblJlbGVhc2UodG9rZW46IEJlbHRUb2tlbiwgZHJvcFg6IG51bWJlciwgZHJvcFk6IG51bWJlcik6IHZvaWQge1xuICAgIHRva2VuLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgdG9rZW4uY29udGFpbmVyLnNldERlcHRoKDEwKTtcbiAgICB0b2tlbi5jb250YWluZXIuc2V0U2NhbGUoMS4wKTtcblxuICAgIC8vIDEuIENoZWNrIGlmIGRyb3BwZWQgZGlyZWN0bHkgb250byBhIG1hdGNoaW5nIENodW5raW5nIEJyYWNrZXRcbiAgICBmb3IgKGNvbnN0IGJyIG9mIHRoaXMuYnJhY2tldHMpIHtcbiAgICAgIGNvbnN0IGhpdFggPSBNYXRoLmFicyhkcm9wWCAtIGJyLngpIDw9IGJyLndpZHRoICogMC41NTtcbiAgICAgIGNvbnN0IGhpdFkgPSBNYXRoLmFicyhkcm9wWSAtIGJyLnkpIDw9IGJyLmhlaWdodCAqIDAuNzI7XG4gICAgICBpZiAoaGl0WCAmJiBoaXRZICYmIHRoaXMuY2FuU25hcEludG9CcmFja2V0KHRva2VuLCBicikpIHtcbiAgICAgICAgdGhpcy5zbmFwVG9rZW5JbnRvQnJhY2tldCh0b2tlbiwgYnIpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gT25lLXRhcCBzbWFydCBzbmFwOiBpZiB0aGUgcGxheWVyIHRhcHBlZCAobWluaW1hbCBkcmFnKSBvciBkcm9wcGVkIG5lYXIgYW55IG1hdGNoaW5nIGJyYWNrZXQsIGF1dG8tc25hcCFcbiAgICBjb25zdCBkaXN0TW92ZWQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHRva2VuLngsIHRva2VuLnksIGRyb3BYLCBkcm9wWSk7XG4gICAgaWYgKGRpc3RNb3ZlZCA8IDI4IHx8IGRyb3BZID4gdGhpcy5sYXlvdXQuYmVsdFkgKyB0aGlzLmxheW91dC5iZWx0SCAqIDAuMikge1xuICAgICAgY29uc3QgYmVzdCA9IHRoaXMuZmluZE1hdGNoaW5nQnJhY2tldCh0b2tlbik7XG4gICAgICBpZiAoYmVzdCkge1xuICAgICAgICB0aGlzLnNuYXBUb2tlbkludG9CcmFja2V0KHRva2VuLCBiZXN0KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE90aGVyd2lzZSByZXR1cm4gdG9rZW4gdG8gYmVsdCBvciBidWZmZXIgcG9zaXRpb25cbiAgICBpZiAodG9rZW4uaW5CdWZmZXIpIHtcbiAgICAgIHRoaXMucmVwb3NpdGlvbkJ1ZmZlcmVkVG9rZW5zKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRva2VuLnkgPSB0aGlzLmxheW91dC5iZWx0WTtcbiAgICAgIHRva2VuLmNvbnRhaW5lci5zZXRQb3NpdGlvbih0b2tlbi54LCB0b2tlbi55KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNhblNuYXBJbnRvQnJhY2tldCh0b2tlbjogQmVsdFRva2VuLCBicjogQ2h1bmtCcmFja2V0KTogYm9vbGVhbiB7XG4gICAgaWYgKGJyLmZpbGxlZENvdW50ID49IGJyLmJsdWVwcmludC50b2tlbnMubGVuZ3RoKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZXhwZWN0ZWQgPSBici5ibHVlcHJpbnQudG9rZW5zW2JyLmZpbGxlZENvdW50XTtcbiAgICAvLyBBbGxvdyBtYXRjaGluZyBlaXRoZXIgdGhlIGV4YWN0IGV4cGVjdGVkIHZhbHVlIG9yIHNhbWUgY2h1bmtJZCdzIG5leHQgdmFsdWVcbiAgICByZXR1cm4gdG9rZW4udmFsdWUgPT09IGV4cGVjdGVkO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kTWF0Y2hpbmdCcmFja2V0KHRva2VuOiBCZWx0VG9rZW4pOiBDaHVua0JyYWNrZXQgfCBudWxsIHtcbiAgICAvLyBQcmVmZXIgZXhhY3QgY2h1bmtJZCBtYXRjaCBmaXJzdFxuICAgIGZvciAoY29uc3QgYnIgb2YgdGhpcy5icmFja2V0cykge1xuICAgICAgaWYgKGJyLmJsdWVwcmludC5pZCA9PT0gdG9rZW4uY2h1bmtJZCAmJiB0aGlzLmNhblNuYXBJbnRvQnJhY2tldCh0b2tlbiwgYnIpKSB7XG4gICAgICAgIHJldHVybiBicjtcbiAgICAgIH1cbiAgICB9XG4gICAgLy8gRmFsbGJhY2s6IGFueSBicmFja2V0IGV4cGVjdGluZyB0aGlzIHNhbWUgdG9rZW4gdmFsdWVcbiAgICBmb3IgKGNvbnN0IGJyIG9mIHRoaXMuYnJhY2tldHMpIHtcbiAgICAgIGlmICh0aGlzLmNhblNuYXBJbnRvQnJhY2tldCh0b2tlbiwgYnIpKSB7XG4gICAgICAgIHJldHVybiBicjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNuYXBUb2tlbkludG9CcmFja2V0KHRva2VuOiBCZWx0VG9rZW4sIGJyOiBDaHVua0JyYWNrZXQpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydFggPSB0b2tlbi54O1xuICAgIGNvbnN0IHN0YXJ0WSA9IHRva2VuLnk7XG4gICAgdGhpcy5yZW1vdmVUb2tlbih0b2tlbik7XG5cbiAgICBici5maWxsZWRDb3VudCArPSAxO1xuICAgIGJyLnB1bHNlID0gMS4wO1xuICAgIHRoaXMuY29tYm8gKz0gMTtcbiAgICB0aGlzLmFkZFNjb3JlKE1hdGgucm91bmQoNDUgKiB0aGlzLm1vZHMuc2NvcmVNdWx0aXBsaWVyKSk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdzbmFwJywgeyByYXRlOiAxICsgTWF0aC5taW4oMC4zLCBici5maWxsZWRDb3VudCAqIDAuMDgpIH0pO1xuXG4gICAgdGhpcy5mbHlpbmdPcmJzLnB1c2goe1xuICAgICAgeDogc3RhcnRYLFxuICAgICAgeTogc3RhcnRZLFxuICAgICAgc3RhcnRYLFxuICAgICAgc3RhcnRZLFxuICAgICAgdGFyZ2V0WDogYnIueCxcbiAgICAgIHRhcmdldFk6IGJyLnksXG4gICAgICB0OiAwLFxuICAgICAgY29sb3I6IGJyLmJsdWVwcmludC5jb2xvcixcbiAgICB9KTtcblxuICAgIC8vIEFkdmFuY2UgaW50ZXJhY3RpdmUgdHV0b3JpYWxcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIGNvbnN0IHJlbSA9IGJyLmJsdWVwcmludC50b2tlbnMubGVuZ3RoIC0gYnIuZmlsbGVkQ291bnQ7XG4gICAgICB0aGlzLm92ZXJsYXlzLnNob3dUdXRvcmlhbEJhbm5lcihcbiAgICAgICAgMixcbiAgICAgICAgMyxcbiAgICAgICAgYEF3ZXNvbWUhIEJ1bmRsZSAke3JlbX0gbW9yZSB0b2tlbiR7cmVtID09PSAxID8gJycgOiAncyd9IHRvIGZpbmlzaCBjaHVuayBcIiR7YnIuYmx1ZXByaW50LmxhYmVsfVwiIGFuZCBlbmNvZGUgaXQhYCxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKGJyLmZpbGxlZENvdW50ID49IGJyLmJsdWVwcmludC50b2tlbnMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlQ2h1bmtCcmFja2V0KGJyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZWJ1aWxkQnJhY2tldExhYmVscygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVDaHVua0JyYWNrZXQoYnI6IENodW5rQnJhY2tldCk6IHZvaWQge1xuICAgIGNvbnN0IGJwID0gYnIuYmx1ZXByaW50O1xuICAgIHRoaXMuY2h1bmtzRW5jb2RlZEluU3RhZ2UgKz0gMTtcbiAgICB0aGlzLnRvdGFsQ2h1bmtzVGhpc1J1biArPSAxO1xuICAgIHRoaXMuc2F2ZS50b3RhbENodW5rc0VuY29kZWQgKz0gMTtcbiAgICB0aGlzLm9uU2F2ZURpcnR5KCk7XG5cbiAgICBjb25zdCBib251cyA9IE1hdGgucm91bmQoKDE2MCArIHRoaXMuY29tYm8gKiAxNSkgKiB0aGlzLm1vZHMuc2NvcmVNdWx0aXBsaWVyKTtcbiAgICB0aGlzLmFkZFNjb3JlKGJvbnVzKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2VuY29kZScpO1xuICAgIHRoaXMuc2hvd0Zsb2F0aW5nQmFubmVyKGJyLngsIGJyLnkgLSAzNCwgYEVOQ09ERUQ6ICR7YnAuc3Rvcnl9YCwgYnAuaGV4Q29sb3IpO1xuXG4gICAgLy8gTGF1bmNoIG9yYiBmcm9tIGJyYWNrZXQgdG8gTG9uZy1UZXJtIE1lbW9yeSBWYXVsdFxuICAgIGNvbnN0IHRhcmdldFggPSB0aGlzLmxheW91dC53ICogMC41O1xuICAgIGNvbnN0IHRhcmdldFkgPSB0aGlzLmxheW91dC5sdG1Ub3AgKyB0aGlzLmxheW91dC5sdG1IICogMC41O1xuICAgIHRoaXMuZmx5aW5nT3Jicy5wdXNoKHtcbiAgICAgIHg6IGJyLngsXG4gICAgICB5OiBici55LFxuICAgICAgc3RhcnRYOiBici54LFxuICAgICAgc3RhcnRZOiBici55LFxuICAgICAgdGFyZ2V0WCxcbiAgICAgIHRhcmdldFksXG4gICAgICB0OiAwLFxuICAgICAgY29sb3I6IGJwLmNvbG9yLFxuICAgICAgb25BcnJpdmU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hZGRMdG1DYXJkKGJwKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCBzdGVwIDIgLT4gM1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgdGhpcy50dXRvcmlhbFRpbWVyID0gNS41O1xuICAgICAgdGhpcy5vdmVybGF5cy5zaG93VHV0b3JpYWxCYW5uZXIoXG4gICAgICAgIDMsXG4gICAgICAgIDMsXG4gICAgICAgIGBFbmNvZGVkIFwiJHticC5sYWJlbH1cIiBpbnRvIExvbmctVGVybSBNZW1vcnkhIFRhcCBzdG9yZWQgY2FyZHMgd2hlbiB0aGVpciBjdXJ2ZSBkaXBzIHRvIGJlYXQgZm9yZ2V0dGluZyFgLFxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMudG90YWxDaHVua3NUaGlzUnVuID09PSAxKSB7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2NodW5raW5nJyk7XG4gICAgfVxuXG4gICAgLy8gUmVwbGFjZSBicmFja2V0IGJsdWVwcmludCB3aXRoIG5leHQgcGVuZGluZyBibHVlcHJpbnQsIG9yIGNoZWNrIHN0YWdlIGNvbXBsZXRpb25cbiAgICBpZiAodGhpcy5wZW5kaW5nQmx1ZXByaW50cy5sZW5ndGggPiAwKSB7XG4gICAgICBici5ibHVlcHJpbnQgPSB0aGlzLnBlbmRpbmdCbHVlcHJpbnRzLnNoaWZ0KCkhO1xuICAgICAgYnIuZmlsbGVkQ291bnQgPSAwO1xuICAgICAgYnIucHVsc2UgPSAxLjA7XG4gICAgICB0aGlzLmJ1aWxkU3Bhd25RdWV1ZUZvckFjdGl2ZUJyYWNrZXRzKCk7XG4gICAgICB0aGlzLnJlYnVpbGRCcmFja2V0TGFiZWxzKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJlbW92ZSBjb21wbGV0ZWQgYnJhY2tldFxuICAgICAgdGhpcy5icmFja2V0cyA9IHRoaXMuYnJhY2tldHMuZmlsdGVyKChiKSA9PiBiICE9PSBicik7XG4gICAgICB0aGlzLmxheW91dEJyYWNrZXRzKCk7XG4gICAgICB0aGlzLnJlYnVpbGRCcmFja2V0TGFiZWxzKCk7XG5cbiAgICAgIGlmICh0aGlzLmJyYWNrZXRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICB0aGlzLmhhbmRsZVN0YWdlQ29tcGxldGUoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zeW5jSHVkVGV4dHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkTHRtQ2FyZChicDogQ2h1bmtCbHVlcHJpbnQpOiB2b2lkIHtcbiAgICAvLyBLZWVwIHVwIHRvIDQgYWN0aXZlIExUTSBzbG90cyAoaWYgNCBleGlzdCwgcmV0aXJlIHRoZSBoZWFsdGhpZXN0IG9sZGVzdCBtYXN0ZXJlZCBjYXJkIGZvciBib251cylcbiAgICBpZiAodGhpcy5sdG1DYXJkcy5sZW5ndGggPj0gNCkge1xuICAgICAgbGV0IGJlc3RJZHggPSAwO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCB0aGlzLmx0bUNhcmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICh0aGlzLmx0bUNhcmRzW2ldLnJldmlld0NvdW50ID4gdGhpcy5sdG1DYXJkc1tiZXN0SWR4XS5yZXZpZXdDb3VudCkge1xuICAgICAgICAgIGJlc3RJZHggPSBpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmx0bUNhcmRzLnNwbGljZShiZXN0SWR4LCAxKTtcbiAgICB9XG5cbiAgICBjb25zdCBiYXNlRGVjYXkgPSAzLjIgKiB0aGlzLnN0YWdlRGVmLmRlY2F5UmF0ZU11bHRpcGxpZXIgKiB0aGlzLm1vZHMuZGVjYXlNdWx0aXBsaWVyO1xuICAgIHRoaXMubHRtQ2FyZHMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIGxhYmVsOiBicC5sYWJlbCxcbiAgICAgIHN0b3J5OiBicC5zdG9yeSxcbiAgICAgIGNvbG9yOiBicC5jb2xvcixcbiAgICAgIGhleENvbG9yOiBicC5oZXhDb2xvcixcbiAgICAgIHJldGVudGlvbjogMTAwLFxuICAgICAgZGVjYXlSYXRlOiBiYXNlRGVjYXksXG4gICAgICByZXZpZXdDb3VudDogMCxcbiAgICAgIGFnZTogMCxcbiAgICAgIHg6IDAsXG4gICAgICB5OiAwLFxuICAgICAgd2lkdGg6IDE4MCxcbiAgICAgIGhlaWdodDogOTYsXG4gICAgICBmbGFzaDogMS4wLFxuICAgIH0pO1xuXG4gICAgdGhpcy5sYXlvdXRMdG1DYXJkcygpO1xuICAgIHRoaXMucmVidWlsZEx0bUludGVyYWN0aXZlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXZpZXdMdG1DYXJkKGNhcmRJZDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZCA9IHRoaXMubHRtQ2FyZHMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2FyZElkKTtcbiAgICBpZiAoIWNhcmQpIHJldHVybjtcblxuICAgIGNvbnN0IG9wdGltYWxXaW5kb3cgPSBjYXJkLnJldGVudGlvbiA8PSA3MDtcbiAgICBjYXJkLnJldGVudGlvbiA9IDEwMDtcbiAgICBjYXJkLnJldmlld0NvdW50ICs9IDE7XG4gICAgLy8gU3BhY2VkIHJlcGV0aXRpb24gZmxhdHRlbnMgdGhlIEViYmluZ2hhdXMgZm9yZ2V0dGluZyBjdXJ2ZSFcbiAgICBjYXJkLmRlY2F5UmF0ZSA9IE1hdGgubWF4KDAuODUsIGNhcmQuZGVjYXlSYXRlICogMC43Mik7XG4gICAgY2FyZC5mbGFzaCA9IDEuMDtcbiAgICB0aGlzLnJldmlld3NDb21wbGV0ZWQgKz0gMTtcblxuICAgIGNvbnN0IHB0cyA9IE1hdGgucm91bmQoKG9wdGltYWxXaW5kb3cgPyAxMjAgOiA0NSkgKiB0aGlzLm1vZHMuc2NvcmVNdWx0aXBsaWVyKTtcbiAgICB0aGlzLmFkZFNjb3JlKHB0cyk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdyZXZpZXcnKTtcbiAgICB0aGlzLnNob3dGbG9hdGluZ0Jhbm5lcihcbiAgICAgIGNhcmQueCxcbiAgICAgIGNhcmQueSArIDE4LFxuICAgICAgb3B0aW1hbFdpbmRvdyA/IGBTUEFDRUQgUkVDQUxMISArJHtwdHN9YCA6IGBSRUZSRVNIRUQgKyR7cHRzfWAsXG4gICAgICAnIzIyZTU4YScsXG4gICAgKTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMykge1xuICAgICAgdGhpcy5za2lwVHV0b3JpYWwoKTtcbiAgICB9XG4gICAgdGhpcy5yZWJ1aWxkTHRtSW50ZXJhY3RpdmVzKCk7XG4gIH1cblxuICBwcml2YXRlIHphcERpc3RyYWN0b3JUb2tlbih0b2tlbjogQmVsdFRva2VuKTogdm9pZCB7XG4gICAgY29uc3QgeCA9IHRva2VuLng7XG4gICAgY29uc3QgeSA9IHRva2VuLnk7XG4gICAgdGhpcy5yZW1vdmVUb2tlbih0b2tlbik7XG4gICAgY29uc3QgcHRzID0gTWF0aC5yb3VuZCgzNSAqIHRoaXMubW9kcy5zY29yZU11bHRpcGxpZXIpO1xuICAgIHRoaXMuYWRkU2NvcmUocHRzKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NoaWVsZF9jbGVhcicsIHsgcmF0ZTogMS4zNSB9KTtcbiAgICB0aGlzLnNob3dGbG9hdGluZ0Jhbm5lcih4LCB5IC0gMjQsIGBGSUxURVJFRCArJHtwdHN9YCwgJyNmZmI4MDAnKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlVG9rZW4odG9rZW46IEJlbHRUb2tlbik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMudG9rZW5zLmluZGV4T2YodG9rZW4pO1xuICAgIGlmIChpZHggIT09IC0xKSB7XG4gICAgICB0aGlzLnRva2Vucy5zcGxpY2UoaWR4LCAxKTtcbiAgICB9XG4gICAgdG9rZW4uY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICBpZiAodG9rZW4uaW5CdWZmZXIpIHtcbiAgICAgIHRoaXMucmVwb3NpdGlvbkJ1ZmZlcmVkVG9rZW5zKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZXBvc2l0aW9uQnVmZmVyZWRUb2tlbnMoKTogdm9pZCB7XG4gICAgY29uc3QgTCA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGJ1ZmZlcmVkID0gdGhpcy50b2tlbnMuZmlsdGVyKCh0KSA9PiB0LmluQnVmZmVyKTtcbiAgICBjb25zdCBjb2xzID0gMjtcbiAgICBjb25zdCBzcGFjaW5nID0gTWF0aC5taW4oMzQsIEwuYnVmZmVyVyAqIDAuNDIpO1xuICAgIGNvbnN0IHN0YXJ0WSA9IEwuYmVsdFkgLSBMLmJlbHRIICogMC40MjtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyZWQubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHRvayA9IGJ1ZmZlcmVkW2ldO1xuICAgICAgdG9rLmJ1ZmZlckluZGV4ID0gaTtcbiAgICAgIGNvbnN0IGNvbCA9IGkgJSBjb2xzO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpIC8gY29scyk7XG4gICAgICB0b2sueCA9IEwuYnVmZmVyWCArIChjb2wgPT09IDAgPyAtc3BhY2luZyAqIDAuNSA6IHNwYWNpbmcgKiAwLjUpO1xuICAgICAgdG9rLnkgPSBzdGFydFkgKyByb3cgKiAyODtcbiAgICAgIGlmICghdG9rLmRyYWdnaW5nKSB7XG4gICAgICAgIHRvay5jb250YWluZXIuc2V0UG9zaXRpb24odG9rLngsIHRvay55KTtcbiAgICAgICAgdG9rLmNvbnRhaW5lci5zZXRTY2FsZSgwLjcyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVN0YWdlQ29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWRCeU1vZGFsID0gdHJ1ZTtcbiAgICB0aGlzLnNhdmUuaGlnaGVzdFN0YWdlID0gTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hlc3RTdGFnZSwgdGhpcy5zdGFnZU51bWJlciArIDEpO1xuICAgIHRoaXMuc2F2ZS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmUuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLm9uU2F2ZURpcnR5KCk7XG5cbiAgICAvLyBQaWNrIDMgcmFuZG9tIEJyYWluIEJvb3N0c1xuICAgIGNvbnN0IHBvb2wgPSBbLi4uQlJBSU5fQk9PU1RTXS5maWx0ZXIoXG4gICAgICAoYikgPT4gIShiLmlkID09PSAnYXV0b19maWx0ZXInICYmIHRoaXMubW9kcy5hdXRvRmlsdGVyRGlzdHJhY3RvcnMpLFxuICAgICk7XG4gICAgUGhhc2VyLlV0aWxzLkFycmF5LlNodWZmbGUocG9vbCk7XG4gICAgY29uc3QgY2hvaWNlcyA9IHBvb2wuc2xpY2UoMCwgMyk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdib29zdCcpO1xuICAgIHRoaXMub3ZlcmxheXMuc2hvd0JyYWluQm9vc3RzKHRoaXMuc3RhZ2VOdW1iZXIsIHRoaXMuc3RhZ2VEZWYudGl0bGUsIGNob2ljZXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFN0YXRpY1dhcm5pbmcoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0aWNUaHJlYXQgPSBNYXRoLnJhbmRvbSgpIDwgMC41ID8gJ3RvcCcgOiAnYm90dG9tJztcbiAgICB0aGlzLnN0YXRpY1dhcm5EdXJhdGlvbiA9IDMuNSArIHRoaXMubW9kcy5zdGF0aWNXYXJuaW5nQm9udXM7XG4gICAgdGhpcy5zdGF0aWNXYXJuVGltZXIgPSB0aGlzLnN0YXRpY1dhcm5EdXJhdGlvbjtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N0YXRpY193YXJuJyk7XG5cbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3Qgc3kgPVxuICAgICAgdGhpcy5zdGF0aWNUaHJlYXQgPT09ICd0b3AnXG4gICAgICAgID8gTC5iZWx0WSAtIEwuYmVsdEggKiAwLjY2XG4gICAgICAgIDogTC5iZWx0WSArIEwuYmVsdEggKiAwLjY2O1xuICAgIGNvbnN0IHN4ID0gKEwuYmVsdExlZnQgKyBMLmJlbHRSaWdodCkgKiAwLjU7XG4gICAgdGhpcy5zaGllbGRJbWcuc2V0UG9zaXRpb24oc3ggLSA0NCwgc3kpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy5zaGllbGRMYWJlbFxuICAgICAgLnNldFBvc2l0aW9uKHN4ICsgNDgsIHN5KVxuICAgICAgLnNldFRleHQodGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnVEFQIFNISUVMRCEnIDogJ1NISUVMRCBbU1BBQ0VdJylcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMuc2hpZWxkWm9uZS5zZXRQb3NpdGlvbihzeCwgc3kpLnNldFNpemUoMjEwLCA2NCk7XG4gIH1cblxuICBwcml2YXRlIGFjdGl2YXRlU3RhdGljU2hpZWxkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRpY1RocmVhdCA9PT0gJ25vbmUnKSByZXR1cm47XG4gICAgY29uc3Qgc3ggPSB0aGlzLnNoaWVsZEltZy54O1xuICAgIGNvbnN0IHN5ID0gdGhpcy5zaGllbGRJbWcueTtcbiAgICB0aGlzLnN0YXRpY1RocmVhdCA9ICdub25lJztcbiAgICB0aGlzLnN0YXRpY1dhcm5UaW1lciA9IDA7XG4gICAgdGhpcy5zaGllbGRJbWcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5zaGllbGRMYWJlbC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnN0YXRpY0Nvb2xkb3duID0gdGhpcy5zdGFnZURlZi5zdGF0aWNJbnRlcnZhbDtcblxuICAgIGNvbnN0IHB0cyA9IE1hdGgucm91bmQoMTIwICogdGhpcy5tb2RzLnNjb3JlTXVsdGlwbGllcik7XG4gICAgdGhpcy5hZGRTY29yZShwdHMpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnc2hpZWxkX2NsZWFyJyk7XG4gICAgdGhpcy5zaG93RmxvYXRpbmdCYW5uZXIoc3gsIHN5LCBgU1RBVElDIEJMT0NLRUQhICske3B0c31gLCAnIzAwZTVmZicpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU3RhdGljSW1wYWN0KCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGljVGhyZWF0ID0gJ25vbmUnO1xuICAgIHRoaXMuc3RhdGljV2FyblRpbWVyID0gMDtcbiAgICB0aGlzLnNoaWVsZEltZy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnNoaWVsZExhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc3RhdGljRmxhc2hBbHBoYSA9IDAuODU7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMC4yODtcbiAgICB0aGlzLnN0YXRpY0Nvb2xkb3duID0gdGhpcy5zdGFnZURlZi5zdGF0aWNJbnRlcnZhbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N0YXRpY19oaXQnKTtcblxuICAgIC8vIFNjcmFtYmxlIG5lYXJieSB1bmJ1bmRsZWQgY29udmV5b3IgdG9rZW5zIVxuICAgIGxldCBzY3JhbWJsZWQgPSAwO1xuICAgIGZvciAoY29uc3QgdG9rIG9mIHRoaXMudG9rZW5zKSB7XG4gICAgICBpZiAoIXRvay5pbkJ1ZmZlciAmJiAhdG9rLmRyYWdnaW5nICYmICF0b2suaXNEaXN0cmFjdG9yKSB7XG4gICAgICAgIHRvay5zY3JhbWJsZWRUaW1lciA9IDMuMDtcbiAgICAgICAgdG9rLmxhYmVsLnNldFRleHQoJz8nKTtcbiAgICAgICAgdG9rLnggPSBNYXRoLm1pbih0aGlzLmxheW91dC5iZWx0UmlnaHQgLSAyNCwgdG9rLnggKyAzNik7XG4gICAgICAgIHNjcmFtYmxlZCArPSAxO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnNob3dGbG9hdGluZ0Jhbm5lcihcbiAgICAgICh0aGlzLmxheW91dC5iZWx0TGVmdCArIHRoaXMubGF5b3V0LmJlbHRSaWdodCkgKiAwLjUsXG4gICAgICB0aGlzLmxheW91dC5iZWx0WSAtIDI2LFxuICAgICAgc2NyYW1ibGVkID4gMCA/IGBTVEFUSUMgU0NSQU1CTEVEICR7c2NyYW1ibGVkfSBUT0tFTlMhYCA6ICdTVEFUSUMgU1VSR0UhJyxcbiAgICAgICcjZmYyZTkzJyxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQnVmZmVyT3ZlcmZsb3coKTogdm9pZCB7XG4gICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICB0aGlzLmNvbWJvID0gMDtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjM1O1xuICAgIHRoaXMuYXVkaW8ucGxheSgnb3ZlcmZsb3cnKTtcbiAgICB0aGlzLnNob3dGbG9hdGluZ0Jhbm5lcihcbiAgICAgIHRoaXMubGF5b3V0LmJ1ZmZlclggLSAzMCxcbiAgICAgIHRoaXMubGF5b3V0LmJlbHRZIC0gMzYsXG4gICAgICAnQlVGRkVSIE9WRVJGTE9XISAoN1x1MDBCMTIgTElNSVQpJyxcbiAgICAgICcjZmYyZTkzJyxcbiAgICApO1xuXG4gICAgLy8gQ2xlYXIgMiBvbGRlc3QgYnVmZmVyZWQgdG9rZW5zIHRvIHJlbGlldmUgcHJlc3N1cmVcbiAgICBjb25zdCBidWZmZXJlZCA9IHRoaXMudG9rZW5zLmZpbHRlcigodCkgPT4gdC5pbkJ1ZmZlcik7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNYXRoLm1pbigyLCBidWZmZXJlZC5sZW5ndGgpOyBpKyspIHtcbiAgICAgIHRoaXMucmVtb3ZlVG9rZW4oYnVmZmVyZWRbaV0pO1xuICAgIH1cbiAgICB0aGlzLnJlcG9zaXRpb25CdWZmZXJlZFRva2VucygpO1xuICAgIHRoaXMuc3luY0h1ZFRleHRzKCk7XG5cbiAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ3dvcmtpbmdfbWVtb3J5Jyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucGF1c2VkQnlNb2RhbCA9IGZhbHNlO1xuICAgIGNvbnN0IGlzTmV3QmVzdCA9IHRoaXMuc2NvcmUgPiB0aGlzLnNhdmUuaGlnaFNjb3JlO1xuICAgIGlmIChpc05ld0Jlc3QpIHtcbiAgICAgIHRoaXMuc2F2ZS5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdGhpcy5vblNhdmVEaXJ0eSgpO1xuICAgIH1cbiAgICB0aGlzLm92ZXJsYXlzLnNob3dHYW1lT3Zlcih7XG4gICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgY2h1bmtzOiB0aGlzLnRvdGFsQ2h1bmtzVGhpc1J1bixcbiAgICAgIHJldmlld3M6IHRoaXMucmV2aWV3c0NvbXBsZXRlZCxcbiAgICAgIHN0YWdlOiB0aGlzLnN0YWdlTnVtYmVyLFxuICAgICAgaXNOZXdCZXN0LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRTY29yZShwb2ludHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2NvcmUgKz0gcG9pbnRzO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5zYXZlLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zYXZlLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgfVxuICAgIHRoaXMuc3luY0h1ZFRleHRzKCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dGbG9hdGluZ0Jhbm5lcih4OiBudW1iZXIsIHk6IG51bWJlciwgbWVzc2FnZTogc3RyaW5nLCBjb2xvckhleDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KFBoYXNlci5NYXRoLkNsYW1wKHgsIDExMCwgdGhpcy5sYXlvdXQudyAtIDExMCksIHksIG1lc3NhZ2UsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBjb2xvckhleCxcbiAgICAgICAgc3Ryb2tlOiAnIzA2MGExNicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDMwKTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0eHQsXG4gICAgICB5OiB5IC0gMzQsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxMTUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZFRleHRzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5odWRTdGFnZVRleHQpIHJldHVybjtcbiAgICBjb25zdCBpc05hcnJvdyA9IHRoaXMubGF5b3V0ICYmIHRoaXMubGF5b3V0LncgPCA1NjA7XG4gICAgY29uc3QgdG90YWxJblN0YWdlID0gdGhpcy5zdGFnZURlZi5jaHVua3MubGVuZ3RoO1xuICAgIHRoaXMuaHVkU3RhZ2VUZXh0LnNldFRleHQoXG4gICAgICBpc05hcnJvd1xuICAgICAgICA/IGBTVEcgJHt0aGlzLnN0YWdlTnVtYmVyfSAoJHt0aGlzLmNodW5rc0VuY29kZWRJblN0YWdlfS8ke3RvdGFsSW5TdGFnZX0pYFxuICAgICAgICA6IGBTVEFHRSAke3RoaXMuc3RhZ2VOdW1iZXJ9IFx1MjAyMiAke3RoaXMuY2h1bmtzRW5jb2RlZEluU3RhZ2V9LyR7dG90YWxJblN0YWdlfWAsXG4gICAgKTtcbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRUZXh0KGlzTmFycm93ID8gYFBUUyAke3RoaXMuc2NvcmV9YCA6IGBTQ09SRSAke3RoaXMuc2NvcmV9YCk7XG4gICAgdGhpcy5odWRMaXZlc1RleHQuc2V0VGV4dChpc05hcnJvdyA/IGBIUCAke3RoaXMubGl2ZXN9LzNgIDogYFNUQUJJTElUWSAke3RoaXMubGl2ZXN9LzNgKTtcbiAgICB0aGlzLmh1ZExpdmVzVGV4dC5zZXRDb2xvcih0aGlzLmxpdmVzIDw9IDEgPyAnI2ZmMmU5MycgOiAnIzIyZTU4YScpO1xuICAgIHRoaXMuaHVkQ29udGV4dFRleHQuc2V0VGV4dChpc05hcnJvdyA/IHRoaXMuc3RhZ2VEZWYudGl0bGUgOiB0aGlzLnN0YWdlRGVmLnJlYWxXb3JsZENvbnRleHQpO1xuXG4gICAgY29uc3QgYnVmQ291bnQgPSB0aGlzLnRva2Vucy5maWx0ZXIoKHQpID0+IHQuaW5CdWZmZXIpLmxlbmd0aDtcbiAgICB0aGlzLmJ1ZmZlckNvdW50VGV4dC5zZXRUZXh0KGBCVUZGRVIgJHtidWZDb3VudH0vJHt0aGlzLm1vZHMuYnVmZmVyQ2FwYWNpdHl9YCk7XG4gICAgdGhpcy5idWZmZXJDb3VudFRleHQuc2V0Q29sb3IoYnVmQ291bnQgPj0gdGhpcy5tb2RzLmJ1ZmZlckNhcGFjaXR5IC0gMSA/ICcjZmYyZTkzJyA6ICcjZmZiODAwJyk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YU1zIC8gMTAwMCk7XG4gICAgdGhpcy5wb2xsSW5wdXRzKCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxJbnB1dHMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWRCeU1vZGFsKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5rZXlTcGFjZSAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlTcGFjZSkpIHtcbiAgICAgIGlmICh0aGlzLnN0YXRpY1RocmVhdCAhPT0gJ25vbmUnKSB7XG4gICAgICAgIHRoaXMuYWN0aXZhdGVTdGF0aWNTaGllbGQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5rZXlRdWlja1NuYXAgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5UXVpY2tTbmFwKSkge1xuICAgICAgdGhpcy5xdWlja1NuYXBCZXN0VG9rZW4oKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMua2V5TnVtcy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleU51bXNbaV0pICYmIHRoaXMubHRtQ2FyZHNbaV0pIHtcbiAgICAgICAgdGhpcy5yZXZpZXdMdG1DYXJkKHRoaXMubHRtQ2FyZHNbaV0uaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydCAoQS9YIGFjdGl2YXRlcyBzaGllbGQgb3IgcXVpY2stc25hcHMpXG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGNvbnN0IHByZXNzZWQgPSBCb29sZWFuKHBhZC5idXR0b25zPy5bMF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnM/LlsyXT8ucHJlc3NlZCk7XG4gICAgICBpZiAocHJlc3NlZCAmJiAhdGhpcy5nYW1lcGFkUHJldlByZXNzZWQpIHtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGljVGhyZWF0ICE9PSAnbm9uZScpIHtcbiAgICAgICAgICB0aGlzLmFjdGl2YXRlU3RhdGljU2hpZWxkKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5xdWlja1NuYXBCZXN0VG9rZW4oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5nYW1lcGFkUHJldlByZXNzZWQgPSBwcmVzc2VkO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcXVpY2tTbmFwQmVzdFRva2VuKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdG9rIG9mIHRoaXMudG9rZW5zKSB7XG4gICAgICBpZiAodG9rLmlzRGlzdHJhY3Rvcikge1xuICAgICAgICB0aGlzLnphcERpc3RyYWN0b3JUb2tlbih0b2spO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodG9rLnNjcmFtYmxlZFRpbWVyID4gMCkgY29udGludWU7XG4gICAgICBjb25zdCBiciA9IHRoaXMuZmluZE1hdGNoaW5nQnJhY2tldCh0b2spO1xuICAgICAgaWYgKGJyKSB7XG4gICAgICAgIHRoaXMuc25hcFRva2VuSW50b0JyYWNrZXQodG9rLCBicik7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBTdWJ0bGUgYW5pbWF0ZWQgYmVsdCBzY3JvbGxpbmcgZXZlbiBvbiBUaXRsZSBzY3JlZW5cbiAgICBjb25zdCBiZWx0U3BlZWQgPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWRCeU1vZGFsXG4gICAgICAgID8gdGhpcy5zdGFnZURlZi5jb252ZXlvclNwZWVkICogdGhpcy5tb2RzLmNvbnZleW9yU2xvd0ZhY3RvciAqICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSA/IDAuNDUgOiAxKVxuICAgICAgICA6IDM4O1xuXG4gICAgaWYgKHRoaXMuYmVsdFRpbGUpIHtcbiAgICAgIHRoaXMuYmVsdFRpbGUudGlsZVBvc2l0aW9uWCAtPSBiZWx0U3BlZWQgKiBkdDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGZvciAoY29uc3QgdG9rIG9mIHRoaXMudG9rZW5zKSB7XG4gICAgICAgIHRvay54ICs9IGJlbHRTcGVlZCAqIGR0O1xuICAgICAgICBpZiAodG9rLnggPiB0aGlzLmxheW91dC5iZWx0UmlnaHQgLSAxMCkge1xuICAgICAgICAgIHRvay54ID0gdGhpcy5sYXlvdXQuYmVsdExlZnQgKyAyNDtcbiAgICAgICAgfVxuICAgICAgICB0b2suY29udGFpbmVyLnNldFBvc2l0aW9uKHRvay54LCB0aGlzLmxheW91dC5iZWx0WSk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlZHJhd1NjZW5lR3JhcGhpY3MoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZEJ5TW9kYWwpIHtcbiAgICAgIHRoaXMucmVkcmF3U2NlbmVHcmFwaGljcygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENhbWVyYSBzaGFrZSBkZWNheVxuICAgIGlmICh0aGlzLnNoYWtlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnNoYWtlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnNoYWtlVGltZXIgLSBkdCk7XG4gICAgICBjb25zdCBtYWcgPSB0aGlzLnNoYWtlVGltZXIgKiAxODtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldFNjcm9sbChcbiAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnLFxuICAgICAgICAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBtYWcsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRTY3JvbGwoMCwgMCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGljRmxhc2hBbHBoYSA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGljRmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGljRmxhc2hBbHBoYSAtIGR0ICogMi40KTtcbiAgICB9XG5cbiAgICAvLyBUdXRvcmlhbCBzdGVwIDMgYXV0by1maW5pc2ggdGltZXJcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDMpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnNraXBUdXRvcmlhbCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDEuIFRva2VuIHNwYXduaW5nXG4gICAgdGhpcy5zcGF3blRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCAmJiB0aGlzLmJyYWNrZXRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGlmICh0aGlzLnNwYXduUXVldWUubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHRoaXMuYnVpbGRTcGF3blF1ZXVlRm9yQWN0aXZlQnJhY2tldHMoKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IG5leHRTcGVjID1cbiAgICAgICAgdGhpcy5zdGFnZURlZi5lbmFibGVEaXN0cmFjdG9ycyAmJiBNYXRoLnJhbmRvbSgpIDwgdGhpcy5zdGFnZURlZi5kaXN0cmFjdG9yQ2hhbmNlXG4gICAgICAgICAgPyB7XG4gICAgICAgICAgICAgIHZhbHVlOiAnI0AhJyxcbiAgICAgICAgICAgICAgY2h1bmtJZDogJ25vaXNlJyxcbiAgICAgICAgICAgICAgY29sb3I6IDB4ZmYzMzU1LFxuICAgICAgICAgICAgICBoZXhDb2xvcjogJyNmZjMzNTUnLFxuICAgICAgICAgICAgICBpc0Rpc3RyYWN0b3I6IHRydWUsXG4gICAgICAgICAgICB9XG4gICAgICAgICAgOiB0aGlzLnNwYXduUXVldWUuc2hpZnQoKTtcblxuICAgICAgaWYgKG5leHRTcGVjKSB7XG4gICAgICAgIHRoaXMuc3Bhd25Ub2tlbkVudGl0eShuZXh0U3BlYyk7XG4gICAgICB9XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSB0aGlzLnN0YWdlRGVmLnNwYXduSW50ZXJ2YWwgKiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgPyAxLjQgOiAxKTtcbiAgICB9XG5cbiAgICAvLyAyLiBNb3ZlIGNvbnZleW9yIHRva2VucyAmIGhhbmRsZSBidWZmZXIgaW50YWtlXG4gICAgY29uc3QgdG9CdWZmZXI6IEJlbHRUb2tlbltdID0gW107XG4gICAgY29uc3QgYXV0b1phcDogQmVsdFRva2VuW10gPSBbXTtcbiAgICBjb25zdCBtaWRCZWx0WCA9ICh0aGlzLmxheW91dC5iZWx0TGVmdCArIHRoaXMubGF5b3V0LmJlbHRSaWdodCkgKiAwLjUyO1xuXG4gICAgZm9yIChjb25zdCB0b2sgb2YgdGhpcy50b2tlbnMpIHtcbiAgICAgIGlmICh0b2suc2NyYW1ibGVkVGltZXIgPiAwKSB7XG4gICAgICAgIHRvay5zY3JhbWJsZWRUaW1lciA9IE1hdGgubWF4KDAsIHRvay5zY3JhbWJsZWRUaW1lciAtIGR0KTtcbiAgICAgICAgaWYgKHRvay5zY3JhbWJsZWRUaW1lciA9PT0gMCkge1xuICAgICAgICAgIHRvay5sYWJlbC5zZXRUZXh0KHRvay52YWx1ZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICghdG9rLmluQnVmZmVyICYmICF0b2suZHJhZ2dpbmcpIHtcbiAgICAgICAgdG9rLnggKz0gYmVsdFNwZWVkICogZHQ7XG4gICAgICAgIHRvay5jb250YWluZXIuc2V0UG9zaXRpb24odG9rLngsIHRoaXMubGF5b3V0LmJlbHRZKTtcblxuICAgICAgICBpZiAodG9rLmlzRGlzdHJhY3RvciAmJiB0aGlzLm1vZHMuYXV0b0ZpbHRlckRpc3RyYWN0b3JzICYmIHRvay54ID49IG1pZEJlbHRYKSB7XG4gICAgICAgICAgYXV0b1phcC5wdXNoKHRvayk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAodG9rLnggPj0gdGhpcy5sYXlvdXQuYmVsdFJpZ2h0IC0gdGhpcy5sYXlvdXQudG9rZW5SYWRpdXMgKiAwLjQpIHtcbiAgICAgICAgICB0b0J1ZmZlci5wdXNoKHRvayk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHogb2YgYXV0b1phcCkge1xuICAgICAgdGhpcy56YXBEaXN0cmFjdG9yVG9rZW4oeik7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCB0b2sgb2YgdG9CdWZmZXIpIHtcbiAgICAgIHRvay5pbkJ1ZmZlciA9IHRydWU7XG4gICAgICB0aGlzLnJlcG9zaXRpb25CdWZmZXJlZFRva2VucygpO1xuICAgICAgY29uc3QgYnVmQ291bnQgPSB0aGlzLnRva2Vucy5maWx0ZXIoKHQpID0+IHQuaW5CdWZmZXIpLmxlbmd0aDtcbiAgICAgIGlmIChidWZDb3VudCA9PT0gMykge1xuICAgICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ3dvcmtpbmdfbWVtb3J5Jyk7XG4gICAgICB9XG4gICAgICBpZiAoYnVmQ291bnQgPiB0aGlzLm1vZHMuYnVmZmVyQ2FwYWNpdHkpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyQnVmZmVyT3ZlcmZsb3coKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3luY0h1ZFRleHRzKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gRWJiaW5naGF1cyBGb3JnZXR0aW5nIEN1cnZlIGRlY2F5IG9uIExvbmctVGVybSBNZW1vcnkgVmF1bHQgY2FyZHNcbiAgICBsZXQgbHRtRGlydHkgPSBmYWxzZTtcbiAgICBjb25zdCBmb3Jnb3R0ZW5JZHM6IG51bWJlcltdID0gW107XG4gICAgZm9yIChjb25zdCBjYXJkIG9mIHRoaXMubHRtQ2FyZHMpIHtcbiAgICAgIGNhcmQuYWdlICs9IGR0O1xuICAgICAgY2FyZC5mbGFzaCA9IE1hdGgubWF4KDAsIGNhcmQuZmxhc2ggLSBkdCAqIDIuNSk7XG4gICAgICAvLyBFeHBvbmVudGlhbC1zdHlsZSBmb3JnZXR0aW5nIGN1cnZlIChmYXN0ZXIgZWFybHksIHNsb3dlciBhZnRlciByZXZpZXdzKVxuICAgICAgY29uc3QgcHJldkJhbmQgPSBjYXJkLnJldGVudGlvbiA8IDY1O1xuICAgICAgY2FyZC5yZXRlbnRpb24gPSBNYXRoLm1heCgwLCBjYXJkLnJldGVudGlvbiAtIGNhcmQuZGVjYXlSYXRlICogZHQpO1xuICAgICAgY29uc3Qgbm93QmFuZCA9IGNhcmQucmV0ZW50aW9uIDwgNjU7XG5cbiAgICAgIGlmICghcHJldkJhbmQgJiYgbm93QmFuZCkge1xuICAgICAgICBsdG1EaXJ0eSA9IHRydWU7XG4gICAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnZm9yZ2V0dGluZ19jdXJ2ZScpO1xuICAgICAgfVxuICAgICAgaWYgKGNhcmQucmV0ZW50aW9uIDw9IDApIHtcbiAgICAgICAgZm9yZ290dGVuSWRzLnB1c2goY2FyZC5pZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGZvcmdvdHRlbklkcy5sZW5ndGggPiAwKSB7XG4gICAgICBmb3IgKGNvbnN0IGZpZCBvZiBmb3Jnb3R0ZW5JZHMpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gdGhpcy5sdG1DYXJkcy5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IGZpZCk7XG4gICAgICAgIGlmIChpZHggIT09IC0xKSB7XG4gICAgICAgICAgY29uc3QgYyA9IHRoaXMubHRtQ2FyZHNbaWR4XTtcbiAgICAgICAgICB0aGlzLnNob3dGbG9hdGluZ0Jhbm5lcihjLngsIGMueSArIDIwLCBgRk9SR09UVEVOOiAke2MubGFiZWx9YCwgJyNmZjJlOTMnKTtcbiAgICAgICAgICB0aGlzLmx0bUNhcmRzLnNwbGljZShpZHgsIDEpO1xuICAgICAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdvdmVyZmxvdycpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmxheW91dEx0bUNhcmRzKCk7XG4gICAgICB0aGlzLnJlYnVpbGRMdG1JbnRlcmFjdGl2ZXMoKTtcbiAgICAgIHRoaXMuc3luY0h1ZFRleHRzKCk7XG4gICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGx0bURpcnR5IHx8IE1hdGguZmxvb3IodGhpcy5hbmltVGltZSAqIDQpICE9PSBNYXRoLmZsb29yKCh0aGlzLmFuaW1UaW1lIC0gZHQpICogNCkpIHtcbiAgICAgIHRoaXMudXBkYXRlTHRtQ2FyZFRleHRWYWx1ZXMoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBTdGF0aWMgQnVyc3Qgc2NoZWR1bGluZyAmIGNvdW50ZG93blxuICAgIGlmICh0aGlzLnN0YWdlRGVmLmVuYWJsZVN0YXRpY0J1cnN0cyAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgaWYgKHRoaXMuc3RhdGljVGhyZWF0ID09PSAnbm9uZScpIHtcbiAgICAgICAgdGhpcy5zdGF0aWNDb29sZG93biAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGljQ29vbGRvd24gPD0gMCkge1xuICAgICAgICAgIHRoaXMuc3RhcnRTdGF0aWNXYXJuaW5nKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhdGljV2FyblRpbWVyIC09IGR0O1xuICAgICAgICB0aGlzLnNoaWVsZEltZy5zZXRSb3RhdGlvbih0aGlzLmFuaW1UaW1lICogMi42KTtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGljV2FyblRpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJTdGF0aWNJbXBhY3QoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIEZseWluZyBvcmJzICYgYnJhY2tldCBwdWxzZVxuICAgIGZvciAoY29uc3QgYnIgb2YgdGhpcy5icmFja2V0cykge1xuICAgICAgYnIucHVsc2UgPSBNYXRoLm1heCgwLCBici5wdWxzZSAtIGR0ICogMi41KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbHlpbmdPcmJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBvcmIgPSB0aGlzLmZseWluZ09yYnNbaV07XG4gICAgICBvcmIudCArPSBkdCAqIDMuMjtcbiAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIE1hdGgubWluKDEsIG9yYi50KSwgMyk7XG4gICAgICBvcmIueCA9IFBoYXNlci5NYXRoLkxpbmVhcihvcmIuc3RhcnRYLCBvcmIudGFyZ2V0WCwgZWFzZSk7XG4gICAgICBvcmIueSA9IFBoYXNlci5NYXRoLkxpbmVhcihvcmIuc3RhcnRZLCBvcmIudGFyZ2V0WSwgZWFzZSkgLSBNYXRoLnNpbihlYXNlICogTWF0aC5QSSkgKiAzODtcbiAgICAgIGlmIChvcmIudCA+PSAxKSB7XG4gICAgICAgIGNvbnN0IGNiID0gb3JiLm9uQXJyaXZlO1xuICAgICAgICB0aGlzLmZseWluZ09yYnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjYj8uKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZWRyYXdTY2VuZUdyYXBoaWNzKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUx0bUNhcmRUZXh0VmFsdWVzKCk6IHZvaWQge1xuICAgIC8vIGx0bVRleHRzIHN0b3JlcyBbaGVhZGVyLCBwY3QsIHN0YXR1c10gdHJpcGxldHMgcGVyIGNhcmRcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubHRtQ2FyZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLmx0bUNhcmRzW2ldO1xuICAgICAgY29uc3QgcGN0VGV4dCA9IHRoaXMubHRtVGV4dHNbaSAqIDMgKyAxXTtcbiAgICAgIGNvbnN0IHN0YXR1c1RleHQgPSB0aGlzLmx0bVRleHRzW2kgKiAzICsgMl07XG4gICAgICBpZiAocGN0VGV4dCkge1xuICAgICAgICBwY3RUZXh0LnNldFRleHQoYCR7TWF0aC5yb3VuZChjYXJkLnJldGVudGlvbil9JWApO1xuICAgICAgICBwY3RUZXh0LnNldENvbG9yKGNhcmQucmV0ZW50aW9uIDwgMzUgPyAnI2ZmMmU5MycgOiBjYXJkLnJldGVudGlvbiA8IDY1ID8gJyNmZmI4MDAnIDogJyMyMmU1OGEnKTtcbiAgICAgIH1cbiAgICAgIGlmIChzdGF0dXNUZXh0KSB7XG4gICAgICAgIHN0YXR1c1RleHQuc2V0VGV4dChjYXJkLnJldGVudGlvbiA8IDY1ID8gJ1RBUCBUTyBSRVZJRVchJyA6IGBSRVZJRVdTOiAke2NhcmQucmV2aWV3Q291bnR9YCk7XG4gICAgICAgIHN0YXR1c1RleHQuc2V0Q29sb3IoY2FyZC5yZXRlbnRpb24gPCA2NSA/ICcjZmY1ZmQyJyA6ICcjOGNiM2Q5Jyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdTY2VuZUdyYXBoaWNzKCk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBiZyA9IHRoaXMuYmdHcmFwaGljcztcbiAgICBjb25zdCBmZyA9IHRoaXMuZmdHcmFwaGljcztcbiAgICBiZy5jbGVhcigpO1xuICAgIGZnLmNsZWFyKCk7XG5cbiAgICAvLyAxLiBUb3AgSFVEIGJhY2tpbmcgYmFyXG4gICAgYmcuZmlsbFN0eWxlKDB4MDcwZDFlLCAwLjg4KTtcbiAgICBiZy5maWxsUmVjdCgwLCAwLCBMLncsIEwuaHVkSCk7XG4gICAgYmcubGluZVN0eWxlKDEuNSwgMHgwMGU1ZmYsIDAuMzUpO1xuICAgIGJnLmxpbmVCZXR3ZWVuKDAsIEwuaHVkSCwgTC53LCBMLmh1ZEgpO1xuXG4gICAgLy8gMi4gTG9uZy1UZXJtIE1lbW9yeSBWYXVsdCB6b25lIHBsYXRlXG4gICAgYmcuZmlsbFN0eWxlKDB4MGExMzJiLCAwLjc4KTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoMTAsIEwubHRtVG9wLCBMLncgLSAyMCwgTC5sdG1ILCAxMik7XG4gICAgYmcubGluZVN0eWxlKDEuNSwgMHgwMGU1ZmYsIDAuMjgpO1xuICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KDEwLCBMLmx0bVRvcCwgTC53IC0gMjAsIEwubHRtSCwgMTIpO1xuXG4gICAgLy8gMy4gU2hvcnQtVGVybSBNZW1vcnkgQnVmZmVyIHpvbmUgcGxhdGUgKDdcdTAwQjEyIGNhcGFjaXR5IG1ldGVyKVxuICAgIGNvbnN0IGJ1ZlggPSBMLmJ1ZmZlclggLSBMLmJ1ZmZlclcgKiAwLjU7XG4gICAgY29uc3QgYnVmWSA9IEwuYmVsdFkgLSBMLmJlbHRIICogMC42NTtcbiAgICBjb25zdCBidWZIID0gTC5iZWx0SCAqIDEuMztcbiAgICBjb25zdCBidWZDb3VudCA9IHRoaXMudG9rZW5zLmZpbHRlcigodCkgPT4gdC5pbkJ1ZmZlcikubGVuZ3RoO1xuICAgIGNvbnN0IG5lYXJPdmVyZmxvdyA9IGJ1ZkNvdW50ID49IHRoaXMubW9kcy5idWZmZXJDYXBhY2l0eSAtIDE7XG4gICAgYmcuZmlsbFN0eWxlKG5lYXJPdmVyZmxvdyA/IDB4MmIwYjFkIDogMHgwYjE1MzAsIDAuODgpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdChidWZYLCBidWZZLCBMLmJ1ZmZlclcsIGJ1ZkgsIDEwKTtcbiAgICBiZy5saW5lU3R5bGUoMiwgbmVhck92ZXJmbG93ID8gMHhmZjJlOTMgOiAweGZmYjgwMCwgbmVhck92ZXJmbG93ID8gMC45IDogMC41NSk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoYnVmWCwgYnVmWSwgTC5idWZmZXJXLCBidWZILCAxMCk7XG5cbiAgICAvLyA0LiBDb252ZXlvciBlZGdlIG5lb24gcmFpbHNcbiAgICBmZy5saW5lU3R5bGUoMiwgMHgwMGU1ZmYsIDAuNTUpO1xuICAgIGZnLmxpbmVCZXR3ZWVuKEwuYmVsdExlZnQsIEwuYmVsdFkgLSBMLmJlbHRIICogMC41LCBMLmJlbHRSaWdodCwgTC5iZWx0WSAtIEwuYmVsdEggKiAwLjUpO1xuICAgIGZnLmxpbmVCZXR3ZWVuKEwuYmVsdExlZnQsIEwuYmVsdFkgKyBMLmJlbHRIICogMC41LCBMLmJlbHRSaWdodCwgTC5iZWx0WSArIEwuYmVsdEggKiAwLjUpO1xuXG4gICAgLy8gNS4gUHVsc2luZyBSZWQgRWRnZSBXYXJuaW5nIEdsb3cgZm9yIFN0YXRpYyBCdXJzdHMhXG4gICAgaWYgKHRoaXMuc3RhdGljVGhyZWF0ICE9PSAnbm9uZScpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMTQpO1xuICAgICAgY29uc3QgZWRnZVkgPVxuICAgICAgICB0aGlzLnN0YXRpY1RocmVhdCA9PT0gJ3RvcCcgPyBMLmJlbHRZIC0gTC5iZWx0SCAqIDAuNSA6IEwuYmVsdFkgKyBMLmJlbHRIICogMC41O1xuICAgICAgY29uc3QgZGlyID0gdGhpcy5zdGF0aWNUaHJlYXQgPT09ICd0b3AnID8gLTEgOiAxO1xuXG4gICAgICBmb3IgKGxldCBsYXllciA9IDA7IGxheWVyIDwgMzsgbGF5ZXIrKykge1xuICAgICAgICBjb25zdCB0aGlja25lc3MgPSAxMCArIGxheWVyICogMTA7XG4gICAgICAgIGZnLmZpbGxTdHlsZSgweGZmMWU1NiwgKDAuMzQgLSBsYXllciAqIDAuMDkpICogcHVsc2UpO1xuICAgICAgICBmZy5maWxsUmVjdChcbiAgICAgICAgICBMLmJlbHRMZWZ0LFxuICAgICAgICAgIGRpciA8IDAgPyBlZGdlWSAtIHRoaWNrbmVzcyA6IGVkZ2VZLFxuICAgICAgICAgIEwuYmVsdFJpZ2h0IC0gTC5iZWx0TGVmdCxcbiAgICAgICAgICB0aGlja25lc3MsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICBmZy5saW5lU3R5bGUoMywgMHhmZjJlNjMsIDAuOTUgKiBwdWxzZSk7XG4gICAgICBmZy5saW5lQmV0d2VlbihMLmJlbHRMZWZ0LCBlZGdlWSwgTC5iZWx0UmlnaHQsIGVkZ2VZKTtcblxuICAgICAgLy8gQ291bnRkb3duIGJhciBhYm92ZS9iZWxvdyB0aHJlYXRlbmVkIGVkZ2VcbiAgICAgIGNvbnN0IHJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5zdGF0aWNXYXJuVGltZXIgLyBNYXRoLm1heCgwLjEsIHRoaXMuc3RhdGljV2FybkR1cmF0aW9uKSwgMCwgMSk7XG4gICAgICBmZy5maWxsU3R5bGUoMHhmZjJlNjMsIDAuOSk7XG4gICAgICBmZy5maWxsUmVjdChMLmJlbHRMZWZ0LCBlZGdlWSArIGRpciAqIDQsIChMLmJlbHRSaWdodCAtIEwuYmVsdExlZnQpICogcmF0aW8sIDQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRpY0ZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICBmZy5maWxsU3R5bGUoMHhmZjJlNjMsIHRoaXMuc3RhdGljRmxhc2hBbHBoYSAqIDAuNDUpO1xuICAgICAgZmcuZmlsbFJlY3QoTC5iZWx0TGVmdCwgTC5iZWx0WSAtIEwuYmVsdEggKiAwLjUsIEwuYmVsdFJpZ2h0IC0gTC5iZWx0TGVmdCwgTC5iZWx0SCk7XG4gICAgfVxuXG4gICAgLy8gNi4gQ2h1bmtpbmcgQnJhY2tldHMgd2l0aCBnbG93aW5nIGNvcm5lciBicmFja2V0cyAmIHNsb3QgZnJhbWVzXG4gICAgZm9yIChjb25zdCBiciBvZiB0aGlzLmJyYWNrZXRzKSB7XG4gICAgICBjb25zdCB4MCA9IGJyLnggLSBici53aWR0aCAqIDAuNTtcbiAgICAgIGNvbnN0IHkwID0gYnIueSAtIGJyLmhlaWdodCAqIDAuNTtcbiAgICAgIGNvbnN0IGdsb3cgPSAwLjU1ICsgYnIucHVsc2UgKiAwLjQ1O1xuXG4gICAgICBiZy5maWxsU3R5bGUoMHgwYzE2MzMsIDAuOSk7XG4gICAgICBiZy5maWxsUm91bmRlZFJlY3QoeDAsIHkwLCBici53aWR0aCwgYnIuaGVpZ2h0LCAxMik7XG5cbiAgICAgIC8vIEdsb3dpbmcgbmVvbiBbIF0gY2h1bmtpbmcgYnJhY2tldHMgb24gbGVmdCBhbmQgcmlnaHQgZWRnZXNcbiAgICAgIGZnLmxpbmVTdHlsZSgzLjUsIGJyLmJsdWVwcmludC5jb2xvciwgZ2xvdyk7XG4gICAgICBjb25zdCBjYXAgPSAxNjtcbiAgICAgIC8vIExlZnQgYnJhY2tldCAnWydcbiAgICAgIGZnLmJlZ2luUGF0aCgpO1xuICAgICAgZmcubW92ZVRvKHgwICsgY2FwLCB5MCk7XG4gICAgICBmZy5saW5lVG8oeDAsIHkwKTtcbiAgICAgIGZnLmxpbmVUbyh4MCwgeTAgKyBici5oZWlnaHQpO1xuICAgICAgZmcubGluZVRvKHgwICsgY2FwLCB5MCArIGJyLmhlaWdodCk7XG4gICAgICBmZy5zdHJva2VQYXRoKCk7XG4gICAgICAvLyBSaWdodCBicmFja2V0ICddJ1xuICAgICAgZmcuYmVnaW5QYXRoKCk7XG4gICAgICBmZy5tb3ZlVG8oeDAgKyBici53aWR0aCAtIGNhcCwgeTApO1xuICAgICAgZmcubGluZVRvKHgwICsgYnIud2lkdGgsIHkwKTtcbiAgICAgIGZnLmxpbmVUbyh4MCArIGJyLndpZHRoLCB5MCArIGJyLmhlaWdodCk7XG4gICAgICBmZy5saW5lVG8oeDAgKyBici53aWR0aCAtIGNhcCwgeTAgKyBici5oZWlnaHQpO1xuICAgICAgZmcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBUb2tlbiBzbG90cyBpbnNpZGUgdGhlIGJyYWNrZXRcbiAgICAgIGNvbnN0IG4gPSBici5ibHVlcHJpbnQudG9rZW5zLmxlbmd0aDtcbiAgICAgIGNvbnN0IHNsb3RHYXAgPSA4O1xuICAgICAgY29uc3Qgc2xvdFcgPSBNYXRoLm1pbig0NCwgKGJyLndpZHRoIC0gMjggLSBzbG90R2FwICogKG4gLSAxKSkgLyBuKTtcbiAgICAgIGNvbnN0IHNsb3RIID0gTWF0aC5taW4oNDAsIGJyLmhlaWdodCAqIDAuNDYpO1xuICAgICAgY29uc3QgdG90YWxTbG90c1cgPSBuICogc2xvdFcgKyAobiAtIDEpICogc2xvdEdhcDtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IGJyLnggLSB0b3RhbFNsb3RzVyAqIDAuNTtcbiAgICAgIGNvbnN0IHNsb3RZID0gYnIueSArIGJyLmhlaWdodCAqIDAuMTQgLSBzbG90SCAqIDAuNTtcblxuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPCBuOyBzKyspIHtcbiAgICAgICAgY29uc3Qgc3ggPSBzdGFydFggKyBzICogKHNsb3RXICsgc2xvdEdhcCk7XG4gICAgICAgIGNvbnN0IGZpbGxlZCA9IHMgPCBici5maWxsZWRDb3VudDtcbiAgICAgICAgY29uc3QgaXNOZXh0ID0gcyA9PT0gYnIuZmlsbGVkQ291bnQ7XG4gICAgICAgIGlmIChmaWxsZWQpIHtcbiAgICAgICAgICBmZy5maWxsU3R5bGUoYnIuYmx1ZXByaW50LmNvbG9yLCAwLjI2KTtcbiAgICAgICAgICBmZy5maWxsUm91bmRlZFJlY3Qoc3gsIHNsb3RZLCBzbG90Vywgc2xvdEgsIDcpO1xuICAgICAgICAgIGZnLmxpbmVTdHlsZSgyLCBici5ibHVlcHJpbnQuY29sb3IsIDAuOTUpO1xuICAgICAgICAgIGZnLnN0cm9rZVJvdW5kZWRSZWN0KHN4LCBzbG90WSwgc2xvdFcsIHNsb3RILCA3KTtcbiAgICAgICAgfSBlbHNlIGlmIChpc05leHQpIHtcbiAgICAgICAgICBjb25zdCBwID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNik7XG4gICAgICAgICAgZmcuZmlsbFN0eWxlKGJyLmJsdWVwcmludC5jb2xvciwgMC4wOCAqIHApO1xuICAgICAgICAgIGZnLmZpbGxSb3VuZGVkUmVjdChzeCwgc2xvdFksIHNsb3RXLCBzbG90SCwgNyk7XG4gICAgICAgICAgZmcubGluZVN0eWxlKDIsIGJyLmJsdWVwcmludC5jb2xvciwgMC44NSAqIHApO1xuICAgICAgICAgIGZnLnN0cm9rZVJvdW5kZWRSZWN0KHN4LCBzbG90WSwgc2xvdFcsIHNsb3RILCA3KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBmZy5saW5lU3R5bGUoMS41LCAweDNiNTI3NSwgMC42KTtcbiAgICAgICAgICBmZy5zdHJva2VSb3VuZGVkUmVjdChzeCwgc2xvdFksIHNsb3RXLCBzbG90SCwgNyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA3LiBMb25nLVRlcm0gTWVtb3J5IFZhdWx0IENhcmRzIHdpdGggbGl2ZSBFYmJpbmdoYXVzIEZvcmdldHRpbmcgQ3VydmUhXG4gICAgZm9yIChjb25zdCBjYXJkIG9mIHRoaXMubHRtQ2FyZHMpIHtcbiAgICAgIGNvbnN0IHgwID0gY2FyZC54IC0gY2FyZC53aWR0aCAqIDAuNTtcbiAgICAgIGNvbnN0IHkwID0gY2FyZC55IC0gY2FyZC5oZWlnaHQgKiAwLjU7XG4gICAgICBjb25zdCBuZWVkc1JldmlldyA9IGNhcmQucmV0ZW50aW9uIDwgNjU7XG4gICAgICBjb25zdCBwdWxzZSA9IG5lZWRzUmV2aWV3ID8gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogOCkgOiAxO1xuXG4gICAgICBiZy5maWxsU3R5bGUobmVlZHNSZXZpZXcgPyAweDI0MTAyYiA6IDB4MGYxYzNkLCAwLjkyKTtcbiAgICAgIGJnLmZpbGxSb3VuZGVkUmVjdCh4MCwgeTAsIGNhcmQud2lkdGgsIGNhcmQuaGVpZ2h0LCAxMCk7XG4gICAgICBmZy5saW5lU3R5bGUoXG4gICAgICAgIG5lZWRzUmV2aWV3ID8gMi41IDogMS41LFxuICAgICAgICBjYXJkLmZsYXNoID4gMCA/IDB4ZmZmZmZmIDogbmVlZHNSZXZpZXcgPyAweGZmNWZkMiA6IGNhcmQuY29sb3IsXG4gICAgICAgIG5lZWRzUmV2aWV3ID8gMC45ICogcHVsc2UgOiAwLjY1LFxuICAgICAgKTtcbiAgICAgIGZnLnN0cm9rZVJvdW5kZWRSZWN0KHgwLCB5MCwgY2FyZC53aWR0aCwgY2FyZC5oZWlnaHQsIDEwKTtcblxuICAgICAgLy8gRHJhdyBFYmJpbmdoYXVzIGV4cG9uZW50aWFsIGRlY2F5IGN1cnZlIGluc2lkZSB0aGUgY2FyZFxuICAgICAgY29uc3QgZ3ggPSB4MCArIDEwO1xuICAgICAgY29uc3QgZ3cgPSBjYXJkLndpZHRoIC0gMjA7XG4gICAgICBjb25zdCBneSA9IGNhcmQueSArIGNhcmQuaGVpZ2h0ICogMC4xNDtcbiAgICAgIGNvbnN0IGdoID0gY2FyZC5oZWlnaHQgKiAwLjM2O1xuXG4gICAgICAvLyBCYXNlbGluZVxuICAgICAgZmcubGluZVN0eWxlKDEsIDB4MzQ0ZTczLCAwLjY1KTtcbiAgICAgIGZnLmxpbmVCZXR3ZWVuKGd4LCBneSwgZ3ggKyBndywgZ3kpO1xuXG4gICAgICAvLyBDdXJ2ZSBzdHJva2U6IHkgPSBlXigtayAqIHUpIHdoZXJlIGsgZmxhdHRlbnMgd2l0aCByZXZpZXdDb3VudFxuICAgICAgY29uc3QgayA9IDIuNCAvICgxICsgY2FyZC5yZXZpZXdDb3VudCAqIDAuNTUpO1xuICAgICAgZmcubGluZVN0eWxlKDIsIG5lZWRzUmV2aWV3ID8gMHhmZmI4MDAgOiBjYXJkLmNvbG9yLCAwLjkpO1xuICAgICAgZmcuYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzdGVwcyA9IDE2O1xuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPD0gc3RlcHM7IHMrKykge1xuICAgICAgICBjb25zdCB1ID0gcyAvIHN0ZXBzO1xuICAgICAgICBjb25zdCBjdXJ2ZVZhbCA9IE1hdGguZXhwKC1rICogdSk7XG4gICAgICAgIGNvbnN0IHB4ID0gZ3ggKyB1ICogZ3c7XG4gICAgICAgIGNvbnN0IHB5ID0gZ3kgLSBjdXJ2ZVZhbCAqIGdoO1xuICAgICAgICBpZiAocyA9PT0gMCkgZmcubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgZmcubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBmZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIEN1cnJlbnQgcmV0ZW50aW9uIGRvdCBhbG9uZyB0aGUgY3VydmVcbiAgICAgIGNvbnN0IHByb2cgPSBQaGFzZXIuTWF0aC5DbGFtcCgxIC0gY2FyZC5yZXRlbnRpb24gLyAxMDAsIDAsIDEpO1xuICAgICAgY29uc3QgZG90WCA9IGd4ICsgcHJvZyAqIGd3O1xuICAgICAgY29uc3QgZG90WSA9IGd5IC0gKGNhcmQucmV0ZW50aW9uIC8gMTAwKSAqIGdoO1xuICAgICAgZmcuZmlsbFN0eWxlKG5lZWRzUmV2aWV3ID8gMHhmZjJlOTMgOiAweDIyZTU4YSwgMSk7XG4gICAgICBmZy5maWxsQ2lyY2xlKGRvdFgsIGRvdFksIDQuMik7XG4gICAgfVxuXG4gICAgLy8gOC4gVHV0b3JpYWwgaGlnaGxpZ2h0IHJpbmcgb24gdGhlIGZpcnN0IG1hdGNoaW5nIHRva2VuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIHRoaXMuYnJhY2tldHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgdGFyZ2V0VmFsID0gdGhpcy5icmFja2V0c1swXS5ibHVlcHJpbnQudG9rZW5zWzBdO1xuICAgICAgY29uc3QgdG9rID0gdGhpcy50b2tlbnMuZmluZCgodCkgPT4gIXQuaW5CdWZmZXIgJiYgdC52YWx1ZSA9PT0gdGFyZ2V0VmFsKTtcbiAgICAgIGlmICh0b2spIHtcbiAgICAgICAgY29uc3QgcCA9IDEgKyAwLjE4ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDgpO1xuICAgICAgICBmZy5saW5lU3R5bGUoMywgMHgwMGU1ZmYsIDAuOTUpO1xuICAgICAgICBmZy5zdHJva2VDaXJjbGUodG9rLngsIHRvay55LCAoTC50b2tlblJhZGl1cyArIDEwKSAqIHApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDkuIEZseWluZyBlbmNvZGluZyBvcmJzXG4gICAgZm9yIChjb25zdCBvcmIgb2YgdGhpcy5mbHlpbmdPcmJzKSB7XG4gICAgICBmZy5maWxsU3R5bGUob3JiLmNvbG9yLCAwLjM1KTtcbiAgICAgIGZnLmZpbGxDaXJjbGUob3JiLngsIG9yYi55LCAxMyk7XG4gICAgICBmZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOTUpO1xuICAgICAgZmcuZmlsbENpcmNsZShvcmIueCwgb3JiLnksIDUuNSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFN0YXRlU25hcHNob3QoKTogR2FtZUhhbmRsZVN0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBzdGFnZTogdGhpcy5zdGFnZU51bWJlcixcbiAgICAgIGNodW5rc0VuY29kZWQ6IHRoaXMudG90YWxDaHVua3NUaGlzUnVuLFxuICAgICAgcmV2aWV3c0NvbXBsZXRlZDogdGhpcy5yZXZpZXdzQ29tcGxldGVkLFxuICAgICAgYnVmZmVyQ291bnQ6IHRoaXMudG9rZW5zLmZpbHRlcigodCkgPT4gdC5pbkJ1ZmZlcikubGVuZ3RoLFxuICAgICAgYnVmZmVyQ2FwYWNpdHk6IHRoaXMubW9kcy5idWZmZXJDYXBhY2l0eSxcbiAgICAgIGFjdGl2ZVRva2VuczogdGhpcy50b2tlbnMubGVuZ3RoLFxuICAgICAgbHRtQ291bnQ6IHRoaXMubHRtQ2FyZHMubGVuZ3RoLFxuICAgICAgc3RhdGljVGhyZWF0OiB0aGlzLnN0YXRpY1RocmVhdCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmxheW91dD8udyAqIDAuNSB8fCAwKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmxheW91dD8uYmVsdFkgfHwgMCksXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBCcmFpbkJvb3N0LCBDb25jZXB0RW50cnksIENvbmNlcHRJZCwgU3RhZ2VEZWZpbml0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFbnRyeT4gPSB7XG4gIGNodW5raW5nOiB7XG4gICAgaWQ6ICdjaHVua2luZycsXG4gICAgYmFkZ2U6ICdNZW1vcnkgU2NpZW5jZSBcdTIwMjIgQ2h1bmtpbmcnLFxuICAgIGJhZGdlU3R5bGU6ICdjeWFuJyxcbiAgICB0aXRsZTogJ0dyb3VwaW5nIERhdGEgSW50byBDaHVua3MnLFxuICAgIGJvZHk6ICdZb3VyIGJyYWluIHN0cnVnZ2xlcyB0byBob2xkIDE2IHNlcGFyYXRlIGRpZ2l0cyBhdCBvbmNlLCBidXQgZ3JvdXBpbmcgdGhlbSBpbnRvIHNtYWxsLCBtZWFuaW5nZnVsIGJ1bmRsZXNcdTIwMTRjYWxsZWQgY2h1bmtzXHUyMDE0bGV0cyB5b3UgcmVtZW1iZXIgd2F5IG1vcmUgd2l0aCBsZXNzIGVmZm9ydCEnLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1Bob25lIG51bWJlcnMgd29yayB0aGUgc2FtZSB3YXk6IDU1NS0wMTktNDgyNiBpcyAzIGVhc3kgY2h1bmtzIGluc3RlYWQgb2YgMTAgbG9vc2UgZGlnaXRzLicsXG4gIH0sXG4gIHdvcmtpbmdfbWVtb3J5OiB7XG4gICAgaWQ6ICd3b3JraW5nX21lbW9yeScsXG4gICAgYmFkZ2U6ICdNZW1vcnkgU2NpZW5jZSBcdTIwMjIgN1x1MDBCMTIgTGltaXQnLFxuICAgIGJhZGdlU3R5bGU6ICdhbWJlcicsXG4gICAgdGl0bGU6ICdTaG9ydC1UZXJtIEJ1ZmZlciBMaW1pdCAoN1x1MDBCMTIpJyxcbiAgICBib2R5OiAnU2hvcnQtdGVybSB3b3JraW5nIG1lbW9yeSBjYW4gb25seSBob2xkIGFib3V0IDcgaXRlbXMgKGdpdmUgb3IgdGFrZSAyKSBhdCBhIHRpbWUuIFdoZW4gdW5idW5kbGVkIHRva2VucyBwaWxlIHVwIHBhc3QgdGhlIGxpbWl0LCBvbGRlciBpdGVtcyBzcGlsbCBvdXQgYW5kIGdldCBmb3Jnb3R0ZW4hJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdXaGVuIHN0dWR5aW5nLCBwYXVzZSBldmVyeSBmZXcgZmFjdHMgdG8gZ3JvdXAgdGhlbSBpbnRvIG5vdGVzIGluc3RlYWQgb2YgY3JhbW1pbmcgMTUgdGhpbmdzIGF0IG9uY2UuJyxcbiAgfSxcbiAgZm9yZ2V0dGluZ19jdXJ2ZToge1xuICAgIGlkOiAnZm9yZ2V0dGluZ19jdXJ2ZScsXG4gICAgYmFkZ2U6ICdNZW1vcnkgU2NpZW5jZSBcdTIwMjIgU3BhY2VkIFJldmlldycsXG4gICAgYmFkZ2VTdHlsZTogJ2N5YW4nLFxuICAgIHRpdGxlOiAnQmVhdGluZyB0aGUgRm9yZ2V0dGluZyBDdXJ2ZScsXG4gICAgYm9keTogJ1BzeWNob2xvZ2lzdCBIZXJtYW5uIEViYmluZ2hhdXMgZGlzY292ZXJlZCB0aGF0IG5ldyBtZW1vcmllcyBmYWRlIHF1aWNrbHkgdW5sZXNzIHlvdSByZXZpZXcgdGhlbS4gVGFwIGFueSBMb25nLVRlcm0gVmF1bHQgY2FyZCB3aGVuIGl0cyBjdXJ2ZSBkaXBzIHRvIHJlZnJlc2ggaXRcdTIwMTRlYWNoIHJldmlldyBtYWtlcyB0aGUgbWVtb3J5IGZhZGUgc2xvd2VyIScsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnUmV2aWV3aW5nIGZsYXNoY2FyZHMgZm9yIDUgbWludXRlcyB0b2RheSwgdG9tb3Jyb3csIGFuZCBuZXh0IHdlZWsgYmVhdHMgY3JhbW1pbmcgZm9yIDIgaG91cnMgcmlnaHQgYmVmb3JlIGEgdGVzdC4nLFxuICB9LFxuICBzdGF0aWNfYnVyc3RzOiB7XG4gICAgaWQ6ICdzdGF0aWNfYnVyc3RzJyxcbiAgICBiYWRnZTogJ0xhYiBIYXphcmQgXHUyMDIyIFN0YXRpYyBCdXJzdHMnLFxuICAgIGJhZGdlU3R5bGU6ICdtYWdlbnRhJyxcbiAgICB0aXRsZTogJ0Rpc3RyYWN0aW9ucyAmIFN0YXRpYyBCdXJzdHMnLFxuICAgIGJvZHk6ICdTdWRkZW4gaW50ZXJydXB0aW9ucyBzY3JhbWJsZSBpbmZvcm1hdGlvbiBiZWZvcmUgeW91IGNhbiBlbmNvZGUgaXQuIFdhdGNoIGZvciBwdWxzaW5nIHJlZCBlZGdlIHdhcm5pbmdzIG9uIHRoZSBjb252ZXlvclx1MjAxNHRhcCB0aGUgZ2xvd2luZyBTaGllbGQgRW1pdHRlciAob3IgcHJlc3MgU1BBQ0UpIHRvIGJsb2NrIHN0YXRpYyBiZWZvcmUgaXQgc2NyYW1ibGVzIGxvb3NlIHRva2VucyEnLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1NpbGVuY2luZyBwaG9uZSBub3RpZmljYXRpb25zIGR1cmluZyBob21ld29yayBhY3RzIGp1c3QgbGlrZSBhIHJlYWwtbGlmZSBzdGF0aWMgc2hpZWxkIGZvciB5b3VyIGZvY3VzLicsXG4gIH0sXG4gIGF0dGVudGlvbl9maWx0ZXI6IHtcbiAgICBpZDogJ2F0dGVudGlvbl9maWx0ZXInLFxuICAgIGJhZGdlOiAnU2Vuc29yeSBSZWdpc3RlciBcdTIwMjIgRmlsdGVyaW5nJyxcbiAgICBiYWRnZVN0eWxlOiAnYW1iZXInLFxuICAgIHRpdGxlOiAnVXNpbmcgWW91ciBBdHRlbnRpb24gRmlsdGVyJyxcbiAgICBib2R5OiAnWW91ciBzZW5zZXMgdGFrZSBpbiBzaWdodHMgYW5kIHNvdW5kcyBldmVyeSBzZWNvbmQsIGluY2x1ZGluZyBqdW5rIG5vaXNlLiBSZWQtdGludGVkIHN0YXRpYyB0b2tlbnMgKCNAISkgd2FzdGUgcHJlY2lvdXMgYnVmZmVyIHNsb3RzXHUyMDE0dGFwIHRoZW0gdG8gemFwIHRoZW0gYXdheSBiZWZvcmUgdGhleSBlbnRlciB3b3JraW5nIG1lbW9yeSEnLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1NraW1taW5nIGhlYWRpbmdzIGFuZCBoaWdobGlnaHRpbmcga2V5IHRlcm1zIGhlbHBzIHlvdXIgYXR0ZW50aW9uIGZpbHRlciBpZ25vcmUgZmlsbGVyIGRldGFpbHMuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTVEFHRVM6IFN0YWdlRGVmaW5pdGlvbltdID0gW1xuICB7XG4gICAgc3RhZ2VOdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdQaG9uZSAmIFBJTiBDaHVua2luZycsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ0V2ZXJ5ZGF5IExpZmUgU2tpbGw6IFR1cm5pbmcgMTYgbG9vc2UgZGlnaXRzIGludG8gNCBlYXN5IG51bWJlciBjaHVua3MnLFxuICAgIGNvbnZleW9yU3BlZWQ6IDc0LFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuNTUsXG4gICAgZW5hYmxlU3RhdGljQnVyc3RzOiBmYWxzZSxcbiAgICBzdGF0aWNJbnRlcnZhbDogMTgsXG4gICAgZW5hYmxlRGlzdHJhY3RvcnM6IGZhbHNlLFxuICAgIGRpc3RyYWN0b3JDaGFuY2U6IDAsXG4gICAgZGVjYXlSYXRlTXVsdGlwbGllcjogMC43MixcbiAgICBjaHVua3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwaG9uZV9hcmVhJyxcbiAgICAgICAgdG9rZW5zOiBbJzUnLCAnNScsICc1J10sXG4gICAgICAgIGxhYmVsOiAnNTU1JyxcbiAgICAgICAgc3Rvcnk6ICc1NTUgXHUyMDIyIExvY2FsIEFyZWEgQ29kZScsXG4gICAgICAgIGNvbG9yOiAweDAwZTVmZixcbiAgICAgICAgaGV4Q29sb3I6ICcjMDBlNWZmJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGhvbmVfbWlkJyxcbiAgICAgICAgdG9rZW5zOiBbJzAnLCAnMScsICc5J10sXG4gICAgICAgIGxhYmVsOiAnMDE5JyxcbiAgICAgICAgc3Rvcnk6ICcwMTkgXHUyMDIyIFByZWZpeCBFeGNoYW5nZScsXG4gICAgICAgIGNvbG9yOiAweGZmYjgwMCxcbiAgICAgICAgaGV4Q29sb3I6ICcjZmZiODAwJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGhvbmVfZW5kJyxcbiAgICAgICAgdG9rZW5zOiBbJzQnLCAnOCcsICcyJywgJzYnXSxcbiAgICAgICAgbGFiZWw6ICc0ODI2JyxcbiAgICAgICAgc3Rvcnk6ICc0ODI2IFx1MjAyMiBIb21lIExpbmUgUElOJyxcbiAgICAgICAgY29sb3I6IDB4MjJlNThhLFxuICAgICAgICBoZXhDb2xvcjogJyMyMmU1OGEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd5ZWFyX25vdycsXG4gICAgICAgIHRva2VuczogWycyJywgJzAnLCAnMicsICc2J10sXG4gICAgICAgIGxhYmVsOiAnMjAyNicsXG4gICAgICAgIHN0b3J5OiAnMjAyNiBcdTIwMjIgQ3VycmVudCBMYWIgWWVhcicsXG4gICAgICAgIGNvbG9yOiAweGZmNWZkMixcbiAgICAgICAgaGV4Q29sb3I6ICcjZmY1ZmQyJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHN0YWdlTnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnSGlzdG9yeSBUaW1lbGluZScsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1NvY2lhbCBTdHVkaWVzOiBBbmNob3JpbmcgMTYgZGlnaXRzIHRvIGZhbW91cyBtaWxlc3RvbmUgeWVhcnMnLFxuICAgIGNvbnZleW9yU3BlZWQ6IDg0LFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuNCxcbiAgICBlbmFibGVTdGF0aWNCdXJzdHM6IHRydWUsXG4gICAgc3RhdGljSW50ZXJ2YWw6IDE0LFxuICAgIGVuYWJsZURpc3RyYWN0b3JzOiBmYWxzZSxcbiAgICBkaXN0cmFjdG9yQ2hhbmNlOiAwLFxuICAgIGRlY2F5UmF0ZU11bHRpcGxpZXI6IDAuOSxcbiAgICBjaHVua3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoaXN0XzE3NzYnLFxuICAgICAgICB0b2tlbnM6IFsnMScsICc3JywgJzcnLCAnNiddLFxuICAgICAgICBsYWJlbDogJzE3NzYnLFxuICAgICAgICBzdG9yeTogJzE3NzYgXHUyMDIyIERlY2xhcmF0aW9uIFNpZ25lZCcsXG4gICAgICAgIGNvbG9yOiAweDAwZTVmZixcbiAgICAgICAgaGV4Q29sb3I6ICcjMDBlNWZmJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGlzdF8xOTY5JyxcbiAgICAgICAgdG9rZW5zOiBbJzEnLCAnOScsICc2JywgJzknXSxcbiAgICAgICAgbGFiZWw6ICcxOTY5JyxcbiAgICAgICAgc3Rvcnk6ICcxOTY5IFx1MjAyMiBGaXJzdCBNb29uIExhbmRpbmcnLFxuICAgICAgICBjb2xvcjogMHhmZmI4MDAsXG4gICAgICAgIGhleENvbG9yOiAnI2ZmYjgwMCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hpc3RfMjAwMScsXG4gICAgICAgIHRva2VuczogWycyJywgJzAnLCAnMCcsICcxJ10sXG4gICAgICAgIGxhYmVsOiAnMjAwMScsXG4gICAgICAgIHN0b3J5OiAnMjAwMSBcdTIwMjIgU3BhY2UgU3RhdGlvbiBFcmEnLFxuICAgICAgICBjb2xvcjogMHgyMmU1OGEsXG4gICAgICAgIGhleENvbG9yOiAnIzIyZTU4YScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hpc3RfMjAyNicsXG4gICAgICAgIHRva2VuczogWycyJywgJzAnLCAnMicsICc2J10sXG4gICAgICAgIGxhYmVsOiAnMjAyNicsXG4gICAgICAgIHN0b3J5OiAnMjAyNiBcdTIwMjIgTmV4dC1HZW4gTWFycyBNaXNzaW9uJyxcbiAgICAgICAgY29sb3I6IDB4ZmY1ZmQyLFxuICAgICAgICBoZXhDb2xvcjogJyNmZjVmZDInLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgc3RhZ2VOdW1iZXI6IDMsXG4gICAgdGl0bGU6ICdTY2llbmNlIExhYiBGb3JtdWxhcycsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1NURU0gU3R1ZHk6IENodW5raW5nIGF0b21zIGFuZCBtb2xlY3VsZXMgaW50byB2aXZpZCBzY2llbmNlIGNvbmNlcHRzJyxcbiAgICBjb252ZXlvclNwZWVkOiA5MixcbiAgICBzcGF3bkludGVydmFsOiAxLjMyLFxuICAgIGVuYWJsZVN0YXRpY0J1cnN0czogdHJ1ZSxcbiAgICBzdGF0aWNJbnRlcnZhbDogMTIuNSxcbiAgICBlbmFibGVEaXN0cmFjdG9yczogZmFsc2UsXG4gICAgZGlzdHJhY3RvckNoYW5jZTogMCxcbiAgICBkZWNheVJhdGVNdWx0aXBsaWVyOiAxLjA1LFxuICAgIGNodW5rczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3NjaV9oMm8nLFxuICAgICAgICB0b2tlbnM6IFsnSCcsICcyJywgJ08nXSxcbiAgICAgICAgbGFiZWw6ICdIMk8nLFxuICAgICAgICBzdG9yeTogJ0gyTyBcdTIwMjIgTGlxdWlkIFdhdGVyIE1vbGVjdWxlJyxcbiAgICAgICAgY29sb3I6IDB4MDBlNWZmLFxuICAgICAgICBoZXhDb2xvcjogJyMwMGU1ZmYnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzY2lfY28yJyxcbiAgICAgICAgdG9rZW5zOiBbJ0MnLCAnTycsICcyJ10sXG4gICAgICAgIGxhYmVsOiAnQ08yJyxcbiAgICAgICAgc3Rvcnk6ICdDTzIgXHUyMDIyIFBsYW50cyBCcmVhdGhlIEl0IEluJyxcbiAgICAgICAgY29sb3I6IDB4MjJlNThhLFxuICAgICAgICBoZXhDb2xvcjogJyMyMmU1OGEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzY2lfZG5hJyxcbiAgICAgICAgdG9rZW5zOiBbJ0QnLCAnTicsICdBJ10sXG4gICAgICAgIGxhYmVsOiAnRE5BJyxcbiAgICAgICAgc3Rvcnk6ICdETkEgXHUyMDIyIEdlbmV0aWMgQmx1ZXByaW50JyxcbiAgICAgICAgY29sb3I6IDB4ZmY1ZmQyLFxuICAgICAgICBoZXhDb2xvcjogJyNmZjVmZDInLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzY2lfYXRwJyxcbiAgICAgICAgdG9rZW5zOiBbJ0EnLCAnVCcsICdQJ10sXG4gICAgICAgIGxhYmVsOiAnQVRQJyxcbiAgICAgICAgc3Rvcnk6ICdBVFAgXHUyMDIyIENlbGx1bGFyIEVuZXJneSBGdWVsJyxcbiAgICAgICAgY29sb3I6IDB4ZmZiODAwLFxuICAgICAgICBoZXhDb2xvcjogJyNmZmI4MDAnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgc3RhZ2VOdW1iZXI6IDQsXG4gICAgdGl0bGU6ICdWb2NhYnVsYXJ5IFJvb3QgQnVpbGRlcicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ0xhbmd1YWdlIEFydHM6IEZpbHRlcmluZyBkaXN0cmFjdGlvbnMgd2hpbGUgY2h1bmtpbmcgR3JlZWsgJiBMYXRpbiByb290cycsXG4gICAgY29udmV5b3JTcGVlZDogMTAwLFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuMjIsXG4gICAgZW5hYmxlU3RhdGljQnVyc3RzOiB0cnVlLFxuICAgIHN0YXRpY0ludGVydmFsOiAxMS41LFxuICAgIGVuYWJsZURpc3RyYWN0b3JzOiB0cnVlLFxuICAgIGRpc3RyYWN0b3JDaGFuY2U6IDAuMixcbiAgICBkZWNheVJhdGVNdWx0aXBsaWVyOiAxLjE1LFxuICAgIGNodW5rczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3ZvY19iaW8nLFxuICAgICAgICB0b2tlbnM6IFsnQicsICdJJywgJ08nXSxcbiAgICAgICAgbGFiZWw6ICdCSU8nLFxuICAgICAgICBzdG9yeTogJ0JJTyBcdTIwMjIgTWVhbnMgXCJMaWZlXCIgKEJpb2xvZ3kpJyxcbiAgICAgICAgY29sb3I6IDB4MjJlNThhLFxuICAgICAgICBoZXhDb2xvcjogJyMyMmU1OGEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd2b2NfZ2VvJyxcbiAgICAgICAgdG9rZW5zOiBbJ0cnLCAnRScsICdPJ10sXG4gICAgICAgIGxhYmVsOiAnR0VPJyxcbiAgICAgICAgc3Rvcnk6ICdHRU8gXHUyMDIyIE1lYW5zIFwiRWFydGhcIiAoR2VvbG9neSknLFxuICAgICAgICBjb2xvcjogMHhmZmI4MDAsXG4gICAgICAgIGhleENvbG9yOiAnI2ZmYjgwMCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ZvY19hc3QnLFxuICAgICAgICB0b2tlbnM6IFsnQScsICdTJywgJ1QnLCAnUiddLFxuICAgICAgICBsYWJlbDogJ0FTVFInLFxuICAgICAgICBzdG9yeTogJ0FTVFIgXHUyMDIyIE1lYW5zIFwiU3RhclwiIChBc3Ryb25vbXkpJyxcbiAgICAgICAgY29sb3I6IDB4MDBlNWZmLFxuICAgICAgICBoZXhDb2xvcjogJyMwMGU1ZmYnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd2b2NfZWNvJyxcbiAgICAgICAgdG9rZW5zOiBbJ0UnLCAnQycsICdPJ10sXG4gICAgICAgIGxhYmVsOiAnRUNPJyxcbiAgICAgICAgc3Rvcnk6ICdFQ08gXHUyMDIyIE1lYW5zIFwiSGFiaXRhdFwiIChFY29sb2d5KScsXG4gICAgICAgIGNvbG9yOiAweGZmNWZkMixcbiAgICAgICAgaGV4Q29sb3I6ICcjZmY1ZmQyJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHN0YWdlTnVtYmVyOiA1LFxuICAgIHRpdGxlOiAnTWFzdGVyIFN0dWR5IFBpcGVsaW5lJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnRnVsbCBXb3JrZmxvdzogQ29tYmluaW5nIGRhdGVzLCBmb3JtdWxhcyAmIHNwYWNlZCByZXRyaWV2YWwgdW5kZXIgcHJlc3N1cmUnLFxuICAgIGNvbnZleW9yU3BlZWQ6IDExMCxcbiAgICBzcGF3bkludGVydmFsOiAxLjEyLFxuICAgIGVuYWJsZVN0YXRpY0J1cnN0czogdHJ1ZSxcbiAgICBzdGF0aWNJbnRlcnZhbDogMTAuNSxcbiAgICBlbmFibGVEaXN0cmFjdG9yczogdHJ1ZSxcbiAgICBkaXN0cmFjdG9yQ2hhbmNlOiAwLjI0LFxuICAgIGRlY2F5UmF0ZU11bHRpcGxpZXI6IDEuMjUsXG4gICAgY2h1bmtzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWFzXzE5NjknLFxuICAgICAgICB0b2tlbnM6IFsnMScsICc5JywgJzYnLCAnOSddLFxuICAgICAgICBsYWJlbDogJzE5NjknLFxuICAgICAgICBzdG9yeTogJzE5NjkgXHUyMDIyIEFwb2xsbyBNb29uIExhbmRpbmcnLFxuICAgICAgICBjb2xvcjogMHgwMGU1ZmYsXG4gICAgICAgIGhleENvbG9yOiAnIzAwZTVmZicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21hc19hdG9tJyxcbiAgICAgICAgdG9rZW5zOiBbJ0EnLCAnVCcsICdPJywgJ00nXSxcbiAgICAgICAgbGFiZWw6ICdBVE9NJyxcbiAgICAgICAgc3Rvcnk6ICdBVE9NIFx1MjAyMiBCdWlsZGluZyBCbG9jayBvZiBNYXR0ZXInLFxuICAgICAgICBjb2xvcjogMHhmZmI4MDAsXG4gICAgICAgIGhleENvbG9yOiAnI2ZmYjgwMCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21hc19jZWxsJyxcbiAgICAgICAgdG9rZW5zOiBbJ0MnLCAnRScsICdMJywgJ0wnXSxcbiAgICAgICAgbGFiZWw6ICdDRUxMJyxcbiAgICAgICAgc3Rvcnk6ICdDRUxMIFx1MjAyMiBCYXNpYyBVbml0IG9mIExpZmUnLFxuICAgICAgICBjb2xvcjogMHgyMmU1OGEsXG4gICAgICAgIGhleENvbG9yOiAnIzIyZTU4YScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21hc18yMDI2JyxcbiAgICAgICAgdG9rZW5zOiBbJzInLCAnMCcsICcyJywgJzYnXSxcbiAgICAgICAgbGFiZWw6ICcyMDI2JyxcbiAgICAgICAgc3Rvcnk6ICcyMDI2IFx1MjAyMiBGdXR1cmUgTGFiIE1pbGVzdG9uZScsXG4gICAgICAgIGNvbG9yOiAweGZmNWZkMixcbiAgICAgICAgaGV4Q29sb3I6ICcjZmY1ZmQyJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBCUkFJTl9CT09TVFM6IEJyYWluQm9vc3RbXSA9IFtcbiAge1xuICAgIGlkOiAnYnVmZmVyX3BsdXMnLFxuICAgIHRhZzogJ1dvcmtpbmcgTWVtb3J5JyxcbiAgICBuYW1lOiAnRXhwYW5kZWQgQnVmZmVyICgrMiknLFxuICAgIGRlc2NyaXB0aW9uOiAnUmFpc2VzIHlvdXIgU2hvcnQtVGVybSBCdWZmZXIgY2FwYWNpdHkgYnkgKzIgc2xvdHMgKHRvd2FyZCB0aGUgdG9wIG9mIDdcdTAwQjEyKS4nLFxuICAgIGFwcGx5OiAobSkgPT4ge1xuICAgICAgbS5idWZmZXJDYXBhY2l0eSA9IE1hdGgubWluKDExLCBtLmJ1ZmZlckNhcGFjaXR5ICsgMik7XG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbW5lbW9uaWNfYW5jaG9yJyxcbiAgICB0YWc6ICdMb25nLVRlcm0gTWVtb3J5JyxcbiAgICBuYW1lOiAnTW5lbW9uaWMgU3RvcmllcyAoLTI4JSBEZWNheSknLFxuICAgIGRlc2NyaXB0aW9uOiAnTGlua3MgY2h1bmtzIHRvIHZpdmlkIG1lbnRhbCBpbWFnZXMgc28geW91ciBFYmJpbmdoYXVzIGZvcmdldHRpbmcgY3VydmUgc2xvd3MgZG93bi4nLFxuICAgIGFwcGx5OiAobSkgPT4ge1xuICAgICAgbS5kZWNheU11bHRpcGxpZXIgKj0gMC43MjtcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYWxtX2NvbnZleW9yJyxcbiAgICB0YWc6ICdQYWNpbmcgQ29udHJvbCcsXG4gICAgbmFtZTogJ0ZvY3VzIFBhY2UgKC0xOCUgQmVsdCBTcGVlZCknLFxuICAgIGRlc2NyaXB0aW9uOiAnU2xvd3MgdGhlIHNlbnNvcnkgY29udmV5b3IgYmVsdCBzbyB5b3UgaGF2ZSBleHRyYSB0aW1lIHRvIHNvcnQgYW5kIGJ1bmRsZSB0b2tlbnMuJyxcbiAgICBhcHBseTogKG0pID0+IHtcbiAgICAgIG0uY29udmV5b3JTbG93RmFjdG9yICo9IDAuODI7XG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RhdGljX2RhbXBlbmVyJyxcbiAgICB0YWc6ICdEaXN0cmFjdGlvbiBEZWZlbnNlJyxcbiAgICBuYW1lOiAnU3RhdGljIERhbXBlbmVyICgrMS41cyBBbGVydCknLFxuICAgIGRlc2NyaXB0aW9uOiAnRXh0ZW5kcyByZWQgZWRnZSB3YXJuaW5nIHRpbWUgYmVmb3JlIFN0YXRpYyBCdXJzdHMgc3RyaWtlIHRoZSBjb252ZXlvci4nLFxuICAgIGFwcGx5OiAobSkgPT4ge1xuICAgICAgbS5zdGF0aWNXYXJuaW5nQm9udXMgKz0gMS41O1xuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2F1dG9fZmlsdGVyJyxcbiAgICB0YWc6ICdBdHRlbnRpb24gRmlsdGVyJyxcbiAgICBuYW1lOiAnU21hcnQgTm9pc2UgRmlsdGVyJyxcbiAgICBkZXNjcmlwdGlvbjogJ0F1dG9tYXRpY2FsbHkgemFwcyBkaXN0cmFjdG9yICgjQCEpIHRva2VucyBoYWxmd2F5IGRvd24gdGhlIGJlbHQgZm9yIGJvbnVzIHBvaW50cy4nLFxuICAgIGFwcGx5OiAobSkgPT4ge1xuICAgICAgbS5hdXRvRmlsdGVyRGlzdHJhY3RvcnMgPSB0cnVlO1xuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlZXBfZW5jb2RlJyxcbiAgICB0YWc6ICdNYXN0ZXJ5IEJvbnVzJyxcbiAgICBuYW1lOiAnRGVlcCBFbmNvZGluZyAoKzI1JSBTY29yZSknLFxuICAgIGRlc2NyaXB0aW9uOiAnRWFybnMgMjUlIG1vcmUgcG9pbnRzIG9uIGV2ZXJ5IGNodW5rIGVuY29kZWQgYW5kIHNwYWNlZCByZXZpZXcgY29tcGxldGVkLicsXG4gICAgYXBwbHk6IChtKSA9PiB7XG4gICAgICBtLnNjb3JlTXVsdGlwbGllciAqPSAxLjI1O1xuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U3RhZ2VGb3JOdW1iZXIoc3RhZ2VOdW06IG51bWJlcik6IFN0YWdlRGVmaW5pdGlvbiB7XG4gIGNvbnN0IGlkeCA9IChzdGFnZU51bSAtIDEpICUgU1RBR0VTLmxlbmd0aDtcbiAgY29uc3QgYmFzZSA9IFNUQUdFU1tpZHhdO1xuICBjb25zdCBsb29wID0gTWF0aC5mbG9vcigoc3RhZ2VOdW0gLSAxKSAvIFNUQUdFUy5sZW5ndGgpO1xuICBpZiAobG9vcCA9PT0gMCkgcmV0dXJuIGJhc2U7XG4gIHJldHVybiB7XG4gICAgLi4uYmFzZSxcbiAgICBzdGFnZU51bWJlcjogc3RhZ2VOdW0sXG4gICAgdGl0bGU6IGAke2Jhc2UudGl0bGV9IChDeWNsZSAke2xvb3AgKyAxfSlgLFxuICAgIGNvbnZleW9yU3BlZWQ6IGJhc2UuY29udmV5b3JTcGVlZCArIGxvb3AgKiAxNCxcbiAgICBzcGF3bkludGVydmFsOiBNYXRoLm1heCgwLjg1LCBiYXNlLnNwYXduSW50ZXJ2YWwgLSBsb29wICogMC4xKSxcbiAgICBlbmFibGVTdGF0aWNCdXJzdHM6IHRydWUsXG4gICAgc3RhdGljSW50ZXJ2YWw6IE1hdGgubWF4KDgsIGJhc2Uuc3RhdGljSW50ZXJ2YWwgLSBsb29wICogMS4yKSxcbiAgICBlbmFibGVEaXN0cmFjdG9yczogdHJ1ZSxcbiAgICBkaXN0cmFjdG9yQ2hhbmNlOiBNYXRoLm1pbigwLjMyLCBiYXNlLmRpc3RyYWN0b3JDaGFuY2UgKyAwLjA4ICogbG9vcCksXG4gICAgZGVjYXlSYXRlTXVsdGlwbGllcjogYmFzZS5kZWNheVJhdGVNdWx0aXBsaWVyICsgbG9vcCAqIDAuMTUsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENvbmNlcHRJZCwgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2NodW5rX2VuY29kZV9sYWJfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGhpZ2hlc3RTdGFnZTogMSxcbiAgdG90YWxDaHVua3NFbmNvZGVkOiAwLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZExhYlNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSwgc2VlbkNvbmNlcHRzOiBbXSB9O1xuICB9XG4gIGNvbnN0IHNlZW4gPSBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpXG4gICAgPyAocmF3LnNlZW5Db25jZXB0cy5maWx0ZXIoKGMpOiBjIGlzIENvbmNlcHRJZCA9PiB0eXBlb2YgYyA9PT0gJ3N0cmluZycpIGFzIENvbmNlcHRJZFtdKVxuICAgIDogW107XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuaGlnaFNjb3JlKSkgOiAwLFxuICAgIGhpZ2hlc3RTdGFnZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0U3RhZ2UpID8gTWF0aC5tYXgoMSwgTnVtYmVyKHJhdy5oaWdoZXN0U3RhZ2UpKSA6IDEsXG4gICAgdG90YWxDaHVua3NFbmNvZGVkOiBOdW1iZXIuaXNGaW5pdGUocmF3LnRvdGFsQ2h1bmtzRW5jb2RlZClcbiAgICAgID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy50b3RhbENodW5rc0VuY29kZWQpKVxuICAgICAgOiAwLFxuICAgIHNlZW5Db25jZXB0czogc2VlbixcbiAgICB0dXRvcmlhbENvbXBsZXRlZDogQm9vbGVhbihyYXcudHV0b3JpYWxDb21wbGV0ZWQpLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcGVyc2lzdExhYlNhdmUoZGF0YTogU2F2ZURhdGEpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGF0dGFjaExhYkF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiBnZXRTbmFwc2hvdCgpIH0pLCB7XG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAga2V5OiBTQVZFX0tFWSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHsgQnJhaW5Cb29zdCwgQ29uY2VwdEVudHJ5LCBTYXZlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBPdmVybGF5Q2FsbGJhY2tzIHtcbiAgb25TdGFydDogKHdpdGhUdXRvcmlhbDogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25Db25jZXB0RGlzbWlzczogKCkgPT4gdm9pZDtcbiAgb25Cb29zdFNlbGVjdDogKGJvb3N0OiBCcmFpbkJvb3N0KSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmV0dXJuVGl0bGU6ICgpID0+IHZvaWQ7XG4gIG9uU2tpcFR1dG9yaWFsOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uVWlDbGljazogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIExhYk92ZXJsYXlzIHtcbiAgcHJpdmF0ZSB0aXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJvb3N0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdhbWVvdmVyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGF1ZGlvQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0UmVwbGF5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0T2tCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlc3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG1lbnVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHR1dFNraXBCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY2FsbGJhY2tzOiBPdmVybGF5Q2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogT3ZlcmxheUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy50aXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5jb25jZXB0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1vdmVybGF5JykhO1xuICAgIHRoaXMuYm9vc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib29zdC1vdmVybGF5JykhO1xuICAgIHRoaXMuZ2FtZW92ZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykhO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1iYW5uZXInKSE7XG5cbiAgICB0aGlzLmF1ZGlvQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ZGlvLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50dXRSZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuY29uY2VwdE9rQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5yZXN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5tZW51QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tZW51JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50dXRTa2lwQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydChmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnR1dFJlcGxheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydCh0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY29uY2VwdE9rQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhpZGVDb25jZXB0KCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbmNlcHREaXNtaXNzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tZW51QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJldHVyblRpdGxlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnR1dFNraXBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2tpcFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmF1ZGlvQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZUxhYmVsKG11dGVkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNldFJlYWR5KHJlYWR5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9ICFyZWFkeTtcbiAgICB0aGlzLnN0YXJ0QnRuLnRleHRDb250ZW50ID0gcmVhZHkgPyAnU1RBUlQgTEFCJyA6ICdMT0FESU5HIExBQi4uLic7XG4gIH1cblxuICBzZXRNdXRlTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU0ZYOiBPRkYnIDogJ1NGWDogT04nO1xuICB9XG5cbiAgdXBkYXRlVGl0bGVTdGF0cyhzYXZlOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IGJlc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LXNjb3JlJyk7XG4gICAgY29uc3QgY2h1bmtzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtdG90YWwtY2h1bmtzJyk7XG4gICAgaWYgKGJlc3RFbCkgYmVzdEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHNhdmUuaGlnaFNjb3JlKTtcbiAgICBpZiAoY2h1bmtzRWwpIGNodW5rc0VsLnRleHRDb250ZW50ID0gU3RyaW5nKHNhdmUudG90YWxDaHVua3NFbmNvZGVkKTtcbiAgfVxuXG4gIHNob3dUaXRsZShzYXZlOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMudXBkYXRlVGl0bGVTdGF0cyhzYXZlKTtcbiAgICB0aGlzLnRpdGxlRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb25jZXB0RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5ib29zdEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2FtZW92ZXJFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlQWxsTW9kYWxzKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJvb3N0RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5nYW1lb3ZlckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0NvbmNlcHQoY29uY2VwdDogQ29uY2VwdEVudHJ5KTogdm9pZCB7XG4gICAgY29uc3QgYmFkZ2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJhZGdlJykhO1xuICAgIGNvbnN0IHRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgICBjb25zdCBib2R5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5JykhO1xuICAgIGNvbnN0IHRpcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGlwJykhO1xuXG4gICAgYmFkZ2VFbC50ZXh0Q29udGVudCA9IGNvbmNlcHQuYmFkZ2U7XG4gICAgYmFkZ2VFbC5jbGFzc05hbWUgPSAnbGFiLWJhZGdlJztcbiAgICBpZiAoY29uY2VwdC5iYWRnZVN0eWxlID09PSAnYW1iZXInKSBiYWRnZUVsLmNsYXNzTGlzdC5hZGQoJ2FtYmVyJyk7XG4gICAgaWYgKGNvbmNlcHQuYmFkZ2VTdHlsZSA9PT0gJ21hZ2VudGEnKSBiYWRnZUVsLmNsYXNzTGlzdC5hZGQoJ21hZ2VudGEnKTtcblxuICAgIHRpdGxlRWwudGV4dENvbnRlbnQgPSBjb25jZXB0LnRpdGxlO1xuICAgIGJvZHlFbC50ZXh0Q29udGVudCA9IGNvbmNlcHQuYm9keTtcbiAgICB0aXBFbC50ZXh0Q29udGVudCA9IGNvbmNlcHQucmVhbExpZmVUaXA7XG5cbiAgICB0aGlzLmNvbmNlcHRFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVDb25jZXB0KCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0JyYWluQm9vc3RzKHN0YWdlTnVtOiBudW1iZXIsIHN0YWdlVGl0bGU6IHN0cmluZywgY2hvaWNlczogQnJhaW5Cb29zdFtdKTogdm9pZCB7XG4gICAgY29uc3QgYmFkZ2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib29zdC1iYWRnZScpITtcbiAgICBjb25zdCB0aXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvb3N0LXRpdGxlJykhO1xuICAgIGNvbnN0IGdyaWRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib29zdC1ncmlkJykhO1xuXG4gICAgYmFkZ2VFbC50ZXh0Q29udGVudCA9IGBTdGFnZSAke3N0YWdlTnVtfSBDbGVhciBcdTIwMjIgQnJhaW4gQm9vc3RgO1xuICAgIHRpdGxlRWwudGV4dENvbnRlbnQgPSBgJHtzdGFnZVRpdGxlfSBNYXN0ZXJlZCFgO1xuICAgIGdyaWRFbC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgYm9vc3Qgb2YgY2hvaWNlcykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdib29zdC1jYXJkJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwiYm9vc3QtdGFnXCI+JHtib29zdC50YWd9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImJvb3N0LW5hbWVcIj4ke2Jvb3N0Lm5hbWV9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImJvb3N0LWRlc2NcIj4ke2Jvb3N0LmRlc2NyaXB0aW9ufTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgICB0aGlzLmJvb3N0RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQm9vc3RTZWxlY3QoYm9vc3QpO1xuICAgICAgfSk7XG4gICAgICBncmlkRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLmJvb3N0RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93VHV0b3JpYWxCYW5uZXIoc3RlcE51bTogbnVtYmVyLCB0b3RhbFN0ZXBzOiBudW1iZXIsIHRleHQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGxibCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC1sYWJlbCcpITtcbiAgICBjb25zdCB0eHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGV4dCcpITtcbiAgICBsYmwudGV4dENvbnRlbnQgPSBgVFVUT1JJQUwgJHtzdGVwTnVtfS8ke3RvdGFsU3RlcHN9YDtcbiAgICB0eHQudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVUdXRvcmlhbEJhbm5lcigpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93R2FtZU92ZXIocGFyYW1zOiB7XG4gICAgdmljdG9yeTogYm9vbGVhbjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGNodW5rczogbnVtYmVyO1xuICAgIHJldmlld3M6IG51bWJlcjtcbiAgICBzdGFnZTogbnVtYmVyO1xuICAgIGlzTmV3QmVzdDogYm9vbGVhbjtcbiAgfSk6IHZvaWQge1xuICAgIGNvbnN0IGJhZGdlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItYmFkZ2UnKSE7XG4gICAgY29uc3QgdGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci10aXRsZScpITtcbiAgICBjb25zdCBzdWJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1zdWJ0aXRsZScpITtcbiAgICBjb25zdCBzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykhO1xuICAgIGNvbnN0IGNodW5rc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWNodW5rcycpITtcbiAgICBjb25zdCByZXZpZXdzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tcmV2aWV3cycpITtcbiAgICBjb25zdCB0YWtlYXdheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXRha2Vhd2F5JykhO1xuXG4gICAgYmFkZ2VFbC5jbGFzc05hbWUgPSAnbGFiLWJhZGdlJztcbiAgICBpZiAocGFyYW1zLnZpY3RvcnkpIHtcbiAgICAgIGJhZGdlRWwudGV4dENvbnRlbnQgPSAnTWVtb3J5IE1hc3RlcnknO1xuICAgICAgdGl0bGVFbC50ZXh0Q29udGVudCA9ICdQSVBFTElORSBPUFRJTUlaRUQhJztcbiAgICB9IGVsc2Uge1xuICAgICAgYmFkZ2VFbC5jbGFzc0xpc3QuYWRkKCdtYWdlbnRhJyk7XG4gICAgICBiYWRnZUVsLnRleHRDb250ZW50ID0gJ1Nob3J0LVRlcm0gQnVmZmVyIE92ZXJsb2FkJztcbiAgICAgIHRpdGxlRWwudGV4dENvbnRlbnQgPSAnQlVGRkVSIE9WRVJGTE9XJztcbiAgICB9XG5cbiAgICBzdWJFbC50ZXh0Q29udGVudCA9IHBhcmFtcy5pc05ld0Jlc3RcbiAgICAgID8gYE5ldyBIaWdoIFNjb3JlIG9uIFN0YWdlICR7cGFyYW1zLnN0YWdlfSEgWW91ciBlbmNvZGluZyBwaXBlbGluZSBpcyBnZXR0aW5nIHNoYXJwZXIuYFxuICAgICAgOiBgUmVhY2hlZCBTdGFnZSAke3BhcmFtcy5zdGFnZX0uIEtlZXAgY2h1bmtpbmcgZWFybHkgYW5kIHJldmlld2luZyBMb25nLVRlcm0gVmF1bHQgY2FyZHMhYDtcblxuICAgIHNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcocGFyYW1zLnNjb3JlKTtcbiAgICBjaHVua3NFbC50ZXh0Q29udGVudCA9IFN0cmluZyhwYXJhbXMuY2h1bmtzKTtcbiAgICByZXZpZXdzRWwudGV4dENvbnRlbnQgPSBTdHJpbmcocGFyYW1zLnJldmlld3MpO1xuXG4gICAgdGFrZWF3YXlFbC50ZXh0Q29udGVudCA9XG4gICAgICBwYXJhbXMucmV2aWV3cyA+IDBcbiAgICAgICAgPyBgWW91IGNvbXBsZXRlZCAke3BhcmFtcy5yZXZpZXdzfSBzcGFjZWQgcmV2aWV3JHtwYXJhbXMucmV2aWV3cyA9PT0gMSA/ICcnIDogJ3MnfSEgRWFjaCByZXZpZXcgZmxhdHRlbnMgdGhlIEViYmluZ2hhdXMgZm9yZ2V0dGluZyBjdXJ2ZSBzbyBtZW1vcmllcyBzdGljayBsb25nZXIuYFxuICAgICAgICA6ICdUcnkgdGFwcGluZyBMb25nLVRlcm0gVmF1bHQgY2FyZHMgd2hlbiB0aGVpciBjdXJ2ZXMgZGlwIGJlbG93IDY1JVx1MjAxNHNwYWNlZCByZXRyaWV2YWwgbG9ja3MgbWVtb3JpZXMgaW4hJztcblxuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdhbWVvdmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVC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R0FBRyxFQUFFO0FBQUEsUUFDdkI7QUFBQSxNQUVKO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLFlBQUksQ0FBQyxTQUFVO0FBQ2YsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsbUJBQVMsZUFBZSxFQUFFO0FBQUEsUUFDNUI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sa0JBQVUsVUFBVTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTO0FBQ1Asa0JBQVUsV0FBVztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxVQUFVLGVBQWUsT0FBTztBQUM5QixrQkFBVSxhQUFhLFlBQVk7QUFBQSxNQUNyQztBQUFBLE1BQ0EsdUJBQXVCO0FBQ3JCLGtCQUFVLHFCQUFxQjtBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
