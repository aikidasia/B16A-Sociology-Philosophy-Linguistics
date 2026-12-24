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

  // ../tmp/pf-build-phaser-shim-kAZGpw/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-kAZGpw/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "cognitive_stage_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndUnlock() {
      await this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load({
          bgm: "assets/audio/lab_bgm.mp3",
          chime_mastery: "assets/audio/chime_mastery.wav",
          pour_water: "assets/audio/pour_water.wav",
          cloth_whoosh: "assets/audio/cloth_whoosh.wav",
          scale_clink: "assets/audio/scale_clink.wav",
          ui_click: "assets/audio/ui_click.wav",
          ui_slider: "assets/audio/ui_slider.wav",
          upgrade_unlock: "assets/audio/upgrade_unlock.wav",
          gentle_nudge: "assets/audio/gentle_nudge.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      const next = this.manager.toggleMute();
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/data/curriculum.ts
  var STAGES = [
    {
      id: "sensorimotor",
      name: "Sensorimotor",
      shortName: "Sensorimotor",
      ageLabel: "0\u20132 yrs",
      minAge: 0,
      maxAge: 2,
      colorHex: "#e86f51",
      colorInt: 15232849,
      summary: "Babies explore through touch, sight, and movement, discovering that hidden objects still exist."
    },
    {
      id: "preoperational",
      name: "Preoperational",
      shortName: "Preoperational",
      ageLabel: "2\u20137 yrs",
      minAge: 2,
      maxAge: 7,
      colorHex: "#e9a825",
      colorInt: 15312933,
      summary: "Young kids use imagination and words, but focus on one striking visual trait\u2014like height over volume."
    },
    {
      id: "concrete",
      name: "Concrete Operational",
      shortName: "Concrete Op.",
      ageLabel: "7\u201311 yrs",
      minAge: 7,
      maxAge: 11,
      colorHex: "#4a9d76",
      colorInt: 4889974,
      summary: "Kids reason logically about real, hands-on objects, mastering conservation and another person\u2019s perspective."
    },
    {
      id: "formal",
      name: "Formal Operational",
      shortName: "Formal Op.",
      ageLabel: "12+ yrs",
      minAge: 11,
      maxAge: 15,
      colorHex: "#3d8fd6",
      colorInt: 4034518,
      summary: "Teens test abstract \u201Cwhat-if\u201D hypotheses systematically, isolating variables like weight and distance."
    }
  ];
  function ageToStage(ageYears) {
    if (ageYears <= 2) return "sensorimotor";
    if (ageYears <= 7) return "preoperational";
    if (ageYears <= 11) return "concrete";
    return "formal";
  }
  function getStageInfo(id) {
    return STAGES.find((s) => s.id === id) ?? STAGES[0];
  }
  var SCAFFOLDING_LEVELS = [
    {
      level: 1,
      label: "Minimal Prompt",
      shortLabel: "Minimal",
      description: "Step back and ask one open-ended question."
    },
    {
      level: 2,
      label: "Visual Cue",
      shortLabel: "Visual Cue",
      description: "Point out a helpful visual clue or comparison."
    },
    {
      level: 3,
      label: "Guided Steps",
      shortLabel: "Guided",
      description: "Walk through the puzzle together step by step."
    },
    {
      level: 4,
      label: "Full Demo",
      shortLabel: "Full Demo",
      description: "Model the full solution hands-on before they try."
    }
  ];
  var CONCEPTS = {
    zpd: {
      id: "zpd",
      title: "Zone of Proximal Development (ZPD) & Scaffolding",
      subtitle: "Finding the \u201CJust-Right\u201D Challenge",
      plainExplanation: "Psychologist Lev Vygotsky described the Zone of Proximal Development (ZPD) as the sweet spot between what a learner can already do alone and what is still too hard. Scaffolding is the temporary coaching you adjust\u2014too much help causes boredom, while too little causes frustration!",
      realWorldTip: "At home or in class: Start with a small hint instead of giving away the answer. As a child grows confident, fade your hints away like training wheels."
    },
    conservation: {
      id: "conservation",
      title: "Conservation of Liquid",
      subtitle: "Same Amount, Different Shape",
      plainExplanation: "Conservation is realizing that an amount stays the same even when its container changes shape. A 4-year-old in the Preoperational stage often thinks a tall, skinny glass holds \u201Cmore\u201D water because the water level rises higher!",
      realWorldTip: "Try pouring the same cup of juice into a wide bowl and a tall cup in the kitchen, then pouring it back together to help kids discover that nothing was added or lost."
    },
    object_permanence: {
      id: "object_permanence",
      title: "Object Permanence",
      subtitle: "Out of Sight, Still There!",
      plainExplanation: "In the Sensorimotor stage (0\u20132 yrs), infants gradually learn that toys and people keep existing even when hidden under a blanket. Early on, hiding a toy makes it seem gone\u2014which is why peek-a-boo is so magical!",
      realWorldTip: "Play gentle hide-and-find games with a cup or soft cloth. Letting a baby see a corner of the toy peeking out is a classic way to scaffold object permanence."
    },
    theory_of_mind: {
      id: "theory_of_mind",
      title: "Theory of Mind",
      subtitle: "Seeing Through Someone Else\u2019s Eyes",
      plainExplanation: "Theory of Mind is understanding that other people have their own thoughts and beliefs\u2014which can differ from what you know! Around ages 4 to 7, children shift from assuming everyone knows what they saw to predicting what a friend falsely believes.",
      realWorldTip: "When reading storybooks together, pause and ask: \u201CWhat does this character think happened?\u201D It builds empathy and perspective-taking skills."
    },
    hypothetical_logic: {
      id: "hypothetical_logic",
      title: "Hypothetical-Deductive Reasoning",
      subtitle: "Testing One Variable at a Time",
      plainExplanation: "In the Formal Operational stage (12+ yrs), learners can imagine \u201Cwhat-if\u201D scenarios and design fair experiments\u2014like changing only the weight OR only the distance on a balance scale to discover the rule (Weight \xD7 Distance).",
      realWorldTip: "In science fairs, cooking, or debugging code, practice changing just one ingredient or setting at a time so you can tell which change actually caused the result."
    }
  };
  var UPGRADES = [
    {
      id: "beaker_markings",
      name: "Graduated Beaker Markings",
      cost: 40,
      icon: "\u{1F9EA}",
      description: "Adds crisp mL measurement lines and matching volume labels to Conservation beakers.",
      bonusTag: "+15 pts on Conservation"
    },
    {
      id: "zpd_meter",
      name: "ZPD Sweet-Spot Meter",
      cost: 50,
      icon: "\u{1F3AF}",
      description: "Highlights the learner\u2019s Zone of Proximal Development range right on the Scaffolding bar.",
      bonusTag: "Shows ZPD Guide"
    },
    {
      id: "xray_cloth",
      name: "Transparent X-Ray Cloth",
      cost: 60,
      icon: "\u{1F50D}",
      description: "Reveals a soft dashed silhouette of the hidden toy during Object Permanence demos.",
      bonusTag: "+15 pts on Permanence"
    },
    {
      id: "thought_lens",
      name: "Perspective Thought Lens",
      cost: 75,
      icon: "\u{1F4A1}",
      description: "Displays Sam\u2019s belief cloud in Theory of Mind & Torque equations on the Balance Scale.",
      bonusTag: "+20 pts on Perspective/Logic"
    }
  ];
  var CASES = [
    {
      id: "case_1_maya_conservation",
      studentName: "Maya",
      ageLabel: "4 years old",
      ageYears: 4,
      spriteKey: "student_preschool",
      demoType: "conservation",
      demoButtonLabel: "Pour Water",
      targetStage: "preoperational",
      zpdMin: 3,
      zpdMax: 3,
      introConcept: "conservation",
      observationClue: "Watches the tall glass fill up and gasps: \u201CWhoa, now it has MORE water!\u201D Needs guided step-by-step comparison.",
      demoReactionPre: "\u201CBoth wide beakers match! Let\u2019s see what happens when we pour...\u201D",
      demoReactionPost: "\u201CHey! The tall skinny glass is way higher\u2014so it must have MORE!\u201D",
      thoughtLensText: "Maya focuses only on height, not width.",
      masteryInsight: "Great calibration! At age 4 (Preoperational), Maya focuses on height. Guided step-by-step pouring back and forth keeps her right in her ZPD.",
      basePoints: 45,
      demoVariant: "novice"
    },
    {
      id: "case_2_milo_permanence",
      studentName: "Baby Milo",
      ageLabel: "7 months old",
      ageYears: 1,
      spriteKey: "student_infant",
      demoType: "object_permanence",
      demoButtonLabel: "Hide Toy",
      targetStage: "sensorimotor",
      zpdMin: 4,
      zpdMax: 4,
      introConcept: "object_permanence",
      observationClue: "Reaches for the wooden duck when visible, but blinks in surprise the moment the cloth covers it. Needs a full hands-on demo!",
      demoReactionPre: "\u201COoh! Yellow ducky!\u201D (Milo reaches eagerly)",
      demoReactionPost: "\u201CHuh? Where did ducky go?\u201D (Looks away puzzled)",
      thoughtLensText: "To Milo, hidden = vanished!",
      masteryInsight: "Spot on! At 7 months (Sensorimotor), Milo is just beginning Object Permanence\u2014a warm Full Demo of lifting the cloth unlocks his curiosity.",
      basePoints: 45,
      demoVariant: "novice"
    },
    {
      id: "case_3_leo_conservation",
      studentName: "Leo",
      ageLabel: "9 years old",
      ageYears: 9,
      spriteKey: "student_elementary",
      demoType: "conservation",
      demoButtonLabel: "Pour Water",
      targetStage: "concrete",
      zpdMin: 1,
      zpdMax: 2,
      introConcept: "zpd",
      observationClue: "Already understands equal volume! If you over-explain with a full demo, Leo gets bored. Give just a Minimal Prompt or Visual Cue.",
      demoReactionPre: "\u201CEasy\u2014those two wide beakers hold the exact same amount.\u201D",
      demoReactionPost: "\u201CStill the same water! It\u2019s taller, sure, but the glass is skinnier.\u201D",
      thoughtLensText: "Leo mentally reverses the pour!",
      masteryInsight: "Well calibrated! In Concrete Operational (7\u201311 yrs), Leo already grasps conservation\u2014stepping back to light scaffolding prevents boredom.",
      basePoints: 50,
      demoVariant: "mastery"
    },
    {
      id: "case_4_maya_tom",
      studentName: "Maya",
      ageLabel: "4 years old",
      ageYears: 4,
      spriteKey: "student_preschool",
      demoType: "theory_of_mind",
      demoButtonLabel: "Run Swap",
      targetStage: "preoperational",
      zpdMin: 3,
      zpdMax: 3,
      introConcept: "theory_of_mind",
      observationClue: "Sees the marble move while Sam is away, and assumes Sam will look in the new Yellow Box. Needs Guided Steps to imagine Sam\u2019s view.",
      demoReactionPre: "\u201CSam put the red marble in the Blue Box before leaving!\u201D",
      demoReactionPost: "\u201CSam will open the Yellow Box\u2014because that\u2019s where it is now!\u201D",
      thoughtLensText: "Sam never saw the swap\u2014he still thinks Blue Box!",
      masteryInsight: "Awesome! Preoperational learners are still building Theory of Mind. Walking through what Sam saw vs. missed keeps Maya in her ZPD.",
      basePoints: 55,
      demoVariant: "novice"
    },
    {
      id: "case_5_zoe_balance",
      studentName: "Zoe",
      ageLabel: "14 years old",
      ageYears: 14,
      spriteKey: "student_teen",
      demoType: "balance_scale",
      demoButtonLabel: "Test Scale",
      targetStage: "formal",
      zpdMin: 1,
      zpdMax: 2,
      introConcept: "hypothetical_logic",
      observationClue: "Systematically tests weight \xD7 distance on the balance beam. Needs only a Minimal Prompt or Visual Cue\u2014heavy hand-holding bores her!",
      demoReactionPre: "\u201CLet\u2019s isolate one variable: 2 weights at peg 3 vs. 3 weights at peg 2.\u201D",
      demoReactionPost: "\u201CBalanced! 2 \xD7 3 = 6 and 3 \xD7 2 = 6. Torque rules hold!\u201D",
      thoughtLensText: "Left Torque (2\xD73=6) = Right Torque (3\xD72=6)",
      masteryInsight: "Brilliant! Formal Operational teens thrive on independent hypothesis testing with light scaffolding.",
      basePoints: 60,
      demoVariant: "mastery"
    },
    {
      id: "case_6_milo_peekaboo",
      studentName: "Baby Milo",
      ageLabel: "16 months old",
      ageYears: 1.5,
      spriteKey: "student_infant",
      demoType: "object_permanence",
      demoButtonLabel: "Hide Toy",
      targetStage: "sensorimotor",
      zpdMin: 2,
      zpdMax: 3,
      introConcept: "object_permanence",
      observationClue: "Milo is older now! He watches the cloth closely and tries to tug it off\u2014a Visual Cue or Guided Step keeps him engaged without taking over.",
      demoReactionPre: "\u201CDucky!\u201D (Milo watches your hands carefully)",
      demoReactionPost: "\u201CPeek-a-boo!\u201D (Milo reaches right for the lump under the cloth!)",
      thoughtLensText: "Milo remembers the duck is still under the cloth!",
      masteryInsight: "Nice adjustment! As Milo grows within Sensorimotor, reducing scaffolding from Full Demo to a Visual Cue matches his expanding ZPD.",
      basePoints: 55,
      demoVariant: "developing"
    },
    {
      id: "case_7_leo_tom",
      studentName: "Leo",
      ageLabel: "9 years old",
      ageYears: 9,
      spriteKey: "student_elementary",
      demoType: "theory_of_mind",
      demoButtonLabel: "Run Swap",
      targetStage: "concrete",
      zpdMin: 1,
      zpdMax: 2,
      introConcept: "theory_of_mind",
      observationClue: "Quickly tracks what Sam saw before leaving the room. Give a Minimal Prompt or Visual Cue so he can explain his reasoning independently!",
      demoReactionPre: "\u201CSam saw the marble go in the Blue Box, then stepped out...\u201D",
      demoReactionPost: "\u201CSam will check the Blue Box! He wasn\u2019t here when it moved.\u201D",
      thoughtLensText: "Leo separates his knowledge from Sam\u2019s belief.",
      masteryInsight: "Excellent! Concrete Operational learners grasp false-belief perspectives readily\u2014light scaffolding lets Leo shine.",
      basePoints: 60,
      demoVariant: "mastery"
    },
    {
      id: "case_8_zoe_challenge",
      studentName: "Zoe",
      ageLabel: "15 years old",
      ageYears: 15,
      spriteKey: "student_teen",
      demoType: "balance_scale",
      demoButtonLabel: "Test Scale",
      targetStage: "formal",
      zpdMin: 1,
      zpdMax: 1,
      introConcept: "hypothetical_logic",
      observationClue: "Capstone challenge! Zoe wants to design her own multi-weight torque proof completely solo\u2014only a Minimal Prompt stays in her ZPD.",
      demoReactionPre: "\u201CGive me a tough unbalanced setup\u2014I\u2019ll predict the exact peg to level it.\u201D",
      demoReactionPost: "\u201C4 \xD7 2 = 8 on the left, so 2 weights at peg 4 balances it cleanly!\u201D",
      thoughtLensText: "Left (4\xD72=8) = Right (2\xD74=8) \u2014 Systematic Proof!",
      masteryInsight: "Master Educator! You calibrated Zoe\u2019s Formal Operational capstone with Minimal Prompt scaffolding\u2014pure ZPD mastery!",
      basePoints: 75,
      demoVariant: "mastery"
    }
  ];

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    bgImage;
    tableOverlay;
    dustGraphics;
    studentSprite;
    thoughtGraphics;
    thoughtStatusText;
    thoughtQuoteText;
    demoGraphics;
    demoLabelA;
    demoLabelB;
    demoHitZone;
    waveGraphics;
    floatingPointsText;
    activeCase = null;
    titleMode = true;
    selectedStage = "preoperational";
    scaffolding = 2;
    zpdState = "zpd";
    upgrades = /* @__PURE__ */ new Set();
    demoPlaying = false;
    demoPlayed = false;
    demoProgress = 0;
    // 0 to 1
    elapsedTime = 0;
    studentBaseY = 0;
    studentBaseScale = 0.55;
    studentHopOffset = 0;
    expressionFrame = 0;
    // Layout anchors
    studentX = 360;
    studentY = 380;
    apparatusX = 760;
    apparatusY = 420;
    apparatusScale = 1;
    thoughtX = 360;
    thoughtY = 170;
    waveRings = [];
    sparkles = [];
    dustMotes = [];
    onTableDemoClick;
    onReadyCallback;
    constructor() {
      super({ key: "LabScene" });
    }
    setCallbacks(cbs) {
      this.onTableDemoClick = cbs.onTableDemoClick;
      this.onReadyCallback = cbs.onReady;
    }
    preload() {
      this.load.image("classroom_bg", "assets/backgrounds/classroom_bg.png");
      this.load.spritesheet("student_infant", "assets/sprites/student_infant_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("student_preschool", "assets/sprites/student_preschool_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("student_elementary", "assets/sprites/student_elementary_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("student_teen", "assets/sprites/student_teen_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.elapsedTime = 0;
      this.demoPlaying = false;
      this.demoPlayed = false;
      this.demoProgress = 0;
      this.waveRings = [];
      this.sparkles = [];
      this.dustMotes = Array.from({ length: 18 }, (_, i) => ({
        nx: (i * 0.067 + 0.05) % 0.92,
        ny: (i * 0.113 + 0.08) % 0.65,
        radius: 2 + i % 3 * 1.3,
        speed: 0.25 + i % 4 * 0.12,
        phase: i * 1.1
      }));
      this.bgImage = this.add.image(0, 0, "classroom_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.dustGraphics = this.add.graphics().setDepth(2);
      this.studentSprite = this.add.sprite(0, 0, "student_preschool", 0).setOrigin(0.5, 0.98).setDepth(4);
      this.tableOverlay = this.add.graphics().setDepth(6);
      this.demoGraphics = this.add.graphics().setDepth(8);
      this.demoLabelA = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#3c2614",
        backgroundColor: "#fff9ec",
        padding: { x: 7, y: 3 }
      }).setOrigin(0.5).setDepth(9).setVisible(false);
      this.demoLabelB = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#1b5e3d",
        backgroundColor: "#e7f9ef",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5).setDepth(9).setVisible(false);
      this.demoHitZone = this.add.zone(0, 0, 260, 200).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });
      this.demoHitZone.on("pointerdown", () => {
        this.onTableDemoClick?.();
      });
      this.thoughtGraphics = this.add.graphics().setDepth(12);
      this.thoughtStatusText = this.add.text(0, 0, "Observing...", {
        fontFamily: "LilitaOne, VarelaRound, sans-serif",
        fontSize: "16px",
        color: "#3c2614",
        align: "center"
      }).setOrigin(0.5).setDepth(13);
      this.thoughtQuoteText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "12.5px",
        color: "#5a381e",
        align: "center",
        wordWrap: { width: 210 }
      }).setOrigin(0.5).setDepth(13);
      this.waveGraphics = this.add.graphics().setDepth(15);
      this.floatingPointsText = this.add.text(0, 0, "", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "28px",
        color: "#1f7a53",
        stroke: "#fffdf7",
        strokeThickness: 6
      }).setOrigin(0.5).setDepth(16).setAlpha(0);
      const onResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.layout(this.scale.width, this.scale.height);
      this.onReadyCallback?.();
    }
    getExpressionFrame() {
      return this.expressionFrame;
    }
    loadCase(learnerCase, selectedStage, scaffolding, upgrades) {
      this.activeCase = learnerCase;
      this.selectedStage = selectedStage;
      this.scaffolding = scaffolding;
      this.upgrades = new Set(upgrades);
      this.demoPlaying = false;
      this.demoPlayed = false;
      this.demoProgress = 0;
      this.studentHopOffset = 0;
      if (this.studentSprite) {
        this.studentSprite.setTexture(learnerCase.spriteKey, 0);
        this.expressionFrame = 0;
      }
      this.updateLivePreview(selectedStage, scaffolding, false);
      this.layout(this.scale.width, this.scale.height);
    }
    setTitleMode(isTitle) {
      this.titleMode = isTitle;
      if (isTitle && this.studentSprite) {
        this.studentSprite.setFrame(0);
      }
    }
    setUpgrades(upgrades) {
      this.upgrades = new Set(upgrades);
    }
    updateLivePreview(selectedStage, scaffolding, mastered) {
      this.selectedStage = selectedStage;
      this.scaffolding = scaffolding;
      if (!this.activeCase) return;
      if (this.titleMode) {
        this.zpdState = "zpd";
        this.expressionFrame = 0;
      } else if (mastered) {
        this.zpdState = "mastered";
        this.expressionFrame = 2;
      } else if (scaffolding < this.activeCase.zpdMin) {
        this.zpdState = "frustrated";
        this.expressionFrame = 1;
      } else if (scaffolding > this.activeCase.zpdMax) {
        this.zpdState = "bored";
        this.expressionFrame = 3;
      } else {
        this.zpdState = "zpd";
        this.expressionFrame = 0;
      }
      if (this.studentSprite && this.studentSprite.texture.key === this.activeCase.spriteKey) {
        this.studentSprite.setFrame(this.expressionFrame);
      }
    }
    triggerDemo() {
      this.demoPlaying = true;
      this.demoPlayed = false;
      this.demoProgress = 0;
    }
    triggerMasteryWave(pointsAwarded) {
      this.zpdState = "mastered";
      this.expressionFrame = 2;
      if (this.studentSprite) {
        this.studentSprite.setFrame(2);
      }
      const cx = (this.studentX + this.apparatusX) * 0.5;
      const cy = this.studentY - 70;
      const colors = [16765286, 4889974, 4034518, 16032353];
      const maxR = Math.max(this.scale.width, this.scale.height) * 0.58;
      for (let i = 0; i < 4; i++) {
        this.waveRings.push({
          x: cx,
          y: cy,
          radius: 14 + i * 24,
          maxRadius: maxR,
          alpha: 0.92 - i * 0.14,
          color: colors[i % colors.length],
          lineWidth: 7 - i
        });
      }
      for (let i = 0; i < 22; i++) {
        const angle = Math.PI * 2 * i / 22 + i % 3 * 0.12;
        const speed = 110 + i % 5 * 42;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 5 + i % 4 * 2,
          alpha: 1,
          color: colors[i % colors.length],
          life: 0,
          maxLife: 1.05 + i % 3 * 0.25
        });
      }
      this.floatingPointsText.setText(`+${pointsAwarded} Research Pts!`).setPosition(cx, cy - 30).setAlpha(1).setScale(0.85);
      this.tweens.add({
        targets: this.floatingPointsText,
        y: cy - 115,
        alpha: 0,
        scale: 1.15,
        duration: 1350,
        ease: "Cubic.easeOut"
      });
      this.studentHopOffset = -18;
    }
    /** Deterministic simulation step used both by Phaser update and window.game.sim() */
    stepSimulation(dtSec) {
      this.elapsedTime += dtSec;
      if (this.demoPlaying) {
        this.demoProgress = Math.min(1, this.demoProgress + dtSec * 0.62);
        if (this.demoProgress >= 1) {
          this.demoPlaying = false;
          this.demoPlayed = true;
        }
      }
      if (this.studentHopOffset < 0) {
        this.studentHopOffset = Math.min(0, this.studentHopOffset + dtSec * 48);
      }
      for (let i = this.waveRings.length - 1; i >= 0; i--) {
        const ring = this.waveRings[i];
        ring.radius += dtSec * 420;
        ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius);
        if (ring.alpha <= 0.01) {
          this.waveRings.splice(i, 1);
        }
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.life += dtSec;
        s.x += s.vx * dtSec;
        s.y += s.vy * dtSec;
        s.vy += 120 * dtSec;
        s.alpha = Math.max(0, 1 - s.life / s.maxLife);
        if (s.life >= s.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dtSec);
      if (this.studentSprite) {
        const breathe = Math.sin(this.elapsedTime * 2.4) * 2.5;
        this.studentSprite.setY(this.studentBaseY + breathe + this.studentHopOffset);
      }
      this.drawDustMotes();
      this.drawThoughtBubble();
      this.drawApparatus();
      this.drawMasteryWaves();
    }
    layout(width, height) {
      if (!this.bgImage) return;
      const isPortrait = height > width * 1.05;
      const isShortLandscape = height < 460 && !isPortrait;
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width * 0.5, height * 0.45).setScale(bgScale);
      const dockReserve = isPortrait ? Math.min(height * 0.49, 415) : isShortLandscape ? Math.min(height * 0.42, 165) : Math.min(height * 0.34, 245);
      const topReserve = isPortrait ? 104 : isShortLandscape ? 46 : 64;
      const stageH = Math.max(180, height - dockReserve - topReserve);
      const tableY = topReserve + stageH * 0.88;
      if (isPortrait) {
        this.studentX = width * 0.27;
        this.apparatusX = width * 0.72;
        this.studentBaseScale = import_phaser.default.Math.Clamp(width * 0.38 / 512, 0.26, 0.44);
        this.apparatusScale = import_phaser.default.Math.Clamp(width / 640, 0.56, 0.78);
      } else {
        this.studentX = width * 0.33;
        this.apparatusX = width * 0.67;
        this.studentBaseScale = import_phaser.default.Math.Clamp(stageH * 0.68 / 512, 0.3, 0.64);
        this.apparatusScale = import_phaser.default.Math.Clamp(stageH / 380, 0.66, 1.12);
      }
      this.studentY = tableY + 8;
      this.studentBaseY = this.studentY;
      this.apparatusY = tableY;
      this.studentSprite.setPosition(this.studentX, this.studentBaseY).setScale(this.studentBaseScale);
      const headTop = this.studentBaseY - 340 * this.studentBaseScale;
      this.thoughtX = import_phaser.default.Math.Clamp(this.studentX + (isPortrait ? 18 : 26), 118, width - 118);
      this.thoughtY = Math.max(topReserve + 48, headTop - (isShortLandscape ? 26 : 44));
      this.demoHitZone.setPosition(this.apparatusX, this.apparatusY - 60 * this.apparatusScale).setSize(250 * this.apparatusScale, 180 * this.apparatusScale);
      this.tableOverlay.clear();
      const tableTopH = 26;
      this.tableOverlay.fillStyle(15055227, 1);
      this.tableOverlay.fillRect(0, tableY, width, height - tableY);
      this.tableOverlay.fillStyle(13868120, 1);
      this.tableOverlay.fillRect(0, tableY + tableTopH, width, height - tableY - tableTopH);
      this.tableOverlay.lineStyle(3.5, 5912606, 1);
      this.tableOverlay.lineBetween(0, tableY, width, tableY);
      this.tableOverlay.lineStyle(2, 9394988, 0.5);
      this.tableOverlay.lineBetween(0, tableY + tableTopH, width, tableY + tableTopH);
    }
    drawDustMotes() {
      const g = this.dustGraphics;
      g.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.dustMotes) {
        const x = m.nx * w + Math.sin(this.elapsedTime * m.speed + m.phase) * 14;
        const y = m.ny * h + Math.cos(this.elapsedTime * m.speed * 0.8 + m.phase) * 10;
        const alpha = 0.16 + 0.14 * Math.sin(this.elapsedTime * 1.4 + m.phase);
        g.fillStyle(16774600, alpha);
        g.fillCircle(x, y, m.radius);
      }
    }
    drawThoughtBubble() {
      const g = this.thoughtGraphics;
      g.clear();
      if (!this.activeCase || this.titleMode) {
        this.thoughtStatusText.setVisible(false);
        this.thoughtQuoteText.setVisible(false);
        return;
      }
      this.thoughtStatusText.setVisible(true);
      const bx = this.thoughtX;
      const by = this.thoughtY;
      const hasLens = this.upgrades.has("thought_lens");
      const bw = Math.min(238, this.scale.width * 0.52);
      const bh = hasLens ? 84 : 62;
      g.fillStyle(16776695, 0.96);
      g.lineStyle(2.5, 5912606, 1);
      g.fillCircle(bx - 24, by + bh * 0.5 + 14, 7);
      g.strokeCircle(bx - 24, by + bh * 0.5 + 14, 7);
      g.fillCircle(bx - 36, by + bh * 0.5 + 28, 4.5);
      g.strokeCircle(bx - 36, by + bh * 0.5 + 28, 4.5);
      const borderCol = this.zpdState === "mastered" ? 2523734 : this.zpdState === "zpd" ? 4889974 : this.zpdState === "frustrated" ? 14245699 : 12751657;
      g.fillStyle(16776695, 0.97);
      g.lineStyle(3, borderCol, 1);
      g.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 22);
      g.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 22);
      const stageOrder = ["sensorimotor", "preoperational", "concrete", "formal"];
      const activeIdx = stageOrder.indexOf(this.selectedStage);
      const pipSpacing = 24;
      const startX = bx - (stageOrder.length - 1) * pipSpacing / 2;
      const pipY = by - bh / 2 + 16;
      stageOrder.forEach((stId, idx) => {
        const info = getStageInfo(stId);
        const isLit = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        const r = isCurrent ? 7.5 : 5.5;
        g.fillStyle(isLit ? info.colorInt : 15063232, 1);
        g.fillCircle(startX + idx * pipSpacing, pipY, r);
        g.lineStyle(2, 5912606, isLit ? 0.95 : 0.35);
        g.strokeCircle(startX + idx * pipSpacing, pipY, r);
      });
      const statusLabel = this.zpdState === "mastered" ? "Eureka! Mastered!" : this.zpdState === "zpd" ? "In the ZPD Sweet Spot" : this.zpdState === "frustrated" ? "Frustrated (Needs Help)" : "Bored (Too Easy)";
      this.thoughtStatusText.setText(statusLabel).setColor(
        this.zpdState === "mastered" || this.zpdState === "zpd" ? "#1d6b47" : this.zpdState === "frustrated" ? "#b84327" : "#946812"
      ).setPosition(bx, pipY + 21);
      if (hasLens) {
        this.thoughtQuoteText.setText(`Lens: ${this.activeCase.thoughtLensText}`).setWordWrapWidth(bw - 18).setPosition(bx, pipY + 46).setVisible(true);
      } else {
        this.thoughtQuoteText.setVisible(false);
      }
    }
    drawApparatus() {
      const g = this.demoGraphics;
      g.clear();
      this.demoLabelA.setVisible(false);
      this.demoLabelB.setVisible(false);
      if (!this.activeCase) return;
      switch (this.activeCase.demoType) {
        case "conservation":
          this.drawConservationBeakers(g);
          break;
        case "object_permanence":
          this.drawObjectPermanence(g);
          break;
        case "theory_of_mind":
          this.drawTheoryOfMind(g);
          break;
        case "balance_scale":
          this.drawBalanceScale(g);
          break;
      }
    }
    drawConservationBeakers(g) {
      const cx = this.apparatusX;
      const baseY = this.apparatusY + 12;
      const s = this.apparatusScale;
      const p = this.demoProgress;
      const hasMarkings = this.upgrades.has("beaker_markings");
      const pourFrac = import_phaser.default.Math.Clamp((p - 0.18) / 0.66, 0, 1);
      const liftFrac = p < 0.18 ? p / 0.18 : p > 0.84 ? 1 - (p - 0.84) / 0.16 : 1;
      const refX = cx - 96 * s;
      this.drawGlassVessel(g, refX, baseY, 64 * s, 72 * s, 0.68, hasMarkings, s);
      const wideX = cx - 8 * s + liftFrac * 24 * s;
      const wideY = baseY - liftFrac * 78 * s;
      const wideFill = 0.68 * (1 - pourFrac);
      this.drawGlassVessel(g, wideX, wideY, 64 * s, 72 * s, wideFill, hasMarkings, s, liftFrac * 0.42);
      const tallX = cx + 82 * s;
      const tallFill = 0.88 * pourFrac;
      this.drawGlassVessel(g, tallX, baseY, 34 * s, 128 * s, tallFill, hasMarkings, s);
      if (p > 0.2 && p < 0.84) {
        const startX = wideX + 26 * s;
        const startY = wideY - 58 * s;
        const endX = tallX;
        const endY = baseY - 8 * s - tallFill * (116 * s);
        g.lineStyle(6 * s, 5030128, 0.88);
        g.beginPath();
        g.moveTo(startX, startY);
        g.lineTo(endX, endY);
        g.strokePath();
        const bubblePhase = this.elapsedTime * 8;
        g.fillStyle(14481151, 0.9);
        for (let i = 0; i < 4; i++) {
          const bx = tallX + Math.sin(bubblePhase + i * 1.7) * 8 * s;
          const by = endY + (i * 11 + bubblePhase * 6) % 24 * s;
          if (by < baseY - 6 * s) {
            g.fillCircle(bx, by, 2.5 * s);
          }
        }
      }
      if (hasMarkings) {
        this.demoLabelA.setText("250 mL").setPosition(refX, baseY + 18 * s).setVisible(true);
        this.demoLabelB.setText(pourFrac > 0.85 ? "Still 250 mL!" : `${Math.round(250 * pourFrac)} mL`).setPosition(tallX, baseY + 18 * s).setVisible(true);
      } else if (this.demoPlayed || pourFrac > 0.85) {
        this.demoLabelA.setText("Same Water?").setPosition(cx + 38 * s, baseY + 18 * s).setVisible(true);
      }
    }
    drawGlassVessel(g, cx, bottomY, w, h, fillRatio, showMarkings, s, tilt = 0) {
      const left = cx - w / 2;
      const top = bottomY - h;
      const tiltDx = Math.sin(tilt) * 14 * s;
      g.fillStyle(16777215, 0.42);
      g.fillRoundedRect(left + tiltDx * 0.4, top, w, h, 8 * s);
      if (fillRatio > 0.01) {
        const liqH = Math.max(4 * s, (h - 10 * s) * fillRatio);
        const liqTop = bottomY - 4 * s - liqH;
        g.fillStyle(4699627, 0.86);
        g.fillRoundedRect(left + 4 * s + tiltDx * 0.3, liqTop, w - 8 * s, liqH, 5 * s);
        g.fillStyle(10216191, 0.9);
        g.fillEllipse(cx + tiltDx * 0.3, liqTop + 2 * s, w - 10 * s, 6 * s);
      }
      if (showMarkings) {
        g.lineStyle(1.6, 3941908, 0.72);
        for (let i = 1; i <= 3; i++) {
          const my = bottomY - h * 0.24 * i;
          g.lineBetween(left + 4 * s, my, left + w * 0.42, my);
        }
      }
      g.lineStyle(3, 5912606, 1);
      g.strokeRoundedRect(left + tiltDx * 0.4, top, w, h, 8 * s);
      g.lineStyle(2, 16777215, 0.7);
      g.lineBetween(left + 6 * s + tiltDx * 0.4, top + 6 * s, left + 6 * s + tiltDx * 0.4, bottomY - 10 * s);
    }
    drawObjectPermanence(g) {
      const cx = this.apparatusX;
      const baseY = this.apparatusY + 10;
      const s = this.apparatusScale;
      const p = this.demoProgress;
      const hasXray = this.upgrades.has("xray_cloth");
      const coverFrac = import_phaser.default.Math.Clamp(p / 0.65, 0, 1);
      const peekLift = this.activeCase?.demoVariant === "developing" && p > 0.72 ? Math.sin((p - 0.72) / 0.28 * Math.PI) * 28 * s : 0;
      g.fillStyle(15913881, 1);
      g.lineStyle(2.5, 5912606, 1);
      g.fillEllipse(cx, baseY + 2 * s, 118 * s, 26 * s);
      g.strokeEllipse(cx, baseY + 2 * s, 118 * s, 26 * s);
      const drawDuck = (alpha) => {
        g.fillStyle(16765516, alpha);
        g.lineStyle(3, 5912606, alpha);
        g.fillEllipse(cx, baseY - 22 * s, 56 * s, 40 * s);
        g.strokeEllipse(cx, baseY - 22 * s, 56 * s, 40 * s);
        g.fillCircle(cx - 18 * s, baseY - 48 * s, 20 * s);
        g.strokeCircle(cx - 18 * s, baseY - 48 * s, 20 * s);
        g.fillStyle(15891778, alpha);
        g.fillTriangle(
          cx - 35 * s,
          baseY - 50 * s,
          cx - 48 * s,
          baseY - 44 * s,
          cx - 34 * s,
          baseY - 39 * s
        );
        g.strokeTriangle(
          cx - 35 * s,
          baseY - 50 * s,
          cx - 48 * s,
          baseY - 44 * s,
          cx - 34 * s,
          baseY - 39 * s
        );
        g.fillStyle(3941908, alpha);
        g.fillCircle(cx - 22 * s, baseY - 52 * s, 3.5 * s);
      };
      if (coverFrac < 0.85 || hasXray) {
        drawDuck(1);
      }
      const clothX = import_phaser.default.Math.Linear(cx + 115 * s, cx, coverFrac);
      const clothY = baseY - 42 * s - Math.sin(coverFrac * Math.PI) * 34 * s - peekLift;
      const clothAlpha = hasXray && coverFrac > 0.5 ? 0.45 : 0.97;
      g.fillStyle(8046516, clothAlpha);
      g.lineStyle(3, 5912606, 1);
      g.fillRoundedRect(clothX - 54 * s, clothY - 42 * s, 108 * s, 84 * s, 18 * s);
      g.strokeRoundedRect(clothX - 54 * s, clothY - 42 * s, 108 * s, 84 * s, 18 * s);
      g.lineStyle(2, 16777215, 0.45);
      g.lineBetween(clothX - 36 * s, clothY - 36 * s, clothX - 36 * s, clothY + 36 * s);
      g.lineBetween(clothX, clothY - 36 * s, clothX, clothY + 36 * s);
      g.lineBetween(clothX + 36 * s, clothY - 36 * s, clothX + 36 * s, clothY + 36 * s);
      if (hasXray && coverFrac > 0.5) {
        this.demoLabelB.setText("X-Ray: Still Underneath!").setPosition(cx, baseY + 24 * s).setVisible(true);
      } else if (coverFrac > 0.8) {
        this.demoLabelA.setText(this.activeCase?.demoVariant === "developing" ? "Peek-a-boo!" : "Hidden!").setPosition(cx, baseY + 24 * s).setVisible(true);
      }
    }
    drawTheoryOfMind(g) {
      const cx = this.apparatusX;
      const baseY = this.apparatusY + 10;
      const s = this.apparatusScale;
      const p = this.demoProgress;
      const hasLens = this.upgrades.has("thought_lens");
      const blueX = cx - 64 * s;
      const yellowX = cx + 64 * s;
      const boxW = 68 * s;
      const boxH = 54 * s;
      const samAway = p > 0.15 && p < 0.78;
      const samX = samAway ? cx - 132 * s : cx;
      const samY = baseY - 88 * s;
      g.fillStyle(16173472, 1);
      g.lineStyle(2.5, 5912606, 1);
      g.fillCircle(samX, samY - 18 * s, 16 * s);
      g.strokeCircle(samX, samY - 18 * s, 16 * s);
      g.fillStyle(8153284, 1);
      g.fillRoundedRect(samX - 15 * s, samY - 2 * s, 30 * s, 26 * s, 8 * s);
      g.strokeRoundedRect(samX - 15 * s, samY - 2 * s, 30 * s, 26 * s, 8 * s);
      g.fillStyle(3941908, 1);
      g.fillCircle(samX - 5 * s, samY - 20 * s, 2.2 * s);
      g.fillCircle(samX + 5 * s, samY - 20 * s, 2.2 * s);
      g.fillStyle(4955362, 1);
      g.lineStyle(3, 5912606, 1);
      g.fillRoundedRect(blueX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);
      g.strokeRoundedRect(blueX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);
      g.fillStyle(16041282, 1);
      g.fillRoundedRect(yellowX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);
      g.strokeRoundedRect(yellowX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);
      const swapFrac = import_phaser.default.Math.Clamp((p - 0.3) / 0.42, 0, 1);
      const marbleX = import_phaser.default.Math.Linear(blueX, yellowX, swapFrac);
      const marbleY = baseY - boxH - 12 * s - Math.sin(swapFrac * Math.PI) * 52 * s;
      g.fillStyle(15225418, 1);
      g.lineStyle(2.5, 5912606, 1);
      g.fillCircle(marbleX, marbleY, 11 * s);
      g.strokeCircle(marbleX, marbleY, 11 * s);
      this.demoLabelA.setText(samAway ? "Sam stepped out!" : p >= 0.78 ? "Where will Sam look?" : "Sam sees Blue Box").setPosition(cx, baseY + 20 * s).setVisible(true);
      if (hasLens && p > 0.35) {
        this.demoLabelB.setText("Sam remembers: Blue Box").setPosition(cx, samY - 46 * s).setVisible(true);
      }
    }
    drawBalanceScale(g) {
      const cx = this.apparatusX;
      const baseY = this.apparatusY + 12;
      const s = this.apparatusScale;
      const p = this.demoProgress;
      const hasLens = this.upgrades.has("thought_lens");
      g.fillStyle(13143371, 1);
      g.lineStyle(3, 5912606, 1);
      g.fillRoundedRect(cx - 56 * s, baseY - 14 * s, 112 * s, 16 * s, 6 * s);
      g.strokeRoundedRect(cx - 56 * s, baseY - 14 * s, 112 * s, 16 * s, 6 * s);
      g.fillTriangle(
        cx - 18 * s,
        baseY - 14 * s,
        cx + 18 * s,
        baseY - 14 * s,
        cx,
        baseY - 82 * s
      );
      g.strokeTriangle(
        cx - 18 * s,
        baseY - 14 * s,
        cx + 18 * s,
        baseY - 14 * s,
        cx,
        baseY - 82 * s
      );
      const settleFrac = import_phaser.default.Math.Clamp((p - 0.35) / 0.65, 0, 1);
      const angle = p < 0.35 ? -0.22 * (1 - p / 0.35) + 0.16 * (p / 0.35) : Math.cos(settleFrac * Math.PI * 3) * 0.16 * (1 - settleFrac);
      const pivotY = baseY - 80 * s;
      const halfLen = 112 * s;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      g.lineStyle(9 * s, 13935688, 1);
      g.lineBetween(
        cx - halfLen * cosA,
        pivotY - halfLen * sinA,
        cx + halfLen * cosA,
        pivotY + halfLen * sinA
      );
      g.lineStyle(2.5, 5912606, 1);
      g.strokeCircle(cx, pivotY, 7 * s);
      for (let peg = 1; peg <= 4; peg++) {
        const dist = peg / 4 * (halfLen - 10 * s);
        for (const dir of [-1, 1]) {
          const px = cx + dir * dist * cosA;
          const py = pivotY + dir * dist * sinA;
          g.fillStyle(5912606, 1);
          g.fillCircle(px, py, 3.2 * s);
        }
      }
      const isCapstone = this.activeCase?.id.includes("case_8");
      const leftCount = isCapstone ? 4 : 2;
      const leftPeg = isCapstone ? 2 : 3;
      const rightCount = isCapstone ? 2 : 3;
      const rightPeg = isCapstone ? 4 : 2;
      const dropFrac = import_phaser.default.Math.Clamp(p / 0.35, 0, 1);
      const drawStack = (dir, peg, count, color) => {
        const dist = peg / 4 * (halfLen - 10 * s);
        const px = cx + dir * dist * cosA;
        const py = pivotY + dir * dist * sinA;
        for (let i = 0; i < count; i++) {
          const wy = py + 12 * s + i * 13 * s - (1 - dropFrac) * 28 * s;
          g.fillStyle(color, 1);
          g.lineStyle(2, 5912606, 1);
          g.fillRoundedRect(px - 12 * s, wy, 24 * s, 11 * s, 3 * s);
          g.strokeRoundedRect(px - 12 * s, wy, 24 * s, 11 * s, 3 * s);
        }
      };
      drawStack(-1, leftPeg, leftCount, 15232849);
      drawStack(1, rightPeg, rightCount, 4034518);
      if (hasLens) {
        this.demoLabelB.setText(`${leftCount}\xD7${leftPeg} = ${rightCount}\xD7${rightPeg} (Torque!)`).setPosition(cx, pivotY - 38 * s).setVisible(true);
      } else if (p > 0.85) {
        this.demoLabelA.setText("Balanced!").setPosition(cx, pivotY - 36 * s).setVisible(true);
      }
    }
    drawMasteryWaves() {
      const g = this.waveGraphics;
      g.clear();
      for (const ring of this.waveRings) {
        g.lineStyle(ring.lineWidth, ring.color, ring.alpha);
        g.strokeCircle(ring.x, ring.y, ring.radius);
      }
      for (const s of this.sparkles) {
        g.fillStyle(s.color, s.alpha);
        g.fillCircle(s.x, s.y, s.size);
        g.fillStyle(16777215, s.alpha * 0.8);
        g.fillCircle(s.x, s.y, s.size * 0.45);
      }
    }
  };

  // src/ui/WorkshopUI.ts
  var TUTORIAL_STEPS = [
    {
      title: "Step 1: Observe & Run the Lab Demo",
      body: "Each learner visits your wooden lab table with a classic cognitive puzzle\u2014like pouring water into a tall skinny glass! Tap the blue Demo button (or tap directly on the table props) to watch how they react."
    },
    {
      title: "Step 2: Match Their Stage on the Number Line",
      body: "Slide the Number Line (0\u201315+ yrs) to match the learner\u2019s developmental milestone: Sensorimotor, Preoperational, Concrete Operational, or Formal Operational."
    },
    {
      title: "Step 3: Tune Vygotsky\u2019s Scaffolding (ZPD)",
      body: "Pick the right level of coaching\u2014from Minimal Prompt to Full Demo! Watch the student\u2019s expression & Thought Bubble Pips: too little help frustrates them, too much bores them, and the sweet spot triggers a Conceptual Mastery Wave!"
    }
  ];
  var WorkshopUI = class {
    root;
    actions;
    lastState = null;
    // Persistent DOM references for smooth slider interaction without full re-render flicker
    topHudEl;
    tutorialBannerEl;
    feedbackEl;
    dockEl;
    titleOverlayEl;
    modalOverlayEl;
    constructor(root, actions) {
      this.root = root;
      this.actions = actions;
      this.buildBaseLayout();
    }
    buildBaseLayout() {
      this.root.innerHTML = "";
      this.topHudEl = document.createElement("div");
      this.topHudEl.className = "top-hud";
      this.tutorialBannerEl = document.createElement("div");
      this.tutorialBannerEl.className = "tutorial-banner hidden pointer-auto";
      this.feedbackEl = document.createElement("div");
      this.feedbackEl.className = "feedback-banner hidden";
      const topWrap = document.createElement("div");
      topWrap.style.display = "flex";
      topWrap.style.flexDirection = "column";
      topWrap.style.gap = "4px";
      topWrap.appendChild(this.topHudEl);
      topWrap.appendChild(this.tutorialBannerEl);
      topWrap.appendChild(this.feedbackEl);
      this.dockEl = document.createElement("div");
      this.dockEl.className = "control-dock pointer-auto";
      this.titleOverlayEl = document.createElement("div");
      this.titleOverlayEl.className = "overlay-backdrop title-backdrop";
      this.modalOverlayEl = document.createElement("div");
      this.modalOverlayEl.className = "overlay-backdrop hidden";
      this.root.appendChild(topWrap);
      this.root.appendChild(this.dockEl);
      this.root.appendChild(this.titleOverlayEl);
      this.root.appendChild(this.modalOverlayEl);
    }
    isBlockingModalOpen(state) {
      return state.screen === "gameover" || state.screen === "playing" && (Boolean(state.activeConceptModal) || state.upgradesOpen || state.glossaryOpen);
    }
    render(state) {
      this.lastState = state;
      this.renderTopHud(state);
      this.renderTutorialBanner(state);
      this.renderFeedback(state);
      this.renderDock(state);
      this.renderTitleOverlay(state);
      this.renderModals(state);
    }
    renderTopHud(state) {
      if (state.screen === "title" || this.isBlockingModalOpen(state)) {
        this.topHudEl.style.display = "none";
        return;
      }
      this.topHudEl.style.display = "flex";
      const canAffordAny = UPGRADES.some(
        (u) => !state.unlockedUpgrades.includes(u.id) && state.researchPoints >= u.cost
      );
      this.topHudEl.innerHTML = `
      <div class="hud-group pointer-auto">
        <div class="hud-pill" title="Earned Lab Research Points">
          <span>\u2605</span>
          <span class="font-display" style="font-size:17px;color:#b86b11;">${state.researchPoints}</span>
          <span>pts</span>
        </div>
        <div class="hud-pill">
          <span>Case ${Math.min(state.caseIndex + 1, state.totalCases)} / ${state.totalCases}</span>
          <span style="color:#4a9d76;">\u2022 ${state.masteredCount} Mastered</span>
        </div>
      </div>
      <div class="hud-group pointer-auto">
        <button class="hud-btn accent" id="btn-upgrades" type="button">
          \u{1F9EA} Lab Tools
          ${canAffordAny ? '<span class="badge-dot" aria-label="Upgrade available"></span>' : ""}
        </button>
        <button class="hud-btn" id="btn-glossary" type="button">\u{1F4D6} Concepts</button>
        <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle audio">
          ${state.muted ? "\u{1F507}" : "\u{1F50A}"}
        </button>
      </div>
    `;
      this.topHudEl.querySelector("#btn-upgrades")?.addEventListener("click", () => {
        this.actions.onSetUpgradesOpen(true);
      });
      this.topHudEl.querySelector("#btn-glossary")?.addEventListener("click", () => {
        this.actions.onSetGlossaryOpen(true);
      });
      this.topHudEl.querySelector("#btn-mute")?.addEventListener("click", () => {
        this.actions.onToggleMute();
      });
    }
    renderTutorialBanner(state) {
      if (state.screen !== "playing" || state.tutorialStep < 0 || this.isBlockingModalOpen(state)) {
        this.tutorialBannerEl.classList.add("hidden");
        this.tutorialBannerEl.innerHTML = "";
        return;
      }
      const step = TUTORIAL_STEPS[state.tutorialStep] ?? TUTORIAL_STEPS[0];
      const isLast = state.tutorialStep >= TUTORIAL_STEPS.length - 1;
      this.tutorialBannerEl.classList.remove("hidden");
      this.tutorialBannerEl.innerHTML = `
      <div class="tutorial-banner-copy">
        <span class="tutorial-banner-title">${step.title} (${state.tutorialStep + 1}/${TUTORIAL_STEPS.length})</span>
        <span class="tutorial-banner-body">${step.body}</span>
      </div>
      <div class="tutorial-banner-actions">
        <button type="button" class="action-btn secondary" id="btn-tut-skip">Skip</button>
        <button type="button" class="action-btn" id="btn-tut-next">${isLast ? "Got It!" : "Next \u2192"}</button>
      </div>
    `;
      this.tutorialBannerEl.querySelector("#btn-tut-skip")?.addEventListener("click", () => {
        this.actions.onTutorialComplete();
      });
      this.tutorialBannerEl.querySelector("#btn-tut-next")?.addEventListener("click", () => {
        if (isLast) {
          this.actions.onTutorialComplete();
        } else if (this.lastState) {
          this.render({ ...this.lastState, tutorialStep: state.tutorialStep + 1 });
        }
      });
    }
    renderFeedback(state) {
      if (state.screen !== "playing" || state.feedbackKind === "none" || !state.feedbackText || this.isBlockingModalOpen(state)) {
        this.feedbackEl.className = "feedback-banner hidden";
        this.feedbackEl.textContent = "";
        return;
      }
      this.feedbackEl.className = `feedback-banner ${state.feedbackKind} pointer-auto`;
      this.feedbackEl.textContent = state.feedbackText;
    }
    renderDock(state) {
      if (state.screen !== "playing" || this.isBlockingModalOpen(state)) {
        this.dockEl.style.display = "none";
        return;
      }
      this.dockEl.style.display = "flex";
      const c = state.currentCase;
      const selectedStageId = ageToStage(state.sliderAge);
      const stageInfo = getStageInfo(selectedStageId);
      const hasZpdMeter = state.unlockedUpgrades.includes("zpd_meter");
      const reactionLine = state.demoPlayed ? c.demoReactionPost : c.observationClue;
      const scaffoldButtonsHtml = SCAFFOLDING_LEVELS.map((sc) => {
        const isActive = state.scaffolding === sc.level;
        const isZpd = hasZpdMeter && sc.level >= c.zpdMin && sc.level <= c.zpdMax;
        return `
        <button
          type="button"
          class="scaffold-btn ${isActive ? "active" : ""} ${isZpd ? "zpd-hint" : ""}"
          data-scaffold="${sc.level}"
          title="${sc.description}"
        >
          <span>${sc.level}. ${sc.shortLabel}</span>
        </button>
      `;
      }).join("");
      this.dockEl.innerHTML = `
      <div class="dock-header">
        <div class="student-meta">
          <span class="student-name">${c.studentName}</span>
          <span class="age-tag">${c.ageLabel}</span>
          <span class="clue-text">${reactionLine}</span>
        </div>
        <button type="button" class="action-btn demo-btn" id="btn-run-demo">
          \u25B6 ${c.demoButtonLabel}
        </button>
      </div>

      <div class="dock-controls-grid">
        <div class="control-card">
          <div class="control-label-row">
            <span>Developmental Number Line</span>
            <span class="stage-readout" style="background:${stageInfo.colorHex};color:${stageInfo.id === "preoperational" ? "#3c2614" : "#fff"};">
              ${stageInfo.shortName} (${state.sliderAge >= 15 ? "15+" : state.sliderAge} yrs)
            </span>
          </div>
          <div class="number-line-wrap">
            <div class="stage-bands">
              <button type="button" class="stage-band-btn sensorimotor" data-jump-age="1">Sensori.<br/>0\u20132</button>
              <button type="button" class="stage-band-btn preoperational" data-jump-age="4">Preop.<br/>2\u20137</button>
              <button type="button" class="stage-band-btn concrete" data-jump-age="9">Concrete<br/>7\u201311</button>
              <button type="button" class="stage-band-btn formal" data-jump-age="14">Formal<br/>12+</button>
            </div>
            <input
              id="age-slider"
              class="stage-slider"
              type="range"
              min="0"
              max="15"
              step="0.5"
              value="${state.sliderAge}"
              aria-label="Developmental stage age number line"
            />
            <div class="age-ticks">
              <span>0y</span><span>2y</span><span>7y</span><span>11y</span><span>15y+</span>
            </div>
          </div>
        </div>

        <div class="control-card">
          <div class="control-label-row">
            <span>Vygotsky Scaffolding (ZPD)</span>
            <span style="font-size:11.5px;color:#6b4e34;">${hasZpdMeter ? "\u{1F3AF} ZPD Meter On" : "Tune Help Level"}</span>
          </div>
          <div class="scaffold-buttons">
            ${scaffoldButtonsHtml}
          </div>
        </div>

        <div class="dock-submit-wrap">
          ${state.caseMastered ? `<button type="button" class="action-btn next-btn" id="btn-next-case">
                  ${state.caseIndex + 1 >= state.totalCases ? "Finish Lab \u2192" : "Next Learner \u2192"}
                </button>` : `<button type="button" class="action-btn" id="btn-apply">
                  \u2713 Test Calibration
                </button>`}
        </div>
      </div>
    `;
      this.dockEl.querySelector("#btn-run-demo")?.addEventListener("click", () => {
        this.actions.onRunDemo();
      });
      const slider = this.dockEl.querySelector("#age-slider");
      slider?.addEventListener("input", () => {
        this.actions.onSliderChange(parseFloat(slider.value));
      });
      this.dockEl.querySelectorAll("[data-jump-age]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = parseFloat(btn.dataset.jumpAge || "4");
          this.actions.onSliderChange(val);
        });
      });
      this.dockEl.querySelectorAll("[data-scaffold]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const lvl = parseInt(btn.dataset.scaffold || "2", 10);
          this.actions.onScaffoldChange(lvl);
        });
      });
      this.dockEl.querySelector("#btn-apply")?.addEventListener("click", () => {
        this.actions.onApplyCalibration();
      });
      this.dockEl.querySelector("#btn-next-case")?.addEventListener("click", () => {
        this.actions.onNextCase();
      });
    }
    renderTitleOverlay(state) {
      if (state.screen !== "title") {
        this.titleOverlayEl.classList.add("hidden");
        return;
      }
      this.titleOverlayEl.classList.remove("hidden");
      const stagePills = STAGES.map(
        (s) => `<span class="mini-stage-pill" style="background:${s.colorHex};color:${s.id === "preoperational" ? "#3c2614" : "#fff"};">${s.shortName}</span>`
      ).join("");
      this.titleOverlayEl.innerHTML = `
      <div class="storybook-card title-card">
        <span class="title-badge">Child Development & Scaffolding Lab</span>
        <h1 class="title-heading">Cognitive Stage Lab</h1>
        <p class="title-sub">
          Step into a sunny developmental-psychology classroom! Run hands-on beaker & puzzle demos, match learners to their cognitive milestone, and tune Vygotsky\u2019s scaffolding right into their Zone of Proximal Development.
        </p>
        <div class="title-pills">${stagePills}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
          <button type="button" class="action-btn" id="btn-start-workshop" style="font-size:20px;padding:12px 28px;">
            \u25B6 ${state.hasSavedProgress ? "Continue Workshop" : "Start Workshop"}
          </button>
          ${state.hasSavedProgress ? `<button type="button" class="action-btn secondary" id="btn-new-workshop">New Session</button>` : ""}
        </div>
      </div>
    `;
      this.titleOverlayEl.querySelector("#btn-start-workshop")?.addEventListener("click", () => {
        this.actions.onStartWorkshop(state.hasSavedProgress);
      });
      this.titleOverlayEl.querySelector("#btn-new-workshop")?.addEventListener("click", () => {
        this.actions.onStartWorkshop(false);
      });
    }
    renderModals(state) {
      if (state.screen === "gameover") {
        this.modalOverlayEl.classList.remove("hidden");
        this.modalOverlayEl.innerHTML = `
        <div class="storybook-card title-card">
          <span class="title-badge">Workshop Complete!</span>
          <h2 class="title-heading" style="font-size:36px;">Master Educator</h2>
          <p class="title-sub">
            You guided all ${CASES.length} young learners through Sensorimotor, Preoperational, Concrete Operational, and Formal Operational milestones\u2014keeping every student in their Zone of Proximal Development!
          </p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <div class="hud-pill">\u2605 ${state.researchPoints} Research Points</div>
            <div class="hud-pill">\u{1F9EA} ${state.unlockedUpgrades.length} / ${UPGRADES.length} Lab Tools</div>
          </div>
          <div class="tip-box" style="text-align:left;">
            <strong>Takeaway for K\u201312 & Parents:</strong> Great teaching isn\u2019t about making tasks effortlessly easy or impossibly hard\u2014it\u2019s about matching the learner\u2019s developmental stage and gently fading scaffolding as mastery grows.
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="action-btn" id="btn-replay-workshop">Play Again</button>
          </div>
        </div>
      `;
        this.modalOverlayEl.querySelector("#btn-replay-workshop")?.addEventListener("click", () => {
          this.actions.onRestartWorkshop();
        });
        return;
      }
      if (state.screen === "playing" && state.activeConceptModal) {
        const concept = CONCEPTS[state.activeConceptModal];
        this.modalOverlayEl.classList.remove("hidden");
        this.modalOverlayEl.innerHTML = `
        <div class="storybook-card">
          <div class="modal-header">
            <div>
              <span class="title-badge" style="margin-bottom:4px;">New Concept Unlocked</span>
              <h3 class="modal-title">${concept.title}</h3>
            </div>
            <button type="button" class="modal-close" id="btn-concept-close" aria-label="Close">\u2715</button>
          </div>
          <div style="font-size:14px;font-weight:700;color:#b85a2a;">${concept.subtitle}</div>
          <p class="concept-body">${concept.plainExplanation}</p>
          <div class="tip-box">
            <strong>Real-Life Tip:</strong> ${concept.realWorldTip}
          </div>
          <div class="modal-actions">
            <button type="button" class="action-btn" id="btn-concept-ok">Got It!</button>
          </div>
        </div>
      `;
        const dismiss = () => this.actions.onConceptDismiss();
        this.modalOverlayEl.querySelector("#btn-concept-close")?.addEventListener("click", dismiss);
        this.modalOverlayEl.querySelector("#btn-concept-ok")?.addEventListener("click", dismiss);
        return;
      }
      if (state.screen === "playing" && state.upgradesOpen) {
        const itemsHtml = UPGRADES.map((u) => {
          const owned = state.unlockedUpgrades.includes(u.id);
          const canAfford = state.researchPoints >= u.cost;
          return `
          <div class="upgrade-item ${owned ? "owned" : ""}">
            <div class="upgrade-info">
              <h4>${u.icon} ${u.name}</h4>
              <p>${u.description}</p>
              <span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#2b7a54;">${u.bonusTag}</span>
            </div>
            ${owned ? `<button type="button" class="upgrade-buy-btn owned-badge" disabled>Equipped \u2713</button>` : `<button type="button" class="upgrade-buy-btn" data-buy="${u.id}" ${canAfford ? "" : "disabled"}>\u2605 ${u.cost}</button>`}
          </div>
        `;
        }).join("");
        this.modalOverlayEl.classList.remove("hidden");
        this.modalOverlayEl.innerHTML = `
        <div class="storybook-card">
          <div class="modal-header">
            <h3 class="modal-title">\u{1F9EA} Lab Equipment Upgrades</h3>
            <button type="button" class="modal-close" id="btn-close-upgrades" aria-label="Close">\u2715</button>
          </div>
          <div style="font-size:14px;color:#6b4e34;">
            Available Research Points: <strong style="color:#b86b11;">\u2605 ${state.researchPoints} pts</strong>
          </div>
          <div class="upgrade-list">${itemsHtml}</div>
        </div>
      `;
        this.modalOverlayEl.querySelector("#btn-close-upgrades")?.addEventListener("click", () => {
          this.actions.onSetUpgradesOpen(false);
        });
        this.modalOverlayEl.querySelectorAll("[data-buy]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.buy;
            this.actions.onBuyUpgrade(id);
          });
        });
        return;
      }
      if (state.screen === "playing" && state.glossaryOpen) {
        const entries = Object.values(CONCEPTS).map((c) => {
          const seen = state.seenConcepts.includes(c.id);
          return `
          <div class="upgrade-item ${seen ? "owned" : ""}" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div class="upgrade-info">
              <h4>${seen ? "\u2713 " : "\u2022 "}${c.title}</h4>
              <p>${c.plainExplanation}</p>
            </div>
            <div style="font-size:12.5px;color:#1f6142;"><strong>Real-Life Tip:</strong> ${c.realWorldTip}</div>
          </div>
        `;
        }).join("");
        this.modalOverlayEl.classList.remove("hidden");
        this.modalOverlayEl.innerHTML = `
        <div class="storybook-card">
          <div class="modal-header">
            <h3 class="modal-title">\u{1F4D6} Developmental Psychology Guide</h3>
            <button type="button" class="modal-close" id="btn-close-glossary" aria-label="Close">\u2715</button>
          </div>
          <div class="upgrade-list">${entries}</div>
        </div>
      `;
        this.modalOverlayEl.querySelector("#btn-close-glossary")?.addEventListener("click", () => {
          this.actions.onSetGlossaryOpen(false);
        });
        return;
      }
      this.modalOverlayEl.classList.add("hidden");
      this.modalOverlayEl.innerHTML = "";
    }
  };

  // src/main.ts
  var SAVE_KEY = "cognitive_stage_lab_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    researchPoints: 0,
    totalMastered: 0,
    currentCaseIndex: 0,
    completedCaseIds: [],
    unlockedUpgrades: [],
    seenConcepts: [],
    tutorialDone: false
  };
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    const obj = raw;
    const caseIdx = Number.isFinite(obj.currentCaseIndex) ? Math.max(0, Math.min(CASES.length - 1, Math.floor(obj.currentCaseIndex))) : 0;
    return {
      schemaVersion: 1,
      researchPoints: Number.isFinite(obj.researchPoints) ? Math.max(0, obj.researchPoints) : 0,
      totalMastered: Number.isFinite(obj.totalMastered) ? Math.max(0, obj.totalMastered) : 0,
      currentCaseIndex: caseIdx,
      completedCaseIds: Array.isArray(obj.completedCaseIds) ? obj.completedCaseIds : [],
      unlockedUpgrades: Array.isArray(obj.unlockedUpgrades) ? obj.unlockedUpgrades : [],
      seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts : [],
      tutorialDone: Boolean(obj.tutorialDone)
    };
  }
  var CognitiveStageLabApp = class {
    audio = new LabAudio();
    labScene = new LabScene();
    game;
    ui;
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    sliderAge = 6;
    scaffolding = 2;
    caseMastered = false;
    demoPlayed = false;
    feedbackText = "";
    feedbackKind = "none";
    tutorialStep = -1;
    activeConceptModal = null;
    upgradesOpen = false;
    glossaryOpen = false;
    sceneReady = false;
    paused = false;
    async boot() {
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => void 0);
      }
      const loaded = await loadState(SAVE_KEY, null);
      this.save = sanitizeSave(loaded);
      const uiRoot = document.getElementById("ui-root");
      if (!uiRoot) throw new Error("Missing #ui-root");
      this.ui = new WorkshopUI(uiRoot, {
        onStartWorkshop: (continueSaved) => this.startWorkshop(continueSaved),
        onRunDemo: () => this.runDemo(),
        onSliderChange: (age) => this.setSliderAge(age),
        onScaffoldChange: (lvl) => this.setScaffolding(lvl),
        onApplyCalibration: () => this.applyCalibration(),
        onNextCase: () => this.nextCase(),
        onBuyUpgrade: (id) => this.buyUpgrade(id),
        onToggleMute: () => this.toggleMute(),
        onTutorialComplete: () => this.completeTutorial(),
        onConceptDismiss: () => this.dismissConceptModal(),
        onRestartWorkshop: () => this.restartWorkshop(),
        onSetUpgradesOpen: (open) => {
          this.audio.playSfx("ui_click");
          this.upgradesOpen = open;
          if (open) this.glossaryOpen = false;
          this.renderUI();
        },
        onSetGlossaryOpen: (open) => {
          this.audio.playSfx("ui_click");
          this.glossaryOpen = open;
          if (open) this.upgradesOpen = false;
          this.renderUI();
        }
      });
      this.labScene.setCallbacks({
        onTableDemoClick: () => {
          if (this.screen === "playing" && this.tutorialStep < 0 && !this.activeConceptModal) {
            this.runDemo();
          }
        },
        onReady: () => {
          this.sceneReady = true;
          this.syncSceneToCurrentCase();
          this.renderUI();
        }
      });
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#f3dfbd",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.labScene]
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12e3 });
      this.registerKeyboardShortcuts();
      this.exposeWindowHandle();
      this.renderUI();
    }
    getCurrentCase() {
      return CASES[this.save.currentCaseIndex] ?? CASES[0];
    }
    computeZpdState() {
      if (this.caseMastered) return "mastered";
      const c = this.getCurrentCase();
      if (this.scaffolding < c.zpdMin) return "frustrated";
      if (this.scaffolding > c.zpdMax) return "bored";
      return "zpd";
    }
    startWorkshop(continueSaved = true) {
      void this.audio.initAndUnlock();
      this.audio.playSfx("ui_click");
      if (!continueSaved) {
        this.save = structuredClone(DEFAULT_SAVE);
        void deleteState(SAVE_KEY);
      }
      this.screen = "playing";
      this.caseMastered = false;
      this.demoPlayed = false;
      this.feedbackText = "";
      this.feedbackKind = "none";
      this.upgradesOpen = false;
      this.glossaryOpen = false;
      this.resetControlsForCase();
      this.syncSceneToCurrentCase();
      if (!this.save.tutorialDone) {
        this.tutorialStep = 0;
      } else {
        this.maybeTriggerConceptPopup();
      }
      this.renderUI();
    }
    restartWorkshop() {
      void this.audio.initAndUnlock();
      this.audio.playSfx("ui_click");
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        tutorialDone: true
      };
      void saveState(SAVE_KEY, this.save);
      this.screen = "playing";
      this.caseMastered = false;
      this.demoPlayed = false;
      this.feedbackText = "";
      this.feedbackKind = "none";
      this.resetControlsForCase();
      this.syncSceneToCurrentCase();
      this.renderUI();
    }
    resetControlsForCase() {
      const c = this.getCurrentCase();
      this.sliderAge = c.targetStage === "preoperational" ? 9 : 4;
      this.scaffolding = c.zpdMin >= 3 ? 1 : 4;
    }
    syncSceneToCurrentCase() {
      if (!this.sceneReady) return;
      this.labScene.setTitleMode(this.screen === "title");
      this.labScene.loadCase(
        this.getCurrentCase(),
        ageToStage(this.sliderAge),
        this.scaffolding,
        this.save.unlockedUpgrades
      );
    }
    completeTutorial() {
      this.audio.playSfx("ui_click");
      this.tutorialStep = -1;
      this.save.tutorialDone = true;
      void saveState(SAVE_KEY, this.save);
      this.maybeTriggerConceptPopup();
      this.renderUI();
    }
    maybeTriggerConceptPopup() {
      const c = this.getCurrentCase();
      if (!this.save.seenConcepts.includes(c.introConcept)) {
        this.activeConceptModal = c.introConcept;
        this.save.seenConcepts.push(c.introConcept);
        void saveState(SAVE_KEY, this.save);
      }
    }
    dismissConceptModal() {
      this.audio.playSfx("ui_click");
      this.activeConceptModal = null;
      this.renderUI();
    }
    runDemo() {
      void this.audio.initAndUnlock();
      const c = this.getCurrentCase();
      this.demoPlayed = true;
      if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
      }
      if (this.sceneReady) {
        this.labScene.triggerDemo();
      }
      if (c.demoType === "conservation") {
        this.audio.playSfx("pour_water");
      } else if (c.demoType === "object_permanence") {
        this.audio.playSfx("cloth_whoosh");
      } else if (c.demoType === "balance_scale") {
        this.audio.playSfx("scale_clink");
      } else {
        this.audio.playSfx("ui_click");
      }
      this.feedbackKind = "none";
      this.feedbackText = "";
      this.renderUI();
    }
    setSliderAge(ageYears) {
      const clamped = Math.max(0, Math.min(15, ageYears));
      if (clamped !== this.sliderAge) {
        this.sliderAge = clamped;
        if (this.tutorialStep === 1) {
          this.tutorialStep = 2;
        }
        this.audio.playSfx("ui_slider", { volume: 0.4 });
        if (this.sceneReady) {
          this.labScene.updateLivePreview(
            ageToStage(this.sliderAge),
            this.scaffolding,
            this.caseMastered
          );
        }
        this.renderUI();
      }
    }
    setScaffolding(level) {
      this.scaffolding = level;
      if (this.tutorialStep === 2) {
        this.completeTutorial();
        return;
      }
      this.audio.playSfx("ui_click", { volume: 0.55 });
      if (this.sceneReady) {
        this.labScene.updateLivePreview(
          ageToStage(this.sliderAge),
          this.scaffolding,
          this.caseMastered
        );
      }
      this.renderUI();
    }
    applyCalibration() {
      void this.audio.initAndUnlock();
      const c = this.getCurrentCase();
      const chosenStage = ageToStage(this.sliderAge);
      const stageCorrect = chosenStage === c.targetStage;
      const zpdState = this.computeZpdState();
      if (stageCorrect && zpdState === "zpd") {
        this.caseMastered = true;
        let bonus = 0;
        if (c.demoType === "conservation" && this.save.unlockedUpgrades.includes("beaker_markings")) {
          bonus += 15;
        }
        if (c.demoType === "object_permanence" && this.save.unlockedUpgrades.includes("xray_cloth")) {
          bonus += 15;
        }
        if ((c.demoType === "theory_of_mind" || c.demoType === "balance_scale") && this.save.unlockedUpgrades.includes("thought_lens")) {
          bonus += 20;
        }
        const pointsAwarded = c.basePoints + bonus;
        this.save.researchPoints += pointsAwarded;
        if (!this.save.completedCaseIds.includes(c.id)) {
          this.save.completedCaseIds.push(c.id);
          this.save.totalMastered = this.save.completedCaseIds.length;
        }
        void saveState(SAVE_KEY, this.save);
        this.audio.playSfx("chime_mastery");
        if (this.sceneReady) {
          this.labScene.triggerMasteryWave(pointsAwarded);
        }
        this.feedbackKind = "success";
        this.feedbackText = `${c.masteryInsight} (+${pointsAwarded} Research Points!)`;
        this.renderUI();
        return {
          success: true,
          stageCorrect: true,
          zpdState: "mastered",
          pointsAwarded,
          message: this.feedbackText
        };
      }
      this.audio.playSfx("gentle_nudge");
      const targetInfo = getStageInfo(c.targetStage);
      const hints = [];
      if (!stageCorrect) {
        hints.push(
          `Check the Number Line: ${c.studentName} is ${c.ageLabel}, which falls in ${targetInfo.name} (${targetInfo.ageLabel}).`
        );
      }
      if (zpdState === "frustrated") {
        hints.push(
          `${c.studentName} looks frustrated\u2014this needs a little MORE Scaffolding support to reach their ZPD.`
        );
      } else if (zpdState === "bored") {
        hints.push(
          `${c.studentName} looks bored\u2014too much help! Try LOWERING Scaffolding to keep them in their ZPD.`
        );
      }
      this.feedbackKind = "nudge";
      this.feedbackText = hints.join(" ");
      this.renderUI();
      return {
        success: false,
        stageCorrect,
        zpdState,
        pointsAwarded: 0,
        message: this.feedbackText
      };
    }
    nextCase() {
      this.audio.playSfx("ui_click");
      if (this.save.currentCaseIndex + 1 >= CASES.length) {
        this.screen = "gameover";
        this.audio.playSfx("upgrade_unlock");
        void saveState(SAVE_KEY, this.save);
        this.renderUI();
        return;
      }
      this.save.currentCaseIndex += 1;
      this.caseMastered = false;
      this.demoPlayed = false;
      this.feedbackText = "";
      this.feedbackKind = "none";
      this.resetControlsForCase();
      this.syncSceneToCurrentCase();
      this.maybeTriggerConceptPopup();
      void saveState(SAVE_KEY, this.save);
      this.renderUI();
    }
    buyUpgrade(id) {
      const item = UPGRADES.find((u) => u.id === id);
      if (!item) return false;
      if (this.save.unlockedUpgrades.includes(id)) return false;
      if (this.save.researchPoints < item.cost) return false;
      this.save.researchPoints -= item.cost;
      this.save.unlockedUpgrades.push(id);
      void saveState(SAVE_KEY, this.save);
      this.audio.playSfx("upgrade_unlock");
      if (this.sceneReady) {
        this.labScene.setUpgrades(this.save.unlockedUpgrades);
      }
      this.renderUI();
      return true;
    }
    toggleMute() {
      void this.audio.initAndUnlock();
      this.audio.toggleMute();
      this.renderUI();
    }
    registerKeyboardShortcuts() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startWorkshop(this.save.completedCaseIds.length > 0);
          return;
        }
        if (this.screen !== "playing") return;
        if (this.activeConceptModal || this.upgradesOpen || this.glossaryOpen) {
          if (e.key === "Escape") {
            this.activeConceptModal = null;
            this.upgradesOpen = false;
            this.glossaryOpen = false;
            this.renderUI();
          }
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          this.setSliderAge(this.sliderAge - 1);
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          this.setSliderAge(this.sliderAge + 1);
        } else if (e.key >= "1" && e.key <= "4") {
          this.setScaffolding(parseInt(e.key, 10));
        } else if (e.key === " ") {
          e.preventDefault();
          this.runDemo();
        } else if (e.key === "Enter") {
          if (this.caseMastered) this.nextCase();
          else this.applyCalibration();
        }
      });
    }
    renderUI() {
      this.ui.render({
        screen: this.screen,
        hasSavedProgress: this.save.completedCaseIds.length > 0 || this.save.currentCaseIndex > 0,
        researchPoints: this.save.researchPoints,
        caseIndex: this.save.currentCaseIndex,
        totalCases: CASES.length,
        masteredCount: this.save.totalMastered,
        currentCase: this.getCurrentCase(),
        sliderAge: this.sliderAge,
        scaffolding: this.scaffolding,
        caseMastered: this.caseMastered,
        demoPlayed: this.demoPlayed,
        unlockedUpgrades: this.save.unlockedUpgrades,
        seenConcepts: this.save.seenConcepts,
        muted: this.audio.isMuted(),
        feedbackText: this.feedbackText,
        feedbackKind: this.feedbackKind,
        tutorialStep: this.tutorialStep,
        activeConceptModal: this.activeConceptModal,
        upgradesOpen: this.upgradesOpen,
        glossaryOpen: this.glossaryOpen
      });
    }
    exposeWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          const c = self.getCurrentCase();
          return {
            screen: self.screen,
            score: self.save.researchPoints,
            lives: 3,
            caseIndex: self.save.currentCaseIndex,
            totalCases: CASES.length,
            masteredCount: self.save.totalMastered,
            sliderAge: self.sliderAge,
            selectedStage: ageToStage(self.sliderAge),
            scaffolding: self.scaffolding,
            zpdState: self.computeZpdState(),
            demoPlayed: self.demoPlayed,
            upgrades: [...self.save.unlockedUpgrades],
            player: {
              name: c.studentName,
              stage: c.targetStage,
              expressionFrame: self.labScene.getExpressionFrame()
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            if (self.sceneReady) {
              self.labScene.stepSimulation(dt);
            }
          }
        },
        pause() {
          self.paused = true;
          self.game?.scene?.pause("LabScene");
        },
        resume() {
          self.paused = false;
          self.game?.scene?.resume("LabScene");
        },
        startWorkshop() {
          self.startWorkshop(false);
        },
        runDemo() {
          self.runDemo();
        },
        setCalibration(ageYears, scaffolding) {
          self.setSliderAge(ageYears);
          self.setScaffolding(scaffolding);
        },
        applyCalibration() {
          return self.applyCalibration();
        },
        nextCase() {
          self.nextCase();
        },
        buyUpgrade(id) {
          return self.buyUpgrade(id);
        },
        dismissModal() {
          self.tutorialStep = -1;
          self.activeConceptModal = null;
          self.upgradesOpen = false;
          self.glossaryOpen = false;
          self.renderUI();
        }
      };
      window.game = handle;
    }
  };
  var app = new CognitiveStageLabApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWtBWkdwdy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvY3VycmljdWx1bS50cyIsICIuLi9zcmMvc2NlbmVzL0xhYlNjZW5lLnRzIiwgIi4uL3NyYy91aS9Xb3Jrc2hvcFVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIGRlbGV0ZVN0YXRlLFxuICBsb2FkU3RhdGUsXG4gIHJlZ2lzdGVyQXV0b1NhdmUsXG4gIHNhdmVTdGF0ZSxcbn0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ0FTRVMsIFVQR1JBREVTLCBhZ2VUb1N0YWdlLCBnZXRTdGFnZUluZm8gfSBmcm9tICcuL2RhdGEvY3VycmljdWx1bSc7XG5pbXBvcnQgeyBMYWJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xhYlNjZW5lJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FsaWJyYXRpb25SZXN1bHQsXG4gIENvbmNlcHRJZCxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVNhdmVEYXRhLFxuICBTY2FmZm9sZGluZ0xldmVsLFxuICBVcGdyYWRlSWQsXG4gIFpwZFN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFdvcmtzaG9wVUkgfSBmcm9tICcuL3VpL1dvcmtzaG9wVUknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjb2duaXRpdmVfc3RhZ2VfbGFiX3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IEdhbWVTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgcmVzZWFyY2hQb2ludHM6IDAsXG4gIHRvdGFsTWFzdGVyZWQ6IDAsXG4gIGN1cnJlbnRDYXNlSW5kZXg6IDAsXG4gIGNvbXBsZXRlZENhc2VJZHM6IFtdLFxuICB1bmxvY2tlZFVwZ3JhZGVzOiBbXSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbn07XG5cbmZ1bmN0aW9uIHNhbml0aXplU2F2ZShyYXc6IHVua25vd24pOiBHYW1lU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBjb25zdCBvYmogPSByYXcgYXMgUGFydGlhbDxHYW1lU2F2ZURhdGE+O1xuICBjb25zdCBjYXNlSWR4ID0gTnVtYmVyLmlzRmluaXRlKG9iai5jdXJyZW50Q2FzZUluZGV4KVxuICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oQ0FTRVMubGVuZ3RoIC0gMSwgTWF0aC5mbG9vcihvYmouY3VycmVudENhc2VJbmRleCEpKSlcbiAgICA6IDA7XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICByZXNlYXJjaFBvaW50czogTnVtYmVyLmlzRmluaXRlKG9iai5yZXNlYXJjaFBvaW50cykgPyBNYXRoLm1heCgwLCBvYmoucmVzZWFyY2hQb2ludHMhKSA6IDAsXG4gICAgdG90YWxNYXN0ZXJlZDogTnVtYmVyLmlzRmluaXRlKG9iai50b3RhbE1hc3RlcmVkKSA/IE1hdGgubWF4KDAsIG9iai50b3RhbE1hc3RlcmVkISkgOiAwLFxuICAgIGN1cnJlbnRDYXNlSW5kZXg6IGNhc2VJZHgsXG4gICAgY29tcGxldGVkQ2FzZUlkczogQXJyYXkuaXNBcnJheShvYmouY29tcGxldGVkQ2FzZUlkcykgPyBvYmouY29tcGxldGVkQ2FzZUlkcyA6IFtdLFxuICAgIHVubG9ja2VkVXBncmFkZXM6IEFycmF5LmlzQXJyYXkob2JqLnVubG9ja2VkVXBncmFkZXMpID8gb2JqLnVubG9ja2VkVXBncmFkZXMgOiBbXSxcbiAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkob2JqLnNlZW5Db25jZXB0cykgPyBvYmouc2VlbkNvbmNlcHRzIDogW10sXG4gICAgdHV0b3JpYWxEb25lOiBCb29sZWFuKG9iai50dXRvcmlhbERvbmUpLFxuICB9O1xufVxuXG5jbGFzcyBDb2duaXRpdmVTdGFnZUxhYkFwcCB7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBsYWJTY2VuZSA9IG5ldyBMYWJTY2VuZSgpO1xuICBwcml2YXRlIGdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSB1aSE6IFdvcmtzaG9wVUk7XG5cbiAgcHJpdmF0ZSBzYXZlOiBHYW1lU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzbGlkZXJBZ2UgPSA2O1xuICBwcml2YXRlIHNjYWZmb2xkaW5nOiBTY2FmZm9sZGluZ0xldmVsID0gMjtcbiAgcHJpdmF0ZSBjYXNlTWFzdGVyZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkZW1vUGxheWVkID0gZmFsc2U7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJyc7XG4gIHByaXZhdGUgZmVlZGJhY2tLaW5kOiAnbm9uZScgfCAnc3VjY2VzcycgfCAnbnVkZ2UnID0gJ25vbmUnO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IC0xO1xuICBwcml2YXRlIGFjdGl2ZUNvbmNlcHRNb2RhbDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdXBncmFkZXNPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgc2NlbmVSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgICB9XG5cbiAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8R2FtZVNhdmVEYXRhIHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICAgIHRoaXMuc2F2ZSA9IHNhbml0aXplU2F2ZShsb2FkZWQpO1xuXG4gICAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgICBpZiAoIXVpUm9vdCkgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICN1aS1yb290Jyk7XG5cbiAgICB0aGlzLnVpID0gbmV3IFdvcmtzaG9wVUkodWlSb290LCB7XG4gICAgICBvblN0YXJ0V29ya3Nob3A6IChjb250aW51ZVNhdmVkKSA9PiB0aGlzLnN0YXJ0V29ya3Nob3AoY29udGludWVTYXZlZCksXG4gICAgICBvblJ1bkRlbW86ICgpID0+IHRoaXMucnVuRGVtbygpLFxuICAgICAgb25TbGlkZXJDaGFuZ2U6IChhZ2UpID0+IHRoaXMuc2V0U2xpZGVyQWdlKGFnZSksXG4gICAgICBvblNjYWZmb2xkQ2hhbmdlOiAobHZsKSA9PiB0aGlzLnNldFNjYWZmb2xkaW5nKGx2bCksXG4gICAgICBvbkFwcGx5Q2FsaWJyYXRpb246ICgpID0+IHRoaXMuYXBwbHlDYWxpYnJhdGlvbigpLFxuICAgICAgb25OZXh0Q2FzZTogKCkgPT4gdGhpcy5uZXh0Q2FzZSgpLFxuICAgICAgb25CdXlVcGdyYWRlOiAoaWQpID0+IHRoaXMuYnV5VXBncmFkZShpZCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpLFxuICAgICAgb25UdXRvcmlhbENvbXBsZXRlOiAoKSA9PiB0aGlzLmNvbXBsZXRlVHV0b3JpYWwoKSxcbiAgICAgIG9uQ29uY2VwdERpc21pc3M6ICgpID0+IHRoaXMuZGlzbWlzc0NvbmNlcHRNb2RhbCgpLFxuICAgICAgb25SZXN0YXJ0V29ya3Nob3A6ICgpID0+IHRoaXMucmVzdGFydFdvcmtzaG9wKCksXG4gICAgICBvblNldFVwZ3JhZGVzT3BlbjogKG9wZW4pID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgICB0aGlzLnVwZ3JhZGVzT3BlbiA9IG9wZW47XG4gICAgICAgIGlmIChvcGVuKSB0aGlzLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICB9LFxuICAgICAgb25TZXRHbG9zc2FyeU9wZW46IChvcGVuKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBvcGVuO1xuICAgICAgICBpZiAob3BlbikgdGhpcy51cGdyYWRlc09wZW4gPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMubGFiU2NlbmUuc2V0Q2FsbGJhY2tzKHtcbiAgICAgIG9uVGFibGVEZW1vQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPCAwICYmICF0aGlzLmFjdGl2ZUNvbmNlcHRNb2RhbCkge1xuICAgICAgICAgIHRoaXMucnVuRGVtbygpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lUmVhZHkgPSB0cnVlO1xuICAgICAgICB0aGlzLnN5bmNTY2VuZVRvQ3VycmVudENhc2UoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMuZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2YzZGZiZCcsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMubGFiU2NlbmVdLFxuICAgIH0pO1xuXG4gICAgLy8gR3VhcmQgYWdhaW5zdCBXZWJHTCBjb250ZXh0IGxvc3NcbiAgICB0aGlzLmdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xuICAgIHRoaXMucmVnaXN0ZXJLZXlib2FyZFNob3J0Y3V0cygpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50Q2FzZSgpIHtcbiAgICByZXR1cm4gQ0FTRVNbdGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXhdID8/IENBU0VTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlWnBkU3RhdGUoKTogWnBkU3RhdGUge1xuICAgIGlmICh0aGlzLmNhc2VNYXN0ZXJlZCkgcmV0dXJuICdtYXN0ZXJlZCc7XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBpZiAodGhpcy5zY2FmZm9sZGluZyA8IGMuenBkTWluKSByZXR1cm4gJ2ZydXN0cmF0ZWQnO1xuICAgIGlmICh0aGlzLnNjYWZmb2xkaW5nID4gYy56cGRNYXgpIHJldHVybiAnYm9yZWQnO1xuICAgIHJldHVybiAnenBkJztcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRXb3Jrc2hvcChjb250aW51ZVNhdmVkID0gdHJ1ZSk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuXG4gICAgaWYgKCFjb250aW51ZVNhdmVkKSB7XG4gICAgICB0aGlzLnNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICAgIHZvaWQgZGVsZXRlU3RhdGUoU0FWRV9LRVkpO1xuICAgIH1cblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuY2FzZU1hc3RlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5kZW1vUGxheWVkID0gZmFsc2U7XG4gICAgdGhpcy5mZWVkYmFja1RleHQgPSAnJztcbiAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICdub25lJztcbiAgICB0aGlzLnVwZ3JhZGVzT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG5cbiAgICB0aGlzLnJlc2V0Q29udHJvbHNGb3JDYXNlKCk7XG4gICAgdGhpcy5zeW5jU2NlbmVUb0N1cnJlbnRDYXNlKCk7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS50dXRvcmlhbERvbmUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0UG9wdXAoKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc3RhcnRXb3Jrc2hvcCgpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgIHR1dG9yaWFsRG9uZTogdHJ1ZSxcbiAgICB9O1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuY2FzZU1hc3RlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5kZW1vUGxheWVkID0gZmFsc2U7XG4gICAgdGhpcy5mZWVkYmFja1RleHQgPSAnJztcbiAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICdub25lJztcbiAgICB0aGlzLnJlc2V0Q29udHJvbHNGb3JDYXNlKCk7XG4gICAgdGhpcy5zeW5jU2NlbmVUb0N1cnJlbnRDYXNlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldENvbnRyb2xzRm9yQ2FzZSgpOiB2b2lkIHtcbiAgICAvLyBTdGFydCBzbGlkZXIgYXQgYSBuZXV0cmFsIGFnZSBzbyB0aGUgcGxheWVyIGFjdGl2ZWx5IGNhbGlicmF0ZXNcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMuc2xpZGVyQWdlID0gYy50YXJnZXRTdGFnZSA9PT0gJ3ByZW9wZXJhdGlvbmFsJyA/IDkgOiA0O1xuICAgIHRoaXMuc2NhZmZvbGRpbmcgPSBjLnpwZE1pbiA+PSAzID8gMSA6IDQ7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTY2VuZVRvQ3VycmVudENhc2UoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNjZW5lUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLmxhYlNjZW5lLnNldFRpdGxlTW9kZSh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5sYWJTY2VuZS5sb2FkQ2FzZShcbiAgICAgIHRoaXMuZ2V0Q3VycmVudENhc2UoKSxcbiAgICAgIGFnZVRvU3RhZ2UodGhpcy5zbGlkZXJBZ2UpLFxuICAgICAgdGhpcy5zY2FmZm9sZGluZyxcbiAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZFVwZ3JhZGVzLFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0UG9wdXAoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIG1heWJlVHJpZ2dlckNvbmNlcHRQb3B1cCgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGlmICghdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjLmludHJvQ29uY2VwdCkpIHtcbiAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdE1vZGFsID0gYy5pbnRyb0NvbmNlcHQ7XG4gICAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2goYy5pbnRyb0NvbmNlcHQpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkaXNtaXNzQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHRNb2RhbCA9IG51bGw7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBydW5EZW1vKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICB0aGlzLmRlbW9QbGF5ZWQgPSB0cnVlO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICB0aGlzLmxhYlNjZW5lLnRyaWdnZXJEZW1vKCk7XG4gICAgfVxuXG4gICAgaWYgKGMuZGVtb1R5cGUgPT09ICdjb25zZXJ2YXRpb24nKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvdXJfd2F0ZXInKTtcbiAgICB9IGVsc2UgaWYgKGMuZGVtb1R5cGUgPT09ICdvYmplY3RfcGVybWFuZW5jZScpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xvdGhfd2hvb3NoJyk7XG4gICAgfSBlbHNlIGlmIChjLmRlbW9UeXBlID09PSAnYmFsYW5jZV9zY2FsZScpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2NhbGVfY2xpbmsnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgIH1cblxuICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ25vbmUnO1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gJyc7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRTbGlkZXJBZ2UoYWdlWWVhcnM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxNSwgYWdlWWVhcnMpKTtcbiAgICBpZiAoY2xhbXBlZCAhPT0gdGhpcy5zbGlkZXJBZ2UpIHtcbiAgICAgIHRoaXMuc2xpZGVyQWdlID0gY2xhbXBlZDtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB9XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX3NsaWRlcicsIHsgdm9sdW1lOiAwLjQgfSk7XG4gICAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICAgIHRoaXMubGFiU2NlbmUudXBkYXRlTGl2ZVByZXZpZXcoXG4gICAgICAgICAgYWdlVG9TdGFnZSh0aGlzLnNsaWRlckFnZSksXG4gICAgICAgICAgdGhpcy5zY2FmZm9sZGluZyxcbiAgICAgICAgICB0aGlzLmNhc2VNYXN0ZXJlZCxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldFNjYWZmb2xkaW5nKGxldmVsOiBTY2FmZm9sZGluZ0xldmVsKTogdm9pZCB7XG4gICAgdGhpcy5zY2FmZm9sZGluZyA9IGxldmVsO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgdGhpcy5jb21wbGV0ZVR1dG9yaWFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICB0aGlzLmxhYlNjZW5lLnVwZGF0ZUxpdmVQcmV2aWV3KFxuICAgICAgICBhZ2VUb1N0YWdlKHRoaXMuc2xpZGVyQWdlKSxcbiAgICAgICAgdGhpcy5zY2FmZm9sZGluZyxcbiAgICAgICAgdGhpcy5jYXNlTWFzdGVyZWQsXG4gICAgICApO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5Q2FsaWJyYXRpb24oKTogQ2FsaWJyYXRpb25SZXN1bHQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBjaG9zZW5TdGFnZSA9IGFnZVRvU3RhZ2UodGhpcy5zbGlkZXJBZ2UpO1xuICAgIGNvbnN0IHN0YWdlQ29ycmVjdCA9IGNob3NlblN0YWdlID09PSBjLnRhcmdldFN0YWdlO1xuICAgIGNvbnN0IHpwZFN0YXRlID0gdGhpcy5jb21wdXRlWnBkU3RhdGUoKTtcblxuICAgIGlmIChzdGFnZUNvcnJlY3QgJiYgenBkU3RhdGUgPT09ICd6cGQnKSB7XG4gICAgICB0aGlzLmNhc2VNYXN0ZXJlZCA9IHRydWU7XG4gICAgICBsZXQgYm9udXMgPSAwO1xuICAgICAgaWYgKGMuZGVtb1R5cGUgPT09ICdjb25zZXJ2YXRpb24nICYmIHRoaXMuc2F2ZS51bmxvY2tlZFVwZ3JhZGVzLmluY2x1ZGVzKCdiZWFrZXJfbWFya2luZ3MnKSkge1xuICAgICAgICBib251cyArPSAxNTtcbiAgICAgIH1cbiAgICAgIGlmIChjLmRlbW9UeXBlID09PSAnb2JqZWN0X3Blcm1hbmVuY2UnICYmIHRoaXMuc2F2ZS51bmxvY2tlZFVwZ3JhZGVzLmluY2x1ZGVzKCd4cmF5X2Nsb3RoJykpIHtcbiAgICAgICAgYm9udXMgKz0gMTU7XG4gICAgICB9XG4gICAgICBpZiAoXG4gICAgICAgIChjLmRlbW9UeXBlID09PSAndGhlb3J5X29mX21pbmQnIHx8IGMuZGVtb1R5cGUgPT09ICdiYWxhbmNlX3NjYWxlJykgJiZcbiAgICAgICAgdGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZXMuaW5jbHVkZXMoJ3Rob3VnaHRfbGVucycpXG4gICAgICApIHtcbiAgICAgICAgYm9udXMgKz0gMjA7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHBvaW50c0F3YXJkZWQgPSBjLmJhc2VQb2ludHMgKyBib251cztcbiAgICAgIHRoaXMuc2F2ZS5yZXNlYXJjaFBvaW50cyArPSBwb2ludHNBd2FyZGVkO1xuICAgICAgaWYgKCF0aGlzLnNhdmUuY29tcGxldGVkQ2FzZUlkcy5pbmNsdWRlcyhjLmlkKSkge1xuICAgICAgICB0aGlzLnNhdmUuY29tcGxldGVkQ2FzZUlkcy5wdXNoKGMuaWQpO1xuICAgICAgICB0aGlzLnNhdmUudG90YWxNYXN0ZXJlZCA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRDYXNlSWRzLmxlbmd0aDtcbiAgICAgIH1cbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpO1xuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NoaW1lX21hc3RlcnknKTtcbiAgICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgICAgdGhpcy5sYWJTY2VuZS50cmlnZ2VyTWFzdGVyeVdhdmUocG9pbnRzQXdhcmRlZCk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ3N1Y2Nlc3MnO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgJHtjLm1hc3RlcnlJbnNpZ2h0fSAoKyR7cG9pbnRzQXdhcmRlZH0gUmVzZWFyY2ggUG9pbnRzISlgO1xuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuXG4gICAgICByZXR1cm4ge1xuICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICBzdGFnZUNvcnJlY3Q6IHRydWUsXG4gICAgICAgIHpwZFN0YXRlOiAnbWFzdGVyZWQnLFxuICAgICAgICBwb2ludHNBd2FyZGVkLFxuICAgICAgICBtZXNzYWdlOiB0aGlzLmZlZWRiYWNrVGV4dCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgLy8gQ29uc3RydWN0aXZlLCB3YXJtIGVkdWNhdGlvbmFsIG51ZGdlXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdnZW50bGVfbnVkZ2UnKTtcbiAgICBjb25zdCB0YXJnZXRJbmZvID0gZ2V0U3RhZ2VJbmZvKGMudGFyZ2V0U3RhZ2UpO1xuICAgIGNvbnN0IGhpbnRzOiBzdHJpbmdbXSA9IFtdO1xuICAgIGlmICghc3RhZ2VDb3JyZWN0KSB7XG4gICAgICBoaW50cy5wdXNoKFxuICAgICAgICBgQ2hlY2sgdGhlIE51bWJlciBMaW5lOiAke2Muc3R1ZGVudE5hbWV9IGlzICR7Yy5hZ2VMYWJlbH0sIHdoaWNoIGZhbGxzIGluICR7dGFyZ2V0SW5mby5uYW1lfSAoJHt0YXJnZXRJbmZvLmFnZUxhYmVsfSkuYCxcbiAgICAgICk7XG4gICAgfVxuICAgIGlmICh6cGRTdGF0ZSA9PT0gJ2ZydXN0cmF0ZWQnKSB7XG4gICAgICBoaW50cy5wdXNoKFxuICAgICAgICBgJHtjLnN0dWRlbnROYW1lfSBsb29rcyBmcnVzdHJhdGVkXHUyMDE0dGhpcyBuZWVkcyBhIGxpdHRsZSBNT1JFIFNjYWZmb2xkaW5nIHN1cHBvcnQgdG8gcmVhY2ggdGhlaXIgWlBELmAsXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAoenBkU3RhdGUgPT09ICdib3JlZCcpIHtcbiAgICAgIGhpbnRzLnB1c2goXG4gICAgICAgIGAke2Muc3R1ZGVudE5hbWV9IGxvb2tzIGJvcmVkXHUyMDE0dG9vIG11Y2ggaGVscCEgVHJ5IExPV0VSSU5HIFNjYWZmb2xkaW5nIHRvIGtlZXAgdGhlbSBpbiB0aGVpciBaUEQuYCxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5mZWVkYmFja0tpbmQgPSAnbnVkZ2UnO1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gaGludHMuam9pbignICcpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcblxuICAgIHJldHVybiB7XG4gICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgIHN0YWdlQ29ycmVjdCxcbiAgICAgIHpwZFN0YXRlLFxuICAgICAgcG9pbnRzQXdhcmRlZDogMCxcbiAgICAgIG1lc3NhZ2U6IHRoaXMuZmVlZGJhY2tUZXh0LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIG5leHRDYXNlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICBpZiAodGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXggKyAxID49IENBU0VTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1cGdyYWRlX3VubG9jaycpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXggKz0gMTtcbiAgICB0aGlzLmNhc2VNYXN0ZXJlZCA9IGZhbHNlO1xuICAgIHRoaXMuZGVtb1BsYXllZCA9IGZhbHNlO1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gJyc7XG4gICAgdGhpcy5mZWVkYmFja0tpbmQgPSAnbm9uZSc7XG4gICAgdGhpcy5yZXNldENvbnRyb2xzRm9yQ2FzZSgpO1xuICAgIHRoaXMuc3luY1NjZW5lVG9DdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMubWF5YmVUcmlnZ2VyQ29uY2VwdFBvcHVwKCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidXlVcGdyYWRlKGlkOiBVcGdyYWRlSWQpOiBib29sZWFuIHtcbiAgICBjb25zdCBpdGVtID0gVVBHUkFERVMuZmluZCgodSkgPT4gdS5pZCA9PT0gaWQpO1xuICAgIGlmICghaXRlbSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnNhdmUudW5sb2NrZWRVcGdyYWRlcy5pbmNsdWRlcyhpZCkpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5zYXZlLnJlc2VhcmNoUG9pbnRzIDwgaXRlbS5jb3N0KSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLnNhdmUucmVzZWFyY2hQb2ludHMgLT0gaXRlbS5jb3N0O1xuICAgIHRoaXMuc2F2ZS51bmxvY2tlZFVwZ3JhZGVzLnB1c2goaWQpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1cGdyYWRlX3VubG9jaycpO1xuICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMubGFiU2NlbmUuc2V0VXBncmFkZXModGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZXMpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyS2V5Ym9hcmRTaG9ydGN1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRXb3Jrc2hvcCh0aGlzLnNhdmUuY29tcGxldGVkQ2FzZUlkcy5sZW5ndGggPiAwKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHRNb2RhbCB8fCB0aGlzLnVwZ3JhZGVzT3BlbiB8fCB0aGlzLmdsb3NzYXJ5T3Blbikge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgICAgdGhpcy5hY3RpdmVDb25jZXB0TW9kYWwgPSBudWxsO1xuICAgICAgICAgIHRoaXMudXBncmFkZXNPcGVuID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICB0aGlzLnNldFNsaWRlckFnZSh0aGlzLnNsaWRlckFnZSAtIDEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICB0aGlzLnNldFNsaWRlckFnZSh0aGlzLnNsaWRlckFnZSArIDEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA+PSAnMScgJiYgZS5rZXkgPD0gJzQnKSB7XG4gICAgICAgIHRoaXMuc2V0U2NhZmZvbGRpbmcocGFyc2VJbnQoZS5rZXksIDEwKSBhcyBTY2FmZm9sZGluZ0xldmVsKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMucnVuRGVtbygpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBpZiAodGhpcy5jYXNlTWFzdGVyZWQpIHRoaXMubmV4dENhc2UoKTtcbiAgICAgICAgZWxzZSB0aGlzLmFwcGx5Q2FsaWJyYXRpb24oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVUkoKTogdm9pZCB7XG4gICAgdGhpcy51aS5yZW5kZXIoe1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGhhc1NhdmVkUHJvZ3Jlc3M6IHRoaXMuc2F2ZS5jb21wbGV0ZWRDYXNlSWRzLmxlbmd0aCA+IDAgfHwgdGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXggPiAwLFxuICAgICAgcmVzZWFyY2hQb2ludHM6IHRoaXMuc2F2ZS5yZXNlYXJjaFBvaW50cyxcbiAgICAgIGNhc2VJbmRleDogdGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXgsXG4gICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgICBtYXN0ZXJlZENvdW50OiB0aGlzLnNhdmUudG90YWxNYXN0ZXJlZCxcbiAgICAgIGN1cnJlbnRDYXNlOiB0aGlzLmdldEN1cnJlbnRDYXNlKCksXG4gICAgICBzbGlkZXJBZ2U6IHRoaXMuc2xpZGVyQWdlLFxuICAgICAgc2NhZmZvbGRpbmc6IHRoaXMuc2NhZmZvbGRpbmcsXG4gICAgICBjYXNlTWFzdGVyZWQ6IHRoaXMuY2FzZU1hc3RlcmVkLFxuICAgICAgZGVtb1BsYXllZDogdGhpcy5kZW1vUGxheWVkLFxuICAgICAgdW5sb2NrZWRVcGdyYWRlczogdGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZXMsXG4gICAgICBzZWVuQ29uY2VwdHM6IHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBmZWVkYmFja1RleHQ6IHRoaXMuZmVlZGJhY2tUZXh0LFxuICAgICAgZmVlZGJhY2tLaW5kOiB0aGlzLmZlZWRiYWNrS2luZCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBhY3RpdmVDb25jZXB0TW9kYWw6IHRoaXMuYWN0aXZlQ29uY2VwdE1vZGFsLFxuICAgICAgdXBncmFkZXNPcGVuOiB0aGlzLnVwZ3JhZGVzT3BlbixcbiAgICAgIGdsb3NzYXJ5T3BlbjogdGhpcy5nbG9zc2FyeU9wZW4sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGV4cG9zZVdpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIGNvbnN0IGMgPSBzZWxmLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBzZWxmLnNjcmVlbixcbiAgICAgICAgICBzY29yZTogc2VsZi5zYXZlLnJlc2VhcmNoUG9pbnRzLFxuICAgICAgICAgIGxpdmVzOiAzLFxuICAgICAgICAgIGNhc2VJbmRleDogc2VsZi5zYXZlLmN1cnJlbnRDYXNlSW5kZXgsXG4gICAgICAgICAgdG90YWxDYXNlczogQ0FTRVMubGVuZ3RoLFxuICAgICAgICAgIG1hc3RlcmVkQ291bnQ6IHNlbGYuc2F2ZS50b3RhbE1hc3RlcmVkLFxuICAgICAgICAgIHNsaWRlckFnZTogc2VsZi5zbGlkZXJBZ2UsXG4gICAgICAgICAgc2VsZWN0ZWRTdGFnZTogYWdlVG9TdGFnZShzZWxmLnNsaWRlckFnZSksXG4gICAgICAgICAgc2NhZmZvbGRpbmc6IHNlbGYuc2NhZmZvbGRpbmcsXG4gICAgICAgICAgenBkU3RhdGU6IHNlbGYuY29tcHV0ZVpwZFN0YXRlKCksXG4gICAgICAgICAgZGVtb1BsYXllZDogc2VsZi5kZW1vUGxheWVkLFxuICAgICAgICAgIHVwZ3JhZGVzOiBbLi4uc2VsZi5zYXZlLnVubG9ja2VkVXBncmFkZXNdLFxuICAgICAgICAgIHBsYXllcjoge1xuICAgICAgICAgICAgbmFtZTogYy5zdHVkZW50TmFtZSxcbiAgICAgICAgICAgIHN0YWdlOiBjLnRhcmdldFN0YWdlLFxuICAgICAgICAgICAgZXhwcmVzc2lvbkZyYW1lOiBzZWxmLmxhYlNjZW5lLmdldEV4cHJlc3Npb25GcmFtZSgpLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBpZiAoc2VsZi5zY2VuZVJlYWR5KSB7XG4gICAgICAgICAgICBzZWxmLmxhYlNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgICBzZWxmLmdhbWU/LnNjZW5lPy5wYXVzZSgnTGFiU2NlbmUnKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHNlbGYuZ2FtZT8uc2NlbmU/LnJlc3VtZSgnTGFiU2NlbmUnKTtcbiAgICAgIH0sXG4gICAgICBzdGFydFdvcmtzaG9wKCkge1xuICAgICAgICBzZWxmLnN0YXJ0V29ya3Nob3AoZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIHJ1bkRlbW8oKSB7XG4gICAgICAgIHNlbGYucnVuRGVtbygpO1xuICAgICAgfSxcbiAgICAgIHNldENhbGlicmF0aW9uKGFnZVllYXJzOiBudW1iZXIsIHNjYWZmb2xkaW5nOiBTY2FmZm9sZGluZ0xldmVsKSB7XG4gICAgICAgIHNlbGYuc2V0U2xpZGVyQWdlKGFnZVllYXJzKTtcbiAgICAgICAgc2VsZi5zZXRTY2FmZm9sZGluZyhzY2FmZm9sZGluZyk7XG4gICAgICB9LFxuICAgICAgYXBwbHlDYWxpYnJhdGlvbigpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuYXBwbHlDYWxpYnJhdGlvbigpO1xuICAgICAgfSxcbiAgICAgIG5leHRDYXNlKCkge1xuICAgICAgICBzZWxmLm5leHRDYXNlKCk7XG4gICAgICB9LFxuICAgICAgYnV5VXBncmFkZShpZDogVXBncmFkZUlkKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmJ1eVVwZ3JhZGUoaWQpO1xuICAgICAgfSxcbiAgICAgIGRpc21pc3NNb2RhbCgpIHtcbiAgICAgICAgc2VsZi50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgICAgc2VsZi5hY3RpdmVDb25jZXB0TW9kYWwgPSBudWxsO1xuICAgICAgICBzZWxmLnVwZ3JhZGVzT3BlbiA9IGZhbHNlO1xuICAgICAgICBzZWxmLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgICBzZWxmLnJlbmRlclVJKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IENvZ25pdGl2ZVN0YWdlTGFiQXBwKCk7XG52b2lkIGFwcC5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjaGltZV9tYXN0ZXJ5J1xuICB8ICdwb3VyX3dhdGVyJ1xuICB8ICdjbG90aF93aG9vc2gnXG4gIHwgJ3NjYWxlX2NsaW5rJ1xuICB8ICd1aV9jbGljaydcbiAgfCAndWlfc2xpZGVyJ1xuICB8ICd1cGdyYWRlX3VubG9jaydcbiAgfCAnZ2VudGxlX251ZGdlJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29nbml0aXZlX3N0YWdlX2xhYl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdEFuZFVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2JnbS5tcDMnLFxuICAgICAgICBjaGltZV9tYXN0ZXJ5OiAnYXNzZXRzL2F1ZGlvL2NoaW1lX21hc3Rlcnkud2F2JyxcbiAgICAgICAgcG91cl93YXRlcjogJ2Fzc2V0cy9hdWRpby9wb3VyX3dhdGVyLndhdicsXG4gICAgICAgIGNsb3RoX3dob29zaDogJ2Fzc2V0cy9hdWRpby9jbG90aF93aG9vc2gud2F2JyxcbiAgICAgICAgc2NhbGVfY2xpbms6ICdhc3NldHMvYXVkaW8vc2NhbGVfY2xpbmsud2F2JyxcbiAgICAgICAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2JyxcbiAgICAgICAgdWlfc2xpZGVyOiAnYXNzZXRzL2F1ZGlvL3VpX3NsaWRlci53YXYnLFxuICAgICAgICB1cGdyYWRlX3VubG9jazogJ2Fzc2V0cy9hdWRpby91cGdyYWRlX3VubG9jay53YXYnLFxuICAgICAgICBnZW50bGVfbnVkZ2U6ICdhc3NldHMvYXVkaW8vZ2VudGxlX251ZGdlLndhdicsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDb25jZXB0RW50cnksXG4gIENvbmNlcHRJZCxcbiAgTGVhcm5lckNhc2UsXG4gIFNjYWZmb2xkaW5nSW5mbyxcbiAgU3RhZ2VJZCxcbiAgU3RhZ2VJbmZvLFxuICBVcGdyYWRlSXRlbSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU1RBR0VTOiBTdGFnZUluZm9bXSA9IFtcbiAge1xuICAgIGlkOiAnc2Vuc29yaW1vdG9yJyxcbiAgICBuYW1lOiAnU2Vuc29yaW1vdG9yJyxcbiAgICBzaG9ydE5hbWU6ICdTZW5zb3JpbW90b3InLFxuICAgIGFnZUxhYmVsOiAnMFx1MjAxMzIgeXJzJyxcbiAgICBtaW5BZ2U6IDAsXG4gICAgbWF4QWdlOiAyLFxuICAgIGNvbG9ySGV4OiAnI2U4NmY1MScsXG4gICAgY29sb3JJbnQ6IDB4ZTg2ZjUxLFxuICAgIHN1bW1hcnk6ICdCYWJpZXMgZXhwbG9yZSB0aHJvdWdoIHRvdWNoLCBzaWdodCwgYW5kIG1vdmVtZW50LCBkaXNjb3ZlcmluZyB0aGF0IGhpZGRlbiBvYmplY3RzIHN0aWxsIGV4aXN0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ByZW9wZXJhdGlvbmFsJyxcbiAgICBuYW1lOiAnUHJlb3BlcmF0aW9uYWwnLFxuICAgIHNob3J0TmFtZTogJ1ByZW9wZXJhdGlvbmFsJyxcbiAgICBhZ2VMYWJlbDogJzJcdTIwMTM3IHlycycsXG4gICAgbWluQWdlOiAyLFxuICAgIG1heEFnZTogNyxcbiAgICBjb2xvckhleDogJyNlOWE4MjUnLFxuICAgIGNvbG9ySW50OiAweGU5YTgyNSxcbiAgICBzdW1tYXJ5OiAnWW91bmcga2lkcyB1c2UgaW1hZ2luYXRpb24gYW5kIHdvcmRzLCBidXQgZm9jdXMgb24gb25lIHN0cmlraW5nIHZpc3VhbCB0cmFpdFx1MjAxNGxpa2UgaGVpZ2h0IG92ZXIgdm9sdW1lLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbmNyZXRlJyxcbiAgICBuYW1lOiAnQ29uY3JldGUgT3BlcmF0aW9uYWwnLFxuICAgIHNob3J0TmFtZTogJ0NvbmNyZXRlIE9wLicsXG4gICAgYWdlTGFiZWw6ICc3XHUyMDEzMTEgeXJzJyxcbiAgICBtaW5BZ2U6IDcsXG4gICAgbWF4QWdlOiAxMSxcbiAgICBjb2xvckhleDogJyM0YTlkNzYnLFxuICAgIGNvbG9ySW50OiAweDRhOWQ3NixcbiAgICBzdW1tYXJ5OiAnS2lkcyByZWFzb24gbG9naWNhbGx5IGFib3V0IHJlYWwsIGhhbmRzLW9uIG9iamVjdHMsIG1hc3RlcmluZyBjb25zZXJ2YXRpb24gYW5kIGFub3RoZXIgcGVyc29uXHUyMDE5cyBwZXJzcGVjdGl2ZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmb3JtYWwnLFxuICAgIG5hbWU6ICdGb3JtYWwgT3BlcmF0aW9uYWwnLFxuICAgIHNob3J0TmFtZTogJ0Zvcm1hbCBPcC4nLFxuICAgIGFnZUxhYmVsOiAnMTIrIHlycycsXG4gICAgbWluQWdlOiAxMSxcbiAgICBtYXhBZ2U6IDE1LFxuICAgIGNvbG9ySGV4OiAnIzNkOGZkNicsXG4gICAgY29sb3JJbnQ6IDB4M2Q4ZmQ2LFxuICAgIHN1bW1hcnk6ICdUZWVucyB0ZXN0IGFic3RyYWN0IFx1MjAxQ3doYXQtaWZcdTIwMUQgaHlwb3RoZXNlcyBzeXN0ZW1hdGljYWxseSwgaXNvbGF0aW5nIHZhcmlhYmxlcyBsaWtlIHdlaWdodCBhbmQgZGlzdGFuY2UuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBhZ2VUb1N0YWdlKGFnZVllYXJzOiBudW1iZXIpOiBTdGFnZUlkIHtcbiAgaWYgKGFnZVllYXJzIDw9IDIpIHJldHVybiAnc2Vuc29yaW1vdG9yJztcbiAgaWYgKGFnZVllYXJzIDw9IDcpIHJldHVybiAncHJlb3BlcmF0aW9uYWwnO1xuICBpZiAoYWdlWWVhcnMgPD0gMTEpIHJldHVybiAnY29uY3JldGUnO1xuICByZXR1cm4gJ2Zvcm1hbCc7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTdGFnZUluZm8oaWQ6IFN0YWdlSWQpOiBTdGFnZUluZm8ge1xuICByZXR1cm4gU1RBR0VTLmZpbmQoKHMpID0+IHMuaWQgPT09IGlkKSA/PyBTVEFHRVNbMF07XG59XG5cbmV4cG9ydCBjb25zdCBTQ0FGRk9MRElOR19MRVZFTFM6IFNjYWZmb2xkaW5nSW5mb1tdID0gW1xuICB7XG4gICAgbGV2ZWw6IDEsXG4gICAgbGFiZWw6ICdNaW5pbWFsIFByb21wdCcsXG4gICAgc2hvcnRMYWJlbDogJ01pbmltYWwnLFxuICAgIGRlc2NyaXB0aW9uOiAnU3RlcCBiYWNrIGFuZCBhc2sgb25lIG9wZW4tZW5kZWQgcXVlc3Rpb24uJyxcbiAgfSxcbiAge1xuICAgIGxldmVsOiAyLFxuICAgIGxhYmVsOiAnVmlzdWFsIEN1ZScsXG4gICAgc2hvcnRMYWJlbDogJ1Zpc3VhbCBDdWUnLFxuICAgIGRlc2NyaXB0aW9uOiAnUG9pbnQgb3V0IGEgaGVscGZ1bCB2aXN1YWwgY2x1ZSBvciBjb21wYXJpc29uLicsXG4gIH0sXG4gIHtcbiAgICBsZXZlbDogMyxcbiAgICBsYWJlbDogJ0d1aWRlZCBTdGVwcycsXG4gICAgc2hvcnRMYWJlbDogJ0d1aWRlZCcsXG4gICAgZGVzY3JpcHRpb246ICdXYWxrIHRocm91Z2ggdGhlIHB1enpsZSB0b2dldGhlciBzdGVwIGJ5IHN0ZXAuJyxcbiAgfSxcbiAge1xuICAgIGxldmVsOiA0LFxuICAgIGxhYmVsOiAnRnVsbCBEZW1vJyxcbiAgICBzaG9ydExhYmVsOiAnRnVsbCBEZW1vJyxcbiAgICBkZXNjcmlwdGlvbjogJ01vZGVsIHRoZSBmdWxsIHNvbHV0aW9uIGhhbmRzLW9uIGJlZm9yZSB0aGV5IHRyeS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RW50cnk+ID0ge1xuICB6cGQ6IHtcbiAgICBpZDogJ3pwZCcsXG4gICAgdGl0bGU6ICdab25lIG9mIFByb3hpbWFsIERldmVsb3BtZW50IChaUEQpICYgU2NhZmZvbGRpbmcnLFxuICAgIHN1YnRpdGxlOiAnRmluZGluZyB0aGUgXHUyMDFDSnVzdC1SaWdodFx1MjAxRCBDaGFsbGVuZ2UnLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnUHN5Y2hvbG9naXN0IExldiBWeWdvdHNreSBkZXNjcmliZWQgdGhlIFpvbmUgb2YgUHJveGltYWwgRGV2ZWxvcG1lbnQgKFpQRCkgYXMgdGhlIHN3ZWV0IHNwb3QgYmV0d2VlbiB3aGF0IGEgbGVhcm5lciBjYW4gYWxyZWFkeSBkbyBhbG9uZSBhbmQgd2hhdCBpcyBzdGlsbCB0b28gaGFyZC4gU2NhZmZvbGRpbmcgaXMgdGhlIHRlbXBvcmFyeSBjb2FjaGluZyB5b3UgYWRqdXN0XHUyMDE0dG9vIG11Y2ggaGVscCBjYXVzZXMgYm9yZWRvbSwgd2hpbGUgdG9vIGxpdHRsZSBjYXVzZXMgZnJ1c3RyYXRpb24hJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnQXQgaG9tZSBvciBpbiBjbGFzczogU3RhcnQgd2l0aCBhIHNtYWxsIGhpbnQgaW5zdGVhZCBvZiBnaXZpbmcgYXdheSB0aGUgYW5zd2VyLiBBcyBhIGNoaWxkIGdyb3dzIGNvbmZpZGVudCwgZmFkZSB5b3VyIGhpbnRzIGF3YXkgbGlrZSB0cmFpbmluZyB3aGVlbHMuJyxcbiAgfSxcbiAgY29uc2VydmF0aW9uOiB7XG4gICAgaWQ6ICdjb25zZXJ2YXRpb24nLFxuICAgIHRpdGxlOiAnQ29uc2VydmF0aW9uIG9mIExpcXVpZCcsXG4gICAgc3VidGl0bGU6ICdTYW1lIEFtb3VudCwgRGlmZmVyZW50IFNoYXBlJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0NvbnNlcnZhdGlvbiBpcyByZWFsaXppbmcgdGhhdCBhbiBhbW91bnQgc3RheXMgdGhlIHNhbWUgZXZlbiB3aGVuIGl0cyBjb250YWluZXIgY2hhbmdlcyBzaGFwZS4gQSA0LXllYXItb2xkIGluIHRoZSBQcmVvcGVyYXRpb25hbCBzdGFnZSBvZnRlbiB0aGlua3MgYSB0YWxsLCBza2lubnkgZ2xhc3MgaG9sZHMgXHUyMDFDbW9yZVx1MjAxRCB3YXRlciBiZWNhdXNlIHRoZSB3YXRlciBsZXZlbCByaXNlcyBoaWdoZXIhJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnVHJ5IHBvdXJpbmcgdGhlIHNhbWUgY3VwIG9mIGp1aWNlIGludG8gYSB3aWRlIGJvd2wgYW5kIGEgdGFsbCBjdXAgaW4gdGhlIGtpdGNoZW4sIHRoZW4gcG91cmluZyBpdCBiYWNrIHRvZ2V0aGVyIHRvIGhlbHAga2lkcyBkaXNjb3ZlciB0aGF0IG5vdGhpbmcgd2FzIGFkZGVkIG9yIGxvc3QuJyxcbiAgfSxcbiAgb2JqZWN0X3Blcm1hbmVuY2U6IHtcbiAgICBpZDogJ29iamVjdF9wZXJtYW5lbmNlJyxcbiAgICB0aXRsZTogJ09iamVjdCBQZXJtYW5lbmNlJyxcbiAgICBzdWJ0aXRsZTogJ091dCBvZiBTaWdodCwgU3RpbGwgVGhlcmUhJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0luIHRoZSBTZW5zb3JpbW90b3Igc3RhZ2UgKDBcdTIwMTMyIHlycyksIGluZmFudHMgZ3JhZHVhbGx5IGxlYXJuIHRoYXQgdG95cyBhbmQgcGVvcGxlIGtlZXAgZXhpc3RpbmcgZXZlbiB3aGVuIGhpZGRlbiB1bmRlciBhIGJsYW5rZXQuIEVhcmx5IG9uLCBoaWRpbmcgYSB0b3kgbWFrZXMgaXQgc2VlbSBnb25lXHUyMDE0d2hpY2ggaXMgd2h5IHBlZWstYS1ib28gaXMgc28gbWFnaWNhbCEnLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdQbGF5IGdlbnRsZSBoaWRlLWFuZC1maW5kIGdhbWVzIHdpdGggYSBjdXAgb3Igc29mdCBjbG90aC4gTGV0dGluZyBhIGJhYnkgc2VlIGEgY29ybmVyIG9mIHRoZSB0b3kgcGVla2luZyBvdXQgaXMgYSBjbGFzc2ljIHdheSB0byBzY2FmZm9sZCBvYmplY3QgcGVybWFuZW5jZS4nLFxuICB9LFxuICB0aGVvcnlfb2ZfbWluZDoge1xuICAgIGlkOiAndGhlb3J5X29mX21pbmQnLFxuICAgIHRpdGxlOiAnVGhlb3J5IG9mIE1pbmQnLFxuICAgIHN1YnRpdGxlOiAnU2VlaW5nIFRocm91Z2ggU29tZW9uZSBFbHNlXHUyMDE5cyBFeWVzJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ1RoZW9yeSBvZiBNaW5kIGlzIHVuZGVyc3RhbmRpbmcgdGhhdCBvdGhlciBwZW9wbGUgaGF2ZSB0aGVpciBvd24gdGhvdWdodHMgYW5kIGJlbGllZnNcdTIwMTR3aGljaCBjYW4gZGlmZmVyIGZyb20gd2hhdCB5b3Uga25vdyEgQXJvdW5kIGFnZXMgNCB0byA3LCBjaGlsZHJlbiBzaGlmdCBmcm9tIGFzc3VtaW5nIGV2ZXJ5b25lIGtub3dzIHdoYXQgdGhleSBzYXcgdG8gcHJlZGljdGluZyB3aGF0IGEgZnJpZW5kIGZhbHNlbHkgYmVsaWV2ZXMuJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnV2hlbiByZWFkaW5nIHN0b3J5Ym9va3MgdG9nZXRoZXIsIHBhdXNlIGFuZCBhc2s6IFx1MjAxQ1doYXQgZG9lcyB0aGlzIGNoYXJhY3RlciB0aGluayBoYXBwZW5lZD9cdTIwMUQgSXQgYnVpbGRzIGVtcGF0aHkgYW5kIHBlcnNwZWN0aXZlLXRha2luZyBza2lsbHMuJyxcbiAgfSxcbiAgaHlwb3RoZXRpY2FsX2xvZ2ljOiB7XG4gICAgaWQ6ICdoeXBvdGhldGljYWxfbG9naWMnLFxuICAgIHRpdGxlOiAnSHlwb3RoZXRpY2FsLURlZHVjdGl2ZSBSZWFzb25pbmcnLFxuICAgIHN1YnRpdGxlOiAnVGVzdGluZyBPbmUgVmFyaWFibGUgYXQgYSBUaW1lJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0luIHRoZSBGb3JtYWwgT3BlcmF0aW9uYWwgc3RhZ2UgKDEyKyB5cnMpLCBsZWFybmVycyBjYW4gaW1hZ2luZSBcdTIwMUN3aGF0LWlmXHUyMDFEIHNjZW5hcmlvcyBhbmQgZGVzaWduIGZhaXIgZXhwZXJpbWVudHNcdTIwMTRsaWtlIGNoYW5naW5nIG9ubHkgdGhlIHdlaWdodCBPUiBvbmx5IHRoZSBkaXN0YW5jZSBvbiBhIGJhbGFuY2Ugc2NhbGUgdG8gZGlzY292ZXIgdGhlIHJ1bGUgKFdlaWdodCBcdTAwRDcgRGlzdGFuY2UpLicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ0luIHNjaWVuY2UgZmFpcnMsIGNvb2tpbmcsIG9yIGRlYnVnZ2luZyBjb2RlLCBwcmFjdGljZSBjaGFuZ2luZyBqdXN0IG9uZSBpbmdyZWRpZW50IG9yIHNldHRpbmcgYXQgYSB0aW1lIHNvIHlvdSBjYW4gdGVsbCB3aGljaCBjaGFuZ2UgYWN0dWFsbHkgY2F1c2VkIHRoZSByZXN1bHQuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBVUEdSQURFUzogVXBncmFkZUl0ZW1bXSA9IFtcbiAge1xuICAgIGlkOiAnYmVha2VyX21hcmtpbmdzJyxcbiAgICBuYW1lOiAnR3JhZHVhdGVkIEJlYWtlciBNYXJraW5ncycsXG4gICAgY29zdDogNDAsXG4gICAgaWNvbjogJ1x1RDgzRVx1RERFQScsXG4gICAgZGVzY3JpcHRpb246ICdBZGRzIGNyaXNwIG1MIG1lYXN1cmVtZW50IGxpbmVzIGFuZCBtYXRjaGluZyB2b2x1bWUgbGFiZWxzIHRvIENvbnNlcnZhdGlvbiBiZWFrZXJzLicsXG4gICAgYm9udXNUYWc6ICcrMTUgcHRzIG9uIENvbnNlcnZhdGlvbicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3pwZF9tZXRlcicsXG4gICAgbmFtZTogJ1pQRCBTd2VldC1TcG90IE1ldGVyJyxcbiAgICBjb3N0OiA1MCxcbiAgICBpY29uOiAnXHVEODNDXHVERkFGJyxcbiAgICBkZXNjcmlwdGlvbjogJ0hpZ2hsaWdodHMgdGhlIGxlYXJuZXJcdTIwMTlzIFpvbmUgb2YgUHJveGltYWwgRGV2ZWxvcG1lbnQgcmFuZ2UgcmlnaHQgb24gdGhlIFNjYWZmb2xkaW5nIGJhci4nLFxuICAgIGJvbnVzVGFnOiAnU2hvd3MgWlBEIEd1aWRlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAneHJheV9jbG90aCcsXG4gICAgbmFtZTogJ1RyYW5zcGFyZW50IFgtUmF5IENsb3RoJyxcbiAgICBjb3N0OiA2MCxcbiAgICBpY29uOiAnXHVEODNEXHVERDBEJyxcbiAgICBkZXNjcmlwdGlvbjogJ1JldmVhbHMgYSBzb2Z0IGRhc2hlZCBzaWxob3VldHRlIG9mIHRoZSBoaWRkZW4gdG95IGR1cmluZyBPYmplY3QgUGVybWFuZW5jZSBkZW1vcy4nLFxuICAgIGJvbnVzVGFnOiAnKzE1IHB0cyBvbiBQZXJtYW5lbmNlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGhvdWdodF9sZW5zJyxcbiAgICBuYW1lOiAnUGVyc3BlY3RpdmUgVGhvdWdodCBMZW5zJyxcbiAgICBjb3N0OiA3NSxcbiAgICBpY29uOiAnXHVEODNEXHVEQ0ExJyxcbiAgICBkZXNjcmlwdGlvbjogJ0Rpc3BsYXlzIFNhbVx1MjAxOXMgYmVsaWVmIGNsb3VkIGluIFRoZW9yeSBvZiBNaW5kICYgVG9ycXVlIGVxdWF0aW9ucyBvbiB0aGUgQmFsYW5jZSBTY2FsZS4nLFxuICAgIGJvbnVzVGFnOiAnKzIwIHB0cyBvbiBQZXJzcGVjdGl2ZS9Mb2dpYycsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ0FTRVM6IExlYXJuZXJDYXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ2Nhc2VfMV9tYXlhX2NvbnNlcnZhdGlvbicsXG4gICAgc3R1ZGVudE5hbWU6ICdNYXlhJyxcbiAgICBhZ2VMYWJlbDogJzQgeWVhcnMgb2xkJyxcbiAgICBhZ2VZZWFyczogNCxcbiAgICBzcHJpdGVLZXk6ICdzdHVkZW50X3ByZXNjaG9vbCcsXG4gICAgZGVtb1R5cGU6ICdjb25zZXJ2YXRpb24nLFxuICAgIGRlbW9CdXR0b25MYWJlbDogJ1BvdXIgV2F0ZXInLFxuICAgIHRhcmdldFN0YWdlOiAncHJlb3BlcmF0aW9uYWwnLFxuICAgIHpwZE1pbjogMyxcbiAgICB6cGRNYXg6IDMsXG4gICAgaW50cm9Db25jZXB0OiAnY29uc2VydmF0aW9uJyxcbiAgICBvYnNlcnZhdGlvbkNsdWU6ICdXYXRjaGVzIHRoZSB0YWxsIGdsYXNzIGZpbGwgdXAgYW5kIGdhc3BzOiBcdTIwMUNXaG9hLCBub3cgaXQgaGFzIE1PUkUgd2F0ZXIhXHUyMDFEIE5lZWRzIGd1aWRlZCBzdGVwLWJ5LXN0ZXAgY29tcGFyaXNvbi4nLFxuICAgIGRlbW9SZWFjdGlvblByZTogJ1x1MjAxQ0JvdGggd2lkZSBiZWFrZXJzIG1hdGNoISBMZXRcdTIwMTlzIHNlZSB3aGF0IGhhcHBlbnMgd2hlbiB3ZSBwb3VyLi4uXHUyMDFEJyxcbiAgICBkZW1vUmVhY3Rpb25Qb3N0OiAnXHUyMDFDSGV5ISBUaGUgdGFsbCBza2lubnkgZ2xhc3MgaXMgd2F5IGhpZ2hlclx1MjAxNHNvIGl0IG11c3QgaGF2ZSBNT1JFIVx1MjAxRCcsXG4gICAgdGhvdWdodExlbnNUZXh0OiAnTWF5YSBmb2N1c2VzIG9ubHkgb24gaGVpZ2h0LCBub3Qgd2lkdGguJyxcbiAgICBtYXN0ZXJ5SW5zaWdodDogJ0dyZWF0IGNhbGlicmF0aW9uISBBdCBhZ2UgNCAoUHJlb3BlcmF0aW9uYWwpLCBNYXlhIGZvY3VzZXMgb24gaGVpZ2h0LiBHdWlkZWQgc3RlcC1ieS1zdGVwIHBvdXJpbmcgYmFjayBhbmQgZm9ydGgga2VlcHMgaGVyIHJpZ2h0IGluIGhlciBaUEQuJyxcbiAgICBiYXNlUG9pbnRzOiA0NSxcbiAgICBkZW1vVmFyaWFudDogJ25vdmljZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfMl9taWxvX3Blcm1hbmVuY2UnLFxuICAgIHN0dWRlbnROYW1lOiAnQmFieSBNaWxvJyxcbiAgICBhZ2VMYWJlbDogJzcgbW9udGhzIG9sZCcsXG4gICAgYWdlWWVhcnM6IDEsXG4gICAgc3ByaXRlS2V5OiAnc3R1ZGVudF9pbmZhbnQnLFxuICAgIGRlbW9UeXBlOiAnb2JqZWN0X3Blcm1hbmVuY2UnLFxuICAgIGRlbW9CdXR0b25MYWJlbDogJ0hpZGUgVG95JyxcbiAgICB0YXJnZXRTdGFnZTogJ3NlbnNvcmltb3RvcicsXG4gICAgenBkTWluOiA0LFxuICAgIHpwZE1heDogNCxcbiAgICBpbnRyb0NvbmNlcHQ6ICdvYmplY3RfcGVybWFuZW5jZScsXG4gICAgb2JzZXJ2YXRpb25DbHVlOiAnUmVhY2hlcyBmb3IgdGhlIHdvb2RlbiBkdWNrIHdoZW4gdmlzaWJsZSwgYnV0IGJsaW5rcyBpbiBzdXJwcmlzZSB0aGUgbW9tZW50IHRoZSBjbG90aCBjb3ZlcnMgaXQuIE5lZWRzIGEgZnVsbCBoYW5kcy1vbiBkZW1vIScsXG4gICAgZGVtb1JlYWN0aW9uUHJlOiAnXHUyMDFDT29oISBZZWxsb3cgZHVja3khXHUyMDFEIChNaWxvIHJlYWNoZXMgZWFnZXJseSknLFxuICAgIGRlbW9SZWFjdGlvblBvc3Q6ICdcdTIwMUNIdWg/IFdoZXJlIGRpZCBkdWNreSBnbz9cdTIwMUQgKExvb2tzIGF3YXkgcHV6emxlZCknLFxuICAgIHRob3VnaHRMZW5zVGV4dDogJ1RvIE1pbG8sIGhpZGRlbiA9IHZhbmlzaGVkIScsXG4gICAgbWFzdGVyeUluc2lnaHQ6ICdTcG90IG9uISBBdCA3IG1vbnRocyAoU2Vuc29yaW1vdG9yKSwgTWlsbyBpcyBqdXN0IGJlZ2lubmluZyBPYmplY3QgUGVybWFuZW5jZVx1MjAxNGEgd2FybSBGdWxsIERlbW8gb2YgbGlmdGluZyB0aGUgY2xvdGggdW5sb2NrcyBoaXMgY3VyaW9zaXR5LicsXG4gICAgYmFzZVBvaW50czogNDUsXG4gICAgZGVtb1ZhcmlhbnQ6ICdub3ZpY2UnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzNfbGVvX2NvbnNlcnZhdGlvbicsXG4gICAgc3R1ZGVudE5hbWU6ICdMZW8nLFxuICAgIGFnZUxhYmVsOiAnOSB5ZWFycyBvbGQnLFxuICAgIGFnZVllYXJzOiA5LFxuICAgIHNwcml0ZUtleTogJ3N0dWRlbnRfZWxlbWVudGFyeScsXG4gICAgZGVtb1R5cGU6ICdjb25zZXJ2YXRpb24nLFxuICAgIGRlbW9CdXR0b25MYWJlbDogJ1BvdXIgV2F0ZXInLFxuICAgIHRhcmdldFN0YWdlOiAnY29uY3JldGUnLFxuICAgIHpwZE1pbjogMSxcbiAgICB6cGRNYXg6IDIsXG4gICAgaW50cm9Db25jZXB0OiAnenBkJyxcbiAgICBvYnNlcnZhdGlvbkNsdWU6ICdBbHJlYWR5IHVuZGVyc3RhbmRzIGVxdWFsIHZvbHVtZSEgSWYgeW91IG92ZXItZXhwbGFpbiB3aXRoIGEgZnVsbCBkZW1vLCBMZW8gZ2V0cyBib3JlZC4gR2l2ZSBqdXN0IGEgTWluaW1hbCBQcm9tcHQgb3IgVmlzdWFsIEN1ZS4nLFxuICAgIGRlbW9SZWFjdGlvblByZTogJ1x1MjAxQ0Vhc3lcdTIwMTR0aG9zZSB0d28gd2lkZSBiZWFrZXJzIGhvbGQgdGhlIGV4YWN0IHNhbWUgYW1vdW50Llx1MjAxRCcsXG4gICAgZGVtb1JlYWN0aW9uUG9zdDogJ1x1MjAxQ1N0aWxsIHRoZSBzYW1lIHdhdGVyISBJdFx1MjAxOXMgdGFsbGVyLCBzdXJlLCBidXQgdGhlIGdsYXNzIGlzIHNraW5uaWVyLlx1MjAxRCcsXG4gICAgdGhvdWdodExlbnNUZXh0OiAnTGVvIG1lbnRhbGx5IHJldmVyc2VzIHRoZSBwb3VyIScsXG4gICAgbWFzdGVyeUluc2lnaHQ6ICdXZWxsIGNhbGlicmF0ZWQhIEluIENvbmNyZXRlIE9wZXJhdGlvbmFsICg3XHUyMDEzMTEgeXJzKSwgTGVvIGFscmVhZHkgZ3Jhc3BzIGNvbnNlcnZhdGlvblx1MjAxNHN0ZXBwaW5nIGJhY2sgdG8gbGlnaHQgc2NhZmZvbGRpbmcgcHJldmVudHMgYm9yZWRvbS4nLFxuICAgIGJhc2VQb2ludHM6IDUwLFxuICAgIGRlbW9WYXJpYW50OiAnbWFzdGVyeScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfNF9tYXlhX3RvbScsXG4gICAgc3R1ZGVudE5hbWU6ICdNYXlhJyxcbiAgICBhZ2VMYWJlbDogJzQgeWVhcnMgb2xkJyxcbiAgICBhZ2VZZWFyczogNCxcbiAgICBzcHJpdGVLZXk6ICdzdHVkZW50X3ByZXNjaG9vbCcsXG4gICAgZGVtb1R5cGU6ICd0aGVvcnlfb2ZfbWluZCcsXG4gICAgZGVtb0J1dHRvbkxhYmVsOiAnUnVuIFN3YXAnLFxuICAgIHRhcmdldFN0YWdlOiAncHJlb3BlcmF0aW9uYWwnLFxuICAgIHpwZE1pbjogMyxcbiAgICB6cGRNYXg6IDMsXG4gICAgaW50cm9Db25jZXB0OiAndGhlb3J5X29mX21pbmQnLFxuICAgIG9ic2VydmF0aW9uQ2x1ZTogJ1NlZXMgdGhlIG1hcmJsZSBtb3ZlIHdoaWxlIFNhbSBpcyBhd2F5LCBhbmQgYXNzdW1lcyBTYW0gd2lsbCBsb29rIGluIHRoZSBuZXcgWWVsbG93IEJveC4gTmVlZHMgR3VpZGVkIFN0ZXBzIHRvIGltYWdpbmUgU2FtXHUyMDE5cyB2aWV3LicsXG4gICAgZGVtb1JlYWN0aW9uUHJlOiAnXHUyMDFDU2FtIHB1dCB0aGUgcmVkIG1hcmJsZSBpbiB0aGUgQmx1ZSBCb3ggYmVmb3JlIGxlYXZpbmchXHUyMDFEJyxcbiAgICBkZW1vUmVhY3Rpb25Qb3N0OiAnXHUyMDFDU2FtIHdpbGwgb3BlbiB0aGUgWWVsbG93IEJveFx1MjAxNGJlY2F1c2UgdGhhdFx1MjAxOXMgd2hlcmUgaXQgaXMgbm93IVx1MjAxRCcsXG4gICAgdGhvdWdodExlbnNUZXh0OiAnU2FtIG5ldmVyIHNhdyB0aGUgc3dhcFx1MjAxNGhlIHN0aWxsIHRoaW5rcyBCbHVlIEJveCEnLFxuICAgIG1hc3RlcnlJbnNpZ2h0OiAnQXdlc29tZSEgUHJlb3BlcmF0aW9uYWwgbGVhcm5lcnMgYXJlIHN0aWxsIGJ1aWxkaW5nIFRoZW9yeSBvZiBNaW5kLiBXYWxraW5nIHRocm91Z2ggd2hhdCBTYW0gc2F3IHZzLiBtaXNzZWQga2VlcHMgTWF5YSBpbiBoZXIgWlBELicsXG4gICAgYmFzZVBvaW50czogNTUsXG4gICAgZGVtb1ZhcmlhbnQ6ICdub3ZpY2UnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzVfem9lX2JhbGFuY2UnLFxuICAgIHN0dWRlbnROYW1lOiAnWm9lJyxcbiAgICBhZ2VMYWJlbDogJzE0IHllYXJzIG9sZCcsXG4gICAgYWdlWWVhcnM6IDE0LFxuICAgIHNwcml0ZUtleTogJ3N0dWRlbnRfdGVlbicsXG4gICAgZGVtb1R5cGU6ICdiYWxhbmNlX3NjYWxlJyxcbiAgICBkZW1vQnV0dG9uTGFiZWw6ICdUZXN0IFNjYWxlJyxcbiAgICB0YXJnZXRTdGFnZTogJ2Zvcm1hbCcsXG4gICAgenBkTWluOiAxLFxuICAgIHpwZE1heDogMixcbiAgICBpbnRyb0NvbmNlcHQ6ICdoeXBvdGhldGljYWxfbG9naWMnLFxuICAgIG9ic2VydmF0aW9uQ2x1ZTogJ1N5c3RlbWF0aWNhbGx5IHRlc3RzIHdlaWdodCBcdTAwRDcgZGlzdGFuY2Ugb24gdGhlIGJhbGFuY2UgYmVhbS4gTmVlZHMgb25seSBhIE1pbmltYWwgUHJvbXB0IG9yIFZpc3VhbCBDdWVcdTIwMTRoZWF2eSBoYW5kLWhvbGRpbmcgYm9yZXMgaGVyIScsXG4gICAgZGVtb1JlYWN0aW9uUHJlOiAnXHUyMDFDTGV0XHUyMDE5cyBpc29sYXRlIG9uZSB2YXJpYWJsZTogMiB3ZWlnaHRzIGF0IHBlZyAzIHZzLiAzIHdlaWdodHMgYXQgcGVnIDIuXHUyMDFEJyxcbiAgICBkZW1vUmVhY3Rpb25Qb3N0OiAnXHUyMDFDQmFsYW5jZWQhIDIgXHUwMEQ3IDMgPSA2IGFuZCAzIFx1MDBENyAyID0gNi4gVG9ycXVlIHJ1bGVzIGhvbGQhXHUyMDFEJyxcbiAgICB0aG91Z2h0TGVuc1RleHQ6ICdMZWZ0IFRvcnF1ZSAoMlx1MDBENzM9NikgPSBSaWdodCBUb3JxdWUgKDNcdTAwRDcyPTYpJyxcbiAgICBtYXN0ZXJ5SW5zaWdodDogJ0JyaWxsaWFudCEgRm9ybWFsIE9wZXJhdGlvbmFsIHRlZW5zIHRocml2ZSBvbiBpbmRlcGVuZGVudCBoeXBvdGhlc2lzIHRlc3Rpbmcgd2l0aCBsaWdodCBzY2FmZm9sZGluZy4nLFxuICAgIGJhc2VQb2ludHM6IDYwLFxuICAgIGRlbW9WYXJpYW50OiAnbWFzdGVyeScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfNl9taWxvX3BlZWthYm9vJyxcbiAgICBzdHVkZW50TmFtZTogJ0JhYnkgTWlsbycsXG4gICAgYWdlTGFiZWw6ICcxNiBtb250aHMgb2xkJyxcbiAgICBhZ2VZZWFyczogMS41LFxuICAgIHNwcml0ZUtleTogJ3N0dWRlbnRfaW5mYW50JyxcbiAgICBkZW1vVHlwZTogJ29iamVjdF9wZXJtYW5lbmNlJyxcbiAgICBkZW1vQnV0dG9uTGFiZWw6ICdIaWRlIFRveScsXG4gICAgdGFyZ2V0U3RhZ2U6ICdzZW5zb3JpbW90b3InLFxuICAgIHpwZE1pbjogMixcbiAgICB6cGRNYXg6IDMsXG4gICAgaW50cm9Db25jZXB0OiAnb2JqZWN0X3Blcm1hbmVuY2UnLFxuICAgIG9ic2VydmF0aW9uQ2x1ZTogJ01pbG8gaXMgb2xkZXIgbm93ISBIZSB3YXRjaGVzIHRoZSBjbG90aCBjbG9zZWx5IGFuZCB0cmllcyB0byB0dWcgaXQgb2ZmXHUyMDE0YSBWaXN1YWwgQ3VlIG9yIEd1aWRlZCBTdGVwIGtlZXBzIGhpbSBlbmdhZ2VkIHdpdGhvdXQgdGFraW5nIG92ZXIuJyxcbiAgICBkZW1vUmVhY3Rpb25QcmU6ICdcdTIwMUNEdWNreSFcdTIwMUQgKE1pbG8gd2F0Y2hlcyB5b3VyIGhhbmRzIGNhcmVmdWxseSknLFxuICAgIGRlbW9SZWFjdGlvblBvc3Q6ICdcdTIwMUNQZWVrLWEtYm9vIVx1MjAxRCAoTWlsbyByZWFjaGVzIHJpZ2h0IGZvciB0aGUgbHVtcCB1bmRlciB0aGUgY2xvdGghKScsXG4gICAgdGhvdWdodExlbnNUZXh0OiAnTWlsbyByZW1lbWJlcnMgdGhlIGR1Y2sgaXMgc3RpbGwgdW5kZXIgdGhlIGNsb3RoIScsXG4gICAgbWFzdGVyeUluc2lnaHQ6ICdOaWNlIGFkanVzdG1lbnQhIEFzIE1pbG8gZ3Jvd3Mgd2l0aGluIFNlbnNvcmltb3RvciwgcmVkdWNpbmcgc2NhZmZvbGRpbmcgZnJvbSBGdWxsIERlbW8gdG8gYSBWaXN1YWwgQ3VlIG1hdGNoZXMgaGlzIGV4cGFuZGluZyBaUEQuJyxcbiAgICBiYXNlUG9pbnRzOiA1NSxcbiAgICBkZW1vVmFyaWFudDogJ2RldmVsb3BpbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzdfbGVvX3RvbScsXG4gICAgc3R1ZGVudE5hbWU6ICdMZW8nLFxuICAgIGFnZUxhYmVsOiAnOSB5ZWFycyBvbGQnLFxuICAgIGFnZVllYXJzOiA5LFxuICAgIHNwcml0ZUtleTogJ3N0dWRlbnRfZWxlbWVudGFyeScsXG4gICAgZGVtb1R5cGU6ICd0aGVvcnlfb2ZfbWluZCcsXG4gICAgZGVtb0J1dHRvbkxhYmVsOiAnUnVuIFN3YXAnLFxuICAgIHRhcmdldFN0YWdlOiAnY29uY3JldGUnLFxuICAgIHpwZE1pbjogMSxcbiAgICB6cGRNYXg6IDIsXG4gICAgaW50cm9Db25jZXB0OiAndGhlb3J5X29mX21pbmQnLFxuICAgIG9ic2VydmF0aW9uQ2x1ZTogJ1F1aWNrbHkgdHJhY2tzIHdoYXQgU2FtIHNhdyBiZWZvcmUgbGVhdmluZyB0aGUgcm9vbS4gR2l2ZSBhIE1pbmltYWwgUHJvbXB0IG9yIFZpc3VhbCBDdWUgc28gaGUgY2FuIGV4cGxhaW4gaGlzIHJlYXNvbmluZyBpbmRlcGVuZGVudGx5IScsXG4gICAgZGVtb1JlYWN0aW9uUHJlOiAnXHUyMDFDU2FtIHNhdyB0aGUgbWFyYmxlIGdvIGluIHRoZSBCbHVlIEJveCwgdGhlbiBzdGVwcGVkIG91dC4uLlx1MjAxRCcsXG4gICAgZGVtb1JlYWN0aW9uUG9zdDogJ1x1MjAxQ1NhbSB3aWxsIGNoZWNrIHRoZSBCbHVlIEJveCEgSGUgd2Fzblx1MjAxOXQgaGVyZSB3aGVuIGl0IG1vdmVkLlx1MjAxRCcsXG4gICAgdGhvdWdodExlbnNUZXh0OiAnTGVvIHNlcGFyYXRlcyBoaXMga25vd2xlZGdlIGZyb20gU2FtXHUyMDE5cyBiZWxpZWYuJyxcbiAgICBtYXN0ZXJ5SW5zaWdodDogJ0V4Y2VsbGVudCEgQ29uY3JldGUgT3BlcmF0aW9uYWwgbGVhcm5lcnMgZ3Jhc3AgZmFsc2UtYmVsaWVmIHBlcnNwZWN0aXZlcyByZWFkaWx5XHUyMDE0bGlnaHQgc2NhZmZvbGRpbmcgbGV0cyBMZW8gc2hpbmUuJyxcbiAgICBiYXNlUG9pbnRzOiA2MCxcbiAgICBkZW1vVmFyaWFudDogJ21hc3RlcnknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzhfem9lX2NoYWxsZW5nZScsXG4gICAgc3R1ZGVudE5hbWU6ICdab2UnLFxuICAgIGFnZUxhYmVsOiAnMTUgeWVhcnMgb2xkJyxcbiAgICBhZ2VZZWFyczogMTUsXG4gICAgc3ByaXRlS2V5OiAnc3R1ZGVudF90ZWVuJyxcbiAgICBkZW1vVHlwZTogJ2JhbGFuY2Vfc2NhbGUnLFxuICAgIGRlbW9CdXR0b25MYWJlbDogJ1Rlc3QgU2NhbGUnLFxuICAgIHRhcmdldFN0YWdlOiAnZm9ybWFsJyxcbiAgICB6cGRNaW46IDEsXG4gICAgenBkTWF4OiAxLFxuICAgIGludHJvQ29uY2VwdDogJ2h5cG90aGV0aWNhbF9sb2dpYycsXG4gICAgb2JzZXJ2YXRpb25DbHVlOiAnQ2Fwc3RvbmUgY2hhbGxlbmdlISBab2Ugd2FudHMgdG8gZGVzaWduIGhlciBvd24gbXVsdGktd2VpZ2h0IHRvcnF1ZSBwcm9vZiBjb21wbGV0ZWx5IHNvbG9cdTIwMTRvbmx5IGEgTWluaW1hbCBQcm9tcHQgc3RheXMgaW4gaGVyIFpQRC4nLFxuICAgIGRlbW9SZWFjdGlvblByZTogJ1x1MjAxQ0dpdmUgbWUgYSB0b3VnaCB1bmJhbGFuY2VkIHNldHVwXHUyMDE0SVx1MjAxOWxsIHByZWRpY3QgdGhlIGV4YWN0IHBlZyB0byBsZXZlbCBpdC5cdTIwMUQnLFxuICAgIGRlbW9SZWFjdGlvblBvc3Q6ICdcdTIwMUM0IFx1MDBENyAyID0gOCBvbiB0aGUgbGVmdCwgc28gMiB3ZWlnaHRzIGF0IHBlZyA0IGJhbGFuY2VzIGl0IGNsZWFubHkhXHUyMDFEJyxcbiAgICB0aG91Z2h0TGVuc1RleHQ6ICdMZWZ0ICg0XHUwMEQ3Mj04KSA9IFJpZ2h0ICgyXHUwMEQ3ND04KSBcdTIwMTQgU3lzdGVtYXRpYyBQcm9vZiEnLFxuICAgIG1hc3RlcnlJbnNpZ2h0OiAnTWFzdGVyIEVkdWNhdG9yISBZb3UgY2FsaWJyYXRlZCBab2VcdTIwMTlzIEZvcm1hbCBPcGVyYXRpb25hbCBjYXBzdG9uZSB3aXRoIE1pbmltYWwgUHJvbXB0IHNjYWZmb2xkaW5nXHUyMDE0cHVyZSBaUEQgbWFzdGVyeSEnLFxuICAgIGJhc2VQb2ludHM6IDc1LFxuICAgIGRlbW9WYXJpYW50OiAnbWFzdGVyeScsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHtcbiAgTGVhcm5lckNhc2UsXG4gIFNjYWZmb2xkaW5nTGV2ZWwsXG4gIFN0YWdlSWQsXG4gIFVwZ3JhZGVJZCxcbiAgWnBkU3RhdGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGdldFN0YWdlSW5mbyB9IGZyb20gJy4uL2RhdGEvY3VycmljdWx1bSc7XG5cbmludGVyZmFjZSBNYXN0ZXJ5V2F2ZVJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBsaW5lV2lkdGg6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrbGVQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICBueDogbnVtYmVyO1xuICBueTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRhYmxlT3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkdXN0R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3R1ZGVudFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIHByaXZhdGUgdGhvdWdodEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRob3VnaHRTdGF0dXNUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGhvdWdodFF1b3RlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGRlbW9HcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkZW1vTGFiZWxBITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZGVtb0xhYmVsQiE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGRlbW9IaXRab25lITogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG4gIHByaXZhdGUgd2F2ZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZsb2F0aW5nUG9pbnRzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgYWN0aXZlQ2FzZTogTGVhcm5lckNhc2UgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0aXRsZU1vZGUgPSB0cnVlO1xuICBwcml2YXRlIHNlbGVjdGVkU3RhZ2U6IFN0YWdlSWQgPSAncHJlb3BlcmF0aW9uYWwnO1xuICBwcml2YXRlIHNjYWZmb2xkaW5nOiBTY2FmZm9sZGluZ0xldmVsID0gMjtcbiAgcHJpdmF0ZSB6cGRTdGF0ZTogWnBkU3RhdGUgPSAnenBkJztcbiAgcHJpdmF0ZSB1cGdyYWRlczogU2V0PFVwZ3JhZGVJZD4gPSBuZXcgU2V0KCk7XG5cbiAgcHJpdmF0ZSBkZW1vUGxheWluZyA9IGZhbHNlO1xuICBwcml2YXRlIGRlbW9QbGF5ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkZW1vUHJvZ3Jlc3MgPSAwOyAvLyAwIHRvIDFcbiAgcHJpdmF0ZSBlbGFwc2VkVGltZSA9IDA7XG4gIHByaXZhdGUgc3R1ZGVudEJhc2VZID0gMDtcbiAgcHJpdmF0ZSBzdHVkZW50QmFzZVNjYWxlID0gMC41NTtcbiAgcHJpdmF0ZSBzdHVkZW50SG9wT2Zmc2V0ID0gMDtcbiAgcHJpdmF0ZSBleHByZXNzaW9uRnJhbWUgPSAwO1xuXG4gIC8vIExheW91dCBhbmNob3JzXG4gIHByaXZhdGUgc3R1ZGVudFggPSAzNjA7XG4gIHByaXZhdGUgc3R1ZGVudFkgPSAzODA7XG4gIHByaXZhdGUgYXBwYXJhdHVzWCA9IDc2MDtcbiAgcHJpdmF0ZSBhcHBhcmF0dXNZID0gNDIwO1xuICBwcml2YXRlIGFwcGFyYXR1c1NjYWxlID0gMTtcbiAgcHJpdmF0ZSB0aG91Z2h0WCA9IDM2MDtcbiAgcHJpdmF0ZSB0aG91Z2h0WSA9IDE3MDtcblxuICBwcml2YXRlIHdhdmVSaW5nczogTWFzdGVyeVdhdmVSaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya2xlczogU3BhcmtsZVBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBkdXN0TW90ZXM6IER1c3RNb3RlW10gPSBbXTtcblxuICBwcml2YXRlIG9uVGFibGVEZW1vQ2xpY2s/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gIH1cblxuICBzZXRDYWxsYmFja3MoY2JzOiB7XG4gICAgb25UYWJsZURlbW9DbGljazogKCkgPT4gdm9pZDtcbiAgICBvblJlYWR5OiAoKSA9PiB2b2lkO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5vblRhYmxlRGVtb0NsaWNrID0gY2JzLm9uVGFibGVEZW1vQ2xpY2s7XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2sgPSBjYnMub25SZWFkeTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjbGFzc3Jvb21fYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NsYXNzcm9vbV9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ3N0dWRlbnRfaW5mYW50JywgJ2Fzc2V0cy9zcHJpdGVzL3N0dWRlbnRfaW5mYW50XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnc3R1ZGVudF9wcmVzY2hvb2wnLCAnYXNzZXRzL3Nwcml0ZXMvc3R1ZGVudF9wcmVzY2hvb2xfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDUxMixcbiAgICAgIGZyYW1lSGVpZ2h0OiA1MTIsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdzdHVkZW50X2VsZW1lbnRhcnknLCAnYXNzZXRzL3Nwcml0ZXMvc3R1ZGVudF9lbGVtZW50YXJ5XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnc3R1ZGVudF90ZWVuJywgJ2Fzc2V0cy9zcHJpdGVzL3N0dWRlbnRfdGVlbl80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRUaW1lID0gMDtcbiAgICB0aGlzLmRlbW9QbGF5aW5nID0gZmFsc2U7XG4gICAgdGhpcy5kZW1vUGxheWVkID0gZmFsc2U7XG4gICAgdGhpcy5kZW1vUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMud2F2ZVJpbmdzID0gW107XG4gICAgdGhpcy5zcGFya2xlcyA9IFtdO1xuXG4gICAgdGhpcy5kdXN0TW90ZXMgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiAxOCB9LCAoXywgaSkgPT4gKHtcbiAgICAgIG54OiAoaSAqIDAuMDY3ICsgMC4wNSkgJSAwLjkyLFxuICAgICAgbnk6IChpICogMC4xMTMgKyAwLjA4KSAlIDAuNjUsXG4gICAgICByYWRpdXM6IDIgKyAoaSAlIDMpICogMS4zLFxuICAgICAgc3BlZWQ6IDAuMjUgKyAoaSAlIDQpICogMC4xMixcbiAgICAgIHBoYXNlOiBpICogMS4xLFxuICAgIH0pKTtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjbGFzc3Jvb21fYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZHVzdEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIHRoaXMuc3R1ZGVudFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuc3ByaXRlKDAsIDAsICdzdHVkZW50X3ByZXNjaG9vbCcsIDApXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC45OClcbiAgICAgIC5zZXREZXB0aCg0KTtcblxuICAgIC8vIFN1YnRsZSB3b29kZW4gbGFiIHRhYmxlIGVkZ2Ugb3ZlcmxheSBzbyBzdHVkZW50IHNpdHMgbmF0dXJhbGx5IGJlaGluZCB0aGUgZGVza1xuICAgIHRoaXMudGFibGVPdmVybGF5ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIEludGVyYWN0aXZlIGFwcGFyYXR1cyBsYXllclxuICAgIHRoaXMuZGVtb0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcbiAgICB0aGlzLmRlbW9MYWJlbEEgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzNjMjYxNCcsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmZmY5ZWMnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDcsIHk6IDMgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5kZW1vTGFiZWxCID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMxYjVlM2QnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZTdmOWVmJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoOSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMuZGVtb0hpdFpvbmUgPSB0aGlzLmFkZFxuICAgICAgLnpvbmUoMCwgMCwgMjYwLCAyMDApXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMClcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICB0aGlzLmRlbW9IaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMub25UYWJsZURlbW9DbGljaz8uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBUaG91Z2h0IGJ1YmJsZSB3aXRoIGFjdGl2ZSBsZWFybmluZyBzdGFnZSBwaXBzXG4gICAgdGhpcy50aG91Z2h0R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEyKTtcbiAgICB0aGlzLnRob3VnaHRTdGF0dXNUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdPYnNlcnZpbmcuLi4nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjM2MyNjE0JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDEzKTtcblxuICAgIHRoaXMudGhvdWdodFF1b3RlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEyLjVweCcsXG4gICAgICAgIGNvbG9yOiAnIzVhMzgxZScsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDIxMCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDEzKTtcblxuICAgIC8vIENvbmNlcHR1YWwgTWFzdGVyeSBXYXZlICsgZmxvYXRpbmcgcG9pbnRzXG4gICAgdGhpcy53YXZlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE1KTtcbiAgICB0aGlzLmZsb2F0aW5nUG9pbnRzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyOHB4JyxcbiAgICAgICAgY29sb3I6ICcjMWY3YTUzJyxcbiAgICAgICAgc3Ryb2tlOiAnI2ZmZmRmNycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNixcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNilcbiAgICAgIC5zZXRBbHBoYSgwKTtcblxuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgZ2V0RXhwcmVzc2lvbkZyYW1lKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuZXhwcmVzc2lvbkZyYW1lO1xuICB9XG5cbiAgbG9hZENhc2UoXG4gICAgbGVhcm5lckNhc2U6IExlYXJuZXJDYXNlLFxuICAgIHNlbGVjdGVkU3RhZ2U6IFN0YWdlSWQsXG4gICAgc2NhZmZvbGRpbmc6IFNjYWZmb2xkaW5nTGV2ZWwsXG4gICAgdXBncmFkZXM6IFVwZ3JhZGVJZFtdLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUNhc2UgPSBsZWFybmVyQ2FzZTtcbiAgICB0aGlzLnNlbGVjdGVkU3RhZ2UgPSBzZWxlY3RlZFN0YWdlO1xuICAgIHRoaXMuc2NhZmZvbGRpbmcgPSBzY2FmZm9sZGluZztcbiAgICB0aGlzLnVwZ3JhZGVzID0gbmV3IFNldCh1cGdyYWRlcyk7XG4gICAgdGhpcy5kZW1vUGxheWluZyA9IGZhbHNlO1xuICAgIHRoaXMuZGVtb1BsYXllZCA9IGZhbHNlO1xuICAgIHRoaXMuZGVtb1Byb2dyZXNzID0gMDtcbiAgICB0aGlzLnN0dWRlbnRIb3BPZmZzZXQgPSAwO1xuXG4gICAgaWYgKHRoaXMuc3R1ZGVudFNwcml0ZSkge1xuICAgICAgdGhpcy5zdHVkZW50U3ByaXRlLnNldFRleHR1cmUobGVhcm5lckNhc2Uuc3ByaXRlS2V5LCAwKTtcbiAgICAgIHRoaXMuZXhwcmVzc2lvbkZyYW1lID0gMDtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVMaXZlUHJldmlldyhzZWxlY3RlZFN0YWdlLCBzY2FmZm9sZGluZywgZmFsc2UpO1xuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgfVxuXG4gIHNldFRpdGxlTW9kZShpc1RpdGxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU1vZGUgPSBpc1RpdGxlO1xuICAgIGlmIChpc1RpdGxlICYmIHRoaXMuc3R1ZGVudFNwcml0ZSkge1xuICAgICAgdGhpcy5zdHVkZW50U3ByaXRlLnNldEZyYW1lKDApO1xuICAgIH1cbiAgfVxuXG4gIHNldFVwZ3JhZGVzKHVwZ3JhZGVzOiBVcGdyYWRlSWRbXSk6IHZvaWQge1xuICAgIHRoaXMudXBncmFkZXMgPSBuZXcgU2V0KHVwZ3JhZGVzKTtcbiAgfVxuXG4gIHVwZGF0ZUxpdmVQcmV2aWV3KFxuICAgIHNlbGVjdGVkU3RhZ2U6IFN0YWdlSWQsXG4gICAgc2NhZmZvbGRpbmc6IFNjYWZmb2xkaW5nTGV2ZWwsXG4gICAgbWFzdGVyZWQ6IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRTdGFnZSA9IHNlbGVjdGVkU3RhZ2U7XG4gICAgdGhpcy5zY2FmZm9sZGluZyA9IHNjYWZmb2xkaW5nO1xuXG4gICAgaWYgKCF0aGlzLmFjdGl2ZUNhc2UpIHJldHVybjtcblxuICAgIGlmICh0aGlzLnRpdGxlTW9kZSkge1xuICAgICAgdGhpcy56cGRTdGF0ZSA9ICd6cGQnO1xuICAgICAgdGhpcy5leHByZXNzaW9uRnJhbWUgPSAwO1xuICAgIH0gZWxzZSBpZiAobWFzdGVyZWQpIHtcbiAgICAgIHRoaXMuenBkU3RhdGUgPSAnbWFzdGVyZWQnO1xuICAgICAgdGhpcy5leHByZXNzaW9uRnJhbWUgPSAyO1xuICAgIH0gZWxzZSBpZiAoc2NhZmZvbGRpbmcgPCB0aGlzLmFjdGl2ZUNhc2UuenBkTWluKSB7XG4gICAgICB0aGlzLnpwZFN0YXRlID0gJ2ZydXN0cmF0ZWQnO1xuICAgICAgdGhpcy5leHByZXNzaW9uRnJhbWUgPSAxO1xuICAgIH0gZWxzZSBpZiAoc2NhZmZvbGRpbmcgPiB0aGlzLmFjdGl2ZUNhc2UuenBkTWF4KSB7XG4gICAgICB0aGlzLnpwZFN0YXRlID0gJ2JvcmVkJztcbiAgICAgIHRoaXMuZXhwcmVzc2lvbkZyYW1lID0gMztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy56cGRTdGF0ZSA9ICd6cGQnO1xuICAgICAgdGhpcy5leHByZXNzaW9uRnJhbWUgPSAwO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0dWRlbnRTcHJpdGUgJiYgdGhpcy5zdHVkZW50U3ByaXRlLnRleHR1cmUua2V5ID09PSB0aGlzLmFjdGl2ZUNhc2Uuc3ByaXRlS2V5KSB7XG4gICAgICB0aGlzLnN0dWRlbnRTcHJpdGUuc2V0RnJhbWUodGhpcy5leHByZXNzaW9uRnJhbWUpO1xuICAgIH1cbiAgfVxuXG4gIHRyaWdnZXJEZW1vKCk6IHZvaWQge1xuICAgIHRoaXMuZGVtb1BsYXlpbmcgPSB0cnVlO1xuICAgIHRoaXMuZGVtb1BsYXllZCA9IGZhbHNlO1xuICAgIHRoaXMuZGVtb1Byb2dyZXNzID0gMDtcbiAgfVxuXG4gIHRyaWdnZXJNYXN0ZXJ5V2F2ZShwb2ludHNBd2FyZGVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnpwZFN0YXRlID0gJ21hc3RlcmVkJztcbiAgICB0aGlzLmV4cHJlc3Npb25GcmFtZSA9IDI7XG4gICAgaWYgKHRoaXMuc3R1ZGVudFNwcml0ZSkge1xuICAgICAgdGhpcy5zdHVkZW50U3ByaXRlLnNldEZyYW1lKDIpO1xuICAgIH1cblxuICAgIGNvbnN0IGN4ID0gKHRoaXMuc3R1ZGVudFggKyB0aGlzLmFwcGFyYXR1c1gpICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5zdHVkZW50WSAtIDcwO1xuICAgIGNvbnN0IGNvbG9ycyA9IFsweGZmZDE2NiwgMHg0YTlkNzYsIDB4M2Q4ZmQ2LCAweGY0YTI2MV07XG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWF4KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KSAqIDAuNTg7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgdGhpcy53YXZlUmluZ3MucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgcmFkaXVzOiAxNCArIGkgKiAyNCxcbiAgICAgICAgbWF4UmFkaXVzOiBtYXhSLFxuICAgICAgICBhbHBoYTogMC45MiAtIGkgKiAwLjE0LFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgbGluZVdpZHRoOiA3IC0gaSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjI7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDIyICsgKGkgJSAzKSAqIDAuMTI7XG4gICAgICBjb25zdCBzcGVlZCA9IDExMCArIChpICUgNSkgKiA0MjtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSA0MCxcbiAgICAgICAgc2l6ZTogNSArIChpICUgNCkgKiAyLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDEuMDUgKyAoaSAlIDMpICogMC4yNSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuZmxvYXRpbmdQb2ludHNUZXh0XG4gICAgICAuc2V0VGV4dChgKyR7cG9pbnRzQXdhcmRlZH0gUmVzZWFyY2ggUHRzIWApXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5IC0gMzApXG4gICAgICAuc2V0QWxwaGEoMSlcbiAgICAgIC5zZXRTY2FsZSgwLjg1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmZsb2F0aW5nUG9pbnRzVGV4dCxcbiAgICAgIHk6IGN5IC0gMTE1LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBzY2FsZTogMS4xNSxcbiAgICAgIGR1cmF0aW9uOiAxMzUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgLy8gQ2VsZWJyYXRvcnkgaG9wXG4gICAgdGhpcy5zdHVkZW50SG9wT2Zmc2V0ID0gLTE4O1xuICB9XG5cbiAgLyoqIERldGVybWluaXN0aWMgc2ltdWxhdGlvbiBzdGVwIHVzZWQgYm90aCBieSBQaGFzZXIgdXBkYXRlIGFuZCB3aW5kb3cuZ2FtZS5zaW0oKSAqL1xuICBzdGVwU2ltdWxhdGlvbihkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkVGltZSArPSBkdFNlYztcblxuICAgIGlmICh0aGlzLmRlbW9QbGF5aW5nKSB7XG4gICAgICB0aGlzLmRlbW9Qcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuZGVtb1Byb2dyZXNzICsgZHRTZWMgKiAwLjYyKTtcbiAgICAgIGlmICh0aGlzLmRlbW9Qcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuZGVtb1BsYXlpbmcgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5kZW1vUGxheWVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdHVkZW50SG9wT2Zmc2V0IDwgMCkge1xuICAgICAgdGhpcy5zdHVkZW50SG9wT2Zmc2V0ID0gTWF0aC5taW4oMCwgdGhpcy5zdHVkZW50SG9wT2Zmc2V0ICsgZHRTZWMgKiA0OCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIG1hc3Rlcnkgd2F2ZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy53YXZlUmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLndhdmVSaW5nc1tpXTtcbiAgICAgIHJpbmcucmFkaXVzICs9IGR0U2VjICogNDIwO1xuICAgICAgcmluZy5hbHBoYSA9IE1hdGgubWF4KDAsIDEgLSByaW5nLnJhZGl1cyAvIHJpbmcubWF4UmFkaXVzKTtcbiAgICAgIGlmIChyaW5nLmFscGhhIDw9IDAuMDEpIHtcbiAgICAgICAgdGhpcy53YXZlUmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzcGFya2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya2xlc1tpXTtcbiAgICAgIHMubGlmZSArPSBkdFNlYztcbiAgICAgIHMueCArPSBzLnZ4ICogZHRTZWM7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0U2VjO1xuICAgICAgcy52eSArPSAxMjAgKiBkdFNlYztcbiAgICAgIHMuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcy5saWZlIC8gcy5tYXhMaWZlKTtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIG92ZXJyaWRlIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHRTZWMpO1xuXG4gICAgLy8gU3VidGxlIGlkbGUgYnJlYXRoaW5nIG9uIHN0dWRlbnRcbiAgICBpZiAodGhpcy5zdHVkZW50U3ByaXRlKSB7XG4gICAgICBjb25zdCBicmVhdGhlID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDIuNCkgKiAyLjU7XG4gICAgICB0aGlzLnN0dWRlbnRTcHJpdGUuc2V0WSh0aGlzLnN0dWRlbnRCYXNlWSArIGJyZWF0aGUgKyB0aGlzLnN0dWRlbnRIb3BPZmZzZXQpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0R1c3RNb3RlcygpO1xuICAgIHRoaXMuZHJhd1Rob3VnaHRCdWJibGUoKTtcbiAgICB0aGlzLmRyYXdBcHBhcmF0dXMoKTtcbiAgICB0aGlzLmRyYXdNYXN0ZXJ5V2F2ZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnSW1hZ2UpIHJldHVybjtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoZWlnaHQgPiB3aWR0aCAqIDEuMDU7XG4gICAgY29uc3QgaXNTaG9ydExhbmRzY2FwZSA9IGhlaWdodCA8IDQ2MCAmJiAhaXNQb3J0cmFpdDtcblxuICAgIC8vIENvdmVyLXNjYWxlIGNsYXNzcm9vbSBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgod2lkdGggLyAyMDQ4LCBoZWlnaHQgLyAxMDI0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24od2lkdGggKiAwLjUsIGhlaWdodCAqIDAuNDUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSBzcGFjZSBmb3IgYm90dG9tIGNvbnRyb2wgZG9jayBzbyBzdHVkZW50ICsgYXBwYXJhdHVzIHNpdCBjbGVhcmx5IGluIHZpZXdcbiAgICBjb25zdCBkb2NrUmVzZXJ2ZSA9IGlzUG9ydHJhaXRcbiAgICAgID8gTWF0aC5taW4oaGVpZ2h0ICogMC40OSwgNDE1KVxuICAgICAgOiBpc1Nob3J0TGFuZHNjYXBlXG4gICAgICAgID8gTWF0aC5taW4oaGVpZ2h0ICogMC40MiwgMTY1KVxuICAgICAgICA6IE1hdGgubWluKGhlaWdodCAqIDAuMzQsIDI0NSk7XG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzUG9ydHJhaXQgPyAxMDQgOiBpc1Nob3J0TGFuZHNjYXBlID8gNDYgOiA2NDtcbiAgICBjb25zdCBzdGFnZUggPSBNYXRoLm1heCgxODAsIGhlaWdodCAtIGRvY2tSZXNlcnZlIC0gdG9wUmVzZXJ2ZSk7XG4gICAgY29uc3QgdGFibGVZID0gdG9wUmVzZXJ2ZSArIHN0YWdlSCAqIDAuODg7XG5cbiAgICAvLyBTdHVkZW50ICYgYXBwYXJhdHVzIHBvc2l0aW9uc1xuICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICB0aGlzLnN0dWRlbnRYID0gd2lkdGggKiAwLjI3O1xuICAgICAgdGhpcy5hcHBhcmF0dXNYID0gd2lkdGggKiAwLjcyO1xuICAgICAgdGhpcy5zdHVkZW50QmFzZVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoKHdpZHRoICogMC4zOCkgLyA1MTIsIDAuMjYsIDAuNDQpO1xuICAgICAgdGhpcy5hcHBhcmF0dXNTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHdpZHRoIC8gNjQwLCAwLjU2LCAwLjc4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdHVkZW50WCA9IHdpZHRoICogMC4zMztcbiAgICAgIHRoaXMuYXBwYXJhdHVzWCA9IHdpZHRoICogMC42NztcbiAgICAgIHRoaXMuc3R1ZGVudEJhc2VTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKChzdGFnZUggKiAwLjY4KSAvIDUxMiwgMC4zMCwgMC42NCk7XG4gICAgICB0aGlzLmFwcGFyYXR1c1NjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoc3RhZ2VIIC8gMzgwLCAwLjY2LCAxLjEyKTtcbiAgICB9XG5cbiAgICB0aGlzLnN0dWRlbnRZID0gdGFibGVZICsgODtcbiAgICB0aGlzLnN0dWRlbnRCYXNlWSA9IHRoaXMuc3R1ZGVudFk7XG4gICAgdGhpcy5hcHBhcmF0dXNZID0gdGFibGVZO1xuXG4gICAgdGhpcy5zdHVkZW50U3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5zdHVkZW50WCwgdGhpcy5zdHVkZW50QmFzZVkpXG4gICAgICAuc2V0U2NhbGUodGhpcy5zdHVkZW50QmFzZVNjYWxlKTtcblxuICAgIC8vIFRob3VnaHQgYnViYmxlIHBvc2l0aW9uZWQgYWJvdmUgc3R1ZGVudCwgY2xhbXBlZCBpbnNpZGUgc2FmZSB0b3AgbWFyZ2luXG4gICAgY29uc3QgaGVhZFRvcCA9IHRoaXMuc3R1ZGVudEJhc2VZIC0gMzQwICogdGhpcy5zdHVkZW50QmFzZVNjYWxlO1xuICAgIHRoaXMudGhvdWdodFggPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnN0dWRlbnRYICsgKGlzUG9ydHJhaXQgPyAxOCA6IDI2KSwgMTE4LCB3aWR0aCAtIDExOCk7XG4gICAgdGhpcy50aG91Z2h0WSA9IE1hdGgubWF4KHRvcFJlc2VydmUgKyA0OCwgaGVhZFRvcCAtIChpc1Nob3J0TGFuZHNjYXBlID8gMjYgOiA0NCkpO1xuXG4gICAgdGhpcy5kZW1vSGl0Wm9uZVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuYXBwYXJhdHVzWCwgdGhpcy5hcHBhcmF0dXNZIC0gNjAgKiB0aGlzLmFwcGFyYXR1c1NjYWxlKVxuICAgICAgLnNldFNpemUoMjUwICogdGhpcy5hcHBhcmF0dXNTY2FsZSwgMTgwICogdGhpcy5hcHBhcmF0dXNTY2FsZSk7XG5cbiAgICAvLyBEcmF3IHdhcm0gd29vZGVuIGxhYiB0YWJsZSBmb3JlZ3JvdW5kIHN0cmlwXG4gICAgdGhpcy50YWJsZU92ZXJsYXkuY2xlYXIoKTtcbiAgICBjb25zdCB0YWJsZVRvcEggPSAyNjtcbiAgICB0aGlzLnRhYmxlT3ZlcmxheS5maWxsU3R5bGUoMHhlNWI5N2IsIDEpO1xuICAgIHRoaXMudGFibGVPdmVybGF5LmZpbGxSZWN0KDAsIHRhYmxlWSwgd2lkdGgsIGhlaWdodCAtIHRhYmxlWSk7XG4gICAgdGhpcy50YWJsZU92ZXJsYXkuZmlsbFN0eWxlKDB4ZDM5YzU4LCAxKTtcbiAgICB0aGlzLnRhYmxlT3ZlcmxheS5maWxsUmVjdCgwLCB0YWJsZVkgKyB0YWJsZVRvcEgsIHdpZHRoLCBoZWlnaHQgLSB0YWJsZVkgLSB0YWJsZVRvcEgpO1xuICAgIHRoaXMudGFibGVPdmVybGF5LmxpbmVTdHlsZSgzLjUsIDB4NWEzODFlLCAxKTtcbiAgICB0aGlzLnRhYmxlT3ZlcmxheS5saW5lQmV0d2VlbigwLCB0YWJsZVksIHdpZHRoLCB0YWJsZVkpO1xuICAgIHRoaXMudGFibGVPdmVybGF5LmxpbmVTdHlsZSgyLCAweDhmNWIyYywgMC41KTtcbiAgICB0aGlzLnRhYmxlT3ZlcmxheS5saW5lQmV0d2VlbigwLCB0YWJsZVkgKyB0YWJsZVRvcEgsIHdpZHRoLCB0YWJsZVkgKyB0YWJsZVRvcEgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHVzdE1vdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmR1c3RHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3RNb3Rlcykge1xuICAgICAgY29uc3QgeCA9IG0ubnggKiB3ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIG0uc3BlZWQgKyBtLnBoYXNlKSAqIDE0O1xuICAgICAgY29uc3QgeSA9IG0ubnkgKiBoICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkVGltZSAqIG0uc3BlZWQgKiAwLjggKyBtLnBoYXNlKSAqIDEwO1xuICAgICAgY29uc3QgYWxwaGEgPSAwLjE2ICsgMC4xNCAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiAxLjQgKyBtLnBoYXNlKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmNWM4LCBhbHBoYSk7XG4gICAgICBnLmZpbGxDaXJjbGUoeCwgeSwgbS5yYWRpdXMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Rob3VnaHRCdWJibGUoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMudGhvdWdodEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAoIXRoaXMuYWN0aXZlQ2FzZSB8fCB0aGlzLnRpdGxlTW9kZSkge1xuICAgICAgdGhpcy50aG91Z2h0U3RhdHVzVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMudGhvdWdodFF1b3RlVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50aG91Z2h0U3RhdHVzVGV4dC5zZXRWaXNpYmxlKHRydWUpO1xuXG4gICAgY29uc3QgYnggPSB0aGlzLnRob3VnaHRYO1xuICAgIGNvbnN0IGJ5ID0gdGhpcy50aG91Z2h0WTtcbiAgICBjb25zdCBoYXNMZW5zID0gdGhpcy51cGdyYWRlcy5oYXMoJ3Rob3VnaHRfbGVucycpO1xuICAgIGNvbnN0IGJ3ID0gTWF0aC5taW4oMjM4LCB0aGlzLnNjYWxlLndpZHRoICogMC41Mik7XG4gICAgY29uc3QgYmggPSBoYXNMZW5zID8gODQgOiA2MjtcblxuICAgIC8vIFNtYWxsIHRyYWlsaW5nIGNsb3VkIGJ1YmJsZXMgbGVhZGluZyBkb3duIHRvIHN0dWRlbnQncyBoZWFkXG4gICAgZy5maWxsU3R5bGUoMHhmZmZkZjcsIDAuOTYpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHg1YTM4MWUsIDEpO1xuICAgIGcuZmlsbENpcmNsZShieCAtIDI0LCBieSArIGJoICogMC41ICsgMTQsIDcpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGJ4IC0gMjQsIGJ5ICsgYmggKiAwLjUgKyAxNCwgNyk7XG4gICAgZy5maWxsQ2lyY2xlKGJ4IC0gMzYsIGJ5ICsgYmggKiAwLjUgKyAyOCwgNC41KTtcbiAgICBnLnN0cm9rZUNpcmNsZShieCAtIDM2LCBieSArIGJoICogMC41ICsgMjgsIDQuNSk7XG5cbiAgICAvLyBNYWluIHJvdW5kZWQgdGhvdWdodCBjbG91ZFxuICAgIGNvbnN0IGJvcmRlckNvbCA9XG4gICAgICB0aGlzLnpwZFN0YXRlID09PSAnbWFzdGVyZWQnXG4gICAgICAgID8gMHgyNjgyNTZcbiAgICAgICAgOiB0aGlzLnpwZFN0YXRlID09PSAnenBkJ1xuICAgICAgICAgID8gMHg0YTlkNzZcbiAgICAgICAgICA6IHRoaXMuenBkU3RhdGUgPT09ICdmcnVzdHJhdGVkJ1xuICAgICAgICAgICAgPyAweGQ5NWY0M1xuICAgICAgICAgICAgOiAweGMyOTMyOTtcblxuICAgIGcuZmlsbFN0eWxlKDB4ZmZmZGY3LCAwLjk3KTtcbiAgICBnLmxpbmVTdHlsZSgzLCBib3JkZXJDb2wsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGJ4IC0gYncgLyAyLCBieSAtIGJoIC8gMiwgYncsIGJoLCAyMik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChieCAtIGJ3IC8gMiwgYnkgLSBiaCAvIDIsIGJ3LCBiaCwgMjIpO1xuXG4gICAgLy8gNCBBY3RpdmUgTGVhcm5pbmcgU3RhZ2UgUGlwcyBhbG9uZyB0b3Agb2YgdGhvdWdodCBidWJibGVcbiAgICBjb25zdCBzdGFnZU9yZGVyOiBTdGFnZUlkW10gPSBbJ3NlbnNvcmltb3RvcicsICdwcmVvcGVyYXRpb25hbCcsICdjb25jcmV0ZScsICdmb3JtYWwnXTtcbiAgICBjb25zdCBhY3RpdmVJZHggPSBzdGFnZU9yZGVyLmluZGV4T2YodGhpcy5zZWxlY3RlZFN0YWdlKTtcbiAgICBjb25zdCBwaXBTcGFjaW5nID0gMjQ7XG4gICAgY29uc3Qgc3RhcnRYID0gYnggLSAoKHN0YWdlT3JkZXIubGVuZ3RoIC0gMSkgKiBwaXBTcGFjaW5nKSAvIDI7XG4gICAgY29uc3QgcGlwWSA9IGJ5IC0gYmggLyAyICsgMTY7XG5cbiAgICBzdGFnZU9yZGVyLmZvckVhY2goKHN0SWQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgaW5mbyA9IGdldFN0YWdlSW5mbyhzdElkKTtcbiAgICAgIGNvbnN0IGlzTGl0ID0gaWR4IDw9IGFjdGl2ZUlkeDtcbiAgICAgIGNvbnN0IGlzQ3VycmVudCA9IGlkeCA9PT0gYWN0aXZlSWR4O1xuICAgICAgY29uc3QgciA9IGlzQ3VycmVudCA/IDcuNSA6IDUuNTtcbiAgICAgIGcuZmlsbFN0eWxlKGlzTGl0ID8gaW5mby5jb2xvckludCA6IDB4ZTVkOGMwLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShzdGFydFggKyBpZHggKiBwaXBTcGFjaW5nLCBwaXBZLCByKTtcbiAgICAgIGcubGluZVN0eWxlKDIsIDB4NWEzODFlLCBpc0xpdCA/IDAuOTUgOiAwLjM1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHN0YXJ0WCArIGlkeCAqIHBpcFNwYWNpbmcsIHBpcFksIHIpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc3RhdHVzTGFiZWwgPVxuICAgICAgdGhpcy56cGRTdGF0ZSA9PT0gJ21hc3RlcmVkJ1xuICAgICAgICA/ICdFdXJla2EhIE1hc3RlcmVkISdcbiAgICAgICAgOiB0aGlzLnpwZFN0YXRlID09PSAnenBkJ1xuICAgICAgICAgID8gJ0luIHRoZSBaUEQgU3dlZXQgU3BvdCdcbiAgICAgICAgICA6IHRoaXMuenBkU3RhdGUgPT09ICdmcnVzdHJhdGVkJ1xuICAgICAgICAgICAgPyAnRnJ1c3RyYXRlZCAoTmVlZHMgSGVscCknXG4gICAgICAgICAgICA6ICdCb3JlZCAoVG9vIEVhc3kpJztcblxuICAgIHRoaXMudGhvdWdodFN0YXR1c1RleHRcbiAgICAgIC5zZXRUZXh0KHN0YXR1c0xhYmVsKVxuICAgICAgLnNldENvbG9yKFxuICAgICAgICB0aGlzLnpwZFN0YXRlID09PSAnbWFzdGVyZWQnIHx8IHRoaXMuenBkU3RhdGUgPT09ICd6cGQnXG4gICAgICAgICAgPyAnIzFkNmI0NydcbiAgICAgICAgICA6IHRoaXMuenBkU3RhdGUgPT09ICdmcnVzdHJhdGVkJ1xuICAgICAgICAgICAgPyAnI2I4NDMyNydcbiAgICAgICAgICAgIDogJyM5NDY4MTInLFxuICAgICAgKVxuICAgICAgLnNldFBvc2l0aW9uKGJ4LCBwaXBZICsgMjEpO1xuXG4gICAgaWYgKGhhc0xlbnMpIHtcbiAgICAgIHRoaXMudGhvdWdodFF1b3RlVGV4dFxuICAgICAgICAuc2V0VGV4dChgTGVuczogJHt0aGlzLmFjdGl2ZUNhc2UudGhvdWdodExlbnNUZXh0fWApXG4gICAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGJ3IC0gMTgpXG4gICAgICAgIC5zZXRQb3NpdGlvbihieCwgcGlwWSArIDQ2KVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aG91Z2h0UXVvdGVUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FwcGFyYXR1cygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5kZW1vR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuICAgIHRoaXMuZGVtb0xhYmVsQS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmRlbW9MYWJlbEIuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBpZiAoIXRoaXMuYWN0aXZlQ2FzZSkgcmV0dXJuO1xuXG4gICAgc3dpdGNoICh0aGlzLmFjdGl2ZUNhc2UuZGVtb1R5cGUpIHtcbiAgICAgIGNhc2UgJ2NvbnNlcnZhdGlvbic6XG4gICAgICAgIHRoaXMuZHJhd0NvbnNlcnZhdGlvbkJlYWtlcnMoZyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnb2JqZWN0X3Blcm1hbmVuY2UnOlxuICAgICAgICB0aGlzLmRyYXdPYmplY3RQZXJtYW5lbmNlKGcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3RoZW9yeV9vZl9taW5kJzpcbiAgICAgICAgdGhpcy5kcmF3VGhlb3J5T2ZNaW5kKGcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2JhbGFuY2Vfc2NhbGUnOlxuICAgICAgICB0aGlzLmRyYXdCYWxhbmNlU2NhbGUoZyk7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbnNlcnZhdGlvbkJlYWtlcnMoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLmFwcGFyYXR1c1g7XG4gICAgY29uc3QgYmFzZVkgPSB0aGlzLmFwcGFyYXR1c1kgKyAxMjtcbiAgICBjb25zdCBzID0gdGhpcy5hcHBhcmF0dXNTY2FsZTtcbiAgICBjb25zdCBwID0gdGhpcy5kZW1vUHJvZ3Jlc3M7XG4gICAgY29uc3QgaGFzTWFya2luZ3MgPSB0aGlzLnVwZ3JhZGVzLmhhcygnYmVha2VyX21hcmtpbmdzJyk7XG5cbiAgICAvLyBQb3VyIGN1cnZlOiAwLi4wLjE4IGxpZnQsIDAuMTguLjAuODQgcG91ciwgMC44NC4uMSByZXR1cm5cbiAgICBjb25zdCBwb3VyRnJhYyA9IFBoYXNlci5NYXRoLkNsYW1wKChwIC0gMC4xOCkgLyAwLjY2LCAwLCAxKTtcbiAgICBjb25zdCBsaWZ0RnJhYyA9XG4gICAgICBwIDwgMC4xOFxuICAgICAgICA/IHAgLyAwLjE4XG4gICAgICAgIDogcCA+IDAuODRcbiAgICAgICAgICA/IDEgLSAocCAtIDAuODQpIC8gMC4xNlxuICAgICAgICAgIDogMTtcblxuICAgIC8vIDEuIFJlZmVyZW5jZSB3aWRlIGJlYWtlciAobGVmdCkgLSBzdGF5cyBmdWxsXG4gICAgY29uc3QgcmVmWCA9IGN4IC0gOTYgKiBzO1xuICAgIHRoaXMuZHJhd0dsYXNzVmVzc2VsKGcsIHJlZlgsIGJhc2VZLCA2NCAqIHMsIDcyICogcywgMC42OCwgaGFzTWFya2luZ3MsIHMpO1xuXG4gICAgLy8gMi4gQWN0aXZlIHdpZGUgYmVha2VyIChjZW50ZXIpIC0gbGlmdHMgJiBlbXB0aWVzIGludG8gdGFsbCBnbGFzc1xuICAgIGNvbnN0IHdpZGVYID0gY3ggLSA4ICogcyArIGxpZnRGcmFjICogMjQgKiBzO1xuICAgIGNvbnN0IHdpZGVZID0gYmFzZVkgLSBsaWZ0RnJhYyAqIDc4ICogcztcbiAgICBjb25zdCB3aWRlRmlsbCA9IDAuNjggKiAoMSAtIHBvdXJGcmFjKTtcbiAgICB0aGlzLmRyYXdHbGFzc1Zlc3NlbChnLCB3aWRlWCwgd2lkZVksIDY0ICogcywgNzIgKiBzLCB3aWRlRmlsbCwgaGFzTWFya2luZ3MsIHMsIGxpZnRGcmFjICogMC40Mik7XG5cbiAgICAvLyAzLiBUYWxsIHNraW5ueSBnbGFzcyAocmlnaHQpIC0gZmlsbHMgbXVjaCBoaWdoZXIgZm9yIHRoZSBzYW1lIHZvbHVtZSFcbiAgICBjb25zdCB0YWxsWCA9IGN4ICsgODIgKiBzO1xuICAgIGNvbnN0IHRhbGxGaWxsID0gMC44OCAqIHBvdXJGcmFjO1xuICAgIHRoaXMuZHJhd0dsYXNzVmVzc2VsKGcsIHRhbGxYLCBiYXNlWSwgMzQgKiBzLCAxMjggKiBzLCB0YWxsRmlsbCwgaGFzTWFya2luZ3MsIHMpO1xuXG4gICAgLy8gQW5pbWF0ZWQgc3BhcmtsaW5nIHBvdXIgc3RyZWFtIHdoaWxlIHBvdXJpbmdcbiAgICBpZiAocCA+IDAuMiAmJiBwIDwgMC44NCkge1xuICAgICAgY29uc3Qgc3RhcnRYID0gd2lkZVggKyAyNiAqIHM7XG4gICAgICBjb25zdCBzdGFydFkgPSB3aWRlWSAtIDU4ICogcztcbiAgICAgIGNvbnN0IGVuZFggPSB0YWxsWDtcbiAgICAgIGNvbnN0IGVuZFkgPSBiYXNlWSAtIDggKiBzIC0gdGFsbEZpbGwgKiAoMTE2ICogcyk7XG5cbiAgICAgIGcubGluZVN0eWxlKDYgKiBzLCAweDRjYzBmMCwgMC44OCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oc3RhcnRYLCBzdGFydFkpO1xuICAgICAgZy5saW5lVG8oZW5kWCwgZW5kWSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgYnViYmxlcyBpbiB0aGUgdGFsbCBnbGFzc1xuICAgICAgY29uc3QgYnViYmxlUGhhc2UgPSB0aGlzLmVsYXBzZWRUaW1lICogODtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZGNmNmZmLCAwLjkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgY29uc3QgYnggPSB0YWxsWCArIE1hdGguc2luKGJ1YmJsZVBoYXNlICsgaSAqIDEuNykgKiA4ICogcztcbiAgICAgICAgY29uc3QgYnkgPSBlbmRZICsgKChpICogMTEgKyBidWJibGVQaGFzZSAqIDYpICUgMjQpICogcztcbiAgICAgICAgaWYgKGJ5IDwgYmFzZVkgLSA2ICogcykge1xuICAgICAgICAgIGcuZmlsbENpcmNsZShieCwgYnksIDIuNSAqIHMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGFiZWxzXG4gICAgaWYgKGhhc01hcmtpbmdzKSB7XG4gICAgICB0aGlzLmRlbW9MYWJlbEFcbiAgICAgICAgLnNldFRleHQoJzI1MCBtTCcpXG4gICAgICAgIC5zZXRQb3NpdGlvbihyZWZYLCBiYXNlWSArIDE4ICogcylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLmRlbW9MYWJlbEJcbiAgICAgICAgLnNldFRleHQocG91ckZyYWMgPiAwLjg1ID8gJ1N0aWxsIDI1MCBtTCEnIDogYCR7TWF0aC5yb3VuZCgyNTAgKiBwb3VyRnJhYyl9IG1MYClcbiAgICAgICAgLnNldFBvc2l0aW9uKHRhbGxYLCBiYXNlWSArIDE4ICogcylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmRlbW9QbGF5ZWQgfHwgcG91ckZyYWMgPiAwLjg1KSB7XG4gICAgICB0aGlzLmRlbW9MYWJlbEFcbiAgICAgICAgLnNldFRleHQoJ1NhbWUgV2F0ZXI/JylcbiAgICAgICAgLnNldFBvc2l0aW9uKGN4ICsgMzggKiBzLCBiYXNlWSArIDE4ICogcylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2xhc3NWZXNzZWwoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgYm90dG9tWTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgZmlsbFJhdGlvOiBudW1iZXIsXG4gICAgc2hvd01hcmtpbmdzOiBib29sZWFuLFxuICAgIHM6IG51bWJlcixcbiAgICB0aWx0ID0gMCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbGVmdCA9IGN4IC0gdyAvIDI7XG4gICAgY29uc3QgdG9wID0gYm90dG9tWSAtIGg7XG4gICAgY29uc3QgdGlsdER4ID0gTWF0aC5zaW4odGlsdCkgKiAxNCAqIHM7XG5cbiAgICAvLyBHbGFzcyBib2R5IGJhY2tkcm9wXG4gICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuNDIpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGxlZnQgKyB0aWx0RHggKiAwLjQsIHRvcCwgdywgaCwgOCAqIHMpO1xuXG4gICAgLy8gTGlxdWlkIGluc2lkZVxuICAgIGlmIChmaWxsUmF0aW8gPiAwLjAxKSB7XG4gICAgICBjb25zdCBsaXFIID0gTWF0aC5tYXgoNCAqIHMsIChoIC0gMTAgKiBzKSAqIGZpbGxSYXRpbyk7XG4gICAgICBjb25zdCBsaXFUb3AgPSBib3R0b21ZIC0gNCAqIHMgLSBsaXFIO1xuICAgICAgZy5maWxsU3R5bGUoMHg0N2I1ZWIsIDAuODYpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QobGVmdCArIDQgKiBzICsgdGlsdER4ICogMC4zLCBsaXFUb3AsIHcgLSA4ICogcywgbGlxSCwgNSAqIHMpO1xuICAgICAgLy8gTWVuaXNjdXMgaGlnaGxpZ2h0XG4gICAgICBnLmZpbGxTdHlsZSgweDliZTJmZiwgMC45KTtcbiAgICAgIGcuZmlsbEVsbGlwc2UoY3ggKyB0aWx0RHggKiAwLjMsIGxpcVRvcCArIDIgKiBzLCB3IC0gMTAgKiBzLCA2ICogcyk7XG4gICAgfVxuXG4gICAgLy8gR3JhZHVhdGVkIG1lYXN1cmVtZW50IG1hcmtpbmdzICh1cGdyYWRlKVxuICAgIGlmIChzaG93TWFya2luZ3MpIHtcbiAgICAgIGcubGluZVN0eWxlKDEuNiwgMHgzYzI2MTQsIDAuNzIpO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gMzsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG15ID0gYm90dG9tWSAtIChoICogMC4yNCAqIGkpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGxlZnQgKyA0ICogcywgbXksIGxlZnQgKyB3ICogMC40MiwgbXkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyaXNwIHN0b3J5Ym9vayBvdXRsaW5lXG4gICAgZy5saW5lU3R5bGUoMywgMHg1YTM4MWUsIDEpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobGVmdCArIHRpbHREeCAqIDAuNCwgdG9wLCB3LCBoLCA4ICogcyk7XG4gICAgLy8gUmltIGhpZ2hsaWdodFxuICAgIGcubGluZVN0eWxlKDIsIDB4ZmZmZmZmLCAwLjcpO1xuICAgIGcubGluZUJldHdlZW4obGVmdCArIDYgKiBzICsgdGlsdER4ICogMC40LCB0b3AgKyA2ICogcywgbGVmdCArIDYgKiBzICsgdGlsdER4ICogMC40LCBib3R0b21ZIC0gMTAgKiBzKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd09iamVjdFBlcm1hbmVuY2UoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLmFwcGFyYXR1c1g7XG4gICAgY29uc3QgYmFzZVkgPSB0aGlzLmFwcGFyYXR1c1kgKyAxMDtcbiAgICBjb25zdCBzID0gdGhpcy5hcHBhcmF0dXNTY2FsZTtcbiAgICBjb25zdCBwID0gdGhpcy5kZW1vUHJvZ3Jlc3M7XG4gICAgY29uc3QgaGFzWHJheSA9IHRoaXMudXBncmFkZXMuaGFzKCd4cmF5X2Nsb3RoJyk7XG5cbiAgICAvLyBEcmFwZSBtb3Rpb246IDAuLjAuNjUgY2xvdGggbW92ZXMgb3ZlciB0b3k7IGlmIGRldmVsb3BpbmcgdmFyaWFudCwgcGVla3MgYXQgMC43NS4uMVxuICAgIGNvbnN0IGNvdmVyRnJhYyA9IFBoYXNlci5NYXRoLkNsYW1wKHAgLyAwLjY1LCAwLCAxKTtcbiAgICBjb25zdCBwZWVrTGlmdCA9XG4gICAgICB0aGlzLmFjdGl2ZUNhc2U/LmRlbW9WYXJpYW50ID09PSAnZGV2ZWxvcGluZycgJiYgcCA+IDAuNzJcbiAgICAgICAgPyBNYXRoLnNpbigoKHAgLSAwLjcyKSAvIDAuMjgpICogTWF0aC5QSSkgKiAyOCAqIHNcbiAgICAgICAgOiAwO1xuXG4gICAgLy8gQ29hc3RlciBtYXRcbiAgICBnLmZpbGxTdHlsZSgweGYyZDM5OSwgMSk7XG4gICAgZy5saW5lU3R5bGUoMi41LCAweDVhMzgxZSwgMSk7XG4gICAgZy5maWxsRWxsaXBzZShjeCwgYmFzZVkgKyAyICogcywgMTE4ICogcywgMjYgKiBzKTtcbiAgICBnLnN0cm9rZUVsbGlwc2UoY3gsIGJhc2VZICsgMiAqIHMsIDExOCAqIHMsIDI2ICogcyk7XG5cbiAgICAvLyBEcmF3IGN1dGUgd29vZGVuIHllbGxvdyBkdWNreSAodmlzaWJsZSBiZWZvcmUgY292ZXJlZCwgb3IgZmFpbnRseSB1bmRlciBYLVJheSBjbG90aClcbiAgICBjb25zdCBkcmF3RHVjayA9IChhbHBoYTogbnVtYmVyKSA9PiB7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZDI0YywgYWxwaGEpO1xuICAgICAgZy5saW5lU3R5bGUoMywgMHg1YTM4MWUsIGFscGhhKTtcbiAgICAgIC8vIEJvZHlcbiAgICAgIGcuZmlsbEVsbGlwc2UoY3gsIGJhc2VZIC0gMjIgKiBzLCA1NiAqIHMsIDQwICogcyk7XG4gICAgICBnLnN0cm9rZUVsbGlwc2UoY3gsIGJhc2VZIC0gMjIgKiBzLCA1NiAqIHMsIDQwICogcyk7XG4gICAgICAvLyBIZWFkXG4gICAgICBnLmZpbGxDaXJjbGUoY3ggLSAxOCAqIHMsIGJhc2VZIC0gNDggKiBzLCAyMCAqIHMpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoY3ggLSAxOCAqIHMsIGJhc2VZIC0gNDggKiBzLCAyMCAqIHMpO1xuICAgICAgLy8gT3JhbmdlIGJlYWtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZjI3ZDQyLCBhbHBoYSk7XG4gICAgICBnLmZpbGxUcmlhbmdsZShcbiAgICAgICAgY3ggLSAzNSAqIHMsIGJhc2VZIC0gNTAgKiBzLFxuICAgICAgICBjeCAtIDQ4ICogcywgYmFzZVkgLSA0NCAqIHMsXG4gICAgICAgIGN4IC0gMzQgKiBzLCBiYXNlWSAtIDM5ICogcyxcbiAgICAgICk7XG4gICAgICBnLnN0cm9rZVRyaWFuZ2xlKFxuICAgICAgICBjeCAtIDM1ICogcywgYmFzZVkgLSA1MCAqIHMsXG4gICAgICAgIGN4IC0gNDggKiBzLCBiYXNlWSAtIDQ0ICogcyxcbiAgICAgICAgY3ggLSAzNCAqIHMsIGJhc2VZIC0gMzkgKiBzLFxuICAgICAgKTtcbiAgICAgIC8vIEV5ZVxuICAgICAgZy5maWxsU3R5bGUoMHgzYzI2MTQsIGFscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShjeCAtIDIyICogcywgYmFzZVkgLSA1MiAqIHMsIDMuNSAqIHMpO1xuICAgIH07XG5cbiAgICBpZiAoY292ZXJGcmFjIDwgMC44NSB8fCBoYXNYcmF5KSB7XG4gICAgICBkcmF3RHVjaygxKTtcbiAgICB9XG5cbiAgICAvLyBTb2Z0IHF1aWx0ZWQgY2xvdGggc2xpZGluZyBmcm9tIHJpZ2h0IHRvIGNvdmVyIGR1Y2t5XG4gICAgY29uc3QgY2xvdGhYID0gUGhhc2VyLk1hdGguTGluZWFyKGN4ICsgMTE1ICogcywgY3gsIGNvdmVyRnJhYyk7XG4gICAgY29uc3QgY2xvdGhZID0gYmFzZVkgLSA0MiAqIHMgLSBNYXRoLnNpbihjb3ZlckZyYWMgKiBNYXRoLlBJKSAqIDM0ICogcyAtIHBlZWtMaWZ0O1xuICAgIGNvbnN0IGNsb3RoQWxwaGEgPSBoYXNYcmF5ICYmIGNvdmVyRnJhYyA+IDAuNSA/IDAuNDUgOiAwLjk3O1xuXG4gICAgZy5maWxsU3R5bGUoMHg3YWM3YjQsIGNsb3RoQWxwaGEpO1xuICAgIGcubGluZVN0eWxlKDMsIDB4NWEzODFlLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjbG90aFggLSA1NCAqIHMsIGNsb3RoWSAtIDQyICogcywgMTA4ICogcywgODQgKiBzLCAxOCAqIHMpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoY2xvdGhYIC0gNTQgKiBzLCBjbG90aFkgLSA0MiAqIHMsIDEwOCAqIHMsIDg0ICogcywgMTggKiBzKTtcblxuICAgIC8vIEdpbmdoYW0gc3RyaXBlcyBvbiBjbG90aFxuICAgIGcubGluZVN0eWxlKDIsIDB4ZmZmZmZmLCAwLjQ1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGNsb3RoWCAtIDM2ICogcywgY2xvdGhZIC0gMzYgKiBzLCBjbG90aFggLSAzNiAqIHMsIGNsb3RoWSArIDM2ICogcyk7XG4gICAgZy5saW5lQmV0d2VlbihjbG90aFgsIGNsb3RoWSAtIDM2ICogcywgY2xvdGhYLCBjbG90aFkgKyAzNiAqIHMpO1xuICAgIGcubGluZUJldHdlZW4oY2xvdGhYICsgMzYgKiBzLCBjbG90aFkgLSAzNiAqIHMsIGNsb3RoWCArIDM2ICogcywgY2xvdGhZICsgMzYgKiBzKTtcblxuICAgIGlmIChoYXNYcmF5ICYmIGNvdmVyRnJhYyA+IDAuNSkge1xuICAgICAgdGhpcy5kZW1vTGFiZWxCXG4gICAgICAgIC5zZXRUZXh0KCdYLVJheTogU3RpbGwgVW5kZXJuZWF0aCEnKVxuICAgICAgICAuc2V0UG9zaXRpb24oY3gsIGJhc2VZICsgMjQgKiBzKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2UgaWYgKGNvdmVyRnJhYyA+IDAuOCkge1xuICAgICAgdGhpcy5kZW1vTGFiZWxBXG4gICAgICAgIC5zZXRUZXh0KHRoaXMuYWN0aXZlQ2FzZT8uZGVtb1ZhcmlhbnQgPT09ICdkZXZlbG9waW5nJyA/ICdQZWVrLWEtYm9vIScgOiAnSGlkZGVuIScpXG4gICAgICAgIC5zZXRQb3NpdGlvbihjeCwgYmFzZVkgKyAyNCAqIHMpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RoZW9yeU9mTWluZChnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuYXBwYXJhdHVzWDtcbiAgICBjb25zdCBiYXNlWSA9IHRoaXMuYXBwYXJhdHVzWSArIDEwO1xuICAgIGNvbnN0IHMgPSB0aGlzLmFwcGFyYXR1c1NjYWxlO1xuICAgIGNvbnN0IHAgPSB0aGlzLmRlbW9Qcm9ncmVzcztcbiAgICBjb25zdCBoYXNMZW5zID0gdGhpcy51cGdyYWRlcy5oYXMoJ3Rob3VnaHRfbGVucycpO1xuXG4gICAgY29uc3QgYmx1ZVggPSBjeCAtIDY0ICogcztcbiAgICBjb25zdCB5ZWxsb3dYID0gY3ggKyA2NCAqIHM7XG4gICAgY29uc3QgYm94VyA9IDY4ICogcztcbiAgICBjb25zdCBib3hIID0gNTQgKiBzO1xuXG4gICAgLy8gU2FtIGZpZ3VyaW5lIHN0ZXBzIGF3YXkgYmVoaW5kIHNjcmVlbiBkdXJpbmcgMC4yLi4wLjc1XG4gICAgY29uc3Qgc2FtQXdheSA9IHAgPiAwLjE1ICYmIHAgPCAwLjc4O1xuICAgIGNvbnN0IHNhbVggPSBzYW1Bd2F5ID8gY3ggLSAxMzIgKiBzIDogY3g7XG4gICAgY29uc3Qgc2FtWSA9IGJhc2VZIC0gODggKiBzO1xuXG4gICAgLy8gRHJhdyBTYW0gbWluaSBzdG9yeWJvb2sgZmlndXJlXG4gICAgZy5maWxsU3R5bGUoMHhmNmM5YTAsIDEpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHg1YTM4MWUsIDEpO1xuICAgIGcuZmlsbENpcmNsZShzYW1YLCBzYW1ZIC0gMTggKiBzLCAxNiAqIHMpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHNhbVgsIHNhbVkgLSAxOCAqIHMsIDE2ICogcyk7XG4gICAgZy5maWxsU3R5bGUoMHg3YzY4YzQsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHNhbVggLSAxNSAqIHMsIHNhbVkgLSAyICogcywgMzAgKiBzLCAyNiAqIHMsIDggKiBzKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHNhbVggLSAxNSAqIHMsIHNhbVkgLSAyICogcywgMzAgKiBzLCAyNiAqIHMsIDggKiBzKTtcbiAgICAvLyBFeWVzXG4gICAgZy5maWxsU3R5bGUoMHgzYzI2MTQsIDEpO1xuICAgIGcuZmlsbENpcmNsZShzYW1YIC0gNSAqIHMsIHNhbVkgLSAyMCAqIHMsIDIuMiAqIHMpO1xuICAgIGcuZmlsbENpcmNsZShzYW1YICsgNSAqIHMsIHNhbVkgLSAyMCAqIHMsIDIuMiAqIHMpO1xuXG4gICAgLy8gQmx1ZSBCb3ggKExlZnQpXG4gICAgZy5maWxsU3R5bGUoMHg0YjljZTIsIDEpO1xuICAgIGcubGluZVN0eWxlKDMsIDB4NWEzODFlLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChibHVlWCAtIGJveFcgLyAyLCBiYXNlWSAtIGJveEgsIGJveFcsIGJveEgsIDggKiBzKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGJsdWVYIC0gYm94VyAvIDIsIGJhc2VZIC0gYm94SCwgYm94VywgYm94SCwgOCAqIHMpO1xuXG4gICAgLy8gWWVsbG93IEJveCAoUmlnaHQpXG4gICAgZy5maWxsU3R5bGUoMHhmNGM1NDIsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHllbGxvd1ggLSBib3hXIC8gMiwgYmFzZVkgLSBib3hILCBib3hXLCBib3hILCA4ICogcyk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh5ZWxsb3dYIC0gYm94VyAvIDIsIGJhc2VZIC0gYm94SCwgYm94VywgYm94SCwgOCAqIHMpO1xuXG4gICAgLy8gUmVkIE1hcmJsZSBhcmNpbmcgZnJvbSBCbHVlIEJveCAtPiBZZWxsb3cgQm94IGR1cmluZyAwLjMuLjAuNzJcbiAgICBjb25zdCBzd2FwRnJhYyA9IFBoYXNlci5NYXRoLkNsYW1wKChwIC0gMC4zKSAvIDAuNDIsIDAsIDEpO1xuICAgIGNvbnN0IG1hcmJsZVggPSBQaGFzZXIuTWF0aC5MaW5lYXIoYmx1ZVgsIHllbGxvd1gsIHN3YXBGcmFjKTtcbiAgICBjb25zdCBtYXJibGVZID1cbiAgICAgIGJhc2VZIC0gYm94SCAtIDEyICogcyAtIE1hdGguc2luKHN3YXBGcmFjICogTWF0aC5QSSkgKiA1MiAqIHM7XG4gICAgZy5maWxsU3R5bGUoMHhlODUyNGEsIDEpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHg1YTM4MWUsIDEpO1xuICAgIGcuZmlsbENpcmNsZShtYXJibGVYLCBtYXJibGVZLCAxMSAqIHMpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKG1hcmJsZVgsIG1hcmJsZVksIDExICogcyk7XG5cbiAgICB0aGlzLmRlbW9MYWJlbEFcbiAgICAgIC5zZXRUZXh0KHNhbUF3YXkgPyAnU2FtIHN0ZXBwZWQgb3V0IScgOiBwID49IDAuNzggPyAnV2hlcmUgd2lsbCBTYW0gbG9vaz8nIDogJ1NhbSBzZWVzIEJsdWUgQm94JylcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgYmFzZVkgKyAyMCAqIHMpXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgIGlmIChoYXNMZW5zICYmIHAgPiAwLjM1KSB7XG4gICAgICB0aGlzLmRlbW9MYWJlbEJcbiAgICAgICAgLnNldFRleHQoJ1NhbSByZW1lbWJlcnM6IEJsdWUgQm94JylcbiAgICAgICAgLnNldFBvc2l0aW9uKGN4LCBzYW1ZIC0gNDYgKiBzKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWxhbmNlU2NhbGUoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLmFwcGFyYXR1c1g7XG4gICAgY29uc3QgYmFzZVkgPSB0aGlzLmFwcGFyYXR1c1kgKyAxMjtcbiAgICBjb25zdCBzID0gdGhpcy5hcHBhcmF0dXNTY2FsZTtcbiAgICBjb25zdCBwID0gdGhpcy5kZW1vUHJvZ3Jlc3M7XG4gICAgY29uc3QgaGFzTGVucyA9IHRoaXMudXBncmFkZXMuaGFzKCd0aG91Z2h0X2xlbnMnKTtcblxuICAgIC8vIEZ1bGNydW0gc3RhbmRcbiAgICBnLmZpbGxTdHlsZSgweGM4OGQ0YiwgMSk7XG4gICAgZy5saW5lU3R5bGUoMywgMHg1YTM4MWUsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGN4IC0gNTYgKiBzLCBiYXNlWSAtIDE0ICogcywgMTEyICogcywgMTYgKiBzLCA2ICogcyk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIDU2ICogcywgYmFzZVkgLSAxNCAqIHMsIDExMiAqIHMsIDE2ICogcywgNiAqIHMpO1xuICAgIGcuZmlsbFRyaWFuZ2xlKFxuICAgICAgY3ggLSAxOCAqIHMsIGJhc2VZIC0gMTQgKiBzLFxuICAgICAgY3ggKyAxOCAqIHMsIGJhc2VZIC0gMTQgKiBzLFxuICAgICAgY3gsIGJhc2VZIC0gODIgKiBzLFxuICAgICk7XG4gICAgZy5zdHJva2VUcmlhbmdsZShcbiAgICAgIGN4IC0gMTggKiBzLCBiYXNlWSAtIDE0ICogcyxcbiAgICAgIGN4ICsgMTggKiBzLCBiYXNlWSAtIDE0ICogcyxcbiAgICAgIGN4LCBiYXNlWSAtIDgyICogcyxcbiAgICApO1xuXG4gICAgLy8gQmVhbSB0aWx0IHNldHRsZXMgY2xlYW5seSB0byAwIChiYWxhbmNlZCkgd2l0aCBkYW1wZWQgb3NjaWxsYXRpb25cbiAgICBjb25zdCBzZXR0bGVGcmFjID0gUGhhc2VyLk1hdGguQ2xhbXAoKHAgLSAwLjM1KSAvIDAuNjUsIDAsIDEpO1xuICAgIGNvbnN0IGFuZ2xlID1cbiAgICAgIHAgPCAwLjM1XG4gICAgICAgID8gLTAuMjIgKiAoMSAtIHAgLyAwLjM1KSArIDAuMTYgKiAocCAvIDAuMzUpXG4gICAgICAgIDogTWF0aC5jb3Moc2V0dGxlRnJhYyAqIE1hdGguUEkgKiAzKSAqIDAuMTYgKiAoMSAtIHNldHRsZUZyYWMpO1xuXG4gICAgY29uc3QgcGl2b3RZID0gYmFzZVkgLSA4MCAqIHM7XG4gICAgY29uc3QgaGFsZkxlbiA9IDExMiAqIHM7XG4gICAgY29uc3QgY29zQSA9IE1hdGguY29zKGFuZ2xlKTtcbiAgICBjb25zdCBzaW5BID0gTWF0aC5zaW4oYW5nbGUpO1xuXG4gICAgLy8gQmVhbSBiYXJcbiAgICBnLmxpbmVTdHlsZSg5ICogcywgMHhkNGE0NDgsIDEpO1xuICAgIGcubGluZUJldHdlZW4oXG4gICAgICBjeCAtIGhhbGZMZW4gKiBjb3NBLFxuICAgICAgcGl2b3RZIC0gaGFsZkxlbiAqIHNpbkEsXG4gICAgICBjeCArIGhhbGZMZW4gKiBjb3NBLFxuICAgICAgcGl2b3RZICsgaGFsZkxlbiAqIHNpbkEsXG4gICAgKTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4NWEzODFlLCAxKTtcbiAgICBnLnN0cm9rZUNpcmNsZShjeCwgcGl2b3RZLCA3ICogcyk7XG5cbiAgICAvLyBQZWdzIDEuLjQgb24gZWFjaCBhcm1cbiAgICBmb3IgKGxldCBwZWcgPSAxOyBwZWcgPD0gNDsgcGVnKyspIHtcbiAgICAgIGNvbnN0IGRpc3QgPSAocGVnIC8gNCkgKiAoaGFsZkxlbiAtIDEwICogcyk7XG4gICAgICBmb3IgKGNvbnN0IGRpciBvZiBbLTEsIDFdKSB7XG4gICAgICAgIGNvbnN0IHB4ID0gY3ggKyBkaXIgKiBkaXN0ICogY29zQTtcbiAgICAgICAgY29uc3QgcHkgPSBwaXZvdFkgKyBkaXIgKiBkaXN0ICogc2luQTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHg1YTM4MWUsIDEpO1xuICAgICAgICBnLmZpbGxDaXJjbGUocHgsIHB5LCAzLjIgKiBzKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBXZWlnaHRzOiBDYXNlIDUgKDIgQCBwZWcgMyB2cyAzIEAgcGVnIDIpIG9yIENhc2UgOCAoNCBAIHBlZyAyIHZzIDIgQCBwZWcgNClcbiAgICBjb25zdCBpc0NhcHN0b25lID0gdGhpcy5hY3RpdmVDYXNlPy5pZC5pbmNsdWRlcygnY2FzZV84Jyk7XG4gICAgY29uc3QgbGVmdENvdW50ID0gaXNDYXBzdG9uZSA/IDQgOiAyO1xuICAgIGNvbnN0IGxlZnRQZWcgPSBpc0NhcHN0b25lID8gMiA6IDM7XG4gICAgY29uc3QgcmlnaHRDb3VudCA9IGlzQ2Fwc3RvbmUgPyAyIDogMztcbiAgICBjb25zdCByaWdodFBlZyA9IGlzQ2Fwc3RvbmUgPyA0IDogMjtcblxuICAgIGNvbnN0IGRyb3BGcmFjID0gUGhhc2VyLk1hdGguQ2xhbXAocCAvIDAuMzUsIDAsIDEpO1xuICAgIGNvbnN0IGRyYXdTdGFjayA9IChkaXI6IC0xIHwgMSwgcGVnOiBudW1iZXIsIGNvdW50OiBudW1iZXIsIGNvbG9yOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGRpc3QgPSAocGVnIC8gNCkgKiAoaGFsZkxlbiAtIDEwICogcyk7XG4gICAgICBjb25zdCBweCA9IGN4ICsgZGlyICogZGlzdCAqIGNvc0E7XG4gICAgICBjb25zdCBweSA9IHBpdm90WSArIGRpciAqIGRpc3QgKiBzaW5BO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHd5ID0gcHkgKyAxMiAqIHMgKyBpICogMTMgKiBzIC0gKDEgLSBkcm9wRnJhYykgKiAyOCAqIHM7XG4gICAgICAgIGcuZmlsbFN0eWxlKGNvbG9yLCAxKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgMHg1YTM4MWUsIDEpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdChweCAtIDEyICogcywgd3ksIDI0ICogcywgMTEgKiBzLCAzICogcyk7XG4gICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QocHggLSAxMiAqIHMsIHd5LCAyNCAqIHMsIDExICogcywgMyAqIHMpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBkcmF3U3RhY2soLTEsIGxlZnRQZWcsIGxlZnRDb3VudCwgMHhlODZmNTEpO1xuICAgIGRyYXdTdGFjaygxLCByaWdodFBlZywgcmlnaHRDb3VudCwgMHgzZDhmZDYpO1xuXG4gICAgaWYgKGhhc0xlbnMpIHtcbiAgICAgIHRoaXMuZGVtb0xhYmVsQlxuICAgICAgICAuc2V0VGV4dChgJHtsZWZ0Q291bnR9XHUwMEQ3JHtsZWZ0UGVnfSA9ICR7cmlnaHRDb3VudH1cdTAwRDcke3JpZ2h0UGVnfSAoVG9ycXVlISlgKVxuICAgICAgICAuc2V0UG9zaXRpb24oY3gsIHBpdm90WSAtIDM4ICogcylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIGlmIChwID4gMC44NSkge1xuICAgICAgdGhpcy5kZW1vTGFiZWxBXG4gICAgICAgIC5zZXRUZXh0KCdCYWxhbmNlZCEnKVxuICAgICAgICAuc2V0UG9zaXRpb24oY3gsIHBpdm90WSAtIDM2ICogcylcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWFzdGVyeVdhdmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLndhdmVHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IHJpbmcgb2YgdGhpcy53YXZlUmluZ3MpIHtcbiAgICAgIGcubGluZVN0eWxlKHJpbmcubGluZVdpZHRoLCByaW5nLmNvbG9yLCByaW5nLmFscGhhKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHJpbmcueCwgcmluZy55LCByaW5nLnJhZGl1cyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3BhcmtsZXMpIHtcbiAgICAgIGcuZmlsbFN0eWxlKHMuY29sb3IsIHMuYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnNpemUpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIHMuYWxwaGEgKiAwLjgpO1xuICAgICAgZy5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnNpemUgKiAwLjQ1KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBDQVNFUyxcbiAgQ09OQ0VQVFMsXG4gIFNDQUZGT0xESU5HX0xFVkVMUyxcbiAgU1RBR0VTLFxuICBVUEdSQURFUyxcbiAgYWdlVG9TdGFnZSxcbiAgZ2V0U3RhZ2VJbmZvLFxufSBmcm9tICcuLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHR5cGUge1xuICBDb25jZXB0SWQsXG4gIExlYXJuZXJDYXNlLFxuICBTY2FmZm9sZGluZ0xldmVsLFxuICBVcGdyYWRlSWQsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUFjdGlvbnMge1xuICBvblN0YXJ0V29ya3Nob3A6IChjb250aW51ZVNhdmVkOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblJ1bkRlbW86ICgpID0+IHZvaWQ7XG4gIG9uU2xpZGVyQ2hhbmdlOiAoYWdlWWVhcnM6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TY2FmZm9sZENoYW5nZTogKGxldmVsOiBTY2FmZm9sZGluZ0xldmVsKSA9PiB2b2lkO1xuICBvbkFwcGx5Q2FsaWJyYXRpb246ICgpID0+IHZvaWQ7XG4gIG9uTmV4dENhc2U6ICgpID0+IHZvaWQ7XG4gIG9uQnV5VXBncmFkZTogKGlkOiBVcGdyYWRlSWQpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbENvbXBsZXRlOiAoKSA9PiB2b2lkO1xuICBvbkNvbmNlcHREaXNtaXNzOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnRXb3Jrc2hvcDogKCkgPT4gdm9pZDtcbiAgb25TZXRVcGdyYWRlc09wZW46IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblNldEdsb3NzYXJ5T3BlbjogKG9wZW46IGJvb2xlYW4pID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlSZW5kZXJTdGF0ZSB7XG4gIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3Zlcic7XG4gIGhhc1NhdmVkUHJvZ3Jlc3M6IGJvb2xlYW47XG4gIHJlc2VhcmNoUG9pbnRzOiBudW1iZXI7XG4gIGNhc2VJbmRleDogbnVtYmVyO1xuICB0b3RhbENhc2VzOiBudW1iZXI7XG4gIG1hc3RlcmVkQ291bnQ6IG51bWJlcjtcbiAgY3VycmVudENhc2U6IExlYXJuZXJDYXNlO1xuICBzbGlkZXJBZ2U6IG51bWJlcjtcbiAgc2NhZmZvbGRpbmc6IFNjYWZmb2xkaW5nTGV2ZWw7XG4gIGNhc2VNYXN0ZXJlZDogYm9vbGVhbjtcbiAgZGVtb1BsYXllZDogYm9vbGVhbjtcbiAgdW5sb2NrZWRVcGdyYWRlczogVXBncmFkZUlkW107XG4gIHNlZW5Db25jZXB0czogQ29uY2VwdElkW107XG4gIG11dGVkOiBib29sZWFuO1xuICBmZWVkYmFja1RleHQ6IHN0cmluZztcbiAgZmVlZGJhY2tLaW5kOiAnbm9uZScgfCAnc3VjY2VzcycgfCAnbnVkZ2UnO1xuICB0dXRvcmlhbFN0ZXA6IG51bWJlcjsgLy8gLTEgd2hlbiBjbG9zZWQsIDAuLjIgd2hlbiBhY3RpdmVcbiAgYWN0aXZlQ29uY2VwdE1vZGFsOiBDb25jZXB0SWQgfCBudWxsO1xuICB1cGdyYWRlc09wZW46IGJvb2xlYW47XG4gIGdsb3NzYXJ5T3BlbjogYm9vbGVhbjtcbn1cblxuY29uc3QgVFVUT1JJQUxfU1RFUFMgPSBbXG4gIHtcbiAgICB0aXRsZTogJ1N0ZXAgMTogT2JzZXJ2ZSAmIFJ1biB0aGUgTGFiIERlbW8nLFxuICAgIGJvZHk6ICdFYWNoIGxlYXJuZXIgdmlzaXRzIHlvdXIgd29vZGVuIGxhYiB0YWJsZSB3aXRoIGEgY2xhc3NpYyBjb2duaXRpdmUgcHV6emxlXHUyMDE0bGlrZSBwb3VyaW5nIHdhdGVyIGludG8gYSB0YWxsIHNraW5ueSBnbGFzcyEgVGFwIHRoZSBibHVlIERlbW8gYnV0dG9uIChvciB0YXAgZGlyZWN0bHkgb24gdGhlIHRhYmxlIHByb3BzKSB0byB3YXRjaCBob3cgdGhleSByZWFjdC4nLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICdTdGVwIDI6IE1hdGNoIFRoZWlyIFN0YWdlIG9uIHRoZSBOdW1iZXIgTGluZScsXG4gICAgYm9keTogJ1NsaWRlIHRoZSBOdW1iZXIgTGluZSAoMFx1MjAxMzE1KyB5cnMpIHRvIG1hdGNoIHRoZSBsZWFybmVyXHUyMDE5cyBkZXZlbG9wbWVudGFsIG1pbGVzdG9uZTogU2Vuc29yaW1vdG9yLCBQcmVvcGVyYXRpb25hbCwgQ29uY3JldGUgT3BlcmF0aW9uYWwsIG9yIEZvcm1hbCBPcGVyYXRpb25hbC4nLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICdTdGVwIDM6IFR1bmUgVnlnb3Rza3lcdTIwMTlzIFNjYWZmb2xkaW5nIChaUEQpJyxcbiAgICBib2R5OiAnUGljayB0aGUgcmlnaHQgbGV2ZWwgb2YgY29hY2hpbmdcdTIwMTRmcm9tIE1pbmltYWwgUHJvbXB0IHRvIEZ1bGwgRGVtbyEgV2F0Y2ggdGhlIHN0dWRlbnRcdTIwMTlzIGV4cHJlc3Npb24gJiBUaG91Z2h0IEJ1YmJsZSBQaXBzOiB0b28gbGl0dGxlIGhlbHAgZnJ1c3RyYXRlcyB0aGVtLCB0b28gbXVjaCBib3JlcyB0aGVtLCBhbmQgdGhlIHN3ZWV0IHNwb3QgdHJpZ2dlcnMgYSBDb25jZXB0dWFsIE1hc3RlcnkgV2F2ZSEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIFdvcmtzaG9wVUkge1xuICBwcml2YXRlIHJlYWRvbmx5IHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGFjdGlvbnM6IFVJQWN0aW9ucztcbiAgcHJpdmF0ZSBsYXN0U3RhdGU6IFVJUmVuZGVyU3RhdGUgfCBudWxsID0gbnVsbDtcblxuICAvLyBQZXJzaXN0ZW50IERPTSByZWZlcmVuY2VzIGZvciBzbW9vdGggc2xpZGVyIGludGVyYWN0aW9uIHdpdGhvdXQgZnVsbCByZS1yZW5kZXIgZmxpY2tlclxuICBwcml2YXRlIHRvcEh1ZEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkb2NrRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXlFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsT3ZlcmxheUVsITogSFRNTEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5hY3Rpb25zID0gYWN0aW9ucztcbiAgICB0aGlzLmJ1aWxkQmFzZUxheW91dCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEJhc2VMYXlvdXQoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9ICcnO1xuXG4gICAgdGhpcy50b3BIdWRFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudG9wSHVkRWwuY2xhc3NOYW1lID0gJ3RvcC1odWQnO1xuXG4gICAgdGhpcy50dXRvcmlhbEJhbm5lckVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lckVsLmNsYXNzTmFtZSA9ICd0dXRvcmlhbC1iYW5uZXIgaGlkZGVuIHBvaW50ZXItYXV0byc7XG5cbiAgICB0aGlzLmZlZWRiYWNrRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aGlzLmZlZWRiYWNrRWwuY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJhbm5lciBoaWRkZW4nO1xuXG4gICAgY29uc3QgdG9wV3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRvcFdyYXAuc3R5bGUuZGlzcGxheSA9ICdmbGV4JztcbiAgICB0b3BXcmFwLnN0eWxlLmZsZXhEaXJlY3Rpb24gPSAnY29sdW1uJztcbiAgICB0b3BXcmFwLnN0eWxlLmdhcCA9ICc0cHgnO1xuICAgIHRvcFdyYXAuYXBwZW5kQ2hpbGQodGhpcy50b3BIdWRFbCk7XG4gICAgdG9wV3JhcC5hcHBlbmRDaGlsZCh0aGlzLnR1dG9yaWFsQmFubmVyRWwpO1xuICAgIHRvcFdyYXAuYXBwZW5kQ2hpbGQodGhpcy5mZWVkYmFja0VsKTtcblxuICAgIHRoaXMuZG9ja0VsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy5kb2NrRWwuY2xhc3NOYW1lID0gJ2NvbnRyb2wtZG9jayBwb2ludGVyLWF1dG8nO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXlFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NOYW1lID0gJ292ZXJsYXktYmFja2Ryb3AgdGl0bGUtYmFja2Ryb3AnO1xuXG4gICAgdGhpcy5tb2RhbE92ZXJsYXlFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMubW9kYWxPdmVybGF5RWwuY2xhc3NOYW1lID0gJ292ZXJsYXktYmFja2Ryb3AgaGlkZGVuJztcblxuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0b3BXcmFwKTtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5kb2NrRWwpO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0aGlzLnRpdGxlT3ZlcmxheUVsKTtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5tb2RhbE92ZXJsYXlFbCk7XG4gIH1cblxuICBwcml2YXRlIGlzQmxvY2tpbmdNb2RhbE9wZW4oc3RhdGU6IFVJUmVuZGVyU3RhdGUpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInIHx8XG4gICAgICAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgICAgKEJvb2xlYW4oc3RhdGUuYWN0aXZlQ29uY2VwdE1vZGFsKSB8fCBzdGF0ZS51cGdyYWRlc09wZW4gfHwgc3RhdGUuZ2xvc3NhcnlPcGVuKSlcbiAgICApO1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBVSVJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0U3RhdGUgPSBzdGF0ZTtcbiAgICB0aGlzLnJlbmRlclRvcEh1ZChzdGF0ZSk7XG4gICAgdGhpcy5yZW5kZXJUdXRvcmlhbEJhbm5lcihzdGF0ZSk7XG4gICAgdGhpcy5yZW5kZXJGZWVkYmFjayhzdGF0ZSk7XG4gICAgdGhpcy5yZW5kZXJEb2NrKHN0YXRlKTtcbiAgICB0aGlzLnJlbmRlclRpdGxlT3ZlcmxheShzdGF0ZSk7XG4gICAgdGhpcy5yZW5kZXJNb2RhbHMoc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb3BIdWQoc3RhdGU6IFVJUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuaXNCbG9ja2luZ01vZGFsT3BlbihzdGF0ZSkpIHtcbiAgICAgIHRoaXMudG9wSHVkRWwuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50b3BIdWRFbC5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuXG4gICAgY29uc3QgY2FuQWZmb3JkQW55ID0gVVBHUkFERVMuc29tZShcbiAgICAgICh1KSA9PiAhc3RhdGUudW5sb2NrZWRVcGdyYWRlcy5pbmNsdWRlcyh1LmlkKSAmJiBzdGF0ZS5yZXNlYXJjaFBvaW50cyA+PSB1LmNvc3QsXG4gICAgKTtcblxuICAgIHRoaXMudG9wSHVkRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cCBwb2ludGVyLWF1dG9cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCIgdGl0bGU9XCJFYXJuZWQgTGFiIFJlc2VhcmNoIFBvaW50c1wiPlxuICAgICAgICAgIDxzcGFuPlx1MjYwNTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImZvbnQtZGlzcGxheVwiIHN0eWxlPVwiZm9udC1zaXplOjE3cHg7Y29sb3I6I2I4NmIxMTtcIj4ke3N0YXRlLnJlc2VhcmNoUG9pbnRzfTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj5wdHM8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cbiAgICAgICAgICA8c3Bhbj5DYXNlICR7TWF0aC5taW4oc3RhdGUuY2FzZUluZGV4ICsgMSwgc3RhdGUudG90YWxDYXNlcyl9IC8gJHtzdGF0ZS50b3RhbENhc2VzfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiM0YTlkNzY7XCI+XHUyMDIyICR7c3RhdGUubWFzdGVyZWRDb3VudH0gTWFzdGVyZWQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwIHBvaW50ZXItYXV0b1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0biBhY2NlbnRcIiBpZD1cImJ0bi11cGdyYWRlc1wiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICBcdUQ4M0VcdURERUEgTGFiIFRvb2xzXG4gICAgICAgICAgJHtjYW5BZmZvcmRBbnkgPyAnPHNwYW4gY2xhc3M9XCJiYWRnZS1kb3RcIiBhcmlhLWxhYmVsPVwiVXBncmFkZSBhdmFpbGFibGVcIj48L3NwYW4+JyA6ICcnfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi1nbG9zc2FyeVwiIHR5cGU9XCJidXR0b25cIj5cdUQ4M0RcdURDRDYgQ29uY2VwdHM8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi1tdXRlXCIgdHlwZT1cImJ1dHRvblwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgYXVkaW9cIj5cbiAgICAgICAgICAke3N0YXRlLm11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy50b3BIdWRFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXVwZ3JhZGVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU2V0VXBncmFkZXNPcGVuKHRydWUpO1xuICAgIH0pO1xuICAgIHRoaXMudG9wSHVkRWwucXVlcnlTZWxlY3RvcignI2J0bi1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblNldEdsb3NzYXJ5T3Blbih0cnVlKTtcbiAgICB9KTtcbiAgICB0aGlzLnRvcEh1ZEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHV0b3JpYWxCYW5uZXIoc3RhdGU6IFVJUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAoXG4gICAgICBzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fFxuICAgICAgc3RhdGUudHV0b3JpYWxTdGVwIDwgMCB8fFxuICAgICAgdGhpcy5pc0Jsb2NraW5nTW9kYWxPcGVuKHN0YXRlKVxuICAgICkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lckVsLmlubmVySFRNTCA9ICcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzdGF0ZS50dXRvcmlhbFN0ZXBdID8/IFRVVE9SSUFMX1NURVBTWzBdO1xuICAgIGNvbnN0IGlzTGFzdCA9IHN0YXRlLnR1dG9yaWFsU3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLWJhbm5lci1jb3B5XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwidHV0b3JpYWwtYmFubmVyLXRpdGxlXCI+JHtzdGVwLnRpdGxlfSAoJHtzdGF0ZS50dXRvcmlhbFN0ZXAgKyAxfS8ke1RVVE9SSUFMX1NURVBTLmxlbmd0aH0pPC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInR1dG9yaWFsLWJhbm5lci1ib2R5XCI+JHtzdGVwLmJvZHl9PC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtYmFubmVyLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJhY3Rpb24tYnRuIHNlY29uZGFyeVwiIGlkPVwiYnRuLXR1dC1za2lwXCI+U2tpcDwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImFjdGlvbi1idG5cIiBpZD1cImJ0bi10dXQtbmV4dFwiPiR7aXNMYXN0ID8gJ0dvdCBJdCEnIDogJ05leHQgXHUyMTkyJ308L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyRWwucXVlcnlTZWxlY3RvcignI2J0bi10dXQtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblR1dG9yaWFsQ29tcGxldGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyRWwucXVlcnlTZWxlY3RvcignI2J0bi10dXQtbmV4dCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmIChpc0xhc3QpIHtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uVHV0b3JpYWxDb21wbGV0ZSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmxhc3RTdGF0ZSkge1xuICAgICAgICB0aGlzLnJlbmRlcih7IC4uLnRoaXMubGFzdFN0YXRlLCB0dXRvcmlhbFN0ZXA6IHN0YXRlLnR1dG9yaWFsU3RlcCArIDEgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZlZWRiYWNrKHN0YXRlOiBVSVJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgaWYgKFxuICAgICAgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHxcbiAgICAgIHN0YXRlLmZlZWRiYWNrS2luZCA9PT0gJ25vbmUnIHx8XG4gICAgICAhc3RhdGUuZmVlZGJhY2tUZXh0IHx8XG4gICAgICB0aGlzLmlzQmxvY2tpbmdNb2RhbE9wZW4oc3RhdGUpXG4gICAgKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrRWwuY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJhbm5lciBoaWRkZW4nO1xuICAgICAgdGhpcy5mZWVkYmFja0VsLnRleHRDb250ZW50ID0gJyc7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZmVlZGJhY2tFbC5jbGFzc05hbWUgPSBgZmVlZGJhY2stYmFubmVyICR7c3RhdGUuZmVlZGJhY2tLaW5kfSBwb2ludGVyLWF1dG9gO1xuICAgIHRoaXMuZmVlZGJhY2tFbC50ZXh0Q29udGVudCA9IHN0YXRlLmZlZWRiYWNrVGV4dDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRG9jayhzdGF0ZTogVUlSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzQmxvY2tpbmdNb2RhbE9wZW4oc3RhdGUpKSB7XG4gICAgICB0aGlzLmRvY2tFbC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmRvY2tFbC5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuXG4gICAgY29uc3QgYyA9IHN0YXRlLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IHNlbGVjdGVkU3RhZ2VJZCA9IGFnZVRvU3RhZ2Uoc3RhdGUuc2xpZGVyQWdlKTtcbiAgICBjb25zdCBzdGFnZUluZm8gPSBnZXRTdGFnZUluZm8oc2VsZWN0ZWRTdGFnZUlkKTtcbiAgICBjb25zdCBoYXNacGRNZXRlciA9IHN0YXRlLnVubG9ja2VkVXBncmFkZXMuaW5jbHVkZXMoJ3pwZF9tZXRlcicpO1xuICAgIGNvbnN0IHJlYWN0aW9uTGluZSA9IHN0YXRlLmRlbW9QbGF5ZWQgPyBjLmRlbW9SZWFjdGlvblBvc3QgOiBjLm9ic2VydmF0aW9uQ2x1ZTtcblxuICAgIGNvbnN0IHNjYWZmb2xkQnV0dG9uc0h0bWwgPSBTQ0FGRk9MRElOR19MRVZFTFMubWFwKChzYykgPT4ge1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSBzdGF0ZS5zY2FmZm9sZGluZyA9PT0gc2MubGV2ZWw7XG4gICAgICBjb25zdCBpc1pwZCA9IGhhc1pwZE1ldGVyICYmIHNjLmxldmVsID49IGMuenBkTWluICYmIHNjLmxldmVsIDw9IGMuenBkTWF4O1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGJ1dHRvblxuICAgICAgICAgIHR5cGU9XCJidXR0b25cIlxuICAgICAgICAgIGNsYXNzPVwic2NhZmZvbGQtYnRuICR7aXNBY3RpdmUgPyAnYWN0aXZlJyA6ICcnfSAke2lzWnBkID8gJ3pwZC1oaW50JyA6ICcnfVwiXG4gICAgICAgICAgZGF0YS1zY2FmZm9sZD1cIiR7c2MubGV2ZWx9XCJcbiAgICAgICAgICB0aXRsZT1cIiR7c2MuZGVzY3JpcHRpb259XCJcbiAgICAgICAgPlxuICAgICAgICAgIDxzcGFuPiR7c2MubGV2ZWx9LiAke3NjLnNob3J0TGFiZWx9PC9zcGFuPlxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLmRvY2tFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZG9jay1oZWFkZXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0dWRlbnQtbWV0YVwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3R1ZGVudC1uYW1lXCI+JHtjLnN0dWRlbnROYW1lfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImFnZS10YWdcIj4ke2MuYWdlTGFiZWx9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2x1ZS10ZXh0XCI+JHtyZWFjdGlvbkxpbmV9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJhY3Rpb24tYnRuIGRlbW8tYnRuXCIgaWQ9XCJidG4tcnVuLWRlbW9cIj5cbiAgICAgICAgICBcdTI1QjYgJHtjLmRlbW9CdXR0b25MYWJlbH1cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImRvY2stY29udHJvbHMtZ3JpZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtbGFiZWwtcm93XCI+XG4gICAgICAgICAgICA8c3Bhbj5EZXZlbG9wbWVudGFsIE51bWJlciBMaW5lPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFnZS1yZWFkb3V0XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7c3RhZ2VJbmZvLmNvbG9ySGV4fTtjb2xvcjoke3N0YWdlSW5mby5pZCA9PT0gJ3ByZW9wZXJhdGlvbmFsJyA/ICcjM2MyNjE0JyA6ICcjZmZmJ307XCI+XG4gICAgICAgICAgICAgICR7c3RhZ2VJbmZvLnNob3J0TmFtZX0gKCR7c3RhdGUuc2xpZGVyQWdlID49IDE1ID8gJzE1KycgOiBzdGF0ZS5zbGlkZXJBZ2V9IHlycylcbiAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibnVtYmVyLWxpbmUtd3JhcFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLWJhbmRzXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic3RhZ2UtYmFuZC1idG4gc2Vuc29yaW1vdG9yXCIgZGF0YS1qdW1wLWFnZT1cIjFcIj5TZW5zb3JpLjxici8+MFx1MjAxMzI8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJzdGFnZS1iYW5kLWJ0biBwcmVvcGVyYXRpb25hbFwiIGRhdGEtanVtcC1hZ2U9XCI0XCI+UHJlb3AuPGJyLz4yXHUyMDEzNzwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInN0YWdlLWJhbmQtYnRuIGNvbmNyZXRlXCIgZGF0YS1qdW1wLWFnZT1cIjlcIj5Db25jcmV0ZTxici8+N1x1MjAxMzExPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic3RhZ2UtYmFuZC1idG4gZm9ybWFsXCIgZGF0YS1qdW1wLWFnZT1cIjE0XCI+Rm9ybWFsPGJyLz4xMis8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGlucHV0XG4gICAgICAgICAgICAgIGlkPVwiYWdlLXNsaWRlclwiXG4gICAgICAgICAgICAgIGNsYXNzPVwic3RhZ2Utc2xpZGVyXCJcbiAgICAgICAgICAgICAgdHlwZT1cInJhbmdlXCJcbiAgICAgICAgICAgICAgbWluPVwiMFwiXG4gICAgICAgICAgICAgIG1heD1cIjE1XCJcbiAgICAgICAgICAgICAgc3RlcD1cIjAuNVwiXG4gICAgICAgICAgICAgIHZhbHVlPVwiJHtzdGF0ZS5zbGlkZXJBZ2V9XCJcbiAgICAgICAgICAgICAgYXJpYS1sYWJlbD1cIkRldmVsb3BtZW50YWwgc3RhZ2UgYWdlIG51bWJlciBsaW5lXCJcbiAgICAgICAgICAgIC8+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYWdlLXRpY2tzXCI+XG4gICAgICAgICAgICAgIDxzcGFuPjB5PC9zcGFuPjxzcGFuPjJ5PC9zcGFuPjxzcGFuPjd5PC9zcGFuPjxzcGFuPjExeTwvc3Bhbj48c3Bhbj4xNXkrPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1sYWJlbC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuPlZ5Z290c2t5IFNjYWZmb2xkaW5nIChaUEQpPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTEuNXB4O2NvbG9yOiM2YjRlMzQ7XCI+JHtoYXNacGRNZXRlciA/ICdcdUQ4M0NcdURGQUYgWlBEIE1ldGVyIE9uJyA6ICdUdW5lIEhlbHAgTGV2ZWwnfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2NhZmZvbGQtYnV0dG9uc1wiPlxuICAgICAgICAgICAgJHtzY2FmZm9sZEJ1dHRvbnNIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9jay1zdWJtaXQtd3JhcFwiPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBzdGF0ZS5jYXNlTWFzdGVyZWRcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJhY3Rpb24tYnRuIG5leHQtYnRuXCIgaWQ9XCJidG4tbmV4dC1jYXNlXCI+XG4gICAgICAgICAgICAgICAgICAke3N0YXRlLmNhc2VJbmRleCArIDEgPj0gc3RhdGUudG90YWxDYXNlcyA/ICdGaW5pc2ggTGFiIFx1MjE5MicgOiAnTmV4dCBMZWFybmVyIFx1MjE5Mid9XG4gICAgICAgICAgICAgICAgPC9idXR0b24+YFxuICAgICAgICAgICAgICA6IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImFjdGlvbi1idG5cIiBpZD1cImJ0bi1hcHBseVwiPlxuICAgICAgICAgICAgICAgICAgXHUyNzEzIFRlc3QgQ2FsaWJyYXRpb25cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5gXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJ1bi1kZW1vJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uUnVuRGVtbygpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc2xpZGVyID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI2FnZS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICBzbGlkZXI/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU2xpZGVyQ2hhbmdlKHBhcnNlRmxvYXQoc2xpZGVyLnZhbHVlKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1qdW1wLWFnZV0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdmFsID0gcGFyc2VGbG9hdCgoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0Lmp1bXBBZ2UgfHwgJzQnKTtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uU2xpZGVyQ2hhbmdlKHZhbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXNjYWZmb2xkXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBsdmwgPSBwYXJzZUludCgoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LnNjYWZmb2xkIHx8ICcyJywgMTApIGFzIFNjYWZmb2xkaW5nTGV2ZWw7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblNjYWZmb2xkQ2hhbmdlKGx2bCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tYXBwbHknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25BcHBseUNhbGlicmF0aW9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLW5leHQtY2FzZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbk5leHRDYXNlKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlT3ZlcmxheShzdGF0ZTogVUlSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gIT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBzdGFnZVBpbGxzID0gU1RBR0VTLm1hcChcbiAgICAgIChzKSA9PlxuICAgICAgICBgPHNwYW4gY2xhc3M9XCJtaW5pLXN0YWdlLXBpbGxcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtzLmNvbG9ySGV4fTtjb2xvcjoke3MuaWQgPT09ICdwcmVvcGVyYXRpb25hbCcgPyAnIzNjMjYxNCcgOiAnI2ZmZid9O1wiPiR7cy5zaG9ydE5hbWV9PC9zcGFuPmAsXG4gICAgKS5qb2luKCcnKTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0b3J5Ym9vay1jYXJkIHRpdGxlLWNhcmRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aXRsZS1iYWRnZVwiPkNoaWxkIERldmVsb3BtZW50ICYgU2NhZmZvbGRpbmcgTGFiPC9zcGFuPlxuICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCI+Q29nbml0aXZlIFN0YWdlIExhYjwvaDE+XG4gICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgU3RlcCBpbnRvIGEgc3VubnkgZGV2ZWxvcG1lbnRhbC1wc3ljaG9sb2d5IGNsYXNzcm9vbSEgUnVuIGhhbmRzLW9uIGJlYWtlciAmIHB1enpsZSBkZW1vcywgbWF0Y2ggbGVhcm5lcnMgdG8gdGhlaXIgY29nbml0aXZlIG1pbGVzdG9uZSwgYW5kIHR1bmUgVnlnb3Rza3lcdTIwMTlzIHNjYWZmb2xkaW5nIHJpZ2h0IGludG8gdGhlaXIgWm9uZSBvZiBQcm94aW1hbCBEZXZlbG9wbWVudC5cbiAgICAgICAgPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbHNcIj4ke3N0YWdlUGlsbHN9PC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7Z2FwOjEwcHg7ZmxleC13cmFwOndyYXA7anVzdGlmeS1jb250ZW50OmNlbnRlcjttYXJnaW4tdG9wOjZweDtcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImFjdGlvbi1idG5cIiBpZD1cImJ0bi1zdGFydC13b3Jrc2hvcFwiIHN0eWxlPVwiZm9udC1zaXplOjIwcHg7cGFkZGluZzoxMnB4IDI4cHg7XCI+XG4gICAgICAgICAgICBcdTI1QjYgJHtzdGF0ZS5oYXNTYXZlZFByb2dyZXNzID8gJ0NvbnRpbnVlIFdvcmtzaG9wJyA6ICdTdGFydCBXb3Jrc2hvcCd9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHN0YXRlLmhhc1NhdmVkUHJvZ3Jlc3NcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJhY3Rpb24tYnRuIHNlY29uZGFyeVwiIGlkPVwiYnRuLW5ldy13b3Jrc2hvcFwiPk5ldyBTZXNzaW9uPC9idXR0b24+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheUVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3RhcnQtd29ya3Nob3AnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydFdvcmtzaG9wKHN0YXRlLmhhc1NhdmVkUHJvZ3Jlc3MpO1xuICAgIH0pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5RWwucXVlcnlTZWxlY3RvcignI2J0bi1uZXctd29ya3Nob3AnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydFdvcmtzaG9wKGZhbHNlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kYWxzKHN0YXRlOiBVSVJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgLy8gUHJpb3JpdHk6IEdhbWUgT3ZlciAtPiBUdXRvcmlhbCAtPiBDb25jZXB0IFBvcHVwIC0+IFVwZ3JhZGVzIC0+IEdsb3NzYXJ5XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5tb2RhbE92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic3Rvcnlib29rLWNhcmQgdGl0bGUtY2FyZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGl0bGUtYmFkZ2VcIj5Xb3Jrc2hvcCBDb21wbGV0ZSE8L3NwYW4+XG4gICAgICAgICAgPGgyIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiIHN0eWxlPVwiZm9udC1zaXplOjM2cHg7XCI+TWFzdGVyIEVkdWNhdG9yPC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiPlxuICAgICAgICAgICAgWW91IGd1aWRlZCBhbGwgJHtDQVNFUy5sZW5ndGh9IHlvdW5nIGxlYXJuZXJzIHRocm91Z2ggU2Vuc29yaW1vdG9yLCBQcmVvcGVyYXRpb25hbCwgQ29uY3JldGUgT3BlcmF0aW9uYWwsIGFuZCBGb3JtYWwgT3BlcmF0aW9uYWwgbWlsZXN0b25lc1x1MjAxNGtlZXBpbmcgZXZlcnkgc3R1ZGVudCBpbiB0aGVpciBab25lIG9mIFByb3hpbWFsIERldmVsb3BtZW50IVxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2dhcDoxMnB4O2p1c3RpZnktY29udGVudDpjZW50ZXI7ZmxleC13cmFwOndyYXA7XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cdTI2MDUgJHtzdGF0ZS5yZXNlYXJjaFBvaW50c30gUmVzZWFyY2ggUG9pbnRzPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cdUQ4M0VcdURERUEgJHtzdGF0ZS51bmxvY2tlZFVwZ3JhZGVzLmxlbmd0aH0gLyAke1VQR1JBREVTLmxlbmd0aH0gTGFiIFRvb2xzPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpcC1ib3hcIiBzdHlsZT1cInRleHQtYWxpZ246bGVmdDtcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+VGFrZWF3YXkgZm9yIEtcdTIwMTMxMiAmIFBhcmVudHM6PC9zdHJvbmc+IEdyZWF0IHRlYWNoaW5nIGlzblx1MjAxOXQgYWJvdXQgbWFraW5nIHRhc2tzIGVmZm9ydGxlc3NseSBlYXN5IG9yIGltcG9zc2libHkgaGFyZFx1MjAxNGl0XHUyMDE5cyBhYm91dCBtYXRjaGluZyB0aGUgbGVhcm5lclx1MjAxOXMgZGV2ZWxvcG1lbnRhbCBzdGFnZSBhbmQgZ2VudGx5IGZhZGluZyBzY2FmZm9sZGluZyBhcyBtYXN0ZXJ5IGdyb3dzLlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7Z2FwOjEwcHg7ZmxleC13cmFwOndyYXA7anVzdGlmeS1jb250ZW50OmNlbnRlcjtcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYWN0aW9uLWJ0blwiIGlkPVwiYnRuLXJlcGxheS13b3Jrc2hvcFwiPlBsYXkgQWdhaW48L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbE92ZXJsYXlFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlcGxheS13b3Jrc2hvcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uUmVzdGFydFdvcmtzaG9wKCk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUuYWN0aXZlQ29uY2VwdE1vZGFsKSB7XG4gICAgICBjb25zdCBjb25jZXB0ID0gQ09OQ0VQVFNbc3RhdGUuYWN0aXZlQ29uY2VwdE1vZGFsXTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsT3ZlcmxheUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0b3J5Ym9vay1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aXRsZS1iYWRnZVwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbTo0cHg7XCI+TmV3IENvbmNlcHQgVW5sb2NrZWQ8L3NwYW4+XG4gICAgICAgICAgICAgIDxoMyBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtjb25jZXB0LnRpdGxlfTwvaDM+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBpZD1cImJ0bi1jb25jZXB0LWNsb3NlXCIgYXJpYS1sYWJlbD1cIkNsb3NlXCI+XHUyNzE1PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjojYjg1YTJhO1wiPiR7Y29uY2VwdC5zdWJ0aXRsZX08L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cImNvbmNlcHQtYm9keVwiPiR7Y29uY2VwdC5wbGFpbkV4cGxhbmF0aW9ufTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGlwLWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz5SZWFsLUxpZmUgVGlwOjwvc3Ryb25nPiAke2NvbmNlcHQucmVhbFdvcmxkVGlwfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImFjdGlvbi1idG5cIiBpZD1cImJ0bi1jb25jZXB0LW9rXCI+R290IEl0ITwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBjb25zdCBkaXNtaXNzID0gKCkgPT4gdGhpcy5hY3Rpb25zLm9uQ29uY2VwdERpc21pc3MoKTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5RWwucXVlcnlTZWxlY3RvcignI2J0bi1jb25jZXB0LWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZGlzbWlzcyk7XG4gICAgICB0aGlzLm1vZGFsT3ZlcmxheUVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGRpc21pc3MpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS51cGdyYWRlc09wZW4pIHtcbiAgICAgIGNvbnN0IGl0ZW1zSHRtbCA9IFVQR1JBREVTLm1hcCgodSkgPT4ge1xuICAgICAgICBjb25zdCBvd25lZCA9IHN0YXRlLnVubG9ja2VkVXBncmFkZXMuaW5jbHVkZXModS5pZCk7XG4gICAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IHN0YXRlLnJlc2VhcmNoUG9pbnRzID49IHUuY29zdDtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1pdGVtICR7b3duZWQgPyAnb3duZWQnIDogJyd9XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1pbmZvXCI+XG4gICAgICAgICAgICAgIDxoND4ke3UuaWNvbn0gJHt1Lm5hbWV9PC9oND5cbiAgICAgICAgICAgICAgPHA+JHt1LmRlc2NyaXB0aW9ufTwvcD5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJkaXNwbGF5OmlubGluZS1ibG9jazttYXJnaW4tdG9wOjRweDtmb250LXNpemU6MTJweDtmb250LXdlaWdodDo3MDA7Y29sb3I6IzJiN2E1NDtcIj4ke3UuYm9udXNUYWd9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBvd25lZFxuICAgICAgICAgICAgICAgID8gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwidXBncmFkZS1idXktYnRuIG93bmVkLWJhZGdlXCIgZGlzYWJsZWQ+RXF1aXBwZWQgXHUyNzEzPC9idXR0b24+YFxuICAgICAgICAgICAgICAgIDogYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwidXBncmFkZS1idXktYnRuXCIgZGF0YS1idXk9XCIke3UuaWR9XCIgJHtjYW5BZmZvcmQgPyAnJyA6ICdkaXNhYmxlZCd9Plx1MjYwNSAke3UuY29zdH08L2J1dHRvbj5gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9KS5qb2luKCcnKTtcblxuICAgICAgdGhpcy5tb2RhbE92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic3Rvcnlib29rLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1RDgzRVx1RERFQSBMYWIgRXF1aXBtZW50IFVwZ3JhZGVzPC9oMz5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBpZD1cImJ0bi1jbG9zZS11cGdyYWRlc1wiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTRweDtjb2xvcjojNmI0ZTM0O1wiPlxuICAgICAgICAgICAgQXZhaWxhYmxlIFJlc2VhcmNoIFBvaW50czogPHN0cm9uZyBzdHlsZT1cImNvbG9yOiNiODZiMTE7XCI+XHUyNjA1ICR7c3RhdGUucmVzZWFyY2hQb2ludHN9IHB0czwvc3Ryb25nPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWxpc3RcIj4ke2l0ZW1zSHRtbH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICB0aGlzLm1vZGFsT3ZlcmxheUVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtdXBncmFkZXMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblNldFVwZ3JhZGVzT3BlbihmYWxzZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5RWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtYnV5XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgY29uc3QgaWQgPSAoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LmJ1eSBhcyBVcGdyYWRlSWQ7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uQnV5VXBncmFkZShpZCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHN0YXRlLmdsb3NzYXJ5T3Blbikge1xuICAgICAgY29uc3QgZW50cmllcyA9IE9iamVjdC52YWx1ZXMoQ09OQ0VQVFMpLm1hcCgoYykgPT4ge1xuICAgICAgICBjb25zdCBzZWVuID0gc3RhdGUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGMuaWQpO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWl0ZW0gJHtzZWVuID8gJ293bmVkJyA6ICcnfVwiIHN0eWxlPVwiZmxleC1kaXJlY3Rpb246Y29sdW1uO2FsaWduLWl0ZW1zOmZsZXgtc3RhcnQ7Z2FwOjZweDtcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWluZm9cIj5cbiAgICAgICAgICAgICAgPGg0PiR7c2VlbiA/ICdcdTI3MTMgJyA6ICdcdTIwMjIgJ30ke2MudGl0bGV9PC9oND5cbiAgICAgICAgICAgICAgPHA+JHtjLnBsYWluRXhwbGFuYXRpb259PC9wPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEyLjVweDtjb2xvcjojMWY2MTQyO1wiPjxzdHJvbmc+UmVhbC1MaWZlIFRpcDo8L3N0cm9uZz4gJHtjLnJlYWxXb3JsZFRpcH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pLmpvaW4oJycpO1xuXG4gICAgICB0aGlzLm1vZGFsT3ZlcmxheUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5tb2RhbE92ZXJsYXlFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdG9yeWJvb2stY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxoMyBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHVEODNEXHVEQ0Q2IERldmVsb3BtZW50YWwgUHN5Y2hvbG9neSBHdWlkZTwvaDM+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1vZGFsLWNsb3NlXCIgaWQ9XCJidG4tY2xvc2UtZ2xvc3NhcnlcIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1saXN0XCI+JHtlbnRyaWVzfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLm1vZGFsT3ZlcmxheUVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblNldEdsb3NzYXJ5T3BlbihmYWxzZSk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxPdmVybGF5RWwuaW5uZXJIVE1MID0gJyc7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdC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
