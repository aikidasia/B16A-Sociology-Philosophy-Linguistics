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

  // ../tmp/pf-build-phaser-shim-2l7cAU/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-2l7cAU/phaser-global-shim.cjs"(exports, module) {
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

  // src/audioManager.ts
  var DeskAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    listeners = /* @__PURE__ */ new Set();
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "scholars_harmony_desk_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/harmony_bgm.mp3",
          click: "assets/audio/sfx_click.wav",
          scale: "assets/audio/sfx_scale.wav",
          heartbeat: "assets/audio/sfx_heartbeat.wav",
          lotus: "assets/audio/sfx_lotus.wav",
          tension: "assets/audio/sfx_tension.wav",
          popup: "assets/audio/sfx_popup.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      void this.manager.unlock().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
        }
      });
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      const next = this.manager.toggleMute();
      this.listeners.forEach((cb) => cb(next));
      return next;
    }
    onMuteChange(cb) {
      this.listeners.add(cb);
      return () => this.listeners.delete(cb);
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.5, jitter: 0.04, minGapMs: 50 });
    }
    playScaleTick(scaleValue) {
      const rate = 0.85 + scaleValue / 100 * 0.35;
      this.manager.playSfx("scale", { volume: 0.42, rate, minGapMs: 75 });
    }
    playHeartbeat(stress) {
      const vol = Math.min(0.65, 0.25 + (stress - 55) / 45 * 0.4);
      const rate = 0.95 + (stress - 55) / 45 * 0.25;
      this.manager.playSfx("heartbeat", { volume: Math.max(0.2, vol), rate, minGapMs: 420 });
    }
    playLotusBloom() {
      this.manager.playSfx("lotus", { volume: 0.8, minGapMs: 200 });
    }
    playTension() {
      this.manager.playSfx("tension", { volume: 0.55, minGapMs: 180 });
    }
    playPopup() {
      this.manager.playSfx("popup", { volume: 0.48, minGapMs: 120 });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/data.ts
  var TRADITIONS = {
    confucianism: {
      id: "confucianism",
      name: "Confucianism",
      subtitle: "Ren & Civic Harmony",
      emblemPath: "assets/sprites/emblem_confucian.png",
      emblemKey: "emblem_confucian",
      accentColor: "#5B8A7B",
      shortPrinciple: "Relational duty, reciprocity, respect, and lifelong learning."
    },
    daoism: {
      id: "daoism",
      name: "Daoism",
      subtitle: "Wu Wei & Effortless Flow",
      emblemPath: "assets/sprites/emblem_daoist.png",
      emblemKey: "emblem_daoist",
      accentColor: "#7FA99B",
      shortPrinciple: "Working with nature\u2019s grain instead of forcing outcomes."
    },
    buddhism: {
      id: "buddhism",
      name: "Buddhism",
      subtitle: "Mindfulness & Compassion",
      emblemPath: "assets/sprites/emblem_buddhist.png",
      emblemKey: "emblem_buddhist",
      accentColor: "#D99B52",
      shortPrinciple: "Awareness of impermanence, non-attachment, and empathy."
    }
  };
  var GLOSSARY_TERMS = {
    ren: {
      id: "ren",
      term: "Ren (Human-Heartedness)",
      pronunciation: 'pronounced "ruhn"',
      tradition: "confucianism",
      shortDef: "Caring actively for others through respect, kindness, and shared responsibility.",
      plainExplanation: "In Confucian philosophy, Ren means caring genuinely about the people around you\u2014family, classmates, and community\u2014and showing that care through fair, dependable actions.",
      everydayExample: "Checking in kindly when a teammate falls behind instead of blaming them or ignoring the problem."
    },
    reciprocity: {
      id: "reciprocity",
      term: "Reciprocity (Shu)",
      pronunciation: 'pronounced "shoo"',
      tradition: "confucianism",
      shortDef: "Treating others with the same fairness and respect you hope to receive.",
      plainExplanation: 'Reciprocity asks you to step into another person\u2019s shoes before acting: "Would I want to be spoken to or treated this way?" It builds trust in classrooms and clubs.',
      everydayExample: "Making sure every group member gets a clear role and a chance to be heard."
    },
    mindfulness: {
      id: "mindfulness",
      term: "Mindfulness (Sati)",
      pronunciation: 'pronounced "sah-tee"',
      tradition: "buddhism",
      shortDef: "Noticing your thoughts and feelings calmly right now without rushing to react.",
      plainExplanation: "Mindfulness is like pressing a gentle pause button in your mind. Instead of reacting automatically to peer pressure or stress, you notice what you feel and choose wisely.",
      everydayExample: "Taking one slow breath before replying to a tense group chat message."
    },
    wu_wei: {
      id: "wu_wei",
      term: "Wu Wei (Effortless Flow)",
      pronunciation: 'pronounced "woo-way"',
      tradition: "daoism",
      shortDef: "Working with the natural rhythm of a situation instead of straining against it.",
      plainExplanation: "Wu Wei does not mean doing nothing\u2014it means acting smoothly and wisely, like a woodcarver following the grain of the wood or a swimmer moving with the current rather than exhausting themselves fighting it.",
      everydayExample: "Taking a short walk and sleeping on time so your brain remembers what you studied, instead of cramming in panic at 2 a.m."
    },
    civic_harmony: {
      id: "civic_harmony",
      term: "Civic Harmony (He)",
      pronunciation: 'pronounced "huh"',
      tradition: "confucianism",
      shortDef: "Blending different voices and talents together fairly, like instruments in a song.",
      plainExplanation: "Harmony does not mean everyone agrees on everything. Like soup with balanced flavors or an orchestra with different instruments, Civic Harmony welcomes diverse strengths under fair rules.",
      everydayExample: "Rotating speaking turns in a school club so both experienced and new students can shine."
    },
    impermanence: {
      id: "impermanence",
      term: "Impermanence (Anicca)",
      pronunciation: 'pronounced "ah-nee-chah"',
      tradition: "buddhism",
      shortDef: "Understanding that feelings, seasons, and setbacks naturally change and pass.",
      plainExplanation: "In Buddhist wisdom, remembering impermanence softens fear and perfectionism. A stressful moment, a hard test, or uncertainty about the future is temporary\u2014not your whole story.",
      everydayExample: "Reminding yourself that nervous feelings before graduation will shift as you take one steady step at a time."
    },
    harmony_journal: {
      id: "harmony_journal",
      term: "Harmony Journal",
      pronunciation: "Real-World Reflection Tool",
      tradition: "general",
      shortDef: "A practical log that turns philosophical wisdom into everyday K\u201312 life habits.",
      plainExplanation: "As you help each student, your Harmony Journal records the real-world skill you practiced\u2014from teamwork agreements to mindful pauses\u2014so you can use them at school and home.",
      everydayExample: "Opening your Journal anytime to review your collected strategies and build your Real-Life Action Plan."
    }
  };
  var SCENARIOS = [
    {
      id: "maya_group_project",
      index: 0,
      studentName: "Maya",
      studentGrade: "7th Grade \xB7 Science Fair",
      studentPortraitKey: "student_maya",
      studentPortraitPath: "assets/sprites/student_maya.png",
      category: "School Teamwork",
      title: "The Unfinished Science Board",
      dilemmaText: "Maya\u2019s science fair project is due in three days, and her partner Jordan hasn\u2019t finished the experiment charts. Maya feels frustrated\u2014part of her wants to take over the whole board in silence, while another part wants to complain angrily to the teacher.",
      initialStress: 72,
      idealTradition: "confucianism",
      idealScaleRange: [54, 78],
      balanceHintLow: "Your heart is in the right place with Confucian Ren, but leaning too far toward Patience leaves the deadline unspoken. Try nudging the scale toward gentle, proactive Action.",
      balanceHintHigh: "Confucian Ren values shared duty, yet pushing all the way to forceful Action can feel controlling. Ease the fulcrum slightly toward balanced, respectful Action.",
      introTerms: ["ren", "reciprocity"],
      highlightTerms: ["ren", "reciprocity"],
      approaches: {
        confucianism: {
          tradition: "confucianism",
          actionTitle: "Invite Reciprocity & Shared Duty",
          actionSummary: "Check in respectfully with Jordan, ask what\u2019s blocking them, and split the remaining charts clearly.",
          feedbackIfChosen: "Beautiful! By leading with Ren and Reciprocity, Maya turns frustration into respectful teamwork."
        },
        daoism: {
          tradition: "daoism",
          actionTitle: "Step Back & Let It Flow",
          actionSummary: "Wait without saying anything and hope Jordan finishes the charts on their own.",
          feedbackIfChosen: "Wu Wei works best when we don\u2019t force nature, but here a real team commitment needs clear, caring communication first. Try a tradition focused on relational duty."
        },
        buddhism: {
          tradition: "buddhism",
          actionTitle: "Detach From the Grade",
          actionSummary: "Quietly let go of caring about the project result and accept whatever happens.",
          feedbackIfChosen: "Mindful calm helps Maya cool down, yet simply detaching leaves Jordan unsupported and the teamwork unresolved. Which tradition emphasizes relational duty and reciprocity?"
        }
      },
      resolutionTitle: "Harmony Through Shared Duty",
      resolutionReflection: "Maya calmly asked Jordan if the graph software was confusing. Together they split the data table and finished a day early\u2014practicing Confucian Ren (caring responsibility) with balanced Action.",
      realWorldToolName: "3-Step Shared Responsibility Check-In",
      realWorldToolSteps: [
        'Ask with curiosity ("What part feels stuck?") instead of blame.',
        "Agree on two small, clear tasks with a friendly check-in time.",
        "Share credit openly when the team succeeds."
      ]
    },
    {
      id: "leo_peer_pressure",
      index: 1,
      studentName: "Leo",
      studentGrade: "9th Grade \xB7 Group Chat",
      studentPortraitKey: "student_leo",
      studentPortraitPath: "assets/sprites/student_leo.png",
      category: "Peer Pressure",
      title: "The Viral Classmate Meme",
      dilemmaText: "In a noisy after-school group chat, several friends start teasing a quiet classmate with an embarrassing photo. They tag Leo and dare him to add a funny caption. Leo\u2019s heart races\u2014he doesn\u2019t want to be mean, yet he worries they\u2019ll tease him next if he doesn\u2019t join in.",
      initialStress: 80,
      idealTradition: "buddhism",
      idealScaleRange: [22, 46],
      balanceHintLow: "Buddhist Mindfulness is the right compass here, though staying at near-zero Patience can feel like freezing. Shift slightly closer to calm, steady Patience.",
      balanceHintHigh: "Buddhist Compassion fits Leo\u2019s dilemma, yet pushing too far into reactive Action can escalate an online argument. Ease the scale toward reflective Patience first.",
      introTerms: ["mindfulness"],
      highlightTerms: ["mindfulness"],
      approaches: {
        confucianism: {
          tradition: "confucianism",
          actionTitle: "Lecture the Whole Chat",
          actionSummary: "Send a long speech scolding everyone about school rules right away.",
          feedbackIfChosen: "Standing up for respect matters, but a heated lecture right now spikes tension in the chat. First, Leo needs a mindful pause and empathy for both himself and his classmate."
        },
        daoism: {
          tradition: "daoism",
          actionTitle: "Go Along With the Crowd",
          actionSummary: "Drift with the chat\u2019s momentum and post a quick joke so nobody notices.",
          feedbackIfChosen: "Going with a harmful crowd isn\u2019t true Wu Wei\u2014it causes harm and leaves Leo feeling uneasy. Which tradition centers on mindful pause and compassion?"
        },
        buddhism: {
          tradition: "buddhism",
          actionTitle: "Pause With Mindful Compassion",
          actionSummary: "Breathe through the pressure to fit in, refuse to pile on, and privately check on the classmate.",
          feedbackIfChosen: "Well balanced! Mindful Patience lets Leo notice the fear of judgment without obeying it, choosing genuine compassion."
        }
      },
      resolutionTitle: "Strength in the Mindful Pause",
      resolutionReflection: "Leo took a slow breath, recognized that the urge to impress the chat would pass, changed the subject calmly, and sent his classmate an encouraging message. Compassion lowered everyone\u2019s stress.",
      realWorldToolName: "The 10-Second Digital Pause",
      realWorldToolSteps: [
        "Notice body tension (racing heart, urge to reply fast) before typing.",
        'Ask: "Does this protect someone\u2019s dignity, or feed a pile-on?"',
        "Redirect the group or offer quiet, kind support directly."
      ]
    },
    {
      id: "priya_exam_anxiety",
      index: 2,
      studentName: "Priya",
      studentGrade: "11th Grade \xB7 Midterm Week",
      studentPortraitKey: "student_priya",
      studentPortraitPath: "assets/sprites/student_priya.png",
      category: "Personal Stress",
      title: "The 2 A.M. Study Spiral",
      dilemmaText: "Priya has a big chemistry midterm tomorrow. After missing two practice problems, she drank iced coffee and decided to force herself to re-read every chapter until dawn. Now the formulas blur together and her stress is climbing.",
      initialStress: 84,
      idealTradition: "daoism",
      idealScaleRange: [18, 44],
      balanceHintLow: "Daoist Wu Wei is exactly what Priya needs, though total inaction might leave her feeling unprepared. Nudge slightly toward gentle, restorative Patience.",
      balanceHintHigh: "Daoist Wu Wei invites Priya to stop fighting her exhaustion\u2014pushing the scale toward high Action repeats the forcing habit. Slide toward calm Patience.",
      introTerms: ["wu_wei"],
      highlightTerms: ["wu_wei"],
      approaches: {
        confucianism: {
          tradition: "confucianism",
          actionTitle: "Double Down on Discipline",
          actionSummary: "Force herself to stay awake and drill three more practice sheets out of strict duty.",
          feedbackIfChosen: "Lifelong learning is noble, but forcing an exhausted brain past midnight works against how memory actually consolidates. Which tradition teaches working with nature\u2019s grain?"
        },
        daoism: {
          tradition: "daoism",
          actionTitle: "Honor Natural Rhythm (Wu Wei)",
          actionSummary: "Review just the two tricky concepts for 15 calm minutes, drink water, and sleep so memory settles naturally.",
          feedbackIfChosen: "Serene wisdom! Working with her mind\u2019s natural sleep-and-memory rhythm is classic Wu Wei."
        },
        buddhism: {
          tradition: "buddhism",
          actionTitle: "Ignore the Exam Altogether",
          actionSummary: "Close the notebook in frustration and decide studying does not matter at all.",
          feedbackIfChosen: "Letting go of panic is helpful, yet Priya still benefits from a gentle, natural study rhythm rather than giving up. Try Daoist effortless flow."
        }
      },
      resolutionTitle: "Effortless Focus Over Burnout",
      resolutionReflection: "Instead of forcing through brain fog, Priya wrote down the two formulas cleanly, rested for eight hours, and walked into the exam clear-headed\u2014discovering that Daoist Wu Wei achieves more with less strain.",
      realWorldToolName: "Energy-Rhythm Study Plan",
      realWorldToolSteps: [
        "Study in 25-minute focused waves followed by a 5-minute stretch.",
        "Stop cramming when sentences blur\u2014sleep locks in memory.",
        "Target 2\u20133 key weak spots instead of re-reading everything."
      ]
    },
    {
      id: "sam_club_leadership",
      index: 3,
      studentName: "Sam",
      studentGrade: "10th Grade \xB7 Robotics Club",
      studentPortraitKey: "student_sam",
      studentPortraitPath: "assets/sprites/student_sam.png",
      category: "Leadership Fairness",
      title: "Who Speaks at the Showcase?",
      dilemmaText: "Sam is captain of the Robotics Club. Two close friends who built the robot arm insist only seniors should present at the school showcase, while a creative freshman who coded the sensors feels shut out. Tension is splitting the club.",
      initialStress: 76,
      idealTradition: "confucianism",
      idealScaleRange: [58, 82],
      balanceHintLow: "Confucian Civic Harmony is the right path, but staying too passive lets unfairness linger. Move the scale toward steady, principled Action.",
      balanceHintHigh: "Great instinct with Confucian leadership, though pushing to extreme Action could feel dictatorial. Settle into confident, collaborative Action.",
      introTerms: ["civic_harmony"],
      highlightTerms: ["civic_harmony", "reciprocity"],
      approaches: {
        confucianism: {
          tradition: "confucianism",
          actionTitle: "Lead With Fair Civic Harmony",
          actionSummary: "Model fair leadership by setting a shared presentation rotation where builders and coders each present their craft.",
          feedbackIfChosen: "Inspiring leadership! Civic Harmony blends every member\u2019s strengths under fair, transparent expectations."
        },
        daoism: {
          tradition: "daoism",
          actionTitle: "Let Them Sort It Out Alone",
          actionSummary: "Avoid making any club rule and let the loudest voices decide who presents.",
          feedbackIfChosen: "When a leader steps back completely during unfair exclusion, quieter students lose their voice. Which tradition emphasizes fair civic harmony and leadership by example?"
        },
        buddhism: {
          tradition: "buddhism",
          actionTitle: "Cancel the Showcase Speech",
          actionSummary: "Remove the presentation entirely so nobody feels attached to the spotlight.",
          feedbackIfChosen: "Non-attachment eases ego, yet the club worked hard to share their robot! Sam can guide the group toward fair, inclusive Civic Harmony."
        }
      },
      resolutionTitle: "Many Voices, One Harmony",
      resolutionReflection: "Sam thanked the seniors for their craftsmanship and paired them with the freshman coder so each presented a two-minute segment. True Confucian leadership earns trust through fairness, not favoritism.",
      realWorldToolName: "Fair Voice Rotation",
      realWorldToolSteps: [
        "Acknowledge experienced contributors while welcoming newcomers.",
        "Assign visible roles based on each person\u2019s real work, not popularity.",
        "Publish clear, fair guidelines before showcase day."
      ]
    },
    {
      id: "kai_future_uncertainty",
      index: 4,
      studentName: "Kai",
      studentGrade: "12th Grade \xB7 Graduation Season",
      studentPortraitKey: "student_kai",
      studentPortraitPath: "assets/sprites/student_kai.png",
      category: "Life Transitions",
      title: "Crossroads After Graduation",
      dilemmaText: 'Everyone in Kai\u2019s senior homeroom seems certain about their college or career path. Kai loves both art and environmental science and feels paralyzed\u2014worried that picking the "wrong" first step will ruin everything forever.',
      initialStress: 78,
      idealTradition: "buddhism",
      idealScaleRange: [38, 62],
      balanceHintLow: "Buddhist Impermanence brings real relief, yet leaning too far toward Patience keeps Kai stuck on the sidelines. Aim for the serene middle balance.",
      balanceHintHigh: "Buddhist mindfulness helps Kai breathe through comparison, yet rushing toward high Action feeds the panic to decide everything today. Find the centered middle balance.",
      introTerms: ["impermanence", "harmony_journal"],
      highlightTerms: ["impermanence", "mindfulness"],
      approaches: {
        confucianism: {
          tradition: "confucianism",
          actionTitle: "Copy the Safest Traditional Path",
          actionSummary: "Pick whatever prestigious major impresses others most, ignoring Kai\u2019s curiosity.",
          feedbackIfChosen: "Respecting mentors is valuable, yet choosing purely out of comparison misses Kai\u2019s deeper fear of change. Which tradition teaches Impermanence and calm detachment from comparison?"
        },
        daoism: {
          tradition: "daoism",
          actionTitle: "Skip All Applications This Year",
          actionSummary: "Make zero plans at all and wait for a completely random sign.",
          feedbackIfChosen: "Easing perfectionism helps, but Kai still wants a thoughtful next step\u2014held lightly, not abandoned. Look to Impermanence and balanced mindfulness."
        },
        buddhism: {
          tradition: "buddhism",
          actionTitle: "Embrace Impermanence & Balanced Steps",
          actionSummary: "Recognize that careers evolve over time, release comparison to peers, and apply to flexible programs blending art and science.",
          feedbackIfChosen: "Profound balance! Holding the future lightly while taking steady, centered steps transforms anxiety into curiosity."
        }
      },
      resolutionTitle: "Walking Forward With an Open Hand",
      resolutionReflection: "Kai realized that a first step after high school is a doorway, not a cage. By pairing Buddhist Impermanence with a centered balance of Patience and Action, Kai planned two exciting interdisciplinary visits.",
      realWorldToolName: "Open-Hand Next Step Plan",
      realWorldToolSteps: [
        'Separate curiosity ("What excites me?") from comparison ("What are peers doing?").',
        "Remember paths can grow and pivot\u2014focus on the next good step, not forever.",
        "Combine patience (reflection) with one concrete action each week."
      ]
    }
  ];
  var TUTORIAL_STEPS = [
    {
      title: "Welcome to the Harmony Desk",
      body: "You are a comparative-philosophy scholar. K\u201312 students visit your serene desk facing everyday dilemmas\u2014teamwork conflicts, peer pressure, exam stress, and leadership choices.",
      tip: "Read each student\u2019s story calmly. Underlined terms can be tapped anytime for plain-English explanations.",
      highlightTarget: "desk"
    },
    {
      title: "Adjust the Balance Scale Fulcrum",
      body: "Every dilemma calls for the right blend of Patience (reflective stillness on the left) and Action (proactive engagement on the right).",
      tip: "Drag the golden scale directly on the desk, use the slider, or press Left / Right keys to tune the balance.",
      highlightTarget: "scale"
    },
    {
      title: "Choose a Wisdom Tradition",
      body: "Select one of three complementary Eastern traditions\u2014Confucianism (Ren & Civic Harmony), Daoism (Wu Wei effortless flow), or Buddhism (Mindfulness & Compassion)\u2014then tap Apply Wisdom.",
      tip: 'Each tradition shines in different situations\u2014none is "better," they work together like tools in a scholar\u2019s kit.',
      highlightTarget: "cards"
    },
    {
      title: "Watch the Stress Heartbeat & Lotus",
      body: "The glowing Heartbeat Meter tracks the student\u2019s stress (0\u2013100%). Balanced wisdom lowers stress and blooms an ink-wash lotus beneath their feet, unlocking a real-world skill for your Harmony Journal.",
      tip: "If a choice raises stress, read the gentle hint, adjust your scale or tradition, and try again!",
      highlightTarget: "stress"
    }
  ];

  // src/HarmonyDeskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var HarmonyDeskScene = class extends import_phaser.default.Scene {
    callbacks = null;
    bgImage;
    ambientGraphics;
    auraGraphics;
    lotusSprite;
    lotusHaloSprite;
    portraitMaskGfx;
    studentSprite;
    emblemSprite;
    scaleGraphics;
    scaleHitZone;
    patienceLabel;
    actionLabel;
    studentNameText;
    petals = [];
    ripples = [];
    sparkles = [];
    // Visual state synced from game controller
    screenMode = "title";
    stress = 68;
    displayStress = 68;
    targetScaleValue = 50;
    currentScaleValue = 50;
    scaleVelocity = 0;
    selectedTradition = null;
    lotusActive = false;
    lotusProgress = 0;
    // Layout anchors
    deskCenterX = 640;
    studentY = 210;
    scaleCenterY = 390;
    deskScaleFactor = 1;
    // Animation timers
    elapsed = 0;
    beatPhase = 0;
    draggingScale = false;
    resizeHandler;
    constructor() {
      super({ key: "HarmonyDeskScene" });
    }
    setCallbacks(callbacks) {
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("harmony_desk_bg", "assets/backgrounds/harmony_desk_bg.png");
      this.load.image("lotus_bloom", "assets/sprites/lotus_bloom.png");
      for (const s of SCENARIOS) {
        this.load.image(s.studentPortraitKey, s.studentPortraitPath);
      }
      for (const key of Object.keys(TRADITIONS)) {
        const t = TRADITIONS[key];
        this.load.image(t.emblemKey, t.emblemPath);
      }
    }
    create() {
      this.elapsed = 0;
      this.beatPhase = 0;
      this.draggingScale = false;
      this.ripples = [];
      this.sparkles = [];
      this.bgImage = this.add.image(0, 0, "harmony_desk_bg").setOrigin(0.5);
      this.ambientGraphics = this.add.graphics();
      this.auraGraphics = this.add.graphics();
      this.lotusHaloSprite = this.add.image(0, 0, "lotus_bloom").setOrigin(0.5).setAlpha(0).setScale(0.2);
      this.lotusSprite = this.add.image(0, 0, "lotus_bloom").setOrigin(0.5).setAlpha(0).setScale(0.2);
      this.studentSprite = this.add.image(0, 0, SCENARIOS[0].studentPortraitKey).setOrigin(0.5);
      this.portraitMaskGfx = this.make.graphics({ x: 0, y: 0 }, false);
      this.studentSprite.setMask(this.portraitMaskGfx.createGeometryMask());
      this.studentNameText = this.add.text(0, 0, SCENARIOS[0].studentName, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#2C302E"
      }).setOrigin(0.5);
      this.emblemSprite = this.add.image(0, 0, TRADITIONS.confucianism.emblemKey).setOrigin(0.5).setAlpha(0).setScale(0.2);
      this.scaleGraphics = this.add.graphics();
      this.patienceLabel = this.add.text(0, 0, "PATIENCE", {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#48685D",
        letterSpacing: 1.5
      }).setOrigin(0.5);
      this.actionLabel = this.add.text(0, 0, "ACTION", {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#9A6525",
        letterSpacing: 1.5
      }).setOrigin(0.5);
      this.scaleHitZone = this.add.zone(0, 0, 320, 140).setInteractive({ useHandCursor: true });
      this.scaleHitZone.on("pointerdown", (pointer) => {
        if (this.screenMode !== "playing") return;
        this.draggingScale = true;
        this.updateScaleFromPointer(pointer.x);
      });
      this.input.on("pointermove", (pointer) => {
        if (this.draggingScale && pointer.isDown && this.screenMode === "playing") {
          this.updateScaleFromPointer(pointer.x);
        }
      });
      this.input.on("pointerup", () => {
        this.draggingScale = false;
      });
      this.initPetals(this.scale.width, this.scale.height);
      this.relayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.relayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.callbacks?.onSceneReady();
    }
    initPetals(width, height) {
      this.petals = [];
      const palette = [8366491, 11060920, 14261074, 13097423];
      for (let i = 0; i < 16; i++) {
        this.petals.push({
          x: Math.random() * Math.max(width, 400),
          y: Math.random() * Math.max(height, 400),
          vx: 8 + Math.random() * 14,
          vy: 5 + Math.random() * 10,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.9,
          size: 4 + Math.random() * 6,
          color: palette[i % palette.length],
          alpha: 0.16 + Math.random() * 0.2
        });
      }
    }
    relayout(width, height) {
      if (!this.bgImage) return;
      const w = Math.max(width, 320);
      const h = Math.max(height, 320);
      const bgScale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale * 1.02);
      const isPortrait = h > w * 1.05;
      const isCompactLandscape = !isPortrait && h < 500;
      if (this.screenMode === "title") {
        this.deskCenterX = w * 0.5;
        this.studentY = h * 0.31;
        this.scaleCenterY = h * 0.58;
        this.deskScaleFactor = import_phaser.default.Math.Clamp(Math.min(w, h) / 680, 0.58, 1.1);
      } else if (isPortrait) {
        this.deskCenterX = w * 0.5;
        this.studentY = Math.max(148, h * 0.19);
        this.scaleCenterY = Math.max(284, h * 0.345);
        this.deskScaleFactor = import_phaser.default.Math.Clamp(w / 530, 0.56, 0.74);
      } else if (isCompactLandscape) {
        this.deskCenterX = w * 0.25;
        this.studentY = h * 0.36;
        this.scaleCenterY = h * 0.72;
        this.deskScaleFactor = import_phaser.default.Math.Clamp(h / 520, 0.55, 0.78);
      } else {
        this.deskCenterX = w * 0.29;
        this.studentY = h * 0.34;
        this.scaleCenterY = h * 0.67;
        this.deskScaleFactor = import_phaser.default.Math.Clamp(Math.min(w * 0.52, h) / 660, 0.72, 1.12);
      }
      const avatarRadius = 56 * this.deskScaleFactor;
      this.studentSprite.setPosition(this.deskCenterX, this.studentY).setDisplaySize(avatarRadius * 2.02, avatarRadius * 2.02);
      this.portraitMaskGfx.clear();
      this.portraitMaskGfx.fillStyle(16777215, 1);
      this.portraitMaskGfx.fillCircle(this.deskCenterX, this.studentY, avatarRadius);
      this.studentNameText.setPosition(this.deskCenterX, this.studentY + avatarRadius + 20 * this.deskScaleFactor).setFontSize(`${Math.round(16 * Math.max(0.85, this.deskScaleFactor))}px`);
      this.lotusSprite.setPosition(this.deskCenterX, this.studentY + 8 * this.deskScaleFactor);
      this.lotusHaloSprite.setPosition(this.deskCenterX, this.studentY + 8 * this.deskScaleFactor);
      const beamHalf = 128 * this.deskScaleFactor;
      this.scaleHitZone.setPosition(this.deskCenterX, this.scaleCenterY).setSize(beamHalf * 2.4, 150 * this.deskScaleFactor);
      this.patienceLabel.setPosition(this.deskCenterX - beamHalf * 0.92, this.scaleCenterY + 76 * this.deskScaleFactor).setFontSize(`${Math.max(10, Math.round(12 * this.deskScaleFactor))}px`);
      this.actionLabel.setPosition(this.deskCenterX + beamHalf * 0.92, this.scaleCenterY + 76 * this.deskScaleFactor).setFontSize(`${Math.max(10, Math.round(12 * this.deskScaleFactor))}px`);
      this.emblemSprite.setPosition(this.deskCenterX, this.scaleCenterY - 46 * this.deskScaleFactor);
      const showDeskActors = this.screenMode === "playing";
      this.studentSprite.setVisible(showDeskActors);
      this.studentNameText.setVisible(showDeskActors);
      this.patienceLabel.setVisible(showDeskActors);
      this.actionLabel.setVisible(showDeskActors);
      this.emblemSprite.setVisible(showDeskActors && this.selectedTradition !== null);
    }
    updateScaleFromPointer(pointerX) {
      const beamHalf = 128 * this.deskScaleFactor;
      const raw = (pointerX - (this.deskCenterX - beamHalf)) / (beamHalf * 2) * 100;
      const clamped = Math.round(import_phaser.default.Math.Clamp(raw, 0, 100));
      if (clamped !== Math.round(this.targetScaleValue)) {
        this.targetScaleValue = clamped;
        this.callbacks?.onScaleDrag(clamped);
      }
    }
    syncState(params) {
      const prevScreen = this.screenMode;
      this.screenMode = params.screen;
      this.stress = params.stress;
      this.targetScaleValue = params.scaleValue;
      this.selectedTradition = params.selectedTradition;
      const scenario = SCENARIOS[import_phaser.default.Math.Clamp(params.scenarioIndex, 0, SCENARIOS.length - 1)];
      if (this.studentSprite && this.textures.exists(scenario.studentPortraitKey)) {
        this.studentSprite.setTexture(scenario.studentPortraitKey);
        this.studentNameText.setText(`${scenario.studentName}`);
      }
      if (this.emblemSprite) {
        if (params.selectedTradition) {
          const emblemKey = TRADITIONS[params.selectedTradition].emblemKey;
          if (this.textures.exists(emblemKey)) {
            this.emblemSprite.setTexture(emblemKey);
          }
          this.emblemSprite.setVisible(this.screenMode === "playing");
          this.emblemSprite.setAlpha(0.95);
        } else {
          this.emblemSprite.setVisible(false);
        }
      }
      if (params.lotusBlooming && !this.lotusActive) {
        this.triggerLotusBloom();
      } else if (!params.lotusBlooming) {
        this.lotusActive = false;
        this.lotusProgress = 0;
        if (this.lotusSprite) {
          this.lotusSprite.setAlpha(0).setScale(0.2);
          this.lotusHaloSprite.setAlpha(0).setScale(0.2);
        }
      }
      if (prevScreen !== this.screenMode) {
        this.relayout(this.scale.width, this.scale.height);
      }
    }
    triggerLotusBloom() {
      this.lotusActive = true;
      this.lotusProgress = 0;
      const baseR = 62 * this.deskScaleFactor;
      this.ripples.push(
        { radius: baseR * 0.7, maxRadius: baseR * 2.6, alpha: 0.75, color: 8366491 },
        { radius: baseR * 0.5, maxRadius: baseR * 2.1, alpha: 0.65, color: 14261074 }
      );
      for (let i = 0; i < 18; i++) {
        const ang = Math.PI * 2 * i / 18 + (Math.random() - 0.5) * 0.25;
        const spd = 28 + Math.random() * 44;
        this.sparkles.push({
          x: this.deskCenterX + Math.cos(ang) * baseR * 0.7,
          y: this.studentY + Math.sin(ang) * baseR * 0.7,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 16,
          life: 0,
          maxLife: 1.1 + Math.random() * 0.7,
          size: 2.5 + Math.random() * 3.5
        });
      }
    }
    triggerStressPulse() {
      const baseR = 58 * this.deskScaleFactor;
      this.ripples.push({
        radius: baseR * 0.9,
        maxRadius: baseR * 2,
        alpha: 0.7,
        color: 13198410
      });
    }
    stepSimulation(dtSeconds) {
      const dt = Math.min(dtSeconds, 0.05);
      this.elapsed += dt;
      this.displayStress += (this.stress - this.displayStress) * Math.min(1, dt * 6);
      const desiredScale = this.screenMode === "title" ? 50 + Math.sin(this.elapsed * 0.9) * 14 : this.targetScaleValue;
      const stiffness = 120;
      const damping = 14;
      const accel = (desiredScale - this.currentScaleValue) * stiffness - this.scaleVelocity * damping;
      this.scaleVelocity += accel * dt;
      this.currentScaleValue += this.scaleVelocity * dt;
      const bpm = 56 + this.displayStress / 100 * 62;
      const prevBeat = Math.floor(this.beatPhase);
      this.beatPhase += bpm / 60 * dt;
      const currBeat = Math.floor(this.beatPhase);
      if (currBeat > prevBeat && this.screenMode === "playing" && this.displayStress >= 72 && !this.lotusActive) {
        this.callbacks?.onHeartbeatPulse(this.displayStress);
      }
      if (this.lotusActive) {
        this.lotusProgress = Math.min(1, this.lotusProgress + dt * 1.15);
        const ease = 1 - Math.pow(1 - this.lotusProgress, 3);
        const targetScale = 0.48 * this.deskScaleFactor;
        this.lotusSprite.setAlpha(ease * 0.92).setScale(0.16 + ease * targetScale).setRotation(this.elapsed * 0.14);
        this.lotusHaloSprite.setAlpha(ease * 0.32 * (0.85 + 0.15 * Math.sin(this.elapsed * 2.2))).setScale(0.2 + ease * targetScale * 1.24).setRotation(-this.elapsed * 0.09);
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (const p of this.petals) {
        p.x += (p.vx + Math.sin(this.elapsed * 0.8 + p.rot) * 6) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.x > w + 24) p.x = -24;
        if (p.y > h + 24) {
          p.y = -24;
          p.x = Math.random() * w;
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 3.4);
        r.alpha -= dt * 0.65;
        if (r.alpha <= 0.02) {
          this.ripples.splice(i, 1);
        }
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.life += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.97;
        sp.vy *= 0.97;
        if (sp.life >= sp.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
      this.drawAmbient();
      this.drawStudentAura();
      this.drawBalanceScale();
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    drawAmbient() {
      const g = this.ambientGraphics;
      g.clear();
      for (const p of this.petals) {
        g.fillStyle(p.color, p.alpha);
        const rx = p.size * 1.4;
        const ry = p.size * 0.72;
        g.fillEllipse(p.x, p.y, rx, ry);
      }
      for (const r of this.ripples) {
        g.lineStyle(3 * this.deskScaleFactor, r.color, Math.max(0, r.alpha));
        g.strokeCircle(this.deskCenterX, this.studentY, r.radius);
      }
      for (const sp of this.sparkles) {
        const t = 1 - sp.life / sp.maxLife;
        g.fillStyle(14261074, t * 0.85);
        g.fillCircle(sp.x, sp.y, sp.size * t);
      }
    }
    drawStudentAura() {
      const g = this.auraGraphics;
      g.clear();
      if (this.screenMode !== "playing") return;
      const s = this.deskScaleFactor;
      const cx = this.deskCenterX;
      const cy = this.studentY;
      const baseR = 58 * s;
      const frac = this.beatPhase - Math.floor(this.beatPhase);
      const beat1 = Math.exp(-Math.pow((frac - 0.12) / 0.055, 2));
      const beat2 = 0.65 * Math.exp(-Math.pow((frac - 0.28) / 0.06, 2));
      const pulse = beat1 + beat2;
      const auraColor = this.displayStress < 38 ? 8366491 : this.displayStress < 68 ? 14261074 : 13198410;
      g.fillStyle(16117734, 0.88);
      g.fillCircle(cx, cy, baseR + 12 * s);
      const pulseAmp = (4 + this.displayStress / 100 * 11) * s;
      g.fillStyle(auraColor, 0.14 + pulse * 0.18);
      g.fillCircle(cx, cy, baseR + 10 * s + pulse * pulseAmp);
      g.lineStyle(3.2 * s, auraColor, 0.72 + pulse * 0.25);
      g.strokeCircle(cx, cy, baseR + 2 * s);
      g.lineStyle(1.4 * s, 2895918, 0.45);
      g.strokeCircle(cx, cy, baseR + 11 * s);
      const ecgY = cy + baseR + 40 * s;
      const ecgW = 136 * s;
      const ecgX0 = cx - ecgW * 0.5;
      g.lineStyle(2 * s, auraColor, 0.8);
      g.beginPath();
      const samples = 36;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = ecgX0 + u * ecgW;
        const phase = (u * 1.4 - this.beatPhase * 0.65) % 1;
        const pNorm = phase < 0 ? phase + 1 : phase;
        let amp = 0;
        if (pNorm > 0.42 && pNorm < 0.48) amp = -0.35;
        else if (pNorm >= 0.48 && pNorm < 0.53) amp = 1;
        else if (pNorm >= 0.53 && pNorm < 0.58) amp = -0.55;
        else if (pNorm >= 0.62 && pNorm < 0.7) amp = 0.28;
        const spikeScale = (5 + this.displayStress / 100 * 9) * s;
        const y = ecgY - amp * spikeScale;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
    drawBalanceScale() {
      const g = this.scaleGraphics;
      g.clear();
      const s = this.deskScaleFactor;
      const cx = this.deskCenterX;
      const cy = this.scaleCenterY;
      const beamHalf = 122 * s;
      g.fillStyle(16117734, this.screenMode === "title" ? 0.45 : 0.72);
      g.fillEllipse(cx, cy + 16 * s, beamHalf * 2.45, 138 * s);
      g.lineStyle(1.5 * s, 11060920, 0.55);
      g.strokeEllipse(cx, cy + 16 * s, beamHalf * 2.45, 138 * s);
      g.fillStyle(2895918, 0.88);
      g.fillRoundedRect(cx - 48 * s, cy + 44 * s, 96 * s, 11 * s, 5 * s);
      g.fillStyle(8366491, 0.9);
      g.fillRoundedRect(cx - 32 * s, cy + 37 * s, 64 * s, 8 * s, 4 * s);
      g.fillStyle(2895918, 0.9);
      g.fillRoundedRect(cx - 5 * s, cy - 22 * s, 10 * s, 62 * s, 4 * s);
      const arcR = 54 * s;
      g.lineStyle(3 * s, 11060920, 0.6);
      g.beginPath();
      g.arc(cx, cy - 16 * s, arcR, import_phaser.default.Math.DegToRad(210), import_phaser.default.Math.DegToRad(330), false);
      g.strokePath();
      const norm = (this.currentScaleValue - 50) / 50;
      const angleRad = norm * import_phaser.default.Math.DegToRad(17);
      const cosA = Math.cos(angleRad);
      const sinA = Math.sin(angleRad);
      const lx = cx - beamHalf * cosA;
      const ly = cy - 18 * s - beamHalf * sinA;
      const rx = cx + beamHalf * cosA;
      const ry = cy - 18 * s + beamHalf * sinA;
      g.lineStyle(6 * s, 2895918, 0.92);
      g.beginPath();
      g.moveTo(lx, ly);
      g.lineTo(rx, ry);
      g.strokePath();
      g.lineStyle(2 * s, 14261074, 0.85);
      g.beginPath();
      g.moveTo(lx + 10 * s * cosA, ly + 10 * s * sinA);
      g.lineTo(rx - 10 * s * cosA, ry - 10 * s * sinA);
      g.strokePath();
      g.fillStyle(14261074, 1);
      g.fillCircle(cx, cy - 18 * s, 9 * s);
      g.lineStyle(2 * s, 2895918, 0.9);
      g.strokeCircle(cx, cy - 18 * s, 9 * s);
      const needleAngle = -Math.PI / 2 + angleRad * 1.45;
      const nx = cx + Math.cos(needleAngle) * (arcR - 4 * s);
      const ny = cy - 16 * s + Math.sin(needleAngle) * (arcR - 4 * s);
      g.lineStyle(2.6 * s, 14261074, 0.95);
      g.beginPath();
      g.moveTo(cx, cy - 18 * s);
      g.lineTo(nx, ny);
      g.strokePath();
      g.fillStyle(14261074, 1);
      g.fillCircle(nx, ny, 4.5 * s);
      const chainLen = 44 * s;
      const panW = 54 * s;
      const drawPan = (px, py, fillHex, rimHex) => {
        const panY = py + chainLen;
        g.lineStyle(1.6 * s, 2895918, 0.65);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px - panW * 0.44, panY);
        g.moveTo(px, py);
        g.lineTo(px + panW * 0.44, panY);
        g.strokePath();
        g.fillStyle(fillHex, 0.92);
        g.fillEllipse(px, panY + 3 * s, panW, 14 * s);
        g.lineStyle(2 * s, rimHex, 0.95);
        g.strokeEllipse(px, panY + 3 * s, panW, 14 * s);
        g.fillStyle(2895918, 1);
        g.fillCircle(px, py, 3.8 * s);
      };
      drawPan(lx, ly, 11060920, 4745309);
      drawPan(rx, ry, 15252608, 10118437);
      if (this.emblemSprite && this.selectedTradition && this.screenMode === "playing") {
        const emSize = 36 * s;
        this.emblemSprite.setPosition(cx, cy - 42 * s + Math.sin(this.elapsed * 2.1) * 2.5 * s).setDisplaySize(emSize, emSize);
      }
    }
  };

  // src/ui.ts
  var HarmonyUI = class {
    root;
    actions;
    isCoarsePointer = false;
    // Cached DOM references
    titleOverlay;
    titleStartBtn;
    titleContinueBtn;
    titleMuteBtn;
    hudBar;
    hudProgress;
    hudScore;
    hudStressPill;
    hudStressText;
    hudStressStatus;
    hudHeartIcon;
    hudMuteBtn;
    deskPanel;
    scenarioCategory;
    scenarioTitle;
    scenarioMeta;
    scenarioBody;
    feedbackEl;
    scaleSlider;
    scaleReadout;
    scaleHintCopy;
    cardsContainer;
    cardButtons = /* @__PURE__ */ new Map();
    applyBtn;
    resolutionBox;
    resolutionTitle;
    resolutionText;
    resolutionToolName;
    resolutionToolList;
    nextScenarioBtn;
    tutorialModal;
    tutorialBadge;
    tutorialTitle;
    tutorialBody;
    tutorialTip;
    tutorialNextBtn;
    termModal;
    termBadge;
    termTitle;
    termPron;
    termPlain;
    termExample;
    drawerModal;
    drawerTitle;
    drawerBody;
    summaryOverlay;
    summaryScore;
    summaryJournalList;
    lastScenarioRendered = -1;
    constructor(root, actions) {
      this.root = root;
      this.actions = actions;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.buildDOM();
    }
    buildDOM() {
      this.root.innerHTML = `
      <!-- Title Overlay -->
      <div class="hd-title-overlay" id="hd-title-overlay">
        <div class="hd-title-card">
          <div class="hd-crest-row">
            <img src="assets/sprites/emblem_confucian.png" alt="Confucianism" class="hd-mini-emblem" />
            <img src="assets/sprites/lotus_bloom.png" alt="Harmony Lotus" class="hd-mini-emblem hd-mini-lotus" />
            <img src="assets/sprites/emblem_daoist.png" alt="Daoism" class="hd-mini-emblem" />
            <img src="assets/sprites/emblem_buddhist.png" alt="Buddhism" class="hd-mini-emblem" />
          </div>
          <p class="hd-kicker">Comparative Philosophy Studio</p>
          <h1 class="hd-title">Scholar\u2019s Harmony Desk</h1>
          <p class="hd-subtitle">
            Guide K\u201312 students through everyday school conflicts, peer pressure, and personal stress
            by balancing <strong>Action</strong> and <strong>Patience</strong> with timeless Eastern wisdom.
          </p>
          <div class="hd-title-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-start-btn">Begin Practice</button>
            <button type="button" class="hd-btn hd-btn-secondary hd-hidden" id="hd-continue-btn">Continue Journey</button>
            <button type="button" class="hd-btn hd-btn-ghost" id="hd-title-mute-btn">Sound: On</button>
          </div>
        </div>
      </div>

      <!-- Top HUD Bar -->
      <header class="hd-hud hd-hidden" id="hd-hud">
        <div class="hd-hud-left">
          <div class="hd-pill" id="hd-progress-pill">Scenario 1 / 5</div>
          <div class="hd-pill hd-pill-amber" id="hd-score-pill">Harmony: 0</div>
        </div>
        <div class="hd-hud-center">
          <div class="hd-stress-pill" id="hd-stress-pill" aria-live="polite">
            <span class="hd-heart-icon" id="hd-heart-icon" aria-hidden="true">\u2665</span>
            <span class="hd-stress-label">Stress</span>
            <strong id="hd-stress-val">72%</strong>
            <span class="hd-stress-status" id="hd-stress-status">Tense</span>
          </div>
        </div>
        <div class="hd-hud-right">
          <button type="button" class="hd-icon-btn" id="hd-glossary-btn" title="Philosophical Glossary">Terms</button>
          <button type="button" class="hd-icon-btn" id="hd-journal-btn" title="Harmony Journal">Journal</button>
          <button type="button" class="hd-icon-btn" id="hd-hud-mute-btn" title="Toggle Audio">Sound</button>
        </div>
      </header>

      <!-- Main Gameplay Desk Control Panel -->
      <section class="hd-panel hd-hidden" id="hd-desk-panel">
        <div class="hd-scenario-head">
          <span class="hd-tag" id="hd-scenario-cat">School Teamwork</span>
          <span class="hd-meta" id="hd-scenario-meta">Maya \xB7 7th Grade</span>
        </div>
        <h2 class="hd-scenario-title" id="hd-scenario-title">The Unfinished Science Board</h2>
        <p class="hd-scenario-body" id="hd-scenario-body"></p>

        <div class="hd-feedback hd-hidden" id="hd-feedback"></div>

        <!-- Active Decision Controls -->
        <div id="hd-decision-zone">
          <div class="hd-scale-box">
            <div class="hd-scale-header">
              <span class="hd-scale-end hd-end-patience">Patience</span>
              <span class="hd-scale-readout" id="hd-scale-readout">Balanced (50)</span>
              <span class="hd-scale-end hd-end-action">Action</span>
            </div>
            <div class="hd-scale-controls">
              <button type="button" class="hd-nudge-btn" id="hd-scale-minus" aria-label="More Patience">\u2212</button>
              <input type="range" min="0" max="100" value="50" id="hd-scale-slider" class="hd-slider" aria-label="Balance Scale between Patience and Action" />
              <button type="button" class="hd-nudge-btn" id="hd-scale-plus" aria-label="More Action">+</button>
            </div>
            <p class="hd-scale-hint" id="hd-scale-hint"></p>
          </div>

          <div class="hd-cards" id="hd-cards"></div>

          <div class="hd-apply-row">
            <button type="button" class="hd-btn hd-btn-primary hd-apply-btn" id="hd-apply-btn" disabled>
              Select a Tradition to Apply Wisdom
            </button>
          </div>
        </div>

        <!-- Resolution Reflection Box -->
        <div class="hd-resolution hd-hidden" id="hd-resolution-box">
          <div class="hd-res-header">
            <img src="assets/sprites/lotus_bloom.png" alt="Lotus Bloom" class="hd-res-lotus" />
            <div>
              <p class="hd-kicker">Harmony Restored</p>
              <h3 class="hd-res-title" id="hd-res-title"></h3>
            </div>
          </div>
          <p class="hd-res-text" id="hd-res-text"></p>
          <div class="hd-tool-card">
            <p class="hd-tool-label">Real-World Skill Added to Harmony Journal</p>
            <strong class="hd-tool-name" id="hd-res-tool-name"></strong>
            <ul class="hd-tool-list" id="hd-res-tool-list"></ul>
          </div>
          <button type="button" class="hd-btn hd-btn-primary hd-next-btn" id="hd-next-btn">Next Student \u2192</button>
        </div>
      </section>

      <!-- Interactive Tutorial Wizard -->
      <div class="hd-modal-backdrop hd-hidden" id="hd-tutorial-modal">
        <div class="hd-modal-card hd-tutorial-card">
          <div class="hd-modal-top">
            <span class="hd-tag" id="hd-tut-badge">Step 1 of 4</span>
            <button type="button" class="hd-link-btn" id="hd-tut-skip">Skip Tutorial</button>
          </div>
          <h3 class="hd-modal-title" id="hd-tut-title"></h3>
          <p class="hd-modal-body" id="hd-tut-body"></p>
          <div class="hd-tip-box" id="hd-tut-tip"></div>
          <div class="hd-modal-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-tut-next">Next Step \u2192</button>
          </div>
        </div>
      </div>

      <!-- Automatic Term Explanation Pop-up -->
      <div class="hd-modal-backdrop hd-hidden" id="hd-term-modal">
        <div class="hd-modal-card hd-term-card">
          <div class="hd-modal-top">
            <span class="hd-tag" id="hd-term-badge">New Concept</span>
            <span class="hd-pron" id="hd-term-pron"></span>
          </div>
          <h3 class="hd-modal-title" id="hd-term-title"></h3>
          <p class="hd-modal-body" id="hd-term-plain"></p>
          <div class="hd-example-box">
            <strong>Everyday K\u201312 Example:</strong>
            <span id="hd-term-example"></span>
          </div>
          <div class="hd-modal-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-term-ok">Got It \u2014 Continue</button>
          </div>
        </div>
      </div>

      <!-- Glossary / Journal Drawer Modal -->
      <div class="hd-modal-backdrop hd-hidden" id="hd-drawer-modal">
        <div class="hd-modal-card hd-drawer-card">
          <div class="hd-modal-top">
            <h3 class="hd-modal-title" id="hd-drawer-title">Glossary</h3>
            <button type="button" class="hd-icon-btn" id="hd-drawer-close" aria-label="Close">\u2715</button>
          </div>
          <div class="hd-drawer-scroll" id="hd-drawer-body"></div>
        </div>
      </div>

      <!-- End-of-Journey Harmony Journal & Real-Life Action Plan -->
      <div class="hd-title-overlay hd-hidden" id="hd-summary-overlay">
        <div class="hd-summary-card">
          <div class="hd-res-header">
            <img src="assets/sprites/lotus_bloom.png" alt="Lotus" class="hd-res-lotus" />
            <div>
              <p class="hd-kicker">Practice Complete</p>
              <h2 class="hd-title hd-summary-title">Your Harmony Journal & Real-Life Action Plan</h2>
            </div>
          </div>
          <p class="hd-summary-score" id="hd-summary-score"></p>
          <div class="hd-summary-scroll" id="hd-summary-list"></div>
          <div class="hd-title-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-replay-btn">Practice Again</button>
          </div>
        </div>
      </div>
    `;
      this.titleOverlay = this.q("#hd-title-overlay");
      this.titleStartBtn = this.q("#hd-start-btn");
      this.titleContinueBtn = this.q("#hd-continue-btn");
      this.titleMuteBtn = this.q("#hd-title-mute-btn");
      this.hudBar = this.q("#hd-hud");
      this.hudProgress = this.q("#hd-progress-pill");
      this.hudScore = this.q("#hd-score-pill");
      this.hudStressPill = this.q("#hd-stress-pill");
      this.hudStressText = this.q("#hd-stress-val");
      this.hudStressStatus = this.q("#hd-stress-status");
      this.hudHeartIcon = this.q("#hd-heart-icon");
      this.hudMuteBtn = this.q("#hd-hud-mute-btn");
      this.deskPanel = this.q("#hd-desk-panel");
      this.scenarioCategory = this.q("#hd-scenario-cat");
      this.scenarioTitle = this.q("#hd-scenario-title");
      this.scenarioMeta = this.q("#hd-scenario-meta");
      this.scenarioBody = this.q("#hd-scenario-body");
      this.feedbackEl = this.q("#hd-feedback");
      this.scaleSlider = this.q("#hd-scale-slider");
      this.scaleReadout = this.q("#hd-scale-readout");
      this.scaleHintCopy = this.q("#hd-scale-hint");
      this.cardsContainer = this.q("#hd-cards");
      this.applyBtn = this.q("#hd-apply-btn");
      this.resolutionBox = this.q("#hd-resolution-box");
      this.resolutionTitle = this.q("#hd-res-title");
      this.resolutionText = this.q("#hd-res-text");
      this.resolutionToolName = this.q("#hd-res-tool-name");
      this.resolutionToolList = this.q("#hd-res-tool-list");
      this.nextScenarioBtn = this.q("#hd-next-btn");
      this.tutorialModal = this.q("#hd-tutorial-modal");
      this.tutorialBadge = this.q("#hd-tut-badge");
      this.tutorialTitle = this.q("#hd-tut-title");
      this.tutorialBody = this.q("#hd-tut-body");
      this.tutorialTip = this.q("#hd-tut-tip");
      this.tutorialNextBtn = this.q("#hd-tut-next");
      this.termModal = this.q("#hd-term-modal");
      this.termBadge = this.q("#hd-term-badge");
      this.termTitle = this.q("#hd-term-title");
      this.termPron = this.q("#hd-term-pron");
      this.termPlain = this.q("#hd-term-plain");
      this.termExample = this.q("#hd-term-example");
      this.drawerModal = this.q("#hd-drawer-modal");
      this.drawerTitle = this.q("#hd-drawer-title");
      this.drawerBody = this.q("#hd-drawer-body");
      this.summaryOverlay = this.q("#hd-summary-overlay");
      this.summaryScore = this.q("#hd-summary-score");
      this.summaryJournalList = this.q("#hd-summary-list");
      this.scaleHintCopy.textContent = this.isCoarsePointer ? "Slide or tap \u2212 / + (or drag the desk scale) to balance Patience and Action." : "Drag the scale on the desk, move the slider, or press Left / Right keys.";
      this.titleStartBtn.addEventListener("click", () => this.actions.onStart(false));
      this.titleContinueBtn.addEventListener("click", () => this.actions.onStart(true));
      this.titleMuteBtn.addEventListener("click", () => this.actions.onToggleMute());
      this.hudMuteBtn.addEventListener("click", () => this.actions.onToggleMute());
      this.q("#hd-glossary-btn").addEventListener("click", () => this.actions.onOpenGlossary());
      this.q("#hd-journal-btn").addEventListener("click", () => this.actions.onOpenJournal());
      this.q("#hd-drawer-close").addEventListener("click", () => this.actions.onCloseModal());
      this.scaleSlider.addEventListener("input", () => {
        this.actions.onScaleChange(Number(this.scaleSlider.value));
      });
      this.q("#hd-scale-minus").addEventListener("click", () => {
        this.actions.onScaleChange(Math.max(0, Number(this.scaleSlider.value) - 8));
      });
      this.q("#hd-scale-plus").addEventListener("click", () => {
        this.actions.onScaleChange(Math.min(100, Number(this.scaleSlider.value) + 8));
      });
      this.applyBtn.addEventListener("click", () => this.actions.onApplyWisdom());
      this.nextScenarioBtn.addEventListener("click", () => this.actions.onNextScenario());
      this.q("#hd-replay-btn").addEventListener("click", () => this.actions.onRestart());
      this.tutorialNextBtn.addEventListener("click", () => this.actions.onTutorialNext());
      this.q("#hd-tut-skip").addEventListener("click", () => this.actions.onTutorialSkip());
      this.q("#hd-term-ok").addEventListener("click", () => this.actions.onDismissTermPopup());
      this.buildTraditionCards();
    }
    buildTraditionCards() {
      this.cardsContainer.innerHTML = "";
      this.cardButtons.clear();
      const order = ["confucianism", "daoism", "buddhism"];
      for (const id of order) {
        const meta = TRADITIONS[id];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hd-trad-card";
        btn.dataset.tradition = id;
        btn.innerHTML = `
        <img src="${meta.emblemPath}" alt="${meta.name}" class="hd-trad-emblem" />
        <div class="hd-trad-text">
          <div class="hd-trad-head">
            <strong class="hd-trad-name">${meta.name}</strong>
            <span class="hd-trad-sub">${meta.subtitle}</span>
          </div>
          <p class="hd-trad-action" data-role="action-title"></p>
          <p class="hd-trad-desc" data-role="action-desc"></p>
        </div>
      `;
        btn.addEventListener("click", () => this.actions.onSelectTradition(id));
        this.cardsContainer.appendChild(btn);
        this.cardButtons.set(id, btn);
      }
    }
    render(state) {
      const showTerm = state.screen === "playing" && !state.tutorialActive && state.activeTermPopup !== null;
      const showDrawer = state.screen === "playing" && state.openModal !== "none";
      const hasModalOpen = state.screen === "playing" && (state.tutorialActive || showTerm || showDrawer);
      this.toggle(this.titleOverlay, state.screen === "title");
      this.toggle(this.hudBar, state.screen === "playing" && !state.tutorialActive);
      this.toggle(this.deskPanel, state.screen === "playing" && !hasModalOpen);
      this.toggle(this.summaryOverlay, state.screen === "gameover");
      this.toggle(this.titleContinueBtn, state.hasSavedProgress);
      this.titleMuteBtn.textContent = state.muted ? "Sound: Off" : "Sound: On";
      this.hudMuteBtn.textContent = state.muted ? "Muted" : "Sound";
      if (state.screen === "playing") {
        const scenario = SCENARIOS[Math.min(state.scenarioIndex, SCENARIOS.length - 1)];
        this.hudProgress.textContent = `Scenario ${state.scenarioIndex + 1} / ${SCENARIOS.length}`;
        this.hudScore.textContent = `Harmony: ${state.score}`;
        const roundedStress = Math.round(state.stress);
        this.hudStressText.textContent = `${roundedStress}%`;
        const level = roundedStress < 38 ? "calm" : roundedStress < 68 ? "steady" : "tense";
        this.hudStressPill.dataset.level = level;
        this.hudStressStatus.textContent = level === "calm" ? "Serene" : level === "steady" ? "Steady" : "Tense";
        const beatDur = (1.15 - roundedStress / 100 * 0.62).toFixed(2);
        this.hudHeartIcon.style.animationDuration = `${beatDur}s`;
        if (this.lastScenarioRendered !== state.scenarioIndex) {
          this.lastScenarioRendered = state.scenarioIndex;
          this.renderScenarioContent(scenario);
        }
        this.scaleSlider.value = String(Math.round(state.scaleValue));
        const v = Math.round(state.scaleValue);
        const zoneLabel = v < 35 ? "Reflective Patience" : v > 65 ? "Proactive Action" : "Centered Balance";
        this.scaleReadout.textContent = `${zoneLabel} (${v})`;
        for (const [id, btn] of this.cardButtons.entries()) {
          btn.classList.toggle("is-selected", state.selectedTradition === id);
        }
        if (state.selectedTradition) {
          this.applyBtn.disabled = false;
          this.applyBtn.textContent = `Apply ${TRADITIONS[state.selectedTradition].name}`;
        } else {
          this.applyBtn.disabled = true;
          this.applyBtn.textContent = "Choose a Tradition Above";
        }
        if (state.feedbackBanner) {
          this.feedbackEl.classList.remove("hd-hidden", "is-hint", "is-success");
          this.feedbackEl.classList.add(
            state.feedbackBanner.kind === "success" ? "is-success" : "is-hint"
          );
          this.feedbackEl.textContent = state.feedbackBanner.text;
        } else {
          this.feedbackEl.classList.add("hd-hidden");
        }
        this.toggle(this.q("#hd-decision-zone"), !state.resolvedCurrent);
        this.toggle(this.resolutionBox, state.resolvedCurrent);
        if (state.resolvedCurrent) {
          this.resolutionTitle.textContent = scenario.resolutionTitle;
          this.resolutionText.textContent = scenario.resolutionReflection;
          this.resolutionToolName.textContent = scenario.realWorldToolName;
          this.resolutionToolList.innerHTML = scenario.realWorldToolSteps.map((step) => `<li>${step}</li>`).join("");
          this.nextScenarioBtn.textContent = state.scenarioIndex >= SCENARIOS.length - 1 ? "View Harmony Journal \u2192" : "Next Student \u2192";
        }
      }
      this.toggle(this.tutorialModal, state.screen === "playing" && state.tutorialActive);
      if (state.tutorialActive) {
        const step = TUTORIAL_STEPS[Math.min(state.tutorialStep, TUTORIAL_STEPS.length - 1)];
        this.tutorialBadge.textContent = `Guide \xB7 Step ${state.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
        this.tutorialTitle.textContent = step.title;
        this.tutorialBody.textContent = step.body;
        this.tutorialTip.textContent = `Tip: ${step.tip}`;
        this.tutorialNextBtn.textContent = state.tutorialStep >= TUTORIAL_STEPS.length - 1 ? "Start Helping Students" : "Next Step \u2192";
      }
      this.toggle(this.termModal, showTerm);
      if (showTerm && state.activeTermPopup) {
        const t = state.activeTermPopup;
        this.termBadge.textContent = t.tradition === "general" ? "New Scholar Tool" : `${TRADITIONS[t.tradition].name} Concept`;
        this.termTitle.textContent = t.term;
        this.termPron.textContent = t.pronunciation;
        this.termPlain.textContent = t.plainExplanation;
        this.termExample.textContent = t.everydayExample;
      }
      this.toggle(this.drawerModal, showDrawer);
      if (showDrawer) {
        this.renderDrawer(state.openModal, state.unlockedTerms, state.journal);
      }
      if (state.screen === "gameover") {
        this.renderSummary(state.score, state.journal);
      }
    }
    renderScenarioContent(scenario) {
      this.scenarioCategory.textContent = scenario.category;
      this.scenarioMeta.textContent = `${scenario.studentName} \xB7 ${scenario.studentGrade}`;
      this.scenarioTitle.textContent = scenario.title;
      this.scenarioBody.innerHTML = "";
      const textSpan = document.createElement("span");
      textSpan.textContent = scenario.dilemmaText;
      this.scenarioBody.appendChild(textSpan);
      if (scenario.highlightTerms.length > 0) {
        const chipRow = document.createElement("div");
        chipRow.className = "hd-term-chips";
        for (const tid of scenario.highlightTerms) {
          const term = GLOSSARY_TERMS[tid];
          if (!term) continue;
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "hd-term-chip";
          chip.textContent = `? ${term.term}`;
          chip.addEventListener("click", () => this.actions.onOpenTerm(tid));
          chipRow.appendChild(chip);
        }
        this.scenarioBody.appendChild(chipRow);
      }
      for (const [id, btn] of this.cardButtons.entries()) {
        const app = scenario.approaches[id];
        const titleEl = btn.querySelector('[data-role="action-title"]');
        const descEl = btn.querySelector('[data-role="action-desc"]');
        if (titleEl) titleEl.textContent = app.actionTitle;
        if (descEl) descEl.textContent = app.actionSummary;
      }
    }
    renderDrawer(mode, unlockedTerms, journal) {
      if (mode === "glossary") {
        this.drawerTitle.textContent = "Philosophical Terms (Plain-English Guide)";
        const ids = unlockedTerms.length > 0 ? unlockedTerms : Object.keys(GLOSSARY_TERMS);
        this.drawerBody.innerHTML = ids.map((id) => GLOSSARY_TERMS[id]).filter(Boolean).map(
          (t) => `
          <article class="hd-drawer-item">
            <div class="hd-drawer-item-head">
              <strong>${t.term}</strong>
              <span class="hd-pron">${t.pronunciation}</span>
            </div>
            <p>${t.plainExplanation}</p>
            <p class="hd-drawer-ex"><em>In everyday life:</em> ${t.everydayExample}</p>
          </article>
        `
        ).join("");
      } else if (mode === "journal") {
        this.drawerTitle.textContent = "Harmony Journal & Real-Life Skills";
        if (journal.length === 0) {
          this.drawerBody.innerHTML = '<p class="hd-empty-note">Resolve your first student dilemma to record your first real-world harmony skill here.</p>';
        } else {
          this.drawerBody.innerHTML = journal.map(
            (entry) => `
            <article class="hd-drawer-item">
              <div class="hd-drawer-item-head">
                <strong>${entry.realWorldToolName}</strong>
                <span class="hd-tag">${TRADITIONS[entry.tradition].name}</span>
              </div>
              <p class="hd-drawer-sub">${entry.studentName} \u2014 ${entry.scenarioTitle}</p>
              <ul class="hd-tool-list">
                ${entry.realWorldToolSteps.map((s) => `<li>${s}</li>`).join("")}
              </ul>
            </article>
          `
          ).join("");
        }
      }
    }
    renderSummary(score, journal) {
      this.summaryScore.textContent = `Total Harmony Score: ${score} \xB7 ${journal.length} Real-World Life Skills Collected`;
      this.summaryJournalList.innerHTML = journal.map(
        (entry, i) => `
        <article class="hd-drawer-item">
          <div class="hd-drawer-item-head">
            <strong>${i + 1}. ${entry.realWorldToolName}</strong>
            <span class="hd-tag">${TRADITIONS[entry.tradition].name}</span>
          </div>
          <p class="hd-drawer-sub">${entry.studentName} \xB7 Final Stress ${Math.round(entry.finalStress)}%</p>
          <p>${entry.reflection}</p>
          <ul class="hd-tool-list">
            ${entry.realWorldToolSteps.map((s) => `<li>${s}</li>`).join("")}
          </ul>
        </article>
      `
      ).join("");
    }
    toggle(el, visible) {
      el.classList.toggle("hd-hidden", !visible);
    }
    q(selector) {
      const el = this.root.querySelector(selector);
      if (!el) throw new Error(`Missing UI element: ${selector}`);
      return el;
    }
  };

  // src/main.ts
  var SAVE_KEY = "harmony_desk_save_v1";
  var HIGH_SCORE_KEY = "harmony_desk_high_score";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    tutorialCompleted: false,
    currentScenarioIndex: 0,
    harmonyScore: 0,
    unlockedTerms: [],
    journal: []
  };
  var HarmonyDeskController = class {
    audio = new DeskAudio();
    scene = new HarmonyDeskScene();
    ui;
    phaserGame;
    screen = "title";
    scenarioIndex = 0;
    score = 0;
    highScore = 0;
    stress = SCENARIOS[0].initialStress;
    scaleValue = 50;
    selectedTradition = null;
    tutorialActive = false;
    tutorialStep = 0;
    tutorialCompleted = false;
    resolvedCurrent = false;
    lotusBlooming = false;
    feedbackBanner = null;
    unlockedTerms = /* @__PURE__ */ new Set();
    pendingTermQueue = [];
    activeTermPopup = null;
    journal = [];
    openModal = "none";
    hasSavedProgress = false;
    sceneReady = false;
    paused = false;
    gamepadCooldown = 0;
    async init() {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 600))
        ]);
      } catch {
      }
      const uiRoot = document.getElementById("ui-root");
      if (!uiRoot) throw new Error("Missing #ui-root");
      this.ui = new HarmonyUI(uiRoot, {
        onStart: (resume) => this.startGame(resume),
        onSelectTradition: (t) => this.selectTradition(t),
        onScaleChange: (v) => this.setScale(v, true),
        onApplyWisdom: () => this.applyWisdom(),
        onNextScenario: () => this.nextScenario(),
        onRestart: () => this.restartJourney(),
        onToggleMute: () => {
          this.audio.unlockAndStartBgm();
          this.audio.toggleMute();
          this.renderUI();
        },
        onTutorialNext: () => this.advanceTutorial(),
        onTutorialSkip: () => this.skipTutorial(),
        onDismissTermPopup: () => this.dismissTermPopup(),
        onOpenTerm: (termId) => this.openTermDirectly(termId),
        onOpenGlossary: () => {
          this.audio.playClick();
          this.openModal = "glossary";
          this.renderUI();
        },
        onOpenJournal: () => {
          this.audio.playClick();
          this.openModal = "journal";
          this.renderUI();
        },
        onCloseModal: () => {
          this.audio.playClick();
          this.openModal = "none";
          this.renderUI();
        }
      });
      this.scene.setCallbacks({
        onScaleDrag: (val) => this.setScale(val, true),
        onHeartbeatPulse: (s) => this.audio.playHeartbeat(s),
        onSceneReady: () => {
          this.sceneReady = true;
          this.syncScene();
        }
      });
      await this.hydrateSave();
      void this.audio.preload();
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#F5EFE6",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      const canvas = this.phaserGame.canvas;
      if (canvas) {
        canvas.style.touchAction = "none";
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
      this.bindKeyboardAndGamepad();
      this.registerPlatformAutoSave();
      this.exposeWindowHandle();
      this.renderUI();
    }
    async hydrateSave() {
      try {
        const saved = await loadState(SAVE_KEY, DEFAULT_SAVE);
        const hi = await loadState(HIGH_SCORE_KEY, 0);
        this.highScore = Number.isFinite(hi) ? hi : 0;
        if (saved && typeof saved === "object") {
          this.tutorialCompleted = Boolean(saved.tutorialCompleted);
          const idx = Number.isFinite(saved.currentScenarioIndex) ? Math.max(0, Math.min(saved.currentScenarioIndex, SCENARIOS.length - 1)) : 0;
          const sc = Number.isFinite(saved.harmonyScore) ? saved.harmonyScore : 0;
          const terms = Array.isArray(saved.unlockedTerms) ? saved.unlockedTerms : [];
          const jrn = Array.isArray(saved.journal) ? saved.journal : [];
          if (jrn.length > 0 && idx < SCENARIOS.length) {
            this.hasSavedProgress = true;
            this.scenarioIndex = idx;
            this.score = sc;
            this.unlockedTerms = new Set(terms);
            this.journal = jrn;
          }
        }
      } catch {
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        tutorialCompleted: this.tutorialCompleted,
        currentScenarioIndex: this.scenarioIndex,
        harmonyScore: this.score,
        unlockedTerms: Array.from(this.unlockedTerms),
        journal: this.journal
      };
    }
    persistCheckpoint() {
      this.highScore = Math.max(this.highScore, this.score);
      void saveState(SAVE_KEY, this.buildSaveSnapshot());
      void saveState(HIGH_SCORE_KEY, this.highScore);
    }
    registerPlatformAutoSave() {
      registerAutoSave(() => this.buildSaveSnapshot(), {
        intervalMs: 12e3,
        key: SAVE_KEY
      });
    }
    bindKeyboardAndGamepad() {
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing" || this.tutorialActive || this.activeTermPopup) return;
        if (this.openModal !== "none") {
          if (e.key === "Escape") {
            this.openModal = "none";
            this.renderUI();
          }
          return;
        }
        if (this.resolvedCurrent) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.nextScenario();
          }
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          this.setScale(this.scaleValue - 5, true);
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          this.setScale(this.scaleValue + 5, true);
        } else if (e.key === "1") {
          this.selectTradition("confucianism");
        } else if (e.key === "2") {
          this.selectTradition("daoism");
        } else if (e.key === "3") {
          this.selectTradition("buddhism");
        } else if (e.key === "Enter") {
          if (this.selectedTradition) this.applyWisdom();
        }
      });
      const pollGamepad = () => {
        if (!this.paused && this.screen === "playing" && !this.resolvedCurrent && !this.tutorialActive) {
          const pads = navigator.getGamepads?.();
          const pad = pads?.[0];
          if (pad) {
            const axisX = pad.axes[0] ?? 0;
            if (Math.abs(axisX) > 0.25 && this.gamepadCooldown <= 0) {
              this.setScale(this.scaleValue + Math.sign(axisX) * 4, true);
              this.gamepadCooldown = 6;
            }
            if (pad.buttons[0]?.pressed && this.gamepadCooldown <= 0 && this.selectedTradition) {
              this.applyWisdom();
              this.gamepadCooldown = 18;
            }
          }
          if (this.gamepadCooldown > 0) this.gamepadCooldown--;
        }
        requestAnimationFrame(pollGamepad);
      };
      requestAnimationFrame(pollGamepad);
    }
    startGame(resume = false) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      if (!resume) {
        this.scenarioIndex = 0;
        this.score = 0;
        this.journal = [];
        this.hasSavedProgress = false;
        void deleteState(SAVE_KEY);
      }
      this.screen = "playing";
      this.openModal = "none";
      this.loadScenario(this.scenarioIndex, true);
      if (!this.tutorialCompleted && !resume) {
        this.tutorialActive = true;
        this.tutorialStep = 0;
      } else {
        this.tutorialActive = false;
        this.flushNextTermPopup();
      }
      this.syncScene();
      this.renderUI();
    }
    loadScenario(index, queueTerms) {
      const scenario = SCENARIOS[Math.max(0, Math.min(index, SCENARIOS.length - 1))];
      this.scenarioIndex = scenario.index;
      this.stress = scenario.initialStress;
      this.scaleValue = 50;
      this.selectedTradition = null;
      this.resolvedCurrent = false;
      this.lotusBlooming = false;
      this.feedbackBanner = null;
      if (queueTerms) {
        for (const tid of scenario.introTerms) {
          if (!this.unlockedTerms.has(tid) && GLOSSARY_TERMS[tid]) {
            this.unlockedTerms.add(tid);
            if (!this.pendingTermQueue.includes(tid)) {
              this.pendingTermQueue.push(tid);
            }
          }
        }
      }
    }
    flushNextTermPopup() {
      if (this.tutorialActive) return;
      if (this.pendingTermQueue.length > 0) {
        const nextId = this.pendingTermQueue.shift();
        this.activeTermPopup = GLOSSARY_TERMS[nextId] ?? null;
        if (this.activeTermPopup) {
          this.audio.playPopup();
        }
      } else {
        this.activeTermPopup = null;
      }
    }
    advanceTutorial() {
      this.audio.playClick();
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep++;
      } else {
        this.tutorialActive = false;
        this.tutorialCompleted = true;
        this.persistCheckpoint();
        this.flushNextTermPopup();
      }
      this.renderUI();
    }
    skipTutorial() {
      this.audio.playClick();
      this.tutorialActive = false;
      this.tutorialCompleted = true;
      this.persistCheckpoint();
      this.flushNextTermPopup();
      this.renderUI();
    }
    dismissTermPopup() {
      this.audio.playClick();
      this.activeTermPopup = null;
      this.flushNextTermPopup();
      this.renderUI();
    }
    openTermDirectly(termId) {
      const t = GLOSSARY_TERMS[termId];
      if (!t) return;
      this.audio.playPopup();
      this.unlockedTerms.add(termId);
      this.activeTermPopup = t;
      this.renderUI();
    }
    setScale(value, playSound = false) {
      const clamped = Math.max(0, Math.min(100, Math.round(value)));
      if (clamped === this.scaleValue) return;
      this.scaleValue = clamped;
      if (playSound) {
        this.audio.playScaleTick(clamped);
      }
      this.syncScene();
      this.renderUI();
    }
    selectTradition(tradition) {
      if (this.resolvedCurrent) return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.selectedTradition = tradition;
      this.syncScene();
      this.renderUI();
    }
    applyWisdom() {
      if (this.screen !== "playing" || this.resolvedCurrent || !this.selectedTradition) return;
      this.audio.unlockAndStartBgm();
      const scenario = SCENARIOS[this.scenarioIndex];
      const [minScale, maxScale] = scenario.idealScaleRange;
      const isRightTradition = this.selectedTradition === scenario.idealTradition;
      const isInScaleZone = this.scaleValue >= minScale && this.scaleValue <= maxScale;
      if (isRightTradition && isInScaleZone) {
        const center = (minScale + maxScale) * 0.5;
        const dist = Math.abs(this.scaleValue - center);
        const precisionBonus = Math.round(Math.max(0, 40 - dist * 2));
        const calmBonus = Math.round(Math.max(20, 100 - this.stress));
        const gained = 100 + precisionBonus + calmBonus;
        this.score += gained;
        this.stress = Math.max(12, Math.round(14 + dist * 0.6));
        this.resolvedCurrent = true;
        this.lotusBlooming = true;
        this.feedbackBanner = {
          kind: "success",
          text: `${scenario.approaches[this.selectedTradition].feedbackIfChosen} (+${gained} Harmony)`
        };
        const existingIdx = this.journal.findIndex((j) => j.scenarioId === scenario.id);
        const entry = {
          scenarioId: scenario.id,
          scenarioTitle: scenario.title,
          studentName: scenario.studentName,
          tradition: this.selectedTradition,
          scaleValue: this.scaleValue,
          finalStress: this.stress,
          realWorldToolName: scenario.realWorldToolName,
          realWorldToolSteps: scenario.realWorldToolSteps,
          reflection: scenario.resolutionReflection
        };
        if (existingIdx >= 0) this.journal[existingIdx] = entry;
        else this.journal.push(entry);
        this.audio.playLotusBloom();
        if (navigator.vibrate) navigator.vibrate(15);
        this.persistCheckpoint();
      } else if (isRightTradition && !isInScaleZone) {
        this.stress = Math.min(96, this.stress + 8);
        this.feedbackBanner = {
          kind: "hint",
          text: this.scaleValue < minScale ? scenario.balanceHintLow : scenario.balanceHintHigh
        };
        this.audio.playTension();
        this.scene.triggerStressPulse();
      } else {
        this.stress = Math.min(98, this.stress + 12);
        this.feedbackBanner = {
          kind: "hint",
          text: scenario.approaches[this.selectedTradition].feedbackIfChosen
        };
        this.audio.playTension();
        this.scene.triggerStressPulse();
      }
      this.syncScene();
      this.renderUI();
    }
    nextScenario() {
      if (!this.resolvedCurrent) return;
      this.audio.playClick();
      if (this.scenarioIndex >= SCENARIOS.length - 1) {
        this.screen = "gameover";
        this.hasSavedProgress = false;
        void deleteState(SAVE_KEY);
        this.highScore = Math.max(this.highScore, this.score);
        void saveState(HIGH_SCORE_KEY, this.highScore);
        this.syncScene();
        this.renderUI();
        return;
      }
      this.loadScenario(this.scenarioIndex + 1, true);
      this.persistCheckpoint();
      this.flushNextTermPopup();
      this.syncScene();
      this.renderUI();
    }
    restartJourney() {
      this.startGame(false);
    }
    syncScene() {
      if (!this.sceneReady) return;
      this.scene.syncState({
        screen: this.screen,
        scenarioIndex: this.scenarioIndex,
        stress: this.stress,
        scaleValue: this.scaleValue,
        selectedTradition: this.selectedTradition,
        lotusBlooming: this.lotusBlooming
      });
    }
    renderUI() {
      this.ui.render({
        screen: this.screen,
        hasSavedProgress: this.hasSavedProgress,
        scenarioIndex: this.scenarioIndex,
        score: this.score,
        stress: this.stress,
        scaleValue: this.scaleValue,
        selectedTradition: this.selectedTradition,
        muted: this.audio.isMuted(),
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        activeTermPopup: this.activeTermPopup,
        feedbackBanner: this.feedbackBanner,
        resolvedCurrent: this.resolvedCurrent,
        unlockedTerms: Array.from(this.unlockedTerms),
        journal: this.journal,
        openModal: this.openModal
      });
    }
    buildRuntimeState() {
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.round(100 - this.stress)),
        scenarioIndex: this.scenarioIndex,
        totalScenarios: SCENARIOS.length,
        stress: this.stress,
        scaleValue: this.scaleValue,
        selectedTradition: this.selectedTradition,
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        resolvedCurrent: this.resolvedCurrent,
        lotusBlooming: this.lotusBlooming,
        player: {
          x: this.scaleValue,
          y: this.stress,
          scaleValue: this.scaleValue,
          selectedTradition: this.selectedTradition
        }
      };
    }
    exposeWindowHandle() {
      const controller = this;
      window.game = {
        get state() {
          return controller.buildRuntimeState();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            if (controller.sceneReady) {
              controller.scene.stepSimulation(dt);
            }
          }
        },
        pause() {
          controller.paused = true;
          controller.phaserGame.scene.pause("HarmonyDeskScene");
        },
        resume() {
          controller.paused = false;
          controller.phaserGame.scene.resume("HarmonyDeskScene");
        },
        startGame() {
          controller.startGame(false);
        },
        setScale(val) {
          controller.setScale(val, false);
        },
        selectTradition(t) {
          controller.selectTradition(t);
        },
        applyWisdom() {
          controller.applyWisdom();
        },
        nextScenario() {
          controller.nextScenario();
        },
        skipTutorial() {
          controller.skipTutorial();
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    const app = new HarmonyDeskController();
    void app.init();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTJsN2NBVS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9IYXJtb255RGVza1NjZW5lLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBkZWxldGVTdGF0ZSxcbiAgbG9hZFN0YXRlLFxuICByZWdpc3RlckF1dG9TYXZlLFxuICBzYXZlU3RhdGUsXG59IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRGVza0F1ZGlvIH0gZnJvbSAnLi9hdWRpb01hbmFnZXInO1xuaW1wb3J0IHsgR0xPU1NBUllfVEVSTVMsIFNDRU5BUklPUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgSGFybW9ueURlc2tTY2VuZSB9IGZyb20gJy4vSGFybW9ueURlc2tTY2VuZSc7XG5pbXBvcnQge1xuICBHYW1lUnVudGltZVN0YXRlLFxuICBHbG9zc2FyeVRlcm0sXG4gIEpvdXJuYWxFbnRyeSxcbiAgU2F2ZURhdGEsXG4gIFNjcmVlblN0YXRlLFxuICBUcmFkaXRpb25JZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIYXJtb255VUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgU0FWRV9LRVkgPSAnaGFybW9ueV9kZXNrX3NhdmVfdjEnO1xuY29uc3QgSElHSF9TQ09SRV9LRVkgPSAnaGFybW9ueV9kZXNrX2hpZ2hfc2NvcmUnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gIGN1cnJlbnRTY2VuYXJpb0luZGV4OiAwLFxuICBoYXJtb255U2NvcmU6IDAsXG4gIHVubG9ja2VkVGVybXM6IFtdLFxuICBqb3VybmFsOiBbXSxcbn07XG5cbmNsYXNzIEhhcm1vbnlEZXNrQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgRGVza0F1ZGlvKCk7XG4gIHByaXZhdGUgc2NlbmUgPSBuZXcgSGFybW9ueURlc2tTY2VuZSgpO1xuICBwcml2YXRlIHVpITogSGFybW9ueVVJO1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHNjZW5hcmlvSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoU2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVzcyA9IFNDRU5BUklPU1swXS5pbml0aWFsU3RyZXNzO1xuICBwcml2YXRlIHNjYWxlVmFsdWUgPSA1MDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRyYWRpdGlvbjogVHJhZGl0aW9uSWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxDb21wbGV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByZXNvbHZlZEN1cnJlbnQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb3R1c0Jsb29taW5nID0gZmFsc2U7XG4gIHByaXZhdGUgZmVlZGJhY2tCYW5uZXI6IHsga2luZDogJ2hpbnQnIHwgJ3N1Y2Nlc3MnOyB0ZXh0OiBzdHJpbmcgfSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgdW5sb2NrZWRUZXJtcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHBlbmRpbmdUZXJtUXVldWU6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgYWN0aXZlVGVybVBvcHVwOiBHbG9zc2FyeVRlcm0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBqb3VybmFsOiBKb3VybmFsRW50cnlbXSA9IFtdO1xuICBwcml2YXRlIG9wZW5Nb2RhbDogJ25vbmUnIHwgJ2dsb3NzYXJ5JyB8ICdqb3VybmFsJyA9ICdub25lJztcbiAgcHJpdmF0ZSBoYXNTYXZlZFByb2dyZXNzID0gZmFsc2U7XG4gIHByaXZhdGUgc2NlbmVSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG5cbiAgcHVibGljIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIE9GTCBmb250cyBzbyBQaGFzZXIgY2FudmFzIHRleHQgcmVuZGVycyBjcmlzcGx5XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LFxuICAgICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA2MDApKSxcbiAgICAgIF0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlXG4gICAgfVxuXG4gICAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgICBpZiAoIXVpUm9vdCkgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICN1aS1yb290Jyk7XG5cbiAgICB0aGlzLnVpID0gbmV3IEhhcm1vbnlVSSh1aVJvb3QsIHtcbiAgICAgIG9uU3RhcnQ6IChyZXN1bWUpID0+IHRoaXMuc3RhcnRHYW1lKHJlc3VtZSksXG4gICAgICBvblNlbGVjdFRyYWRpdGlvbjogKHQpID0+IHRoaXMuc2VsZWN0VHJhZGl0aW9uKHQpLFxuICAgICAgb25TY2FsZUNoYW5nZTogKHYpID0+IHRoaXMuc2V0U2NhbGUodiwgdHJ1ZSksXG4gICAgICBvbkFwcGx5V2lzZG9tOiAoKSA9PiB0aGlzLmFwcGx5V2lzZG9tKCksXG4gICAgICBvbk5leHRTY2VuYXJpbzogKCkgPT4gdGhpcy5uZXh0U2NlbmFyaW8oKSxcbiAgICAgIG9uUmVzdGFydDogKCkgPT4gdGhpcy5yZXN0YXJ0Sm91cm5leSgpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICAgIH0sXG4gICAgICBvblR1dG9yaWFsTmV4dDogKCkgPT4gdGhpcy5hZHZhbmNlVHV0b3JpYWwoKSxcbiAgICAgIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB0aGlzLnNraXBUdXRvcmlhbCgpLFxuICAgICAgb25EaXNtaXNzVGVybVBvcHVwOiAoKSA9PiB0aGlzLmRpc21pc3NUZXJtUG9wdXAoKSxcbiAgICAgIG9uT3BlblRlcm06ICh0ZXJtSWQpID0+IHRoaXMub3BlblRlcm1EaXJlY3RseSh0ZXJtSWQpLFxuICAgICAgb25PcGVuR2xvc3Nhcnk6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5vcGVuTW9kYWwgPSAnZ2xvc3NhcnknO1xuICAgICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICB9LFxuICAgICAgb25PcGVuSm91cm5hbDogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLm9wZW5Nb2RhbCA9ICdqb3VybmFsJztcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfSxcbiAgICAgIG9uQ2xvc2VNb2RhbDogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLm9wZW5Nb2RhbCA9ICdub25lJztcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuc2V0Q2FsbGJhY2tzKHtcbiAgICAgIG9uU2NhbGVEcmFnOiAodmFsKSA9PiB0aGlzLnNldFNjYWxlKHZhbCwgdHJ1ZSksXG4gICAgICBvbkhlYXJ0YmVhdFB1bHNlOiAocykgPT4gdGhpcy5hdWRpby5wbGF5SGVhcnRiZWF0KHMpLFxuICAgICAgb25TY2VuZVJlYWR5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NlbmVSZWFkeSA9IHRydWU7XG4gICAgICAgIHRoaXMuc3luY1NjZW5lKCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCBzdGF0ZSBzYWZlbHlcbiAgICBhd2FpdCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICAvLyBTdGFydCBwcmVsb2FkaW5nIGF1ZGlvIGluIGJhY2tncm91bmRcbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuXG4gICAgLy8gQm9vdCBQaGFzZXIgNCBmdWxsLXZpZXdwb3J0IHJlc3BvbnNpdmUgc2NlbmVcbiAgICB0aGlzLnBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyNGNUVGRTYnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLnNjZW5lXSxcbiAgICB9KTtcblxuICAgIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICAgIGNvbnN0IGNhbnZhcyA9IHRoaXMucGhhc2VyR2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLnN0eWxlLnRvdWNoQWN0aW9uID0gJ25vbmUnO1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJpbmRLZXlib2FyZEFuZEdhbWVwYWQoKTtcbiAgICB0aGlzLnJlZ2lzdGVyUGxhdGZvcm1BdXRvU2F2ZSgpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgY29uc3QgaGkgPSBhd2FpdCBsb2FkU3RhdGU8bnVtYmVyPihISUdIX1NDT1JFX0tFWSwgMCk7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IE51bWJlci5pc0Zpbml0ZShoaSkgPyBoaSA6IDA7XG4gICAgICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gQm9vbGVhbihzYXZlZC50dXRvcmlhbENvbXBsZXRlZCk7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlci5pc0Zpbml0ZShzYXZlZC5jdXJyZW50U2NlbmFyaW9JbmRleClcbiAgICAgICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKHNhdmVkLmN1cnJlbnRTY2VuYXJpb0luZGV4LCBTQ0VOQVJJT1MubGVuZ3RoIC0gMSkpXG4gICAgICAgICAgOiAwO1xuICAgICAgICBjb25zdCBzYyA9IE51bWJlci5pc0Zpbml0ZShzYXZlZC5oYXJtb255U2NvcmUpID8gc2F2ZWQuaGFybW9ueVNjb3JlIDogMDtcbiAgICAgICAgY29uc3QgdGVybXMgPSBBcnJheS5pc0FycmF5KHNhdmVkLnVubG9ja2VkVGVybXMpID8gc2F2ZWQudW5sb2NrZWRUZXJtcyA6IFtdO1xuICAgICAgICBjb25zdCBqcm4gPSBBcnJheS5pc0FycmF5KHNhdmVkLmpvdXJuYWwpID8gc2F2ZWQuam91cm5hbCA6IFtdO1xuXG4gICAgICAgIGlmIChqcm4ubGVuZ3RoID4gMCAmJiBpZHggPCBTQ0VOQVJJT1MubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5oYXNTYXZlZFByb2dyZXNzID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnNjZW5hcmlvSW5kZXggPSBpZHg7XG4gICAgICAgICAgdGhpcy5zY29yZSA9IHNjO1xuICAgICAgICAgIHRoaXMudW5sb2NrZWRUZXJtcyA9IG5ldyBTZXQodGVybXMpO1xuICAgICAgICAgIHRoaXMuam91cm5hbCA9IGpybjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgdG8gZGVmYXVsdHMgc2lsZW50bHlcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiB0aGlzLnR1dG9yaWFsQ29tcGxldGVkLFxuICAgICAgY3VycmVudFNjZW5hcmlvSW5kZXg6IHRoaXMuc2NlbmFyaW9JbmRleCxcbiAgICAgIGhhcm1vbnlTY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHVubG9ja2VkVGVybXM6IEFycmF5LmZyb20odGhpcy51bmxvY2tlZFRlcm1zKSxcbiAgICAgIGpvdXJuYWw6IHRoaXMuam91cm5hbCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0Q2hlY2twb2ludCgpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpKTtcbiAgICB2b2lkIHNhdmVTdGF0ZShISUdIX1NDT1JFX0tFWSwgdGhpcy5oaWdoU2NvcmUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlclBsYXRmb3JtQXV0b1NhdmUoKTogdm9pZCB7XG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgICAga2V5OiBTQVZFX0tFWSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkQW5kR2FtZXBhZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnR1dG9yaWFsQWN0aXZlIHx8IHRoaXMuYWN0aXZlVGVybVBvcHVwKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5vcGVuTW9kYWwgIT09ICdub25lJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgICAgdGhpcy5vcGVuTW9kYWwgPSAnbm9uZSc7XG4gICAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnJlc29sdmVkQ3VycmVudCkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLm5leHRTY2VuYXJpbygpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNldFNjYWxlKHRoaXMuc2NhbGVWYWx1ZSAtIDUsIHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0U2NhbGUodGhpcy5zY2FsZVZhbHVlICsgNSwgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMScpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RUcmFkaXRpb24oJ2NvbmZ1Y2lhbmlzbScpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0VHJhZGl0aW9uKCdkYW9pc20nKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICczJykge1xuICAgICAgICB0aGlzLnNlbGVjdFRyYWRpdGlvbignYnVkZGhpc20nKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRUcmFkaXRpb24pIHRoaXMuYXBwbHlXaXNkb20oKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIE9wdGlvbmFsIGhhcmR3YXJlIGdhbWVwYWQgcG9sbGluZyB2aWEgckFGXG4gICAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucmVzb2x2ZWRDdXJyZW50ICYmICF0aGlzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgICAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgICAgIGlmIChwYWQpIHtcbiAgICAgICAgICBjb25zdCBheGlzWCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgICAgICAgaWYgKE1hdGguYWJzKGF4aXNYKSA+IDAuMjUgJiYgdGhpcy5nYW1lcGFkQ29vbGRvd24gPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5zZXRTY2FsZSh0aGlzLnNjYWxlVmFsdWUgKyBNYXRoLnNpZ24oYXhpc1gpICogNCwgdHJ1ZSk7XG4gICAgICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDY7XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCAmJiB0aGlzLmdhbWVwYWRDb29sZG93biA8PSAwICYmIHRoaXMuc2VsZWN0ZWRUcmFkaXRpb24pIHtcbiAgICAgICAgICAgIHRoaXMuYXBwbHlXaXNkb20oKTtcbiAgICAgICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMTg7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHRoaXMuZ2FtZXBhZENvb2xkb3duLS07XG4gICAgICB9XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUocG9sbEdhbWVwYWQpO1xuICAgIH07XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUocmVzdW1lID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcblxuICAgIGlmICghcmVzdW1lKSB7XG4gICAgICB0aGlzLnNjZW5hcmlvSW5kZXggPSAwO1xuICAgICAgdGhpcy5zY29yZSA9IDA7XG4gICAgICB0aGlzLmpvdXJuYWwgPSBbXTtcbiAgICAgIHRoaXMuaGFzU2F2ZWRQcm9ncmVzcyA9IGZhbHNlO1xuICAgICAgdm9pZCBkZWxldGVTdGF0ZShTQVZFX0tFWSk7XG4gICAgfVxuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5vcGVuTW9kYWwgPSAnbm9uZSc7XG4gICAgdGhpcy5sb2FkU2NlbmFyaW8odGhpcy5zY2VuYXJpb0luZGV4LCB0cnVlKTtcblxuICAgIGlmICghdGhpcy50dXRvcmlhbENvbXBsZXRlZCAmJiAhcmVzdW1lKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5mbHVzaE5leHRUZXJtUG9wdXAoKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNTY2VuZSgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFNjZW5hcmlvKGluZGV4OiBudW1iZXIsIHF1ZXVlVGVybXM6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1tNYXRoLm1heCgwLCBNYXRoLm1pbihpbmRleCwgU0NFTkFSSU9TLmxlbmd0aCAtIDEpKV07XG4gICAgdGhpcy5zY2VuYXJpb0luZGV4ID0gc2NlbmFyaW8uaW5kZXg7XG4gICAgdGhpcy5zdHJlc3MgPSBzY2VuYXJpby5pbml0aWFsU3RyZXNzO1xuICAgIHRoaXMuc2NhbGVWYWx1ZSA9IDUwO1xuICAgIHRoaXMuc2VsZWN0ZWRUcmFkaXRpb24gPSBudWxsO1xuICAgIHRoaXMucmVzb2x2ZWRDdXJyZW50ID0gZmFsc2U7XG4gICAgdGhpcy5sb3R1c0Jsb29taW5nID0gZmFsc2U7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lciA9IG51bGw7XG5cbiAgICBpZiAocXVldWVUZXJtcykge1xuICAgICAgZm9yIChjb25zdCB0aWQgb2Ygc2NlbmFyaW8uaW50cm9UZXJtcykge1xuICAgICAgICBpZiAoIXRoaXMudW5sb2NrZWRUZXJtcy5oYXModGlkKSAmJiBHTE9TU0FSWV9URVJNU1t0aWRdKSB7XG4gICAgICAgICAgdGhpcy51bmxvY2tlZFRlcm1zLmFkZCh0aWQpO1xuICAgICAgICAgIGlmICghdGhpcy5wZW5kaW5nVGVybVF1ZXVlLmluY2x1ZGVzKHRpZCkpIHtcbiAgICAgICAgICAgIHRoaXMucGVuZGluZ1Rlcm1RdWV1ZS5wdXNoKHRpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmbHVzaE5leHRUZXJtUG9wdXAoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHJldHVybjtcbiAgICBpZiAodGhpcy5wZW5kaW5nVGVybVF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5leHRJZCA9IHRoaXMucGVuZGluZ1Rlcm1RdWV1ZS5zaGlmdCgpITtcbiAgICAgIHRoaXMuYWN0aXZlVGVybVBvcHVwID0gR0xPU1NBUllfVEVSTVNbbmV4dElkXSA/PyBudWxsO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlVGVybVBvcHVwKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWN0aXZlVGVybVBvcHVwID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXArKztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB0aGlzLnBlcnNpc3RDaGVja3BvaW50KCk7XG4gICAgICB0aGlzLmZsdXNoTmV4dFRlcm1Qb3B1cCgpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgIHRoaXMucGVyc2lzdENoZWNrcG9pbnQoKTtcbiAgICB0aGlzLmZsdXNoTmV4dFRlcm1Qb3B1cCgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGlzbWlzc1Rlcm1Qb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuYWN0aXZlVGVybVBvcHVwID0gbnVsbDtcbiAgICB0aGlzLmZsdXNoTmV4dFRlcm1Qb3B1cCgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblRlcm1EaXJlY3RseSh0ZXJtSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHQgPSBHTE9TU0FSWV9URVJNU1t0ZXJtSWRdO1xuICAgIGlmICghdCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgdGhpcy51bmxvY2tlZFRlcm1zLmFkZCh0ZXJtSWQpO1xuICAgIHRoaXMuYWN0aXZlVGVybVBvcHVwID0gdDtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NhbGUodmFsdWU6IG51bWJlciwgcGxheVNvdW5kID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHZhbHVlKSkpO1xuICAgIGlmIChjbGFtcGVkID09PSB0aGlzLnNjYWxlVmFsdWUpIHJldHVybjtcbiAgICB0aGlzLnNjYWxlVmFsdWUgPSBjbGFtcGVkO1xuICAgIGlmIChwbGF5U291bmQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNjYWxlVGljayhjbGFtcGVkKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jU2NlbmUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0VHJhZGl0aW9uKHRyYWRpdGlvbjogVHJhZGl0aW9uSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yZXNvbHZlZEN1cnJlbnQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNlbGVjdGVkVHJhZGl0aW9uID0gdHJhZGl0aW9uO1xuICAgIHRoaXMuc3luY1NjZW5lKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIGFwcGx5V2lzZG9tKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucmVzb2x2ZWRDdXJyZW50IHx8ICF0aGlzLnNlbGVjdGVkVHJhZGl0aW9uKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3Qgc2NlbmFyaW8gPSBTQ0VOQVJJT1NbdGhpcy5zY2VuYXJpb0luZGV4XTtcbiAgICBjb25zdCBbbWluU2NhbGUsIG1heFNjYWxlXSA9IHNjZW5hcmlvLmlkZWFsU2NhbGVSYW5nZTtcbiAgICBjb25zdCBpc1JpZ2h0VHJhZGl0aW9uID0gdGhpcy5zZWxlY3RlZFRyYWRpdGlvbiA9PT0gc2NlbmFyaW8uaWRlYWxUcmFkaXRpb247XG4gICAgY29uc3QgaXNJblNjYWxlWm9uZSA9IHRoaXMuc2NhbGVWYWx1ZSA+PSBtaW5TY2FsZSAmJiB0aGlzLnNjYWxlVmFsdWUgPD0gbWF4U2NhbGU7XG5cbiAgICBpZiAoaXNSaWdodFRyYWRpdGlvbiAmJiBpc0luU2NhbGVab25lKSB7XG4gICAgICAvLyBIYXJtb25pb3VzIHJlc29sdXRpb24hXG4gICAgICBjb25zdCBjZW50ZXIgPSAobWluU2NhbGUgKyBtYXhTY2FsZSkgKiAwLjU7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnModGhpcy5zY2FsZVZhbHVlIC0gY2VudGVyKTtcbiAgICAgIGNvbnN0IHByZWNpc2lvbkJvbnVzID0gTWF0aC5yb3VuZChNYXRoLm1heCgwLCA0MCAtIGRpc3QgKiAyKSk7XG4gICAgICBjb25zdCBjYWxtQm9udXMgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDIwLCAxMDAgLSB0aGlzLnN0cmVzcykpO1xuICAgICAgY29uc3QgZ2FpbmVkID0gMTAwICsgcHJlY2lzaW9uQm9udXMgKyBjYWxtQm9udXM7XG5cbiAgICAgIHRoaXMuc2NvcmUgKz0gZ2FpbmVkO1xuICAgICAgdGhpcy5zdHJlc3MgPSBNYXRoLm1heCgxMiwgTWF0aC5yb3VuZCgxNCArIGRpc3QgKiAwLjYpKTtcbiAgICAgIHRoaXMucmVzb2x2ZWRDdXJyZW50ID0gdHJ1ZTtcbiAgICAgIHRoaXMubG90dXNCbG9vbWluZyA9IHRydWU7XG4gICAgICB0aGlzLmZlZWRiYWNrQmFubmVyID0ge1xuICAgICAgICBraW5kOiAnc3VjY2VzcycsXG4gICAgICAgIHRleHQ6IGAke3NjZW5hcmlvLmFwcHJvYWNoZXNbdGhpcy5zZWxlY3RlZFRyYWRpdGlvbl0uZmVlZGJhY2tJZkNob3Nlbn0gKCske2dhaW5lZH0gSGFybW9ueSlgLFxuICAgICAgfTtcblxuICAgICAgLy8gUmVjb3JkIGluIEhhcm1vbnkgSm91cm5hbFxuICAgICAgY29uc3QgZXhpc3RpbmdJZHggPSB0aGlzLmpvdXJuYWwuZmluZEluZGV4KChqKSA9PiBqLnNjZW5hcmlvSWQgPT09IHNjZW5hcmlvLmlkKTtcbiAgICAgIGNvbnN0IGVudHJ5OiBKb3VybmFsRW50cnkgPSB7XG4gICAgICAgIHNjZW5hcmlvSWQ6IHNjZW5hcmlvLmlkLFxuICAgICAgICBzY2VuYXJpb1RpdGxlOiBzY2VuYXJpby50aXRsZSxcbiAgICAgICAgc3R1ZGVudE5hbWU6IHNjZW5hcmlvLnN0dWRlbnROYW1lLFxuICAgICAgICB0cmFkaXRpb246IHRoaXMuc2VsZWN0ZWRUcmFkaXRpb24sXG4gICAgICAgIHNjYWxlVmFsdWU6IHRoaXMuc2NhbGVWYWx1ZSxcbiAgICAgICAgZmluYWxTdHJlc3M6IHRoaXMuc3RyZXNzLFxuICAgICAgICByZWFsV29ybGRUb29sTmFtZTogc2NlbmFyaW8ucmVhbFdvcmxkVG9vbE5hbWUsXG4gICAgICAgIHJlYWxXb3JsZFRvb2xTdGVwczogc2NlbmFyaW8ucmVhbFdvcmxkVG9vbFN0ZXBzLFxuICAgICAgICByZWZsZWN0aW9uOiBzY2VuYXJpby5yZXNvbHV0aW9uUmVmbGVjdGlvbixcbiAgICAgIH07XG4gICAgICBpZiAoZXhpc3RpbmdJZHggPj0gMCkgdGhpcy5qb3VybmFsW2V4aXN0aW5nSWR4XSA9IGVudHJ5O1xuICAgICAgZWxzZSB0aGlzLmpvdXJuYWwucHVzaChlbnRyeSk7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheUxvdHVzQmxvb20oKTtcbiAgICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkgbmF2aWdhdG9yLnZpYnJhdGUoMTUpO1xuICAgICAgdGhpcy5wZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgIH0gZWxzZSBpZiAoaXNSaWdodFRyYWRpdGlvbiAmJiAhaXNJblNjYWxlWm9uZSkge1xuICAgICAgLy8gUmlnaHQgcGhpbG9zb3BoeSwgbmVlZHMgYmFsYW5jZSBzY2FsZSBhZGp1c3RtZW50XG4gICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWluKDk2LCB0aGlzLnN0cmVzcyArIDgpO1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lciA9IHtcbiAgICAgICAga2luZDogJ2hpbnQnLFxuICAgICAgICB0ZXh0OlxuICAgICAgICAgIHRoaXMuc2NhbGVWYWx1ZSA8IG1pblNjYWxlID8gc2NlbmFyaW8uYmFsYW5jZUhpbnRMb3cgOiBzY2VuYXJpby5iYWxhbmNlSGludEhpZ2gsXG4gICAgICB9O1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGVuc2lvbigpO1xuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyU3RyZXNzUHVsc2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWlzbWF0Y2hlZCBwaGlsb3NvcGh5XG4gICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWluKDk4LCB0aGlzLnN0cmVzcyArIDEyKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIgPSB7XG4gICAgICAgIGtpbmQ6ICdoaW50JyxcbiAgICAgICAgdGV4dDogc2NlbmFyaW8uYXBwcm9hY2hlc1t0aGlzLnNlbGVjdGVkVHJhZGl0aW9uXS5mZWVkYmFja0lmQ2hvc2VuLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRlbnNpb24oKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclN0cmVzc1B1bHNlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jU2NlbmUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgbmV4dFNjZW5hcmlvKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZXNvbHZlZEN1cnJlbnQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuXG4gICAgaWYgKHRoaXMuc2NlbmFyaW9JbmRleCA+PSBTQ0VOQVJJT1MubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5oYXNTYXZlZFByb2dyZXNzID0gZmFsc2U7XG4gICAgICB2b2lkIGRlbGV0ZVN0YXRlKFNBVkVfS0VZKTtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoSElHSF9TQ09SRV9LRVksIHRoaXMuaGlnaFNjb3JlKTtcbiAgICAgIHRoaXMuc3luY1NjZW5lKCk7XG4gICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkU2NlbmFyaW8odGhpcy5zY2VuYXJpb0luZGV4ICsgMSwgdHJ1ZSk7XG4gICAgdGhpcy5wZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgIHRoaXMuZmx1c2hOZXh0VGVybVBvcHVwKCk7XG4gICAgdGhpcy5zeW5jU2NlbmUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydEpvdXJuZXkoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEdhbWUoZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU2NlbmUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNjZW5lUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLnNjZW5lLnN5bmNTdGF0ZSh7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NlbmFyaW9JbmRleDogdGhpcy5zY2VuYXJpb0luZGV4LFxuICAgICAgc3RyZXNzOiB0aGlzLnN0cmVzcyxcbiAgICAgIHNjYWxlVmFsdWU6IHRoaXMuc2NhbGVWYWx1ZSxcbiAgICAgIHNlbGVjdGVkVHJhZGl0aW9uOiB0aGlzLnNlbGVjdGVkVHJhZGl0aW9uLFxuICAgICAgbG90dXNCbG9vbWluZzogdGhpcy5sb3R1c0Jsb29taW5nLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJVSSgpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnJlbmRlcih7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgaGFzU2F2ZWRQcm9ncmVzczogdGhpcy5oYXNTYXZlZFByb2dyZXNzLFxuICAgICAgc2NlbmFyaW9JbmRleDogdGhpcy5zY2VuYXJpb0luZGV4LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzdHJlc3M6IHRoaXMuc3RyZXNzLFxuICAgICAgc2NhbGVWYWx1ZTogdGhpcy5zY2FsZVZhbHVlLFxuICAgICAgc2VsZWN0ZWRUcmFkaXRpb246IHRoaXMuc2VsZWN0ZWRUcmFkaXRpb24sXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICB0dXRvcmlhbEFjdGl2ZTogdGhpcy50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBhY3RpdmVUZXJtUG9wdXA6IHRoaXMuYWN0aXZlVGVybVBvcHVwLFxuICAgICAgZmVlZGJhY2tCYW5uZXI6IHRoaXMuZmVlZGJhY2tCYW5uZXIsXG4gICAgICByZXNvbHZlZEN1cnJlbnQ6IHRoaXMucmVzb2x2ZWRDdXJyZW50LFxuICAgICAgdW5sb2NrZWRUZXJtczogQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkVGVybXMpLFxuICAgICAgam91cm5hbDogdGhpcy5qb3VybmFsLFxuICAgICAgb3Blbk1vZGFsOiB0aGlzLm9wZW5Nb2RhbCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRSdW50aW1lU3RhdGUoKTogR2FtZVJ1bnRpbWVTdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKDEwMCAtIHRoaXMuc3RyZXNzKSksXG4gICAgICBzY2VuYXJpb0luZGV4OiB0aGlzLnNjZW5hcmlvSW5kZXgsXG4gICAgICB0b3RhbFNjZW5hcmlvczogU0NFTkFSSU9TLmxlbmd0aCxcbiAgICAgIHN0cmVzczogdGhpcy5zdHJlc3MsXG4gICAgICBzY2FsZVZhbHVlOiB0aGlzLnNjYWxlVmFsdWUsXG4gICAgICBzZWxlY3RlZFRyYWRpdGlvbjogdGhpcy5zZWxlY3RlZFRyYWRpdGlvbixcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIHJlc29sdmVkQ3VycmVudDogdGhpcy5yZXNvbHZlZEN1cnJlbnQsXG4gICAgICBsb3R1c0Jsb29taW5nOiB0aGlzLmxvdHVzQmxvb21pbmcsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogdGhpcy5zY2FsZVZhbHVlLFxuICAgICAgICB5OiB0aGlzLnN0cmVzcyxcbiAgICAgICAgc2NhbGVWYWx1ZTogdGhpcy5zY2FsZVZhbHVlLFxuICAgICAgICBzZWxlY3RlZFRyYWRpdGlvbjogdGhpcy5zZWxlY3RlZFRyYWRpdGlvbixcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZXhwb3NlV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRyb2xsZXIgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gY29udHJvbGxlci5idWlsZFJ1bnRpbWVTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgaWYgKGNvbnRyb2xsZXIuc2NlbmVSZWFkeSkge1xuICAgICAgICAgICAgY29udHJvbGxlci5zY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIGNvbnRyb2xsZXIucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgY29udHJvbGxlci5waGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdIYXJtb255RGVza1NjZW5lJyk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBjb250cm9sbGVyLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBjb250cm9sbGVyLnBoYXNlckdhbWUuc2NlbmUucmVzdW1lKCdIYXJtb255RGVza1NjZW5lJyk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKCkge1xuICAgICAgICBjb250cm9sbGVyLnN0YXJ0R2FtZShmYWxzZSk7XG4gICAgICB9LFxuICAgICAgc2V0U2NhbGUodmFsOiBudW1iZXIpIHtcbiAgICAgICAgY29udHJvbGxlci5zZXRTY2FsZSh2YWwsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RUcmFkaXRpb24odDogVHJhZGl0aW9uSWQpIHtcbiAgICAgICAgY29udHJvbGxlci5zZWxlY3RUcmFkaXRpb24odCk7XG4gICAgICB9LFxuICAgICAgYXBwbHlXaXNkb20oKSB7XG4gICAgICAgIGNvbnRyb2xsZXIuYXBwbHlXaXNkb20oKTtcbiAgICAgIH0sXG4gICAgICBuZXh0U2NlbmFyaW8oKSB7XG4gICAgICAgIGNvbnRyb2xsZXIubmV4dFNjZW5hcmlvKCk7XG4gICAgICB9LFxuICAgICAgc2tpcFR1dG9yaWFsKCkge1xuICAgICAgICBjb250cm9sbGVyLnNraXBUdXRvcmlhbCgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBjb25zdCBhcHAgPSBuZXcgSGFybW9ueURlc2tDb250cm9sbGVyKCk7XG4gIHZvaWQgYXBwLmluaXQoKTtcbn0pO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIERlc2tBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsaXN0ZW5lcnMgPSBuZXcgU2V0PChtdXRlZDogYm9vbGVhbikgPT4gdm9pZD4oKTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3NjaG9sYXJzX2hhcm1vbnlfZGVza19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9oYXJtb255X2JnbS5tcDMnLFxuICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgICAgc2NhbGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NjYWxlLndhdicsXG4gICAgICAgIGhlYXJ0YmVhdDogJ2Fzc2V0cy9hdWRpby9zZnhfaGVhcnRiZWF0LndhdicsXG4gICAgICAgIGxvdHVzOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb3R1cy53YXYnLFxuICAgICAgICB0ZW5zaW9uOiAnYXNzZXRzL2F1ZGlvL3NmeF90ZW5zaW9uLndhdicsXG4gICAgICAgIHBvcHVwOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3B1cC53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBkZWNvZGUgY2FuIHNhZmVseSBmYWlsIGluIGhlYWRsZXNzIGVudmlyb25tZW50cyB3aXRob3V0IGJyZWFraW5nIGdhbWVwbGF5XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5tYW5hZ2VyLnVubG9jaygpLnRoZW4oKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy5saXN0ZW5lcnMuZm9yRWFjaCgoY2IpID0+IGNiKG5leHQpKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyBvbk11dGVDaGFuZ2UoY2I6IChtdXRlZDogYm9vbGVhbikgPT4gdm9pZCk6ICgpID0+IHZvaWQge1xuICAgIHRoaXMubGlzdGVuZXJzLmFkZChjYik7XG4gICAgcmV0dXJuICgpID0+IHRoaXMubGlzdGVuZXJzLmRlbGV0ZShjYik7XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjUsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTY2FsZVRpY2soc2NhbGVWYWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gUGl0Y2ggc3VidGx5IHJpc2VzIGZyb20gUGF0aWVuY2UgKDApIHRvIEFjdGlvbiAoMTAwKVxuICAgIGNvbnN0IHJhdGUgPSAwLjg1ICsgKHNjYWxlVmFsdWUgLyAxMDApICogMC4zNTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnc2NhbGUnLCB7IHZvbHVtZTogMC40MiwgcmF0ZSwgbWluR2FwTXM6IDc1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlIZWFydGJlYXQoc3RyZXNzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB2b2wgPSBNYXRoLm1pbigwLjY1LCAwLjI1ICsgKChzdHJlc3MgLSA1NSkgLyA0NSkgKiAwLjQpO1xuICAgIGNvbnN0IHJhdGUgPSAwLjk1ICsgKChzdHJlc3MgLSA1NSkgLyA0NSkgKiAwLjI1O1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdoZWFydGJlYXQnLCB7IHZvbHVtZTogTWF0aC5tYXgoMC4yLCB2b2wpLCByYXRlLCBtaW5HYXBNczogNDIwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlMb3R1c0Jsb29tKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdsb3R1cycsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiAyMDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRlbnNpb24oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3RlbnNpb24nLCB7IHZvbHVtZTogMC41NSwgbWluR2FwTXM6IDE4MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UG9wdXAoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3BvcHVwJywgeyB2b2x1bWU6IDAuNDgsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgR2xvc3NhcnlUZXJtLCBTY2VuYXJpb0RhdGEsIFRyYWRpdGlvbklkLCBUcmFkaXRpb25NZXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUUkFESVRJT05TOiBSZWNvcmQ8VHJhZGl0aW9uSWQsIFRyYWRpdGlvbk1ldGE+ID0ge1xuICBjb25mdWNpYW5pc206IHtcbiAgICBpZDogJ2NvbmZ1Y2lhbmlzbScsXG4gICAgbmFtZTogJ0NvbmZ1Y2lhbmlzbScsXG4gICAgc3VidGl0bGU6ICdSZW4gJiBDaXZpYyBIYXJtb255JyxcbiAgICBlbWJsZW1QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvZW1ibGVtX2NvbmZ1Y2lhbi5wbmcnLFxuICAgIGVtYmxlbUtleTogJ2VtYmxlbV9jb25mdWNpYW4nLFxuICAgIGFjY2VudENvbG9yOiAnIzVCOEE3QicsXG4gICAgc2hvcnRQcmluY2lwbGU6ICdSZWxhdGlvbmFsIGR1dHksIHJlY2lwcm9jaXR5LCByZXNwZWN0LCBhbmQgbGlmZWxvbmcgbGVhcm5pbmcuJyxcbiAgfSxcbiAgZGFvaXNtOiB7XG4gICAgaWQ6ICdkYW9pc20nLFxuICAgIG5hbWU6ICdEYW9pc20nLFxuICAgIHN1YnRpdGxlOiAnV3UgV2VpICYgRWZmb3J0bGVzcyBGbG93JyxcbiAgICBlbWJsZW1QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvZW1ibGVtX2Rhb2lzdC5wbmcnLFxuICAgIGVtYmxlbUtleTogJ2VtYmxlbV9kYW9pc3QnLFxuICAgIGFjY2VudENvbG9yOiAnIzdGQTk5QicsXG4gICAgc2hvcnRQcmluY2lwbGU6ICdXb3JraW5nIHdpdGggbmF0dXJlXHUyMDE5cyBncmFpbiBpbnN0ZWFkIG9mIGZvcmNpbmcgb3V0Y29tZXMuJyxcbiAgfSxcbiAgYnVkZGhpc206IHtcbiAgICBpZDogJ2J1ZGRoaXNtJyxcbiAgICBuYW1lOiAnQnVkZGhpc20nLFxuICAgIHN1YnRpdGxlOiAnTWluZGZ1bG5lc3MgJiBDb21wYXNzaW9uJyxcbiAgICBlbWJsZW1QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvZW1ibGVtX2J1ZGRoaXN0LnBuZycsXG4gICAgZW1ibGVtS2V5OiAnZW1ibGVtX2J1ZGRoaXN0JyxcbiAgICBhY2NlbnRDb2xvcjogJyNEOTlCNTInLFxuICAgIHNob3J0UHJpbmNpcGxlOiAnQXdhcmVuZXNzIG9mIGltcGVybWFuZW5jZSwgbm9uLWF0dGFjaG1lbnQsIGFuZCBlbXBhdGh5LicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfVEVSTVM6IFJlY29yZDxzdHJpbmcsIEdsb3NzYXJ5VGVybT4gPSB7XG4gIHJlbjoge1xuICAgIGlkOiAncmVuJyxcbiAgICB0ZXJtOiAnUmVuIChIdW1hbi1IZWFydGVkbmVzcyknLFxuICAgIHByb251bmNpYXRpb246ICdwcm9ub3VuY2VkIFwicnVoblwiJyxcbiAgICB0cmFkaXRpb246ICdjb25mdWNpYW5pc20nLFxuICAgIHNob3J0RGVmOiAnQ2FyaW5nIGFjdGl2ZWx5IGZvciBvdGhlcnMgdGhyb3VnaCByZXNwZWN0LCBraW5kbmVzcywgYW5kIHNoYXJlZCByZXNwb25zaWJpbGl0eS4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnSW4gQ29uZnVjaWFuIHBoaWxvc29waHksIFJlbiBtZWFucyBjYXJpbmcgZ2VudWluZWx5IGFib3V0IHRoZSBwZW9wbGUgYXJvdW5kIHlvdVx1MjAxNGZhbWlseSwgY2xhc3NtYXRlcywgYW5kIGNvbW11bml0eVx1MjAxNGFuZCBzaG93aW5nIHRoYXQgY2FyZSB0aHJvdWdoIGZhaXIsIGRlcGVuZGFibGUgYWN0aW9ucy4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdDaGVja2luZyBpbiBraW5kbHkgd2hlbiBhIHRlYW1tYXRlIGZhbGxzIGJlaGluZCBpbnN0ZWFkIG9mIGJsYW1pbmcgdGhlbSBvciBpZ25vcmluZyB0aGUgcHJvYmxlbS4nLFxuICB9LFxuICByZWNpcHJvY2l0eToge1xuICAgIGlkOiAncmVjaXByb2NpdHknLFxuICAgIHRlcm06ICdSZWNpcHJvY2l0eSAoU2h1KScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3Byb25vdW5jZWQgXCJzaG9vXCInLFxuICAgIHRyYWRpdGlvbjogJ2NvbmZ1Y2lhbmlzbScsXG4gICAgc2hvcnREZWY6ICdUcmVhdGluZyBvdGhlcnMgd2l0aCB0aGUgc2FtZSBmYWlybmVzcyBhbmQgcmVzcGVjdCB5b3UgaG9wZSB0byByZWNlaXZlLicsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdSZWNpcHJvY2l0eSBhc2tzIHlvdSB0byBzdGVwIGludG8gYW5vdGhlciBwZXJzb25cdTIwMTlzIHNob2VzIGJlZm9yZSBhY3Rpbmc6IFwiV291bGQgSSB3YW50IHRvIGJlIHNwb2tlbiB0byBvciB0cmVhdGVkIHRoaXMgd2F5P1wiIEl0IGJ1aWxkcyB0cnVzdCBpbiBjbGFzc3Jvb21zIGFuZCBjbHVicy4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdNYWtpbmcgc3VyZSBldmVyeSBncm91cCBtZW1iZXIgZ2V0cyBhIGNsZWFyIHJvbGUgYW5kIGEgY2hhbmNlIHRvIGJlIGhlYXJkLicsXG4gIH0sXG4gIG1pbmRmdWxuZXNzOiB7XG4gICAgaWQ6ICdtaW5kZnVsbmVzcycsXG4gICAgdGVybTogJ01pbmRmdWxuZXNzIChTYXRpKScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3Byb25vdW5jZWQgXCJzYWgtdGVlXCInLFxuICAgIHRyYWRpdGlvbjogJ2J1ZGRoaXNtJyxcbiAgICBzaG9ydERlZjogJ05vdGljaW5nIHlvdXIgdGhvdWdodHMgYW5kIGZlZWxpbmdzIGNhbG1seSByaWdodCBub3cgd2l0aG91dCBydXNoaW5nIHRvIHJlYWN0LicsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdNaW5kZnVsbmVzcyBpcyBsaWtlIHByZXNzaW5nIGEgZ2VudGxlIHBhdXNlIGJ1dHRvbiBpbiB5b3VyIG1pbmQuIEluc3RlYWQgb2YgcmVhY3RpbmcgYXV0b21hdGljYWxseSB0byBwZWVyIHByZXNzdXJlIG9yIHN0cmVzcywgeW91IG5vdGljZSB3aGF0IHlvdSBmZWVsIGFuZCBjaG9vc2Ugd2lzZWx5LicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1Rha2luZyBvbmUgc2xvdyBicmVhdGggYmVmb3JlIHJlcGx5aW5nIHRvIGEgdGVuc2UgZ3JvdXAgY2hhdCBtZXNzYWdlLicsXG4gIH0sXG4gIHd1X3dlaToge1xuICAgIGlkOiAnd3Vfd2VpJyxcbiAgICB0ZXJtOiAnV3UgV2VpIChFZmZvcnRsZXNzIEZsb3cpJyxcbiAgICBwcm9udW5jaWF0aW9uOiAncHJvbm91bmNlZCBcIndvby13YXlcIicsXG4gICAgdHJhZGl0aW9uOiAnZGFvaXNtJyxcbiAgICBzaG9ydERlZjogJ1dvcmtpbmcgd2l0aCB0aGUgbmF0dXJhbCByaHl0aG0gb2YgYSBzaXR1YXRpb24gaW5zdGVhZCBvZiBzdHJhaW5pbmcgYWdhaW5zdCBpdC4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnV3UgV2VpIGRvZXMgbm90IG1lYW4gZG9pbmcgbm90aGluZ1x1MjAxNGl0IG1lYW5zIGFjdGluZyBzbW9vdGhseSBhbmQgd2lzZWx5LCBsaWtlIGEgd29vZGNhcnZlciBmb2xsb3dpbmcgdGhlIGdyYWluIG9mIHRoZSB3b29kIG9yIGEgc3dpbW1lciBtb3Zpbmcgd2l0aCB0aGUgY3VycmVudCByYXRoZXIgdGhhbiBleGhhdXN0aW5nIHRoZW1zZWx2ZXMgZmlnaHRpbmcgaXQuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnVGFraW5nIGEgc2hvcnQgd2FsayBhbmQgc2xlZXBpbmcgb24gdGltZSBzbyB5b3VyIGJyYWluIHJlbWVtYmVycyB3aGF0IHlvdSBzdHVkaWVkLCBpbnN0ZWFkIG9mIGNyYW1taW5nIGluIHBhbmljIGF0IDIgYS5tLicsXG4gIH0sXG4gIGNpdmljX2hhcm1vbnk6IHtcbiAgICBpZDogJ2NpdmljX2hhcm1vbnknLFxuICAgIHRlcm06ICdDaXZpYyBIYXJtb255IChIZSknLFxuICAgIHByb251bmNpYXRpb246ICdwcm9ub3VuY2VkIFwiaHVoXCInLFxuICAgIHRyYWRpdGlvbjogJ2NvbmZ1Y2lhbmlzbScsXG4gICAgc2hvcnREZWY6ICdCbGVuZGluZyBkaWZmZXJlbnQgdm9pY2VzIGFuZCB0YWxlbnRzIHRvZ2V0aGVyIGZhaXJseSwgbGlrZSBpbnN0cnVtZW50cyBpbiBhIHNvbmcuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0hhcm1vbnkgZG9lcyBub3QgbWVhbiBldmVyeW9uZSBhZ3JlZXMgb24gZXZlcnl0aGluZy4gTGlrZSBzb3VwIHdpdGggYmFsYW5jZWQgZmxhdm9ycyBvciBhbiBvcmNoZXN0cmEgd2l0aCBkaWZmZXJlbnQgaW5zdHJ1bWVudHMsIENpdmljIEhhcm1vbnkgd2VsY29tZXMgZGl2ZXJzZSBzdHJlbmd0aHMgdW5kZXIgZmFpciBydWxlcy4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdSb3RhdGluZyBzcGVha2luZyB0dXJucyBpbiBhIHNjaG9vbCBjbHViIHNvIGJvdGggZXhwZXJpZW5jZWQgYW5kIG5ldyBzdHVkZW50cyBjYW4gc2hpbmUuJyxcbiAgfSxcbiAgaW1wZXJtYW5lbmNlOiB7XG4gICAgaWQ6ICdpbXBlcm1hbmVuY2UnLFxuICAgIHRlcm06ICdJbXBlcm1hbmVuY2UgKEFuaWNjYSknLFxuICAgIHByb251bmNpYXRpb246ICdwcm9ub3VuY2VkIFwiYWgtbmVlLWNoYWhcIicsXG4gICAgdHJhZGl0aW9uOiAnYnVkZGhpc20nLFxuICAgIHNob3J0RGVmOiAnVW5kZXJzdGFuZGluZyB0aGF0IGZlZWxpbmdzLCBzZWFzb25zLCBhbmQgc2V0YmFja3MgbmF0dXJhbGx5IGNoYW5nZSBhbmQgcGFzcy4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnSW4gQnVkZGhpc3Qgd2lzZG9tLCByZW1lbWJlcmluZyBpbXBlcm1hbmVuY2Ugc29mdGVucyBmZWFyIGFuZCBwZXJmZWN0aW9uaXNtLiBBIHN0cmVzc2Z1bCBtb21lbnQsIGEgaGFyZCB0ZXN0LCBvciB1bmNlcnRhaW50eSBhYm91dCB0aGUgZnV0dXJlIGlzIHRlbXBvcmFyeVx1MjAxNG5vdCB5b3VyIHdob2xlIHN0b3J5LicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1JlbWluZGluZyB5b3Vyc2VsZiB0aGF0IG5lcnZvdXMgZmVlbGluZ3MgYmVmb3JlIGdyYWR1YXRpb24gd2lsbCBzaGlmdCBhcyB5b3UgdGFrZSBvbmUgc3RlYWR5IHN0ZXAgYXQgYSB0aW1lLicsXG4gIH0sXG4gIGhhcm1vbnlfam91cm5hbDoge1xuICAgIGlkOiAnaGFybW9ueV9qb3VybmFsJyxcbiAgICB0ZXJtOiAnSGFybW9ueSBKb3VybmFsJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnUmVhbC1Xb3JsZCBSZWZsZWN0aW9uIFRvb2wnLFxuICAgIHRyYWRpdGlvbjogJ2dlbmVyYWwnLFxuICAgIHNob3J0RGVmOiAnQSBwcmFjdGljYWwgbG9nIHRoYXQgdHVybnMgcGhpbG9zb3BoaWNhbCB3aXNkb20gaW50byBldmVyeWRheSBLXHUyMDEzMTIgbGlmZSBoYWJpdHMuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0FzIHlvdSBoZWxwIGVhY2ggc3R1ZGVudCwgeW91ciBIYXJtb255IEpvdXJuYWwgcmVjb3JkcyB0aGUgcmVhbC13b3JsZCBza2lsbCB5b3UgcHJhY3RpY2VkXHUyMDE0ZnJvbSB0ZWFtd29yayBhZ3JlZW1lbnRzIHRvIG1pbmRmdWwgcGF1c2VzXHUyMDE0c28geW91IGNhbiB1c2UgdGhlbSBhdCBzY2hvb2wgYW5kIGhvbWUuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnT3BlbmluZyB5b3VyIEpvdXJuYWwgYW55dGltZSB0byByZXZpZXcgeW91ciBjb2xsZWN0ZWQgc3RyYXRlZ2llcyBhbmQgYnVpbGQgeW91ciBSZWFsLUxpZmUgQWN0aW9uIFBsYW4uJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvRGF0YVtdID0gW1xuICB7XG4gICAgaWQ6ICdtYXlhX2dyb3VwX3Byb2plY3QnLFxuICAgIGluZGV4OiAwLFxuICAgIHN0dWRlbnROYW1lOiAnTWF5YScsXG4gICAgc3R1ZGVudEdyYWRlOiAnN3RoIEdyYWRlIFx1MDBCNyBTY2llbmNlIEZhaXInLFxuICAgIHN0dWRlbnRQb3J0cmFpdEtleTogJ3N0dWRlbnRfbWF5YScsXG4gICAgc3R1ZGVudFBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3N0dWRlbnRfbWF5YS5wbmcnLFxuICAgIGNhdGVnb3J5OiAnU2Nob29sIFRlYW13b3JrJyxcbiAgICB0aXRsZTogJ1RoZSBVbmZpbmlzaGVkIFNjaWVuY2UgQm9hcmQnLFxuICAgIGRpbGVtbWFUZXh0OlxuICAgICAgJ01heWFcdTIwMTlzIHNjaWVuY2UgZmFpciBwcm9qZWN0IGlzIGR1ZSBpbiB0aHJlZSBkYXlzLCBhbmQgaGVyIHBhcnRuZXIgSm9yZGFuIGhhc25cdTIwMTl0IGZpbmlzaGVkIHRoZSBleHBlcmltZW50IGNoYXJ0cy4gTWF5YSBmZWVscyBmcnVzdHJhdGVkXHUyMDE0cGFydCBvZiBoZXIgd2FudHMgdG8gdGFrZSBvdmVyIHRoZSB3aG9sZSBib2FyZCBpbiBzaWxlbmNlLCB3aGlsZSBhbm90aGVyIHBhcnQgd2FudHMgdG8gY29tcGxhaW4gYW5ncmlseSB0byB0aGUgdGVhY2hlci4nLFxuICAgIGluaXRpYWxTdHJlc3M6IDcyLFxuICAgIGlkZWFsVHJhZGl0aW9uOiAnY29uZnVjaWFuaXNtJyxcbiAgICBpZGVhbFNjYWxlUmFuZ2U6IFs1NCwgNzhdLFxuICAgIGJhbGFuY2VIaW50TG93OlxuICAgICAgJ1lvdXIgaGVhcnQgaXMgaW4gdGhlIHJpZ2h0IHBsYWNlIHdpdGggQ29uZnVjaWFuIFJlbiwgYnV0IGxlYW5pbmcgdG9vIGZhciB0b3dhcmQgUGF0aWVuY2UgbGVhdmVzIHRoZSBkZWFkbGluZSB1bnNwb2tlbi4gVHJ5IG51ZGdpbmcgdGhlIHNjYWxlIHRvd2FyZCBnZW50bGUsIHByb2FjdGl2ZSBBY3Rpb24uJyxcbiAgICBiYWxhbmNlSGludEhpZ2g6XG4gICAgICAnQ29uZnVjaWFuIFJlbiB2YWx1ZXMgc2hhcmVkIGR1dHksIHlldCBwdXNoaW5nIGFsbCB0aGUgd2F5IHRvIGZvcmNlZnVsIEFjdGlvbiBjYW4gZmVlbCBjb250cm9sbGluZy4gRWFzZSB0aGUgZnVsY3J1bSBzbGlnaHRseSB0b3dhcmQgYmFsYW5jZWQsIHJlc3BlY3RmdWwgQWN0aW9uLicsXG4gICAgaW50cm9UZXJtczogWydyZW4nLCAncmVjaXByb2NpdHknXSxcbiAgICBoaWdobGlnaHRUZXJtczogWydyZW4nLCAncmVjaXByb2NpdHknXSxcbiAgICBhcHByb2FjaGVzOiB7XG4gICAgICBjb25mdWNpYW5pc206IHtcbiAgICAgICAgdHJhZGl0aW9uOiAnY29uZnVjaWFuaXNtJyxcbiAgICAgICAgYWN0aW9uVGl0bGU6ICdJbnZpdGUgUmVjaXByb2NpdHkgJiBTaGFyZWQgRHV0eScsXG4gICAgICAgIGFjdGlvblN1bW1hcnk6ICdDaGVjayBpbiByZXNwZWN0ZnVsbHkgd2l0aCBKb3JkYW4sIGFzayB3aGF0XHUyMDE5cyBibG9ja2luZyB0aGVtLCBhbmQgc3BsaXQgdGhlIHJlbWFpbmluZyBjaGFydHMgY2xlYXJseS4nLFxuICAgICAgICBmZWVkYmFja0lmQ2hvc2VuOlxuICAgICAgICAgICdCZWF1dGlmdWwhIEJ5IGxlYWRpbmcgd2l0aCBSZW4gYW5kIFJlY2lwcm9jaXR5LCBNYXlhIHR1cm5zIGZydXN0cmF0aW9uIGludG8gcmVzcGVjdGZ1bCB0ZWFtd29yay4nLFxuICAgICAgfSxcbiAgICAgIGRhb2lzbToge1xuICAgICAgICB0cmFkaXRpb246ICdkYW9pc20nLFxuICAgICAgICBhY3Rpb25UaXRsZTogJ1N0ZXAgQmFjayAmIExldCBJdCBGbG93JyxcbiAgICAgICAgYWN0aW9uU3VtbWFyeTogJ1dhaXQgd2l0aG91dCBzYXlpbmcgYW55dGhpbmcgYW5kIGhvcGUgSm9yZGFuIGZpbmlzaGVzIHRoZSBjaGFydHMgb24gdGhlaXIgb3duLicsXG4gICAgICAgIGZlZWRiYWNrSWZDaG9zZW46XG4gICAgICAgICAgJ1d1IFdlaSB3b3JrcyBiZXN0IHdoZW4gd2UgZG9uXHUyMDE5dCBmb3JjZSBuYXR1cmUsIGJ1dCBoZXJlIGEgcmVhbCB0ZWFtIGNvbW1pdG1lbnQgbmVlZHMgY2xlYXIsIGNhcmluZyBjb21tdW5pY2F0aW9uIGZpcnN0LiBUcnkgYSB0cmFkaXRpb24gZm9jdXNlZCBvbiByZWxhdGlvbmFsIGR1dHkuJyxcbiAgICAgIH0sXG4gICAgICBidWRkaGlzbToge1xuICAgICAgICB0cmFkaXRpb246ICdidWRkaGlzbScsXG4gICAgICAgIGFjdGlvblRpdGxlOiAnRGV0YWNoIEZyb20gdGhlIEdyYWRlJyxcbiAgICAgICAgYWN0aW9uU3VtbWFyeTogJ1F1aWV0bHkgbGV0IGdvIG9mIGNhcmluZyBhYm91dCB0aGUgcHJvamVjdCByZXN1bHQgYW5kIGFjY2VwdCB3aGF0ZXZlciBoYXBwZW5zLicsXG4gICAgICAgIGZlZWRiYWNrSWZDaG9zZW46XG4gICAgICAgICAgJ01pbmRmdWwgY2FsbSBoZWxwcyBNYXlhIGNvb2wgZG93biwgeWV0IHNpbXBseSBkZXRhY2hpbmcgbGVhdmVzIEpvcmRhbiB1bnN1cHBvcnRlZCBhbmQgdGhlIHRlYW13b3JrIHVucmVzb2x2ZWQuIFdoaWNoIHRyYWRpdGlvbiBlbXBoYXNpemVzIHJlbGF0aW9uYWwgZHV0eSBhbmQgcmVjaXByb2NpdHk/JyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICByZXNvbHV0aW9uVGl0bGU6ICdIYXJtb255IFRocm91Z2ggU2hhcmVkIER1dHknLFxuICAgIHJlc29sdXRpb25SZWZsZWN0aW9uOlxuICAgICAgJ01heWEgY2FsbWx5IGFza2VkIEpvcmRhbiBpZiB0aGUgZ3JhcGggc29mdHdhcmUgd2FzIGNvbmZ1c2luZy4gVG9nZXRoZXIgdGhleSBzcGxpdCB0aGUgZGF0YSB0YWJsZSBhbmQgZmluaXNoZWQgYSBkYXkgZWFybHlcdTIwMTRwcmFjdGljaW5nIENvbmZ1Y2lhbiBSZW4gKGNhcmluZyByZXNwb25zaWJpbGl0eSkgd2l0aCBiYWxhbmNlZCBBY3Rpb24uJyxcbiAgICByZWFsV29ybGRUb29sTmFtZTogJzMtU3RlcCBTaGFyZWQgUmVzcG9uc2liaWxpdHkgQ2hlY2stSW4nLFxuICAgIHJlYWxXb3JsZFRvb2xTdGVwczogW1xuICAgICAgJ0FzayB3aXRoIGN1cmlvc2l0eSAoXCJXaGF0IHBhcnQgZmVlbHMgc3R1Y2s/XCIpIGluc3RlYWQgb2YgYmxhbWUuJyxcbiAgICAgICdBZ3JlZSBvbiB0d28gc21hbGwsIGNsZWFyIHRhc2tzIHdpdGggYSBmcmllbmRseSBjaGVjay1pbiB0aW1lLicsXG4gICAgICAnU2hhcmUgY3JlZGl0IG9wZW5seSB3aGVuIHRoZSB0ZWFtIHN1Y2NlZWRzLicsXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGVvX3BlZXJfcHJlc3N1cmUnLFxuICAgIGluZGV4OiAxLFxuICAgIHN0dWRlbnROYW1lOiAnTGVvJyxcbiAgICBzdHVkZW50R3JhZGU6ICc5dGggR3JhZGUgXHUwMEI3IEdyb3VwIENoYXQnLFxuICAgIHN0dWRlbnRQb3J0cmFpdEtleTogJ3N0dWRlbnRfbGVvJyxcbiAgICBzdHVkZW50UG9ydHJhaXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvc3R1ZGVudF9sZW8ucG5nJyxcbiAgICBjYXRlZ29yeTogJ1BlZXIgUHJlc3N1cmUnLFxuICAgIHRpdGxlOiAnVGhlIFZpcmFsIENsYXNzbWF0ZSBNZW1lJyxcbiAgICBkaWxlbW1hVGV4dDpcbiAgICAgICdJbiBhIG5vaXN5IGFmdGVyLXNjaG9vbCBncm91cCBjaGF0LCBzZXZlcmFsIGZyaWVuZHMgc3RhcnQgdGVhc2luZyBhIHF1aWV0IGNsYXNzbWF0ZSB3aXRoIGFuIGVtYmFycmFzc2luZyBwaG90by4gVGhleSB0YWcgTGVvIGFuZCBkYXJlIGhpbSB0byBhZGQgYSBmdW5ueSBjYXB0aW9uLiBMZW9cdTIwMTlzIGhlYXJ0IHJhY2VzXHUyMDE0aGUgZG9lc25cdTIwMTl0IHdhbnQgdG8gYmUgbWVhbiwgeWV0IGhlIHdvcnJpZXMgdGhleVx1MjAxOWxsIHRlYXNlIGhpbSBuZXh0IGlmIGhlIGRvZXNuXHUyMDE5dCBqb2luIGluLicsXG4gICAgaW5pdGlhbFN0cmVzczogODAsXG4gICAgaWRlYWxUcmFkaXRpb246ICdidWRkaGlzbScsXG4gICAgaWRlYWxTY2FsZVJhbmdlOiBbMjIsIDQ2XSxcbiAgICBiYWxhbmNlSGludExvdzpcbiAgICAgICdCdWRkaGlzdCBNaW5kZnVsbmVzcyBpcyB0aGUgcmlnaHQgY29tcGFzcyBoZXJlLCB0aG91Z2ggc3RheWluZyBhdCBuZWFyLXplcm8gUGF0aWVuY2UgY2FuIGZlZWwgbGlrZSBmcmVlemluZy4gU2hpZnQgc2xpZ2h0bHkgY2xvc2VyIHRvIGNhbG0sIHN0ZWFkeSBQYXRpZW5jZS4nLFxuICAgIGJhbGFuY2VIaW50SGlnaDpcbiAgICAgICdCdWRkaGlzdCBDb21wYXNzaW9uIGZpdHMgTGVvXHUyMDE5cyBkaWxlbW1hLCB5ZXQgcHVzaGluZyB0b28gZmFyIGludG8gcmVhY3RpdmUgQWN0aW9uIGNhbiBlc2NhbGF0ZSBhbiBvbmxpbmUgYXJndW1lbnQuIEVhc2UgdGhlIHNjYWxlIHRvd2FyZCByZWZsZWN0aXZlIFBhdGllbmNlIGZpcnN0LicsXG4gICAgaW50cm9UZXJtczogWydtaW5kZnVsbmVzcyddLFxuICAgIGhpZ2hsaWdodFRlcm1zOiBbJ21pbmRmdWxuZXNzJ10sXG4gICAgYXBwcm9hY2hlczoge1xuICAgICAgY29uZnVjaWFuaXNtOiB7XG4gICAgICAgIHRyYWRpdGlvbjogJ2NvbmZ1Y2lhbmlzbScsXG4gICAgICAgIGFjdGlvblRpdGxlOiAnTGVjdHVyZSB0aGUgV2hvbGUgQ2hhdCcsXG4gICAgICAgIGFjdGlvblN1bW1hcnk6ICdTZW5kIGEgbG9uZyBzcGVlY2ggc2NvbGRpbmcgZXZlcnlvbmUgYWJvdXQgc2Nob29sIHJ1bGVzIHJpZ2h0IGF3YXkuJyxcbiAgICAgICAgZmVlZGJhY2tJZkNob3NlbjpcbiAgICAgICAgICAnU3RhbmRpbmcgdXAgZm9yIHJlc3BlY3QgbWF0dGVycywgYnV0IGEgaGVhdGVkIGxlY3R1cmUgcmlnaHQgbm93IHNwaWtlcyB0ZW5zaW9uIGluIHRoZSBjaGF0LiBGaXJzdCwgTGVvIG5lZWRzIGEgbWluZGZ1bCBwYXVzZSBhbmQgZW1wYXRoeSBmb3IgYm90aCBoaW1zZWxmIGFuZCBoaXMgY2xhc3NtYXRlLicsXG4gICAgICB9LFxuICAgICAgZGFvaXNtOiB7XG4gICAgICAgIHRyYWRpdGlvbjogJ2Rhb2lzbScsXG4gICAgICAgIGFjdGlvblRpdGxlOiAnR28gQWxvbmcgV2l0aCB0aGUgQ3Jvd2QnLFxuICAgICAgICBhY3Rpb25TdW1tYXJ5OiAnRHJpZnQgd2l0aCB0aGUgY2hhdFx1MjAxOXMgbW9tZW50dW0gYW5kIHBvc3QgYSBxdWljayBqb2tlIHNvIG5vYm9keSBub3RpY2VzLicsXG4gICAgICAgIGZlZWRiYWNrSWZDaG9zZW46XG4gICAgICAgICAgJ0dvaW5nIHdpdGggYSBoYXJtZnVsIGNyb3dkIGlzblx1MjAxOXQgdHJ1ZSBXdSBXZWlcdTIwMTRpdCBjYXVzZXMgaGFybSBhbmQgbGVhdmVzIExlbyBmZWVsaW5nIHVuZWFzeS4gV2hpY2ggdHJhZGl0aW9uIGNlbnRlcnMgb24gbWluZGZ1bCBwYXVzZSBhbmQgY29tcGFzc2lvbj8nLFxuICAgICAgfSxcbiAgICAgIGJ1ZGRoaXNtOiB7XG4gICAgICAgIHRyYWRpdGlvbjogJ2J1ZGRoaXNtJyxcbiAgICAgICAgYWN0aW9uVGl0bGU6ICdQYXVzZSBXaXRoIE1pbmRmdWwgQ29tcGFzc2lvbicsXG4gICAgICAgIGFjdGlvblN1bW1hcnk6ICdCcmVhdGhlIHRocm91Z2ggdGhlIHByZXNzdXJlIHRvIGZpdCBpbiwgcmVmdXNlIHRvIHBpbGUgb24sIGFuZCBwcml2YXRlbHkgY2hlY2sgb24gdGhlIGNsYXNzbWF0ZS4nLFxuICAgICAgICBmZWVkYmFja0lmQ2hvc2VuOlxuICAgICAgICAgICdXZWxsIGJhbGFuY2VkISBNaW5kZnVsIFBhdGllbmNlIGxldHMgTGVvIG5vdGljZSB0aGUgZmVhciBvZiBqdWRnbWVudCB3aXRob3V0IG9iZXlpbmcgaXQsIGNob29zaW5nIGdlbnVpbmUgY29tcGFzc2lvbi4nLFxuICAgICAgfSxcbiAgICB9LFxuICAgIHJlc29sdXRpb25UaXRsZTogJ1N0cmVuZ3RoIGluIHRoZSBNaW5kZnVsIFBhdXNlJyxcbiAgICByZXNvbHV0aW9uUmVmbGVjdGlvbjpcbiAgICAgICdMZW8gdG9vayBhIHNsb3cgYnJlYXRoLCByZWNvZ25pemVkIHRoYXQgdGhlIHVyZ2UgdG8gaW1wcmVzcyB0aGUgY2hhdCB3b3VsZCBwYXNzLCBjaGFuZ2VkIHRoZSBzdWJqZWN0IGNhbG1seSwgYW5kIHNlbnQgaGlzIGNsYXNzbWF0ZSBhbiBlbmNvdXJhZ2luZyBtZXNzYWdlLiBDb21wYXNzaW9uIGxvd2VyZWQgZXZlcnlvbmVcdTIwMTlzIHN0cmVzcy4nLFxuICAgIHJlYWxXb3JsZFRvb2xOYW1lOiAnVGhlIDEwLVNlY29uZCBEaWdpdGFsIFBhdXNlJyxcbiAgICByZWFsV29ybGRUb29sU3RlcHM6IFtcbiAgICAgICdOb3RpY2UgYm9keSB0ZW5zaW9uIChyYWNpbmcgaGVhcnQsIHVyZ2UgdG8gcmVwbHkgZmFzdCkgYmVmb3JlIHR5cGluZy4nLFxuICAgICAgJ0FzazogXCJEb2VzIHRoaXMgcHJvdGVjdCBzb21lb25lXHUyMDE5cyBkaWduaXR5LCBvciBmZWVkIGEgcGlsZS1vbj9cIicsXG4gICAgICAnUmVkaXJlY3QgdGhlIGdyb3VwIG9yIG9mZmVyIHF1aWV0LCBraW5kIHN1cHBvcnQgZGlyZWN0bHkuJyxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcml5YV9leGFtX2FueGlldHknLFxuICAgIGluZGV4OiAyLFxuICAgIHN0dWRlbnROYW1lOiAnUHJpeWEnLFxuICAgIHN0dWRlbnRHcmFkZTogJzExdGggR3JhZGUgXHUwMEI3IE1pZHRlcm0gV2VlaycsXG4gICAgc3R1ZGVudFBvcnRyYWl0S2V5OiAnc3R1ZGVudF9wcml5YScsXG4gICAgc3R1ZGVudFBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3N0dWRlbnRfcHJpeWEucG5nJyxcbiAgICBjYXRlZ29yeTogJ1BlcnNvbmFsIFN0cmVzcycsXG4gICAgdGl0bGU6ICdUaGUgMiBBLk0uIFN0dWR5IFNwaXJhbCcsXG4gICAgZGlsZW1tYVRleHQ6XG4gICAgICAnUHJpeWEgaGFzIGEgYmlnIGNoZW1pc3RyeSBtaWR0ZXJtIHRvbW9ycm93LiBBZnRlciBtaXNzaW5nIHR3byBwcmFjdGljZSBwcm9ibGVtcywgc2hlIGRyYW5rIGljZWQgY29mZmVlIGFuZCBkZWNpZGVkIHRvIGZvcmNlIGhlcnNlbGYgdG8gcmUtcmVhZCBldmVyeSBjaGFwdGVyIHVudGlsIGRhd24uIE5vdyB0aGUgZm9ybXVsYXMgYmx1ciB0b2dldGhlciBhbmQgaGVyIHN0cmVzcyBpcyBjbGltYmluZy4nLFxuICAgIGluaXRpYWxTdHJlc3M6IDg0LFxuICAgIGlkZWFsVHJhZGl0aW9uOiAnZGFvaXNtJyxcbiAgICBpZGVhbFNjYWxlUmFuZ2U6IFsxOCwgNDRdLFxuICAgIGJhbGFuY2VIaW50TG93OlxuICAgICAgJ0Rhb2lzdCBXdSBXZWkgaXMgZXhhY3RseSB3aGF0IFByaXlhIG5lZWRzLCB0aG91Z2ggdG90YWwgaW5hY3Rpb24gbWlnaHQgbGVhdmUgaGVyIGZlZWxpbmcgdW5wcmVwYXJlZC4gTnVkZ2Ugc2xpZ2h0bHkgdG93YXJkIGdlbnRsZSwgcmVzdG9yYXRpdmUgUGF0aWVuY2UuJyxcbiAgICBiYWxhbmNlSGludEhpZ2g6XG4gICAgICAnRGFvaXN0IFd1IFdlaSBpbnZpdGVzIFByaXlhIHRvIHN0b3AgZmlnaHRpbmcgaGVyIGV4aGF1c3Rpb25cdTIwMTRwdXNoaW5nIHRoZSBzY2FsZSB0b3dhcmQgaGlnaCBBY3Rpb24gcmVwZWF0cyB0aGUgZm9yY2luZyBoYWJpdC4gU2xpZGUgdG93YXJkIGNhbG0gUGF0aWVuY2UuJyxcbiAgICBpbnRyb1Rlcm1zOiBbJ3d1X3dlaSddLFxuICAgIGhpZ2hsaWdodFRlcm1zOiBbJ3d1X3dlaSddLFxuICAgIGFwcHJvYWNoZXM6IHtcbiAgICAgIGNvbmZ1Y2lhbmlzbToge1xuICAgICAgICB0cmFkaXRpb246ICdjb25mdWNpYW5pc20nLFxuICAgICAgICBhY3Rpb25UaXRsZTogJ0RvdWJsZSBEb3duIG9uIERpc2NpcGxpbmUnLFxuICAgICAgICBhY3Rpb25TdW1tYXJ5OiAnRm9yY2UgaGVyc2VsZiB0byBzdGF5IGF3YWtlIGFuZCBkcmlsbCB0aHJlZSBtb3JlIHByYWN0aWNlIHNoZWV0cyBvdXQgb2Ygc3RyaWN0IGR1dHkuJyxcbiAgICAgICAgZmVlZGJhY2tJZkNob3NlbjpcbiAgICAgICAgICAnTGlmZWxvbmcgbGVhcm5pbmcgaXMgbm9ibGUsIGJ1dCBmb3JjaW5nIGFuIGV4aGF1c3RlZCBicmFpbiBwYXN0IG1pZG5pZ2h0IHdvcmtzIGFnYWluc3QgaG93IG1lbW9yeSBhY3R1YWxseSBjb25zb2xpZGF0ZXMuIFdoaWNoIHRyYWRpdGlvbiB0ZWFjaGVzIHdvcmtpbmcgd2l0aCBuYXR1cmVcdTIwMTlzIGdyYWluPycsXG4gICAgICB9LFxuICAgICAgZGFvaXNtOiB7XG4gICAgICAgIHRyYWRpdGlvbjogJ2Rhb2lzbScsXG4gICAgICAgIGFjdGlvblRpdGxlOiAnSG9ub3IgTmF0dXJhbCBSaHl0aG0gKFd1IFdlaSknLFxuICAgICAgICBhY3Rpb25TdW1tYXJ5OiAnUmV2aWV3IGp1c3QgdGhlIHR3byB0cmlja3kgY29uY2VwdHMgZm9yIDE1IGNhbG0gbWludXRlcywgZHJpbmsgd2F0ZXIsIGFuZCBzbGVlcCBzbyBtZW1vcnkgc2V0dGxlcyBuYXR1cmFsbHkuJyxcbiAgICAgICAgZmVlZGJhY2tJZkNob3NlbjpcbiAgICAgICAgICAnU2VyZW5lIHdpc2RvbSEgV29ya2luZyB3aXRoIGhlciBtaW5kXHUyMDE5cyBuYXR1cmFsIHNsZWVwLWFuZC1tZW1vcnkgcmh5dGhtIGlzIGNsYXNzaWMgV3UgV2VpLicsXG4gICAgICB9LFxuICAgICAgYnVkZGhpc206IHtcbiAgICAgICAgdHJhZGl0aW9uOiAnYnVkZGhpc20nLFxuICAgICAgICBhY3Rpb25UaXRsZTogJ0lnbm9yZSB0aGUgRXhhbSBBbHRvZ2V0aGVyJyxcbiAgICAgICAgYWN0aW9uU3VtbWFyeTogJ0Nsb3NlIHRoZSBub3RlYm9vayBpbiBmcnVzdHJhdGlvbiBhbmQgZGVjaWRlIHN0dWR5aW5nIGRvZXMgbm90IG1hdHRlciBhdCBhbGwuJyxcbiAgICAgICAgZmVlZGJhY2tJZkNob3NlbjpcbiAgICAgICAgICAnTGV0dGluZyBnbyBvZiBwYW5pYyBpcyBoZWxwZnVsLCB5ZXQgUHJpeWEgc3RpbGwgYmVuZWZpdHMgZnJvbSBhIGdlbnRsZSwgbmF0dXJhbCBzdHVkeSByaHl0aG0gcmF0aGVyIHRoYW4gZ2l2aW5nIHVwLiBUcnkgRGFvaXN0IGVmZm9ydGxlc3MgZmxvdy4nLFxuICAgICAgfSxcbiAgICB9LFxuICAgIHJlc29sdXRpb25UaXRsZTogJ0VmZm9ydGxlc3MgRm9jdXMgT3ZlciBCdXJub3V0JyxcbiAgICByZXNvbHV0aW9uUmVmbGVjdGlvbjpcbiAgICAgICdJbnN0ZWFkIG9mIGZvcmNpbmcgdGhyb3VnaCBicmFpbiBmb2csIFByaXlhIHdyb3RlIGRvd24gdGhlIHR3byBmb3JtdWxhcyBjbGVhbmx5LCByZXN0ZWQgZm9yIGVpZ2h0IGhvdXJzLCBhbmQgd2Fsa2VkIGludG8gdGhlIGV4YW0gY2xlYXItaGVhZGVkXHUyMDE0ZGlzY292ZXJpbmcgdGhhdCBEYW9pc3QgV3UgV2VpIGFjaGlldmVzIG1vcmUgd2l0aCBsZXNzIHN0cmFpbi4nLFxuICAgIHJlYWxXb3JsZFRvb2xOYW1lOiAnRW5lcmd5LVJoeXRobSBTdHVkeSBQbGFuJyxcbiAgICByZWFsV29ybGRUb29sU3RlcHM6IFtcbiAgICAgICdTdHVkeSBpbiAyNS1taW51dGUgZm9jdXNlZCB3YXZlcyBmb2xsb3dlZCBieSBhIDUtbWludXRlIHN0cmV0Y2guJyxcbiAgICAgICdTdG9wIGNyYW1taW5nIHdoZW4gc2VudGVuY2VzIGJsdXJcdTIwMTRzbGVlcCBsb2NrcyBpbiBtZW1vcnkuJyxcbiAgICAgICdUYXJnZXQgMlx1MjAxMzMga2V5IHdlYWsgc3BvdHMgaW5zdGVhZCBvZiByZS1yZWFkaW5nIGV2ZXJ5dGhpbmcuJyxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYW1fY2x1Yl9sZWFkZXJzaGlwJyxcbiAgICBpbmRleDogMyxcbiAgICBzdHVkZW50TmFtZTogJ1NhbScsXG4gICAgc3R1ZGVudEdyYWRlOiAnMTB0aCBHcmFkZSBcdTAwQjcgUm9ib3RpY3MgQ2x1YicsXG4gICAgc3R1ZGVudFBvcnRyYWl0S2V5OiAnc3R1ZGVudF9zYW0nLFxuICAgIHN0dWRlbnRQb3J0cmFpdFBhdGg6ICdhc3NldHMvc3ByaXRlcy9zdHVkZW50X3NhbS5wbmcnLFxuICAgIGNhdGVnb3J5OiAnTGVhZGVyc2hpcCBGYWlybmVzcycsXG4gICAgdGl0bGU6ICdXaG8gU3BlYWtzIGF0IHRoZSBTaG93Y2FzZT8nLFxuICAgIGRpbGVtbWFUZXh0OlxuICAgICAgJ1NhbSBpcyBjYXB0YWluIG9mIHRoZSBSb2JvdGljcyBDbHViLiBUd28gY2xvc2UgZnJpZW5kcyB3aG8gYnVpbHQgdGhlIHJvYm90IGFybSBpbnNpc3Qgb25seSBzZW5pb3JzIHNob3VsZCBwcmVzZW50IGF0IHRoZSBzY2hvb2wgc2hvd2Nhc2UsIHdoaWxlIGEgY3JlYXRpdmUgZnJlc2htYW4gd2hvIGNvZGVkIHRoZSBzZW5zb3JzIGZlZWxzIHNodXQgb3V0LiBUZW5zaW9uIGlzIHNwbGl0dGluZyB0aGUgY2x1Yi4nLFxuICAgIGluaXRpYWxTdHJlc3M6IDc2LFxuICAgIGlkZWFsVHJhZGl0aW9uOiAnY29uZnVjaWFuaXNtJyxcbiAgICBpZGVhbFNjYWxlUmFuZ2U6IFs1OCwgODJdLFxuICAgIGJhbGFuY2VIaW50TG93OlxuICAgICAgJ0NvbmZ1Y2lhbiBDaXZpYyBIYXJtb255IGlzIHRoZSByaWdodCBwYXRoLCBidXQgc3RheWluZyB0b28gcGFzc2l2ZSBsZXRzIHVuZmFpcm5lc3MgbGluZ2VyLiBNb3ZlIHRoZSBzY2FsZSB0b3dhcmQgc3RlYWR5LCBwcmluY2lwbGVkIEFjdGlvbi4nLFxuICAgIGJhbGFuY2VIaW50SGlnaDpcbiAgICAgICdHcmVhdCBpbnN0aW5jdCB3aXRoIENvbmZ1Y2lhbiBsZWFkZXJzaGlwLCB0aG91Z2ggcHVzaGluZyB0byBleHRyZW1lIEFjdGlvbiBjb3VsZCBmZWVsIGRpY3RhdG9yaWFsLiBTZXR0bGUgaW50byBjb25maWRlbnQsIGNvbGxhYm9yYXRpdmUgQWN0aW9uLicsXG4gICAgaW50cm9UZXJtczogWydjaXZpY19oYXJtb255J10sXG4gICAgaGlnaGxpZ2h0VGVybXM6IFsnY2l2aWNfaGFybW9ueScsICdyZWNpcHJvY2l0eSddLFxuICAgIGFwcHJvYWNoZXM6IHtcbiAgICAgIGNvbmZ1Y2lhbmlzbToge1xuICAgICAgICB0cmFkaXRpb246ICdjb25mdWNpYW5pc20nLFxuICAgICAgICBhY3Rpb25UaXRsZTogJ0xlYWQgV2l0aCBGYWlyIENpdmljIEhhcm1vbnknLFxuICAgICAgICBhY3Rpb25TdW1tYXJ5OiAnTW9kZWwgZmFpciBsZWFkZXJzaGlwIGJ5IHNldHRpbmcgYSBzaGFyZWQgcHJlc2VudGF0aW9uIHJvdGF0aW9uIHdoZXJlIGJ1aWxkZXJzIGFuZCBjb2RlcnMgZWFjaCBwcmVzZW50IHRoZWlyIGNyYWZ0LicsXG4gICAgICAgIGZlZWRiYWNrSWZDaG9zZW46XG4gICAgICAgICAgJ0luc3BpcmluZyBsZWFkZXJzaGlwISBDaXZpYyBIYXJtb255IGJsZW5kcyBldmVyeSBtZW1iZXJcdTIwMTlzIHN0cmVuZ3RocyB1bmRlciBmYWlyLCB0cmFuc3BhcmVudCBleHBlY3RhdGlvbnMuJyxcbiAgICAgIH0sXG4gICAgICBkYW9pc206IHtcbiAgICAgICAgdHJhZGl0aW9uOiAnZGFvaXNtJyxcbiAgICAgICAgYWN0aW9uVGl0bGU6ICdMZXQgVGhlbSBTb3J0IEl0IE91dCBBbG9uZScsXG4gICAgICAgIGFjdGlvblN1bW1hcnk6ICdBdm9pZCBtYWtpbmcgYW55IGNsdWIgcnVsZSBhbmQgbGV0IHRoZSBsb3VkZXN0IHZvaWNlcyBkZWNpZGUgd2hvIHByZXNlbnRzLicsXG4gICAgICAgIGZlZWRiYWNrSWZDaG9zZW46XG4gICAgICAgICAgJ1doZW4gYSBsZWFkZXIgc3RlcHMgYmFjayBjb21wbGV0ZWx5IGR1cmluZyB1bmZhaXIgZXhjbHVzaW9uLCBxdWlldGVyIHN0dWRlbnRzIGxvc2UgdGhlaXIgdm9pY2UuIFdoaWNoIHRyYWRpdGlvbiBlbXBoYXNpemVzIGZhaXIgY2l2aWMgaGFybW9ueSBhbmQgbGVhZGVyc2hpcCBieSBleGFtcGxlPycsXG4gICAgICB9LFxuICAgICAgYnVkZGhpc206IHtcbiAgICAgICAgdHJhZGl0aW9uOiAnYnVkZGhpc20nLFxuICAgICAgICBhY3Rpb25UaXRsZTogJ0NhbmNlbCB0aGUgU2hvd2Nhc2UgU3BlZWNoJyxcbiAgICAgICAgYWN0aW9uU3VtbWFyeTogJ1JlbW92ZSB0aGUgcHJlc2VudGF0aW9uIGVudGlyZWx5IHNvIG5vYm9keSBmZWVscyBhdHRhY2hlZCB0byB0aGUgc3BvdGxpZ2h0LicsXG4gICAgICAgIGZlZWRiYWNrSWZDaG9zZW46XG4gICAgICAgICAgJ05vbi1hdHRhY2htZW50IGVhc2VzIGVnbywgeWV0IHRoZSBjbHViIHdvcmtlZCBoYXJkIHRvIHNoYXJlIHRoZWlyIHJvYm90ISBTYW0gY2FuIGd1aWRlIHRoZSBncm91cCB0b3dhcmQgZmFpciwgaW5jbHVzaXZlIENpdmljIEhhcm1vbnkuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICByZXNvbHV0aW9uVGl0bGU6ICdNYW55IFZvaWNlcywgT25lIEhhcm1vbnknLFxuICAgIHJlc29sdXRpb25SZWZsZWN0aW9uOlxuICAgICAgJ1NhbSB0aGFua2VkIHRoZSBzZW5pb3JzIGZvciB0aGVpciBjcmFmdHNtYW5zaGlwIGFuZCBwYWlyZWQgdGhlbSB3aXRoIHRoZSBmcmVzaG1hbiBjb2RlciBzbyBlYWNoIHByZXNlbnRlZCBhIHR3by1taW51dGUgc2VnbWVudC4gVHJ1ZSBDb25mdWNpYW4gbGVhZGVyc2hpcCBlYXJucyB0cnVzdCB0aHJvdWdoIGZhaXJuZXNzLCBub3QgZmF2b3JpdGlzbS4nLFxuICAgIHJlYWxXb3JsZFRvb2xOYW1lOiAnRmFpciBWb2ljZSBSb3RhdGlvbicsXG4gICAgcmVhbFdvcmxkVG9vbFN0ZXBzOiBbXG4gICAgICAnQWNrbm93bGVkZ2UgZXhwZXJpZW5jZWQgY29udHJpYnV0b3JzIHdoaWxlIHdlbGNvbWluZyBuZXdjb21lcnMuJyxcbiAgICAgICdBc3NpZ24gdmlzaWJsZSByb2xlcyBiYXNlZCBvbiBlYWNoIHBlcnNvblx1MjAxOXMgcmVhbCB3b3JrLCBub3QgcG9wdWxhcml0eS4nLFxuICAgICAgJ1B1Ymxpc2ggY2xlYXIsIGZhaXIgZ3VpZGVsaW5lcyBiZWZvcmUgc2hvd2Nhc2UgZGF5LicsXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAna2FpX2Z1dHVyZV91bmNlcnRhaW50eScsXG4gICAgaW5kZXg6IDQsXG4gICAgc3R1ZGVudE5hbWU6ICdLYWknLFxuICAgIHN0dWRlbnRHcmFkZTogJzEydGggR3JhZGUgXHUwMEI3IEdyYWR1YXRpb24gU2Vhc29uJyxcbiAgICBzdHVkZW50UG9ydHJhaXRLZXk6ICdzdHVkZW50X2thaScsXG4gICAgc3R1ZGVudFBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3N0dWRlbnRfa2FpLnBuZycsXG4gICAgY2F0ZWdvcnk6ICdMaWZlIFRyYW5zaXRpb25zJyxcbiAgICB0aXRsZTogJ0Nyb3Nzcm9hZHMgQWZ0ZXIgR3JhZHVhdGlvbicsXG4gICAgZGlsZW1tYVRleHQ6XG4gICAgICAnRXZlcnlvbmUgaW4gS2FpXHUyMDE5cyBzZW5pb3IgaG9tZXJvb20gc2VlbXMgY2VydGFpbiBhYm91dCB0aGVpciBjb2xsZWdlIG9yIGNhcmVlciBwYXRoLiBLYWkgbG92ZXMgYm90aCBhcnQgYW5kIGVudmlyb25tZW50YWwgc2NpZW5jZSBhbmQgZmVlbHMgcGFyYWx5emVkXHUyMDE0d29ycmllZCB0aGF0IHBpY2tpbmcgdGhlIFwid3JvbmdcIiBmaXJzdCBzdGVwIHdpbGwgcnVpbiBldmVyeXRoaW5nIGZvcmV2ZXIuJyxcbiAgICBpbml0aWFsU3RyZXNzOiA3OCxcbiAgICBpZGVhbFRyYWRpdGlvbjogJ2J1ZGRoaXNtJyxcbiAgICBpZGVhbFNjYWxlUmFuZ2U6IFszOCwgNjJdLFxuICAgIGJhbGFuY2VIaW50TG93OlxuICAgICAgJ0J1ZGRoaXN0IEltcGVybWFuZW5jZSBicmluZ3MgcmVhbCByZWxpZWYsIHlldCBsZWFuaW5nIHRvbyBmYXIgdG93YXJkIFBhdGllbmNlIGtlZXBzIEthaSBzdHVjayBvbiB0aGUgc2lkZWxpbmVzLiBBaW0gZm9yIHRoZSBzZXJlbmUgbWlkZGxlIGJhbGFuY2UuJyxcbiAgICBiYWxhbmNlSGludEhpZ2g6XG4gICAgICAnQnVkZGhpc3QgbWluZGZ1bG5lc3MgaGVscHMgS2FpIGJyZWF0aGUgdGhyb3VnaCBjb21wYXJpc29uLCB5ZXQgcnVzaGluZyB0b3dhcmQgaGlnaCBBY3Rpb24gZmVlZHMgdGhlIHBhbmljIHRvIGRlY2lkZSBldmVyeXRoaW5nIHRvZGF5LiBGaW5kIHRoZSBjZW50ZXJlZCBtaWRkbGUgYmFsYW5jZS4nLFxuICAgIGludHJvVGVybXM6IFsnaW1wZXJtYW5lbmNlJywgJ2hhcm1vbnlfam91cm5hbCddLFxuICAgIGhpZ2hsaWdodFRlcm1zOiBbJ2ltcGVybWFuZW5jZScsICdtaW5kZnVsbmVzcyddLFxuICAgIGFwcHJvYWNoZXM6IHtcbiAgICAgIGNvbmZ1Y2lhbmlzbToge1xuICAgICAgICB0cmFkaXRpb246ICdjb25mdWNpYW5pc20nLFxuICAgICAgICBhY3Rpb25UaXRsZTogJ0NvcHkgdGhlIFNhZmVzdCBUcmFkaXRpb25hbCBQYXRoJyxcbiAgICAgICAgYWN0aW9uU3VtbWFyeTogJ1BpY2sgd2hhdGV2ZXIgcHJlc3RpZ2lvdXMgbWFqb3IgaW1wcmVzc2VzIG90aGVycyBtb3N0LCBpZ25vcmluZyBLYWlcdTIwMTlzIGN1cmlvc2l0eS4nLFxuICAgICAgICBmZWVkYmFja0lmQ2hvc2VuOlxuICAgICAgICAgICdSZXNwZWN0aW5nIG1lbnRvcnMgaXMgdmFsdWFibGUsIHlldCBjaG9vc2luZyBwdXJlbHkgb3V0IG9mIGNvbXBhcmlzb24gbWlzc2VzIEthaVx1MjAxOXMgZGVlcGVyIGZlYXIgb2YgY2hhbmdlLiBXaGljaCB0cmFkaXRpb24gdGVhY2hlcyBJbXBlcm1hbmVuY2UgYW5kIGNhbG0gZGV0YWNobWVudCBmcm9tIGNvbXBhcmlzb24/JyxcbiAgICAgIH0sXG4gICAgICBkYW9pc206IHtcbiAgICAgICAgdHJhZGl0aW9uOiAnZGFvaXNtJyxcbiAgICAgICAgYWN0aW9uVGl0bGU6ICdTa2lwIEFsbCBBcHBsaWNhdGlvbnMgVGhpcyBZZWFyJyxcbiAgICAgICAgYWN0aW9uU3VtbWFyeTogJ01ha2UgemVybyBwbGFucyBhdCBhbGwgYW5kIHdhaXQgZm9yIGEgY29tcGxldGVseSByYW5kb20gc2lnbi4nLFxuICAgICAgICBmZWVkYmFja0lmQ2hvc2VuOlxuICAgICAgICAgICdFYXNpbmcgcGVyZmVjdGlvbmlzbSBoZWxwcywgYnV0IEthaSBzdGlsbCB3YW50cyBhIHRob3VnaHRmdWwgbmV4dCBzdGVwXHUyMDE0aGVsZCBsaWdodGx5LCBub3QgYWJhbmRvbmVkLiBMb29rIHRvIEltcGVybWFuZW5jZSBhbmQgYmFsYW5jZWQgbWluZGZ1bG5lc3MuJyxcbiAgICAgIH0sXG4gICAgICBidWRkaGlzbToge1xuICAgICAgICB0cmFkaXRpb246ICdidWRkaGlzbScsXG4gICAgICAgIGFjdGlvblRpdGxlOiAnRW1icmFjZSBJbXBlcm1hbmVuY2UgJiBCYWxhbmNlZCBTdGVwcycsXG4gICAgICAgIGFjdGlvblN1bW1hcnk6ICdSZWNvZ25pemUgdGhhdCBjYXJlZXJzIGV2b2x2ZSBvdmVyIHRpbWUsIHJlbGVhc2UgY29tcGFyaXNvbiB0byBwZWVycywgYW5kIGFwcGx5IHRvIGZsZXhpYmxlIHByb2dyYW1zIGJsZW5kaW5nIGFydCBhbmQgc2NpZW5jZS4nLFxuICAgICAgICBmZWVkYmFja0lmQ2hvc2VuOlxuICAgICAgICAgICdQcm9mb3VuZCBiYWxhbmNlISBIb2xkaW5nIHRoZSBmdXR1cmUgbGlnaHRseSB3aGlsZSB0YWtpbmcgc3RlYWR5LCBjZW50ZXJlZCBzdGVwcyB0cmFuc2Zvcm1zIGFueGlldHkgaW50byBjdXJpb3NpdHkuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICByZXNvbHV0aW9uVGl0bGU6ICdXYWxraW5nIEZvcndhcmQgV2l0aCBhbiBPcGVuIEhhbmQnLFxuICAgIHJlc29sdXRpb25SZWZsZWN0aW9uOlxuICAgICAgJ0thaSByZWFsaXplZCB0aGF0IGEgZmlyc3Qgc3RlcCBhZnRlciBoaWdoIHNjaG9vbCBpcyBhIGRvb3J3YXksIG5vdCBhIGNhZ2UuIEJ5IHBhaXJpbmcgQnVkZGhpc3QgSW1wZXJtYW5lbmNlIHdpdGggYSBjZW50ZXJlZCBiYWxhbmNlIG9mIFBhdGllbmNlIGFuZCBBY3Rpb24sIEthaSBwbGFubmVkIHR3byBleGNpdGluZyBpbnRlcmRpc2NpcGxpbmFyeSB2aXNpdHMuJyxcbiAgICByZWFsV29ybGRUb29sTmFtZTogJ09wZW4tSGFuZCBOZXh0IFN0ZXAgUGxhbicsXG4gICAgcmVhbFdvcmxkVG9vbFN0ZXBzOiBbXG4gICAgICAnU2VwYXJhdGUgY3VyaW9zaXR5IChcIldoYXQgZXhjaXRlcyBtZT9cIikgZnJvbSBjb21wYXJpc29uIChcIldoYXQgYXJlIHBlZXJzIGRvaW5nP1wiKS4nLFxuICAgICAgJ1JlbWVtYmVyIHBhdGhzIGNhbiBncm93IGFuZCBwaXZvdFx1MjAxNGZvY3VzIG9uIHRoZSBuZXh0IGdvb2Qgc3RlcCwgbm90IGZvcmV2ZXIuJyxcbiAgICAgICdDb21iaW5lIHBhdGllbmNlIChyZWZsZWN0aW9uKSB3aXRoIG9uZSBjb25jcmV0ZSBhY3Rpb24gZWFjaCB3ZWVrLicsXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHV0b3JpYWxTdGVwRGF0YSB7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJvZHk6IHN0cmluZztcbiAgdGlwOiBzdHJpbmc7XG4gIGhpZ2hsaWdodFRhcmdldDogJ2Rlc2snIHwgJ3NjYWxlJyB8ICdjYXJkcycgfCAnc3RyZXNzJztcbn1cblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBEYXRhW10gPSBbXG4gIHtcbiAgICB0aXRsZTogJ1dlbGNvbWUgdG8gdGhlIEhhcm1vbnkgRGVzaycsXG4gICAgYm9keTogJ1lvdSBhcmUgYSBjb21wYXJhdGl2ZS1waGlsb3NvcGh5IHNjaG9sYXIuIEtcdTIwMTMxMiBzdHVkZW50cyB2aXNpdCB5b3VyIHNlcmVuZSBkZXNrIGZhY2luZyBldmVyeWRheSBkaWxlbW1hc1x1MjAxNHRlYW13b3JrIGNvbmZsaWN0cywgcGVlciBwcmVzc3VyZSwgZXhhbSBzdHJlc3MsIGFuZCBsZWFkZXJzaGlwIGNob2ljZXMuJyxcbiAgICB0aXA6ICdSZWFkIGVhY2ggc3R1ZGVudFx1MjAxOXMgc3RvcnkgY2FsbWx5LiBVbmRlcmxpbmVkIHRlcm1zIGNhbiBiZSB0YXBwZWQgYW55dGltZSBmb3IgcGxhaW4tRW5nbGlzaCBleHBsYW5hdGlvbnMuJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdkZXNrJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnQWRqdXN0IHRoZSBCYWxhbmNlIFNjYWxlIEZ1bGNydW0nLFxuICAgIGJvZHk6ICdFdmVyeSBkaWxlbW1hIGNhbGxzIGZvciB0aGUgcmlnaHQgYmxlbmQgb2YgUGF0aWVuY2UgKHJlZmxlY3RpdmUgc3RpbGxuZXNzIG9uIHRoZSBsZWZ0KSBhbmQgQWN0aW9uIChwcm9hY3RpdmUgZW5nYWdlbWVudCBvbiB0aGUgcmlnaHQpLicsXG4gICAgdGlwOiAnRHJhZyB0aGUgZ29sZGVuIHNjYWxlIGRpcmVjdGx5IG9uIHRoZSBkZXNrLCB1c2UgdGhlIHNsaWRlciwgb3IgcHJlc3MgTGVmdCAvIFJpZ2h0IGtleXMgdG8gdHVuZSB0aGUgYmFsYW5jZS4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ3NjYWxlJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnQ2hvb3NlIGEgV2lzZG9tIFRyYWRpdGlvbicsXG4gICAgYm9keTogJ1NlbGVjdCBvbmUgb2YgdGhyZWUgY29tcGxlbWVudGFyeSBFYXN0ZXJuIHRyYWRpdGlvbnNcdTIwMTRDb25mdWNpYW5pc20gKFJlbiAmIENpdmljIEhhcm1vbnkpLCBEYW9pc20gKFd1IFdlaSBlZmZvcnRsZXNzIGZsb3cpLCBvciBCdWRkaGlzbSAoTWluZGZ1bG5lc3MgJiBDb21wYXNzaW9uKVx1MjAxNHRoZW4gdGFwIEFwcGx5IFdpc2RvbS4nLFxuICAgIHRpcDogJ0VhY2ggdHJhZGl0aW9uIHNoaW5lcyBpbiBkaWZmZXJlbnQgc2l0dWF0aW9uc1x1MjAxNG5vbmUgaXMgXCJiZXR0ZXIsXCIgdGhleSB3b3JrIHRvZ2V0aGVyIGxpa2UgdG9vbHMgaW4gYSBzY2hvbGFyXHUyMDE5cyBraXQuJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdjYXJkcycsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1dhdGNoIHRoZSBTdHJlc3MgSGVhcnRiZWF0ICYgTG90dXMnLFxuICAgIGJvZHk6ICdUaGUgZ2xvd2luZyBIZWFydGJlYXQgTWV0ZXIgdHJhY2tzIHRoZSBzdHVkZW50XHUyMDE5cyBzdHJlc3MgKDBcdTIwMTMxMDAlKS4gQmFsYW5jZWQgd2lzZG9tIGxvd2VycyBzdHJlc3MgYW5kIGJsb29tcyBhbiBpbmstd2FzaCBsb3R1cyBiZW5lYXRoIHRoZWlyIGZlZXQsIHVubG9ja2luZyBhIHJlYWwtd29ybGQgc2tpbGwgZm9yIHlvdXIgSGFybW9ueSBKb3VybmFsLicsXG4gICAgdGlwOiAnSWYgYSBjaG9pY2UgcmFpc2VzIHN0cmVzcywgcmVhZCB0aGUgZ2VudGxlIGhpbnQsIGFkanVzdCB5b3VyIHNjYWxlIG9yIHRyYWRpdGlvbiwgYW5kIHRyeSBhZ2FpbiEnLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ3N0cmVzcycsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFNDRU5BUklPUywgVFJBRElUSU9OUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBUcmFkaXRpb25JZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRmxvYXRpbmdQZXRhbCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByb3Q6IG51bWJlcjtcbiAgdnJvdDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBSaXBwbGVSaW5nIHtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQmxvb21TcGFya2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRGVza1NjZW5lQ2FsbGJhY2tzIHtcbiAgb25TY2FsZURyYWc6ICh2YWx1ZTogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkhlYXJ0YmVhdFB1bHNlOiAoc3RyZXNzOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2NlbmVSZWFkeTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEhhcm1vbnlEZXNrU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrczogRGVza1NjZW5lQ2FsbGJhY2tzIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBhbWJpZW50R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYXVyYUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxvdHVzU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxvdHVzSGFsb1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwb3J0cmFpdE1hc2tHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3R1ZGVudFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBlbWJsZW1TcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2NhbGVHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzY2FsZUhpdFpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgcHJpdmF0ZSBwYXRpZW5jZUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgYWN0aW9uTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzdHVkZW50TmFtZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHBldGFsczogRmxvYXRpbmdQZXRhbFtdID0gW107XG4gIHByaXZhdGUgcmlwcGxlczogUmlwcGxlUmluZ1tdID0gW107XG4gIHByaXZhdGUgc3BhcmtsZXM6IEJsb29tU3BhcmtsZVtdID0gW107XG5cbiAgLy8gVmlzdWFsIHN0YXRlIHN5bmNlZCBmcm9tIGdhbWUgY29udHJvbGxlclxuICBwcml2YXRlIHNjcmVlbk1vZGU6ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzdHJlc3MgPSA2ODtcbiAgcHJpdmF0ZSBkaXNwbGF5U3RyZXNzID0gNjg7XG4gIHByaXZhdGUgdGFyZ2V0U2NhbGVWYWx1ZSA9IDUwO1xuICBwcml2YXRlIGN1cnJlbnRTY2FsZVZhbHVlID0gNTA7XG4gIHByaXZhdGUgc2NhbGVWZWxvY2l0eSA9IDA7XG4gIHByaXZhdGUgc2VsZWN0ZWRUcmFkaXRpb246IFRyYWRpdGlvbklkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbG90dXNBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb3R1c1Byb2dyZXNzID0gMDtcblxuICAvLyBMYXlvdXQgYW5jaG9yc1xuICBwcml2YXRlIGRlc2tDZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIHN0dWRlbnRZID0gMjEwO1xuICBwcml2YXRlIHNjYWxlQ2VudGVyWSA9IDM5MDtcbiAgcHJpdmF0ZSBkZXNrU2NhbGVGYWN0b3IgPSAxO1xuXG4gIC8vIEFuaW1hdGlvbiB0aW1lcnNcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBiZWF0UGhhc2UgPSAwO1xuICBwcml2YXRlIGRyYWdnaW5nU2NhbGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnSGFybW9ueURlc2tTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0Q2FsbGJhY2tzKGNhbGxiYWNrczogRGVza1NjZW5lQ2FsbGJhY2tzKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hhcm1vbnlfZGVza19iZycsICdhc3NldHMvYmFja2dyb3VuZHMvaGFybW9ueV9kZXNrX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbG90dXNfYmxvb20nLCAnYXNzZXRzL3Nwcml0ZXMvbG90dXNfYmxvb20ucG5nJyk7XG5cbiAgICBmb3IgKGNvbnN0IHMgb2YgU0NFTkFSSU9TKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2Uocy5zdHVkZW50UG9ydHJhaXRLZXksIHMuc3R1ZGVudFBvcnRyYWl0UGF0aCk7XG4gICAgfVxuICAgIGZvciAoY29uc3Qga2V5IG9mIE9iamVjdC5rZXlzKFRSQURJVElPTlMpIGFzIFRyYWRpdGlvbklkW10pIHtcbiAgICAgIGNvbnN0IHQgPSBUUkFESVRJT05TW2tleV07XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UodC5lbWJsZW1LZXksIHQuZW1ibGVtUGF0aCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuYmVhdFBoYXNlID0gMDtcbiAgICB0aGlzLmRyYWdnaW5nU2NhbGUgPSBmYWxzZTtcbiAgICB0aGlzLnJpcHBsZXMgPSBbXTtcbiAgICB0aGlzLnNwYXJrbGVzID0gW107XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGRlc2sgaW1hZ2VcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaGFybW9ueV9kZXNrX2JnJykuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyAyLiBBbWJpZW50IHBldGFscyAmIGluayByaXBwbGVzXG4gICAgdGhpcy5hbWJpZW50R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuYXVyYUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIC8vIDMuIEluay13YXNoIGxvdHVzIGJsb29tIGJlbmVhdGggc3R1ZGVudCBmZWV0L2F2YXRhclxuICAgIHRoaXMubG90dXNIYWxvU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnbG90dXNfYmxvb20nKVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0QWxwaGEoMClcbiAgICAgIC5zZXRTY2FsZSgwLjIpO1xuXG4gICAgdGhpcy5sb3R1c1Nwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2xvdHVzX2Jsb29tJylcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0U2NhbGUoMC4yKTtcblxuICAgIC8vIDQuIFN0dWRlbnQgcG9ydHJhaXQgd2l0aCBjbGVhbiBjaXJjdWxhciBtYXNrXG4gICAgdGhpcy5zdHVkZW50U3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCBTQ0VOQVJJT1NbMF0uc3R1ZGVudFBvcnRyYWl0S2V5KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMucG9ydHJhaXRNYXNrR2Z4ID0gdGhpcy5tYWtlLmdyYXBoaWNzKHsgeDogMCwgeTogMCB9LCBmYWxzZSk7XG4gICAgdGhpcy5zdHVkZW50U3ByaXRlLnNldE1hc2sodGhpcy5wb3J0cmFpdE1hc2tHZnguY3JlYXRlR2VvbWV0cnlNYXNrKCkpO1xuXG4gICAgdGhpcy5zdHVkZW50TmFtZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgU0NFTkFSSU9TWzBdLnN0dWRlbnROYW1lLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzJDMzAyRScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgLy8gNS4gU2VsZWN0ZWQgdHJhZGl0aW9uIGVtYmxlbSBmbG9hdGluZyBzb2Z0bHkgb24gdGhlIGZ1bGNydW0gY2VudGVyXG4gICAgdGhpcy5lbWJsZW1TcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsIFRSQURJVElPTlMuY29uZnVjaWFuaXNtLmVtYmxlbUtleSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0U2NhbGUoMC4yKTtcblxuICAgIC8vIDYuIFRhY3RpbGUgQmFsYW5jZSBTY2FsZSBncmFwaGljcyAmIGxhYmVsc1xuICAgIHRoaXMuc2NhbGVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5wYXRpZW5jZUxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdQQVRJRU5DRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNDg2ODVEJyxcbiAgICAgICAgbGV0dGVyU3BhY2luZzogMS41LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmFjdGlvbkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdBQ1RJT04nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzlBNjUyNScsXG4gICAgICAgIGxldHRlclNwYWNpbmc6IDEuNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSB6b25lIG92ZXIgdGhlIEJhbGFuY2UgU2NhbGUgZm9yIGRpcmVjdCBjYW52YXMgZHJhZ2dpbmcvdGFwcGluZ1xuICAgIHRoaXMuc2NhbGVIaXRab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKDAsIDAsIDMyMCwgMTQwKVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIHRoaXMuc2NhbGVIaXRab25lLm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdnaW5nU2NhbGUgPSB0cnVlO1xuICAgICAgdGhpcy51cGRhdGVTY2FsZUZyb21Qb2ludGVyKHBvaW50ZXIueCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ2dpbmdTY2FsZSAmJiBwb2ludGVyLmlzRG93biAmJiB0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnVwZGF0ZVNjYWxlRnJvbVBvaW50ZXIocG9pbnRlci54KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdTY2FsZSA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gU2VlZCBnZW50bGUgZmxvYXRpbmcgaW5rLXdhc2ggcGV0YWxzXG4gICAgdGhpcy5pbml0UGV0YWxzKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIEluaXRpYWwgcmVzcG9uc2l2ZSBsYXlvdXQgKyBzdWJzY3JpYmUgdG8gcmVzaXplXG4gICAgdGhpcy5yZWxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnJlbGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbGJhY2tzPy5vblNjZW5lUmVhZHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFBldGFscyh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGV0YWxzID0gW107XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsweDdmYTk5YiwgMHhhOGM2YjgsIDB4ZDk5YjUyLCAweGM3ZDljZl07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICB0aGlzLnBldGFscy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIE1hdGgubWF4KHdpZHRoLCA0MDApLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogTWF0aC5tYXgoaGVpZ2h0LCA0MDApLFxuICAgICAgICB2eDogOCArIE1hdGgucmFuZG9tKCkgKiAxNCxcbiAgICAgICAgdnk6IDUgKyBNYXRoLnJhbmRvbSgpICogMTAsXG4gICAgICAgIHJvdDogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2cm90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjksXG4gICAgICAgIHNpemU6IDQgKyBNYXRoLnJhbmRvbSgpICogNixcbiAgICAgICAgY29sb3I6IHBhbGV0dGVbaSAlIHBhbGV0dGUubGVuZ3RoXSxcbiAgICAgICAgYWxwaGE6IDAuMTYgKyBNYXRoLnJhbmRvbSgpICogMC4yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlKSByZXR1cm47XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KHdpZHRoLCAzMjApO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heChoZWlnaHQsIDMyMCk7XG5cbiAgICAvLyBDb3Zlci1zY2FsZSBiYWNrZ3JvdW5kXG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyB0aGlzLmJnSW1hZ2Uud2lkdGgsIGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSAqIDEuMDIpO1xuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3ICogMS4wNTtcbiAgICBjb25zdCBpc0NvbXBhY3RMYW5kc2NhcGUgPSAhaXNQb3J0cmFpdCAmJiBoIDwgNTAwO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kZXNrQ2VudGVyWCA9IHcgKiAwLjU7XG4gICAgICB0aGlzLnN0dWRlbnRZID0gaCAqIDAuMzE7XG4gICAgICB0aGlzLnNjYWxlQ2VudGVyWSA9IGggKiAwLjU4O1xuICAgICAgdGhpcy5kZXNrU2NhbGVGYWN0b3IgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih3LCBoKSAvIDY4MCwgMC41OCwgMS4xKTtcbiAgICB9IGVsc2UgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIFBvcnRyYWl0IHBob25lOiBkZXNrIGNlbnRlcnBpZWNlIHNpdHMgY2xlYW5seSBiZXR3ZWVuIHRvcCBIVUQgKH43OHB4KSBhbmQgYm90dG9tIGNhcmQgKH40OWR2aClcbiAgICAgIHRoaXMuZGVza0NlbnRlclggPSB3ICogMC41O1xuICAgICAgdGhpcy5zdHVkZW50WSA9IE1hdGgubWF4KDE0OCwgaCAqIDAuMTkpO1xuICAgICAgdGhpcy5zY2FsZUNlbnRlclkgPSBNYXRoLm1heCgyODQsIGggKiAwLjM0NSk7XG4gICAgICB0aGlzLmRlc2tTY2FsZUZhY3RvciA9IFBoYXNlci5NYXRoLkNsYW1wKHcgLyA1MzAsIDAuNTYsIDAuNzQpO1xuICAgIH0gZWxzZSBpZiAoaXNDb21wYWN0TGFuZHNjYXBlKSB7XG4gICAgICAvLyBQaG9uZSBsYW5kc2NhcGUgKGUuZy4gODQ0eDM5MCk6IGxlZnQgY29sdW1uIGlzIGxpdmUgSGFybW9ueSBEZXNrLCByaWdodCBjb2x1bW4gaXMgc2NlbmFyaW8gJiBjYXJkc1xuICAgICAgdGhpcy5kZXNrQ2VudGVyWCA9IHcgKiAwLjI1O1xuICAgICAgdGhpcy5zdHVkZW50WSA9IGggKiAwLjM2O1xuICAgICAgdGhpcy5zY2FsZUNlbnRlclkgPSBoICogMC43MjtcbiAgICAgIHRoaXMuZGVza1NjYWxlRmFjdG9yID0gUGhhc2VyLk1hdGguQ2xhbXAoaCAvIDUyMCwgMC41NSwgMC43OCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERlc2t0b3AgLyB0YWJsZXQgbGFuZHNjYXBlOiBsZWZ0LWNlbnRlciBvcGVuIGRlc2sgYXJlYSwgcmlnaHQgcGFuZWwgaG9sZHMgc2NlbmFyaW8gJiB3aXNkb20gY2FyZHNcbiAgICAgIHRoaXMuZGVza0NlbnRlclggPSB3ICogMC4yOTtcbiAgICAgIHRoaXMuc3R1ZGVudFkgPSBoICogMC4zNDtcbiAgICAgIHRoaXMuc2NhbGVDZW50ZXJZID0gaCAqIDAuNjc7XG4gICAgICB0aGlzLmRlc2tTY2FsZUZhY3RvciA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcgKiAwLjUyLCBoKSAvIDY2MCwgMC43MiwgMS4xMik7XG4gICAgfVxuXG4gICAgY29uc3QgYXZhdGFyUmFkaXVzID0gNTYgKiB0aGlzLmRlc2tTY2FsZUZhY3RvcjtcbiAgICB0aGlzLnN0dWRlbnRTcHJpdGVcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmRlc2tDZW50ZXJYLCB0aGlzLnN0dWRlbnRZKVxuICAgICAgLnNldERpc3BsYXlTaXplKGF2YXRhclJhZGl1cyAqIDIuMDIsIGF2YXRhclJhZGl1cyAqIDIuMDIpO1xuXG4gICAgdGhpcy5wb3J0cmFpdE1hc2tHZnguY2xlYXIoKTtcbiAgICB0aGlzLnBvcnRyYWl0TWFza0dmeC5maWxsU3R5bGUoMHhmZmZmZmYsIDEpO1xuICAgIHRoaXMucG9ydHJhaXRNYXNrR2Z4LmZpbGxDaXJjbGUodGhpcy5kZXNrQ2VudGVyWCwgdGhpcy5zdHVkZW50WSwgYXZhdGFyUmFkaXVzKTtcblxuICAgIHRoaXMuc3R1ZGVudE5hbWVUZXh0XG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5kZXNrQ2VudGVyWCwgdGhpcy5zdHVkZW50WSArIGF2YXRhclJhZGl1cyArIDIwICogdGhpcy5kZXNrU2NhbGVGYWN0b3IpXG4gICAgICAuc2V0Rm9udFNpemUoYCR7TWF0aC5yb3VuZCgxNiAqIE1hdGgubWF4KDAuODUsIHRoaXMuZGVza1NjYWxlRmFjdG9yKSl9cHhgKTtcblxuICAgIHRoaXMubG90dXNTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5kZXNrQ2VudGVyWCwgdGhpcy5zdHVkZW50WSArIDggKiB0aGlzLmRlc2tTY2FsZUZhY3Rvcik7XG4gICAgdGhpcy5sb3R1c0hhbG9TcHJpdGUuc2V0UG9zaXRpb24odGhpcy5kZXNrQ2VudGVyWCwgdGhpcy5zdHVkZW50WSArIDggKiB0aGlzLmRlc2tTY2FsZUZhY3Rvcik7XG5cbiAgICBjb25zdCBiZWFtSGFsZiA9IDEyOCAqIHRoaXMuZGVza1NjYWxlRmFjdG9yO1xuICAgIHRoaXMuc2NhbGVIaXRab25lXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5kZXNrQ2VudGVyWCwgdGhpcy5zY2FsZUNlbnRlclkpXG4gICAgICAuc2V0U2l6ZShiZWFtSGFsZiAqIDIuNCwgMTUwICogdGhpcy5kZXNrU2NhbGVGYWN0b3IpO1xuXG4gICAgdGhpcy5wYXRpZW5jZUxhYmVsXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5kZXNrQ2VudGVyWCAtIGJlYW1IYWxmICogMC45MiwgdGhpcy5zY2FsZUNlbnRlclkgKyA3NiAqIHRoaXMuZGVza1NjYWxlRmFjdG9yKVxuICAgICAgLnNldEZvbnRTaXplKGAke01hdGgubWF4KDEwLCBNYXRoLnJvdW5kKDEyICogdGhpcy5kZXNrU2NhbGVGYWN0b3IpKX1weGApO1xuICAgIHRoaXMuYWN0aW9uTGFiZWxcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmRlc2tDZW50ZXJYICsgYmVhbUhhbGYgKiAwLjkyLCB0aGlzLnNjYWxlQ2VudGVyWSArIDc2ICogdGhpcy5kZXNrU2NhbGVGYWN0b3IpXG4gICAgICAuc2V0Rm9udFNpemUoYCR7TWF0aC5tYXgoMTAsIE1hdGgucm91bmQoMTIgKiB0aGlzLmRlc2tTY2FsZUZhY3RvcikpfXB4YCk7XG5cbiAgICB0aGlzLmVtYmxlbVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmRlc2tDZW50ZXJYLCB0aGlzLnNjYWxlQ2VudGVyWSAtIDQ2ICogdGhpcy5kZXNrU2NhbGVGYWN0b3IpO1xuXG4gICAgLy8gSGlkZSBzdHVkZW50IHBvcnRyYWl0IG9uIHRpdGxlIHNjcmVlbiBzbyB0aGUgdGl0bGUgY2FyZCBzdGF5cyBjbGVhbiBhbmQgdW5jbHV0dGVyZWRcbiAgICBjb25zdCBzaG93RGVza0FjdG9ycyA9IHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3R1ZGVudFNwcml0ZS5zZXRWaXNpYmxlKHNob3dEZXNrQWN0b3JzKTtcbiAgICB0aGlzLnN0dWRlbnROYW1lVGV4dC5zZXRWaXNpYmxlKHNob3dEZXNrQWN0b3JzKTtcbiAgICB0aGlzLnBhdGllbmNlTGFiZWwuc2V0VmlzaWJsZShzaG93RGVza0FjdG9ycyk7XG4gICAgdGhpcy5hY3Rpb25MYWJlbC5zZXRWaXNpYmxlKHNob3dEZXNrQWN0b3JzKTtcbiAgICB0aGlzLmVtYmxlbVNwcml0ZS5zZXRWaXNpYmxlKHNob3dEZXNrQWN0b3JzICYmIHRoaXMuc2VsZWN0ZWRUcmFkaXRpb24gIT09IG51bGwpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTY2FsZUZyb21Qb2ludGVyKHBvaW50ZXJYOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBiZWFtSGFsZiA9IDEyOCAqIHRoaXMuZGVza1NjYWxlRmFjdG9yO1xuICAgIGNvbnN0IHJhdyA9ICgocG9pbnRlclggLSAodGhpcy5kZXNrQ2VudGVyWCAtIGJlYW1IYWxmKSkgLyAoYmVhbUhhbGYgKiAyKSkgKiAxMDA7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgucm91bmQoUGhhc2VyLk1hdGguQ2xhbXAocmF3LCAwLCAxMDApKTtcbiAgICBpZiAoY2xhbXBlZCAhPT0gTWF0aC5yb3VuZCh0aGlzLnRhcmdldFNjYWxlVmFsdWUpKSB7XG4gICAgICB0aGlzLnRhcmdldFNjYWxlVmFsdWUgPSBjbGFtcGVkO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU2NhbGVEcmFnKGNsYW1wZWQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdGUocGFyYW1zOiB7XG4gICAgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJztcbiAgICBzY2VuYXJpb0luZGV4OiBudW1iZXI7XG4gICAgc3RyZXNzOiBudW1iZXI7XG4gICAgc2NhbGVWYWx1ZTogbnVtYmVyO1xuICAgIHNlbGVjdGVkVHJhZGl0aW9uOiBUcmFkaXRpb25JZCB8IG51bGw7XG4gICAgbG90dXNCbG9vbWluZzogYm9vbGVhbjtcbiAgfSk6IHZvaWQge1xuICAgIGNvbnN0IHByZXZTY3JlZW4gPSB0aGlzLnNjcmVlbk1vZGU7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gcGFyYW1zLnNjcmVlbjtcbiAgICB0aGlzLnN0cmVzcyA9IHBhcmFtcy5zdHJlc3M7XG4gICAgdGhpcy50YXJnZXRTY2FsZVZhbHVlID0gcGFyYW1zLnNjYWxlVmFsdWU7XG4gICAgdGhpcy5zZWxlY3RlZFRyYWRpdGlvbiA9IHBhcmFtcy5zZWxlY3RlZFRyYWRpdGlvbjtcblxuICAgIGNvbnN0IHNjZW5hcmlvID0gU0NFTkFSSU9TW1BoYXNlci5NYXRoLkNsYW1wKHBhcmFtcy5zY2VuYXJpb0luZGV4LCAwLCBTQ0VOQVJJT1MubGVuZ3RoIC0gMSldO1xuICAgIGlmICh0aGlzLnN0dWRlbnRTcHJpdGUgJiYgdGhpcy50ZXh0dXJlcy5leGlzdHMoc2NlbmFyaW8uc3R1ZGVudFBvcnRyYWl0S2V5KSkge1xuICAgICAgdGhpcy5zdHVkZW50U3ByaXRlLnNldFRleHR1cmUoc2NlbmFyaW8uc3R1ZGVudFBvcnRyYWl0S2V5KTtcbiAgICAgIHRoaXMuc3R1ZGVudE5hbWVUZXh0LnNldFRleHQoYCR7c2NlbmFyaW8uc3R1ZGVudE5hbWV9YCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZW1ibGVtU3ByaXRlKSB7XG4gICAgICBpZiAocGFyYW1zLnNlbGVjdGVkVHJhZGl0aW9uKSB7XG4gICAgICAgIGNvbnN0IGVtYmxlbUtleSA9IFRSQURJVElPTlNbcGFyYW1zLnNlbGVjdGVkVHJhZGl0aW9uXS5lbWJsZW1LZXk7XG4gICAgICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cyhlbWJsZW1LZXkpKSB7XG4gICAgICAgICAgdGhpcy5lbWJsZW1TcHJpdGUuc2V0VGV4dHVyZShlbWJsZW1LZXkpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZW1ibGVtU3ByaXRlLnNldFZpc2libGUodGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycpO1xuICAgICAgICB0aGlzLmVtYmxlbVNwcml0ZS5zZXRBbHBoYSgwLjk1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZW1ibGVtU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChwYXJhbXMubG90dXNCbG9vbWluZyAmJiAhdGhpcy5sb3R1c0FjdGl2ZSkge1xuICAgICAgdGhpcy50cmlnZ2VyTG90dXNCbG9vbSgpO1xuICAgIH0gZWxzZSBpZiAoIXBhcmFtcy5sb3R1c0Jsb29taW5nKSB7XG4gICAgICB0aGlzLmxvdHVzQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLmxvdHVzUHJvZ3Jlc3MgPSAwO1xuICAgICAgaWYgKHRoaXMubG90dXNTcHJpdGUpIHtcbiAgICAgICAgdGhpcy5sb3R1c1Nwcml0ZS5zZXRBbHBoYSgwKS5zZXRTY2FsZSgwLjIpO1xuICAgICAgICB0aGlzLmxvdHVzSGFsb1Nwcml0ZS5zZXRBbHBoYSgwKS5zZXRTY2FsZSgwLjIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChwcmV2U2NyZWVuICE9PSB0aGlzLnNjcmVlbk1vZGUpIHtcbiAgICAgIHRoaXMucmVsYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTG90dXNCbG9vbSgpOiB2b2lkIHtcbiAgICB0aGlzLmxvdHVzQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLmxvdHVzUHJvZ3Jlc3MgPSAwO1xuICAgIGNvbnN0IGJhc2VSID0gNjIgKiB0aGlzLmRlc2tTY2FsZUZhY3RvcjtcbiAgICB0aGlzLnJpcHBsZXMucHVzaChcbiAgICAgIHsgcmFkaXVzOiBiYXNlUiAqIDAuNywgbWF4UmFkaXVzOiBiYXNlUiAqIDIuNiwgYWxwaGE6IDAuNzUsIGNvbG9yOiAweDdmYTk5YiB9LFxuICAgICAgeyByYWRpdXM6IGJhc2VSICogMC41LCBtYXhSYWRpdXM6IGJhc2VSICogMi4xLCBhbHBoYTogMC42NSwgY29sb3I6IDB4ZDk5YjUyIH0sXG4gICAgKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gMTggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1O1xuICAgICAgY29uc3Qgc3BkID0gMjggKyBNYXRoLnJhbmRvbSgpICogNDQ7XG4gICAgICB0aGlzLnNwYXJrbGVzLnB1c2goe1xuICAgICAgICB4OiB0aGlzLmRlc2tDZW50ZXJYICsgTWF0aC5jb3MoYW5nKSAqIGJhc2VSICogMC43LFxuICAgICAgICB5OiB0aGlzLnN0dWRlbnRZICsgTWF0aC5zaW4oYW5nKSAqIGJhc2VSICogMC43LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQgLSAxNixcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS4xICsgTWF0aC5yYW5kb20oKSAqIDAuNyxcbiAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3RyZXNzUHVsc2UoKTogdm9pZCB7XG4gICAgY29uc3QgYmFzZVIgPSA1OCAqIHRoaXMuZGVza1NjYWxlRmFjdG9yO1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgIHJhZGl1czogYmFzZVIgKiAwLjksXG4gICAgICBtYXhSYWRpdXM6IGJhc2VSICogMi4wLFxuICAgICAgYWxwaGE6IDAuNyxcbiAgICAgIGNvbG9yOiAweGM5NjQ0YSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZHRTZWNvbmRzLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBTbW9vdGggc3RyZXNzIGludGVycG9sYXRpb25cbiAgICB0aGlzLmRpc3BsYXlTdHJlc3MgKz0gKHRoaXMuc3RyZXNzIC0gdGhpcy5kaXNwbGF5U3RyZXNzKSAqIE1hdGgubWluKDEsIGR0ICogNik7XG5cbiAgICAvLyBHZW50bGUgaWRsZSBzY2FsZSBzd2F5IG9uIHRpdGxlIHNjcmVlbiwgc3ByaW5nIHBoeXNpY3MgZHVyaW5nIHBsYXlcbiAgICBjb25zdCBkZXNpcmVkU2NhbGUgPVxuICAgICAgdGhpcy5zY3JlZW5Nb2RlID09PSAndGl0bGUnID8gNTAgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjkpICogMTQgOiB0aGlzLnRhcmdldFNjYWxlVmFsdWU7XG4gICAgY29uc3Qgc3RpZmZuZXNzID0gMTIwO1xuICAgIGNvbnN0IGRhbXBpbmcgPSAxNDtcbiAgICBjb25zdCBhY2NlbCA9IChkZXNpcmVkU2NhbGUgLSB0aGlzLmN1cnJlbnRTY2FsZVZhbHVlKSAqIHN0aWZmbmVzcyAtIHRoaXMuc2NhbGVWZWxvY2l0eSAqIGRhbXBpbmc7XG4gICAgdGhpcy5zY2FsZVZlbG9jaXR5ICs9IGFjY2VsICogZHQ7XG4gICAgdGhpcy5jdXJyZW50U2NhbGVWYWx1ZSArPSB0aGlzLnNjYWxlVmVsb2NpdHkgKiBkdDtcblxuICAgIC8vIEhlYXJ0YmVhdCBjYWRlbmNlIHByb3BvcnRpb25hbCB0byBzdHJlc3MgKDU2IEJQTSBjYWxtIC0+IDExOCBCUE0gaGlnaCBzdHJlc3MpXG4gICAgY29uc3QgYnBtID0gNTYgKyAodGhpcy5kaXNwbGF5U3RyZXNzIC8gMTAwKSAqIDYyO1xuICAgIGNvbnN0IHByZXZCZWF0ID0gTWF0aC5mbG9vcih0aGlzLmJlYXRQaGFzZSk7XG4gICAgdGhpcy5iZWF0UGhhc2UgKz0gKGJwbSAvIDYwKSAqIGR0O1xuICAgIGNvbnN0IGN1cnJCZWF0ID0gTWF0aC5mbG9vcih0aGlzLmJlYXRQaGFzZSk7XG4gICAgaWYgKGN1cnJCZWF0ID4gcHJldkJlYXQgJiYgdGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycgJiYgdGhpcy5kaXNwbGF5U3RyZXNzID49IDcyICYmICF0aGlzLmxvdHVzQWN0aXZlKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25IZWFydGJlYXRQdWxzZSh0aGlzLmRpc3BsYXlTdHJlc3MpO1xuICAgIH1cblxuICAgIC8vIExvdHVzIGJsb29tIHByb2dyZXNzaW9uXG4gICAgaWYgKHRoaXMubG90dXNBY3RpdmUpIHtcbiAgICAgIHRoaXMubG90dXNQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMubG90dXNQcm9ncmVzcyArIGR0ICogMS4xNSk7XG4gICAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSB0aGlzLmxvdHVzUHJvZ3Jlc3MsIDMpO1xuICAgICAgY29uc3QgdGFyZ2V0U2NhbGUgPSAwLjQ4ICogdGhpcy5kZXNrU2NhbGVGYWN0b3I7XG4gICAgICB0aGlzLmxvdHVzU3ByaXRlXG4gICAgICAgIC5zZXRBbHBoYShlYXNlICogMC45MilcbiAgICAgICAgLnNldFNjYWxlKDAuMTYgKyBlYXNlICogdGFyZ2V0U2NhbGUpXG4gICAgICAgIC5zZXRSb3RhdGlvbih0aGlzLmVsYXBzZWQgKiAwLjE0KTtcbiAgICAgIHRoaXMubG90dXNIYWxvU3ByaXRlXG4gICAgICAgIC5zZXRBbHBoYShlYXNlICogMC4zMiAqICgwLjg1ICsgMC4xNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMikpKVxuICAgICAgICAuc2V0U2NhbGUoMC4yICsgZWFzZSAqIHRhcmdldFNjYWxlICogMS4yNClcbiAgICAgICAgLnNldFJvdGF0aW9uKC10aGlzLmVsYXBzZWQgKiAwLjA5KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmxvYXRpbmcgcGV0YWxzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBldGFscykge1xuICAgICAgcC54ICs9IChwLnZ4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC44ICsgcC5yb3QpICogNikgKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnJvdCArPSBwLnZyb3QgKiBkdDtcbiAgICAgIGlmIChwLnggPiB3ICsgMjQpIHAueCA9IC0yNDtcbiAgICAgIGlmIChwLnkgPiBoICsgMjQpIHtcbiAgICAgICAgcC55ID0gLTI0O1xuICAgICAgICBwLnggPSBNYXRoLnJhbmRvbSgpICogdztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcmlwcGxlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpcHBsZXNbaV07XG4gICAgICByLnJhZGl1cyArPSAoci5tYXhSYWRpdXMgLSByLnJhZGl1cykgKiBNYXRoLm1pbigxLCBkdCAqIDMuNCk7XG4gICAgICByLmFscGhhIC09IGR0ICogMC42NTtcbiAgICAgIGlmIChyLmFscGhhIDw9IDAuMDIpIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYmxvb20gc3BhcmtsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLnNwYXJrbGVzW2ldO1xuICAgICAgc3AubGlmZSArPSBkdDtcbiAgICAgIHNwLnggKz0gc3AudnggKiBkdDtcbiAgICAgIHNwLnkgKz0gc3AudnkgKiBkdDtcbiAgICAgIHNwLnZ4ICo9IDAuOTc7XG4gICAgICBzcC52eSAqPSAwLjk3O1xuICAgICAgaWYgKHNwLmxpZmUgPj0gc3AubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmRyYXdBbWJpZW50KCk7XG4gICAgdGhpcy5kcmF3U3R1ZGVudEF1cmEoKTtcbiAgICB0aGlzLmRyYXdCYWxhbmNlU2NhbGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZGVsdGEgLyAxMDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FtYmllbnQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYW1iaWVudEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBldGFscykge1xuICAgICAgZy5maWxsU3R5bGUocC5jb2xvciwgcC5hbHBoYSk7XG4gICAgICBjb25zdCByeCA9IHAuc2l6ZSAqIDEuNDtcbiAgICAgIGNvbnN0IHJ5ID0gcC5zaXplICogMC43MjtcbiAgICAgIGcuZmlsbEVsbGlwc2UocC54LCBwLnksIHJ4LCByeSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmlwcGxlcykge1xuICAgICAgZy5saW5lU3R5bGUoMyAqIHRoaXMuZGVza1NjYWxlRmFjdG9yLCByLmNvbG9yLCBNYXRoLm1heCgwLCByLmFscGhhKSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmRlc2tDZW50ZXJYLCB0aGlzLnN0dWRlbnRZLCByLnJhZGl1cyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBzcCBvZiB0aGlzLnNwYXJrbGVzKSB7XG4gICAgICBjb25zdCB0ID0gMSAtIHNwLmxpZmUgLyBzcC5tYXhMaWZlO1xuICAgICAgZy5maWxsU3R5bGUoMHhkOTliNTIsIHQgKiAwLjg1KTtcbiAgICAgIGcuZmlsbENpcmNsZShzcC54LCBzcC55LCBzcC5zaXplICogdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3R1ZGVudEF1cmEoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYXVyYUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IHMgPSB0aGlzLmRlc2tTY2FsZUZhY3RvcjtcbiAgICBjb25zdCBjeCA9IHRoaXMuZGVza0NlbnRlclg7XG4gICAgY29uc3QgY3kgPSB0aGlzLnN0dWRlbnRZO1xuICAgIGNvbnN0IGJhc2VSID0gNTggKiBzO1xuXG4gICAgLy8gSGVhcnRiZWF0IGRvdWJsZS1wZWFrIGVudmVsb3BlXG4gICAgY29uc3QgZnJhYyA9IHRoaXMuYmVhdFBoYXNlIC0gTWF0aC5mbG9vcih0aGlzLmJlYXRQaGFzZSk7XG4gICAgY29uc3QgYmVhdDEgPSBNYXRoLmV4cCgtTWF0aC5wb3coKGZyYWMgLSAwLjEyKSAvIDAuMDU1LCAyKSk7XG4gICAgY29uc3QgYmVhdDIgPSAwLjY1ICogTWF0aC5leHAoLU1hdGgucG93KChmcmFjIC0gMC4yOCkgLyAwLjA2LCAyKSk7XG4gICAgY29uc3QgcHVsc2UgPSBiZWF0MSArIGJlYXQyO1xuXG4gICAgLy8gQ29sb3IgaW50ZXJwb2xhdGVzIGZyb20gamFkZSAoIzdGQTk5QikgLT4gYW1iZXIgKCNEOTlCNTIpIC0+IHdhcm0gdGVycmFjb3R0YSAoI0M5NjQ0QSlcbiAgICBjb25zdCBhdXJhQ29sb3IgPVxuICAgICAgdGhpcy5kaXNwbGF5U3RyZXNzIDwgMzggPyAweDdmYTk5YiA6IHRoaXMuZGlzcGxheVN0cmVzcyA8IDY4ID8gMHhkOTliNTIgOiAweGM5NjQ0YTtcblxuICAgIC8vIFNvZnQgaW5rLXdhc2ggbWF0IHJpbmdcbiAgICBnLmZpbGxTdHlsZSgweGY1ZWZlNiwgMC44OCk7XG4gICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgYmFzZVIgKyAxMiAqIHMpO1xuXG4gICAgLy8gUHVsc2luZyBzdHJlc3MgaGFsb1xuICAgIGNvbnN0IHB1bHNlQW1wID0gKDQgKyAodGhpcy5kaXNwbGF5U3RyZXNzIC8gMTAwKSAqIDExKSAqIHM7XG4gICAgZy5maWxsU3R5bGUoYXVyYUNvbG9yLCAwLjE0ICsgcHVsc2UgKiAwLjE4KTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCBiYXNlUiArIDEwICogcyArIHB1bHNlICogcHVsc2VBbXApO1xuXG4gICAgZy5saW5lU3R5bGUoMy4yICogcywgYXVyYUNvbG9yLCAwLjcyICsgcHVsc2UgKiAwLjI1KTtcbiAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIGJhc2VSICsgMiAqIHMpO1xuXG4gICAgLy8gU3VidGxlIHRoaW4gY2hhcmNvYWwgaW5rIHJpbmdcbiAgICBnLmxpbmVTdHlsZSgxLjQgKiBzLCAweDJjMzAyZSwgMC40NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBiYXNlUiArIDExICogcyk7XG5cbiAgICAvLyBMaXZlIG1pbmkgRUNHIGhlYXJ0YmVhdCBsaW5lIHJpZ2h0IGJlbG93IHN0dWRlbnQgbmFtZVxuICAgIGNvbnN0IGVjZ1kgPSBjeSArIGJhc2VSICsgNDAgKiBzO1xuICAgIGNvbnN0IGVjZ1cgPSAxMzYgKiBzO1xuICAgIGNvbnN0IGVjZ1gwID0gY3ggLSBlY2dXICogMC41O1xuICAgIGcubGluZVN0eWxlKDIgKiBzLCBhdXJhQ29sb3IsIDAuOCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzYW1wbGVzID0gMzY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIHNhbXBsZXM7XG4gICAgICBjb25zdCB4ID0gZWNnWDAgKyB1ICogZWNnVztcbiAgICAgIC8vIE1vdmluZyB3YXZlIHBvc2l0aW9uXG4gICAgICBjb25zdCBwaGFzZSA9ICh1ICogMS40IC0gdGhpcy5iZWF0UGhhc2UgKiAwLjY1KSAlIDE7XG4gICAgICBjb25zdCBwTm9ybSA9IHBoYXNlIDwgMCA/IHBoYXNlICsgMSA6IHBoYXNlO1xuICAgICAgbGV0IGFtcCA9IDA7XG4gICAgICBpZiAocE5vcm0gPiAwLjQyICYmIHBOb3JtIDwgMC40OCkgYW1wID0gLTAuMzU7XG4gICAgICBlbHNlIGlmIChwTm9ybSA+PSAwLjQ4ICYmIHBOb3JtIDwgMC41MykgYW1wID0gMS4wO1xuICAgICAgZWxzZSBpZiAocE5vcm0gPj0gMC41MyAmJiBwTm9ybSA8IDAuNTgpIGFtcCA9IC0wLjU1O1xuICAgICAgZWxzZSBpZiAocE5vcm0gPj0gMC42MiAmJiBwTm9ybSA8IDAuNzApIGFtcCA9IDAuMjg7XG4gICAgICBjb25zdCBzcGlrZVNjYWxlID0gKDUgKyAodGhpcy5kaXNwbGF5U3RyZXNzIC8gMTAwKSAqIDkpICogcztcbiAgICAgIGNvbnN0IHkgPSBlY2dZIC0gYW1wICogc3Bpa2VTY2FsZTtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgZy5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFsYW5jZVNjYWxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnNjYWxlR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcyA9IHRoaXMuZGVza1NjYWxlRmFjdG9yO1xuICAgIGNvbnN0IGN4ID0gdGhpcy5kZXNrQ2VudGVyWDtcbiAgICBjb25zdCBjeSA9IHRoaXMuc2NhbGVDZW50ZXJZO1xuICAgIGNvbnN0IGJlYW1IYWxmID0gMTIyICogcztcblxuICAgIC8vIFN1YnRsZSBwYXJjaG1lbnQgYmFja2Ryb3AgbWVkYWxsaW9uIGZvciB0aGUgc2NhbGVcbiAgICBnLmZpbGxTdHlsZSgweGY1ZWZlNiwgdGhpcy5zY3JlZW5Nb2RlID09PSAndGl0bGUnID8gMC40NSA6IDAuNzIpO1xuICAgIGcuZmlsbEVsbGlwc2UoY3gsIGN5ICsgMTYgKiBzLCBiZWFtSGFsZiAqIDIuNDUsIDEzOCAqIHMpO1xuICAgIGcubGluZVN0eWxlKDEuNSAqIHMsIDB4YThjNmI4LCAwLjU1KTtcbiAgICBnLnN0cm9rZUVsbGlwc2UoY3gsIGN5ICsgMTYgKiBzLCBiZWFtSGFsZiAqIDIuNDUsIDEzOCAqIHMpO1xuXG4gICAgLy8gRnVsY3J1bSBwaWxsYXIgJiBiYXNlXG4gICAgZy5maWxsU3R5bGUoMHgyYzMwMmUsIDAuODgpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGN4IC0gNDggKiBzLCBjeSArIDQ0ICogcywgOTYgKiBzLCAxMSAqIHMsIDUgKiBzKTtcbiAgICBnLmZpbGxTdHlsZSgweDdmYTk5YiwgMC45KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjeCAtIDMyICogcywgY3kgKyAzNyAqIHMsIDY0ICogcywgOCAqIHMsIDQgKiBzKTtcbiAgICBnLmZpbGxTdHlsZSgweDJjMzAyZSwgMC45KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjeCAtIDUgKiBzLCBjeSAtIDIyICogcywgMTAgKiBzLCA2MiAqIHMsIDQgKiBzKTtcblxuICAgIC8vIEJhbGFuY2UgYXJjIGluZGljYXRvciBhYm92ZSBmdWxjcnVtXG4gICAgY29uc3QgYXJjUiA9IDU0ICogcztcbiAgICBnLmxpbmVTdHlsZSgzICogcywgMHhhOGM2YjgsIDAuNik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLmFyYyhjeCwgY3kgLSAxNiAqIHMsIGFyY1IsIFBoYXNlci5NYXRoLkRlZ1RvUmFkKDIxMCksIFBoYXNlci5NYXRoLkRlZ1RvUmFkKDMzMCksIGZhbHNlKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIEJlYW0gdGlsdCBhbmdsZTogc2NhbGVWYWx1ZSAwIC0+IC0xOGRlZyAoUGF0aWVuY2UgcGFuIGxvd2VyZWQpLCA1MCAtPiAwZGVnLCAxMDAgLT4gKzE4ZGVnIChBY3Rpb24gcGFuIGxvd2VyZWQpXG4gICAgY29uc3Qgbm9ybSA9ICh0aGlzLmN1cnJlbnRTY2FsZVZhbHVlIC0gNTApIC8gNTA7IC8vIC0xLi4rMVxuICAgIGNvbnN0IGFuZ2xlUmFkID0gbm9ybSAqIFBoYXNlci5NYXRoLkRlZ1RvUmFkKDE3KTtcblxuICAgIGNvbnN0IGNvc0EgPSBNYXRoLmNvcyhhbmdsZVJhZCk7XG4gICAgY29uc3Qgc2luQSA9IE1hdGguc2luKGFuZ2xlUmFkKTtcblxuICAgIGNvbnN0IGx4ID0gY3ggLSBiZWFtSGFsZiAqIGNvc0E7XG4gICAgY29uc3QgbHkgPSBjeSAtIDE4ICogcyAtIGJlYW1IYWxmICogc2luQTtcbiAgICBjb25zdCByeCA9IGN4ICsgYmVhbUhhbGYgKiBjb3NBO1xuICAgIGNvbnN0IHJ5ID0gY3kgLSAxOCAqIHMgKyBiZWFtSGFsZiAqIHNpbkE7XG5cbiAgICAvLyBCYWxhbmNlIGJlYW1cbiAgICBnLmxpbmVTdHlsZSg2ICogcywgMHgyYzMwMmUsIDAuOTIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8obHgsIGx5KTtcbiAgICBnLmxpbmVUbyhyeCwgcnkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gSW5uZXIgYW1iZXIgaW5sYXkgYWxvbmcgYmVhbVxuICAgIGcubGluZVN0eWxlKDIgKiBzLCAweGQ5OWI1MiwgMC44NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhseCArIDEwICogcyAqIGNvc0EsIGx5ICsgMTAgKiBzICogc2luQSk7XG4gICAgZy5saW5lVG8ocnggLSAxMCAqIHMgKiBjb3NBLCByeSAtIDEwICogcyAqIHNpbkEpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRnVsY3J1bSBwaXZvdCBqZXdlbFxuICAgIGcuZmlsbFN0eWxlKDB4ZDk5YjUyLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5IC0gMTggKiBzLCA5ICogcyk7XG4gICAgZy5saW5lU3R5bGUoMiAqIHMsIDB4MmMzMDJlLCAwLjkpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSAtIDE4ICogcywgOSAqIHMpO1xuXG4gICAgLy8gUG9pbnRlciBuZWVkbGUgcmlzaW5nIGZyb20gZnVsY3J1bVxuICAgIGNvbnN0IG5lZWRsZUFuZ2xlID0gLU1hdGguUEkgLyAyICsgYW5nbGVSYWQgKiAxLjQ1O1xuICAgIGNvbnN0IG54ID0gY3ggKyBNYXRoLmNvcyhuZWVkbGVBbmdsZSkgKiAoYXJjUiAtIDQgKiBzKTtcbiAgICBjb25zdCBueSA9IGN5IC0gMTYgKiBzICsgTWF0aC5zaW4obmVlZGxlQW5nbGUpICogKGFyY1IgLSA0ICogcyk7XG4gICAgZy5saW5lU3R5bGUoMi42ICogcywgMHhkOTliNTIsIDAuOTUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oY3gsIGN5IC0gMTggKiBzKTtcbiAgICBnLmxpbmVUbyhueCwgbnkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIGcuZmlsbFN0eWxlKDB4ZDk5YjUyLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUobngsIG55LCA0LjUgKiBzKTtcblxuICAgIC8vIEhhbmdpbmcgY2hhaW5zICYgcGFucyAoTGVmdDogUGF0aWVuY2UgLyBKYWRlLCBSaWdodDogQWN0aW9uIC8gQW1iZXIpXG4gICAgY29uc3QgY2hhaW5MZW4gPSA0NCAqIHM7XG4gICAgY29uc3QgcGFuVyA9IDU0ICogcztcbiAgICBjb25zdCBkcmF3UGFuID0gKHB4OiBudW1iZXIsIHB5OiBudW1iZXIsIGZpbGxIZXg6IG51bWJlciwgcmltSGV4OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IHBhblkgPSBweSArIGNoYWluTGVuO1xuICAgICAgZy5saW5lU3R5bGUoMS42ICogcywgMHgyYzMwMmUsIDAuNjUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICBnLmxpbmVUbyhweCAtIHBhblcgKiAwLjQ0LCBwYW5ZKTtcbiAgICAgIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICBnLmxpbmVUbyhweCArIHBhblcgKiAwLjQ0LCBwYW5ZKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBQYW4gYm93bFxuICAgICAgZy5maWxsU3R5bGUoZmlsbEhleCwgMC45Mik7XG4gICAgICBnLmZpbGxFbGxpcHNlKHB4LCBwYW5ZICsgMyAqIHMsIHBhblcsIDE0ICogcyk7XG4gICAgICBnLmxpbmVTdHlsZSgyICogcywgcmltSGV4LCAwLjk1KTtcbiAgICAgIGcuc3Ryb2tlRWxsaXBzZShweCwgcGFuWSArIDMgKiBzLCBwYW5XLCAxNCAqIHMpO1xuXG4gICAgICAvLyBBbmNob3IgYmVhZCBvbiBiZWFtIGVuZFxuICAgICAgZy5maWxsU3R5bGUoMHgyYzMwMmUsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgMy44ICogcyk7XG4gICAgfTtcblxuICAgIGRyYXdQYW4obHgsIGx5LCAweGE4YzZiOCwgMHg0ODY4NWQpO1xuICAgIGRyYXdQYW4ocngsIHJ5LCAweGU4YmM4MCwgMHg5YTY1MjUpO1xuXG4gICAgLy8gUG9zaXRpb24gZmxvYXRpbmcgdHJhZGl0aW9uIGVtYmxlbSBjbGVhbmx5IGFib3ZlIGZ1bGNydW1cbiAgICBpZiAodGhpcy5lbWJsZW1TcHJpdGUgJiYgdGhpcy5zZWxlY3RlZFRyYWRpdGlvbiAmJiB0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgZW1TaXplID0gMzYgKiBzO1xuICAgICAgdGhpcy5lbWJsZW1TcHJpdGVcbiAgICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSAtIDQyICogcyArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSkgKiAyLjUgKiBzKVxuICAgICAgICAuc2V0RGlzcGxheVNpemUoZW1TaXplLCBlbVNpemUpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEdMT1NTQVJZX1RFUk1TLCBTQ0VOQVJJT1MsIFRSQURJVElPTlMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IEdsb3NzYXJ5VGVybSwgSm91cm5hbEVudHJ5LCBTY2VuYXJpb0RhdGEsIFNjcmVlblN0YXRlLCBUcmFkaXRpb25JZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQWN0aW9ucyB7XG4gIG9uU3RhcnQ6IChyZXN1bWU6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uU2VsZWN0VHJhZGl0aW9uOiAodDogVHJhZGl0aW9uSWQpID0+IHZvaWQ7XG4gIG9uU2NhbGVDaGFuZ2U6ICh2YWw6IG51bWJlcikgPT4gdm9pZDtcbiAgb25BcHBseVdpc2RvbTogKCkgPT4gdm9pZDtcbiAgb25OZXh0U2NlbmFyaW86ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsTmV4dDogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbFNraXA6ICgpID0+IHZvaWQ7XG4gIG9uRGlzbWlzc1Rlcm1Qb3B1cDogKCkgPT4gdm9pZDtcbiAgb25PcGVuVGVybTogKHRlcm1JZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvbk9wZW5HbG9zc2FyeTogKCkgPT4gdm9pZDtcbiAgb25PcGVuSm91cm5hbDogKCkgPT4gdm9pZDtcbiAgb25DbG9zZU1vZGFsOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFVJVmlld1N0YXRlIHtcbiAgc2NyZWVuOiBTY3JlZW5TdGF0ZTtcbiAgaGFzU2F2ZWRQcm9ncmVzczogYm9vbGVhbjtcbiAgc2NlbmFyaW9JbmRleDogbnVtYmVyO1xuICBzY29yZTogbnVtYmVyO1xuICBzdHJlc3M6IG51bWJlcjtcbiAgc2NhbGVWYWx1ZTogbnVtYmVyO1xuICBzZWxlY3RlZFRyYWRpdGlvbjogVHJhZGl0aW9uSWQgfCBudWxsO1xuICBtdXRlZDogYm9vbGVhbjtcbiAgdHV0b3JpYWxBY3RpdmU6IGJvb2xlYW47XG4gIHR1dG9yaWFsU3RlcDogbnVtYmVyO1xuICBhY3RpdmVUZXJtUG9wdXA6IEdsb3NzYXJ5VGVybSB8IG51bGw7XG4gIGZlZWRiYWNrQmFubmVyOiB7IGtpbmQ6ICdoaW50JyB8ICdzdWNjZXNzJzsgdGV4dDogc3RyaW5nIH0gfCBudWxsO1xuICByZXNvbHZlZEN1cnJlbnQ6IGJvb2xlYW47XG4gIHVubG9ja2VkVGVybXM6IHN0cmluZ1tdO1xuICBqb3VybmFsOiBKb3VybmFsRW50cnlbXTtcbiAgb3Blbk1vZGFsOiAnbm9uZScgfCAnZ2xvc3NhcnknIHwgJ2pvdXJuYWwnO1xufVxuXG5leHBvcnQgY2xhc3MgSGFybW9ueVVJIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhY3Rpb25zOiBVSUFjdGlvbnM7XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVTdGFydEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQ29udGludWVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU11dGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFByb2dyZXNzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdHJlc3NQaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RyZXNzVGV4dCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0cmVzc1N0YXR1cyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEhlYXJ0SWNvbiE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZE11dGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGRlc2tQYW5lbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjZW5hcmlvQ2F0ZWdvcnkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY2VuYXJpb1RpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NlbmFyaW9NZXRhITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NlbmFyaW9Cb2R5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tFbCE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc2NhbGVTbGlkZXIhOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNjYWxlUmVhZG91dCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjYWxlSGludENvcHkhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGNhcmRzQ29udGFpbmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FyZEJ1dHRvbnMgPSBuZXcgTWFwPFRyYWRpdGlvbklkLCBIVE1MQnV0dG9uRWxlbWVudD4oKTtcbiAgcHJpdmF0ZSBhcHBseUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVzb2x1dGlvbkJveCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc29sdXRpb25UaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc29sdXRpb25UZXh0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzb2x1dGlvblRvb2xOYW1lITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzb2x1dGlvblRvb2xMaXN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbmV4dFNjZW5hcmlvQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbE1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxCYWRnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsVGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJvZHkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRpcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsTmV4dEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGVybU1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGVybUJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGVybVRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGVybVByb24hOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0ZXJtUGxhaW4hOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0ZXJtRXhhbXBsZSE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZHJhd2VyTW9kYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmF3ZXJUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRyYXdlckJvZHkhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHN1bW1hcnlPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVNjb3JlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUpvdXJuYWxMaXN0ITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0U2NlbmFyaW9SZW5kZXJlZCA9IC0xO1xuXG4gIGNvbnN0cnVjdG9yKHJvb3Q6IEhUTUxFbGVtZW50LCBhY3Rpb25zOiBVSUFjdGlvbnMpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpPy5tYXRjaGVzID8/IGZhbHNlO1xuICAgIHRoaXMuYnVpbGRET00oKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRET00oKTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDwhLS0gVGl0bGUgT3ZlcmxheSAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJoZC10aXRsZS1vdmVybGF5XCIgaWQ9XCJoZC10aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJoZC10aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImhkLWNyZXN0LXJvd1wiPlxuICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9lbWJsZW1fY29uZnVjaWFuLnBuZ1wiIGFsdD1cIkNvbmZ1Y2lhbmlzbVwiIGNsYXNzPVwiaGQtbWluaS1lbWJsZW1cIiAvPlxuICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9sb3R1c19ibG9vbS5wbmdcIiBhbHQ9XCJIYXJtb255IExvdHVzXCIgY2xhc3M9XCJoZC1taW5pLWVtYmxlbSBoZC1taW5pLWxvdHVzXCIgLz5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvZW1ibGVtX2Rhb2lzdC5wbmdcIiBhbHQ9XCJEYW9pc21cIiBjbGFzcz1cImhkLW1pbmktZW1ibGVtXCIgLz5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvZW1ibGVtX2J1ZGRoaXN0LnBuZ1wiIGFsdD1cIkJ1ZGRoaXNtXCIgY2xhc3M9XCJoZC1taW5pLWVtYmxlbVwiIC8+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJoZC1raWNrZXJcIj5Db21wYXJhdGl2ZSBQaGlsb3NvcGh5IFN0dWRpbzwvcD5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJoZC10aXRsZVwiPlNjaG9sYXJcdTIwMTlzIEhhcm1vbnkgRGVzazwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJoZC1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgR3VpZGUgS1x1MjAxMzEyIHN0dWRlbnRzIHRocm91Z2ggZXZlcnlkYXkgc2Nob29sIGNvbmZsaWN0cywgcGVlciBwcmVzc3VyZSwgYW5kIHBlcnNvbmFsIHN0cmVzc1xuICAgICAgICAgICAgYnkgYmFsYW5jaW5nIDxzdHJvbmc+QWN0aW9uPC9zdHJvbmc+IGFuZCA8c3Ryb25nPlBhdGllbmNlPC9zdHJvbmc+IHdpdGggdGltZWxlc3MgRWFzdGVybiB3aXNkb20uXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC10aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhkLWJ0biBoZC1idG4tcHJpbWFyeVwiIGlkPVwiaGQtc3RhcnQtYnRuXCI+QmVnaW4gUHJhY3RpY2U8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaGQtYnRuIGhkLWJ0bi1zZWNvbmRhcnkgaGQtaGlkZGVuXCIgaWQ9XCJoZC1jb250aW51ZS1idG5cIj5Db250aW51ZSBKb3VybmV5PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhkLWJ0biBoZC1idG4tZ2hvc3RcIiBpZD1cImhkLXRpdGxlLW11dGUtYnRuXCI+U291bmQ6IE9uPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDwhLS0gVG9wIEhVRCBCYXIgLS0+XG4gICAgICA8aGVhZGVyIGNsYXNzPVwiaGQtaHVkIGhkLWhpZGRlblwiIGlkPVwiaGQtaHVkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJoZC1odWQtbGVmdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC1waWxsXCIgaWQ9XCJoZC1wcm9ncmVzcy1waWxsXCI+U2NlbmFyaW8gMSAvIDU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtcGlsbCBoZC1waWxsLWFtYmVyXCIgaWQ9XCJoZC1zY29yZS1waWxsXCI+SGFybW9ueTogMDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImhkLWh1ZC1jZW50ZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtc3RyZXNzLXBpbGxcIiBpZD1cImhkLXN0cmVzcy1waWxsXCIgYXJpYS1saXZlPVwicG9saXRlXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLWhlYXJ0LWljb25cIiBpZD1cImhkLWhlYXJ0LWljb25cIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cdTI2NjU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLXN0cmVzcy1sYWJlbFwiPlN0cmVzczwvc3Bhbj5cbiAgICAgICAgICAgIDxzdHJvbmcgaWQ9XCJoZC1zdHJlc3MtdmFsXCI+NzIlPC9zdHJvbmc+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLXN0cmVzcy1zdGF0dXNcIiBpZD1cImhkLXN0cmVzcy1zdGF0dXNcIj5UZW5zZTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJoZC1odWQtcmlnaHRcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhkLWljb24tYnRuXCIgaWQ9XCJoZC1nbG9zc2FyeS1idG5cIiB0aXRsZT1cIlBoaWxvc29waGljYWwgR2xvc3NhcnlcIj5UZXJtczwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaGQtaWNvbi1idG5cIiBpZD1cImhkLWpvdXJuYWwtYnRuXCIgdGl0bGU9XCJIYXJtb255IEpvdXJuYWxcIj5Kb3VybmFsPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJoZC1pY29uLWJ0blwiIGlkPVwiaGQtaHVkLW11dGUtYnRuXCIgdGl0bGU9XCJUb2dnbGUgQXVkaW9cIj5Tb3VuZDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuXG4gICAgICA8IS0tIE1haW4gR2FtZXBsYXkgRGVzayBDb250cm9sIFBhbmVsIC0tPlxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJoZC1wYW5lbCBoZC1oaWRkZW5cIiBpZD1cImhkLWRlc2stcGFuZWxcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImhkLXNjZW5hcmlvLWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLXRhZ1wiIGlkPVwiaGQtc2NlbmFyaW8tY2F0XCI+U2Nob29sIFRlYW13b3JrPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaGQtbWV0YVwiIGlkPVwiaGQtc2NlbmFyaW8tbWV0YVwiPk1heWEgXHUwMEI3IDd0aCBHcmFkZTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxoMiBjbGFzcz1cImhkLXNjZW5hcmlvLXRpdGxlXCIgaWQ9XCJoZC1zY2VuYXJpby10aXRsZVwiPlRoZSBVbmZpbmlzaGVkIFNjaWVuY2UgQm9hcmQ8L2gyPlxuICAgICAgICA8cCBjbGFzcz1cImhkLXNjZW5hcmlvLWJvZHlcIiBpZD1cImhkLXNjZW5hcmlvLWJvZHlcIj48L3A+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImhkLWZlZWRiYWNrIGhkLWhpZGRlblwiIGlkPVwiaGQtZmVlZGJhY2tcIj48L2Rpdj5cblxuICAgICAgICA8IS0tIEFjdGl2ZSBEZWNpc2lvbiBDb250cm9scyAtLT5cbiAgICAgICAgPGRpdiBpZD1cImhkLWRlY2lzaW9uLXpvbmVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtc2NhbGUtYm94XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtc2NhbGUtaGVhZGVyXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaGQtc2NhbGUtZW5kIGhkLWVuZC1wYXRpZW5jZVwiPlBhdGllbmNlPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLXNjYWxlLXJlYWRvdXRcIiBpZD1cImhkLXNjYWxlLXJlYWRvdXRcIj5CYWxhbmNlZCAoNTApPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLXNjYWxlLWVuZCBoZC1lbmQtYWN0aW9uXCI+QWN0aW9uPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtc2NhbGUtY29udHJvbHNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJoZC1udWRnZS1idG5cIiBpZD1cImhkLXNjYWxlLW1pbnVzXCIgYXJpYS1sYWJlbD1cIk1vcmUgUGF0aWVuY2VcIj5cdTIyMTI8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIG1pbj1cIjBcIiBtYXg9XCIxMDBcIiB2YWx1ZT1cIjUwXCIgaWQ9XCJoZC1zY2FsZS1zbGlkZXJcIiBjbGFzcz1cImhkLXNsaWRlclwiIGFyaWEtbGFiZWw9XCJCYWxhbmNlIFNjYWxlIGJldHdlZW4gUGF0aWVuY2UgYW5kIEFjdGlvblwiIC8+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaGQtbnVkZ2UtYnRuXCIgaWQ9XCJoZC1zY2FsZS1wbHVzXCIgYXJpYS1sYWJlbD1cIk1vcmUgQWN0aW9uXCI+KzwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImhkLXNjYWxlLWhpbnRcIiBpZD1cImhkLXNjYWxlLWhpbnRcIj48L3A+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtY2FyZHNcIiBpZD1cImhkLWNhcmRzXCI+PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtYXBwbHktcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhkLWJ0biBoZC1idG4tcHJpbWFyeSBoZC1hcHBseS1idG5cIiBpZD1cImhkLWFwcGx5LWJ0blwiIGRpc2FibGVkPlxuICAgICAgICAgICAgICBTZWxlY3QgYSBUcmFkaXRpb24gdG8gQXBwbHkgV2lzZG9tXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPCEtLSBSZXNvbHV0aW9uIFJlZmxlY3Rpb24gQm94IC0tPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtcmVzb2x1dGlvbiBoZC1oaWRkZW5cIiBpZD1cImhkLXJlc29sdXRpb24tYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImhkLXJlcy1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvbG90dXNfYmxvb20ucG5nXCIgYWx0PVwiTG90dXMgQmxvb21cIiBjbGFzcz1cImhkLXJlcy1sb3R1c1wiIC8+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8cCBjbGFzcz1cImhkLWtpY2tlclwiPkhhcm1vbnkgUmVzdG9yZWQ8L3A+XG4gICAgICAgICAgICAgIDxoMyBjbGFzcz1cImhkLXJlcy10aXRsZVwiIGlkPVwiaGQtcmVzLXRpdGxlXCI+PC9oMz5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwiaGQtcmVzLXRleHRcIiBpZD1cImhkLXJlcy10ZXh0XCI+PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC10b29sLWNhcmRcIj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwiaGQtdG9vbC1sYWJlbFwiPlJlYWwtV29ybGQgU2tpbGwgQWRkZWQgdG8gSGFybW9ueSBKb3VybmFsPC9wPlxuICAgICAgICAgICAgPHN0cm9uZyBjbGFzcz1cImhkLXRvb2wtbmFtZVwiIGlkPVwiaGQtcmVzLXRvb2wtbmFtZVwiPjwvc3Ryb25nPlxuICAgICAgICAgICAgPHVsIGNsYXNzPVwiaGQtdG9vbC1saXN0XCIgaWQ9XCJoZC1yZXMtdG9vbC1saXN0XCI+PC91bD5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhkLWJ0biBoZC1idG4tcHJpbWFyeSBoZC1uZXh0LWJ0blwiIGlkPVwiaGQtbmV4dC1idG5cIj5OZXh0IFN0dWRlbnQgXHUyMTkyPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICA8IS0tIEludGVyYWN0aXZlIFR1dG9yaWFsIFdpemFyZCAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJoZC1tb2RhbC1iYWNrZHJvcCBoZC1oaWRkZW5cIiBpZD1cImhkLXR1dG9yaWFsLW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJoZC1tb2RhbC1jYXJkIGhkLXR1dG9yaWFsLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtbW9kYWwtdG9wXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLXRhZ1wiIGlkPVwiaGQtdHV0LWJhZGdlXCI+U3RlcCAxIG9mIDQ8L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhkLWxpbmstYnRuXCIgaWQ9XCJoZC10dXQtc2tpcFwiPlNraXAgVHV0b3JpYWw8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJoZC1tb2RhbC10aXRsZVwiIGlkPVwiaGQtdHV0LXRpdGxlXCI+PC9oMz5cbiAgICAgICAgICA8cCBjbGFzcz1cImhkLW1vZGFsLWJvZHlcIiBpZD1cImhkLXR1dC1ib2R5XCI+PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC10aXAtYm94XCIgaWQ9XCJoZC10dXQtdGlwXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImhkLW1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaGQtYnRuIGhkLWJ0bi1wcmltYXJ5XCIgaWQ9XCJoZC10dXQtbmV4dFwiPk5leHQgU3RlcCBcdTIxOTI8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBBdXRvbWF0aWMgVGVybSBFeHBsYW5hdGlvbiBQb3AtdXAgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwiaGQtbW9kYWwtYmFja2Ryb3AgaGQtaGlkZGVuXCIgaWQ9XCJoZC10ZXJtLW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJoZC1tb2RhbC1jYXJkIGhkLXRlcm0tY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC1tb2RhbC10b3BcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaGQtdGFnXCIgaWQ9XCJoZC10ZXJtLWJhZGdlXCI+TmV3IENvbmNlcHQ8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhkLXByb25cIiBpZD1cImhkLXRlcm0tcHJvblwiPjwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJoZC1tb2RhbC10aXRsZVwiIGlkPVwiaGQtdGVybS10aXRsZVwiPjwvaDM+XG4gICAgICAgICAgPHAgY2xhc3M9XCJoZC1tb2RhbC1ib2R5XCIgaWQ9XCJoZC10ZXJtLXBsYWluXCI+PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC1leGFtcGxlLWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz5FdmVyeWRheSBLXHUyMDEzMTIgRXhhbXBsZTo8L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwiaGQtdGVybS1leGFtcGxlXCI+PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC1tb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhkLWJ0biBoZC1idG4tcHJpbWFyeVwiIGlkPVwiaGQtdGVybS1va1wiPkdvdCBJdCBcdTIwMTQgQ29udGludWU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBHbG9zc2FyeSAvIEpvdXJuYWwgRHJhd2VyIE1vZGFsIC0tPlxuICAgICAgPGRpdiBjbGFzcz1cImhkLW1vZGFsLWJhY2tkcm9wIGhkLWhpZGRlblwiIGlkPVwiaGQtZHJhd2VyLW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJoZC1tb2RhbC1jYXJkIGhkLWRyYXdlci1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImhkLW1vZGFsLXRvcFwiPlxuICAgICAgICAgICAgPGgzIGNsYXNzPVwiaGQtbW9kYWwtdGl0bGVcIiBpZD1cImhkLWRyYXdlci10aXRsZVwiPkdsb3NzYXJ5PC9oMz5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaGQtaWNvbi1idG5cIiBpZD1cImhkLWRyYXdlci1jbG9zZVwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZC1kcmF3ZXItc2Nyb2xsXCIgaWQ9XCJoZC1kcmF3ZXItYm9keVwiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8IS0tIEVuZC1vZi1Kb3VybmV5IEhhcm1vbnkgSm91cm5hbCAmIFJlYWwtTGlmZSBBY3Rpb24gUGxhbiAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJoZC10aXRsZS1vdmVybGF5IGhkLWhpZGRlblwiIGlkPVwiaGQtc3VtbWFyeS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJoZC1zdW1tYXJ5LWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtcmVzLWhlYWRlclwiPlxuICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9sb3R1c19ibG9vbS5wbmdcIiBhbHQ9XCJMb3R1c1wiIGNsYXNzPVwiaGQtcmVzLWxvdHVzXCIgLz5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxwIGNsYXNzPVwiaGQta2lja2VyXCI+UHJhY3RpY2UgQ29tcGxldGU8L3A+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cImhkLXRpdGxlIGhkLXN1bW1hcnktdGl0bGVcIj5Zb3VyIEhhcm1vbnkgSm91cm5hbCAmIFJlYWwtTGlmZSBBY3Rpb24gUGxhbjwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cImhkLXN1bW1hcnktc2NvcmVcIiBpZD1cImhkLXN1bW1hcnktc2NvcmVcIj48L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImhkLXN1bW1hcnktc2Nyb2xsXCIgaWQ9XCJoZC1zdW1tYXJ5LWxpc3RcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtdGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJoZC1idG4gaGQtYnRuLXByaW1hcnlcIiBpZD1cImhkLXJlcGxheS1idG5cIj5QcmFjdGljZSBBZ2FpbjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMucSgnI2hkLXRpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLnRpdGxlU3RhcnRCdG4gPSB0aGlzLnEoJyNoZC1zdGFydC1idG4nKTtcbiAgICB0aGlzLnRpdGxlQ29udGludWVCdG4gPSB0aGlzLnEoJyNoZC1jb250aW51ZS1idG4nKTtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0biA9IHRoaXMucSgnI2hkLXRpdGxlLW11dGUtYnRuJyk7XG5cbiAgICB0aGlzLmh1ZEJhciA9IHRoaXMucSgnI2hkLWh1ZCcpO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MgPSB0aGlzLnEoJyNoZC1wcm9ncmVzcy1waWxsJyk7XG4gICAgdGhpcy5odWRTY29yZSA9IHRoaXMucSgnI2hkLXNjb3JlLXBpbGwnKTtcbiAgICB0aGlzLmh1ZFN0cmVzc1BpbGwgPSB0aGlzLnEoJyNoZC1zdHJlc3MtcGlsbCcpO1xuICAgIHRoaXMuaHVkU3RyZXNzVGV4dCA9IHRoaXMucSgnI2hkLXN0cmVzcy12YWwnKTtcbiAgICB0aGlzLmh1ZFN0cmVzc1N0YXR1cyA9IHRoaXMucSgnI2hkLXN0cmVzcy1zdGF0dXMnKTtcbiAgICB0aGlzLmh1ZEhlYXJ0SWNvbiA9IHRoaXMucSgnI2hkLWhlYXJ0LWljb24nKTtcbiAgICB0aGlzLmh1ZE11dGVCdG4gPSB0aGlzLnEoJyNoZC1odWQtbXV0ZS1idG4nKTtcblxuICAgIHRoaXMuZGVza1BhbmVsID0gdGhpcy5xKCcjaGQtZGVzay1wYW5lbCcpO1xuICAgIHRoaXMuc2NlbmFyaW9DYXRlZ29yeSA9IHRoaXMucSgnI2hkLXNjZW5hcmlvLWNhdCcpO1xuICAgIHRoaXMuc2NlbmFyaW9UaXRsZSA9IHRoaXMucSgnI2hkLXNjZW5hcmlvLXRpdGxlJyk7XG4gICAgdGhpcy5zY2VuYXJpb01ldGEgPSB0aGlzLnEoJyNoZC1zY2VuYXJpby1tZXRhJyk7XG4gICAgdGhpcy5zY2VuYXJpb0JvZHkgPSB0aGlzLnEoJyNoZC1zY2VuYXJpby1ib2R5Jyk7XG4gICAgdGhpcy5mZWVkYmFja0VsID0gdGhpcy5xKCcjaGQtZmVlZGJhY2snKTtcblxuICAgIHRoaXMuc2NhbGVTbGlkZXIgPSB0aGlzLnEoJyNoZC1zY2FsZS1zbGlkZXInKTtcbiAgICB0aGlzLnNjYWxlUmVhZG91dCA9IHRoaXMucSgnI2hkLXNjYWxlLXJlYWRvdXQnKTtcbiAgICB0aGlzLnNjYWxlSGludENvcHkgPSB0aGlzLnEoJyNoZC1zY2FsZS1oaW50Jyk7XG4gICAgdGhpcy5jYXJkc0NvbnRhaW5lciA9IHRoaXMucSgnI2hkLWNhcmRzJyk7XG4gICAgdGhpcy5hcHBseUJ0biA9IHRoaXMucSgnI2hkLWFwcGx5LWJ0bicpO1xuXG4gICAgdGhpcy5yZXNvbHV0aW9uQm94ID0gdGhpcy5xKCcjaGQtcmVzb2x1dGlvbi1ib3gnKTtcbiAgICB0aGlzLnJlc29sdXRpb25UaXRsZSA9IHRoaXMucSgnI2hkLXJlcy10aXRsZScpO1xuICAgIHRoaXMucmVzb2x1dGlvblRleHQgPSB0aGlzLnEoJyNoZC1yZXMtdGV4dCcpO1xuICAgIHRoaXMucmVzb2x1dGlvblRvb2xOYW1lID0gdGhpcy5xKCcjaGQtcmVzLXRvb2wtbmFtZScpO1xuICAgIHRoaXMucmVzb2x1dGlvblRvb2xMaXN0ID0gdGhpcy5xKCcjaGQtcmVzLXRvb2wtbGlzdCcpO1xuICAgIHRoaXMubmV4dFNjZW5hcmlvQnRuID0gdGhpcy5xKCcjaGQtbmV4dC1idG4nKTtcblxuICAgIHRoaXMudHV0b3JpYWxNb2RhbCA9IHRoaXMucSgnI2hkLXR1dG9yaWFsLW1vZGFsJyk7XG4gICAgdGhpcy50dXRvcmlhbEJhZGdlID0gdGhpcy5xKCcjaGQtdHV0LWJhZGdlJyk7XG4gICAgdGhpcy50dXRvcmlhbFRpdGxlID0gdGhpcy5xKCcjaGQtdHV0LXRpdGxlJyk7XG4gICAgdGhpcy50dXRvcmlhbEJvZHkgPSB0aGlzLnEoJyNoZC10dXQtYm9keScpO1xuICAgIHRoaXMudHV0b3JpYWxUaXAgPSB0aGlzLnEoJyNoZC10dXQtdGlwJyk7XG4gICAgdGhpcy50dXRvcmlhbE5leHRCdG4gPSB0aGlzLnEoJyNoZC10dXQtbmV4dCcpO1xuXG4gICAgdGhpcy50ZXJtTW9kYWwgPSB0aGlzLnEoJyNoZC10ZXJtLW1vZGFsJyk7XG4gICAgdGhpcy50ZXJtQmFkZ2UgPSB0aGlzLnEoJyNoZC10ZXJtLWJhZGdlJyk7XG4gICAgdGhpcy50ZXJtVGl0bGUgPSB0aGlzLnEoJyNoZC10ZXJtLXRpdGxlJyk7XG4gICAgdGhpcy50ZXJtUHJvbiA9IHRoaXMucSgnI2hkLXRlcm0tcHJvbicpO1xuICAgIHRoaXMudGVybVBsYWluID0gdGhpcy5xKCcjaGQtdGVybS1wbGFpbicpO1xuICAgIHRoaXMudGVybUV4YW1wbGUgPSB0aGlzLnEoJyNoZC10ZXJtLWV4YW1wbGUnKTtcblxuICAgIHRoaXMuZHJhd2VyTW9kYWwgPSB0aGlzLnEoJyNoZC1kcmF3ZXItbW9kYWwnKTtcbiAgICB0aGlzLmRyYXdlclRpdGxlID0gdGhpcy5xKCcjaGQtZHJhd2VyLXRpdGxlJyk7XG4gICAgdGhpcy5kcmF3ZXJCb2R5ID0gdGhpcy5xKCcjaGQtZHJhd2VyLWJvZHknKTtcblxuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkgPSB0aGlzLnEoJyNoZC1zdW1tYXJ5LW92ZXJsYXknKTtcbiAgICB0aGlzLnN1bW1hcnlTY29yZSA9IHRoaXMucSgnI2hkLXN1bW1hcnktc2NvcmUnKTtcbiAgICB0aGlzLnN1bW1hcnlKb3VybmFsTGlzdCA9IHRoaXMucSgnI2hkLXN1bW1hcnktbGlzdCcpO1xuXG4gICAgLy8gRGV2aWNlLWF3YXJlIHNjYWxlIGluc3RydWN0aW9uc1xuICAgIHRoaXMuc2NhbGVIaW50Q29weS50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICA/ICdTbGlkZSBvciB0YXAgXHUyMjEyIC8gKyAob3IgZHJhZyB0aGUgZGVzayBzY2FsZSkgdG8gYmFsYW5jZSBQYXRpZW5jZSBhbmQgQWN0aW9uLidcbiAgICAgIDogJ0RyYWcgdGhlIHNjYWxlIG9uIHRoZSBkZXNrLCBtb3ZlIHRoZSBzbGlkZXIsIG9yIHByZXNzIExlZnQgLyBSaWdodCBrZXlzLic7XG5cbiAgICAvLyBCaW5kIGV2ZW50c1xuICAgIHRoaXMudGl0bGVTdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblN0YXJ0KGZhbHNlKSk7XG4gICAgdGhpcy50aXRsZUNvbnRpbnVlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3RhcnQodHJ1ZSkpO1xuICAgIHRoaXMudGl0bGVNdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmh1ZE11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25Ub2dnbGVNdXRlKCkpO1xuXG4gICAgdGhpcy5xKCcjaGQtZ2xvc3NhcnktYnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25PcGVuR2xvc3NhcnkoKSk7XG4gICAgdGhpcy5xKCcjaGQtam91cm5hbC1idG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbk9wZW5Kb3VybmFsKCkpO1xuICAgIHRoaXMucSgnI2hkLWRyYXdlci1jbG9zZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQ2xvc2VNb2RhbCgpKTtcblxuICAgIHRoaXMuc2NhbGVTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25TY2FsZUNoYW5nZShOdW1iZXIodGhpcy5zY2FsZVNsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuICAgIHRoaXMucSgnI2hkLXNjYWxlLW1pbnVzJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25TY2FsZUNoYW5nZShNYXRoLm1heCgwLCBOdW1iZXIodGhpcy5zY2FsZVNsaWRlci52YWx1ZSkgLSA4KSk7XG4gICAgfSk7XG4gICAgdGhpcy5xKCcjaGQtc2NhbGUtcGx1cycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU2NhbGVDaGFuZ2UoTWF0aC5taW4oMTAwLCBOdW1iZXIodGhpcy5zY2FsZVNsaWRlci52YWx1ZSkgKyA4KSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFwcGx5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQXBwbHlXaXNkb20oKSk7XG4gICAgdGhpcy5uZXh0U2NlbmFyaW9CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25OZXh0U2NlbmFyaW8oKSk7XG4gICAgdGhpcy5xKCcjaGQtcmVwbGF5LWJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUmVzdGFydCgpKTtcblxuICAgIHRoaXMudHV0b3JpYWxOZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uVHV0b3JpYWxOZXh0KCkpO1xuICAgIHRoaXMucSgnI2hkLXR1dC1za2lwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25UdXRvcmlhbFNraXAoKSk7XG4gICAgdGhpcy5xKCcjaGQtdGVybS1vaycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uRGlzbWlzc1Rlcm1Qb3B1cCgpKTtcblxuICAgIHRoaXMuYnVpbGRUcmFkaXRpb25DYXJkcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRyYWRpdGlvbkNhcmRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2FyZHNDb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5jYXJkQnV0dG9ucy5jbGVhcigpO1xuICAgIGNvbnN0IG9yZGVyOiBUcmFkaXRpb25JZFtdID0gWydjb25mdWNpYW5pc20nLCAnZGFvaXNtJywgJ2J1ZGRoaXNtJ107XG4gICAgZm9yIChjb25zdCBpZCBvZiBvcmRlcikge1xuICAgICAgY29uc3QgbWV0YSA9IFRSQURJVElPTlNbaWRdO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdoZC10cmFkLWNhcmQnO1xuICAgICAgYnRuLmRhdGFzZXQudHJhZGl0aW9uID0gaWQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIHNyYz1cIiR7bWV0YS5lbWJsZW1QYXRofVwiIGFsdD1cIiR7bWV0YS5uYW1lfVwiIGNsYXNzPVwiaGQtdHJhZC1lbWJsZW1cIiAvPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtdHJhZC10ZXh0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImhkLXRyYWQtaGVhZFwiPlxuICAgICAgICAgICAgPHN0cm9uZyBjbGFzcz1cImhkLXRyYWQtbmFtZVwiPiR7bWV0YS5uYW1lfTwvc3Ryb25nPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJoZC10cmFkLXN1YlwiPiR7bWV0YS5zdWJ0aXRsZX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJoZC10cmFkLWFjdGlvblwiIGRhdGEtcm9sZT1cImFjdGlvbi10aXRsZVwiPjwvcD5cbiAgICAgICAgICA8cCBjbGFzcz1cImhkLXRyYWQtZGVzY1wiIGRhdGEtcm9sZT1cImFjdGlvbi1kZXNjXCI+PC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TZWxlY3RUcmFkaXRpb24oaWQpKTtcbiAgICAgIHRoaXMuY2FyZHNDb250YWluZXIuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMuY2FyZEJ1dHRvbnMuc2V0KGlkLCBidG4pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IFVJVmlld1N0YXRlKTogdm9pZCB7XG4gICAgLy8gMS4gU2NyZWVuIHZpc2liaWxpdHlcbiAgICBjb25zdCBzaG93VGVybSA9XG4gICAgICBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc3RhdGUudHV0b3JpYWxBY3RpdmUgJiYgc3RhdGUuYWN0aXZlVGVybVBvcHVwICE9PSBudWxsO1xuICAgIGNvbnN0IHNob3dEcmF3ZXIgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS5vcGVuTW9kYWwgIT09ICdub25lJztcbiAgICBjb25zdCBoYXNNb2RhbE9wZW4gPVxuICAgICAgc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgKHN0YXRlLnR1dG9yaWFsQWN0aXZlIHx8IHNob3dUZXJtIHx8IHNob3dEcmF3ZXIpO1xuXG4gICAgdGhpcy50b2dnbGUodGhpcy50aXRsZU92ZXJsYXksIHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy50b2dnbGUodGhpcy5odWRCYXIsIHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzdGF0ZS50dXRvcmlhbEFjdGl2ZSk7XG4gICAgdGhpcy50b2dnbGUodGhpcy5kZXNrUGFuZWwsIHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFoYXNNb2RhbE9wZW4pO1xuICAgIHRoaXMudG9nZ2xlKHRoaXMuc3VtbWFyeU92ZXJsYXksIHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyk7XG5cbiAgICAvLyBUaXRsZSBidXR0b25zXG4gICAgdGhpcy50b2dnbGUodGhpcy50aXRsZUNvbnRpbnVlQnRuLCBzdGF0ZS5oYXNTYXZlZFByb2dyZXNzKTtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0bi50ZXh0Q29udGVudCA9IHN0YXRlLm11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gICAgdGhpcy5odWRNdXRlQnRuLnRleHRDb250ZW50ID0gc3RhdGUubXV0ZWQgPyAnTXV0ZWQnIDogJ1NvdW5kJztcblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3Qgc2NlbmFyaW8gPSBTQ0VOQVJJT1NbTWF0aC5taW4oc3RhdGUuc2NlbmFyaW9JbmRleCwgU0NFTkFSSU9TLmxlbmd0aCAtIDEpXTtcblxuICAgICAgLy8gSFVEXG4gICAgICB0aGlzLmh1ZFByb2dyZXNzLnRleHRDb250ZW50ID0gYFNjZW5hcmlvICR7c3RhdGUuc2NlbmFyaW9JbmRleCArIDF9IC8gJHtTQ0VOQVJJT1MubGVuZ3RofWA7XG4gICAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYEhhcm1vbnk6ICR7c3RhdGUuc2NvcmV9YDtcblxuICAgICAgLy8gU3RyZXNzIGhlYXJ0YmVhdCBtZXRlclxuICAgICAgY29uc3Qgcm91bmRlZFN0cmVzcyA9IE1hdGgucm91bmQoc3RhdGUuc3RyZXNzKTtcbiAgICAgIHRoaXMuaHVkU3RyZXNzVGV4dC50ZXh0Q29udGVudCA9IGAke3JvdW5kZWRTdHJlc3N9JWA7XG4gICAgICBjb25zdCBsZXZlbCA9IHJvdW5kZWRTdHJlc3MgPCAzOCA/ICdjYWxtJyA6IHJvdW5kZWRTdHJlc3MgPCA2OCA/ICdzdGVhZHknIDogJ3RlbnNlJztcbiAgICAgIHRoaXMuaHVkU3RyZXNzUGlsbC5kYXRhc2V0LmxldmVsID0gbGV2ZWw7XG4gICAgICB0aGlzLmh1ZFN0cmVzc1N0YXR1cy50ZXh0Q29udGVudCA9XG4gICAgICAgIGxldmVsID09PSAnY2FsbScgPyAnU2VyZW5lJyA6IGxldmVsID09PSAnc3RlYWR5JyA/ICdTdGVhZHknIDogJ1RlbnNlJztcbiAgICAgIGNvbnN0IGJlYXREdXIgPSAoMS4xNSAtIChyb3VuZGVkU3RyZXNzIC8gMTAwKSAqIDAuNjIpLnRvRml4ZWQoMik7XG4gICAgICB0aGlzLmh1ZEhlYXJ0SWNvbi5zdHlsZS5hbmltYXRpb25EdXJhdGlvbiA9IGAke2JlYXREdXJ9c2A7XG5cbiAgICAgIC8vIFNjZW5hcmlvIHRleHQgKG9ubHkgcmVidWlsZCBjbGlja2FibGUgY2hpcHMgd2hlbiBzY2VuYXJpbyBjaGFuZ2VzKVxuICAgICAgaWYgKHRoaXMubGFzdFNjZW5hcmlvUmVuZGVyZWQgIT09IHN0YXRlLnNjZW5hcmlvSW5kZXgpIHtcbiAgICAgICAgdGhpcy5sYXN0U2NlbmFyaW9SZW5kZXJlZCA9IHN0YXRlLnNjZW5hcmlvSW5kZXg7XG4gICAgICAgIHRoaXMucmVuZGVyU2NlbmFyaW9Db250ZW50KHNjZW5hcmlvKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2NhbGUgcmVhZG91dFxuICAgICAgdGhpcy5zY2FsZVNsaWRlci52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0YXRlLnNjYWxlVmFsdWUpKTtcbiAgICAgIGNvbnN0IHYgPSBNYXRoLnJvdW5kKHN0YXRlLnNjYWxlVmFsdWUpO1xuICAgICAgY29uc3Qgem9uZUxhYmVsID1cbiAgICAgICAgdiA8IDM1ID8gJ1JlZmxlY3RpdmUgUGF0aWVuY2UnIDogdiA+IDY1ID8gJ1Byb2FjdGl2ZSBBY3Rpb24nIDogJ0NlbnRlcmVkIEJhbGFuY2UnO1xuICAgICAgdGhpcy5zY2FsZVJlYWRvdXQudGV4dENvbnRlbnQgPSBgJHt6b25lTGFiZWx9ICgke3Z9KWA7XG5cbiAgICAgIC8vIFRyYWRpdGlvbiBjYXJkIHNlbGVjdGlvblxuICAgICAgZm9yIChjb25zdCBbaWQsIGJ0bl0gb2YgdGhpcy5jYXJkQnV0dG9ucy5lbnRyaWVzKCkpIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLXNlbGVjdGVkJywgc3RhdGUuc2VsZWN0ZWRUcmFkaXRpb24gPT09IGlkKTtcbiAgICAgIH1cblxuICAgICAgLy8gQXBwbHkgYnV0dG9uIHN0YXRlXG4gICAgICBpZiAoc3RhdGUuc2VsZWN0ZWRUcmFkaXRpb24pIHtcbiAgICAgICAgdGhpcy5hcHBseUJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmFwcGx5QnRuLnRleHRDb250ZW50ID0gYEFwcGx5ICR7VFJBRElUSU9OU1tzdGF0ZS5zZWxlY3RlZFRyYWRpdGlvbl0ubmFtZX1gO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hcHBseUJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuYXBwbHlCdG4udGV4dENvbnRlbnQgPSAnQ2hvb3NlIGEgVHJhZGl0aW9uIEFib3ZlJztcbiAgICAgIH1cblxuICAgICAgLy8gRmVlZGJhY2sgYmFubmVyXG4gICAgICBpZiAoc3RhdGUuZmVlZGJhY2tCYW5uZXIpIHtcbiAgICAgICAgdGhpcy5mZWVkYmFja0VsLmNsYXNzTGlzdC5yZW1vdmUoJ2hkLWhpZGRlbicsICdpcy1oaW50JywgJ2lzLXN1Y2Nlc3MnKTtcbiAgICAgICAgdGhpcy5mZWVkYmFja0VsLmNsYXNzTGlzdC5hZGQoXG4gICAgICAgICAgc3RhdGUuZmVlZGJhY2tCYW5uZXIua2luZCA9PT0gJ3N1Y2Nlc3MnID8gJ2lzLXN1Y2Nlc3MnIDogJ2lzLWhpbnQnLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLmZlZWRiYWNrRWwudGV4dENvbnRlbnQgPSBzdGF0ZS5mZWVkYmFja0Jhbm5lci50ZXh0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5mZWVkYmFja0VsLmNsYXNzTGlzdC5hZGQoJ2hkLWhpZGRlbicpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZWNpc2lvbiB2cyBSZXNvbHV0aW9uIHZpZXdcbiAgICAgIHRoaXMudG9nZ2xlKHRoaXMucSgnI2hkLWRlY2lzaW9uLXpvbmUnKSwgIXN0YXRlLnJlc29sdmVkQ3VycmVudCk7XG4gICAgICB0aGlzLnRvZ2dsZSh0aGlzLnJlc29sdXRpb25Cb3gsIHN0YXRlLnJlc29sdmVkQ3VycmVudCk7XG4gICAgICBpZiAoc3RhdGUucmVzb2x2ZWRDdXJyZW50KSB7XG4gICAgICAgIHRoaXMucmVzb2x1dGlvblRpdGxlLnRleHRDb250ZW50ID0gc2NlbmFyaW8ucmVzb2x1dGlvblRpdGxlO1xuICAgICAgICB0aGlzLnJlc29sdXRpb25UZXh0LnRleHRDb250ZW50ID0gc2NlbmFyaW8ucmVzb2x1dGlvblJlZmxlY3Rpb247XG4gICAgICAgIHRoaXMucmVzb2x1dGlvblRvb2xOYW1lLnRleHRDb250ZW50ID0gc2NlbmFyaW8ucmVhbFdvcmxkVG9vbE5hbWU7XG4gICAgICAgIHRoaXMucmVzb2x1dGlvblRvb2xMaXN0LmlubmVySFRNTCA9IHNjZW5hcmlvLnJlYWxXb3JsZFRvb2xTdGVwc1xuICAgICAgICAgIC5tYXAoKHN0ZXApID0+IGA8bGk+JHtzdGVwfTwvbGk+YClcbiAgICAgICAgICAuam9pbignJyk7XG4gICAgICAgIHRoaXMubmV4dFNjZW5hcmlvQnRuLnRleHRDb250ZW50ID1cbiAgICAgICAgICBzdGF0ZS5zY2VuYXJpb0luZGV4ID49IFNDRU5BUklPUy5sZW5ndGggLSAxXG4gICAgICAgICAgICA/ICdWaWV3IEhhcm1vbnkgSm91cm5hbCBcdTIxOTInXG4gICAgICAgICAgICA6ICdOZXh0IFN0dWRlbnQgXHUyMTkyJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUdXRvcmlhbCBtb2RhbFxuICAgIHRoaXMudG9nZ2xlKHRoaXMudHV0b3JpYWxNb2RhbCwgc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUudHV0b3JpYWxBY3RpdmUpO1xuICAgIGlmIChzdGF0ZS50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW01hdGgubWluKHN0YXRlLnR1dG9yaWFsU3RlcCwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSldO1xuICAgICAgdGhpcy50dXRvcmlhbEJhZGdlLnRleHRDb250ZW50ID0gYEd1aWRlIFx1MDBCNyBTdGVwICR7c3RhdGUudHV0b3JpYWxTdGVwICsgMX0gb2YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICAgIHRoaXMudHV0b3JpYWxUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgICB0aGlzLnR1dG9yaWFsQm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICAgIHRoaXMudHV0b3JpYWxUaXAudGV4dENvbnRlbnQgPSBgVGlwOiAke3N0ZXAudGlwfWA7XG4gICAgICB0aGlzLnR1dG9yaWFsTmV4dEJ0bi50ZXh0Q29udGVudCA9XG4gICAgICAgIHN0YXRlLnR1dG9yaWFsU3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ1N0YXJ0IEhlbHBpbmcgU3R1ZGVudHMnIDogJ05leHQgU3RlcCBcdTIxOTInO1xuICAgIH1cblxuICAgIC8vIEF1dG9tYXRpYyB0ZXJtIGV4cGxhbmF0aW9uIHBvcHVwIChzaG93biBhZnRlciB0dXRvcmlhbCBpcyBkaXNtaXNzZWQpXG4gICAgdGhpcy50b2dnbGUodGhpcy50ZXJtTW9kYWwsIHNob3dUZXJtKTtcbiAgICBpZiAoc2hvd1Rlcm0gJiYgc3RhdGUuYWN0aXZlVGVybVBvcHVwKSB7XG4gICAgICBjb25zdCB0ID0gc3RhdGUuYWN0aXZlVGVybVBvcHVwO1xuICAgICAgdGhpcy50ZXJtQmFkZ2UudGV4dENvbnRlbnQgPVxuICAgICAgICB0LnRyYWRpdGlvbiA9PT0gJ2dlbmVyYWwnID8gJ05ldyBTY2hvbGFyIFRvb2wnIDogYCR7VFJBRElUSU9OU1t0LnRyYWRpdGlvbl0ubmFtZX0gQ29uY2VwdGA7XG4gICAgICB0aGlzLnRlcm1UaXRsZS50ZXh0Q29udGVudCA9IHQudGVybTtcbiAgICAgIHRoaXMudGVybVByb24udGV4dENvbnRlbnQgPSB0LnByb251bmNpYXRpb247XG4gICAgICB0aGlzLnRlcm1QbGFpbi50ZXh0Q29udGVudCA9IHQucGxhaW5FeHBsYW5hdGlvbjtcbiAgICAgIHRoaXMudGVybUV4YW1wbGUudGV4dENvbnRlbnQgPSB0LmV2ZXJ5ZGF5RXhhbXBsZTtcbiAgICB9XG5cbiAgICAvLyBHbG9zc2FyeSAvIEpvdXJuYWwgZHJhd2VyXG4gICAgdGhpcy50b2dnbGUodGhpcy5kcmF3ZXJNb2RhbCwgc2hvd0RyYXdlcik7XG4gICAgaWYgKHNob3dEcmF3ZXIpIHtcbiAgICAgIHRoaXMucmVuZGVyRHJhd2VyKHN0YXRlLm9wZW5Nb2RhbCwgc3RhdGUudW5sb2NrZWRUZXJtcywgc3RhdGUuam91cm5hbCk7XG4gICAgfVxuXG4gICAgLy8gRW5kIHN1bW1hcnlcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnJlbmRlclN1bW1hcnkoc3RhdGUuc2NvcmUsIHN0YXRlLmpvdXJuYWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2NlbmFyaW9Db250ZW50KHNjZW5hcmlvOiBTY2VuYXJpb0RhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5hcmlvQ2F0ZWdvcnkudGV4dENvbnRlbnQgPSBzY2VuYXJpby5jYXRlZ29yeTtcbiAgICB0aGlzLnNjZW5hcmlvTWV0YS50ZXh0Q29udGVudCA9IGAke3NjZW5hcmlvLnN0dWRlbnROYW1lfSBcdTAwQjcgJHtzY2VuYXJpby5zdHVkZW50R3JhZGV9YDtcbiAgICB0aGlzLnNjZW5hcmlvVGl0bGUudGV4dENvbnRlbnQgPSBzY2VuYXJpby50aXRsZTtcblxuICAgIC8vIERpbGVtbWEgdGV4dCArIGludGVyYWN0aXZlIHRlcm0gY2hpcHNcbiAgICB0aGlzLnNjZW5hcmlvQm9keS5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCB0ZXh0U3BhbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICB0ZXh0U3Bhbi50ZXh0Q29udGVudCA9IHNjZW5hcmlvLmRpbGVtbWFUZXh0O1xuICAgIHRoaXMuc2NlbmFyaW9Cb2R5LmFwcGVuZENoaWxkKHRleHRTcGFuKTtcblxuICAgIGlmIChzY2VuYXJpby5oaWdobGlnaHRUZXJtcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjaGlwUm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjaGlwUm93LmNsYXNzTmFtZSA9ICdoZC10ZXJtLWNoaXBzJztcbiAgICAgIGZvciAoY29uc3QgdGlkIG9mIHNjZW5hcmlvLmhpZ2hsaWdodFRlcm1zKSB7XG4gICAgICAgIGNvbnN0IHRlcm0gPSBHTE9TU0FSWV9URVJNU1t0aWRdO1xuICAgICAgICBpZiAoIXRlcm0pIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGNoaXAudHlwZSA9ICdidXR0b24nO1xuICAgICAgICBjaGlwLmNsYXNzTmFtZSA9ICdoZC10ZXJtLWNoaXAnO1xuICAgICAgICBjaGlwLnRleHRDb250ZW50ID0gYD8gJHt0ZXJtLnRlcm19YDtcbiAgICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbk9wZW5UZXJtKHRpZCkpO1xuICAgICAgICBjaGlwUm93LmFwcGVuZENoaWxkKGNoaXApO1xuICAgICAgfVxuICAgICAgdGhpcy5zY2VuYXJpb0JvZHkuYXBwZW5kQ2hpbGQoY2hpcFJvdyk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHRyYWRpdGlvbiBjYXJkIGFjdGlvbnMgZm9yIHRoaXMgc2NlbmFyaW9cbiAgICBmb3IgKGNvbnN0IFtpZCwgYnRuXSBvZiB0aGlzLmNhcmRCdXR0b25zLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgYXBwID0gc2NlbmFyaW8uYXBwcm9hY2hlc1tpZF07XG4gICAgICBjb25zdCB0aXRsZUVsID0gYnRuLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJvbGU9XCJhY3Rpb24tdGl0bGVcIl0nKTtcbiAgICAgIGNvbnN0IGRlc2NFbCA9IGJ0bi5xdWVyeVNlbGVjdG9yKCdbZGF0YS1yb2xlPVwiYWN0aW9uLWRlc2NcIl0nKTtcbiAgICAgIGlmICh0aXRsZUVsKSB0aXRsZUVsLnRleHRDb250ZW50ID0gYXBwLmFjdGlvblRpdGxlO1xuICAgICAgaWYgKGRlc2NFbCkgZGVzY0VsLnRleHRDb250ZW50ID0gYXBwLmFjdGlvblN1bW1hcnk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEcmF3ZXIoXG4gICAgbW9kZTogJ25vbmUnIHwgJ2dsb3NzYXJ5JyB8ICdqb3VybmFsJyxcbiAgICB1bmxvY2tlZFRlcm1zOiBzdHJpbmdbXSxcbiAgICBqb3VybmFsOiBKb3VybmFsRW50cnlbXSxcbiAgKTogdm9pZCB7XG4gICAgaWYgKG1vZGUgPT09ICdnbG9zc2FyeScpIHtcbiAgICAgIHRoaXMuZHJhd2VyVGl0bGUudGV4dENvbnRlbnQgPSAnUGhpbG9zb3BoaWNhbCBUZXJtcyAoUGxhaW4tRW5nbGlzaCBHdWlkZSknO1xuICAgICAgY29uc3QgaWRzID0gdW5sb2NrZWRUZXJtcy5sZW5ndGggPiAwID8gdW5sb2NrZWRUZXJtcyA6IE9iamVjdC5rZXlzKEdMT1NTQVJZX1RFUk1TKTtcbiAgICAgIHRoaXMuZHJhd2VyQm9keS5pbm5lckhUTUwgPSBpZHNcbiAgICAgICAgLm1hcCgoaWQpID0+IEdMT1NTQVJZX1RFUk1TW2lkXSlcbiAgICAgICAgLmZpbHRlcihCb29sZWFuKVxuICAgICAgICAubWFwKFxuICAgICAgICAgICh0KSA9PiBgXG4gICAgICAgICAgPGFydGljbGUgY2xhc3M9XCJoZC1kcmF3ZXItaXRlbVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhkLWRyYXdlci1pdGVtLWhlYWRcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4ke3QudGVybX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJoZC1wcm9uXCI+JHt0LnByb251bmNpYXRpb259PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8cD4ke3QucGxhaW5FeHBsYW5hdGlvbn08L3A+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImhkLWRyYXdlci1leFwiPjxlbT5JbiBldmVyeWRheSBsaWZlOjwvZW0+ICR7dC5ldmVyeWRheUV4YW1wbGV9PC9wPlxuICAgICAgICAgIDwvYXJ0aWNsZT5cbiAgICAgICAgYCxcbiAgICAgICAgKVxuICAgICAgICAuam9pbignJyk7XG4gICAgfSBlbHNlIGlmIChtb2RlID09PSAnam91cm5hbCcpIHtcbiAgICAgIHRoaXMuZHJhd2VyVGl0bGUudGV4dENvbnRlbnQgPSAnSGFybW9ueSBKb3VybmFsICYgUmVhbC1MaWZlIFNraWxscyc7XG4gICAgICBpZiAoam91cm5hbC5sZW5ndGggPT09IDApIHtcbiAgICAgICAgdGhpcy5kcmF3ZXJCb2R5LmlubmVySFRNTCA9XG4gICAgICAgICAgJzxwIGNsYXNzPVwiaGQtZW1wdHktbm90ZVwiPlJlc29sdmUgeW91ciBmaXJzdCBzdHVkZW50IGRpbGVtbWEgdG8gcmVjb3JkIHlvdXIgZmlyc3QgcmVhbC13b3JsZCBoYXJtb255IHNraWxsIGhlcmUuPC9wPic7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmRyYXdlckJvZHkuaW5uZXJIVE1MID0gam91cm5hbFxuICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAoZW50cnkpID0+IGBcbiAgICAgICAgICAgIDxhcnRpY2xlIGNsYXNzPVwiaGQtZHJhd2VyLWl0ZW1cIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhkLWRyYXdlci1pdGVtLWhlYWRcIj5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7ZW50cnkucmVhbFdvcmxkVG9vbE5hbWV9PC9zdHJvbmc+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJoZC10YWdcIj4ke1RSQURJVElPTlNbZW50cnkudHJhZGl0aW9uXS5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxwIGNsYXNzPVwiaGQtZHJhd2VyLXN1YlwiPiR7ZW50cnkuc3R1ZGVudE5hbWV9IFx1MjAxNCAke2VudHJ5LnNjZW5hcmlvVGl0bGV9PC9wPlxuICAgICAgICAgICAgICA8dWwgY2xhc3M9XCJoZC10b29sLWxpc3RcIj5cbiAgICAgICAgICAgICAgICAke2VudHJ5LnJlYWxXb3JsZFRvb2xTdGVwcy5tYXAoKHMpID0+IGA8bGk+JHtzfTwvbGk+YCkuam9pbignJyl9XG4gICAgICAgICAgICAgIDwvdWw+XG4gICAgICAgICAgICA8L2FydGljbGU+XG4gICAgICAgICAgYCxcbiAgICAgICAgICApXG4gICAgICAgICAgLmpvaW4oJycpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3VtbWFyeShzY29yZTogbnVtYmVyLCBqb3VybmFsOiBKb3VybmFsRW50cnlbXSk6IHZvaWQge1xuICAgIHRoaXMuc3VtbWFyeVNjb3JlLnRleHRDb250ZW50ID0gYFRvdGFsIEhhcm1vbnkgU2NvcmU6ICR7c2NvcmV9IFx1MDBCNyAke2pvdXJuYWwubGVuZ3RofSBSZWFsLVdvcmxkIExpZmUgU2tpbGxzIENvbGxlY3RlZGA7XG4gICAgdGhpcy5zdW1tYXJ5Sm91cm5hbExpc3QuaW5uZXJIVE1MID0gam91cm5hbFxuICAgICAgLm1hcChcbiAgICAgICAgKGVudHJ5LCBpKSA9PiBgXG4gICAgICAgIDxhcnRpY2xlIGNsYXNzPVwiaGQtZHJhd2VyLWl0ZW1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaGQtZHJhd2VyLWl0ZW0taGVhZFwiPlxuICAgICAgICAgICAgPHN0cm9uZz4ke2kgKyAxfS4gJHtlbnRyeS5yZWFsV29ybGRUb29sTmFtZX08L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaGQtdGFnXCI+JHtUUkFESVRJT05TW2VudHJ5LnRyYWRpdGlvbl0ubmFtZX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJoZC1kcmF3ZXItc3ViXCI+JHtlbnRyeS5zdHVkZW50TmFtZX0gXHUwMEI3IEZpbmFsIFN0cmVzcyAke01hdGgucm91bmQoZW50cnkuZmluYWxTdHJlc3MpfSU8L3A+XG4gICAgICAgICAgPHA+JHtlbnRyeS5yZWZsZWN0aW9ufTwvcD5cbiAgICAgICAgICA8dWwgY2xhc3M9XCJoZC10b29sLWxpc3RcIj5cbiAgICAgICAgICAgICR7ZW50cnkucmVhbFdvcmxkVG9vbFN0ZXBzLm1hcCgocykgPT4gYDxsaT4ke3N9PC9saT5gKS5qb2luKCcnKX1cbiAgICAgICAgICA8L3VsPlxuICAgICAgICA8L2FydGljbGU+XG4gICAgICBgLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGUoZWw6IEhUTUxFbGVtZW50LCB2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGQtaGlkZGVuJywgIXZpc2libGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBxPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oc2VsZWN0b3I6IHN0cmluZyk6IFQge1xuICAgIGNvbnN0IGVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8VD4oc2VsZWN0b3IpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBVSSBlbGVtZW50OiAke3NlbGVjdG9yfWApO1xuICAgIHJldHVybiBlbDtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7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
