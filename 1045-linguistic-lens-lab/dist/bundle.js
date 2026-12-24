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

  // ../tmp/pf-build-phaser-shim-zcfz67/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-zcfz67/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var LabAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "linguistic_lens_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/lab_bgm.mp3",
        click: "assets/audio/click.wav",
        correct: "assets/audio/correct.wav",
        streak: "assets/audio/streak.wav",
        wrong: "assets/audio/wrong.wav",
        tick: "assets/audio/tick.wav",
        unlock: "assets/audio/unlock.wav",
        whoosh: "assets/audio/whoosh.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playClick() {
      this.mgr.unlock();
      this.mgr.playSfx("click", { volume: 0.55, jitter: 0.04 });
    }
    playCorrect(streak) {
      this.mgr.unlock();
      if (streak >= 3) {
        this.mgr.playSfx("streak", { volume: 0.68, rate: Math.min(1.22, 1 + (streak - 3) * 0.04) });
      } else {
        this.mgr.playSfx("correct", { volume: 0.62, rate: 1 + streak * 0.03 });
      }
    }
    playWrong() {
      this.mgr.unlock();
      this.mgr.playSfx("wrong", { volume: 0.6 });
    }
    playTick() {
      this.mgr.playSfx("tick", { volume: 0.32, minGapMs: 850 });
    }
    playUnlock() {
      this.mgr.unlock();
      this.mgr.playSfx("unlock", { volume: 0.72 });
    }
    playWhoosh() {
      this.mgr.playSfx("whoosh", { volume: 0.45, jitter: 0.06 });
    }
    toggleMute() {
      this.mgr.unlock();
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var labAudio = new LabAudio();

  // src/scenes/LabArenaScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/experiments.ts
  var COLOR_CATEGORIES = [
    {
      id: "goluboy",
      label: "SKY BLUE",
      sublabel: "Goluboy",
      hex: "#57d4ff",
      colorInt: 5756159,
      slot: 0
    },
    {
      id: "siniy",
      label: "DEEP BLUE",
      sublabel: "Siniy",
      hex: "#1c4ed8",
      colorInt: 1855192,
      slot: 1
    },
    {
      id: "emerald",
      label: "EMERALD",
      sublabel: "Green",
      hex: "#1fd689",
      colorInt: 2086537,
      slot: 2
    },
    {
      id: "violet",
      label: "VIOLET",
      sublabel: "Purple",
      hex: "#9354ff",
      colorInt: 9655551,
      slot: 3
    }
  ];
  var GLOSSARY_ENTRIES = [
    {
      term: "Psycholinguistics",
      def: "The science of how our brains learn, understand, and use language in everyday life."
    },
    {
      term: "Linguistic Relativity (Sapir-Whorf)",
      def: "The idea that the words in your language can gently nudge what your brain notices faster\u2014like a spotlight, NOT a prison!"
    },
    {
      term: "Color Boundary (Goluboy vs. Siniy)",
      def: "Russian uses two basic everyday words for light blue (goluboy) and dark blue (siniy). Speakers still see the exact same rainbow as English speakers, but they spot that light/dark border milliseconds faster."
    },
    {
      term: "Cardinal Directions (Absolute Frame)",
      def: 'Using fixed compass points (North, South, East, West) instead of "left" or "right"\u2014just like speakers of Guugu Yimithirr in Australia.'
    },
    {
      term: "Reaction Time (ms)",
      def: "How many milliseconds (thousandths of a second) it takes your brain to spot a match and respond."
    }
  ];
  var LEVEL_META = {
    1: {
      name: "Lab 1: Color Boundary Lab",
      shortTitle: "LAB 1 \u2022 COLOR",
      durationSec: 45,
      subtitle: "Russian Light Blue (Goluboy) vs. Dark Blue (Siniy) speed trials"
    },
    2: {
      name: "Lab 2: Cardinal Compass Lab",
      shortTitle: "LAB 2 \u2022 COMPASS",
      durationSec: 50,
      subtitle: "Guugu Yimithirr rotating North / South / East / West mental compass"
    },
    3: {
      name: "Lab 3: Myth vs. Nudge Reality Check",
      shortTitle: "LAB 3 \u2022 REALITY",
      durationSec: 60,
      subtitle: "Combined color + compass trials plus real-world science verdict"
    }
  };
  var LEVEL_BRIEFINGS = {
    1: {
      tag: "LEVEL 1 \u2022 COLOR BOUNDARY EXPERIMENT",
      title: "Goluboy vs. Siniy: Splitting Blue",
      body: 'In English, sky blue and navy blue are both called "blue." In Russian, light blue (goluboy) and dark blue (siniy) are two separate everyday color words! Match each glowing center swatch to its color-wheel wedge as fast as you can.',
      glossaryTerm: "Plain-Language Term: Color Boundary",
      glossaryDef: "The dividing line where one color name ends and another begins. Naming a boundary helps your brain sort edge shades a tiny fraction of a second faster!",
      realWorld: "In a famous 2007 Stanford/MIT study, Russian speakers were ~124 ms faster than English speakers when spotting shades across the light/dark blue border\u2014yet both groups saw every shade clearly.",
      buttonLabel: "START COLOR LAB"
    },
    2: {
      tag: "LEVEL 2 \u2022 CARDINAL COMPASS EXPERIMENT",
      title: "Guugu Yimithirr: Your Mental Compass",
      body: 'Most English speakers say "turn left" or "to your right." Speakers of Guugu Yimithirr (an Indigenous Australian language) use fixed compass directions\u2014North, South, East, and West\u2014even indoors! Track the rotating red North needle and tap the true cardinal direction.',
      glossaryTerm: "Plain-Language Term: Absolute Direction",
      glossaryDef: "Describing location using fixed compass points (N/S/E/W) that stay true to the Earth even when your body turns around.",
      realWorld: "Practising cardinal directions builds a sharp mental map\u2014great for hiking, reading maps, and navigating new neighborhoods!",
      buttonLabel: "START COMPASS LAB"
    },
    3: {
      tag: "LEVEL 3 \u2022 COMBINED REALITY CHECK",
      title: "Myth vs. Gentle Nudge",
      body: 'Ready for the full psycholinguistics test? You will switch rapidly between Color Boundaries, Rotating Compass trials, and quick "Myth or Nudge?" science claims to separate sci-fi language myths from real brain habits.',
      glossaryTerm: "Plain-Language Term: Strong vs. Weak Sapir-Whorf",
      glossaryDef: 'Strong ("language traps your mind") = MYTH. Weak ("language gently nudges attention & speed") = REAL SCIENCE!',
      realWorld: "After this final run, you will unlock your complete Lab Report comparing your own reaction times in milliseconds.",
      buttonLabel: "BEGIN FINAL LAB"
    }
  };
  var MID_LEVEL_RULES = {
    boundaryEdge: {
      tag: "NEW RULE UNLOCKED \u2022 BOUNDARY-EDGE BLUES",
      title: "Watch the Light / Dark Blue Border!",
      body: "Next up: trickier shades right near the border between Sky Blue (goluboy) and Deep Blue (siniy). Notice how having two clear labels nudges your eyes to focus on lightness!",
      glossaryTerm: "Why does this matter?",
      glossaryDef: "You can still see both shades without Russian words\u2014language just acts like a quick highlighter for your attention.",
      realWorld: "Tip: Lightning-fast answers under 1.2 seconds build your Streak Multiplier up to x5!",
      buttonLabel: "CONTINUE LAB"
    },
    mentalCompass: {
      tag: "NEW RULE UNLOCKED \u2022 MENTAL COMPASS MODE",
      title: "Only North Stays Labeled!",
      body: "Just like real-world compass navigators, E, S, and W will now dim into compass ticks while the red North (N) needle stays bright. Use North to figure out East (clockwise), South (opposite), and West!",
      glossaryTerm: "Quick Memory Trick",
      glossaryDef: "Going clockwise from North: Never (N) Eat (E) Soggy (S) Waffles (W)!",
      realWorld: "Real-World Skill: Pilots, sailors, and hikers orient from a single North reference just like this.",
      buttonLabel: "ACTIVATE COMPASS MODE"
    }
  };
  var CORE_SWATCHES = [
    { category: "goluboy", hex: "#6be0ff", colorInt: 7069951, swatchName: "Bright Sky" },
    { category: "goluboy", hex: "#7ce8ff", colorInt: 8186111, swatchName: "Glacier Mist" },
    { category: "siniy", hex: "#1438b8", colorInt: 1325240, swatchName: "Midnight Cobalt" },
    { category: "siniy", hex: "#1e40af", colorInt: 1982639, swatchName: "Royal Navy" },
    { category: "emerald", hex: "#22d98a", colorInt: 2283914, swatchName: "Mint Emerald" },
    { category: "emerald", hex: "#16a34a", colorInt: 1483594, swatchName: "Forest Leaf" },
    { category: "violet", hex: "#9b5cff", colorInt: 10181887, swatchName: "Bright Violet" },
    { category: "violet", hex: "#7c3aed", colorInt: 8141549, swatchName: "Iris Purple" }
  ];
  var BOUNDARY_BLUE_SWATCHES = [
    { category: "goluboy", hex: "#4ecbff", colorInt: 5164031, swatchName: "Border Sky (Goluboy)" },
    { category: "goluboy", hex: "#5fd4f8", colorInt: 6280440, swatchName: "Light Azure (Goluboy)" },
    { category: "goluboy", hex: "#63d8ff", colorInt: 6543615, swatchName: "Clear Cyan (Goluboy)" },
    { category: "siniy", hex: "#1d4ed8", colorInt: 1920728, swatchName: "Deep Cobalt (Siniy)" },
    { category: "siniy", hex: "#1e3a9a", colorInt: 1981082, swatchName: "Indigo Ink (Siniy)" },
    { category: "siniy", hex: "#2346c4", colorInt: 2311876, swatchName: "Border Navy (Siniy)" }
  ];
  var MYTH_CARDS = [
    {
      kind: "myth",
      statement: 'Claim: "English speakers literally CANNOT see the difference between light blue and dark blue because English has one word for blue."',
      correctAnswer: "myth",
      explanation: "MYTH! Human eyes see the exact same colors regardless of language. Vocabulary only nudges how fast your brain groups and reacts to a boundary.",
      realWorldTip: "Language is a spotlight for attention, not a blindfold!"
    },
    {
      kind: "myth",
      statement: `Claim: "Speaking a language that uses North/South/East/West every day measurably sharpens a person's internal sense of direction."`,
      correctAnswer: "nudge",
      explanation: "REAL NUDGE! Psycholinguistics studies show Guugu Yimithirr speakers stay remarkably oriented even indoors, because their daily grammar practices compass tracking.",
      realWorldTip: "Daily language habits train your brain like a gentle workout."
    },
    {
      kind: "myth",
      statement: 'Claim: "If a language has no single word for an idea, its speakers are completely trapped and unable to think that thought."',
      correctAnswer: "myth",
      explanation: 'MYTH! That exaggerated "language traps thought" idea fails scientific tests\u2014people easily describe new ideas using phrases or borrow words.',
      realWorldTip: "That is why modern science supports gentle linguistic nudges, not mind traps!"
    }
  ];
  function pick(arr, indexSeed) {
    return arr[indexSeed % arr.length];
  }
  function buildLevelTrials(levelId) {
    if (levelId === 1) {
      const trials2 = [];
      const coreOrder = [0, 2, 4, 6, 1, 3];
      for (let i = 0; i < coreOrder.length; i++) {
        const sw = pick(CORE_SWATCHES, coreOrder[i]);
        trials2.push({
          kind: "color",
          category: sw.category,
          hex: sw.hex,
          colorInt: sw.colorInt,
          swatchName: sw.swatchName,
          isBoundaryEdge: false,
          prompt: "Sort the center swatch into its color wedge!"
        });
      }
      const edgeOrder = [0, 3, 1, 4, 2, 5];
      for (let i = 0; i < edgeOrder.length; i++) {
        const sw = pick(BOUNDARY_BLUE_SWATCHES, edgeOrder[i]);
        trials2.push({
          kind: "color",
          category: sw.category,
          hex: sw.hex,
          colorInt: sw.colorInt,
          swatchName: sw.swatchName,
          isBoundaryEdge: true,
          prompt: "Boundary-Edge Blue! Sky Blue (Goluboy) or Deep Blue (Siniy)?"
        });
      }
      return trials2;
    }
    if (levelId === 2) {
      const dirs = ["N", "E", "S", "W"];
      const rotations = [0, 90, 180, 270, 90, 270, 0, 180, 90, 270, 180, 90];
      const targetSeq = ["N", "E", "S", "W", "N", "W", "E", "S", "W", "N", "E", "S"];
      const trials2 = [];
      for (let i = 0; i < 12; i++) {
        const targetDir = targetSeq[i] ?? dirs[i % 4];
        const mental = i >= 6;
        const fullName = targetDir === "N" ? "NORTH" : targetDir === "E" ? "EAST" : targetDir === "S" ? "SOUTH" : "WEST";
        trials2.push({
          kind: "compass",
          targetDir,
          northAngleDeg: rotations[i],
          mentalCompassMode: mental,
          prompt: mental ? `Mental Compass! Locate TRUE ${fullName} using the red N needle!` : `Compass Rotated! Tap TRUE ${fullName} (${targetDir})!`
        });
      }
      return trials2;
    }
    const trials = [
      {
        kind: "color",
        ...BOUNDARY_BLUE_SWATCHES[0],
        isBoundaryEdge: true,
        prompt: "Color Check: Sky Blue (Goluboy) or Deep Blue (Siniy)?"
      },
      {
        kind: "compass",
        targetDir: "E",
        northAngleDeg: 90,
        mentalCompassMode: false,
        prompt: "Compass Switch! Tap TRUE EAST!"
      },
      {
        kind: "color",
        ...BOUNDARY_BLUE_SWATCHES[3],
        isBoundaryEdge: true,
        prompt: "Color Check: Sort this blue boundary shade!"
      },
      MYTH_CARDS[0],
      {
        kind: "compass",
        targetDir: "W",
        northAngleDeg: 180,
        mentalCompassMode: true,
        prompt: "Mental Compass! Find TRUE WEST from red N!"
      },
      {
        kind: "color",
        ...CORE_SWATCHES[4],
        isBoundaryEdge: false,
        prompt: "Color Check: Sort the center swatch!"
      },
      {
        kind: "color",
        ...BOUNDARY_BLUE_SWATCHES[1],
        isBoundaryEdge: true,
        prompt: "Boundary-Edge Blue! Goluboy or Siniy?"
      },
      MYTH_CARDS[1],
      {
        kind: "compass",
        targetDir: "S",
        northAngleDeg: 270,
        mentalCompassMode: true,
        prompt: "Mental Compass! Find TRUE SOUTH!"
      },
      {
        kind: "color",
        ...BOUNDARY_BLUE_SWATCHES[4],
        isBoundaryEdge: true,
        prompt: "Boundary-Edge Blue! Goluboy or Siniy?"
      },
      {
        kind: "compass",
        targetDir: "N",
        northAngleDeg: 180,
        mentalCompassMode: true,
        prompt: "Mental Compass! Pinpoint TRUE NORTH!"
      },
      {
        kind: "color",
        ...CORE_SWATCHES[6],
        isBoundaryEdge: false,
        prompt: "Final Speed Sort! Match the center color!"
      },
      MYTH_CARDS[2]
    ];
    return trials;
  }
  function getSlotCardinals(northAngleDeg) {
    const northSlot = northAngleDeg / 90 % 4;
    const order = ["N", "E", "S", "W"];
    const result = ["N", "E", "S", "W"];
    for (let i = 0; i < 4; i++) {
      const slot = (northSlot + i) % 4;
      result[slot] = order[i];
    }
    return result;
  }

  // src/storage.ts
  var SAVE_KEY = "linguistic_lens_lab_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    unlockedLevel: 1,
    completedTutorial: false,
    bestLevelScores: {},
    bestAvgMs: null
  };
  var currentSave = { ...DEFAULT_SAVE, bestLevelScores: {} };
  async function hydrateSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      currentSave = { ...DEFAULT_SAVE, bestLevelScores: {} };
      return currentSave;
    }
    const unlocked = raw.unlockedLevel === 3 ? 3 : raw.unlockedLevel === 2 ? 2 : 1;
    currentSave = {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      unlockedLevel: unlocked,
      completedTutorial: Boolean(raw.completedTutorial),
      bestLevelScores: raw.bestLevelScores && typeof raw.bestLevelScores === "object" ? { ...raw.bestLevelScores } : {},
      bestAvgMs: raw.bestAvgMs !== null && Number.isFinite(raw.bestAvgMs) && Number(raw.bestAvgMs) > 0 ? Number(raw.bestAvgMs) : null
    };
    return currentSave;
  }
  function getSave() {
    return currentSave;
  }
  async function markTutorialComplete() {
    if (currentSave.completedTutorial) return;
    currentSave.completedTutorial = true;
    await saveState(SAVE_KEY, currentSave);
  }
  async function recordLevelProgress(levelId, score, avgMs, passed) {
    const key = String(levelId);
    const prevBest = currentSave.bestLevelScores[key] ?? 0;
    if (score > prevBest) {
      currentSave.bestLevelScores[key] = score;
    }
    const totalBest = (currentSave.bestLevelScores["1"] ?? 0) + (currentSave.bestLevelScores["2"] ?? 0) + (currentSave.bestLevelScores["3"] ?? 0);
    currentSave.highScore = Math.max(currentSave.highScore, score, totalBest);
    if (avgMs > 0 && (currentSave.bestAvgMs === null || avgMs < currentSave.bestAvgMs)) {
      currentSave.bestAvgMs = Math.round(avgMs);
    }
    if (passed && levelId === 1 && currentSave.unlockedLevel < 2) {
      currentSave.unlockedLevel = 2;
    } else if (passed && levelId === 2 && currentSave.unlockedLevel < 3) {
      currentSave.unlockedLevel = 3;
    }
    await saveState(SAVE_KEY, currentSave);
  }
  function setupAutoSave() {
    return registerAutoSave(() => currentSave, {
      intervalMs: 15e3,
      key: SAVE_KEY
    });
  }

  // src/scenes/LabArenaScene.ts
  var LabArenaScene = class extends import_phaser.default.Scene {
    overlay;
    // Core game state
    screenState = "title";
    levelId = 1;
    trials = [];
    trialIndex = 0;
    results = [];
    score = 0;
    lives = 3;
    streak = 0;
    maxStreak = 0;
    timeRemainingSec = 45;
    trialElapsedMs = 0;
    paused = false;
    pendingBriefingKind = null;
    shownBoundaryRule = false;
    shownMentalCompassRule = false;
    lastTickSecond = -1;
    // Tutorial state
    tutorialStep = 0;
    // 0: intro color, 1: intro compass, 2: ready
    tutorialWaitingInput = false;
    // Visual layers
    bgGraphics;
    radarGraphics;
    arenaGraphics;
    fxGraphics;
    titleEmblem;
    centerContainer;
    centerSwatchGfx;
    centerMainText;
    centerSubText;
    pads = [];
    // Layout geometry
    cx = 640;
    cy = 360;
    arenaRadius = 210;
    padRadius = 62;
    isCoarse = false;
    // Animation state
    radarSweepRad = 0;
    compassCurrentRad = 0;
    compassTargetRad = 0;
    pulseRingAlpha = 0;
    pulseRingRadius = 0;
    pulseRingColor = 3728127;
    particles = [];
    feedbackCooldownMs = 0;
    lastGamepadButtons = [];
    resizeHandler;
    constructor() {
      super({ key: "LabArenaScene" });
    }
    setOverlay(overlay) {
      this.overlay = overlay;
    }
    preload() {
      if (!this.textures.exists("lab_emblem")) {
        this.load.image("lab_emblem", "assets/sprites/lab_emblem.png");
      }
    }
    create() {
      this.screenState = "title";
      this.paused = false;
      this.particles = [];
      this.pads = [];
      this.isCoarse = Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
      this.bgGraphics = this.add.graphics().setDepth(0);
      this.radarGraphics = this.add.graphics().setDepth(2);
      this.arenaGraphics = this.add.graphics().setDepth(5);
      this.fxGraphics = this.add.graphics().setDepth(25);
      this.titleEmblem = this.add.image(this.cx, this.cy, "lab_emblem").setDepth(6).setAlpha(0.24);
      this.centerContainer = this.add.container(this.cx, this.cy).setDepth(15).setVisible(false);
      this.centerSwatchGfx = this.add.graphics();
      this.centerMainText = this.add.text(0, -6, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "26px",
        color: "#ffffff",
        align: "center"
      }).setOrigin(0.5);
      this.centerSubText = this.add.text(0, 22, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#dbeafe",
        align: "center"
      }).setOrigin(0.5);
      this.centerContainer.add([this.centerSwatchGfx, this.centerMainText, this.centerSubText]);
      const keyHints = ["W / \u2191", "D / \u2192", "S / \u2193", "A / \u2190"];
      for (let i = 0; i < 4; i++) {
        const slot = i;
        const container = this.add.container(0, 0).setDepth(12).setVisible(false);
        const bg = this.add.graphics();
        const mainText = this.add.text(0, -8, "", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "18px",
          color: "#ffffff",
          align: "center"
        }).setOrigin(0.5);
        const subText = this.add.text(0, 12, "", {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "13px",
          color: "#dbeafe",
          align: "center"
        }).setOrigin(0.5);
        const keyText = this.add.text(0, 30, keyHints[slot], {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#93c5fd",
          align: "center"
        }).setOrigin(0.5);
        const hitZone = this.add.zone(0, 0, 130, 130).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => {
          labAudio.unlockAndStartBgm();
          this.handleSlotInput(slot);
        });
        hitZone.on("pointerover", () => {
          if (this.screenState === "playing" || this.screenState === "tutorial") {
            this.tweens.add({ targets: container, scale: 1.07, duration: 90, ease: "Quad.easeOut" });
          }
        });
        hitZone.on("pointerout", () => {
          this.tweens.add({ targets: container, scale: 1, duration: 90, ease: "Quad.easeOut" });
        });
        container.add([bg, mainText, subText, keyText, hitZone]);
        this.pads.push({
          slot,
          container,
          bg,
          mainText,
          subText,
          keyText,
          hitZone,
          accentColor: 3728127,
          baseX: 0,
          baseY: 0,
          radius: this.padRadius
        });
      }
      this.input.keyboard?.on("keydown", (ev) => {
        if (this.paused) return;
        if (this.screenState !== "playing" && this.screenState !== "tutorial") return;
        const k = ev.key.toLowerCase();
        if (k === "arrowup" || k === "w" || k === "1") {
          ev.preventDefault();
          labAudio.unlockAndStartBgm();
          this.handleSlotInput(0);
        } else if (k === "arrowright" || k === "d" || k === "2") {
          ev.preventDefault();
          labAudio.unlockAndStartBgm();
          this.handleSlotInput(1);
        } else if (k === "arrowdown" || k === "s" || k === "3") {
          ev.preventDefault();
          labAudio.unlockAndStartBgm();
          this.handleSlotInput(2);
        } else if (k === "arrowleft" || k === "a" || k === "4") {
          ev.preventDefault();
          labAudio.unlockAndStartBgm();
          this.handleSlotInput(3);
        }
      });
      this.layoutArena(this.scale.width, this.scale.height);
      this.resizeHandler = (size) => {
        this.layoutArena(size.width, size.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
    }
    layoutArena(w, h) {
      this.cx = w * 0.5;
      const isTut = this.screenState === "tutorial";
      const isShortLandscape = h <= 460;
      const isNarrowPortrait = w <= 680 && h > 460;
      const topReserve = isShortLandscape ? 68 : isNarrowPortrait ? isTut ? 112 : 164 : isTut ? 74 : 124;
      const bottomReserve = isTut ? isShortLandscape ? 130 : 190 : isShortLandscape ? 14 : 48;
      const usableH = Math.max(160, h - topReserve - bottomReserve);
      const usableW = Math.max(240, w - 32);
      const minDim = Math.min(usableW, usableH);
      this.cy = topReserve + usableH * 0.5;
      this.arenaRadius = import_phaser.default.Math.Clamp(minDim * 0.34, 86, 215);
      this.padRadius = import_phaser.default.Math.Clamp(this.arenaRadius * 0.31, 34, 66);
      const emblemSize = import_phaser.default.Math.Clamp(minDim * 0.72, 180, 420);
      this.titleEmblem.setPosition(w * 0.5, h * 0.5).setDisplaySize(emblemSize, emblemSize);
      this.centerContainer.setPosition(this.cx, this.cy);
      const offsets = [
        [0, -this.arenaRadius],
        [this.arenaRadius, 0],
        [0, this.arenaRadius],
        [-this.arenaRadius, 0]
      ];
      for (let i = 0; i < 4; i++) {
        const p = this.pads[i];
        p.baseX = this.cx + offsets[i][0];
        p.baseY = this.cy + offsets[i][1];
        p.radius = this.padRadius;
        p.container.setPosition(p.baseX, p.baseY);
        const hitSize = Math.max(88, this.padRadius * 2.15);
        p.hitZone.setSize(hitSize, hitSize);
        p.mainText.setFontSize(this.padRadius < 50 ? "14px" : "17px");
        p.subText.setFontSize(this.padRadius < 50 ? "11px" : "13px");
        p.keyText.setVisible(!this.isCoarse && this.padRadius >= 46);
        p.keyText.setY(this.padRadius * 0.54);
      }
      this.redrawStaticBackdrop(w, h);
      this.refreshCurrentTrialVisuals();
    }
    redrawStaticBackdrop(w, h) {
      this.bgGraphics.clear();
      this.bgGraphics.fillStyle(725796, 1);
      this.bgGraphics.fillRect(0, 0, w, h);
      this.bgGraphics.lineStyle(1, 1847638, 0.35);
      const step = 44;
      for (let x = this.cx % step; x < w; x += step) {
        this.bgGraphics.lineBetween(x, 0, x, h);
      }
      for (let y = this.cy % step; y < h; y += step) {
        this.bgGraphics.lineBetween(0, y, w, y);
      }
    }
    // ---- PUBLIC FLOW METHODS ----
    enterTitle() {
      this.screenState = "title";
      this.paused = false;
      this.centerContainer.setVisible(false);
      this.pads.forEach((p) => p.container.setVisible(false));
      this.titleEmblem.setVisible(true).setAlpha(0.24);
      this.overlay.showTitle();
    }
    startInteractiveTutorial() {
      this.screenState = "tutorial";
      this.paused = false;
      this.tutorialStep = 0;
      this.score = 0;
      this.streak = 0;
      this.titleEmblem.setVisible(false);
      this.layoutArena(this.scale.width, this.scale.height);
      this.setupTutorialStep(0);
    }
    setupTutorialStep(step) {
      this.tutorialStep = step;
      this.tutorialWaitingInput = step === 0 || step === 1;
      if (step === 0) {
        this.centerContainer.setVisible(true);
        this.pads.forEach((p) => p.container.setVisible(true));
        const demoColor = {
          kind: "color",
          category: "goluboy",
          hex: "#6be0ff",
          colorInt: 7069951,
          swatchName: "Sky Blue",
          isBoundaryEdge: false,
          prompt: "Tutorial: Match Sky Blue (Goluboy) at the TOP!"
        };
        this.trials = [demoColor];
        this.trialIndex = 0;
        this.refreshCurrentTrialVisuals();
        this.overlay.updateHud({
          levelLabel: "TUTORIAL",
          trialIndex: 0,
          totalTrials: 2,
          score: 0,
          streak: 0,
          multiplier: 1,
          timeRemainingSec: 99,
          missionText: demoColor.prompt
        });
        this.overlay.showTutorialBanner({
          stepLabel: "INTERACTIVE TUTORIAL \u2022 STEP 1 OF 3",
          text: 'Welcome, Experimenter! In psycholinguistics (the study of language & the brain), we measure reaction speed. Tap the TOP "SKY BLUE (Goluboy)" wedge\u2014or press W / \u2191\u2014to sort the glowing center color!',
          actionHint: this.isCoarse ? "Tap SKY BLUE (Top) to continue" : "Click SKY BLUE (Top) or press W / \u2191",
          showNextBtn: false
        });
      } else if (step === 1) {
        this.centerContainer.setVisible(true);
        this.pads.forEach((p) => p.container.setVisible(true));
        const demoCompass = {
          kind: "compass",
          targetDir: "N",
          northAngleDeg: 90,
          mentalCompassMode: false,
          prompt: "Tutorial: Compass rotated! Tap TRUE NORTH (Right)!"
        };
        this.trials = [demoCompass];
        this.trialIndex = 0;
        this.compassTargetRad = import_phaser.default.Math.DegToRad(90);
        labAudio.playWhoosh();
        this.refreshCurrentTrialVisuals();
        this.overlay.updateHud({
          levelLabel: "TUTORIAL",
          trialIndex: 1,
          totalTrials: 2,
          score: 100,
          streak: 1,
          multiplier: 1,
          timeRemainingSec: 99,
          missionText: demoCompass.prompt
        });
        this.overlay.showTutorialBanner({
          stepLabel: "INTERACTIVE TUTORIAL \u2022 STEP 2 OF 3",
          text: 'Awesome! Next, test cardinal directions (fixed North/South/East/West). Notice the red NORTH arrow rotated to the RIGHT. Tap the RIGHT "N" pad\u2014or press D / \u2192!',
          actionHint: this.isCoarse ? "Tap NORTH (Right) to continue" : "Click NORTH (Right) or press D / \u2192",
          showNextBtn: false
        });
      } else {
        this.tutorialWaitingInput = false;
        markTutorialComplete();
        labAudio.playUnlock();
        this.overlay.showTutorialBanner({
          stepLabel: "INTERACTIVE TUTORIAL \u2022 STEP 3 OF 3",
          text: "You are ready! Remember: fast, accurate answers build Streak Multipliers (up to x5). Let us discover whether language traps thought\u2014or gently nudges attention!",
          actionHint: "Ready for Lab 1: Color Boundary Lab",
          showNextBtn: true,
          nextLabel: "ENTER LAB 1"
        });
      }
    }
    advanceTutorialNext() {
      if (this.screenState !== "tutorial") return;
      labAudio.playClick();
      this.overlay.hideTutorialBanner();
      this.startLevel(1);
    }
    skipTutorial() {
      labAudio.playClick();
      markTutorialComplete();
      this.overlay.hideTutorialBanner();
      this.startLevel(1);
    }
    startLevel(levelId) {
      this.levelId = levelId;
      this.trials = buildLevelTrials(levelId);
      this.trialIndex = 0;
      this.results = [];
      this.score = 0;
      this.lives = 3;
      this.streak = 0;
      this.maxStreak = 0;
      this.timeRemainingSec = LEVEL_META[levelId].durationSec;
      this.trialElapsedMs = 0;
      this.shownBoundaryRule = false;
      this.shownMentalCompassRule = false;
      this.lastTickSecond = -1;
      this.paused = false;
      this.titleEmblem.setVisible(false);
      this.overlay.hideTutorialBanner();
      this.overlay.showGameplayHud(true);
      this.layoutArena(this.scale.width, this.scale.height);
      this.screenState = "briefing";
      this.pendingBriefingKind = "levelStart";
      this.centerContainer.setVisible(true);
      this.pads.forEach((p) => p.container.setVisible(true));
      this.refreshCurrentTrialVisuals();
      this.syncHud();
      this.overlay.showBriefing(LEVEL_BRIEFINGS[levelId]);
    }
    onBriefingDismissed() {
      labAudio.playClick();
      this.pendingBriefingKind = null;
      this.screenState = "playing";
      this.trialElapsedMs = 0;
      this.syncHud();
      this.refreshCurrentTrialVisuals();
    }
    setModalPaused(paused) {
      this.paused = paused;
    }
    // ---- INPUT & TRIAL EVALUATION ----
    handleSlotInput(slot) {
      if (this.paused || this.feedbackCooldownMs > 0) return;
      if (this.screenState === "tutorial") {
        if (!this.tutorialWaitingInput) return;
        const expected = this.tutorialStep === 0 ? 0 : 1;
        if (slot === expected) {
          labAudio.playCorrect(2);
          this.spawnBurst(this.pads[slot].baseX, this.pads[slot].baseY, this.pads[slot].accentColor, 18);
          this.spawnFloatingText(this.pads[slot].baseX, this.pads[slot].baseY - 24, "NICE!", "#2ee59d");
          this.tutorialWaitingInput = false;
          this.time.delayedCall(420, () => {
            if (this.screenState === "tutorial") {
              this.setupTutorialStep(this.tutorialStep + 1);
            }
          });
        } else {
          labAudio.playWrong();
          this.spawnFloatingText(this.pads[slot].baseX, this.pads[slot].baseY - 24, "Try the highlighted pad!", "#ff6b7a");
          this.highlightCorrectPad(expected);
        }
        return;
      }
      if (this.screenState !== "playing") return;
      const trial = this.trials[this.trialIndex];
      if (!trial || trial.kind === "myth") return;
      const reactionMs = Math.max(120, Math.round(this.trialElapsedMs));
      let expectedSlot = 0;
      if (trial.kind === "color") {
        const cat = COLOR_CATEGORIES.find((c) => c.id === trial.category);
        expectedSlot = cat ? cat.slot : 0;
      } else if (trial.kind === "compass") {
        const slots = getSlotCardinals(trial.northAngleDeg);
        expectedSlot = Math.max(0, slots.indexOf(trial.targetDir));
      }
      const isCorrect = slot === expectedSlot;
      this.results.push({
        kind: trial.kind,
        correct: isCorrect,
        reactionMs,
        isBoundaryEdge: trial.kind === "color" ? trial.isBoundaryEdge : void 0,
        mentalCompassMode: trial.kind === "compass" ? trial.mentalCompassMode : void 0
      });
      const pad = this.pads[slot];
      if (isCorrect) {
        this.streak += 1;
        this.maxStreak = Math.max(this.maxStreak, this.streak);
        const mult = this.getMultiplier();
        const speedBonus = reactionMs < 900 ? 60 : reactionMs < 1400 ? 35 : 10;
        const pts = (100 + speedBonus) * mult;
        this.score += pts;
        labAudio.playCorrect(this.streak);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(14);
        }
        this.spawnBurst(pad.baseX, pad.baseY, pad.accentColor, 20);
        this.triggerPulseRing(pad.accentColor);
        this.spawnFloatingText(
          pad.baseX,
          pad.baseY - 28,
          `${reactionMs} ms \u2022 +${pts}${mult > 1 ? ` (x${mult})` : ""}`,
          "#2ee59d"
        );
        this.tweens.add({
          targets: this.centerContainer,
          scale: 1.12,
          duration: 90,
          yoyo: true,
          ease: "Quad.easeOut"
        });
      } else {
        this.streak = 0;
        labAudio.playWrong();
        this.triggerPulseRing(16739194);
        this.spawnFloatingText(pad.baseX, pad.baseY - 28, "Missed \u2014 Check Highlight", "#ff6b7a");
        this.highlightCorrectPad(expectedSlot);
        this.tweens.add({
          targets: this.centerContainer,
          x: this.cx + 9,
          duration: 50,
          yoyo: true,
          repeat: 2,
          onComplete: () => this.centerContainer.setX(this.cx)
        });
      }
      this.feedbackCooldownMs = 260;
      this.syncHud();
      this.time.delayedCall(280, () => {
        this.advanceToNextTrial();
      });
    }
    onMythAnswered(choice) {
      const trial = this.trials[this.trialIndex];
      if (!trial || trial.kind !== "myth") return;
      const correct = choice === trial.correctAnswer;
      this.results.push({
        kind: "myth",
        correct,
        reactionMs: Math.round(this.trialElapsedMs)
      });
      if (correct) {
        this.streak += 1;
        this.maxStreak = Math.max(this.maxStreak, this.streak);
        this.score += 200 * this.getMultiplier();
        labAudio.playCorrect(this.streak);
      } else {
        this.streak = 0;
        labAudio.playWrong();
      }
      this.syncHud();
    }
    onMythContinue() {
      labAudio.playClick();
      this.screenState = "playing";
      this.advanceToNextTrial();
    }
    advanceToNextTrial() {
      if (this.screenState !== "playing" && this.screenState !== "myth") return;
      this.trialIndex += 1;
      this.trialElapsedMs = 0;
      if (this.trialIndex >= this.trials.length) {
        this.finishLevel(false);
        return;
      }
      const nextTrial = this.trials[this.trialIndex];
      if (this.levelId === 1 && nextTrial.kind === "color" && nextTrial.isBoundaryEdge && !this.shownBoundaryRule) {
        this.shownBoundaryRule = true;
        this.screenState = "briefing";
        this.pendingBriefingKind = "midRule";
        this.refreshCurrentTrialVisuals();
        this.syncHud();
        this.overlay.showBriefing(MID_LEVEL_RULES.boundaryEdge);
        return;
      }
      if (this.levelId === 2 && nextTrial.kind === "compass" && nextTrial.mentalCompassMode && !this.shownMentalCompassRule) {
        this.shownMentalCompassRule = true;
        this.screenState = "briefing";
        this.pendingBriefingKind = "midRule";
        this.refreshCurrentTrialVisuals();
        this.syncHud();
        this.overlay.showBriefing(MID_LEVEL_RULES.mentalCompass);
        return;
      }
      if (nextTrial.kind === "myth") {
        this.screenState = "myth";
        this.syncHud();
        this.overlay.showMythTrial(nextTrial);
        return;
      }
      if (nextTrial.kind === "compass") {
        this.compassTargetRad = import_phaser.default.Math.DegToRad(nextTrial.northAngleDeg);
        labAudio.playWhoosh();
      }
      this.refreshCurrentTrialVisuals();
      this.syncHud();
    }
    finishLevel(timedOut) {
      this.screenState = timedOut ? "gameover" : "report";
      if (!timedOut) {
        this.score += Math.round(this.timeRemainingSec * 8);
        labAudio.playUnlock();
      } else {
        labAudio.playWrong();
      }
      const timedResults = this.results.filter((r) => r.kind !== "myth");
      const avgReactionMs = timedResults.length > 0 ? timedResults.reduce((acc, r) => acc + r.reactionMs, 0) / timedResults.length : 0;
      const avgOf = (arr) => arr.length > 0 ? arr.reduce((a, r) => a + r.reactionMs, 0) / arr.length : 0;
      const colorCore = this.results.filter((r) => r.kind === "color" && !r.isBoundaryEdge);
      const colorBound = this.results.filter((r) => r.kind === "color" && r.isBoundaryEdge);
      const compStd = this.results.filter((r) => r.kind === "compass" && !r.mentalCompassMode);
      const compMental = this.results.filter((r) => r.kind === "compass" && r.mentalCompassMode);
      const mythRes = this.results.filter((r) => r.kind === "myth");
      const correctCount = this.results.filter((r) => r.correct).length;
      const accuracy = this.results.length > 0 ? correctCount / this.results.length : 0;
      const passed = !timedOut && accuracy >= 0.5;
      const stats = {
        levelId: this.levelId,
        score: this.score,
        correctCount,
        totalCount: this.results.length,
        maxStreak: this.maxStreak,
        avgReactionMs,
        colorCoreAvgMs: avgOf(colorCore),
        colorBoundaryAvgMs: avgOf(colorBound),
        compassStandardAvgMs: avgOf(compStd),
        compassMentalAvgMs: avgOf(compMental),
        mythCorrect: mythRes.filter((r) => r.correct).length,
        mythTotal: mythRes.length,
        timeRemainingSec: this.timeRemainingSec
      };
      recordLevelProgress(this.levelId, Math.round(this.score), avgReactionMs, passed);
      this.overlay.showLabReport(stats, timedOut);
    }
    // ---- VISUAL RENDERING ----
    refreshCurrentTrialVisuals() {
      if (this.screenState === "title") return;
      const trial = this.trials[this.trialIndex];
      if (!trial || trial.kind === "myth") return;
      if (trial.kind === "color") {
        for (let i = 0; i < 4; i++) {
          const cat = COLOR_CATEGORIES[i];
          const pad = this.pads[cat.slot];
          pad.accentColor = cat.colorInt;
          pad.mainText.setText(cat.label);
          pad.subText.setText(cat.sublabel);
          this.drawPadCircle(pad, cat.colorInt, true);
        }
        const swatchR = Math.max(36, this.padRadius * 0.92);
        this.centerSwatchGfx.clear();
        this.centerSwatchGfx.fillStyle(726314, 1);
        this.centerSwatchGfx.fillCircle(0, 0, swatchR + 10);
        this.centerSwatchGfx.lineStyle(3, 3728127, 0.7);
        this.centerSwatchGfx.strokeCircle(0, 0, swatchR + 10);
        this.centerSwatchGfx.fillStyle(trial.colorInt, 1);
        this.centerSwatchGfx.fillCircle(0, 0, swatchR);
        this.centerSwatchGfx.lineStyle(2, 16777215, 0.5);
        this.centerSwatchGfx.strokeCircle(0, 0, swatchR - 4);
        this.centerMainText.setText("").setVisible(false);
        this.centerSubText.setText(trial.isBoundaryEdge ? "EDGE BLUE" : "SWATCH").setY(swatchR + 24).setColor(trial.isBoundaryEdge ? "#ffd166" : "#93c5fd").setVisible(true);
      } else if (trial.kind === "compass") {
        const slotDirs = getSlotCardinals(trial.northAngleDeg);
        const dirNames = {
          N: "NORTH",
          E: "EAST",
          S: "SOUTH",
          W: "WEST"
        };
        for (let i = 0; i < 4; i++) {
          const dir = slotDirs[i];
          const pad = this.pads[i];
          const isNorth = dir === "N";
          const col = isNorth ? 16735348 : 2780660;
          pad.accentColor = col;
          if (trial.mentalCompassMode && !isNorth) {
            pad.mainText.setText("\u2022");
            pad.subText.setText("Compass");
            this.drawPadCircle(pad, 2507123, false);
          } else {
            pad.mainText.setText(dir);
            pad.subText.setText(dirNames[dir]);
            this.drawPadCircle(pad, col, isNorth);
          }
        }
        const lensR = Math.max(42, this.padRadius * 0.95);
        this.centerSwatchGfx.clear();
        this.centerSwatchGfx.fillStyle(858934, 0.96);
        this.centerSwatchGfx.fillCircle(0, 0, lensR + 8);
        this.centerSwatchGfx.lineStyle(3, 16765286, 0.9);
        this.centerSwatchGfx.strokeCircle(0, 0, lensR + 8);
        const targetName = dirNames[trial.targetDir];
        this.centerMainText.setText(trial.targetDir).setFontSize(this.padRadius < 50 ? "26px" : "34px").setColor("#ffd166").setY(-8).setVisible(true);
        this.centerSubText.setText(`FIND ${targetName}`).setY(22).setColor("#f8fafc").setVisible(true);
      }
    }
    drawPadCircle(pad, fillHex, vibrant) {
      const r = pad.radius;
      pad.bg.clear();
      pad.bg.fillStyle(fillHex, vibrant ? 0.24 : 0.14);
      pad.bg.fillCircle(0, 0, r + 7);
      pad.bg.fillStyle(990520, 0.94);
      pad.bg.fillCircle(0, 0, r);
      pad.bg.lineStyle(vibrant ? 4.5 : 3, fillHex, 1);
      pad.bg.strokeCircle(0, 0, r - 2);
      pad.bg.fillStyle(fillHex, 1);
      pad.bg.fillCircle(0, -r + 12, 5);
    }
    highlightCorrectPad(slot) {
      const pad = this.pads[slot];
      this.tweens.add({
        targets: pad.container,
        scale: 1.18,
        duration: 130,
        yoyo: true,
        repeat: 1,
        ease: "Sine.easeInOut"
      });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.35;
        const spd = 75 + Math.random() * 145;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.22,
          radius: 3 + Math.random() * 3.5,
          color
        });
      }
    }
    triggerPulseRing(color) {
      this.pulseRingColor = color;
      this.pulseRingAlpha = 0.85;
      this.pulseRingRadius = this.padRadius;
    }
    spawnFloatingText(x, y, text, color) {
      const txt = this.add.text(x, y, text, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        color,
        stroke: "#071022",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(30);
      this.tweens.add({
        targets: txt,
        y: y - 42,
        alpha: 0,
        duration: 780,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    getMultiplier() {
      if (this.streak >= 8) return 5;
      if (this.streak >= 5) return 4;
      if (this.streak >= 3) return 3;
      if (this.streak >= 2) return 2;
      return 1;
    }
    syncHud() {
      const trial = this.trials[this.trialIndex];
      const mission = trial && trial.kind !== "myth" ? trial.prompt : trial?.kind === "myth" ? "Evaluate the psycholinguistics claim!" : LEVEL_META[this.levelId].subtitle;
      this.overlay.updateHud({
        levelLabel: LEVEL_META[this.levelId].shortTitle,
        trialIndex: this.trialIndex,
        totalTrials: this.trials.length || 1,
        score: this.score,
        streak: this.streak,
        multiplier: this.getMultiplier(),
        timeRemainingSec: this.timeRemainingSec,
        missionText: mission
      });
    }
    // ---- UPDATE & DETERMINISTIC SIM ----
    update(_time, delta) {
      const dtMs = Math.min(delta, 50);
      this.simStep(dtMs);
      this.pollHardwareGamepad();
    }
    simStep(dtMs) {
      const dtSec = dtMs / 1e3;
      this.radarSweepRad = (this.radarSweepRad + dtSec * 0.75) % (Math.PI * 2);
      if (this.feedbackCooldownMs > 0) {
        this.feedbackCooldownMs = Math.max(0, this.feedbackCooldownMs - dtMs);
      }
      const diff = import_phaser.default.Math.Angle.Wrap(this.compassTargetRad - this.compassCurrentRad);
      this.compassCurrentRad += diff * Math.min(1, dtSec * 10);
      if (this.screenState === "title") {
        this.titleEmblem.rotation += dtSec * 0.14;
      }
      if (this.screenState === "playing" && !this.paused) {
        this.trialElapsedMs += dtMs;
        this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dtSec);
        const secInt = Math.ceil(this.timeRemainingSec);
        if (secInt <= 10 && secInt > 0 && secInt !== this.lastTickSecond) {
          this.lastTickSecond = secInt;
          labAudio.playTick();
        }
        this.syncHud();
        if (this.timeRemainingSec <= 0) {
          this.finishLevel(true);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dtSec;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        } else {
          p.x += p.vx * dtSec;
          p.y += p.vy * dtSec;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
      }
      if (this.pulseRingAlpha > 0) {
        this.pulseRingRadius += dtSec * 360;
        this.pulseRingAlpha = Math.max(0, this.pulseRingAlpha - dtSec * 2.1);
      }
      this.drawDynamicRadarAndFx();
    }
    drawDynamicRadarAndFx() {
      this.radarGraphics.clear();
      this.arenaGraphics.clear();
      this.fxGraphics.clear();
      const rOuter = this.arenaRadius + this.padRadius + 14;
      this.radarGraphics.lineStyle(1.5, 3728127, 0.16);
      this.radarGraphics.strokeCircle(this.cx, this.cy, rOuter);
      this.radarGraphics.strokeCircle(this.cx, this.cy, this.arenaRadius);
      this.radarGraphics.strokeCircle(this.cx, this.cy, this.arenaRadius * 0.52);
      this.radarGraphics.lineStyle(1, 3728127, 0.12);
      this.radarGraphics.lineBetween(this.cx - rOuter, this.cy, this.cx + rOuter, this.cy);
      this.radarGraphics.lineBetween(this.cx, this.cy - rOuter, this.cx, this.cy + rOuter);
      this.radarGraphics.fillStyle(3728127, 0.055);
      this.radarGraphics.slice(
        this.cx,
        this.cy,
        rOuter,
        this.radarSweepRad,
        this.radarSweepRad + 0.55,
        false
      );
      this.radarGraphics.fillPath();
      const trial = this.trials[this.trialIndex];
      if (this.screenState !== "title" && trial && trial.kind === "color") {
        const arcColors = [5756159, 1855192, 2086537, 9655551];
        for (let i = 0; i < 4; i++) {
          const startA = -Math.PI * 0.75 + i * (Math.PI * 0.5);
          const endA = startA + Math.PI * 0.5;
          this.arenaGraphics.lineStyle(5, arcColors[i], 0.45);
          this.arenaGraphics.beginPath();
          this.arenaGraphics.arc(this.cx, this.cy, this.arenaRadius, startA, endA, false);
          this.arenaGraphics.strokePath();
        }
      } else if (this.screenState !== "title" && trial && trial.kind === "compass") {
        this.arenaGraphics.lineStyle(4, 16765286, 0.45);
        this.arenaGraphics.strokeCircle(this.cx, this.cy, this.arenaRadius);
        for (let deg = 0; deg < 360; deg += 15) {
          const rad = import_phaser.default.Math.DegToRad(deg);
          const inner = deg % 45 === 0 ? this.arenaRadius - 12 : this.arenaRadius - 6;
          this.arenaGraphics.lineStyle(deg % 45 === 0 ? 2 : 1, 16765286, 0.35);
          this.arenaGraphics.lineBetween(
            this.cx + Math.cos(rad) * inner,
            this.cy + Math.sin(rad) * inner,
            this.cx + Math.cos(rad) * this.arenaRadius,
            this.cy + Math.sin(rad) * this.arenaRadius
          );
        }
        const northScreenRad = this.compassCurrentRad - Math.PI / 2;
        const needleLen = this.arenaRadius - this.padRadius - 10;
        const tipX = this.cx + Math.cos(northScreenRad) * needleLen;
        const tipY = this.cy + Math.sin(northScreenRad) * needleLen;
        const perp = northScreenRad + Math.PI / 2;
        const baseHalf = 10;
        const startDist = this.padRadius * 0.95 + 12;
        const bx = this.cx + Math.cos(northScreenRad) * startDist;
        const by = this.cy + Math.sin(northScreenRad) * startDist;
        this.arenaGraphics.fillStyle(16735348, 0.95);
        this.arenaGraphics.fillTriangle(
          tipX,
          tipY,
          bx + Math.cos(perp) * baseHalf,
          by + Math.sin(perp) * baseHalf,
          bx - Math.cos(perp) * baseHalf,
          by - Math.sin(perp) * baseHalf
        );
      }
      if (this.pulseRingAlpha > 0) {
        this.fxGraphics.lineStyle(4, this.pulseRingColor, this.pulseRingAlpha);
        this.fxGraphics.strokeCircle(this.cx, this.cy, this.pulseRingRadius);
      }
      for (const p of this.particles) {
        const alpha = 1 - p.life / p.maxLife;
        this.fxGraphics.fillStyle(p.color, alpha);
        this.fxGraphics.fillCircle(p.x, p.y, p.radius * alpha);
      }
    }
    pollHardwareGamepad() {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads?.[0];
      if (!gp) return;
      const pressed = (idx) => Boolean(gp.buttons[idx]?.pressed);
      const edge = (idx) => pressed(idx) && !this.lastGamepadButtons[idx];
      if (this.screenState === "playing" || this.screenState === "tutorial") {
        if (edge(12) || edge(3)) this.handleSlotInput(0);
        else if (edge(15) || edge(1)) this.handleSlotInput(1);
        else if (edge(13) || edge(0)) this.handleSlotInput(2);
        else if (edge(14) || edge(2)) this.handleSlotInput(3);
      }
      this.lastGamepadButtons = gp.buttons.map((b) => Boolean(b?.pressed));
    }
    // ---- DEBUG / STATE SNAPSHOT FOR window.game ----
    getStateSnapshot() {
      const correctCount = this.results.filter((r) => r.correct).length;
      const lastRes = this.results[this.results.length - 1];
      return {
        screen: this.screenState,
        level: this.levelId,
        score: Math.round(this.score),
        lives: this.lives,
        streak: this.streak,
        multiplier: this.getMultiplier(),
        trialIndex: this.trialIndex,
        totalTrials: this.trials.length,
        timeRemaining: Math.round(this.timeRemainingSec * 10) / 10,
        player: {
          activeLab: LEVEL_META[this.levelId].name,
          lastReactionMs: lastRes ? lastRes.reactionMs : 0,
          accuracyPct: this.results.length > 0 ? Math.round(correctCount / this.results.length * 100) : 100
        }
      };
    }
  };

  // src/ui/OverlayManager.ts
  var OverlayManager = class {
    titleEl = document.getElementById("title-screen");
    hudBarEl = document.getElementById("hud-bar");
    missionStripEl = document.getElementById("mission-strip");
    missionTextEl = document.getElementById("mission-text");
    controlHintEl = document.getElementById("control-hint");
    hudLevelLabel = document.getElementById("hud-level-label");
    hudTrialVal = document.getElementById("hud-trial-val");
    hudScoreVal = document.getElementById("hud-score-val");
    hudStreakVal = document.getElementById("hud-streak-val");
    hudTimeVal = document.getElementById("hud-time-val");
    btnStart = document.getElementById("btn-start");
    btnTitleLevels = document.getElementById("btn-title-levels");
    btnTitleMute = document.getElementById("btn-title-mute");
    btnGlossary = document.getElementById("btn-glossary");
    btnLevels = document.getElementById("btn-levels");
    btnMute = document.getElementById("btn-mute");
    tutorialBannerEl = document.getElementById("tutorial-banner");
    tutStepLabel = document.getElementById("tut-step-label");
    tutText = document.getElementById("tut-text");
    tutActionHint = document.getElementById("tut-action-hint");
    btnTutSkip = document.getElementById("btn-tut-skip");
    btnTutNext = document.getElementById("btn-tut-next");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalContent = document.getElementById("modal-content");
    callbacks;
    isCoarsePointer = false;
    modalMode = "none";
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.isCoarsePointer = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
      this.updateControlHint();
      this.btnStart.addEventListener("click", () => this.callbacks.onStartClicked());
      this.btnTitleLevels.addEventListener("click", () => this.showLevelSelect(true));
      this.btnTitleMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.syncMuteButtons(muted);
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.syncMuteButtons(muted);
      });
      this.btnGlossary.addEventListener("click", () => this.showGlossaryModal());
      this.btnLevels.addEventListener("click", () => this.showLevelSelect(false));
      this.btnTutSkip.addEventListener("click", () => this.callbacks.onTutorialSkip());
      this.btnTutNext.addEventListener("click", () => this.callbacks.onTutorialNext());
      window.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (!this.titleEl.classList.contains("hidden") && this.modalMode === "none") {
            e.preventDefault();
            this.callbacks.onStartClicked();
          } else if (this.modalMode === "briefing") {
            e.preventDefault();
            this.hideModal();
            this.callbacks.onBriefingDismissed();
          }
        }
      });
    }
    updateControlHint() {
      this.controlHintEl.textContent = this.isCoarsePointer ? "Tap the matching wedge on the radar!" : "Click a wedge or press W / A / S / D \u2022 Arrow Keys";
    }
    syncMuteButtons(muted) {
      this.btnTitleMute.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
      this.btnMute.textContent = muted ? "Muted" : "Sound";
    }
    showTitle() {
      this.hideModal();
      this.tutorialBannerEl.classList.add("hidden");
      this.hudBarEl.classList.add("hidden");
      this.missionStripEl.classList.add("hidden");
      this.controlHintEl.classList.add("hidden");
      this.titleEl.classList.remove("hidden");
    }
    showGameplayHud(showControlHint = true) {
      this.titleEl.classList.add("hidden");
      this.hudBarEl.classList.remove("hidden");
      this.missionStripEl.classList.remove("hidden");
      if (showControlHint) {
        this.controlHintEl.classList.remove("hidden");
      } else {
        this.controlHintEl.classList.add("hidden");
      }
    }
    updateHud(opts) {
      this.hudLevelLabel.textContent = opts.levelLabel;
      this.hudTrialVal.textContent = `${Math.min(opts.trialIndex + 1, opts.totalTrials)}/${opts.totalTrials}`;
      this.hudScoreVal.textContent = String(Math.round(opts.score));
      this.hudStreakVal.textContent = opts.streak > 0 ? `x${opts.multiplier} (${opts.streak})` : "x1";
      const secs = Math.max(0, Math.ceil(opts.timeRemainingSec));
      this.hudTimeVal.textContent = `${secs}s`;
      this.hudTimeVal.className = secs <= 10 ? "hud-value coral" : "hud-value";
      this.missionTextEl.textContent = opts.missionText;
    }
    showTutorialBanner(opts) {
      this.titleEl.classList.add("hidden");
      this.hudBarEl.classList.remove("hidden");
      this.missionStripEl.classList.add("hidden");
      this.controlHintEl.classList.add("hidden");
      this.tutorialBannerEl.classList.remove("hidden");
      this.tutStepLabel.textContent = opts.stepLabel;
      this.tutText.textContent = opts.text;
      this.tutActionHint.textContent = opts.actionHint;
      if (opts.showNextBtn) {
        this.btnTutNext.classList.remove("hidden");
        this.btnTutNext.textContent = opts.nextLabel ?? "NEXT";
      } else {
        this.btnTutNext.classList.add("hidden");
      }
    }
    hideTutorialBanner() {
      this.tutorialBannerEl.classList.add("hidden");
    }
    showBriefing(spec) {
      this.modalMode = "briefing";
      this.modalContent.innerHTML = `
      <div class="modal-tag">${spec.tag}</div>
      <h2 class="modal-title">${spec.title}</h2>
      <p class="modal-body">${spec.body}</p>
      <div class="glossary-box">
        <div class="glossary-term">${spec.glossaryTerm}</div>
        <p class="glossary-def">${spec.glossaryDef}</p>
      </div>
      <div class="realworld-box">
        <strong>Real-World Science:</strong> ${spec.realWorld}
      </div>
      <div class="btn-row">
        <button class="btn-primary" id="btn-briefing-go">${spec.buttonLabel}</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      const goBtn = document.getElementById("btn-briefing-go");
      goBtn.addEventListener("click", () => {
        this.hideModal();
        this.callbacks.onBriefingDismissed();
      });
    }
    showMythTrial(spec) {
      this.modalMode = "myth";
      this.modalContent.innerHTML = `
      <div class="modal-tag">MYTH VS. GENTLE NUDGE \u2022 REALITY CHECK</div>
      <h2 class="modal-title">Test This Linguistic Claim!</h2>
      <p class="modal-body" style="font-size:16px;color:#ffffff;">${spec.statement}</p>
      <div class="myth-btn-grid" id="myth-choices">
        <button class="myth-choice myth" id="btn-myth-choice">MYTH<br><span style="font-size:12px;opacity:0.9;">Exaggerated "Mind Trap"</span></button>
        <button class="myth-choice nudge" id="btn-nudge-choice">REAL NUDGE<br><span style="font-size:12px;opacity:0.9;">Subtle Attention Boost</span></button>
      </div>
      <div id="myth-feedback-slot"></div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      const handlePick = (choice) => {
        const choicesEl = document.getElementById("myth-choices");
        if (choicesEl) {
          choicesEl.querySelectorAll("button").forEach((b) => {
            b.disabled = true;
            b.style.opacity = "0.55";
          });
        }
        this.callbacks.onMythAnswered(choice);
        const isRight = choice === spec.correctAnswer;
        const slot = document.getElementById("myth-feedback-slot");
        if (slot) {
          slot.innerHTML = `
          <div class="myth-feedback ${isRight ? "ok" : "bad"}">
            <strong>${isRight ? "Spot On!" : "Good Guess \u2014 Here Is the Science:"}</strong> ${spec.explanation}
            <div style="margin-top:6px;color:#ffd166;"><strong>Takeaway:</strong> ${spec.realWorldTip}</div>
          </div>
          <div class="btn-row" style="margin-top:14px;">
            <button class="btn-primary" id="btn-myth-next">CONTINUE EXPERIMENT</button>
          </div>
        `;
          const nextBtn = document.getElementById("btn-myth-next");
          nextBtn.addEventListener("click", () => {
            this.hideModal();
            this.callbacks.onMythContinue();
          });
        }
      };
      document.getElementById("btn-myth-choice").addEventListener(
        "click",
        () => handlePick("myth")
      );
      document.getElementById("btn-nudge-choice").addEventListener(
        "click",
        () => handlePick("nudge")
      );
    }
    showLabReport(stats, timedOut) {
      this.modalMode = "report";
      const accuracy = stats.totalCount > 0 ? Math.round(stats.correctCount / stats.totalCount * 100) : 0;
      const avgMs = Math.round(stats.avgReactionMs);
      const passed = !timedOut && accuracy >= 50;
      const nextLevel = stats.levelId === 1 ? 2 : stats.levelId === 2 ? 3 : null;
      let comparisonHtml = "";
      if (stats.levelId === 1) {
        const coreMs = Math.round(stats.colorCoreAvgMs || avgMs);
        const edgeMs = Math.round(stats.colorBoundaryAvgMs || avgMs);
        const maxVal = Math.max(coreMs, edgeMs, 1500);
        comparisonHtml = `
        <div class="bar-chart">
          <div>
            <div class="bar-row-label"><span>Core Color-Wheel Hues</span><span>${coreMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round(coreMs / maxVal * 100))}%;background:#2ee59d;"></div></div>
          </div>
          <div>
            <div class="bar-row-label"><span>Boundary-Edge Blues (Goluboy / Siniy)</span><span>${edgeMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round(edgeMs / maxVal * 100))}%;background:#38e2ff;"></div></div>
          </div>
        </div>
        <div class="realworld-box">
          <strong>Lab Finding:</strong> Both English and Russian speakers see light blue and dark blue clearly\u2014no one is trapped! Having separate words like <em>goluboy</em> and <em>siniy</em> just gives a small millisecond speed nudge right at the border.
        </div>
      `;
      } else if (stats.levelId === 2) {
        const stdMs = Math.round(stats.compassStandardAvgMs || avgMs);
        const menMs = Math.round(stats.compassMentalAvgMs || avgMs);
        const maxVal = Math.max(stdMs, menMs, 1800);
        comparisonHtml = `
        <div class="bar-chart">
          <div>
            <div class="bar-row-label"><span>Full Labeled Compass (N/E/S/W)</span><span>${stdMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round(stdMs / maxVal * 100))}%;background:#ffd166;"></div></div>
          </div>
          <div>
            <div class="bar-row-label"><span>Mental Compass Mode (North Anchor Only)</span><span>${menMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round(menMs / maxVal * 100))}%;background:#ff6b7a;"></div></div>
          </div>
        </div>
        <div class="realworld-box">
          <strong>Lab Finding:</strong> When you rotated the room, tracking True North took extra focus at first\u2014just as English speakers experience! Daily practice in languages like Guugu Yimithirr turns that mental compass into an effortless habit.
        </div>
      `;
      } else {
        const colorMs = Math.round(stats.colorBoundaryAvgMs || stats.colorCoreAvgMs || avgMs);
        const compMs = Math.round(stats.compassMentalAvgMs || stats.compassStandardAvgMs || avgMs);
        const maxVal = Math.max(colorMs, compMs, 1800);
        comparisonHtml = `
        <div class="bar-chart">
          <div>
            <div class="bar-row-label"><span>Color Boundary Reaction Speed</span><span>${colorMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round(colorMs / maxVal * 100))}%;background:#38e2ff;"></div></div>
          </div>
          <div>
            <div class="bar-row-label"><span>Cardinal Compass Reaction Speed</span><span>${compMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round(compMs / maxVal * 100))}%;background:#ffd166;"></div></div>
          </div>
        </div>
        <div class="realworld-box">
          <strong>Final Scientific Verdict (Myth vs. Nudge):</strong>
          You got <strong>${stats.mythCorrect}/${stats.mythTotal}</strong> Reality Checks right!
          Language does <strong>NOT</strong> trap your mind\u2014but vocabulary and daily speaking habits measurably <strong>nudge</strong> your attention and reaction speed.
        </div>
      `;
      }
      const title = timedOut ? "Time Up! Partial Lab Readout" : stats.levelId === 3 ? "Complete Psycholinguistics Lab Report" : `${LEVEL_META[stats.levelId].name} Complete!`;
      this.modalContent.innerHTML = `
      <div class="modal-tag">${timedOut ? "EXPERIMENT PAUSED \u2022 CLOCK EXPIRED" : "EXPERIMENT RESULTS READOUT"}</div>
      <h2 class="modal-title">${title}</h2>
      <div class="stats-grid">
        <div class="stat-tile"><div class="k">Lab Score</div><div class="v" style="color:#ffd166;">${Math.round(stats.score)}</div></div>
        <div class="stat-tile"><div class="k">Accuracy</div><div class="v" style="color:#2ee59d;">${accuracy}%</div></div>
        <div class="stat-tile"><div class="k">Avg Speed</div><div class="v">${avgMs} ms</div></div>
        <div class="stat-tile"><div class="k">Best Streak</div><div class="v" style="color:#a78bfa;">${stats.maxStreak}</div></div>
      </div>
      ${comparisonHtml}
      <div class="btn-row">
        ${passed && nextLevel ? `<button class="btn-primary" id="btn-report-next">UNLOCK LAB ${nextLevel}</button>` : ""}
        <button class="${passed && nextLevel ? "btn-secondary" : "btn-primary"}" id="btn-report-retry">RETRY LAB ${stats.levelId}</button>
        <button class="btn-secondary" id="btn-report-levels">ALL LABS</button>
        <button class="btn-secondary" id="btn-report-title">TITLE</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      const nextBtn = document.getElementById("btn-report-next");
      if (nextBtn && nextLevel) {
        nextBtn.addEventListener("click", () => {
          this.hideModal();
          this.callbacks.onSelectLevel(nextLevel);
        });
      }
      document.getElementById("btn-report-retry").addEventListener("click", () => {
        this.hideModal();
        this.callbacks.onSelectLevel(stats.levelId);
      });
      document.getElementById("btn-report-levels").addEventListener("click", () => {
        this.showLevelSelect(false);
      });
      document.getElementById("btn-report-title").addEventListener("click", () => {
        this.hideModal();
        this.callbacks.onBackToTitle();
      });
    }
    showGlossaryModal() {
      this.modalMode = "glossary";
      this.callbacks.onModalPause(true);
      const items = GLOSSARY_ENTRIES.map(
        (g) => `
      <div class="glossary-box" style="margin-bottom:10px;">
        <div class="glossary-term">${g.term}</div>
        <p class="glossary-def">${g.def}</p>
      </div>
    `
      ).join("");
      this.modalContent.innerHTML = `
      <div class="modal-tag">PLAIN-LANGUAGE GLOSSARY</div>
      <h2 class="modal-title">Key Science Terms</h2>
      ${items}
      <div class="btn-row">
        <button class="btn-primary" id="btn-glossary-close">BACK TO LAB</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.hideModal();
        this.callbacks.onModalPause(false);
      });
    }
    showLevelSelect(fromTitle) {
      this.modalMode = "levels";
      if (!fromTitle) {
        this.callbacks.onModalPause(true);
      }
      const save = getSave();
      const levels = [1, 2, 3];
      const listHtml = levels.map((id) => {
        const meta = LEVEL_META[id];
        const unlocked = id <= save.unlockedLevel;
        const best = save.bestLevelScores[String(id)] ?? 0;
        return `
          <button class="level-item" data-level="${id}" ${unlocked ? "" : "disabled"}>
            <div>
              <h4>${meta.name} ${unlocked ? "" : "(Locked)"}</h4>
              <p>${meta.subtitle}</p>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div class="hud-label">${unlocked ? "BEST" : "LOCKED"}</div>
              <div class="hud-value gold" style="font-size:15px;">${unlocked ? best : "--"}</div>
            </div>
          </button>
        `;
      }).join("");
      this.modalContent.innerHTML = `
      <div class="modal-tag">EXPERIMENT DIRECTORY</div>
      <h2 class="modal-title">Choose Your Lab</h2>
      <p class="modal-body" style="margin-bottom:12px;">
        Complete each experiment to unlock the next, or replay the interactive tutorial anytime.
        ${save.highScore > 0 ? `<br><strong style="color:#ffd166;">Lifetime Best Score: ${save.highScore}</strong>` : ""}
      </p>
      <div class="level-list">${listHtml}</div>
      <div class="btn-row">
        <button class="btn-secondary" id="btn-lvl-tut">REPLAY TUTORIAL</button>
        <button class="btn-primary" id="btn-lvl-close">CLOSE</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      this.modalContent.querySelectorAll(".level-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.level);
          this.hideModal();
          this.callbacks.onSelectLevel(id);
        });
      });
      document.getElementById("btn-lvl-tut").addEventListener("click", () => {
        this.hideModal();
        this.callbacks.onReplayTutorial();
      });
      document.getElementById("btn-lvl-close").addEventListener("click", () => {
        this.hideModal();
        if (!fromTitle) {
          this.callbacks.onModalPause(false);
        }
      });
    }
    hideModal() {
      this.modalMode = "none";
      this.modalBackdrop.classList.add("hidden");
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await hydrateSave();
    setupAutoSave();
    labAudio.init();
    const arenaScene = new LabArenaScene();
    const overlay = new OverlayManager({
      onStartClicked: () => {
        labAudio.unlockAndStartBgm();
        labAudio.playClick();
        if (!getSave().completedTutorial) {
          arenaScene.startInteractiveTutorial();
        } else {
          arenaScene.startLevel(1);
        }
      },
      onSelectLevel: (levelId) => {
        labAudio.unlockAndStartBgm();
        labAudio.playClick();
        arenaScene.startLevel(levelId);
      },
      onToggleMute: () => {
        const muted = labAudio.toggleMute();
        return muted;
      },
      onBriefingDismissed: () => {
        labAudio.unlockAndStartBgm();
        arenaScene.onBriefingDismissed();
      },
      onTutorialSkip: () => {
        labAudio.unlockAndStartBgm();
        arenaScene.skipTutorial();
      },
      onTutorialNext: () => {
        labAudio.unlockAndStartBgm();
        arenaScene.advanceTutorialNext();
      },
      onMythAnswered: (choice) => {
        arenaScene.onMythAnswered(choice);
      },
      onMythContinue: () => {
        arenaScene.onMythContinue();
      },
      onModalPause: (paused) => {
        arenaScene.setModalPaused(paused);
      },
      onReplayTutorial: () => {
        labAudio.unlockAndStartBgm();
        labAudio.playClick();
        arenaScene.startInteractiveTutorial();
      },
      onBackToTitle: () => {
        labAudio.playClick();
        arenaScene.enterTitle();
      }
    });
    overlay.syncMuteButtons(labAudio.isMuted());
    arenaScene.setOverlay(overlay);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1324",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        pixelArt: false,
        roundPixels: false
      },
      scene: [arenaScene],
      callbacks: {
        postBoot: (bootedGame) => {
          const canvas = bootedGame.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      }
    });
    window.game = {
      get state() {
        return arenaScene.getStateSnapshot();
      },
      sim(seconds) {
        const totalMs = Math.max(0, seconds * 1e3);
        const step = 16;
        let rem = totalMs;
        while (rem > 0) {
          const dt = Math.min(step, rem);
          arenaScene.simStep(dt);
          rem -= dt;
        }
      },
      pause() {
        arenaScene.setModalPaused(true);
      },
      resume() {
        arenaScene.setModalPaused(false);
      },
      startLevel(levelId) {
        arenaScene.startLevel(levelId);
      },
      answerSlot(slot) {
        arenaScene.handleSlotInput(slot);
      }
    };
    void game;
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXpjZno2Ny9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJBcmVuYVNjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL2V4cGVyaW1lbnRzLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9PdmVybGF5TWFuYWdlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgTGFiQXJlbmFTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xhYkFyZW5hU2NlbmUnO1xuaW1wb3J0IHsgZ2V0U2F2ZSwgaHlkcmF0ZVNhdmUsIHNldHVwQXV0b1NhdmUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBMZXZlbElkLCBQYWRTbG90IH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBPdmVybGF5TWFuYWdlciB9IGZyb20gJy4vdWkvT3ZlcmxheU1hbmFnZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9XG5cbiAgYXdhaXQgaHlkcmF0ZVNhdmUoKTtcbiAgc2V0dXBBdXRvU2F2ZSgpO1xuICBsYWJBdWRpby5pbml0KCk7XG5cbiAgY29uc3QgYXJlbmFTY2VuZSA9IG5ldyBMYWJBcmVuYVNjZW5lKCk7XG5cbiAgY29uc3Qgb3ZlcmxheSA9IG5ldyBPdmVybGF5TWFuYWdlcih7XG4gICAgb25TdGFydENsaWNrZWQ6ICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBsYWJBdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGlmICghZ2V0U2F2ZSgpLmNvbXBsZXRlZFR1dG9yaWFsKSB7XG4gICAgICAgIGFyZW5hU2NlbmUuc3RhcnRJbnRlcmFjdGl2ZVR1dG9yaWFsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhcmVuYVNjZW5lLnN0YXJ0TGV2ZWwoMSk7XG4gICAgICB9XG4gICAgfSxcbiAgICBvblNlbGVjdExldmVsOiAobGV2ZWxJZDogTGV2ZWxJZCkgPT4ge1xuICAgICAgbGFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgYXJlbmFTY2VuZS5zdGFydExldmVsKGxldmVsSWQpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IGxhYkF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIG9uQnJpZWZpbmdEaXNtaXNzZWQ6ICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBhcmVuYVNjZW5lLm9uQnJpZWZpbmdEaXNtaXNzZWQoKTtcbiAgICB9LFxuICAgIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB7XG4gICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXJlbmFTY2VuZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB7XG4gICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXJlbmFTY2VuZS5hZHZhbmNlVHV0b3JpYWxOZXh0KCk7XG4gICAgfSxcbiAgICBvbk15dGhBbnN3ZXJlZDogKGNob2ljZSkgPT4ge1xuICAgICAgYXJlbmFTY2VuZS5vbk15dGhBbnN3ZXJlZChjaG9pY2UpO1xuICAgIH0sXG4gICAgb25NeXRoQ29udGludWU6ICgpID0+IHtcbiAgICAgIGFyZW5hU2NlbmUub25NeXRoQ29udGludWUoKTtcbiAgICB9LFxuICAgIG9uTW9kYWxQYXVzZTogKHBhdXNlZCkgPT4ge1xuICAgICAgYXJlbmFTY2VuZS5zZXRNb2RhbFBhdXNlZChwYXVzZWQpO1xuICAgIH0sXG4gICAgb25SZXBsYXlUdXRvcmlhbDogKCkgPT4ge1xuICAgICAgbGFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgYXJlbmFTY2VuZS5zdGFydEludGVyYWN0aXZlVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIG9uQmFja1RvVGl0bGU6ICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgYXJlbmFTY2VuZS5lbnRlclRpdGxlKCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgb3ZlcmxheS5zeW5jTXV0ZUJ1dHRvbnMobGFiQXVkaW8uaXNNdXRlZCgpKTtcbiAgYXJlbmFTY2VuZS5zZXRPdmVybGF5KG92ZXJsYXkpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjEzMjQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcGl4ZWxBcnQ6IGZhbHNlLFxuICAgICAgcm91bmRQaXhlbHM6IGZhbHNlLFxuICAgIH0sXG4gICAgc2NlbmU6IFthcmVuYVNjZW5lXSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiAoYm9vdGVkR2FtZSkgPT4ge1xuICAgICAgICBjb25zdCBjYW52YXMgPSBib290ZWRHYW1lLmNhbnZhcztcbiAgICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9LFxuICB9KTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gYXJlbmFTY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCB0b3RhbE1zID0gTWF0aC5tYXgoMCwgc2Vjb25kcyAqIDEwMDApO1xuICAgICAgY29uc3Qgc3RlcCA9IDE2O1xuICAgICAgbGV0IHJlbSA9IHRvdGFsTXM7XG4gICAgICB3aGlsZSAocmVtID4gMCkge1xuICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbSk7XG4gICAgICAgIGFyZW5hU2NlbmUuc2ltU3RlcChkdCk7XG4gICAgICAgIHJlbSAtPSBkdDtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgYXJlbmFTY2VuZS5zZXRNb2RhbFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGFyZW5hU2NlbmUuc2V0TW9kYWxQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRMZXZlbChsZXZlbElkOiBMZXZlbElkKSB7XG4gICAgICBhcmVuYVNjZW5lLnN0YXJ0TGV2ZWwobGV2ZWxJZCk7XG4gICAgfSxcbiAgICBhbnN3ZXJTbG90KHNsb3Q6IFBhZFNsb3QpIHtcbiAgICAgIGFyZW5hU2NlbmUuaGFuZGxlU2xvdElucHV0KHNsb3QpO1xuICAgIH0sXG4gIH07XG5cbiAgdm9pZCBnYW1lO1xufVxuXG5ib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2xpbmd1aXN0aWNfbGVuc19sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9iZ20ubXAzJyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICBjb3JyZWN0OiAnYXNzZXRzL2F1ZGlvL2NvcnJlY3Qud2F2JyxcbiAgICAgIHN0cmVhazogJ2Fzc2V0cy9hdWRpby9zdHJlYWsud2F2JyxcbiAgICAgIHdyb25nOiAnYXNzZXRzL2F1ZGlvL3dyb25nLndhdicsXG4gICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3RpY2sud2F2JyxcbiAgICAgIHVubG9jazogJ2Fzc2V0cy9hdWRpby91bmxvY2sud2F2JyxcbiAgICAgIHdob29zaDogJ2Fzc2V0cy9hdWRpby93aG9vc2gud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwbGF5Q29ycmVjdChzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmIChzdHJlYWsgPj0gMykge1xuICAgICAgdGhpcy5tZ3IucGxheVNmeCgnc3RyZWFrJywgeyB2b2x1bWU6IDAuNjgsIHJhdGU6IE1hdGgubWluKDEuMjIsIDEgKyAoc3RyZWFrIC0gMykgKiAwLjA0KSB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tZ3IucGxheVNmeCgnY29ycmVjdCcsIHsgdm9sdW1lOiAwLjYyLCByYXRlOiAxICsgc3RyZWFrICogMC4wMyB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5V3JvbmcoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnd3JvbmcnLCB7IHZvbHVtZTogMC42IH0pO1xuICB9XG5cbiAgcGxheVRpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgndGljaycsIHsgdm9sdW1lOiAwLjMyLCBtaW5HYXBNczogODUwIH0pO1xuICB9XG5cbiAgcGxheVVubG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd1bmxvY2snLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgfVxuXG4gIHBsYXlXaG9vc2goKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnd2hvb3NoJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wNiB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgbGFiQXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIENPTE9SX0NBVEVHT1JJRVMsXG4gIExFVkVMX0JSSUVGSU5HUyxcbiAgTEVWRUxfTUVUQSxcbiAgTUlEX0xFVkVMX1JVTEVTLFxuICBidWlsZExldmVsVHJpYWxzLFxuICBnZXRTbG90Q2FyZGluYWxzLFxufSBmcm9tICcuLi9kYXRhL2V4cGVyaW1lbnRzJztcbmltcG9ydCB7IG1hcmtUdXRvcmlhbENvbXBsZXRlLCByZWNvcmRMZXZlbFByb2dyZXNzIH0gZnJvbSAnLi4vc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIENhcmRpbmFsRGlyLFxuICBDb2xvclRyaWFsU3BlYyxcbiAgQ29tcGFzc1RyaWFsU3BlYyxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExldmVsSWQsXG4gIExldmVsU3RhdHMsXG4gIFBhZFNsb3QsXG4gIFNjcmVlblN0YXRlLFxuICBUcmlhbFJlc3VsdCxcbiAgVHJpYWxTcGVjLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgdHlwZSB7IE92ZXJsYXlNYW5hZ2VyIH0gZnJvbSAnLi4vdWkvT3ZlcmxheU1hbmFnZXInO1xuXG5pbnRlcmZhY2UgUGFkVmlzdWFsIHtcbiAgc2xvdDogUGFkU2xvdDtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBtYWluVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN1YlRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBrZXlUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG4gIGFjY2VudENvbG9yOiBudW1iZXI7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQnVyc3RQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJBcmVuYVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBvdmVybGF5ITogT3ZlcmxheU1hbmFnZXI7XG5cbiAgLy8gQ29yZSBnYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuU3RhdGU6IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbElkOiBMZXZlbElkID0gMTtcbiAgcHJpdmF0ZSB0cmlhbHM6IFRyaWFsU3BlY1tdID0gW107XG4gIHByaXZhdGUgdHJpYWxJbmRleCA9IDA7XG4gIHByaXZhdGUgcmVzdWx0czogVHJpYWxSZXN1bHRbXSA9IFtdO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBtYXhTdHJlYWsgPSAwO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmdTZWMgPSA0NTtcbiAgcHJpdmF0ZSB0cmlhbEVsYXBzZWRNcyA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcGVuZGluZ0JyaWVmaW5nS2luZDogJ2xldmVsU3RhcnQnIHwgJ21pZFJ1bGUnIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hvd25Cb3VuZGFyeVJ1bGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaG93bk1lbnRhbENvbXBhc3NSdWxlID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tTZWNvbmQgPSAtMTtcblxuICAvLyBUdXRvcmlhbCBzdGF0ZVxuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7IC8vIDA6IGludHJvIGNvbG9yLCAxOiBpbnRybyBjb21wYXNzLCAyOiByZWFkeVxuICBwcml2YXRlIHR1dG9yaWFsV2FpdGluZ0lucHV0ID0gZmFsc2U7XG5cbiAgLy8gVmlzdWFsIGxheWVyc1xuICBwcml2YXRlIGJnR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmFkYXJHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhcmVuYUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGl0bGVFbWJsZW0hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2VudGVyQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBjZW50ZXJTd2F0Y2hHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY2VudGVyTWFpblRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjZW50ZXJTdWJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcGFkczogUGFkVmlzdWFsW10gPSBbXTtcblxuICAvLyBMYXlvdXQgZ2VvbWV0cnlcbiAgcHJpdmF0ZSBjeCA9IDY0MDtcbiAgcHJpdmF0ZSBjeSA9IDM2MDtcbiAgcHJpdmF0ZSBhcmVuYVJhZGl1cyA9IDIxMDtcbiAgcHJpdmF0ZSBwYWRSYWRpdXMgPSA2MjtcbiAgcHJpdmF0ZSBpc0NvYXJzZSA9IGZhbHNlO1xuXG4gIC8vIEFuaW1hdGlvbiBzdGF0ZVxuICBwcml2YXRlIHJhZGFyU3dlZXBSYWQgPSAwO1xuICBwcml2YXRlIGNvbXBhc3NDdXJyZW50UmFkID0gMDtcbiAgcHJpdmF0ZSBjb21wYXNzVGFyZ2V0UmFkID0gMDtcbiAgcHJpdmF0ZSBwdWxzZVJpbmdBbHBoYSA9IDA7XG4gIHByaXZhdGUgcHVsc2VSaW5nUmFkaXVzID0gMDtcbiAgcHJpdmF0ZSBwdWxzZVJpbmdDb2xvciA9IDB4MzhlMmZmO1xuICBwcml2YXRlIHBhcnRpY2xlczogQnVyc3RQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZmVlZGJhY2tDb29sZG93bk1zID0gMDtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0xhYkFyZW5hU2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0T3ZlcmxheShvdmVybGF5OiBPdmVybGF5TWFuYWdlcik6IHZvaWQge1xuICAgIHRoaXMub3ZlcmxheSA9IG92ZXJsYXk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2xhYl9lbWJsZW0nKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdsYWJfZW1ibGVtJywgJ2Fzc2V0cy9zcHJpdGVzL2xhYl9lbWJsZW0ucG5nJyk7XG4gICAgfVxuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3MgY2xlYW5seVxuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLnBhZHMgPSBbXTtcbiAgICB0aGlzLmlzQ29hcnNlID0gQm9vbGVhbih3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpPy5tYXRjaGVzKTtcblxuICAgIHRoaXMuYmdHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5yYWRhckdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmFyZW5hR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjUpO1xuXG4gICAgLy8gVGl0bGUgZW1ibGVtIHNwcml0ZSBmbG9hdGluZyBnZW50bHkgb3ZlciB0aGUgcmFkYXJcbiAgICB0aGlzLnRpdGxlRW1ibGVtID0gdGhpcy5hZGQuaW1hZ2UodGhpcy5jeCwgdGhpcy5jeSwgJ2xhYl9lbWJsZW0nKS5zZXREZXB0aCg2KS5zZXRBbHBoYSgwLjI0KTtcblxuICAgIC8vIENlbnRlciBTcGVjaW1lbiAvIENvbXBhc3MgVGFyZ2V0IExlbnNcbiAgICB0aGlzLmNlbnRlckNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcih0aGlzLmN4LCB0aGlzLmN5KS5zZXREZXB0aCgxNSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5jZW50ZXJTd2F0Y2hHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuY2VudGVyTWFpblRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTYsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjZweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5jZW50ZXJTdWJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDIyLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyNkYmVhZmUnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuY2VudGVyQ29udGFpbmVyLmFkZChbdGhpcy5jZW50ZXJTd2F0Y2hHZngsIHRoaXMuY2VudGVyTWFpblRleHQsIHRoaXMuY2VudGVyU3ViVGV4dF0pO1xuXG4gICAgLy8gQnVpbGQgNCBpbnRlcmFjdGl2ZSByYWRhciBwYWRzICgwOiBUb3AsIDE6IFJpZ2h0LCAyOiBCb3R0b20sIDM6IExlZnQpXG4gICAgY29uc3Qga2V5SGludHMgPSBbJ1cgLyBcdTIxOTEnLCAnRCAvIFx1MjE5MicsICdTIC8gXHUyMTkzJywgJ0EgLyBcdTIxOTAnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3Qgc2xvdCA9IGkgYXMgUGFkU2xvdDtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMikuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBtYWluVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIC04LCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgY29uc3Qgc3ViVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDEyLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBjb2xvcjogJyNkYmVhZmUnLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgY29uc3Qga2V5VGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDMwLCBrZXlIaW50c1tzbG90XSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyM5M2M1ZmQnLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGQuem9uZSgwLCAwLCAxMzAsIDEzMCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlU2xvdElucHV0KHNsb3QpO1xuICAgICAgfSk7XG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJyB8fCB0aGlzLnNjcmVlblN0YXRlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogY29udGFpbmVyLCBzY2FsZTogMS4wNywgZHVyYXRpb246IDkwLCBlYXNlOiAnUXVhZC5lYXNlT3V0JyB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoeyB0YXJnZXRzOiBjb250YWluZXIsIHNjYWxlOiAxLCBkdXJhdGlvbjogOTAsIGVhc2U6ICdRdWFkLmVhc2VPdXQnIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW2JnLCBtYWluVGV4dCwgc3ViVGV4dCwga2V5VGV4dCwgaGl0Wm9uZV0pO1xuICAgICAgdGhpcy5wYWRzLnB1c2goe1xuICAgICAgICBzbG90LFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIGJnLFxuICAgICAgICBtYWluVGV4dCxcbiAgICAgICAgc3ViVGV4dCxcbiAgICAgICAga2V5VGV4dCxcbiAgICAgICAgaGl0Wm9uZSxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4MzhlMmZmLFxuICAgICAgICBiYXNlWDogMCxcbiAgICAgICAgYmFzZVk6IDAsXG4gICAgICAgIHJhZGl1czogdGhpcy5wYWRSYWRpdXMsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBLZXlib2FyZCBiaW5kaW5nc1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycgJiYgdGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3R1dG9yaWFsJykgcmV0dXJuO1xuICAgICAgY29uc3QgayA9IGV2LmtleS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKGsgPT09ICdhcnJvd3VwJyB8fCBrID09PSAndycgfHwgayA9PT0gJzEnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlU2xvdElucHV0KDApO1xuICAgICAgfSBlbHNlIGlmIChrID09PSAnYXJyb3dyaWdodCcgfHwgayA9PT0gJ2QnIHx8IGsgPT09ICcyJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmhhbmRsZVNsb3RJbnB1dCgxKTtcbiAgICAgIH0gZWxzZSBpZiAoayA9PT0gJ2Fycm93ZG93bicgfHwgayA9PT0gJ3MnIHx8IGsgPT09ICczJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmhhbmRsZVNsb3RJbnB1dCgyKTtcbiAgICAgIH0gZWxzZSBpZiAoayA9PT0gJ2Fycm93bGVmdCcgfHwgayA9PT0gJ2EnIHx8IGsgPT09ICc0Jykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmhhbmRsZVNsb3RJbnB1dCgzKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubGF5b3V0QXJlbmEodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKHNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0QXJlbmEoc2l6ZS53aWR0aCwgc2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0QXJlbmEodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmN4ID0gdyAqIDAuNTtcbiAgICAvLyBMZWF2ZSBzYWZlIHJvb20gYXQgdG9wIGZvciBIVUQgKyBtaXNzaW9uIGNoaXAsIGFuZCBib3R0b20gZm9yIGNvbnRyb2wgaGludCAvIHR1dG9yaWFsIGJhbm5lclxuICAgIGNvbnN0IGlzVHV0ID0gdGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3R1dG9yaWFsJztcbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gaCA8PSA0NjA7XG4gICAgY29uc3QgaXNOYXJyb3dQb3J0cmFpdCA9IHcgPD0gNjgwICYmIGggPiA0NjA7XG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzU2hvcnRMYW5kc2NhcGVcbiAgICAgID8gNjhcbiAgICAgIDogaXNOYXJyb3dQb3J0cmFpdFxuICAgICAgPyBpc1R1dFxuICAgICAgICA/IDExMlxuICAgICAgICA6IDE2NFxuICAgICAgOiBpc1R1dFxuICAgICAgPyA3NFxuICAgICAgOiAxMjQ7XG4gICAgY29uc3QgYm90dG9tUmVzZXJ2ZSA9IGlzVHV0XG4gICAgICA/IGlzU2hvcnRMYW5kc2NhcGVcbiAgICAgICAgPyAxMzBcbiAgICAgICAgOiAxOTBcbiAgICAgIDogaXNTaG9ydExhbmRzY2FwZVxuICAgICAgPyAxNFxuICAgICAgOiA0ODtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTYwLCBoIC0gdG9wUmVzZXJ2ZSAtIGJvdHRvbVJlc2VydmUpO1xuICAgIGNvbnN0IHVzYWJsZVcgPSBNYXRoLm1heCgyNDAsIHcgLSAzMik7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odXNhYmxlVywgdXNhYmxlSCk7XG5cbiAgICB0aGlzLmN5ID0gdG9wUmVzZXJ2ZSArIHVzYWJsZUggKiAwLjU7XG4gICAgdGhpcy5hcmVuYVJhZGl1cyA9IFBoYXNlci5NYXRoLkNsYW1wKG1pbkRpbSAqIDAuMzQsIDg2LCAyMTUpO1xuICAgIHRoaXMucGFkUmFkaXVzID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5hcmVuYVJhZGl1cyAqIDAuMzEsIDM0LCA2Nik7XG5cbiAgICBjb25zdCBlbWJsZW1TaXplID0gUGhhc2VyLk1hdGguQ2xhbXAobWluRGltICogMC43MiwgMTgwLCA0MjApO1xuICAgIHRoaXMudGl0bGVFbWJsZW0uc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0RGlzcGxheVNpemUoZW1ibGVtU2l6ZSwgZW1ibGVtU2l6ZSk7XG5cbiAgICB0aGlzLmNlbnRlckNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KTtcblxuICAgIGNvbnN0IG9mZnNldHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgWzAsIC10aGlzLmFyZW5hUmFkaXVzXSxcbiAgICAgIFt0aGlzLmFyZW5hUmFkaXVzLCAwXSxcbiAgICAgIFswLCB0aGlzLmFyZW5hUmFkaXVzXSxcbiAgICAgIFstdGhpcy5hcmVuYVJhZGl1cywgMF0sXG4gICAgXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYWRzW2ldO1xuICAgICAgcC5iYXNlWCA9IHRoaXMuY3ggKyBvZmZzZXRzW2ldWzBdO1xuICAgICAgcC5iYXNlWSA9IHRoaXMuY3kgKyBvZmZzZXRzW2ldWzFdO1xuICAgICAgcC5yYWRpdXMgPSB0aGlzLnBhZFJhZGl1cztcbiAgICAgIHAuY29udGFpbmVyLnNldFBvc2l0aW9uKHAuYmFzZVgsIHAuYmFzZVkpO1xuICAgICAgY29uc3QgaGl0U2l6ZSA9IE1hdGgubWF4KDg4LCB0aGlzLnBhZFJhZGl1cyAqIDIuMTUpO1xuICAgICAgcC5oaXRab25lLnNldFNpemUoaGl0U2l6ZSwgaGl0U2l6ZSk7XG4gICAgICBwLm1haW5UZXh0LnNldEZvbnRTaXplKHRoaXMucGFkUmFkaXVzIDwgNTAgPyAnMTRweCcgOiAnMTdweCcpO1xuICAgICAgcC5zdWJUZXh0LnNldEZvbnRTaXplKHRoaXMucGFkUmFkaXVzIDwgNTAgPyAnMTFweCcgOiAnMTNweCcpO1xuICAgICAgcC5rZXlUZXh0LnNldFZpc2libGUoIXRoaXMuaXNDb2Fyc2UgJiYgdGhpcy5wYWRSYWRpdXMgPj0gNDYpO1xuICAgICAgcC5rZXlUZXh0LnNldFkodGhpcy5wYWRSYWRpdXMgKiAwLjU0KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZHJhd1N0YXRpY0JhY2tkcm9wKHcsIGgpO1xuICAgIHRoaXMucmVmcmVzaEN1cnJlbnRUcmlhbFZpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3U3RhdGljQmFja2Ryb3AodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJnR3JhcGhpY3MuY2xlYXIoKTtcbiAgICAvLyBEZWVwIGxhYm9yYXRvcnkgbmF2eSBiYWNrZ3JvdW5kIHdpdGggc3VidGxlIGNvb3JkaW5hdGUgZ3JpZFxuICAgIHRoaXMuYmdHcmFwaGljcy5maWxsU3R5bGUoMHgwYjEzMjQsIDEpO1xuICAgIHRoaXMuYmdHcmFwaGljcy5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIHRoaXMuYmdHcmFwaGljcy5saW5lU3R5bGUoMSwgMHgxYzMxNTYsIDAuMzUpO1xuICAgIGNvbnN0IHN0ZXAgPSA0NDtcbiAgICBmb3IgKGxldCB4ID0gdGhpcy5jeCAlIHN0ZXA7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICAgIHRoaXMuYmdHcmFwaGljcy5saW5lQmV0d2Vlbih4LCAwLCB4LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IHRoaXMuY3kgJSBzdGVwOyB5IDwgaDsgeSArPSBzdGVwKSB7XG4gICAgICB0aGlzLmJnR3JhcGhpY3MubGluZUJldHdlZW4oMCwgeSwgdywgeSk7XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tLSBQVUJMSUMgRkxPVyBNRVRIT0RTIC0tLS1cblxuICBlbnRlclRpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5jZW50ZXJDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5wYWRzLmZvckVhY2goKHApID0+IHAuY29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpKTtcbiAgICB0aGlzLnRpdGxlRW1ibGVtLnNldFZpc2libGUodHJ1ZSkuc2V0QWxwaGEoMC4yNCk7XG4gICAgdGhpcy5vdmVybGF5LnNob3dUaXRsZSgpO1xuICB9XG5cbiAgc3RhcnRJbnRlcmFjdGl2ZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAndHV0b3JpYWwnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnRpdGxlRW1ibGVtLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMubGF5b3V0QXJlbmEodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc2V0dXBUdXRvcmlhbFN0ZXAoMCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwVHV0b3JpYWxTdGVwKHN0ZXA6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gc3RlcDtcbiAgICB0aGlzLnR1dG9yaWFsV2FpdGluZ0lucHV0ID0gc3RlcCA9PT0gMCB8fCBzdGVwID09PSAxO1xuXG4gICAgaWYgKHN0ZXAgPT09IDApIHtcbiAgICAgIC8vIEludGVyYWN0aXZlIENvbG9yIFRyaWFsXG4gICAgICB0aGlzLmNlbnRlckNvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5wYWRzLmZvckVhY2goKHApID0+IHAuY29udGFpbmVyLnNldFZpc2libGUodHJ1ZSkpO1xuICAgICAgY29uc3QgZGVtb0NvbG9yOiBDb2xvclRyaWFsU3BlYyA9IHtcbiAgICAgICAga2luZDogJ2NvbG9yJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdnb2x1Ym95JyxcbiAgICAgICAgaGV4OiAnIzZiZTBmZicsXG4gICAgICAgIGNvbG9ySW50OiAweDZiZTBmZixcbiAgICAgICAgc3dhdGNoTmFtZTogJ1NreSBCbHVlJyxcbiAgICAgICAgaXNCb3VuZGFyeUVkZ2U6IGZhbHNlLFxuICAgICAgICBwcm9tcHQ6ICdUdXRvcmlhbDogTWF0Y2ggU2t5IEJsdWUgKEdvbHVib3kpIGF0IHRoZSBUT1AhJyxcbiAgICAgIH07XG4gICAgICB0aGlzLnRyaWFscyA9IFtkZW1vQ29sb3JdO1xuICAgICAgdGhpcy50cmlhbEluZGV4ID0gMDtcbiAgICAgIHRoaXMucmVmcmVzaEN1cnJlbnRUcmlhbFZpc3VhbHMoKTtcbiAgICAgIHRoaXMub3ZlcmxheS51cGRhdGVIdWQoe1xuICAgICAgICBsZXZlbExhYmVsOiAnVFVUT1JJQUwnLFxuICAgICAgICB0cmlhbEluZGV4OiAwLFxuICAgICAgICB0b3RhbFRyaWFsczogMixcbiAgICAgICAgc2NvcmU6IDAsXG4gICAgICAgIHN0cmVhazogMCxcbiAgICAgICAgbXVsdGlwbGllcjogMSxcbiAgICAgICAgdGltZVJlbWFpbmluZ1NlYzogOTksXG4gICAgICAgIG1pc3Npb25UZXh0OiBkZW1vQ29sb3IucHJvbXB0LFxuICAgICAgfSk7XG4gICAgICB0aGlzLm92ZXJsYXkuc2hvd1R1dG9yaWFsQmFubmVyKHtcbiAgICAgICAgc3RlcExhYmVsOiAnSU5URVJBQ1RJVkUgVFVUT1JJQUwgXHUyMDIyIFNURVAgMSBPRiAzJyxcbiAgICAgICAgdGV4dDogJ1dlbGNvbWUsIEV4cGVyaW1lbnRlciEgSW4gcHN5Y2hvbGluZ3Vpc3RpY3MgKHRoZSBzdHVkeSBvZiBsYW5ndWFnZSAmIHRoZSBicmFpbiksIHdlIG1lYXN1cmUgcmVhY3Rpb24gc3BlZWQuIFRhcCB0aGUgVE9QIFwiU0tZIEJMVUUgKEdvbHVib3kpXCIgd2VkZ2VcdTIwMTRvciBwcmVzcyBXIC8gXHUyMTkxXHUyMDE0dG8gc29ydCB0aGUgZ2xvd2luZyBjZW50ZXIgY29sb3IhJyxcbiAgICAgICAgYWN0aW9uSGludDogdGhpcy5pc0NvYXJzZSA/ICdUYXAgU0tZIEJMVUUgKFRvcCkgdG8gY29udGludWUnIDogJ0NsaWNrIFNLWSBCTFVFIChUb3ApIG9yIHByZXNzIFcgLyBcdTIxOTEnLFxuICAgICAgICBzaG93TmV4dEJ0bjogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHN0ZXAgPT09IDEpIHtcbiAgICAgIC8vIEludGVyYWN0aXZlIENvbXBhc3MgVHJpYWxcbiAgICAgIHRoaXMuY2VudGVyQ29udGFpbmVyLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnBhZHMuZm9yRWFjaCgocCkgPT4gcC5jb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKSk7XG4gICAgICBjb25zdCBkZW1vQ29tcGFzczogQ29tcGFzc1RyaWFsU3BlYyA9IHtcbiAgICAgICAga2luZDogJ2NvbXBhc3MnLFxuICAgICAgICB0YXJnZXREaXI6ICdOJyxcbiAgICAgICAgbm9ydGhBbmdsZURlZzogOTAsXG4gICAgICAgIG1lbnRhbENvbXBhc3NNb2RlOiBmYWxzZSxcbiAgICAgICAgcHJvbXB0OiAnVHV0b3JpYWw6IENvbXBhc3Mgcm90YXRlZCEgVGFwIFRSVUUgTk9SVEggKFJpZ2h0KSEnLFxuICAgICAgfTtcbiAgICAgIHRoaXMudHJpYWxzID0gW2RlbW9Db21wYXNzXTtcbiAgICAgIHRoaXMudHJpYWxJbmRleCA9IDA7XG4gICAgICB0aGlzLmNvbXBhc3NUYXJnZXRSYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZCg5MCk7XG4gICAgICBsYWJBdWRpby5wbGF5V2hvb3NoKCk7XG4gICAgICB0aGlzLnJlZnJlc2hDdXJyZW50VHJpYWxWaXN1YWxzKCk7XG4gICAgICB0aGlzLm92ZXJsYXkudXBkYXRlSHVkKHtcbiAgICAgICAgbGV2ZWxMYWJlbDogJ1RVVE9SSUFMJyxcbiAgICAgICAgdHJpYWxJbmRleDogMSxcbiAgICAgICAgdG90YWxUcmlhbHM6IDIsXG4gICAgICAgIHNjb3JlOiAxMDAsXG4gICAgICAgIHN0cmVhazogMSxcbiAgICAgICAgbXVsdGlwbGllcjogMSxcbiAgICAgICAgdGltZVJlbWFpbmluZ1NlYzogOTksXG4gICAgICAgIG1pc3Npb25UZXh0OiBkZW1vQ29tcGFzcy5wcm9tcHQsXG4gICAgICB9KTtcbiAgICAgIHRoaXMub3ZlcmxheS5zaG93VHV0b3JpYWxCYW5uZXIoe1xuICAgICAgICBzdGVwTGFiZWw6ICdJTlRFUkFDVElWRSBUVVRPUklBTCBcdTIwMjIgU1RFUCAyIE9GIDMnLFxuICAgICAgICB0ZXh0OiAnQXdlc29tZSEgTmV4dCwgdGVzdCBjYXJkaW5hbCBkaXJlY3Rpb25zIChmaXhlZCBOb3J0aC9Tb3V0aC9FYXN0L1dlc3QpLiBOb3RpY2UgdGhlIHJlZCBOT1JUSCBhcnJvdyByb3RhdGVkIHRvIHRoZSBSSUdIVC4gVGFwIHRoZSBSSUdIVCBcIk5cIiBwYWRcdTIwMTRvciBwcmVzcyBEIC8gXHUyMTkyIScsXG4gICAgICAgIGFjdGlvbkhpbnQ6IHRoaXMuaXNDb2Fyc2UgPyAnVGFwIE5PUlRIIChSaWdodCkgdG8gY29udGludWUnIDogJ0NsaWNrIE5PUlRIIChSaWdodCkgb3IgcHJlc3MgRCAvIFx1MjE5MicsXG4gICAgICAgIHNob3dOZXh0QnRuOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBSZWFkeSB0byBsYXVuY2ggTGFiIDFcbiAgICAgIHRoaXMudHV0b3JpYWxXYWl0aW5nSW5wdXQgPSBmYWxzZTtcbiAgICAgIG1hcmtUdXRvcmlhbENvbXBsZXRlKCk7XG4gICAgICBsYWJBdWRpby5wbGF5VW5sb2NrKCk7XG4gICAgICB0aGlzLm92ZXJsYXkuc2hvd1R1dG9yaWFsQmFubmVyKHtcbiAgICAgICAgc3RlcExhYmVsOiAnSU5URVJBQ1RJVkUgVFVUT1JJQUwgXHUyMDIyIFNURVAgMyBPRiAzJyxcbiAgICAgICAgdGV4dDogJ1lvdSBhcmUgcmVhZHkhIFJlbWVtYmVyOiBmYXN0LCBhY2N1cmF0ZSBhbnN3ZXJzIGJ1aWxkIFN0cmVhayBNdWx0aXBsaWVycyAodXAgdG8geDUpLiBMZXQgdXMgZGlzY292ZXIgd2hldGhlciBsYW5ndWFnZSB0cmFwcyB0aG91Z2h0XHUyMDE0b3IgZ2VudGx5IG51ZGdlcyBhdHRlbnRpb24hJyxcbiAgICAgICAgYWN0aW9uSGludDogJ1JlYWR5IGZvciBMYWIgMTogQ29sb3IgQm91bmRhcnkgTGFiJyxcbiAgICAgICAgc2hvd05leHRCdG46IHRydWUsXG4gICAgICAgIG5leHRMYWJlbDogJ0VOVEVSIExBQiAxJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIGFkdmFuY2VUdXRvcmlhbE5leHQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICd0dXRvcmlhbCcpIHJldHVybjtcbiAgICBsYWJBdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLm92ZXJsYXkuaGlkZVR1dG9yaWFsQmFubmVyKCk7XG4gICAgdGhpcy5zdGFydExldmVsKDEpO1xuICB9XG5cbiAgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGxhYkF1ZGlvLnBsYXlDbGljaygpO1xuICAgIG1hcmtUdXRvcmlhbENvbXBsZXRlKCk7XG4gICAgdGhpcy5vdmVybGF5LmhpZGVUdXRvcmlhbEJhbm5lcigpO1xuICAgIHRoaXMuc3RhcnRMZXZlbCgxKTtcbiAgfVxuXG4gIHN0YXJ0TGV2ZWwobGV2ZWxJZDogTGV2ZWxJZCk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJZCA9IGxldmVsSWQ7XG4gICAgdGhpcy50cmlhbHMgPSBidWlsZExldmVsVHJpYWxzKGxldmVsSWQpO1xuICAgIHRoaXMudHJpYWxJbmRleCA9IDA7XG4gICAgdGhpcy5yZXN1bHRzID0gW107XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMubWF4U3RyZWFrID0gMDtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmdTZWMgPSBMRVZFTF9NRVRBW2xldmVsSWRdLmR1cmF0aW9uU2VjO1xuICAgIHRoaXMudHJpYWxFbGFwc2VkTXMgPSAwO1xuICAgIHRoaXMuc2hvd25Cb3VuZGFyeVJ1bGUgPSBmYWxzZTtcbiAgICB0aGlzLnNob3duTWVudGFsQ29tcGFzc1J1bGUgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RUaWNrU2Vjb25kID0gLTE7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcblxuICAgIHRoaXMudGl0bGVFbWJsZW0uc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5vdmVybGF5LmhpZGVUdXRvcmlhbEJhbm5lcigpO1xuICAgIHRoaXMub3ZlcmxheS5zaG93R2FtZXBsYXlIdWQodHJ1ZSk7XG4gICAgdGhpcy5sYXlvdXRBcmVuYSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICAvLyBTaG93IGF1dG8tdHJpZ2dlcmVkIGZyaWVuZGx5IExhYiBCcmllZmluZyBmaXJzdFxuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAnYnJpZWZpbmcnO1xuICAgIHRoaXMucGVuZGluZ0JyaWVmaW5nS2luZCA9ICdsZXZlbFN0YXJ0JztcbiAgICB0aGlzLmNlbnRlckNvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMucGFkcy5mb3JFYWNoKChwKSA9PiBwLmNvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpKTtcbiAgICB0aGlzLnJlZnJlc2hDdXJyZW50VHJpYWxWaXN1YWxzKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5vdmVybGF5LnNob3dCcmllZmluZyhMRVZFTF9CUklFRklOR1NbbGV2ZWxJZF0pO1xuICB9XG5cbiAgb25CcmllZmluZ0Rpc21pc3NlZCgpOiB2b2lkIHtcbiAgICBsYWJBdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnBlbmRpbmdCcmllZmluZ0tpbmQgPSBudWxsO1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAncGxheWluZyc7XG4gICAgdGhpcy50cmlhbEVsYXBzZWRNcyA9IDA7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5yZWZyZXNoQ3VycmVudFRyaWFsVmlzdWFscygpO1xuICB9XG5cbiAgc2V0TW9kYWxQYXVzZWQocGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwYXVzZWQ7XG4gIH1cblxuICAvLyAtLS0tIElOUFVUICYgVFJJQUwgRVZBTFVBVElPTiAtLS0tXG5cbiAgaGFuZGxlU2xvdElucHV0KHNsb3Q6IFBhZFNsb3QpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5mZWVkYmFja0Nvb2xkb3duTXMgPiAwKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgaWYgKCF0aGlzLnR1dG9yaWFsV2FpdGluZ0lucHV0KSByZXR1cm47XG4gICAgICBjb25zdCBleHBlY3RlZCA9IHRoaXMudHV0b3JpYWxTdGVwID09PSAwID8gMCA6IDE7XG4gICAgICBpZiAoc2xvdCA9PT0gZXhwZWN0ZWQpIHtcbiAgICAgICAgbGFiQXVkaW8ucGxheUNvcnJlY3QoMik7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnBhZHNbc2xvdF0uYmFzZVgsIHRoaXMucGFkc1tzbG90XS5iYXNlWSwgdGhpcy5wYWRzW3Nsb3RdLmFjY2VudENvbG9yLCAxOCk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5wYWRzW3Nsb3RdLmJhc2VYLCB0aGlzLnBhZHNbc2xvdF0uYmFzZVkgLSAyNCwgJ05JQ0UhJywgJyMyZWU1OWQnKTtcbiAgICAgICAgdGhpcy50dXRvcmlhbFdhaXRpbmdJbnB1dCA9IGZhbHNlO1xuICAgICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNDIwLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgICAgICAgIHRoaXMuc2V0dXBUdXRvcmlhbFN0ZXAodGhpcy50dXRvcmlhbFN0ZXAgKyAxKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgbGFiQXVkaW8ucGxheVdyb25nKCk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5wYWRzW3Nsb3RdLmJhc2VYLCB0aGlzLnBhZHNbc2xvdF0uYmFzZVkgLSAyNCwgJ1RyeSB0aGUgaGlnaGxpZ2h0ZWQgcGFkIScsICcjZmY2YjdhJyk7XG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0Q29ycmVjdFBhZChleHBlY3RlZCBhcyBQYWRTbG90KTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgdHJpYWwgPSB0aGlzLnRyaWFsc1t0aGlzLnRyaWFsSW5kZXhdO1xuICAgIGlmICghdHJpYWwgfHwgdHJpYWwua2luZCA9PT0gJ215dGgnKSByZXR1cm47XG5cbiAgICBjb25zdCByZWFjdGlvbk1zID0gTWF0aC5tYXgoMTIwLCBNYXRoLnJvdW5kKHRoaXMudHJpYWxFbGFwc2VkTXMpKTtcbiAgICBsZXQgZXhwZWN0ZWRTbG90OiBQYWRTbG90ID0gMDtcbiAgICBpZiAodHJpYWwua2luZCA9PT0gJ2NvbG9yJykge1xuICAgICAgY29uc3QgY2F0ID0gQ09MT1JfQ0FURUdPUklFUy5maW5kKChjKSA9PiBjLmlkID09PSB0cmlhbC5jYXRlZ29yeSk7XG4gICAgICBleHBlY3RlZFNsb3QgPSBjYXQgPyBjYXQuc2xvdCA6IDA7XG4gICAgfSBlbHNlIGlmICh0cmlhbC5raW5kID09PSAnY29tcGFzcycpIHtcbiAgICAgIGNvbnN0IHNsb3RzID0gZ2V0U2xvdENhcmRpbmFscyh0cmlhbC5ub3J0aEFuZ2xlRGVnKTtcbiAgICAgIGV4cGVjdGVkU2xvdCA9IE1hdGgubWF4KDAsIHNsb3RzLmluZGV4T2YodHJpYWwudGFyZ2V0RGlyKSkgYXMgUGFkU2xvdDtcbiAgICB9XG5cbiAgICBjb25zdCBpc0NvcnJlY3QgPSBzbG90ID09PSBleHBlY3RlZFNsb3Q7XG4gICAgdGhpcy5yZXN1bHRzLnB1c2goe1xuICAgICAga2luZDogdHJpYWwua2luZCxcbiAgICAgIGNvcnJlY3Q6IGlzQ29ycmVjdCxcbiAgICAgIHJlYWN0aW9uTXMsXG4gICAgICBpc0JvdW5kYXJ5RWRnZTogdHJpYWwua2luZCA9PT0gJ2NvbG9yJyA/IHRyaWFsLmlzQm91bmRhcnlFZGdlIDogdW5kZWZpbmVkLFxuICAgICAgbWVudGFsQ29tcGFzc01vZGU6IHRyaWFsLmtpbmQgPT09ICdjb21wYXNzJyA/IHRyaWFsLm1lbnRhbENvbXBhc3NNb2RlIDogdW5kZWZpbmVkLFxuICAgIH0pO1xuXG4gICAgY29uc3QgcGFkID0gdGhpcy5wYWRzW3Nsb3RdO1xuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLm1heFN0cmVhayA9IE1hdGgubWF4KHRoaXMubWF4U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICBjb25zdCBtdWx0ID0gdGhpcy5nZXRNdWx0aXBsaWVyKCk7XG4gICAgICBjb25zdCBzcGVlZEJvbnVzID0gcmVhY3Rpb25NcyA8IDkwMCA/IDYwIDogcmVhY3Rpb25NcyA8IDE0MDAgPyAzNSA6IDEwO1xuICAgICAgY29uc3QgcHRzID0gKDEwMCArIHNwZWVkQm9udXMpICogbXVsdDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuXG4gICAgICBsYWJBdWRpby5wbGF5Q29ycmVjdCh0aGlzLnN0cmVhayk7XG4gICAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTQpO1xuICAgICAgfVxuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHBhZC5iYXNlWCwgcGFkLmJhc2VZLCBwYWQuYWNjZW50Q29sb3IsIDIwKTtcbiAgICAgIHRoaXMudHJpZ2dlclB1bHNlUmluZyhwYWQuYWNjZW50Q29sb3IpO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChcbiAgICAgICAgcGFkLmJhc2VYLFxuICAgICAgICBwYWQuYmFzZVkgLSAyOCxcbiAgICAgICAgYCR7cmVhY3Rpb25Nc30gbXMgXHUyMDIyICske3B0c30ke211bHQgPiAxID8gYCAoeCR7bXVsdH0pYCA6ICcnfWAsXG4gICAgICAgICcjMmVlNTlkJ1xuICAgICAgKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuY2VudGVyQ29udGFpbmVyLFxuICAgICAgICBzY2FsZTogMS4xMixcbiAgICAgICAgZHVyYXRpb246IDkwLFxuICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICBsYWJBdWRpby5wbGF5V3JvbmcoKTtcbiAgICAgIHRoaXMudHJpZ2dlclB1bHNlUmluZygweGZmNmI3YSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHBhZC5iYXNlWCwgcGFkLmJhc2VZIC0gMjgsICdNaXNzZWQgXHUyMDE0IENoZWNrIEhpZ2hsaWdodCcsICcjZmY2YjdhJyk7XG4gICAgICB0aGlzLmhpZ2hsaWdodENvcnJlY3RQYWQoZXhwZWN0ZWRTbG90KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuY2VudGVyQ29udGFpbmVyLFxuICAgICAgICB4OiB0aGlzLmN4ICsgOSxcbiAgICAgICAgZHVyYXRpb246IDUwLFxuICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICByZXBlYXQ6IDIsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHRoaXMuY2VudGVyQ29udGFpbmVyLnNldFgodGhpcy5jeCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmZlZWRiYWNrQ29vbGRvd25NcyA9IDI2MDtcbiAgICB0aGlzLnN5bmNIdWQoKTtcblxuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgyODAsICgpID0+IHtcbiAgICAgIHRoaXMuYWR2YW5jZVRvTmV4dFRyaWFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBvbk15dGhBbnN3ZXJlZChjaG9pY2U6ICdteXRoJyB8ICdudWRnZScpOiB2b2lkIHtcbiAgICBjb25zdCB0cmlhbCA9IHRoaXMudHJpYWxzW3RoaXMudHJpYWxJbmRleF07XG4gICAgaWYgKCF0cmlhbCB8fCB0cmlhbC5raW5kICE9PSAnbXl0aCcpIHJldHVybjtcbiAgICBjb25zdCBjb3JyZWN0ID0gY2hvaWNlID09PSB0cmlhbC5jb3JyZWN0QW5zd2VyO1xuICAgIHRoaXMucmVzdWx0cy5wdXNoKHtcbiAgICAgIGtpbmQ6ICdteXRoJyxcbiAgICAgIGNvcnJlY3QsXG4gICAgICByZWFjdGlvbk1zOiBNYXRoLnJvdW5kKHRoaXMudHJpYWxFbGFwc2VkTXMpLFxuICAgIH0pO1xuICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5tYXhTdHJlYWsgPSBNYXRoLm1heCh0aGlzLm1heFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgdGhpcy5zY29yZSArPSAyMDAgKiB0aGlzLmdldE11bHRpcGxpZXIoKTtcbiAgICAgIGxhYkF1ZGlvLnBsYXlDb3JyZWN0KHRoaXMuc3RyZWFrKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgbGFiQXVkaW8ucGxheVdyb25nKCk7XG4gICAgfVxuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgb25NeXRoQ29udGludWUoKTogdm9pZCB7XG4gICAgbGFiQXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmFkdmFuY2VUb05leHRUcmlhbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVG9OZXh0VHJpYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJyAmJiB0aGlzLnNjcmVlblN0YXRlICE9PSAnbXl0aCcpIHJldHVybjtcbiAgICB0aGlzLnRyaWFsSW5kZXggKz0gMTtcbiAgICB0aGlzLnRyaWFsRWxhcHNlZE1zID0gMDtcblxuICAgIGlmICh0aGlzLnRyaWFsSW5kZXggPj0gdGhpcy50cmlhbHMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmZpbmlzaExldmVsKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0VHJpYWwgPSB0aGlzLnRyaWFsc1t0aGlzLnRyaWFsSW5kZXhdO1xuXG4gICAgLy8gQXV0by10cmlnZ2VyIGZyaWVuZGx5IGV4cGxhbmF0aW9uIHBvcC11cCB3aGVuIGEgbmV3IG1pZC1sZXZlbCBydWxlIGFycml2ZXMhXG4gICAgaWYgKFxuICAgICAgdGhpcy5sZXZlbElkID09PSAxICYmXG4gICAgICBuZXh0VHJpYWwua2luZCA9PT0gJ2NvbG9yJyAmJlxuICAgICAgbmV4dFRyaWFsLmlzQm91bmRhcnlFZGdlICYmXG4gICAgICAhdGhpcy5zaG93bkJvdW5kYXJ5UnVsZVxuICAgICkge1xuICAgICAgdGhpcy5zaG93bkJvdW5kYXJ5UnVsZSA9IHRydWU7XG4gICAgICB0aGlzLnNjcmVlblN0YXRlID0gJ2JyaWVmaW5nJztcbiAgICAgIHRoaXMucGVuZGluZ0JyaWVmaW5nS2luZCA9ICdtaWRSdWxlJztcbiAgICAgIHRoaXMucmVmcmVzaEN1cnJlbnRUcmlhbFZpc3VhbHMoKTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgdGhpcy5vdmVybGF5LnNob3dCcmllZmluZyhNSURfTEVWRUxfUlVMRVMuYm91bmRhcnlFZGdlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoXG4gICAgICB0aGlzLmxldmVsSWQgPT09IDIgJiZcbiAgICAgIG5leHRUcmlhbC5raW5kID09PSAnY29tcGFzcycgJiZcbiAgICAgIG5leHRUcmlhbC5tZW50YWxDb21wYXNzTW9kZSAmJlxuICAgICAgIXRoaXMuc2hvd25NZW50YWxDb21wYXNzUnVsZVxuICAgICkge1xuICAgICAgdGhpcy5zaG93bk1lbnRhbENvbXBhc3NSdWxlID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAnYnJpZWZpbmcnO1xuICAgICAgdGhpcy5wZW5kaW5nQnJpZWZpbmdLaW5kID0gJ21pZFJ1bGUnO1xuICAgICAgdGhpcy5yZWZyZXNoQ3VycmVudFRyaWFsVmlzdWFscygpO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB0aGlzLm92ZXJsYXkuc2hvd0JyaWVmaW5nKE1JRF9MRVZFTF9SVUxFUy5tZW50YWxDb21wYXNzKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobmV4dFRyaWFsLmtpbmQgPT09ICdteXRoJykge1xuICAgICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdteXRoJztcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgdGhpcy5vdmVybGF5LnNob3dNeXRoVHJpYWwobmV4dFRyaWFsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobmV4dFRyaWFsLmtpbmQgPT09ICdjb21wYXNzJykge1xuICAgICAgdGhpcy5jb21wYXNzVGFyZ2V0UmFkID0gUGhhc2VyLk1hdGguRGVnVG9SYWQobmV4dFRyaWFsLm5vcnRoQW5nbGVEZWcpO1xuICAgICAgbGFiQXVkaW8ucGxheVdob29zaCgpO1xuICAgIH1cblxuICAgIHRoaXMucmVmcmVzaEN1cnJlbnRUcmlhbFZpc3VhbHMoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoTGV2ZWwodGltZWRPdXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gdGltZWRPdXQgPyAnZ2FtZW92ZXInIDogJ3JlcG9ydCc7XG4gICAgaWYgKCF0aW1lZE91dCkge1xuICAgICAgLy8gVGltZSBib251c1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZ1NlYyAqIDgpO1xuICAgICAgbGFiQXVkaW8ucGxheVVubG9jaygpO1xuICAgIH0gZWxzZSB7XG4gICAgICBsYWJBdWRpby5wbGF5V3JvbmcoKTtcbiAgICB9XG5cbiAgICBjb25zdCB0aW1lZFJlc3VsdHMgPSB0aGlzLnJlc3VsdHMuZmlsdGVyKChyKSA9PiByLmtpbmQgIT09ICdteXRoJyk7XG4gICAgY29uc3QgYXZnUmVhY3Rpb25NcyA9XG4gICAgICB0aW1lZFJlc3VsdHMubGVuZ3RoID4gMFxuICAgICAgICA/IHRpbWVkUmVzdWx0cy5yZWR1Y2UoKGFjYywgcikgPT4gYWNjICsgci5yZWFjdGlvbk1zLCAwKSAvIHRpbWVkUmVzdWx0cy5sZW5ndGhcbiAgICAgICAgOiAwO1xuXG4gICAgY29uc3QgYXZnT2YgPSAoYXJyOiBUcmlhbFJlc3VsdFtdKSA9PlxuICAgICAgYXJyLmxlbmd0aCA+IDAgPyBhcnIucmVkdWNlKChhLCByKSA9PiBhICsgci5yZWFjdGlvbk1zLCAwKSAvIGFyci5sZW5ndGggOiAwO1xuXG4gICAgY29uc3QgY29sb3JDb3JlID0gdGhpcy5yZXN1bHRzLmZpbHRlcigocikgPT4gci5raW5kID09PSAnY29sb3InICYmICFyLmlzQm91bmRhcnlFZGdlKTtcbiAgICBjb25zdCBjb2xvckJvdW5kID0gdGhpcy5yZXN1bHRzLmZpbHRlcigocikgPT4gci5raW5kID09PSAnY29sb3InICYmIHIuaXNCb3VuZGFyeUVkZ2UpO1xuICAgIGNvbnN0IGNvbXBTdGQgPSB0aGlzLnJlc3VsdHMuZmlsdGVyKChyKSA9PiByLmtpbmQgPT09ICdjb21wYXNzJyAmJiAhci5tZW50YWxDb21wYXNzTW9kZSk7XG4gICAgY29uc3QgY29tcE1lbnRhbCA9IHRoaXMucmVzdWx0cy5maWx0ZXIoKHIpID0+IHIua2luZCA9PT0gJ2NvbXBhc3MnICYmIHIubWVudGFsQ29tcGFzc01vZGUpO1xuICAgIGNvbnN0IG15dGhSZXMgPSB0aGlzLnJlc3VsdHMuZmlsdGVyKChyKSA9PiByLmtpbmQgPT09ICdteXRoJyk7XG5cbiAgICBjb25zdCBjb3JyZWN0Q291bnQgPSB0aGlzLnJlc3VsdHMuZmlsdGVyKChyKSA9PiByLmNvcnJlY3QpLmxlbmd0aDtcbiAgICBjb25zdCBhY2N1cmFjeSA9IHRoaXMucmVzdWx0cy5sZW5ndGggPiAwID8gY29ycmVjdENvdW50IC8gdGhpcy5yZXN1bHRzLmxlbmd0aCA6IDA7XG4gICAgY29uc3QgcGFzc2VkID0gIXRpbWVkT3V0ICYmIGFjY3VyYWN5ID49IDAuNTtcblxuICAgIGNvbnN0IHN0YXRzOiBMZXZlbFN0YXRzID0ge1xuICAgICAgbGV2ZWxJZDogdGhpcy5sZXZlbElkLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBjb3JyZWN0Q291bnQsXG4gICAgICB0b3RhbENvdW50OiB0aGlzLnJlc3VsdHMubGVuZ3RoLFxuICAgICAgbWF4U3RyZWFrOiB0aGlzLm1heFN0cmVhayxcbiAgICAgIGF2Z1JlYWN0aW9uTXMsXG4gICAgICBjb2xvckNvcmVBdmdNczogYXZnT2YoY29sb3JDb3JlKSxcbiAgICAgIGNvbG9yQm91bmRhcnlBdmdNczogYXZnT2YoY29sb3JCb3VuZCksXG4gICAgICBjb21wYXNzU3RhbmRhcmRBdmdNczogYXZnT2YoY29tcFN0ZCksXG4gICAgICBjb21wYXNzTWVudGFsQXZnTXM6IGF2Z09mKGNvbXBNZW50YWwpLFxuICAgICAgbXl0aENvcnJlY3Q6IG15dGhSZXMuZmlsdGVyKChyKSA9PiByLmNvcnJlY3QpLmxlbmd0aCxcbiAgICAgIG15dGhUb3RhbDogbXl0aFJlcy5sZW5ndGgsXG4gICAgICB0aW1lUmVtYWluaW5nU2VjOiB0aGlzLnRpbWVSZW1haW5pbmdTZWMsXG4gICAgfTtcblxuICAgIHJlY29yZExldmVsUHJvZ3Jlc3ModGhpcy5sZXZlbElkLCBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLCBhdmdSZWFjdGlvbk1zLCBwYXNzZWQpO1xuICAgIHRoaXMub3ZlcmxheS5zaG93TGFiUmVwb3J0KHN0YXRzLCB0aW1lZE91dCk7XG4gIH1cblxuICAvLyAtLS0tIFZJU1VBTCBSRU5ERVJJTkcgLS0tLVxuXG4gIHByaXZhdGUgcmVmcmVzaEN1cnJlbnRUcmlhbFZpc3VhbHMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0aXRsZScpIHJldHVybjtcbiAgICBjb25zdCB0cmlhbCA9IHRoaXMudHJpYWxzW3RoaXMudHJpYWxJbmRleF07XG4gICAgaWYgKCF0cmlhbCB8fCB0cmlhbC5raW5kID09PSAnbXl0aCcpIHJldHVybjtcblxuICAgIGlmICh0cmlhbC5raW5kID09PSAnY29sb3InKSB7XG4gICAgICAvLyBEcmF3IDQgY29sb3Itd2hlZWwgY2F0ZWdvcnkgcGFkc1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgY29uc3QgY2F0ID0gQ09MT1JfQ0FURUdPUklFU1tpXTtcbiAgICAgICAgY29uc3QgcGFkID0gdGhpcy5wYWRzW2NhdC5zbG90XTtcbiAgICAgICAgcGFkLmFjY2VudENvbG9yID0gY2F0LmNvbG9ySW50O1xuICAgICAgICBwYWQubWFpblRleHQuc2V0VGV4dChjYXQubGFiZWwpO1xuICAgICAgICBwYWQuc3ViVGV4dC5zZXRUZXh0KGNhdC5zdWJsYWJlbCk7XG4gICAgICAgIHRoaXMuZHJhd1BhZENpcmNsZShwYWQsIGNhdC5jb2xvckludCwgdHJ1ZSk7XG4gICAgICB9XG4gICAgICAvLyBEcmF3IGNlbnRyYWwgY29sb3Igc3dhdGNoIGxlbnNcbiAgICAgIGNvbnN0IHN3YXRjaFIgPSBNYXRoLm1heCgzNiwgdGhpcy5wYWRSYWRpdXMgKiAwLjkyKTtcbiAgICAgIHRoaXMuY2VudGVyU3dhdGNoR2Z4LmNsZWFyKCk7XG4gICAgICB0aGlzLmNlbnRlclN3YXRjaEdmeC5maWxsU3R5bGUoMHgwYjE1MmEsIDEpO1xuICAgICAgdGhpcy5jZW50ZXJTd2F0Y2hHZnguZmlsbENpcmNsZSgwLCAwLCBzd2F0Y2hSICsgMTApO1xuICAgICAgdGhpcy5jZW50ZXJTd2F0Y2hHZngubGluZVN0eWxlKDMsIDB4MzhlMmZmLCAwLjcpO1xuICAgICAgdGhpcy5jZW50ZXJTd2F0Y2hHZnguc3Ryb2tlQ2lyY2xlKDAsIDAsIHN3YXRjaFIgKyAxMCk7XG4gICAgICB0aGlzLmNlbnRlclN3YXRjaEdmeC5maWxsU3R5bGUodHJpYWwuY29sb3JJbnQsIDEpO1xuICAgICAgdGhpcy5jZW50ZXJTd2F0Y2hHZnguZmlsbENpcmNsZSgwLCAwLCBzd2F0Y2hSKTtcbiAgICAgIHRoaXMuY2VudGVyU3dhdGNoR2Z4LmxpbmVTdHlsZSgyLCAweGZmZmZmZiwgMC41KTtcbiAgICAgIHRoaXMuY2VudGVyU3dhdGNoR2Z4LnN0cm9rZUNpcmNsZSgwLCAwLCBzd2F0Y2hSIC0gNCk7XG5cbiAgICAgIHRoaXMuY2VudGVyTWFpblRleHQuc2V0VGV4dCgnJykuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmNlbnRlclN1YlRleHRcbiAgICAgICAgLnNldFRleHQodHJpYWwuaXNCb3VuZGFyeUVkZ2UgPyAnRURHRSBCTFVFJyA6ICdTV0FUQ0gnKVxuICAgICAgICAuc2V0WShzd2F0Y2hSICsgMjQpXG4gICAgICAgIC5zZXRDb2xvcih0cmlhbC5pc0JvdW5kYXJ5RWRnZSA/ICcjZmZkMTY2JyA6ICcjOTNjNWZkJylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIGlmICh0cmlhbC5raW5kID09PSAnY29tcGFzcycpIHtcbiAgICAgIGNvbnN0IHNsb3REaXJzID0gZ2V0U2xvdENhcmRpbmFscyh0cmlhbC5ub3J0aEFuZ2xlRGVnKTtcbiAgICAgIGNvbnN0IGRpck5hbWVzOiBSZWNvcmQ8Q2FyZGluYWxEaXIsIHN0cmluZz4gPSB7XG4gICAgICAgIE46ICdOT1JUSCcsXG4gICAgICAgIEU6ICdFQVNUJyxcbiAgICAgICAgUzogJ1NPVVRIJyxcbiAgICAgICAgVzogJ1dFU1QnLFxuICAgICAgfTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGRpciA9IHNsb3REaXJzW2ldO1xuICAgICAgICBjb25zdCBwYWQgPSB0aGlzLnBhZHNbaV07XG4gICAgICAgIGNvbnN0IGlzTm9ydGggPSBkaXIgPT09ICdOJztcbiAgICAgICAgY29uc3QgY29sID0gaXNOb3J0aCA/IDB4ZmY1Yzc0IDogMHgyYTZkZjQ7XG4gICAgICAgIHBhZC5hY2NlbnRDb2xvciA9IGNvbDtcbiAgICAgICAgaWYgKHRyaWFsLm1lbnRhbENvbXBhc3NNb2RlICYmICFpc05vcnRoKSB7XG4gICAgICAgICAgcGFkLm1haW5UZXh0LnNldFRleHQoJ1x1MjAyMicpO1xuICAgICAgICAgIHBhZC5zdWJUZXh0LnNldFRleHQoJ0NvbXBhc3MnKTtcbiAgICAgICAgICB0aGlzLmRyYXdQYWRDaXJjbGUocGFkLCAweDI2NDE3MywgZmFsc2UpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHBhZC5tYWluVGV4dC5zZXRUZXh0KGRpcik7XG4gICAgICAgICAgcGFkLnN1YlRleHQuc2V0VGV4dChkaXJOYW1lc1tkaXJdKTtcbiAgICAgICAgICB0aGlzLmRyYXdQYWRDaXJjbGUocGFkLCBjb2wsIGlzTm9ydGgpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIERyYXcgY2VudHJhbCBjb21wYXNzIHRhcmdldCBtaXNzaW9uIGxlbnNcbiAgICAgIGNvbnN0IGxlbnNSID0gTWF0aC5tYXgoNDIsIHRoaXMucGFkUmFkaXVzICogMC45NSk7XG4gICAgICB0aGlzLmNlbnRlclN3YXRjaEdmeC5jbGVhcigpO1xuICAgICAgdGhpcy5jZW50ZXJTd2F0Y2hHZnguZmlsbFN0eWxlKDB4MGQxYjM2LCAwLjk2KTtcbiAgICAgIHRoaXMuY2VudGVyU3dhdGNoR2Z4LmZpbGxDaXJjbGUoMCwgMCwgbGVuc1IgKyA4KTtcbiAgICAgIHRoaXMuY2VudGVyU3dhdGNoR2Z4LmxpbmVTdHlsZSgzLCAweGZmZDE2NiwgMC45KTtcbiAgICAgIHRoaXMuY2VudGVyU3dhdGNoR2Z4LnN0cm9rZUNpcmNsZSgwLCAwLCBsZW5zUiArIDgpO1xuXG4gICAgICBjb25zdCB0YXJnZXROYW1lID0gZGlyTmFtZXNbdHJpYWwudGFyZ2V0RGlyXTtcbiAgICAgIHRoaXMuY2VudGVyTWFpblRleHRcbiAgICAgICAgLnNldFRleHQodHJpYWwudGFyZ2V0RGlyKVxuICAgICAgICAuc2V0Rm9udFNpemUodGhpcy5wYWRSYWRpdXMgPCA1MCA/ICcyNnB4JyA6ICczNHB4JylcbiAgICAgICAgLnNldENvbG9yKCcjZmZkMTY2JylcbiAgICAgICAgLnNldFkoLTgpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5jZW50ZXJTdWJUZXh0XG4gICAgICAgIC5zZXRUZXh0KGBGSU5EICR7dGFyZ2V0TmFtZX1gKVxuICAgICAgICAuc2V0WSgyMilcbiAgICAgICAgLnNldENvbG9yKCcjZjhmYWZjJylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFkQ2lyY2xlKHBhZDogUGFkVmlzdWFsLCBmaWxsSGV4OiBudW1iZXIsIHZpYnJhbnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCByID0gcGFkLnJhZGl1cztcbiAgICBwYWQuYmcuY2xlYXIoKTtcbiAgICAvLyBPdXRlciBnbG93IHJpbmdcbiAgICBwYWQuYmcuZmlsbFN0eWxlKGZpbGxIZXgsIHZpYnJhbnQgPyAwLjI0IDogMC4xNCk7XG4gICAgcGFkLmJnLmZpbGxDaXJjbGUoMCwgMCwgciArIDcpO1xuICAgIC8vIE1haW4gZGlzY1xuICAgIHBhZC5iZy5maWxsU3R5bGUoMHgwZjFkMzgsIDAuOTQpO1xuICAgIHBhZC5iZy5maWxsQ2lyY2xlKDAsIDAsIHIpO1xuICAgIC8vIENvbG9yZWQgdG9wL2lubmVyIHJpbmdcbiAgICBwYWQuYmcubGluZVN0eWxlKHZpYnJhbnQgPyA0LjUgOiAzLCBmaWxsSGV4LCAxKTtcbiAgICBwYWQuYmcuc3Ryb2tlQ2lyY2xlKDAsIDAsIHIgLSAyKTtcbiAgICAvLyBDb2xvciBkb3QgaW5kaWNhdG9yIGF0IHRvcCBvZiBkaXNjXG4gICAgcGFkLmJnLmZpbGxTdHlsZShmaWxsSGV4LCAxKTtcbiAgICBwYWQuYmcuZmlsbENpcmNsZSgwLCAtciArIDEyLCA1KTtcbiAgfVxuXG4gIHByaXZhdGUgaGlnaGxpZ2h0Q29ycmVjdFBhZChzbG90OiBQYWRTbG90KTogdm9pZCB7XG4gICAgY29uc3QgcGFkID0gdGhpcy5wYWRzW3Nsb3RdO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBwYWQuY29udGFpbmVyLFxuICAgICAgc2NhbGU6IDEuMTgsXG4gICAgICBkdXJhdGlvbjogMTMwLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIHJlcGVhdDogMSxcbiAgICAgIGVhc2U6ICdTaW5lLmVhc2VJbk91dCcsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBNYXRoLnJhbmRvbSgpICogMC4zNTtcbiAgICAgIGNvbnN0IHNwZCA9IDc1ICsgTWF0aC5yYW5kb20oKSAqIDE0NTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuMzggKyBNYXRoLnJhbmRvbSgpICogMC4yMixcbiAgICAgICAgcmFkaXVzOiAzICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJQdWxzZVJpbmcoY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHVsc2VSaW5nQ29sb3IgPSBjb2xvcjtcbiAgICB0aGlzLnB1bHNlUmluZ0FscGhhID0gMC44NTtcbiAgICB0aGlzLnB1bHNlUmluZ1JhZGl1cyA9IHRoaXMucGFkUmFkaXVzO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwNzEwMjInLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMzApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSA0MixcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDc4MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHR4dC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGdldE11bHRpcGxpZXIoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5zdHJlYWsgPj0gOCkgcmV0dXJuIDU7XG4gICAgaWYgKHRoaXMuc3RyZWFrID49IDUpIHJldHVybiA0O1xuICAgIGlmICh0aGlzLnN0cmVhayA+PSAzKSByZXR1cm4gMztcbiAgICBpZiAodGhpcy5zdHJlYWsgPj0gMikgcmV0dXJuIDI7XG4gICAgcmV0dXJuIDE7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgdHJpYWwgPSB0aGlzLnRyaWFsc1t0aGlzLnRyaWFsSW5kZXhdO1xuICAgIGNvbnN0IG1pc3Npb24gPVxuICAgICAgdHJpYWwgJiYgdHJpYWwua2luZCAhPT0gJ215dGgnXG4gICAgICAgID8gdHJpYWwucHJvbXB0XG4gICAgICAgIDogdHJpYWw/LmtpbmQgPT09ICdteXRoJ1xuICAgICAgICA/ICdFdmFsdWF0ZSB0aGUgcHN5Y2hvbGluZ3Vpc3RpY3MgY2xhaW0hJ1xuICAgICAgICA6IExFVkVMX01FVEFbdGhpcy5sZXZlbElkXS5zdWJ0aXRsZTtcblxuICAgIHRoaXMub3ZlcmxheS51cGRhdGVIdWQoe1xuICAgICAgbGV2ZWxMYWJlbDogTEVWRUxfTUVUQVt0aGlzLmxldmVsSWRdLnNob3J0VGl0bGUsXG4gICAgICB0cmlhbEluZGV4OiB0aGlzLnRyaWFsSW5kZXgsXG4gICAgICB0b3RhbFRyaWFsczogdGhpcy50cmlhbHMubGVuZ3RoIHx8IDEsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBtdWx0aXBsaWVyOiB0aGlzLmdldE11bHRpcGxpZXIoKSxcbiAgICAgIHRpbWVSZW1haW5pbmdTZWM6IHRoaXMudGltZVJlbWFpbmluZ1NlYyxcbiAgICAgIG1pc3Npb25UZXh0OiBtaXNzaW9uLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gLS0tLSBVUERBVEUgJiBERVRFUk1JTklTVElDIFNJTSAtLS0tXG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdE1zID0gTWF0aC5taW4oZGVsdGEsIDUwKTtcbiAgICB0aGlzLnNpbVN0ZXAoZHRNcyk7XG4gICAgdGhpcy5wb2xsSGFyZHdhcmVHYW1lcGFkKCk7XG4gIH1cblxuICBzaW1TdGVwKGR0TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0U2VjID0gZHRNcyAvIDEwMDA7XG4gICAgdGhpcy5yYWRhclN3ZWVwUmFkID0gKHRoaXMucmFkYXJTd2VlcFJhZCArIGR0U2VjICogMC43NSkgJSAoTWF0aC5QSSAqIDIpO1xuXG4gICAgaWYgKHRoaXMuZmVlZGJhY2tDb29sZG93bk1zID4gMCkge1xuICAgICAgdGhpcy5mZWVkYmFja0Nvb2xkb3duTXMgPSBNYXRoLm1heCgwLCB0aGlzLmZlZWRiYWNrQ29vbGRvd25NcyAtIGR0TXMpO1xuICAgIH1cblxuICAgIC8vIFNtb290aCBjb21wYXNzIHJvdGF0aW9uIGludGVycG9sYXRpb25cbiAgICBjb25zdCBkaWZmID0gUGhhc2VyLk1hdGguQW5nbGUuV3JhcCh0aGlzLmNvbXBhc3NUYXJnZXRSYWQgLSB0aGlzLmNvbXBhc3NDdXJyZW50UmFkKTtcbiAgICB0aGlzLmNvbXBhc3NDdXJyZW50UmFkICs9IGRpZmYgKiBNYXRoLm1pbigxLCBkdFNlYyAqIDEwKTtcblxuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRpdGxlRW1ibGVtLnJvdGF0aW9uICs9IGR0U2VjICogMC4xNDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy50cmlhbEVsYXBzZWRNcyArPSBkdE1zO1xuICAgICAgdGhpcy50aW1lUmVtYWluaW5nU2VjID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nU2VjIC0gZHRTZWMpO1xuXG4gICAgICBjb25zdCBzZWNJbnQgPSBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nU2VjKTtcbiAgICAgIGlmIChzZWNJbnQgPD0gMTAgJiYgc2VjSW50ID4gMCAmJiBzZWNJbnQgIT09IHRoaXMubGFzdFRpY2tTZWNvbmQpIHtcbiAgICAgICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IHNlY0ludDtcbiAgICAgICAgbGFiQXVkaW8ucGxheVRpY2soKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuXG4gICAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nU2VjIDw9IDApIHtcbiAgICAgICAgdGhpcy5maW5pc2hMZXZlbCh0cnVlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYnVyc3QgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHRTZWM7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnggKz0gcC52eCAqIGR0U2VjO1xuICAgICAgICBwLnkgKz0gcC52eSAqIGR0U2VjO1xuICAgICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICAgIHAudnkgKj0gMC45NDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5wdWxzZVJpbmdBbHBoYSA+IDApIHtcbiAgICAgIHRoaXMucHVsc2VSaW5nUmFkaXVzICs9IGR0U2VjICogMzYwO1xuICAgICAgdGhpcy5wdWxzZVJpbmdBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMucHVsc2VSaW5nQWxwaGEgLSBkdFNlYyAqIDIuMSk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3RHluYW1pY1JhZGFyQW5kRngoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R5bmFtaWNSYWRhckFuZEZ4KCk6IHZvaWQge1xuICAgIHRoaXMucmFkYXJHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuYXJlbmFHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuZnhHcmFwaGljcy5jbGVhcigpO1xuXG4gICAgY29uc3Qgck91dGVyID0gdGhpcy5hcmVuYVJhZGl1cyArIHRoaXMucGFkUmFkaXVzICsgMTQ7XG5cbiAgICAvLyBDb25jZW50cmljIENvb3JkaW5hdGUgUmFkYXIgUGxvdHRlciByaW5nc1xuICAgIHRoaXMucmFkYXJHcmFwaGljcy5saW5lU3R5bGUoMS41LCAweDM4ZTJmZiwgMC4xNik7XG4gICAgdGhpcy5yYWRhckdyYXBoaWNzLnN0cm9rZUNpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCByT3V0ZXIpO1xuICAgIHRoaXMucmFkYXJHcmFwaGljcy5zdHJva2VDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgdGhpcy5hcmVuYVJhZGl1cyk7XG4gICAgdGhpcy5yYWRhckdyYXBoaWNzLnN0cm9rZUNpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCB0aGlzLmFyZW5hUmFkaXVzICogMC41Mik7XG5cbiAgICAvLyBQb2xhciBjcm9zc2hhaXJzXG4gICAgdGhpcy5yYWRhckdyYXBoaWNzLmxpbmVTdHlsZSgxLCAweDM4ZTJmZiwgMC4xMik7XG4gICAgdGhpcy5yYWRhckdyYXBoaWNzLmxpbmVCZXR3ZWVuKHRoaXMuY3ggLSByT3V0ZXIsIHRoaXMuY3ksIHRoaXMuY3ggKyByT3V0ZXIsIHRoaXMuY3kpO1xuICAgIHRoaXMucmFkYXJHcmFwaGljcy5saW5lQmV0d2Vlbih0aGlzLmN4LCB0aGlzLmN5IC0gck91dGVyLCB0aGlzLmN4LCB0aGlzLmN5ICsgck91dGVyKTtcblxuICAgIC8vIFN1YnRsZSByb3RhdGluZyByYWRhciBzd2VlcCB3ZWRnZVxuICAgIHRoaXMucmFkYXJHcmFwaGljcy5maWxsU3R5bGUoMHgzOGUyZmYsIDAuMDU1KTtcbiAgICB0aGlzLnJhZGFyR3JhcGhpY3Muc2xpY2UoXG4gICAgICB0aGlzLmN4LFxuICAgICAgdGhpcy5jeSxcbiAgICAgIHJPdXRlcixcbiAgICAgIHRoaXMucmFkYXJTd2VlcFJhZCxcbiAgICAgIHRoaXMucmFkYXJTd2VlcFJhZCArIDAuNTUsXG4gICAgICBmYWxzZVxuICAgICk7XG4gICAgdGhpcy5yYWRhckdyYXBoaWNzLmZpbGxQYXRoKCk7XG5cbiAgICAvLyBBcmVuYS1zcGVjaWZpYyByaW5nIGhpZ2hsaWdodHMgKENvbG9yIFdoZWVsIHZzIENhcmRpbmFsIENvbXBhc3MgTmVlZGxlKVxuICAgIGNvbnN0IHRyaWFsID0gdGhpcy50cmlhbHNbdGhpcy50cmlhbEluZGV4XTtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3RpdGxlJyAmJiB0cmlhbCAmJiB0cmlhbC5raW5kID09PSAnY29sb3InKSB7XG4gICAgICAvLyBWaWJyYW50IDQtcXVhZHJhbnQgc3BlY3RyYWwgY29sb3Itd2hlZWwgYXJjIGFyb3VuZCB0aGUgYXJlbmFcbiAgICAgIGNvbnN0IGFyY0NvbG9ycyA9IFsweDU3ZDRmZiwgMHgxYzRlZDgsIDB4MWZkNjg5LCAweDkzNTRmZl07XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgICBjb25zdCBzdGFydEEgPSAtTWF0aC5QSSAqIDAuNzUgKyBpICogKE1hdGguUEkgKiAwLjUpO1xuICAgICAgICBjb25zdCBlbmRBID0gc3RhcnRBICsgTWF0aC5QSSAqIDAuNTtcbiAgICAgICAgdGhpcy5hcmVuYUdyYXBoaWNzLmxpbmVTdHlsZSg1LCBhcmNDb2xvcnNbaV0sIDAuNDUpO1xuICAgICAgICB0aGlzLmFyZW5hR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuYXJlbmFHcmFwaGljcy5hcmModGhpcy5jeCwgdGhpcy5jeSwgdGhpcy5hcmVuYVJhZGl1cywgc3RhcnRBLCBlbmRBLCBmYWxzZSk7XG4gICAgICAgIHRoaXMuYXJlbmFHcmFwaGljcy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAndGl0bGUnICYmIHRyaWFsICYmIHRyaWFsLmtpbmQgPT09ICdjb21wYXNzJykge1xuICAgICAgLy8gR29sZGVuIGNvbXBhc3MgcmluZyArIGFuaW1hdGVkIGJyaWdodCByZWQtZ29sZCBOb3J0aCBuZWVkbGUgcG9pbnRpbmcgdG93YXJkIFRydWUgTm9ydGghXG4gICAgICB0aGlzLmFyZW5hR3JhcGhpY3MubGluZVN0eWxlKDQsIDB4ZmZkMTY2LCAwLjQ1KTtcbiAgICAgIHRoaXMuYXJlbmFHcmFwaGljcy5zdHJva2VDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgdGhpcy5hcmVuYVJhZGl1cyk7XG5cbiAgICAgIC8vIERlZ3JlZSB0aWNrc1xuICAgICAgZm9yIChsZXQgZGVnID0gMDsgZGVnIDwgMzYwOyBkZWcgKz0gMTUpIHtcbiAgICAgICAgY29uc3QgcmFkID0gUGhhc2VyLk1hdGguRGVnVG9SYWQoZGVnKTtcbiAgICAgICAgY29uc3QgaW5uZXIgPSBkZWcgJSA0NSA9PT0gMCA/IHRoaXMuYXJlbmFSYWRpdXMgLSAxMiA6IHRoaXMuYXJlbmFSYWRpdXMgLSA2O1xuICAgICAgICB0aGlzLmFyZW5hR3JhcGhpY3MubGluZVN0eWxlKGRlZyAlIDQ1ID09PSAwID8gMiA6IDEsIDB4ZmZkMTY2LCAwLjM1KTtcbiAgICAgICAgdGhpcy5hcmVuYUdyYXBoaWNzLmxpbmVCZXR3ZWVuKFxuICAgICAgICAgIHRoaXMuY3ggKyBNYXRoLmNvcyhyYWQpICogaW5uZXIsXG4gICAgICAgICAgdGhpcy5jeSArIE1hdGguc2luKHJhZCkgKiBpbm5lcixcbiAgICAgICAgICB0aGlzLmN4ICsgTWF0aC5jb3MocmFkKSAqIHRoaXMuYXJlbmFSYWRpdXMsXG4gICAgICAgICAgdGhpcy5jeSArIE1hdGguc2luKHJhZCkgKiB0aGlzLmFyZW5hUmFkaXVzXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlZCBOb3J0aCBOZWVkbGUgZnJvbSBjZW50ZXIgdG93YXJkIFRydWUgTm9ydGggc2xvdFxuICAgICAgY29uc3Qgbm9ydGhTY3JlZW5SYWQgPSB0aGlzLmNvbXBhc3NDdXJyZW50UmFkIC0gTWF0aC5QSSAvIDI7XG4gICAgICBjb25zdCBuZWVkbGVMZW4gPSB0aGlzLmFyZW5hUmFkaXVzIC0gdGhpcy5wYWRSYWRpdXMgLSAxMDtcbiAgICAgIGNvbnN0IHRpcFggPSB0aGlzLmN4ICsgTWF0aC5jb3Mobm9ydGhTY3JlZW5SYWQpICogbmVlZGxlTGVuO1xuICAgICAgY29uc3QgdGlwWSA9IHRoaXMuY3kgKyBNYXRoLnNpbihub3J0aFNjcmVlblJhZCkgKiBuZWVkbGVMZW47XG4gICAgICBjb25zdCBwZXJwID0gbm9ydGhTY3JlZW5SYWQgKyBNYXRoLlBJIC8gMjtcbiAgICAgIGNvbnN0IGJhc2VIYWxmID0gMTA7XG4gICAgICBjb25zdCBzdGFydERpc3QgPSB0aGlzLnBhZFJhZGl1cyAqIDAuOTUgKyAxMjtcbiAgICAgIGNvbnN0IGJ4ID0gdGhpcy5jeCArIE1hdGguY29zKG5vcnRoU2NyZWVuUmFkKSAqIHN0YXJ0RGlzdDtcbiAgICAgIGNvbnN0IGJ5ID0gdGhpcy5jeSArIE1hdGguc2luKG5vcnRoU2NyZWVuUmFkKSAqIHN0YXJ0RGlzdDtcblxuICAgICAgdGhpcy5hcmVuYUdyYXBoaWNzLmZpbGxTdHlsZSgweGZmNWM3NCwgMC45NSk7XG4gICAgICB0aGlzLmFyZW5hR3JhcGhpY3MuZmlsbFRyaWFuZ2xlKFxuICAgICAgICB0aXBYLFxuICAgICAgICB0aXBZLFxuICAgICAgICBieCArIE1hdGguY29zKHBlcnApICogYmFzZUhhbGYsXG4gICAgICAgIGJ5ICsgTWF0aC5zaW4ocGVycCkgKiBiYXNlSGFsZixcbiAgICAgICAgYnggLSBNYXRoLmNvcyhwZXJwKSAqIGJhc2VIYWxmLFxuICAgICAgICBieSAtIE1hdGguc2luKHBlcnApICogYmFzZUhhbGZcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gUHVsc2UgcmluZyAmIGJ1cnN0IHBhcnRpY2xlc1xuICAgIGlmICh0aGlzLnB1bHNlUmluZ0FscGhhID4gMCkge1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSg0LCB0aGlzLnB1bHNlUmluZ0NvbG9yLCB0aGlzLnB1bHNlUmluZ0FscGhhKTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgdGhpcy5wdWxzZVJpbmdSYWRpdXMpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxDaXJjbGUocC54LCBwLnksIHAucmFkaXVzICogYWxwaGEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9sbEhhcmR3YXJlR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciA9PT0gJ3VuZGVmaW5lZCcgfHwgIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBncCA9IHBhZHM/LlswXTtcbiAgICBpZiAoIWdwKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKTogYm9vbGVhbiA9PiBCb29sZWFuKGdwLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgY29uc3QgZWRnZSA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4gcHJlc3NlZChpZHgpICYmICF0aGlzLmxhc3RHYW1lcGFkQnV0dG9uc1tpZHhdO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJyB8fCB0aGlzLnNjcmVlblN0YXRlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICBpZiAoZWRnZSgxMikgfHwgZWRnZSgzKSkgdGhpcy5oYW5kbGVTbG90SW5wdXQoMCk7IC8vIEQtcGFkIFVwIC8gWVxuICAgICAgZWxzZSBpZiAoZWRnZSgxNSkgfHwgZWRnZSgxKSkgdGhpcy5oYW5kbGVTbG90SW5wdXQoMSk7IC8vIEQtcGFkIFJpZ2h0IC8gQlxuICAgICAgZWxzZSBpZiAoZWRnZSgxMykgfHwgZWRnZSgwKSkgdGhpcy5oYW5kbGVTbG90SW5wdXQoMik7IC8vIEQtcGFkIERvd24gLyBBXG4gICAgICBlbHNlIGlmIChlZGdlKDE0KSB8fCBlZGdlKDIpKSB0aGlzLmhhbmRsZVNsb3RJbnB1dCgzKTsgLy8gRC1wYWQgTGVmdCAvIFhcbiAgICB9XG5cbiAgICB0aGlzLmxhc3RHYW1lcGFkQnV0dG9ucyA9IGdwLmJ1dHRvbnMubWFwKChiKSA9PiBCb29sZWFuKGI/LnByZXNzZWQpKTtcbiAgfVxuXG4gIC8vIC0tLS0gREVCVUcgLyBTVEFURSBTTkFQU0hPVCBGT1Igd2luZG93LmdhbWUgLS0tLVxuXG4gIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGNvcnJlY3RDb3VudCA9IHRoaXMucmVzdWx0cy5maWx0ZXIoKHIpID0+IHIuY29ycmVjdCkubGVuZ3RoO1xuICAgIGNvbnN0IGxhc3RSZXMgPSB0aGlzLnJlc3VsdHNbdGhpcy5yZXN1bHRzLmxlbmd0aCAtIDFdO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuU3RhdGUsXG4gICAgICBsZXZlbDogdGhpcy5sZXZlbElkLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBtdWx0aXBsaWVyOiB0aGlzLmdldE11bHRpcGxpZXIoKSxcbiAgICAgIHRyaWFsSW5kZXg6IHRoaXMudHJpYWxJbmRleCxcbiAgICAgIHRvdGFsVHJpYWxzOiB0aGlzLnRyaWFscy5sZW5ndGgsXG4gICAgICB0aW1lUmVtYWluaW5nOiBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZ1NlYyAqIDEwKSAvIDEwLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGFjdGl2ZUxhYjogTEVWRUxfTUVUQVt0aGlzLmxldmVsSWRdLm5hbWUsXG4gICAgICAgIGxhc3RSZWFjdGlvbk1zOiBsYXN0UmVzID8gbGFzdFJlcy5yZWFjdGlvbk1zIDogMCxcbiAgICAgICAgYWNjdXJhY3lQY3Q6XG4gICAgICAgICAgdGhpcy5yZXN1bHRzLmxlbmd0aCA+IDAgPyBNYXRoLnJvdW5kKChjb3JyZWN0Q291bnQgLyB0aGlzLnJlc3VsdHMubGVuZ3RoKSAqIDEwMCkgOiAxMDAsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIEJyaWVmaW5nU3BlYyxcbiAgQ2FyZGluYWxEaXIsXG4gIENvbG9yQ2F0ZWdvcnlJZCxcbiAgQ29sb3JUcmlhbFNwZWMsXG4gIENvbXBhc3NUcmlhbFNwZWMsXG4gIExldmVsSWQsXG4gIE15dGhUcmlhbFNwZWMsXG4gIFRyaWFsU3BlYyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIENvbG9yQ2F0ZWdvcnlNZXRhIHtcbiAgaWQ6IENvbG9yQ2F0ZWdvcnlJZDtcbiAgbGFiZWw6IHN0cmluZztcbiAgc3VibGFiZWw6IHN0cmluZztcbiAgaGV4OiBzdHJpbmc7XG4gIGNvbG9ySW50OiBudW1iZXI7XG4gIHNsb3Q6IDAgfCAxIHwgMiB8IDM7XG59XG5cbmV4cG9ydCBjb25zdCBDT0xPUl9DQVRFR09SSUVTOiByZWFkb25seSBDb2xvckNhdGVnb3J5TWV0YVtdID0gW1xuICB7XG4gICAgaWQ6ICdnb2x1Ym95JyxcbiAgICBsYWJlbDogJ1NLWSBCTFVFJyxcbiAgICBzdWJsYWJlbDogJ0dvbHVib3knLFxuICAgIGhleDogJyM1N2Q0ZmYnLFxuICAgIGNvbG9ySW50OiAweDU3ZDRmZixcbiAgICBzbG90OiAwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaW5peScsXG4gICAgbGFiZWw6ICdERUVQIEJMVUUnLFxuICAgIHN1YmxhYmVsOiAnU2luaXknLFxuICAgIGhleDogJyMxYzRlZDgnLFxuICAgIGNvbG9ySW50OiAweDFjNGVkOCxcbiAgICBzbG90OiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlbWVyYWxkJyxcbiAgICBsYWJlbDogJ0VNRVJBTEQnLFxuICAgIHN1YmxhYmVsOiAnR3JlZW4nLFxuICAgIGhleDogJyMxZmQ2ODknLFxuICAgIGNvbG9ySW50OiAweDFmZDY4OSxcbiAgICBzbG90OiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2aW9sZXQnLFxuICAgIGxhYmVsOiAnVklPTEVUJyxcbiAgICBzdWJsYWJlbDogJ1B1cnBsZScsXG4gICAgaGV4OiAnIzkzNTRmZicsXG4gICAgY29sb3JJbnQ6IDB4OTM1NGZmLFxuICAgIHNsb3Q6IDMsXG4gIH0sXG5dIGFzIGNvbnN0O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogUmVhZG9ubHlBcnJheTx7IHRlcm06IHN0cmluZzsgZGVmOiBzdHJpbmcgfT4gPSBbXG4gIHtcbiAgICB0ZXJtOiAnUHN5Y2hvbGluZ3Vpc3RpY3MnLFxuICAgIGRlZjogJ1RoZSBzY2llbmNlIG9mIGhvdyBvdXIgYnJhaW5zIGxlYXJuLCB1bmRlcnN0YW5kLCBhbmQgdXNlIGxhbmd1YWdlIGluIGV2ZXJ5ZGF5IGxpZmUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdMaW5ndWlzdGljIFJlbGF0aXZpdHkgKFNhcGlyLVdob3JmKScsXG4gICAgZGVmOiAnVGhlIGlkZWEgdGhhdCB0aGUgd29yZHMgaW4geW91ciBsYW5ndWFnZSBjYW4gZ2VudGx5IG51ZGdlIHdoYXQgeW91ciBicmFpbiBub3RpY2VzIGZhc3Rlclx1MjAxNGxpa2UgYSBzcG90bGlnaHQsIE5PVCBhIHByaXNvbiEnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0NvbG9yIEJvdW5kYXJ5IChHb2x1Ym95IHZzLiBTaW5peSknLFxuICAgIGRlZjogJ1J1c3NpYW4gdXNlcyB0d28gYmFzaWMgZXZlcnlkYXkgd29yZHMgZm9yIGxpZ2h0IGJsdWUgKGdvbHVib3kpIGFuZCBkYXJrIGJsdWUgKHNpbml5KS4gU3BlYWtlcnMgc3RpbGwgc2VlIHRoZSBleGFjdCBzYW1lIHJhaW5ib3cgYXMgRW5nbGlzaCBzcGVha2VycywgYnV0IHRoZXkgc3BvdCB0aGF0IGxpZ2h0L2RhcmsgYm9yZGVyIG1pbGxpc2Vjb25kcyBmYXN0ZXIuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDYXJkaW5hbCBEaXJlY3Rpb25zIChBYnNvbHV0ZSBGcmFtZSknLFxuICAgIGRlZjogJ1VzaW5nIGZpeGVkIGNvbXBhc3MgcG9pbnRzIChOb3J0aCwgU291dGgsIEVhc3QsIFdlc3QpIGluc3RlYWQgb2YgXCJsZWZ0XCIgb3IgXCJyaWdodFwiXHUyMDE0anVzdCBsaWtlIHNwZWFrZXJzIG9mIEd1dWd1IFlpbWl0aGlyciBpbiBBdXN0cmFsaWEuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZWFjdGlvbiBUaW1lIChtcyknLFxuICAgIGRlZjogJ0hvdyBtYW55IG1pbGxpc2Vjb25kcyAodGhvdXNhbmR0aHMgb2YgYSBzZWNvbmQpIGl0IHRha2VzIHlvdXIgYnJhaW4gdG8gc3BvdCBhIG1hdGNoIGFuZCByZXNwb25kLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgTEVWRUxfTUVUQTogUmVjb3JkPFxuICBMZXZlbElkLFxuICB7IG5hbWU6IHN0cmluZzsgc2hvcnRUaXRsZTogc3RyaW5nOyBkdXJhdGlvblNlYzogbnVtYmVyOyBzdWJ0aXRsZTogc3RyaW5nIH1cbj4gPSB7XG4gIDE6IHtcbiAgICBuYW1lOiAnTGFiIDE6IENvbG9yIEJvdW5kYXJ5IExhYicsXG4gICAgc2hvcnRUaXRsZTogJ0xBQiAxIFx1MjAyMiBDT0xPUicsXG4gICAgZHVyYXRpb25TZWM6IDQ1LFxuICAgIHN1YnRpdGxlOiAnUnVzc2lhbiBMaWdodCBCbHVlIChHb2x1Ym95KSB2cy4gRGFyayBCbHVlIChTaW5peSkgc3BlZWQgdHJpYWxzJyxcbiAgfSxcbiAgMjoge1xuICAgIG5hbWU6ICdMYWIgMjogQ2FyZGluYWwgQ29tcGFzcyBMYWInLFxuICAgIHNob3J0VGl0bGU6ICdMQUIgMiBcdTIwMjIgQ09NUEFTUycsXG4gICAgZHVyYXRpb25TZWM6IDUwLFxuICAgIHN1YnRpdGxlOiAnR3V1Z3UgWWltaXRoaXJyIHJvdGF0aW5nIE5vcnRoIC8gU291dGggLyBFYXN0IC8gV2VzdCBtZW50YWwgY29tcGFzcycsXG4gIH0sXG4gIDM6IHtcbiAgICBuYW1lOiAnTGFiIDM6IE15dGggdnMuIE51ZGdlIFJlYWxpdHkgQ2hlY2snLFxuICAgIHNob3J0VGl0bGU6ICdMQUIgMyBcdTIwMjIgUkVBTElUWScsXG4gICAgZHVyYXRpb25TZWM6IDYwLFxuICAgIHN1YnRpdGxlOiAnQ29tYmluZWQgY29sb3IgKyBjb21wYXNzIHRyaWFscyBwbHVzIHJlYWwtd29ybGQgc2NpZW5jZSB2ZXJkaWN0JyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBMRVZFTF9CUklFRklOR1M6IFJlY29yZDxMZXZlbElkLCBCcmllZmluZ1NwZWM+ID0ge1xuICAxOiB7XG4gICAgdGFnOiAnTEVWRUwgMSBcdTIwMjIgQ09MT1IgQk9VTkRBUlkgRVhQRVJJTUVOVCcsXG4gICAgdGl0bGU6ICdHb2x1Ym95IHZzLiBTaW5peTogU3BsaXR0aW5nIEJsdWUnLFxuICAgIGJvZHk6ICdJbiBFbmdsaXNoLCBza3kgYmx1ZSBhbmQgbmF2eSBibHVlIGFyZSBib3RoIGNhbGxlZCBcImJsdWUuXCIgSW4gUnVzc2lhbiwgbGlnaHQgYmx1ZSAoZ29sdWJveSkgYW5kIGRhcmsgYmx1ZSAoc2luaXkpIGFyZSB0d28gc2VwYXJhdGUgZXZlcnlkYXkgY29sb3Igd29yZHMhIE1hdGNoIGVhY2ggZ2xvd2luZyBjZW50ZXIgc3dhdGNoIHRvIGl0cyBjb2xvci13aGVlbCB3ZWRnZSBhcyBmYXN0IGFzIHlvdSBjYW4uJyxcbiAgICBnbG9zc2FyeVRlcm06ICdQbGFpbi1MYW5ndWFnZSBUZXJtOiBDb2xvciBCb3VuZGFyeScsXG4gICAgZ2xvc3NhcnlEZWY6XG4gICAgICAnVGhlIGRpdmlkaW5nIGxpbmUgd2hlcmUgb25lIGNvbG9yIG5hbWUgZW5kcyBhbmQgYW5vdGhlciBiZWdpbnMuIE5hbWluZyBhIGJvdW5kYXJ5IGhlbHBzIHlvdXIgYnJhaW4gc29ydCBlZGdlIHNoYWRlcyBhIHRpbnkgZnJhY3Rpb24gb2YgYSBzZWNvbmQgZmFzdGVyIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0luIGEgZmFtb3VzIDIwMDcgU3RhbmZvcmQvTUlUIHN0dWR5LCBSdXNzaWFuIHNwZWFrZXJzIHdlcmUgfjEyNCBtcyBmYXN0ZXIgdGhhbiBFbmdsaXNoIHNwZWFrZXJzIHdoZW4gc3BvdHRpbmcgc2hhZGVzIGFjcm9zcyB0aGUgbGlnaHQvZGFyayBibHVlIGJvcmRlclx1MjAxNHlldCBib3RoIGdyb3VwcyBzYXcgZXZlcnkgc2hhZGUgY2xlYXJseS4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnU1RBUlQgQ09MT1IgTEFCJyxcbiAgfSxcbiAgMjoge1xuICAgIHRhZzogJ0xFVkVMIDIgXHUyMDIyIENBUkRJTkFMIENPTVBBU1MgRVhQRVJJTUVOVCcsXG4gICAgdGl0bGU6ICdHdXVndSBZaW1pdGhpcnI6IFlvdXIgTWVudGFsIENvbXBhc3MnLFxuICAgIGJvZHk6ICdNb3N0IEVuZ2xpc2ggc3BlYWtlcnMgc2F5IFwidHVybiBsZWZ0XCIgb3IgXCJ0byB5b3VyIHJpZ2h0LlwiIFNwZWFrZXJzIG9mIEd1dWd1IFlpbWl0aGlyciAoYW4gSW5kaWdlbm91cyBBdXN0cmFsaWFuIGxhbmd1YWdlKSB1c2UgZml4ZWQgY29tcGFzcyBkaXJlY3Rpb25zXHUyMDE0Tm9ydGgsIFNvdXRoLCBFYXN0LCBhbmQgV2VzdFx1MjAxNGV2ZW4gaW5kb29ycyEgVHJhY2sgdGhlIHJvdGF0aW5nIHJlZCBOb3J0aCBuZWVkbGUgYW5kIHRhcCB0aGUgdHJ1ZSBjYXJkaW5hbCBkaXJlY3Rpb24uJyxcbiAgICBnbG9zc2FyeVRlcm06ICdQbGFpbi1MYW5ndWFnZSBUZXJtOiBBYnNvbHV0ZSBEaXJlY3Rpb24nLFxuICAgIGdsb3NzYXJ5RGVmOlxuICAgICAgJ0Rlc2NyaWJpbmcgbG9jYXRpb24gdXNpbmcgZml4ZWQgY29tcGFzcyBwb2ludHMgKE4vUy9FL1cpIHRoYXQgc3RheSB0cnVlIHRvIHRoZSBFYXJ0aCBldmVuIHdoZW4geW91ciBib2R5IHR1cm5zIGFyb3VuZC4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdQcmFjdGlzaW5nIGNhcmRpbmFsIGRpcmVjdGlvbnMgYnVpbGRzIGEgc2hhcnAgbWVudGFsIG1hcFx1MjAxNGdyZWF0IGZvciBoaWtpbmcsIHJlYWRpbmcgbWFwcywgYW5kIG5hdmlnYXRpbmcgbmV3IG5laWdoYm9yaG9vZHMhJyxcbiAgICBidXR0b25MYWJlbDogJ1NUQVJUIENPTVBBU1MgTEFCJyxcbiAgfSxcbiAgMzoge1xuICAgIHRhZzogJ0xFVkVMIDMgXHUyMDIyIENPTUJJTkVEIFJFQUxJVFkgQ0hFQ0snLFxuICAgIHRpdGxlOiAnTXl0aCB2cy4gR2VudGxlIE51ZGdlJyxcbiAgICBib2R5OiAnUmVhZHkgZm9yIHRoZSBmdWxsIHBzeWNob2xpbmd1aXN0aWNzIHRlc3Q/IFlvdSB3aWxsIHN3aXRjaCByYXBpZGx5IGJldHdlZW4gQ29sb3IgQm91bmRhcmllcywgUm90YXRpbmcgQ29tcGFzcyB0cmlhbHMsIGFuZCBxdWljayBcIk15dGggb3IgTnVkZ2U/XCIgc2NpZW5jZSBjbGFpbXMgdG8gc2VwYXJhdGUgc2NpLWZpIGxhbmd1YWdlIG15dGhzIGZyb20gcmVhbCBicmFpbiBoYWJpdHMuJyxcbiAgICBnbG9zc2FyeVRlcm06ICdQbGFpbi1MYW5ndWFnZSBUZXJtOiBTdHJvbmcgdnMuIFdlYWsgU2FwaXItV2hvcmYnLFxuICAgIGdsb3NzYXJ5RGVmOlxuICAgICAgJ1N0cm9uZyAoXCJsYW5ndWFnZSB0cmFwcyB5b3VyIG1pbmRcIikgPSBNWVRILiBXZWFrIChcImxhbmd1YWdlIGdlbnRseSBudWRnZXMgYXR0ZW50aW9uICYgc3BlZWRcIikgPSBSRUFMIFNDSUVOQ0UhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQWZ0ZXIgdGhpcyBmaW5hbCBydW4sIHlvdSB3aWxsIHVubG9jayB5b3VyIGNvbXBsZXRlIExhYiBSZXBvcnQgY29tcGFyaW5nIHlvdXIgb3duIHJlYWN0aW9uIHRpbWVzIGluIG1pbGxpc2Vjb25kcy4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnQkVHSU4gRklOQUwgTEFCJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBNSURfTEVWRUxfUlVMRVM6IFJlY29yZDwnYm91bmRhcnlFZGdlJyB8ICdtZW50YWxDb21wYXNzJywgQnJpZWZpbmdTcGVjPiA9IHtcbiAgYm91bmRhcnlFZGdlOiB7XG4gICAgdGFnOiAnTkVXIFJVTEUgVU5MT0NLRUQgXHUyMDIyIEJPVU5EQVJZLUVER0UgQkxVRVMnLFxuICAgIHRpdGxlOiAnV2F0Y2ggdGhlIExpZ2h0IC8gRGFyayBCbHVlIEJvcmRlciEnLFxuICAgIGJvZHk6ICdOZXh0IHVwOiB0cmlja2llciBzaGFkZXMgcmlnaHQgbmVhciB0aGUgYm9yZGVyIGJldHdlZW4gU2t5IEJsdWUgKGdvbHVib3kpIGFuZCBEZWVwIEJsdWUgKHNpbml5KS4gTm90aWNlIGhvdyBoYXZpbmcgdHdvIGNsZWFyIGxhYmVscyBudWRnZXMgeW91ciBleWVzIHRvIGZvY3VzIG9uIGxpZ2h0bmVzcyEnLFxuICAgIGdsb3NzYXJ5VGVybTogJ1doeSBkb2VzIHRoaXMgbWF0dGVyPycsXG4gICAgZ2xvc3NhcnlEZWY6XG4gICAgICAnWW91IGNhbiBzdGlsbCBzZWUgYm90aCBzaGFkZXMgd2l0aG91dCBSdXNzaWFuIHdvcmRzXHUyMDE0bGFuZ3VhZ2UganVzdCBhY3RzIGxpa2UgYSBxdWljayBoaWdobGlnaHRlciBmb3IgeW91ciBhdHRlbnRpb24uJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnVGlwOiBMaWdodG5pbmctZmFzdCBhbnN3ZXJzIHVuZGVyIDEuMiBzZWNvbmRzIGJ1aWxkIHlvdXIgU3RyZWFrIE11bHRpcGxpZXIgdXAgdG8geDUhJyxcbiAgICBidXR0b25MYWJlbDogJ0NPTlRJTlVFIExBQicsXG4gIH0sXG4gIG1lbnRhbENvbXBhc3M6IHtcbiAgICB0YWc6ICdORVcgUlVMRSBVTkxPQ0tFRCBcdTIwMjIgTUVOVEFMIENPTVBBU1MgTU9ERScsXG4gICAgdGl0bGU6ICdPbmx5IE5vcnRoIFN0YXlzIExhYmVsZWQhJyxcbiAgICBib2R5OiAnSnVzdCBsaWtlIHJlYWwtd29ybGQgY29tcGFzcyBuYXZpZ2F0b3JzLCBFLCBTLCBhbmQgVyB3aWxsIG5vdyBkaW0gaW50byBjb21wYXNzIHRpY2tzIHdoaWxlIHRoZSByZWQgTm9ydGggKE4pIG5lZWRsZSBzdGF5cyBicmlnaHQuIFVzZSBOb3J0aCB0byBmaWd1cmUgb3V0IEVhc3QgKGNsb2Nrd2lzZSksIFNvdXRoIChvcHBvc2l0ZSksIGFuZCBXZXN0IScsXG4gICAgZ2xvc3NhcnlUZXJtOiAnUXVpY2sgTWVtb3J5IFRyaWNrJyxcbiAgICBnbG9zc2FyeURlZjpcbiAgICAgICdHb2luZyBjbG9ja3dpc2UgZnJvbSBOb3J0aDogTmV2ZXIgKE4pIEVhdCAoRSkgU29nZ3kgKFMpIFdhZmZsZXMgKFcpIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgU2tpbGw6IFBpbG90cywgc2FpbG9ycywgYW5kIGhpa2VycyBvcmllbnQgZnJvbSBhIHNpbmdsZSBOb3J0aCByZWZlcmVuY2UganVzdCBsaWtlIHRoaXMuJyxcbiAgICBidXR0b25MYWJlbDogJ0FDVElWQVRFIENPTVBBU1MgTU9ERScsXG4gIH0sXG59O1xuXG5jb25zdCBDT1JFX1NXQVRDSEVTOiBSZWFkb25seUFycmF5PHtcbiAgY2F0ZWdvcnk6IENvbG9yQ2F0ZWdvcnlJZDtcbiAgaGV4OiBzdHJpbmc7XG4gIGNvbG9ySW50OiBudW1iZXI7XG4gIHN3YXRjaE5hbWU6IHN0cmluZztcbn0+ID0gW1xuICB7IGNhdGVnb3J5OiAnZ29sdWJveScsIGhleDogJyM2YmUwZmYnLCBjb2xvckludDogMHg2YmUwZmYsIHN3YXRjaE5hbWU6ICdCcmlnaHQgU2t5JyB9LFxuICB7IGNhdGVnb3J5OiAnZ29sdWJveScsIGhleDogJyM3Y2U4ZmYnLCBjb2xvckludDogMHg3Y2U4ZmYsIHN3YXRjaE5hbWU6ICdHbGFjaWVyIE1pc3QnIH0sXG4gIHsgY2F0ZWdvcnk6ICdzaW5peScsIGhleDogJyMxNDM4YjgnLCBjb2xvckludDogMHgxNDM4YjgsIHN3YXRjaE5hbWU6ICdNaWRuaWdodCBDb2JhbHQnIH0sXG4gIHsgY2F0ZWdvcnk6ICdzaW5peScsIGhleDogJyMxZTQwYWYnLCBjb2xvckludDogMHgxZTQwYWYsIHN3YXRjaE5hbWU6ICdSb3lhbCBOYXZ5JyB9LFxuICB7IGNhdGVnb3J5OiAnZW1lcmFsZCcsIGhleDogJyMyMmQ5OGEnLCBjb2xvckludDogMHgyMmQ5OGEsIHN3YXRjaE5hbWU6ICdNaW50IEVtZXJhbGQnIH0sXG4gIHsgY2F0ZWdvcnk6ICdlbWVyYWxkJywgaGV4OiAnIzE2YTM0YScsIGNvbG9ySW50OiAweDE2YTM0YSwgc3dhdGNoTmFtZTogJ0ZvcmVzdCBMZWFmJyB9LFxuICB7IGNhdGVnb3J5OiAndmlvbGV0JywgaGV4OiAnIzliNWNmZicsIGNvbG9ySW50OiAweDliNWNmZiwgc3dhdGNoTmFtZTogJ0JyaWdodCBWaW9sZXQnIH0sXG4gIHsgY2F0ZWdvcnk6ICd2aW9sZXQnLCBoZXg6ICcjN2MzYWVkJywgY29sb3JJbnQ6IDB4N2MzYWVkLCBzd2F0Y2hOYW1lOiAnSXJpcyBQdXJwbGUnIH0sXG5dO1xuXG5jb25zdCBCT1VOREFSWV9CTFVFX1NXQVRDSEVTOiBSZWFkb25seUFycmF5PHtcbiAgY2F0ZWdvcnk6ICdnb2x1Ym95JyB8ICdzaW5peSc7XG4gIGhleDogc3RyaW5nO1xuICBjb2xvckludDogbnVtYmVyO1xuICBzd2F0Y2hOYW1lOiBzdHJpbmc7XG59PiA9IFtcbiAgeyBjYXRlZ29yeTogJ2dvbHVib3knLCBoZXg6ICcjNGVjYmZmJywgY29sb3JJbnQ6IDB4NGVjYmZmLCBzd2F0Y2hOYW1lOiAnQm9yZGVyIFNreSAoR29sdWJveSknIH0sXG4gIHsgY2F0ZWdvcnk6ICdnb2x1Ym95JywgaGV4OiAnIzVmZDRmOCcsIGNvbG9ySW50OiAweDVmZDRmOCwgc3dhdGNoTmFtZTogJ0xpZ2h0IEF6dXJlIChHb2x1Ym95KScgfSxcbiAgeyBjYXRlZ29yeTogJ2dvbHVib3knLCBoZXg6ICcjNjNkOGZmJywgY29sb3JJbnQ6IDB4NjNkOGZmLCBzd2F0Y2hOYW1lOiAnQ2xlYXIgQ3lhbiAoR29sdWJveSknIH0sXG4gIHsgY2F0ZWdvcnk6ICdzaW5peScsIGhleDogJyMxZDRlZDgnLCBjb2xvckludDogMHgxZDRlZDgsIHN3YXRjaE5hbWU6ICdEZWVwIENvYmFsdCAoU2luaXkpJyB9LFxuICB7IGNhdGVnb3J5OiAnc2luaXknLCBoZXg6ICcjMWUzYTlhJywgY29sb3JJbnQ6IDB4MWUzYTlhLCBzd2F0Y2hOYW1lOiAnSW5kaWdvIEluayAoU2luaXkpJyB9LFxuICB7IGNhdGVnb3J5OiAnc2luaXknLCBoZXg6ICcjMjM0NmM0JywgY29sb3JJbnQ6IDB4MjM0NmM0LCBzd2F0Y2hOYW1lOiAnQm9yZGVyIE5hdnkgKFNpbml5KScgfSxcbl07XG5cbmNvbnN0IE1ZVEhfQ0FSRFM6IFJlYWRvbmx5QXJyYXk8TXl0aFRyaWFsU3BlYz4gPSBbXG4gIHtcbiAgICBraW5kOiAnbXl0aCcsXG4gICAgc3RhdGVtZW50OlxuICAgICAgJ0NsYWltOiBcIkVuZ2xpc2ggc3BlYWtlcnMgbGl0ZXJhbGx5IENBTk5PVCBzZWUgdGhlIGRpZmZlcmVuY2UgYmV0d2VlbiBsaWdodCBibHVlIGFuZCBkYXJrIGJsdWUgYmVjYXVzZSBFbmdsaXNoIGhhcyBvbmUgd29yZCBmb3IgYmx1ZS5cIicsXG4gICAgY29ycmVjdEFuc3dlcjogJ215dGgnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ01ZVEghIEh1bWFuIGV5ZXMgc2VlIHRoZSBleGFjdCBzYW1lIGNvbG9ycyByZWdhcmRsZXNzIG9mIGxhbmd1YWdlLiBWb2NhYnVsYXJ5IG9ubHkgbnVkZ2VzIGhvdyBmYXN0IHlvdXIgYnJhaW4gZ3JvdXBzIGFuZCByZWFjdHMgdG8gYSBib3VuZGFyeS4nLFxuICAgIHJlYWxXb3JsZFRpcDogJ0xhbmd1YWdlIGlzIGEgc3BvdGxpZ2h0IGZvciBhdHRlbnRpb24sIG5vdCBhIGJsaW5kZm9sZCEnLFxuICB9LFxuICB7XG4gICAga2luZDogJ215dGgnLFxuICAgIHN0YXRlbWVudDpcbiAgICAgICdDbGFpbTogXCJTcGVha2luZyBhIGxhbmd1YWdlIHRoYXQgdXNlcyBOb3J0aC9Tb3V0aC9FYXN0L1dlc3QgZXZlcnkgZGF5IG1lYXN1cmFibHkgc2hhcnBlbnMgYSBwZXJzb25cXCdzIGludGVybmFsIHNlbnNlIG9mIGRpcmVjdGlvbi5cIicsXG4gICAgY29ycmVjdEFuc3dlcjogJ251ZGdlJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdSRUFMIE5VREdFISBQc3ljaG9saW5ndWlzdGljcyBzdHVkaWVzIHNob3cgR3V1Z3UgWWltaXRoaXJyIHNwZWFrZXJzIHN0YXkgcmVtYXJrYWJseSBvcmllbnRlZCBldmVuIGluZG9vcnMsIGJlY2F1c2UgdGhlaXIgZGFpbHkgZ3JhbW1hciBwcmFjdGljZXMgY29tcGFzcyB0cmFja2luZy4nLFxuICAgIHJlYWxXb3JsZFRpcDogJ0RhaWx5IGxhbmd1YWdlIGhhYml0cyB0cmFpbiB5b3VyIGJyYWluIGxpa2UgYSBnZW50bGUgd29ya291dC4nLFxuICB9LFxuICB7XG4gICAga2luZDogJ215dGgnLFxuICAgIHN0YXRlbWVudDpcbiAgICAgICdDbGFpbTogXCJJZiBhIGxhbmd1YWdlIGhhcyBubyBzaW5nbGUgd29yZCBmb3IgYW4gaWRlYSwgaXRzIHNwZWFrZXJzIGFyZSBjb21wbGV0ZWx5IHRyYXBwZWQgYW5kIHVuYWJsZSB0byB0aGluayB0aGF0IHRob3VnaHQuXCInLFxuICAgIGNvcnJlY3RBbnN3ZXI6ICdteXRoJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdNWVRIISBUaGF0IGV4YWdnZXJhdGVkIFwibGFuZ3VhZ2UgdHJhcHMgdGhvdWdodFwiIGlkZWEgZmFpbHMgc2NpZW50aWZpYyB0ZXN0c1x1MjAxNHBlb3BsZSBlYXNpbHkgZGVzY3JpYmUgbmV3IGlkZWFzIHVzaW5nIHBocmFzZXMgb3IgYm9ycm93IHdvcmRzLicsXG4gICAgcmVhbFdvcmxkVGlwOiAnVGhhdCBpcyB3aHkgbW9kZXJuIHNjaWVuY2Ugc3VwcG9ydHMgZ2VudGxlIGxpbmd1aXN0aWMgbnVkZ2VzLCBub3QgbWluZCB0cmFwcyEnLFxuICB9LFxuXTtcblxuZnVuY3Rpb24gcGljazxUPihhcnI6IHJlYWRvbmx5IFRbXSwgaW5kZXhTZWVkOiBudW1iZXIpOiBUIHtcbiAgcmV0dXJuIGFycltpbmRleFNlZWQgJSBhcnIubGVuZ3RoXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkTGV2ZWxUcmlhbHMobGV2ZWxJZDogTGV2ZWxJZCk6IFRyaWFsU3BlY1tdIHtcbiAgaWYgKGxldmVsSWQgPT09IDEpIHtcbiAgICBjb25zdCB0cmlhbHM6IENvbG9yVHJpYWxTcGVjW10gPSBbXTtcbiAgICAvLyA2IENvcmUgY29sb3Itd2hlZWwgdHJpYWxzXG4gICAgY29uc3QgY29yZU9yZGVyID0gWzAsIDIsIDQsIDYsIDEsIDNdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY29yZU9yZGVyLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzdyA9IHBpY2soQ09SRV9TV0FUQ0hFUywgY29yZU9yZGVyW2ldKTtcbiAgICAgIHRyaWFscy5wdXNoKHtcbiAgICAgICAga2luZDogJ2NvbG9yJyxcbiAgICAgICAgY2F0ZWdvcnk6IHN3LmNhdGVnb3J5LFxuICAgICAgICBoZXg6IHN3LmhleCxcbiAgICAgICAgY29sb3JJbnQ6IHN3LmNvbG9ySW50LFxuICAgICAgICBzd2F0Y2hOYW1lOiBzdy5zd2F0Y2hOYW1lLFxuICAgICAgICBpc0JvdW5kYXJ5RWRnZTogZmFsc2UsXG4gICAgICAgIHByb21wdDogJ1NvcnQgdGhlIGNlbnRlciBzd2F0Y2ggaW50byBpdHMgY29sb3Igd2VkZ2UhJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICAvLyA2IEJvdW5kYXJ5LUVkZ2UgQmx1ZSArIG1peGVkIHRyaWFsc1xuICAgIGNvbnN0IGVkZ2VPcmRlciA9IFswLCAzLCAxLCA0LCAyLCA1XTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGVkZ2VPcmRlci5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3cgPSBwaWNrKEJPVU5EQVJZX0JMVUVfU1dBVENIRVMsIGVkZ2VPcmRlcltpXSk7XG4gICAgICB0cmlhbHMucHVzaCh7XG4gICAgICAgIGtpbmQ6ICdjb2xvcicsXG4gICAgICAgIGNhdGVnb3J5OiBzdy5jYXRlZ29yeSxcbiAgICAgICAgaGV4OiBzdy5oZXgsXG4gICAgICAgIGNvbG9ySW50OiBzdy5jb2xvckludCxcbiAgICAgICAgc3dhdGNoTmFtZTogc3cuc3dhdGNoTmFtZSxcbiAgICAgICAgaXNCb3VuZGFyeUVkZ2U6IHRydWUsXG4gICAgICAgIHByb21wdDogJ0JvdW5kYXJ5LUVkZ2UgQmx1ZSEgU2t5IEJsdWUgKEdvbHVib3kpIG9yIERlZXAgQmx1ZSAoU2luaXkpPycsXG4gICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHRyaWFscztcbiAgfVxuXG4gIGlmIChsZXZlbElkID09PSAyKSB7XG4gICAgY29uc3QgZGlyczogQ2FyZGluYWxEaXJbXSA9IFsnTicsICdFJywgJ1MnLCAnVyddO1xuICAgIGNvbnN0IHJvdGF0aW9uczogQXJyYXk8MCB8IDkwIHwgMTgwIHwgMjcwPiA9IFswLCA5MCwgMTgwLCAyNzAsIDkwLCAyNzAsIDAsIDE4MCwgOTAsIDI3MCwgMTgwLCA5MF07XG4gICAgY29uc3QgdGFyZ2V0U2VxOiBDYXJkaW5hbERpcltdID0gWydOJywgJ0UnLCAnUycsICdXJywgJ04nLCAnVycsICdFJywgJ1MnLCAnVycsICdOJywgJ0UnLCAnUyddO1xuICAgIGNvbnN0IHRyaWFsczogQ29tcGFzc1RyaWFsU3BlY1tdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICBjb25zdCB0YXJnZXREaXIgPSB0YXJnZXRTZXFbaV0gPz8gZGlyc1tpICUgNF07XG4gICAgICBjb25zdCBtZW50YWwgPSBpID49IDY7XG4gICAgICBjb25zdCBmdWxsTmFtZSA9XG4gICAgICAgIHRhcmdldERpciA9PT0gJ04nID8gJ05PUlRIJyA6IHRhcmdldERpciA9PT0gJ0UnID8gJ0VBU1QnIDogdGFyZ2V0RGlyID09PSAnUycgPyAnU09VVEgnIDogJ1dFU1QnO1xuICAgICAgdHJpYWxzLnB1c2goe1xuICAgICAgICBraW5kOiAnY29tcGFzcycsXG4gICAgICAgIHRhcmdldERpcixcbiAgICAgICAgbm9ydGhBbmdsZURlZzogcm90YXRpb25zW2ldLFxuICAgICAgICBtZW50YWxDb21wYXNzTW9kZTogbWVudGFsLFxuICAgICAgICBwcm9tcHQ6IG1lbnRhbFxuICAgICAgICAgID8gYE1lbnRhbCBDb21wYXNzISBMb2NhdGUgVFJVRSAke2Z1bGxOYW1lfSB1c2luZyB0aGUgcmVkIE4gbmVlZGxlIWBcbiAgICAgICAgICA6IGBDb21wYXNzIFJvdGF0ZWQhIFRhcCBUUlVFICR7ZnVsbE5hbWV9ICgke3RhcmdldERpcn0pIWAsXG4gICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHRyaWFscztcbiAgfVxuXG4gIC8vIExldmVsIDM6IENvbWJpbmVkIENvbG9yICsgQ29tcGFzcyArIDMgTXl0aCB2cy4gTnVkZ2UgY2FyZHMgKDEzIHRvdGFsIHRyaWFscylcbiAgY29uc3QgdHJpYWxzOiBUcmlhbFNwZWNbXSA9IFtcbiAgICB7XG4gICAgICBraW5kOiAnY29sb3InLFxuICAgICAgLi4uQk9VTkRBUllfQkxVRV9TV0FUQ0hFU1swXSxcbiAgICAgIGlzQm91bmRhcnlFZGdlOiB0cnVlLFxuICAgICAgcHJvbXB0OiAnQ29sb3IgQ2hlY2s6IFNreSBCbHVlIChHb2x1Ym95KSBvciBEZWVwIEJsdWUgKFNpbml5KT8nLFxuICAgIH0sXG4gICAge1xuICAgICAga2luZDogJ2NvbXBhc3MnLFxuICAgICAgdGFyZ2V0RGlyOiAnRScsXG4gICAgICBub3J0aEFuZ2xlRGVnOiA5MCxcbiAgICAgIG1lbnRhbENvbXBhc3NNb2RlOiBmYWxzZSxcbiAgICAgIHByb21wdDogJ0NvbXBhc3MgU3dpdGNoISBUYXAgVFJVRSBFQVNUIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBraW5kOiAnY29sb3InLFxuICAgICAgLi4uQk9VTkRBUllfQkxVRV9TV0FUQ0hFU1szXSxcbiAgICAgIGlzQm91bmRhcnlFZGdlOiB0cnVlLFxuICAgICAgcHJvbXB0OiAnQ29sb3IgQ2hlY2s6IFNvcnQgdGhpcyBibHVlIGJvdW5kYXJ5IHNoYWRlIScsXG4gICAgfSxcbiAgICBNWVRIX0NBUkRTWzBdLFxuICAgIHtcbiAgICAgIGtpbmQ6ICdjb21wYXNzJyxcbiAgICAgIHRhcmdldERpcjogJ1cnLFxuICAgICAgbm9ydGhBbmdsZURlZzogMTgwLFxuICAgICAgbWVudGFsQ29tcGFzc01vZGU6IHRydWUsXG4gICAgICBwcm9tcHQ6ICdNZW50YWwgQ29tcGFzcyEgRmluZCBUUlVFIFdFU1QgZnJvbSByZWQgTiEnLFxuICAgIH0sXG4gICAge1xuICAgICAga2luZDogJ2NvbG9yJyxcbiAgICAgIC4uLkNPUkVfU1dBVENIRVNbNF0sXG4gICAgICBpc0JvdW5kYXJ5RWRnZTogZmFsc2UsXG4gICAgICBwcm9tcHQ6ICdDb2xvciBDaGVjazogU29ydCB0aGUgY2VudGVyIHN3YXRjaCEnLFxuICAgIH0sXG4gICAge1xuICAgICAga2luZDogJ2NvbG9yJyxcbiAgICAgIC4uLkJPVU5EQVJZX0JMVUVfU1dBVENIRVNbMV0sXG4gICAgICBpc0JvdW5kYXJ5RWRnZTogdHJ1ZSxcbiAgICAgIHByb21wdDogJ0JvdW5kYXJ5LUVkZ2UgQmx1ZSEgR29sdWJveSBvciBTaW5peT8nLFxuICAgIH0sXG4gICAgTVlUSF9DQVJEU1sxXSxcbiAgICB7XG4gICAgICBraW5kOiAnY29tcGFzcycsXG4gICAgICB0YXJnZXREaXI6ICdTJyxcbiAgICAgIG5vcnRoQW5nbGVEZWc6IDI3MCxcbiAgICAgIG1lbnRhbENvbXBhc3NNb2RlOiB0cnVlLFxuICAgICAgcHJvbXB0OiAnTWVudGFsIENvbXBhc3MhIEZpbmQgVFJVRSBTT1VUSCEnLFxuICAgIH0sXG4gICAge1xuICAgICAga2luZDogJ2NvbG9yJyxcbiAgICAgIC4uLkJPVU5EQVJZX0JMVUVfU1dBVENIRVNbNF0sXG4gICAgICBpc0JvdW5kYXJ5RWRnZTogdHJ1ZSxcbiAgICAgIHByb21wdDogJ0JvdW5kYXJ5LUVkZ2UgQmx1ZSEgR29sdWJveSBvciBTaW5peT8nLFxuICAgIH0sXG4gICAge1xuICAgICAga2luZDogJ2NvbXBhc3MnLFxuICAgICAgdGFyZ2V0RGlyOiAnTicsXG4gICAgICBub3J0aEFuZ2xlRGVnOiAxODAsXG4gICAgICBtZW50YWxDb21wYXNzTW9kZTogdHJ1ZSxcbiAgICAgIHByb21wdDogJ01lbnRhbCBDb21wYXNzISBQaW5wb2ludCBUUlVFIE5PUlRIIScsXG4gICAgfSxcbiAgICB7XG4gICAgICBraW5kOiAnY29sb3InLFxuICAgICAgLi4uQ09SRV9TV0FUQ0hFU1s2XSxcbiAgICAgIGlzQm91bmRhcnlFZGdlOiBmYWxzZSxcbiAgICAgIHByb21wdDogJ0ZpbmFsIFNwZWVkIFNvcnQhIE1hdGNoIHRoZSBjZW50ZXIgY29sb3IhJyxcbiAgICB9LFxuICAgIE1ZVEhfQ0FSRFNbMl0sXG4gIF07XG4gIHJldHVybiB0cmlhbHM7XG59XG5cbi8qKlxuICogR2l2ZW4gYSBjb21wYXNzIHJvdGF0aW9uICgwPVRvcCwgOTA9UmlnaHQsIDE4MD1Cb3R0b20sIDI3MD1MZWZ0KSxcbiAqIHJldHVybnMgd2hpY2ggQ2FyZGluYWxEaXIgc2l0cyBhdCBlYWNoIHNjcmVlbiBzbG90ICgwPVRvcCwgMT1SaWdodCwgMj1Cb3R0b20sIDM9TGVmdCkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRTbG90Q2FyZGluYWxzKG5vcnRoQW5nbGVEZWc6IDAgfCA5MCB8IDE4MCB8IDI3MCk6IFtDYXJkaW5hbERpciwgQ2FyZGluYWxEaXIsIENhcmRpbmFsRGlyLCBDYXJkaW5hbERpcl0ge1xuICBjb25zdCBub3J0aFNsb3QgPSAobm9ydGhBbmdsZURlZyAvIDkwKSAlIDQ7XG4gIGNvbnN0IG9yZGVyOiBDYXJkaW5hbERpcltdID0gWydOJywgJ0UnLCAnUycsICdXJ107XG4gIGNvbnN0IHJlc3VsdDogQ2FyZGluYWxEaXJbXSA9IFsnTicsICdFJywgJ1MnLCAnVyddO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgIGNvbnN0IHNsb3QgPSAobm9ydGhTbG90ICsgaSkgJSA0O1xuICAgIHJlc3VsdFtzbG90XSA9IG9yZGVyW2ldO1xuICB9XG4gIHJldHVybiByZXN1bHQgYXMgW0NhcmRpbmFsRGlyLCBDYXJkaW5hbERpciwgQ2FyZGluYWxEaXIsIENhcmRpbmFsRGlyXTtcbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBMZXZlbElkLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdsaW5ndWlzdGljX2xlbnNfbGFiX3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIHVubG9ja2VkTGV2ZWw6IDEsXG4gIGNvbXBsZXRlZFR1dG9yaWFsOiBmYWxzZSxcbiAgYmVzdExldmVsU2NvcmVzOiB7fSxcbiAgYmVzdEF2Z01zOiBudWxsLFxufTtcblxubGV0IGN1cnJlbnRTYXZlOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFLCBiZXN0TGV2ZWxTY29yZXM6IHt9IH07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPiB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICBjdXJyZW50U2F2ZSA9IHsgLi4uREVGQVVMVF9TQVZFLCBiZXN0TGV2ZWxTY29yZXM6IHt9IH07XG4gICAgcmV0dXJuIGN1cnJlbnRTYXZlO1xuICB9XG5cbiAgY29uc3QgdW5sb2NrZWQgPSByYXcudW5sb2NrZWRMZXZlbCA9PT0gMyA/IDMgOiByYXcudW5sb2NrZWRMZXZlbCA9PT0gMiA/IDIgOiAxO1xuICBjdXJyZW50U2F2ZSA9IHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5oaWdoU2NvcmUpKSA6IDAsXG4gICAgdW5sb2NrZWRMZXZlbDogdW5sb2NrZWQsXG4gICAgY29tcGxldGVkVHV0b3JpYWw6IEJvb2xlYW4ocmF3LmNvbXBsZXRlZFR1dG9yaWFsKSxcbiAgICBiZXN0TGV2ZWxTY29yZXM6XG4gICAgICByYXcuYmVzdExldmVsU2NvcmVzICYmIHR5cGVvZiByYXcuYmVzdExldmVsU2NvcmVzID09PSAnb2JqZWN0J1xuICAgICAgICA/IHsgLi4ucmF3LmJlc3RMZXZlbFNjb3JlcyB9XG4gICAgICAgIDoge30sXG4gICAgYmVzdEF2Z01zOlxuICAgICAgcmF3LmJlc3RBdmdNcyAhPT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RBdmdNcykgJiYgTnVtYmVyKHJhdy5iZXN0QXZnTXMpID4gMFxuICAgICAgICA/IE51bWJlcihyYXcuYmVzdEF2Z01zKVxuICAgICAgICA6IG51bGwsXG4gIH07XG4gIHJldHVybiBjdXJyZW50U2F2ZTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNhdmUoKTogU2F2ZURhdGEge1xuICByZXR1cm4gY3VycmVudFNhdmU7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBtYXJrVHV0b3JpYWxDb21wbGV0ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGN1cnJlbnRTYXZlLmNvbXBsZXRlZFR1dG9yaWFsKSByZXR1cm47XG4gIGN1cnJlbnRTYXZlLmNvbXBsZXRlZFR1dG9yaWFsID0gdHJ1ZTtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBjdXJyZW50U2F2ZSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZWNvcmRMZXZlbFByb2dyZXNzKFxuICBsZXZlbElkOiBMZXZlbElkLFxuICBzY29yZTogbnVtYmVyLFxuICBhdmdNczogbnVtYmVyLFxuICBwYXNzZWQ6IGJvb2xlYW5cbik6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBrZXkgPSBTdHJpbmcobGV2ZWxJZCk7XG4gIGNvbnN0IHByZXZCZXN0ID0gY3VycmVudFNhdmUuYmVzdExldmVsU2NvcmVzW2tleV0gPz8gMDtcbiAgaWYgKHNjb3JlID4gcHJldkJlc3QpIHtcbiAgICBjdXJyZW50U2F2ZS5iZXN0TGV2ZWxTY29yZXNba2V5XSA9IHNjb3JlO1xuICB9XG4gIGNvbnN0IHRvdGFsQmVzdCA9XG4gICAgKGN1cnJlbnRTYXZlLmJlc3RMZXZlbFNjb3Jlc1snMSddID8/IDApICtcbiAgICAoY3VycmVudFNhdmUuYmVzdExldmVsU2NvcmVzWycyJ10gPz8gMCkgK1xuICAgIChjdXJyZW50U2F2ZS5iZXN0TGV2ZWxTY29yZXNbJzMnXSA/PyAwKTtcbiAgY3VycmVudFNhdmUuaGlnaFNjb3JlID0gTWF0aC5tYXgoY3VycmVudFNhdmUuaGlnaFNjb3JlLCBzY29yZSwgdG90YWxCZXN0KTtcblxuICBpZiAoYXZnTXMgPiAwICYmIChjdXJyZW50U2F2ZS5iZXN0QXZnTXMgPT09IG51bGwgfHwgYXZnTXMgPCBjdXJyZW50U2F2ZS5iZXN0QXZnTXMpKSB7XG4gICAgY3VycmVudFNhdmUuYmVzdEF2Z01zID0gTWF0aC5yb3VuZChhdmdNcyk7XG4gIH1cbiAgaWYgKHBhc3NlZCAmJiBsZXZlbElkID09PSAxICYmIGN1cnJlbnRTYXZlLnVubG9ja2VkTGV2ZWwgPCAyKSB7XG4gICAgY3VycmVudFNhdmUudW5sb2NrZWRMZXZlbCA9IDI7XG4gIH0gZWxzZSBpZiAocGFzc2VkICYmIGxldmVsSWQgPT09IDIgJiYgY3VycmVudFNhdmUudW5sb2NrZWRMZXZlbCA8IDMpIHtcbiAgICBjdXJyZW50U2F2ZS51bmxvY2tlZExldmVsID0gMztcbiAgfVxuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGN1cnJlbnRTYXZlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNldHVwQXV0b1NhdmUoKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+IGN1cnJlbnRTYXZlLCB7XG4gICAgaW50ZXJ2YWxNczogMTUwMDAsXG4gICAga2V5OiBTQVZFX0tFWSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHsgR0xPU1NBUllfRU5UUklFUywgTEVWRUxfTUVUQSB9IGZyb20gJy4uL2RhdGEvZXhwZXJpbWVudHMnO1xuaW1wb3J0IHsgZ2V0U2F2ZSB9IGZyb20gJy4uL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBCcmllZmluZ1NwZWMsIExldmVsSWQsIExldmVsU3RhdHMsIE15dGhUcmlhbFNwZWMgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRDbGlja2VkOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdExldmVsOiAobGV2ZWxJZDogTGV2ZWxJZCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvbkJyaWVmaW5nRGlzbWlzc2VkOiAoKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsU2tpcDogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbE5leHQ6ICgpID0+IHZvaWQ7XG4gIG9uTXl0aEFuc3dlcmVkOiAoY2hvaWNlOiAnbXl0aCcgfCAnbnVkZ2UnKSA9PiB2b2lkO1xuICBvbk15dGhDb250aW51ZTogKCkgPT4gdm9pZDtcbiAgb25Nb2RhbFBhdXNlOiAocGF1c2VkOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblJlcGxheVR1dG9yaWFsOiAoKSA9PiB2b2lkO1xuICBvbkJhY2tUb1RpdGxlOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgT3ZlcmxheU1hbmFnZXIge1xuICBwcml2YXRlIHRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQmFyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25TdHJpcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tc3RyaXAnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uVGV4dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tdGV4dCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGNvbnRyb2xIaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50JykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRMZXZlbExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC1sYWJlbCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUcmlhbFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdHJpYWwtdmFsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZS12YWwnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RyZWFrVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWstdmFsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGh1ZFRpbWVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWUtdmFsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVGl0bGVMZXZlbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRpdGxlLWxldmVscycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRpdGxlTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkxldmVscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGV2ZWxzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1iYW5uZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRTdGVwTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtbGFiZWwnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0VGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtdGV4dCcpIGFzIEhUTUxQYXJhZ3JhcGhFbGVtZW50O1xuICBwcml2YXRlIHR1dEFjdGlvbkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LWFjdGlvbi1oaW50JykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGJ0blR1dFNraXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENvbnRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY29udGVudCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgY2FsbGJhY2tzOiBPdmVybGF5Q2FsbGJhY2tzO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuICBwcml2YXRlIG1vZGFsTW9kZTogJ25vbmUnIHwgJ2JyaWVmaW5nJyB8ICdteXRoJyB8ICdyZXBvcnQnIHwgJ2dsb3NzYXJ5JyB8ICdsZXZlbHMnID0gJ25vbmUnO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogT3ZlcmxheUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID1cbiAgICAgIHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmXG4gICAgICBCb29sZWFuKHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJyk/Lm1hdGNoZXMpO1xuXG4gICAgdGhpcy51cGRhdGVDb250cm9sSGludCgpO1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRDbGlja2VkKCkpO1xuICAgIHRoaXMuYnRuVGl0bGVMZXZlbHMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNob3dMZXZlbFNlbGVjdCh0cnVlKSk7XG4gICAgdGhpcy5idG5UaXRsZU11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUJ1dHRvbnMobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVCdXR0b25zKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNob3dHbG9zc2FyeU1vZGFsKCkpO1xuICAgIHRoaXMuYnRuTGV2ZWxzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zaG93TGV2ZWxTZWxlY3QoZmFsc2UpKTtcblxuICAgIHRoaXMuYnRuVHV0U2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVHV0b3JpYWxTa2lwKCkpO1xuICAgIHRoaXMuYnRuVHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVHV0b3JpYWxOZXh0KCkpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXQgdG8gc3RhcnQgZnJvbSB0aXRsZSBvciBjb25maXJtIGJyaWVmaW5nXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgaWYgKCF0aGlzLnRpdGxlRWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSAmJiB0aGlzLm1vZGFsTW9kZSA9PT0gJ25vbmUnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRDbGlja2VkKCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5tb2RhbE1vZGUgPT09ICdicmllZmluZycpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkJyaWVmaW5nRGlzbWlzc2VkKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29udHJvbEhpbnQoKTogdm9pZCB7XG4gICAgdGhpcy5jb250cm9sSGludEVsLnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgID8gJ1RhcCB0aGUgbWF0Y2hpbmcgd2VkZ2Ugb24gdGhlIHJhZGFyISdcbiAgICAgIDogJ0NsaWNrIGEgd2VkZ2Ugb3IgcHJlc3MgVyAvIEEgLyBTIC8gRCBcdTIwMjIgQXJyb3cgS2V5cyc7XG4gIH1cblxuICBzeW5jTXV0ZUJ1dHRvbnMobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0blRpdGxlTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NPVU5EOiBPRkYnIDogJ1NPVU5EOiBPTic7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NvdW5kJztcbiAgfVxuXG4gIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubWlzc2lvblN0cmlwRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb250cm9sSGludEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudGl0bGVFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dHYW1lcGxheUh1ZChzaG93Q29udHJvbEhpbnQgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5taXNzaW9uU3RyaXBFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAoc2hvd0NvbnRyb2xIaW50KSB7XG4gICAgICB0aGlzLmNvbnRyb2xIaW50RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29udHJvbEhpbnRFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGVIdWQob3B0czoge1xuICAgIGxldmVsTGFiZWw6IHN0cmluZztcbiAgICB0cmlhbEluZGV4OiBudW1iZXI7XG4gICAgdG90YWxUcmlhbHM6IG51bWJlcjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIHN0cmVhazogbnVtYmVyO1xuICAgIG11bHRpcGxpZXI6IG51bWJlcjtcbiAgICB0aW1lUmVtYWluaW5nU2VjOiBudW1iZXI7XG4gICAgbWlzc2lvblRleHQ6IHN0cmluZztcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuaHVkTGV2ZWxMYWJlbC50ZXh0Q29udGVudCA9IG9wdHMubGV2ZWxMYWJlbDtcbiAgICB0aGlzLmh1ZFRyaWFsVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5taW4ob3B0cy50cmlhbEluZGV4ICsgMSwgb3B0cy50b3RhbFRyaWFscyl9LyR7b3B0cy50b3RhbFRyaWFsc31gO1xuICAgIHRoaXMuaHVkU2NvcmVWYWwudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5yb3VuZChvcHRzLnNjb3JlKSk7XG4gICAgdGhpcy5odWRTdHJlYWtWYWwudGV4dENvbnRlbnQgPSBvcHRzLnN0cmVhayA+IDAgPyBgeCR7b3B0cy5tdWx0aXBsaWVyfSAoJHtvcHRzLnN0cmVha30pYCA6ICd4MSc7XG4gICAgY29uc3Qgc2VjcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChvcHRzLnRpbWVSZW1haW5pbmdTZWMpKTtcbiAgICB0aGlzLmh1ZFRpbWVWYWwudGV4dENvbnRlbnQgPSBgJHtzZWNzfXNgO1xuICAgIHRoaXMuaHVkVGltZVZhbC5jbGFzc05hbWUgPSBzZWNzIDw9IDEwID8gJ2h1ZC12YWx1ZSBjb3JhbCcgOiAnaHVkLXZhbHVlJztcbiAgICB0aGlzLm1pc3Npb25UZXh0RWwudGV4dENvbnRlbnQgPSBvcHRzLm1pc3Npb25UZXh0O1xuICB9XG5cbiAgc2hvd1R1dG9yaWFsQmFubmVyKG9wdHM6IHtcbiAgICBzdGVwTGFiZWw6IHN0cmluZztcbiAgICB0ZXh0OiBzdHJpbmc7XG4gICAgYWN0aW9uSGludDogc3RyaW5nO1xuICAgIHNob3dOZXh0QnRuOiBib29sZWFuO1xuICAgIG5leHRMYWJlbD86IHN0cmluZztcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubWlzc2lvblN0cmlwRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb250cm9sSGludEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dFN0ZXBMYWJlbC50ZXh0Q29udGVudCA9IG9wdHMuc3RlcExhYmVsO1xuICAgIHRoaXMudHV0VGV4dC50ZXh0Q29udGVudCA9IG9wdHMudGV4dDtcbiAgICB0aGlzLnR1dEFjdGlvbkhpbnQudGV4dENvbnRlbnQgPSBvcHRzLmFjdGlvbkhpbnQ7XG4gICAgaWYgKG9wdHMuc2hvd05leHRCdG4pIHtcbiAgICAgIHRoaXMuYnRuVHV0TmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9IG9wdHMubmV4dExhYmVsID8/ICdORVhUJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5UdXROZXh0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIGhpZGVUdXRvcmlhbEJhbm5lcigpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93QnJpZWZpbmcoc3BlYzogQnJpZWZpbmdTcGVjKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE1vZGUgPSAnYnJpZWZpbmcnO1xuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj4ke3NwZWMudGFnfTwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3NwZWMudGl0bGV9PC9oMj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7c3BlYy5ib2R5fTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke3NwZWMuZ2xvc3NhcnlUZXJtfTwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7c3BlYy5nbG9zc2FyeURlZn08L3A+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJyZWFsd29ybGQtYm94XCI+XG4gICAgICAgIDxzdHJvbmc+UmVhbC1Xb3JsZCBTY2llbmNlOjwvc3Ryb25nPiAke3NwZWMucmVhbFdvcmxkfVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiYnRuLXJvd1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1icmllZmluZy1nb1wiPiR7c3BlYy5idXR0b25MYWJlbH08L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IGdvQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1icmllZmluZy1nbycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGdvQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQnJpZWZpbmdEaXNtaXNzZWQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNob3dNeXRoVHJpYWwoc3BlYzogTXl0aFRyaWFsU3BlYyk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxNb2RlID0gJ215dGgnO1xuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj5NWVRIIFZTLiBHRU5UTEUgTlVER0UgXHUyMDIyIFJFQUxJVFkgQ0hFQ0s8L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+VGVzdCBUaGlzIExpbmd1aXN0aWMgQ2xhaW0hPC9oMj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiIHN0eWxlPVwiZm9udC1zaXplOjE2cHg7Y29sb3I6I2ZmZmZmZjtcIj4ke3NwZWMuc3RhdGVtZW50fTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJteXRoLWJ0bi1ncmlkXCIgaWQ9XCJteXRoLWNob2ljZXNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm15dGgtY2hvaWNlIG15dGhcIiBpZD1cImJ0bi1teXRoLWNob2ljZVwiPk1ZVEg8YnI+PHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTJweDtvcGFjaXR5OjAuOTtcIj5FeGFnZ2VyYXRlZCBcIk1pbmQgVHJhcFwiPC9zcGFuPjwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibXl0aC1jaG9pY2UgbnVkZ2VcIiBpZD1cImJ0bi1udWRnZS1jaG9pY2VcIj5SRUFMIE5VREdFPGJyPjxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjEycHg7b3BhY2l0eTowLjk7XCI+U3VidGxlIEF0dGVudGlvbiBCb29zdDwvc3Bhbj48L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBpZD1cIm15dGgtZmVlZGJhY2stc2xvdFwiPjwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgaGFuZGxlUGljayA9IChjaG9pY2U6ICdteXRoJyB8ICdudWRnZScpID0+IHtcbiAgICAgIGNvbnN0IGNob2ljZXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdteXRoLWNob2ljZXMnKTtcbiAgICAgIGlmIChjaG9pY2VzRWwpIHtcbiAgICAgICAgY2hvaWNlc0VsLnF1ZXJ5U2VsZWN0b3JBbGwoJ2J1dHRvbicpLmZvckVhY2goKGIpID0+IHtcbiAgICAgICAgICAoYiBhcyBIVE1MQnV0dG9uRWxlbWVudCkuZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgIChiIGFzIEhUTUxCdXR0b25FbGVtZW50KS5zdHlsZS5vcGFjaXR5ID0gJzAuNTUnO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTXl0aEFuc3dlcmVkKGNob2ljZSk7XG4gICAgICBjb25zdCBpc1JpZ2h0ID0gY2hvaWNlID09PSBzcGVjLmNvcnJlY3RBbnN3ZXI7XG4gICAgICBjb25zdCBzbG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ215dGgtZmVlZGJhY2stc2xvdCcpO1xuICAgICAgaWYgKHNsb3QpIHtcbiAgICAgICAgc2xvdC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm15dGgtZmVlZGJhY2sgJHtpc1JpZ2h0ID8gJ29rJyA6ICdiYWQnfVwiPlxuICAgICAgICAgICAgPHN0cm9uZz4ke2lzUmlnaHQgPyAnU3BvdCBPbiEnIDogJ0dvb2QgR3Vlc3MgXHUyMDE0IEhlcmUgSXMgdGhlIFNjaWVuY2U6J308L3N0cm9uZz4gJHtzcGVjLmV4cGxhbmF0aW9ufVxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cIm1hcmdpbi10b3A6NnB4O2NvbG9yOiNmZmQxNjY7XCI+PHN0cm9uZz5UYWtlYXdheTo8L3N0cm9uZz4gJHtzcGVjLnJlYWxXb3JsZFRpcH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnRuLXJvd1wiIHN0eWxlPVwibWFyZ2luLXRvcDoxNHB4O1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tbXl0aC1uZXh0XCI+Q09OVElOVUUgRVhQRVJJTUVOVDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1teXRoLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICAgICAgbmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTXl0aENvbnRpbnVlKCk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH07XG5cbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1teXRoLWNob2ljZScpIGFzIEhUTUxCdXR0b25FbGVtZW50KS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+XG4gICAgICBoYW5kbGVQaWNrKCdteXRoJylcbiAgICApO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW51ZGdlLWNob2ljZScpIGFzIEhUTUxCdXR0b25FbGVtZW50KS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+XG4gICAgICBoYW5kbGVQaWNrKCdudWRnZScpXG4gICAgKTtcbiAgfVxuXG4gIHNob3dMYWJSZXBvcnQoc3RhdHM6IExldmVsU3RhdHMsIHRpbWVkT3V0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE1vZGUgPSAncmVwb3J0JztcbiAgICBjb25zdCBhY2N1cmFjeSA9IHN0YXRzLnRvdGFsQ291bnQgPiAwID8gTWF0aC5yb3VuZCgoc3RhdHMuY29ycmVjdENvdW50IC8gc3RhdHMudG90YWxDb3VudCkgKiAxMDApIDogMDtcbiAgICBjb25zdCBhdmdNcyA9IE1hdGgucm91bmQoc3RhdHMuYXZnUmVhY3Rpb25Ncyk7XG4gICAgY29uc3QgcGFzc2VkID0gIXRpbWVkT3V0ICYmIGFjY3VyYWN5ID49IDUwO1xuICAgIGNvbnN0IG5leHRMZXZlbDogTGV2ZWxJZCB8IG51bGwgPSBzdGF0cy5sZXZlbElkID09PSAxID8gMiA6IHN0YXRzLmxldmVsSWQgPT09IDIgPyAzIDogbnVsbDtcblxuICAgIGxldCBjb21wYXJpc29uSHRtbCA9ICcnO1xuICAgIGlmIChzdGF0cy5sZXZlbElkID09PSAxKSB7XG4gICAgICBjb25zdCBjb3JlTXMgPSBNYXRoLnJvdW5kKHN0YXRzLmNvbG9yQ29yZUF2Z01zIHx8IGF2Z01zKTtcbiAgICAgIGNvbnN0IGVkZ2VNcyA9IE1hdGgucm91bmQoc3RhdHMuY29sb3JCb3VuZGFyeUF2Z01zIHx8IGF2Z01zKTtcbiAgICAgIGNvbnN0IG1heFZhbCA9IE1hdGgubWF4KGNvcmVNcywgZWRnZU1zLCAxNTAwKTtcbiAgICAgIGNvbXBhcmlzb25IdG1sID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLWNoYXJ0XCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItcm93LWxhYmVsXCI+PHNwYW4+Q29yZSBDb2xvci1XaGVlbCBIdWVzPC9zcGFuPjxzcGFuPiR7Y29yZU1zfSBtcyBhdmc8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cImJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke01hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoY29yZU1zIC8gbWF4VmFsKSAqIDEwMCkpfSU7YmFja2dyb3VuZDojMmVlNTlkO1wiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXJvdy1sYWJlbFwiPjxzcGFuPkJvdW5kYXJ5LUVkZ2UgQmx1ZXMgKEdvbHVib3kgLyBTaW5peSk8L3NwYW4+PHNwYW4+JHtlZGdlTXN9IG1zIGF2Zzwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItdHJhY2tcIj48ZGl2IGNsYXNzPVwiYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7TWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChlZGdlTXMgLyBtYXhWYWwpICogMTAwKSl9JTtiYWNrZ3JvdW5kOiMzOGUyZmY7XCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVhbHdvcmxkLWJveFwiPlxuICAgICAgICAgIDxzdHJvbmc+TGFiIEZpbmRpbmc6PC9zdHJvbmc+IEJvdGggRW5nbGlzaCBhbmQgUnVzc2lhbiBzcGVha2VycyBzZWUgbGlnaHQgYmx1ZSBhbmQgZGFyayBibHVlIGNsZWFybHlcdTIwMTRubyBvbmUgaXMgdHJhcHBlZCEgSGF2aW5nIHNlcGFyYXRlIHdvcmRzIGxpa2UgPGVtPmdvbHVib3k8L2VtPiBhbmQgPGVtPnNpbml5PC9lbT4ganVzdCBnaXZlcyBhIHNtYWxsIG1pbGxpc2Vjb25kIHNwZWVkIG51ZGdlIHJpZ2h0IGF0IHRoZSBib3JkZXIuXG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9IGVsc2UgaWYgKHN0YXRzLmxldmVsSWQgPT09IDIpIHtcbiAgICAgIGNvbnN0IHN0ZE1zID0gTWF0aC5yb3VuZChzdGF0cy5jb21wYXNzU3RhbmRhcmRBdmdNcyB8fCBhdmdNcyk7XG4gICAgICBjb25zdCBtZW5NcyA9IE1hdGgucm91bmQoc3RhdHMuY29tcGFzc01lbnRhbEF2Z01zIHx8IGF2Z01zKTtcbiAgICAgIGNvbnN0IG1heFZhbCA9IE1hdGgubWF4KHN0ZE1zLCBtZW5NcywgMTgwMCk7XG4gICAgICBjb21wYXJpc29uSHRtbCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImJhci1jaGFydFwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXJvdy1sYWJlbFwiPjxzcGFuPkZ1bGwgTGFiZWxlZCBDb21wYXNzIChOL0UvUy9XKTwvc3Bhbj48c3Bhbj4ke3N0ZE1zfSBtcyBhdmc8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cImJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke01hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoc3RkTXMgLyBtYXhWYWwpICogMTAwKSl9JTtiYWNrZ3JvdW5kOiNmZmQxNjY7XCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItcm93LWxhYmVsXCI+PHNwYW4+TWVudGFsIENvbXBhc3MgTW9kZSAoTm9ydGggQW5jaG9yIE9ubHkpPC9zcGFuPjxzcGFuPiR7bWVuTXN9IG1zIGF2Zzwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItdHJhY2tcIj48ZGl2IGNsYXNzPVwiYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7TWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChtZW5NcyAvIG1heFZhbCkgKiAxMDApKX0lO2JhY2tncm91bmQ6I2ZmNmI3YTtcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZWFsd29ybGQtYm94XCI+XG4gICAgICAgICAgPHN0cm9uZz5MYWIgRmluZGluZzo8L3N0cm9uZz4gV2hlbiB5b3Ugcm90YXRlZCB0aGUgcm9vbSwgdHJhY2tpbmcgVHJ1ZSBOb3J0aCB0b29rIGV4dHJhIGZvY3VzIGF0IGZpcnN0XHUyMDE0anVzdCBhcyBFbmdsaXNoIHNwZWFrZXJzIGV4cGVyaWVuY2UhIERhaWx5IHByYWN0aWNlIGluIGxhbmd1YWdlcyBsaWtlIEd1dWd1IFlpbWl0aGlyciB0dXJucyB0aGF0IG1lbnRhbCBjb21wYXNzIGludG8gYW4gZWZmb3J0bGVzcyBoYWJpdC5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjb2xvck1zID0gTWF0aC5yb3VuZChzdGF0cy5jb2xvckJvdW5kYXJ5QXZnTXMgfHwgc3RhdHMuY29sb3JDb3JlQXZnTXMgfHwgYXZnTXMpO1xuICAgICAgY29uc3QgY29tcE1zID0gTWF0aC5yb3VuZChzdGF0cy5jb21wYXNzTWVudGFsQXZnTXMgfHwgc3RhdHMuY29tcGFzc1N0YW5kYXJkQXZnTXMgfHwgYXZnTXMpO1xuICAgICAgY29uc3QgbWF4VmFsID0gTWF0aC5tYXgoY29sb3JNcywgY29tcE1zLCAxODAwKTtcbiAgICAgIGNvbXBhcmlzb25IdG1sID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLWNoYXJ0XCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItcm93LWxhYmVsXCI+PHNwYW4+Q29sb3IgQm91bmRhcnkgUmVhY3Rpb24gU3BlZWQ8L3NwYW4+PHNwYW4+JHtjb2xvck1zfSBtcyBhdmc8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cImJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke01hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoY29sb3JNcyAvIG1heFZhbCkgKiAxMDApKX0lO2JhY2tncm91bmQ6IzM4ZTJmZjtcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1yb3ctbGFiZWxcIj48c3Bhbj5DYXJkaW5hbCBDb21wYXNzIFJlYWN0aW9uIFNwZWVkPC9zcGFuPjxzcGFuPiR7Y29tcE1zfSBtcyBhdmc8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cImJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke01hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoY29tcE1zIC8gbWF4VmFsKSAqIDEwMCkpfSU7YmFja2dyb3VuZDojZmZkMTY2O1wiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWx3b3JsZC1ib3hcIj5cbiAgICAgICAgICA8c3Ryb25nPkZpbmFsIFNjaWVudGlmaWMgVmVyZGljdCAoTXl0aCB2cy4gTnVkZ2UpOjwvc3Ryb25nPlxuICAgICAgICAgIFlvdSBnb3QgPHN0cm9uZz4ke3N0YXRzLm15dGhDb3JyZWN0fS8ke3N0YXRzLm15dGhUb3RhbH08L3N0cm9uZz4gUmVhbGl0eSBDaGVja3MgcmlnaHQhXG4gICAgICAgICAgTGFuZ3VhZ2UgZG9lcyA8c3Ryb25nPk5PVDwvc3Ryb25nPiB0cmFwIHlvdXIgbWluZFx1MjAxNGJ1dCB2b2NhYnVsYXJ5IGFuZCBkYWlseSBzcGVha2luZyBoYWJpdHMgbWVhc3VyYWJseSA8c3Ryb25nPm51ZGdlPC9zdHJvbmc+IHlvdXIgYXR0ZW50aW9uIGFuZCByZWFjdGlvbiBzcGVlZC5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnN0IHRpdGxlID0gdGltZWRPdXRcbiAgICAgID8gJ1RpbWUgVXAhIFBhcnRpYWwgTGFiIFJlYWRvdXQnXG4gICAgICA6IHN0YXRzLmxldmVsSWQgPT09IDNcbiAgICAgID8gJ0NvbXBsZXRlIFBzeWNob2xpbmd1aXN0aWNzIExhYiBSZXBvcnQnXG4gICAgICA6IGAke0xFVkVMX01FVEFbc3RhdHMubGV2ZWxJZF0ubmFtZX0gQ29tcGxldGUhYDtcblxuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj4ke3RpbWVkT3V0ID8gJ0VYUEVSSU1FTlQgUEFVU0VEIFx1MjAyMiBDTE9DSyBFWFBJUkVEJyA6ICdFWFBFUklNRU5UIFJFU1VMVFMgUkVBRE9VVCd9PC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7dGl0bGV9PC9oMj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0cy1ncmlkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj48ZGl2IGNsYXNzPVwia1wiPkxhYiBTY29yZTwvZGl2PjxkaXYgY2xhc3M9XCJ2XCIgc3R5bGU9XCJjb2xvcjojZmZkMTY2O1wiPiR7TWF0aC5yb3VuZChzdGF0cy5zY29yZSl9PC9kaXY+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj48ZGl2IGNsYXNzPVwia1wiPkFjY3VyYWN5PC9kaXY+PGRpdiBjbGFzcz1cInZcIiBzdHlsZT1cImNvbG9yOiMyZWU1OWQ7XCI+JHthY2N1cmFjeX0lPC9kaXY+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj48ZGl2IGNsYXNzPVwia1wiPkF2ZyBTcGVlZDwvZGl2PjxkaXYgY2xhc3M9XCJ2XCI+JHthdmdNc30gbXM8L2Rpdj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPjxkaXYgY2xhc3M9XCJrXCI+QmVzdCBTdHJlYWs8L2Rpdj48ZGl2IGNsYXNzPVwidlwiIHN0eWxlPVwiY29sb3I6I2E3OGJmYTtcIj4ke3N0YXRzLm1heFN0cmVha308L2Rpdj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgJHtjb21wYXJpc29uSHRtbH1cbiAgICAgIDxkaXYgY2xhc3M9XCJidG4tcm93XCI+XG4gICAgICAgICR7XG4gICAgICAgICAgcGFzc2VkICYmIG5leHRMZXZlbFxuICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tcmVwb3J0LW5leHRcIj5VTkxPQ0sgTEFCICR7bmV4dExldmVsfTwvYnV0dG9uPmBcbiAgICAgICAgICAgIDogJydcbiAgICAgICAgfVxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiJHtwYXNzZWQgJiYgbmV4dExldmVsID8gJ2J0bi1zZWNvbmRhcnknIDogJ2J0bi1wcmltYXJ5J31cIiBpZD1cImJ0bi1yZXBvcnQtcmV0cnlcIj5SRVRSWSBMQUIgJHtzdGF0cy5sZXZlbElkfTwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLXJlcG9ydC1sZXZlbHNcIj5BTEwgTEFCUzwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLXJlcG9ydC10aXRsZVwiPlRJVExFPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcG9ydC1uZXh0Jyk7XG4gICAgaWYgKG5leHRCdG4gJiYgbmV4dExldmVsKSB7XG4gICAgICBuZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdExldmVsKG5leHRMZXZlbCk7XG4gICAgICB9KTtcbiAgICB9XG4gICAgKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwb3J0LXJldHJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0TGV2ZWwoc3RhdHMubGV2ZWxJZCk7XG4gICAgfSk7XG4gICAgKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwb3J0LWxldmVscycpIGFzIEhUTUxCdXR0b25FbGVtZW50KS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2hvd0xldmVsU2VsZWN0KGZhbHNlKTtcbiAgICB9KTtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBvcnQtdGl0bGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25CYWNrVG9UaXRsZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgc2hvd0dsb3NzYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE1vZGUgPSAnZ2xvc3NhcnknO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uTW9kYWxQYXVzZSh0cnVlKTtcbiAgICBjb25zdCBpdGVtcyA9IEdMT1NTQVJZX0VOVFJJRVMubWFwKFxuICAgICAgKGcpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1ib3hcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MTBweDtcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2cudGVybX08L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2cuZGVmfTwvcD5cbiAgICAgIDwvZGl2PlxuICAgIGBcbiAgICApLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiPlBMQUlOLUxBTkdVQUdFIEdMT1NTQVJZPC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPktleSBTY2llbmNlIFRlcm1zPC9oMj5cbiAgICAgICR7aXRlbXN9XG4gICAgICA8ZGl2IGNsYXNzPVwiYnRuLXJvd1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1nbG9zc2FyeS1jbG9zZVwiPkJBQ0sgVE8gTEFCPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50KS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGlkZU1vZGFsKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk1vZGFsUGF1c2UoZmFsc2UpO1xuICAgIH0pO1xuICB9XG5cbiAgc2hvd0xldmVsU2VsZWN0KGZyb21UaXRsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxNb2RlID0gJ2xldmVscyc7XG4gICAgaWYgKCFmcm9tVGl0bGUpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTW9kYWxQYXVzZSh0cnVlKTtcbiAgICB9XG4gICAgY29uc3Qgc2F2ZSA9IGdldFNhdmUoKTtcbiAgICBjb25zdCBsZXZlbHM6IExldmVsSWRbXSA9IFsxLCAyLCAzXTtcbiAgICBjb25zdCBsaXN0SHRtbCA9IGxldmVsc1xuICAgICAgLm1hcCgoaWQpID0+IHtcbiAgICAgICAgY29uc3QgbWV0YSA9IExFVkVMX01FVEFbaWRdO1xuICAgICAgICBjb25zdCB1bmxvY2tlZCA9IGlkIDw9IHNhdmUudW5sb2NrZWRMZXZlbDtcbiAgICAgICAgY29uc3QgYmVzdCA9IHNhdmUuYmVzdExldmVsU2NvcmVzW1N0cmluZyhpZCldID8/IDA7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImxldmVsLWl0ZW1cIiBkYXRhLWxldmVsPVwiJHtpZH1cIiAke3VubG9ja2VkID8gJycgOiAnZGlzYWJsZWQnfT5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxoND4ke21ldGEubmFtZX0gJHt1bmxvY2tlZCA/ICcnIDogJyhMb2NrZWQpJ308L2g0PlxuICAgICAgICAgICAgICA8cD4ke21ldGEuc3VidGl0bGV9PC9wPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwidGV4dC1hbGlnbjpyaWdodDtmbGV4LXNocmluazowO1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxhYmVsXCI+JHt1bmxvY2tlZCA/ICdCRVNUJyA6ICdMT0NLRUQnfTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXZhbHVlIGdvbGRcIiBzdHlsZT1cImZvbnQtc2l6ZToxNXB4O1wiPiR7dW5sb2NrZWQgPyBiZXN0IDogJy0tJ308L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj5FWFBFUklNRU5UIERJUkVDVE9SWTwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5DaG9vc2UgWW91ciBMYWI8L2gyPlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjEycHg7XCI+XG4gICAgICAgIENvbXBsZXRlIGVhY2ggZXhwZXJpbWVudCB0byB1bmxvY2sgdGhlIG5leHQsIG9yIHJlcGxheSB0aGUgaW50ZXJhY3RpdmUgdHV0b3JpYWwgYW55dGltZS5cbiAgICAgICAgJHtzYXZlLmhpZ2hTY29yZSA+IDAgPyBgPGJyPjxzdHJvbmcgc3R5bGU9XCJjb2xvcjojZmZkMTY2O1wiPkxpZmV0aW1lIEJlc3QgU2NvcmU6ICR7c2F2ZS5oaWdoU2NvcmV9PC9zdHJvbmc+YCA6ICcnfVxuICAgICAgPC9wPlxuICAgICAgPGRpdiBjbGFzcz1cImxldmVsLWxpc3RcIj4ke2xpc3RIdG1sfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImJ0bi1yb3dcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1sdmwtdHV0XCI+UkVQTEFZIFRVVE9SSUFMPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLWx2bC1jbG9zZVwiPkNMT1NFPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMubW9kYWxDb250ZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcubGV2ZWwtaXRlbScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZCA9IE51bWJlcihidG4uZGF0YXNldC5sZXZlbCkgYXMgTGV2ZWxJZDtcbiAgICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZWxlY3RMZXZlbChpZCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWx2bC10dXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXBsYXlUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbHZsLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgIGlmICghZnJvbVRpdGxlKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTW9kYWxQYXVzZShmYWxzZSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBoaWRlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE1vZGUgPSAnbm9uZSc7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFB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
