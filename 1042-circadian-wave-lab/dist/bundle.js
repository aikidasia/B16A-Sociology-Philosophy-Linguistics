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

  // src/data/sleepData.ts
  var INTERVENTIONS = {
    caffeine: {
      id: "caffeine",
      name: "Caffeine Cutoff",
      subtitle: "Adenosine & Deep N3",
      steps: [
        { value: 0, shortLabel: "8 PM", detail: "Blocks deep N3 delta waves all night" },
        { value: 1, shortLabel: "5 PM", detail: "Half-life still weakens early N3" },
        { value: 2, shortLabel: "2 PM", detail: "Cleared before bedtime for strong N3" },
        { value: 3, shortLabel: "Noon", detail: "Optimal adenosine pressure for N3" }
      ]
    },
    screens: {
      id: "screens",
      name: "Screen Wind-Down",
      subtitle: "Melatonin & Late REM",
      steps: [
        { value: 0, shortLabel: "In Bed", detail: "Blue light delays melatonin & clips REM" },
        { value: 1, shortLabel: "20m Off", detail: "Still delays sleep onset slightly" },
        { value: 2, shortLabel: "60m Off", detail: "Healthy melatonin rise before bed" },
        { value: 3, shortLabel: "90m Dim", detail: "Full circadian alignment & rich REM" }
      ]
    },
    bedtime: {
      id: "bedtime",
      name: "Bedtime Anchor",
      subtitle: "Circadian Consistency",
      steps: [
        { value: 0, shortLabel: "+2.5h Shift", detail: "Social jetlag fragments cycles" },
        { value: 1, shortLabel: "+1.5h Shift", detail: "Late-night REM still shortened" },
        { value: 2, shortLabel: "+30m Drift", detail: "Mostly steady internal clock" },
        { value: 3, shortLabel: "Steady", detail: "Locked 90-min cycle rhythm" }
      ]
    },
    winddown: {
      id: "winddown",
      name: "Stress Buffer",
      subtitle: "Cortisol & Continuity",
      steps: [
        { value: 0, shortLabel: "Cramming", detail: "High stress sparks 2 AM wake-ups" },
        { value: 1, shortLabel: "Audio", detail: "Mildly calms racing thoughts" },
        { value: 2, shortLabel: "Stretch", detail: "Lowers heart rate before sleep" },
        { value: 3, shortLabel: "Journal", detail: "Offloads worries for smooth cycles" }
      ]
    },
    climate: {
      id: "climate",
      name: "Room Climate",
      subtitle: "Core Cooling & Delta",
      steps: [
        { value: 0, shortLabel: "76\xB0F", detail: "Too warm for deep slow-wave sleep" },
        { value: 1, shortLabel: "72\xB0F", detail: "Causes restless light-sleep shifts" },
        { value: 2, shortLabel: "68\xB0F", detail: "Comfortable thermal drop for N3" },
        { value: 3, shortLabel: "66\xB0F", detail: "Ideal cool bedroom for deep delta" }
      ]
    }
  };
  var CASES = [
    {
      id: 1,
      code: "CASE 1/4",
      patientName: "Alex (10th Grader)",
      roleLabel: "Alex \xB7 Late Caffeine",
      shortTitle: "Late-Night Cramming & Caffeine",
      story: "Alex drank an iced coffee at 8:00 PM to study for a math test, then scrolled on a bright phone in bed until midnight.",
      symptomNote: "EEG Alert: Early N3 Deep Delta waves are flattened by caffeine, and late-night REM is clipped.",
      unlockedTools: ["caffeine", "screens"],
      initialInterventions: {
        caffeine: 0,
        screens: 0,
        bedtime: 3,
        winddown: 3,
        climate: 3
      },
      targets: {
        restorativity: 80,
        memory: 78,
        emotion: 75
      },
      introConcept: {
        tag: "NEW LAB CONCEPT \xB7 SLEEP ARCHITECTURE",
        title: "The 90-Minute Sleep Wave",
        summary: "Each night, your brain surfs 4 to 5 cycles of ~90 minutes. Early cycles are rich in deep N3 Delta sleep (body & memory repair), while late cycles expand into vivid REM dreaming (emotional reset).",
        bullets: [
          'N1/N2 (Cyan): Light sleep with quick "sleep spindles" that sort daytime facts.',
          "N3 Deep Delta (Violet): Slow, towering brainwaves that physically restore the body and lock in school lessons.",
          "REM Dreaming (Amber): Replays tough problems and gently strips painful stress from difficult memories."
        ],
        callout: "Lab Clue: Caffeine stays in the brain for 6\u20138 hours, blocking sleep pressure (adenosine) and flattening early N3 waves.",
        calloutTone: "violet"
      },
      successTakeaway: "Moving caffeine to early afternoon and dimming screens an hour before bed restored Alex\u2019s towering N3 Delta waves and full late-night REM cycles\u2014making math recall sharper the next morning!"
    },
    {
      id: 2,
      code: "CASE 2/4",
      patientName: "Maya (8th Grader)",
      roleLabel: "Maya \xB7 Screen Glare",
      shortTitle: "Midnight Screen Glare & Clipped REM",
      story: "Maya plays tablet games under the covers until 11:30 PM, then wakes at 6:30 AM for school. She feels irritable and foggy in first-period class.",
      symptomNote: "EEG Alert: Blue-light glare delays melatonin and pushes sleep late\u2014clipping Cycles 4 & 5 where most REM dreaming happens.",
      unlockedTools: ["caffeine", "screens", "bedtime"],
      initialInterventions: {
        caffeine: 2,
        screens: 0,
        bedtime: 1,
        winddown: 3,
        climate: 3
      },
      targets: {
        restorativity: 82,
        memory: 80,
        emotion: 82
      },
      introConcept: {
        tag: "TOOL UNLOCKED \xB7 BEDTIME ANCHOR",
        title: "Melatonin & Late-Night REM Clipping",
        summary: "Bright blue light from phones and tablets tricks the brain\u2019s circadian clock into thinking it is still daytime, delaying the sleep hormone melatonin.",
        bullets: [
          "When bedtime gets pushed late but the school alarm stays fixed, you lose the final 90-minute cycle.",
          "Because REM periods grow longest in the last 2 hours of sleep, losing 1.5 hours of sleep can cut 40\u201350% of your REM emotional reset!",
          "New Tool \u2014 Bedtime Anchor: Keeping bedtime steady locks your internal circadian rhythm in sync."
        ],
        callout: "Goal for Maya: Restore her Emotional Reset to 82%+ by dimming screens early and anchoring her bedtime.",
        calloutTone: "amber"
      },
      successTakeaway: "Powering down screens 60\u201390 minutes before bed let melatonin rise naturally, preserving Maya\u2019s rich late-morning REM cycles so she wakes up emotionally steady and focused."
    },
    {
      id: 3,
      code: "CASE 3/4",
      patientName: "Jordan (11th Grade Athlete)",
      roleLabel: "Jordan \xB7 Social Jetlag",
      shortTitle: "Weekend Social Jetlag & Stress",
      story: "Jordan stays up 2.5 hours later on weekends, grabs an afternoon energy drink, and crams homework right before bed\u2014waking up anxious at 2:30 AM.",
      symptomNote: 'EEG Alert: Irregular bedtimes create "Social Jetlag" while late stress triggers cortisol wake-ups mid-night.',
      unlockedTools: ["caffeine", "screens", "bedtime", "winddown"],
      initialInterventions: {
        caffeine: 1,
        screens: 1,
        bedtime: 0,
        winddown: 0,
        climate: 3
      },
      targets: {
        restorativity: 85,
        memory: 84,
        emotion: 82
      },
      introConcept: {
        tag: "TOOL UNLOCKED \xB7 STRESS BUFFER",
        title: "Social Jetlag & Midnight Cortisol",
        summary: "Shifting bedtime by 2+ hours on weekends feels like flying across two time zones every Friday and flying back Sunday night\u2014scientists call this Social Jetlag.",
        bullets: [
          "Cramming or worrying in bed keeps stress hormone cortisol high, causing sudden wake spikes around 2:00\u20133:00 AM.",
          "New Tool \u2014 Stress Buffer: A 10-minute wind-down (light stretching or writing tomorrow\u2019s to-do list in a journal) signals safety to the nervous system."
        ],
        callout: "Goal for Jordan: Calm midnight wake spikes and smooth all 5 sleep cycles to reach 85% Restorativity.",
        calloutTone: "cyan"
      },
      successTakeaway: "A consistent bedtime anchor plus a 10-minute pre-sleep journal buffer eliminated Jordan\u2019s 2:30 AM wake-ups and restored deep athletic recovery."
    },
    {
      id: 4,
      code: "CASE 4/4",
      patientName: "The Park Family (Parent & Teen)",
      roleLabel: "Park Family \xB7 Full Lab",
      shortTitle: "Exam Week Overload (Full Lab)",
      story: "During finals week, both parent and teen are juggling warm stuffy bedrooms, late caffeinated tea, screens in bed, shifting bedtimes, and racing thoughts.",
      symptomNote: "EEG Alert: Multiple disruptors are flattening N3 Delta, fragmenting N2, and clipping late-night REM.",
      unlockedTools: ["caffeine", "screens", "bedtime", "winddown", "climate"],
      initialInterventions: {
        caffeine: 0,
        screens: 0,
        bedtime: 1,
        winddown: 0,
        climate: 0
      },
      targets: {
        restorativity: 90,
        memory: 88,
        emotion: 88
      },
      introConcept: {
        tag: "FINAL TOOL UNLOCKED \xB7 ROOM CLIMATE",
        title: "Thermoregulation & Full Sleep Architecture",
        summary: "Your core body temperature naturally drops by ~2\xB0F to initiate deep N3 slow-wave sleep. A warm, stuffy bedroom fights that cooling signal.",
        bullets: [
          "New Tool \u2014 Room Climate: Keeping the bedroom cool (66\xB0F\u201368\xB0F) deepens N3 Delta waves and prevents restless awakenings.",
          "Real-World Workflow: Combine all 5 evidence-based sleep hygiene levers to achieve Master Researcher restoration (90%+)."
        ],
        callout: "Final Challenge: Balance all 5 habits to bring the Park Family to 90%+ Restorativity, 88%+ Memory, and 88%+ Emotion Reset!",
        calloutTone: "violet"
      },
      successTakeaway: "Outstanding research! By aligning caffeine timing, dim-light wind-down, steady bedtime, stress buffering, and a cool room, you unlocked optimal 90-minute sleep architecture."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: 0,
      title: "1. Meet the 90-Minute Hypnogram",
      body: "This glowing wave maps an 8-hour night of sleep across five 90-minute cycles. The dashed line is healthy target sleep; the solid glowing curve is Alex\u2019s real night."
    },
    {
      id: 1,
      title: "2. Read the 3 Brainwave Stages",
      body: "Watch the pulsing ring & live EEG trace on the right: Cyan is N1/N2 Light Sleep, Violet is N3 Deep Delta (body & memory repair), and Amber is REM Dreaming (emotional reset)."
    },
    {
      id: 2,
      title: "3. Spot the Sleep Disruptors",
      body: "See the glowing warning tags on the graph? Alex\u2019s 8 PM coffee flattened early N3 Deep Sleep, and screens in bed clipped late-night REM."
    },
    {
      id: 3,
      title: "4. Apply Your First Fix!",
      body: 'Tap "2 PM" or "Noon" on the Caffeine Cutoff card below and watch Alex\u2019s violet N3 Deep Delta waves bloom back! Then adjust Screens and click Verify Night.',
      highlightTool: "caffeine",
      requireAction: "caffeine_fix"
    }
  ];
  var GLOSSARY_ENTRIES = [
    {
      term: "Hypnogram",
      tag: "Chart",
      definition: "A timeline map of a night\u2019s sleep showing how the brain cycles up and down between Awake, REM, Light Sleep (N1/N2), and Deep Sleep (N3)."
    },
    {
      term: "EEG (Electroencephalogram)",
      tag: "Lab Tool",
      definition: "Gentle sensors placed on the scalp that record tiny electrical brainwaves so researchers can see which sleep stage the brain is in."
    },
    {
      term: "90-Minute Sleep Cycle",
      tag: "Rhythm",
      definition: "One complete lap through light sleep, deep sleep, and REM dreaming. Healthy teens and adults usually complete 4 to 5 cycles per night."
    },
    {
      term: "N1 / N2 (Light Sleep)",
      tag: "Cyan Wave",
      definition: 'The gateway stages of sleep. In N2, quick bursts called "sleep spindles" help transfer short-term memories into long-term storage.'
    },
    {
      term: "N3 (Deep Slow-Wave Delta)",
      tag: "Violet Wave",
      definition: "The deepest, most physically restorative stage. Slow, tall Delta waves repair muscles, boost immunity, and cement facts learned at school."
    },
    {
      term: "REM (Rapid Eye Movement)",
      tag: "Amber Wave",
      definition: "Vivid dreaming sleep! The brain replays daytime problem-solving and gently strips painful emotional charge from stressful memories."
    },
    {
      term: "Circadian Rhythm",
      tag: "Body Clock",
      definition: "Your body\u2019s built-in 24-hour internal clock, guided by morning sunlight and evening darkness, that tells you when to feel alert or sleepy."
    },
    {
      term: "Sleep Architecture",
      tag: "Structure",
      definition: "The overall balance and timing of all your sleep stages across the night\u2014more N3 early in the night, more REM toward morning."
    },
    {
      term: "Adenosine & Caffeine",
      tag: "Chemistry",
      definition: 'Adenosine builds up while you are awake to create healthy "sleep pressure." Caffeine temporarily blocks its receptors, masking tiredness and weakening deep N3.'
    },
    {
      term: "Melatonin & Blue Light",
      tag: "Hormone",
      definition: "Melatonin is the hormone of darkness that signals bedtime. Bright blue light from phones and tablets suppresses melatonin and shifts sleep later."
    },
    {
      term: "Social Jetlag",
      tag: "Habit",
      definition: "Staying up much later on weekends than school/work nights, which confuses your circadian clock like flying across time zones every week."
    },
    {
      term: "Memory Consolidation",
      tag: "Brain Benefit",
      definition: "How the sleeping brain replays, organizes, and strengthens new skills and study material from the day so you remember them tomorrow."
    }
  ];

  // src/simulation.ts
  var NIGHT_MINUTES = 480;
  var SAMPLE_STEP = 2;
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function computeIdealDepth(minute) {
    if (minute < 12) {
      return smoothstep(0, 12, minute) * 2;
    }
    if (minute > NIGHT_MINUTES - 10) {
      return (1 - smoothstep(NIGHT_MINUTES - 10, NIGHT_MINUTES, minute)) * 1.4;
    }
    const sleepMin = minute - 12;
    const cycleLen = 90;
    const cycleIdx = Math.floor(sleepMin / cycleLen);
    const phase = sleepMin % cycleLen / cycleLen;
    const n3Strength = cycleIdx === 0 ? 1 : cycleIdx === 1 ? 0.92 : cycleIdx === 2 ? 0.55 : cycleIdx === 3 ? 0.22 : 0.08;
    const remWidth = cycleIdx === 0 ? 0.14 : cycleIdx === 1 ? 0.2 : cycleIdx === 2 ? 0.28 : cycleIdx === 3 ? 0.36 : 0.42;
    const remStart = 1 - remWidth;
    if (phase < 0.14) {
      return 1.85 + smoothstep(0, 0.14, phase) * 0.25;
    }
    if (phase < remStart - 0.1) {
      const mid = (0.14 + (remStart - 0.1)) * 0.5;
      const span = (remStart - 0.1 - 0.14) * 0.5;
      const bell = Math.cos(clamp((phase - mid) / Math.max(0.05, span), -1, 1) * Math.PI * 0.5);
      return 2.05 + n3Strength * 0.98 * Math.pow(bell, 1.25);
    }
    if (phase < remStart) {
      const t = smoothstep(remStart - 0.1, remStart, phase);
      return 2.05 - t * 1.05;
    }
    const remLocal = (phase - remStart) / Math.max(0.05, remWidth);
    const remDip = Math.sin(remLocal * Math.PI) * 0.1;
    return 1.02 - remDip;
  }
  function depthToStage(depth) {
    if (depth < 0.55) return "awake";
    if (depth < 1.48) return "rem";
    if (depth < 2.48) return "n1n2";
    return "n3";
  }
  function simulateNight(interventions) {
    const dCaf = clamp((3 - interventions.caffeine) / 3, 0, 1);
    const dScr = clamp((3 - interventions.screens) / 3, 0, 1);
    const dBed = clamp((3 - interventions.bedtime) / 3, 0, 1);
    const dStr = clamp((3 - interventions.winddown) / 3, 0, 1);
    const dCli = clamp((3 - interventions.climate) / 3, 0, 1);
    const onsetDelay = dScr * 48 + dCaf * 20 + dBed * 26;
    const remClipStart = NIGHT_MINUTES - (dScr * 62 + dBed * 44);
    const samples = [];
    const stageMinutes = {
      awake: 0,
      rem: 0,
      n1n2: 0,
      n3: 0
    };
    let idealN3Mins = 0;
    let idealRemMins = 0;
    let idealN2Mins = 0;
    for (let m = 0; m <= NIGHT_MINUTES; m += SAMPLE_STEP) {
      const idealDepth = computeIdealDepth(m);
      const idealStage = depthToStage(idealDepth);
      if (idealStage === "n3") idealN3Mins += SAMPLE_STEP;
      else if (idealStage === "rem") idealRemMins += SAMPLE_STEP;
      else if (idealStage === "n1n2") idealN2Mins += SAMPLE_STEP;
      let depth;
      if (m < onsetDelay) {
        const approaching = smoothstep(Math.max(0, onsetDelay - 14), onsetDelay, m);
        depth = 0.08 + approaching * 0.42;
      } else {
        const shiftedMin = m - onsetDelay * 0.72;
        depth = computeIdealDepth(clamp(shiftedMin, 0, NIGHT_MINUTES));
        if (depth > 2.15 && m < 270) {
          const cafDecay = 1 - smoothstep(140, 300, m) * 0.35;
          const n3Excess = depth - 2.08;
          depth -= n3Excess * dCaf * 0.86 * cafDecay;
        }
        if (depth > 2.2) {
          depth -= (depth - 2.15) * dCli * 0.45;
        }
        if (dStr > 0.05) {
          const spike1 = Math.exp(-Math.pow((m - 220) / 14, 2)) * dStr * 1.95;
          const spike2 = Math.exp(-Math.pow((m - 325) / 12, 2)) * dStr * 1.45;
          depth = Math.max(0.12, depth - spike1 - spike2);
        }
        if (dBed > 0.05) {
          const jitter = Math.sin(m * 0.095) * 0.24 * dBed;
          depth = clamp(depth - Math.abs(jitter), 0.15, 3.05);
          if (depth < 1.45 && depth > 0.55 && m > 220) {
            depth += dBed * 0.65;
          }
        }
        if (m > remClipStart && depth < 1.55 && depth > 0.5) {
          const clipFactor = smoothstep(remClipStart, Math.min(NIGHT_MINUTES, remClipStart + 35), m);
          depth = depth + (1.85 - depth) * clipFactor * clamp(dScr + dBed * 0.6, 0, 1);
        }
      }
      depth = clamp(depth, 0.05, 3.05);
      const stage = depthToStage(depth);
      stageMinutes[stage] += SAMPLE_STEP;
      samples.push({
        minute: m,
        stage,
        depth,
        idealDepth
      });
    }
    const n3Ratio = clamp(stageMinutes.n3 / Math.max(1, idealN3Mins), 0, 1.05);
    const remRatio = clamp(stageMinutes.rem / Math.max(1, idealRemMins), 0, 1.05);
    const n2Ratio = clamp(stageMinutes.n1n2 / Math.max(1, idealN2Mins), 0, 1.15);
    const awakePenalty = clamp((stageMinutes.awake - 22) / 140, 0, 1);
    const memory = Math.round(
      clamp(
        (n3Ratio * 0.5 + remRatio * 0.28 + Math.min(1, n2Ratio) * 0.22 - awakePenalty * 0.22) * 100,
        18,
        100
      )
    );
    const emotion = Math.round(
      clamp(
        (remRatio * 0.68 + n3Ratio * 0.18 + (1 - dStr) * 0.14 - awakePenalty * 0.2) * 100,
        15,
        100
      )
    );
    const restorativity = Math.round(
      clamp(
        (n3Ratio * 0.38 + remRatio * 0.36 + (1 - awakePenalty) * 0.26) * 100,
        20,
        100
      )
    );
    const diagnostics = [];
    if (dCaf >= 0.34) {
      diagnostics.push({
        minute: 112,
        depth: 2.35,
        label: "N3 Flattened (Caffeine)",
        tone: "violet"
      });
    }
    if (dScr >= 0.34) {
      diagnostics.push({
        minute: 418,
        depth: 1.25,
        label: "Late REM Clipped (Screens)",
        tone: "amber"
      });
    }
    if (dBed >= 0.34 && diagnostics.length < 3) {
      diagnostics.push({
        minute: 300,
        depth: 1.7,
        label: "Cycle Drift (Jetlag)",
        tone: "amber"
      });
    }
    if (dStr >= 0.34 && diagnostics.length < 3) {
      diagnostics.push({
        minute: 220,
        depth: 0.45,
        label: "2 AM Cortisol Spike",
        tone: "rose"
      });
    }
    if (dCli >= 0.34 && diagnostics.length < 3) {
      diagnostics.push({
        minute: 195,
        depth: 2.45,
        label: "Warm Room Shallow N3",
        tone: "violet"
      });
    }
    let primaryIssue = "Healthy 90-min architecture restored!";
    if (diagnostics.length > 0) {
      primaryIssue = `${diagnostics.length} disruptor${diagnostics.length > 1 ? "s" : ""}: ${diagnostics[0].label}`;
    }
    return {
      samples,
      restorativity,
      memory,
      emotion,
      stageMinutes,
      diagnostics,
      primaryIssue
    };
  }
  function formatNightClock(minute) {
    const totalMins = (22 * 60 + Math.round(minute)) % (24 * 60);
    const h24 = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    const suffix = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${m.toString().padStart(2, "0")} ${suffix}`;
  }
  function getCycleNumber(minute) {
    return clamp(Math.floor(minute / 90) + 1, 1, 5);
  }
  function sampleEegWave(stage, tSec) {
    if (stage === "awake") {
      return 0.32 * Math.sin(tSec * 28) + 0.22 * Math.sin(tSec * 41.5 + 1.1) + 0.16 * Math.sin(tSec * 18 + 0.4);
    }
    if (stage === "n1n2") {
      const theta = 0.42 * Math.sin(tSec * 9.5) + 0.16 * Math.sin(tSec * 14.2);
      const spindleEnv = Math.pow(Math.max(0, Math.sin(tSec * 1.45)), 8);
      const spindle = spindleEnv * 0.58 * Math.sin(tSec * 46);
      return clamp(theta + spindle, -1, 1);
    }
    if (stage === "n3") {
      return clamp(
        0.86 * Math.sin(tSec * 3.8) + 0.2 * Math.sin(tSec * 7.2 + 0.7),
        -1,
        1
      );
    }
    const saw = 2 * (tSec * 3.4 % 1) - 1;
    return clamp(
      0.45 * saw + 0.32 * Math.sin(tSec * 26) + 0.22 * Math.sin(tSec * 16.5 + 2.1),
      -1,
      1
    );
  }

  // src/renderer.ts
  var STAGE_COLORS = {
    awake: "#8FA8D6",
    rem: "#F5A962",
    n1n2: "#4FD1C5",
    n3: "#8B7BFF"
  };
  var STAGE_GLOW = {
    awake: "rgba(143, 168, 214, 0.35)",
    rem: "rgba(245, 169, 98, 0.48)",
    n1n2: "rgba(79, 209, 197, 0.42)",
    n3: "rgba(139, 123, 255, 0.52)"
  };
  var STAGE_FREQ_LABEL = {
    awake: "Beta \xB7 15\u201330 Hz",
    n1n2: "Theta + Spindles \xB7 4\u201314 Hz",
    n3: "Slow-Wave Delta \xB7 0.5\u20134 Hz",
    rem: "REM Dream Waves \xB7 Vivid"
  };
  var OscilloscopeRenderer = class {
    canvas;
    ctx;
    bgImage;
    bgLoaded = false;
    width = 1280;
    height = 720;
    dpr = 1;
    // Plot rectangle cached for pointer scrubbing
    plotRect = { x: 74, y: 100, w: 900, h: 360 };
    orbs = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/bg_sleep_lab.png";
      for (let i = 0; i < 14; i++) {
        this.orbs.push({
          x: (i + 0.5) / 14,
          yOffset: (Math.sin(i * 2.3) * 0.5 + 0.5) * 28 - 14,
          vx: 0.012 + i % 4 * 4e-3,
          phase: i * 0.9,
          healed: i > 8 ? 0.8 : 0.15,
          size: 3.2 + i % 3 * 1.1
        });
      }
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    /**
     * Maps a client X coordinate on the canvas to a night minute (0..480) if inside plot bounds.
     */
    clientXToNightMinute(clientX, clientY) {
      const r = this.plotRect;
      if (clientX < r.x - 16 || clientX > r.x + r.w + 16 || clientY < r.y - 24 || clientY > r.y + r.h + 24) {
        return null;
      }
      const t = Math.max(0, Math.min(1, (clientX - r.x) / Math.max(1, r.w)));
      return t * NIGHT_MINUTES;
    }
    render(sim, nightMinute, elapsedSec, isTitle, topInsetPx, bottomInsetPx) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#090E22");
      grad.addColorStop(0.55, "#0E1531");
      grad.addColorStop(1, "#141B38");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
        const dw = this.bgImage.width * scale;
        const dh = this.bgImage.height * scale;
        ctx.drawImage(this.bgImage, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
        ctx.restore();
      }
      const compact = w < 680 || h < 450;
      const leftPad = compact ? 54 : 84;
      const rightPad = compact ? 18 : 28;
      const topSafe = isTitle ? Math.max(48, h * 0.14) : Math.max(topInsetPx + 14, 78);
      const botSafe = isTitle ? Math.max(48, h * 0.14) : Math.max(bottomInsetPx + 14, 150);
      const availH = Math.max(130, h - topSafe - botSafe);
      const plotY = topSafe + (compact ? 14 : 30);
      const plotH = Math.max(110, availH - (compact ? 32 : 48));
      const plotX = leftPad;
      const plotW = Math.max(200, w - leftPad - rightPad);
      this.plotRect = { x: plotX, y: plotY, w: plotW, h: plotH };
      const depthToY = (depth) => {
        const norm = Math.max(0, Math.min(1, depth / 3.15));
        return plotY + norm * plotH;
      };
      const minToX = (m) => plotX + m / NIGHT_MINUTES * plotW;
      this.drawGridAndStages(ctx, plotX, plotY, plotW, plotH, depthToY, minToX, compact, isTitle);
      ctx.save();
      ctx.beginPath();
      sim.samples.forEach((s, idx) => {
        const x = minToX(s.minute);
        const y = depthToY(s.idealDepth);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(180, 205, 255, 0.24)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      sim.samples.forEach((s, idx) => {
        const x = minToX(s.minute);
        const y = depthToY(s.depth);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(plotX + plotW, plotY + plotH);
      ctx.lineTo(plotX, plotY + plotH);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
      areaGrad.addColorStop(0, "rgba(245, 169, 98, 0.08)");
      areaGrad.addColorStop(0.55, "rgba(79, 209, 197, 0.10)");
      areaGrad.addColorStop(1, "rgba(139, 123, 255, 0.16)");
      ctx.fillStyle = areaGrad;
      ctx.fill();
      ctx.restore();
      for (let i = 1; i < sim.samples.length; i++) {
        const prev = sim.samples[i - 1];
        const curr = sim.samples[i];
        const x0 = minToX(prev.minute);
        const y0 = depthToY(prev.depth);
        const x1 = minToX(curr.minute);
        const y1 = depthToY(curr.depth);
        const col = STAGE_COLORS[curr.stage];
        const glow = STAGE_GLOW[curr.stage];
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.strokeStyle = glow;
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
      this.drawMemoryOrbs(ctx, sim, plotX, plotW, depthToY, elapsedSec);
      if (!isTitle) {
        this.drawDiagnostics(ctx, sim, minToX, depthToY, elapsedSec, compact);
      }
      const sampleIdx = Math.min(
        sim.samples.length - 1,
        Math.max(0, Math.round(nightMinute / NIGHT_MINUTES * (sim.samples.length - 1)))
      );
      const activeSample = sim.samples[sampleIdx];
      const cursorX = minToX(nightMinute);
      const cursorY = depthToY(activeSample.depth);
      const stageColor = STAGE_COLORS[activeSample.stage];
      ctx.save();
      const lineGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
      lineGrad.addColorStop(0, "rgba(255,255,255,0.06)");
      lineGrad.addColorStop(0.5, stageColor);
      lineGrad.addColorStop(1, "rgba(255,255,255,0.06)");
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cursorX, plotY);
      ctx.lineTo(cursorX, plotY + plotH);
      ctx.stroke();
      const pulseRate = activeSample.stage === "n3" ? 0.9 : activeSample.stage === "n1n2" ? 1.5 : 2.3;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const p = (elapsedSec * pulseRate + rIdx * 0.33) % 1;
        const radius = 8 + p * 36;
        const alpha = (1 - p) * 0.55;
        ctx.beginPath();
        ctx.arc(cursorX, cursorY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = stageColor;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(cursorX, cursorY, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = stageColor;
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.restore();
      if (!isTitle && plotW > 260 && plotH > 125) {
        this.drawLiveEegInset(ctx, activeSample.stage, plotX + plotW, plotY, elapsedSec, compact);
      }
    }
    drawGridAndStages(ctx, plotX, plotY, plotW, plotH, depthToY, minToX, compact, isTitle) {
      const stages = [
        { label: "AWAKE", depth: 0.25, color: STAGE_COLORS.awake },
        { label: "REM", depth: 1, color: STAGE_COLORS.rem },
        { label: "N1/N2", depth: 2, color: STAGE_COLORS.n1n2 },
        { label: "N3 DEEP", depth: 2.9, color: STAGE_COLORS.n3 }
      ];
      ctx.save();
      ctx.font = compact ? "700 10px ChakraPetch, sans-serif" : "700 12px ChakraPetch, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "right";
      stages.forEach((st) => {
        const y = depthToY(st.depth);
        ctx.strokeStyle = "rgba(130, 165, 240, 0.11)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plotX, y);
        ctx.lineTo(plotX + plotW, y);
        ctx.stroke();
        ctx.fillStyle = st.color;
        ctx.fillText(st.label, plotX - 10, y);
      });
      ctx.textAlign = "center";
      for (let c = 0; c <= 5; c++) {
        const m = Math.min(NIGHT_MINUTES, c * 90);
        const x = minToX(m);
        ctx.strokeStyle = "rgba(130, 165, 240, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, plotY);
        ctx.lineTo(x, plotY + plotH);
        ctx.stroke();
        if (c < 5) {
          const nextM = Math.min(NIGHT_MINUTES, (c + 1) * 90);
          const midX = minToX((m + nextM) * 0.5);
          ctx.fillStyle = "rgba(169, 184, 223, 0.55)";
          ctx.font = compact ? "700 10px ChakraPetch, sans-serif" : "700 11px ChakraPetch, sans-serif";
          ctx.fillText(`CYCLE ${c + 1}`, midX, plotY - 9);
        }
        if (!compact || c % 2 === 0 || c === 5) {
          ctx.fillStyle = "rgba(169, 184, 223, 0.72)";
          ctx.font = compact ? "400 10px VarelaRound, sans-serif" : "400 11px VarelaRound, sans-serif";
          ctx.fillText(formatNightClock(m), x, plotY + plotH + 14);
        }
      }
      if (!compact && !isTitle) {
        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(180, 205, 255, 0.58)";
        ctx.font = "400 11px VarelaRound, sans-serif";
        ctx.fillText("--- Dashed: Healthy Target   \xB7   Tap or drag wave to scrub night", plotX, plotY - 24);
      }
      ctx.restore();
    }
    drawMemoryOrbs(ctx, sim, plotX, plotW, depthToY, elapsedSec) {
      ctx.save();
      for (const orb of this.orbs) {
        const nx = (orb.x + elapsedSec * orb.vx) % 1;
        const idx = Math.min(
          sim.samples.length - 1,
          Math.floor(nx * (sim.samples.length - 1))
        );
        const sample = sim.samples[idx];
        if (sample.stage === "awake") continue;
        const x = plotX + nx * plotW;
        const y = depthToY(sample.depth) + Math.sin(elapsedSec * 2 + orb.phase) * 9 + orb.yOffset * 0.35;
        const isRem = sample.stage === "rem";
        const isN3 = sample.stage === "n3";
        const color = isRem ? "#FFD38A" : isN3 ? "#B4A7FF" : "#7EECE2";
        ctx.beginPath();
        ctx.arc(x, y, isRem ? orb.size * 1.15 : orb.size * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = isRem ? 0.75 : 0.45;
        ctx.fill();
      }
      ctx.restore();
    }
    drawDiagnostics(ctx, sim, minToX, depthToY, elapsedSec, compact) {
      ctx.save();
      ctx.font = compact ? "700 10px ChakraPetch, sans-serif" : "700 11px ChakraPetch, sans-serif";
      ctx.textBaseline = "middle";
      sim.diagnostics.forEach((diag, idx) => {
        const x = minToX(diag.minute);
        const y = depthToY(diag.depth);
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 3.2 + idx);
        const accent = diag.tone === "rose" ? "#F28C82" : diag.tone === "amber" ? "#F5A962" : "#A99BFF";
        ctx.beginPath();
        ctx.arc(x, y, 10 + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.35 + pulse * 0.35;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalAlpha = 0.94;
        const textW = ctx.measureText(diag.label).width;
        const padX = 8;
        const boxW = textW + padX * 2;
        const boxH = 22;
        const boxX = Math.max(this.plotRect.x + 4, Math.min(this.plotRect.x + this.plotRect.w - boxW - 4, x - boxW * 0.5));
        const boxY = Math.max(this.plotRect.y + 4, y - 32);
        ctx.fillStyle = "rgba(13, 19, 44, 0.9)";
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, boxX, boxY, boxW, boxH, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.fillText(diag.label, boxX + boxW * 0.5, boxY + boxH * 0.5 + 0.5);
      });
      ctx.restore();
    }
    drawLiveEegInset(ctx, stage, plotRightX, plotTopY, elapsedSec, compact) {
      const boxW = compact ? 168 : 228;
      const boxH = compact ? 64 : 78;
      const x = plotRightX - boxW - 6;
      const y = plotTopY + 6;
      const color = STAGE_COLORS[stage];
      ctx.save();
      ctx.fillStyle = "rgba(10, 15, 36, 0.84)";
      ctx.strokeStyle = STAGE_GLOW[stage];
      ctx.lineWidth = 1.4;
      this.roundRect(ctx, x, y, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = compact ? "700 10px ChakraPetch, sans-serif" : "700 11px ChakraPetch, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const compactLabel = {
        awake: "EEG \xB7 Beta Awake",
        n1n2: "EEG \xB7 Theta Spindles",
        n3: "EEG \xB7 Slow Delta",
        rem: "EEG \xB7 REM Dreaming"
      };
      const headerText = compact ? compactLabel[stage] : `LIVE EEG \xB7 ${STAGE_FREQ_LABEL[stage]}`;
      ctx.fillText(headerText, x + 10, y + 7);
      const traceX = x + 10;
      const traceW = boxW - 20;
      const traceMidY = y + boxH * 0.64;
      const traceAmp = compact ? 14 : 18;
      ctx.beginPath();
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const sx = traceX + frac * traceW;
        const sampleT = elapsedSec * 1.35 + frac * 3.2;
        const sy = traceMidY - sampleEegWave(stage, sampleT) * traceAmp;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = STAGE_GLOW[stage];
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.stroke();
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
  function getStageDisplayName(stage) {
    switch (stage) {
      case "awake":
        return "Awake";
      case "rem":
        return "REM Dreaming";
      case "n1n2":
        return "N1/N2 Light";
      case "n3":
        return "N3 Deep Delta";
    }
  }

  // src/ui.ts
  var LabUI = class {
    cb;
    titleOverlay = document.getElementById("title-overlay");
    hudRoot = document.getElementById("hud-root");
    hudTopbar = document.querySelector(".hud-topbar");
    hudBottomDock = document.querySelector(".hud-bottom-dock");
    hudCaseTag = document.getElementById("hud-case-tag");
    hudCaseName = document.getElementById("hud-case-name");
    valRest = document.getElementById("val-restorativity");
    barRest = document.getElementById("bar-restorativity");
    tgtRest = document.getElementById("tgt-restorativity");
    meterRest = document.getElementById("meter-restorativity");
    valMem = document.getElementById("val-memory");
    barMem = document.getElementById("bar-memory");
    tgtMem = document.getElementById("tgt-memory");
    meterMem = document.getElementById("meter-memory");
    valEmo = document.getElementById("val-emotion");
    barEmo = document.getElementById("bar-emotion");
    tgtEmo = document.getElementById("tgt-emotion");
    meterEmo = document.getElementById("meter-emotion");
    btnPlayPause = document.getElementById("btn-play-pause");
    btnSpeed = document.getElementById("btn-speed");
    btnMute = document.getElementById("btn-mute");
    hudClock = document.getElementById("hud-night-clock");
    hudStageBadge = document.getElementById("hud-stage-badge");
    hudDiagSummary = document.getElementById("hud-diag-summary");
    interventionsDeck = document.getElementById("interventions-deck");
    tutBanner = document.getElementById("tutorial-banner");
    tutStepBadge = document.getElementById("tut-step-badge");
    tutTitle = document.getElementById("tut-title");
    tutBody = document.getElementById("tut-body");
    tutDots = document.getElementById("tut-dots");
    btnTutNext = document.getElementById("btn-tut-next");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalTag = document.getElementById("modal-tag");
    modalTitle = document.getElementById("modal-title");
    modalBody = document.getElementById("modal-body");
    modalActions = document.getElementById("modal-actions");
    glossaryBackdrop = document.getElementById("glossary-backdrop");
    glossaryList = document.getElementById("glossary-list");
    constructor(callbacks) {
      this.cb = callbacks;
      this.populateGlossary();
      this.bindEvents();
    }
    bindEvents() {
      document.getElementById("btn-start-lab").addEventListener("click", () => {
        this.cb.onStartLab();
      });
      document.getElementById("btn-title-glossary").addEventListener("click", () => {
        this.openGlossary();
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.openGlossary();
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.closeGlossary();
      });
      document.getElementById("btn-glossary-done").addEventListener("click", () => {
        this.closeGlossary();
      });
      document.getElementById("btn-modal-close").addEventListener("click", () => {
        this.closeModal();
      });
      document.getElementById("btn-case-brief").addEventListener("click", () => {
        this.cb.onOpenBrief();
      });
      this.btnPlayPause.addEventListener("click", () => this.cb.onTogglePlay());
      this.btnSpeed.addEventListener("click", () => this.cb.onCycleSpeed());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      document.getElementById("btn-verify-night").addEventListener("click", () => {
        this.cb.onVerifyNight();
      });
      this.btnTutNext.addEventListener("click", () => this.cb.onTutorialNext());
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        this.cb.onTutorialSkip();
      });
    }
    bindCasePicker(onOpenPicker) {
      document.getElementById("btn-case-picker").addEventListener("click", onOpenPicker);
    }
    showTitle(show) {
      this.titleOverlay.classList.toggle("hidden", !show);
      this.hudRoot.classList.toggle("hidden", show);
    }
    getHudInsets() {
      const topRect = this.hudTopbar.getBoundingClientRect();
      const botRect = this.hudBottomDock.getBoundingClientRect();
      return {
        top: topRect.height > 0 ? topRect.bottom : 74,
        bottom: botRect.height > 0 ? window.innerHeight - botRect.top : 165
      };
    }
    updateMuteIcon(muted) {
      this.btnMute.innerHTML = muted ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    }
    updatePlaybackControls(playing, speed) {
      this.btnPlayPause.textContent = playing ? "Pause" : "Play";
      this.btnSpeed.textContent = `${speed}x`;
    }
    updateLiveTime(minute, stage) {
      this.hudClock.textContent = `${formatNightClock(minute)} \xB7 Cycle ${getCycleNumber(minute)}`;
      this.hudStageBadge.textContent = getStageDisplayName(stage);
      this.hudStageBadge.className = `live-stage-badge stage-${stage}`;
    }
    updateCaseHeader(activeCase) {
      this.hudCaseTag.textContent = activeCase.code;
      this.hudCaseName.textContent = activeCase.roleLabel;
      this.tgtRest.style.left = `${activeCase.targets.restorativity}%`;
      this.tgtMem.style.left = `${activeCase.targets.memory}%`;
      this.tgtEmo.style.left = `${activeCase.targets.emotion}%`;
    }
    updateMetrics(sim, activeCase) {
      this.valRest.textContent = `${sim.restorativity}%`;
      this.barRest.style.width = `${sim.restorativity}%`;
      this.meterRest.classList.toggle("met", sim.restorativity >= activeCase.targets.restorativity);
      this.valMem.textContent = `${sim.memory}%`;
      this.barMem.style.width = `${sim.memory}%`;
      this.meterMem.classList.toggle("met", sim.memory >= activeCase.targets.memory);
      this.valEmo.textContent = `${sim.emotion}%`;
      this.barEmo.style.width = `${sim.emotion}%`;
      this.meterEmo.classList.toggle("met", sim.emotion >= activeCase.targets.emotion);
      const allMet = sim.restorativity >= activeCase.targets.restorativity && sim.memory >= activeCase.targets.memory && sim.emotion >= activeCase.targets.emotion;
      this.hudDiagSummary.textContent = allMet ? "Targets met! Click Verify Night" : sim.primaryIssue;
      this.hudDiagSummary.classList.toggle("ready", allMet);
    }
    renderInterventions(activeCase, values, highlightTool) {
      this.interventionsDeck.innerHTML = "";
      for (const toolId of activeCase.unlockedTools) {
        const cfg = INTERVENTIONS[toolId];
        const currentVal = values[toolId];
        const currentStep = cfg.steps[currentVal];
        const card = document.createElement("div");
        card.className = `intervention-card${highlightTool === toolId ? " highlighted" : ""}`;
        const head = document.createElement("div");
        head.className = "intervention-head";
        const name = document.createElement("span");
        name.className = "intervention-name";
        name.textContent = cfg.name;
        const status = document.createElement("span");
        status.className = `intervention-status${currentVal <= 1 ? " warn" : ""}`;
        status.textContent = currentVal >= 2 ? "Healthy" : "Disrupting";
        head.append(name, status);
        const btnRow = document.createElement("div");
        btnRow.className = "step-buttons";
        for (const step of cfg.steps) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `step-btn${step.value === currentVal ? " active" : ""}`;
          btn.textContent = step.shortLabel;
          btn.title = step.detail;
          btn.addEventListener("click", () => {
            this.cb.onChangeIntervention(toolId, step.value);
          });
          btnRow.appendChild(btn);
        }
        card.append(head, btnRow);
        this.interventionsDeck.appendChild(card);
      }
    }
    updateTutorial(active, stepIndex) {
      if (!active || stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
        this.tutBanner.classList.add("hidden");
        return;
      }
      const step = TUTORIAL_STEPS[stepIndex];
      this.tutBanner.classList.remove("hidden");
      this.tutStepBadge.textContent = `GUIDED LAB TOUR ${stepIndex + 1}/${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = step.body;
      this.btnTutNext.textContent = stepIndex === TUTORIAL_STEPS.length - 1 ? "Got It" : "Next";
      this.tutDots.innerHTML = "";
      TUTORIAL_STEPS.forEach((_, idx) => {
        const dot = document.createElement("span");
        dot.className = `tut-dot${idx === stepIndex ? " active" : ""}`;
        this.tutDots.appendChild(dot);
      });
    }
    openConceptModal(concept, onDone) {
      this.modalTag.textContent = concept.tag;
      this.modalTitle.textContent = concept.title;
      this.modalBody.innerHTML = "";
      const p = document.createElement("p");
      p.textContent = concept.summary;
      this.modalBody.appendChild(p);
      const ul = document.createElement("ul");
      ul.style.paddingLeft = "20px";
      ul.style.display = "flex";
      ul.style.flexDirection = "column";
      ul.style.gap = "6px";
      for (const b of concept.bullets) {
        const li = document.createElement("li");
        li.textContent = b;
        ul.appendChild(li);
      }
      this.modalBody.appendChild(ul);
      const callout = document.createElement("div");
      callout.className = `info-callout ${concept.calloutTone}`;
      callout.textContent = concept.callout;
      this.modalBody.appendChild(callout);
      this.modalActions.innerHTML = "";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-primary";
      btn.textContent = "Continue to Lab";
      btn.addEventListener("click", () => {
        this.closeModal();
        onDone?.();
      });
      this.modalActions.appendChild(btn);
      this.modalBackdrop.classList.remove("hidden");
    }
    openPatientBrief(activeCase) {
      this.modalTag.textContent = `${activeCase.code} \xB7 PATIENT CHART`;
      this.modalTitle.textContent = activeCase.patientName;
      this.modalBody.innerHTML = "";
      const storyP = document.createElement("p");
      storyP.textContent = activeCase.story;
      this.modalBody.appendChild(storyP);
      const sym = document.createElement("div");
      sym.className = "info-callout amber";
      sym.textContent = activeCase.symptomNote;
      this.modalBody.appendChild(sym);
      const goal = document.createElement("div");
      goal.className = "info-callout cyan";
      goal.textContent = `Target Goals: Restorativity \u2265 ${activeCase.targets.restorativity}%, Memory \u2265 ${activeCase.targets.memory}%, Emotional Reset \u2265 ${activeCase.targets.emotion}%.`;
      this.modalBody.appendChild(goal);
      this.modalActions.innerHTML = "";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-primary";
      btn.textContent = "Resume Analysis";
      btn.addEventListener("click", () => this.closeModal());
      this.modalActions.appendChild(btn);
      this.modalBackdrop.classList.remove("hidden");
    }
    openCasePickerModal(currentCaseId, highestUnlocked, completedCases, onPick) {
      this.modalTag.textContent = "SLEEP RESEARCH CASES";
      this.modalTitle.textContent = "Select Patient Case";
      this.modalBody.innerHTML = "";
      const list = document.createElement("div");
      list.className = "case-list";
      for (const c of CASES) {
        const unlocked = c.id <= highestUnlocked;
        const done = completedCases.includes(c.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `case-option${c.id === currentCaseId ? " current" : ""}`;
        btn.disabled = !unlocked;
        const left = document.createElement("div");
        const t = document.createElement("div");
        t.className = "case-opt-title";
        t.textContent = `${c.code}: ${c.shortTitle}`;
        const sub = document.createElement("div");
        sub.className = "case-opt-sub";
        sub.textContent = c.patientName;
        left.append(t, sub);
        const badge = document.createElement("span");
        badge.className = `case-opt-badge ${done ? "badge-done" : unlocked ? "badge-open" : "badge-locked"}`;
        badge.textContent = done ? "Restored" : unlocked ? "Active" : "Locked";
        btn.append(left, badge);
        btn.addEventListener("click", () => {
          this.closeModal();
          onPick(c.id);
        });
        list.appendChild(btn);
      }
      this.modalBody.appendChild(list);
      this.modalActions.innerHTML = "";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "btn-secondary";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", () => this.closeModal());
      this.modalActions.appendChild(closeBtn);
      this.modalBackdrop.classList.remove("hidden");
    }
    openVerificationModal(passed, activeCase, sim, hasNextCase, onNextCase) {
      this.modalTag.textContent = passed ? "SLEEP ARCHITECTURE RESTORED" : "DIAGNOSIS IN PROGRESS";
      this.modalTitle.textContent = passed ? `${activeCase.patientName} \u2014 Restored!` : "Almost There \u2014 Keep Tuning";
      this.modalBody.innerHTML = "";
      const grid = document.createElement("div");
      grid.className = "summary-grid";
      const stats = [
        { lbl: "Restorativity", val: `${sim.restorativity}%`, ok: sim.restorativity >= activeCase.targets.restorativity },
        { lbl: "Memory", val: `${sim.memory}%`, ok: sim.memory >= activeCase.targets.memory },
        { lbl: "Emotion Reset", val: `${sim.emotion}%`, ok: sim.emotion >= activeCase.targets.emotion }
      ];
      for (const s of stats) {
        const box = document.createElement("div");
        box.className = "summary-stat";
        const v = document.createElement("div");
        v.className = "summary-stat-val";
        v.style.color = s.ok ? "#5EEAD4" : "#F5A962";
        v.textContent = s.val;
        const l = document.createElement("div");
        l.className = "summary-stat-lbl";
        l.textContent = s.lbl;
        box.append(v, l);
        grid.appendChild(box);
      }
      this.modalBody.appendChild(grid);
      const note = document.createElement("div");
      note.className = `info-callout ${passed ? "cyan" : "amber"}`;
      note.textContent = passed ? activeCase.successTakeaway : `Current bottleneck: ${sim.primaryIssue}. Adjust the highlighted sleep hygiene habits below until all three meters cross their white target lines!`;
      this.modalBody.appendChild(note);
      this.modalActions.innerHTML = "";
      if (passed && hasNextCase) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "btn-primary";
        nextBtn.textContent = "Next Patient Case";
        nextBtn.addEventListener("click", () => {
          this.closeModal();
          onNextCase();
        });
        this.modalActions.appendChild(nextBtn);
      } else if (passed && !hasNextCase) {
        const replayBtn = document.createElement("button");
        replayBtn.type = "button";
        replayBtn.className = "btn-primary";
        replayBtn.textContent = "Explore Lab Freely";
        replayBtn.addEventListener("click", () => this.closeModal());
        this.modalActions.appendChild(replayBtn);
      } else {
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "btn-primary";
        backBtn.textContent = "Keep Tuning";
        backBtn.addEventListener("click", () => this.closeModal());
        this.modalActions.appendChild(backBtn);
      }
      this.modalBackdrop.classList.remove("hidden");
    }
    closeModal() {
      this.modalBackdrop.classList.add("hidden");
    }
    openGlossary() {
      this.glossaryBackdrop.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryBackdrop.classList.add("hidden");
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const item of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        const term = document.createElement("div");
        term.className = "glossary-term";
        term.textContent = item.term;
        const tag = document.createElement("span");
        tag.className = "glossary-tag";
        tag.textContent = item.tag;
        term.appendChild(tag);
        const def = document.createElement("p");
        def.className = "glossary-def";
        def.textContent = item.definition;
        card.append(term, def);
        this.glossaryList.appendChild(card);
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "circadian_wave_lab_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestUnlockedCase: 1,
    completedCases: [],
    bestScores: {},
    tutorialCompleted: false,
    seenConcepts: []
  };
  var audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.48,
    muteStorageKey: "circadian_wave_lab_muted",
    defaultSfxMinGapMs: 60
  });
  var audioUnlocked = false;
  var audioLoadingStarted = false;
  var audioReady = false;
  async function initAudioOnGesture() {
    if (!audioUnlocked) {
      audioUnlocked = true;
      await audio.unlock();
    }
    if (!audioLoadingStarted) {
      audioLoadingStarted = true;
      await audio.load({
        bgm: "assets/audio/ambient_sleep_lab.mp3",
        click: "assets/audio/sfx_click.wav",
        slider: "assets/audio/sfx_slider.wav",
        stageN3: "assets/audio/sfx_stage_n3.wav",
        stageRem: "assets/audio/sfx_stage_rem.wav",
        popup: "assets/audio/sfx_popup.wav",
        success: "assets/audio/sfx_success.wav"
      });
      audioReady = true;
      audio.playBgm("bgm", { loop: true, fadeMs: 900 });
    }
  }
  function safePlaySfx(key, opts) {
    if (!audioReady) return;
    audio.playSfx(key, opts);
  }
  var CircadianWaveLab = class {
    renderer;
    ui;
    screen = "title";
    saveData = structuredClone(DEFAULT_SAVE);
    currentCase = CASES[0];
    interventions = { ...CASES[0].initialInterventions };
    simResult;
    titleSimResult;
    nightMinute = 60;
    elapsedSec = 0;
    playing = true;
    speed = 1;
    // 1x or 2x
    lastStage = "n1n2";
    tutorialActive = false;
    tutorialStep = 0;
    isScrubbing = false;
    rafId = 0;
    lastFrameTs = 0;
    constructor() {
      const canvas = document.getElementById("eeg-canvas");
      this.renderer = new OscilloscopeRenderer(canvas);
      this.simResult = simulateNight(this.interventions);
      this.titleSimResult = simulateNight({
        caffeine: 3,
        screens: 3,
        bedtime: 3,
        winddown: 3,
        climate: 3
      });
      this.ui = new LabUI({
        onStartLab: () => this.startLab(),
        onSelectCase: (id) => this.selectCase(id),
        onChangeIntervention: (id, val) => this.setIntervention(id, val),
        onTogglePlay: () => this.togglePlay(),
        onCycleSpeed: () => this.cycleSpeed(),
        onVerifyNight: () => this.verifyNight(),
        onToggleMute: () => this.toggleMute(),
        onTutorialNext: () => this.advanceTutorial(),
        onTutorialSkip: () => this.finishTutorial(),
        onOpenBrief: () => {
          safePlaySfx("click");
          this.ui.openPatientBrief(this.currentCase);
        }
      });
      this.ui.bindCasePicker(() => {
        safePlaySfx("click");
        this.ui.openCasePickerModal(
          this.currentCase.id,
          this.saveData.highestUnlockedCase,
          this.saveData.completedCases,
          (id) => this.selectCase(id)
        );
      });
      this.bindCanvasScrubbing(canvas);
      this.bindGlobalInputs();
      this.registerWindowHandle();
      this.hydrateSave();
      document.fonts?.ready?.catch(() => void 0);
      this.lastFrameTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    async hydrateSave() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.saveData = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            highestUnlockedCase: Number.isFinite(raw.highestUnlockedCase) ? Math.max(1, Math.min(CASES.length, raw.highestUnlockedCase)) : 1,
            completedCases: Array.isArray(raw.completedCases) ? raw.completedCases.filter((n) => Number.isFinite(n)) : [],
            bestScores: raw.bestScores && typeof raw.bestScores === "object" ? { ...raw.bestScores } : {},
            seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((n) => Number.isFinite(n)) : []
          };
        }
        this.ui.updateMuteIcon(audio.isMuted());
        registerAutoSave(() => ({ [SAVE_KEY]: this.saveData }), {
          intervalMs: 12e3
        });
      } catch {
      }
    }
    persistSave() {
      saveState(SAVE_KEY, this.saveData).catch(() => void 0);
    }
    bindCanvasScrubbing(canvas) {
      const scrubAt = (e) => {
        if (this.screen !== "playing") return;
        const m = this.renderer.clientXToNightMinute(e.clientX, e.clientY);
        if (m !== null) {
          this.nightMinute = m;
          this.syncStageUI(false);
        }
      };
      canvas.addEventListener("pointerdown", (e) => {
        initAudioOnGesture();
        if (this.screen !== "playing") return;
        const m = this.renderer.clientXToNightMinute(e.clientX, e.clientY);
        if (m !== null) {
          this.isScrubbing = true;
          this.nightMinute = m;
          this.syncStageUI(false);
        }
      });
      window.addEventListener("pointermove", (e) => {
        if (this.isScrubbing) scrubAt(e);
      });
      window.addEventListener("pointerup", () => {
        this.isScrubbing = false;
      });
    }
    bindGlobalInputs() {
      window.addEventListener("resize", () => {
        this.renderer.resize();
      });
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space" && this.screen === "playing") {
          e.preventDefault();
          this.togglePlay();
        } else if (e.key.toLowerCase() === "g" && this.screen === "playing") {
          this.ui.openGlossary();
        } else if (e.key.toLowerCase() === "m") {
          this.toggleMute();
        } else if (e.key === "Escape") {
          this.ui.closeModal();
          this.ui.closeGlossary();
        }
      });
    }
    startLab() {
      initAudioOnGesture();
      safePlaySfx("click");
      this.screen = "playing";
      this.ui.showTitle(false);
      this.selectCase(1, true);
    }
    selectCase(caseId, fromStart = false) {
      const found = CASES.find((c) => c.id === caseId) ?? CASES[0];
      this.currentCase = found;
      this.interventions = { ...found.initialInterventions };
      this.simResult = simulateNight(this.interventions);
      this.nightMinute = 40;
      this.playing = true;
      this.ui.updateCaseHeader(this.currentCase);
      this.ui.updateMetrics(this.simResult, this.currentCase);
      this.ui.updatePlaybackControls(this.playing, this.speed);
      this.syncStageUI(false);
      if (fromStart && !this.saveData.tutorialCompleted) {
        this.tutorialActive = true;
        this.tutorialStep = 0;
        this.ui.updateTutorial(true, 0);
        this.renderInterventionCards();
      } else {
        this.tutorialActive = false;
        this.ui.updateTutorial(false, 0);
        this.renderInterventionCards();
        if (!this.saveData.seenConcepts.includes(found.id)) {
          this.saveData.seenConcepts.push(found.id);
          this.persistSave();
          safePlaySfx("popup");
          this.ui.openConceptModal(found.introConcept);
        }
      }
      this.syncWindowState();
    }
    renderInterventionCards() {
      const highlight = this.tutorialActive && TUTORIAL_STEPS[this.tutorialStep] ? TUTORIAL_STEPS[this.tutorialStep].highlightTool : void 0;
      this.ui.renderInterventions(this.currentCase, this.interventions, highlight);
    }
    setIntervention(id, value) {
      initAudioOnGesture();
      const clamped = Math.max(0, Math.min(3, Math.round(value)));
      if (this.interventions[id] === clamped) return;
      this.interventions[id] = clamped;
      this.simResult = simulateNight(this.interventions);
      safePlaySfx("slider", { rate: 0.92 + clamped * 0.08 });
      this.ui.updateMetrics(this.simResult, this.currentCase);
      if (this.tutorialActive && TUTORIAL_STEPS[this.tutorialStep]?.requireAction === "caffeine_fix" && id === "caffeine" && clamped >= 2) {
        this.finishTutorial();
      } else {
        this.renderInterventionCards();
      }
      this.syncWindowState();
    }
    advanceTutorial() {
      safePlaySfx("click");
      if (this.tutorialStep + 1 >= TUTORIAL_STEPS.length) {
        this.finishTutorial();
        return;
      }
      this.tutorialStep += 1;
      this.ui.updateTutorial(true, this.tutorialStep);
      this.renderInterventionCards();
      this.syncWindowState();
    }
    finishTutorial() {
      this.tutorialActive = false;
      this.saveData.tutorialCompleted = true;
      this.persistSave();
      this.ui.updateTutorial(false, 0);
      this.renderInterventionCards();
      this.syncWindowState();
    }
    togglePlay() {
      initAudioOnGesture();
      safePlaySfx("click");
      this.playing = !this.playing;
      this.ui.updatePlaybackControls(this.playing, this.speed);
    }
    cycleSpeed() {
      initAudioOnGesture();
      safePlaySfx("click");
      this.speed = this.speed === 1 ? 2 : 1;
      this.ui.updatePlaybackControls(this.playing, this.speed);
    }
    toggleMute() {
      initAudioOnGesture();
      const muted = audio.toggleMute();
      this.ui.updateMuteIcon(muted);
    }
    verifyNight() {
      initAudioOnGesture();
      const t = this.currentCase.targets;
      const passed = this.simResult.restorativity >= t.restorativity && this.simResult.memory >= t.memory && this.simResult.emotion >= t.emotion;
      if (passed) {
        safePlaySfx("success");
        if (!this.saveData.completedCases.includes(this.currentCase.id)) {
          this.saveData.completedCases.push(this.currentCase.id);
        }
        const prevBest = this.saveData.bestScores[this.currentCase.id] ?? 0;
        this.saveData.bestScores[this.currentCase.id] = Math.max(
          prevBest,
          this.simResult.restorativity
        );
        if (this.currentCase.id < CASES.length) {
          this.saveData.highestUnlockedCase = Math.max(
            this.saveData.highestUnlockedCase,
            this.currentCase.id + 1
          );
        }
        this.persistSave();
      } else {
        safePlaySfx("popup");
      }
      const hasNext = this.currentCase.id < CASES.length;
      this.ui.openVerificationModal(
        passed,
        this.currentCase,
        this.simResult,
        hasNext,
        () => this.selectCase(this.currentCase.id + 1)
      );
      this.syncWindowState();
      return passed;
    }
    getCurrentStage() {
      const idx = Math.min(
        this.simResult.samples.length - 1,
        Math.max(
          0,
          Math.round(this.nightMinute / NIGHT_MINUTES * (this.simResult.samples.length - 1))
        )
      );
      return this.simResult.samples[idx].stage;
    }
    syncStageUI(triggerAudio) {
      const stage = this.getCurrentStage();
      this.ui.updateLiveTime(this.nightMinute, stage);
      if (triggerAudio && stage !== this.lastStage && this.screen === "playing") {
        if (stage === "n3") {
          safePlaySfx("stageN3", { volume: 0.3, minGapMs: 1800 });
        } else if (stage === "rem") {
          safePlaySfx("stageRem", { volume: 0.3, minGapMs: 1800 });
        }
      }
      this.lastStage = stage;
    }
    stepSimulation(dtSec) {
      this.elapsedSec += dtSec;
      if (this.playing && !this.isScrubbing) {
        const rateMinPerSec = this.screen === "title" ? 14 : 20 * this.speed;
        this.nightMinute = (this.nightMinute + dtSec * rateMinPerSec) % NIGHT_MINUTES;
        if (this.screen === "playing") {
          this.syncStageUI(true);
        }
      }
      this.syncWindowState();
    }
    renderFrame() {
      const insets = this.screen === "title" ? { top: 48, bottom: 48 } : this.ui.getHudInsets();
      const activeSim = this.screen === "title" ? this.titleSimResult : this.simResult;
      this.renderer.render(
        activeSim,
        this.nightMinute,
        this.elapsedSec,
        this.screen === "title",
        insets.top,
        insets.bottom
      );
    }
    loop(ts) {
      const dt = Math.min(0.1, Math.max(0, (ts - this.lastFrameTs) / 1e3));
      this.lastFrameTs = ts;
      this.stepSimulation(dt);
      this.renderFrame();
      this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          score: this.simResult.restorativity,
          lives: 3,
          player: {
            caseId: this.currentCase.id,
            nightMinute: Math.round(this.nightMinute),
            currentStage: this.getCurrentStage(),
            restorativity: this.simResult.restorativity,
            memory: this.simResult.memory,
            emotion: this.simResult.emotion
          },
          tutorialActive: this.tutorialActive,
          tutorialStep: this.tutorialStep,
          completedCases: [...this.saveData.completedCases]
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.renderFrame();
        },
        pause: () => {
          this.playing = false;
          this.ui.updatePlaybackControls(false, this.speed);
        },
        resume: () => {
          this.playing = true;
          this.ui.updatePlaybackControls(true, this.speed);
        },
        selectCase: (caseId) => this.selectCase(caseId),
        setIntervention: (id, value) => this.setIntervention(id, value),
        verifyNight: () => this.verifyNight()
      };
    }
    syncWindowState() {
      if (!window.game) return;
      window.game.state.screen = this.screen;
      window.game.state.score = this.simResult.restorativity;
      window.game.state.player = {
        caseId: this.currentCase.id,
        nightMinute: Math.round(this.nightMinute),
        currentStage: this.getCurrentStage(),
        restorativity: this.simResult.restorativity,
        memory: this.simResult.memory,
        emotion: this.simResult.emotion
      };
      window.game.state.tutorialActive = this.tutorialActive;
      window.game.state.tutorialStep = this.tutorialStep;
      window.game.state.completedCases = [...this.saveData.completedCases];
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new CircadianWaveLab();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhL3NsZWVwRGF0YS50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHtcbiAgQ2FzZURlZmluaXRpb24sXG4gIEdsb3NzYXJ5RW50cnksXG4gIEludGVydmVudGlvbkNvbmZpZyxcbiAgVHV0b3JpYWxTdGVwLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBJTlRFUlZFTlRJT05TOiBSZWNvcmQ8c3RyaW5nLCBJbnRlcnZlbnRpb25Db25maWc+ID0ge1xuICBjYWZmZWluZToge1xuICAgIGlkOiAnY2FmZmVpbmUnLFxuICAgIG5hbWU6ICdDYWZmZWluZSBDdXRvZmYnLFxuICAgIHN1YnRpdGxlOiAnQWRlbm9zaW5lICYgRGVlcCBOMycsXG4gICAgc3RlcHM6IFtcbiAgICAgIHsgdmFsdWU6IDAsIHNob3J0TGFiZWw6ICc4IFBNJywgZGV0YWlsOiAnQmxvY2tzIGRlZXAgTjMgZGVsdGEgd2F2ZXMgYWxsIG5pZ2h0JyB9LFxuICAgICAgeyB2YWx1ZTogMSwgc2hvcnRMYWJlbDogJzUgUE0nLCBkZXRhaWw6ICdIYWxmLWxpZmUgc3RpbGwgd2Vha2VucyBlYXJseSBOMycgfSxcbiAgICAgIHsgdmFsdWU6IDIsIHNob3J0TGFiZWw6ICcyIFBNJywgZGV0YWlsOiAnQ2xlYXJlZCBiZWZvcmUgYmVkdGltZSBmb3Igc3Ryb25nIE4zJyB9LFxuICAgICAgeyB2YWx1ZTogMywgc2hvcnRMYWJlbDogJ05vb24nLCBkZXRhaWw6ICdPcHRpbWFsIGFkZW5vc2luZSBwcmVzc3VyZSBmb3IgTjMnIH0sXG4gICAgXSxcbiAgfSxcbiAgc2NyZWVuczoge1xuICAgIGlkOiAnc2NyZWVucycsXG4gICAgbmFtZTogJ1NjcmVlbiBXaW5kLURvd24nLFxuICAgIHN1YnRpdGxlOiAnTWVsYXRvbmluICYgTGF0ZSBSRU0nLFxuICAgIHN0ZXBzOiBbXG4gICAgICB7IHZhbHVlOiAwLCBzaG9ydExhYmVsOiAnSW4gQmVkJywgZGV0YWlsOiAnQmx1ZSBsaWdodCBkZWxheXMgbWVsYXRvbmluICYgY2xpcHMgUkVNJyB9LFxuICAgICAgeyB2YWx1ZTogMSwgc2hvcnRMYWJlbDogJzIwbSBPZmYnLCBkZXRhaWw6ICdTdGlsbCBkZWxheXMgc2xlZXAgb25zZXQgc2xpZ2h0bHknIH0sXG4gICAgICB7IHZhbHVlOiAyLCBzaG9ydExhYmVsOiAnNjBtIE9mZicsIGRldGFpbDogJ0hlYWx0aHkgbWVsYXRvbmluIHJpc2UgYmVmb3JlIGJlZCcgfSxcbiAgICAgIHsgdmFsdWU6IDMsIHNob3J0TGFiZWw6ICc5MG0gRGltJywgZGV0YWlsOiAnRnVsbCBjaXJjYWRpYW4gYWxpZ25tZW50ICYgcmljaCBSRU0nIH0sXG4gICAgXSxcbiAgfSxcbiAgYmVkdGltZToge1xuICAgIGlkOiAnYmVkdGltZScsXG4gICAgbmFtZTogJ0JlZHRpbWUgQW5jaG9yJyxcbiAgICBzdWJ0aXRsZTogJ0NpcmNhZGlhbiBDb25zaXN0ZW5jeScsXG4gICAgc3RlcHM6IFtcbiAgICAgIHsgdmFsdWU6IDAsIHNob3J0TGFiZWw6ICcrMi41aCBTaGlmdCcsIGRldGFpbDogJ1NvY2lhbCBqZXRsYWcgZnJhZ21lbnRzIGN5Y2xlcycgfSxcbiAgICAgIHsgdmFsdWU6IDEsIHNob3J0TGFiZWw6ICcrMS41aCBTaGlmdCcsIGRldGFpbDogJ0xhdGUtbmlnaHQgUkVNIHN0aWxsIHNob3J0ZW5lZCcgfSxcbiAgICAgIHsgdmFsdWU6IDIsIHNob3J0TGFiZWw6ICcrMzBtIERyaWZ0JywgZGV0YWlsOiAnTW9zdGx5IHN0ZWFkeSBpbnRlcm5hbCBjbG9jaycgfSxcbiAgICAgIHsgdmFsdWU6IDMsIHNob3J0TGFiZWw6ICdTdGVhZHknLCBkZXRhaWw6ICdMb2NrZWQgOTAtbWluIGN5Y2xlIHJoeXRobScgfSxcbiAgICBdLFxuICB9LFxuICB3aW5kZG93bjoge1xuICAgIGlkOiAnd2luZGRvd24nLFxuICAgIG5hbWU6ICdTdHJlc3MgQnVmZmVyJyxcbiAgICBzdWJ0aXRsZTogJ0NvcnRpc29sICYgQ29udGludWl0eScsXG4gICAgc3RlcHM6IFtcbiAgICAgIHsgdmFsdWU6IDAsIHNob3J0TGFiZWw6ICdDcmFtbWluZycsIGRldGFpbDogJ0hpZ2ggc3RyZXNzIHNwYXJrcyAyIEFNIHdha2UtdXBzJyB9LFxuICAgICAgeyB2YWx1ZTogMSwgc2hvcnRMYWJlbDogJ0F1ZGlvJywgZGV0YWlsOiAnTWlsZGx5IGNhbG1zIHJhY2luZyB0aG91Z2h0cycgfSxcbiAgICAgIHsgdmFsdWU6IDIsIHNob3J0TGFiZWw6ICdTdHJldGNoJywgZGV0YWlsOiAnTG93ZXJzIGhlYXJ0IHJhdGUgYmVmb3JlIHNsZWVwJyB9LFxuICAgICAgeyB2YWx1ZTogMywgc2hvcnRMYWJlbDogJ0pvdXJuYWwnLCBkZXRhaWw6ICdPZmZsb2FkcyB3b3JyaWVzIGZvciBzbW9vdGggY3ljbGVzJyB9LFxuICAgIF0sXG4gIH0sXG4gIGNsaW1hdGU6IHtcbiAgICBpZDogJ2NsaW1hdGUnLFxuICAgIG5hbWU6ICdSb29tIENsaW1hdGUnLFxuICAgIHN1YnRpdGxlOiAnQ29yZSBDb29saW5nICYgRGVsdGEnLFxuICAgIHN0ZXBzOiBbXG4gICAgICB7IHZhbHVlOiAwLCBzaG9ydExhYmVsOiAnNzZcdTAwQjBGJywgZGV0YWlsOiAnVG9vIHdhcm0gZm9yIGRlZXAgc2xvdy13YXZlIHNsZWVwJyB9LFxuICAgICAgeyB2YWx1ZTogMSwgc2hvcnRMYWJlbDogJzcyXHUwMEIwRicsIGRldGFpbDogJ0NhdXNlcyByZXN0bGVzcyBsaWdodC1zbGVlcCBzaGlmdHMnIH0sXG4gICAgICB7IHZhbHVlOiAyLCBzaG9ydExhYmVsOiAnNjhcdTAwQjBGJywgZGV0YWlsOiAnQ29tZm9ydGFibGUgdGhlcm1hbCBkcm9wIGZvciBOMycgfSxcbiAgICAgIHsgdmFsdWU6IDMsIHNob3J0TGFiZWw6ICc2Nlx1MDBCMEYnLCBkZXRhaWw6ICdJZGVhbCBjb29sIGJlZHJvb20gZm9yIGRlZXAgZGVsdGEnIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDQVNFUzogQ2FzZURlZmluaXRpb25bXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIGNvZGU6ICdDQVNFIDEvNCcsXG4gICAgcGF0aWVudE5hbWU6ICdBbGV4ICgxMHRoIEdyYWRlciknLFxuICAgIHJvbGVMYWJlbDogJ0FsZXggXHUwMEI3IExhdGUgQ2FmZmVpbmUnLFxuICAgIHNob3J0VGl0bGU6ICdMYXRlLU5pZ2h0IENyYW1taW5nICYgQ2FmZmVpbmUnLFxuICAgIHN0b3J5OlxuICAgICAgJ0FsZXggZHJhbmsgYW4gaWNlZCBjb2ZmZWUgYXQgODowMCBQTSB0byBzdHVkeSBmb3IgYSBtYXRoIHRlc3QsIHRoZW4gc2Nyb2xsZWQgb24gYSBicmlnaHQgcGhvbmUgaW4gYmVkIHVudGlsIG1pZG5pZ2h0LicsXG4gICAgc3ltcHRvbU5vdGU6XG4gICAgICAnRUVHIEFsZXJ0OiBFYXJseSBOMyBEZWVwIERlbHRhIHdhdmVzIGFyZSBmbGF0dGVuZWQgYnkgY2FmZmVpbmUsIGFuZCBsYXRlLW5pZ2h0IFJFTSBpcyBjbGlwcGVkLicsXG4gICAgdW5sb2NrZWRUb29sczogWydjYWZmZWluZScsICdzY3JlZW5zJ10sXG4gICAgaW5pdGlhbEludGVydmVudGlvbnM6IHtcbiAgICAgIGNhZmZlaW5lOiAwLFxuICAgICAgc2NyZWVuczogMCxcbiAgICAgIGJlZHRpbWU6IDMsXG4gICAgICB3aW5kZG93bjogMyxcbiAgICAgIGNsaW1hdGU6IDMsXG4gICAgfSxcbiAgICB0YXJnZXRzOiB7XG4gICAgICByZXN0b3JhdGl2aXR5OiA4MCxcbiAgICAgIG1lbW9yeTogNzgsXG4gICAgICBlbW90aW9uOiA3NSxcbiAgICB9LFxuICAgIGludHJvQ29uY2VwdDoge1xuICAgICAgdGFnOiAnTkVXIExBQiBDT05DRVBUIFx1MDBCNyBTTEVFUCBBUkNISVRFQ1RVUkUnLFxuICAgICAgdGl0bGU6ICdUaGUgOTAtTWludXRlIFNsZWVwIFdhdmUnLFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgJ0VhY2ggbmlnaHQsIHlvdXIgYnJhaW4gc3VyZnMgNCB0byA1IGN5Y2xlcyBvZiB+OTAgbWludXRlcy4gRWFybHkgY3ljbGVzIGFyZSByaWNoIGluIGRlZXAgTjMgRGVsdGEgc2xlZXAgKGJvZHkgJiBtZW1vcnkgcmVwYWlyKSwgd2hpbGUgbGF0ZSBjeWNsZXMgZXhwYW5kIGludG8gdml2aWQgUkVNIGRyZWFtaW5nIChlbW90aW9uYWwgcmVzZXQpLicsXG4gICAgICBidWxsZXRzOiBbXG4gICAgICAgICdOMS9OMiAoQ3lhbik6IExpZ2h0IHNsZWVwIHdpdGggcXVpY2sgXCJzbGVlcCBzcGluZGxlc1wiIHRoYXQgc29ydCBkYXl0aW1lIGZhY3RzLicsXG4gICAgICAgICdOMyBEZWVwIERlbHRhIChWaW9sZXQpOiBTbG93LCB0b3dlcmluZyBicmFpbndhdmVzIHRoYXQgcGh5c2ljYWxseSByZXN0b3JlIHRoZSBib2R5IGFuZCBsb2NrIGluIHNjaG9vbCBsZXNzb25zLicsXG4gICAgICAgICdSRU0gRHJlYW1pbmcgKEFtYmVyKTogUmVwbGF5cyB0b3VnaCBwcm9ibGVtcyBhbmQgZ2VudGx5IHN0cmlwcyBwYWluZnVsIHN0cmVzcyBmcm9tIGRpZmZpY3VsdCBtZW1vcmllcy4nLFxuICAgICAgXSxcbiAgICAgIGNhbGxvdXQ6XG4gICAgICAgICdMYWIgQ2x1ZTogQ2FmZmVpbmUgc3RheXMgaW4gdGhlIGJyYWluIGZvciA2XHUyMDEzOCBob3VycywgYmxvY2tpbmcgc2xlZXAgcHJlc3N1cmUgKGFkZW5vc2luZSkgYW5kIGZsYXR0ZW5pbmcgZWFybHkgTjMgd2F2ZXMuJyxcbiAgICAgIGNhbGxvdXRUb25lOiAndmlvbGV0JyxcbiAgICB9LFxuICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICdNb3ZpbmcgY2FmZmVpbmUgdG8gZWFybHkgYWZ0ZXJub29uIGFuZCBkaW1taW5nIHNjcmVlbnMgYW4gaG91ciBiZWZvcmUgYmVkIHJlc3RvcmVkIEFsZXhcdTIwMTlzIHRvd2VyaW5nIE4zIERlbHRhIHdhdmVzIGFuZCBmdWxsIGxhdGUtbmlnaHQgUkVNIGN5Y2xlc1x1MjAxNG1ha2luZyBtYXRoIHJlY2FsbCBzaGFycGVyIHRoZSBuZXh0IG1vcm5pbmchJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGNvZGU6ICdDQVNFIDIvNCcsXG4gICAgcGF0aWVudE5hbWU6ICdNYXlhICg4dGggR3JhZGVyKScsXG4gICAgcm9sZUxhYmVsOiAnTWF5YSBcdTAwQjcgU2NyZWVuIEdsYXJlJyxcbiAgICBzaG9ydFRpdGxlOiAnTWlkbmlnaHQgU2NyZWVuIEdsYXJlICYgQ2xpcHBlZCBSRU0nLFxuICAgIHN0b3J5OlxuICAgICAgJ01heWEgcGxheXMgdGFibGV0IGdhbWVzIHVuZGVyIHRoZSBjb3ZlcnMgdW50aWwgMTE6MzAgUE0sIHRoZW4gd2FrZXMgYXQgNjozMCBBTSBmb3Igc2Nob29sLiBTaGUgZmVlbHMgaXJyaXRhYmxlIGFuZCBmb2dneSBpbiBmaXJzdC1wZXJpb2QgY2xhc3MuJyxcbiAgICBzeW1wdG9tTm90ZTpcbiAgICAgICdFRUcgQWxlcnQ6IEJsdWUtbGlnaHQgZ2xhcmUgZGVsYXlzIG1lbGF0b25pbiBhbmQgcHVzaGVzIHNsZWVwIGxhdGVcdTIwMTRjbGlwcGluZyBDeWNsZXMgNCAmIDUgd2hlcmUgbW9zdCBSRU0gZHJlYW1pbmcgaGFwcGVucy4nLFxuICAgIHVubG9ja2VkVG9vbHM6IFsnY2FmZmVpbmUnLCAnc2NyZWVucycsICdiZWR0aW1lJ10sXG4gICAgaW5pdGlhbEludGVydmVudGlvbnM6IHtcbiAgICAgIGNhZmZlaW5lOiAyLFxuICAgICAgc2NyZWVuczogMCxcbiAgICAgIGJlZHRpbWU6IDEsXG4gICAgICB3aW5kZG93bjogMyxcbiAgICAgIGNsaW1hdGU6IDMsXG4gICAgfSxcbiAgICB0YXJnZXRzOiB7XG4gICAgICByZXN0b3JhdGl2aXR5OiA4MixcbiAgICAgIG1lbW9yeTogODAsXG4gICAgICBlbW90aW9uOiA4MixcbiAgICB9LFxuICAgIGludHJvQ29uY2VwdDoge1xuICAgICAgdGFnOiAnVE9PTCBVTkxPQ0tFRCBcdTAwQjcgQkVEVElNRSBBTkNIT1InLFxuICAgICAgdGl0bGU6ICdNZWxhdG9uaW4gJiBMYXRlLU5pZ2h0IFJFTSBDbGlwcGluZycsXG4gICAgICBzdW1tYXJ5OlxuICAgICAgICAnQnJpZ2h0IGJsdWUgbGlnaHQgZnJvbSBwaG9uZXMgYW5kIHRhYmxldHMgdHJpY2tzIHRoZSBicmFpblx1MjAxOXMgY2lyY2FkaWFuIGNsb2NrIGludG8gdGhpbmtpbmcgaXQgaXMgc3RpbGwgZGF5dGltZSwgZGVsYXlpbmcgdGhlIHNsZWVwIGhvcm1vbmUgbWVsYXRvbmluLicsXG4gICAgICBidWxsZXRzOiBbXG4gICAgICAgICdXaGVuIGJlZHRpbWUgZ2V0cyBwdXNoZWQgbGF0ZSBidXQgdGhlIHNjaG9vbCBhbGFybSBzdGF5cyBmaXhlZCwgeW91IGxvc2UgdGhlIGZpbmFsIDkwLW1pbnV0ZSBjeWNsZS4nLFxuICAgICAgICAnQmVjYXVzZSBSRU0gcGVyaW9kcyBncm93IGxvbmdlc3QgaW4gdGhlIGxhc3QgMiBob3VycyBvZiBzbGVlcCwgbG9zaW5nIDEuNSBob3VycyBvZiBzbGVlcCBjYW4gY3V0IDQwXHUyMDEzNTAlIG9mIHlvdXIgUkVNIGVtb3Rpb25hbCByZXNldCEnLFxuICAgICAgICAnTmV3IFRvb2wgXHUyMDE0IEJlZHRpbWUgQW5jaG9yOiBLZWVwaW5nIGJlZHRpbWUgc3RlYWR5IGxvY2tzIHlvdXIgaW50ZXJuYWwgY2lyY2FkaWFuIHJoeXRobSBpbiBzeW5jLicsXG4gICAgICBdLFxuICAgICAgY2FsbG91dDpcbiAgICAgICAgJ0dvYWwgZm9yIE1heWE6IFJlc3RvcmUgaGVyIEVtb3Rpb25hbCBSZXNldCB0byA4MiUrIGJ5IGRpbW1pbmcgc2NyZWVucyBlYXJseSBhbmQgYW5jaG9yaW5nIGhlciBiZWR0aW1lLicsXG4gICAgICBjYWxsb3V0VG9uZTogJ2FtYmVyJyxcbiAgICB9LFxuICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICdQb3dlcmluZyBkb3duIHNjcmVlbnMgNjBcdTIwMTM5MCBtaW51dGVzIGJlZm9yZSBiZWQgbGV0IG1lbGF0b25pbiByaXNlIG5hdHVyYWxseSwgcHJlc2VydmluZyBNYXlhXHUyMDE5cyByaWNoIGxhdGUtbW9ybmluZyBSRU0gY3ljbGVzIHNvIHNoZSB3YWtlcyB1cCBlbW90aW9uYWxseSBzdGVhZHkgYW5kIGZvY3VzZWQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGNvZGU6ICdDQVNFIDMvNCcsXG4gICAgcGF0aWVudE5hbWU6ICdKb3JkYW4gKDExdGggR3JhZGUgQXRobGV0ZSknLFxuICAgIHJvbGVMYWJlbDogJ0pvcmRhbiBcdTAwQjcgU29jaWFsIEpldGxhZycsXG4gICAgc2hvcnRUaXRsZTogJ1dlZWtlbmQgU29jaWFsIEpldGxhZyAmIFN0cmVzcycsXG4gICAgc3Rvcnk6XG4gICAgICAnSm9yZGFuIHN0YXlzIHVwIDIuNSBob3VycyBsYXRlciBvbiB3ZWVrZW5kcywgZ3JhYnMgYW4gYWZ0ZXJub29uIGVuZXJneSBkcmluaywgYW5kIGNyYW1zIGhvbWV3b3JrIHJpZ2h0IGJlZm9yZSBiZWRcdTIwMTR3YWtpbmcgdXAgYW54aW91cyBhdCAyOjMwIEFNLicsXG4gICAgc3ltcHRvbU5vdGU6XG4gICAgICAnRUVHIEFsZXJ0OiBJcnJlZ3VsYXIgYmVkdGltZXMgY3JlYXRlIFwiU29jaWFsIEpldGxhZ1wiIHdoaWxlIGxhdGUgc3RyZXNzIHRyaWdnZXJzIGNvcnRpc29sIHdha2UtdXBzIG1pZC1uaWdodC4nLFxuICAgIHVubG9ja2VkVG9vbHM6IFsnY2FmZmVpbmUnLCAnc2NyZWVucycsICdiZWR0aW1lJywgJ3dpbmRkb3duJ10sXG4gICAgaW5pdGlhbEludGVydmVudGlvbnM6IHtcbiAgICAgIGNhZmZlaW5lOiAxLFxuICAgICAgc2NyZWVuczogMSxcbiAgICAgIGJlZHRpbWU6IDAsXG4gICAgICB3aW5kZG93bjogMCxcbiAgICAgIGNsaW1hdGU6IDMsXG4gICAgfSxcbiAgICB0YXJnZXRzOiB7XG4gICAgICByZXN0b3JhdGl2aXR5OiA4NSxcbiAgICAgIG1lbW9yeTogODQsXG4gICAgICBlbW90aW9uOiA4MixcbiAgICB9LFxuICAgIGludHJvQ29uY2VwdDoge1xuICAgICAgdGFnOiAnVE9PTCBVTkxPQ0tFRCBcdTAwQjcgU1RSRVNTIEJVRkZFUicsXG4gICAgICB0aXRsZTogJ1NvY2lhbCBKZXRsYWcgJiBNaWRuaWdodCBDb3J0aXNvbCcsXG4gICAgICBzdW1tYXJ5OlxuICAgICAgICAnU2hpZnRpbmcgYmVkdGltZSBieSAyKyBob3VycyBvbiB3ZWVrZW5kcyBmZWVscyBsaWtlIGZseWluZyBhY3Jvc3MgdHdvIHRpbWUgem9uZXMgZXZlcnkgRnJpZGF5IGFuZCBmbHlpbmcgYmFjayBTdW5kYXkgbmlnaHRcdTIwMTRzY2llbnRpc3RzIGNhbGwgdGhpcyBTb2NpYWwgSmV0bGFnLicsXG4gICAgICBidWxsZXRzOiBbXG4gICAgICAgICdDcmFtbWluZyBvciB3b3JyeWluZyBpbiBiZWQga2VlcHMgc3RyZXNzIGhvcm1vbmUgY29ydGlzb2wgaGlnaCwgY2F1c2luZyBzdWRkZW4gd2FrZSBzcGlrZXMgYXJvdW5kIDI6MDBcdTIwMTMzOjAwIEFNLicsXG4gICAgICAgICdOZXcgVG9vbCBcdTIwMTQgU3RyZXNzIEJ1ZmZlcjogQSAxMC1taW51dGUgd2luZC1kb3duIChsaWdodCBzdHJldGNoaW5nIG9yIHdyaXRpbmcgdG9tb3Jyb3dcdTIwMTlzIHRvLWRvIGxpc3QgaW4gYSBqb3VybmFsKSBzaWduYWxzIHNhZmV0eSB0byB0aGUgbmVydm91cyBzeXN0ZW0uJyxcbiAgICAgIF0sXG4gICAgICBjYWxsb3V0OlxuICAgICAgICAnR29hbCBmb3IgSm9yZGFuOiBDYWxtIG1pZG5pZ2h0IHdha2Ugc3Bpa2VzIGFuZCBzbW9vdGggYWxsIDUgc2xlZXAgY3ljbGVzIHRvIHJlYWNoIDg1JSBSZXN0b3JhdGl2aXR5LicsXG4gICAgICBjYWxsb3V0VG9uZTogJ2N5YW4nLFxuICAgIH0sXG4gICAgc3VjY2Vzc1Rha2Vhd2F5OlxuICAgICAgJ0EgY29uc2lzdGVudCBiZWR0aW1lIGFuY2hvciBwbHVzIGEgMTAtbWludXRlIHByZS1zbGVlcCBqb3VybmFsIGJ1ZmZlciBlbGltaW5hdGVkIEpvcmRhblx1MjAxOXMgMjozMCBBTSB3YWtlLXVwcyBhbmQgcmVzdG9yZWQgZGVlcCBhdGhsZXRpYyByZWNvdmVyeS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgY29kZTogJ0NBU0UgNC80JyxcbiAgICBwYXRpZW50TmFtZTogJ1RoZSBQYXJrIEZhbWlseSAoUGFyZW50ICYgVGVlbiknLFxuICAgIHJvbGVMYWJlbDogJ1BhcmsgRmFtaWx5IFx1MDBCNyBGdWxsIExhYicsXG4gICAgc2hvcnRUaXRsZTogJ0V4YW0gV2VlayBPdmVybG9hZCAoRnVsbCBMYWIpJyxcbiAgICBzdG9yeTpcbiAgICAgICdEdXJpbmcgZmluYWxzIHdlZWssIGJvdGggcGFyZW50IGFuZCB0ZWVuIGFyZSBqdWdnbGluZyB3YXJtIHN0dWZmeSBiZWRyb29tcywgbGF0ZSBjYWZmZWluYXRlZCB0ZWEsIHNjcmVlbnMgaW4gYmVkLCBzaGlmdGluZyBiZWR0aW1lcywgYW5kIHJhY2luZyB0aG91Z2h0cy4nLFxuICAgIHN5bXB0b21Ob3RlOlxuICAgICAgJ0VFRyBBbGVydDogTXVsdGlwbGUgZGlzcnVwdG9ycyBhcmUgZmxhdHRlbmluZyBOMyBEZWx0YSwgZnJhZ21lbnRpbmcgTjIsIGFuZCBjbGlwcGluZyBsYXRlLW5pZ2h0IFJFTS4nLFxuICAgIHVubG9ja2VkVG9vbHM6IFsnY2FmZmVpbmUnLCAnc2NyZWVucycsICdiZWR0aW1lJywgJ3dpbmRkb3duJywgJ2NsaW1hdGUnXSxcbiAgICBpbml0aWFsSW50ZXJ2ZW50aW9uczoge1xuICAgICAgY2FmZmVpbmU6IDAsXG4gICAgICBzY3JlZW5zOiAwLFxuICAgICAgYmVkdGltZTogMSxcbiAgICAgIHdpbmRkb3duOiAwLFxuICAgICAgY2xpbWF0ZTogMCxcbiAgICB9LFxuICAgIHRhcmdldHM6IHtcbiAgICAgIHJlc3RvcmF0aXZpdHk6IDkwLFxuICAgICAgbWVtb3J5OiA4OCxcbiAgICAgIGVtb3Rpb246IDg4LFxuICAgIH0sXG4gICAgaW50cm9Db25jZXB0OiB7XG4gICAgICB0YWc6ICdGSU5BTCBUT09MIFVOTE9DS0VEIFx1MDBCNyBST09NIENMSU1BVEUnLFxuICAgICAgdGl0bGU6ICdUaGVybW9yZWd1bGF0aW9uICYgRnVsbCBTbGVlcCBBcmNoaXRlY3R1cmUnLFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgJ1lvdXIgY29yZSBib2R5IHRlbXBlcmF0dXJlIG5hdHVyYWxseSBkcm9wcyBieSB+Mlx1MDBCMEYgdG8gaW5pdGlhdGUgZGVlcCBOMyBzbG93LXdhdmUgc2xlZXAuIEEgd2FybSwgc3R1ZmZ5IGJlZHJvb20gZmlnaHRzIHRoYXQgY29vbGluZyBzaWduYWwuJyxcbiAgICAgIGJ1bGxldHM6IFtcbiAgICAgICAgJ05ldyBUb29sIFx1MjAxNCBSb29tIENsaW1hdGU6IEtlZXBpbmcgdGhlIGJlZHJvb20gY29vbCAoNjZcdTAwQjBGXHUyMDEzNjhcdTAwQjBGKSBkZWVwZW5zIE4zIERlbHRhIHdhdmVzIGFuZCBwcmV2ZW50cyByZXN0bGVzcyBhd2FrZW5pbmdzLicsXG4gICAgICAgICdSZWFsLVdvcmxkIFdvcmtmbG93OiBDb21iaW5lIGFsbCA1IGV2aWRlbmNlLWJhc2VkIHNsZWVwIGh5Z2llbmUgbGV2ZXJzIHRvIGFjaGlldmUgTWFzdGVyIFJlc2VhcmNoZXIgcmVzdG9yYXRpb24gKDkwJSspLicsXG4gICAgICBdLFxuICAgICAgY2FsbG91dDpcbiAgICAgICAgJ0ZpbmFsIENoYWxsZW5nZTogQmFsYW5jZSBhbGwgNSBoYWJpdHMgdG8gYnJpbmcgdGhlIFBhcmsgRmFtaWx5IHRvIDkwJSsgUmVzdG9yYXRpdml0eSwgODglKyBNZW1vcnksIGFuZCA4OCUrIEVtb3Rpb24gUmVzZXQhJyxcbiAgICAgIGNhbGxvdXRUb25lOiAndmlvbGV0JyxcbiAgICB9LFxuICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICdPdXRzdGFuZGluZyByZXNlYXJjaCEgQnkgYWxpZ25pbmcgY2FmZmVpbmUgdGltaW5nLCBkaW0tbGlnaHQgd2luZC1kb3duLCBzdGVhZHkgYmVkdGltZSwgc3RyZXNzIGJ1ZmZlcmluZywgYW5kIGEgY29vbCByb29tLCB5b3UgdW5sb2NrZWQgb3B0aW1hbCA5MC1taW51dGUgc2xlZXAgYXJjaGl0ZWN0dXJlLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgdGl0bGU6ICcxLiBNZWV0IHRoZSA5MC1NaW51dGUgSHlwbm9ncmFtJyxcbiAgICBib2R5OiAnVGhpcyBnbG93aW5nIHdhdmUgbWFwcyBhbiA4LWhvdXIgbmlnaHQgb2Ygc2xlZXAgYWNyb3NzIGZpdmUgOTAtbWludXRlIGN5Y2xlcy4gVGhlIGRhc2hlZCBsaW5lIGlzIGhlYWx0aHkgdGFyZ2V0IHNsZWVwOyB0aGUgc29saWQgZ2xvd2luZyBjdXJ2ZSBpcyBBbGV4XHUyMDE5cyByZWFsIG5pZ2h0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJzIuIFJlYWQgdGhlIDMgQnJhaW53YXZlIFN0YWdlcycsXG4gICAgYm9keTogJ1dhdGNoIHRoZSBwdWxzaW5nIHJpbmcgJiBsaXZlIEVFRyB0cmFjZSBvbiB0aGUgcmlnaHQ6IEN5YW4gaXMgTjEvTjIgTGlnaHQgU2xlZXAsIFZpb2xldCBpcyBOMyBEZWVwIERlbHRhIChib2R5ICYgbWVtb3J5IHJlcGFpciksIGFuZCBBbWJlciBpcyBSRU0gRHJlYW1pbmcgKGVtb3Rpb25hbCByZXNldCkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIHRpdGxlOiAnMy4gU3BvdCB0aGUgU2xlZXAgRGlzcnVwdG9ycycsXG4gICAgYm9keTogJ1NlZSB0aGUgZ2xvd2luZyB3YXJuaW5nIHRhZ3Mgb24gdGhlIGdyYXBoPyBBbGV4XHUyMDE5cyA4IFBNIGNvZmZlZSBmbGF0dGVuZWQgZWFybHkgTjMgRGVlcCBTbGVlcCwgYW5kIHNjcmVlbnMgaW4gYmVkIGNsaXBwZWQgbGF0ZS1uaWdodCBSRU0uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHRpdGxlOiAnNC4gQXBwbHkgWW91ciBGaXJzdCBGaXghJyxcbiAgICBib2R5OiAnVGFwIFwiMiBQTVwiIG9yIFwiTm9vblwiIG9uIHRoZSBDYWZmZWluZSBDdXRvZmYgY2FyZCBiZWxvdyBhbmQgd2F0Y2ggQWxleFx1MjAxOXMgdmlvbGV0IE4zIERlZXAgRGVsdGEgd2F2ZXMgYmxvb20gYmFjayEgVGhlbiBhZGp1c3QgU2NyZWVucyBhbmQgY2xpY2sgVmVyaWZ5IE5pZ2h0LicsXG4gICAgaGlnaGxpZ2h0VG9vbDogJ2NhZmZlaW5lJyxcbiAgICByZXF1aXJlQWN0aW9uOiAnY2FmZmVpbmVfZml4JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnSHlwbm9ncmFtJyxcbiAgICB0YWc6ICdDaGFydCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIHRpbWVsaW5lIG1hcCBvZiBhIG5pZ2h0XHUyMDE5cyBzbGVlcCBzaG93aW5nIGhvdyB0aGUgYnJhaW4gY3ljbGVzIHVwIGFuZCBkb3duIGJldHdlZW4gQXdha2UsIFJFTSwgTGlnaHQgU2xlZXAgKE4xL04yKSwgYW5kIERlZXAgU2xlZXAgKE4zKS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0VFRyAoRWxlY3Ryb2VuY2VwaGFsb2dyYW0pJyxcbiAgICB0YWc6ICdMYWIgVG9vbCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdHZW50bGUgc2Vuc29ycyBwbGFjZWQgb24gdGhlIHNjYWxwIHRoYXQgcmVjb3JkIHRpbnkgZWxlY3RyaWNhbCBicmFpbndhdmVzIHNvIHJlc2VhcmNoZXJzIGNhbiBzZWUgd2hpY2ggc2xlZXAgc3RhZ2UgdGhlIGJyYWluIGlzIGluLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnOTAtTWludXRlIFNsZWVwIEN5Y2xlJyxcbiAgICB0YWc6ICdSaHl0aG0nLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnT25lIGNvbXBsZXRlIGxhcCB0aHJvdWdoIGxpZ2h0IHNsZWVwLCBkZWVwIHNsZWVwLCBhbmQgUkVNIGRyZWFtaW5nLiBIZWFsdGh5IHRlZW5zIGFuZCBhZHVsdHMgdXN1YWxseSBjb21wbGV0ZSA0IHRvIDUgY3ljbGVzIHBlciBuaWdodC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ04xIC8gTjIgKExpZ2h0IFNsZWVwKScsXG4gICAgdGFnOiAnQ3lhbiBXYXZlJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBnYXRld2F5IHN0YWdlcyBvZiBzbGVlcC4gSW4gTjIsIHF1aWNrIGJ1cnN0cyBjYWxsZWQgXCJzbGVlcCBzcGluZGxlc1wiIGhlbHAgdHJhbnNmZXIgc2hvcnQtdGVybSBtZW1vcmllcyBpbnRvIGxvbmctdGVybSBzdG9yYWdlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTjMgKERlZXAgU2xvdy1XYXZlIERlbHRhKScsXG4gICAgdGFnOiAnVmlvbGV0IFdhdmUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVGhlIGRlZXBlc3QsIG1vc3QgcGh5c2ljYWxseSByZXN0b3JhdGl2ZSBzdGFnZS4gU2xvdywgdGFsbCBEZWx0YSB3YXZlcyByZXBhaXIgbXVzY2xlcywgYm9vc3QgaW1tdW5pdHksIGFuZCBjZW1lbnQgZmFjdHMgbGVhcm5lZCBhdCBzY2hvb2wuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSRU0gKFJhcGlkIEV5ZSBNb3ZlbWVudCknLFxuICAgIHRhZzogJ0FtYmVyIFdhdmUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVml2aWQgZHJlYW1pbmcgc2xlZXAhIFRoZSBicmFpbiByZXBsYXlzIGRheXRpbWUgcHJvYmxlbS1zb2x2aW5nIGFuZCBnZW50bHkgc3RyaXBzIHBhaW5mdWwgZW1vdGlvbmFsIGNoYXJnZSBmcm9tIHN0cmVzc2Z1bCBtZW1vcmllcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0NpcmNhZGlhbiBSaHl0aG0nLFxuICAgIHRhZzogJ0JvZHkgQ2xvY2snLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnWW91ciBib2R5XHUyMDE5cyBidWlsdC1pbiAyNC1ob3VyIGludGVybmFsIGNsb2NrLCBndWlkZWQgYnkgbW9ybmluZyBzdW5saWdodCBhbmQgZXZlbmluZyBkYXJrbmVzcywgdGhhdCB0ZWxscyB5b3Ugd2hlbiB0byBmZWVsIGFsZXJ0IG9yIHNsZWVweS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NsZWVwIEFyY2hpdGVjdHVyZScsXG4gICAgdGFnOiAnU3RydWN0dXJlJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBvdmVyYWxsIGJhbGFuY2UgYW5kIHRpbWluZyBvZiBhbGwgeW91ciBzbGVlcCBzdGFnZXMgYWNyb3NzIHRoZSBuaWdodFx1MjAxNG1vcmUgTjMgZWFybHkgaW4gdGhlIG5pZ2h0LCBtb3JlIFJFTSB0b3dhcmQgbW9ybmluZy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0FkZW5vc2luZSAmIENhZmZlaW5lJyxcbiAgICB0YWc6ICdDaGVtaXN0cnknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQWRlbm9zaW5lIGJ1aWxkcyB1cCB3aGlsZSB5b3UgYXJlIGF3YWtlIHRvIGNyZWF0ZSBoZWFsdGh5IFwic2xlZXAgcHJlc3N1cmUuXCIgQ2FmZmVpbmUgdGVtcG9yYXJpbHkgYmxvY2tzIGl0cyByZWNlcHRvcnMsIG1hc2tpbmcgdGlyZWRuZXNzIGFuZCB3ZWFrZW5pbmcgZGVlcCBOMy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ01lbGF0b25pbiAmIEJsdWUgTGlnaHQnLFxuICAgIHRhZzogJ0hvcm1vbmUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnTWVsYXRvbmluIGlzIHRoZSBob3Jtb25lIG9mIGRhcmtuZXNzIHRoYXQgc2lnbmFscyBiZWR0aW1lLiBCcmlnaHQgYmx1ZSBsaWdodCBmcm9tIHBob25lcyBhbmQgdGFibGV0cyBzdXBwcmVzc2VzIG1lbGF0b25pbiBhbmQgc2hpZnRzIHNsZWVwIGxhdGVyLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU29jaWFsIEpldGxhZycsXG4gICAgdGFnOiAnSGFiaXQnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnU3RheWluZyB1cCBtdWNoIGxhdGVyIG9uIHdlZWtlbmRzIHRoYW4gc2Nob29sL3dvcmsgbmlnaHRzLCB3aGljaCBjb25mdXNlcyB5b3VyIGNpcmNhZGlhbiBjbG9jayBsaWtlIGZseWluZyBhY3Jvc3MgdGltZSB6b25lcyBldmVyeSB3ZWVrLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTWVtb3J5IENvbnNvbGlkYXRpb24nLFxuICAgIHRhZzogJ0JyYWluIEJlbmVmaXQnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnSG93IHRoZSBzbGVlcGluZyBicmFpbiByZXBsYXlzLCBvcmdhbml6ZXMsIGFuZCBzdHJlbmd0aGVucyBuZXcgc2tpbGxzIGFuZCBzdHVkeSBtYXRlcmlhbCBmcm9tIHRoZSBkYXkgc28geW91IHJlbWVtYmVyIHRoZW0gdG9tb3Jyb3cuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHtcbiAgRGlhZ25vc3RpY01hcmtlcixcbiAgSHlwbm9ncmFtU2FtcGxlLFxuICBJbnRlcnZlbnRpb25TdGF0ZSxcbiAgTmlnaHRTaW11bGF0aW9uUmVzdWx0LFxuICBTbGVlcFN0YWdlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE5JR0hUX01JTlVURVMgPSA0ODA7IC8vIDEwOjAwIFBNIHRvIDY6MDAgQU0gKDggaG91cnMpXG5leHBvcnQgY29uc3QgU0FNUExFX1NURVAgPSAyOyAvLyAyNDEgc2FtcGxlc1xuXG5mdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgdikpO1xufVxuXG5mdW5jdGlvbiBzbW9vdGhzdGVwKGVkZ2UwOiBudW1iZXIsIGVkZ2UxOiBudW1iZXIsIHg6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IHQgPSBjbGFtcCgoeCAtIGVkZ2UwKSAvIChlZGdlMSAtIGVkZ2UwKSwgMCwgMSk7XG4gIHJldHVybiB0ICogdCAqICgzIC0gMiAqIHQpO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGFuIGlkZWFsIGhlYWx0aHkgc2xlZXAgZGVwdGggY3VydmUgYWNyb3NzIDQ4MCBtaW51dGVzICg1IHggOTAtbWluIGN5Y2xlcykuXG4gKiBEZXB0aCBzY2FsZTogMCA9IEF3YWtlLCAxID0gUkVNLCAyID0gTjEvTjIgTGlnaHQgU2xlZXAsIDMgPSBOMyBEZWVwIFNsb3ctV2F2ZSBEZWx0YS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVJZGVhbERlcHRoKG1pbnV0ZTogbnVtYmVyKTogbnVtYmVyIHtcbiAgLy8gSW5pdGlhbCAxMi1taW51dGUgd2luZC1kb3duIGludG8gc2xlZXBcbiAgaWYgKG1pbnV0ZSA8IDEyKSB7XG4gICAgcmV0dXJuIHNtb290aHN0ZXAoMCwgMTIsIG1pbnV0ZSkgKiAyLjA7XG4gIH1cbiAgLy8gRmluYWwgMTAtbWludXRlIGdlbnRsZSBtb3JuaW5nIHdha2UtdXBcbiAgaWYgKG1pbnV0ZSA+IE5JR0hUX01JTlVURVMgLSAxMCkge1xuICAgIHJldHVybiAoMSAtIHNtb290aHN0ZXAoTklHSFRfTUlOVVRFUyAtIDEwLCBOSUdIVF9NSU5VVEVTLCBtaW51dGUpKSAqIDEuNDtcbiAgfVxuXG4gIGNvbnN0IHNsZWVwTWluID0gbWludXRlIC0gMTI7XG4gIGNvbnN0IGN5Y2xlTGVuID0gOTA7XG4gIGNvbnN0IGN5Y2xlSWR4ID0gTWF0aC5mbG9vcihzbGVlcE1pbiAvIGN5Y2xlTGVuKTsgLy8gMC4uNFxuICBjb25zdCBwaGFzZSA9IChzbGVlcE1pbiAlIGN5Y2xlTGVuKSAvIGN5Y2xlTGVuOyAvLyAwLi4xIHdpdGhpbiBjeWNsZVxuXG4gIC8vIE4zIGRlZXAgc2xlZXAgaXMgcmljaGVzdCBpbiBDeWNsZXMgMS0yLCB0YXBlcnMgb2ZmIGluIEN5Y2xlcyAzLTVcbiAgY29uc3QgbjNTdHJlbmd0aCA9XG4gICAgY3ljbGVJZHggPT09IDAgPyAxLjAgOiBjeWNsZUlkeCA9PT0gMSA/IDAuOTIgOiBjeWNsZUlkeCA9PT0gMiA/IDAuNTUgOiBjeWNsZUlkeCA9PT0gMyA/IDAuMjIgOiAwLjA4O1xuXG4gIC8vIFJFTSBkdXJhdGlvbiBncm93cyBsb25nZXIgaW4gbGF0ZXIgY3ljbGVzIChDeWNsZXMgMy01KVxuICBjb25zdCByZW1XaWR0aCA9XG4gICAgY3ljbGVJZHggPT09IDAgPyAwLjE0IDogY3ljbGVJZHggPT09IDEgPyAwLjIwIDogY3ljbGVJZHggPT09IDIgPyAwLjI4IDogY3ljbGVJZHggPT09IDMgPyAwLjM2IDogMC40MjtcblxuICBjb25zdCByZW1TdGFydCA9IDEuMCAtIHJlbVdpZHRoO1xuXG4gIGlmIChwaGFzZSA8IDAuMTQpIHtcbiAgICAvLyBUcmFuc2l0aW9uIGludG8gTjEvTjJcbiAgICByZXR1cm4gMS44NSArIHNtb290aHN0ZXAoMCwgMC4xNCwgcGhhc2UpICogMC4yNTtcbiAgfVxuICBpZiAocGhhc2UgPCByZW1TdGFydCAtIDAuMSkge1xuICAgIC8vIERlc2NlbmQgaW50byBOMyBwcm9wb3J0aW9uYWwgdG8gbjNTdHJlbmd0aCwgdGhlbiByaXNlIGJhY2sgdG8gTjJcbiAgICBjb25zdCBtaWQgPSAoMC4xNCArIChyZW1TdGFydCAtIDAuMSkpICogMC41O1xuICAgIGNvbnN0IHNwYW4gPSAocmVtU3RhcnQgLSAwLjEgLSAwLjE0KSAqIDAuNTtcbiAgICBjb25zdCBiZWxsID0gTWF0aC5jb3MoY2xhbXAoKHBoYXNlIC0gbWlkKSAvIE1hdGgubWF4KDAuMDUsIHNwYW4pLCAtMSwgMSkgKiBNYXRoLlBJICogMC41KTtcbiAgICByZXR1cm4gMi4wNSArIG4zU3RyZW5ndGggKiAwLjk4ICogTWF0aC5wb3coYmVsbCwgMS4yNSk7XG4gIH1cbiAgaWYgKHBoYXNlIDwgcmVtU3RhcnQpIHtcbiAgICAvLyBBc2NlbmQgZnJvbSBOMiB0byBSRU1cbiAgICBjb25zdCB0ID0gc21vb3Roc3RlcChyZW1TdGFydCAtIDAuMSwgcmVtU3RhcnQsIHBoYXNlKTtcbiAgICByZXR1cm4gMi4wNSAtIHQgKiAxLjA1O1xuICB9XG4gIC8vIFJFTSBwbGF0ZWF1IChkZXB0aCB+IDAuOTUgLSAxLjA1KVxuICBjb25zdCByZW1Mb2NhbCA9IChwaGFzZSAtIHJlbVN0YXJ0KSAvIE1hdGgubWF4KDAuMDUsIHJlbVdpZHRoKTtcbiAgY29uc3QgcmVtRGlwID0gTWF0aC5zaW4ocmVtTG9jYWwgKiBNYXRoLlBJKSAqIDAuMTtcbiAgcmV0dXJuIDEuMDIgLSByZW1EaXA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkZXB0aFRvU3RhZ2UoZGVwdGg6IG51bWJlcik6IFNsZWVwU3RhZ2Uge1xuICBpZiAoZGVwdGggPCAwLjU1KSByZXR1cm4gJ2F3YWtlJztcbiAgaWYgKGRlcHRoIDwgMS40OCkgcmV0dXJuICdyZW0nO1xuICBpZiAoZGVwdGggPCAyLjQ4KSByZXR1cm4gJ24xbjInO1xuICByZXR1cm4gJ24zJztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNpbXVsYXRlTmlnaHQoaW50ZXJ2ZW50aW9uczogSW50ZXJ2ZW50aW9uU3RhdGUpOiBOaWdodFNpbXVsYXRpb25SZXN1bHQge1xuICAvLyBOb3JtYWxpemUgZGVmaWNpdHM6IDAgPSBvcHRpbWFsIGhhYml0LCAxID0gd29yc3QgZGlzcnVwdG9yXG4gIGNvbnN0IGRDYWYgPSBjbGFtcCgoMyAtIGludGVydmVudGlvbnMuY2FmZmVpbmUpIC8gMywgMCwgMSk7XG4gIGNvbnN0IGRTY3IgPSBjbGFtcCgoMyAtIGludGVydmVudGlvbnMuc2NyZWVucykgLyAzLCAwLCAxKTtcbiAgY29uc3QgZEJlZCA9IGNsYW1wKCgzIC0gaW50ZXJ2ZW50aW9ucy5iZWR0aW1lKSAvIDMsIDAsIDEpO1xuICBjb25zdCBkU3RyID0gY2xhbXAoKDMgLSBpbnRlcnZlbnRpb25zLndpbmRkb3duKSAvIDMsIDAsIDEpO1xuICBjb25zdCBkQ2xpID0gY2xhbXAoKDMgLSBpbnRlcnZlbnRpb25zLmNsaW1hdGUpIC8gMywgMCwgMSk7XG5cbiAgLy8gU2xlZXAgb25zZXQgZGVsYXkgZnJvbSBibHVlLWxpZ2h0IG1lbGF0b25pbiBzdXBwcmVzc2lvbiArIGNhZmZlaW5lICsgYmVkdGltZSBzaGlmdFxuICBjb25zdCBvbnNldERlbGF5ID0gZFNjciAqIDQ4ICsgZENhZiAqIDIwICsgZEJlZCAqIDI2O1xuXG4gIC8vIExhdGUtbmlnaHQgUkVNIGNsaXBwaW5nIGJlY2F1c2UgYWxhcm0gaXMgZml4ZWQgd2hpbGUgY2lyY2FkaWFuIG9uc2V0IGlzIHB1c2hlZCBiYWNrXG4gIGNvbnN0IHJlbUNsaXBTdGFydCA9IE5JR0hUX01JTlVURVMgLSAoZFNjciAqIDYyICsgZEJlZCAqIDQ0KTtcblxuICBjb25zdCBzYW1wbGVzOiBIeXBub2dyYW1TYW1wbGVbXSA9IFtdO1xuICBjb25zdCBzdGFnZU1pbnV0ZXM6IFJlY29yZDxTbGVlcFN0YWdlLCBudW1iZXI+ID0ge1xuICAgIGF3YWtlOiAwLFxuICAgIHJlbTogMCxcbiAgICBuMW4yOiAwLFxuICAgIG4zOiAwLFxuICB9O1xuXG4gIGxldCBpZGVhbE4zTWlucyA9IDA7XG4gIGxldCBpZGVhbFJlbU1pbnMgPSAwO1xuICBsZXQgaWRlYWxOMk1pbnMgPSAwO1xuXG4gIGZvciAobGV0IG0gPSAwOyBtIDw9IE5JR0hUX01JTlVURVM7IG0gKz0gU0FNUExFX1NURVApIHtcbiAgICBjb25zdCBpZGVhbERlcHRoID0gY29tcHV0ZUlkZWFsRGVwdGgobSk7XG4gICAgY29uc3QgaWRlYWxTdGFnZSA9IGRlcHRoVG9TdGFnZShpZGVhbERlcHRoKTtcbiAgICBpZiAoaWRlYWxTdGFnZSA9PT0gJ24zJykgaWRlYWxOM01pbnMgKz0gU0FNUExFX1NURVA7XG4gICAgZWxzZSBpZiAoaWRlYWxTdGFnZSA9PT0gJ3JlbScpIGlkZWFsUmVtTWlucyArPSBTQU1QTEVfU1RFUDtcbiAgICBlbHNlIGlmIChpZGVhbFN0YWdlID09PSAnbjFuMicpIGlkZWFsTjJNaW5zICs9IFNBTVBMRV9TVEVQO1xuXG4gICAgbGV0IGRlcHRoOiBudW1iZXI7XG5cbiAgICBpZiAobSA8IG9uc2V0RGVsYXkpIHtcbiAgICAgIC8vIFN0aWxsIGF3YWtlIHRyeWluZyB0byBmYWxsIGFzbGVlcCAocmVzdGxlc3MgbmVhciBvbnNldClcbiAgICAgIGNvbnN0IGFwcHJvYWNoaW5nID0gc21vb3Roc3RlcChNYXRoLm1heCgwLCBvbnNldERlbGF5IC0gMTQpLCBvbnNldERlbGF5LCBtKTtcbiAgICAgIGRlcHRoID0gMC4wOCArIGFwcHJvYWNoaW5nICogMC40MjtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU2hpZnRlZCBjeWNsZSB0aW1lXG4gICAgICBjb25zdCBzaGlmdGVkTWluID0gbSAtIG9uc2V0RGVsYXkgKiAwLjcyO1xuICAgICAgZGVwdGggPSBjb21wdXRlSWRlYWxEZXB0aChjbGFtcChzaGlmdGVkTWluLCAwLCBOSUdIVF9NSU5VVEVTKSk7XG5cbiAgICAgIC8vIDEuIENhZmZlaW5lIGFkZW5vc2luZSBibG9ja2FkZSBmbGF0dGVucyBlYXJseS1uaWdodCBOMyBEZWVwIERlbHRhXG4gICAgICBpZiAoZGVwdGggPiAyLjE1ICYmIG0gPCAyNzApIHtcbiAgICAgICAgY29uc3QgY2FmRGVjYXkgPSAxIC0gc21vb3Roc3RlcCgxNDAsIDMwMCwgbSkgKiAwLjM1O1xuICAgICAgICBjb25zdCBuM0V4Y2VzcyA9IGRlcHRoIC0gMi4wODtcbiAgICAgICAgZGVwdGggLT0gbjNFeGNlc3MgKiBkQ2FmICogMC44NiAqIGNhZkRlY2F5O1xuICAgICAgfVxuXG4gICAgICAvLyAyLiBXYXJtIHJvb20gY2xpbWF0ZSByZWR1Y2VzIGRlZXAgTjMgZGVsdGEgYWNyb3NzIHRoZSBuaWdodFxuICAgICAgaWYgKGRlcHRoID4gMi4yKSB7XG4gICAgICAgIGRlcHRoIC09IChkZXB0aCAtIDIuMTUpICogZENsaSAqIDAuNDU7XG4gICAgICB9XG5cbiAgICAgIC8vIDMuIFN0cmVzcyAvIGNvcnRpc29sIHRyaWdnZXJzIDI6MDAtMzozMCBBTSB3YWtlIHNwaWtlcyAmIHNoYWxsb3cgc2xlZXBcbiAgICAgIGlmIChkU3RyID4gMC4wNSkge1xuICAgICAgICBjb25zdCBzcGlrZTEgPSBNYXRoLmV4cCgtTWF0aC5wb3coKG0gLSAyMjApIC8gMTQsIDIpKSAqIGRTdHIgKiAxLjk1O1xuICAgICAgICBjb25zdCBzcGlrZTIgPSBNYXRoLmV4cCgtTWF0aC5wb3coKG0gLSAzMjUpIC8gMTIsIDIpKSAqIGRTdHIgKiAxLjQ1O1xuICAgICAgICBkZXB0aCA9IE1hdGgubWF4KDAuMTIsIGRlcHRoIC0gc3Bpa2UxIC0gc3Bpa2UyKTtcbiAgICAgIH1cblxuICAgICAgLy8gNC4gU29jaWFsIEpldGxhZyBmcmFnbWVudHMgbWlkZGxlIGN5Y2xlcyBhbmQgcHVzaGVzIFJFTSBpbnRvIGxpZ2h0IHNsZWVwXG4gICAgICBpZiAoZEJlZCA+IDAuMDUpIHtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gTWF0aC5zaW4obSAqIDAuMDk1KSAqIDAuMjQgKiBkQmVkO1xuICAgICAgICBkZXB0aCA9IGNsYW1wKGRlcHRoIC0gTWF0aC5hYnMoaml0dGVyKSwgMC4xNSwgMy4wNSk7XG4gICAgICAgIGlmIChkZXB0aCA8IDEuNDUgJiYgZGVwdGggPiAwLjU1ICYmIG0gPiAyMjApIHtcbiAgICAgICAgICAvLyBQdXNoIHVuc3RhYmxlIFJFTSBkb3duIGludG8gTjEvTjJcbiAgICAgICAgICBkZXB0aCArPSBkQmVkICogMC42NTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyA1LiBCbHVlLWxpZ2h0ICYgbGF0ZSBiZWR0aW1lIGNsaXAgbGF0ZS1uaWdodCBSRU0gY3ljbGVzIGJlZm9yZSBtb3JuaW5nIGFsYXJtXG4gICAgICBpZiAobSA+IHJlbUNsaXBTdGFydCAmJiBkZXB0aCA8IDEuNTUgJiYgZGVwdGggPiAwLjUpIHtcbiAgICAgICAgY29uc3QgY2xpcEZhY3RvciA9IHNtb290aHN0ZXAocmVtQ2xpcFN0YXJ0LCBNYXRoLm1pbihOSUdIVF9NSU5VVEVTLCByZW1DbGlwU3RhcnQgKyAzNSksIG0pO1xuICAgICAgICAvLyBFaXRoZXIgZnJhZ21lbnRlZCB3YWtlIG9yIHNoYWxsb3cgTjEvTjIgaW5zdGVhZCBvZiBkZWVwIFJFTVxuICAgICAgICBkZXB0aCA9IGRlcHRoICsgKDEuODUgLSBkZXB0aCkgKiBjbGlwRmFjdG9yICogY2xhbXAoZFNjciArIGRCZWQgKiAwLjYsIDAsIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGRlcHRoID0gY2xhbXAoZGVwdGgsIDAuMDUsIDMuMDUpO1xuICAgIGNvbnN0IHN0YWdlID0gZGVwdGhUb1N0YWdlKGRlcHRoKTtcbiAgICBzdGFnZU1pbnV0ZXNbc3RhZ2VdICs9IFNBTVBMRV9TVEVQO1xuXG4gICAgc2FtcGxlcy5wdXNoKHtcbiAgICAgIG1pbnV0ZTogbSxcbiAgICAgIHN0YWdlLFxuICAgICAgZGVwdGgsXG4gICAgICBpZGVhbERlcHRoLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gQ29tcHV0ZSBtZWFuaW5nZnVsIHJlc3RvcmF0aXZlIHNjb3JlcyAoMC4uMTAwKVxuICBjb25zdCBuM1JhdGlvID0gY2xhbXAoc3RhZ2VNaW51dGVzLm4zIC8gTWF0aC5tYXgoMSwgaWRlYWxOM01pbnMpLCAwLCAxLjA1KTtcbiAgY29uc3QgcmVtUmF0aW8gPSBjbGFtcChzdGFnZU1pbnV0ZXMucmVtIC8gTWF0aC5tYXgoMSwgaWRlYWxSZW1NaW5zKSwgMCwgMS4wNSk7XG4gIGNvbnN0IG4yUmF0aW8gPSBjbGFtcChzdGFnZU1pbnV0ZXMubjFuMiAvIE1hdGgubWF4KDEsIGlkZWFsTjJNaW5zKSwgMCwgMS4xNSk7XG4gIGNvbnN0IGF3YWtlUGVuYWx0eSA9IGNsYW1wKChzdGFnZU1pbnV0ZXMuYXdha2UgLSAyMikgLyAxNDAsIDAsIDEpO1xuXG4gIC8vIE1lbW9yeSBjb25zb2xpZGF0aW9uIHJlbGllcyBoZWF2aWx5IG9uIE4zIGRlZXAgZGVsdGEgKyBOMiBzbGVlcCBzcGluZGxlcyArIFJFTSByZXBsYXlcbiAgY29uc3QgbWVtb3J5ID0gTWF0aC5yb3VuZChcbiAgICBjbGFtcChcbiAgICAgIChuM1JhdGlvICogMC41MCArIHJlbVJhdGlvICogMC4yOCArIE1hdGgubWluKDEsIG4yUmF0aW8pICogMC4yMiAtIGF3YWtlUGVuYWx0eSAqIDAuMjIpICogMTAwLFxuICAgICAgMTgsXG4gICAgICAxMDBcbiAgICApXG4gICk7XG5cbiAgLy8gRW1vdGlvbmFsIHJlc2V0IHJlbGllcyBoZWF2aWx5IG9uIGludGFjdCBsYXRlLW5pZ2h0IFJFTSArIGxvdyBjb3J0aXNvbCBhd2FrZW5pbmdzXG4gIGNvbnN0IGVtb3Rpb24gPSBNYXRoLnJvdW5kKFxuICAgIGNsYW1wKFxuICAgICAgKHJlbVJhdGlvICogMC42OCArIG4zUmF0aW8gKiAwLjE4ICsgKDEgLSBkU3RyKSAqIDAuMTQgLSBhd2FrZVBlbmFsdHkgKiAwLjIwKSAqIDEwMCxcbiAgICAgIDE1LFxuICAgICAgMTAwXG4gICAgKVxuICApO1xuXG4gIC8vIE92ZXJhbGwgUmVzdG9yYXRpdml0eSBjb21iaW5lcyBzbGVlcCBhcmNoaXRlY3R1cmUgYmFsYW5jZSBhbmQgY29udGludWl0eVxuICBjb25zdCByZXN0b3JhdGl2aXR5ID0gTWF0aC5yb3VuZChcbiAgICBjbGFtcChcbiAgICAgIChuM1JhdGlvICogMC4zOCArIHJlbVJhdGlvICogMC4zNiArICgxIC0gYXdha2VQZW5hbHR5KSAqIDAuMjYpICogMTAwLFxuICAgICAgMjAsXG4gICAgICAxMDBcbiAgICApXG4gICk7XG5cbiAgLy8gR2VuZXJhdGUgdXAgdG8gMyBjbGVhciBkaWFnbm9zdGljIGNhbGxvdXQgcGlucyBvbiB0aGUgaHlwbm9ncmFtXG4gIGNvbnN0IGRpYWdub3N0aWNzOiBEaWFnbm9zdGljTWFya2VyW10gPSBbXTtcbiAgaWYgKGRDYWYgPj0gMC4zNCkge1xuICAgIGRpYWdub3N0aWNzLnB1c2goe1xuICAgICAgbWludXRlOiAxMTIsXG4gICAgICBkZXB0aDogMi4zNSxcbiAgICAgIGxhYmVsOiAnTjMgRmxhdHRlbmVkIChDYWZmZWluZSknLFxuICAgICAgdG9uZTogJ3Zpb2xldCcsXG4gICAgfSk7XG4gIH1cbiAgaWYgKGRTY3IgPj0gMC4zNCkge1xuICAgIGRpYWdub3N0aWNzLnB1c2goe1xuICAgICAgbWludXRlOiA0MTgsXG4gICAgICBkZXB0aDogMS4yNSxcbiAgICAgIGxhYmVsOiAnTGF0ZSBSRU0gQ2xpcHBlZCAoU2NyZWVucyknLFxuICAgICAgdG9uZTogJ2FtYmVyJyxcbiAgICB9KTtcbiAgfVxuICBpZiAoZEJlZCA+PSAwLjM0ICYmIGRpYWdub3N0aWNzLmxlbmd0aCA8IDMpIHtcbiAgICBkaWFnbm9zdGljcy5wdXNoKHtcbiAgICAgIG1pbnV0ZTogMzAwLFxuICAgICAgZGVwdGg6IDEuNyxcbiAgICAgIGxhYmVsOiAnQ3ljbGUgRHJpZnQgKEpldGxhZyknLFxuICAgICAgdG9uZTogJ2FtYmVyJyxcbiAgICB9KTtcbiAgfVxuICBpZiAoZFN0ciA+PSAwLjM0ICYmIGRpYWdub3N0aWNzLmxlbmd0aCA8IDMpIHtcbiAgICBkaWFnbm9zdGljcy5wdXNoKHtcbiAgICAgIG1pbnV0ZTogMjIwLFxuICAgICAgZGVwdGg6IDAuNDUsXG4gICAgICBsYWJlbDogJzIgQU0gQ29ydGlzb2wgU3Bpa2UnLFxuICAgICAgdG9uZTogJ3Jvc2UnLFxuICAgIH0pO1xuICB9XG4gIGlmIChkQ2xpID49IDAuMzQgJiYgZGlhZ25vc3RpY3MubGVuZ3RoIDwgMykge1xuICAgIGRpYWdub3N0aWNzLnB1c2goe1xuICAgICAgbWludXRlOiAxOTUsXG4gICAgICBkZXB0aDogMi40NSxcbiAgICAgIGxhYmVsOiAnV2FybSBSb29tIFNoYWxsb3cgTjMnLFxuICAgICAgdG9uZTogJ3Zpb2xldCcsXG4gICAgfSk7XG4gIH1cblxuICBsZXQgcHJpbWFyeUlzc3VlID0gJ0hlYWx0aHkgOTAtbWluIGFyY2hpdGVjdHVyZSByZXN0b3JlZCEnO1xuICBpZiAoZGlhZ25vc3RpY3MubGVuZ3RoID4gMCkge1xuICAgIHByaW1hcnlJc3N1ZSA9IGAke2RpYWdub3N0aWNzLmxlbmd0aH0gZGlzcnVwdG9yJHtkaWFnbm9zdGljcy5sZW5ndGggPiAxID8gJ3MnIDogJyd9OiAke2RpYWdub3N0aWNzWzBdLmxhYmVsfWA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHNhbXBsZXMsXG4gICAgcmVzdG9yYXRpdml0eSxcbiAgICBtZW1vcnksXG4gICAgZW1vdGlvbixcbiAgICBzdGFnZU1pbnV0ZXMsXG4gICAgZGlhZ25vc3RpY3MsXG4gICAgcHJpbWFyeUlzc3VlLFxuICB9O1xufVxuXG4vKipcbiAqIEZvcm1hdHMgbmlnaHQgbWludXRlICgwLi40ODApIGludG8gcmVhZGFibGUgY2xvY2sgdGltZSBzdGFydGluZyBhdCAxMDowMCBQTS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE5pZ2h0Q2xvY2sobWludXRlOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCB0b3RhbE1pbnMgPSAoMjIgKiA2MCArIE1hdGgucm91bmQobWludXRlKSkgJSAoMjQgKiA2MCk7XG4gIGNvbnN0IGgyNCA9IE1hdGguZmxvb3IodG90YWxNaW5zIC8gNjApO1xuICBjb25zdCBtID0gdG90YWxNaW5zICUgNjA7XG4gIGNvbnN0IHN1ZmZpeCA9IGgyNCA+PSAxMiA/ICdQTScgOiAnQU0nO1xuICBjb25zdCBoMTIgPSBoMjQgJSAxMiA9PT0gMCA/IDEyIDogaDI0ICUgMTI7XG4gIHJldHVybiBgJHtoMTJ9OiR7bS50b1N0cmluZygpLnBhZFN0YXJ0KDIsICcwJyl9ICR7c3VmZml4fWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRDeWNsZU51bWJlcihtaW51dGU6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBjbGFtcChNYXRoLmZsb29yKG1pbnV0ZSAvIDkwKSArIDEsIDEsIDUpO1xufVxuXG4vKipcbiAqIEV2YWx1YXRlcyBhIGxpdmUgRUVHIG9zY2lsbG9zY29wZSB3YXZlZm9ybSBzYW1wbGUgaW4gWy0xLCAxXSBmb3IgYSBnaXZlbiBzdGFnZSAmIHRpbWUuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzYW1wbGVFZWdXYXZlKHN0YWdlOiBTbGVlcFN0YWdlLCB0U2VjOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoc3RhZ2UgPT09ICdhd2FrZScpIHtcbiAgICAvLyBGYXN0IGxvdy1hbXBsaXR1ZGUgQmV0YSArIEFscGhhXG4gICAgcmV0dXJuIChcbiAgICAgIDAuMzIgKiBNYXRoLnNpbih0U2VjICogMjguMCkgK1xuICAgICAgMC4yMiAqIE1hdGguc2luKHRTZWMgKiA0MS41ICsgMS4xKSArXG4gICAgICAwLjE2ICogTWF0aC5zaW4odFNlYyAqIDE4LjAgKyAwLjQpXG4gICAgKTtcbiAgfVxuICBpZiAoc3RhZ2UgPT09ICduMW4yJykge1xuICAgIC8vIENhbG0gVGhldGEgYmFzZSArIHBlcmlvZGljIDEyLTE0IEh6IFNsZWVwIFNwaW5kbGUgYnVyc3RzXG4gICAgY29uc3QgdGhldGEgPSAwLjQyICogTWF0aC5zaW4odFNlYyAqIDkuNSkgKyAwLjE2ICogTWF0aC5zaW4odFNlYyAqIDE0LjIpO1xuICAgIGNvbnN0IHNwaW5kbGVFbnYgPSBNYXRoLnBvdyhNYXRoLm1heCgwLCBNYXRoLnNpbih0U2VjICogMS40NSkpLCA4KTtcbiAgICBjb25zdCBzcGluZGxlID0gc3BpbmRsZUVudiAqIDAuNTggKiBNYXRoLnNpbih0U2VjICogNDYuMCk7XG4gICAgcmV0dXJuIGNsYW1wKHRoZXRhICsgc3BpbmRsZSwgLTEsIDEpO1xuICB9XG4gIGlmIChzdGFnZSA9PT0gJ24zJykge1xuICAgIC8vIFNsb3csIHRvd2VyaW5nIGhpZ2gtYW1wbGl0dWRlIERlbHRhIHdhdmVzICgwLjUgLSA0IEh6KVxuICAgIHJldHVybiBjbGFtcChcbiAgICAgIDAuODYgKiBNYXRoLnNpbih0U2VjICogMy44KSArIDAuMjAgKiBNYXRoLnNpbih0U2VjICogNy4yICsgMC43KSxcbiAgICAgIC0xLFxuICAgICAgMVxuICAgICk7XG4gIH1cbiAgLy8gUkVNOiB2aXZpZCBmYXN0IHNhd3Rvb3RoIC8gbWl4ZWQgZHJlYW0gd2F2ZXNcbiAgY29uc3Qgc2F3ID0gMiAqICgodFNlYyAqIDMuNCkgJSAxKSAtIDE7XG4gIHJldHVybiBjbGFtcChcbiAgICAwLjQ1ICogc2F3ICsgMC4zMiAqIE1hdGguc2luKHRTZWMgKiAyNi4wKSArIDAuMjIgKiBNYXRoLnNpbih0U2VjICogMTYuNSArIDIuMSksXG4gICAgLTEsXG4gICAgMVxuICApO1xufVxuIiwgImltcG9ydCB7XG4gIGRlcHRoVG9TdGFnZSxcbiAgZm9ybWF0TmlnaHRDbG9jayxcbiAgTklHSFRfTUlOVVRFUyxcbiAgc2FtcGxlRWVnV2F2ZSxcbn0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IE5pZ2h0U2ltdWxhdGlvblJlc3VsdCwgU2xlZXBTdGFnZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgTWVtb3J5T3JiIHtcbiAgeDogbnVtYmVyOyAvLyBub3JtYWxpemVkIDAuLjEgYWxvbmcgcGxvdCB3aWR0aFxuICB5T2Zmc2V0OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGhlYWxlZDogbnVtYmVyOyAvLyAwID0gdGVuc2UgY29yYWwgc3BhcmssIDEgPSBjYWxtIGdvbGRlbiBvcmJcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5jb25zdCBTVEFHRV9DT0xPUlM6IFJlY29yZDxTbGVlcFN0YWdlLCBzdHJpbmc+ID0ge1xuICBhd2FrZTogJyM4RkE4RDYnLFxuICByZW06ICcjRjVBOTYyJyxcbiAgbjFuMjogJyM0RkQxQzUnLFxuICBuMzogJyM4QjdCRkYnLFxufTtcblxuY29uc3QgU1RBR0VfR0xPVzogUmVjb3JkPFNsZWVwU3RhZ2UsIHN0cmluZz4gPSB7XG4gIGF3YWtlOiAncmdiYSgxNDMsIDE2OCwgMjE0LCAwLjM1KScsXG4gIHJlbTogJ3JnYmEoMjQ1LCAxNjksIDk4LCAwLjQ4KScsXG4gIG4xbjI6ICdyZ2JhKDc5LCAyMDksIDE5NywgMC40MiknLFxuICBuMzogJ3JnYmEoMTM5LCAxMjMsIDI1NSwgMC41MiknLFxufTtcblxuY29uc3QgU1RBR0VfRlJFUV9MQUJFTDogUmVjb3JkPFNsZWVwU3RhZ2UsIHN0cmluZz4gPSB7XG4gIGF3YWtlOiAnQmV0YSBcdTAwQjcgMTVcdTIwMTMzMCBIeicsXG4gIG4xbjI6ICdUaGV0YSArIFNwaW5kbGVzIFx1MDBCNyA0XHUyMDEzMTQgSHonLFxuICBuMzogJ1Nsb3ctV2F2ZSBEZWx0YSBcdTAwQjcgMC41XHUyMDEzNCBIeicsXG4gIHJlbTogJ1JFTSBEcmVhbSBXYXZlcyBcdTAwQjcgVml2aWQnLFxufTtcblxuZXhwb3J0IGNsYXNzIE9zY2lsbG9zY29wZVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgLy8gUGxvdCByZWN0YW5nbGUgY2FjaGVkIGZvciBwb2ludGVyIHNjcnViYmluZ1xuICBwcml2YXRlIHBsb3RSZWN0ID0geyB4OiA3NCwgeTogMTAwLCB3OiA5MDAsIGg6IDM2MCB9O1xuICBwcml2YXRlIG9yYnM6IE1lbW9yeU9yYltdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltYWdlLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltYWdlLnNyYyA9ICdhc3NldHMvYmdfc2xlZXBfbGFiLnBuZyc7XG5cbiAgICAvLyBJbml0aWFsaXplIGZsb2F0aW5nIG1lbW9yeSBjb25zb2xpZGF0aW9uIG9yYnNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE0OyBpKyspIHtcbiAgICAgIHRoaXMub3Jicy5wdXNoKHtcbiAgICAgICAgeDogKGkgKyAwLjUpIC8gMTQsXG4gICAgICAgIHlPZmZzZXQ6IChNYXRoLnNpbihpICogMi4zKSAqIDAuNSArIDAuNSkgKiAyOCAtIDE0LFxuICAgICAgICB2eDogMC4wMTIgKyAoaSAlIDQpICogMC4wMDQsXG4gICAgICAgIHBoYXNlOiBpICogMC45LFxuICAgICAgICBoZWFsZWQ6IGkgPiA4ID8gMC44IDogMC4xNSxcbiAgICAgICAgc2l6ZTogMy4yICsgKGkgJSAzKSAqIDEuMSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIHRoaXMuaGVpZ2h0ID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICAvKipcbiAgICogTWFwcyBhIGNsaWVudCBYIGNvb3JkaW5hdGUgb24gdGhlIGNhbnZhcyB0byBhIG5pZ2h0IG1pbnV0ZSAoMC4uNDgwKSBpZiBpbnNpZGUgcGxvdCBib3VuZHMuXG4gICAqL1xuICBwdWJsaWMgY2xpZW50WFRvTmlnaHRNaW51dGUoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBudW1iZXIgfCBudWxsIHtcbiAgICBjb25zdCByID0gdGhpcy5wbG90UmVjdDtcbiAgICBpZiAoXG4gICAgICBjbGllbnRYIDwgci54IC0gMTYgfHxcbiAgICAgIGNsaWVudFggPiByLnggKyByLncgKyAxNiB8fFxuICAgICAgY2xpZW50WSA8IHIueSAtIDI0IHx8XG4gICAgICBjbGllbnRZID4gci55ICsgci5oICsgMjRcbiAgICApIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKGNsaWVudFggLSByLngpIC8gTWF0aC5tYXgoMSwgci53KSkpO1xuICAgIHJldHVybiB0ICogTklHSFRfTUlOVVRFUztcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoXG4gICAgc2ltOiBOaWdodFNpbXVsYXRpb25SZXN1bHQsXG4gICAgbmlnaHRNaW51dGU6IG51bWJlcixcbiAgICBlbGFwc2VkU2VjOiBudW1iZXIsXG4gICAgaXNUaXRsZTogYm9vbGVhbixcbiAgICB0b3BJbnNldFB4OiBudW1iZXIsXG4gICAgYm90dG9tSW5zZXRQeDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIC8vIDEuIE1pZG5pZ2h0LWluZGlnbyBiYWNrZHJvcFxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgaCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwOTBFMjInKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzBFMTUzMScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMTQxQjM4Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gdGhpcy5iZ0ltYWdlLndpZHRoLCBoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodCk7XG4gICAgICBjb25zdCBkdyA9IHRoaXMuYmdJbWFnZS53aWR0aCAqIHNjYWxlO1xuICAgICAgY29uc3QgZGggPSB0aGlzLmJnSW1hZ2UuaGVpZ2h0ICogc2NhbGU7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgKHcgLSBkdykgKiAwLjUsIChoIC0gZGgpICogMC41LCBkdywgZGgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAyLiBDb21wdXRlIHNhZmUgcGxvdCBhcmVhIGJldHdlZW4gdG9wIEhVRCBhbmQgYm90dG9tIGRvY2tcbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDY4MCB8fCBoIDwgNDUwO1xuICAgIGNvbnN0IGxlZnRQYWQgPSBjb21wYWN0ID8gNTQgOiA4NDtcbiAgICBjb25zdCByaWdodFBhZCA9IGNvbXBhY3QgPyAxOCA6IDI4O1xuICAgIGNvbnN0IHRvcFNhZmUgPSBpc1RpdGxlID8gTWF0aC5tYXgoNDgsIGggKiAwLjE0KSA6IE1hdGgubWF4KHRvcEluc2V0UHggKyAxNCwgNzgpO1xuICAgIGNvbnN0IGJvdFNhZmUgPSBpc1RpdGxlID8gTWF0aC5tYXgoNDgsIGggKiAwLjE0KSA6IE1hdGgubWF4KGJvdHRvbUluc2V0UHggKyAxNCwgMTUwKTtcblxuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDEzMCwgaCAtIHRvcFNhZmUgLSBib3RTYWZlKTtcbiAgICBjb25zdCBwbG90WSA9IHRvcFNhZmUgKyAoY29tcGFjdCA/IDE0IDogMzApO1xuICAgIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoMTEwLCBhdmFpbEggLSAoY29tcGFjdCA/IDMyIDogNDgpKTtcbiAgICBjb25zdCBwbG90WCA9IGxlZnRQYWQ7XG4gICAgY29uc3QgcGxvdFcgPSBNYXRoLm1heCgyMDAsIHcgLSBsZWZ0UGFkIC0gcmlnaHRQYWQpO1xuICAgIHRoaXMucGxvdFJlY3QgPSB7IHg6IHBsb3RYLCB5OiBwbG90WSwgdzogcGxvdFcsIGg6IHBsb3RIIH07XG5cbiAgICBjb25zdCBkZXB0aFRvWSA9IChkZXB0aDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIC8vIDAgPSBBd2FrZSAodG9wKSwgMy4xID0gRGVlcCBOMyAoYm90dG9tKVxuICAgICAgY29uc3Qgbm9ybSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGRlcHRoIC8gMy4xNSkpO1xuICAgICAgcmV0dXJuIHBsb3RZICsgbm9ybSAqIHBsb3RIO1xuICAgIH07XG5cbiAgICBjb25zdCBtaW5Ub1ggPSAobTogbnVtYmVyKTogbnVtYmVyID0+IHBsb3RYICsgKG0gLyBOSUdIVF9NSU5VVEVTKSAqIHBsb3RXO1xuXG4gICAgLy8gMy4gU3RhZ2UgYW1iaWVudCBiYW5kcyAmIHN1YnRsZSBvc2NpbGxvc2NvcGUgZ3JpZFxuICAgIHRoaXMuZHJhd0dyaWRBbmRTdGFnZXMoY3R4LCBwbG90WCwgcGxvdFksIHBsb3RXLCBwbG90SCwgZGVwdGhUb1ksIG1pblRvWCwgY29tcGFjdCwgaXNUaXRsZSk7XG5cbiAgICAvLyA0LiBJZGVhbCB0YXJnZXQgYXJjaGl0ZWN0dXJlIGRhc2hlZCBnaG9zdCBjdXJ2ZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIHNpbS5zYW1wbGVzLmZvckVhY2goKHMsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgeCA9IG1pblRvWChzLm1pbnV0ZSk7XG4gICAgICBjb25zdCB5ID0gZGVwdGhUb1kocy5pZGVhbERlcHRoKTtcbiAgICAgIGlmIChpZHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfSk7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA2XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTgwLCAyMDUsIDI1NSwgMC4yNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA1LiBHbG93aW5nIGFyZWEgZmlsbCB1bmRlciBsaXZlIGh5cG5vZ3JhbVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIHNpbS5zYW1wbGVzLmZvckVhY2goKHMsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgeCA9IG1pblRvWChzLm1pbnV0ZSk7XG4gICAgICBjb25zdCB5ID0gZGVwdGhUb1kocy5kZXB0aCk7XG4gICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH0pO1xuICAgIGN0eC5saW5lVG8ocGxvdFggKyBwbG90VywgcGxvdFkgKyBwbG90SCk7XG4gICAgY3R4LmxpbmVUbyhwbG90WCwgcGxvdFkgKyBwbG90SCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGNvbnN0IGFyZWFHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHBsb3RZLCAwLCBwbG90WSArIHBsb3RIKTtcbiAgICBhcmVhR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQ1LCAxNjksIDk4LCAwLjA4KScpO1xuICAgIGFyZWFHcmFkLmFkZENvbG9yU3RvcCgwLjU1LCAncmdiYSg3OSwgMjA5LCAxOTcsIDAuMTApJyk7XG4gICAgYXJlYUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEzOSwgMTIzLCAyNTUsIDAuMTYpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGFyZWFHcmFkO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDYuIE11bHRpLXBhc3MgZ2xvd2luZyBsaXZlIGh5cG5vZ3JhbSBjdXJ2ZSBjb2xvcmVkIGJ5IHN0YWdlXG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBzaW0uc2FtcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcHJldiA9IHNpbS5zYW1wbGVzW2kgLSAxXTtcbiAgICAgIGNvbnN0IGN1cnIgPSBzaW0uc2FtcGxlc1tpXTtcbiAgICAgIGNvbnN0IHgwID0gbWluVG9YKHByZXYubWludXRlKTtcbiAgICAgIGNvbnN0IHkwID0gZGVwdGhUb1kocHJldi5kZXB0aCk7XG4gICAgICBjb25zdCB4MSA9IG1pblRvWChjdXJyLm1pbnV0ZSk7XG4gICAgICBjb25zdCB5MSA9IGRlcHRoVG9ZKGN1cnIuZGVwdGgpO1xuXG4gICAgICBjb25zdCBjb2wgPSBTVEFHRV9DT0xPUlNbY3Vyci5zdGFnZV07XG4gICAgICBjb25zdCBnbG93ID0gU1RBR0VfR0xPV1tjdXJyLnN0YWdlXTtcblxuICAgICAgLy8gT3V0ZXIgZ2xvdyBzdHJva2VcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeDAsIHkwKTtcbiAgICAgIGN0eC5saW5lVG8oeDEsIHkxKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGdsb3c7XG4gICAgICBjdHgubGluZVdpZHRoID0gNztcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQ3Jpc3AgbHVtaW5vdXMgY29yZVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MCwgeTApO1xuICAgICAgY3R4LmxpbmVUbyh4MSwgeTEpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY29sO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuODtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyA3LiBGbG9hdGluZyBtZW1vcnkgY29uc29saWRhdGlvbiBvcmJzIGFsb25nIHRoZSB3YXZlXG4gICAgdGhpcy5kcmF3TWVtb3J5T3JicyhjdHgsIHNpbSwgcGxvdFgsIHBsb3RXLCBkZXB0aFRvWSwgZWxhcHNlZFNlYyk7XG5cbiAgICAvLyA4LiBEaWFnbm9zdGljIGFsZXJ0IG1hcmtlcnMgKG9ubHkgaW4gZ2FtZXBsYXkgbW9kZSlcbiAgICBpZiAoIWlzVGl0bGUpIHtcbiAgICAgIHRoaXMuZHJhd0RpYWdub3N0aWNzKGN0eCwgc2ltLCBtaW5Ub1gsIGRlcHRoVG9ZLCBlbGFwc2VkU2VjLCBjb21wYWN0KTtcbiAgICB9XG5cbiAgICAvLyA5LiBBY3RpdmUgbmlnaHQgY3Vyc29yICsgcHVsc2luZyBjaXJjYWRpYW4gcmh5dGhtIHJpbmdzXG4gICAgY29uc3Qgc2FtcGxlSWR4ID0gTWF0aC5taW4oXG4gICAgICBzaW0uc2FtcGxlcy5sZW5ndGggLSAxLFxuICAgICAgTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgobmlnaHRNaW51dGUgLyBOSUdIVF9NSU5VVEVTKSAqIChzaW0uc2FtcGxlcy5sZW5ndGggLSAxKSkpXG4gICAgKTtcbiAgICBjb25zdCBhY3RpdmVTYW1wbGUgPSBzaW0uc2FtcGxlc1tzYW1wbGVJZHhdO1xuICAgIGNvbnN0IGN1cnNvclggPSBtaW5Ub1gobmlnaHRNaW51dGUpO1xuICAgIGNvbnN0IGN1cnNvclkgPSBkZXB0aFRvWShhY3RpdmVTYW1wbGUuZGVwdGgpO1xuICAgIGNvbnN0IHN0YWdlQ29sb3IgPSBTVEFHRV9DT0xPUlNbYWN0aXZlU2FtcGxlLnN0YWdlXTtcblxuICAgIC8vIFZlcnRpY2FsIHNjYW5saW5lXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBsaW5lR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBwbG90WSwgMCwgcGxvdFkgKyBwbG90SCk7XG4gICAgbGluZUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwyNTUsMjU1LDAuMDYpJyk7XG4gICAgbGluZUdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgc3RhZ2VDb2xvcik7XG4gICAgbGluZUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwyNTUsMjU1LDAuMDYpJyk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbGluZUdyYWQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjdXJzb3JYLCBwbG90WSk7XG4gICAgY3R4LmxpbmVUbyhjdXJzb3JYLCBwbG90WSArIHBsb3RIKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBQdWxzaW5nIGNvbmNlbnRyaWMgcmh5dGhtIHJpbmdzIChwdWxzZSBzcGVlZCByZWZsZWN0cyBicmFpbndhdmUgc3RhZ2UpXG4gICAgY29uc3QgcHVsc2VSYXRlID1cbiAgICAgIGFjdGl2ZVNhbXBsZS5zdGFnZSA9PT0gJ24zJyA/IDAuOSA6IGFjdGl2ZVNhbXBsZS5zdGFnZSA9PT0gJ24xbjInID8gMS41IDogMi4zO1xuICAgIGZvciAobGV0IHJJZHggPSAwOyBySWR4IDwgMzsgcklkeCsrKSB7XG4gICAgICBjb25zdCBwID0gKGVsYXBzZWRTZWMgKiBwdWxzZVJhdGUgKyBySWR4ICogMC4zMykgJSAxO1xuICAgICAgY29uc3QgcmFkaXVzID0gOCArIHAgKiAzNjtcbiAgICAgIGNvbnN0IGFscGhhID0gKDEgLSBwKSAqIDAuNTU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN1cnNvclgsIGN1cnNvclksIHJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhZ2VDb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAvLyBCcmlnaHQgY2VudGVyIG9yYlxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN1cnNvclgsIGN1cnNvclksIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IHN0YWdlQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAxMC4gTGl2ZSBFRUcgT3NjaWxsb3Njb3BlIFdhdmUgSW5zZXQgKHRvcC1yaWdodCBvZiBwbG90IGFyZWEpXG4gICAgaWYgKCFpc1RpdGxlICYmIHBsb3RXID4gMjYwICYmIHBsb3RIID4gMTI1KSB7XG4gICAgICB0aGlzLmRyYXdMaXZlRWVnSW5zZXQoY3R4LCBhY3RpdmVTYW1wbGUuc3RhZ2UsIHBsb3RYICsgcGxvdFcsIHBsb3RZLCBlbGFwc2VkU2VjLCBjb21wYWN0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdHcmlkQW5kU3RhZ2VzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHBsb3RYOiBudW1iZXIsXG4gICAgcGxvdFk6IG51bWJlcixcbiAgICBwbG90VzogbnVtYmVyLFxuICAgIHBsb3RIOiBudW1iZXIsXG4gICAgZGVwdGhUb1k6IChkOiBudW1iZXIpID0+IG51bWJlcixcbiAgICBtaW5Ub1g6IChtOiBudW1iZXIpID0+IG51bWJlcixcbiAgICBjb21wYWN0OiBib29sZWFuLFxuICAgIGlzVGl0bGU6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgLy8gU3VidGxlIHN0YWdlIGd1aWRlIHJvd3NcbiAgICBjb25zdCBzdGFnZXM6IEFycmF5PHsgbGFiZWw6IHN0cmluZzsgZGVwdGg6IG51bWJlcjsgY29sb3I6IHN0cmluZyB9PiA9IFtcbiAgICAgIHsgbGFiZWw6ICdBV0FLRScsIGRlcHRoOiAwLjI1LCBjb2xvcjogU1RBR0VfQ09MT1JTLmF3YWtlIH0sXG4gICAgICB7IGxhYmVsOiAnUkVNJywgZGVwdGg6IDEuMCwgY29sb3I6IFNUQUdFX0NPTE9SUy5yZW0gfSxcbiAgICAgIHsgbGFiZWw6ICdOMS9OMicsIGRlcHRoOiAyLjAsIGNvbG9yOiBTVEFHRV9DT0xPUlMubjFuMiB9LFxuICAgICAgeyBsYWJlbDogJ04zIERFRVAnLCBkZXB0aDogMi45LCBjb2xvcjogU1RBR0VfQ09MT1JTLm4zIH0sXG4gICAgXTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzcwMCAxMHB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyA6ICc3MDAgMTJweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuXG4gICAgc3RhZ2VzLmZvckVhY2goKHN0KSA9PiB7XG4gICAgICBjb25zdCB5ID0gZGVwdGhUb1koc3QuZGVwdGgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTMwLCAxNjUsIDI0MCwgMC4xMSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBsb3RYLCB5KTtcbiAgICAgIGN0eC5saW5lVG8ocGxvdFggKyBwbG90VywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzdC5jb2xvcjtcbiAgICAgIGN0eC5maWxsVGV4dChzdC5sYWJlbCwgcGxvdFggLSAxMCwgeSk7XG4gICAgfSk7XG5cbiAgICAvLyA5MC1taW51dGUgY3ljbGUgZGl2aWRlcnMgJiBjbG9jayB0aW1lc3RhbXBzXG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDw9IDU7IGMrKykge1xuICAgICAgY29uc3QgbSA9IE1hdGgubWluKE5JR0hUX01JTlVURVMsIGMgKiA5MCk7XG4gICAgICBjb25zdCB4ID0gbWluVG9YKG0pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTMwLCAxNjUsIDI0MCwgMC4xNCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHBsb3RZKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgcGxvdFkgKyBwbG90SCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEN5Y2xlIGxhYmVsIGFsb25nIHRvcFxuICAgICAgaWYgKGMgPCA1KSB7XG4gICAgICAgIGNvbnN0IG5leHRNID0gTWF0aC5taW4oTklHSFRfTUlOVVRFUywgKGMgKyAxKSAqIDkwKTtcbiAgICAgICAgY29uc3QgbWlkWCA9IG1pblRvWCgobSArIG5leHRNKSAqIDAuNSk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNjksIDE4NCwgMjIzLCAwLjU1KSc7XG4gICAgICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTBweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicgOiAnNzAwIDExcHggQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnO1xuICAgICAgICBjdHguZmlsbFRleHQoYENZQ0xFICR7YyArIDF9YCwgbWlkWCwgcGxvdFkgLSA5KTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xvY2sgdGltZXN0YW1wIGFsb25nIGJvdHRvbVxuICAgICAgaWYgKCFjb21wYWN0IHx8IGMgJSAyID09PSAwIHx8IGMgPT09IDUpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2OSwgMTg0LCAyMjMsIDAuNzIpJztcbiAgICAgICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzQwMCAxMHB4IFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyA6ICc0MDAgMTFweCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZic7XG4gICAgICAgIGN0eC5maWxsVGV4dChmb3JtYXROaWdodENsb2NrKG0pLCB4LCBwbG90WSArIHBsb3RIICsgMTQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1YnRsZSBsZWdlbmQgbm90ZSBmb3IgZGFzaGVkIGlkZWFsIHdhdmUgKHBsYWNlZCBjbGVhbmx5IGFib3ZlIEN5Y2xlIGxhYmVscyB3aXRob3V0IG92ZXJsYXBwaW5nKVxuICAgIGlmICghY29tcGFjdCAmJiAhaXNUaXRsZSkge1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxODAsIDIwNSwgMjU1LCAwLjU4KSc7XG4gICAgICBjdHguZm9udCA9ICc0MDAgMTFweCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFRleHQoJy0tLSBEYXNoZWQ6IEhlYWx0aHkgVGFyZ2V0ICAgXHUwMEI3ICAgVGFwIG9yIGRyYWcgd2F2ZSB0byBzY3J1YiBuaWdodCcsIHBsb3RYLCBwbG90WSAtIDI0KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWVtb3J5T3JicyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IE5pZ2h0U2ltdWxhdGlvblJlc3VsdCxcbiAgICBwbG90WDogbnVtYmVyLFxuICAgIHBsb3RXOiBudW1iZXIsXG4gICAgZGVwdGhUb1k6IChkOiBudW1iZXIpID0+IG51bWJlcixcbiAgICBlbGFwc2VkU2VjOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IG9yYiBvZiB0aGlzLm9yYnMpIHtcbiAgICAgIGNvbnN0IG54ID0gKG9yYi54ICsgZWxhcHNlZFNlYyAqIG9yYi52eCkgJSAxO1xuICAgICAgY29uc3QgaWR4ID0gTWF0aC5taW4oXG4gICAgICAgIHNpbS5zYW1wbGVzLmxlbmd0aCAtIDEsXG4gICAgICAgIE1hdGguZmxvb3IobnggKiAoc2ltLnNhbXBsZXMubGVuZ3RoIC0gMSkpXG4gICAgICApO1xuICAgICAgY29uc3Qgc2FtcGxlID0gc2ltLnNhbXBsZXNbaWR4XTtcbiAgICAgIGlmIChzYW1wbGUuc3RhZ2UgPT09ICdhd2FrZScpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB4ID0gcGxvdFggKyBueCAqIHBsb3RXO1xuICAgICAgY29uc3QgeSA9IGRlcHRoVG9ZKHNhbXBsZS5kZXB0aCkgKyBNYXRoLnNpbihlbGFwc2VkU2VjICogMiArIG9yYi5waGFzZSkgKiA5ICsgb3JiLnlPZmZzZXQgKiAwLjM1O1xuXG4gICAgICAvLyBJbiBSRU0sIG9yYnMgZ2xvdyB3YXJtIGdvbGRlbi1hbWJlciAoZW1vdGlvbmFsIGNoYXJnZSBzdHJpcHBlZCk7IGluIE4zLCBzb2Z0IHZpb2xldDsgaW4gTjIsIGN5YW5cbiAgICAgIGNvbnN0IGlzUmVtID0gc2FtcGxlLnN0YWdlID09PSAncmVtJztcbiAgICAgIGNvbnN0IGlzTjMgPSBzYW1wbGUuc3RhZ2UgPT09ICduMyc7XG4gICAgICBjb25zdCBjb2xvciA9IGlzUmVtID8gJyNGRkQzOEEnIDogaXNOMyA/ICcjQjRBN0ZGJyA6ICcjN0VFQ0UyJztcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCBpc1JlbSA/IG9yYi5zaXplICogMS4xNSA6IG9yYi5zaXplICogMC44NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gaXNSZW0gPyAwLjc1IDogMC40NTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEaWFnbm9zdGljcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IE5pZ2h0U2ltdWxhdGlvblJlc3VsdCxcbiAgICBtaW5Ub1g6IChtOiBudW1iZXIpID0+IG51bWJlcixcbiAgICBkZXB0aFRvWTogKGQ6IG51bWJlcikgPT4gbnVtYmVyLFxuICAgIGVsYXBzZWRTZWM6IG51bWJlcixcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzcwMCAxMHB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyA6ICc3MDAgMTFweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgc2ltLmRpYWdub3N0aWNzLmZvckVhY2goKGRpYWcsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgeCA9IG1pblRvWChkaWFnLm1pbnV0ZSk7XG4gICAgICBjb25zdCB5ID0gZGVwdGhUb1koZGlhZy5kZXB0aCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKGVsYXBzZWRTZWMgKiAzLjIgKyBpZHgpO1xuICAgICAgY29uc3QgYWNjZW50ID1cbiAgICAgICAgZGlhZy50b25lID09PSAncm9zZScgPyAnI0YyOEM4MicgOiBkaWFnLnRvbmUgPT09ICdhbWJlcicgPyAnI0Y1QTk2MicgOiAnI0E5OUJGRic7XG5cbiAgICAgIC8vIFB1bHNpbmcgaGFsbyByaW5nXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIDEwICsgcHVsc2UgKiA2LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBhY2NlbnQ7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjM1ICsgcHVsc2UgKiAwLjM1O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUGlsbCBiYWRnZVxuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45NDtcbiAgICAgIGNvbnN0IHRleHRXID0gY3R4Lm1lYXN1cmVUZXh0KGRpYWcubGFiZWwpLndpZHRoO1xuICAgICAgY29uc3QgcGFkWCA9IDg7XG4gICAgICBjb25zdCBib3hXID0gdGV4dFcgKyBwYWRYICogMjtcbiAgICAgIGNvbnN0IGJveEggPSAyMjtcbiAgICAgIGNvbnN0IGJveFggPSBNYXRoLm1heCh0aGlzLnBsb3RSZWN0LnggKyA0LCBNYXRoLm1pbih0aGlzLnBsb3RSZWN0LnggKyB0aGlzLnBsb3RSZWN0LncgLSBib3hXIC0gNCwgeCAtIGJveFcgKiAwLjUpKTtcbiAgICAgIGNvbnN0IGJveFkgPSBNYXRoLm1heCh0aGlzLnBsb3RSZWN0LnkgKyA0LCB5IC0gMzIpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTMsIDE5LCA0NCwgMC45KSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBhY2NlbnQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBib3hYLCBib3hZLCBib3hXLCBib3hILCA3KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoZGlhZy5sYWJlbCwgYm94WCArIGJveFcgKiAwLjUsIGJveFkgKyBib3hIICogMC41ICsgMC41KTtcbiAgICB9KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdMaXZlRWVnSW5zZXQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc3RhZ2U6IFNsZWVwU3RhZ2UsXG4gICAgcGxvdFJpZ2h0WDogbnVtYmVyLFxuICAgIHBsb3RUb3BZOiBudW1iZXIsXG4gICAgZWxhcHNlZFNlYzogbnVtYmVyLFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgYm94VyA9IGNvbXBhY3QgPyAxNjggOiAyMjg7XG4gICAgY29uc3QgYm94SCA9IGNvbXBhY3QgPyA2NCA6IDc4O1xuICAgIGNvbnN0IHggPSBwbG90UmlnaHRYIC0gYm94VyAtIDY7XG4gICAgY29uc3QgeSA9IHBsb3RUb3BZICsgNjtcbiAgICBjb25zdCBjb2xvciA9IFNUQUdFX0NPTE9SU1tzdGFnZV07XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMCwgMTUsIDM2LCAwLjg0KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gU1RBR0VfR0xPV1tzdGFnZV07XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHksIGJveFcsIGJveEgsIDEwKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEhlYWRlciB0ZXh0XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5mb250ID0gY29tcGFjdCA/ICc3MDAgMTBweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicgOiAnNzAwIDExcHggQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGNvbnN0IGNvbXBhY3RMYWJlbDogUmVjb3JkPFNsZWVwU3RhZ2UsIHN0cmluZz4gPSB7XG4gICAgICBhd2FrZTogJ0VFRyBcdTAwQjcgQmV0YSBBd2FrZScsXG4gICAgICBuMW4yOiAnRUVHIFx1MDBCNyBUaGV0YSBTcGluZGxlcycsXG4gICAgICBuMzogJ0VFRyBcdTAwQjcgU2xvdyBEZWx0YScsXG4gICAgICByZW06ICdFRUcgXHUwMEI3IFJFTSBEcmVhbWluZycsXG4gICAgfTtcbiAgICBjb25zdCBoZWFkZXJUZXh0ID0gY29tcGFjdCA/IGNvbXBhY3RMYWJlbFtzdGFnZV0gOiBgTElWRSBFRUcgXHUwMEI3ICR7U1RBR0VfRlJFUV9MQUJFTFtzdGFnZV19YDtcbiAgICBjdHguZmlsbFRleHQoaGVhZGVyVGV4dCwgeCArIDEwLCB5ICsgNyk7XG5cbiAgICAvLyBMaXZlIHNjcm9sbGluZyBFRUcgb3NjaWxsb3Njb3BlIHRyYWNlXG4gICAgY29uc3QgdHJhY2VYID0geCArIDEwO1xuICAgIGNvbnN0IHRyYWNlVyA9IGJveFcgLSAyMDtcbiAgICBjb25zdCB0cmFjZU1pZFkgPSB5ICsgYm94SCAqIDAuNjQ7XG4gICAgY29uc3QgdHJhY2VBbXAgPSBjb21wYWN0ID8gMTQgOiAxODtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzdGVwcyA9IDY0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IGZyYWMgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBzeCA9IHRyYWNlWCArIGZyYWMgKiB0cmFjZVc7XG4gICAgICBjb25zdCBzYW1wbGVUID0gZWxhcHNlZFNlYyAqIDEuMzUgKyBmcmFjICogMy4yO1xuICAgICAgY29uc3Qgc3kgPSB0cmFjZU1pZFkgLSBzYW1wbGVFZWdXYXZlKHN0YWdlLCBzYW1wbGVUKSAqIHRyYWNlQW1wO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oc3gsIHN5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhzeCwgc3kpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBTVEFHRV9HTE9XW3N0YWdlXTtcbiAgICBjdHgubGluZVdpZHRoID0gNC41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByKTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByLCB5KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFN0YWdlRGlzcGxheU5hbWUoc3RhZ2U6IFNsZWVwU3RhZ2UpOiBzdHJpbmcge1xuICBzd2l0Y2ggKHN0YWdlKSB7XG4gICAgY2FzZSAnYXdha2UnOlxuICAgICAgcmV0dXJuICdBd2FrZSc7XG4gICAgY2FzZSAncmVtJzpcbiAgICAgIHJldHVybiAnUkVNIERyZWFtaW5nJztcbiAgICBjYXNlICduMW4yJzpcbiAgICAgIHJldHVybiAnTjEvTjIgTGlnaHQnO1xuICAgIGNhc2UgJ24zJzpcbiAgICAgIHJldHVybiAnTjMgRGVlcCBEZWx0YSc7XG4gIH1cbn1cblxuZXhwb3J0IHsgZGVwdGhUb1N0YWdlIH07XG4iLCAiaW1wb3J0IHtcbiAgQ0FTRVMsXG4gIEdMT1NTQVJZX0VOVFJJRVMsXG4gIElOVEVSVkVOVElPTlMsXG4gIFRVVE9SSUFMX1NURVBTLFxufSBmcm9tICcuL2RhdGEvc2xlZXBEYXRhJztcbmltcG9ydCB7IGdldFN0YWdlRGlzcGxheU5hbWUgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IGZvcm1hdE5pZ2h0Q2xvY2ssIGdldEN5Y2xlTnVtYmVyIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7XG4gIENhc2VEZWZpbml0aW9uLFxuICBDb25jZXB0RXhwbGFuYXRpb24sXG4gIEludGVydmVudGlvbklkLFxuICBJbnRlcnZlbnRpb25TdGF0ZSxcbiAgTmlnaHRTaW11bGF0aW9uUmVzdWx0LFxuICBTbGVlcFN0YWdlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRMYWI6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0Q2FzZTogKGNhc2VJZDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkNoYW5nZUludGVydmVudGlvbjogKGlkOiBJbnRlcnZlbnRpb25JZCwgdmFsdWU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVQbGF5OiAoKSA9PiB2b2lkO1xuICBvbkN5Y2xlU3BlZWQ6ICgpID0+IHZvaWQ7XG4gIG9uVmVyaWZ5TmlnaHQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbE5leHQ6ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5CcmllZjogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlVJIHtcbiAgcHJpdmF0ZSBjYjogVUlDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBodWRSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb290JykhO1xuICBwcml2YXRlIGh1ZFRvcGJhciA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5odWQtdG9wYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQm90dG9tRG9jayA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5odWQtYm90dG9tLWRvY2snKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZENhc2VUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNhc2UtdGFnJykhO1xuICBwcml2YXRlIGh1ZENhc2VOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jYXNlLW5hbWUnKSE7XG5cbiAgcHJpdmF0ZSB2YWxSZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1yZXN0b3JhdGl2aXR5JykhO1xuICBwcml2YXRlIGJhclJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXJlc3RvcmF0aXZpdHknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0Z3RSZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RndC1yZXN0b3JhdGl2aXR5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJSZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLXJlc3RvcmF0aXZpdHknKSE7XG5cbiAgcHJpdmF0ZSB2YWxNZW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW1lbW9yeScpITtcbiAgcHJpdmF0ZSBiYXJNZW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLW1lbW9yeScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRndE1lbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0Z3QtbWVtb3J5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJNZW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItbWVtb3J5JykhO1xuXG4gIHByaXZhdGUgdmFsRW1vID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1lbW90aW9uJykhO1xuICBwcml2YXRlIGJhckVtbyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItZW1vdGlvbicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRndEVtbyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0Z3QtZW1vdGlvbicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldGVyRW1vID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLWVtb3Rpb24nKSE7XG5cbiAgcHJpdmF0ZSBidG5QbGF5UGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktcGF1c2UnKSE7XG4gIHByaXZhdGUgYnRuU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwZWVkJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG4gIHByaXZhdGUgaHVkQ2xvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW5pZ2h0LWNsb2NrJykhO1xuICBwcml2YXRlIGh1ZFN0YWdlQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWdlLWJhZGdlJykhO1xuICBwcml2YXRlIGh1ZERpYWdTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kaWFnLXN1bW1hcnknKSE7XG4gIHByaXZhdGUgaW50ZXJ2ZW50aW9uc0RlY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW50ZXJ2ZW50aW9ucy1kZWNrJykhO1xuXG4gIHByaXZhdGUgdHV0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhbm5lcicpITtcbiAgcHJpdmF0ZSB0dXRTdGVwQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtYmFkZ2UnKSE7XG4gIHByaXZhdGUgdHV0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXRpdGxlJykhO1xuICBwcml2YXRlIHR1dEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LWJvZHknKSE7XG4gIHByaXZhdGUgdHV0RG90cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtZG90cycpITtcbiAgcHJpdmF0ZSBidG5UdXROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtbmV4dCcpITtcblxuICBwcml2YXRlIG1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSE7XG4gIHByaXZhdGUgbW9kYWxUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGFnJykhO1xuICBwcml2YXRlIG1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgbW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSE7XG4gIHByaXZhdGUgbW9kYWxBY3Rpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWFjdGlvbnMnKSE7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeUJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWJhY2tkcm9wJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtbGFiJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblN0YXJ0TGFiKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1nbG9zc2FyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktZG9uZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kYWwtY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNhc2UtYnJpZWYnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uT3BlbkJyaWVmKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5QbGF5UGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlUGxheSgpKTtcbiAgICB0aGlzLmJ0blNwZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkN5Y2xlU3BlZWQoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12ZXJpZnktbmlnaHQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVmVyaWZ5TmlnaHQoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0blR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVHV0b3JpYWxOZXh0KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LXNraXAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVHV0b3JpYWxTa2lwKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZENhc2VQaWNrZXIob25PcGVuUGlja2VyOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jYXNlLXBpY2tlcicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9uT3BlblBpY2tlcik7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKHNob3c6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvdyk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNob3cpO1xuICB9XG5cbiAgcHVibGljIGdldEh1ZEluc2V0cygpOiB7IHRvcDogbnVtYmVyOyBib3R0b206IG51bWJlciB9IHtcbiAgICBjb25zdCB0b3BSZWN0ID0gdGhpcy5odWRUb3BiYXIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgYm90UmVjdCA9IHRoaXMuaHVkQm90dG9tRG9jay5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICByZXR1cm4ge1xuICAgICAgdG9wOiB0b3BSZWN0LmhlaWdodCA+IDAgPyB0b3BSZWN0LmJvdHRvbSA6IDc0LFxuICAgICAgYm90dG9tOiBib3RSZWN0LmhlaWdodCA+IDAgPyB3aW5kb3cuaW5uZXJIZWlnaHQgLSBib3RSZWN0LnRvcCA6IDE2NSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZU11dGVJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLmlubmVySFRNTCA9IG11dGVkXG4gICAgICA/ICc8c3ZnIHdpZHRoPVwiMThcIiBoZWlnaHQ9XCIxOFwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIj48cG9seWdvbiBwb2ludHM9XCIxMSA1IDYgOSAyIDkgMiAxNSA2IDE1IDExIDE5IDExIDVcIj48L3BvbHlnb24+PGxpbmUgeDE9XCIyM1wiIHkxPVwiOVwiIHgyPVwiMTdcIiB5Mj1cIjE1XCI+PC9saW5lPjxsaW5lIHgxPVwiMTdcIiB5MT1cIjlcIiB4Mj1cIjIzXCIgeTI9XCIxNVwiPjwvbGluZT48L3N2Zz4nXG4gICAgICA6ICc8c3ZnIHdpZHRoPVwiMThcIiBoZWlnaHQ9XCIxOFwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIj48cG9seWdvbiBwb2ludHM9XCIxMSA1IDYgOSAyIDkgMiAxNSA2IDE1IDExIDE5IDExIDVcIj48L3BvbHlnb24+PHBhdGggZD1cIk0xNS41NCA4LjQ2YTUgNSAwIDAgMSAwIDcuMDdcIj48L3BhdGg+PHBhdGggZD1cIk0xOS4wNyA0LjkzYTEwIDEwIDAgMCAxIDAgMTQuMTRcIj48L3BhdGg+PC9zdmc+JztcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVQbGF5YmFja0NvbnRyb2xzKHBsYXlpbmc6IGJvb2xlYW4sIHNwZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blBsYXlQYXVzZS50ZXh0Q29udGVudCA9IHBsYXlpbmcgPyAnUGF1c2UnIDogJ1BsYXknO1xuICAgIHRoaXMuYnRuU3BlZWQudGV4dENvbnRlbnQgPSBgJHtzcGVlZH14YDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVMaXZlVGltZShtaW51dGU6IG51bWJlciwgc3RhZ2U6IFNsZWVwU3RhZ2UpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZENsb2NrLnRleHRDb250ZW50ID0gYCR7Zm9ybWF0TmlnaHRDbG9jayhtaW51dGUpfSBcdTAwQjcgQ3ljbGUgJHtnZXRDeWNsZU51bWJlcihtaW51dGUpfWA7XG4gICAgdGhpcy5odWRTdGFnZUJhZGdlLnRleHRDb250ZW50ID0gZ2V0U3RhZ2VEaXNwbGF5TmFtZShzdGFnZSk7XG4gICAgdGhpcy5odWRTdGFnZUJhZGdlLmNsYXNzTmFtZSA9IGBsaXZlLXN0YWdlLWJhZGdlIHN0YWdlLSR7c3RhZ2V9YDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVDYXNlSGVhZGVyKGFjdGl2ZUNhc2U6IENhc2VEZWZpbml0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5odWRDYXNlVGFnLnRleHRDb250ZW50ID0gYWN0aXZlQ2FzZS5jb2RlO1xuICAgIHRoaXMuaHVkQ2FzZU5hbWUudGV4dENvbnRlbnQgPSBhY3RpdmVDYXNlLnJvbGVMYWJlbDtcbiAgICB0aGlzLnRndFJlc3Quc3R5bGUubGVmdCA9IGAke2FjdGl2ZUNhc2UudGFyZ2V0cy5yZXN0b3JhdGl2aXR5fSVgO1xuICAgIHRoaXMudGd0TWVtLnN0eWxlLmxlZnQgPSBgJHthY3RpdmVDYXNlLnRhcmdldHMubWVtb3J5fSVgO1xuICAgIHRoaXMudGd0RW1vLnN0eWxlLmxlZnQgPSBgJHthY3RpdmVDYXNlLnRhcmdldHMuZW1vdGlvbn0lYDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVNZXRyaWNzKHNpbTogTmlnaHRTaW11bGF0aW9uUmVzdWx0LCBhY3RpdmVDYXNlOiBDYXNlRGVmaW5pdGlvbik6IHZvaWQge1xuICAgIHRoaXMudmFsUmVzdC50ZXh0Q29udGVudCA9IGAke3NpbS5yZXN0b3JhdGl2aXR5fSVgO1xuICAgIHRoaXMuYmFyUmVzdC5zdHlsZS53aWR0aCA9IGAke3NpbS5yZXN0b3JhdGl2aXR5fSVgO1xuICAgIHRoaXMubWV0ZXJSZXN0LmNsYXNzTGlzdC50b2dnbGUoJ21ldCcsIHNpbS5yZXN0b3JhdGl2aXR5ID49IGFjdGl2ZUNhc2UudGFyZ2V0cy5yZXN0b3JhdGl2aXR5KTtcblxuICAgIHRoaXMudmFsTWVtLnRleHRDb250ZW50ID0gYCR7c2ltLm1lbW9yeX0lYDtcbiAgICB0aGlzLmJhck1lbS5zdHlsZS53aWR0aCA9IGAke3NpbS5tZW1vcnl9JWA7XG4gICAgdGhpcy5tZXRlck1lbS5jbGFzc0xpc3QudG9nZ2xlKCdtZXQnLCBzaW0ubWVtb3J5ID49IGFjdGl2ZUNhc2UudGFyZ2V0cy5tZW1vcnkpO1xuXG4gICAgdGhpcy52YWxFbW8udGV4dENvbnRlbnQgPSBgJHtzaW0uZW1vdGlvbn0lYDtcbiAgICB0aGlzLmJhckVtby5zdHlsZS53aWR0aCA9IGAke3NpbS5lbW90aW9ufSVgO1xuICAgIHRoaXMubWV0ZXJFbW8uY2xhc3NMaXN0LnRvZ2dsZSgnbWV0Jywgc2ltLmVtb3Rpb24gPj0gYWN0aXZlQ2FzZS50YXJnZXRzLmVtb3Rpb24pO1xuXG4gICAgY29uc3QgYWxsTWV0ID1cbiAgICAgIHNpbS5yZXN0b3JhdGl2aXR5ID49IGFjdGl2ZUNhc2UudGFyZ2V0cy5yZXN0b3JhdGl2aXR5ICYmXG4gICAgICBzaW0ubWVtb3J5ID49IGFjdGl2ZUNhc2UudGFyZ2V0cy5tZW1vcnkgJiZcbiAgICAgIHNpbS5lbW90aW9uID49IGFjdGl2ZUNhc2UudGFyZ2V0cy5lbW90aW9uO1xuXG4gICAgdGhpcy5odWREaWFnU3VtbWFyeS50ZXh0Q29udGVudCA9IGFsbE1ldFxuICAgICAgPyAnVGFyZ2V0cyBtZXQhIENsaWNrIFZlcmlmeSBOaWdodCdcbiAgICAgIDogc2ltLnByaW1hcnlJc3N1ZTtcbiAgICB0aGlzLmh1ZERpYWdTdW1tYXJ5LmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5JywgYWxsTWV0KTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJJbnRlcnZlbnRpb25zKFxuICAgIGFjdGl2ZUNhc2U6IENhc2VEZWZpbml0aW9uLFxuICAgIHZhbHVlczogSW50ZXJ2ZW50aW9uU3RhdGUsXG4gICAgaGlnaGxpZ2h0VG9vbD86IEludGVydmVudGlvbklkXG4gICk6IHZvaWQge1xuICAgIHRoaXMuaW50ZXJ2ZW50aW9uc0RlY2suaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IHRvb2xJZCBvZiBhY3RpdmVDYXNlLnVubG9ja2VkVG9vbHMpIHtcbiAgICAgIGNvbnN0IGNmZyA9IElOVEVSVkVOVElPTlNbdG9vbElkXTtcbiAgICAgIGNvbnN0IGN1cnJlbnRWYWwgPSB2YWx1ZXNbdG9vbElkXTtcbiAgICAgIGNvbnN0IGN1cnJlbnRTdGVwID0gY2ZnLnN0ZXBzW2N1cnJlbnRWYWxdO1xuXG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBpbnRlcnZlbnRpb24tY2FyZCR7aGlnaGxpZ2h0VG9vbCA9PT0gdG9vbElkID8gJyBoaWdobGlnaHRlZCcgOiAnJ31gO1xuXG4gICAgICBjb25zdCBoZWFkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBoZWFkLmNsYXNzTmFtZSA9ICdpbnRlcnZlbnRpb24taGVhZCc7XG5cbiAgICAgIGNvbnN0IG5hbWUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBuYW1lLmNsYXNzTmFtZSA9ICdpbnRlcnZlbnRpb24tbmFtZSc7XG4gICAgICBuYW1lLnRleHRDb250ZW50ID0gY2ZnLm5hbWU7XG5cbiAgICAgIGNvbnN0IHN0YXR1cyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHN0YXR1cy5jbGFzc05hbWUgPSBgaW50ZXJ2ZW50aW9uLXN0YXR1cyR7Y3VycmVudFZhbCA8PSAxID8gJyB3YXJuJyA6ICcnfWA7XG4gICAgICBzdGF0dXMudGV4dENvbnRlbnQgPSBjdXJyZW50VmFsID49IDIgPyAnSGVhbHRoeScgOiAnRGlzcnVwdGluZyc7XG5cbiAgICAgIGhlYWQuYXBwZW5kKG5hbWUsIHN0YXR1cyk7XG5cbiAgICAgIGNvbnN0IGJ0blJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYnRuUm93LmNsYXNzTmFtZSA9ICdzdGVwLWJ1dHRvbnMnO1xuXG4gICAgICBmb3IgKGNvbnN0IHN0ZXAgb2YgY2ZnLnN0ZXBzKSB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gYHN0ZXAtYnRuJHtzdGVwLnZhbHVlID09PSBjdXJyZW50VmFsID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgICAgYnRuLnRleHRDb250ZW50ID0gc3RlcC5zaG9ydExhYmVsO1xuICAgICAgICBidG4udGl0bGUgPSBzdGVwLmRldGFpbDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuY2Iub25DaGFuZ2VJbnRlcnZlbnRpb24odG9vbElkLCBzdGVwLnZhbHVlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGJ0blJvdy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuXG4gICAgICBjYXJkLmFwcGVuZChoZWFkLCBidG5Sb3cpO1xuICAgICAgdGhpcy5pbnRlcnZlbnRpb25zRGVjay5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVHV0b3JpYWwoYWN0aXZlOiBib29sZWFuLCBzdGVwSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghYWN0aXZlIHx8IHN0ZXBJbmRleCA8IDAgfHwgc3RlcEluZGV4ID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy50dXRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3N0ZXBJbmRleF07XG4gICAgdGhpcy50dXRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRTdGVwQmFkZ2UudGV4dENvbnRlbnQgPSBgR1VJREVEIExBQiBUT1VSICR7c3RlcEluZGV4ICsgMX0vJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLnR1dFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnR1dEJvZHkudGV4dENvbnRlbnQgPSBzdGVwLmJvZHk7XG4gICAgdGhpcy5idG5UdXROZXh0LnRleHRDb250ZW50ID1cbiAgICAgIHN0ZXBJbmRleCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdHb3QgSXQnIDogJ05leHQnO1xuXG4gICAgdGhpcy50dXREb3RzLmlubmVySFRNTCA9ICcnO1xuICAgIFRVVE9SSUFMX1NURVBTLmZvckVhY2goKF8sIGlkeCkgPT4ge1xuICAgICAgY29uc3QgZG90ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgZG90LmNsYXNzTmFtZSA9IGB0dXQtZG90JHtpZHggPT09IHN0ZXBJbmRleCA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICB0aGlzLnR1dERvdHMuYXBwZW5kQ2hpbGQoZG90KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuQ29uY2VwdE1vZGFsKGNvbmNlcHQ6IENvbmNlcHRFeHBsYW5hdGlvbiwgb25Eb25lPzogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxUYWcudGV4dENvbnRlbnQgPSBjb25jZXB0LnRhZztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBjb25jZXB0LnRpdGxlO1xuICAgIHRoaXMubW9kYWxCb2R5LmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3QgcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3AnKTtcbiAgICBwLnRleHRDb250ZW50ID0gY29uY2VwdC5zdW1tYXJ5O1xuICAgIHRoaXMubW9kYWxCb2R5LmFwcGVuZENoaWxkKHApO1xuXG4gICAgY29uc3QgdWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCd1bCcpO1xuICAgIHVsLnN0eWxlLnBhZGRpbmdMZWZ0ID0gJzIwcHgnO1xuICAgIHVsLnN0eWxlLmRpc3BsYXkgPSAnZmxleCc7XG4gICAgdWwuc3R5bGUuZmxleERpcmVjdGlvbiA9ICdjb2x1bW4nO1xuICAgIHVsLnN0eWxlLmdhcCA9ICc2cHgnO1xuICAgIGZvciAoY29uc3QgYiBvZiBjb25jZXB0LmJ1bGxldHMpIHtcbiAgICAgIGNvbnN0IGxpID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbGknKTtcbiAgICAgIGxpLnRleHRDb250ZW50ID0gYjtcbiAgICAgIHVsLmFwcGVuZENoaWxkKGxpKTtcbiAgICB9XG4gICAgdGhpcy5tb2RhbEJvZHkuYXBwZW5kQ2hpbGQodWwpO1xuXG4gICAgY29uc3QgY2FsbG91dCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGNhbGxvdXQuY2xhc3NOYW1lID0gYGluZm8tY2FsbG91dCAke2NvbmNlcHQuY2FsbG91dFRvbmV9YDtcbiAgICBjYWxsb3V0LnRleHRDb250ZW50ID0gY29uY2VwdC5jYWxsb3V0O1xuICAgIHRoaXMubW9kYWxCb2R5LmFwcGVuZENoaWxkKGNhbGxvdXQpO1xuXG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBidG4uY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICBidG4udGV4dENvbnRlbnQgPSAnQ29udGludWUgdG8gTGFiJztcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIG9uRG9uZT8uKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuYXBwZW5kQ2hpbGQoYnRuKTtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuUGF0aWVudEJyaWVmKGFjdGl2ZUNhc2U6IENhc2VEZWZpbml0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbFRhZy50ZXh0Q29udGVudCA9IGAke2FjdGl2ZUNhc2UuY29kZX0gXHUwMEI3IFBBVElFTlQgQ0hBUlRgO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGFjdGl2ZUNhc2UucGF0aWVudE5hbWU7XG4gICAgdGhpcy5tb2RhbEJvZHkuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjb25zdCBzdG9yeVAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgc3RvcnlQLnRleHRDb250ZW50ID0gYWN0aXZlQ2FzZS5zdG9yeTtcbiAgICB0aGlzLm1vZGFsQm9keS5hcHBlbmRDaGlsZChzdG9yeVApO1xuXG4gICAgY29uc3Qgc3ltID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgc3ltLmNsYXNzTmFtZSA9ICdpbmZvLWNhbGxvdXQgYW1iZXInO1xuICAgIHN5bS50ZXh0Q29udGVudCA9IGFjdGl2ZUNhc2Uuc3ltcHRvbU5vdGU7XG4gICAgdGhpcy5tb2RhbEJvZHkuYXBwZW5kQ2hpbGQoc3ltKTtcblxuICAgIGNvbnN0IGdvYWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBnb2FsLmNsYXNzTmFtZSA9ICdpbmZvLWNhbGxvdXQgY3lhbic7XG4gICAgZ29hbC50ZXh0Q29udGVudCA9IGBUYXJnZXQgR29hbHM6IFJlc3RvcmF0aXZpdHkgXHUyMjY1ICR7YWN0aXZlQ2FzZS50YXJnZXRzLnJlc3RvcmF0aXZpdHl9JSwgTWVtb3J5IFx1MjI2NSAke2FjdGl2ZUNhc2UudGFyZ2V0cy5tZW1vcnl9JSwgRW1vdGlvbmFsIFJlc2V0IFx1MjI2NSAke2FjdGl2ZUNhc2UudGFyZ2V0cy5lbW90aW9ufSUuYDtcbiAgICB0aGlzLm1vZGFsQm9keS5hcHBlbmRDaGlsZChnb2FsKTtcblxuICAgIHRoaXMubW9kYWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgYnRuLmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSc7XG4gICAgYnRuLnRleHRDb250ZW50ID0gJ1Jlc3VtZSBBbmFseXNpcyc7XG4gICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCkpO1xuICAgIHRoaXMubW9kYWxBY3Rpb25zLmFwcGVuZENoaWxkKGJ0bik7XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgb3BlbkNhc2VQaWNrZXJNb2RhbChcbiAgICBjdXJyZW50Q2FzZUlkOiBudW1iZXIsXG4gICAgaGlnaGVzdFVubG9ja2VkOiBudW1iZXIsXG4gICAgY29tcGxldGVkQ2FzZXM6IG51bWJlcltdLFxuICAgIG9uUGljazogKGNhc2VJZDogbnVtYmVyKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxUYWcudGV4dENvbnRlbnQgPSAnU0xFRVAgUkVTRUFSQ0ggQ0FTRVMnO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9ICdTZWxlY3QgUGF0aWVudCBDYXNlJztcbiAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IGxpc3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBsaXN0LmNsYXNzTmFtZSA9ICdjYXNlLWxpc3QnO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIENBU0VTKSB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGMuaWQgPD0gaGlnaGVzdFVubG9ja2VkO1xuICAgICAgY29uc3QgZG9uZSA9IGNvbXBsZXRlZENhc2VzLmluY2x1ZGVzKGMuaWQpO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBjYXNlLW9wdGlvbiR7Yy5pZCA9PT0gY3VycmVudENhc2VJZCA/ICcgY3VycmVudCcgOiAnJ31gO1xuICAgICAgYnRuLmRpc2FibGVkID0gIXVubG9ja2VkO1xuXG4gICAgICBjb25zdCBsZWZ0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjb25zdCB0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0LmNsYXNzTmFtZSA9ICdjYXNlLW9wdC10aXRsZSc7XG4gICAgICB0LnRleHRDb250ZW50ID0gYCR7Yy5jb2RlfTogJHtjLnNob3J0VGl0bGV9YDtcbiAgICAgIGNvbnN0IHN1YiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc3ViLmNsYXNzTmFtZSA9ICdjYXNlLW9wdC1zdWInO1xuICAgICAgc3ViLnRleHRDb250ZW50ID0gYy5wYXRpZW50TmFtZTtcbiAgICAgIGxlZnQuYXBwZW5kKHQsIHN1Yik7XG5cbiAgICAgIGNvbnN0IGJhZGdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgYmFkZ2UuY2xhc3NOYW1lID0gYGNhc2Utb3B0LWJhZGdlICR7ZG9uZSA/ICdiYWRnZS1kb25lJyA6IHVubG9ja2VkID8gJ2JhZGdlLW9wZW4nIDogJ2JhZGdlLWxvY2tlZCd9YDtcbiAgICAgIGJhZGdlLnRleHRDb250ZW50ID0gZG9uZSA/ICdSZXN0b3JlZCcgOiB1bmxvY2tlZCA/ICdBY3RpdmUnIDogJ0xvY2tlZCc7XG5cbiAgICAgIGJ0bi5hcHBlbmQobGVmdCwgYmFkZ2UpO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgb25QaWNrKGMuaWQpO1xuICAgICAgfSk7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbEJvZHkuYXBwZW5kQ2hpbGQobGlzdCk7XG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgY2xvc2VCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBjbG9zZUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgY2xvc2VCdG4uY2xhc3NOYW1lID0gJ2J0bi1zZWNvbmRhcnknO1xuICAgIGNsb3NlQnRuLnRleHRDb250ZW50ID0gJ0Nsb3NlJztcbiAgICBjbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpKTtcbiAgICB0aGlzLm1vZGFsQWN0aW9ucy5hcHBlbmRDaGlsZChjbG9zZUJ0bik7XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgb3BlblZlcmlmaWNhdGlvbk1vZGFsKFxuICAgIHBhc3NlZDogYm9vbGVhbixcbiAgICBhY3RpdmVDYXNlOiBDYXNlRGVmaW5pdGlvbixcbiAgICBzaW06IE5pZ2h0U2ltdWxhdGlvblJlc3VsdCxcbiAgICBoYXNOZXh0Q2FzZTogYm9vbGVhbixcbiAgICBvbk5leHRDYXNlOiAoKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxUYWcudGV4dENvbnRlbnQgPSBwYXNzZWQgPyAnU0xFRVAgQVJDSElURUNUVVJFIFJFU1RPUkVEJyA6ICdESUFHTk9TSVMgSU4gUFJPR1JFU1MnO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IHBhc3NlZFxuICAgICAgPyBgJHthY3RpdmVDYXNlLnBhdGllbnROYW1lfSBcdTIwMTQgUmVzdG9yZWQhYFxuICAgICAgOiAnQWxtb3N0IFRoZXJlIFx1MjAxNCBLZWVwIFR1bmluZyc7XG4gICAgdGhpcy5tb2RhbEJvZHkuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgZ3JpZC5jbGFzc05hbWUgPSAnc3VtbWFyeS1ncmlkJztcbiAgICBjb25zdCBzdGF0cyA9IFtcbiAgICAgIHsgbGJsOiAnUmVzdG9yYXRpdml0eScsIHZhbDogYCR7c2ltLnJlc3RvcmF0aXZpdHl9JWAsIG9rOiBzaW0ucmVzdG9yYXRpdml0eSA+PSBhY3RpdmVDYXNlLnRhcmdldHMucmVzdG9yYXRpdml0eSB9LFxuICAgICAgeyBsYmw6ICdNZW1vcnknLCB2YWw6IGAke3NpbS5tZW1vcnl9JWAsIG9rOiBzaW0ubWVtb3J5ID49IGFjdGl2ZUNhc2UudGFyZ2V0cy5tZW1vcnkgfSxcbiAgICAgIHsgbGJsOiAnRW1vdGlvbiBSZXNldCcsIHZhbDogYCR7c2ltLmVtb3Rpb259JWAsIG9rOiBzaW0uZW1vdGlvbiA+PSBhY3RpdmVDYXNlLnRhcmdldHMuZW1vdGlvbiB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBzIG9mIHN0YXRzKSB7XG4gICAgICBjb25zdCBib3ggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGJveC5jbGFzc05hbWUgPSAnc3VtbWFyeS1zdGF0JztcbiAgICAgIGNvbnN0IHYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHYuY2xhc3NOYW1lID0gJ3N1bW1hcnktc3RhdC12YWwnO1xuICAgICAgdi5zdHlsZS5jb2xvciA9IHMub2sgPyAnIzVFRUFENCcgOiAnI0Y1QTk2Mic7XG4gICAgICB2LnRleHRDb250ZW50ID0gcy52YWw7XG4gICAgICBjb25zdCBsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBsLmNsYXNzTmFtZSA9ICdzdW1tYXJ5LXN0YXQtbGJsJztcbiAgICAgIGwudGV4dENvbnRlbnQgPSBzLmxibDtcbiAgICAgIGJveC5hcHBlbmQodiwgbCk7XG4gICAgICBncmlkLmFwcGVuZENoaWxkKGJveCk7XG4gICAgfVxuICAgIHRoaXMubW9kYWxCb2R5LmFwcGVuZENoaWxkKGdyaWQpO1xuXG4gICAgY29uc3Qgbm90ZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIG5vdGUuY2xhc3NOYW1lID0gYGluZm8tY2FsbG91dCAke3Bhc3NlZCA/ICdjeWFuJyA6ICdhbWJlcid9YDtcbiAgICBub3RlLnRleHRDb250ZW50ID0gcGFzc2VkXG4gICAgICA/IGFjdGl2ZUNhc2Uuc3VjY2Vzc1Rha2Vhd2F5XG4gICAgICA6IGBDdXJyZW50IGJvdHRsZW5lY2s6ICR7c2ltLnByaW1hcnlJc3N1ZX0uIEFkanVzdCB0aGUgaGlnaGxpZ2h0ZWQgc2xlZXAgaHlnaWVuZSBoYWJpdHMgYmVsb3cgdW50aWwgYWxsIHRocmVlIG1ldGVycyBjcm9zcyB0aGVpciB3aGl0ZSB0YXJnZXQgbGluZXMhYDtcbiAgICB0aGlzLm1vZGFsQm9keS5hcHBlbmRDaGlsZChub3RlKTtcblxuICAgIHRoaXMubW9kYWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGlmIChwYXNzZWQgJiYgaGFzTmV4dENhc2UpIHtcbiAgICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIG5leHRCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgbmV4dEJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9ICdOZXh0IFBhdGllbnQgQ2FzZSc7XG4gICAgICBuZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgb25OZXh0Q2FzZSgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLm1vZGFsQWN0aW9ucy5hcHBlbmRDaGlsZChuZXh0QnRuKTtcbiAgICB9IGVsc2UgaWYgKHBhc3NlZCAmJiAhaGFzTmV4dENhc2UpIHtcbiAgICAgIGNvbnN0IHJlcGxheUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgcmVwbGF5QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIHJlcGxheUJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgICAgcmVwbGF5QnRuLnRleHRDb250ZW50ID0gJ0V4cGxvcmUgTGFiIEZyZWVseSc7XG4gICAgICByZXBsYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlTW9kYWwoKSk7XG4gICAgICB0aGlzLm1vZGFsQWN0aW9ucy5hcHBlbmRDaGlsZChyZXBsYXlCdG4pO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBiYWNrQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBiYWNrQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJhY2tCdG4uY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICAgIGJhY2tCdG4udGV4dENvbnRlbnQgPSAnS2VlcCBUdW5pbmcnO1xuICAgICAgYmFja0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpKTtcbiAgICAgIHRoaXMubW9kYWxBY3Rpb25zLmFwcGVuZENoaWxkKGJhY2tCdG4pO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBHTE9TU0FSWV9FTlRSSUVTKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcblxuICAgICAgY29uc3QgdGVybSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGVybS5jbGFzc05hbWUgPSAnZ2xvc3NhcnktdGVybSc7XG4gICAgICB0ZXJtLnRleHRDb250ZW50ID0gaXRlbS50ZXJtO1xuXG4gICAgICBjb25zdCB0YWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB0YWcuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LXRhZyc7XG4gICAgICB0YWcudGV4dENvbnRlbnQgPSBpdGVtLnRhZztcbiAgICAgIHRlcm0uYXBwZW5kQ2hpbGQodGFnKTtcblxuICAgICAgY29uc3QgZGVmID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgICAgZGVmLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1kZWYnO1xuICAgICAgZGVmLnRleHRDb250ZW50ID0gaXRlbS5kZWZpbml0aW9uO1xuXG4gICAgICBjYXJkLmFwcGVuZCh0ZXJtLCBkZWYpO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7XG4gIGxvYWRTdGF0ZSxcbiAgcmVnaXN0ZXJBdXRvU2F2ZSxcbiAgc2F2ZVN0YXRlLFxufSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENBU0VTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZGF0YS9zbGVlcERhdGEnO1xuaW1wb3J0IHsgT3NjaWxsb3Njb3BlUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IE5JR0hUX01JTlVURVMsIHNpbXVsYXRlTmlnaHQgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHtcbiAgQ2FzZURlZmluaXRpb24sXG4gIEludGVydmVudGlvbklkLFxuICBJbnRlcnZlbnRpb25TdGF0ZSxcbiAgTmlnaHRTaW11bGF0aW9uUmVzdWx0LFxuICBTYXZlRGF0YSxcbiAgU2xlZXBTdGFnZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBMYWJVSSB9IGZyb20gJy4vdWknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjaXJjYWRpYW5fd2F2ZV9sYWJfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoZXN0VW5sb2NrZWRDYXNlOiAxLFxuICBjb21wbGV0ZWRDYXNlczogW10sXG4gIGJlc3RTY29yZXM6IHt9LFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gIHNlZW5Db25jZXB0czogW10sXG59O1xuXG5jb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgYmdtVm9sdW1lOiAwLjM0LFxuICBzZnhWb2x1bWU6IDAuNDgsXG4gIG11dGVTdG9yYWdlS2V5OiAnY2lyY2FkaWFuX3dhdmVfbGFiX211dGVkJyxcbiAgZGVmYXVsdFNmeE1pbkdhcE1zOiA2MCxcbn0pO1xuXG5sZXQgYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xubGV0IGF1ZGlvTG9hZGluZ1N0YXJ0ZWQgPSBmYWxzZTtcbmxldCBhdWRpb1JlYWR5ID0gZmFsc2U7XG5cbmFzeW5jIGZ1bmN0aW9uIGluaXRBdWRpb09uR2VzdHVyZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKCFhdWRpb1VubG9ja2VkKSB7XG4gICAgYXVkaW9VbmxvY2tlZCA9IHRydWU7XG4gICAgYXdhaXQgYXVkaW8udW5sb2NrKCk7XG4gIH1cbiAgaWYgKCFhdWRpb0xvYWRpbmdTdGFydGVkKSB7XG4gICAgYXVkaW9Mb2FkaW5nU3RhcnRlZCA9IHRydWU7XG4gICAgYXdhaXQgYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYW1iaWVudF9zbGVlcF9sYWIubXAzJyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgc2xpZGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9zbGlkZXIud2F2JyxcbiAgICAgIHN0YWdlTjM6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YWdlX24zLndhdicsXG4gICAgICBzdGFnZVJlbTogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhZ2VfcmVtLndhdicsXG4gICAgICBwb3B1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcG9wdXAud2F2JyxcbiAgICAgIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Y2Nlc3Mud2F2JyxcbiAgICB9KTtcbiAgICBhdWRpb1JlYWR5ID0gdHJ1ZTtcbiAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogOTAwIH0pO1xuICB9XG59XG5cbmZ1bmN0aW9uIHNhZmVQbGF5U2Z4KFxuICBrZXk6ICdjbGljaycgfCAnc2xpZGVyJyB8ICdzdGFnZU4zJyB8ICdzdGFnZVJlbScgfCAncG9wdXAnIHwgJ3N1Y2Nlc3MnLFxuICBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IG1pbkdhcE1zPzogbnVtYmVyIH1cbik6IHZvaWQge1xuICBpZiAoIWF1ZGlvUmVhZHkpIHJldHVybjtcbiAgYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xufVxuXG5jbGFzcyBDaXJjYWRpYW5XYXZlTGFiIHtcbiAgcHJpdmF0ZSByZW5kZXJlcjogT3NjaWxsb3Njb3BlUmVuZGVyZXI7XG4gIHByaXZhdGUgdWk6IExhYlVJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgY3VycmVudENhc2U6IENhc2VEZWZpbml0aW9uID0gQ0FTRVNbMF07XG4gIHByaXZhdGUgaW50ZXJ2ZW50aW9uczogSW50ZXJ2ZW50aW9uU3RhdGUgPSB7IC4uLkNBU0VTWzBdLmluaXRpYWxJbnRlcnZlbnRpb25zIH07XG4gIHByaXZhdGUgc2ltUmVzdWx0OiBOaWdodFNpbXVsYXRpb25SZXN1bHQ7XG4gIHByaXZhdGUgdGl0bGVTaW1SZXN1bHQ6IE5pZ2h0U2ltdWxhdGlvblJlc3VsdDtcblxuICBwcml2YXRlIG5pZ2h0TWludXRlID0gNjA7XG4gIHByaXZhdGUgZWxhcHNlZFNlYyA9IDA7XG4gIHByaXZhdGUgcGxheWluZyA9IHRydWU7XG4gIHByaXZhdGUgc3BlZWQgPSAxOyAvLyAxeCBvciAyeFxuICBwcml2YXRlIGxhc3RTdGFnZTogU2xlZXBTdGFnZSA9ICduMW4yJztcblxuICBwcml2YXRlIHR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHJpdmF0ZSBpc1NjcnViYmluZyA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RGcmFtZVRzID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWVnLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgT3NjaWxsb3Njb3BlUmVuZGVyZXIoY2FudmFzKTtcbiAgICB0aGlzLnNpbVJlc3VsdCA9IHNpbXVsYXRlTmlnaHQodGhpcy5pbnRlcnZlbnRpb25zKTtcbiAgICB0aGlzLnRpdGxlU2ltUmVzdWx0ID0gc2ltdWxhdGVOaWdodCh7XG4gICAgICBjYWZmZWluZTogMyxcbiAgICAgIHNjcmVlbnM6IDMsXG4gICAgICBiZWR0aW1lOiAzLFxuICAgICAgd2luZGRvd246IDMsXG4gICAgICBjbGltYXRlOiAzLFxuICAgIH0pO1xuXG4gICAgdGhpcy51aSA9IG5ldyBMYWJVSSh7XG4gICAgICBvblN0YXJ0TGFiOiAoKSA9PiB0aGlzLnN0YXJ0TGFiKCksXG4gICAgICBvblNlbGVjdENhc2U6IChpZCkgPT4gdGhpcy5zZWxlY3RDYXNlKGlkKSxcbiAgICAgIG9uQ2hhbmdlSW50ZXJ2ZW50aW9uOiAoaWQsIHZhbCkgPT4gdGhpcy5zZXRJbnRlcnZlbnRpb24oaWQsIHZhbCksXG4gICAgICBvblRvZ2dsZVBsYXk6ICgpID0+IHRoaXMudG9nZ2xlUGxheSgpLFxuICAgICAgb25DeWNsZVNwZWVkOiAoKSA9PiB0aGlzLmN5Y2xlU3BlZWQoKSxcbiAgICAgIG9uVmVyaWZ5TmlnaHQ6ICgpID0+IHRoaXMudmVyaWZ5TmlnaHQoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgICBvblR1dG9yaWFsTmV4dDogKCkgPT4gdGhpcy5hZHZhbmNlVHV0b3JpYWwoKSxcbiAgICAgIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB0aGlzLmZpbmlzaFR1dG9yaWFsKCksXG4gICAgICBvbk9wZW5CcmllZjogKCkgPT4ge1xuICAgICAgICBzYWZlUGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy51aS5vcGVuUGF0aWVudEJyaWVmKHRoaXMuY3VycmVudENhc2UpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMudWkuYmluZENhc2VQaWNrZXIoKCkgPT4ge1xuICAgICAgc2FmZVBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnVpLm9wZW5DYXNlUGlja2VyTW9kYWwoXG4gICAgICAgIHRoaXMuY3VycmVudENhc2UuaWQsXG4gICAgICAgIHRoaXMuc2F2ZURhdGEuaGlnaGVzdFVubG9ja2VkQ2FzZSxcbiAgICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRDYXNlcyxcbiAgICAgICAgKGlkKSA9PiB0aGlzLnNlbGVjdENhc2UoaWQpXG4gICAgICApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kQ2FudmFzU2NydWJiaW5nKGNhbnZhcyk7XG4gICAgdGhpcy5iaW5kR2xvYmFsSW5wdXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcblxuICAgIC8vIFdhaXQgZm9yIGN1c3RvbSBmb250cyBpZiBhdmFpbGFibGUsIHRoZW4gc3RhcnQgYW5pbWF0aW9uIGxvb3BcbiAgICBkb2N1bWVudC5mb250cz8ucmVhZHk/LmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gICAgdGhpcy5sYXN0RnJhbWVUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAgICAgLi4ucmF3LFxuICAgICAgICAgIGhpZ2hlc3RVbmxvY2tlZENhc2U6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaGVzdFVubG9ja2VkQ2FzZSlcbiAgICAgICAgICAgID8gTWF0aC5tYXgoMSwgTWF0aC5taW4oQ0FTRVMubGVuZ3RoLCByYXcuaGlnaGVzdFVubG9ja2VkQ2FzZSEpKVxuICAgICAgICAgICAgOiAxLFxuICAgICAgICAgIGNvbXBsZXRlZENhc2VzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRDYXNlcylcbiAgICAgICAgICAgID8gcmF3LmNvbXBsZXRlZENhc2VzLmZpbHRlcigobikgPT4gTnVtYmVyLmlzRmluaXRlKG4pKVxuICAgICAgICAgICAgOiBbXSxcbiAgICAgICAgICBiZXN0U2NvcmVzOlxuICAgICAgICAgICAgcmF3LmJlc3RTY29yZXMgJiYgdHlwZW9mIHJhdy5iZXN0U2NvcmVzID09PSAnb2JqZWN0J1xuICAgICAgICAgICAgICA/IHsgLi4ucmF3LmJlc3RTY29yZXMgfVxuICAgICAgICAgICAgICA6IHt9LFxuICAgICAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKVxuICAgICAgICAgICAgPyByYXcuc2VlbkNvbmNlcHRzLmZpbHRlcigobikgPT4gTnVtYmVyLmlzRmluaXRlKG4pKVxuICAgICAgICAgICAgOiBbXSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHRoaXMudWkudXBkYXRlTXV0ZUljb24oYXVkaW8uaXNNdXRlZCgpKTtcbiAgICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlRGF0YSB9KSwge1xuICAgICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCBiYWNrIHNhZmVseSB0byBkZWZhdWx0IHN0YXRlXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0U2F2ZSgpOiB2b2lkIHtcbiAgICBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZURhdGEpLmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDYW52YXNTY3J1YmJpbmcoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCk6IHZvaWQge1xuICAgIGNvbnN0IHNjcnViQXQgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgbSA9IHRoaXMucmVuZGVyZXIuY2xpZW50WFRvTmlnaHRNaW51dGUoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKG0gIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5uaWdodE1pbnV0ZSA9IG07XG4gICAgICAgIHRoaXMuc3luY1N0YWdlVUkoZmFsc2UpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaW5pdEF1ZGlvT25HZXN0dXJlKCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgbSA9IHRoaXMucmVuZGVyZXIuY2xpZW50WFRvTmlnaHRNaW51dGUoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKG0gIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5pc1NjcnViYmluZyA9IHRydWU7XG4gICAgICAgIHRoaXMubmlnaHRNaW51dGUgPSBtO1xuICAgICAgICB0aGlzLnN5bmNTdGFnZVVJKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5pc1NjcnViYmluZykgc2NydWJBdChlKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLmlzU2NydWJiaW5nID0gZmFsc2U7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRHbG9iYWxJbnB1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRvZ2dsZVBsYXkoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2cnICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy51aS5vcGVuR2xvc3NhcnkoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy51aS5jbG9zZU1vZGFsKCk7XG4gICAgICAgIHRoaXMudWkuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExhYigpOiB2b2lkIHtcbiAgICBpbml0QXVkaW9Pbkdlc3R1cmUoKTtcbiAgICBzYWZlUGxheVNmeCgnY2xpY2snKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLnNob3dUaXRsZShmYWxzZSk7XG4gICAgdGhpcy5zZWxlY3RDYXNlKDEsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdENhc2UoY2FzZUlkOiBudW1iZXIsIGZyb21TdGFydCA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgZm91bmQgPSBDQVNFUy5maW5kKChjKSA9PiBjLmlkID09PSBjYXNlSWQpID8/IENBU0VTWzBdO1xuICAgIHRoaXMuY3VycmVudENhc2UgPSBmb3VuZDtcbiAgICB0aGlzLmludGVydmVudGlvbnMgPSB7IC4uLmZvdW5kLmluaXRpYWxJbnRlcnZlbnRpb25zIH07XG4gICAgdGhpcy5zaW1SZXN1bHQgPSBzaW11bGF0ZU5pZ2h0KHRoaXMuaW50ZXJ2ZW50aW9ucyk7XG4gICAgdGhpcy5uaWdodE1pbnV0ZSA9IDQwO1xuICAgIHRoaXMucGxheWluZyA9IHRydWU7XG5cbiAgICB0aGlzLnVpLnVwZGF0ZUNhc2VIZWFkZXIodGhpcy5jdXJyZW50Q2FzZSk7XG4gICAgdGhpcy51aS51cGRhdGVNZXRyaWNzKHRoaXMuc2ltUmVzdWx0LCB0aGlzLmN1cnJlbnRDYXNlKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVBsYXliYWNrQ29udHJvbHModGhpcy5wbGF5aW5nLCB0aGlzLnNwZWVkKTtcbiAgICB0aGlzLnN5bmNTdGFnZVVJKGZhbHNlKTtcblxuICAgIGlmIChmcm9tU3RhcnQgJiYgIXRoaXMuc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgdGhpcy51aS51cGRhdGVUdXRvcmlhbCh0cnVlLCAwKTtcbiAgICAgIHRoaXMucmVuZGVySW50ZXJ2ZW50aW9uQ2FyZHMoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy51aS51cGRhdGVUdXRvcmlhbChmYWxzZSwgMCk7XG4gICAgICB0aGlzLnJlbmRlckludGVydmVudGlvbkNhcmRzKCk7XG4gICAgICBpZiAoIXRoaXMuc2F2ZURhdGEuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGZvdW5kLmlkKSkge1xuICAgICAgICB0aGlzLnNhdmVEYXRhLnNlZW5Db25jZXB0cy5wdXNoKGZvdW5kLmlkKTtcbiAgICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgICBzYWZlUGxheVNmeCgncG9wdXAnKTtcbiAgICAgICAgdGhpcy51aS5vcGVuQ29uY2VwdE1vZGFsKGZvdW5kLmludHJvQ29uY2VwdCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW50ZXJ2ZW50aW9uQ2FyZHMoKTogdm9pZCB7XG4gICAgY29uc3QgaGlnaGxpZ2h0ID1cbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgJiYgVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdXG4gICAgICAgID8gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdLmhpZ2hsaWdodFRvb2xcbiAgICAgICAgOiB1bmRlZmluZWQ7XG4gICAgdGhpcy51aS5yZW5kZXJJbnRlcnZlbnRpb25zKHRoaXMuY3VycmVudENhc2UsIHRoaXMuaW50ZXJ2ZW50aW9ucywgaGlnaGxpZ2h0KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRJbnRlcnZlbnRpb24oaWQ6IEludGVydmVudGlvbklkLCB2YWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgaW5pdEF1ZGlvT25HZXN0dXJlKCk7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDMsIE1hdGgucm91bmQodmFsdWUpKSk7XG4gICAgaWYgKHRoaXMuaW50ZXJ2ZW50aW9uc1tpZF0gPT09IGNsYW1wZWQpIHJldHVybjtcblxuICAgIHRoaXMuaW50ZXJ2ZW50aW9uc1tpZF0gPSBjbGFtcGVkO1xuICAgIHRoaXMuc2ltUmVzdWx0ID0gc2ltdWxhdGVOaWdodCh0aGlzLmludGVydmVudGlvbnMpO1xuICAgIHNhZmVQbGF5U2Z4KCdzbGlkZXInLCB7IHJhdGU6IDAuOTIgKyBjbGFtcGVkICogMC4wOCB9KTtcblxuICAgIHRoaXMudWkudXBkYXRlTWV0cmljcyh0aGlzLnNpbVJlc3VsdCwgdGhpcy5jdXJyZW50Q2FzZSk7XG5cbiAgICAvLyBJZiB0aGUgcGxheWVyIGNvbXBsZXRlZCB0aGUgaW50ZXJhY3RpdmUgdHV0b3JpYWwgYWN0aW9uIChtb3ZpbmcgQ2FmZmVpbmUgdG8gMiBQTSBvciBOb29uKVxuICAgIGlmIChcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgJiZcbiAgICAgIFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXT8ucmVxdWlyZUFjdGlvbiA9PT0gJ2NhZmZlaW5lX2ZpeCcgJiZcbiAgICAgIGlkID09PSAnY2FmZmVpbmUnICYmXG4gICAgICBjbGFtcGVkID49IDJcbiAgICApIHtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJJbnRlcnZlbnRpb25DYXJkcygpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBzYWZlUGxheVNmeCgnY2xpY2snKTtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgKyAxID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnR1dG9yaWFsU3RlcCArPSAxO1xuICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwodHJ1ZSwgdGhpcy50dXRvcmlhbFN0ZXApO1xuICAgIHRoaXMucmVuZGVySW50ZXJ2ZW50aW9uQ2FyZHMoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwoZmFsc2UsIDApO1xuICAgIHRoaXMucmVuZGVySW50ZXJ2ZW50aW9uQ2FyZHMoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVQbGF5KCk6IHZvaWQge1xuICAgIGluaXRBdWRpb09uR2VzdHVyZSgpO1xuICAgIHNhZmVQbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMucGxheWluZyA9ICF0aGlzLnBsYXlpbmc7XG4gICAgdGhpcy51aS51cGRhdGVQbGF5YmFja0NvbnRyb2xzKHRoaXMucGxheWluZywgdGhpcy5zcGVlZCk7XG4gIH1cblxuICBwcml2YXRlIGN5Y2xlU3BlZWQoKTogdm9pZCB7XG4gICAgaW5pdEF1ZGlvT25HZXN0dXJlKCk7XG4gICAgc2FmZVBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5zcGVlZCA9IHRoaXMuc3BlZWQgPT09IDEgPyAyIDogMTtcbiAgICB0aGlzLnVpLnVwZGF0ZVBsYXliYWNrQ29udHJvbHModGhpcy5wbGF5aW5nLCB0aGlzLnNwZWVkKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICBpbml0QXVkaW9Pbkdlc3R1cmUoKTtcbiAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZU11dGVJY29uKG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyB2ZXJpZnlOaWdodCgpOiBib29sZWFuIHtcbiAgICBpbml0QXVkaW9Pbkdlc3R1cmUoKTtcbiAgICBjb25zdCB0ID0gdGhpcy5jdXJyZW50Q2FzZS50YXJnZXRzO1xuICAgIGNvbnN0IHBhc3NlZCA9XG4gICAgICB0aGlzLnNpbVJlc3VsdC5yZXN0b3JhdGl2aXR5ID49IHQucmVzdG9yYXRpdml0eSAmJlxuICAgICAgdGhpcy5zaW1SZXN1bHQubWVtb3J5ID49IHQubWVtb3J5ICYmXG4gICAgICB0aGlzLnNpbVJlc3VsdC5lbW90aW9uID49IHQuZW1vdGlvbjtcblxuICAgIGlmIChwYXNzZWQpIHtcbiAgICAgIHNhZmVQbGF5U2Z4KCdzdWNjZXNzJyk7XG4gICAgICBpZiAoIXRoaXMuc2F2ZURhdGEuY29tcGxldGVkQ2FzZXMuaW5jbHVkZXModGhpcy5jdXJyZW50Q2FzZS5pZCkpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRDYXNlcy5wdXNoKHRoaXMuY3VycmVudENhc2UuaWQpO1xuICAgICAgfVxuICAgICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLnNhdmVEYXRhLmJlc3RTY29yZXNbdGhpcy5jdXJyZW50Q2FzZS5pZF0gPz8gMDtcbiAgICAgIHRoaXMuc2F2ZURhdGEuYmVzdFNjb3Jlc1t0aGlzLmN1cnJlbnRDYXNlLmlkXSA9IE1hdGgubWF4KFxuICAgICAgICBwcmV2QmVzdCxcbiAgICAgICAgdGhpcy5zaW1SZXN1bHQucmVzdG9yYXRpdml0eVxuICAgICAgKTtcbiAgICAgIGlmICh0aGlzLmN1cnJlbnRDYXNlLmlkIDwgQ0FTRVMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEuaGlnaGVzdFVubG9ja2VkQ2FzZSA9IE1hdGgubWF4KFxuICAgICAgICAgIHRoaXMuc2F2ZURhdGEuaGlnaGVzdFVubG9ja2VkQ2FzZSxcbiAgICAgICAgICB0aGlzLmN1cnJlbnRDYXNlLmlkICsgMVxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzYWZlUGxheVNmeCgncG9wdXAnKTtcbiAgICB9XG5cbiAgICBjb25zdCBoYXNOZXh0ID0gdGhpcy5jdXJyZW50Q2FzZS5pZCA8IENBU0VTLmxlbmd0aDtcbiAgICB0aGlzLnVpLm9wZW5WZXJpZmljYXRpb25Nb2RhbChcbiAgICAgIHBhc3NlZCxcbiAgICAgIHRoaXMuY3VycmVudENhc2UsXG4gICAgICB0aGlzLnNpbVJlc3VsdCxcbiAgICAgIGhhc05leHQsXG4gICAgICAoKSA9PiB0aGlzLnNlbGVjdENhc2UodGhpcy5jdXJyZW50Q2FzZS5pZCArIDEpXG4gICAgKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIHJldHVybiBwYXNzZWQ7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRTdGFnZSgpOiBTbGVlcFN0YWdlIHtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1pbihcbiAgICAgIHRoaXMuc2ltUmVzdWx0LnNhbXBsZXMubGVuZ3RoIC0gMSxcbiAgICAgIE1hdGgubWF4KFxuICAgICAgICAwLFxuICAgICAgICBNYXRoLnJvdW5kKCh0aGlzLm5pZ2h0TWludXRlIC8gTklHSFRfTUlOVVRFUykgKiAodGhpcy5zaW1SZXN1bHQuc2FtcGxlcy5sZW5ndGggLSAxKSlcbiAgICAgIClcbiAgICApO1xuICAgIHJldHVybiB0aGlzLnNpbVJlc3VsdC5zYW1wbGVzW2lkeF0uc3RhZ2U7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTdGFnZVVJKHRyaWdnZXJBdWRpbzogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5nZXRDdXJyZW50U3RhZ2UoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUxpdmVUaW1lKHRoaXMubmlnaHRNaW51dGUsIHN0YWdlKTtcbiAgICBpZiAodHJpZ2dlckF1ZGlvICYmIHN0YWdlICE9PSB0aGlzLmxhc3RTdGFnZSAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoc3RhZ2UgPT09ICduMycpIHtcbiAgICAgICAgc2FmZVBsYXlTZngoJ3N0YWdlTjMnLCB7IHZvbHVtZTogMC4zLCBtaW5HYXBNczogMTgwMCB9KTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhZ2UgPT09ICdyZW0nKSB7XG4gICAgICAgIHNhZmVQbGF5U2Z4KCdzdGFnZVJlbScsIHsgdm9sdW1lOiAwLjMsIG1pbkdhcE1zOiAxODAwIH0pO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmxhc3RTdGFnZSA9IHN0YWdlO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0U2VjO1xuICAgIGlmICh0aGlzLnBsYXlpbmcgJiYgIXRoaXMuaXNTY3J1YmJpbmcpIHtcbiAgICAgIC8vIFN3ZWVwIGFjcm9zcyB0aGUgOC1ob3VyIG5pZ2h0IGF0IGEgc2VyZW5lIHBhY2UgKH4yNHMgcGVyIGZ1bGwgbmlnaHQgYXQgMXgpXG4gICAgICBjb25zdCByYXRlTWluUGVyU2VjID0gdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyAxNCA6IDIwICogdGhpcy5zcGVlZDtcbiAgICAgIHRoaXMubmlnaHRNaW51dGUgPSAodGhpcy5uaWdodE1pbnV0ZSArIGR0U2VjICogcmF0ZU1pblBlclNlYykgJSBOSUdIVF9NSU5VVEVTO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5zeW5jU3RhZ2VVSSh0cnVlKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgY29uc3QgaW5zZXRzID0gdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyB7IHRvcDogNDgsIGJvdHRvbTogNDggfSA6IHRoaXMudWkuZ2V0SHVkSW5zZXRzKCk7XG4gICAgY29uc3QgYWN0aXZlU2ltID0gdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyB0aGlzLnRpdGxlU2ltUmVzdWx0IDogdGhpcy5zaW1SZXN1bHQ7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoXG4gICAgICBhY3RpdmVTaW0sXG4gICAgICB0aGlzLm5pZ2h0TWludXRlLFxuICAgICAgdGhpcy5lbGFwc2VkU2VjLFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScsXG4gICAgICBpbnNldHMudG9wLFxuICAgICAgaW5zZXRzLmJvdHRvbVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AodHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAodHMgLSB0aGlzLmxhc3RGcmFtZVRzKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RGcmFtZVRzID0gdHM7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5leHRUcykgPT4gdGhpcy5sb29wKG5leHRUcykpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiB0aGlzLnNpbVJlc3VsdC5yZXN0b3JhdGl2aXR5LFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgY2FzZUlkOiB0aGlzLmN1cnJlbnRDYXNlLmlkLFxuICAgICAgICAgIG5pZ2h0TWludXRlOiBNYXRoLnJvdW5kKHRoaXMubmlnaHRNaW51dGUpLFxuICAgICAgICAgIGN1cnJlbnRTdGFnZTogdGhpcy5nZXRDdXJyZW50U3RhZ2UoKSxcbiAgICAgICAgICByZXN0b3JhdGl2aXR5OiB0aGlzLnNpbVJlc3VsdC5yZXN0b3JhdGl2aXR5LFxuICAgICAgICAgIG1lbW9yeTogdGhpcy5zaW1SZXN1bHQubWVtb3J5LFxuICAgICAgICAgIGVtb3Rpb246IHRoaXMuc2ltUmVzdWx0LmVtb3Rpb24sXG4gICAgICAgIH0sXG4gICAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgICBjb21wbGV0ZWRDYXNlczogWy4uLnRoaXMuc2F2ZURhdGEuY29tcGxldGVkQ2FzZXNdLFxuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wNSkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGxheWluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZVBsYXliYWNrQ29udHJvbHMoZmFsc2UsIHRoaXMuc3BlZWQpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBsYXlpbmcgPSB0cnVlO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZVBsYXliYWNrQ29udHJvbHModHJ1ZSwgdGhpcy5zcGVlZCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0Q2FzZTogKGNhc2VJZDogbnVtYmVyKSA9PiB0aGlzLnNlbGVjdENhc2UoY2FzZUlkKSxcbiAgICAgIHNldEludGVydmVudGlvbjogKGlkOiBJbnRlcnZlbnRpb25JZCwgdmFsdWU6IG51bWJlcikgPT4gdGhpcy5zZXRJbnRlcnZlbnRpb24oaWQsIHZhbHVlKSxcbiAgICAgIHZlcmlmeU5pZ2h0OiAoKSA9PiB0aGlzLnZlcmlmeU5pZ2h0KCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY3JlZW4gPSB0aGlzLnNjcmVlbjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHRoaXMuc2ltUmVzdWx0LnJlc3RvcmF0aXZpdHk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyID0ge1xuICAgICAgY2FzZUlkOiB0aGlzLmN1cnJlbnRDYXNlLmlkLFxuICAgICAgbmlnaHRNaW51dGU6IE1hdGgucm91bmQodGhpcy5uaWdodE1pbnV0ZSksXG4gICAgICBjdXJyZW50U3RhZ2U6IHRoaXMuZ2V0Q3VycmVudFN0YWdlKCksXG4gICAgICByZXN0b3JhdGl2aXR5OiB0aGlzLnNpbVJlc3VsdC5yZXN0b3JhdGl2aXR5LFxuICAgICAgbWVtb3J5OiB0aGlzLnNpbVJlc3VsdC5tZW1vcnksXG4gICAgICBlbW90aW9uOiB0aGlzLnNpbVJlc3VsdC5lbW90aW9uLFxuICAgIH07XG4gICAgd2luZG93LmdhbWUuc3RhdGUudHV0b3JpYWxBY3RpdmUgPSB0aGlzLnR1dG9yaWFsQWN0aXZlO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnR1dG9yaWFsU3RlcCA9IHRoaXMudHV0b3JpYWxTdGVwO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmNvbXBsZXRlZENhc2VzID0gWy4uLnRoaXMuc2F2ZURhdGEuY29tcGxldGVkQ2FzZXNdO1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgQ2lyY2FkaWFuV2F2ZUxhYigpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFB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
