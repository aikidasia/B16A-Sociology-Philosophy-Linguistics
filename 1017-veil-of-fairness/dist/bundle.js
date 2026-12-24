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
    bgm: "assets/audio/bgm_veil.mp3",
    click: "assets/audio/sfx_click.wav",
    select: "assets/audio/sfx_select.wav",
    scale: "assets/audio/sfx_scale.wav",
    veil: "assets/audio/sfx_veil.wav",
    tick: "assets/audio/sfx_tick.wav",
    land: "assets/audio/sfx_land.wav",
    mentor: "assets/audio/sfx_mentor.wav",
    shock: "assets/audio/sfx_shock.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var GameAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "veil_of_fairness_mute",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.audio.load(TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      } else if (!this.bgmStarted) {
        this.preload().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
          }
        });
      }
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.5, jitter: 0.04 });
    }
    playSelect() {
      this.audio.playSfx("select", { volume: 0.6, jitter: 0.03 });
    }
    playScale() {
      this.audio.playSfx("scale", { volume: 0.45, minGapMs: 140 });
    }
    playVeil() {
      this.audio.playSfx("veil", { volume: 0.7 });
    }
    playTick() {
      this.audio.playSfx("tick", { volume: 0.45, jitter: 0.05, minGapMs: 28 });
    }
    playLand() {
      this.audio.playSfx("land", { volume: 0.65 });
    }
    playMentor() {
      this.audio.playSfx("mentor", { volume: 0.6 });
    }
    playShock() {
      this.audio.playSfx("shock", { volume: 0.65 });
    }
    playVictory() {
      this.audio.playSfx("victory", { volume: 0.7 });
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data.ts
  var PILLARS = [
    {
      id: "taxes",
      title: "Taxes & Wealth",
      shortTitle: "Taxes",
      subtitle: "How citizens pool money to pay for shared public services."
    },
    {
      id: "schools",
      title: "Schools & Opportunity",
      shortTitle: "Schools",
      subtitle: "How classrooms, books, and learning support are funded across towns."
    },
    {
      id: "healthcare",
      title: "Healthcare & Safety Net",
      shortTitle: "Safety Net",
      subtitle: "How society protects families when illness or job loss strikes."
    },
    {
      id: "accessibility",
      title: "Accessibility & Rights",
      shortTitle: "Access",
      subtitle: "How roads, transit, and buildings include disabled and rural citizens."
    }
  ];
  var POLICIES = [
    // TAXES
    {
      id: "tax_flat",
      pillar: "taxes",
      name: "Flat Tax (15%)",
      shortLabel: "Flat Tax",
      budgetDelta: 34,
      fairnessImpact: -12,
      prosperityImpact: 20,
      description: "Everyone pays the exact same 15% of their income, whether wealthy or struggling.",
      realWorldNote: "Simple to calculate, but leaves less public funding and takes a bigger bite from low-income families.",
      glossaryTerm: "Flat Tax"
    },
    {
      id: "tax_progressive",
      pillar: "taxes",
      name: "Progressive Tax",
      shortLabel: "Progressive",
      budgetDelta: 62,
      fairnessImpact: 18,
      prosperityImpact: 14,
      description: "Higher earners pay a larger percentage; low-income families pay very little.",
      realWorldNote: "Used by most modern democracies to fund schools and clinics while keeping everyday essentials affordable.",
      glossaryTerm: "Progressive Tax"
    },
    {
      id: "tax_wealth_share",
      pillar: "taxes",
      name: "Fair-Share Wealth Fund",
      shortLabel: "Wealth Fund",
      budgetDelta: 84,
      fairnessImpact: 26,
      prosperityImpact: 6,
      description: "Progressive income taxes plus a modest fee on extreme fortunes to fund strong public goods.",
      realWorldNote: "Raises the largest budget for safety nets, though ultra-high earners invest slightly more cautiously.",
      glossaryTerm: "Progressive Tax"
    },
    // SCHOOLS
    {
      id: "school_local",
      pillar: "schools",
      name: "Local-Only Funding",
      shortLabel: "Local Only",
      budgetDelta: 0,
      fairnessImpact: -18,
      prosperityImpact: 10,
      description: "Each neighborhood funds its own schools using only local property taxes.",
      realWorldNote: "Wealthy suburbs get state-of-the-art labs while rural and low-income towns lack basic supplies."
    },
    {
      id: "school_equalized",
      pillar: "schools",
      name: "Equalized Public Schools",
      shortLabel: "Equalized",
      budgetDelta: -18,
      fairnessImpact: 16,
      prosperityImpact: 14,
      description: "Shared national funds make sure every school receives the same per-student budget.",
      realWorldNote: "Closes the biggest gap between rich and poor zip codes so every child gets solid teachers and books."
    },
    {
      id: "school_grants",
      pillar: "schools",
      name: "Equal Schools + Opportunity Grants",
      shortLabel: "Grants + Equal",
      budgetDelta: -28,
      fairnessImpact: 28,
      prosperityImpact: 18,
      description: "Equal school funding plus extra tutors, laptops, and trade/college grants for underserved students.",
      realWorldNote: "Gives students in rural or low-income homes a real ladder to thrive in a changing economy."
    },
    // HEALTHCARE & SAFETY NET
    {
      id: "health_private",
      pillar: "healthcare",
      name: "Private Market Only",
      shortLabel: "Private Only",
      budgetDelta: 0,
      fairnessImpact: -22,
      prosperityImpact: 12,
      description: "Families pay out-of-pocket for doctors, medicine, and emergencies with no public aid.",
      realWorldNote: "Works for wealthy healthy families, but one chronic illness or layoff can wipe out a family.",
      glossaryTerm: "Safety Net"
    },
    {
      id: "health_floor",
      pillar: "healthcare",
      name: "Basic Safety Floor",
      shortLabel: "Basic Floor",
      budgetDelta: -18,
      fairnessImpact: 14,
      prosperityImpact: 10,
      description: "Public emergency clinics and temporary job-loss support keep families out of deep poverty.",
      realWorldNote: "Prevents the worst hardships, though chronic conditions still bring heavy ongoing bills.",
      glossaryTerm: "Safety Net"
    },
    {
      id: "health_universal",
      pillar: "healthcare",
      name: "Universal Care & Retraining",
      shortLabel: "Universal Care",
      budgetDelta: -30,
      fairnessImpact: 28,
      prosperityImpact: 14,
      description: "Guaranteed medical coverage for all ages plus paid job retraining whenever industries shift.",
      realWorldNote: "Keeps families healthy and financially steady even during sudden economic shocks.",
      glossaryTerm: "Safety Net"
    },
    // ACCESSIBILITY & RIGHTS
    {
      id: "access_standard",
      pillar: "accessibility",
      name: "Standard City Roads",
      shortLabel: "Standard",
      budgetDelta: 0,
      fairnessImpact: -14,
      prosperityImpact: 8,
      description: "Focuses spending only on major city highways with no required accessibility upgrades.",
      realWorldNote: "Citizens with mobility disabilities or rural addresses struggle to reach schools, clinics, and jobs."
    },
    {
      id: "access_ada",
      pillar: "accessibility",
      name: "Access Ramps & Rural Broadband",
      shortLabel: "Access + Net",
      budgetDelta: -14,
      fairnessImpact: 16,
      prosperityImpact: 14,
      description: "Requires wheelchair-accessible buildings, workplace accommodations, and high-speed rural internet.",
      realWorldNote: "Opens remote learning, telehealth doctors, and fair workplaces to millions."
    },
    {
      id: "access_universal",
      pillar: "accessibility",
      name: "Full Inclusion & Rural Transit",
      shortLabel: "Full Inclusion",
      budgetDelta: -22,
      fairnessImpact: 26,
      prosperityImpact: 16,
      description: "Full disability care stipends, accessible public transit, and reliable rural buses and clinics.",
      realWorldNote: "Ensures where you live or how you move never locks you out of a dignified life."
    }
  ];
  var DEFAULT_POLICIES = {
    taxes: "tax_flat",
    schools: "school_local",
    healthcare: "health_private",
    accessibility: "access_standard"
  };
  var ROUNDS = [
    {
      id: "round_founding",
      roundNumber: 1,
      title: "Round 1: The Founding Charter",
      shortName: "Founding Charter",
      description: "A calm economy. Draft a balanced constitution where even the least-advantaged citizen enjoys a decent life (Wellbeing 60+).",
      realWorldContext: "Every country starts by choosing how taxes, schools, healthcare, and public access work together.",
      financialPenaltyLowIncome: 0,
      financialPenaltyRural: 0,
      healthPenaltyChronic: 0,
      accessPenaltyDisability: 0,
      budgetPressure: 0,
      minFloorTarget: 60,
      minAvgTarget: 65
    },
    {
      id: "shock_automation",
      roundNumber: 2,
      title: "Round 2: Automation Wave",
      shortName: "Automation Wave",
      description: "Economic Shock! New factory robots replace entry-level jobs, squeezing low-income and rural families unless strong schools and safety nets help them adapt.",
      realWorldContext: "When technology shifts rapidly, retraining grants and safety nets protect workers from falling through the cracks.",
      financialPenaltyLowIncome: 16,
      financialPenaltyRural: 10,
      healthPenaltyChronic: 0,
      accessPenaltyDisability: 4,
      budgetPressure: 6,
      minFloorTarget: 60,
      minAvgTarget: 64
    },
    {
      id: "shock_compound",
      roundNumber: 3,
      title: "Round 3: Drought & Medical Spike",
      shortName: "Drought & Med Spike",
      description: "Compound Shock! A regional drought hurts rural incomes while medicine prices jump sharply. Can your constitution protect vulnerable citizens without going broke?",
      realWorldContext: "Real constitutions are stress-tested by overlapping crises like extreme weather and rising healthcare costs.",
      financialPenaltyLowIncome: 10,
      financialPenaltyRural: 16,
      healthPenaltyChronic: 18,
      accessPenaltyDisability: 12,
      budgetPressure: 10,
      minFloorTarget: 60,
      minAvgTarget: 63
    }
  ];
  var CITIZEN_ARCHETYPES = [
    {
      id: 0,
      name: "Elena",
      shortTag: "Wealthy \u2022 Urban",
      wealth: "Wealthy",
      health: "Healthy",
      location: "Urban",
      bio: "Born into a thriving city household with private tutors and top clinics nearby.",
      wheelColor: "#312E81"
    },
    {
      id: 1,
      name: "Marcus",
      shortTag: "Middle \u2022 Suburban",
      wealth: "Middle-Class",
      health: "Healthy",
      location: "Suburban",
      bio: "Grows up in a busy suburb with steady family work and a local public high school.",
      wheelColor: "#1E293B"
    },
    {
      id: 2,
      name: "Maya",
      shortTag: "Low-Inc \u2022 Rural \u2022 Disab.",
      wealth: "Low-Income",
      health: "Mobility Disability",
      location: "Rural",
      bio: "Uses a wheelchair in a small farming town far from big hospitals and transit hubs.",
      wheelColor: "#4338CA"
    },
    {
      id: 3,
      name: "Devon",
      shortTag: "Low-Inc \u2022 Urban",
      wealth: "Low-Income",
      health: "Healthy",
      location: "Urban",
      bio: "Ambitious city student whose parents work two hourly shifts to cover rent.",
      wheelColor: "#1E1B4B"
    },
    {
      id: 4,
      name: "Priya",
      shortTag: "Middle \u2022 Chronic",
      wealth: "Middle-Class",
      health: "Chronic Condition",
      location: "Urban",
      bio: "Talented designer managing a lifelong asthma and autoimmune condition needing monthly medicine.",
      wheelColor: "#3730A3"
    },
    {
      id: 5,
      name: "Caleb",
      shortTag: "Low-Inc \u2022 Rural",
      wealth: "Low-Income",
      health: "Healthy",
      location: "Rural",
      bio: "Lives in an agricultural valley where job options depend on weather and internet access.",
      wheelColor: "#0F172A"
    },
    {
      id: 6,
      name: "Sofia",
      shortTag: "Wealthy \u2022 Chronic",
      wealth: "Wealthy",
      health: "Chronic Condition",
      location: "Suburban",
      bio: "Has family savings to help, yet still depends on reliable medical specialists.",
      wheelColor: "#312E81"
    },
    {
      id: 7,
      name: "Noah",
      shortTag: "Middle \u2022 Mobility",
      wealth: "Middle-Class",
      health: "Mobility Disability",
      location: "Suburban",
      bio: "Loves robotics and needs accessible transit and ramps to commute to school and work.",
      wheelColor: "#1E293B"
    },
    {
      id: 8,
      name: "Amina",
      shortTag: "Low-Inc \u2022 Chronic",
      wealth: "Low-Income",
      health: "Chronic Condition",
      location: "Suburban",
      bio: "Bright student whose family stretches every dollar to pay for regular clinic visits.",
      wheelColor: "#4338CA"
    },
    {
      id: 9,
      name: "Liam",
      shortTag: "Middle \u2022 Rural",
      wealth: "Middle-Class",
      health: "Healthy",
      location: "Rural",
      bio: "Runs a family repair shop in a small town that relies on good local schools and broadband.",
      wheelColor: "#1E1B4B"
    }
  ];
  var GLOSSARY = {
    "Veil of Ignorance": {
      term: "Veil of Ignorance",
      plainDefinition: "A fairness thought experiment: imagine designing society\u2019s rules without knowing if you will be born rich or poor, healthy or disabled, or in a city or small town.",
      example: "Just like splitting a cake fairly by having one person cut the slices and the other person pick first!"
    },
    "Least-Advantaged": {
      term: "Least-Advantaged",
      plainDefinition: "The person in society facing the toughest starting conditions (such as low income, a disability, or few local services).",
      example: "A fair constitution makes sure even the least-advantaged citizen still has a safe, dignified life."
    },
    "Progressive Tax": {
      term: "Progressive Tax",
      plainDefinition: "A tax system where people with higher incomes contribute a larger percentage than people with lower incomes.",
      example: "Someone earning a huge salary pays a higher rate than a student working a part-time job."
    },
    "Flat Tax": {
      term: "Flat Tax",
      plainDefinition: "A tax where everyone pays the exact same percentage of their income, no matter how much or little they earn.",
      example: "Paying 15% hurts a family struggling to buy groceries much more than a billionaire."
    },
    "Safety Net": {
      term: "Safety Net",
      plainDefinition: "Public programs like healthcare coverage, emergency aid, and job retraining that catch families if hard times hit.",
      example: "Like a trapeze net at a circus\u2014it lets people take bold leaps without falling into ruin."
    },
    "Budget Balance": {
      term: "Budget Balance",
      plainDefinition: "Public tax revenue minus the cost of all schools, clinics, and transit programs. It must stay at 0 or higher to be sustainable!",
      example: "If your programs cost 70 coins, your taxes need to raise at least 70 coins."
    },
    "Economic Shock": {
      term: "Economic Shock",
      plainDefinition: "A sudden real-world event\u2014like a drought, factory automation, or rising medicine costs\u2014that tests how strong a society\u2019s rules really are.",
      example: "Strong safety nets keep a temporary shock from turning into lifelong poverty."
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: 0,
      title: "Welcome Behind the Veil of Ignorance",
      body: "Imagine writing the rules for a whole country BEFORE knowing who you will be born as\u2014wealthy or low-income, healthy or disabled, urban or rural. That is the Veil of Ignorance!",
      actionHint: 'Tap "Next Step" to see how your choices tilt the Scales of Justice.'
    },
    {
      id: 1,
      title: "Draft Fair Rules & Balance the Budget",
      body: "Pick one policy in each of the 4 pillars (Taxes, Schools, Safety Net, Access). Taxes raise public funds; programs spend them. Watch the gold Balance Scale tilt as you raise fairness while keeping Budget \u2265 0!",
      actionHint: 'Try selecting a policy card above, then tap "Next Step".',
      highlightPillar: "taxes"
    },
    {
      id: 2,
      title: "Test with the 10-Spin Birth Wheel",
      body: "Once you lock in your constitution, the Veil lifts! You will spin the Random-Birth Wheel 10 times to see how real citizens fare. Your goal: make sure even the Least-Advantaged citizen reaches a Decent Life (60+).",
      actionHint: 'Tap "Start Drafting" to forge your first constitution!'
    }
  ];
  var CONCEPT_POPUPS = {
    wheel_intro: {
      id: "wheel_intro",
      title: "The Veil Has Lifted \u2014 Spin the Birth Wheel!",
      body: "Now we test your constitution! Each spin places you into a random citizen\u2019s shoes\u2014different wealth, health, and hometown.",
      tip: "Watch the Least-Advantaged citizen (lowest score). In a fair society, every seat should reach at least 60 Wellbeing!"
    },
    shock_intro: {
      id: "shock_intro",
      title: "New Challenge: Economic Shocks!",
      body: "Real societies face surprises like factory automation, droughts, or rising medical prices. These shocks hit vulnerable citizens hardest.",
      tip: "Review the red Shock Banner on the left, then adjust your taxes and safety nets so nobody falls below 60!"
    }
  };
  function getPolicyById(id) {
    const found = POLICIES.find((p) => p.id === id);
    return found ?? POLICIES[0];
  }

  // src/renderer.ts
  var VectorSceneRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    // Smooth spring physics for the Balance Scale Fulcrum
    scaleAngle = 0;
    scaleVelocity = 0;
    veilOpen = 0;
    motes = [];
    sparkles = [];
    wheelRect = { cx: 0, cy: 0, radius: 0 };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = ctx;
      this.initMotes();
      this.resize();
    }
    initMotes() {
      this.motes = [];
      for (let i = 0; i < 42; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -5e-3 - Math.random() * 0.012,
          alpha: 0.2 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 720;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }
    burstSparkles(cx, cy, color = "#FDE68A", count = 20) {
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + Math.random() * 0.3;
        const spd = 45 + Math.random() * 140;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          size: 2 + Math.random() * 3.5,
          color
        });
      }
    }
    update(dt, state) {
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;
      const targetAngle = state.screen === "title" ? Math.sin(this.time * 0.9) * 0.09 : state.targetScaleTilt * 0.34;
      const stiffness = 24;
      const damping = 5.4;
      const accel = (targetAngle - this.scaleAngle) * stiffness - this.scaleVelocity * damping;
      this.scaleVelocity += accel * clampedDt;
      this.scaleAngle += this.scaleVelocity * clampedDt;
      const veilSpeed = 2.6;
      this.veilOpen += (state.veilTargetOpen - this.veilOpen) * Math.min(1, clampedDt * veilSpeed);
      for (const m of this.motes) {
        m.x += m.vx * clampedDt;
        m.y += m.vy * clampedDt;
        if (m.y < -0.04) {
          m.y = 1.04;
          m.x = Math.random();
        }
        if (m.x < -0.04) m.x = 1.04;
        if (m.x > 1.04) m.x = -0.04;
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.life += clampedDt;
        s.x += s.vx * clampedDt;
        s.y += s.vy * clampedDt;
        s.vx *= 0.95;
        s.vy *= 0.95;
        if (s.life >= s.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackdrop(ctx, state);
      this.drawSacredGeometry(ctx);
      this.drawMotes(ctx);
      const isPortrait = this.height > this.width && this.width < 700;
      const isShortLandscape = this.height < 460 && this.width > this.height;
      if (state.screen === "title") {
        const scaleX = this.width * 0.5;
        const scaleY = isShortLandscape ? this.height * 0.28 : isPortrait ? this.height * 0.31 : this.height * 0.33;
        const scaleSize = Math.min(this.width * 0.32, this.height * 0.33, 205);
        this.drawBalanceScale(ctx, scaleX, scaleY, scaleSize, state);
        this.drawVeilCurtain(ctx, 1 - this.veilOpen);
        this.wheelRect = { cx: 0, cy: 0, radius: 0 };
      } else if (state.phase === "testing") {
        const wheelCx = isPortrait ? this.width * 0.5 : this.width * 0.27;
        const wheelCy = isPortrait ? this.height * 0.295 : this.height * 0.49;
        const wheelRadius = isPortrait ? Math.min(this.width * 0.25, this.height * 0.12, 98) : isShortLandscape ? Math.min(this.width * 0.18, this.height * 0.33, 125) : Math.min(this.width * 0.21, this.height * 0.31, 192);
        this.wheelRect = { cx: wheelCx, cy: wheelCy, radius: wheelRadius };
        this.drawBirthWheel(ctx, wheelCx, wheelCy, wheelRadius, state);
        if (this.veilOpen < 0.98) {
          this.drawVeilCurtain(ctx, 1 - this.veilOpen);
        }
      } else {
        const scaleX = isPortrait ? this.width * 0.5 : this.width * 0.23;
        const scaleY = isPortrait ? this.height * 0.22 : this.height * 0.44;
        const scaleSize = isPortrait ? Math.min(this.width * 0.27, this.height * 0.15, 115) : isShortLandscape ? Math.min(this.width * 0.17, this.height * 0.28, 110) : Math.min(this.width * 0.19, this.height * 0.28, 178);
        this.drawBalanceScale(ctx, scaleX, scaleY, scaleSize, state);
        this.drawVeilCurtain(ctx, (1 - this.veilOpen) * 0.72);
        this.wheelRect = { cx: 0, cy: 0, radius: 0 };
      }
      this.drawSparkles(ctx);
      ctx.restore();
    }
    drawBackdrop(ctx, state) {
      const grad = ctx.createRadialGradient(
        this.width * 0.42,
        this.height * 0.32,
        20,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.85
      );
      if (state.shockActive && state.screen === "playing") {
        grad.addColorStop(0, "#2E1A47");
        grad.addColorStop(0.55, "#1E1B4B");
        grad.addColorStop(1, "#0B1120");
      } else {
        grad.addColorStop(0, "#23205D");
        grad.addColorStop(0.52, "#15193B");
        grad.addColorStop(1, "#0A0F24");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawSacredGeometry(ctx) {
      ctx.save();
      const cx = this.width * 0.5;
      const cy = this.height * 0.48;
      const maxR = Math.min(this.width, this.height) * 0.55;
      ctx.strokeStyle = "rgba(245, 158, 11, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * (i * 0.34), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.translate(cx, cy);
      ctx.rotate(this.time * 0.03);
      ctx.strokeStyle = "rgba(253, 230, 138, 0.07)";
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * 2 * i / 12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * maxR * 0.34, Math.sin(a) * maxR * 0.34);
        ctx.lineTo(Math.cos(a) * maxR * 1.02, Math.sin(a) * maxR * 1.02);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawMotes(ctx) {
      ctx.save();
      for (const m of this.motes) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.time * 2.1 + m.phase);
        ctx.fillStyle = `rgba(253, 230, 138, ${m.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawBalanceScale(ctx, cx, cy, size, state) {
      ctx.save();
      ctx.translate(cx, cy);
      const isBalanced = Math.abs(this.scaleAngle) < 0.08 && state.budgetBalance >= 0 && state.fairnessIndex >= 60;
      const auraColor = state.budgetBalance < 0 ? "rgba(251, 113, 133, 0.24)" : isBalanced ? "rgba(52, 211, 153, 0.24)" : "rgba(245, 158, 11, 0.22)";
      const aura = ctx.createRadialGradient(0, -size * 0.1, size * 0.1, 0, -size * 0.1, size * 1.15);
      aura.addColorStop(0, auraColor);
      aura.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -size * 0.1, size * 1.15, 0, Math.PI * 2);
      ctx.fill();
      const baseY = size * 0.62;
      const goldGrad = ctx.createLinearGradient(-size * 0.45, baseY - 20, size * 0.45, baseY + 14);
      goldGrad.addColorStop(0, "#B45309");
      goldGrad.addColorStop(0.5, "#FDE68A");
      goldGrad.addColorStop(1, "#B45309");
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.roundRect(-size * 0.42, baseY, size * 0.84, size * 0.1, 6);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-size * 0.26, baseY - size * 0.08, size * 0.52, size * 0.09, 5);
      ctx.fill();
      const pillarTopY = -size * 0.48;
      const pillarGrad = ctx.createLinearGradient(-10, pillarTopY, 10, baseY);
      pillarGrad.addColorStop(0, "#FDE68A");
      pillarGrad.addColorStop(0.5, "#F59E0B");
      pillarGrad.addColorStop(1, "#92400E");
      ctx.fillStyle = pillarGrad;
      ctx.beginPath();
      ctx.moveTo(-size * 0.04, pillarTopY);
      ctx.lineTo(size * 0.04, pillarTopY);
      ctx.lineTo(size * 0.08, baseY - size * 0.07);
      ctx.lineTo(-size * 0.08, baseY - size * 0.07);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1E1B4B";
      ctx.strokeStyle = "#FDE68A";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, pillarTopY, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isBalanced ? "#34D399" : state.budgetBalance < 0 ? "#FB7185" : "#FDE68A";
      ctx.beginPath();
      ctx.moveTo(0, pillarTopY - size * 0.045);
      ctx.lineTo(size * 0.045, pillarTopY);
      ctx.lineTo(0, pillarTopY + size * 0.045);
      ctx.lineTo(-size * 0.045, pillarTopY);
      ctx.closePath();
      ctx.fill();
      const beamHalf = size * 0.78;
      const leftX = -Math.cos(this.scaleAngle) * beamHalf;
      const leftY = pillarTopY - Math.sin(this.scaleAngle) * beamHalf;
      const rightX = Math.cos(this.scaleAngle) * beamHalf;
      const rightY = pillarTopY + Math.sin(this.scaleAngle) * beamHalf;
      ctx.save();
      ctx.translate(0, pillarTopY);
      ctx.rotate(this.scaleAngle);
      const beamGrad = ctx.createLinearGradient(-beamHalf, -6, beamHalf, 6);
      beamGrad.addColorStop(0, "#F59E0B");
      beamGrad.addColorStop(0.5, "#FEF3C7");
      beamGrad.addColorStop(1, "#F59E0B");
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = Math.max(4, size * 0.045);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-beamHalf, 0);
      ctx.lineTo(beamHalf, 0);
      ctx.stroke();
      ctx.fillStyle = "#FDE68A";
      ctx.beginPath();
      ctx.arc(-beamHalf, 0, size * 0.045, 0, Math.PI * 2);
      ctx.arc(beamHalf, 0, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.drawScalePan(ctx, leftX, leftY, size, "Fairness", "#FDE68A");
      this.drawScalePan(ctx, rightX, rightY, size, "Prosperity", "#93C5FD");
      ctx.restore();
    }
    drawScalePan(ctx, anchorX, anchorY, size, label, accent) {
      const chainLen = size * 0.44;
      const panW = size * 0.42;
      const panY = anchorY + chainLen;
      ctx.strokeStyle = "rgba(253, 230, 138, 0.72)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(anchorX - panW * 0.45, panY);
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(anchorX + panW * 0.45, panY);
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(anchorX, panY);
      ctx.stroke();
      const dishGrad = ctx.createLinearGradient(anchorX - panW * 0.5, panY, anchorX + panW * 0.5, panY + size * 0.14);
      dishGrad.addColorStop(0, "#B45309");
      dishGrad.addColorStop(0.5, "#FDE68A");
      dishGrad.addColorStop(1, "#B45309");
      ctx.fillStyle = dishGrad;
      ctx.beginPath();
      ctx.moveTo(anchorX - panW * 0.52, panY);
      ctx.quadraticCurveTo(anchorX, panY + size * 0.2, anchorX + panW * 0.52, panY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(anchorX, panY - size * 0.04, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (size >= 95) {
        ctx.font = `700 ${Math.max(11, Math.round(size * 0.085))}px VarelaRound, sans-serif`;
        ctx.fillStyle = "rgba(254, 252, 232, 0.88)";
        ctx.textAlign = "center";
        ctx.fillText(label, anchorX, panY + size * 0.21);
      }
    }
    drawVeilCurtain(ctx, intensity) {
      if (intensity <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = intensity;
      const openOffset = (1 - intensity) * this.width * 0.52;
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        const baseX = side === -1 ? -openOffset : this.width + openOffset;
        const grad = ctx.createLinearGradient(
          side === -1 ? baseX : baseX - this.width * 0.45,
          0,
          side === -1 ? baseX + this.width * 0.45 : baseX,
          0
        );
        if (side === -1) {
          grad.addColorStop(0, "rgba(30, 27, 75, 0.52)");
          grad.addColorStop(0.7, "rgba(67, 56, 202, 0.18)");
          grad.addColorStop(1, "rgba(245, 158, 11, 0)");
        } else {
          grad.addColorStop(0, "rgba(245, 158, 11, 0)");
          grad.addColorStop(0.3, "rgba(67, 56, 202, 0.18)");
          grad.addColorStop(1, "rgba(30, 27, 75, 0.52)");
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        const edgeStart = side === -1 ? baseX : baseX;
        ctx.moveTo(edgeStart, 0);
        for (let y = 0; y <= this.height; y += 28) {
          const wave = Math.sin(y * 0.012 + this.time * 1.4 + side) * 18;
          const x = side === -1 ? baseX + this.width * 0.36 + wave : baseX - this.width * 0.36 + wave;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(edgeStart, this.height);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(253, 230, 138, 0.28)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let y = 0; y <= this.height; y += 24) {
          const wave = Math.sin(y * 0.012 + this.time * 1.4 + side) * 18;
          const x = side === -1 ? baseX + this.width * 0.36 + wave : baseX - this.width * 0.36 + wave;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    drawBirthWheel(ctx, cx, cy, radius, state) {
      const count = CITIZEN_ARCHETYPES.length;
      const segAngle = Math.PI * 2 / count;
      ctx.save();
      ctx.translate(cx, cy);
      const glow = ctx.createRadialGradient(0, 0, radius * 0.7, 0, 0, radius * 1.25);
      glow.addColorStop(0, "rgba(245, 158, 11, 0.25)");
      glow.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.rotate(state.wheelAngle);
      for (let i = 0; i < count; i++) {
        const a0 = i * segAngle - Math.PI / 2;
        const a1 = a0 + segAngle;
        const citizen = CITIZEN_ARCHETYPES[i];
        const isHighlight = state.highlightedSegment === i;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, a0, a1);
        ctx.closePath();
        ctx.fillStyle = isHighlight ? "#B45309" : citizen.wheelColor;
        ctx.fill();
        ctx.strokeStyle = isHighlight ? "#FDE68A" : "rgba(245, 158, 11, 0.45)";
        ctx.lineWidth = isHighlight ? 2.5 : 1.2;
        ctx.stroke();
        ctx.save();
        ctx.rotate(a0 + segAngle * 0.5);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isHighlight ? "#FEFCE8" : "#FDE68A";
        const fontSize = Math.max(10, Math.min(13, Math.round(radius * 0.08)));
        ctx.font = `700 ${fontSize}px VarelaRound, sans-serif`;
        ctx.fillText(citizen.name, radius - 14, -4);
        ctx.fillStyle = "rgba(203, 213, 225, 0.85)";
        ctx.font = `400 ${Math.max(8, fontSize - 2)}px VarelaRound, sans-serif`;
        const shortWealth = citizen.wealth === "Middle-Class" ? "Mid" : citizen.wealth === "Low-Income" ? "Low" : "Wealthy";
        ctx.fillText(`${shortWealth} \u2022 ${citizen.location.slice(0, 3)}`, radius - 14, 8);
        ctx.restore();
      }
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = Math.max(5, radius * 0.045);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < count; i++) {
        const a = i * segAngle - Math.PI / 2;
        ctx.fillStyle = "#FDE68A";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, Math.max(3, radius * 0.024), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const hubR = Math.max(24, radius * 0.22);
      const hubGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, hubR);
      hubGrad.addColorStop(0, "#FDE68A");
      hubGrad.addColorStop(0.65, "#F59E0B");
      hubGrad.addColorStop(1, "#92400E");
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(0, 0, hubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 ${Math.max(11, Math.round(hubR * 0.42))}px VarelaRound, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.wheelSpinning ? "..." : "SPIN", 0, 1);
      ctx.save();
      ctx.translate(0, -radius - 6);
      ctx.rotate(-state.clapperKick * 0.42);
      ctx.fillStyle = "#FDE68A";
      ctx.strokeStyle = "#92400E";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.lineTo(-12, -4);
      ctx.lineTo(12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }
    drawSparkles(ctx) {
      ctx.save();
      for (const s of this.sparkles) {
        const alpha = 1 - s.life / s.maxLife;
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // src/simulation.ts
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }
  function evaluateCitizen(archetype, policies, shock) {
    let edu = 55;
    if (archetype.wealth === "Wealthy") edu += 30;
    else if (archetype.wealth === "Middle-Class") edu += 12;
    else edu -= 14;
    if (archetype.location === "Rural") edu -= 14;
    else if (archetype.location === "Urban") edu += 4;
    if (archetype.health === "Mobility Disability") edu -= 10;
    if (policies.schools === "school_local") {
      if (archetype.wealth === "Wealthy") edu += 10;
      else if (archetype.wealth === "Low-Income" || archetype.location === "Rural") edu -= 12;
    } else if (policies.schools === "school_equalized") {
      edu += archetype.wealth === "Low-Income" || archetype.location === "Rural" ? 20 : 8;
    } else if (policies.schools === "school_grants") {
      edu += archetype.wealth === "Low-Income" || archetype.location === "Rural" ? 32 : 12;
    }
    if (policies.accessibility === "access_ada") {
      if (archetype.location === "Rural" || archetype.health === "Mobility Disability") edu += 10;
    } else if (policies.accessibility === "access_universal") {
      if (archetype.location === "Rural" || archetype.health === "Mobility Disability") edu += 16;
    }
    let health = 60;
    if (archetype.wealth === "Wealthy") health += 24;
    else if (archetype.wealth === "Middle-Class") health += 6;
    else health -= 16;
    if (archetype.health === "Chronic Condition") health -= 26;
    else if (archetype.health === "Mobility Disability") health -= 16;
    if (archetype.location === "Rural") health -= 8;
    if (policies.healthcare === "health_private") {
      if (archetype.wealth === "Wealthy") health += 8;
      else if (archetype.health !== "Healthy") health -= 14;
    } else if (policies.healthcare === "health_floor") {
      health += archetype.wealth === "Low-Income" ? 22 : 12;
      if (archetype.health !== "Healthy") health += 12;
    } else if (policies.healthcare === "health_universal") {
      health += 28;
      if (archetype.health !== "Healthy") health += 20;
    }
    if (policies.accessibility === "access_ada") {
      if (archetype.health === "Mobility Disability" || archetype.location === "Rural") health += 8;
    } else if (policies.accessibility === "access_universal") {
      if (archetype.health === "Mobility Disability" || archetype.location === "Rural") health += 16;
    }
    if (archetype.health === "Chronic Condition" && shock.healthPenaltyChronic > 0) {
      const mitigation = policies.healthcare === "health_universal" ? 0.75 : policies.healthcare === "health_floor" ? 0.35 : 0;
      health -= shock.healthPenaltyChronic * (1 - mitigation);
    }
    if (archetype.health === "Mobility Disability" && shock.accessPenaltyDisability > 0) {
      const mitigation = policies.accessibility === "access_universal" ? 0.8 : policies.accessibility === "access_ada" ? 0.45 : 0;
      health -= shock.accessPenaltyDisability * (1 - mitigation);
    }
    let fin = 54;
    if (archetype.wealth === "Wealthy") fin += 36;
    else if (archetype.wealth === "Middle-Class") fin += 12;
    else fin -= 18;
    if (archetype.location === "Rural") fin -= 6;
    if (archetype.health === "Mobility Disability") fin -= 10;
    if (archetype.health === "Chronic Condition") fin -= 8;
    if (policies.taxes === "tax_flat") {
      if (archetype.wealth === "Wealthy") fin += 6;
      else if (archetype.wealth === "Low-Income") fin -= 8;
    } else if (policies.taxes === "tax_progressive") {
      if (archetype.wealth === "Wealthy") fin -= 5;
      else if (archetype.wealth === "Low-Income") fin += 12;
      else fin += 4;
    } else if (policies.taxes === "tax_wealth_share") {
      if (archetype.wealth === "Wealthy") fin -= 12;
      else if (archetype.wealth === "Low-Income") fin += 16;
      else fin += 6;
    }
    if (policies.healthcare === "health_floor") {
      fin += archetype.wealth === "Low-Income" ? 14 : 6;
    } else if (policies.healthcare === "health_universal") {
      fin += archetype.wealth === "Low-Income" ? 24 : 12;
    }
    if (policies.schools === "school_equalized") fin += 5;
    else if (policies.schools === "school_grants") fin += archetype.wealth === "Low-Income" ? 12 : 6;
    if (policies.accessibility === "access_ada") {
      if (archetype.health === "Mobility Disability" || archetype.location === "Rural") fin += 10;
    } else if (policies.accessibility === "access_universal") {
      if (archetype.health === "Mobility Disability" || archetype.location === "Rural") fin += 20;
    }
    if (archetype.wealth === "Low-Income" && shock.financialPenaltyLowIncome > 0) {
      const mitigation = (policies.healthcare === "health_universal" ? 0.5 : policies.healthcare === "health_floor" ? 0.25 : 0) + (policies.schools === "school_grants" ? 0.3 : policies.schools === "school_equalized" ? 0.12 : 0);
      fin -= shock.financialPenaltyLowIncome * (1 - Math.min(0.85, mitigation));
    }
    if (archetype.location === "Rural" && shock.financialPenaltyRural > 0) {
      const mitigation = (policies.accessibility === "access_universal" ? 0.5 : policies.accessibility === "access_ada" ? 0.28 : 0) + (policies.schools === "school_grants" ? 0.25 : 0);
      fin -= shock.financialPenaltyRural * (1 - Math.min(0.85, mitigation));
    }
    const education = clamp(edu, 10, 100);
    const healthcare = clamp(health, 10, 100);
    const financial = clamp(fin, 10, 100);
    const wellbeing = clamp(education * 0.3 + healthcare * 0.35 + financial * 0.35, 10, 100);
    const status = wellbeing >= 75 ? "thriving" : wellbeing >= 60 ? "decent" : "struggling";
    const reason = buildCitizenReason(archetype, { education, healthcare, financial, wellbeing }, policies, shock);
    return {
      archetype,
      education,
      healthcare,
      financial,
      wellbeing,
      status,
      reason
    };
  }
  function buildCitizenReason(archetype, scores, policies, shock) {
    if (scores.wellbeing >= 75) {
      if (archetype.wealth === "Low-Income" || archetype.health !== "Healthy") {
        return `Strong shared institutions lifted ${archetype.name} into a thriving, dignified life despite tough starting odds.`;
      }
      return `${archetype.name} thrives with reliable schools, healthcare, and economic opportunity.`;
    }
    if (scores.wellbeing >= 60) {
      if (shock.roundNumber > 1) {
        return `Your safety nets helped ${archetype.name} weather ${shock.shortName} and stay above the Decent Life floor.`;
      }
      return `${archetype.name} has a decent, stable life, though extra support could open even more doors.`;
    }
    const minVal = Math.min(scores.education, scores.healthcare, scores.financial);
    if (minVal === scores.healthcare && policies.healthcare === "health_private") {
      return `Private-only healthcare left ${archetype.name} facing steep medical costs they couldn't cover alone.`;
    }
    if (minVal === scores.education && policies.schools === "school_local") {
      return `Local-only school funding left ${archetype.name}'s community short on teachers, books, and opportunity.`;
    }
    if ((archetype.health === "Mobility Disability" || archetype.location === "Rural") && policies.accessibility === "access_standard") {
      return `Without accessibility ramps or rural transit, ${archetype.name} was cut off from nearby clinics and jobs.`;
    }
    if (shock.roundNumber > 1) {
      return `${shock.shortName} hit ${archetype.name}'s household hard because the safety net wasn't strong enough to cushion the shock.`;
    }
    return `High everyday costs and thin public support pushed ${archetype.name} below the Decent Life threshold of 60.`;
  }
  function evaluateConstitution(policies, shock) {
    const taxP = getPolicyById(policies.taxes);
    const schP = getPolicyById(policies.schools);
    const hltP = getPolicyById(policies.healthcare);
    const accP = getPolicyById(policies.accessibility);
    const budgetBalance = taxP.budgetDelta + schP.budgetDelta + hltP.budgetDelta + accP.budgetDelta - shock.budgetPressure;
    const outcomes = CITIZEN_ARCHETYPES.map((a) => evaluateCitizen(a, policies, shock));
    const projectedFloor = Math.min(...outcomes.map((o) => o.wellbeing));
    const avgWellbeing = outcomes.reduce((sum, o) => sum + o.wellbeing, 0) / outcomes.length;
    const rawFairness = 46 + taxP.fairnessImpact + schP.fairnessImpact + hltP.fairnessImpact + accP.fairnessImpact;
    const fairnessIndex = clamp(rawFairness * 0.4 + projectedFloor * 0.6, 10, 100);
    const rawProsperity = 45 + taxP.prosperityImpact + schP.prosperityImpact + hltP.prosperityImpact + accP.prosperityImpact - (budgetBalance < 0 ? Math.abs(budgetBalance) * 1.4 : 0);
    const prosperityIndex = clamp(rawProsperity * 0.45 + avgWellbeing * 0.55, 10, 100);
    let scaleTilt = 0;
    if (budgetBalance < 0) {
      scaleTilt = Math.min(1, 0.25 + Math.abs(budgetBalance) / 45);
    } else {
      const floorGap = (64 - projectedFloor) / 38;
      scaleTilt = Math.max(-1, Math.min(0.35, -floorGap));
    }
    return {
      budgetBalance,
      fairnessIndex,
      prosperityIndex,
      scaleTilt,
      projectedFloor
    };
  }
  function generateMentorFeedback(outcomes, policies, shock, budgetBalance) {
    const sorted = [...outcomes].sort((a, b) => a.wellbeing - b.wellbeing);
    const leastAdvantaged = sorted[0];
    const avgWellbeing = Math.round(
      outcomes.reduce((sum, o) => sum + o.wellbeing, 0) / Math.max(1, outcomes.length)
    );
    const passed = budgetBalance >= 0 && leastAdvantaged.wellbeing >= shock.minFloorTarget && avgWellbeing >= shock.minAvgTarget;
    if (passed) {
      return {
        passed: true,
        headline: `Constitution Approved \u2014 ${shock.shortName} Passed!`,
        message: `Remarkable work behind the Veil! Even the least-advantaged citizen (${leastAdvantaged.archetype.name}, ${leastAdvantaged.archetype.shortTag}) reached a Wellbeing of ${leastAdvantaged.wellbeing}, while society averaged ${avgWellbeing} with a sustainable budget of +${budgetBalance}. Anyone could safely enter this society without knowing their seat.`,
        leastAdvantaged,
        avgWellbeing,
        budgetBalance
      };
    }
    if (budgetBalance < 0) {
      return {
        passed: false,
        headline: "Budget Deficit Detected",
        message: `Your heart is in the right place, but your society is spending ${Math.abs(budgetBalance)} more than its taxes collect! In real life, an unbalanced budget forces sudden cuts. Try switching to Progressive Tax or Fair-Share Wealth Fund, or trim one program so Budget Balance stays at 0 or higher.`,
        focusPillar: "taxes",
        leastAdvantaged,
        avgWellbeing,
        budgetBalance
      };
    }
    const c = leastAdvantaged.archetype;
    let focusPillar = "healthcare";
    let specificAdvice = "";
    if (policies.healthcare === "health_private" || c.health === "Chronic Condition" && policies.healthcare !== "health_universal") {
      focusPillar = "healthcare";
      specificAdvice = `Notice how ${c.name} (${c.shortTag}) scored ${leastAdvantaged.wellbeing} when medical bills or shocks hit without a strong Safety Net. Upgrading Healthcare & Safety Net protects citizens who face illness or sudden layoffs.`;
    } else if ((c.health === "Mobility Disability" || c.location === "Rural") && policies.accessibility === "access_standard") {
      focusPillar = "accessibility";
      specificAdvice = `Notice how ${c.name} (${c.shortTag}) struggled at ${leastAdvantaged.wellbeing} under Standard City Roads. Behind the Veil, you might be born in a rural town or use a wheelchair\u2014adding Access Ramps & Rural Broadband or Full Inclusion lifts that floor!`;
    } else if (policies.schools === "school_local") {
      focusPillar = "schools";
      specificAdvice = `Notice how ${c.name} (${c.shortTag}) fell behind at ${leastAdvantaged.wellbeing} under Local-Only school funding. Equalizing school funds ensures a child's zip code never traps their future.`;
    } else if (policies.taxes === "tax_flat") {
      focusPillar = "taxes";
      specificAdvice = `A Flat Tax takes a painful bite out of low-income families like ${c.name}'s (${leastAdvantaged.wellbeing}) and limits public funds. Switching to a Progressive Tax or Fair-Share Wealth Fund lets you protect the least-advantaged.`;
    } else {
      focusPillar = "healthcare";
      specificAdvice = `${c.name} (${c.shortTag}) landed at ${leastAdvantaged.wellbeing}, just shy of the Decent Life goal (${shock.minFloorTarget}). Try pairing Progressive or Fair-Share taxes with stronger Safety Net or Inclusion policies to raise the floor.`;
    }
    return {
      passed: false,
      headline: `Fairness Gap Found \u2014 Floor is ${leastAdvantaged.wellbeing} (Goal: ${shock.minFloorTarget}+)`,
      message: specificAdvice,
      focusPillar,
      leastAdvantaged,
      avgWellbeing,
      budgetBalance
    };
  }

  // src/ui.ts
  var GameUI = class {
    root;
    actions;
    lastRenderKey = "";
    constructor(root, actions) {
      this.root = root;
      this.actions = actions;
      this.root.addEventListener("click", this.handleClick);
    }
    dispose() {
      this.root.removeEventListener("click", this.handleClick);
    }
    handleClick = (e) => {
      const target = e.target?.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      switch (action) {
        case "start-tutorial":
          this.actions.onStart(false);
          break;
        case "start-skip":
          this.actions.onStart(true);
          break;
        case "select-pillar":
          if (target.dataset.pillar) {
            this.actions.onSelectPillar(target.dataset.pillar);
          }
          break;
        case "select-policy":
          if (target.dataset.pillar && target.dataset.policy) {
            this.actions.onSelectPolicy(target.dataset.pillar, target.dataset.policy);
          }
          break;
        case "lock-constitution":
          this.actions.onLockConstitution();
          break;
        case "spin-wheel":
          this.actions.onSpinWheel();
          break;
        case "spin-all":
          this.actions.onSpinAllRemaining();
          break;
        case "select-outcome":
          if (target.dataset.index !== void 0) {
            this.actions.onSelectOutcome(Number(target.dataset.index));
          }
          break;
        case "open-review":
          this.actions.onOpenMentorReview();
          break;
        case "revise":
          this.actions.onReviseConstitution();
          break;
        case "next-round":
          this.actions.onNextRound();
          break;
        case "play-again":
          this.actions.onPlayAgain();
          break;
        case "tutorial-next":
          this.actions.onTutorialNext();
          break;
        case "tutorial-skip":
          this.actions.onTutorialSkip();
          break;
        case "dismiss-concept":
          this.actions.onDismissConceptPopup();
          break;
        case "open-glossary":
          this.actions.onOpenGlossary(target.dataset.term || void 0);
          break;
        case "close-glossary":
          this.actions.onCloseGlossary();
          break;
        case "toggle-mute":
          this.actions.onToggleMute();
          break;
        case "reopen-tutorial":
          this.actions.onReopenTutorial();
          break;
      }
    };
    render(s, force = false) {
      const key = JSON.stringify({
        screen: s.screen,
        phase: s.phase,
        roundIndex: s.roundIndex,
        activePillar: s.activePillar,
        policies: s.policies,
        budget: s.metrics.budgetBalance,
        floor: s.metrics.projectedFloor,
        outcomesLen: s.outcomes.length,
        selectedOutcomeIndex: s.selectedOutcomeIndex,
        wheelSpinning: s.wheelSpinning,
        tutorialActive: s.tutorialActive,
        tutorialStep: s.tutorialStep,
        conceptId: s.conceptPopup?.id ?? null,
        glossaryOpen: s.glossaryOpen,
        glossaryFocusTerm: s.glossaryFocusTerm,
        verdictPassed: s.verdict?.passed ?? null,
        score: s.score,
        muted: s.muted
      });
      if (!force && key === this.lastRenderKey) return;
      this.lastRenderKey = key;
      if (s.screen === "title") {
        this.root.innerHTML = this.renderTitle(s);
        return;
      }
      let bodyHtml = "";
      if (s.phase === "drafting") {
        bodyHtml = this.renderDrafting(s);
      } else if (s.phase === "testing") {
        bodyHtml = this.renderTesting(s);
      } else if (s.phase === "review") {
        bodyHtml = this.renderTesting(s) + this.renderMentorModal(s);
      } else if (s.phase === "complete") {
        bodyHtml = this.renderCompleteModal(s);
      }
      const conceptHtml = s.conceptPopup ? this.renderConceptPopup(s.conceptPopup) : "";
      const glossaryHtml = s.glossaryOpen ? this.renderGlossaryModal(s.glossaryFocusTerm) : "";
      this.root.innerHTML = `
      ${this.renderHudBar(s)}
      ${bodyHtml}
      ${conceptHtml}
      ${glossaryHtml}
    `;
    }
    renderTitle(s) {
      return `
      <div class="hud-bar">
        <div class="hud-group">
          <div class="hud-pill interactive">
            <span>Fairness Forge</span>
            ${s.bestScore > 0 ? `<strong>Best: ${s.bestScore}</strong>` : ""}
          </div>
        </div>
        <div class="hud-group">
          <button class="icon-btn interactive" data-action="open-glossary" aria-label="Open Glossary">Glossary</button>
          <button class="icon-btn interactive" data-action="toggle-mute" aria-label="Toggle Sound">
            ${s.muted ? "Sound: Off" : "Sound: On"}
          </button>
        </div>
      </div>

      <div class="title-overlay">
        <div class="title-card interactive">
          <div class="title-eyebrow">Constitutional Thought Experiment</div>
          <h1 class="title-heading">Veil of Fairness</h1>
          <p class="title-sub">
            Draft a society's taxes, schools, healthcare, and rights behind the glowing
            <button class="term-pill" data-action="open-glossary" data-term="Veil of Ignorance">Veil of Ignorance</button>
            \u2014 before knowing who you will be born as!
          </p>
          <div class="title-actions">
            <button class="btn-primary" data-action="start-tutorial">Begin Constitution</button>
            <button class="btn-secondary" data-action="start-skip">Skip Tutorial</button>
          </div>
        </div>
      </div>
      ${s.glossaryOpen ? this.renderGlossaryModal(s.glossaryFocusTerm) : ""}
    `;
    }
    renderHudBar(s) {
      const budgetClass = s.metrics.budgetBalance < 0 ? "bad" : s.metrics.budgetBalance <= 6 ? "warn" : "good";
      const lowestLive = s.outcomes.length > 0 ? Math.min(...s.outcomes.map((o) => o.wellbeing)) : s.metrics.projectedFloor;
      const floorClass = lowestLive >= 60 ? "good" : lowestLive >= 50 ? "warn" : "bad";
      const floorLabel = s.outcomes.length > 0 ? "Lowest Seat" : "Est. Floor";
      return `
      <header class="hud-bar">
        <div class="hud-group">
          <div class="hud-pill interactive">
            <span>Round ${s.shock.roundNumber}/${ROUNDS.length}</span>
            <strong>${s.shock.shortName}</strong>
          </div>
          <div class="hud-pill ${budgetClass} interactive" data-action="open-glossary" data-term="Budget Balance" style="cursor:pointer">
            <span>Budget</span>
            <strong>${s.metrics.budgetBalance >= 0 ? `+${s.metrics.budgetBalance}` : s.metrics.budgetBalance}</strong>
          </div>
          <div class="hud-pill ${floorClass} interactive" data-action="open-glossary" data-term="Least-Advantaged" style="cursor:pointer">
            <span>${floorLabel}</span>
            <strong>${lowestLive}/100</strong>
          </div>
        </div>
        <div class="hud-group">
          <button class="icon-btn interactive" data-action="open-glossary">Glossary</button>
          <button class="icon-btn interactive" data-action="reopen-tutorial" title="Replay Guide">Guide</button>
          <button class="icon-btn interactive" data-action="toggle-mute">
            ${s.muted ? "Sound: Off" : "Sound: On"}
          </button>
        </div>
      </header>
    `;
    }
    renderDrafting(s) {
      const pillar = PILLARS.find((p) => p.id === s.activePillar) ?? PILLARS[0];
      const pillarPolicies = POLICIES.filter((p) => p.pillar === s.activePillar);
      const budgetOk = s.metrics.budgetBalance >= 0;
      const floorClass = s.metrics.projectedFloor >= 60 ? "good" : s.metrics.projectedFloor >= 50 ? "warn" : "bad";
      const budgetClass = budgetOk ? "good" : "bad";
      const shockBanner = s.shock.roundNumber > 1 ? `
          <div class="shock-banner interactive">
            <span class="shock-badge">Shock</span>
            <div class="shock-text">
              <strong>${s.shock.shortName}:</strong> ${s.shock.description}
            </div>
          </div>
        ` : "";
      const leftBottomCard = s.tutorialActive ? this.renderTutorial(s) : `
          <div class="scale-readout-card interactive">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <span style="font-size:13px; color:var(--gold-light); font-weight:700;">Scales of Justice Readout</span>
              <span style="font-size:12px; color:var(--text-muted);">Goal: Floor 60+ &amp; Budget \u2265 0</span>
            </div>
            <div class="scale-metrics-row">
              <div class="metric-box">
                <span class="metric-label">Fairness</span>
                <span class="metric-val ${s.metrics.fairnessIndex >= 65 ? "good" : "warn"}">${s.metrics.fairnessIndex}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">Prosperity</span>
                <span class="metric-val">${s.metrics.prosperityIndex}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">Est. Floor</span>
                <span class="metric-val ${floorClass}">${s.metrics.projectedFloor}</span>
              </div>
            </div>
          </div>
        `;
      return `
      <main class="stage-layout">
        <div class="stage-left-spacer">
          ${shockBanner}
          ${leftBottomCard}
        </div>

        <section class="panel-card interactive" aria-label="Policy Drafting">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">${pillar.title}</h2>
              <p class="panel-subtitle">${pillar.subtitle}</p>
            </div>
          </div>

          <div class="pillar-tabs" role="tablist">
            ${PILLARS.map((p) => {
        const chosen = getPolicyById(s.policies[p.id]);
        return `
                <button
                  class="pillar-tab ${p.id === s.activePillar ? "active" : ""}"
                  data-action="select-pillar"
                  data-pillar="${p.id}"
                  role="tab"
                  aria-selected="${p.id === s.activePillar}"
                >
                  <span>${p.shortTitle}</span>
                  <span class="pillar-tab-tag">${chosen.shortLabel}</span>
                </button>
              `;
      }).join("")}
          </div>

          <div class="policy-list">
            ${pillarPolicies.map((opt) => {
        const isSelected = s.policies[opt.pillar] === opt.id;
        const budgetBadge = opt.budgetDelta > 0 ? `<span class="badge badge-rev">+${opt.budgetDelta} Funds</span>` : opt.budgetDelta < 0 ? `<span class="badge badge-cost">${opt.budgetDelta} Cost</span>` : `<span class="badge badge-free">0 Cost</span>`;
        const fairBadge = opt.fairnessImpact >= 15 ? `<span class="badge badge-fair">High Fairness</span>` : opt.fairnessImpact > 0 ? `<span class="badge badge-fair">Fair</span>` : "";
        return `
                  <button
                    class="policy-option ${isSelected ? "selected" : ""}"
                    data-action="select-policy"
                    data-pillar="${opt.pillar}"
                    data-policy="${opt.id}"
                  >
                    <div class="policy-top">
                      <span class="policy-name">${isSelected ? "\u2713 " : ""}${opt.name}</span>
                      <div class="policy-badges">${budgetBadge}${fairBadge}</div>
                    </div>
                    <div class="policy-desc">${opt.description}</div>
                    <div class="policy-realworld">Real-world note: ${opt.realWorldNote}</div>
                  </button>
                `;
      }).join("")}
          </div>

          <div class="panel-footer">
            <div>
              ${!budgetOk ? `<div class="budget-warning">Budget is ${s.metrics.budgetBalance}! Raise taxes or lower a cost to reach 0+.</div>` : `<span style="font-size:13px; color:var(--text-muted);">Ready to test behind the Veil? <strong class="metric-val ${budgetClass}" style="font-size:14px;">Budget +${s.metrics.budgetBalance}</strong></span>`}
            </div>
            <button class="btn-primary" data-action="lock-constitution">
              Lock Constitution &amp; Lift Veil
            </button>
          </div>
        </section>
      </main>
    `;
    }
    renderTesting(s) {
      const spinsDone = s.outcomes.length;
      const allDone = spinsDone >= 10;
      const current = s.outcomes[s.selectedOutcomeIndex] ?? s.outcomes[s.outcomes.length - 1] ?? null;
      let lowestIdx = -1;
      let lowestScore = 999;
      s.outcomes.forEach((o, idx) => {
        if (o.wellbeing < lowestScore) {
          lowestScore = o.wellbeing;
          lowestIdx = idx;
        }
      });
      const spotlightHtml = current ? `
        <div class="citizen-spotlight">
          <div class="citizen-header">
            <div>
              <div class="citizen-name">${current.archetype.name}</div>
            </div>
            <span class="citizen-score-pill ${current.status}">
              Wellbeing ${current.wellbeing} \u2022 ${current.status === "thriving" ? "Thriving" : current.status === "decent" ? "Decent" : "Struggling"}
            </span>
          </div>
          <div class="citizen-traits">
            <span class="trait-chip">${current.archetype.wealth}</span>
            <span class="trait-chip">${current.archetype.health}</span>
            <span class="trait-chip">${current.archetype.location}</span>
          </div>
          <div class="stat-bars">
            ${this.renderStatBar("Education", current.education)}
            ${this.renderStatBar("Healthcare", current.healthcare)}
            ${this.renderStatBar("Finances", current.financial)}
          </div>
          <div class="citizen-reason">${current.reason}</div>
        </div>
      ` : `
        <div class="citizen-spotlight" style="text-align:center; padding:18px;">
          <div class="citizen-name" style="margin-bottom:6px;">Ready to Spin the Birth Wheel!</div>
          <p class="citizen-reason">Tap the golden wheel or press <strong>Spin Wheel</strong> to step into a random citizen's shoes (10 spins total).</p>
        </div>
      `;
      return `
      <main class="testing-layout">
        <div class="wheel-column">
          <div class="wheel-controls interactive">
            ${!allDone ? `
                  <button class="btn-primary" data-action="spin-wheel" ${s.wheelSpinning ? "disabled" : ""}>
                    ${s.wheelSpinning ? "Spinning..." : `Spin Wheel (${spinsDone}/10)`}
                  </button>
                  <button class="btn-secondary" data-action="spin-all" ${s.wheelSpinning ? "disabled" : ""}>
                    Fast-Forward All
                  </button>
                ` : `
                  <button class="btn-primary" data-action="open-review">
                    Consult Sage Vera
                  </button>
                `}
          </div>
        </div>

        <section class="panel-card interactive" aria-label="Citizen Birth Outcomes">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Random-Birth Test (${spinsDone}/10)</h2>
              <p class="panel-subtitle">
                Every citizen needs Wellbeing 60+ \u2014 watch the
                <button class="term-pill" data-action="open-glossary" data-term="Least-Advantaged">Least-Advantaged</button>
                seat!
              </p>
            </div>
          </div>

          ${spotlightHtml}

          <div class="roster-grid">
            ${s.outcomes.map((o, idx) => {
        const isLowest = idx === lowestIdx;
        const lowClass = isLowest ? o.wellbeing >= 60 ? "lowest-pass" : "lowest" : "";
        const scoreColor = o.wellbeing >= 75 ? "var(--emerald)" : o.wellbeing >= 60 ? "var(--amber)" : "var(--crimson)";
        return `
                  <button class="roster-item ${lowClass}" data-action="select-outcome" data-index="${idx}">
                    <div class="roster-meta">
                      <div class="roster-name">
                        #${idx + 1} ${o.archetype.name} ${isLowest ? "\u2605" : ""}
                      </div>
                      <div class="roster-sub">${o.archetype.shortTag}</div>
                    </div>
                    <span class="roster-score" style="color:${scoreColor}">${o.wellbeing}</span>
                  </button>
                `;
      }).join("")}
            ${Array.from({ length: Math.max(0, 10 - s.outcomes.length) }, (_, k) => {
        const num = s.outcomes.length + k + 1;
        return `
                <div class="roster-item" style="opacity:0.42; cursor:default; border-style:dashed;">
                  <div class="roster-meta">
                    <div class="roster-name">Seat #${num}</div>
                    <div class="roster-sub">Spin wheel to reveal</div>
                  </div>
                  <span class="roster-score" style="color:var(--text-muted)">\u2014</span>
                </div>
              `;
      }).join("")}
          </div>
        </section>
      </main>
    `;
    }
    renderStatBar(label, val) {
      const color = val >= 75 ? "#34D399" : val >= 60 ? "#FBBF24" : "#FB7185";
      return `
      <div class="stat-bar-item">
        <div class="stat-bar-head"><span>${label}</span><strong>${val}</strong></div>
        <div class="stat-track">
          <div class="stat-fill" style="width:${val}%; background:${color};"></div>
        </div>
      </div>
    `;
    }
    renderTutorial(s) {
      const step = TUTORIAL_STEPS[s.tutorialStep] ?? TUTORIAL_STEPS[0];
      const isLast = s.tutorialStep >= TUTORIAL_STEPS.length - 1;
      return `
      <aside class="tutorial-card interactive" role="dialog" aria-label="Interactive Tutorial">
        <div class="tutorial-step-label">Guided Tour \u2022 Step ${s.tutorialStep + 1} of ${TUTORIAL_STEPS.length}</div>
        <h3 class="tutorial-title">${step.title}</h3>
        <p class="tutorial-body">${step.body}</p>
        <div class="tutorial-actions">
          <button class="btn-secondary" data-action="tutorial-skip">Skip Tutorial</button>
          <button class="btn-primary" data-action="tutorial-next">
            ${isLast ? "Start Drafting" : "Next Step"}
          </button>
        </div>
      </aside>
    `;
    }
    renderConceptPopup(popup) {
      return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true">
        <div class="modal-card">
          <div class="title-eyebrow">New Concept</div>
          <h2 class="panel-title" style="margin-bottom:10px;">${popup.title}</h2>
          <p style="font-size:15px; line-height:1.55; color:var(--ivory); margin-bottom:12px;">${popup.body}</p>
          <div class="mentor-quote" style="margin-bottom:16px;">${popup.tip}</div>
          <div style="display:flex; justify-content:flex-end;">
            <button class="btn-primary" data-action="dismiss-concept">Got It!</button>
          </div>
        </div>
      </div>
    `;
    }
    renderMentorModal(s) {
      if (!s.verdict) return "";
      const v = s.verdict;
      const isFinalRound = s.roundIndex >= ROUNDS.length - 1;
      const floorClass = v.leastAdvantaged.wellbeing >= s.shock.minFloorTarget ? "good" : "bad";
      const budgetClass = v.budgetBalance >= 0 ? "good" : "bad";
      return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Sage Vera Feedback">
        <div class="modal-card">
          <div class="mentor-header">
            <div class="mentor-avatar" aria-hidden="true">V</div>
            <div>
              <div class="title-eyebrow" style="margin-bottom:2px;">Wise Philosopher Mentor \u2022 Sage Vera</div>
              <h2 class="panel-title">${v.headline}</h2>
            </div>
          </div>

          <div class="verdict-grid">
            <div class="metric-box">
              <span class="metric-label">Least-Advantaged</span>
              <span class="metric-val ${floorClass}">${v.leastAdvantaged.wellbeing} / 60+</span>
              <span class="metric-label" style="margin-top:2px;">${v.leastAdvantaged.archetype.name}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Average Wellbeing</span>
              <span class="metric-val">${v.avgWellbeing}</span>
              <span class="metric-label" style="margin-top:2px;">10 Citizens</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Budget Balance</span>
              <span class="metric-val ${budgetClass}">${v.budgetBalance >= 0 ? `+${v.budgetBalance}` : v.budgetBalance}</span>
              <span class="metric-label" style="margin-top:2px;">Goal: 0+</span>
            </div>
          </div>

          <div class="mentor-quote">\u201C${v.message}\u201D</div>

          <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap; margin-top:14px;">
            <button class="btn-secondary" data-action="revise">Revise Constitution</button>
            ${v.passed ? `<button class="btn-primary" data-action="next-round">
                    ${isFinalRound ? "Complete Charter" : `Next: ${ROUNDS[s.roundIndex + 1].shortName}`}
                  </button>` : ""}
          </div>
        </div>
      </div>
    `;
    }
    renderCompleteModal(s) {
      return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Charter Complete">
        <div class="modal-card" style="text-align:center;">
          <div class="title-eyebrow">Constitutional Philosopher</div>
          <h2 class="title-heading" style="font-size:34px; margin-bottom:10px;">A Fair Society Forged!</h2>
          <p class="title-sub" style="margin-bottom:14px;">
            You guided your society through normal times, an Automation Wave, and a Compound Drought &amp; Medical Crisis\u2014protecting even the least-advantaged citizen behind the Veil of Ignorance.
          </p>
          <div class="verdict-grid" style="margin-bottom:16px;">
            <div class="metric-box">
              <span class="metric-label">Final Fairness Score</span>
              <span class="metric-val good">${s.score}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Best Score</span>
              <span class="metric-val">${Math.max(s.score, s.bestScore)}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Shocks Cleared</span>
              <span class="metric-val good">3 / 3</span>
            </div>
          </div>
          <div class="mentor-quote" style="text-align:left;">
            \u201CReal-world takeaway: Whenever you design rules for a classroom, team, or country, ask yourself\u2014would this rule still feel fair if I didn't know which seat I'd get?\u201D \u2014 Sage Vera
          </div>
          <div style="display:flex; justify-content:center; gap:12px; margin-top:16px;">
            <button class="btn-primary" data-action="play-again">Forge New Constitution</button>
          </div>
        </div>
      </div>
    `;
    }
    renderGlossaryModal(focusTerm) {
      const entries = Object.values(GLOSSARY);
      entries.sort((a, b) => {
        if (a.term === focusTerm) return -1;
        if (b.term === focusTerm) return 1;
        return 0;
      });
      return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Plain-Language Glossary">
        <div class="modal-card">
          <div class="panel-header" style="margin-bottom:8px;">
            <div>
              <div class="title-eyebrow" style="margin-bottom:2px;">Plain-Language Guide</div>
              <h2 class="panel-title">Fairness Glossary</h2>
            </div>
            <button class="icon-btn" data-action="close-glossary">Close</button>
          </div>
          <div class="glossary-list">
            ${entries.map(
        (e) => `
                  <div class="glossary-entry" style="${e.term === focusTerm ? "border-color:var(--gold); background:rgba(245,158,11,0.14);" : ""}">
                    <div class="glossary-term">${e.term}</div>
                    <div class="glossary-def">${e.plainDefinition}</div>
                    <div style="font-size:12px; color:var(--gold-light); margin-top:4px;">Example: ${e.example}</div>
                  </div>
                `
      ).join("")}
          </div>
        </div>
      </div>
    `;
    }
  };

  // src/main.ts
  var SAVE_KEY = "veil_of_fairness_progress_v1";
  var VeilOfFairnessGame = class {
    canvas;
    renderer;
    audio;
    ui;
    screen = "title";
    phase = "drafting";
    roundIndex = 0;
    activePillar = "taxes";
    policies = { ...DEFAULT_POLICIES };
    outcomes = [];
    remainingCitizenIds = [];
    selectedOutcomeIndex = 0;
    verdict = null;
    // Tutorial & just-in-time concept popups
    tutorialActive = false;
    tutorialStep = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    conceptPopup = null;
    glossaryOpen = false;
    glossaryFocusTerm = null;
    // Wheel animation state
    wheelAngle = 0;
    wheelStartAngle = 0;
    wheelTargetAngle = 0;
    wheelSpinElapsed = 0;
    wheelSpinDuration = 1.45;
    wheelSpinning = false;
    pendingCitizenId = null;
    lastTickIndex = -1;
    clapperKick = 0;
    highlightedSegment = null;
    // Score & persistence
    score = 0;
    bestScore = 0;
    paused = false;
    rafId = 0;
    lastFrameTime = 0;
    constructor() {
      const canvas = document.getElementById("game-canvas");
      const uiRoot = document.getElementById("ui-root");
      if (!canvas || !uiRoot) {
        throw new Error("Missing required #game-canvas or #ui-root elements");
      }
      this.canvas = canvas;
      this.renderer = new VectorSceneRenderer(canvas);
      this.audio = new GameAudio();
      this.ui = new GameUI(uiRoot, {
        onStart: (skip) => this.startGame(skip),
        onSelectPillar: (pillar) => this.selectPillar(pillar),
        onSelectPolicy: (pillar, policyId) => this.selectPolicy(pillar, policyId),
        onLockConstitution: () => this.lockConstitution(),
        onSpinWheel: () => this.spinWheel(),
        onSpinAllRemaining: () => this.spinAllRemaining(),
        onSelectOutcome: (index) => {
          this.audio.playClick();
          this.selectedOutcomeIndex = index;
          this.syncUI();
        },
        onOpenMentorReview: () => this.openMentorReview(),
        onReviseConstitution: () => this.reviseConstitution(),
        onNextRound: () => this.nextRound(),
        onPlayAgain: () => this.playAgain(),
        onTutorialNext: () => this.advanceTutorial(),
        onTutorialSkip: () => this.skipTutorial(),
        onDismissConceptPopup: () => {
          this.audio.playClick();
          this.conceptPopup = null;
          this.syncUI();
        },
        onOpenGlossary: (term) => {
          this.audio.playClick();
          this.glossaryFocusTerm = term ?? null;
          this.glossaryOpen = true;
          this.syncUI();
        },
        onCloseGlossary: () => {
          this.audio.playClick();
          this.glossaryOpen = false;
          this.syncUI();
        },
        onToggleMute: () => {
          this.audio.toggleMute();
          this.syncUI();
        },
        onReopenTutorial: () => {
          this.audio.playClick();
          if (this.phase === "drafting") {
            this.tutorialActive = true;
            this.tutorialStep = 0;
            this.syncUI();
          } else {
            this.glossaryOpen = true;
            this.glossaryFocusTerm = "Veil of Ignorance";
            this.syncUI();
          }
        }
      });
      this.bindEvents();
      this.registerWindowHandle();
      this.bootstrap();
    }
    async bootstrap() {
      this.audio.preload();
      try {
        const saved = await loadState(SAVE_KEY, {
          bestFairnessScore: 0,
          highestRoundCleared: 0,
          tutorialCompleted: false
        });
        this.bestScore = saved.bestFairnessScore || 0;
      } catch {
      }
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready.catch(() => {
        });
      }
      this.syncUI(true);
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    bindEvents() {
      window.addEventListener("resize", this.handleResize);
      this.canvas.addEventListener("pointerdown", this.handleCanvasPointerDown);
      window.addEventListener("keydown", this.handleKeyDown);
    }
    handleResize = () => {
      this.renderer.resize();
    };
    handleCanvasPointerDown = (e) => {
      this.audio.unlockAndStartBgm();
      if (this.screen === "playing" && this.phase === "testing" && !this.wheelSpinning && !this.conceptPopup && !this.glossaryOpen) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const w = this.renderer.wheelRect;
        const dx = x - w.cx;
        const dy = y - w.cy;
        if (w.radius > 0 && dx * dx + dy * dy <= (w.radius + 18) * (w.radius + 18)) {
          this.spinWheel();
        }
      }
    };
    handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (this.glossaryOpen) {
          this.glossaryOpen = false;
          this.syncUI();
        } else if (this.conceptPopup) {
          this.conceptPopup = null;
          this.syncUI();
        }
      } else if (e.key === " " || e.key === "Enter") {
        if (this.screen === "playing" && this.phase === "testing" && !this.wheelSpinning && !this.conceptPopup && !this.glossaryOpen && this.outcomes.length < 10) {
          e.preventDefault();
          this.spinWheel();
        }
      }
    };
    currentShock() {
      return ROUNDS[Math.min(this.roundIndex, ROUNDS.length - 1)];
    }
    startGame(skipTutorial = false) {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.screen = "playing";
      this.phase = "drafting";
      this.roundIndex = 0;
      this.activePillar = "taxes";
      this.policies = { ...DEFAULT_POLICIES };
      this.outcomes = [];
      this.verdict = null;
      this.score = 0;
      this.tutorialActive = !skipTutorial;
      this.tutorialStep = 0;
      this.glossaryOpen = false;
      this.conceptPopup = null;
      this.syncUI(true);
    }
    selectPillar(pillar) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.activePillar = pillar;
      this.syncUI();
    }
    selectPolicy(pillar, policyId) {
      this.audio.unlockAndStartBgm();
      if (this.policies[pillar] === policyId) return;
      this.policies = { ...this.policies, [pillar]: policyId };
      this.audio.playSelect();
      this.audio.playScale();
      this.syncUI();
    }
    advanceTutorial() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep += 1;
        const nextPillar = TUTORIAL_STEPS[this.tutorialStep]?.highlightPillar;
        if (nextPillar) this.activePillar = nextPillar;
      } else {
        this.tutorialActive = false;
      }
      this.syncUI();
    }
    skipTutorial() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.tutorialActive = false;
      this.syncUI();
    }
    lockConstitution() {
      this.audio.unlockAndStartBgm();
      this.audio.playVeil();
      this.tutorialActive = false;
      this.phase = "testing";
      this.outcomes = [];
      this.selectedOutcomeIndex = 0;
      this.verdict = null;
      this.highlightedSegment = null;
      this.wheelSpinning = false;
      this.remainingCitizenIds = CITIZEN_ARCHETYPES.map((c) => c.id);
      for (let i = this.remainingCitizenIds.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.remainingCitizenIds[i], this.remainingCitizenIds[j]] = [
          this.remainingCitizenIds[j],
          this.remainingCitizenIds[i]
        ];
      }
      if (!this.seenConcepts.has("wheel_intro")) {
        this.seenConcepts.add("wheel_intro");
        this.conceptPopup = CONCEPT_POPUPS.wheel_intro;
      }
      this.syncUI(true);
    }
    spinWheel() {
      this.audio.unlockAndStartBgm();
      if (this.phase !== "testing" || this.wheelSpinning || this.remainingCitizenIds.length === 0) {
        return;
      }
      const nextId = this.remainingCitizenIds.shift();
      this.pendingCitizenId = nextId;
      this.wheelSpinning = true;
      this.wheelSpinElapsed = 0;
      this.wheelSpinDuration = 1.25;
      this.wheelStartAngle = this.wheelAngle;
      const count = CITIZEN_ARCHETYPES.length;
      const segAngle = Math.PI * 2 / count;
      const desiredCenter = -(nextId + 0.5) * segAngle;
      const fullSpins = 3 + Math.floor(Math.random() * 2);
      const currentNorm = (this.wheelAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const targetNorm = (desiredCenter % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let delta = targetNorm - currentNorm;
      if (delta <= 0) delta += Math.PI * 2;
      this.wheelTargetAngle = this.wheelStartAngle + fullSpins * Math.PI * 2 + delta;
      this.lastTickIndex = Math.floor(this.wheelAngle / segAngle);
      this.audio.playClick();
      this.syncUI();
    }
    spinAllRemaining() {
      this.audio.unlockAndStartBgm();
      if (this.phase !== "testing" || this.wheelSpinning) return;
      const shock = this.currentShock();
      while (this.remainingCitizenIds.length > 0) {
        const cid = this.remainingCitizenIds.shift();
        const archetype = CITIZEN_ARCHETYPES[cid];
        const outcome = evaluateCitizen(archetype, this.policies, shock);
        this.outcomes.push(outcome);
        this.highlightedSegment = cid;
      }
      if (this.outcomes.length > 0) {
        this.selectedOutcomeIndex = this.outcomes.length - 1;
        const count = CITIZEN_ARCHETYPES.length;
        const segAngle = Math.PI * 2 / count;
        this.wheelAngle = -(this.highlightedSegment + 0.5) * segAngle;
      }
      this.audio.playLand();
      this.openMentorReview();
    }
    finishWheelSpin() {
      this.wheelSpinning = false;
      this.wheelAngle = this.wheelTargetAngle;
      if (this.pendingCitizenId === null) return;
      const cid = this.pendingCitizenId;
      this.pendingCitizenId = null;
      this.highlightedSegment = cid;
      const archetype = CITIZEN_ARCHETYPES[cid];
      const outcome = evaluateCitizen(archetype, this.policies, this.currentShock());
      this.outcomes.push(outcome);
      this.selectedOutcomeIndex = this.outcomes.length - 1;
      this.audio.playLand();
      const w = this.renderer.wheelRect;
      if (w.radius > 0) {
        const burstColor = outcome.status === "thriving" ? "#34D399" : outcome.status === "decent" ? "#FDE68A" : "#FB7185";
        this.renderer.burstSparkles(w.cx, w.cy - w.radius * 0.65, burstColor, 22);
      }
      if (this.outcomes.length >= 10) {
        this.openMentorReview();
      } else {
        this.syncUI();
      }
    }
    openMentorReview() {
      const shock = this.currentShock();
      const metrics = evaluateConstitution(this.policies, shock);
      this.verdict = generateMentorFeedback(this.outcomes, this.policies, shock, metrics.budgetBalance);
      this.phase = "review";
      if (this.verdict.passed) {
        const roundScore = Math.round(
          this.verdict.leastAdvantaged.wellbeing * 6 + this.verdict.avgWellbeing * 4 + Math.min(20, this.verdict.budgetBalance) * 2
        );
        this.score = Math.max(this.score, roundScore);
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          saveState(SAVE_KEY, {
            bestFairnessScore: this.bestScore,
            highestRoundCleared: this.roundIndex + 1,
            tutorialCompleted: true
          }).catch(() => {
          });
        }
        this.audio.playVictory();
      } else {
        this.audio.playMentor();
      }
      this.syncUI(true);
    }
    reviseConstitution() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      if (this.verdict?.focusPillar) {
        this.activePillar = this.verdict.focusPillar;
      }
      this.phase = "drafting";
      this.verdict = null;
      this.outcomes = [];
      this.syncUI(true);
    }
    nextRound() {
      this.audio.unlockAndStartBgm();
      if (this.roundIndex >= ROUNDS.length - 1) {
        this.phase = "complete";
        this.screen = "gameover";
        this.audio.playVictory();
        this.syncUI(true);
        return;
      }
      this.roundIndex += 1;
      this.phase = "drafting";
      this.verdict = null;
      this.outcomes = [];
      this.audio.playShock();
      if (!this.seenConcepts.has("shock_intro")) {
        this.seenConcepts.add("shock_intro");
        this.conceptPopup = CONCEPT_POPUPS.shock_intro;
      }
      this.syncUI(true);
    }
    playAgain() {
      this.startGame(true);
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(dt, 0.05);
      if (this.wheelSpinning) {
        this.wheelSpinElapsed += clampedDt;
        const t = Math.min(1, this.wheelSpinElapsed / this.wheelSpinDuration);
        const eased = 1 - Math.pow(1 - t, 3);
        this.wheelAngle = this.wheelStartAngle + (this.wheelTargetAngle - this.wheelStartAngle) * eased;
        const segAngle = Math.PI * 2 / CITIZEN_ARCHETYPES.length;
        const tickIdx = Math.floor(this.wheelAngle / segAngle);
        if (tickIdx !== this.lastTickIndex) {
          this.lastTickIndex = tickIdx;
          this.clapperKick = 1;
          this.audio.playTick();
        }
        if (t >= 1) {
          this.finishWheelSpin();
        }
      }
      this.clapperKick = Math.max(0, this.clapperKick - clampedDt * 8.5);
      const shock = this.currentShock();
      const metrics = evaluateConstitution(this.policies, shock);
      this.renderer.update(clampedDt, {
        screen: this.screen,
        phase: this.phase,
        targetScaleTilt: metrics.scaleTilt,
        fairnessIndex: metrics.fairnessIndex,
        budgetBalance: metrics.budgetBalance,
        veilTargetOpen: this.phase === "testing" || this.phase === "review" || this.phase === "complete" ? 1 : 0,
        wheelAngle: this.wheelAngle,
        wheelSpinning: this.wheelSpinning,
        clapperKick: this.clapperKick,
        highlightedSegment: this.highlightedSegment,
        shockActive: shock.roundNumber > 1
      });
    }
    renderFrame() {
      const shock = this.currentShock();
      const metrics = evaluateConstitution(this.policies, shock);
      this.renderer.render({
        screen: this.screen,
        phase: this.phase,
        targetScaleTilt: metrics.scaleTilt,
        fairnessIndex: metrics.fairnessIndex,
        budgetBalance: metrics.budgetBalance,
        veilTargetOpen: this.phase === "testing" || this.phase === "review" || this.phase === "complete" ? 1 : 0,
        wheelAngle: this.wheelAngle,
        wheelSpinning: this.wheelSpinning,
        clapperKick: this.clapperKick,
        highlightedSegment: this.highlightedSegment,
        shockActive: shock.roundNumber > 1
      });
    }
    loop = (now) => {
      const dt = Math.max(0, (now - this.lastFrameTime) / 1e3);
      this.lastFrameTime = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(this.loop);
    };
    syncUI(force = false) {
      const shock = this.currentShock();
      const metrics = evaluateConstitution(this.policies, shock);
      this.ui.render(
        {
          screen: this.screen,
          phase: this.phase,
          roundIndex: this.roundIndex,
          shock,
          activePillar: this.activePillar,
          policies: this.policies,
          metrics,
          outcomes: this.outcomes,
          selectedOutcomeIndex: this.selectedOutcomeIndex,
          wheelSpinning: this.wheelSpinning,
          tutorialActive: this.tutorialActive,
          tutorialStep: this.tutorialStep,
          conceptPopup: this.conceptPopup,
          glossaryOpen: this.glossaryOpen,
          glossaryFocusTerm: this.glossaryFocusTerm,
          verdict: this.verdict,
          score: this.score,
          bestScore: this.bestScore,
          muted: this.audio.isMuted()
        },
        force
      );
      this.updateWindowState();
    }
    updateWindowState() {
      if (!window.game) return;
      const metrics = evaluateConstitution(this.policies, this.currentShock());
      const lowest = this.outcomes.length > 0 ? Math.min(...this.outcomes.map((o) => o.wellbeing)) : null;
      window.game.state = {
        screen: this.screen,
        phase: this.phase,
        round: this.roundIndex + 1,
        score: this.score,
        lives: 3,
        spinsDone: this.outcomes.length,
        budgetBalance: metrics.budgetBalance,
        leastAdvantagedScore: lowest,
        tutorialActive: this.tutorialActive,
        player: {
          policies: { ...this.policies },
          muted: this.audio.isMuted()
        }
      };
    }
    registerWindowHandle() {
      const metrics = evaluateConstitution(this.policies, this.currentShock());
      window.game = {
        state: {
          screen: this.screen,
          phase: this.phase,
          round: 1,
          score: 0,
          lives: 3,
          spinsDone: 0,
          budgetBalance: metrics.budgetBalance,
          leastAdvantagedScore: null,
          tutorialActive: false,
          player: {
            policies: { ...this.policies },
            muted: this.audio.isMuted()
          }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(stepDt);
          }
          this.renderFrame();
          this.updateWindowState();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastFrameTime = performance.now();
        },
        startGame: (skip) => this.startGame(skip),
        selectPolicy: (pillar, policyId) => this.selectPolicy(pillar, policyId),
        lockConstitution: () => this.lockConstitution(),
        spinWheel: () => this.spinWheel(),
        spinAllRemaining: () => this.spinAllRemaining(),
        nextRound: () => this.nextRound(),
        reviseConstitution: () => this.reviseConstitution()
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new VeilOfFairnessGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV92ZWlsLm1wMycsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICBzZWxlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X3NlbGVjdC53YXYnLFxuICBzY2FsZTogJ2Fzc2V0cy9hdWRpby9zZnhfc2NhbGUud2F2JyxcbiAgdmVpbDogJ2Fzc2V0cy9hdWRpby9zZnhfdmVpbC53YXYnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gIGxhbmQ6ICdhc3NldHMvYXVkaW8vc2Z4X2xhbmQud2F2JyxcbiAgbWVudG9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9tZW50b3Iud2F2JyxcbiAgc2hvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3Nob2NrLndhdicsXG4gIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3ZlaWxfb2ZfZmFpcm5lc3NfbXV0ZScsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWlsIGdyYWNlZnVsbHkgaW4gaGVhZGxlc3Mgb3IgcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnByZWxvYWQoKS50aGVuKCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlTZWxlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZWxlY3QnLCB7IHZvbHVtZTogMC42LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5U2NhbGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzY2FsZScsIHsgdm9sdW1lOiAwLjQ1LCBtaW5HYXBNczogMTQwIH0pO1xuICB9XG5cbiAgcGxheVZlaWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd2ZWlsJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgfVxuXG4gIHBsYXlUaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGljaycsIHsgdm9sdW1lOiAwLjQ1LCBqaXR0ZXI6IDAuMDUsIG1pbkdhcE1zOiAyOCB9KTtcbiAgfVxuXG4gIHBsYXlMYW5kKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbGFuZCcsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgcGxheU1lbnRvcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ21lbnRvcicsIHsgdm9sdW1lOiAwLjYgfSk7XG4gIH1cblxuICBwbGF5U2hvY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzaG9jaycsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgcGxheVZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd2aWN0b3J5JywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBDaXRpemVuQXJjaGV0eXBlLFxuICBDb25jZXB0UG9wdXAsXG4gIEVjb25vbWljU2hvY2ssXG4gIEdsb3NzYXJ5RW50cnksXG4gIFBpbGxhck1ldGEsXG4gIFBvbGljeU9wdGlvbixcbiAgUG9saWN5U2VsZWN0aW9uLFxuICBUdXRvcmlhbFN0ZXAsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUElMTEFSUzogUGlsbGFyTWV0YVtdID0gW1xuICB7XG4gICAgaWQ6ICd0YXhlcycsXG4gICAgdGl0bGU6ICdUYXhlcyAmIFdlYWx0aCcsXG4gICAgc2hvcnRUaXRsZTogJ1RheGVzJyxcbiAgICBzdWJ0aXRsZTogJ0hvdyBjaXRpemVucyBwb29sIG1vbmV5IHRvIHBheSBmb3Igc2hhcmVkIHB1YmxpYyBzZXJ2aWNlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzY2hvb2xzJyxcbiAgICB0aXRsZTogJ1NjaG9vbHMgJiBPcHBvcnR1bml0eScsXG4gICAgc2hvcnRUaXRsZTogJ1NjaG9vbHMnLFxuICAgIHN1YnRpdGxlOiAnSG93IGNsYXNzcm9vbXMsIGJvb2tzLCBhbmQgbGVhcm5pbmcgc3VwcG9ydCBhcmUgZnVuZGVkIGFjcm9zcyB0b3ducy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoZWFsdGhjYXJlJyxcbiAgICB0aXRsZTogJ0hlYWx0aGNhcmUgJiBTYWZldHkgTmV0JyxcbiAgICBzaG9ydFRpdGxlOiAnU2FmZXR5IE5ldCcsXG4gICAgc3VidGl0bGU6ICdIb3cgc29jaWV0eSBwcm90ZWN0cyBmYW1pbGllcyB3aGVuIGlsbG5lc3Mgb3Igam9iIGxvc3Mgc3RyaWtlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhY2Nlc3NpYmlsaXR5JyxcbiAgICB0aXRsZTogJ0FjY2Vzc2liaWxpdHkgJiBSaWdodHMnLFxuICAgIHNob3J0VGl0bGU6ICdBY2Nlc3MnLFxuICAgIHN1YnRpdGxlOiAnSG93IHJvYWRzLCB0cmFuc2l0LCBhbmQgYnVpbGRpbmdzIGluY2x1ZGUgZGlzYWJsZWQgYW5kIHJ1cmFsIGNpdGl6ZW5zLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUE9MSUNJRVM6IFBvbGljeU9wdGlvbltdID0gW1xuICAvLyBUQVhFU1xuICB7XG4gICAgaWQ6ICd0YXhfZmxhdCcsXG4gICAgcGlsbGFyOiAndGF4ZXMnLFxuICAgIG5hbWU6ICdGbGF0IFRheCAoMTUlKScsXG4gICAgc2hvcnRMYWJlbDogJ0ZsYXQgVGF4JyxcbiAgICBidWRnZXREZWx0YTogMzQsXG4gICAgZmFpcm5lc3NJbXBhY3Q6IC0xMixcbiAgICBwcm9zcGVyaXR5SW1wYWN0OiAyMCxcbiAgICBkZXNjcmlwdGlvbjogJ0V2ZXJ5b25lIHBheXMgdGhlIGV4YWN0IHNhbWUgMTUlIG9mIHRoZWlyIGluY29tZSwgd2hldGhlciB3ZWFsdGh5IG9yIHN0cnVnZ2xpbmcuJyxcbiAgICByZWFsV29ybGROb3RlOiAnU2ltcGxlIHRvIGNhbGN1bGF0ZSwgYnV0IGxlYXZlcyBsZXNzIHB1YmxpYyBmdW5kaW5nIGFuZCB0YWtlcyBhIGJpZ2dlciBiaXRlIGZyb20gbG93LWluY29tZSBmYW1pbGllcy4nLFxuICAgIGdsb3NzYXJ5VGVybTogJ0ZsYXQgVGF4JyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGF4X3Byb2dyZXNzaXZlJyxcbiAgICBwaWxsYXI6ICd0YXhlcycsXG4gICAgbmFtZTogJ1Byb2dyZXNzaXZlIFRheCcsXG4gICAgc2hvcnRMYWJlbDogJ1Byb2dyZXNzaXZlJyxcbiAgICBidWRnZXREZWx0YTogNjIsXG4gICAgZmFpcm5lc3NJbXBhY3Q6IDE4LFxuICAgIHByb3NwZXJpdHlJbXBhY3Q6IDE0LFxuICAgIGRlc2NyaXB0aW9uOiAnSGlnaGVyIGVhcm5lcnMgcGF5IGEgbGFyZ2VyIHBlcmNlbnRhZ2U7IGxvdy1pbmNvbWUgZmFtaWxpZXMgcGF5IHZlcnkgbGl0dGxlLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1VzZWQgYnkgbW9zdCBtb2Rlcm4gZGVtb2NyYWNpZXMgdG8gZnVuZCBzY2hvb2xzIGFuZCBjbGluaWNzIHdoaWxlIGtlZXBpbmcgZXZlcnlkYXkgZXNzZW50aWFscyBhZmZvcmRhYmxlLicsXG4gICAgZ2xvc3NhcnlUZXJtOiAnUHJvZ3Jlc3NpdmUgVGF4JyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGF4X3dlYWx0aF9zaGFyZScsXG4gICAgcGlsbGFyOiAndGF4ZXMnLFxuICAgIG5hbWU6ICdGYWlyLVNoYXJlIFdlYWx0aCBGdW5kJyxcbiAgICBzaG9ydExhYmVsOiAnV2VhbHRoIEZ1bmQnLFxuICAgIGJ1ZGdldERlbHRhOiA4NCxcbiAgICBmYWlybmVzc0ltcGFjdDogMjYsXG4gICAgcHJvc3Blcml0eUltcGFjdDogNixcbiAgICBkZXNjcmlwdGlvbjogJ1Byb2dyZXNzaXZlIGluY29tZSB0YXhlcyBwbHVzIGEgbW9kZXN0IGZlZSBvbiBleHRyZW1lIGZvcnR1bmVzIHRvIGZ1bmQgc3Ryb25nIHB1YmxpYyBnb29kcy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdSYWlzZXMgdGhlIGxhcmdlc3QgYnVkZ2V0IGZvciBzYWZldHkgbmV0cywgdGhvdWdoIHVsdHJhLWhpZ2ggZWFybmVycyBpbnZlc3Qgc2xpZ2h0bHkgbW9yZSBjYXV0aW91c2x5LicsXG4gICAgZ2xvc3NhcnlUZXJtOiAnUHJvZ3Jlc3NpdmUgVGF4JyxcbiAgfSxcblxuICAvLyBTQ0hPT0xTXG4gIHtcbiAgICBpZDogJ3NjaG9vbF9sb2NhbCcsXG4gICAgcGlsbGFyOiAnc2Nob29scycsXG4gICAgbmFtZTogJ0xvY2FsLU9ubHkgRnVuZGluZycsXG4gICAgc2hvcnRMYWJlbDogJ0xvY2FsIE9ubHknLFxuICAgIGJ1ZGdldERlbHRhOiAwLFxuICAgIGZhaXJuZXNzSW1wYWN0OiAtMTgsXG4gICAgcHJvc3Blcml0eUltcGFjdDogMTAsXG4gICAgZGVzY3JpcHRpb246ICdFYWNoIG5laWdoYm9yaG9vZCBmdW5kcyBpdHMgb3duIHNjaG9vbHMgdXNpbmcgb25seSBsb2NhbCBwcm9wZXJ0eSB0YXhlcy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdXZWFsdGh5IHN1YnVyYnMgZ2V0IHN0YXRlLW9mLXRoZS1hcnQgbGFicyB3aGlsZSBydXJhbCBhbmQgbG93LWluY29tZSB0b3ducyBsYWNrIGJhc2ljIHN1cHBsaWVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NjaG9vbF9lcXVhbGl6ZWQnLFxuICAgIHBpbGxhcjogJ3NjaG9vbHMnLFxuICAgIG5hbWU6ICdFcXVhbGl6ZWQgUHVibGljIFNjaG9vbHMnLFxuICAgIHNob3J0TGFiZWw6ICdFcXVhbGl6ZWQnLFxuICAgIGJ1ZGdldERlbHRhOiAtMTgsXG4gICAgZmFpcm5lc3NJbXBhY3Q6IDE2LFxuICAgIHByb3NwZXJpdHlJbXBhY3Q6IDE0LFxuICAgIGRlc2NyaXB0aW9uOiAnU2hhcmVkIG5hdGlvbmFsIGZ1bmRzIG1ha2Ugc3VyZSBldmVyeSBzY2hvb2wgcmVjZWl2ZXMgdGhlIHNhbWUgcGVyLXN0dWRlbnQgYnVkZ2V0LicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0Nsb3NlcyB0aGUgYmlnZ2VzdCBnYXAgYmV0d2VlbiByaWNoIGFuZCBwb29yIHppcCBjb2RlcyBzbyBldmVyeSBjaGlsZCBnZXRzIHNvbGlkIHRlYWNoZXJzIGFuZCBib29rcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzY2hvb2xfZ3JhbnRzJyxcbiAgICBwaWxsYXI6ICdzY2hvb2xzJyxcbiAgICBuYW1lOiAnRXF1YWwgU2Nob29scyArIE9wcG9ydHVuaXR5IEdyYW50cycsXG4gICAgc2hvcnRMYWJlbDogJ0dyYW50cyArIEVxdWFsJyxcbiAgICBidWRnZXREZWx0YTogLTI4LFxuICAgIGZhaXJuZXNzSW1wYWN0OiAyOCxcbiAgICBwcm9zcGVyaXR5SW1wYWN0OiAxOCxcbiAgICBkZXNjcmlwdGlvbjogJ0VxdWFsIHNjaG9vbCBmdW5kaW5nIHBsdXMgZXh0cmEgdHV0b3JzLCBsYXB0b3BzLCBhbmQgdHJhZGUvY29sbGVnZSBncmFudHMgZm9yIHVuZGVyc2VydmVkIHN0dWRlbnRzLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0dpdmVzIHN0dWRlbnRzIGluIHJ1cmFsIG9yIGxvdy1pbmNvbWUgaG9tZXMgYSByZWFsIGxhZGRlciB0byB0aHJpdmUgaW4gYSBjaGFuZ2luZyBlY29ub215LicsXG4gIH0sXG5cbiAgLy8gSEVBTFRIQ0FSRSAmIFNBRkVUWSBORVRcbiAge1xuICAgIGlkOiAnaGVhbHRoX3ByaXZhdGUnLFxuICAgIHBpbGxhcjogJ2hlYWx0aGNhcmUnLFxuICAgIG5hbWU6ICdQcml2YXRlIE1hcmtldCBPbmx5JyxcbiAgICBzaG9ydExhYmVsOiAnUHJpdmF0ZSBPbmx5JyxcbiAgICBidWRnZXREZWx0YTogMCxcbiAgICBmYWlybmVzc0ltcGFjdDogLTIyLFxuICAgIHByb3NwZXJpdHlJbXBhY3Q6IDEyLFxuICAgIGRlc2NyaXB0aW9uOiAnRmFtaWxpZXMgcGF5IG91dC1vZi1wb2NrZXQgZm9yIGRvY3RvcnMsIG1lZGljaW5lLCBhbmQgZW1lcmdlbmNpZXMgd2l0aCBubyBwdWJsaWMgYWlkLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1dvcmtzIGZvciB3ZWFsdGh5IGhlYWx0aHkgZmFtaWxpZXMsIGJ1dCBvbmUgY2hyb25pYyBpbGxuZXNzIG9yIGxheW9mZiBjYW4gd2lwZSBvdXQgYSBmYW1pbHkuJyxcbiAgICBnbG9zc2FyeVRlcm06ICdTYWZldHkgTmV0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGVhbHRoX2Zsb29yJyxcbiAgICBwaWxsYXI6ICdoZWFsdGhjYXJlJyxcbiAgICBuYW1lOiAnQmFzaWMgU2FmZXR5IEZsb29yJyxcbiAgICBzaG9ydExhYmVsOiAnQmFzaWMgRmxvb3InLFxuICAgIGJ1ZGdldERlbHRhOiAtMTgsXG4gICAgZmFpcm5lc3NJbXBhY3Q6IDE0LFxuICAgIHByb3NwZXJpdHlJbXBhY3Q6IDEwLFxuICAgIGRlc2NyaXB0aW9uOiAnUHVibGljIGVtZXJnZW5jeSBjbGluaWNzIGFuZCB0ZW1wb3Jhcnkgam9iLWxvc3Mgc3VwcG9ydCBrZWVwIGZhbWlsaWVzIG91dCBvZiBkZWVwIHBvdmVydHkuJyxcbiAgICByZWFsV29ybGROb3RlOiAnUHJldmVudHMgdGhlIHdvcnN0IGhhcmRzaGlwcywgdGhvdWdoIGNocm9uaWMgY29uZGl0aW9ucyBzdGlsbCBicmluZyBoZWF2eSBvbmdvaW5nIGJpbGxzLicsXG4gICAgZ2xvc3NhcnlUZXJtOiAnU2FmZXR5IE5ldCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hlYWx0aF91bml2ZXJzYWwnLFxuICAgIHBpbGxhcjogJ2hlYWx0aGNhcmUnLFxuICAgIG5hbWU6ICdVbml2ZXJzYWwgQ2FyZSAmIFJldHJhaW5pbmcnLFxuICAgIHNob3J0TGFiZWw6ICdVbml2ZXJzYWwgQ2FyZScsXG4gICAgYnVkZ2V0RGVsdGE6IC0zMCxcbiAgICBmYWlybmVzc0ltcGFjdDogMjgsXG4gICAgcHJvc3Blcml0eUltcGFjdDogMTQsXG4gICAgZGVzY3JpcHRpb246ICdHdWFyYW50ZWVkIG1lZGljYWwgY292ZXJhZ2UgZm9yIGFsbCBhZ2VzIHBsdXMgcGFpZCBqb2IgcmV0cmFpbmluZyB3aGVuZXZlciBpbmR1c3RyaWVzIHNoaWZ0LicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0tlZXBzIGZhbWlsaWVzIGhlYWx0aHkgYW5kIGZpbmFuY2lhbGx5IHN0ZWFkeSBldmVuIGR1cmluZyBzdWRkZW4gZWNvbm9taWMgc2hvY2tzLicsXG4gICAgZ2xvc3NhcnlUZXJtOiAnU2FmZXR5IE5ldCcsXG4gIH0sXG5cbiAgLy8gQUNDRVNTSUJJTElUWSAmIFJJR0hUU1xuICB7XG4gICAgaWQ6ICdhY2Nlc3Nfc3RhbmRhcmQnLFxuICAgIHBpbGxhcjogJ2FjY2Vzc2liaWxpdHknLFxuICAgIG5hbWU6ICdTdGFuZGFyZCBDaXR5IFJvYWRzJyxcbiAgICBzaG9ydExhYmVsOiAnU3RhbmRhcmQnLFxuICAgIGJ1ZGdldERlbHRhOiAwLFxuICAgIGZhaXJuZXNzSW1wYWN0OiAtMTQsXG4gICAgcHJvc3Blcml0eUltcGFjdDogOCxcbiAgICBkZXNjcmlwdGlvbjogJ0ZvY3VzZXMgc3BlbmRpbmcgb25seSBvbiBtYWpvciBjaXR5IGhpZ2h3YXlzIHdpdGggbm8gcmVxdWlyZWQgYWNjZXNzaWJpbGl0eSB1cGdyYWRlcy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdDaXRpemVucyB3aXRoIG1vYmlsaXR5IGRpc2FiaWxpdGllcyBvciBydXJhbCBhZGRyZXNzZXMgc3RydWdnbGUgdG8gcmVhY2ggc2Nob29scywgY2xpbmljcywgYW5kIGpvYnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWNjZXNzX2FkYScsXG4gICAgcGlsbGFyOiAnYWNjZXNzaWJpbGl0eScsXG4gICAgbmFtZTogJ0FjY2VzcyBSYW1wcyAmIFJ1cmFsIEJyb2FkYmFuZCcsXG4gICAgc2hvcnRMYWJlbDogJ0FjY2VzcyArIE5ldCcsXG4gICAgYnVkZ2V0RGVsdGE6IC0xNCxcbiAgICBmYWlybmVzc0ltcGFjdDogMTYsXG4gICAgcHJvc3Blcml0eUltcGFjdDogMTQsXG4gICAgZGVzY3JpcHRpb246ICdSZXF1aXJlcyB3aGVlbGNoYWlyLWFjY2Vzc2libGUgYnVpbGRpbmdzLCB3b3JrcGxhY2UgYWNjb21tb2RhdGlvbnMsIGFuZCBoaWdoLXNwZWVkIHJ1cmFsIGludGVybmV0LicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ09wZW5zIHJlbW90ZSBsZWFybmluZywgdGVsZWhlYWx0aCBkb2N0b3JzLCBhbmQgZmFpciB3b3JrcGxhY2VzIHRvIG1pbGxpb25zLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FjY2Vzc191bml2ZXJzYWwnLFxuICAgIHBpbGxhcjogJ2FjY2Vzc2liaWxpdHknLFxuICAgIG5hbWU6ICdGdWxsIEluY2x1c2lvbiAmIFJ1cmFsIFRyYW5zaXQnLFxuICAgIHNob3J0TGFiZWw6ICdGdWxsIEluY2x1c2lvbicsXG4gICAgYnVkZ2V0RGVsdGE6IC0yMixcbiAgICBmYWlybmVzc0ltcGFjdDogMjYsXG4gICAgcHJvc3Blcml0eUltcGFjdDogMTYsXG4gICAgZGVzY3JpcHRpb246ICdGdWxsIGRpc2FiaWxpdHkgY2FyZSBzdGlwZW5kcywgYWNjZXNzaWJsZSBwdWJsaWMgdHJhbnNpdCwgYW5kIHJlbGlhYmxlIHJ1cmFsIGJ1c2VzIGFuZCBjbGluaWNzLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0Vuc3VyZXMgd2hlcmUgeW91IGxpdmUgb3IgaG93IHlvdSBtb3ZlIG5ldmVyIGxvY2tzIHlvdSBvdXQgb2YgYSBkaWduaWZpZWQgbGlmZS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUE9MSUNJRVM6IFBvbGljeVNlbGVjdGlvbiA9IHtcbiAgdGF4ZXM6ICd0YXhfZmxhdCcsXG4gIHNjaG9vbHM6ICdzY2hvb2xfbG9jYWwnLFxuICBoZWFsdGhjYXJlOiAnaGVhbHRoX3ByaXZhdGUnLFxuICBhY2Nlc3NpYmlsaXR5OiAnYWNjZXNzX3N0YW5kYXJkJyxcbn07XG5cbmV4cG9ydCBjb25zdCBST1VORFM6IEVjb25vbWljU2hvY2tbXSA9IFtcbiAge1xuICAgIGlkOiAncm91bmRfZm91bmRpbmcnLFxuICAgIHJvdW5kTnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnUm91bmQgMTogVGhlIEZvdW5kaW5nIENoYXJ0ZXInLFxuICAgIHNob3J0TmFtZTogJ0ZvdW5kaW5nIENoYXJ0ZXInLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0EgY2FsbSBlY29ub215LiBEcmFmdCBhIGJhbGFuY2VkIGNvbnN0aXR1dGlvbiB3aGVyZSBldmVuIHRoZSBsZWFzdC1hZHZhbnRhZ2VkIGNpdGl6ZW4gZW5qb3lzIGEgZGVjZW50IGxpZmUgKFdlbGxiZWluZyA2MCspLicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ0V2ZXJ5IGNvdW50cnkgc3RhcnRzIGJ5IGNob29zaW5nIGhvdyB0YXhlcywgc2Nob29scywgaGVhbHRoY2FyZSwgYW5kIHB1YmxpYyBhY2Nlc3Mgd29yayB0b2dldGhlci4nLFxuICAgIGZpbmFuY2lhbFBlbmFsdHlMb3dJbmNvbWU6IDAsXG4gICAgZmluYW5jaWFsUGVuYWx0eVJ1cmFsOiAwLFxuICAgIGhlYWx0aFBlbmFsdHlDaHJvbmljOiAwLFxuICAgIGFjY2Vzc1BlbmFsdHlEaXNhYmlsaXR5OiAwLFxuICAgIGJ1ZGdldFByZXNzdXJlOiAwLFxuICAgIG1pbkZsb29yVGFyZ2V0OiA2MCxcbiAgICBtaW5BdmdUYXJnZXQ6IDY1LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaG9ja19hdXRvbWF0aW9uJyxcbiAgICByb3VuZE51bWJlcjogMixcbiAgICB0aXRsZTogJ1JvdW5kIDI6IEF1dG9tYXRpb24gV2F2ZScsXG4gICAgc2hvcnROYW1lOiAnQXV0b21hdGlvbiBXYXZlJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdFY29ub21pYyBTaG9jayEgTmV3IGZhY3Rvcnkgcm9ib3RzIHJlcGxhY2UgZW50cnktbGV2ZWwgam9icywgc3F1ZWV6aW5nIGxvdy1pbmNvbWUgYW5kIHJ1cmFsIGZhbWlsaWVzIHVubGVzcyBzdHJvbmcgc2Nob29scyBhbmQgc2FmZXR5IG5ldHMgaGVscCB0aGVtIGFkYXB0LicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1doZW4gdGVjaG5vbG9neSBzaGlmdHMgcmFwaWRseSwgcmV0cmFpbmluZyBncmFudHMgYW5kIHNhZmV0eSBuZXRzIHByb3RlY3Qgd29ya2VycyBmcm9tIGZhbGxpbmcgdGhyb3VnaCB0aGUgY3JhY2tzLicsXG4gICAgZmluYW5jaWFsUGVuYWx0eUxvd0luY29tZTogMTYsXG4gICAgZmluYW5jaWFsUGVuYWx0eVJ1cmFsOiAxMCxcbiAgICBoZWFsdGhQZW5hbHR5Q2hyb25pYzogMCxcbiAgICBhY2Nlc3NQZW5hbHR5RGlzYWJpbGl0eTogNCxcbiAgICBidWRnZXRQcmVzc3VyZTogNixcbiAgICBtaW5GbG9vclRhcmdldDogNjAsXG4gICAgbWluQXZnVGFyZ2V0OiA2NCxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2hvY2tfY29tcG91bmQnLFxuICAgIHJvdW5kTnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnUm91bmQgMzogRHJvdWdodCAmIE1lZGljYWwgU3Bpa2UnLFxuICAgIHNob3J0TmFtZTogJ0Ryb3VnaHQgJiBNZWQgU3Bpa2UnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0NvbXBvdW5kIFNob2NrISBBIHJlZ2lvbmFsIGRyb3VnaHQgaHVydHMgcnVyYWwgaW5jb21lcyB3aGlsZSBtZWRpY2luZSBwcmljZXMganVtcCBzaGFycGx5LiBDYW4geW91ciBjb25zdGl0dXRpb24gcHJvdGVjdCB2dWxuZXJhYmxlIGNpdGl6ZW5zIHdpdGhvdXQgZ29pbmcgYnJva2U/JyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnUmVhbCBjb25zdGl0dXRpb25zIGFyZSBzdHJlc3MtdGVzdGVkIGJ5IG92ZXJsYXBwaW5nIGNyaXNlcyBsaWtlIGV4dHJlbWUgd2VhdGhlciBhbmQgcmlzaW5nIGhlYWx0aGNhcmUgY29zdHMuJyxcbiAgICBmaW5hbmNpYWxQZW5hbHR5TG93SW5jb21lOiAxMCxcbiAgICBmaW5hbmNpYWxQZW5hbHR5UnVyYWw6IDE2LFxuICAgIGhlYWx0aFBlbmFsdHlDaHJvbmljOiAxOCxcbiAgICBhY2Nlc3NQZW5hbHR5RGlzYWJpbGl0eTogMTIsXG4gICAgYnVkZ2V0UHJlc3N1cmU6IDEwLFxuICAgIG1pbkZsb29yVGFyZ2V0OiA2MCxcbiAgICBtaW5BdmdUYXJnZXQ6IDYzLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENJVElaRU5fQVJDSEVUWVBFUzogQ2l0aXplbkFyY2hldHlwZVtdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgbmFtZTogJ0VsZW5hJyxcbiAgICBzaG9ydFRhZzogJ1dlYWx0aHkgXHUyMDIyIFVyYmFuJyxcbiAgICB3ZWFsdGg6ICdXZWFsdGh5JyxcbiAgICBoZWFsdGg6ICdIZWFsdGh5JyxcbiAgICBsb2NhdGlvbjogJ1VyYmFuJyxcbiAgICBiaW86ICdCb3JuIGludG8gYSB0aHJpdmluZyBjaXR5IGhvdXNlaG9sZCB3aXRoIHByaXZhdGUgdHV0b3JzIGFuZCB0b3AgY2xpbmljcyBuZWFyYnkuJyxcbiAgICB3aGVlbENvbG9yOiAnIzMxMkU4MScsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnTWFyY3VzJyxcbiAgICBzaG9ydFRhZzogJ01pZGRsZSBcdTIwMjIgU3VidXJiYW4nLFxuICAgIHdlYWx0aDogJ01pZGRsZS1DbGFzcycsXG4gICAgaGVhbHRoOiAnSGVhbHRoeScsXG4gICAgbG9jYXRpb246ICdTdWJ1cmJhbicsXG4gICAgYmlvOiAnR3Jvd3MgdXAgaW4gYSBidXN5IHN1YnVyYiB3aXRoIHN0ZWFkeSBmYW1pbHkgd29yayBhbmQgYSBsb2NhbCBwdWJsaWMgaGlnaCBzY2hvb2wuJyxcbiAgICB3aGVlbENvbG9yOiAnIzFFMjkzQicsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBuYW1lOiAnTWF5YScsXG4gICAgc2hvcnRUYWc6ICdMb3ctSW5jIFx1MjAyMiBSdXJhbCBcdTIwMjIgRGlzYWIuJyxcbiAgICB3ZWFsdGg6ICdMb3ctSW5jb21lJyxcbiAgICBoZWFsdGg6ICdNb2JpbGl0eSBEaXNhYmlsaXR5JyxcbiAgICBsb2NhdGlvbjogJ1J1cmFsJyxcbiAgICBiaW86ICdVc2VzIGEgd2hlZWxjaGFpciBpbiBhIHNtYWxsIGZhcm1pbmcgdG93biBmYXIgZnJvbSBiaWcgaG9zcGl0YWxzIGFuZCB0cmFuc2l0IGh1YnMuJyxcbiAgICB3aGVlbENvbG9yOiAnIzQzMzhDQScsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnRGV2b24nLFxuICAgIHNob3J0VGFnOiAnTG93LUluYyBcdTIwMjIgVXJiYW4nLFxuICAgIHdlYWx0aDogJ0xvdy1JbmNvbWUnLFxuICAgIGhlYWx0aDogJ0hlYWx0aHknLFxuICAgIGxvY2F0aW9uOiAnVXJiYW4nLFxuICAgIGJpbzogJ0FtYml0aW91cyBjaXR5IHN0dWRlbnQgd2hvc2UgcGFyZW50cyB3b3JrIHR3byBob3VybHkgc2hpZnRzIHRvIGNvdmVyIHJlbnQuJyxcbiAgICB3aGVlbENvbG9yOiAnIzFFMUI0QicsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBuYW1lOiAnUHJpeWEnLFxuICAgIHNob3J0VGFnOiAnTWlkZGxlIFx1MjAyMiBDaHJvbmljJyxcbiAgICB3ZWFsdGg6ICdNaWRkbGUtQ2xhc3MnLFxuICAgIGhlYWx0aDogJ0Nocm9uaWMgQ29uZGl0aW9uJyxcbiAgICBsb2NhdGlvbjogJ1VyYmFuJyxcbiAgICBiaW86ICdUYWxlbnRlZCBkZXNpZ25lciBtYW5hZ2luZyBhIGxpZmVsb25nIGFzdGhtYSBhbmQgYXV0b2ltbXVuZSBjb25kaXRpb24gbmVlZGluZyBtb250aGx5IG1lZGljaW5lLicsXG4gICAgd2hlZWxDb2xvcjogJyMzNzMwQTMnLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgbmFtZTogJ0NhbGViJyxcbiAgICBzaG9ydFRhZzogJ0xvdy1JbmMgXHUyMDIyIFJ1cmFsJyxcbiAgICB3ZWFsdGg6ICdMb3ctSW5jb21lJyxcbiAgICBoZWFsdGg6ICdIZWFsdGh5JyxcbiAgICBsb2NhdGlvbjogJ1J1cmFsJyxcbiAgICBiaW86ICdMaXZlcyBpbiBhbiBhZ3JpY3VsdHVyYWwgdmFsbGV5IHdoZXJlIGpvYiBvcHRpb25zIGRlcGVuZCBvbiB3ZWF0aGVyIGFuZCBpbnRlcm5ldCBhY2Nlc3MuJyxcbiAgICB3aGVlbENvbG9yOiAnIzBGMTcyQScsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBuYW1lOiAnU29maWEnLFxuICAgIHNob3J0VGFnOiAnV2VhbHRoeSBcdTIwMjIgQ2hyb25pYycsXG4gICAgd2VhbHRoOiAnV2VhbHRoeScsXG4gICAgaGVhbHRoOiAnQ2hyb25pYyBDb25kaXRpb24nLFxuICAgIGxvY2F0aW9uOiAnU3VidXJiYW4nLFxuICAgIGJpbzogJ0hhcyBmYW1pbHkgc2F2aW5ncyB0byBoZWxwLCB5ZXQgc3RpbGwgZGVwZW5kcyBvbiByZWxpYWJsZSBtZWRpY2FsIHNwZWNpYWxpc3RzLicsXG4gICAgd2hlZWxDb2xvcjogJyMzMTJFODEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDcsXG4gICAgbmFtZTogJ05vYWgnLFxuICAgIHNob3J0VGFnOiAnTWlkZGxlIFx1MjAyMiBNb2JpbGl0eScsXG4gICAgd2VhbHRoOiAnTWlkZGxlLUNsYXNzJyxcbiAgICBoZWFsdGg6ICdNb2JpbGl0eSBEaXNhYmlsaXR5JyxcbiAgICBsb2NhdGlvbjogJ1N1YnVyYmFuJyxcbiAgICBiaW86ICdMb3ZlcyByb2JvdGljcyBhbmQgbmVlZHMgYWNjZXNzaWJsZSB0cmFuc2l0IGFuZCByYW1wcyB0byBjb21tdXRlIHRvIHNjaG9vbCBhbmQgd29yay4nLFxuICAgIHdoZWVsQ29sb3I6ICcjMUUyOTNCJyxcbiAgfSxcbiAge1xuICAgIGlkOiA4LFxuICAgIG5hbWU6ICdBbWluYScsXG4gICAgc2hvcnRUYWc6ICdMb3ctSW5jIFx1MjAyMiBDaHJvbmljJyxcbiAgICB3ZWFsdGg6ICdMb3ctSW5jb21lJyxcbiAgICBoZWFsdGg6ICdDaHJvbmljIENvbmRpdGlvbicsXG4gICAgbG9jYXRpb246ICdTdWJ1cmJhbicsXG4gICAgYmlvOiAnQnJpZ2h0IHN0dWRlbnQgd2hvc2UgZmFtaWx5IHN0cmV0Y2hlcyBldmVyeSBkb2xsYXIgdG8gcGF5IGZvciByZWd1bGFyIGNsaW5pYyB2aXNpdHMuJyxcbiAgICB3aGVlbENvbG9yOiAnIzQzMzhDQScsXG4gIH0sXG4gIHtcbiAgICBpZDogOSxcbiAgICBuYW1lOiAnTGlhbScsXG4gICAgc2hvcnRUYWc6ICdNaWRkbGUgXHUyMDIyIFJ1cmFsJyxcbiAgICB3ZWFsdGg6ICdNaWRkbGUtQ2xhc3MnLFxuICAgIGhlYWx0aDogJ0hlYWx0aHknLFxuICAgIGxvY2F0aW9uOiAnUnVyYWwnLFxuICAgIGJpbzogJ1J1bnMgYSBmYW1pbHkgcmVwYWlyIHNob3AgaW4gYSBzbWFsbCB0b3duIHRoYXQgcmVsaWVzIG9uIGdvb2QgbG9jYWwgc2Nob29scyBhbmQgYnJvYWRiYW5kLicsXG4gICAgd2hlZWxDb2xvcjogJyMxRTFCNEInLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeUVudHJ5PiA9IHtcbiAgJ1ZlaWwgb2YgSWdub3JhbmNlJzoge1xuICAgIHRlcm06ICdWZWlsIG9mIElnbm9yYW5jZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgZmFpcm5lc3MgdGhvdWdodCBleHBlcmltZW50OiBpbWFnaW5lIGRlc2lnbmluZyBzb2NpZXR5XHUyMDE5cyBydWxlcyB3aXRob3V0IGtub3dpbmcgaWYgeW91IHdpbGwgYmUgYm9ybiByaWNoIG9yIHBvb3IsIGhlYWx0aHkgb3IgZGlzYWJsZWQsIG9yIGluIGEgY2l0eSBvciBzbWFsbCB0b3duLicsXG4gICAgZXhhbXBsZTogJ0p1c3QgbGlrZSBzcGxpdHRpbmcgYSBjYWtlIGZhaXJseSBieSBoYXZpbmcgb25lIHBlcnNvbiBjdXQgdGhlIHNsaWNlcyBhbmQgdGhlIG90aGVyIHBlcnNvbiBwaWNrIGZpcnN0IScsXG4gIH0sXG4gICdMZWFzdC1BZHZhbnRhZ2VkJzoge1xuICAgIHRlcm06ICdMZWFzdC1BZHZhbnRhZ2VkJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIHBlcnNvbiBpbiBzb2NpZXR5IGZhY2luZyB0aGUgdG91Z2hlc3Qgc3RhcnRpbmcgY29uZGl0aW9ucyAoc3VjaCBhcyBsb3cgaW5jb21lLCBhIGRpc2FiaWxpdHksIG9yIGZldyBsb2NhbCBzZXJ2aWNlcykuJyxcbiAgICBleGFtcGxlOiAnQSBmYWlyIGNvbnN0aXR1dGlvbiBtYWtlcyBzdXJlIGV2ZW4gdGhlIGxlYXN0LWFkdmFudGFnZWQgY2l0aXplbiBzdGlsbCBoYXMgYSBzYWZlLCBkaWduaWZpZWQgbGlmZS4nLFxuICB9LFxuICAnUHJvZ3Jlc3NpdmUgVGF4Jzoge1xuICAgIHRlcm06ICdQcm9ncmVzc2l2ZSBUYXgnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHRheCBzeXN0ZW0gd2hlcmUgcGVvcGxlIHdpdGggaGlnaGVyIGluY29tZXMgY29udHJpYnV0ZSBhIGxhcmdlciBwZXJjZW50YWdlIHRoYW4gcGVvcGxlIHdpdGggbG93ZXIgaW5jb21lcy4nLFxuICAgIGV4YW1wbGU6ICdTb21lb25lIGVhcm5pbmcgYSBodWdlIHNhbGFyeSBwYXlzIGEgaGlnaGVyIHJhdGUgdGhhbiBhIHN0dWRlbnQgd29ya2luZyBhIHBhcnQtdGltZSBqb2IuJyxcbiAgfSxcbiAgJ0ZsYXQgVGF4Jzoge1xuICAgIHRlcm06ICdGbGF0IFRheCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgdGF4IHdoZXJlIGV2ZXJ5b25lIHBheXMgdGhlIGV4YWN0IHNhbWUgcGVyY2VudGFnZSBvZiB0aGVpciBpbmNvbWUsIG5vIG1hdHRlciBob3cgbXVjaCBvciBsaXR0bGUgdGhleSBlYXJuLicsXG4gICAgZXhhbXBsZTogJ1BheWluZyAxNSUgaHVydHMgYSBmYW1pbHkgc3RydWdnbGluZyB0byBidXkgZ3JvY2VyaWVzIG11Y2ggbW9yZSB0aGFuIGEgYmlsbGlvbmFpcmUuJyxcbiAgfSxcbiAgJ1NhZmV0eSBOZXQnOiB7XG4gICAgdGVybTogJ1NhZmV0eSBOZXQnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdQdWJsaWMgcHJvZ3JhbXMgbGlrZSBoZWFsdGhjYXJlIGNvdmVyYWdlLCBlbWVyZ2VuY3kgYWlkLCBhbmQgam9iIHJldHJhaW5pbmcgdGhhdCBjYXRjaCBmYW1pbGllcyBpZiBoYXJkIHRpbWVzIGhpdC4nLFxuICAgIGV4YW1wbGU6ICdMaWtlIGEgdHJhcGV6ZSBuZXQgYXQgYSBjaXJjdXNcdTIwMTRpdCBsZXRzIHBlb3BsZSB0YWtlIGJvbGQgbGVhcHMgd2l0aG91dCBmYWxsaW5nIGludG8gcnVpbi4nLFxuICB9LFxuICAnQnVkZ2V0IEJhbGFuY2UnOiB7XG4gICAgdGVybTogJ0J1ZGdldCBCYWxhbmNlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnUHVibGljIHRheCByZXZlbnVlIG1pbnVzIHRoZSBjb3N0IG9mIGFsbCBzY2hvb2xzLCBjbGluaWNzLCBhbmQgdHJhbnNpdCBwcm9ncmFtcy4gSXQgbXVzdCBzdGF5IGF0IDAgb3IgaGlnaGVyIHRvIGJlIHN1c3RhaW5hYmxlIScsXG4gICAgZXhhbXBsZTogJ0lmIHlvdXIgcHJvZ3JhbXMgY29zdCA3MCBjb2lucywgeW91ciB0YXhlcyBuZWVkIHRvIHJhaXNlIGF0IGxlYXN0IDcwIGNvaW5zLicsXG4gIH0sXG4gICdFY29ub21pYyBTaG9jayc6IHtcbiAgICB0ZXJtOiAnRWNvbm9taWMgU2hvY2snLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHN1ZGRlbiByZWFsLXdvcmxkIGV2ZW50XHUyMDE0bGlrZSBhIGRyb3VnaHQsIGZhY3RvcnkgYXV0b21hdGlvbiwgb3IgcmlzaW5nIG1lZGljaW5lIGNvc3RzXHUyMDE0dGhhdCB0ZXN0cyBob3cgc3Ryb25nIGEgc29jaWV0eVx1MjAxOXMgcnVsZXMgcmVhbGx5IGFyZS4nLFxuICAgIGV4YW1wbGU6ICdTdHJvbmcgc2FmZXR5IG5ldHMga2VlcCBhIHRlbXBvcmFyeSBzaG9jayBmcm9tIHR1cm5pbmcgaW50byBsaWZlbG9uZyBwb3ZlcnR5LicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgdGl0bGU6ICdXZWxjb21lIEJlaGluZCB0aGUgVmVpbCBvZiBJZ25vcmFuY2UnLFxuICAgIGJvZHk6ICdJbWFnaW5lIHdyaXRpbmcgdGhlIHJ1bGVzIGZvciBhIHdob2xlIGNvdW50cnkgQkVGT1JFIGtub3dpbmcgd2hvIHlvdSB3aWxsIGJlIGJvcm4gYXNcdTIwMTR3ZWFsdGh5IG9yIGxvdy1pbmNvbWUsIGhlYWx0aHkgb3IgZGlzYWJsZWQsIHVyYmFuIG9yIHJ1cmFsLiBUaGF0IGlzIHRoZSBWZWlsIG9mIElnbm9yYW5jZSEnLFxuICAgIGFjdGlvbkhpbnQ6ICdUYXAgXCJOZXh0IFN0ZXBcIiB0byBzZWUgaG93IHlvdXIgY2hvaWNlcyB0aWx0IHRoZSBTY2FsZXMgb2YgSnVzdGljZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdEcmFmdCBGYWlyIFJ1bGVzICYgQmFsYW5jZSB0aGUgQnVkZ2V0JyxcbiAgICBib2R5OiAnUGljayBvbmUgcG9saWN5IGluIGVhY2ggb2YgdGhlIDQgcGlsbGFycyAoVGF4ZXMsIFNjaG9vbHMsIFNhZmV0eSBOZXQsIEFjY2VzcykuIFRheGVzIHJhaXNlIHB1YmxpYyBmdW5kczsgcHJvZ3JhbXMgc3BlbmQgdGhlbS4gV2F0Y2ggdGhlIGdvbGQgQmFsYW5jZSBTY2FsZSB0aWx0IGFzIHlvdSByYWlzZSBmYWlybmVzcyB3aGlsZSBrZWVwaW5nIEJ1ZGdldCBcdTIyNjUgMCEnLFxuICAgIGFjdGlvbkhpbnQ6ICdUcnkgc2VsZWN0aW5nIGEgcG9saWN5IGNhcmQgYWJvdmUsIHRoZW4gdGFwIFwiTmV4dCBTdGVwXCIuJyxcbiAgICBoaWdobGlnaHRQaWxsYXI6ICd0YXhlcycsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1Rlc3Qgd2l0aCB0aGUgMTAtU3BpbiBCaXJ0aCBXaGVlbCcsXG4gICAgYm9keTogJ09uY2UgeW91IGxvY2sgaW4geW91ciBjb25zdGl0dXRpb24sIHRoZSBWZWlsIGxpZnRzISBZb3Ugd2lsbCBzcGluIHRoZSBSYW5kb20tQmlydGggV2hlZWwgMTAgdGltZXMgdG8gc2VlIGhvdyByZWFsIGNpdGl6ZW5zIGZhcmUuIFlvdXIgZ29hbDogbWFrZSBzdXJlIGV2ZW4gdGhlIExlYXN0LUFkdmFudGFnZWQgY2l0aXplbiByZWFjaGVzIGEgRGVjZW50IExpZmUgKDYwKykuJyxcbiAgICBhY3Rpb25IaW50OiAnVGFwIFwiU3RhcnQgRHJhZnRpbmdcIiB0byBmb3JnZSB5b3VyIGZpcnN0IGNvbnN0aXR1dGlvbiEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfUE9QVVBTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0UG9wdXA+ID0ge1xuICB3aGVlbF9pbnRybzoge1xuICAgIGlkOiAnd2hlZWxfaW50cm8nLFxuICAgIHRpdGxlOiAnVGhlIFZlaWwgSGFzIExpZnRlZCBcdTIwMTQgU3BpbiB0aGUgQmlydGggV2hlZWwhJyxcbiAgICBib2R5OiAnTm93IHdlIHRlc3QgeW91ciBjb25zdGl0dXRpb24hIEVhY2ggc3BpbiBwbGFjZXMgeW91IGludG8gYSByYW5kb20gY2l0aXplblx1MjAxOXMgc2hvZXNcdTIwMTRkaWZmZXJlbnQgd2VhbHRoLCBoZWFsdGgsIGFuZCBob21ldG93bi4nLFxuICAgIHRpcDogJ1dhdGNoIHRoZSBMZWFzdC1BZHZhbnRhZ2VkIGNpdGl6ZW4gKGxvd2VzdCBzY29yZSkuIEluIGEgZmFpciBzb2NpZXR5LCBldmVyeSBzZWF0IHNob3VsZCByZWFjaCBhdCBsZWFzdCA2MCBXZWxsYmVpbmchJyxcbiAgfSxcbiAgc2hvY2tfaW50cm86IHtcbiAgICBpZDogJ3Nob2NrX2ludHJvJyxcbiAgICB0aXRsZTogJ05ldyBDaGFsbGVuZ2U6IEVjb25vbWljIFNob2NrcyEnLFxuICAgIGJvZHk6ICdSZWFsIHNvY2lldGllcyBmYWNlIHN1cnByaXNlcyBsaWtlIGZhY3RvcnkgYXV0b21hdGlvbiwgZHJvdWdodHMsIG9yIHJpc2luZyBtZWRpY2FsIHByaWNlcy4gVGhlc2Ugc2hvY2tzIGhpdCB2dWxuZXJhYmxlIGNpdGl6ZW5zIGhhcmRlc3QuJyxcbiAgICB0aXA6ICdSZXZpZXcgdGhlIHJlZCBTaG9jayBCYW5uZXIgb24gdGhlIGxlZnQsIHRoZW4gYWRqdXN0IHlvdXIgdGF4ZXMgYW5kIHNhZmV0eSBuZXRzIHNvIG5vYm9keSBmYWxscyBiZWxvdyA2MCEnLFxuICB9LFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFBvbGljeUJ5SWQoaWQ6IHN0cmluZyk6IFBvbGljeU9wdGlvbiB7XG4gIGNvbnN0IGZvdW5kID0gUE9MSUNJRVMuZmluZCgocCkgPT4gcC5pZCA9PT0gaWQpO1xuICByZXR1cm4gZm91bmQgPz8gUE9MSUNJRVNbMF07XG59XG4iLCAiaW1wb3J0IHsgQ0lUSVpFTl9BUkNIRVRZUEVTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IEdhbWVTY3JlZW4sIFBsYXlQaGFzZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3BhcmtsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFdoZWVsSGl0UmVjdCB7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlclN0YXRlIHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBwaGFzZTogUGxheVBoYXNlO1xuICB0YXJnZXRTY2FsZVRpbHQ6IG51bWJlcjsgLy8gLTEgdG8gMVxuICBmYWlybmVzc0luZGV4OiBudW1iZXI7IC8vIDAgdG8gMTAwXG4gIGJ1ZGdldEJhbGFuY2U6IG51bWJlcjtcbiAgdmVpbFRhcmdldE9wZW46IG51bWJlcjsgLy8gMCA9IGNsb3NlZCAoYmVoaW5kIHZlaWwpLCAxID0gcGFydGVkIG9wZW5cbiAgd2hlZWxBbmdsZTogbnVtYmVyOyAvLyByYWRpYW5zXG4gIHdoZWVsU3Bpbm5pbmc6IGJvb2xlYW47XG4gIGNsYXBwZXJLaWNrOiBudW1iZXI7IC8vIDAuLjFcbiAgaGlnaGxpZ2h0ZWRTZWdtZW50OiBudW1iZXIgfCBudWxsO1xuICBzaG9ja0FjdGl2ZTogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIFZlY3RvclNjZW5lUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIC8vIFNtb290aCBzcHJpbmcgcGh5c2ljcyBmb3IgdGhlIEJhbGFuY2UgU2NhbGUgRnVsY3J1bVxuICBwcml2YXRlIHNjYWxlQW5nbGUgPSAwO1xuICBwcml2YXRlIHNjYWxlVmVsb2NpdHkgPSAwO1xuICBwcml2YXRlIHZlaWxPcGVuID0gMDtcblxuICBwcml2YXRlIG1vdGVzOiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgc3BhcmtsZXM6IFNwYXJrbGVbXSA9IFtdO1xuICBwdWJsaWMgd2hlZWxSZWN0OiBXaGVlbEhpdFJlY3QgPSB7IGN4OiAwLCBjeTogMCwgcmFkaXVzOiAwIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuaW5pdE1vdGVzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyOyBpKyspIHtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHI6IDEgKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMDgsXG4gICAgICAgIHZ5OiAtMC4wMDUgLSBNYXRoLnJhbmRvbSgpICogMC4wMTIsXG4gICAgICAgIGFscGhhOiAwLjIgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGggfHwgMTI4MDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjA7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgfVxuXG4gIHB1YmxpYyBidXJzdFNwYXJrbGVzKGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIGNvbG9yID0gJyNGREU2OEEnLCBjb3VudCA9IDIwKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIE1hdGgucmFuZG9tKCkgKiAwLjM7XG4gICAgICBjb25zdCBzcGQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiAxNDA7XG4gICAgICB0aGlzLnNwYXJrbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlciwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBTcHJpbmctZGFtcGVyIHBoeXNpY3MgZm9yIHRoZSBCYWxhbmNlIFNjYWxlIEZ1bGNydW1cbiAgICBjb25zdCB0YXJnZXRBbmdsZSA9XG4gICAgICBzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZSdcbiAgICAgICAgPyBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjkpICogMC4wOVxuICAgICAgICA6IHN0YXRlLnRhcmdldFNjYWxlVGlsdCAqIDAuMzQ7XG4gICAgY29uc3Qgc3RpZmZuZXNzID0gMjQ7XG4gICAgY29uc3QgZGFtcGluZyA9IDUuNDtcbiAgICBjb25zdCBhY2NlbCA9ICh0YXJnZXRBbmdsZSAtIHRoaXMuc2NhbGVBbmdsZSkgKiBzdGlmZm5lc3MgLSB0aGlzLnNjYWxlVmVsb2NpdHkgKiBkYW1waW5nO1xuICAgIHRoaXMuc2NhbGVWZWxvY2l0eSArPSBhY2NlbCAqIGNsYW1wZWREdDtcbiAgICB0aGlzLnNjYWxlQW5nbGUgKz0gdGhpcy5zY2FsZVZlbG9jaXR5ICogY2xhbXBlZER0O1xuXG4gICAgLy8gU21vb3RoIFZlaWwgb2YgSWdub3JhbmNlIGN1cnRhaW4gdHJhbnNpdGlvblxuICAgIGNvbnN0IHZlaWxTcGVlZCA9IDIuNjtcbiAgICB0aGlzLnZlaWxPcGVuICs9IChzdGF0ZS52ZWlsVGFyZ2V0T3BlbiAtIHRoaXMudmVpbE9wZW4pICogTWF0aC5taW4oMSwgY2xhbXBlZER0ICogdmVpbFNwZWVkKTtcblxuICAgIC8vIFVwZGF0ZSBhbWJpZW50IG1vdGVzXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZER0O1xuICAgICAgbS55ICs9IG0udnkgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAobS55IDwgLTAuMDQpIHtcbiAgICAgICAgbS55ID0gMS4wNDtcbiAgICAgICAgbS54ID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIH1cbiAgICAgIGlmIChtLnggPCAtMC4wNCkgbS54ID0gMS4wNDtcbiAgICAgIGlmIChtLnggPiAxLjA0KSBtLnggPSAtMC4wNDtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc3BhcmtsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtsZXNbaV07XG4gICAgICBzLmxpZmUgKz0gY2xhbXBlZER0O1xuICAgICAgcy54ICs9IHMudnggKiBjbGFtcGVkRHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGNsYW1wZWREdDtcbiAgICAgIHMudnggKj0gMC45NTtcbiAgICAgIHMudnkgKj0gMC45NTtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd1NhY3JlZEdlb21ldHJ5KGN0eCk7XG4gICAgdGhpcy5kcmF3TW90ZXMoY3R4KTtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSB0aGlzLmhlaWdodCA+IHRoaXMud2lkdGggJiYgdGhpcy53aWR0aCA8IDcwMDtcbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gdGhpcy5oZWlnaHQgPCA0NjAgJiYgdGhpcy53aWR0aCA+IHRoaXMuaGVpZ2h0O1xuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgY29uc3Qgc2NhbGVYID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IGlzU2hvcnRMYW5kc2NhcGUgPyB0aGlzLmhlaWdodCAqIDAuMjggOiBpc1BvcnRyYWl0ID8gdGhpcy5oZWlnaHQgKiAwLjMxIDogdGhpcy5oZWlnaHQgKiAwLjMzO1xuICAgICAgY29uc3Qgc2NhbGVTaXplID0gTWF0aC5taW4odGhpcy53aWR0aCAqIDAuMzIsIHRoaXMuaGVpZ2h0ICogMC4zMywgMjA1KTtcbiAgICAgIHRoaXMuZHJhd0JhbGFuY2VTY2FsZShjdHgsIHNjYWxlWCwgc2NhbGVZLCBzY2FsZVNpemUsIHN0YXRlKTtcbiAgICAgIHRoaXMuZHJhd1ZlaWxDdXJ0YWluKGN0eCwgMSAtIHRoaXMudmVpbE9wZW4pO1xuICAgICAgdGhpcy53aGVlbFJlY3QgPSB7IGN4OiAwLCBjeTogMCwgcmFkaXVzOiAwIH07XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5waGFzZSA9PT0gJ3Rlc3RpbmcnKSB7XG4gICAgICAvLyBXaGVlbCB0YWtlcyBjZW50ZXItbGVmdCBoZXJvIHNwYWNlOyBzdWJ0bGUgc2NhbGUgc2l0cyBiZWhpbmQvYWJvdmVcbiAgICAgIGNvbnN0IHdoZWVsQ3ggPSBpc1BvcnRyYWl0ID8gdGhpcy53aWR0aCAqIDAuNSA6IHRoaXMud2lkdGggKiAwLjI3O1xuICAgICAgY29uc3Qgd2hlZWxDeSA9IGlzUG9ydHJhaXQgPyB0aGlzLmhlaWdodCAqIDAuMjk1IDogdGhpcy5oZWlnaHQgKiAwLjQ5O1xuICAgICAgY29uc3Qgd2hlZWxSYWRpdXMgPSBpc1BvcnRyYWl0XG4gICAgICAgID8gTWF0aC5taW4odGhpcy53aWR0aCAqIDAuMjUsIHRoaXMuaGVpZ2h0ICogMC4xMiwgOTgpXG4gICAgICAgIDogaXNTaG9ydExhbmRzY2FwZVxuICAgICAgICA/IE1hdGgubWluKHRoaXMud2lkdGggKiAwLjE4LCB0aGlzLmhlaWdodCAqIDAuMzMsIDEyNSlcbiAgICAgICAgOiBNYXRoLm1pbih0aGlzLndpZHRoICogMC4yMSwgdGhpcy5oZWlnaHQgKiAwLjMxLCAxOTIpO1xuXG4gICAgICB0aGlzLndoZWVsUmVjdCA9IHsgY3g6IHdoZWVsQ3gsIGN5OiB3aGVlbEN5LCByYWRpdXM6IHdoZWVsUmFkaXVzIH07XG4gICAgICB0aGlzLmRyYXdCaXJ0aFdoZWVsKGN0eCwgd2hlZWxDeCwgd2hlZWxDeSwgd2hlZWxSYWRpdXMsIHN0YXRlKTtcbiAgICAgIGlmICh0aGlzLnZlaWxPcGVuIDwgMC45OCkge1xuICAgICAgICB0aGlzLmRyYXdWZWlsQ3VydGFpbihjdHgsIDEgLSB0aGlzLnZlaWxPcGVuKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRHJhZnRpbmcsIFJldmlldywgb3IgQ29tcGxldGU6IHByb21pbmVudCBhbmltYXRlZCBCYWxhbmNlIFNjYWxlIEZ1bGNydW1cbiAgICAgIGNvbnN0IHNjYWxlWCA9IGlzUG9ydHJhaXQgPyB0aGlzLndpZHRoICogMC41IDogdGhpcy53aWR0aCAqIDAuMjM7XG4gICAgICBjb25zdCBzY2FsZVkgPSBpc1BvcnRyYWl0ID8gdGhpcy5oZWlnaHQgKiAwLjIyIDogdGhpcy5oZWlnaHQgKiAwLjQ0O1xuICAgICAgY29uc3Qgc2NhbGVTaXplID0gaXNQb3J0cmFpdFxuICAgICAgICA/IE1hdGgubWluKHRoaXMud2lkdGggKiAwLjI3LCB0aGlzLmhlaWdodCAqIDAuMTUsIDExNSlcbiAgICAgICAgOiBpc1Nob3J0TGFuZHNjYXBlXG4gICAgICAgID8gTWF0aC5taW4odGhpcy53aWR0aCAqIDAuMTcsIHRoaXMuaGVpZ2h0ICogMC4yOCwgMTEwKVxuICAgICAgICA6IE1hdGgubWluKHRoaXMud2lkdGggKiAwLjE5LCB0aGlzLmhlaWdodCAqIDAuMjgsIDE3OCk7XG4gICAgICB0aGlzLmRyYXdCYWxhbmNlU2NhbGUoY3R4LCBzY2FsZVgsIHNjYWxlWSwgc2NhbGVTaXplLCBzdGF0ZSk7XG4gICAgICB0aGlzLmRyYXdWZWlsQ3VydGFpbihjdHgsICgxIC0gdGhpcy52ZWlsT3BlbikgKiAwLjcyKTtcbiAgICAgIHRoaXMud2hlZWxSZWN0ID0geyBjeDogMCwgY3k6IDAsIHJhZGl1czogMCB9O1xuICAgIH1cblxuICAgIHRoaXMuZHJhd1NwYXJrbGVzKGN0eCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tkcm9wKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNDIsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuMzIsXG4gICAgICAyMCxcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuODUsXG4gICAgKTtcbiAgICBpZiAoc3RhdGUuc2hvY2tBY3RpdmUgJiYgc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMkUxQTQ3Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzFFMUI0QicpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwQjExMjAnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMyMzIwNUQnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTIsICcjMTUxOTNCJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzBBMEYyNCcpO1xuICAgIH1cbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2FjcmVkR2VvbWV0cnkoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC40ODtcbiAgICBjb25zdCBtYXhSID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC41NTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4wOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDw9IDM7IGkrKykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIG1heFIgKiAoaSAqIDAuMzQpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU2xvd2x5IHJvdGF0aW5nIGNvbXBhc3MgdGlja3NcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnJvdGF0ZSh0aGlzLnRpbWUgKiAwLjAzKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTMsIDIzMCwgMTM4LCAwLjA3KSc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyAxMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oTWF0aC5jb3MoYSkgKiBtYXhSICogMC4zNCwgTWF0aC5zaW4oYSkgKiBtYXhSICogMC4zNCk7XG4gICAgICBjdHgubGluZVRvKE1hdGguY29zKGEpICogbWF4UiAqIDEuMDIsIE1hdGguc2luKGEpICogbWF4UiAqIDEuMDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TW90ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAyLjEgKyBtLnBoYXNlKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTMsIDIzMCwgMTM4LCAke20uYWxwaGEgKiB0d2lua2xlfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhtLnggKiB0aGlzLndpZHRoLCBtLnkgKiB0aGlzLmhlaWdodCwgbS5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFsYW5jZVNjYWxlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICAgc3RhdGU6IFJlbmRlclN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcblxuICAgIC8vIEF1cmEgZ2xvdyBiZWhpbmQgZnVsY3J1bSByZWZsZWN0aW5nIGZhaXJuZXNzL2JhbGFuY2VcbiAgICBjb25zdCBpc0JhbGFuY2VkID0gTWF0aC5hYnModGhpcy5zY2FsZUFuZ2xlKSA8IDAuMDggJiYgc3RhdGUuYnVkZ2V0QmFsYW5jZSA+PSAwICYmIHN0YXRlLmZhaXJuZXNzSW5kZXggPj0gNjA7XG4gICAgY29uc3QgYXVyYUNvbG9yID1cbiAgICAgIHN0YXRlLmJ1ZGdldEJhbGFuY2UgPCAwXG4gICAgICAgID8gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC4yNCknXG4gICAgICAgIDogaXNCYWxhbmNlZFxuICAgICAgICA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4yNCknXG4gICAgICAgIDogJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjIyKSc7XG5cbiAgICBjb25zdCBhdXJhID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIC1zaXplICogMC4xLCBzaXplICogMC4xLCAwLCAtc2l6ZSAqIDAuMSwgc2l6ZSAqIDEuMTUpO1xuICAgIGF1cmEuYWRkQ29sb3JTdG9wKDAsIGF1cmFDb2xvcik7XG4gICAgYXVyYS5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTUsIDIzLCA0MiwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYXVyYTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAtc2l6ZSAqIDAuMSwgc2l6ZSAqIDEuMTUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQmFzZSBwZWRlc3RhbFxuICAgIGNvbnN0IGJhc2VZID0gc2l6ZSAqIDAuNjI7XG4gICAgY29uc3QgZ29sZEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoLXNpemUgKiAwLjQ1LCBiYXNlWSAtIDIwLCBzaXplICogMC40NSwgYmFzZVkgKyAxNCk7XG4gICAgZ29sZEdyYWQuYWRkQ29sb3JTdG9wKDAsICcjQjQ1MzA5Jyk7XG4gICAgZ29sZEdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyNGREU2OEEnKTtcbiAgICBnb2xkR3JhZC5hZGRDb2xvclN0b3AoMSwgJyNCNDUzMDknKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBnb2xkR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCgtc2l6ZSAqIDAuNDIsIGJhc2VZLCBzaXplICogMC44NCwgc2l6ZSAqIDAuMSwgNik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KC1zaXplICogMC4yNiwgYmFzZVkgLSBzaXplICogMC4wOCwgc2l6ZSAqIDAuNTIsIHNpemUgKiAwLjA5LCA1KTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQ2VudHJhbCBGdWxjcnVtIFBpbGxhclxuICAgIGNvbnN0IHBpbGxhclRvcFkgPSAtc2l6ZSAqIDAuNDg7XG4gICAgY29uc3QgcGlsbGFyR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgtMTAsIHBpbGxhclRvcFksIDEwLCBiYXNlWSk7XG4gICAgcGlsbGFyR3JhZC5hZGRDb2xvclN0b3AoMCwgJyNGREU2OEEnKTtcbiAgICBwaWxsYXJHcmFkLmFkZENvbG9yU3RvcCgwLjUsICcjRjU5RTBCJyk7XG4gICAgcGlsbGFyR3JhZC5hZGRDb2xvclN0b3AoMSwgJyM5MjQwMEUnKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBwaWxsYXJHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKC1zaXplICogMC4wNCwgcGlsbGFyVG9wWSk7XG4gICAgY3R4LmxpbmVUbyhzaXplICogMC4wNCwgcGlsbGFyVG9wWSk7XG4gICAgY3R4LmxpbmVUbyhzaXplICogMC4wOCwgYmFzZVkgLSBzaXplICogMC4wNyk7XG4gICAgY3R4LmxpbmVUbygtc2l6ZSAqIDAuMDgsIGJhc2VZIC0gc2l6ZSAqIDAuMDcpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRnVsY3J1bSBQaXZvdCBDcmVzdFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFFMUI0Qic7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNGREU2OEEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgcGlsbGFyVG9wWSwgc2l6ZSAqIDAuMDksIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElubmVyIGdsb3dpbmcgZGlhbW9uZCBhdCBmdWxjcnVtXG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzQmFsYW5jZWQgPyAnIzM0RDM5OScgOiBzdGF0ZS5idWRnZXRCYWxhbmNlIDwgMCA/ICcjRkI3MTg1JyA6ICcjRkRFNjhBJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCBwaWxsYXJUb3BZIC0gc2l6ZSAqIDAuMDQ1KTtcbiAgICBjdHgubGluZVRvKHNpemUgKiAwLjA0NSwgcGlsbGFyVG9wWSk7XG4gICAgY3R4LmxpbmVUbygwLCBwaWxsYXJUb3BZICsgc2l6ZSAqIDAuMDQ1KTtcbiAgICBjdHgubGluZVRvKC1zaXplICogMC4wNDUsIHBpbGxhclRvcFkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gVGlsdGluZyBCZWFtXG4gICAgY29uc3QgYmVhbUhhbGYgPSBzaXplICogMC43ODtcbiAgICBjb25zdCBsZWZ0WCA9IC1NYXRoLmNvcyh0aGlzLnNjYWxlQW5nbGUpICogYmVhbUhhbGY7XG4gICAgY29uc3QgbGVmdFkgPSBwaWxsYXJUb3BZIC0gTWF0aC5zaW4odGhpcy5zY2FsZUFuZ2xlKSAqIGJlYW1IYWxmO1xuICAgIGNvbnN0IHJpZ2h0WCA9IE1hdGguY29zKHRoaXMuc2NhbGVBbmdsZSkgKiBiZWFtSGFsZjtcbiAgICBjb25zdCByaWdodFkgPSBwaWxsYXJUb3BZICsgTWF0aC5zaW4odGhpcy5zY2FsZUFuZ2xlKSAqIGJlYW1IYWxmO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKDAsIHBpbGxhclRvcFkpO1xuICAgIGN0eC5yb3RhdGUodGhpcy5zY2FsZUFuZ2xlKTtcbiAgICBjb25zdCBiZWFtR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgtYmVhbUhhbGYsIC02LCBiZWFtSGFsZiwgNik7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAsICcjRjU5RTBCJyk7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyNGRUYzQzcnKTtcbiAgICBiZWFtR3JhZC5hZGRDb2xvclN0b3AoMSwgJyNGNTlFMEInKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBiZWFtR3JhZDtcbiAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoNCwgc2l6ZSAqIDAuMDQ1KTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLWJlYW1IYWxmLCAwKTtcbiAgICBjdHgubGluZVRvKGJlYW1IYWxmLCAwKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEZWNvcmF0aXZlIGVuZCBmaW5pYWxzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkRFNjhBJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygtYmVhbUhhbGYsIDAsIHNpemUgKiAwLjA0NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5hcmMoYmVhbUhhbGYsIDAsIHNpemUgKiAwLjA0NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIExlZnQgUGFuIChcIkZhaXJuZXNzXCIpICYgUmlnaHQgUGFuIChcIlByb3NwZXJpdHlcIilcbiAgICB0aGlzLmRyYXdTY2FsZVBhbihjdHgsIGxlZnRYLCBsZWZ0WSwgc2l6ZSwgJ0ZhaXJuZXNzJywgJyNGREU2OEEnKTtcbiAgICB0aGlzLmRyYXdTY2FsZVBhbihjdHgsIHJpZ2h0WCwgcmlnaHRZLCBzaXplLCAnUHJvc3Blcml0eScsICcjOTNDNUZEJyk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2NhbGVQYW4oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgYW5jaG9yWDogbnVtYmVyLFxuICAgIGFuY2hvclk6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICAgbGFiZWw6IHN0cmluZyxcbiAgICBhY2NlbnQ6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY2hhaW5MZW4gPSBzaXplICogMC40NDtcbiAgICBjb25zdCBwYW5XID0gc2l6ZSAqIDAuNDI7XG4gICAgY29uc3QgcGFuWSA9IGFuY2hvclkgKyBjaGFpbkxlbjtcblxuICAgIC8vIEhhbmdpbmcgY2hhaW5zXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUzLCAyMzAsIDEzOCwgMC43MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oYW5jaG9yWCwgYW5jaG9yWSk7XG4gICAgY3R4LmxpbmVUbyhhbmNob3JYIC0gcGFuVyAqIDAuNDUsIHBhblkpO1xuICAgIGN0eC5tb3ZlVG8oYW5jaG9yWCwgYW5jaG9yWSk7XG4gICAgY3R4LmxpbmVUbyhhbmNob3JYICsgcGFuVyAqIDAuNDUsIHBhblkpO1xuICAgIGN0eC5tb3ZlVG8oYW5jaG9yWCwgYW5jaG9yWSk7XG4gICAgY3R4LmxpbmVUbyhhbmNob3JYLCBwYW5ZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEaXNoIGJvd2xcbiAgICBjb25zdCBkaXNoR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChhbmNob3JYIC0gcGFuVyAqIDAuNSwgcGFuWSwgYW5jaG9yWCArIHBhblcgKiAwLjUsIHBhblkgKyBzaXplICogMC4xNCk7XG4gICAgZGlzaEdyYWQuYWRkQ29sb3JTdG9wKDAsICcjQjQ1MzA5Jyk7XG4gICAgZGlzaEdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyNGREU2OEEnKTtcbiAgICBkaXNoR3JhZC5hZGRDb2xvclN0b3AoMSwgJyNCNDUzMDknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZGlzaEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oYW5jaG9yWCAtIHBhblcgKiAwLjUyLCBwYW5ZKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhhbmNob3JYLCBwYW5ZICsgc2l6ZSAqIDAuMiwgYW5jaG9yWCArIHBhblcgKiAwLjUyLCBwYW5ZKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN1YnRsZSBnbG93aW5nIG9yYiByZXN0aW5nIG9uIHBhblxuICAgIGN0eC5maWxsU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhhbmNob3JYLCBwYW5ZIC0gc2l6ZSAqIDAuMDQsIHNpemUgKiAwLjEyLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgLy8gTGFiZWwgYmVsb3cgcGFuXG4gICAgaWYgKHNpemUgPj0gOTUpIHtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDExLCBNYXRoLnJvdW5kKHNpemUgKiAwLjA4NSkpfXB4IFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTQsIDI1MiwgMjMyLCAwLjg4KSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIGFuY2hvclgsIHBhblkgKyBzaXplICogMC4yMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VmVpbEN1cnRhaW4oY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGludGVuc2l0eTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGludGVuc2l0eSA8PSAwLjAyKSByZXR1cm47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBpbnRlbnNpdHk7XG5cbiAgICAvLyBMZWZ0IGFuZCByaWdodCBmbG93aW5nIHRyYW5zbHVjZW50IHNpbGsgY3VydGFpbnMgdGhhdCBwYXJ0IG91dHdhcmQgYXMgdmVpbE9wZW4gaW5jcmVhc2VzXG4gICAgY29uc3Qgb3Blbk9mZnNldCA9ICgxIC0gaW50ZW5zaXR5KSAqIHRoaXMud2lkdGggKiAwLjUyO1xuXG4gICAgZm9yIChsZXQgc2lkZSA9IC0xOyBzaWRlIDw9IDE7IHNpZGUgKz0gMikge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IGJhc2VYID0gc2lkZSA9PT0gLTEgPyAtb3Blbk9mZnNldCA6IHRoaXMud2lkdGggKyBvcGVuT2Zmc2V0O1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChcbiAgICAgICAgc2lkZSA9PT0gLTEgPyBiYXNlWCA6IGJhc2VYIC0gdGhpcy53aWR0aCAqIDAuNDUsXG4gICAgICAgIDAsXG4gICAgICAgIHNpZGUgPT09IC0xID8gYmFzZVggKyB0aGlzLndpZHRoICogMC40NSA6IGJhc2VYLFxuICAgICAgICAwLFxuICAgICAgKTtcbiAgICAgIGlmIChzaWRlID09PSAtMSkge1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgzMCwgMjcsIDc1LCAwLjUyKScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjcsICdyZ2JhKDY3LCA1NiwgMjAyLCAwLjE4KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDUsIDE1OCwgMTEsIDApJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDUsIDE1OCwgMTEsIDApJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMywgJ3JnYmEoNjcsIDU2LCAyMDIsIDAuMTgpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDMwLCAyNywgNzUsIDAuNTIpJyk7XG4gICAgICB9XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3QgZWRnZVN0YXJ0ID0gc2lkZSA9PT0gLTEgPyBiYXNlWCA6IGJhc2VYO1xuICAgICAgY3R4Lm1vdmVUbyhlZGdlU3RhcnQsIDApO1xuICAgICAgZm9yIChsZXQgeSA9IDA7IHkgPD0gdGhpcy5oZWlnaHQ7IHkgKz0gMjgpIHtcbiAgICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHkgKiAwLjAxMiArIHRoaXMudGltZSAqIDEuNCArIHNpZGUpICogMTg7XG4gICAgICAgIGNvbnN0IHggPVxuICAgICAgICAgIHNpZGUgPT09IC0xXG4gICAgICAgICAgICA/IGJhc2VYICsgdGhpcy53aWR0aCAqIDAuMzYgKyB3YXZlXG4gICAgICAgICAgICA6IGJhc2VYIC0gdGhpcy53aWR0aCAqIDAuMzYgKyB3YXZlO1xuICAgICAgICBjdHgubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgY3R4LmxpbmVUbyhlZGdlU3RhcnQsIHRoaXMuaGVpZ2h0KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIEdvbGRlbiBzaGltbWVyaW5nIHRocmVhZCBhbG9uZyBjdXJ0YWluIGhlbVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUzLCAyMzAsIDEzOCwgMC4yOCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IHRoaXMuaGVpZ2h0OyB5ICs9IDI0KSB7XG4gICAgICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih5ICogMC4wMTIgKyB0aGlzLnRpbWUgKiAxLjQgKyBzaWRlKSAqIDE4O1xuICAgICAgICBjb25zdCB4ID1cbiAgICAgICAgICBzaWRlID09PSAtMVxuICAgICAgICAgICAgPyBiYXNlWCArIHRoaXMud2lkdGggKiAwLjM2ICsgd2F2ZVxuICAgICAgICAgICAgOiBiYXNlWCAtIHRoaXMud2lkdGggKiAwLjM2ICsgd2F2ZTtcbiAgICAgICAgaWYgKHkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JpcnRoV2hlZWwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIHN0YXRlOiBSZW5kZXJTdGF0ZSxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY291bnQgPSBDSVRJWkVOX0FSQ0hFVFlQRVMubGVuZ3RoO1xuICAgIGNvbnN0IHNlZ0FuZ2xlID0gKE1hdGguUEkgKiAyKSAvIGNvdW50O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG5cbiAgICAvLyBPdXRlciBnbG93XG4gICAgY29uc3QgZ2xvdyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByYWRpdXMgKiAwLjcsIDAsIDAsIHJhZGl1cyAqIDEuMjUpO1xuICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4yNSknKTtcbiAgICBnbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNSwgMjMsIDQyLCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJhZGl1cyAqIDEuMjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gUm90YXRpbmcgd2hlZWwgYm9keVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnJvdGF0ZShzdGF0ZS53aGVlbEFuZ2xlKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYTAgPSBpICogc2VnQW5nbGUgLSBNYXRoLlBJIC8gMjtcbiAgICAgIGNvbnN0IGExID0gYTAgKyBzZWdBbmdsZTtcbiAgICAgIGNvbnN0IGNpdGl6ZW4gPSBDSVRJWkVOX0FSQ0hFVFlQRVNbaV07XG4gICAgICBjb25zdCBpc0hpZ2hsaWdodCA9IHN0YXRlLmhpZ2hsaWdodGVkU2VnbWVudCA9PT0gaTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzLCBhMCwgYTEpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNIaWdobGlnaHQgPyAnI0I0NTMwOScgOiBjaXRpemVuLndoZWVsQ29sb3I7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hpZ2hsaWdodCA/ICcjRkRFNjhBJyA6ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC40NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzSGlnaGxpZ2h0ID8gMi41IDogMS4yO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTZWdtZW50IHRleHRcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgucm90YXRlKGEwICsgc2VnQW5nbGUgKiAwLjUpO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNIaWdobGlnaHQgPyAnI0ZFRkNFOCcgOiAnI0ZERTY4QSc7XG4gICAgICBjb25zdCBmb250U2l6ZSA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbigxMywgTWF0aC5yb3VuZChyYWRpdXMgKiAwLjA4KSkpO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWZgO1xuICAgICAgY3R4LmZpbGxUZXh0KGNpdGl6ZW4ubmFtZSwgcmFkaXVzIC0gMTQsIC00KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMDMsIDIxMywgMjI1LCAwLjg1KSc7XG4gICAgICBjdHguZm9udCA9IGA0MDAgJHtNYXRoLm1heCg4LCBmb250U2l6ZSAtIDIpfXB4IFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmYDtcbiAgICAgIGNvbnN0IHNob3J0V2VhbHRoID0gY2l0aXplbi53ZWFsdGggPT09ICdNaWRkbGUtQ2xhc3MnID8gJ01pZCcgOiBjaXRpemVuLndlYWx0aCA9PT0gJ0xvdy1JbmNvbWUnID8gJ0xvdycgOiAnV2VhbHRoeSc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7c2hvcnRXZWFsdGh9IFx1MjAyMiAke2NpdGl6ZW4ubG9jYXRpb24uc2xpY2UoMCwgMyl9YCwgcmFkaXVzIC0gMTQsIDgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBCcmFzcyBvdXRlciByaW1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0Y1OUUwQic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDUsIHJhZGl1cyAqIDAuMDQ1KTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyAxMCBnb2xkZW4gcmltIHBlZ3NcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBpICogc2VnQW5nbGUgLSBNYXRoLlBJIC8gMjtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZERTY4QSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKE1hdGguY29zKGEpICogcmFkaXVzLCBNYXRoLnNpbihhKSAqIHJhZGl1cywgTWF0aC5tYXgoMywgcmFkaXVzICogMC4wMjQpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7IC8vIGVuZCByb3RhdGluZyBib2R5XG5cbiAgICAvLyBDZW50ZXIgaHViIGJ1dHRvblxuICAgIGNvbnN0IGh1YlIgPSBNYXRoLm1heCgyNCwgcmFkaXVzICogMC4yMik7XG4gICAgY29uc3QgaHViR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgtNCwgLTQsIDIsIDAsIDAsIGh1YlIpO1xuICAgIGh1YkdyYWQuYWRkQ29sb3JTdG9wKDAsICcjRkRFNjhBJyk7XG4gICAgaHViR3JhZC5hZGRDb2xvclN0b3AoMC42NSwgJyNGNTlFMEInKTtcbiAgICBodWJHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzkyNDAwRScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBodWJHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIGh1YlIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMEYxNzJBJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBGMTcyQSc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTEsIE1hdGgucm91bmQoaHViUiAqIDAuNDIpKX1weCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoc3RhdGUud2hlZWxTcGlubmluZyA/ICcuLi4nIDogJ1NQSU4nLCAwLCAxKTtcblxuICAgIC8vIFRvcCBQb2ludGVyIENsYXBwZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoMCwgLXJhZGl1cyAtIDYpO1xuICAgIGN0eC5yb3RhdGUoLXN0YXRlLmNsYXBwZXJLaWNrICogMC40Mik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkRFNjhBJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzkyNDAwRSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgMjIpO1xuICAgIGN0eC5saW5lVG8oLTEyLCAtNCk7XG4gICAgY3R4LmxpbmVUbygxMiwgLTQpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NwYXJrbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcy5saWZlIC8gcy5tYXhMaWZlO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBhbHBoYSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCwgcy55LCBzLnNpemUgKiBhbHBoYSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENJVElaRU5fQVJDSEVUWVBFUywgZ2V0UG9saWN5QnlJZCB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBDaXRpemVuQXJjaGV0eXBlLFxuICBDaXRpemVuT3V0Y29tZSxcbiAgQ29uc3RpdHV0aW9uTWV0cmljcyxcbiAgRWNvbm9taWNTaG9jayxcbiAgTWVudG9yVmVyZGljdCxcbiAgUGlsbGFySWQsXG4gIFBvbGljeVNlbGVjdGlvbixcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGNsYW1wKHZhbDogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIE1hdGgucm91bmQodmFsKSkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVDaXRpemVuKFxuICBhcmNoZXR5cGU6IENpdGl6ZW5BcmNoZXR5cGUsXG4gIHBvbGljaWVzOiBQb2xpY3lTZWxlY3Rpb24sXG4gIHNob2NrOiBFY29ub21pY1Nob2NrLFxuKTogQ2l0aXplbk91dGNvbWUge1xuICAvLyAxLiBFZHVjYXRpb24gQWNjZXNzICgwLTEwMClcbiAgbGV0IGVkdSA9IDU1O1xuICBpZiAoYXJjaGV0eXBlLndlYWx0aCA9PT0gJ1dlYWx0aHknKSBlZHUgKz0gMzA7XG4gIGVsc2UgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdNaWRkbGUtQ2xhc3MnKSBlZHUgKz0gMTI7XG4gIGVsc2UgZWR1IC09IDE0O1xuXG4gIGlmIChhcmNoZXR5cGUubG9jYXRpb24gPT09ICdSdXJhbCcpIGVkdSAtPSAxNDtcbiAgZWxzZSBpZiAoYXJjaGV0eXBlLmxvY2F0aW9uID09PSAnVXJiYW4nKSBlZHUgKz0gNDtcblxuICBpZiAoYXJjaGV0eXBlLmhlYWx0aCA9PT0gJ01vYmlsaXR5IERpc2FiaWxpdHknKSBlZHUgLT0gMTA7XG5cbiAgaWYgKHBvbGljaWVzLnNjaG9vbHMgPT09ICdzY2hvb2xfbG9jYWwnKSB7XG4gICAgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdXZWFsdGh5JykgZWR1ICs9IDEwO1xuICAgIGVsc2UgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdMb3ctSW5jb21lJyB8fCBhcmNoZXR5cGUubG9jYXRpb24gPT09ICdSdXJhbCcpIGVkdSAtPSAxMjtcbiAgfSBlbHNlIGlmIChwb2xpY2llcy5zY2hvb2xzID09PSAnc2Nob29sX2VxdWFsaXplZCcpIHtcbiAgICBlZHUgKz0gYXJjaGV0eXBlLndlYWx0aCA9PT0gJ0xvdy1JbmNvbWUnIHx8IGFyY2hldHlwZS5sb2NhdGlvbiA9PT0gJ1J1cmFsJyA/IDIwIDogODtcbiAgfSBlbHNlIGlmIChwb2xpY2llcy5zY2hvb2xzID09PSAnc2Nob29sX2dyYW50cycpIHtcbiAgICBlZHUgKz0gYXJjaGV0eXBlLndlYWx0aCA9PT0gJ0xvdy1JbmNvbWUnIHx8IGFyY2hldHlwZS5sb2NhdGlvbiA9PT0gJ1J1cmFsJyA/IDMyIDogMTI7XG4gIH1cblxuICBpZiAocG9saWNpZXMuYWNjZXNzaWJpbGl0eSA9PT0gJ2FjY2Vzc19hZGEnKSB7XG4gICAgaWYgKGFyY2hldHlwZS5sb2NhdGlvbiA9PT0gJ1J1cmFsJyB8fCBhcmNoZXR5cGUuaGVhbHRoID09PSAnTW9iaWxpdHkgRGlzYWJpbGl0eScpIGVkdSArPSAxMDtcbiAgfSBlbHNlIGlmIChwb2xpY2llcy5hY2Nlc3NpYmlsaXR5ID09PSAnYWNjZXNzX3VuaXZlcnNhbCcpIHtcbiAgICBpZiAoYXJjaGV0eXBlLmxvY2F0aW9uID09PSAnUnVyYWwnIHx8IGFyY2hldHlwZS5oZWFsdGggPT09ICdNb2JpbGl0eSBEaXNhYmlsaXR5JykgZWR1ICs9IDE2O1xuICB9XG5cbiAgLy8gMi4gSGVhbHRoY2FyZSBTZWN1cml0eSAoMC0xMDApXG4gIGxldCBoZWFsdGggPSA2MDtcbiAgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdXZWFsdGh5JykgaGVhbHRoICs9IDI0O1xuICBlbHNlIGlmIChhcmNoZXR5cGUud2VhbHRoID09PSAnTWlkZGxlLUNsYXNzJykgaGVhbHRoICs9IDY7XG4gIGVsc2UgaGVhbHRoIC09IDE2O1xuXG4gIGlmIChhcmNoZXR5cGUuaGVhbHRoID09PSAnQ2hyb25pYyBDb25kaXRpb24nKSBoZWFsdGggLT0gMjY7XG4gIGVsc2UgaWYgKGFyY2hldHlwZS5oZWFsdGggPT09ICdNb2JpbGl0eSBEaXNhYmlsaXR5JykgaGVhbHRoIC09IDE2O1xuXG4gIGlmIChhcmNoZXR5cGUubG9jYXRpb24gPT09ICdSdXJhbCcpIGhlYWx0aCAtPSA4O1xuXG4gIGlmIChwb2xpY2llcy5oZWFsdGhjYXJlID09PSAnaGVhbHRoX3ByaXZhdGUnKSB7XG4gICAgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdXZWFsdGh5JykgaGVhbHRoICs9IDg7XG4gICAgZWxzZSBpZiAoYXJjaGV0eXBlLmhlYWx0aCAhPT0gJ0hlYWx0aHknKSBoZWFsdGggLT0gMTQ7XG4gIH0gZWxzZSBpZiAocG9saWNpZXMuaGVhbHRoY2FyZSA9PT0gJ2hlYWx0aF9mbG9vcicpIHtcbiAgICBoZWFsdGggKz0gYXJjaGV0eXBlLndlYWx0aCA9PT0gJ0xvdy1JbmNvbWUnID8gMjIgOiAxMjtcbiAgICBpZiAoYXJjaGV0eXBlLmhlYWx0aCAhPT0gJ0hlYWx0aHknKSBoZWFsdGggKz0gMTI7XG4gIH0gZWxzZSBpZiAocG9saWNpZXMuaGVhbHRoY2FyZSA9PT0gJ2hlYWx0aF91bml2ZXJzYWwnKSB7XG4gICAgaGVhbHRoICs9IDI4O1xuICAgIGlmIChhcmNoZXR5cGUuaGVhbHRoICE9PSAnSGVhbHRoeScpIGhlYWx0aCArPSAyMDtcbiAgfVxuXG4gIGlmIChwb2xpY2llcy5hY2Nlc3NpYmlsaXR5ID09PSAnYWNjZXNzX2FkYScpIHtcbiAgICBpZiAoYXJjaGV0eXBlLmhlYWx0aCA9PT0gJ01vYmlsaXR5IERpc2FiaWxpdHknIHx8IGFyY2hldHlwZS5sb2NhdGlvbiA9PT0gJ1J1cmFsJykgaGVhbHRoICs9IDg7XG4gIH0gZWxzZSBpZiAocG9saWNpZXMuYWNjZXNzaWJpbGl0eSA9PT0gJ2FjY2Vzc191bml2ZXJzYWwnKSB7XG4gICAgaWYgKGFyY2hldHlwZS5oZWFsdGggPT09ICdNb2JpbGl0eSBEaXNhYmlsaXR5JyB8fCBhcmNoZXR5cGUubG9jYXRpb24gPT09ICdSdXJhbCcpIGhlYWx0aCArPSAxNjtcbiAgfVxuXG4gIC8vIEFwcGx5IHNob2NrIHBlbmFsdGllcyB0byBoZWFsdGggKG1pdGlnYXRlZCBieSBVbml2ZXJzYWwgQ2FyZSAvIEZ1bGwgSW5jbHVzaW9uKVxuICBpZiAoYXJjaGV0eXBlLmhlYWx0aCA9PT0gJ0Nocm9uaWMgQ29uZGl0aW9uJyAmJiBzaG9jay5oZWFsdGhQZW5hbHR5Q2hyb25pYyA+IDApIHtcbiAgICBjb25zdCBtaXRpZ2F0aW9uID0gcG9saWNpZXMuaGVhbHRoY2FyZSA9PT0gJ2hlYWx0aF91bml2ZXJzYWwnID8gMC43NSA6IHBvbGljaWVzLmhlYWx0aGNhcmUgPT09ICdoZWFsdGhfZmxvb3InID8gMC4zNSA6IDA7XG4gICAgaGVhbHRoIC09IHNob2NrLmhlYWx0aFBlbmFsdHlDaHJvbmljICogKDEgLSBtaXRpZ2F0aW9uKTtcbiAgfVxuICBpZiAoYXJjaGV0eXBlLmhlYWx0aCA9PT0gJ01vYmlsaXR5IERpc2FiaWxpdHknICYmIHNob2NrLmFjY2Vzc1BlbmFsdHlEaXNhYmlsaXR5ID4gMCkge1xuICAgIGNvbnN0IG1pdGlnYXRpb24gPSBwb2xpY2llcy5hY2Nlc3NpYmlsaXR5ID09PSAnYWNjZXNzX3VuaXZlcnNhbCcgPyAwLjggOiBwb2xpY2llcy5hY2Nlc3NpYmlsaXR5ID09PSAnYWNjZXNzX2FkYScgPyAwLjQ1IDogMDtcbiAgICBoZWFsdGggLT0gc2hvY2suYWNjZXNzUGVuYWx0eURpc2FiaWxpdHkgKiAoMSAtIG1pdGlnYXRpb24pO1xuICB9XG5cbiAgLy8gMy4gRmluYW5jaWFsIFNlY3VyaXR5ICgwLTEwMClcbiAgbGV0IGZpbiA9IDU0O1xuICBpZiAoYXJjaGV0eXBlLndlYWx0aCA9PT0gJ1dlYWx0aHknKSBmaW4gKz0gMzY7XG4gIGVsc2UgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdNaWRkbGUtQ2xhc3MnKSBmaW4gKz0gMTI7XG4gIGVsc2UgZmluIC09IDE4O1xuXG4gIGlmIChhcmNoZXR5cGUubG9jYXRpb24gPT09ICdSdXJhbCcpIGZpbiAtPSA2O1xuICBpZiAoYXJjaGV0eXBlLmhlYWx0aCA9PT0gJ01vYmlsaXR5IERpc2FiaWxpdHknKSBmaW4gLT0gMTA7XG4gIGlmIChhcmNoZXR5cGUuaGVhbHRoID09PSAnQ2hyb25pYyBDb25kaXRpb24nKSBmaW4gLT0gODtcblxuICBpZiAocG9saWNpZXMudGF4ZXMgPT09ICd0YXhfZmxhdCcpIHtcbiAgICBpZiAoYXJjaGV0eXBlLndlYWx0aCA9PT0gJ1dlYWx0aHknKSBmaW4gKz0gNjtcbiAgICBlbHNlIGlmIChhcmNoZXR5cGUud2VhbHRoID09PSAnTG93LUluY29tZScpIGZpbiAtPSA4O1xuICB9IGVsc2UgaWYgKHBvbGljaWVzLnRheGVzID09PSAndGF4X3Byb2dyZXNzaXZlJykge1xuICAgIGlmIChhcmNoZXR5cGUud2VhbHRoID09PSAnV2VhbHRoeScpIGZpbiAtPSA1O1xuICAgIGVsc2UgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdMb3ctSW5jb21lJykgZmluICs9IDEyO1xuICAgIGVsc2UgZmluICs9IDQ7XG4gIH0gZWxzZSBpZiAocG9saWNpZXMudGF4ZXMgPT09ICd0YXhfd2VhbHRoX3NoYXJlJykge1xuICAgIGlmIChhcmNoZXR5cGUud2VhbHRoID09PSAnV2VhbHRoeScpIGZpbiAtPSAxMjtcbiAgICBlbHNlIGlmIChhcmNoZXR5cGUud2VhbHRoID09PSAnTG93LUluY29tZScpIGZpbiArPSAxNjtcbiAgICBlbHNlIGZpbiArPSA2O1xuICB9XG5cbiAgaWYgKHBvbGljaWVzLmhlYWx0aGNhcmUgPT09ICdoZWFsdGhfZmxvb3InKSB7XG4gICAgZmluICs9IGFyY2hldHlwZS53ZWFsdGggPT09ICdMb3ctSW5jb21lJyA/IDE0IDogNjtcbiAgfSBlbHNlIGlmIChwb2xpY2llcy5oZWFsdGhjYXJlID09PSAnaGVhbHRoX3VuaXZlcnNhbCcpIHtcbiAgICBmaW4gKz0gYXJjaGV0eXBlLndlYWx0aCA9PT0gJ0xvdy1JbmNvbWUnID8gMjQgOiAxMjtcbiAgfVxuXG4gIGlmIChwb2xpY2llcy5zY2hvb2xzID09PSAnc2Nob29sX2VxdWFsaXplZCcpIGZpbiArPSA1O1xuICBlbHNlIGlmIChwb2xpY2llcy5zY2hvb2xzID09PSAnc2Nob29sX2dyYW50cycpIGZpbiArPSBhcmNoZXR5cGUud2VhbHRoID09PSAnTG93LUluY29tZScgPyAxMiA6IDY7XG5cbiAgaWYgKHBvbGljaWVzLmFjY2Vzc2liaWxpdHkgPT09ICdhY2Nlc3NfYWRhJykge1xuICAgIGlmIChhcmNoZXR5cGUuaGVhbHRoID09PSAnTW9iaWxpdHkgRGlzYWJpbGl0eScgfHwgYXJjaGV0eXBlLmxvY2F0aW9uID09PSAnUnVyYWwnKSBmaW4gKz0gMTA7XG4gIH0gZWxzZSBpZiAocG9saWNpZXMuYWNjZXNzaWJpbGl0eSA9PT0gJ2FjY2Vzc191bml2ZXJzYWwnKSB7XG4gICAgaWYgKGFyY2hldHlwZS5oZWFsdGggPT09ICdNb2JpbGl0eSBEaXNhYmlsaXR5JyB8fCBhcmNoZXR5cGUubG9jYXRpb24gPT09ICdSdXJhbCcpIGZpbiArPSAyMDtcbiAgfVxuXG4gIC8vIEFwcGx5IGVjb25vbWljIHNob2NrIHBlbmFsdGllcyB0byBmaW5hbmNlc1xuICBpZiAoYXJjaGV0eXBlLndlYWx0aCA9PT0gJ0xvdy1JbmNvbWUnICYmIHNob2NrLmZpbmFuY2lhbFBlbmFsdHlMb3dJbmNvbWUgPiAwKSB7XG4gICAgY29uc3QgbWl0aWdhdGlvbiA9XG4gICAgICAocG9saWNpZXMuaGVhbHRoY2FyZSA9PT0gJ2hlYWx0aF91bml2ZXJzYWwnID8gMC41IDogcG9saWNpZXMuaGVhbHRoY2FyZSA9PT0gJ2hlYWx0aF9mbG9vcicgPyAwLjI1IDogMCkgK1xuICAgICAgKHBvbGljaWVzLnNjaG9vbHMgPT09ICdzY2hvb2xfZ3JhbnRzJyA/IDAuMyA6IHBvbGljaWVzLnNjaG9vbHMgPT09ICdzY2hvb2xfZXF1YWxpemVkJyA/IDAuMTIgOiAwKTtcbiAgICBmaW4gLT0gc2hvY2suZmluYW5jaWFsUGVuYWx0eUxvd0luY29tZSAqICgxIC0gTWF0aC5taW4oMC44NSwgbWl0aWdhdGlvbikpO1xuICB9XG4gIGlmIChhcmNoZXR5cGUubG9jYXRpb24gPT09ICdSdXJhbCcgJiYgc2hvY2suZmluYW5jaWFsUGVuYWx0eVJ1cmFsID4gMCkge1xuICAgIGNvbnN0IG1pdGlnYXRpb24gPVxuICAgICAgKHBvbGljaWVzLmFjY2Vzc2liaWxpdHkgPT09ICdhY2Nlc3NfdW5pdmVyc2FsJyA/IDAuNSA6IHBvbGljaWVzLmFjY2Vzc2liaWxpdHkgPT09ICdhY2Nlc3NfYWRhJyA/IDAuMjggOiAwKSArXG4gICAgICAocG9saWNpZXMuc2Nob29scyA9PT0gJ3NjaG9vbF9ncmFudHMnID8gMC4yNSA6IDApO1xuICAgIGZpbiAtPSBzaG9jay5maW5hbmNpYWxQZW5hbHR5UnVyYWwgKiAoMSAtIE1hdGgubWluKDAuODUsIG1pdGlnYXRpb24pKTtcbiAgfVxuXG4gIGNvbnN0IGVkdWNhdGlvbiA9IGNsYW1wKGVkdSwgMTAsIDEwMCk7XG4gIGNvbnN0IGhlYWx0aGNhcmUgPSBjbGFtcChoZWFsdGgsIDEwLCAxMDApO1xuICBjb25zdCBmaW5hbmNpYWwgPSBjbGFtcChmaW4sIDEwLCAxMDApO1xuICBjb25zdCB3ZWxsYmVpbmcgPSBjbGFtcChlZHVjYXRpb24gKiAwLjMgKyBoZWFsdGhjYXJlICogMC4zNSArIGZpbmFuY2lhbCAqIDAuMzUsIDEwLCAxMDApO1xuXG4gIGNvbnN0IHN0YXR1czogQ2l0aXplbk91dGNvbWVbJ3N0YXR1cyddID1cbiAgICB3ZWxsYmVpbmcgPj0gNzUgPyAndGhyaXZpbmcnIDogd2VsbGJlaW5nID49IDYwID8gJ2RlY2VudCcgOiAnc3RydWdnbGluZyc7XG5cbiAgY29uc3QgcmVhc29uID0gYnVpbGRDaXRpemVuUmVhc29uKGFyY2hldHlwZSwgeyBlZHVjYXRpb24sIGhlYWx0aGNhcmUsIGZpbmFuY2lhbCwgd2VsbGJlaW5nIH0sIHBvbGljaWVzLCBzaG9jayk7XG5cbiAgcmV0dXJuIHtcbiAgICBhcmNoZXR5cGUsXG4gICAgZWR1Y2F0aW9uLFxuICAgIGhlYWx0aGNhcmUsXG4gICAgZmluYW5jaWFsLFxuICAgIHdlbGxiZWluZyxcbiAgICBzdGF0dXMsXG4gICAgcmVhc29uLFxuICB9O1xufVxuXG5mdW5jdGlvbiBidWlsZENpdGl6ZW5SZWFzb24oXG4gIGFyY2hldHlwZTogQ2l0aXplbkFyY2hldHlwZSxcbiAgc2NvcmVzOiB7IGVkdWNhdGlvbjogbnVtYmVyOyBoZWFsdGhjYXJlOiBudW1iZXI7IGZpbmFuY2lhbDogbnVtYmVyOyB3ZWxsYmVpbmc6IG51bWJlciB9LFxuICBwb2xpY2llczogUG9saWN5U2VsZWN0aW9uLFxuICBzaG9jazogRWNvbm9taWNTaG9jayxcbik6IHN0cmluZyB7XG4gIGlmIChzY29yZXMud2VsbGJlaW5nID49IDc1KSB7XG4gICAgaWYgKGFyY2hldHlwZS53ZWFsdGggPT09ICdMb3ctSW5jb21lJyB8fCBhcmNoZXR5cGUuaGVhbHRoICE9PSAnSGVhbHRoeScpIHtcbiAgICAgIHJldHVybiBgU3Ryb25nIHNoYXJlZCBpbnN0aXR1dGlvbnMgbGlmdGVkICR7YXJjaGV0eXBlLm5hbWV9IGludG8gYSB0aHJpdmluZywgZGlnbmlmaWVkIGxpZmUgZGVzcGl0ZSB0b3VnaCBzdGFydGluZyBvZGRzLmA7XG4gICAgfVxuICAgIHJldHVybiBgJHthcmNoZXR5cGUubmFtZX0gdGhyaXZlcyB3aXRoIHJlbGlhYmxlIHNjaG9vbHMsIGhlYWx0aGNhcmUsIGFuZCBlY29ub21pYyBvcHBvcnR1bml0eS5gO1xuICB9XG5cbiAgaWYgKHNjb3Jlcy53ZWxsYmVpbmcgPj0gNjApIHtcbiAgICBpZiAoc2hvY2sucm91bmROdW1iZXIgPiAxKSB7XG4gICAgICByZXR1cm4gYFlvdXIgc2FmZXR5IG5ldHMgaGVscGVkICR7YXJjaGV0eXBlLm5hbWV9IHdlYXRoZXIgJHtzaG9jay5zaG9ydE5hbWV9IGFuZCBzdGF5IGFib3ZlIHRoZSBEZWNlbnQgTGlmZSBmbG9vci5gO1xuICAgIH1cbiAgICByZXR1cm4gYCR7YXJjaGV0eXBlLm5hbWV9IGhhcyBhIGRlY2VudCwgc3RhYmxlIGxpZmUsIHRob3VnaCBleHRyYSBzdXBwb3J0IGNvdWxkIG9wZW4gZXZlbiBtb3JlIGRvb3JzLmA7XG4gIH1cblxuICAvLyBTdHJ1Z2dsaW5nIFx1MjAxNCBpZGVudGlmeSBjbGVhcmVzdCBib3R0bGVuZWNrXG4gIGNvbnN0IG1pblZhbCA9IE1hdGgubWluKHNjb3Jlcy5lZHVjYXRpb24sIHNjb3Jlcy5oZWFsdGhjYXJlLCBzY29yZXMuZmluYW5jaWFsKTtcbiAgaWYgKG1pblZhbCA9PT0gc2NvcmVzLmhlYWx0aGNhcmUgJiYgcG9saWNpZXMuaGVhbHRoY2FyZSA9PT0gJ2hlYWx0aF9wcml2YXRlJykge1xuICAgIHJldHVybiBgUHJpdmF0ZS1vbmx5IGhlYWx0aGNhcmUgbGVmdCAke2FyY2hldHlwZS5uYW1lfSBmYWNpbmcgc3RlZXAgbWVkaWNhbCBjb3N0cyB0aGV5IGNvdWxkbid0IGNvdmVyIGFsb25lLmA7XG4gIH1cbiAgaWYgKG1pblZhbCA9PT0gc2NvcmVzLmVkdWNhdGlvbiAmJiBwb2xpY2llcy5zY2hvb2xzID09PSAnc2Nob29sX2xvY2FsJykge1xuICAgIHJldHVybiBgTG9jYWwtb25seSBzY2hvb2wgZnVuZGluZyBsZWZ0ICR7YXJjaGV0eXBlLm5hbWV9J3MgY29tbXVuaXR5IHNob3J0IG9uIHRlYWNoZXJzLCBib29rcywgYW5kIG9wcG9ydHVuaXR5LmA7XG4gIH1cbiAgaWYgKChhcmNoZXR5cGUuaGVhbHRoID09PSAnTW9iaWxpdHkgRGlzYWJpbGl0eScgfHwgYXJjaGV0eXBlLmxvY2F0aW9uID09PSAnUnVyYWwnKSAmJiBwb2xpY2llcy5hY2Nlc3NpYmlsaXR5ID09PSAnYWNjZXNzX3N0YW5kYXJkJykge1xuICAgIHJldHVybiBgV2l0aG91dCBhY2Nlc3NpYmlsaXR5IHJhbXBzIG9yIHJ1cmFsIHRyYW5zaXQsICR7YXJjaGV0eXBlLm5hbWV9IHdhcyBjdXQgb2ZmIGZyb20gbmVhcmJ5IGNsaW5pY3MgYW5kIGpvYnMuYDtcbiAgfVxuICBpZiAoc2hvY2sucm91bmROdW1iZXIgPiAxKSB7XG4gICAgcmV0dXJuIGAke3Nob2NrLnNob3J0TmFtZX0gaGl0ICR7YXJjaGV0eXBlLm5hbWV9J3MgaG91c2Vob2xkIGhhcmQgYmVjYXVzZSB0aGUgc2FmZXR5IG5ldCB3YXNuJ3Qgc3Ryb25nIGVub3VnaCB0byBjdXNoaW9uIHRoZSBzaG9jay5gO1xuICB9XG4gIHJldHVybiBgSGlnaCBldmVyeWRheSBjb3N0cyBhbmQgdGhpbiBwdWJsaWMgc3VwcG9ydCBwdXNoZWQgJHthcmNoZXR5cGUubmFtZX0gYmVsb3cgdGhlIERlY2VudCBMaWZlIHRocmVzaG9sZCBvZiA2MC5gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVDb25zdGl0dXRpb24oXG4gIHBvbGljaWVzOiBQb2xpY3lTZWxlY3Rpb24sXG4gIHNob2NrOiBFY29ub21pY1Nob2NrLFxuKTogQ29uc3RpdHV0aW9uTWV0cmljcyB7XG4gIGNvbnN0IHRheFAgPSBnZXRQb2xpY3lCeUlkKHBvbGljaWVzLnRheGVzKTtcbiAgY29uc3Qgc2NoUCA9IGdldFBvbGljeUJ5SWQocG9saWNpZXMuc2Nob29scyk7XG4gIGNvbnN0IGhsdFAgPSBnZXRQb2xpY3lCeUlkKHBvbGljaWVzLmhlYWx0aGNhcmUpO1xuICBjb25zdCBhY2NQID0gZ2V0UG9saWN5QnlJZChwb2xpY2llcy5hY2Nlc3NpYmlsaXR5KTtcblxuICBjb25zdCBidWRnZXRCYWxhbmNlID1cbiAgICB0YXhQLmJ1ZGdldERlbHRhICsgc2NoUC5idWRnZXREZWx0YSArIGhsdFAuYnVkZ2V0RGVsdGEgKyBhY2NQLmJ1ZGdldERlbHRhIC0gc2hvY2suYnVkZ2V0UHJlc3N1cmU7XG5cbiAgY29uc3Qgb3V0Y29tZXMgPSBDSVRJWkVOX0FSQ0hFVFlQRVMubWFwKChhKSA9PiBldmFsdWF0ZUNpdGl6ZW4oYSwgcG9saWNpZXMsIHNob2NrKSk7XG4gIGNvbnN0IHByb2plY3RlZEZsb29yID0gTWF0aC5taW4oLi4ub3V0Y29tZXMubWFwKChvKSA9PiBvLndlbGxiZWluZykpO1xuICBjb25zdCBhdmdXZWxsYmVpbmcgPSBvdXRjb21lcy5yZWR1Y2UoKHN1bSwgbykgPT4gc3VtICsgby53ZWxsYmVpbmcsIDApIC8gb3V0Y29tZXMubGVuZ3RoO1xuXG4gIGNvbnN0IHJhd0ZhaXJuZXNzID0gNDYgKyB0YXhQLmZhaXJuZXNzSW1wYWN0ICsgc2NoUC5mYWlybmVzc0ltcGFjdCArIGhsdFAuZmFpcm5lc3NJbXBhY3QgKyBhY2NQLmZhaXJuZXNzSW1wYWN0O1xuICBjb25zdCBmYWlybmVzc0luZGV4ID0gY2xhbXAoKHJhd0ZhaXJuZXNzICogMC40ICsgcHJvamVjdGVkRmxvb3IgKiAwLjYpLCAxMCwgMTAwKTtcblxuICBjb25zdCByYXdQcm9zcGVyaXR5ID1cbiAgICA0NSArIHRheFAucHJvc3Blcml0eUltcGFjdCArIHNjaFAucHJvc3Blcml0eUltcGFjdCArIGhsdFAucHJvc3Blcml0eUltcGFjdCArIGFjY1AucHJvc3Blcml0eUltcGFjdCAtIChidWRnZXRCYWxhbmNlIDwgMCA/IE1hdGguYWJzKGJ1ZGdldEJhbGFuY2UpICogMS40IDogMCk7XG4gIGNvbnN0IHByb3NwZXJpdHlJbmRleCA9IGNsYW1wKChyYXdQcm9zcGVyaXR5ICogMC40NSArIGF2Z1dlbGxiZWluZyAqIDAuNTUpLCAxMCwgMTAwKTtcblxuICAvLyBTY2FsZSB0aWx0OiAwID0gYmFsYW5jZWQganVzdGljZTsgbmVnYXRpdmUgPSB0aWx0ZWQgdG93YXJkIGluZXF1YWxpdHkvcHJpdmlsZWdlOyBwb3NpdGl2ZSA9IGJ1ZGdldCBzdHJhaW5cbiAgbGV0IHNjYWxlVGlsdCA9IDA7XG4gIGlmIChidWRnZXRCYWxhbmNlIDwgMCkge1xuICAgIHNjYWxlVGlsdCA9IE1hdGgubWluKDEsIDAuMjUgKyBNYXRoLmFicyhidWRnZXRCYWxhbmNlKSAvIDQ1KTtcbiAgfSBlbHNlIHtcbiAgICAvLyBDb21wYXJlIGZsb29yIHRvIHRhcmdldCA2MDogaWYgZmxvb3IgPCA2MCwgdGlsdCBuZWdhdGl2ZSAodW5mYWlyKVxuICAgIGNvbnN0IGZsb29yR2FwID0gKDY0IC0gcHJvamVjdGVkRmxvb3IpIC8gMzg7XG4gICAgc2NhbGVUaWx0ID0gTWF0aC5tYXgoLTEsIE1hdGgubWluKDAuMzUsIC1mbG9vckdhcCkpO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBidWRnZXRCYWxhbmNlLFxuICAgIGZhaXJuZXNzSW5kZXgsXG4gICAgcHJvc3Blcml0eUluZGV4LFxuICAgIHNjYWxlVGlsdCxcbiAgICBwcm9qZWN0ZWRGbG9vcixcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlTWVudG9yRmVlZGJhY2soXG4gIG91dGNvbWVzOiBDaXRpemVuT3V0Y29tZVtdLFxuICBwb2xpY2llczogUG9saWN5U2VsZWN0aW9uLFxuICBzaG9jazogRWNvbm9taWNTaG9jayxcbiAgYnVkZ2V0QmFsYW5jZTogbnVtYmVyLFxuKTogTWVudG9yVmVyZGljdCB7XG4gIGNvbnN0IHNvcnRlZCA9IFsuLi5vdXRjb21lc10uc29ydCgoYSwgYikgPT4gYS53ZWxsYmVpbmcgLSBiLndlbGxiZWluZyk7XG4gIGNvbnN0IGxlYXN0QWR2YW50YWdlZCA9IHNvcnRlZFswXTtcbiAgY29uc3QgYXZnV2VsbGJlaW5nID0gTWF0aC5yb3VuZChcbiAgICBvdXRjb21lcy5yZWR1Y2UoKHN1bSwgbykgPT4gc3VtICsgby53ZWxsYmVpbmcsIDApIC8gTWF0aC5tYXgoMSwgb3V0Y29tZXMubGVuZ3RoKSxcbiAgKTtcblxuICBjb25zdCBwYXNzZWQgPVxuICAgIGJ1ZGdldEJhbGFuY2UgPj0gMCAmJlxuICAgIGxlYXN0QWR2YW50YWdlZC53ZWxsYmVpbmcgPj0gc2hvY2subWluRmxvb3JUYXJnZXQgJiZcbiAgICBhdmdXZWxsYmVpbmcgPj0gc2hvY2subWluQXZnVGFyZ2V0O1xuXG4gIGlmIChwYXNzZWQpIHtcbiAgICByZXR1cm4ge1xuICAgICAgcGFzc2VkOiB0cnVlLFxuICAgICAgaGVhZGxpbmU6IGBDb25zdGl0dXRpb24gQXBwcm92ZWQgXHUyMDE0ICR7c2hvY2suc2hvcnROYW1lfSBQYXNzZWQhYCxcbiAgICAgIG1lc3NhZ2U6IGBSZW1hcmthYmxlIHdvcmsgYmVoaW5kIHRoZSBWZWlsISBFdmVuIHRoZSBsZWFzdC1hZHZhbnRhZ2VkIGNpdGl6ZW4gKCR7bGVhc3RBZHZhbnRhZ2VkLmFyY2hldHlwZS5uYW1lfSwgJHtsZWFzdEFkdmFudGFnZWQuYXJjaGV0eXBlLnNob3J0VGFnfSkgcmVhY2hlZCBhIFdlbGxiZWluZyBvZiAke2xlYXN0QWR2YW50YWdlZC53ZWxsYmVpbmd9LCB3aGlsZSBzb2NpZXR5IGF2ZXJhZ2VkICR7YXZnV2VsbGJlaW5nfSB3aXRoIGEgc3VzdGFpbmFibGUgYnVkZ2V0IG9mICske2J1ZGdldEJhbGFuY2V9LiBBbnlvbmUgY291bGQgc2FmZWx5IGVudGVyIHRoaXMgc29jaWV0eSB3aXRob3V0IGtub3dpbmcgdGhlaXIgc2VhdC5gLFxuICAgICAgbGVhc3RBZHZhbnRhZ2VkLFxuICAgICAgYXZnV2VsbGJlaW5nLFxuICAgICAgYnVkZ2V0QmFsYW5jZSxcbiAgICB9O1xuICB9XG5cbiAgLy8gRGlhZ25vc3RpYyBjb2FjaGluZyBmb3IgZmFpbHVyZXNcbiAgaWYgKGJ1ZGdldEJhbGFuY2UgPCAwKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICBoZWFkbGluZTogJ0J1ZGdldCBEZWZpY2l0IERldGVjdGVkJyxcbiAgICAgIG1lc3NhZ2U6IGBZb3VyIGhlYXJ0IGlzIGluIHRoZSByaWdodCBwbGFjZSwgYnV0IHlvdXIgc29jaWV0eSBpcyBzcGVuZGluZyAke01hdGguYWJzKGJ1ZGdldEJhbGFuY2UpfSBtb3JlIHRoYW4gaXRzIHRheGVzIGNvbGxlY3QhIEluIHJlYWwgbGlmZSwgYW4gdW5iYWxhbmNlZCBidWRnZXQgZm9yY2VzIHN1ZGRlbiBjdXRzLiBUcnkgc3dpdGNoaW5nIHRvIFByb2dyZXNzaXZlIFRheCBvciBGYWlyLVNoYXJlIFdlYWx0aCBGdW5kLCBvciB0cmltIG9uZSBwcm9ncmFtIHNvIEJ1ZGdldCBCYWxhbmNlIHN0YXlzIGF0IDAgb3IgaGlnaGVyLmAsXG4gICAgICBmb2N1c1BpbGxhcjogJ3RheGVzJyxcbiAgICAgIGxlYXN0QWR2YW50YWdlZCxcbiAgICAgIGF2Z1dlbGxiZWluZyxcbiAgICAgIGJ1ZGdldEJhbGFuY2UsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IGMgPSBsZWFzdEFkdmFudGFnZWQuYXJjaGV0eXBlO1xuICBsZXQgZm9jdXNQaWxsYXI6IFBpbGxhcklkID0gJ2hlYWx0aGNhcmUnO1xuICBsZXQgc3BlY2lmaWNBZHZpY2UgPSAnJztcblxuICBpZiAocG9saWNpZXMuaGVhbHRoY2FyZSA9PT0gJ2hlYWx0aF9wcml2YXRlJyB8fCAoYy5oZWFsdGggPT09ICdDaHJvbmljIENvbmRpdGlvbicgJiYgcG9saWNpZXMuaGVhbHRoY2FyZSAhPT0gJ2hlYWx0aF91bml2ZXJzYWwnKSkge1xuICAgIGZvY3VzUGlsbGFyID0gJ2hlYWx0aGNhcmUnO1xuICAgIHNwZWNpZmljQWR2aWNlID0gYE5vdGljZSBob3cgJHtjLm5hbWV9ICgke2Muc2hvcnRUYWd9KSBzY29yZWQgJHtsZWFzdEFkdmFudGFnZWQud2VsbGJlaW5nfSB3aGVuIG1lZGljYWwgYmlsbHMgb3Igc2hvY2tzIGhpdCB3aXRob3V0IGEgc3Ryb25nIFNhZmV0eSBOZXQuIFVwZ3JhZGluZyBIZWFsdGhjYXJlICYgU2FmZXR5IE5ldCBwcm90ZWN0cyBjaXRpemVucyB3aG8gZmFjZSBpbGxuZXNzIG9yIHN1ZGRlbiBsYXlvZmZzLmA7XG4gIH0gZWxzZSBpZiAoKGMuaGVhbHRoID09PSAnTW9iaWxpdHkgRGlzYWJpbGl0eScgfHwgYy5sb2NhdGlvbiA9PT0gJ1J1cmFsJykgJiYgcG9saWNpZXMuYWNjZXNzaWJpbGl0eSA9PT0gJ2FjY2Vzc19zdGFuZGFyZCcpIHtcbiAgICBmb2N1c1BpbGxhciA9ICdhY2Nlc3NpYmlsaXR5JztcbiAgICBzcGVjaWZpY0FkdmljZSA9IGBOb3RpY2UgaG93ICR7Yy5uYW1lfSAoJHtjLnNob3J0VGFnfSkgc3RydWdnbGVkIGF0ICR7bGVhc3RBZHZhbnRhZ2VkLndlbGxiZWluZ30gdW5kZXIgU3RhbmRhcmQgQ2l0eSBSb2Fkcy4gQmVoaW5kIHRoZSBWZWlsLCB5b3UgbWlnaHQgYmUgYm9ybiBpbiBhIHJ1cmFsIHRvd24gb3IgdXNlIGEgd2hlZWxjaGFpclx1MjAxNGFkZGluZyBBY2Nlc3MgUmFtcHMgJiBSdXJhbCBCcm9hZGJhbmQgb3IgRnVsbCBJbmNsdXNpb24gbGlmdHMgdGhhdCBmbG9vciFgO1xuICB9IGVsc2UgaWYgKHBvbGljaWVzLnNjaG9vbHMgPT09ICdzY2hvb2xfbG9jYWwnKSB7XG4gICAgZm9jdXNQaWxsYXIgPSAnc2Nob29scyc7XG4gICAgc3BlY2lmaWNBZHZpY2UgPSBgTm90aWNlIGhvdyAke2MubmFtZX0gKCR7Yy5zaG9ydFRhZ30pIGZlbGwgYmVoaW5kIGF0ICR7bGVhc3RBZHZhbnRhZ2VkLndlbGxiZWluZ30gdW5kZXIgTG9jYWwtT25seSBzY2hvb2wgZnVuZGluZy4gRXF1YWxpemluZyBzY2hvb2wgZnVuZHMgZW5zdXJlcyBhIGNoaWxkJ3MgemlwIGNvZGUgbmV2ZXIgdHJhcHMgdGhlaXIgZnV0dXJlLmA7XG4gIH0gZWxzZSBpZiAocG9saWNpZXMudGF4ZXMgPT09ICd0YXhfZmxhdCcpIHtcbiAgICBmb2N1c1BpbGxhciA9ICd0YXhlcyc7XG4gICAgc3BlY2lmaWNBZHZpY2UgPSBgQSBGbGF0IFRheCB0YWtlcyBhIHBhaW5mdWwgYml0ZSBvdXQgb2YgbG93LWluY29tZSBmYW1pbGllcyBsaWtlICR7Yy5uYW1lfSdzICgke2xlYXN0QWR2YW50YWdlZC53ZWxsYmVpbmd9KSBhbmQgbGltaXRzIHB1YmxpYyBmdW5kcy4gU3dpdGNoaW5nIHRvIGEgUHJvZ3Jlc3NpdmUgVGF4IG9yIEZhaXItU2hhcmUgV2VhbHRoIEZ1bmQgbGV0cyB5b3UgcHJvdGVjdCB0aGUgbGVhc3QtYWR2YW50YWdlZC5gO1xuICB9IGVsc2Uge1xuICAgIGZvY3VzUGlsbGFyID0gJ2hlYWx0aGNhcmUnO1xuICAgIHNwZWNpZmljQWR2aWNlID0gYCR7Yy5uYW1lfSAoJHtjLnNob3J0VGFnfSkgbGFuZGVkIGF0ICR7bGVhc3RBZHZhbnRhZ2VkLndlbGxiZWluZ30sIGp1c3Qgc2h5IG9mIHRoZSBEZWNlbnQgTGlmZSBnb2FsICgke3Nob2NrLm1pbkZsb29yVGFyZ2V0fSkuIFRyeSBwYWlyaW5nIFByb2dyZXNzaXZlIG9yIEZhaXItU2hhcmUgdGF4ZXMgd2l0aCBzdHJvbmdlciBTYWZldHkgTmV0IG9yIEluY2x1c2lvbiBwb2xpY2llcyB0byByYWlzZSB0aGUgZmxvb3IuYDtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgcGFzc2VkOiBmYWxzZSxcbiAgICBoZWFkbGluZTogYEZhaXJuZXNzIEdhcCBGb3VuZCBcdTIwMTQgRmxvb3IgaXMgJHtsZWFzdEFkdmFudGFnZWQud2VsbGJlaW5nfSAoR29hbDogJHtzaG9jay5taW5GbG9vclRhcmdldH0rKWAsXG4gICAgbWVzc2FnZTogc3BlY2lmaWNBZHZpY2UsXG4gICAgZm9jdXNQaWxsYXIsXG4gICAgbGVhc3RBZHZhbnRhZ2VkLFxuICAgIGF2Z1dlbGxiZWluZyxcbiAgICBidWRnZXRCYWxhbmNlLFxuICB9O1xufVxuIiwgImltcG9ydCB7XG4gIEdMT1NTQVJZLFxuICBQSUxMQVJTLFxuICBQT0xJQ0lFUyxcbiAgUk9VTkRTLFxuICBUVVRPUklBTF9TVEVQUyxcbiAgZ2V0UG9saWN5QnlJZCxcbn0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7XG4gIENpdGl6ZW5PdXRjb21lLFxuICBDb25jZXB0UG9wdXAsXG4gIENvbnN0aXR1dGlvbk1ldHJpY3MsXG4gIEVjb25vbWljU2hvY2ssXG4gIEdhbWVTY3JlZW4sXG4gIE1lbnRvclZlcmRpY3QsXG4gIFBpbGxhcklkLFxuICBQbGF5UGhhc2UsXG4gIFBvbGljeVNlbGVjdGlvbixcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlTdGF0ZVNuYXBzaG90IHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBwaGFzZTogUGxheVBoYXNlO1xuICByb3VuZEluZGV4OiBudW1iZXI7XG4gIHNob2NrOiBFY29ub21pY1Nob2NrO1xuICBhY3RpdmVQaWxsYXI6IFBpbGxhcklkO1xuICBwb2xpY2llczogUG9saWN5U2VsZWN0aW9uO1xuICBtZXRyaWNzOiBDb25zdGl0dXRpb25NZXRyaWNzO1xuICBvdXRjb21lczogQ2l0aXplbk91dGNvbWVbXTtcbiAgc2VsZWN0ZWRPdXRjb21lSW5kZXg6IG51bWJlcjtcbiAgd2hlZWxTcGlubmluZzogYm9vbGVhbjtcbiAgdHV0b3JpYWxBY3RpdmU6IGJvb2xlYW47XG4gIHR1dG9yaWFsU3RlcDogbnVtYmVyO1xuICBjb25jZXB0UG9wdXA6IENvbmNlcHRQb3B1cCB8IG51bGw7XG4gIGdsb3NzYXJ5T3BlbjogYm9vbGVhbjtcbiAgZ2xvc3NhcnlGb2N1c1Rlcm06IHN0cmluZyB8IG51bGw7XG4gIHZlcmRpY3Q6IE1lbnRvclZlcmRpY3QgfCBudWxsO1xuICBzY29yZTogbnVtYmVyO1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbiAgbXV0ZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlBY3Rpb25zIHtcbiAgb25TdGFydChza2lwVHV0b3JpYWw6IGJvb2xlYW4pOiB2b2lkO1xuICBvblNlbGVjdFBpbGxhcihwaWxsYXI6IFBpbGxhcklkKTogdm9pZDtcbiAgb25TZWxlY3RQb2xpY3kocGlsbGFyOiBQaWxsYXJJZCwgcG9saWN5SWQ6IHN0cmluZyk6IHZvaWQ7XG4gIG9uTG9ja0NvbnN0aXR1dGlvbigpOiB2b2lkO1xuICBvblNwaW5XaGVlbCgpOiB2b2lkO1xuICBvblNwaW5BbGxSZW1haW5pbmcoKTogdm9pZDtcbiAgb25TZWxlY3RPdXRjb21lKGluZGV4OiBudW1iZXIpOiB2b2lkO1xuICBvbk9wZW5NZW50b3JSZXZpZXcoKTogdm9pZDtcbiAgb25SZXZpc2VDb25zdGl0dXRpb24oKTogdm9pZDtcbiAgb25OZXh0Um91bmQoKTogdm9pZDtcbiAgb25QbGF5QWdhaW4oKTogdm9pZDtcbiAgb25UdXRvcmlhbE5leHQoKTogdm9pZDtcbiAgb25UdXRvcmlhbFNraXAoKTogdm9pZDtcbiAgb25EaXNtaXNzQ29uY2VwdFBvcHVwKCk6IHZvaWQ7XG4gIG9uT3Blbkdsb3NzYXJ5KHRlcm0/OiBzdHJpbmcpOiB2b2lkO1xuICBvbkNsb3NlR2xvc3NhcnkoKTogdm9pZDtcbiAgb25Ub2dnbGVNdXRlKCk6IHZvaWQ7XG4gIG9uUmVvcGVuVHV0b3JpYWwoKTogdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVVSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYWN0aW9uczogVUlBY3Rpb25zO1xuICBwcml2YXRlIGxhc3RSZW5kZXJLZXkgPSAnJztcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgYWN0aW9uczogVUlBY3Rpb25zKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmFjdGlvbnMgPSBhY3Rpb25zO1xuICAgIHRoaXMucm9vdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMuaGFuZGxlQ2xpY2spO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5oYW5kbGVDbGljayk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNsaWNrID0gKGU6IE1vdXNlRXZlbnQpOiB2b2lkID0+IHtcbiAgICBjb25zdCB0YXJnZXQgPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsKT8uY2xvc2VzdCgnW2RhdGEtYWN0aW9uXScpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGlvbiA9IHRhcmdldC5kYXRhc2V0LmFjdGlvbjtcblxuICAgIHN3aXRjaCAoYWN0aW9uKSB7XG4gICAgICBjYXNlICdzdGFydC10dXRvcmlhbCc6XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblN0YXJ0KGZhbHNlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzdGFydC1za2lwJzpcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhcnQodHJ1ZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc2VsZWN0LXBpbGxhcic6XG4gICAgICAgIGlmICh0YXJnZXQuZGF0YXNldC5waWxsYXIpIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25TZWxlY3RQaWxsYXIodGFyZ2V0LmRhdGFzZXQucGlsbGFyIGFzIFBpbGxhcklkKTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3NlbGVjdC1wb2xpY3knOlxuICAgICAgICBpZiAodGFyZ2V0LmRhdGFzZXQucGlsbGFyICYmIHRhcmdldC5kYXRhc2V0LnBvbGljeSkge1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblNlbGVjdFBvbGljeSh0YXJnZXQuZGF0YXNldC5waWxsYXIgYXMgUGlsbGFySWQsIHRhcmdldC5kYXRhc2V0LnBvbGljeSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdsb2NrLWNvbnN0aXR1dGlvbic6XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbkxvY2tDb25zdGl0dXRpb24oKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzcGluLXdoZWVsJzpcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uU3BpbldoZWVsKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3Bpbi1hbGwnOlxuICAgICAgICB0aGlzLmFjdGlvbnMub25TcGluQWxsUmVtYWluaW5nKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc2VsZWN0LW91dGNvbWUnOlxuICAgICAgICBpZiAodGFyZ2V0LmRhdGFzZXQuaW5kZXggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblNlbGVjdE91dGNvbWUoTnVtYmVyKHRhcmdldC5kYXRhc2V0LmluZGV4KSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdvcGVuLXJldmlldyc6XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbk9wZW5NZW50b3JSZXZpZXcoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdyZXZpc2UnOlxuICAgICAgICB0aGlzLmFjdGlvbnMub25SZXZpc2VDb25zdGl0dXRpb24oKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICduZXh0LXJvdW5kJzpcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uTmV4dFJvdW5kKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncGxheS1hZ2Fpbic6XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblBsYXlBZ2FpbigpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3R1dG9yaWFsLW5leHQnOlxuICAgICAgICB0aGlzLmFjdGlvbnMub25UdXRvcmlhbE5leHQoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0dXRvcmlhbC1za2lwJzpcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uVHV0b3JpYWxTa2lwKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZGlzbWlzcy1jb25jZXB0JzpcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uRGlzbWlzc0NvbmNlcHRQb3B1cCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ29wZW4tZ2xvc3NhcnknOlxuICAgICAgICB0aGlzLmFjdGlvbnMub25PcGVuR2xvc3NhcnkodGFyZ2V0LmRhdGFzZXQudGVybSB8fCB1bmRlZmluZWQpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2Nsb3NlLWdsb3NzYXJ5JzpcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xvc2VHbG9zc2FyeSgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3RvZ2dsZS1tdXRlJzpcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3Jlb3Blbi10dXRvcmlhbCc6XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblJlb3BlblR1dG9yaWFsKCk7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfTtcblxuICBwdWJsaWMgcmVuZGVyKHM6IFVJU3RhdGVTbmFwc2hvdCwgZm9yY2UgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGtleSA9IEpTT04uc3RyaW5naWZ5KHtcbiAgICAgIHNjcmVlbjogcy5zY3JlZW4sXG4gICAgICBwaGFzZTogcy5waGFzZSxcbiAgICAgIHJvdW5kSW5kZXg6IHMucm91bmRJbmRleCxcbiAgICAgIGFjdGl2ZVBpbGxhcjogcy5hY3RpdmVQaWxsYXIsXG4gICAgICBwb2xpY2llczogcy5wb2xpY2llcyxcbiAgICAgIGJ1ZGdldDogcy5tZXRyaWNzLmJ1ZGdldEJhbGFuY2UsXG4gICAgICBmbG9vcjogcy5tZXRyaWNzLnByb2plY3RlZEZsb29yLFxuICAgICAgb3V0Y29tZXNMZW46IHMub3V0Y29tZXMubGVuZ3RoLFxuICAgICAgc2VsZWN0ZWRPdXRjb21lSW5kZXg6IHMuc2VsZWN0ZWRPdXRjb21lSW5kZXgsXG4gICAgICB3aGVlbFNwaW5uaW5nOiBzLndoZWVsU3Bpbm5pbmcsXG4gICAgICB0dXRvcmlhbEFjdGl2ZTogcy50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHR1dG9yaWFsU3RlcDogcy50dXRvcmlhbFN0ZXAsXG4gICAgICBjb25jZXB0SWQ6IHMuY29uY2VwdFBvcHVwPy5pZCA/PyBudWxsLFxuICAgICAgZ2xvc3NhcnlPcGVuOiBzLmdsb3NzYXJ5T3BlbixcbiAgICAgIGdsb3NzYXJ5Rm9jdXNUZXJtOiBzLmdsb3NzYXJ5Rm9jdXNUZXJtLFxuICAgICAgdmVyZGljdFBhc3NlZDogcy52ZXJkaWN0Py5wYXNzZWQgPz8gbnVsbCxcbiAgICAgIHNjb3JlOiBzLnNjb3JlLFxuICAgICAgbXV0ZWQ6IHMubXV0ZWQsXG4gICAgfSk7XG4gICAgaWYgKCFmb3JjZSAmJiBrZXkgPT09IHRoaXMubGFzdFJlbmRlcktleSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFJlbmRlcktleSA9IGtleTtcblxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IHRoaXMucmVuZGVyVGl0bGUocyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgbGV0IGJvZHlIdG1sID0gJyc7XG4gICAgaWYgKHMucGhhc2UgPT09ICdkcmFmdGluZycpIHtcbiAgICAgIGJvZHlIdG1sID0gdGhpcy5yZW5kZXJEcmFmdGluZyhzKTtcbiAgICB9IGVsc2UgaWYgKHMucGhhc2UgPT09ICd0ZXN0aW5nJykge1xuICAgICAgYm9keUh0bWwgPSB0aGlzLnJlbmRlclRlc3Rpbmcocyk7XG4gICAgfSBlbHNlIGlmIChzLnBoYXNlID09PSAncmV2aWV3Jykge1xuICAgICAgYm9keUh0bWwgPSB0aGlzLnJlbmRlclRlc3RpbmcocykgKyB0aGlzLnJlbmRlck1lbnRvck1vZGFsKHMpO1xuICAgIH0gZWxzZSBpZiAocy5waGFzZSA9PT0gJ2NvbXBsZXRlJykge1xuICAgICAgYm9keUh0bWwgPSB0aGlzLnJlbmRlckNvbXBsZXRlTW9kYWwocyk7XG4gICAgfVxuXG4gICAgY29uc3QgY29uY2VwdEh0bWwgPSBzLmNvbmNlcHRQb3B1cCA/IHRoaXMucmVuZGVyQ29uY2VwdFBvcHVwKHMuY29uY2VwdFBvcHVwKSA6ICcnO1xuICAgIGNvbnN0IGdsb3NzYXJ5SHRtbCA9IHMuZ2xvc3NhcnlPcGVuID8gdGhpcy5yZW5kZXJHbG9zc2FyeU1vZGFsKHMuZ2xvc3NhcnlGb2N1c1Rlcm0pIDogJyc7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgJHt0aGlzLnJlbmRlckh1ZEJhcihzKX1cbiAgICAgICR7Ym9keUh0bWx9XG4gICAgICAke2NvbmNlcHRIdG1sfVxuICAgICAgJHtnbG9zc2FyeUh0bWx9XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGUoczogVUlTdGF0ZVNuYXBzaG90KTogc3RyaW5nIHtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1iYXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgPHNwYW4+RmFpcm5lc3MgRm9yZ2U8L3NwYW4+XG4gICAgICAgICAgICAke3MuYmVzdFNjb3JlID4gMCA/IGA8c3Ryb25nPkJlc3Q6ICR7cy5iZXN0U2NvcmV9PC9zdHJvbmc+YCA6ICcnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0biBpbnRlcmFjdGl2ZVwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiIGFyaWEtbGFiZWw9XCJPcGVuIEdsb3NzYXJ5XCI+R2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG4gaW50ZXJhY3RpdmVcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1tdXRlXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBTb3VuZFwiPlxuICAgICAgICAgICAgJHtzLm11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbid9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIj5Db25zdGl0dXRpb25hbCBUaG91Z2h0IEV4cGVyaW1lbnQ8L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCI+VmVpbCBvZiBGYWlybmVzczwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5cbiAgICAgICAgICAgIERyYWZ0IGEgc29jaWV0eSdzIHRheGVzLCBzY2hvb2xzLCBoZWFsdGhjYXJlLCBhbmQgcmlnaHRzIGJlaGluZCB0aGUgZ2xvd2luZ1xuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRlcm0tcGlsbFwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiIGRhdGEtdGVybT1cIlZlaWwgb2YgSWdub3JhbmNlXCI+VmVpbCBvZiBJZ25vcmFuY2U8L2J1dHRvbj5cbiAgICAgICAgICAgIFx1MjAxNCBiZWZvcmUga25vd2luZyB3aG8geW91IHdpbGwgYmUgYm9ybiBhcyFcbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwic3RhcnQtdHV0b3JpYWxcIj5CZWdpbiBDb25zdGl0dXRpb248L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgZGF0YS1hY3Rpb249XCJzdGFydC1za2lwXCI+U2tpcCBUdXRvcmlhbDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgJHtzLmdsb3NzYXJ5T3BlbiA/IHRoaXMucmVuZGVyR2xvc3NhcnlNb2RhbChzLmdsb3NzYXJ5Rm9jdXNUZXJtKSA6ICcnfVxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckh1ZEJhcihzOiBVSVN0YXRlU25hcHNob3QpOiBzdHJpbmcge1xuICAgIGNvbnN0IGJ1ZGdldENsYXNzID0gcy5tZXRyaWNzLmJ1ZGdldEJhbGFuY2UgPCAwID8gJ2JhZCcgOiBzLm1ldHJpY3MuYnVkZ2V0QmFsYW5jZSA8PSA2ID8gJ3dhcm4nIDogJ2dvb2QnO1xuICAgIGNvbnN0IGxvd2VzdExpdmUgPVxuICAgICAgcy5vdXRjb21lcy5sZW5ndGggPiAwXG4gICAgICAgID8gTWF0aC5taW4oLi4ucy5vdXRjb21lcy5tYXAoKG8pID0+IG8ud2VsbGJlaW5nKSlcbiAgICAgICAgOiBzLm1ldHJpY3MucHJvamVjdGVkRmxvb3I7XG4gICAgY29uc3QgZmxvb3JDbGFzcyA9IGxvd2VzdExpdmUgPj0gNjAgPyAnZ29vZCcgOiBsb3dlc3RMaXZlID49IDUwID8gJ3dhcm4nIDogJ2JhZCc7XG4gICAgY29uc3QgZmxvb3JMYWJlbCA9IHMub3V0Y29tZXMubGVuZ3RoID4gMCA/ICdMb3dlc3QgU2VhdCcgOiAnRXN0LiBGbG9vcic7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGhlYWRlciBjbGFzcz1cImh1ZC1iYXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgPHNwYW4+Um91bmQgJHtzLnNob2NrLnJvdW5kTnVtYmVyfS8ke1JPVU5EUy5sZW5ndGh9PC9zcGFuPlxuICAgICAgICAgICAgPHN0cm9uZz4ke3Muc2hvY2suc2hvcnROYW1lfTwvc3Ryb25nPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCAke2J1ZGdldENsYXNzfSBpbnRlcmFjdGl2ZVwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiIGRhdGEtdGVybT1cIkJ1ZGdldCBCYWxhbmNlXCIgc3R5bGU9XCJjdXJzb3I6cG9pbnRlclwiPlxuICAgICAgICAgICAgPHNwYW4+QnVkZ2V0PC9zcGFuPlxuICAgICAgICAgICAgPHN0cm9uZz4ke3MubWV0cmljcy5idWRnZXRCYWxhbmNlID49IDAgPyBgKyR7cy5tZXRyaWNzLmJ1ZGdldEJhbGFuY2V9YCA6IHMubWV0cmljcy5idWRnZXRCYWxhbmNlfTwvc3Ryb25nPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCAke2Zsb29yQ2xhc3N9IGludGVyYWN0aXZlXCIgZGF0YS1hY3Rpb249XCJvcGVuLWdsb3NzYXJ5XCIgZGF0YS10ZXJtPVwiTGVhc3QtQWR2YW50YWdlZFwiIHN0eWxlPVwiY3Vyc29yOnBvaW50ZXJcIj5cbiAgICAgICAgICAgIDxzcGFuPiR7Zmxvb3JMYWJlbH08L3NwYW4+XG4gICAgICAgICAgICA8c3Ryb25nPiR7bG93ZXN0TGl2ZX0vMTAwPC9zdHJvbmc+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuIGludGVyYWN0aXZlXCIgZGF0YS1hY3Rpb249XCJvcGVuLWdsb3NzYXJ5XCI+R2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG4gaW50ZXJhY3RpdmVcIiBkYXRhLWFjdGlvbj1cInJlb3Blbi10dXRvcmlhbFwiIHRpdGxlPVwiUmVwbGF5IEd1aWRlXCI+R3VpZGU8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG4gaW50ZXJhY3RpdmVcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1tdXRlXCI+XG4gICAgICAgICAgICAke3MubXV0ZWQgPyAnU291bmQ6IE9mZicgOiAnU291bmQ6IE9uJ31cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2hlYWRlcj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEcmFmdGluZyhzOiBVSVN0YXRlU25hcHNob3QpOiBzdHJpbmcge1xuICAgIGNvbnN0IHBpbGxhciA9IFBJTExBUlMuZmluZCgocCkgPT4gcC5pZCA9PT0gcy5hY3RpdmVQaWxsYXIpID8/IFBJTExBUlNbMF07XG4gICAgY29uc3QgcGlsbGFyUG9saWNpZXMgPSBQT0xJQ0lFUy5maWx0ZXIoKHApID0+IHAucGlsbGFyID09PSBzLmFjdGl2ZVBpbGxhcik7XG4gICAgY29uc3QgYnVkZ2V0T2sgPSBzLm1ldHJpY3MuYnVkZ2V0QmFsYW5jZSA+PSAwO1xuXG4gICAgY29uc3QgZmxvb3JDbGFzcyA9IHMubWV0cmljcy5wcm9qZWN0ZWRGbG9vciA+PSA2MCA/ICdnb29kJyA6IHMubWV0cmljcy5wcm9qZWN0ZWRGbG9vciA+PSA1MCA/ICd3YXJuJyA6ICdiYWQnO1xuICAgIGNvbnN0IGJ1ZGdldENsYXNzID0gYnVkZ2V0T2sgPyAnZ29vZCcgOiAnYmFkJztcblxuICAgIGNvbnN0IHNob2NrQmFubmVyID1cbiAgICAgIHMuc2hvY2sucm91bmROdW1iZXIgPiAxXG4gICAgICAgID8gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaG9jay1iYW5uZXIgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2hvY2stYmFkZ2VcIj5TaG9jazwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaG9jay10ZXh0XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+JHtzLnNob2NrLnNob3J0TmFtZX06PC9zdHJvbmc+ICR7cy5zaG9jay5kZXNjcmlwdGlvbn1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICAgIDogJyc7XG5cbiAgICBjb25zdCBsZWZ0Qm90dG9tQ2FyZCA9IHMudHV0b3JpYWxBY3RpdmVcbiAgICAgID8gdGhpcy5yZW5kZXJUdXRvcmlhbChzKVxuICAgICAgOiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNjYWxlLXJlYWRvdXQtY2FyZCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDsganVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47IGFsaWduLWl0ZW1zOmNlbnRlcjsgZ2FwOjhweDtcIj5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTNweDsgY29sb3I6dmFyKC0tZ29sZC1saWdodCk7IGZvbnQtd2VpZ2h0OjcwMDtcIj5TY2FsZXMgb2YgSnVzdGljZSBSZWFkb3V0PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4OyBjb2xvcjp2YXIoLS10ZXh0LW11dGVkKTtcIj5Hb2FsOiBGbG9vciA2MCsgJmFtcDsgQnVkZ2V0IFx1MjI2NSAwPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2NhbGUtbWV0cmljcy1yb3dcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3hcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiPkZhaXJuZXNzPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbCAke3MubWV0cmljcy5mYWlybmVzc0luZGV4ID49IDY1ID8gJ2dvb2QnIDogJ3dhcm4nfVwiPiR7cy5tZXRyaWNzLmZhaXJuZXNzSW5kZXh9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3hcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiPlByb3NwZXJpdHk8L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtdmFsXCI+JHtzLm1ldHJpY3MucHJvc3Blcml0eUluZGV4fTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtbGFiZWxcIj5Fc3QuIEZsb29yPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbCAke2Zsb29yQ2xhc3N9XCI+JHtzLm1ldHJpY3MucHJvamVjdGVkRmxvb3J9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxtYWluIGNsYXNzPVwic3RhZ2UtbGF5b3V0XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGFnZS1sZWZ0LXNwYWNlclwiPlxuICAgICAgICAgICR7c2hvY2tCYW5uZXJ9XG4gICAgICAgICAgJHtsZWZ0Qm90dG9tQ2FyZH1cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJwYW5lbC1jYXJkIGludGVyYWN0aXZlXCIgYXJpYS1sYWJlbD1cIlBvbGljeSBEcmFmdGluZ1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cInBhbmVsLXRpdGxlXCI+JHtwaWxsYXIudGl0bGV9PC9oMj5cbiAgICAgICAgICAgICAgPHAgY2xhc3M9XCJwYW5lbC1zdWJ0aXRsZVwiPiR7cGlsbGFyLnN1YnRpdGxlfTwvcD5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci10YWJzXCIgcm9sZT1cInRhYmxpc3RcIj5cbiAgICAgICAgICAgICR7UElMTEFSUy5tYXAoKHApID0+IHtcbiAgICAgICAgICAgICAgY29uc3QgY2hvc2VuID0gZ2V0UG9saWN5QnlJZChzLnBvbGljaWVzW3AuaWRdKTtcbiAgICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICAgICAgICBjbGFzcz1cInBpbGxhci10YWIgJHtwLmlkID09PSBzLmFjdGl2ZVBpbGxhciA/ICdhY3RpdmUnIDogJyd9XCJcbiAgICAgICAgICAgICAgICAgIGRhdGEtYWN0aW9uPVwic2VsZWN0LXBpbGxhclwiXG4gICAgICAgICAgICAgICAgICBkYXRhLXBpbGxhcj1cIiR7cC5pZH1cIlxuICAgICAgICAgICAgICAgICAgcm9sZT1cInRhYlwiXG4gICAgICAgICAgICAgICAgICBhcmlhLXNlbGVjdGVkPVwiJHtwLmlkID09PSBzLmFjdGl2ZVBpbGxhcn1cIlxuICAgICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPiR7cC5zaG9ydFRpdGxlfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbGFyLXRhYi10YWdcIj4ke2Nob3Nlbi5zaG9ydExhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgIH0pLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBvbGljeS1saXN0XCI+XG4gICAgICAgICAgICAke3BpbGxhclBvbGljaWVzXG4gICAgICAgICAgICAgIC5tYXAoKG9wdCkgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzLnBvbGljaWVzW29wdC5waWxsYXJdID09PSBvcHQuaWQ7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVkZ2V0QmFkZ2UgPVxuICAgICAgICAgICAgICAgICAgb3B0LmJ1ZGdldERlbHRhID4gMFxuICAgICAgICAgICAgICAgICAgICA/IGA8c3BhbiBjbGFzcz1cImJhZGdlIGJhZGdlLXJldlwiPiske29wdC5idWRnZXREZWx0YX0gRnVuZHM8L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgICA6IG9wdC5idWRnZXREZWx0YSA8IDBcbiAgICAgICAgICAgICAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJiYWRnZSBiYWRnZS1jb3N0XCI+JHtvcHQuYnVkZ2V0RGVsdGF9IENvc3Q8L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgICA6IGA8c3BhbiBjbGFzcz1cImJhZGdlIGJhZGdlLWZyZWVcIj4wIENvc3Q8L3NwYW4+YDtcbiAgICAgICAgICAgICAgICBjb25zdCBmYWlyQmFkZ2UgPVxuICAgICAgICAgICAgICAgICAgb3B0LmZhaXJuZXNzSW1wYWN0ID49IDE1XG4gICAgICAgICAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwiYmFkZ2UgYmFkZ2UtZmFpclwiPkhpZ2ggRmFpcm5lc3M8L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgICA6IG9wdC5mYWlybmVzc0ltcGFjdCA+IDBcbiAgICAgICAgICAgICAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJiYWRnZSBiYWRnZS1mYWlyXCI+RmFpcjwvc3Bhbj5gXG4gICAgICAgICAgICAgICAgICAgIDogJyc7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgICAgICAgICAgY2xhc3M9XCJwb2xpY3ktb3B0aW9uICR7aXNTZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ31cIlxuICAgICAgICAgICAgICAgICAgICBkYXRhLWFjdGlvbj1cInNlbGVjdC1wb2xpY3lcIlxuICAgICAgICAgICAgICAgICAgICBkYXRhLXBpbGxhcj1cIiR7b3B0LnBpbGxhcn1cIlxuICAgICAgICAgICAgICAgICAgICBkYXRhLXBvbGljeT1cIiR7b3B0LmlkfVwiXG4gICAgICAgICAgICAgICAgICA+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwb2xpY3ktdG9wXCI+XG4gICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwb2xpY3ktbmFtZVwiPiR7aXNTZWxlY3RlZCA/ICdcdTI3MTMgJyA6ICcnfSR7b3B0Lm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwb2xpY3ktYmFkZ2VzXCI+JHtidWRnZXRCYWRnZX0ke2ZhaXJCYWRnZX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwb2xpY3ktZGVzY1wiPiR7b3B0LmRlc2NyaXB0aW9ufTwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicG9saWN5LXJlYWx3b3JsZFwiPlJlYWwtd29ybGQgbm90ZTogJHtvcHQucmVhbFdvcmxkTm90ZX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgIWJ1ZGdldE9rXG4gICAgICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiYnVkZ2V0LXdhcm5pbmdcIj5CdWRnZXQgaXMgJHtzLm1ldHJpY3MuYnVkZ2V0QmFsYW5jZX0hIFJhaXNlIHRheGVzIG9yIGxvd2VyIGEgY29zdCB0byByZWFjaCAwKy48L2Rpdj5gXG4gICAgICAgICAgICAgICAgICA6IGA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4OyBjb2xvcjp2YXIoLS10ZXh0LW11dGVkKTtcIj5SZWFkeSB0byB0ZXN0IGJlaGluZCB0aGUgVmVpbD8gPHN0cm9uZyBjbGFzcz1cIm1ldHJpYy12YWwgJHtidWRnZXRDbGFzc31cIiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O1wiPkJ1ZGdldCArJHtzLm1ldHJpY3MuYnVkZ2V0QmFsYW5jZX08L3N0cm9uZz48L3NwYW4+YFxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwibG9jay1jb25zdGl0dXRpb25cIj5cbiAgICAgICAgICAgICAgTG9jayBDb25zdGl0dXRpb24gJmFtcDsgTGlmdCBWZWlsXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9zZWN0aW9uPlxuICAgICAgPC9tYWluPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRlc3RpbmcoczogVUlTdGF0ZVNuYXBzaG90KTogc3RyaW5nIHtcbiAgICBjb25zdCBzcGluc0RvbmUgPSBzLm91dGNvbWVzLmxlbmd0aDtcbiAgICBjb25zdCBhbGxEb25lID0gc3BpbnNEb25lID49IDEwO1xuICAgIGNvbnN0IGN1cnJlbnQgPSBzLm91dGNvbWVzW3Muc2VsZWN0ZWRPdXRjb21lSW5kZXhdID8/IHMub3V0Y29tZXNbcy5vdXRjb21lcy5sZW5ndGggLSAxXSA/PyBudWxsO1xuXG4gICAgbGV0IGxvd2VzdElkeCA9IC0xO1xuICAgIGxldCBsb3dlc3RTY29yZSA9IDk5OTtcbiAgICBzLm91dGNvbWVzLmZvckVhY2goKG8sIGlkeCkgPT4ge1xuICAgICAgaWYgKG8ud2VsbGJlaW5nIDwgbG93ZXN0U2NvcmUpIHtcbiAgICAgICAgbG93ZXN0U2NvcmUgPSBvLndlbGxiZWluZztcbiAgICAgICAgbG93ZXN0SWR4ID0gaWR4O1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3Qgc3BvdGxpZ2h0SHRtbCA9IGN1cnJlbnRcbiAgICAgID8gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2l0aXplbi1zcG90bGlnaHRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2l0aXplbi1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaXRpemVuLW5hbWVcIj4ke2N1cnJlbnQuYXJjaGV0eXBlLm5hbWV9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2l0aXplbi1zY29yZS1waWxsICR7Y3VycmVudC5zdGF0dXN9XCI+XG4gICAgICAgICAgICAgIFdlbGxiZWluZyAke2N1cnJlbnQud2VsbGJlaW5nfSBcdTIwMjIgJHtjdXJyZW50LnN0YXR1cyA9PT0gJ3Rocml2aW5nJyA/ICdUaHJpdmluZycgOiBjdXJyZW50LnN0YXR1cyA9PT0gJ2RlY2VudCcgPyAnRGVjZW50JyA6ICdTdHJ1Z2dsaW5nJ31cbiAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2l0aXplbi10cmFpdHNcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJhaXQtY2hpcFwiPiR7Y3VycmVudC5hcmNoZXR5cGUud2VhbHRofTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJhaXQtY2hpcFwiPiR7Y3VycmVudC5hcmNoZXR5cGUuaGVhbHRofTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJhaXQtY2hpcFwiPiR7Y3VycmVudC5hcmNoZXR5cGUubG9jYXRpb259PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJhcnNcIj5cbiAgICAgICAgICAgICR7dGhpcy5yZW5kZXJTdGF0QmFyKCdFZHVjYXRpb24nLCBjdXJyZW50LmVkdWNhdGlvbil9XG4gICAgICAgICAgICAke3RoaXMucmVuZGVyU3RhdEJhcignSGVhbHRoY2FyZScsIGN1cnJlbnQuaGVhbHRoY2FyZSl9XG4gICAgICAgICAgICAke3RoaXMucmVuZGVyU3RhdEJhcignRmluYW5jZXMnLCBjdXJyZW50LmZpbmFuY2lhbCl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNpdGl6ZW4tcmVhc29uXCI+JHtjdXJyZW50LnJlYXNvbn08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgICA6IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNpdGl6ZW4tc3BvdGxpZ2h0XCIgc3R5bGU9XCJ0ZXh0LWFsaWduOmNlbnRlcjsgcGFkZGluZzoxOHB4O1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaXRpemVuLW5hbWVcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206NnB4O1wiPlJlYWR5IHRvIFNwaW4gdGhlIEJpcnRoIFdoZWVsITwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwiY2l0aXplbi1yZWFzb25cIj5UYXAgdGhlIGdvbGRlbiB3aGVlbCBvciBwcmVzcyA8c3Ryb25nPlNwaW4gV2hlZWw8L3N0cm9uZz4gdG8gc3RlcCBpbnRvIGEgcmFuZG9tIGNpdGl6ZW4ncyBzaG9lcyAoMTAgc3BpbnMgdG90YWwpLjwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxtYWluIGNsYXNzPVwidGVzdGluZy1sYXlvdXRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIndoZWVsLWNvbHVtblwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aGVlbC1jb250cm9scyBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgIWFsbERvbmVcbiAgICAgICAgICAgICAgICA/IGBcbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwic3Bpbi13aGVlbFwiICR7cy53aGVlbFNwaW5uaW5nID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgICAgICAgJHtzLndoZWVsU3Bpbm5pbmcgPyAnU3Bpbm5pbmcuLi4nIDogYFNwaW4gV2hlZWwgKCR7c3BpbnNEb25lfS8xMClgfVxuICAgICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwic3Bpbi1hbGxcIiAke3Mud2hlZWxTcGlubmluZyA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICAgICAgICAgIEZhc3QtRm9yd2FyZCBBbGxcbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgICA6IGBcbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwib3Blbi1yZXZpZXdcIj5cbiAgICAgICAgICAgICAgICAgICAgQ29uc3VsdCBTYWdlIFZlcmFcbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJwYW5lbC1jYXJkIGludGVyYWN0aXZlXCIgYXJpYS1sYWJlbD1cIkNpdGl6ZW4gQmlydGggT3V0Y29tZXNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJwYW5lbC10aXRsZVwiPlJhbmRvbS1CaXJ0aCBUZXN0ICgke3NwaW5zRG9uZX0vMTApPC9oMj5cbiAgICAgICAgICAgICAgPHAgY2xhc3M9XCJwYW5lbC1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgICAgIEV2ZXJ5IGNpdGl6ZW4gbmVlZHMgV2VsbGJlaW5nIDYwKyBcdTIwMTQgd2F0Y2ggdGhlXG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRlcm0tcGlsbFwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiIGRhdGEtdGVybT1cIkxlYXN0LUFkdmFudGFnZWRcIj5MZWFzdC1BZHZhbnRhZ2VkPC9idXR0b24+XG4gICAgICAgICAgICAgICAgc2VhdCFcbiAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAke3Nwb3RsaWdodEh0bWx9XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicm9zdGVyLWdyaWRcIj5cbiAgICAgICAgICAgICR7cy5vdXRjb21lc1xuICAgICAgICAgICAgICAubWFwKChvLCBpZHgpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBpc0xvd2VzdCA9IGlkeCA9PT0gbG93ZXN0SWR4O1xuICAgICAgICAgICAgICAgIGNvbnN0IGxvd0NsYXNzID0gaXNMb3dlc3QgPyAoby53ZWxsYmVpbmcgPj0gNjAgPyAnbG93ZXN0LXBhc3MnIDogJ2xvd2VzdCcpIDogJyc7XG4gICAgICAgICAgICAgICAgY29uc3Qgc2NvcmVDb2xvciA9XG4gICAgICAgICAgICAgICAgICBvLndlbGxiZWluZyA+PSA3NSA/ICd2YXIoLS1lbWVyYWxkKScgOiBvLndlbGxiZWluZyA+PSA2MCA/ICd2YXIoLS1hbWJlciknIDogJ3ZhcigtLWNyaW1zb24pJztcbiAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInJvc3Rlci1pdGVtICR7bG93Q2xhc3N9XCIgZGF0YS1hY3Rpb249XCJzZWxlY3Qtb3V0Y29tZVwiIGRhdGEtaW5kZXg9XCIke2lkeH1cIj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJvc3Rlci1tZXRhXCI+XG4gICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJvc3Rlci1uYW1lXCI+XG4gICAgICAgICAgICAgICAgICAgICAgICAjJHtpZHggKyAxfSAke28uYXJjaGV0eXBlLm5hbWV9ICR7aXNMb3dlc3QgPyAnXHUyNjA1JyA6ICcnfVxuICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyb3N0ZXItc3ViXCI+JHtvLmFyY2hldHlwZS5zaG9ydFRhZ308L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicm9zdGVyLXNjb3JlXCIgc3R5bGU9XCJjb2xvcjoke3Njb3JlQ29sb3J9XCI+JHtvLndlbGxiZWluZ308L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgICAke0FycmF5LmZyb20oeyBsZW5ndGg6IE1hdGgubWF4KDAsIDEwIC0gcy5vdXRjb21lcy5sZW5ndGgpIH0sIChfLCBrKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IG51bSA9IHMub3V0Y29tZXMubGVuZ3RoICsgayArIDE7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJvc3Rlci1pdGVtXCIgc3R5bGU9XCJvcGFjaXR5OjAuNDI7IGN1cnNvcjpkZWZhdWx0OyBib3JkZXItc3R5bGU6ZGFzaGVkO1wiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJvc3Rlci1tZXRhXCI+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyb3N0ZXItbmFtZVwiPlNlYXQgIyR7bnVtfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicm9zdGVyLXN1YlwiPlNwaW4gd2hlZWwgdG8gcmV2ZWFsPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicm9zdGVyLXNjb3JlXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS10ZXh0LW11dGVkKVwiPlx1MjAxNDwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgIH0pLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L3NlY3Rpb24+XG4gICAgICA8L21haW4+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3RhdEJhcihsYWJlbDogc3RyaW5nLCB2YWw6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgY29sb3IgPSB2YWwgPj0gNzUgPyAnIzM0RDM5OScgOiB2YWwgPj0gNjAgPyAnI0ZCQkYyNCcgOiAnI0ZCNzE4NSc7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJhci1pdGVtXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJhci1oZWFkXCI+PHNwYW4+JHtsYWJlbH08L3NwYW4+PHN0cm9uZz4ke3ZhbH08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdHJhY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3ZhbH0lOyBiYWNrZ3JvdW5kOiR7Y29sb3J9O1wiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsKHM6IFVJU3RhdGVTbmFwc2hvdCk6IHN0cmluZyB7XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3MudHV0b3JpYWxTdGVwXSA/PyBUVVRPUklBTF9TVEVQU1swXTtcbiAgICBjb25zdCBpc0xhc3QgPSBzLnR1dG9yaWFsU3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxO1xuICAgIHJldHVybiBgXG4gICAgICA8YXNpZGUgY2xhc3M9XCJ0dXRvcmlhbC1jYXJkIGludGVyYWN0aXZlXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJJbnRlcmFjdGl2ZSBUdXRvcmlhbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtc3RlcC1sYWJlbFwiPkd1aWRlZCBUb3VyIFx1MjAyMiBTdGVwICR7cy50dXRvcmlhbFN0ZXAgKyAxfSBvZiAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH08L2Rpdj5cbiAgICAgICAgPGgzIGNsYXNzPVwidHV0b3JpYWwtdGl0bGVcIj4ke3N0ZXAudGl0bGV9PC9oMz5cbiAgICAgICAgPHAgY2xhc3M9XCJ0dXRvcmlhbC1ib2R5XCI+JHtzdGVwLmJvZHl9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgZGF0YS1hY3Rpb249XCJ0dXRvcmlhbC1za2lwXCI+U2tpcCBUdXRvcmlhbDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwidHV0b3JpYWwtbmV4dFwiPlxuICAgICAgICAgICAgJHtpc0xhc3QgPyAnU3RhcnQgRHJhZnRpbmcnIDogJ05leHQgU3RlcCd9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9hc2lkZT5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb25jZXB0UG9wdXAocG9wdXA6IENvbmNlcHRQb3B1cCk6IHN0cmluZyB7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcCBpbnRlcmFjdGl2ZVwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1leWVicm93XCI+TmV3IENvbmNlcHQ8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJwYW5lbC10aXRsZVwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToxMHB4O1wiPiR7cG9wdXAudGl0bGV9PC9oMj5cbiAgICAgICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxNXB4OyBsaW5lLWhlaWdodDoxLjU1OyBjb2xvcjp2YXIoLS1pdm9yeSk7IG1hcmdpbi1ib3R0b206MTJweDtcIj4ke3BvcHVwLmJvZHl9PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZW50b3ItcXVvdGVcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MTZweDtcIj4ke3BvcHVwLnRpcH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4OyBqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cImRpc21pc3MtY29uY2VwdFwiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNZW50b3JNb2RhbChzOiBVSVN0YXRlU25hcHNob3QpOiBzdHJpbmcge1xuICAgIGlmICghcy52ZXJkaWN0KSByZXR1cm4gJyc7XG4gICAgY29uc3QgdiA9IHMudmVyZGljdDtcbiAgICBjb25zdCBpc0ZpbmFsUm91bmQgPSBzLnJvdW5kSW5kZXggPj0gUk9VTkRTLmxlbmd0aCAtIDE7XG4gICAgY29uc3QgZmxvb3JDbGFzcyA9IHYubGVhc3RBZHZhbnRhZ2VkLndlbGxiZWluZyA+PSBzLnNob2NrLm1pbkZsb29yVGFyZ2V0ID8gJ2dvb2QnIDogJ2JhZCc7XG4gICAgY29uc3QgYnVkZ2V0Q2xhc3MgPSB2LmJ1ZGdldEJhbGFuY2UgPj0gMCA/ICdnb29kJyA6ICdiYWQnO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcCBpbnRlcmFjdGl2ZVwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiIGFyaWEtbGFiZWw9XCJTYWdlIFZlcmEgRmVlZGJhY2tcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWVudG9yLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1lbnRvci1hdmF0YXJcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5WPC9kaXY+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtZXllYnJvd1wiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToycHg7XCI+V2lzZSBQaGlsb3NvcGhlciBNZW50b3IgXHUyMDIyIFNhZ2UgVmVyYTwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJwYW5lbC10aXRsZVwiPiR7di5oZWFkbGluZX08L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidmVyZGljdC1ncmlkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiPkxlYXN0LUFkdmFudGFnZWQ8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbCAke2Zsb29yQ2xhc3N9XCI+JHt2LmxlYXN0QWR2YW50YWdlZC53ZWxsYmVpbmd9IC8gNjArPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiIHN0eWxlPVwibWFyZ2luLXRvcDoycHg7XCI+JHt2LmxlYXN0QWR2YW50YWdlZC5hcmNoZXR5cGUubmFtZX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLWxhYmVsXCI+QXZlcmFnZSBXZWxsYmVpbmc8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbFwiPiR7di5hdmdXZWxsYmVpbmd9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiIHN0eWxlPVwibWFyZ2luLXRvcDoycHg7XCI+MTAgQ2l0aXplbnM8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLWxhYmVsXCI+QnVkZ2V0IEJhbGFuY2U8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbCAke2J1ZGdldENsYXNzfVwiPiR7di5idWRnZXRCYWxhbmNlID49IDAgPyBgKyR7di5idWRnZXRCYWxhbmNlfWAgOiB2LmJ1ZGdldEJhbGFuY2V9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiIHN0eWxlPVwibWFyZ2luLXRvcDoycHg7XCI+R29hbDogMCs8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZW50b3ItcXVvdGVcIj5cdTIwMUMke3YubWVzc2FnZX1cdTIwMUQ8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7IGp1c3RpZnktY29udGVudDpmbGV4LWVuZDsgZ2FwOjEwcHg7IGZsZXgtd3JhcDp3cmFwOyBtYXJnaW4tdG9wOjE0cHg7XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwicmV2aXNlXCI+UmV2aXNlIENvbnN0aXR1dGlvbjwvYnV0dG9uPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgdi5wYXNzZWRcbiAgICAgICAgICAgICAgICA/IGA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cIm5leHQtcm91bmRcIj5cbiAgICAgICAgICAgICAgICAgICAgJHtpc0ZpbmFsUm91bmQgPyAnQ29tcGxldGUgQ2hhcnRlcicgOiBgTmV4dDogJHtST1VORFNbcy5yb3VuZEluZGV4ICsgMV0uc2hvcnROYW1lfWB9XG4gICAgICAgICAgICAgICAgICA8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbXBsZXRlTW9kYWwoczogVUlTdGF0ZVNuYXBzaG90KTogc3RyaW5nIHtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGludGVyYWN0aXZlXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCIgYXJpYS1sYWJlbD1cIkNoYXJ0ZXIgQ29tcGxldGVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1leWVicm93XCI+Q29uc3RpdHV0aW9uYWwgUGhpbG9zb3BoZXI8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCIgc3R5bGU9XCJmb250LXNpemU6MzRweDsgbWFyZ2luLWJvdHRvbToxMHB4O1wiPkEgRmFpciBTb2NpZXR5IEZvcmdlZCE8L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjE0cHg7XCI+XG4gICAgICAgICAgICBZb3UgZ3VpZGVkIHlvdXIgc29jaWV0eSB0aHJvdWdoIG5vcm1hbCB0aW1lcywgYW4gQXV0b21hdGlvbiBXYXZlLCBhbmQgYSBDb21wb3VuZCBEcm91Z2h0ICZhbXA7IE1lZGljYWwgQ3Jpc2lzXHUyMDE0cHJvdGVjdGluZyBldmVuIHRoZSBsZWFzdC1hZHZhbnRhZ2VkIGNpdGl6ZW4gYmVoaW5kIHRoZSBWZWlsIG9mIElnbm9yYW5jZS5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZlcmRpY3QtZ3JpZFwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToxNnB4O1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3hcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtbGFiZWxcIj5GaW5hbCBGYWlybmVzcyBTY29yZTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtdmFsIGdvb2RcIj4ke3Muc2NvcmV9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiPkJlc3QgU2NvcmU8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbFwiPiR7TWF0aC5tYXgocy5zY29yZSwgcy5iZXN0U2NvcmUpfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3hcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtbGFiZWxcIj5TaG9ja3MgQ2xlYXJlZDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtdmFsIGdvb2RcIj4zIC8gMzwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZW50b3ItcXVvdGVcIiBzdHlsZT1cInRleHQtYWxpZ246bGVmdDtcIj5cbiAgICAgICAgICAgIFx1MjAxQ1JlYWwtd29ybGQgdGFrZWF3YXk6IFdoZW5ldmVyIHlvdSBkZXNpZ24gcnVsZXMgZm9yIGEgY2xhc3Nyb29tLCB0ZWFtLCBvciBjb3VudHJ5LCBhc2sgeW91cnNlbGZcdTIwMTR3b3VsZCB0aGlzIHJ1bGUgc3RpbGwgZmVlbCBmYWlyIGlmIEkgZGlkbid0IGtub3cgd2hpY2ggc2VhdCBJJ2QgZ2V0P1x1MjAxRCBcdTIwMTQgU2FnZSBWZXJhXG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDsganVzdGlmeS1jb250ZW50OmNlbnRlcjsgZ2FwOjEycHg7IG1hcmdpbi10b3A6MTZweDtcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwicGxheS1hZ2FpblwiPkZvcmdlIE5ldyBDb25zdGl0dXRpb248L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHbG9zc2FyeU1vZGFsKGZvY3VzVGVybTogc3RyaW5nIHwgbnVsbCk6IHN0cmluZyB7XG4gICAgY29uc3QgZW50cmllcyA9IE9iamVjdC52YWx1ZXMoR0xPU1NBUlkpO1xuICAgIC8vIFB1dCBmb2N1c2VkIHRlcm0gZmlyc3QgaWYgcHJvdmlkZWRcbiAgICBlbnRyaWVzLnNvcnQoKGEsIGIpID0+IHtcbiAgICAgIGlmIChhLnRlcm0gPT09IGZvY3VzVGVybSkgcmV0dXJuIC0xO1xuICAgICAgaWYgKGIudGVybSA9PT0gZm9jdXNUZXJtKSByZXR1cm4gMTtcbiAgICAgIHJldHVybiAwO1xuICAgIH0pO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcCBpbnRlcmFjdGl2ZVwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiIGFyaWEtbGFiZWw9XCJQbGFpbi1MYW5ndWFnZSBHbG9zc2FyeVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206OHB4O1wiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MnB4O1wiPlBsYWluLUxhbmd1YWdlIEd1aWRlPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cInBhbmVsLXRpdGxlXCI+RmFpcm5lc3MgR2xvc3Nhcnk8L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG5cIiBkYXRhLWFjdGlvbj1cImNsb3NlLWdsb3NzYXJ5XCI+Q2xvc2U8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPlxuICAgICAgICAgICAgJHtlbnRyaWVzXG4gICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgKGUpID0+IGBcbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1lbnRyeVwiIHN0eWxlPVwiJHtlLnRlcm0gPT09IGZvY3VzVGVybSA/ICdib3JkZXItY29sb3I6dmFyKC0tZ29sZCk7IGJhY2tncm91bmQ6cmdiYSgyNDUsMTU4LDExLDAuMTQpOycgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2UudGVybX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7ZS5wbGFpbkRlZmluaXRpb259PC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDsgY29sb3I6dmFyKC0tZ29sZC1saWdodCk7IG1hcmdpbi10b3A6NHB4O1wiPkV4YW1wbGU6ICR7ZS5leGFtcGxlfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgYCxcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIENJVElaRU5fQVJDSEVUWVBFUyxcbiAgQ09OQ0VQVF9QT1BVUFMsXG4gIERFRkFVTFRfUE9MSUNJRVMsXG4gIFJPVU5EUyxcbiAgVFVUT1JJQUxfU1RFUFMsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBWZWN0b3JTY2VuZVJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQge1xuICBldmFsdWF0ZUNpdGl6ZW4sXG4gIGV2YWx1YXRlQ29uc3RpdHV0aW9uLFxuICBnZW5lcmF0ZU1lbnRvckZlZWRiYWNrLFxufSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHtcbiAgQ2l0aXplbk91dGNvbWUsXG4gIENvbmNlcHRQb3B1cCxcbiAgR2FtZVNjcmVlbixcbiAgTWVudG9yVmVyZGljdCxcbiAgUGlsbGFySWQsXG4gIFBsYXlQaGFzZSxcbiAgUG9saWN5U2VsZWN0aW9uLFxuICBTYXZlZFByb2dyZXNzLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEdhbWVVSSB9IGZyb20gJy4vdWknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICd2ZWlsX29mX2ZhaXJuZXNzX3Byb2dyZXNzX3YxJztcblxuY2xhc3MgVmVpbE9mRmFpcm5lc3NHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBWZWN0b3JTY2VuZVJlbmRlcmVyO1xuICBwcml2YXRlIGF1ZGlvOiBHYW1lQXVkaW87XG4gIHByaXZhdGUgdWk6IEdhbWVVSTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IFBsYXlQaGFzZSA9ICdkcmFmdGluZyc7XG4gIHByaXZhdGUgcm91bmRJbmRleCA9IDA7XG4gIHByaXZhdGUgYWN0aXZlUGlsbGFyOiBQaWxsYXJJZCA9ICd0YXhlcyc7XG4gIHByaXZhdGUgcG9saWNpZXM6IFBvbGljeVNlbGVjdGlvbiA9IHsgLi4uREVGQVVMVF9QT0xJQ0lFUyB9O1xuXG4gIHByaXZhdGUgb3V0Y29tZXM6IENpdGl6ZW5PdXRjb21lW10gPSBbXTtcbiAgcHJpdmF0ZSByZW1haW5pbmdDaXRpemVuSWRzOiBudW1iZXJbXSA9IFtdO1xuICBwcml2YXRlIHNlbGVjdGVkT3V0Y29tZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSB2ZXJkaWN0OiBNZW50b3JWZXJkaWN0IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gVHV0b3JpYWwgJiBqdXN0LWluLXRpbWUgY29uY2VwdCBwb3B1cHNcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgY29uY2VwdFBvcHVwOiBDb25jZXB0UG9wdXAgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBnbG9zc2FyeUZvY3VzVGVybTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gV2hlZWwgYW5pbWF0aW9uIHN0YXRlXG4gIHByaXZhdGUgd2hlZWxBbmdsZSA9IDA7XG4gIHByaXZhdGUgd2hlZWxTdGFydEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSB3aGVlbFRhcmdldEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSB3aGVlbFNwaW5FbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSB3aGVlbFNwaW5EdXJhdGlvbiA9IDEuNDU7XG4gIHByaXZhdGUgd2hlZWxTcGlubmluZyA9IGZhbHNlO1xuICBwcml2YXRlIHBlbmRpbmdDaXRpemVuSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RUaWNrSW5kZXggPSAtMTtcbiAgcHJpdmF0ZSBjbGFwcGVyS2ljayA9IDA7XG4gIHByaXZhdGUgaGlnaGxpZ2h0ZWRTZWdtZW50OiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICAvLyBTY29yZSAmIHBlcnNpc3RlbmNlXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RGcmFtZVRpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICAgIGlmICghY2FudmFzIHx8ICF1aVJvb3QpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyByZXF1aXJlZCAjZ2FtZS1jYW52YXMgb3IgI3VpLXJvb3QgZWxlbWVudHMnKTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFZlY3RvclNjZW5lUmVuZGVyZXIoY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICAgIHRoaXMudWkgPSBuZXcgR2FtZVVJKHVpUm9vdCwge1xuICAgICAgb25TdGFydDogKHNraXApID0+IHRoaXMuc3RhcnRHYW1lKHNraXApLFxuICAgICAgb25TZWxlY3RQaWxsYXI6IChwaWxsYXIpID0+IHRoaXMuc2VsZWN0UGlsbGFyKHBpbGxhciksXG4gICAgICBvblNlbGVjdFBvbGljeTogKHBpbGxhciwgcG9saWN5SWQpID0+IHRoaXMuc2VsZWN0UG9saWN5KHBpbGxhciwgcG9saWN5SWQpLFxuICAgICAgb25Mb2NrQ29uc3RpdHV0aW9uOiAoKSA9PiB0aGlzLmxvY2tDb25zdGl0dXRpb24oKSxcbiAgICAgIG9uU3BpbldoZWVsOiAoKSA9PiB0aGlzLnNwaW5XaGVlbCgpLFxuICAgICAgb25TcGluQWxsUmVtYWluaW5nOiAoKSA9PiB0aGlzLnNwaW5BbGxSZW1haW5pbmcoKSxcbiAgICAgIG9uU2VsZWN0T3V0Y29tZTogKGluZGV4KSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRPdXRjb21lSW5kZXggPSBpbmRleDtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBvbk9wZW5NZW50b3JSZXZpZXc6ICgpID0+IHRoaXMub3Blbk1lbnRvclJldmlldygpLFxuICAgICAgb25SZXZpc2VDb25zdGl0dXRpb246ICgpID0+IHRoaXMucmV2aXNlQ29uc3RpdHV0aW9uKCksXG4gICAgICBvbk5leHRSb3VuZDogKCkgPT4gdGhpcy5uZXh0Um91bmQoKSxcbiAgICAgIG9uUGxheUFnYWluOiAoKSA9PiB0aGlzLnBsYXlBZ2FpbigpLFxuICAgICAgb25UdXRvcmlhbE5leHQ6ICgpID0+IHRoaXMuYWR2YW5jZVR1dG9yaWFsKCksXG4gICAgICBvblR1dG9yaWFsU2tpcDogKCkgPT4gdGhpcy5za2lwVHV0b3JpYWwoKSxcbiAgICAgIG9uRGlzbWlzc0NvbmNlcHRQb3B1cDogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNvbmNlcHRQb3B1cCA9IG51bGw7XG4gICAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICB9LFxuICAgICAgb25PcGVuR2xvc3Nhcnk6ICh0ZXJtKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuZ2xvc3NhcnlGb2N1c1Rlcm0gPSB0ZXJtID8/IG51bGw7XG4gICAgICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBvbkNsb3NlR2xvc3Nhcnk6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICB9LFxuICAgICAgb25SZW9wZW5UdXRvcmlhbDogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2RyYWZ0aW5nJykge1xuICAgICAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmdsb3NzYXJ5Rm9jdXNUZXJtID0gJ1ZlaWwgb2YgSWdub3JhbmNlJztcbiAgICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuYm9vdHN0cmFwKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAvLyBMb2FkIHNhdmVkIGJlc3Qgc2NvcmUgJiBwcmVsb2FkIGF1ZGlvL2ZvbnRzXG4gICAgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7XG4gICAgICAgIGJlc3RGYWlybmVzc1Njb3JlOiAwLFxuICAgICAgICBoaWdoZXN0Um91bmRDbGVhcmVkOiAwLFxuICAgICAgICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gc2F2ZWQuYmVzdEZhaXJuZXNzU2NvcmUgfHwgMDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBzdG9yYWdlIGVycm9yc1xuICAgIH1cblxuICAgIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1VJKHRydWUpO1xuICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVDYW52YXNQb2ludGVyRG93bik7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmhhbmRsZUtleURvd24pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZUNhbnZhc1BvaW50ZXJEb3duID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnBoYXNlID09PSAndGVzdGluZycgJiYgIXRoaXMud2hlZWxTcGlubmluZyAmJiAhdGhpcy5jb25jZXB0UG9wdXAgJiYgIXRoaXMuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCB4ID0gZS5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgICAgY29uc3QgeSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgY29uc3QgdyA9IHRoaXMucmVuZGVyZXIud2hlZWxSZWN0O1xuICAgICAgY29uc3QgZHggPSB4IC0gdy5jeDtcbiAgICAgIGNvbnN0IGR5ID0geSAtIHcuY3k7XG4gICAgICBpZiAody5yYWRpdXMgPiAwICYmIGR4ICogZHggKyBkeSAqIGR5IDw9ICh3LnJhZGl1cyArIDE4KSAqICh3LnJhZGl1cyArIDE4KSkge1xuICAgICAgICB0aGlzLnNwaW5XaGVlbCgpO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZUtleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIGlmICh0aGlzLmdsb3NzYXJ5T3Blbikge1xuICAgICAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmNvbmNlcHRQb3B1cCkge1xuICAgICAgICB0aGlzLmNvbmNlcHRQb3B1cCA9IG51bGw7XG4gICAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnBoYXNlID09PSAndGVzdGluZycgJiYgIXRoaXMud2hlZWxTcGlubmluZyAmJiAhdGhpcy5jb25jZXB0UG9wdXAgJiYgIXRoaXMuZ2xvc3NhcnlPcGVuICYmIHRoaXMub3V0Y29tZXMubGVuZ3RoIDwgMTApIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNwaW5XaGVlbCgpO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICBwcml2YXRlIGN1cnJlbnRTaG9jaygpIHtcbiAgICByZXR1cm4gUk9VTkRTW01hdGgubWluKHRoaXMucm91bmRJbmRleCwgUk9VTkRTLmxlbmd0aCAtIDEpXTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoc2tpcFR1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2VsZWN0KCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5waGFzZSA9ICdkcmFmdGluZyc7XG4gICAgdGhpcy5yb3VuZEluZGV4ID0gMDtcbiAgICB0aGlzLmFjdGl2ZVBpbGxhciA9ICd0YXhlcyc7XG4gICAgdGhpcy5wb2xpY2llcyA9IHsgLi4uREVGQVVMVF9QT0xJQ0lFUyB9O1xuICAgIHRoaXMub3V0Y29tZXMgPSBbXTtcbiAgICB0aGlzLnZlcmRpY3QgPSBudWxsO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSAhc2tpcFR1dG9yaWFsO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuY29uY2VwdFBvcHVwID0gbnVsbDtcbiAgICB0aGlzLnN5bmNVSSh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RQaWxsYXIocGlsbGFyOiBQaWxsYXJJZCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuYWN0aXZlUGlsbGFyID0gcGlsbGFyO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0UG9saWN5KHBpbGxhcjogUGlsbGFySWQsIHBvbGljeUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgaWYgKHRoaXMucG9saWNpZXNbcGlsbGFyXSA9PT0gcG9saWN5SWQpIHJldHVybjtcbiAgICB0aGlzLnBvbGljaWVzID0geyAuLi50aGlzLnBvbGljaWVzLCBbcGlsbGFyXTogcG9saWN5SWQgfTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTY2FsZSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgICBjb25zdCBuZXh0UGlsbGFyID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdPy5oaWdobGlnaHRQaWxsYXI7XG4gICAgICBpZiAobmV4dFBpbGxhcikgdGhpcy5hY3RpdmVQaWxsYXIgPSBuZXh0UGlsbGFyO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIGxvY2tDb25zdGl0dXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVZlaWwoKTtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5waGFzZSA9ICd0ZXN0aW5nJztcbiAgICB0aGlzLm91dGNvbWVzID0gW107XG4gICAgdGhpcy5zZWxlY3RlZE91dGNvbWVJbmRleCA9IDA7XG4gICAgdGhpcy52ZXJkaWN0ID0gbnVsbDtcbiAgICB0aGlzLmhpZ2hsaWdodGVkU2VnbWVudCA9IG51bGw7XG4gICAgdGhpcy53aGVlbFNwaW5uaW5nID0gZmFsc2U7XG5cbiAgICAvLyBTaHVmZmxlIGFsbCAxMCByZWFsaXN0aWMgY2l0aXplbiBzZWF0cyBzbyBldmVyeSAxMC1zcGluIHJ1biB0ZXN0cyB0aGUgZW50aXJlIHNvY2lldHkgZmFpcmx5XG4gICAgdGhpcy5yZW1haW5pbmdDaXRpemVuSWRzID0gQ0lUSVpFTl9BUkNIRVRZUEVTLm1hcCgoYykgPT4gYy5pZCk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmVtYWluaW5nQ2l0aXplbklkcy5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgICBjb25zdCBqID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKGkgKyAxKSk7XG4gICAgICBbdGhpcy5yZW1haW5pbmdDaXRpemVuSWRzW2ldLCB0aGlzLnJlbWFpbmluZ0NpdGl6ZW5JZHNbal1dID0gW1xuICAgICAgICB0aGlzLnJlbWFpbmluZ0NpdGl6ZW5JZHNbal0sXG4gICAgICAgIHRoaXMucmVtYWluaW5nQ2l0aXplbklkc1tpXSxcbiAgICAgIF07XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ3doZWVsX2ludHJvJykpIHtcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZCgnd2hlZWxfaW50cm8nKTtcbiAgICAgIHRoaXMuY29uY2VwdFBvcHVwID0gQ09OQ0VQVF9QT1BVUFMud2hlZWxfaW50cm87XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgc3BpbldoZWVsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3Rlc3RpbmcnIHx8IHRoaXMud2hlZWxTcGlubmluZyB8fCB0aGlzLnJlbWFpbmluZ0NpdGl6ZW5JZHMubGVuZ3RoID09PSAwKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbmV4dElkID0gdGhpcy5yZW1haW5pbmdDaXRpemVuSWRzLnNoaWZ0KCkhO1xuICAgIHRoaXMucGVuZGluZ0NpdGl6ZW5JZCA9IG5leHRJZDtcbiAgICB0aGlzLndoZWVsU3Bpbm5pbmcgPSB0cnVlO1xuICAgIHRoaXMud2hlZWxTcGluRWxhcHNlZCA9IDA7XG4gICAgdGhpcy53aGVlbFNwaW5EdXJhdGlvbiA9IDEuMjU7XG4gICAgdGhpcy53aGVlbFN0YXJ0QW5nbGUgPSB0aGlzLndoZWVsQW5nbGU7XG5cbiAgICAvLyBDb21wdXRlIHRhcmdldCBhbmdsZSBzbyBzZWdtZW50IGBuZXh0SWRgIGxhbmRzIGRpcmVjdGx5IHVuZGVyIHRoZSB0b3AgcG9pbnRlciAoLVBJLzIpXG4gICAgY29uc3QgY291bnQgPSBDSVRJWkVOX0FSQ0hFVFlQRVMubGVuZ3RoO1xuICAgIGNvbnN0IHNlZ0FuZ2xlID0gKE1hdGguUEkgKiAyKSAvIGNvdW50O1xuICAgIGNvbnN0IGRlc2lyZWRDZW50ZXIgPSAtKG5leHRJZCArIDAuNSkgKiBzZWdBbmdsZTtcbiAgICBjb25zdCBmdWxsU3BpbnMgPSAzICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMik7XG4gICAgY29uc3QgY3VycmVudE5vcm0gPSAoKHRoaXMud2hlZWxBbmdsZSAlIChNYXRoLlBJICogMikpICsgTWF0aC5QSSAqIDIpICUgKE1hdGguUEkgKiAyKTtcbiAgICBjb25zdCB0YXJnZXROb3JtID0gKChkZXNpcmVkQ2VudGVyICUgKE1hdGguUEkgKiAyKSkgKyBNYXRoLlBJICogMikgJSAoTWF0aC5QSSAqIDIpO1xuICAgIGxldCBkZWx0YSA9IHRhcmdldE5vcm0gLSBjdXJyZW50Tm9ybTtcbiAgICBpZiAoZGVsdGEgPD0gMCkgZGVsdGEgKz0gTWF0aC5QSSAqIDI7XG4gICAgdGhpcy53aGVlbFRhcmdldEFuZ2xlID0gdGhpcy53aGVlbFN0YXJ0QW5nbGUgKyBmdWxsU3BpbnMgKiBNYXRoLlBJICogMiArIGRlbHRhO1xuICAgIHRoaXMubGFzdFRpY2tJbmRleCA9IE1hdGguZmxvb3IodGhpcy53aGVlbEFuZ2xlIC8gc2VnQW5nbGUpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIHNwaW5BbGxSZW1haW5pbmcoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAndGVzdGluZycgfHwgdGhpcy53aGVlbFNwaW5uaW5nKSByZXR1cm47XG4gICAgY29uc3Qgc2hvY2sgPSB0aGlzLmN1cnJlbnRTaG9jaygpO1xuICAgIHdoaWxlICh0aGlzLnJlbWFpbmluZ0NpdGl6ZW5JZHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgY2lkID0gdGhpcy5yZW1haW5pbmdDaXRpemVuSWRzLnNoaWZ0KCkhO1xuICAgICAgY29uc3QgYXJjaGV0eXBlID0gQ0lUSVpFTl9BUkNIRVRZUEVTW2NpZF07XG4gICAgICBjb25zdCBvdXRjb21lID0gZXZhbHVhdGVDaXRpemVuKGFyY2hldHlwZSwgdGhpcy5wb2xpY2llcywgc2hvY2spO1xuICAgICAgdGhpcy5vdXRjb21lcy5wdXNoKG91dGNvbWUpO1xuICAgICAgdGhpcy5oaWdobGlnaHRlZFNlZ21lbnQgPSBjaWQ7XG4gICAgfVxuICAgIGlmICh0aGlzLm91dGNvbWVzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRPdXRjb21lSW5kZXggPSB0aGlzLm91dGNvbWVzLmxlbmd0aCAtIDE7XG4gICAgICBjb25zdCBjb3VudCA9IENJVElaRU5fQVJDSEVUWVBFUy5sZW5ndGg7XG4gICAgICBjb25zdCBzZWdBbmdsZSA9IChNYXRoLlBJICogMikgLyBjb3VudDtcbiAgICAgIHRoaXMud2hlZWxBbmdsZSA9IC0odGhpcy5oaWdobGlnaHRlZFNlZ21lbnQhICsgMC41KSAqIHNlZ0FuZ2xlO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnBsYXlMYW5kKCk7XG4gICAgdGhpcy5vcGVuTWVudG9yUmV2aWV3KCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFdoZWVsU3BpbigpOiB2b2lkIHtcbiAgICB0aGlzLndoZWVsU3Bpbm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLndoZWVsQW5nbGUgPSB0aGlzLndoZWVsVGFyZ2V0QW5nbGU7XG4gICAgaWYgKHRoaXMucGVuZGluZ0NpdGl6ZW5JZCA9PT0gbnVsbCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY2lkID0gdGhpcy5wZW5kaW5nQ2l0aXplbklkO1xuICAgIHRoaXMucGVuZGluZ0NpdGl6ZW5JZCA9IG51bGw7XG4gICAgdGhpcy5oaWdobGlnaHRlZFNlZ21lbnQgPSBjaWQ7XG5cbiAgICBjb25zdCBhcmNoZXR5cGUgPSBDSVRJWkVOX0FSQ0hFVFlQRVNbY2lkXTtcbiAgICBjb25zdCBvdXRjb21lID0gZXZhbHVhdGVDaXRpemVuKGFyY2hldHlwZSwgdGhpcy5wb2xpY2llcywgdGhpcy5jdXJyZW50U2hvY2soKSk7XG4gICAgdGhpcy5vdXRjb21lcy5wdXNoKG91dGNvbWUpO1xuICAgIHRoaXMuc2VsZWN0ZWRPdXRjb21lSW5kZXggPSB0aGlzLm91dGNvbWVzLmxlbmd0aCAtIDE7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlMYW5kKCk7XG4gICAgY29uc3QgdyA9IHRoaXMucmVuZGVyZXIud2hlZWxSZWN0O1xuICAgIGlmICh3LnJhZGl1cyA+IDApIHtcbiAgICAgIGNvbnN0IGJ1cnN0Q29sb3IgPVxuICAgICAgICBvdXRjb21lLnN0YXR1cyA9PT0gJ3Rocml2aW5nJyA/ICcjMzREMzk5JyA6IG91dGNvbWUuc3RhdHVzID09PSAnZGVjZW50JyA/ICcjRkRFNjhBJyA6ICcjRkI3MTg1JztcbiAgICAgIHRoaXMucmVuZGVyZXIuYnVyc3RTcGFya2xlcyh3LmN4LCB3LmN5IC0gdy5yYWRpdXMgKiAwLjY1LCBidXJzdENvbG9yLCAyMik7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMub3V0Y29tZXMubGVuZ3RoID49IDEwKSB7XG4gICAgICB0aGlzLm9wZW5NZW50b3JSZXZpZXcoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgb3Blbk1lbnRvclJldmlldygpOiB2b2lkIHtcbiAgICBjb25zdCBzaG9jayA9IHRoaXMuY3VycmVudFNob2NrKCk7XG4gICAgY29uc3QgbWV0cmljcyA9IGV2YWx1YXRlQ29uc3RpdHV0aW9uKHRoaXMucG9saWNpZXMsIHNob2NrKTtcbiAgICB0aGlzLnZlcmRpY3QgPSBnZW5lcmF0ZU1lbnRvckZlZWRiYWNrKHRoaXMub3V0Y29tZXMsIHRoaXMucG9saWNpZXMsIHNob2NrLCBtZXRyaWNzLmJ1ZGdldEJhbGFuY2UpO1xuICAgIHRoaXMucGhhc2UgPSAncmV2aWV3JztcblxuICAgIGlmICh0aGlzLnZlcmRpY3QucGFzc2VkKSB7XG4gICAgICBjb25zdCByb3VuZFNjb3JlID0gTWF0aC5yb3VuZChcbiAgICAgICAgdGhpcy52ZXJkaWN0LmxlYXN0QWR2YW50YWdlZC53ZWxsYmVpbmcgKiA2ICsgdGhpcy52ZXJkaWN0LmF2Z1dlbGxiZWluZyAqIDQgKyBNYXRoLm1pbigyMCwgdGhpcy52ZXJkaWN0LmJ1ZGdldEJhbGFuY2UpICogMixcbiAgICAgICk7XG4gICAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgodGhpcy5zY29yZSwgcm91bmRTY29yZSk7XG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuYmVzdFNjb3JlKSB7XG4gICAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgICAgc2F2ZVN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7XG4gICAgICAgICAgYmVzdEZhaXJuZXNzU2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgICAgICAgIGhpZ2hlc3RSb3VuZENsZWFyZWQ6IHRoaXMucm91bmRJbmRleCArIDEsXG4gICAgICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IHRydWUsXG4gICAgICAgIH0pLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuYXVkaW8ucGxheVZpY3RvcnkoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5TWVudG9yKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgcmV2aXNlQ29uc3RpdHV0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIGlmICh0aGlzLnZlcmRpY3Q/LmZvY3VzUGlsbGFyKSB7XG4gICAgICB0aGlzLmFjdGl2ZVBpbGxhciA9IHRoaXMudmVyZGljdC5mb2N1c1BpbGxhcjtcbiAgICB9XG4gICAgdGhpcy5waGFzZSA9ICdkcmFmdGluZyc7XG4gICAgdGhpcy52ZXJkaWN0ID0gbnVsbDtcbiAgICB0aGlzLm91dGNvbWVzID0gW107XG4gICAgdGhpcy5zeW5jVUkodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgbmV4dFJvdW5kKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5yb3VuZEluZGV4ID49IFJPVU5EUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ2NvbXBsZXRlJztcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVZpY3RvcnkoKTtcbiAgICAgIHRoaXMuc3luY1VJKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucm91bmRJbmRleCArPSAxO1xuICAgIHRoaXMucGhhc2UgPSAnZHJhZnRpbmcnO1xuICAgIHRoaXMudmVyZGljdCA9IG51bGw7XG4gICAgdGhpcy5vdXRjb21lcyA9IFtdO1xuICAgIHRoaXMuYXVkaW8ucGxheVNob2NrKCk7XG5cbiAgICBpZiAoIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygnc2hvY2tfaW50cm8nKSkge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKCdzaG9ja19pbnRybycpO1xuICAgICAgdGhpcy5jb25jZXB0UG9wdXAgPSBDT05DRVBUX1BPUFVQUy5zaG9ja19pbnRybztcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNVSSh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QWdhaW4oKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEdhbWUodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihkdCwgMC4wNSk7XG5cbiAgICBpZiAodGhpcy53aGVlbFNwaW5uaW5nKSB7XG4gICAgICB0aGlzLndoZWVsU3BpbkVsYXBzZWQgKz0gY2xhbXBlZER0O1xuICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIHRoaXMud2hlZWxTcGluRWxhcHNlZCAvIHRoaXMud2hlZWxTcGluRHVyYXRpb24pO1xuICAgICAgLy8gQ3ViaWMgZWFzZS1vdXQgZm9yIHNhdGlzZnlpbmcgd2hlZWwgZGVjZWxlcmF0aW9uXG4gICAgICBjb25zdCBlYXNlZCA9IDEgLSBNYXRoLnBvdygxIC0gdCwgMyk7XG4gICAgICB0aGlzLndoZWVsQW5nbGUgPSB0aGlzLndoZWVsU3RhcnRBbmdsZSArICh0aGlzLndoZWVsVGFyZ2V0QW5nbGUgLSB0aGlzLndoZWVsU3RhcnRBbmdsZSkgKiBlYXNlZDtcblxuICAgICAgY29uc3Qgc2VnQW5nbGUgPSAoTWF0aC5QSSAqIDIpIC8gQ0lUSVpFTl9BUkNIRVRZUEVTLmxlbmd0aDtcbiAgICAgIGNvbnN0IHRpY2tJZHggPSBNYXRoLmZsb29yKHRoaXMud2hlZWxBbmdsZSAvIHNlZ0FuZ2xlKTtcbiAgICAgIGlmICh0aWNrSWR4ICE9PSB0aGlzLmxhc3RUaWNrSW5kZXgpIHtcbiAgICAgICAgdGhpcy5sYXN0VGlja0luZGV4ID0gdGlja0lkeDtcbiAgICAgICAgdGhpcy5jbGFwcGVyS2ljayA9IDE7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2soKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICB0aGlzLmZpbmlzaFdoZWVsU3BpbigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuY2xhcHBlcktpY2sgPSBNYXRoLm1heCgwLCB0aGlzLmNsYXBwZXJLaWNrIC0gY2xhbXBlZER0ICogOC41KTtcblxuICAgIGNvbnN0IHNob2NrID0gdGhpcy5jdXJyZW50U2hvY2soKTtcbiAgICBjb25zdCBtZXRyaWNzID0gZXZhbHVhdGVDb25zdGl0dXRpb24odGhpcy5wb2xpY2llcywgc2hvY2spO1xuXG4gICAgdGhpcy5yZW5kZXJlci51cGRhdGUoY2xhbXBlZER0LCB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICB0YXJnZXRTY2FsZVRpbHQ6IG1ldHJpY3Muc2NhbGVUaWx0LFxuICAgICAgZmFpcm5lc3NJbmRleDogbWV0cmljcy5mYWlybmVzc0luZGV4LFxuICAgICAgYnVkZ2V0QmFsYW5jZTogbWV0cmljcy5idWRnZXRCYWxhbmNlLFxuICAgICAgdmVpbFRhcmdldE9wZW46IHRoaXMucGhhc2UgPT09ICd0ZXN0aW5nJyB8fCB0aGlzLnBoYXNlID09PSAncmV2aWV3JyB8fCB0aGlzLnBoYXNlID09PSAnY29tcGxldGUnID8gMSA6IDAsXG4gICAgICB3aGVlbEFuZ2xlOiB0aGlzLndoZWVsQW5nbGUsXG4gICAgICB3aGVlbFNwaW5uaW5nOiB0aGlzLndoZWVsU3Bpbm5pbmcsXG4gICAgICBjbGFwcGVyS2ljazogdGhpcy5jbGFwcGVyS2ljayxcbiAgICAgIGhpZ2hsaWdodGVkU2VnbWVudDogdGhpcy5oaWdobGlnaHRlZFNlZ21lbnQsXG4gICAgICBzaG9ja0FjdGl2ZTogc2hvY2sucm91bmROdW1iZXIgPiAxLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzaG9jayA9IHRoaXMuY3VycmVudFNob2NrKCk7XG4gICAgY29uc3QgbWV0cmljcyA9IGV2YWx1YXRlQ29uc3RpdHV0aW9uKHRoaXMucG9saWNpZXMsIHNob2NrKTtcblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHRhcmdldFNjYWxlVGlsdDogbWV0cmljcy5zY2FsZVRpbHQsXG4gICAgICBmYWlybmVzc0luZGV4OiBtZXRyaWNzLmZhaXJuZXNzSW5kZXgsXG4gICAgICBidWRnZXRCYWxhbmNlOiBtZXRyaWNzLmJ1ZGdldEJhbGFuY2UsXG4gICAgICB2ZWlsVGFyZ2V0T3BlbjogdGhpcy5waGFzZSA9PT0gJ3Rlc3RpbmcnIHx8IHRoaXMucGhhc2UgPT09ICdyZXZpZXcnIHx8IHRoaXMucGhhc2UgPT09ICdjb21wbGV0ZScgPyAxIDogMCxcbiAgICAgIHdoZWVsQW5nbGU6IHRoaXMud2hlZWxBbmdsZSxcbiAgICAgIHdoZWVsU3Bpbm5pbmc6IHRoaXMud2hlZWxTcGlubmluZyxcbiAgICAgIGNsYXBwZXJLaWNrOiB0aGlzLmNsYXBwZXJLaWNrLFxuICAgICAgaGlnaGxpZ2h0ZWRTZWdtZW50OiB0aGlzLmhpZ2hsaWdodGVkU2VnbWVudCxcbiAgICAgIHNob2NrQWN0aXZlOiBzaG9jay5yb3VuZE51bWJlciA+IDEsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAobm93OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWF4KDAsIChub3cgLSB0aGlzLmxhc3RGcmFtZVRpbWUpIC8gMTAwMCk7XG4gICAgdGhpcy5sYXN0RnJhbWVUaW1lID0gbm93O1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgc3luY1VJKGZvcmNlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBzaG9jayA9IHRoaXMuY3VycmVudFNob2NrKCk7XG4gICAgY29uc3QgbWV0cmljcyA9IGV2YWx1YXRlQ29uc3RpdHV0aW9uKHRoaXMucG9saWNpZXMsIHNob2NrKTtcblxuICAgIHRoaXMudWkucmVuZGVyKFxuICAgICAge1xuICAgICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgICAgcm91bmRJbmRleDogdGhpcy5yb3VuZEluZGV4LFxuICAgICAgICBzaG9jayxcbiAgICAgICAgYWN0aXZlUGlsbGFyOiB0aGlzLmFjdGl2ZVBpbGxhcixcbiAgICAgICAgcG9saWNpZXM6IHRoaXMucG9saWNpZXMsXG4gICAgICAgIG1ldHJpY3MsXG4gICAgICAgIG91dGNvbWVzOiB0aGlzLm91dGNvbWVzLFxuICAgICAgICBzZWxlY3RlZE91dGNvbWVJbmRleDogdGhpcy5zZWxlY3RlZE91dGNvbWVJbmRleCxcbiAgICAgICAgd2hlZWxTcGlubmluZzogdGhpcy53aGVlbFNwaW5uaW5nLFxuICAgICAgICB0dXRvcmlhbEFjdGl2ZTogdGhpcy50dXRvcmlhbEFjdGl2ZSxcbiAgICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgICAgY29uY2VwdFBvcHVwOiB0aGlzLmNvbmNlcHRQb3B1cCxcbiAgICAgICAgZ2xvc3NhcnlPcGVuOiB0aGlzLmdsb3NzYXJ5T3BlbixcbiAgICAgICAgZ2xvc3NhcnlGb2N1c1Rlcm06IHRoaXMuZ2xvc3NhcnlGb2N1c1Rlcm0sXG4gICAgICAgIHZlcmRpY3Q6IHRoaXMudmVyZGljdCxcbiAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIH0sXG4gICAgICBmb3JjZSxcbiAgICApO1xuICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIGNvbnN0IG1ldHJpY3MgPSBldmFsdWF0ZUNvbnN0aXR1dGlvbih0aGlzLnBvbGljaWVzLCB0aGlzLmN1cnJlbnRTaG9jaygpKTtcbiAgICBjb25zdCBsb3dlc3QgPVxuICAgICAgdGhpcy5vdXRjb21lcy5sZW5ndGggPiAwID8gTWF0aC5taW4oLi4udGhpcy5vdXRjb21lcy5tYXAoKG8pID0+IG8ud2VsbGJlaW5nKSkgOiBudWxsO1xuXG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICByb3VuZDogdGhpcy5yb3VuZEluZGV4ICsgMSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBzcGluc0RvbmU6IHRoaXMub3V0Y29tZXMubGVuZ3RoLFxuICAgICAgYnVkZ2V0QmFsYW5jZTogbWV0cmljcy5idWRnZXRCYWxhbmNlLFxuICAgICAgbGVhc3RBZHZhbnRhZ2VkU2NvcmU6IGxvd2VzdCxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHBvbGljaWVzOiB7IC4uLnRoaXMucG9saWNpZXMgfSxcbiAgICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtZXRyaWNzID0gZXZhbHVhdGVDb25zdGl0dXRpb24odGhpcy5wb2xpY2llcywgdGhpcy5jdXJyZW50U2hvY2soKSk7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgICAgcm91bmQ6IDEsXG4gICAgICAgIHNjb3JlOiAwLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgc3BpbnNEb25lOiAwLFxuICAgICAgICBidWRnZXRCYWxhbmNlOiBtZXRyaWNzLmJ1ZGdldEJhbGFuY2UsXG4gICAgICAgIGxlYXN0QWR2YW50YWdlZFNjb3JlOiBudWxsLFxuICAgICAgICB0dXRvcmlhbEFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHBvbGljaWVzOiB7IC4uLnRoaXMucG9saWNpZXMgfSxcbiAgICAgICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBzdGVwRHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oc3RlcER0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKHNraXA/OiBib29sZWFuKSA9PiB0aGlzLnN0YXJ0R2FtZShza2lwKSxcbiAgICAgIHNlbGVjdFBvbGljeTogKHBpbGxhciwgcG9saWN5SWQpID0+IHRoaXMuc2VsZWN0UG9saWN5KHBpbGxhciwgcG9saWN5SWQpLFxuICAgICAgbG9ja0NvbnN0aXR1dGlvbjogKCkgPT4gdGhpcy5sb2NrQ29uc3RpdHV0aW9uKCksXG4gICAgICBzcGluV2hlZWw6ICgpID0+IHRoaXMuc3BpbldoZWVsKCksXG4gICAgICBzcGluQWxsUmVtYWluaW5nOiAoKSA9PiB0aGlzLnNwaW5BbGxSZW1haW5pbmcoKSxcbiAgICAgIG5leHRSb3VuZDogKCkgPT4gdGhpcy5uZXh0Um91bmQoKSxcbiAgICAgIHJldmlzZUNvbnN0aXR1dGlvbjogKCkgPT4gdGhpcy5yZXZpc2VDb25zdGl0dXRpb24oKSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgVmVpbE9mRmFpcm5lc3NHYW1lKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxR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LFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLEtBQUs7QUFBQSxNQUNMLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsS0FBSztBQUFBLE1BQ0wsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixLQUFLO0FBQUEsTUFDTCxZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLEtBQUs7QUFBQSxNQUNMLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsS0FBSztBQUFBLE1BQ0wsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixLQUFLO0FBQUEsTUFDTCxZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLEtBQUs7QUFBQSxNQUNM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
