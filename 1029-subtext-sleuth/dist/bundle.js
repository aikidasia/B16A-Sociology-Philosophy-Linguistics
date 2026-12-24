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

  // ../tmp/pf-build-phaser-shim-G09KXg/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-G09KXg/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_sleuth.mp3",
    pop: "assets/audio/sfx_pop.wav",
    aha: "assets/audio/sfx_aha.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    wrong: "assets/audio/sfx_wrong.wav",
    rankup: "assets/audio/sfx_rankup.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var SleuthAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.78,
        muteStorageKey: "subtext_sleuth_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      this.mgr.unlock();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    playPop() {
      this.mgr.playSfx("pop", { volume: 0.72, jitter: 0.08 });
    }
    playAha() {
      this.mgr.playSfx("aha", { volume: 0.88 });
    }
    playStamp() {
      this.mgr.playSfx("stamp", { volume: 0.8 });
    }
    playWrong() {
      this.mgr.playSfx("wrong", { volume: 0.7 });
    }
    playRankUp() {
      this.mgr.playSfx("rankup", { volume: 0.9 });
    }
    playClick() {
      this.mgr.playSfx("click", { volume: 0.55, jitter: 0.06 });
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/data/curriculum.ts
  var CHARACTER_META = {
    maya: { name: "Maya", textureKey: "char_maya", nativeFacing: "right" },
    leo: { name: "Leo", textureKey: "char_leo", nativeFacing: "left" },
    sam: { name: "Sam", textureKey: "char_sam", nativeFacing: "right" },
    chef: { name: "Chef Tessa", textureKey: "char_chef", nativeFacing: "left" }
  };
  var MAXIMS = {
    quantity: {
      id: "quantity",
      name: "Quantity",
      shortRule: "Give just enough info",
      color: "#3a86ff",
      plainDefinition: "Give the right amount of information \u2014 not way too little, and not way too much.",
      floutExplanation: "When someone gives a surprisingly short or vague answer, they are often being polite, hiding bad news, or hinting at what they left out!",
      everydayExample: 'Asking "How was my singing?" and hearing "Well, you sure were loud!" \u2014 leaving out "good" sends a gentle hint.'
    },
    quality: {
      id: "quality",
      name: "Quality",
      shortRule: "Be truthful (no sarcasm)",
      color: "#ff595e",
      plainDefinition: "Say what you believe is true, and avoid saying things that are obviously false.",
      floutExplanation: "When someone says the obvious opposite of reality (sarcasm or wild exaggeration), they expect you to spot the joke or frustration!",
      everydayExample: 'Stepping in a giant puddle and saying, "Oh great, my favorite part of the day!"'
    },
    relation: {
      id: "relation",
      name: "Relation",
      shortRule: "Stay on topic",
      color: "#19a7a8",
      plainDefinition: "Keep your reply connected to what the other person just asked or talked about.",
      floutExplanation: "When someone suddenly changes the subject or replies with a side comment, they are nudging you to notice a hint, warning, or trade!",
      everydayExample: 'Asking "Is that cookie for me?" and hearing "Sure would be nice to have some pretzels..."'
    },
    manner: {
      id: "manner",
      name: "Manner",
      shortRule: "Be clear & direct",
      color: "#8338ec",
      plainDefinition: "Speak clearly, in order, and without unnecessary riddles or confusing detours.",
      floutExplanation: "When someone talks in a roundabout, extra-formal, or playful riddle style, they may be keeping a secret, teasing, or softening criticism!",
      everydayExample: `A parent saying "Let's go get some I-C-E C-R-E-A-M" so a toddler won't catch on yet.`
    }
  };
  var MAXIM_ORDER = ["quantity", "quality", "relation", "manner"];
  var RANKS = [
    {
      index: 0,
      title: "Cafeteria Listener",
      badge: "\u{1F96A}",
      backdrop: "cafeteria",
      minSolved: 0,
      description: "Decode friendly lunchroom teasing, trades, and kitchen clues!"
    },
    {
      index: 1,
      title: "Hallway Diplomat",
      badge: "\u{1F392}",
      backdrop: "hallway",
      minSolved: 4,
      description: "Navigate locker favors, group projects, and hallway hints!"
    },
    {
      index: 2,
      title: "Subtext Sleuth",
      badge: "\u{1F50E}",
      backdrop: "library",
      minSolved: 7,
      description: "Master polite requests, diplomatic feedback, and everyday irony!"
    },
    {
      index: 3,
      title: "Master Pragmatist",
      badge: "\u{1F3C6}",
      backdrop: "library",
      minSolved: 10,
      description: "You can read between the lines like a real-life linguistics pro!"
    }
  ];
  var TUTORIAL_CASE = {
    backdrop: "cafeteria",
    leftChar: "chef",
    rightChar: "leo",
    setupSpeaker: "left",
    setupText: "Hey Leo, can you pass the salt?",
    targetSpeaker: "right",
    targetText: "Yes! (sits completely still without moving)",
    choices: [
      {
        text: "She is politely asking Leo to hand her the salt shaker.",
        isCorrect: true
      },
      {
        text: "She is running a science quiz on whether Leo has working arms.",
        isCorrect: false,
        wrongFeedback: 'That is the literal dictionary meaning! In everyday life, "Can you...?" at a table is a polite indirect request.'
      }
    ],
    literalSummary: '"Are you physically able to lift the salt?" \u2192 "Yes!"',
    intendedSummary: '"Please hand me the salt shaker!"',
    realLifeTip: 'Polite questions like "Can you pass the salt?" or "Could you open the window?" are indirect requests \u2014 people want action, not just a "yes"!'
  };
  var CASES = [
    // RANK 1: CAFETERIA LISTENER (Cases 1–4, introduces each maxim one by one)
    {
      id: "case_1_chili",
      caseNumber: 1,
      title: "The Mystery Chili",
      rankIndex: 0,
      backdrop: "cafeteria",
      leftChar: "sam",
      rightChar: "maya",
      setupSpeaker: "left",
      setupText: "I tried a new chili recipe for lunch! How does it taste?",
      setupExpr: 0,
      targetSpeaker: "right",
      targetText: "Well... it is definitely very warm!",
      targetExpr: 1,
      listenerExpr: 2,
      floutedMaxim: "quantity",
      maximHint: "Notice how Maya left out any words about flavor! Which maxim is about giving enough information?",
      subtextHint: "If someone only compliments the temperature of food, what are they politely avoiding saying?",
      subtextChoices: [
        {
          text: "Maya did not love the flavor, so she is trying to be polite.",
          isCorrect: true
        },
        {
          text: "Maya thinks the chili is the best meal she has ever tasted.",
          isCorrect: false,
          wrongFeedback: `If she loved it, she would say "Delicious!" Saying only "it's warm" leaves out praise on purpose.`
        },
        {
          text: "Maya wants Sam to put the chili in the microwave.",
          isCorrect: false,
          wrongFeedback: "She already said it's warm! Think about what information she chose NOT to share."
        }
      ],
      literalSummary: '"The chili has a high temperature."',
      intendedSummary: `"I'm not a big fan of the taste, but I don't want to hurt your feelings."`,
      replayIcon: "?",
      replayLeftExpr: 1,
      replayRightExpr: 3,
      realLifeTip: `When a friend gives a very short or vague compliment, they might be sparing your feelings. It's okay to kindly ask, "Honest feedback \u2014 would you change anything?"`
    },
    {
      id: "case_2_fries",
      caseNumber: 2,
      title: "The Great Fry Spill",
      rankIndex: 0,
      backdrop: "cafeteria",
      leftChar: "maya",
      rightChar: "leo",
      setupSpeaker: "left",
      setupText: "Whoa, your tray tipped! Your fries went everywhere!",
      setupExpr: 2,
      targetSpeaker: "right",
      targetText: "Oh, awesome! Picking fries off the floor is my absolute favorite hobby.",
      targetExpr: 1,
      listenerExpr: 0,
      floutedMaxim: "quality",
      maximHint: "Is picking fries off the floor REALLY Leo's favorite hobby? Which maxim is about telling the truth?",
      subtextHint: "Leo is using sarcasm \u2014 saying the exact opposite of how he actually feels!",
      subtextChoices: [
        {
          text: "Leo is annoyed about spilling his lunch and would appreciate a hand.",
          isCorrect: true
        },
        {
          text: "Leo genuinely loves cleaning floors and spilled them on purpose.",
          isCorrect: false,
          wrongFeedback: "That takes his words literally! Notice his eye-roll and the obvious exaggeration."
        },
        {
          text: "Leo is inviting Maya to join a floor-cleaning club after school.",
          isCorrect: false,
          wrongFeedback: "He's joking through frustration, not starting a real club!"
        }
      ],
      literalSummary: '"Picking fries off the floor is my favorite hobby."',
      intendedSummary: `"Ugh, this is frustrating \u2014 I'm having a rough lunch moment!"`,
      replayIcon: "!",
      replayLeftExpr: 3,
      replayRightExpr: 3,
      realLifeTip: "Sarcasm bends the Maxim of Quality by saying the opposite of what's true. Check facial expressions and tone \u2014 and offer a kind helping hand!"
    },
    {
      id: "case_3_cookie",
      caseNumber: 3,
      title: "The Cookie Negotiation",
      rankIndex: 0,
      backdrop: "cafeteria",
      leftChar: "maya",
      rightChar: "leo",
      setupSpeaker: "right",
      setupText: "Hey Maya, are you gonna eat that extra chocolate chip cookie?",
      setupExpr: 0,
      targetSpeaker: "left",
      targetText: "You know, I sure do love trading for crunchy cheese crackers...",
      targetExpr: 1,
      listenerExpr: 0,
      floutedMaxim: "relation",
      maximHint: `Maya didn't answer "yes" or "no" \u2014 she brought up cheese crackers instead! Which maxim is about staying on topic?`,
      subtextHint: "Why would Maya mention Leo's cheese crackers right after he asked about her cookie?",
      subtextChoices: [
        {
          text: "She will give Leo the cookie if he trades her his cheese crackers.",
          isCorrect: true
        },
        {
          text: "She completely forgot what Leo asked and is daydreaming about snacks.",
          isCorrect: false,
          wrongFeedback: "Her playful smirk shows she heard him loud and clear \u2014 she's making a lunchroom deal!"
        },
        {
          text: 'She is saying "no" and never wants to share snacks.',
          isCorrect: false,
          wrongFeedback: "She's actually open to sharing \u2014 she just wants a fair trade!"
        }
      ],
      literalSummary: '"I like cheese crackers."',
      intendedSummary: `"I'll trade you my cookie for your cheese crackers!"`,
      replayIcon: "!?",
      replayLeftExpr: 3,
      replayRightExpr: 3,
      realLifeTip: `When someone answers a question with a seemingly off-topic clue, ask yourself: "How does this connect to what I just asked?" Often it's a friendly hint or negotiation!`
    },
    {
      id: "case_4_recipe",
      caseNumber: 4,
      title: "Chef Tessa's Secret Soup",
      rankIndex: 0,
      backdrop: "cafeteria",
      leftChar: "maya",
      rightChar: "chef",
      setupSpeaker: "left",
      setupText: "Chef Tessa, this tomato soup is amazing! What's the secret ingredient?",
      setupExpr: 3,
      targetSpeaker: "right",
      targetText: "First, locate a sturdy pot. Second, introduce tomatoes to warmth. Third... a certain chef keeps one mystery herb under lock and key!",
      targetExpr: 1,
      listenerExpr: 2,
      floutedMaxim: "manner",
      maximHint: "Chef Tessa spoke in a super formal, roundabout, playful riddle instead of answering directly! Which maxim is about being clear and direct?",
      subtextHint: "Why did Chef Tessa stretch out the steps and avoid naming the herb?",
      subtextChoices: [
        {
          text: "She's playfully teasing Maya because she wants to keep the secret ingredient a mystery.",
          isCorrect: true
        },
        {
          text: "She literally locked a spice jar in a bank vault and lost the key.",
          isCorrect: false,
          wrongFeedback: '"Under lock and key" is a playful figure of speech, not a literal safe!'
        },
        {
          text: "She forgot how to make tomato soup.",
          isCorrect: false,
          wrongFeedback: "She knows the recipe by heart \u2014 her wink shows she's teasing!"
        }
      ],
      literalSummary: '"Locate a pot, warm tomatoes, and lock up one herb."',
      intendedSummary: '"Haha, nice try! My secret spice stays a playful mystery!"',
      replayIcon: "!",
      replayLeftExpr: 3,
      replayRightExpr: 3,
      realLifeTip: "People often bend the Maxim of Manner with playful wording or riddles to tease, build suspense, or keep a fun surprise!"
    },
    // RANK 2: HALLWAY DIPLOMAT (Cases 5–7)
    {
      id: "case_5_slides",
      caseNumber: 5,
      title: "The Science Slides",
      rankIndex: 1,
      backdrop: "hallway",
      leftChar: "sam",
      rightChar: "leo",
      setupSpeaker: "left",
      setupText: "Hey Leo! Did you finish your five slides for our volcano presentation?",
      setupExpr: 0,
      targetSpeaker: "right",
      targetText: "I made the title slide!",
      targetExpr: 2,
      listenerExpr: 2,
      floutedMaxim: "quantity",
      maximHint: "Sam asked about FIVE slides, and Leo only mentioned ONE! Which maxim is about giving the full amount of information?",
      subtextHint: "By only reporting the title slide, what is Leo indirectly admitting?",
      subtextChoices: [
        {
          text: "He hasn't finished the other four slides yet and is behind schedule.",
          isCorrect: true
        },
        {
          text: "He finished all five slides and forgot to mention the other four.",
          isCorrect: false,
          wrongFeedback: `If all five were done, he'd happily say "Yep, all done!" Leaving out the other four is the clue.`
        },
        {
          text: "The teacher changed the assignment to only one slide.",
          isCorrect: false,
          wrongFeedback: "Nothing changed about the project \u2014 Leo is nervously admitting he just got started."
        }
      ],
      literalSummary: '"I completed slide number one."',
      intendedSummary: '"Oops, I only started \u2014 I still have four slides left to do!"',
      replayIcon: "?",
      replayLeftExpr: 0,
      replayRightExpr: 3,
      realLifeTip: 'In group projects, partial answers like "I started the intro" usually signal someone needs help or a quick plan. Follow up kindly: "Want to tackle slides 2\u20135 together?"'
    },
    {
      id: "case_6_surprise",
      caseNumber: 6,
      title: "The Hallway Surprise",
      rankIndex: 1,
      backdrop: "hallway",
      leftChar: "maya",
      rightChar: "leo",
      setupSpeaker: "right",
      setupText: "So for Sam's surprise birthday party tomorrow, should I bring the giant\u2014",
      setupExpr: 3,
      targetSpeaker: "left",
      targetText: "WHOA, cool locker posters! Also, hey Sam, great seeing you right behind Leo!",
      targetExpr: 2,
      listenerExpr: 2,
      floutedMaxim: "relation",
      maximHint: "Maya suddenly interrupted with an off-topic comment about locker posters! Which maxim did she bend on purpose?",
      subtextHint: "Why would Maya abruptly switch topics and mention Sam standing right there?",
      subtextChoices: [
        {
          text: "She is warning Leo to stop talking immediately so Sam doesn't hear about the surprise party!",
          isCorrect: true
        },
        {
          text: "She suddenly became fascinated by hallway posters and stopped caring about the party.",
          isCorrect: false,
          wrongFeedback: "Look at her panicked expression! Changing the subject was an emergency rescue."
        },
        {
          text: "She wants Leo to hang a birthday poster on Sam's locker.",
          isCorrect: false,
          wrongFeedback: "That would spoil the surprise! She's trying to steer the conversation away fast."
        }
      ],
      literalSummary: '"Nice locker posters! Hi Sam!"',
      intendedSummary: '"SHHH! Stop talking \u2014 Sam is right behind you!"',
      replayIcon: "!",
      replayLeftExpr: 3,
      replayRightExpr: 2,
      realLifeTip: `A sudden topic change in a busy hallway or room is often a social "heads-up" that someone nearby shouldn't overhear. Pause and check your surroundings!`
    },
    {
      id: "case_7_locker",
      caseNumber: 7,
      title: "The Jammed Locker",
      rankIndex: 1,
      backdrop: "hallway",
      leftChar: "sam",
      rightChar: "maya",
      setupSpeaker: "left",
      setupText: "Can you hold my 18 heavy textbooks for a second while I unjam my locker?",
      setupExpr: 1,
      targetSpeaker: "right",
      targetText: "Sure! Let me just casually balance this feather-light skyscraper on one pinky!",
      targetExpr: 1,
      listenerExpr: 3,
      floutedMaxim: "quality",
      maximHint: 'Are 18 textbooks really "feather-light" or balanced on one pinky? Which maxim involves saying something obviously untrue?',
      subtextHint: "Maya is exaggerating playfully (hyperbole) \u2014 what does she actually mean?",
      subtextChoices: [
        {
          text: "She's teasing that the stack is super heavy, so Sam should hurry or split the pile.",
          isCorrect: true
        },
        {
          text: "She thinks textbooks are made of feathers and wants to do a magic trick.",
          isCorrect: false,
          wrongFeedback: 'Calling a huge pile "feather-light" is classic playful exaggeration!'
        },
        {
          text: "She is angry at Sam and refuses to help.",
          isCorrect: false,
          wrongFeedback: `Her teasing smirk and "Sure!" show she's happy to help \u2014 just joking about the weight.`
        }
      ],
      literalSummary: '"These 18 books are as light as feathers on my pinky."',
      intendedSummary: `"Whoa, these are heavy! I'll help, just please be quick!"`,
      replayIcon: "!?",
      replayLeftExpr: 3,
      replayRightExpr: 3,
      realLifeTip: "Playful exaggeration (hyperbole) bends Quality to add humor without being mean. When a friend jokes about a heavy favor, thank them and pitch in fast!"
    },
    // RANK 3: SUBTEXT SLEUTH (Cases 8–10, Library Study Nook)
    {
      id: "case_8_library",
      caseNumber: 8,
      title: "The Humming Study Buddy",
      rankIndex: 2,
      backdrop: "library",
      leftChar: "sam",
      rightChar: "leo",
      setupSpeaker: "right",
      setupText: "Hmm-hmm-hmmm! \u266A Oh, hey Sam, how is your math review going?",
      setupExpr: 3,
      targetSpeaker: "left",
      targetText: "It's super easy to hear every single note in this quiet library!",
      targetExpr: 1,
      listenerExpr: 2,
      floutedMaxim: "relation",
      maximHint: "Leo asked about math, and Sam commented on how loud sounds carry in the library instead! Which maxim is about staying on topic?",
      subtextHint: "Why is Sam mentioning how clearly every note can be heard in a quiet library?",
      subtextChoices: [
        {
          text: "Sam is politely hinting for Leo to stop humming so Sam can concentrate.",
          isCorrect: true
        },
        {
          text: "Sam is complimenting Leo's humming and wants him to sing louder.",
          isCorrect: false,
          wrongFeedback: `Notice Sam's awkward smile and the word "quiet library" \u2014 it's a gentle nudge to quiet down.`
        },
        {
          text: "Sam is studying music notes instead of math.",
          isCorrect: false,
          wrongFeedback: "Sam is still working on math \u2014 Leo's humming is just making it hard to focus!"
        }
      ],
      literalSummary: '"Sound travels clearly in this quiet room."',
      intendedSummary: `"Could you please stop humming? I'm trying to focus on math."`,
      replayIcon: "?",
      replayLeftExpr: 3,
      replayRightExpr: 3,
      realLifeTip: 'People often use indirect hints to stay polite instead of snapping "Be quiet!" Recognizing gentle cues helps everyone share study and family spaces smoothly.'
    },
    {
      id: "case_9_essay",
      caseNumber: 9,
      title: "The Book Report Draft",
      rankIndex: 2,
      backdrop: "library",
      leftChar: "maya",
      rightChar: "leo",
      setupSpeaker: "right",
      setupText: "Be honest \u2014 is my book report ready to turn in right now?",
      setupExpr: 0,
      targetSpeaker: "left",
      targetText: "Your ideas are awesome, though a reader might take a scenic detour trying to connect paragraph two to your ending.",
      targetExpr: 1,
      listenerExpr: 2,
      floutedMaxim: "manner",
      maximHint: `Instead of bluntly saying "It's disorganized," Maya used a gentle metaphor ("scenic detour")! Which maxim is about direct, plain wording?`,
      subtextHint: "What is Maya kindly suggesting Leo fix before turning in his report?",
      subtextChoices: [
        {
          text: "The middle and ending feel jumpy, so Leo should reorganize his transitions first.",
          isCorrect: true
        },
        {
          text: "Leo should add a chapter about a road trip.",
          isCorrect: false,
          wrongFeedback: '"Scenic detour" is a gentle metaphor for a confusing jump in the writing, not a real trip!'
        },
        {
          text: "The essay is 100% finished and needs zero edits.",
          isCorrect: false,
          wrongFeedback: "She praised his ideas first, then softened a helpful revision suggestion."
        }
      ],
      literalSummary: '"A reader might take a scenic detour between paragraphs."',
      intendedSummary: '"Great ideas! Just smooth out the flow between paragraph 2 and the ending before turning it in."',
      replayIcon: "!?",
      replayLeftExpr: 3,
      replayRightExpr: 3,
      realLifeTip: "Softening constructive feedback with kind phrasing (bending Manner gently) helps classmates and family members hear suggestions without feeling criticized."
    },
    {
      id: "case_10_finale",
      caseNumber: 10,
      title: "The Quiz Bowl Finale",
      rankIndex: 2,
      backdrop: "library",
      leftChar: "leo",
      rightChar: "chef",
      setupSpeaker: "left",
      setupText: "Oh no! Five minutes before the Quiz Bowl and I dropped all 60 study flashcards!",
      setupExpr: 2,
      targetSpeaker: "right",
      targetText: "Well, look on the bright side \u2014 now they're professionally shuffled!",
      targetExpr: 1,
      listenerExpr: 3,
      floutedMaxim: "quality",
      maximHint: `Dropping cards on the floor isn't really "professional shuffling"! Which maxim uses playful untruth or irony to lighten the mood?`,
      subtextHint: "Why did Chef Tessa make a warm joke right as Leo panicked?",
      subtextChoices: [
        {
          text: "She's using gentle humor to calm Leo's nerves and reassure him everything will be fine.",
          isCorrect: true
        },
        {
          text: "She thinks Leo should scatter his cards on purpose before every test.",
          isCorrect: false,
          wrongFeedback: "She's not giving real shuffling advice \u2014 she's helping Leo laugh instead of panic!"
        },
        {
          text: "She is teasing Leo to make him more nervous.",
          isCorrect: false,
          wrongFeedback: "Her warm wink and upbeat tone are meant to cheer him up and take the pressure off!"
        }
      ],
      literalSummary: '"Your dropped cards are now professionally shuffled."',
      intendedSummary: `"Take a deep breath \u2014 it's no big deal! Let's scoop them up; you've got this!"`,
      replayIcon: "!",
      replayLeftExpr: 3,
      replayRightExpr: 3,
      realLifeTip: "Pragmatics isn't just spotting sarcasm \u2014 it's also feeling warmth! Friendly irony can turn a stressful moment into a shared laugh."
    }
  ];
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    tutorialDone: false,
    score: 0,
    bestScore: 0,
    streak: 0,
    bestStreak: 0,
    currentCaseIndex: 0,
    solvedCaseIds: [],
    seenMaxims: []
  };
  function getRankForSolvedCount(solvedCount) {
    let rank = RANKS[0];
    for (const r of RANKS) {
      if (solvedCount >= r.minSolved) {
        rank = r;
      }
    }
    return rank;
  }

  // src/scenes/StageScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var StageScene = class extends import_phaser.default.Scene {
    bgSprites = {};
    currentBackdrop = "cafeteria";
    leftSprite;
    rightSprite;
    deskGraphic;
    leftCharId = "maya";
    rightCharId = "leo";
    activeSide = "both";
    elapsed = 0;
    leftBaseY = 0;
    rightBaseY = 0;
    leftBaseScale = 1;
    rightBaseScale = 1;
    floatingIcons = [];
    onReadyCallback;
    resizeBound;
    constructor() {
      super("StageScene");
    }
    setReadyCallback(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("bg_cafeteria", "assets/backgrounds/cafeteria.png");
      this.load.image("bg_hallway", "assets/backgrounds/hallway.png");
      this.load.image("bg_library", "assets/backgrounds/library.png");
      this.load.spritesheet("char_maya", "assets/sprites/char_maya_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("char_leo", "assets/sprites/char_leo_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("char_sam", "assets/sprites/char_sam_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("char_chef", "assets/sprites/char_chef_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.elapsed = 0;
      this.floatingIcons = [];
      this.createComicIconTextures();
      const backdrops = ["cafeteria", "hallway", "library"];
      for (const id of backdrops) {
        const img = this.add.image(0, 0, `bg_${id}`).setOrigin(0.5, 0.5).setDepth(0);
        img.setAlpha(id === this.currentBackdrop ? 1 : 0);
        this.bgSprites[id] = img;
      }
      this.leftSprite = this.add.image(0, 0, "char_maya", 0).setOrigin(0.5, 1).setDepth(5);
      this.rightSprite = this.add.image(0, 0, "char_leo", 0).setOrigin(0.5, 1).setDepth(5);
      this.deskGraphic = this.add.graphics().setDepth(8);
      this.applyCast({
        backdrop: "cafeteria",
        leftChar: "maya",
        rightChar: "leo",
        leftExpr: 0,
        rightExpr: 0,
        activeSide: "both"
      });
      this.layoutStage(this.scale.width, this.scale.height);
      this.resizeBound = (gameSize) => {
        this.layoutStage(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeBound);
      this.events.once("shutdown", () => {
        if (this.resizeBound) {
          this.scale.off("resize", this.resizeBound);
        }
        this.floatingIcons = [];
      });
      this.onReadyCallback?.();
    }
    createComicIconTextures() {
      const specs = [
        { key: "comic_bang", label: "!", bg: "#ff595e", fg: "#ffffff" },
        { key: "comic_q", label: "?", bg: "#3a86ff", fg: "#ffffff" },
        { key: "comic_both", label: "!?", bg: "#ffca3a", fg: "#1e2436" },
        { key: "comic_star", label: "\u2605", bg: "#2ec4b6", fg: "#ffffff" }
      ];
      for (const spec of specs) {
        if (this.textures.exists(spec.key)) continue;
        const canvasTex = this.textures.createCanvas(spec.key, 96, 96);
        if (!canvasTex) continue;
        const ctx = canvasTex.getContext();
        ctx.clearRect(0, 0, 96, 96);
        ctx.save();
        ctx.translate(48, 48);
        ctx.beginPath();
        const spikes = 12;
        for (let i = 0; i < spikes * 2; i++) {
          const r = i % 2 === 0 ? 42 : 30;
          const angle = i * Math.PI / spikes - Math.PI / 2;
          const x = Math.cos(angle) * r;
          const y = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = spec.bg;
        ctx.fill();
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = "#1e2436";
        ctx.stroke();
        ctx.fillStyle = spec.fg;
        ctx.font = "bold 42px Bangers, Impact, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(spec.label, 0, 3);
        ctx.restore();
        canvasTex.refresh();
      }
    }
    applyCast(cfg) {
      if (!this.leftSprite || !this.rightSprite) return;
      for (const item of this.floatingIcons) {
        item.sprite.destroy();
      }
      this.floatingIcons = [];
      if (cfg.backdrop !== this.currentBackdrop) {
        const prev = this.bgSprites[this.currentBackdrop];
        const next = this.bgSprites[cfg.backdrop];
        this.currentBackdrop = cfg.backdrop;
        if (next) {
          this.tweens.add({ targets: next, alpha: 1, duration: 350, ease: "Sine.easeOut" });
        }
        if (prev && prev !== next) {
          this.tweens.add({ targets: prev, alpha: 0, duration: 350, ease: "Sine.easeOut" });
        }
      }
      this.leftCharId = cfg.leftChar;
      this.rightCharId = cfg.rightChar;
      this.activeSide = cfg.activeSide ?? "both";
      const leftMeta = CHARACTER_META[cfg.leftChar];
      const rightMeta = CHARACTER_META[cfg.rightChar];
      this.leftSprite.setTexture(leftMeta.textureKey, cfg.leftExpr);
      this.leftSprite.setFlipX(leftMeta.nativeFacing === "left");
      this.rightSprite.setTexture(rightMeta.textureKey, cfg.rightExpr);
      this.rightSprite.setFlipX(rightMeta.nativeFacing === "right");
      if (this.activeSide === "left" || this.activeSide === "both") {
        this.popSprite(this.leftSprite, this.leftBaseScale);
      }
      if (this.activeSide === "right" || this.activeSide === "both") {
        this.popSprite(this.rightSprite, this.rightBaseScale);
      }
      this.updateSpeakerFocusVisuals();
    }
    setExpressions(leftExpr, rightExpr, activeSide) {
      if (!this.leftSprite || !this.rightSprite) return;
      this.leftSprite.setFrame(leftExpr);
      this.rightSprite.setFrame(rightExpr);
      if (activeSide) {
        this.activeSide = activeSide;
      }
      this.popSprite(this.leftSprite, this.leftBaseScale);
      this.popSprite(this.rightSprite, this.rightBaseScale);
      this.updateSpeakerFocusVisuals();
    }
    updateSpeakerFocusVisuals() {
      const leftFocus = this.activeSide === "left" || this.activeSide === "both";
      const rightFocus = this.activeSide === "right" || this.activeSide === "both";
      this.leftSprite.setAlpha(leftFocus ? 1 : 0.88);
      this.rightSprite.setAlpha(rightFocus ? 1 : 0.88);
    }
    popSprite(sprite, baseScale) {
      this.tweens.killTweensOf(sprite);
      sprite.setScale(baseScale * 0.94, baseScale * 1.05);
      this.tweens.add({
        targets: sprite,
        scaleX: baseScale,
        scaleY: baseScale,
        duration: 210,
        ease: "Back.easeOut"
      });
    }
    spawnComicBurst(icon, side) {
      const key = icon === "!" ? "comic_bang" : icon === "?" ? "comic_q" : icon === "!?" ? "comic_both" : "comic_star";
      const targets = [];
      if (side === "left" || side === "both") targets.push(this.leftSprite);
      if (side === "right" || side === "both") targets.push(this.rightSprite);
      for (const sp of targets) {
        if (!sp) continue;
        const baseX = sp.x;
        const baseY = sp.y - sp.displayHeight * 0.72;
        const count = icon === "star" ? 4 : 2;
        for (let i = 0; i < count; i++) {
          const offsetX = (i - (count - 1) / 2) * 52 + (Math.random() - 0.5) * 18;
          const img = this.add.image(baseX + offsetX, baseY - i * 10, key).setDepth(12).setScale(0.2);
          this.tweens.add({
            targets: img,
            scale: 0.75 + Math.random() * 0.25,
            duration: 220,
            ease: "Back.easeOut"
          });
          this.floatingIcons.push({
            sprite: img,
            vx: (Math.random() - 0.5) * 28,
            vy: -36 - Math.random() * 24,
            life: 0,
            maxLife: 1.35 + Math.random() * 0.35,
            spin: (Math.random() - 0.5) * 0.8
          });
        }
      }
    }
    layoutStage(width, height) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (const img of Object.values(this.bgSprites)) {
        if (!img) continue;
        const scale = Math.max(width / img.width, height / img.height) * 1.03;
        img.setPosition(cx, cy).setScale(scale);
      }
      const isPortrait = height > width;
      const isCompactLandscape = height < 460 && !isPortrait;
      const deskTopY = isPortrait ? height * 0.62 : isCompactLandscape ? height * 0.64 : height * 0.69;
      const charHeight = isPortrait ? Math.min(width * 0.56, height * 0.31) : isCompactLandscape ? height * 0.48 : Math.min(height * 0.48, width * 0.34);
      const baseScale = charHeight / 512;
      this.leftBaseScale = baseScale;
      this.rightBaseScale = baseScale;
      this.leftBaseY = deskTopY + charHeight * 0.08;
      this.rightBaseY = deskTopY + charHeight * 0.08;
      const spread = isPortrait ? width * 0.26 : Math.min(width * 0.27, 310);
      if (this.leftSprite && this.rightSprite) {
        this.leftSprite.setPosition(cx - spread, this.leftBaseY).setScale(baseScale);
        this.rightSprite.setPosition(cx + spread, this.rightBaseY).setScale(baseScale);
      }
      if (this.deskGraphic) {
        this.deskGraphic.clear();
        this.deskGraphic.fillStyle(6042396, 0.96);
        this.deskGraphic.fillRect(0, deskTopY, width, height - deskTopY);
        this.deskGraphic.fillStyle(8145451, 1);
        this.deskGraphic.fillRect(0, deskTopY, width, 16);
        this.deskGraphic.lineStyle(4, 1975350, 1);
        this.deskGraphic.lineBetween(0, deskTopY, width, deskTopY);
      }
    }
    stepSimulation(dtSec) {
      this.elapsed += dtSec;
      if (this.leftSprite && this.rightSprite) {
        const leftBob = Math.sin(this.elapsed * 2.4) * 3.5;
        const rightBob = Math.sin(this.elapsed * 2.4 + 1.4) * 3.5;
        this.leftSprite.y = this.leftBaseY + leftBob;
        this.rightSprite.y = this.rightBaseY + rightBob;
      }
      for (let i = this.floatingIcons.length - 1; i >= 0; i--) {
        const item = this.floatingIcons[i];
        item.life += dtSec;
        item.sprite.x += item.vx * dtSec;
        item.sprite.y += item.vy * dtSec;
        item.sprite.rotation += item.spin * dtSec;
        const t = item.life / item.maxLife;
        if (t > 0.65) {
          item.sprite.setAlpha(Math.max(0, 1 - (t - 0.65) / 0.35));
        }
        if (item.life >= item.maxLife) {
          item.sprite.destroy();
          this.floatingIcons.splice(i, 1);
        }
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dtSec);
    }
  };

  // src/ui/DeskUI.ts
  var DeskUI = class {
    stage;
    audio;
    save;
    callbacks;
    screen = "title";
    phase = "title";
    activeCaseIndex = 0;
    usedHintThisCase = false;
    wrongAttemptsThisCase = 0;
    pendingMaximPopup = null;
    pendingRankUpIndex = null;
    stageReady = false;
    // DOM references
    hudBar = document.getElementById("hud-bar");
    hudCaseLabel = document.getElementById("hud-case-label");
    hudRankLabel = document.getElementById("hud-rank-label");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    muteIcon = document.getElementById("mute-icon");
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    btnTitleGuide = document.getElementById("btn-title-guide");
    btnTitleMute = document.getElementById("btn-title-mute");
    playLayer = document.getElementById("play-layer");
    bubbleSetup = document.getElementById("bubble-setup");
    bubbleSetupName = document.getElementById("bubble-setup-name");
    bubbleSetupText = document.getElementById("bubble-setup-text");
    bubbleTarget = document.getElementById("bubble-target");
    bubbleTargetName = document.getElementById("bubble-target-name");
    bubbleTargetText = document.getElementById("bubble-target-text");
    deskStepBadge = document.getElementById("desk-step-badge");
    deskPrompt = document.getElementById("desk-prompt");
    deskStampedMaxim = document.getElementById("desk-stamped-maxim");
    btnHint = document.getElementById("btn-hint");
    deskHintBox = document.getElementById("desk-hint-box");
    deskFeedback = document.getElementById("desk-feedback");
    maximGrid = document.getElementById("maxim-grid");
    subtextGrid = document.getElementById("subtext-grid");
    replayPanel = document.getElementById("replay-panel");
    replayLiteral = document.getElementById("replay-literal");
    replayIntended = document.getElementById("replay-intended");
    replayTipText = document.getElementById("replay-tip-text");
    btnNextCase = document.getElementById("btn-next-case");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalEyebrow = document.getElementById("modal-eyebrow");
    modalTitle = document.getElementById("modal-title");
    modalBody = document.getElementById("modal-body");
    modalActions = document.getElementById("modal-actions");
    guideBackdrop = document.getElementById("guide-backdrop");
    guideList = document.getElementById("guide-list");
    casesBackdrop = document.getElementById("cases-backdrop");
    casesList = document.getElementById("cases-list");
    constructor(stage, audio, initialSave, callbacks) {
      this.stage = stage;
      this.audio = audio;
      this.save = initialSave;
      this.callbacks = callbacks;
      this.activeCaseIndex = Math.min(Math.max(0, initialSave.currentCaseIndex), CASES.length - 1);
      this.buildMaximGuide();
      this.bindEvents();
      this.updateMuteLabels();
      this.refreshTitleButtons();
    }
    markStageReady() {
      this.stageReady = true;
      this.btnStart.disabled = false;
      this.refreshTitleButtons();
    }
    refreshTitleButtons() {
      if (!this.stageReady) {
        this.btnStart.textContent = "Loading Stage...";
        return;
      }
      const hasProgress = this.save.tutorialDone || this.save.solvedCaseIds.length > 0;
      if (hasProgress) {
        this.btnStart.textContent = "\u25B6 Continue Investigation";
        this.btnContinue.textContent = "\u21BA Replay Tutorial";
        this.btnContinue.classList.remove("hidden");
      } else {
        this.btnStart.textContent = "\u{1F50E} Start Investigation!";
        this.btnContinue.classList.add("hidden");
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        if (!this.stageReady) return;
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        if (!this.save.tutorialDone) {
          this.startTutorial();
        } else {
          this.startCase(this.activeCaseIndex);
        }
      });
      this.btnContinue.addEventListener("click", () => {
        if (!this.stageReady) return;
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startTutorial();
      });
      this.btnTitleGuide.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.openGuide();
      });
      this.btnTitleMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabels();
      });
      document.getElementById("btn-mute").addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabels();
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        this.audio.playClick();
        this.openGuide();
      });
      document.getElementById("btn-close-guide").addEventListener("click", () => {
        this.audio.playClick();
        this.guideBackdrop.classList.add("hidden");
      });
      document.getElementById("btn-cases").addEventListener("click", () => {
        this.audio.playClick();
        this.openCasesModal();
      });
      document.getElementById("btn-close-cases").addEventListener("click", () => {
        this.audio.playClick();
        this.casesBackdrop.classList.add("hidden");
      });
      document.getElementById("btn-replay-tutorial").addEventListener("click", () => {
        this.audio.playClick();
        this.casesBackdrop.classList.add("hidden");
        this.startTutorial();
      });
      document.getElementById("btn-reset-progress").addEventListener("click", () => {
        this.audio.playClick();
        this.save = structuredClone(DEFAULT_SAVE);
        this.activeCaseIndex = 0;
        this.callbacks.onResetSave();
        this.casesBackdrop.classList.add("hidden");
        this.startTutorial();
      });
      this.btnHint.addEventListener("click", () => {
        this.audio.playPop();
        this.showHint();
      });
      this.btnNextCase.addEventListener("click", () => {
        this.audio.playClick();
        this.advanceAfterReplay();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteLabels();
          return;
        }
        if (e.key === "h" || e.key === "H") {
          if (this.guideBackdrop.classList.contains("hidden")) {
            this.openGuide();
          } else {
            this.guideBackdrop.classList.add("hidden");
          }
          return;
        }
        if (e.key === "Escape") {
          this.guideBackdrop.classList.add("hidden");
          this.casesBackdrop.classList.add("hidden");
          return;
        }
        if (!this.guideBackdrop.classList.contains("hidden") || !this.casesBackdrop.classList.contains("hidden")) {
          return;
        }
        if (!this.modalBackdrop.classList.contains("hidden")) {
          if (e.key === "Enter" || e.key === " ") {
            const primary = this.modalActions.querySelector("button.primary-btn");
            primary?.click();
          }
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          this.btnStart.click();
          return;
        }
        if (this.phase === "spot_maxim") {
          const idx = Number(e.key) - 1;
          if (idx >= 0 && idx < 4) {
            const btns = this.maximGrid.querySelectorAll("button");
            btns[idx]?.click();
          }
        } else if (this.phase === "decode_subtext" || this.phase === "tutorial_puzzle") {
          const idx = Number(e.key) - 1;
          if (idx >= 0 && idx < 3) {
            const btns = this.subtextGrid.querySelectorAll("button");
            btns[idx]?.click();
          }
        } else if (this.phase === "comic_replay" || this.phase === "tutorial_replay") {
          if (e.key === "Enter" || e.key === " ") {
            this.btnNextCase.click();
          }
        }
      });
    }
    updateMuteLabels() {
      const muted = this.audio.isMuted();
      this.muteIcon.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      this.btnTitleMute.textContent = muted ? "\u{1F507} Sound Off" : "\u{1F50A} Sound On";
    }
    updateHud() {
      const rank = getRankForSolvedCount(this.save.solvedCaseIds.length);
      this.hudRankLabel.textContent = `${rank.badge} ${rank.title}`;
      this.hudScore.textContent = `${this.save.score} pts`;
      if (this.save.streak >= 2) {
        this.hudStreak.textContent = `\u{1F525} ${this.save.streak}`;
        this.hudStreak.classList.remove("hidden");
      } else {
        this.hudStreak.classList.add("hidden");
      }
      if (this.phase === "tutorial_intro" || this.phase === "tutorial_puzzle" || this.phase === "tutorial_replay") {
        this.hudCaseLabel.textContent = "Tutorial";
      } else {
        this.hudCaseLabel.textContent = `Case ${this.activeCaseIndex + 1}/${CASES.length}`;
      }
    }
    // ===== INTERACTIVE TUTORIAL ("Can You Pass the Salt?") =====
    startTutorial() {
      this.screen = "playing";
      this.phase = "tutorial_intro";
      this.titleOverlay.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.playLayer.classList.remove("hidden");
      this.updateHud();
      this.stage.applyCast({
        backdrop: TUTORIAL_CASE.backdrop,
        leftChar: TUTORIAL_CASE.leftChar,
        rightChar: TUTORIAL_CASE.rightChar,
        leftExpr: 0,
        rightExpr: 0,
        activeSide: "both"
      });
      this.bubbleSetup.classList.add("hidden");
      this.bubbleTarget.classList.add("hidden");
      this.maximGrid.classList.add("hidden");
      this.subtextGrid.classList.add("hidden");
      this.replayPanel.classList.add("hidden");
      this.deskHintBox.classList.add("hidden");
      this.deskFeedback.classList.add("hidden");
      this.showModal(
        "WELCOME, DETECTIVE!",
        "What is Pragmatics?",
        `<p>Sometimes words mean <strong>more</strong> than their dictionary definition!</p>
       <div class="concept-box">
         <strong>Pragmatics</strong> is the everyday superpower of using <em>context</em> to figure out what someone <strong>really means</strong>.
       </div>
       <p style="margin-top:10px;">Let's try a classic lunch-table puzzle with Chef Tessa and Leo!</p>`,
        [
          {
            label: "Try the Salt Puzzle \u279C",
            primary: true,
            onClick: () => {
              this.hideModal();
              this.beginTutorialPuzzle();
            }
          }
        ]
      );
    }
    beginTutorialPuzzle() {
      this.phase = "tutorial_puzzle";
      this.audio.playPop();
      this.stage.applyCast({
        backdrop: TUTORIAL_CASE.backdrop,
        leftChar: TUTORIAL_CASE.leftChar,
        rightChar: TUTORIAL_CASE.rightChar,
        leftExpr: 2,
        rightExpr: 0,
        activeSide: "both"
      });
      this.stage.spawnComicBurst("?", "left");
      this.renderSpeechBubbles(
        CHARACTER_META[TUTORIAL_CASE.leftChar].name,
        TUTORIAL_CASE.setupText,
        CHARACTER_META[TUTORIAL_CASE.rightChar].name,
        TUTORIAL_CASE.targetText,
        "left",
        "right"
      );
      this.deskStepBadge.textContent = "TUTORIAL";
      this.deskPrompt.textContent = 'Leo obeyed the literal words ("Yes!") without moving! What did Chef Tessa REALLY mean?';
      this.deskStampedMaxim.classList.add("hidden");
      this.btnHint.classList.add("hidden");
      this.deskHintBox.classList.add("hidden");
      this.deskFeedback.classList.add("hidden");
      this.maximGrid.classList.add("hidden");
      this.replayPanel.classList.add("hidden");
      this.subtextGrid.classList.remove("hidden");
      this.subtextGrid.innerHTML = "";
      TUTORIAL_CASE.choices.forEach((choice, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "subtext-choice-btn";
        btn.innerHTML = `<span class="choice-num">${i + 1}</span><span>${choice.text}</span>`;
        btn.addEventListener("click", () => {
          if (choice.isCorrect) {
            this.audio.playAha();
            this.stage.setExpressions(3, 3, "both");
            this.stage.spawnComicBurst("!", "both");
            this.stage.spawnComicBurst("star", "both");
            this.showTutorialReplay();
          } else {
            this.audio.playWrong();
            this.stage.spawnComicBurst("?", "right");
            this.showFeedback(choice.wrongFeedback ?? "Look past the literal words!", false);
          }
        });
        this.subtextGrid.appendChild(btn);
      });
    }
    showTutorialReplay() {
      this.phase = "tutorial_replay";
      this.save.tutorialDone = true;
      this.callbacks.onSaveChanged(this.save);
      this.deskStepBadge.textContent = "AHA! DECODED";
      this.deskPrompt.textContent = "Comic Replay: Literal Words vs. Intended Meaning!";
      this.deskFeedback.classList.add("hidden");
      this.subtextGrid.classList.add("hidden");
      this.replayPanel.classList.remove("hidden");
      this.replayLiteral.textContent = TUTORIAL_CASE.literalSummary;
      this.replayIntended.textContent = TUTORIAL_CASE.intendedSummary;
      this.replayTipText.textContent = TUTORIAL_CASE.realLifeTip;
      this.btnNextCase.textContent = "Start Case 1 \u279C";
    }
    // ===== STANDARD CASE GAMEPLAY =====
    startCase(index) {
      const safeIdx = Math.min(Math.max(0, index), CASES.length - 1);
      this.activeCaseIndex = safeIdx;
      this.save.currentCaseIndex = safeIdx;
      this.usedHintThisCase = false;
      this.wrongAttemptsThisCase = 0;
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.playLayer.classList.remove("hidden");
      const c = CASES[safeIdx];
      this.phase = !this.save.seenMaxims.includes(c.floutedMaxim) ? "concept_popup" : "spot_maxim";
      this.updateHud();
      const leftExpr = c.setupSpeaker === "left" ? c.setupExpr : c.listenerExpr;
      const rightExpr = c.setupSpeaker === "right" ? c.setupExpr : c.listenerExpr;
      this.stage.applyCast({
        backdrop: c.backdrop,
        leftChar: c.leftChar,
        rightChar: c.rightChar,
        leftExpr: c.targetSpeaker === "left" ? c.targetExpr : leftExpr,
        rightExpr: c.targetSpeaker === "right" ? c.targetExpr : rightExpr,
        activeSide: c.targetSpeaker
      });
      this.renderSpeechBubbles(
        CHARACTER_META[c.setupSpeaker === "left" ? c.leftChar : c.rightChar].name,
        c.setupText,
        CHARACTER_META[c.targetSpeaker === "left" ? c.leftChar : c.rightChar].name,
        c.targetText,
        c.setupSpeaker,
        c.targetSpeaker
      );
      this.audio.playPop();
      if (!this.save.seenMaxims.includes(c.floutedMaxim)) {
        this.pendingMaximPopup = c.floutedMaxim;
        this.save.seenMaxims.push(c.floutedMaxim);
        this.callbacks.onSaveChanged(this.save);
        this.showNewMaximPopup(c.floutedMaxim, () => {
          this.pendingMaximPopup = null;
          this.beginSpotMaximStep(c);
        });
      } else {
        this.beginSpotMaximStep(c);
      }
    }
    showNewMaximPopup(maximId, onDone) {
      this.phase = "concept_popup";
      const m = MAXIMS[maximId];
      this.showModal(
        `NEW GRICE'S MAXIM UNLOCKED`,
        `Maxim of ${m.name}`,
        `<p><strong>Plain Rule:</strong> ${m.plainDefinition}</p>
       <div class="concept-box" style="border-left: 8px solid ${m.color};">
         <strong>When someone bends it:</strong> ${m.floutExplanation}
       </div>
       <p style="margin-top:10px; font-size:14px; color:#45506b;"><strong>Everyday Example:</strong> ${m.everydayExample}</p>`,
        [
          {
            label: `Got It \u2014 Spot ${m.name}! \u279C`,
            primary: true,
            onClick: () => {
              this.hideModal();
              onDone();
            }
          }
        ]
      );
    }
    beginSpotMaximStep(c) {
      this.phase = "spot_maxim";
      this.deskStepBadge.textContent = `CASE ${c.caseNumber} \u2022 STEP 1 OF 2`;
      this.deskPrompt.textContent = `Which of Grice's Maxims is ${CHARACTER_META[c.targetSpeaker === "left" ? c.leftChar : c.rightChar].name} bending?`;
      this.deskStampedMaxim.classList.add("hidden");
      this.btnHint.classList.remove("hidden");
      this.deskHintBox.classList.add("hidden");
      this.deskFeedback.classList.add("hidden");
      this.subtextGrid.classList.add("hidden");
      this.replayPanel.classList.add("hidden");
      this.maximGrid.classList.remove("hidden");
      this.maximGrid.innerHTML = "";
      MAXIM_ORDER.forEach((id, idx) => {
        const m = MAXIMS[id];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "maxim-stamp-btn";
        btn.innerHTML = `
        <div class="maxim-stamp-top">
          <span class="maxim-dot" style="background:${m.color}"></span>
          <span class="maxim-stamp-name">${m.name}</span>
          <span class="maxim-stamp-key">${idx + 1}</span>
        </div>
        <div class="maxim-stamp-desc">${m.shortRule}</div>
      `;
        btn.addEventListener("click", () => this.handleMaximChoice(c, id));
        this.maximGrid.appendChild(btn);
      });
    }
    handleMaximChoice(c, picked) {
      if (picked === c.floutedMaxim) {
        this.audio.playStamp();
        this.stage.spawnComicBurst("!", c.targetSpeaker);
        const m = MAXIMS[picked];
        this.deskStampedMaxim.textContent = `\u2713 ${m.name.toUpperCase()} FLOUT`;
        this.deskStampedMaxim.style.background = m.color;
        this.deskStampedMaxim.classList.remove("hidden");
        this.showFeedback(`Spot on! That bends the Maxim of ${m.name} (${m.shortRule}). Now decode the hidden meaning!`, true);
        this.beginDecodeSubtextStep(c);
      } else {
        this.wrongAttemptsThisCase++;
        this.save.streak = 0;
        this.updateHud();
        this.audio.playWrong();
        this.stage.spawnComicBurst("?", c.targetSpeaker);
        const pickedDef = MAXIMS[picked];
        this.showFeedback(
          `Not quite ${pickedDef.name} (${pickedDef.shortRule}). Hint: ${c.maximHint}`,
          false
        );
      }
    }
    beginDecodeSubtextStep(c) {
      this.phase = "decode_subtext";
      const speakerName = CHARACTER_META[c.targetSpeaker === "left" ? c.leftChar : c.rightChar].name;
      this.deskStepBadge.textContent = `CASE ${c.caseNumber} \u2022 STEP 2 OF 2`;
      this.deskPrompt.textContent = `What does ${speakerName} REALLY intend to say?`;
      this.deskHintBox.classList.add("hidden");
      this.maximGrid.classList.add("hidden");
      this.replayPanel.classList.add("hidden");
      this.subtextGrid.classList.remove("hidden");
      const ordered = this.orderChoicesForCase(c);
      this.subtextGrid.innerHTML = "";
      ordered.forEach((choice, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "subtext-choice-btn";
        btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span>${choice.text}</span>`;
        btn.addEventListener("click", () => {
          if (choice.isCorrect) {
            this.handleCaseSolved(c);
          } else {
            this.wrongAttemptsThisCase++;
            this.save.streak = 0;
            this.updateHud();
            this.audio.playWrong();
            this.stage.spawnComicBurst("?", c.targetSpeaker);
            this.showFeedback(choice.wrongFeedback ?? c.subtextHint, false);
          }
        });
        this.subtextGrid.appendChild(btn);
      });
    }
    orderChoicesForCase(c) {
      const arr = [...c.subtextChoices];
      const shift = c.caseNumber % arr.length;
      return arr.slice(shift).concat(arr.slice(0, shift));
    }
    handleCaseSolved(c) {
      this.phase = "comic_replay";
      const prevRank = getRankForSolvedCount(this.save.solvedCaseIds.length);
      const alreadySolved = this.save.solvedCaseIds.includes(c.id);
      if (!alreadySolved) {
        this.save.solvedCaseIds.push(c.id);
        const basePts = 100;
        const accuracyBonus = this.wrongAttemptsThisCase === 0 ? 50 : 0;
        const hintPenalty = this.usedHintThisCase ? 20 : 0;
        this.save.streak += 1;
        this.save.bestStreak = Math.max(this.save.bestStreak, this.save.streak);
        const streakBonus = Math.min(this.save.streak * 15, 75);
        this.save.score += Math.max(50, basePts + accuracyBonus + streakBonus - hintPenalty);
        this.save.bestScore = Math.max(this.save.bestScore, this.save.score);
      }
      const newRank = getRankForSolvedCount(this.save.solvedCaseIds.length);
      if (newRank.index > prevRank.index) {
        this.pendingRankUpIndex = newRank.index;
      }
      if (this.activeCaseIndex + 1 < CASES.length) {
        this.save.currentCaseIndex = Math.max(this.save.currentCaseIndex, this.activeCaseIndex + 1);
      }
      this.callbacks.onSaveChanged(this.save);
      this.updateHud();
      this.audio.playAha();
      this.stage.setExpressions(c.replayLeftExpr, c.replayRightExpr, "both");
      this.stage.spawnComicBurst(c.replayIcon, c.targetSpeaker);
      this.stage.spawnComicBurst("star", "both");
      this.deskStepBadge.textContent = "AHA! CASE SOLVED";
      this.deskPrompt.textContent = `${c.title} \u2014 Literal vs. Intended Meaning`;
      this.btnHint.classList.add("hidden");
      this.deskHintBox.classList.add("hidden");
      this.deskFeedback.classList.add("hidden");
      this.subtextGrid.classList.add("hidden");
      this.replayPanel.classList.remove("hidden");
      this.replayLiteral.textContent = c.literalSummary;
      this.replayIntended.textContent = c.intendedSummary;
      this.replayTipText.textContent = c.realLifeTip;
      this.btnNextCase.textContent = this.activeCaseIndex + 1 < CASES.length ? "Next Case \u279C" : "Finish Investigation \u{1F3C6}";
    }
    advanceAfterReplay() {
      if (this.phase === "tutorial_replay") {
        this.startCase(0);
        return;
      }
      if (this.pendingRankUpIndex !== null) {
        const rank = RANKS[this.pendingRankUpIndex];
        this.pendingRankUpIndex = null;
        this.showRankUpModal(rank.index);
        return;
      }
      if (this.activeCaseIndex + 1 < CASES.length) {
        this.startCase(this.activeCaseIndex + 1);
      } else {
        this.showCompletionModal();
      }
    }
    showRankUpModal(rankIndex) {
      this.phase = "rank_up";
      const rank = RANKS[rankIndex];
      this.audio.playRankUp();
      this.stage.spawnComicBurst("star", "both");
      const isFinal = rankIndex >= RANKS.length - 1;
      this.showModal(
        "SOCIAL RANK PROMOTION!",
        `${rank.badge} ${rank.title}`,
        `<p>${rank.description}</p>
       <div class="concept-box">
         <strong>Score:</strong> ${this.save.score} pts &nbsp;\u2022&nbsp;
         <strong>Cases Solved:</strong> ${this.save.solvedCaseIds.length}/${CASES.length}
       </div>`,
        [
          {
            label: isFinal ? "Celebrate Mastery! \u{1F3C6}" : "Unlock Next Cases \u279C",
            primary: true,
            onClick: () => {
              this.hideModal();
              if (this.activeCaseIndex + 1 < CASES.length) {
                this.startCase(this.activeCaseIndex + 1);
              } else {
                this.showCompletionModal();
              }
            }
          }
        ]
      );
    }
    showCompletionModal() {
      this.phase = "complete";
      this.screen = "gameover";
      this.audio.playRankUp();
      this.stage.spawnComicBurst("star", "both");
      this.showModal(
        "ALL 10 CASES DECODED!",
        "\u{1F3C6} Master Pragmatist!",
        `<p>You mastered <strong>Grice's 4 Maxims</strong> (Quantity, Quality, Relation, and Manner) and uncovered the hidden subtext in every cafeteria, hallway, and library dialogue!</p>
       <div class="concept-box">
         <strong>Final Score:</strong> ${this.save.score} pts<br/>
         <strong>Best Streak:</strong> ${this.save.bestStreak} in a row<br/>
         <strong>Real-World Superpower:</strong> Pause, check context, and listen for what people <em>intend</em> \u2014 not just their literal words!
       </div>`,
        [
          {
            label: "\u{1F4CB} Review Cases",
            primary: false,
            onClick: () => {
              this.hideModal();
              this.openCasesModal();
            }
          },
          {
            label: "\u21BA Play Again",
            primary: true,
            onClick: () => {
              this.hideModal();
              this.screen = "playing";
              this.startCase(0);
            }
          }
        ]
      );
    }
    // ===== UI HELPERS =====
    renderSpeechBubbles(setupName, setupText, targetName, targetText, setupSide, targetSide) {
      this.bubbleSetup.classList.remove("hidden", "bubble-left", "bubble-right");
      this.bubbleSetup.classList.add(setupSide === "left" ? "bubble-left" : "bubble-right");
      this.bubbleSetupName.textContent = setupName;
      this.bubbleSetupText.textContent = `\u201C${setupText}\u201D`;
      this.bubbleTarget.classList.remove("hidden", "bubble-left", "bubble-right");
      this.bubbleTarget.classList.add(targetSide === "left" ? "bubble-left" : "bubble-right");
      this.bubbleTargetName.textContent = targetName;
      this.bubbleTargetText.textContent = `\u201C${targetText}\u201D`;
      const stageEl = document.getElementById("speech-stage");
      if (setupSide === "left") {
        stageEl.appendChild(this.bubbleSetup);
        stageEl.appendChild(this.bubbleTarget);
      } else {
        stageEl.appendChild(this.bubbleTarget);
        stageEl.appendChild(this.bubbleSetup);
      }
    }
    showHint() {
      const c = CASES[this.activeCaseIndex];
      if (!c) return;
      this.usedHintThisCase = true;
      const hintText = this.phase === "spot_maxim" ? c.maximHint : c.subtextHint;
      this.deskHintBox.textContent = `\u{1F4A1} Detective Clue: ${hintText}`;
      this.deskHintBox.classList.remove("hidden");
    }
    showFeedback(msg, isSuccess) {
      this.deskFeedback.textContent = msg;
      this.deskFeedback.classList.toggle("success", isSuccess);
      this.deskFeedback.classList.remove("hidden");
    }
    showModal(eyebrow, title, bodyHtml, actions) {
      this.modalEyebrow.textContent = eyebrow;
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = bodyHtml;
      this.modalActions.innerHTML = "";
      for (const act of actions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `comic-btn ${act.primary ? "primary-btn" : "ghost-btn"} compact-btn`;
        btn.textContent = act.label;
        btn.addEventListener("click", () => {
          this.audio.playClick();
          act.onClick();
        });
        this.modalActions.appendChild(btn);
      }
      this.modalBackdrop.classList.remove("hidden");
    }
    hideModal() {
      this.modalBackdrop.classList.add("hidden");
    }
    buildMaximGuide() {
      this.guideList.innerHTML = "";
      for (const id of MAXIM_ORDER) {
        const m = MAXIMS[id];
        const item = document.createElement("div");
        item.className = "guide-item";
        item.style.borderTop = `6px solid ${m.color}`;
        item.innerHTML = `
        <div class="guide-item-title">
          <span class="maxim-dot" style="background:${m.color}"></span>
          <span>${m.name}</span>
        </div>
        <div class="guide-item-plain">${m.plainDefinition}</div>
        <div class="guide-item-ex"><strong>Example:</strong> ${m.everydayExample}</div>
      `;
        this.guideList.appendChild(item);
      }
    }
    openGuide() {
      this.guideBackdrop.classList.remove("hidden");
    }
    openCasesModal() {
      this.casesList.innerHTML = "";
      const maxUnlocked = Math.min(CASES.length - 1, this.save.solvedCaseIds.length);
      CASES.forEach((c, idx) => {
        const solved = this.save.solvedCaseIds.includes(c.id);
        const unlocked = idx <= maxUnlocked || solved;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `case-row-btn${solved ? " solved" : ""}${idx === this.activeCaseIndex ? " current" : ""}`;
        btn.disabled = !unlocked;
        btn.innerHTML = `
        <span><strong>#${c.caseNumber}</strong> ${c.title}</span>
        <span>${solved ? "\u2705" : unlocked ? "\u{1F50E}" : "\u{1F512}"}</span>
      `;
        btn.addEventListener("click", () => {
          this.audio.playClick();
          this.casesBackdrop.classList.add("hidden");
          this.startCase(idx);
        });
        this.casesList.appendChild(btn);
      });
      this.casesBackdrop.classList.remove("hidden");
    }
    getStateSnapshot() {
      const rank = getRankForSolvedCount(this.save.solvedCaseIds.length);
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.save.score,
        streak: this.save.streak,
        lives: 3,
        caseIndex: this.activeCaseIndex,
        rankTitle: rank.title,
        solvedCount: this.save.solvedCaseIds.length,
        totalCases: CASES.length,
        player: { x: 0, y: 0 }
      };
    }
  };

  // src/main.ts
  var SAVE_KEY = "subtext_sleuth_save_v1";
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const r = raw;
    const validMaxims = ["quantity", "quality", "relation", "manner"];
    return {
      ...structuredClone(DEFAULT_SAVE),
      tutorialDone: Boolean(r.tutorialDone),
      score: Number.isFinite(r.score) ? Number(r.score) : 0,
      bestScore: Number.isFinite(r.bestScore) ? Number(r.bestScore) : 0,
      streak: Number.isFinite(r.streak) ? Number(r.streak) : 0,
      bestStreak: Number.isFinite(r.bestStreak) ? Number(r.bestStreak) : 0,
      currentCaseIndex: Number.isFinite(r.currentCaseIndex) ? Math.max(0, Number(r.currentCaseIndex)) : 0,
      solvedCaseIds: Array.isArray(r.solvedCaseIds) ? r.solvedCaseIds.filter((s) => typeof s === "string") : [],
      seenMaxims: Array.isArray(r.seenMaxims) ? r.seenMaxims.filter((m) => validMaxims.includes(m)) : []
    };
  }
  async function bootstrap() {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200))
      ]);
    } catch {
    }
    const audio = new SleuthAudio();
    void audio.init();
    const rawSave = await loadState(SAVE_KEY, null);
    let currentSave = hydrateSave(rawSave);
    const stageScene = new StageScene();
    let deskUI = null;
    stageScene.setReadyCallback(() => {
      deskUI?.markStageReady();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#233044",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [stageScene]
    });
    deskUI = new DeskUI(stageScene, audio, currentSave, {
      onSaveChanged: (updated) => {
        currentSave = updated;
        void saveState(SAVE_KEY, updated);
      },
      onResetSave: () => {
        currentSave = structuredClone(DEFAULT_SAVE);
        void deleteState(SAVE_KEY);
      }
    });
    registerAutoSave(() => ({ [SAVE_KEY]: currentSave }), { intervalMs: 15e3 });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return deskUI ? deskUI.getStateSnapshot() : {
          screen: "title",
          phase: "title",
          score: 0,
          streak: 0,
          lives: 3,
          caseIndex: 0,
          rankTitle: "Cafeteria Listener",
          solvedCount: 0,
          totalCases: 10,
          player: { x: 0, y: 0 }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          stageScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("StageScene");
      },
      resume() {
        game.scene.resume("StageScene");
      },
      jumpToCase(index) {
        deskUI?.startCase(index);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUcwOUtYZy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvY3VycmljdWx1bS50cyIsICIuLi9zcmMvc2NlbmVzL1N0YWdlU2NlbmUudHMiLCAiLi4vc3JjL3VpL0Rlc2tVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBkZWxldGVTdGF0ZSwgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNsZXV0aEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBERUZBVUxUX1NBVkUgfSBmcm9tICcuL2RhdGEvY3VycmljdWx1bSc7XG5pbXBvcnQgeyBTdGFnZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvU3RhZ2VTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IE1heGltSWQsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBEZXNrVUkgfSBmcm9tICcuL3VpL0Rlc2tVSSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3N1YnRleHRfc2xldXRoX3NhdmVfdjEnO1xuXG5mdW5jdGlvbiBoeWRyYXRlU2F2ZShyYXc6IHVua25vd24pOiBTYXZlRGF0YSB7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG4gIGNvbnN0IHIgPSByYXcgYXMgUGFydGlhbDxTYXZlRGF0YT47XG4gIGNvbnN0IHZhbGlkTWF4aW1zOiBNYXhpbUlkW10gPSBbJ3F1YW50aXR5JywgJ3F1YWxpdHknLCAncmVsYXRpb24nLCAnbWFubmVyJ107XG4gIHJldHVybiB7XG4gICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgdHV0b3JpYWxEb25lOiBCb29sZWFuKHIudHV0b3JpYWxEb25lKSxcbiAgICBzY29yZTogTnVtYmVyLmlzRmluaXRlKHIuc2NvcmUpID8gTnVtYmVyKHIuc2NvcmUpIDogMCxcbiAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShyLmJlc3RTY29yZSkgPyBOdW1iZXIoci5iZXN0U2NvcmUpIDogMCxcbiAgICBzdHJlYWs6IE51bWJlci5pc0Zpbml0ZShyLnN0cmVhaykgPyBOdW1iZXIoci5zdHJlYWspIDogMCxcbiAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUoci5iZXN0U3RyZWFrKSA/IE51bWJlcihyLmJlc3RTdHJlYWspIDogMCxcbiAgICBjdXJyZW50Q2FzZUluZGV4OiBOdW1iZXIuaXNGaW5pdGUoci5jdXJyZW50Q2FzZUluZGV4KSA/IE1hdGgubWF4KDAsIE51bWJlcihyLmN1cnJlbnRDYXNlSW5kZXgpKSA6IDAsXG4gICAgc29sdmVkQ2FzZUlkczogQXJyYXkuaXNBcnJheShyLnNvbHZlZENhc2VJZHMpXG4gICAgICA/IHIuc29sdmVkQ2FzZUlkcy5maWx0ZXIoKHMpOiBzIGlzIHN0cmluZyA9PiB0eXBlb2YgcyA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICAgIHNlZW5NYXhpbXM6IEFycmF5LmlzQXJyYXkoci5zZWVuTWF4aW1zKVxuICAgICAgPyByLnNlZW5NYXhpbXMuZmlsdGVyKChtKTogbSBpcyBNYXhpbUlkID0+IHZhbGlkTWF4aW1zLmluY2x1ZGVzKG0gYXMgTWF4aW1JZCkpXG4gICAgICA6IFtdLFxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBmb250cyBzbyBjYW52YXMgY29taWMgYnVyc3RzIHJlbmRlciB3aXRoIEJhbmdlcnNcbiAgdHJ5IHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCAxMjAwKSksXG4gICAgXSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIGlnbm9yZVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgU2xldXRoQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5pbml0KCk7XG5cbiAgY29uc3QgcmF3U2F2ZSA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YSB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgbGV0IGN1cnJlbnRTYXZlID0gaHlkcmF0ZVNhdmUocmF3U2F2ZSk7XG5cbiAgY29uc3Qgc3RhZ2VTY2VuZSA9IG5ldyBTdGFnZVNjZW5lKCk7XG4gIGxldCBkZXNrVUk6IERlc2tVSSB8IG51bGwgPSBudWxsO1xuXG4gIHN0YWdlU2NlbmUuc2V0UmVhZHlDYWxsYmFjaygoKSA9PiB7XG4gICAgZGVza1VJPy5tYXJrU3RhZ2VSZWFkeSgpO1xuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzIzMzA0NCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc3RhZ2VTY2VuZV0sXG4gIH0pO1xuXG4gIGRlc2tVSSA9IG5ldyBEZXNrVUkoc3RhZ2VTY2VuZSwgYXVkaW8sIGN1cnJlbnRTYXZlLCB7XG4gICAgb25TYXZlQ2hhbmdlZDogKHVwZGF0ZWQpID0+IHtcbiAgICAgIGN1cnJlbnRTYXZlID0gdXBkYXRlZDtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB1cGRhdGVkKTtcbiAgICB9LFxuICAgIG9uUmVzZXRTYXZlOiAoKSA9PiB7XG4gICAgICBjdXJyZW50U2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgICAgdm9pZCBkZWxldGVTdGF0ZShTQVZFX0tFWSk7XG4gICAgfSxcbiAgfSk7XG5cbiAgLy8gQXV0by1zYXZlIG9uIHRhYiBjbG9zZSAvIHBlcmlvZGljIGNoZWNrcG9pbnRzXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogY3VycmVudFNhdmUgfSksIHsgaW50ZXJ2YWxNczogMTUwMDAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBkZXNrVUlcbiAgICAgICAgPyBkZXNrVUkuZ2V0U3RhdGVTbmFwc2hvdCgpXG4gICAgICAgIDoge1xuICAgICAgICAgICAgc2NyZWVuOiAndGl0bGUnIGFzIGNvbnN0LFxuICAgICAgICAgICAgcGhhc2U6ICd0aXRsZScgYXMgY29uc3QsXG4gICAgICAgICAgICBzY29yZTogMCxcbiAgICAgICAgICAgIHN0cmVhazogMCxcbiAgICAgICAgICAgIGxpdmVzOiAzLFxuICAgICAgICAgICAgY2FzZUluZGV4OiAwLFxuICAgICAgICAgICAgcmFua1RpdGxlOiAnQ2FmZXRlcmlhIExpc3RlbmVyJyxcbiAgICAgICAgICAgIHNvbHZlZENvdW50OiAwLFxuICAgICAgICAgICAgdG90YWxDYXNlczogMTAsXG4gICAgICAgICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgICAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzdGFnZVNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnU3RhZ2VTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ1N0YWdlU2NlbmUnKTtcbiAgICB9LFxuICAgIGp1bXBUb0Nhc2UoaW5kZXg6IG51bWJlcikge1xuICAgICAgZGVza1VJPy5zdGFydENhc2UoaW5kZXgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc2xldXRoLm1wMycsXG4gIHBvcDogJ2Fzc2V0cy9hdWRpby9zZnhfcG9wLndhdicsXG4gIGFoYTogJ2Fzc2V0cy9hdWRpby9zZnhfYWhhLndhdicsXG4gIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcC53YXYnLFxuICB3cm9uZzogJ2Fzc2V0cy9hdWRpby9zZnhfd3Jvbmcud2F2JyxcbiAgcmFua3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9yYW5rdXAud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgU2xldXRoQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43OCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc3VidGV4dF9zbGV1dGhfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBkZWNvZGUgZmFpbHVyZXMgYXJlIG5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwbGF5UG9wKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3BvcCcsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDggfSk7XG4gIH1cblxuICBwbGF5QWhhKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2FoYScsIHsgdm9sdW1lOiAwLjg4IH0pO1xuICB9XG5cbiAgcGxheVN0YW1wKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3N0YW1wJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHBsYXlXcm9uZygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd3cm9uZycsIHsgdm9sdW1lOiAwLjcgfSk7XG4gIH1cblxuICBwbGF5UmFua1VwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3Jhbmt1cCcsIHsgdm9sdW1lOiAwLjkgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENhc2VEYXRhLCBDaGFyYWN0ZXJJZCwgTWF4aW1EZWZpbml0aW9uLCBNYXhpbUlkLCBSYW5rSW5mbywgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDSEFSQUNURVJfTUVUQTogUmVjb3JkPFxuICBDaGFyYWN0ZXJJZCxcbiAgeyBuYW1lOiBzdHJpbmc7IHRleHR1cmVLZXk6IHN0cmluZzsgbmF0aXZlRmFjaW5nOiAnbGVmdCcgfCAncmlnaHQnIH1cbj4gPSB7XG4gIG1heWE6IHsgbmFtZTogJ01heWEnLCB0ZXh0dXJlS2V5OiAnY2hhcl9tYXlhJywgbmF0aXZlRmFjaW5nOiAncmlnaHQnIH0sXG4gIGxlbzogeyBuYW1lOiAnTGVvJywgdGV4dHVyZUtleTogJ2NoYXJfbGVvJywgbmF0aXZlRmFjaW5nOiAnbGVmdCcgfSxcbiAgc2FtOiB7IG5hbWU6ICdTYW0nLCB0ZXh0dXJlS2V5OiAnY2hhcl9zYW0nLCBuYXRpdmVGYWNpbmc6ICdyaWdodCcgfSxcbiAgY2hlZjogeyBuYW1lOiAnQ2hlZiBUZXNzYScsIHRleHR1cmVLZXk6ICdjaGFyX2NoZWYnLCBuYXRpdmVGYWNpbmc6ICdsZWZ0JyB9LFxufTtcblxuZXhwb3J0IGNvbnN0IE1BWElNUzogUmVjb3JkPE1heGltSWQsIE1heGltRGVmaW5pdGlvbj4gPSB7XG4gIHF1YW50aXR5OiB7XG4gICAgaWQ6ICdxdWFudGl0eScsXG4gICAgbmFtZTogJ1F1YW50aXR5JyxcbiAgICBzaG9ydFJ1bGU6ICdHaXZlIGp1c3QgZW5vdWdoIGluZm8nLFxuICAgIGNvbG9yOiAnIzNhODZmZicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0dpdmUgdGhlIHJpZ2h0IGFtb3VudCBvZiBpbmZvcm1hdGlvbiBcdTIwMTQgbm90IHdheSB0b28gbGl0dGxlLCBhbmQgbm90IHdheSB0b28gbXVjaC4nLFxuICAgIGZsb3V0RXhwbGFuYXRpb246XG4gICAgICAnV2hlbiBzb21lb25lIGdpdmVzIGEgc3VycHJpc2luZ2x5IHNob3J0IG9yIHZhZ3VlIGFuc3dlciwgdGhleSBhcmUgb2Z0ZW4gYmVpbmcgcG9saXRlLCBoaWRpbmcgYmFkIG5ld3MsIG9yIGhpbnRpbmcgYXQgd2hhdCB0aGV5IGxlZnQgb3V0IScsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0Fza2luZyBcIkhvdyB3YXMgbXkgc2luZ2luZz9cIiBhbmQgaGVhcmluZyBcIldlbGwsIHlvdSBzdXJlIHdlcmUgbG91ZCFcIiBcdTIwMTQgbGVhdmluZyBvdXQgXCJnb29kXCIgc2VuZHMgYSBnZW50bGUgaGludC4nLFxuICB9LFxuICBxdWFsaXR5OiB7XG4gICAgaWQ6ICdxdWFsaXR5JyxcbiAgICBuYW1lOiAnUXVhbGl0eScsXG4gICAgc2hvcnRSdWxlOiAnQmUgdHJ1dGhmdWwgKG5vIHNhcmNhc20pJyxcbiAgICBjb2xvcjogJyNmZjU5NWUnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdTYXkgd2hhdCB5b3UgYmVsaWV2ZSBpcyB0cnVlLCBhbmQgYXZvaWQgc2F5aW5nIHRoaW5ncyB0aGF0IGFyZSBvYnZpb3VzbHkgZmFsc2UuJyxcbiAgICBmbG91dEV4cGxhbmF0aW9uOlxuICAgICAgJ1doZW4gc29tZW9uZSBzYXlzIHRoZSBvYnZpb3VzIG9wcG9zaXRlIG9mIHJlYWxpdHkgKHNhcmNhc20gb3Igd2lsZCBleGFnZ2VyYXRpb24pLCB0aGV5IGV4cGVjdCB5b3UgdG8gc3BvdCB0aGUgam9rZSBvciBmcnVzdHJhdGlvbiEnLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdTdGVwcGluZyBpbiBhIGdpYW50IHB1ZGRsZSBhbmQgc2F5aW5nLCBcIk9oIGdyZWF0LCBteSBmYXZvcml0ZSBwYXJ0IG9mIHRoZSBkYXkhXCInLFxuICB9LFxuICByZWxhdGlvbjoge1xuICAgIGlkOiAncmVsYXRpb24nLFxuICAgIG5hbWU6ICdSZWxhdGlvbicsXG4gICAgc2hvcnRSdWxlOiAnU3RheSBvbiB0b3BpYycsXG4gICAgY29sb3I6ICcjMTlhN2E4JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnS2VlcCB5b3VyIHJlcGx5IGNvbm5lY3RlZCB0byB3aGF0IHRoZSBvdGhlciBwZXJzb24ganVzdCBhc2tlZCBvciB0YWxrZWQgYWJvdXQuJyxcbiAgICBmbG91dEV4cGxhbmF0aW9uOlxuICAgICAgJ1doZW4gc29tZW9uZSBzdWRkZW5seSBjaGFuZ2VzIHRoZSBzdWJqZWN0IG9yIHJlcGxpZXMgd2l0aCBhIHNpZGUgY29tbWVudCwgdGhleSBhcmUgbnVkZ2luZyB5b3UgdG8gbm90aWNlIGEgaGludCwgd2FybmluZywgb3IgdHJhZGUhJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnQXNraW5nIFwiSXMgdGhhdCBjb29raWUgZm9yIG1lP1wiIGFuZCBoZWFyaW5nIFwiU3VyZSB3b3VsZCBiZSBuaWNlIHRvIGhhdmUgc29tZSBwcmV0emVscy4uLlwiJyxcbiAgfSxcbiAgbWFubmVyOiB7XG4gICAgaWQ6ICdtYW5uZXInLFxuICAgIG5hbWU6ICdNYW5uZXInLFxuICAgIHNob3J0UnVsZTogJ0JlIGNsZWFyICYgZGlyZWN0JyxcbiAgICBjb2xvcjogJyM4MzM4ZWMnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdTcGVhayBjbGVhcmx5LCBpbiBvcmRlciwgYW5kIHdpdGhvdXQgdW5uZWNlc3NhcnkgcmlkZGxlcyBvciBjb25mdXNpbmcgZGV0b3Vycy4nLFxuICAgIGZsb3V0RXhwbGFuYXRpb246XG4gICAgICAnV2hlbiBzb21lb25lIHRhbGtzIGluIGEgcm91bmRhYm91dCwgZXh0cmEtZm9ybWFsLCBvciBwbGF5ZnVsIHJpZGRsZSBzdHlsZSwgdGhleSBtYXkgYmUga2VlcGluZyBhIHNlY3JldCwgdGVhc2luZywgb3Igc29mdGVuaW5nIGNyaXRpY2lzbSEnLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdBIHBhcmVudCBzYXlpbmcgXCJMZXRcXCdzIGdvIGdldCBzb21lIEktQy1FIEMtUi1FLUEtTVwiIHNvIGEgdG9kZGxlciB3b25cXCd0IGNhdGNoIG9uIHlldC4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IE1BWElNX09SREVSOiBNYXhpbUlkW10gPSBbJ3F1YW50aXR5JywgJ3F1YWxpdHknLCAncmVsYXRpb24nLCAnbWFubmVyJ107XG5cbmV4cG9ydCBjb25zdCBSQU5LUzogUmFua0luZm9bXSA9IFtcbiAge1xuICAgIGluZGV4OiAwLFxuICAgIHRpdGxlOiAnQ2FmZXRlcmlhIExpc3RlbmVyJyxcbiAgICBiYWRnZTogJ1x1RDgzRVx1REQ2QScsXG4gICAgYmFja2Ryb3A6ICdjYWZldGVyaWEnLFxuICAgIG1pblNvbHZlZDogMCxcbiAgICBkZXNjcmlwdGlvbjogJ0RlY29kZSBmcmllbmRseSBsdW5jaHJvb20gdGVhc2luZywgdHJhZGVzLCBhbmQga2l0Y2hlbiBjbHVlcyEnLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDEsXG4gICAgdGl0bGU6ICdIYWxsd2F5IERpcGxvbWF0JyxcbiAgICBiYWRnZTogJ1x1RDgzQ1x1REY5MicsXG4gICAgYmFja2Ryb3A6ICdoYWxsd2F5JyxcbiAgICBtaW5Tb2x2ZWQ6IDQsXG4gICAgZGVzY3JpcHRpb246ICdOYXZpZ2F0ZSBsb2NrZXIgZmF2b3JzLCBncm91cCBwcm9qZWN0cywgYW5kIGhhbGx3YXkgaGludHMhJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyLFxuICAgIHRpdGxlOiAnU3VidGV4dCBTbGV1dGgnLFxuICAgIGJhZGdlOiAnXHVEODNEXHVERDBFJyxcbiAgICBiYWNrZHJvcDogJ2xpYnJhcnknLFxuICAgIG1pblNvbHZlZDogNyxcbiAgICBkZXNjcmlwdGlvbjogJ01hc3RlciBwb2xpdGUgcmVxdWVzdHMsIGRpcGxvbWF0aWMgZmVlZGJhY2ssIGFuZCBldmVyeWRheSBpcm9ueSEnLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDMsXG4gICAgdGl0bGU6ICdNYXN0ZXIgUHJhZ21hdGlzdCcsXG4gICAgYmFkZ2U6ICdcdUQ4M0NcdURGQzYnLFxuICAgIGJhY2tkcm9wOiAnbGlicmFyeScsXG4gICAgbWluU29sdmVkOiAxMCxcbiAgICBkZXNjcmlwdGlvbjogJ1lvdSBjYW4gcmVhZCBiZXR3ZWVuIHRoZSBsaW5lcyBsaWtlIGEgcmVhbC1saWZlIGxpbmd1aXN0aWNzIHBybyEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX0NBU0UgPSB7XG4gIGJhY2tkcm9wOiAnY2FmZXRlcmlhJyBhcyBjb25zdCxcbiAgbGVmdENoYXI6ICdjaGVmJyBhcyBDaGFyYWN0ZXJJZCxcbiAgcmlnaHRDaGFyOiAnbGVvJyBhcyBDaGFyYWN0ZXJJZCxcbiAgc2V0dXBTcGVha2VyOiAnbGVmdCcgYXMgY29uc3QsXG4gIHNldHVwVGV4dDogJ0hleSBMZW8sIGNhbiB5b3UgcGFzcyB0aGUgc2FsdD8nLFxuICB0YXJnZXRTcGVha2VyOiAncmlnaHQnIGFzIGNvbnN0LFxuICB0YXJnZXRUZXh0OiAnWWVzISAoc2l0cyBjb21wbGV0ZWx5IHN0aWxsIHdpdGhvdXQgbW92aW5nKScsXG4gIGNob2ljZXM6IFtcbiAgICB7XG4gICAgICB0ZXh0OiAnU2hlIGlzIHBvbGl0ZWx5IGFza2luZyBMZW8gdG8gaGFuZCBoZXIgdGhlIHNhbHQgc2hha2VyLicsXG4gICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgfSxcbiAgICB7XG4gICAgICB0ZXh0OiAnU2hlIGlzIHJ1bm5pbmcgYSBzY2llbmNlIHF1aXogb24gd2hldGhlciBMZW8gaGFzIHdvcmtpbmcgYXJtcy4nLFxuICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICdUaGF0IGlzIHRoZSBsaXRlcmFsIGRpY3Rpb25hcnkgbWVhbmluZyEgSW4gZXZlcnlkYXkgbGlmZSwgXCJDYW4geW91Li4uP1wiIGF0IGEgdGFibGUgaXMgYSBwb2xpdGUgaW5kaXJlY3QgcmVxdWVzdC4nLFxuICAgIH0sXG4gIF0sXG4gIGxpdGVyYWxTdW1tYXJ5OiAnXCJBcmUgeW91IHBoeXNpY2FsbHkgYWJsZSB0byBsaWZ0IHRoZSBzYWx0P1wiIFx1MjE5MiBcIlllcyFcIicsXG4gIGludGVuZGVkU3VtbWFyeTogJ1wiUGxlYXNlIGhhbmQgbWUgdGhlIHNhbHQgc2hha2VyIVwiJyxcbiAgcmVhbExpZmVUaXA6XG4gICAgJ1BvbGl0ZSBxdWVzdGlvbnMgbGlrZSBcIkNhbiB5b3UgcGFzcyB0aGUgc2FsdD9cIiBvciBcIkNvdWxkIHlvdSBvcGVuIHRoZSB3aW5kb3c/XCIgYXJlIGluZGlyZWN0IHJlcXVlc3RzIFx1MjAxNCBwZW9wbGUgd2FudCBhY3Rpb24sIG5vdCBqdXN0IGEgXCJ5ZXNcIiEnLFxufTtcblxuZXhwb3J0IGNvbnN0IENBU0VTOiBDYXNlRGF0YVtdID0gW1xuICAvLyBSQU5LIDE6IENBRkVURVJJQSBMSVNURU5FUiAoQ2FzZXMgMVx1MjAxMzQsIGludHJvZHVjZXMgZWFjaCBtYXhpbSBvbmUgYnkgb25lKVxuICB7XG4gICAgaWQ6ICdjYXNlXzFfY2hpbGknLFxuICAgIGNhc2VOdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdUaGUgTXlzdGVyeSBDaGlsaScsXG4gICAgcmFua0luZGV4OiAwLFxuICAgIGJhY2tkcm9wOiAnY2FmZXRlcmlhJyxcbiAgICBsZWZ0Q2hhcjogJ3NhbScsXG4gICAgcmlnaHRDaGFyOiAnbWF5YScsXG4gICAgc2V0dXBTcGVha2VyOiAnbGVmdCcsXG4gICAgc2V0dXBUZXh0OiAnSSB0cmllZCBhIG5ldyBjaGlsaSByZWNpcGUgZm9yIGx1bmNoISBIb3cgZG9lcyBpdCB0YXN0ZT8nLFxuICAgIHNldHVwRXhwcjogMCxcbiAgICB0YXJnZXRTcGVha2VyOiAncmlnaHQnLFxuICAgIHRhcmdldFRleHQ6ICdXZWxsLi4uIGl0IGlzIGRlZmluaXRlbHkgdmVyeSB3YXJtIScsXG4gICAgdGFyZ2V0RXhwcjogMSxcbiAgICBsaXN0ZW5lckV4cHI6IDIsXG4gICAgZmxvdXRlZE1heGltOiAncXVhbnRpdHknLFxuICAgIG1heGltSGludDpcbiAgICAgICdOb3RpY2UgaG93IE1heWEgbGVmdCBvdXQgYW55IHdvcmRzIGFib3V0IGZsYXZvciEgV2hpY2ggbWF4aW0gaXMgYWJvdXQgZ2l2aW5nIGVub3VnaCBpbmZvcm1hdGlvbj8nLFxuICAgIHN1YnRleHRIaW50OlxuICAgICAgJ0lmIHNvbWVvbmUgb25seSBjb21wbGltZW50cyB0aGUgdGVtcGVyYXR1cmUgb2YgZm9vZCwgd2hhdCBhcmUgdGhleSBwb2xpdGVseSBhdm9pZGluZyBzYXlpbmc/JyxcbiAgICBzdWJ0ZXh0Q2hvaWNlczogW1xuICAgICAge1xuICAgICAgICB0ZXh0OiAnTWF5YSBkaWQgbm90IGxvdmUgdGhlIGZsYXZvciwgc28gc2hlIGlzIHRyeWluZyB0byBiZSBwb2xpdGUuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ01heWEgdGhpbmtzIHRoZSBjaGlsaSBpcyB0aGUgYmVzdCBtZWFsIHNoZSBoYXMgZXZlciB0YXN0ZWQuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnSWYgc2hlIGxvdmVkIGl0LCBzaGUgd291bGQgc2F5IFwiRGVsaWNpb3VzIVwiIFNheWluZyBvbmx5IFwiaXRcXCdzIHdhcm1cIiBsZWF2ZXMgb3V0IHByYWlzZSBvbiBwdXJwb3NlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnTWF5YSB3YW50cyBTYW0gdG8gcHV0IHRoZSBjaGlsaSBpbiB0aGUgbWljcm93YXZlLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ1NoZSBhbHJlYWR5IHNhaWQgaXRcXCdzIHdhcm0hIFRoaW5rIGFib3V0IHdoYXQgaW5mb3JtYXRpb24gc2hlIGNob3NlIE5PVCB0byBzaGFyZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGxpdGVyYWxTdW1tYXJ5OiAnXCJUaGUgY2hpbGkgaGFzIGEgaGlnaCB0ZW1wZXJhdHVyZS5cIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJJXFwnbSBub3QgYSBiaWcgZmFuIG9mIHRoZSB0YXN0ZSwgYnV0IEkgZG9uXFwndCB3YW50IHRvIGh1cnQgeW91ciBmZWVsaW5ncy5cIicsXG4gICAgcmVwbGF5SWNvbjogJz8nLFxuICAgIHJlcGxheUxlZnRFeHByOiAxLFxuICAgIHJlcGxheVJpZ2h0RXhwcjogMyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdXaGVuIGEgZnJpZW5kIGdpdmVzIGEgdmVyeSBzaG9ydCBvciB2YWd1ZSBjb21wbGltZW50LCB0aGV5IG1pZ2h0IGJlIHNwYXJpbmcgeW91ciBmZWVsaW5ncy4gSXRcXCdzIG9rYXkgdG8ga2luZGx5IGFzaywgXCJIb25lc3QgZmVlZGJhY2sgXHUyMDE0IHdvdWxkIHlvdSBjaGFuZ2UgYW55dGhpbmc/XCInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzJfZnJpZXMnLFxuICAgIGNhc2VOdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdUaGUgR3JlYXQgRnJ5IFNwaWxsJyxcbiAgICByYW5rSW5kZXg6IDAsXG4gICAgYmFja2Ryb3A6ICdjYWZldGVyaWEnLFxuICAgIGxlZnRDaGFyOiAnbWF5YScsXG4gICAgcmlnaHRDaGFyOiAnbGVvJyxcbiAgICBzZXR1cFNwZWFrZXI6ICdsZWZ0JyxcbiAgICBzZXR1cFRleHQ6ICdXaG9hLCB5b3VyIHRyYXkgdGlwcGVkISBZb3VyIGZyaWVzIHdlbnQgZXZlcnl3aGVyZSEnLFxuICAgIHNldHVwRXhwcjogMixcbiAgICB0YXJnZXRTcGVha2VyOiAncmlnaHQnLFxuICAgIHRhcmdldFRleHQ6ICdPaCwgYXdlc29tZSEgUGlja2luZyBmcmllcyBvZmYgdGhlIGZsb29yIGlzIG15IGFic29sdXRlIGZhdm9yaXRlIGhvYmJ5LicsXG4gICAgdGFyZ2V0RXhwcjogMSxcbiAgICBsaXN0ZW5lckV4cHI6IDAsXG4gICAgZmxvdXRlZE1heGltOiAncXVhbGl0eScsXG4gICAgbWF4aW1IaW50OlxuICAgICAgJ0lzIHBpY2tpbmcgZnJpZXMgb2ZmIHRoZSBmbG9vciBSRUFMTFkgTGVvXFwncyBmYXZvcml0ZSBob2JieT8gV2hpY2ggbWF4aW0gaXMgYWJvdXQgdGVsbGluZyB0aGUgdHJ1dGg/JyxcbiAgICBzdWJ0ZXh0SGludDpcbiAgICAgICdMZW8gaXMgdXNpbmcgc2FyY2FzbSBcdTIwMTQgc2F5aW5nIHRoZSBleGFjdCBvcHBvc2l0ZSBvZiBob3cgaGUgYWN0dWFsbHkgZmVlbHMhJyxcbiAgICBzdWJ0ZXh0Q2hvaWNlczogW1xuICAgICAge1xuICAgICAgICB0ZXh0OiAnTGVvIGlzIGFubm95ZWQgYWJvdXQgc3BpbGxpbmcgaGlzIGx1bmNoIGFuZCB3b3VsZCBhcHByZWNpYXRlIGEgaGFuZC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnTGVvIGdlbnVpbmVseSBsb3ZlcyBjbGVhbmluZyBmbG9vcnMgYW5kIHNwaWxsZWQgdGhlbSBvbiBwdXJwb3NlLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ1RoYXQgdGFrZXMgaGlzIHdvcmRzIGxpdGVyYWxseSEgTm90aWNlIGhpcyBleWUtcm9sbCBhbmQgdGhlIG9idmlvdXMgZXhhZ2dlcmF0aW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnTGVvIGlzIGludml0aW5nIE1heWEgdG8gam9pbiBhIGZsb29yLWNsZWFuaW5nIGNsdWIgYWZ0ZXIgc2Nob29sLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0hlXFwncyBqb2tpbmcgdGhyb3VnaCBmcnVzdHJhdGlvbiwgbm90IHN0YXJ0aW5nIGEgcmVhbCBjbHViIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgbGl0ZXJhbFN1bW1hcnk6ICdcIlBpY2tpbmcgZnJpZXMgb2ZmIHRoZSBmbG9vciBpcyBteSBmYXZvcml0ZSBob2JieS5cIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJVZ2gsIHRoaXMgaXMgZnJ1c3RyYXRpbmcgXHUyMDE0IElcXCdtIGhhdmluZyBhIHJvdWdoIGx1bmNoIG1vbWVudCFcIicsXG4gICAgcmVwbGF5SWNvbjogJyEnLFxuICAgIHJlcGxheUxlZnRFeHByOiAzLFxuICAgIHJlcGxheVJpZ2h0RXhwcjogMyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdTYXJjYXNtIGJlbmRzIHRoZSBNYXhpbSBvZiBRdWFsaXR5IGJ5IHNheWluZyB0aGUgb3Bwb3NpdGUgb2Ygd2hhdFxcJ3MgdHJ1ZS4gQ2hlY2sgZmFjaWFsIGV4cHJlc3Npb25zIGFuZCB0b25lIFx1MjAxNCBhbmQgb2ZmZXIgYSBraW5kIGhlbHBpbmcgaGFuZCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzNfY29va2llJyxcbiAgICBjYXNlTnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnVGhlIENvb2tpZSBOZWdvdGlhdGlvbicsXG4gICAgcmFua0luZGV4OiAwLFxuICAgIGJhY2tkcm9wOiAnY2FmZXRlcmlhJyxcbiAgICBsZWZ0Q2hhcjogJ21heWEnLFxuICAgIHJpZ2h0Q2hhcjogJ2xlbycsXG4gICAgc2V0dXBTcGVha2VyOiAncmlnaHQnLFxuICAgIHNldHVwVGV4dDogJ0hleSBNYXlhLCBhcmUgeW91IGdvbm5hIGVhdCB0aGF0IGV4dHJhIGNob2NvbGF0ZSBjaGlwIGNvb2tpZT8nLFxuICAgIHNldHVwRXhwcjogMCxcbiAgICB0YXJnZXRTcGVha2VyOiAnbGVmdCcsXG4gICAgdGFyZ2V0VGV4dDogJ1lvdSBrbm93LCBJIHN1cmUgZG8gbG92ZSB0cmFkaW5nIGZvciBjcnVuY2h5IGNoZWVzZSBjcmFja2Vycy4uLicsXG4gICAgdGFyZ2V0RXhwcjogMSxcbiAgICBsaXN0ZW5lckV4cHI6IDAsXG4gICAgZmxvdXRlZE1heGltOiAncmVsYXRpb24nLFxuICAgIG1heGltSGludDpcbiAgICAgICdNYXlhIGRpZG5cXCd0IGFuc3dlciBcInllc1wiIG9yIFwibm9cIiBcdTIwMTQgc2hlIGJyb3VnaHQgdXAgY2hlZXNlIGNyYWNrZXJzIGluc3RlYWQhIFdoaWNoIG1heGltIGlzIGFib3V0IHN0YXlpbmcgb24gdG9waWM/JyxcbiAgICBzdWJ0ZXh0SGludDpcbiAgICAgICdXaHkgd291bGQgTWF5YSBtZW50aW9uIExlb1xcJ3MgY2hlZXNlIGNyYWNrZXJzIHJpZ2h0IGFmdGVyIGhlIGFza2VkIGFib3V0IGhlciBjb29raWU/JyxcbiAgICBzdWJ0ZXh0Q2hvaWNlczogW1xuICAgICAge1xuICAgICAgICB0ZXh0OiAnU2hlIHdpbGwgZ2l2ZSBMZW8gdGhlIGNvb2tpZSBpZiBoZSB0cmFkZXMgaGVyIGhpcyBjaGVlc2UgY3JhY2tlcnMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NoZSBjb21wbGV0ZWx5IGZvcmdvdCB3aGF0IExlbyBhc2tlZCBhbmQgaXMgZGF5ZHJlYW1pbmcgYWJvdXQgc25hY2tzLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0hlciBwbGF5ZnVsIHNtaXJrIHNob3dzIHNoZSBoZWFyZCBoaW0gbG91ZCBhbmQgY2xlYXIgXHUyMDE0IHNoZVxcJ3MgbWFraW5nIGEgbHVuY2hyb29tIGRlYWwhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdTaGUgaXMgc2F5aW5nIFwibm9cIiBhbmQgbmV2ZXIgd2FudHMgdG8gc2hhcmUgc25hY2tzLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ1NoZVxcJ3MgYWN0dWFsbHkgb3BlbiB0byBzaGFyaW5nIFx1MjAxNCBzaGUganVzdCB3YW50cyBhIGZhaXIgdHJhZGUhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBsaXRlcmFsU3VtbWFyeTogJ1wiSSBsaWtlIGNoZWVzZSBjcmFja2Vycy5cIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJJXFwnbGwgdHJhZGUgeW91IG15IGNvb2tpZSBmb3IgeW91ciBjaGVlc2UgY3JhY2tlcnMhXCInLFxuICAgIHJlcGxheUljb246ICchPycsXG4gICAgcmVwbGF5TGVmdEV4cHI6IDMsXG4gICAgcmVwbGF5UmlnaHRFeHByOiAzLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1doZW4gc29tZW9uZSBhbnN3ZXJzIGEgcXVlc3Rpb24gd2l0aCBhIHNlZW1pbmdseSBvZmYtdG9waWMgY2x1ZSwgYXNrIHlvdXJzZWxmOiBcIkhvdyBkb2VzIHRoaXMgY29ubmVjdCB0byB3aGF0IEkganVzdCBhc2tlZD9cIiBPZnRlbiBpdFxcJ3MgYSBmcmllbmRseSBoaW50IG9yIG5lZ290aWF0aW9uIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfNF9yZWNpcGUnLFxuICAgIGNhc2VOdW1iZXI6IDQsXG4gICAgdGl0bGU6ICdDaGVmIFRlc3NhXFwncyBTZWNyZXQgU291cCcsXG4gICAgcmFua0luZGV4OiAwLFxuICAgIGJhY2tkcm9wOiAnY2FmZXRlcmlhJyxcbiAgICBsZWZ0Q2hhcjogJ21heWEnLFxuICAgIHJpZ2h0Q2hhcjogJ2NoZWYnLFxuICAgIHNldHVwU3BlYWtlcjogJ2xlZnQnLFxuICAgIHNldHVwVGV4dDogJ0NoZWYgVGVzc2EsIHRoaXMgdG9tYXRvIHNvdXAgaXMgYW1hemluZyEgV2hhdFxcJ3MgdGhlIHNlY3JldCBpbmdyZWRpZW50PycsXG4gICAgc2V0dXBFeHByOiAzLFxuICAgIHRhcmdldFNwZWFrZXI6ICdyaWdodCcsXG4gICAgdGFyZ2V0VGV4dDpcbiAgICAgICdGaXJzdCwgbG9jYXRlIGEgc3R1cmR5IHBvdC4gU2Vjb25kLCBpbnRyb2R1Y2UgdG9tYXRvZXMgdG8gd2FybXRoLiBUaGlyZC4uLiBhIGNlcnRhaW4gY2hlZiBrZWVwcyBvbmUgbXlzdGVyeSBoZXJiIHVuZGVyIGxvY2sgYW5kIGtleSEnLFxuICAgIHRhcmdldEV4cHI6IDEsXG4gICAgbGlzdGVuZXJFeHByOiAyLFxuICAgIGZsb3V0ZWRNYXhpbTogJ21hbm5lcicsXG4gICAgbWF4aW1IaW50OlxuICAgICAgJ0NoZWYgVGVzc2Egc3Bva2UgaW4gYSBzdXBlciBmb3JtYWwsIHJvdW5kYWJvdXQsIHBsYXlmdWwgcmlkZGxlIGluc3RlYWQgb2YgYW5zd2VyaW5nIGRpcmVjdGx5ISBXaGljaCBtYXhpbSBpcyBhYm91dCBiZWluZyBjbGVhciBhbmQgZGlyZWN0PycsXG4gICAgc3VidGV4dEhpbnQ6XG4gICAgICAnV2h5IGRpZCBDaGVmIFRlc3NhIHN0cmV0Y2ggb3V0IHRoZSBzdGVwcyBhbmQgYXZvaWQgbmFtaW5nIHRoZSBoZXJiPycsXG4gICAgc3VidGV4dENob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NoZVxcJ3MgcGxheWZ1bGx5IHRlYXNpbmcgTWF5YSBiZWNhdXNlIHNoZSB3YW50cyB0byBrZWVwIHRoZSBzZWNyZXQgaW5ncmVkaWVudCBhIG15c3RlcnkuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NoZSBsaXRlcmFsbHkgbG9ja2VkIGEgc3BpY2UgamFyIGluIGEgYmFuayB2YXVsdCBhbmQgbG9zdCB0aGUga2V5LicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ1wiVW5kZXIgbG9jayBhbmQga2V5XCIgaXMgYSBwbGF5ZnVsIGZpZ3VyZSBvZiBzcGVlY2gsIG5vdCBhIGxpdGVyYWwgc2FmZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NoZSBmb3Jnb3QgaG93IHRvIG1ha2UgdG9tYXRvIHNvdXAuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnU2hlIGtub3dzIHRoZSByZWNpcGUgYnkgaGVhcnQgXHUyMDE0IGhlciB3aW5rIHNob3dzIHNoZVxcJ3MgdGVhc2luZyEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGxpdGVyYWxTdW1tYXJ5OiAnXCJMb2NhdGUgYSBwb3QsIHdhcm0gdG9tYXRvZXMsIGFuZCBsb2NrIHVwIG9uZSBoZXJiLlwiJyxcbiAgICBpbnRlbmRlZFN1bW1hcnk6ICdcIkhhaGEsIG5pY2UgdHJ5ISBNeSBzZWNyZXQgc3BpY2Ugc3RheXMgYSBwbGF5ZnVsIG15c3RlcnkhXCInLFxuICAgIHJlcGxheUljb246ICchJyxcbiAgICByZXBsYXlMZWZ0RXhwcjogMyxcbiAgICByZXBsYXlSaWdodEV4cHI6IDMsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnUGVvcGxlIG9mdGVuIGJlbmQgdGhlIE1heGltIG9mIE1hbm5lciB3aXRoIHBsYXlmdWwgd29yZGluZyBvciByaWRkbGVzIHRvIHRlYXNlLCBidWlsZCBzdXNwZW5zZSwgb3Iga2VlcCBhIGZ1biBzdXJwcmlzZSEnLFxuICB9LFxuXG4gIC8vIFJBTksgMjogSEFMTFdBWSBESVBMT01BVCAoQ2FzZXMgNVx1MjAxMzcpXG4gIHtcbiAgICBpZDogJ2Nhc2VfNV9zbGlkZXMnLFxuICAgIGNhc2VOdW1iZXI6IDUsXG4gICAgdGl0bGU6ICdUaGUgU2NpZW5jZSBTbGlkZXMnLFxuICAgIHJhbmtJbmRleDogMSxcbiAgICBiYWNrZHJvcDogJ2hhbGx3YXknLFxuICAgIGxlZnRDaGFyOiAnc2FtJyxcbiAgICByaWdodENoYXI6ICdsZW8nLFxuICAgIHNldHVwU3BlYWtlcjogJ2xlZnQnLFxuICAgIHNldHVwVGV4dDogJ0hleSBMZW8hIERpZCB5b3UgZmluaXNoIHlvdXIgZml2ZSBzbGlkZXMgZm9yIG91ciB2b2xjYW5vIHByZXNlbnRhdGlvbj8nLFxuICAgIHNldHVwRXhwcjogMCxcbiAgICB0YXJnZXRTcGVha2VyOiAncmlnaHQnLFxuICAgIHRhcmdldFRleHQ6ICdJIG1hZGUgdGhlIHRpdGxlIHNsaWRlIScsXG4gICAgdGFyZ2V0RXhwcjogMixcbiAgICBsaXN0ZW5lckV4cHI6IDIsXG4gICAgZmxvdXRlZE1heGltOiAncXVhbnRpdHknLFxuICAgIG1heGltSGludDpcbiAgICAgICdTYW0gYXNrZWQgYWJvdXQgRklWRSBzbGlkZXMsIGFuZCBMZW8gb25seSBtZW50aW9uZWQgT05FISBXaGljaCBtYXhpbSBpcyBhYm91dCBnaXZpbmcgdGhlIGZ1bGwgYW1vdW50IG9mIGluZm9ybWF0aW9uPycsXG4gICAgc3VidGV4dEhpbnQ6XG4gICAgICAnQnkgb25seSByZXBvcnRpbmcgdGhlIHRpdGxlIHNsaWRlLCB3aGF0IGlzIExlbyBpbmRpcmVjdGx5IGFkbWl0dGluZz8nLFxuICAgIHN1YnRleHRDaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdIZSBoYXNuXFwndCBmaW5pc2hlZCB0aGUgb3RoZXIgZm91ciBzbGlkZXMgeWV0IGFuZCBpcyBiZWhpbmQgc2NoZWR1bGUuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ0hlIGZpbmlzaGVkIGFsbCBmaXZlIHNsaWRlcyBhbmQgZm9yZ290IHRvIG1lbnRpb24gdGhlIG90aGVyIGZvdXIuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnSWYgYWxsIGZpdmUgd2VyZSBkb25lLCBoZVxcJ2QgaGFwcGlseSBzYXkgXCJZZXAsIGFsbCBkb25lIVwiIExlYXZpbmcgb3V0IHRoZSBvdGhlciBmb3VyIGlzIHRoZSBjbHVlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnVGhlIHRlYWNoZXIgY2hhbmdlZCB0aGUgYXNzaWdubWVudCB0byBvbmx5IG9uZSBzbGlkZS4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdOb3RoaW5nIGNoYW5nZWQgYWJvdXQgdGhlIHByb2plY3QgXHUyMDE0IExlbyBpcyBuZXJ2b3VzbHkgYWRtaXR0aW5nIGhlIGp1c3QgZ290IHN0YXJ0ZWQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBsaXRlcmFsU3VtbWFyeTogJ1wiSSBjb21wbGV0ZWQgc2xpZGUgbnVtYmVyIG9uZS5cIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJPb3BzLCBJIG9ubHkgc3RhcnRlZCBcdTIwMTQgSSBzdGlsbCBoYXZlIGZvdXIgc2xpZGVzIGxlZnQgdG8gZG8hXCInLFxuICAgIHJlcGxheUljb246ICc/JyxcbiAgICByZXBsYXlMZWZ0RXhwcjogMCxcbiAgICByZXBsYXlSaWdodEV4cHI6IDMsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnSW4gZ3JvdXAgcHJvamVjdHMsIHBhcnRpYWwgYW5zd2VycyBsaWtlIFwiSSBzdGFydGVkIHRoZSBpbnRyb1wiIHVzdWFsbHkgc2lnbmFsIHNvbWVvbmUgbmVlZHMgaGVscCBvciBhIHF1aWNrIHBsYW4uIEZvbGxvdyB1cCBraW5kbHk6IFwiV2FudCB0byB0YWNrbGUgc2xpZGVzIDJcdTIwMTM1IHRvZ2V0aGVyP1wiJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV82X3N1cnByaXNlJyxcbiAgICBjYXNlTnVtYmVyOiA2LFxuICAgIHRpdGxlOiAnVGhlIEhhbGx3YXkgU3VycHJpc2UnLFxuICAgIHJhbmtJbmRleDogMSxcbiAgICBiYWNrZHJvcDogJ2hhbGx3YXknLFxuICAgIGxlZnRDaGFyOiAnbWF5YScsXG4gICAgcmlnaHRDaGFyOiAnbGVvJyxcbiAgICBzZXR1cFNwZWFrZXI6ICdyaWdodCcsXG4gICAgc2V0dXBUZXh0OiAnU28gZm9yIFNhbVxcJ3Mgc3VycHJpc2UgYmlydGhkYXkgcGFydHkgdG9tb3Jyb3csIHNob3VsZCBJIGJyaW5nIHRoZSBnaWFudFx1MjAxNCcsXG4gICAgc2V0dXBFeHByOiAzLFxuICAgIHRhcmdldFNwZWFrZXI6ICdsZWZ0JyxcbiAgICB0YXJnZXRUZXh0OiAnV0hPQSwgY29vbCBsb2NrZXIgcG9zdGVycyEgQWxzbywgaGV5IFNhbSwgZ3JlYXQgc2VlaW5nIHlvdSByaWdodCBiZWhpbmQgTGVvIScsXG4gICAgdGFyZ2V0RXhwcjogMixcbiAgICBsaXN0ZW5lckV4cHI6IDIsXG4gICAgZmxvdXRlZE1heGltOiAncmVsYXRpb24nLFxuICAgIG1heGltSGludDpcbiAgICAgICdNYXlhIHN1ZGRlbmx5IGludGVycnVwdGVkIHdpdGggYW4gb2ZmLXRvcGljIGNvbW1lbnQgYWJvdXQgbG9ja2VyIHBvc3RlcnMhIFdoaWNoIG1heGltIGRpZCBzaGUgYmVuZCBvbiBwdXJwb3NlPycsXG4gICAgc3VidGV4dEhpbnQ6XG4gICAgICAnV2h5IHdvdWxkIE1heWEgYWJydXB0bHkgc3dpdGNoIHRvcGljcyBhbmQgbWVudGlvbiBTYW0gc3RhbmRpbmcgcmlnaHQgdGhlcmU/JyxcbiAgICBzdWJ0ZXh0Q2hvaWNlczogW1xuICAgICAge1xuICAgICAgICB0ZXh0OiAnU2hlIGlzIHdhcm5pbmcgTGVvIHRvIHN0b3AgdGFsa2luZyBpbW1lZGlhdGVseSBzbyBTYW0gZG9lc25cXCd0IGhlYXIgYWJvdXQgdGhlIHN1cnByaXNlIHBhcnR5IScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdTaGUgc3VkZGVubHkgYmVjYW1lIGZhc2NpbmF0ZWQgYnkgaGFsbHdheSBwb3N0ZXJzIGFuZCBzdG9wcGVkIGNhcmluZyBhYm91dCB0aGUgcGFydHkuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnTG9vayBhdCBoZXIgcGFuaWNrZWQgZXhwcmVzc2lvbiEgQ2hhbmdpbmcgdGhlIHN1YmplY3Qgd2FzIGFuIGVtZXJnZW5jeSByZXNjdWUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdTaGUgd2FudHMgTGVvIHRvIGhhbmcgYSBiaXJ0aGRheSBwb3N0ZXIgb24gU2FtXFwncyBsb2NrZXIuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnVGhhdCB3b3VsZCBzcG9pbCB0aGUgc3VycHJpc2UhIFNoZVxcJ3MgdHJ5aW5nIHRvIHN0ZWVyIHRoZSBjb252ZXJzYXRpb24gYXdheSBmYXN0LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgbGl0ZXJhbFN1bW1hcnk6ICdcIk5pY2UgbG9ja2VyIHBvc3RlcnMhIEhpIFNhbSFcIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJTSEhIISBTdG9wIHRhbGtpbmcgXHUyMDE0IFNhbSBpcyByaWdodCBiZWhpbmQgeW91IVwiJyxcbiAgICByZXBsYXlJY29uOiAnIScsXG4gICAgcmVwbGF5TGVmdEV4cHI6IDMsXG4gICAgcmVwbGF5UmlnaHRFeHByOiAyLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ0Egc3VkZGVuIHRvcGljIGNoYW5nZSBpbiBhIGJ1c3kgaGFsbHdheSBvciByb29tIGlzIG9mdGVuIGEgc29jaWFsIFwiaGVhZHMtdXBcIiB0aGF0IHNvbWVvbmUgbmVhcmJ5IHNob3VsZG5cXCd0IG92ZXJoZWFyLiBQYXVzZSBhbmQgY2hlY2sgeW91ciBzdXJyb3VuZGluZ3MhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV83X2xvY2tlcicsXG4gICAgY2FzZU51bWJlcjogNyxcbiAgICB0aXRsZTogJ1RoZSBKYW1tZWQgTG9ja2VyJyxcbiAgICByYW5rSW5kZXg6IDEsXG4gICAgYmFja2Ryb3A6ICdoYWxsd2F5JyxcbiAgICBsZWZ0Q2hhcjogJ3NhbScsXG4gICAgcmlnaHRDaGFyOiAnbWF5YScsXG4gICAgc2V0dXBTcGVha2VyOiAnbGVmdCcsXG4gICAgc2V0dXBUZXh0OiAnQ2FuIHlvdSBob2xkIG15IDE4IGhlYXZ5IHRleHRib29rcyBmb3IgYSBzZWNvbmQgd2hpbGUgSSB1bmphbSBteSBsb2NrZXI/JyxcbiAgICBzZXR1cEV4cHI6IDEsXG4gICAgdGFyZ2V0U3BlYWtlcjogJ3JpZ2h0JyxcbiAgICB0YXJnZXRUZXh0OiAnU3VyZSEgTGV0IG1lIGp1c3QgY2FzdWFsbHkgYmFsYW5jZSB0aGlzIGZlYXRoZXItbGlnaHQgc2t5c2NyYXBlciBvbiBvbmUgcGlua3khJyxcbiAgICB0YXJnZXRFeHByOiAxLFxuICAgIGxpc3RlbmVyRXhwcjogMyxcbiAgICBmbG91dGVkTWF4aW06ICdxdWFsaXR5JyxcbiAgICBtYXhpbUhpbnQ6XG4gICAgICAnQXJlIDE4IHRleHRib29rcyByZWFsbHkgXCJmZWF0aGVyLWxpZ2h0XCIgb3IgYmFsYW5jZWQgb24gb25lIHBpbmt5PyBXaGljaCBtYXhpbSBpbnZvbHZlcyBzYXlpbmcgc29tZXRoaW5nIG9idmlvdXNseSB1bnRydWU/JyxcbiAgICBzdWJ0ZXh0SGludDpcbiAgICAgICdNYXlhIGlzIGV4YWdnZXJhdGluZyBwbGF5ZnVsbHkgKGh5cGVyYm9sZSkgXHUyMDE0IHdoYXQgZG9lcyBzaGUgYWN0dWFsbHkgbWVhbj8nLFxuICAgIHN1YnRleHRDaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdTaGVcXCdzIHRlYXNpbmcgdGhhdCB0aGUgc3RhY2sgaXMgc3VwZXIgaGVhdnksIHNvIFNhbSBzaG91bGQgaHVycnkgb3Igc3BsaXQgdGhlIHBpbGUuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NoZSB0aGlua3MgdGV4dGJvb2tzIGFyZSBtYWRlIG9mIGZlYXRoZXJzIGFuZCB3YW50cyB0byBkbyBhIG1hZ2ljIHRyaWNrLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0NhbGxpbmcgYSBodWdlIHBpbGUgXCJmZWF0aGVyLWxpZ2h0XCIgaXMgY2xhc3NpYyBwbGF5ZnVsIGV4YWdnZXJhdGlvbiEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NoZSBpcyBhbmdyeSBhdCBTYW0gYW5kIHJlZnVzZXMgdG8gaGVscC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdIZXIgdGVhc2luZyBzbWlyayBhbmQgXCJTdXJlIVwiIHNob3cgc2hlXFwncyBoYXBweSB0byBoZWxwIFx1MjAxNCBqdXN0IGpva2luZyBhYm91dCB0aGUgd2VpZ2h0LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgbGl0ZXJhbFN1bW1hcnk6ICdcIlRoZXNlIDE4IGJvb2tzIGFyZSBhcyBsaWdodCBhcyBmZWF0aGVycyBvbiBteSBwaW5reS5cIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJXaG9hLCB0aGVzZSBhcmUgaGVhdnkhIElcXCdsbCBoZWxwLCBqdXN0IHBsZWFzZSBiZSBxdWljayFcIicsXG4gICAgcmVwbGF5SWNvbjogJyE/JyxcbiAgICByZXBsYXlMZWZ0RXhwcjogMyxcbiAgICByZXBsYXlSaWdodEV4cHI6IDMsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnUGxheWZ1bCBleGFnZ2VyYXRpb24gKGh5cGVyYm9sZSkgYmVuZHMgUXVhbGl0eSB0byBhZGQgaHVtb3Igd2l0aG91dCBiZWluZyBtZWFuLiBXaGVuIGEgZnJpZW5kIGpva2VzIGFib3V0IGEgaGVhdnkgZmF2b3IsIHRoYW5rIHRoZW0gYW5kIHBpdGNoIGluIGZhc3QhJyxcbiAgfSxcblxuICAvLyBSQU5LIDM6IFNVQlRFWFQgU0xFVVRIIChDYXNlcyA4XHUyMDEzMTAsIExpYnJhcnkgU3R1ZHkgTm9vaylcbiAge1xuICAgIGlkOiAnY2FzZV84X2xpYnJhcnknLFxuICAgIGNhc2VOdW1iZXI6IDgsXG4gICAgdGl0bGU6ICdUaGUgSHVtbWluZyBTdHVkeSBCdWRkeScsXG4gICAgcmFua0luZGV4OiAyLFxuICAgIGJhY2tkcm9wOiAnbGlicmFyeScsXG4gICAgbGVmdENoYXI6ICdzYW0nLFxuICAgIHJpZ2h0Q2hhcjogJ2xlbycsXG4gICAgc2V0dXBTcGVha2VyOiAncmlnaHQnLFxuICAgIHNldHVwVGV4dDogJ0htbS1obW0taG1tbSEgXHUyNjZBIE9oLCBoZXkgU2FtLCBob3cgaXMgeW91ciBtYXRoIHJldmlldyBnb2luZz8nLFxuICAgIHNldHVwRXhwcjogMyxcbiAgICB0YXJnZXRTcGVha2VyOiAnbGVmdCcsXG4gICAgdGFyZ2V0VGV4dDogJ0l0XFwncyBzdXBlciBlYXN5IHRvIGhlYXIgZXZlcnkgc2luZ2xlIG5vdGUgaW4gdGhpcyBxdWlldCBsaWJyYXJ5IScsXG4gICAgdGFyZ2V0RXhwcjogMSxcbiAgICBsaXN0ZW5lckV4cHI6IDIsXG4gICAgZmxvdXRlZE1heGltOiAncmVsYXRpb24nLFxuICAgIG1heGltSGludDpcbiAgICAgICdMZW8gYXNrZWQgYWJvdXQgbWF0aCwgYW5kIFNhbSBjb21tZW50ZWQgb24gaG93IGxvdWQgc291bmRzIGNhcnJ5IGluIHRoZSBsaWJyYXJ5IGluc3RlYWQhIFdoaWNoIG1heGltIGlzIGFib3V0IHN0YXlpbmcgb24gdG9waWM/JyxcbiAgICBzdWJ0ZXh0SGludDpcbiAgICAgICdXaHkgaXMgU2FtIG1lbnRpb25pbmcgaG93IGNsZWFybHkgZXZlcnkgbm90ZSBjYW4gYmUgaGVhcmQgaW4gYSBxdWlldCBsaWJyYXJ5PycsXG4gICAgc3VidGV4dENob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NhbSBpcyBwb2xpdGVseSBoaW50aW5nIGZvciBMZW8gdG8gc3RvcCBodW1taW5nIHNvIFNhbSBjYW4gY29uY2VudHJhdGUuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NhbSBpcyBjb21wbGltZW50aW5nIExlb1xcJ3MgaHVtbWluZyBhbmQgd2FudHMgaGltIHRvIHNpbmcgbG91ZGVyLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ05vdGljZSBTYW1cXCdzIGF3a3dhcmQgc21pbGUgYW5kIHRoZSB3b3JkIFwicXVpZXQgbGlicmFyeVwiIFx1MjAxNCBpdFxcJ3MgYSBnZW50bGUgbnVkZ2UgdG8gcXVpZXQgZG93bi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ1NhbSBpcyBzdHVkeWluZyBtdXNpYyBub3RlcyBpbnN0ZWFkIG9mIG1hdGguJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnU2FtIGlzIHN0aWxsIHdvcmtpbmcgb24gbWF0aCBcdTIwMTQgTGVvXFwncyBodW1taW5nIGlzIGp1c3QgbWFraW5nIGl0IGhhcmQgdG8gZm9jdXMhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBsaXRlcmFsU3VtbWFyeTogJ1wiU291bmQgdHJhdmVscyBjbGVhcmx5IGluIHRoaXMgcXVpZXQgcm9vbS5cIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJDb3VsZCB5b3UgcGxlYXNlIHN0b3AgaHVtbWluZz8gSVxcJ20gdHJ5aW5nIHRvIGZvY3VzIG9uIG1hdGguXCInLFxuICAgIHJlcGxheUljb246ICc/JyxcbiAgICByZXBsYXlMZWZ0RXhwcjogMyxcbiAgICByZXBsYXlSaWdodEV4cHI6IDMsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnUGVvcGxlIG9mdGVuIHVzZSBpbmRpcmVjdCBoaW50cyB0byBzdGF5IHBvbGl0ZSBpbnN0ZWFkIG9mIHNuYXBwaW5nIFwiQmUgcXVpZXQhXCIgUmVjb2duaXppbmcgZ2VudGxlIGN1ZXMgaGVscHMgZXZlcnlvbmUgc2hhcmUgc3R1ZHkgYW5kIGZhbWlseSBzcGFjZXMgc21vb3RobHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV85X2Vzc2F5JyxcbiAgICBjYXNlTnVtYmVyOiA5LFxuICAgIHRpdGxlOiAnVGhlIEJvb2sgUmVwb3J0IERyYWZ0JyxcbiAgICByYW5rSW5kZXg6IDIsXG4gICAgYmFja2Ryb3A6ICdsaWJyYXJ5JyxcbiAgICBsZWZ0Q2hhcjogJ21heWEnLFxuICAgIHJpZ2h0Q2hhcjogJ2xlbycsXG4gICAgc2V0dXBTcGVha2VyOiAncmlnaHQnLFxuICAgIHNldHVwVGV4dDogJ0JlIGhvbmVzdCBcdTIwMTQgaXMgbXkgYm9vayByZXBvcnQgcmVhZHkgdG8gdHVybiBpbiByaWdodCBub3c/JyxcbiAgICBzZXR1cEV4cHI6IDAsXG4gICAgdGFyZ2V0U3BlYWtlcjogJ2xlZnQnLFxuICAgIHRhcmdldFRleHQ6XG4gICAgICAnWW91ciBpZGVhcyBhcmUgYXdlc29tZSwgdGhvdWdoIGEgcmVhZGVyIG1pZ2h0IHRha2UgYSBzY2VuaWMgZGV0b3VyIHRyeWluZyB0byBjb25uZWN0IHBhcmFncmFwaCB0d28gdG8geW91ciBlbmRpbmcuJyxcbiAgICB0YXJnZXRFeHByOiAxLFxuICAgIGxpc3RlbmVyRXhwcjogMixcbiAgICBmbG91dGVkTWF4aW06ICdtYW5uZXInLFxuICAgIG1heGltSGludDpcbiAgICAgICdJbnN0ZWFkIG9mIGJsdW50bHkgc2F5aW5nIFwiSXRcXCdzIGRpc29yZ2FuaXplZCxcIiBNYXlhIHVzZWQgYSBnZW50bGUgbWV0YXBob3IgKFwic2NlbmljIGRldG91clwiKSEgV2hpY2ggbWF4aW0gaXMgYWJvdXQgZGlyZWN0LCBwbGFpbiB3b3JkaW5nPycsXG4gICAgc3VidGV4dEhpbnQ6XG4gICAgICAnV2hhdCBpcyBNYXlhIGtpbmRseSBzdWdnZXN0aW5nIExlbyBmaXggYmVmb3JlIHR1cm5pbmcgaW4gaGlzIHJlcG9ydD8nLFxuICAgIHN1YnRleHRDaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdUaGUgbWlkZGxlIGFuZCBlbmRpbmcgZmVlbCBqdW1weSwgc28gTGVvIHNob3VsZCByZW9yZ2FuaXplIGhpcyB0cmFuc2l0aW9ucyBmaXJzdC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnTGVvIHNob3VsZCBhZGQgYSBjaGFwdGVyIGFib3V0IGEgcm9hZCB0cmlwLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ1wiU2NlbmljIGRldG91clwiIGlzIGEgZ2VudGxlIG1ldGFwaG9yIGZvciBhIGNvbmZ1c2luZyBqdW1wIGluIHRoZSB3cml0aW5nLCBub3QgYSByZWFsIHRyaXAhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdUaGUgZXNzYXkgaXMgMTAwJSBmaW5pc2hlZCBhbmQgbmVlZHMgemVybyBlZGl0cy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdTaGUgcHJhaXNlZCBoaXMgaWRlYXMgZmlyc3QsIHRoZW4gc29mdGVuZWQgYSBoZWxwZnVsIHJldmlzaW9uIHN1Z2dlc3Rpb24uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBsaXRlcmFsU3VtbWFyeTogJ1wiQSByZWFkZXIgbWlnaHQgdGFrZSBhIHNjZW5pYyBkZXRvdXIgYmV0d2VlbiBwYXJhZ3JhcGhzLlwiJyxcbiAgICBpbnRlbmRlZFN1bW1hcnk6ICdcIkdyZWF0IGlkZWFzISBKdXN0IHNtb290aCBvdXQgdGhlIGZsb3cgYmV0d2VlbiBwYXJhZ3JhcGggMiBhbmQgdGhlIGVuZGluZyBiZWZvcmUgdHVybmluZyBpdCBpbi5cIicsXG4gICAgcmVwbGF5SWNvbjogJyE/JyxcbiAgICByZXBsYXlMZWZ0RXhwcjogMyxcbiAgICByZXBsYXlSaWdodEV4cHI6IDMsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnU29mdGVuaW5nIGNvbnN0cnVjdGl2ZSBmZWVkYmFjayB3aXRoIGtpbmQgcGhyYXNpbmcgKGJlbmRpbmcgTWFubmVyIGdlbnRseSkgaGVscHMgY2xhc3NtYXRlcyBhbmQgZmFtaWx5IG1lbWJlcnMgaGVhciBzdWdnZXN0aW9ucyB3aXRob3V0IGZlZWxpbmcgY3JpdGljaXplZC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzEwX2ZpbmFsZScsXG4gICAgY2FzZU51bWJlcjogMTAsXG4gICAgdGl0bGU6ICdUaGUgUXVpeiBCb3dsIEZpbmFsZScsXG4gICAgcmFua0luZGV4OiAyLFxuICAgIGJhY2tkcm9wOiAnbGlicmFyeScsXG4gICAgbGVmdENoYXI6ICdsZW8nLFxuICAgIHJpZ2h0Q2hhcjogJ2NoZWYnLFxuICAgIHNldHVwU3BlYWtlcjogJ2xlZnQnLFxuICAgIHNldHVwVGV4dDogJ09oIG5vISBGaXZlIG1pbnV0ZXMgYmVmb3JlIHRoZSBRdWl6IEJvd2wgYW5kIEkgZHJvcHBlZCBhbGwgNjAgc3R1ZHkgZmxhc2hjYXJkcyEnLFxuICAgIHNldHVwRXhwcjogMixcbiAgICB0YXJnZXRTcGVha2VyOiAncmlnaHQnLFxuICAgIHRhcmdldFRleHQ6ICdXZWxsLCBsb29rIG9uIHRoZSBicmlnaHQgc2lkZSBcdTIwMTQgbm93IHRoZXlcXCdyZSBwcm9mZXNzaW9uYWxseSBzaHVmZmxlZCEnLFxuICAgIHRhcmdldEV4cHI6IDEsXG4gICAgbGlzdGVuZXJFeHByOiAzLFxuICAgIGZsb3V0ZWRNYXhpbTogJ3F1YWxpdHknLFxuICAgIG1heGltSGludDpcbiAgICAgICdEcm9wcGluZyBjYXJkcyBvbiB0aGUgZmxvb3IgaXNuXFwndCByZWFsbHkgXCJwcm9mZXNzaW9uYWwgc2h1ZmZsaW5nXCIhIFdoaWNoIG1heGltIHVzZXMgcGxheWZ1bCB1bnRydXRoIG9yIGlyb255IHRvIGxpZ2h0ZW4gdGhlIG1vb2Q/JyxcbiAgICBzdWJ0ZXh0SGludDpcbiAgICAgICdXaHkgZGlkIENoZWYgVGVzc2EgbWFrZSBhIHdhcm0gam9rZSByaWdodCBhcyBMZW8gcGFuaWNrZWQ/JyxcbiAgICBzdWJ0ZXh0Q2hvaWNlczogW1xuICAgICAge1xuICAgICAgICB0ZXh0OiAnU2hlXFwncyB1c2luZyBnZW50bGUgaHVtb3IgdG8gY2FsbSBMZW9cXCdzIG5lcnZlcyBhbmQgcmVhc3N1cmUgaGltIGV2ZXJ5dGhpbmcgd2lsbCBiZSBmaW5lLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdTaGUgdGhpbmtzIExlbyBzaG91bGQgc2NhdHRlciBoaXMgY2FyZHMgb24gcHVycG9zZSBiZWZvcmUgZXZlcnkgdGVzdC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdTaGVcXCdzIG5vdCBnaXZpbmcgcmVhbCBzaHVmZmxpbmcgYWR2aWNlIFx1MjAxNCBzaGVcXCdzIGhlbHBpbmcgTGVvIGxhdWdoIGluc3RlYWQgb2YgcGFuaWMhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdTaGUgaXMgdGVhc2luZyBMZW8gdG8gbWFrZSBoaW0gbW9yZSBuZXJ2b3VzLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0hlciB3YXJtIHdpbmsgYW5kIHVwYmVhdCB0b25lIGFyZSBtZWFudCB0byBjaGVlciBoaW0gdXAgYW5kIHRha2UgdGhlIHByZXNzdXJlIG9mZiEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGxpdGVyYWxTdW1tYXJ5OiAnXCJZb3VyIGRyb3BwZWQgY2FyZHMgYXJlIG5vdyBwcm9mZXNzaW9uYWxseSBzaHVmZmxlZC5cIicsXG4gICAgaW50ZW5kZWRTdW1tYXJ5OiAnXCJUYWtlIGEgZGVlcCBicmVhdGggXHUyMDE0IGl0XFwncyBubyBiaWcgZGVhbCEgTGV0XFwncyBzY29vcCB0aGVtIHVwOyB5b3VcXCd2ZSBnb3QgdGhpcyFcIicsXG4gICAgcmVwbGF5SWNvbjogJyEnLFxuICAgIHJlcGxheUxlZnRFeHByOiAzLFxuICAgIHJlcGxheVJpZ2h0RXhwcjogMyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdQcmFnbWF0aWNzIGlzblxcJ3QganVzdCBzcG90dGluZyBzYXJjYXNtIFx1MjAxNCBpdFxcJ3MgYWxzbyBmZWVsaW5nIHdhcm10aCEgRnJpZW5kbHkgaXJvbnkgY2FuIHR1cm4gYSBzdHJlc3NmdWwgbW9tZW50IGludG8gYSBzaGFyZWQgbGF1Z2guJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB0dXRvcmlhbERvbmU6IGZhbHNlLFxuICBzY29yZTogMCxcbiAgYmVzdFNjb3JlOiAwLFxuICBzdHJlYWs6IDAsXG4gIGJlc3RTdHJlYWs6IDAsXG4gIGN1cnJlbnRDYXNlSW5kZXg6IDAsXG4gIHNvbHZlZENhc2VJZHM6IFtdLFxuICBzZWVuTWF4aW1zOiBbXSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRSYW5rRm9yU29sdmVkQ291bnQoc29sdmVkQ291bnQ6IG51bWJlcik6IFJhbmtJbmZvIHtcbiAgbGV0IHJhbmsgPSBSQU5LU1swXTtcbiAgZm9yIChjb25zdCByIG9mIFJBTktTKSB7XG4gICAgaWYgKHNvbHZlZENvdW50ID49IHIubWluU29sdmVkKSB7XG4gICAgICByYW5rID0gcjtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJhbms7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQ0hBUkFDVEVSX01FVEEgfSBmcm9tICcuLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHR5cGUgeyBCYWNrZHJvcElkLCBDaGFyYWN0ZXJJZCwgRXhwcmVzc2lvbkluZGV4IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFN0YWdlQ2FzdENvbmZpZyB7XG4gIGJhY2tkcm9wOiBCYWNrZHJvcElkO1xuICBsZWZ0Q2hhcjogQ2hhcmFjdGVySWQ7XG4gIHJpZ2h0Q2hhcjogQ2hhcmFjdGVySWQ7XG4gIGxlZnRFeHByOiBFeHByZXNzaW9uSW5kZXg7XG4gIHJpZ2h0RXhwcjogRXhwcmVzc2lvbkluZGV4O1xuICBhY3RpdmVTaWRlPzogJ2xlZnQnIHwgJ3JpZ2h0JyB8ICdib3RoJyB8ICdub25lJztcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nSWNvbiB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc3BpbjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgU3RhZ2VTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdTcHJpdGVzOiBQYXJ0aWFsPFJlY29yZDxCYWNrZHJvcElkLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+PiA9IHt9O1xuICBwcml2YXRlIGN1cnJlbnRCYWNrZHJvcDogQmFja2Ryb3BJZCA9ICdjYWZldGVyaWEnO1xuICBwcml2YXRlIGxlZnRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZGVza0dyYXBoaWMhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGVmdENoYXJJZDogQ2hhcmFjdGVySWQgPSAnbWF5YSc7XG4gIHByaXZhdGUgcmlnaHRDaGFySWQ6IENoYXJhY3RlcklkID0gJ2xlbyc7XG4gIHByaXZhdGUgYWN0aXZlU2lkZTogJ2xlZnQnIHwgJ3JpZ2h0JyB8ICdib3RoJyB8ICdub25lJyA9ICdib3RoJztcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBsZWZ0QmFzZVkgPSAwO1xuICBwcml2YXRlIHJpZ2h0QmFzZVkgPSAwO1xuICBwcml2YXRlIGxlZnRCYXNlU2NhbGUgPSAxO1xuICBwcml2YXRlIHJpZ2h0QmFzZVNjYWxlID0gMTtcbiAgcHJpdmF0ZSBmbG9hdGluZ0ljb25zOiBGbG9hdGluZ0ljb25bXSA9IFtdO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgcmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ1N0YWdlU2NlbmUnKTtcbiAgfVxuXG4gIHNldFJlYWR5Q2FsbGJhY2soY2I6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IGNiO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX2NhZmV0ZXJpYScsICdhc3NldHMvYmFja2dyb3VuZHMvY2FmZXRlcmlhLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfaGFsbHdheScsICdhc3NldHMvYmFja2dyb3VuZHMvaGFsbHdheS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX2xpYnJhcnknLCAnYXNzZXRzL2JhY2tncm91bmRzL2xpYnJhcnkucG5nJyk7XG5cbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2NoYXJfbWF5YScsICdhc3NldHMvc3ByaXRlcy9jaGFyX21heWFfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDUxMixcbiAgICAgIGZyYW1lSGVpZ2h0OiA1MTIsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdjaGFyX2xlbycsICdhc3NldHMvc3ByaXRlcy9jaGFyX2xlb180eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2NoYXJfc2FtJywgJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfc2FtXzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnY2hhcl9jaGVmJywgJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfY2hlZl80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuZmxvYXRpbmdJY29ucyA9IFtdO1xuICAgIHRoaXMuY3JlYXRlQ29taWNJY29uVGV4dHVyZXMoKTtcblxuICAgIGNvbnN0IGJhY2tkcm9wczogQmFja2Ryb3BJZFtdID0gWydjYWZldGVyaWEnLCAnaGFsbHdheScsICdsaWJyYXJ5J107XG4gICAgZm9yIChjb25zdCBpZCBvZiBiYWNrZHJvcHMpIHtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIGBiZ18ke2lkfWApLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgICBpbWcuc2V0QWxwaGEoaWQgPT09IHRoaXMuY3VycmVudEJhY2tkcm9wID8gMSA6IDApO1xuICAgICAgdGhpcy5iZ1Nwcml0ZXNbaWRdID0gaW1nO1xuICAgIH1cblxuICAgIC8vIENoYXJhY3RlcnMgc2l0IGJlaGluZCB0aGUgd2FybSBjb21pYyBFdmlkZW5jZSBEZXNrIHJpbVxuICAgIHRoaXMubGVmdFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjaGFyX21heWEnLCAwKS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLnJpZ2h0U3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NoYXJfbGVvJywgMCkuc2V0T3JpZ2luKDAuNSwgMSkuc2V0RGVwdGgoNSk7XG5cbiAgICB0aGlzLmRlc2tHcmFwaGljID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcblxuICAgIHRoaXMuYXBwbHlDYXN0KHtcbiAgICAgIGJhY2tkcm9wOiAnY2FmZXRlcmlhJyxcbiAgICAgIGxlZnRDaGFyOiAnbWF5YScsXG4gICAgICByaWdodENoYXI6ICdsZW8nLFxuICAgICAgbGVmdEV4cHI6IDAsXG4gICAgICByaWdodEV4cHI6IDAsXG4gICAgICBhY3RpdmVTaWRlOiAnYm90aCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dFN0YWdlKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIHRoaXMucmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U3RhZ2UoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplQm91bmQpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplQm91bmQpO1xuICAgICAgfVxuICAgICAgdGhpcy5mbG9hdGluZ0ljb25zID0gW107XG4gICAgfSk7XG5cbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjaz8uKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUNvbWljSWNvblRleHR1cmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNwZWNzOiBBcnJheTx7IGtleTogc3RyaW5nOyBsYWJlbDogc3RyaW5nOyBiZzogc3RyaW5nOyBmZzogc3RyaW5nIH0+ID0gW1xuICAgICAgeyBrZXk6ICdjb21pY19iYW5nJywgbGFiZWw6ICchJywgYmc6ICcjZmY1OTVlJywgZmc6ICcjZmZmZmZmJyB9LFxuICAgICAgeyBrZXk6ICdjb21pY19xJywgbGFiZWw6ICc/JywgYmc6ICcjM2E4NmZmJywgZmc6ICcjZmZmZmZmJyB9LFxuICAgICAgeyBrZXk6ICdjb21pY19ib3RoJywgbGFiZWw6ICchPycsIGJnOiAnI2ZmY2EzYScsIGZnOiAnIzFlMjQzNicgfSxcbiAgICAgIHsga2V5OiAnY29taWNfc3RhcicsIGxhYmVsOiAnXHUyNjA1JywgYmc6ICcjMmVjNGI2JywgZmc6ICcjZmZmZmZmJyB9LFxuICAgIF07XG5cbiAgICBmb3IgKGNvbnN0IHNwZWMgb2Ygc3BlY3MpIHtcbiAgICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cyhzcGVjLmtleSkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY2FudmFzVGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoc3BlYy5rZXksIDk2LCA5Nik7XG4gICAgICBpZiAoIWNhbnZhc1RleCkgY29udGludWU7XG4gICAgICBjb25zdCBjdHggPSBjYW52YXNUZXguZ2V0Q29udGV4dCgpO1xuICAgICAgY3R4LmNsZWFyUmVjdCgwLCAwLCA5NiwgOTYpO1xuXG4gICAgICAvLyBTcGlreSBjb21pYyBzdGFyYnVyc3QgYmFkZ2VcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKDQ4LCA0OCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzcGlrZXMgPSAxMjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3Bpa2VzICogMjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHIgPSBpICUgMiA9PT0gMCA/IDQyIDogMzA7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gKGkgKiBNYXRoLlBJKSAvIHNwaWtlcyAtIE1hdGguUEkgLyAyO1xuICAgICAgICBjb25zdCB4ID0gTWF0aC5jb3MoYW5nbGUpICogcjtcbiAgICAgICAgY29uc3QgeSA9IE1hdGguc2luKGFuZ2xlKSAqIHI7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3BlYy5iZztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gNC41O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxZTI0MzYnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gc3BlYy5mZztcbiAgICAgIGN0eC5mb250ID0gJ2JvbGQgNDJweCBCYW5nZXJzLCBJbXBhY3QsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KHNwZWMubGFiZWwsIDAsIDMpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIGNhbnZhc1RleC5yZWZyZXNoKCk7XG4gICAgfVxuICB9XG5cbiAgYXBwbHlDYXN0KGNmZzogU3RhZ2VDYXN0Q29uZmlnKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxlZnRTcHJpdGUgfHwgIXRoaXMucmlnaHRTcHJpdGUpIHJldHVybjtcblxuICAgIC8vIENsZWFyIGFueSBsZWZ0b3ZlciBjb21pYyBidXJzdCBpY29ucyBmcm9tIGEgcHJldmlvdXMgY2FzZVxuICAgIGZvciAoY29uc3QgaXRlbSBvZiB0aGlzLmZsb2F0aW5nSWNvbnMpIHtcbiAgICAgIGl0ZW0uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5mbG9hdGluZ0ljb25zID0gW107XG5cbiAgICAvLyBDcm9zcy1mYWRlIGJhY2tkcm9wXG4gICAgaWYgKGNmZy5iYWNrZHJvcCAhPT0gdGhpcy5jdXJyZW50QmFja2Ryb3ApIHtcbiAgICAgIGNvbnN0IHByZXYgPSB0aGlzLmJnU3ByaXRlc1t0aGlzLmN1cnJlbnRCYWNrZHJvcF07XG4gICAgICBjb25zdCBuZXh0ID0gdGhpcy5iZ1Nwcml0ZXNbY2ZnLmJhY2tkcm9wXTtcbiAgICAgIHRoaXMuY3VycmVudEJhY2tkcm9wID0gY2ZnLmJhY2tkcm9wO1xuICAgICAgaWYgKG5leHQpIHtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogbmV4dCwgYWxwaGE6IDEsIGR1cmF0aW9uOiAzNTAsIGVhc2U6ICdTaW5lLmVhc2VPdXQnIH0pO1xuICAgICAgfVxuICAgICAgaWYgKHByZXYgJiYgcHJldiAhPT0gbmV4dCkge1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoeyB0YXJnZXRzOiBwcmV2LCBhbHBoYTogMCwgZHVyYXRpb246IDM1MCwgZWFzZTogJ1NpbmUuZWFzZU91dCcgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5sZWZ0Q2hhcklkID0gY2ZnLmxlZnRDaGFyO1xuICAgIHRoaXMucmlnaHRDaGFySWQgPSBjZmcucmlnaHRDaGFyO1xuICAgIHRoaXMuYWN0aXZlU2lkZSA9IGNmZy5hY3RpdmVTaWRlID8/ICdib3RoJztcblxuICAgIGNvbnN0IGxlZnRNZXRhID0gQ0hBUkFDVEVSX01FVEFbY2ZnLmxlZnRDaGFyXTtcbiAgICBjb25zdCByaWdodE1ldGEgPSBDSEFSQUNURVJfTUVUQVtjZmcucmlnaHRDaGFyXTtcblxuICAgIHRoaXMubGVmdFNwcml0ZS5zZXRUZXh0dXJlKGxlZnRNZXRhLnRleHR1cmVLZXksIGNmZy5sZWZ0RXhwcik7XG4gICAgLy8gTGVmdCBjaGFyYWN0ZXIgc2hvdWxkIGZhY2UgUklHSFQgdG93YXJkIHRoZSBjZW50ZXJcbiAgICB0aGlzLmxlZnRTcHJpdGUuc2V0RmxpcFgobGVmdE1ldGEubmF0aXZlRmFjaW5nID09PSAnbGVmdCcpO1xuXG4gICAgdGhpcy5yaWdodFNwcml0ZS5zZXRUZXh0dXJlKHJpZ2h0TWV0YS50ZXh0dXJlS2V5LCBjZmcucmlnaHRFeHByKTtcbiAgICAvLyBSaWdodCBjaGFyYWN0ZXIgc2hvdWxkIGZhY2UgTEVGVCB0b3dhcmQgdGhlIGNlbnRlclxuICAgIHRoaXMucmlnaHRTcHJpdGUuc2V0RmxpcFgocmlnaHRNZXRhLm5hdGl2ZUZhY2luZyA9PT0gJ3JpZ2h0Jyk7XG5cbiAgICAvLyBTdWJ0bGUgcG9wIGJvdW5jZSBvbiBhY3RpdmUgc3BlYWtlclxuICAgIGlmICh0aGlzLmFjdGl2ZVNpZGUgPT09ICdsZWZ0JyB8fCB0aGlzLmFjdGl2ZVNpZGUgPT09ICdib3RoJykge1xuICAgICAgdGhpcy5wb3BTcHJpdGUodGhpcy5sZWZ0U3ByaXRlLCB0aGlzLmxlZnRCYXNlU2NhbGUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5hY3RpdmVTaWRlID09PSAncmlnaHQnIHx8IHRoaXMuYWN0aXZlU2lkZSA9PT0gJ2JvdGgnKSB7XG4gICAgICB0aGlzLnBvcFNwcml0ZSh0aGlzLnJpZ2h0U3ByaXRlLCB0aGlzLnJpZ2h0QmFzZVNjYWxlKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVNwZWFrZXJGb2N1c1Zpc3VhbHMoKTtcbiAgfVxuXG4gIHNldEV4cHJlc3Npb25zKGxlZnRFeHByOiBFeHByZXNzaW9uSW5kZXgsIHJpZ2h0RXhwcjogRXhwcmVzc2lvbkluZGV4LCBhY3RpdmVTaWRlPzogJ2xlZnQnIHwgJ3JpZ2h0JyB8ICdib3RoJyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sZWZ0U3ByaXRlIHx8ICF0aGlzLnJpZ2h0U3ByaXRlKSByZXR1cm47XG4gICAgdGhpcy5sZWZ0U3ByaXRlLnNldEZyYW1lKGxlZnRFeHByKTtcbiAgICB0aGlzLnJpZ2h0U3ByaXRlLnNldEZyYW1lKHJpZ2h0RXhwcik7XG4gICAgaWYgKGFjdGl2ZVNpZGUpIHtcbiAgICAgIHRoaXMuYWN0aXZlU2lkZSA9IGFjdGl2ZVNpZGU7XG4gICAgfVxuICAgIHRoaXMucG9wU3ByaXRlKHRoaXMubGVmdFNwcml0ZSwgdGhpcy5sZWZ0QmFzZVNjYWxlKTtcbiAgICB0aGlzLnBvcFNwcml0ZSh0aGlzLnJpZ2h0U3ByaXRlLCB0aGlzLnJpZ2h0QmFzZVNjYWxlKTtcbiAgICB0aGlzLnVwZGF0ZVNwZWFrZXJGb2N1c1Zpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU3BlYWtlckZvY3VzVmlzdWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBsZWZ0Rm9jdXMgPSB0aGlzLmFjdGl2ZVNpZGUgPT09ICdsZWZ0JyB8fCB0aGlzLmFjdGl2ZVNpZGUgPT09ICdib3RoJztcbiAgICBjb25zdCByaWdodEZvY3VzID0gdGhpcy5hY3RpdmVTaWRlID09PSAncmlnaHQnIHx8IHRoaXMuYWN0aXZlU2lkZSA9PT0gJ2JvdGgnO1xuICAgIHRoaXMubGVmdFNwcml0ZS5zZXRBbHBoYShsZWZ0Rm9jdXMgPyAxIDogMC44OCk7XG4gICAgdGhpcy5yaWdodFNwcml0ZS5zZXRBbHBoYShyaWdodEZvY3VzID8gMSA6IDAuODgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3BTcHJpdGUoc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UsIGJhc2VTY2FsZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHNwcml0ZSk7XG4gICAgc3ByaXRlLnNldFNjYWxlKGJhc2VTY2FsZSAqIDAuOTQsIGJhc2VTY2FsZSAqIDEuMDUpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICBzY2FsZVg6IGJhc2VTY2FsZSxcbiAgICAgIHNjYWxlWTogYmFzZVNjYWxlLFxuICAgICAgZHVyYXRpb246IDIxMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgc3Bhd25Db21pY0J1cnN0KGljb246ICchJyB8ICc/JyB8ICchPycgfCAnc3RhcicsIHNpZGU6ICdsZWZ0JyB8ICdyaWdodCcgfCAnYm90aCcpOiB2b2lkIHtcbiAgICBjb25zdCBrZXkgPVxuICAgICAgaWNvbiA9PT0gJyEnXG4gICAgICAgID8gJ2NvbWljX2JhbmcnXG4gICAgICAgIDogaWNvbiA9PT0gJz8nXG4gICAgICAgICAgPyAnY29taWNfcSdcbiAgICAgICAgICA6IGljb24gPT09ICchPydcbiAgICAgICAgICAgID8gJ2NvbWljX2JvdGgnXG4gICAgICAgICAgICA6ICdjb21pY19zdGFyJztcblxuICAgIGNvbnN0IHRhcmdldHM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gICAgaWYgKHNpZGUgPT09ICdsZWZ0JyB8fCBzaWRlID09PSAnYm90aCcpIHRhcmdldHMucHVzaCh0aGlzLmxlZnRTcHJpdGUpO1xuICAgIGlmIChzaWRlID09PSAncmlnaHQnIHx8IHNpZGUgPT09ICdib3RoJykgdGFyZ2V0cy5wdXNoKHRoaXMucmlnaHRTcHJpdGUpO1xuXG4gICAgZm9yIChjb25zdCBzcCBvZiB0YXJnZXRzKSB7XG4gICAgICBpZiAoIXNwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGJhc2VYID0gc3AueDtcbiAgICAgIGNvbnN0IGJhc2VZID0gc3AueSAtIHNwLmRpc3BsYXlIZWlnaHQgKiAwLjcyO1xuICAgICAgY29uc3QgY291bnQgPSBpY29uID09PSAnc3RhcicgPyA0IDogMjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBvZmZzZXRYID0gKGkgLSAoY291bnQgLSAxKSAvIDIpICogNTIgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxODtcbiAgICAgICAgY29uc3QgaW1nID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UoYmFzZVggKyBvZmZzZXRYLCBiYXNlWSAtIGkgKiAxMCwga2V5KVxuICAgICAgICAgIC5zZXREZXB0aCgxMilcbiAgICAgICAgICAuc2V0U2NhbGUoMC4yKTtcblxuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGltZyxcbiAgICAgICAgICBzY2FsZTogMC43NSArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICAgIGR1cmF0aW9uOiAyMjAsXG4gICAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgIH0pO1xuXG4gICAgICAgIHRoaXMuZmxvYXRpbmdJY29ucy5wdXNoKHtcbiAgICAgICAgICBzcHJpdGU6IGltZyxcbiAgICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjgsXG4gICAgICAgICAgdnk6IC0zNiAtIE1hdGgucmFuZG9tKCkgKiAyNCxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDEuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgICBzcGluOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjgsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGxheW91dFN0YWdlKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB3aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGhlaWdodCAqIDAuNTtcblxuICAgIC8vIENvdmVyLXNjYWxlIGFsbCBiYWNrZ3JvdW5kc1xuICAgIGZvciAoY29uc3QgaW1nIG9mIE9iamVjdC52YWx1ZXModGhpcy5iZ1Nwcml0ZXMpKSB7XG4gICAgICBpZiAoIWltZykgY29udGludWU7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gaW1nLndpZHRoLCBoZWlnaHQgLyBpbWcuaGVpZ2h0KSAqIDEuMDM7XG4gICAgICBpbWcuc2V0UG9zaXRpb24oY3gsIGN5KS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGhlaWdodCA+IHdpZHRoO1xuICAgIGNvbnN0IGlzQ29tcGFjdExhbmRzY2FwZSA9IGhlaWdodCA8IDQ2MCAmJiAhaXNQb3J0cmFpdDtcblxuICAgIC8vIERlc2sgcmltIGxpbmUgc2l0cyBqdXN0IGJlaGluZCB0aGUgYm90dG9tIEhUTUwgRXZpZGVuY2UgRGVza1xuICAgIGNvbnN0IGRlc2tUb3BZID0gaXNQb3J0cmFpdFxuICAgICAgPyBoZWlnaHQgKiAwLjYyXG4gICAgICA6IGlzQ29tcGFjdExhbmRzY2FwZVxuICAgICAgICA/IGhlaWdodCAqIDAuNjRcbiAgICAgICAgOiBoZWlnaHQgKiAwLjY5O1xuXG4gICAgY29uc3QgY2hhckhlaWdodCA9IGlzUG9ydHJhaXRcbiAgICAgID8gTWF0aC5taW4od2lkdGggKiAwLjU2LCBoZWlnaHQgKiAwLjMxKVxuICAgICAgOiBpc0NvbXBhY3RMYW5kc2NhcGVcbiAgICAgICAgPyBoZWlnaHQgKiAwLjQ4XG4gICAgICAgIDogTWF0aC5taW4oaGVpZ2h0ICogMC40OCwgd2lkdGggKiAwLjM0KTtcblxuICAgIGNvbnN0IGJhc2VTY2FsZSA9IGNoYXJIZWlnaHQgLyA1MTI7XG4gICAgdGhpcy5sZWZ0QmFzZVNjYWxlID0gYmFzZVNjYWxlO1xuICAgIHRoaXMucmlnaHRCYXNlU2NhbGUgPSBiYXNlU2NhbGU7XG4gICAgdGhpcy5sZWZ0QmFzZVkgPSBkZXNrVG9wWSArIGNoYXJIZWlnaHQgKiAwLjA4O1xuICAgIHRoaXMucmlnaHRCYXNlWSA9IGRlc2tUb3BZICsgY2hhckhlaWdodCAqIDAuMDg7XG5cbiAgICBjb25zdCBzcHJlYWQgPSBpc1BvcnRyYWl0ID8gd2lkdGggKiAwLjI2IDogTWF0aC5taW4od2lkdGggKiAwLjI3LCAzMTApO1xuXG4gICAgaWYgKHRoaXMubGVmdFNwcml0ZSAmJiB0aGlzLnJpZ2h0U3ByaXRlKSB7XG4gICAgICB0aGlzLmxlZnRTcHJpdGUuc2V0UG9zaXRpb24oY3ggLSBzcHJlYWQsIHRoaXMubGVmdEJhc2VZKS5zZXRTY2FsZShiYXNlU2NhbGUpO1xuICAgICAgdGhpcy5yaWdodFNwcml0ZS5zZXRQb3NpdGlvbihjeCArIHNwcmVhZCwgdGhpcy5yaWdodEJhc2VZKS5zZXRTY2FsZShiYXNlU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIERyYXcgd2FybSB3b29kZW4gQ291cnRyb29tL0V2aWRlbmNlIERlc2sgYmFja2Ryb3AgYmFyXG4gICAgaWYgKHRoaXMuZGVza0dyYXBoaWMpIHtcbiAgICAgIHRoaXMuZGVza0dyYXBoaWMuY2xlYXIoKTtcbiAgICAgIHRoaXMuZGVza0dyYXBoaWMuZmlsbFN0eWxlKDB4NWMzMzFjLCAwLjk2KTtcbiAgICAgIHRoaXMuZGVza0dyYXBoaWMuZmlsbFJlY3QoMCwgZGVza1RvcFksIHdpZHRoLCBoZWlnaHQgLSBkZXNrVG9wWSk7XG4gICAgICB0aGlzLmRlc2tHcmFwaGljLmZpbGxTdHlsZSgweDdjNGEyYiwgMSk7XG4gICAgICB0aGlzLmRlc2tHcmFwaGljLmZpbGxSZWN0KDAsIGRlc2tUb3BZLCB3aWR0aCwgMTYpO1xuICAgICAgdGhpcy5kZXNrR3JhcGhpYy5saW5lU3R5bGUoNCwgMHgxZTI0MzYsIDEpO1xuICAgICAgdGhpcy5kZXNrR3JhcGhpYy5saW5lQmV0d2VlbigwLCBkZXNrVG9wWSwgd2lkdGgsIGRlc2tUb3BZKTtcbiAgICB9XG4gIH1cblxuICBzdGVwU2ltdWxhdGlvbihkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0U2VjO1xuXG4gICAgLy8gR2VudGxlIGxpdmVseSBpZGxlIGJyZWF0aGluZyBib2Igb24gYm90aCBzcGVha2Vyc1xuICAgIGlmICh0aGlzLmxlZnRTcHJpdGUgJiYgdGhpcy5yaWdodFNwcml0ZSkge1xuICAgICAgY29uc3QgbGVmdEJvYiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuNCkgKiAzLjU7XG4gICAgICBjb25zdCByaWdodEJvYiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuNCArIDEuNCkgKiAzLjU7XG4gICAgICB0aGlzLmxlZnRTcHJpdGUueSA9IHRoaXMubGVmdEJhc2VZICsgbGVmdEJvYjtcbiAgICAgIHRoaXMucmlnaHRTcHJpdGUueSA9IHRoaXMucmlnaHRCYXNlWSArIHJpZ2h0Qm9iO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyBjb21pYyBidXJzdCBpY29uc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nSWNvbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSB0aGlzLmZsb2F0aW5nSWNvbnNbaV07XG4gICAgICBpdGVtLmxpZmUgKz0gZHRTZWM7XG4gICAgICBpdGVtLnNwcml0ZS54ICs9IGl0ZW0udnggKiBkdFNlYztcbiAgICAgIGl0ZW0uc3ByaXRlLnkgKz0gaXRlbS52eSAqIGR0U2VjO1xuICAgICAgaXRlbS5zcHJpdGUucm90YXRpb24gKz0gaXRlbS5zcGluICogZHRTZWM7XG4gICAgICBjb25zdCB0ID0gaXRlbS5saWZlIC8gaXRlbS5tYXhMaWZlO1xuICAgICAgaWYgKHQgPiAwLjY1KSB7XG4gICAgICAgIGl0ZW0uc3ByaXRlLnNldEFscGhhKE1hdGgubWF4KDAsIDEgLSAodCAtIDAuNjUpIC8gMC4zNSkpO1xuICAgICAgfVxuICAgICAgaWYgKGl0ZW0ubGlmZSA+PSBpdGVtLm1heExpZmUpIHtcbiAgICAgICAgaXRlbS5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmZsb2F0aW5nSWNvbnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHRTZWMpO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQ0FTRVMsXG4gIENIQVJBQ1RFUl9NRVRBLFxuICBERUZBVUxUX1NBVkUsXG4gIGdldFJhbmtGb3JTb2x2ZWRDb3VudCxcbiAgTUFYSU1fT1JERVIsXG4gIE1BWElNUyxcbiAgUkFOS1MsXG4gIFRVVE9SSUFMX0NBU0UsXG59IGZyb20gJy4uL2RhdGEvY3VycmljdWx1bSc7XG5pbXBvcnQgdHlwZSB7IFNsZXV0aEF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBTdGFnZVNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL1N0YWdlU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBDYXNlRGF0YSwgR2FtZVBoYXNlLCBHYW1lU2NyZWVuLCBNYXhpbUlkLCBTYXZlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBEZXNrQ2FsbGJhY2tzIHtcbiAgb25TYXZlQ2hhbmdlZDogKHNhdmU6IFNhdmVEYXRhKSA9PiB2b2lkO1xuICBvblJlc2V0U2F2ZTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tVSSB7XG4gIHByaXZhdGUgc3RhZ2U6IFN0YWdlU2NlbmU7XG4gIHByaXZhdGUgYXVkaW86IFNsZXV0aEF1ZGlvO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhO1xuICBwcml2YXRlIGNhbGxiYWNrczogRGVza0NhbGxiYWNrcztcblxuICBwdWJsaWMgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHVibGljIHBoYXNlOiBHYW1lUGhhc2UgPSAndGl0bGUnO1xuICBwcml2YXRlIGFjdGl2ZUNhc2VJbmRleCA9IDA7XG4gIHByaXZhdGUgdXNlZEhpbnRUaGlzQ2FzZSA9IGZhbHNlO1xuICBwcml2YXRlIHdyb25nQXR0ZW1wdHNUaGlzQ2FzZSA9IDA7XG4gIHByaXZhdGUgcGVuZGluZ01heGltUG9wdXA6IE1heGltSWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwZW5kaW5nUmFua1VwSW5kZXg6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN0YWdlUmVhZHkgPSBmYWxzZTtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGh1ZEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykhO1xuICBwcml2YXRlIGh1ZENhc2VMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2FzZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSBodWRSYW5rTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJhbmstbGFiZWwnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICBwcml2YXRlIG11dGVJY29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtaWNvbicpITtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNvbnRpbnVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb250aW51ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRpdGxlR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRpdGxlLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVGl0bGVNdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwbGF5TGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGxheS1sYXllcicpITtcbiAgcHJpdmF0ZSBidWJibGVTZXR1cCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidWJibGUtc2V0dXAnKSE7XG4gIHByaXZhdGUgYnViYmxlU2V0dXBOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1YmJsZS1zZXR1cC1uYW1lJykhO1xuICBwcml2YXRlIGJ1YmJsZVNldHVwVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidWJibGUtc2V0dXAtdGV4dCcpITtcbiAgcHJpdmF0ZSBidWJibGVUYXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnViYmxlLXRhcmdldCcpITtcbiAgcHJpdmF0ZSBidWJibGVUYXJnZXROYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1YmJsZS10YXJnZXQtbmFtZScpITtcbiAgcHJpdmF0ZSBidWJibGVUYXJnZXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1YmJsZS10YXJnZXQtdGV4dCcpITtcblxuICBwcml2YXRlIGRlc2tTdGVwQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzay1zdGVwLWJhZGdlJykhO1xuICBwcml2YXRlIGRlc2tQcm9tcHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzay1wcm9tcHQnKSE7XG4gIHByaXZhdGUgZGVza1N0YW1wZWRNYXhpbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLXN0YW1wZWQtbWF4aW0nKSE7XG4gIHByaXZhdGUgYnRuSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGRlc2tIaW50Qm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2staGludC1ib3gnKSE7XG4gIHByaXZhdGUgZGVza0ZlZWRiYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2stZmVlZGJhY2snKSE7XG4gIHByaXZhdGUgbWF4aW1HcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21heGltLWdyaWQnKSE7XG4gIHByaXZhdGUgc3VidGV4dEdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VidGV4dC1ncmlkJykhO1xuICBwcml2YXRlIHJlcGxheVBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcGxheS1wYW5lbCcpITtcbiAgcHJpdmF0ZSByZXBsYXlMaXRlcmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcGxheS1saXRlcmFsJykhO1xuICBwcml2YXRlIHJlcGxheUludGVuZGVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcGxheS1pbnRlbmRlZCcpITtcbiAgcHJpdmF0ZSByZXBsYXlUaXBUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcGxheS10aXAtdGV4dCcpITtcbiAgcHJpdmF0ZSBidG5OZXh0Q2FzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1jYXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIG1vZGFsRXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1leWVicm93JykhO1xuICBwcml2YXRlIG1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgbW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSE7XG4gIHByaXZhdGUgbW9kYWxBY3Rpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWFjdGlvbnMnKSE7XG5cbiAgcHJpdmF0ZSBndWlkZUJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIGd1aWRlTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdndWlkZS1saXN0JykhO1xuICBwcml2YXRlIGNhc2VzQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZXMtYmFja2Ryb3AnKSE7XG4gIHByaXZhdGUgY2FzZXNMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2VzLWxpc3QnKSE7XG5cbiAgY29uc3RydWN0b3Ioc3RhZ2U6IFN0YWdlU2NlbmUsIGF1ZGlvOiBTbGV1dGhBdWRpbywgaW5pdGlhbFNhdmU6IFNhdmVEYXRhLCBjYWxsYmFja3M6IERlc2tDYWxsYmFja3MpIHtcbiAgICB0aGlzLnN0YWdlID0gc3RhZ2U7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuc2F2ZSA9IGluaXRpYWxTYXZlO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYWN0aXZlQ2FzZUluZGV4ID0gTWF0aC5taW4oTWF0aC5tYXgoMCwgaW5pdGlhbFNhdmUuY3VycmVudENhc2VJbmRleCksIENBU0VTLmxlbmd0aCAtIDEpO1xuXG4gICAgdGhpcy5idWlsZE1heGltR3VpZGUoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbHMoKTtcbiAgICB0aGlzLnJlZnJlc2hUaXRsZUJ1dHRvbnMoKTtcbiAgfVxuXG4gIG1hcmtTdGFnZVJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VSZWFkeSA9IHRydWU7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMucmVmcmVzaFRpdGxlQnV0dG9ucygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoVGl0bGVCdXR0b25zKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGFnZVJlYWR5KSB7XG4gICAgICB0aGlzLmJ0blN0YXJ0LnRleHRDb250ZW50ID0gJ0xvYWRpbmcgU3RhZ2UuLi4nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBoYXNQcm9ncmVzcyA9IHRoaXMuc2F2ZS50dXRvcmlhbERvbmUgfHwgdGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RoID4gMDtcbiAgICBpZiAoaGFzUHJvZ3Jlc3MpIHtcbiAgICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnXHUyNUI2IENvbnRpbnVlIEludmVzdGlnYXRpb24nO1xuICAgICAgdGhpcy5idG5Db250aW51ZS50ZXh0Q29udGVudCA9ICdcdTIxQkEgUmVwbGF5IFR1dG9yaWFsJztcbiAgICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnXHVEODNEXHVERDBFIFN0YXJ0IEludmVzdGlnYXRpb24hJztcbiAgICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc3RhZ2VSZWFkeSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGlmICghdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSkge1xuICAgICAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhcnRDYXNlKHRoaXMuYWN0aXZlQ2FzZUluZGV4KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29udGludWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc3RhZ2VSZWFkeSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5UaXRsZUd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3Blbkd1aWRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRpdGxlTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWxzKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVscygpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ndWlkZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5HdWlkZSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1ndWlkZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmd1aWRlQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNhc2VzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlbkNhc2VzTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtY2FzZXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYXNlc0JhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXktdHV0b3JpYWwnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYXNlc0JhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdGFydFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0LXByb2dyZXNzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgICAgdGhpcy5hY3RpdmVDYXNlSW5kZXggPSAwO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXNldFNhdmUoKTtcbiAgICAgIHRoaXMuY2FzZXNCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3RhcnRUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5UG9wKCk7XG4gICAgICB0aGlzLnNob3dIaW50KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRDYXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYWR2YW5jZUFmdGVyUmVwbGF5KCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKDEtNCBmb3IgY2hvaWNlcywgRW50ZXIvU3BhY2UgdG8gYWR2YW5jZSwgSCBmb3IgR3VpZGUsIE0gZm9yIE11dGUpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWxzKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmtleSA9PT0gJ2gnIHx8IGUua2V5ID09PSAnSCcpIHtcbiAgICAgICAgaWYgKHRoaXMuZ3VpZGVCYWNrZHJvcC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5vcGVuR3VpZGUoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmd1aWRlQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmd1aWRlQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuY2FzZXNCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMuZ3VpZGVCYWNrZHJvcC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8ICF0aGlzLmNhc2VzQmFja2Ryb3AuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBjb25zdCBwcmltYXJ5ID0gdGhpcy5tb2RhbEFjdGlvbnMucXVlcnlTZWxlY3RvcignYnV0dG9uLnByaW1hcnktYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgICAgICAgIHByaW1hcnk/LmNsaWNrKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIHRoaXMuYnRuU3RhcnQuY2xpY2soKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3Nwb3RfbWF4aW0nKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihlLmtleSkgLSAxO1xuICAgICAgICBpZiAoaWR4ID49IDAgJiYgaWR4IDwgNCkge1xuICAgICAgICAgIGNvbnN0IGJ0bnMgPSB0aGlzLm1heGltR3JpZC5xdWVyeVNlbGVjdG9yQWxsKCdidXR0b24nKTtcbiAgICAgICAgICAoYnRuc1tpZHhdIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgdW5kZWZpbmVkKT8uY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnZGVjb2RlX3N1YnRleHQnIHx8IHRoaXMucGhhc2UgPT09ICd0dXRvcmlhbF9wdXp6bGUnKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihlLmtleSkgLSAxO1xuICAgICAgICBpZiAoaWR4ID49IDAgJiYgaWR4IDwgMykge1xuICAgICAgICAgIGNvbnN0IGJ0bnMgPSB0aGlzLnN1YnRleHRHcmlkLnF1ZXJ5U2VsZWN0b3JBbGwoJ2J1dHRvbicpO1xuICAgICAgICAgIChidG5zW2lkeF0gYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCB1bmRlZmluZWQpPy5jbGljaygpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjb21pY19yZXBsYXknIHx8IHRoaXMucGhhc2UgPT09ICd0dXRvcmlhbF9yZXBsYXknKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgdGhpcy5idG5OZXh0Q2FzZS5jbGljaygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbHMoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm11dGVJY29uLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgIHRoaXMuYnRuVGl0bGVNdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3IFNvdW5kIE9mZicgOiAnXHVEODNEXHVERDBBIFNvdW5kIE9uJztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHJhbmsgPSBnZXRSYW5rRm9yU29sdmVkQ291bnQodGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RoKTtcbiAgICB0aGlzLmh1ZFJhbmtMYWJlbC50ZXh0Q29udGVudCA9IGAke3JhbmsuYmFkZ2V9ICR7cmFuay50aXRsZX1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNhdmUuc2NvcmV9IHB0c2A7XG4gICAgaWYgKHRoaXMuc2F2ZS5zdHJlYWsgPj0gMikge1xuICAgICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBgXHVEODNEXHVERDI1ICR7dGhpcy5zYXZlLnN0cmVha31gO1xuICAgICAgdGhpcy5odWRTdHJlYWsuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkU3RyZWFrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIGlmIChcbiAgICAgIHRoaXMucGhhc2UgPT09ICd0dXRvcmlhbF9pbnRybycgfHxcbiAgICAgIHRoaXMucGhhc2UgPT09ICd0dXRvcmlhbF9wdXp6bGUnIHx8XG4gICAgICB0aGlzLnBoYXNlID09PSAndHV0b3JpYWxfcmVwbGF5J1xuICAgICkge1xuICAgICAgdGhpcy5odWRDYXNlTGFiZWwudGV4dENvbnRlbnQgPSAnVHV0b3JpYWwnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZENhc2VMYWJlbC50ZXh0Q29udGVudCA9IGBDYXNlICR7dGhpcy5hY3RpdmVDYXNlSW5kZXggKyAxfS8ke0NBU0VTLmxlbmd0aH1gO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09IElOVEVSQUNUSVZFIFRVVE9SSUFMIChcIkNhbiBZb3UgUGFzcyB0aGUgU2FsdD9cIikgPT09PT1cblxuICBzdGFydFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGhhc2UgPSAndHV0b3JpYWxfaW50cm8nO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMucGxheUxheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICB0aGlzLnN0YWdlLmFwcGx5Q2FzdCh7XG4gICAgICBiYWNrZHJvcDogVFVUT1JJQUxfQ0FTRS5iYWNrZHJvcCxcbiAgICAgIGxlZnRDaGFyOiBUVVRPUklBTF9DQVNFLmxlZnRDaGFyLFxuICAgICAgcmlnaHRDaGFyOiBUVVRPUklBTF9DQVNFLnJpZ2h0Q2hhcixcbiAgICAgIGxlZnRFeHByOiAwLFxuICAgICAgcmlnaHRFeHByOiAwLFxuICAgICAgYWN0aXZlU2lkZTogJ2JvdGgnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5idWJibGVTZXR1cC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ1YmJsZVRhcmdldC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1heGltR3JpZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1YnRleHRHcmlkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVwbGF5UGFuZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kZXNrSGludEJveC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlc2tGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuc2hvd01vZGFsKFxuICAgICAgJ1dFTENPTUUsIERFVEVDVElWRSEnLFxuICAgICAgJ1doYXQgaXMgUHJhZ21hdGljcz8nLFxuICAgICAgYDxwPlNvbWV0aW1lcyB3b3JkcyBtZWFuIDxzdHJvbmc+bW9yZTwvc3Ryb25nPiB0aGFuIHRoZWlyIGRpY3Rpb25hcnkgZGVmaW5pdGlvbiE8L3A+XG4gICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYm94XCI+XG4gICAgICAgICA8c3Ryb25nPlByYWdtYXRpY3M8L3N0cm9uZz4gaXMgdGhlIGV2ZXJ5ZGF5IHN1cGVycG93ZXIgb2YgdXNpbmcgPGVtPmNvbnRleHQ8L2VtPiB0byBmaWd1cmUgb3V0IHdoYXQgc29tZW9uZSA8c3Ryb25nPnJlYWxseSBtZWFuczwvc3Ryb25nPi5cbiAgICAgICA8L2Rpdj5cbiAgICAgICA8cCBzdHlsZT1cIm1hcmdpbi10b3A6MTBweDtcIj5MZXQncyB0cnkgYSBjbGFzc2ljIGx1bmNoLXRhYmxlIHB1enpsZSB3aXRoIENoZWYgVGVzc2EgYW5kIExlbyE8L3A+YCxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnVHJ5IHRoZSBTYWx0IFB1enpsZSBcdTI3OUMnLFxuICAgICAgICAgIHByaW1hcnk6IHRydWUsXG4gICAgICAgICAgb25DbGljazogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgICAgICAgIHRoaXMuYmVnaW5UdXRvcmlhbFB1enpsZSgpO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICBdXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgYmVnaW5UdXRvcmlhbFB1enpsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ3R1dG9yaWFsX3B1enpsZSc7XG4gICAgdGhpcy5hdWRpby5wbGF5UG9wKCk7XG4gICAgdGhpcy5zdGFnZS5hcHBseUNhc3Qoe1xuICAgICAgYmFja2Ryb3A6IFRVVE9SSUFMX0NBU0UuYmFja2Ryb3AsXG4gICAgICBsZWZ0Q2hhcjogVFVUT1JJQUxfQ0FTRS5sZWZ0Q2hhcixcbiAgICAgIHJpZ2h0Q2hhcjogVFVUT1JJQUxfQ0FTRS5yaWdodENoYXIsXG4gICAgICBsZWZ0RXhwcjogMixcbiAgICAgIHJpZ2h0RXhwcjogMCxcbiAgICAgIGFjdGl2ZVNpZGU6ICdib3RoJyxcbiAgICB9KTtcbiAgICB0aGlzLnN0YWdlLnNwYXduQ29taWNCdXJzdCgnPycsICdsZWZ0Jyk7XG5cbiAgICB0aGlzLnJlbmRlclNwZWVjaEJ1YmJsZXMoXG4gICAgICBDSEFSQUNURVJfTUVUQVtUVVRPUklBTF9DQVNFLmxlZnRDaGFyXS5uYW1lLFxuICAgICAgVFVUT1JJQUxfQ0FTRS5zZXR1cFRleHQsXG4gICAgICBDSEFSQUNURVJfTUVUQVtUVVRPUklBTF9DQVNFLnJpZ2h0Q2hhcl0ubmFtZSxcbiAgICAgIFRVVE9SSUFMX0NBU0UudGFyZ2V0VGV4dCxcbiAgICAgICdsZWZ0JyxcbiAgICAgICdyaWdodCdcbiAgICApO1xuXG4gICAgdGhpcy5kZXNrU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ1RVVE9SSUFMJztcbiAgICB0aGlzLmRlc2tQcm9tcHQudGV4dENvbnRlbnQgPVxuICAgICAgJ0xlbyBvYmV5ZWQgdGhlIGxpdGVyYWwgd29yZHMgKFwiWWVzIVwiKSB3aXRob3V0IG1vdmluZyEgV2hhdCBkaWQgQ2hlZiBUZXNzYSBSRUFMTFkgbWVhbj8nO1xuICAgIHRoaXMuZGVza1N0YW1wZWRNYXhpbS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0bkhpbnQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kZXNrSGludEJveC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlc2tGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1heGltR3JpZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlcGxheVBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VidGV4dEdyaWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLnN1YnRleHRHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIFRVVE9SSUFMX0NBU0UuY2hvaWNlcy5mb3JFYWNoKChjaG9pY2UsIGkpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc3VidGV4dC1jaG9pY2UtYnRuJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjaG9pY2UtbnVtXCI+JHtpICsgMX08L3NwYW4+PHNwYW4+JHtjaG9pY2UudGV4dH08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGNob2ljZS5pc0NvcnJlY3QpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlBaGEoKTtcbiAgICAgICAgICB0aGlzLnN0YWdlLnNldEV4cHJlc3Npb25zKDMsIDMsICdib3RoJyk7XG4gICAgICAgICAgdGhpcy5zdGFnZS5zcGF3bkNvbWljQnVyc3QoJyEnLCAnYm90aCcpO1xuICAgICAgICAgIHRoaXMuc3RhZ2Uuc3Bhd25Db21pY0J1cnN0KCdzdGFyJywgJ2JvdGgnKTtcbiAgICAgICAgICB0aGlzLnNob3dUdXRvcmlhbFJlcGxheSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVdyb25nKCk7XG4gICAgICAgICAgdGhpcy5zdGFnZS5zcGF3bkNvbWljQnVyc3QoJz8nLCAncmlnaHQnKTtcbiAgICAgICAgICB0aGlzLnNob3dGZWVkYmFjayhjaG9pY2Uud3JvbmdGZWVkYmFjayA/PyAnTG9vayBwYXN0IHRoZSBsaXRlcmFsIHdvcmRzIScsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLnN1YnRleHRHcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUdXRvcmlhbFJlcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ3R1dG9yaWFsX3JlcGxheSc7XG4gICAgdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TYXZlQ2hhbmdlZCh0aGlzLnNhdmUpO1xuXG4gICAgdGhpcy5kZXNrU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ0FIQSEgREVDT0RFRCc7XG4gICAgdGhpcy5kZXNrUHJvbXB0LnRleHRDb250ZW50ID0gJ0NvbWljIFJlcGxheTogTGl0ZXJhbCBXb3JkcyB2cy4gSW50ZW5kZWQgTWVhbmluZyEnO1xuICAgIHRoaXMuZGVza0ZlZWRiYWNrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VidGV4dEdyaWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXBsYXlQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMucmVwbGF5TGl0ZXJhbC50ZXh0Q29udGVudCA9IFRVVE9SSUFMX0NBU0UubGl0ZXJhbFN1bW1hcnk7XG4gICAgdGhpcy5yZXBsYXlJbnRlbmRlZC50ZXh0Q29udGVudCA9IFRVVE9SSUFMX0NBU0UuaW50ZW5kZWRTdW1tYXJ5O1xuICAgIHRoaXMucmVwbGF5VGlwVGV4dC50ZXh0Q29udGVudCA9IFRVVE9SSUFMX0NBU0UucmVhbExpZmVUaXA7XG4gICAgdGhpcy5idG5OZXh0Q2FzZS50ZXh0Q29udGVudCA9ICdTdGFydCBDYXNlIDEgXHUyNzlDJztcbiAgfVxuXG4gIC8vID09PT09IFNUQU5EQVJEIENBU0UgR0FNRVBMQVkgPT09PT1cblxuICBzdGFydENhc2UoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVJZHggPSBNYXRoLm1pbihNYXRoLm1heCgwLCBpbmRleCksIENBU0VTLmxlbmd0aCAtIDEpO1xuICAgIHRoaXMuYWN0aXZlQ2FzZUluZGV4ID0gc2FmZUlkeDtcbiAgICB0aGlzLnNhdmUuY3VycmVudENhc2VJbmRleCA9IHNhZmVJZHg7XG4gICAgdGhpcy51c2VkSGludFRoaXNDYXNlID0gZmFsc2U7XG4gICAgdGhpcy53cm9uZ0F0dGVtcHRzVGhpc0Nhc2UgPSAwO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5wbGF5TGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBjID0gQ0FTRVNbc2FmZUlkeF07XG4gICAgdGhpcy5waGFzZSA9ICF0aGlzLnNhdmUuc2Vlbk1heGltcy5pbmNsdWRlcyhjLmZsb3V0ZWRNYXhpbSkgPyAnY29uY2VwdF9wb3B1cCcgOiAnc3BvdF9tYXhpbSc7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIC8vIFB1dCBzcGVha2VycyBvbiBzdGFnZVxuICAgIGNvbnN0IGxlZnRFeHByID0gYy5zZXR1cFNwZWFrZXIgPT09ICdsZWZ0JyA/IGMuc2V0dXBFeHByIDogYy5saXN0ZW5lckV4cHI7XG4gICAgY29uc3QgcmlnaHRFeHByID0gYy5zZXR1cFNwZWFrZXIgPT09ICdyaWdodCcgPyBjLnNldHVwRXhwciA6IGMubGlzdGVuZXJFeHByO1xuICAgIHRoaXMuc3RhZ2UuYXBwbHlDYXN0KHtcbiAgICAgIGJhY2tkcm9wOiBjLmJhY2tkcm9wLFxuICAgICAgbGVmdENoYXI6IGMubGVmdENoYXIsXG4gICAgICByaWdodENoYXI6IGMucmlnaHRDaGFyLFxuICAgICAgbGVmdEV4cHI6IGMudGFyZ2V0U3BlYWtlciA9PT0gJ2xlZnQnID8gYy50YXJnZXRFeHByIDogbGVmdEV4cHIsXG4gICAgICByaWdodEV4cHI6IGMudGFyZ2V0U3BlYWtlciA9PT0gJ3JpZ2h0JyA/IGMudGFyZ2V0RXhwciA6IHJpZ2h0RXhwcixcbiAgICAgIGFjdGl2ZVNpZGU6IGMudGFyZ2V0U3BlYWtlcixcbiAgICB9KTtcblxuICAgIHRoaXMucmVuZGVyU3BlZWNoQnViYmxlcyhcbiAgICAgIENIQVJBQ1RFUl9NRVRBW2Muc2V0dXBTcGVha2VyID09PSAnbGVmdCcgPyBjLmxlZnRDaGFyIDogYy5yaWdodENoYXJdLm5hbWUsXG4gICAgICBjLnNldHVwVGV4dCxcbiAgICAgIENIQVJBQ1RFUl9NRVRBW2MudGFyZ2V0U3BlYWtlciA9PT0gJ2xlZnQnID8gYy5sZWZ0Q2hhciA6IGMucmlnaHRDaGFyXS5uYW1lLFxuICAgICAgYy50YXJnZXRUZXh0LFxuICAgICAgYy5zZXR1cFNwZWFrZXIsXG4gICAgICBjLnRhcmdldFNwZWFrZXJcbiAgICApO1xuICAgIHRoaXMuYXVkaW8ucGxheVBvcCgpO1xuXG4gICAgLy8gQ2hlY2sgaWYgdGhpcyBjYXNlIGludHJvZHVjZXMgYSBHcmljZSdzIE1heGltIGZvciB0aGUgdmVyeSBmaXJzdCB0aW1lIVxuICAgIGlmICghdGhpcy5zYXZlLnNlZW5NYXhpbXMuaW5jbHVkZXMoYy5mbG91dGVkTWF4aW0pKSB7XG4gICAgICB0aGlzLnBlbmRpbmdNYXhpbVBvcHVwID0gYy5mbG91dGVkTWF4aW07XG4gICAgICB0aGlzLnNhdmUuc2Vlbk1heGltcy5wdXNoKGMuZmxvdXRlZE1heGltKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2F2ZUNoYW5nZWQodGhpcy5zYXZlKTtcbiAgICAgIHRoaXMuc2hvd05ld01heGltUG9wdXAoYy5mbG91dGVkTWF4aW0sICgpID0+IHtcbiAgICAgICAgdGhpcy5wZW5kaW5nTWF4aW1Qb3B1cCA9IG51bGw7XG4gICAgICAgIHRoaXMuYmVnaW5TcG90TWF4aW1TdGVwKGMpO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYmVnaW5TcG90TWF4aW1TdGVwKGMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd05ld01heGltUG9wdXAobWF4aW1JZDogTWF4aW1JZCwgb25Eb25lOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdjb25jZXB0X3BvcHVwJztcbiAgICBjb25zdCBtID0gTUFYSU1TW21heGltSWRdO1xuICAgIHRoaXMuc2hvd01vZGFsKFxuICAgICAgYE5FVyBHUklDRSdTIE1BWElNIFVOTE9DS0VEYCxcbiAgICAgIGBNYXhpbSBvZiAke20ubmFtZX1gLFxuICAgICAgYDxwPjxzdHJvbmc+UGxhaW4gUnVsZTo8L3N0cm9uZz4gJHttLnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYm94XCIgc3R5bGU9XCJib3JkZXItbGVmdDogOHB4IHNvbGlkICR7bS5jb2xvcn07XCI+XG4gICAgICAgICA8c3Ryb25nPldoZW4gc29tZW9uZSBiZW5kcyBpdDo8L3N0cm9uZz4gJHttLmZsb3V0RXhwbGFuYXRpb259XG4gICAgICAgPC9kaXY+XG4gICAgICAgPHAgc3R5bGU9XCJtYXJnaW4tdG9wOjEwcHg7IGZvbnQtc2l6ZToxNHB4OyBjb2xvcjojNDU1MDZiO1wiPjxzdHJvbmc+RXZlcnlkYXkgRXhhbXBsZTo8L3N0cm9uZz4gJHttLmV2ZXJ5ZGF5RXhhbXBsZX08L3A+YCxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiBgR290IEl0IFx1MjAxNCBTcG90ICR7bS5uYW1lfSEgXHUyNzlDYCxcbiAgICAgICAgICBwcmltYXJ5OiB0cnVlLFxuICAgICAgICAgIG9uQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGlkZU1vZGFsKCk7XG4gICAgICAgICAgICBvbkRvbmUoKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGJlZ2luU3BvdE1heGltU3RlcChjOiBDYXNlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAnc3BvdF9tYXhpbSc7XG4gICAgdGhpcy5kZXNrU3RlcEJhZGdlLnRleHRDb250ZW50ID0gYENBU0UgJHtjLmNhc2VOdW1iZXJ9IFx1MjAyMiBTVEVQIDEgT0YgMmA7XG4gICAgdGhpcy5kZXNrUHJvbXB0LnRleHRDb250ZW50ID0gYFdoaWNoIG9mIEdyaWNlJ3MgTWF4aW1zIGlzICR7Q0hBUkFDVEVSX01FVEFbYy50YXJnZXRTcGVha2VyID09PSAnbGVmdCcgPyBjLmxlZnRDaGFyIDogYy5yaWdodENoYXJdLm5hbWV9IGJlbmRpbmc/YDtcbiAgICB0aGlzLmRlc2tTdGFtcGVkTWF4aW0uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5IaW50LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZGVza0hpbnRCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kZXNrRmVlZGJhY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdWJ0ZXh0R3JpZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlcGxheVBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubWF4aW1HcmlkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5tYXhpbUdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgTUFYSU1fT1JERVIuZm9yRWFjaCgoaWQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgbSA9IE1BWElNU1tpZF07XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ21heGltLXN0YW1wLWJ0bic7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibWF4aW0tc3RhbXAtdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtYXhpbS1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6JHttLmNvbG9yfVwiPjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1heGltLXN0YW1wLW5hbWVcIj4ke20ubmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtYXhpbS1zdGFtcC1rZXlcIj4ke2lkeCArIDF9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1heGltLXN0YW1wLWRlc2NcIj4ke20uc2hvcnRSdWxlfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlTWF4aW1DaG9pY2UoYywgaWQpKTtcbiAgICAgIHRoaXMubWF4aW1HcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZU1heGltQ2hvaWNlKGM6IENhc2VEYXRhLCBwaWNrZWQ6IE1heGltSWQpOiB2b2lkIHtcbiAgICBpZiAocGlja2VkID09PSBjLmZsb3V0ZWRNYXhpbSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U3RhbXAoKTtcbiAgICAgIHRoaXMuc3RhZ2Uuc3Bhd25Db21pY0J1cnN0KCchJywgYy50YXJnZXRTcGVha2VyKTtcbiAgICAgIGNvbnN0IG0gPSBNQVhJTVNbcGlja2VkXTtcbiAgICAgIHRoaXMuZGVza1N0YW1wZWRNYXhpbS50ZXh0Q29udGVudCA9IGBcdTI3MTMgJHttLm5hbWUudG9VcHBlckNhc2UoKX0gRkxPVVRgO1xuICAgICAgdGhpcy5kZXNrU3RhbXBlZE1heGltLnN0eWxlLmJhY2tncm91bmQgPSBtLmNvbG9yO1xuICAgICAgdGhpcy5kZXNrU3RhbXBlZE1heGltLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soYFNwb3Qgb24hIFRoYXQgYmVuZHMgdGhlIE1heGltIG9mICR7bS5uYW1lfSAoJHttLnNob3J0UnVsZX0pLiBOb3cgZGVjb2RlIHRoZSBoaWRkZW4gbWVhbmluZyFgLCB0cnVlKTtcbiAgICAgIHRoaXMuYmVnaW5EZWNvZGVTdWJ0ZXh0U3RlcChjKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53cm9uZ0F0dGVtcHRzVGhpc0Nhc2UrKztcbiAgICAgIHRoaXMuc2F2ZS5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVdyb25nKCk7XG4gICAgICB0aGlzLnN0YWdlLnNwYXduQ29taWNCdXJzdCgnPycsIGMudGFyZ2V0U3BlYWtlcik7XG4gICAgICBjb25zdCBwaWNrZWREZWYgPSBNQVhJTVNbcGlja2VkXTtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKFxuICAgICAgICBgTm90IHF1aXRlICR7cGlja2VkRGVmLm5hbWV9ICgke3BpY2tlZERlZi5zaG9ydFJ1bGV9KS4gSGludDogJHtjLm1heGltSGludH1gLFxuICAgICAgICBmYWxzZVxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJlZ2luRGVjb2RlU3VidGV4dFN0ZXAoYzogQ2FzZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2RlY29kZV9zdWJ0ZXh0JztcbiAgICBjb25zdCBzcGVha2VyTmFtZSA9IENIQVJBQ1RFUl9NRVRBW2MudGFyZ2V0U3BlYWtlciA9PT0gJ2xlZnQnID8gYy5sZWZ0Q2hhciA6IGMucmlnaHRDaGFyXS5uYW1lO1xuICAgIHRoaXMuZGVza1N0ZXBCYWRnZS50ZXh0Q29udGVudCA9IGBDQVNFICR7Yy5jYXNlTnVtYmVyfSBcdTIwMjIgU1RFUCAyIE9GIDJgO1xuICAgIHRoaXMuZGVza1Byb21wdC50ZXh0Q29udGVudCA9IGBXaGF0IGRvZXMgJHtzcGVha2VyTmFtZX0gUkVBTExZIGludGVuZCB0byBzYXk/YDtcbiAgICB0aGlzLmRlc2tIaW50Qm94LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubWF4aW1HcmlkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVwbGF5UGFuZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdWJ0ZXh0R3JpZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIC8vIERldGVybWluaXN0aWMgb3JkZXIgcGVyIGNhc2Ugc28gY2hvaWNlcyBhcmVuJ3QgYWx3YXlzIGluZGV4IDBcbiAgICBjb25zdCBvcmRlcmVkID0gdGhpcy5vcmRlckNob2ljZXNGb3JDYXNlKGMpO1xuICAgIHRoaXMuc3VidGV4dEdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgb3JkZXJlZC5mb3JFYWNoKChjaG9pY2UsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdzdWJ0ZXh0LWNob2ljZS1idG4nO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImNob2ljZS1udW1cIj4ke2lkeCArIDF9PC9zcGFuPjxzcGFuPiR7Y2hvaWNlLnRleHR9PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChjaG9pY2UuaXNDb3JyZWN0KSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVDYXNlU29sdmVkKGMpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMud3JvbmdBdHRlbXB0c1RoaXNDYXNlKys7XG4gICAgICAgICAgdGhpcy5zYXZlLnN0cmVhayA9IDA7XG4gICAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlXcm9uZygpO1xuICAgICAgICAgIHRoaXMuc3RhZ2Uuc3Bhd25Db21pY0J1cnN0KCc/JywgYy50YXJnZXRTcGVha2VyKTtcbiAgICAgICAgICB0aGlzLnNob3dGZWVkYmFjayhjaG9pY2Uud3JvbmdGZWVkYmFjayA/PyBjLnN1YnRleHRIaW50LCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy5zdWJ0ZXh0R3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBvcmRlckNob2ljZXNGb3JDYXNlKGM6IENhc2VEYXRhKSB7XG4gICAgY29uc3QgYXJyID0gWy4uLmMuc3VidGV4dENob2ljZXNdO1xuICAgIGNvbnN0IHNoaWZ0ID0gYy5jYXNlTnVtYmVyICUgYXJyLmxlbmd0aDtcbiAgICByZXR1cm4gYXJyLnNsaWNlKHNoaWZ0KS5jb25jYXQoYXJyLnNsaWNlKDAsIHNoaWZ0KSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNhc2VTb2x2ZWQoYzogQ2FzZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2NvbWljX3JlcGxheSc7XG4gICAgY29uc3QgcHJldlJhbmsgPSBnZXRSYW5rRm9yU29sdmVkQ291bnQodGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RoKTtcbiAgICBjb25zdCBhbHJlYWR5U29sdmVkID0gdGhpcy5zYXZlLnNvbHZlZENhc2VJZHMuaW5jbHVkZXMoYy5pZCk7XG5cbiAgICBpZiAoIWFscmVhZHlTb2x2ZWQpIHtcbiAgICAgIHRoaXMuc2F2ZS5zb2x2ZWRDYXNlSWRzLnB1c2goYy5pZCk7XG4gICAgICBjb25zdCBiYXNlUHRzID0gMTAwO1xuICAgICAgY29uc3QgYWNjdXJhY3lCb251cyA9IHRoaXMud3JvbmdBdHRlbXB0c1RoaXNDYXNlID09PSAwID8gNTAgOiAwO1xuICAgICAgY29uc3QgaGludFBlbmFsdHkgPSB0aGlzLnVzZWRIaW50VGhpc0Nhc2UgPyAyMCA6IDA7XG4gICAgICB0aGlzLnNhdmUuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLnNhdmUuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuc2F2ZS5iZXN0U3RyZWFrLCB0aGlzLnNhdmUuc3RyZWFrKTtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4odGhpcy5zYXZlLnN0cmVhayAqIDE1LCA3NSk7XG4gICAgICB0aGlzLnNhdmUuc2NvcmUgKz0gTWF0aC5tYXgoNTAsIGJhc2VQdHMgKyBhY2N1cmFjeUJvbnVzICsgc3RyZWFrQm9udXMgLSBoaW50UGVuYWx0eSk7XG4gICAgICB0aGlzLnNhdmUuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmJlc3RTY29yZSwgdGhpcy5zYXZlLnNjb3JlKTtcbiAgICB9XG5cbiAgICBjb25zdCBuZXdSYW5rID0gZ2V0UmFua0ZvclNvbHZlZENvdW50KHRoaXMuc2F2ZS5zb2x2ZWRDYXNlSWRzLmxlbmd0aCk7XG4gICAgaWYgKG5ld1JhbmsuaW5kZXggPiBwcmV2UmFuay5pbmRleCkge1xuICAgICAgdGhpcy5wZW5kaW5nUmFua1VwSW5kZXggPSBuZXdSYW5rLmluZGV4O1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZUNhc2VJbmRleCArIDEgPCBDQVNFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuc2F2ZS5jdXJyZW50Q2FzZUluZGV4ID0gTWF0aC5tYXgodGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXgsIHRoaXMuYWN0aXZlQ2FzZUluZGV4ICsgMSk7XG4gICAgfVxuXG4gICAgdGhpcy5jYWxsYmFja3Mub25TYXZlQ2hhbmdlZCh0aGlzLnNhdmUpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICAvLyBDb21pYyBSZXBsYXkgY2VsZWJyYXRpb24hXG4gICAgdGhpcy5hdWRpby5wbGF5QWhhKCk7XG4gICAgdGhpcy5zdGFnZS5zZXRFeHByZXNzaW9ucyhjLnJlcGxheUxlZnRFeHByLCBjLnJlcGxheVJpZ2h0RXhwciwgJ2JvdGgnKTtcbiAgICB0aGlzLnN0YWdlLnNwYXduQ29taWNCdXJzdChjLnJlcGxheUljb24sIGMudGFyZ2V0U3BlYWtlcik7XG4gICAgdGhpcy5zdGFnZS5zcGF3bkNvbWljQnVyc3QoJ3N0YXInLCAnYm90aCcpO1xuXG4gICAgdGhpcy5kZXNrU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ0FIQSEgQ0FTRSBTT0xWRUQnO1xuICAgIHRoaXMuZGVza1Byb21wdC50ZXh0Q29udGVudCA9IGAke2MudGl0bGV9IFx1MjAxNCBMaXRlcmFsIHZzLiBJbnRlbmRlZCBNZWFuaW5nYDtcbiAgICB0aGlzLmJ0bkhpbnQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kZXNrSGludEJveC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlc2tGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1YnRleHRHcmlkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVwbGF5UGFuZWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLnJlcGxheUxpdGVyYWwudGV4dENvbnRlbnQgPSBjLmxpdGVyYWxTdW1tYXJ5O1xuICAgIHRoaXMucmVwbGF5SW50ZW5kZWQudGV4dENvbnRlbnQgPSBjLmludGVuZGVkU3VtbWFyeTtcbiAgICB0aGlzLnJlcGxheVRpcFRleHQudGV4dENvbnRlbnQgPSBjLnJlYWxMaWZlVGlwO1xuXG4gICAgdGhpcy5idG5OZXh0Q2FzZS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLmFjdGl2ZUNhc2VJbmRleCArIDEgPCBDQVNFUy5sZW5ndGggPyAnTmV4dCBDYXNlIFx1Mjc5QycgOiAnRmluaXNoIEludmVzdGlnYXRpb24gXHVEODNDXHVERkM2JztcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZUFmdGVyUmVwbGF5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAndHV0b3JpYWxfcmVwbGF5Jykge1xuICAgICAgdGhpcy5zdGFydENhc2UoMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGVuZGluZ1JhbmtVcEluZGV4ICE9PSBudWxsKSB7XG4gICAgICBjb25zdCByYW5rID0gUkFOS1NbdGhpcy5wZW5kaW5nUmFua1VwSW5kZXhdO1xuICAgICAgdGhpcy5wZW5kaW5nUmFua1VwSW5kZXggPSBudWxsO1xuICAgICAgdGhpcy5zaG93UmFua1VwTW9kYWwocmFuay5pbmRleCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWN0aXZlQ2FzZUluZGV4ICsgMSA8IENBU0VTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zdGFydENhc2UodGhpcy5hY3RpdmVDYXNlSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaG93Q29tcGxldGlvbk1vZGFsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93UmFua1VwTW9kYWwocmFua0luZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ3JhbmtfdXAnO1xuICAgIGNvbnN0IHJhbmsgPSBSQU5LU1tyYW5rSW5kZXhdO1xuICAgIHRoaXMuYXVkaW8ucGxheVJhbmtVcCgpO1xuICAgIHRoaXMuc3RhZ2Uuc3Bhd25Db21pY0J1cnN0KCdzdGFyJywgJ2JvdGgnKTtcblxuICAgIGNvbnN0IGlzRmluYWwgPSByYW5rSW5kZXggPj0gUkFOS1MubGVuZ3RoIC0gMTtcbiAgICB0aGlzLnNob3dNb2RhbChcbiAgICAgICdTT0NJQUwgUkFOSyBQUk9NT1RJT04hJyxcbiAgICAgIGAke3JhbmsuYmFkZ2V9ICR7cmFuay50aXRsZX1gLFxuICAgICAgYDxwPiR7cmFuay5kZXNjcmlwdGlvbn08L3A+XG4gICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYm94XCI+XG4gICAgICAgICA8c3Ryb25nPlNjb3JlOjwvc3Ryb25nPiAke3RoaXMuc2F2ZS5zY29yZX0gcHRzICZuYnNwO1x1MjAyMiZuYnNwO1xuICAgICAgICAgPHN0cm9uZz5DYXNlcyBTb2x2ZWQ6PC9zdHJvbmc+ICR7dGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RofS8ke0NBU0VTLmxlbmd0aH1cbiAgICAgICA8L2Rpdj5gLFxuICAgICAgW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6IGlzRmluYWwgPyAnQ2VsZWJyYXRlIE1hc3RlcnkhIFx1RDgzQ1x1REZDNicgOiAnVW5sb2NrIE5leHQgQ2FzZXMgXHUyNzlDJyxcbiAgICAgICAgICBwcmltYXJ5OiB0cnVlLFxuICAgICAgICAgIG9uQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGlkZU1vZGFsKCk7XG4gICAgICAgICAgICBpZiAodGhpcy5hY3RpdmVDYXNlSW5kZXggKyAxIDwgQ0FTRVMubGVuZ3RoKSB7XG4gICAgICAgICAgICAgIHRoaXMuc3RhcnRDYXNlKHRoaXMuYWN0aXZlQ2FzZUluZGV4ICsgMSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICB0aGlzLnNob3dDb21wbGV0aW9uTW9kYWwoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHNob3dDb21wbGV0aW9uTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdjb21wbGV0ZSc7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYXVkaW8ucGxheVJhbmtVcCgpO1xuICAgIHRoaXMuc3RhZ2Uuc3Bhd25Db21pY0J1cnN0KCdzdGFyJywgJ2JvdGgnKTtcblxuICAgIHRoaXMuc2hvd01vZGFsKFxuICAgICAgJ0FMTCAxMCBDQVNFUyBERUNPREVEIScsXG4gICAgICAnXHVEODNDXHVERkM2IE1hc3RlciBQcmFnbWF0aXN0IScsXG4gICAgICBgPHA+WW91IG1hc3RlcmVkIDxzdHJvbmc+R3JpY2UncyA0IE1heGltczwvc3Ryb25nPiAoUXVhbnRpdHksIFF1YWxpdHksIFJlbGF0aW9uLCBhbmQgTWFubmVyKSBhbmQgdW5jb3ZlcmVkIHRoZSBoaWRkZW4gc3VidGV4dCBpbiBldmVyeSBjYWZldGVyaWEsIGhhbGx3YXksIGFuZCBsaWJyYXJ5IGRpYWxvZ3VlITwvcD5cbiAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIj5cbiAgICAgICAgIDxzdHJvbmc+RmluYWwgU2NvcmU6PC9zdHJvbmc+ICR7dGhpcy5zYXZlLnNjb3JlfSBwdHM8YnIvPlxuICAgICAgICAgPHN0cm9uZz5CZXN0IFN0cmVhazo8L3N0cm9uZz4gJHt0aGlzLnNhdmUuYmVzdFN0cmVha30gaW4gYSByb3c8YnIvPlxuICAgICAgICAgPHN0cm9uZz5SZWFsLVdvcmxkIFN1cGVycG93ZXI6PC9zdHJvbmc+IFBhdXNlLCBjaGVjayBjb250ZXh0LCBhbmQgbGlzdGVuIGZvciB3aGF0IHBlb3BsZSA8ZW0+aW50ZW5kPC9lbT4gXHUyMDE0IG5vdCBqdXN0IHRoZWlyIGxpdGVyYWwgd29yZHMhXG4gICAgICAgPC9kaXY+YCxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnXHVEODNEXHVEQ0NCIFJldmlldyBDYXNlcycsXG4gICAgICAgICAgcHJpbWFyeTogZmFsc2UsXG4gICAgICAgICAgb25DbGljazogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgICAgICAgIHRoaXMub3BlbkNhc2VzTW9kYWwoKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdcdTIxQkEgUGxheSBBZ2FpbicsXG4gICAgICAgICAgcHJpbWFyeTogdHJ1ZSxcbiAgICAgICAgICBvbkNsaWNrOiAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgICAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgICAgICB0aGlzLnN0YXJ0Q2FzZSgwKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXVxuICAgICk7XG4gIH1cblxuICAvLyA9PT09PSBVSSBIRUxQRVJTID09PT09XG5cbiAgcHJpdmF0ZSByZW5kZXJTcGVlY2hCdWJibGVzKFxuICAgIHNldHVwTmFtZTogc3RyaW5nLFxuICAgIHNldHVwVGV4dDogc3RyaW5nLFxuICAgIHRhcmdldE5hbWU6IHN0cmluZyxcbiAgICB0YXJnZXRUZXh0OiBzdHJpbmcsXG4gICAgc2V0dXBTaWRlOiAnbGVmdCcgfCAncmlnaHQnLFxuICAgIHRhcmdldFNpZGU6ICdsZWZ0JyB8ICdyaWdodCdcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5idWJibGVTZXR1cC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAnYnViYmxlLWxlZnQnLCAnYnViYmxlLXJpZ2h0Jyk7XG4gICAgdGhpcy5idWJibGVTZXR1cC5jbGFzc0xpc3QuYWRkKHNldHVwU2lkZSA9PT0gJ2xlZnQnID8gJ2J1YmJsZS1sZWZ0JyA6ICdidWJibGUtcmlnaHQnKTtcbiAgICB0aGlzLmJ1YmJsZVNldHVwTmFtZS50ZXh0Q29udGVudCA9IHNldHVwTmFtZTtcbiAgICB0aGlzLmJ1YmJsZVNldHVwVGV4dC50ZXh0Q29udGVudCA9IGBcdTIwMUMke3NldHVwVGV4dH1cdTIwMURgO1xuXG4gICAgdGhpcy5idWJibGVUYXJnZXQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ2J1YmJsZS1sZWZ0JywgJ2J1YmJsZS1yaWdodCcpO1xuICAgIHRoaXMuYnViYmxlVGFyZ2V0LmNsYXNzTGlzdC5hZGQodGFyZ2V0U2lkZSA9PT0gJ2xlZnQnID8gJ2J1YmJsZS1sZWZ0JyA6ICdidWJibGUtcmlnaHQnKTtcbiAgICB0aGlzLmJ1YmJsZVRhcmdldE5hbWUudGV4dENvbnRlbnQgPSB0YXJnZXROYW1lO1xuICAgIHRoaXMuYnViYmxlVGFyZ2V0VGV4dC50ZXh0Q29udGVudCA9IGBcdTIwMUMke3RhcmdldFRleHR9XHUyMDFEYDtcblxuICAgIC8vIEtlZXAgbGVmdC1zaWRlIGJ1YmJsZSB2aXN1YWxseSBmaXJzdCBpbiB0aGUgZmxleCByb3dcbiAgICBjb25zdCBzdGFnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWVjaC1zdGFnZScpITtcbiAgICBpZiAoc2V0dXBTaWRlID09PSAnbGVmdCcpIHtcbiAgICAgIHN0YWdlRWwuYXBwZW5kQ2hpbGQodGhpcy5idWJibGVTZXR1cCk7XG4gICAgICBzdGFnZUVsLmFwcGVuZENoaWxkKHRoaXMuYnViYmxlVGFyZ2V0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgc3RhZ2VFbC5hcHBlbmRDaGlsZCh0aGlzLmJ1YmJsZVRhcmdldCk7XG4gICAgICBzdGFnZUVsLmFwcGVuZENoaWxkKHRoaXMuYnViYmxlU2V0dXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0hpbnQoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IENBU0VTW3RoaXMuYWN0aXZlQ2FzZUluZGV4XTtcbiAgICBpZiAoIWMpIHJldHVybjtcbiAgICB0aGlzLnVzZWRIaW50VGhpc0Nhc2UgPSB0cnVlO1xuICAgIGNvbnN0IGhpbnRUZXh0ID0gdGhpcy5waGFzZSA9PT0gJ3Nwb3RfbWF4aW0nID8gYy5tYXhpbUhpbnQgOiBjLnN1YnRleHRIaW50O1xuICAgIHRoaXMuZGVza0hpbnRCb3gudGV4dENvbnRlbnQgPSBgXHVEODNEXHVEQ0ExIERldGVjdGl2ZSBDbHVlOiAke2hpbnRUZXh0fWA7XG4gICAgdGhpcy5kZXNrSGludEJveC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0ZlZWRiYWNrKG1zZzogc3RyaW5nLCBpc1N1Y2Nlc3M6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmRlc2tGZWVkYmFjay50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLmRlc2tGZWVkYmFjay5jbGFzc0xpc3QudG9nZ2xlKCdzdWNjZXNzJywgaXNTdWNjZXNzKTtcbiAgICB0aGlzLmRlc2tGZWVkYmFjay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd01vZGFsKFxuICAgIGV5ZWJyb3c6IHN0cmluZyxcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIGJvZHlIdG1sOiBzdHJpbmcsXG4gICAgYWN0aW9uczogQXJyYXk8eyBsYWJlbDogc3RyaW5nOyBwcmltYXJ5OiBib29sZWFuOyBvbkNsaWNrOiAoKSA9PiB2b2lkIH0+XG4gICk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxFeWVicm93LnRleHRDb250ZW50ID0gZXllYnJvdztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSB0aXRsZTtcbiAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSBib2R5SHRtbDtcbiAgICB0aGlzLm1vZGFsQWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGFjdCBvZiBhY3Rpb25zKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGNvbWljLWJ0biAke2FjdC5wcmltYXJ5ID8gJ3ByaW1hcnktYnRuJyA6ICdnaG9zdC1idG4nfSBjb21wYWN0LWJ0bmA7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBhY3QubGFiZWw7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIGFjdC5vbkNsaWNrKCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubW9kYWxBY3Rpb25zLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgaGlkZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRNYXhpbUd1aWRlKCk6IHZvaWQge1xuICAgIHRoaXMuZ3VpZGVMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgTUFYSU1fT1JERVIpIHtcbiAgICAgIGNvbnN0IG0gPSBNQVhJTVNbaWRdO1xuICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaXRlbS5jbGFzc05hbWUgPSAnZ3VpZGUtaXRlbSc7XG4gICAgICBpdGVtLnN0eWxlLmJvcmRlclRvcCA9IGA2cHggc29saWQgJHttLmNvbG9yfWA7XG4gICAgICBpdGVtLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLWl0ZW0tdGl0bGVcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1heGltLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke20uY29sb3J9XCI+PC9zcGFuPlxuICAgICAgICAgIDxzcGFuPiR7bS5uYW1lfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1pdGVtLXBsYWluXCI+JHttLnBsYWluRGVmaW5pdGlvbn08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLWl0ZW0tZXhcIj48c3Ryb25nPkV4YW1wbGU6PC9zdHJvbmc+ICR7bS5ldmVyeWRheUV4YW1wbGV9PC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5ndWlkZUxpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR3VpZGUoKTogdm9pZCB7XG4gICAgdGhpcy5ndWlkZUJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuQ2FzZXNNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VzTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBtYXhVbmxvY2tlZCA9IE1hdGgubWluKENBU0VTLmxlbmd0aCAtIDEsIHRoaXMuc2F2ZS5zb2x2ZWRDYXNlSWRzLmxlbmd0aCk7XG4gICAgQ0FTRVMuZm9yRWFjaCgoYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBzb2x2ZWQgPSB0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5pbmNsdWRlcyhjLmlkKTtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gaWR4IDw9IG1heFVubG9ja2VkIHx8IHNvbHZlZDtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgY2FzZS1yb3ctYnRuJHtzb2x2ZWQgPyAnIHNvbHZlZCcgOiAnJ30ke2lkeCA9PT0gdGhpcy5hY3RpdmVDYXNlSW5kZXggPyAnIGN1cnJlbnQnIDogJyd9YDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuPjxzdHJvbmc+IyR7Yy5jYXNlTnVtYmVyfTwvc3Ryb25nPiAke2MudGl0bGV9PC9zcGFuPlxuICAgICAgICA8c3Bhbj4ke3NvbHZlZCA/ICdcdTI3MDUnIDogdW5sb2NrZWQgPyAnXHVEODNEXHVERDBFJyA6ICdcdUQ4M0RcdUREMTInfTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuY2FzZXNCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5zdGFydENhc2UoaWR4KTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jYXNlc0xpc3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgICB0aGlzLmNhc2VzQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBnZXRTdGF0ZVNuYXBzaG90KCkge1xuICAgIGNvbnN0IHJhbmsgPSBnZXRSYW5rRm9yU29sdmVkQ291bnQodGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgc2NvcmU6IHRoaXMuc2F2ZS5zY29yZSxcbiAgICAgIHN0cmVhazogdGhpcy5zYXZlLnN0cmVhayxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgY2FzZUluZGV4OiB0aGlzLmFjdGl2ZUNhc2VJbmRleCxcbiAgICAgIHJhbmtUaXRsZTogcmFuay50aXRsZSxcbiAgICAgIHNvbHZlZENvdW50OiB0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5sZW5ndGgsXG4gICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFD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QSxPQUFPLENBQUMsVUFBVTtBQUFBLElBQ3BCLENBQUM7QUFFRCxhQUFTLElBQUksT0FBTyxZQUFZLE9BQU8sYUFBYTtBQUFBLE1BQ2xELGVBQWUsQ0FBQyxZQUFZO0FBQzFCLHNCQUFjO0FBQ2QsYUFBSyxVQUFVLFVBQVUsT0FBTztBQUFBLE1BQ2xDO0FBQUEsTUFDQSxhQUFhLE1BQU07QUFDakIsc0JBQWMsZ0JBQWdCLFlBQVk7QUFDMUMsYUFBSyxZQUFZLFFBQVE7QUFBQSxNQUMzQjtBQUFBLElBQ0YsQ0FBQztBQUdELHFCQUFpQixPQUFPLEVBQUUsQ0FBQyxRQUFRLEdBQUcsWUFBWSxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFHM0UsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sU0FDSCxPQUFPLGlCQUFpQixJQUN4QjtBQUFBLFVBQ0UsUUFBUTtBQUFBLFVBQ1IsT0FBTztBQUFBLFVBQ1AsT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsT0FBTztBQUFBLFVBQ1AsV0FBVztBQUFBLFVBQ1gsV0FBVztBQUFBLFVBQ1gsYUFBYTtBQUFBLFVBQ2IsWUFBWTtBQUFBLFVBQ1osUUFBUSxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxRQUN2QjtBQUFBLE1BQ047QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIscUJBQVcsZUFBZSxFQUFFO0FBQUEsUUFDOUI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sWUFBWTtBQUFBLE1BQy9CO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sWUFBWTtBQUFBLE1BQ2hDO0FBQUEsTUFDQSxXQUFXLE9BQWU7QUFDeEIsZ0JBQVEsVUFBVSxLQUFLO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
