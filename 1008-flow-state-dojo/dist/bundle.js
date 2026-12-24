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

  // src/audio.ts
  var SFX_TRACKS = {
    bgm: "assets/audio/dojo_flow_bgm.mp3",
    click: "assets/audio/sfx_click.wav",
    flowEntry: "assets/audio/sfx_flow_entry.wav",
    growthSpark: "assets/audio/sfx_growth_spark.wav",
    setback: "assets/audio/sfx_setback.wav",
    puzzleOk: "assets/audio/sfx_puzzle_ok.wav",
    tool: "assets/audio/sfx_tool.wav",
    stageClear: "assets/audio/sfx_stage_clear.wav"
  };
  var DojoAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "flow_dojo_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load(SFX_TRACKS);
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 650 });
      }
    }
    play(key, rate = 1) {
      this.mgr.unlock();
      this.mgr.playSfx(key, { rate, jitter: 0.03 });
    }
    toggleMute() {
      this.mgr.unlock();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var dojoAudio = new DojoAudio();

  // src/data.ts
  var FLOW_HALF_WIDTH_BASE = 14;
  var STUDY_TOOLS = [
    {
      id: "error_log",
      name: "Error-Log Journal",
      shortLabel: "Error Log",
      icon: "\u{1F4D3}",
      realWorldTip: 'In real classes, keeping a 2-line "Mistake Notebook" turns test errors into your fastest study guide.',
      effectSummary: "Next setback converts frustration into +10 Skill & +12 Grit!",
      unlockStage: 1,
      maxUsesPerStage: 2
    },
    {
      id: "flashcards",
      name: "Spaced-Repetition Cards",
      shortLabel: "Flashcards",
      icon: "\u{1F5C2}\uFE0F",
      realWorldTip: "Reviewing tough ideas right before you forget them (1 day, 3 days, 7 days) builds lasting memory.",
      effectSummary: "Widens the Flow Channel (+8 buffer) for the next 2 puzzles.",
      unlockStage: 2,
      maxUsesPerStage: 2
    },
    {
      id: "focus_timer",
      name: "Deliberate-Practice Timer",
      shortLabel: "Focus Timer",
      icon: "\u23F1\uFE0F",
      realWorldTip: "A 15-minute distraction-free sprint targeting one weak skill beats 2 hours of passive rereading.",
      effectSummary: "Next puzzle solved in Flow awards 2\xD7 Score & +8 bonus Skill!",
      unlockStage: 2,
      maxUsesPerStage: 2
    },
    {
      id: "peer_study",
      name: "Peer-Study Prompt",
      shortLabel: "Peer Study",
      icon: "\u{1F91D}",
      realWorldTip: "Explaining a tricky step out loud to a classmate reveals hidden gaps and boosts confidence.",
      effectSummary: "Reveals a strategy hint on the puzzle & boosts Self-Efficacy +10.",
      unlockStage: 3,
      maxUsesPerStage: 2
    }
  ];
  var LEARNERS = [
    {
      id: "maya",
      name: "Maya",
      grade: "Grade 5",
      subject: "Pattern Sequences",
      portraitIndex: 0,
      accentColor: "#22d3ee",
      startSkill: 28,
      startChallenge: 10,
      targetSkill: 54,
      targetFlowStreak: 2,
      mindsetSummary: "Cautious \u2014 worries that making a mistake means she is not smart.",
      introQuote: "I usually pick the easiest problems so I never get one wrong...",
      introConceptIds: ["flow_channel"]
    },
    {
      id: "leo",
      name: "Leo",
      grade: "Grade 7",
      subject: "Number & Logic Grids",
      portraitIndex: 1,
      accentColor: "#f59e0b",
      startSkill: 36,
      startChallenge: 78,
      targetSkill: 64,
      targetFlowStreak: 2,
      mindsetSummary: "Overwhelmed \u2014 jumped straight into honors grids and feels stuck in Anxiety.",
      introQuote: "This grid is way too hard! Maybe I am just bad at logic.",
      unlocksTool: "error_log",
      introConceptIds: ["anxiety_zone", "error_log_concept"]
    },
    {
      id: "priya",
      name: "Priya",
      grade: "Grade 9",
      subject: "Deduction Riddles",
      portraitIndex: 2,
      accentColor: "#fb7185",
      startSkill: 64,
      startChallenge: 26,
      targetSkill: 84,
      targetFlowStreak: 3,
      mindsetSummary: 'Bored & Playing Safe \u2014 praised for "natural talent", avoids hard challenges.',
      introQuote: "Everyone says I am naturally smart, so I stick to drills I can ace fast.",
      unlocksTool: "flashcards",
      introConceptIds: ["boredom_trap", "spaced_practice_concept"]
    },
    {
      id: "marcus",
      name: "Marcus",
      grade: "Grade 11",
      subject: "Algorithmic Reasoning",
      portraitIndex: 3,
      accentColor: "#818cf8",
      startSkill: 72,
      startChallenge: 94,
      targetSkill: 96,
      targetFlowStreak: 3,
      mindsetSummary: "Exam Pressure \u2014 strong skills, but high stakes trigger self-doubt.",
      introQuote: "Finals are next week and every mistake makes me freeze up.",
      unlocksTool: "peer_study",
      introConceptIds: ["self_efficacy"]
    }
  ];
  var CONCEPTS = {
    flow_channel: {
      id: "flow_channel",
      badge: "PSYCHOLOGY CONCEPT",
      title: "The Csikszentmihalyi Flow Channel",
      plainDefinition: "Flow State is the sweet spot where a challenge is just hard enough to stretch your brain, without being so hard that you panic.",
      whyItMatters: "When Challenge matches Skill along the glowing diagonal band, learners stay deeply focused, enjoy the work, and grow fastest.",
      realLifeExample: "Like a video game level that makes you concentrate and retry\u2014not too boring, not impossible!"
    },
    fixed_vs_growth: {
      id: "fixed_vs_growth",
      badge: "MINDSET ATTRIBUTION",
      title: "Fixed vs. Growth Praise",
      plainDefinition: 'Fixed praise applauds being "naturally smart." Growth praise applauds strategy, effort, and learning from mistakes.',
      whyItMatters: 'Kids praised for "being smart" often avoid hard challenges so they will not look dumb. Process praise builds courage to tackle tough problems.',
      realLifeExample: 'Say: "Your step-by-step chart helped you crack that!" instead of "You are just a genius!"'
    },
    anxiety_zone: {
      id: "anxiety_zone",
      badge: "FLOW GRAPH ZONE",
      title: "The Anxiety / Frustration Zone",
      plainDefinition: "When Challenge sits far above current Skill (top-left of the graph), the brain feels overloaded and stressed.",
      whyItMatters: "Instead of quitting, a great coach lowers the step size temporarily\u2014breaking a giant task into a manageable sub-goal inside Flow.",
      realLifeExample: "If a 20-step algebra problem feels overwhelming, practice one 3-step piece first, then scale back up."
    },
    error_log_concept: {
      id: "error_log_concept",
      badge: "REAL-WORLD TOOL UNLOCKED",
      title: "Error-Log Journal",
      plainDefinition: "An Error-Log Journal is a notebook where you write down a mistake, why it happened, and the fix for next time.",
      whyItMatters: "Mistakes are not failures\u2014they are data! Turning an error into a rule rewires your brain faster than getting easy questions right.",
      realLifeExample: "Activate the Error Log before a tough puzzle to convert a setback into bonus Skill & Grit."
    },
    boredom_trap: {
      id: "boredom_trap",
      badge: "FLOW GRAPH ZONE",
      title: "The Boredom / Apathy Trap",
      plainDefinition: "When Skill is much higher than Challenge (bottom-right of the graph), learners coast on autopilot and stop growing.",
      whyItMatters: 'Students who were praised for "being naturally smart" often hide in the Boredom Zone to protect their perfect score. Raising Challenge brings back excitement!',
      realLifeExample: "If homework feels effortless, add a twist: explain the proof in two different ways or try a stretch problem."
    },
    spaced_practice_concept: {
      id: "spaced_practice_concept",
      badge: "REAL-WORLD TOOLS UNLOCKED",
      title: "Spaced Repetition & Deliberate Practice",
      plainDefinition: "Spaced Repetition reviews ideas over expanding gaps of time. Deliberate Practice uses short, focused sprints on one specific skill.",
      whyItMatters: "Cramming fades fast, while spaced flashcards stabilize your Flow Channel and focused timers multiply every minute of effort.",
      realLifeExample: "Use Flashcards to widen the Flow Channel, and the Focus Timer for 2\xD7 mastery sparks!"
    },
    self_efficacy: {
      id: "self_efficacy",
      badge: "MOTIVATION SCIENCE",
      title: "Self-Efficacy & Peer Study",
      plainDefinition: 'Self-Efficacy is your belief that "I can figure this out with the right strategy." Peer Study means talking through problems with a partner.',
      whyItMatters: "High Self-Efficacy keeps learners calm under exam pressure. Explaining your thinking to a peer proves how much you already know.",
      realLifeExample: "Activate Peer Study during a tough riddle to unlock a strategy hint and boost confidence!"
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "welcome",
      title: "Welcome, Coach!",
      body: "This is the Flow Graph. X (horizontal) is Skill, and Y (vertical) is Challenge. Your goal is to steer Maya inside the glowing cyan-gold Flow Channel!",
      actionHint: "Click NEXT to see how Challenge works.",
      highlightTarget: "graph"
    },
    {
      id: "adjust_challenge",
      title: "Step 1: Balance Challenge & Skill",
      body: "Maya starts slightly below Flow. Use the Challenge slider (or + button, or drag on the graph) to raise Challenge to around 24\u201332 so she glows inside the Flow Channel.",
      actionHint: "Move Maya into the glowing FLOW ZONE!",
      highlightTarget: "challenge"
    },
    {
      id: "launch_puzzle",
      title: "Step 2: Coach Through a Puzzle",
      body: 'Awesome! Maya is in Flow State\u2014notice the cyan-gold aura. Now click "Start Logic Puzzle" to practice together and build Skill & Combo Sparks.',
      actionHint: 'Click "Start Logic Puzzle" to begin!',
      highlightTarget: "launch"
    }
  ];
  var PUZZLES = [
    // ================= TIER 1 (Challenge 0–39) =================
    {
      id: "t1_seq1",
      tier: 1,
      category: "Pattern Sequence",
      prompt: "What number comes next in this steady-growth sequence?",
      visualDisplay: "3   \u2192   6   \u2192   9   \u2192   12   \u2192   ?",
      choices: ["14", "15", "16", "18"],
      correctIndex: 1,
      hint: "Count the jump between each pair of numbers\u2014it adds the same amount every step.",
      explanation: "Each step adds +3, so 12 + 3 = 15."
    },
    {
      id: "t1_seq2",
      tier: 1,
      category: "Pattern Sequence",
      prompt: "Spot the doubling rule! What fills the blank?",
      visualDisplay: "2   \u2192   4   \u2192   8   \u2192   16   \u2192   ?",
      choices: ["24", "30", "32", "36"],
      correctIndex: 2,
      hint: "Multiply each number by 2 to get the next one.",
      explanation: "Each step doubles: 16 \xD7 2 = 32."
    },
    {
      id: "t1_sym1",
      tier: 1,
      category: "Pattern Sequence",
      prompt: "Which symbol continues this repeating dojo tile pattern?",
      visualDisplay: "\u25B2   \u25CF   \u25CF   \u25B2   \u25CF   \u25CF   \u25B2   ?",
      choices: ["\u25B2", "\u25CF", "\u25A0", "\u25C6"],
      correctIndex: 1,
      hint: "Group the tiles into repeating sets of three: [\u25B2 \u25CF \u25CF].",
      explanation: "After \u25B2 comes \u25CF \u25CF, so the very next tile is \u25CF."
    },
    {
      id: "t1_rid1",
      tier: 1,
      category: "Deduction Riddle",
      prompt: "Three students finish a relay: Sam finished before Eli, and Ava finished before Sam. Who finished FIRST?",
      choices: ["Sam", "Eli", "Ava", "Tie"],
      correctIndex: 2,
      hint: "Write the order left-to-right: Ava \u2192 Sam \u2192 Eli.",
      explanation: "Since Ava was before Sam and Sam was before Eli, Ava finished first!"
    },
    {
      id: "t1_grid1",
      tier: 1,
      category: "Logic Grid",
      prompt: 'Each row in this mini grid adds up to 10. What number replaces "?"?',
      visualDisplay: "[ 4 | 6 ] = 10\n[ 7 | ? ] = 10",
      choices: ["2", "3", "4", "5"],
      correctIndex: 1,
      hint: "What number plus 7 equals 10?",
      explanation: '7 + 3 = 10, so "?" is 3.'
    },
    {
      id: "t1_alg1",
      tier: 1,
      category: "Algorithm Step",
      prompt: "A study robot follows: START at 5 \u2192 ADD 4 \u2192 MULTIPLY by 2. What is the final output?",
      visualDisplay: "5  \u2500\u2500(+4)\u2500\u2500\u25BA  ?  \u2500\u2500(\xD72)\u2500\u2500\u25BA  OUTPUT",
      choices: ["13", "14", "18", "20"],
      correctIndex: 2,
      hint: "Do the steps strictly in order: first 5 + 4, then double the result.",
      explanation: "5 + 4 = 9, and 9 \xD7 2 = 18."
    },
    {
      id: "t1_seq3",
      tier: 1,
      category: "Pattern Sequence",
      prompt: 'This countdown drops by the same amount each step. Find "?"!',
      visualDisplay: "25   \u2192   21   \u2192   17   \u2192   13   \u2192   ?",
      choices: ["8", "9", "10", "11"],
      correctIndex: 1,
      hint: "Subtract 4 at every arrow.",
      explanation: "13 \u2212 4 = 9."
    },
    {
      id: "t1_rid2",
      tier: 1,
      category: "Deduction Riddle",
      prompt: "Every square is a rectangle. Shape X is a square. Which statement MUST be true?",
      choices: [
        "Shape X is a triangle",
        "Shape X is a rectangle",
        "Shape X has 5 sides",
        "Shape X is a circle"
      ],
      correctIndex: 1,
      hint: "If ALL squares belong to the rectangle group, then any square is inside that group.",
      explanation: "Because every square is a rectangle, Shape X must be a rectangle."
    },
    // ================= TIER 2 (Challenge 40–69) =================
    {
      id: "t2_seq1",
      tier: 2,
      category: "Pattern Sequence",
      prompt: "Notice how the jump itself grows each time! What comes next?",
      visualDisplay: "2   \u2192   4   \u2192   7   \u2192   11   \u2192   16   \u2192   ?",
      choices: ["20", "21", "22", "24"],
      correctIndex: 2,
      hint: "Check the differences: +2, +3, +4, +5... what should the next jump be?",
      explanation: "The jumps increase by 1 each time (+2, +3, +4, +5, +6), so 16 + 6 = 22."
    },
    {
      id: "t2_grid1",
      tier: 2,
      category: "Logic Grid",
      prompt: 'Every row AND column in this 3\xD73 magic square sums to 15. Find "?"!',
      visualDisplay: "[ 8 | 1 | 6 ]\n[ 3 | 5 | ? ]\n[ 4 | 9 | 2 ]",
      choices: ["6", "7", "8", "9"],
      correctIndex: 1,
      hint: "Check the middle row: 3 + 5 + ? = 15 (and verify with the right column: 6 + ? + 2 = 15).",
      explanation: "3 + 5 = 8, and 15 \u2212 8 = 7. Also 6 + 7 + 2 = 15!"
    },
    {
      id: "t2_rid1",
      tier: 2,
      category: "Deduction Riddle",
      prompt: "Four lockers (1\u20134) hold Art, Math, Music, and Science. Math is in #1. Science is next to Math. Art is in #4. Where is Music?",
      choices: ["Locker #1", "Locker #2", "Locker #3", "Locker #4"],
      correctIndex: 2,
      hint: "Place Math in #1, then Science must be #2 (next to #1). Art is #4. Only one locker remains!",
      explanation: "#1 Math, #2 Science, #4 Art leaves Locker #3 for Music."
    },
    {
      id: "t2_seq2",
      tier: 2,
      category: "Pattern Sequence",
      prompt: 'Each number is the sum of the TWO numbers right before it (Fibonacci style). Find "?"!',
      visualDisplay: "1   \u2192   2   \u2192   3   \u2192   5   \u2192   8   \u2192   13   \u2192   ?",
      choices: ["18", "20", "21", "26"],
      correctIndex: 2,
      hint: "Add the last two visible numbers together: 8 + 13.",
      explanation: "8 + 13 = 21."
    },
    {
      id: "t2_alg1",
      tier: 2,
      category: "Algorithm Step",
      prompt: "Trace this rule: If a number is EVEN, divide by 2. If ODD, add 5. Start with 7 and apply the rule TWICE.",
      visualDisplay: "7  \u2500\u2500(Step 1)\u2500\u2500\u25BA  ?  \u2500\u2500(Step 2)\u2500\u2500\u25BA  RESULT",
      choices: ["6", "9", "12", "17"],
      correctIndex: 0,
      hint: "7 is odd, so Step 1 gives 7 + 5 = 12. Now 12 is even\u2014apply Step 2!",
      explanation: "Step 1: 7 + 5 = 12 (even). Step 2: 12 \xF7 2 = 6."
    },
    {
      id: "t2_grid2",
      tier: 2,
      category: "Logic Grid",
      prompt: 'Each row follows the same math rule from left to right. Find "?"!',
      visualDisplay: "[ 2 , 3 ] \u2192 7\n[ 4 , 5 ] \u2192 21\n[ 3 , 6 ] \u2192 ?",
      choices: ["18", "19", "20", "21"],
      correctIndex: 1,
      hint: "Try multiplying the two numbers in brackets, then check how close you are to the output.",
      explanation: "Rule is (A \xD7 B) + 1: (2\xD73)+1=7, (4\xD75)+1=21, so (3\xD76)+1 = 19."
    },
    {
      id: "t2_rid2",
      tier: 2,
      category: "Deduction Riddle",
      prompt: "If it rains, the track team practices indoors. Today the track team is NOT practicing indoors. What can we logically conclude?",
      choices: [
        "It is definitely raining",
        "It is NOT raining",
        "The track team quit",
        "It will rain tomorrow"
      ],
      correctIndex: 1,
      hint: "Think contrapositive: if rain ALWAYS forces indoor practice, could it be raining right now?",
      explanation: "If it were raining, they would be indoors. Since they are not indoors, it is NOT raining."
    },
    {
      id: "t2_seq3",
      tier: 2,
      category: "Pattern Sequence",
      prompt: "This sequence alternates between two operations: \xD72, then \u22121. What comes next?",
      visualDisplay: "3   \u2192   6   \u2192   5   \u2192   10   \u2192   9   \u2192   ?",
      choices: ["8", "17", "18", "19"],
      correctIndex: 2,
      hint: "Check the pattern: 3\xD72=6, 6\u22121=5, 5\xD72=10, 10\u22121=9. Next is \xD72!",
      explanation: "9 \xD7 2 = 18."
    },
    // ================= TIER 3 (Challenge 70–100) =================
    {
      id: "t3_seq1",
      tier: 3,
      category: "Pattern Sequence",
      prompt: 'Spot the hidden squares! What number belongs at "?"?',
      visualDisplay: "2   \u2192   5   \u2192   10   \u2192   17   \u2192   26   \u2192   ?",
      choices: ["35", "36", "37", "39"],
      correctIndex: 2,
      hint: "Compare each term to n\xB2 (1, 4, 9, 16, 25...)\u2014or check the odd jumps +3, +5, +7, +9...",
      explanation: "Formula is n\xB2 + 1 (or add +11 to 26): 6\xB2 + 1 = 37."
    },
    {
      id: "t3_rid1",
      tier: 3,
      category: "Deduction Riddle",
      prompt: "Three boxes are ALL mislabeled: [Apples], [Oranges], [Mixed]. You pull ONE apple from the box labeled [Mixed]. What is inside the box labeled [Oranges]?",
      choices: ["Oranges only", "Apples only", "Mixed", "Empty"],
      correctIndex: 2,
      hint: "Since [Mixed] is wrong and has an apple, it MUST be Apples only. Now [Oranges] cannot be Oranges AND cannot be Apples!",
      explanation: "[Mixed] = Apples only. [Oranges] cannot hold Oranges or Apples, so it MUST hold Mixed!"
    },
    {
      id: "t3_alg1",
      tier: 3,
      category: "Algorithm Step",
      prompt: "A binary gate outputs TRUE only when (A AND B) OR (NOT C) is TRUE. If A=FALSE, B=TRUE, C=FALSE, what is the output?",
      visualDisplay: "OUT = (A \u2227 B) \u2228 (\xACC)\nA=0, B=1, C=0",
      choices: ["TRUE (1)", "FALSE (0)", "Depends on A", "Undefined"],
      correctIndex: 0,
      hint: "Evaluate each half: (A AND B) is FALSE, but what is (NOT C) when C is FALSE?",
      explanation: "A \u2227 B = FALSE, \xACC = TRUE. FALSE OR TRUE = TRUE (1)."
    },
    {
      id: "t3_grid1",
      tier: 3,
      category: "Logic Grid",
      prompt: 'Each row combines the 3 left numbers to make the right number. Find "?"!',
      visualDisplay: "[ 2 , 5 , 3 ] \u2192 13\n[ 4 , 3 , 2 ] \u2192 14\n[ 5 , 4 , 6 ] \u2192 ?",
      choices: ["24", "26", "28", "30"],
      correctIndex: 1,
      hint: "Multiply the first two numbers, then add the third: (A \xD7 B) + C.",
      explanation: "(2\xD75)+3=13, (4\xD73)+2=14, so (5\xD74)+6 = 26."
    },
    {
      id: "t3_rid2",
      tier: 3,
      category: "Deduction Riddle",
      prompt: 'In a study club, exactly ONE student solved the bonus proof. Kai says "Lin did it." Lin says "Omar did it." Omar says "Lin is lying." Only ONE statement is true. Who solved it?',
      choices: ["Kai", "Lin", "Omar", "No one"],
      correctIndex: 0,
      hint: "Test each culprit! If Kai solved it, Kai=False, Lin=False, Omar=True (exactly 1 true!).",
      explanation: 'If Kai solved it, only Omar ("Lin is lying") tells the truth\u2014matching the rule!'
    },
    {
      id: "t3_alg2",
      tier: 3,
      category: "Algorithm Step",
      prompt: "A loop runs: total = 1. For k = 1 to 4: total = total + k \xD7 2. What is total at the end?",
      visualDisplay: "total = 1\nfor k in [1, 2, 3, 4]: total += 2k",
      choices: ["17", "19", "21", "25"],
      correctIndex: 2,
      hint: "Add 2 + 4 + 6 + 8 to the starting value of 1.",
      explanation: "1 + 2 + 4 + 6 + 8 = 21."
    },
    {
      id: "t3_seq2",
      tier: 3,
      category: "Pattern Sequence",
      prompt: "Find the missing value in this two-layer pattern:",
      visualDisplay: "1   \u2192   4   \u2192   10   \u2192   22   \u2192   46   \u2192   ?",
      choices: ["88", "92", "94", "96"],
      correctIndex: 2,
      hint: "Check the rule \xD72 + 2 on each step (1\xD72+2=4, 4\xD72+2=10...).",
      explanation: "Each step is (previous \xD7 2) + 2, so 46 \xD7 2 + 2 = 94."
    },
    {
      id: "t3_rid3",
      tier: 3,
      category: "Deduction Riddle",
      prompt: "A snail climbs a 10m dojo wall: +3m each day, slips \u22122m each night. On which day does it FIRST reach the top (10m)?",
      choices: ["Day 8", "Day 9", "Day 10", "Day 11"],
      correctIndex: 0,
      hint: "After 7 full day+night cycles, it is at 7m. What happens on Day 8 BEFORE nightfall?",
      explanation: "At the end of Day 7 it is at 7m. On Day 8 it climbs +3m to 10m and reaches the top!"
    }
  ];
  var SETBACK_SCENARIOS = [
    {
      id: "sb_error_freeze",
      learnerThought: '"Ugh, I got it wrong! Everyone else gets this faster than me."',
      context: "Your learner hit a tough step and feels discouraged. Choose your coaching response:",
      options: [
        {
          id: "g1",
          text: `"Mistakes show your brain is building new connections. Let's trace the step that tripped you up!"`,
          mindsetType: "growth",
          tag: "Process Praise",
          skillDelta: 7,
          challengeDelta: 0,
          gritDelta: 14,
          efficacyDelta: 12,
          takeaway: "Growth Attribution: Treating errors as brain-building feedback boosts Grit and keeps learners climbing!"
        },
        {
          id: "ft1",
          text: `"Don't worry, you're naturally smart! Let's drop to an easy drill so you feel confident again."`,
          mindsetType: "fixed_trait",
          tag: "Trait Praise",
          skillDelta: -2,
          challengeDelta: -18,
          gritDelta: -10,
          efficacyDelta: -6,
          takeaway: 'Fixed Trait Trap: Praising "natural smarts" makes learners fear hard problems and retreat into Boredom.'
        },
        {
          id: "fd1",
          text: `"Some people just aren't wired for logic puzzles\u2014maybe skip this subject."`,
          mindsetType: "fixed_deficit",
          tag: "Fixed Label",
          skillDelta: -4,
          challengeDelta: 8,
          gritDelta: -16,
          efficacyDelta: -15,
          takeaway: "Fixed Deficit: Labeling ability as permanent crushes Self-Efficacy and spikes Anxiety."
        }
      ]
    },
    {
      id: "sb_strategy_wall",
      learnerThought: `"My first strategy didn't work at all. I'm totally stuck!"`,
      context: "A simulated setback during a tricky puzzle. How do you coach them?",
      options: [
        {
          id: "g2",
          text: '"Awesome\u2014you just ruled out one path! What different strategy or diagram could we try next?"',
          mindsetType: "growth",
          tag: "Strategy Shift",
          skillDelta: 8,
          challengeDelta: 0,
          gritDelta: 15,
          efficacyDelta: 11,
          takeaway: "Deliberate Practice: Celebrating strategy pivots teaches learners that getting stuck is part of mastery."
        },
        {
          id: "ft2",
          text: `"You're a genius when it's easy\u2014just trust your gut and guess quickly!"`,
          mindsetType: "fixed_trait",
          tag: "Trait Praise",
          skillDelta: -1,
          challengeDelta: -14,
          gritDelta: -9,
          efficacyDelta: -5,
          takeaway: 'Fixed Praise: Telling kids to rely on "genius instincts" discourages methodical problem-solving.'
        },
        {
          id: "fd2",
          text: `"If you don't see it immediately, you probably aren't ready for this grade level."`,
          mindsetType: "fixed_deficit",
          tag: "Fixed Label",
          skillDelta: -3,
          challengeDelta: 10,
          gritDelta: -15,
          efficacyDelta: -14,
          takeaway: "Fixed Mindset: Equating speed with intelligence triggers panic and avoidance."
        }
      ]
    },
    {
      id: "sb_compare_peers",
      learnerThought: '"My friend solved this in ten seconds. I feel dumb taking so long."',
      context: "Social comparison is shaking their confidence. Pick the best coaching prompt:",
      options: [
        {
          id: "g3",
          text: `"Deep learning isn't a race\u2014compare yourself to yesterday's you. Look how far your Skill grew!"`,
          mindsetType: "growth",
          tag: "Growth Focus",
          skillDelta: 6,
          challengeDelta: 0,
          gritDelta: 14,
          efficacyDelta: 14,
          takeaway: "Intrinsic Motivation: Focusing on personal progress instead of status keeps Flow sustainable."
        },
        {
          id: "ft3",
          text: `"You're just as naturally gifted as them\u2014let's pick a puzzle you already know to prove it."`,
          mindsetType: "fixed_trait",
          tag: "Trait Praise",
          skillDelta: -2,
          challengeDelta: -16,
          gritDelta: -11,
          efficacyDelta: -7,
          takeaway: "Performance Trap: Proving you look smart by picking easy tasks blocks real growth."
        },
        {
          id: "fd3",
          text: `"Well, some classmates just have a natural math brain and others don't."`,
          mindsetType: "fixed_deficit",
          tag: "Fixed Label",
          skillDelta: -4,
          challengeDelta: 9,
          gritDelta: -15,
          efficacyDelta: -16,
          takeaway: 'Fixed Attribution: The "math brain" myth lowers motivation and grit across K\u201312 classrooms.'
        }
      ]
    },
    {
      id: "sb_almost_there",
      learnerThought: '"I almost had it, then missed the last step! What a waste of time."',
      context: "A near-miss setback! Guide their attribution:",
      options: [
        {
          id: "g4",
          text: `"You nailed the first three steps! That 'almost' means you're right on the edge of mastery\u2014not there YET."`,
          mindsetType: "growth",
          tag: "Power of YET",
          skillDelta: 8,
          challengeDelta: 0,
          gritDelta: 16,
          efficacyDelta: 13,
          takeaway: 'The Power of "Yet": Highlighting specific progress turns near-misses into fuel for the next attempt.'
        },
        {
          id: "ft4",
          text: `"Smart students shouldn't miss the final step\u2014be more careful so you keep your perfect streak."`,
          mindsetType: "fixed_trait",
          tag: "Perfectionism",
          skillDelta: -2,
          challengeDelta: 12,
          gritDelta: -10,
          efficacyDelta: -10,
          takeaway: "Perfectionism Pressure: Linking self-worth to flawless scores pushes learners straight into Anxiety."
        },
        {
          id: "fd4",
          text: '"Guess this topic is just above your natural ceiling."',
          mindsetType: "fixed_deficit",
          tag: "Fixed Label",
          skillDelta: -4,
          challengeDelta: 10,
          gritDelta: -14,
          efficacyDelta: -15,
          takeaway: "Fixed Ceiling Myth: Skills are elastic\u2014deliberate practice raises what feels possible every week."
        }
      ]
    }
  ];

  // src/graphCanvas.ts
  var FlowGraphCanvas = class {
    canvas;
    ctx;
    width = 600;
    height = 480;
    dpr = 1;
    portraitSheet = null;
    portraitLoaded = false;
    // Smooth spring-interpolated display coordinates (0..100)
    dispSkill = 24;
    dispChallenge = 16;
    time = 0;
    sparks = [];
    floatTexts = [];
    // Graph plot area in CSS pixels
    plot = { left: 56, top: 28, width: 480, height: 380 };
    dragging = false;
    onChallengeDrag = null;
    constructor(canvas, onChallengeDrag) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.onChallengeDrag = onChallengeDrag ?? null;
      const img = new Image();
      img.src = "assets/sprites/learners_sheet_4x1.png";
      img.onload = () => {
        this.portraitSheet = img;
        this.portraitLoaded = true;
      };
      this.bindPointer();
      this.resize();
      if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
        const ro = new ResizeObserver(() => this.resize());
        ro.observe(this.canvas.parentElement);
      }
    }
    bindPointer() {
      const updateFromClient = (clientX, clientY) => {
        if (!this.onChallengeDrag) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        if (x >= this.plot.left - 14 && x <= this.plot.left + this.plot.width + 14 && y >= this.plot.top - 14 && y <= this.plot.top + this.plot.height + 14) {
          const normY = 1 - (y - this.plot.top) / this.plot.height;
          const clamped = Math.round(Math.max(5, Math.min(98, normY * 100)));
          this.onChallengeDrag(clamped);
        }
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.canvas.setPointerCapture?.(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        updateFromClient(e.clientX, e.clientY);
      });
      const endDrag = () => {
        this.dragging = false;
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    resize() {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(105, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      const compact = w < 380 || h < 260;
      const padLeft = compact ? 42 : 56;
      const padRight = compact ? 16 : 24;
      const padTop = compact ? 20 : 28;
      const padBottom = compact ? 38 : 48;
      this.plot = {
        left: padLeft,
        top: padTop,
        width: Math.max(120, w - padLeft - padRight),
        height: Math.max(100, h - padTop - padBottom)
      };
    }
    snapTo(skill, challenge) {
      this.dispSkill = skill;
      this.dispChallenge = challenge;
    }
    toPixel(skill, challenge) {
      return {
        x: this.plot.left + skill / 100 * this.plot.width,
        y: this.plot.top + (1 - challenge / 100) * this.plot.height
      };
    }
    emitBurst(skill, challenge, color, count = 20, label) {
      const pt = this.toPixel(skill, challenge);
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.45;
        const speed = 42 + Math.random() * 125;
        this.sparks.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.5,
          size: 2.2 + Math.random() * 3.4,
          color,
          glow: true
        });
      }
      if (label) {
        this.floatTexts.push({
          x: pt.x,
          y: pt.y - 26,
          vy: -36,
          text: label,
          color,
          life: 0,
          maxLife: 1.45
        });
      }
    }
    step(dt, snap) {
      this.time += dt;
      const targetS = snap.ambientMode ? 50 + Math.sin(this.time * 0.55) * 30 : snap.skill;
      const targetC = snap.ambientMode ? targetS + Math.sin(this.time * 1.3) * 7 : snap.challenge;
      const ease = Math.min(1, dt * 8.5);
      this.dispSkill += (targetS - this.dispSkill) * ease;
      this.dispChallenge += (targetC - this.dispChallenge) * ease;
      if ((snap.ambientMode || snap.zone === "flow") && Math.random() < dt * (snap.ambientMode ? 10 : 7 + snap.flowStreak * 3)) {
        const pt = this.toPixel(this.dispSkill, this.dispChallenge);
        const col = Math.random() < 0.55 ? "#22d3ee" : "#fbbf24";
        this.sparks.push({
          x: pt.x + (Math.random() - 0.5) * 18,
          y: pt.y + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 28,
          vy: -18 - Math.random() * 32,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.6,
          size: 1.8 + Math.random() * 2.6,
          color: col,
          glow: true
        });
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const f = this.floatTexts[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          this.floatTexts.splice(i, 1);
          continue;
        }
        f.y += f.vy * dt;
        f.vy *= 0.94;
      }
    }
    render(snap) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);
      const { left, top, width: pw, height: ph } = this.plot;
      const compact = this.width < 380 || this.height < 260;
      ctx.fillStyle = "rgba(13, 21, 35, 0.86)";
      this.roundRect(ctx, left, top, pw, ph, 12);
      ctx.fill();
      ctx.save();
      this.roundRect(ctx, left, top, pw, ph, 12);
      ctx.clip();
      const bw = snap.flowHalfWidth;
      const pTopLeft = this.toPixel(0, 100);
      const pUpperLeft = this.toPixel(0, bw);
      const pUpperTop = this.toPixel(100 - bw, 100);
      const anxGrad = ctx.createLinearGradient(left, top, left + pw * 0.6, top + ph * 0.6);
      anxGrad.addColorStop(0, "rgba(244, 63, 94, 0.24)");
      anxGrad.addColorStop(1, "rgba(244, 63, 94, 0.04)");
      ctx.fillStyle = anxGrad;
      ctx.beginPath();
      ctx.moveTo(pTopLeft.x, pTopLeft.y);
      ctx.lineTo(pUpperTop.x, pUpperTop.y);
      ctx.lineTo(pUpperLeft.x, pUpperLeft.y);
      ctx.closePath();
      ctx.fill();
      const pBotRight = this.toPixel(100, 0);
      const pLowerBot = this.toPixel(bw, 0);
      const pLowerRight = this.toPixel(100, 100 - bw);
      const borGrad = ctx.createLinearGradient(left + pw, top + ph, left + pw * 0.4, top + ph * 0.4);
      borGrad.addColorStop(0, "rgba(148, 163, 184, 0.22)");
      borGrad.addColorStop(1, "rgba(148, 163, 184, 0.04)");
      ctx.fillStyle = borGrad;
      ctx.beginPath();
      ctx.moveTo(pBotRight.x, pBotRight.y);
      ctx.lineTo(pLowerBot.x, pLowerBot.y);
      ctx.lineTo(pLowerRight.x, pLowerRight.y);
      ctx.closePath();
      ctx.fill();
      const p00 = this.toPixel(0, 0);
      const p11 = this.toPixel(100, 100);
      const flowGrad = ctx.createLinearGradient(p00.x, p00.y, p11.x, p11.y);
      const pulse = 0.85 + Math.sin(this.time * 2.6) * 0.15;
      flowGrad.addColorStop(0, `rgba(34, 211, 238, ${0.18 * pulse})`);
      flowGrad.addColorStop(0.5, `rgba(56, 189, 248, ${0.24 * pulse})`);
      flowGrad.addColorStop(1, `rgba(251, 191, 36, ${0.28 * pulse})`);
      ctx.fillStyle = flowGrad;
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(pUpperLeft.x, pUpperLeft.y);
      ctx.lineTo(pUpperTop.x, pUpperTop.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(pLowerRight.x, pLowerRight.y);
      ctx.lineTo(pLowerBot.x, pLowerBot.y);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(34, 211, 238, 0.72)";
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(pUpperLeft.x, pUpperLeft.y);
      ctx.lineTo(pUpperTop.x, pUpperTop.y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(pLowerBot.x, pLowerBot.y);
      ctx.lineTo(pLowerRight.x, pLowerRight.y);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -this.time * 24;
      ctx.strokeStyle = "rgba(254, 243, 199, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      for (let v = 20; v <= 80; v += 20) {
        const gx = left + v / 100 * pw;
        const gy = top + (1 - v / 100) * ph;
        ctx.beginPath();
        ctx.moveTo(gx, top);
        ctx.lineTo(gx, top + ph);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(left, gy);
        ctx.lineTo(left + pw, gy);
        ctx.stroke();
      }
      const labelFont = compact ? '700 10px "ChakraPetch", sans-serif' : '700 12px "ChakraPetch", sans-serif';
      ctx.font = labelFont;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(253, 164, 175, 0.88)";
      ctx.fillText("ANXIETY / FRUSTRATION", left + 12, top + 10);
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = "rgba(203, 213, 225, 0.78)";
      ctx.fillText("BOREDOM / APATHY", left + pw - 12, top + ph - 10);
      ctx.save();
      const mid = this.toPixel(52, 52);
      const angle = Math.atan2(-ph, pw);
      ctx.translate(mid.x, mid.y);
      ctx.rotate(angle);
      ctx.font = compact ? '700 11px "ChakraPetch", sans-serif' : '700 13px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(224, 242, 254, 0.78)";
      ctx.fillText("\u2726  FLOW CHANNEL  \u2726", 0, 0);
      ctx.restore();
      if (!snap.ambientMode) {
        const targetPt = this.toPixel(snap.targetSkill, snap.targetSkill);
        const tPulse = 1 + Math.sin(this.time * 3.4) * 0.12;
        ctx.save();
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2;
        ctx.shadowColor = "#fbbf24";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(targetPt.x, targetPt.y, (compact ? 11 : 14) * tPulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(251, 191, 36, 0.2)";
        ctx.fill();
        ctx.font = compact ? '700 9px "ChakraPetch", sans-serif' : '700 10px "ChakraPetch", sans-serif';
        ctx.fillStyle = "#fde68a";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.shadowBlur = 0;
        ctx.fillText(`GOAL ${snap.targetSkill}`, targetPt.x, targetPt.y - (compact ? 14 : 18));
        ctx.restore();
      }
      if (!snap.ambientMode && snap.trail.length > 0) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = 0; i < snap.trail.length; i++) {
          const pt = this.toPixel(snap.trail[i].skill, snap.trail[i].challenge);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        const curPt2 = this.toPixel(this.dispSkill, this.dispChallenge);
        ctx.lineTo(curPt2.x, curPt2.y);
        ctx.strokeStyle = "rgba(34, 211, 238, 0.55)";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 8;
        ctx.stroke();
        for (let i = 0; i < snap.trail.length; i++) {
          const tp = snap.trail[i];
          const pt = this.toPixel(tp.skill, tp.challenge);
          ctx.fillStyle = tp.zone === "flow" ? "#fbbf24" : tp.zone === "anxiety" ? "#fb7185" : "#94a3b8";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      const curPt = this.toPixel(this.dispSkill, this.dispChallenge);
      if (!snap.ambientMode) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(226, 232, 240, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, curPt.y);
        ctx.lineTo(curPt.x, curPt.y);
        ctx.lineTo(curPt.x, top + ph);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.sparks) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.glow) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const auraColor = snap.ambientMode || snap.zone === "flow" ? "#22d3ee" : snap.zone === "anxiety" ? "#fb7185" : "#94a3b8";
      const tokenR = compact ? 15 : 20;
      ctx.save();
      const ringPulse = 1 + Math.sin(this.time * 4.5) * 0.14;
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = snap.zone === "flow" ? 3 : 2;
      ctx.shadowColor = auraColor;
      ctx.shadowBlur = snap.zone === "flow" ? 16 : 8;
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, (tokenR + 4) * ringPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, tokenR, 0, Math.PI * 2);
      ctx.fill();
      if (!snap.ambientMode && this.portraitLoaded && this.portraitSheet) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(curPt.x, curPt.y, tokenR - 1.5, 0, Math.PI * 2);
        ctx.clip();
        const sx = snap.portraitIndex * 256;
        ctx.drawImage(
          this.portraitSheet,
          sx,
          0,
          256,
          256,
          curPt.x - tokenR,
          curPt.y - tokenR,
          tokenR * 2,
          tokenR * 2
        );
        ctx.restore();
      } else {
        const orbGrad = ctx.createRadialGradient(curPt.x - 4, curPt.y - 4, 2, curPt.x, curPt.y, tokenR);
        orbGrad.addColorStop(0, "#fef3c7");
        orbGrad.addColorStop(0.55, "#22d3ee");
        orbGrad.addColorStop(1, "#0284c7");
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(curPt.x, curPt.y, tokenR - 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = snap.zone === "flow" ? "#fbbf24" : auraColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, tokenR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      for (const f of this.floatTexts) {
        const alpha = Math.max(0, 1 - f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = compact ? '700 11px "ChakraPetch", sans-serif' : '700 13px "ChakraPetch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#090f1a";
        ctx.fillText(f.text, f.x + 1, f.y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
      ctx.restore();
      ctx.save();
      this.roundRect(ctx, left, top, pw, ph, 12);
      ctx.strokeStyle = snap.highlightGraph ? "#fbbf24" : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = snap.highlightGraph ? 2.5 : 1.5;
      if (snap.highlightGraph) {
        ctx.shadowColor = "#fbbf24";
        ctx.shadowBlur = 12;
      }
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = compact ? '600 9px "ChakraPetch", sans-serif' : '600 11px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let v = 0; v <= 100; v += 20) {
        const gx = left + v / 100 * pw;
        ctx.fillText(String(v), gx, top + ph + 6);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let v = 0; v <= 100; v += 20) {
        const gy = top + (1 - v / 100) * ph;
        ctx.fillText(String(v), left - 8, gy);
      }
      ctx.fillStyle = "#38bdf8";
      ctx.font = compact ? '700 10px "ChakraPetch", sans-serif' : '700 12px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("SKILL LEVEL (0\u2013100)  \u2192", left + pw / 2, this.height - 4);
      ctx.save();
      ctx.translate(14, top + ph / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#fbbf24";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CHALLENGE LEVEL (0\u2013100)  \u2192", 0, 0);
      ctx.restore();
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    completedStages: [],
    seenConcepts: [],
    tutorialDone: false
  };
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function shuffle(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  var FlowStateDojoApp = class {
    graph;
    saveData = { ...DEFAULT_SAVE };
    // Core game state
    screen = "title";
    phase = "coaching";
    stageIndex = 0;
    score = 0;
    lives = 3;
    // Grit / Resilience hearts
    skill = 24;
    challenge = 16;
    grit = 60;
    efficacy = 60;
    flowStreak = 0;
    bestRunStreak = 0;
    puzzlesSolved = 0;
    stagePuzzlesAttempted = 0;
    usedPuzzleIds = /* @__PURE__ */ new Set();
    usedSetbackIdx = 0;
    trail = [];
    // Study tools state
    toolUsesLeft = {
      error_log: 2,
      flashcards: 2,
      focus_timer: 2,
      peer_study: 2
    };
    activeErrorLog = false;
    flashcardsTurns = 0;
    activeFocusTimer = false;
    activePeerHint = false;
    // Current puzzle / setback / feedback
    currentPuzzle = null;
    currentSetback = null;
    shuffledFeedbackOptions = [];
    lastFeedbackTitle = "";
    lastFeedbackBody = "";
    lastFeedbackGood = true;
    lastFeedbackSub = "";
    // Tutorial & Concept pop-ups
    tutorialActive = false;
    tutorialStepIndex = 0;
    conceptQueue = [];
    activeConceptId = null;
    sessionSeenConcepts = /* @__PURE__ */ new Set();
    // Loop
    paused = false;
    lastFrameMs = 0;
    rafId = 0;
    // Cached DOM
    elHudStage;
    elHudScore;
    elHudStreak;
    elHudLives;
    elHudPortrait;
    elHudLearnerName;
    elHudLearnerSubject;
    elHudZoneBadge;
    elChallengeControls;
    elChallengeSlider;
    elChallengeVal;
    elMeterSkillVal;
    elMeterSkillBar;
    elMeterGritVal;
    elMeterGritBar;
    elMeterEffVal;
    elMeterEffBar;
    elActivityPanel;
    elTutorialBanner;
    elTutTitle;
    elTutBody;
    elBtnTutNext;
    elTitleOverlay;
    elTitleBestScore;
    elTitleBestVal;
    elConceptOverlay;
    elConceptBadge;
    elConceptTitle;
    elConceptPlain;
    elConceptWhy;
    elConceptExample;
    elGlossaryOverlay;
    elGlossaryList;
    elEndOverlay;
    elEndBadge;
    elEndTitle;
    elEndSummary;
    elEndStats;
    elBtnEndPrimary;
    elBtnEndSecondary;
    elBtnMute;
    async boot() {
      this.cacheDom();
      await document.fonts.ready.catch(() => void 0);
      const canvas = document.getElementById("flow-canvas");
      this.graph = new FlowGraphCanvas(canvas, (newChallenge) => {
        if (this.screen === "playing" && this.phase === "coaching" && !this.activeConceptId) {
          this.setChallenge(newChallenge, true);
        }
      });
      this.bindEvents();
      await dojoAudio.init();
      this.updateMuteIcon();
      const raw = await loadState("flow_dojo_save", DEFAULT_SAVE);
      this.saveData = {
        ...DEFAULT_SAVE,
        ...raw,
        highScore: Number.isFinite(raw?.highScore) ? raw.highScore : 0,
        bestStreak: Number.isFinite(raw?.bestStreak) ? raw.bestStreak : 0,
        completedStages: Array.isArray(raw?.completedStages) ? raw.completedStages : [],
        seenConcepts: Array.isArray(raw?.seenConcepts) ? raw.seenConcepts : [],
        tutorialDone: Boolean(raw?.tutorialDone)
      };
      if (this.saveData.highScore > 0) {
        this.elTitleBestScore.style.display = "inline-flex";
        this.elTitleBestVal.textContent = String(this.saveData.highScore);
      }
      registerAutoSave(
        () => ({
          flow_dojo_save: {
            ...this.saveData,
            highScore: Math.max(this.saveData.highScore, this.score),
            bestStreak: Math.max(this.saveData.bestStreak, this.bestRunStreak)
          }
        }),
        { intervalMs: 12e3 }
      );
      this.registerWindowHandle();
      this.renderGlossary();
      this.syncHud();
      window.addEventListener("resize", () => this.graph.resize());
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame((now) => this.tick(now));
    }
    cacheDom() {
      const q = (id) => document.getElementById(id);
      this.elHudStage = q("hud-stage");
      this.elHudScore = q("hud-score");
      this.elHudStreak = q("hud-streak");
      this.elHudLives = q("hud-lives");
      this.elHudPortrait = q("hud-portrait");
      this.elHudLearnerName = q("hud-learner-name");
      this.elHudLearnerSubject = q("hud-learner-subject");
      this.elHudZoneBadge = q("hud-zone-badge");
      this.elChallengeControls = q("challenge-controls");
      this.elChallengeSlider = q("challenge-slider");
      this.elChallengeVal = q("hud-challenge-val");
      this.elMeterSkillVal = q("meter-skill-val");
      this.elMeterSkillBar = q("meter-skill-bar");
      this.elMeterGritVal = q("meter-grit-val");
      this.elMeterGritBar = q("meter-grit-bar");
      this.elMeterEffVal = q("meter-eff-val");
      this.elMeterEffBar = q("meter-eff-bar");
      this.elActivityPanel = q("activity-panel");
      this.elTutorialBanner = q("tutorial-banner");
      this.elTutTitle = q("tut-title");
      this.elTutBody = q("tut-body");
      this.elBtnTutNext = q("btn-tut-next");
      this.elTitleOverlay = q("title-overlay");
      this.elTitleBestScore = q("title-best-score");
      this.elTitleBestVal = q("title-best-val");
      this.elConceptOverlay = q("concept-overlay");
      this.elConceptBadge = q("concept-badge");
      this.elConceptTitle = q("concept-title");
      this.elConceptPlain = q("concept-plain");
      this.elConceptWhy = q("concept-why");
      this.elConceptExample = q("concept-example");
      this.elGlossaryOverlay = q("glossary-overlay");
      this.elGlossaryList = q("glossary-list");
      this.elEndOverlay = q("end-overlay");
      this.elEndBadge = q("end-badge");
      this.elEndTitle = q("end-title");
      this.elEndSummary = q("end-summary");
      this.elEndStats = q("end-stats");
      this.elBtnEndPrimary = q("btn-end-primary");
      this.elBtnEndSecondary = q("btn-end-secondary");
      this.elBtnMute = q("btn-mute");
    }
    bindEvents() {
      document.getElementById("btn-start-game")?.addEventListener("click", () => {
        dojoAudio.unlockAndStartBgm();
        dojoAudio.play("flowEntry");
        this.startNewRun();
      });
      this.elChallengeSlider.addEventListener("input", () => {
        dojoAudio.unlockAndStartBgm();
        this.setChallenge(Number(this.elChallengeSlider.value), true);
      });
      document.getElementById("btn-ch-minus")?.addEventListener("click", () => {
        dojoAudio.unlockAndStartBgm();
        dojoAudio.play("click", 0.92);
        this.setChallenge(this.challenge - 6, true);
      });
      document.getElementById("btn-ch-plus")?.addEventListener("click", () => {
        dojoAudio.unlockAndStartBgm();
        dojoAudio.play("click", 1.08);
        this.setChallenge(this.challenge + 6, true);
      });
      this.elBtnMute.addEventListener("click", () => {
        dojoAudio.toggleMute();
        this.updateMuteIcon();
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        dojoAudio.play("click");
        this.elGlossaryOverlay.classList.remove("hidden");
      });
      document.getElementById("btn-glossary-close")?.addEventListener("click", () => {
        dojoAudio.play("click");
        this.elGlossaryOverlay.classList.add("hidden");
      });
      document.getElementById("btn-concept-ok")?.addEventListener("click", () => {
        dojoAudio.play("click", 1.1);
        this.dismissConceptPopup();
      });
      this.elBtnTutNext.addEventListener("click", () => {
        dojoAudio.play("click");
        this.advanceTutorial();
      });
      document.getElementById("btn-tut-skip")?.addEventListener("click", () => {
        dojoAudio.play("click");
        this.endTutorial();
      });
      this.elBtnEndPrimary.addEventListener("click", () => {
        dojoAudio.play("flowEntry");
        if (this.screen === "stage_clear" && this.stageIndex < LEARNERS.length - 1) {
          this.loadStage(this.stageIndex + 1);
        } else {
          this.startNewRun();
        }
      });
      this.elBtnEndSecondary.addEventListener("click", () => {
        dojoAudio.play("click");
        this.startNewRun();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          dojoAudio.toggleMute();
          this.updateMuteIcon();
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          dojoAudio.unlockAndStartBgm();
          dojoAudio.play("flowEntry");
          this.startNewRun();
          return;
        }
        if (this.activeConceptId && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.dismissConceptPopup();
          return;
        }
        if (this.screen !== "playing" || this.activeConceptId) return;
        if (this.phase === "coaching") {
          if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
            e.preventDefault();
            this.setChallenge(this.challenge + 5, true);
          } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
            e.preventDefault();
            this.setChallenge(this.challenge - 5, true);
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.launchPuzzle();
          }
        } else if (this.phase === "puzzle" && this.currentPuzzle) {
          const idx = Number(e.key) - 1;
          if (idx >= 0 && idx < this.currentPuzzle.choices.length) {
            this.submitPuzzleAnswer(idx);
          }
        } else if (this.phase === "setback") {
          const idx = Number(e.key) - 1;
          if (idx >= 0 && idx < this.shuffledFeedbackOptions.length) {
            this.submitSetbackChoice(this.shuffledFeedbackOptions[idx]);
          }
        } else if (this.phase === "feedback" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.continueAfterFeedback();
        }
      });
    }
    get currentLearner() {
      return LEARNERS[this.stageIndex] ?? LEARNERS[0];
    }
    get flowHalfWidth() {
      return FLOW_HALF_WIDTH_BASE + (this.flashcardsTurns > 0 ? 8 : 0);
    }
    get currentZone() {
      const diff = this.challenge - this.skill;
      if (diff > this.flowHalfWidth) return "anxiety";
      if (diff < -this.flowHalfWidth) return "boredom";
      return "flow";
    }
    startNewRun() {
      document.body.classList.remove("on-title");
      this.elTitleOverlay.classList.add("hidden");
      this.elEndOverlay.classList.add("hidden");
      this.score = 0;
      this.lives = 3;
      this.flowStreak = 0;
      this.bestRunStreak = 0;
      this.puzzlesSolved = 0;
      this.usedPuzzleIds.clear();
      this.sessionSeenConcepts.clear();
      this.screen = "playing";
      this.loadStage(0);
    }
    loadStage(index) {
      this.stageIndex = clamp(index, 0, LEARNERS.length - 1);
      const learner = this.currentLearner;
      this.skill = learner.startSkill;
      this.challenge = learner.startChallenge;
      this.grit = 62;
      this.efficacy = 60;
      this.flowStreak = 0;
      this.stagePuzzlesAttempted = 0;
      this.phase = "coaching";
      this.screen = "playing";
      this.elEndOverlay.classList.add("hidden");
      this.toolUsesLeft = {
        error_log: 2,
        flashcards: 2,
        focus_timer: 2,
        peer_study: 2
      };
      this.activeErrorLog = false;
      this.flashcardsTurns = 0;
      this.activeFocusTimer = false;
      this.activePeerHint = false;
      this.trail = [
        {
          skill: this.skill,
          challenge: this.challenge,
          zone: this.currentZone,
          timestamp: performance.now()
        }
      ];
      this.graph.snapTo(this.skill, this.challenge);
      this.graph.resize();
      if (this.stageIndex === 0) {
        this.tutorialActive = true;
        this.tutorialStepIndex = 0;
      } else {
        this.tutorialActive = false;
      }
      for (const cid of learner.introConceptIds) {
        this.queueConcept(cid);
      }
      this.syncHud();
      this.renderActivityPanel();
      this.renderTutorialBanner();
      this.showNextConceptIfReady();
    }
    setChallenge(val, fromUser = false) {
      const prevZone = this.currentZone;
      this.challenge = clamp(Math.round(val), 5, 98);
      const nextZone = this.currentZone;
      if (fromUser && prevZone !== "flow" && nextZone === "flow") {
        dojoAudio.play("flowEntry");
        this.graph.emitBurst(this.skill, this.challenge, "#22d3ee", 14, "IN FLOW!");
      }
      if (this.tutorialActive && this.tutorialStepIndex === 1 && nextZone === "flow") {
        this.tutorialStepIndex = 2;
        this.renderTutorialBanner();
      }
      this.syncHud();
      if (this.phase === "coaching") {
        this.renderActivityPanel();
      }
    }
    queueConcept(conceptId) {
      if (!CONCEPTS[conceptId]) return;
      if (this.sessionSeenConcepts.has(conceptId)) return;
      if (!this.conceptQueue.includes(conceptId)) {
        this.conceptQueue.push(conceptId);
      }
    }
    showNextConceptIfReady() {
      if (this.activeConceptId || this.conceptQueue.length === 0) return;
      const nextId = this.conceptQueue.shift();
      const concept = CONCEPTS[nextId];
      if (!concept) return;
      this.activeConceptId = nextId;
      this.sessionSeenConcepts.add(nextId);
      if (!this.saveData.seenConcepts.includes(nextId)) {
        this.saveData.seenConcepts.push(nextId);
      }
      this.elConceptBadge.textContent = concept.badge;
      this.elConceptTitle.textContent = concept.title;
      this.elConceptPlain.textContent = concept.plainDefinition;
      this.elConceptWhy.textContent = concept.whyItMatters;
      this.elConceptExample.textContent = concept.realLifeExample;
      this.elConceptOverlay.classList.remove("hidden");
    }
    dismissConceptPopup() {
      this.activeConceptId = null;
      this.elConceptOverlay.classList.add("hidden");
      this.showNextConceptIfReady();
    }
    advanceTutorial() {
      if (!this.tutorialActive) return;
      if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
        this.tutorialStepIndex += 1;
        this.renderTutorialBanner();
      } else {
        this.endTutorial();
      }
    }
    endTutorial() {
      this.tutorialActive = false;
      this.saveData.tutorialDone = true;
      this.renderTutorialBanner();
      this.renderActivityPanel();
    }
    renderTutorialBanner() {
      if (!this.tutorialActive || this.screen !== "playing") {
        this.elTutorialBanner.classList.add("hidden");
        this.elChallengeControls.classList.remove("highlight-pulse");
        return;
      }
      const step = TUTORIAL_STEPS[this.tutorialStepIndex];
      if (!step) {
        this.endTutorial();
        return;
      }
      this.elTutorialBanner.classList.remove("hidden");
      this.elTutTitle.textContent = `${step.title} (${this.tutorialStepIndex + 1}/${TUTORIAL_STEPS.length})`;
      this.elTutBody.textContent = step.body;
      this.elBtnTutNext.style.display = this.tutorialStepIndex === 0 ? "inline-flex" : "none";
      this.elChallengeControls.classList.toggle(
        "highlight-pulse",
        step.highlightTarget === "challenge"
      );
    }
    activateTool(toolId) {
      if (this.toolUsesLeft[toolId] <= 0) return;
      if (toolId === "error_log" && !this.activeErrorLog) {
        this.activeErrorLog = true;
        this.toolUsesLeft[toolId] -= 1;
        dojoAudio.play("tool");
        this.graph.emitBurst(this.skill, this.challenge, "#34d399", 12, "ERROR LOG ARMED");
      } else if (toolId === "flashcards" && this.flashcardsTurns === 0) {
        this.flashcardsTurns = 2;
        this.toolUsesLeft[toolId] -= 1;
        dojoAudio.play("tool", 1.1);
        this.graph.emitBurst(this.skill, this.challenge, "#22d3ee", 14, "FLOW WIDENED!");
      } else if (toolId === "focus_timer" && !this.activeFocusTimer) {
        this.activeFocusTimer = true;
        this.toolUsesLeft[toolId] -= 1;
        dojoAudio.play("tool", 1.18);
        this.graph.emitBurst(this.skill, this.challenge, "#fbbf24", 14, "2\xD7 FOCUS SPRINT!");
      } else if (toolId === "peer_study" && !this.activePeerHint) {
        this.activePeerHint = true;
        this.toolUsesLeft[toolId] -= 1;
        this.efficacy = clamp(this.efficacy + 10, 0, 100);
        dojoAudio.play("tool", 1.05);
        this.graph.emitBurst(this.skill, this.challenge, "#818cf8", 14, "+10 EFFICACY");
      }
      this.syncHud();
      this.renderActivityPanel();
    }
    launchPuzzle() {
      if (this.screen !== "playing" || this.phase !== "coaching") return;
      dojoAudio.unlockAndStartBgm();
      dojoAudio.play("click");
      if (this.tutorialActive) {
        this.endTutorial();
      }
      this.stagePuzzlesAttempted += 1;
      const tier = this.challenge < 40 ? 1 : this.challenge < 70 ? 2 : 3;
      let pool = PUZZLES.filter((p) => p.tier === tier && !this.usedPuzzleIds.has(p.id));
      if (pool.length === 0) {
        pool = PUZZLES.filter((p) => p.tier === tier);
      }
      const puzzle = pool[Math.floor(Math.random() * pool.length)] ?? PUZZLES[0];
      this.usedPuzzleIds.add(puzzle.id);
      this.currentPuzzle = puzzle;
      const zone = this.currentZone;
      const guaranteedIntroSetback = this.stageIndex === 0 && this.stagePuzzlesAttempted === 2;
      const anxietySpike = zone === "anxiety" && Math.random() < 0.55;
      if (guaranteedIntroSetback || anxietySpike) {
        this.triggerSetback(
          anxietySpike ? `${this.currentLearner.name} feels overwhelmed in the Anxiety Zone! Choose how to coach them:` : `${this.currentLearner.name} hit a tricky wall on this puzzle! Choose your coaching feedback:`
        );
        return;
      }
      this.phase = "puzzle";
      this.renderActivityPanel();
    }
    submitPuzzleAnswer(choiceIdx) {
      if (this.phase !== "puzzle" || !this.currentPuzzle) return;
      const puzzle = this.currentPuzzle;
      const correct = choiceIdx === puzzle.correctIndex;
      const zone = this.currentZone;
      if (correct) {
        this.puzzlesSolved += 1;
        let skillGain = zone === "flow" ? 12 : zone === "anxiety" ? 9 : 4;
        let gritGain = zone === "flow" ? 8 : zone === "anxiety" ? 4 : -4;
        let effGain = zone === "flow" ? 9 : zone === "anxiety" ? 5 : 1;
        let pts = zone === "flow" ? 150 : zone === "anxiety" ? 100 : 40;
        if (zone === "flow") {
          this.flowStreak += 1;
          this.bestRunStreak = Math.max(this.bestRunStreak, this.flowStreak);
          pts += this.flowStreak * 40;
        } else {
          this.flowStreak = 0;
        }
        if (this.activeFocusTimer) {
          pts *= 2;
          skillGain += 6;
          this.activeFocusTimer = false;
        }
        if (this.flashcardsTurns > 0) {
          this.flashcardsTurns -= 1;
        }
        this.activePeerHint = false;
        this.skill = clamp(this.skill + skillGain, 0, 100);
        this.grit = clamp(this.grit + gritGain, 0, 100);
        this.efficacy = clamp(this.efficacy + effGain, 0, 100);
        this.score += pts;
        this.trail.push({
          skill: this.skill,
          challenge: this.challenge,
          zone: this.currentZone,
          timestamp: performance.now()
        });
        if (zone === "flow") {
          dojoAudio.play("flowEntry", 1 + Math.min(0.25, this.flowStreak * 0.05));
          this.graph.emitBurst(
            this.skill,
            this.challenge,
            "#fbbf24",
            26,
            `+${skillGain} SKILL \u2022 FLOW \xD7${this.flowStreak}!`
          );
        } else {
          dojoAudio.play("puzzleOk");
          this.graph.emitBurst(
            this.skill,
            this.challenge,
            "#22d3ee",
            14,
            zone === "boredom" ? `+${skillGain} SKILL (TOO EASY!)` : `+${skillGain} SKILL`
          );
        }
        this.lastFeedbackGood = true;
        this.lastFeedbackTitle = zone === "flow" ? `\u2726 Flow Mastery! (+${pts} pts)` : zone === "boredom" ? `Solved \u2014 Too Easy! (+${pts} pts)` : `Solved Under Pressure! (+${pts} pts)`;
        this.lastFeedbackBody = puzzle.explanation;
        this.lastFeedbackSub = zone === "boredom" ? "Tip: In the Boredom Zone, Skill barely grows. Raise Challenge into the glowing Flow Channel!" : zone === "anxiety" ? "Great grit! Lowering Challenge slightly into Flow will make progress smoother." : `Combo Sparks ignited! Skill rose by +${skillGain}. Keep Challenge matched to Skill!`;
        this.phase = "feedback";
        this.syncHud();
        this.renderActivityPanel();
        this.persistHighScore();
      } else {
        this.triggerSetback(
          `Missed! (${puzzle.explanation}) Now ${this.currentLearner.name} feels rattled\u2014choose your coaching response:`
        );
      }
    }
    triggerSetback(customContext) {
      dojoAudio.play("setback");
      this.graph.emitBurst(this.skill, this.challenge, "#fb7185", 14, "SETBACK!");
      const scenario = SETBACK_SCENARIOS[this.usedSetbackIdx % SETBACK_SCENARIOS.length];
      this.usedSetbackIdx += 1;
      this.currentSetback = { ...scenario, context: customContext };
      this.shuffledFeedbackOptions = shuffle(scenario.options);
      this.phase = "setback";
      this.queueConcept("fixed_vs_growth");
      this.syncHud();
      this.renderActivityPanel();
      this.showNextConceptIfReady();
    }
    submitSetbackChoice(option) {
      if (this.phase !== "setback") return;
      let skillDelta = option.skillDelta;
      let gritDelta = option.gritDelta;
      let effDelta = option.efficacyDelta;
      let chDelta = option.challengeDelta;
      const isGrowth = option.mindsetType === "growth";
      if (isGrowth) {
        let bonusNote = "";
        if (this.activeErrorLog) {
          skillDelta += 10;
          gritDelta += 12;
          this.activeErrorLog = false;
          bonusNote = " Error-Log Journal turned this mistake into a +10 Skill breakthrough!";
        }
        this.skill = clamp(this.skill + skillDelta, 0, 100);
        this.grit = clamp(this.grit + gritDelta, 0, 100);
        this.efficacy = clamp(this.efficacy + effDelta, 0, 100);
        this.score += 120;
        dojoAudio.play("growthSpark");
        this.graph.emitBurst(this.skill, this.challenge, "#34d399", 24, `+${skillDelta} SKILL \u2022 +GRIT!`);
        this.lastFeedbackGood = true;
        this.lastFeedbackTitle = `\u2726 Growth-Mindset Boost! (${option.tag})`;
        this.lastFeedbackBody = option.takeaway + bonusNote;
        this.lastFeedbackSub = `Skill +${skillDelta}, Grit +${gritDelta}, Self-Efficacy +${effDelta}.`;
      } else {
        this.lives = Math.max(0, this.lives - 1);
        this.flowStreak = 0;
        this.skill = clamp(this.skill + skillDelta, 5, 100);
        this.challenge = clamp(this.challenge + chDelta, 5, 98);
        this.grit = clamp(this.grit + gritDelta, 0, 100);
        this.efficacy = clamp(this.efficacy + effDelta, 0, 100);
        dojoAudio.play("setback", 0.85);
        this.graph.emitBurst(this.skill, this.challenge, "#fb7185", 18, "FIXED MINDSET TRAP");
        this.lastFeedbackGood = false;
        this.lastFeedbackTitle = `Fixed-Mindset Backfire (${option.tag})`;
        this.lastFeedbackBody = option.takeaway;
        this.lastFeedbackSub = `Resilience Heart \u22121 (${this.lives} left). Re-center Challenge into Flow and praise effort & strategy next time!`;
      }
      this.trail.push({
        skill: this.skill,
        challenge: this.challenge,
        zone: this.currentZone,
        timestamp: performance.now()
      });
      this.phase = "feedback";
      this.syncHud();
      this.renderActivityPanel();
      this.persistHighScore();
    }
    continueAfterFeedback() {
      dojoAudio.play("click");
      if (this.lives <= 0) {
        this.triggerGameOver();
        return;
      }
      const learner = this.currentLearner;
      if (this.skill >= learner.targetSkill) {
        this.triggerStageClear();
        return;
      }
      this.phase = "coaching";
      this.currentPuzzle = null;
      this.currentSetback = null;
      this.syncHud();
      this.renderActivityPanel();
    }
    triggerStageClear() {
      this.screen = "stage_clear";
      dojoAudio.play("stageClear");
      this.score += 300;
      if (!this.saveData.completedStages.includes(this.stageIndex)) {
        this.saveData.completedStages.push(this.stageIndex);
      }
      this.persistHighScore();
      const learner = this.currentLearner;
      const isFinal = this.stageIndex >= LEARNERS.length - 1;
      this.elEndBadge.textContent = isFinal ? "GRAND DOJO MASTER" : `STAGE ${this.stageIndex + 1} COMPLETE`;
      this.elEndTitle.textContent = isFinal ? "All 4 Learners Reached Sustainable Flow!" : `${learner.name} Mastered ${learner.subject}!`;
      this.elEndSummary.textContent = isFinal ? "Outstanding coaching! You guided learners out of Anxiety and Boredom using growth-mindset feedback and real-world study tools." : `You steered ${learner.name} to Skill ${this.skill} with ${this.grit} Grit! Ready to coach the next student and unlock new study tools?`;
      this.elEndStats.innerHTML = `
      <div class="stat-pill gold"><span class="lbl">SCORE</span><span class="val">${this.score}</span></div>
      <div class="stat-pill"><span class="lbl">SKILL</span><span class="val">${this.skill}</span></div>
      <div class="stat-pill"><span class="lbl">BEST FLOW</span><span class="val">${this.bestRunStreak}</span></div>
    `;
      this.elBtnEndPrimary.textContent = isFinal ? "Coach Again" : `Next: ${LEARNERS[this.stageIndex + 1].name} \u2192`;
      this.elBtnEndSecondary.style.display = isFinal ? "none" : "inline-flex";
      this.elEndOverlay.classList.remove("hidden");
    }
    triggerGameOver() {
      this.screen = "gameover";
      dojoAudio.play("setback", 0.75);
      this.persistHighScore();
      this.elEndBadge.textContent = "SETBACK MOMENT \u2014 NOT THERE YET!";
      this.elEndTitle.textContent = "Resilience Depleted";
      this.elEndSummary.textContent = "Fixed-mindset praise drained your learner's resilience hearts\u2014but just like in real learning, every attempt builds your coaching strategy! Try again and focus on process praise.";
      this.elEndStats.innerHTML = `
      <div class="stat-pill gold"><span class="lbl">SCORE</span><span class="val">${this.score}</span></div>
      <div class="stat-pill"><span class="lbl">PUZZLES</span><span class="val">${this.puzzlesSolved}</span></div>
    `;
      this.elBtnEndPrimary.textContent = "Retry Coaching Run";
      this.elBtnEndSecondary.style.display = "none";
      this.elEndOverlay.classList.remove("hidden");
    }
    persistHighScore() {
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.bestRunStreak);
      void saveState("flow_dojo_save", this.saveData);
    }
    updateMuteIcon() {
      this.elBtnMute.textContent = dojoAudio.isMuted() ? "\u266A OFF" : "\u266A ON";
    }
    syncHud() {
      const learner = this.currentLearner;
      const zone = this.currentZone;
      this.elHudStage.textContent = `${this.stageIndex + 1}/${LEARNERS.length}`;
      this.elHudScore.textContent = String(this.score);
      this.elHudStreak.textContent = String(this.flowStreak);
      this.elHudLives.textContent = "\u2665".repeat(this.lives) + "\u2661".repeat(Math.max(0, 3 - this.lives));
      const pct = learner.portraitIndex / 3 * 100;
      this.elHudPortrait.style.backgroundPosition = `${pct}% 0%`;
      this.elHudLearnerName.textContent = `${learner.name} \u2022 ${learner.grade}`;
      this.elHudLearnerSubject.textContent = learner.subject;
      this.elHudZoneBadge.className = `zone-badge ${zone}`;
      this.elHudZoneBadge.textContent = zone === "flow" ? "\u2726 FLOW STATE" : zone === "anxiety" ? "\u26A0 ANXIETY ZONE" : "\u2601 BOREDOM ZONE";
      this.elChallengeSlider.value = String(this.challenge);
      this.elChallengeVal.textContent = String(this.challenge);
      this.elMeterSkillVal.textContent = `${this.skill}/${learner.targetSkill}`;
      this.elMeterSkillBar.style.width = `${clamp(this.skill, 0, 100)}%`;
      this.elMeterGritVal.textContent = String(this.grit);
      this.elMeterGritBar.style.width = `${clamp(this.grit, 0, 100)}%`;
      this.elMeterEffVal.textContent = String(this.efficacy);
      this.elMeterEffBar.style.width = `${clamp(this.efficacy, 0, 100)}%`;
    }
    renderActivityPanel() {
      const learner = this.currentLearner;
      const zone = this.currentZone;
      if (this.phase === "coaching") {
        const unlockedTools = STUDY_TOOLS.filter((t) => t.unlockStage <= this.stageIndex);
        const zoneAdvice = zone === "flow" ? "Sweet spot! Challenge matches Skill\u2014launch a puzzle for maximum Flow combo sparks." : zone === "anxiety" ? "Challenge is too high for current Skill. Lower Challenge into the glowing channel (or arm a Study Tool)!" : "Challenge is too easy\u2014Skill growth will stall. Raise Challenge up into the glowing Flow Channel!";
        const toolsHtml = unlockedTools.length > 0 ? `
            <div class="tools-section">
              <div class="panel-kicker">REAL-WORLD STUDY TOOLS</div>
              <div class="tools-grid">
                ${unlockedTools.map((tool) => {
          const uses = this.toolUsesLeft[tool.id];
          const isActive = tool.id === "error_log" && this.activeErrorLog || tool.id === "flashcards" && this.flashcardsTurns > 0 || tool.id === "focus_timer" && this.activeFocusTimer || tool.id === "peer_study" && this.activePeerHint;
          return `
                      <button class="tool-btn ${isActive ? "active" : ""}" data-tool="${tool.id}" ${uses <= 0 && !isActive ? "disabled" : ""} title="${tool.realWorldTip}">
                        <span class="tool-icon">${tool.icon}</span>
                        <span class="tool-info">
                          <span class="tool-name">${tool.shortLabel}</span>
                          <span class="tool-uses">${isActive ? "ACTIVE" : `${uses} left`}</span>
                        </span>
                      </button>
                    `;
        }).join("")}
              </div>
            </div>
          ` : "";
        const launchPulse = this.tutorialActive && this.tutorialStepIndex === 2 ? "highlight-pulse" : "";
        this.elActivityPanel.innerHTML = `
        <div class="panel-kicker">COACHING DASHBOARD \u2022 ${learner.grade.toUpperCase()}</div>
        <h3 class="panel-title">Guide ${learner.name} into Flow</h3>
        <div class="quote-box">"${learner.introQuote}"</div>
        <div class="goal-strip">
          <span>Stage Mastery Goal</span>
          <strong>Reach Skill ${learner.targetSkill}</strong>
        </div>
        <p class="panel-desc">${zoneAdvice}</p>
        ${toolsHtml}
        <button id="btn-launch-puzzle" class="primary-btn gold-cta ${launchPulse}" type="button">
          Start Logic Puzzle (Challenge ${this.challenge})
        </button>
      `;
        document.getElementById("btn-launch-puzzle")?.addEventListener("click", () => this.launchPuzzle());
        this.elActivityPanel.querySelectorAll("[data-tool]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const tid = btn.dataset.tool;
            this.activateTool(tid);
          });
        });
      } else if (this.phase === "puzzle" && this.currentPuzzle) {
        const p = this.currentPuzzle;
        const tierLabel = p.tier === 1 ? "Foundations" : p.tier === 2 ? "Intermediate" : "Honors Challenge";
        this.elActivityPanel.innerHTML = `
        <div class="panel-kicker">${p.category} \u2022 ${tierLabel}</div>
        <h3 class="panel-title">${p.prompt}</h3>
        ${p.visualDisplay ? `<div class="puzzle-visual">${p.visualDisplay}</div>` : ""}
        ${this.activePeerHint ? `<div class="hint-banner">\u{1F91D} <strong>Peer-Study Hint:</strong> ${p.hint}</div>` : ""}
        <div class="choices-grid">
          ${p.choices.map(
          (c, i) => `<button class="choice-btn" data-choice="${i}" type="button"><strong>${i + 1}.</strong> ${c}</button>`
        ).join("")}
        </div>
      `;
        this.elActivityPanel.querySelectorAll("[data-choice]").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.submitPuzzleAnswer(Number(btn.dataset.choice));
          });
        });
      } else if (this.phase === "setback" && this.currentSetback) {
        const sb = this.currentSetback;
        this.elActivityPanel.innerHTML = `
        <div class="panel-kicker" style="color: var(--coral)">SETBACK COACHING MOMENT</div>
        <h3 class="panel-title">Choose Your Feedback Prompt</h3>
        <div class="quote-box">${sb.learnerThought}</div>
        <p class="panel-desc">${sb.context}</p>
        <div class="feedback-stack">
          ${this.shuffledFeedbackOptions.map(
          (opt, idx) => `<button class="feedback-option-btn" data-fb="${idx}" type="button"><strong>${idx + 1}.</strong> ${opt.text}</button>`
        ).join("")}
        </div>
      `;
        this.elActivityPanel.querySelectorAll("[data-fb]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const opt = this.shuffledFeedbackOptions[Number(btn.dataset.fb)];
            if (opt) this.submitSetbackChoice(opt);
          });
        });
      } else if (this.phase === "feedback") {
        this.elActivityPanel.innerHTML = `
        <div class="panel-kicker">${this.lastFeedbackGood ? "COACHING INSIGHT" : "MINDSET CHECK"}</div>
        <h3 class="panel-title">${this.lastFeedbackTitle}</h3>
        <div class="result-banner ${this.lastFeedbackGood ? "good" : "warn"}">
          <strong>Takeaway:</strong> ${this.lastFeedbackBody}
        </div>
        <p class="panel-desc">${this.lastFeedbackSub}</p>
        <button id="btn-continue-turn" class="primary-btn gold-cta" type="button">
          Continue Coaching \u2192
        </button>
      `;
        document.getElementById("btn-continue-turn")?.addEventListener("click", () => this.continueAfterFeedback());
      }
    }
    renderGlossary() {
      this.elGlossaryList.innerHTML = Object.values(CONCEPTS).map(
        (c) => `
          <div class="concept-block">
            <strong>${c.title}</strong>
            <div>${c.plainDefinition}</div>
            <div style="margin-top:4px; color:#fde68a; font-size:12.5px;">Tip: ${c.realLifeExample}</div>
          </div>
        `
      ).join("");
    }
    buildGraphSnapshot() {
      const learner = this.currentLearner;
      return {
        ambientMode: this.screen === "title",
        skill: this.skill,
        challenge: this.challenge,
        targetSkill: learner.targetSkill,
        flowHalfWidth: this.flowHalfWidth,
        zone: this.currentZone,
        flowStreak: this.flowStreak,
        portraitIndex: learner.portraitIndex,
        accentColor: learner.accentColor,
        learnerName: learner.name,
        trail: this.trail,
        highlightGraph: this.tutorialActive && this.tutorialStepIndex === 0
      };
    }
    stepSimulation(dt) {
      const snap = this.buildGraphSnapshot();
      this.graph.step(dt, snap);
      this.graph.render(snap);
    }
    tick(nowMs) {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.rafId = requestAnimationFrame((t) => this.tick(t));
    }
    registerWindowHandle() {
      const app2 = this;
      const handle = {
        get state() {
          return {
            screen: app2.screen,
            phase: app2.phase,
            score: app2.score,
            lives: app2.lives,
            stageIndex: app2.stageIndex,
            learnerName: app2.currentLearner.name,
            skill: app2.skill,
            challenge: app2.challenge,
            grit: app2.grit,
            efficacy: app2.efficacy,
            zone: app2.currentZone,
            flowStreak: app2.flowStreak,
            puzzlesSolved: app2.puzzlesSolved,
            tutorialActive: app2.tutorialActive,
            tutorialStepIndex: app2.tutorialStepIndex,
            activeConceptId: app2.activeConceptId,
            player: {
              x: app2.skill,
              y: app2.challenge,
              zone: app2.currentZone,
              flowStreak: app2.flowStreak
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            app2.stepSimulation(1 / 60);
          }
        },
        pause() {
          app2.paused = true;
        },
        resume() {
          app2.paused = false;
        },
        startNewRun() {
          app2.startNewRun();
        },
        setChallenge(val) {
          app2.setChallenge(val, true);
        },
        launchPuzzle() {
          app2.launchPuzzle();
        }
      };
      window.game = handle;
    }
  };
  var app = new FlowStateDojoApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvZ3JhcGhDYW52YXMudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2Rvam9fZmxvd19iZ20ubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIGZsb3dFbnRyeTogJ2Fzc2V0cy9hdWRpby9zZnhfZmxvd19lbnRyeS53YXYnLFxuICBncm93dGhTcGFyazogJ2Fzc2V0cy9hdWRpby9zZnhfZ3Jvd3RoX3NwYXJrLndhdicsXG4gIHNldGJhY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3NldGJhY2sud2F2JyxcbiAgcHV6emxlT2s6ICdhc3NldHMvYXVkaW8vc2Z4X3B1enpsZV9vay53YXYnLFxuICB0b29sOiAnYXNzZXRzL2F1ZGlvL3NmeF90b29sLndhdicsXG4gIHN0YWdlQ2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YWdlX2NsZWFyLndhdicsXG59O1xuXG5jbGFzcyBEb2pvQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZmxvd19kb2pvX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZChTRlhfVFJBQ0tTKTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDY1MCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShcbiAgICBrZXk6ICdjbGljaycgfCAnZmxvd0VudHJ5JyB8ICdncm93dGhTcGFyaycgfCAnc2V0YmFjaycgfCAncHV6emxlT2snIHwgJ3Rvb2wnIHwgJ3N0YWdlQ2xlYXInLFxuICAgIHJhdGUgPSAxLjAsXG4gICk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7IHJhdGUsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBkb2pvQXVkaW8gPSBuZXcgRG9qb0F1ZGlvKCk7XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDb25jZXB0UG9wdXAsXG4gIExlYXJuZXJQcm9maWxlLFxuICBMb2dpY1B1enpsZSxcbiAgU2V0YmFja1NjZW5hcmlvLFxuICBTdHVkeVRvb2wsXG4gIFR1dG9yaWFsU3RlcCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBGTE9XX0hBTEZfV0lEVEhfQkFTRSA9IDE0O1xuXG5leHBvcnQgY29uc3QgU1RVRFlfVE9PTFM6IFN0dWR5VG9vbFtdID0gW1xuICB7XG4gICAgaWQ6ICdlcnJvcl9sb2cnLFxuICAgIG5hbWU6ICdFcnJvci1Mb2cgSm91cm5hbCcsXG4gICAgc2hvcnRMYWJlbDogJ0Vycm9yIExvZycsXG4gICAgaWNvbjogJ1x1RDgzRFx1RENEMycsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ0luIHJlYWwgY2xhc3Nlcywga2VlcGluZyBhIDItbGluZSBcIk1pc3Rha2UgTm90ZWJvb2tcIiB0dXJucyB0ZXN0IGVycm9ycyBpbnRvIHlvdXIgZmFzdGVzdCBzdHVkeSBndWlkZS4nLFxuICAgIGVmZmVjdFN1bW1hcnk6ICdOZXh0IHNldGJhY2sgY29udmVydHMgZnJ1c3RyYXRpb24gaW50byArMTAgU2tpbGwgJiArMTIgR3JpdCEnLFxuICAgIHVubG9ja1N0YWdlOiAxLFxuICAgIG1heFVzZXNQZXJTdGFnZTogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnZmxhc2hjYXJkcycsXG4gICAgbmFtZTogJ1NwYWNlZC1SZXBldGl0aW9uIENhcmRzJyxcbiAgICBzaG9ydExhYmVsOiAnRmxhc2hjYXJkcycsXG4gICAgaWNvbjogJ1x1RDgzRFx1RERDMlx1RkUwRicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1Jldmlld2luZyB0b3VnaCBpZGVhcyByaWdodCBiZWZvcmUgeW91IGZvcmdldCB0aGVtICgxIGRheSwgMyBkYXlzLCA3IGRheXMpIGJ1aWxkcyBsYXN0aW5nIG1lbW9yeS4nLFxuICAgIGVmZmVjdFN1bW1hcnk6ICdXaWRlbnMgdGhlIEZsb3cgQ2hhbm5lbCAoKzggYnVmZmVyKSBmb3IgdGhlIG5leHQgMiBwdXp6bGVzLicsXG4gICAgdW5sb2NrU3RhZ2U6IDIsXG4gICAgbWF4VXNlc1BlclN0YWdlOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmb2N1c190aW1lcicsXG4gICAgbmFtZTogJ0RlbGliZXJhdGUtUHJhY3RpY2UgVGltZXInLFxuICAgIHNob3J0TGFiZWw6ICdGb2N1cyBUaW1lcicsXG4gICAgaWNvbjogJ1x1MjNGMVx1RkUwRicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ0EgMTUtbWludXRlIGRpc3RyYWN0aW9uLWZyZWUgc3ByaW50IHRhcmdldGluZyBvbmUgd2VhayBza2lsbCBiZWF0cyAyIGhvdXJzIG9mIHBhc3NpdmUgcmVyZWFkaW5nLicsXG4gICAgZWZmZWN0U3VtbWFyeTogJ05leHQgcHV6emxlIHNvbHZlZCBpbiBGbG93IGF3YXJkcyAyXHUwMEQ3IFNjb3JlICYgKzggYm9udXMgU2tpbGwhJyxcbiAgICB1bmxvY2tTdGFnZTogMixcbiAgICBtYXhVc2VzUGVyU3RhZ2U6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BlZXJfc3R1ZHknLFxuICAgIG5hbWU6ICdQZWVyLVN0dWR5IFByb21wdCcsXG4gICAgc2hvcnRMYWJlbDogJ1BlZXIgU3R1ZHknLFxuICAgIGljb246ICdcdUQ4M0VcdUREMUQnLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdFeHBsYWluaW5nIGEgdHJpY2t5IHN0ZXAgb3V0IGxvdWQgdG8gYSBjbGFzc21hdGUgcmV2ZWFscyBoaWRkZW4gZ2FwcyBhbmQgYm9vc3RzIGNvbmZpZGVuY2UuJyxcbiAgICBlZmZlY3RTdW1tYXJ5OiAnUmV2ZWFscyBhIHN0cmF0ZWd5IGhpbnQgb24gdGhlIHB1enpsZSAmIGJvb3N0cyBTZWxmLUVmZmljYWN5ICsxMC4nLFxuICAgIHVubG9ja1N0YWdlOiAzLFxuICAgIG1heFVzZXNQZXJTdGFnZTogMixcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBMRUFSTkVSUzogTGVhcm5lclByb2ZpbGVbXSA9IFtcbiAge1xuICAgIGlkOiAnbWF5YScsXG4gICAgbmFtZTogJ01heWEnLFxuICAgIGdyYWRlOiAnR3JhZGUgNScsXG4gICAgc3ViamVjdDogJ1BhdHRlcm4gU2VxdWVuY2VzJyxcbiAgICBwb3J0cmFpdEluZGV4OiAwLFxuICAgIGFjY2VudENvbG9yOiAnIzIyZDNlZScsXG4gICAgc3RhcnRTa2lsbDogMjgsXG4gICAgc3RhcnRDaGFsbGVuZ2U6IDEwLFxuICAgIHRhcmdldFNraWxsOiA1NCxcbiAgICB0YXJnZXRGbG93U3RyZWFrOiAyLFxuICAgIG1pbmRzZXRTdW1tYXJ5OiAnQ2F1dGlvdXMgXHUyMDE0IHdvcnJpZXMgdGhhdCBtYWtpbmcgYSBtaXN0YWtlIG1lYW5zIHNoZSBpcyBub3Qgc21hcnQuJyxcbiAgICBpbnRyb1F1b3RlOiAnSSB1c3VhbGx5IHBpY2sgdGhlIGVhc2llc3QgcHJvYmxlbXMgc28gSSBuZXZlciBnZXQgb25lIHdyb25nLi4uJyxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsnZmxvd19jaGFubmVsJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xlbycsXG4gICAgbmFtZTogJ0xlbycsXG4gICAgZ3JhZGU6ICdHcmFkZSA3JyxcbiAgICBzdWJqZWN0OiAnTnVtYmVyICYgTG9naWMgR3JpZHMnLFxuICAgIHBvcnRyYWl0SW5kZXg6IDEsXG4gICAgYWNjZW50Q29sb3I6ICcjZjU5ZTBiJyxcbiAgICBzdGFydFNraWxsOiAzNixcbiAgICBzdGFydENoYWxsZW5nZTogNzgsXG4gICAgdGFyZ2V0U2tpbGw6IDY0LFxuICAgIHRhcmdldEZsb3dTdHJlYWs6IDIsXG4gICAgbWluZHNldFN1bW1hcnk6ICdPdmVyd2hlbG1lZCBcdTIwMTQganVtcGVkIHN0cmFpZ2h0IGludG8gaG9ub3JzIGdyaWRzIGFuZCBmZWVscyBzdHVjayBpbiBBbnhpZXR5LicsXG4gICAgaW50cm9RdW90ZTogJ1RoaXMgZ3JpZCBpcyB3YXkgdG9vIGhhcmQhIE1heWJlIEkgYW0ganVzdCBiYWQgYXQgbG9naWMuJyxcbiAgICB1bmxvY2tzVG9vbDogJ2Vycm9yX2xvZycsXG4gICAgaW50cm9Db25jZXB0SWRzOiBbJ2FueGlldHlfem9uZScsICdlcnJvcl9sb2dfY29uY2VwdCddLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcml5YScsXG4gICAgbmFtZTogJ1ByaXlhJyxcbiAgICBncmFkZTogJ0dyYWRlIDknLFxuICAgIHN1YmplY3Q6ICdEZWR1Y3Rpb24gUmlkZGxlcycsXG4gICAgcG9ydHJhaXRJbmRleDogMixcbiAgICBhY2NlbnRDb2xvcjogJyNmYjcxODUnLFxuICAgIHN0YXJ0U2tpbGw6IDY0LFxuICAgIHN0YXJ0Q2hhbGxlbmdlOiAyNixcbiAgICB0YXJnZXRTa2lsbDogODQsXG4gICAgdGFyZ2V0Rmxvd1N0cmVhazogMyxcbiAgICBtaW5kc2V0U3VtbWFyeTogJ0JvcmVkICYgUGxheWluZyBTYWZlIFx1MjAxNCBwcmFpc2VkIGZvciBcIm5hdHVyYWwgdGFsZW50XCIsIGF2b2lkcyBoYXJkIGNoYWxsZW5nZXMuJyxcbiAgICBpbnRyb1F1b3RlOiAnRXZlcnlvbmUgc2F5cyBJIGFtIG5hdHVyYWxseSBzbWFydCwgc28gSSBzdGljayB0byBkcmlsbHMgSSBjYW4gYWNlIGZhc3QuJyxcbiAgICB1bmxvY2tzVG9vbDogJ2ZsYXNoY2FyZHMnLFxuICAgIGludHJvQ29uY2VwdElkczogWydib3JlZG9tX3RyYXAnLCAnc3BhY2VkX3ByYWN0aWNlX2NvbmNlcHQnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWFyY3VzJyxcbiAgICBuYW1lOiAnTWFyY3VzJyxcbiAgICBncmFkZTogJ0dyYWRlIDExJyxcbiAgICBzdWJqZWN0OiAnQWxnb3JpdGhtaWMgUmVhc29uaW5nJyxcbiAgICBwb3J0cmFpdEluZGV4OiAzLFxuICAgIGFjY2VudENvbG9yOiAnIzgxOGNmOCcsXG4gICAgc3RhcnRTa2lsbDogNzIsXG4gICAgc3RhcnRDaGFsbGVuZ2U6IDk0LFxuICAgIHRhcmdldFNraWxsOiA5NixcbiAgICB0YXJnZXRGbG93U3RyZWFrOiAzLFxuICAgIG1pbmRzZXRTdW1tYXJ5OiAnRXhhbSBQcmVzc3VyZSBcdTIwMTQgc3Ryb25nIHNraWxscywgYnV0IGhpZ2ggc3Rha2VzIHRyaWdnZXIgc2VsZi1kb3VidC4nLFxuICAgIGludHJvUXVvdGU6ICdGaW5hbHMgYXJlIG5leHQgd2VlayBhbmQgZXZlcnkgbWlzdGFrZSBtYWtlcyBtZSBmcmVlemUgdXAuJyxcbiAgICB1bmxvY2tzVG9vbDogJ3BlZXJfc3R1ZHknLFxuICAgIGludHJvQ29uY2VwdElkczogWydzZWxmX2VmZmljYWN5J10sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRQb3B1cD4gPSB7XG4gIGZsb3dfY2hhbm5lbDoge1xuICAgIGlkOiAnZmxvd19jaGFubmVsJyxcbiAgICBiYWRnZTogJ1BTWUNIT0xPR1kgQ09OQ0VQVCcsXG4gICAgdGl0bGU6ICdUaGUgQ3Npa3N6ZW50bWloYWx5aSBGbG93IENoYW5uZWwnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdGbG93IFN0YXRlIGlzIHRoZSBzd2VldCBzcG90IHdoZXJlIGEgY2hhbGxlbmdlIGlzIGp1c3QgaGFyZCBlbm91Z2ggdG8gc3RyZXRjaCB5b3VyIGJyYWluLCB3aXRob3V0IGJlaW5nIHNvIGhhcmQgdGhhdCB5b3UgcGFuaWMuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnV2hlbiBDaGFsbGVuZ2UgbWF0Y2hlcyBTa2lsbCBhbG9uZyB0aGUgZ2xvd2luZyBkaWFnb25hbCBiYW5kLCBsZWFybmVycyBzdGF5IGRlZXBseSBmb2N1c2VkLCBlbmpveSB0aGUgd29yaywgYW5kIGdyb3cgZmFzdGVzdC4nLFxuICAgIHJlYWxMaWZlRXhhbXBsZTpcbiAgICAgICdMaWtlIGEgdmlkZW8gZ2FtZSBsZXZlbCB0aGF0IG1ha2VzIHlvdSBjb25jZW50cmF0ZSBhbmQgcmV0cnlcdTIwMTRub3QgdG9vIGJvcmluZywgbm90IGltcG9zc2libGUhJyxcbiAgfSxcbiAgZml4ZWRfdnNfZ3Jvd3RoOiB7XG4gICAgaWQ6ICdmaXhlZF92c19ncm93dGgnLFxuICAgIGJhZGdlOiAnTUlORFNFVCBBVFRSSUJVVElPTicsXG4gICAgdGl0bGU6ICdGaXhlZCB2cy4gR3Jvd3RoIFByYWlzZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0ZpeGVkIHByYWlzZSBhcHBsYXVkcyBiZWluZyBcIm5hdHVyYWxseSBzbWFydC5cIiBHcm93dGggcHJhaXNlIGFwcGxhdWRzIHN0cmF0ZWd5LCBlZmZvcnQsIGFuZCBsZWFybmluZyBmcm9tIG1pc3Rha2VzLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0tpZHMgcHJhaXNlZCBmb3IgXCJiZWluZyBzbWFydFwiIG9mdGVuIGF2b2lkIGhhcmQgY2hhbGxlbmdlcyBzbyB0aGV5IHdpbGwgbm90IGxvb2sgZHVtYi4gUHJvY2VzcyBwcmFpc2UgYnVpbGRzIGNvdXJhZ2UgdG8gdGFja2xlIHRvdWdoIHByb2JsZW1zLicsXG4gICAgcmVhbExpZmVFeGFtcGxlOlxuICAgICAgJ1NheTogXCJZb3VyIHN0ZXAtYnktc3RlcCBjaGFydCBoZWxwZWQgeW91IGNyYWNrIHRoYXQhXCIgaW5zdGVhZCBvZiBcIllvdSBhcmUganVzdCBhIGdlbml1cyFcIicsXG4gIH0sXG4gIGFueGlldHlfem9uZToge1xuICAgIGlkOiAnYW54aWV0eV96b25lJyxcbiAgICBiYWRnZTogJ0ZMT1cgR1JBUEggWk9ORScsXG4gICAgdGl0bGU6ICdUaGUgQW54aWV0eSAvIEZydXN0cmF0aW9uIFpvbmUnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIENoYWxsZW5nZSBzaXRzIGZhciBhYm92ZSBjdXJyZW50IFNraWxsICh0b3AtbGVmdCBvZiB0aGUgZ3JhcGgpLCB0aGUgYnJhaW4gZmVlbHMgb3ZlcmxvYWRlZCBhbmQgc3RyZXNzZWQuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnSW5zdGVhZCBvZiBxdWl0dGluZywgYSBncmVhdCBjb2FjaCBsb3dlcnMgdGhlIHN0ZXAgc2l6ZSB0ZW1wb3JhcmlseVx1MjAxNGJyZWFraW5nIGEgZ2lhbnQgdGFzayBpbnRvIGEgbWFuYWdlYWJsZSBzdWItZ29hbCBpbnNpZGUgRmxvdy4nLFxuICAgIHJlYWxMaWZlRXhhbXBsZTpcbiAgICAgICdJZiBhIDIwLXN0ZXAgYWxnZWJyYSBwcm9ibGVtIGZlZWxzIG92ZXJ3aGVsbWluZywgcHJhY3RpY2Ugb25lIDMtc3RlcCBwaWVjZSBmaXJzdCwgdGhlbiBzY2FsZSBiYWNrIHVwLicsXG4gIH0sXG4gIGVycm9yX2xvZ19jb25jZXB0OiB7XG4gICAgaWQ6ICdlcnJvcl9sb2dfY29uY2VwdCcsXG4gICAgYmFkZ2U6ICdSRUFMLVdPUkxEIFRPT0wgVU5MT0NLRUQnLFxuICAgIHRpdGxlOiAnRXJyb3ItTG9nIEpvdXJuYWwnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBbiBFcnJvci1Mb2cgSm91cm5hbCBpcyBhIG5vdGVib29rIHdoZXJlIHlvdSB3cml0ZSBkb3duIGEgbWlzdGFrZSwgd2h5IGl0IGhhcHBlbmVkLCBhbmQgdGhlIGZpeCBmb3IgbmV4dCB0aW1lLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ01pc3Rha2VzIGFyZSBub3QgZmFpbHVyZXNcdTIwMTR0aGV5IGFyZSBkYXRhISBUdXJuaW5nIGFuIGVycm9yIGludG8gYSBydWxlIHJld2lyZXMgeW91ciBicmFpbiBmYXN0ZXIgdGhhbiBnZXR0aW5nIGVhc3kgcXVlc3Rpb25zIHJpZ2h0LicsXG4gICAgcmVhbExpZmVFeGFtcGxlOlxuICAgICAgJ0FjdGl2YXRlIHRoZSBFcnJvciBMb2cgYmVmb3JlIGEgdG91Z2ggcHV6emxlIHRvIGNvbnZlcnQgYSBzZXRiYWNrIGludG8gYm9udXMgU2tpbGwgJiBHcml0LicsXG4gIH0sXG4gIGJvcmVkb21fdHJhcDoge1xuICAgIGlkOiAnYm9yZWRvbV90cmFwJyxcbiAgICBiYWRnZTogJ0ZMT1cgR1JBUEggWk9ORScsXG4gICAgdGl0bGU6ICdUaGUgQm9yZWRvbSAvIEFwYXRoeSBUcmFwJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnV2hlbiBTa2lsbCBpcyBtdWNoIGhpZ2hlciB0aGFuIENoYWxsZW5nZSAoYm90dG9tLXJpZ2h0IG9mIHRoZSBncmFwaCksIGxlYXJuZXJzIGNvYXN0IG9uIGF1dG9waWxvdCBhbmQgc3RvcCBncm93aW5nLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ1N0dWRlbnRzIHdobyB3ZXJlIHByYWlzZWQgZm9yIFwiYmVpbmcgbmF0dXJhbGx5IHNtYXJ0XCIgb2Z0ZW4gaGlkZSBpbiB0aGUgQm9yZWRvbSBab25lIHRvIHByb3RlY3QgdGhlaXIgcGVyZmVjdCBzY29yZS4gUmFpc2luZyBDaGFsbGVuZ2UgYnJpbmdzIGJhY2sgZXhjaXRlbWVudCEnLFxuICAgIHJlYWxMaWZlRXhhbXBsZTpcbiAgICAgICdJZiBob21ld29yayBmZWVscyBlZmZvcnRsZXNzLCBhZGQgYSB0d2lzdDogZXhwbGFpbiB0aGUgcHJvb2YgaW4gdHdvIGRpZmZlcmVudCB3YXlzIG9yIHRyeSBhIHN0cmV0Y2ggcHJvYmxlbS4nLFxuICB9LFxuICBzcGFjZWRfcHJhY3RpY2VfY29uY2VwdDoge1xuICAgIGlkOiAnc3BhY2VkX3ByYWN0aWNlX2NvbmNlcHQnLFxuICAgIGJhZGdlOiAnUkVBTC1XT1JMRCBUT09MUyBVTkxPQ0tFRCcsXG4gICAgdGl0bGU6ICdTcGFjZWQgUmVwZXRpdGlvbiAmIERlbGliZXJhdGUgUHJhY3RpY2UnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdTcGFjZWQgUmVwZXRpdGlvbiByZXZpZXdzIGlkZWFzIG92ZXIgZXhwYW5kaW5nIGdhcHMgb2YgdGltZS4gRGVsaWJlcmF0ZSBQcmFjdGljZSB1c2VzIHNob3J0LCBmb2N1c2VkIHNwcmludHMgb24gb25lIHNwZWNpZmljIHNraWxsLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0NyYW1taW5nIGZhZGVzIGZhc3QsIHdoaWxlIHNwYWNlZCBmbGFzaGNhcmRzIHN0YWJpbGl6ZSB5b3VyIEZsb3cgQ2hhbm5lbCBhbmQgZm9jdXNlZCB0aW1lcnMgbXVsdGlwbHkgZXZlcnkgbWludXRlIG9mIGVmZm9ydC4nLFxuICAgIHJlYWxMaWZlRXhhbXBsZTpcbiAgICAgICdVc2UgRmxhc2hjYXJkcyB0byB3aWRlbiB0aGUgRmxvdyBDaGFubmVsLCBhbmQgdGhlIEZvY3VzIFRpbWVyIGZvciAyXHUwMEQ3IG1hc3Rlcnkgc3BhcmtzIScsXG4gIH0sXG4gIHNlbGZfZWZmaWNhY3k6IHtcbiAgICBpZDogJ3NlbGZfZWZmaWNhY3knLFxuICAgIGJhZGdlOiAnTU9USVZBVElPTiBTQ0lFTkNFJyxcbiAgICB0aXRsZTogJ1NlbGYtRWZmaWNhY3kgJiBQZWVyIFN0dWR5JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnU2VsZi1FZmZpY2FjeSBpcyB5b3VyIGJlbGllZiB0aGF0IFwiSSBjYW4gZmlndXJlIHRoaXMgb3V0IHdpdGggdGhlIHJpZ2h0IHN0cmF0ZWd5LlwiIFBlZXIgU3R1ZHkgbWVhbnMgdGFsa2luZyB0aHJvdWdoIHByb2JsZW1zIHdpdGggYSBwYXJ0bmVyLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0hpZ2ggU2VsZi1FZmZpY2FjeSBrZWVwcyBsZWFybmVycyBjYWxtIHVuZGVyIGV4YW0gcHJlc3N1cmUuIEV4cGxhaW5pbmcgeW91ciB0aGlua2luZyB0byBhIHBlZXIgcHJvdmVzIGhvdyBtdWNoIHlvdSBhbHJlYWR5IGtub3cuJyxcbiAgICByZWFsTGlmZUV4YW1wbGU6XG4gICAgICAnQWN0aXZhdGUgUGVlciBTdHVkeSBkdXJpbmcgYSB0b3VnaCByaWRkbGUgdG8gdW5sb2NrIGEgc3RyYXRlZ3kgaGludCBhbmQgYm9vc3QgY29uZmlkZW5jZSEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnd2VsY29tZScsXG4gICAgdGl0bGU6ICdXZWxjb21lLCBDb2FjaCEnLFxuICAgIGJvZHk6ICdUaGlzIGlzIHRoZSBGbG93IEdyYXBoLiBYIChob3Jpem9udGFsKSBpcyBTa2lsbCwgYW5kIFkgKHZlcnRpY2FsKSBpcyBDaGFsbGVuZ2UuIFlvdXIgZ29hbCBpcyB0byBzdGVlciBNYXlhIGluc2lkZSB0aGUgZ2xvd2luZyBjeWFuLWdvbGQgRmxvdyBDaGFubmVsIScsXG4gICAgYWN0aW9uSGludDogJ0NsaWNrIE5FWFQgdG8gc2VlIGhvdyBDaGFsbGVuZ2Ugd29ya3MuJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdncmFwaCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FkanVzdF9jaGFsbGVuZ2UnLFxuICAgIHRpdGxlOiAnU3RlcCAxOiBCYWxhbmNlIENoYWxsZW5nZSAmIFNraWxsJyxcbiAgICBib2R5OiAnTWF5YSBzdGFydHMgc2xpZ2h0bHkgYmVsb3cgRmxvdy4gVXNlIHRoZSBDaGFsbGVuZ2Ugc2xpZGVyIChvciArIGJ1dHRvbiwgb3IgZHJhZyBvbiB0aGUgZ3JhcGgpIHRvIHJhaXNlIENoYWxsZW5nZSB0byBhcm91bmQgMjRcdTIwMTMzMiBzbyBzaGUgZ2xvd3MgaW5zaWRlIHRoZSBGbG93IENoYW5uZWwuJyxcbiAgICBhY3Rpb25IaW50OiAnTW92ZSBNYXlhIGludG8gdGhlIGdsb3dpbmcgRkxPVyBaT05FIScsXG4gICAgaGlnaGxpZ2h0VGFyZ2V0OiAnY2hhbGxlbmdlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGF1bmNoX3B1enpsZScsXG4gICAgdGl0bGU6ICdTdGVwIDI6IENvYWNoIFRocm91Z2ggYSBQdXp6bGUnLFxuICAgIGJvZHk6ICdBd2Vzb21lISBNYXlhIGlzIGluIEZsb3cgU3RhdGVcdTIwMTRub3RpY2UgdGhlIGN5YW4tZ29sZCBhdXJhLiBOb3cgY2xpY2sgXCJTdGFydCBMb2dpYyBQdXp6bGVcIiB0byBwcmFjdGljZSB0b2dldGhlciBhbmQgYnVpbGQgU2tpbGwgJiBDb21ibyBTcGFya3MuJyxcbiAgICBhY3Rpb25IaW50OiAnQ2xpY2sgXCJTdGFydCBMb2dpYyBQdXp6bGVcIiB0byBiZWdpbiEnLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ2xhdW5jaCcsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUFVaWkxFUzogTG9naWNQdXp6bGVbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT0gVElFUiAxIChDaGFsbGVuZ2UgMFx1MjAxMzM5KSA9PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICd0MV9zZXExJyxcbiAgICB0aWVyOiAxLFxuICAgIGNhdGVnb3J5OiAnUGF0dGVybiBTZXF1ZW5jZScsXG4gICAgcHJvbXB0OiAnV2hhdCBudW1iZXIgY29tZXMgbmV4dCBpbiB0aGlzIHN0ZWFkeS1ncm93dGggc2VxdWVuY2U/JyxcbiAgICB2aXN1YWxEaXNwbGF5OiAnMyAgIFx1MjE5MiAgIDYgICBcdTIxOTIgICA5ICAgXHUyMTkyICAgMTIgICBcdTIxOTIgICA/JyxcbiAgICBjaG9pY2VzOiBbJzE0JywgJzE1JywgJzE2JywgJzE4J10sXG4gICAgY29ycmVjdEluZGV4OiAxLFxuICAgIGhpbnQ6ICdDb3VudCB0aGUganVtcCBiZXR3ZWVuIGVhY2ggcGFpciBvZiBudW1iZXJzXHUyMDE0aXQgYWRkcyB0aGUgc2FtZSBhbW91bnQgZXZlcnkgc3RlcC4nLFxuICAgIGV4cGxhbmF0aW9uOiAnRWFjaCBzdGVwIGFkZHMgKzMsIHNvIDEyICsgMyA9IDE1LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QxX3NlcTInLFxuICAgIHRpZXI6IDEsXG4gICAgY2F0ZWdvcnk6ICdQYXR0ZXJuIFNlcXVlbmNlJyxcbiAgICBwcm9tcHQ6ICdTcG90IHRoZSBkb3VibGluZyBydWxlISBXaGF0IGZpbGxzIHRoZSBibGFuaz8nLFxuICAgIHZpc3VhbERpc3BsYXk6ICcyICAgXHUyMTkyICAgNCAgIFx1MjE5MiAgIDggICBcdTIxOTIgICAxNiAgIFx1MjE5MiAgID8nLFxuICAgIGNob2ljZXM6IFsnMjQnLCAnMzAnLCAnMzInLCAnMzYnXSxcbiAgICBjb3JyZWN0SW5kZXg6IDIsXG4gICAgaGludDogJ011bHRpcGx5IGVhY2ggbnVtYmVyIGJ5IDIgdG8gZ2V0IHRoZSBuZXh0IG9uZS4nLFxuICAgIGV4cGxhbmF0aW9uOiAnRWFjaCBzdGVwIGRvdWJsZXM6IDE2IFx1MDBENyAyID0gMzIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndDFfc3ltMScsXG4gICAgdGllcjogMSxcbiAgICBjYXRlZ29yeTogJ1BhdHRlcm4gU2VxdWVuY2UnLFxuICAgIHByb21wdDogJ1doaWNoIHN5bWJvbCBjb250aW51ZXMgdGhpcyByZXBlYXRpbmcgZG9qbyB0aWxlIHBhdHRlcm4/JyxcbiAgICB2aXN1YWxEaXNwbGF5OiAnXHUyNUIyICAgXHUyNUNGICAgXHUyNUNGICAgXHUyNUIyICAgXHUyNUNGICAgXHUyNUNGICAgXHUyNUIyICAgPycsXG4gICAgY2hvaWNlczogWydcdTI1QjInLCAnXHUyNUNGJywgJ1x1MjVBMCcsICdcdTI1QzYnXSxcbiAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgaGludDogJ0dyb3VwIHRoZSB0aWxlcyBpbnRvIHJlcGVhdGluZyBzZXRzIG9mIHRocmVlOiBbXHUyNUIyIFx1MjVDRiBcdTI1Q0ZdLicsXG4gICAgZXhwbGFuYXRpb246ICdBZnRlciBcdTI1QjIgY29tZXMgXHUyNUNGIFx1MjVDRiwgc28gdGhlIHZlcnkgbmV4dCB0aWxlIGlzIFx1MjVDRi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0MV9yaWQxJyxcbiAgICB0aWVyOiAxLFxuICAgIGNhdGVnb3J5OiAnRGVkdWN0aW9uIFJpZGRsZScsXG4gICAgcHJvbXB0OiAnVGhyZWUgc3R1ZGVudHMgZmluaXNoIGEgcmVsYXk6IFNhbSBmaW5pc2hlZCBiZWZvcmUgRWxpLCBhbmQgQXZhIGZpbmlzaGVkIGJlZm9yZSBTYW0uIFdobyBmaW5pc2hlZCBGSVJTVD8nLFxuICAgIGNob2ljZXM6IFsnU2FtJywgJ0VsaScsICdBdmEnLCAnVGllJ10sXG4gICAgY29ycmVjdEluZGV4OiAyLFxuICAgIGhpbnQ6ICdXcml0ZSB0aGUgb3JkZXIgbGVmdC10by1yaWdodDogQXZhIFx1MjE5MiBTYW0gXHUyMTkyIEVsaS4nLFxuICAgIGV4cGxhbmF0aW9uOiAnU2luY2UgQXZhIHdhcyBiZWZvcmUgU2FtIGFuZCBTYW0gd2FzIGJlZm9yZSBFbGksIEF2YSBmaW5pc2hlZCBmaXJzdCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0MV9ncmlkMScsXG4gICAgdGllcjogMSxcbiAgICBjYXRlZ29yeTogJ0xvZ2ljIEdyaWQnLFxuICAgIHByb21wdDogJ0VhY2ggcm93IGluIHRoaXMgbWluaSBncmlkIGFkZHMgdXAgdG8gMTAuIFdoYXQgbnVtYmVyIHJlcGxhY2VzIFwiP1wiPycsXG4gICAgdmlzdWFsRGlzcGxheTogJ1sgNCB8IDYgXSA9IDEwXFxuWyA3IHwgPyBdID0gMTAnLFxuICAgIGNob2ljZXM6IFsnMicsICczJywgJzQnLCAnNSddLFxuICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICBoaW50OiAnV2hhdCBudW1iZXIgcGx1cyA3IGVxdWFscyAxMD8nLFxuICAgIGV4cGxhbmF0aW9uOiAnNyArIDMgPSAxMCwgc28gXCI/XCIgaXMgMy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0MV9hbGcxJyxcbiAgICB0aWVyOiAxLFxuICAgIGNhdGVnb3J5OiAnQWxnb3JpdGhtIFN0ZXAnLFxuICAgIHByb21wdDogJ0Egc3R1ZHkgcm9ib3QgZm9sbG93czogU1RBUlQgYXQgNSBcdTIxOTIgQUREIDQgXHUyMTkyIE1VTFRJUExZIGJ5IDIuIFdoYXQgaXMgdGhlIGZpbmFsIG91dHB1dD8nLFxuICAgIHZpc3VhbERpc3BsYXk6ICc1ICBcdTI1MDBcdTI1MDAoKzQpXHUyNTAwXHUyNTAwXHUyNUJBICA/ICBcdTI1MDBcdTI1MDAoXHUwMEQ3MilcdTI1MDBcdTI1MDBcdTI1QkEgIE9VVFBVVCcsXG4gICAgY2hvaWNlczogWycxMycsICcxNCcsICcxOCcsICcyMCddLFxuICAgIGNvcnJlY3RJbmRleDogMixcbiAgICBoaW50OiAnRG8gdGhlIHN0ZXBzIHN0cmljdGx5IGluIG9yZGVyOiBmaXJzdCA1ICsgNCwgdGhlbiBkb3VibGUgdGhlIHJlc3VsdC4nLFxuICAgIGV4cGxhbmF0aW9uOiAnNSArIDQgPSA5LCBhbmQgOSBcdTAwRDcgMiA9IDE4LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QxX3NlcTMnLFxuICAgIHRpZXI6IDEsXG4gICAgY2F0ZWdvcnk6ICdQYXR0ZXJuIFNlcXVlbmNlJyxcbiAgICBwcm9tcHQ6ICdUaGlzIGNvdW50ZG93biBkcm9wcyBieSB0aGUgc2FtZSBhbW91bnQgZWFjaCBzdGVwLiBGaW5kIFwiP1wiIScsXG4gICAgdmlzdWFsRGlzcGxheTogJzI1ICAgXHUyMTkyICAgMjEgICBcdTIxOTIgICAxNyAgIFx1MjE5MiAgIDEzICAgXHUyMTkyICAgPycsXG4gICAgY2hvaWNlczogWyc4JywgJzknLCAnMTAnLCAnMTEnXSxcbiAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgaGludDogJ1N1YnRyYWN0IDQgYXQgZXZlcnkgYXJyb3cuJyxcbiAgICBleHBsYW5hdGlvbjogJzEzIFx1MjIxMiA0ID0gOS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0MV9yaWQyJyxcbiAgICB0aWVyOiAxLFxuICAgIGNhdGVnb3J5OiAnRGVkdWN0aW9uIFJpZGRsZScsXG4gICAgcHJvbXB0OiAnRXZlcnkgc3F1YXJlIGlzIGEgcmVjdGFuZ2xlLiBTaGFwZSBYIGlzIGEgc3F1YXJlLiBXaGljaCBzdGF0ZW1lbnQgTVVTVCBiZSB0cnVlPycsXG4gICAgY2hvaWNlczogW1xuICAgICAgJ1NoYXBlIFggaXMgYSB0cmlhbmdsZScsXG4gICAgICAnU2hhcGUgWCBpcyBhIHJlY3RhbmdsZScsXG4gICAgICAnU2hhcGUgWCBoYXMgNSBzaWRlcycsXG4gICAgICAnU2hhcGUgWCBpcyBhIGNpcmNsZScsXG4gICAgXSxcbiAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgaGludDogJ0lmIEFMTCBzcXVhcmVzIGJlbG9uZyB0byB0aGUgcmVjdGFuZ2xlIGdyb3VwLCB0aGVuIGFueSBzcXVhcmUgaXMgaW5zaWRlIHRoYXQgZ3JvdXAuJyxcbiAgICBleHBsYW5hdGlvbjogJ0JlY2F1c2UgZXZlcnkgc3F1YXJlIGlzIGEgcmVjdGFuZ2xlLCBTaGFwZSBYIG11c3QgYmUgYSByZWN0YW5nbGUuJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PSBUSUVSIDIgKENoYWxsZW5nZSA0MFx1MjAxMzY5KSA9PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICd0Ml9zZXExJyxcbiAgICB0aWVyOiAyLFxuICAgIGNhdGVnb3J5OiAnUGF0dGVybiBTZXF1ZW5jZScsXG4gICAgcHJvbXB0OiAnTm90aWNlIGhvdyB0aGUganVtcCBpdHNlbGYgZ3Jvd3MgZWFjaCB0aW1lISBXaGF0IGNvbWVzIG5leHQ/JyxcbiAgICB2aXN1YWxEaXNwbGF5OiAnMiAgIFx1MjE5MiAgIDQgICBcdTIxOTIgICA3ICAgXHUyMTkyICAgMTEgICBcdTIxOTIgICAxNiAgIFx1MjE5MiAgID8nLFxuICAgIGNob2ljZXM6IFsnMjAnLCAnMjEnLCAnMjInLCAnMjQnXSxcbiAgICBjb3JyZWN0SW5kZXg6IDIsXG4gICAgaGludDogJ0NoZWNrIHRoZSBkaWZmZXJlbmNlczogKzIsICszLCArNCwgKzUuLi4gd2hhdCBzaG91bGQgdGhlIG5leHQganVtcCBiZT8nLFxuICAgIGV4cGxhbmF0aW9uOiAnVGhlIGp1bXBzIGluY3JlYXNlIGJ5IDEgZWFjaCB0aW1lICgrMiwgKzMsICs0LCArNSwgKzYpLCBzbyAxNiArIDYgPSAyMi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Ml9ncmlkMScsXG4gICAgdGllcjogMixcbiAgICBjYXRlZ29yeTogJ0xvZ2ljIEdyaWQnLFxuICAgIHByb21wdDogJ0V2ZXJ5IHJvdyBBTkQgY29sdW1uIGluIHRoaXMgM1x1MDBENzMgbWFnaWMgc3F1YXJlIHN1bXMgdG8gMTUuIEZpbmQgXCI/XCIhJyxcbiAgICB2aXN1YWxEaXNwbGF5OiAnWyA4IHwgMSB8IDYgXVxcblsgMyB8IDUgfCA/IF1cXG5bIDQgfCA5IHwgMiBdJyxcbiAgICBjaG9pY2VzOiBbJzYnLCAnNycsICc4JywgJzknXSxcbiAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgaGludDogJ0NoZWNrIHRoZSBtaWRkbGUgcm93OiAzICsgNSArID8gPSAxNSAoYW5kIHZlcmlmeSB3aXRoIHRoZSByaWdodCBjb2x1bW46IDYgKyA/ICsgMiA9IDE1KS4nLFxuICAgIGV4cGxhbmF0aW9uOiAnMyArIDUgPSA4LCBhbmQgMTUgXHUyMjEyIDggPSA3LiBBbHNvIDYgKyA3ICsgMiA9IDE1IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QyX3JpZDEnLFxuICAgIHRpZXI6IDIsXG4gICAgY2F0ZWdvcnk6ICdEZWR1Y3Rpb24gUmlkZGxlJyxcbiAgICBwcm9tcHQ6ICdGb3VyIGxvY2tlcnMgKDFcdTIwMTM0KSBob2xkIEFydCwgTWF0aCwgTXVzaWMsIGFuZCBTY2llbmNlLiBNYXRoIGlzIGluICMxLiBTY2llbmNlIGlzIG5leHQgdG8gTWF0aC4gQXJ0IGlzIGluICM0LiBXaGVyZSBpcyBNdXNpYz8nLFxuICAgIGNob2ljZXM6IFsnTG9ja2VyICMxJywgJ0xvY2tlciAjMicsICdMb2NrZXIgIzMnLCAnTG9ja2VyICM0J10sXG4gICAgY29ycmVjdEluZGV4OiAyLFxuICAgIGhpbnQ6ICdQbGFjZSBNYXRoIGluICMxLCB0aGVuIFNjaWVuY2UgbXVzdCBiZSAjMiAobmV4dCB0byAjMSkuIEFydCBpcyAjNC4gT25seSBvbmUgbG9ja2VyIHJlbWFpbnMhJyxcbiAgICBleHBsYW5hdGlvbjogJyMxIE1hdGgsICMyIFNjaWVuY2UsICM0IEFydCBsZWF2ZXMgTG9ja2VyICMzIGZvciBNdXNpYy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Ml9zZXEyJyxcbiAgICB0aWVyOiAyLFxuICAgIGNhdGVnb3J5OiAnUGF0dGVybiBTZXF1ZW5jZScsXG4gICAgcHJvbXB0OiAnRWFjaCBudW1iZXIgaXMgdGhlIHN1bSBvZiB0aGUgVFdPIG51bWJlcnMgcmlnaHQgYmVmb3JlIGl0IChGaWJvbmFjY2kgc3R5bGUpLiBGaW5kIFwiP1wiIScsXG4gICAgdmlzdWFsRGlzcGxheTogJzEgICBcdTIxOTIgICAyICAgXHUyMTkyICAgMyAgIFx1MjE5MiAgIDUgICBcdTIxOTIgICA4ICAgXHUyMTkyICAgMTMgICBcdTIxOTIgICA/JyxcbiAgICBjaG9pY2VzOiBbJzE4JywgJzIwJywgJzIxJywgJzI2J10sXG4gICAgY29ycmVjdEluZGV4OiAyLFxuICAgIGhpbnQ6ICdBZGQgdGhlIGxhc3QgdHdvIHZpc2libGUgbnVtYmVycyB0b2dldGhlcjogOCArIDEzLicsXG4gICAgZXhwbGFuYXRpb246ICc4ICsgMTMgPSAyMS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Ml9hbGcxJyxcbiAgICB0aWVyOiAyLFxuICAgIGNhdGVnb3J5OiAnQWxnb3JpdGhtIFN0ZXAnLFxuICAgIHByb21wdDogJ1RyYWNlIHRoaXMgcnVsZTogSWYgYSBudW1iZXIgaXMgRVZFTiwgZGl2aWRlIGJ5IDIuIElmIE9ERCwgYWRkIDUuIFN0YXJ0IHdpdGggNyBhbmQgYXBwbHkgdGhlIHJ1bGUgVFdJQ0UuJyxcbiAgICB2aXN1YWxEaXNwbGF5OiAnNyAgXHUyNTAwXHUyNTAwKFN0ZXAgMSlcdTI1MDBcdTI1MDBcdTI1QkEgID8gIFx1MjUwMFx1MjUwMChTdGVwIDIpXHUyNTAwXHUyNTAwXHUyNUJBICBSRVNVTFQnLFxuICAgIGNob2ljZXM6IFsnNicsICc5JywgJzEyJywgJzE3J10sXG4gICAgY29ycmVjdEluZGV4OiAwLFxuICAgIGhpbnQ6ICc3IGlzIG9kZCwgc28gU3RlcCAxIGdpdmVzIDcgKyA1ID0gMTIuIE5vdyAxMiBpcyBldmVuXHUyMDE0YXBwbHkgU3RlcCAyIScsXG4gICAgZXhwbGFuYXRpb246ICdTdGVwIDE6IDcgKyA1ID0gMTIgKGV2ZW4pLiBTdGVwIDI6IDEyIFx1MDBGNyAyID0gNi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Ml9ncmlkMicsXG4gICAgdGllcjogMixcbiAgICBjYXRlZ29yeTogJ0xvZ2ljIEdyaWQnLFxuICAgIHByb21wdDogJ0VhY2ggcm93IGZvbGxvd3MgdGhlIHNhbWUgbWF0aCBydWxlIGZyb20gbGVmdCB0byByaWdodC4gRmluZCBcIj9cIiEnLFxuICAgIHZpc3VhbERpc3BsYXk6ICdbIDIgLCAzIF0gXHUyMTkyIDdcXG5bIDQgLCA1IF0gXHUyMTkyIDIxXFxuWyAzICwgNiBdIFx1MjE5MiA/JyxcbiAgICBjaG9pY2VzOiBbJzE4JywgJzE5JywgJzIwJywgJzIxJ10sXG4gICAgY29ycmVjdEluZGV4OiAxLFxuICAgIGhpbnQ6ICdUcnkgbXVsdGlwbHlpbmcgdGhlIHR3byBudW1iZXJzIGluIGJyYWNrZXRzLCB0aGVuIGNoZWNrIGhvdyBjbG9zZSB5b3UgYXJlIHRvIHRoZSBvdXRwdXQuJyxcbiAgICBleHBsYW5hdGlvbjogJ1J1bGUgaXMgKEEgXHUwMEQ3IEIpICsgMTogKDJcdTAwRDczKSsxPTcsICg0XHUwMEQ3NSkrMT0yMSwgc28gKDNcdTAwRDc2KSsxID0gMTkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndDJfcmlkMicsXG4gICAgdGllcjogMixcbiAgICBjYXRlZ29yeTogJ0RlZHVjdGlvbiBSaWRkbGUnLFxuICAgIHByb21wdDogJ0lmIGl0IHJhaW5zLCB0aGUgdHJhY2sgdGVhbSBwcmFjdGljZXMgaW5kb29ycy4gVG9kYXkgdGhlIHRyYWNrIHRlYW0gaXMgTk9UIHByYWN0aWNpbmcgaW5kb29ycy4gV2hhdCBjYW4gd2UgbG9naWNhbGx5IGNvbmNsdWRlPycsXG4gICAgY2hvaWNlczogW1xuICAgICAgJ0l0IGlzIGRlZmluaXRlbHkgcmFpbmluZycsXG4gICAgICAnSXQgaXMgTk9UIHJhaW5pbmcnLFxuICAgICAgJ1RoZSB0cmFjayB0ZWFtIHF1aXQnLFxuICAgICAgJ0l0IHdpbGwgcmFpbiB0b21vcnJvdycsXG4gICAgXSxcbiAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgaGludDogJ1RoaW5rIGNvbnRyYXBvc2l0aXZlOiBpZiByYWluIEFMV0FZUyBmb3JjZXMgaW5kb29yIHByYWN0aWNlLCBjb3VsZCBpdCBiZSByYWluaW5nIHJpZ2h0IG5vdz8nLFxuICAgIGV4cGxhbmF0aW9uOiAnSWYgaXQgd2VyZSByYWluaW5nLCB0aGV5IHdvdWxkIGJlIGluZG9vcnMuIFNpbmNlIHRoZXkgYXJlIG5vdCBpbmRvb3JzLCBpdCBpcyBOT1QgcmFpbmluZy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Ml9zZXEzJyxcbiAgICB0aWVyOiAyLFxuICAgIGNhdGVnb3J5OiAnUGF0dGVybiBTZXF1ZW5jZScsXG4gICAgcHJvbXB0OiAnVGhpcyBzZXF1ZW5jZSBhbHRlcm5hdGVzIGJldHdlZW4gdHdvIG9wZXJhdGlvbnM6IFx1MDBENzIsIHRoZW4gXHUyMjEyMS4gV2hhdCBjb21lcyBuZXh0PycsXG4gICAgdmlzdWFsRGlzcGxheTogJzMgICBcdTIxOTIgICA2ICAgXHUyMTkyICAgNSAgIFx1MjE5MiAgIDEwICAgXHUyMTkyICAgOSAgIFx1MjE5MiAgID8nLFxuICAgIGNob2ljZXM6IFsnOCcsICcxNycsICcxOCcsICcxOSddLFxuICAgIGNvcnJlY3RJbmRleDogMixcbiAgICBoaW50OiAnQ2hlY2sgdGhlIHBhdHRlcm46IDNcdTAwRDcyPTYsIDZcdTIyMTIxPTUsIDVcdTAwRDcyPTEwLCAxMFx1MjIxMjE9OS4gTmV4dCBpcyBcdTAwRDcyIScsXG4gICAgZXhwbGFuYXRpb246ICc5IFx1MDBENyAyID0gMTguJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PSBUSUVSIDMgKENoYWxsZW5nZSA3MFx1MjAxMzEwMCkgPT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAndDNfc2VxMScsXG4gICAgdGllcjogMyxcbiAgICBjYXRlZ29yeTogJ1BhdHRlcm4gU2VxdWVuY2UnLFxuICAgIHByb21wdDogJ1Nwb3QgdGhlIGhpZGRlbiBzcXVhcmVzISBXaGF0IG51bWJlciBiZWxvbmdzIGF0IFwiP1wiPycsXG4gICAgdmlzdWFsRGlzcGxheTogJzIgICBcdTIxOTIgICA1ICAgXHUyMTkyICAgMTAgICBcdTIxOTIgICAxNyAgIFx1MjE5MiAgIDI2ICAgXHUyMTkyICAgPycsXG4gICAgY2hvaWNlczogWyczNScsICczNicsICczNycsICczOSddLFxuICAgIGNvcnJlY3RJbmRleDogMixcbiAgICBoaW50OiAnQ29tcGFyZSBlYWNoIHRlcm0gdG8gblx1MDBCMiAoMSwgNCwgOSwgMTYsIDI1Li4uKVx1MjAxNG9yIGNoZWNrIHRoZSBvZGQganVtcHMgKzMsICs1LCArNywgKzkuLi4nLFxuICAgIGV4cGxhbmF0aW9uOiAnRm9ybXVsYSBpcyBuXHUwMEIyICsgMSAob3IgYWRkICsxMSB0byAyNik6IDZcdTAwQjIgKyAxID0gMzcuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndDNfcmlkMScsXG4gICAgdGllcjogMyxcbiAgICBjYXRlZ29yeTogJ0RlZHVjdGlvbiBSaWRkbGUnLFxuICAgIHByb21wdDogJ1RocmVlIGJveGVzIGFyZSBBTEwgbWlzbGFiZWxlZDogW0FwcGxlc10sIFtPcmFuZ2VzXSwgW01peGVkXS4gWW91IHB1bGwgT05FIGFwcGxlIGZyb20gdGhlIGJveCBsYWJlbGVkIFtNaXhlZF0uIFdoYXQgaXMgaW5zaWRlIHRoZSBib3ggbGFiZWxlZCBbT3Jhbmdlc10/JyxcbiAgICBjaG9pY2VzOiBbJ09yYW5nZXMgb25seScsICdBcHBsZXMgb25seScsICdNaXhlZCcsICdFbXB0eSddLFxuICAgIGNvcnJlY3RJbmRleDogMixcbiAgICBoaW50OiAnU2luY2UgW01peGVkXSBpcyB3cm9uZyBhbmQgaGFzIGFuIGFwcGxlLCBpdCBNVVNUIGJlIEFwcGxlcyBvbmx5LiBOb3cgW09yYW5nZXNdIGNhbm5vdCBiZSBPcmFuZ2VzIEFORCBjYW5ub3QgYmUgQXBwbGVzIScsXG4gICAgZXhwbGFuYXRpb246ICdbTWl4ZWRdID0gQXBwbGVzIG9ubHkuIFtPcmFuZ2VzXSBjYW5ub3QgaG9sZCBPcmFuZ2VzIG9yIEFwcGxlcywgc28gaXQgTVVTVCBob2xkIE1peGVkIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QzX2FsZzEnLFxuICAgIHRpZXI6IDMsXG4gICAgY2F0ZWdvcnk6ICdBbGdvcml0aG0gU3RlcCcsXG4gICAgcHJvbXB0OiAnQSBiaW5hcnkgZ2F0ZSBvdXRwdXRzIFRSVUUgb25seSB3aGVuIChBIEFORCBCKSBPUiAoTk9UIEMpIGlzIFRSVUUuIElmIEE9RkFMU0UsIEI9VFJVRSwgQz1GQUxTRSwgd2hhdCBpcyB0aGUgb3V0cHV0PycsXG4gICAgdmlzdWFsRGlzcGxheTogJ09VVCA9IChBIFx1MjIyNyBCKSBcdTIyMjggKFx1MDBBQ0MpXFxuQT0wLCBCPTEsIEM9MCcsXG4gICAgY2hvaWNlczogWydUUlVFICgxKScsICdGQUxTRSAoMCknLCAnRGVwZW5kcyBvbiBBJywgJ1VuZGVmaW5lZCddLFxuICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICBoaW50OiAnRXZhbHVhdGUgZWFjaCBoYWxmOiAoQSBBTkQgQikgaXMgRkFMU0UsIGJ1dCB3aGF0IGlzIChOT1QgQykgd2hlbiBDIGlzIEZBTFNFPycsXG4gICAgZXhwbGFuYXRpb246ICdBIFx1MjIyNyBCID0gRkFMU0UsIFx1MDBBQ0MgPSBUUlVFLiBGQUxTRSBPUiBUUlVFID0gVFJVRSAoMSkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndDNfZ3JpZDEnLFxuICAgIHRpZXI6IDMsXG4gICAgY2F0ZWdvcnk6ICdMb2dpYyBHcmlkJyxcbiAgICBwcm9tcHQ6ICdFYWNoIHJvdyBjb21iaW5lcyB0aGUgMyBsZWZ0IG51bWJlcnMgdG8gbWFrZSB0aGUgcmlnaHQgbnVtYmVyLiBGaW5kIFwiP1wiIScsXG4gICAgdmlzdWFsRGlzcGxheTogJ1sgMiAsIDUgLCAzIF0gXHUyMTkyIDEzXFxuWyA0ICwgMyAsIDIgXSBcdTIxOTIgMTRcXG5bIDUgLCA0ICwgNiBdIFx1MjE5MiA/JyxcbiAgICBjaG9pY2VzOiBbJzI0JywgJzI2JywgJzI4JywgJzMwJ10sXG4gICAgY29ycmVjdEluZGV4OiAxLFxuICAgIGhpbnQ6ICdNdWx0aXBseSB0aGUgZmlyc3QgdHdvIG51bWJlcnMsIHRoZW4gYWRkIHRoZSB0aGlyZDogKEEgXHUwMEQ3IEIpICsgQy4nLFxuICAgIGV4cGxhbmF0aW9uOiAnKDJcdTAwRDc1KSszPTEzLCAoNFx1MDBENzMpKzI9MTQsIHNvICg1XHUwMEQ3NCkrNiA9IDI2LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QzX3JpZDInLFxuICAgIHRpZXI6IDMsXG4gICAgY2F0ZWdvcnk6ICdEZWR1Y3Rpb24gUmlkZGxlJyxcbiAgICBwcm9tcHQ6ICdJbiBhIHN0dWR5IGNsdWIsIGV4YWN0bHkgT05FIHN0dWRlbnQgc29sdmVkIHRoZSBib251cyBwcm9vZi4gS2FpIHNheXMgXCJMaW4gZGlkIGl0LlwiIExpbiBzYXlzIFwiT21hciBkaWQgaXQuXCIgT21hciBzYXlzIFwiTGluIGlzIGx5aW5nLlwiIE9ubHkgT05FIHN0YXRlbWVudCBpcyB0cnVlLiBXaG8gc29sdmVkIGl0PycsXG4gICAgY2hvaWNlczogWydLYWknLCAnTGluJywgJ09tYXInLCAnTm8gb25lJ10sXG4gICAgY29ycmVjdEluZGV4OiAwLFxuICAgIGhpbnQ6ICdUZXN0IGVhY2ggY3VscHJpdCEgSWYgS2FpIHNvbHZlZCBpdCwgS2FpPUZhbHNlLCBMaW49RmFsc2UsIE9tYXI9VHJ1ZSAoZXhhY3RseSAxIHRydWUhKS4nLFxuICAgIGV4cGxhbmF0aW9uOiAnSWYgS2FpIHNvbHZlZCBpdCwgb25seSBPbWFyIChcIkxpbiBpcyBseWluZ1wiKSB0ZWxscyB0aGUgdHJ1dGhcdTIwMTRtYXRjaGluZyB0aGUgcnVsZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0M19hbGcyJyxcbiAgICB0aWVyOiAzLFxuICAgIGNhdGVnb3J5OiAnQWxnb3JpdGhtIFN0ZXAnLFxuICAgIHByb21wdDogJ0EgbG9vcCBydW5zOiB0b3RhbCA9IDEuIEZvciBrID0gMSB0byA0OiB0b3RhbCA9IHRvdGFsICsgayBcdTAwRDcgMi4gV2hhdCBpcyB0b3RhbCBhdCB0aGUgZW5kPycsXG4gICAgdmlzdWFsRGlzcGxheTogJ3RvdGFsID0gMVxcbmZvciBrIGluIFsxLCAyLCAzLCA0XTogdG90YWwgKz0gMmsnLFxuICAgIGNob2ljZXM6IFsnMTcnLCAnMTknLCAnMjEnLCAnMjUnXSxcbiAgICBjb3JyZWN0SW5kZXg6IDIsXG4gICAgaGludDogJ0FkZCAyICsgNCArIDYgKyA4IHRvIHRoZSBzdGFydGluZyB2YWx1ZSBvZiAxLicsXG4gICAgZXhwbGFuYXRpb246ICcxICsgMiArIDQgKyA2ICsgOCA9IDIxLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QzX3NlcTInLFxuICAgIHRpZXI6IDMsXG4gICAgY2F0ZWdvcnk6ICdQYXR0ZXJuIFNlcXVlbmNlJyxcbiAgICBwcm9tcHQ6ICdGaW5kIHRoZSBtaXNzaW5nIHZhbHVlIGluIHRoaXMgdHdvLWxheWVyIHBhdHRlcm46JyxcbiAgICB2aXN1YWxEaXNwbGF5OiAnMSAgIFx1MjE5MiAgIDQgICBcdTIxOTIgICAxMCAgIFx1MjE5MiAgIDIyICAgXHUyMTkyICAgNDYgICBcdTIxOTIgICA/JyxcbiAgICBjaG9pY2VzOiBbJzg4JywgJzkyJywgJzk0JywgJzk2J10sXG4gICAgY29ycmVjdEluZGV4OiAyLFxuICAgIGhpbnQ6ICdDaGVjayB0aGUgcnVsZSBcdTAwRDcyICsgMiBvbiBlYWNoIHN0ZXAgKDFcdTAwRDcyKzI9NCwgNFx1MDBENzIrMj0xMC4uLikuJyxcbiAgICBleHBsYW5hdGlvbjogJ0VhY2ggc3RlcCBpcyAocHJldmlvdXMgXHUwMEQ3IDIpICsgMiwgc28gNDYgXHUwMEQ3IDIgKyAyID0gOTQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndDNfcmlkMycsXG4gICAgdGllcjogMyxcbiAgICBjYXRlZ29yeTogJ0RlZHVjdGlvbiBSaWRkbGUnLFxuICAgIHByb21wdDogJ0Egc25haWwgY2xpbWJzIGEgMTBtIGRvam8gd2FsbDogKzNtIGVhY2ggZGF5LCBzbGlwcyBcdTIyMTIybSBlYWNoIG5pZ2h0LiBPbiB3aGljaCBkYXkgZG9lcyBpdCBGSVJTVCByZWFjaCB0aGUgdG9wICgxMG0pPycsXG4gICAgY2hvaWNlczogWydEYXkgOCcsICdEYXkgOScsICdEYXkgMTAnLCAnRGF5IDExJ10sXG4gICAgY29ycmVjdEluZGV4OiAwLFxuICAgIGhpbnQ6ICdBZnRlciA3IGZ1bGwgZGF5K25pZ2h0IGN5Y2xlcywgaXQgaXMgYXQgN20uIFdoYXQgaGFwcGVucyBvbiBEYXkgOCBCRUZPUkUgbmlnaHRmYWxsPycsXG4gICAgZXhwbGFuYXRpb246ICdBdCB0aGUgZW5kIG9mIERheSA3IGl0IGlzIGF0IDdtLiBPbiBEYXkgOCBpdCBjbGltYnMgKzNtIHRvIDEwbSBhbmQgcmVhY2hlcyB0aGUgdG9wIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0VUQkFDS19TQ0VOQVJJT1M6IFNldGJhY2tTY2VuYXJpb1tdID0gW1xuICB7XG4gICAgaWQ6ICdzYl9lcnJvcl9mcmVlemUnLFxuICAgIGxlYXJuZXJUaG91Z2h0OiAnXCJVZ2gsIEkgZ290IGl0IHdyb25nISBFdmVyeW9uZSBlbHNlIGdldHMgdGhpcyBmYXN0ZXIgdGhhbiBtZS5cIicsXG4gICAgY29udGV4dDogJ1lvdXIgbGVhcm5lciBoaXQgYSB0b3VnaCBzdGVwIGFuZCBmZWVscyBkaXNjb3VyYWdlZC4gQ2hvb3NlIHlvdXIgY29hY2hpbmcgcmVzcG9uc2U6JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzEnLFxuICAgICAgICB0ZXh0OiAnXCJNaXN0YWtlcyBzaG93IHlvdXIgYnJhaW4gaXMgYnVpbGRpbmcgbmV3IGNvbm5lY3Rpb25zLiBMZXRcXCdzIHRyYWNlIHRoZSBzdGVwIHRoYXQgdHJpcHBlZCB5b3UgdXAhXCInLFxuICAgICAgICBtaW5kc2V0VHlwZTogJ2dyb3d0aCcsXG4gICAgICAgIHRhZzogJ1Byb2Nlc3MgUHJhaXNlJyxcbiAgICAgICAgc2tpbGxEZWx0YTogNyxcbiAgICAgICAgY2hhbGxlbmdlRGVsdGE6IDAsXG4gICAgICAgIGdyaXREZWx0YTogMTQsXG4gICAgICAgIGVmZmljYWN5RGVsdGE6IDEyLFxuICAgICAgICB0YWtlYXdheTogJ0dyb3d0aCBBdHRyaWJ1dGlvbjogVHJlYXRpbmcgZXJyb3JzIGFzIGJyYWluLWJ1aWxkaW5nIGZlZWRiYWNrIGJvb3N0cyBHcml0IGFuZCBrZWVwcyBsZWFybmVycyBjbGltYmluZyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmdDEnLFxuICAgICAgICB0ZXh0OiAnXCJEb25cXCd0IHdvcnJ5LCB5b3VcXCdyZSBuYXR1cmFsbHkgc21hcnQhIExldFxcJ3MgZHJvcCB0byBhbiBlYXN5IGRyaWxsIHNvIHlvdSBmZWVsIGNvbmZpZGVudCBhZ2Fpbi5cIicsXG4gICAgICAgIG1pbmRzZXRUeXBlOiAnZml4ZWRfdHJhaXQnLFxuICAgICAgICB0YWc6ICdUcmFpdCBQcmFpc2UnLFxuICAgICAgICBza2lsbERlbHRhOiAtMixcbiAgICAgICAgY2hhbGxlbmdlRGVsdGE6IC0xOCxcbiAgICAgICAgZ3JpdERlbHRhOiAtMTAsXG4gICAgICAgIGVmZmljYWN5RGVsdGE6IC02LFxuICAgICAgICB0YWtlYXdheTogJ0ZpeGVkIFRyYWl0IFRyYXA6IFByYWlzaW5nIFwibmF0dXJhbCBzbWFydHNcIiBtYWtlcyBsZWFybmVycyBmZWFyIGhhcmQgcHJvYmxlbXMgYW5kIHJldHJlYXQgaW50byBCb3JlZG9tLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZkMScsXG4gICAgICAgIHRleHQ6ICdcIlNvbWUgcGVvcGxlIGp1c3QgYXJlblxcJ3Qgd2lyZWQgZm9yIGxvZ2ljIHB1enpsZXNcdTIwMTRtYXliZSBza2lwIHRoaXMgc3ViamVjdC5cIicsXG4gICAgICAgIG1pbmRzZXRUeXBlOiAnZml4ZWRfZGVmaWNpdCcsXG4gICAgICAgIHRhZzogJ0ZpeGVkIExhYmVsJyxcbiAgICAgICAgc2tpbGxEZWx0YTogLTQsXG4gICAgICAgIGNoYWxsZW5nZURlbHRhOiA4LFxuICAgICAgICBncml0RGVsdGE6IC0xNixcbiAgICAgICAgZWZmaWNhY3lEZWx0YTogLTE1LFxuICAgICAgICB0YWtlYXdheTogJ0ZpeGVkIERlZmljaXQ6IExhYmVsaW5nIGFiaWxpdHkgYXMgcGVybWFuZW50IGNydXNoZXMgU2VsZi1FZmZpY2FjeSBhbmQgc3Bpa2VzIEFueGlldHkuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2Jfc3RyYXRlZ3lfd2FsbCcsXG4gICAgbGVhcm5lclRob3VnaHQ6ICdcIk15IGZpcnN0IHN0cmF0ZWd5IGRpZG5cXCd0IHdvcmsgYXQgYWxsLiBJXFwnbSB0b3RhbGx5IHN0dWNrIVwiJyxcbiAgICBjb250ZXh0OiAnQSBzaW11bGF0ZWQgc2V0YmFjayBkdXJpbmcgYSB0cmlja3kgcHV6emxlLiBIb3cgZG8geW91IGNvYWNoIHRoZW0/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzInLFxuICAgICAgICB0ZXh0OiAnXCJBd2Vzb21lXHUyMDE0eW91IGp1c3QgcnVsZWQgb3V0IG9uZSBwYXRoISBXaGF0IGRpZmZlcmVudCBzdHJhdGVneSBvciBkaWFncmFtIGNvdWxkIHdlIHRyeSBuZXh0P1wiJyxcbiAgICAgICAgbWluZHNldFR5cGU6ICdncm93dGgnLFxuICAgICAgICB0YWc6ICdTdHJhdGVneSBTaGlmdCcsXG4gICAgICAgIHNraWxsRGVsdGE6IDgsXG4gICAgICAgIGNoYWxsZW5nZURlbHRhOiAwLFxuICAgICAgICBncml0RGVsdGE6IDE1LFxuICAgICAgICBlZmZpY2FjeURlbHRhOiAxMSxcbiAgICAgICAgdGFrZWF3YXk6ICdEZWxpYmVyYXRlIFByYWN0aWNlOiBDZWxlYnJhdGluZyBzdHJhdGVneSBwaXZvdHMgdGVhY2hlcyBsZWFybmVycyB0aGF0IGdldHRpbmcgc3R1Y2sgaXMgcGFydCBvZiBtYXN0ZXJ5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Z0MicsXG4gICAgICAgIHRleHQ6ICdcIllvdVxcJ3JlIGEgZ2VuaXVzIHdoZW4gaXRcXCdzIGVhc3lcdTIwMTRqdXN0IHRydXN0IHlvdXIgZ3V0IGFuZCBndWVzcyBxdWlja2x5IVwiJyxcbiAgICAgICAgbWluZHNldFR5cGU6ICdmaXhlZF90cmFpdCcsXG4gICAgICAgIHRhZzogJ1RyYWl0IFByYWlzZScsXG4gICAgICAgIHNraWxsRGVsdGE6IC0xLFxuICAgICAgICBjaGFsbGVuZ2VEZWx0YTogLTE0LFxuICAgICAgICBncml0RGVsdGE6IC05LFxuICAgICAgICBlZmZpY2FjeURlbHRhOiAtNSxcbiAgICAgICAgdGFrZWF3YXk6ICdGaXhlZCBQcmFpc2U6IFRlbGxpbmcga2lkcyB0byByZWx5IG9uIFwiZ2VuaXVzIGluc3RpbmN0c1wiIGRpc2NvdXJhZ2VzIG1ldGhvZGljYWwgcHJvYmxlbS1zb2x2aW5nLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZkMicsXG4gICAgICAgIHRleHQ6ICdcIklmIHlvdSBkb25cXCd0IHNlZSBpdCBpbW1lZGlhdGVseSwgeW91IHByb2JhYmx5IGFyZW5cXCd0IHJlYWR5IGZvciB0aGlzIGdyYWRlIGxldmVsLlwiJyxcbiAgICAgICAgbWluZHNldFR5cGU6ICdmaXhlZF9kZWZpY2l0JyxcbiAgICAgICAgdGFnOiAnRml4ZWQgTGFiZWwnLFxuICAgICAgICBza2lsbERlbHRhOiAtMyxcbiAgICAgICAgY2hhbGxlbmdlRGVsdGE6IDEwLFxuICAgICAgICBncml0RGVsdGE6IC0xNSxcbiAgICAgICAgZWZmaWNhY3lEZWx0YTogLTE0LFxuICAgICAgICB0YWtlYXdheTogJ0ZpeGVkIE1pbmRzZXQ6IEVxdWF0aW5nIHNwZWVkIHdpdGggaW50ZWxsaWdlbmNlIHRyaWdnZXJzIHBhbmljIGFuZCBhdm9pZGFuY2UuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2JfY29tcGFyZV9wZWVycycsXG4gICAgbGVhcm5lclRob3VnaHQ6ICdcIk15IGZyaWVuZCBzb2x2ZWQgdGhpcyBpbiB0ZW4gc2Vjb25kcy4gSSBmZWVsIGR1bWIgdGFraW5nIHNvIGxvbmcuXCInLFxuICAgIGNvbnRleHQ6ICdTb2NpYWwgY29tcGFyaXNvbiBpcyBzaGFraW5nIHRoZWlyIGNvbmZpZGVuY2UuIFBpY2sgdGhlIGJlc3QgY29hY2hpbmcgcHJvbXB0OicsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2czJyxcbiAgICAgICAgdGV4dDogJ1wiRGVlcCBsZWFybmluZyBpc25cXCd0IGEgcmFjZVx1MjAxNGNvbXBhcmUgeW91cnNlbGYgdG8geWVzdGVyZGF5XFwncyB5b3UuIExvb2sgaG93IGZhciB5b3VyIFNraWxsIGdyZXchXCInLFxuICAgICAgICBtaW5kc2V0VHlwZTogJ2dyb3d0aCcsXG4gICAgICAgIHRhZzogJ0dyb3d0aCBGb2N1cycsXG4gICAgICAgIHNraWxsRGVsdGE6IDYsXG4gICAgICAgIGNoYWxsZW5nZURlbHRhOiAwLFxuICAgICAgICBncml0RGVsdGE6IDE0LFxuICAgICAgICBlZmZpY2FjeURlbHRhOiAxNCxcbiAgICAgICAgdGFrZWF3YXk6ICdJbnRyaW5zaWMgTW90aXZhdGlvbjogRm9jdXNpbmcgb24gcGVyc29uYWwgcHJvZ3Jlc3MgaW5zdGVhZCBvZiBzdGF0dXMga2VlcHMgRmxvdyBzdXN0YWluYWJsZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmdDMnLFxuICAgICAgICB0ZXh0OiAnXCJZb3VcXCdyZSBqdXN0IGFzIG5hdHVyYWxseSBnaWZ0ZWQgYXMgdGhlbVx1MjAxNGxldFxcJ3MgcGljayBhIHB1enpsZSB5b3UgYWxyZWFkeSBrbm93IHRvIHByb3ZlIGl0LlwiJyxcbiAgICAgICAgbWluZHNldFR5cGU6ICdmaXhlZF90cmFpdCcsXG4gICAgICAgIHRhZzogJ1RyYWl0IFByYWlzZScsXG4gICAgICAgIHNraWxsRGVsdGE6IC0yLFxuICAgICAgICBjaGFsbGVuZ2VEZWx0YTogLTE2LFxuICAgICAgICBncml0RGVsdGE6IC0xMSxcbiAgICAgICAgZWZmaWNhY3lEZWx0YTogLTcsXG4gICAgICAgIHRha2Vhd2F5OiAnUGVyZm9ybWFuY2UgVHJhcDogUHJvdmluZyB5b3UgbG9vayBzbWFydCBieSBwaWNraW5nIGVhc3kgdGFza3MgYmxvY2tzIHJlYWwgZ3Jvd3RoLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZkMycsXG4gICAgICAgIHRleHQ6ICdcIldlbGwsIHNvbWUgY2xhc3NtYXRlcyBqdXN0IGhhdmUgYSBuYXR1cmFsIG1hdGggYnJhaW4gYW5kIG90aGVycyBkb25cXCd0LlwiJyxcbiAgICAgICAgbWluZHNldFR5cGU6ICdmaXhlZF9kZWZpY2l0JyxcbiAgICAgICAgdGFnOiAnRml4ZWQgTGFiZWwnLFxuICAgICAgICBza2lsbERlbHRhOiAtNCxcbiAgICAgICAgY2hhbGxlbmdlRGVsdGE6IDksXG4gICAgICAgIGdyaXREZWx0YTogLTE1LFxuICAgICAgICBlZmZpY2FjeURlbHRhOiAtMTYsXG4gICAgICAgIHRha2Vhd2F5OiAnRml4ZWQgQXR0cmlidXRpb246IFRoZSBcIm1hdGggYnJhaW5cIiBteXRoIGxvd2VycyBtb3RpdmF0aW9uIGFuZCBncml0IGFjcm9zcyBLXHUyMDEzMTIgY2xhc3Nyb29tcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYl9hbG1vc3RfdGhlcmUnLFxuICAgIGxlYXJuZXJUaG91Z2h0OiAnXCJJIGFsbW9zdCBoYWQgaXQsIHRoZW4gbWlzc2VkIHRoZSBsYXN0IHN0ZXAhIFdoYXQgYSB3YXN0ZSBvZiB0aW1lLlwiJyxcbiAgICBjb250ZXh0OiAnQSBuZWFyLW1pc3Mgc2V0YmFjayEgR3VpZGUgdGhlaXIgYXR0cmlidXRpb246JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzQnLFxuICAgICAgICB0ZXh0OiAnXCJZb3UgbmFpbGVkIHRoZSBmaXJzdCB0aHJlZSBzdGVwcyEgVGhhdCBcXCdhbG1vc3RcXCcgbWVhbnMgeW91XFwncmUgcmlnaHQgb24gdGhlIGVkZ2Ugb2YgbWFzdGVyeVx1MjAxNG5vdCB0aGVyZSBZRVQuXCInLFxuICAgICAgICBtaW5kc2V0VHlwZTogJ2dyb3d0aCcsXG4gICAgICAgIHRhZzogJ1Bvd2VyIG9mIFlFVCcsXG4gICAgICAgIHNraWxsRGVsdGE6IDgsXG4gICAgICAgIGNoYWxsZW5nZURlbHRhOiAwLFxuICAgICAgICBncml0RGVsdGE6IDE2LFxuICAgICAgICBlZmZpY2FjeURlbHRhOiAxMyxcbiAgICAgICAgdGFrZWF3YXk6ICdUaGUgUG93ZXIgb2YgXCJZZXRcIjogSGlnaGxpZ2h0aW5nIHNwZWNpZmljIHByb2dyZXNzIHR1cm5zIG5lYXItbWlzc2VzIGludG8gZnVlbCBmb3IgdGhlIG5leHQgYXR0ZW1wdC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmdDQnLFxuICAgICAgICB0ZXh0OiAnXCJTbWFydCBzdHVkZW50cyBzaG91bGRuXFwndCBtaXNzIHRoZSBmaW5hbCBzdGVwXHUyMDE0YmUgbW9yZSBjYXJlZnVsIHNvIHlvdSBrZWVwIHlvdXIgcGVyZmVjdCBzdHJlYWsuXCInLFxuICAgICAgICBtaW5kc2V0VHlwZTogJ2ZpeGVkX3RyYWl0JyxcbiAgICAgICAgdGFnOiAnUGVyZmVjdGlvbmlzbScsXG4gICAgICAgIHNraWxsRGVsdGE6IC0yLFxuICAgICAgICBjaGFsbGVuZ2VEZWx0YTogMTIsXG4gICAgICAgIGdyaXREZWx0YTogLTEwLFxuICAgICAgICBlZmZpY2FjeURlbHRhOiAtMTAsXG4gICAgICAgIHRha2Vhd2F5OiAnUGVyZmVjdGlvbmlzbSBQcmVzc3VyZTogTGlua2luZyBzZWxmLXdvcnRoIHRvIGZsYXdsZXNzIHNjb3JlcyBwdXNoZXMgbGVhcm5lcnMgc3RyYWlnaHQgaW50byBBbnhpZXR5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZkNCcsXG4gICAgICAgIHRleHQ6ICdcIkd1ZXNzIHRoaXMgdG9waWMgaXMganVzdCBhYm92ZSB5b3VyIG5hdHVyYWwgY2VpbGluZy5cIicsXG4gICAgICAgIG1pbmRzZXRUeXBlOiAnZml4ZWRfZGVmaWNpdCcsXG4gICAgICAgIHRhZzogJ0ZpeGVkIExhYmVsJyxcbiAgICAgICAgc2tpbGxEZWx0YTogLTQsXG4gICAgICAgIGNoYWxsZW5nZURlbHRhOiAxMCxcbiAgICAgICAgZ3JpdERlbHRhOiAtMTQsXG4gICAgICAgIGVmZmljYWN5RGVsdGE6IC0xNSxcbiAgICAgICAgdGFrZWF3YXk6ICdGaXhlZCBDZWlsaW5nIE15dGg6IFNraWxscyBhcmUgZWxhc3RpY1x1MjAxNGRlbGliZXJhdGUgcHJhY3RpY2UgcmFpc2VzIHdoYXQgZmVlbHMgcG9zc2libGUgZXZlcnkgd2Vlay4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IEZsb2F0aW5nVGV4dCwgRmxvd1pvbmUsIFNwYXJrUGFydGljbGUsIFRyYWlsUG9pbnQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBHcmFwaFJlbmRlclNuYXBzaG90IHtcbiAgYW1iaWVudE1vZGU6IGJvb2xlYW47XG4gIHNraWxsOiBudW1iZXI7XG4gIGNoYWxsZW5nZTogbnVtYmVyO1xuICB0YXJnZXRTa2lsbDogbnVtYmVyO1xuICBmbG93SGFsZldpZHRoOiBudW1iZXI7XG4gIHpvbmU6IEZsb3dab25lO1xuICBmbG93U3RyZWFrOiBudW1iZXI7XG4gIHBvcnRyYWl0SW5kZXg6IG51bWJlcjtcbiAgYWNjZW50Q29sb3I6IHN0cmluZztcbiAgbGVhcm5lck5hbWU6IHN0cmluZztcbiAgdHJhaWw6IFRyYWlsUG9pbnRbXTtcbiAgaGlnaGxpZ2h0R3JhcGg6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBGbG93R3JhcGhDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSA2MDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNDgwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgcHJpdmF0ZSBwb3J0cmFpdFNoZWV0OiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9ydHJhaXRMb2FkZWQgPSBmYWxzZTtcblxuICAvLyBTbW9vdGggc3ByaW5nLWludGVycG9sYXRlZCBkaXNwbGF5IGNvb3JkaW5hdGVzICgwLi4xMDApXG4gIHByaXZhdGUgZGlzcFNraWxsID0gMjQ7XG4gIHByaXZhdGUgZGlzcENoYWxsZW5nZSA9IDE2O1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBmbG9hdFRleHRzOiBGbG9hdGluZ1RleHRbXSA9IFtdO1xuXG4gIC8vIEdyYXBoIHBsb3QgYXJlYSBpbiBDU1MgcGl4ZWxzXG4gIHByaXZhdGUgcGxvdCA9IHsgbGVmdDogNTYsIHRvcDogMjgsIHdpZHRoOiA0ODAsIGhlaWdodDogMzgwIH07XG4gIHByaXZhdGUgZHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBvbkNoYWxsZW5nZURyYWc6ICgoY2hhbGxlbmdlOiBudW1iZXIpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgb25DaGFsbGVuZ2VEcmFnPzogKGNoYWxsZW5nZTogbnVtYmVyKSA9PiB2b2lkKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignMkQgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMub25DaGFsbGVuZ2VEcmFnID0gb25DaGFsbGVuZ2VEcmFnID8/IG51bGw7XG5cbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcuc3JjID0gJ2Fzc2V0cy9zcHJpdGVzL2xlYXJuZXJzX3NoZWV0XzR4MS5wbmcnO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLnBvcnRyYWl0U2hlZXQgPSBpbWc7XG4gICAgICB0aGlzLnBvcnRyYWl0TG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuXG4gICAgdGhpcy5iaW5kUG9pbnRlcigpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgaWYgKHR5cGVvZiBSZXNpemVPYnNlcnZlciAhPT0gJ3VuZGVmaW5lZCcgJiYgdGhpcy5jYW52YXMucGFyZW50RWxlbWVudCkge1xuICAgICAgY29uc3Qgcm8gPSBuZXcgUmVzaXplT2JzZXJ2ZXIoKCkgPT4gdGhpcy5yZXNpemUoKSk7XG4gICAgICByby5vYnNlcnZlKHRoaXMuY2FudmFzLnBhcmVudEVsZW1lbnQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZFBvaW50ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgdXBkYXRlRnJvbUNsaWVudCA9IChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLm9uQ2hhbGxlbmdlRHJhZykgcmV0dXJuO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgaWYgKFxuICAgICAgICB4ID49IHRoaXMucGxvdC5sZWZ0IC0gMTQgJiZcbiAgICAgICAgeCA8PSB0aGlzLnBsb3QubGVmdCArIHRoaXMucGxvdC53aWR0aCArIDE0ICYmXG4gICAgICAgIHkgPj0gdGhpcy5wbG90LnRvcCAtIDE0ICYmXG4gICAgICAgIHkgPD0gdGhpcy5wbG90LnRvcCArIHRoaXMucGxvdC5oZWlnaHQgKyAxNFxuICAgICAgKSB7XG4gICAgICAgIGNvbnN0IG5vcm1ZID0gMSAtICh5IC0gdGhpcy5wbG90LnRvcCkgLyB0aGlzLnBsb3QuaGVpZ2h0O1xuICAgICAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5yb3VuZChNYXRoLm1heCg1LCBNYXRoLm1pbig5OCwgbm9ybVkgKiAxMDApKSk7XG4gICAgICAgIHRoaXMub25DaGFsbGVuZ2VEcmFnKGNsYW1wZWQpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlPy4oZS5wb2ludGVySWQpO1xuICAgICAgdXBkYXRlRnJvbUNsaWVudChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgfSk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nKSByZXR1cm47XG4gICAgICB1cGRhdGVGcm9tQ2xpZW50KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9KTtcbiAgICBjb25zdCBlbmREcmFnID0gKCkgPT4ge1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgIH07XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwYXJlbnQgPSB0aGlzLmNhbnZhcy5wYXJlbnRFbGVtZW50O1xuICAgIGNvbnN0IHJlY3QgPSBwYXJlbnQgPyBwYXJlbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkgOiB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMjAwLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMTA1LCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gdztcbiAgICB0aGlzLmhlaWdodCA9IGg7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7d31weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7aH1weGA7XG5cbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDM4MCB8fCBoIDwgMjYwO1xuICAgIGNvbnN0IHBhZExlZnQgPSBjb21wYWN0ID8gNDIgOiA1NjtcbiAgICBjb25zdCBwYWRSaWdodCA9IGNvbXBhY3QgPyAxNiA6IDI0O1xuICAgIGNvbnN0IHBhZFRvcCA9IGNvbXBhY3QgPyAyMCA6IDI4O1xuICAgIGNvbnN0IHBhZEJvdHRvbSA9IGNvbXBhY3QgPyAzOCA6IDQ4O1xuICAgIHRoaXMucGxvdCA9IHtcbiAgICAgIGxlZnQ6IHBhZExlZnQsXG4gICAgICB0b3A6IHBhZFRvcCxcbiAgICAgIHdpZHRoOiBNYXRoLm1heCgxMjAsIHcgLSBwYWRMZWZ0IC0gcGFkUmlnaHQpLFxuICAgICAgaGVpZ2h0OiBNYXRoLm1heCgxMDAsIGggLSBwYWRUb3AgLSBwYWRCb3R0b20pLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc25hcFRvKHNraWxsOiBudW1iZXIsIGNoYWxsZW5nZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5kaXNwU2tpbGwgPSBza2lsbDtcbiAgICB0aGlzLmRpc3BDaGFsbGVuZ2UgPSBjaGFsbGVuZ2U7XG4gIH1cblxuICBwdWJsaWMgdG9QaXhlbChza2lsbDogbnVtYmVyLCBjaGFsbGVuZ2U6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMucGxvdC5sZWZ0ICsgKHNraWxsIC8gMTAwKSAqIHRoaXMucGxvdC53aWR0aCxcbiAgICAgIHk6IHRoaXMucGxvdC50b3AgKyAoMSAtIGNoYWxsZW5nZSAvIDEwMCkgKiB0aGlzLnBsb3QuaGVpZ2h0LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZW1pdEJ1cnN0KFxuICAgIHNraWxsOiBudW1iZXIsXG4gICAgY2hhbGxlbmdlOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBjb3VudCA9IDIwLFxuICAgIGxhYmVsPzogc3RyaW5nLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwdCA9IHRoaXMudG9QaXhlbChza2lsbCwgY2hhbGxlbmdlKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDU7XG4gICAgICBjb25zdCBzcGVlZCA9IDQyICsgTWF0aC5yYW5kb20oKSAqIDEyNTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBwdC54LFxuICAgICAgICB5OiBwdC55LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDE4LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgICAgc2l6ZTogMi4yICsgTWF0aC5yYW5kb20oKSAqIDMuNCxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGdsb3c6IHRydWUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKGxhYmVsKSB7XG4gICAgICB0aGlzLmZsb2F0VGV4dHMucHVzaCh7XG4gICAgICAgIHg6IHB0LngsXG4gICAgICAgIHk6IHB0LnkgLSAyNixcbiAgICAgICAgdnk6IC0zNixcbiAgICAgICAgdGV4dDogbGFiZWwsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLjQ1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlciwgc25hcDogR3JhcGhSZW5kZXJTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcblxuICAgIGNvbnN0IHRhcmdldFMgPSBzbmFwLmFtYmllbnRNb2RlXG4gICAgICA/IDUwICsgTWF0aC5zaW4odGhpcy50aW1lICogMC41NSkgKiAzMFxuICAgICAgOiBzbmFwLnNraWxsO1xuICAgIGNvbnN0IHRhcmdldEMgPSBzbmFwLmFtYmllbnRNb2RlXG4gICAgICA/IHRhcmdldFMgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiAxLjMpICogN1xuICAgICAgOiBzbmFwLmNoYWxsZW5nZTtcblxuICAgIGNvbnN0IGVhc2UgPSBNYXRoLm1pbigxLCBkdCAqIDguNSk7XG4gICAgdGhpcy5kaXNwU2tpbGwgKz0gKHRhcmdldFMgLSB0aGlzLmRpc3BTa2lsbCkgKiBlYXNlO1xuICAgIHRoaXMuZGlzcENoYWxsZW5nZSArPSAodGFyZ2V0QyAtIHRoaXMuZGlzcENoYWxsZW5nZSkgKiBlYXNlO1xuXG4gICAgLy8gRW1pdCBhbWJpZW50IGNvbWJvIHNwYXJrcyB3aGlsZSBpbiBGbG93IFN0YXRlXG4gICAgaWYgKChzbmFwLmFtYmllbnRNb2RlIHx8IHNuYXAuem9uZSA9PT0gJ2Zsb3cnKSAmJiBNYXRoLnJhbmRvbSgpIDwgZHQgKiAoc25hcC5hbWJpZW50TW9kZSA/IDEwIDogNyArIHNuYXAuZmxvd1N0cmVhayAqIDMpKSB7XG4gICAgICBjb25zdCBwdCA9IHRoaXMudG9QaXhlbCh0aGlzLmRpc3BTa2lsbCwgdGhpcy5kaXNwQ2hhbGxlbmdlKTtcbiAgICAgIGNvbnN0IGNvbCA9IE1hdGgucmFuZG9tKCkgPCAwLjU1ID8gJyMyMmQzZWUnIDogJyNmYmJmMjQnO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHg6IHB0LnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOCxcbiAgICAgICAgeTogcHQueSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4LFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjgsXG4gICAgICAgIHZ5OiAtMTggLSBNYXRoLnJhbmRvbSgpICogMzIsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNyArIE1hdGgucmFuZG9tKCkgKiAwLjYsXG4gICAgICAgIHNpemU6IDEuOCArIE1hdGgucmFuZG9tKCkgKiAyLjYsXG4gICAgICAgIGNvbG9yOiBjb2wsXG4gICAgICAgIGdsb3c6IHRydWUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTY7XG4gICAgICBwLnZ5ICo9IDAuOTY7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGZsb2F0aW5nIGNhbGxvdXQgdGV4dHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdFRleHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy5mbG9hdFRleHRzW2ldO1xuICAgICAgZi5saWZlICs9IGR0O1xuICAgICAgaWYgKGYubGlmZSA+PSBmLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5mbG9hdFRleHRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBmLnkgKz0gZi52eSAqIGR0O1xuICAgICAgZi52eSAqPSAwLjk0O1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc25hcDogR3JhcGhSZW5kZXJTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICBjb25zdCB7IGxlZnQsIHRvcCwgd2lkdGg6IHB3LCBoZWlnaHQ6IHBoIH0gPSB0aGlzLnBsb3Q7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMud2lkdGggPCAzODAgfHwgdGhpcy5oZWlnaHQgPCAyNjA7XG5cbiAgICAvLyAxLiBQbG90IGNhcmQgaW5uZXIgYmFja2luZ1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMywgMjEsIDM1LCAwLjg2KSc7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBsZWZ0LCB0b3AsIHB3LCBwaCwgMTIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDbGlwIHRvIHBsb3QgYXJlYSBmb3Igem9uZXMsIGdyaWQsIGFuZCBGbG93IENoYW5uZWxcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgbGVmdCwgdG9wLCBwdywgcGgsIDEyKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgYncgPSBzbmFwLmZsb3dIYWxmV2lkdGg7XG5cbiAgICAvLyAyLiBBbnhpZXR5IC8gRnJ1c3RyYXRpb24gWm9uZSAodG9wLWxlZnQgcG9seWdvbilcbiAgICBjb25zdCBwVG9wTGVmdCA9IHRoaXMudG9QaXhlbCgwLCAxMDApO1xuICAgIGNvbnN0IHBVcHBlckxlZnQgPSB0aGlzLnRvUGl4ZWwoMCwgYncpO1xuICAgIGNvbnN0IHBVcHBlclRvcCA9IHRoaXMudG9QaXhlbCgxMDAgLSBidywgMTAwKTtcbiAgICBjb25zdCBhbnhHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KGxlZnQsIHRvcCwgbGVmdCArIHB3ICogMC42LCB0b3AgKyBwaCAqIDAuNik7XG4gICAgYW54R3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQ0LCA2MywgOTQsIDAuMjQpJyk7XG4gICAgYW54R3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjQ0LCA2MywgOTQsIDAuMDQpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGFueEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocFRvcExlZnQueCwgcFRvcExlZnQueSk7XG4gICAgY3R4LmxpbmVUbyhwVXBwZXJUb3AueCwgcFVwcGVyVG9wLnkpO1xuICAgIGN0eC5saW5lVG8ocFVwcGVyTGVmdC54LCBwVXBwZXJMZWZ0LnkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gMy4gQm9yZWRvbSAvIEFwYXRoeSBab25lIChib3R0b20tcmlnaHQgcG9seWdvbilcbiAgICBjb25zdCBwQm90UmlnaHQgPSB0aGlzLnRvUGl4ZWwoMTAwLCAwKTtcbiAgICBjb25zdCBwTG93ZXJCb3QgPSB0aGlzLnRvUGl4ZWwoYncsIDApO1xuICAgIGNvbnN0IHBMb3dlclJpZ2h0ID0gdGhpcy50b1BpeGVsKDEwMCwgMTAwIC0gYncpO1xuICAgIGNvbnN0IGJvckdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQobGVmdCArIHB3LCB0b3AgKyBwaCwgbGVmdCArIHB3ICogMC40LCB0b3AgKyBwaCAqIDAuNCk7XG4gICAgYm9yR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yMiknKTtcbiAgICBib3JHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjA0KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBib3JHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBCb3RSaWdodC54LCBwQm90UmlnaHQueSk7XG4gICAgY3R4LmxpbmVUbyhwTG93ZXJCb3QueCwgcExvd2VyQm90LnkpO1xuICAgIGN0eC5saW5lVG8ocExvd2VyUmlnaHQueCwgcExvd2VyUmlnaHQueSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyA0LiBHbG93aW5nIERpYWdvbmFsIEZsb3cgQ2hhbm5lbCBCYW5kXG4gICAgY29uc3QgcDAwID0gdGhpcy50b1BpeGVsKDAsIDApO1xuICAgIGNvbnN0IHAxMSA9IHRoaXMudG9QaXhlbCgxMDAsIDEwMCk7XG4gICAgY29uc3QgZmxvd0dyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocDAwLngsIHAwMC55LCBwMTEueCwgcDExLnkpO1xuICAgIGNvbnN0IHB1bHNlID0gMC44NSArIE1hdGguc2luKHRoaXMudGltZSAqIDIuNikgKiAwLjE1O1xuICAgIGZsb3dHcmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgzNCwgMjExLCAyMzgsICR7MC4xOCAqIHB1bHNlfSlgKTtcbiAgICBmbG93R3JhZC5hZGRDb2xvclN0b3AoMC41LCBgcmdiYSg1NiwgMTg5LCAyNDgsICR7MC4yNCAqIHB1bHNlfSlgKTtcbiAgICBmbG93R3JhZC5hZGRDb2xvclN0b3AoMSwgYHJnYmEoMjUxLCAxOTEsIDM2LCAkezAuMjggKiBwdWxzZX0pYCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGZsb3dHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHAwMC54LCBwMDAueSk7XG4gICAgY3R4LmxpbmVUbyhwVXBwZXJMZWZ0LngsIHBVcHBlckxlZnQueSk7XG4gICAgY3R4LmxpbmVUbyhwVXBwZXJUb3AueCwgcFVwcGVyVG9wLnkpO1xuICAgIGN0eC5saW5lVG8ocDExLngsIHAxMS55KTtcbiAgICBjdHgubGluZVRvKHBMb3dlclJpZ2h0LngsIHBMb3dlclJpZ2h0LnkpO1xuICAgIGN0eC5saW5lVG8ocExvd2VyQm90LngsIHBMb3dlckJvdC55KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEdsb3dpbmcgZGlhZ29uYWwgYm9yZGVyIGxpbmVzIG9mIEZsb3cgQ2hhbm5lbFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjcyKSc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmQzZWUnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocFVwcGVyTGVmdC54LCBwVXBwZXJMZWZ0LnkpO1xuICAgIGN0eC5saW5lVG8ocFVwcGVyVG9wLngsIHBVcHBlclRvcC55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNzIpJztcbiAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwTG93ZXJCb3QueCwgcExvd2VyQm90LnkpO1xuICAgIGN0eC5saW5lVG8ocExvd2VyUmlnaHQueCwgcExvd2VyUmlnaHQueSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDZW50ZXIgZGFzaGVkIGdvbGRlbiBpZGVhbCBkaWFnb25hbCArIGFuaW1hdGVkIGVuZXJneSBjaGV2cm9uc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA4XSk7XG4gICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXRoaXMudGltZSAqIDI0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NCwgMjQzLCAxOTksIDAuNDIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHAwMC54LCBwMDAueSk7XG4gICAgY3R4LmxpbmVUbyhwMTEueCwgcDExLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNS4gQ3Jpc3AgY29vcmRpbmF0ZSBncmlkIGxpbmVzIChldmVyeSAyMClcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE0KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChsZXQgdiA9IDIwOyB2IDw9IDgwOyB2ICs9IDIwKSB7XG4gICAgICBjb25zdCBneCA9IGxlZnQgKyAodiAvIDEwMCkgKiBwdztcbiAgICAgIGNvbnN0IGd5ID0gdG9wICsgKDEgLSB2IC8gMTAwKSAqIHBoO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhneCwgdG9wKTtcbiAgICAgIGN0eC5saW5lVG8oZ3gsIHRvcCArIHBoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8obGVmdCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyhsZWZ0ICsgcHcsIGd5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyA2LiBab25lIExhYmVsc1xuICAgIGNvbnN0IGxhYmVsRm9udCA9IGNvbXBhY3QgPyAnNzAwIDEwcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJyA6ICc3MDAgMTJweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5mb250ID0gbGFiZWxGb250O1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTMsIDE2NCwgMTc1LCAwLjg4KSc7XG4gICAgY3R4LmZpbGxUZXh0KCdBTlhJRVRZIC8gRlJVU1RSQVRJT04nLCBsZWZ0ICsgMTIsIHRvcCArIDEwKTtcblxuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjAzLCAyMTMsIDIyNSwgMC43OCknO1xuICAgIGN0eC5maWxsVGV4dCgnQk9SRURPTSAvIEFQQVRIWScsIGxlZnQgKyBwdyAtIDEyLCB0b3AgKyBwaCAtIDEwKTtcblxuICAgIC8vIFJvdGF0ZWQgRkxPVyBDSEFOTkVMIGxhYmVsIGFsb25nIGRpYWdvbmFsXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBtaWQgPSB0aGlzLnRvUGl4ZWwoNTIsIDUyKTtcbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIoLXBoLCBwdyk7XG4gICAgY3R4LnRyYW5zbGF0ZShtaWQueCwgbWlkLnkpO1xuICAgIGN0eC5yb3RhdGUoYW5nbGUpO1xuICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTFweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnIDogJzcwMCAxM3B4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjI0LCAyNDIsIDI1NCwgMC43OCknO1xuICAgIGN0eC5maWxsVGV4dCgnXHUyNzI2ICBGTE9XIENIQU5ORUwgIFx1MjcyNicsIDAsIDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA3LiBUYXJnZXQgTWFzdGVyeSBHb2FsIFJpbmcgKHdoZW4gcGxheWluZylcbiAgICBpZiAoIXNuYXAuYW1iaWVudE1vZGUpIHtcbiAgICAgIGNvbnN0IHRhcmdldFB0ID0gdGhpcy50b1BpeGVsKHNuYXAudGFyZ2V0U2tpbGwsIHNuYXAudGFyZ2V0U2tpbGwpO1xuICAgICAgY29uc3QgdFB1bHNlID0gMSArIE1hdGguc2luKHRoaXMudGltZSAqIDMuNCkgKiAwLjEyO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmJiZjI0JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmYmJmMjQnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModGFyZ2V0UHQueCwgdGFyZ2V0UHQueSwgKGNvbXBhY3QgPyAxMSA6IDE0KSAqIHRQdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC4yKSc7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnNzAwIDlweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnIDogJzcwMCAxMHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZGU2OGEnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdib3R0b20nO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgICAgY3R4LmZpbGxUZXh0KGBHT0FMICR7c25hcC50YXJnZXRTa2lsbH1gLCB0YXJnZXRQdC54LCB0YXJnZXRQdC55IC0gKGNvbXBhY3QgPyAxNCA6IDE4KSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDguIEdsb3dpbmcgTGVhcm5pbmcgUGF0aCBUcmFpbFxuICAgIGlmICghc25hcC5hbWJpZW50TW9kZSAmJiBzbmFwLnRyYWlsLmxlbmd0aCA+IDApIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzbmFwLnRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHB0ID0gdGhpcy50b1BpeGVsKHNuYXAudHJhaWxbaV0uc2tpbGwsIHNuYXAudHJhaWxbaV0uY2hhbGxlbmdlKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHQueCwgcHQueSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhwdC54LCBwdC55KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGN1clB0ID0gdGhpcy50b1BpeGVsKHRoaXMuZGlzcFNraWxsLCB0aGlzLmRpc3BDaGFsbGVuZ2UpO1xuICAgICAgY3R4LmxpbmVUbyhjdXJQdC54LCBjdXJQdC55KTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjU1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMjJkM2VlJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gODtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQnJlYWRjcnVtYiBub2Rlc1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzbmFwLnRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHRwID0gc25hcC50cmFpbFtpXTtcbiAgICAgICAgY29uc3QgcHQgPSB0aGlzLnRvUGl4ZWwodHAuc2tpbGwsIHRwLmNoYWxsZW5nZSk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgICAgIHRwLnpvbmUgPT09ICdmbG93JyA/ICcjZmJiZjI0JyA6IHRwLnpvbmUgPT09ICdhbnhpZXR5JyA/ICcjZmI3MTg1JyA6ICcjOTRhM2I4JztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB0LngsIHB0LnksIDMuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA5LiBDcm9zc2hhaXIgZ3VpZGUgbGluZXMgZnJvbSBsZWFybmVyIHRva2VuIHRvIGF4ZXNcbiAgICBjb25zdCBjdXJQdCA9IHRoaXMudG9QaXhlbCh0aGlzLmRpc3BTa2lsbCwgdGhpcy5kaXNwQ2hhbGxlbmdlKTtcbiAgICBpZiAoIXNuYXAuYW1iaWVudE1vZGUpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuMjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhsZWZ0LCBjdXJQdC55KTtcbiAgICAgIGN0eC5saW5lVG8oY3VyUHQueCwgY3VyUHQueSk7XG4gICAgICBjdHgubGluZVRvKGN1clB0LngsIHRvcCArIHBoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gMTAuIENvbWJvIFNwYXJrIFBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgaWYgKHAuZ2xvdykge1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBwLmNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICB9XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUgKiAoMC40ICsgMC42ICogYWxwaGEpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAxMS4gTGVhcm5lciBBdmF0YXIgVG9rZW4gKG9yIEFtYmllbnQgT3JiIG9uIFRpdGxlIFNjcmVlbilcbiAgICBjb25zdCBhdXJhQ29sb3IgPVxuICAgICAgc25hcC5hbWJpZW50TW9kZSB8fCBzbmFwLnpvbmUgPT09ICdmbG93J1xuICAgICAgICA/ICcjMjJkM2VlJ1xuICAgICAgICA6IHNuYXAuem9uZSA9PT0gJ2FueGlldHknXG4gICAgICAgICAgPyAnI2ZiNzE4NSdcbiAgICAgICAgICA6ICcjOTRhM2I4JztcbiAgICBjb25zdCB0b2tlblIgPSBjb21wYWN0ID8gMTUgOiAyMDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gT3V0ZXIgcHVsc2luZyBhdXJhXG4gICAgY29uc3QgcmluZ1B1bHNlID0gMSArIE1hdGguc2luKHRoaXMudGltZSAqIDQuNSkgKiAwLjE0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGF1cmFDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gc25hcC56b25lID09PSAnZmxvdycgPyAzIDogMjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBhdXJhQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBzbmFwLnpvbmUgPT09ICdmbG93JyA/IDE2IDogODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjdXJQdC54LCBjdXJQdC55LCAodG9rZW5SICsgNCkgKiByaW5nUHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbm5lciBjaXJjdWxhciBiYWRnZVxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN1clB0LngsIGN1clB0LnksIHRva2VuUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBpZiAoIXNuYXAuYW1iaWVudE1vZGUgJiYgdGhpcy5wb3J0cmFpdExvYWRlZCAmJiB0aGlzLnBvcnRyYWl0U2hlZXQpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN1clB0LngsIGN1clB0LnksIHRva2VuUiAtIDEuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmNsaXAoKTtcbiAgICAgIGNvbnN0IHN4ID0gc25hcC5wb3J0cmFpdEluZGV4ICogMjU2O1xuICAgICAgY3R4LmRyYXdJbWFnZShcbiAgICAgICAgdGhpcy5wb3J0cmFpdFNoZWV0LFxuICAgICAgICBzeCxcbiAgICAgICAgMCxcbiAgICAgICAgMjU2LFxuICAgICAgICAyNTYsXG4gICAgICAgIGN1clB0LnggLSB0b2tlblIsXG4gICAgICAgIGN1clB0LnkgLSB0b2tlblIsXG4gICAgICAgIHRva2VuUiAqIDIsXG4gICAgICAgIHRva2VuUiAqIDIsXG4gICAgICApO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR2xvd2luZyBGbG93IG9yYiBmb3IgYW1iaWVudCB0aXRsZSBzY3JlZW5cbiAgICAgIGNvbnN0IG9yYkdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3VyUHQueCAtIDQsIGN1clB0LnkgLSA0LCAyLCBjdXJQdC54LCBjdXJQdC55LCB0b2tlblIpO1xuICAgICAgb3JiR3JhZC5hZGRDb2xvclN0b3AoMCwgJyNmZWYzYzcnKTtcbiAgICAgIG9yYkdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICcjMjJkM2VlJyk7XG4gICAgICBvcmJHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzAyODRjNycpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IG9yYkdyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN1clB0LngsIGN1clB0LnksIHRva2VuUiAtIDIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gQm9yZGVyIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzbmFwLnpvbmUgPT09ICdmbG93JyA/ICcjZmJiZjI0JyA6IGF1cmFDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN1clB0LngsIGN1clB0LnksIHRva2VuUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gMTIuIEZsb2F0aW5nIERlbHRhIENhbGxvdXRzXG4gICAgZm9yIChjb25zdCBmIG9mIHRoaXMuZmxvYXRUZXh0cykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gZi5saWZlIC8gZi5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTFweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnIDogJzcwMCAxM3B4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwOTBmMWEnO1xuICAgICAgY3R4LmZpbGxUZXh0KGYudGV4dCwgZi54ICsgMSwgZi55ICsgMSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZi5jb2xvcjtcbiAgICAgIGN0eC5maWxsVGV4dChmLnRleHQsIGYueCwgZi55KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTsgLy8gZW5kIHBsb3QgY2xpcFxuXG4gICAgLy8gMTMuIE91dGVyIHBsb3QgYm9yZGVyIChoaWdobGlnaHQgZ2xvdyBkdXJpbmcgdHV0b3JpYWwpXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGxlZnQsIHRvcCwgcHcsIHBoLCAxMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc25hcC5oaWdobGlnaHRHcmFwaFxuICAgICAgPyAnI2ZiYmYyNCdcbiAgICAgIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSBzbmFwLmhpZ2hsaWdodEdyYXBoID8gMi41IDogMS41O1xuICAgIGlmIChzbmFwLmhpZ2hsaWdodEdyYXBoKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDE0LiBBeGlzIFRpY2tzICYgTGFiZWxzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjY2JkNWUxJztcbiAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnNjAwIDlweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnIDogJzYwMCAxMXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBmb3IgKGxldCB2ID0gMDsgdiA8PSAxMDA7IHYgKz0gMjApIHtcbiAgICAgIGNvbnN0IGd4ID0gbGVmdCArICh2IC8gMTAwKSAqIHB3O1xuICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyh2KSwgZ3gsIHRvcCArIHBoICsgNik7XG4gICAgfVxuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBmb3IgKGxldCB2ID0gMDsgdiA8PSAxMDA7IHYgKz0gMjApIHtcbiAgICAgIGNvbnN0IGd5ID0gdG9wICsgKDEgLSB2IC8gMTAwKSAqIHBoO1xuICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyh2KSwgbGVmdCAtIDgsIGd5KTtcbiAgICB9XG5cbiAgICAvLyBYLUF4aXMgdGl0bGU6IFNLSUxMIExFVkVMXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnNzAwIDEwcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJyA6ICc3MDAgMTJweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KCdTS0lMTCBMRVZFTCAoMFx1MjAxMzEwMCkgIFx1MjE5MicsIGxlZnQgKyBwdyAvIDIsIHRoaXMuaGVpZ2h0IC0gNCk7XG5cbiAgICAvLyBZLUF4aXMgdGl0bGU6IENIQUxMRU5HRSBMRVZFTFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSgxNCwgdG9wICsgcGggLyAyKTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCgnQ0hBTExFTkdFIExFVkVMICgwXHUyMDEzMTAwKSAgXHUyMTkyJywgMCwgMCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgdyAtIHIsIHkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5LCB4ICsgdywgeSArIHIpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHkgKyBoLCB4ICsgdyAtIHIsIHkgKyBoKTtcbiAgICBjdHgubGluZVRvKHggKyByLCB5ICsgaCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcik7XG4gICAgY3R4LmxpbmVUbyh4LCB5ICsgcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSwgeCArIHIsIHkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBkb2pvQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIENPTkNFUFRTLFxuICBGTE9XX0hBTEZfV0lEVEhfQkFTRSxcbiAgTEVBUk5FUlMsXG4gIFBVWlpMRVMsXG4gIFNFVEJBQ0tfU0NFTkFSSU9TLFxuICBTVFVEWV9UT09MUyxcbiAgVFVUT1JJQUxfU1RFUFMsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBGbG93R3JhcGhDYW52YXMsIHR5cGUgR3JhcGhSZW5kZXJTbmFwc2hvdCB9IGZyb20gJy4vZ3JhcGhDYW52YXMnO1xuaW1wb3J0IHR5cGUge1xuICBBY3Rpdml0eVBoYXNlLFxuICBGZWVkYmFja09wdGlvbixcbiAgRmxvd1pvbmUsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVSdW50aW1lU3RhdGUsXG4gIEdhbWVTY3JlZW4sXG4gIExlYXJuZXJQcm9maWxlLFxuICBMb2dpY1B1enpsZSxcbiAgU2F2ZURhdGEsXG4gIFNldGJhY2tTY2VuYXJpbyxcbiAgVG9vbElkLFxuICBUcmFpbFBvaW50LFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U3RyZWFrOiAwLFxuICBjb21wbGV0ZWRTdGFnZXM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0dXRvcmlhbERvbmU6IGZhbHNlLFxufTtcblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBsbzogbnVtYmVyLCBoaTogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSwgdikpO1xufVxuXG5mdW5jdGlvbiBzaHVmZmxlPFQ+KGFycjogcmVhZG9ubHkgVFtdKTogVFtdIHtcbiAgY29uc3Qgb3V0ID0gWy4uLmFycl07XG4gIGZvciAobGV0IGkgPSBvdXQubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICBbb3V0W2ldLCBvdXRbal1dID0gW291dFtqXSwgb3V0W2ldXTtcbiAgfVxuICByZXR1cm4gb3V0O1xufVxuXG5jbGFzcyBGbG93U3RhdGVEb2pvQXBwIHtcbiAgcHJpdmF0ZSBncmFwaCE6IEZsb3dHcmFwaENhbnZhcztcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuXG4gIC8vIENvcmUgZ2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IEFjdGl2aXR5UGhhc2UgPSAnY29hY2hpbmcnO1xuICBwcml2YXRlIHN0YWdlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7IC8vIEdyaXQgLyBSZXNpbGllbmNlIGhlYXJ0c1xuICBwcml2YXRlIHNraWxsID0gMjQ7XG4gIHByaXZhdGUgY2hhbGxlbmdlID0gMTY7XG4gIHByaXZhdGUgZ3JpdCA9IDYwO1xuICBwcml2YXRlIGVmZmljYWN5ID0gNjA7XG4gIHByaXZhdGUgZmxvd1N0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFJ1blN0cmVhayA9IDA7XG4gIHByaXZhdGUgcHV6emxlc1NvbHZlZCA9IDA7XG4gIHByaXZhdGUgc3RhZ2VQdXp6bGVzQXR0ZW1wdGVkID0gMDtcbiAgcHJpdmF0ZSB1c2VkUHV6emxlSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgdXNlZFNldGJhY2tJZHggPSAwO1xuICBwcml2YXRlIHRyYWlsOiBUcmFpbFBvaW50W10gPSBbXTtcblxuICAvLyBTdHVkeSB0b29scyBzdGF0ZVxuICBwcml2YXRlIHRvb2xVc2VzTGVmdDogUmVjb3JkPFRvb2xJZCwgbnVtYmVyPiA9IHtcbiAgICBlcnJvcl9sb2c6IDIsXG4gICAgZmxhc2hjYXJkczogMixcbiAgICBmb2N1c190aW1lcjogMixcbiAgICBwZWVyX3N0dWR5OiAyLFxuICB9O1xuICBwcml2YXRlIGFjdGl2ZUVycm9yTG9nID0gZmFsc2U7XG4gIHByaXZhdGUgZmxhc2hjYXJkc1R1cm5zID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVGb2N1c1RpbWVyID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlUGVlckhpbnQgPSBmYWxzZTtcblxuICAvLyBDdXJyZW50IHB1enpsZSAvIHNldGJhY2sgLyBmZWVkYmFja1xuICBwcml2YXRlIGN1cnJlbnRQdXp6bGU6IExvZ2ljUHV6emxlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudFNldGJhY2s6IFNldGJhY2tTY2VuYXJpbyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNodWZmbGVkRmVlZGJhY2tPcHRpb25zOiBGZWVkYmFja09wdGlvbltdID0gW107XG4gIHByaXZhdGUgbGFzdEZlZWRiYWNrVGl0bGUgPSAnJztcbiAgcHJpdmF0ZSBsYXN0RmVlZGJhY2tCb2R5ID0gJyc7XG4gIHByaXZhdGUgbGFzdEZlZWRiYWNrR29vZCA9IHRydWU7XG4gIHByaXZhdGUgbGFzdEZlZWRiYWNrU3ViID0gJyc7XG5cbiAgLy8gVHV0b3JpYWwgJiBDb25jZXB0IHBvcC11cHNcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjb25jZXB0UXVldWU6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZXNzaW9uU2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG5cbiAgLy8gTG9vcFxuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RGcmFtZU1zID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgLy8gQ2FjaGVkIERPTVxuICBwcml2YXRlIGVsSHVkU3RhZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFNjb3JlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRTdHJlYWshOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZExpdmVzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRQb3J0cmFpdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkTGVhcm5lck5hbWUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZExlYXJuZXJTdWJqZWN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRab25lQmFkZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENoYWxsZW5nZUNvbnRyb2xzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDaGFsbGVuZ2VTbGlkZXIhOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGVsQ2hhbGxlbmdlVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNZXRlclNraWxsVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNZXRlclNraWxsQmFyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNZXRlckdyaXRWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1ldGVyR3JpdEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTWV0ZXJFZmZWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1ldGVyRWZmQmFyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBY3Rpdml0eVBhbmVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXRvcmlhbEJhbm5lciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0VGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dEJvZHkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blR1dE5leHQhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRpdGxlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGl0bGVCZXN0U2NvcmUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRpdGxlQmVzdFZhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdE92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRCYWRnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdFRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0UGxhaW4hOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRXaHkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRFeGFtcGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxHbG9zc2FyeU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEdsb3NzYXJ5TGlzdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRW5kT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRW5kQmFkZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEVuZFRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRTdW1tYXJ5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRTdGF0cyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuRW5kUHJpbWFyeSE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuRW5kU2Vjb25kYXJ5ITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHVibGljIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5jYWNoZURvbSgpO1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG5cbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmxvdy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmdyYXBoID0gbmV3IEZsb3dHcmFwaENhbnZhcyhjYW52YXMsIChuZXdDaGFsbGVuZ2UpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMucGhhc2UgPT09ICdjb2FjaGluZycgJiYgIXRoaXMuYWN0aXZlQ29uY2VwdElkKSB7XG4gICAgICAgIHRoaXMuc2V0Q2hhbGxlbmdlKG5ld0NoYWxsZW5nZSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICBhd2FpdCBkb2pvQXVkaW8uaW5pdCgpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgZGF0YSBkZWZlbnNpdmVseVxuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ2Zsb3dfZG9qb19zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgLi4ucmF3LFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gKHJhdy5oaWdoU2NvcmUgYXMgbnVtYmVyKSA6IDAsXG4gICAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0U3RyZWFrKSA/IChyYXcuYmVzdFN0cmVhayBhcyBudW1iZXIpIDogMCxcbiAgICAgIGNvbXBsZXRlZFN0YWdlczogQXJyYXkuaXNBcnJheShyYXc/LmNvbXBsZXRlZFN0YWdlcykgPyByYXcuY29tcGxldGVkU3RhZ2VzIDogW10sXG4gICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3Py5zZWVuQ29uY2VwdHMpID8gcmF3LnNlZW5Db25jZXB0cyA6IFtdLFxuICAgICAgdHV0b3JpYWxEb25lOiBCb29sZWFuKHJhdz8udHV0b3JpYWxEb25lKSxcbiAgICB9O1xuXG4gICAgaWYgKHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID4gMCkge1xuICAgICAgdGhpcy5lbFRpdGxlQmVzdFNjb3JlLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWZsZXgnO1xuICAgICAgdGhpcy5lbFRpdGxlQmVzdFZhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSk7XG4gICAgfVxuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIGZsb3dfZG9qb19zYXZlOiB7XG4gICAgICAgICAgLi4udGhpcy5zYXZlRGF0YSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RTdHJlYWssIHRoaXMuYmVzdFJ1blN0cmVhayksXG4gICAgICAgIH0sXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgICApO1xuXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMucmVuZGVyR2xvc3NhcnkoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmdyYXBoLnJlc2l6ZSgpKTtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgobm93KSA9PiB0aGlzLnRpY2sobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGNhY2hlRG9tKCk6IHZvaWQge1xuICAgIGNvbnN0IHEgPSA8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCA9PiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCkgYXMgVDtcbiAgICB0aGlzLmVsSHVkU3RhZ2UgPSBxKCdodWQtc3RhZ2UnKTtcbiAgICB0aGlzLmVsSHVkU2NvcmUgPSBxKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmVsSHVkU3RyZWFrID0gcSgnaHVkLXN0cmVhaycpO1xuICAgIHRoaXMuZWxIdWRMaXZlcyA9IHEoJ2h1ZC1saXZlcycpO1xuICAgIHRoaXMuZWxIdWRQb3J0cmFpdCA9IHEoJ2h1ZC1wb3J0cmFpdCcpO1xuICAgIHRoaXMuZWxIdWRMZWFybmVyTmFtZSA9IHEoJ2h1ZC1sZWFybmVyLW5hbWUnKTtcbiAgICB0aGlzLmVsSHVkTGVhcm5lclN1YmplY3QgPSBxKCdodWQtbGVhcm5lci1zdWJqZWN0Jyk7XG4gICAgdGhpcy5lbEh1ZFpvbmVCYWRnZSA9IHEoJ2h1ZC16b25lLWJhZGdlJyk7XG4gICAgdGhpcy5lbENoYWxsZW5nZUNvbnRyb2xzID0gcSgnY2hhbGxlbmdlLWNvbnRyb2xzJyk7XG4gICAgdGhpcy5lbENoYWxsZW5nZVNsaWRlciA9IHE8SFRNTElucHV0RWxlbWVudD4oJ2NoYWxsZW5nZS1zbGlkZXInKTtcbiAgICB0aGlzLmVsQ2hhbGxlbmdlVmFsID0gcSgnaHVkLWNoYWxsZW5nZS12YWwnKTtcbiAgICB0aGlzLmVsTWV0ZXJTa2lsbFZhbCA9IHEoJ21ldGVyLXNraWxsLXZhbCcpO1xuICAgIHRoaXMuZWxNZXRlclNraWxsQmFyID0gcSgnbWV0ZXItc2tpbGwtYmFyJyk7XG4gICAgdGhpcy5lbE1ldGVyR3JpdFZhbCA9IHEoJ21ldGVyLWdyaXQtdmFsJyk7XG4gICAgdGhpcy5lbE1ldGVyR3JpdEJhciA9IHEoJ21ldGVyLWdyaXQtYmFyJyk7XG4gICAgdGhpcy5lbE1ldGVyRWZmVmFsID0gcSgnbWV0ZXItZWZmLXZhbCcpO1xuICAgIHRoaXMuZWxNZXRlckVmZkJhciA9IHEoJ21ldGVyLWVmZi1iYXInKTtcbiAgICB0aGlzLmVsQWN0aXZpdHlQYW5lbCA9IHEoJ2FjdGl2aXR5LXBhbmVsJyk7XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyID0gcSgndHV0b3JpYWwtYmFubmVyJyk7XG4gICAgdGhpcy5lbFR1dFRpdGxlID0gcSgndHV0LXRpdGxlJyk7XG4gICAgdGhpcy5lbFR1dEJvZHkgPSBxKCd0dXQtYm9keScpO1xuICAgIHRoaXMuZWxCdG5UdXROZXh0ID0gcTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10dXQtbmV4dCcpO1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkgPSBxKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5lbFRpdGxlQmVzdFNjb3JlID0gcSgndGl0bGUtYmVzdC1zY29yZScpO1xuICAgIHRoaXMuZWxUaXRsZUJlc3RWYWwgPSBxKCd0aXRsZS1iZXN0LXZhbCcpO1xuICAgIHRoaXMuZWxDb25jZXB0T3ZlcmxheSA9IHEoJ2NvbmNlcHQtb3ZlcmxheScpO1xuICAgIHRoaXMuZWxDb25jZXB0QmFkZ2UgPSBxKCdjb25jZXB0LWJhZGdlJyk7XG4gICAgdGhpcy5lbENvbmNlcHRUaXRsZSA9IHEoJ2NvbmNlcHQtdGl0bGUnKTtcbiAgICB0aGlzLmVsQ29uY2VwdFBsYWluID0gcSgnY29uY2VwdC1wbGFpbicpO1xuICAgIHRoaXMuZWxDb25jZXB0V2h5ID0gcSgnY29uY2VwdC13aHknKTtcbiAgICB0aGlzLmVsQ29uY2VwdEV4YW1wbGUgPSBxKCdjb25jZXB0LWV4YW1wbGUnKTtcbiAgICB0aGlzLmVsR2xvc3NhcnlPdmVybGF5ID0gcSgnZ2xvc3Nhcnktb3ZlcmxheScpO1xuICAgIHRoaXMuZWxHbG9zc2FyeUxpc3QgPSBxKCdnbG9zc2FyeS1saXN0Jyk7XG4gICAgdGhpcy5lbEVuZE92ZXJsYXkgPSBxKCdlbmQtb3ZlcmxheScpO1xuICAgIHRoaXMuZWxFbmRCYWRnZSA9IHEoJ2VuZC1iYWRnZScpO1xuICAgIHRoaXMuZWxFbmRUaXRsZSA9IHEoJ2VuZC10aXRsZScpO1xuICAgIHRoaXMuZWxFbmRTdW1tYXJ5ID0gcSgnZW5kLXN1bW1hcnknKTtcbiAgICB0aGlzLmVsRW5kU3RhdHMgPSBxKCdlbmQtc3RhdHMnKTtcbiAgICB0aGlzLmVsQnRuRW5kUHJpbWFyeSA9IHE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZW5kLXByaW1hcnknKTtcbiAgICB0aGlzLmVsQnRuRW5kU2Vjb25kYXJ5ID0gcTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1lbmQtc2Vjb25kYXJ5Jyk7XG4gICAgdGhpcy5lbEJ0bk11dGUgPSBxPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBUaXRsZSBTdGFydCBidXR0b25cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBkb2pvQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGRvam9BdWRpby5wbGF5KCdmbG93RW50cnknKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIC8vIENoYWxsZW5nZSBjb250cm9sc1xuICAgIHRoaXMuZWxDaGFsbGVuZ2VTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBkb2pvQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2V0Q2hhbGxlbmdlKE51bWJlcih0aGlzLmVsQ2hhbGxlbmdlU2xpZGVyLnZhbHVlKSwgdHJ1ZSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jaC1taW51cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGRvam9BdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZG9qb0F1ZGlvLnBsYXkoJ2NsaWNrJywgMC45Mik7XG4gICAgICB0aGlzLnNldENoYWxsZW5nZSh0aGlzLmNoYWxsZW5nZSAtIDYsIHRydWUpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2gtcGx1cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGRvam9BdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZG9qb0F1ZGlvLnBsYXkoJ2NsaWNrJywgMS4wOCk7XG4gICAgICB0aGlzLnNldENoYWxsZW5nZSh0aGlzLmNoYWxsZW5nZSArIDYsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gQXVkaW8gbXV0ZSB0b2dnbGVcbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGRvam9BdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9zc2FyeVxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBkb2pvQXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWxHbG9zc2FyeU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGRvam9BdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbEdsb3NzYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIENvbmNlcHQgbW9kYWwgZGlzbWlzc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGRvam9BdWRpby5wbGF5KCdjbGljaycsIDEuMSk7XG4gICAgICB0aGlzLmRpc21pc3NDb25jZXB0UG9wdXAoKTtcbiAgICB9KTtcblxuICAgIC8vIFR1dG9yaWFsIGNvbnRyb2xzXG4gICAgdGhpcy5lbEJ0blR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBkb2pvQXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGRvam9BdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbmRUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gRW5kIG92ZXJsYXkgYnV0dG9uc1xuICAgIHRoaXMuZWxCdG5FbmRQcmltYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZG9qb0F1ZGlvLnBsYXkoJ2Zsb3dFbnRyeScpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnc3RhZ2VfY2xlYXInICYmIHRoaXMuc3RhZ2VJbmRleCA8IExFQVJORVJTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy5sb2FkU3RhZ2UodGhpcy5zdGFnZUluZGV4ICsgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0bkVuZFNlY29uZGFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGRvam9BdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICBkb2pvQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBkb2pvQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgZG9qb0F1ZGlvLnBsYXkoJ2Zsb3dFbnRyeScpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHRJZCAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmRpc21pc3NDb25jZXB0UG9wdXAoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVDb25jZXB0SWQpIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdjb2FjaGluZycpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2V0Q2hhbGxlbmdlKHRoaXMuY2hhbGxlbmdlICsgNSwgdHJ1ZSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nIHx8IGUua2V5ID09PSAncycgfHwgZS5rZXkgPT09ICdTJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNldENoYWxsZW5nZSh0aGlzLmNoYWxsZW5nZSAtIDUsIHRydWUpO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5sYXVuY2hQdXp6bGUoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncHV6emxlJyAmJiB0aGlzLmN1cnJlbnRQdXp6bGUpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGUua2V5KSAtIDE7XG4gICAgICAgIGlmIChpZHggPj0gMCAmJiBpZHggPCB0aGlzLmN1cnJlbnRQdXp6bGUuY2hvaWNlcy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLnN1Ym1pdFB1enpsZUFuc3dlcihpZHgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdzZXRiYWNrJykge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgICAgaWYgKGlkeCA+PSAwICYmIGlkeCA8IHRoaXMuc2h1ZmZsZWRGZWVkYmFja09wdGlvbnMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5zdWJtaXRTZXRiYWNrQ2hvaWNlKHRoaXMuc2h1ZmZsZWRGZWVkYmFja09wdGlvbnNbaWR4XSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2ZlZWRiYWNrJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNvbnRpbnVlQWZ0ZXJGZWVkYmFjaygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgY3VycmVudExlYXJuZXIoKTogTGVhcm5lclByb2ZpbGUge1xuICAgIHJldHVybiBMRUFSTkVSU1t0aGlzLnN0YWdlSW5kZXhdID8/IExFQVJORVJTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgZmxvd0hhbGZXaWR0aCgpOiBudW1iZXIge1xuICAgIHJldHVybiBGTE9XX0hBTEZfV0lEVEhfQkFTRSArICh0aGlzLmZsYXNoY2FyZHNUdXJucyA+IDAgPyA4IDogMCk7XG4gIH1cblxuICBwcml2YXRlIGdldCBjdXJyZW50Wm9uZSgpOiBGbG93Wm9uZSB7XG4gICAgY29uc3QgZGlmZiA9IHRoaXMuY2hhbGxlbmdlIC0gdGhpcy5za2lsbDtcbiAgICBpZiAoZGlmZiA+IHRoaXMuZmxvd0hhbGZXaWR0aCkgcmV0dXJuICdhbnhpZXR5JztcbiAgICBpZiAoZGlmZiA8IC10aGlzLmZsb3dIYWxmV2lkdGgpIHJldHVybiAnYm9yZWRvbSc7XG4gICAgcmV0dXJuICdmbG93JztcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5ib2R5LmNsYXNzTGlzdC5yZW1vdmUoJ29uLXRpdGxlJyk7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsRW5kT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLmZsb3dTdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFJ1blN0cmVhayA9IDA7XG4gICAgdGhpcy5wdXp6bGVzU29sdmVkID0gMDtcbiAgICB0aGlzLnVzZWRQdXp6bGVJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnNlc3Npb25TZWVuQ29uY2VwdHMuY2xlYXIoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWRTdGFnZSgwKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFN0YWdlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YWdlSW5kZXggPSBjbGFtcChpbmRleCwgMCwgTEVBUk5FUlMubGVuZ3RoIC0gMSk7XG4gICAgY29uc3QgbGVhcm5lciA9IHRoaXMuY3VycmVudExlYXJuZXI7XG4gICAgdGhpcy5za2lsbCA9IGxlYXJuZXIuc3RhcnRTa2lsbDtcbiAgICB0aGlzLmNoYWxsZW5nZSA9IGxlYXJuZXIuc3RhcnRDaGFsbGVuZ2U7XG4gICAgdGhpcy5ncml0ID0gNjI7XG4gICAgdGhpcy5lZmZpY2FjeSA9IDYwO1xuICAgIHRoaXMuZmxvd1N0cmVhayA9IDA7XG4gICAgdGhpcy5zdGFnZVB1enpsZXNBdHRlbXB0ZWQgPSAwO1xuICAgIHRoaXMucGhhc2UgPSAnY29hY2hpbmcnO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuZWxFbmRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgLy8gUmVzZXQgc3RhZ2Ugc3R1ZHkgdG9vbHNcbiAgICB0aGlzLnRvb2xVc2VzTGVmdCA9IHtcbiAgICAgIGVycm9yX2xvZzogMixcbiAgICAgIGZsYXNoY2FyZHM6IDIsXG4gICAgICBmb2N1c190aW1lcjogMixcbiAgICAgIHBlZXJfc3R1ZHk6IDIsXG4gICAgfTtcbiAgICB0aGlzLmFjdGl2ZUVycm9yTG9nID0gZmFsc2U7XG4gICAgdGhpcy5mbGFzaGNhcmRzVHVybnMgPSAwO1xuICAgIHRoaXMuYWN0aXZlRm9jdXNUaW1lciA9IGZhbHNlO1xuICAgIHRoaXMuYWN0aXZlUGVlckhpbnQgPSBmYWxzZTtcblxuICAgIHRoaXMudHJhaWwgPSBbXG4gICAgICB7XG4gICAgICAgIHNraWxsOiB0aGlzLnNraWxsLFxuICAgICAgICBjaGFsbGVuZ2U6IHRoaXMuY2hhbGxlbmdlLFxuICAgICAgICB6b25lOiB0aGlzLmN1cnJlbnRab25lLFxuICAgICAgICB0aW1lc3RhbXA6IHBlcmZvcm1hbmNlLm5vdygpLFxuICAgICAgfSxcbiAgICBdO1xuICAgIHRoaXMuZ3JhcGguc25hcFRvKHRoaXMuc2tpbGwsIHRoaXMuY2hhbGxlbmdlKTtcbiAgICB0aGlzLmdyYXBoLnJlc2l6ZSgpO1xuXG4gICAgLy8gU3RhcnQgaW50ZXJhY3RpdmUgb25ib2FyZGluZyB0dXRvcmlhbCBvbiBTdGFnZSAxXG4gICAgaWYgKHRoaXMuc3RhZ2VJbmRleCA9PT0gMCkge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIFF1ZXVlIHN0YWdlIGNvbmNlcHQgcG9wdXBzXG4gICAgZm9yIChjb25zdCBjaWQgb2YgbGVhcm5lci5pbnRyb0NvbmNlcHRJZHMpIHtcbiAgICAgIHRoaXMucXVldWVDb25jZXB0KGNpZCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5yZW5kZXJBY3Rpdml0eVBhbmVsKCk7XG4gICAgdGhpcy5yZW5kZXJUdXRvcmlhbEJhbm5lcigpO1xuICAgIHRoaXMuc2hvd05leHRDb25jZXB0SWZSZWFkeSgpO1xuICB9XG5cbiAgcHVibGljIHNldENoYWxsZW5nZSh2YWw6IG51bWJlciwgZnJvbVVzZXIgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IHByZXZab25lID0gdGhpcy5jdXJyZW50Wm9uZTtcbiAgICB0aGlzLmNoYWxsZW5nZSA9IGNsYW1wKE1hdGgucm91bmQodmFsKSwgNSwgOTgpO1xuICAgIGNvbnN0IG5leHRab25lID0gdGhpcy5jdXJyZW50Wm9uZTtcblxuICAgIGlmIChmcm9tVXNlciAmJiBwcmV2Wm9uZSAhPT0gJ2Zsb3cnICYmIG5leHRab25lID09PSAnZmxvdycpIHtcbiAgICAgIGRvam9BdWRpby5wbGF5KCdmbG93RW50cnknKTtcbiAgICAgIHRoaXMuZ3JhcGguZW1pdEJ1cnN0KHRoaXMuc2tpbGwsIHRoaXMuY2hhbGxlbmdlLCAnIzIyZDNlZScsIDE0LCAnSU4gRkxPVyEnKTtcbiAgICB9XG5cbiAgICAvLyBBdXRvLWFkdmFuY2UgdHV0b3JpYWwgc3RlcCAyIHdoZW4gcGxheWVyIG1vdmVzIE1heWEgaW50byBGbG93XG4gICAgaWYgKFxuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSAmJlxuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9PT0gMSAmJlxuICAgICAgbmV4dFpvbmUgPT09ICdmbG93J1xuICAgICkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDI7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsQmFubmVyKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjb2FjaGluZycpIHtcbiAgICAgIHRoaXMucmVuZGVyQWN0aXZpdHlQYW5lbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcXVldWVDb25jZXB0KGNvbmNlcHRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCFDT05DRVBUU1tjb25jZXB0SWRdKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc2Vzc2lvblNlZW5Db25jZXB0cy5oYXMoY29uY2VwdElkKSkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5jb25jZXB0UXVldWUuaW5jbHVkZXMoY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaChjb25jZXB0SWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd05leHRDb25jZXB0SWZSZWFkeSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0SWQgfHwgdGhpcy5jb25jZXB0UXVldWUubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY29uc3QgbmV4dElkID0gdGhpcy5jb25jZXB0UXVldWUuc2hpZnQoKSE7XG4gICAgY29uc3QgY29uY2VwdCA9IENPTkNFUFRTW25leHRJZF07XG4gICAgaWYgKCFjb25jZXB0KSByZXR1cm47XG5cbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHRJZCA9IG5leHRJZDtcbiAgICB0aGlzLnNlc3Npb25TZWVuQ29uY2VwdHMuYWRkKG5leHRJZCk7XG4gICAgaWYgKCF0aGlzLnNhdmVEYXRhLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhuZXh0SWQpKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLnNlZW5Db25jZXB0cy5wdXNoKG5leHRJZCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbENvbmNlcHRCYWRnZS50ZXh0Q29udGVudCA9IGNvbmNlcHQuYmFkZ2U7XG4gICAgdGhpcy5lbENvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGNvbmNlcHQudGl0bGU7XG4gICAgdGhpcy5lbENvbmNlcHRQbGFpbi50ZXh0Q29udGVudCA9IGNvbmNlcHQucGxhaW5EZWZpbml0aW9uO1xuICAgIHRoaXMuZWxDb25jZXB0V2h5LnRleHRDb250ZW50ID0gY29uY2VwdC53aHlJdE1hdHRlcnM7XG4gICAgdGhpcy5lbENvbmNlcHRFeGFtcGxlLnRleHRDb250ZW50ID0gY29uY2VwdC5yZWFsTGlmZUV4YW1wbGU7XG4gICAgdGhpcy5lbENvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBkaXNtaXNzQ29uY2VwdFBvcHVwKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICB0aGlzLmVsQ29uY2VwdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zaG93TmV4dENvbmNlcHRJZlJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHV0b3JpYWxBY3RpdmUpIHJldHVybjtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggKz0gMTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxCYW5uZXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbmRUdXRvcmlhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW5kVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc2F2ZURhdGEudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICB0aGlzLnJlbmRlclR1dG9yaWFsQmFubmVyKCk7XG4gICAgdGhpcy5yZW5kZXJBY3Rpdml0eVBhbmVsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVsQ2hhbGxlbmdlQ29udHJvbHMuY2xhc3NMaXN0LnJlbW92ZSgnaGlnaGxpZ2h0LXB1bHNlJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICBpZiAoIXN0ZXApIHtcbiAgICAgIHRoaXMuZW5kVHV0b3JpYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxUdXRUaXRsZS50ZXh0Q29udGVudCA9IGAke3N0ZXAudGl0bGV9ICgke3RoaXMudHV0b3JpYWxTdGVwSW5kZXggKyAxfS8ke1RVVE9SSUFMX1NURVBTLmxlbmd0aH0pYDtcbiAgICB0aGlzLmVsVHV0Qm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICB0aGlzLmVsQnRuVHV0TmV4dC5zdHlsZS5kaXNwbGF5ID0gdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9PT0gMCA/ICdpbmxpbmUtZmxleCcgOiAnbm9uZSc7XG5cbiAgICB0aGlzLmVsQ2hhbGxlbmdlQ29udHJvbHMuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICdoaWdobGlnaHQtcHVsc2UnLFxuICAgICAgc3RlcC5oaWdobGlnaHRUYXJnZXQgPT09ICdjaGFsbGVuZ2UnLFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGFjdGl2YXRlVG9vbCh0b29sSWQ6IFRvb2xJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRvb2xVc2VzTGVmdFt0b29sSWRdIDw9IDApIHJldHVybjtcblxuICAgIGlmICh0b29sSWQgPT09ICdlcnJvcl9sb2cnICYmICF0aGlzLmFjdGl2ZUVycm9yTG9nKSB7XG4gICAgICB0aGlzLmFjdGl2ZUVycm9yTG9nID0gdHJ1ZTtcbiAgICAgIHRoaXMudG9vbFVzZXNMZWZ0W3Rvb2xJZF0gLT0gMTtcbiAgICAgIGRvam9BdWRpby5wbGF5KCd0b29sJyk7XG4gICAgICB0aGlzLmdyYXBoLmVtaXRCdXJzdCh0aGlzLnNraWxsLCB0aGlzLmNoYWxsZW5nZSwgJyMzNGQzOTknLCAxMiwgJ0VSUk9SIExPRyBBUk1FRCcpO1xuICAgIH0gZWxzZSBpZiAodG9vbElkID09PSAnZmxhc2hjYXJkcycgJiYgdGhpcy5mbGFzaGNhcmRzVHVybnMgPT09IDApIHtcbiAgICAgIHRoaXMuZmxhc2hjYXJkc1R1cm5zID0gMjtcbiAgICAgIHRoaXMudG9vbFVzZXNMZWZ0W3Rvb2xJZF0gLT0gMTtcbiAgICAgIGRvam9BdWRpby5wbGF5KCd0b29sJywgMS4xKTtcbiAgICAgIHRoaXMuZ3JhcGguZW1pdEJ1cnN0KHRoaXMuc2tpbGwsIHRoaXMuY2hhbGxlbmdlLCAnIzIyZDNlZScsIDE0LCAnRkxPVyBXSURFTkVEIScpO1xuICAgIH0gZWxzZSBpZiAodG9vbElkID09PSAnZm9jdXNfdGltZXInICYmICF0aGlzLmFjdGl2ZUZvY3VzVGltZXIpIHtcbiAgICAgIHRoaXMuYWN0aXZlRm9jdXNUaW1lciA9IHRydWU7XG4gICAgICB0aGlzLnRvb2xVc2VzTGVmdFt0b29sSWRdIC09IDE7XG4gICAgICBkb2pvQXVkaW8ucGxheSgndG9vbCcsIDEuMTgpO1xuICAgICAgdGhpcy5ncmFwaC5lbWl0QnVyc3QodGhpcy5za2lsbCwgdGhpcy5jaGFsbGVuZ2UsICcjZmJiZjI0JywgMTQsICcyXHUwMEQ3IEZPQ1VTIFNQUklOVCEnKTtcbiAgICB9IGVsc2UgaWYgKHRvb2xJZCA9PT0gJ3BlZXJfc3R1ZHknICYmICF0aGlzLmFjdGl2ZVBlZXJIaW50KSB7XG4gICAgICB0aGlzLmFjdGl2ZVBlZXJIaW50ID0gdHJ1ZTtcbiAgICAgIHRoaXMudG9vbFVzZXNMZWZ0W3Rvb2xJZF0gLT0gMTtcbiAgICAgIHRoaXMuZWZmaWNhY3kgPSBjbGFtcCh0aGlzLmVmZmljYWN5ICsgMTAsIDAsIDEwMCk7XG4gICAgICBkb2pvQXVkaW8ucGxheSgndG9vbCcsIDEuMDUpO1xuICAgICAgdGhpcy5ncmFwaC5lbWl0QnVyc3QodGhpcy5za2lsbCwgdGhpcy5jaGFsbGVuZ2UsICcjODE4Y2Y4JywgMTQsICcrMTAgRUZGSUNBQ1knKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLnJlbmRlckFjdGl2aXR5UGFuZWwoKTtcbiAgfVxuXG4gIHB1YmxpYyBsYXVuY2hQdXp6bGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2NvYWNoaW5nJykgcmV0dXJuO1xuICAgIGRvam9BdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGRvam9BdWRpby5wbGF5KCdjbGljaycpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIHRoaXMuZW5kVHV0b3JpYWwoKTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YWdlUHV6emxlc0F0dGVtcHRlZCArPSAxO1xuXG4gICAgLy8gUGljayBhIHB1enpsZSBtYXRjaGluZyBjdXJyZW50IENoYWxsZW5nZSB0aWVyXG4gICAgY29uc3QgdGllcjogMSB8IDIgfCAzID0gdGhpcy5jaGFsbGVuZ2UgPCA0MCA/IDEgOiB0aGlzLmNoYWxsZW5nZSA8IDcwID8gMiA6IDM7XG4gICAgbGV0IHBvb2wgPSBQVVpaTEVTLmZpbHRlcigocCkgPT4gcC50aWVyID09PSB0aWVyICYmICF0aGlzLnVzZWRQdXp6bGVJZHMuaGFzKHAuaWQpKTtcbiAgICBpZiAocG9vbC5sZW5ndGggPT09IDApIHtcbiAgICAgIHBvb2wgPSBQVVpaTEVTLmZpbHRlcigocCkgPT4gcC50aWVyID09PSB0aWVyKTtcbiAgICB9XG4gICAgY29uc3QgcHV6emxlID0gcG9vbFtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwb29sLmxlbmd0aCldID8/IFBVWlpMRVNbMF07XG4gICAgdGhpcy51c2VkUHV6emxlSWRzLmFkZChwdXp6bGUuaWQpO1xuICAgIHRoaXMuY3VycmVudFB1enpsZSA9IHB1enpsZTtcblxuICAgIC8vIFJlYWxpc3RpYyBzaW11bGF0ZWQgc2V0YmFjayBjaGVjazpcbiAgICAvLyBJZiBsZWFybmVyIGlzIGRlZXAgaW4gQW54aWV0eSBPUiBvbiBNYXlhJ3MgMm5kIHB1enpsZSAodG8gZ3VhcmFudGVlIHRlYWNoaW5nIEZpeGVkIHZzIEdyb3d0aCBwcmFpc2UgZWFybHkpXG4gICAgY29uc3Qgem9uZSA9IHRoaXMuY3VycmVudFpvbmU7XG4gICAgY29uc3QgZ3VhcmFudGVlZEludHJvU2V0YmFjayA9IHRoaXMuc3RhZ2VJbmRleCA9PT0gMCAmJiB0aGlzLnN0YWdlUHV6emxlc0F0dGVtcHRlZCA9PT0gMjtcbiAgICBjb25zdCBhbnhpZXR5U3Bpa2UgPSB6b25lID09PSAnYW54aWV0eScgJiYgTWF0aC5yYW5kb20oKSA8IDAuNTU7XG5cbiAgICBpZiAoZ3VhcmFudGVlZEludHJvU2V0YmFjayB8fCBhbnhpZXR5U3Bpa2UpIHtcbiAgICAgIHRoaXMudHJpZ2dlclNldGJhY2soXG4gICAgICAgIGFueGlldHlTcGlrZVxuICAgICAgICAgID8gYCR7dGhpcy5jdXJyZW50TGVhcm5lci5uYW1lfSBmZWVscyBvdmVyd2hlbG1lZCBpbiB0aGUgQW54aWV0eSBab25lISBDaG9vc2UgaG93IHRvIGNvYWNoIHRoZW06YFxuICAgICAgICAgIDogYCR7dGhpcy5jdXJyZW50TGVhcm5lci5uYW1lfSBoaXQgYSB0cmlja3kgd2FsbCBvbiB0aGlzIHB1enpsZSEgQ2hvb3NlIHlvdXIgY29hY2hpbmcgZmVlZGJhY2s6YCxcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5waGFzZSA9ICdwdXp6bGUnO1xuICAgIHRoaXMucmVuZGVyQWN0aXZpdHlQYW5lbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdWJtaXRQdXp6bGVBbnN3ZXIoY2hvaWNlSWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3B1enpsZScgfHwgIXRoaXMuY3VycmVudFB1enpsZSkgcmV0dXJuO1xuICAgIGNvbnN0IHB1enpsZSA9IHRoaXMuY3VycmVudFB1enpsZTtcbiAgICBjb25zdCBjb3JyZWN0ID0gY2hvaWNlSWR4ID09PSBwdXp6bGUuY29ycmVjdEluZGV4O1xuICAgIGNvbnN0IHpvbmUgPSB0aGlzLmN1cnJlbnRab25lO1xuXG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRoaXMucHV6emxlc1NvbHZlZCArPSAxO1xuICAgICAgbGV0IHNraWxsR2FpbiA9IHpvbmUgPT09ICdmbG93JyA/IDEyIDogem9uZSA9PT0gJ2FueGlldHknID8gOSA6IDQ7XG4gICAgICBsZXQgZ3JpdEdhaW4gPSB6b25lID09PSAnZmxvdycgPyA4IDogem9uZSA9PT0gJ2FueGlldHknID8gNCA6IC00O1xuICAgICAgbGV0IGVmZkdhaW4gPSB6b25lID09PSAnZmxvdycgPyA5IDogem9uZSA9PT0gJ2FueGlldHknID8gNSA6IDE7XG4gICAgICBsZXQgcHRzID0gem9uZSA9PT0gJ2Zsb3cnID8gMTUwIDogem9uZSA9PT0gJ2FueGlldHknID8gMTAwIDogNDA7XG5cbiAgICAgIGlmICh6b25lID09PSAnZmxvdycpIHtcbiAgICAgICAgdGhpcy5mbG93U3RyZWFrICs9IDE7XG4gICAgICAgIHRoaXMuYmVzdFJ1blN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFJ1blN0cmVhaywgdGhpcy5mbG93U3RyZWFrKTtcbiAgICAgICAgcHRzICs9IHRoaXMuZmxvd1N0cmVhayAqIDQwO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5mbG93U3RyZWFrID0gMDtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuYWN0aXZlRm9jdXNUaW1lcikge1xuICAgICAgICBwdHMgKj0gMjtcbiAgICAgICAgc2tpbGxHYWluICs9IDY7XG4gICAgICAgIHRoaXMuYWN0aXZlRm9jdXNUaW1lciA9IGZhbHNlO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZmxhc2hjYXJkc1R1cm5zID4gMCkge1xuICAgICAgICB0aGlzLmZsYXNoY2FyZHNUdXJucyAtPSAxO1xuICAgICAgfVxuICAgICAgdGhpcy5hY3RpdmVQZWVySGludCA9IGZhbHNlO1xuXG4gICAgICB0aGlzLnNraWxsID0gY2xhbXAodGhpcy5za2lsbCArIHNraWxsR2FpbiwgMCwgMTAwKTtcbiAgICAgIHRoaXMuZ3JpdCA9IGNsYW1wKHRoaXMuZ3JpdCArIGdyaXRHYWluLCAwLCAxMDApO1xuICAgICAgdGhpcy5lZmZpY2FjeSA9IGNsYW1wKHRoaXMuZWZmaWNhY3kgKyBlZmZHYWluLCAwLCAxMDApO1xuICAgICAgdGhpcy5zY29yZSArPSBwdHM7XG5cbiAgICAgIHRoaXMudHJhaWwucHVzaCh7XG4gICAgICAgIHNraWxsOiB0aGlzLnNraWxsLFxuICAgICAgICBjaGFsbGVuZ2U6IHRoaXMuY2hhbGxlbmdlLFxuICAgICAgICB6b25lOiB0aGlzLmN1cnJlbnRab25lLFxuICAgICAgICB0aW1lc3RhbXA6IHBlcmZvcm1hbmNlLm5vdygpLFxuICAgICAgfSk7XG5cbiAgICAgIGlmICh6b25lID09PSAnZmxvdycpIHtcbiAgICAgICAgZG9qb0F1ZGlvLnBsYXkoJ2Zsb3dFbnRyeScsIDEgKyBNYXRoLm1pbigwLjI1LCB0aGlzLmZsb3dTdHJlYWsgKiAwLjA1KSk7XG4gICAgICAgIHRoaXMuZ3JhcGguZW1pdEJ1cnN0KFxuICAgICAgICAgIHRoaXMuc2tpbGwsXG4gICAgICAgICAgdGhpcy5jaGFsbGVuZ2UsXG4gICAgICAgICAgJyNmYmJmMjQnLFxuICAgICAgICAgIDI2LFxuICAgICAgICAgIGArJHtza2lsbEdhaW59IFNLSUxMIFx1MjAyMiBGTE9XIFx1MDBENyR7dGhpcy5mbG93U3RyZWFrfSFgLFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZG9qb0F1ZGlvLnBsYXkoJ3B1enpsZU9rJyk7XG4gICAgICAgIHRoaXMuZ3JhcGguZW1pdEJ1cnN0KFxuICAgICAgICAgIHRoaXMuc2tpbGwsXG4gICAgICAgICAgdGhpcy5jaGFsbGVuZ2UsXG4gICAgICAgICAgJyMyMmQzZWUnLFxuICAgICAgICAgIDE0LFxuICAgICAgICAgIHpvbmUgPT09ICdib3JlZG9tJyA/IGArJHtza2lsbEdhaW59IFNLSUxMIChUT08gRUFTWSEpYCA6IGArJHtza2lsbEdhaW59IFNLSUxMYCxcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tHb29kID0gdHJ1ZTtcbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrVGl0bGUgPVxuICAgICAgICB6b25lID09PSAnZmxvdydcbiAgICAgICAgICA/IGBcdTI3MjYgRmxvdyBNYXN0ZXJ5ISAoKyR7cHRzfSBwdHMpYFxuICAgICAgICAgIDogem9uZSA9PT0gJ2JvcmVkb20nXG4gICAgICAgICAgICA/IGBTb2x2ZWQgXHUyMDE0IFRvbyBFYXN5ISAoKyR7cHRzfSBwdHMpYFxuICAgICAgICAgICAgOiBgU29sdmVkIFVuZGVyIFByZXNzdXJlISAoKyR7cHRzfSBwdHMpYDtcbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrQm9keSA9IHB1enpsZS5leHBsYW5hdGlvbjtcbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrU3ViID1cbiAgICAgICAgem9uZSA9PT0gJ2JvcmVkb20nXG4gICAgICAgICAgPyAnVGlwOiBJbiB0aGUgQm9yZWRvbSBab25lLCBTa2lsbCBiYXJlbHkgZ3Jvd3MuIFJhaXNlIENoYWxsZW5nZSBpbnRvIHRoZSBnbG93aW5nIEZsb3cgQ2hhbm5lbCEnXG4gICAgICAgICAgOiB6b25lID09PSAnYW54aWV0eSdcbiAgICAgICAgICAgID8gJ0dyZWF0IGdyaXQhIExvd2VyaW5nIENoYWxsZW5nZSBzbGlnaHRseSBpbnRvIEZsb3cgd2lsbCBtYWtlIHByb2dyZXNzIHNtb290aGVyLidcbiAgICAgICAgICAgIDogYENvbWJvIFNwYXJrcyBpZ25pdGVkISBTa2lsbCByb3NlIGJ5ICske3NraWxsR2Fpbn0uIEtlZXAgQ2hhbGxlbmdlIG1hdGNoZWQgdG8gU2tpbGwhYDtcblxuICAgICAgdGhpcy5waGFzZSA9ICdmZWVkYmFjayc7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIHRoaXMucmVuZGVyQWN0aXZpdHlQYW5lbCgpO1xuICAgICAgdGhpcy5wZXJzaXN0SGlnaFNjb3JlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFdyb25nIGFuc3dlciB0cmlnZ2VycyBhIEdyb3d0aCB2cy4gRml4ZWQgTWluZHNldCBTZXRiYWNrIENvYWNoaW5nIG1vbWVudCFcbiAgICAgIHRoaXMudHJpZ2dlclNldGJhY2soXG4gICAgICAgIGBNaXNzZWQhICgke3B1enpsZS5leHBsYW5hdGlvbn0pIE5vdyAke3RoaXMuY3VycmVudExlYXJuZXIubmFtZX0gZmVlbHMgcmF0dGxlZFx1MjAxNGNob29zZSB5b3VyIGNvYWNoaW5nIHJlc3BvbnNlOmAsXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclNldGJhY2soY3VzdG9tQ29udGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgZG9qb0F1ZGlvLnBsYXkoJ3NldGJhY2snKTtcbiAgICB0aGlzLmdyYXBoLmVtaXRCdXJzdCh0aGlzLnNraWxsLCB0aGlzLmNoYWxsZW5nZSwgJyNmYjcxODUnLCAxNCwgJ1NFVEJBQ0shJyk7XG5cbiAgICBjb25zdCBzY2VuYXJpbyA9IFNFVEJBQ0tfU0NFTkFSSU9TW3RoaXMudXNlZFNldGJhY2tJZHggJSBTRVRCQUNLX1NDRU5BUklPUy5sZW5ndGhdO1xuICAgIHRoaXMudXNlZFNldGJhY2tJZHggKz0gMTtcbiAgICB0aGlzLmN1cnJlbnRTZXRiYWNrID0geyAuLi5zY2VuYXJpbywgY29udGV4dDogY3VzdG9tQ29udGV4dCB9O1xuICAgIHRoaXMuc2h1ZmZsZWRGZWVkYmFja09wdGlvbnMgPSBzaHVmZmxlKHNjZW5hcmlvLm9wdGlvbnMpO1xuICAgIHRoaXMucGhhc2UgPSAnc2V0YmFjayc7XG5cbiAgICB0aGlzLnF1ZXVlQ29uY2VwdCgnZml4ZWRfdnNfZ3Jvd3RoJyk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5yZW5kZXJBY3Rpdml0eVBhbmVsKCk7XG4gICAgdGhpcy5zaG93TmV4dENvbmNlcHRJZlJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIHN1Ym1pdFNldGJhY2tDaG9pY2Uob3B0aW9uOiBGZWVkYmFja09wdGlvbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnc2V0YmFjaycpIHJldHVybjtcblxuICAgIGxldCBza2lsbERlbHRhID0gb3B0aW9uLnNraWxsRGVsdGE7XG4gICAgbGV0IGdyaXREZWx0YSA9IG9wdGlvbi5ncml0RGVsdGE7XG4gICAgbGV0IGVmZkRlbHRhID0gb3B0aW9uLmVmZmljYWN5RGVsdGE7XG4gICAgbGV0IGNoRGVsdGEgPSBvcHRpb24uY2hhbGxlbmdlRGVsdGE7XG5cbiAgICBjb25zdCBpc0dyb3d0aCA9IG9wdGlvbi5taW5kc2V0VHlwZSA9PT0gJ2dyb3d0aCc7XG5cbiAgICBpZiAoaXNHcm93dGgpIHtcbiAgICAgIGxldCBib251c05vdGUgPSAnJztcbiAgICAgIGlmICh0aGlzLmFjdGl2ZUVycm9yTG9nKSB7XG4gICAgICAgIHNraWxsRGVsdGEgKz0gMTA7XG4gICAgICAgIGdyaXREZWx0YSArPSAxMjtcbiAgICAgICAgdGhpcy5hY3RpdmVFcnJvckxvZyA9IGZhbHNlO1xuICAgICAgICBib251c05vdGUgPSAnIEVycm9yLUxvZyBKb3VybmFsIHR1cm5lZCB0aGlzIG1pc3Rha2UgaW50byBhICsxMCBTa2lsbCBicmVha3Rocm91Z2ghJztcbiAgICAgIH1cbiAgICAgIHRoaXMuc2tpbGwgPSBjbGFtcCh0aGlzLnNraWxsICsgc2tpbGxEZWx0YSwgMCwgMTAwKTtcbiAgICAgIHRoaXMuZ3JpdCA9IGNsYW1wKHRoaXMuZ3JpdCArIGdyaXREZWx0YSwgMCwgMTAwKTtcbiAgICAgIHRoaXMuZWZmaWNhY3kgPSBjbGFtcCh0aGlzLmVmZmljYWN5ICsgZWZmRGVsdGEsIDAsIDEwMCk7XG4gICAgICB0aGlzLnNjb3JlICs9IDEyMDtcblxuICAgICAgZG9qb0F1ZGlvLnBsYXkoJ2dyb3d0aFNwYXJrJyk7XG4gICAgICB0aGlzLmdyYXBoLmVtaXRCdXJzdCh0aGlzLnNraWxsLCB0aGlzLmNoYWxsZW5nZSwgJyMzNGQzOTknLCAyNCwgYCske3NraWxsRGVsdGF9IFNLSUxMIFx1MjAyMiArR1JJVCFgKTtcblxuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tHb29kID0gdHJ1ZTtcbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrVGl0bGUgPSBgXHUyNzI2IEdyb3d0aC1NaW5kc2V0IEJvb3N0ISAoJHtvcHRpb24udGFnfSlgO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tCb2R5ID0gb3B0aW9uLnRha2Vhd2F5ICsgYm9udXNOb3RlO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tTdWIgPSBgU2tpbGwgKyR7c2tpbGxEZWx0YX0sIEdyaXQgKyR7Z3JpdERlbHRhfSwgU2VsZi1FZmZpY2FjeSArJHtlZmZEZWx0YX0uYDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRml4ZWQtbWluZHNldCBwcmFpc2Ugb3IgZGVmaWNpdCBsYWJlbCBodXJ0cyByZXNpbGllbmNlIVxuICAgICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICAgIHRoaXMuZmxvd1N0cmVhayA9IDA7XG4gICAgICB0aGlzLnNraWxsID0gY2xhbXAodGhpcy5za2lsbCArIHNraWxsRGVsdGEsIDUsIDEwMCk7XG4gICAgICB0aGlzLmNoYWxsZW5nZSA9IGNsYW1wKHRoaXMuY2hhbGxlbmdlICsgY2hEZWx0YSwgNSwgOTgpO1xuICAgICAgdGhpcy5ncml0ID0gY2xhbXAodGhpcy5ncml0ICsgZ3JpdERlbHRhLCAwLCAxMDApO1xuICAgICAgdGhpcy5lZmZpY2FjeSA9IGNsYW1wKHRoaXMuZWZmaWNhY3kgKyBlZmZEZWx0YSwgMCwgMTAwKTtcblxuICAgICAgZG9qb0F1ZGlvLnBsYXkoJ3NldGJhY2snLCAwLjg1KTtcbiAgICAgIHRoaXMuZ3JhcGguZW1pdEJ1cnN0KHRoaXMuc2tpbGwsIHRoaXMuY2hhbGxlbmdlLCAnI2ZiNzE4NScsIDE4LCAnRklYRUQgTUlORFNFVCBUUkFQJyk7XG5cbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrR29vZCA9IGZhbHNlO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tUaXRsZSA9IGBGaXhlZC1NaW5kc2V0IEJhY2tmaXJlICgke29wdGlvbi50YWd9KWA7XG4gICAgICB0aGlzLmxhc3RGZWVkYmFja0JvZHkgPSBvcHRpb24udGFrZWF3YXk7XG4gICAgICB0aGlzLmxhc3RGZWVkYmFja1N1YiA9IGBSZXNpbGllbmNlIEhlYXJ0IFx1MjIxMjEgKCR7dGhpcy5saXZlc30gbGVmdCkuIFJlLWNlbnRlciBDaGFsbGVuZ2UgaW50byBGbG93IGFuZCBwcmFpc2UgZWZmb3J0ICYgc3RyYXRlZ3kgbmV4dCB0aW1lIWA7XG4gICAgfVxuXG4gICAgdGhpcy50cmFpbC5wdXNoKHtcbiAgICAgIHNraWxsOiB0aGlzLnNraWxsLFxuICAgICAgY2hhbGxlbmdlOiB0aGlzLmNoYWxsZW5nZSxcbiAgICAgIHpvbmU6IHRoaXMuY3VycmVudFpvbmUsXG4gICAgICB0aW1lc3RhbXA6IHBlcmZvcm1hbmNlLm5vdygpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5waGFzZSA9ICdmZWVkYmFjayc7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5yZW5kZXJBY3Rpdml0eVBhbmVsKCk7XG4gICAgdGhpcy5wZXJzaXN0SGlnaFNjb3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbnRpbnVlQWZ0ZXJGZWVkYmFjaygpOiB2b2lkIHtcbiAgICBkb2pvQXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGxlYXJuZXIgPSB0aGlzLmN1cnJlbnRMZWFybmVyO1xuICAgIGlmICh0aGlzLnNraWxsID49IGxlYXJuZXIudGFyZ2V0U2tpbGwpIHtcbiAgICAgIHRoaXMudHJpZ2dlclN0YWdlQ2xlYXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnBoYXNlID0gJ2NvYWNoaW5nJztcbiAgICB0aGlzLmN1cnJlbnRQdXp6bGUgPSBudWxsO1xuICAgIHRoaXMuY3VycmVudFNldGJhY2sgPSBudWxsO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMucmVuZGVyQWN0aXZpdHlQYW5lbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU3RhZ2VDbGVhcigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdzdGFnZV9jbGVhcic7XG4gICAgZG9qb0F1ZGlvLnBsYXkoJ3N0YWdlQ2xlYXInKTtcbiAgICB0aGlzLnNjb3JlICs9IDMwMDtcbiAgICBpZiAoIXRoaXMuc2F2ZURhdGEuY29tcGxldGVkU3RhZ2VzLmluY2x1ZGVzKHRoaXMuc3RhZ2VJbmRleCkpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEuY29tcGxldGVkU3RhZ2VzLnB1c2godGhpcy5zdGFnZUluZGV4KTtcbiAgICB9XG4gICAgdGhpcy5wZXJzaXN0SGlnaFNjb3JlKCk7XG5cbiAgICBjb25zdCBsZWFybmVyID0gdGhpcy5jdXJyZW50TGVhcm5lcjtcbiAgICBjb25zdCBpc0ZpbmFsID0gdGhpcy5zdGFnZUluZGV4ID49IExFQVJORVJTLmxlbmd0aCAtIDE7XG5cbiAgICB0aGlzLmVsRW5kQmFkZ2UudGV4dENvbnRlbnQgPSBpc0ZpbmFsID8gJ0dSQU5EIERPSk8gTUFTVEVSJyA6IGBTVEFHRSAke3RoaXMuc3RhZ2VJbmRleCArIDF9IENPTVBMRVRFYDtcbiAgICB0aGlzLmVsRW5kVGl0bGUudGV4dENvbnRlbnQgPSBpc0ZpbmFsXG4gICAgICA/ICdBbGwgNCBMZWFybmVycyBSZWFjaGVkIFN1c3RhaW5hYmxlIEZsb3chJ1xuICAgICAgOiBgJHtsZWFybmVyLm5hbWV9IE1hc3RlcmVkICR7bGVhcm5lci5zdWJqZWN0fSFgO1xuICAgIHRoaXMuZWxFbmRTdW1tYXJ5LnRleHRDb250ZW50ID0gaXNGaW5hbFxuICAgICAgPyAnT3V0c3RhbmRpbmcgY29hY2hpbmchIFlvdSBndWlkZWQgbGVhcm5lcnMgb3V0IG9mIEFueGlldHkgYW5kIEJvcmVkb20gdXNpbmcgZ3Jvd3RoLW1pbmRzZXQgZmVlZGJhY2sgYW5kIHJlYWwtd29ybGQgc3R1ZHkgdG9vbHMuJ1xuICAgICAgOiBgWW91IHN0ZWVyZWQgJHtsZWFybmVyLm5hbWV9IHRvIFNraWxsICR7dGhpcy5za2lsbH0gd2l0aCAke3RoaXMuZ3JpdH0gR3JpdCEgUmVhZHkgdG8gY29hY2ggdGhlIG5leHQgc3R1ZGVudCBhbmQgdW5sb2NrIG5ldyBzdHVkeSB0b29scz9gO1xuXG4gICAgdGhpcy5lbEVuZFN0YXRzLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGwgZ29sZFwiPjxzcGFuIGNsYXNzPVwibGJsXCI+U0NPUkU8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2YWxcIj4ke3RoaXMuc2NvcmV9PC9zcGFuPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuIGNsYXNzPVwibGJsXCI+U0tJTEw8L3NwYW4+PHNwYW4gY2xhc3M9XCJ2YWxcIj4ke3RoaXMuc2tpbGx9PC9zcGFuPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuIGNsYXNzPVwibGJsXCI+QkVTVCBGTE9XPC9zcGFuPjxzcGFuIGNsYXNzPVwidmFsXCI+JHt0aGlzLmJlc3RSdW5TdHJlYWt9PC9zcGFuPjwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmVsQnRuRW5kUHJpbWFyeS50ZXh0Q29udGVudCA9IGlzRmluYWwgPyAnQ29hY2ggQWdhaW4nIDogYE5leHQ6ICR7TEVBUk5FUlNbdGhpcy5zdGFnZUluZGV4ICsgMV0ubmFtZX0gXHUyMTkyYDtcbiAgICB0aGlzLmVsQnRuRW5kU2Vjb25kYXJ5LnN0eWxlLmRpc3BsYXkgPSBpc0ZpbmFsID8gJ25vbmUnIDogJ2lubGluZS1mbGV4JztcbiAgICB0aGlzLmVsRW5kT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBkb2pvQXVkaW8ucGxheSgnc2V0YmFjaycsIDAuNzUpO1xuICAgIHRoaXMucGVyc2lzdEhpZ2hTY29yZSgpO1xuXG4gICAgdGhpcy5lbEVuZEJhZGdlLnRleHRDb250ZW50ID0gJ1NFVEJBQ0sgTU9NRU5UIFx1MjAxNCBOT1QgVEhFUkUgWUVUISc7XG4gICAgdGhpcy5lbEVuZFRpdGxlLnRleHRDb250ZW50ID0gJ1Jlc2lsaWVuY2UgRGVwbGV0ZWQnO1xuICAgIHRoaXMuZWxFbmRTdW1tYXJ5LnRleHRDb250ZW50ID1cbiAgICAgICdGaXhlZC1taW5kc2V0IHByYWlzZSBkcmFpbmVkIHlvdXIgbGVhcm5lclxcJ3MgcmVzaWxpZW5jZSBoZWFydHNcdTIwMTRidXQganVzdCBsaWtlIGluIHJlYWwgbGVhcm5pbmcsIGV2ZXJ5IGF0dGVtcHQgYnVpbGRzIHlvdXIgY29hY2hpbmcgc3RyYXRlZ3khIFRyeSBhZ2FpbiBhbmQgZm9jdXMgb24gcHJvY2VzcyBwcmFpc2UuJztcbiAgICB0aGlzLmVsRW5kU3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbCBnb2xkXCI+PHNwYW4gY2xhc3M9XCJsYmxcIj5TQ09SRTwvc3Bhbj48c3BhbiBjbGFzcz1cInZhbFwiPiR7dGhpcy5zY29yZX08L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1waWxsXCI+PHNwYW4gY2xhc3M9XCJsYmxcIj5QVVpaTEVTPC9zcGFuPjxzcGFuIGNsYXNzPVwidmFsXCI+JHt0aGlzLnB1enpsZXNTb2x2ZWR9PC9zcGFuPjwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5lbEJ0bkVuZFByaW1hcnkudGV4dENvbnRlbnQgPSAnUmV0cnkgQ29hY2hpbmcgUnVuJztcbiAgICB0aGlzLmVsQnRuRW5kU2Vjb25kYXJ5LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5lbEVuZE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RIaWdoU2NvcmUoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrLCB0aGlzLmJlc3RSdW5TdHJlYWspO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdmbG93X2Rvam9fc2F2ZScsIHRoaXMuc2F2ZURhdGEpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlSWNvbigpOiB2b2lkIHtcbiAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IGRvam9BdWRpby5pc011dGVkKCkgPyAnXHUyNjZBIE9GRicgOiAnXHUyNjZBIE9OJztcbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBsZWFybmVyID0gdGhpcy5jdXJyZW50TGVhcm5lcjtcbiAgICBjb25zdCB6b25lID0gdGhpcy5jdXJyZW50Wm9uZTtcblxuICAgIHRoaXMuZWxIdWRTdGFnZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc3RhZ2VJbmRleCArIDF9LyR7TEVBUk5FUlMubGVuZ3RofWA7XG4gICAgdGhpcy5lbEh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZWxIdWRTdHJlYWsudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5mbG93U3RyZWFrKTtcbiAgICB0aGlzLmVsSHVkTGl2ZXMudGV4dENvbnRlbnQgPSAnXHUyNjY1Jy5yZXBlYXQodGhpcy5saXZlcykgKyAnXHUyNjYxJy5yZXBlYXQoTWF0aC5tYXgoMCwgMyAtIHRoaXMubGl2ZXMpKTtcblxuICAgIC8vIFBvcnRyYWl0IGNyb3AgZnJvbSA0eDEgc2hlZXRcbiAgICBjb25zdCBwY3QgPSAobGVhcm5lci5wb3J0cmFpdEluZGV4IC8gMykgKiAxMDA7XG4gICAgdGhpcy5lbEh1ZFBvcnRyYWl0LnN0eWxlLmJhY2tncm91bmRQb3NpdGlvbiA9IGAke3BjdH0lIDAlYDtcbiAgICB0aGlzLmVsSHVkTGVhcm5lck5hbWUudGV4dENvbnRlbnQgPSBgJHtsZWFybmVyLm5hbWV9IFx1MjAyMiAke2xlYXJuZXIuZ3JhZGV9YDtcbiAgICB0aGlzLmVsSHVkTGVhcm5lclN1YmplY3QudGV4dENvbnRlbnQgPSBsZWFybmVyLnN1YmplY3Q7XG5cbiAgICB0aGlzLmVsSHVkWm9uZUJhZGdlLmNsYXNzTmFtZSA9IGB6b25lLWJhZGdlICR7em9uZX1gO1xuICAgIHRoaXMuZWxIdWRab25lQmFkZ2UudGV4dENvbnRlbnQgPVxuICAgICAgem9uZSA9PT0gJ2Zsb3cnXG4gICAgICAgID8gJ1x1MjcyNiBGTE9XIFNUQVRFJ1xuICAgICAgICA6IHpvbmUgPT09ICdhbnhpZXR5J1xuICAgICAgICAgID8gJ1x1MjZBMCBBTlhJRVRZIFpPTkUnXG4gICAgICAgICAgOiAnXHUyNjAxIEJPUkVET00gWk9ORSc7XG5cbiAgICB0aGlzLmVsQ2hhbGxlbmdlU2xpZGVyLnZhbHVlID0gU3RyaW5nKHRoaXMuY2hhbGxlbmdlKTtcbiAgICB0aGlzLmVsQ2hhbGxlbmdlVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuY2hhbGxlbmdlKTtcblxuICAgIHRoaXMuZWxNZXRlclNraWxsVmFsLnRleHRDb250ZW50ID0gYCR7dGhpcy5za2lsbH0vJHtsZWFybmVyLnRhcmdldFNraWxsfWA7XG4gICAgdGhpcy5lbE1ldGVyU2tpbGxCYXIuc3R5bGUud2lkdGggPSBgJHtjbGFtcCh0aGlzLnNraWxsLCAwLCAxMDApfSVgO1xuICAgIHRoaXMuZWxNZXRlckdyaXRWYWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5ncml0KTtcbiAgICB0aGlzLmVsTWV0ZXJHcml0QmFyLnN0eWxlLndpZHRoID0gYCR7Y2xhbXAodGhpcy5ncml0LCAwLCAxMDApfSVgO1xuICAgIHRoaXMuZWxNZXRlckVmZlZhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmVmZmljYWN5KTtcbiAgICB0aGlzLmVsTWV0ZXJFZmZCYXIuc3R5bGUud2lkdGggPSBgJHtjbGFtcCh0aGlzLmVmZmljYWN5LCAwLCAxMDApfSVgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBY3Rpdml0eVBhbmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IGxlYXJuZXIgPSB0aGlzLmN1cnJlbnRMZWFybmVyO1xuICAgIGNvbnN0IHpvbmUgPSB0aGlzLmN1cnJlbnRab25lO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjb2FjaGluZycpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkVG9vbHMgPSBTVFVEWV9UT09MUy5maWx0ZXIoKHQpID0+IHQudW5sb2NrU3RhZ2UgPD0gdGhpcy5zdGFnZUluZGV4KTtcbiAgICAgIGNvbnN0IHpvbmVBZHZpY2UgPVxuICAgICAgICB6b25lID09PSAnZmxvdydcbiAgICAgICAgICA/ICdTd2VldCBzcG90ISBDaGFsbGVuZ2UgbWF0Y2hlcyBTa2lsbFx1MjAxNGxhdW5jaCBhIHB1enpsZSBmb3IgbWF4aW11bSBGbG93IGNvbWJvIHNwYXJrcy4nXG4gICAgICAgICAgOiB6b25lID09PSAnYW54aWV0eSdcbiAgICAgICAgICAgID8gJ0NoYWxsZW5nZSBpcyB0b28gaGlnaCBmb3IgY3VycmVudCBTa2lsbC4gTG93ZXIgQ2hhbGxlbmdlIGludG8gdGhlIGdsb3dpbmcgY2hhbm5lbCAob3IgYXJtIGEgU3R1ZHkgVG9vbCkhJ1xuICAgICAgICAgICAgOiAnQ2hhbGxlbmdlIGlzIHRvbyBlYXN5XHUyMDE0U2tpbGwgZ3Jvd3RoIHdpbGwgc3RhbGwuIFJhaXNlIENoYWxsZW5nZSB1cCBpbnRvIHRoZSBnbG93aW5nIEZsb3cgQ2hhbm5lbCEnO1xuXG4gICAgICBjb25zdCB0b29sc0h0bWwgPVxuICAgICAgICB1bmxvY2tlZFRvb2xzLmxlbmd0aCA+IDBcbiAgICAgICAgICA/IGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b29scy1zZWN0aW9uXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1raWNrZXJcIj5SRUFMLVdPUkxEIFNUVURZIFRPT0xTPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b29scy1ncmlkXCI+XG4gICAgICAgICAgICAgICAgJHt1bmxvY2tlZFRvb2xzXG4gICAgICAgICAgICAgICAgICAubWFwKCh0b29sKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHVzZXMgPSB0aGlzLnRvb2xVc2VzTGVmdFt0b29sLmlkXTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaXNBY3RpdmUgPVxuICAgICAgICAgICAgICAgICAgICAgICh0b29sLmlkID09PSAnZXJyb3JfbG9nJyAmJiB0aGlzLmFjdGl2ZUVycm9yTG9nKSB8fFxuICAgICAgICAgICAgICAgICAgICAgICh0b29sLmlkID09PSAnZmxhc2hjYXJkcycgJiYgdGhpcy5mbGFzaGNhcmRzVHVybnMgPiAwKSB8fFxuICAgICAgICAgICAgICAgICAgICAgICh0b29sLmlkID09PSAnZm9jdXNfdGltZXInICYmIHRoaXMuYWN0aXZlRm9jdXNUaW1lcikgfHxcbiAgICAgICAgICAgICAgICAgICAgICAodG9vbC5pZCA9PT0gJ3BlZXJfc3R1ZHknICYmIHRoaXMuYWN0aXZlUGVlckhpbnQpO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJ0b29sLWJ0biAke2lzQWN0aXZlID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXRvb2w9XCIke3Rvb2wuaWR9XCIgJHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHVzZXMgPD0gMCAmJiAhaXNBY3RpdmUgPyAnZGlzYWJsZWQnIDogJydcbiAgICAgICAgICAgICAgICAgICAgICB9IHRpdGxlPVwiJHt0b29sLnJlYWxXb3JsZFRpcH1cIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidG9vbC1pY29uXCI+JHt0b29sLmljb259PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b29sLWluZm9cIj5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b29sLW5hbWVcIj4ke3Rvb2wuc2hvcnRMYWJlbH08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidG9vbC11c2VzXCI+JHtpc0FjdGl2ZSA/ICdBQ1RJVkUnIDogYCR7dXNlc30gbGVmdGB9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgXG4gICAgICAgICAgOiAnJztcblxuICAgICAgY29uc3QgbGF1bmNoUHVsc2UgPVxuICAgICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDIgPyAnaGlnaGxpZ2h0LXB1bHNlJyA6ICcnO1xuXG4gICAgICB0aGlzLmVsQWN0aXZpdHlQYW5lbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1raWNrZXJcIj5DT0FDSElORyBEQVNIQk9BUkQgXHUyMDIyICR7bGVhcm5lci5ncmFkZS50b1VwcGVyQ2FzZSgpfTwvZGl2PlxuICAgICAgICA8aDMgY2xhc3M9XCJwYW5lbC10aXRsZVwiPkd1aWRlICR7bGVhcm5lci5uYW1lfSBpbnRvIEZsb3c8L2gzPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicXVvdGUtYm94XCI+XCIke2xlYXJuZXIuaW50cm9RdW90ZX1cIjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ29hbC1zdHJpcFwiPlxuICAgICAgICAgIDxzcGFuPlN0YWdlIE1hc3RlcnkgR29hbDwvc3Bhbj5cbiAgICAgICAgICA8c3Ryb25nPlJlYWNoIFNraWxsICR7bGVhcm5lci50YXJnZXRTa2lsbH08L3N0cm9uZz5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwicGFuZWwtZGVzY1wiPiR7em9uZUFkdmljZX08L3A+XG4gICAgICAgICR7dG9vbHNIdG1sfVxuICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWxhdW5jaC1wdXp6bGVcIiBjbGFzcz1cInByaW1hcnktYnRuIGdvbGQtY3RhICR7bGF1bmNoUHVsc2V9XCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgIFN0YXJ0IExvZ2ljIFB1enpsZSAoQ2hhbGxlbmdlICR7dGhpcy5jaGFsbGVuZ2V9KVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG5cbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGF1bmNoLXB1enpsZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMubGF1bmNoUHV6emxlKCkpO1xuICAgICAgdGhpcy5lbEFjdGl2aXR5UGFuZWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXRvb2xdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBjb25zdCB0aWQgPSBidG4uZGF0YXNldC50b29sIGFzIFRvb2xJZDtcbiAgICAgICAgICB0aGlzLmFjdGl2YXRlVG9vbCh0aWQpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3B1enpsZScgJiYgdGhpcy5jdXJyZW50UHV6emxlKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5jdXJyZW50UHV6emxlO1xuICAgICAgY29uc3QgdGllckxhYmVsID0gcC50aWVyID09PSAxID8gJ0ZvdW5kYXRpb25zJyA6IHAudGllciA9PT0gMiA/ICdJbnRlcm1lZGlhdGUnIDogJ0hvbm9ycyBDaGFsbGVuZ2UnO1xuXG4gICAgICB0aGlzLmVsQWN0aXZpdHlQYW5lbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1raWNrZXJcIj4ke3AuY2F0ZWdvcnl9IFx1MjAyMiAke3RpZXJMYWJlbH08L2Rpdj5cbiAgICAgICAgPGgzIGNsYXNzPVwicGFuZWwtdGl0bGVcIj4ke3AucHJvbXB0fTwvaDM+XG4gICAgICAgICR7cC52aXN1YWxEaXNwbGF5ID8gYDxkaXYgY2xhc3M9XCJwdXp6bGUtdmlzdWFsXCI+JHtwLnZpc3VhbERpc3BsYXl9PC9kaXY+YCA6ICcnfVxuICAgICAgICAke1xuICAgICAgICAgIHRoaXMuYWN0aXZlUGVlckhpbnRcbiAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJoaW50LWJhbm5lclwiPlx1RDgzRVx1REQxRCA8c3Ryb25nPlBlZXItU3R1ZHkgSGludDo8L3N0cm9uZz4gJHtwLmhpbnR9PC9kaXY+YFxuICAgICAgICAgICAgOiAnJ1xuICAgICAgICB9XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2VzLWdyaWRcIj5cbiAgICAgICAgICAke3AuY2hvaWNlc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKGMsIGkpID0+XG4gICAgICAgICAgICAgICAgYDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS1jaG9pY2U9XCIke2l9XCIgdHlwZT1cImJ1dHRvblwiPjxzdHJvbmc+JHtpICsgMX0uPC9zdHJvbmc+ICR7Y308L2J1dHRvbj5gLFxuICAgICAgICAgICAgKVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIHRoaXMuZWxBY3Rpdml0eVBhbmVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1jaG9pY2VdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnN1Ym1pdFB1enpsZUFuc3dlcihOdW1iZXIoYnRuLmRhdGFzZXQuY2hvaWNlKSk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc2V0YmFjaycgJiYgdGhpcy5jdXJyZW50U2V0YmFjaykge1xuICAgICAgY29uc3Qgc2IgPSB0aGlzLmN1cnJlbnRTZXRiYWNrO1xuICAgICAgdGhpcy5lbEFjdGl2aXR5UGFuZWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwta2lja2VyXCIgc3R5bGU9XCJjb2xvcjogdmFyKC0tY29yYWwpXCI+U0VUQkFDSyBDT0FDSElORyBNT01FTlQ8L2Rpdj5cbiAgICAgICAgPGgzIGNsYXNzPVwicGFuZWwtdGl0bGVcIj5DaG9vc2UgWW91ciBGZWVkYmFjayBQcm9tcHQ8L2gzPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicXVvdGUtYm94XCI+JHtzYi5sZWFybmVyVGhvdWdodH08L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJwYW5lbC1kZXNjXCI+JHtzYi5jb250ZXh0fTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLXN0YWNrXCI+XG4gICAgICAgICAgJHt0aGlzLnNodWZmbGVkRmVlZGJhY2tPcHRpb25zXG4gICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAob3B0LCBpZHgpID0+XG4gICAgICAgICAgICAgICAgYDxidXR0b24gY2xhc3M9XCJmZWVkYmFjay1vcHRpb24tYnRuXCIgZGF0YS1mYj1cIiR7aWR4fVwiIHR5cGU9XCJidXR0b25cIj48c3Ryb25nPiR7aWR4ICsgMX0uPC9zdHJvbmc+ICR7b3B0LnRleHR9PC9idXR0b24+YCxcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICB0aGlzLmVsQWN0aXZpdHlQYW5lbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZmJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBjb25zdCBvcHQgPSB0aGlzLnNodWZmbGVkRmVlZGJhY2tPcHRpb25zW051bWJlcihidG4uZGF0YXNldC5mYildO1xuICAgICAgICAgIGlmIChvcHQpIHRoaXMuc3VibWl0U2V0YmFja0Nob2ljZShvcHQpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2ZlZWRiYWNrJykge1xuICAgICAgdGhpcy5lbEFjdGl2aXR5UGFuZWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwta2lja2VyXCI+JHt0aGlzLmxhc3RGZWVkYmFja0dvb2QgPyAnQ09BQ0hJTkcgSU5TSUdIVCcgOiAnTUlORFNFVCBDSEVDSyd9PC9kaXY+XG4gICAgICAgIDxoMyBjbGFzcz1cInBhbmVsLXRpdGxlXCI+JHt0aGlzLmxhc3RGZWVkYmFja1RpdGxlfTwvaDM+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHQtYmFubmVyICR7dGhpcy5sYXN0RmVlZGJhY2tHb29kID8gJ2dvb2QnIDogJ3dhcm4nfVwiPlxuICAgICAgICAgIDxzdHJvbmc+VGFrZWF3YXk6PC9zdHJvbmc+ICR7dGhpcy5sYXN0RmVlZGJhY2tCb2R5fVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJwYW5lbC1kZXNjXCI+JHt0aGlzLmxhc3RGZWVkYmFja1N1Yn08L3A+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tY29udGludWUtdHVyblwiIGNsYXNzPVwicHJpbWFyeS1idG4gZ29sZC1jdGFcIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgQ29udGludWUgQ29hY2hpbmcgXHUyMTkyXG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcblxuICAgICAgZG9jdW1lbnRcbiAgICAgICAgLmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUtdHVybicpXG4gICAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRpbnVlQWZ0ZXJGZWVkYmFjaygpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZWxHbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gT2JqZWN0LnZhbHVlcyhDT05DRVBUUylcbiAgICAgIC5tYXAoXG4gICAgICAgIChjKSA9PiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYmxvY2tcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+JHtjLnRpdGxlfTwvc3Ryb25nPlxuICAgICAgICAgICAgPGRpdj4ke2MucGxhaW5EZWZpbml0aW9ufTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cIm1hcmdpbi10b3A6NHB4OyBjb2xvcjojZmRlNjhhOyBmb250LXNpemU6MTIuNXB4O1wiPlRpcDogJHtjLnJlYWxMaWZlRXhhbXBsZX08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRHcmFwaFNuYXBzaG90KCk6IEdyYXBoUmVuZGVyU25hcHNob3Qge1xuICAgIGNvbnN0IGxlYXJuZXIgPSB0aGlzLmN1cnJlbnRMZWFybmVyO1xuICAgIHJldHVybiB7XG4gICAgICBhbWJpZW50TW9kZTogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScsXG4gICAgICBza2lsbDogdGhpcy5za2lsbCxcbiAgICAgIGNoYWxsZW5nZTogdGhpcy5jaGFsbGVuZ2UsXG4gICAgICB0YXJnZXRTa2lsbDogbGVhcm5lci50YXJnZXRTa2lsbCxcbiAgICAgIGZsb3dIYWxmV2lkdGg6IHRoaXMuZmxvd0hhbGZXaWR0aCxcbiAgICAgIHpvbmU6IHRoaXMuY3VycmVudFpvbmUsXG4gICAgICBmbG93U3RyZWFrOiB0aGlzLmZsb3dTdHJlYWssXG4gICAgICBwb3J0cmFpdEluZGV4OiBsZWFybmVyLnBvcnRyYWl0SW5kZXgsXG4gICAgICBhY2NlbnRDb2xvcjogbGVhcm5lci5hY2NlbnRDb2xvcixcbiAgICAgIGxlYXJuZXJOYW1lOiBsZWFybmVyLm5hbWUsXG4gICAgICB0cmFpbDogdGhpcy50cmFpbCxcbiAgICAgIGhpZ2hsaWdodEdyYXBoOiB0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDAsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLmJ1aWxkR3JhcGhTbmFwc2hvdCgpO1xuICAgIHRoaXMuZ3JhcGguc3RlcChkdCwgc25hcCk7XG4gICAgdGhpcy5ncmFwaC5yZW5kZXIoc25hcCk7XG4gIH1cblxuICBwcml2YXRlIHRpY2sobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3dNcyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBub3dNcztcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy50aWNrKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgYXBwID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVJ1bnRpbWVTdGF0ZSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBhcHAuc2NyZWVuLFxuICAgICAgICAgIHBoYXNlOiBhcHAucGhhc2UsXG4gICAgICAgICAgc2NvcmU6IGFwcC5zY29yZSxcbiAgICAgICAgICBsaXZlczogYXBwLmxpdmVzLFxuICAgICAgICAgIHN0YWdlSW5kZXg6IGFwcC5zdGFnZUluZGV4LFxuICAgICAgICAgIGxlYXJuZXJOYW1lOiBhcHAuY3VycmVudExlYXJuZXIubmFtZSxcbiAgICAgICAgICBza2lsbDogYXBwLnNraWxsLFxuICAgICAgICAgIGNoYWxsZW5nZTogYXBwLmNoYWxsZW5nZSxcbiAgICAgICAgICBncml0OiBhcHAuZ3JpdCxcbiAgICAgICAgICBlZmZpY2FjeTogYXBwLmVmZmljYWN5LFxuICAgICAgICAgIHpvbmU6IGFwcC5jdXJyZW50Wm9uZSxcbiAgICAgICAgICBmbG93U3RyZWFrOiBhcHAuZmxvd1N0cmVhayxcbiAgICAgICAgICBwdXp6bGVzU29sdmVkOiBhcHAucHV6emxlc1NvbHZlZCxcbiAgICAgICAgICB0dXRvcmlhbEFjdGl2ZTogYXBwLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgICAgIHR1dG9yaWFsU3RlcEluZGV4OiBhcHAudHV0b3JpYWxTdGVwSW5kZXgsXG4gICAgICAgICAgYWN0aXZlQ29uY2VwdElkOiBhcHAuYWN0aXZlQ29uY2VwdElkLFxuICAgICAgICAgIHBsYXllcjoge1xuICAgICAgICAgICAgeDogYXBwLnNraWxsLFxuICAgICAgICAgICAgeTogYXBwLmNoYWxsZW5nZSxcbiAgICAgICAgICAgIHpvbmU6IGFwcC5jdXJyZW50Wm9uZSxcbiAgICAgICAgICAgIGZsb3dTdHJlYWs6IGFwcC5mbG93U3RyZWFrLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGFwcC5zdGVwU2ltdWxhdGlvbigxIC8gNjApO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgYXBwLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgICAgICBhcHAuc3RhcnROZXdSdW4oKTtcbiAgICAgIH0sXG4gICAgICBzZXRDaGFsbGVuZ2UodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgYXBwLnNldENoYWxsZW5nZSh2YWwsIHRydWUpO1xuICAgICAgfSxcbiAgICAgIGxhdW5jaFB1enpsZSgpOiB2b2lkIHtcbiAgICAgICAgYXBwLmxhdW5jaFB1enpsZSgpO1xuICAgICAgfSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBGbG93U3RhdGVEb2pvQXBwKCk7XG52b2lkIGFwcC5ib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxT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
