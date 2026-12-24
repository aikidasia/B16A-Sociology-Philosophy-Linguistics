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

  // src/data.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedScenarios: [],
    unlockedTools: [],
    seenConcepts: [],
    tutorialCompleted: false,
    highScore: 0
  };
  var CONCEPTS = {
    arousal_appraisal: {
      id: "arousal_appraisal",
      title: "Arousal vs. Appraisal",
      badge: "Core Psychology",
      summary: 'A pounding heart, butterflies, and quick breaths are called physical arousal. By themselves, they are just neutral fuel! Your brain\u2019s label\u2014your appraisal\u2014decides whether that fuel feels like panic ("Threat!") or ready energy ("Challenge!").',
      realLifeTip: 'Before a speech or game, notice your heartbeat and tell yourself: "My body is sending oxygen to my brain to help me perform."'
    },
    catastrophizing: {
      id: "catastrophizing",
      title: "Catastrophizing",
      badge: "Thought Trap",
      summary: "Catastrophizing is when your brain fast-forwards straight to the worst possible disaster\u2014like believing one stumbled word will ruin your whole week. Weighing calm, realistic evidence shrinks the disaster back to size.",
      realLifeTip: 'Ask yourself: "What is the most realistic outcome, and how would I handle a small slip-up?"'
    },
    thought_triangle: {
      id: "thought_triangle",
      title: "Thought\u2013Feeling\u2013Action Triangle",
      badge: "Coaching Tool",
      summary: 'Your Thoughts, Feelings, and Actions are connected in a loop. Changing a panicked thought ("I will fail") into a grounded one ("I prepared and can take it step by step") shifts your feelings and steadies your actions.',
      realLifeTip: "When you feel stuck, look at the Thought corner first\u2014it is the easiest corner of the triangle to steer."
    },
    box_breathing: {
      id: "box_breathing",
      title: "Box Breathing (4\u20134\u20134\u20134)",
      badge: "Unlocked Tool",
      summary: "Breathe in smoothly, hold, breathe out smoothly, and hold in equal beats. Steady exhales signal your nervous system that you are safe, keeping your energy focused instead of scattered.",
      realLifeTip: "Trace the four sides of a desk or notebook in your mind while breathing quietly before a test."
    },
    all_or_nothing: {
      id: "all_or_nothing",
      title: "All-or-Nothing Thinking",
      badge: "Thought Trap",
      summary: "All-or-nothing thinking treats everything as 100% perfect or 100% failure. Getting stuck on one hard math question does not erase everything else you studied!",
      realLifeTip: 'Replace words like "always", "never", or "ruined" with "on this one step" or "so far."'
    },
    grounding_54321: {
      id: "grounding_54321",
      title: "5-4-3-2-1 Grounding",
      badge: "Unlocked Tool",
      summary: 'When noisy distractions or "what-if" spirals pull your focus away, naming real things you can see, hear, and feel brings your attention right back to the present room.',
      realLifeTip: "Press your feet flat on the floor and notice three solid objects around you to quiet mental noise."
    },
    mind_reading: {
      id: "mind_reading",
      title: "Mind Reading",
      badge: "Thought Trap",
      summary: "Mind reading is guessing that other people are judging you negatively without any proof. A judge taking notes or a quiet audience usually means they are paying attention\u2014not criticizing you!",
      realLifeTip: "Stick to observable facts: a neutral face is just a neutral face, not a bad review."
    },
    excitement_reframe: {
      id: "excitement_reframe",
      title: "Turning Anxiety Into Excitement",
      badge: "Mastery Skill",
      summary: 'Trying to force yourself to "calm down" is hard when your heart is already racing. Because excitement and anxiety are both high-energy states, saying "I am excited!" is a much smoother bridge.',
      realLifeTip: 'Out loud or in your head, try saying "I\u2019m excited to share what I practiced!" right before stepping up.'
    }
  };
  var TOOL_META = {
    box_breathing: {
      name: "Box Breathing",
      short: "Breathe",
      desc: "Steadies pulse, adds +14s buffer & +2 calm counterweight."
    },
    grounding_54321: {
      name: "5-4-3-2-1 Grounding",
      short: "Ground",
      desc: "Clears active distractions & adds +2 focus counterweight."
    },
    cue_cards: {
      name: "Reframe Cue Card",
      short: "Cue Card",
      desc: "Highlights the strongest evidence-based reframe for this thought."
    }
  };
  var SCENARIOS = [
    {
      id: "presentation",
      shortTitle: "1. Class Speech",
      title: "Class Science Presentation",
      setting: "Front of 7th-grade science class with your project board.",
      durationSec: 90,
      startBpm: 122,
      targetBpm: 88,
      distractionTheme: "none",
      distractionPhrases: ["Whisper...", "Chair squeak..."],
      unlockTool: "box_breathing",
      unlockToolName: "Box Breathing Studio",
      layers: [
        {
          id: "pres_1",
          distortionLabel: "Catastrophizing",
          conceptId: "catastrophizing",
          anxiousThought: "My heart is pounding so loud! I am going to freeze up and forget every single word.",
          fearWeight: 5,
          threatTriangle: {
            thought: "Pounding heart = I will freeze",
            feeling: "Panicked (Threat)",
            action: "Rushing & staring at floor"
          },
          challengeTriangle: {
            thought: "My pulse is fuel to speak clearly",
            feeling: "Energized (Challenge)",
            action: "Steady voice & eye contact"
          },
          cards: [
            {
              id: "p1_c1",
              text: "My fast heartbeat is pumping oxygen to my brain\u2014my body is fueling me to present!",
              tag: "Arousal Reframe",
              weight: 5,
              kind: "strong",
              feedback: "Spot on! High arousal is neutral fuel\u2014reappraising it as helpful energy tips the scale right away."
            },
            {
              id: "p1_c2",
              text: "I practiced my note cards twice, and I can glance down calmly if I need a cue.",
              tag: "Evidence Check",
              weight: 3,
              kind: "helpful",
              feedback: "Great evidence! Remembering your preparation adds real counterweight against fear."
            },
            {
              id: "p1_c3",
              text: "A two-second pause to breathe looks thoughtful to the audience, not broken.",
              tag: "Perspective",
              weight: 2,
              kind: "helpful",
              feedback: "Smart perspective! Listeners actually appreciate a clear, unhurried pace."
            },
            {
              id: "p1_c4",
              text: "Just force yourself to feel zero nerves\u2014never let anyone see your hands shake.",
              tag: "Avoidance Trap",
              weight: -1,
              kind: "trap",
              feedback: "Careful! Trying to hide or fight jitters makes your brain treat them as danger. Channel the energy instead!"
            }
          ]
        },
        {
          id: "pres_2",
          distortionLabel: "Catastrophizing",
          anxiousThought: "If I mispronounce one tricky science word, the whole class will laugh at me all week.",
          fearWeight: 6,
          threatTriangle: {
            thought: "One slip = everyone laughs",
            feeling: "Embarrassed (Threat)",
            action: "Mumbling quietly"
          },
          challengeTriangle: {
            thought: "A quick retry is totally normal",
            feeling: "Grounded & Ready",
            action: "Speaking with curiosity"
          },
          cards: [
            {
              id: "p2_c1",
              text: "Classmates are mostly thinking about their own turns\u2014a quick self-correction takes two seconds.",
              tag: "Reality Test",
              weight: 4,
              kind: "strong",
              feedback: "True! The spotlight effect makes small slips feel huge to us, even when others barely notice."
            },
            {
              id: "p2_c2",
              text: "My teacher grades my ideas and effort, not robot-level perfection.",
              tag: "Evidence Check",
              weight: 3,
              kind: "helpful",
              feedback: "Strong evidence! Focusing on sharing ideas removes perfection pressure."
            },
            {
              id: "p2_c3",
              text: "I am excited to share the coolest experiment result I discovered!",
              tag: "Excitement Shift",
              weight: 2,
              kind: "helpful",
              feedback: "Nice! Shifting focus toward curiosity turns nervous energy into enthusiasm."
            },
            {
              id: "p2_c4",
              text: "If I stumble once, the entire presentation is a total failure.",
              tag: "Perfection Trap",
              weight: -1,
              kind: "trap",
              feedback: "That feeds the fear pan! One tiny stumble does not erase an entire presentation."
            }
          ]
        }
      ]
    },
    {
      id: "math_exam",
      shortTitle: "2. Math Exam",
      title: "Big Algebra & Geometry Exam",
      setting: "Quiet test room with a ticking wall clock and timed sections.",
      durationSec: 95,
      startBpm: 126,
      targetBpm: 86,
      distractionTheme: "clock",
      distractionPhrases: ["Tick... tock...", "Pencil scratching...", "Pages flipping..."],
      unlockTool: "grounding_54321",
      unlockToolName: "5-4-3-2-1 Grounding",
      layers: [
        {
          id: "math_1",
          distortionLabel: "All-or-Nothing",
          conceptId: "all_or_nothing",
          anxiousThought: "I do not instantly know Question #1. That means I forgot everything and will fail!",
          fearWeight: 6,
          threatTriangle: {
            thought: "Stuck on #1 = failing whole test",
            feeling: "Overwhelmed (Threat)",
            action: "Freezing on one problem"
          },
          challengeTriangle: {
            thought: "One hard question is just one step",
            feeling: "Strategic & Steady",
            action: "Solving familiar items first"
          },
          cards: [
            {
              id: "m1_c1",
              text: "Getting stuck on one problem only tells me to star it, build momentum on #2, and come back fresh.",
              tag: "Action Plan",
              weight: 4,
              kind: "strong",
              feedback: "Excellent reframe! Breaking all-or-nothing thinking turns panic into a smart test strategy."
            },
            {
              id: "m1_c2",
              text: "I solved similar practice problems this week\u2014my brain just needs a warm-up question first.",
              tag: "Evidence Check",
              weight: 3,
              kind: "helpful",
              feedback: "Great evidence! Your past practice is still there even when Question #1 is tricky."
            },
            {
              id: "m1_c3",
              text: "Partial credit counts, so writing down what I know already earns progress.",
              tag: "Perspective",
              weight: 2,
              kind: "helpful",
              feedback: "Helpful truth! Progress happens step by step, not all-or-nothing."
            },
            {
              id: "m1_c4",
              text: "If I cannot solve #1 right now, I must be terrible at math forever.",
              tag: "All-or-Nothing",
              weight: -1,
              kind: "trap",
              feedback: "Watch out! Labeling yourself from one tough question makes the fear pan even heavier."
            }
          ]
        },
        {
          id: "math_2",
          distortionLabel: "Time Pressure",
          anxiousThought: "That ticking clock is so loud! Everyone else is flipping pages faster than me.",
          fearWeight: 7,
          threatTriangle: {
            thought: "Others are faster = I am behind",
            feeling: "Rushed & Jittery",
            action: "Skipping steps & making slips"
          },
          challengeTriangle: {
            thought: "Steady accuracy beats rushing",
            feeling: "Focused & Paced",
            action: "Checking one step at a time"
          },
          cards: [
            {
              id: "m2_c1",
              text: "Flipping pages fast does not mean accurate answers\u2014my job is steady, clear work at my own pace.",
              tag: "Reality Test",
              weight: 4,
              kind: "strong",
              feedback: "Awesome! Comparing page-flips creates false pressure. Accuracy wins over frantic speed."
            },
            {
              id: "m2_c2",
              text: "The clock is just a neutral pacing tool; I have plenty of time to tackle one problem at a time.",
              tag: "Appraisal Shift",
              weight: 3,
              kind: "helpful",
              feedback: "Nice appraisal! Reframing the timer as a guide reduces threat arousal."
            },
            {
              id: "m2_c3",
              text: "One slow Box Breath lets me tune out the room and lock back onto the numbers.",
              tag: "Grounding",
              weight: 2,
              kind: "helpful",
              feedback: "Solid grounding move! You can also tap the Box Breathing tool anytime."
            },
            {
              id: "m2_c4",
              text: "Stop checking your work and scribble as fast as humanly possible!",
              tag: "Panic Rush",
              weight: -1,
              kind: "trap",
              feedback: "Rushing blindly increases mistakes and spikes heart rate without helping focus."
            }
          ]
        },
        {
          id: "math_3",
          distortionLabel: "Arousal Misread",
          anxiousThought: "My palms are warm and my pulse is quick\u2014my brain must be shutting down.",
          fearWeight: 6,
          threatTriangle: {
            thought: "Fast pulse = brain shutting down",
            feeling: "Alarmed (Threat)",
            action: "Blanking out"
          },
          challengeTriangle: {
            thought: "Alert body = sharp problem-solving",
            feeling: "Alert & Engaged",
            action: "Writing out clear steps"
          },
          cards: [
            {
              id: "m3_c1",
              text: "This alertness is my focus engine kicking in\u2014it helps me spot details when I channel it onto the paper.",
              tag: "Arousal Reframe",
              weight: 4,
              kind: "strong",
              feedback: "Spot on! Moderate-to-high arousal paired with a challenge mindset sharpens concentration."
            },
            {
              id: "m3_c2",
              text: "Writing out my first equation gets my thoughts out of my head and onto the page.",
              tag: "Action Cue",
              weight: 3,
              kind: "helpful",
              feedback: "Great practical cue! Externalizing steps frees up working memory."
            },
            {
              id: "m3_c3",
              text: "I have handled tricky quizzes before, and I can handle this section too.",
              tag: "Past Proof",
              weight: 2,
              kind: "helpful",
              feedback: "Past successes are real evidence your brain can trust!"
            },
            {
              id: "m3_c4",
              text: "Something is wrong with me because my heart is beating fast during a big test.",
              tag: "Threat Label",
              weight: -1,
              kind: "trap",
              feedback: "Nothing is wrong with you\u2014an alert heartbeat is a totally normal human response to caring about a goal."
            }
          ]
        }
      ]
    },
    {
      id: "stage_audition",
      shortTitle: "3. Stage Audition",
      title: "School Stage Audition",
      setting: "Auditorium spotlight, directors taking notes, murmuring seats.",
      durationSec: 100,
      startBpm: 130,
      targetBpm: 92,
      distractionTheme: "crowd",
      distractionPhrases: ["Crowd murmur...", "Spotlight hum...", "Pen clicking...", "Whispering..."],
      unlockTool: "cue_cards",
      unlockToolName: "Pocket Reframe Cue Cards",
      layers: [
        {
          id: "aud_1",
          distortionLabel: "Mind Reading",
          conceptId: "mind_reading",
          anxiousThought: "The director just wrote a note without smiling\u2014they definitely think I am awful.",
          fearWeight: 7,
          threatTriangle: {
            thought: "No smile = they dislike me",
            feeling: "Self-Conscious (Threat)",
            action: "Shrinking posture"
          },
          challengeTriangle: {
            thought: "Notes mean they are paying attention",
            feeling: "Curious & Poised",
            action: "Standing tall & projecting"
          },
          cards: [
            {
              id: "a1_c1",
              text: "Directors take notes on every performer to remember strengths and casting fits\u2014a neutral face is just focus.",
              tag: "Fact Check",
              weight: 4,
              kind: "strong",
              feedback: "Brilliant! Dropping mind reading lets you perform for the role instead of guessing judgments."
            },
            {
              id: "a1_c2",
              text: "They invited me onstage because they want to see me succeed and find great talent.",
              tag: "Evidence Check",
              weight: 3,
              kind: "helpful",
              feedback: "True! Audition panels are actually rooting for performers to shine."
            },
            {
              id: "a1_c3",
              text: "I can only control my own energy and storytelling, not someone else\u2019s facial expression.",
              tag: "Focus Control",
              weight: 2,
              kind: "helpful",
              feedback: "Healthy boundary! Putting energy into what you control boosts confidence."
            },
            {
              id: "a1_c4",
              text: "I can tell from their eyebrows that I already lost the part.",
              tag: "Mind Reading",
              weight: -1,
              kind: "trap",
              feedback: "That is classic mind reading\u2014assuming the worst without any real evidence."
            }
          ]
        },
        {
          id: "aud_2",
          distortionLabel: "Excitement Bridge",
          conceptId: "excitement_reframe",
          anxiousThought: "My stomach is full of butterflies! I have to force myself to be totally calm or I will crack.",
          fearWeight: 7,
          threatTriangle: {
            thought: "Butterflies = I am about to crack",
            feeling: "Tense & Fighting Nerves",
            action: "Stiff delivery"
          },
          challengeTriangle: {
            thought: "I am excited to perform this piece!",
            feeling: "Excited & Alive",
            action: "Expressive & bold delivery"
          },
          cards: [
            {
              id: "a2_c1",
              text: "I am excited! These butterflies are stage electricity that will make my performance lively and expressive.",
              tag: "Excitement Reframe",
              weight: 5,
              kind: "strong",
              feedback: "Yes! Reappraising anxiety as excitement keeps your high energy working FOR you on stage!"
            },
            {
              id: "a2_c2",
              text: "Even professional actors and musicians feel pre-show adrenaline\u2014it means this matters to me.",
              tag: "Normalize",
              weight: 3,
              kind: "helpful",
              feedback: "Great perspective! Adrenaline is a sign of caring, not weakness."
            },
            {
              id: "a2_c3",
              text: "Planting my feet and relaxing my shoulders lets the energy flow into my voice.",
              tag: "Body Anchor",
              weight: 2,
              kind: "helpful",
              feedback: "Awesome physical anchor to pair with your mental reframe!"
            },
            {
              id: "a2_c4",
              text: 'Just tell yourself "Calm down! Don\u2019t feel anything!" over and over.',
              tag: "Suppress Trap",
              weight: -1,
              kind: "trap",
              feedback: 'Research shows forcing yourself to "calm down" under high arousal is tough\u2014steering into "excitement" works much better!'
            }
          ]
        },
        {
          id: "aud_3",
          distortionLabel: "Perfection Pressure",
          anxiousThought: "What if my voice wobbles on the big line and ruins my chance forever?",
          fearWeight: 8,
          threatTriangle: {
            thought: "One wobble = ruined forever",
            feeling: "Tight & Guarded",
            action: "Holding back voice"
          },
          challengeTriangle: {
            thought: "Recovery and heart shine brightest",
            feeling: "Brave & Focused",
            action: "Full commitment to the scene"
          },
          cards: [
            {
              id: "a3_c1",
              text: "Directors love seeing bold choices and smooth recovery way more than robotic perfection.",
              tag: "Reality Test",
              weight: 4,
              kind: "strong",
              feedback: "Spot on! Confidence in recovering from a wobble is one of the top traits directors look for."
            },
            {
              id: "a3_c2",
              text: "Every audition is real-world practice that makes me stronger for the next stage too.",
              tag: "Growth Mindset",
              weight: 4,
              kind: "strong",
              feedback: 'Empowering! Seeing performance as growth removes the "forever" catastrophe.'
            },
            {
              id: "a3_c3",
              text: "I rehearsed this scene because I love telling stories\u2014time to enjoy the spotlight!",
              tag: "Purpose Anchor",
              weight: 3,
              kind: "helpful",
              feedback: "Connecting to why you enjoy performing turns pressure into joy."
            },
            {
              id: "a3_c4",
              text: "Stay small and quiet so nobody notices if you make a mistake.",
              tag: "Play-It-Safe Trap",
              weight: -1,
              kind: "trap",
              feedback: "Shrinking back hides your talent! Use your energized focus to step forward boldly."
            }
          ]
        }
      ]
    }
  ];

  // src/modals.ts
  var TUTORIAL_STEPS = [
    {
      badge: "Step 1 of 3 \u2022 Welcome Coach!",
      title: "A Racing Heart Is Neutral Fuel",
      body: "Before a big speech or exam, your heart speeds up and your palms warm up. Psychology calls this <b>arousal</b>\u2014your body sending oxygen and energy so you can perform! It only turns into panic when our thoughts label it as danger.",
      callout: "Watch the live Heartbeat Monitor at the top: our goal is to steer high arousal from <b>Threat Mode</b> into <b>Excited Focus</b>.",
      button: "Next: Balance Scale \u2192"
    },
    {
      badge: "Step 2 of 3 \u2022 Balance Scale Fulcrum",
      title: "Weigh Fears Against Real Evidence",
      body: "Catastrophic thoughts sit on the <b>left pan</b>, tipping the scale toward panic. Below the scale are <b>Reframe Cards</b>. Tap a card (or drag it onto the right pan) to add grounded evidence and tip the scale back!",
      callout: "Watch out for <b>Avoidance or Perfection Traps</b>\u2014trying to pretend you feel zero nerves makes the fear heavier!",
      button: "Next: Thought Triangle \u2192"
    },
    {
      badge: "Step 3 of 3 \u2022 Coaching Toolkit",
      title: "Shift the Triangle & Unlock Tools",
      body: "Every time you tip the scale, the <b>Thought \u2192 Feeling \u2192 Action Triangle</b> turns from coral to mint, steadying your student\u2019s performance. Finishing scenarios unlocks real-world tools like <b>Box Breathing</b> and <b>5-4-3-2-1 Grounding</b>!",
      callout: "Tip: The timer pauses whenever a concept guide or breathing tool is open, so you can read comfortably.",
      button: "Start Coaching!"
    }
  ];
  function createModalController(backdrop, card, onVisibilityChange) {
    let open = false;
    let breathTimer = null;
    let primaryAction = null;
    const clearTimers = () => {
      if (breathTimer !== null) {
        window.clearInterval(breathTimer);
        breathTimer = null;
      }
    };
    const close = () => {
      clearTimers();
      open = false;
      primaryAction = null;
      backdrop.classList.add("hidden");
      card.innerHTML = "";
      onVisibilityChange?.(false);
    };
    const openHtml = (html) => {
      clearTimers();
      open = true;
      card.innerHTML = html;
      backdrop.classList.remove("hidden");
      onVisibilityChange?.(true);
    };
    window.addEventListener("keydown", (e) => {
      if (!open || !primaryAction) return;
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        primaryAction();
      }
    });
    const showTutorial = (onFinish) => {
      let stepIdx = 0;
      const advance = () => {
        if (stepIdx < TUTORIAL_STEPS.length - 1) {
          stepIdx++;
          renderStep();
        } else {
          close();
          onFinish();
        }
      };
      const renderStep = () => {
        const s = TUTORIAL_STEPS[stepIdx];
        openHtml(`
        <div class="modal-header">
          <img src="assets/sprites/heart_compass.png" alt="" style="width:46px;height:46px;object-fit:contain;" />
          <div>
            <div class="modal-badge">${s.badge}</div>
            <h2 class="modal-title">${s.title}</h2>
          </div>
        </div>
        <div class="modal-body">${s.body}</div>
        <div class="modal-callout">${s.callout}</div>
        <div class="modal-actions">
          ${stepIdx > 0 ? '<button class="btn btn-soft" id="tut-prev" type="button">Back</button>' : '<button class="btn btn-soft" id="tut-skip" type="button">Skip</button>'}
          <button class="btn btn-primary" id="tut-next" type="button">${s.button}</button>
        </div>
      `);
        primaryAction = advance;
        card.querySelector("#tut-prev")?.addEventListener("click", () => {
          stepIdx = Math.max(0, stepIdx - 1);
          renderStep();
        });
        card.querySelector("#tut-skip")?.addEventListener("click", () => {
          close();
          onFinish();
        });
        card.querySelector("#tut-next")?.addEventListener("click", advance);
      };
      renderStep();
    };
    const showConcept = (conceptId, onClose) => {
      const entry = CONCEPTS[conceptId];
      if (!entry) {
        onClose();
        return;
      }
      openHtml(`
      <div class="modal-header">
        <img src="assets/sprites/heart_compass.png" alt="" style="width:44px;height:44px;object-fit:contain;" />
        <div>
          <div class="modal-badge">New Concept \u2022 ${entry.badge}</div>
          <h2 class="modal-title">${entry.title}</h2>
        </div>
      </div>
      <div class="modal-body">${entry.summary}</div>
      <div class="modal-callout"><b>Real-Life Practice:</b> ${entry.realLifeTip}</div>
      <div class="modal-actions">
        <button class="btn btn-mint" id="concept-ok" type="button">Got It!</button>
      </div>
    `);
      const finish = () => {
        close();
        onClose();
      };
      primaryAction = finish;
      card.querySelector("#concept-ok")?.addEventListener("click", finish);
    };
    const showGlossary = (seenIds, onClose) => {
      const allEntries = Object.values(CONCEPTS);
      const itemsHtml = allEntries.map((entry) => {
        const unlocked = seenIds.includes(entry.id) || entry.id === "arousal_appraisal" || entry.id === "thought_triangle";
        return `
          <div class="glossary-item">
            <h4>${entry.title} ${unlocked ? "" : "\u2022 (Preview)"}</h4>
            <p>${entry.summary}</p>
            <p style="margin-top:4px;color:#256D4E;"><b>Try it:</b> ${entry.realLifeTip}</p>
          </div>
        `;
      }).join("");
      openHtml(`
      <div class="modal-header">
        <div>
          <div class="modal-badge">K-12 Performance Psychology</div>
          <h2 class="modal-title">Coach\u2019s Field Guide</h2>
        </div>
      </div>
      <div class="glossary-list">${itemsHtml}</div>
      <div class="modal-actions">
        <button class="btn btn-primary" id="glossary-close" type="button">Close Guide</button>
      </div>
    `);
      card.querySelector("#glossary-close")?.addEventListener("click", () => {
        close();
        onClose();
      });
    };
    const showBoxBreathing = (onTickSound, onComplete, onCancel) => {
      const phases = [
        { label: "Inhale", scale: 1.16, hint: "Breathe in gently through your nose..." },
        { label: "Hold", scale: 1.16, hint: "Hold softly\u2014shoulders relaxed..." },
        { label: "Exhale", scale: 0.86, hint: "Breathe out slowly like fogging a mirror..." },
        { label: "Hold", scale: 0.86, hint: "Pause calmly before the next breath..." }
      ];
      let phaseIdx = 0;
      let stepTick = 0;
      const ticksPerPhase = 2;
      openHtml(`
      <div class="modal-header">
        <div>
          <div class="modal-badge">Coping Tool \u2022 Box Breathing</div>
          <h2 class="modal-title">Steady Your Pulse (4\u20134\u20134\u20134)</h2>
        </div>
      </div>
      <div class="breath-stage">
        <div class="breath-ring" id="breath-ring">
          <span class="breath-phase-label" id="breath-label">Inhale</span>
          <span class="breath-count" id="breath-step">Phase 1 / 4</span>
        </div>
        <div class="modal-body" id="breath-hint" style="text-align:center;">
          Breathe in gently through your nose...
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-soft" id="breath-cancel" type="button">Close</button>
        <button class="btn btn-mint" id="breath-tap" type="button">Next Beat</button>
      </div>
    `);
      const ring = card.querySelector("#breath-ring");
      const labelEl = card.querySelector("#breath-label");
      const stepEl = card.querySelector("#breath-step");
      const hintEl = card.querySelector("#breath-hint");
      const applyPhase = () => {
        const p = phases[phaseIdx];
        if (ring) ring.style.transform = `scale(${p.scale})`;
        if (labelEl) labelEl.textContent = p.label;
        if (stepEl) stepEl.textContent = `Phase ${phaseIdx + 1} / 4`;
        if (hintEl) hintEl.textContent = p.hint;
        onTickSound();
      };
      const advancePhase = () => {
        phaseIdx++;
        stepTick = 0;
        if (phaseIdx >= phases.length) {
          close();
          onComplete();
        } else {
          applyPhase();
        }
      };
      applyPhase();
      breathTimer = window.setInterval(() => {
        stepTick++;
        if (stepTick >= ticksPerPhase) {
          advancePhase();
        }
      }, 850);
      card.querySelector("#breath-tap")?.addEventListener("click", () => {
        advancePhase();
      });
      card.querySelector("#breath-cancel")?.addEventListener("click", () => {
        close();
        onCancel();
      });
    };
    const showGrounding = (onTapSound, onComplete, onCancel) => {
      const items = [
        { id: "see", title: "See", text: "Spot 1 calm color in the room" },
        { id: "feel", title: "Feel", text: "Press both feet flat on the floor" },
        { id: "hear", title: "Hear", text: "Notice 1 steady background sound" }
      ];
      const checked = /* @__PURE__ */ new Set();
      openHtml(`
      <div class="modal-header">
        <div>
          <div class="modal-badge">Coping Tool \u2022 5-4-3-2-1 Grounding</div>
          <h2 class="modal-title">Anchor in the Present Moment</h2>
        </div>
      </div>
      <div class="modal-body">
        Tap all 3 sensory anchors below to clear noisy distractions and bring your attention back to the room.
      </div>
      <div class="grounding-grid">
        ${items.map(
        (it) => `
          <button class="ground-btn" data-gid="${it.id}" type="button">
            <strong style="font-size:15px;">${it.title}</strong>
            <span>${it.text}</span>
          </button>
        `
      ).join("")}
      </div>
      <div class="modal-actions">
        <button class="btn btn-soft" id="ground-cancel" type="button">Close</button>
      </div>
    `);
      card.querySelectorAll(".ground-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const gid = btn.dataset.gid;
          if (!gid || checked.has(gid)) return;
          checked.add(gid);
          btn.classList.add("checked");
          onTapSound();
          if (checked.size >= items.length) {
            window.setTimeout(() => {
              close();
              onComplete();
            }, 220);
          }
        });
      });
      card.querySelector("#ground-cancel")?.addEventListener("click", () => {
        close();
        onCancel();
      });
    };
    const showScenarioResult = ({
      won,
      scenario,
      score,
      finalBpm,
      hasNextScenario,
      newlyUnlockedTool,
      onNext,
      onReplay,
      onMenu
    }) => {
      openHtml(`
      <div class="modal-header">
        <img src="assets/sprites/heart_compass.png" alt="" style="width:50px;height:50px;object-fit:contain;" />
        <div>
          <div class="modal-badge">${won ? "Session Mastered!" : "Time Up \u2022 Keep Practicing!"}</div>
          <h2 class="modal-title">${won ? `${scenario.title} Stabilized` : "Let\u2019s Reset & Try Again"}</h2>
        </div>
      </div>
      <div class="modal-body">
        ${won ? `Awesome coaching! You turned pre-stage jitters into energized <b>Challenge Focus</b> at <b>${Math.round(finalBpm)} BPM</b> and earned <b>${score} Focus Points</b>.` : `The countdown reached zero before every anxious thought was reframed. Remember: a racing heart is neutral energy\u2014try pairing evidence cards or using your coping tools!`}
      </div>
      ${won && newlyUnlockedTool ? `<div class="modal-callout"><b>New Real-World Tool Unlocked:</b> ${newlyUnlockedTool}! You can now use it during future sessions.</div>` : `<div class="modal-callout"><b>Coach Takeaway:</b> High arousal + evidence-based appraisal = confident, focused performance.</div>`}
      <div class="modal-actions">
        <button class="btn btn-soft" id="res-menu" type="button">Scenarios</button>
        <button class="btn btn-soft" id="res-replay" type="button">Replay</button>
        ${won && hasNextScenario ? '<button class="btn btn-primary" id="res-next" type="button">Next Scenario \u2192</button>' : ""}
      </div>
    `);
      card.querySelector("#res-menu")?.addEventListener("click", () => {
        close();
        onMenu();
      });
      card.querySelector("#res-replay")?.addEventListener("click", () => {
        close();
        onReplay();
      });
      card.querySelector("#res-next")?.addEventListener("click", () => {
        close();
        onNext();
      });
    };
    return {
      showTutorial,
      showConcept,
      showGlossary,
      showBoxBreathing,
      showGrounding,
      showScenarioResult,
      close,
      isOpen: () => open
    };
  }

  // src/renderer.ts
  var StudioRenderer = class {
    bgImg = null;
    portraitImg = null;
    ecgSamples = [];
    ecgPhase = 0;
    lastScaleGeo = {
      cx: 640,
      fulcrumY: 360,
      beamHalfLen: 180,
      leftPanX: 460,
      leftPanY: 420,
      rightPanX: 820,
      rightPanY: 420,
      panRadius: 72
    };
    constructor() {
      for (let i = 0; i < 90; i++) {
        this.ecgSamples.push(0);
      }
    }
    async loadAssets() {
      const loadImage = (src) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
      const [bg, portraits] = await Promise.all([
        loadImage("assets/backgrounds/studio_bg.png"),
        loadImage("assets/sprites/student_portraits_4x1.png")
      ]);
      this.bgImg = bg;
      this.portraitImg = portraits;
    }
    drawPortrait(canvas, expressionIndex) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (this.portraitImg && this.portraitImg.complete && this.portraitImg.naturalWidth > 0) {
        const idx = Math.max(0, Math.min(3, Math.floor(expressionIndex)));
        const fw = this.portraitImg.naturalWidth / 4;
        const fh = this.portraitImg.naturalHeight;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.portraitImg, idx * fw, 0, fw, fh, 0, 0, w, h);
      } else {
        ctx.fillStyle = "#FFD8BE";
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    stepEcg(dt, bpm) {
      const beatsPerSec = Math.max(0.8, bpm / 60);
      this.ecgPhase = (this.ecgPhase + dt * beatsPerSec) % 1;
      const p = this.ecgPhase;
      let y = 0;
      if (p > 0.1 && p < 0.2) {
        y = Math.sin((p - 0.1) / 0.1 * Math.PI) * 0.22;
      } else if (p >= 0.24 && p < 0.27) {
        y = -((p - 0.24) / 0.03) * 0.25;
      } else if (p >= 0.27 && p < 0.32) {
        y = Math.sin((p - 0.27) / 0.05 * Math.PI) * 0.98;
      } else if (p >= 0.32 && p < 0.36) {
        y = -Math.sin((p - 0.32) / 0.04 * Math.PI) * 0.35;
      } else if (p >= 0.44 && p < 0.62) {
        y = Math.sin((p - 0.44) / 0.18 * Math.PI) * 0.32;
      }
      this.ecgSamples.push(y);
      if (this.ecgSamples.length > 90) {
        this.ecgSamples.shift();
      }
    }
    drawEcg(canvas, appraisal) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(232, 213, 196, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.55);
      ctx.lineTo(w, h * 0.55);
      ctx.stroke();
      const strokeColor = appraisal === "challenge" ? "#3FA77B" : appraisal === "balancing" ? "#E9964B" : "#E76F51";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      const midY = h * 0.58;
      const amp = h * 0.44;
      const len = this.ecgSamples.length;
      for (let i = 0; i < len; i++) {
        const x = i / (len - 1) * w;
        const y = midY - this.ecgSamples[i] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const lastY = midY - this.ecgSamples[len - 1] * amp;
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.arc(w - 2, lastY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawStudio(canvas, state) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.save();
      ctx.scale(dpr, dpr);
      this.drawBackground(ctx, w, h, state.appraisal);
      this.drawAmbientPulseRibbon(ctx, w, h, state.time, state.bpm, state.appraisal);
      this.drawBalanceScale(ctx, w, h, state);
      this.drawDistractions(ctx, w, h, state.distractions, state.time);
      this.drawParticles(ctx, state.particles);
      ctx.restore();
    }
    drawBackground(ctx, w, h, appraisal) {
      ctx.fillStyle = "#FFF8F0";
      ctx.fillRect(0, 0, w, h);
      if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
        const iw = this.bgImg.naturalWidth;
        const ih = this.bgImg.naturalHeight;
        const scale = Math.max(w / iw, h / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (w - dw) / 2;
        const dy = (h - dh) / 2;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      }
      if (appraisal === "challenge") {
        ctx.fillStyle = "rgba(218, 246, 232, 0.24)";
        ctx.fillRect(0, 0, w, h);
      } else if (appraisal === "threat") {
        ctx.fillStyle = "rgba(255, 224, 212, 0.16)";
        ctx.fillRect(0, 0, w, h);
      }
    }
    drawAmbientPulseRibbon(ctx, w, h, time, bpm, appraisal) {
      const yBase = h * 0.43;
      const freq = bpm / 60 * 1.4;
      ctx.save();
      ctx.strokeStyle = appraisal === "challenge" ? "rgba(79, 178, 134, 0.22)" : appraisal === "balancing" ? "rgba(244, 162, 97, 0.22)" : "rgba(231, 111, 81, 0.20)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const nx = x / w;
        const wave = Math.sin(nx * 10 - time * freq * 2.2) * 8 + Math.sin(nx * 24 - time * freq * 3.5) * 3;
        const y = yBase + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    drawBalanceScale(ctx, w, h, state) {
      const isShort = h < 480;
      const isNarrow = w < 600;
      const cx = w * 0.5;
      const fulcrumY = isShort ? h * 0.48 : isNarrow ? h * 0.41 : h * 0.43;
      const beamHalfLen = Math.min(w * (isNarrow ? 0.34 : 0.25), isShort ? 155 : 230);
      const panDrop = isShort ? 50 : isNarrow ? 66 : 82;
      const panRadius = Math.min(beamHalfLen * 0.42, isShort ? 54 : 78);
      const cosA = Math.cos(state.angle);
      const sinA = Math.sin(state.angle);
      const leftEndX = cx - cosA * beamHalfLen;
      const leftEndY = fulcrumY - sinA * beamHalfLen;
      const rightEndX = cx + cosA * beamHalfLen;
      const rightEndY = fulcrumY + sinA * beamHalfLen;
      const leftPanX = leftEndX;
      const leftPanY = leftEndY + panDrop;
      const rightPanX = rightEndX;
      const rightPanY = rightEndY + panDrop;
      this.lastScaleGeo = {
        cx,
        fulcrumY,
        beamHalfLen,
        leftPanX,
        leftPanY,
        rightPanX,
        rightPanY,
        panRadius
      };
      const baseHeight = isShort ? 78 : isNarrow ? 110 : 126;
      const baseY = fulcrumY + baseHeight;
      ctx.fillStyle = "rgba(62, 47, 43, 0.12)";
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 6, Math.min(115, beamHalfLen * 0.65), 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F4A261";
      ctx.strokeStyle = "#3E2F2B";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 12, fulcrumY + 6);
      ctx.lineTo(cx + 12, fulcrumY + 6);
      ctx.lineTo(cx + 34, baseY - 12);
      ctx.lineTo(cx - 34, baseY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      this.roundRect(ctx, cx - 72, baseY - 14, 144, 22, 11);
      ctx.fillStyle = "#E8B892";
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(cx, fulcrumY);
      ctx.rotate(state.angle);
      this.roundRect(ctx, -beamHalfLen - 10, -8, (beamHalfLen + 10) * 2, 16, 8);
      ctx.fillStyle = "#FFE3C6";
      ctx.fill();
      ctx.strokeStyle = "#3E2F2B";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#E76F51";
      ctx.beginPath();
      ctx.arc(-beamHalfLen, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4FB286";
      ctx.beginPath();
      ctx.arc(beamHalfLen, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = state.appraisal === "challenge" ? "#4FB286" : state.appraisal === "balancing" ? "#F4A261" : "#E76F51";
      ctx.beginPath();
      ctx.arc(cx, fulcrumY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#3E2F2B";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#FFF8F0";
      ctx.beginPath();
      ctx.arc(cx, fulcrumY, 10, 0, Math.PI * 2);
      ctx.fill();
      const drawPan = (endX, endY, panX, panY, tint, borderTint, isRight) => {
        ctx.strokeStyle = "#6E5952";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(endX, endY + 6);
        ctx.lineTo(panX - panRadius * 0.78, panY - 2);
        ctx.moveTo(endX, endY + 6);
        ctx.lineTo(panX + panRadius * 0.78, panY - 2);
        ctx.stroke();
        if (isRight && state.isDraggingCard) {
          ctx.save();
          ctx.strokeStyle = state.dragOverRightPan ? "#2E8B63" : "#4FB286";
          ctx.lineWidth = state.dragOverRightPan ? 4 : 2.5;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(panX, panY - 26, panRadius + 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = tint;
        ctx.strokeStyle = borderTint;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(panX - panRadius, panY - 2);
        ctx.quadraticCurveTo(panX, panY + 26, panX + panRadius, panY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFDF9";
        this.roundRect(ctx, panX - panRadius - 4, panY - 8, (panRadius + 4) * 2, 10, 5);
        ctx.fill();
        ctx.stroke();
      };
      drawPan(leftEndX, leftEndY, leftPanX, leftPanY, "#FFD2C6", "#3E2F2B", false);
      drawPan(rightEndX, rightEndY, rightPanX, rightPanY, "#C9F0DF", "#3E2F2B", true);
      if (state.screen === "playing") {
        this.drawWeightPill(
          ctx,
          leftPanX,
          leftPanY + 28,
          `Fear Weight: ${state.fearWeight}`,
          "#FFE4DC",
          "#B54328"
        );
        this.drawWeightPill(
          ctx,
          rightPanX,
          rightPanY + 28,
          `Evidence: ${state.reframeWeight} / ${state.fearWeight}`,
          state.reframeWeight >= state.fearWeight ? "#DFF6EC" : "#FFF4E6",
          state.reframeWeight >= state.fearWeight ? "#1F6B49" : "#6E5952"
        );
      }
      if (state.layer && state.screen === "playing") {
        this.drawThoughtBubble(
          ctx,
          leftPanX,
          leftPanY - 14,
          state.layer.distortionLabel,
          state.layer.anxiousThought,
          Math.min(w * (isNarrow ? 0.44 : 0.3), 290),
          isShort
        );
      }
      if (state.screen === "playing") {
        this.drawPlacedWeights(ctx, rightPanX, rightPanY - 10, state.placedWeights, panRadius);
      }
    }
    drawWeightPill(ctx, x, y, text, bg, fg) {
      ctx.save();
      ctx.font = '700 12.5px "Varela Round", sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = tw + 18;
      const ph = 24;
      this.roundRect(ctx, x - pw / 2, y - ph / 2, pw, ph, 12);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = "rgba(62, 47, 43, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y + 0.5);
      ctx.restore();
    }
    drawThoughtBubble(ctx, panX, bottomY, distortionLabel, thoughtText, maxWidth, isShort) {
      ctx.save();
      const fontSize = isShort ? 12 : 13.5;
      ctx.font = `400 ${fontSize}px "Varela Round", sans-serif`;
      const padX = 14;
      const innerW = Math.max(130, maxWidth - padX * 2);
      const lines = this.wrapText(ctx, `"${thoughtText}"`, innerW);
      const lineH = fontSize * 1.32;
      const headerH = 22;
      const boxH = headerH + lines.length * lineH + 18;
      const boxW = innerW + padX * 2;
      const bx = Math.max(12, panX - boxW * 0.58);
      const by = bottomY - boxH - 10;
      ctx.fillStyle = "#FFF3EE";
      ctx.strokeStyle = "#E76F51";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(panX, bottomY - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this.roundRect(ctx, bx, by, boxW, boxH, 18);
      ctx.fillStyle = "rgba(255, 245, 240, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#E76F51";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      const badgeText = distortionLabel.toUpperCase();
      ctx.font = '700 10.5px "Varela Round", sans-serif';
      const bw = ctx.measureText(badgeText).width + 14;
      this.roundRect(ctx, bx + padX, by + 8, bw, 18, 9);
      ctx.fillStyle = "#FFE0D4";
      ctx.fill();
      ctx.fillStyle = "#B54328";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, bx + padX + 7, by + 17.5);
      ctx.font = `400 ${fontSize}px "Varela Round", sans-serif`;
      ctx.fillStyle = "#3E2F2B";
      ctx.textBaseline = "top";
      let ty = by + headerH + 9;
      for (const line of lines) {
        ctx.fillText(line, bx + padX, ty);
        ty += lineH;
      }
      ctx.restore();
    }
    drawPlacedWeights(ctx, panX, panTopY, weights, panRadius) {
      ctx.save();
      if (weights.length === 0) {
        const hint = "Drop Reframes Here";
        ctx.font = '700 12px "Varela Round", sans-serif';
        const tw = ctx.measureText(hint).width;
        const pw = tw + 18;
        const ph = 24;
        this.roundRect(ctx, panX - pw / 2, panTopY - ph - 8, pw, ph, 12);
        ctx.fillStyle = "rgba(255, 250, 244, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "#84C7AE";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#2B6E50";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(hint, panX, panTopY - ph / 2 - 7.5);
        ctx.restore();
        return;
      }
      const blockH = 26;
      const gap = 5;
      const maxBlockW = Math.max(118, panRadius * 1.9);
      weights.forEach((wItem, idx) => {
        const targetY = panTopY - (idx + 1) * (blockH + gap);
        const dropOffset = (1 - wItem.dropProgress) * 48;
        const y = targetY - dropOffset;
        const bw = Math.min(maxBlockW, 110 + wItem.weight * 12);
        this.roundRect(ctx, panX - bw / 2, y, bw, blockH, 12);
        ctx.fillStyle = wItem.kind === "strong" ? "#4FB286" : wItem.kind === "tool" ? "#6BBF9B" : "#84C7AE";
        ctx.fill();
        ctx.strokeStyle = "#265E46";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#FFFDF9";
        ctx.font = '700 12px "Varela Round", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const label = `${wItem.label} (+${wItem.weight})`;
        ctx.fillText(label, panX, y + blockH / 2 + 0.5, bw - 12);
      });
      ctx.restore();
    }
    drawDistractions(ctx, w, h, distractions, time) {
      ctx.save();
      for (const d of distractions) {
        const px = d.x * w;
        const py = d.y * h + Math.sin(time * 3 + d.id) * 4;
        ctx.globalAlpha = Math.max(0, Math.min(1, d.alpha));
        ctx.font = '700 12px "Varela Round", sans-serif';
        const tw = ctx.measureText(d.text).width;
        const bw = Math.max(d.radius * 2, tw + 24);
        const bh = 32;
        this.roundRect(ctx, px - bw / 2, py - bh / 2, bw, bh, 16);
        ctx.fillStyle = "rgba(255, 240, 224, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "#E76F51";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#8E3E26";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.text, px, py + 0.5);
      }
      ctx.restore();
    }
    drawParticles(ctx, particles) {
      ctx.save();
      for (const p of particles) {
        const ratio = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = ratio;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * ratio), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    wrapText(ctx, text, maxWidth) {
      const words = text.split(" ");
      const lines = [];
      let current = "";
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (ctx.measureText(candidate).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      if (current) lines.push(current);
      return lines;
    }
    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  };

  // src/main.ts
  var SAVE_KEY = "pulse_perspective_progress_v1";
  var PulsePerspectiveGame = class {
    canvas;
    portraitCanvas;
    ecgCanvas;
    renderer = new StudioRenderer();
    audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: "pulse_perspective_muted"
    });
    modals;
    // DOM references
    uiLayer;
    titleScreen;
    titleScenariosEl;
    cardTrayEl;
    toolkitRowEl;
    dragGhostEl;
    feedbackToastEl;
    hudScenarioName;
    hudLayerProgress;
    hudBpm;
    hudAppraisal;
    hudTimer;
    hudScore;
    triThoughtEl;
    triFeelingEl;
    triActionEl;
    triNodes;
    muteBtn;
    dockPromptEl;
    // Game state
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    selectedScenarioIdx = 0;
    scenario = SCENARIOS[0];
    layerIdx = 0;
    score = 0;
    lives = 3;
    timeRemaining = 90;
    paused = false;
    time = 0;
    // Physics & physiology
    scaleAngle = -0.24;
    // radians
    scaleVelocity = 0;
    fearWeight = 5;
    reframeWeight = 0;
    bpm = 122;
    targetBpm = 122;
    appraisal = "threat";
    expression = 0;
    // 0 nervous, 1 curious, 2 calm, 3 confident
    placedWeights = [];
    usedCardIds = /* @__PURE__ */ new Set();
    hintedCardId = null;
    layerAdvancing = false;
    layerAdvanceTimer = 0;
    // Distractions & particles
    distractions = [];
    nextDistractionId = 1;
    distractionCooldown = 4.5;
    heartbeatTimer = 0;
    clockTickTimer = 0;
    particles = [];
    toastTimer = 0;
    // Dragging state
    draggingCard = null;
    dragStartX = 0;
    dragStartY = 0;
    dragMoved = false;
    dragOverRightPan = false;
    activePointerId = null;
    // Audio readiness
    audioUnlocked = false;
    rafId = null;
    lastFrameMs = 0;
    constructor() {
      this.canvas = document.getElementById("studio-canvas");
      this.portraitCanvas = document.getElementById("portrait-canvas");
      this.ecgCanvas = document.getElementById("ecg-canvas");
      this.uiLayer = document.getElementById("ui-layer");
      this.titleScreen = document.getElementById("title-screen");
      this.titleScenariosEl = document.getElementById("title-scenarios");
      this.cardTrayEl = document.getElementById("card-tray");
      this.toolkitRowEl = document.getElementById("toolkit-row");
      this.dragGhostEl = document.getElementById("drag-ghost");
      this.feedbackToastEl = document.getElementById("feedback-toast");
      this.hudScenarioName = document.getElementById("hud-scenario-name");
      this.hudLayerProgress = document.getElementById("hud-layer-progress");
      this.hudBpm = document.getElementById("hud-bpm");
      this.hudAppraisal = document.getElementById("hud-appraisal");
      this.hudTimer = document.getElementById("hud-timer");
      this.hudScore = document.getElementById("hud-score");
      this.triThoughtEl = document.getElementById("tri-thought-text");
      this.triFeelingEl = document.getElementById("tri-feeling-text");
      this.triActionEl = document.getElementById("tri-action-text");
      this.triNodes = [
        document.getElementById("tri-thought"),
        document.getElementById("tri-feeling"),
        document.getElementById("tri-action")
      ];
      this.muteBtn = document.getElementById("btn-mute");
      this.dockPromptEl = document.getElementById("dock-prompt");
      this.modals = createModalController(
        document.getElementById("modal-backdrop"),
        document.getElementById("modal-card"),
        (isOpen) => {
          if (this.screen === "playing") {
            this.uiLayer.classList.toggle("hidden", isOpen);
          }
        }
      );
      this.bindEvents();
      this.exposeWindowHandle();
    }
    async init() {
      this.resizeCanvas();
      window.addEventListener("resize", () => this.resizeCanvas());
      const [loadedSave] = await Promise.all([
        loadState(SAVE_KEY, DEFAULT_SAVE),
        this.renderer.loadAssets(),
        this.audio.load({
          bgm: "assets/audio/studio_bgm.mp3",
          pick: "assets/audio/sfx_card_pick.wav",
          good: "assets/audio/sfx_reframe_good.wav",
          weak: "assets/audio/sfx_reframe_weak.wav",
          tip: "assets/audio/sfx_scale_tip.wav",
          heartbeat: "assets/audio/sfx_heartbeat.wav",
          tick: "assets/audio/sfx_clock_tick.wav",
          breath: "assets/audio/sfx_breath_chime.wav",
          complete: "assets/audio/sfx_level_complete.wav"
        }),
        document.fonts ? document.fonts.ready : Promise.resolve()
      ]);
      this.hydrateSave(loadedSave);
      this.renderTitleScenarios();
      this.updateMuteButton();
      this.updateDockPromptForPointer();
      registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12e3 });
      this.lastFrameMs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastFrameMs) / 1e3));
        this.lastFrameMs = now;
        this.step(dt);
        this.render();
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    hydrateSave(raw) {
      if (!raw || typeof raw !== "object") {
        this.save = structuredClone(DEFAULT_SAVE);
        return;
      }
      this.save = {
        schemaVersion: 1,
        completedScenarios: Array.isArray(raw.completedScenarios) ? [...raw.completedScenarios] : [],
        unlockedTools: Array.isArray(raw.unlockedTools) ? [...raw.unlockedTools] : [],
        seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
        tutorialCompleted: Boolean(raw.tutorialCompleted),
        highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0
      };
    }
    persistSave() {
      this.save.highScore = Math.max(this.save.highScore, this.score);
      void saveState(SAVE_KEY, this.save);
    }
    unlockAudioOnGesture() {
      if (this.audioUnlocked) return;
      this.audioUnlocked = true;
      this.audio.unlock();
      this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
    }
    updateMuteButton() {
      this.muteBtn.textContent = this.audio.isMuted() ? "Muted" : "Sound On";
    }
    updateDockPromptForPointer() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      this.dockPromptEl.textContent = isCoarse ? "Tap or drag a Reframe Card onto the right pan to tip the scale!" : "Click or drag an evidence-based Reframe Card onto the right pan!";
    }
    bindEvents() {
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.unlockAudioOnGesture();
        this.audio.playSfx("pick");
        this.startScenario(this.selectedScenarioIdx);
      });
      document.getElementById("btn-title-guide")?.addEventListener("click", () => {
        this.unlockAudioOnGesture();
        this.audio.playSfx("pick");
        this.modals.showGlossary(this.save.seenConcepts, () => {
        });
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.unlockAudioOnGesture();
        this.audio.playSfx("pick");
        this.paused = true;
        this.modals.showGlossary(this.save.seenConcepts, () => {
          this.paused = false;
        });
      });
      this.muteBtn.addEventListener("click", () => {
        this.unlockAudioOnGesture();
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      document.getElementById("btn-menu")?.addEventListener("click", () => {
        this.unlockAudioOnGesture();
        this.audio.playSfx("pick");
        this.returnToTitle();
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        this.unlockAudioOnGesture();
        if (this.screen !== "playing" || this.paused) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.tryDismissDistraction(x, y, rect.width, rect.height);
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.draggingCard || e.pointerId !== this.activePointerId) return;
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;
        if (!this.dragMoved && Math.hypot(dx, dy) > 10) {
          this.dragMoved = true;
          this.dragGhostEl.textContent = this.draggingCard.text;
          this.dragGhostEl.classList.remove("hidden");
        }
        if (this.dragMoved) {
          this.dragGhostEl.style.left = `${e.clientX}px`;
          this.dragGhostEl.style.top = `${e.clientY}px`;
          this.dragOverRightPan = this.isPointOverRightPan(e.clientX, e.clientY);
        }
      });
      window.addEventListener("pointerup", (e) => {
        if (!this.draggingCard || e.pointerId !== this.activePointerId) return;
        const card = this.draggingCard;
        const wasDrag = this.dragMoved;
        const overRight = this.isPointOverRightPan(e.clientX, e.clientY);
        this.draggingCard = null;
        this.activePointerId = null;
        this.dragMoved = false;
        this.dragOverRightPan = false;
        this.dragGhostEl.classList.add("hidden");
        if (!wasDrag || overRight) {
          this.applyReframeCard(card);
        }
      });
      window.addEventListener("pointercancel", () => {
        this.draggingCard = null;
        this.activePointerId = null;
        this.dragMoved = false;
        this.dragOverRightPan = false;
        this.dragGhostEl.classList.add("hidden");
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.unlockAudioOnGesture();
          this.startScenario(this.selectedScenarioIdx);
          return;
        }
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (this.screen === "playing" && !this.paused && !this.modals.isOpen()) {
          const layer = this.getCurrentLayer();
          if (!layer) return;
          const idx = Number(e.key) - 1;
          if (idx >= 0 && idx < layer.cards.length) {
            const card = layer.cards[idx];
            if (!this.usedCardIds.has(card.id)) {
              this.unlockAudioOnGesture();
              this.applyReframeCard(card);
            }
            return;
          }
          if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            const nextCard = layer.cards.find((c) => !this.usedCardIds.has(c.id));
            if (nextCard) {
              e.preventDefault();
              this.unlockAudioOnGesture();
              this.applyReframeCard(nextCard);
            }
          }
        }
      });
    }
    resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
    }
    renderTitleScenarios() {
      this.titleScenariosEl.innerHTML = SCENARIOS.map((sc, i) => {
        const selected = i === this.selectedScenarioIdx ? "selected" : "";
        const completed = this.save.completedScenarios.includes(sc.id) ? "completed" : "";
        return `
        <button class="scenario-chip ${selected} ${completed}" data-idx="${i}" type="button">
          <strong>${sc.shortTitle}</strong>
          <span style="font-size:11px;color:#6E5952;">${sc.layers.length} Thoughts</span>
        </button>
      `;
      }).join("");
      this.titleScenariosEl.querySelectorAll(".scenario-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.unlockAudioOnGesture();
          this.audio.playSfx("pick");
          this.selectedScenarioIdx = Number(btn.dataset.idx) || 0;
          this.renderTitleScenarios();
        });
      });
    }
    returnToTitle() {
      this.modals.close();
      this.screen = "title";
      this.paused = false;
      this.distractions = [];
      this.uiLayer.classList.add("hidden");
      this.titleScreen.classList.remove("hidden");
      this.renderTitleScenarios();
    }
    startScenario(index) {
      this.selectedScenarioIdx = Math.max(0, Math.min(SCENARIOS.length - 1, index));
      this.scenario = SCENARIOS[this.selectedScenarioIdx];
      this.screen = "playing";
      this.layerIdx = 0;
      this.score = 0;
      this.lives = 3;
      this.timeRemaining = this.scenario.durationSec;
      this.bpm = this.scenario.startBpm;
      this.targetBpm = this.scenario.startBpm;
      this.distractions = [];
      this.particles = [];
      this.layerAdvancing = false;
      this.paused = false;
      this.titleScreen.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
      this.hudScenarioName.textContent = this.scenario.title;
      this.loadLayer(0);
      this.renderToolkit();
      if (!this.save.tutorialCompleted && this.selectedScenarioIdx === 0) {
        this.paused = true;
        this.modals.showTutorial(() => {
          this.save.tutorialCompleted = true;
          this.markConceptSeen("arousal_appraisal");
          this.markConceptSeen("thought_triangle");
          this.persistSave();
          this.paused = false;
          this.maybeShowLayerConcept();
        });
      } else {
        this.maybeShowLayerConcept();
      }
    }
    getCurrentLayer() {
      return this.scenario.layers[this.layerIdx] ?? null;
    }
    loadLayer(idx) {
      this.layerIdx = idx;
      const layer = this.getCurrentLayer();
      if (!layer) return;
      this.fearWeight = layer.fearWeight;
      this.reframeWeight = 0;
      this.placedWeights = [];
      this.usedCardIds.clear();
      this.hintedCardId = null;
      this.layerAdvancing = false;
      this.layerAdvanceTimer = 0;
      this.scaleAngle = -0.25;
      this.scaleVelocity = -0.35;
      this.updateAppraisalState();
      this.renderCardTray();
      this.updateHud();
    }
    markConceptSeen(id) {
      if (!this.save.seenConcepts.includes(id)) {
        this.save.seenConcepts.push(id);
      }
    }
    maybeShowLayerConcept() {
      const layer = this.getCurrentLayer();
      if (!layer?.conceptId) return;
      if (this.save.seenConcepts.includes(layer.conceptId)) return;
      this.paused = true;
      const cid = layer.conceptId;
      this.markConceptSeen(cid);
      this.persistSave();
      this.modals.showConcept(cid, () => {
        this.paused = false;
      });
    }
    renderCardTray() {
      const layer = this.getCurrentLayer();
      if (!layer) return;
      this.cardTrayEl.innerHTML = layer.cards.map((card) => {
        const used = this.usedCardIds.has(card.id);
        const isHinted = this.hintedCardId === card.id && !used;
        const tagClass = used ? card.kind === "trap" ? "trap-revealed" : "good-revealed" : "";
        const tagText = used ? card.kind === "trap" ? `${card.tag} (${card.weight})` : `${card.tag} (+${card.weight})` : card.kind === "trap" ? "Inner Reflex" : card.tag;
        return `
          <button
            class="reframe-card ${used ? "used" : ""} ${isHinted ? "hint-glow" : ""}"
            data-card-id="${card.id}"
            type="button"
            ${used ? "disabled" : ""}
          >
            <div class="card-top-row">
              <span class="card-tag ${tagClass}">${tagText}</span>
              ${isHinted ? '<span class="card-tag good-revealed">\u2605 Best Cue</span>' : ""}
            </div>
            <div class="card-text">${card.text}</div>
          </button>
        `;
      }).join("");
      this.cardTrayEl.querySelectorAll(".reframe-card").forEach((btn) => {
        btn.addEventListener("pointerdown", (e) => {
          this.unlockAudioOnGesture();
          const cid = btn.dataset.cardId;
          const card = layer.cards.find((c) => c.id === cid);
          if (!card || this.usedCardIds.has(card.id) || this.paused || this.layerAdvancing) return;
          this.audio.playSfx("pick", { volume: 0.45 });
          this.draggingCard = card;
          this.activePointerId = e.pointerId;
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
          this.dragMoved = false;
          this.dragOverRightPan = false;
        });
      });
    }
    renderToolkit() {
      const allTools = ["box_breathing", "grounding_54321", "cue_cards"];
      this.toolkitRowEl.innerHTML = allTools.map((tid) => {
        const unlocked = this.save.unlockedTools.includes(tid);
        const meta = TOOL_META[tid];
        return `
          <button
            class="btn btn-soft ${unlocked ? "active-tool" : ""}"
            data-tool="${tid}"
            type="button"
            title="${unlocked ? meta.desc : "Complete scenarios to unlock!"}"
            ${unlocked ? "" : 'disabled style="opacity:0.55;cursor:not-allowed;"'}
          >
            ${unlocked ? meta.short : `\u{1F512} ${meta.short}`}
          </button>
        `;
      }).join("");
      this.toolkitRowEl.querySelectorAll("button[data-tool]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tid = btn.dataset.tool;
          if (!this.save.unlockedTools.includes(tid) || this.paused || this.layerAdvancing) return;
          this.unlockAudioOnGesture();
          this.activateCopingTool(tid);
        });
      });
    }
    activateCopingTool(tid) {
      if (tid === "box_breathing") {
        this.paused = true;
        this.modals.showBoxBreathing(
          () => this.audio.playSfx("breath", { volume: 0.45 }),
          () => {
            this.paused = false;
            this.timeRemaining = Math.min(this.scenario.durationSec, this.timeRemaining + 14);
            this.reframeWeight += 2;
            this.placedWeights.push({
              id: `tool_breath_${Date.now()}`,
              label: "Box Breath",
              weight: 2,
              kind: "tool",
              dropProgress: 0
            });
            this.scaleVelocity += 0.9;
            this.score += 35;
            this.audio.playSfx("good");
            this.showToast("Box Breathing steadied your pulse (+14s buffer & +2 counterweight)!", "good");
            this.checkLayerTipped();
          },
          () => {
            this.paused = false;
          }
        );
      } else if (tid === "grounding_54321") {
        this.paused = true;
        this.modals.showGrounding(
          () => this.audio.playSfx("pick", { volume: 0.5 }),
          () => {
            this.paused = false;
            this.distractions = [];
            this.reframeWeight += 2;
            this.placedWeights.push({
              id: `tool_ground_${Date.now()}`,
              label: "Grounded",
              weight: 2,
              kind: "tool",
              dropProgress: 0
            });
            this.scaleVelocity += 0.9;
            this.score += 35;
            this.audio.playSfx("good");
            this.showToast("5-4-3-2-1 Grounding cleared distractions & added +2 focus!", "good");
            this.checkLayerTipped();
          },
          () => {
            this.paused = false;
          }
        );
      } else if (tid === "cue_cards") {
        const layer = this.getCurrentLayer();
        if (!layer) return;
        const best = layer.cards.find((c) => c.kind === "strong" && !this.usedCardIds.has(c.id));
        if (best) {
          this.hintedCardId = best.id;
          this.audio.playSfx("breath", { volume: 0.45 });
          this.renderCardTray();
          this.showToast("Cue Card highlighted the strongest evidence-based reframe!", "good");
        } else {
          this.showToast("You already found the strongest reframe on this thought!", "good");
        }
      }
    }
    isPointOverRightPan(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const g = this.renderer.lastScaleGeo;
      const dist = Math.hypot(x - g.rightPanX, y - (g.rightPanY - 24));
      return dist <= g.panRadius + 65;
    }
    applyReframeCard(card) {
      if (this.usedCardIds.has(card.id) || this.layerAdvancing) return;
      this.usedCardIds.add(card.id);
      if (card.kind === "trap" || card.weight <= 0) {
        this.fearWeight += 1;
        this.lives = Math.max(1, this.lives - 1);
        this.scaleVelocity -= 1.1;
        this.bpm = Math.min(144, this.bpm + 6);
        this.audio.playSfx("weak");
        this.showToast(card.feedback, "warn");
        navigator.vibrate?.(25);
      } else {
        this.reframeWeight += card.weight;
        this.score += card.kind === "strong" ? 120 : 70;
        this.placedWeights.push({
          id: card.id,
          label: card.tag,
          weight: card.weight,
          kind: card.kind,
          dropProgress: 0
        });
        this.scaleVelocity += 0.8 + card.weight * 0.22;
        this.audio.playSfx("good");
        this.showToast(card.feedback, "good");
        navigator.vibrate?.(12);
        this.spawnParticles(
          this.renderer.lastScaleGeo.rightPanX,
          this.renderer.lastScaleGeo.rightPanY - 20,
          card.kind === "strong" ? 18 : 10
        );
      }
      this.updateAppraisalState();
      this.renderCardTray();
      this.updateHud();
      this.checkLayerTipped();
    }
    checkLayerTipped() {
      this.updateAppraisalState();
      this.updateHud();
      if (this.reframeWeight >= this.fearWeight && !this.layerAdvancing) {
        this.layerAdvancing = true;
        this.layerAdvanceTimer = 1.45;
        this.score += 100;
        this.audio.playSfx("tip");
        this.distractions.forEach((d) => {
          d.dismissing = true;
        });
        this.spawnParticles(
          this.renderer.lastScaleGeo.cx,
          this.renderer.lastScaleGeo.fulcrumY - 20,
          28
        );
        this.showToast("Scale tipped! Arousal shifted into focused excitement!", "good");
      }
    }
    completeScenario(won) {
      this.screen = won ? "victory" : "gameover";
      this.paused = true;
      let newlyUnlockedTool = null;
      if (won) {
        this.score += Math.round(this.timeRemaining * 4);
        this.audio.playSfx("complete");
        if (!this.save.completedScenarios.includes(this.scenario.id)) {
          this.save.completedScenarios.push(this.scenario.id);
        }
        if (!this.save.unlockedTools.includes(this.scenario.unlockTool)) {
          this.save.unlockedTools.push(this.scenario.unlockTool);
          newlyUnlockedTool = this.scenario.unlockToolName;
          if (this.scenario.unlockTool === "box_breathing") {
            this.markConceptSeen("box_breathing");
          } else if (this.scenario.unlockTool === "grounding_54321") {
            this.markConceptSeen("grounding_54321");
          }
        }
        this.persistSave();
      } else {
        this.audio.playSfx("weak");
      }
      const hasNextScenario = this.selectedScenarioIdx < SCENARIOS.length - 1;
      this.modals.showScenarioResult({
        won,
        scenario: this.scenario,
        score: this.score,
        finalBpm: this.bpm,
        hasNextScenario,
        newlyUnlockedTool,
        onNext: () => this.startScenario(this.selectedScenarioIdx + 1),
        onReplay: () => this.startScenario(this.selectedScenarioIdx),
        onMenu: () => this.returnToTitle()
      });
    }
    updateAppraisalState() {
      const ratio = this.fearWeight > 0 ? this.reframeWeight / this.fearWeight : 1;
      if (ratio >= 1) {
        this.appraisal = "challenge";
        this.expression = 3;
        this.targetBpm = this.scenario.targetBpm;
      } else if (ratio >= 0.45) {
        this.appraisal = "balancing";
        this.expression = ratio >= 0.72 ? 2 : 1;
        this.targetBpm = this.scenario.startBpm - (this.scenario.startBpm - this.scenario.targetBpm) * ratio * 0.8;
      } else {
        this.appraisal = "threat";
        this.expression = 0;
        this.targetBpm = this.scenario.startBpm + Math.max(0, this.distractions.length * 2);
      }
    }
    updateHud() {
      const layer = this.getCurrentLayer();
      this.hudLayerProgress.textContent = `Thought ${this.layerIdx + 1} of ${this.scenario.layers.length}`;
      this.hudBpm.textContent = `${Math.round(this.bpm)} BPM`;
      this.hudTimer.textContent = `${Math.max(0, Math.ceil(this.timeRemaining))}s`;
      this.hudTimer.classList.toggle("urgent", this.timeRemaining <= 15);
      this.hudScore.textContent = `${this.score}`;
      this.hudAppraisal.className = "appraisal-tag";
      if (this.appraisal === "challenge") {
        this.hudAppraisal.classList.add("appraisal-challenge");
        this.hudAppraisal.textContent = "Excited Focus";
      } else if (this.appraisal === "balancing") {
        this.hudAppraisal.classList.add("appraisal-balancing");
        this.hudAppraisal.textContent = "Balancing...";
      } else {
        this.hudAppraisal.classList.add("appraisal-threat");
        this.hudAppraisal.textContent = "Threat Mode";
      }
      if (layer) {
        const tri = this.appraisal === "challenge" ? layer.challengeTriangle : layer.threatTriangle;
        this.triThoughtEl.textContent = tri.thought;
        this.triFeelingEl.textContent = tri.feeling;
        this.triActionEl.textContent = tri.action;
        this.triNodes.forEach((n) => n.classList.toggle("reframed", this.appraisal === "challenge"));
      }
      this.renderer.drawPortrait(this.portraitCanvas, this.expression);
    }
    showToast(msg, tone) {
      this.feedbackToastEl.textContent = msg;
      this.feedbackToastEl.className = tone;
      this.toastTimer = 4.2;
    }
    spawnParticles(x, y, count) {
      const colors = ["#4FB286", "#F4A261", "#FFD8BE", "#E76F51", "#84C7AE"];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 45,
          size: 3.5 + Math.random() * 4,
          color: colors[i % colors.length],
          life: 0.7 + Math.random() * 0.5,
          maxLife: 1.2
        });
      }
    }
    tryDismissDistraction(x, y, w, h) {
      for (const d of this.distractions) {
        if (d.dismissing) continue;
        const px = d.x * w;
        const py = d.y * h;
        if (Math.abs(x - px) < 76 && Math.abs(y - py) < 28) {
          d.dismissing = true;
          this.score += 15;
          this.audio.playSfx("pick", { volume: 0.4, rate: 1.2 });
          this.spawnParticles(px, py, 8);
          this.updateAppraisalState();
          this.updateHud();
          return;
        }
      }
    }
    spawnDistraction() {
      if (this.scenario.distractionTheme === "none" && this.layerIdx === 0) return;
      if (this.distractions.length >= 3 || this.appraisal === "challenge") return;
      const phrases = this.scenario.distractionPhrases;
      if (!phrases.length) return;
      const text = phrases[Math.floor(Math.random() * phrases.length)];
      const fromLeft = Math.random() < 0.5;
      this.distractions.push({
        id: this.nextDistractionId++,
        text,
        x: fromLeft ? 0.14 + Math.random() * 0.12 : 0.74 + Math.random() * 0.12,
        y: 0.25 + Math.random() * 0.2,
        vx: (fromLeft ? 1 : -1) * 8e-3,
        vy: 4e-3,
        radius: 46,
        alpha: 0.05,
        dismissing: false
      });
      this.updateAppraisalState();
    }
    step(dt) {
      this.time += dt;
      if (this.screen === "title") {
        this.scaleAngle = Math.sin(this.time * 1.1) * 0.12;
        this.bpm = 96 + Math.sin(this.time * 0.8) * 6;
        this.renderer.stepEcg(dt, this.bpm);
        return;
      }
      this.bpm += (this.targetBpm - this.bpm) * Math.min(1, dt * 2.5);
      this.renderer.stepEcg(dt, this.bpm);
      for (const pw of this.placedWeights) {
        if (pw.dropProgress < 1) {
          pw.dropProgress = Math.min(1, pw.dropProgress + dt * 4.2);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 190 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      const diff = this.reframeWeight - this.fearWeight;
      const targetAngle = Math.max(-0.34, Math.min(0.28, diff / Math.max(1, this.fearWeight) * 0.28));
      const stiffness = 26;
      const damping = 5.4;
      const accel = (targetAngle - this.scaleAngle) * stiffness - this.scaleVelocity * damping;
      this.scaleVelocity += accel * dt;
      this.scaleAngle += this.scaleVelocity * dt;
      if (this.paused || this.screen !== "playing") return;
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.feedbackToastEl.classList.add("hidden");
        }
      }
      if (this.layerAdvancing) {
        this.layerAdvanceTimer -= dt;
        if (this.layerAdvanceTimer <= 0) {
          if (this.layerIdx + 1 < this.scenario.layers.length) {
            this.loadLayer(this.layerIdx + 1);
            this.maybeShowLayerConcept();
          } else {
            this.completeScenario(true);
          }
        }
        return;
      }
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.updateHud();
        this.completeScenario(false);
        return;
      }
      const beatInterval = 60 / Math.max(60, this.bpm);
      this.heartbeatTimer += dt;
      if (this.heartbeatTimer >= beatInterval) {
        this.heartbeatTimer = 0;
        if (this.appraisal === "threat") {
          this.audio.playSfx("heartbeat", { volume: 0.22, minGapMs: 350 });
        }
      }
      if (this.scenario.distractionTheme === "clock" && this.appraisal !== "challenge") {
        this.clockTickTimer += dt;
        if (this.clockTickTimer >= 1.5) {
          this.clockTickTimer = 0;
          this.audio.playSfx("tick", { volume: 0.16, minGapMs: 900 });
        }
      }
      this.distractionCooldown -= dt;
      if (this.distractionCooldown <= 0) {
        this.distractionCooldown = this.scenario.distractionTheme === "none" ? 7.5 : 5.2;
        this.spawnDistraction();
      }
      for (let i = this.distractions.length - 1; i >= 0; i--) {
        const d = this.distractions[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.dismissing) {
          d.alpha -= dt * 2.8;
          if (d.alpha <= 0) this.distractions.splice(i, 1);
        } else {
          d.alpha = Math.min(0.95, d.alpha + dt * 1.4);
          if (d.y > 0.56) d.dismissing = true;
        }
      }
      this.updateHud();
    }
    render() {
      this.renderer.drawStudio(this.canvas, {
        time: this.time,
        angle: this.scaleAngle,
        appraisal: this.appraisal,
        fearWeight: this.fearWeight,
        reframeWeight: this.reframeWeight,
        layer: this.getCurrentLayer(),
        placedWeights: this.placedWeights,
        distractions: this.distractions,
        particles: this.particles,
        isDraggingCard: this.dragMoved,
        dragOverRightPan: this.dragOverRightPan,
        bpm: this.bpm,
        screen: this.screen
      });
      if (this.screen === "playing") {
        this.renderer.drawEcg(this.ecgCanvas, this.appraisal);
      }
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        scenarioId: this.scenario.id,
        layerIndex: this.layerIdx,
        bpm: Math.round(this.bpm),
        appraisal: this.appraisal,
        fearWeight: this.fearWeight,
        reframeWeight: this.reframeWeight,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        paused: this.paused,
        player: {
          expression: this.expression,
          unlockedTools: [...this.save.unlockedTools]
        }
      };
    }
    exposeWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        selectScenario(id) {
          const idx = SCENARIOS.findIndex((s) => s.id === id);
          if (idx >= 0) {
            self.startScenario(idx);
          }
        }
      };
    }
  };
  var game = new PulsePerspectiveGame();
  void game.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9tb2RhbHMudHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0RW50cnksIENvbmNlcHRJZCwgQ29waW5nVG9vbElkLCBTY2VuYXJpb0RlZiwgU2F2ZVByb2dyZXNzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY29tcGxldGVkU2NlbmFyaW9zOiBbXSxcbiAgdW5sb2NrZWRUb29sczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbiAgaGlnaFNjb3JlOiAwLFxufTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RW50cnk+ID0ge1xuICBhcm91c2FsX2FwcHJhaXNhbDoge1xuICAgIGlkOiAnYXJvdXNhbF9hcHByYWlzYWwnLFxuICAgIHRpdGxlOiAnQXJvdXNhbCB2cy4gQXBwcmFpc2FsJyxcbiAgICBiYWRnZTogJ0NvcmUgUHN5Y2hvbG9neScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIHBvdW5kaW5nIGhlYXJ0LCBidXR0ZXJmbGllcywgYW5kIHF1aWNrIGJyZWF0aHMgYXJlIGNhbGxlZCBwaHlzaWNhbCBhcm91c2FsLiBCeSB0aGVtc2VsdmVzLCB0aGV5IGFyZSBqdXN0IG5ldXRyYWwgZnVlbCEgWW91ciBicmFpblx1MjAxOXMgbGFiZWxcdTIwMTR5b3VyIGFwcHJhaXNhbFx1MjAxNGRlY2lkZXMgd2hldGhlciB0aGF0IGZ1ZWwgZmVlbHMgbGlrZSBwYW5pYyAoXCJUaHJlYXQhXCIpIG9yIHJlYWR5IGVuZXJneSAoXCJDaGFsbGVuZ2UhXCIpLicsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnQmVmb3JlIGEgc3BlZWNoIG9yIGdhbWUsIG5vdGljZSB5b3VyIGhlYXJ0YmVhdCBhbmQgdGVsbCB5b3Vyc2VsZjogXCJNeSBib2R5IGlzIHNlbmRpbmcgb3h5Z2VuIHRvIG15IGJyYWluIHRvIGhlbHAgbWUgcGVyZm9ybS5cIicsXG4gIH0sXG4gIGNhdGFzdHJvcGhpemluZzoge1xuICAgIGlkOiAnY2F0YXN0cm9waGl6aW5nJyxcbiAgICB0aXRsZTogJ0NhdGFzdHJvcGhpemluZycsXG4gICAgYmFkZ2U6ICdUaG91Z2h0IFRyYXAnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQ2F0YXN0cm9waGl6aW5nIGlzIHdoZW4geW91ciBicmFpbiBmYXN0LWZvcndhcmRzIHN0cmFpZ2h0IHRvIHRoZSB3b3JzdCBwb3NzaWJsZSBkaXNhc3Rlclx1MjAxNGxpa2UgYmVsaWV2aW5nIG9uZSBzdHVtYmxlZCB3b3JkIHdpbGwgcnVpbiB5b3VyIHdob2xlIHdlZWsuIFdlaWdoaW5nIGNhbG0sIHJlYWxpc3RpYyBldmlkZW5jZSBzaHJpbmtzIHRoZSBkaXNhc3RlciBiYWNrIHRvIHNpemUuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdBc2sgeW91cnNlbGY6IFwiV2hhdCBpcyB0aGUgbW9zdCByZWFsaXN0aWMgb3V0Y29tZSwgYW5kIGhvdyB3b3VsZCBJIGhhbmRsZSBhIHNtYWxsIHNsaXAtdXA/XCInLFxuICB9LFxuICB0aG91Z2h0X3RyaWFuZ2xlOiB7XG4gICAgaWQ6ICd0aG91Z2h0X3RyaWFuZ2xlJyxcbiAgICB0aXRsZTogJ1Rob3VnaHRcdTIwMTNGZWVsaW5nXHUyMDEzQWN0aW9uIFRyaWFuZ2xlJyxcbiAgICBiYWRnZTogJ0NvYWNoaW5nIFRvb2wnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnWW91ciBUaG91Z2h0cywgRmVlbGluZ3MsIGFuZCBBY3Rpb25zIGFyZSBjb25uZWN0ZWQgaW4gYSBsb29wLiBDaGFuZ2luZyBhIHBhbmlja2VkIHRob3VnaHQgKFwiSSB3aWxsIGZhaWxcIikgaW50byBhIGdyb3VuZGVkIG9uZSAoXCJJIHByZXBhcmVkIGFuZCBjYW4gdGFrZSBpdCBzdGVwIGJ5IHN0ZXBcIikgc2hpZnRzIHlvdXIgZmVlbGluZ3MgYW5kIHN0ZWFkaWVzIHlvdXIgYWN0aW9ucy4nLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1doZW4geW91IGZlZWwgc3R1Y2ssIGxvb2sgYXQgdGhlIFRob3VnaHQgY29ybmVyIGZpcnN0XHUyMDE0aXQgaXMgdGhlIGVhc2llc3QgY29ybmVyIG9mIHRoZSB0cmlhbmdsZSB0byBzdGVlci4nLFxuICB9LFxuICBib3hfYnJlYXRoaW5nOiB7XG4gICAgaWQ6ICdib3hfYnJlYXRoaW5nJyxcbiAgICB0aXRsZTogJ0JveCBCcmVhdGhpbmcgKDRcdTIwMTM0XHUyMDEzNFx1MjAxMzQpJyxcbiAgICBiYWRnZTogJ1VubG9ja2VkIFRvb2wnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQnJlYXRoZSBpbiBzbW9vdGhseSwgaG9sZCwgYnJlYXRoZSBvdXQgc21vb3RobHksIGFuZCBob2xkIGluIGVxdWFsIGJlYXRzLiBTdGVhZHkgZXhoYWxlcyBzaWduYWwgeW91ciBuZXJ2b3VzIHN5c3RlbSB0aGF0IHlvdSBhcmUgc2FmZSwga2VlcGluZyB5b3VyIGVuZXJneSBmb2N1c2VkIGluc3RlYWQgb2Ygc2NhdHRlcmVkLicsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnVHJhY2UgdGhlIGZvdXIgc2lkZXMgb2YgYSBkZXNrIG9yIG5vdGVib29rIGluIHlvdXIgbWluZCB3aGlsZSBicmVhdGhpbmcgcXVpZXRseSBiZWZvcmUgYSB0ZXN0LicsXG4gIH0sXG4gIGFsbF9vcl9ub3RoaW5nOiB7XG4gICAgaWQ6ICdhbGxfb3Jfbm90aGluZycsXG4gICAgdGl0bGU6ICdBbGwtb3ItTm90aGluZyBUaGlua2luZycsXG4gICAgYmFkZ2U6ICdUaG91Z2h0IFRyYXAnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQWxsLW9yLW5vdGhpbmcgdGhpbmtpbmcgdHJlYXRzIGV2ZXJ5dGhpbmcgYXMgMTAwJSBwZXJmZWN0IG9yIDEwMCUgZmFpbHVyZS4gR2V0dGluZyBzdHVjayBvbiBvbmUgaGFyZCBtYXRoIHF1ZXN0aW9uIGRvZXMgbm90IGVyYXNlIGV2ZXJ5dGhpbmcgZWxzZSB5b3Ugc3R1ZGllZCEnLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1JlcGxhY2Ugd29yZHMgbGlrZSBcImFsd2F5c1wiLCBcIm5ldmVyXCIsIG9yIFwicnVpbmVkXCIgd2l0aCBcIm9uIHRoaXMgb25lIHN0ZXBcIiBvciBcInNvIGZhci5cIicsXG4gIH0sXG4gIGdyb3VuZGluZ181NDMyMToge1xuICAgIGlkOiAnZ3JvdW5kaW5nXzU0MzIxJyxcbiAgICB0aXRsZTogJzUtNC0zLTItMSBHcm91bmRpbmcnLFxuICAgIGJhZGdlOiAnVW5sb2NrZWQgVG9vbCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdXaGVuIG5vaXN5IGRpc3RyYWN0aW9ucyBvciBcIndoYXQtaWZcIiBzcGlyYWxzIHB1bGwgeW91ciBmb2N1cyBhd2F5LCBuYW1pbmcgcmVhbCB0aGluZ3MgeW91IGNhbiBzZWUsIGhlYXIsIGFuZCBmZWVsIGJyaW5ncyB5b3VyIGF0dGVudGlvbiByaWdodCBiYWNrIHRvIHRoZSBwcmVzZW50IHJvb20uJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdQcmVzcyB5b3VyIGZlZXQgZmxhdCBvbiB0aGUgZmxvb3IgYW5kIG5vdGljZSB0aHJlZSBzb2xpZCBvYmplY3RzIGFyb3VuZCB5b3UgdG8gcXVpZXQgbWVudGFsIG5vaXNlLicsXG4gIH0sXG4gIG1pbmRfcmVhZGluZzoge1xuICAgIGlkOiAnbWluZF9yZWFkaW5nJyxcbiAgICB0aXRsZTogJ01pbmQgUmVhZGluZycsXG4gICAgYmFkZ2U6ICdUaG91Z2h0IFRyYXAnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnTWluZCByZWFkaW5nIGlzIGd1ZXNzaW5nIHRoYXQgb3RoZXIgcGVvcGxlIGFyZSBqdWRnaW5nIHlvdSBuZWdhdGl2ZWx5IHdpdGhvdXQgYW55IHByb29mLiBBIGp1ZGdlIHRha2luZyBub3RlcyBvciBhIHF1aWV0IGF1ZGllbmNlIHVzdWFsbHkgbWVhbnMgdGhleSBhcmUgcGF5aW5nIGF0dGVudGlvblx1MjAxNG5vdCBjcml0aWNpemluZyB5b3UhJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdTdGljayB0byBvYnNlcnZhYmxlIGZhY3RzOiBhIG5ldXRyYWwgZmFjZSBpcyBqdXN0IGEgbmV1dHJhbCBmYWNlLCBub3QgYSBiYWQgcmV2aWV3LicsXG4gIH0sXG4gIGV4Y2l0ZW1lbnRfcmVmcmFtZToge1xuICAgIGlkOiAnZXhjaXRlbWVudF9yZWZyYW1lJyxcbiAgICB0aXRsZTogJ1R1cm5pbmcgQW54aWV0eSBJbnRvIEV4Y2l0ZW1lbnQnLFxuICAgIGJhZGdlOiAnTWFzdGVyeSBTa2lsbCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdUcnlpbmcgdG8gZm9yY2UgeW91cnNlbGYgdG8gXCJjYWxtIGRvd25cIiBpcyBoYXJkIHdoZW4geW91ciBoZWFydCBpcyBhbHJlYWR5IHJhY2luZy4gQmVjYXVzZSBleGNpdGVtZW50IGFuZCBhbnhpZXR5IGFyZSBib3RoIGhpZ2gtZW5lcmd5IHN0YXRlcywgc2F5aW5nIFwiSSBhbSBleGNpdGVkIVwiIGlzIGEgbXVjaCBzbW9vdGhlciBicmlkZ2UuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdPdXQgbG91ZCBvciBpbiB5b3VyIGhlYWQsIHRyeSBzYXlpbmcgXCJJXHUyMDE5bSBleGNpdGVkIHRvIHNoYXJlIHdoYXQgSSBwcmFjdGljZWQhXCIgcmlnaHQgYmVmb3JlIHN0ZXBwaW5nIHVwLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVE9PTF9NRVRBOiBSZWNvcmQ8Q29waW5nVG9vbElkLCB7IG5hbWU6IHN0cmluZzsgc2hvcnQ6IHN0cmluZzsgZGVzYzogc3RyaW5nIH0+ID0ge1xuICBib3hfYnJlYXRoaW5nOiB7XG4gICAgbmFtZTogJ0JveCBCcmVhdGhpbmcnLFxuICAgIHNob3J0OiAnQnJlYXRoZScsXG4gICAgZGVzYzogJ1N0ZWFkaWVzIHB1bHNlLCBhZGRzICsxNHMgYnVmZmVyICYgKzIgY2FsbSBjb3VudGVyd2VpZ2h0LicsXG4gIH0sXG4gIGdyb3VuZGluZ181NDMyMToge1xuICAgIG5hbWU6ICc1LTQtMy0yLTEgR3JvdW5kaW5nJyxcbiAgICBzaG9ydDogJ0dyb3VuZCcsXG4gICAgZGVzYzogJ0NsZWFycyBhY3RpdmUgZGlzdHJhY3Rpb25zICYgYWRkcyArMiBmb2N1cyBjb3VudGVyd2VpZ2h0LicsXG4gIH0sXG4gIGN1ZV9jYXJkczoge1xuICAgIG5hbWU6ICdSZWZyYW1lIEN1ZSBDYXJkJyxcbiAgICBzaG9ydDogJ0N1ZSBDYXJkJyxcbiAgICBkZXNjOiAnSGlnaGxpZ2h0cyB0aGUgc3Ryb25nZXN0IGV2aWRlbmNlLWJhc2VkIHJlZnJhbWUgZm9yIHRoaXMgdGhvdWdodC4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFNDRU5BUklPUzogU2NlbmFyaW9EZWZbXSA9IFtcbiAge1xuICAgIGlkOiAncHJlc2VudGF0aW9uJyxcbiAgICBzaG9ydFRpdGxlOiAnMS4gQ2xhc3MgU3BlZWNoJyxcbiAgICB0aXRsZTogJ0NsYXNzIFNjaWVuY2UgUHJlc2VudGF0aW9uJyxcbiAgICBzZXR0aW5nOiAnRnJvbnQgb2YgN3RoLWdyYWRlIHNjaWVuY2UgY2xhc3Mgd2l0aCB5b3VyIHByb2plY3QgYm9hcmQuJyxcbiAgICBkdXJhdGlvblNlYzogOTAsXG4gICAgc3RhcnRCcG06IDEyMixcbiAgICB0YXJnZXRCcG06IDg4LFxuICAgIGRpc3RyYWN0aW9uVGhlbWU6ICdub25lJyxcbiAgICBkaXN0cmFjdGlvblBocmFzZXM6IFsnV2hpc3Blci4uLicsICdDaGFpciBzcXVlYWsuLi4nXSxcbiAgICB1bmxvY2tUb29sOiAnYm94X2JyZWF0aGluZycsXG4gICAgdW5sb2NrVG9vbE5hbWU6ICdCb3ggQnJlYXRoaW5nIFN0dWRpbycsXG4gICAgbGF5ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJlc18xJyxcbiAgICAgICAgZGlzdG9ydGlvbkxhYmVsOiAnQ2F0YXN0cm9waGl6aW5nJyxcbiAgICAgICAgY29uY2VwdElkOiAnY2F0YXN0cm9waGl6aW5nJyxcbiAgICAgICAgYW54aW91c1Rob3VnaHQ6XG4gICAgICAgICAgJ015IGhlYXJ0IGlzIHBvdW5kaW5nIHNvIGxvdWQhIEkgYW0gZ29pbmcgdG8gZnJlZXplIHVwIGFuZCBmb3JnZXQgZXZlcnkgc2luZ2xlIHdvcmQuJyxcbiAgICAgICAgZmVhcldlaWdodDogNSxcbiAgICAgICAgdGhyZWF0VHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnUG91bmRpbmcgaGVhcnQgPSBJIHdpbGwgZnJlZXplJyxcbiAgICAgICAgICBmZWVsaW5nOiAnUGFuaWNrZWQgKFRocmVhdCknLFxuICAgICAgICAgIGFjdGlvbjogJ1J1c2hpbmcgJiBzdGFyaW5nIGF0IGZsb29yJyxcbiAgICAgICAgfSxcbiAgICAgICAgY2hhbGxlbmdlVHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnTXkgcHVsc2UgaXMgZnVlbCB0byBzcGVhayBjbGVhcmx5JyxcbiAgICAgICAgICBmZWVsaW5nOiAnRW5lcmdpemVkIChDaGFsbGVuZ2UpJyxcbiAgICAgICAgICBhY3Rpb246ICdTdGVhZHkgdm9pY2UgJiBleWUgY29udGFjdCcsXG4gICAgICAgIH0sXG4gICAgICAgIGNhcmRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdwMV9jMScsXG4gICAgICAgICAgICB0ZXh0OiAnTXkgZmFzdCBoZWFydGJlYXQgaXMgcHVtcGluZyBveHlnZW4gdG8gbXkgYnJhaW5cdTIwMTRteSBib2R5IGlzIGZ1ZWxpbmcgbWUgdG8gcHJlc2VudCEnLFxuICAgICAgICAgICAgdGFnOiAnQXJvdXNhbCBSZWZyYW1lJyxcbiAgICAgICAgICAgIHdlaWdodDogNSxcbiAgICAgICAgICAgIGtpbmQ6ICdzdHJvbmcnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdTcG90IG9uISBIaWdoIGFyb3VzYWwgaXMgbmV1dHJhbCBmdWVsXHUyMDE0cmVhcHByYWlzaW5nIGl0IGFzIGhlbHBmdWwgZW5lcmd5IHRpcHMgdGhlIHNjYWxlIHJpZ2h0IGF3YXkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncDFfYzInLFxuICAgICAgICAgICAgdGV4dDogJ0kgcHJhY3RpY2VkIG15IG5vdGUgY2FyZHMgdHdpY2UsIGFuZCBJIGNhbiBnbGFuY2UgZG93biBjYWxtbHkgaWYgSSBuZWVkIGEgY3VlLicsXG4gICAgICAgICAgICB0YWc6ICdFdmlkZW5jZSBDaGVjaycsXG4gICAgICAgICAgICB3ZWlnaHQ6IDMsXG4gICAgICAgICAgICBraW5kOiAnaGVscGZ1bCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0dyZWF0IGV2aWRlbmNlISBSZW1lbWJlcmluZyB5b3VyIHByZXBhcmF0aW9uIGFkZHMgcmVhbCBjb3VudGVyd2VpZ2h0IGFnYWluc3QgZmVhci4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdwMV9jMycsXG4gICAgICAgICAgICB0ZXh0OiAnQSB0d28tc2Vjb25kIHBhdXNlIHRvIGJyZWF0aGUgbG9va3MgdGhvdWdodGZ1bCB0byB0aGUgYXVkaWVuY2UsIG5vdCBicm9rZW4uJyxcbiAgICAgICAgICAgIHRhZzogJ1BlcnNwZWN0aXZlJyxcbiAgICAgICAgICAgIHdlaWdodDogMixcbiAgICAgICAgICAgIGtpbmQ6ICdoZWxwZnVsJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU21hcnQgcGVyc3BlY3RpdmUhIExpc3RlbmVycyBhY3R1YWxseSBhcHByZWNpYXRlIGEgY2xlYXIsIHVuaHVycmllZCBwYWNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3AxX2M0JyxcbiAgICAgICAgICAgIHRleHQ6ICdKdXN0IGZvcmNlIHlvdXJzZWxmIHRvIGZlZWwgemVybyBuZXJ2ZXNcdTIwMTRuZXZlciBsZXQgYW55b25lIHNlZSB5b3VyIGhhbmRzIHNoYWtlLicsXG4gICAgICAgICAgICB0YWc6ICdBdm9pZGFuY2UgVHJhcCcsXG4gICAgICAgICAgICB3ZWlnaHQ6IC0xLFxuICAgICAgICAgICAga2luZDogJ3RyYXAnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdDYXJlZnVsISBUcnlpbmcgdG8gaGlkZSBvciBmaWdodCBqaXR0ZXJzIG1ha2VzIHlvdXIgYnJhaW4gdHJlYXQgdGhlbSBhcyBkYW5nZXIuIENoYW5uZWwgdGhlIGVuZXJneSBpbnN0ZWFkIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJlc18yJyxcbiAgICAgICAgZGlzdG9ydGlvbkxhYmVsOiAnQ2F0YXN0cm9waGl6aW5nJyxcbiAgICAgICAgYW54aW91c1Rob3VnaHQ6XG4gICAgICAgICAgJ0lmIEkgbWlzcHJvbm91bmNlIG9uZSB0cmlja3kgc2NpZW5jZSB3b3JkLCB0aGUgd2hvbGUgY2xhc3Mgd2lsbCBsYXVnaCBhdCBtZSBhbGwgd2Vlay4nLFxuICAgICAgICBmZWFyV2VpZ2h0OiA2LFxuICAgICAgICB0aHJlYXRUcmlhbmdsZToge1xuICAgICAgICAgIHRob3VnaHQ6ICdPbmUgc2xpcCA9IGV2ZXJ5b25lIGxhdWdocycsXG4gICAgICAgICAgZmVlbGluZzogJ0VtYmFycmFzc2VkIChUaHJlYXQpJyxcbiAgICAgICAgICBhY3Rpb246ICdNdW1ibGluZyBxdWlldGx5JyxcbiAgICAgICAgfSxcbiAgICAgICAgY2hhbGxlbmdlVHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnQSBxdWljayByZXRyeSBpcyB0b3RhbGx5IG5vcm1hbCcsXG4gICAgICAgICAgZmVlbGluZzogJ0dyb3VuZGVkICYgUmVhZHknLFxuICAgICAgICAgIGFjdGlvbjogJ1NwZWFraW5nIHdpdGggY3VyaW9zaXR5JyxcbiAgICAgICAgfSxcbiAgICAgICAgY2FyZHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3AyX2MxJyxcbiAgICAgICAgICAgIHRleHQ6ICdDbGFzc21hdGVzIGFyZSBtb3N0bHkgdGhpbmtpbmcgYWJvdXQgdGhlaXIgb3duIHR1cm5zXHUyMDE0YSBxdWljayBzZWxmLWNvcnJlY3Rpb24gdGFrZXMgdHdvIHNlY29uZHMuJyxcbiAgICAgICAgICAgIHRhZzogJ1JlYWxpdHkgVGVzdCcsXG4gICAgICAgICAgICB3ZWlnaHQ6IDQsXG4gICAgICAgICAgICBraW5kOiAnc3Ryb25nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVHJ1ZSEgVGhlIHNwb3RsaWdodCBlZmZlY3QgbWFrZXMgc21hbGwgc2xpcHMgZmVlbCBodWdlIHRvIHVzLCBldmVuIHdoZW4gb3RoZXJzIGJhcmVseSBub3RpY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncDJfYzInLFxuICAgICAgICAgICAgdGV4dDogJ015IHRlYWNoZXIgZ3JhZGVzIG15IGlkZWFzIGFuZCBlZmZvcnQsIG5vdCByb2JvdC1sZXZlbCBwZXJmZWN0aW9uLicsXG4gICAgICAgICAgICB0YWc6ICdFdmlkZW5jZSBDaGVjaycsXG4gICAgICAgICAgICB3ZWlnaHQ6IDMsXG4gICAgICAgICAgICBraW5kOiAnaGVscGZ1bCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1N0cm9uZyBldmlkZW5jZSEgRm9jdXNpbmcgb24gc2hhcmluZyBpZGVhcyByZW1vdmVzIHBlcmZlY3Rpb24gcHJlc3N1cmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncDJfYzMnLFxuICAgICAgICAgICAgdGV4dDogJ0kgYW0gZXhjaXRlZCB0byBzaGFyZSB0aGUgY29vbGVzdCBleHBlcmltZW50IHJlc3VsdCBJIGRpc2NvdmVyZWQhJyxcbiAgICAgICAgICAgIHRhZzogJ0V4Y2l0ZW1lbnQgU2hpZnQnLFxuICAgICAgICAgICAgd2VpZ2h0OiAyLFxuICAgICAgICAgICAga2luZDogJ2hlbHBmdWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdOaWNlISBTaGlmdGluZyBmb2N1cyB0b3dhcmQgY3VyaW9zaXR5IHR1cm5zIG5lcnZvdXMgZW5lcmd5IGludG8gZW50aHVzaWFzbS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdwMl9jNCcsXG4gICAgICAgICAgICB0ZXh0OiAnSWYgSSBzdHVtYmxlIG9uY2UsIHRoZSBlbnRpcmUgcHJlc2VudGF0aW9uIGlzIGEgdG90YWwgZmFpbHVyZS4nLFxuICAgICAgICAgICAgdGFnOiAnUGVyZmVjdGlvbiBUcmFwJyxcbiAgICAgICAgICAgIHdlaWdodDogLTEsXG4gICAgICAgICAgICBraW5kOiAndHJhcCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXQgZmVlZHMgdGhlIGZlYXIgcGFuISBPbmUgdGlueSBzdHVtYmxlIGRvZXMgbm90IGVyYXNlIGFuIGVudGlyZSBwcmVzZW50YXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtYXRoX2V4YW0nLFxuICAgIHNob3J0VGl0bGU6ICcyLiBNYXRoIEV4YW0nLFxuICAgIHRpdGxlOiAnQmlnIEFsZ2VicmEgJiBHZW9tZXRyeSBFeGFtJyxcbiAgICBzZXR0aW5nOiAnUXVpZXQgdGVzdCByb29tIHdpdGggYSB0aWNraW5nIHdhbGwgY2xvY2sgYW5kIHRpbWVkIHNlY3Rpb25zLicsXG4gICAgZHVyYXRpb25TZWM6IDk1LFxuICAgIHN0YXJ0QnBtOiAxMjYsXG4gICAgdGFyZ2V0QnBtOiA4NixcbiAgICBkaXN0cmFjdGlvblRoZW1lOiAnY2xvY2snLFxuICAgIGRpc3RyYWN0aW9uUGhyYXNlczogWydUaWNrLi4uIHRvY2suLi4nLCAnUGVuY2lsIHNjcmF0Y2hpbmcuLi4nLCAnUGFnZXMgZmxpcHBpbmcuLi4nXSxcbiAgICB1bmxvY2tUb29sOiAnZ3JvdW5kaW5nXzU0MzIxJyxcbiAgICB1bmxvY2tUb29sTmFtZTogJzUtNC0zLTItMSBHcm91bmRpbmcnLFxuICAgIGxheWVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ21hdGhfMScsXG4gICAgICAgIGRpc3RvcnRpb25MYWJlbDogJ0FsbC1vci1Ob3RoaW5nJyxcbiAgICAgICAgY29uY2VwdElkOiAnYWxsX29yX25vdGhpbmcnLFxuICAgICAgICBhbnhpb3VzVGhvdWdodDpcbiAgICAgICAgICAnSSBkbyBub3QgaW5zdGFudGx5IGtub3cgUXVlc3Rpb24gIzEuIFRoYXQgbWVhbnMgSSBmb3Jnb3QgZXZlcnl0aGluZyBhbmQgd2lsbCBmYWlsIScsXG4gICAgICAgIGZlYXJXZWlnaHQ6IDYsXG4gICAgICAgIHRocmVhdFRyaWFuZ2xlOiB7XG4gICAgICAgICAgdGhvdWdodDogJ1N0dWNrIG9uICMxID0gZmFpbGluZyB3aG9sZSB0ZXN0JyxcbiAgICAgICAgICBmZWVsaW5nOiAnT3ZlcndoZWxtZWQgKFRocmVhdCknLFxuICAgICAgICAgIGFjdGlvbjogJ0ZyZWV6aW5nIG9uIG9uZSBwcm9ibGVtJyxcbiAgICAgICAgfSxcbiAgICAgICAgY2hhbGxlbmdlVHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnT25lIGhhcmQgcXVlc3Rpb24gaXMganVzdCBvbmUgc3RlcCcsXG4gICAgICAgICAgZmVlbGluZzogJ1N0cmF0ZWdpYyAmIFN0ZWFkeScsXG4gICAgICAgICAgYWN0aW9uOiAnU29sdmluZyBmYW1pbGlhciBpdGVtcyBmaXJzdCcsXG4gICAgICAgIH0sXG4gICAgICAgIGNhcmRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdtMV9jMScsXG4gICAgICAgICAgICB0ZXh0OiAnR2V0dGluZyBzdHVjayBvbiBvbmUgcHJvYmxlbSBvbmx5IHRlbGxzIG1lIHRvIHN0YXIgaXQsIGJ1aWxkIG1vbWVudHVtIG9uICMyLCBhbmQgY29tZSBiYWNrIGZyZXNoLicsXG4gICAgICAgICAgICB0YWc6ICdBY3Rpb24gUGxhbicsXG4gICAgICAgICAgICB3ZWlnaHQ6IDQsXG4gICAgICAgICAgICBraW5kOiAnc3Ryb25nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnRXhjZWxsZW50IHJlZnJhbWUhIEJyZWFraW5nIGFsbC1vci1ub3RoaW5nIHRoaW5raW5nIHR1cm5zIHBhbmljIGludG8gYSBzbWFydCB0ZXN0IHN0cmF0ZWd5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ20xX2MyJyxcbiAgICAgICAgICAgIHRleHQ6ICdJIHNvbHZlZCBzaW1pbGFyIHByYWN0aWNlIHByb2JsZW1zIHRoaXMgd2Vla1x1MjAxNG15IGJyYWluIGp1c3QgbmVlZHMgYSB3YXJtLXVwIHF1ZXN0aW9uIGZpcnN0LicsXG4gICAgICAgICAgICB0YWc6ICdFdmlkZW5jZSBDaGVjaycsXG4gICAgICAgICAgICB3ZWlnaHQ6IDMsXG4gICAgICAgICAgICBraW5kOiAnaGVscGZ1bCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0dyZWF0IGV2aWRlbmNlISBZb3VyIHBhc3QgcHJhY3RpY2UgaXMgc3RpbGwgdGhlcmUgZXZlbiB3aGVuIFF1ZXN0aW9uICMxIGlzIHRyaWNreS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdtMV9jMycsXG4gICAgICAgICAgICB0ZXh0OiAnUGFydGlhbCBjcmVkaXQgY291bnRzLCBzbyB3cml0aW5nIGRvd24gd2hhdCBJIGtub3cgYWxyZWFkeSBlYXJucyBwcm9ncmVzcy4nLFxuICAgICAgICAgICAgdGFnOiAnUGVyc3BlY3RpdmUnLFxuICAgICAgICAgICAgd2VpZ2h0OiAyLFxuICAgICAgICAgICAga2luZDogJ2hlbHBmdWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdIZWxwZnVsIHRydXRoISBQcm9ncmVzcyBoYXBwZW5zIHN0ZXAgYnkgc3RlcCwgbm90IGFsbC1vci1ub3RoaW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ20xX2M0JyxcbiAgICAgICAgICAgIHRleHQ6ICdJZiBJIGNhbm5vdCBzb2x2ZSAjMSByaWdodCBub3csIEkgbXVzdCBiZSB0ZXJyaWJsZSBhdCBtYXRoIGZvcmV2ZXIuJyxcbiAgICAgICAgICAgIHRhZzogJ0FsbC1vci1Ob3RoaW5nJyxcbiAgICAgICAgICAgIHdlaWdodDogLTEsXG4gICAgICAgICAgICBraW5kOiAndHJhcCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1dhdGNoIG91dCEgTGFiZWxpbmcgeW91cnNlbGYgZnJvbSBvbmUgdG91Z2ggcXVlc3Rpb24gbWFrZXMgdGhlIGZlYXIgcGFuIGV2ZW4gaGVhdmllci4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21hdGhfMicsXG4gICAgICAgIGRpc3RvcnRpb25MYWJlbDogJ1RpbWUgUHJlc3N1cmUnLFxuICAgICAgICBhbnhpb3VzVGhvdWdodDpcbiAgICAgICAgICAnVGhhdCB0aWNraW5nIGNsb2NrIGlzIHNvIGxvdWQhIEV2ZXJ5b25lIGVsc2UgaXMgZmxpcHBpbmcgcGFnZXMgZmFzdGVyIHRoYW4gbWUuJyxcbiAgICAgICAgZmVhcldlaWdodDogNyxcbiAgICAgICAgdGhyZWF0VHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnT3RoZXJzIGFyZSBmYXN0ZXIgPSBJIGFtIGJlaGluZCcsXG4gICAgICAgICAgZmVlbGluZzogJ1J1c2hlZCAmIEppdHRlcnknLFxuICAgICAgICAgIGFjdGlvbjogJ1NraXBwaW5nIHN0ZXBzICYgbWFraW5nIHNsaXBzJyxcbiAgICAgICAgfSxcbiAgICAgICAgY2hhbGxlbmdlVHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnU3RlYWR5IGFjY3VyYWN5IGJlYXRzIHJ1c2hpbmcnLFxuICAgICAgICAgIGZlZWxpbmc6ICdGb2N1c2VkICYgUGFjZWQnLFxuICAgICAgICAgIGFjdGlvbjogJ0NoZWNraW5nIG9uZSBzdGVwIGF0IGEgdGltZScsXG4gICAgICAgIH0sXG4gICAgICAgIGNhcmRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdtMl9jMScsXG4gICAgICAgICAgICB0ZXh0OiAnRmxpcHBpbmcgcGFnZXMgZmFzdCBkb2VzIG5vdCBtZWFuIGFjY3VyYXRlIGFuc3dlcnNcdTIwMTRteSBqb2IgaXMgc3RlYWR5LCBjbGVhciB3b3JrIGF0IG15IG93biBwYWNlLicsXG4gICAgICAgICAgICB0YWc6ICdSZWFsaXR5IFRlc3QnLFxuICAgICAgICAgICAgd2VpZ2h0OiA0LFxuICAgICAgICAgICAga2luZDogJ3N0cm9uZycsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0F3ZXNvbWUhIENvbXBhcmluZyBwYWdlLWZsaXBzIGNyZWF0ZXMgZmFsc2UgcHJlc3N1cmUuIEFjY3VyYWN5IHdpbnMgb3ZlciBmcmFudGljIHNwZWVkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ20yX2MyJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgY2xvY2sgaXMganVzdCBhIG5ldXRyYWwgcGFjaW5nIHRvb2w7IEkgaGF2ZSBwbGVudHkgb2YgdGltZSB0byB0YWNrbGUgb25lIHByb2JsZW0gYXQgYSB0aW1lLicsXG4gICAgICAgICAgICB0YWc6ICdBcHByYWlzYWwgU2hpZnQnLFxuICAgICAgICAgICAgd2VpZ2h0OiAzLFxuICAgICAgICAgICAga2luZDogJ2hlbHBmdWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdOaWNlIGFwcHJhaXNhbCEgUmVmcmFtaW5nIHRoZSB0aW1lciBhcyBhIGd1aWRlIHJlZHVjZXMgdGhyZWF0IGFyb3VzYWwuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbTJfYzMnLFxuICAgICAgICAgICAgdGV4dDogJ09uZSBzbG93IEJveCBCcmVhdGggbGV0cyBtZSB0dW5lIG91dCB0aGUgcm9vbSBhbmQgbG9jayBiYWNrIG9udG8gdGhlIG51bWJlcnMuJyxcbiAgICAgICAgICAgIHRhZzogJ0dyb3VuZGluZycsXG4gICAgICAgICAgICB3ZWlnaHQ6IDIsXG4gICAgICAgICAgICBraW5kOiAnaGVscGZ1bCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1NvbGlkIGdyb3VuZGluZyBtb3ZlISBZb3UgY2FuIGFsc28gdGFwIHRoZSBCb3ggQnJlYXRoaW5nIHRvb2wgYW55dGltZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdtMl9jNCcsXG4gICAgICAgICAgICB0ZXh0OiAnU3RvcCBjaGVja2luZyB5b3VyIHdvcmsgYW5kIHNjcmliYmxlIGFzIGZhc3QgYXMgaHVtYW5seSBwb3NzaWJsZSEnLFxuICAgICAgICAgICAgdGFnOiAnUGFuaWMgUnVzaCcsXG4gICAgICAgICAgICB3ZWlnaHQ6IC0xLFxuICAgICAgICAgICAga2luZDogJ3RyYXAnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdSdXNoaW5nIGJsaW5kbHkgaW5jcmVhc2VzIG1pc3Rha2VzIGFuZCBzcGlrZXMgaGVhcnQgcmF0ZSB3aXRob3V0IGhlbHBpbmcgZm9jdXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtYXRoXzMnLFxuICAgICAgICBkaXN0b3J0aW9uTGFiZWw6ICdBcm91c2FsIE1pc3JlYWQnLFxuICAgICAgICBhbnhpb3VzVGhvdWdodDpcbiAgICAgICAgICAnTXkgcGFsbXMgYXJlIHdhcm0gYW5kIG15IHB1bHNlIGlzIHF1aWNrXHUyMDE0bXkgYnJhaW4gbXVzdCBiZSBzaHV0dGluZyBkb3duLicsXG4gICAgICAgIGZlYXJXZWlnaHQ6IDYsXG4gICAgICAgIHRocmVhdFRyaWFuZ2xlOiB7XG4gICAgICAgICAgdGhvdWdodDogJ0Zhc3QgcHVsc2UgPSBicmFpbiBzaHV0dGluZyBkb3duJyxcbiAgICAgICAgICBmZWVsaW5nOiAnQWxhcm1lZCAoVGhyZWF0KScsXG4gICAgICAgICAgYWN0aW9uOiAnQmxhbmtpbmcgb3V0JyxcbiAgICAgICAgfSxcbiAgICAgICAgY2hhbGxlbmdlVHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnQWxlcnQgYm9keSA9IHNoYXJwIHByb2JsZW0tc29sdmluZycsXG4gICAgICAgICAgZmVlbGluZzogJ0FsZXJ0ICYgRW5nYWdlZCcsXG4gICAgICAgICAgYWN0aW9uOiAnV3JpdGluZyBvdXQgY2xlYXIgc3RlcHMnLFxuICAgICAgICB9LFxuICAgICAgICBjYXJkczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbTNfYzEnLFxuICAgICAgICAgICAgdGV4dDogJ1RoaXMgYWxlcnRuZXNzIGlzIG15IGZvY3VzIGVuZ2luZSBraWNraW5nIGluXHUyMDE0aXQgaGVscHMgbWUgc3BvdCBkZXRhaWxzIHdoZW4gSSBjaGFubmVsIGl0IG9udG8gdGhlIHBhcGVyLicsXG4gICAgICAgICAgICB0YWc6ICdBcm91c2FsIFJlZnJhbWUnLFxuICAgICAgICAgICAgd2VpZ2h0OiA0LFxuICAgICAgICAgICAga2luZDogJ3N0cm9uZycsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1Nwb3Qgb24hIE1vZGVyYXRlLXRvLWhpZ2ggYXJvdXNhbCBwYWlyZWQgd2l0aCBhIGNoYWxsZW5nZSBtaW5kc2V0IHNoYXJwZW5zIGNvbmNlbnRyYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbTNfYzInLFxuICAgICAgICAgICAgdGV4dDogJ1dyaXRpbmcgb3V0IG15IGZpcnN0IGVxdWF0aW9uIGdldHMgbXkgdGhvdWdodHMgb3V0IG9mIG15IGhlYWQgYW5kIG9udG8gdGhlIHBhZ2UuJyxcbiAgICAgICAgICAgIHRhZzogJ0FjdGlvbiBDdWUnLFxuICAgICAgICAgICAgd2VpZ2h0OiAzLFxuICAgICAgICAgICAga2luZDogJ2hlbHBmdWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdHcmVhdCBwcmFjdGljYWwgY3VlISBFeHRlcm5hbGl6aW5nIHN0ZXBzIGZyZWVzIHVwIHdvcmtpbmcgbWVtb3J5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ20zX2MzJyxcbiAgICAgICAgICAgIHRleHQ6ICdJIGhhdmUgaGFuZGxlZCB0cmlja3kgcXVpenplcyBiZWZvcmUsIGFuZCBJIGNhbiBoYW5kbGUgdGhpcyBzZWN0aW9uIHRvby4nLFxuICAgICAgICAgICAgdGFnOiAnUGFzdCBQcm9vZicsXG4gICAgICAgICAgICB3ZWlnaHQ6IDIsXG4gICAgICAgICAgICBraW5kOiAnaGVscGZ1bCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1Bhc3Qgc3VjY2Vzc2VzIGFyZSByZWFsIGV2aWRlbmNlIHlvdXIgYnJhaW4gY2FuIHRydXN0IScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ20zX2M0JyxcbiAgICAgICAgICAgIHRleHQ6ICdTb21ldGhpbmcgaXMgd3Jvbmcgd2l0aCBtZSBiZWNhdXNlIG15IGhlYXJ0IGlzIGJlYXRpbmcgZmFzdCBkdXJpbmcgYSBiaWcgdGVzdC4nLFxuICAgICAgICAgICAgdGFnOiAnVGhyZWF0IExhYmVsJyxcbiAgICAgICAgICAgIHdlaWdodDogLTEsXG4gICAgICAgICAgICBraW5kOiAndHJhcCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ05vdGhpbmcgaXMgd3Jvbmcgd2l0aCB5b3VcdTIwMTRhbiBhbGVydCBoZWFydGJlYXQgaXMgYSB0b3RhbGx5IG5vcm1hbCBodW1hbiByZXNwb25zZSB0byBjYXJpbmcgYWJvdXQgYSBnb2FsLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RhZ2VfYXVkaXRpb24nLFxuICAgIHNob3J0VGl0bGU6ICczLiBTdGFnZSBBdWRpdGlvbicsXG4gICAgdGl0bGU6ICdTY2hvb2wgU3RhZ2UgQXVkaXRpb24nLFxuICAgIHNldHRpbmc6ICdBdWRpdG9yaXVtIHNwb3RsaWdodCwgZGlyZWN0b3JzIHRha2luZyBub3RlcywgbXVybXVyaW5nIHNlYXRzLicsXG4gICAgZHVyYXRpb25TZWM6IDEwMCxcbiAgICBzdGFydEJwbTogMTMwLFxuICAgIHRhcmdldEJwbTogOTIsXG4gICAgZGlzdHJhY3Rpb25UaGVtZTogJ2Nyb3dkJyxcbiAgICBkaXN0cmFjdGlvblBocmFzZXM6IFsnQ3Jvd2QgbXVybXVyLi4uJywgJ1Nwb3RsaWdodCBodW0uLi4nLCAnUGVuIGNsaWNraW5nLi4uJywgJ1doaXNwZXJpbmcuLi4nXSxcbiAgICB1bmxvY2tUb29sOiAnY3VlX2NhcmRzJyxcbiAgICB1bmxvY2tUb29sTmFtZTogJ1BvY2tldCBSZWZyYW1lIEN1ZSBDYXJkcycsXG4gICAgbGF5ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYXVkXzEnLFxuICAgICAgICBkaXN0b3J0aW9uTGFiZWw6ICdNaW5kIFJlYWRpbmcnLFxuICAgICAgICBjb25jZXB0SWQ6ICdtaW5kX3JlYWRpbmcnLFxuICAgICAgICBhbnhpb3VzVGhvdWdodDpcbiAgICAgICAgICAnVGhlIGRpcmVjdG9yIGp1c3Qgd3JvdGUgYSBub3RlIHdpdGhvdXQgc21pbGluZ1x1MjAxNHRoZXkgZGVmaW5pdGVseSB0aGluayBJIGFtIGF3ZnVsLicsXG4gICAgICAgIGZlYXJXZWlnaHQ6IDcsXG4gICAgICAgIHRocmVhdFRyaWFuZ2xlOiB7XG4gICAgICAgICAgdGhvdWdodDogJ05vIHNtaWxlID0gdGhleSBkaXNsaWtlIG1lJyxcbiAgICAgICAgICBmZWVsaW5nOiAnU2VsZi1Db25zY2lvdXMgKFRocmVhdCknLFxuICAgICAgICAgIGFjdGlvbjogJ1Nocmlua2luZyBwb3N0dXJlJyxcbiAgICAgICAgfSxcbiAgICAgICAgY2hhbGxlbmdlVHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnTm90ZXMgbWVhbiB0aGV5IGFyZSBwYXlpbmcgYXR0ZW50aW9uJyxcbiAgICAgICAgICBmZWVsaW5nOiAnQ3VyaW91cyAmIFBvaXNlZCcsXG4gICAgICAgICAgYWN0aW9uOiAnU3RhbmRpbmcgdGFsbCAmIHByb2plY3RpbmcnLFxuICAgICAgICB9LFxuICAgICAgICBjYXJkczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTFfYzEnLFxuICAgICAgICAgICAgdGV4dDogJ0RpcmVjdG9ycyB0YWtlIG5vdGVzIG9uIGV2ZXJ5IHBlcmZvcm1lciB0byByZW1lbWJlciBzdHJlbmd0aHMgYW5kIGNhc3RpbmcgZml0c1x1MjAxNGEgbmV1dHJhbCBmYWNlIGlzIGp1c3QgZm9jdXMuJyxcbiAgICAgICAgICAgIHRhZzogJ0ZhY3QgQ2hlY2snLFxuICAgICAgICAgICAgd2VpZ2h0OiA0LFxuICAgICAgICAgICAga2luZDogJ3N0cm9uZycsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0JyaWxsaWFudCEgRHJvcHBpbmcgbWluZCByZWFkaW5nIGxldHMgeW91IHBlcmZvcm0gZm9yIHRoZSByb2xlIGluc3RlYWQgb2YgZ3Vlc3NpbmcganVkZ21lbnRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2MyJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGV5IGludml0ZWQgbWUgb25zdGFnZSBiZWNhdXNlIHRoZXkgd2FudCB0byBzZWUgbWUgc3VjY2VlZCBhbmQgZmluZCBncmVhdCB0YWxlbnQuJyxcbiAgICAgICAgICAgIHRhZzogJ0V2aWRlbmNlIENoZWNrJyxcbiAgICAgICAgICAgIHdlaWdodDogMyxcbiAgICAgICAgICAgIGtpbmQ6ICdoZWxwZnVsJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVHJ1ZSEgQXVkaXRpb24gcGFuZWxzIGFyZSBhY3R1YWxseSByb290aW5nIGZvciBwZXJmb3JtZXJzIHRvIHNoaW5lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2MzJyxcbiAgICAgICAgICAgIHRleHQ6ICdJIGNhbiBvbmx5IGNvbnRyb2wgbXkgb3duIGVuZXJneSBhbmQgc3Rvcnl0ZWxsaW5nLCBub3Qgc29tZW9uZSBlbHNlXHUyMDE5cyBmYWNpYWwgZXhwcmVzc2lvbi4nLFxuICAgICAgICAgICAgdGFnOiAnRm9jdXMgQ29udHJvbCcsXG4gICAgICAgICAgICB3ZWlnaHQ6IDIsXG4gICAgICAgICAgICBraW5kOiAnaGVscGZ1bCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0hlYWx0aHkgYm91bmRhcnkhIFB1dHRpbmcgZW5lcmd5IGludG8gd2hhdCB5b3UgY29udHJvbCBib29zdHMgY29uZmlkZW5jZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9jNCcsXG4gICAgICAgICAgICB0ZXh0OiAnSSBjYW4gdGVsbCBmcm9tIHRoZWlyIGV5ZWJyb3dzIHRoYXQgSSBhbHJlYWR5IGxvc3QgdGhlIHBhcnQuJyxcbiAgICAgICAgICAgIHRhZzogJ01pbmQgUmVhZGluZycsXG4gICAgICAgICAgICB3ZWlnaHQ6IC0xLFxuICAgICAgICAgICAga2luZDogJ3RyYXAnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0IGlzIGNsYXNzaWMgbWluZCByZWFkaW5nXHUyMDE0YXNzdW1pbmcgdGhlIHdvcnN0IHdpdGhvdXQgYW55IHJlYWwgZXZpZGVuY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhdWRfMicsXG4gICAgICAgIGRpc3RvcnRpb25MYWJlbDogJ0V4Y2l0ZW1lbnQgQnJpZGdlJyxcbiAgICAgICAgY29uY2VwdElkOiAnZXhjaXRlbWVudF9yZWZyYW1lJyxcbiAgICAgICAgYW54aW91c1Rob3VnaHQ6XG4gICAgICAgICAgJ015IHN0b21hY2ggaXMgZnVsbCBvZiBidXR0ZXJmbGllcyEgSSBoYXZlIHRvIGZvcmNlIG15c2VsZiB0byBiZSB0b3RhbGx5IGNhbG0gb3IgSSB3aWxsIGNyYWNrLicsXG4gICAgICAgIGZlYXJXZWlnaHQ6IDcsXG4gICAgICAgIHRocmVhdFRyaWFuZ2xlOiB7XG4gICAgICAgICAgdGhvdWdodDogJ0J1dHRlcmZsaWVzID0gSSBhbSBhYm91dCB0byBjcmFjaycsXG4gICAgICAgICAgZmVlbGluZzogJ1RlbnNlICYgRmlnaHRpbmcgTmVydmVzJyxcbiAgICAgICAgICBhY3Rpb246ICdTdGlmZiBkZWxpdmVyeScsXG4gICAgICAgIH0sXG4gICAgICAgIGNoYWxsZW5nZVRyaWFuZ2xlOiB7XG4gICAgICAgICAgdGhvdWdodDogJ0kgYW0gZXhjaXRlZCB0byBwZXJmb3JtIHRoaXMgcGllY2UhJyxcbiAgICAgICAgICBmZWVsaW5nOiAnRXhjaXRlZCAmIEFsaXZlJyxcbiAgICAgICAgICBhY3Rpb246ICdFeHByZXNzaXZlICYgYm9sZCBkZWxpdmVyeScsXG4gICAgICAgIH0sXG4gICAgICAgIGNhcmRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMl9jMScsXG4gICAgICAgICAgICB0ZXh0OiAnSSBhbSBleGNpdGVkISBUaGVzZSBidXR0ZXJmbGllcyBhcmUgc3RhZ2UgZWxlY3RyaWNpdHkgdGhhdCB3aWxsIG1ha2UgbXkgcGVyZm9ybWFuY2UgbGl2ZWx5IGFuZCBleHByZXNzaXZlLicsXG4gICAgICAgICAgICB0YWc6ICdFeGNpdGVtZW50IFJlZnJhbWUnLFxuICAgICAgICAgICAgd2VpZ2h0OiA1LFxuICAgICAgICAgICAga2luZDogJ3N0cm9uZycsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1llcyEgUmVhcHByYWlzaW5nIGFueGlldHkgYXMgZXhjaXRlbWVudCBrZWVwcyB5b3VyIGhpZ2ggZW5lcmd5IHdvcmtpbmcgRk9SIHlvdSBvbiBzdGFnZSEnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMl9jMicsXG4gICAgICAgICAgICB0ZXh0OiAnRXZlbiBwcm9mZXNzaW9uYWwgYWN0b3JzIGFuZCBtdXNpY2lhbnMgZmVlbCBwcmUtc2hvdyBhZHJlbmFsaW5lXHUyMDE0aXQgbWVhbnMgdGhpcyBtYXR0ZXJzIHRvIG1lLicsXG4gICAgICAgICAgICB0YWc6ICdOb3JtYWxpemUnLFxuICAgICAgICAgICAgd2VpZ2h0OiAzLFxuICAgICAgICAgICAga2luZDogJ2hlbHBmdWwnLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdHcmVhdCBwZXJzcGVjdGl2ZSEgQWRyZW5hbGluZSBpcyBhIHNpZ24gb2YgY2FyaW5nLCBub3Qgd2Vha25lc3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYzMnLFxuICAgICAgICAgICAgdGV4dDogJ1BsYW50aW5nIG15IGZlZXQgYW5kIHJlbGF4aW5nIG15IHNob3VsZGVycyBsZXRzIHRoZSBlbmVyZ3kgZmxvdyBpbnRvIG15IHZvaWNlLicsXG4gICAgICAgICAgICB0YWc6ICdCb2R5IEFuY2hvcicsXG4gICAgICAgICAgICB3ZWlnaHQ6IDIsXG4gICAgICAgICAgICBraW5kOiAnaGVscGZ1bCcsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0F3ZXNvbWUgcGh5c2ljYWwgYW5jaG9yIHRvIHBhaXIgd2l0aCB5b3VyIG1lbnRhbCByZWZyYW1lIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2M0JyxcbiAgICAgICAgICAgIHRleHQ6ICdKdXN0IHRlbGwgeW91cnNlbGYgXCJDYWxtIGRvd24hIERvblx1MjAxOXQgZmVlbCBhbnl0aGluZyFcIiBvdmVyIGFuZCBvdmVyLicsXG4gICAgICAgICAgICB0YWc6ICdTdXBwcmVzcyBUcmFwJyxcbiAgICAgICAgICAgIHdlaWdodDogLTEsXG4gICAgICAgICAgICBraW5kOiAndHJhcCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1Jlc2VhcmNoIHNob3dzIGZvcmNpbmcgeW91cnNlbGYgdG8gXCJjYWxtIGRvd25cIiB1bmRlciBoaWdoIGFyb3VzYWwgaXMgdG91Z2hcdTIwMTRzdGVlcmluZyBpbnRvIFwiZXhjaXRlbWVudFwiIHdvcmtzIG11Y2ggYmV0dGVyIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYXVkXzMnLFxuICAgICAgICBkaXN0b3J0aW9uTGFiZWw6ICdQZXJmZWN0aW9uIFByZXNzdXJlJyxcbiAgICAgICAgYW54aW91c1Rob3VnaHQ6XG4gICAgICAgICAgJ1doYXQgaWYgbXkgdm9pY2Ugd29iYmxlcyBvbiB0aGUgYmlnIGxpbmUgYW5kIHJ1aW5zIG15IGNoYW5jZSBmb3JldmVyPycsXG4gICAgICAgIGZlYXJXZWlnaHQ6IDgsXG4gICAgICAgIHRocmVhdFRyaWFuZ2xlOiB7XG4gICAgICAgICAgdGhvdWdodDogJ09uZSB3b2JibGUgPSBydWluZWQgZm9yZXZlcicsXG4gICAgICAgICAgZmVlbGluZzogJ1RpZ2h0ICYgR3VhcmRlZCcsXG4gICAgICAgICAgYWN0aW9uOiAnSG9sZGluZyBiYWNrIHZvaWNlJyxcbiAgICAgICAgfSxcbiAgICAgICAgY2hhbGxlbmdlVHJpYW5nbGU6IHtcbiAgICAgICAgICB0aG91Z2h0OiAnUmVjb3ZlcnkgYW5kIGhlYXJ0IHNoaW5lIGJyaWdodGVzdCcsXG4gICAgICAgICAgZmVlbGluZzogJ0JyYXZlICYgRm9jdXNlZCcsXG4gICAgICAgICAgYWN0aW9uOiAnRnVsbCBjb21taXRtZW50IHRvIHRoZSBzY2VuZScsXG4gICAgICAgIH0sXG4gICAgICAgIGNhcmRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19jMScsXG4gICAgICAgICAgICB0ZXh0OiAnRGlyZWN0b3JzIGxvdmUgc2VlaW5nIGJvbGQgY2hvaWNlcyBhbmQgc21vb3RoIHJlY292ZXJ5IHdheSBtb3JlIHRoYW4gcm9ib3RpYyBwZXJmZWN0aW9uLicsXG4gICAgICAgICAgICB0YWc6ICdSZWFsaXR5IFRlc3QnLFxuICAgICAgICAgICAgd2VpZ2h0OiA0LFxuICAgICAgICAgICAga2luZDogJ3N0cm9uZycsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1Nwb3Qgb24hIENvbmZpZGVuY2UgaW4gcmVjb3ZlcmluZyBmcm9tIGEgd29iYmxlIGlzIG9uZSBvZiB0aGUgdG9wIHRyYWl0cyBkaXJlY3RvcnMgbG9vayBmb3IuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTNfYzInLFxuICAgICAgICAgICAgdGV4dDogJ0V2ZXJ5IGF1ZGl0aW9uIGlzIHJlYWwtd29ybGQgcHJhY3RpY2UgdGhhdCBtYWtlcyBtZSBzdHJvbmdlciBmb3IgdGhlIG5leHQgc3RhZ2UgdG9vLicsXG4gICAgICAgICAgICB0YWc6ICdHcm93dGggTWluZHNldCcsXG4gICAgICAgICAgICB3ZWlnaHQ6IDQsXG4gICAgICAgICAgICBraW5kOiAnc3Ryb25nJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRW1wb3dlcmluZyEgU2VlaW5nIHBlcmZvcm1hbmNlIGFzIGdyb3d0aCByZW1vdmVzIHRoZSBcImZvcmV2ZXJcIiBjYXRhc3Ryb3BoZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19jMycsXG4gICAgICAgICAgICB0ZXh0OiAnSSByZWhlYXJzZWQgdGhpcyBzY2VuZSBiZWNhdXNlIEkgbG92ZSB0ZWxsaW5nIHN0b3JpZXNcdTIwMTR0aW1lIHRvIGVuam95IHRoZSBzcG90bGlnaHQhJyxcbiAgICAgICAgICAgIHRhZzogJ1B1cnBvc2UgQW5jaG9yJyxcbiAgICAgICAgICAgIHdlaWdodDogMyxcbiAgICAgICAgICAgIGtpbmQ6ICdoZWxwZnVsJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ29ubmVjdGluZyB0byB3aHkgeW91IGVuam95IHBlcmZvcm1pbmcgdHVybnMgcHJlc3N1cmUgaW50byBqb3kuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTNfYzQnLFxuICAgICAgICAgICAgdGV4dDogJ1N0YXkgc21hbGwgYW5kIHF1aWV0IHNvIG5vYm9keSBub3RpY2VzIGlmIHlvdSBtYWtlIGEgbWlzdGFrZS4nLFxuICAgICAgICAgICAgdGFnOiAnUGxheS1JdC1TYWZlIFRyYXAnLFxuICAgICAgICAgICAgd2VpZ2h0OiAtMSxcbiAgICAgICAgICAgIGtpbmQ6ICd0cmFwJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU2hyaW5raW5nIGJhY2sgaGlkZXMgeW91ciB0YWxlbnQhIFVzZSB5b3VyIGVuZXJnaXplZCBmb2N1cyB0byBzdGVwIGZvcndhcmQgYm9sZGx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQsIFNjZW5hcmlvRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTW9kYWxDb250cm9sbGVyIHtcbiAgc2hvd1R1dG9yaWFsKG9uRmluaXNoOiAoKSA9PiB2b2lkKTogdm9pZDtcbiAgc2hvd0NvbmNlcHQoY29uY2VwdElkOiBDb25jZXB0SWQsIG9uQ2xvc2U6ICgpID0+IHZvaWQpOiB2b2lkO1xuICBzaG93R2xvc3Nhcnkoc2VlbklkczogQ29uY2VwdElkW10sIG9uQ2xvc2U6ICgpID0+IHZvaWQpOiB2b2lkO1xuICBzaG93Qm94QnJlYXRoaW5nKFxuICAgIG9uVGlja1NvdW5kOiAoKSA9PiB2b2lkLFxuICAgIG9uQ29tcGxldGU6ICgpID0+IHZvaWQsXG4gICAgb25DYW5jZWw6ICgpID0+IHZvaWRcbiAgKTogdm9pZDtcbiAgc2hvd0dyb3VuZGluZyhcbiAgICBvblRhcFNvdW5kOiAoKSA9PiB2b2lkLFxuICAgIG9uQ29tcGxldGU6ICgpID0+IHZvaWQsXG4gICAgb25DYW5jZWw6ICgpID0+IHZvaWRcbiAgKTogdm9pZDtcbiAgc2hvd1NjZW5hcmlvUmVzdWx0KG9wdHM6IHtcbiAgICB3b246IGJvb2xlYW47XG4gICAgc2NlbmFyaW86IFNjZW5hcmlvRGVmO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgZmluYWxCcG06IG51bWJlcjtcbiAgICBoYXNOZXh0U2NlbmFyaW86IGJvb2xlYW47XG4gICAgbmV3bHlVbmxvY2tlZFRvb2w6IHN0cmluZyB8IG51bGw7XG4gICAgb25OZXh0OiAoKSA9PiB2b2lkO1xuICAgIG9uUmVwbGF5OiAoKSA9PiB2b2lkO1xuICAgIG9uTWVudTogKCkgPT4gdm9pZDtcbiAgfSk6IHZvaWQ7XG4gIGNsb3NlKCk6IHZvaWQ7XG4gIGlzT3BlbigpOiBib29sZWFuO1xufVxuXG5jb25zdCBUVVRPUklBTF9TVEVQUyA9IFtcbiAge1xuICAgIGJhZGdlOiAnU3RlcCAxIG9mIDMgXHUyMDIyIFdlbGNvbWUgQ29hY2ghJyxcbiAgICB0aXRsZTogJ0EgUmFjaW5nIEhlYXJ0IElzIE5ldXRyYWwgRnVlbCcsXG4gICAgYm9keTogJ0JlZm9yZSBhIGJpZyBzcGVlY2ggb3IgZXhhbSwgeW91ciBoZWFydCBzcGVlZHMgdXAgYW5kIHlvdXIgcGFsbXMgd2FybSB1cC4gUHN5Y2hvbG9neSBjYWxscyB0aGlzIDxiPmFyb3VzYWw8L2I+XHUyMDE0eW91ciBib2R5IHNlbmRpbmcgb3h5Z2VuIGFuZCBlbmVyZ3kgc28geW91IGNhbiBwZXJmb3JtISBJdCBvbmx5IHR1cm5zIGludG8gcGFuaWMgd2hlbiBvdXIgdGhvdWdodHMgbGFiZWwgaXQgYXMgZGFuZ2VyLicsXG4gICAgY2FsbG91dDpcbiAgICAgICdXYXRjaCB0aGUgbGl2ZSBIZWFydGJlYXQgTW9uaXRvciBhdCB0aGUgdG9wOiBvdXIgZ29hbCBpcyB0byBzdGVlciBoaWdoIGFyb3VzYWwgZnJvbSA8Yj5UaHJlYXQgTW9kZTwvYj4gaW50byA8Yj5FeGNpdGVkIEZvY3VzPC9iPi4nLFxuICAgIGJ1dHRvbjogJ05leHQ6IEJhbGFuY2UgU2NhbGUgXHUyMTkyJyxcbiAgfSxcbiAge1xuICAgIGJhZGdlOiAnU3RlcCAyIG9mIDMgXHUyMDIyIEJhbGFuY2UgU2NhbGUgRnVsY3J1bScsXG4gICAgdGl0bGU6ICdXZWlnaCBGZWFycyBBZ2FpbnN0IFJlYWwgRXZpZGVuY2UnLFxuICAgIGJvZHk6ICdDYXRhc3Ryb3BoaWMgdGhvdWdodHMgc2l0IG9uIHRoZSA8Yj5sZWZ0IHBhbjwvYj4sIHRpcHBpbmcgdGhlIHNjYWxlIHRvd2FyZCBwYW5pYy4gQmVsb3cgdGhlIHNjYWxlIGFyZSA8Yj5SZWZyYW1lIENhcmRzPC9iPi4gVGFwIGEgY2FyZCAob3IgZHJhZyBpdCBvbnRvIHRoZSByaWdodCBwYW4pIHRvIGFkZCBncm91bmRlZCBldmlkZW5jZSBhbmQgdGlwIHRoZSBzY2FsZSBiYWNrIScsXG4gICAgY2FsbG91dDpcbiAgICAgICdXYXRjaCBvdXQgZm9yIDxiPkF2b2lkYW5jZSBvciBQZXJmZWN0aW9uIFRyYXBzPC9iPlx1MjAxNHRyeWluZyB0byBwcmV0ZW5kIHlvdSBmZWVsIHplcm8gbmVydmVzIG1ha2VzIHRoZSBmZWFyIGhlYXZpZXIhJyxcbiAgICBidXR0b246ICdOZXh0OiBUaG91Z2h0IFRyaWFuZ2xlIFx1MjE5MicsXG4gIH0sXG4gIHtcbiAgICBiYWRnZTogJ1N0ZXAgMyBvZiAzIFx1MjAyMiBDb2FjaGluZyBUb29sa2l0JyxcbiAgICB0aXRsZTogJ1NoaWZ0IHRoZSBUcmlhbmdsZSAmIFVubG9jayBUb29scycsXG4gICAgYm9keTogJ0V2ZXJ5IHRpbWUgeW91IHRpcCB0aGUgc2NhbGUsIHRoZSA8Yj5UaG91Z2h0IFx1MjE5MiBGZWVsaW5nIFx1MjE5MiBBY3Rpb24gVHJpYW5nbGU8L2I+IHR1cm5zIGZyb20gY29yYWwgdG8gbWludCwgc3RlYWR5aW5nIHlvdXIgc3R1ZGVudFx1MjAxOXMgcGVyZm9ybWFuY2UuIEZpbmlzaGluZyBzY2VuYXJpb3MgdW5sb2NrcyByZWFsLXdvcmxkIHRvb2xzIGxpa2UgPGI+Qm94IEJyZWF0aGluZzwvYj4gYW5kIDxiPjUtNC0zLTItMSBHcm91bmRpbmc8L2I+IScsXG4gICAgY2FsbG91dDpcbiAgICAgICdUaXA6IFRoZSB0aW1lciBwYXVzZXMgd2hlbmV2ZXIgYSBjb25jZXB0IGd1aWRlIG9yIGJyZWF0aGluZyB0b29sIGlzIG9wZW4sIHNvIHlvdSBjYW4gcmVhZCBjb21mb3J0YWJseS4nLFxuICAgIGJ1dHRvbjogJ1N0YXJ0IENvYWNoaW5nIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlTW9kYWxDb250cm9sbGVyKFxuICBiYWNrZHJvcDogSFRNTEVsZW1lbnQsXG4gIGNhcmQ6IEhUTUxFbGVtZW50LFxuICBvblZpc2liaWxpdHlDaGFuZ2U/OiAoaXNPcGVuOiBib29sZWFuKSA9PiB2b2lkXG4pOiBNb2RhbENvbnRyb2xsZXIge1xuICBsZXQgb3BlbiA9IGZhbHNlO1xuICBsZXQgYnJlYXRoVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBsZXQgcHJpbWFyeUFjdGlvbjogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3QgY2xlYXJUaW1lcnMgPSAoKSA9PiB7XG4gICAgaWYgKGJyZWF0aFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJJbnRlcnZhbChicmVhdGhUaW1lcik7XG4gICAgICBicmVhdGhUaW1lciA9IG51bGw7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGNsb3NlID0gKCkgPT4ge1xuICAgIGNsZWFyVGltZXJzKCk7XG4gICAgb3BlbiA9IGZhbHNlO1xuICAgIHByaW1hcnlBY3Rpb24gPSBudWxsO1xuICAgIGJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGNhcmQuaW5uZXJIVE1MID0gJyc7XG4gICAgb25WaXNpYmlsaXR5Q2hhbmdlPy4oZmFsc2UpO1xuICB9O1xuXG4gIGNvbnN0IG9wZW5IdG1sID0gKGh0bWw6IHN0cmluZykgPT4ge1xuICAgIGNsZWFyVGltZXJzKCk7XG4gICAgb3BlbiA9IHRydWU7XG4gICAgY2FyZC5pbm5lckhUTUwgPSBodG1sO1xuICAgIGJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIG9uVmlzaWJpbGl0eUNoYW5nZT8uKHRydWUpO1xuICB9O1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoIW9wZW4gfHwgIXByaW1hcnlBY3Rpb24pIHJldHVybjtcbiAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBwcmltYXJ5QWN0aW9uKCk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBzaG93VHV0b3JpYWwgPSAob25GaW5pc2g6ICgpID0+IHZvaWQpID0+IHtcbiAgICBsZXQgc3RlcElkeCA9IDA7XG5cbiAgICBjb25zdCBhZHZhbmNlID0gKCkgPT4ge1xuICAgICAgaWYgKHN0ZXBJZHggPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHN0ZXBJZHgrKztcbiAgICAgICAgcmVuZGVyU3RlcCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY2xvc2UoKTtcbiAgICAgICAgb25GaW5pc2goKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgY29uc3QgcmVuZGVyU3RlcCA9ICgpID0+IHtcbiAgICAgIGNvbnN0IHMgPSBUVVRPUklBTF9TVEVQU1tzdGVwSWR4XTtcbiAgICAgIG9wZW5IdG1sKGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvaGVhcnRfY29tcGFzcy5wbmdcIiBhbHQ9XCJcIiBzdHlsZT1cIndpZHRoOjQ2cHg7aGVpZ2h0OjQ2cHg7b2JqZWN0LWZpdDpjb250YWluO1wiIC8+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWRnZVwiPiR7cy5iYWRnZX08L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtzLnRpdGxlfTwvaDI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPiR7cy5ib2R5fTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FsbG91dFwiPiR7cy5jYWxsb3V0fTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICR7c3RlcElkeCA+IDAgPyAnPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc29mdFwiIGlkPVwidHV0LXByZXZcIiB0eXBlPVwiYnV0dG9uXCI+QmFjazwvYnV0dG9uPicgOiAnPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc29mdFwiIGlkPVwidHV0LXNraXBcIiB0eXBlPVwiYnV0dG9uXCI+U2tpcDwvYnV0dG9uPid9XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwidHV0LW5leHRcIiB0eXBlPVwiYnV0dG9uXCI+JHtzLmJ1dHRvbn08L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgKTtcblxuICAgICAgcHJpbWFyeUFjdGlvbiA9IGFkdmFuY2U7XG5cbiAgICAgIGNhcmQucXVlcnlTZWxlY3RvcignI3R1dC1wcmV2Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBzdGVwSWR4ID0gTWF0aC5tYXgoMCwgc3RlcElkeCAtIDEpO1xuICAgICAgICByZW5kZXJTdGVwKCk7XG4gICAgICB9KTtcbiAgICAgIGNhcmQucXVlcnlTZWxlY3RvcignI3R1dC1za2lwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjbG9zZSgpO1xuICAgICAgICBvbkZpbmlzaCgpO1xuICAgICAgfSk7XG4gICAgICBjYXJkLnF1ZXJ5U2VsZWN0b3IoJyN0dXQtbmV4dCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFkdmFuY2UpO1xuICAgIH07XG5cbiAgICByZW5kZXJTdGVwKCk7XG4gIH07XG5cbiAgY29uc3Qgc2hvd0NvbmNlcHQgPSAoY29uY2VwdElkOiBDb25jZXB0SWQsIG9uQ2xvc2U6ICgpID0+IHZvaWQpID0+IHtcbiAgICBjb25zdCBlbnRyeSA9IENPTkNFUFRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFlbnRyeSkge1xuICAgICAgb25DbG9zZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBvcGVuSHRtbChgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvaGVhcnRfY29tcGFzcy5wbmdcIiBhbHQ9XCJcIiBzdHlsZT1cIndpZHRoOjQ0cHg7aGVpZ2h0OjQ0cHg7b2JqZWN0LWZpdDpjb250YWluO1wiIC8+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhZGdlXCI+TmV3IENvbmNlcHQgXHUyMDIyICR7ZW50cnkuYmFkZ2V9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VudHJ5LnRpdGxlfTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPiR7ZW50cnkuc3VtbWFyeX08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYWxsb3V0XCI+PGI+UmVhbC1MaWZlIFByYWN0aWNlOjwvYj4gJHtlbnRyeS5yZWFsTGlmZVRpcH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLW1pbnRcIiBpZD1cImNvbmNlcHQtb2tcIiB0eXBlPVwiYnV0dG9uXCI+R290IEl0ITwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCk7XG4gICAgY29uc3QgZmluaXNoID0gKCkgPT4ge1xuICAgICAgY2xvc2UoKTtcbiAgICAgIG9uQ2xvc2UoKTtcbiAgICB9O1xuICAgIHByaW1hcnlBY3Rpb24gPSBmaW5pc2g7XG4gICAgY2FyZC5xdWVyeVNlbGVjdG9yKCcjY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGZpbmlzaCk7XG4gIH07XG5cbiAgY29uc3Qgc2hvd0dsb3NzYXJ5ID0gKHNlZW5JZHM6IENvbmNlcHRJZFtdLCBvbkNsb3NlOiAoKSA9PiB2b2lkKSA9PiB7XG4gICAgY29uc3QgYWxsRW50cmllcyA9IE9iamVjdC52YWx1ZXMoQ09OQ0VQVFMpO1xuICAgIGNvbnN0IGl0ZW1zSHRtbCA9IGFsbEVudHJpZXNcbiAgICAgIC5tYXAoKGVudHJ5KSA9PiB7XG4gICAgICAgIGNvbnN0IHVubG9ja2VkID0gc2Vlbklkcy5pbmNsdWRlcyhlbnRyeS5pZCkgfHwgZW50cnkuaWQgPT09ICdhcm91c2FsX2FwcHJhaXNhbCcgfHwgZW50cnkuaWQgPT09ICd0aG91Z2h0X3RyaWFuZ2xlJztcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgICAgPGg0PiR7ZW50cnkudGl0bGV9ICR7dW5sb2NrZWQgPyAnJyA6ICdcdTIwMjIgKFByZXZpZXcpJ308L2g0PlxuICAgICAgICAgICAgPHA+JHtlbnRyeS5zdW1tYXJ5fTwvcD5cbiAgICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7Y29sb3I6IzI1NkQ0RTtcIj48Yj5UcnkgaXQ6PC9iPiAke2VudHJ5LnJlYWxMaWZlVGlwfTwvcD5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBvcGVuSHRtbChgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhZGdlXCI+Sy0xMiBQZXJmb3JtYW5jZSBQc3ljaG9sb2d5PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5Db2FjaFx1MjAxOXMgRmllbGQgR3VpZGU8L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWxpc3RcIj4ke2l0ZW1zSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cImdsb3NzYXJ5LWNsb3NlXCIgdHlwZT1cImJ1dHRvblwiPkNsb3NlIEd1aWRlPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgKTtcblxuICAgIGNhcmQucXVlcnlTZWxlY3RvcignI2dsb3NzYXJ5LWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY2xvc2UoKTtcbiAgICAgIG9uQ2xvc2UoKTtcbiAgICB9KTtcbiAgfTtcblxuICBjb25zdCBzaG93Qm94QnJlYXRoaW5nID0gKFxuICAgIG9uVGlja1NvdW5kOiAoKSA9PiB2b2lkLFxuICAgIG9uQ29tcGxldGU6ICgpID0+IHZvaWQsXG4gICAgb25DYW5jZWw6ICgpID0+IHZvaWRcbiAgKSA9PiB7XG4gICAgY29uc3QgcGhhc2VzID0gW1xuICAgICAgeyBsYWJlbDogJ0luaGFsZScsIHNjYWxlOiAxLjE2LCBoaW50OiAnQnJlYXRoZSBpbiBnZW50bHkgdGhyb3VnaCB5b3VyIG5vc2UuLi4nIH0sXG4gICAgICB7IGxhYmVsOiAnSG9sZCcsIHNjYWxlOiAxLjE2LCBoaW50OiAnSG9sZCBzb2Z0bHlcdTIwMTRzaG91bGRlcnMgcmVsYXhlZC4uLicgfSxcbiAgICAgIHsgbGFiZWw6ICdFeGhhbGUnLCBzY2FsZTogMC44NiwgaGludDogJ0JyZWF0aGUgb3V0IHNsb3dseSBsaWtlIGZvZ2dpbmcgYSBtaXJyb3IuLi4nIH0sXG4gICAgICB7IGxhYmVsOiAnSG9sZCcsIHNjYWxlOiAwLjg2LCBoaW50OiAnUGF1c2UgY2FsbWx5IGJlZm9yZSB0aGUgbmV4dCBicmVhdGguLi4nIH0sXG4gICAgXTtcbiAgICBsZXQgcGhhc2VJZHggPSAwO1xuICAgIGxldCBzdGVwVGljayA9IDA7XG4gICAgY29uc3QgdGlja3NQZXJQaGFzZSA9IDI7IC8vIGNyaXNwIH4xLjhzIHBlciBwaGFzZSBzbyBpdCBmZWVscyBsaXZlbHkgaW4gZ2FtZXBsYXlcblxuICAgIG9wZW5IdG1sKGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj5Db3BpbmcgVG9vbCBcdTIwMjIgQm94IEJyZWF0aGluZzwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+U3RlYWR5IFlvdXIgUHVsc2UgKDRcdTIwMTM0XHUyMDEzNFx1MjAxMzQpPC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJicmVhdGgtc3RhZ2VcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJyZWF0aC1yaW5nXCIgaWQ9XCJicmVhdGgtcmluZ1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYnJlYXRoLXBoYXNlLWxhYmVsXCIgaWQ9XCJicmVhdGgtbGFiZWxcIj5JbmhhbGU8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJicmVhdGgtY291bnRcIiBpZD1cImJyZWF0aC1zdGVwXCI+UGhhc2UgMSAvIDQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiIGlkPVwiYnJlYXRoLWhpbnRcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO1wiPlxuICAgICAgICAgIEJyZWF0aGUgaW4gZ2VudGx5IHRocm91Z2ggeW91ciBub3NlLi4uXG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zb2Z0XCIgaWQ9XCJicmVhdGgtY2FuY2VsXCIgdHlwZT1cImJ1dHRvblwiPkNsb3NlPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLW1pbnRcIiBpZD1cImJyZWF0aC10YXBcIiB0eXBlPVwiYnV0dG9uXCI+TmV4dCBCZWF0PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgKTtcblxuICAgIGNvbnN0IHJpbmcgPSBjYXJkLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcjYnJlYXRoLXJpbmcnKTtcbiAgICBjb25zdCBsYWJlbEVsID0gY2FyZC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignI2JyZWF0aC1sYWJlbCcpO1xuICAgIGNvbnN0IHN0ZXBFbCA9IGNhcmQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJyNicmVhdGgtc3RlcCcpO1xuICAgIGNvbnN0IGhpbnRFbCA9IGNhcmQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJyNicmVhdGgtaGludCcpO1xuXG4gICAgY29uc3QgYXBwbHlQaGFzZSA9ICgpID0+IHtcbiAgICAgIGNvbnN0IHAgPSBwaGFzZXNbcGhhc2VJZHhdO1xuICAgICAgaWYgKHJpbmcpIHJpbmcuc3R5bGUudHJhbnNmb3JtID0gYHNjYWxlKCR7cC5zY2FsZX0pYDtcbiAgICAgIGlmIChsYWJlbEVsKSBsYWJlbEVsLnRleHRDb250ZW50ID0gcC5sYWJlbDtcbiAgICAgIGlmIChzdGVwRWwpIHN0ZXBFbC50ZXh0Q29udGVudCA9IGBQaGFzZSAke3BoYXNlSWR4ICsgMX0gLyA0YDtcbiAgICAgIGlmIChoaW50RWwpIGhpbnRFbC50ZXh0Q29udGVudCA9IHAuaGludDtcbiAgICAgIG9uVGlja1NvdW5kKCk7XG4gICAgfTtcblxuICAgIGNvbnN0IGFkdmFuY2VQaGFzZSA9ICgpID0+IHtcbiAgICAgIHBoYXNlSWR4Kys7XG4gICAgICBzdGVwVGljayA9IDA7XG4gICAgICBpZiAocGhhc2VJZHggPj0gcGhhc2VzLmxlbmd0aCkge1xuICAgICAgICBjbG9zZSgpO1xuICAgICAgICBvbkNvbXBsZXRlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhcHBseVBoYXNlKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGFwcGx5UGhhc2UoKTtcblxuICAgIGJyZWF0aFRpbWVyID0gd2luZG93LnNldEludGVydmFsKCgpID0+IHtcbiAgICAgIHN0ZXBUaWNrKys7XG4gICAgICBpZiAoc3RlcFRpY2sgPj0gdGlja3NQZXJQaGFzZSkge1xuICAgICAgICBhZHZhbmNlUGhhc2UoKTtcbiAgICAgIH1cbiAgICB9LCA4NTApO1xuXG4gICAgY2FyZC5xdWVyeVNlbGVjdG9yKCcjYnJlYXRoLXRhcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGFkdmFuY2VQaGFzZSgpO1xuICAgIH0pO1xuICAgIGNhcmQucXVlcnlTZWxlY3RvcignI2JyZWF0aC1jYW5jZWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjbG9zZSgpO1xuICAgICAgb25DYW5jZWwoKTtcbiAgICB9KTtcbiAgfTtcblxuICBjb25zdCBzaG93R3JvdW5kaW5nID0gKFxuICAgIG9uVGFwU291bmQ6ICgpID0+IHZvaWQsXG4gICAgb25Db21wbGV0ZTogKCkgPT4gdm9pZCxcbiAgICBvbkNhbmNlbDogKCkgPT4gdm9pZFxuICApID0+IHtcbiAgICBjb25zdCBpdGVtcyA9IFtcbiAgICAgIHsgaWQ6ICdzZWUnLCB0aXRsZTogJ1NlZScsIHRleHQ6ICdTcG90IDEgY2FsbSBjb2xvciBpbiB0aGUgcm9vbScgfSxcbiAgICAgIHsgaWQ6ICdmZWVsJywgdGl0bGU6ICdGZWVsJywgdGV4dDogJ1ByZXNzIGJvdGggZmVldCBmbGF0IG9uIHRoZSBmbG9vcicgfSxcbiAgICAgIHsgaWQ6ICdoZWFyJywgdGl0bGU6ICdIZWFyJywgdGV4dDogJ05vdGljZSAxIHN0ZWFkeSBiYWNrZ3JvdW5kIHNvdW5kJyB9LFxuICAgIF07XG4gICAgY29uc3QgY2hlY2tlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gICAgb3Blbkh0bWwoYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWRnZVwiPkNvcGluZyBUb29sIFx1MjAyMiA1LTQtMy0yLTEgR3JvdW5kaW5nPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5BbmNob3IgaW4gdGhlIFByZXNlbnQgTW9tZW50PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgIFRhcCBhbGwgMyBzZW5zb3J5IGFuY2hvcnMgYmVsb3cgdG8gY2xlYXIgbm9pc3kgZGlzdHJhY3Rpb25zIGFuZCBicmluZyB5b3VyIGF0dGVudGlvbiBiYWNrIHRvIHRoZSByb29tLlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZ3JvdW5kaW5nLWdyaWRcIj5cbiAgICAgICAgJHtpdGVtc1xuICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAoaXQpID0+IGBcbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZ3JvdW5kLWJ0blwiIGRhdGEtZ2lkPVwiJHtpdC5pZH1cIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiZm9udC1zaXplOjE1cHg7XCI+JHtpdC50aXRsZX08L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuPiR7aXQudGV4dH08L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGBcbiAgICAgICAgICApXG4gICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zb2Z0XCIgaWQ9XCJncm91bmQtY2FuY2VsXCIgdHlwZT1cImJ1dHRvblwiPkNsb3NlPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgKTtcblxuICAgIGNhcmQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5ncm91bmQtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGdpZCA9IGJ0bi5kYXRhc2V0LmdpZDtcbiAgICAgICAgaWYgKCFnaWQgfHwgY2hlY2tlZC5oYXMoZ2lkKSkgcmV0dXJuO1xuICAgICAgICBjaGVja2VkLmFkZChnaWQpO1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnY2hlY2tlZCcpO1xuICAgICAgICBvblRhcFNvdW5kKCk7XG4gICAgICAgIGlmIChjaGVja2VkLnNpemUgPj0gaXRlbXMubGVuZ3RoKSB7XG4gICAgICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgY2xvc2UoKTtcbiAgICAgICAgICAgIG9uQ29tcGxldGUoKTtcbiAgICAgICAgICB9LCAyMjApO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNhcmQucXVlcnlTZWxlY3RvcignI2dyb3VuZC1jYW5jZWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjbG9zZSgpO1xuICAgICAgb25DYW5jZWwoKTtcbiAgICB9KTtcbiAgfTtcblxuICBjb25zdCBzaG93U2NlbmFyaW9SZXN1bHQ6IE1vZGFsQ29udHJvbGxlclsnc2hvd1NjZW5hcmlvUmVzdWx0J10gPSAoe1xuICAgIHdvbixcbiAgICBzY2VuYXJpbyxcbiAgICBzY29yZSxcbiAgICBmaW5hbEJwbSxcbiAgICBoYXNOZXh0U2NlbmFyaW8sXG4gICAgbmV3bHlVbmxvY2tlZFRvb2wsXG4gICAgb25OZXh0LFxuICAgIG9uUmVwbGF5LFxuICAgIG9uTWVudSxcbiAgfSkgPT4ge1xuICAgIG9wZW5IdG1sKGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9oZWFydF9jb21wYXNzLnBuZ1wiIGFsdD1cIlwiIHN0eWxlPVwid2lkdGg6NTBweDtoZWlnaHQ6NTBweDtvYmplY3QtZml0OmNvbnRhaW47XCIgLz5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj4ke3dvbiA/ICdTZXNzaW9uIE1hc3RlcmVkIScgOiAnVGltZSBVcCBcdTIwMjIgS2VlcCBQcmFjdGljaW5nISd9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3dvbiA/IGAke3NjZW5hcmlvLnRpdGxlfSBTdGFiaWxpemVkYCA6ICdMZXRcdTIwMTlzIFJlc2V0ICYgVHJ5IEFnYWluJ308L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgJHtcbiAgICAgICAgICB3b25cbiAgICAgICAgICAgID8gYEF3ZXNvbWUgY29hY2hpbmchIFlvdSB0dXJuZWQgcHJlLXN0YWdlIGppdHRlcnMgaW50byBlbmVyZ2l6ZWQgPGI+Q2hhbGxlbmdlIEZvY3VzPC9iPiBhdCA8Yj4ke01hdGgucm91bmQoZmluYWxCcG0pfSBCUE08L2I+IGFuZCBlYXJuZWQgPGI+JHtzY29yZX0gRm9jdXMgUG9pbnRzPC9iPi5gXG4gICAgICAgICAgICA6IGBUaGUgY291bnRkb3duIHJlYWNoZWQgemVybyBiZWZvcmUgZXZlcnkgYW54aW91cyB0aG91Z2h0IHdhcyByZWZyYW1lZC4gUmVtZW1iZXI6IGEgcmFjaW5nIGhlYXJ0IGlzIG5ldXRyYWwgZW5lcmd5XHUyMDE0dHJ5IHBhaXJpbmcgZXZpZGVuY2UgY2FyZHMgb3IgdXNpbmcgeW91ciBjb3BpbmcgdG9vbHMhYFxuICAgICAgICB9XG4gICAgICA8L2Rpdj5cbiAgICAgICR7XG4gICAgICAgIHdvbiAmJiBuZXdseVVubG9ja2VkVG9vbFxuICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJtb2RhbC1jYWxsb3V0XCI+PGI+TmV3IFJlYWwtV29ybGQgVG9vbCBVbmxvY2tlZDo8L2I+ICR7bmV3bHlVbmxvY2tlZFRvb2x9ISBZb3UgY2FuIG5vdyB1c2UgaXQgZHVyaW5nIGZ1dHVyZSBzZXNzaW9ucy48L2Rpdj5gXG4gICAgICAgICAgOiBgPGRpdiBjbGFzcz1cIm1vZGFsLWNhbGxvdXRcIj48Yj5Db2FjaCBUYWtlYXdheTo8L2I+IEhpZ2ggYXJvdXNhbCArIGV2aWRlbmNlLWJhc2VkIGFwcHJhaXNhbCA9IGNvbmZpZGVudCwgZm9jdXNlZCBwZXJmb3JtYW5jZS48L2Rpdj5gXG4gICAgICB9XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zb2Z0XCIgaWQ9XCJyZXMtbWVudVwiIHR5cGU9XCJidXR0b25cIj5TY2VuYXJpb3M8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc29mdFwiIGlkPVwicmVzLXJlcGxheVwiIHR5cGU9XCJidXR0b25cIj5SZXBsYXk8L2J1dHRvbj5cbiAgICAgICAgJHt3b24gJiYgaGFzTmV4dFNjZW5hcmlvID8gJzxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cInJlcy1uZXh0XCIgdHlwZT1cImJ1dHRvblwiPk5leHQgU2NlbmFyaW8gXHUyMTkyPC9idXR0b24+JyA6ICcnfVxuICAgICAgPC9kaXY+XG4gICAgYCk7XG5cbiAgICBjYXJkLnF1ZXJ5U2VsZWN0b3IoJyNyZXMtbWVudScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNsb3NlKCk7XG4gICAgICBvbk1lbnUoKTtcbiAgICB9KTtcbiAgICBjYXJkLnF1ZXJ5U2VsZWN0b3IoJyNyZXMtcmVwbGF5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY2xvc2UoKTtcbiAgICAgIG9uUmVwbGF5KCk7XG4gICAgfSk7XG4gICAgY2FyZC5xdWVyeVNlbGVjdG9yKCcjcmVzLW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjbG9zZSgpO1xuICAgICAgb25OZXh0KCk7XG4gICAgfSk7XG4gIH07XG5cbiAgcmV0dXJuIHtcbiAgICBzaG93VHV0b3JpYWwsXG4gICAgc2hvd0NvbmNlcHQsXG4gICAgc2hvd0dsb3NzYXJ5LFxuICAgIHNob3dCb3hCcmVhdGhpbmcsXG4gICAgc2hvd0dyb3VuZGluZyxcbiAgICBzaG93U2NlbmFyaW9SZXN1bHQsXG4gICAgY2xvc2UsXG4gICAgaXNPcGVuOiAoKSA9PiBvcGVuLFxuICB9O1xufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQXBwcmFpc2FsTW9kZSxcbiAgQ2VsZWJyYXRpb25QYXJ0aWNsZSxcbiAgRGlzdHJhY3Rpb25CdWJibGUsXG4gIFBsYWNlZFdlaWdodCxcbiAgVGhvdWdodExheWVyLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTY2FsZUdlb21ldHJ5IHtcbiAgY3g6IG51bWJlcjtcbiAgZnVsY3J1bVk6IG51bWJlcjtcbiAgYmVhbUhhbGZMZW46IG51bWJlcjtcbiAgbGVmdFBhblg6IG51bWJlcjtcbiAgbGVmdFBhblk6IG51bWJlcjtcbiAgcmlnaHRQYW5YOiBudW1iZXI7XG4gIHJpZ2h0UGFuWTogbnVtYmVyO1xuICBwYW5SYWRpdXM6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTdHVkaW9SZW5kZXJTdGF0ZSB7XG4gIHRpbWU6IG51bWJlcjtcbiAgYW5nbGU6IG51bWJlcjsgLy8gcmFkaWFuczogbmVnYXRpdmUgPSBsZWZ0IHBhbiBkb3duIChmZWFyKSwgcG9zaXRpdmUgPSByaWdodCBwYW4gZG93biAoZ3JvdW5kZWQpXG4gIGFwcHJhaXNhbDogQXBwcmFpc2FsTW9kZTtcbiAgZmVhcldlaWdodDogbnVtYmVyO1xuICByZWZyYW1lV2VpZ2h0OiBudW1iZXI7XG4gIGxheWVyOiBUaG91Z2h0TGF5ZXIgfCBudWxsO1xuICBwbGFjZWRXZWlnaHRzOiBQbGFjZWRXZWlnaHRbXTtcbiAgZGlzdHJhY3Rpb25zOiBEaXN0cmFjdGlvbkJ1YmJsZVtdO1xuICBwYXJ0aWNsZXM6IENlbGVicmF0aW9uUGFydGljbGVbXTtcbiAgaXNEcmFnZ2luZ0NhcmQ6IGJvb2xlYW47XG4gIGRyYWdPdmVyUmlnaHRQYW46IGJvb2xlYW47XG4gIGJwbTogbnVtYmVyO1xuICBzY3JlZW46IHN0cmluZztcbn1cblxuZXhwb3J0IGNsYXNzIFN0dWRpb1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBvcnRyYWl0SW1nOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZWNnU2FtcGxlczogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBlY2dQaGFzZSA9IDA7XG4gIHB1YmxpYyBsYXN0U2NhbGVHZW86IFNjYWxlR2VvbWV0cnkgPSB7XG4gICAgY3g6IDY0MCxcbiAgICBmdWxjcnVtWTogMzYwLFxuICAgIGJlYW1IYWxmTGVuOiAxODAsXG4gICAgbGVmdFBhblg6IDQ2MCxcbiAgICBsZWZ0UGFuWTogNDIwLFxuICAgIHJpZ2h0UGFuWDogODIwLFxuICAgIHJpZ2h0UGFuWTogNDIwLFxuICAgIHBhblJhZGl1czogNzIsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA5MDsgaSsrKSB7XG4gICAgICB0aGlzLmVjZ1NhbXBsZXMucHVzaCgwKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgbG9hZEFzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBsb2FkSW1hZ2UgPSAoc3JjOiBzdHJpbmcpID0+XG4gICAgICBuZXcgUHJvbWlzZTxIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbD4oKHJlc29sdmUpID0+IHtcbiAgICAgICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgICAgIGltZy5vbmxvYWQgPSAoKSA9PiByZXNvbHZlKGltZyk7XG4gICAgICAgIGltZy5vbmVycm9yID0gKCkgPT4gcmVzb2x2ZShudWxsKTtcbiAgICAgICAgaW1nLnNyYyA9IHNyYztcbiAgICAgIH0pO1xuXG4gICAgY29uc3QgW2JnLCBwb3J0cmFpdHNdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZEltYWdlKCdhc3NldHMvYmFja2dyb3VuZHMvc3R1ZGlvX2JnLnBuZycpLFxuICAgICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9zdHVkZW50X3BvcnRyYWl0c180eDEucG5nJyksXG4gICAgXSk7XG4gICAgdGhpcy5iZ0ltZyA9IGJnO1xuICAgIHRoaXMucG9ydHJhaXRJbWcgPSBwb3J0cmFpdHM7XG4gIH1cblxuICBwdWJsaWMgZHJhd1BvcnRyYWl0KGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGV4cHJlc3Npb25JbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCB3ID0gY2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSBjYW52YXMuaGVpZ2h0O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBpZiAodGhpcy5wb3J0cmFpdEltZyAmJiB0aGlzLnBvcnRyYWl0SW1nLmNvbXBsZXRlICYmIHRoaXMucG9ydHJhaXRJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMywgTWF0aC5mbG9vcihleHByZXNzaW9uSW5kZXgpKSk7XG4gICAgICBjb25zdCBmdyA9IHRoaXMucG9ydHJhaXRJbWcubmF0dXJhbFdpZHRoIC8gNDtcbiAgICAgIGNvbnN0IGZoID0gdGhpcy5wb3J0cmFpdEltZy5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY3R4LmltYWdlU21vb3RoaW5nRW5hYmxlZCA9IHRydWU7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMucG9ydHJhaXRJbWcsIGlkeCAqIGZ3LCAwLCBmdywgZmgsIDAsIDAsIHcsIGgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTb2Z0IGZhbGxiYWNrIGNpcmNsZSB3aGlsZSBsb2FkaW5nXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkQ4QkUnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh3IC8gMiwgaCAvIDIsIHcgKiAwLjM4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwRWNnKGR0OiBudW1iZXIsIGJwbTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYmVhdHNQZXJTZWMgPSBNYXRoLm1heCgwLjgsIGJwbSAvIDYwKTtcbiAgICB0aGlzLmVjZ1BoYXNlID0gKHRoaXMuZWNnUGhhc2UgKyBkdCAqIGJlYXRzUGVyU2VjKSAlIDE7XG5cbiAgICAvLyBTeW50aGVzaXplIGNsYXNzaWMgUC1RUlMtVCBoZWFydGJlYXQgd2F2ZWZvcm1cbiAgICBjb25zdCBwID0gdGhpcy5lY2dQaGFzZTtcbiAgICBsZXQgeSA9IDA7XG4gICAgaWYgKHAgPiAwLjEgJiYgcCA8IDAuMikge1xuICAgICAgeSA9IE1hdGguc2luKCgocCAtIDAuMSkgLyAwLjEpICogTWF0aC5QSSkgKiAwLjIyOyAvLyBQIHdhdmVcbiAgICB9IGVsc2UgaWYgKHAgPj0gMC4yNCAmJiBwIDwgMC4yNykge1xuICAgICAgeSA9IC0oKHAgLSAwLjI0KSAvIDAuMDMpICogMC4yNTsgLy8gUSBkaXBcbiAgICB9IGVsc2UgaWYgKHAgPj0gMC4yNyAmJiBwIDwgMC4zMikge1xuICAgICAgeSA9IE1hdGguc2luKCgocCAtIDAuMjcpIC8gMC4wNSkgKiBNYXRoLlBJKSAqIDAuOTg7IC8vIFIgc3Bpa2VcbiAgICB9IGVsc2UgaWYgKHAgPj0gMC4zMiAmJiBwIDwgMC4zNikge1xuICAgICAgeSA9IC1NYXRoLnNpbigoKHAgLSAwLjMyKSAvIDAuMDQpICogTWF0aC5QSSkgKiAwLjM1OyAvLyBTIGRpcFxuICAgIH0gZWxzZSBpZiAocCA+PSAwLjQ0ICYmIHAgPCAwLjYyKSB7XG4gICAgICB5ID0gTWF0aC5zaW4oKChwIC0gMC40NCkgLyAwLjE4KSAqIE1hdGguUEkpICogMC4zMjsgLy8gVCB3YXZlXG4gICAgfVxuXG4gICAgdGhpcy5lY2dTYW1wbGVzLnB1c2goeSk7XG4gICAgaWYgKHRoaXMuZWNnU2FtcGxlcy5sZW5ndGggPiA5MCkge1xuICAgICAgdGhpcy5lY2dTYW1wbGVzLnNoaWZ0KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRyYXdFY2coY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgYXBwcmFpc2FsOiBBcHByYWlzYWxNb2RlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCB3ID0gY2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSBjYW52YXMuaGVpZ2h0O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgZ3JhcGggcGFwZXIgbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMzIsIDIxMywgMTk2LCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgaCAqIDAuNTUpO1xuICAgIGN0eC5saW5lVG8odywgaCAqIDAuNTUpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGNvbnN0IHN0cm9rZUNvbG9yID1cbiAgICAgIGFwcHJhaXNhbCA9PT0gJ2NoYWxsZW5nZScgPyAnIzNGQTc3QicgOiBhcHByYWlzYWwgPT09ICdiYWxhbmNpbmcnID8gJyNFOTk2NEInIDogJyNFNzZGNTEnO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3Ryb2tlQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG5cbiAgICBjb25zdCBtaWRZID0gaCAqIDAuNTg7XG4gICAgY29uc3QgYW1wID0gaCAqIDAuNDQ7XG4gICAgY29uc3QgbGVuID0gdGhpcy5lY2dTYW1wbGVzLmxlbmd0aDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKGkgLyAobGVuIC0gMSkpICogdztcbiAgICAgIGNvbnN0IHkgPSBtaWRZIC0gdGhpcy5lY2dTYW1wbGVzW2ldICogYW1wO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEdsb3dpbmcgbGVhZGluZyBwdWxzZSBkb3RcbiAgICBjb25zdCBsYXN0WSA9IG1pZFkgLSB0aGlzLmVjZ1NhbXBsZXNbbGVuIC0gMV0gKiBhbXA7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHcgLSAyLCBsYXN0WSwgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBkcmF3U3R1ZGlvKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIHN0YXRlOiBTdHVkaW9SZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSByZXR1cm47XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgdyA9IGNhbnZhcy53aWR0aCAvIGRwcjtcbiAgICBjb25zdCBoID0gY2FudmFzLmhlaWdodCAvIGRwcjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKGRwciwgZHByKTtcblxuICAgIC8vIDEuIERyYXcgU3R1ZGlvIEJhY2tncm91bmQgKGNvdmVyIGZpdClcbiAgICB0aGlzLmRyYXdCYWNrZ3JvdW5kKGN0eCwgdywgaCwgc3RhdGUuYXBwcmFpc2FsKTtcblxuICAgIC8vIDIuIFN1YnRsZSBhbWJpZW50IGhlYXJ0YmVhdCB3YXZlIHJpYmJvbiBiZWhpbmQgc2NhbGVcbiAgICB0aGlzLmRyYXdBbWJpZW50UHVsc2VSaWJib24oY3R4LCB3LCBoLCBzdGF0ZS50aW1lLCBzdGF0ZS5icG0sIHN0YXRlLmFwcHJhaXNhbCk7XG5cbiAgICAvLyAzLiBEcmF3IEJhbGFuY2UgU2NhbGUgRnVsY3J1bVxuICAgIHRoaXMuZHJhd0JhbGFuY2VTY2FsZShjdHgsIHcsIGgsIHN0YXRlKTtcblxuICAgIC8vIDQuIERyYXcgRGlzdHJhY3Rpb24gQnViYmxlc1xuICAgIHRoaXMuZHJhd0Rpc3RyYWN0aW9ucyhjdHgsIHcsIGgsIHN0YXRlLmRpc3RyYWN0aW9ucywgc3RhdGUudGltZSk7XG5cbiAgICAvLyA1LiBEcmF3IENlbGVicmF0aW9uIFBhcnRpY2xlc1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgsIHN0YXRlLnBhcnRpY2xlcyk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2dyb3VuZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGFwcHJhaXNhbDogQXBwcmFpc2FsTW9kZVxuICApOiB2b2lkIHtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkY4RjAnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLmJnSW1nICYmIHRoaXMuYmdJbWcuY29tcGxldGUgJiYgdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpdyA9IHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoO1xuICAgICAgY29uc3QgaWggPSB0aGlzLmJnSW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHcgLyBpdywgaCAvIGloKTtcbiAgICAgIGNvbnN0IGR3ID0gaXcgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaWggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGR4ID0gKHcgLSBkdykgLyAyO1xuICAgICAgY29uc3QgZHkgPSAoaCAtIGRoKSAvIDI7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsIGR4LCBkeSwgZHcsIGRoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYXRtb3NwaGVyaWMgbW9vZCB0aW50IHRoYXQgd2FybXMvYnJpZ2h0ZW5zIGludG8gbWludC1jcmVhbSBhcyBzY2FsZSBzdGFiaWxpemVzXG4gICAgaWYgKGFwcHJhaXNhbCA9PT0gJ2NoYWxsZW5nZScpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMTgsIDI0NiwgMjMyLCAwLjI0KSc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgfSBlbHNlIGlmIChhcHByYWlzYWwgPT09ICd0aHJlYXQnKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyMjQsIDIxMiwgMC4xNiknO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FtYmllbnRQdWxzZVJpYmJvbihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBicG06IG51bWJlcixcbiAgICBhcHByYWlzYWw6IEFwcHJhaXNhbE1vZGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeUJhc2UgPSBoICogMC40MztcbiAgICBjb25zdCBmcmVxID0gKGJwbSAvIDYwKSAqIDEuNDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICBhcHByYWlzYWwgPT09ICdjaGFsbGVuZ2UnXG4gICAgICAgID8gJ3JnYmEoNzksIDE3OCwgMTM0LCAwLjIyKSdcbiAgICAgICAgOiBhcHByYWlzYWwgPT09ICdiYWxhbmNpbmcnXG4gICAgICAgICAgPyAncmdiYSgyNDQsIDE2MiwgOTcsIDAuMjIpJ1xuICAgICAgICAgIDogJ3JnYmEoMjMxLCAxMTEsIDgxLCAwLjIwKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHc7IHggKz0gMTIpIHtcbiAgICAgIGNvbnN0IG54ID0geCAvIHc7XG4gICAgICBjb25zdCB3YXZlID1cbiAgICAgICAgTWF0aC5zaW4obnggKiAxMCAtIHRpbWUgKiBmcmVxICogMi4yKSAqIDggK1xuICAgICAgICBNYXRoLnNpbihueCAqIDI0IC0gdGltZSAqIGZyZXEgKiAzLjUpICogMztcbiAgICAgIGNvbnN0IHkgPSB5QmFzZSArIHdhdmU7XG4gICAgICBpZiAoeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWxhbmNlU2NhbGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBzdGF0ZTogU3R1ZGlvUmVuZGVyU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaXNTaG9ydCA9IGggPCA0ODA7XG4gICAgY29uc3QgaXNOYXJyb3cgPSB3IDwgNjAwO1xuXG4gICAgLy8gUG9zaXRpb24gdGhlIGJhbGFuY2Ugc2NhbGUgY2xlYW5seSBiZXR3ZWVuIHRvcCBIVUQgYW5kIGJvdHRvbSBjYXJkIHRyYXlcbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgY29uc3QgZnVsY3J1bVkgPSBpc1Nob3J0ID8gaCAqIDAuNDggOiBpc05hcnJvdyA/IGggKiAwLjQxIDogaCAqIDAuNDM7XG4gICAgY29uc3QgYmVhbUhhbGZMZW4gPSBNYXRoLm1pbih3ICogKGlzTmFycm93ID8gMC4zNCA6IDAuMjUpLCBpc1Nob3J0ID8gMTU1IDogMjMwKTtcbiAgICBjb25zdCBwYW5Ecm9wID0gaXNTaG9ydCA/IDUwIDogaXNOYXJyb3cgPyA2NiA6IDgyO1xuICAgIGNvbnN0IHBhblJhZGl1cyA9IE1hdGgubWluKGJlYW1IYWxmTGVuICogMC40MiwgaXNTaG9ydCA/IDU0IDogNzgpO1xuXG4gICAgY29uc3QgY29zQSA9IE1hdGguY29zKHN0YXRlLmFuZ2xlKTtcbiAgICBjb25zdCBzaW5BID0gTWF0aC5zaW4oc3RhdGUuYW5nbGUpO1xuXG4gICAgY29uc3QgbGVmdEVuZFggPSBjeCAtIGNvc0EgKiBiZWFtSGFsZkxlbjtcbiAgICBjb25zdCBsZWZ0RW5kWSA9IGZ1bGNydW1ZIC0gc2luQSAqIGJlYW1IYWxmTGVuO1xuICAgIGNvbnN0IHJpZ2h0RW5kWCA9IGN4ICsgY29zQSAqIGJlYW1IYWxmTGVuO1xuICAgIGNvbnN0IHJpZ2h0RW5kWSA9IGZ1bGNydW1ZICsgc2luQSAqIGJlYW1IYWxmTGVuO1xuXG4gICAgY29uc3QgbGVmdFBhblggPSBsZWZ0RW5kWDtcbiAgICBjb25zdCBsZWZ0UGFuWSA9IGxlZnRFbmRZICsgcGFuRHJvcDtcbiAgICBjb25zdCByaWdodFBhblggPSByaWdodEVuZFg7XG4gICAgY29uc3QgcmlnaHRQYW5ZID0gcmlnaHRFbmRZICsgcGFuRHJvcDtcblxuICAgIHRoaXMubGFzdFNjYWxlR2VvID0ge1xuICAgICAgY3gsXG4gICAgICBmdWxjcnVtWSxcbiAgICAgIGJlYW1IYWxmTGVuLFxuICAgICAgbGVmdFBhblgsXG4gICAgICBsZWZ0UGFuWSxcbiAgICAgIHJpZ2h0UGFuWCxcbiAgICAgIHJpZ2h0UGFuWSxcbiAgICAgIHBhblJhZGl1cyxcbiAgICB9O1xuXG4gICAgY29uc3QgYmFzZUhlaWdodCA9IGlzU2hvcnQgPyA3OCA6IGlzTmFycm93ID8gMTEwIDogMTI2O1xuICAgIGNvbnN0IGJhc2VZID0gZnVsY3J1bVkgKyBiYXNlSGVpZ2h0O1xuXG4gICAgLy8gU29mdCBncm91bmQgc2hhZG93IHVuZGVyIGZ1bGNydW0gYmFzZVxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg2MiwgNDcsIDQzLCAwLjEyKSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKGN4LCBiYXNlWSArIDYsIE1hdGgubWluKDExNSwgYmVhbUhhbGZMZW4gKiAwLjY1KSwgMTQsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRnVsY3J1bSBwaWxsYXIgJiB3YXJtIHJvdW5kZWQgdHJpYW5nbGUgcGVkZXN0YWxcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGNEEyNjEnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjM0UyRjJCJztcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIDEyLCBmdWxjcnVtWSArIDYpO1xuICAgIGN0eC5saW5lVG8oY3ggKyAxMiwgZnVsY3J1bVkgKyA2KTtcbiAgICBjdHgubGluZVRvKGN4ICsgMzQsIGJhc2VZIC0gMTIpO1xuICAgIGN0eC5saW5lVG8oY3ggLSAzNCwgYmFzZVkgLSAxMik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQmFzZSBwbGludGhcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gNzIsIGJhc2VZIC0gMTQsIDE0NCwgMjIsIDExKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNFOEI4OTInO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQmFsYW5jZSBCZWFtXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBmdWxjcnVtWSk7XG4gICAgY3R4LnJvdGF0ZShzdGF0ZS5hbmdsZSk7XG5cbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIC1iZWFtSGFsZkxlbiAtIDEwLCAtOCwgKGJlYW1IYWxmTGVuICsgMTApICogMiwgMTYsIDgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRTNDNic7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzNFMkYyQic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRGVjb3JhdGl2ZSBlbmQga25vYnNcbiAgICBjdHguZmlsbFN0eWxlID0gJyNFNzZGNTEnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKC1iZWFtSGFsZkxlbiwgMCwgOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNEZCMjg2JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhiZWFtSGFsZkxlbiwgMCwgOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDZW50ZXIgZnVsY3J1bSBkaWFsICYgYmFsYW5jZSBuZWVkbGVcbiAgICBjdHguZmlsbFN0eWxlID1cbiAgICAgIHN0YXRlLmFwcHJhaXNhbCA9PT0gJ2NoYWxsZW5nZSdcbiAgICAgICAgPyAnIzRGQjI4NidcbiAgICAgICAgOiBzdGF0ZS5hcHByYWlzYWwgPT09ICdiYWxhbmNpbmcnXG4gICAgICAgICAgPyAnI0Y0QTI2MSdcbiAgICAgICAgICA6ICcjRTc2RjUxJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgZnVsY3J1bVksIDIwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzNFMkYyQic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGOEYwJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgZnVsY3J1bVksIDEwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEhhbmdpbmcgY29yZHMgZm9yIGxlZnQgYW5kIHJpZ2h0IHBhbnNcbiAgICBjb25zdCBkcmF3UGFuID0gKFxuICAgICAgZW5kWDogbnVtYmVyLFxuICAgICAgZW5kWTogbnVtYmVyLFxuICAgICAgcGFuWDogbnVtYmVyLFxuICAgICAgcGFuWTogbnVtYmVyLFxuICAgICAgdGludDogc3RyaW5nLFxuICAgICAgYm9yZGVyVGludDogc3RyaW5nLFxuICAgICAgaXNSaWdodDogYm9vbGVhblxuICAgICkgPT4ge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2RTU5NTInO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZW5kWCwgZW5kWSArIDYpO1xuICAgICAgY3R4LmxpbmVUbyhwYW5YIC0gcGFuUmFkaXVzICogMC43OCwgcGFuWSAtIDIpO1xuICAgICAgY3R4Lm1vdmVUbyhlbmRYLCBlbmRZICsgNik7XG4gICAgICBjdHgubGluZVRvKHBhblggKyBwYW5SYWRpdXMgKiAwLjc4LCBwYW5ZIC0gMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEhpZ2hsaWdodCBkcm9wIHpvbmUgcmluZyB3aGVuIGRyYWdnaW5nIGEgY2FyZFxuICAgICAgaWYgKGlzUmlnaHQgJiYgc3RhdGUuaXNEcmFnZ2luZ0NhcmQpIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuZHJhZ092ZXJSaWdodFBhbiA/ICcjMkU4QjYzJyA6ICcjNEZCMjg2JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IHN0YXRlLmRyYWdPdmVyUmlnaHRQYW4gPyA0IDogMi41O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzcsIDVdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHBhblgsIHBhblkgLSAyNiwgcGFuUmFkaXVzICsgMjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBQYW4gYm93bFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRpbnQ7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBib3JkZXJUaW50O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhblggLSBwYW5SYWRpdXMsIHBhblkgLSAyKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHBhblgsIHBhblkgKyAyNiwgcGFuWCArIHBhblJhZGl1cywgcGFuWSAtIDIpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUGFuIHJpbVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGREY5JztcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcGFuWCAtIHBhblJhZGl1cyAtIDQsIHBhblkgLSA4LCAocGFuUmFkaXVzICsgNCkgKiAyLCAxMCwgNSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH07XG5cbiAgICBkcmF3UGFuKGxlZnRFbmRYLCBsZWZ0RW5kWSwgbGVmdFBhblgsIGxlZnRQYW5ZLCAnI0ZGRDJDNicsICcjM0UyRjJCJywgZmFsc2UpO1xuICAgIGRyYXdQYW4ocmlnaHRFbmRYLCByaWdodEVuZFksIHJpZ2h0UGFuWCwgcmlnaHRQYW5ZLCAnI0M5RjBERicsICcjM0UyRjJCJywgdHJ1ZSk7XG5cbiAgICAvLyBXZWlnaHQgaW5kaWNhdG9yIHBpbGxzIGJlbG93IHBhbnNcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuZHJhd1dlaWdodFBpbGwoXG4gICAgICAgIGN0eCxcbiAgICAgICAgbGVmdFBhblgsXG4gICAgICAgIGxlZnRQYW5ZICsgMjgsXG4gICAgICAgIGBGZWFyIFdlaWdodDogJHtzdGF0ZS5mZWFyV2VpZ2h0fWAsXG4gICAgICAgICcjRkZFNERDJyxcbiAgICAgICAgJyNCNTQzMjgnXG4gICAgICApO1xuICAgICAgdGhpcy5kcmF3V2VpZ2h0UGlsbChcbiAgICAgICAgY3R4LFxuICAgICAgICByaWdodFBhblgsXG4gICAgICAgIHJpZ2h0UGFuWSArIDI4LFxuICAgICAgICBgRXZpZGVuY2U6ICR7c3RhdGUucmVmcmFtZVdlaWdodH0gLyAke3N0YXRlLmZlYXJXZWlnaHR9YCxcbiAgICAgICAgc3RhdGUucmVmcmFtZVdlaWdodCA+PSBzdGF0ZS5mZWFyV2VpZ2h0ID8gJyNERkY2RUMnIDogJyNGRkY0RTYnLFxuICAgICAgICBzdGF0ZS5yZWZyYW1lV2VpZ2h0ID49IHN0YXRlLmZlYXJXZWlnaHQgPyAnIzFGNkI0OScgOiAnIzZFNTk1MidcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gTGVmdCBQYW46IENhdGFzdHJvcGhpYyBUaG91Z2h0IEJ1YmJsZVxuICAgIGlmIChzdGF0ZS5sYXllciAmJiBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5kcmF3VGhvdWdodEJ1YmJsZShcbiAgICAgICAgY3R4LFxuICAgICAgICBsZWZ0UGFuWCxcbiAgICAgICAgbGVmdFBhblkgLSAxNCxcbiAgICAgICAgc3RhdGUubGF5ZXIuZGlzdG9ydGlvbkxhYmVsLFxuICAgICAgICBzdGF0ZS5sYXllci5hbnhpb3VzVGhvdWdodCxcbiAgICAgICAgTWF0aC5taW4odyAqIChpc05hcnJvdyA/IDAuNDQgOiAwLjMpLCAyOTApLFxuICAgICAgICBpc1Nob3J0XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIFJpZ2h0IFBhbjogU3RhY2tlZCBFdmlkZW5jZSAvIFJlZnJhbWUgV2VpZ2h0IEJsb2Nrc1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5kcmF3UGxhY2VkV2VpZ2h0cyhjdHgsIHJpZ2h0UGFuWCwgcmlnaHRQYW5ZIC0gMTAsIHN0YXRlLnBsYWNlZFdlaWdodHMsIHBhblJhZGl1cyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2VpZ2h0UGlsbChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBiZzogc3RyaW5nLFxuICAgIGZnOiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTIuNXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHRleHQpLndpZHRoO1xuICAgIGNvbnN0IHB3ID0gdHcgKyAxODtcbiAgICBjb25zdCBwaCA9IDI0O1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCAtIHB3IC8gMiwgeSAtIHBoIC8gMiwgcHcsIHBoLCAxMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNjIsIDQ3LCA0MywgMC4yKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gZmc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQodGV4dCwgeCwgeSArIDAuNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Rob3VnaHRCdWJibGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcGFuWDogbnVtYmVyLFxuICAgIGJvdHRvbVk6IG51bWJlcixcbiAgICBkaXN0b3J0aW9uTGFiZWw6IHN0cmluZyxcbiAgICB0aG91Z2h0VGV4dDogc3RyaW5nLFxuICAgIG1heFdpZHRoOiBudW1iZXIsXG4gICAgaXNTaG9ydDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGZvbnRTaXplID0gaXNTaG9ydCA/IDEyIDogMTMuNTtcbiAgICBjdHguZm9udCA9IGA0MDAgJHtmb250U2l6ZX1weCBcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmYDtcblxuICAgIC8vIFdyYXAgdGV4dCBjbGVhbmx5XG4gICAgY29uc3QgcGFkWCA9IDE0O1xuICAgIGNvbnN0IGlubmVyVyA9IE1hdGgubWF4KDEzMCwgbWF4V2lkdGggLSBwYWRYICogMik7XG4gICAgY29uc3QgbGluZXMgPSB0aGlzLndyYXBUZXh0KGN0eCwgYFwiJHt0aG91Z2h0VGV4dH1cImAsIGlubmVyVyk7XG4gICAgY29uc3QgbGluZUggPSBmb250U2l6ZSAqIDEuMzI7XG4gICAgY29uc3QgaGVhZGVySCA9IDIyO1xuICAgIGNvbnN0IGJveEggPSBoZWFkZXJIICsgbGluZXMubGVuZ3RoICogbGluZUggKyAxODtcbiAgICBjb25zdCBib3hXID0gaW5uZXJXICsgcGFkWCAqIDI7XG5cbiAgICBjb25zdCBieCA9IE1hdGgubWF4KDEyLCBwYW5YIC0gYm94VyAqIDAuNTgpO1xuICAgIGNvbnN0IGJ5ID0gYm90dG9tWSAtIGJveEggLSAxMDtcblxuICAgIC8vIFRob3VnaHQgYnViYmxlIHRhaWwgY2lyY2xlc1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRjNFRSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNFNzZGNTEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocGFuWCwgYm90dG9tWSAtIDQsIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIE1haW4gYnViYmxlIGNhcmRcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGJ4LCBieSwgYm94VywgYm94SCwgMTgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI0NSwgMjQwLCAwLjk2KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0U3NkY1MSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEaXN0b3J0aW9uIGJhZGdlIHBpbGxcbiAgICBjb25zdCBiYWRnZVRleHQgPSBkaXN0b3J0aW9uTGFiZWwudG9VcHBlckNhc2UoKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTAuNXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgIGNvbnN0IGJ3ID0gY3R4Lm1lYXN1cmVUZXh0KGJhZGdlVGV4dCkud2lkdGggKyAxNDtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGJ4ICsgcGFkWCwgYnkgKyA4LCBidywgMTgsIDkpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRTBENCc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNCNTQzMjgnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChiYWRnZVRleHQsIGJ4ICsgcGFkWCArIDcsIGJ5ICsgMTcuNSk7XG5cbiAgICAvLyBUaG91Z2h0IHRleHQgbGluZXNcbiAgICBjdHguZm9udCA9IGA0MDAgJHtmb250U2l6ZX1weCBcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzRTJGMkInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBsZXQgdHkgPSBieSArIGhlYWRlckggKyA5O1xuICAgIGZvciAoY29uc3QgbGluZSBvZiBsaW5lcykge1xuICAgICAgY3R4LmZpbGxUZXh0KGxpbmUsIGJ4ICsgcGFkWCwgdHkpO1xuICAgICAgdHkgKz0gbGluZUg7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BsYWNlZFdlaWdodHMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcGFuWDogbnVtYmVyLFxuICAgIHBhblRvcFk6IG51bWJlcixcbiAgICB3ZWlnaHRzOiBQbGFjZWRXZWlnaHRbXSxcbiAgICBwYW5SYWRpdXM6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmICh3ZWlnaHRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgLy8gQ2xlYW4gcGlsbCBoaW50IGFib3ZlIGVtcHR5IHJpZ2h0IHBhbiBzbyBjb3JkcyBuZXZlciBvYnNjdXJlIHRleHRcbiAgICAgIGNvbnN0IGhpbnQgPSAnRHJvcCBSZWZyYW1lcyBIZXJlJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQoaGludCkud2lkdGg7XG4gICAgICBjb25zdCBwdyA9IHR3ICsgMTg7XG4gICAgICBjb25zdCBwaCA9IDI0O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBwYW5YIC0gcHcgLyAyLCBwYW5Ub3BZIC0gcGggLSA4LCBwdywgcGgsIDEyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI1MCwgMjQ0LCAwLjkyKSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM4NEM3QUUnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMkI2RTUwJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChoaW50LCBwYW5YLCBwYW5Ub3BZIC0gcGggLyAyIC0gNy41KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgYmxvY2tIID0gMjY7XG4gICAgY29uc3QgZ2FwID0gNTtcbiAgICBjb25zdCBtYXhCbG9ja1cgPSBNYXRoLm1heCgxMTgsIHBhblJhZGl1cyAqIDEuOSk7XG5cbiAgICB3ZWlnaHRzLmZvckVhY2goKHdJdGVtLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldFkgPSBwYW5Ub3BZIC0gKGlkeCArIDEpICogKGJsb2NrSCArIGdhcCk7XG4gICAgICAvLyBCb3VuY2UgZHJvcCBhbmltYXRpb25cbiAgICAgIGNvbnN0IGRyb3BPZmZzZXQgPSAoMSAtIHdJdGVtLmRyb3BQcm9ncmVzcykgKiA0ODtcbiAgICAgIGNvbnN0IHkgPSB0YXJnZXRZIC0gZHJvcE9mZnNldDtcbiAgICAgIGNvbnN0IGJ3ID0gTWF0aC5taW4obWF4QmxvY2tXLCAxMTAgKyB3SXRlbS53ZWlnaHQgKiAxMik7XG5cbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcGFuWCAtIGJ3IC8gMiwgeSwgYncsIGJsb2NrSCwgMTIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgIHdJdGVtLmtpbmQgPT09ICdzdHJvbmcnID8gJyM0RkIyODYnIDogd0l0ZW0ua2luZCA9PT0gJ3Rvb2wnID8gJyM2QkJGOUInIDogJyM4NEM3QUUnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMjY1RTQ2JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZERjknO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjb25zdCBsYWJlbCA9IGAke3dJdGVtLmxhYmVsfSAoKyR7d0l0ZW0ud2VpZ2h0fSlgO1xuICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBwYW5YLCB5ICsgYmxvY2tIIC8gMiArIDAuNSwgYncgLSAxMik7XG4gICAgfSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGlzdHJhY3Rpb25zKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgZGlzdHJhY3Rpb25zOiBEaXN0cmFjdGlvbkJ1YmJsZVtdLFxuICAgIHRpbWU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgZCBvZiBkaXN0cmFjdGlvbnMpIHtcbiAgICAgIGNvbnN0IHB4ID0gZC54ICogdztcbiAgICAgIGNvbnN0IHB5ID0gZC55ICogaCArIE1hdGguc2luKHRpbWUgKiAzICsgZC5pZCkgKiA0O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgZC5hbHBoYSkpO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGQudGV4dCkud2lkdGg7XG4gICAgICBjb25zdCBidyA9IE1hdGgubWF4KGQucmFkaXVzICogMiwgdHcgKyAyNCk7XG4gICAgICBjb25zdCBiaCA9IDMyO1xuXG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHB4IC0gYncgLyAyLCBweSAtIGJoIC8gMiwgYncsIGJoLCAxNik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNDAsIDIyNCwgMC45MiknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRTc2RjUxJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM4RTNFMjYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGQudGV4dCwgcHgsIHB5ICsgMC41KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcnRpY2xlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcGFydGljbGVzOiBDZWxlYnJhdGlvblBhcnRpY2xlW10pOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiBwYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHJhdGlvO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUgKiAoMC40ICsgMC42ICogcmF0aW8pLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB3cmFwVGV4dChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGV4dDogc3RyaW5nLCBtYXhXaWR0aDogbnVtYmVyKTogc3RyaW5nW10ge1xuICAgIGNvbnN0IHdvcmRzID0gdGV4dC5zcGxpdCgnICcpO1xuICAgIGNvbnN0IGxpbmVzOiBzdHJpbmdbXSA9IFtdO1xuICAgIGxldCBjdXJyZW50ID0gJyc7XG4gICAgZm9yIChjb25zdCB3b3JkIG9mIHdvcmRzKSB7XG4gICAgICBjb25zdCBjYW5kaWRhdGUgPSBjdXJyZW50ID8gYCR7Y3VycmVudH0gJHt3b3JkfWAgOiB3b3JkO1xuICAgICAgaWYgKGN0eC5tZWFzdXJlVGV4dChjYW5kaWRhdGUpLndpZHRoID4gbWF4V2lkdGggJiYgY3VycmVudCkge1xuICAgICAgICBsaW5lcy5wdXNoKGN1cnJlbnQpO1xuICAgICAgICBjdXJyZW50ID0gd29yZDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN1cnJlbnQgPSBjYW5kaWRhdGU7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChjdXJyZW50KSBsaW5lcy5wdXNoKGN1cnJlbnQpO1xuICAgIHJldHVybiBsaW5lcztcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcmFkID0gTWF0aC5taW4ociwgdyAvIDIsIGggLyAyKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcmFkLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHJhZCk7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByYWQpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgREVGQVVMVF9TQVZFLCBTQ0VOQVJJT1MsIFRPT0xfTUVUQSB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBjcmVhdGVNb2RhbENvbnRyb2xsZXIgfSBmcm9tICcuL21vZGFscyc7XG5pbXBvcnQgeyBTdHVkaW9SZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBBcHByYWlzYWxNb2RlLFxuICBDZWxlYnJhdGlvblBhcnRpY2xlLFxuICBDb25jZXB0SWQsXG4gIENvcGluZ1Rvb2xJZCxcbiAgRGlzdHJhY3Rpb25CdWJibGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQbGFjZWRXZWlnaHQsXG4gIFJlZnJhbWVDYXJkLFxuICBTYXZlUHJvZ3Jlc3MsXG4gIFNjZW5hcmlvRGVmLFxuICBTY3JlZW5TdGF0ZSxcbiAgVGhvdWdodExheWVyLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAncHVsc2VfcGVyc3BlY3RpdmVfcHJvZ3Jlc3NfdjEnO1xuXG5jbGFzcyBQdWxzZVBlcnNwZWN0aXZlR2FtZSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBwb3J0cmFpdENhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZWNnQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlciA9IG5ldyBTdHVkaW9SZW5kZXJlcigpO1xuICBwcml2YXRlIGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICBzZnhWb2x1bWU6IDAuNjIsXG4gICAgbXV0ZVN0b3JhZ2VLZXk6ICdwdWxzZV9wZXJzcGVjdGl2ZV9tdXRlZCcsXG4gIH0pO1xuICBwcml2YXRlIG1vZGFsczogUmV0dXJuVHlwZTx0eXBlb2YgY3JlYXRlTW9kYWxDb250cm9sbGVyPjtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHVpTGF5ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlU2NyZWVuOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZVNjZW5hcmlvc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkVHJheUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b29sa2l0Um93RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRyYWdHaG9zdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjZW5hcmlvTmFtZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGF5ZXJQcm9ncmVzczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQnBtOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRBcHByYWlzYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRpbWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHJpVGhvdWdodEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmlGZWVsaW5nRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRyaUFjdGlvbkVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmlOb2RlczogSFRNTEVsZW1lbnRbXTtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBkb2NrUHJvbXB0RWw6IEhUTUxFbGVtZW50O1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlUHJvZ3Jlc3MgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzZWxlY3RlZFNjZW5hcmlvSWR4ID0gMDtcbiAgcHJpdmF0ZSBzY2VuYXJpbzogU2NlbmFyaW9EZWYgPSBTQ0VOQVJJT1NbMF07XG4gIHByaXZhdGUgbGF5ZXJJZHggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgdGltZVJlbWFpbmluZyA9IDkwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIC8vIFBoeXNpY3MgJiBwaHlzaW9sb2d5XG4gIHByaXZhdGUgc2NhbGVBbmdsZSA9IC0wLjI0OyAvLyByYWRpYW5zXG4gIHByaXZhdGUgc2NhbGVWZWxvY2l0eSA9IDA7XG4gIHByaXZhdGUgZmVhcldlaWdodCA9IDU7XG4gIHByaXZhdGUgcmVmcmFtZVdlaWdodCA9IDA7XG4gIHByaXZhdGUgYnBtID0gMTIyO1xuICBwcml2YXRlIHRhcmdldEJwbSA9IDEyMjtcbiAgcHJpdmF0ZSBhcHByYWlzYWw6IEFwcHJhaXNhbE1vZGUgPSAndGhyZWF0JztcbiAgcHJpdmF0ZSBleHByZXNzaW9uID0gMDsgLy8gMCBuZXJ2b3VzLCAxIGN1cmlvdXMsIDIgY2FsbSwgMyBjb25maWRlbnRcbiAgcHJpdmF0ZSBwbGFjZWRXZWlnaHRzOiBQbGFjZWRXZWlnaHRbXSA9IFtdO1xuICBwcml2YXRlIHVzZWRDYXJkSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgaGludGVkQ2FyZElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXllckFkdmFuY2luZyA9IGZhbHNlO1xuICBwcml2YXRlIGxheWVyQWR2YW5jZVRpbWVyID0gMDtcblxuICAvLyBEaXN0cmFjdGlvbnMgJiBwYXJ0aWNsZXNcbiAgcHJpdmF0ZSBkaXN0cmFjdGlvbnM6IERpc3RyYWN0aW9uQnViYmxlW10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0RGlzdHJhY3Rpb25JZCA9IDE7XG4gIHByaXZhdGUgZGlzdHJhY3Rpb25Db29sZG93biA9IDQuNTtcbiAgcHJpdmF0ZSBoZWFydGJlYXRUaW1lciA9IDA7XG4gIHByaXZhdGUgY2xvY2tUaWNrVGltZXIgPSAwO1xuICBwcml2YXRlIHBhcnRpY2xlczogQ2VsZWJyYXRpb25QYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG5cbiAgLy8gRHJhZ2dpbmcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnZ2luZ0NhcmQ6IFJlZnJhbWVDYXJkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WSA9IDA7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ092ZXJSaWdodFBhbiA9IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZVBvaW50ZXJJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gQXVkaW8gcmVhZGluZXNzXG4gIHByaXZhdGUgYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVNcyA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3R1ZGlvLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucG9ydHJhaXRDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9ydHJhaXQtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5lY2dDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWNnLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMudWlMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpITtcbiAgICB0aGlzLnRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgICB0aGlzLnRpdGxlU2NlbmFyaW9zRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NlbmFyaW9zJykhO1xuICAgIHRoaXMuY2FyZFRyYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLXRyYXknKSE7XG4gICAgdGhpcy50b29sa2l0Um93RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbGtpdC1yb3cnKSE7XG4gICAgdGhpcy5kcmFnR2hvc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmFnLWdob3N0JykhO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRvYXN0JykhO1xuICAgIHRoaXMuaHVkU2NlbmFyaW9OYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY2VuYXJpby1uYW1lJykhO1xuICAgIHRoaXMuaHVkTGF5ZXJQcm9ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXItcHJvZ3Jlc3MnKSE7XG4gICAgdGhpcy5odWRCcG0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJwbScpITtcbiAgICB0aGlzLmh1ZEFwcHJhaXNhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXBwcmFpc2FsJykhO1xuICAgIHRoaXMuaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICAgIHRoaXMuaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMudHJpVGhvdWdodEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaS10aG91Z2h0LXRleHQnKSE7XG4gICAgdGhpcy50cmlGZWVsaW5nRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJpLWZlZWxpbmctdGV4dCcpITtcbiAgICB0aGlzLnRyaUFjdGlvbkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaS1hY3Rpb24tdGV4dCcpITtcbiAgICB0aGlzLnRyaU5vZGVzID0gW1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaS10aG91Z2h0JykhLFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaS1mZWVsaW5nJykhLFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaS1hY3Rpb24nKSEsXG4gICAgXTtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmRvY2tQcm9tcHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkb2NrLXByb21wdCcpITtcblxuICAgIHRoaXMubW9kYWxzID0gY3JlYXRlTW9kYWxDb250cm9sbGVyKFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykhLFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNhcmQnKSEsXG4gICAgICAoaXNPcGVuKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzT3Blbik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5leHBvc2VXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMucmVzaXplQ2FudmFzKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVzaXplQ2FudmFzKCkpO1xuXG4gICAgLy8gTG9hZCBzYXZlIHN0YXRlICYgYXNzZXRzIGluIHBhcmFsbGVsXG4gICAgY29uc3QgW2xvYWRlZFNhdmVdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZVByb2dyZXNzPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSksXG4gICAgICB0aGlzLnJlbmRlcmVyLmxvYWRBc3NldHMoKSxcbiAgICAgIHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9zdHVkaW9fYmdtLm1wMycsXG4gICAgICAgIHBpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NhcmRfcGljay53YXYnLFxuICAgICAgICBnb29kOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZWZyYW1lX2dvb2Qud2F2JyxcbiAgICAgICAgd2VhazogJ2Fzc2V0cy9hdWRpby9zZnhfcmVmcmFtZV93ZWFrLndhdicsXG4gICAgICAgIHRpcDogJ2Fzc2V0cy9hdWRpby9zZnhfc2NhbGVfdGlwLndhdicsXG4gICAgICAgIGhlYXJ0YmVhdDogJ2Fzc2V0cy9hdWRpby9zZnhfaGVhcnRiZWF0LndhdicsXG4gICAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2Nsb2NrX3RpY2sud2F2JyxcbiAgICAgICAgYnJlYXRoOiAnYXNzZXRzL2F1ZGlvL3NmeF9icmVhdGhfY2hpbWUud2F2JyxcbiAgICAgICAgY29tcGxldGU6ICdhc3NldHMvYXVkaW8vc2Z4X2xldmVsX2NvbXBsZXRlLndhdicsXG4gICAgICB9KSxcbiAgICAgIGRvY3VtZW50LmZvbnRzID8gZG9jdW1lbnQuZm9udHMucmVhZHkgOiBQcm9taXNlLnJlc29sdmUoKSxcbiAgICBdKTtcblxuICAgIHRoaXMuaHlkcmF0ZVNhdmUobG9hZGVkU2F2ZSk7XG4gICAgdGhpcy5yZW5kZXJUaXRsZVNjZW5hcmlvcygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMudXBkYXRlRG9ja1Byb21wdEZvclBvaW50ZXIoKTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xuXG4gICAgLy8gU3RhcnQgbGl2ZSBhbmltYXRpb24gbG9vcFxuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0RnJhbWVNcykgLyAxMDAwKSk7XG4gICAgICB0aGlzLmxhc3RGcmFtZU1zID0gbm93O1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBoeWRyYXRlU2F2ZShyYXc6IFBhcnRpYWw8U2F2ZVByb2dyZXNzPiB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgICAgdGhpcy5zYXZlID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2F2ZSA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBjb21wbGV0ZWRTY2VuYXJpb3M6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZFNjZW5hcmlvcykgPyBbLi4ucmF3LmNvbXBsZXRlZFNjZW5hcmlvc10gOiBbXSxcbiAgICAgIHVubG9ja2VkVG9vbHM6IEFycmF5LmlzQXJyYXkocmF3LnVubG9ja2VkVG9vbHMpID8gWy4uLnJhdy51bmxvY2tlZFRvb2xzXSA6IFtdLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpID8gWy4uLnJhdy5zZWVuQ29uY2VwdHNdIDogW10sXG4gICAgICB0dXRvcmlhbENvbXBsZXRlZDogQm9vbGVhbihyYXcudHV0b3JpYWxDb21wbGV0ZWQpLFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmUuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5zYXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgdW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYXVkaW9VbmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW9VbmxvY2tlZCA9IHRydWU7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDYwMCB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdNdXRlZCcgOiAnU291bmQgT24nO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEb2NrUHJvbXB0Rm9yUG9pbnRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLmRvY2tQcm9tcHRFbC50ZXh0Q29udGVudCA9IGlzQ29hcnNlXG4gICAgICA/ICdUYXAgb3IgZHJhZyBhIFJlZnJhbWUgQ2FyZCBvbnRvIHRoZSByaWdodCBwYW4gdG8gdGlwIHRoZSBzY2FsZSEnXG4gICAgICA6ICdDbGljayBvciBkcmFnIGFuIGV2aWRlbmNlLWJhc2VkIFJlZnJhbWUgQ2FyZCBvbnRvIHRoZSByaWdodCBwYW4hJztcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0U2NlbmFyaW8odGhpcy5zZWxlY3RlZFNjZW5hcmlvSWR4KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtZ3VpZGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpY2snKTtcbiAgICAgIHRoaXMubW9kYWxzLnNob3dHbG9zc2FyeSh0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLCAoKSA9PiB7fSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaWNrJyk7XG4gICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB0aGlzLm1vZGFscy5zaG93R2xvc3NhcnkodGhpcy5zYXZlLnNlZW5Db25jZXB0cywgKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tZW51Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaWNrJyk7XG4gICAgICB0aGlzLnJldHVyblRvVGl0bGUoKTtcbiAgICB9KTtcblxuICAgIC8vIENhbnZhcyBjbGljay90YXAgZm9yIGRpc21pc3NpbmcgZGlzdHJhY3Rpb24gYnViYmxlc1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCB4ID0gZS5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgICAgY29uc3QgeSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgdGhpcy50cnlEaXNtaXNzRGlzdHJhY3Rpb24oeCwgeSwgcmVjdC53aWR0aCwgcmVjdC5oZWlnaHQpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgbW92ZS91cCBmb3IgY2FyZCBkcmFnZ2luZ1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhZ2dpbmdDYXJkIHx8IGUucG9pbnRlcklkICE9PSB0aGlzLmFjdGl2ZVBvaW50ZXJJZCkgcmV0dXJuO1xuICAgICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLmRyYWdTdGFydFg7XG4gICAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIHRoaXMuZHJhZ1N0YXJ0WTtcbiAgICAgIGlmICghdGhpcy5kcmFnTW92ZWQgJiYgTWF0aC5oeXBvdChkeCwgZHkpID4gMTApIHtcbiAgICAgICAgdGhpcy5kcmFnTW92ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmRyYWdHaG9zdEVsLnRleHRDb250ZW50ID0gdGhpcy5kcmFnZ2luZ0NhcmQudGV4dDtcbiAgICAgICAgdGhpcy5kcmFnR2hvc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmRyYWdNb3ZlZCkge1xuICAgICAgICB0aGlzLmRyYWdHaG9zdEVsLnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFh9cHhgO1xuICAgICAgICB0aGlzLmRyYWdHaG9zdEVsLnN0eWxlLnRvcCA9IGAke2UuY2xpZW50WX1weGA7XG4gICAgICAgIHRoaXMuZHJhZ092ZXJSaWdodFBhbiA9IHRoaXMuaXNQb2ludE92ZXJSaWdodFBhbihlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZ0NhcmQgfHwgZS5wb2ludGVySWQgIT09IHRoaXMuYWN0aXZlUG9pbnRlcklkKSByZXR1cm47XG4gICAgICBjb25zdCBjYXJkID0gdGhpcy5kcmFnZ2luZ0NhcmQ7XG4gICAgICBjb25zdCB3YXNEcmFnID0gdGhpcy5kcmFnTW92ZWQ7XG4gICAgICBjb25zdCBvdmVyUmlnaHQgPSB0aGlzLmlzUG9pbnRPdmVyUmlnaHRQYW4oZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuXG4gICAgICB0aGlzLmRyYWdnaW5nQ2FyZCA9IG51bGw7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IG51bGw7XG4gICAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5kcmFnT3ZlclJpZ2h0UGFuID0gZmFsc2U7XG4gICAgICB0aGlzLmRyYWdHaG9zdEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgICBpZiAoIXdhc0RyYWcgfHwgb3ZlclJpZ2h0KSB7XG4gICAgICAgIHRoaXMuYXBwbHlSZWZyYW1lQ2FyZChjYXJkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4ge1xuICAgICAgdGhpcy5kcmFnZ2luZ0NhcmQgPSBudWxsO1xuICAgICAgdGhpcy5hY3RpdmVQb2ludGVySWQgPSBudWxsO1xuICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ092ZXJSaWdodFBhbiA9IGZhbHNlO1xuICAgICAgdGhpcy5kcmFnR2hvc3RFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoMS00IHRvIHBpY2sgY2FyZHMsIE0gdG8gbXV0ZSwgRXNjIHRvIGNsb3NlIGd1aWRlKVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgICAgIHRoaXMuc3RhcnRTY2VuYXJpbyh0aGlzLnNlbGVjdGVkU2NlbmFyaW9JZHgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkICYmICF0aGlzLm1vZGFscy5pc09wZW4oKSkge1xuICAgICAgICBjb25zdCBsYXllciA9IHRoaXMuZ2V0Q3VycmVudExheWVyKCk7XG4gICAgICAgIGlmICghbGF5ZXIpIHJldHVybjtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGUua2V5KSAtIDE7XG4gICAgICAgIGlmIChpZHggPj0gMCAmJiBpZHggPCBsYXllci5jYXJkcy5sZW5ndGgpIHtcbiAgICAgICAgICBjb25zdCBjYXJkID0gbGF5ZXIuY2FyZHNbaWR4XTtcbiAgICAgICAgICBpZiAoIXRoaXMudXNlZENhcmRJZHMuaGFzKGNhcmQuaWQpKSB7XG4gICAgICAgICAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgICAgICAgICB0aGlzLmFwcGx5UmVmcmFtZUNhcmQoY2FyZCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICAgIGNvbnN0IG5leHRDYXJkID0gbGF5ZXIuY2FyZHMuZmluZCgoYykgPT4gIXRoaXMudXNlZENhcmRJZHMuaGFzKGMuaWQpKTtcbiAgICAgICAgICBpZiAobmV4dENhcmQpIHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICAgICAgICAgIHRoaXMuYXBwbHlSZWZyYW1lQ2FyZChuZXh0Q2FyZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlc2l6ZUNhbnZhcygpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodyAqIGRwcikpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IoaCAqIGRwcikpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZVNjZW5hcmlvcygpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlU2NlbmFyaW9zRWwuaW5uZXJIVE1MID0gU0NFTkFSSU9TLm1hcCgoc2MsIGkpID0+IHtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gaSA9PT0gdGhpcy5zZWxlY3RlZFNjZW5hcmlvSWR4ID8gJ3NlbGVjdGVkJyA6ICcnO1xuICAgICAgY29uc3QgY29tcGxldGVkID0gdGhpcy5zYXZlLmNvbXBsZXRlZFNjZW5hcmlvcy5pbmNsdWRlcyhzYy5pZCkgPyAnY29tcGxldGVkJyA6ICcnO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInNjZW5hcmlvLWNoaXAgJHtzZWxlY3RlZH0gJHtjb21wbGV0ZWR9XCIgZGF0YS1pZHg9XCIke2l9XCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgIDxzdHJvbmc+JHtzYy5zaG9ydFRpdGxlfTwvc3Ryb25nPlxuICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjExcHg7Y29sb3I6IzZFNTk1MjtcIj4ke3NjLmxheWVycy5sZW5ndGh9IFRob3VnaHRzPC9zcGFuPlxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLnRpdGxlU2NlbmFyaW9zRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zY2VuYXJpby1jaGlwJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaWNrJyk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRTY2VuYXJpb0lkeCA9IE51bWJlcihidG4uZGF0YXNldC5pZHgpIHx8IDA7XG4gICAgICAgIHRoaXMucmVuZGVyVGl0bGVTY2VuYXJpb3MoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXR1cm5Ub1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxzLmNsb3NlKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5kaXN0cmFjdGlvbnMgPSBbXTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlclRpdGxlU2NlbmFyaW9zKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTY2VuYXJpbyhpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZFNjZW5hcmlvSWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oU0NFTkFSSU9TLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5zY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLnNlbGVjdGVkU2NlbmFyaW9JZHhdO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubGF5ZXJJZHggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IHRoaXMuc2NlbmFyaW8uZHVyYXRpb25TZWM7XG4gICAgdGhpcy5icG0gPSB0aGlzLnNjZW5hcmlvLnN0YXJ0QnBtO1xuICAgIHRoaXMudGFyZ2V0QnBtID0gdGhpcy5zY2VuYXJpby5zdGFydEJwbTtcbiAgICB0aGlzLmRpc3RyYWN0aW9ucyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5sYXllckFkdmFuY2luZyA9IGZhbHNlO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG5cbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFNjZW5hcmlvTmFtZS50ZXh0Q29udGVudCA9IHRoaXMuc2NlbmFyaW8udGl0bGU7XG5cbiAgICB0aGlzLmxvYWRMYXllcigwKTtcbiAgICB0aGlzLnJlbmRlclRvb2xraXQoKTtcblxuICAgIC8vIEZpcnN0LXRpbWUgaW50ZXJhY3RpdmUgdHV0b3JpYWwgYmVmb3JlIFNjZW5hcmlvIDFcbiAgICBpZiAoIXRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCAmJiB0aGlzLnNlbGVjdGVkU2NlbmFyaW9JZHggPT09IDApIHtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMubW9kYWxzLnNob3dUdXRvcmlhbCgoKSA9PiB7XG4gICAgICAgIHRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWFya0NvbmNlcHRTZWVuKCdhcm91c2FsX2FwcHJhaXNhbCcpO1xuICAgICAgICB0aGlzLm1hcmtDb25jZXB0U2VlbigndGhvdWdodF90cmlhbmdsZScpO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMubWF5YmVTaG93TGF5ZXJDb25jZXB0KCk7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tYXliZVNob3dMYXllckNvbmNlcHQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRMYXllcigpOiBUaG91Z2h0TGF5ZXIgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5zY2VuYXJpby5sYXllcnNbdGhpcy5sYXllcklkeF0gPz8gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZExheWVyKGlkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5sYXllcklkeCA9IGlkeDtcbiAgICBjb25zdCBsYXllciA9IHRoaXMuZ2V0Q3VycmVudExheWVyKCk7XG4gICAgaWYgKCFsYXllcikgcmV0dXJuO1xuXG4gICAgdGhpcy5mZWFyV2VpZ2h0ID0gbGF5ZXIuZmVhcldlaWdodDtcbiAgICB0aGlzLnJlZnJhbWVXZWlnaHQgPSAwO1xuICAgIHRoaXMucGxhY2VkV2VpZ2h0cyA9IFtdO1xuICAgIHRoaXMudXNlZENhcmRJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmhpbnRlZENhcmRJZCA9IG51bGw7XG4gICAgdGhpcy5sYXllckFkdmFuY2luZyA9IGZhbHNlO1xuICAgIHRoaXMubGF5ZXJBZHZhbmNlVGltZXIgPSAwO1xuXG4gICAgLy8gVGlwIHNjYWxlIHRvd2FyZCBmZWFyIHBhbiB0byBkcmFtYXRpemUgdGhlIGluY29taW5nIGFueGlvdXMgdGhvdWdodFxuICAgIHRoaXMuc2NhbGVBbmdsZSA9IC0wLjI1O1xuICAgIHRoaXMuc2NhbGVWZWxvY2l0eSA9IC0wLjM1O1xuICAgIHRoaXMudXBkYXRlQXBwcmFpc2FsU3RhdGUoKTtcbiAgICB0aGlzLnJlbmRlckNhcmRUcmF5KCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgbWFya0NvbmNlcHRTZWVuKGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpKSB7XG4gICAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2goaWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVTaG93TGF5ZXJDb25jZXB0KCk6IHZvaWQge1xuICAgIGNvbnN0IGxheWVyID0gdGhpcy5nZXRDdXJyZW50TGF5ZXIoKTtcbiAgICBpZiAoIWxheWVyPy5jb25jZXB0SWQpIHJldHVybjtcbiAgICBpZiAodGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhsYXllci5jb25jZXB0SWQpKSByZXR1cm47XG5cbiAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgY29uc3QgY2lkID0gbGF5ZXIuY29uY2VwdElkO1xuICAgIHRoaXMubWFya0NvbmNlcHRTZWVuKGNpZCk7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMubW9kYWxzLnNob3dDb25jZXB0KGNpZCwgKCkgPT4ge1xuICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2FyZFRyYXkoKTogdm9pZCB7XG4gICAgY29uc3QgbGF5ZXIgPSB0aGlzLmdldEN1cnJlbnRMYXllcigpO1xuICAgIGlmICghbGF5ZXIpIHJldHVybjtcblxuICAgIHRoaXMuY2FyZFRyYXlFbC5pbm5lckhUTUwgPSBsYXllci5jYXJkc1xuICAgICAgLm1hcCgoY2FyZCkgPT4ge1xuICAgICAgICBjb25zdCB1c2VkID0gdGhpcy51c2VkQ2FyZElkcy5oYXMoY2FyZC5pZCk7XG4gICAgICAgIGNvbnN0IGlzSGludGVkID0gdGhpcy5oaW50ZWRDYXJkSWQgPT09IGNhcmQuaWQgJiYgIXVzZWQ7XG4gICAgICAgIGNvbnN0IHRhZ0NsYXNzID0gdXNlZFxuICAgICAgICAgID8gY2FyZC5raW5kID09PSAndHJhcCdcbiAgICAgICAgICAgID8gJ3RyYXAtcmV2ZWFsZWQnXG4gICAgICAgICAgICA6ICdnb29kLXJldmVhbGVkJ1xuICAgICAgICAgIDogJyc7XG4gICAgICAgIGNvbnN0IHRhZ1RleHQgPSB1c2VkXG4gICAgICAgICAgPyBjYXJkLmtpbmQgPT09ICd0cmFwJ1xuICAgICAgICAgICAgPyBgJHtjYXJkLnRhZ30gKCR7Y2FyZC53ZWlnaHR9KWBcbiAgICAgICAgICAgIDogYCR7Y2FyZC50YWd9ICgrJHtjYXJkLndlaWdodH0pYFxuICAgICAgICAgIDogY2FyZC5raW5kID09PSAndHJhcCdcbiAgICAgICAgICAgID8gJ0lubmVyIFJlZmxleCdcbiAgICAgICAgICAgIDogY2FyZC50YWc7XG5cbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICBjbGFzcz1cInJlZnJhbWUtY2FyZCAke3VzZWQgPyAndXNlZCcgOiAnJ30gJHtpc0hpbnRlZCA/ICdoaW50LWdsb3cnIDogJyd9XCJcbiAgICAgICAgICAgIGRhdGEtY2FyZC1pZD1cIiR7Y2FyZC5pZH1cIlxuICAgICAgICAgICAgdHlwZT1cImJ1dHRvblwiXG4gICAgICAgICAgICAke3VzZWQgPyAnZGlzYWJsZWQnIDogJyd9XG4gICAgICAgICAgPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtdG9wLXJvd1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtdGFnICR7dGFnQ2xhc3N9XCI+JHt0YWdUZXh0fTwvc3Bhbj5cbiAgICAgICAgICAgICAgJHtpc0hpbnRlZCA/ICc8c3BhbiBjbGFzcz1cImNhcmQtdGFnIGdvb2QtcmV2ZWFsZWRcIj5cdTI2MDUgQmVzdCBDdWU8L3NwYW4+JyA6ICcnfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC10ZXh0XCI+JHtjYXJkLnRleHR9PC9kaXY+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5jYXJkVHJheUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcucmVmcmFtZS1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgICAgIGNvbnN0IGNpZCA9IGJ0bi5kYXRhc2V0LmNhcmRJZDtcbiAgICAgICAgY29uc3QgY2FyZCA9IGxheWVyLmNhcmRzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNpZCk7XG4gICAgICAgIGlmICghY2FyZCB8fCB0aGlzLnVzZWRDYXJkSWRzLmhhcyhjYXJkLmlkKSB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmxheWVyQWR2YW5jaW5nKSByZXR1cm47XG5cbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaWNrJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdDYXJkID0gY2FyZDtcbiAgICAgICAgdGhpcy5hY3RpdmVQb2ludGVySWQgPSBlLnBvaW50ZXJJZDtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgICB0aGlzLmRyYWdTdGFydFkgPSBlLmNsaWVudFk7XG4gICAgICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZHJhZ092ZXJSaWdodFBhbiA9IGZhbHNlO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvb2xraXQoKTogdm9pZCB7XG4gICAgY29uc3QgYWxsVG9vbHM6IENvcGluZ1Rvb2xJZFtdID0gWydib3hfYnJlYXRoaW5nJywgJ2dyb3VuZGluZ181NDMyMScsICdjdWVfY2FyZHMnXTtcbiAgICB0aGlzLnRvb2xraXRSb3dFbC5pbm5lckhUTUwgPSBhbGxUb29sc1xuICAgICAgLm1hcCgodGlkKSA9PiB7XG4gICAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5zYXZlLnVubG9ja2VkVG9vbHMuaW5jbHVkZXModGlkKTtcbiAgICAgICAgY29uc3QgbWV0YSA9IFRPT0xfTUVUQVt0aWRdO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgIGNsYXNzPVwiYnRuIGJ0bi1zb2Z0ICR7dW5sb2NrZWQgPyAnYWN0aXZlLXRvb2wnIDogJyd9XCJcbiAgICAgICAgICAgIGRhdGEtdG9vbD1cIiR7dGlkfVwiXG4gICAgICAgICAgICB0eXBlPVwiYnV0dG9uXCJcbiAgICAgICAgICAgIHRpdGxlPVwiJHt1bmxvY2tlZCA/IG1ldGEuZGVzYyA6ICdDb21wbGV0ZSBzY2VuYXJpb3MgdG8gdW5sb2NrISd9XCJcbiAgICAgICAgICAgICR7dW5sb2NrZWQgPyAnJyA6ICdkaXNhYmxlZCBzdHlsZT1cIm9wYWNpdHk6MC41NTtjdXJzb3I6bm90LWFsbG93ZWQ7XCInfVxuICAgICAgICAgID5cbiAgICAgICAgICAgICR7dW5sb2NrZWQgPyBtZXRhLnNob3J0IDogYFx1RDgzRFx1REQxMiAke21ldGEuc2hvcnR9YH1cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLnRvb2xraXRSb3dFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignYnV0dG9uW2RhdGEtdG9vbF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdGlkID0gYnRuLmRhdGFzZXQudG9vbCBhcyBDb3BpbmdUb29sSWQ7XG4gICAgICAgIGlmICghdGhpcy5zYXZlLnVubG9ja2VkVG9vbHMuaW5jbHVkZXModGlkKSB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmxheWVyQWR2YW5jaW5nKSByZXR1cm47XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICAgICAgdGhpcy5hY3RpdmF0ZUNvcGluZ1Rvb2wodGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhY3RpdmF0ZUNvcGluZ1Rvb2wodGlkOiBDb3BpbmdUb29sSWQpOiB2b2lkIHtcbiAgICBpZiAodGlkID09PSAnYm94X2JyZWF0aGluZycpIHtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMubW9kYWxzLnNob3dCb3hCcmVhdGhpbmcoXG4gICAgICAgICgpID0+IHRoaXMuYXVkaW8ucGxheVNmeCgnYnJlYXRoJywgeyB2b2x1bWU6IDAuNDUgfSksXG4gICAgICAgICgpID0+IHtcbiAgICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWluKHRoaXMuc2NlbmFyaW8uZHVyYXRpb25TZWMsIHRoaXMudGltZVJlbWFpbmluZyArIDE0KTtcbiAgICAgICAgICB0aGlzLnJlZnJhbWVXZWlnaHQgKz0gMjtcbiAgICAgICAgICB0aGlzLnBsYWNlZFdlaWdodHMucHVzaCh7XG4gICAgICAgICAgICBpZDogYHRvb2xfYnJlYXRoXyR7RGF0ZS5ub3coKX1gLFxuICAgICAgICAgICAgbGFiZWw6ICdCb3ggQnJlYXRoJyxcbiAgICAgICAgICAgIHdlaWdodDogMixcbiAgICAgICAgICAgIGtpbmQ6ICd0b29sJyxcbiAgICAgICAgICAgIGRyb3BQcm9ncmVzczogMCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICB0aGlzLnNjYWxlVmVsb2NpdHkgKz0gMC45O1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMzU7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdnb29kJyk7XG4gICAgICAgICAgdGhpcy5zaG93VG9hc3QoJ0JveCBCcmVhdGhpbmcgc3RlYWRpZWQgeW91ciBwdWxzZSAoKzE0cyBidWZmZXIgJiArMiBjb3VudGVyd2VpZ2h0KSEnLCAnZ29vZCcpO1xuICAgICAgICAgIHRoaXMuY2hlY2tMYXllclRpcHBlZCgpO1xuICAgICAgICB9LFxuICAgICAgICAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHRpZCA9PT0gJ2dyb3VuZGluZ181NDMyMScpIHtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMubW9kYWxzLnNob3dHcm91bmRpbmcoXG4gICAgICAgICgpID0+IHRoaXMuYXVkaW8ucGxheVNmeCgncGljaycsIHsgdm9sdW1lOiAwLjUgfSksXG4gICAgICAgICgpID0+IHtcbiAgICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuZGlzdHJhY3Rpb25zID0gW107XG4gICAgICAgICAgdGhpcy5yZWZyYW1lV2VpZ2h0ICs9IDI7XG4gICAgICAgICAgdGhpcy5wbGFjZWRXZWlnaHRzLnB1c2goe1xuICAgICAgICAgICAgaWQ6IGB0b29sX2dyb3VuZF8ke0RhdGUubm93KCl9YCxcbiAgICAgICAgICAgIGxhYmVsOiAnR3JvdW5kZWQnLFxuICAgICAgICAgICAgd2VpZ2h0OiAyLFxuICAgICAgICAgICAga2luZDogJ3Rvb2wnLFxuICAgICAgICAgICAgZHJvcFByb2dyZXNzOiAwLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHRoaXMuc2NhbGVWZWxvY2l0eSArPSAwLjk7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dvb2QnKTtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdCgnNS00LTMtMi0xIEdyb3VuZGluZyBjbGVhcmVkIGRpc3RyYWN0aW9ucyAmIGFkZGVkICsyIGZvY3VzIScsICdnb29kJyk7XG4gICAgICAgICAgdGhpcy5jaGVja0xheWVyVGlwcGVkKCk7XG4gICAgICAgIH0sXG4gICAgICAgICgpID0+IHtcbiAgICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAodGlkID09PSAnY3VlX2NhcmRzJykge1xuICAgICAgY29uc3QgbGF5ZXIgPSB0aGlzLmdldEN1cnJlbnRMYXllcigpO1xuICAgICAgaWYgKCFsYXllcikgcmV0dXJuO1xuICAgICAgY29uc3QgYmVzdCA9IGxheWVyLmNhcmRzLmZpbmQoKGMpID0+IGMua2luZCA9PT0gJ3N0cm9uZycgJiYgIXRoaXMudXNlZENhcmRJZHMuaGFzKGMuaWQpKTtcbiAgICAgIGlmIChiZXN0KSB7XG4gICAgICAgIHRoaXMuaGludGVkQ2FyZElkID0gYmVzdC5pZDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdicmVhdGgnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgICAgdGhpcy5yZW5kZXJDYXJkVHJheSgpO1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnQ3VlIENhcmQgaGlnaGxpZ2h0ZWQgdGhlIHN0cm9uZ2VzdCBldmlkZW5jZS1iYXNlZCByZWZyYW1lIScsICdnb29kJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnWW91IGFscmVhZHkgZm91bmQgdGhlIHN0cm9uZ2VzdCByZWZyYW1lIG9uIHRoaXMgdGhvdWdodCEnLCAnZ29vZCcpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaXNQb2ludE92ZXJSaWdodFBhbihjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IGcgPSB0aGlzLnJlbmRlcmVyLmxhc3RTY2FsZUdlbztcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh4IC0gZy5yaWdodFBhblgsIHkgLSAoZy5yaWdodFBhblkgLSAyNCkpO1xuICAgIHJldHVybiBkaXN0IDw9IGcucGFuUmFkaXVzICsgNjU7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5UmVmcmFtZUNhcmQoY2FyZDogUmVmcmFtZUNhcmQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51c2VkQ2FyZElkcy5oYXMoY2FyZC5pZCkgfHwgdGhpcy5sYXllckFkdmFuY2luZykgcmV0dXJuO1xuICAgIHRoaXMudXNlZENhcmRJZHMuYWRkKGNhcmQuaWQpO1xuXG4gICAgaWYgKGNhcmQua2luZCA9PT0gJ3RyYXAnIHx8IGNhcmQud2VpZ2h0IDw9IDApIHtcbiAgICAgIHRoaXMuZmVhcldlaWdodCArPSAxO1xuICAgICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDEsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICAgIHRoaXMuc2NhbGVWZWxvY2l0eSAtPSAxLjE7XG4gICAgICB0aGlzLmJwbSA9IE1hdGgubWluKDE0NCwgdGhpcy5icG0gKyA2KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2VhaycpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoY2FyZC5mZWVkYmFjaywgJ3dhcm4nKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlZnJhbWVXZWlnaHQgKz0gY2FyZC53ZWlnaHQ7XG4gICAgICB0aGlzLnNjb3JlICs9IGNhcmQua2luZCA9PT0gJ3N0cm9uZycgPyAxMjAgOiA3MDtcbiAgICAgIHRoaXMucGxhY2VkV2VpZ2h0cy5wdXNoKHtcbiAgICAgICAgaWQ6IGNhcmQuaWQsXG4gICAgICAgIGxhYmVsOiBjYXJkLnRhZyxcbiAgICAgICAgd2VpZ2h0OiBjYXJkLndlaWdodCxcbiAgICAgICAga2luZDogY2FyZC5raW5kLFxuICAgICAgICBkcm9wUHJvZ3Jlc3M6IDAsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuc2NhbGVWZWxvY2l0eSArPSAwLjggKyBjYXJkLndlaWdodCAqIDAuMjI7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dvb2QnKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGNhcmQuZmVlZGJhY2ssICdnb29kJyk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcbiAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMoXG4gICAgICAgIHRoaXMucmVuZGVyZXIubGFzdFNjYWxlR2VvLnJpZ2h0UGFuWCxcbiAgICAgICAgdGhpcy5yZW5kZXJlci5sYXN0U2NhbGVHZW8ucmlnaHRQYW5ZIC0gMjAsXG4gICAgICAgIGNhcmQua2luZCA9PT0gJ3N0cm9uZycgPyAxOCA6IDEwXG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlQXBwcmFpc2FsU3RhdGUoKTtcbiAgICB0aGlzLnJlbmRlckNhcmRUcmF5KCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLmNoZWNrTGF5ZXJUaXBwZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tMYXllclRpcHBlZCgpOiB2b2lkIHtcbiAgICB0aGlzLnVwZGF0ZUFwcHJhaXNhbFN0YXRlKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIGlmICh0aGlzLnJlZnJhbWVXZWlnaHQgPj0gdGhpcy5mZWFyV2VpZ2h0ICYmICF0aGlzLmxheWVyQWR2YW5jaW5nKSB7XG4gICAgICB0aGlzLmxheWVyQWR2YW5jaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMubGF5ZXJBZHZhbmNlVGltZXIgPSAxLjQ1O1xuICAgICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpcCcpO1xuICAgICAgdGhpcy5kaXN0cmFjdGlvbnMuZm9yRWFjaCgoZCkgPT4ge1xuICAgICAgICBkLmRpc21pc3NpbmcgPSB0cnVlO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnNwYXduUGFydGljbGVzKFxuICAgICAgICB0aGlzLnJlbmRlcmVyLmxhc3RTY2FsZUdlby5jeCxcbiAgICAgICAgdGhpcy5yZW5kZXJlci5sYXN0U2NhbGVHZW8uZnVsY3J1bVkgLSAyMCxcbiAgICAgICAgMjhcbiAgICAgICk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnU2NhbGUgdGlwcGVkISBBcm91c2FsIHNoaWZ0ZWQgaW50byBmb2N1c2VkIGV4Y2l0ZW1lbnQhJywgJ2dvb2QnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlU2NlbmFyaW8od29uOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSB3b24gPyAndmljdG9yeScgOiAnZ2FtZW92ZXInO1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcblxuICAgIGxldCBuZXdseVVubG9ja2VkVG9vbDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKHdvbikge1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZyAqIDQpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjb21wbGV0ZScpO1xuICAgICAgaWYgKCF0aGlzLnNhdmUuY29tcGxldGVkU2NlbmFyaW9zLmluY2x1ZGVzKHRoaXMuc2NlbmFyaW8uaWQpKSB7XG4gICAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRTY2VuYXJpb3MucHVzaCh0aGlzLnNjZW5hcmlvLmlkKTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5zYXZlLnVubG9ja2VkVG9vbHMuaW5jbHVkZXModGhpcy5zY2VuYXJpby51bmxvY2tUb29sKSkge1xuICAgICAgICB0aGlzLnNhdmUudW5sb2NrZWRUb29scy5wdXNoKHRoaXMuc2NlbmFyaW8udW5sb2NrVG9vbCk7XG4gICAgICAgIG5ld2x5VW5sb2NrZWRUb29sID0gdGhpcy5zY2VuYXJpby51bmxvY2tUb29sTmFtZTtcbiAgICAgICAgLy8gQWxzbyBtYXJrIGl0cyBjb25jZXB0IHNlZW4gd2hlbiB1bmxvY2tlZFxuICAgICAgICBpZiAodGhpcy5zY2VuYXJpby51bmxvY2tUb29sID09PSAnYm94X2JyZWF0aGluZycpIHtcbiAgICAgICAgICB0aGlzLm1hcmtDb25jZXB0U2VlbignYm94X2JyZWF0aGluZycpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc2NlbmFyaW8udW5sb2NrVG9vbCA9PT0gJ2dyb3VuZGluZ181NDMyMScpIHtcbiAgICAgICAgICB0aGlzLm1hcmtDb25jZXB0U2VlbignZ3JvdW5kaW5nXzU0MzIxJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3ZWFrJyk7XG4gICAgfVxuXG4gICAgY29uc3QgaGFzTmV4dFNjZW5hcmlvID0gdGhpcy5zZWxlY3RlZFNjZW5hcmlvSWR4IDwgU0NFTkFSSU9TLmxlbmd0aCAtIDE7XG4gICAgdGhpcy5tb2RhbHMuc2hvd1NjZW5hcmlvUmVzdWx0KHtcbiAgICAgIHdvbixcbiAgICAgIHNjZW5hcmlvOiB0aGlzLnNjZW5hcmlvLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBmaW5hbEJwbTogdGhpcy5icG0sXG4gICAgICBoYXNOZXh0U2NlbmFyaW8sXG4gICAgICBuZXdseVVubG9ja2VkVG9vbCxcbiAgICAgIG9uTmV4dDogKCkgPT4gdGhpcy5zdGFydFNjZW5hcmlvKHRoaXMuc2VsZWN0ZWRTY2VuYXJpb0lkeCArIDEpLFxuICAgICAgb25SZXBsYXk6ICgpID0+IHRoaXMuc3RhcnRTY2VuYXJpbyh0aGlzLnNlbGVjdGVkU2NlbmFyaW9JZHgpLFxuICAgICAgb25NZW51OiAoKSA9PiB0aGlzLnJldHVyblRvVGl0bGUoKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQXBwcmFpc2FsU3RhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgcmF0aW8gPSB0aGlzLmZlYXJXZWlnaHQgPiAwID8gdGhpcy5yZWZyYW1lV2VpZ2h0IC8gdGhpcy5mZWFyV2VpZ2h0IDogMTtcbiAgICBpZiAocmF0aW8gPj0gMSkge1xuICAgICAgdGhpcy5hcHByYWlzYWwgPSAnY2hhbGxlbmdlJztcbiAgICAgIHRoaXMuZXhwcmVzc2lvbiA9IDM7IC8vIGNvbmZpZGVudCAmIGVuZXJnaXplZFxuICAgICAgdGhpcy50YXJnZXRCcG0gPSB0aGlzLnNjZW5hcmlvLnRhcmdldEJwbTtcbiAgICB9IGVsc2UgaWYgKHJhdGlvID49IDAuNDUpIHtcbiAgICAgIHRoaXMuYXBwcmFpc2FsID0gJ2JhbGFuY2luZyc7XG4gICAgICB0aGlzLmV4cHJlc3Npb24gPSByYXRpbyA+PSAwLjcyID8gMiA6IDE7IC8vIGNhbG0gb3IgY3VyaW91c1xuICAgICAgdGhpcy50YXJnZXRCcG0gPVxuICAgICAgICB0aGlzLnNjZW5hcmlvLnN0YXJ0QnBtIC0gKHRoaXMuc2NlbmFyaW8uc3RhcnRCcG0gLSB0aGlzLnNjZW5hcmlvLnRhcmdldEJwbSkgKiByYXRpbyAqIDAuODtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hcHByYWlzYWwgPSAndGhyZWF0JztcbiAgICAgIHRoaXMuZXhwcmVzc2lvbiA9IDA7IC8vIG5lcnZvdXNcbiAgICAgIHRoaXMudGFyZ2V0QnBtID0gdGhpcy5zY2VuYXJpby5zdGFydEJwbSArIE1hdGgubWF4KDAsIHRoaXMuZGlzdHJhY3Rpb25zLmxlbmd0aCAqIDIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGxheWVyID0gdGhpcy5nZXRDdXJyZW50TGF5ZXIoKTtcbiAgICB0aGlzLmh1ZExheWVyUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgVGhvdWdodCAke3RoaXMubGF5ZXJJZHggKyAxfSBvZiAke3RoaXMuc2NlbmFyaW8ubGF5ZXJzLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkQnBtLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0aGlzLmJwbSl9IEJQTWA7XG4gICAgdGhpcy5odWRUaW1lci50ZXh0Q29udGVudCA9IGAke01hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpKX1zYDtcbiAgICB0aGlzLmh1ZFRpbWVyLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHRoaXMudGltZVJlbWFpbmluZyA8PSAxNSk7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc2NvcmV9YDtcblxuICAgIHRoaXMuaHVkQXBwcmFpc2FsLmNsYXNzTmFtZSA9ICdhcHByYWlzYWwtdGFnJztcbiAgICBpZiAodGhpcy5hcHByYWlzYWwgPT09ICdjaGFsbGVuZ2UnKSB7XG4gICAgICB0aGlzLmh1ZEFwcHJhaXNhbC5jbGFzc0xpc3QuYWRkKCdhcHByYWlzYWwtY2hhbGxlbmdlJyk7XG4gICAgICB0aGlzLmh1ZEFwcHJhaXNhbC50ZXh0Q29udGVudCA9ICdFeGNpdGVkIEZvY3VzJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuYXBwcmFpc2FsID09PSAnYmFsYW5jaW5nJykge1xuICAgICAgdGhpcy5odWRBcHByYWlzYWwuY2xhc3NMaXN0LmFkZCgnYXBwcmFpc2FsLWJhbGFuY2luZycpO1xuICAgICAgdGhpcy5odWRBcHByYWlzYWwudGV4dENvbnRlbnQgPSAnQmFsYW5jaW5nLi4uJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRBcHByYWlzYWwuY2xhc3NMaXN0LmFkZCgnYXBwcmFpc2FsLXRocmVhdCcpO1xuICAgICAgdGhpcy5odWRBcHByYWlzYWwudGV4dENvbnRlbnQgPSAnVGhyZWF0IE1vZGUnO1xuICAgIH1cblxuICAgIGlmIChsYXllcikge1xuICAgICAgY29uc3QgdHJpID0gdGhpcy5hcHByYWlzYWwgPT09ICdjaGFsbGVuZ2UnID8gbGF5ZXIuY2hhbGxlbmdlVHJpYW5nbGUgOiBsYXllci50aHJlYXRUcmlhbmdsZTtcbiAgICAgIHRoaXMudHJpVGhvdWdodEVsLnRleHRDb250ZW50ID0gdHJpLnRob3VnaHQ7XG4gICAgICB0aGlzLnRyaUZlZWxpbmdFbC50ZXh0Q29udGVudCA9IHRyaS5mZWVsaW5nO1xuICAgICAgdGhpcy50cmlBY3Rpb25FbC50ZXh0Q29udGVudCA9IHRyaS5hY3Rpb247XG4gICAgICB0aGlzLnRyaU5vZGVzLmZvckVhY2goKG4pID0+IG4uY2xhc3NMaXN0LnRvZ2dsZSgncmVmcmFtZWQnLCB0aGlzLmFwcHJhaXNhbCA9PT0gJ2NoYWxsZW5nZScpKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcmVyLmRyYXdQb3J0cmFpdCh0aGlzLnBvcnRyYWl0Q2FudmFzLCB0aGlzLmV4cHJlc3Npb24pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobXNnOiBzdHJpbmcsIHRvbmU6ICdnb29kJyB8ICd3YXJuJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdEVsLnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdEVsLmNsYXNzTmFtZSA9IHRvbmU7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gNC4yO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhcnRpY2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9ycyA9IFsnIzRGQjI4NicsICcjRjRBMjYxJywgJyNGRkQ4QkUnLCAnI0U3NkY1MScsICcjODRDN0FFJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkIC0gNDUsXG4gICAgICAgIHNpemU6IDMuNSArIE1hdGgucmFuZG9tKCkgKiA0LFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgbGlmZTogMC43ICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgICAgbWF4TGlmZTogMS4yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cnlEaXNtaXNzRGlzdHJhY3Rpb24oeDogbnVtYmVyLCB5OiBudW1iZXIsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGlzdHJhY3Rpb25zKSB7XG4gICAgICBpZiAoZC5kaXNtaXNzaW5nKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHB4ID0gZC54ICogdztcbiAgICAgIGNvbnN0IHB5ID0gZC55ICogaDtcbiAgICAgIGlmIChNYXRoLmFicyh4IC0gcHgpIDwgNzYgJiYgTWF0aC5hYnMoeSAtIHB5KSA8IDI4KSB7XG4gICAgICAgIGQuZGlzbWlzc2luZyA9IHRydWU7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGljaycsIHsgdm9sdW1lOiAwLjQsIHJhdGU6IDEuMiB9KTtcbiAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhweCwgcHksIDgpO1xuICAgICAgICB0aGlzLnVwZGF0ZUFwcHJhaXNhbFN0YXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGlzdHJhY3Rpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NlbmFyaW8uZGlzdHJhY3Rpb25UaGVtZSA9PT0gJ25vbmUnICYmIHRoaXMubGF5ZXJJZHggPT09IDApIHJldHVybjtcbiAgICBpZiAodGhpcy5kaXN0cmFjdGlvbnMubGVuZ3RoID49IDMgfHwgdGhpcy5hcHByYWlzYWwgPT09ICdjaGFsbGVuZ2UnKSByZXR1cm47XG4gICAgY29uc3QgcGhyYXNlcyA9IHRoaXMuc2NlbmFyaW8uZGlzdHJhY3Rpb25QaHJhc2VzO1xuICAgIGlmICghcGhyYXNlcy5sZW5ndGgpIHJldHVybjtcbiAgICBjb25zdCB0ZXh0ID0gcGhyYXNlc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwaHJhc2VzLmxlbmd0aCldO1xuICAgIGNvbnN0IGZyb21MZWZ0ID0gTWF0aC5yYW5kb20oKSA8IDAuNTtcbiAgICB0aGlzLmRpc3RyYWN0aW9ucy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHREaXN0cmFjdGlvbklkKyssXG4gICAgICB0ZXh0LFxuICAgICAgeDogZnJvbUxlZnQgPyAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMTIgOiAwLjc0ICsgTWF0aC5yYW5kb20oKSAqIDAuMTIsXG4gICAgICB5OiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuMixcbiAgICAgIHZ4OiAoZnJvbUxlZnQgPyAxIDogLTEpICogMC4wMDgsXG4gICAgICB2eTogMC4wMDQsXG4gICAgICByYWRpdXM6IDQ2LFxuICAgICAgYWxwaGE6IDAuMDUsXG4gICAgICBkaXNtaXNzaW5nOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnVwZGF0ZUFwcHJhaXNhbFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuXG4gICAgLy8gR2VudGxlIGlkbGUgc2NhbGUgc3dheSBvbiB0aXRsZSBzY3JlZW5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc2NhbGVBbmdsZSA9IE1hdGguc2luKHRoaXMudGltZSAqIDEuMSkgKiAwLjEyO1xuICAgICAgdGhpcy5icG0gPSA5NiArIE1hdGguc2luKHRoaXMudGltZSAqIDAuOCkgKiA2O1xuICAgICAgdGhpcy5yZW5kZXJlci5zdGVwRWNnKGR0LCB0aGlzLmJwbSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIEVDRyBldmVuIHdoaWxlIG1vZGFsIGlzIG9wZW4gc28gdGhlIHN0dWRpbyBmZWVscyBhbGl2ZVxuICAgIHRoaXMuYnBtICs9ICh0aGlzLnRhcmdldEJwbSAtIHRoaXMuYnBtKSAqIE1hdGgubWluKDEsIGR0ICogMi41KTtcbiAgICB0aGlzLnJlbmRlcmVyLnN0ZXBFY2coZHQsIHRoaXMuYnBtKTtcblxuICAgIC8vIEFuaW1hdGUgcGxhY2VkIHdlaWdodCBibG9ja3MgZHJvcHBpbmcgaW50byBwYW5cbiAgICBmb3IgKGNvbnN0IHB3IG9mIHRoaXMucGxhY2VkV2VpZ2h0cykge1xuICAgICAgaWYgKHB3LmRyb3BQcm9ncmVzcyA8IDEpIHtcbiAgICAgICAgcHcuZHJvcFByb2dyZXNzID0gTWF0aC5taW4oMSwgcHcuZHJvcFByb2dyZXNzICsgZHQgKiA0LjIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eSArPSAxOTAgKiBkdDtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIC8vIEJhbGFuY2Ugc2NhbGUgZGFtcGVkIHNwcmluZyBwaHlzaWNzXG4gICAgY29uc3QgZGlmZiA9IHRoaXMucmVmcmFtZVdlaWdodCAtIHRoaXMuZmVhcldlaWdodDtcbiAgICBjb25zdCB0YXJnZXRBbmdsZSA9IE1hdGgubWF4KC0wLjM0LCBNYXRoLm1pbigwLjI4LCAoZGlmZiAvIE1hdGgubWF4KDEsIHRoaXMuZmVhcldlaWdodCkpICogMC4yOCkpO1xuICAgIGNvbnN0IHN0aWZmbmVzcyA9IDI2O1xuICAgIGNvbnN0IGRhbXBpbmcgPSA1LjQ7XG4gICAgY29uc3QgYWNjZWwgPSAodGFyZ2V0QW5nbGUgLSB0aGlzLnNjYWxlQW5nbGUpICogc3RpZmZuZXNzIC0gdGhpcy5zY2FsZVZlbG9jaXR5ICogZGFtcGluZztcbiAgICB0aGlzLnNjYWxlVmVsb2NpdHkgKz0gYWNjZWwgKiBkdDtcbiAgICB0aGlzLnNjYWxlQW5nbGUgKz0gdGhpcy5zY2FsZVZlbG9jaXR5ICogZHQ7XG5cbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgLy8gVG9hc3QgZmFkZSB0aW1lclxuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy50b2FzdFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5mZWVkYmFja1RvYXN0RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSBsYXllciBhZnRlciB0aXBwaW5nIGNlbGVicmF0aW9uXG4gICAgaWYgKHRoaXMubGF5ZXJBZHZhbmNpbmcpIHtcbiAgICAgIHRoaXMubGF5ZXJBZHZhbmNlVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5sYXllckFkdmFuY2VUaW1lciA8PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLmxheWVySWR4ICsgMSA8IHRoaXMuc2NlbmFyaW8ubGF5ZXJzLmxlbmd0aCkge1xuICAgICAgICAgIHRoaXMubG9hZExheWVyKHRoaXMubGF5ZXJJZHggKyAxKTtcbiAgICAgICAgICB0aGlzLm1heWJlU2hvd0xheWVyQ29uY2VwdCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuY29tcGxldGVTY2VuYXJpbyh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENvdW50ZG93biB0aW1lclxuICAgIHRoaXMudGltZVJlbWFpbmluZyAtPSBkdDtcbiAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IDA7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgdGhpcy5jb21wbGV0ZVNjZW5hcmlvKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgaGVhcnRiZWF0ICYgY2xvY2sgdGljayBTRlhcbiAgICBjb25zdCBiZWF0SW50ZXJ2YWwgPSA2MCAvIE1hdGgubWF4KDYwLCB0aGlzLmJwbSk7XG4gICAgdGhpcy5oZWFydGJlYXRUaW1lciArPSBkdDtcbiAgICBpZiAodGhpcy5oZWFydGJlYXRUaW1lciA+PSBiZWF0SW50ZXJ2YWwpIHtcbiAgICAgIHRoaXMuaGVhcnRiZWF0VGltZXIgPSAwO1xuICAgICAgaWYgKHRoaXMuYXBwcmFpc2FsID09PSAndGhyZWF0Jykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2hlYXJ0YmVhdCcsIHsgdm9sdW1lOiAwLjIyLCBtaW5HYXBNczogMzUwIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjZW5hcmlvLmRpc3RyYWN0aW9uVGhlbWUgPT09ICdjbG9jaycgJiYgdGhpcy5hcHByYWlzYWwgIT09ICdjaGFsbGVuZ2UnKSB7XG4gICAgICB0aGlzLmNsb2NrVGlja1RpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuY2xvY2tUaWNrVGltZXIgPj0gMS41KSB7XG4gICAgICAgIHRoaXMuY2xvY2tUaWNrVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC4xNiwgbWluR2FwTXM6IDkwMCB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEaXN0cmFjdGlvbiBidWJibGVzXG4gICAgdGhpcy5kaXN0cmFjdGlvbkNvb2xkb3duIC09IGR0O1xuICAgIGlmICh0aGlzLmRpc3RyYWN0aW9uQ29vbGRvd24gPD0gMCkge1xuICAgICAgdGhpcy5kaXN0cmFjdGlvbkNvb2xkb3duID0gdGhpcy5zY2VuYXJpby5kaXN0cmFjdGlvblRoZW1lID09PSAnbm9uZScgPyA3LjUgOiA1LjI7XG4gICAgICB0aGlzLnNwYXduRGlzdHJhY3Rpb24oKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5kaXN0cmFjdGlvbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGQgPSB0aGlzLmRpc3RyYWN0aW9uc1tpXTtcbiAgICAgIGQueCArPSBkLnZ4ICogZHQ7XG4gICAgICBkLnkgKz0gZC52eSAqIGR0O1xuICAgICAgaWYgKGQuZGlzbWlzc2luZykge1xuICAgICAgICBkLmFscGhhIC09IGR0ICogMi44O1xuICAgICAgICBpZiAoZC5hbHBoYSA8PSAwKSB0aGlzLmRpc3RyYWN0aW9ucy5zcGxpY2UoaSwgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkLmFscGhhID0gTWF0aC5taW4oMC45NSwgZC5hbHBoYSArIGR0ICogMS40KTtcbiAgICAgICAgaWYgKGQueSA+IDAuNTYpIGQuZGlzbWlzc2luZyA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIuZHJhd1N0dWRpbyh0aGlzLmNhbnZhcywge1xuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgYW5nbGU6IHRoaXMuc2NhbGVBbmdsZSxcbiAgICAgIGFwcHJhaXNhbDogdGhpcy5hcHByYWlzYWwsXG4gICAgICBmZWFyV2VpZ2h0OiB0aGlzLmZlYXJXZWlnaHQsXG4gICAgICByZWZyYW1lV2VpZ2h0OiB0aGlzLnJlZnJhbWVXZWlnaHQsXG4gICAgICBsYXllcjogdGhpcy5nZXRDdXJyZW50TGF5ZXIoKSxcbiAgICAgIHBsYWNlZFdlaWdodHM6IHRoaXMucGxhY2VkV2VpZ2h0cyxcbiAgICAgIGRpc3RyYWN0aW9uczogdGhpcy5kaXN0cmFjdGlvbnMsXG4gICAgICBwYXJ0aWNsZXM6IHRoaXMucGFydGljbGVzLFxuICAgICAgaXNEcmFnZ2luZ0NhcmQ6IHRoaXMuZHJhZ01vdmVkLFxuICAgICAgZHJhZ092ZXJSaWdodFBhbjogdGhpcy5kcmFnT3ZlclJpZ2h0UGFuLFxuICAgICAgYnBtOiB0aGlzLmJwbSxcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5yZW5kZXJlci5kcmF3RWNnKHRoaXMuZWNnQ2FudmFzLCB0aGlzLmFwcHJhaXNhbCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc2NlbmFyaW9JZDogdGhpcy5zY2VuYXJpby5pZCxcbiAgICAgIGxheWVySW5kZXg6IHRoaXMubGF5ZXJJZHgsXG4gICAgICBicG06IE1hdGgucm91bmQodGhpcy5icG0pLFxuICAgICAgYXBwcmFpc2FsOiB0aGlzLmFwcHJhaXNhbCxcbiAgICAgIGZlYXJXZWlnaHQ6IHRoaXMuZmVhcldlaWdodCxcbiAgICAgIHJlZnJhbWVXZWlnaHQ6IHRoaXMucmVmcmFtZVdlaWdodCxcbiAgICAgIHRpbWVSZW1haW5pbmc6IE1hdGgucm91bmQodGhpcy50aW1lUmVtYWluaW5nICogMTApIC8gMTAsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGV4cHJlc3Npb246IHRoaXMuZXhwcmVzc2lvbixcbiAgICAgICAgdW5sb2NrZWRUb29sczogWy4uLnRoaXMuc2F2ZS51bmxvY2tlZFRvb2xzXSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZXhwb3NlV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RTY2VuYXJpbyhpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IGlkeCA9IFNDRU5BUklPUy5maW5kSW5kZXgoKHMpID0+IHMuaWQgPT09IGlkKTtcbiAgICAgICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICAgICAgc2VsZi5zdGFydFNjZW5hcmlvKGlkeCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBnYW1lID0gbmV3IFB1bHNlUGVyc3BlY3RpdmVHYW1lKCk7XG52b2lkIGdhbWUuaW5pdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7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
