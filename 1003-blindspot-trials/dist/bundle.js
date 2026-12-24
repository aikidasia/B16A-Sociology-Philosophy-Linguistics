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

  // ../tmp/pf-build-phaser-shim-JM4yJa/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-JM4yJa/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/bgm_lab_pulse.mp3",
    hit: "assets/audio/sfx_pass_hit.wav",
    miss: "assets/audio/sfx_pass_miss.wav",
    ping: "assets/audio/sfx_ping.wav",
    dismiss: "assets/audio/sfx_dismiss.wav",
    anomaly: "assets/audio/sfx_anomaly.wav",
    complete: "assets/audio/sfx_trial_complete.wav",
    click: "assets/audio/sfx_ui_click.wav"
  };
  var LabAudio = class {
    mgr;
    loadingPromise = null;
    tracksLoaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "blindspot_trials_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      try {
        await this.mgr.unlock();
        if (!this.loadingPromise) {
          this.loadingPromise = this.mgr.load(TRACKS).then(() => {
            this.tracksLoaded = true;
          }).catch(() => {
            this.loadingPromise = null;
          });
        }
        await this.loadingPromise;
        if (this.tracksLoaded && !this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
        }
      } catch {
      }
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      const next = this.mgr.toggleMute();
      if (!next) {
        void this.unlockAndStart();
      }
      return next;
    }
    playHit() {
      if (!this.tracksLoaded) return;
      this.mgr.playSfx("hit", { volume: 0.72, jitter: 0.04 });
    }
    playMiss() {
      if (!this.tracksLoaded) return;
      this.mgr.playSfx("miss", { volume: 0.65 });
    }
    playPing() {
      if (!this.tracksLoaded) return;
      this.mgr.playSfx("ping", { volume: 0.75 });
    }
    playDismiss() {
      if (!this.tracksLoaded) return;
      this.mgr.playSfx("dismiss", { volume: 0.65 });
    }
    playAnomaly() {
      if (!this.tracksLoaded) return;
      this.mgr.playSfx("anomaly", { volume: 0.8 });
    }
    playComplete() {
      if (!this.tracksLoaded) return;
      this.mgr.playSfx("complete", { volume: 0.75 });
    }
    playClick() {
      if (!this.tracksLoaded) return;
      this.mgr.playSfx("click", { volume: 0.5 });
    }
  };

  // src/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/content.ts
  var TRIAL_META = {
    0: {
      badge: "TRAINING",
      name: "Focus Calibration",
      targetPasses: 3,
      durationHint: "Interactive Tutorial"
    },
    1: {
      badge: "TRIAL 1 / 3",
      name: "Single-Task Flow",
      targetPasses: 8,
      durationHint: "Baseline Speed"
    },
    2: {
      badge: "TRIAL 2 / 3",
      name: "Ping Multitasking",
      targetPasses: 9,
      durationHint: "Switch-Cost Audit"
    },
    3: {
      badge: "TRIAL 3 / 3",
      name: "Blindspot Audit",
      targetPasses: 10,
      durationHint: "Anomaly Detection"
    }
  };
  var CONCEPTS = {
    selective_attention: {
      id: "selective_attention",
      eyebrow: "CONCEPT 01 // SELECTIVE ATTENTION",
      title: "Your Brain Is a Spotlight",
      body: "Selective Attention is your brain\u2019s ability to aim a mental spotlight at one important job\u2014like counting glowing Cyan Focus orbs\u2014while tuning out distracting Amber tokens.",
      example: "<strong>Real-Life Example (Cocktail Party Effect):</strong> Even in a noisy cafeteria full of chatter, you can lock onto one friend\u2019s voice\u2014or instantly hear your own name from across the room.",
      buttonLabel: "START TRIAL 1: SINGLE-TASK FLOW"
    },
    cocktail_party: {
      id: "cocktail_party",
      eyebrow: "CONCEPT 02 // COCKTAIL PARTY EFFECT",
      title: "Filtering Signal from Noise",
      body: "Your brain constantly scans background noise for urgent signals. That is helpful for hearing your name, but it also means sudden alerts can hijack your focus.",
      example: "<strong>Study Tip:</strong> A quiet desk or headphones helps your brain spend less energy filtering out background distractions.",
      buttonLabel: "CONTINUE"
    },
    switch_cost: {
      id: "switch_cost",
      eyebrow: "CONCEPT 02 // MULTITASKING SWITCH-COST",
      title: 'Why "Multitasking" Slows You Down',
      body: "Human brains cannot do two demanding jobs at the exact same instant. Instead, we rapidly switch back and forth. Every switch forces your brain to reload the rules\u2014losing up to 40% of your speed!",
      example: "<strong>In Trial 2:</strong> Keep counting Cyan passes, but urgent chat pings will flash on screen. Dismiss each ping fast and watch the live <strong>Switch-Cost Stopwatch</strong> measure your slowdown.",
      buttonLabel: "START TRIAL 2: MULTITASKING"
    },
    inattentional_blindness: {
      id: "inattentional_blindness",
      eyebrow: "CONCEPT 03 // INATTENTIONAL BLINDNESS",
      title: "Missing What Is Right in Front of You",
      body: "Inattentional Blindness happens when you focus so hard on one demanding task that your brain completely ignores giant, unexpected things happening right in your field of view!",
      example: "<strong>In Trial 3:</strong> Keep tracking Cyan passes and clearing pings\u2014but stay alert! If anything strange strolls across the lab floor or shifts color, click/tap it or hit <strong>SPOT ANOMALY</strong>.",
      buttonLabel: "START TRIAL 3: BLINDSPOT AUDIT"
    }
  };
  var PING_TEMPLATES = [
    {
      app: "GROUP CHAT",
      title: "URGENT PING! (4 new)",
      body: 'Maya: "Wait did anyone finish question 7 before tomorrow??"'
    },
    {
      app: "LAB ALERT",
      title: "SENSOR CALIBRATION",
      body: "Oscilloscope channel B reports minor drift. Tap to acknowledge."
    },
    {
      app: "SOCIAL FEED",
      title: "TRENDING CLIP!",
      body: "Sam tagged you in a 12-second video. View now?"
    },
    {
      app: "STUDY REMINDER",
      title: "QUIZ IN 15 MIN",
      body: 'Flashcard deck "Brain & Perception" is ready for review.'
    },
    {
      app: "DIRECT MESSAGE",
      title: "NEW MESSAGE",
      body: 'Coach: "Practice starts 10 minutes earlier today!"'
    }
  ];
  var TUTORIAL_STEPS = [
    {
      tag: "STEP 1 OF 3 // AIM SPOTLIGHT",
      text: "Move your mouse (or drag your finger) across the lab ring to aim your glowing Focus Cone.",
      touchText: "Drag your finger across the lab ring to aim your glowing Focus Cone."
    },
    {
      tag: "STEP 2 OF 3 // COUNT CYAN PASSES",
      text: "Watch the glowing CYAN Focus orb travel between researchers. When it arrives and pulses, click/tap it or press SPACE!",
      touchText: "Watch the glowing CYAN Focus orb. When it arrives and pulses, tap it or tap COUNT CYAN PASS!"
    },
    {
      tag: "STEP 3 OF 3 // IGNORE DISTRACTORS",
      text: "Amber hexagons are distractors\u2014do NOT count them! Count 2 more Cyan passes to finish calibration.",
      touchText: "Amber hexagons are distractors\u2014ignore them! Count 2 more Cyan passes to finish calibration."
    }
  ];
  function buildRealWorldTakeaway(trialId, switchCostPct, gorillaSpotted, accuracyPct) {
    if (trialId === 1) {
      return `<strong>Baseline Logged (${accuracyPct}% accuracy):</strong> Notice how calm and steady single-task flow feels. When your brain only tracks one clear goal at a time, reaction speed stays sharp and errors stay low.`;
    }
    if (trialId === 2) {
      if (switchCostPct >= 12) {
        return `<strong>Real-World Study Connection:</strong> Those brief chat pings slowed your reactions by <strong>${switchCostPct}%</strong>! During homework, even a 3-second phone check forces your brain to rebuild focus. Try putting your phone on Do Not Disturb for 20-minute study blocks.`;
      }
      return `<strong>Real-World Study Connection:</strong> Even with quick reflexes, switching between pings and counting added a measurable delay. Silencing notifications during homework protects your peak speed and keeps study sessions shorter.`;
    }
    if (gorillaSpotted) {
      return `<strong>Eagle-Eyed Researcher!</strong> You spotted the unexpected lab visitor while juggling passes and pings. Most people miss it completely due to <em>Inattentional Blindness</em>. In real life, this is why texting while walking or biking is risky\u2014narrow focus hides surprises!`;
    }
    return `<strong>Classic Inattentional Blindness!</strong> Over half of real lab participants miss the gorilla too\u2014not because their eyes are broken, but because a busy brain filters out unexpected sights. In real life, keeping phones away while walking, biking, or studying keeps your full awareness online.`;
  }

  // src/LabScene.ts
  var LabScene = class extends import_phaser.default.Scene {
    cb;
    // Visual layers
    floorTile;
    studioGfx;
    coneGfx;
    stopwatchGfx;
    stopwatchLabel;
    researchers = [];
    consoles = [];
    gorillaSprite;
    orbs = [];
    feedbacks = [];
    // Layout geometry
    centerX = 640;
    centerY = 360;
    arenaRadius = 210;
    pointerX = 640;
    pointerY = 360;
    hasMovedPointer = false;
    pointerMoveDistance = 0;
    // Simulation state
    screen = "title";
    currentTrial = 0;
    totalScore = 0;
    lives = 3;
    tutorialStep = 0;
    paused = false;
    simTimeMs = 0;
    nextOrbId = 1;
    nextPingId = 1;
    // Spawners & trial state
    focusSpawnTimerMs = 0;
    distractorSpawnTimerMs = 0;
    pingSpawnTimerMs = 0;
    focusPassesSpawned = 0;
    focusPassesResolved = 0;
    targetPassesRequired = 8;
    activePing = null;
    switchRecoveryUntilMs = 0;
    baselineAvgRtMs = 360;
    // Trial 3 anomalies
    gorillaPhase = "hidden";
    gorillaSpotted = false;
    gorillaProgress = 0;
    gorillaY = 200;
    consoleShifted = false;
    consoleSpotted = false;
    // Current trial metrics
    metrics = this.createEmptyMetrics(0);
    // Input keys
    keySpace;
    keyDismiss;
    keyEnter;
    keyAnomaly;
    constructor() {
      super({ key: "LabScene" });
    }
    setCallbacks(callbacks) {
      this.cb = callbacks;
    }
    setBaselineRt(avgRtMs) {
      if (Number.isFinite(avgRtMs) && avgRtMs > 80) {
        this.baselineAvgRtMs = avgRtMs;
      }
    }
    createEmptyMetrics(trialId) {
      return {
        trialId,
        targetPassesTotal: TRIAL_META[trialId].targetPasses,
        targetHits: 0,
        targetMisses: 0,
        falseAlarms: 0,
        reactionTimesMs: [],
        avgReactionMs: 0,
        pingsShown: 0,
        pingsDismissed: 0,
        totalPingDistractionMs: 0,
        switchCostMs: 0,
        switchCostPct: 0,
        gorillaAppeared: false,
        gorillaSpotted: false,
        consoleShifted: false,
        consoleSpotted: false,
        scoreEarned: 0
      };
    }
    preload() {
      this.load.image("lab_floor", "assets/backgrounds/lab_floor.png");
      this.load.image("researcher_node", "assets/sprites/researcher_node.png");
      this.load.image("orb_focus", "assets/sprites/orb_focus.png");
      this.load.image("orb_distractor", "assets/sprites/orb_distractor.png");
      this.load.image("gorilla_cameo", "assets/sprites/gorilla_cameo.png");
      this.load.image("lab_prop_console", "assets/sprites/lab_prop_console.png");
    }
    create() {
      this.researchers = [];
      this.consoles = [];
      this.orbs = [];
      this.feedbacks = [];
      this.activePing = null;
      this.simTimeMs = 0;
      this.paused = false;
      this.hasMovedPointer = false;
      this.pointerMoveDistance = 0;
      this.tutorialStep = 0;
      this.focusPassesSpawned = 0;
      this.focusPassesResolved = 0;
      const w = this.scale.width;
      const h = this.scale.height;
      this.floorTile = this.add.tileSprite(0, 0, w, h, "lab_floor").setOrigin(0, 0).setDepth(0);
      this.floorTile.setTint(13358561);
      this.studioGfx = this.add.graphics().setDepth(2);
      for (let i = 0; i < 2; i++) {
        const c = this.add.image(0, 0, "lab_prop_console").setDepth(4).setAlpha(0.88);
        c.setInteractive({ useHandCursor: true });
        c.on("pointerdown", () => {
          if (i === 1 && this.consoleShifted && !this.consoleSpotted && this.screen === "playing") {
            this.spotConsoleAnomaly();
          }
        });
        this.consoles.push(c);
      }
      this.gorillaSprite = this.add.image(-200, 200, "gorilla_cameo").setDepth(5).setVisible(false).setInteractive({ useHandCursor: true });
      this.gorillaSprite.on("pointerdown", () => {
        if (this.isGorillaVisible() && !this.gorillaSpotted && this.screen === "playing") {
          this.spotGorillaAnomaly();
        }
      });
      for (let i = 0; i < 6; i++) {
        const ring = this.add.circle(0, 0, 42, 2282478, 0).setStrokeStyle(3, 2282478, 0).setDepth(6);
        const sprite = this.add.image(0, 0, "researcher_node").setDepth(7);
        this.researchers.push({ index: i, x: 0, y: 0, sprite, ring, pulseAlpha: 0 });
      }
      this.coneGfx = this.add.graphics().setDepth(12);
      this.stopwatchGfx = this.add.graphics().setDepth(14);
      this.stopwatchLabel = this.add.text(0, 0, "", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#fbbf24",
        stroke: "#0b1019",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(15).setVisible(false);
      this.layoutArena(w, h);
      this.pointerX = this.centerX;
      this.pointerY = this.centerY;
      this.input.on("pointermove", (p) => {
        const dx = p.x - this.pointerX;
        const dy = p.y - this.pointerY;
        this.pointerMoveDistance += Math.hypot(dx, dy);
        this.pointerX = p.x;
        this.pointerY = p.y;
        this.hasMovedPointer = true;
      });
      this.input.on("pointerdown", (p) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
        this.hasMovedPointer = true;
        if (this.screen !== "playing" && this.screen !== "tutorial") return;
        if (this.isGorillaVisible() && !this.gorillaSpotted) {
          const distG = import_phaser.default.Math.Distance.Between(p.x, p.y, this.gorillaSprite.x, this.gorillaSprite.y);
          if (distG <= 64) {
            this.spotGorillaAnomaly();
            return;
          }
        }
        if (this.consoleShifted && !this.consoleSpotted && this.consoles[1]) {
          const distC = import_phaser.default.Math.Distance.Between(p.x, p.y, this.consoles[1].x, this.consoles[1].y);
          if (distC <= 56) {
            this.spotConsoleAnomaly();
            return;
          }
        }
        const catchable = this.orbs.find((o) => o.isFocus && o.state === "catch_window");
        if (catchable) {
          const node = this.researchers[catchable.toIndex];
          const distOrb = import_phaser.default.Math.Distance.Between(p.x, p.y, catchable.sprite.x, catchable.sprite.y);
          const distNode = import_phaser.default.Math.Distance.Between(p.x, p.y, node.x, node.y);
          if (distOrb <= 76 || distNode <= 76) {
            this.handleCountPass();
            return;
          }
        }
      });
      if (this.input.keyboard) {
        this.keySpace = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
        this.keyDismiss = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E);
        this.keyEnter = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ENTER);
        this.keyAnomaly = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.F);
      }
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.spawnOrb(true, 0, 3, 1900);
      this.spawnOrb(false, 2, 5, 2200);
    }
    handleResize(gameSize) {
      this.layoutArena(gameSize.width, gameSize.height);
    }
    layoutArena(w, h) {
      this.floorTile.setSize(w, h);
      const isTutorial = this.screen === "tutorial";
      const topSafe = h < 480 ? isTutorial ? 118 : 62 : isTutorial ? 156 : 82;
      const botSafe = h < 480 ? 86 : 106;
      const availH = Math.max(150, h - topSafe - botSafe);
      const availW = Math.max(220, w - 36);
      this.centerX = w * 0.5;
      this.centerY = topSafe + availH * 0.5;
      this.arenaRadius = Math.max(66, Math.min(availW * 0.34, availH * 0.36, 210));
      const nodeScale = import_phaser.default.Math.Clamp(this.arenaRadius / 680, 0.19, 0.34);
      for (let i = 0; i < this.researchers.length; i++) {
        const angle = i / this.researchers.length * Math.PI * 2 - Math.PI / 2;
        const rx = this.centerX + Math.cos(angle) * this.arenaRadius;
        const ry = this.centerY + Math.sin(angle) * this.arenaRadius;
        const node = this.researchers[i];
        node.x = rx;
        node.y = ry;
        node.sprite.setPosition(rx, ry).setScale(nodeScale);
        const toCenter = Math.atan2(this.centerY - ry, this.centerX - rx);
        node.sprite.setRotation(toCenter + Math.PI / 2);
        node.ring.setPosition(rx, ry).setRadius(nodeScale * 135);
      }
      const consoleScale = import_phaser.default.Math.Clamp(this.arenaRadius / 700, 0.18, 0.32);
      const isPortrait = h > w * 1.1;
      if (this.consoles.length === 2) {
        if (isPortrait) {
          this.consoles[0].setPosition(w * 0.17, topSafe + 42).setScale(consoleScale).setRotation(0.15);
          this.consoles[1].setPosition(w * 0.83, topSafe + 42).setScale(consoleScale).setRotation(-0.15);
        } else {
          const offsetX = Math.min(w * 0.42, this.arenaRadius + 135);
          this.consoles[0].setPosition(this.centerX - offsetX, this.centerY).setScale(consoleScale).setRotation(Math.PI / 2);
          this.consoles[1].setPosition(this.centerX + offsetX, this.centerY).setScale(consoleScale).setRotation(-Math.PI / 2);
        }
      }
      this.stopwatchLabel.setPosition(this.centerX, this.centerY);
    }
    startMode(screen, trialId) {
      this.screen = screen;
      this.currentTrial = trialId;
      this.paused = false;
      this.clearOrbs();
      this.activePing = null;
      this.cb?.onPingDismissed();
      this.layoutArena(this.scale.width, this.scale.height);
      for (const c of this.consoles) {
        c.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      }
      this.gorillaPhase = "hidden";
      this.gorillaSpotted = false;
      this.gorillaProgress = 0;
      this.gorillaSprite.setVisible(false).clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      this.consoleShifted = false;
      this.consoleSpotted = false;
      this.metrics = this.createEmptyMetrics(trialId);
      this.targetPassesRequired = TRIAL_META[trialId].targetPasses;
      this.focusPassesSpawned = 0;
      this.focusPassesResolved = 0;
      this.switchRecoveryUntilMs = 0;
      if (screen === "tutorial") {
        this.tutorialStep = 0;
        this.pointerMoveDistance = 0;
        this.focusSpawnTimerMs = 900;
        this.distractorSpawnTimerMs = 3600;
        this.cb?.onTutorialStepChange(0);
      } else if (screen === "playing") {
        this.focusSpawnTimerMs = 700;
        this.distractorSpawnTimerMs = 1200;
        this.pingSpawnTimerMs = trialId === 2 ? 3200 : trialId === 3 ? 3800 : 999999;
      }
      this.emitHudUpdate();
    }
    setPaused(p) {
      this.paused = p;
    }
    setScreen(screen) {
      this.screen = screen;
      if (screen === "title" || screen === "audit" || screen === "concept") {
        this.activePing = null;
        this.cb?.onPingDismissed();
      }
    }
    clearOrbs() {
      for (const o of this.orbs) {
        o.sprite.destroy();
      }
      this.orbs = [];
    }
    isGorillaVisible() {
      return this.gorillaPhase === "walking" || this.gorillaPhase === "paused" || this.gorillaPhase === "leaving";
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        trial: this.currentTrial,
        score: this.totalScore,
        lives: this.lives,
        passesHit: this.metrics.targetHits,
        passesTotal: this.targetPassesRequired,
        activePing: this.activePing !== null,
        gorillaVisible: this.isGorillaVisible(),
        gorillaSpotted: this.gorillaSpotted,
        tutorialStep: this.tutorialStep,
        avgReactionMs: Math.round(this.metrics.avgReactionMs),
        switchCostMs: Math.round(this.metrics.switchCostMs),
        player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) }
      };
    }
    update(_time, delta) {
      if (!this.paused && (this.screen === "playing" || this.screen === "tutorial")) {
        if (this.keySpace && import_phaser.default.Input.Keyboard.JustDown(this.keySpace)) {
          this.handleCountPass();
        }
        if (this.keyDismiss && import_phaser.default.Input.Keyboard.JustDown(this.keyDismiss) || this.keyEnter && import_phaser.default.Input.Keyboard.JustDown(this.keyEnter)) {
          if (this.activePing) {
            this.dismissActivePing();
          }
        }
        if (this.keyAnomaly && import_phaser.default.Input.Keyboard.JustDown(this.keyAnomaly)) {
          this.handleSpotAnomalyButton();
        }
      }
      const dtMs = Math.min(delta, 50);
      this.stepSim(dtMs);
    }
    stepSim(dtMs) {
      if (this.paused) {
        this.drawStudioOverlay();
        return;
      }
      this.simTimeMs += dtMs;
      if (this.screen === "title" || this.screen === "audit" || this.screen === "concept") {
        const t = this.simTimeMs * 8e-4;
        this.pointerX = this.centerX + Math.cos(t) * (this.arenaRadius * 0.72);
        this.pointerY = this.centerY + Math.sin(t * 1.3) * (this.arenaRadius * 0.55);
        this.updateAmbientDemo(dtMs);
        this.updateOrbs(dtMs, true);
        this.updateFeedbacks(dtMs);
        this.drawStudioOverlay();
        return;
      }
      if (this.screen === "tutorial") {
        if (this.tutorialStep === 0 && (this.pointerMoveDistance > 110 || this.simTimeMs > 5500)) {
          this.tutorialStep = 1;
          this.cb?.onTutorialStepChange(1);
          this.spawnFocusPass();
        } else if (this.tutorialStep >= 1) {
          this.focusSpawnTimerMs -= dtMs;
          const hasFocusOrb = this.orbs.some((o) => o.isFocus);
          if (!hasFocusOrb && this.focusSpawnTimerMs <= 0 && this.metrics.targetHits < 3) {
            this.spawnFocusPass();
            this.focusSpawnTimerMs = 1350;
          }
          if (this.tutorialStep === 2) {
            this.distractorSpawnTimerMs -= dtMs;
            if (this.distractorSpawnTimerMs <= 0) {
              this.spawnDistractorPass();
              this.distractorSpawnTimerMs = 2100;
            }
          }
        }
      }
      if (this.screen === "playing") {
        this.updateTrialSpawners(dtMs);
        this.updatePingSystem(dtMs);
        if (this.currentTrial === 3) {
          this.updateTrial3Anomalies(dtMs);
        }
      }
      this.updateOrbs(dtMs, false);
      this.updateFeedbacks(dtMs);
      this.drawStudioOverlay();
      this.emitHudUpdate();
    }
    updateAmbientDemo(dtMs) {
      this.focusSpawnTimerMs -= dtMs;
      if (this.focusSpawnTimerMs <= 0 && this.orbs.length < 3) {
        const from = Math.floor(Math.random() * 6);
        const to = (from + 2 + Math.floor(Math.random() * 3)) % 6;
        this.spawnOrb(Math.random() < 0.55, from, to, 1850);
        this.focusSpawnTimerMs = 1100;
      }
    }
    updateTrialSpawners(dtMs) {
      if (this.focusPassesSpawned < this.targetPassesRequired) {
        this.focusSpawnTimerMs -= dtMs;
        const activeFocusCount = this.orbs.filter((o) => o.isFocus).length;
        if (this.focusSpawnTimerMs <= 0 && activeFocusCount === 0) {
          this.spawnFocusPass();
          const baseInterval = this.currentTrial === 1 ? 1050 : this.currentTrial === 2 ? 980 : 940;
          this.focusSpawnTimerMs = baseInterval;
        }
      }
      this.distractorSpawnTimerMs -= dtMs;
      const distractorCount = this.orbs.filter((o) => !o.isFocus).length;
      if (this.distractorSpawnTimerMs <= 0 && distractorCount < 2) {
        this.spawnDistractorPass();
        this.distractorSpawnTimerMs = this.currentTrial === 1 ? 1850 : 1450;
      }
      if (this.focusPassesResolved >= this.targetPassesRequired && this.orbs.filter((o) => o.isFocus).length === 0) {
        this.finishCurrentTrial();
      }
    }
    updatePingSystem(dtMs) {
      if (this.currentTrial < 2) return;
      if (this.activePing) {
        const elapsed = this.simTimeMs - this.activePing.spawnTimeMs;
        this.cb?.onPingTick(elapsed);
        return;
      }
      if (this.focusPassesResolved < this.targetPassesRequired - 1) {
        this.pingSpawnTimerMs -= dtMs;
        if (this.pingSpawnTimerMs <= 0) {
          this.spawnPingAlert();
          this.pingSpawnTimerMs = this.currentTrial === 2 ? 4600 : 5400;
        }
      }
    }
    spawnPingAlert() {
      const tpl = PING_TEMPLATES[this.metrics.pingsShown % PING_TEMPLATES.length];
      const positions = [
        { x: 54, y: 24 },
        { x: 14, y: 42 },
        { x: 50, y: 48 },
        { x: 18, y: 22 }
      ];
      const pos = positions[this.metrics.pingsShown % positions.length];
      this.activePing = {
        id: this.nextPingId++,
        app: tpl.app,
        title: tpl.title,
        body: tpl.body,
        spawnTimeMs: this.simTimeMs,
        xPercent: pos.x,
        yPercent: pos.y
      };
      this.metrics.pingsShown++;
      this.cb?.onPingSpawn(this.activePing);
      this.cb?.onPlaySfx("ping");
    }
    dismissActivePing() {
      if (!this.activePing) return;
      const distractedMs = Math.max(120, this.simTimeMs - this.activePing.spawnTimeMs);
      this.metrics.pingsDismissed++;
      this.metrics.totalPingDistractionMs += distractedMs;
      this.switchRecoveryUntilMs = this.simTimeMs + 2600;
      this.activePing = null;
      this.cb?.onPingDismissed();
      this.cb?.onPlaySfx("dismiss");
      this.spawnFloatingText(this.centerX, this.centerY - 34, `PING CLEARED (+${Math.round(distractedMs)}ms)`, "#f59e0b");
    }
    updateTrial3Anomalies(dtMs) {
      if (this.gorillaPhase === "hidden" && this.focusPassesSpawned >= 4) {
        this.gorillaPhase = "walking";
        this.gorillaProgress = 0;
        this.metrics.gorillaAppeared = true;
        this.gorillaY = this.centerY - this.arenaRadius * 0.42;
        const gScale = import_phaser.default.Math.Clamp(this.arenaRadius / 560, 0.24, 0.38);
        this.gorillaSprite.setVisible(true).setScale(gScale).setPosition(-60, this.gorillaY).setAlpha(0.92);
      }
      if (this.gorillaPhase === "walking") {
        this.gorillaProgress += dtMs / 3600;
        const startX = -60;
        const midX = this.centerX + this.arenaRadius * 0.32;
        const x = import_phaser.default.Math.Linear(startX, midX, Math.min(1, this.gorillaProgress));
        const bob = Math.sin(this.simTimeMs * 0.012) * 5;
        this.gorillaSprite.setPosition(x, this.gorillaY + bob);
        this.gorillaSprite.setRotation(Math.sin(this.simTimeMs * 0.01) * 0.08);
        if (this.gorillaProgress >= 1) {
          this.gorillaPhase = "paused";
          this.gorillaProgress = 0;
        }
      } else if (this.gorillaPhase === "paused") {
        this.gorillaProgress += dtMs / 1300;
        this.gorillaSprite.setRotation(Math.sin(this.simTimeMs * 0.018) * 0.16);
        if (this.gorillaProgress >= 1) {
          this.gorillaPhase = "leaving";
          this.gorillaProgress = 0;
        }
      } else if (this.gorillaPhase === "leaving") {
        this.gorillaProgress += dtMs / 2800;
        const midX = this.centerX + this.arenaRadius * 0.32;
        const endX = this.scale.width + 80;
        const x = import_phaser.default.Math.Linear(midX, endX, Math.min(1, this.gorillaProgress));
        const bob = Math.sin(this.simTimeMs * 0.012) * 5;
        this.gorillaSprite.setPosition(x, this.gorillaY + bob);
        if (this.gorillaProgress >= 1) {
          this.gorillaPhase = "done";
          this.gorillaSprite.setVisible(false);
        }
      }
      if (!this.consoleShifted && this.focusPassesSpawned >= 6 && this.consoles[1]) {
        this.consoleShifted = true;
        this.metrics.consoleShifted = true;
        this.consoles[1].setTint(16007006);
      }
    }
    handleSpotAnomalyButton() {
      if (this.screen !== "playing" || this.currentTrial !== 3) return;
      if (this.isGorillaVisible() && !this.gorillaSpotted) {
        this.spotGorillaAnomaly();
      } else if (this.consoleShifted && !this.consoleSpotted) {
        this.spotConsoleAnomaly();
      } else {
        this.spawnFloatingText(this.centerX, this.centerY + 40, "NO ANOMALY RIGHT NOW", "#94a3b8");
      }
    }
    spotGorillaAnomaly() {
      this.gorillaSpotted = true;
      this.metrics.gorillaSpotted = true;
      this.totalScore += 300;
      this.metrics.scoreEarned += 300;
      this.gorillaSprite.setTint(3462041);
      this.cb?.onPlaySfx("anomaly");
      this.spawnFloatingText(this.gorillaSprite.x, this.gorillaSprite.y - 40, "GORILLA SPOTTED! +300", "#34d399");
    }
    spotConsoleAnomaly() {
      this.consoleSpotted = true;
      this.metrics.consoleSpotted = true;
      this.totalScore += 150;
      this.metrics.scoreEarned += 150;
      this.consoles[1].setTint(3462041);
      this.cb?.onPlaySfx("anomaly");
      this.spawnFloatingText(this.consoles[1].x, this.consoles[1].y - 36, "CONSOLE SHIFT SPOTTED! +150", "#34d399");
    }
    spawnFocusPass() {
      const from = Math.floor(Math.random() * this.researchers.length);
      const offset = 2 + Math.floor(Math.random() * 3);
      const to = (from + offset) % this.researchers.length;
      const dur = this.screen === "tutorial" ? 1450 : this.currentTrial === 1 ? 1280 : 1180;
      this.spawnOrb(true, from, to, dur);
      this.focusPassesSpawned++;
    }
    spawnDistractorPass() {
      const from = Math.floor(Math.random() * this.researchers.length);
      const offset = 1 + Math.floor(Math.random() * 4);
      const to = (from + offset) % this.researchers.length;
      this.spawnOrb(false, from, to, 1350);
    }
    spawnOrb(isFocus, fromIndex, toIndex, durationMs) {
      const from = this.researchers[fromIndex];
      const to = this.researchers[toIndex];
      const orbScale = import_phaser.default.Math.Clamp(this.arenaRadius / 1100, 0.14, 0.22);
      const sprite = this.add.image(from.x, from.y, isFocus ? "orb_focus" : "orb_distractor").setScale(orbScale).setDepth(isFocus ? 10 : 8);
      const midX = (from.x + to.x) * 0.5 + (this.centerX - (from.x + to.x) * 0.5) * 0.35;
      const midY = (from.y + to.y) * 0.5 + (this.centerY - (from.y + to.y) * 0.5) * 0.35;
      this.orbs.push({
        id: this.nextOrbId++,
        isFocus,
        fromIndex,
        toIndex,
        progress: 0,
        durationMs,
        sprite,
        state: "flying",
        windowElapsedMs: 0,
        windowDurationMs: this.screen === "tutorial" ? 1400 : 1050,
        arrivedAtSimMs: 0,
        controlX: midX,
        controlY: midY
      });
    }
    updateOrbs(dtMs, isDemo) {
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const orb = this.orbs[i];
        const from = this.researchers[orb.fromIndex];
        const to = this.researchers[orb.toIndex];
        if (orb.state === "flying") {
          orb.progress += dtMs / orb.durationMs;
          const t = Math.min(1, orb.progress);
          const inv = 1 - t;
          const x = inv * inv * from.x + 2 * inv * t * orb.controlX + t * t * to.x;
          const y = inv * inv * from.y + 2 * inv * t * orb.controlY + t * t * to.y;
          orb.sprite.setPosition(x, y);
          orb.sprite.rotation += dtMs * (orb.isFocus ? 3e-3 : -22e-4);
          if (orb.progress >= 1) {
            if (isDemo || !orb.isFocus) {
              orb.state = "done";
              orb.sprite.destroy();
              this.orbs.splice(i, 1);
            } else {
              orb.state = "catch_window";
              orb.arrivedAtSimMs = this.simTimeMs;
              orb.windowElapsedMs = 0;
              to.pulseAlpha = 1;
            }
          }
        } else if (orb.state === "catch_window") {
          orb.windowElapsedMs += dtMs;
          const pulse = 1 + Math.sin(orb.windowElapsedMs * 0.025) * 0.16;
          const baseScale = import_phaser.default.Math.Clamp(this.arenaRadius / 1100, 0.14, 0.22);
          orb.sprite.setPosition(to.x, to.y).setScale(baseScale * pulse);
          to.pulseAlpha = Math.max(0.2, 1 - orb.windowElapsedMs / orb.windowDurationMs);
          if (orb.windowElapsedMs >= orb.windowDurationMs) {
            orb.state = "done";
            orb.sprite.destroy();
            this.orbs.splice(i, 1);
            to.pulseAlpha = 0;
            if (this.screen === "playing") {
              this.metrics.targetMisses++;
              this.focusPassesResolved++;
              this.cb?.onPlaySfx("miss");
              this.spawnFloatingText(to.x, to.y - 34, "MISSED PASS", "#fb7185");
            } else if (this.screen === "tutorial") {
              this.spawnFloatingText(to.x, to.y - 34, "TRY AGAIN!", "#f59e0b");
              this.focusSpawnTimerMs = 600;
            }
          }
        }
      }
      for (const node of this.researchers) {
        if (node.pulseAlpha > 0) {
          node.ring.setStrokeStyle(3.5, 2282478, node.pulseAlpha);
          node.ring.setFillStyle(2282478, node.pulseAlpha * 0.16);
          node.pulseAlpha = Math.max(0, node.pulseAlpha - dtMs * 18e-4);
        } else {
          node.ring.setStrokeStyle(2, 2282478, 0.14);
          node.ring.setFillStyle(2282478, 0);
        }
      }
    }
    handleCountPass() {
      if (this.paused || this.screen !== "playing" && this.screen !== "tutorial") return;
      const idx = this.orbs.findIndex(
        (o) => o.isFocus && (o.state === "catch_window" || o.state === "flying" && o.progress >= 0.84)
      );
      if (idx >= 0) {
        const orb = this.orbs[idx];
        const to = this.researchers[orb.toIndex];
        const rawRt = orb.state === "catch_window" ? Math.max(140, this.simTimeMs - orb.arrivedAtSimMs) : 180;
        const underSwitchLoad = this.activePing !== null || this.simTimeMs < this.switchRecoveryUntilMs;
        const recordedRt = underSwitchLoad ? rawRt + (this.activePing ? 140 : 65) : rawRt;
        orb.sprite.destroy();
        this.orbs.splice(idx, 1);
        to.pulseAlpha = 0;
        this.metrics.targetHits++;
        this.metrics.reactionTimesMs.push(recordedRt);
        this.recomputeMetrics();
        const bonus = Math.max(40, Math.round(140 - recordedRt * 0.1));
        this.totalScore += bonus;
        this.metrics.scoreEarned += bonus;
        this.focusPassesResolved++;
        this.cb?.onPlaySfx("hit");
        this.spawnFloatingText(to.x, to.y - 34, `+${bonus} (${Math.round(recordedRt)}ms)`, "#22d3ee");
        if (this.screen === "tutorial") {
          if (this.tutorialStep === 1 && this.metrics.targetHits >= 1) {
            this.tutorialStep = 2;
            this.cb?.onTutorialStepChange(2);
            this.spawnDistractorPass();
            this.focusSpawnTimerMs = 1100;
          } else if (this.metrics.targetHits >= 3) {
            this.cb?.onPlaySfx("complete");
            this.cb?.onTutorialFinished();
          }
        }
      } else {
        if (this.screen === "playing") {
          this.metrics.falseAlarms++;
          this.totalScore = Math.max(0, this.totalScore - 25);
          this.cb?.onPlaySfx("miss");
          this.spawnFloatingText(this.pointerX, this.pointerY - 26, "FALSE ALARM (-25)", "#f59e0b");
        } else if (this.screen === "tutorial") {
          this.cb?.onPlaySfx("miss");
          this.spawnFloatingText(this.pointerX, this.pointerY - 26, "WAIT FOR CYAN PASS!", "#f59e0b");
        }
      }
    }
    recomputeMetrics() {
      const rts = this.metrics.reactionTimesMs;
      if (rts.length > 0) {
        this.metrics.avgReactionMs = rts.reduce((a, b) => a + b, 0) / rts.length;
      }
      if (this.currentTrial >= 2) {
        const avgPingOverhead = this.metrics.pingsDismissed > 0 ? Math.min(260, this.metrics.totalPingDistractionMs / Math.max(1, this.metrics.targetPassesTotal) * 0.45) : 0;
        const rtDiff = Math.max(0, this.metrics.avgReactionMs - this.baselineAvgRtMs);
        this.metrics.switchCostMs = Math.max(rtDiff, avgPingOverhead);
        this.metrics.switchCostPct = Math.min(
          48,
          Math.round(this.metrics.switchCostMs / Math.max(220, this.baselineAvgRtMs) * 100)
        );
      }
    }
    finishCurrentTrial() {
      this.recomputeMetrics();
      this.activePing = null;
      this.cb?.onPingDismissed();
      this.cb?.onPlaySfx("complete");
      this.screen = "audit";
      this.cb?.onTrialComplete({ ...this.metrics, reactionTimesMs: [...this.metrics.reactionTimesMs] });
    }
    spawnFloatingText(x, y, label, color) {
      const text = this.add.text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#0b1019",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(18);
      this.feedbacks.push({ text, ageMs: 0, maxAgeMs: 950 });
    }
    updateFeedbacks(dtMs) {
      for (let i = this.feedbacks.length - 1; i >= 0; i--) {
        const f = this.feedbacks[i];
        f.ageMs += dtMs;
        f.text.y -= dtMs * 0.038;
        f.text.setAlpha(Math.max(0, 1 - f.ageMs / f.maxAgeMs));
        if (f.ageMs >= f.maxAgeMs) {
          f.text.destroy();
          this.feedbacks.splice(i, 1);
        }
      }
    }
    drawStudioOverlay() {
      this.studioGfx.clear();
      this.studioGfx.lineStyle(1.5, 2282478, 0.16);
      this.studioGfx.strokeCircle(this.centerX, this.centerY, this.arenaRadius);
      this.studioGfx.lineStyle(1, 3718648, 0.09);
      this.studioGfx.strokeCircle(this.centerX, this.centerY, this.arenaRadius * 0.62);
      this.studioGfx.lineStyle(1.5, 2282478, 0.28);
      this.studioGfx.beginPath();
      const waveW = this.arenaRadius * 0.55;
      for (let s = -16; s <= 16; s++) {
        const px = this.centerX + s / 16 * waveW;
        const amp = this.activePing ? 14 : 6;
        const py = this.centerY + Math.sin(s * 0.45 + this.simTimeMs * 8e-3) * amp * Math.cos(s / 16 * (Math.PI / 2));
        if (s === -16) this.studioGfx.moveTo(px, py);
        else this.studioGfx.lineTo(px, py);
      }
      this.studioGfx.strokePath();
      this.coneGfx.clear();
      const originX = this.centerX;
      const originY = this.scale.height + 30;
      const angle = Math.atan2(this.pointerY - originY, this.pointerX - originX);
      const dist = Math.min(this.scale.height * 1.15, import_phaser.default.Math.Distance.Between(originX, originY, this.pointerX, this.pointerY) + 95);
      const halfSpread = 0.21;
      const coneColor = this.activePing ? 16096779 : 2282478;
      this.coneGfx.fillStyle(coneColor, 0.08);
      this.coneGfx.beginPath();
      this.coneGfx.moveTo(originX, originY);
      this.coneGfx.lineTo(originX + Math.cos(angle - halfSpread) * dist, originY + Math.sin(angle - halfSpread) * dist);
      this.coneGfx.lineTo(originX + Math.cos(angle + halfSpread) * dist, originY + Math.sin(angle + halfSpread) * dist);
      this.coneGfx.closePath();
      this.coneGfx.fillPath();
      this.coneGfx.fillStyle(coneColor, 0.11);
      this.coneGfx.fillCircle(this.pointerX, this.pointerY, 64);
      this.coneGfx.lineStyle(1.5, coneColor, 0.55);
      this.coneGfx.strokeCircle(this.pointerX, this.pointerY, 34);
      this.stopwatchGfx.clear();
      if (this.screen === "playing" && this.currentTrial >= 2 && (this.activePing || this.simTimeMs < this.switchRecoveryUntilMs)) {
        const elapsed = this.activePing ? this.simTimeMs - this.activePing.spawnTimeMs : this.switchRecoveryUntilMs - this.simTimeMs;
        const sweep = elapsed % 2e3 / 2e3 * Math.PI * 2;
        const r = Math.min(54, this.arenaRadius * 0.34);
        this.stopwatchGfx.fillStyle(725017, 0.72);
        this.stopwatchGfx.fillCircle(this.centerX, this.centerY, r);
        this.stopwatchGfx.lineStyle(4, this.activePing ? 16478597 : 16096779, 0.9);
        this.stopwatchGfx.beginPath();
        this.stopwatchGfx.arc(this.centerX, this.centerY, r, -Math.PI / 2, -Math.PI / 2 + sweep, false);
        this.stopwatchGfx.strokePath();
        this.stopwatchLabel.setVisible(true).setText(this.activePing ? `+${Math.round(elapsed)}ms` : "RECOVERING").setColor(this.activePing ? "#fb7185" : "#fbbf24");
      } else {
        this.stopwatchLabel.setVisible(false);
      }
    }
    emitHudUpdate() {
      this.cb?.onHudUpdate({
        passesCompleted: this.screen === "tutorial" ? this.metrics.targetHits : this.focusPassesResolved,
        passesTarget: this.targetPassesRequired,
        score: this.totalScore,
        avgReactionMs: this.metrics.avgReactionMs,
        switchCostActive: this.activePing !== null,
        switchCostMs: this.activePing ? this.metrics.switchCostMs + (this.simTimeMs - this.activePing.spawnTimeMs) : this.metrics.switchCostMs,
        trialId: this.currentTrial
      });
    }
  };

  // src/ui.ts
  var LabUI = class {
    cb;
    isCoarse;
    hudTop;
    hudBottom;
    tutorialBanner;
    pingLayer;
    modalTitle;
    modalConcept;
    modalAudit;
    elTrialLabel;
    elTrialName;
    elPasses;
    elProgressFill;
    elSwPill;
    elSwLabel;
    elSwValue;
    elScore;
    elMuteBtn;
    elSpotBtn;
    elHint;
    elTutTag;
    elTutText;
    elTitleBest;
    activePingTimerEl = null;
    constructor(callbacks) {
      this.cb = callbacks;
      this.isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.hudTop = document.getElementById("hud-top");
      this.hudBottom = document.getElementById("hud-bottom");
      this.tutorialBanner = document.getElementById("tutorial-banner");
      this.pingLayer = document.getElementById("ping-layer");
      this.modalTitle = document.getElementById("modal-title");
      this.modalConcept = document.getElementById("modal-concept");
      this.modalAudit = document.getElementById("modal-audit");
      this.elTrialLabel = document.getElementById("hud-trial-label");
      this.elTrialName = document.getElementById("hud-trial-name");
      this.elPasses = document.getElementById("hud-passes");
      this.elProgressFill = document.getElementById("hud-progress-fill");
      this.elSwPill = document.getElementById("stopwatch-pill");
      this.elSwLabel = document.getElementById("hud-sw-label");
      this.elSwValue = document.getElementById("hud-sw-value");
      this.elScore = document.getElementById("hud-score");
      this.elMuteBtn = document.getElementById("btn-mute");
      this.elSpotBtn = document.getElementById("btn-spot-anomaly");
      this.elHint = document.getElementById("hud-hint");
      this.elTutTag = document.getElementById("tut-step-tag");
      this.elTutText = document.getElementById("tut-step-text");
      this.elTitleBest = document.getElementById("title-best-record");
      if (this.isCoarse) {
        document.getElementById("key-badge-pass")?.classList.add("hidden");
        document.getElementById("key-badge-anom")?.classList.add("hidden");
      }
      this.bindEvents();
    }
    bindEvents() {
      document.getElementById("btn-start-lab").addEventListener("click", () => {
        this.cb.onStartLab(false);
      });
      document.getElementById("btn-skip-tutorial").addEventListener("click", () => {
        this.cb.onStartLab(true);
      });
      document.getElementById("btn-skip-tut-inline").addEventListener("click", () => {
        this.cb.onSkipTutorialInline();
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.cb.onConceptConfirm();
      });
      document.getElementById("btn-count-pass").addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.cb.onCountPass();
      });
      this.elSpotBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.cb.onSpotAnomaly();
      });
      this.elMuteBtn.addEventListener("click", () => {
        this.cb.onToggleMute();
      });
      document.getElementById("btn-menu").addEventListener("click", () => {
        this.cb.onOpenMenu();
      });
      document.getElementById("btn-audit-next").addEventListener("click", () => {
        this.cb.onAuditNext();
      });
      document.getElementById("btn-audit-replay").addEventListener("click", () => {
        this.cb.onAuditReplay();
      });
    }
    setMutedLabel(muted) {
      this.elMuteBtn.textContent = muted ? "MUTED" : "SFX ON";
    }
    showTitle(saved) {
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.tutorialBanner.classList.add("hidden");
      this.modalConcept.classList.add("hidden");
      this.modalAudit.classList.add("hidden");
      this.clearPing();
      if (saved.bestScore > 0) {
        const fastStr = saved.fastestBaselineMs ? ` \xB7 Fastest Avg RT: ${saved.fastestBaselineMs} ms` : "";
        this.elTitleBest.textContent = `Lab Record \u2014 Best Focus Score: ${saved.bestScore}${fastStr}`;
        this.elTitleBest.classList.remove("hidden");
      } else {
        this.elTitleBest.classList.add("hidden");
      }
      this.modalTitle.classList.remove("hidden");
    }
    showGameplayHUD(trialId) {
      this.modalTitle.classList.add("hidden");
      this.modalConcept.classList.add("hidden");
      this.modalAudit.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.hudBottom.classList.remove("hidden");
      const meta = TRIAL_META[trialId];
      this.elTrialLabel.textContent = meta.badge;
      this.elTrialName.textContent = meta.name;
      if (trialId === 0) {
        this.tutorialBanner.classList.remove("hidden");
        this.elSpotBtn.classList.add("hidden");
        this.elHint.textContent = this.isCoarse ? "Tap glowing Cyan passes when they arrive. Ignore Amber tokens." : "Click glowing Cyan passes or press SPACE when they arrive. Ignore Amber tokens.";
      } else {
        this.tutorialBanner.classList.add("hidden");
        if (trialId === 3) {
          this.elSpotBtn.classList.remove("hidden");
          this.elHint.textContent = this.isCoarse ? "Count Cyan passes, dismiss pings, & tap anything unusual on the lab floor!" : "SPACE: Count Cyan pass \xB7 E: Dismiss ping \xB7 F or click: Spot unusual visitors!";
        } else if (trialId === 2) {
          this.elSpotBtn.classList.add("hidden");
          this.elHint.textContent = this.isCoarse ? "Count Cyan passes & tap DISMISS fast on flashing chat pings!" : "SPACE: Count Cyan pass \xB7 E or click: Dismiss flashing chat pings!";
        } else {
          this.elSpotBtn.classList.add("hidden");
          this.elHint.textContent = this.isCoarse ? "Tap glowing Cyan orbs when they arrive at a researcher. Ignore Amber." : "Click Cyan orbs or press SPACE when they arrive at a researcher. Ignore Amber.";
        }
      }
    }
    updateTutorialStep(stepIndex) {
      const step = TUTORIAL_STEPS[Math.min(stepIndex, TUTORIAL_STEPS.length - 1)];
      this.elTutTag.textContent = step.tag;
      this.elTutText.textContent = this.isCoarse ? step.touchText : step.text;
    }
    updateHUD(opts) {
      this.elPasses.textContent = `${opts.passesCompleted} / ${opts.passesTarget}`;
      const pct = Math.min(100, Math.round(opts.passesCompleted / Math.max(1, opts.passesTarget) * 100));
      this.elProgressFill.style.width = `${pct}%`;
      this.elScore.textContent = String(opts.score);
      if (opts.trialId >= 2 && (opts.switchCostActive || opts.switchCostMs > 0)) {
        this.elSwLabel.textContent = opts.switchCostActive ? "SWITCH-COST LIVE" : "SWITCH PENALTY";
        this.elSwValue.textContent = `+${Math.round(opts.switchCostMs)} ms`;
        this.elSwPill.classList.toggle("active-penalty", opts.switchCostActive);
      } else {
        this.elSwLabel.textContent = "AVG REACTION";
        this.elSwValue.textContent = opts.avgReactionMs > 0 ? `${Math.round(opts.avgReactionMs)} ms` : "-- ms";
        this.elSwPill.classList.remove("active-penalty");
      }
    }
    showConcept(conceptId) {
      const data = CONCEPTS[conceptId];
      this.clearPing();
      this.modalTitle.classList.add("hidden");
      this.modalAudit.classList.add("hidden");
      this.tutorialBanner.classList.add("hidden");
      document.getElementById("concept-eyebrow").textContent = data.eyebrow;
      document.getElementById("concept-title").textContent = data.title;
      document.getElementById("concept-body").textContent = data.body;
      document.getElementById("concept-example").innerHTML = data.example;
      document.getElementById("btn-concept-ok").textContent = data.buttonLabel;
      this.modalConcept.classList.remove("hidden");
    }
    hideConcept() {
      this.modalConcept.classList.add("hidden");
    }
    showPing(ping) {
      this.clearPing();
      const box = document.createElement("div");
      box.className = "ping-window";
      box.style.left = `clamp(14px, ${ping.xPercent}%, calc(100vw - 334px))`;
      box.style.top = `clamp(80px, ${ping.yPercent}%, calc(100dvh - 230px))`;
      const keyHint = this.isCoarse ? "" : " [E]";
      box.innerHTML = `
      <div class="ping-header">
        <span class="ping-app"><span class="ping-dot"></span>${ping.app}</span>
        <span class="ping-timer" id="active-ping-timer">+0 ms</span>
      </div>
      <h3 class="ping-title">${ping.title}</h3>
      <p class="ping-body">${ping.body}</p>
      <button type="button" class="ping-dismiss-btn">DISMISS ALERT${keyHint}</button>
    `;
      const btn = box.querySelector(".ping-dismiss-btn");
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.cb.onDismissPing();
      });
      this.pingLayer.appendChild(box);
      this.activePingTimerEl = box.querySelector("#active-ping-timer");
    }
    updatePingTimer(elapsedMs) {
      if (this.activePingTimerEl) {
        this.activePingTimerEl.textContent = `+${Math.round(elapsedMs)} ms`;
      }
    }
    clearPing() {
      this.pingLayer.innerHTML = "";
      this.activePingTimerEl = null;
    }
    showAudit(metrics, baselineMetrics, totalScore, isFinalAudit) {
      this.clearPing();
      this.tutorialBanner.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      const accuracyPct = Math.round(
        metrics.targetHits / Math.max(1, metrics.targetHits + metrics.targetMisses + metrics.falseAlarms) * 100
      );
      const eyebrow = document.getElementById("audit-eyebrow");
      const title = document.getElementById("audit-title");
      const summary = document.getElementById("audit-summary");
      const metricsEl = document.getElementById("audit-metrics");
      const rtCompareEl = document.getElementById("audit-rt-compare");
      const anomalyBox = document.getElementById("audit-anomaly-box");
      const takeawayEl = document.getElementById("audit-takeaway");
      const nextBtn = document.getElementById("btn-audit-next");
      const replayBtn = document.getElementById("btn-audit-replay");
      eyebrow.textContent = isFinalAudit ? "FINAL LAB AUDIT // ALL 3 TRIALS COMPLETE" : `TRIAL ${metrics.trialId} OF 3 // LAB AUDIT`;
      title.textContent = isFinalAudit ? "Attention Bottleneck Report" : `${TRIAL_META[metrics.trialId].name} Review`;
      summary.textContent = isFinalAudit ? `Total Lab Focus Score: ${totalScore}. Here is how selective attention, multitasking pings, and inattentional blindness affected your real reaction data.` : `You caught ${metrics.targetHits} of ${metrics.targetPassesTotal} Cyan Focus passes (${accuracyPct}% accuracy) with ${metrics.falseAlarms} false alarm${metrics.falseAlarms === 1 ? "" : "s"}.`;
      const avgRtText = metrics.avgReactionMs > 0 ? `${Math.round(metrics.avgReactionMs)} ms` : "-- ms";
      const extraBox = metrics.trialId >= 2 ? `<div class="metric-box highlight-amber">
             <div class="metric-k">Switch-Cost Loss</div>
             <div class="metric-v" style="color:#f59e0b;">+${metrics.switchCostPct}%</div>
             <div class="metric-sub">+${Math.round(metrics.switchCostMs)} ms slower</div>
           </div>` : `<div class="metric-box">
             <div class="metric-k">False Alarms</div>
             <div class="metric-v">${metrics.falseAlarms}</div>
             <div class="metric-sub">Amber distractors</div>
           </div>`;
      metricsEl.innerHTML = `
      <div class="metric-box highlight-cyan">
        <div class="metric-k">Accuracy</div>
        <div class="metric-v" style="color:#22d3ee;">${accuracyPct}%</div>
        <div class="metric-sub">${metrics.targetHits}/${metrics.targetPassesTotal} passes</div>
      </div>
      <div class="metric-box">
        <div class="metric-k">Avg Reaction</div>
        <div class="metric-v">${avgRtText}</div>
        <div class="metric-sub">Per Cyan pass</div>
      </div>
      ${extraBox}
    `;
      if (metrics.trialId >= 2 && baselineMetrics && baselineMetrics.avgReactionMs > 0) {
        const baseRt = Math.round(baselineMetrics.avgReactionMs);
        const multiRt = Math.round(metrics.avgReactionMs || baseRt + metrics.switchCostMs);
        const maxVal = Math.max(baseRt, multiRt, 700);
        const basePct = Math.min(100, Math.round(baseRt / maxVal * 100));
        const multiPct = Math.min(100, Math.round(multiRt / maxVal * 100));
        rtCompareEl.innerHTML = `
        <div class="metric-k" style="margin-bottom:6px;">REACTION-TIME COMPARISON (LOWER IS FASTER)</div>
        <div class="rt-row">
          <span class="rt-label">Single-Task</span>
          <div class="rt-bar-track"><div class="rt-bar-fill cyan" style="width:${basePct}%"></div></div>
          <span class="rt-val">${baseRt} ms</span>
        </div>
        <div class="rt-row">
          <span class="rt-label">With Pings</span>
          <div class="rt-bar-track"><div class="rt-bar-fill amber" style="width:${multiPct}%"></div></div>
          <span class="rt-val">${multiRt} ms</span>
        </div>
      `;
        rtCompareEl.classList.remove("hidden");
      } else {
        rtCompareEl.classList.add("hidden");
      }
      if (metrics.trialId === 3) {
        anomalyBox.classList.remove("hidden");
        anomalyBox.classList.toggle("spotted", metrics.gorillaSpotted);
        const consoleNote = metrics.consoleShifted ? metrics.consoleSpotted ? " Bonus: you also noticed the lab console turn magenta!" : " Bonus anomaly: the right lab console also shifted from cyan to magenta!" : "";
        anomalyBox.innerHTML = `
        <img src="assets/sprites/gorilla_cameo.png" alt="Lab Gorilla Visitor" />
        <div>
          <div style="font-weight:700;font-size:15px;color:${metrics.gorillaSpotted ? "#34d399" : "#fb7185"};margin-bottom:3px;">
            ${metrics.gorillaSpotted ? "ANOMALY SPOTTED: GORILLA CAMEO!" : "MISSED ANOMALY: DID YOU SEE THE GORILLA?"}
          </div>
          <div style="font-size:13.5px;color:#cbd5e1;line-height:1.4;">
            ${metrics.gorillaSpotted ? `Nice catch! You spotted the lab-badged gorilla strolling across the studio floor mid-trial.${consoleNote}` : `While you were counting Cyan passes and clearing pings, a gorilla wearing a lab badge walked right across the studio floor!${consoleNote}`}
          </div>
        </div>
      `;
      } else {
        anomalyBox.classList.add("hidden");
      }
      takeawayEl.innerHTML = buildRealWorldTakeaway(
        metrics.trialId,
        metrics.switchCostPct,
        metrics.gorillaSpotted,
        accuracyPct
      );
      if (isFinalAudit) {
        nextBtn.textContent = "PLAY AGAIN (NEW RUN)";
        replayBtn.textContent = "REPLAY TRIAL 3";
      } else {
        nextBtn.textContent = `NEXT: TRIAL ${metrics.trialId + 1}`;
        replayBtn.textContent = `REPLAY TRIAL ${metrics.trialId}`;
      }
      this.modalAudit.classList.remove("hidden");
    }
    hideAudit() {
      this.modalAudit.classList.add("hidden");
    }
  };

  // src/main.ts
  var SAVE_KEY = "blindspot_trials_stats_v1";
  var DEFAULT_STATS = {
    schemaVersion: 1,
    bestScore: 0,
    fastestBaselineMs: null,
    lowestSwitchCostPct: null,
    tutorialCompleted: false,
    runsCompleted: 0
  };
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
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
    try {
      await document.fonts.ready;
    } catch {
    }
    const audio = new LabAudio();
    const rawSaved = await loadState(SAVE_KEY, DEFAULT_STATS);
    const saved = {
      ...DEFAULT_STATS,
      ...rawSaved && typeof rawSaved === "object" ? rawSaved : {},
      bestScore: Number.isFinite(rawSaved?.bestScore) ? rawSaved.bestScore : 0,
      runsCompleted: Number.isFinite(rawSaved?.runsCompleted) ? rawSaved.runsCompleted : 0
    };
    let pendingTrialAfterConcept = 1;
    let lastCompletedTrial = 1;
    let baselineMetrics = null;
    const scene = new LabScene();
    const beginTrial = (trialId, skipConcept = false) => {
      void audio.unlockAndStart();
      if (trialId === 0) {
        scene.totalScore = 0;
        baselineMetrics = null;
        ui.showGameplayHUD(0);
        scene.startMode("tutorial", 0);
        return;
      }
      const conceptMap = {
        1: "selective_attention",
        2: "switch_cost",
        3: "inattentional_blindness"
      };
      if (!skipConcept) {
        pendingTrialAfterConcept = trialId;
        scene.setScreen("concept");
        ui.showConcept(conceptMap[trialId]);
      } else {
        ui.hideConcept();
        ui.showGameplayHUD(trialId);
        scene.startMode("playing", trialId);
      }
    };
    const ui = new LabUI({
      onStartLab: (skipTutorial) => {
        audio.playClick();
        void audio.unlockAndStart();
        scene.totalScore = 0;
        baselineMetrics = null;
        if (skipTutorial) {
          beginTrial(1, false);
        } else {
          beginTrial(0, true);
        }
      },
      onSkipTutorialInline: () => {
        audio.playClick();
        beginTrial(1, false);
      },
      onConceptConfirm: () => {
        audio.playClick();
        void audio.unlockAndStart();
        ui.hideConcept();
        ui.showGameplayHUD(pendingTrialAfterConcept);
        scene.startMode("playing", pendingTrialAfterConcept);
      },
      onCountPass: () => {
        void audio.unlockAndStart();
        scene.handleCountPass();
      },
      onSpotAnomaly: () => {
        void audio.unlockAndStart();
        scene.handleSpotAnomalyButton();
      },
      onDismissPing: () => {
        void audio.unlockAndStart();
        scene.dismissActivePing();
      },
      onToggleMute: () => {
        const muted = audio.toggleMute();
        ui.setMutedLabel(muted);
      },
      onOpenMenu: () => {
        audio.playClick();
        scene.setScreen("title");
        ui.showTitle(saved);
      },
      onAuditNext: () => {
        audio.playClick();
        ui.hideAudit();
        if (lastCompletedTrial === 1) {
          beginTrial(2, false);
        } else if (lastCompletedTrial === 2) {
          beginTrial(3, false);
        } else {
          scene.totalScore = 0;
          baselineMetrics = null;
          beginTrial(1, false);
        }
      },
      onAuditReplay: () => {
        audio.playClick();
        ui.hideAudit();
        beginTrial(lastCompletedTrial, true);
      }
    });
    ui.setMutedLabel(audio.isMuted());
    scene.setCallbacks({
      onHudUpdate: (data) => ui.updateHUD(data),
      onTutorialStepChange: (step) => ui.updateTutorialStep(step),
      onTutorialFinished: () => {
        saved.tutorialCompleted = true;
        void saveState(SAVE_KEY, saved);
        beginTrial(1, false);
      },
      onPingSpawn: (ping) => ui.showPing(ping),
      onPingTick: (elapsed) => ui.updatePingTimer(elapsed),
      onPingDismissed: () => ui.clearPing(),
      onTrialComplete: (metrics) => {
        lastCompletedTrial = metrics.trialId;
        if (metrics.trialId === 1) {
          baselineMetrics = metrics;
          scene.setBaselineRt(metrics.avgReactionMs);
          if (metrics.avgReactionMs > 0 && (saved.fastestBaselineMs === null || metrics.avgReactionMs < saved.fastestBaselineMs)) {
            saved.fastestBaselineMs = Math.round(metrics.avgReactionMs);
          }
        }
        if (metrics.trialId === 2 && metrics.switchCostPct > 0) {
          if (saved.lowestSwitchCostPct === null || metrics.switchCostPct < saved.lowestSwitchCostPct) {
            saved.lowestSwitchCostPct = metrics.switchCostPct;
          }
        }
        if (scene.totalScore > saved.bestScore) {
          saved.bestScore = scene.totalScore;
        }
        const isFinal = metrics.trialId === 3;
        if (isFinal) {
          saved.runsCompleted += 1;
        }
        void saveState(SAVE_KEY, saved);
        ui.showAudit(metrics, baselineMetrics, scene.totalScore, isFinal);
      },
      onPlaySfx: (sfx) => {
        if (sfx === "hit") audio.playHit();
        else if (sfx === "miss") audio.playMiss();
        else if (sfx === "ping") audio.playPing();
        else if (sfx === "dismiss") audio.playDismiss();
        else if (sfx === "anomaly") audio.playAnomaly();
        else if (sfx === "complete") audio.playComplete();
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0f141e",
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
            canvas.addEventListener("webglcontextlost", (ev) => {
              ev.preventDefault();
            });
          }
        }
      },
      scene: [scene]
    });
    window.game = {
      get state() {
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds * 1e3 / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSim(dt);
        }
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startTrial(trialId, skipConcept = true) {
        beginTrial(trialId, skipConcept);
      },
      triggerCountPass() {
        scene.handleCountPass();
      },
      triggerSpotAnomaly() {
        scene.handleSpotAnomalyButton();
      },
      dismissActivePing() {
        scene.dismissActivePing();
      }
    };
    ui.showTitle(saved);
    void game;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUpNNHlKYS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL0xhYlNjZW5lLnRzIiwgIi4uL3NyYy9jb250ZW50LnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9MYWJTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IENvbmNlcHRJZCwgU2F2ZWRTdGF0cywgVHJpYWxJZCwgVHJpYWxNZXRyaWNzIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBMYWJVSSB9IGZyb20gJy4vdWknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdibGluZHNwb3RfdHJpYWxzX3N0YXRzX3YxJztcblxuY29uc3QgREVGQVVMVF9TVEFUUzogU2F2ZWRTdGF0cyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBmYXN0ZXN0QmFzZWxpbmVNczogbnVsbCxcbiAgbG93ZXN0U3dpdGNoQ29zdFBjdDogbnVsbCxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICBydW5zQ29tcGxldGVkOiAwLFxufTtcblxuLyoqXG4gKiBQaGFzZXIgNCBUaWxlU3ByaXRlIGhhcmR3YXJlLXJlcGVhdCBVViBwYXRjaCB0byBwcmV2ZW50IFdlYkdMIDEgbWlwbWFwIGJvcmRlciBzZWFtcy5cbiAqL1xuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKG46IHN0cmluZykgPT4gdW5rbm93biB9IH0pPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpIGFzIHsgX3JlbmRlck9wdGlvbnM/OiB7IHdyYXBGcmFtZT86IGJvb2xlYW4gfSB9IHwgdW5kZWZpbmVkO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpIGFzIHtcbiAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICBydW4/OiAoY3R4OiB1bmtub3duLCBnbzogdW5rbm93biwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgZnJhbWU/OiB7XG4gICAgICBzb3VyY2U/OiB7IGdsVGV4dHVyZT86IHsgd3JhcFM/OiBudW1iZXI7IHdyYXBUPzogbnVtYmVyIH0gfTtcbiAgICAgIHUwPzogbnVtYmVyO1xuICAgICAgdjA/OiBudW1iZXI7XG4gICAgICB1MT86IG51bWJlcjtcbiAgICAgIHYxPzogbnVtYmVyO1xuICAgIH07XG4gICAgdXZNYXRyaXg/OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gIH0gfCB1bmRlZmluZWQ7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkIHx8ICF0ZXh0dXJlci5ydW4pIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGY/LnUwID09PSAwICYmXG4gICAgICBmPy52MCA9PT0gMSAmJlxuICAgICAgZj8udTEgPT09IDEgJiZcbiAgICAgIGY/LnYxID09PSAwO1xuICAgIGlmIChzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMpIHtcbiAgICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgfVxuICAgIGlmIChod1JlcGVhdCAmJiB0aGlzLnV2TWF0cml4KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIEBmb250LWZhY2UgZm9udHMgc28gY2FudmFzIHRleHQgcmVuZGVycyB3aXRoIENoYWtyYSBQZXRjaCAmIFNwYWNlIE1vbm9cbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBjbGVhbmx5IGlmIGRvY3VtZW50LmZvbnRzIGlzIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICBjb25zdCByYXdTYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVkU3RhdHM+PihTQVZFX0tFWSwgREVGQVVMVF9TVEFUUyk7XG4gIGNvbnN0IHNhdmVkOiBTYXZlZFN0YXRzID0ge1xuICAgIC4uLkRFRkFVTFRfU1RBVFMsXG4gICAgLi4uKHJhd1NhdmVkICYmIHR5cGVvZiByYXdTYXZlZCA9PT0gJ29iamVjdCcgPyByYXdTYXZlZCA6IHt9KSxcbiAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXdTYXZlZD8uYmVzdFNjb3JlKSA/IChyYXdTYXZlZC5iZXN0U2NvcmUgYXMgbnVtYmVyKSA6IDAsXG4gICAgcnVuc0NvbXBsZXRlZDogTnVtYmVyLmlzRmluaXRlKHJhd1NhdmVkPy5ydW5zQ29tcGxldGVkKSA/IChyYXdTYXZlZC5ydW5zQ29tcGxldGVkIGFzIG51bWJlcikgOiAwLFxuICB9O1xuXG4gIGxldCBwZW5kaW5nVHJpYWxBZnRlckNvbmNlcHQ6IFRyaWFsSWQgPSAxO1xuICBsZXQgbGFzdENvbXBsZXRlZFRyaWFsOiBUcmlhbElkID0gMTtcbiAgbGV0IGJhc2VsaW5lTWV0cmljczogVHJpYWxNZXRyaWNzIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgTGFiU2NlbmUoKTtcblxuICBjb25zdCBiZWdpblRyaWFsID0gKHRyaWFsSWQ6IFRyaWFsSWQsIHNraXBDb25jZXB0ID0gZmFsc2UpOiB2b2lkID0+IHtcbiAgICB2b2lkIGF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgaWYgKHRyaWFsSWQgPT09IDApIHtcbiAgICAgIHNjZW5lLnRvdGFsU2NvcmUgPSAwO1xuICAgICAgYmFzZWxpbmVNZXRyaWNzID0gbnVsbDtcbiAgICAgIHVpLnNob3dHYW1lcGxheUhVRCgwKTtcbiAgICAgIHNjZW5lLnN0YXJ0TW9kZSgndHV0b3JpYWwnLCAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBjb25jZXB0TWFwOiBSZWNvcmQ8MSB8IDIgfCAzLCBDb25jZXB0SWQ+ID0ge1xuICAgICAgMTogJ3NlbGVjdGl2ZV9hdHRlbnRpb24nLFxuICAgICAgMjogJ3N3aXRjaF9jb3N0JyxcbiAgICAgIDM6ICdpbmF0dGVudGlvbmFsX2JsaW5kbmVzcycsXG4gICAgfTtcblxuICAgIGlmICghc2tpcENvbmNlcHQpIHtcbiAgICAgIHBlbmRpbmdUcmlhbEFmdGVyQ29uY2VwdCA9IHRyaWFsSWQ7XG4gICAgICBzY2VuZS5zZXRTY3JlZW4oJ2NvbmNlcHQnKTtcbiAgICAgIHVpLnNob3dDb25jZXB0KGNvbmNlcHRNYXBbdHJpYWxJZF0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB1aS5oaWRlQ29uY2VwdCgpO1xuICAgICAgdWkuc2hvd0dhbWVwbGF5SFVEKHRyaWFsSWQpO1xuICAgICAgc2NlbmUuc3RhcnRNb2RlKCdwbGF5aW5nJywgdHJpYWxJZCk7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IHVpID0gbmV3IExhYlVJKHtcbiAgICBvblN0YXJ0TGFiOiAoc2tpcFR1dG9yaWFsKSA9PiB7XG4gICAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHNjZW5lLnRvdGFsU2NvcmUgPSAwO1xuICAgICAgYmFzZWxpbmVNZXRyaWNzID0gbnVsbDtcbiAgICAgIGlmIChza2lwVHV0b3JpYWwpIHtcbiAgICAgICAgYmVnaW5UcmlhbCgxLCBmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBiZWdpblRyaWFsKDAsIHRydWUpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25Ta2lwVHV0b3JpYWxJbmxpbmU6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgYmVnaW5UcmlhbCgxLCBmYWxzZSk7XG4gICAgfSxcbiAgICBvbkNvbmNlcHRDb25maXJtOiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHVpLmhpZGVDb25jZXB0KCk7XG4gICAgICB1aS5zaG93R2FtZXBsYXlIVUQocGVuZGluZ1RyaWFsQWZ0ZXJDb25jZXB0KTtcbiAgICAgIHNjZW5lLnN0YXJ0TW9kZSgncGxheWluZycsIHBlbmRpbmdUcmlhbEFmdGVyQ29uY2VwdCk7XG4gICAgfSxcbiAgICBvbkNvdW50UGFzczogKCkgPT4ge1xuICAgICAgdm9pZCBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc2NlbmUuaGFuZGxlQ291bnRQYXNzKCk7XG4gICAgfSxcbiAgICBvblNwb3RBbm9tYWx5OiAoKSA9PiB7XG4gICAgICB2b2lkIGF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBzY2VuZS5oYW5kbGVTcG90QW5vbWFseUJ1dHRvbigpO1xuICAgIH0sXG4gICAgb25EaXNtaXNzUGluZzogKCkgPT4ge1xuICAgICAgdm9pZCBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc2NlbmUuZGlzbWlzc0FjdGl2ZVBpbmcoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB1aS5zZXRNdXRlZExhYmVsKG11dGVkKTtcbiAgICB9LFxuICAgIG9uT3Blbk1lbnU6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgc2NlbmUuc2V0U2NyZWVuKCd0aXRsZScpO1xuICAgICAgdWkuc2hvd1RpdGxlKHNhdmVkKTtcbiAgICB9LFxuICAgIG9uQXVkaXROZXh0OiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHVpLmhpZGVBdWRpdCgpO1xuICAgICAgaWYgKGxhc3RDb21wbGV0ZWRUcmlhbCA9PT0gMSkge1xuICAgICAgICBiZWdpblRyaWFsKDIsIGZhbHNlKTtcbiAgICAgIH0gZWxzZSBpZiAobGFzdENvbXBsZXRlZFRyaWFsID09PSAyKSB7XG4gICAgICAgIGJlZ2luVHJpYWwoMywgZmFsc2UpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUGxheSBhZ2FpbiBmcm9tIFRyaWFsIDFcbiAgICAgICAgc2NlbmUudG90YWxTY29yZSA9IDA7XG4gICAgICAgIGJhc2VsaW5lTWV0cmljcyA9IG51bGw7XG4gICAgICAgIGJlZ2luVHJpYWwoMSwgZmFsc2UpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25BdWRpdFJlcGxheTogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB1aS5oaWRlQXVkaXQoKTtcbiAgICAgIGJlZ2luVHJpYWwobGFzdENvbXBsZXRlZFRyaWFsLCB0cnVlKTtcbiAgICB9LFxuICB9KTtcblxuICB1aS5zZXRNdXRlZExhYmVsKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgc2NlbmUuc2V0Q2FsbGJhY2tzKHtcbiAgICBvbkh1ZFVwZGF0ZTogKGRhdGEpID0+IHVpLnVwZGF0ZUhVRChkYXRhKSxcbiAgICBvblR1dG9yaWFsU3RlcENoYW5nZTogKHN0ZXApID0+IHVpLnVwZGF0ZVR1dG9yaWFsU3RlcChzdGVwKSxcbiAgICBvblR1dG9yaWFsRmluaXNoZWQ6ICgpID0+IHtcbiAgICAgIHNhdmVkLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzYXZlZCk7XG4gICAgICBiZWdpblRyaWFsKDEsIGZhbHNlKTtcbiAgICB9LFxuICAgIG9uUGluZ1NwYXduOiAocGluZykgPT4gdWkuc2hvd1BpbmcocGluZyksXG4gICAgb25QaW5nVGljazogKGVsYXBzZWQpID0+IHVpLnVwZGF0ZVBpbmdUaW1lcihlbGFwc2VkKSxcbiAgICBvblBpbmdEaXNtaXNzZWQ6ICgpID0+IHVpLmNsZWFyUGluZygpLFxuICAgIG9uVHJpYWxDb21wbGV0ZTogKG1ldHJpY3MpID0+IHtcbiAgICAgIGxhc3RDb21wbGV0ZWRUcmlhbCA9IG1ldHJpY3MudHJpYWxJZDtcbiAgICAgIGlmIChtZXRyaWNzLnRyaWFsSWQgPT09IDEpIHtcbiAgICAgICAgYmFzZWxpbmVNZXRyaWNzID0gbWV0cmljcztcbiAgICAgICAgc2NlbmUuc2V0QmFzZWxpbmVSdChtZXRyaWNzLmF2Z1JlYWN0aW9uTXMpO1xuICAgICAgICBpZiAoXG4gICAgICAgICAgbWV0cmljcy5hdmdSZWFjdGlvbk1zID4gMCAmJlxuICAgICAgICAgIChzYXZlZC5mYXN0ZXN0QmFzZWxpbmVNcyA9PT0gbnVsbCB8fCBtZXRyaWNzLmF2Z1JlYWN0aW9uTXMgPCBzYXZlZC5mYXN0ZXN0QmFzZWxpbmVNcylcbiAgICAgICAgKSB7XG4gICAgICAgICAgc2F2ZWQuZmFzdGVzdEJhc2VsaW5lTXMgPSBNYXRoLnJvdW5kKG1ldHJpY3MuYXZnUmVhY3Rpb25Ncyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChtZXRyaWNzLnRyaWFsSWQgPT09IDIgJiYgbWV0cmljcy5zd2l0Y2hDb3N0UGN0ID4gMCkge1xuICAgICAgICBpZiAoc2F2ZWQubG93ZXN0U3dpdGNoQ29zdFBjdCA9PT0gbnVsbCB8fCBtZXRyaWNzLnN3aXRjaENvc3RQY3QgPCBzYXZlZC5sb3dlc3RTd2l0Y2hDb3N0UGN0KSB7XG4gICAgICAgICAgc2F2ZWQubG93ZXN0U3dpdGNoQ29zdFBjdCA9IG1ldHJpY3Muc3dpdGNoQ29zdFBjdDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHNjZW5lLnRvdGFsU2NvcmUgPiBzYXZlZC5iZXN0U2NvcmUpIHtcbiAgICAgICAgc2F2ZWQuYmVzdFNjb3JlID0gc2NlbmUudG90YWxTY29yZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGlzRmluYWwgPSBtZXRyaWNzLnRyaWFsSWQgPT09IDM7XG4gICAgICBpZiAoaXNGaW5hbCkge1xuICAgICAgICBzYXZlZC5ydW5zQ29tcGxldGVkICs9IDE7XG4gICAgICB9XG4gICAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgc2F2ZWQpO1xuICAgICAgdWkuc2hvd0F1ZGl0KG1ldHJpY3MsIGJhc2VsaW5lTWV0cmljcywgc2NlbmUudG90YWxTY29yZSwgaXNGaW5hbCk7XG4gICAgfSxcbiAgICBvblBsYXlTZng6IChzZngpID0+IHtcbiAgICAgIGlmIChzZnggPT09ICdoaXQnKSBhdWRpby5wbGF5SGl0KCk7XG4gICAgICBlbHNlIGlmIChzZnggPT09ICdtaXNzJykgYXVkaW8ucGxheU1pc3MoKTtcbiAgICAgIGVsc2UgaWYgKHNmeCA9PT0gJ3BpbmcnKSBhdWRpby5wbGF5UGluZygpO1xuICAgICAgZWxzZSBpZiAoc2Z4ID09PSAnZGlzbWlzcycpIGF1ZGlvLnBsYXlEaXNtaXNzKCk7XG4gICAgICBlbHNlIGlmIChzZnggPT09ICdhbm9tYWx5JykgYXVkaW8ucGxheUFub21hbHkoKTtcbiAgICAgIGVsc2UgaWYgKHNmeCA9PT0gJ2NvbXBsZXRlJykgYXVkaW8ucGxheUNvbXBsZXRlKCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwZjE0MWUnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnOiBQaGFzZXIuR2FtZSkgPT4ge1xuICAgICAgICBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZyk7XG4gICAgICAgIGNvbnN0IGNhbnZhcyA9IGcuY2FudmFzO1xuICAgICAgICBpZiAoY2FudmFzKSB7XG4gICAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgZGVidWcvc3RhdGUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RzXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IChzZWNvbmRzICogMTAwMCkgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0VHJpYWwodHJpYWxJZDogVHJpYWxJZCwgc2tpcENvbmNlcHQgPSB0cnVlKSB7XG4gICAgICBiZWdpblRyaWFsKHRyaWFsSWQsIHNraXBDb25jZXB0KTtcbiAgICB9LFxuICAgIHRyaWdnZXJDb3VudFBhc3MoKSB7XG4gICAgICBzY2VuZS5oYW5kbGVDb3VudFBhc3MoKTtcbiAgICB9LFxuICAgIHRyaWdnZXJTcG90QW5vbWFseSgpIHtcbiAgICAgIHNjZW5lLmhhbmRsZVNwb3RBbm9tYWx5QnV0dG9uKCk7XG4gICAgfSxcbiAgICBkaXNtaXNzQWN0aXZlUGluZygpIHtcbiAgICAgIHNjZW5lLmRpc21pc3NBY3RpdmVQaW5nKCk7XG4gICAgfSxcbiAgfTtcblxuICB1aS5zaG93VGl0bGUoc2F2ZWQpO1xuICB2b2lkIGdhbWU7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYl9wdWxzZS5tcDMnLFxuICBoaXQ6ICdhc3NldHMvYXVkaW8vc2Z4X3Bhc3NfaGl0LndhdicsXG4gIG1pc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3Bhc3NfbWlzcy53YXYnLFxuICBwaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF9waW5nLndhdicsXG4gIGRpc21pc3M6ICdhc3NldHMvYXVkaW8vc2Z4X2Rpc21pc3Mud2F2JyxcbiAgYW5vbWFseTogJ2Fzc2V0cy9hdWRpby9zZnhfYW5vbWFseS53YXYnLFxuICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfdHJpYWxfY29tcGxldGUud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHJhY2tzTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdibGluZHNwb3RfdHJpYWxzX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMubG9hZGluZ1Byb21pc2UpIHtcbiAgICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWdyXG4gICAgICAgICAgLmxvYWQoVFJBQ0tTKVxuICAgICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICAgIHRoaXMudHJhY2tzTG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gbnVsbDtcbiAgICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGF3YWl0IHRoaXMubG9hZGluZ1Byb21pc2U7XG4gICAgICBpZiAodGhpcy50cmFja3NMb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXV0b3BsYXkvYXVkaW8gZGVjb2RlIGVkZ2UgY2FzZXMgaW4gaGVhZGxlc3MgYnJvd3NlcnNcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFuZXh0KSB7XG4gICAgICB2b2lkIHRoaXMudW5sb2NrQW5kU3RhcnQoKTtcbiAgICB9XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBwbGF5SGl0KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50cmFja3NMb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdoaXQnLCB7IHZvbHVtZTogMC43Miwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheU1pc3MoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRyYWNrc0xvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ21pc3MnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxuXG4gIHBsYXlQaW5nKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50cmFja3NMb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdwaW5nJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwbGF5RGlzbWlzcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzTG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnZGlzbWlzcycsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgcGxheUFub21hbHkoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRyYWNrc0xvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2Fub21hbHknLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgcGxheUNvbXBsZXRlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50cmFja3NMb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdjb21wbGV0ZScsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50cmFja3NMb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjUgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBQSU5HX1RFTVBMQVRFUywgVFJJQUxfTUVUQSB9IGZyb20gJy4vY29udGVudCc7XG5pbXBvcnQgdHlwZSB7IEFjdGl2ZVBpbmcsIEdhbWVTY3JlZW4sIFRyaWFsSWQsIFRyaWFsTWV0cmljcyB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUmVzZWFyY2hlck5vZGUge1xuICBpbmRleDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHB1bHNlQWxwaGE6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFjdGl2ZU9yYiB7XG4gIGlkOiBudW1iZXI7XG4gIGlzRm9jdXM6IGJvb2xlYW47XG4gIGZyb21JbmRleDogbnVtYmVyO1xuICB0b0luZGV4OiBudW1iZXI7XG4gIHByb2dyZXNzOiBudW1iZXI7XG4gIGR1cmF0aW9uTXM6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHN0YXRlOiAnZmx5aW5nJyB8ICdjYXRjaF93aW5kb3cnIHwgJ2RvbmUnO1xuICB3aW5kb3dFbGFwc2VkTXM6IG51bWJlcjtcbiAgd2luZG93RHVyYXRpb25NczogbnVtYmVyO1xuICBhcnJpdmVkQXRTaW1NczogbnVtYmVyO1xuICBjb250cm9sWDogbnVtYmVyO1xuICBjb250cm9sWTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdGZWVkYmFjayB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBhZ2VNczogbnVtYmVyO1xuICBtYXhBZ2VNczogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIExhYlNjZW5lQ2FsbGJhY2tzIHtcbiAgb25IdWRVcGRhdGU6IChkYXRhOiB7XG4gICAgcGFzc2VzQ29tcGxldGVkOiBudW1iZXI7XG4gICAgcGFzc2VzVGFyZ2V0OiBudW1iZXI7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBhdmdSZWFjdGlvbk1zOiBudW1iZXI7XG4gICAgc3dpdGNoQ29zdEFjdGl2ZTogYm9vbGVhbjtcbiAgICBzd2l0Y2hDb3N0TXM6IG51bWJlcjtcbiAgICB0cmlhbElkOiBUcmlhbElkO1xuICB9KSA9PiB2b2lkO1xuICBvblR1dG9yaWFsU3RlcENoYW5nZTogKHN0ZXA6IG51bWJlcikgPT4gdm9pZDtcbiAgb25UdXRvcmlhbEZpbmlzaGVkOiAoKSA9PiB2b2lkO1xuICBvblBpbmdTcGF3bjogKHBpbmc6IEFjdGl2ZVBpbmcpID0+IHZvaWQ7XG4gIG9uUGluZ1RpY2s6IChlbGFwc2VkTXM6IG51bWJlcikgPT4gdm9pZDtcbiAgb25QaW5nRGlzbWlzc2VkOiAoKSA9PiB2b2lkO1xuICBvblRyaWFsQ29tcGxldGU6IChtZXRyaWNzOiBUcmlhbE1ldHJpY3MpID0+IHZvaWQ7XG4gIG9uUGxheVNmeDogKHNmeDogJ2hpdCcgfCAnbWlzcycgfCAncGluZycgfCAnZGlzbWlzcycgfCAnYW5vbWFseScgfCAnY29tcGxldGUnKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNiITogTGFiU2NlbmVDYWxsYmFja3M7XG5cbiAgLy8gVmlzdWFsIGxheWVyc1xuICBwcml2YXRlIGZsb29yVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIHN0dWRpb0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb25lR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0b3B3YXRjaEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdG9wd2F0Y2hMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgcmVzZWFyY2hlcnM6IFJlc2VhcmNoZXJOb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBjb25zb2xlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBnb3JpbGxhU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG9yYnM6IEFjdGl2ZU9yYltdID0gW107XG4gIHByaXZhdGUgZmVlZGJhY2tzOiBGbG9hdGluZ0ZlZWRiYWNrW10gPSBbXTtcblxuICAvLyBMYXlvdXQgZ2VvbWV0cnlcbiAgcHJpdmF0ZSBjZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIGNlbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgYXJlbmFSYWRpdXMgPSAyMTA7XG4gIHByaXZhdGUgcG9pbnRlclggPSA2NDA7XG4gIHByaXZhdGUgcG9pbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgaGFzTW92ZWRQb2ludGVyID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlck1vdmVEaXN0YW5jZSA9IDA7XG5cbiAgLy8gU2ltdWxhdGlvbiBzdGF0ZVxuICBwdWJsaWMgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHVibGljIGN1cnJlbnRUcmlhbDogVHJpYWxJZCA9IDA7XG4gIHB1YmxpYyB0b3RhbFNjb3JlID0gMDtcbiAgcHVibGljIGxpdmVzID0gMztcbiAgcHVibGljIHR1dG9yaWFsU3RlcCA9IDA7XG5cbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1UaW1lTXMgPSAwO1xuICBwcml2YXRlIG5leHRPcmJJZCA9IDE7XG4gIHByaXZhdGUgbmV4dFBpbmdJZCA9IDE7XG5cbiAgLy8gU3Bhd25lcnMgJiB0cmlhbCBzdGF0ZVxuICBwcml2YXRlIGZvY3VzU3Bhd25UaW1lck1zID0gMDtcbiAgcHJpdmF0ZSBkaXN0cmFjdG9yU3Bhd25UaW1lck1zID0gMDtcbiAgcHJpdmF0ZSBwaW5nU3Bhd25UaW1lck1zID0gMDtcbiAgcHJpdmF0ZSBmb2N1c1Bhc3Nlc1NwYXduZWQgPSAwO1xuICBwcml2YXRlIGZvY3VzUGFzc2VzUmVzb2x2ZWQgPSAwO1xuICBwcml2YXRlIHRhcmdldFBhc3Nlc1JlcXVpcmVkID0gODtcblxuICBwcml2YXRlIGFjdGl2ZVBpbmc6IEFjdGl2ZVBpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzd2l0Y2hSZWNvdmVyeVVudGlsTXMgPSAwO1xuICBwcml2YXRlIGJhc2VsaW5lQXZnUnRNcyA9IDM2MDtcblxuICAvLyBUcmlhbCAzIGFub21hbGllc1xuICBwcml2YXRlIGdvcmlsbGFQaGFzZTogJ2hpZGRlbicgfCAnd2Fsa2luZycgfCAncGF1c2VkJyB8ICdsZWF2aW5nJyB8ICdkb25lJyA9ICdoaWRkZW4nO1xuICBwcml2YXRlIGdvcmlsbGFTcG90dGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZ29yaWxsYVByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBnb3JpbGxhWSA9IDIwMDtcbiAgcHJpdmF0ZSBjb25zb2xlU2hpZnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGNvbnNvbGVTcG90dGVkID0gZmFsc2U7XG5cbiAgLy8gQ3VycmVudCB0cmlhbCBtZXRyaWNzXG4gIHByaXZhdGUgbWV0cmljczogVHJpYWxNZXRyaWNzID0gdGhpcy5jcmVhdGVFbXB0eU1ldHJpY3MoMCk7XG5cbiAgLy8gSW5wdXQga2V5c1xuICBwcml2YXRlIGtleVNwYWNlPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlEaXNtaXNzPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlFbnRlcj86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5QW5vbWFseT86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gIH1cblxuICBzZXRDYWxsYmFja3MoY2FsbGJhY2tzOiBMYWJTY2VuZUNhbGxiYWNrcyk6IHZvaWQge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gIH1cblxuICBzZXRCYXNlbGluZVJ0KGF2Z1J0TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoYXZnUnRNcykgJiYgYXZnUnRNcyA+IDgwKSB7XG4gICAgICB0aGlzLmJhc2VsaW5lQXZnUnRNcyA9IGF2Z1J0TXM7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVFbXB0eU1ldHJpY3ModHJpYWxJZDogVHJpYWxJZCk6IFRyaWFsTWV0cmljcyB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRyaWFsSWQsXG4gICAgICB0YXJnZXRQYXNzZXNUb3RhbDogVFJJQUxfTUVUQVt0cmlhbElkXS50YXJnZXRQYXNzZXMsXG4gICAgICB0YXJnZXRIaXRzOiAwLFxuICAgICAgdGFyZ2V0TWlzc2VzOiAwLFxuICAgICAgZmFsc2VBbGFybXM6IDAsXG4gICAgICByZWFjdGlvblRpbWVzTXM6IFtdLFxuICAgICAgYXZnUmVhY3Rpb25NczogMCxcbiAgICAgIHBpbmdzU2hvd246IDAsXG4gICAgICBwaW5nc0Rpc21pc3NlZDogMCxcbiAgICAgIHRvdGFsUGluZ0Rpc3RyYWN0aW9uTXM6IDAsXG4gICAgICBzd2l0Y2hDb3N0TXM6IDAsXG4gICAgICBzd2l0Y2hDb3N0UGN0OiAwLFxuICAgICAgZ29yaWxsYUFwcGVhcmVkOiBmYWxzZSxcbiAgICAgIGdvcmlsbGFTcG90dGVkOiBmYWxzZSxcbiAgICAgIGNvbnNvbGVTaGlmdGVkOiBmYWxzZSxcbiAgICAgIGNvbnNvbGVTcG90dGVkOiBmYWxzZSxcbiAgICAgIHNjb3JlRWFybmVkOiAwLFxuICAgIH07XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfZmxvb3IucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZXNlYXJjaGVyX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvcmVzZWFyY2hlcl9ub2RlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb3JiX2ZvY3VzJywgJ2Fzc2V0cy9zcHJpdGVzL29yYl9mb2N1cy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ29yYl9kaXN0cmFjdG9yJywgJ2Fzc2V0cy9zcHJpdGVzL29yYl9kaXN0cmFjdG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ29yaWxsYV9jYW1lbycsICdhc3NldHMvc3ByaXRlcy9nb3JpbGxhX2NhbWVvLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX3Byb3BfY29uc29sZScsICdhc3NldHMvc3ByaXRlcy9sYWJfcHJvcF9jb25zb2xlLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IGFycmF5cyAmIHBlci1ydW4gc3RhdGUgb24gc2NlbmUgcmVzdGFydFxuICAgIHRoaXMucmVzZWFyY2hlcnMgPSBbXTtcbiAgICB0aGlzLmNvbnNvbGVzID0gW107XG4gICAgdGhpcy5vcmJzID0gW107XG4gICAgdGhpcy5mZWVkYmFja3MgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZVBpbmcgPSBudWxsO1xuICAgIHRoaXMuc2ltVGltZU1zID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuaGFzTW92ZWRQb2ludGVyID0gZmFsc2U7XG4gICAgdGhpcy5wb2ludGVyTW92ZURpc3RhbmNlID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5mb2N1c1Bhc3Nlc1NwYXduZWQgPSAwO1xuICAgIHRoaXMuZm9jdXNQYXNzZXNSZXNvbHZlZCA9IDA7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBTZWFtbGVzcyByZXBlYXRpbmcgbGFiIGZsb29yXG4gICAgdGhpcy5mbG9vclRpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHcsIGgsICdsYWJfZmxvb3InKS5zZXRPcmlnaW4oMCwgMCkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5mbG9vclRpbGUuc2V0VGludCgweGNiZDVlMSk7XG5cbiAgICAvLyAyLiBTdHVkaW8gcmluZyAmIG9zY2lsbG9zY29wZSBncmFwaGljc1xuICAgIHRoaXMuc3R1ZGlvR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIDMuIFBlcmltZXRlciBsYWIgb3NjaWxsb3Njb3BlIGNvbnNvbGVzICgyIHByb3BzKVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xhYl9wcm9wX2NvbnNvbGUnKS5zZXREZXB0aCg0KS5zZXRBbHBoYSgwLjg4KTtcbiAgICAgIGMuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgYy5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmIChpID09PSAxICYmIHRoaXMuY29uc29sZVNoaWZ0ZWQgJiYgIXRoaXMuY29uc29sZVNwb3R0ZWQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuc3BvdENvbnNvbGVBbm9tYWx5KCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy5jb25zb2xlcy5wdXNoKGMpO1xuICAgIH1cblxuICAgIC8vIDQuIEdvcmlsbGEgY2FtZW8gc3ByaXRlIChoaWRkZW4gdW50aWwgVHJpYWwgMylcbiAgICB0aGlzLmdvcmlsbGFTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKC0yMDAsIDIwMCwgJ2dvcmlsbGFfY2FtZW8nKVxuICAgICAgLnNldERlcHRoKDUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5nb3JpbGxhU3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzR29yaWxsYVZpc2libGUoKSAmJiAhdGhpcy5nb3JpbGxhU3BvdHRlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuc3BvdEdvcmlsbGFBbm9tYWx5KCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyA1LiBTaXggdG9wLWRvd24gcmVzZWFyY2hlciBub2RlcyBhcnJhbmdlZCBpbiBhIHJpbmdcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCA0MiwgMHgyMmQzZWUsIDApLnNldFN0cm9rZVN0eWxlKDMsIDB4MjJkM2VlLCAwKS5zZXREZXB0aCg2KTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdyZXNlYXJjaGVyX25vZGUnKS5zZXREZXB0aCg3KTtcbiAgICAgIHRoaXMucmVzZWFyY2hlcnMucHVzaCh7IGluZGV4OiBpLCB4OiAwLCB5OiAwLCBzcHJpdGUsIHJpbmcsIHB1bHNlQWxwaGE6IDAgfSk7XG4gICAgfVxuXG4gICAgLy8gNi4gR2xvd2luZyBGb2N1cyBDb25lICYgU3RvcHdhdGNoIG92ZXJsYXlzXG4gICAgdGhpcy5jb25lR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5zdG9wd2F0Y2hHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE0KTtcbiAgICB0aGlzLnN0b3B3YXRjaExhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgICAgIHN0cm9rZTogJyMwYjEwMTknLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBMYXlvdXQgZm9yIGN1cnJlbnQgdmlld3BvcnRcbiAgICB0aGlzLmxheW91dEFyZW5hKHcsIGgpO1xuICAgIHRoaXMucG9pbnRlclggPSB0aGlzLmNlbnRlclg7XG4gICAgdGhpcy5wb2ludGVyWSA9IHRoaXMuY2VudGVyWTtcblxuICAgIC8vIElucHV0IGhhbmRsZXJzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGNvbnN0IGR4ID0gcC54IC0gdGhpcy5wb2ludGVyWDtcbiAgICAgIGNvbnN0IGR5ID0gcC55IC0gdGhpcy5wb2ludGVyWTtcbiAgICAgIHRoaXMucG9pbnRlck1vdmVEaXN0YW5jZSArPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcC54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHAueTtcbiAgICAgIHRoaXMuaGFzTW92ZWRQb2ludGVyID0gdHJ1ZTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcC54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHAueTtcbiAgICAgIHRoaXMuaGFzTW92ZWRQb2ludGVyID0gdHJ1ZTtcblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgJiYgdGhpcy5zY3JlZW4gIT09ICd0dXRvcmlhbCcpIHJldHVybjtcblxuICAgICAgLy8gQ2hlY2sgZGlyZWN0IGNsaWNrL3RhcCBvbiBHb3JpbGxhIGNhbWVvIGZpcnN0IChnZW5lcm91cyA2NHB4IGhpdCByYWRpdXMpXG4gICAgICBpZiAodGhpcy5pc0dvcmlsbGFWaXNpYmxlKCkgJiYgIXRoaXMuZ29yaWxsYVNwb3R0ZWQpIHtcbiAgICAgICAgY29uc3QgZGlzdEcgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHAueCwgcC55LCB0aGlzLmdvcmlsbGFTcHJpdGUueCwgdGhpcy5nb3JpbGxhU3ByaXRlLnkpO1xuICAgICAgICBpZiAoZGlzdEcgPD0gNjQpIHtcbiAgICAgICAgICB0aGlzLnNwb3RHb3JpbGxhQW5vbWFseSgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBkaXJlY3QgY2xpY2svdGFwIG9uIHNoaWZ0ZWQgQ29uc29sZSAjMlxuICAgICAgaWYgKHRoaXMuY29uc29sZVNoaWZ0ZWQgJiYgIXRoaXMuY29uc29sZVNwb3R0ZWQgJiYgdGhpcy5jb25zb2xlc1sxXSkge1xuICAgICAgICBjb25zdCBkaXN0QyA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocC54LCBwLnksIHRoaXMuY29uc29sZXNbMV0ueCwgdGhpcy5jb25zb2xlc1sxXS55KTtcbiAgICAgICAgaWYgKGRpc3RDIDw9IDU2KSB7XG4gICAgICAgICAgdGhpcy5zcG90Q29uc29sZUFub21hbHkoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgY2xpY2svdGFwIG9uIGFuIGFycml2aW5nIEN5YW4gb3JiIG9yIGl0cyByZWNlaXZpbmcgbm9kZVxuICAgICAgY29uc3QgY2F0Y2hhYmxlID0gdGhpcy5vcmJzLmZpbmQoKG8pID0+IG8uaXNGb2N1cyAmJiBvLnN0YXRlID09PSAnY2F0Y2hfd2luZG93Jyk7XG4gICAgICBpZiAoY2F0Y2hhYmxlKSB7XG4gICAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLnJlc2VhcmNoZXJzW2NhdGNoYWJsZS50b0luZGV4XTtcbiAgICAgICAgY29uc3QgZGlzdE9yYiA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocC54LCBwLnksIGNhdGNoYWJsZS5zcHJpdGUueCwgY2F0Y2hhYmxlLnNwcml0ZS55KTtcbiAgICAgICAgY29uc3QgZGlzdE5vZGUgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHAueCwgcC55LCBub2RlLngsIG5vZGUueSk7XG4gICAgICAgIGlmIChkaXN0T3JiIDw9IDc2IHx8IGRpc3ROb2RlIDw9IDc2KSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVDb3VudFBhc3MoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmtleVNwYWNlID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKTtcbiAgICAgIHRoaXMua2V5RGlzbWlzcyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FKTtcbiAgICAgIHRoaXMua2V5RW50ZXIgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRU5URVIpO1xuICAgICAgdGhpcy5rZXlBbm9tYWx5ID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkYpO1xuICAgIH1cblxuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgfSk7XG5cbiAgICAvLyBTcGF3biBhbWJpZW50IGRlbW8gb3JicyBmb3IgdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5zcGF3bk9yYih0cnVlLCAwLCAzLCAxOTAwKTtcbiAgICB0aGlzLnNwYXduT3JiKGZhbHNlLCAyLCA1LCAyMjAwKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCB7XG4gICAgdGhpcy5sYXlvdXRBcmVuYShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0QXJlbmEodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmZsb29yVGlsZS5zZXRTaXplKHcsIGgpO1xuXG4gICAgLy8gUmVzZXJ2ZSBjbGVhbiB2ZXJ0aWNhbCBzYWZlIHpvbmVzIGZvciB0b3AgSFVEICgrIHR1dG9yaWFsIGJhbm5lcikgYW5kIGJvdHRvbSBhY3Rpb24gYmFyXG4gICAgY29uc3QgaXNUdXRvcmlhbCA9IHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnO1xuICAgIGNvbnN0IHRvcFNhZmUgPSBoIDwgNDgwID8gKGlzVHV0b3JpYWwgPyAxMTggOiA2MikgOiBpc1R1dG9yaWFsID8gMTU2IDogODI7XG4gICAgY29uc3QgYm90U2FmZSA9IGggPCA0ODAgPyA4NiA6IDEwNjtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNTAsIGggLSB0b3BTYWZlIC0gYm90U2FmZSk7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjIwLCB3IC0gMzYpO1xuXG4gICAgdGhpcy5jZW50ZXJYID0gdyAqIDAuNTtcbiAgICB0aGlzLmNlbnRlclkgPSB0b3BTYWZlICsgYXZhaWxIICogMC41O1xuICAgIHRoaXMuYXJlbmFSYWRpdXMgPSBNYXRoLm1heCg2NiwgTWF0aC5taW4oYXZhaWxXICogMC4zNCwgYXZhaWxIICogMC4zNiwgMjEwKSk7XG5cbiAgICBjb25zdCBub2RlU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFyZW5hUmFkaXVzIC8gNjgwLCAwLjE5LCAwLjM0KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucmVzZWFyY2hlcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKGkgLyB0aGlzLnJlc2VhcmNoZXJzLmxlbmd0aCkgKiBNYXRoLlBJICogMiAtIE1hdGguUEkgLyAyO1xuICAgICAgY29uc3QgcnggPSB0aGlzLmNlbnRlclggKyBNYXRoLmNvcyhhbmdsZSkgKiB0aGlzLmFyZW5hUmFkaXVzO1xuICAgICAgY29uc3QgcnkgPSB0aGlzLmNlbnRlclkgKyBNYXRoLnNpbihhbmdsZSkgKiB0aGlzLmFyZW5hUmFkaXVzO1xuICAgICAgY29uc3Qgbm9kZSA9IHRoaXMucmVzZWFyY2hlcnNbaV07XG4gICAgICBub2RlLnggPSByeDtcbiAgICAgIG5vZGUueSA9IHJ5O1xuICAgICAgbm9kZS5zcHJpdGUuc2V0UG9zaXRpb24ocngsIHJ5KS5zZXRTY2FsZShub2RlU2NhbGUpO1xuICAgICAgLy8gcmVzZWFyY2hlcl9ub2RlLnBuZyBmYWNlcyBVUCAoLVBJLzIpOyByb3RhdGUgdG8gZmFjZSBpbndhcmQgdG93YXJkIGNlbnRlclxuICAgICAgY29uc3QgdG9DZW50ZXIgPSBNYXRoLmF0YW4yKHRoaXMuY2VudGVyWSAtIHJ5LCB0aGlzLmNlbnRlclggLSByeCk7XG4gICAgICBub2RlLnNwcml0ZS5zZXRSb3RhdGlvbih0b0NlbnRlciArIE1hdGguUEkgLyAyKTtcbiAgICAgIG5vZGUucmluZy5zZXRQb3NpdGlvbihyeCwgcnkpLnNldFJhZGl1cyhub2RlU2NhbGUgKiAxMzUpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIDIgbGFiIGNvbnNvbGVzIGZsYW5raW5nIHRoZSBhcmVuYVxuICAgIGNvbnN0IGNvbnNvbGVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuYXJlbmFSYWRpdXMgLyA3MDAsIDAuMTgsIDAuMzIpO1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAqIDEuMTtcbiAgICBpZiAodGhpcy5jb25zb2xlcy5sZW5ndGggPT09IDIpIHtcbiAgICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICAgIHRoaXMuY29uc29sZXNbMF0uc2V0UG9zaXRpb24odyAqIDAuMTcsIHRvcFNhZmUgKyA0Mikuc2V0U2NhbGUoY29uc29sZVNjYWxlKS5zZXRSb3RhdGlvbigwLjE1KTtcbiAgICAgICAgdGhpcy5jb25zb2xlc1sxXS5zZXRQb3NpdGlvbih3ICogMC44MywgdG9wU2FmZSArIDQyKS5zZXRTY2FsZShjb25zb2xlU2NhbGUpLnNldFJvdGF0aW9uKC0wLjE1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IG9mZnNldFggPSBNYXRoLm1pbih3ICogMC40MiwgdGhpcy5hcmVuYVJhZGl1cyArIDEzNSk7XG4gICAgICAgIHRoaXMuY29uc29sZXNbMF0uc2V0UG9zaXRpb24odGhpcy5jZW50ZXJYIC0gb2Zmc2V0WCwgdGhpcy5jZW50ZXJZKS5zZXRTY2FsZShjb25zb2xlU2NhbGUpLnNldFJvdGF0aW9uKE1hdGguUEkgLyAyKTtcbiAgICAgICAgdGhpcy5jb25zb2xlc1sxXS5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclggKyBvZmZzZXRYLCB0aGlzLmNlbnRlclkpLnNldFNjYWxlKGNvbnNvbGVTY2FsZSkuc2V0Um90YXRpb24oLU1hdGguUEkgLyAyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN0b3B3YXRjaExhYmVsLnNldFBvc2l0aW9uKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE1vZGUoc2NyZWVuOiBHYW1lU2NyZWVuLCB0cmlhbElkOiBUcmlhbElkKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSBzY3JlZW47XG4gICAgdGhpcy5jdXJyZW50VHJpYWwgPSB0cmlhbElkO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5jbGVhck9yYnMoKTtcbiAgICB0aGlzLmFjdGl2ZVBpbmcgPSBudWxsO1xuICAgIHRoaXMuY2I/Lm9uUGluZ0Rpc21pc3NlZCgpO1xuICAgIHRoaXMubGF5b3V0QXJlbmEodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gUmVzZXQgY29uc29sZXMgdGludFxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNvbnNvbGVzKSB7XG4gICAgICBjLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgIH1cblxuICAgIC8vIFJlc2V0IEdvcmlsbGFcbiAgICB0aGlzLmdvcmlsbGFQaGFzZSA9ICdoaWRkZW4nO1xuICAgIHRoaXMuZ29yaWxsYVNwb3R0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmdvcmlsbGFQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5nb3JpbGxhU3ByaXRlLnNldFZpc2libGUoZmFsc2UpLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgIHRoaXMuY29uc29sZVNoaWZ0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNvbnNvbGVTcG90dGVkID0gZmFsc2U7XG5cbiAgICB0aGlzLm1ldHJpY3MgPSB0aGlzLmNyZWF0ZUVtcHR5TWV0cmljcyh0cmlhbElkKTtcbiAgICB0aGlzLnRhcmdldFBhc3Nlc1JlcXVpcmVkID0gVFJJQUxfTUVUQVt0cmlhbElkXS50YXJnZXRQYXNzZXM7XG4gICAgdGhpcy5mb2N1c1Bhc3Nlc1NwYXduZWQgPSAwO1xuICAgIHRoaXMuZm9jdXNQYXNzZXNSZXNvbHZlZCA9IDA7XG4gICAgdGhpcy5zd2l0Y2hSZWNvdmVyeVVudGlsTXMgPSAwO1xuXG4gICAgaWYgKHNjcmVlbiA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgdGhpcy5wb2ludGVyTW92ZURpc3RhbmNlID0gMDtcbiAgICAgIHRoaXMuZm9jdXNTcGF3blRpbWVyTXMgPSA5MDA7XG4gICAgICB0aGlzLmRpc3RyYWN0b3JTcGF3blRpbWVyTXMgPSAzNjAwO1xuICAgICAgdGhpcy5jYj8ub25UdXRvcmlhbFN0ZXBDaGFuZ2UoMCk7XG4gICAgfSBlbHNlIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5mb2N1c1NwYXduVGltZXJNcyA9IDcwMDtcbiAgICAgIHRoaXMuZGlzdHJhY3RvclNwYXduVGltZXJNcyA9IDEyMDA7XG4gICAgICB0aGlzLnBpbmdTcGF3blRpbWVyTXMgPSB0cmlhbElkID09PSAyID8gMzIwMCA6IHRyaWFsSWQgPT09IDMgPyAzODAwIDogOTk5OTk5O1xuICAgIH1cblxuICAgIHRoaXMuZW1pdEh1ZFVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IHNjcmVlbjtcbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnIHx8IHNjcmVlbiA9PT0gJ2F1ZGl0JyB8fCBzY3JlZW4gPT09ICdjb25jZXB0Jykge1xuICAgICAgdGhpcy5hY3RpdmVQaW5nID0gbnVsbDtcbiAgICAgIHRoaXMuY2I/Lm9uUGluZ0Rpc21pc3NlZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJPcmJzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgbyBvZiB0aGlzLm9yYnMpIHtcbiAgICAgIG8uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5vcmJzID0gW107XG4gIH1cblxuICBwdWJsaWMgaXNHb3JpbGxhVmlzaWJsZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgdGhpcy5nb3JpbGxhUGhhc2UgPT09ICd3YWxraW5nJyB8fFxuICAgICAgdGhpcy5nb3JpbGxhUGhhc2UgPT09ICdwYXVzZWQnIHx8XG4gICAgICB0aGlzLmdvcmlsbGFQaGFzZSA9PT0gJ2xlYXZpbmcnXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCkge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgdHJpYWw6IHRoaXMuY3VycmVudFRyaWFsLFxuICAgICAgc2NvcmU6IHRoaXMudG90YWxTY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgcGFzc2VzSGl0OiB0aGlzLm1ldHJpY3MudGFyZ2V0SGl0cyxcbiAgICAgIHBhc3Nlc1RvdGFsOiB0aGlzLnRhcmdldFBhc3Nlc1JlcXVpcmVkLFxuICAgICAgYWN0aXZlUGluZzogdGhpcy5hY3RpdmVQaW5nICE9PSBudWxsLFxuICAgICAgZ29yaWxsYVZpc2libGU6IHRoaXMuaXNHb3JpbGxhVmlzaWJsZSgpLFxuICAgICAgZ29yaWxsYVNwb3R0ZWQ6IHRoaXMuZ29yaWxsYVNwb3R0ZWQsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgYXZnUmVhY3Rpb25NczogTWF0aC5yb3VuZCh0aGlzLm1ldHJpY3MuYXZnUmVhY3Rpb25NcyksXG4gICAgICBzd2l0Y2hDb3N0TXM6IE1hdGgucm91bmQodGhpcy5tZXRyaWNzLnN3aXRjaENvc3RNcyksXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJYKSwgeTogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJZKSB9LFxuICAgIH07XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFBvbGwga2V5Ym9hcmQgYWN0aW9ucyB3aGVuIHBsYXlpbmcvdHV0b3JpYWxcbiAgICBpZiAoIXRoaXMucGF1c2VkICYmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnKSkge1xuICAgICAgaWYgKHRoaXMua2V5U3BhY2UgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5U3BhY2UpKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQ291bnRQYXNzKCk7XG4gICAgICB9XG4gICAgICBpZiAoXG4gICAgICAgICh0aGlzLmtleURpc21pc3MgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5RGlzbWlzcykpIHx8XG4gICAgICAgICh0aGlzLmtleUVudGVyICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUVudGVyKSlcbiAgICAgICkge1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVQaW5nKSB7XG4gICAgICAgICAgdGhpcy5kaXNtaXNzQWN0aXZlUGluZygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5rZXlBbm9tYWx5ICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUFub21hbHkpKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlU3BvdEFub21hbHlCdXR0b24oKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBkdE1zID0gTWF0aC5taW4oZGVsdGEsIDUwKTtcbiAgICB0aGlzLnN0ZXBTaW0oZHRNcyk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbShkdE1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuZHJhd1N0dWRpb092ZXJsYXkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnNpbVRpbWVNcyArPSBkdE1zO1xuXG4gICAgLy8gR2VudGxlIGF1dG8tc3dlZXAgb2Ygc3BvdGxpZ2h0IG9uIHRpdGxlL2F1ZGl0IHNjcmVlbnNcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgfHwgdGhpcy5zY3JlZW4gPT09ICdhdWRpdCcgfHwgdGhpcy5zY3JlZW4gPT09ICdjb25jZXB0Jykge1xuICAgICAgY29uc3QgdCA9IHRoaXMuc2ltVGltZU1zICogMC4wMDA4O1xuICAgICAgdGhpcy5wb2ludGVyWCA9IHRoaXMuY2VudGVyWCArIE1hdGguY29zKHQpICogKHRoaXMuYXJlbmFSYWRpdXMgKiAwLjcyKTtcbiAgICAgIHRoaXMucG9pbnRlclkgPSB0aGlzLmNlbnRlclkgKyBNYXRoLnNpbih0ICogMS4zKSAqICh0aGlzLmFyZW5hUmFkaXVzICogMC41NSk7XG4gICAgICB0aGlzLnVwZGF0ZUFtYmllbnREZW1vKGR0TXMpO1xuICAgICAgdGhpcy51cGRhdGVPcmJzKGR0TXMsIHRydWUpO1xuICAgICAgdGhpcy51cGRhdGVGZWVkYmFja3MoZHRNcyk7XG4gICAgICB0aGlzLmRyYXdTdHVkaW9PdmVybGF5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSW50ZXJhY3RpdmUgVHV0b3JpYWwgcHJvZ3Jlc3Npb25cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiAodGhpcy5wb2ludGVyTW92ZURpc3RhbmNlID4gMTEwIHx8IHRoaXMuc2ltVGltZU1zID4gNTUwMCkpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgICB0aGlzLmNiPy5vblR1dG9yaWFsU3RlcENoYW5nZSgxKTtcbiAgICAgICAgdGhpcy5zcGF3bkZvY3VzUGFzcygpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSAxKSB7XG4gICAgICAgIHRoaXMuZm9jdXNTcGF3blRpbWVyTXMgLT0gZHRNcztcbiAgICAgICAgY29uc3QgaGFzRm9jdXNPcmIgPSB0aGlzLm9yYnMuc29tZSgobykgPT4gby5pc0ZvY3VzKTtcbiAgICAgICAgaWYgKCFoYXNGb2N1c09yYiAmJiB0aGlzLmZvY3VzU3Bhd25UaW1lck1zIDw9IDAgJiYgdGhpcy5tZXRyaWNzLnRhcmdldEhpdHMgPCAzKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkZvY3VzUGFzcygpO1xuICAgICAgICAgIHRoaXMuZm9jdXNTcGF3blRpbWVyTXMgPSAxMzUwO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgICAgIHRoaXMuZGlzdHJhY3RvclNwYXduVGltZXJNcyAtPSBkdE1zO1xuICAgICAgICAgIGlmICh0aGlzLmRpc3RyYWN0b3JTcGF3blRpbWVyTXMgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5zcGF3bkRpc3RyYWN0b3JQYXNzKCk7XG4gICAgICAgICAgICB0aGlzLmRpc3RyYWN0b3JTcGF3blRpbWVyTXMgPSAyMTAwO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1haW4gVHJpYWwgMSwgMiwgMyBsb29wXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudXBkYXRlVHJpYWxTcGF3bmVycyhkdE1zKTtcbiAgICAgIHRoaXMudXBkYXRlUGluZ1N5c3RlbShkdE1zKTtcbiAgICAgIGlmICh0aGlzLmN1cnJlbnRUcmlhbCA9PT0gMykge1xuICAgICAgICB0aGlzLnVwZGF0ZVRyaWFsM0Fub21hbGllcyhkdE1zKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZU9yYnMoZHRNcywgZmFsc2UpO1xuICAgIHRoaXMudXBkYXRlRmVlZGJhY2tzKGR0TXMpO1xuICAgIHRoaXMuZHJhd1N0dWRpb092ZXJsYXkoKTtcbiAgICB0aGlzLmVtaXRIdWRVcGRhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQW1iaWVudERlbW8oZHRNczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5mb2N1c1NwYXduVGltZXJNcyAtPSBkdE1zO1xuICAgIGlmICh0aGlzLmZvY3VzU3Bhd25UaW1lck1zIDw9IDAgJiYgdGhpcy5vcmJzLmxlbmd0aCA8IDMpIHtcbiAgICAgIGNvbnN0IGZyb20gPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiA2KTtcbiAgICAgIGNvbnN0IHRvID0gKGZyb20gKyAyICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMykpICUgNjtcbiAgICAgIHRoaXMuc3Bhd25PcmIoTWF0aC5yYW5kb20oKSA8IDAuNTUsIGZyb20sIHRvLCAxODUwKTtcbiAgICAgIHRoaXMuZm9jdXNTcGF3blRpbWVyTXMgPSAxMTAwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHJpYWxTcGF3bmVycyhkdE1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTcGF3biBGb2N1cyBwYXNzZXMgdW50aWwgd2UgcmVhY2ggdGFyZ2V0UGFzc2VzUmVxdWlyZWRcbiAgICBpZiAodGhpcy5mb2N1c1Bhc3Nlc1NwYXduZWQgPCB0aGlzLnRhcmdldFBhc3Nlc1JlcXVpcmVkKSB7XG4gICAgICB0aGlzLmZvY3VzU3Bhd25UaW1lck1zIC09IGR0TXM7XG4gICAgICBjb25zdCBhY3RpdmVGb2N1c0NvdW50ID0gdGhpcy5vcmJzLmZpbHRlcigobykgPT4gby5pc0ZvY3VzKS5sZW5ndGg7XG4gICAgICBpZiAodGhpcy5mb2N1c1NwYXduVGltZXJNcyA8PSAwICYmIGFjdGl2ZUZvY3VzQ291bnQgPT09IDApIHtcbiAgICAgICAgdGhpcy5zcGF3bkZvY3VzUGFzcygpO1xuICAgICAgICBjb25zdCBiYXNlSW50ZXJ2YWwgPSB0aGlzLmN1cnJlbnRUcmlhbCA9PT0gMSA/IDEwNTAgOiB0aGlzLmN1cnJlbnRUcmlhbCA9PT0gMiA/IDk4MCA6IDk0MDtcbiAgICAgICAgdGhpcy5mb2N1c1NwYXduVGltZXJNcyA9IGJhc2VJbnRlcnZhbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biBBbWJlciBkaXN0cmFjdG9ycyBjb250aW51b3VzbHlcbiAgICB0aGlzLmRpc3RyYWN0b3JTcGF3blRpbWVyTXMgLT0gZHRNcztcbiAgICBjb25zdCBkaXN0cmFjdG9yQ291bnQgPSB0aGlzLm9yYnMuZmlsdGVyKChvKSA9PiAhby5pc0ZvY3VzKS5sZW5ndGg7XG4gICAgaWYgKHRoaXMuZGlzdHJhY3RvclNwYXduVGltZXJNcyA8PSAwICYmIGRpc3RyYWN0b3JDb3VudCA8IDIpIHtcbiAgICAgIHRoaXMuc3Bhd25EaXN0cmFjdG9yUGFzcygpO1xuICAgICAgdGhpcy5kaXN0cmFjdG9yU3Bhd25UaW1lck1zID0gdGhpcy5jdXJyZW50VHJpYWwgPT09IDEgPyAxODUwIDogMTQ1MDtcbiAgICB9XG5cbiAgICAvLyBDaGVjayB0cmlhbCBjb21wbGV0aW9uXG4gICAgaWYgKFxuICAgICAgdGhpcy5mb2N1c1Bhc3Nlc1Jlc29sdmVkID49IHRoaXMudGFyZ2V0UGFzc2VzUmVxdWlyZWQgJiZcbiAgICAgIHRoaXMub3Jicy5maWx0ZXIoKG8pID0+IG8uaXNGb2N1cykubGVuZ3RoID09PSAwXG4gICAgKSB7XG4gICAgICB0aGlzLmZpbmlzaEN1cnJlbnRUcmlhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGluZ1N5c3RlbShkdE1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jdXJyZW50VHJpYWwgPCAyKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5hY3RpdmVQaW5nKSB7XG4gICAgICBjb25zdCBlbGFwc2VkID0gdGhpcy5zaW1UaW1lTXMgLSB0aGlzLmFjdGl2ZVBpbmcuc3Bhd25UaW1lTXM7XG4gICAgICB0aGlzLmNiPy5vblBpbmdUaWNrKGVsYXBzZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmZvY3VzUGFzc2VzUmVzb2x2ZWQgPCB0aGlzLnRhcmdldFBhc3Nlc1JlcXVpcmVkIC0gMSkge1xuICAgICAgdGhpcy5waW5nU3Bhd25UaW1lck1zIC09IGR0TXM7XG4gICAgICBpZiAodGhpcy5waW5nU3Bhd25UaW1lck1zIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blBpbmdBbGVydCgpO1xuICAgICAgICB0aGlzLnBpbmdTcGF3blRpbWVyTXMgPSB0aGlzLmN1cnJlbnRUcmlhbCA9PT0gMiA/IDQ2MDAgOiA1NDAwO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25QaW5nQWxlcnQoKTogdm9pZCB7XG4gICAgY29uc3QgdHBsID0gUElOR19URU1QTEFURVNbdGhpcy5tZXRyaWNzLnBpbmdzU2hvd24gJSBQSU5HX1RFTVBMQVRFUy5sZW5ndGhdO1xuICAgIGNvbnN0IHBvc2l0aW9ucyA9IFtcbiAgICAgIHsgeDogNTQsIHk6IDI0IH0sXG4gICAgICB7IHg6IDE0LCB5OiA0MiB9LFxuICAgICAgeyB4OiA1MCwgeTogNDggfSxcbiAgICAgIHsgeDogMTgsIHk6IDIyIH0sXG4gICAgXTtcbiAgICBjb25zdCBwb3MgPSBwb3NpdGlvbnNbdGhpcy5tZXRyaWNzLnBpbmdzU2hvd24gJSBwb3NpdGlvbnMubGVuZ3RoXTtcblxuICAgIHRoaXMuYWN0aXZlUGluZyA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRQaW5nSWQrKyxcbiAgICAgIGFwcDogdHBsLmFwcCxcbiAgICAgIHRpdGxlOiB0cGwudGl0bGUsXG4gICAgICBib2R5OiB0cGwuYm9keSxcbiAgICAgIHNwYXduVGltZU1zOiB0aGlzLnNpbVRpbWVNcyxcbiAgICAgIHhQZXJjZW50OiBwb3MueCxcbiAgICAgIHlQZXJjZW50OiBwb3MueSxcbiAgICB9O1xuICAgIHRoaXMubWV0cmljcy5waW5nc1Nob3duKys7XG4gICAgdGhpcy5jYj8ub25QaW5nU3Bhd24odGhpcy5hY3RpdmVQaW5nKTtcbiAgICB0aGlzLmNiPy5vblBsYXlTZngoJ3BpbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzQWN0aXZlUGluZygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlUGluZykgcmV0dXJuO1xuICAgIGNvbnN0IGRpc3RyYWN0ZWRNcyA9IE1hdGgubWF4KDEyMCwgdGhpcy5zaW1UaW1lTXMgLSB0aGlzLmFjdGl2ZVBpbmcuc3Bhd25UaW1lTXMpO1xuICAgIHRoaXMubWV0cmljcy5waW5nc0Rpc21pc3NlZCsrO1xuICAgIHRoaXMubWV0cmljcy50b3RhbFBpbmdEaXN0cmFjdGlvbk1zICs9IGRpc3RyYWN0ZWRNcztcbiAgICB0aGlzLnN3aXRjaFJlY292ZXJ5VW50aWxNcyA9IHRoaXMuc2ltVGltZU1zICsgMjYwMDtcbiAgICB0aGlzLmFjdGl2ZVBpbmcgPSBudWxsO1xuICAgIHRoaXMuY2I/Lm9uUGluZ0Rpc21pc3NlZCgpO1xuICAgIHRoaXMuY2I/Lm9uUGxheVNmeCgnZGlzbWlzcycpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkgLSAzNCwgYFBJTkcgQ0xFQVJFRCAoKyR7TWF0aC5yb3VuZChkaXN0cmFjdGVkTXMpfW1zKWAsICcjZjU5ZTBiJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRyaWFsM0Fub21hbGllcyhkdE1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBMYXVuY2ggR29yaWxsYSBjYW1lbyBvbmNlIH4zNSUgdGhyb3VnaCBUcmlhbCAzXG4gICAgaWYgKHRoaXMuZ29yaWxsYVBoYXNlID09PSAnaGlkZGVuJyAmJiB0aGlzLmZvY3VzUGFzc2VzU3Bhd25lZCA+PSA0KSB7XG4gICAgICB0aGlzLmdvcmlsbGFQaGFzZSA9ICd3YWxraW5nJztcbiAgICAgIHRoaXMuZ29yaWxsYVByb2dyZXNzID0gMDtcbiAgICAgIHRoaXMubWV0cmljcy5nb3JpbGxhQXBwZWFyZWQgPSB0cnVlO1xuICAgICAgdGhpcy5nb3JpbGxhWSA9IHRoaXMuY2VudGVyWSAtIHRoaXMuYXJlbmFSYWRpdXMgKiAwLjQyO1xuICAgICAgY29uc3QgZ1NjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5hcmVuYVJhZGl1cyAvIDU2MCwgMC4yNCwgMC4zOCk7XG4gICAgICB0aGlzLmdvcmlsbGFTcHJpdGVcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSlcbiAgICAgICAgLnNldFNjYWxlKGdTY2FsZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKC02MCwgdGhpcy5nb3JpbGxhWSlcbiAgICAgICAgLnNldEFscGhhKDAuOTIpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmdvcmlsbGFQaGFzZSA9PT0gJ3dhbGtpbmcnKSB7XG4gICAgICB0aGlzLmdvcmlsbGFQcm9ncmVzcyArPSBkdE1zIC8gMzYwMDtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IC02MDtcbiAgICAgIGNvbnN0IG1pZFggPSB0aGlzLmNlbnRlclggKyB0aGlzLmFyZW5hUmFkaXVzICogMC4zMjtcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRYLCBtaWRYLCBNYXRoLm1pbigxLCB0aGlzLmdvcmlsbGFQcm9ncmVzcykpO1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lTXMgKiAwLjAxMikgKiA1O1xuICAgICAgdGhpcy5nb3JpbGxhU3ByaXRlLnNldFBvc2l0aW9uKHgsIHRoaXMuZ29yaWxsYVkgKyBib2IpO1xuICAgICAgdGhpcy5nb3JpbGxhU3ByaXRlLnNldFJvdGF0aW9uKE1hdGguc2luKHRoaXMuc2ltVGltZU1zICogMC4wMSkgKiAwLjA4KTtcbiAgICAgIGlmICh0aGlzLmdvcmlsbGFQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuZ29yaWxsYVBoYXNlID0gJ3BhdXNlZCc7XG4gICAgICAgIHRoaXMuZ29yaWxsYVByb2dyZXNzID0gMDtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuZ29yaWxsYVBoYXNlID09PSAncGF1c2VkJykge1xuICAgICAgdGhpcy5nb3JpbGxhUHJvZ3Jlc3MgKz0gZHRNcyAvIDEzMDA7XG4gICAgICB0aGlzLmdvcmlsbGFTcHJpdGUuc2V0Um90YXRpb24oTWF0aC5zaW4odGhpcy5zaW1UaW1lTXMgKiAwLjAxOCkgKiAwLjE2KTtcbiAgICAgIGlmICh0aGlzLmdvcmlsbGFQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuZ29yaWxsYVBoYXNlID0gJ2xlYXZpbmcnO1xuICAgICAgICB0aGlzLmdvcmlsbGFQcm9ncmVzcyA9IDA7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLmdvcmlsbGFQaGFzZSA9PT0gJ2xlYXZpbmcnKSB7XG4gICAgICB0aGlzLmdvcmlsbGFQcm9ncmVzcyArPSBkdE1zIC8gMjgwMDtcbiAgICAgIGNvbnN0IG1pZFggPSB0aGlzLmNlbnRlclggKyB0aGlzLmFyZW5hUmFkaXVzICogMC4zMjtcbiAgICAgIGNvbnN0IGVuZFggPSB0aGlzLnNjYWxlLndpZHRoICsgODA7XG4gICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKG1pZFgsIGVuZFgsIE1hdGgubWluKDEsIHRoaXMuZ29yaWxsYVByb2dyZXNzKSk7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWVNcyAqIDAuMDEyKSAqIDU7XG4gICAgICB0aGlzLmdvcmlsbGFTcHJpdGUuc2V0UG9zaXRpb24oeCwgdGhpcy5nb3JpbGxhWSArIGJvYik7XG4gICAgICBpZiAodGhpcy5nb3JpbGxhUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLmdvcmlsbGFQaGFzZSA9ICdkb25lJztcbiAgICAgICAgdGhpcy5nb3JpbGxhU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNlY29uZGFyeSBzdWJ0bGUgYW5vbWFseTogcmlnaHQgbGFiIGNvbnNvbGUgc2hpZnRzIHRpbnQgdG8gdml2aWQgY29yYWwtbWFnZW50YSBhdCBwYXNzIDZcbiAgICBpZiAoIXRoaXMuY29uc29sZVNoaWZ0ZWQgJiYgdGhpcy5mb2N1c1Bhc3Nlc1NwYXduZWQgPj0gNiAmJiB0aGlzLmNvbnNvbGVzWzFdKSB7XG4gICAgICB0aGlzLmNvbnNvbGVTaGlmdGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWV0cmljcy5jb25zb2xlU2hpZnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmNvbnNvbGVzWzFdLnNldFRpbnQoMHhmNDNmNWUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVTcG90QW5vbWFseUJ1dHRvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmN1cnJlbnRUcmlhbCAhPT0gMykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmlzR29yaWxsYVZpc2libGUoKSAmJiAhdGhpcy5nb3JpbGxhU3BvdHRlZCkge1xuICAgICAgdGhpcy5zcG90R29yaWxsYUFub21hbHkoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY29uc29sZVNoaWZ0ZWQgJiYgIXRoaXMuY29uc29sZVNwb3R0ZWQpIHtcbiAgICAgIHRoaXMuc3BvdENvbnNvbGVBbm9tYWx5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkgKyA0MCwgJ05PIEFOT01BTFkgUklHSFQgTk9XJywgJyM5NGEzYjgnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwb3RHb3JpbGxhQW5vbWFseSgpOiB2b2lkIHtcbiAgICB0aGlzLmdvcmlsbGFTcG90dGVkID0gdHJ1ZTtcbiAgICB0aGlzLm1ldHJpY3MuZ29yaWxsYVNwb3R0ZWQgPSB0cnVlO1xuICAgIHRoaXMudG90YWxTY29yZSArPSAzMDA7XG4gICAgdGhpcy5tZXRyaWNzLnNjb3JlRWFybmVkICs9IDMwMDtcbiAgICB0aGlzLmdvcmlsbGFTcHJpdGUuc2V0VGludCgweDM0ZDM5OSk7XG4gICAgdGhpcy5jYj8ub25QbGF5U2Z4KCdhbm9tYWx5Jyk7XG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0aGlzLmdvcmlsbGFTcHJpdGUueCwgdGhpcy5nb3JpbGxhU3ByaXRlLnkgLSA0MCwgJ0dPUklMTEEgU1BPVFRFRCEgKzMwMCcsICcjMzRkMzk5Jyk7XG4gIH1cblxuICBwcml2YXRlIHNwb3RDb25zb2xlQW5vbWFseSgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbnNvbGVTcG90dGVkID0gdHJ1ZTtcbiAgICB0aGlzLm1ldHJpY3MuY29uc29sZVNwb3R0ZWQgPSB0cnVlO1xuICAgIHRoaXMudG90YWxTY29yZSArPSAxNTA7XG4gICAgdGhpcy5tZXRyaWNzLnNjb3JlRWFybmVkICs9IDE1MDtcbiAgICB0aGlzLmNvbnNvbGVzWzFdLnNldFRpbnQoMHgzNGQzOTkpO1xuICAgIHRoaXMuY2I/Lm9uUGxheVNmeCgnYW5vbWFseScpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5jb25zb2xlc1sxXS54LCB0aGlzLmNvbnNvbGVzWzFdLnkgLSAzNiwgJ0NPTlNPTEUgU0hJRlQgU1BPVFRFRCEgKzE1MCcsICcjMzRkMzk5Jyk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRm9jdXNQYXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IGZyb20gPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiB0aGlzLnJlc2VhcmNoZXJzLmxlbmd0aCk7XG4gICAgY29uc3Qgb2Zmc2V0ID0gMiArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDMpO1xuICAgIGNvbnN0IHRvID0gKGZyb20gKyBvZmZzZXQpICUgdGhpcy5yZXNlYXJjaGVycy5sZW5ndGg7XG4gICAgY29uc3QgZHVyID0gdGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcgPyAxNDUwIDogdGhpcy5jdXJyZW50VHJpYWwgPT09IDEgPyAxMjgwIDogMTE4MDtcbiAgICB0aGlzLnNwYXduT3JiKHRydWUsIGZyb20sIHRvLCBkdXIpO1xuICAgIHRoaXMuZm9jdXNQYXNzZXNTcGF3bmVkKys7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGlzdHJhY3RvclBhc3MoKTogdm9pZCB7XG4gICAgY29uc3QgZnJvbSA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHRoaXMucmVzZWFyY2hlcnMubGVuZ3RoKTtcbiAgICBjb25zdCBvZmZzZXQgPSAxICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogNCk7XG4gICAgY29uc3QgdG8gPSAoZnJvbSArIG9mZnNldCkgJSB0aGlzLnJlc2VhcmNoZXJzLmxlbmd0aDtcbiAgICB0aGlzLnNwYXduT3JiKGZhbHNlLCBmcm9tLCB0bywgMTM1MCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduT3JiKGlzRm9jdXM6IGJvb2xlYW4sIGZyb21JbmRleDogbnVtYmVyLCB0b0luZGV4OiBudW1iZXIsIGR1cmF0aW9uTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGZyb20gPSB0aGlzLnJlc2VhcmNoZXJzW2Zyb21JbmRleF07XG4gICAgY29uc3QgdG8gPSB0aGlzLnJlc2VhcmNoZXJzW3RvSW5kZXhdO1xuICAgIGNvbnN0IG9yYlNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5hcmVuYVJhZGl1cyAvIDExMDAsIDAuMTQsIDAuMjIpO1xuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShmcm9tLngsIGZyb20ueSwgaXNGb2N1cyA/ICdvcmJfZm9jdXMnIDogJ29yYl9kaXN0cmFjdG9yJylcbiAgICAgIC5zZXRTY2FsZShvcmJTY2FsZSlcbiAgICAgIC5zZXREZXB0aChpc0ZvY3VzID8gMTAgOiA4KTtcblxuICAgIC8vIFN1YnRsZSBjdXJ2ZSB0aHJvdWdoIG9mZnNldCBjZW50ZXJcbiAgICBjb25zdCBtaWRYID0gKGZyb20ueCArIHRvLngpICogMC41ICsgKHRoaXMuY2VudGVyWCAtIChmcm9tLnggKyB0by54KSAqIDAuNSkgKiAwLjM1O1xuICAgIGNvbnN0IG1pZFkgPSAoZnJvbS55ICsgdG8ueSkgKiAwLjUgKyAodGhpcy5jZW50ZXJZIC0gKGZyb20ueSArIHRvLnkpICogMC41KSAqIDAuMzU7XG5cbiAgICB0aGlzLm9yYnMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0T3JiSWQrKyxcbiAgICAgIGlzRm9jdXMsXG4gICAgICBmcm9tSW5kZXgsXG4gICAgICB0b0luZGV4LFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBkdXJhdGlvbk1zLFxuICAgICAgc3ByaXRlLFxuICAgICAgc3RhdGU6ICdmbHlpbmcnLFxuICAgICAgd2luZG93RWxhcHNlZE1zOiAwLFxuICAgICAgd2luZG93RHVyYXRpb25NczogdGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcgPyAxNDAwIDogMTA1MCxcbiAgICAgIGFycml2ZWRBdFNpbU1zOiAwLFxuICAgICAgY29udHJvbFg6IG1pZFgsXG4gICAgICBjb250cm9sWTogbWlkWSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlT3JicyhkdE1zOiBudW1iZXIsIGlzRGVtbzogYm9vbGVhbik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLm9yYnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IG9yYiA9IHRoaXMub3Jic1tpXTtcbiAgICAgIGNvbnN0IGZyb20gPSB0aGlzLnJlc2VhcmNoZXJzW29yYi5mcm9tSW5kZXhdO1xuICAgICAgY29uc3QgdG8gPSB0aGlzLnJlc2VhcmNoZXJzW29yYi50b0luZGV4XTtcblxuICAgICAgaWYgKG9yYi5zdGF0ZSA9PT0gJ2ZseWluZycpIHtcbiAgICAgICAgb3JiLnByb2dyZXNzICs9IGR0TXMgLyBvcmIuZHVyYXRpb25NcztcbiAgICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIG9yYi5wcm9ncmVzcyk7XG4gICAgICAgIGNvbnN0IGludiA9IDEgLSB0O1xuICAgICAgICBjb25zdCB4ID0gaW52ICogaW52ICogZnJvbS54ICsgMiAqIGludiAqIHQgKiBvcmIuY29udHJvbFggKyB0ICogdCAqIHRvLng7XG4gICAgICAgIGNvbnN0IHkgPSBpbnYgKiBpbnYgKiBmcm9tLnkgKyAyICogaW52ICogdCAqIG9yYi5jb250cm9sWSArIHQgKiB0ICogdG8ueTtcbiAgICAgICAgb3JiLnNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KTtcbiAgICAgICAgb3JiLnNwcml0ZS5yb3RhdGlvbiArPSBkdE1zICogKG9yYi5pc0ZvY3VzID8gMC4wMDMgOiAtMC4wMDIyKTtcblxuICAgICAgICBpZiAob3JiLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICBpZiAoaXNEZW1vIHx8ICFvcmIuaXNGb2N1cykge1xuICAgICAgICAgICAgb3JiLnN0YXRlID0gJ2RvbmUnO1xuICAgICAgICAgICAgb3JiLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgICB0aGlzLm9yYnMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBvcmIuc3RhdGUgPSAnY2F0Y2hfd2luZG93JztcbiAgICAgICAgICAgIG9yYi5hcnJpdmVkQXRTaW1NcyA9IHRoaXMuc2ltVGltZU1zO1xuICAgICAgICAgICAgb3JiLndpbmRvd0VsYXBzZWRNcyA9IDA7XG4gICAgICAgICAgICB0by5wdWxzZUFscGhhID0gMTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAob3JiLnN0YXRlID09PSAnY2F0Y2hfd2luZG93Jykge1xuICAgICAgICBvcmIud2luZG93RWxhcHNlZE1zICs9IGR0TXM7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKG9yYi53aW5kb3dFbGFwc2VkTXMgKiAwLjAyNSkgKiAwLjE2O1xuICAgICAgICBjb25zdCBiYXNlU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFyZW5hUmFkaXVzIC8gMTEwMCwgMC4xNCwgMC4yMik7XG4gICAgICAgIG9yYi5zcHJpdGUuc2V0UG9zaXRpb24odG8ueCwgdG8ueSkuc2V0U2NhbGUoYmFzZVNjYWxlICogcHVsc2UpO1xuICAgICAgICB0by5wdWxzZUFscGhhID0gTWF0aC5tYXgoMC4yLCAxIC0gb3JiLndpbmRvd0VsYXBzZWRNcyAvIG9yYi53aW5kb3dEdXJhdGlvbk1zKTtcblxuICAgICAgICBpZiAob3JiLndpbmRvd0VsYXBzZWRNcyA+PSBvcmIud2luZG93RHVyYXRpb25Ncykge1xuICAgICAgICAgIC8vIE1pc3NlZCB0aGUgcGFzcyFcbiAgICAgICAgICBvcmIuc3RhdGUgPSAnZG9uZSc7XG4gICAgICAgICAgb3JiLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgdGhpcy5vcmJzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICB0by5wdWxzZUFscGhhID0gMDtcblxuICAgICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgICB0aGlzLm1ldHJpY3MudGFyZ2V0TWlzc2VzKys7XG4gICAgICAgICAgICB0aGlzLmZvY3VzUGFzc2VzUmVzb2x2ZWQrKztcbiAgICAgICAgICAgIHRoaXMuY2I/Lm9uUGxheVNmeCgnbWlzcycpO1xuICAgICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0by54LCB0by55IC0gMzQsICdNSVNTRUQgUEFTUycsICcjZmI3MTg1Jyk7XG4gICAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0by54LCB0by55IC0gMzQsICdUUlkgQUdBSU4hJywgJyNmNTllMGInKTtcbiAgICAgICAgICAgIHRoaXMuZm9jdXNTcGF3blRpbWVyTXMgPSA2MDA7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRGVjYXkgcmVzZWFyY2hlciBwdWxzZSByaW5nc1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnJlc2VhcmNoZXJzKSB7XG4gICAgICBpZiAobm9kZS5wdWxzZUFscGhhID4gMCkge1xuICAgICAgICBub2RlLnJpbmcuc2V0U3Ryb2tlU3R5bGUoMy41LCAweDIyZDNlZSwgbm9kZS5wdWxzZUFscGhhKTtcbiAgICAgICAgbm9kZS5yaW5nLnNldEZpbGxTdHlsZSgweDIyZDNlZSwgbm9kZS5wdWxzZUFscGhhICogMC4xNik7XG4gICAgICAgIG5vZGUucHVsc2VBbHBoYSA9IE1hdGgubWF4KDAsIG5vZGUucHVsc2VBbHBoYSAtIGR0TXMgKiAwLjAwMTgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgbm9kZS5yaW5nLnNldFN0cm9rZVN0eWxlKDIsIDB4MjJkM2VlLCAwLjE0KTtcbiAgICAgICAgbm9kZS5yaW5nLnNldEZpbGxTdHlsZSgweDIyZDNlZSwgMCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZUNvdW50UGFzcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgJiYgdGhpcy5zY3JlZW4gIT09ICd0dXRvcmlhbCcpKSByZXR1cm47XG5cbiAgICAvLyBMb29rIGZvciBhIEZvY3VzIG9yYiBpbiBpdHMgY2F0Y2ggd2luZG93IChvciB2ZXJ5IG5lYXJseSBhcnJpdmluZyA+PSAwLjg0IHByb2dyZXNzKVxuICAgIGNvbnN0IGlkeCA9IHRoaXMub3Jicy5maW5kSW5kZXgoXG4gICAgICAobykgPT4gby5pc0ZvY3VzICYmIChvLnN0YXRlID09PSAnY2F0Y2hfd2luZG93JyB8fCAoby5zdGF0ZSA9PT0gJ2ZseWluZycgJiYgby5wcm9ncmVzcyA+PSAwLjg0KSlcbiAgICApO1xuXG4gICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICBjb25zdCBvcmIgPSB0aGlzLm9yYnNbaWR4XTtcbiAgICAgIGNvbnN0IHRvID0gdGhpcy5yZXNlYXJjaGVyc1tvcmIudG9JbmRleF07XG4gICAgICBjb25zdCByYXdSdCA9XG4gICAgICAgIG9yYi5zdGF0ZSA9PT0gJ2NhdGNoX3dpbmRvdydcbiAgICAgICAgICA/IE1hdGgubWF4KDE0MCwgdGhpcy5zaW1UaW1lTXMgLSBvcmIuYXJyaXZlZEF0U2ltTXMpXG4gICAgICAgICAgOiAxODA7XG5cbiAgICAgIC8vIEluIFRyaWFsIDIvMywgaWYgYSBwaW5nIGlzIGFjdGl2ZSBvciBqdXN0IGRpc21pc3NlZCwgcmVjb3JkIHJlYWxpc3RpYyBzd2l0Y2gtY29zdCBvdmVyaGVhZFxuICAgICAgY29uc3QgdW5kZXJTd2l0Y2hMb2FkID0gdGhpcy5hY3RpdmVQaW5nICE9PSBudWxsIHx8IHRoaXMuc2ltVGltZU1zIDwgdGhpcy5zd2l0Y2hSZWNvdmVyeVVudGlsTXM7XG4gICAgICBjb25zdCByZWNvcmRlZFJ0ID0gdW5kZXJTd2l0Y2hMb2FkID8gcmF3UnQgKyAodGhpcy5hY3RpdmVQaW5nID8gMTQwIDogNjUpIDogcmF3UnQ7XG5cbiAgICAgIG9yYi5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgdGhpcy5vcmJzLnNwbGljZShpZHgsIDEpO1xuICAgICAgdG8ucHVsc2VBbHBoYSA9IDA7XG5cbiAgICAgIHRoaXMubWV0cmljcy50YXJnZXRIaXRzKys7XG4gICAgICB0aGlzLm1ldHJpY3MucmVhY3Rpb25UaW1lc01zLnB1c2gocmVjb3JkZWRSdCk7XG4gICAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcblxuICAgICAgY29uc3QgYm9udXMgPSBNYXRoLm1heCg0MCwgTWF0aC5yb3VuZCgxNDAgLSByZWNvcmRlZFJ0ICogMC4xKSk7XG4gICAgICB0aGlzLnRvdGFsU2NvcmUgKz0gYm9udXM7XG4gICAgICB0aGlzLm1ldHJpY3Muc2NvcmVFYXJuZWQgKz0gYm9udXM7XG4gICAgICB0aGlzLmZvY3VzUGFzc2VzUmVzb2x2ZWQrKztcblxuICAgICAgdGhpcy5jYj8ub25QbGF5U2Z4KCdoaXQnKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodG8ueCwgdG8ueSAtIDM0LCBgKyR7Ym9udXN9ICgke01hdGgucm91bmQocmVjb3JkZWRSdCl9bXMpYCwgJyMyMmQzZWUnKTtcblxuICAgICAgLy8gQWR2YW5jZSB0dXRvcmlhbCBzdGVwc1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnKSB7XG4gICAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSAmJiB0aGlzLm1ldHJpY3MudGFyZ2V0SGl0cyA+PSAxKSB7XG4gICAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgICAgIHRoaXMuY2I/Lm9uVHV0b3JpYWxTdGVwQ2hhbmdlKDIpO1xuICAgICAgICAgIHRoaXMuc3Bhd25EaXN0cmFjdG9yUGFzcygpO1xuICAgICAgICAgIHRoaXMuZm9jdXNTcGF3blRpbWVyTXMgPSAxMTAwO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMubWV0cmljcy50YXJnZXRIaXRzID49IDMpIHtcbiAgICAgICAgICB0aGlzLmNiPy5vblBsYXlTZngoJ2NvbXBsZXRlJyk7XG4gICAgICAgICAgdGhpcy5jYj8ub25UdXRvcmlhbEZpbmlzaGVkKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRmFsc2UgYWxhcm0hXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLm1ldHJpY3MuZmFsc2VBbGFybXMrKztcbiAgICAgICAgdGhpcy50b3RhbFNjb3JlID0gTWF0aC5tYXgoMCwgdGhpcy50b3RhbFNjb3JlIC0gMjUpO1xuICAgICAgICB0aGlzLmNiPy5vblBsYXlTZngoJ21pc3MnKTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0aGlzLnBvaW50ZXJYLCB0aGlzLnBvaW50ZXJZIC0gMjYsICdGQUxTRSBBTEFSTSAoLTI1KScsICcjZjU5ZTBiJyk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnKSB7XG4gICAgICAgIHRoaXMuY2I/Lm9uUGxheVNmeCgnbWlzcycpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclkgLSAyNiwgJ1dBSVQgRk9SIENZQU4gUEFTUyEnLCAnI2Y1OWUwYicpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTWV0cmljcygpOiB2b2lkIHtcbiAgICBjb25zdCBydHMgPSB0aGlzLm1ldHJpY3MucmVhY3Rpb25UaW1lc01zO1xuICAgIGlmIChydHMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5tZXRyaWNzLmF2Z1JlYWN0aW9uTXMgPSBydHMucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCkgLyBydHMubGVuZ3RoO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmN1cnJlbnRUcmlhbCA+PSAyKSB7XG4gICAgICBjb25zdCBhdmdQaW5nT3ZlcmhlYWQgPVxuICAgICAgICB0aGlzLm1ldHJpY3MucGluZ3NEaXNtaXNzZWQgPiAwXG4gICAgICAgICAgPyBNYXRoLm1pbigyNjAsICh0aGlzLm1ldHJpY3MudG90YWxQaW5nRGlzdHJhY3Rpb25NcyAvIE1hdGgubWF4KDEsIHRoaXMubWV0cmljcy50YXJnZXRQYXNzZXNUb3RhbCkpICogMC40NSlcbiAgICAgICAgICA6IDA7XG4gICAgICBjb25zdCBydERpZmYgPSBNYXRoLm1heCgwLCB0aGlzLm1ldHJpY3MuYXZnUmVhY3Rpb25NcyAtIHRoaXMuYmFzZWxpbmVBdmdSdE1zKTtcbiAgICAgIHRoaXMubWV0cmljcy5zd2l0Y2hDb3N0TXMgPSBNYXRoLm1heChydERpZmYsIGF2Z1BpbmdPdmVyaGVhZCk7XG4gICAgICB0aGlzLm1ldHJpY3Muc3dpdGNoQ29zdFBjdCA9IE1hdGgubWluKFxuICAgICAgICA0OCxcbiAgICAgICAgTWF0aC5yb3VuZCgodGhpcy5tZXRyaWNzLnN3aXRjaENvc3RNcyAvIE1hdGgubWF4KDIyMCwgdGhpcy5iYXNlbGluZUF2Z1J0TXMpKSAqIDEwMClcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hDdXJyZW50VHJpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG4gICAgdGhpcy5hY3RpdmVQaW5nID0gbnVsbDtcbiAgICB0aGlzLmNiPy5vblBpbmdEaXNtaXNzZWQoKTtcbiAgICB0aGlzLmNiPy5vblBsYXlTZngoJ2NvbXBsZXRlJyk7XG4gICAgdGhpcy5zY3JlZW4gPSAnYXVkaXQnO1xuICAgIHRoaXMuY2I/Lm9uVHJpYWxDb21wbGV0ZSh7IC4uLnRoaXMubWV0cmljcywgcmVhY3Rpb25UaW1lc01zOiBbLi4udGhpcy5tZXRyaWNzLnJlYWN0aW9uVGltZXNNc10gfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzBiMTAxOScsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy5mZWVkYmFja3MucHVzaCh7IHRleHQsIGFnZU1zOiAwLCBtYXhBZ2VNczogOTUwIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVGZWVkYmFja3MoZHRNczogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmVlZGJhY2tzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy5mZWVkYmFja3NbaV07XG4gICAgICBmLmFnZU1zICs9IGR0TXM7XG4gICAgICBmLnRleHQueSAtPSBkdE1zICogMC4wMzg7XG4gICAgICBmLnRleHQuc2V0QWxwaGEoTWF0aC5tYXgoMCwgMSAtIGYuYWdlTXMgLyBmLm1heEFnZU1zKSk7XG4gICAgICBpZiAoZi5hZ2VNcyA+PSBmLm1heEFnZU1zKSB7XG4gICAgICAgIGYudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdHVkaW9PdmVybGF5KCk6IHZvaWQge1xuICAgIC8vIDEuIFN0dWRpbyBmbG9vciBvc2NpbGxvc2NvcGUgcmluZ3MgJiB0cmFqZWN0b3J5IGd1aWRlc1xuICAgIHRoaXMuc3R1ZGlvR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5zdHVkaW9HZngubGluZVN0eWxlKDEuNSwgMHgyMmQzZWUsIDAuMTYpO1xuICAgIHRoaXMuc3R1ZGlvR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgdGhpcy5hcmVuYVJhZGl1cyk7XG4gICAgdGhpcy5zdHVkaW9HZngubGluZVN0eWxlKDEsIDB4MzhiZGY4LCAwLjA5KTtcbiAgICB0aGlzLnN0dWRpb0dmeC5zdHJva2VDaXJjbGUodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHRoaXMuYXJlbmFSYWRpdXMgKiAwLjYyKTtcblxuICAgIC8vIFN1YnRsZSBhbmltYXRlZCBjZW50ZXIgb3NjaWxsb3Njb3BlIHdhdmVcbiAgICB0aGlzLnN0dWRpb0dmeC5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC4yOCk7XG4gICAgdGhpcy5zdHVkaW9HZnguYmVnaW5QYXRoKCk7XG4gICAgY29uc3Qgd2F2ZVcgPSB0aGlzLmFyZW5hUmFkaXVzICogMC41NTtcbiAgICBmb3IgKGxldCBzID0gLTE2OyBzIDw9IDE2OyBzKyspIHtcbiAgICAgIGNvbnN0IHB4ID0gdGhpcy5jZW50ZXJYICsgKHMgLyAxNikgKiB3YXZlVztcbiAgICAgIGNvbnN0IGFtcCA9IHRoaXMuYWN0aXZlUGluZyA/IDE0IDogNjtcbiAgICAgIGNvbnN0IHB5ID0gdGhpcy5jZW50ZXJZICsgTWF0aC5zaW4ocyAqIDAuNDUgKyB0aGlzLnNpbVRpbWVNcyAqIDAuMDA4KSAqIGFtcCAqIE1hdGguY29zKChzIC8gMTYpICogKE1hdGguUEkgLyAyKSk7XG4gICAgICBpZiAocyA9PT0gLTE2KSB0aGlzLnN0dWRpb0dmeC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgdGhpcy5zdHVkaW9HZngubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIHRoaXMuc3R1ZGlvR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIDIuIEdsb3dpbmcgRm9jdXMgQ29uZSBmcm9tIGJvdHRvbSBzdHVkaW8gY2FtZXJhIHRvd2FyZCBwb2ludGVyXG4gICAgdGhpcy5jb25lR2Z4LmNsZWFyKCk7XG4gICAgY29uc3Qgb3JpZ2luWCA9IHRoaXMuY2VudGVyWDtcbiAgICBjb25zdCBvcmlnaW5ZID0gdGhpcy5zY2FsZS5oZWlnaHQgKyAzMDtcbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIodGhpcy5wb2ludGVyWSAtIG9yaWdpblksIHRoaXMucG9pbnRlclggLSBvcmlnaW5YKTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5taW4odGhpcy5zY2FsZS5oZWlnaHQgKiAxLjE1LCBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKG9yaWdpblgsIG9yaWdpblksIHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclkpICsgOTUpO1xuICAgIGNvbnN0IGhhbGZTcHJlYWQgPSAwLjIxO1xuXG4gICAgY29uc3QgY29uZUNvbG9yID0gdGhpcy5hY3RpdmVQaW5nID8gMHhmNTllMGIgOiAweDIyZDNlZTtcbiAgICB0aGlzLmNvbmVHZnguZmlsbFN0eWxlKGNvbmVDb2xvciwgMC4wOCk7XG4gICAgdGhpcy5jb25lR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuY29uZUdmeC5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSk7XG4gICAgdGhpcy5jb25lR2Z4LmxpbmVUbyhvcmlnaW5YICsgTWF0aC5jb3MoYW5nbGUgLSBoYWxmU3ByZWFkKSAqIGRpc3QsIG9yaWdpblkgKyBNYXRoLnNpbihhbmdsZSAtIGhhbGZTcHJlYWQpICogZGlzdCk7XG4gICAgdGhpcy5jb25lR2Z4LmxpbmVUbyhvcmlnaW5YICsgTWF0aC5jb3MoYW5nbGUgKyBoYWxmU3ByZWFkKSAqIGRpc3QsIG9yaWdpblkgKyBNYXRoLnNpbihhbmdsZSArIGhhbGZTcHJlYWQpICogZGlzdCk7XG4gICAgdGhpcy5jb25lR2Z4LmNsb3NlUGF0aCgpO1xuICAgIHRoaXMuY29uZUdmeC5maWxsUGF0aCgpO1xuXG4gICAgLy8gU29mdCBzcG90bGlnaHQgY2lyY2xlIGFyb3VuZCBwb2ludGVyXG4gICAgdGhpcy5jb25lR2Z4LmZpbGxTdHlsZShjb25lQ29sb3IsIDAuMTEpO1xuICAgIHRoaXMuY29uZUdmeC5maWxsQ2lyY2xlKHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclksIDY0KTtcbiAgICB0aGlzLmNvbmVHZngubGluZVN0eWxlKDEuNSwgY29uZUNvbG9yLCAwLjU1KTtcbiAgICB0aGlzLmNvbmVHZnguc3Ryb2tlQ2lyY2xlKHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclksIDM0KTtcblxuICAgIC8vIDMuIExpdmUgU3dpdGNoLUNvc3QgU3RvcHdhdGNoIHJpbmcgaW4gYXJlbmEgY2VudGVyIGR1cmluZyBUcmlhbCAyLzMgcGluZ3NcbiAgICB0aGlzLnN0b3B3YXRjaEdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuY3VycmVudFRyaWFsID49IDIgJiYgKHRoaXMuYWN0aXZlUGluZyB8fCB0aGlzLnNpbVRpbWVNcyA8IHRoaXMuc3dpdGNoUmVjb3ZlcnlVbnRpbE1zKSkge1xuICAgICAgY29uc3QgZWxhcHNlZCA9IHRoaXMuYWN0aXZlUGluZ1xuICAgICAgICA/IHRoaXMuc2ltVGltZU1zIC0gdGhpcy5hY3RpdmVQaW5nLnNwYXduVGltZU1zXG4gICAgICAgIDogdGhpcy5zd2l0Y2hSZWNvdmVyeVVudGlsTXMgLSB0aGlzLnNpbVRpbWVNcztcbiAgICAgIGNvbnN0IHN3ZWVwID0gKChlbGFwc2VkICUgMjAwMCkgLyAyMDAwKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgciA9IE1hdGgubWluKDU0LCB0aGlzLmFyZW5hUmFkaXVzICogMC4zNCk7XG5cbiAgICAgIHRoaXMuc3RvcHdhdGNoR2Z4LmZpbGxTdHlsZSgweDBiMTAxOSwgMC43Mik7XG4gICAgICB0aGlzLnN0b3B3YXRjaEdmeC5maWxsQ2lyY2xlKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByKTtcbiAgICAgIHRoaXMuc3RvcHdhdGNoR2Z4LmxpbmVTdHlsZSg0LCB0aGlzLmFjdGl2ZVBpbmcgPyAweGZiNzE4NSA6IDB4ZjU5ZTBiLCAwLjkpO1xuICAgICAgdGhpcy5zdG9wd2F0Y2hHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLnN0b3B3YXRjaEdmeC5hcmModGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHIsIC1NYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyICsgc3dlZXAsIGZhbHNlKTtcbiAgICAgIHRoaXMuc3RvcHdhdGNoR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgdGhpcy5zdG9wd2F0Y2hMYWJlbFxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAuc2V0VGV4dCh0aGlzLmFjdGl2ZVBpbmcgPyBgKyR7TWF0aC5yb3VuZChlbGFwc2VkKX1tc2AgOiAnUkVDT1ZFUklORycpXG4gICAgICAgIC5zZXRDb2xvcih0aGlzLmFjdGl2ZVBpbmcgPyAnI2ZiNzE4NScgOiAnI2ZiYmYyNCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0b3B3YXRjaExhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZFVwZGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNiPy5vbkh1ZFVwZGF0ZSh7XG4gICAgICBwYXNzZXNDb21wbGV0ZWQ6IHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnID8gdGhpcy5tZXRyaWNzLnRhcmdldEhpdHMgOiB0aGlzLmZvY3VzUGFzc2VzUmVzb2x2ZWQsXG4gICAgICBwYXNzZXNUYXJnZXQ6IHRoaXMudGFyZ2V0UGFzc2VzUmVxdWlyZWQsXG4gICAgICBzY29yZTogdGhpcy50b3RhbFNjb3JlLFxuICAgICAgYXZnUmVhY3Rpb25NczogdGhpcy5tZXRyaWNzLmF2Z1JlYWN0aW9uTXMsXG4gICAgICBzd2l0Y2hDb3N0QWN0aXZlOiB0aGlzLmFjdGl2ZVBpbmcgIT09IG51bGwsXG4gICAgICBzd2l0Y2hDb3N0TXM6IHRoaXMuYWN0aXZlUGluZ1xuICAgICAgICA/IHRoaXMubWV0cmljcy5zd2l0Y2hDb3N0TXMgKyAodGhpcy5zaW1UaW1lTXMgLSB0aGlzLmFjdGl2ZVBpbmcuc3Bhd25UaW1lTXMpXG4gICAgICAgIDogdGhpcy5tZXRyaWNzLnN3aXRjaENvc3RNcyxcbiAgICAgIHRyaWFsSWQ6IHRoaXMuY3VycmVudFRyaWFsLFxuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0Q29udGVudCwgQ29uY2VwdElkLCBQaW5nVGVtcGxhdGUsIFRyaWFsSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFRSSUFMX01FVEE6IFJlY29yZDxcbiAgVHJpYWxJZCxcbiAgeyBiYWRnZTogc3RyaW5nOyBuYW1lOiBzdHJpbmc7IHRhcmdldFBhc3NlczogbnVtYmVyOyBkdXJhdGlvbkhpbnQ6IHN0cmluZyB9XG4+ID0ge1xuICAwOiB7XG4gICAgYmFkZ2U6ICdUUkFJTklORycsXG4gICAgbmFtZTogJ0ZvY3VzIENhbGlicmF0aW9uJyxcbiAgICB0YXJnZXRQYXNzZXM6IDMsXG4gICAgZHVyYXRpb25IaW50OiAnSW50ZXJhY3RpdmUgVHV0b3JpYWwnLFxuICB9LFxuICAxOiB7XG4gICAgYmFkZ2U6ICdUUklBTCAxIC8gMycsXG4gICAgbmFtZTogJ1NpbmdsZS1UYXNrIEZsb3cnLFxuICAgIHRhcmdldFBhc3NlczogOCxcbiAgICBkdXJhdGlvbkhpbnQ6ICdCYXNlbGluZSBTcGVlZCcsXG4gIH0sXG4gIDI6IHtcbiAgICBiYWRnZTogJ1RSSUFMIDIgLyAzJyxcbiAgICBuYW1lOiAnUGluZyBNdWx0aXRhc2tpbmcnLFxuICAgIHRhcmdldFBhc3NlczogOSxcbiAgICBkdXJhdGlvbkhpbnQ6ICdTd2l0Y2gtQ29zdCBBdWRpdCcsXG4gIH0sXG4gIDM6IHtcbiAgICBiYWRnZTogJ1RSSUFMIDMgLyAzJyxcbiAgICBuYW1lOiAnQmxpbmRzcG90IEF1ZGl0JyxcbiAgICB0YXJnZXRQYXNzZXM6IDEwLFxuICAgIGR1cmF0aW9uSGludDogJ0Fub21hbHkgRGV0ZWN0aW9uJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdENvbnRlbnQ+ID0ge1xuICBzZWxlY3RpdmVfYXR0ZW50aW9uOiB7XG4gICAgaWQ6ICdzZWxlY3RpdmVfYXR0ZW50aW9uJyxcbiAgICBleWVicm93OiAnQ09OQ0VQVCAwMSAvLyBTRUxFQ1RJVkUgQVRURU5USU9OJyxcbiAgICB0aXRsZTogJ1lvdXIgQnJhaW4gSXMgYSBTcG90bGlnaHQnLFxuICAgIGJvZHk6ICdTZWxlY3RpdmUgQXR0ZW50aW9uIGlzIHlvdXIgYnJhaW5cdTIwMTlzIGFiaWxpdHkgdG8gYWltIGEgbWVudGFsIHNwb3RsaWdodCBhdCBvbmUgaW1wb3J0YW50IGpvYlx1MjAxNGxpa2UgY291bnRpbmcgZ2xvd2luZyBDeWFuIEZvY3VzIG9yYnNcdTIwMTR3aGlsZSB0dW5pbmcgb3V0IGRpc3RyYWN0aW5nIEFtYmVyIHRva2Vucy4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnPHN0cm9uZz5SZWFsLUxpZmUgRXhhbXBsZSAoQ29ja3RhaWwgUGFydHkgRWZmZWN0KTo8L3N0cm9uZz4gRXZlbiBpbiBhIG5vaXN5IGNhZmV0ZXJpYSBmdWxsIG9mIGNoYXR0ZXIsIHlvdSBjYW4gbG9jayBvbnRvIG9uZSBmcmllbmRcdTIwMTlzIHZvaWNlXHUyMDE0b3IgaW5zdGFudGx5IGhlYXIgeW91ciBvd24gbmFtZSBmcm9tIGFjcm9zcyB0aGUgcm9vbS4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnU1RBUlQgVFJJQUwgMTogU0lOR0xFLVRBU0sgRkxPVycsXG4gIH0sXG4gIGNvY2t0YWlsX3BhcnR5OiB7XG4gICAgaWQ6ICdjb2NrdGFpbF9wYXJ0eScsXG4gICAgZXllYnJvdzogJ0NPTkNFUFQgMDIgLy8gQ09DS1RBSUwgUEFSVFkgRUZGRUNUJyxcbiAgICB0aXRsZTogJ0ZpbHRlcmluZyBTaWduYWwgZnJvbSBOb2lzZScsXG4gICAgYm9keTogJ1lvdXIgYnJhaW4gY29uc3RhbnRseSBzY2FucyBiYWNrZ3JvdW5kIG5vaXNlIGZvciB1cmdlbnQgc2lnbmFscy4gVGhhdCBpcyBoZWxwZnVsIGZvciBoZWFyaW5nIHlvdXIgbmFtZSwgYnV0IGl0IGFsc28gbWVhbnMgc3VkZGVuIGFsZXJ0cyBjYW4gaGlqYWNrIHlvdXIgZm9jdXMuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJzxzdHJvbmc+U3R1ZHkgVGlwOjwvc3Ryb25nPiBBIHF1aWV0IGRlc2sgb3IgaGVhZHBob25lcyBoZWxwcyB5b3VyIGJyYWluIHNwZW5kIGxlc3MgZW5lcmd5IGZpbHRlcmluZyBvdXQgYmFja2dyb3VuZCBkaXN0cmFjdGlvbnMuJyxcbiAgICBidXR0b25MYWJlbDogJ0NPTlRJTlVFJyxcbiAgfSxcbiAgc3dpdGNoX2Nvc3Q6IHtcbiAgICBpZDogJ3N3aXRjaF9jb3N0JyxcbiAgICBleWVicm93OiAnQ09OQ0VQVCAwMiAvLyBNVUxUSVRBU0tJTkcgU1dJVENILUNPU1QnLFxuICAgIHRpdGxlOiAnV2h5IFwiTXVsdGl0YXNraW5nXCIgU2xvd3MgWW91IERvd24nLFxuICAgIGJvZHk6ICdIdW1hbiBicmFpbnMgY2Fubm90IGRvIHR3byBkZW1hbmRpbmcgam9icyBhdCB0aGUgZXhhY3Qgc2FtZSBpbnN0YW50LiBJbnN0ZWFkLCB3ZSByYXBpZGx5IHN3aXRjaCBiYWNrIGFuZCBmb3J0aC4gRXZlcnkgc3dpdGNoIGZvcmNlcyB5b3VyIGJyYWluIHRvIHJlbG9hZCB0aGUgcnVsZXNcdTIwMTRsb3NpbmcgdXAgdG8gNDAlIG9mIHlvdXIgc3BlZWQhJyxcbiAgICBleGFtcGxlOlxuICAgICAgJzxzdHJvbmc+SW4gVHJpYWwgMjo8L3N0cm9uZz4gS2VlcCBjb3VudGluZyBDeWFuIHBhc3NlcywgYnV0IHVyZ2VudCBjaGF0IHBpbmdzIHdpbGwgZmxhc2ggb24gc2NyZWVuLiBEaXNtaXNzIGVhY2ggcGluZyBmYXN0IGFuZCB3YXRjaCB0aGUgbGl2ZSA8c3Ryb25nPlN3aXRjaC1Db3N0IFN0b3B3YXRjaDwvc3Ryb25nPiBtZWFzdXJlIHlvdXIgc2xvd2Rvd24uJyxcbiAgICBidXR0b25MYWJlbDogJ1NUQVJUIFRSSUFMIDI6IE1VTFRJVEFTS0lORycsXG4gIH0sXG4gIGluYXR0ZW50aW9uYWxfYmxpbmRuZXNzOiB7XG4gICAgaWQ6ICdpbmF0dGVudGlvbmFsX2JsaW5kbmVzcycsXG4gICAgZXllYnJvdzogJ0NPTkNFUFQgMDMgLy8gSU5BVFRFTlRJT05BTCBCTElORE5FU1MnLFxuICAgIHRpdGxlOiAnTWlzc2luZyBXaGF0IElzIFJpZ2h0IGluIEZyb250IG9mIFlvdScsXG4gICAgYm9keTogJ0luYXR0ZW50aW9uYWwgQmxpbmRuZXNzIGhhcHBlbnMgd2hlbiB5b3UgZm9jdXMgc28gaGFyZCBvbiBvbmUgZGVtYW5kaW5nIHRhc2sgdGhhdCB5b3VyIGJyYWluIGNvbXBsZXRlbHkgaWdub3JlcyBnaWFudCwgdW5leHBlY3RlZCB0aGluZ3MgaGFwcGVuaW5nIHJpZ2h0IGluIHlvdXIgZmllbGQgb2YgdmlldyEnLFxuICAgIGV4YW1wbGU6XG4gICAgICAnPHN0cm9uZz5JbiBUcmlhbCAzOjwvc3Ryb25nPiBLZWVwIHRyYWNraW5nIEN5YW4gcGFzc2VzIGFuZCBjbGVhcmluZyBwaW5nc1x1MjAxNGJ1dCBzdGF5IGFsZXJ0ISBJZiBhbnl0aGluZyBzdHJhbmdlIHN0cm9sbHMgYWNyb3NzIHRoZSBsYWIgZmxvb3Igb3Igc2hpZnRzIGNvbG9yLCBjbGljay90YXAgaXQgb3IgaGl0IDxzdHJvbmc+U1BPVCBBTk9NQUxZPC9zdHJvbmc+LicsXG4gICAgYnV0dG9uTGFiZWw6ICdTVEFSVCBUUklBTCAzOiBCTElORFNQT1QgQVVESVQnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFBJTkdfVEVNUExBVEVTOiBQaW5nVGVtcGxhdGVbXSA9IFtcbiAge1xuICAgIGFwcDogJ0dST1VQIENIQVQnLFxuICAgIHRpdGxlOiAnVVJHRU5UIFBJTkchICg0IG5ldyknLFxuICAgIGJvZHk6ICdNYXlhOiBcIldhaXQgZGlkIGFueW9uZSBmaW5pc2ggcXVlc3Rpb24gNyBiZWZvcmUgdG9tb3Jyb3c/P1wiJyxcbiAgfSxcbiAge1xuICAgIGFwcDogJ0xBQiBBTEVSVCcsXG4gICAgdGl0bGU6ICdTRU5TT1IgQ0FMSUJSQVRJT04nLFxuICAgIGJvZHk6ICdPc2NpbGxvc2NvcGUgY2hhbm5lbCBCIHJlcG9ydHMgbWlub3IgZHJpZnQuIFRhcCB0byBhY2tub3dsZWRnZS4nLFxuICB9LFxuICB7XG4gICAgYXBwOiAnU09DSUFMIEZFRUQnLFxuICAgIHRpdGxlOiAnVFJFTkRJTkcgQ0xJUCEnLFxuICAgIGJvZHk6ICdTYW0gdGFnZ2VkIHlvdSBpbiBhIDEyLXNlY29uZCB2aWRlby4gVmlldyBub3c/JyxcbiAgfSxcbiAge1xuICAgIGFwcDogJ1NUVURZIFJFTUlOREVSJyxcbiAgICB0aXRsZTogJ1FVSVogSU4gMTUgTUlOJyxcbiAgICBib2R5OiAnRmxhc2hjYXJkIGRlY2sgXCJCcmFpbiAmIFBlcmNlcHRpb25cIiBpcyByZWFkeSBmb3IgcmV2aWV3LicsXG4gIH0sXG4gIHtcbiAgICBhcHA6ICdESVJFQ1QgTUVTU0FHRScsXG4gICAgdGl0bGU6ICdORVcgTUVTU0FHRScsXG4gICAgYm9keTogJ0NvYWNoOiBcIlByYWN0aWNlIHN0YXJ0cyAxMCBtaW51dGVzIGVhcmxpZXIgdG9kYXkhXCInLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTID0gW1xuICB7XG4gICAgdGFnOiAnU1RFUCAxIE9GIDMgLy8gQUlNIFNQT1RMSUdIVCcsXG4gICAgdGV4dDogJ01vdmUgeW91ciBtb3VzZSAob3IgZHJhZyB5b3VyIGZpbmdlcikgYWNyb3NzIHRoZSBsYWIgcmluZyB0byBhaW0geW91ciBnbG93aW5nIEZvY3VzIENvbmUuJyxcbiAgICB0b3VjaFRleHQ6ICdEcmFnIHlvdXIgZmluZ2VyIGFjcm9zcyB0aGUgbGFiIHJpbmcgdG8gYWltIHlvdXIgZ2xvd2luZyBGb2N1cyBDb25lLicsXG4gIH0sXG4gIHtcbiAgICB0YWc6ICdTVEVQIDIgT0YgMyAvLyBDT1VOVCBDWUFOIFBBU1NFUycsXG4gICAgdGV4dDogJ1dhdGNoIHRoZSBnbG93aW5nIENZQU4gRm9jdXMgb3JiIHRyYXZlbCBiZXR3ZWVuIHJlc2VhcmNoZXJzLiBXaGVuIGl0IGFycml2ZXMgYW5kIHB1bHNlcywgY2xpY2svdGFwIGl0IG9yIHByZXNzIFNQQUNFIScsXG4gICAgdG91Y2hUZXh0OiAnV2F0Y2ggdGhlIGdsb3dpbmcgQ1lBTiBGb2N1cyBvcmIuIFdoZW4gaXQgYXJyaXZlcyBhbmQgcHVsc2VzLCB0YXAgaXQgb3IgdGFwIENPVU5UIENZQU4gUEFTUyEnLFxuICB9LFxuICB7XG4gICAgdGFnOiAnU1RFUCAzIE9GIDMgLy8gSUdOT1JFIERJU1RSQUNUT1JTJyxcbiAgICB0ZXh0OiAnQW1iZXIgaGV4YWdvbnMgYXJlIGRpc3RyYWN0b3JzXHUyMDE0ZG8gTk9UIGNvdW50IHRoZW0hIENvdW50IDIgbW9yZSBDeWFuIHBhc3NlcyB0byBmaW5pc2ggY2FsaWJyYXRpb24uJyxcbiAgICB0b3VjaFRleHQ6ICdBbWJlciBoZXhhZ29ucyBhcmUgZGlzdHJhY3RvcnNcdTIwMTRpZ25vcmUgdGhlbSEgQ291bnQgMiBtb3JlIEN5YW4gcGFzc2VzIHRvIGZpbmlzaCBjYWxpYnJhdGlvbi4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkUmVhbFdvcmxkVGFrZWF3YXkoXG4gIHRyaWFsSWQ6IFRyaWFsSWQsXG4gIHN3aXRjaENvc3RQY3Q6IG51bWJlcixcbiAgZ29yaWxsYVNwb3R0ZWQ6IGJvb2xlYW4sXG4gIGFjY3VyYWN5UGN0OiBudW1iZXJcbik6IHN0cmluZyB7XG4gIGlmICh0cmlhbElkID09PSAxKSB7XG4gICAgcmV0dXJuIGA8c3Ryb25nPkJhc2VsaW5lIExvZ2dlZCAoJHthY2N1cmFjeVBjdH0lIGFjY3VyYWN5KTo8L3N0cm9uZz4gTm90aWNlIGhvdyBjYWxtIGFuZCBzdGVhZHkgc2luZ2xlLXRhc2sgZmxvdyBmZWVscy4gV2hlbiB5b3VyIGJyYWluIG9ubHkgdHJhY2tzIG9uZSBjbGVhciBnb2FsIGF0IGEgdGltZSwgcmVhY3Rpb24gc3BlZWQgc3RheXMgc2hhcnAgYW5kIGVycm9ycyBzdGF5IGxvdy5gO1xuICB9XG4gIGlmICh0cmlhbElkID09PSAyKSB7XG4gICAgaWYgKHN3aXRjaENvc3RQY3QgPj0gMTIpIHtcbiAgICAgIHJldHVybiBgPHN0cm9uZz5SZWFsLVdvcmxkIFN0dWR5IENvbm5lY3Rpb246PC9zdHJvbmc+IFRob3NlIGJyaWVmIGNoYXQgcGluZ3Mgc2xvd2VkIHlvdXIgcmVhY3Rpb25zIGJ5IDxzdHJvbmc+JHtzd2l0Y2hDb3N0UGN0fSU8L3N0cm9uZz4hIER1cmluZyBob21ld29yaywgZXZlbiBhIDMtc2Vjb25kIHBob25lIGNoZWNrIGZvcmNlcyB5b3VyIGJyYWluIHRvIHJlYnVpbGQgZm9jdXMuIFRyeSBwdXR0aW5nIHlvdXIgcGhvbmUgb24gRG8gTm90IERpc3R1cmIgZm9yIDIwLW1pbnV0ZSBzdHVkeSBibG9ja3MuYDtcbiAgICB9XG4gICAgcmV0dXJuIGA8c3Ryb25nPlJlYWwtV29ybGQgU3R1ZHkgQ29ubmVjdGlvbjo8L3N0cm9uZz4gRXZlbiB3aXRoIHF1aWNrIHJlZmxleGVzLCBzd2l0Y2hpbmcgYmV0d2VlbiBwaW5ncyBhbmQgY291bnRpbmcgYWRkZWQgYSBtZWFzdXJhYmxlIGRlbGF5LiBTaWxlbmNpbmcgbm90aWZpY2F0aW9ucyBkdXJpbmcgaG9tZXdvcmsgcHJvdGVjdHMgeW91ciBwZWFrIHNwZWVkIGFuZCBrZWVwcyBzdHVkeSBzZXNzaW9ucyBzaG9ydGVyLmA7XG4gIH1cbiAgaWYgKGdvcmlsbGFTcG90dGVkKSB7XG4gICAgcmV0dXJuIGA8c3Ryb25nPkVhZ2xlLUV5ZWQgUmVzZWFyY2hlciE8L3N0cm9uZz4gWW91IHNwb3R0ZWQgdGhlIHVuZXhwZWN0ZWQgbGFiIHZpc2l0b3Igd2hpbGUganVnZ2xpbmcgcGFzc2VzIGFuZCBwaW5ncy4gTW9zdCBwZW9wbGUgbWlzcyBpdCBjb21wbGV0ZWx5IGR1ZSB0byA8ZW0+SW5hdHRlbnRpb25hbCBCbGluZG5lc3M8L2VtPi4gSW4gcmVhbCBsaWZlLCB0aGlzIGlzIHdoeSB0ZXh0aW5nIHdoaWxlIHdhbGtpbmcgb3IgYmlraW5nIGlzIHJpc2t5XHUyMDE0bmFycm93IGZvY3VzIGhpZGVzIHN1cnByaXNlcyFgO1xuICB9XG4gIHJldHVybiBgPHN0cm9uZz5DbGFzc2ljIEluYXR0ZW50aW9uYWwgQmxpbmRuZXNzITwvc3Ryb25nPiBPdmVyIGhhbGYgb2YgcmVhbCBsYWIgcGFydGljaXBhbnRzIG1pc3MgdGhlIGdvcmlsbGEgdG9vXHUyMDE0bm90IGJlY2F1c2UgdGhlaXIgZXllcyBhcmUgYnJva2VuLCBidXQgYmVjYXVzZSBhIGJ1c3kgYnJhaW4gZmlsdGVycyBvdXQgdW5leHBlY3RlZCBzaWdodHMuIEluIHJlYWwgbGlmZSwga2VlcGluZyBwaG9uZXMgYXdheSB3aGlsZSB3YWxraW5nLCBiaWtpbmcsIG9yIHN0dWR5aW5nIGtlZXBzIHlvdXIgZnVsbCBhd2FyZW5lc3Mgb25saW5lLmA7XG59XG4iLCAiaW1wb3J0IHsgYnVpbGRSZWFsV29ybGRUYWtlYXdheSwgQ09OQ0VQVFMsIFRSSUFMX01FVEEsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB0eXBlIHsgQWN0aXZlUGluZywgQ29uY2VwdElkLCBTYXZlZFN0YXRzLCBUcmlhbElkLCBUcmlhbE1ldHJpY3MgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVaUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRMYWI6IChza2lwVHV0b3JpYWw6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uU2tpcFR1dG9yaWFsSW5saW5lOiAoKSA9PiB2b2lkO1xuICBvbkNvbmNlcHRDb25maXJtOiAoKSA9PiB2b2lkO1xuICBvbkNvdW50UGFzczogKCkgPT4gdm9pZDtcbiAgb25TcG90QW5vbWFseTogKCkgPT4gdm9pZDtcbiAgb25EaXNtaXNzUGluZzogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5NZW51OiAoKSA9PiB2b2lkO1xuICBvbkF1ZGl0TmV4dDogKCkgPT4gdm9pZDtcbiAgb25BdWRpdFJlcGxheTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlVJIHtcbiAgcHJpdmF0ZSBjYjogVWlDYWxsYmFja3M7XG4gIHByaXZhdGUgaXNDb2Fyc2U6IGJvb2xlYW47XG5cbiAgcHJpdmF0ZSBodWRUb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJvdHRvbTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpbmdMYXllcjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENvbmNlcHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsQXVkaXQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxUcmlhbExhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRyaWFsTmFtZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxQYXNzZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUHJvZ3Jlc3NGaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN3UGlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTd0xhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN3VmFsdWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTcG90QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0VGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dFRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGl0bGVCZXN0OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGFjdGl2ZVBpbmdUaW1lckVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVWlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLmh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICAgIHRoaXMuaHVkQm90dG9tID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ib3R0b20nKSE7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1iYW5uZXInKSE7XG4gICAgdGhpcy5waW5nTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluZy1sYXllcicpITtcblxuICAgIHRoaXMubW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10aXRsZScpITtcbiAgICB0aGlzLm1vZGFsQ29uY2VwdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jb25jZXB0JykhO1xuICAgIHRoaXMubW9kYWxBdWRpdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1hdWRpdCcpITtcblxuICAgIHRoaXMuZWxUcmlhbExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10cmlhbC1sYWJlbCcpITtcbiAgICB0aGlzLmVsVHJpYWxOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10cmlhbC1uYW1lJykhO1xuICAgIHRoaXMuZWxQYXNzZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBhc3NlcycpITtcbiAgICB0aGlzLmVsUHJvZ3Jlc3NGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcy1maWxsJykhO1xuICAgIHRoaXMuZWxTd1BpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RvcHdhdGNoLXBpbGwnKSE7XG4gICAgdGhpcy5lbFN3TGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN3LWxhYmVsJykhO1xuICAgIHRoaXMuZWxTd1ZhbHVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdy12YWx1ZScpITtcbiAgICB0aGlzLmVsU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuZWxNdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbFNwb3RCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwb3QtYW5vbWFseScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1oaW50JykhO1xuICAgIHRoaXMuZWxUdXRUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGFnJykhO1xuICAgIHRoaXMuZWxUdXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1zdGVwLXRleHQnKSE7XG4gICAgdGhpcy5lbFRpdGxlQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LXJlY29yZCcpITtcblxuICAgIGlmICh0aGlzLmlzQ29hcnNlKSB7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgna2V5LWJhZGdlLXBhc3MnKT8uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgna2V5LWJhZGdlLWFub20nKT8uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1sYWInKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRMYWIoZmFsc2UpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2tpcC10dXRvcmlhbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25TdGFydExhYih0cnVlKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtdHV0LWlubGluZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25Ta2lwVHV0b3JpYWxJbmxpbmUoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uQ29uY2VwdENvbmZpcm0oKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvdW50LXBhc3MnKSEuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuY2Iub25Db3VudFBhc3MoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsU3BvdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYi5vblNwb3RBbm9tYWx5KCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbE11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbWVudScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25PcGVuTWVudSgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYXVkaXQtbmV4dCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25BdWRpdE5leHQoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWF1ZGl0LXJlcGxheScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25BdWRpdFJlcGxheSgpO1xuICAgIH0pO1xuICB9XG5cbiAgc2V0TXV0ZWRMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZWxNdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBzaG93VGl0bGUoc2F2ZWQ6IFNhdmVkU3RhdHMpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDb25jZXB0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxBdWRpdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNsZWFyUGluZygpO1xuXG4gICAgaWYgKHNhdmVkLmJlc3RTY29yZSA+IDApIHtcbiAgICAgIGNvbnN0IGZhc3RTdHIgPSBzYXZlZC5mYXN0ZXN0QmFzZWxpbmVNcyA/IGAgXHUwMEI3IEZhc3Rlc3QgQXZnIFJUOiAke3NhdmVkLmZhc3Rlc3RCYXNlbGluZU1zfSBtc2AgOiAnJztcbiAgICAgIHRoaXMuZWxUaXRsZUJlc3QudGV4dENvbnRlbnQgPSBgTGFiIFJlY29yZCBcdTIwMTQgQmVzdCBGb2N1cyBTY29yZTogJHtzYXZlZC5iZXN0U2NvcmV9JHtmYXN0U3RyfWA7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dHYW1lcGxheUhVRCh0cmlhbElkOiBUcmlhbElkKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbFRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDb25jZXB0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxBdWRpdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IG1ldGEgPSBUUklBTF9NRVRBW3RyaWFsSWRdO1xuICAgIHRoaXMuZWxUcmlhbExhYmVsLnRleHRDb250ZW50ID0gbWV0YS5iYWRnZTtcbiAgICB0aGlzLmVsVHJpYWxOYW1lLnRleHRDb250ZW50ID0gbWV0YS5uYW1lO1xuXG4gICAgaWYgKHRyaWFsSWQgPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVsU3BvdEJ0bi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxIaW50LnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVxuICAgICAgICA/ICdUYXAgZ2xvd2luZyBDeWFuIHBhc3NlcyB3aGVuIHRoZXkgYXJyaXZlLiBJZ25vcmUgQW1iZXIgdG9rZW5zLidcbiAgICAgICAgOiAnQ2xpY2sgZ2xvd2luZyBDeWFuIHBhc3NlcyBvciBwcmVzcyBTUEFDRSB3aGVuIHRoZXkgYXJyaXZlLiBJZ25vcmUgQW1iZXIgdG9rZW5zLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAodHJpYWxJZCA9PT0gMykge1xuICAgICAgICB0aGlzLmVsU3BvdEJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5lbEhpbnQudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlXG4gICAgICAgICAgPyAnQ291bnQgQ3lhbiBwYXNzZXMsIGRpc21pc3MgcGluZ3MsICYgdGFwIGFueXRoaW5nIHVudXN1YWwgb24gdGhlIGxhYiBmbG9vciEnXG4gICAgICAgICAgOiAnU1BBQ0U6IENvdW50IEN5YW4gcGFzcyBcdTAwQjcgRTogRGlzbWlzcyBwaW5nIFx1MDBCNyBGIG9yIGNsaWNrOiBTcG90IHVudXN1YWwgdmlzaXRvcnMhJztcbiAgICAgIH0gZWxzZSBpZiAodHJpYWxJZCA9PT0gMikge1xuICAgICAgICB0aGlzLmVsU3BvdEJ0bi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5lbEhpbnQudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlXG4gICAgICAgICAgPyAnQ291bnQgQ3lhbiBwYXNzZXMgJiB0YXAgRElTTUlTUyBmYXN0IG9uIGZsYXNoaW5nIGNoYXQgcGluZ3MhJ1xuICAgICAgICAgIDogJ1NQQUNFOiBDb3VudCBDeWFuIHBhc3MgXHUwMEI3IEUgb3IgY2xpY2s6IERpc21pc3MgZmxhc2hpbmcgY2hhdCBwaW5ncyEnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbFNwb3RCdG4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZWxIaW50LnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVxuICAgICAgICAgID8gJ1RhcCBnbG93aW5nIEN5YW4gb3JicyB3aGVuIHRoZXkgYXJyaXZlIGF0IGEgcmVzZWFyY2hlci4gSWdub3JlIEFtYmVyLidcbiAgICAgICAgICA6ICdDbGljayBDeWFuIG9yYnMgb3IgcHJlc3MgU1BBQ0Ugd2hlbiB0aGV5IGFycml2ZSBhdCBhIHJlc2VhcmNoZXIuIElnbm9yZSBBbWJlci4nO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVR1dG9yaWFsU3RlcChzdGVwSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tNYXRoLm1pbihzdGVwSW5kZXgsIFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpXTtcbiAgICB0aGlzLmVsVHV0VGFnLnRleHRDb250ZW50ID0gc3RlcC50YWc7XG4gICAgdGhpcy5lbFR1dFRleHQudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlID8gc3RlcC50b3VjaFRleHQgOiBzdGVwLnRleHQ7XG4gIH1cblxuICB1cGRhdGVIVUQob3B0czoge1xuICAgIHBhc3Nlc0NvbXBsZXRlZDogbnVtYmVyO1xuICAgIHBhc3Nlc1RhcmdldDogbnVtYmVyO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgYXZnUmVhY3Rpb25NczogbnVtYmVyO1xuICAgIHN3aXRjaENvc3RBY3RpdmU6IGJvb2xlYW47XG4gICAgc3dpdGNoQ29zdE1zOiBudW1iZXI7XG4gICAgdHJpYWxJZDogVHJpYWxJZDtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuZWxQYXNzZXMudGV4dENvbnRlbnQgPSBgJHtvcHRzLnBhc3Nlc0NvbXBsZXRlZH0gLyAke29wdHMucGFzc2VzVGFyZ2V0fWA7XG4gICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChvcHRzLnBhc3Nlc0NvbXBsZXRlZCAvIE1hdGgubWF4KDEsIG9wdHMucGFzc2VzVGFyZ2V0KSkgKiAxMDApKTtcbiAgICB0aGlzLmVsUHJvZ3Jlc3NGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuZWxTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhvcHRzLnNjb3JlKTtcblxuICAgIGlmIChvcHRzLnRyaWFsSWQgPj0gMiAmJiAob3B0cy5zd2l0Y2hDb3N0QWN0aXZlIHx8IG9wdHMuc3dpdGNoQ29zdE1zID4gMCkpIHtcbiAgICAgIHRoaXMuZWxTd0xhYmVsLnRleHRDb250ZW50ID0gb3B0cy5zd2l0Y2hDb3N0QWN0aXZlID8gJ1NXSVRDSC1DT1NUIExJVkUnIDogJ1NXSVRDSCBQRU5BTFRZJztcbiAgICAgIHRoaXMuZWxTd1ZhbHVlLnRleHRDb250ZW50ID0gYCske01hdGgucm91bmQob3B0cy5zd2l0Y2hDb3N0TXMpfSBtc2A7XG4gICAgICB0aGlzLmVsU3dQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1wZW5hbHR5Jywgb3B0cy5zd2l0Y2hDb3N0QWN0aXZlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFN3TGFiZWwudGV4dENvbnRlbnQgPSAnQVZHIFJFQUNUSU9OJztcbiAgICAgIHRoaXMuZWxTd1ZhbHVlLnRleHRDb250ZW50ID0gb3B0cy5hdmdSZWFjdGlvbk1zID4gMCA/IGAke01hdGgucm91bmQob3B0cy5hdmdSZWFjdGlvbk1zKX0gbXNgIDogJy0tIG1zJztcbiAgICAgIHRoaXMuZWxTd1BpbGwuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlLXBlbmFsdHknKTtcbiAgICB9XG4gIH1cblxuICBzaG93Q29uY2VwdChjb25jZXB0SWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGRhdGEgPSBDT05DRVBUU1tjb25jZXB0SWRdO1xuICAgIHRoaXMuY2xlYXJQaW5nKCk7XG4gICAgdGhpcy5tb2RhbFRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxBdWRpdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtZXllYnJvdycpIS50ZXh0Q29udGVudCA9IGRhdGEuZXllYnJvdztcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpIS50ZXh0Q29udGVudCA9IGRhdGEudGl0bGU7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpIS50ZXh0Q29udGVudCA9IGRhdGEuYm9keTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1leGFtcGxlJykhLmlubmVySFRNTCA9IGRhdGEuZXhhbXBsZTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSEudGV4dENvbnRlbnQgPSBkYXRhLmJ1dHRvbkxhYmVsO1xuXG4gICAgdGhpcy5tb2RhbENvbmNlcHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlQ29uY2VwdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQ29uY2VwdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dQaW5nKHBpbmc6IEFjdGl2ZVBpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyUGluZygpO1xuICAgIGNvbnN0IGJveCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJveC5jbGFzc05hbWUgPSAncGluZy13aW5kb3cnO1xuICAgIGJveC5zdHlsZS5sZWZ0ID0gYGNsYW1wKDE0cHgsICR7cGluZy54UGVyY2VudH0lLCBjYWxjKDEwMHZ3IC0gMzM0cHgpKWA7XG4gICAgYm94LnN0eWxlLnRvcCA9IGBjbGFtcCg4MHB4LCAke3BpbmcueVBlcmNlbnR9JSwgY2FsYygxMDBkdmggLSAyMzBweCkpYDtcblxuICAgIGNvbnN0IGtleUhpbnQgPSB0aGlzLmlzQ29hcnNlID8gJycgOiAnIFtFXSc7XG4gICAgYm94LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJwaW5nLWhlYWRlclwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInBpbmctYXBwXCI+PHNwYW4gY2xhc3M9XCJwaW5nLWRvdFwiPjwvc3Bhbj4ke3BpbmcuYXBwfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJwaW5nLXRpbWVyXCIgaWQ9XCJhY3RpdmUtcGluZy10aW1lclwiPiswIG1zPC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8aDMgY2xhc3M9XCJwaW5nLXRpdGxlXCI+JHtwaW5nLnRpdGxlfTwvaDM+XG4gICAgICA8cCBjbGFzcz1cInBpbmctYm9keVwiPiR7cGluZy5ib2R5fTwvcD5cbiAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicGluZy1kaXNtaXNzLWJ0blwiPkRJU01JU1MgQUxFUlQke2tleUhpbnR9PC9idXR0b24+XG4gICAgYDtcblxuICAgIGNvbnN0IGJ0biA9IGJveC5xdWVyeVNlbGVjdG9yKCcucGluZy1kaXNtaXNzLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYi5vbkRpc21pc3NQaW5nKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnBpbmdMYXllci5hcHBlbmRDaGlsZChib3gpO1xuICAgIHRoaXMuYWN0aXZlUGluZ1RpbWVyRWwgPSBib3gucXVlcnlTZWxlY3RvcignI2FjdGl2ZS1waW5nLXRpbWVyJyk7XG4gIH1cblxuICB1cGRhdGVQaW5nVGltZXIoZWxhcHNlZE1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVQaW5nVGltZXJFbCkge1xuICAgICAgdGhpcy5hY3RpdmVQaW5nVGltZXJFbC50ZXh0Q29udGVudCA9IGArJHtNYXRoLnJvdW5kKGVsYXBzZWRNcyl9IG1zYDtcbiAgICB9XG4gIH1cblxuICBjbGVhclBpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5waW5nTGF5ZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5hY3RpdmVQaW5nVGltZXJFbCA9IG51bGw7XG4gIH1cblxuICBzaG93QXVkaXQoXG4gICAgbWV0cmljczogVHJpYWxNZXRyaWNzLFxuICAgIGJhc2VsaW5lTWV0cmljczogVHJpYWxNZXRyaWNzIHwgbnVsbCxcbiAgICB0b3RhbFNjb3JlOiBudW1iZXIsXG4gICAgaXNGaW5hbEF1ZGl0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJQaW5nKCk7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IGFjY3VyYWN5UGN0ID0gTWF0aC5yb3VuZChcbiAgICAgIChtZXRyaWNzLnRhcmdldEhpdHMgLyBNYXRoLm1heCgxLCBtZXRyaWNzLnRhcmdldEhpdHMgKyBtZXRyaWNzLnRhcmdldE1pc3NlcyArIG1ldHJpY3MuZmFsc2VBbGFybXMpKSAqIDEwMFxuICAgICk7XG5cbiAgICBjb25zdCBleWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ZGl0LWV5ZWJyb3cnKSE7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXVkaXQtdGl0bGUnKSE7XG4gICAgY29uc3Qgc3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhdWRpdC1zdW1tYXJ5JykhO1xuICAgIGNvbnN0IG1ldHJpY3NFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhdWRpdC1tZXRyaWNzJykhO1xuICAgIGNvbnN0IHJ0Q29tcGFyZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ZGl0LXJ0LWNvbXBhcmUnKSE7XG4gICAgY29uc3QgYW5vbWFseUJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhdWRpdC1hbm9tYWx5LWJveCcpITtcbiAgICBjb25zdCB0YWtlYXdheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ZGl0LXRha2Vhd2F5JykhO1xuICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWF1ZGl0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCByZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWF1ZGl0LXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgZXllYnJvdy50ZXh0Q29udGVudCA9IGlzRmluYWxBdWRpdFxuICAgICAgPyAnRklOQUwgTEFCIEFVRElUIC8vIEFMTCAzIFRSSUFMUyBDT01QTEVURSdcbiAgICAgIDogYFRSSUFMICR7bWV0cmljcy50cmlhbElkfSBPRiAzIC8vIExBQiBBVURJVGA7XG5cbiAgICB0aXRsZS50ZXh0Q29udGVudCA9IGlzRmluYWxBdWRpdFxuICAgICAgPyAnQXR0ZW50aW9uIEJvdHRsZW5lY2sgUmVwb3J0J1xuICAgICAgOiBgJHtUUklBTF9NRVRBW21ldHJpY3MudHJpYWxJZF0ubmFtZX0gUmV2aWV3YDtcblxuICAgIHN1bW1hcnkudGV4dENvbnRlbnQgPSBpc0ZpbmFsQXVkaXRcbiAgICAgID8gYFRvdGFsIExhYiBGb2N1cyBTY29yZTogJHt0b3RhbFNjb3JlfS4gSGVyZSBpcyBob3cgc2VsZWN0aXZlIGF0dGVudGlvbiwgbXVsdGl0YXNraW5nIHBpbmdzLCBhbmQgaW5hdHRlbnRpb25hbCBibGluZG5lc3MgYWZmZWN0ZWQgeW91ciByZWFsIHJlYWN0aW9uIGRhdGEuYFxuICAgICAgOiBgWW91IGNhdWdodCAke21ldHJpY3MudGFyZ2V0SGl0c30gb2YgJHttZXRyaWNzLnRhcmdldFBhc3Nlc1RvdGFsfSBDeWFuIEZvY3VzIHBhc3NlcyAoJHthY2N1cmFjeVBjdH0lIGFjY3VyYWN5KSB3aXRoICR7bWV0cmljcy5mYWxzZUFsYXJtc30gZmFsc2UgYWxhcm0ke21ldHJpY3MuZmFsc2VBbGFybXMgPT09IDEgPyAnJyA6ICdzJ30uYDtcblxuICAgIGNvbnN0IGF2Z1J0VGV4dCA9IG1ldHJpY3MuYXZnUmVhY3Rpb25NcyA+IDAgPyBgJHtNYXRoLnJvdW5kKG1ldHJpY3MuYXZnUmVhY3Rpb25Ncyl9IG1zYCA6ICctLSBtcyc7XG4gICAgY29uc3QgZXh0cmFCb3ggPVxuICAgICAgbWV0cmljcy50cmlhbElkID49IDJcbiAgICAgICAgPyBgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3ggaGlnaGxpZ2h0LWFtYmVyXCI+XG4gICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1rXCI+U3dpdGNoLUNvc3QgTG9zczwvZGl2PlxuICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtdlwiIHN0eWxlPVwiY29sb3I6I2Y1OWUwYjtcIj4rJHttZXRyaWNzLnN3aXRjaENvc3RQY3R9JTwvZGl2PlxuICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtc3ViXCI+KyR7TWF0aC5yb3VuZChtZXRyaWNzLnN3aXRjaENvc3RNcyl9IG1zIHNsb3dlcjwvZGl2PlxuICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgIDogYDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94XCI+XG4gICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1rXCI+RmFsc2UgQWxhcm1zPC9kaXY+XG4gICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy12XCI+JHttZXRyaWNzLmZhbHNlQWxhcm1zfTwvZGl2PlxuICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtc3ViXCI+QW1iZXIgZGlzdHJhY3RvcnM8L2Rpdj5cbiAgICAgICAgICAgPC9kaXY+YDtcblxuICAgIG1ldHJpY3NFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveCBoaWdobGlnaHQtY3lhblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWtcIj5BY2N1cmFjeTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZcIiBzdHlsZT1cImNvbG9yOiMyMmQzZWU7XCI+JHthY2N1cmFjeVBjdH0lPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtc3ViXCI+JHttZXRyaWNzLnRhcmdldEhpdHN9LyR7bWV0cmljcy50YXJnZXRQYXNzZXNUb3RhbH0gcGFzc2VzPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMta1wiPkF2ZyBSZWFjdGlvbjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXZcIj4ke2F2Z1J0VGV4dH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1zdWJcIj5QZXIgQ3lhbiBwYXNzPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgICR7ZXh0cmFCb3h9XG4gICAgYDtcblxuICAgIC8vIFJUIGNvbXBhcmlzb24gY2hhcnQgZm9yIFRyaWFsIDIgJiAzIHdoZW4gYmFzZWxpbmUgZXhpc3RzXG4gICAgaWYgKG1ldHJpY3MudHJpYWxJZCA+PSAyICYmIGJhc2VsaW5lTWV0cmljcyAmJiBiYXNlbGluZU1ldHJpY3MuYXZnUmVhY3Rpb25NcyA+IDApIHtcbiAgICAgIGNvbnN0IGJhc2VSdCA9IE1hdGgucm91bmQoYmFzZWxpbmVNZXRyaWNzLmF2Z1JlYWN0aW9uTXMpO1xuICAgICAgY29uc3QgbXVsdGlSdCA9IE1hdGgucm91bmQobWV0cmljcy5hdmdSZWFjdGlvbk1zIHx8IGJhc2VSdCArIG1ldHJpY3Muc3dpdGNoQ29zdE1zKTtcbiAgICAgIGNvbnN0IG1heFZhbCA9IE1hdGgubWF4KGJhc2VSdCwgbXVsdGlSdCwgNzAwKTtcbiAgICAgIGNvbnN0IGJhc2VQY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKGJhc2VSdCAvIG1heFZhbCkgKiAxMDApKTtcbiAgICAgIGNvbnN0IG11bHRpUGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChtdWx0aVJ0IC8gbWF4VmFsKSAqIDEwMCkpO1xuICAgICAgcnRDb21wYXJlRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWtcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206NnB4O1wiPlJFQUNUSU9OLVRJTUUgQ09NUEFSSVNPTiAoTE9XRVIgSVMgRkFTVEVSKTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicnQtcm93XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJydC1sYWJlbFwiPlNpbmdsZS1UYXNrPC9zcGFuPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJydC1iYXItdHJhY2tcIj48ZGl2IGNsYXNzPVwicnQtYmFyLWZpbGwgY3lhblwiIHN0eWxlPVwid2lkdGg6JHtiYXNlUGN0fSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJ0LXZhbFwiPiR7YmFzZVJ0fSBtczwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJydC1yb3dcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJ0LWxhYmVsXCI+V2l0aCBQaW5nczwvc3Bhbj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicnQtYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cInJ0LWJhci1maWxsIGFtYmVyXCIgc3R5bGU9XCJ3aWR0aDoke211bHRpUGN0fSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJ0LXZhbFwiPiR7bXVsdGlSdH0gbXM8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHJ0Q29tcGFyZUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICBydENvbXBhcmVFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBBbm9tYWx5IHJldmVhbCBmb3IgVHJpYWwgM1xuICAgIGlmIChtZXRyaWNzLnRyaWFsSWQgPT09IDMpIHtcbiAgICAgIGFub21hbHlCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBhbm9tYWx5Qm94LmNsYXNzTGlzdC50b2dnbGUoJ3Nwb3R0ZWQnLCBtZXRyaWNzLmdvcmlsbGFTcG90dGVkKTtcbiAgICAgIGNvbnN0IGNvbnNvbGVOb3RlID0gbWV0cmljcy5jb25zb2xlU2hpZnRlZFxuICAgICAgICA/IG1ldHJpY3MuY29uc29sZVNwb3R0ZWRcbiAgICAgICAgICA/ICcgQm9udXM6IHlvdSBhbHNvIG5vdGljZWQgdGhlIGxhYiBjb25zb2xlIHR1cm4gbWFnZW50YSEnXG4gICAgICAgICAgOiAnIEJvbnVzIGFub21hbHk6IHRoZSByaWdodCBsYWIgY29uc29sZSBhbHNvIHNoaWZ0ZWQgZnJvbSBjeWFuIHRvIG1hZ2VudGEhJ1xuICAgICAgICA6ICcnO1xuICAgICAgYW5vbWFseUJveC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvZ29yaWxsYV9jYW1lby5wbmdcIiBhbHQ9XCJMYWIgR29yaWxsYSBWaXNpdG9yXCIgLz5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC13ZWlnaHQ6NzAwO2ZvbnQtc2l6ZToxNXB4O2NvbG9yOiR7bWV0cmljcy5nb3JpbGxhU3BvdHRlZCA/ICcjMzRkMzk5JyA6ICcjZmI3MTg1J307bWFyZ2luLWJvdHRvbTozcHg7XCI+XG4gICAgICAgICAgICAke21ldHJpY3MuZ29yaWxsYVNwb3R0ZWQgPyAnQU5PTUFMWSBTUE9UVEVEOiBHT1JJTExBIENBTUVPIScgOiAnTUlTU0VEIEFOT01BTFk6IERJRCBZT1UgU0VFIFRIRSBHT1JJTExBPyd9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMy41cHg7Y29sb3I6I2NiZDVlMTtsaW5lLWhlaWdodDoxLjQ7XCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBtZXRyaWNzLmdvcmlsbGFTcG90dGVkXG4gICAgICAgICAgICAgICAgPyBgTmljZSBjYXRjaCEgWW91IHNwb3R0ZWQgdGhlIGxhYi1iYWRnZWQgZ29yaWxsYSBzdHJvbGxpbmcgYWNyb3NzIHRoZSBzdHVkaW8gZmxvb3IgbWlkLXRyaWFsLiR7Y29uc29sZU5vdGV9YFxuICAgICAgICAgICAgICAgIDogYFdoaWxlIHlvdSB3ZXJlIGNvdW50aW5nIEN5YW4gcGFzc2VzIGFuZCBjbGVhcmluZyBwaW5ncywgYSBnb3JpbGxhIHdlYXJpbmcgYSBsYWIgYmFkZ2Ugd2Fsa2VkIHJpZ2h0IGFjcm9zcyB0aGUgc3R1ZGlvIGZsb29yISR7Y29uc29sZU5vdGV9YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIHtcbiAgICAgIGFub21hbHlCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGFrZWF3YXlFbC5pbm5lckhUTUwgPSBidWlsZFJlYWxXb3JsZFRha2Vhd2F5KFxuICAgICAgbWV0cmljcy50cmlhbElkLFxuICAgICAgbWV0cmljcy5zd2l0Y2hDb3N0UGN0LFxuICAgICAgbWV0cmljcy5nb3JpbGxhU3BvdHRlZCxcbiAgICAgIGFjY3VyYWN5UGN0XG4gICAgKTtcblxuICAgIGlmIChpc0ZpbmFsQXVkaXQpIHtcbiAgICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSAnUExBWSBBR0FJTiAoTkVXIFJVTiknO1xuICAgICAgcmVwbGF5QnRuLnRleHRDb250ZW50ID0gJ1JFUExBWSBUUklBTCAzJztcbiAgICB9IGVsc2Uge1xuICAgICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9IGBORVhUOiBUUklBTCAke21ldHJpY3MudHJpYWxJZCArIDF9YDtcbiAgICAgIHJlcGxheUJ0bi50ZXh0Q29udGVudCA9IGBSRVBMQVkgVFJJQUwgJHttZXRyaWNzLnRyaWFsSWR9YDtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQXVkaXQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlQXVkaXQoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEF1ZGl0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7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USxVQUFXLE9BQU0sWUFBWTtBQUFBLGlCQUNyQyxRQUFRLFVBQVcsT0FBTSxZQUFZO0FBQUEsaUJBQ3JDLFFBQVEsV0FBWSxPQUFNLGFBQWE7QUFBQSxNQUNsRDtBQUFBLElBQ0YsQ0FBQztBQUVELFVBQU0sT0FBTyxJQUFJLGVBQUFBLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFdBQVc7QUFBQSxRQUNULFVBQVUsQ0FBQyxNQUFtQjtBQUM1Qix5Q0FBK0IsQ0FBQztBQUNoQyxnQkFBTSxTQUFTLEVBQUU7QUFDakIsY0FBSSxRQUFRO0FBQ1YsbUJBQU8saUJBQWlCLG9CQUFvQixDQUFDLE9BQU87QUFDbEQsaUJBQUcsZUFBZTtBQUFBLFlBQ3BCLENBQUM7QUFBQSxVQUNIO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLE1BQU0saUJBQWlCO0FBQUEsTUFDaEM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQU0sVUFBVSxNQUFRO0FBQzlCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxRQUFRLEVBQUU7QUFBQSxRQUNsQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVUsSUFBSTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxVQUFVLEtBQUs7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsV0FBVyxTQUFrQixjQUFjLE1BQU07QUFDL0MsbUJBQVcsU0FBUyxXQUFXO0FBQUEsTUFDakM7QUFBQSxNQUNBLG1CQUFtQjtBQUNqQixjQUFNLGdCQUFnQjtBQUFBLE1BQ3hCO0FBQUEsTUFDQSxxQkFBcUI7QUFDbkIsY0FBTSx3QkFBd0I7QUFBQSxNQUNoQztBQUFBLE1BQ0Esb0JBQW9CO0FBQ2xCLGNBQU0sa0JBQWtCO0FBQUEsTUFDMUI7QUFBQSxJQUNGO0FBRUEsT0FBRyxVQUFVLEtBQUs7QUFDbEIsU0FBSztBQUFBLEVBQ1A7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
