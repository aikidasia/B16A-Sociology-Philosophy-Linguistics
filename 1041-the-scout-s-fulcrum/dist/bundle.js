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

  // src/scenarios.ts
  var GLOSSARY = {
    cognitive_dissonance: {
      id: "cognitive_dissonance",
      term: "Cognitive Dissonance",
      plainDefinition: "That uncomfortable mental tug-of-war you feel when new facts clash with something you already believed or chose.",
      realLifeExample: "Example: You believe you are always right about movies, then your favorite director makes a boring film\u2014so you feel tempted to pretend you liked it."
    },
    soldier_vs_scout: {
      id: "soldier_vs_scout",
      term: "Soldier vs. Scout Mindset",
      plainDefinition: "A Soldier tries to defend their old belief no matter what. A Scout tries to see the map clearly\u2014even when new facts mean changing their mind!",
      realLifeExample: "Example: Changing your mind when new evidence arrives is not weakness\u2014it is a Scout superpower."
    },
    rationalization: {
      id: "rationalization",
      term: "Rationalization",
      plainDefinition: "Making up a smooth-sounding excuse to protect an old choice instead of looking honestly at the real evidence.",
      realLifeExample: 'Example: Saying "The teacher just graded unfairly" instead of noticing you skipped studying Chapter 4.'
    },
    sunk_cost: {
      id: "sunk_cost",
      term: "Sunk Cost Fallacy",
      plainDefinition: "Sticking with a bad choice just because you already spent money, time, or effort on it\u2014even though past spending is already gone and cannot come back.",
      realLifeExample: "Example: Sitting through a miserable movie you hate just because you paid $12 for the ticket. Only your future time matters now!"
    },
    identity_vs_hypothesis: {
      id: "identity_vs_hypothesis",
      term: "Identity vs. Hypothesis",
      plainDefinition: "Your Identity is who you are as a person (smart, kind, capable). A Hypothesis is just a testable guess or plan. When a plan fails, your guess was wrong\u2014not YOU.",
      realLifeExample: 'Example: "I am a curious builder" (Identity) stays true even if "This specific kit is fun" (Hypothesis) turns out false.'
    },
    cherry_picking: {
      id: "cherry_picking",
      term: "Cherry-Picking Data",
      plainDefinition: "Only counting the results that support your favorite guess while hiding or ignoring the results that disagree.",
      realLifeExample: "Example: Recording only the one day your plant grew fast and erasing the ten days it barely grew."
    },
    perspective_mirror: {
      id: "perspective_mirror",
      term: "Perspective Mirror",
      plainDefinition: 'A mental tool where you step back and look at feedback like an outside coach: "Is this person attacking ME, or helping improve our shared IDEA?"',
      realLifeExample: 'Example: Turning "She hates my slides" into "She spotted a date error that will save our grade."'
    },
    future_value_matrix: {
      id: "future_value_matrix",
      term: "Future-Value Matrix",
      plainDefinition: "A real-world decision table that compares options using ONLY what happens next (future joy, growth, energy)\u2014leaving past sunk costs out of the math.",
      realLifeExample: "Example: Choosing next semester\u2019s club based on what excites you now, not how much gear you bought two years ago."
    }
  };
  var SCENARIOS = [
    {
      id: "tutorial_hoodie",
      shortTitle: "Tutorial",
      title: "The Fulcrum Basics: The Lucky Hoodie",
      category: "Interactive Tutorial",
      isTutorial: true,
      introConceptIds: ["cognitive_dissonance", "soldier_vs_scout"],
      dilemma: 'You believe your blue hoodie is "lucky" for soccer games, but your team just lost 3 games in a row while you wore it.',
      leftPanLabel: "OLD BELIEF + EXCUSES",
      rightPanLabel: "NEW EVIDENCE",
      beliefSummary: '"My blue hoodie makes us win!"',
      evidenceSummary: "Team lost 3 straight games in the hoodie.",
      thoughts: [
        {
          id: "tut_r1",
          text: '"Those 3 losses do not count\u2014the refs were totally unfair!"',
          isRationalization: true,
          label: "Rationalization",
          weight: 2.2,
          feedback: "Nice spot! Blaming the refs is a Rationalization\u2014an excuse to protect the lucky-hoodie belief. Watch the scale shift!"
        },
        {
          id: "tut_r2",
          text: '"Maybe the hoodie only works on sunny Saturdays."',
          isRationalization: true,
          label: "Moving the Goalposts",
          weight: 1.8,
          feedback: "Sharp Scout eyes! Changing the rules after losing is another excuse. Both excuses are cleared!"
        },
        {
          id: "tut_f1",
          text: '"The hoodie is super warm and cozy on chilly mornings."',
          isRationalization: false,
          label: "Simple Fact",
          weight: 0.6,
          feedback: "Hold on\u2014that is just a harmless, honest fact! Keep real facts on the scale and only clear the excuses."
        }
      ],
      tool: { type: "none" },
      conclusionPrompt: "Excuses cleared! Now update your mind honestly to bring the Fulcrum into golden balance:",
      conclusions: [
        {
          id: "tut_c1",
          text: "Keep insisting the hoodie is magic and refuse to check the win record.",
          isScoutChoice: false,
          feedback: "That is Soldier Mindset\u2014defending an old belief instead of looking at the evidence. Try the Scout choice!"
        },
        {
          id: "tut_c2",
          text: "Admit the hoodie is just cozy\u2014not magic\u2014and focus on passing practice to win.",
          isScoutChoice: true,
          feedback: "Balance achieved! Updating your mind with new facts earns a Scout Mindset Bonus!"
        }
      ],
      scoutTakeaway: "You learned the 3 Scout steps: notice Cognitive Dissonance, clear Rationalization excuses, and update your mind cleanly with evidence.",
      badgeName: "Fulcrum Apprentice"
    },
    {
      id: "case1_sunk_cost",
      shortTitle: "Case 1: Sunk Cost",
      title: "The $60 Robotics Kit Trap",
      category: "Financial Investment",
      introConceptIds: ["sunk_cost", "rationalization"],
      dilemma: "You spent $60 of your saved birthday money on a 6-week robotics kit. After 2 weeks, parts are missing and you dread opening it\u2014while a free school robotics club starts next week.",
      leftPanLabel: "PAST SPENDING + EXCUSES",
      rightPanLabel: "FUTURE VALUE",
      beliefSummary: '"I must finish this $60 kit."',
      evidenceSummary: "Kit is broken; free club has mentors & parts.",
      thoughts: [
        {
          id: "c1_r1",
          text: '"I already spent $60! If I stop now, that money is wasted."',
          isRationalization: true,
          label: "Sunk Cost Fallacy",
          weight: 2.4,
          feedback: "Cleared! The $60 is already gone either way. Spending 4 more miserable weeks will not bring the $60 back!"
        },
        {
          id: "c1_r2",
          text: '"If I switch to the free club, everyone will think I am a quitter."',
          isRationalization: true,
          label: "Ego Defense",
          weight: 1.9,
          feedback: "Great catch! Worrying about looking wrong is Soldier Mindset protecting your ego instead of your future."
        },
        {
          id: "c1_r3",
          text: '"Maybe box 3 will magically have better instructions."',
          isRationalization: true,
          label: "Wishful Thinking",
          weight: 1.6,
          feedback: "Cleared! Hoping without evidence keeps you stuck in a bad investment."
        },
        {
          id: "c1_f1",
          text: '"I only have 4 free hours each week for robotics."',
          isRationalization: false,
          label: "Real Constraint",
          weight: 0.7,
          feedback: "That is a real-world fact! Your 4 weekly hours are precious future value\u2014leave this fact on the scale."
        }
      ],
      tool: {
        type: "identity_splitter",
        title: "Tool: Identity vs. Hypothesis Splitter",
        instruction: "Sort each statement: is it part of your Identity (who you are) or a Testable Hypothesis (an idea you can update)?",
        conceptId: "identity_vs_hypothesis",
        cards: [
          {
            id: "sp1",
            statement: '"I am a curious, capable learner who loves building things."',
            correctBucket: "identity",
            feedback: "Yes! Your core identity stays strong even when a specific product fails."
          },
          {
            id: "sp2",
            statement: '"This $60 subscription kit is the best way to spend my next 4 weeks."',
            correctBucket: "hypothesis",
            feedback: "Correct! That is a testable hypothesis\u2014and new evidence shows it is false."
          },
          {
            id: "sp3",
            statement: '"Smart people make smart updates when they get better information."',
            correctBucket: "identity",
            feedback: "Spot on! Being a Scout is an identity you can be proud of."
          }
        ]
      },
      conclusionPrompt: "Since the $60 is already gone (sunk cost), which choice gives you the highest FUTURE value?",
      conclusions: [
        {
          id: "c1_c1",
          text: 'Force yourself through 4 more weeks of the broken kit so the $60 feels "used."',
          isScoutChoice: false,
          feedback: "Watch out for the Sunk Cost Trap! That trades 4 future weeks of misery for money that is already spent."
        },
        {
          id: "c1_c2",
          text: "Accept the $60 as a lesson learned, stop the kit, and invest your 4 weekly hours in the free robotics club.",
          isScoutChoice: true,
          feedback: "Clean Scout update! You protected your future time and separated your worth from one bad purchase."
        },
        {
          id: "c1_c3",
          text: "Quit robotics completely because buying a broken kit proves you are bad at tech.",
          isScoutChoice: false,
          feedback: "Remember the Identity Splitter: the kit was flawed, not your ability to learn robotics!"
        }
      ],
      scoutTakeaway: "Past money is already gone (sunk cost). Scouts judge choices by FUTURE value\u2014and separate their personal identity from a testable plan.",
      badgeName: "Sunk-Cost Navigator"
    },
    {
      id: "case2_science_fair",
      shortTitle: "Case 2: Science Fair",
      title: "The Science Fair Hypothesis",
      category: "Academic & Testing",
      introConceptIds: ["cherry_picking"],
      dilemma: 'You painted a giant poster titled "Classical Music = Super Sprouts!"\u2014but your 14-day lab data shows silent bean sprouts grew 2 cm taller.',
      leftPanLabel: "FAVORITE GUESS",
      rightPanLabel: "LAB MEASUREMENTS",
      beliefSummary: '"Music makes sprouts grow faster!"',
      evidenceSummary: "Silent plants grew taller in 3 of 4 trials.",
      thoughts: [
        {
          id: "c2_r1",
          text: '"I will just delete Trial 3 from my chart\u2014that silent plant looks like a fluke."',
          isRationalization: true,
          label: "Cherry-Picking",
          weight: 2.3,
          feedback: "Caught it! Deleting inconvenient measurements is Cherry-Picking Data\u2014it breaks honest science."
        },
        {
          id: "c2_r2",
          text: '"My poster is already painted in glitter glue, so my guess HAS to be right!"',
          isRationalization: true,
          label: "Sunk Effort",
          weight: 1.9,
          feedback: "Cleared! Past poster effort does not change how bean sprouts actually grow."
        },
        {
          id: "c2_r3",
          text: '"The silent plants must have secretly heard music through the wall."',
          isRationalization: true,
          label: "Invented Excuse",
          weight: 1.8,
          feedback: "Cleared! Making up untested stories to rescue a favorite guess is classic Soldier Mindset."
        },
        {
          id: "c2_f1",
          text: '"Both plant trays got the exact same water and windowsill light."',
          isRationalization: false,
          label: "Fair Test Fact",
          weight: 0.7,
          feedback: "Good eye! That is a controlled-variable fact that makes your lab data trustworthy."
        }
      ],
      tool: {
        type: "evidence_log",
        title: "Tool: Evidence Log & Hypothesis Checker",
        instruction: 'Log each lab trial honestly: does it SUPPORT or CHALLENGE "Music makes sprouts grow faster"?',
        conceptId: "cherry_picking",
        hypothesisText: "Hypothesis: Classical music makes bean sprouts grow taller.",
        trials: [
          {
            id: "tr1",
            trialName: "Trial 1 (Day 14)",
            result: "Music: 11.2 cm | Silent: 13.4 cm",
            correctVerdict: "challenges",
            feedback: "Logged honestly! Silent grew 2.2 cm taller\u2014challenges the hypothesis."
          },
          {
            id: "tr2",
            trialName: "Trial 2 (Day 14)",
            result: "Music: 12.1 cm | Silent: 11.9 cm",
            correctVerdict: "supports",
            feedback: "Logged! Music was slightly taller by 0.2 cm\u2014we record EVERY trial fairly."
          },
          {
            id: "tr3",
            trialName: "Trial 3 (Day 14)",
            result: "Music: 10.5 cm | Silent: 13.1 cm",
            correctVerdict: "challenges",
            feedback: "Logged! Silent grew 2.6 cm taller\u2014another clear challenge."
          },
          {
            id: "tr4",
            trialName: "Trial 4 (Day 14)",
            result: "Music: 11.0 cm | Silent: 12.9 cm",
            correctVerdict: "challenges",
            feedback: "Evidence Log complete! 3 of 4 trials challenge the original guess."
          }
        ]
      },
      conclusionPrompt: "Your Evidence Log is complete and unbiased. How should a Scout Scientist present the project?",
      conclusions: [
        {
          id: "c2_c1",
          text: "Only display Trial 2 on the poster so the original title still looks true.",
          isScoutChoice: false,
          feedback: 'That is Cherry-Picking! Judges respect honest data far more than a "proven" guess.'
        },
        {
          id: "c2_c2",
          text: 'Keep all 4 trials, add a neat "What We Actually Discovered!" banner, and explain why the hypothesis updated.',
          isScoutChoice: true,
          feedback: "Brilliant Scout science! Real scientists celebrate when an experiment teaches them something unexpected."
        }
      ],
      scoutTakeaway: "In science and school, an Evidence Log protects you from Cherry-Picking. Disproving your own guess with honest data is a huge win!",
      badgeName: "Honest Empiricist"
    },
    {
      id: "case3_group_project",
      shortTitle: "Case 3: Feedback",
      title: "The Group Project & Feedback",
      category: "Social & Life Skills",
      introConceptIds: ["perspective_mirror"],
      dilemma: "You built the history slides last night. Your teammate Maya points out two swapped dates and says the slides have too much text to read aloud.",
      leftPanLabel: "EGO & DEFENSIVENESS",
      rightPanLabel: "TEAM CLARITY",
      beliefSummary: '"My slides are already great!"',
      evidenceSummary: "2 dates are swapped; slides have dense paragraphs.",
      thoughts: [
        {
          id: "c3_r1",
          text: '"Maya is just trying to boss me around and take credit."',
          isRationalization: true,
          label: "Mind-Reading Defense",
          weight: 2.2,
          feedback: "Cleared! Assuming bad motives protects our pride, but blocks helpful feedback."
        },
        {
          id: "c3_r2",
          text: '"Nobody in class will even notice two swapped dates."',
          isRationalization: true,
          label: "Minimizing the Flaw",
          weight: 1.9,
          feedback: "Cleared! Downplaying a real mistake is Soldier Mindset trying to avoid a quick fix."
        },
        {
          id: "c3_r3",
          text: '"I stayed up late making these, so we should keep every word."',
          isRationalization: true,
          label: "Sunk Effort",
          weight: 1.8,
          feedback: "Cleared! Hard work is awesome, and editing makes that hard work shine even brighter."
        },
        {
          id: "c3_f1",
          text: '"We have 20 minutes before class to polish the presentation."',
          isRationalization: false,
          label: "Useful Fact",
          weight: 0.7,
          feedback: "Real fact! 20 minutes is plenty of time to fix the dates and trim bullet points."
        }
      ],
      tool: {
        type: "perspective_mirror",
        title: "Tool: The Perspective Mirror",
        instruction: "Flip each defensive Soldier thought in the mirror to see the calm, objective Scout reframing.",
        conceptId: "perspective_mirror",
        pairs: [
          {
            id: "mp1",
            soldierThought: '"She thinks I did a terrible job."',
            scoutReframe: '"She checked the dates because she cares about our team grade."'
          },
          {
            id: "mp2",
            soldierThought: '"Changing my slides means I failed."',
            scoutReframe: '"Editing a first draft is how great presentations are made."'
          },
          {
            id: "mp3",
            soldierThought: '"If I admit a mistake, I will look weak."',
            scoutReframe: '"Welcoming good catches makes me a trusted teammate."'
          }
        ]
      },
      conclusionPrompt: "With your Perspective Mirror clear, how do you respond to Maya?",
      conclusions: [
        {
          id: "c3_c1",
          text: "Argue back and point out a typo Maya made last month.",
          isScoutChoice: false,
          feedback: "That escalates Soldier Mindset! Deflecting does not fix the swapped dates."
        },
        {
          id: "c3_c2",
          text: 'Say "Great catch on those dates\u2014let us shorten the bullets together in the next 15 minutes!"',
          isScoutChoice: true,
          feedback: "Outstanding! You separated your ego from the slide deck and turned feedback into teamwork."
        }
      ],
      scoutTakeaway: "The Perspective Mirror separates WHO you are from the work on the table. Thanking someone for a catch is a sign of confidence!",
      badgeName: "Mirror Diplomat"
    },
    {
      id: "case4_decision_matrix",
      shortTitle: "Case 4: Life Matrix",
      title: "The Real-World Decision Matrix",
      category: "Future-Focused Choices",
      introConceptIds: ["future_value_matrix"],
      dilemma: "You played travel soccer for 3 years ($120 cleats, trophies), but now feel burned out. Should you sign up for Year 4 or switch to Track & Digital Art Club?",
      leftPanLabel: "PAST HABITS & SUNK COSTS",
      rightPanLabel: "FUTURE-VALUE SCORE",
      beliefSummary: '"I have always been the soccer kid."',
      evidenceSummary: "Low joy in soccer; high excitement for Track & Art.",
      thoughts: [
        {
          id: "c4_r1",
          text: '"I spent $120 on cleats last year\u2014I HAVE to play another season."',
          isRationalization: true,
          label: "Sunk Cost",
          weight: 2.3,
          feedback: "Cleared! Past cleat money is gone. Only your next 6 months of happiness and growth count."
        },
        {
          id: "c4_r2",
          text: '"Three years of practice would be completely wasted if I switch."',
          isRationalization: true,
          label: "Sunk Time Myth",
          weight: 2.1,
          feedback: "Cleared! Your fitness, teamwork, and friendships stay with you forever\u2014nothing is wasted!"
        },
        {
          id: "c4_r3",
          text: '"People know me as the soccer kid\u2014I cannot change my label."',
          isRationalization: true,
          label: "Identity Lock-In",
          weight: 1.9,
          feedback: "Cleared! You are allowed to grow and explore new interests as you change."
        },
        {
          id: "c4_f1",
          text: '"Both options fit my school homework schedule."',
          isRationalization: false,
          label: "Schedule Fact",
          weight: 0.7,
          feedback: "Helpful constraint fact\u2014leave it on the scale so you can compare future value fairly."
        }
      ],
      tool: {
        type: "future_matrix",
        title: "Tool: Pros/Cons & Future-Value Matrix",
        instruction: "First filter out past Sunk Costs, then verify each forward-looking criterion (1\u20135 scale) to compute the true Future Value.",
        conceptId: "future_value_matrix",
        optionAName: "Year 4 Travel Soccer",
        optionBName: "Track + Digital Art",
        sunkCostNote: "Past Sunk Cost: $120 cleats + 3 years of past practices (Click to Filter Out!)",
        rows: [
          { id: "m1", criterion: "Weekly Joy & Fun", optionAScore: 2, optionBScore: 5, isFutureFocused: true },
          { id: "m2", criterion: "New Skills I Want to Learn", optionAScore: 2, optionBScore: 5, isFutureFocused: true },
          { id: "m3", criterion: "Healthy Rest & Energy", optionAScore: 2, optionBScore: 4, isFutureFocused: true },
          { id: "m4", criterion: "Excitement for Next 6 Months", optionAScore: 1, optionBScore: 5, isFutureFocused: true }
        ]
      },
      conclusionPrompt: "Your Future-Value Matrix shows Track + Digital Art leads 19 to 7. What is the honest Scout move?",
      conclusions: [
        {
          id: "c4_c1",
          text: "Sign up for Year 4 Travel Soccer anyway so the old cleats do not sit in the closet.",
          isScoutChoice: false,
          feedback: "That lets past spending boss your future around! Look back at the 19 vs. 7 Future-Value score."
        },
        {
          id: "c4_c2",
          text: "Celebrate 3 great years of soccer, thank your coach, and sign up for Track + Digital Art for next season.",
          isScoutChoice: true,
          feedback: "Master Scout decision! You honored your past without letting it trap your future."
        }
      ],
      scoutTakeaway: "A Future-Value Matrix filters out sunk costs and scores only what matters going forward: joy, growth, energy, and excitement.",
      badgeName: "Master Scout Strategist"
    }
  ];

  // src/scaleCanvas.ts
  var ScaleCanvas = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    // Physics state of the beam (radians: negative = tilted left/down, positive = tilted right/down)
    angle = -0.22;
    angularVel = 0;
    targetAngle = -0.22;
    equilibriumGlow = 0;
    pulseRing = 0;
    particles = [];
    dust = [];
    state = {
      mode: "title",
      leftLabel: "OLD BELIEF",
      rightLabel: "NEW EVIDENCE",
      leftSubtext: "",
      rightSubtext: "",
      tokens: [],
      soldierMeter: 60,
      scoutMeter: 20,
      isBalanced: false
    };
    onResizeBound;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      for (let i = 0; i < 36; i++) {
        this.dust.push({
          x: Math.random(),
          y: Math.random(),
          r: 1 + Math.random() * 2.1,
          speed: 8e-3 + Math.random() * 0.014,
          alpha: 0.14 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.onResizeBound = () => this.resize();
      window.addEventListener("resize", this.onResizeBound);
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    setState(next) {
      this.state = { ...this.state, ...next };
      this.recomputeTargetAngle();
    }
    getAngle() {
      return this.angle;
    }
    recomputeTargetAngle() {
      if (this.state.mode === "title") {
        this.targetAngle = 0;
        return;
      }
      if (this.state.isBalanced) {
        this.targetAngle = 0;
        return;
      }
      let leftW = 1;
      let rightW = 1;
      for (const t of this.state.tokens) {
        if (t.side === "left") leftW += t.weight;
        else rightW += t.weight;
      }
      const diff = rightW - leftW;
      const clamped = Math.max(-0.34, Math.min(0.34, diff * 0.055));
      this.targetAngle = clamped;
    }
    triggerClearBurst(side, color = "#38d9c0") {
      const geom = this.getScaleGeometry();
      const pan = side === "left" ? geom.leftPan : geom.rightPan;
      for (let i = 0; i < 18; i++) {
        const a = Math.PI * 2 * i / 18 + Math.random() * 0.3;
        const spd = 45 + Math.random() * 110;
        this.particles.push({
          x: pan.x + (Math.random() - 0.5) * 30,
          y: pan.y - 12 + (Math.random() - 0.5) * 14,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 35,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          size: 3 + Math.random() * 4,
          color,
          shape: i % 2 === 0 ? "diamond" : "circle"
        });
      }
      this.angularVel += side === "left" ? 0.55 : -0.45;
    }
    triggerBalanceCelebration() {
      const geom = this.getScaleGeometry();
      this.pulseRing = 1;
      for (let i = 0; i < 34; i++) {
        const a = Math.PI * 2 * i / 34;
        const spd = 70 + Math.random() * 130;
        this.particles.push({
          x: geom.cx,
          y: geom.pivotY,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.45,
          size: 3.5 + Math.random() * 4.5,
          color: i % 3 === 0 ? "#f5d78e" : "#38d9c0",
          shape: "diamond"
        });
      }
    }
    triggerSoldierShake() {
      this.angularVel -= 0.7;
      const geom = this.getScaleGeometry();
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 65;
        this.particles.push({
          x: geom.leftPan.x,
          y: geom.leftPan.y - 10,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 15,
          life: 0,
          maxLife: 0.45,
          size: 3,
          color: "#ef5b5b",
          shape: "circle"
        });
      }
    }
    step(dt) {
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;
      let goal = this.targetAngle;
      if (this.state.mode === "title") {
        goal = Math.sin(this.time * 0.85) * 0.14;
      } else if (this.state.isBalanced) {
        goal = Math.sin(this.time * 1.1) * 0.012;
      }
      const stiffness = 24;
      const damping = 5.4;
      const accel = (goal - this.angle) * stiffness - this.angularVel * damping;
      this.angularVel += accel * clampedDt;
      this.angle += this.angularVel * clampedDt;
      const targetGlow = this.state.isBalanced ? 1 : 0;
      this.equilibriumGlow += (targetGlow - this.equilibriumGlow) * Math.min(1, clampedDt * 4.5);
      if (this.pulseRing > 0) {
        this.pulseRing = Math.max(0, this.pulseRing - clampedDt * 1.15);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += 40 * clampedDt;
        p.vx *= 0.985;
      }
    }
    getScaleGeometry() {
      const w = this.width;
      const h = this.height;
      const isShort = h < 500;
      const isNarrow = w < 640;
      const cx = w * 0.5;
      let pivotY;
      if (this.state.mode === "title") {
        pivotY = h * 0.48;
      } else if (isShort) {
        pivotY = h * 0.28;
      } else if (isNarrow) {
        pivotY = h * 0.37;
      } else {
        pivotY = h * 0.37;
      }
      const halfBeam = Math.min(w * 0.26, isShort ? 145 : isNarrow ? 102 : 215);
      const chainLen = Math.min(h * 0.13, isShort ? 48 : isNarrow ? 64 : 88);
      const panWidth = Math.min(halfBeam * 0.78, isNarrow ? 84 : 132);
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      const leftHookX = cx - halfBeam * cos;
      const leftHookY = pivotY - halfBeam * sin;
      const rightHookX = cx + halfBeam * cos;
      const rightHookY = pivotY + halfBeam * sin;
      const sway = Math.sin(this.time * 2.1) * 2.2 - this.angularVel * 8;
      return {
        cx,
        pivotY,
        halfBeam,
        chainLen,
        panWidth,
        leftHook: { x: leftHookX, y: leftHookY },
        rightHook: { x: rightHookX, y: rightHookY },
        leftPan: { x: leftHookX + sway, y: leftHookY + chainLen },
        rightPan: { x: rightHookX + sway, y: rightHookY + chainLen }
      };
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bg.addColorStop(0, "#162844");
      bg.addColorStop(0.52, "#0d1a2e");
      bg.addColorStop(1, "#070e1a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const geom = this.getScaleGeometry();
      this.drawCompassBackdrop(ctx, geom.cx, geom.pivotY, Math.min(w, h));
      for (const d of this.dust) {
        const yPos = ((d.y - this.time * d.speed) % 1 + 1) % 1;
        const xPos = d.x + Math.sin(this.time * 0.5 + d.phase) * 0.012;
        ctx.fillStyle = `rgba(217, 177, 95, ${d.alpha * (0.65 + 0.35 * Math.sin(this.time * 1.4 + d.phase))})`;
        ctx.beginPath();
        ctx.arc(xPos * w, yPos * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.pulseRing > 0) {
        const progress = 1 - this.pulseRing;
        ctx.save();
        ctx.strokeStyle = `rgba(56, 217, 192, ${this.pulseRing * 0.65})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(geom.cx, geom.pivotY, 32 + progress * 210, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      this.drawFulcrumStand(ctx, geom);
      this.drawBeamAndPans(ctx, geom);
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        if (p.shape === "diamond") {
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    drawCompassBackdrop(ctx, cx, cy, minDim) {
      ctx.save();
      ctx.translate(cx, cy);
      const axisGrad = ctx.createLinearGradient(0, -minDim * 0.55, 0, minDim * 0.55);
      axisGrad.addColorStop(0, "rgba(56, 217, 192, 0)");
      axisGrad.addColorStop(0.5, "rgba(217, 177, 95, 0.22)");
      axisGrad.addColorStop(1, "rgba(56, 217, 192, 0)");
      ctx.strokeStyle = axisGrad;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -minDim * 0.55);
      ctx.lineTo(0, minDim * 0.55);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 90 - 160, -minDim * 0.5);
        ctx.lineTo(i * 90 + 160, minDim * 0.5);
        ctx.stroke();
      }
      const outerR = Math.min(minDim * 0.44, 300);
      ctx.save();
      ctx.rotate(this.time * 0.035);
      ctx.strokeStyle = "rgba(217, 177, 95, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(217, 177, 95, 0.1)";
      ctx.beginPath();
      ctx.arc(0, 0, outerR * 0.84, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 36; i++) {
        const a = i * Math.PI * 2 / 36;
        const major = i % 9 === 0;
        const r1 = outerR * (major ? 0.91 : 0.95);
        const r2 = outerR;
        ctx.strokeStyle = major ? "rgba(245, 215, 142, 0.34)" : "rgba(217, 177, 95, 0.16)";
        ctx.lineWidth = major ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.rotate(-this.time * 0.025);
      const innerR = outerR * 0.52;
      ctx.strokeStyle = "rgba(56, 217, 192, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(217, 177, 95, 0.06)";
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -innerR * 0.92);
        ctx.lineTo(10, -10);
        ctx.lineTo(0, 0);
        ctx.lineTo(-10, -10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }
    drawFulcrumStand(ctx, geom) {
      const { cx, pivotY, chainLen } = geom;
      const baseY = pivotY + chainLen + 36;
      const glowColor = this.equilibriumGlow > 0.35 ? `rgba(56, 217, 192, ${0.24 + this.equilibriumGlow * 0.25})` : this.state.soldierMeter > this.state.scoutMeter ? "rgba(239, 91, 91, 0.2)" : "rgba(56, 217, 192, 0.2)";
      const pivotGlow = ctx.createRadialGradient(cx, pivotY, 4, cx, pivotY, 86);
      pivotGlow.addColorStop(0, glowColor);
      pivotGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = pivotGlow;
      ctx.beginPath();
      ctx.arc(cx, pivotY, 86, 0, Math.PI * 2);
      ctx.fill();
      const pillarGrad = ctx.createLinearGradient(cx - 10, pivotY, cx + 10, pivotY);
      pillarGrad.addColorStop(0, "#7c5d24");
      pillarGrad.addColorStop(0.5, "#f2d388");
      pillarGrad.addColorStop(1, "#7c5d24");
      ctx.fillStyle = pillarGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 5, pivotY + 12);
      ctx.lineTo(cx + 5, pivotY + 12);
      ctx.lineTo(cx + 12, baseY - 12);
      ctx.lineTo(cx - 12, baseY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#15253f";
      ctx.strokeStyle = "#d9b15f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, pivotY - 2);
      ctx.lineTo(cx + 22, pivotY + 34);
      ctx.lineTo(cx - 22, pivotY + 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pillarGrad;
      ctx.beginPath();
      ctx.roundRect(cx - 64, baseY - 12, 128, 12, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 244, 214, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      const needleLen = 28;
      ctx.save();
      ctx.translate(cx, pivotY);
      ctx.strokeStyle = "rgba(245, 215, 142, 0.4)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -needleLen - 10);
      ctx.lineTo(0, -needleLen - 3);
      ctx.stroke();
      ctx.rotate(this.angle);
      ctx.strokeStyle = this.state.isBalanced ? "#64f4dc" : "#f5d78e";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -needleLen);
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = this.state.isBalanced ? "#64f4dc" : "#f5d78e";
      ctx.arc(0, -needleLen, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawBeamAndPans(ctx, geom) {
      const { cx, pivotY, halfBeam, panWidth, leftHook, rightHook, leftPan, rightPan } = geom;
      ctx.strokeStyle = "rgba(217, 177, 95, 0.72)";
      ctx.lineWidth = 1.6;
      const drawChains = (hook, pan) => {
        ctx.beginPath();
        ctx.moveTo(hook.x, hook.y);
        ctx.lineTo(pan.x - panWidth * 0.44, pan.y);
        ctx.moveTo(hook.x, hook.y);
        ctx.lineTo(pan.x + panWidth * 0.44, pan.y);
        ctx.stroke();
      };
      drawChains(leftHook, leftPan);
      drawChains(rightHook, rightPan);
      ctx.save();
      ctx.translate(cx, pivotY);
      ctx.rotate(this.angle);
      const beamGrad = ctx.createLinearGradient(-halfBeam, -5, halfBeam, 5);
      beamGrad.addColorStop(0, "#9b7733");
      beamGrad.addColorStop(0.25, "#f2d388");
      beamGrad.addColorStop(0.5, "#d9b15f");
      beamGrad.addColorStop(0.75, "#f2d388");
      beamGrad.addColorStop(1, "#9b7733");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.roundRect(-halfBeam - 6, -4.5, (halfBeam + 6) * 2, 9, 4.5);
      ctx.fill();
      ctx.fillStyle = "#fff0c4";
      ctx.beginPath();
      ctx.arc(-halfBeam, 0, 5.5, 0, Math.PI * 2);
      ctx.arc(halfBeam, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f1c31";
      ctx.strokeStyle = "#f5d78e";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = this.state.isBalanced ? "#38d9c0" : "#ef5b5b";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.drawPan(ctx, leftPan.x, leftPan.y, panWidth, "left");
      this.drawPan(ctx, rightPan.x, rightPan.y, panWidth, "right");
    }
    drawPan(ctx, px, py, panWidth, side) {
      const isLeft = side === "left";
      const accent = isLeft ? this.state.isBalanced ? "#38d9c0" : "#ef5b5b" : "#38d9c0";
      const tokens = this.state.tokens.filter((t) => t.side === side);
      const cols = Math.min(3, Math.max(1, tokens.length));
      tokens.forEach((tok, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const spacing = 22;
        const startX = px - (cols - 1) * spacing / 2;
        const tx = startX + col * spacing;
        const ty = py - 11 - row * 17;
        ctx.save();
        ctx.translate(tx, ty);
        if (tok.kind === "rationalization" || tok.kind === "sunk") {
          ctx.fillStyle = tok.kind === "sunk" ? "#c93c3c" : "#ef6b5b";
          ctx.strokeStyle = "#ffd1c2";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(9, -2);
          ctx.lineTo(6, 7);
          ctx.lineTo(-6, 7);
          ctx.lineTo(-9, -2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (tok.kind === "fact") {
          ctx.fillStyle = "#d9b15f";
          ctx.strokeStyle = "#fff3cf";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(-7, -7, 14, 14, 3);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = "#38d9c0";
          ctx.strokeStyle = "#c8fff5";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(8, 0);
          ctx.lineTo(0, 8);
          ctx.lineTo(-8, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      });
      const dishGrad = ctx.createLinearGradient(px - panWidth * 0.5, py, px + panWidth * 0.5, py);
      dishGrad.addColorStop(0, "#8d6a29");
      dishGrad.addColorStop(0.5, "#f5d78e");
      dishGrad.addColorStop(1, "#8d6a29");
      ctx.fillStyle = dishGrad;
      ctx.beginPath();
      ctx.moveTo(px - panWidth * 0.5, py);
      ctx.lineTo(px + panWidth * 0.5, py);
      ctx.quadraticCurveTo(px, py + 18, px - panWidth * 0.5, py);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px - panWidth * 0.48, py + 1);
      ctx.lineTo(px + panWidth * 0.48, py + 1);
      ctx.stroke();
      if (this.state.mode === "playing") {
        const label = isLeft ? this.state.leftLabel : this.state.rightLabel;
        const sub = isLeft ? this.state.leftSubtext : this.state.rightSubtext;
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = "700 12px VarelaBody, sans-serif";
        ctx.fillStyle = isLeft && !this.state.isBalanced ? "#ffb4b4" : "#9ff7e8";
        ctx.fillText(label, px, py + 26);
        if (sub && this.width >= 520) {
          ctx.font = "400 12px VarelaBody, sans-serif";
          ctx.fillStyle = "rgba(226, 236, 248, 0.85)";
          const clipped = sub.length > 34 ? sub.slice(0, 33) + "\u2026" : sub;
          ctx.fillText(clipped, px, py + 43);
        }
        ctx.restore();
      }
    }
    dispose() {
      window.removeEventListener("resize", this.onResizeBound);
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    completedIds: [],
    unlockedConcepts: []
  };
  var ScoutsFulcrumGame = class {
    scale;
    uiRoot;
    audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.7,
      muteStorageKey: "scouts_fulcrum_muted"
    });
    audioLoaded = false;
    bgmStarted = false;
    screen = "title";
    paused = false;
    rafId = null;
    lastTs = 0;
    // Player & progression state
    saveData = structuredClone(DEFAULT_SAVE);
    scenarioIndex = 0;
    phase = "rationalizations";
    score = 0;
    lives = 3;
    soldierMeter = 75;
    scoutMeter = 15;
    totalRationalizationsCleared = 0;
    totalScoutUpdates = 0;
    scenarioClearedCount = 0;
    scenarioMistakes = 0;
    isBalanced = false;
    // Per-scenario interactive state
    clearedThoughtIds = /* @__PURE__ */ new Set();
    keptFactIds = /* @__PURE__ */ new Set();
    splitterSorted = /* @__PURE__ */ new Map();
    evidenceLogged = /* @__PURE__ */ new Map();
    mirrorFlipped = /* @__PURE__ */ new Set();
    matrixSunkFiltered = false;
    matrixVerifiedRows = /* @__PURE__ */ new Set();
    // Feedback & modals
    feedbackText = "";
    feedbackTone = "info";
    conceptQueue = [];
    activeConcept = null;
    fieldGuideOpen = false;
    seenConceptsThisSession = /* @__PURE__ */ new Set();
    unsubscribeAutoSave = null;
    constructor() {
      const canvas = document.getElementById("fulcrum-canvas");
      const uiRoot = document.getElementById("ui-root");
      if (!canvas || !uiRoot) {
        throw new Error("Missing #fulcrum-canvas or #ui-root");
      }
      this.uiRoot = uiRoot;
      this.scale = new ScaleCanvas(canvas);
      this.initAudio();
      this.initStorage();
      this.bindKeyboard();
      this.registerWindowHandle();
      this.syncScaleVisuals();
      this.renderUI();
      this.startLoop();
    }
    async initAudio() {
      try {
        await this.audio.load({
          bgm: "assets/audio/bgm_scout_mirror.mp3",
          click: "assets/audio/sfx_click.wav",
          clear: "assets/audio/sfx_clear.wav",
          scale: "assets/audio/sfx_scale.wav",
          soldier: "assets/audio/sfx_soldier.wav",
          win: "assets/audio/sfx_scout_win.wav",
          popup: "assets/audio/sfx_popup.wav"
        });
        this.audioLoaded = true;
      } catch {
        this.audioLoaded = false;
      }
    }
    unlockAndPlayBgm() {
      this.audio.unlock();
      if (this.audioLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    playSfx(key) {
      if (!this.audioLoaded) return;
      this.audio.playSfx(key, { volume: 0.72, minGapMs: 45 });
    }
    async initStorage() {
      try {
        const loaded = await loadState("save_slot_1", DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.saveData = {
            schemaVersion: 1,
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            completedIds: Array.isArray(loaded.completedIds) ? [...loaded.completedIds] : [],
            unlockedConcepts: Array.isArray(loaded.unlockedConcepts) ? [...loaded.unlockedConcepts] : []
          };
        }
        this.unsubscribeAutoSave = registerAutoSave(() => ({
          save_slot_1: this.buildSaveSnapshot(),
          high_score: Math.max(this.saveData.bestScore, this.score)
        }), { intervalMs: 12e3 });
        this.renderUI();
      } catch {
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        bestScore: Math.max(this.saveData.bestScore, this.score),
        completedIds: [...this.saveData.completedIds],
        unlockedConcepts: [...this.saveData.unlockedConcepts]
      };
    }
    persistProgress() {
      this.saveData = this.buildSaveSnapshot();
      saveState("save_slot_1", this.saveData).catch(() => {
      });
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.renderUI();
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startNewSession(0);
          return;
        }
        if (this.activeConcept && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          this.dismissActiveConcept();
          return;
        }
        if (this.fieldGuideOpen && e.key === "Escape") {
          this.fieldGuideOpen = false;
          this.renderUI();
        }
      });
    }
    getCurrentScenario() {
      return SCENARIOS[Math.max(0, Math.min(this.scenarioIndex, SCENARIOS.length - 1))];
    }
    queueConcepts(ids) {
      let added = false;
      for (const id of ids) {
        if (!this.saveData.unlockedConcepts.includes(id)) {
          this.saveData.unlockedConcepts.push(id);
        }
        if (!this.seenConceptsThisSession.has(id)) {
          this.seenConceptsThisSession.add(id);
          this.conceptQueue.push(id);
          added = true;
        }
      }
      if (added && !this.activeConcept) {
        this.popNextConcept();
      }
    }
    popNextConcept() {
      const next = this.conceptQueue.shift() ?? null;
      this.activeConcept = next;
      if (next) {
        this.playSfx("popup");
      }
    }
    dismissActiveConcept() {
      this.playSfx("click");
      this.popNextConcept();
      this.renderUI();
    }
    startNewSession(startIndex = 0) {
      this.unlockAndPlayBgm();
      this.playSfx("click");
      this.screen = "playing";
      this.score = 0;
      this.lives = 3;
      this.totalRationalizationsCleared = 0;
      this.totalScoutUpdates = 0;
      this.loadScenario(startIndex);
    }
    loadScenario(index) {
      this.scenarioIndex = Math.max(0, Math.min(index, SCENARIOS.length - 1));
      const sc = this.getCurrentScenario();
      this.phase = "rationalizations";
      this.soldierMeter = sc.isTutorial ? 68 : 78;
      this.scoutMeter = sc.isTutorial ? 22 : 16;
      this.scenarioClearedCount = 0;
      this.scenarioMistakes = 0;
      this.isBalanced = false;
      this.clearedThoughtIds.clear();
      this.keptFactIds.clear();
      this.splitterSorted.clear();
      this.evidenceLogged.clear();
      this.mirrorFlipped.clear();
      this.matrixSunkFiltered = false;
      this.matrixVerifiedRows.clear();
      this.feedbackText = sc.isTutorial ? "Step 1: Look at the scale tilting left! Tap or drag the rationalization excuses below to clear them off the Belief pan." : "Spot the rationalization excuses weighing down the left pan. Tap (or swipe) excuses to clear them\u2014leave real facts alone!";
      this.feedbackTone = "info";
      this.queueConcepts(sc.introConceptIds);
      this.syncScaleVisuals();
      this.renderUI();
    }
    handleThoughtClick(thoughtId) {
      this.unlockAndPlayBgm();
      const sc = this.getCurrentScenario();
      const item = sc.thoughts.find((t) => t.id === thoughtId);
      if (!item || this.clearedThoughtIds.has(thoughtId)) return;
      if (item.isRationalization) {
        this.clearedThoughtIds.add(thoughtId);
        this.scenarioClearedCount++;
        this.totalRationalizationsCleared++;
        this.score += 100;
        this.soldierMeter = Math.max(12, this.soldierMeter - 20);
        this.scoutMeter = Math.min(92, this.scoutMeter + 18);
        this.feedbackText = item.feedback;
        this.feedbackTone = "scout";
        this.playSfx("clear");
        this.playSfx("scale");
        this.scale.triggerClearBurst("left", "#38d9c0");
        navigator.vibrate?.(12);
        const remaining = sc.thoughts.filter(
          (t) => t.isRationalization && !this.clearedThoughtIds.has(t.id)
        );
        if (remaining.length === 0) {
          if (sc.tool.type !== "none") {
            this.phase = "tool";
            this.queueConcepts([sc.tool.conceptId]);
            this.feedbackText = `All excuses cleared! Now use the ${sc.tool.title.replace("Tool: ", "")} to examine the facts clearly.`;
            this.feedbackTone = "scout";
          } else {
            this.phase = "conclusion";
            this.feedbackText = "All excuses cleared! Now choose the honest Scout conclusion to balance the Fulcrum.";
            this.feedbackTone = "scout";
          }
        }
      } else {
        this.keptFactIds.add(thoughtId);
        this.scenarioMistakes++;
        this.soldierMeter = Math.min(95, this.soldierMeter + 6);
        this.feedbackText = item.feedback;
        this.feedbackTone = "soldier";
        this.playSfx("soldier");
        this.scale.triggerSoldierShake();
      }
      this.syncScaleVisuals();
      this.renderUI();
    }
    handleSplitterChoice(cardId, bucket) {
      this.unlockAndPlayBgm();
      const sc = this.getCurrentScenario();
      if (sc.tool.type !== "identity_splitter") return;
      const card = sc.tool.cards.find((c) => c.id === cardId);
      if (!card || this.splitterSorted.has(cardId)) return;
      if (card.correctBucket === bucket) {
        this.splitterSorted.set(cardId, bucket);
        this.score += 80;
        this.soldierMeter = Math.max(8, this.soldierMeter - 10);
        this.scoutMeter = Math.min(94, this.scoutMeter + 10);
        this.feedbackText = card.feedback;
        this.feedbackTone = "scout";
        this.playSfx("clear");
        this.scale.triggerClearBurst("right", "#38d9c0");
        if (this.splitterSorted.size === sc.tool.cards.length) {
          this.phase = "conclusion";
          this.feedbackText = "Identity separated from Hypothesis! Now pick the future-focused Scout conclusion.";
        }
      } else {
        this.scenarioMistakes++;
        this.soldierMeter = Math.min(95, this.soldierMeter + 5);
        this.feedbackText = bucket === "identity" ? "Look closely: can we test and change that specific plan? That makes it a Hypothesis!" : "Wait\u2014that statement is about your core character as a person, which is your Identity!";
        this.feedbackTone = "soldier";
        this.playSfx("soldier");
        this.scale.triggerSoldierShake();
      }
      this.syncScaleVisuals();
      this.renderUI();
    }
    handleEvidenceVerdict(trialId, verdict) {
      this.unlockAndPlayBgm();
      const sc = this.getCurrentScenario();
      if (sc.tool.type !== "evidence_log") return;
      const trial = sc.tool.trials.find((t) => t.id === trialId);
      if (!trial || this.evidenceLogged.has(trialId)) return;
      if (trial.correctVerdict === verdict) {
        this.evidenceLogged.set(trialId, verdict);
        this.score += 75;
        this.soldierMeter = Math.max(8, this.soldierMeter - 8);
        this.scoutMeter = Math.min(94, this.scoutMeter + 9);
        this.feedbackText = trial.feedback;
        this.feedbackTone = "scout";
        this.playSfx("clear");
        this.scale.triggerClearBurst("right", "#38d9c0");
        if (this.evidenceLogged.size === sc.tool.trials.length) {
          this.phase = "conclusion";
        }
      } else {
        this.scenarioMistakes++;
        this.feedbackText = "Check the cm numbers again! Compare Music height vs. Silent height objectively.";
        this.feedbackTone = "soldier";
        this.playSfx("soldier");
        this.scale.triggerSoldierShake();
      }
      this.syncScaleVisuals();
      this.renderUI();
    }
    handleMirrorFlip(pairId) {
      this.unlockAndPlayBgm();
      const sc = this.getCurrentScenario();
      if (sc.tool.type !== "perspective_mirror") return;
      if (this.mirrorFlipped.has(pairId)) return;
      this.mirrorFlipped.add(pairId);
      this.score += 80;
      this.soldierMeter = Math.max(8, this.soldierMeter - 10);
      this.scoutMeter = Math.min(94, this.scoutMeter + 10);
      this.feedbackText = "Perspective shifted! Seeing feedback as teamwork lowers ego defense.";
      this.feedbackTone = "scout";
      this.playSfx("clear");
      this.scale.triggerClearBurst("right", "#38d9c0");
      if (this.mirrorFlipped.size === sc.tool.pairs.length) {
        this.phase = "conclusion";
        this.feedbackText = "Your Perspective Mirror is crystal clear! Now choose how to respond to Maya.";
      }
      this.syncScaleVisuals();
      this.renderUI();
    }
    handleMatrixFilterSunk() {
      this.unlockAndPlayBgm();
      if (this.matrixSunkFiltered) return;
      this.matrixSunkFiltered = true;
      this.score += 100;
      this.soldierMeter = Math.max(10, this.soldierMeter - 12);
      this.scoutMeter = Math.min(90, this.scoutMeter + 10);
      this.feedbackText = "Sunk Costs filtered out! Now verify each forward-looking row below to calculate true Future Value.";
      this.feedbackTone = "scout";
      this.playSfx("clear");
      this.scale.triggerClearBurst("left", "#f5d78e");
      this.syncScaleVisuals();
      this.renderUI();
    }
    handleMatrixVerifyRow(rowId) {
      this.unlockAndPlayBgm();
      const sc = this.getCurrentScenario();
      if (sc.tool.type !== "future_matrix") return;
      if (!this.matrixSunkFiltered) {
        this.feedbackText = "First click the Sunk Cost banner above to filter out past spending!";
        this.feedbackTone = "info";
        this.playSfx("click");
        this.renderUI();
        return;
      }
      if (this.matrixVerifiedRows.has(rowId)) return;
      this.matrixVerifiedRows.add(rowId);
      this.score += 65;
      this.scoutMeter = Math.min(95, this.scoutMeter + 8);
      this.soldierMeter = Math.max(6, this.soldierMeter - 6);
      this.feedbackText = "Future-value row verified and added to the right pan!";
      this.feedbackTone = "scout";
      this.playSfx("clear");
      this.scale.triggerClearBurst("right", "#38d9c0");
      if (this.matrixVerifiedRows.size === sc.tool.rows.length) {
        this.phase = "conclusion";
        this.feedbackText = "Future-Value Matrix complete (Track + Art: 19 vs. Year 4 Soccer: 7). Make your honest Scout choice!";
      }
      this.syncScaleVisuals();
      this.renderUI();
    }
    handleConclusionChoice(choiceId) {
      this.unlockAndPlayBgm();
      const sc = this.getCurrentScenario();
      const opt = sc.conclusions.find((c) => c.id === choiceId);
      if (!opt) return;
      if (opt.isScoutChoice) {
        this.isBalanced = true;
        this.totalScoutUpdates++;
        const cleanBonus = this.scenarioMistakes === 0 ? 150 : 75;
        this.score += 200 + cleanBonus;
        this.soldierMeter = 4;
        this.scoutMeter = 100;
        this.feedbackText = opt.feedback;
        this.feedbackTone = "scout";
        if (!this.saveData.completedIds.includes(sc.id)) {
          this.saveData.completedIds.push(sc.id);
        }
        this.persistProgress();
        this.playSfx("win");
        this.scale.triggerBalanceCelebration();
        navigator.vibrate?.([15, 40, 20]);
        this.phase = "summary";
      } else {
        this.scenarioMistakes++;
        this.soldierMeter = Math.min(95, this.soldierMeter + 12);
        this.feedbackText = opt.feedback;
        this.feedbackTone = "soldier";
        this.playSfx("soldier");
        this.scale.triggerSoldierShake();
      }
      this.syncScaleVisuals();
      this.renderUI();
    }
    advanceToNextScenario() {
      this.playSfx("click");
      if (this.scenarioIndex + 1 < SCENARIOS.length) {
        this.loadScenario(this.scenarioIndex + 1);
      } else {
        this.screen = "gameover";
        this.persistProgress();
        this.syncScaleVisuals();
        this.renderUI();
      }
    }
    syncScaleVisuals() {
      const sc = this.getCurrentScenario();
      const tokens = [];
      if (this.screen === "title") {
        tokens.push(
          { id: "t1", side: "left", kind: "rationalization", weight: 1.5, label: "Excuse" },
          { id: "t2", side: "left", kind: "sunk", weight: 1.4, label: "Sunk" },
          { id: "t3", side: "right", kind: "evidence", weight: 1.5, label: "Data" },
          { id: "t4", side: "right", kind: "scout", weight: 1.4, label: "Clarity" }
        );
      } else {
        for (const th of sc.thoughts) {
          if (th.isRationalization && !this.clearedThoughtIds.has(th.id)) {
            tokens.push({
              id: th.id,
              side: "left",
              kind: th.label.toLowerCase().includes("sunk") ? "sunk" : "rationalization",
              weight: th.weight,
              label: th.label
            });
          } else if (!th.isRationalization) {
            tokens.push({
              id: th.id,
              side: "left",
              kind: "fact",
              weight: th.weight,
              label: th.label
            });
          }
        }
        tokens.push({
          id: "base_ev",
          side: "right",
          kind: "evidence",
          weight: 1.6,
          label: "Evidence"
        });
        const toolCount = this.splitterSorted.size + this.evidenceLogged.size + this.mirrorFlipped.size + (this.matrixSunkFiltered ? 1 : 0) + this.matrixVerifiedRows.size;
        for (let i = 0; i < Math.min(toolCount, 4); i++) {
          tokens.push({
            id: `tool_${i}`,
            side: "right",
            kind: "scout",
            weight: 0.75,
            label: "Clarity"
          });
        }
        if (this.isBalanced) {
          tokens.push({
            id: "scout_balance",
            side: "right",
            kind: "scout",
            weight: 1.2,
            label: "Honest Update"
          });
        }
      }
      this.scale.setState({
        mode: this.screen,
        leftLabel: sc.leftPanLabel,
        rightLabel: sc.rightPanLabel,
        leftSubtext: sc.beliefSummary,
        rightSubtext: sc.evidenceSummary,
        tokens,
        soldierMeter: this.soldierMeter,
        scoutMeter: this.scoutMeter,
        isBalanced: this.isBalanced
      });
    }
    getRankName() {
      if (this.score >= 1800) return "Master Scout";
      if (this.score >= 1100) return "Compass Navigator";
      if (this.score >= 500) return "Truth Seeker";
      return "Fulcrum Apprentice";
    }
    getStateSnapshot() {
      const sc = this.getCurrentScenario();
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        soldierMeter: Math.round(this.soldierMeter),
        scoutMeter: Math.round(this.scoutMeter),
        scenarioIndex: this.scenarioIndex,
        scenarioId: sc.id,
        phase: this.phase,
        completedCount: this.saveData.completedIds.length,
        totalScenarios: SCENARIOS.length,
        scaleAngle: Number(this.scale.getAngle().toFixed(3)),
        isBalanced: this.isBalanced,
        modalOpen: Boolean(this.activeConcept || this.fieldGuideOpen || this.phase === "summary"),
        player: {
          rank: this.getRankName(),
          scoutUpdates: this.totalScoutUpdates,
          rationalizationsCleared: this.totalRationalizationsCleared
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.016));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.scale.step(dt);
          }
          self.scale.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        selectScenario(idx) {
          self.screen = "playing";
          self.activeConcept = null;
          self.conceptQueue = [];
          self.loadScenario(idx);
        },
        dismissModal() {
          self.activeConcept = null;
          self.conceptQueue = [];
          self.fieldGuideOpen = false;
          self.renderUI();
        }
      };
    }
    startLoop() {
      this.lastTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTs) / 1e3));
        this.lastTs = now;
        if (!this.paused) {
          this.scale.step(dt);
        }
        this.scale.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    // ==================== UI RENDERING ====================
    renderUI() {
      this.uiRoot.innerHTML = "";
      if (this.screen === "title") {
        if (this.fieldGuideOpen) {
          this.renderFieldGuideModal();
        } else {
          this.renderTitleScreen();
        }
        return;
      }
      if (this.screen === "gameover") {
        this.renderFinaleScreen();
        return;
      }
      if (this.phase === "summary") {
        this.renderSummaryModal();
        return;
      }
      if (this.activeConcept) {
        this.renderConceptModal(this.activeConcept);
        return;
      }
      if (this.fieldGuideOpen) {
        this.renderFieldGuideModal();
        return;
      }
      const topStack = document.createElement("div");
      topStack.className = "top-stack";
      this.uiRoot.appendChild(topStack);
      this.renderTopHud(topStack);
      this.renderScenarioStrip(topStack);
      this.renderWorkDeck();
    }
    renderTitleScreen() {
      const overlay = document.createElement("div");
      overlay.className = "title-screen";
      const hasCompleted = this.saveData.completedIds.length > 0;
      overlay.innerHTML = `
      <div class="title-emblem">
        <div class="title-kicker">Mirror &amp; Compass Logic Lab</div>
        <h1 class="title-heading">The Scout's Fulcrum</h1>
        <p class="title-subtitle">
          Untangle <strong>Cognitive Dissonance</strong>, clear sneaky excuses from the scale,
          and reward <strong>intellectual honesty</strong> over stubborn defense.
        </p>
        <div class="title-badges">
          <span class="badge-pill soldier">Soldier Mindset: Defends old beliefs</span>
          <span class="badge-pill scout">Scout Mindset: Updates with evidence</span>
        </div>
        <div class="title-actions">
          <button class="btn btn-primary" id="btn-start-game">
            ${hasCompleted ? "Play Tutorial & Cases" : "Start Interactive Tutorial"}
          </button>
          <button class="btn btn-ghost" id="btn-skip-case1">
            Jump to Case 1: Sunk Cost
          </button>
          <button class="btn btn-ghost" id="btn-title-guide">
            Scout Field Guide
          </button>
        </div>
      </div>
    `;
      this.uiRoot.appendChild(overlay);
      overlay.querySelector("#btn-start-game")?.addEventListener("click", () => {
        this.startNewSession(0);
      });
      overlay.querySelector("#btn-skip-case1")?.addEventListener("click", () => {
        this.startNewSession(1);
      });
      overlay.querySelector("#btn-title-guide")?.addEventListener("click", () => {
        this.unlockAndPlayBgm();
        this.playSfx("click");
        this.fieldGuideOpen = true;
        this.renderUI();
      });
    }
    renderTopHud(parent) {
      const sc = this.getCurrentScenario();
      const phaseLabel = this.phase === "rationalizations" ? "1. Clear Excuses" : this.phase === "tool" ? "2. Scout Tool" : this.phase === "conclusion" ? "3. Update Mind" : "Balanced!";
      const hud = document.createElement("header");
      hud.className = "hud-bar interactive";
      hud.innerHTML = `
      <div class="hud-left">
        <span class="case-tag">${sc.shortTitle}</span>
        <span class="phase-pill">${phaseLabel}</span>
      </div>
      <div class="gauges-wrap" aria-label="Soldier versus Scout Mindset gauges">
        <div class="gauge-box">
          <div class="gauge-header soldier">
            <span>SOLDIER</span>
            <span>${Math.round(this.soldierMeter)}%</span>
          </div>
          <div class="gauge-track">
            <div class="gauge-fill soldier" style="width:${Math.round(this.soldierMeter)}%"></div>
          </div>
        </div>
        <div class="gauge-box">
          <div class="gauge-header scout">
            <span>SCOUT</span>
            <span>${Math.round(this.scoutMeter)}%</span>
          </div>
          <div class="gauge-track">
            <div class="gauge-fill scout" style="width:${Math.round(this.scoutMeter)}%"></div>
          </div>
        </div>
      </div>
      <div class="hud-right">
        <span class="score-pill">Score: <strong>${this.score}</strong></span>
        <button class="icon-btn" id="btn-hud-guide" title="Open Scout Field Guide">Guide</button>
        <button class="icon-btn" id="btn-hud-mute" title="Toggle Audio">
          ${this.audio.isMuted() ? "Muted" : "Sound"}
        </button>
      </div>
    `;
      parent.appendChild(hud);
      hud.querySelector("#btn-hud-guide")?.addEventListener("click", () => {
        this.playSfx("click");
        this.fieldGuideOpen = true;
        this.renderUI();
      });
      hud.querySelector("#btn-hud-mute")?.addEventListener("click", () => {
        this.unlockAndPlayBgm();
        this.audio.toggleMute();
        this.renderUI();
      });
    }
    renderScenarioStrip(parent) {
      const sc = this.getCurrentScenario();
      const strip = document.createElement("div");
      strip.className = "scenario-strip interactive";
      strip.innerHTML = `
      <div class="scenario-strip-text">
        <strong>${sc.title}:</strong> ${sc.dilemma}
      </div>
      <span class="step-badge">${sc.isTutorial ? "Guided Tutorial" : `Case ${this.scenarioIndex} of ${SCENARIOS.length - 1}`}</span>
    `;
      parent.appendChild(strip);
    }
    renderWorkDeck() {
      const sc = this.getCurrentScenario();
      const deck = document.createElement("section");
      deck.className = "work-deck interactive";
      const fbHtml = this.feedbackText ? `<div class="feedback-banner ${this.feedbackTone}">${this.feedbackText}</div>` : "";
      if (this.phase === "rationalizations") {
        const remainingCount = sc.thoughts.filter(
          (t) => t.isRationalization && !this.clearedThoughtIds.has(t.id)
        ).length;
        deck.innerHTML = `
        <div class="deck-header">
          <h2 class="deck-title">Spot the Rationalizations (${remainingCount} left)</h2>
          <p class="deck-instruction">Tap or swipe excuses off the Belief pan. Keep real facts!</p>
        </div>
        ${fbHtml}
        <div class="card-grid" id="thought-grid"></div>
      `;
        const grid = deck.querySelector("#thought-grid");
        for (const th of sc.thoughts) {
          const cleared = this.clearedThoughtIds.has(th.id);
          const kept = this.keptFactIds.has(th.id);
          const btn = document.createElement("button");
          btn.className = `thought-card${cleared ? " cleared" : ""}${kept ? " kept-fact" : ""}`;
          btn.disabled = cleared;
          btn.innerHTML = `
          <div>${th.text}</div>
          <span class="card-tag${cleared ? " cleared-tag" : kept ? " fact-tag" : ""}">
            ${cleared ? `Cleared: ${th.label}` : kept ? `Real Fact \u2014 Keep on Scale` : "Tap or Swipe to Clear Excuse"}
          </span>
        `;
          btn.addEventListener("click", () => this.handleThoughtClick(th.id));
          let startX = 0;
          let startY = 0;
          let dragging = false;
          btn.addEventListener("pointerdown", (ev) => {
            if (cleared) return;
            startX = ev.clientX;
            startY = ev.clientY;
            dragging = true;
          });
          btn.addEventListener("pointerup", (ev) => {
            if (!dragging || cleared) return;
            dragging = false;
            const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
            if (dist > 45) {
              this.handleThoughtClick(th.id);
            }
          });
          grid.appendChild(btn);
        }
      } else if (this.phase === "tool") {
        this.renderToolPhase(deck, sc, fbHtml);
      } else if (this.phase === "conclusion" || this.phase === "summary") {
        deck.innerHTML = `
        <div class="deck-header">
          <h2 class="deck-title">Update Your Mind with Evidence</h2>
          <p class="deck-instruction">${sc.conclusionPrompt}</p>
        </div>
        ${fbHtml}
        <div class="choice-list" id="choice-list"></div>
      `;
        const list = deck.querySelector("#choice-list");
        for (const opt of sc.conclusions) {
          const btn = document.createElement("button");
          btn.className = "choice-card";
          btn.textContent = opt.text;
          btn.addEventListener("click", () => this.handleConclusionChoice(opt.id));
          list.appendChild(btn);
        }
      }
      this.uiRoot.appendChild(deck);
    }
    renderToolPhase(deck, sc, fbHtml) {
      const tool = sc.tool;
      if (tool.type === "none") return;
      deck.innerHTML = `
      <div class="deck-header">
        <h2 class="deck-title">${tool.title}</h2>
        <p class="deck-instruction">${tool.instruction}</p>
      </div>
      ${fbHtml}
      <div class="tool-panel" id="tool-mount"></div>
    `;
      const mount = deck.querySelector("#tool-mount");
      if (tool.type === "identity_splitter") {
        const grid = document.createElement("div");
        grid.className = "splitter-grid";
        for (const card of tool.cards) {
          const sorted = this.splitterSorted.get(card.id);
          const item = document.createElement("div");
          item.className = `splitter-item${sorted ? " sorted" : ""}`;
          item.innerHTML = `
          <div class="splitter-quote">${card.statement}</div>
          <div class="splitter-btns">
            ${sorted ? `<span class="card-tag cleared-tag">Sorted: ${sorted === "identity" ? "Personal Identity" : "Testable Hypothesis"}</span>` : `
                  <button class="btn btn-sm btn-ghost" data-bucket="identity">Personal Identity</button>
                  <button class="btn btn-sm btn-primary" data-bucket="hypothesis">Testable Hypothesis</button>
                `}
          </div>
        `;
          item.querySelector('[data-bucket="identity"]')?.addEventListener("click", () => {
            this.handleSplitterChoice(card.id, "identity");
          });
          item.querySelector('[data-bucket="hypothesis"]')?.addEventListener("click", () => {
            this.handleSplitterChoice(card.id, "hypothesis");
          });
          grid.appendChild(item);
        }
        mount.appendChild(grid);
      } else if (tool.type === "evidence_log") {
        const grid = document.createElement("div");
        grid.className = "evidence-table";
        for (const trial of tool.trials) {
          const logged = this.evidenceLogged.get(trial.id);
          const card = document.createElement("div");
          card.className = `trial-card${logged ? " logged" : ""}`;
          card.innerHTML = `
          <div class="trial-meta">${trial.trialName}</div>
          <div class="trial-data">${trial.result}</div>
          <div class="splitter-btns">
            ${logged ? `<span class="card-tag cleared-tag">Logged: ${logged === "supports" ? "Supports Guess" : "Challenges Guess"}</span>` : `
                  <button class="btn btn-sm btn-ghost" data-v="supports">Supports</button>
                  <button class="btn btn-sm btn-primary" data-v="challenges">Challenges</button>
                `}
          </div>
        `;
          card.querySelector('[data-v="supports"]')?.addEventListener("click", () => {
            this.handleEvidenceVerdict(trial.id, "supports");
          });
          card.querySelector('[data-v="challenges"]')?.addEventListener("click", () => {
            this.handleEvidenceVerdict(trial.id, "challenges");
          });
          grid.appendChild(card);
        }
        mount.appendChild(grid);
      } else if (tool.type === "perspective_mirror") {
        for (const pair of tool.pairs) {
          const flipped = this.mirrorFlipped.has(pair.id);
          const row = document.createElement("div");
          row.className = `mirror-row${flipped ? " flipped" : ""}`;
          row.innerHTML = `
          <div class="mirror-soldier">Soldier: ${pair.soldierThought}</div>
          <div>
            ${flipped ? `<span class="card-tag cleared-tag">Reframed</span>` : `<button class="btn btn-sm btn-primary">Flip in Mirror</button>`}
          </div>
          <div class="mirror-scout">${flipped ? `Scout: ${pair.scoutReframe}` : 'Tap "Flip in Mirror" to separate ego from the idea'}</div>
        `;
          row.querySelector("button")?.addEventListener("click", () => {
            this.handleMirrorFlip(pair.id);
          });
          mount.appendChild(row);
        }
      } else if (tool.type === "future_matrix") {
        const sunkBanner = document.createElement("div");
        sunkBanner.className = `matrix-sunk-banner${this.matrixSunkFiltered ? " filtered" : ""}`;
        sunkBanner.innerHTML = `
        <span>${tool.sunkCostNote}</span>
        ${this.matrixSunkFiltered ? `<span>Excluded from Future Math</span>` : `<button class="btn btn-sm btn-primary" id="btn-filter-sunk">Filter Out Sunk Cost</button>`}
      `;
        sunkBanner.querySelector("#btn-filter-sunk")?.addEventListener("click", () => {
          this.handleMatrixFilterSunk();
        });
        mount.appendChild(sunkBanner);
        const grid = document.createElement("div");
        grid.className = "matrix-grid";
        grid.innerHTML = `
        <div class="matrix-header">Forward-Looking Criterion</div>
        <div class="matrix-header">${tool.optionAName}</div>
        <div class="matrix-header">${tool.optionBName}</div>
        <div class="matrix-header">Verify</div>
      `;
        for (const row of tool.rows) {
          const verified = this.matrixVerifiedRows.has(row.id);
          const c1 = document.createElement("div");
          c1.className = "matrix-row-item";
          c1.textContent = row.criterion;
          const c2 = document.createElement("div");
          c2.className = "matrix-row-item";
          c2.textContent = `${row.optionAScore} / 5`;
          const c3 = document.createElement("div");
          c3.className = "matrix-row-item";
          c3.style.color = "#8fffe9";
          c3.textContent = `${row.optionBScore} / 5`;
          const c4 = document.createElement("div");
          c4.className = "matrix-row-item";
          if (verified) {
            c4.innerHTML = `<span class="card-tag cleared-tag">Counted</span>`;
          } else {
            const b = document.createElement("button");
            b.className = "btn btn-sm btn-primary";
            b.textContent = "Count";
            b.addEventListener("click", () => this.handleMatrixVerifyRow(row.id));
            c4.appendChild(b);
          }
          grid.append(c1, c2, c3, c4);
        }
        mount.appendChild(grid);
      }
    }
    renderConceptModal(id) {
      const c = GLOSSARY[id];
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="concept-title">
        <div class="modal-kicker">New Scout Concept Unlocked</div>
        <h2 class="modal-title" id="concept-title">${c.term}</h2>
        <p class="modal-body">${c.plainDefinition}</p>
        <div class="modal-example">${c.realLifeExample}</div>
        <div class="modal-actions">
          <button class="btn btn-primary" id="btn-concept-ok">Got It!</button>
        </div>
      </div>
    `;
      this.uiRoot.appendChild(backdrop);
      backdrop.querySelector("#btn-concept-ok")?.addEventListener("click", () => {
        this.dismissActiveConcept();
      });
    }
    renderSummaryModal() {
      const sc = this.getCurrentScenario();
      const isLast = this.scenarioIndex + 1 >= SCENARIOS.length;
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-kicker">Fulcrum Balanced \u2014 Scout Bonus Earned!</div>
        <h2 class="modal-title">${sc.badgeName}</h2>
        <p class="modal-body">${sc.scoutTakeaway}</p>
        <div class="summary-stats">
          <div class="stat-tile">
            <div class="stat-val">${this.scenarioClearedCount}</div>
            <div class="stat-lbl">Excuses Cleared</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">100%</div>
            <div class="stat-lbl">Scout Clarity</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${this.score}</div>
            <div class="stat-lbl">Total Score</div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="btn-replay-case">Replay Case</button>
          <button class="btn btn-primary" id="btn-next-case">
            ${isLast ? "View Scout Certificate" : "Next Scenario"}
          </button>
        </div>
      </div>
    `;
      this.uiRoot.appendChild(backdrop);
      backdrop.querySelector("#btn-replay-case")?.addEventListener("click", () => {
        this.playSfx("click");
        this.loadScenario(this.scenarioIndex);
      });
      backdrop.querySelector("#btn-next-case")?.addEventListener("click", () => {
        this.advanceToNextScenario();
      });
    }
    renderFieldGuideModal() {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      const itemsHtml = Object.values(GLOSSARY).map(
        (g) => `
        <div class="glossary-item">
          <div class="glossary-term">${g.term}</div>
          <div class="glossary-def">${g.plainDefinition}</div>
        </div>
      `
      ).join("");
      backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-kicker">Plain-Language Reference</div>
        <h2 class="modal-title">Scout Mindset Field Guide</h2>
        <div class="glossary-list">${itemsHtml}</div>
        <div class="modal-actions">
          <button class="btn btn-primary" id="btn-close-guide">Close Guide</button>
        </div>
      </div>
    `;
      this.uiRoot.appendChild(backdrop);
      backdrop.querySelector("#btn-close-guide")?.addEventListener("click", () => {
        this.playSfx("click");
        this.fieldGuideOpen = false;
        this.renderUI();
      });
    }
    renderFinaleScreen() {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-kicker">All Cases Complete</div>
        <h2 class="modal-title">Master Scout Mindset Achieved!</h2>
        <p class="modal-body">
          You resolved every cognitive dissonance dilemma\u2014spotting rationalizations,
          filtering out sunk costs, separating your identity from testable hypotheses,
          and updating your mind cleanly with evidence.
        </p>
        <div class="summary-stats">
          <div class="stat-tile">
            <div class="stat-val">${this.score}</div>
            <div class="stat-lbl">Scout Score</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${this.totalRationalizationsCleared}</div>
            <div class="stat-lbl">Excuses Cleared</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${this.getRankName()}</div>
            <div class="stat-lbl">Final Rank</div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="btn-finale-guide">Review Field Guide</button>
          <button class="btn btn-primary" id="btn-finale-replay">Play Again</button>
        </div>
      </div>
    `;
      this.uiRoot.appendChild(backdrop);
      backdrop.querySelector("#btn-finale-guide")?.addEventListener("click", () => {
        this.playSfx("click");
        this.screen = "title";
        this.fieldGuideOpen = true;
        this.renderUI();
      });
      backdrop.querySelector("#btn-finale-replay")?.addEventListener("click", () => {
        this.startNewSession(0);
      });
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new ScoutsFulcrumGame();
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuYXJpb3MudHMiLCAiLi4vc3JjL3NjYWxlQ2FudmFzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdElkLCBHbG9zc2FyeUNvbmNlcHQsIFNjZW5hcmlvRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUlk6IFJlY29yZDxDb25jZXB0SWQsIEdsb3NzYXJ5Q29uY2VwdD4gPSB7XG4gIGNvZ25pdGl2ZV9kaXNzb25hbmNlOiB7XG4gICAgaWQ6ICdjb2duaXRpdmVfZGlzc29uYW5jZScsXG4gICAgdGVybTogJ0NvZ25pdGl2ZSBEaXNzb25hbmNlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhhdCB1bmNvbWZvcnRhYmxlIG1lbnRhbCB0dWctb2Ytd2FyIHlvdSBmZWVsIHdoZW4gbmV3IGZhY3RzIGNsYXNoIHdpdGggc29tZXRoaW5nIHlvdSBhbHJlYWR5IGJlbGlldmVkIG9yIGNob3NlLicsXG4gICAgcmVhbExpZmVFeGFtcGxlOlxuICAgICAgJ0V4YW1wbGU6IFlvdSBiZWxpZXZlIHlvdSBhcmUgYWx3YXlzIHJpZ2h0IGFib3V0IG1vdmllcywgdGhlbiB5b3VyIGZhdm9yaXRlIGRpcmVjdG9yIG1ha2VzIGEgYm9yaW5nIGZpbG1cdTIwMTRzbyB5b3UgZmVlbCB0ZW1wdGVkIHRvIHByZXRlbmQgeW91IGxpa2VkIGl0LidcbiAgfSxcbiAgc29sZGllcl92c19zY291dDoge1xuICAgIGlkOiAnc29sZGllcl92c19zY291dCcsXG4gICAgdGVybTogJ1NvbGRpZXIgdnMuIFNjb3V0IE1pbmRzZXQnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIFNvbGRpZXIgdHJpZXMgdG8gZGVmZW5kIHRoZWlyIG9sZCBiZWxpZWYgbm8gbWF0dGVyIHdoYXQuIEEgU2NvdXQgdHJpZXMgdG8gc2VlIHRoZSBtYXAgY2xlYXJseVx1MjAxNGV2ZW4gd2hlbiBuZXcgZmFjdHMgbWVhbiBjaGFuZ2luZyB0aGVpciBtaW5kIScsXG4gICAgcmVhbExpZmVFeGFtcGxlOlxuICAgICAgJ0V4YW1wbGU6IENoYW5naW5nIHlvdXIgbWluZCB3aGVuIG5ldyBldmlkZW5jZSBhcnJpdmVzIGlzIG5vdCB3ZWFrbmVzc1x1MjAxNGl0IGlzIGEgU2NvdXQgc3VwZXJwb3dlci4nXG4gIH0sXG4gIHJhdGlvbmFsaXphdGlvbjoge1xuICAgIGlkOiAncmF0aW9uYWxpemF0aW9uJyxcbiAgICB0ZXJtOiAnUmF0aW9uYWxpemF0aW9uJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnTWFraW5nIHVwIGEgc21vb3RoLXNvdW5kaW5nIGV4Y3VzZSB0byBwcm90ZWN0IGFuIG9sZCBjaG9pY2UgaW5zdGVhZCBvZiBsb29raW5nIGhvbmVzdGx5IGF0IHRoZSByZWFsIGV2aWRlbmNlLicsXG4gICAgcmVhbExpZmVFeGFtcGxlOlxuICAgICAgJ0V4YW1wbGU6IFNheWluZyBcIlRoZSB0ZWFjaGVyIGp1c3QgZ3JhZGVkIHVuZmFpcmx5XCIgaW5zdGVhZCBvZiBub3RpY2luZyB5b3Ugc2tpcHBlZCBzdHVkeWluZyBDaGFwdGVyIDQuJ1xuICB9LFxuICBzdW5rX2Nvc3Q6IHtcbiAgICBpZDogJ3N1bmtfY29zdCcsXG4gICAgdGVybTogJ1N1bmsgQ29zdCBGYWxsYWN5JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnU3RpY2tpbmcgd2l0aCBhIGJhZCBjaG9pY2UganVzdCBiZWNhdXNlIHlvdSBhbHJlYWR5IHNwZW50IG1vbmV5LCB0aW1lLCBvciBlZmZvcnQgb24gaXRcdTIwMTRldmVuIHRob3VnaCBwYXN0IHNwZW5kaW5nIGlzIGFscmVhZHkgZ29uZSBhbmQgY2Fubm90IGNvbWUgYmFjay4nLFxuICAgIHJlYWxMaWZlRXhhbXBsZTpcbiAgICAgICdFeGFtcGxlOiBTaXR0aW5nIHRocm91Z2ggYSBtaXNlcmFibGUgbW92aWUgeW91IGhhdGUganVzdCBiZWNhdXNlIHlvdSBwYWlkICQxMiBmb3IgdGhlIHRpY2tldC4gT25seSB5b3VyIGZ1dHVyZSB0aW1lIG1hdHRlcnMgbm93ISdcbiAgfSxcbiAgaWRlbnRpdHlfdnNfaHlwb3RoZXNpczoge1xuICAgIGlkOiAnaWRlbnRpdHlfdnNfaHlwb3RoZXNpcycsXG4gICAgdGVybTogJ0lkZW50aXR5IHZzLiBIeXBvdGhlc2lzJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnWW91ciBJZGVudGl0eSBpcyB3aG8geW91IGFyZSBhcyBhIHBlcnNvbiAoc21hcnQsIGtpbmQsIGNhcGFibGUpLiBBIEh5cG90aGVzaXMgaXMganVzdCBhIHRlc3RhYmxlIGd1ZXNzIG9yIHBsYW4uIFdoZW4gYSBwbGFuIGZhaWxzLCB5b3VyIGd1ZXNzIHdhcyB3cm9uZ1x1MjAxNG5vdCBZT1UuJyxcbiAgICByZWFsTGlmZUV4YW1wbGU6XG4gICAgICAnRXhhbXBsZTogXCJJIGFtIGEgY3VyaW91cyBidWlsZGVyXCIgKElkZW50aXR5KSBzdGF5cyB0cnVlIGV2ZW4gaWYgXCJUaGlzIHNwZWNpZmljIGtpdCBpcyBmdW5cIiAoSHlwb3RoZXNpcykgdHVybnMgb3V0IGZhbHNlLidcbiAgfSxcbiAgY2hlcnJ5X3BpY2tpbmc6IHtcbiAgICBpZDogJ2NoZXJyeV9waWNraW5nJyxcbiAgICB0ZXJtOiAnQ2hlcnJ5LVBpY2tpbmcgRGF0YScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ09ubHkgY291bnRpbmcgdGhlIHJlc3VsdHMgdGhhdCBzdXBwb3J0IHlvdXIgZmF2b3JpdGUgZ3Vlc3Mgd2hpbGUgaGlkaW5nIG9yIGlnbm9yaW5nIHRoZSByZXN1bHRzIHRoYXQgZGlzYWdyZWUuJyxcbiAgICByZWFsTGlmZUV4YW1wbGU6XG4gICAgICAnRXhhbXBsZTogUmVjb3JkaW5nIG9ubHkgdGhlIG9uZSBkYXkgeW91ciBwbGFudCBncmV3IGZhc3QgYW5kIGVyYXNpbmcgdGhlIHRlbiBkYXlzIGl0IGJhcmVseSBncmV3LidcbiAgfSxcbiAgcGVyc3BlY3RpdmVfbWlycm9yOiB7XG4gICAgaWQ6ICdwZXJzcGVjdGl2ZV9taXJyb3InLFxuICAgIHRlcm06ICdQZXJzcGVjdGl2ZSBNaXJyb3InLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIG1lbnRhbCB0b29sIHdoZXJlIHlvdSBzdGVwIGJhY2sgYW5kIGxvb2sgYXQgZmVlZGJhY2sgbGlrZSBhbiBvdXRzaWRlIGNvYWNoOiBcIklzIHRoaXMgcGVyc29uIGF0dGFja2luZyBNRSwgb3IgaGVscGluZyBpbXByb3ZlIG91ciBzaGFyZWQgSURFQT9cIicsXG4gICAgcmVhbExpZmVFeGFtcGxlOlxuICAgICAgJ0V4YW1wbGU6IFR1cm5pbmcgXCJTaGUgaGF0ZXMgbXkgc2xpZGVzXCIgaW50byBcIlNoZSBzcG90dGVkIGEgZGF0ZSBlcnJvciB0aGF0IHdpbGwgc2F2ZSBvdXIgZ3JhZGUuXCInXG4gIH0sXG4gIGZ1dHVyZV92YWx1ZV9tYXRyaXg6IHtcbiAgICBpZDogJ2Z1dHVyZV92YWx1ZV9tYXRyaXgnLFxuICAgIHRlcm06ICdGdXR1cmUtVmFsdWUgTWF0cml4JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSByZWFsLXdvcmxkIGRlY2lzaW9uIHRhYmxlIHRoYXQgY29tcGFyZXMgb3B0aW9ucyB1c2luZyBPTkxZIHdoYXQgaGFwcGVucyBuZXh0IChmdXR1cmUgam95LCBncm93dGgsIGVuZXJneSlcdTIwMTRsZWF2aW5nIHBhc3Qgc3VuayBjb3N0cyBvdXQgb2YgdGhlIG1hdGguJyxcbiAgICByZWFsTGlmZUV4YW1wbGU6XG4gICAgICAnRXhhbXBsZTogQ2hvb3NpbmcgbmV4dCBzZW1lc3Rlclx1MjAxOXMgY2x1YiBiYXNlZCBvbiB3aGF0IGV4Y2l0ZXMgeW91IG5vdywgbm90IGhvdyBtdWNoIGdlYXIgeW91IGJvdWdodCB0d28geWVhcnMgYWdvLidcbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IFNDRU5BUklPUzogU2NlbmFyaW9EYXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ3R1dG9yaWFsX2hvb2RpZScsXG4gICAgc2hvcnRUaXRsZTogJ1R1dG9yaWFsJyxcbiAgICB0aXRsZTogJ1RoZSBGdWxjcnVtIEJhc2ljczogVGhlIEx1Y2t5IEhvb2RpZScsXG4gICAgY2F0ZWdvcnk6ICdJbnRlcmFjdGl2ZSBUdXRvcmlhbCcsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsnY29nbml0aXZlX2Rpc3NvbmFuY2UnLCAnc29sZGllcl92c19zY291dCddLFxuICAgIGRpbGVtbWE6XG4gICAgICAnWW91IGJlbGlldmUgeW91ciBibHVlIGhvb2RpZSBpcyBcImx1Y2t5XCIgZm9yIHNvY2NlciBnYW1lcywgYnV0IHlvdXIgdGVhbSBqdXN0IGxvc3QgMyBnYW1lcyBpbiBhIHJvdyB3aGlsZSB5b3Ugd29yZSBpdC4nLFxuICAgIGxlZnRQYW5MYWJlbDogJ09MRCBCRUxJRUYgKyBFWENVU0VTJyxcbiAgICByaWdodFBhbkxhYmVsOiAnTkVXIEVWSURFTkNFJyxcbiAgICBiZWxpZWZTdW1tYXJ5OiAnXCJNeSBibHVlIGhvb2RpZSBtYWtlcyB1cyB3aW4hXCInLFxuICAgIGV2aWRlbmNlU3VtbWFyeTogJ1RlYW0gbG9zdCAzIHN0cmFpZ2h0IGdhbWVzIGluIHRoZSBob29kaWUuJyxcbiAgICB0aG91Z2h0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3R1dF9yMScsXG4gICAgICAgIHRleHQ6ICdcIlRob3NlIDMgbG9zc2VzIGRvIG5vdCBjb3VudFx1MjAxNHRoZSByZWZzIHdlcmUgdG90YWxseSB1bmZhaXIhXCInLFxuICAgICAgICBpc1JhdGlvbmFsaXphdGlvbjogdHJ1ZSxcbiAgICAgICAgbGFiZWw6ICdSYXRpb25hbGl6YXRpb24nLFxuICAgICAgICB3ZWlnaHQ6IDIuMixcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ05pY2Ugc3BvdCEgQmxhbWluZyB0aGUgcmVmcyBpcyBhIFJhdGlvbmFsaXphdGlvblx1MjAxNGFuIGV4Y3VzZSB0byBwcm90ZWN0IHRoZSBsdWNreS1ob29kaWUgYmVsaWVmLiBXYXRjaCB0aGUgc2NhbGUgc2hpZnQhJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0dXRfcjInLFxuICAgICAgICB0ZXh0OiAnXCJNYXliZSB0aGUgaG9vZGllIG9ubHkgd29ya3Mgb24gc3VubnkgU2F0dXJkYXlzLlwiJyxcbiAgICAgICAgaXNSYXRpb25hbGl6YXRpb246IHRydWUsXG4gICAgICAgIGxhYmVsOiAnTW92aW5nIHRoZSBHb2FscG9zdHMnLFxuICAgICAgICB3ZWlnaHQ6IDEuOCxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1NoYXJwIFNjb3V0IGV5ZXMhIENoYW5naW5nIHRoZSBydWxlcyBhZnRlciBsb3NpbmcgaXMgYW5vdGhlciBleGN1c2UuIEJvdGggZXhjdXNlcyBhcmUgY2xlYXJlZCEnXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3R1dF9mMScsXG4gICAgICAgIHRleHQ6ICdcIlRoZSBob29kaWUgaXMgc3VwZXIgd2FybSBhbmQgY296eSBvbiBjaGlsbHkgbW9ybmluZ3MuXCInLFxuICAgICAgICBpc1JhdGlvbmFsaXphdGlvbjogZmFsc2UsXG4gICAgICAgIGxhYmVsOiAnU2ltcGxlIEZhY3QnLFxuICAgICAgICB3ZWlnaHQ6IDAuNixcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0hvbGQgb25cdTIwMTR0aGF0IGlzIGp1c3QgYSBoYXJtbGVzcywgaG9uZXN0IGZhY3QhIEtlZXAgcmVhbCBmYWN0cyBvbiB0aGUgc2NhbGUgYW5kIG9ubHkgY2xlYXIgdGhlIGV4Y3VzZXMuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgdG9vbDogeyB0eXBlOiAnbm9uZScgfSxcbiAgICBjb25jbHVzaW9uUHJvbXB0OlxuICAgICAgJ0V4Y3VzZXMgY2xlYXJlZCEgTm93IHVwZGF0ZSB5b3VyIG1pbmQgaG9uZXN0bHkgdG8gYnJpbmcgdGhlIEZ1bGNydW0gaW50byBnb2xkZW4gYmFsYW5jZTonLFxuICAgIGNvbmNsdXNpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndHV0X2MxJyxcbiAgICAgICAgdGV4dDogJ0tlZXAgaW5zaXN0aW5nIHRoZSBob29kaWUgaXMgbWFnaWMgYW5kIHJlZnVzZSB0byBjaGVjayB0aGUgd2luIHJlY29yZC4nLFxuICAgICAgICBpc1Njb3V0Q2hvaWNlOiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1RoYXQgaXMgU29sZGllciBNaW5kc2V0XHUyMDE0ZGVmZW5kaW5nIGFuIG9sZCBiZWxpZWYgaW5zdGVhZCBvZiBsb29raW5nIGF0IHRoZSBldmlkZW5jZS4gVHJ5IHRoZSBTY291dCBjaG9pY2UhJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0dXRfYzInLFxuICAgICAgICB0ZXh0OiAnQWRtaXQgdGhlIGhvb2RpZSBpcyBqdXN0IGNvenlcdTIwMTRub3QgbWFnaWNcdTIwMTRhbmQgZm9jdXMgb24gcGFzc2luZyBwcmFjdGljZSB0byB3aW4uJyxcbiAgICAgICAgaXNTY291dENob2ljZTogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0JhbGFuY2UgYWNoaWV2ZWQhIFVwZGF0aW5nIHlvdXIgbWluZCB3aXRoIG5ldyBmYWN0cyBlYXJucyBhIFNjb3V0IE1pbmRzZXQgQm9udXMhJ1xuICAgICAgfVxuICAgIF0sXG4gICAgc2NvdXRUYWtlYXdheTpcbiAgICAgICdZb3UgbGVhcm5lZCB0aGUgMyBTY291dCBzdGVwczogbm90aWNlIENvZ25pdGl2ZSBEaXNzb25hbmNlLCBjbGVhciBSYXRpb25hbGl6YXRpb24gZXhjdXNlcywgYW5kIHVwZGF0ZSB5b3VyIG1pbmQgY2xlYW5seSB3aXRoIGV2aWRlbmNlLicsXG4gICAgYmFkZ2VOYW1lOiAnRnVsY3J1bSBBcHByZW50aWNlJ1xuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlMV9zdW5rX2Nvc3QnLFxuICAgIHNob3J0VGl0bGU6ICdDYXNlIDE6IFN1bmsgQ29zdCcsXG4gICAgdGl0bGU6ICdUaGUgJDYwIFJvYm90aWNzIEtpdCBUcmFwJyxcbiAgICBjYXRlZ29yeTogJ0ZpbmFuY2lhbCBJbnZlc3RtZW50JyxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsnc3Vua19jb3N0JywgJ3JhdGlvbmFsaXphdGlvbiddLFxuICAgIGRpbGVtbWE6XG4gICAgICAnWW91IHNwZW50ICQ2MCBvZiB5b3VyIHNhdmVkIGJpcnRoZGF5IG1vbmV5IG9uIGEgNi13ZWVrIHJvYm90aWNzIGtpdC4gQWZ0ZXIgMiB3ZWVrcywgcGFydHMgYXJlIG1pc3NpbmcgYW5kIHlvdSBkcmVhZCBvcGVuaW5nIGl0XHUyMDE0d2hpbGUgYSBmcmVlIHNjaG9vbCByb2JvdGljcyBjbHViIHN0YXJ0cyBuZXh0IHdlZWsuJyxcbiAgICBsZWZ0UGFuTGFiZWw6ICdQQVNUIFNQRU5ESU5HICsgRVhDVVNFUycsXG4gICAgcmlnaHRQYW5MYWJlbDogJ0ZVVFVSRSBWQUxVRScsXG4gICAgYmVsaWVmU3VtbWFyeTogJ1wiSSBtdXN0IGZpbmlzaCB0aGlzICQ2MCBraXQuXCInLFxuICAgIGV2aWRlbmNlU3VtbWFyeTogJ0tpdCBpcyBicm9rZW47IGZyZWUgY2x1YiBoYXMgbWVudG9ycyAmIHBhcnRzLicsXG4gICAgdGhvdWdodHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9yMScsXG4gICAgICAgIHRleHQ6ICdcIkkgYWxyZWFkeSBzcGVudCAkNjAhIElmIEkgc3RvcCBub3csIHRoYXQgbW9uZXkgaXMgd2FzdGVkLlwiJyxcbiAgICAgICAgaXNSYXRpb25hbGl6YXRpb246IHRydWUsXG4gICAgICAgIGxhYmVsOiAnU3VuayBDb3N0IEZhbGxhY3knLFxuICAgICAgICB3ZWlnaHQ6IDIuNCxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0NsZWFyZWQhIFRoZSAkNjAgaXMgYWxyZWFkeSBnb25lIGVpdGhlciB3YXkuIFNwZW5kaW5nIDQgbW9yZSBtaXNlcmFibGUgd2Vla3Mgd2lsbCBub3QgYnJpbmcgdGhlICQ2MCBiYWNrISdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfcjInLFxuICAgICAgICB0ZXh0OiAnXCJJZiBJIHN3aXRjaCB0byB0aGUgZnJlZSBjbHViLCBldmVyeW9uZSB3aWxsIHRoaW5rIEkgYW0gYSBxdWl0dGVyLlwiJyxcbiAgICAgICAgaXNSYXRpb25hbGl6YXRpb246IHRydWUsXG4gICAgICAgIGxhYmVsOiAnRWdvIERlZmVuc2UnLFxuICAgICAgICB3ZWlnaHQ6IDEuOSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0dyZWF0IGNhdGNoISBXb3JyeWluZyBhYm91dCBsb29raW5nIHdyb25nIGlzIFNvbGRpZXIgTWluZHNldCBwcm90ZWN0aW5nIHlvdXIgZWdvIGluc3RlYWQgb2YgeW91ciBmdXR1cmUuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9yMycsXG4gICAgICAgIHRleHQ6ICdcIk1heWJlIGJveCAzIHdpbGwgbWFnaWNhbGx5IGhhdmUgYmV0dGVyIGluc3RydWN0aW9ucy5cIicsXG4gICAgICAgIGlzUmF0aW9uYWxpemF0aW9uOiB0cnVlLFxuICAgICAgICBsYWJlbDogJ1dpc2hmdWwgVGhpbmtpbmcnLFxuICAgICAgICB3ZWlnaHQ6IDEuNixcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0NsZWFyZWQhIEhvcGluZyB3aXRob3V0IGV2aWRlbmNlIGtlZXBzIHlvdSBzdHVjayBpbiBhIGJhZCBpbnZlc3RtZW50LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfZjEnLFxuICAgICAgICB0ZXh0OiAnXCJJIG9ubHkgaGF2ZSA0IGZyZWUgaG91cnMgZWFjaCB3ZWVrIGZvciByb2JvdGljcy5cIicsXG4gICAgICAgIGlzUmF0aW9uYWxpemF0aW9uOiBmYWxzZSxcbiAgICAgICAgbGFiZWw6ICdSZWFsIENvbnN0cmFpbnQnLFxuICAgICAgICB3ZWlnaHQ6IDAuNyxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1RoYXQgaXMgYSByZWFsLXdvcmxkIGZhY3QhIFlvdXIgNCB3ZWVrbHkgaG91cnMgYXJlIHByZWNpb3VzIGZ1dHVyZSB2YWx1ZVx1MjAxNGxlYXZlIHRoaXMgZmFjdCBvbiB0aGUgc2NhbGUuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgdG9vbDoge1xuICAgICAgdHlwZTogJ2lkZW50aXR5X3NwbGl0dGVyJyxcbiAgICAgIHRpdGxlOiAnVG9vbDogSWRlbnRpdHkgdnMuIEh5cG90aGVzaXMgU3BsaXR0ZXInLFxuICAgICAgaW5zdHJ1Y3Rpb246XG4gICAgICAgICdTb3J0IGVhY2ggc3RhdGVtZW50OiBpcyBpdCBwYXJ0IG9mIHlvdXIgSWRlbnRpdHkgKHdobyB5b3UgYXJlKSBvciBhIFRlc3RhYmxlIEh5cG90aGVzaXMgKGFuIGlkZWEgeW91IGNhbiB1cGRhdGUpPycsXG4gICAgICBjb25jZXB0SWQ6ICdpZGVudGl0eV92c19oeXBvdGhlc2lzJyxcbiAgICAgIGNhcmRzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3NwMScsXG4gICAgICAgICAgc3RhdGVtZW50OiAnXCJJIGFtIGEgY3VyaW91cywgY2FwYWJsZSBsZWFybmVyIHdobyBsb3ZlcyBidWlsZGluZyB0aGluZ3MuXCInLFxuICAgICAgICAgIGNvcnJlY3RCdWNrZXQ6ICdpZGVudGl0eScsXG4gICAgICAgICAgZmVlZGJhY2s6ICdZZXMhIFlvdXIgY29yZSBpZGVudGl0eSBzdGF5cyBzdHJvbmcgZXZlbiB3aGVuIGEgc3BlY2lmaWMgcHJvZHVjdCBmYWlscy4nXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3NwMicsXG4gICAgICAgICAgc3RhdGVtZW50OiAnXCJUaGlzICQ2MCBzdWJzY3JpcHRpb24ga2l0IGlzIHRoZSBiZXN0IHdheSB0byBzcGVuZCBteSBuZXh0IDQgd2Vla3MuXCInLFxuICAgICAgICAgIGNvcnJlY3RCdWNrZXQ6ICdoeXBvdGhlc2lzJyxcbiAgICAgICAgICBmZWVkYmFjazogJ0NvcnJlY3QhIFRoYXQgaXMgYSB0ZXN0YWJsZSBoeXBvdGhlc2lzXHUyMDE0YW5kIG5ldyBldmlkZW5jZSBzaG93cyBpdCBpcyBmYWxzZS4nXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3NwMycsXG4gICAgICAgICAgc3RhdGVtZW50OiAnXCJTbWFydCBwZW9wbGUgbWFrZSBzbWFydCB1cGRhdGVzIHdoZW4gdGhleSBnZXQgYmV0dGVyIGluZm9ybWF0aW9uLlwiJyxcbiAgICAgICAgICBjb3JyZWN0QnVja2V0OiAnaWRlbnRpdHknLFxuICAgICAgICAgIGZlZWRiYWNrOiAnU3BvdCBvbiEgQmVpbmcgYSBTY291dCBpcyBhbiBpZGVudGl0eSB5b3UgY2FuIGJlIHByb3VkIG9mLidcbiAgICAgICAgfVxuICAgICAgXVxuICAgIH0sXG4gICAgY29uY2x1c2lvblByb21wdDpcbiAgICAgICdTaW5jZSB0aGUgJDYwIGlzIGFscmVhZHkgZ29uZSAoc3VuayBjb3N0KSwgd2hpY2ggY2hvaWNlIGdpdmVzIHlvdSB0aGUgaGlnaGVzdCBGVVRVUkUgdmFsdWU/JyxcbiAgICBjb25jbHVzaW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxX2MxJyxcbiAgICAgICAgdGV4dDogJ0ZvcmNlIHlvdXJzZWxmIHRocm91Z2ggNCBtb3JlIHdlZWtzIG9mIHRoZSBicm9rZW4ga2l0IHNvIHRoZSAkNjAgZmVlbHMgXCJ1c2VkLlwiJyxcbiAgICAgICAgaXNTY291dENob2ljZTogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdXYXRjaCBvdXQgZm9yIHRoZSBTdW5rIENvc3QgVHJhcCEgVGhhdCB0cmFkZXMgNCBmdXR1cmUgd2Vla3Mgb2YgbWlzZXJ5IGZvciBtb25leSB0aGF0IGlzIGFscmVhZHkgc3BlbnQuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9jMicsXG4gICAgICAgIHRleHQ6ICdBY2NlcHQgdGhlICQ2MCBhcyBhIGxlc3NvbiBsZWFybmVkLCBzdG9wIHRoZSBraXQsIGFuZCBpbnZlc3QgeW91ciA0IHdlZWtseSBob3VycyBpbiB0aGUgZnJlZSByb2JvdGljcyBjbHViLicsXG4gICAgICAgIGlzU2NvdXRDaG9pY2U6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdDbGVhbiBTY291dCB1cGRhdGUhIFlvdSBwcm90ZWN0ZWQgeW91ciBmdXR1cmUgdGltZSBhbmQgc2VwYXJhdGVkIHlvdXIgd29ydGggZnJvbSBvbmUgYmFkIHB1cmNoYXNlLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfYzMnLFxuICAgICAgICB0ZXh0OiAnUXVpdCByb2JvdGljcyBjb21wbGV0ZWx5IGJlY2F1c2UgYnV5aW5nIGEgYnJva2VuIGtpdCBwcm92ZXMgeW91IGFyZSBiYWQgYXQgdGVjaC4nLFxuICAgICAgICBpc1Njb3V0Q2hvaWNlOiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1JlbWVtYmVyIHRoZSBJZGVudGl0eSBTcGxpdHRlcjogdGhlIGtpdCB3YXMgZmxhd2VkLCBub3QgeW91ciBhYmlsaXR5IHRvIGxlYXJuIHJvYm90aWNzISdcbiAgICAgIH1cbiAgICBdLFxuICAgIHNjb3V0VGFrZWF3YXk6XG4gICAgICAnUGFzdCBtb25leSBpcyBhbHJlYWR5IGdvbmUgKHN1bmsgY29zdCkuIFNjb3V0cyBqdWRnZSBjaG9pY2VzIGJ5IEZVVFVSRSB2YWx1ZVx1MjAxNGFuZCBzZXBhcmF0ZSB0aGVpciBwZXJzb25hbCBpZGVudGl0eSBmcm9tIGEgdGVzdGFibGUgcGxhbi4nLFxuICAgIGJhZGdlTmFtZTogJ1N1bmstQ29zdCBOYXZpZ2F0b3InXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2UyX3NjaWVuY2VfZmFpcicsXG4gICAgc2hvcnRUaXRsZTogJ0Nhc2UgMjogU2NpZW5jZSBGYWlyJyxcbiAgICB0aXRsZTogJ1RoZSBTY2llbmNlIEZhaXIgSHlwb3RoZXNpcycsXG4gICAgY2F0ZWdvcnk6ICdBY2FkZW1pYyAmIFRlc3RpbmcnLFxuICAgIGludHJvQ29uY2VwdElkczogWydjaGVycnlfcGlja2luZyddLFxuICAgIGRpbGVtbWE6XG4gICAgICAnWW91IHBhaW50ZWQgYSBnaWFudCBwb3N0ZXIgdGl0bGVkIFwiQ2xhc3NpY2FsIE11c2ljID0gU3VwZXIgU3Byb3V0cyFcIlx1MjAxNGJ1dCB5b3VyIDE0LWRheSBsYWIgZGF0YSBzaG93cyBzaWxlbnQgYmVhbiBzcHJvdXRzIGdyZXcgMiBjbSB0YWxsZXIuJyxcbiAgICBsZWZ0UGFuTGFiZWw6ICdGQVZPUklURSBHVUVTUycsXG4gICAgcmlnaHRQYW5MYWJlbDogJ0xBQiBNRUFTVVJFTUVOVFMnLFxuICAgIGJlbGllZlN1bW1hcnk6ICdcIk11c2ljIG1ha2VzIHNwcm91dHMgZ3JvdyBmYXN0ZXIhXCInLFxuICAgIGV2aWRlbmNlU3VtbWFyeTogJ1NpbGVudCBwbGFudHMgZ3JldyB0YWxsZXIgaW4gMyBvZiA0IHRyaWFscy4nLFxuICAgIHRob3VnaHRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfcjEnLFxuICAgICAgICB0ZXh0OiAnXCJJIHdpbGwganVzdCBkZWxldGUgVHJpYWwgMyBmcm9tIG15IGNoYXJ0XHUyMDE0dGhhdCBzaWxlbnQgcGxhbnQgbG9va3MgbGlrZSBhIGZsdWtlLlwiJyxcbiAgICAgICAgaXNSYXRpb25hbGl6YXRpb246IHRydWUsXG4gICAgICAgIGxhYmVsOiAnQ2hlcnJ5LVBpY2tpbmcnLFxuICAgICAgICB3ZWlnaHQ6IDIuMyxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0NhdWdodCBpdCEgRGVsZXRpbmcgaW5jb252ZW5pZW50IG1lYXN1cmVtZW50cyBpcyBDaGVycnktUGlja2luZyBEYXRhXHUyMDE0aXQgYnJlYWtzIGhvbmVzdCBzY2llbmNlLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfcjInLFxuICAgICAgICB0ZXh0OiAnXCJNeSBwb3N0ZXIgaXMgYWxyZWFkeSBwYWludGVkIGluIGdsaXR0ZXIgZ2x1ZSwgc28gbXkgZ3Vlc3MgSEFTIHRvIGJlIHJpZ2h0IVwiJyxcbiAgICAgICAgaXNSYXRpb25hbGl6YXRpb246IHRydWUsXG4gICAgICAgIGxhYmVsOiAnU3VuayBFZmZvcnQnLFxuICAgICAgICB3ZWlnaHQ6IDEuOSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0NsZWFyZWQhIFBhc3QgcG9zdGVyIGVmZm9ydCBkb2VzIG5vdCBjaGFuZ2UgaG93IGJlYW4gc3Byb3V0cyBhY3R1YWxseSBncm93LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfcjMnLFxuICAgICAgICB0ZXh0OiAnXCJUaGUgc2lsZW50IHBsYW50cyBtdXN0IGhhdmUgc2VjcmV0bHkgaGVhcmQgbXVzaWMgdGhyb3VnaCB0aGUgd2FsbC5cIicsXG4gICAgICAgIGlzUmF0aW9uYWxpemF0aW9uOiB0cnVlLFxuICAgICAgICBsYWJlbDogJ0ludmVudGVkIEV4Y3VzZScsXG4gICAgICAgIHdlaWdodDogMS44LFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2xlYXJlZCEgTWFraW5nIHVwIHVudGVzdGVkIHN0b3JpZXMgdG8gcmVzY3VlIGEgZmF2b3JpdGUgZ3Vlc3MgaXMgY2xhc3NpYyBTb2xkaWVyIE1pbmRzZXQuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9mMScsXG4gICAgICAgIHRleHQ6ICdcIkJvdGggcGxhbnQgdHJheXMgZ290IHRoZSBleGFjdCBzYW1lIHdhdGVyIGFuZCB3aW5kb3dzaWxsIGxpZ2h0LlwiJyxcbiAgICAgICAgaXNSYXRpb25hbGl6YXRpb246IGZhbHNlLFxuICAgICAgICBsYWJlbDogJ0ZhaXIgVGVzdCBGYWN0JyxcbiAgICAgICAgd2VpZ2h0OiAwLjcsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdHb29kIGV5ZSEgVGhhdCBpcyBhIGNvbnRyb2xsZWQtdmFyaWFibGUgZmFjdCB0aGF0IG1ha2VzIHlvdXIgbGFiIGRhdGEgdHJ1c3R3b3J0aHkuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgdG9vbDoge1xuICAgICAgdHlwZTogJ2V2aWRlbmNlX2xvZycsXG4gICAgICB0aXRsZTogJ1Rvb2w6IEV2aWRlbmNlIExvZyAmIEh5cG90aGVzaXMgQ2hlY2tlcicsXG4gICAgICBpbnN0cnVjdGlvbjpcbiAgICAgICAgJ0xvZyBlYWNoIGxhYiB0cmlhbCBob25lc3RseTogZG9lcyBpdCBTVVBQT1JUIG9yIENIQUxMRU5HRSBcIk11c2ljIG1ha2VzIHNwcm91dHMgZ3JvdyBmYXN0ZXJcIj8nLFxuICAgICAgY29uY2VwdElkOiAnY2hlcnJ5X3BpY2tpbmcnLFxuICAgICAgaHlwb3RoZXNpc1RleHQ6ICdIeXBvdGhlc2lzOiBDbGFzc2ljYWwgbXVzaWMgbWFrZXMgYmVhbiBzcHJvdXRzIGdyb3cgdGFsbGVyLicsXG4gICAgICB0cmlhbHM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAndHIxJyxcbiAgICAgICAgICB0cmlhbE5hbWU6ICdUcmlhbCAxIChEYXkgMTQpJyxcbiAgICAgICAgICByZXN1bHQ6ICdNdXNpYzogMTEuMiBjbSB8IFNpbGVudDogMTMuNCBjbScsXG4gICAgICAgICAgY29ycmVjdFZlcmRpY3Q6ICdjaGFsbGVuZ2VzJyxcbiAgICAgICAgICBmZWVkYmFjazogJ0xvZ2dlZCBob25lc3RseSEgU2lsZW50IGdyZXcgMi4yIGNtIHRhbGxlclx1MjAxNGNoYWxsZW5nZXMgdGhlIGh5cG90aGVzaXMuJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd0cjInLFxuICAgICAgICAgIHRyaWFsTmFtZTogJ1RyaWFsIDIgKERheSAxNCknLFxuICAgICAgICAgIHJlc3VsdDogJ011c2ljOiAxMi4xIGNtIHwgU2lsZW50OiAxMS45IGNtJyxcbiAgICAgICAgICBjb3JyZWN0VmVyZGljdDogJ3N1cHBvcnRzJyxcbiAgICAgICAgICBmZWVkYmFjazogJ0xvZ2dlZCEgTXVzaWMgd2FzIHNsaWdodGx5IHRhbGxlciBieSAwLjIgY21cdTIwMTR3ZSByZWNvcmQgRVZFUlkgdHJpYWwgZmFpcmx5LidcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAndHIzJyxcbiAgICAgICAgICB0cmlhbE5hbWU6ICdUcmlhbCAzIChEYXkgMTQpJyxcbiAgICAgICAgICByZXN1bHQ6ICdNdXNpYzogMTAuNSBjbSB8IFNpbGVudDogMTMuMSBjbScsXG4gICAgICAgICAgY29ycmVjdFZlcmRpY3Q6ICdjaGFsbGVuZ2VzJyxcbiAgICAgICAgICBmZWVkYmFjazogJ0xvZ2dlZCEgU2lsZW50IGdyZXcgMi42IGNtIHRhbGxlclx1MjAxNGFub3RoZXIgY2xlYXIgY2hhbGxlbmdlLidcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAndHI0JyxcbiAgICAgICAgICB0cmlhbE5hbWU6ICdUcmlhbCA0IChEYXkgMTQpJyxcbiAgICAgICAgICByZXN1bHQ6ICdNdXNpYzogMTEuMCBjbSB8IFNpbGVudDogMTIuOSBjbScsXG4gICAgICAgICAgY29ycmVjdFZlcmRpY3Q6ICdjaGFsbGVuZ2VzJyxcbiAgICAgICAgICBmZWVkYmFjazogJ0V2aWRlbmNlIExvZyBjb21wbGV0ZSEgMyBvZiA0IHRyaWFscyBjaGFsbGVuZ2UgdGhlIG9yaWdpbmFsIGd1ZXNzLidcbiAgICAgICAgfVxuICAgICAgXVxuICAgIH0sXG4gICAgY29uY2x1c2lvblByb21wdDpcbiAgICAgICdZb3VyIEV2aWRlbmNlIExvZyBpcyBjb21wbGV0ZSBhbmQgdW5iaWFzZWQuIEhvdyBzaG91bGQgYSBTY291dCBTY2llbnRpc3QgcHJlc2VudCB0aGUgcHJvamVjdD8nLFxuICAgIGNvbmNsdXNpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfYzEnLFxuICAgICAgICB0ZXh0OiAnT25seSBkaXNwbGF5IFRyaWFsIDIgb24gdGhlIHBvc3RlciBzbyB0aGUgb3JpZ2luYWwgdGl0bGUgc3RpbGwgbG9va3MgdHJ1ZS4nLFxuICAgICAgICBpc1Njb3V0Q2hvaWNlOiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1RoYXQgaXMgQ2hlcnJ5LVBpY2tpbmchIEp1ZGdlcyByZXNwZWN0IGhvbmVzdCBkYXRhIGZhciBtb3JlIHRoYW4gYSBcInByb3ZlblwiIGd1ZXNzLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfYzInLFxuICAgICAgICB0ZXh0OiAnS2VlcCBhbGwgNCB0cmlhbHMsIGFkZCBhIG5lYXQgXCJXaGF0IFdlIEFjdHVhbGx5IERpc2NvdmVyZWQhXCIgYmFubmVyLCBhbmQgZXhwbGFpbiB3aHkgdGhlIGh5cG90aGVzaXMgdXBkYXRlZC4nLFxuICAgICAgICBpc1Njb3V0Q2hvaWNlOiB0cnVlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQnJpbGxpYW50IFNjb3V0IHNjaWVuY2UhIFJlYWwgc2NpZW50aXN0cyBjZWxlYnJhdGUgd2hlbiBhbiBleHBlcmltZW50IHRlYWNoZXMgdGhlbSBzb21ldGhpbmcgdW5leHBlY3RlZC4nXG4gICAgICB9XG4gICAgXSxcbiAgICBzY291dFRha2Vhd2F5OlxuICAgICAgJ0luIHNjaWVuY2UgYW5kIHNjaG9vbCwgYW4gRXZpZGVuY2UgTG9nIHByb3RlY3RzIHlvdSBmcm9tIENoZXJyeS1QaWNraW5nLiBEaXNwcm92aW5nIHlvdXIgb3duIGd1ZXNzIHdpdGggaG9uZXN0IGRhdGEgaXMgYSBodWdlIHdpbiEnLFxuICAgIGJhZGdlTmFtZTogJ0hvbmVzdCBFbXBpcmljaXN0J1xuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlM19ncm91cF9wcm9qZWN0JyxcbiAgICBzaG9ydFRpdGxlOiAnQ2FzZSAzOiBGZWVkYmFjaycsXG4gICAgdGl0bGU6ICdUaGUgR3JvdXAgUHJvamVjdCAmIEZlZWRiYWNrJyxcbiAgICBjYXRlZ29yeTogJ1NvY2lhbCAmIExpZmUgU2tpbGxzJyxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsncGVyc3BlY3RpdmVfbWlycm9yJ10sXG4gICAgZGlsZW1tYTpcbiAgICAgICdZb3UgYnVpbHQgdGhlIGhpc3Rvcnkgc2xpZGVzIGxhc3QgbmlnaHQuIFlvdXIgdGVhbW1hdGUgTWF5YSBwb2ludHMgb3V0IHR3byBzd2FwcGVkIGRhdGVzIGFuZCBzYXlzIHRoZSBzbGlkZXMgaGF2ZSB0b28gbXVjaCB0ZXh0IHRvIHJlYWQgYWxvdWQuJyxcbiAgICBsZWZ0UGFuTGFiZWw6ICdFR08gJiBERUZFTlNJVkVORVNTJyxcbiAgICByaWdodFBhbkxhYmVsOiAnVEVBTSBDTEFSSVRZJyxcbiAgICBiZWxpZWZTdW1tYXJ5OiAnXCJNeSBzbGlkZXMgYXJlIGFscmVhZHkgZ3JlYXQhXCInLFxuICAgIGV2aWRlbmNlU3VtbWFyeTogJzIgZGF0ZXMgYXJlIHN3YXBwZWQ7IHNsaWRlcyBoYXZlIGRlbnNlIHBhcmFncmFwaHMuJyxcbiAgICB0aG91Z2h0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MzX3IxJyxcbiAgICAgICAgdGV4dDogJ1wiTWF5YSBpcyBqdXN0IHRyeWluZyB0byBib3NzIG1lIGFyb3VuZCBhbmQgdGFrZSBjcmVkaXQuXCInLFxuICAgICAgICBpc1JhdGlvbmFsaXphdGlvbjogdHJ1ZSxcbiAgICAgICAgbGFiZWw6ICdNaW5kLVJlYWRpbmcgRGVmZW5zZScsXG4gICAgICAgIHdlaWdodDogMi4yLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2xlYXJlZCEgQXNzdW1pbmcgYmFkIG1vdGl2ZXMgcHJvdGVjdHMgb3VyIHByaWRlLCBidXQgYmxvY2tzIGhlbHBmdWwgZmVlZGJhY2suJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19yMicsXG4gICAgICAgIHRleHQ6ICdcIk5vYm9keSBpbiBjbGFzcyB3aWxsIGV2ZW4gbm90aWNlIHR3byBzd2FwcGVkIGRhdGVzLlwiJyxcbiAgICAgICAgaXNSYXRpb25hbGl6YXRpb246IHRydWUsXG4gICAgICAgIGxhYmVsOiAnTWluaW1pemluZyB0aGUgRmxhdycsXG4gICAgICAgIHdlaWdodDogMS45LFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2xlYXJlZCEgRG93bnBsYXlpbmcgYSByZWFsIG1pc3Rha2UgaXMgU29sZGllciBNaW5kc2V0IHRyeWluZyB0byBhdm9pZCBhIHF1aWNrIGZpeC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX3IzJyxcbiAgICAgICAgdGV4dDogJ1wiSSBzdGF5ZWQgdXAgbGF0ZSBtYWtpbmcgdGhlc2UsIHNvIHdlIHNob3VsZCBrZWVwIGV2ZXJ5IHdvcmQuXCInLFxuICAgICAgICBpc1JhdGlvbmFsaXphdGlvbjogdHJ1ZSxcbiAgICAgICAgbGFiZWw6ICdTdW5rIEVmZm9ydCcsXG4gICAgICAgIHdlaWdodDogMS44LFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2xlYXJlZCEgSGFyZCB3b3JrIGlzIGF3ZXNvbWUsIGFuZCBlZGl0aW5nIG1ha2VzIHRoYXQgaGFyZCB3b3JrIHNoaW5lIGV2ZW4gYnJpZ2h0ZXIuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19mMScsXG4gICAgICAgIHRleHQ6ICdcIldlIGhhdmUgMjAgbWludXRlcyBiZWZvcmUgY2xhc3MgdG8gcG9saXNoIHRoZSBwcmVzZW50YXRpb24uXCInLFxuICAgICAgICBpc1JhdGlvbmFsaXphdGlvbjogZmFsc2UsXG4gICAgICAgIGxhYmVsOiAnVXNlZnVsIEZhY3QnLFxuICAgICAgICB3ZWlnaHQ6IDAuNyxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1JlYWwgZmFjdCEgMjAgbWludXRlcyBpcyBwbGVudHkgb2YgdGltZSB0byBmaXggdGhlIGRhdGVzIGFuZCB0cmltIGJ1bGxldCBwb2ludHMuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgdG9vbDoge1xuICAgICAgdHlwZTogJ3BlcnNwZWN0aXZlX21pcnJvcicsXG4gICAgICB0aXRsZTogJ1Rvb2w6IFRoZSBQZXJzcGVjdGl2ZSBNaXJyb3InLFxuICAgICAgaW5zdHJ1Y3Rpb246XG4gICAgICAgICdGbGlwIGVhY2ggZGVmZW5zaXZlIFNvbGRpZXIgdGhvdWdodCBpbiB0aGUgbWlycm9yIHRvIHNlZSB0aGUgY2FsbSwgb2JqZWN0aXZlIFNjb3V0IHJlZnJhbWluZy4nLFxuICAgICAgY29uY2VwdElkOiAncGVyc3BlY3RpdmVfbWlycm9yJyxcbiAgICAgIHBhaXJzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ21wMScsXG4gICAgICAgICAgc29sZGllclRob3VnaHQ6ICdcIlNoZSB0aGlua3MgSSBkaWQgYSB0ZXJyaWJsZSBqb2IuXCInLFxuICAgICAgICAgIHNjb3V0UmVmcmFtZTogJ1wiU2hlIGNoZWNrZWQgdGhlIGRhdGVzIGJlY2F1c2Ugc2hlIGNhcmVzIGFib3V0IG91ciB0ZWFtIGdyYWRlLlwiJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdtcDInLFxuICAgICAgICAgIHNvbGRpZXJUaG91Z2h0OiAnXCJDaGFuZ2luZyBteSBzbGlkZXMgbWVhbnMgSSBmYWlsZWQuXCInLFxuICAgICAgICAgIHNjb3V0UmVmcmFtZTogJ1wiRWRpdGluZyBhIGZpcnN0IGRyYWZ0IGlzIGhvdyBncmVhdCBwcmVzZW50YXRpb25zIGFyZSBtYWRlLlwiJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdtcDMnLFxuICAgICAgICAgIHNvbGRpZXJUaG91Z2h0OiAnXCJJZiBJIGFkbWl0IGEgbWlzdGFrZSwgSSB3aWxsIGxvb2sgd2Vhay5cIicsXG4gICAgICAgICAgc2NvdXRSZWZyYW1lOiAnXCJXZWxjb21pbmcgZ29vZCBjYXRjaGVzIG1ha2VzIG1lIGEgdHJ1c3RlZCB0ZWFtbWF0ZS5cIidcbiAgICAgICAgfVxuICAgICAgXVxuICAgIH0sXG4gICAgY29uY2x1c2lvblByb21wdDpcbiAgICAgICdXaXRoIHlvdXIgUGVyc3BlY3RpdmUgTWlycm9yIGNsZWFyLCBob3cgZG8geW91IHJlc3BvbmQgdG8gTWF5YT8nLFxuICAgIGNvbmNsdXNpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzNfYzEnLFxuICAgICAgICB0ZXh0OiAnQXJndWUgYmFjayBhbmQgcG9pbnQgb3V0IGEgdHlwbyBNYXlhIG1hZGUgbGFzdCBtb250aC4nLFxuICAgICAgICBpc1Njb3V0Q2hvaWNlOiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1RoYXQgZXNjYWxhdGVzIFNvbGRpZXIgTWluZHNldCEgRGVmbGVjdGluZyBkb2VzIG5vdCBmaXggdGhlIHN3YXBwZWQgZGF0ZXMuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19jMicsXG4gICAgICAgIHRleHQ6ICdTYXkgXCJHcmVhdCBjYXRjaCBvbiB0aG9zZSBkYXRlc1x1MjAxNGxldCB1cyBzaG9ydGVuIHRoZSBidWxsZXRzIHRvZ2V0aGVyIGluIHRoZSBuZXh0IDE1IG1pbnV0ZXMhXCInLFxuICAgICAgICBpc1Njb3V0Q2hvaWNlOiB0cnVlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnT3V0c3RhbmRpbmchIFlvdSBzZXBhcmF0ZWQgeW91ciBlZ28gZnJvbSB0aGUgc2xpZGUgZGVjayBhbmQgdHVybmVkIGZlZWRiYWNrIGludG8gdGVhbXdvcmsuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgc2NvdXRUYWtlYXdheTpcbiAgICAgICdUaGUgUGVyc3BlY3RpdmUgTWlycm9yIHNlcGFyYXRlcyBXSE8geW91IGFyZSBmcm9tIHRoZSB3b3JrIG9uIHRoZSB0YWJsZS4gVGhhbmtpbmcgc29tZW9uZSBmb3IgYSBjYXRjaCBpcyBhIHNpZ24gb2YgY29uZmlkZW5jZSEnLFxuICAgIGJhZGdlTmFtZTogJ01pcnJvciBEaXBsb21hdCdcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZTRfZGVjaXNpb25fbWF0cml4JyxcbiAgICBzaG9ydFRpdGxlOiAnQ2FzZSA0OiBMaWZlIE1hdHJpeCcsXG4gICAgdGl0bGU6ICdUaGUgUmVhbC1Xb3JsZCBEZWNpc2lvbiBNYXRyaXgnLFxuICAgIGNhdGVnb3J5OiAnRnV0dXJlLUZvY3VzZWQgQ2hvaWNlcycsXG4gICAgaW50cm9Db25jZXB0SWRzOiBbJ2Z1dHVyZV92YWx1ZV9tYXRyaXgnXSxcbiAgICBkaWxlbW1hOlxuICAgICAgJ1lvdSBwbGF5ZWQgdHJhdmVsIHNvY2NlciBmb3IgMyB5ZWFycyAoJDEyMCBjbGVhdHMsIHRyb3BoaWVzKSwgYnV0IG5vdyBmZWVsIGJ1cm5lZCBvdXQuIFNob3VsZCB5b3Ugc2lnbiB1cCBmb3IgWWVhciA0IG9yIHN3aXRjaCB0byBUcmFjayAmIERpZ2l0YWwgQXJ0IENsdWI/JyxcbiAgICBsZWZ0UGFuTGFiZWw6ICdQQVNUIEhBQklUUyAmIFNVTksgQ09TVFMnLFxuICAgIHJpZ2h0UGFuTGFiZWw6ICdGVVRVUkUtVkFMVUUgU0NPUkUnLFxuICAgIGJlbGllZlN1bW1hcnk6ICdcIkkgaGF2ZSBhbHdheXMgYmVlbiB0aGUgc29jY2VyIGtpZC5cIicsXG4gICAgZXZpZGVuY2VTdW1tYXJ5OiAnTG93IGpveSBpbiBzb2NjZXI7IGhpZ2ggZXhjaXRlbWVudCBmb3IgVHJhY2sgJiBBcnQuJyxcbiAgICB0aG91Z2h0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0X3IxJyxcbiAgICAgICAgdGV4dDogJ1wiSSBzcGVudCAkMTIwIG9uIGNsZWF0cyBsYXN0IHllYXJcdTIwMTRJIEhBVkUgdG8gcGxheSBhbm90aGVyIHNlYXNvbi5cIicsXG4gICAgICAgIGlzUmF0aW9uYWxpemF0aW9uOiB0cnVlLFxuICAgICAgICBsYWJlbDogJ1N1bmsgQ29zdCcsXG4gICAgICAgIHdlaWdodDogMi4zLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2xlYXJlZCEgUGFzdCBjbGVhdCBtb25leSBpcyBnb25lLiBPbmx5IHlvdXIgbmV4dCA2IG1vbnRocyBvZiBoYXBwaW5lc3MgYW5kIGdyb3d0aCBjb3VudC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0X3IyJyxcbiAgICAgICAgdGV4dDogJ1wiVGhyZWUgeWVhcnMgb2YgcHJhY3RpY2Ugd291bGQgYmUgY29tcGxldGVseSB3YXN0ZWQgaWYgSSBzd2l0Y2guXCInLFxuICAgICAgICBpc1JhdGlvbmFsaXphdGlvbjogdHJ1ZSxcbiAgICAgICAgbGFiZWw6ICdTdW5rIFRpbWUgTXl0aCcsXG4gICAgICAgIHdlaWdodDogMi4xLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2xlYXJlZCEgWW91ciBmaXRuZXNzLCB0ZWFtd29yaywgYW5kIGZyaWVuZHNoaXBzIHN0YXkgd2l0aCB5b3UgZm9yZXZlclx1MjAxNG5vdGhpbmcgaXMgd2FzdGVkISdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzRfcjMnLFxuICAgICAgICB0ZXh0OiAnXCJQZW9wbGUga25vdyBtZSBhcyB0aGUgc29jY2VyIGtpZFx1MjAxNEkgY2Fubm90IGNoYW5nZSBteSBsYWJlbC5cIicsXG4gICAgICAgIGlzUmF0aW9uYWxpemF0aW9uOiB0cnVlLFxuICAgICAgICBsYWJlbDogJ0lkZW50aXR5IExvY2stSW4nLFxuICAgICAgICB3ZWlnaHQ6IDEuOSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0NsZWFyZWQhIFlvdSBhcmUgYWxsb3dlZCB0byBncm93IGFuZCBleHBsb3JlIG5ldyBpbnRlcmVzdHMgYXMgeW91IGNoYW5nZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0X2YxJyxcbiAgICAgICAgdGV4dDogJ1wiQm90aCBvcHRpb25zIGZpdCBteSBzY2hvb2wgaG9tZXdvcmsgc2NoZWR1bGUuXCInLFxuICAgICAgICBpc1JhdGlvbmFsaXphdGlvbjogZmFsc2UsXG4gICAgICAgIGxhYmVsOiAnU2NoZWR1bGUgRmFjdCcsXG4gICAgICAgIHdlaWdodDogMC43LFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnSGVscGZ1bCBjb25zdHJhaW50IGZhY3RcdTIwMTRsZWF2ZSBpdCBvbiB0aGUgc2NhbGUgc28geW91IGNhbiBjb21wYXJlIGZ1dHVyZSB2YWx1ZSBmYWlybHkuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgdG9vbDoge1xuICAgICAgdHlwZTogJ2Z1dHVyZV9tYXRyaXgnLFxuICAgICAgdGl0bGU6ICdUb29sOiBQcm9zL0NvbnMgJiBGdXR1cmUtVmFsdWUgTWF0cml4JyxcbiAgICAgIGluc3RydWN0aW9uOlxuICAgICAgICAnRmlyc3QgZmlsdGVyIG91dCBwYXN0IFN1bmsgQ29zdHMsIHRoZW4gdmVyaWZ5IGVhY2ggZm9yd2FyZC1sb29raW5nIGNyaXRlcmlvbiAoMVx1MjAxMzUgc2NhbGUpIHRvIGNvbXB1dGUgdGhlIHRydWUgRnV0dXJlIFZhbHVlLicsXG4gICAgICBjb25jZXB0SWQ6ICdmdXR1cmVfdmFsdWVfbWF0cml4JyxcbiAgICAgIG9wdGlvbkFOYW1lOiAnWWVhciA0IFRyYXZlbCBTb2NjZXInLFxuICAgICAgb3B0aW9uQk5hbWU6ICdUcmFjayArIERpZ2l0YWwgQXJ0JyxcbiAgICAgIHN1bmtDb3N0Tm90ZTogJ1Bhc3QgU3VuayBDb3N0OiAkMTIwIGNsZWF0cyArIDMgeWVhcnMgb2YgcGFzdCBwcmFjdGljZXMgKENsaWNrIHRvIEZpbHRlciBPdXQhKScsXG4gICAgICByb3dzOiBbXG4gICAgICAgIHsgaWQ6ICdtMScsIGNyaXRlcmlvbjogJ1dlZWtseSBKb3kgJiBGdW4nLCBvcHRpb25BU2NvcmU6IDIsIG9wdGlvbkJTY29yZTogNSwgaXNGdXR1cmVGb2N1c2VkOiB0cnVlIH0sXG4gICAgICAgIHsgaWQ6ICdtMicsIGNyaXRlcmlvbjogJ05ldyBTa2lsbHMgSSBXYW50IHRvIExlYXJuJywgb3B0aW9uQVNjb3JlOiAyLCBvcHRpb25CU2NvcmU6IDUsIGlzRnV0dXJlRm9jdXNlZDogdHJ1ZSB9LFxuICAgICAgICB7IGlkOiAnbTMnLCBjcml0ZXJpb246ICdIZWFsdGh5IFJlc3QgJiBFbmVyZ3knLCBvcHRpb25BU2NvcmU6IDIsIG9wdGlvbkJTY29yZTogNCwgaXNGdXR1cmVGb2N1c2VkOiB0cnVlIH0sXG4gICAgICAgIHsgaWQ6ICdtNCcsIGNyaXRlcmlvbjogJ0V4Y2l0ZW1lbnQgZm9yIE5leHQgNiBNb250aHMnLCBvcHRpb25BU2NvcmU6IDEsIG9wdGlvbkJTY29yZTogNSwgaXNGdXR1cmVGb2N1c2VkOiB0cnVlIH1cbiAgICAgIF1cbiAgICB9LFxuICAgIGNvbmNsdXNpb25Qcm9tcHQ6XG4gICAgICAnWW91ciBGdXR1cmUtVmFsdWUgTWF0cml4IHNob3dzIFRyYWNrICsgRGlnaXRhbCBBcnQgbGVhZHMgMTkgdG8gNy4gV2hhdCBpcyB0aGUgaG9uZXN0IFNjb3V0IG1vdmU/JyxcbiAgICBjb25jbHVzaW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0X2MxJyxcbiAgICAgICAgdGV4dDogJ1NpZ24gdXAgZm9yIFllYXIgNCBUcmF2ZWwgU29jY2VyIGFueXdheSBzbyB0aGUgb2xkIGNsZWF0cyBkbyBub3Qgc2l0IGluIHRoZSBjbG9zZXQuJyxcbiAgICAgICAgaXNTY291dENob2ljZTogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdUaGF0IGxldHMgcGFzdCBzcGVuZGluZyBib3NzIHlvdXIgZnV0dXJlIGFyb3VuZCEgTG9vayBiYWNrIGF0IHRoZSAxOSB2cy4gNyBGdXR1cmUtVmFsdWUgc2NvcmUuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9jMicsXG4gICAgICAgIHRleHQ6ICdDZWxlYnJhdGUgMyBncmVhdCB5ZWFycyBvZiBzb2NjZXIsIHRoYW5rIHlvdXIgY29hY2gsIGFuZCBzaWduIHVwIGZvciBUcmFjayArIERpZ2l0YWwgQXJ0IGZvciBuZXh0IHNlYXNvbi4nLFxuICAgICAgICBpc1Njb3V0Q2hvaWNlOiB0cnVlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnTWFzdGVyIFNjb3V0IGRlY2lzaW9uISBZb3UgaG9ub3JlZCB5b3VyIHBhc3Qgd2l0aG91dCBsZXR0aW5nIGl0IHRyYXAgeW91ciBmdXR1cmUuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgc2NvdXRUYWtlYXdheTpcbiAgICAgICdBIEZ1dHVyZS1WYWx1ZSBNYXRyaXggZmlsdGVycyBvdXQgc3VuayBjb3N0cyBhbmQgc2NvcmVzIG9ubHkgd2hhdCBtYXR0ZXJzIGdvaW5nIGZvcndhcmQ6IGpveSwgZ3Jvd3RoLCBlbmVyZ3ksIGFuZCBleGNpdGVtZW50LicsXG4gICAgYmFkZ2VOYW1lOiAnTWFzdGVyIFNjb3V0IFN0cmF0ZWdpc3QnXG4gIH1cbl07XG4iLCAiaW1wb3J0IHsgU2NhbGVUb2tlbiB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgc2hhcGU6ICdkaWFtb25kJyB8ICdjaXJjbGUnIHwgJ3JpbmcnO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNjYWxlVmlzdWFsU3RhdGUge1xuICBtb2RlOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJztcbiAgbGVmdExhYmVsOiBzdHJpbmc7XG4gIHJpZ2h0TGFiZWw6IHN0cmluZztcbiAgbGVmdFN1YnRleHQ6IHN0cmluZztcbiAgcmlnaHRTdWJ0ZXh0OiBzdHJpbmc7XG4gIHRva2VuczogU2NhbGVUb2tlbltdO1xuICBzb2xkaWVyTWV0ZXI6IG51bWJlcjsgLy8gMC4uMTAwXG4gIHNjb3V0TWV0ZXI6IG51bWJlcjsgLy8gMC4uMTAwXG4gIGlzQmFsYW5jZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBTY2FsZUNhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgdGltZSA9IDA7XG5cbiAgLy8gUGh5c2ljcyBzdGF0ZSBvZiB0aGUgYmVhbSAocmFkaWFuczogbmVnYXRpdmUgPSB0aWx0ZWQgbGVmdC9kb3duLCBwb3NpdGl2ZSA9IHRpbHRlZCByaWdodC9kb3duKVxuICBwcml2YXRlIGFuZ2xlID0gLTAuMjI7XG4gIHByaXZhdGUgYW5ndWxhclZlbCA9IDA7XG4gIHByaXZhdGUgdGFyZ2V0QW5nbGUgPSAtMC4yMjtcbiAgcHJpdmF0ZSBlcXVpbGlicml1bUdsb3cgPSAwO1xuICBwcml2YXRlIHB1bHNlUmluZyA9IDA7XG5cbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBkdXN0OiBEdXN0TW90ZVtdID0gW107XG5cbiAgcHJpdmF0ZSBzdGF0ZTogU2NhbGVWaXN1YWxTdGF0ZSA9IHtcbiAgICBtb2RlOiAndGl0bGUnLFxuICAgIGxlZnRMYWJlbDogJ09MRCBCRUxJRUYnLFxuICAgIHJpZ2h0TGFiZWw6ICdORVcgRVZJREVOQ0UnLFxuICAgIGxlZnRTdWJ0ZXh0OiAnJyxcbiAgICByaWdodFN1YnRleHQ6ICcnLFxuICAgIHRva2VuczogW10sXG4gICAgc29sZGllck1ldGVyOiA2MCxcbiAgICBzY291dE1ldGVyOiAyMCxcbiAgICBpc0JhbGFuY2VkOiBmYWxzZVxuICB9O1xuXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZDogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIHRoaXMuZHVzdC5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcjogMSArIE1hdGgucmFuZG9tKCkgKiAyLjEsXG4gICAgICAgIHNwZWVkOiAwLjAwOCArIE1hdGgucmFuZG9tKCkgKiAwLjAxNCxcbiAgICAgICAgYWxwaGE6IDAuMTQgKyBNYXRoLnJhbmRvbSgpICogMC4zNCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMlxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKCkgPT4gdGhpcy5yZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIHNldFN0YXRlKG5leHQ6IFBhcnRpYWw8U2NhbGVWaXN1YWxTdGF0ZT4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlID0geyAuLi50aGlzLnN0YXRlLCAuLi5uZXh0IH07XG4gICAgdGhpcy5yZWNvbXB1dGVUYXJnZXRBbmdsZSgpO1xuICB9XG5cbiAgcHVibGljIGdldEFuZ2xlKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuYW5nbGU7XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZVRhcmdldEFuZ2xlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLm1vZGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGFyZ2V0QW5nbGUgPSAwO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0ZS5pc0JhbGFuY2VkKSB7XG4gICAgICB0aGlzLnRhcmdldEFuZ2xlID0gMDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgbGV0IGxlZnRXID0gMS4wO1xuICAgIGxldCByaWdodFcgPSAxLjA7XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMuc3RhdGUudG9rZW5zKSB7XG4gICAgICBpZiAodC5zaWRlID09PSAnbGVmdCcpIGxlZnRXICs9IHQud2VpZ2h0O1xuICAgICAgZWxzZSByaWdodFcgKz0gdC53ZWlnaHQ7XG4gICAgfVxuICAgIGNvbnN0IGRpZmYgPSByaWdodFcgLSBsZWZ0VzsgLy8gcG9zaXRpdmUgPT4gcmlnaHQgaGVhdmllciA9PiBwb3NpdGl2ZSBhbmdsZVxuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgtMC4zNCwgTWF0aC5taW4oMC4zNCwgZGlmZiAqIDAuMDU1KSk7XG4gICAgdGhpcy50YXJnZXRBbmdsZSA9IGNsYW1wZWQ7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNsZWFyQnVyc3Qoc2lkZTogJ2xlZnQnIHwgJ3JpZ2h0JywgY29sb3IgPSAnIzM4ZDljMCcpOiB2b2lkIHtcbiAgICBjb25zdCBnZW9tID0gdGhpcy5nZXRTY2FsZUdlb21ldHJ5KCk7XG4gICAgY29uc3QgcGFuID0gc2lkZSA9PT0gJ2xlZnQnID8gZ2VvbS5sZWZ0UGFuIDogZ2VvbS5yaWdodFBhbjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDE4ICsgTWF0aC5yYW5kb20oKSAqIDAuMztcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDExMDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBwYW4ueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMwLFxuICAgICAgICB5OiBwYW4ueSAtIDEyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkIC0gMzUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2hhcGU6IGkgJSAyID09PSAwID8gJ2RpYW1vbmQnIDogJ2NpcmNsZSdcbiAgICAgIH0pO1xuICAgIH1cbiAgICAvLyBLaWNrIGJlYW0gc2xpZ2h0bHlcbiAgICB0aGlzLmFuZ3VsYXJWZWwgKz0gc2lkZSA9PT0gJ2xlZnQnID8gMC41NSA6IC0wLjQ1O1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJCYWxhbmNlQ2VsZWJyYXRpb24oKTogdm9pZCB7XG4gICAgY29uc3QgZ2VvbSA9IHRoaXMuZ2V0U2NhbGVHZW9tZXRyeSgpO1xuICAgIHRoaXMucHVsc2VSaW5nID0gMS4wO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChNYXRoLlBJICogMiAqIGkpIC8gMzQ7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxMzA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogZ2VvbS5jeCxcbiAgICAgICAgeTogZ2VvbS5waXZvdFksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgc2l6ZTogMy41ICsgTWF0aC5yYW5kb20oKSAqIDQuNSxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gJyNmNWQ3OGUnIDogJyMzOGQ5YzAnLFxuICAgICAgICBzaGFwZTogJ2RpYW1vbmQnXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclNvbGRpZXJTaGFrZSgpOiB2b2lkIHtcbiAgICB0aGlzLmFuZ3VsYXJWZWwgLT0gMC43O1xuICAgIGNvbnN0IGdlb20gPSB0aGlzLmdldFNjYWxlR2VvbWV0cnkoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEwOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSAzMCArIE1hdGgucmFuZG9tKCkgKiA2NTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBnZW9tLmxlZnRQYW4ueCxcbiAgICAgICAgeTogZ2VvbS5sZWZ0UGFuLnkgLSAxMCxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQgLSAxNSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSxcbiAgICAgICAgc2l6ZTogMyxcbiAgICAgICAgY29sb3I6ICcjZWY1YjViJyxcbiAgICAgICAgc2hhcGU6ICdjaXJjbGUnXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBUYXJnZXQgYW5nbGUgd2l0aCBnZW50bGUgYnJlYXRoaW5nIHN3YXkgb24gdGl0bGVcbiAgICBsZXQgZ29hbCA9IHRoaXMudGFyZ2V0QW5nbGU7XG4gICAgaWYgKHRoaXMuc3RhdGUubW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgZ29hbCA9IE1hdGguc2luKHRoaXMudGltZSAqIDAuODUpICogMC4xNDtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuaXNCYWxhbmNlZCkge1xuICAgICAgZ29hbCA9IE1hdGguc2luKHRoaXMudGltZSAqIDEuMSkgKiAwLjAxMjtcbiAgICB9XG5cbiAgICAvLyBTcHJpbmctZGFtcGVyIHBoeXNpY3NcbiAgICBjb25zdCBzdGlmZm5lc3MgPSAyNC4wO1xuICAgIGNvbnN0IGRhbXBpbmcgPSA1LjQ7XG4gICAgY29uc3QgYWNjZWwgPSAoZ29hbCAtIHRoaXMuYW5nbGUpICogc3RpZmZuZXNzIC0gdGhpcy5hbmd1bGFyVmVsICogZGFtcGluZztcbiAgICB0aGlzLmFuZ3VsYXJWZWwgKz0gYWNjZWwgKiBjbGFtcGVkRHQ7XG4gICAgdGhpcy5hbmdsZSArPSB0aGlzLmFuZ3VsYXJWZWwgKiBjbGFtcGVkRHQ7XG5cbiAgICBjb25zdCB0YXJnZXRHbG93ID0gdGhpcy5zdGF0ZS5pc0JhbGFuY2VkID8gMSA6IDA7XG4gICAgdGhpcy5lcXVpbGlicml1bUdsb3cgKz0gKHRhcmdldEdsb3cgLSB0aGlzLmVxdWlsaWJyaXVtR2xvdykgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA0LjUpO1xuXG4gICAgaWYgKHRoaXMucHVsc2VSaW5nID4gMCkge1xuICAgICAgdGhpcy5wdWxzZVJpbmcgPSBNYXRoLm1heCgwLCB0aGlzLnB1bHNlUmluZyAtIGNsYW1wZWREdCAqIDEuMTUpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgcC52eSArPSA0MCAqIGNsYW1wZWREdDtcbiAgICAgIHAudnggKj0gMC45ODU7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTY2FsZUdlb21ldHJ5KCkge1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcbiAgICBjb25zdCBpc1Nob3J0ID0gaCA8IDUwMDtcbiAgICBjb25zdCBpc05hcnJvdyA9IHcgPCA2NDA7XG5cbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgbGV0IHBpdm90WTogbnVtYmVyO1xuICAgIGlmICh0aGlzLnN0YXRlLm1vZGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHBpdm90WSA9IGggKiAwLjQ4O1xuICAgIH0gZWxzZSBpZiAoaXNTaG9ydCkge1xuICAgICAgcGl2b3RZID0gaCAqIDAuMjg7XG4gICAgfSBlbHNlIGlmIChpc05hcnJvdykge1xuICAgICAgcGl2b3RZID0gaCAqIDAuMzc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHBpdm90WSA9IGggKiAwLjM3O1xuICAgIH1cblxuICAgIGNvbnN0IGhhbGZCZWFtID0gTWF0aC5taW4odyAqIDAuMjYsIGlzU2hvcnQgPyAxNDUgOiBpc05hcnJvdyA/IDEwMiA6IDIxNSk7XG4gICAgY29uc3QgY2hhaW5MZW4gPSBNYXRoLm1pbihoICogMC4xMywgaXNTaG9ydCA/IDQ4IDogaXNOYXJyb3cgPyA2NCA6IDg4KTtcbiAgICBjb25zdCBwYW5XaWR0aCA9IE1hdGgubWluKGhhbGZCZWFtICogMC43OCwgaXNOYXJyb3cgPyA4NCA6IDEzMik7XG5cbiAgICBjb25zdCBjb3MgPSBNYXRoLmNvcyh0aGlzLmFuZ2xlKTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbih0aGlzLmFuZ2xlKTtcblxuICAgIGNvbnN0IGxlZnRIb29rWCA9IGN4IC0gaGFsZkJlYW0gKiBjb3M7XG4gICAgY29uc3QgbGVmdEhvb2tZID0gcGl2b3RZIC0gaGFsZkJlYW0gKiBzaW47XG4gICAgY29uc3QgcmlnaHRIb29rWCA9IGN4ICsgaGFsZkJlYW0gKiBjb3M7XG4gICAgY29uc3QgcmlnaHRIb29rWSA9IHBpdm90WSArIGhhbGZCZWFtICogc2luO1xuXG4gICAgY29uc3Qgc3dheSA9IE1hdGguc2luKHRoaXMudGltZSAqIDIuMSkgKiAyLjIgLSB0aGlzLmFuZ3VsYXJWZWwgKiA4O1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGN4LFxuICAgICAgcGl2b3RZLFxuICAgICAgaGFsZkJlYW0sXG4gICAgICBjaGFpbkxlbixcbiAgICAgIHBhbldpZHRoLFxuICAgICAgbGVmdEhvb2s6IHsgeDogbGVmdEhvb2tYLCB5OiBsZWZ0SG9va1kgfSxcbiAgICAgIHJpZ2h0SG9vazogeyB4OiByaWdodEhvb2tYLCB5OiByaWdodEhvb2tZIH0sXG4gICAgICBsZWZ0UGFuOiB7IHg6IGxlZnRIb29rWCArIHN3YXksIHk6IGxlZnRIb29rWSArIGNoYWluTGVuIH0sXG4gICAgICByaWdodFBhbjogeyB4OiByaWdodEhvb2tYICsgc3dheSwgeTogcmlnaHRIb29rWSArIGNoYWluTGVuIH1cbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyAxLiBEZWVwIHNsYXRlL25hdnkgcmFkaWFsIGJhY2tkcm9wXG4gICAgY29uc3QgYmcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuMzYsIDIwLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzgpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgwLCAnIzE2Mjg0NCcpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgwLjUyLCAnIzBkMWEyZScpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgxLCAnIzA3MGUxYScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBjb25zdCBnZW9tID0gdGhpcy5nZXRTY2FsZUdlb21ldHJ5KCk7XG5cbiAgICAvLyAyLiBNaXJyb3ItYW5kLWNvbXBhc3MgZ2VvbWV0cmljIHZlY3RvciBiYWNrZHJvcFxuICAgIHRoaXMuZHJhd0NvbXBhc3NCYWNrZHJvcChjdHgsIGdlb20uY3gsIGdlb20ucGl2b3RZLCBNYXRoLm1pbih3LCBoKSk7XG5cbiAgICAvLyAzLiBBbWJpZW50IGR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kdXN0KSB7XG4gICAgICBjb25zdCB5UG9zID0gKChkLnkgLSB0aGlzLnRpbWUgKiBkLnNwZWVkKSAlIDEgKyAxKSAlIDE7XG4gICAgICBjb25zdCB4UG9zID0gZC54ICsgTWF0aC5zaW4odGhpcy50aW1lICogMC41ICsgZC5waGFzZSkgKiAwLjAxMjtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMTcsIDE3NywgOTUsICR7ZC5hbHBoYSAqICgwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMudGltZSAqIDEuNCArIGQucGhhc2UpKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeFBvcyAqIHcsIHlQb3MgKiBoLCBkLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gNC4gRXF1aWxpYnJpdW0gZXhwYW5zaW9uIHJpbmdcbiAgICBpZiAodGhpcy5wdWxzZVJpbmcgPiAwKSB7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IDEgLSB0aGlzLnB1bHNlUmluZztcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg1NiwgMjE3LCAxOTIsICR7dGhpcy5wdWxzZVJpbmcgKiAwLjY1fSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZ2VvbS5jeCwgZ2VvbS5waXZvdFksIDMyICsgcHJvZ3Jlc3MgKiAyMTAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNS4gRHJhdyBCYWxhbmNlIFNjYWxlIEZ1bGNydW1cbiAgICB0aGlzLmRyYXdGdWxjcnVtU3RhbmQoY3R4LCBnZW9tKTtcbiAgICB0aGlzLmRyYXdCZWFtQW5kUGFucyhjdHgsIGdlb20pO1xuXG4gICAgLy8gNi4gUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgIGlmIChwLnNoYXBlID09PSAnZGlhbW9uZCcpIHtcbiAgICAgICAgY3R4LnJvdGF0ZShNYXRoLlBJIC8gNCk7XG4gICAgICAgIGN0eC5maWxsUmVjdCgtcC5zaXplIC8gMiwgLXAuc2l6ZSAvIDIsIHAuc2l6ZSwgcC5zaXplKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBwLnNpemUgKiAwLjYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29tcGFzc0JhY2tkcm9wKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBjeDogbnVtYmVyLCBjeTogbnVtYmVyLCBtaW5EaW06IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgLy8gTWlycm9yIHZlcnRpY2FsIHJlZmxlY3Rpb24gYXhpc1xuICAgIGNvbnN0IGF4aXNHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIC1taW5EaW0gKiAwLjU1LCAwLCBtaW5EaW0gKiAwLjU1KTtcbiAgICBheGlzR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDIxNywgMTkyLCAwKScpO1xuICAgIGF4aXNHcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDIxNywgMTc3LCA5NSwgMC4yMiknKTtcbiAgICBheGlzR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDIxNywgMTkyLCAwKScpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGF4aXNHcmFkO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgLW1pbkRpbSAqIDAuNTUpO1xuICAgIGN0eC5saW5lVG8oMCwgbWluRGltICogMC41NSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIG1pcnJvciBzaGVlbiBkaWFnb25hbCBsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDMpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCBpID0gLTM7IGkgPD0gMzsgaSsrKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGkgKiA5MCAtIDE2MCwgLW1pbkRpbSAqIDAuNSk7XG4gICAgICBjdHgubGluZVRvKGkgKiA5MCArIDE2MCwgbWluRGltICogMC41KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBSb3RhdGluZyBvdXRlciBhc3Ryb2xhYmUgY29tcGFzcyByaW5nXG4gICAgY29uc3Qgb3V0ZXJSID0gTWF0aC5taW4obWluRGltICogMC40NCwgMzAwKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5yb3RhdGUodGhpcy50aW1lICogMC4wMzUpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIxNywgMTc3LCA5NSwgMC4xNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgb3V0ZXJSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjE3LCAxNzcsIDk1LCAwLjEpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCBvdXRlclIgKiAwLjg0LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRGVncmVlIHRpY2sgbWFya3NcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAqIE1hdGguUEkgKiAyKSAvIDM2O1xuICAgICAgY29uc3QgbWFqb3IgPSBpICUgOSA9PT0gMDtcbiAgICAgIGNvbnN0IHIxID0gb3V0ZXJSICogKG1ham9yID8gMC45MSA6IDAuOTUpO1xuICAgICAgY29uc3QgcjIgPSBvdXRlclI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBtYWpvciA/ICdyZ2JhKDI0NSwgMjE1LCAxNDIsIDAuMzQpJyA6ICdyZ2JhKDIxNywgMTc3LCA5NSwgMC4xNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IG1ham9yID8gMS44IDogMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oTWF0aC5jb3MoYSkgKiByMSwgTWF0aC5zaW4oYSkgKiByMSk7XG4gICAgICBjdHgubGluZVRvKE1hdGguY29zKGEpICogcjIsIE1hdGguc2luKGEpICogcjIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ291bnRlci1yb3RhdGluZyBpbm5lciBjb21wYXNzIHN0YXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5yb3RhdGUoLXRoaXMudGltZSAqIDAuMDI1KTtcbiAgICBjb25zdCBpbm5lclIgPSBvdXRlclIgKiAwLjUyO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAyMTcsIDE5MiwgMC4xMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIGlubmVyUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIDQtcG9pbnQgY29tcGFzcyByb3NlIGJlaGluZCBwaXZvdFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMTcsIDE3NywgOTUsIDAuMDYpJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY3R4LnJvdGF0ZShNYXRoLlBJIC8gMik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC1pbm5lclIgKiAwLjkyKTtcbiAgICAgIGN0eC5saW5lVG8oMTAsIC0xMCk7XG4gICAgICBjdHgubGluZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbygtMTAsIC0xMCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Z1bGNydW1TdGFuZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW9tOiBSZXR1cm5UeXBlPFNjYWxlQ2FudmFzWydnZXRTY2FsZUdlb21ldHJ5J10+XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIHBpdm90WSwgY2hhaW5MZW4gfSA9IGdlb207XG4gICAgY29uc3QgYmFzZVkgPSBwaXZvdFkgKyBjaGFpbkxlbiArIDM2O1xuXG4gICAgLy8gU29mdCBhbWJpZW50IGdsb3cgYmVoaW5kIHBpdm90IGJhc2VkIG9uIFNvbGRpZXIgdnMgU2NvdXRcbiAgICBjb25zdCBnbG93Q29sb3IgPVxuICAgICAgdGhpcy5lcXVpbGlicml1bUdsb3cgPiAwLjM1XG4gICAgICAgID8gYHJnYmEoNTYsIDIxNywgMTkyLCAkezAuMjQgKyB0aGlzLmVxdWlsaWJyaXVtR2xvdyAqIDAuMjV9KWBcbiAgICAgICAgOiB0aGlzLnN0YXRlLnNvbGRpZXJNZXRlciA+IHRoaXMuc3RhdGUuc2NvdXRNZXRlclxuICAgICAgICAgID8gJ3JnYmEoMjM5LCA5MSwgOTEsIDAuMiknXG4gICAgICAgICAgOiAncmdiYSg1NiwgMjE3LCAxOTIsIDAuMiknO1xuICAgIGNvbnN0IHBpdm90R2xvdyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgcGl2b3RZLCA0LCBjeCwgcGl2b3RZLCA4Nik7XG4gICAgcGl2b3RHbG93LmFkZENvbG9yU3RvcCgwLCBnbG93Q29sb3IpO1xuICAgIHBpdm90R2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwwLDAsMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gcGl2b3RHbG93O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBwaXZvdFksIDg2LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENlbnRyYWwgYnJhc3MgcGlsbGFyXG4gICAgY29uc3QgcGlsbGFyR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChjeCAtIDEwLCBwaXZvdFksIGN4ICsgMTAsIHBpdm90WSk7XG4gICAgcGlsbGFyR3JhZC5hZGRDb2xvclN0b3AoMCwgJyM3YzVkMjQnKTtcbiAgICBwaWxsYXJHcmFkLmFkZENvbG9yU3RvcCgwLjUsICcjZjJkMzg4Jyk7XG4gICAgcGlsbGFyR3JhZC5hZGRDb2xvclN0b3AoMSwgJyM3YzVkMjQnKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBwaWxsYXJHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4IC0gNSwgcGl2b3RZICsgMTIpO1xuICAgIGN0eC5saW5lVG8oY3ggKyA1LCBwaXZvdFkgKyAxMik7XG4gICAgY3R4LmxpbmVUbyhjeCArIDEyLCBiYXNlWSAtIDEyKTtcbiAgICBjdHgubGluZVRvKGN4IC0gMTIsIGJhc2VZIC0gMTIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gVHJpYW5ndWxhciBmdWxjcnVtIHByaXNtXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMTUyNTNmJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Q5YjE1Zic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIHBpdm90WSAtIDIpO1xuICAgIGN0eC5saW5lVG8oY3ggKyAyMiwgcGl2b3RZICsgMzQpO1xuICAgIGN0eC5saW5lVG8oY3ggLSAyMiwgcGl2b3RZICsgMzQpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFBlZGVzdGFsIGJhc2VcbiAgICBjdHguZmlsbFN0eWxlID0gcGlsbGFyR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChjeCAtIDY0LCBiYXNlWSAtIDEyLCAxMjgsIDEyLCA2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjQ0LCAyMTQsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBFcXVpbGlicml1bSBpbmRpY2F0b3IgbmVlZGxlIGF0IHRvcCBvZiBwaXZvdFxuICAgIGNvbnN0IG5lZWRsZUxlbiA9IDI4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgcGl2b3RZKTtcbiAgICAvLyBJZGVhbCB2ZXJ0aWNhbCBtYXJrZXJcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDIxNSwgMTQyLCAwLjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIC1uZWVkbGVMZW4gLSAxMCk7XG4gICAgY3R4LmxpbmVUbygwLCAtbmVlZGxlTGVuIC0gMyk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTW92aW5nIG5lZWRsZVxuICAgIGN0eC5yb3RhdGUodGhpcy5hbmdsZSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5zdGF0ZS5pc0JhbGFuY2VkID8gJyM2NGY0ZGMnIDogJyNmNWQ3OGUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgY3R4LmxpbmVUbygwLCAtbmVlZGxlTGVuKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB0aGlzLnN0YXRlLmlzQmFsYW5jZWQgPyAnIzY0ZjRkYycgOiAnI2Y1ZDc4ZSc7XG4gICAgY3R4LmFyYygwLCAtbmVlZGxlTGVuLCAzLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCZWFtQW5kUGFucyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW9tOiBSZXR1cm5UeXBlPFNjYWxlQ2FudmFzWydnZXRTY2FsZUdlb21ldHJ5J10+XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIHBpdm90WSwgaGFsZkJlYW0sIHBhbldpZHRoLCBsZWZ0SG9vaywgcmlnaHRIb29rLCBsZWZ0UGFuLCByaWdodFBhbiB9ID0gZ2VvbTtcblxuICAgIC8vIDEuIFN1c3BlbnNpb24gY2hhaW5zXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjE3LCAxNzcsIDk1LCAwLjcyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjb25zdCBkcmF3Q2hhaW5zID0gKGhvb2s6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSwgcGFuOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0pID0+IHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oaG9vay54LCBob29rLnkpO1xuICAgICAgY3R4LmxpbmVUbyhwYW4ueCAtIHBhbldpZHRoICogMC40NCwgcGFuLnkpO1xuICAgICAgY3R4Lm1vdmVUbyhob29rLngsIGhvb2sueSk7XG4gICAgICBjdHgubGluZVRvKHBhbi54ICsgcGFuV2lkdGggKiAwLjQ0LCBwYW4ueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfTtcbiAgICBkcmF3Q2hhaW5zKGxlZnRIb29rLCBsZWZ0UGFuKTtcbiAgICBkcmF3Q2hhaW5zKHJpZ2h0SG9vaywgcmlnaHRQYW4pO1xuXG4gICAgLy8gMi4gQmFsYW5jZSBCZWFtXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBwaXZvdFkpO1xuICAgIGN0eC5yb3RhdGUodGhpcy5hbmdsZSk7XG5cbiAgICBjb25zdCBiZWFtR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgtaGFsZkJlYW0sIC01LCBoYWxmQmVhbSwgNSk7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAsICcjOWI3NzMzJyk7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAuMjUsICcjZjJkMzg4Jyk7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyNkOWIxNWYnKTtcbiAgICBiZWFtR3JhZC5hZGRDb2xvclN0b3AoMC43NSwgJyNmMmQzODgnKTtcbiAgICBiZWFtR3JhZC5hZGRDb2xvclN0b3AoMSwgJyM5Yjc3MzMnKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBiZWFtR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCgtaGFsZkJlYW0gLSA2LCAtNC41LCAoaGFsZkJlYW0gKyA2KSAqIDIsIDksIDQuNSk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEVuZCBjYXBzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmMGM0JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygtaGFsZkJlYW0sIDAsIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5hcmMoaGFsZkJlYW0sIDAsIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDZW50cmFsIGNvbXBhc3MgamV3ZWxcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjFjMzEnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjVkNzhlJztcbiAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIDEzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gdGhpcy5zdGF0ZS5pc0JhbGFuY2VkID8gJyMzOGQ5YzAnIDogJyNlZjViNWInO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDMuIFBhbnMgKyBXZWlnaHQgVG9rZW5zICsgTGFiZWxzXG4gICAgdGhpcy5kcmF3UGFuKGN0eCwgbGVmdFBhbi54LCBsZWZ0UGFuLnksIHBhbldpZHRoLCAnbGVmdCcpO1xuICAgIHRoaXMuZHJhd1BhbihjdHgsIHJpZ2h0UGFuLngsIHJpZ2h0UGFuLnksIHBhbldpZHRoLCAncmlnaHQnKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBweDogbnVtYmVyLFxuICAgIHB5OiBudW1iZXIsXG4gICAgcGFuV2lkdGg6IG51bWJlcixcbiAgICBzaWRlOiAnbGVmdCcgfCAncmlnaHQnXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGlzTGVmdCA9IHNpZGUgPT09ICdsZWZ0JztcbiAgICBjb25zdCBhY2NlbnQgPSBpc0xlZnRcbiAgICAgID8gdGhpcy5zdGF0ZS5pc0JhbGFuY2VkXG4gICAgICAgID8gJyMzOGQ5YzAnXG4gICAgICAgIDogJyNlZjViNWInXG4gICAgICA6ICcjMzhkOWMwJztcblxuICAgIC8vIFBhbiB0b2tlbnMgc3RhY2tlZCBjbGVhbmx5IG9uIHRoZSBkaXNoXG4gICAgY29uc3QgdG9rZW5zID0gdGhpcy5zdGF0ZS50b2tlbnMuZmlsdGVyKCh0KSA9PiB0LnNpZGUgPT09IHNpZGUpO1xuICAgIGNvbnN0IGNvbHMgPSBNYXRoLm1pbigzLCBNYXRoLm1heCgxLCB0b2tlbnMubGVuZ3RoKSk7XG4gICAgdG9rZW5zLmZvckVhY2goKHRvaywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjb2wgPSBpZHggJSBjb2xzO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpZHggLyBjb2xzKTtcbiAgICAgIGNvbnN0IHNwYWNpbmcgPSAyMjtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IHB4IC0gKChjb2xzIC0gMSkgKiBzcGFjaW5nKSAvIDI7XG4gICAgICBjb25zdCB0eCA9IHN0YXJ0WCArIGNvbCAqIHNwYWNpbmc7XG4gICAgICBjb25zdCB0eSA9IHB5IC0gMTEgLSByb3cgKiAxNztcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUodHgsIHR5KTtcbiAgICAgIGlmICh0b2sua2luZCA9PT0gJ3JhdGlvbmFsaXphdGlvbicgfHwgdG9rLmtpbmQgPT09ICdzdW5rJykge1xuICAgICAgICAvLyBKYWdnZWQgY3JpbXNvbi1hbWJlciByYXRpb25hbGl6YXRpb24gd2VpZ2h0XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSB0b2sua2luZCA9PT0gJ3N1bmsnID8gJyNjOTNjM2MnIDogJyNlZjZiNWInO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZDFjMic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAtOSk7XG4gICAgICAgIGN0eC5saW5lVG8oOSwgLTIpO1xuICAgICAgICBjdHgubGluZVRvKDYsIDcpO1xuICAgICAgICBjdHgubGluZVRvKC02LCA3KTtcbiAgICAgICAgY3R4LmxpbmVUbygtOSwgLTIpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSBpZiAodG9rLmtpbmQgPT09ICdmYWN0Jykge1xuICAgICAgICAvLyBXYXJtIGJyYXNzIHNxdWFyZSBmYWN0IHRva2VuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Q5YjE1Zic7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmM2NmJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgucm91bmRSZWN0KC03LCAtNywgMTQsIDE0LCAzKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gR2xvd2luZyBjeWFuLXRlYWwgU2NvdXQvRXZpZGVuY2UgY3J5c3RhbFxuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMzOGQ5YzAnO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2M4ZmZmNSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjM7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAtMTApO1xuICAgICAgICBjdHgubGluZVRvKDgsIDApO1xuICAgICAgICBjdHgubGluZVRvKDAsIDgpO1xuICAgICAgICBjdHgubGluZVRvKC04LCAwKTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQnJhc3MgcGFuIGRpc2hcbiAgICBjb25zdCBkaXNoR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChweCAtIHBhbldpZHRoICogMC41LCBweSwgcHggKyBwYW5XaWR0aCAqIDAuNSwgcHkpO1xuICAgIGRpc2hHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzhkNmEyOScpO1xuICAgIGRpc2hHcmFkLmFkZENvbG9yU3RvcCgwLjUsICcjZjVkNzhlJyk7XG4gICAgZGlzaEdyYWQuYWRkQ29sb3JTdG9wKDEsICcjOGQ2YTI5Jyk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gZGlzaEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocHggLSBwYW5XaWR0aCAqIDAuNSwgcHkpO1xuICAgIGN0eC5saW5lVG8ocHggKyBwYW5XaWR0aCAqIDAuNSwgcHkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHB4LCBweSArIDE4LCBweCAtIHBhbldpZHRoICogMC41LCBweSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTdWJ0bGUgbmVvbiByaW0gZ2xvdyB1bmRlciBwYW5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhweCAtIHBhbldpZHRoICogMC40OCwgcHkgKyAxKTtcbiAgICBjdHgubGluZVRvKHB4ICsgcGFuV2lkdGggKiAwLjQ4LCBweSArIDEpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIExhYmVscyB1bmRlciBwYW5zIChvbmx5IGR1cmluZyBwbGF5aW5nIG1vZGUgdG8gYXZvaWQgY2x1dHRlcmluZyBUaXRsZSlcbiAgICBpZiAodGhpcy5zdGF0ZS5tb2RlID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IGxhYmVsID0gaXNMZWZ0ID8gdGhpcy5zdGF0ZS5sZWZ0TGFiZWwgOiB0aGlzLnN0YXRlLnJpZ2h0TGFiZWw7XG4gICAgICBjb25zdCBzdWIgPSBpc0xlZnQgPyB0aGlzLnN0YXRlLmxlZnRTdWJ0ZXh0IDogdGhpcy5zdGF0ZS5yaWdodFN1YnRleHQ7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBWYXJlbGFCb2R5LCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0xlZnQgJiYgIXRoaXMuc3RhdGUuaXNCYWxhbmNlZCA/ICcjZmZiNGI0JyA6ICcjOWZmN2U4JztcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcHgsIHB5ICsgMjYpO1xuXG4gICAgICBpZiAoc3ViICYmIHRoaXMud2lkdGggPj0gNTIwKSB7XG4gICAgICAgIGN0eC5mb250ID0gJzQwMCAxMnB4IFZhcmVsYUJvZHksIHNhbnMtc2VyaWYnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjI2LCAyMzYsIDI0OCwgMC44NSknO1xuICAgICAgICBjb25zdCBjbGlwcGVkID0gc3ViLmxlbmd0aCA+IDM0ID8gc3ViLnNsaWNlKDAsIDMzKSArICdcdTIwMjYnIDogc3ViO1xuICAgICAgICBjdHguZmlsbFRleHQoY2xpcHBlZCwgcHgsIHB5ICsgNDMpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR0xPU1NBUlksIFNDRU5BUklPUyB9IGZyb20gJy4vc2NlbmFyaW9zJztcbmltcG9ydCB7IFNjYWxlQ2FudmFzIH0gZnJvbSAnLi9zY2FsZUNhbnZhcyc7XG5pbXBvcnQge1xuICBDb25jZXB0SWQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTYXZlRGF0YSxcbiAgU2NhbGVUb2tlbixcbiAgU2NlbmFyaW9EYXRhLFxuICBTY2VuYXJpb1BoYXNlLFxuICBTY3JlZW5Nb2RlXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGNvbXBsZXRlZElkczogW10sXG4gIHVubG9ja2VkQ29uY2VwdHM6IFtdXG59O1xuXG5jbGFzcyBTY291dHNGdWxjcnVtR2FtZSB7XG4gIHByaXZhdGUgc2NhbGU6IFNjYWxlQ2FudmFzO1xuICBwcml2YXRlIHVpUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgIHNmeFZvbHVtZTogMC43LFxuICAgIG11dGVTdG9yYWdlS2V5OiAnc2NvdXRzX2Z1bGNydW1fbXV0ZWQnXG4gIH0pO1xuICBwcml2YXRlIGF1ZGlvTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcblxuICAvLyBQbGF5ZXIgJiBwcm9ncmVzc2lvbiBzdGF0ZVxuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHNjZW5hcmlvSW5kZXggPSAwO1xuICBwcml2YXRlIHBoYXNlOiBTY2VuYXJpb1BoYXNlID0gJ3JhdGlvbmFsaXphdGlvbnMnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgc29sZGllck1ldGVyID0gNzU7XG4gIHByaXZhdGUgc2NvdXRNZXRlciA9IDE1O1xuICBwcml2YXRlIHRvdGFsUmF0aW9uYWxpemF0aW9uc0NsZWFyZWQgPSAwO1xuICBwcml2YXRlIHRvdGFsU2NvdXRVcGRhdGVzID0gMDtcbiAgcHJpdmF0ZSBzY2VuYXJpb0NsZWFyZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgc2NlbmFyaW9NaXN0YWtlcyA9IDA7XG4gIHByaXZhdGUgaXNCYWxhbmNlZCA9IGZhbHNlO1xuXG4gIC8vIFBlci1zY2VuYXJpbyBpbnRlcmFjdGl2ZSBzdGF0ZVxuICBwcml2YXRlIGNsZWFyZWRUaG91Z2h0SWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUga2VwdEZhY3RJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBzcGxpdHRlclNvcnRlZCA9IG5ldyBNYXA8c3RyaW5nLCAnaWRlbnRpdHknIHwgJ2h5cG90aGVzaXMnPigpO1xuICBwcml2YXRlIGV2aWRlbmNlTG9nZ2VkID0gbmV3IE1hcDxzdHJpbmcsICdzdXBwb3J0cycgfCAnY2hhbGxlbmdlcyc+KCk7XG4gIHByaXZhdGUgbWlycm9yRmxpcHBlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIG1hdHJpeFN1bmtGaWx0ZXJlZCA9IGZhbHNlO1xuICBwcml2YXRlIG1hdHJpeFZlcmlmaWVkUm93cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIC8vIEZlZWRiYWNrICYgbW9kYWxzXG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJyc7XG4gIHByaXZhdGUgZmVlZGJhY2tUb25lOiAnc2NvdXQnIHwgJ3NvbGRpZXInIHwgJ2luZm8nID0gJ2luZm8nO1xuICBwcml2YXRlIGNvbmNlcHRRdWV1ZTogQ29uY2VwdElkW10gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVDb25jZXB0OiBDb25jZXB0SWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmaWVsZEd1aWRlT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIHNlZW5Db25jZXB0c1RoaXNTZXNzaW9uID0gbmV3IFNldDxDb25jZXB0SWQ+KCk7XG5cbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZnVsY3J1bS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gICAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgICBpZiAoIWNhbnZhcyB8fCAhdWlSb290KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2Z1bGNydW0tY2FudmFzIG9yICN1aS1yb290Jyk7XG4gICAgfVxuICAgIHRoaXMudWlSb290ID0gdWlSb290O1xuICAgIHRoaXMuc2NhbGUgPSBuZXcgU2NhbGVDYW52YXMoY2FudmFzKTtcblxuICAgIHRoaXMuaW5pdEF1ZGlvKCk7XG4gICAgdGhpcy5pbml0U3RvcmFnZSgpO1xuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3luY1NjYWxlVmlzdWFscygpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBpbml0QXVkaW8oKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc2NvdXRfbWlycm9yLm1wMycsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgICBjbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfY2xlYXIud2F2JyxcbiAgICAgICAgc2NhbGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NjYWxlLndhdicsXG4gICAgICAgIHNvbGRpZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3NvbGRpZXIud2F2JyxcbiAgICAgICAgd2luOiAnYXNzZXRzL2F1ZGlvL3NmeF9zY291dF93aW4ud2F2JyxcbiAgICAgICAgcG9wdXA6ICdhc3NldHMvYXVkaW8vc2Z4X3BvcHVwLndhdidcbiAgICAgIH0pO1xuICAgICAgdGhpcy5hdWRpb0xvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmF1ZGlvTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1bmxvY2tBbmRQbGF5QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYXVkaW9Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheVNmeChrZXk6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hdWRpb0xvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHsgdm9sdW1lOiAwLjcyLCBtaW5HYXBNczogNDUgfSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXRTdG9yYWdlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdzYXZlX3Nsb3RfMScsIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAobG9hZGVkICYmIHR5cGVvZiBsb2FkZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdFNjb3JlKSA/IGxvYWRlZC5iZXN0U2NvcmUgOiAwLFxuICAgICAgICAgIGNvbXBsZXRlZElkczogQXJyYXkuaXNBcnJheShsb2FkZWQuY29tcGxldGVkSWRzKSA/IFsuLi5sb2FkZWQuY29tcGxldGVkSWRzXSA6IFtdLFxuICAgICAgICAgIHVubG9ja2VkQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLnVubG9ja2VkQ29uY2VwdHMpXG4gICAgICAgICAgICA/IFsuLi5sb2FkZWQudW5sb2NrZWRDb25jZXB0c11cbiAgICAgICAgICAgIDogW11cbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHtcbiAgICAgICAgc2F2ZV9zbG90XzE6IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSxcbiAgICAgICAgaGlnaF9zY29yZTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpXG4gICAgICB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcbiAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNhZmUgZmFsbGJhY2sgdG8gZGVmYXVsdCBzYXZlXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBiZXN0U2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIGNvbXBsZXRlZElkczogWy4uLnRoaXMuc2F2ZURhdGEuY29tcGxldGVkSWRzXSxcbiAgICAgIHVubG9ja2VkQ29uY2VwdHM6IFsuLi50aGlzLnNhdmVEYXRhLnVubG9ja2VkQ29uY2VwdHNdXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFByb2dyZXNzKCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZURhdGEgPSB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCk7XG4gICAgc2F2ZVN0YXRlKCdzYXZlX3Nsb3RfMScsIHRoaXMuc2F2ZURhdGEpLmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdTZXNzaW9uKDApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0ICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmRpc21pc3NBY3RpdmVDb25jZXB0KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZpZWxkR3VpZGVPcGVuICYmIGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmZpZWxkR3VpZGVPcGVuID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudFNjZW5hcmlvKCk6IFNjZW5hcmlvRGF0YSB7XG4gICAgcmV0dXJuIFNDRU5BUklPU1tNYXRoLm1heCgwLCBNYXRoLm1pbih0aGlzLnNjZW5hcmlvSW5kZXgsIFNDRU5BUklPUy5sZW5ndGggLSAxKSldO1xuICB9XG5cbiAgcHJpdmF0ZSBxdWV1ZUNvbmNlcHRzKGlkczogQ29uY2VwdElkW10pOiB2b2lkIHtcbiAgICBsZXQgYWRkZWQgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIGlkcykge1xuICAgICAgaWYgKCF0aGlzLnNhdmVEYXRhLnVubG9ja2VkQ29uY2VwdHMuaW5jbHVkZXMoaWQpKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEudW5sb2NrZWRDb25jZXB0cy5wdXNoKGlkKTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5zZWVuQ29uY2VwdHNUaGlzU2Vzc2lvbi5oYXMoaWQpKSB7XG4gICAgICAgIHRoaXMuc2VlbkNvbmNlcHRzVGhpc1Nlc3Npb24uYWRkKGlkKTtcbiAgICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaChpZCk7XG4gICAgICAgIGFkZGVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGFkZGVkICYmICF0aGlzLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgIHRoaXMucG9wTmV4dENvbmNlcHQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvcE5leHRDb25jZXB0KCk6IHZvaWQge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpID8/IG51bGw7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbmV4dDtcbiAgICBpZiAobmV4dCkge1xuICAgICAgdGhpcy5wbGF5U2Z4KCdwb3B1cCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZGlzbWlzc0FjdGl2ZUNvbmNlcHQoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMucG9wTmV4dENvbmNlcHQoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TmV3U2Vzc2lvbihzdGFydEluZGV4ID0gMCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQW5kUGxheUJnbSgpO1xuICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnRvdGFsUmF0aW9uYWxpemF0aW9uc0NsZWFyZWQgPSAwO1xuICAgIHRoaXMudG90YWxTY291dFVwZGF0ZXMgPSAwO1xuICAgIHRoaXMubG9hZFNjZW5hcmlvKHN0YXJ0SW5kZXgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkU2NlbmFyaW8oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2NlbmFyaW9JbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGluZGV4LCBTQ0VOQVJJT1MubGVuZ3RoIC0gMSkpO1xuICAgIGNvbnN0IHNjID0gdGhpcy5nZXRDdXJyZW50U2NlbmFyaW8oKTtcblxuICAgIHRoaXMucGhhc2UgPSAncmF0aW9uYWxpemF0aW9ucyc7XG4gICAgdGhpcy5zb2xkaWVyTWV0ZXIgPSBzYy5pc1R1dG9yaWFsID8gNjggOiA3ODtcbiAgICB0aGlzLnNjb3V0TWV0ZXIgPSBzYy5pc1R1dG9yaWFsID8gMjIgOiAxNjtcbiAgICB0aGlzLnNjZW5hcmlvQ2xlYXJlZENvdW50ID0gMDtcbiAgICB0aGlzLnNjZW5hcmlvTWlzdGFrZXMgPSAwO1xuICAgIHRoaXMuaXNCYWxhbmNlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy5jbGVhcmVkVGhvdWdodElkcy5jbGVhcigpO1xuICAgIHRoaXMua2VwdEZhY3RJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnNwbGl0dGVyU29ydGVkLmNsZWFyKCk7XG4gICAgdGhpcy5ldmlkZW5jZUxvZ2dlZC5jbGVhcigpO1xuICAgIHRoaXMubWlycm9yRmxpcHBlZC5jbGVhcigpO1xuICAgIHRoaXMubWF0cml4U3Vua0ZpbHRlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5tYXRyaXhWZXJpZmllZFJvd3MuY2xlYXIoKTtcblxuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gc2MuaXNUdXRvcmlhbFxuICAgICAgPyAnU3RlcCAxOiBMb29rIGF0IHRoZSBzY2FsZSB0aWx0aW5nIGxlZnQhIFRhcCBvciBkcmFnIHRoZSByYXRpb25hbGl6YXRpb24gZXhjdXNlcyBiZWxvdyB0byBjbGVhciB0aGVtIG9mZiB0aGUgQmVsaWVmIHBhbi4nXG4gICAgICA6ICdTcG90IHRoZSByYXRpb25hbGl6YXRpb24gZXhjdXNlcyB3ZWlnaGluZyBkb3duIHRoZSBsZWZ0IHBhbi4gVGFwIChvciBzd2lwZSkgZXhjdXNlcyB0byBjbGVhciB0aGVtXHUyMDE0bGVhdmUgcmVhbCBmYWN0cyBhbG9uZSEnO1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ2luZm8nO1xuXG4gICAgdGhpcy5xdWV1ZUNvbmNlcHRzKHNjLmludHJvQ29uY2VwdElkcyk7XG4gICAgdGhpcy5zeW5jU2NhbGVWaXN1YWxzKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUaG91Z2h0Q2xpY2sodGhvdWdodElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICBjb25zdCBzYyA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgY29uc3QgaXRlbSA9IHNjLnRob3VnaHRzLmZpbmQoKHQpID0+IHQuaWQgPT09IHRob3VnaHRJZCk7XG4gICAgaWYgKCFpdGVtIHx8IHRoaXMuY2xlYXJlZFRob3VnaHRJZHMuaGFzKHRob3VnaHRJZCkpIHJldHVybjtcblxuICAgIGlmIChpdGVtLmlzUmF0aW9uYWxpemF0aW9uKSB7XG4gICAgICB0aGlzLmNsZWFyZWRUaG91Z2h0SWRzLmFkZCh0aG91Z2h0SWQpO1xuICAgICAgdGhpcy5zY2VuYXJpb0NsZWFyZWRDb3VudCsrO1xuICAgICAgdGhpcy50b3RhbFJhdGlvbmFsaXphdGlvbnNDbGVhcmVkKys7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuc29sZGllck1ldGVyID0gTWF0aC5tYXgoMTIsIHRoaXMuc29sZGllck1ldGVyIC0gMjApO1xuICAgICAgdGhpcy5zY291dE1ldGVyID0gTWF0aC5taW4oOTIsIHRoaXMuc2NvdXRNZXRlciArIDE4KTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gaXRlbS5mZWVkYmFjaztcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3Njb3V0JztcblxuICAgICAgdGhpcy5wbGF5U2Z4KCdjbGVhcicpO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdzY2FsZScpO1xuICAgICAgdGhpcy5zY2FsZS50cmlnZ2VyQ2xlYXJCdXJzdCgnbGVmdCcsICcjMzhkOWMwJyk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcblxuICAgICAgLy8gQ2hlY2sgaWYgYWxsIHJhdGlvbmFsaXphdGlvbnMgYXJlIGNsZWFyZWRcbiAgICAgIGNvbnN0IHJlbWFpbmluZyA9IHNjLnRob3VnaHRzLmZpbHRlcihcbiAgICAgICAgKHQpID0+IHQuaXNSYXRpb25hbGl6YXRpb24gJiYgIXRoaXMuY2xlYXJlZFRob3VnaHRJZHMuaGFzKHQuaWQpXG4gICAgICApO1xuICAgICAgaWYgKHJlbWFpbmluZy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgaWYgKHNjLnRvb2wudHlwZSAhPT0gJ25vbmUnKSB7XG4gICAgICAgICAgdGhpcy5waGFzZSA9ICd0b29sJztcbiAgICAgICAgICB0aGlzLnF1ZXVlQ29uY2VwdHMoW3NjLnRvb2wuY29uY2VwdElkXSk7XG4gICAgICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgQWxsIGV4Y3VzZXMgY2xlYXJlZCEgTm93IHVzZSB0aGUgJHtzYy50b29sLnRpdGxlLnJlcGxhY2UoJ1Rvb2w6ICcsICcnKX0gdG8gZXhhbWluZSB0aGUgZmFjdHMgY2xlYXJseS5gO1xuICAgICAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3Njb3V0JztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnBoYXNlID0gJ2NvbmNsdXNpb24nO1xuICAgICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID1cbiAgICAgICAgICAgICdBbGwgZXhjdXNlcyBjbGVhcmVkISBOb3cgY2hvb3NlIHRoZSBob25lc3QgU2NvdXQgY29uY2x1c2lvbiB0byBiYWxhbmNlIHRoZSBGdWxjcnVtLic7XG4gICAgICAgICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnc2NvdXQnO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMua2VwdEZhY3RJZHMuYWRkKHRob3VnaHRJZCk7XG4gICAgICB0aGlzLnNjZW5hcmlvTWlzdGFrZXMrKztcbiAgICAgIHRoaXMuc29sZGllck1ldGVyID0gTWF0aC5taW4oOTUsIHRoaXMuc29sZGllck1ldGVyICsgNik7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGl0ZW0uZmVlZGJhY2s7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICdzb2xkaWVyJztcbiAgICAgIHRoaXMucGxheVNmeCgnc29sZGllcicpO1xuICAgICAgdGhpcy5zY2FsZS50cmlnZ2VyU29sZGllclNoYWtlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jU2NhbGVWaXN1YWxzKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTcGxpdHRlckNob2ljZShjYXJkSWQ6IHN0cmluZywgYnVja2V0OiAnaWRlbnRpdHknIHwgJ2h5cG90aGVzaXMnKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgY29uc3Qgc2MgPSB0aGlzLmdldEN1cnJlbnRTY2VuYXJpbygpO1xuICAgIGlmIChzYy50b29sLnR5cGUgIT09ICdpZGVudGl0eV9zcGxpdHRlcicpIHJldHVybjtcbiAgICBjb25zdCBjYXJkID0gc2MudG9vbC5jYXJkcy5maW5kKChjKSA9PiBjLmlkID09PSBjYXJkSWQpO1xuICAgIGlmICghY2FyZCB8fCB0aGlzLnNwbGl0dGVyU29ydGVkLmhhcyhjYXJkSWQpKSByZXR1cm47XG5cbiAgICBpZiAoY2FyZC5jb3JyZWN0QnVja2V0ID09PSBidWNrZXQpIHtcbiAgICAgIHRoaXMuc3BsaXR0ZXJTb3J0ZWQuc2V0KGNhcmRJZCwgYnVja2V0KTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gODA7XG4gICAgICB0aGlzLnNvbGRpZXJNZXRlciA9IE1hdGgubWF4KDgsIHRoaXMuc29sZGllck1ldGVyIC0gMTApO1xuICAgICAgdGhpcy5zY291dE1ldGVyID0gTWF0aC5taW4oOTQsIHRoaXMuc2NvdXRNZXRlciArIDEwKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gY2FyZC5mZWVkYmFjaztcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3Njb3V0JztcbiAgICAgIHRoaXMucGxheVNmeCgnY2xlYXInKTtcbiAgICAgIHRoaXMuc2NhbGUudHJpZ2dlckNsZWFyQnVyc3QoJ3JpZ2h0JywgJyMzOGQ5YzAnKTtcblxuICAgICAgaWYgKHRoaXMuc3BsaXR0ZXJTb3J0ZWQuc2l6ZSA9PT0gc2MudG9vbC5jYXJkcy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5waGFzZSA9ICdjb25jbHVzaW9uJztcbiAgICAgICAgdGhpcy5mZWVkYmFja1RleHQgPVxuICAgICAgICAgICdJZGVudGl0eSBzZXBhcmF0ZWQgZnJvbSBIeXBvdGhlc2lzISBOb3cgcGljayB0aGUgZnV0dXJlLWZvY3VzZWQgU2NvdXQgY29uY2x1c2lvbi4nO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjZW5hcmlvTWlzdGFrZXMrKztcbiAgICAgIHRoaXMuc29sZGllck1ldGVyID0gTWF0aC5taW4oOTUsIHRoaXMuc29sZGllck1ldGVyICsgNSk7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9XG4gICAgICAgIGJ1Y2tldCA9PT0gJ2lkZW50aXR5J1xuICAgICAgICAgID8gJ0xvb2sgY2xvc2VseTogY2FuIHdlIHRlc3QgYW5kIGNoYW5nZSB0aGF0IHNwZWNpZmljIHBsYW4/IFRoYXQgbWFrZXMgaXQgYSBIeXBvdGhlc2lzISdcbiAgICAgICAgICA6ICdXYWl0XHUyMDE0dGhhdCBzdGF0ZW1lbnQgaXMgYWJvdXQgeW91ciBjb3JlIGNoYXJhY3RlciBhcyBhIHBlcnNvbiwgd2hpY2ggaXMgeW91ciBJZGVudGl0eSEnO1xuICAgICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnc29sZGllcic7XG4gICAgICB0aGlzLnBsYXlTZngoJ3NvbGRpZXInKTtcbiAgICAgIHRoaXMuc2NhbGUudHJpZ2dlclNvbGRpZXJTaGFrZSgpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1NjYWxlVmlzdWFscygpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRXZpZGVuY2VWZXJkaWN0KHRyaWFsSWQ6IHN0cmluZywgdmVyZGljdDogJ3N1cHBvcnRzJyB8ICdjaGFsbGVuZ2VzJyk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQW5kUGxheUJnbSgpO1xuICAgIGNvbnN0IHNjID0gdGhpcy5nZXRDdXJyZW50U2NlbmFyaW8oKTtcbiAgICBpZiAoc2MudG9vbC50eXBlICE9PSAnZXZpZGVuY2VfbG9nJykgcmV0dXJuO1xuICAgIGNvbnN0IHRyaWFsID0gc2MudG9vbC50cmlhbHMuZmluZCgodCkgPT4gdC5pZCA9PT0gdHJpYWxJZCk7XG4gICAgaWYgKCF0cmlhbCB8fCB0aGlzLmV2aWRlbmNlTG9nZ2VkLmhhcyh0cmlhbElkKSkgcmV0dXJuO1xuXG4gICAgaWYgKHRyaWFsLmNvcnJlY3RWZXJkaWN0ID09PSB2ZXJkaWN0KSB7XG4gICAgICB0aGlzLmV2aWRlbmNlTG9nZ2VkLnNldCh0cmlhbElkLCB2ZXJkaWN0KTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNzU7XG4gICAgICB0aGlzLnNvbGRpZXJNZXRlciA9IE1hdGgubWF4KDgsIHRoaXMuc29sZGllck1ldGVyIC0gOCk7XG4gICAgICB0aGlzLnNjb3V0TWV0ZXIgPSBNYXRoLm1pbig5NCwgdGhpcy5zY291dE1ldGVyICsgOSk7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IHRyaWFsLmZlZWRiYWNrO1xuICAgICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnc2NvdXQnO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdjbGVhcicpO1xuICAgICAgdGhpcy5zY2FsZS50cmlnZ2VyQ2xlYXJCdXJzdCgncmlnaHQnLCAnIzM4ZDljMCcpO1xuXG4gICAgICBpZiAodGhpcy5ldmlkZW5jZUxvZ2dlZC5zaXplID09PSBzYy50b29sLnRyaWFscy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5waGFzZSA9ICdjb25jbHVzaW9uJztcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY2VuYXJpb01pc3Rha2VzKys7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9XG4gICAgICAgICdDaGVjayB0aGUgY20gbnVtYmVycyBhZ2FpbiEgQ29tcGFyZSBNdXNpYyBoZWlnaHQgdnMuIFNpbGVudCBoZWlnaHQgb2JqZWN0aXZlbHkuJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3NvbGRpZXInO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdzb2xkaWVyJyk7XG4gICAgICB0aGlzLnNjYWxlLnRyaWdnZXJTb2xkaWVyU2hha2UoKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNTY2FsZVZpc3VhbHMoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZU1pcnJvckZsaXAocGFpcklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICBjb25zdCBzYyA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgaWYgKHNjLnRvb2wudHlwZSAhPT0gJ3BlcnNwZWN0aXZlX21pcnJvcicpIHJldHVybjtcbiAgICBpZiAodGhpcy5taXJyb3JGbGlwcGVkLmhhcyhwYWlySWQpKSByZXR1cm47XG5cbiAgICB0aGlzLm1pcnJvckZsaXBwZWQuYWRkKHBhaXJJZCk7XG4gICAgdGhpcy5zY29yZSArPSA4MDtcbiAgICB0aGlzLnNvbGRpZXJNZXRlciA9IE1hdGgubWF4KDgsIHRoaXMuc29sZGllck1ldGVyIC0gMTApO1xuICAgIHRoaXMuc2NvdXRNZXRlciA9IE1hdGgubWluKDk0LCB0aGlzLnNjb3V0TWV0ZXIgKyAxMCk7XG4gICAgdGhpcy5mZWVkYmFja1RleHQgPSAnUGVyc3BlY3RpdmUgc2hpZnRlZCEgU2VlaW5nIGZlZWRiYWNrIGFzIHRlYW13b3JrIGxvd2VycyBlZ28gZGVmZW5zZS4nO1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3Njb3V0JztcbiAgICB0aGlzLnBsYXlTZngoJ2NsZWFyJyk7XG4gICAgdGhpcy5zY2FsZS50cmlnZ2VyQ2xlYXJCdXJzdCgncmlnaHQnLCAnIzM4ZDljMCcpO1xuXG4gICAgaWYgKHRoaXMubWlycm9yRmxpcHBlZC5zaXplID09PSBzYy50b29sLnBhaXJzLmxlbmd0aCkge1xuICAgICAgdGhpcy5waGFzZSA9ICdjb25jbHVzaW9uJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID1cbiAgICAgICAgJ1lvdXIgUGVyc3BlY3RpdmUgTWlycm9yIGlzIGNyeXN0YWwgY2xlYXIhIE5vdyBjaG9vc2UgaG93IHRvIHJlc3BvbmQgdG8gTWF5YS4nO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1NjYWxlVmlzdWFscygpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTWF0cml4RmlsdGVyU3VuaygpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICBpZiAodGhpcy5tYXRyaXhTdW5rRmlsdGVyZWQpIHJldHVybjtcbiAgICB0aGlzLm1hdHJpeFN1bmtGaWx0ZXJlZCA9IHRydWU7XG4gICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgdGhpcy5zb2xkaWVyTWV0ZXIgPSBNYXRoLm1heCgxMCwgdGhpcy5zb2xkaWVyTWV0ZXIgLSAxMik7XG4gICAgdGhpcy5zY291dE1ldGVyID0gTWF0aC5taW4oOTAsIHRoaXMuc2NvdXRNZXRlciArIDEwKTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9XG4gICAgICAnU3VuayBDb3N0cyBmaWx0ZXJlZCBvdXQhIE5vdyB2ZXJpZnkgZWFjaCBmb3J3YXJkLWxvb2tpbmcgcm93IGJlbG93IHRvIGNhbGN1bGF0ZSB0cnVlIEZ1dHVyZSBWYWx1ZS4nO1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3Njb3V0JztcbiAgICB0aGlzLnBsYXlTZngoJ2NsZWFyJyk7XG4gICAgdGhpcy5zY2FsZS50cmlnZ2VyQ2xlYXJCdXJzdCgnbGVmdCcsICcjZjVkNzhlJyk7XG4gICAgdGhpcy5zeW5jU2NhbGVWaXN1YWxzKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVNYXRyaXhWZXJpZnlSb3cocm93SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQW5kUGxheUJnbSgpO1xuICAgIGNvbnN0IHNjID0gdGhpcy5nZXRDdXJyZW50U2NlbmFyaW8oKTtcbiAgICBpZiAoc2MudG9vbC50eXBlICE9PSAnZnV0dXJlX21hdHJpeCcpIHJldHVybjtcblxuICAgIGlmICghdGhpcy5tYXRyaXhTdW5rRmlsdGVyZWQpIHtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gJ0ZpcnN0IGNsaWNrIHRoZSBTdW5rIENvc3QgYmFubmVyIGFib3ZlIHRvIGZpbHRlciBvdXQgcGFzdCBzcGVuZGluZyEnO1xuICAgICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnaW5mbyc7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubWF0cml4VmVyaWZpZWRSb3dzLmhhcyhyb3dJZCkpIHJldHVybjtcbiAgICB0aGlzLm1hdHJpeFZlcmlmaWVkUm93cy5hZGQocm93SWQpO1xuICAgIHRoaXMuc2NvcmUgKz0gNjU7XG4gICAgdGhpcy5zY291dE1ldGVyID0gTWF0aC5taW4oOTUsIHRoaXMuc2NvdXRNZXRlciArIDgpO1xuICAgIHRoaXMuc29sZGllck1ldGVyID0gTWF0aC5tYXgoNiwgdGhpcy5zb2xkaWVyTWV0ZXIgLSA2KTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICdGdXR1cmUtdmFsdWUgcm93IHZlcmlmaWVkIGFuZCBhZGRlZCB0byB0aGUgcmlnaHQgcGFuISc7XG4gICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnc2NvdXQnO1xuICAgIHRoaXMucGxheVNmeCgnY2xlYXInKTtcbiAgICB0aGlzLnNjYWxlLnRyaWdnZXJDbGVhckJ1cnN0KCdyaWdodCcsICcjMzhkOWMwJyk7XG5cbiAgICBpZiAodGhpcy5tYXRyaXhWZXJpZmllZFJvd3Muc2l6ZSA9PT0gc2MudG9vbC5yb3dzLmxlbmd0aCkge1xuICAgICAgdGhpcy5waGFzZSA9ICdjb25jbHVzaW9uJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID1cbiAgICAgICAgJ0Z1dHVyZS1WYWx1ZSBNYXRyaXggY29tcGxldGUgKFRyYWNrICsgQXJ0OiAxOSB2cy4gWWVhciA0IFNvY2NlcjogNykuIE1ha2UgeW91ciBob25lc3QgU2NvdXQgY2hvaWNlISc7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jU2NhbGVWaXN1YWxzKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb25jbHVzaW9uQ2hvaWNlKGNob2ljZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICBjb25zdCBzYyA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgY29uc3Qgb3B0ID0gc2MuY29uY2x1c2lvbnMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2hvaWNlSWQpO1xuICAgIGlmICghb3B0KSByZXR1cm47XG5cbiAgICBpZiAob3B0LmlzU2NvdXRDaG9pY2UpIHtcbiAgICAgIHRoaXMuaXNCYWxhbmNlZCA9IHRydWU7XG4gICAgICB0aGlzLnRvdGFsU2NvdXRVcGRhdGVzKys7XG4gICAgICBjb25zdCBjbGVhbkJvbnVzID0gdGhpcy5zY2VuYXJpb01pc3Rha2VzID09PSAwID8gMTUwIDogNzU7XG4gICAgICB0aGlzLnNjb3JlICs9IDIwMCArIGNsZWFuQm9udXM7XG4gICAgICB0aGlzLnNvbGRpZXJNZXRlciA9IDQ7XG4gICAgICB0aGlzLnNjb3V0TWV0ZXIgPSAxMDA7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IG9wdC5mZWVkYmFjaztcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3Njb3V0JztcblxuICAgICAgaWYgKCF0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZElkcy5pbmNsdWRlcyhzYy5pZCkpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRJZHMucHVzaChzYy5pZCk7XG4gICAgICB9XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuXG4gICAgICB0aGlzLnBsYXlTZngoJ3dpbicpO1xuICAgICAgdGhpcy5zY2FsZS50cmlnZ2VyQmFsYW5jZUNlbGVicmF0aW9uKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsxNSwgNDAsIDIwXSk7XG5cbiAgICAgIHRoaXMucGhhc2UgPSAnc3VtbWFyeSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NlbmFyaW9NaXN0YWtlcysrO1xuICAgICAgdGhpcy5zb2xkaWVyTWV0ZXIgPSBNYXRoLm1pbig5NSwgdGhpcy5zb2xkaWVyTWV0ZXIgKyAxMik7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IG9wdC5mZWVkYmFjaztcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3NvbGRpZXInO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdzb2xkaWVyJyk7XG4gICAgICB0aGlzLnNjYWxlLnRyaWdnZXJTb2xkaWVyU2hha2UoKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNTY2FsZVZpc3VhbHMoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUb05leHRTY2VuYXJpbygpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgaWYgKHRoaXMuc2NlbmFyaW9JbmRleCArIDEgPCBTQ0VOQVJJT1MubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIHRoaXMuc3luY1NjYWxlVmlzdWFscygpO1xuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY1NjYWxlVmlzdWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBzYyA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgY29uc3QgdG9rZW5zOiBTY2FsZVRva2VuW10gPSBbXTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdG9rZW5zLnB1c2goXG4gICAgICAgIHsgaWQ6ICd0MScsIHNpZGU6ICdsZWZ0Jywga2luZDogJ3JhdGlvbmFsaXphdGlvbicsIHdlaWdodDogMS41LCBsYWJlbDogJ0V4Y3VzZScgfSxcbiAgICAgICAgeyBpZDogJ3QyJywgc2lkZTogJ2xlZnQnLCBraW5kOiAnc3VuaycsIHdlaWdodDogMS40LCBsYWJlbDogJ1N1bmsnIH0sXG4gICAgICAgIHsgaWQ6ICd0MycsIHNpZGU6ICdyaWdodCcsIGtpbmQ6ICdldmlkZW5jZScsIHdlaWdodDogMS41LCBsYWJlbDogJ0RhdGEnIH0sXG4gICAgICAgIHsgaWQ6ICd0NCcsIHNpZGU6ICdyaWdodCcsIGtpbmQ6ICdzY291dCcsIHdlaWdodDogMS40LCBsYWJlbDogJ0NsYXJpdHknIH1cbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIExlZnQgcGFuOiByZW1haW5pbmcgcmF0aW9uYWxpemF0aW9ucyArIHJlYWwgZmFjdHNcbiAgICAgIGZvciAoY29uc3QgdGggb2Ygc2MudGhvdWdodHMpIHtcbiAgICAgICAgaWYgKHRoLmlzUmF0aW9uYWxpemF0aW9uICYmICF0aGlzLmNsZWFyZWRUaG91Z2h0SWRzLmhhcyh0aC5pZCkpIHtcbiAgICAgICAgICB0b2tlbnMucHVzaCh7XG4gICAgICAgICAgICBpZDogdGguaWQsXG4gICAgICAgICAgICBzaWRlOiAnbGVmdCcsXG4gICAgICAgICAgICBraW5kOiB0aC5sYWJlbC50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKCdzdW5rJykgPyAnc3VuaycgOiAncmF0aW9uYWxpemF0aW9uJyxcbiAgICAgICAgICAgIHdlaWdodDogdGgud2VpZ2h0LFxuICAgICAgICAgICAgbGFiZWw6IHRoLmxhYmVsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoLmlzUmF0aW9uYWxpemF0aW9uKSB7XG4gICAgICAgICAgdG9rZW5zLnB1c2goe1xuICAgICAgICAgICAgaWQ6IHRoLmlkLFxuICAgICAgICAgICAgc2lkZTogJ2xlZnQnLFxuICAgICAgICAgICAga2luZDogJ2ZhY3QnLFxuICAgICAgICAgICAgd2VpZ2h0OiB0aC53ZWlnaHQsXG4gICAgICAgICAgICBsYWJlbDogdGgubGFiZWxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSaWdodCBwYW46IGJhc2UgZXZpZGVuY2UgKyB0b29sIHByb2dyZXNzICsgc2NvdXQgdXBkYXRlXG4gICAgICB0b2tlbnMucHVzaCh7XG4gICAgICAgIGlkOiAnYmFzZV9ldicsXG4gICAgICAgIHNpZGU6ICdyaWdodCcsXG4gICAgICAgIGtpbmQ6ICdldmlkZW5jZScsXG4gICAgICAgIHdlaWdodDogMS42LFxuICAgICAgICBsYWJlbDogJ0V2aWRlbmNlJ1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IHRvb2xDb3VudCA9XG4gICAgICAgIHRoaXMuc3BsaXR0ZXJTb3J0ZWQuc2l6ZSArXG4gICAgICAgIHRoaXMuZXZpZGVuY2VMb2dnZWQuc2l6ZSArXG4gICAgICAgIHRoaXMubWlycm9yRmxpcHBlZC5zaXplICtcbiAgICAgICAgKHRoaXMubWF0cml4U3Vua0ZpbHRlcmVkID8gMSA6IDApICtcbiAgICAgICAgdGhpcy5tYXRyaXhWZXJpZmllZFJvd3Muc2l6ZTtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNYXRoLm1pbih0b29sQ291bnQsIDQpOyBpKyspIHtcbiAgICAgICAgdG9rZW5zLnB1c2goe1xuICAgICAgICAgIGlkOiBgdG9vbF8ke2l9YCxcbiAgICAgICAgICBzaWRlOiAncmlnaHQnLFxuICAgICAgICAgIGtpbmQ6ICdzY291dCcsXG4gICAgICAgICAgd2VpZ2h0OiAwLjc1LFxuICAgICAgICAgIGxhYmVsOiAnQ2xhcml0eSdcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmlzQmFsYW5jZWQpIHtcbiAgICAgICAgdG9rZW5zLnB1c2goe1xuICAgICAgICAgIGlkOiAnc2NvdXRfYmFsYW5jZScsXG4gICAgICAgICAgc2lkZTogJ3JpZ2h0JyxcbiAgICAgICAgICBraW5kOiAnc2NvdXQnLFxuICAgICAgICAgIHdlaWdodDogMS4yLFxuICAgICAgICAgIGxhYmVsOiAnSG9uZXN0IFVwZGF0ZSdcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zY2FsZS5zZXRTdGF0ZSh7XG4gICAgICBtb2RlOiB0aGlzLnNjcmVlbixcbiAgICAgIGxlZnRMYWJlbDogc2MubGVmdFBhbkxhYmVsLFxuICAgICAgcmlnaHRMYWJlbDogc2MucmlnaHRQYW5MYWJlbCxcbiAgICAgIGxlZnRTdWJ0ZXh0OiBzYy5iZWxpZWZTdW1tYXJ5LFxuICAgICAgcmlnaHRTdWJ0ZXh0OiBzYy5ldmlkZW5jZVN1bW1hcnksXG4gICAgICB0b2tlbnMsXG4gICAgICBzb2xkaWVyTWV0ZXI6IHRoaXMuc29sZGllck1ldGVyLFxuICAgICAgc2NvdXRNZXRlcjogdGhpcy5zY291dE1ldGVyLFxuICAgICAgaXNCYWxhbmNlZDogdGhpcy5pc0JhbGFuY2VkXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGdldFJhbmtOYW1lKCk6IHN0cmluZyB7XG4gICAgaWYgKHRoaXMuc2NvcmUgPj0gMTgwMCkgcmV0dXJuICdNYXN0ZXIgU2NvdXQnO1xuICAgIGlmICh0aGlzLnNjb3JlID49IDExMDApIHJldHVybiAnQ29tcGFzcyBOYXZpZ2F0b3InO1xuICAgIGlmICh0aGlzLnNjb3JlID49IDUwMCkgcmV0dXJuICdUcnV0aCBTZWVrZXInO1xuICAgIHJldHVybiAnRnVsY3J1bSBBcHByZW50aWNlJztcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3Qgc2MgPSB0aGlzLmdldEN1cnJlbnRTY2VuYXJpbygpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHNvbGRpZXJNZXRlcjogTWF0aC5yb3VuZCh0aGlzLnNvbGRpZXJNZXRlciksXG4gICAgICBzY291dE1ldGVyOiBNYXRoLnJvdW5kKHRoaXMuc2NvdXRNZXRlciksXG4gICAgICBzY2VuYXJpb0luZGV4OiB0aGlzLnNjZW5hcmlvSW5kZXgsXG4gICAgICBzY2VuYXJpb0lkOiBzYy5pZCxcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgY29tcGxldGVkQ291bnQ6IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkSWRzLmxlbmd0aCxcbiAgICAgIHRvdGFsU2NlbmFyaW9zOiBTQ0VOQVJJT1MubGVuZ3RoLFxuICAgICAgc2NhbGVBbmdsZTogTnVtYmVyKHRoaXMuc2NhbGUuZ2V0QW5nbGUoKS50b0ZpeGVkKDMpKSxcbiAgICAgIGlzQmFsYW5jZWQ6IHRoaXMuaXNCYWxhbmNlZCxcbiAgICAgIG1vZGFsT3BlbjogQm9vbGVhbih0aGlzLmFjdGl2ZUNvbmNlcHQgfHwgdGhpcy5maWVsZEd1aWRlT3BlbiB8fCB0aGlzLnBoYXNlID09PSAnc3VtbWFyeScpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJhbms6IHRoaXMuZ2V0UmFua05hbWUoKSxcbiAgICAgICAgc2NvdXRVcGRhdGVzOiB0aGlzLnRvdGFsU2NvdXRVcGRhdGVzLFxuICAgICAgICByYXRpb25hbGl6YXRpb25zQ2xlYXJlZDogdGhpcy50b3RhbFJhdGlvbmFsaXphdGlvbnNDbGVhcmVkXG4gICAgICB9XG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjAxNikpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zY2FsZS5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnNjYWxlLnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFNjZW5hcmlvKGlkeDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICBzZWxmLmFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgICAgICBzZWxmLmNvbmNlcHRRdWV1ZSA9IFtdO1xuICAgICAgICBzZWxmLmxvYWRTY2VuYXJpbyhpZHgpO1xuICAgICAgfSxcbiAgICAgIGRpc21pc3NNb2RhbCgpIHtcbiAgICAgICAgc2VsZi5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICAgICAgc2VsZi5jb25jZXB0UXVldWUgPSBbXTtcbiAgICAgICAgc2VsZi5maWVsZEd1aWRlT3BlbiA9IGZhbHNlO1xuICAgICAgICBzZWxmLnJlbmRlclVJKCk7XG4gICAgICB9XG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIHRoaXMubGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKG5vdyAtIHRoaXMubGFzdFRzKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdFRzID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnNjYWxlLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgdGhpcy5zY2FsZS5yZW5kZXIoKTtcbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gVUkgUkVOREVSSU5HID09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgcmVuZGVyVUkoKTogdm9pZCB7XG4gICAgdGhpcy51aVJvb3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGlmICh0aGlzLmZpZWxkR3VpZGVPcGVuKSB7XG4gICAgICAgIHRoaXMucmVuZGVyRmllbGRHdWlkZU1vZGFsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJlbmRlclRpdGxlU2NyZWVuKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnJlbmRlckZpbmFsZVNjcmVlbigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnc3VtbWFyeScpIHtcbiAgICAgIHRoaXMucmVuZGVyU3VtbWFyeU1vZGFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgIHRoaXMucmVuZGVyQ29uY2VwdE1vZGFsKHRoaXMuYWN0aXZlQ29uY2VwdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmZpZWxkR3VpZGVPcGVuKSB7XG4gICAgICB0aGlzLnJlbmRlckZpZWxkR3VpZGVNb2RhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFBsYXlpbmcgc2NyZWVuOiBUb3AgU3RhY2sgKEhVRCArIFNjZW5hcmlvIEJyaWVmKSArIEJvdHRvbSBJbnRlcmFjdGl2ZSBEZWNrXG4gICAgY29uc3QgdG9wU3RhY2sgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0b3BTdGFjay5jbGFzc05hbWUgPSAndG9wLXN0YWNrJztcbiAgICB0aGlzLnVpUm9vdC5hcHBlbmRDaGlsZCh0b3BTdGFjayk7XG4gICAgdGhpcy5yZW5kZXJUb3BIdWQodG9wU3RhY2spO1xuICAgIHRoaXMucmVuZGVyU2NlbmFyaW9TdHJpcCh0b3BTdGFjayk7XG4gICAgdGhpcy5yZW5kZXJXb3JrRGVjaygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZVNjcmVlbigpOiB2b2lkIHtcbiAgICBjb25zdCBvdmVybGF5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgb3ZlcmxheS5jbGFzc05hbWUgPSAndGl0bGUtc2NyZWVuJztcblxuICAgIGNvbnN0IGhhc0NvbXBsZXRlZCA9IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkSWRzLmxlbmd0aCA+IDA7XG4gICAgb3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtZW1ibGVtXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1raWNrZXJcIj5NaXJyb3IgJmFtcDsgQ29tcGFzcyBMb2dpYyBMYWI8L2Rpdj5cbiAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlRoZSBTY291dCdzIEZ1bGNydW08L2gxPlxuICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YnRpdGxlXCI+XG4gICAgICAgICAgVW50YW5nbGUgPHN0cm9uZz5Db2duaXRpdmUgRGlzc29uYW5jZTwvc3Ryb25nPiwgY2xlYXIgc25lYWt5IGV4Y3VzZXMgZnJvbSB0aGUgc2NhbGUsXG4gICAgICAgICAgYW5kIHJld2FyZCA8c3Ryb25nPmludGVsbGVjdHVhbCBob25lc3R5PC9zdHJvbmc+IG92ZXIgc3R1YmJvcm4gZGVmZW5zZS5cbiAgICAgICAgPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYmFkZ2VzXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiYWRnZS1waWxsIHNvbGRpZXJcIj5Tb2xkaWVyIE1pbmRzZXQ6IERlZmVuZHMgb2xkIGJlbGllZnM8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiYWRnZS1waWxsIHNjb3V0XCI+U2NvdXQgTWluZHNldDogVXBkYXRlcyB3aXRoIGV2aWRlbmNlPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tc3RhcnQtZ2FtZVwiPlxuICAgICAgICAgICAgJHtoYXNDb21wbGV0ZWQgPyAnUGxheSBUdXRvcmlhbCAmIENhc2VzJyA6ICdTdGFydCBJbnRlcmFjdGl2ZSBUdXRvcmlhbCd9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tZ2hvc3RcIiBpZD1cImJ0bi1za2lwLWNhc2UxXCI+XG4gICAgICAgICAgICBKdW1wIHRvIENhc2UgMTogU3VuayBDb3N0XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tZ2hvc3RcIiBpZD1cImJ0bi10aXRsZS1ndWlkZVwiPlxuICAgICAgICAgICAgU2NvdXQgRmllbGQgR3VpZGVcbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy51aVJvb3QuYXBwZW5kQ2hpbGQob3ZlcmxheSk7XG5cbiAgICBvdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3RhcnQtZ2FtZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnROZXdTZXNzaW9uKDApO1xuICAgIH0pO1xuICAgIG92ZXJsYXkucXVlcnlTZWxlY3RvcignI2J0bi1za2lwLWNhc2UxJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydE5ld1Nlc3Npb24oMSk7XG4gICAgfSk7XG4gICAgb3ZlcmxheS5xdWVyeVNlbGVjdG9yKCcjYnRuLXRpdGxlLWd1aWRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmZpZWxkR3VpZGVPcGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVG9wSHVkKHBhcmVudDogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICBjb25zdCBzYyA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgY29uc3QgcGhhc2VMYWJlbCA9XG4gICAgICB0aGlzLnBoYXNlID09PSAncmF0aW9uYWxpemF0aW9ucydcbiAgICAgICAgPyAnMS4gQ2xlYXIgRXhjdXNlcydcbiAgICAgICAgOiB0aGlzLnBoYXNlID09PSAndG9vbCdcbiAgICAgICAgICA/ICcyLiBTY291dCBUb29sJ1xuICAgICAgICAgIDogdGhpcy5waGFzZSA9PT0gJ2NvbmNsdXNpb24nXG4gICAgICAgICAgICA/ICczLiBVcGRhdGUgTWluZCdcbiAgICAgICAgICAgIDogJ0JhbGFuY2VkISc7XG5cbiAgICBjb25zdCBodWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdoZWFkZXInKTtcbiAgICBodWQuY2xhc3NOYW1lID0gJ2h1ZC1iYXIgaW50ZXJhY3RpdmUnO1xuICAgIGh1ZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxlZnRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXNlLXRhZ1wiPiR7c2Muc2hvcnRUaXRsZX08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwicGhhc2UtcGlsbFwiPiR7cGhhc2VMYWJlbH08L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZXMtd3JhcFwiIGFyaWEtbGFiZWw9XCJTb2xkaWVyIHZlcnN1cyBTY291dCBNaW5kc2V0IGdhdWdlc1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2F1Z2UtYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLWhlYWRlciBzb2xkaWVyXCI+XG4gICAgICAgICAgICA8c3Bhbj5TT0xESUVSPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4+JHtNYXRoLnJvdW5kKHRoaXMuc29sZGllck1ldGVyKX0lPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS10cmFja1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLWZpbGwgc29sZGllclwiIHN0eWxlPVwid2lkdGg6JHtNYXRoLnJvdW5kKHRoaXMuc29sZGllck1ldGVyKX0lXCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2F1Z2UtYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLWhlYWRlciBzY291dFwiPlxuICAgICAgICAgICAgPHNwYW4+U0NPVVQ8L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj4ke01hdGgucm91bmQodGhpcy5zY291dE1ldGVyKX0lPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS10cmFja1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLWZpbGwgc2NvdXRcIiBzdHlsZT1cIndpZHRoOiR7TWF0aC5yb3VuZCh0aGlzLnNjb3V0TWV0ZXIpfSVcIj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtcmlnaHRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJzY29yZS1waWxsXCI+U2NvcmU6IDxzdHJvbmc+JHt0aGlzLnNjb3JlfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4taHVkLWd1aWRlXCIgdGl0bGU9XCJPcGVuIFNjb3V0IEZpZWxkIEd1aWRlXCI+R3VpZGU8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4taHVkLW11dGVcIiB0aXRsZT1cIlRvZ2dsZSBBdWRpb1wiPlxuICAgICAgICAgICR7dGhpcy5hdWRpby5pc011dGVkKCkgPyAnTXV0ZWQnIDogJ1NvdW5kJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgcGFyZW50LmFwcGVuZENoaWxkKGh1ZCk7XG5cbiAgICBodWQucXVlcnlTZWxlY3RvcignI2J0bi1odWQtZ3VpZGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmZpZWxkR3VpZGVPcGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB9KTtcbiAgICBodWQucXVlcnlTZWxlY3RvcignI2J0bi1odWQtbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjZW5hcmlvU3RyaXAocGFyZW50OiBIVE1MRWxlbWVudCk6IHZvaWQge1xuICAgIGNvbnN0IHNjID0gdGhpcy5nZXRDdXJyZW50U2NlbmFyaW8oKTtcbiAgICBjb25zdCBzdHJpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHN0cmlwLmNsYXNzTmFtZSA9ICdzY2VuYXJpby1zdHJpcCBpbnRlcmFjdGl2ZSc7XG4gICAgc3RyaXAuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInNjZW5hcmlvLXN0cmlwLXRleHRcIj5cbiAgICAgICAgPHN0cm9uZz4ke3NjLnRpdGxlfTo8L3N0cm9uZz4gJHtzYy5kaWxlbW1hfVxuICAgICAgPC9kaXY+XG4gICAgICA8c3BhbiBjbGFzcz1cInN0ZXAtYmFkZ2VcIj4ke3NjLmlzVHV0b3JpYWwgPyAnR3VpZGVkIFR1dG9yaWFsJyA6IGBDYXNlICR7dGhpcy5zY2VuYXJpb0luZGV4fSBvZiAke1NDRU5BUklPUy5sZW5ndGggLSAxfWB9PC9zcGFuPlxuICAgIGA7XG4gICAgcGFyZW50LmFwcGVuZENoaWxkKHN0cmlwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV29ya0RlY2soKTogdm9pZCB7XG4gICAgY29uc3Qgc2MgPSB0aGlzLmdldEN1cnJlbnRTY2VuYXJpbygpO1xuICAgIGNvbnN0IGRlY2sgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzZWN0aW9uJyk7XG4gICAgZGVjay5jbGFzc05hbWUgPSAnd29yay1kZWNrIGludGVyYWN0aXZlJztcblxuICAgIGNvbnN0IGZiSHRtbCA9IHRoaXMuZmVlZGJhY2tUZXh0XG4gICAgICA/IGA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stYmFubmVyICR7dGhpcy5mZWVkYmFja1RvbmV9XCI+JHt0aGlzLmZlZWRiYWNrVGV4dH08L2Rpdj5gXG4gICAgICA6ICcnO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdyYXRpb25hbGl6YXRpb25zJykge1xuICAgICAgY29uc3QgcmVtYWluaW5nQ291bnQgPSBzYy50aG91Z2h0cy5maWx0ZXIoXG4gICAgICAgICh0KSA9PiB0LmlzUmF0aW9uYWxpemF0aW9uICYmICF0aGlzLmNsZWFyZWRUaG91Z2h0SWRzLmhhcyh0LmlkKVxuICAgICAgKS5sZW5ndGg7XG5cbiAgICAgIGRlY2suaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjay1oZWFkZXJcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJkZWNrLXRpdGxlXCI+U3BvdCB0aGUgUmF0aW9uYWxpemF0aW9ucyAoJHtyZW1haW5pbmdDb3VudH0gbGVmdCk8L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwiZGVjay1pbnN0cnVjdGlvblwiPlRhcCBvciBzd2lwZSBleGN1c2VzIG9mZiB0aGUgQmVsaWVmIHBhbi4gS2VlcCByZWFsIGZhY3RzITwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgICR7ZmJIdG1sfVxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ncmlkXCIgaWQ9XCJ0aG91Z2h0LWdyaWRcIj48L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGdyaWQgPSBkZWNrLnF1ZXJ5U2VsZWN0b3IoJyN0aG91Z2h0LWdyaWQnKSE7XG4gICAgICBmb3IgKGNvbnN0IHRoIG9mIHNjLnRob3VnaHRzKSB7XG4gICAgICAgIGNvbnN0IGNsZWFyZWQgPSB0aGlzLmNsZWFyZWRUaG91Z2h0SWRzLmhhcyh0aC5pZCk7XG4gICAgICAgIGNvbnN0IGtlcHQgPSB0aGlzLmtlcHRGYWN0SWRzLmhhcyh0aC5pZCk7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gYHRob3VnaHQtY2FyZCR7Y2xlYXJlZCA/ICcgY2xlYXJlZCcgOiAnJ30ke2tlcHQgPyAnIGtlcHQtZmFjdCcgOiAnJ31gO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSBjbGVhcmVkO1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXY+JHt0aC50ZXh0fTwvZGl2PlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC10YWcke2NsZWFyZWQgPyAnIGNsZWFyZWQtdGFnJyA6IGtlcHQgPyAnIGZhY3QtdGFnJyA6ICcnfVwiPlxuICAgICAgICAgICAgJHtjbGVhcmVkID8gYENsZWFyZWQ6ICR7dGgubGFiZWx9YCA6IGtlcHQgPyBgUmVhbCBGYWN0IFx1MjAxNCBLZWVwIG9uIFNjYWxlYCA6ICdUYXAgb3IgU3dpcGUgdG8gQ2xlYXIgRXhjdXNlJ31cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgIGA7XG5cbiAgICAgICAgLy8gQ2xpY2sgLyBUYXBcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVUaG91Z2h0Q2xpY2sodGguaWQpKTtcblxuICAgICAgICAvLyBQb2ludGVyIGRyYWcvc3dpcGUgb2ZmIHN1cHBvcnRcbiAgICAgICAgbGV0IHN0YXJ0WCA9IDA7XG4gICAgICAgIGxldCBzdGFydFkgPSAwO1xuICAgICAgICBsZXQgZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2KSA9PiB7XG4gICAgICAgICAgaWYgKGNsZWFyZWQpIHJldHVybjtcbiAgICAgICAgICBzdGFydFggPSBldi5jbGllbnRYO1xuICAgICAgICAgIHN0YXJ0WSA9IGV2LmNsaWVudFk7XG4gICAgICAgICAgZHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgICB9KTtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIChldikgPT4ge1xuICAgICAgICAgIGlmICghZHJhZ2dpbmcgfHwgY2xlYXJlZCkgcmV0dXJuO1xuICAgICAgICAgIGRyYWdnaW5nID0gZmFsc2U7XG4gICAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZXYuY2xpZW50WCAtIHN0YXJ0WCwgZXYuY2xpZW50WSAtIHN0YXJ0WSk7XG4gICAgICAgICAgaWYgKGRpc3QgPiA0NSkge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVUaG91Z2h0Q2xpY2sodGguaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgZ3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3Rvb2wnKSB7XG4gICAgICB0aGlzLnJlbmRlclRvb2xQaGFzZShkZWNrLCBzYywgZmJIdG1sKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjb25jbHVzaW9uJyB8fCB0aGlzLnBoYXNlID09PSAnc3VtbWFyeScpIHtcbiAgICAgIGRlY2suaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjay1oZWFkZXJcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJkZWNrLXRpdGxlXCI+VXBkYXRlIFlvdXIgTWluZCB3aXRoIEV2aWRlbmNlPC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cImRlY2staW5zdHJ1Y3Rpb25cIj4ke3NjLmNvbmNsdXNpb25Qcm9tcHR9PC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgJHtmYkh0bWx9XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtbGlzdFwiIGlkPVwiY2hvaWNlLWxpc3RcIj48L2Rpdj5cbiAgICAgIGA7XG4gICAgICBjb25zdCBsaXN0ID0gZGVjay5xdWVyeVNlbGVjdG9yKCcjY2hvaWNlLWxpc3QnKSE7XG4gICAgICBmb3IgKGNvbnN0IG9wdCBvZiBzYy5jb25jbHVzaW9ucykge1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtY2FyZCc7XG4gICAgICAgIGJ0bi50ZXh0Q29udGVudCA9IG9wdC50ZXh0O1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZUNvbmNsdXNpb25DaG9pY2Uob3B0LmlkKSk7XG4gICAgICAgIGxpc3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVpUm9vdC5hcHBlbmRDaGlsZChkZWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVG9vbFBoYXNlKGRlY2s6IEhUTUxFbGVtZW50LCBzYzogU2NlbmFyaW9EYXRhLCBmYkh0bWw6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHRvb2wgPSBzYy50b29sO1xuICAgIGlmICh0b29sLnR5cGUgPT09ICdub25lJykgcmV0dXJuO1xuXG4gICAgZGVjay5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZGVjay1oZWFkZXJcIj5cbiAgICAgICAgPGgyIGNsYXNzPVwiZGVjay10aXRsZVwiPiR7dG9vbC50aXRsZX08L2gyPlxuICAgICAgICA8cCBjbGFzcz1cImRlY2staW5zdHJ1Y3Rpb25cIj4ke3Rvb2wuaW5zdHJ1Y3Rpb259PC9wPlxuICAgICAgPC9kaXY+XG4gICAgICAke2ZiSHRtbH1cbiAgICAgIDxkaXYgY2xhc3M9XCJ0b29sLXBhbmVsXCIgaWQ9XCJ0b29sLW1vdW50XCI+PC9kaXY+XG4gICAgYDtcbiAgICBjb25zdCBtb3VudCA9IGRlY2sucXVlcnlTZWxlY3RvcignI3Rvb2wtbW91bnQnKSE7XG5cbiAgICBpZiAodG9vbC50eXBlID09PSAnaWRlbnRpdHlfc3BsaXR0ZXInKSB7XG4gICAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBncmlkLmNsYXNzTmFtZSA9ICdzcGxpdHRlci1ncmlkJztcbiAgICAgIGZvciAoY29uc3QgY2FyZCBvZiB0b29sLmNhcmRzKSB7XG4gICAgICAgIGNvbnN0IHNvcnRlZCA9IHRoaXMuc3BsaXR0ZXJTb3J0ZWQuZ2V0KGNhcmQuaWQpO1xuICAgICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGl0ZW0uY2xhc3NOYW1lID0gYHNwbGl0dGVyLWl0ZW0ke3NvcnRlZCA/ICcgc29ydGVkJyA6ICcnfWA7XG4gICAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzcGxpdHRlci1xdW90ZVwiPiR7Y2FyZC5zdGF0ZW1lbnR9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNwbGl0dGVyLWJ0bnNcIj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIHNvcnRlZFxuICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwiY2FyZC10YWcgY2xlYXJlZC10YWdcIj5Tb3J0ZWQ6ICR7c29ydGVkID09PSAnaWRlbnRpdHknID8gJ1BlcnNvbmFsIElkZW50aXR5JyA6ICdUZXN0YWJsZSBIeXBvdGhlc2lzJ308L3NwYW4+YFxuICAgICAgICAgICAgICAgIDogYFxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gYnRuLWdob3N0XCIgZGF0YS1idWNrZXQ9XCJpZGVudGl0eVwiPlBlcnNvbmFsIElkZW50aXR5PC9idXR0b24+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSBidG4tcHJpbWFyeVwiIGRhdGEtYnVja2V0PVwiaHlwb3RoZXNpc1wiPlRlc3RhYmxlIEh5cG90aGVzaXM8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICBgXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIGl0ZW0ucXVlcnlTZWxlY3RvcignW2RhdGEtYnVja2V0PVwiaWRlbnRpdHlcIl0nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVTcGxpdHRlckNob2ljZShjYXJkLmlkLCAnaWRlbnRpdHknKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGl0ZW0ucXVlcnlTZWxlY3RvcignW2RhdGEtYnVja2V0PVwiaHlwb3RoZXNpc1wiXScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVNwbGl0dGVyQ2hvaWNlKGNhcmQuaWQsICdoeXBvdGhlc2lzJyk7XG4gICAgICAgIH0pO1xuICAgICAgICBncmlkLmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgICAgfVxuICAgICAgbW91bnQuYXBwZW5kQ2hpbGQoZ3JpZCk7XG4gICAgfSBlbHNlIGlmICh0b29sLnR5cGUgPT09ICdldmlkZW5jZV9sb2cnKSB7XG4gICAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBncmlkLmNsYXNzTmFtZSA9ICdldmlkZW5jZS10YWJsZSc7XG4gICAgICBmb3IgKGNvbnN0IHRyaWFsIG9mIHRvb2wudHJpYWxzKSB7XG4gICAgICAgIGNvbnN0IGxvZ2dlZCA9IHRoaXMuZXZpZGVuY2VMb2dnZWQuZ2V0KHRyaWFsLmlkKTtcbiAgICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBjYXJkLmNsYXNzTmFtZSA9IGB0cmlhbC1jYXJkJHtsb2dnZWQgPyAnIGxvZ2dlZCcgOiAnJ31gO1xuICAgICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidHJpYWwtbWV0YVwiPiR7dHJpYWwudHJpYWxOYW1lfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmlhbC1kYXRhXCI+JHt0cmlhbC5yZXN1bHR9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNwbGl0dGVyLWJ0bnNcIj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIGxvZ2dlZFxuICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwiY2FyZC10YWcgY2xlYXJlZC10YWdcIj5Mb2dnZWQ6ICR7bG9nZ2VkID09PSAnc3VwcG9ydHMnID8gJ1N1cHBvcnRzIEd1ZXNzJyA6ICdDaGFsbGVuZ2VzIEd1ZXNzJ308L3NwYW4+YFxuICAgICAgICAgICAgICAgIDogYFxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gYnRuLWdob3N0XCIgZGF0YS12PVwic3VwcG9ydHNcIj5TdXBwb3J0czwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gYnRuLXByaW1hcnlcIiBkYXRhLXY9XCJjaGFsbGVuZ2VzXCI+Q2hhbGxlbmdlczwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKCdbZGF0YS12PVwic3VwcG9ydHNcIl0nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVFdmlkZW5jZVZlcmRpY3QodHJpYWwuaWQsICdzdXBwb3J0cycpO1xuICAgICAgICB9KTtcbiAgICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKCdbZGF0YS12PVwiY2hhbGxlbmdlc1wiXScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmhhbmRsZUV2aWRlbmNlVmVyZGljdCh0cmlhbC5pZCwgJ2NoYWxsZW5nZXMnKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgICB9XG4gICAgICBtb3VudC5hcHBlbmRDaGlsZChncmlkKTtcbiAgICB9IGVsc2UgaWYgKHRvb2wudHlwZSA9PT0gJ3BlcnNwZWN0aXZlX21pcnJvcicpIHtcbiAgICAgIGZvciAoY29uc3QgcGFpciBvZiB0b29sLnBhaXJzKSB7XG4gICAgICAgIGNvbnN0IGZsaXBwZWQgPSB0aGlzLm1pcnJvckZsaXBwZWQuaGFzKHBhaXIuaWQpO1xuICAgICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgcm93LmNsYXNzTmFtZSA9IGBtaXJyb3Itcm93JHtmbGlwcGVkID8gJyBmbGlwcGVkJyA6ICcnfWA7XG4gICAgICAgIHJvdy5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1pcnJvci1zb2xkaWVyXCI+U29sZGllcjogJHtwYWlyLnNvbGRpZXJUaG91Z2h0fTwvZGl2PlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBmbGlwcGVkXG4gICAgICAgICAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJjYXJkLXRhZyBjbGVhcmVkLXRhZ1wiPlJlZnJhbWVkPC9zcGFuPmBcbiAgICAgICAgICAgICAgICA6IGA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSBidG4tcHJpbWFyeVwiPkZsaXAgaW4gTWlycm9yPC9idXR0b24+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaXJyb3Itc2NvdXRcIj4ke2ZsaXBwZWQgPyBgU2NvdXQ6ICR7cGFpci5zY291dFJlZnJhbWV9YCA6ICdUYXAgXCJGbGlwIGluIE1pcnJvclwiIHRvIHNlcGFyYXRlIGVnbyBmcm9tIHRoZSBpZGVhJ308L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgICAgcm93LnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmhhbmRsZU1pcnJvckZsaXAocGFpci5pZCk7XG4gICAgICAgIH0pO1xuICAgICAgICBtb3VudC5hcHBlbmRDaGlsZChyb3cpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodG9vbC50eXBlID09PSAnZnV0dXJlX21hdHJpeCcpIHtcbiAgICAgIGNvbnN0IHN1bmtCYW5uZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHN1bmtCYW5uZXIuY2xhc3NOYW1lID0gYG1hdHJpeC1zdW5rLWJhbm5lciR7dGhpcy5tYXRyaXhTdW5rRmlsdGVyZWQgPyAnIGZpbHRlcmVkJyA6ICcnfWA7XG4gICAgICBzdW5rQmFubmVyLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4+JHt0b29sLnN1bmtDb3N0Tm90ZX08L3NwYW4+XG4gICAgICAgICR7XG4gICAgICAgICAgdGhpcy5tYXRyaXhTdW5rRmlsdGVyZWRcbiAgICAgICAgICAgID8gYDxzcGFuPkV4Y2x1ZGVkIGZyb20gRnV0dXJlIE1hdGg8L3NwYW4+YFxuICAgICAgICAgICAgOiBgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1maWx0ZXItc3Vua1wiPkZpbHRlciBPdXQgU3VuayBDb3N0PC9idXR0b24+YFxuICAgICAgICB9XG4gICAgICBgO1xuICAgICAgc3Vua0Jhbm5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLWZpbHRlci1zdW5rJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmhhbmRsZU1hdHJpeEZpbHRlclN1bmsoKTtcbiAgICAgIH0pO1xuICAgICAgbW91bnQuYXBwZW5kQ2hpbGQoc3Vua0Jhbm5lcik7XG5cbiAgICAgIGNvbnN0IGdyaWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGdyaWQuY2xhc3NOYW1lID0gJ21hdHJpeC1ncmlkJztcbiAgICAgIGdyaWQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibWF0cml4LWhlYWRlclwiPkZvcndhcmQtTG9va2luZyBDcml0ZXJpb248L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1hdHJpeC1oZWFkZXJcIj4ke3Rvb2wub3B0aW9uQU5hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtYXRyaXgtaGVhZGVyXCI+JHt0b29sLm9wdGlvbkJOYW1lfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWF0cml4LWhlYWRlclwiPlZlcmlmeTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGZvciAoY29uc3Qgcm93IG9mIHRvb2wucm93cykge1xuICAgICAgICBjb25zdCB2ZXJpZmllZCA9IHRoaXMubWF0cml4VmVyaWZpZWRSb3dzLmhhcyhyb3cuaWQpO1xuICAgICAgICBjb25zdCBjMSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBjMS5jbGFzc05hbWUgPSAnbWF0cml4LXJvdy1pdGVtJztcbiAgICAgICAgYzEudGV4dENvbnRlbnQgPSByb3cuY3JpdGVyaW9uO1xuXG4gICAgICAgIGNvbnN0IGMyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGMyLmNsYXNzTmFtZSA9ICdtYXRyaXgtcm93LWl0ZW0nO1xuICAgICAgICBjMi50ZXh0Q29udGVudCA9IGAke3Jvdy5vcHRpb25BU2NvcmV9IC8gNWA7XG5cbiAgICAgICAgY29uc3QgYzMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgYzMuY2xhc3NOYW1lID0gJ21hdHJpeC1yb3ctaXRlbSc7XG4gICAgICAgIGMzLnN0eWxlLmNvbG9yID0gJyM4ZmZmZTknO1xuICAgICAgICBjMy50ZXh0Q29udGVudCA9IGAke3Jvdy5vcHRpb25CU2NvcmV9IC8gNWA7XG5cbiAgICAgICAgY29uc3QgYzQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgYzQuY2xhc3NOYW1lID0gJ21hdHJpeC1yb3ctaXRlbSc7XG4gICAgICAgIGlmICh2ZXJpZmllZCkge1xuICAgICAgICAgIGM0LmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImNhcmQtdGFnIGNsZWFyZWQtdGFnXCI+Q291bnRlZDwvc3Bhbj5gO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IGIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgICBiLmNsYXNzTmFtZSA9ICdidG4gYnRuLXNtIGJ0bi1wcmltYXJ5JztcbiAgICAgICAgICBiLnRleHRDb250ZW50ID0gJ0NvdW50JztcbiAgICAgICAgICBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVNYXRyaXhWZXJpZnlSb3cocm93LmlkKSk7XG4gICAgICAgICAgYzQuYXBwZW5kQ2hpbGQoYik7XG4gICAgICAgIH1cblxuICAgICAgICBncmlkLmFwcGVuZChjMSwgYzIsIGMzLCBjNCk7XG4gICAgICB9XG4gICAgICBtb3VudC5hcHBlbmRDaGlsZChncmlkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbmNlcHRNb2RhbChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IEdMT1NTQVJZW2lkXTtcbiAgICBjb25zdCBiYWNrZHJvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJhY2tkcm9wLmNsYXNzTmFtZSA9ICdtb2RhbC1iYWNrZHJvcCc7XG4gICAgYmFja2Ryb3AuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIiBhcmlhLWxhYmVsbGVkYnk9XCJjb25jZXB0LXRpdGxlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5OZXcgU2NvdXQgQ29uY2VwdCBVbmxvY2tlZDwvZGl2PlxuICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiIGlkPVwiY29uY2VwdC10aXRsZVwiPiR7Yy50ZXJtfTwvaDI+XG4gICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7Yy5wbGFpbkRlZmluaXRpb259PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXhhbXBsZVwiPiR7Yy5yZWFsTGlmZUV4YW1wbGV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLWNvbmNlcHQtb2tcIj5Hb3QgSXQhPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnVpUm9vdC5hcHBlbmRDaGlsZChiYWNrZHJvcCk7XG4gICAgYmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi1jb25jZXB0LW9rJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5kaXNtaXNzQWN0aXZlQ29uY2VwdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdW1tYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3Qgc2MgPSB0aGlzLmdldEN1cnJlbnRTY2VuYXJpbygpO1xuICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMuc2NlbmFyaW9JbmRleCArIDEgPj0gU0NFTkFSSU9TLmxlbmd0aDtcbiAgICBjb25zdCBiYWNrZHJvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJhY2tkcm9wLmNsYXNzTmFtZSA9ICdtb2RhbC1iYWNrZHJvcCc7XG4gICAgYmFja2Ryb3AuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkZ1bGNydW0gQmFsYW5jZWQgXHUyMDE0IFNjb3V0IEJvbnVzIEVhcm5lZCE8L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3NjLmJhZGdlTmFtZX08L2gyPlxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3NjLnNjb3V0VGFrZWF3YXl9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0c1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXZhbFwiPiR7dGhpcy5zY2VuYXJpb0NsZWFyZWRDb3VudH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWxibFwiPkV4Y3VzZXMgQ2xlYXJlZDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXZhbFwiPjEwMCU8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWxibFwiPlNjb3V0IENsYXJpdHk8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC12YWxcIj4ke3RoaXMuc2NvcmV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1sYmxcIj5Ub3RhbCBTY29yZTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1naG9zdFwiIGlkPVwiYnRuLXJlcGxheS1jYXNlXCI+UmVwbGF5IENhc2U8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tbmV4dC1jYXNlXCI+XG4gICAgICAgICAgICAke2lzTGFzdCA/ICdWaWV3IFNjb3V0IENlcnRpZmljYXRlJyA6ICdOZXh0IFNjZW5hcmlvJ31cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMudWlSb290LmFwcGVuZENoaWxkKGJhY2tkcm9wKTtcblxuICAgIGJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmVwbGF5LWNhc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmxvYWRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvSW5kZXgpO1xuICAgIH0pO1xuICAgIGJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV4dC1jYXNlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0U2NlbmFyaW8oKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRmllbGRHdWlkZU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGJhY2tkcm9wID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgYmFja2Ryb3AuY2xhc3NOYW1lID0gJ21vZGFsLWJhY2tkcm9wJztcbiAgICBjb25zdCBpdGVtc0h0bWwgPSBPYmplY3QudmFsdWVzKEdMT1NTQVJZKVxuICAgICAgLm1hcChcbiAgICAgICAgKGcpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7Zy50ZXJtfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2cucGxhaW5EZWZpbml0aW9ufTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGJhY2tkcm9wLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5QbGFpbi1MYW5ndWFnZSBSZWZlcmVuY2U8L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5TY291dCBNaW5kc2V0IEZpZWxkIEd1aWRlPC9oMj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWxpc3RcIj4ke2l0ZW1zSHRtbH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tY2xvc2UtZ3VpZGVcIj5DbG9zZSBHdWlkZTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy51aVJvb3QuYXBwZW5kQ2hpbGQoYmFja2Ryb3ApO1xuICAgIGJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtZ3VpZGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmZpZWxkR3VpZGVPcGVuID0gZmFsc2U7XG4gICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZpbmFsZVNjcmVlbigpOiB2b2lkIHtcbiAgICBjb25zdCBiYWNrZHJvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJhY2tkcm9wLmNsYXNzTmFtZSA9ICdtb2RhbC1iYWNrZHJvcCc7XG4gICAgYmFja2Ryb3AuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkFsbCBDYXNlcyBDb21wbGV0ZTwvZGl2PlxuICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPk1hc3RlciBTY291dCBNaW5kc2V0IEFjaGlldmVkITwvaDI+XG4gICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgIFlvdSByZXNvbHZlZCBldmVyeSBjb2duaXRpdmUgZGlzc29uYW5jZSBkaWxlbW1hXHUyMDE0c3BvdHRpbmcgcmF0aW9uYWxpemF0aW9ucyxcbiAgICAgICAgICBmaWx0ZXJpbmcgb3V0IHN1bmsgY29zdHMsIHNlcGFyYXRpbmcgeW91ciBpZGVudGl0eSBmcm9tIHRlc3RhYmxlIGh5cG90aGVzZXMsXG4gICAgICAgICAgYW5kIHVwZGF0aW5nIHlvdXIgbWluZCBjbGVhbmx5IHdpdGggZXZpZGVuY2UuXG4gICAgICAgIDwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdHNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC12YWxcIj4ke3RoaXMuc2NvcmV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1sYmxcIj5TY291dCBTY29yZTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXZhbFwiPiR7dGhpcy50b3RhbFJhdGlvbmFsaXphdGlvbnNDbGVhcmVkfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtbGJsXCI+RXhjdXNlcyBDbGVhcmVkPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdmFsXCI+JHt0aGlzLmdldFJhbmtOYW1lKCl9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1sYmxcIj5GaW5hbCBSYW5rPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLWdob3N0XCIgaWQ9XCJidG4tZmluYWxlLWd1aWRlXCI+UmV2aWV3IEZpZWxkIEd1aWRlPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLWZpbmFsZS1yZXBsYXlcIj5QbGF5IEFnYWluPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnVpUm9vdC5hcHBlbmRDaGlsZChiYWNrZHJvcCk7XG4gICAgYmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi1maW5hbGUtZ3VpZGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICB0aGlzLmZpZWxkR3VpZGVPcGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB9KTtcbiAgICBiYWNrZHJvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLWZpbmFsZS1yZXBsYXknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3U2Vzc2lvbigwKTtcbiAgICB9KTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIHdpdGggZmFsbGJhY2sgZm9udHMgaWYgbmVlZGVkXG4gICAgfVxuICB9XG4gIG5ldyBTY291dHNGdWxjcnVtR2FtZSgpO1xufVxuXG5ib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFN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
