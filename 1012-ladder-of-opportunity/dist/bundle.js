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

  // src/data.ts
  var MAX_GENERATIONS = 5;
  var BASE_GENERATION_BUDGET = 12;
  var POLICY_PILLARS = [
    {
      id: "literacy",
      name: "Early Childhood Literacy",
      icon: "\u{1F4DA}",
      costPerLevel: 2,
      maxLevelPerGen: 4,
      unlockGen: 1,
      shortDesc: "Pre-K reading tutors & well-stocked classrooms. Compounds strongly across future generations.",
      realWorldNote: "Children reading proficiently by 3rd grade are 4\xD7 more likely to graduate high school on time."
    },
    {
      id: "transit",
      name: "Reliable Transit",
      icon: "\u{1F686}",
      costPerLevel: 2,
      maxLevelPerGen: 4,
      unlockGen: 1,
      shortDesc: "Frequent buses & light rail connecting Cedar Creek families to magnet schools and jobs.",
      realWorldNote: "Shortening daily commutes is one of the strongest predictors of escaping neighborhood poverty."
    },
    {
      id: "broadband",
      name: "Community Broadband",
      icon: "\u{1F4E1}",
      costPerLevel: 2,
      maxLevelPerGen: 4,
      unlockGen: 1,
      shortDesc: "Affordable high-speed internet & homework hubs that close the digital divide.",
      realWorldNote: "Reliable home internet lets students complete online assignments, apply for financial aid, and reach remote mentors."
    },
    {
      id: "apprenticeship",
      name: "Apprenticeship Bridges",
      icon: "\u{1F91D}",
      costPerLevel: 2,
      maxLevelPerGen: 4,
      unlockGen: 2,
      shortDesc: "Paid internships & mentorship networks that build social capital and career pathways.",
      realWorldNote: "Unlocks in Generation 2: pairs talented teens with local engineers, nurses, and skilled trades."
    }
  ];
  var TAX_BRACKETS = [
    {
      id: "low",
      label: "Low 3%",
      ratePercent: 3,
      revenueDelta: -4,
      growthModifier: 1.5,
      tradeoffText: "Smaller city budget (-$4M), but slightly faster private job growth."
    },
    {
      id: "balanced",
      label: "Balanced 5%",
      ratePercent: 5,
      revenueDelta: 0,
      growthModifier: 0,
      tradeoffText: "Standard city funding with steady local business growth."
    },
    {
      id: "progressive",
      label: "Progressive 7%",
      ratePercent: 7,
      revenueDelta: 6,
      growthModifier: -1.5,
      tradeoffText: "Raises +$6M more for public infrastructure; slightly cools private hiring."
    }
  ];
  var GLOSSARY_TERMS = {
    "upward-mobility": {
      id: "upward-mobility",
      term: "Upward Mobility",
      definition: "The ability of a person or family to move to a higher economic and educational level than where they started.",
      example: "Example: Leo\u2019s child becoming the first in the family to finish college or a skilled trade program."
    },
    "opportunity-gap": {
      id: "opportunity-gap",
      term: "Opportunity Gap",
      definition: "The unfair difference in resources\u2014like school funding, safe transit, and mentors\u2014available to equally talented students in different ZIP codes.",
      example: "Example: Maya and Leo both have 92 Talent, yet start 46 mobility points apart because of their neighborhoods."
    },
    "social-capital": {
      id: "social-capital",
      term: "Social Capital",
      definition: "The helpful connections, mentors, and community networks that share advice, job leads, and encouragement.",
      example: "Example: Apprenticeship Bridges introduce Cedar Creek students to mentors who help them land their first career."
    },
    "structural-barrier": {
      id: "structural-barrier",
      term: "Structural Barrier",
      definition: "An obstacle built into a community\u2019s systems\u2014like underfunded schools or missing bus routes\u2014that holds people back regardless of personal effort.",
      example: "Example: A 90-minute bus ride that makes it hard to attend after-school robotics or a part-time job."
    },
    "tax-base": {
      id: "tax-base",
      term: "Local Tax Base",
      definition: "The total local income and property value a city can tax to pay for public schools, buses, libraries, and broadband.",
      example: "Example: Raising the local bracket funds more classrooms now, while keeping taxes balanced supports local businesses."
    },
    "intergenerational": {
      id: "intergenerational",
      term: "Intergenerational Mobility",
      definition: "How opportunities compound from parents to children and grandchildren across multiple generations.",
      example: "Example: Early literacy investments in Generation 1 help parents read with their own kids in Generation 2."
    }
  };
  var TUTORIAL_STEPS = [
    {
      badge: "Step 1 of 3 \xB7 The Starting Line",
      title: "Equal Talent, Different Neighborhoods",
      bodyHtml: "<p>Meet <strong>Maya</strong> (Oakridge Heights) and <strong>Leo</strong> (Cedar Creek). Both students start with the exact same <strong>92 Talent</strong>\u2014curious, hardworking, and bright.</p><p>Yet Oakridge has well-funded schools, rapid transit, and strong mentors, while Cedar Creek faces <strong>Structural Barriers</strong> that create a <strong>46-point Opportunity Gap</strong>.</p>",
      callout: "Your goal as Civic Policy Planner: narrow the Opportunity Gap over 5 generations without letting either neighborhood fall behind."
    },
    {
      badge: "Step 2 of 3 \xB7 Your Policy Toolkit",
      title: "Invest City Budgets & Watch the Curves",
      bodyHtml: "<p>Each generation, spend your <strong>City Equity Budget</strong> using the <strong>+ / \u2212</strong> buttons on Literacy, Transit, Broadband, and (starting Gen 2) Apprenticeship Bridges.</p><p>Notice the <strong>dashed projection line</strong> on the Mobility Curve chart\u2014it previews how your choices will lift Cedar Creek\u2019s next generation!</p>",
      callout: "Tip: You can also adjust the Local Tax Bracket to raise extra revenue, or tap any dotted teal word for a plain-language definition."
    },
    {
      badge: "Step 3 of 3 \xB7 Real-World Trade-Offs",
      title: "Plan Across 5 Generations",
      bodyHtml: "<p>Good policies compound over time\u2014early literacy and broadband help today\u2019s students become tomorrow\u2019s mentors.</p><p>Watch out for <strong>Economic Downturns</strong> in later generations: when tax revenue drops, you will face realistic tough choices on public school budgets.</p>",
      callout: 'Ready? Allocate your Generation 1 budget and click "Simulate Generation 2 \u2192" when set!'
    }
  ];
  var DOWNTURN_EVENT_GEN3 = {
    id: "downturn-gen3",
    generation: 3,
    title: "Regional Economic Downturn!",
    badge: "Fiscal Crisis \xB7 Generation 3",
    description: "A nationwide recession hits local businesses and property values. City tax revenue suddenly drops by $6M! As Policy Planner, you must choose how the city responds before allocating this generation\u2019s budget.",
    revenueDrop: 6,
    choices: [
      {
        id: "protect-schools",
        title: "Protect Public Schools, Pause Transit Expansion",
        effectSummary: "Keeps school funding intact, gives +$4M emergency relief, but Transit Access drops \u22126.",
        schoolDelta: 2,
        transitDelta: -6,
        mentorDelta: 0,
        budgetDelta: 4,
        civicLesson: "Protecting classrooms preserved foundational learning, though longer commutes briefly slowed job access."
      },
      {
        id: "progressive-levy",
        title: "Pass Progressive Stabilization Levy (7% Tax)",
        effectSummary: "Shifts tax bracket to Progressive (+$6M), protecting schools & transit, but private hiring softens (\u22123 Mentors).",
        schoolDelta: 0,
        transitDelta: 0,
        mentorDelta: -3,
        budgetDelta: 6,
        taxShift: "progressive",
        civicLesson: "A progressive levy shielded public infrastructure during the recession, showing how counter-cyclical funding steadies mobility."
      },
      {
        id: "budget-freeze",
        title: "Across-the-Board Public Budget Freeze",
        effectSummary: "Avoids raising taxes, but School Funding drops \u22126 and Transit drops \u22124 in Cedar Creek.",
        schoolDelta: -6,
        transitDelta: -4,
        mentorDelta: -2,
        budgetDelta: 2,
        civicLesson: "Equal percentage cuts hit underfunded neighborhoods hardest because they have less private cushion to fall back on."
      }
    ]
  };
  var GENERATION_STORIES = {
    1: {
      a: "Gen 1 \xB7 Maya: Strong public library, rapid rail, active mentors.",
      bHigh: "Gen 1 \xB7 Leo: Equally bright, ready for new neighborhood investments.",
      bLow: "Gen 1 \xB7 Leo: Equally bright, facing crowded classrooms & slow buses."
    },
    2: {
      a: "Gen 2 \xB7 Maya\u2019s family: College scholarships & summer lab internships.",
      bHigh: "Gen 2 \xB7 Leo\u2019s family: New reading labs & faster buses open magnet schools!",
      bLow: "Gen 2 \xB7 Leo\u2019s family: Long commutes still limit after-school programs."
    },
    3: {
      a: "Gen 3 \xB7 Oakridge youth: Alumni networks buffer the economic downturn.",
      bHigh: "Gen 3 \xB7 Cedar Creek youth: Broadband & apprenticeships keep careers on track.",
      bLow: "Gen 3 \xB7 Cedar Creek youth: Recession squeezes family budgets & school supplies."
    },
    4: {
      a: "Gen 4 \xB7 Oakridge: Homeownership & university pathways remain steady.",
      bHigh: "Gen 4 \xB7 Cedar Creek: Local graduates return as mentors\u2014social capital grows!",
      bLow: "Gen 4 \xB7 Cedar Creek: Talent stays high, but structural gaps slow promotions."
    },
    5: {
      a: "Gen 5 \xB7 Oakridge: Thriving civic ecosystem across five generations.",
      bHigh: "Gen 5 \xB7 Cedar Creek: Opportunity ladder built\u2014ZIP code no longer limits talent!",
      bLow: "Gen 5 \xB7 Cedar Creek: Resilient community, still working to close historic gaps."
    }
  };

  // src/chartRenderer.ts
  var LADDER_RUNGS = [
    { value: 20, label: "Literacy" },
    { value: 40, label: "High School" },
    { value: 60, label: "College/Trade" },
    { value: 80, label: "Career" },
    { value: 95, label: "Thriving" }
  ];
  var MobilityChartRenderer = class {
    canvas;
    ctx;
    slotEl;
    sim;
    width = 1280;
    height = 720;
    dpr = 1;
    elapsed = 0;
    curveReveal = 1;
    lastHistoryLen = 1;
    particles = [];
    constructor(canvas, slotEl, sim) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.slotEl = slotEl;
      this.sim = sim;
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    triggerGenerationAnimation(celebrate) {
      this.curveReveal = 0;
      if (celebrate) {
        const rect = this.getChartRect();
        const cx = rect.x + rect.w * 0.65;
        const cy = rect.y + rect.h * 0.45;
        const colors = ["#0F766E", "#14B8A6", "#D97706", "#059669", "#E05A47"];
        for (let i = 0; i < 24; i++) {
          const angle = Math.PI * 2 * i / 24 + (Math.random() - 0.5) * 0.3;
          const speed = 50 + Math.random() * 110;
          this.particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 35,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.45,
            color: colors[i % colors.length],
            size: 3 + Math.random() * 3.5
          });
        }
      }
    }
    update(dt) {
      this.elapsed += dt;
      if (this.sim.state.history.length !== this.lastHistoryLen) {
        this.lastHistoryLen = this.sim.state.history.length;
        this.curveReveal = 0;
      }
      if (this.curveReveal < 1) {
        this.curveReveal = Math.min(1, this.curveReveal + dt * 2.1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }
    }
    getChartRect() {
      if (this.sim.state.screen === "playing" && this.slotEl) {
        const r = this.slotEl.getBoundingClientRect();
        if (r.width > 120 && r.height > 90) {
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        }
      }
      const padX = Math.max(36, this.width * 0.08);
      const padY = Math.max(60, this.height * 0.14);
      return {
        x: padX,
        y: padY,
        w: Math.max(260, this.width - padX * 2),
        h: Math.max(200, this.height - padY * 2)
      };
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = "#F6F3EB";
      ctx.fillRect(0, 0, this.width, this.height);
      this.drawBlueprintGrid(ctx);
      const rect = this.getChartRect();
      if (this.sim.state.screen === "title") {
        this.drawTitlePreviewCurves(ctx, rect);
      } else {
        this.drawMobilityChart(ctx, rect);
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    drawBlueprintGrid(ctx) {
      const step = 36;
      ctx.strokeStyle = "rgba(15, 118, 110, 0.055)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < this.width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
      }
      for (let y = 0; y < this.height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
      }
      ctx.stroke();
    }
    drawTitlePreviewCurves(ctx, rect) {
      const wave = Math.sin(this.elapsed * 0.9) * 0.5 + 0.5;
      const ptsA = [78, 81, 83, 86, 89];
      const ptsB = [32, 42 + wave * 4, 52 + wave * 8, 64 + wave * 10, 76 + wave * 10];
      this.renderCurvesCore(ctx, rect, ptsA, ptsB, null, 1, true);
    }
    drawMobilityChart(ctx, rect) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      const history = this.sim.state.history;
      const ptsA = history.map((h) => h.mobilityA);
      const ptsB = history.map((h) => h.mobilityB);
      const projected = this.sim.state.screen === "playing" && this.sim.state.generation < MAX_GENERATIONS ? this.sim.getProjectedNextGen() : null;
      const ease = 1 - Math.pow(1 - this.curveReveal, 3);
      this.renderCurvesCore(ctx, rect, ptsA, ptsB, projected, ease, false);
    }
    renderCurvesCore(ctx, rect, ptsA, ptsB, projected, ease, ambientMode) {
      const padLeft = rect.w < 420 ? 34 : 122;
      const padRight = 24;
      const padTop = 18;
      const padBottom = 28;
      const plotX = rect.x + padLeft;
      const plotY = rect.y + padTop;
      const plotW = Math.max(80, rect.w - padLeft - padRight);
      const plotH = Math.max(60, rect.h - padTop - padBottom);
      const xForGen = (genIndex) => plotX + genIndex / (MAX_GENERATIONS - 1) * plotW;
      const yForVal = (val) => plotY + plotH - (val - 10) / 90 * plotH;
      ctx.save();
      ctx.font = "11px VarelaCivic, sans-serif";
      ctx.textBaseline = "middle";
      for (const rung of LADDER_RUNGS) {
        const y = yForVal(rung.value);
        ctx.strokeStyle = "rgba(71, 85, 105, 0.16)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(plotX, y);
        ctx.lineTo(plotX + plotW, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ambientMode ? "rgba(71, 85, 105, 0.4)" : "#64748B";
        ctx.textAlign = "right";
        const lbl = rect.w < 420 ? `${rung.value}` : `${rung.label} (${rung.value})`;
        ctx.fillText(lbl, plotX - 8, y);
      }
      for (let g = 0; g < MAX_GENERATIONS; g++) {
        const x = xForGen(g);
        ctx.strokeStyle = "rgba(71, 85, 105, 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, plotY);
        ctx.lineTo(x, plotY + plotH);
        ctx.stroke();
        ctx.fillStyle = ambientMode ? "rgba(30, 41, 59, 0.45)" : "#475569";
        ctx.font = "700 11px SpaceMonoCivic, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`Gen ${g + 1}`, x, plotY + plotH + 16);
      }
      const coordsA = [];
      const coordsB = [];
      for (let i = 0; i < ptsA.length; i++) {
        const isLastSegment = i === ptsA.length - 1 && i > 0;
        const prevA = i > 0 ? ptsA[i - 1] : ptsA[i];
        const prevB = i > 0 ? ptsB[i - 1] : ptsB[i];
        const x = isLastSegment ? xForGen(i - 1) + (xForGen(i) - xForGen(i - 1)) * ease : xForGen(i);
        const valA = isLastSegment ? prevA + (ptsA[i] - prevA) * ease : ptsA[i];
        const valB = isLastSegment ? prevB + (ptsB[i] - prevB) * ease : ptsB[i];
        coordsA.push({ x, y: yForVal(valA), val: Math.round(valA) });
        coordsB.push({ x, y: yForVal(valB), val: Math.round(valB) });
      }
      if (coordsA.length >= 2) {
        const grad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
        grad.addColorStop(0, ambientMode ? "rgba(15, 118, 110, 0.10)" : "rgba(15, 118, 110, 0.16)");
        grad.addColorStop(1, ambientMode ? "rgba(217, 83, 79, 0.10)" : "rgba(217, 83, 79, 0.18)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(coordsA[0].x, coordsA[0].y);
        for (let i = 1; i < coordsA.length; i++) {
          const cx = (coordsA[i - 1].x + coordsA[i].x) / 2;
          ctx.bezierCurveTo(cx, coordsA[i - 1].y, cx, coordsA[i].y, coordsA[i].x, coordsA[i].y);
        }
        for (let i = coordsB.length - 1; i >= 0; i--) {
          if (i === coordsB.length - 1) {
            ctx.lineTo(coordsB[i].x, coordsB[i].y);
          } else {
            const cx = (coordsB[i + 1].x + coordsB[i].x) / 2;
            ctx.bezierCurveTo(cx, coordsB[i + 1].y, cx, coordsB[i].y, coordsB[i].x, coordsB[i].y);
          }
        }
        ctx.closePath();
        ctx.fill();
      }
      if (projected && coordsA.length > 0 && coordsA.length < MAX_GENERATIONS) {
        const lastIdx = coordsA.length - 1;
        const nextX = xForGen(lastIdx + 1);
        const nextYA = yForVal(projected.mobilityA);
        const nextYB = yForVal(projected.mobilityB);
        const pulse = 0.55 + 0.35 * Math.sin(this.elapsed * 3.5);
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(15, 118, 110, ${pulse})`;
        ctx.beginPath();
        ctx.moveTo(coordsA[lastIdx].x, coordsA[lastIdx].y);
        ctx.lineTo(nextX, nextYA);
        ctx.stroke();
        ctx.strokeStyle = `rgba(217, 83, 79, ${pulse + 0.1})`;
        ctx.beginPath();
        ctx.moveTo(coordsB[lastIdx].x, coordsB[lastIdx].y);
        ctx.lineTo(nextX, nextYB);
        ctx.stroke();
        ctx.setLineDash([]);
        this.drawProjectedRing(ctx, nextX, nextYA, "#0F766E", projected.mobilityA, -12);
        this.drawProjectedRing(ctx, nextX, nextYB, "#D9534F", projected.mobilityB, 14);
        ctx.restore();
      }
      this.drawSmoothLine(ctx, coordsA, "#0F766E", ambientMode ? 3 : 3.5);
      this.drawSmoothLine(ctx, coordsB, "#D9534F", ambientMode ? 3 : 3.5);
      if (!ambientMode) {
        for (let i = 0; i < coordsA.length; i++) {
          this.drawNode(ctx, coordsA[i].x, coordsA[i].y, "#0F766E", coordsA[i].val, -14);
          this.drawNode(ctx, coordsB[i].x, coordsB[i].y, "#D9534F", coordsB[i].val, 15);
        }
        const lastA = coordsA[coordsA.length - 1];
        const lastB = coordsB[coordsB.length - 1];
        const gap = Math.max(0, lastA.val - lastB.val);
        const midY = (lastA.y + lastB.y) / 2;
        if (Math.abs(lastB.y - lastA.y) > 14) {
          ctx.strokeStyle = "rgba(30, 41, 59, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(lastA.x, lastA.y + 7);
          ctx.lineTo(lastB.x, lastB.y - 7);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const badgeText = `Gap: ${gap} pts`;
        ctx.font = "700 11px SpaceMonoCivic, monospace";
        const tw = ctx.measureText(badgeText).width + 14;
        const bx = Math.min(plotX + plotW - tw - 4, lastA.x + 12);
        const by = midY - 11;
        ctx.fillStyle = gap <= 16 ? "#059669" : gap <= 30 ? "#D97706" : "#1E293B";
        this.roundRect(ctx, bx, by, tw, 22, 6);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, bx + tw / 2, by + 11);
      }
      ctx.restore();
    }
    drawSmoothLine(ctx, pts, color, lineWidth) {
      if (pts.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const cx = (pts[i - 1].x + pts[i].x) / 2;
        ctx.bezierCurveTo(cx, pts[i - 1].y, cx, pts[i].y, pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }
    drawNode(ctx, x, y, color, val, labelOffsetY) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "700 11px SpaceMonoCivic, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${val}`, x, y + labelOffsetY);
    }
    drawProjectedRing(ctx, x, y, color, val, labelOffsetY) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "700 10.5px SpaceMonoCivic, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`\u2192${val}`, x, y + labelOffsetY);
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // src/simulation.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function computeMobility(nb) {
    const raw = 0.12 * nb.talent + 0.34 * nb.schoolFunding + 0.27 * nb.transitAccess + 0.27 * nb.mentorship;
    return clamp(Math.round(raw), 10, 98);
  }
  function getTaxConfig(id) {
    return TAX_BRACKETS.find((t) => t.id === id) ?? TAX_BRACKETS[1];
  }
  function createInitialState() {
    const nbA = {
      name: "Oakridge Heights",
      studentName: "Maya",
      talent: 92,
      schoolFunding: 78,
      transitAccess: 75,
      mentorship: 74,
      mobilityIndex: 78
    };
    nbA.mobilityIndex = computeMobility(nbA);
    const nbB = {
      name: "Cedar Creek",
      studentName: "Leo",
      talent: 92,
      schoolFunding: 26,
      transitAccess: 22,
      mentorship: 22,
      mobilityIndex: 32
    };
    nbB.mobilityIndex = computeMobility(nbB);
    const gap = Math.max(0, nbA.mobilityIndex - nbB.mobilityIndex);
    return {
      screen: "title",
      generation: 1,
      maxGenerations: MAX_GENERATIONS,
      score: 0,
      budgetRemaining: BASE_GENERATION_BUDGET,
      budgetTotal: BASE_GENERATION_BUDGET,
      taxBracket: "balanced",
      inDownturn: false,
      downturnResolved: false,
      allocations: { literacy: 0, transit: 0, broadband: 0, apprenticeship: 0 },
      cumulativeInvested: { literacy: 0, transit: 0, broadband: 0, apprenticeship: 0 },
      neighborhoodA: nbA,
      neighborhoodB: nbB,
      history: [
        {
          generation: 1,
          mobilityA: nbA.mobilityIndex,
          mobilityB: nbB.mobilityIndex,
          gap,
          taxBracket: "balanced",
          downturnOccurred: false
        }
      ],
      seenExplanations: {},
      lastDecisionNote: ""
    };
  }
  var CivicSimulation = class {
    state;
    constructor() {
      this.state = createInitialState();
    }
    reset(startPlaying = false) {
      this.state = createInitialState();
      if (startPlaying) {
        this.state.screen = "playing";
      }
    }
    start() {
      if (this.state.screen === "title") {
        this.state.screen = "playing";
      }
    }
    getGap() {
      return Math.max(
        0,
        this.state.neighborhoodA.mobilityIndex - this.state.neighborhoodB.mobilityIndex
      );
    }
    getSpentBudget() {
      let spent = 0;
      for (const pillar of POLICY_PILLARS) {
        spent += this.state.allocations[pillar.id] * pillar.costPerLevel;
      }
      return spent;
    }
    canAdjustPillar(id, delta) {
      if (this.state.screen !== "playing") return false;
      const pillar = POLICY_PILLARS.find((p) => p.id === id);
      if (!pillar) return false;
      if (this.state.generation < pillar.unlockGen) return false;
      const current = this.state.allocations[id];
      const next = current + delta;
      if (next < 0 || next > pillar.maxLevelPerGen) return false;
      if (delta > 0 && this.state.budgetRemaining < pillar.costPerLevel * delta) return false;
      return true;
    }
    adjustPillar(id, delta) {
      if (!this.canAdjustPillar(id, delta)) return false;
      const pillar = POLICY_PILLARS.find((p) => p.id === id);
      this.state.allocations[id] += delta;
      this.state.budgetRemaining = this.state.budgetTotal - this.getSpentBudget();
      return true;
    }
    setTaxBracket(id) {
      if (this.state.screen !== "playing") return false;
      if (this.state.taxBracket === id) return false;
      const prevTax = getTaxConfig(this.state.taxBracket);
      const nextTax = getTaxConfig(id);
      const deltaRevenue = nextTax.revenueDelta - prevTax.revenueDelta;
      const newTotal = Math.max(4, this.state.budgetTotal + deltaRevenue);
      const spent = this.getSpentBudget();
      this.state.taxBracket = id;
      this.state.budgetTotal = newTotal;
      if (spent > newTotal) {
        let over = spent - newTotal;
        for (let i = POLICY_PILLARS.length - 1; i >= 0 && over > 0; i--) {
          const p = POLICY_PILLARS[i];
          while (this.state.allocations[p.id] > 0 && over > 0) {
            this.state.allocations[p.id] -= 1;
            over -= p.costPerLevel;
          }
        }
      }
      this.state.budgetRemaining = Math.max(0, this.state.budgetTotal - this.getSpentBudget());
      return true;
    }
    applyDownturnChoice(choice) {
      const b = this.state.neighborhoodB;
      const a = this.state.neighborhoodA;
      b.schoolFunding = clamp(Math.round(b.schoolFunding + choice.schoolDelta), 12, 98);
      b.transitAccess = clamp(Math.round(b.transitAccess + choice.transitDelta), 12, 98);
      b.mentorship = clamp(Math.round(b.mentorship + choice.mentorDelta), 12, 98);
      b.mobilityIndex = computeMobility(b);
      a.schoolFunding = clamp(Math.round(a.schoolFunding + Math.round(choice.schoolDelta * 0.35)), 40, 98);
      a.mobilityIndex = computeMobility(a);
      if (choice.taxShift) {
        this.state.taxBracket = choice.taxShift;
      }
      this.state.budgetTotal = Math.max(
        6,
        this.state.budgetTotal + choice.budgetDelta
      );
      this.state.budgetRemaining = Math.max(0, this.state.budgetTotal - this.getSpentBudget());
      this.state.downturnResolved = true;
      this.state.lastDecisionNote = choice.civicLesson;
      const last = this.state.history[this.state.history.length - 1];
      if (last && last.generation === this.state.generation) {
        last.mobilityA = a.mobilityIndex;
        last.mobilityB = b.mobilityIndex;
        last.gap = this.getGap();
      }
    }
    getProjectedNextGen() {
      const { nextA, nextB } = this.computeNextNeighborhoods();
      return {
        mobilityA: nextA.mobilityIndex,
        mobilityB: nextB.mobilityIndex,
        gap: Math.max(0, nextA.mobilityIndex - nextB.mobilityIndex)
      };
    }
    computeNextNeighborhoods() {
      const s = this.state;
      const tax = getTaxConfig(s.taxBracket);
      const alloc = s.allocations;
      const nextA = {
        ...s.neighborhoodA,
        schoolFunding: clamp(Math.round(s.neighborhoodA.schoolFunding + 2.2 + tax.growthModifier * 0.4), 40, 96),
        transitAccess: clamp(Math.round(s.neighborhoodA.transitAccess + 1.8 + alloc.transit * 0.6), 40, 96),
        mentorship: clamp(Math.round(s.neighborhoodA.mentorship + 2.5 + tax.growthModifier * 0.7), 40, 97),
        mobilityIndex: 0
      };
      nextA.mobilityIndex = computeMobility(nextA);
      const literacyCompound = Math.min(6, s.cumulativeInvested.literacy * 1.1);
      const socialCapitalCompound = Math.min(6, (s.cumulativeInvested.apprenticeship + s.cumulativeInvested.broadband) * 0.85);
      const schoolGain = alloc.literacy * 5.4 + alloc.broadband * 2.4 + literacyCompound * 0.55 - (s.inDownturn ? 1.5 : 0);
      const transitGain = alloc.transit * 6 + alloc.broadband * 1 - (s.inDownturn ? 1 : 0);
      const mentorGain = alloc.apprenticeship * 6.6 + alloc.broadband * 3.2 + alloc.literacy * 1.2 + socialCapitalCompound * 0.5 + tax.growthModifier * 0.6;
      const nextB = {
        ...s.neighborhoodB,
        schoolFunding: clamp(Math.round(s.neighborhoodB.schoolFunding + schoolGain), 14, 96),
        transitAccess: clamp(Math.round(s.neighborhoodB.transitAccess + transitGain), 14, 96),
        mentorship: clamp(Math.round(s.neighborhoodB.mentorship + mentorGain), 14, 96),
        mobilityIndex: 0
      };
      nextB.mobilityIndex = computeMobility(nextB);
      return { nextA, nextB };
    }
    advanceGeneration() {
      if (this.state.screen !== "playing") {
        return { completed: false, triggeredDownturn: false, gapClosedDelta: 0 };
      }
      const prevGap = this.getGap();
      const { nextA, nextB } = this.computeNextNeighborhoods();
      for (const pillar of POLICY_PILLARS) {
        this.state.cumulativeInvested[pillar.id] += this.state.allocations[pillar.id];
      }
      this.state.neighborhoodA = nextA;
      this.state.neighborhoodB = nextB;
      this.state.generation += 1;
      const newGap = this.getGap();
      const gapClosedDelta = prevGap - newGap;
      const genPoints = Math.max(
        10,
        Math.round((46 - newGap) * 12 + nextB.mobilityIndex * 4 + Math.max(0, gapClosedDelta) * 15)
      );
      this.state.score += genPoints;
      const isDownturnGen = this.state.generation === DOWNTURN_EVENT_GEN3.generation;
      this.state.inDownturn = isDownturnGen;
      this.state.downturnResolved = !isDownturnGen;
      this.state.history.push({
        generation: this.state.generation,
        mobilityA: nextA.mobilityIndex,
        mobilityB: nextB.mobilityIndex,
        gap: newGap,
        taxBracket: this.state.taxBracket,
        downturnOccurred: isDownturnGen
      });
      this.state.allocations = { literacy: 0, transit: 0, broadband: 0, apprenticeship: 0 };
      if (this.state.generation >= this.state.maxGenerations) {
        this.state.screen = "gameover";
        this.state.budgetTotal = 0;
        this.state.budgetRemaining = 0;
        return { completed: true, triggeredDownturn: false, gapClosedDelta };
      }
      const tax = getTaxConfig(this.state.taxBracket);
      const downturnPenalty = isDownturnGen ? DOWNTURN_EVENT_GEN3.revenueDrop : 0;
      this.state.budgetTotal = Math.max(
        4,
        BASE_GENERATION_BUDGET + tax.revenueDelta - downturnPenalty
      );
      this.state.budgetRemaining = this.state.budgetTotal;
      return {
        completed: false,
        triggeredDownturn: isDownturnGen,
        gapClosedDelta
      };
    }
  };

  // src/ui.ts
  var CivicUIController = class {
    sim;
    sfx;
    onGenerationAnimated;
    titleOverlay = document.getElementById("title-overlay");
    hudRoot = document.getElementById("hud-root");
    summaryOverlay = document.getElementById("summary-overlay");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalBadge = document.getElementById("modal-badge");
    modalTitle = document.getElementById("modal-title");
    modalBody = document.getElementById("modal-body");
    modalActions = document.getElementById("modal-actions");
    glossaryBackdrop = document.getElementById("glossary-backdrop");
    glossaryList = document.getElementById("glossary-list");
    termPopover = document.getElementById("term-popover");
    popoverTitle = document.getElementById("popover-title");
    popoverDesc = document.getElementById("popover-desc");
    popoverExample = document.getElementById("popover-example");
    pillarListEl = document.getElementById("pillar-list");
    btnAdvance = document.getElementById("btn-advance");
    btnMute = document.getElementById("btn-mute");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutBadge = document.getElementById("tut-badge");
    tutTitle = document.getElementById("tut-title");
    tutText = document.getElementById("tut-text");
    tutNext = document.getElementById("tut-next");
    tutSkip = document.getElementById("tut-skip");
    tutorialIndex = 0;
    constructor(sim, sfx, onGenerationAnimated) {
      this.sim = sim;
      this.sfx = sfx;
      this.onGenerationAnimated = onGenerationAnimated;
      this.buildGlossaryDrawer();
      this.bindEvents();
      this.syncAll();
    }
    bindEvents() {
      const btnStart = document.getElementById("btn-start");
      btnStart.addEventListener("click", () => {
        this.sfx.onGestureUnlock();
        this.sfx.playAdvance();
        this.startFromTitle(true);
      });
      this.tutSkip.addEventListener("click", () => {
        this.sfx.onGestureUnlock();
        this.sfx.playClick();
        this.tutorialBanner.classList.add("hidden");
      });
      this.tutNext.addEventListener("click", () => {
        this.sfx.onGestureUnlock();
        this.sfx.playClick();
        if (this.tutorialIndex >= TUTORIAL_STEPS.length - 1) {
          this.tutorialBanner.classList.add("hidden");
        } else {
          this.tutorialIndex += 1;
          this.renderTutorialStep();
        }
      });
      const btnPlayAgain = document.getElementById("btn-play-again");
      btnPlayAgain.addEventListener("click", () => {
        this.sfx.onGestureUnlock();
        this.sfx.playClick();
        this.sim.reset(true);
        this.summaryOverlay.classList.add("hidden");
        this.hudRoot.classList.remove("hidden");
        this.onGenerationAnimated(false);
        this.syncAll();
      });
      this.btnAdvance.addEventListener("click", () => {
        this.sfx.onGestureUnlock();
        this.handleAdvanceGeneration();
      });
      document.querySelectorAll(".tax-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.sfx.onGestureUnlock();
          const taxId = btn.dataset.tax;
          if (this.sim.setTaxBracket(taxId)) {
            this.sfx.playClick();
            this.syncAll();
            if (!this.sim.state.seenExplanations["tax-shift"]) {
              this.sim.state.seenExplanations["tax-shift"] = true;
              this.showExplanationModal(
                "New System \xB7 Local Taxation",
                "badge-teal",
                "How Tax Shifts Fund Public Ladders",
                `<p>You adjusted the local tax bracket to <strong>${getTaxConfig(taxId).label}</strong>.</p><p>Cities rely on their <strong>Local Tax Base</strong> to pay for schools, libraries, buses, and broadband. Raising taxes gives you more revenue to invest in Cedar Creek right away, while lower taxes leave more money in private businesses\u2014creating a real civic trade-off!</p>`,
                "Watch the dashed projection line on the chart to see how your extra budget affects next generation\u2019s mobility."
              );
            }
          }
        });
      });
      this.btnMute.addEventListener("click", () => {
        this.sfx.onGestureUnlock();
        const muted = this.sfx.toggleMute();
        this.btnMute.textContent = muted ? "Muted" : "Sound On";
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.sfx.onGestureUnlock();
        this.sfx.playClick();
        this.glossaryBackdrop.classList.remove("hidden");
      });
      document.getElementById("btn-close-glossary").addEventListener("click", () => {
        this.sfx.playClick();
        this.glossaryBackdrop.classList.add("hidden");
      });
      this.glossaryBackdrop.addEventListener("click", (e) => {
        if (e.target === this.glossaryBackdrop) {
          this.glossaryBackdrop.classList.add("hidden");
        }
      });
      document.addEventListener("click", (e) => {
        const target = e.target;
        const termBtn = target.closest(".term-link");
        if (termBtn && termBtn.dataset.term) {
          this.sfx.onGestureUnlock();
          this.sfx.playClick();
          this.openTermPopover(termBtn.dataset.term, termBtn);
          return;
        }
        if (!target.closest("#term-popover")) {
          this.termPopover.classList.add("hidden");
        }
      });
      document.getElementById("popover-close").addEventListener("click", () => {
        this.termPopover.classList.add("hidden");
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          this.termPopover.classList.add("hidden");
          this.glossaryBackdrop.classList.add("hidden");
          return;
        }
        if (this.sim.state.screen !== "playing") return;
        if (!this.modalBackdrop.classList.contains("hidden")) return;
        const keyMap = {
          "1": "literacy",
          "2": "transit",
          "3": "broadband",
          "4": "apprenticeship",
          ArrowRight: "literacy",
          ArrowUp: "transit",
          d: "literacy",
          w: "transit"
        };
        const pillar = keyMap[e.key];
        if (pillar) {
          this.sfx.onGestureUnlock();
          if (this.sim.adjustPillar(pillar, 1)) {
            this.sfx.playInvest();
            this.syncAll();
          }
        } else if (e.key === "ArrowLeft" || e.key === "a") {
          this.sfx.onGestureUnlock();
          if (this.sim.adjustPillar("literacy", -1)) {
            this.sfx.playClick();
            this.syncAll();
          }
        } else if (e.key === " " && document.activeElement === document.body) {
          e.preventDefault();
          this.sfx.onGestureUnlock();
          if (this.sim.adjustPillar("broadband", 1)) {
            this.sfx.playInvest();
            this.syncAll();
          }
        }
      });
    }
    startFromTitle(showTutorial) {
      this.sim.start();
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      this.onGenerationAnimated(false);
      this.syncAll();
      if (showTutorial && !this.sim.state.seenExplanations["tutorial"]) {
        this.sim.state.seenExplanations["tutorial"] = true;
        this.tutorialIndex = 0;
        this.renderTutorialStep();
      }
    }
    renderTutorialStep() {
      const step = TUTORIAL_STEPS[this.tutorialIndex];
      if (!step) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      const shortSteps = [
        "Maya & Leo both start with 92 Talent, yet begin 46 pts apart due to neighborhood funding. Invest your $12M budget on the right!",
        "Tap + / \u2212 on Literacy, Transit, or Broadband and watch the dashed projection line rise on the Mobility Curve chart.",
        "Adjust the Local Tax Bracket to raise extra revenue, watch for Gen 3 downturns, and tap Simulate Generation when ready!"
      ];
      this.tutBadge.textContent = `Guide ${this.tutorialIndex + 1} / ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutText.textContent = shortSteps[this.tutorialIndex] ?? step.callout;
      this.tutNext.textContent = this.tutorialIndex === TUTORIAL_STEPS.length - 1 ? "Done \u2713" : "Next \u2192";
      this.tutorialBanner.classList.remove("hidden");
    }
    handleAdvanceGeneration() {
      const result = this.sim.advanceGeneration();
      this.syncAll();
      if (result.completed) {
        this.sfx.playMilestone();
        this.onGenerationAnimated(true);
        this.showSummaryScreen();
        return;
      }
      if (result.triggeredDownturn) {
        this.sfx.playDownturn();
        this.onGenerationAnimated(false);
        this.showDownturnModal();
        return;
      }
      const bigProgress = result.gapClosedDelta >= 6;
      if (bigProgress) {
        this.sfx.playMilestone();
      } else {
        this.sfx.playAdvance();
      }
      this.onGenerationAnimated(bigProgress);
      if (this.sim.state.generation === 2 && !this.sim.state.seenExplanations["apprenticeships"]) {
        this.sim.state.seenExplanations["apprenticeships"] = true;
        this.showExplanationModal(
          "Unlocked \xB7 Generation 2",
          "badge-teal",
          "Apprenticeship Bridges & Social Capital",
          "<p><strong>Apprenticeship Bridges</strong> are now unlocked in your Policy Panel!</p><p>Sociologists call helpful networks of mentors, teachers, and career contacts <strong>Social Capital</strong>. Even the brightest student benefits from someone who can review a r\xE9sum\xE9 or open a door to an internship.</p>",
          "Try investing in Apprenticeship Bridges alongside Literacy or Transit to rapidly boost Cedar Creek\u2019s mentorship score!"
        );
      }
    }
    showDownturnModal() {
      const ev = DOWNTURN_EVENT_GEN3;
      this.modalBadge.className = "modal-badge badge-downturn";
      this.modalBadge.textContent = ev.badge;
      this.modalTitle.textContent = ev.title;
      this.modalBody.innerHTML = `<p>${ev.description}</p><div class="modal-callout"><strong>Real-World Civic Context:</strong> During recessions, cities lose property and sales tax revenue right when families need public schools and transit most. Choose your policy response carefully:</div>`;
      this.modalActions.innerHTML = "";
      for (const choice of ev.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.innerHTML = `<span class="choice-title">${choice.title}</span><span class="choice-effect">${choice.effectSummary}</span>`;
        btn.addEventListener("click", () => {
          this.sfx.playClick();
          this.sim.applyDownturnChoice(choice);
          this.modalBackdrop.classList.add("hidden");
          this.syncAll();
          this.showExplanationModal(
            "Policy Impact \xB7 Generation 3",
            "badge-teal",
            "Civic Trade-Off Recorded",
            `<p>${choice.civicLesson}</p>`,
            "Now allocate your remaining Generation 3 budget to keep Cedar Creek moving forward."
          );
        });
        this.modalActions.appendChild(btn);
      }
      this.modalBackdrop.classList.remove("hidden");
    }
    showExplanationModal(badge, badgeClass, title, bodyHtml, callout) {
      this.modalBadge.className = `modal-badge ${badgeClass}`;
      this.modalBadge.textContent = badge;
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = `${bodyHtml}<div class="modal-callout">${callout}</div>`;
      this.modalActions.innerHTML = "";
      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "btn-primary";
      okBtn.textContent = "Got It";
      okBtn.addEventListener("click", () => {
        this.sfx.playClick();
        this.modalBackdrop.classList.add("hidden");
      });
      this.modalActions.appendChild(okBtn);
      this.modalBackdrop.classList.remove("hidden");
    }
    showSummaryScreen() {
      const s = this.sim.state;
      const startGap = s.history[0]?.gap ?? 46;
      const endGap = this.sim.getGap();
      const closedBy = startGap - endGap;
      let grade = "B";
      let headline = "Meaningful Progress Across Generations";
      if (endGap <= 10) {
        grade = "A+";
        headline = "Equitable Opportunity Ladder Achieved!";
      } else if (endGap <= 18) {
        grade = "A";
        headline = "Major Opportunity Gap Narrowed!";
      } else if (endGap <= 28) {
        grade = "B+";
        headline = "Steady Gains, Structural Gaps Remain";
      } else {
        grade = "C+";
        headline = "Persistent Neighborhood Stratification";
      }
      document.getElementById("summary-badge").textContent = `5-Generation Civic Report \xB7 Grade ${grade}`;
      document.getElementById("summary-heading").textContent = headline;
      const topPillar = POLICY_PILLARS.slice().sort(
        (a, b) => s.cumulativeInvested[b.id] - s.cumulativeInvested[a.id]
      )[0];
      document.getElementById("summary-content").innerHTML = `
      <div class="summary-grid">
        <div class="summary-stat">
          <div class="summary-stat-val mono">${startGap} \u2192 ${endGap}</div>
          <div class="summary-stat-lbl">Opportunity Gap (${closedBy >= 0 ? `\u2212${closedBy}` : `+${Math.abs(closedBy)}`} pts)</div>
        </div>
        <div class="summary-stat">
          <div class="summary-stat-val mono">${s.neighborhoodB.mobilityIndex} / 98</div>
          <div class="summary-stat-lbl">Cedar Creek Gen 5 Mobility</div>
        </div>
        <div class="summary-stat">
          <div class="summary-stat-val mono">${s.score}</div>
          <div class="summary-stat-lbl">Civic Equity Score</div>
        </div>
      </div>
      <div class="summary-takeaways">
        <strong>Real-World Civic Takeaways:</strong>
        <ul>
          <li><strong>Equal Talent, Different Ladders:</strong> Both Maya\u2019s and Leo\u2019s families started at 92 Talent. Public investments in schools, transit, broadband, and mentors determined how far that talent could climb.</li>
          <li><strong>Your Strongest Investment:</strong> ${topPillar.icon} <strong>${topPillar.name}</strong> (${s.cumulativeInvested[topPillar.id]} units funded) \u2014 ${topPillar.realWorldNote}</li>
          <li><strong>Navigating Downturns:</strong> ${s.lastDecisionNote || "Balanced public revenue helped keep classrooms open across economic cycles."}</li>
        </ul>
      </div>
    `;
      this.summaryOverlay.classList.remove("hidden");
    }
    buildGlossaryDrawer() {
      this.glossaryList.innerHTML = Object.values(GLOSSARY_TERMS).map(
        (t) => `
        <div class="glossary-item">
          <div class="glossary-term">${t.term}</div>
          <div class="glossary-def">${t.definition}</div>
          <div class="glossary-ex">${t.example}</div>
        </div>`
      ).join("");
    }
    openTermPopover(termId, anchor) {
      const term = GLOSSARY_TERMS[termId];
      if (!term) return;
      this.popoverTitle.textContent = term.term;
      this.popoverDesc.textContent = term.definition;
      this.popoverExample.textContent = term.example;
      this.termPopover.classList.remove("hidden");
      const rect = anchor.getBoundingClientRect();
      const popRect = this.termPopover.getBoundingClientRect();
      const left = Math.max(
        12,
        Math.min(window.innerWidth - popRect.width - 12, rect.left)
      );
      const top = rect.bottom + popRect.height + 12 < window.innerHeight ? rect.bottom + 8 : Math.max(12, rect.top - popRect.height - 8);
      this.termPopover.style.left = `${left}px`;
      this.termPopover.style.top = `${top}px`;
    }
    syncAll() {
      const s = this.sim.state;
      const gap = this.sim.getGap();
      const tax = getTaxConfig(s.taxBracket);
      document.getElementById("hud-gen-pill").textContent = `Gen ${s.generation} / ${s.maxGenerations}`;
      const econPill = document.getElementById("hud-economy-pill");
      if (s.inDownturn) {
        econPill.textContent = "Economic Downturn";
        econPill.className = "pill pill-warn";
      } else {
        econPill.textContent = "Steady Economy";
        econPill.className = "pill pill-good";
      }
      document.getElementById("hud-budget").textContent = `$${s.budgetRemaining}M`;
      document.getElementById("panel-budget-pill").textContent = `$${s.budgetRemaining}M left`;
      const gapEl = document.getElementById("hud-gap");
      gapEl.textContent = `${gap} pts`;
      gapEl.className = `metric-value mono ${gap <= 18 ? "gap-good" : gap <= 32 ? "gap-mid" : "gap-warn"}`;
      document.getElementById("hud-tax").textContent = `${tax.ratePercent}%`;
      document.getElementById("tax-revenue-note").textContent = `${tax.label.split(" ")[0]} \xB7 ${tax.revenueDelta >= 0 ? `+$${tax.revenueDelta}M` : `-$${Math.abs(tax.revenueDelta)}M`}`;
      document.getElementById("tax-tradeoff-copy").textContent = tax.tradeoffText;
      document.querySelectorAll(".tax-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tax === s.taxBracket);
      });
      this.syncNeighborhoodCard("a", s.neighborhoodA.mobilityIndex, s.neighborhoodA.schoolFunding, s.neighborhoodA.transitAccess, s.neighborhoodA.mentorship);
      this.syncNeighborhoodCard("b", s.neighborhoodB.mobilityIndex, s.neighborhoodB.schoolFunding, s.neighborhoodB.transitAccess, s.neighborhoodB.mentorship);
      const stories = GENERATION_STORIES[s.generation] ?? GENERATION_STORIES[1];
      document.getElementById("story-a").textContent = stories.a;
      document.getElementById("story-b").textContent = s.neighborhoodB.mobilityIndex >= 50 || s.budgetRemaining < s.budgetTotal ? stories.bHigh : stories.bLow;
      this.renderPillars();
      if (s.generation >= s.maxGenerations) {
        this.btnAdvance.textContent = "View Final Report";
        this.btnAdvance.disabled = true;
      } else if (s.generation === s.maxGenerations - 1) {
        this.btnAdvance.textContent = "Simulate Final Generation \u2192";
        this.btnAdvance.disabled = false;
      } else {
        this.btnAdvance.textContent = `Simulate Generation ${s.generation + 1} \u2192`;
        this.btnAdvance.disabled = false;
      }
    }
    syncNeighborhoodCard(key, score, school, transit, mentor) {
      document.getElementById(`score-${key}`).textContent = `${score}`;
      document.getElementById(`bar-${key}-school`).style.width = `${school}%`;
      document.getElementById(`val-${key}-school`).textContent = `${school}`;
      document.getElementById(`bar-${key}-transit`).style.width = `${transit}%`;
      document.getElementById(`val-${key}-transit`).textContent = `${transit}`;
      document.getElementById(`bar-${key}-mentor`).style.width = `${mentor}%`;
      document.getElementById(`val-${key}-mentor`).textContent = `${mentor}`;
    }
    renderPillars() {
      const s = this.sim.state;
      this.pillarListEl.innerHTML = "";
      for (const p of POLICY_PILLARS) {
        const locked = s.generation < p.unlockGen;
        const lvl = s.allocations[p.id];
        const card = document.createElement("div");
        card.className = `pillar-card${locked ? " locked" : ""}${lvl > 0 ? " invested" : ""}`;
        const pipsHtml = Array.from(
          { length: p.maxLevelPerGen },
          (_, i) => `<span class="pip${i < lvl ? " filled" : ""}"></span>`
        ).join("");
        card.innerHTML = `
        <div class="pillar-top">
          <div class="pillar-name-wrap">
            <span class="pillar-icon" aria-hidden="true">${p.icon}</span>
            <span class="pillar-name">${p.name}</span>
          </div>
          <span class="pillar-cost mono">${locked ? `Gen ${p.unlockGen}` : `$${p.costPerLevel}M / step`}</span>
        </div>
        <p class="pillar-desc">${p.shortDesc}</p>
        <div class="pillar-controls">
          <div class="pillar-pips" aria-hidden="true">${pipsHtml}</div>
          <div class="pillar-btns">
            <button class="step-btn" data-pillar="${p.id}" data-delta="-1" type="button" aria-label="Decrease ${p.name}" ${!this.sim.canAdjustPillar(p.id, -1) ? "disabled" : ""}>\u2212</button>
            <span class="step-val mono">$${lvl * p.costPerLevel}M</span>
            <button class="step-btn" data-pillar="${p.id}" data-delta="1" type="button" aria-label="Increase ${p.name}" ${!this.sim.canAdjustPillar(p.id, 1) ? "disabled" : ""}>+</button>
          </div>
        </div>
      `;
        card.querySelectorAll(".step-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.sfx.onGestureUnlock();
            const pid = btn.dataset.pillar;
            const delta = Number(btn.dataset.delta);
            if (this.sim.adjustPillar(pid, delta)) {
              if (delta > 0) this.sfx.playInvest();
              else this.sfx.playClick();
              this.syncAll();
            }
          });
        });
        this.pillarListEl.appendChild(card);
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 600))
        ]);
      } catch {
      }
    }
    const audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: "ladder_of_opportunity_muted"
    });
    let audioLoaded = false;
    let bgmStarted = false;
    const ensureAudioStarted = () => {
      audio.unlock();
      if (!audioLoaded) {
        audioLoaded = true;
        void audio.load({
          bgm: "assets/audio/bgm_civic.mp3",
          click: "assets/audio/sfx_click.wav",
          invest: "assets/audio/sfx_invest.wav",
          advance: "assets/audio/sfx_advance.wav",
          downturn: "assets/audio/sfx_downturn.wav",
          milestone: "assets/audio/sfx_milestone.wav"
        }).then(() => {
          if (!bgmStarted) {
            bgmStarted = true;
            audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
          }
        });
      } else if (!bgmStarted) {
        bgmStarted = true;
        audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 400 });
      }
    };
    const sim = new CivicSimulation();
    const canvas = document.getElementById("civic-canvas");
    const chartSlot = document.getElementById("chart-canvas-slot");
    const renderer = new MobilityChartRenderer(canvas, chartSlot, sim);
    const ui = new CivicUIController(
      sim,
      {
        onGestureUnlock: ensureAudioStarted,
        playClick: () => audio.playSfx("click", { volume: 0.55, jitter: 0.04 }),
        playInvest: () => audio.playSfx("invest", { volume: 0.65, jitter: 0.05 }),
        playAdvance: () => audio.playSfx("advance", { volume: 0.72 }),
        playDownturn: () => audio.playSfx("downturn", { volume: 0.75 }),
        playMilestone: () => audio.playSfx("milestone", { volume: 0.78 }),
        toggleMute: () => audio.toggleMute(),
        isMuted: () => audio.isMuted()
      },
      (celebrate) => {
        renderer.triggerGenerationAnimation(celebrate);
      }
    );
    const btnMute = document.getElementById("btn-mute");
    if (btnMute && audio.isMuted()) {
      btnMute.textContent = "Muted";
    }
    let paused = false;
    let lastTs = performance.now();
    const stepFrame = (dt) => {
      if (!paused) {
        renderer.update(dt);
      }
      renderer.render();
      syncWindowHandle();
    };
    const loop = (ts) => {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - lastTs) / 1e3));
      lastTs = ts;
      stepFrame(dt);
      requestAnimationFrame(loop);
    };
    const handleResize = () => {
      renderer.resize();
      renderer.render();
    };
    window.addEventListener("resize", handleResize);
    const syncWindowHandle = () => {
      const s = sim.state;
      if (!window.game) return;
      window.game.state = {
        screen: s.screen,
        score: s.score,
        lives: Math.max(0, s.maxGenerations - s.generation + 1),
        generation: s.generation,
        gap: sim.getGap(),
        budget: s.budgetRemaining,
        player: {
          mobilityA: s.neighborhoodA.mobilityIndex,
          mobilityB: s.neighborhoodB.mobilityIndex,
          taxBracket: s.taxBracket
        }
      };
    };
    window.game = {
      state: {
        screen: sim.state.screen,
        score: sim.state.score,
        lives: sim.state.maxGenerations,
        generation: sim.state.generation,
        gap: sim.getGap(),
        budget: sim.state.budgetRemaining,
        player: {
          mobilityA: sim.state.neighborhoodA.mobilityIndex,
          mobilityB: sim.state.neighborhoodB.mobilityIndex,
          taxBracket: sim.state.taxBracket
        }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          stepFrame(1 / 60);
        }
      },
      pause() {
        paused = true;
      },
      resume() {
        paused = false;
        lastTs = performance.now();
      },
      start() {
        ui.startFromTitle(false);
        syncWindowHandle();
      },
      advanceGeneration() {
        ui.handleAdvanceGeneration();
        syncWindowHandle();
      }
    };
    syncWindowHandle();
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9jaGFydFJlbmRlcmVyLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7XG4gIERvd250dXJuRXZlbnRDb25maWcsXG4gIEdsb3NzYXJ5VGVybSxcbiAgUG9saWN5UGlsbGFyQ29uZmlnLFxuICBUYXhCcmFja2V0Q29uZmlnLFxuICBUdXRvcmlhbFN0ZXAsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUFYX0dFTkVSQVRJT05TID0gNTtcbmV4cG9ydCBjb25zdCBCQVNFX0dFTkVSQVRJT05fQlVER0VUID0gMTI7XG5cbmV4cG9ydCBjb25zdCBQT0xJQ1lfUElMTEFSUzogUG9saWN5UGlsbGFyQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ2xpdGVyYWN5JyxcbiAgICBuYW1lOiAnRWFybHkgQ2hpbGRob29kIExpdGVyYWN5JyxcbiAgICBpY29uOiAnXHVEODNEXHVEQ0RBJyxcbiAgICBjb3N0UGVyTGV2ZWw6IDIsXG4gICAgbWF4TGV2ZWxQZXJHZW46IDQsXG4gICAgdW5sb2NrR2VuOiAxLFxuICAgIHNob3J0RGVzYzogJ1ByZS1LIHJlYWRpbmcgdHV0b3JzICYgd2VsbC1zdG9ja2VkIGNsYXNzcm9vbXMuIENvbXBvdW5kcyBzdHJvbmdseSBhY3Jvc3MgZnV0dXJlIGdlbmVyYXRpb25zLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0NoaWxkcmVuIHJlYWRpbmcgcHJvZmljaWVudGx5IGJ5IDNyZCBncmFkZSBhcmUgNFx1MDBENyBtb3JlIGxpa2VseSB0byBncmFkdWF0ZSBoaWdoIHNjaG9vbCBvbiB0aW1lLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RyYW5zaXQnLFxuICAgIG5hbWU6ICdSZWxpYWJsZSBUcmFuc2l0JyxcbiAgICBpY29uOiAnXHVEODNEXHVERTg2JyxcbiAgICBjb3N0UGVyTGV2ZWw6IDIsXG4gICAgbWF4TGV2ZWxQZXJHZW46IDQsXG4gICAgdW5sb2NrR2VuOiAxLFxuICAgIHNob3J0RGVzYzogJ0ZyZXF1ZW50IGJ1c2VzICYgbGlnaHQgcmFpbCBjb25uZWN0aW5nIENlZGFyIENyZWVrIGZhbWlsaWVzIHRvIG1hZ25ldCBzY2hvb2xzIGFuZCBqb2JzLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1Nob3J0ZW5pbmcgZGFpbHkgY29tbXV0ZXMgaXMgb25lIG9mIHRoZSBzdHJvbmdlc3QgcHJlZGljdG9ycyBvZiBlc2NhcGluZyBuZWlnaGJvcmhvb2QgcG92ZXJ0eS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdicm9hZGJhbmQnLFxuICAgIG5hbWU6ICdDb21tdW5pdHkgQnJvYWRiYW5kJyxcbiAgICBpY29uOiAnXHVEODNEXHVEQ0UxJyxcbiAgICBjb3N0UGVyTGV2ZWw6IDIsXG4gICAgbWF4TGV2ZWxQZXJHZW46IDQsXG4gICAgdW5sb2NrR2VuOiAxLFxuICAgIHNob3J0RGVzYzogJ0FmZm9yZGFibGUgaGlnaC1zcGVlZCBpbnRlcm5ldCAmIGhvbWV3b3JrIGh1YnMgdGhhdCBjbG9zZSB0aGUgZGlnaXRhbCBkaXZpZGUuJyxcbiAgICByZWFsV29ybGROb3RlOiAnUmVsaWFibGUgaG9tZSBpbnRlcm5ldCBsZXRzIHN0dWRlbnRzIGNvbXBsZXRlIG9ubGluZSBhc3NpZ25tZW50cywgYXBwbHkgZm9yIGZpbmFuY2lhbCBhaWQsIGFuZCByZWFjaCByZW1vdGUgbWVudG9ycy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcHByZW50aWNlc2hpcCcsXG4gICAgbmFtZTogJ0FwcHJlbnRpY2VzaGlwIEJyaWRnZXMnLFxuICAgIGljb246ICdcdUQ4M0VcdUREMUQnLFxuICAgIGNvc3RQZXJMZXZlbDogMixcbiAgICBtYXhMZXZlbFBlckdlbjogNCxcbiAgICB1bmxvY2tHZW46IDIsXG4gICAgc2hvcnREZXNjOiAnUGFpZCBpbnRlcm5zaGlwcyAmIG1lbnRvcnNoaXAgbmV0d29ya3MgdGhhdCBidWlsZCBzb2NpYWwgY2FwaXRhbCBhbmQgY2FyZWVyIHBhdGh3YXlzLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1VubG9ja3MgaW4gR2VuZXJhdGlvbiAyOiBwYWlycyB0YWxlbnRlZCB0ZWVucyB3aXRoIGxvY2FsIGVuZ2luZWVycywgbnVyc2VzLCBhbmQgc2tpbGxlZCB0cmFkZXMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUQVhfQlJBQ0tFVFM6IFRheEJyYWNrZXRDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAnbG93JyxcbiAgICBsYWJlbDogJ0xvdyAzJScsXG4gICAgcmF0ZVBlcmNlbnQ6IDMsXG4gICAgcmV2ZW51ZURlbHRhOiAtNCxcbiAgICBncm93dGhNb2RpZmllcjogMS41LFxuICAgIHRyYWRlb2ZmVGV4dDogJ1NtYWxsZXIgY2l0eSBidWRnZXQgKC0kNE0pLCBidXQgc2xpZ2h0bHkgZmFzdGVyIHByaXZhdGUgam9iIGdyb3d0aC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiYWxhbmNlZCcsXG4gICAgbGFiZWw6ICdCYWxhbmNlZCA1JScsXG4gICAgcmF0ZVBlcmNlbnQ6IDUsXG4gICAgcmV2ZW51ZURlbHRhOiAwLFxuICAgIGdyb3d0aE1vZGlmaWVyOiAwLFxuICAgIHRyYWRlb2ZmVGV4dDogJ1N0YW5kYXJkIGNpdHkgZnVuZGluZyB3aXRoIHN0ZWFkeSBsb2NhbCBidXNpbmVzcyBncm93dGguJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJvZ3Jlc3NpdmUnLFxuICAgIGxhYmVsOiAnUHJvZ3Jlc3NpdmUgNyUnLFxuICAgIHJhdGVQZXJjZW50OiA3LFxuICAgIHJldmVudWVEZWx0YTogNixcbiAgICBncm93dGhNb2RpZmllcjogLTEuNSxcbiAgICB0cmFkZW9mZlRleHQ6ICdSYWlzZXMgKyQ2TSBtb3JlIGZvciBwdWJsaWMgaW5mcmFzdHJ1Y3R1cmU7IHNsaWdodGx5IGNvb2xzIHByaXZhdGUgaGlyaW5nLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfVEVSTVM6IFJlY29yZDxzdHJpbmcsIEdsb3NzYXJ5VGVybT4gPSB7XG4gICd1cHdhcmQtbW9iaWxpdHknOiB7XG4gICAgaWQ6ICd1cHdhcmQtbW9iaWxpdHknLFxuICAgIHRlcm06ICdVcHdhcmQgTW9iaWxpdHknLFxuICAgIGRlZmluaXRpb246ICdUaGUgYWJpbGl0eSBvZiBhIHBlcnNvbiBvciBmYW1pbHkgdG8gbW92ZSB0byBhIGhpZ2hlciBlY29ub21pYyBhbmQgZWR1Y2F0aW9uYWwgbGV2ZWwgdGhhbiB3aGVyZSB0aGV5IHN0YXJ0ZWQuJyxcbiAgICBleGFtcGxlOiAnRXhhbXBsZTogTGVvXHUyMDE5cyBjaGlsZCBiZWNvbWluZyB0aGUgZmlyc3QgaW4gdGhlIGZhbWlseSB0byBmaW5pc2ggY29sbGVnZSBvciBhIHNraWxsZWQgdHJhZGUgcHJvZ3JhbS4nLFxuICB9LFxuICAnb3Bwb3J0dW5pdHktZ2FwJzoge1xuICAgIGlkOiAnb3Bwb3J0dW5pdHktZ2FwJyxcbiAgICB0ZXJtOiAnT3Bwb3J0dW5pdHkgR2FwJyxcbiAgICBkZWZpbml0aW9uOiAnVGhlIHVuZmFpciBkaWZmZXJlbmNlIGluIHJlc291cmNlc1x1MjAxNGxpa2Ugc2Nob29sIGZ1bmRpbmcsIHNhZmUgdHJhbnNpdCwgYW5kIG1lbnRvcnNcdTIwMTRhdmFpbGFibGUgdG8gZXF1YWxseSB0YWxlbnRlZCBzdHVkZW50cyBpbiBkaWZmZXJlbnQgWklQIGNvZGVzLicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IE1heWEgYW5kIExlbyBib3RoIGhhdmUgOTIgVGFsZW50LCB5ZXQgc3RhcnQgNDYgbW9iaWxpdHkgcG9pbnRzIGFwYXJ0IGJlY2F1c2Ugb2YgdGhlaXIgbmVpZ2hib3Job29kcy4nLFxuICB9LFxuICAnc29jaWFsLWNhcGl0YWwnOiB7XG4gICAgaWQ6ICdzb2NpYWwtY2FwaXRhbCcsXG4gICAgdGVybTogJ1NvY2lhbCBDYXBpdGFsJyxcbiAgICBkZWZpbml0aW9uOiAnVGhlIGhlbHBmdWwgY29ubmVjdGlvbnMsIG1lbnRvcnMsIGFuZCBjb21tdW5pdHkgbmV0d29ya3MgdGhhdCBzaGFyZSBhZHZpY2UsIGpvYiBsZWFkcywgYW5kIGVuY291cmFnZW1lbnQuJyxcbiAgICBleGFtcGxlOiAnRXhhbXBsZTogQXBwcmVudGljZXNoaXAgQnJpZGdlcyBpbnRyb2R1Y2UgQ2VkYXIgQ3JlZWsgc3R1ZGVudHMgdG8gbWVudG9ycyB3aG8gaGVscCB0aGVtIGxhbmQgdGhlaXIgZmlyc3QgY2FyZWVyLicsXG4gIH0sXG4gICdzdHJ1Y3R1cmFsLWJhcnJpZXInOiB7XG4gICAgaWQ6ICdzdHJ1Y3R1cmFsLWJhcnJpZXInLFxuICAgIHRlcm06ICdTdHJ1Y3R1cmFsIEJhcnJpZXInLFxuICAgIGRlZmluaXRpb246ICdBbiBvYnN0YWNsZSBidWlsdCBpbnRvIGEgY29tbXVuaXR5XHUyMDE5cyBzeXN0ZW1zXHUyMDE0bGlrZSB1bmRlcmZ1bmRlZCBzY2hvb2xzIG9yIG1pc3NpbmcgYnVzIHJvdXRlc1x1MjAxNHRoYXQgaG9sZHMgcGVvcGxlIGJhY2sgcmVnYXJkbGVzcyBvZiBwZXJzb25hbCBlZmZvcnQuJyxcbiAgICBleGFtcGxlOiAnRXhhbXBsZTogQSA5MC1taW51dGUgYnVzIHJpZGUgdGhhdCBtYWtlcyBpdCBoYXJkIHRvIGF0dGVuZCBhZnRlci1zY2hvb2wgcm9ib3RpY3Mgb3IgYSBwYXJ0LXRpbWUgam9iLicsXG4gIH0sXG4gICd0YXgtYmFzZSc6IHtcbiAgICBpZDogJ3RheC1iYXNlJyxcbiAgICB0ZXJtOiAnTG9jYWwgVGF4IEJhc2UnLFxuICAgIGRlZmluaXRpb246ICdUaGUgdG90YWwgbG9jYWwgaW5jb21lIGFuZCBwcm9wZXJ0eSB2YWx1ZSBhIGNpdHkgY2FuIHRheCB0byBwYXkgZm9yIHB1YmxpYyBzY2hvb2xzLCBidXNlcywgbGlicmFyaWVzLCBhbmQgYnJvYWRiYW5kLicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IFJhaXNpbmcgdGhlIGxvY2FsIGJyYWNrZXQgZnVuZHMgbW9yZSBjbGFzc3Jvb21zIG5vdywgd2hpbGUga2VlcGluZyB0YXhlcyBiYWxhbmNlZCBzdXBwb3J0cyBsb2NhbCBidXNpbmVzc2VzLicsXG4gIH0sXG4gICdpbnRlcmdlbmVyYXRpb25hbCc6IHtcbiAgICBpZDogJ2ludGVyZ2VuZXJhdGlvbmFsJyxcbiAgICB0ZXJtOiAnSW50ZXJnZW5lcmF0aW9uYWwgTW9iaWxpdHknLFxuICAgIGRlZmluaXRpb246ICdIb3cgb3Bwb3J0dW5pdGllcyBjb21wb3VuZCBmcm9tIHBhcmVudHMgdG8gY2hpbGRyZW4gYW5kIGdyYW5kY2hpbGRyZW4gYWNyb3NzIG11bHRpcGxlIGdlbmVyYXRpb25zLicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IEVhcmx5IGxpdGVyYWN5IGludmVzdG1lbnRzIGluIEdlbmVyYXRpb24gMSBoZWxwIHBhcmVudHMgcmVhZCB3aXRoIHRoZWlyIG93biBraWRzIGluIEdlbmVyYXRpb24gMi4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGJhZGdlOiAnU3RlcCAxIG9mIDMgXHUwMEI3IFRoZSBTdGFydGluZyBMaW5lJyxcbiAgICB0aXRsZTogJ0VxdWFsIFRhbGVudCwgRGlmZmVyZW50IE5laWdoYm9yaG9vZHMnLFxuICAgIGJvZHlIdG1sOlxuICAgICAgJzxwPk1lZXQgPHN0cm9uZz5NYXlhPC9zdHJvbmc+IChPYWtyaWRnZSBIZWlnaHRzKSBhbmQgPHN0cm9uZz5MZW88L3N0cm9uZz4gKENlZGFyIENyZWVrKS4gQm90aCBzdHVkZW50cyBzdGFydCB3aXRoIHRoZSBleGFjdCBzYW1lIDxzdHJvbmc+OTIgVGFsZW50PC9zdHJvbmc+XHUyMDE0Y3VyaW91cywgaGFyZHdvcmtpbmcsIGFuZCBicmlnaHQuPC9wPicgK1xuICAgICAgJzxwPllldCBPYWtyaWRnZSBoYXMgd2VsbC1mdW5kZWQgc2Nob29scywgcmFwaWQgdHJhbnNpdCwgYW5kIHN0cm9uZyBtZW50b3JzLCB3aGlsZSBDZWRhciBDcmVlayBmYWNlcyA8c3Ryb25nPlN0cnVjdHVyYWwgQmFycmllcnM8L3N0cm9uZz4gdGhhdCBjcmVhdGUgYSA8c3Ryb25nPjQ2LXBvaW50IE9wcG9ydHVuaXR5IEdhcDwvc3Ryb25nPi48L3A+JyxcbiAgICBjYWxsb3V0OiAnWW91ciBnb2FsIGFzIENpdmljIFBvbGljeSBQbGFubmVyOiBuYXJyb3cgdGhlIE9wcG9ydHVuaXR5IEdhcCBvdmVyIDUgZ2VuZXJhdGlvbnMgd2l0aG91dCBsZXR0aW5nIGVpdGhlciBuZWlnaGJvcmhvb2QgZmFsbCBiZWhpbmQuJyxcbiAgfSxcbiAge1xuICAgIGJhZGdlOiAnU3RlcCAyIG9mIDMgXHUwMEI3IFlvdXIgUG9saWN5IFRvb2xraXQnLFxuICAgIHRpdGxlOiAnSW52ZXN0IENpdHkgQnVkZ2V0cyAmIFdhdGNoIHRoZSBDdXJ2ZXMnLFxuICAgIGJvZHlIdG1sOlxuICAgICAgJzxwPkVhY2ggZ2VuZXJhdGlvbiwgc3BlbmQgeW91ciA8c3Ryb25nPkNpdHkgRXF1aXR5IEJ1ZGdldDwvc3Ryb25nPiB1c2luZyB0aGUgPHN0cm9uZz4rIC8gXHUyMjEyPC9zdHJvbmc+IGJ1dHRvbnMgb24gTGl0ZXJhY3ksIFRyYW5zaXQsIEJyb2FkYmFuZCwgYW5kIChzdGFydGluZyBHZW4gMikgQXBwcmVudGljZXNoaXAgQnJpZGdlcy48L3A+JyArXG4gICAgICAnPHA+Tm90aWNlIHRoZSA8c3Ryb25nPmRhc2hlZCBwcm9qZWN0aW9uIGxpbmU8L3N0cm9uZz4gb24gdGhlIE1vYmlsaXR5IEN1cnZlIGNoYXJ0XHUyMDE0aXQgcHJldmlld3MgaG93IHlvdXIgY2hvaWNlcyB3aWxsIGxpZnQgQ2VkYXIgQ3JlZWtcdTIwMTlzIG5leHQgZ2VuZXJhdGlvbiE8L3A+JyxcbiAgICBjYWxsb3V0OiAnVGlwOiBZb3UgY2FuIGFsc28gYWRqdXN0IHRoZSBMb2NhbCBUYXggQnJhY2tldCB0byByYWlzZSBleHRyYSByZXZlbnVlLCBvciB0YXAgYW55IGRvdHRlZCB0ZWFsIHdvcmQgZm9yIGEgcGxhaW4tbGFuZ3VhZ2UgZGVmaW5pdGlvbi4nLFxuICB9LFxuICB7XG4gICAgYmFkZ2U6ICdTdGVwIDMgb2YgMyBcdTAwQjcgUmVhbC1Xb3JsZCBUcmFkZS1PZmZzJyxcbiAgICB0aXRsZTogJ1BsYW4gQWNyb3NzIDUgR2VuZXJhdGlvbnMnLFxuICAgIGJvZHlIdG1sOlxuICAgICAgJzxwPkdvb2QgcG9saWNpZXMgY29tcG91bmQgb3ZlciB0aW1lXHUyMDE0ZWFybHkgbGl0ZXJhY3kgYW5kIGJyb2FkYmFuZCBoZWxwIHRvZGF5XHUyMDE5cyBzdHVkZW50cyBiZWNvbWUgdG9tb3Jyb3dcdTIwMTlzIG1lbnRvcnMuPC9wPicgK1xuICAgICAgJzxwPldhdGNoIG91dCBmb3IgPHN0cm9uZz5FY29ub21pYyBEb3dudHVybnM8L3N0cm9uZz4gaW4gbGF0ZXIgZ2VuZXJhdGlvbnM6IHdoZW4gdGF4IHJldmVudWUgZHJvcHMsIHlvdSB3aWxsIGZhY2UgcmVhbGlzdGljIHRvdWdoIGNob2ljZXMgb24gcHVibGljIHNjaG9vbCBidWRnZXRzLjwvcD4nLFxuICAgIGNhbGxvdXQ6ICdSZWFkeT8gQWxsb2NhdGUgeW91ciBHZW5lcmF0aW9uIDEgYnVkZ2V0IGFuZCBjbGljayBcIlNpbXVsYXRlIEdlbmVyYXRpb24gMiBcdTIxOTJcIiB3aGVuIHNldCEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IERPV05UVVJOX0VWRU5UX0dFTjM6IERvd250dXJuRXZlbnRDb25maWcgPSB7XG4gIGlkOiAnZG93bnR1cm4tZ2VuMycsXG4gIGdlbmVyYXRpb246IDMsXG4gIHRpdGxlOiAnUmVnaW9uYWwgRWNvbm9taWMgRG93bnR1cm4hJyxcbiAgYmFkZ2U6ICdGaXNjYWwgQ3Jpc2lzIFx1MDBCNyBHZW5lcmF0aW9uIDMnLFxuICBkZXNjcmlwdGlvbjpcbiAgICAnQSBuYXRpb253aWRlIHJlY2Vzc2lvbiBoaXRzIGxvY2FsIGJ1c2luZXNzZXMgYW5kIHByb3BlcnR5IHZhbHVlcy4gQ2l0eSB0YXggcmV2ZW51ZSBzdWRkZW5seSBkcm9wcyBieSAkNk0hIEFzIFBvbGljeSBQbGFubmVyLCB5b3UgbXVzdCBjaG9vc2UgaG93IHRoZSBjaXR5IHJlc3BvbmRzIGJlZm9yZSBhbGxvY2F0aW5nIHRoaXMgZ2VuZXJhdGlvblx1MjAxOXMgYnVkZ2V0LicsXG4gIHJldmVudWVEcm9wOiA2LFxuICBjaG9pY2VzOiBbXG4gICAge1xuICAgICAgaWQ6ICdwcm90ZWN0LXNjaG9vbHMnLFxuICAgICAgdGl0bGU6ICdQcm90ZWN0IFB1YmxpYyBTY2hvb2xzLCBQYXVzZSBUcmFuc2l0IEV4cGFuc2lvbicsXG4gICAgICBlZmZlY3RTdW1tYXJ5OiAnS2VlcHMgc2Nob29sIGZ1bmRpbmcgaW50YWN0LCBnaXZlcyArJDRNIGVtZXJnZW5jeSByZWxpZWYsIGJ1dCBUcmFuc2l0IEFjY2VzcyBkcm9wcyBcdTIyMTI2LicsXG4gICAgICBzY2hvb2xEZWx0YTogMixcbiAgICAgIHRyYW5zaXREZWx0YTogLTYsXG4gICAgICBtZW50b3JEZWx0YTogMCxcbiAgICAgIGJ1ZGdldERlbHRhOiA0LFxuICAgICAgY2l2aWNMZXNzb246ICdQcm90ZWN0aW5nIGNsYXNzcm9vbXMgcHJlc2VydmVkIGZvdW5kYXRpb25hbCBsZWFybmluZywgdGhvdWdoIGxvbmdlciBjb21tdXRlcyBicmllZmx5IHNsb3dlZCBqb2IgYWNjZXNzLicsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ3Byb2dyZXNzaXZlLWxldnknLFxuICAgICAgdGl0bGU6ICdQYXNzIFByb2dyZXNzaXZlIFN0YWJpbGl6YXRpb24gTGV2eSAoNyUgVGF4KScsXG4gICAgICBlZmZlY3RTdW1tYXJ5OiAnU2hpZnRzIHRheCBicmFja2V0IHRvIFByb2dyZXNzaXZlICgrJDZNKSwgcHJvdGVjdGluZyBzY2hvb2xzICYgdHJhbnNpdCwgYnV0IHByaXZhdGUgaGlyaW5nIHNvZnRlbnMgKFx1MjIxMjMgTWVudG9ycykuJyxcbiAgICAgIHNjaG9vbERlbHRhOiAwLFxuICAgICAgdHJhbnNpdERlbHRhOiAwLFxuICAgICAgbWVudG9yRGVsdGE6IC0zLFxuICAgICAgYnVkZ2V0RGVsdGE6IDYsXG4gICAgICB0YXhTaGlmdDogJ3Byb2dyZXNzaXZlJyxcbiAgICAgIGNpdmljTGVzc29uOiAnQSBwcm9ncmVzc2l2ZSBsZXZ5IHNoaWVsZGVkIHB1YmxpYyBpbmZyYXN0cnVjdHVyZSBkdXJpbmcgdGhlIHJlY2Vzc2lvbiwgc2hvd2luZyBob3cgY291bnRlci1jeWNsaWNhbCBmdW5kaW5nIHN0ZWFkaWVzIG1vYmlsaXR5LicsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2J1ZGdldC1mcmVlemUnLFxuICAgICAgdGl0bGU6ICdBY3Jvc3MtdGhlLUJvYXJkIFB1YmxpYyBCdWRnZXQgRnJlZXplJyxcbiAgICAgIGVmZmVjdFN1bW1hcnk6ICdBdm9pZHMgcmFpc2luZyB0YXhlcywgYnV0IFNjaG9vbCBGdW5kaW5nIGRyb3BzIFx1MjIxMjYgYW5kIFRyYW5zaXQgZHJvcHMgXHUyMjEyNCBpbiBDZWRhciBDcmVlay4nLFxuICAgICAgc2Nob29sRGVsdGE6IC02LFxuICAgICAgdHJhbnNpdERlbHRhOiAtNCxcbiAgICAgIG1lbnRvckRlbHRhOiAtMixcbiAgICAgIGJ1ZGdldERlbHRhOiAyLFxuICAgICAgY2l2aWNMZXNzb246ICdFcXVhbCBwZXJjZW50YWdlIGN1dHMgaGl0IHVuZGVyZnVuZGVkIG5laWdoYm9yaG9vZHMgaGFyZGVzdCBiZWNhdXNlIHRoZXkgaGF2ZSBsZXNzIHByaXZhdGUgY3VzaGlvbiB0byBmYWxsIGJhY2sgb24uJyxcbiAgICB9LFxuICBdLFxufTtcblxuZXhwb3J0IGNvbnN0IEdFTkVSQVRJT05fU1RPUklFUzogUmVjb3JkPG51bWJlciwgeyBhOiBzdHJpbmc7IGJIaWdoOiBzdHJpbmc7IGJMb3c6IHN0cmluZyB9PiA9IHtcbiAgMToge1xuICAgIGE6ICdHZW4gMSBcdTAwQjcgTWF5YTogU3Ryb25nIHB1YmxpYyBsaWJyYXJ5LCByYXBpZCByYWlsLCBhY3RpdmUgbWVudG9ycy4nLFxuICAgIGJIaWdoOiAnR2VuIDEgXHUwMEI3IExlbzogRXF1YWxseSBicmlnaHQsIHJlYWR5IGZvciBuZXcgbmVpZ2hib3Job29kIGludmVzdG1lbnRzLicsXG4gICAgYkxvdzogJ0dlbiAxIFx1MDBCNyBMZW86IEVxdWFsbHkgYnJpZ2h0LCBmYWNpbmcgY3Jvd2RlZCBjbGFzc3Jvb21zICYgc2xvdyBidXNlcy4nLFxuICB9LFxuICAyOiB7XG4gICAgYTogJ0dlbiAyIFx1MDBCNyBNYXlhXHUyMDE5cyBmYW1pbHk6IENvbGxlZ2Ugc2Nob2xhcnNoaXBzICYgc3VtbWVyIGxhYiBpbnRlcm5zaGlwcy4nLFxuICAgIGJIaWdoOiAnR2VuIDIgXHUwMEI3IExlb1x1MjAxOXMgZmFtaWx5OiBOZXcgcmVhZGluZyBsYWJzICYgZmFzdGVyIGJ1c2VzIG9wZW4gbWFnbmV0IHNjaG9vbHMhJyxcbiAgICBiTG93OiAnR2VuIDIgXHUwMEI3IExlb1x1MjAxOXMgZmFtaWx5OiBMb25nIGNvbW11dGVzIHN0aWxsIGxpbWl0IGFmdGVyLXNjaG9vbCBwcm9ncmFtcy4nLFxuICB9LFxuICAzOiB7XG4gICAgYTogJ0dlbiAzIFx1MDBCNyBPYWtyaWRnZSB5b3V0aDogQWx1bW5pIG5ldHdvcmtzIGJ1ZmZlciB0aGUgZWNvbm9taWMgZG93bnR1cm4uJyxcbiAgICBiSGlnaDogJ0dlbiAzIFx1MDBCNyBDZWRhciBDcmVlayB5b3V0aDogQnJvYWRiYW5kICYgYXBwcmVudGljZXNoaXBzIGtlZXAgY2FyZWVycyBvbiB0cmFjay4nLFxuICAgIGJMb3c6ICdHZW4gMyBcdTAwQjcgQ2VkYXIgQ3JlZWsgeW91dGg6IFJlY2Vzc2lvbiBzcXVlZXplcyBmYW1pbHkgYnVkZ2V0cyAmIHNjaG9vbCBzdXBwbGllcy4nLFxuICB9LFxuICA0OiB7XG4gICAgYTogJ0dlbiA0IFx1MDBCNyBPYWtyaWRnZTogSG9tZW93bmVyc2hpcCAmIHVuaXZlcnNpdHkgcGF0aHdheXMgcmVtYWluIHN0ZWFkeS4nLFxuICAgIGJIaWdoOiAnR2VuIDQgXHUwMEI3IENlZGFyIENyZWVrOiBMb2NhbCBncmFkdWF0ZXMgcmV0dXJuIGFzIG1lbnRvcnNcdTIwMTRzb2NpYWwgY2FwaXRhbCBncm93cyEnLFxuICAgIGJMb3c6ICdHZW4gNCBcdTAwQjcgQ2VkYXIgQ3JlZWs6IFRhbGVudCBzdGF5cyBoaWdoLCBidXQgc3RydWN0dXJhbCBnYXBzIHNsb3cgcHJvbW90aW9ucy4nLFxuICB9LFxuICA1OiB7XG4gICAgYTogJ0dlbiA1IFx1MDBCNyBPYWtyaWRnZTogVGhyaXZpbmcgY2l2aWMgZWNvc3lzdGVtIGFjcm9zcyBmaXZlIGdlbmVyYXRpb25zLicsXG4gICAgYkhpZ2g6ICdHZW4gNSBcdTAwQjcgQ2VkYXIgQ3JlZWs6IE9wcG9ydHVuaXR5IGxhZGRlciBidWlsdFx1MjAxNFpJUCBjb2RlIG5vIGxvbmdlciBsaW1pdHMgdGFsZW50IScsXG4gICAgYkxvdzogJ0dlbiA1IFx1MDBCNyBDZWRhciBDcmVlazogUmVzaWxpZW50IGNvbW11bml0eSwgc3RpbGwgd29ya2luZyB0byBjbG9zZSBoaXN0b3JpYyBnYXBzLicsXG4gIH0sXG59O1xuIiwgImltcG9ydCB7IE1BWF9HRU5FUkFUSU9OUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBDaXZpY1NpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuXG5pbnRlcmZhY2UgU3BhcmtsZVBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmNvbnN0IExBRERFUl9SVU5HUyA9IFtcbiAgeyB2YWx1ZTogMjAsIGxhYmVsOiAnTGl0ZXJhY3knIH0sXG4gIHsgdmFsdWU6IDQwLCBsYWJlbDogJ0hpZ2ggU2Nob29sJyB9LFxuICB7IHZhbHVlOiA2MCwgbGFiZWw6ICdDb2xsZWdlL1RyYWRlJyB9LFxuICB7IHZhbHVlOiA4MCwgbGFiZWw6ICdDYXJlZXInIH0sXG4gIHsgdmFsdWU6IDk1LCBsYWJlbDogJ1Rocml2aW5nJyB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIE1vYmlsaXR5Q2hhcnRSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBzbG90RWw6IEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgcHJpdmF0ZSBzaW06IENpdmljU2ltdWxhdGlvbjtcblxuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBjdXJ2ZVJldmVhbCA9IDE7XG4gIHByaXZhdGUgbGFzdEhpc3RvcnlMZW4gPSAxO1xuICBwcml2YXRlIHBhcnRpY2xlczogU3BhcmtsZVBhcnRpY2xlW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBzbG90RWw6IEhUTUxFbGVtZW50IHwgbnVsbCwgc2ltOiBDaXZpY1NpbXVsYXRpb24pIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcbiAgICB0aGlzLnNsb3RFbCA9IHNsb3RFbDtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckdlbmVyYXRpb25BbmltYXRpb24oY2VsZWJyYXRlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jdXJ2ZVJldmVhbCA9IDA7XG4gICAgaWYgKGNlbGVicmF0ZSkge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuZ2V0Q2hhcnRSZWN0KCk7XG4gICAgICBjb25zdCBjeCA9IHJlY3QueCArIHJlY3QudyAqIDAuNjU7XG4gICAgICBjb25zdCBjeSA9IHJlY3QueSArIHJlY3QuaCAqIDAuNDU7XG4gICAgICBjb25zdCBjb2xvcnMgPSBbJyMwRjc2NkUnLCAnIzE0QjhBNicsICcjRDk3NzA2JywgJyMwNTk2NjknLCAnI0UwNUE0NyddO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyAyNCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMztcbiAgICAgICAgY29uc3Qgc3BlZWQgPSA1MCArIE1hdGgucmFuZG9tKCkgKiAxMTA7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIHg6IGN4LFxuICAgICAgICAgIHk6IGN5LFxuICAgICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAzNSxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5oaXN0b3J5Lmxlbmd0aCAhPT0gdGhpcy5sYXN0SGlzdG9yeUxlbikge1xuICAgICAgdGhpcy5sYXN0SGlzdG9yeUxlbiA9IHRoaXMuc2ltLnN0YXRlLmhpc3RvcnkubGVuZ3RoO1xuICAgICAgdGhpcy5jdXJ2ZVJldmVhbCA9IDA7XG4gICAgfVxuICAgIGlmICh0aGlzLmN1cnZlUmV2ZWFsIDwgMSkge1xuICAgICAgdGhpcy5jdXJ2ZVJldmVhbCA9IE1hdGgubWluKDEsIHRoaXMuY3VydmVSZXZlYWwgKyBkdCAqIDIuMSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnkgKz0gMTIwICogZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRDaGFydFJlY3QoKTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfSB7XG4gICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuc2xvdEVsKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5zbG90RWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoci53aWR0aCA+IDEyMCAmJiByLmhlaWdodCA+IDkwKSB7XG4gICAgICAgIHJldHVybiB7IHg6IHIubGVmdCwgeTogci50b3AsIHc6IHIud2lkdGgsIGg6IHIuaGVpZ2h0IH07XG4gICAgICB9XG4gICAgfVxuICAgIC8vIEZhbGxiYWNrIC8gVGl0bGUgc2NyZWVuIHBhbm9yYW1pYyBjaGFydCBhcmVhXG4gICAgY29uc3QgcGFkWCA9IE1hdGgubWF4KDM2LCB0aGlzLndpZHRoICogMC4wOCk7XG4gICAgY29uc3QgcGFkWSA9IE1hdGgubWF4KDYwLCB0aGlzLmhlaWdodCAqIDAuMTQpO1xuICAgIHJldHVybiB7XG4gICAgICB4OiBwYWRYLFxuICAgICAgeTogcGFkWSxcbiAgICAgIHc6IE1hdGgubWF4KDI2MCwgdGhpcy53aWR0aCAtIHBhZFggKiAyKSxcbiAgICAgIGg6IE1hdGgubWF4KDIwMCwgdGhpcy5oZWlnaHQgLSBwYWRZICogMiksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIC8vIDEuIFdhcm0gaXZvcnkgY2l2aWMgYmx1ZXByaW50IGJhY2tkcm9wXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRjZGM0VCJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIHRoaXMuZHJhd0JsdWVwcmludEdyaWQoY3R4KTtcblxuICAgIC8vIDIuIFJlbmRlciBsaXZlIGNoYXJ0IGVpdGhlciBvbiB0aXRsZSBzY3JlZW4gKGFtYmllbnQgcHJldmlldykgb3IgaW5zaWRlIGNoYXJ0IHNsb3RcbiAgICBjb25zdCByZWN0ID0gdGhpcy5nZXRDaGFydFJlY3QoKTtcbiAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmRyYXdUaXRsZVByZXZpZXdDdXJ2ZXMoY3R4LCByZWN0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kcmF3TW9iaWxpdHlDaGFydChjdHgsIHJlY3QpO1xuICAgIH1cblxuICAgIC8vIDMuIENlbGVicmF0b3J5IHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qmx1ZXByaW50R3JpZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSAzNjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNSwgMTE4LCAxMTAsIDAuMDU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy53aWR0aDsgeCArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCB0aGlzLmhlaWdodCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgdGhpcy5oZWlnaHQ7IHkgKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RpdGxlUHJldmlld0N1cnZlcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByZWN0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjkpICogMC41ICsgMC41O1xuICAgIGNvbnN0IHB0c0EgPSBbNzgsIDgxLCA4MywgODYsIDg5XTtcbiAgICBjb25zdCBwdHNCID0gWzMyLCA0MiArIHdhdmUgKiA0LCA1MiArIHdhdmUgKiA4LCA2NCArIHdhdmUgKiAxMCwgNzYgKyB3YXZlICogMTBdO1xuICAgIHRoaXMucmVuZGVyQ3VydmVzQ29yZShjdHgsIHJlY3QsIHB0c0EsIHB0c0IsIG51bGwsIDEsIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TW9iaWxpdHlDaGFydChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByZWN0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9XG4gICk6IHZvaWQge1xuICAgIC8vIENyaXNwIGhpZ2gtY29udHJhc3QgY2hhcnQgc3VyZmFjZSBpbnNpZGUgdGhlIHRyYW5zcGFyZW50IERPTSBzbG90XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuOTYpJztcbiAgICBjdHguZmlsbFJlY3QocmVjdC54LCByZWN0LnksIHJlY3QudywgcmVjdC5oKTtcblxuICAgIGNvbnN0IGhpc3RvcnkgPSB0aGlzLnNpbS5zdGF0ZS5oaXN0b3J5O1xuICAgIGNvbnN0IHB0c0EgPSBoaXN0b3J5Lm1hcCgoaCkgPT4gaC5tb2JpbGl0eUEpO1xuICAgIGNvbnN0IHB0c0IgPSBoaXN0b3J5Lm1hcCgoaCkgPT4gaC5tb2JpbGl0eUIpO1xuXG4gICAgY29uc3QgcHJvamVjdGVkID1cbiAgICAgIHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuc2ltLnN0YXRlLmdlbmVyYXRpb24gPCBNQVhfR0VORVJBVElPTlNcbiAgICAgICAgPyB0aGlzLnNpbS5nZXRQcm9qZWN0ZWROZXh0R2VuKClcbiAgICAgICAgOiBudWxsO1xuXG4gICAgY29uc3QgZWFzZSA9IDEgLSBNYXRoLnBvdygxIC0gdGhpcy5jdXJ2ZVJldmVhbCwgMyk7XG4gICAgdGhpcy5yZW5kZXJDdXJ2ZXNDb3JlKGN0eCwgcmVjdCwgcHRzQSwgcHRzQiwgcHJvamVjdGVkLCBlYXNlLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckN1cnZlc0NvcmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcmVjdDogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfSxcbiAgICBwdHNBOiBudW1iZXJbXSxcbiAgICBwdHNCOiBudW1iZXJbXSxcbiAgICBwcm9qZWN0ZWQ6IHsgbW9iaWxpdHlBOiBudW1iZXI7IG1vYmlsaXR5QjogbnVtYmVyOyBnYXA6IG51bWJlciB9IHwgbnVsbCxcbiAgICBlYXNlOiBudW1iZXIsXG4gICAgYW1iaWVudE1vZGU6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcGFkTGVmdCA9IHJlY3QudyA8IDQyMCA/IDM0IDogMTIyO1xuICAgIGNvbnN0IHBhZFJpZ2h0ID0gMjQ7XG4gICAgY29uc3QgcGFkVG9wID0gMTg7XG4gICAgY29uc3QgcGFkQm90dG9tID0gMjg7XG5cbiAgICBjb25zdCBwbG90WCA9IHJlY3QueCArIHBhZExlZnQ7XG4gICAgY29uc3QgcGxvdFkgPSByZWN0LnkgKyBwYWRUb3A7XG4gICAgY29uc3QgcGxvdFcgPSBNYXRoLm1heCg4MCwgcmVjdC53IC0gcGFkTGVmdCAtIHBhZFJpZ2h0KTtcbiAgICBjb25zdCBwbG90SCA9IE1hdGgubWF4KDYwLCByZWN0LmggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuXG4gICAgY29uc3QgeEZvckdlbiA9IChnZW5JbmRleDogbnVtYmVyKSA9PlxuICAgICAgcGxvdFggKyAoZ2VuSW5kZXggLyAoTUFYX0dFTkVSQVRJT05TIC0gMSkpICogcGxvdFc7XG4gICAgY29uc3QgeUZvclZhbCA9ICh2YWw6IG51bWJlcikgPT5cbiAgICAgIHBsb3RZICsgcGxvdEggLSAoKHZhbCAtIDEwKSAvIDkwKSAqIHBsb3RIO1xuXG4gICAgLy8gSG9yaXpvbnRhbCBMYWRkZXIgUnVuZ3NcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzExcHggVmFyZWxhQ2l2aWMsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBmb3IgKGNvbnN0IHJ1bmcgb2YgTEFEREVSX1JVTkdTKSB7XG4gICAgICBjb25zdCB5ID0geUZvclZhbChydW5nLnZhbHVlKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcxLCA4NSwgMTA1LCAwLjE2KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwbG90WCwgeSk7XG4gICAgICBjdHgubGluZVRvKHBsb3RYICsgcGxvdFcsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGFtYmllbnRNb2RlID8gJ3JnYmEoNzEsIDg1LCAxMDUsIDAuNCknIDogJyM2NDc0OEInO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjb25zdCBsYmwgPSByZWN0LncgPCA0MjAgPyBgJHtydW5nLnZhbHVlfWAgOiBgJHtydW5nLmxhYmVsfSAoJHtydW5nLnZhbHVlfSlgO1xuICAgICAgY3R4LmZpbGxUZXh0KGxibCwgcGxvdFggLSA4LCB5KTtcbiAgICB9XG5cbiAgICAvLyBWZXJ0aWNhbCBHZW5lcmF0aW9uIEd1aWRlcyAmIFgtQXhpcyBMYWJlbHNcbiAgICBmb3IgKGxldCBnID0gMDsgZyA8IE1BWF9HRU5FUkFUSU9OUzsgZysrKSB7XG4gICAgICBjb25zdCB4ID0geEZvckdlbihnKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcxLCA4NSwgMTA1LCAwLjEyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgcGxvdFkpO1xuICAgICAgY3R4LmxpbmVUbyh4LCBwbG90WSArIHBsb3RIKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGFtYmllbnRNb2RlID8gJ3JnYmEoMzAsIDQxLCA1OSwgMC40NSknIDogJyM0NzU1NjknO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggU3BhY2VNb25vQ2l2aWMsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoYEdlbiAke2cgKyAxfWAsIHgsIHBsb3RZICsgcGxvdEggKyAxNik7XG4gICAgfVxuXG4gICAgLy8gQnVpbGQgYW5pbWF0ZWQgY29vcmRpbmF0ZXNcbiAgICBjb25zdCBjb29yZHNBOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB2YWw6IG51bWJlciB9PiA9IFtdO1xuICAgIGNvbnN0IGNvb3Jkc0I6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHZhbDogbnVtYmVyIH0+ID0gW107XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0c0EubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGlzTGFzdFNlZ21lbnQgPSBpID09PSBwdHNBLmxlbmd0aCAtIDEgJiYgaSA+IDA7XG4gICAgICBjb25zdCBwcmV2QSA9IGkgPiAwID8gcHRzQVtpIC0gMV0gOiBwdHNBW2ldO1xuICAgICAgY29uc3QgcHJldkIgPSBpID4gMCA/IHB0c0JbaSAtIDFdIDogcHRzQltpXTtcbiAgICAgIGNvbnN0IHggPSBpc0xhc3RTZWdtZW50XG4gICAgICAgID8geEZvckdlbihpIC0gMSkgKyAoeEZvckdlbihpKSAtIHhGb3JHZW4oaSAtIDEpKSAqIGVhc2VcbiAgICAgICAgOiB4Rm9yR2VuKGkpO1xuICAgICAgY29uc3QgdmFsQSA9IGlzTGFzdFNlZ21lbnQgPyBwcmV2QSArIChwdHNBW2ldIC0gcHJldkEpICogZWFzZSA6IHB0c0FbaV07XG4gICAgICBjb25zdCB2YWxCID0gaXNMYXN0U2VnbWVudCA/IHByZXZCICsgKHB0c0JbaV0gLSBwcmV2QikgKiBlYXNlIDogcHRzQltpXTtcblxuICAgICAgY29vcmRzQS5wdXNoKHsgeCwgeTogeUZvclZhbCh2YWxBKSwgdmFsOiBNYXRoLnJvdW5kKHZhbEEpIH0pO1xuICAgICAgY29vcmRzQi5wdXNoKHsgeCwgeTogeUZvclZhbCh2YWxCKSwgdmFsOiBNYXRoLnJvdW5kKHZhbEIpIH0pO1xuICAgIH1cblxuICAgIC8vIFNoYWRlZCBPcHBvcnR1bml0eSBHYXAgUmliYm9uIGJldHdlZW4gQSBhbmQgQlxuICAgIGlmIChjb29yZHNBLmxlbmd0aCA+PSAyKSB7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHBsb3RZLCAwLCBwbG90WSArIHBsb3RIKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGFtYmllbnRNb2RlID8gJ3JnYmEoMTUsIDExOCwgMTEwLCAwLjEwKScgOiAncmdiYSgxNSwgMTE4LCAxMTAsIDAuMTYpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCBhbWJpZW50TW9kZSA/ICdyZ2JhKDIxNywgODMsIDc5LCAwLjEwKScgOiAncmdiYSgyMTcsIDgzLCA3OSwgMC4xOCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjb29yZHNBWzBdLngsIGNvb3Jkc0FbMF0ueSk7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IGNvb3Jkc0EubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgY3ggPSAoY29vcmRzQVtpIC0gMV0ueCArIGNvb3Jkc0FbaV0ueCkgLyAyO1xuICAgICAgICBjdHguYmV6aWVyQ3VydmVUbyhjeCwgY29vcmRzQVtpIC0gMV0ueSwgY3gsIGNvb3Jkc0FbaV0ueSwgY29vcmRzQVtpXS54LCBjb29yZHNBW2ldLnkpO1xuICAgICAgfVxuICAgICAgZm9yIChsZXQgaSA9IGNvb3Jkc0IubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgaWYgKGkgPT09IGNvb3Jkc0IubGVuZ3RoIC0gMSkge1xuICAgICAgICAgIGN0eC5saW5lVG8oY29vcmRzQltpXS54LCBjb29yZHNCW2ldLnkpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IGN4ID0gKGNvb3Jkc0JbaSArIDFdLnggKyBjb29yZHNCW2ldLngpIC8gMjtcbiAgICAgICAgICBjdHguYmV6aWVyQ3VydmVUbyhjeCwgY29vcmRzQltpICsgMV0ueSwgY3gsIGNvb3Jkc0JbaV0ueSwgY29vcmRzQltpXS54LCBjb29yZHNCW2ldLnkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIExpdmUgRGFzaGVkIE5leHQtR2VuZXJhdGlvbiBQcm9qZWN0aW9uIFByZXZpZXdcbiAgICBpZiAocHJvamVjdGVkICYmIGNvb3Jkc0EubGVuZ3RoID4gMCAmJiBjb29yZHNBLmxlbmd0aCA8IE1BWF9HRU5FUkFUSU9OUykge1xuICAgICAgY29uc3QgbGFzdElkeCA9IGNvb3Jkc0EubGVuZ3RoIC0gMTtcbiAgICAgIGNvbnN0IG5leHRYID0geEZvckdlbihsYXN0SWR4ICsgMSk7XG4gICAgICBjb25zdCBuZXh0WUEgPSB5Rm9yVmFsKHByb2plY3RlZC5tb2JpbGl0eUEpO1xuICAgICAgY29uc3QgbmV4dFlCID0geUZvclZhbChwcm9qZWN0ZWQubW9iaWxpdHlCKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjUpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs2LCA1XSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuXG4gICAgICAvLyBQcm9qZWN0ZWQgQVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTUsIDExOCwgMTEwLCAke3B1bHNlfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjb29yZHNBW2xhc3RJZHhdLngsIGNvb3Jkc0FbbGFzdElkeF0ueSk7XG4gICAgICBjdHgubGluZVRvKG5leHRYLCBuZXh0WUEpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBQcm9qZWN0ZWQgQlxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjE3LCA4MywgNzksICR7cHVsc2UgKyAwLjF9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGNvb3Jkc0JbbGFzdElkeF0ueCwgY29vcmRzQltsYXN0SWR4XS55KTtcbiAgICAgIGN0eC5saW5lVG8obmV4dFgsIG5leHRZQik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFByb2plY3RlZCB0YXJnZXQgcmluZ3MgKyB2YWx1ZSBsYWJlbHNcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICB0aGlzLmRyYXdQcm9qZWN0ZWRSaW5nKGN0eCwgbmV4dFgsIG5leHRZQSwgJyMwRjc2NkUnLCBwcm9qZWN0ZWQubW9iaWxpdHlBLCAtMTIpO1xuICAgICAgdGhpcy5kcmF3UHJvamVjdGVkUmluZyhjdHgsIG5leHRYLCBuZXh0WUIsICcjRDk1MzRGJywgcHJvamVjdGVkLm1vYmlsaXR5QiwgMTQpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTb2xpZCBNb2JpbGl0eSBDdXJ2ZXNcbiAgICB0aGlzLmRyYXdTbW9vdGhMaW5lKGN0eCwgY29vcmRzQSwgJyMwRjc2NkUnLCBhbWJpZW50TW9kZSA/IDMgOiAzLjUpO1xuICAgIHRoaXMuZHJhd1Ntb290aExpbmUoY3R4LCBjb29yZHNCLCAnI0Q5NTM0RicsIGFtYmllbnRNb2RlID8gMyA6IDMuNSk7XG5cbiAgICAvLyBOb2RlcyAmIFZhbHVlIEJhZGdlc1xuICAgIGlmICghYW1iaWVudE1vZGUpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY29vcmRzQS5sZW5ndGg7IGkrKykge1xuICAgICAgICB0aGlzLmRyYXdOb2RlKGN0eCwgY29vcmRzQVtpXS54LCBjb29yZHNBW2ldLnksICcjMEY3NjZFJywgY29vcmRzQVtpXS52YWwsIC0xNCk7XG4gICAgICAgIHRoaXMuZHJhd05vZGUoY3R4LCBjb29yZHNCW2ldLngsIGNvb3Jkc0JbaV0ueSwgJyNEOTUzNEYnLCBjb29yZHNCW2ldLnZhbCwgMTUpO1xuICAgICAgfVxuXG4gICAgICAvLyBMaXZlIEdhcCBDYWxsb3V0IEJyYWNrZXQgYXQgbGF0ZXN0IGdlbmVyYXRpb25cbiAgICAgIGNvbnN0IGxhc3RBID0gY29vcmRzQVtjb29yZHNBLmxlbmd0aCAtIDFdO1xuICAgICAgY29uc3QgbGFzdEIgPSBjb29yZHNCW2Nvb3Jkc0IubGVuZ3RoIC0gMV07XG4gICAgICBjb25zdCBnYXAgPSBNYXRoLm1heCgwLCBsYXN0QS52YWwgLSBsYXN0Qi52YWwpO1xuICAgICAgY29uc3QgbWlkWSA9IChsYXN0QS55ICsgbGFzdEIueSkgLyAyO1xuXG4gICAgICBpZiAoTWF0aC5hYnMobGFzdEIueSAtIGxhc3RBLnkpID4gMTQpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzAsIDQxLCA1OSwgMC4zNSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzMsIDNdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGxhc3RBLngsIGxhc3RBLnkgKyA3KTtcbiAgICAgICAgY3R4LmxpbmVUbyhsYXN0Qi54LCBsYXN0Qi55IC0gNyk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYmFkZ2VUZXh0ID0gYEdhcDogJHtnYXB9IHB0c2A7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBTcGFjZU1vbm9DaXZpYywgbW9ub3NwYWNlJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGJhZGdlVGV4dCkud2lkdGggKyAxNDtcbiAgICAgIGNvbnN0IGJ4ID0gTWF0aC5taW4ocGxvdFggKyBwbG90VyAtIHR3IC0gNCwgbGFzdEEueCArIDEyKTtcbiAgICAgIGNvbnN0IGJ5ID0gbWlkWSAtIDExO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdhcCA8PSAxNiA/ICcjMDU5NjY5JyA6IGdhcCA8PSAzMCA/ICcjRDk3NzA2JyA6ICcjMUUyOTNCJztcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYngsIGJ5LCB0dywgMjIsIDYpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoYmFkZ2VUZXh0LCBieCArIHR3IC8gMiwgYnkgKyAxMSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Ntb290aExpbmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcHRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+LFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgbGluZVdpZHRoOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgaWYgKHB0cy5sZW5ndGggPCAyKSByZXR1cm47XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGxpbmVXaWR0aDtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBjeCA9IChwdHNbaSAtIDFdLnggKyBwdHNbaV0ueCkgLyAyO1xuICAgICAgY3R4LmJlemllckN1cnZlVG8oY3gsIHB0c1tpIC0gMV0ueSwgY3gsIHB0c1tpXS55LCBwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdOb2RlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICB2YWw6IG51bWJlcixcbiAgICBsYWJlbE9mZnNldFk6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHgsIHksIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwYWNlTW9ub0NpdmljLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGAke3ZhbH1gLCB4LCB5ICsgbGFiZWxPZmZzZXRZKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Byb2plY3RlZFJpbmcoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIHZhbDogbnVtYmVyLFxuICAgIGxhYmVsT2Zmc2V0WTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjkpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCA1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwLjVweCBTcGFjZU1vbm9DaXZpYywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChgXHUyMTkyJHt2YWx9YCwgeCwgeSArIGxhYmVsT2Zmc2V0WSk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBCQVNFX0dFTkVSQVRJT05fQlVER0VULFxuICBET1dOVFVSTl9FVkVOVF9HRU4zLFxuICBNQVhfR0VORVJBVElPTlMsXG4gIFBPTElDWV9QSUxMQVJTLFxuICBUQVhfQlJBQ0tFVFMsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBEb3dudHVybkNob2ljZSxcbiAgTmVpZ2hib3Job29kU3RhdHMsXG4gIFBpbGxhcklkLFxuICBTaW11bGF0aW9uU3RhdGUsXG4gIFRheEJyYWNrZXRJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGNsYW1wKHY6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTW9iaWxpdHkobmI6IE5laWdoYm9yaG9vZFN0YXRzKTogbnVtYmVyIHtcbiAgY29uc3QgcmF3ID1cbiAgICAwLjEyICogbmIudGFsZW50ICtcbiAgICAwLjM0ICogbmIuc2Nob29sRnVuZGluZyArXG4gICAgMC4yNyAqIG5iLnRyYW5zaXRBY2Nlc3MgK1xuICAgIDAuMjcgKiBuYi5tZW50b3JzaGlwO1xuICByZXR1cm4gY2xhbXAoTWF0aC5yb3VuZChyYXcpLCAxMCwgOTgpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VGF4Q29uZmlnKGlkOiBUYXhCcmFja2V0SWQpIHtcbiAgcmV0dXJuIFRBWF9CUkFDS0VUUy5maW5kKCh0KSA9PiB0LmlkID09PSBpZCkgPz8gVEFYX0JSQUNLRVRTWzFdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSW5pdGlhbFN0YXRlKCk6IFNpbXVsYXRpb25TdGF0ZSB7XG4gIGNvbnN0IG5iQTogTmVpZ2hib3Job29kU3RhdHMgPSB7XG4gICAgbmFtZTogJ09ha3JpZGdlIEhlaWdodHMnLFxuICAgIHN0dWRlbnROYW1lOiAnTWF5YScsXG4gICAgdGFsZW50OiA5MixcbiAgICBzY2hvb2xGdW5kaW5nOiA3OCxcbiAgICB0cmFuc2l0QWNjZXNzOiA3NSxcbiAgICBtZW50b3JzaGlwOiA3NCxcbiAgICBtb2JpbGl0eUluZGV4OiA3OCxcbiAgfTtcbiAgbmJBLm1vYmlsaXR5SW5kZXggPSBjb21wdXRlTW9iaWxpdHkobmJBKTtcblxuICBjb25zdCBuYkI6IE5laWdoYm9yaG9vZFN0YXRzID0ge1xuICAgIG5hbWU6ICdDZWRhciBDcmVlaycsXG4gICAgc3R1ZGVudE5hbWU6ICdMZW8nLFxuICAgIHRhbGVudDogOTIsXG4gICAgc2Nob29sRnVuZGluZzogMjYsXG4gICAgdHJhbnNpdEFjY2VzczogMjIsXG4gICAgbWVudG9yc2hpcDogMjIsXG4gICAgbW9iaWxpdHlJbmRleDogMzIsXG4gIH07XG4gIG5iQi5tb2JpbGl0eUluZGV4ID0gY29tcHV0ZU1vYmlsaXR5KG5iQik7XG5cbiAgY29uc3QgZ2FwID0gTWF0aC5tYXgoMCwgbmJBLm1vYmlsaXR5SW5kZXggLSBuYkIubW9iaWxpdHlJbmRleCk7XG5cbiAgcmV0dXJuIHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgZ2VuZXJhdGlvbjogMSxcbiAgICBtYXhHZW5lcmF0aW9uczogTUFYX0dFTkVSQVRJT05TLFxuICAgIHNjb3JlOiAwLFxuICAgIGJ1ZGdldFJlbWFpbmluZzogQkFTRV9HRU5FUkFUSU9OX0JVREdFVCxcbiAgICBidWRnZXRUb3RhbDogQkFTRV9HRU5FUkFUSU9OX0JVREdFVCxcbiAgICB0YXhCcmFja2V0OiAnYmFsYW5jZWQnLFxuICAgIGluRG93bnR1cm46IGZhbHNlLFxuICAgIGRvd250dXJuUmVzb2x2ZWQ6IGZhbHNlLFxuICAgIGFsbG9jYXRpb25zOiB7IGxpdGVyYWN5OiAwLCB0cmFuc2l0OiAwLCBicm9hZGJhbmQ6IDAsIGFwcHJlbnRpY2VzaGlwOiAwIH0sXG4gICAgY3VtdWxhdGl2ZUludmVzdGVkOiB7IGxpdGVyYWN5OiAwLCB0cmFuc2l0OiAwLCBicm9hZGJhbmQ6IDAsIGFwcHJlbnRpY2VzaGlwOiAwIH0sXG4gICAgbmVpZ2hib3Job29kQTogbmJBLFxuICAgIG5laWdoYm9yaG9vZEI6IG5iQixcbiAgICBoaXN0b3J5OiBbXG4gICAgICB7XG4gICAgICAgIGdlbmVyYXRpb246IDEsXG4gICAgICAgIG1vYmlsaXR5QTogbmJBLm1vYmlsaXR5SW5kZXgsXG4gICAgICAgIG1vYmlsaXR5QjogbmJCLm1vYmlsaXR5SW5kZXgsXG4gICAgICAgIGdhcCxcbiAgICAgICAgdGF4QnJhY2tldDogJ2JhbGFuY2VkJyxcbiAgICAgICAgZG93bnR1cm5PY2N1cnJlZDogZmFsc2UsXG4gICAgICB9LFxuICAgIF0sXG4gICAgc2VlbkV4cGxhbmF0aW9uczoge30sXG4gICAgbGFzdERlY2lzaW9uTm90ZTogJycsXG4gIH07XG59XG5cbmV4cG9ydCBjbGFzcyBDaXZpY1NpbXVsYXRpb24ge1xuICBwdWJsaWMgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoc3RhcnRQbGF5aW5nID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gICAgaWYgKHN0YXJ0UGxheWluZykge1xuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldEdhcCgpOiBudW1iZXIge1xuICAgIHJldHVybiBNYXRoLm1heChcbiAgICAgIDAsXG4gICAgICB0aGlzLnN0YXRlLm5laWdoYm9yaG9vZEEubW9iaWxpdHlJbmRleCAtIHRoaXMuc3RhdGUubmVpZ2hib3Job29kQi5tb2JpbGl0eUluZGV4XG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTcGVudEJ1ZGdldCgpOiBudW1iZXIge1xuICAgIGxldCBzcGVudCA9IDA7XG4gICAgZm9yIChjb25zdCBwaWxsYXIgb2YgUE9MSUNZX1BJTExBUlMpIHtcbiAgICAgIHNwZW50ICs9IHRoaXMuc3RhdGUuYWxsb2NhdGlvbnNbcGlsbGFyLmlkXSAqIHBpbGxhci5jb3N0UGVyTGV2ZWw7XG4gICAgfVxuICAgIHJldHVybiBzcGVudDtcbiAgfVxuXG4gIHB1YmxpYyBjYW5BZGp1c3RQaWxsYXIoaWQ6IFBpbGxhcklkLCBkZWx0YTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBwaWxsYXIgPSBQT0xJQ1lfUElMTEFSUy5maW5kKChwKSA9PiBwLmlkID09PSBpZCk7XG4gICAgaWYgKCFwaWxsYXIpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5zdGF0ZS5nZW5lcmF0aW9uIDwgcGlsbGFyLnVubG9ja0dlbikgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuc3RhdGUuYWxsb2NhdGlvbnNbaWRdO1xuICAgIGNvbnN0IG5leHQgPSBjdXJyZW50ICsgZGVsdGE7XG4gICAgaWYgKG5leHQgPCAwIHx8IG5leHQgPiBwaWxsYXIubWF4TGV2ZWxQZXJHZW4pIHJldHVybiBmYWxzZTtcbiAgICBpZiAoZGVsdGEgPiAwICYmIHRoaXMuc3RhdGUuYnVkZ2V0UmVtYWluaW5nIDwgcGlsbGFyLmNvc3RQZXJMZXZlbCAqIGRlbHRhKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0UGlsbGFyKGlkOiBQaWxsYXJJZCwgZGVsdGE6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5jYW5BZGp1c3RQaWxsYXIoaWQsIGRlbHRhKSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHBpbGxhciA9IFBPTElDWV9QSUxMQVJTLmZpbmQoKHApID0+IHAuaWQgPT09IGlkKSE7XG4gICAgdGhpcy5zdGF0ZS5hbGxvY2F0aW9uc1tpZF0gKz0gZGVsdGE7XG4gICAgdGhpcy5zdGF0ZS5idWRnZXRSZW1haW5pbmcgPSB0aGlzLnN0YXRlLmJ1ZGdldFRvdGFsIC0gdGhpcy5nZXRTcGVudEJ1ZGdldCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHNldFRheEJyYWNrZXQoaWQ6IFRheEJyYWNrZXRJZCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuc3RhdGUudGF4QnJhY2tldCA9PT0gaWQpIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IHByZXZUYXggPSBnZXRUYXhDb25maWcodGhpcy5zdGF0ZS50YXhCcmFja2V0KTtcbiAgICBjb25zdCBuZXh0VGF4ID0gZ2V0VGF4Q29uZmlnKGlkKTtcbiAgICBjb25zdCBkZWx0YVJldmVudWUgPSBuZXh0VGF4LnJldmVudWVEZWx0YSAtIHByZXZUYXgucmV2ZW51ZURlbHRhO1xuXG4gICAgY29uc3QgbmV3VG90YWwgPSBNYXRoLm1heCg0LCB0aGlzLnN0YXRlLmJ1ZGdldFRvdGFsICsgZGVsdGFSZXZlbnVlKTtcbiAgICBjb25zdCBzcGVudCA9IHRoaXMuZ2V0U3BlbnRCdWRnZXQoKTtcblxuICAgIHRoaXMuc3RhdGUudGF4QnJhY2tldCA9IGlkO1xuICAgIHRoaXMuc3RhdGUuYnVkZ2V0VG90YWwgPSBuZXdUb3RhbDtcblxuICAgIC8vIElmIGxvd2VyaW5nIHRheGVzIGRyb3BwZWQgdG90YWwgYmVsb3cgY3VycmVudCBzcGVuZCwgdHJpbSBhbGxvY2F0aW9ucyBjbGVhbmx5XG4gICAgaWYgKHNwZW50ID4gbmV3VG90YWwpIHtcbiAgICAgIGxldCBvdmVyID0gc3BlbnQgLSBuZXdUb3RhbDtcbiAgICAgIGZvciAobGV0IGkgPSBQT0xJQ1lfUElMTEFSUy5sZW5ndGggLSAxOyBpID49IDAgJiYgb3ZlciA+IDA7IGktLSkge1xuICAgICAgICBjb25zdCBwID0gUE9MSUNZX1BJTExBUlNbaV07XG4gICAgICAgIHdoaWxlICh0aGlzLnN0YXRlLmFsbG9jYXRpb25zW3AuaWRdID4gMCAmJiBvdmVyID4gMCkge1xuICAgICAgICAgIHRoaXMuc3RhdGUuYWxsb2NhdGlvbnNbcC5pZF0gLT0gMTtcbiAgICAgICAgICBvdmVyIC09IHAuY29zdFBlckxldmVsO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5idWRnZXRSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmJ1ZGdldFRvdGFsIC0gdGhpcy5nZXRTcGVudEJ1ZGdldCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBhcHBseURvd250dXJuQ2hvaWNlKGNob2ljZTogRG93bnR1cm5DaG9pY2UpOiB2b2lkIHtcbiAgICBjb25zdCBiID0gdGhpcy5zdGF0ZS5uZWlnaGJvcmhvb2RCO1xuICAgIGNvbnN0IGEgPSB0aGlzLnN0YXRlLm5laWdoYm9yaG9vZEE7XG5cbiAgICBiLnNjaG9vbEZ1bmRpbmcgPSBjbGFtcChNYXRoLnJvdW5kKGIuc2Nob29sRnVuZGluZyArIGNob2ljZS5zY2hvb2xEZWx0YSksIDEyLCA5OCk7XG4gICAgYi50cmFuc2l0QWNjZXNzID0gY2xhbXAoTWF0aC5yb3VuZChiLnRyYW5zaXRBY2Nlc3MgKyBjaG9pY2UudHJhbnNpdERlbHRhKSwgMTIsIDk4KTtcbiAgICBiLm1lbnRvcnNoaXAgPSBjbGFtcChNYXRoLnJvdW5kKGIubWVudG9yc2hpcCArIGNob2ljZS5tZW50b3JEZWx0YSksIDEyLCA5OCk7XG4gICAgYi5tb2JpbGl0eUluZGV4ID0gY29tcHV0ZU1vYmlsaXR5KGIpO1xuXG4gICAgLy8gT2FrcmlkZ2UgaGFzIG1vcmUgcHJpdmF0ZSBjdXNoaW9uLCBzbyBkb3dudHVybiBpbXBhY3QgaXMgZ2VudGxlclxuICAgIGEuc2Nob29sRnVuZGluZyA9IGNsYW1wKE1hdGgucm91bmQoYS5zY2hvb2xGdW5kaW5nICsgTWF0aC5yb3VuZChjaG9pY2Uuc2Nob29sRGVsdGEgKiAwLjM1KSksIDQwLCA5OCk7XG4gICAgYS5tb2JpbGl0eUluZGV4ID0gY29tcHV0ZU1vYmlsaXR5KGEpO1xuXG4gICAgaWYgKGNob2ljZS50YXhTaGlmdCkge1xuICAgICAgdGhpcy5zdGF0ZS50YXhCcmFja2V0ID0gY2hvaWNlLnRheFNoaWZ0O1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUuYnVkZ2V0VG90YWwgPSBNYXRoLm1heChcbiAgICAgIDYsXG4gICAgICB0aGlzLnN0YXRlLmJ1ZGdldFRvdGFsICsgY2hvaWNlLmJ1ZGdldERlbHRhXG4gICAgKTtcbiAgICB0aGlzLnN0YXRlLmJ1ZGdldFJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuYnVkZ2V0VG90YWwgLSB0aGlzLmdldFNwZW50QnVkZ2V0KCkpO1xuICAgIHRoaXMuc3RhdGUuZG93bnR1cm5SZXNvbHZlZCA9IHRydWU7XG4gICAgdGhpcy5zdGF0ZS5sYXN0RGVjaXNpb25Ob3RlID0gY2hvaWNlLmNpdmljTGVzc29uO1xuXG4gICAgLy8gVXBkYXRlIGxhdGVzdCBoaXN0b3J5IHBvaW50IHRvIHJlZmxlY3QgaW1tZWRpYXRlIGRvd250dXJuIGFkanVzdG1lbnRcbiAgICBjb25zdCBsYXN0ID0gdGhpcy5zdGF0ZS5oaXN0b3J5W3RoaXMuc3RhdGUuaGlzdG9yeS5sZW5ndGggLSAxXTtcbiAgICBpZiAobGFzdCAmJiBsYXN0LmdlbmVyYXRpb24gPT09IHRoaXMuc3RhdGUuZ2VuZXJhdGlvbikge1xuICAgICAgbGFzdC5tb2JpbGl0eUEgPSBhLm1vYmlsaXR5SW5kZXg7XG4gICAgICBsYXN0Lm1vYmlsaXR5QiA9IGIubW9iaWxpdHlJbmRleDtcbiAgICAgIGxhc3QuZ2FwID0gdGhpcy5nZXRHYXAoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0UHJvamVjdGVkTmV4dEdlbigpOiB7IG1vYmlsaXR5QTogbnVtYmVyOyBtb2JpbGl0eUI6IG51bWJlcjsgZ2FwOiBudW1iZXIgfSB7XG4gICAgY29uc3QgeyBuZXh0QSwgbmV4dEIgfSA9IHRoaXMuY29tcHV0ZU5leHROZWlnaGJvcmhvb2RzKCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIG1vYmlsaXR5QTogbmV4dEEubW9iaWxpdHlJbmRleCxcbiAgICAgIG1vYmlsaXR5QjogbmV4dEIubW9iaWxpdHlJbmRleCxcbiAgICAgIGdhcDogTWF0aC5tYXgoMCwgbmV4dEEubW9iaWxpdHlJbmRleCAtIG5leHRCLm1vYmlsaXR5SW5kZXgpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVOZXh0TmVpZ2hib3Job29kcygpOiB7IG5leHRBOiBOZWlnaGJvcmhvb2RTdGF0czsgbmV4dEI6IE5laWdoYm9yaG9vZFN0YXRzIH0ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IHRheCA9IGdldFRheENvbmZpZyhzLnRheEJyYWNrZXQpO1xuICAgIGNvbnN0IGFsbG9jID0gcy5hbGxvY2F0aW9ucztcblxuICAgIC8vIE5laWdoYm9yaG9vZCBBIChPYWtyaWRnZSk6IHN0ZWFkeSBjb21wb3VuZGluZyBhZHZhbnRhZ2UgKyBzbWFsbCB0YXggZ3Jvd3RoIGVmZmVjdFxuICAgIGNvbnN0IG5leHRBOiBOZWlnaGJvcmhvb2RTdGF0cyA9IHtcbiAgICAgIC4uLnMubmVpZ2hib3Job29kQSxcbiAgICAgIHNjaG9vbEZ1bmRpbmc6IGNsYW1wKE1hdGgucm91bmQocy5uZWlnaGJvcmhvb2RBLnNjaG9vbEZ1bmRpbmcgKyAyLjIgKyB0YXguZ3Jvd3RoTW9kaWZpZXIgKiAwLjQpLCA0MCwgOTYpLFxuICAgICAgdHJhbnNpdEFjY2VzczogY2xhbXAoTWF0aC5yb3VuZChzLm5laWdoYm9yaG9vZEEudHJhbnNpdEFjY2VzcyArIDEuOCArIGFsbG9jLnRyYW5zaXQgKiAwLjYpLCA0MCwgOTYpLFxuICAgICAgbWVudG9yc2hpcDogY2xhbXAoTWF0aC5yb3VuZChzLm5laWdoYm9yaG9vZEEubWVudG9yc2hpcCArIDIuNSArIHRheC5ncm93dGhNb2RpZmllciAqIDAuNyksIDQwLCA5NyksXG4gICAgICBtb2JpbGl0eUluZGV4OiAwLFxuICAgIH07XG4gICAgbmV4dEEubW9iaWxpdHlJbmRleCA9IGNvbXB1dGVNb2JpbGl0eShuZXh0QSk7XG5cbiAgICAvLyBDb21wb3VuZGluZyBib251cyBmcm9tIGVhcmxpZXIgaW52ZXN0bWVudHMgaW4gQ2VkYXIgQ3JlZWtcbiAgICBjb25zdCBsaXRlcmFjeUNvbXBvdW5kID0gTWF0aC5taW4oNiwgcy5jdW11bGF0aXZlSW52ZXN0ZWQubGl0ZXJhY3kgKiAxLjEpO1xuICAgIGNvbnN0IHNvY2lhbENhcGl0YWxDb21wb3VuZCA9IE1hdGgubWluKDYsIChzLmN1bXVsYXRpdmVJbnZlc3RlZC5hcHByZW50aWNlc2hpcCArIHMuY3VtdWxhdGl2ZUludmVzdGVkLmJyb2FkYmFuZCkgKiAwLjg1KTtcblxuICAgIGNvbnN0IHNjaG9vbEdhaW4gPVxuICAgICAgYWxsb2MubGl0ZXJhY3kgKiA1LjQgK1xuICAgICAgYWxsb2MuYnJvYWRiYW5kICogMi40ICtcbiAgICAgIGxpdGVyYWN5Q29tcG91bmQgKiAwLjU1IC1cbiAgICAgIChzLmluRG93bnR1cm4gPyAxLjUgOiAwKTtcblxuICAgIGNvbnN0IHRyYW5zaXRHYWluID1cbiAgICAgIGFsbG9jLnRyYW5zaXQgKiA2LjAgK1xuICAgICAgYWxsb2MuYnJvYWRiYW5kICogMS4wIC1cbiAgICAgIChzLmluRG93bnR1cm4gPyAxLjAgOiAwKTtcblxuICAgIGNvbnN0IG1lbnRvckdhaW4gPVxuICAgICAgYWxsb2MuYXBwcmVudGljZXNoaXAgKiA2LjYgK1xuICAgICAgYWxsb2MuYnJvYWRiYW5kICogMy4yICtcbiAgICAgIGFsbG9jLmxpdGVyYWN5ICogMS4yICtcbiAgICAgIHNvY2lhbENhcGl0YWxDb21wb3VuZCAqIDAuNSArXG4gICAgICB0YXguZ3Jvd3RoTW9kaWZpZXIgKiAwLjY7XG5cbiAgICBjb25zdCBuZXh0QjogTmVpZ2hib3Job29kU3RhdHMgPSB7XG4gICAgICAuLi5zLm5laWdoYm9yaG9vZEIsXG4gICAgICBzY2hvb2xGdW5kaW5nOiBjbGFtcChNYXRoLnJvdW5kKHMubmVpZ2hib3Job29kQi5zY2hvb2xGdW5kaW5nICsgc2Nob29sR2FpbiksIDE0LCA5NiksXG4gICAgICB0cmFuc2l0QWNjZXNzOiBjbGFtcChNYXRoLnJvdW5kKHMubmVpZ2hib3Job29kQi50cmFuc2l0QWNjZXNzICsgdHJhbnNpdEdhaW4pLCAxNCwgOTYpLFxuICAgICAgbWVudG9yc2hpcDogY2xhbXAoTWF0aC5yb3VuZChzLm5laWdoYm9yaG9vZEIubWVudG9yc2hpcCArIG1lbnRvckdhaW4pLCAxNCwgOTYpLFxuICAgICAgbW9iaWxpdHlJbmRleDogMCxcbiAgICB9O1xuICAgIG5leHRCLm1vYmlsaXR5SW5kZXggPSBjb21wdXRlTW9iaWxpdHkobmV4dEIpO1xuXG4gICAgcmV0dXJuIHsgbmV4dEEsIG5leHRCIH07XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZUdlbmVyYXRpb24oKToge1xuICAgIGNvbXBsZXRlZDogYm9vbGVhbjtcbiAgICB0cmlnZ2VyZWREb3dudHVybjogYm9vbGVhbjtcbiAgICBnYXBDbG9zZWREZWx0YTogbnVtYmVyO1xuICB9IHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgcmV0dXJuIHsgY29tcGxldGVkOiBmYWxzZSwgdHJpZ2dlcmVkRG93bnR1cm46IGZhbHNlLCBnYXBDbG9zZWREZWx0YTogMCB9O1xuICAgIH1cblxuICAgIGNvbnN0IHByZXZHYXAgPSB0aGlzLmdldEdhcCgpO1xuICAgIGNvbnN0IHsgbmV4dEEsIG5leHRCIH0gPSB0aGlzLmNvbXB1dGVOZXh0TmVpZ2hib3Job29kcygpO1xuXG4gICAgLy8gUmVjb3JkIGN1bXVsYXRpdmUgaW52ZXN0bWVudHNcbiAgICBmb3IgKGNvbnN0IHBpbGxhciBvZiBQT0xJQ1lfUElMTEFSUykge1xuICAgICAgdGhpcy5zdGF0ZS5jdW11bGF0aXZlSW52ZXN0ZWRbcGlsbGFyLmlkXSArPSB0aGlzLnN0YXRlLmFsbG9jYXRpb25zW3BpbGxhci5pZF07XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5uZWlnaGJvcmhvb2RBID0gbmV4dEE7XG4gICAgdGhpcy5zdGF0ZS5uZWlnaGJvcmhvb2RCID0gbmV4dEI7XG4gICAgdGhpcy5zdGF0ZS5nZW5lcmF0aW9uICs9IDE7XG5cbiAgICBjb25zdCBuZXdHYXAgPSB0aGlzLmdldEdhcCgpO1xuICAgIGNvbnN0IGdhcENsb3NlZERlbHRhID0gcHJldkdhcCAtIG5ld0dhcDtcblxuICAgIC8vIFNjb3JlIHJld2FyZHMgY2xvc2luZyB0aGUgZ2FwIEFORCByYWlzaW5nIG92ZXJhbGwgbW9iaWxpdHlcbiAgICBjb25zdCBnZW5Qb2ludHMgPSBNYXRoLm1heChcbiAgICAgIDEwLFxuICAgICAgTWF0aC5yb3VuZCgoNDYgLSBuZXdHYXApICogMTIgKyBuZXh0Qi5tb2JpbGl0eUluZGV4ICogNCArIE1hdGgubWF4KDAsIGdhcENsb3NlZERlbHRhKSAqIDE1KVxuICAgICk7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSArPSBnZW5Qb2ludHM7XG5cbiAgICBjb25zdCBpc0Rvd250dXJuR2VuID0gdGhpcy5zdGF0ZS5nZW5lcmF0aW9uID09PSBET1dOVFVSTl9FVkVOVF9HRU4zLmdlbmVyYXRpb247XG4gICAgdGhpcy5zdGF0ZS5pbkRvd250dXJuID0gaXNEb3dudHVybkdlbjtcbiAgICB0aGlzLnN0YXRlLmRvd250dXJuUmVzb2x2ZWQgPSAhaXNEb3dudHVybkdlbjtcblxuICAgIHRoaXMuc3RhdGUuaGlzdG9yeS5wdXNoKHtcbiAgICAgIGdlbmVyYXRpb246IHRoaXMuc3RhdGUuZ2VuZXJhdGlvbixcbiAgICAgIG1vYmlsaXR5QTogbmV4dEEubW9iaWxpdHlJbmRleCxcbiAgICAgIG1vYmlsaXR5QjogbmV4dEIubW9iaWxpdHlJbmRleCxcbiAgICAgIGdhcDogbmV3R2FwLFxuICAgICAgdGF4QnJhY2tldDogdGhpcy5zdGF0ZS50YXhCcmFja2V0LFxuICAgICAgZG93bnR1cm5PY2N1cnJlZDogaXNEb3dudHVybkdlbixcbiAgICB9KTtcblxuICAgIC8vIFJlc2V0IGFsbG9jYXRpb25zIGZvciB0aGUgbmV3IGdlbmVyYXRpb25cbiAgICB0aGlzLnN0YXRlLmFsbG9jYXRpb25zID0geyBsaXRlcmFjeTogMCwgdHJhbnNpdDogMCwgYnJvYWRiYW5kOiAwLCBhcHByZW50aWNlc2hpcDogMCB9O1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuZ2VuZXJhdGlvbiA+PSB0aGlzLnN0YXRlLm1heEdlbmVyYXRpb25zKSB7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnN0YXRlLmJ1ZGdldFRvdGFsID0gMDtcbiAgICAgIHRoaXMuc3RhdGUuYnVkZ2V0UmVtYWluaW5nID0gMDtcbiAgICAgIHJldHVybiB7IGNvbXBsZXRlZDogdHJ1ZSwgdHJpZ2dlcmVkRG93bnR1cm46IGZhbHNlLCBnYXBDbG9zZWREZWx0YSB9O1xuICAgIH1cblxuICAgIGNvbnN0IHRheCA9IGdldFRheENvbmZpZyh0aGlzLnN0YXRlLnRheEJyYWNrZXQpO1xuICAgIGNvbnN0IGRvd250dXJuUGVuYWx0eSA9IGlzRG93bnR1cm5HZW4gPyBET1dOVFVSTl9FVkVOVF9HRU4zLnJldmVudWVEcm9wIDogMDtcbiAgICB0aGlzLnN0YXRlLmJ1ZGdldFRvdGFsID0gTWF0aC5tYXgoXG4gICAgICA0LFxuICAgICAgQkFTRV9HRU5FUkFUSU9OX0JVREdFVCArIHRheC5yZXZlbnVlRGVsdGEgLSBkb3dudHVyblBlbmFsdHlcbiAgICApO1xuICAgIHRoaXMuc3RhdGUuYnVkZ2V0UmVtYWluaW5nID0gdGhpcy5zdGF0ZS5idWRnZXRUb3RhbDtcblxuICAgIHJldHVybiB7XG4gICAgICBjb21wbGV0ZWQ6IGZhbHNlLFxuICAgICAgdHJpZ2dlcmVkRG93bnR1cm46IGlzRG93bnR1cm5HZW4sXG4gICAgICBnYXBDbG9zZWREZWx0YSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgRE9XTlRVUk5fRVZFTlRfR0VOMyxcbiAgR0VORVJBVElPTl9TVE9SSUVTLFxuICBHTE9TU0FSWV9URVJNUyxcbiAgUE9MSUNZX1BJTExBUlMsXG4gIFRVVE9SSUFMX1NURVBTLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgQ2l2aWNTaW11bGF0aW9uLCBnZXRUYXhDb25maWcgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgUGlsbGFySWQsIFRheEJyYWNrZXRJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNvdW5kSG9va3Mge1xuICBvbkdlc3R1cmVVbmxvY2s6ICgpID0+IHZvaWQ7XG4gIHBsYXlDbGljazogKCkgPT4gdm9pZDtcbiAgcGxheUludmVzdDogKCkgPT4gdm9pZDtcbiAgcGxheUFkdmFuY2U6ICgpID0+IHZvaWQ7XG4gIHBsYXlEb3dudHVybjogKCkgPT4gdm9pZDtcbiAgcGxheU1pbGVzdG9uZTogKCkgPT4gdm9pZDtcbiAgdG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgaXNNdXRlZDogKCkgPT4gYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIENpdmljVUlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzaW06IENpdmljU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBzZng6IFNvdW5kSG9va3M7XG4gIHByaXZhdGUgb25HZW5lcmF0aW9uQW5pbWF0ZWQ6IChjZWxlYnJhdGU6IGJvb2xlYW4pID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBodWRSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb290JykhO1xuICBwcml2YXRlIHN1bW1hcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktb3ZlcmxheScpITtcblxuICBwcml2YXRlIG1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSE7XG4gIHByaXZhdGUgbW9kYWxCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1iYWRnZScpITtcbiAgcHJpdmF0ZSBtb2RhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhO1xuICBwcml2YXRlIG1vZGFsQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1ib2R5JykhO1xuICBwcml2YXRlIG1vZGFsQWN0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1hY3Rpb25zJykhO1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1iYWNrZHJvcCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcbiAgcHJpdmF0ZSB0ZXJtUG9wb3ZlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZXJtLXBvcG92ZXInKSE7XG4gIHByaXZhdGUgcG9wb3ZlclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvcG92ZXItdGl0bGUnKSE7XG4gIHByaXZhdGUgcG9wb3ZlckRlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wb3Zlci1kZXNjJykhO1xuICBwcml2YXRlIHBvcG92ZXJFeGFtcGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvcG92ZXItZXhhbXBsZScpITtcblxuICBwcml2YXRlIHBpbGxhckxpc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsYXItbGlzdCcpITtcbiAgcHJpdmF0ZSBidG5BZHZhbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZHZhbmNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1iYWRnZScpITtcbiAgcHJpdmF0ZSB0dXRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtdGl0bGUnKSE7XG4gIHByaXZhdGUgdHV0VGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtdGV4dCcpITtcbiAgcHJpdmF0ZSB0dXROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0U2tpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxJbmRleCA9IDA7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc2ltOiBDaXZpY1NpbXVsYXRpb24sXG4gICAgc2Z4OiBTb3VuZEhvb2tzLFxuICAgIG9uR2VuZXJhdGlvbkFuaW1hdGVkOiAoY2VsZWJyYXRlOiBib29sZWFuKSA9PiB2b2lkXG4gICkge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuc2Z4ID0gc2Z4O1xuICAgIHRoaXMub25HZW5lcmF0aW9uQW5pbWF0ZWQgPSBvbkdlbmVyYXRpb25BbmltYXRlZDtcbiAgICB0aGlzLmJ1aWxkR2xvc3NhcnlEcmF3ZXIoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBTdGFydCBidXR0b25cbiAgICBjb25zdCBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSE7XG4gICAgYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNmeC5vbkdlc3R1cmVVbmxvY2soKTtcbiAgICAgIHRoaXMuc2Z4LnBsYXlBZHZhbmNlKCk7XG4gICAgICB0aGlzLnN0YXJ0RnJvbVRpdGxlKHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gRG9ja2VkIGludGVyYWN0aXZlIHR1dG9yaWFsIGNvbnRyb2xzXG4gICAgdGhpcy50dXRTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zZngub25HZXN0dXJlVW5sb2NrKCk7XG4gICAgICB0aGlzLnNmeC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNmeC5vbkdlc3R1cmVVbmxvY2soKTtcbiAgICAgIHRoaXMuc2Z4LnBsYXlDbGljaygpO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxJbmRleCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnR1dG9yaWFsSW5kZXggKz0gMTtcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0ZXAoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFBsYXkgYWdhaW5cbiAgICBjb25zdCBidG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSE7XG4gICAgYnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zZngub25HZXN0dXJlVW5sb2NrKCk7XG4gICAgICB0aGlzLnNmeC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnJlc2V0KHRydWUpO1xuICAgICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMub25HZW5lcmF0aW9uQW5pbWF0ZWQoZmFsc2UpO1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBBZHZhbmNlIGdlbmVyYXRpb25cbiAgICB0aGlzLmJ0bkFkdmFuY2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNmeC5vbkdlc3R1cmVVbmxvY2soKTtcbiAgICAgIHRoaXMuaGFuZGxlQWR2YW5jZUdlbmVyYXRpb24oKTtcbiAgICB9KTtcblxuICAgIC8vIFRheCBicmFja2V0IGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRheC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZngub25HZXN0dXJlVW5sb2NrKCk7XG4gICAgICAgIGNvbnN0IHRheElkID0gYnRuLmRhdGFzZXQudGF4IGFzIFRheEJyYWNrZXRJZDtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnNldFRheEJyYWNrZXQodGF4SWQpKSB7XG4gICAgICAgICAgdGhpcy5zZngucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICAgICAgaWYgKCF0aGlzLnNpbS5zdGF0ZS5zZWVuRXhwbGFuYXRpb25zWyd0YXgtc2hpZnQnXSkge1xuICAgICAgICAgICAgdGhpcy5zaW0uc3RhdGUuc2VlbkV4cGxhbmF0aW9uc1sndGF4LXNoaWZ0J10gPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5zaG93RXhwbGFuYXRpb25Nb2RhbChcbiAgICAgICAgICAgICAgJ05ldyBTeXN0ZW0gXHUwMEI3IExvY2FsIFRheGF0aW9uJyxcbiAgICAgICAgICAgICAgJ2JhZGdlLXRlYWwnLFxuICAgICAgICAgICAgICAnSG93IFRheCBTaGlmdHMgRnVuZCBQdWJsaWMgTGFkZGVycycsXG4gICAgICAgICAgICAgIGA8cD5Zb3UgYWRqdXN0ZWQgdGhlIGxvY2FsIHRheCBicmFja2V0IHRvIDxzdHJvbmc+JHtnZXRUYXhDb25maWcodGF4SWQpLmxhYmVsfTwvc3Ryb25nPi48L3A+YCArXG4gICAgICAgICAgICAgICAgYDxwPkNpdGllcyByZWx5IG9uIHRoZWlyIDxzdHJvbmc+TG9jYWwgVGF4IEJhc2U8L3N0cm9uZz4gdG8gcGF5IGZvciBzY2hvb2xzLCBsaWJyYXJpZXMsIGJ1c2VzLCBhbmQgYnJvYWRiYW5kLiBSYWlzaW5nIHRheGVzIGdpdmVzIHlvdSBtb3JlIHJldmVudWUgdG8gaW52ZXN0IGluIENlZGFyIENyZWVrIHJpZ2h0IGF3YXksIHdoaWxlIGxvd2VyIHRheGVzIGxlYXZlIG1vcmUgbW9uZXkgaW4gcHJpdmF0ZSBidXNpbmVzc2VzXHUyMDE0Y3JlYXRpbmcgYSByZWFsIGNpdmljIHRyYWRlLW9mZiE8L3A+YCxcbiAgICAgICAgICAgICAgJ1dhdGNoIHRoZSBkYXNoZWQgcHJvamVjdGlvbiBsaW5lIG9uIHRoZSBjaGFydCB0byBzZWUgaG93IHlvdXIgZXh0cmEgYnVkZ2V0IGFmZmVjdHMgbmV4dCBnZW5lcmF0aW9uXHUyMDE5cyBtb2JpbGl0eS4nXG4gICAgICAgICAgICApO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBNdXRlIHRvZ2dsZVxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2Z4Lm9uR2VzdHVyZVVubG9jaygpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNmeC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU291bmQgT24nO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvc3NhcnkgZHJhd2VyIG9wZW4vY2xvc2VcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zZngub25HZXN0dXJlVW5sb2NrKCk7XG4gICAgICB0aGlzLnNmeC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWdsb3NzYXJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zZngucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmdsb3NzYXJ5QmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgdGhpcy5nbG9zc2FyeUJhY2tkcm9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5nbG9zc2FyeUJhY2tkcm9wKSB7XG4gICAgICAgIHRoaXMuZ2xvc3NhcnlCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIElubGluZSBnbG9zc2FyeSB0ZXJtIGxpbmtzIChkZWxlZ2F0ZWQpXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQ7XG4gICAgICBjb25zdCB0ZXJtQnRuID0gdGFyZ2V0LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCcudGVybS1saW5rJyk7XG4gICAgICBpZiAodGVybUJ0biAmJiB0ZXJtQnRuLmRhdGFzZXQudGVybSkge1xuICAgICAgICB0aGlzLnNmeC5vbkdlc3R1cmVVbmxvY2soKTtcbiAgICAgICAgdGhpcy5zZngucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMub3BlblRlcm1Qb3BvdmVyKHRlcm1CdG4uZGF0YXNldC50ZXJtLCB0ZXJtQnRuKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCF0YXJnZXQuY2xvc2VzdCgnI3Rlcm0tcG9wb3ZlcicpKSB7XG4gICAgICAgIHRoaXMudGVybVBvcG92ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wb3Zlci1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudGVybVBvcG92ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgZm9yIGFjY2Vzc2liaWxpdHkgJiBxdWljayBwbGFubmluZ1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy50ZXJtUG9wb3Zlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5nbG9zc2FyeUJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmICghdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybjtcblxuICAgICAgY29uc3Qga2V5TWFwOiBSZWNvcmQ8c3RyaW5nLCBQaWxsYXJJZD4gPSB7XG4gICAgICAgICcxJzogJ2xpdGVyYWN5JyxcbiAgICAgICAgJzInOiAndHJhbnNpdCcsXG4gICAgICAgICczJzogJ2Jyb2FkYmFuZCcsXG4gICAgICAgICc0JzogJ2FwcHJlbnRpY2VzaGlwJyxcbiAgICAgICAgQXJyb3dSaWdodDogJ2xpdGVyYWN5JyxcbiAgICAgICAgQXJyb3dVcDogJ3RyYW5zaXQnLFxuICAgICAgICBkOiAnbGl0ZXJhY3knLFxuICAgICAgICB3OiAndHJhbnNpdCcsXG4gICAgICB9O1xuICAgICAgY29uc3QgcGlsbGFyID0ga2V5TWFwW2Uua2V5XTtcbiAgICAgIGlmIChwaWxsYXIpIHtcbiAgICAgICAgdGhpcy5zZngub25HZXN0dXJlVW5sb2NrKCk7XG4gICAgICAgIGlmICh0aGlzLnNpbS5hZGp1c3RQaWxsYXIocGlsbGFyLCAxKSkge1xuICAgICAgICAgIHRoaXMuc2Z4LnBsYXlJbnZlc3QoKTtcbiAgICAgICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdhJykge1xuICAgICAgICB0aGlzLnNmeC5vbkdlc3R1cmVVbmxvY2soKTtcbiAgICAgICAgaWYgKHRoaXMuc2ltLmFkanVzdFBpbGxhcignbGl0ZXJhY3knLCAtMSkpIHtcbiAgICAgICAgICB0aGlzLnNmeC5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJyAnICYmIGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgPT09IGRvY3VtZW50LmJvZHkpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNmeC5vbkdlc3R1cmVVbmxvY2soKTtcbiAgICAgICAgaWYgKHRoaXMuc2ltLmFkanVzdFBpbGxhcignYnJvYWRiYW5kJywgMSkpIHtcbiAgICAgICAgICB0aGlzLnNmeC5wbGF5SW52ZXN0KCk7XG4gICAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEZyb21UaXRsZShzaG93VHV0b3JpYWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5zdGFydCgpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMub25HZW5lcmF0aW9uQW5pbWF0ZWQoZmFsc2UpO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuXG4gICAgaWYgKHNob3dUdXRvcmlhbCAmJiAhdGhpcy5zaW0uc3RhdGUuc2VlbkV4cGxhbmF0aW9uc1sndHV0b3JpYWwnXSkge1xuICAgICAgdGhpcy5zaW0uc3RhdGUuc2VlbkV4cGxhbmF0aW9uc1sndHV0b3JpYWwnXSA9IHRydWU7XG4gICAgICB0aGlzLnR1dG9yaWFsSW5kZXggPSAwO1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0ZXAoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsU3RlcCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbEluZGV4XTtcbiAgICBpZiAoIXN0ZXApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc2hvcnRTdGVwcyA9IFtcbiAgICAgICdNYXlhICYgTGVvIGJvdGggc3RhcnQgd2l0aCA5MiBUYWxlbnQsIHlldCBiZWdpbiA0NiBwdHMgYXBhcnQgZHVlIHRvIG5laWdoYm9yaG9vZCBmdW5kaW5nLiBJbnZlc3QgeW91ciAkMTJNIGJ1ZGdldCBvbiB0aGUgcmlnaHQhJyxcbiAgICAgICdUYXAgKyAvIFx1MjIxMiBvbiBMaXRlcmFjeSwgVHJhbnNpdCwgb3IgQnJvYWRiYW5kIGFuZCB3YXRjaCB0aGUgZGFzaGVkIHByb2plY3Rpb24gbGluZSByaXNlIG9uIHRoZSBNb2JpbGl0eSBDdXJ2ZSBjaGFydC4nLFxuICAgICAgJ0FkanVzdCB0aGUgTG9jYWwgVGF4IEJyYWNrZXQgdG8gcmFpc2UgZXh0cmEgcmV2ZW51ZSwgd2F0Y2ggZm9yIEdlbiAzIGRvd250dXJucywgYW5kIHRhcCBTaW11bGF0ZSBHZW5lcmF0aW9uIHdoZW4gcmVhZHkhJyxcbiAgICBdO1xuXG4gICAgdGhpcy50dXRCYWRnZS50ZXh0Q29udGVudCA9IGBHdWlkZSAke3RoaXMudHV0b3JpYWxJbmRleCArIDF9IC8gJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLnR1dFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnR1dFRleHQudGV4dENvbnRlbnQgPSBzaG9ydFN0ZXBzW3RoaXMudHV0b3JpYWxJbmRleF0gPz8gc3RlcC5jYWxsb3V0O1xuICAgIHRoaXMudHV0TmV4dC50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnR1dG9yaWFsSW5kZXggPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEgPyAnRG9uZSBcdTI3MTMnIDogJ05leHQgXHUyMTkyJztcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZUFkdmFuY2VHZW5lcmF0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlc3VsdCA9IHRoaXMuc2ltLmFkdmFuY2VHZW5lcmF0aW9uKCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG5cbiAgICBpZiAocmVzdWx0LmNvbXBsZXRlZCkge1xuICAgICAgdGhpcy5zZngucGxheU1pbGVzdG9uZSgpO1xuICAgICAgdGhpcy5vbkdlbmVyYXRpb25BbmltYXRlZCh0cnVlKTtcbiAgICAgIHRoaXMuc2hvd1N1bW1hcnlTY3JlZW4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAocmVzdWx0LnRyaWdnZXJlZERvd250dXJuKSB7XG4gICAgICB0aGlzLnNmeC5wbGF5RG93bnR1cm4oKTtcbiAgICAgIHRoaXMub25HZW5lcmF0aW9uQW5pbWF0ZWQoZmFsc2UpO1xuICAgICAgdGhpcy5zaG93RG93bnR1cm5Nb2RhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGJpZ1Byb2dyZXNzID0gcmVzdWx0LmdhcENsb3NlZERlbHRhID49IDY7XG4gICAgaWYgKGJpZ1Byb2dyZXNzKSB7XG4gICAgICB0aGlzLnNmeC5wbGF5TWlsZXN0b25lKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2Z4LnBsYXlBZHZhbmNlKCk7XG4gICAgfVxuICAgIHRoaXMub25HZW5lcmF0aW9uQW5pbWF0ZWQoYmlnUHJvZ3Jlc3MpO1xuXG4gICAgLy8gQXV0b21hdGVkIEdlbiAyIGV4cGxhbmF0aW9uIGZvciBBcHByZW50aWNlc2hpcCBCcmlkZ2VzICYgU29jaWFsIENhcGl0YWxcbiAgICBpZiAoXG4gICAgICB0aGlzLnNpbS5zdGF0ZS5nZW5lcmF0aW9uID09PSAyICYmXG4gICAgICAhdGhpcy5zaW0uc3RhdGUuc2VlbkV4cGxhbmF0aW9uc1snYXBwcmVudGljZXNoaXBzJ11cbiAgICApIHtcbiAgICAgIHRoaXMuc2ltLnN0YXRlLnNlZW5FeHBsYW5hdGlvbnNbJ2FwcHJlbnRpY2VzaGlwcyddID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2hvd0V4cGxhbmF0aW9uTW9kYWwoXG4gICAgICAgICdVbmxvY2tlZCBcdTAwQjcgR2VuZXJhdGlvbiAyJyxcbiAgICAgICAgJ2JhZGdlLXRlYWwnLFxuICAgICAgICAnQXBwcmVudGljZXNoaXAgQnJpZGdlcyAmIFNvY2lhbCBDYXBpdGFsJyxcbiAgICAgICAgJzxwPjxzdHJvbmc+QXBwcmVudGljZXNoaXAgQnJpZGdlczwvc3Ryb25nPiBhcmUgbm93IHVubG9ja2VkIGluIHlvdXIgUG9saWN5IFBhbmVsITwvcD4nICtcbiAgICAgICAgICAnPHA+U29jaW9sb2dpc3RzIGNhbGwgaGVscGZ1bCBuZXR3b3JrcyBvZiBtZW50b3JzLCB0ZWFjaGVycywgYW5kIGNhcmVlciBjb250YWN0cyA8c3Ryb25nPlNvY2lhbCBDYXBpdGFsPC9zdHJvbmc+LiBFdmVuIHRoZSBicmlnaHRlc3Qgc3R1ZGVudCBiZW5lZml0cyBmcm9tIHNvbWVvbmUgd2hvIGNhbiByZXZpZXcgYSByXHUwMEU5c3VtXHUwMEU5IG9yIG9wZW4gYSBkb29yIHRvIGFuIGludGVybnNoaXAuPC9wPicsXG4gICAgICAgICdUcnkgaW52ZXN0aW5nIGluIEFwcHJlbnRpY2VzaGlwIEJyaWRnZXMgYWxvbmdzaWRlIExpdGVyYWN5IG9yIFRyYW5zaXQgdG8gcmFwaWRseSBib29zdCBDZWRhciBDcmVla1x1MjAxOXMgbWVudG9yc2hpcCBzY29yZSEnXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0Rvd250dXJuTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgZXYgPSBET1dOVFVSTl9FVkVOVF9HRU4zO1xuICAgIHRoaXMubW9kYWxCYWRnZS5jbGFzc05hbWUgPSAnbW9kYWwtYmFkZ2UgYmFkZ2UtZG93bnR1cm4nO1xuICAgIHRoaXMubW9kYWxCYWRnZS50ZXh0Q29udGVudCA9IGV2LmJhZGdlO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGV2LnRpdGxlO1xuICAgIHRoaXMubW9kYWxCb2R5LmlubmVySFRNTCA9XG4gICAgICBgPHA+JHtldi5kZXNjcmlwdGlvbn08L3A+YCArXG4gICAgICBgPGRpdiBjbGFzcz1cIm1vZGFsLWNhbGxvdXRcIj48c3Ryb25nPlJlYWwtV29ybGQgQ2l2aWMgQ29udGV4dDo8L3N0cm9uZz4gRHVyaW5nIHJlY2Vzc2lvbnMsIGNpdGllcyBsb3NlIHByb3BlcnR5IGFuZCBzYWxlcyB0YXggcmV2ZW51ZSByaWdodCB3aGVuIGZhbWlsaWVzIG5lZWQgcHVibGljIHNjaG9vbHMgYW5kIHRyYW5zaXQgbW9zdC4gQ2hvb3NlIHlvdXIgcG9saWN5IHJlc3BvbnNlIGNhcmVmdWxseTo8L2Rpdj5gO1xuXG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjaG9pY2Ugb2YgZXYuY2hvaWNlcykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj4ke2Nob2ljZS50aXRsZX08L3NwYW4+PHNwYW4gY2xhc3M9XCJjaG9pY2UtZWZmZWN0XCI+JHtjaG9pY2UuZWZmZWN0U3VtbWFyeX08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZngucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc2ltLmFwcGx5RG93bnR1cm5DaG9pY2UoY2hvaWNlKTtcbiAgICAgICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICAgICAgdGhpcy5zaG93RXhwbGFuYXRpb25Nb2RhbChcbiAgICAgICAgICAnUG9saWN5IEltcGFjdCBcdTAwQjcgR2VuZXJhdGlvbiAzJyxcbiAgICAgICAgICAnYmFkZ2UtdGVhbCcsXG4gICAgICAgICAgJ0NpdmljIFRyYWRlLU9mZiBSZWNvcmRlZCcsXG4gICAgICAgICAgYDxwPiR7Y2hvaWNlLmNpdmljTGVzc29ufTwvcD5gLFxuICAgICAgICAgICdOb3cgYWxsb2NhdGUgeW91ciByZW1haW5pbmcgR2VuZXJhdGlvbiAzIGJ1ZGdldCB0byBrZWVwIENlZGFyIENyZWVrIG1vdmluZyBmb3J3YXJkLidcbiAgICAgICAgKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5tb2RhbEFjdGlvbnMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dFeHBsYW5hdGlvbk1vZGFsKFxuICAgIGJhZGdlOiBzdHJpbmcsXG4gICAgYmFkZ2VDbGFzczogc3RyaW5nLFxuICAgIHRpdGxlOiBzdHJpbmcsXG4gICAgYm9keUh0bWw6IHN0cmluZyxcbiAgICBjYWxsb3V0OiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEJhZGdlLmNsYXNzTmFtZSA9IGBtb2RhbC1iYWRnZSAke2JhZGdlQ2xhc3N9YDtcbiAgICB0aGlzLm1vZGFsQmFkZ2UudGV4dENvbnRlbnQgPSBiYWRnZTtcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSB0aXRsZTtcbiAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSBgJHtib2R5SHRtbH08ZGl2IGNsYXNzPVwibW9kYWwtY2FsbG91dFwiPiR7Y2FsbG91dH08L2Rpdj5gO1xuICAgIHRoaXMubW9kYWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3Qgb2tCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBva0J0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgb2tCdG4uY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICBva0J0bi50ZXh0Q29udGVudCA9ICdHb3QgSXQnO1xuICAgIG9rQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zZngucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbEFjdGlvbnMuYXBwZW5kQ2hpbGQob2tCdG4pO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N1bW1hcnlTY3JlZW4oKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGNvbnN0IHN0YXJ0R2FwID0gcy5oaXN0b3J5WzBdPy5nYXAgPz8gNDY7XG4gICAgY29uc3QgZW5kR2FwID0gdGhpcy5zaW0uZ2V0R2FwKCk7XG4gICAgY29uc3QgY2xvc2VkQnkgPSBzdGFydEdhcCAtIGVuZEdhcDtcblxuICAgIGxldCBncmFkZSA9ICdCJztcbiAgICBsZXQgaGVhZGxpbmUgPSAnTWVhbmluZ2Z1bCBQcm9ncmVzcyBBY3Jvc3MgR2VuZXJhdGlvbnMnO1xuICAgIGlmIChlbmRHYXAgPD0gMTApIHtcbiAgICAgIGdyYWRlID0gJ0ErJztcbiAgICAgIGhlYWRsaW5lID0gJ0VxdWl0YWJsZSBPcHBvcnR1bml0eSBMYWRkZXIgQWNoaWV2ZWQhJztcbiAgICB9IGVsc2UgaWYgKGVuZEdhcCA8PSAxOCkge1xuICAgICAgZ3JhZGUgPSAnQSc7XG4gICAgICBoZWFkbGluZSA9ICdNYWpvciBPcHBvcnR1bml0eSBHYXAgTmFycm93ZWQhJztcbiAgICB9IGVsc2UgaWYgKGVuZEdhcCA8PSAyOCkge1xuICAgICAgZ3JhZGUgPSAnQisnO1xuICAgICAgaGVhZGxpbmUgPSAnU3RlYWR5IEdhaW5zLCBTdHJ1Y3R1cmFsIEdhcHMgUmVtYWluJztcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZGUgPSAnQysnO1xuICAgICAgaGVhZGxpbmUgPSAnUGVyc2lzdGVudCBOZWlnaGJvcmhvb2QgU3RyYXRpZmljYXRpb24nO1xuICAgIH1cblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWJhZGdlJykhLnRleHRDb250ZW50ID0gYDUtR2VuZXJhdGlvbiBDaXZpYyBSZXBvcnQgXHUwMEI3IEdyYWRlICR7Z3JhZGV9YDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1oZWFkaW5nJykhLnRleHRDb250ZW50ID0gaGVhZGxpbmU7XG5cbiAgICBjb25zdCB0b3BQaWxsYXIgPSBQT0xJQ1lfUElMTEFSUy5zbGljZSgpLnNvcnQoXG4gICAgICAoYSwgYikgPT4gcy5jdW11bGF0aXZlSW52ZXN0ZWRbYi5pZF0gLSBzLmN1bXVsYXRpdmVJbnZlc3RlZFthLmlkXVxuICAgIClbMF07XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1jb250ZW50JykhLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWdyaWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtdmFsIG1vbm9cIj4ke3N0YXJ0R2FwfSBcdTIxOTIgJHtlbmRHYXB9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdC1sYmxcIj5PcHBvcnR1bml0eSBHYXAgKCR7Y2xvc2VkQnkgPj0gMCA/IGBcdTIyMTIke2Nsb3NlZEJ5fWAgOiBgKyR7TWF0aC5hYnMoY2xvc2VkQnkpfWB9IHB0cyk8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0LXZhbCBtb25vXCI+JHtzLm5laWdoYm9yaG9vZEIubW9iaWxpdHlJbmRleH0gLyA5ODwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtbGJsXCI+Q2VkYXIgQ3JlZWsgR2VuIDUgTW9iaWxpdHk8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0LXZhbCBtb25vXCI+JHtzLnNjb3JlfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtbGJsXCI+Q2l2aWMgRXF1aXR5IFNjb3JlPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS10YWtlYXdheXNcIj5cbiAgICAgICAgPHN0cm9uZz5SZWFsLVdvcmxkIENpdmljIFRha2Vhd2F5czo8L3N0cm9uZz5cbiAgICAgICAgPHVsPlxuICAgICAgICAgIDxsaT48c3Ryb25nPkVxdWFsIFRhbGVudCwgRGlmZmVyZW50IExhZGRlcnM6PC9zdHJvbmc+IEJvdGggTWF5YVx1MjAxOXMgYW5kIExlb1x1MjAxOXMgZmFtaWxpZXMgc3RhcnRlZCBhdCA5MiBUYWxlbnQuIFB1YmxpYyBpbnZlc3RtZW50cyBpbiBzY2hvb2xzLCB0cmFuc2l0LCBicm9hZGJhbmQsIGFuZCBtZW50b3JzIGRldGVybWluZWQgaG93IGZhciB0aGF0IHRhbGVudCBjb3VsZCBjbGltYi48L2xpPlxuICAgICAgICAgIDxsaT48c3Ryb25nPllvdXIgU3Ryb25nZXN0IEludmVzdG1lbnQ6PC9zdHJvbmc+ICR7dG9wUGlsbGFyLmljb259IDxzdHJvbmc+JHt0b3BQaWxsYXIubmFtZX08L3N0cm9uZz4gKCR7cy5jdW11bGF0aXZlSW52ZXN0ZWRbdG9wUGlsbGFyLmlkXX0gdW5pdHMgZnVuZGVkKSBcdTIwMTQgJHt0b3BQaWxsYXIucmVhbFdvcmxkTm90ZX08L2xpPlxuICAgICAgICAgIDxsaT48c3Ryb25nPk5hdmlnYXRpbmcgRG93bnR1cm5zOjwvc3Ryb25nPiAke3MubGFzdERlY2lzaW9uTm90ZSB8fCAnQmFsYW5jZWQgcHVibGljIHJldmVudWUgaGVscGVkIGtlZXAgY2xhc3Nyb29tcyBvcGVuIGFjcm9zcyBlY29ub21pYyBjeWNsZXMuJ308L2xpPlxuICAgICAgICA8L3VsPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkR2xvc3NhcnlEcmF3ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gT2JqZWN0LnZhbHVlcyhHTE9TU0FSWV9URVJNUylcbiAgICAgIC5tYXAoXG4gICAgICAgICh0KSA9PiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke3QudGVybX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHt0LmRlZmluaXRpb259PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWV4XCI+JHt0LmV4YW1wbGV9PC9kaXY+XG4gICAgICAgIDwvZGl2PmBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblRlcm1Qb3BvdmVyKHRlcm1JZDogc3RyaW5nLCBhbmNob3I6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgY29uc3QgdGVybSA9IEdMT1NTQVJZX1RFUk1TW3Rlcm1JZF07XG4gICAgaWYgKCF0ZXJtKSByZXR1cm47XG5cbiAgICB0aGlzLnBvcG92ZXJUaXRsZS50ZXh0Q29udGVudCA9IHRlcm0udGVybTtcbiAgICB0aGlzLnBvcG92ZXJEZXNjLnRleHRDb250ZW50ID0gdGVybS5kZWZpbml0aW9uO1xuICAgIHRoaXMucG9wb3ZlckV4YW1wbGUudGV4dENvbnRlbnQgPSB0ZXJtLmV4YW1wbGU7XG5cbiAgICB0aGlzLnRlcm1Qb3BvdmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHJlY3QgPSBhbmNob3IuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcG9wUmVjdCA9IHRoaXMudGVybVBvcG92ZXIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgbGVmdCA9IE1hdGgubWF4KFxuICAgICAgMTIsXG4gICAgICBNYXRoLm1pbih3aW5kb3cuaW5uZXJXaWR0aCAtIHBvcFJlY3Qud2lkdGggLSAxMiwgcmVjdC5sZWZ0KVxuICAgICk7XG4gICAgY29uc3QgdG9wID1cbiAgICAgIHJlY3QuYm90dG9tICsgcG9wUmVjdC5oZWlnaHQgKyAxMiA8IHdpbmRvdy5pbm5lckhlaWdodFxuICAgICAgICA/IHJlY3QuYm90dG9tICsgOFxuICAgICAgICA6IE1hdGgubWF4KDEyLCByZWN0LnRvcCAtIHBvcFJlY3QuaGVpZ2h0IC0gOCk7XG5cbiAgICB0aGlzLnRlcm1Qb3BvdmVyLnN0eWxlLmxlZnQgPSBgJHtsZWZ0fXB4YDtcbiAgICB0aGlzLnRlcm1Qb3BvdmVyLnN0eWxlLnRvcCA9IGAke3RvcH1weGA7XG4gIH1cblxuICBwdWJsaWMgc3luY0FsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgZ2FwID0gdGhpcy5zaW0uZ2V0R2FwKCk7XG4gICAgY29uc3QgdGF4ID0gZ2V0VGF4Q29uZmlnKHMudGF4QnJhY2tldCk7XG5cbiAgICAvLyBUb3AgSFVEXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1nZW4tcGlsbCcpIS50ZXh0Q29udGVudCA9IGBHZW4gJHtzLmdlbmVyYXRpb259IC8gJHtzLm1heEdlbmVyYXRpb25zfWA7XG4gICAgY29uc3QgZWNvblBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVjb25vbXktcGlsbCcpITtcbiAgICBpZiAocy5pbkRvd250dXJuKSB7XG4gICAgICBlY29uUGlsbC50ZXh0Q29udGVudCA9ICdFY29ub21pYyBEb3dudHVybic7XG4gICAgICBlY29uUGlsbC5jbGFzc05hbWUgPSAncGlsbCBwaWxsLXdhcm4nO1xuICAgIH0gZWxzZSB7XG4gICAgICBlY29uUGlsbC50ZXh0Q29udGVudCA9ICdTdGVhZHkgRWNvbm9teSc7XG4gICAgICBlY29uUGlsbC5jbGFzc05hbWUgPSAncGlsbCBwaWxsLWdvb2QnO1xuICAgIH1cblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYnVkZ2V0JykhLnRleHRDb250ZW50ID0gYCQke3MuYnVkZ2V0UmVtYWluaW5nfU1gO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lbC1idWRnZXQtcGlsbCcpIS50ZXh0Q29udGVudCA9IGAkJHtzLmJ1ZGdldFJlbWFpbmluZ31NIGxlZnRgO1xuXG4gICAgY29uc3QgZ2FwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWdhcCcpITtcbiAgICBnYXBFbC50ZXh0Q29udGVudCA9IGAke2dhcH0gcHRzYDtcbiAgICBnYXBFbC5jbGFzc05hbWUgPSBgbWV0cmljLXZhbHVlIG1vbm8gJHtcbiAgICAgIGdhcCA8PSAxOCA/ICdnYXAtZ29vZCcgOiBnYXAgPD0gMzIgPyAnZ2FwLW1pZCcgOiAnZ2FwLXdhcm4nXG4gICAgfWA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRheCcpIS50ZXh0Q29udGVudCA9IGAke3RheC5yYXRlUGVyY2VudH0lYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGF4LXJldmVudWUtbm90ZScpIS50ZXh0Q29udGVudCA9IGAke3RheC5sYWJlbC5zcGxpdCgnICcpWzBdfSBcdTAwQjcgJHtcbiAgICAgIHRheC5yZXZlbnVlRGVsdGEgPj0gMCA/IGArJCR7dGF4LnJldmVudWVEZWx0YX1NYCA6IGAtJCR7TWF0aC5hYnModGF4LnJldmVudWVEZWx0YSl9TWBcbiAgICB9YDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGF4LXRyYWRlb2ZmLWNvcHknKSEudGV4dENvbnRlbnQgPSB0YXgudHJhZGVvZmZUZXh0O1xuXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50YXgtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQudGF4ID09PSBzLnRheEJyYWNrZXQpO1xuICAgIH0pO1xuXG4gICAgLy8gTmVpZ2hib3Job29kIGNhcmRzXG4gICAgdGhpcy5zeW5jTmVpZ2hib3Job29kQ2FyZCgnYScsIHMubmVpZ2hib3Job29kQS5tb2JpbGl0eUluZGV4LCBzLm5laWdoYm9yaG9vZEEuc2Nob29sRnVuZGluZywgcy5uZWlnaGJvcmhvb2RBLnRyYW5zaXRBY2Nlc3MsIHMubmVpZ2hib3Job29kQS5tZW50b3JzaGlwKTtcbiAgICB0aGlzLnN5bmNOZWlnaGJvcmhvb2RDYXJkKCdiJywgcy5uZWlnaGJvcmhvb2RCLm1vYmlsaXR5SW5kZXgsIHMubmVpZ2hib3Job29kQi5zY2hvb2xGdW5kaW5nLCBzLm5laWdoYm9yaG9vZEIudHJhbnNpdEFjY2Vzcywgcy5uZWlnaGJvcmhvb2RCLm1lbnRvcnNoaXApO1xuXG4gICAgY29uc3Qgc3RvcmllcyA9IEdFTkVSQVRJT05fU1RPUklFU1tzLmdlbmVyYXRpb25dID8/IEdFTkVSQVRJT05fU1RPUklFU1sxXTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RvcnktYScpIS50ZXh0Q29udGVudCA9IHN0b3JpZXMuYTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RvcnktYicpIS50ZXh0Q29udGVudCA9XG4gICAgICBzLm5laWdoYm9yaG9vZEIubW9iaWxpdHlJbmRleCA+PSA1MCB8fCBzLmJ1ZGdldFJlbWFpbmluZyA8IHMuYnVkZ2V0VG90YWxcbiAgICAgICAgPyBzdG9yaWVzLmJIaWdoXG4gICAgICAgIDogc3Rvcmllcy5iTG93O1xuXG4gICAgLy8gUG9saWN5IFBpbGxhcnNcbiAgICB0aGlzLnJlbmRlclBpbGxhcnMoKTtcblxuICAgIC8vIEFkdmFuY2UgQ1RBXG4gICAgaWYgKHMuZ2VuZXJhdGlvbiA+PSBzLm1heEdlbmVyYXRpb25zKSB7XG4gICAgICB0aGlzLmJ0bkFkdmFuY2UudGV4dENvbnRlbnQgPSAnVmlldyBGaW5hbCBSZXBvcnQnO1xuICAgICAgdGhpcy5idG5BZHZhbmNlLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKHMuZ2VuZXJhdGlvbiA9PT0gcy5tYXhHZW5lcmF0aW9ucyAtIDEpIHtcbiAgICAgIHRoaXMuYnRuQWR2YW5jZS50ZXh0Q29udGVudCA9ICdTaW11bGF0ZSBGaW5hbCBHZW5lcmF0aW9uIFx1MjE5Mic7XG4gICAgICB0aGlzLmJ0bkFkdmFuY2UuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5BZHZhbmNlLnRleHRDb250ZW50ID0gYFNpbXVsYXRlIEdlbmVyYXRpb24gJHtzLmdlbmVyYXRpb24gKyAxfSBcdTIxOTJgO1xuICAgICAgdGhpcy5idG5BZHZhbmNlLmRpc2FibGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTmVpZ2hib3Job29kQ2FyZChcbiAgICBrZXk6ICdhJyB8ICdiJyxcbiAgICBzY29yZTogbnVtYmVyLFxuICAgIHNjaG9vbDogbnVtYmVyLFxuICAgIHRyYW5zaXQ6IG51bWJlcixcbiAgICBtZW50b3I6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgc2NvcmUtJHtrZXl9YCkhLnRleHRDb250ZW50ID0gYCR7c2NvcmV9YDtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYGJhci0ke2tleX0tc2Nob29sYCkgYXMgSFRNTEVsZW1lbnQpLnN0eWxlLndpZHRoID0gYCR7c2Nob29sfSVgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGB2YWwtJHtrZXl9LXNjaG9vbGApIS50ZXh0Q29udGVudCA9IGAke3NjaG9vbH1gO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgYmFyLSR7a2V5fS10cmFuc2l0YCkgYXMgSFRNTEVsZW1lbnQpLnN0eWxlLndpZHRoID0gYCR7dHJhbnNpdH0lYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgdmFsLSR7a2V5fS10cmFuc2l0YCkhLnRleHRDb250ZW50ID0gYCR7dHJhbnNpdH1gO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgYmFyLSR7a2V5fS1tZW50b3JgKSBhcyBIVE1MRWxlbWVudCkuc3R5bGUud2lkdGggPSBgJHttZW50b3J9JWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYHZhbC0ke2tleX0tbWVudG9yYCkhLnRleHRDb250ZW50ID0gYCR7bWVudG9yfWA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBpbGxhcnMoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIHRoaXMucGlsbGFyTGlzdEVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIFBPTElDWV9QSUxMQVJTKSB7XG4gICAgICBjb25zdCBsb2NrZWQgPSBzLmdlbmVyYXRpb24gPCBwLnVubG9ja0dlbjtcbiAgICAgIGNvbnN0IGx2bCA9IHMuYWxsb2NhdGlvbnNbcC5pZF07XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBwaWxsYXItY2FyZCR7bG9ja2VkID8gJyBsb2NrZWQnIDogJyd9JHtsdmwgPiAwID8gJyBpbnZlc3RlZCcgOiAnJ31gO1xuXG4gICAgICBjb25zdCBwaXBzSHRtbCA9IEFycmF5LmZyb20oeyBsZW5ndGg6IHAubWF4TGV2ZWxQZXJHZW4gfSwgKF8sIGkpID0+XG4gICAgICAgIGA8c3BhbiBjbGFzcz1cInBpcCR7aSA8IGx2bCA/ICcgZmlsbGVkJyA6ICcnfVwiPjwvc3Bhbj5gXG4gICAgICApLmpvaW4oJycpO1xuXG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci10b3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLW5hbWUtd3JhcFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsYXItaWNvblwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPiR7cC5pY29ufTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbGFyLW5hbWVcIj4ke3AubmFtZX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsYXItY29zdCBtb25vXCI+JHtsb2NrZWQgPyBgR2VuICR7cC51bmxvY2tHZW59YCA6IGAkJHtwLmNvc3RQZXJMZXZlbH1NIC8gc3RlcGB9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJwaWxsYXItZGVzY1wiPiR7cC5zaG9ydERlc2N9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLWNvbnRyb2xzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1waXBzXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+JHtwaXBzSHRtbH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLWJ0bnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGVwLWJ0blwiIGRhdGEtcGlsbGFyPVwiJHtwLmlkfVwiIGRhdGEtZGVsdGE9XCItMVwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiRGVjcmVhc2UgJHtwLm5hbWV9XCIgJHshdGhpcy5zaW0uY2FuQWRqdXN0UGlsbGFyKHAuaWQsIC0xKSA/ICdkaXNhYmxlZCcgOiAnJ30+XHUyMjEyPC9idXR0b24+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0ZXAtdmFsIG1vbm9cIj4kJHtsdmwgKiBwLmNvc3RQZXJMZXZlbH1NPC9zcGFuPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0ZXAtYnRuXCIgZGF0YS1waWxsYXI9XCIke3AuaWR9XCIgZGF0YS1kZWx0YT1cIjFcIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIkluY3JlYXNlICR7cC5uYW1lfVwiICR7IXRoaXMuc2ltLmNhbkFkanVzdFBpbGxhcihwLmlkLCAxKSA/ICdkaXNhYmxlZCcgOiAnJ30+KzwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNhcmQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zdGVwLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zZngub25HZXN0dXJlVW5sb2NrKCk7XG4gICAgICAgICAgY29uc3QgcGlkID0gYnRuLmRhdGFzZXQucGlsbGFyIGFzIFBpbGxhcklkO1xuICAgICAgICAgIGNvbnN0IGRlbHRhID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmRlbHRhKTtcbiAgICAgICAgICBpZiAodGhpcy5zaW0uYWRqdXN0UGlsbGFyKHBpZCwgZGVsdGEpKSB7XG4gICAgICAgICAgICBpZiAoZGVsdGEgPiAwKSB0aGlzLnNmeC5wbGF5SW52ZXN0KCk7XG4gICAgICAgICAgICBlbHNlIHRoaXMuc2Z4LnBsYXlDbGljaygpO1xuICAgICAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnBpbGxhckxpc3RFbC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgTW9iaWxpdHlDaGFydFJlbmRlcmVyIH0gZnJvbSAnLi9jaGFydFJlbmRlcmVyJztcbmltcG9ydCB7IENpdmljU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBDaXZpY1VJQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBPRkwgZm9udHMgc28gQ2FudmFzIGxhYmVscyByZW5kZXIgY3Jpc3BseVxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDYwMCkpLFxuICAgICAgXSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGdyYWNlZnVsbHkgd2l0aCBmYWxsYmFjayBmb250cyBpZiBuZWVkZWRcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgIG11dGVTdG9yYWdlS2V5OiAnbGFkZGVyX29mX29wcG9ydHVuaXR5X211dGVkJyxcbiAgfSk7XG5cbiAgbGV0IGF1ZGlvTG9hZGVkID0gZmFsc2U7XG4gIGxldCBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3QgZW5zdXJlQXVkaW9TdGFydGVkID0gKCk6IHZvaWQgPT4ge1xuICAgIGF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghYXVkaW9Mb2FkZWQpIHtcbiAgICAgIGF1ZGlvTG9hZGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgYXVkaW9cbiAgICAgICAgLmxvYWQoe1xuICAgICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2l2aWMubXAzJyxcbiAgICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgICAgICBpbnZlc3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2ludmVzdC53YXYnLFxuICAgICAgICAgIGFkdmFuY2U6ICdhc3NldHMvYXVkaW8vc2Z4X2FkdmFuY2Uud2F2JyxcbiAgICAgICAgICBkb3dudHVybjogJ2Fzc2V0cy9hdWRpby9zZnhfZG93bnR1cm4ud2F2JyxcbiAgICAgICAgICBtaWxlc3RvbmU6ICdhc3NldHMvYXVkaW8vc2Z4X21pbGVzdG9uZS53YXYnLFxuICAgICAgICB9KVxuICAgICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgICAgaWYgKCFiZ21TdGFydGVkKSB7XG4gICAgICAgICAgICBiZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoIWJnbVN0YXJ0ZWQpIHtcbiAgICAgIGJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNDAwIH0pO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBzaW0gPSBuZXcgQ2l2aWNTaW11bGF0aW9uKCk7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaXZpYy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3QgY2hhcnRTbG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYXJ0LWNhbnZhcy1zbG90Jyk7XG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IE1vYmlsaXR5Q2hhcnRSZW5kZXJlcihjYW52YXMsIGNoYXJ0U2xvdCwgc2ltKTtcblxuICBjb25zdCB1aSA9IG5ldyBDaXZpY1VJQ29udHJvbGxlcihcbiAgICBzaW0sXG4gICAge1xuICAgICAgb25HZXN0dXJlVW5sb2NrOiBlbnN1cmVBdWRpb1N0YXJ0ZWQsXG4gICAgICBwbGF5Q2xpY2s6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNCB9KSxcbiAgICAgIHBsYXlJbnZlc3Q6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ2ludmVzdCcsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDUgfSksXG4gICAgICBwbGF5QWR2YW5jZTogKCkgPT4gYXVkaW8ucGxheVNmeCgnYWR2YW5jZScsIHsgdm9sdW1lOiAwLjcyIH0pLFxuICAgICAgcGxheURvd250dXJuOiAoKSA9PiBhdWRpby5wbGF5U2Z4KCdkb3dudHVybicsIHsgdm9sdW1lOiAwLjc1IH0pLFxuICAgICAgcGxheU1pbGVzdG9uZTogKCkgPT4gYXVkaW8ucGxheVNmeCgnbWlsZXN0b25lJywgeyB2b2x1bWU6IDAuNzggfSksXG4gICAgICB0b2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKCksXG4gICAgICBpc011dGVkOiAoKSA9PiBhdWRpby5pc011dGVkKCksXG4gICAgfSxcbiAgICAoY2VsZWJyYXRlOiBib29sZWFuKSA9PiB7XG4gICAgICByZW5kZXJlci50cmlnZ2VyR2VuZXJhdGlvbkFuaW1hdGlvbihjZWxlYnJhdGUpO1xuICAgIH1cbiAgKTtcblxuICAvLyBTeW5jIG11dGUgaWNvbiB3aXRoIHBlcnNpc3RlZCBwcmVmZXJlbmNlXG4gIGNvbnN0IGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKTtcbiAgaWYgKGJ0bk11dGUgJiYgYXVkaW8uaXNNdXRlZCgpKSB7XG4gICAgYnRuTXV0ZS50ZXh0Q29udGVudCA9ICdNdXRlZCc7XG4gIH1cblxuICBsZXQgcGF1c2VkID0gZmFsc2U7XG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcblxuICBjb25zdCBzdGVwRnJhbWUgPSAoZHQ6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGlmICghcGF1c2VkKSB7XG4gICAgICByZW5kZXJlci51cGRhdGUoZHQpO1xuICAgIH1cbiAgICByZW5kZXJlci5yZW5kZXIoKTtcbiAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gIH07XG5cbiAgY29uc3QgbG9vcCA9ICh0czogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKHRzIC0gbGFzdFRzKSAvIDEwMDApKTtcbiAgICBsYXN0VHMgPSB0cztcbiAgICBzdGVwRnJhbWUoZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcblxuICBjb25zdCBoYW5kbGVSZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgcmVuZGVyZXIucmVzaXplKCk7XG4gICAgcmVuZGVyZXIucmVuZGVyKCk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBoYW5kbGVSZXNpemUpO1xuXG4gIGNvbnN0IHN5bmNXaW5kb3dIYW5kbGUgPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3QgcyA9IHNpbS5zdGF0ZTtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46IHMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgcy5tYXhHZW5lcmF0aW9ucyAtIHMuZ2VuZXJhdGlvbiArIDEpLFxuICAgICAgZ2VuZXJhdGlvbjogcy5nZW5lcmF0aW9uLFxuICAgICAgZ2FwOiBzaW0uZ2V0R2FwKCksXG4gICAgICBidWRnZXQ6IHMuYnVkZ2V0UmVtYWluaW5nLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIG1vYmlsaXR5QTogcy5uZWlnaGJvcmhvb2RBLm1vYmlsaXR5SW5kZXgsXG4gICAgICAgIG1vYmlsaXR5Qjogcy5uZWlnaGJvcmhvb2RCLm1vYmlsaXR5SW5kZXgsXG4gICAgICAgIHRheEJyYWNrZXQ6IHMudGF4QnJhY2tldCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZToge1xuICAgICAgc2NyZWVuOiBzaW0uc3RhdGUuc2NyZWVuLFxuICAgICAgc2NvcmU6IHNpbS5zdGF0ZS5zY29yZSxcbiAgICAgIGxpdmVzOiBzaW0uc3RhdGUubWF4R2VuZXJhdGlvbnMsXG4gICAgICBnZW5lcmF0aW9uOiBzaW0uc3RhdGUuZ2VuZXJhdGlvbixcbiAgICAgIGdhcDogc2ltLmdldEdhcCgpLFxuICAgICAgYnVkZ2V0OiBzaW0uc3RhdGUuYnVkZ2V0UmVtYWluaW5nLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIG1vYmlsaXR5QTogc2ltLnN0YXRlLm5laWdoYm9yaG9vZEEubW9iaWxpdHlJbmRleCxcbiAgICAgICAgbW9iaWxpdHlCOiBzaW0uc3RhdGUubmVpZ2hib3Job29kQi5tb2JpbGl0eUluZGV4LFxuICAgICAgICB0YXhCcmFja2V0OiBzaW0uc3RhdGUudGF4QnJhY2tldCxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc3RlcEZyYW1lKDEgLyA2MCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICAgIGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICB1aS5zdGFydEZyb21UaXRsZShmYWxzZSk7XG4gICAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gICAgfSxcbiAgICBhZHZhbmNlR2VuZXJhdGlvbigpIHtcbiAgICAgIHVpLmhhbmRsZUFkdmFuY2VHZW5lcmF0aW9uKCk7XG4gICAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gICAgfSxcbiAgfTtcblxuICBzeW5jV2luZG93SGFuZGxlKCk7XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUOzs7QUN4RkEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDcGJPLE1BQU0sa0JBQWtCO0FBQ3hCLE1BQU0seUJBQXlCO0FBRS9CLE1BQU0saUJBQXVDO0FBQUEsSUFDbEQ7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxJQUNqQjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGVBQW1DO0FBQUEsSUFDOUM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxNQUNkLGdCQUFnQjtBQUFBLE1BQ2hCLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxNQUNkLGdCQUFnQjtBQUFBLE1BQ2hCLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxNQUNkLGdCQUFnQjtBQUFBLE1BQ2hCLGNBQWM7QUFBQSxJQUNoQjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGlCQUErQztBQUFBLElBQzFELG1CQUFtQjtBQUFBLE1BQ2pCLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQSxtQkFBbUI7QUFBQSxNQUNqQixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0Esa0JBQWtCO0FBQUEsTUFDaEIsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBLHNCQUFzQjtBQUFBLE1BQ3BCLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQSxZQUFZO0FBQUEsTUFDVixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0EscUJBQXFCO0FBQUEsTUFDbkIsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osU0FBUztBQUFBLElBQ1g7QUFBQSxFQUNGO0FBRU8sTUFBTSxpQkFBaUM7QUFBQSxJQUM1QztBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsVUFDRTtBQUFBLE1BRUYsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBO0FBQUEsTUFDRSxPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxVQUNFO0FBQUEsTUFFRixTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFVBQ0U7QUFBQSxNQUVGLFNBQVM7QUFBQSxJQUNYO0FBQUEsRUFDRjtBQUVPLE1BQU0sc0JBQTJDO0FBQUEsSUFDdEQsSUFBSTtBQUFBLElBQ0osWUFBWTtBQUFBLElBQ1osT0FBTztBQUFBLElBQ1AsT0FBTztBQUFBLElBQ1AsYUFDRTtBQUFBLElBQ0YsYUFBYTtBQUFBLElBQ2IsU0FBUztBQUFBLE1BQ1A7QUFBQSxRQUNFLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxRQUNQLGVBQWU7QUFBQSxRQUNmLGFBQWE7QUFBQSxRQUNiLGNBQWM7QUFBQSxRQUNkLGFBQWE7QUFBQSxRQUNiLGFBQWE7QUFBQSxRQUNiLGFBQWE7QUFBQSxNQUNmO0FBQUEsTUFDQTtBQUFBLFFBQ0UsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsZUFBZTtBQUFBLFFBQ2YsYUFBYTtBQUFBLFFBQ2IsY0FBYztBQUFBLFFBQ2QsYUFBYTtBQUFBLFFBQ2IsYUFBYTtBQUFBLFFBQ2IsVUFBVTtBQUFBLFFBQ1YsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxNQUNBO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxlQUFlO0FBQUEsUUFDZixhQUFhO0FBQUEsUUFDYixjQUFjO0FBQUEsUUFDZCxhQUFhO0FBQUEsUUFDYixhQUFhO0FBQUEsUUFDYixhQUFhO0FBQUEsTUFDZjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRU8sTUFBTSxxQkFBaUY7QUFBQSxJQUM1RixHQUFHO0FBQUEsTUFDRCxHQUFHO0FBQUEsTUFDSCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsR0FBRztBQUFBLE1BQ0gsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBLEdBQUc7QUFBQSxNQUNELEdBQUc7QUFBQSxNQUNILE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQSxHQUFHO0FBQUEsTUFDRCxHQUFHO0FBQUEsTUFDSCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsR0FBRztBQUFBLE1BQ0gsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLElBQ1I7QUFBQSxFQUNGOzs7QUMxTUEsTUFBTSxlQUFlO0FBQUEsSUFDbkIsRUFBRSxPQUFPLElBQUksT0FBTyxXQUFXO0FBQUEsSUFDL0IsRUFBRSxPQUFPLElBQUksT0FBTyxjQUFjO0FBQUEsSUFDbEMsRUFBRSxPQUFPLElBQUksT0FBTyxnQkFBZ0I7QUFBQSxJQUNwQyxFQUFFLE9BQU8sSUFBSSxPQUFPLFNBQVM7QUFBQSxJQUM3QixFQUFFLE9BQU8sSUFBSSxPQUFPLFdBQVc7QUFBQSxFQUNqQztBQUVPLE1BQU0sd0JBQU4sTUFBNEI7QUFBQSxJQUN6QjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsUUFBUTtBQUFBLElBQ1IsU0FBUztBQUFBLElBQ1QsTUFBTTtBQUFBLElBQ04sVUFBVTtBQUFBLElBQ1YsY0FBYztBQUFBLElBQ2QsaUJBQWlCO0FBQUEsSUFDakIsWUFBK0IsQ0FBQztBQUFBLElBRXhDLFlBQVksUUFBMkIsUUFBNEIsS0FBc0I7QUFDdkYsV0FBSyxTQUFTO0FBQ2QsWUFBTSxVQUFVLE9BQU8sV0FBVyxJQUFJO0FBQ3RDLFVBQUksQ0FBQyxTQUFTO0FBQ1osY0FBTSxJQUFJLE1BQU0sd0NBQXdDO0FBQUEsTUFDMUQ7QUFDQSxXQUFLLE1BQU07QUFDWCxXQUFLLFNBQVM7QUFDZCxXQUFLLE1BQU07QUFDWCxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFTyxTQUFlO0FBQ3BCLFdBQUssTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ25ELFdBQUssUUFBUSxPQUFPO0FBQ3BCLFdBQUssU0FBUyxPQUFPO0FBQ3JCLFdBQUssT0FBTyxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLFFBQVEsS0FBSyxHQUFHLENBQUM7QUFDakUsV0FBSyxPQUFPLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLEtBQUssU0FBUyxLQUFLLEdBQUcsQ0FBQztBQUNuRSxXQUFLLE9BQU8sTUFBTSxRQUFRLEdBQUcsS0FBSyxLQUFLO0FBQ3ZDLFdBQUssT0FBTyxNQUFNLFNBQVMsR0FBRyxLQUFLLE1BQU07QUFBQSxJQUMzQztBQUFBLElBRU8sMkJBQTJCLFdBQTBCO0FBQzFELFdBQUssY0FBYztBQUNuQixVQUFJLFdBQVc7QUFDYixjQUFNLE9BQU8sS0FBSyxhQUFhO0FBQy9CLGNBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJO0FBQzdCLGNBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJO0FBQzdCLGNBQU0sU0FBUyxDQUFDLFdBQVcsV0FBVyxXQUFXLFdBQVcsU0FBUztBQUNyRSxpQkFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsZ0JBQU0sUUFBUyxLQUFLLEtBQUssSUFBSSxJQUFLLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTztBQUMvRCxnQkFBTSxRQUFRLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDbkMsZUFBSyxVQUFVLEtBQUs7QUFBQSxZQUNsQixHQUFHO0FBQUEsWUFDSCxHQUFHO0FBQUEsWUFDSCxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxZQUN0QixJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksUUFBUTtBQUFBLFlBQzlCLE1BQU07QUFBQSxZQUNOLFNBQVMsT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFlBQ2hDLE9BQU8sT0FBTyxJQUFJLE9BQU8sTUFBTTtBQUFBLFlBQy9CLE1BQU0sSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzVCLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVPLE9BQU8sSUFBa0I7QUFDOUIsV0FBSyxXQUFXO0FBQ2hCLFVBQUksS0FBSyxJQUFJLE1BQU0sUUFBUSxXQUFXLEtBQUssZ0JBQWdCO0FBQ3pELGFBQUssaUJBQWlCLEtBQUssSUFBSSxNQUFNLFFBQVE7QUFDN0MsYUFBSyxjQUFjO0FBQUEsTUFDckI7QUFDQSxVQUFJLEtBQUssY0FBYyxHQUFHO0FBQ3hCLGFBQUssY0FBYyxLQUFLLElBQUksR0FBRyxLQUFLLGNBQWMsS0FBSyxHQUFHO0FBQUEsTUFDNUQ7QUFFQSxlQUFTLElBQUksS0FBSyxVQUFVLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNuRCxjQUFNLElBQUksS0FBSyxVQUFVLENBQUM7QUFDMUIsVUFBRSxRQUFRO0FBQ1YsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLE1BQU0sTUFBTTtBQUNkLFlBQUksRUFBRSxRQUFRLEVBQUUsU0FBUztBQUN2QixlQUFLLFVBQVUsT0FBTyxHQUFHLENBQUM7QUFBQSxRQUM1QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUErRDtBQUNyRSxVQUFJLEtBQUssSUFBSSxNQUFNLFdBQVcsYUFBYSxLQUFLLFFBQVE7QUFDdEQsY0FBTSxJQUFJLEtBQUssT0FBTyxzQkFBc0I7QUFDNUMsWUFBSSxFQUFFLFFBQVEsT0FBTyxFQUFFLFNBQVMsSUFBSTtBQUNsQyxpQkFBTyxFQUFFLEdBQUcsRUFBRSxNQUFNLEdBQUcsRUFBRSxLQUFLLEdBQUcsRUFBRSxPQUFPLEdBQUcsRUFBRSxPQUFPO0FBQUEsUUFDeEQ7QUFBQSxNQUNGO0FBRUEsWUFBTSxPQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssUUFBUSxJQUFJO0FBQzNDLFlBQU0sT0FBTyxLQUFLLElBQUksSUFBSSxLQUFLLFNBQVMsSUFBSTtBQUM1QyxhQUFPO0FBQUEsUUFDTCxHQUFHO0FBQUEsUUFDSCxHQUFHO0FBQUEsUUFDSCxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssUUFBUSxPQUFPLENBQUM7QUFBQSxRQUN0QyxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUyxPQUFPLENBQUM7QUFBQSxNQUN6QztBQUFBLElBQ0Y7QUFBQSxJQUVPLFNBQWU7QUFDcEIsWUFBTSxNQUFNLEtBQUs7QUFDakIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxNQUFNLEtBQUssS0FBSyxLQUFLLEdBQUc7QUFHNUIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxHQUFHLEdBQUcsS0FBSyxPQUFPLEtBQUssTUFBTTtBQUMxQyxXQUFLLGtCQUFrQixHQUFHO0FBRzFCLFlBQU0sT0FBTyxLQUFLLGFBQWE7QUFDL0IsVUFBSSxLQUFLLElBQUksTUFBTSxXQUFXLFNBQVM7QUFDckMsYUFBSyx1QkFBdUIsS0FBSyxJQUFJO0FBQUEsTUFDdkMsT0FBTztBQUNMLGFBQUssa0JBQWtCLEtBQUssSUFBSTtBQUFBLE1BQ2xDO0FBR0EsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLElBQUksRUFBRSxPQUFPLEVBQUUsT0FBTztBQUNoRCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZLEVBQUU7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDeEMsWUFBSSxLQUFLO0FBQUEsTUFDWDtBQUNBLFVBQUksY0FBYztBQUVsQixVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxrQkFBa0IsS0FBcUM7QUFDN0QsWUFBTSxPQUFPO0FBQ2IsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssT0FBTyxLQUFLLE1BQU07QUFDekMsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxHQUFHLEtBQUssTUFBTTtBQUFBLE1BQzNCO0FBQ0EsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFFBQVEsS0FBSyxNQUFNO0FBQzFDLFlBQUksT0FBTyxHQUFHLENBQUM7QUFDZixZQUFJLE9BQU8sS0FBSyxPQUFPLENBQUM7QUFBQSxNQUMxQjtBQUNBLFVBQUksT0FBTztBQUFBLElBQ2I7QUFBQSxJQUVRLHVCQUNOLEtBQ0EsTUFDTTtBQUNOLFlBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxVQUFVLEdBQUcsSUFBSSxNQUFNO0FBQ2xELFlBQU0sT0FBTyxDQUFDLElBQUksSUFBSSxJQUFJLElBQUksRUFBRTtBQUNoQyxZQUFNLE9BQU8sQ0FBQyxJQUFJLEtBQUssT0FBTyxHQUFHLEtBQUssT0FBTyxHQUFHLEtBQUssT0FBTyxJQUFJLEtBQUssT0FBTyxFQUFFO0FBQzlFLFdBQUssaUJBQWlCLEtBQUssTUFBTSxNQUFNLE1BQU0sTUFBTSxHQUFHLElBQUk7QUFBQSxJQUM1RDtBQUFBLElBRVEsa0JBQ04sS0FDQSxNQUNNO0FBRU4sVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLENBQUM7QUFFM0MsWUFBTSxVQUFVLEtBQUssSUFBSSxNQUFNO0FBQy9CLFlBQU0sT0FBTyxRQUFRLElBQUksQ0FBQyxNQUFNLEVBQUUsU0FBUztBQUMzQyxZQUFNLE9BQU8sUUFBUSxJQUFJLENBQUMsTUFBTSxFQUFFLFNBQVM7QUFFM0MsWUFBTSxZQUNKLEtBQUssSUFBSSxNQUFNLFdBQVcsYUFBYSxLQUFLLElBQUksTUFBTSxhQUFhLGtCQUMvRCxLQUFLLElBQUksb0JBQW9CLElBQzdCO0FBRU4sWUFBTSxPQUFPLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxhQUFhLENBQUM7QUFDakQsV0FBSyxpQkFBaUIsS0FBSyxNQUFNLE1BQU0sTUFBTSxXQUFXLE1BQU0sS0FBSztBQUFBLElBQ3JFO0FBQUEsSUFFUSxpQkFDTixLQUNBLE1BQ0EsTUFDQSxNQUNBLFdBQ0EsTUFDQSxhQUNNO0FBQ04sWUFBTSxVQUFVLEtBQUssSUFBSSxNQUFNLEtBQUs7QUFDcEMsWUFBTSxXQUFXO0FBQ2pCLFlBQU0sU0FBUztBQUNmLFlBQU0sWUFBWTtBQUVsQixZQUFNLFFBQVEsS0FBSyxJQUFJO0FBQ3ZCLFlBQU0sUUFBUSxLQUFLLElBQUk7QUFDdkIsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxVQUFVLFFBQVE7QUFDdEQsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxTQUFTLFNBQVM7QUFFdEQsWUFBTSxVQUFVLENBQUMsYUFDZixRQUFTLFlBQVksa0JBQWtCLEtBQU07QUFDL0MsWUFBTSxVQUFVLENBQUMsUUFDZixRQUFRLFNBQVUsTUFBTSxNQUFNLEtBQU07QUFHdEMsVUFBSSxLQUFLO0FBQ1QsVUFBSSxPQUFPO0FBQ1gsVUFBSSxlQUFlO0FBQ25CLGlCQUFXLFFBQVEsY0FBYztBQUMvQixjQUFNLElBQUksUUFBUSxLQUFLLEtBQUs7QUFDNUIsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sT0FBTyxDQUFDO0FBQ25CLFlBQUksT0FBTyxRQUFRLE9BQU8sQ0FBQztBQUMzQixZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVksQ0FBQyxDQUFDO0FBQ2xCLFlBQUksWUFBWSxjQUFjLDJCQUEyQjtBQUN6RCxZQUFJLFlBQVk7QUFDaEIsY0FBTSxNQUFNLEtBQUssSUFBSSxNQUFNLEdBQUcsS0FBSyxLQUFLLEtBQUssR0FBRyxLQUFLLEtBQUssS0FBSyxLQUFLLEtBQUs7QUFDekUsWUFBSSxTQUFTLEtBQUssUUFBUSxHQUFHLENBQUM7QUFBQSxNQUNoQztBQUdBLGVBQVMsSUFBSSxHQUFHLElBQUksaUJBQWlCLEtBQUs7QUFDeEMsY0FBTSxJQUFJLFFBQVEsQ0FBQztBQUNuQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxHQUFHLEtBQUs7QUFDbkIsWUFBSSxPQUFPLEdBQUcsUUFBUSxLQUFLO0FBQzNCLFlBQUksT0FBTztBQUVYLFlBQUksWUFBWSxjQUFjLDJCQUEyQjtBQUN6RCxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxTQUFTLE9BQU8sSUFBSSxDQUFDLElBQUksR0FBRyxRQUFRLFFBQVEsRUFBRTtBQUFBLE1BQ3BEO0FBR0EsWUFBTSxVQUF3RCxDQUFDO0FBQy9ELFlBQU0sVUFBd0QsQ0FBQztBQUUvRCxlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssUUFBUSxLQUFLO0FBQ3BDLGNBQU0sZ0JBQWdCLE1BQU0sS0FBSyxTQUFTLEtBQUssSUFBSTtBQUNuRCxjQUFNLFFBQVEsSUFBSSxJQUFJLEtBQUssSUFBSSxDQUFDLElBQUksS0FBSyxDQUFDO0FBQzFDLGNBQU0sUUFBUSxJQUFJLElBQUksS0FBSyxJQUFJLENBQUMsSUFBSSxLQUFLLENBQUM7QUFDMUMsY0FBTSxJQUFJLGdCQUNOLFFBQVEsSUFBSSxDQUFDLEtBQUssUUFBUSxDQUFDLElBQUksUUFBUSxJQUFJLENBQUMsS0FBSyxPQUNqRCxRQUFRLENBQUM7QUFDYixjQUFNLE9BQU8sZ0JBQWdCLFNBQVMsS0FBSyxDQUFDLElBQUksU0FBUyxPQUFPLEtBQUssQ0FBQztBQUN0RSxjQUFNLE9BQU8sZ0JBQWdCLFNBQVMsS0FBSyxDQUFDLElBQUksU0FBUyxPQUFPLEtBQUssQ0FBQztBQUV0RSxnQkFBUSxLQUFLLEVBQUUsR0FBRyxHQUFHLFFBQVEsSUFBSSxHQUFHLEtBQUssS0FBSyxNQUFNLElBQUksRUFBRSxDQUFDO0FBQzNELGdCQUFRLEtBQUssRUFBRSxHQUFHLEdBQUcsUUFBUSxJQUFJLEdBQUcsS0FBSyxLQUFLLE1BQU0sSUFBSSxFQUFFLENBQUM7QUFBQSxNQUM3RDtBQUdBLFVBQUksUUFBUSxVQUFVLEdBQUc7QUFDdkIsY0FBTSxPQUFPLElBQUkscUJBQXFCLEdBQUcsT0FBTyxHQUFHLFFBQVEsS0FBSztBQUNoRSxhQUFLLGFBQWEsR0FBRyxjQUFjLDZCQUE2QiwwQkFBMEI7QUFDMUYsYUFBSyxhQUFhLEdBQUcsY0FBYyw0QkFBNEIseUJBQXlCO0FBQ3hGLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sUUFBUSxDQUFDLEVBQUUsR0FBRyxRQUFRLENBQUMsRUFBRSxDQUFDO0FBQ3JDLGlCQUFTLElBQUksR0FBRyxJQUFJLFFBQVEsUUFBUSxLQUFLO0FBQ3ZDLGdCQUFNLE1BQU0sUUFBUSxJQUFJLENBQUMsRUFBRSxJQUFJLFFBQVEsQ0FBQyxFQUFFLEtBQUs7QUFDL0MsY0FBSSxjQUFjLElBQUksUUFBUSxJQUFJLENBQUMsRUFBRSxHQUFHLElBQUksUUFBUSxDQUFDLEVBQUUsR0FBRyxRQUFRLENBQUMsRUFBRSxHQUFHLFFBQVEsQ0FBQyxFQUFFLENBQUM7QUFBQSxRQUN0RjtBQUNBLGlCQUFTLElBQUksUUFBUSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDNUMsY0FBSSxNQUFNLFFBQVEsU0FBUyxHQUFHO0FBQzVCLGdCQUFJLE9BQU8sUUFBUSxDQUFDLEVBQUUsR0FBRyxRQUFRLENBQUMsRUFBRSxDQUFDO0FBQUEsVUFDdkMsT0FBTztBQUNMLGtCQUFNLE1BQU0sUUFBUSxJQUFJLENBQUMsRUFBRSxJQUFJLFFBQVEsQ0FBQyxFQUFFLEtBQUs7QUFDL0MsZ0JBQUksY0FBYyxJQUFJLFFBQVEsSUFBSSxDQUFDLEVBQUUsR0FBRyxJQUFJLFFBQVEsQ0FBQyxFQUFFLEdBQUcsUUFBUSxDQUFDLEVBQUUsR0FBRyxRQUFRLENBQUMsRUFBRSxDQUFDO0FBQUEsVUFDdEY7QUFBQSxRQUNGO0FBQ0EsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQUEsTUFDWDtBQUdBLFVBQUksYUFBYSxRQUFRLFNBQVMsS0FBSyxRQUFRLFNBQVMsaUJBQWlCO0FBQ3ZFLGNBQU0sVUFBVSxRQUFRLFNBQVM7QUFDakMsY0FBTSxRQUFRLFFBQVEsVUFBVSxDQUFDO0FBQ2pDLGNBQU0sU0FBUyxRQUFRLFVBQVUsU0FBUztBQUMxQyxjQUFNLFNBQVMsUUFBUSxVQUFVLFNBQVM7QUFDMUMsY0FBTSxRQUFRLE9BQU8sT0FBTyxLQUFLLElBQUksS0FBSyxVQUFVLEdBQUc7QUFFdkQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsWUFBSSxZQUFZO0FBR2hCLFlBQUksY0FBYyxzQkFBc0IsS0FBSztBQUM3QyxZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sUUFBUSxPQUFPLEVBQUUsR0FBRyxRQUFRLE9BQU8sRUFBRSxDQUFDO0FBQ2pELFlBQUksT0FBTyxPQUFPLE1BQU07QUFDeEIsWUFBSSxPQUFPO0FBR1gsWUFBSSxjQUFjLHFCQUFxQixRQUFRLEdBQUc7QUFDbEQsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLFFBQVEsT0FBTyxFQUFFLEdBQUcsUUFBUSxPQUFPLEVBQUUsQ0FBQztBQUNqRCxZQUFJLE9BQU8sT0FBTyxNQUFNO0FBQ3hCLFlBQUksT0FBTztBQUdYLFlBQUksWUFBWSxDQUFDLENBQUM7QUFDbEIsYUFBSyxrQkFBa0IsS0FBSyxPQUFPLFFBQVEsV0FBVyxVQUFVLFdBQVcsR0FBRztBQUM5RSxhQUFLLGtCQUFrQixLQUFLLE9BQU8sUUFBUSxXQUFXLFVBQVUsV0FBVyxFQUFFO0FBQzdFLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxXQUFLLGVBQWUsS0FBSyxTQUFTLFdBQVcsY0FBYyxJQUFJLEdBQUc7QUFDbEUsV0FBSyxlQUFlLEtBQUssU0FBUyxXQUFXLGNBQWMsSUFBSSxHQUFHO0FBR2xFLFVBQUksQ0FBQyxhQUFhO0FBQ2hCLGlCQUFTLElBQUksR0FBRyxJQUFJLFFBQVEsUUFBUSxLQUFLO0FBQ3ZDLGVBQUssU0FBUyxLQUFLLFFBQVEsQ0FBQyxFQUFFLEdBQUcsUUFBUSxDQUFDLEVBQUUsR0FBRyxXQUFXLFFBQVEsQ0FBQyxFQUFFLEtBQUssR0FBRztBQUM3RSxlQUFLLFNBQVMsS0FBSyxRQUFRLENBQUMsRUFBRSxHQUFHLFFBQVEsQ0FBQyxFQUFFLEdBQUcsV0FBVyxRQUFRLENBQUMsRUFBRSxLQUFLLEVBQUU7QUFBQSxRQUM5RTtBQUdBLGNBQU0sUUFBUSxRQUFRLFFBQVEsU0FBUyxDQUFDO0FBQ3hDLGNBQU0sUUFBUSxRQUFRLFFBQVEsU0FBUyxDQUFDO0FBQ3hDLGNBQU0sTUFBTSxLQUFLLElBQUksR0FBRyxNQUFNLE1BQU0sTUFBTSxHQUFHO0FBQzdDLGNBQU0sUUFBUSxNQUFNLElBQUksTUFBTSxLQUFLO0FBRW5DLFlBQUksS0FBSyxJQUFJLE1BQU0sSUFBSSxNQUFNLENBQUMsSUFBSSxJQUFJO0FBQ3BDLGNBQUksY0FBYztBQUNsQixjQUFJLFlBQVk7QUFDaEIsY0FBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsY0FBSSxVQUFVO0FBQ2QsY0FBSSxPQUFPLE1BQU0sR0FBRyxNQUFNLElBQUksQ0FBQztBQUMvQixjQUFJLE9BQU8sTUFBTSxHQUFHLE1BQU0sSUFBSSxDQUFDO0FBQy9CLGNBQUksT0FBTztBQUNYLGNBQUksWUFBWSxDQUFDLENBQUM7QUFBQSxRQUNwQjtBQUVBLGNBQU0sWUFBWSxRQUFRLEdBQUc7QUFDN0IsWUFBSSxPQUFPO0FBQ1gsY0FBTSxLQUFLLElBQUksWUFBWSxTQUFTLEVBQUUsUUFBUTtBQUM5QyxjQUFNLEtBQUssS0FBSyxJQUFJLFFBQVEsUUFBUSxLQUFLLEdBQUcsTUFBTSxJQUFJLEVBQUU7QUFDeEQsY0FBTSxLQUFLLE9BQU87QUFDbEIsWUFBSSxZQUFZLE9BQU8sS0FBSyxZQUFZLE9BQU8sS0FBSyxZQUFZO0FBQ2hFLGFBQUssVUFBVSxLQUFLLElBQUksSUFBSSxJQUFJLElBQUksQ0FBQztBQUNyQyxZQUFJLEtBQUs7QUFDVCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksZUFBZTtBQUNuQixZQUFJLFNBQVMsV0FBVyxLQUFLLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUM5QztBQUVBLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLGVBQ04sS0FDQSxLQUNBLE9BQ0EsV0FDTTtBQUNOLFVBQUksSUFBSSxTQUFTLEVBQUc7QUFDcEIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLFdBQVc7QUFDZixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sSUFBSSxDQUFDLEVBQUUsR0FBRyxJQUFJLENBQUMsRUFBRSxDQUFDO0FBQzdCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxRQUFRLEtBQUs7QUFDbkMsY0FBTSxNQUFNLElBQUksSUFBSSxDQUFDLEVBQUUsSUFBSSxJQUFJLENBQUMsRUFBRSxLQUFLO0FBQ3ZDLFlBQUksY0FBYyxJQUFJLElBQUksSUFBSSxDQUFDLEVBQUUsR0FBRyxJQUFJLElBQUksQ0FBQyxFQUFFLEdBQUcsSUFBSSxDQUFDLEVBQUUsR0FBRyxJQUFJLENBQUMsRUFBRSxDQUFDO0FBQUEsTUFDdEU7QUFDQSxVQUFJLE9BQU87QUFBQSxJQUNiO0FBQUEsSUFFUSxTQUNOLEtBQ0EsR0FDQSxHQUNBLE9BQ0EsS0FDQSxjQUNNO0FBQ04sVUFBSSxZQUFZO0FBQ2hCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxLQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDakMsVUFBSSxLQUFLO0FBQ1QsVUFBSSxPQUFPO0FBRVgsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSSxTQUFTLEdBQUcsR0FBRyxJQUFJLEdBQUcsSUFBSSxZQUFZO0FBQUEsSUFDNUM7QUFBQSxJQUVRLGtCQUNOLEtBQ0EsR0FDQSxHQUNBLE9BQ0EsS0FDQSxjQUNNO0FBQ04sVUFBSSxZQUFZO0FBQ2hCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDL0IsVUFBSSxLQUFLO0FBQ1QsVUFBSSxPQUFPO0FBRVgsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSSxTQUFTLFNBQUksR0FBRyxJQUFJLEdBQUcsSUFBSSxZQUFZO0FBQUEsSUFDN0M7QUFBQSxJQUVRLFVBQ04sS0FDQSxHQUNBLEdBQ0EsR0FDQSxHQUNBLEdBQ007QUFDTixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sSUFBSSxHQUFHLENBQUM7QUFDbkIsVUFBSSxNQUFNLElBQUksR0FBRyxHQUFHLElBQUksR0FBRyxJQUFJLEdBQUcsQ0FBQztBQUNuQyxVQUFJLE1BQU0sSUFBSSxHQUFHLElBQUksR0FBRyxHQUFHLElBQUksR0FBRyxDQUFDO0FBQ25DLFVBQUksTUFBTSxHQUFHLElBQUksR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUMzQixVQUFJLE1BQU0sR0FBRyxHQUFHLElBQUksR0FBRyxHQUFHLENBQUM7QUFDM0IsVUFBSSxVQUFVO0FBQUEsSUFDaEI7QUFBQSxFQUNGOzs7QUNqY0EsV0FBUyxNQUFNLEdBQVcsS0FBYSxLQUFxQjtBQUMxRCxXQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxLQUFLLENBQUMsQ0FBQztBQUFBLEVBQ3ZDO0FBRU8sV0FBUyxnQkFBZ0IsSUFBK0I7QUFDN0QsVUFBTSxNQUNKLE9BQU8sR0FBRyxTQUNWLE9BQU8sR0FBRyxnQkFDVixPQUFPLEdBQUcsZ0JBQ1YsT0FBTyxHQUFHO0FBQ1osV0FBTyxNQUFNLEtBQUssTUFBTSxHQUFHLEdBQUcsSUFBSSxFQUFFO0FBQUEsRUFDdEM7QUFFTyxXQUFTLGFBQWEsSUFBa0I7QUFDN0MsV0FBTyxhQUFhLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFLEtBQUssYUFBYSxDQUFDO0FBQUEsRUFDaEU7QUFFTyxXQUFTLHFCQUFzQztBQUNwRCxVQUFNLE1BQXlCO0FBQUEsTUFDN0IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsZUFBZTtBQUFBLE1BQ2YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLElBQ2pCO0FBQ0EsUUFBSSxnQkFBZ0IsZ0JBQWdCLEdBQUc7QUFFdkMsVUFBTSxNQUF5QjtBQUFBLE1BQzdCLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLGVBQWU7QUFBQSxNQUNmLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxJQUNqQjtBQUNBLFFBQUksZ0JBQWdCLGdCQUFnQixHQUFHO0FBRXZDLFVBQU0sTUFBTSxLQUFLLElBQUksR0FBRyxJQUFJLGdCQUFnQixJQUFJLGFBQWE7QUFFN0QsV0FBTztBQUFBLE1BQ0wsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZ0JBQWdCO0FBQUEsTUFDaEIsT0FBTztBQUFBLE1BQ1AsaUJBQWlCO0FBQUEsTUFDakIsYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLE1BQ1osa0JBQWtCO0FBQUEsTUFDbEIsYUFBYSxFQUFFLFVBQVUsR0FBRyxTQUFTLEdBQUcsV0FBVyxHQUFHLGdCQUFnQixFQUFFO0FBQUEsTUFDeEUsb0JBQW9CLEVBQUUsVUFBVSxHQUFHLFNBQVMsR0FBRyxXQUFXLEdBQUcsZ0JBQWdCLEVBQUU7QUFBQSxNQUMvRSxlQUFlO0FBQUEsTUFDZixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsUUFDUDtBQUFBLFVBQ0UsWUFBWTtBQUFBLFVBQ1osV0FBVyxJQUFJO0FBQUEsVUFDZixXQUFXLElBQUk7QUFBQSxVQUNmO0FBQUEsVUFDQSxZQUFZO0FBQUEsVUFDWixrQkFBa0I7QUFBQSxRQUNwQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGtCQUFrQixDQUFDO0FBQUEsTUFDbkIsa0JBQWtCO0FBQUEsSUFDcEI7QUFBQSxFQUNGO0FBRU8sTUFBTSxrQkFBTixNQUFzQjtBQUFBLElBQ3BCO0FBQUEsSUFFUCxjQUFjO0FBQ1osV0FBSyxRQUFRLG1CQUFtQjtBQUFBLElBQ2xDO0FBQUEsSUFFTyxNQUFNLGVBQWUsT0FBYTtBQUN2QyxXQUFLLFFBQVEsbUJBQW1CO0FBQ2hDLFVBQUksY0FBYztBQUNoQixhQUFLLE1BQU0sU0FBUztBQUFBLE1BQ3RCO0FBQUEsSUFDRjtBQUFBLElBRU8sUUFBYztBQUNuQixVQUFJLEtBQUssTUFBTSxXQUFXLFNBQVM7QUFDakMsYUFBSyxNQUFNLFNBQVM7QUFBQSxNQUN0QjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFNBQWlCO0FBQ3RCLGFBQU8sS0FBSztBQUFBLFFBQ1Y7QUFBQSxRQUNBLEtBQUssTUFBTSxjQUFjLGdCQUFnQixLQUFLLE1BQU0sY0FBYztBQUFBLE1BQ3BFO0FBQUEsSUFDRjtBQUFBLElBRU8saUJBQXlCO0FBQzlCLFVBQUksUUFBUTtBQUNaLGlCQUFXLFVBQVUsZ0JBQWdCO0FBQ25DLGlCQUFTLEtBQUssTUFBTSxZQUFZLE9BQU8sRUFBRSxJQUFJLE9BQU87QUFBQSxNQUN0RDtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxnQkFBZ0IsSUFBYyxPQUF3QjtBQUMzRCxVQUFJLEtBQUssTUFBTSxXQUFXLFVBQVcsUUFBTztBQUM1QyxZQUFNLFNBQVMsZUFBZSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUNyRCxVQUFJLENBQUMsT0FBUSxRQUFPO0FBQ3BCLFVBQUksS0FBSyxNQUFNLGFBQWEsT0FBTyxVQUFXLFFBQU87QUFFckQsWUFBTSxVQUFVLEtBQUssTUFBTSxZQUFZLEVBQUU7QUFDekMsWUFBTSxPQUFPLFVBQVU7QUFDdkIsVUFBSSxPQUFPLEtBQUssT0FBTyxPQUFPLGVBQWdCLFFBQU87QUFDckQsVUFBSSxRQUFRLEtBQUssS0FBSyxNQUFNLGtCQUFrQixPQUFPLGVBQWUsTUFBTyxRQUFPO0FBQ2xGLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxhQUFhLElBQWMsT0FBd0I7QUFDeEQsVUFBSSxDQUFDLEtBQUssZ0JBQWdCLElBQUksS0FBSyxFQUFHLFFBQU87QUFDN0MsWUFBTSxTQUFTLGVBQWUsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEVBQUU7QUFDckQsV0FBSyxNQUFNLFlBQVksRUFBRSxLQUFLO0FBQzlCLFdBQUssTUFBTSxrQkFBa0IsS0FBSyxNQUFNLGNBQWMsS0FBSyxlQUFlO0FBQzFFLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxjQUFjLElBQTJCO0FBQzlDLFVBQUksS0FBSyxNQUFNLFdBQVcsVUFBVyxRQUFPO0FBQzVDLFVBQUksS0FBSyxNQUFNLGVBQWUsR0FBSSxRQUFPO0FBRXpDLFlBQU0sVUFBVSxhQUFhLEtBQUssTUFBTSxVQUFVO0FBQ2xELFlBQU0sVUFBVSxhQUFhLEVBQUU7QUFDL0IsWUFBTSxlQUFlLFFBQVEsZUFBZSxRQUFRO0FBRXBELFlBQU0sV0FBVyxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sY0FBYyxZQUFZO0FBQ2xFLFlBQU0sUUFBUSxLQUFLLGVBQWU7QUFFbEMsV0FBSyxNQUFNLGFBQWE7QUFDeEIsV0FBSyxNQUFNLGNBQWM7QUFHekIsVUFBSSxRQUFRLFVBQVU7QUFDcEIsWUFBSSxPQUFPLFFBQVE7QUFDbkIsaUJBQVMsSUFBSSxlQUFlLFNBQVMsR0FBRyxLQUFLLEtBQUssT0FBTyxHQUFHLEtBQUs7QUFDL0QsZ0JBQU0sSUFBSSxlQUFlLENBQUM7QUFDMUIsaUJBQU8sS0FBSyxNQUFNLFlBQVksRUFBRSxFQUFFLElBQUksS0FBSyxPQUFPLEdBQUc7QUFDbkQsaUJBQUssTUFBTSxZQUFZLEVBQUUsRUFBRSxLQUFLO0FBQ2hDLG9CQUFRLEVBQUU7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLE1BQU0sa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxjQUFjLEtBQUssZUFBZSxDQUFDO0FBQ3ZGLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxvQkFBb0IsUUFBOEI7QUFDdkQsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBRXJCLFFBQUUsZ0JBQWdCLE1BQU0sS0FBSyxNQUFNLEVBQUUsZ0JBQWdCLE9BQU8sV0FBVyxHQUFHLElBQUksRUFBRTtBQUNoRixRQUFFLGdCQUFnQixNQUFNLEtBQUssTUFBTSxFQUFFLGdCQUFnQixPQUFPLFlBQVksR0FBRyxJQUFJLEVBQUU7QUFDakYsUUFBRSxhQUFhLE1BQU0sS0FBSyxNQUFNLEVBQUUsYUFBYSxPQUFPLFdBQVcsR0FBRyxJQUFJLEVBQUU7QUFDMUUsUUFBRSxnQkFBZ0IsZ0JBQWdCLENBQUM7QUFHbkMsUUFBRSxnQkFBZ0IsTUFBTSxLQUFLLE1BQU0sRUFBRSxnQkFBZ0IsS0FBSyxNQUFNLE9BQU8sY0FBYyxJQUFJLENBQUMsR0FBRyxJQUFJLEVBQUU7QUFDbkcsUUFBRSxnQkFBZ0IsZ0JBQWdCLENBQUM7QUFFbkMsVUFBSSxPQUFPLFVBQVU7QUFDbkIsYUFBSyxNQUFNLGFBQWEsT0FBTztBQUFBLE1BQ2pDO0FBRUEsV0FBSyxNQUFNLGNBQWMsS0FBSztBQUFBLFFBQzVCO0FBQUEsUUFDQSxLQUFLLE1BQU0sY0FBYyxPQUFPO0FBQUEsTUFDbEM7QUFDQSxXQUFLLE1BQU0sa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxjQUFjLEtBQUssZUFBZSxDQUFDO0FBQ3ZGLFdBQUssTUFBTSxtQkFBbUI7QUFDOUIsV0FBSyxNQUFNLG1CQUFtQixPQUFPO0FBR3JDLFlBQU0sT0FBTyxLQUFLLE1BQU0sUUFBUSxLQUFLLE1BQU0sUUFBUSxTQUFTLENBQUM7QUFDN0QsVUFBSSxRQUFRLEtBQUssZUFBZSxLQUFLLE1BQU0sWUFBWTtBQUNyRCxhQUFLLFlBQVksRUFBRTtBQUNuQixhQUFLLFlBQVksRUFBRTtBQUNuQixhQUFLLE1BQU0sS0FBSyxPQUFPO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQUEsSUFFTyxzQkFBNkU7QUFDbEYsWUFBTSxFQUFFLE9BQU8sTUFBTSxJQUFJLEtBQUsseUJBQXlCO0FBQ3ZELGFBQU87QUFBQSxRQUNMLFdBQVcsTUFBTTtBQUFBLFFBQ2pCLFdBQVcsTUFBTTtBQUFBLFFBQ2pCLEtBQUssS0FBSyxJQUFJLEdBQUcsTUFBTSxnQkFBZ0IsTUFBTSxhQUFhO0FBQUEsTUFDNUQ7QUFBQSxJQUNGO0FBQUEsSUFFUSwyQkFBbUY7QUFDekYsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLE1BQU0sYUFBYSxFQUFFLFVBQVU7QUFDckMsWUFBTSxRQUFRLEVBQUU7QUFHaEIsWUFBTSxRQUEyQjtBQUFBLFFBQy9CLEdBQUcsRUFBRTtBQUFBLFFBQ0wsZUFBZSxNQUFNLEtBQUssTUFBTSxFQUFFLGNBQWMsZ0JBQWdCLE1BQU0sSUFBSSxpQkFBaUIsR0FBRyxHQUFHLElBQUksRUFBRTtBQUFBLFFBQ3ZHLGVBQWUsTUFBTSxLQUFLLE1BQU0sRUFBRSxjQUFjLGdCQUFnQixNQUFNLE1BQU0sVUFBVSxHQUFHLEdBQUcsSUFBSSxFQUFFO0FBQUEsUUFDbEcsWUFBWSxNQUFNLEtBQUssTUFBTSxFQUFFLGNBQWMsYUFBYSxNQUFNLElBQUksaUJBQWlCLEdBQUcsR0FBRyxJQUFJLEVBQUU7QUFBQSxRQUNqRyxlQUFlO0FBQUEsTUFDakI7QUFDQSxZQUFNLGdCQUFnQixnQkFBZ0IsS0FBSztBQUczQyxZQUFNLG1CQUFtQixLQUFLLElBQUksR0FBRyxFQUFFLG1CQUFtQixXQUFXLEdBQUc7QUFDeEUsWUFBTSx3QkFBd0IsS0FBSyxJQUFJLElBQUksRUFBRSxtQkFBbUIsaUJBQWlCLEVBQUUsbUJBQW1CLGFBQWEsSUFBSTtBQUV2SCxZQUFNLGFBQ0osTUFBTSxXQUFXLE1BQ2pCLE1BQU0sWUFBWSxNQUNsQixtQkFBbUIsUUFDbEIsRUFBRSxhQUFhLE1BQU07QUFFeEIsWUFBTSxjQUNKLE1BQU0sVUFBVSxJQUNoQixNQUFNLFlBQVksS0FDakIsRUFBRSxhQUFhLElBQU07QUFFeEIsWUFBTSxhQUNKLE1BQU0saUJBQWlCLE1BQ3ZCLE1BQU0sWUFBWSxNQUNsQixNQUFNLFdBQVcsTUFDakIsd0JBQXdCLE1BQ3hCLElBQUksaUJBQWlCO0FBRXZCLFlBQU0sUUFBMkI7QUFBQSxRQUMvQixHQUFHLEVBQUU7QUFBQSxRQUNMLGVBQWUsTUFBTSxLQUFLLE1BQU0sRUFBRSxjQUFjLGdCQUFnQixVQUFVLEdBQUcsSUFBSSxFQUFFO0FBQUEsUUFDbkYsZUFBZSxNQUFNLEtBQUssTUFBTSxFQUFFLGNBQWMsZ0JBQWdCLFdBQVcsR0FBRyxJQUFJLEVBQUU7QUFBQSxRQUNwRixZQUFZLE1BQU0sS0FBSyxNQUFNLEVBQUUsY0FBYyxhQUFhLFVBQVUsR0FBRyxJQUFJLEVBQUU7QUFBQSxRQUM3RSxlQUFlO0FBQUEsTUFDakI7QUFDQSxZQUFNLGdCQUFnQixnQkFBZ0IsS0FBSztBQUUzQyxhQUFPLEVBQUUsT0FBTyxNQUFNO0FBQUEsSUFDeEI7QUFBQSxJQUVPLG9CQUlMO0FBQ0EsVUFBSSxLQUFLLE1BQU0sV0FBVyxXQUFXO0FBQ25DLGVBQU8sRUFBRSxXQUFXLE9BQU8sbUJBQW1CLE9BQU8sZ0JBQWdCLEVBQUU7QUFBQSxNQUN6RTtBQUVBLFlBQU0sVUFBVSxLQUFLLE9BQU87QUFDNUIsWUFBTSxFQUFFLE9BQU8sTUFBTSxJQUFJLEtBQUsseUJBQXlCO0FBR3ZELGlCQUFXLFVBQVUsZ0JBQWdCO0FBQ25DLGFBQUssTUFBTSxtQkFBbUIsT0FBTyxFQUFFLEtBQUssS0FBSyxNQUFNLFlBQVksT0FBTyxFQUFFO0FBQUEsTUFDOUU7QUFFQSxXQUFLLE1BQU0sZ0JBQWdCO0FBQzNCLFdBQUssTUFBTSxnQkFBZ0I7QUFDM0IsV0FBSyxNQUFNLGNBQWM7QUFFekIsWUFBTSxTQUFTLEtBQUssT0FBTztBQUMzQixZQUFNLGlCQUFpQixVQUFVO0FBR2pDLFlBQU0sWUFBWSxLQUFLO0FBQUEsUUFDckI7QUFBQSxRQUNBLEtBQUssT0FBTyxLQUFLLFVBQVUsS0FBSyxNQUFNLGdCQUFnQixJQUFJLEtBQUssSUFBSSxHQUFHLGNBQWMsSUFBSSxFQUFFO0FBQUEsTUFDNUY7QUFDQSxXQUFLLE1BQU0sU0FBUztBQUVwQixZQUFNLGdCQUFnQixLQUFLLE1BQU0sZUFBZSxvQkFBb0I7QUFDcEUsV0FBSyxNQUFNLGFBQWE7QUFDeEIsV0FBSyxNQUFNLG1CQUFtQixDQUFDO0FBRS9CLFdBQUssTUFBTSxRQUFRLEtBQUs7QUFBQSxRQUN0QixZQUFZLEtBQUssTUFBTTtBQUFBLFFBQ3ZCLFdBQVcsTUFBTTtBQUFBLFFBQ2pCLFdBQVcsTUFBTTtBQUFBLFFBQ2pCLEtBQUs7QUFBQSxRQUNMLFlBQVksS0FBSyxNQUFNO0FBQUEsUUFDdkIsa0JBQWtCO0FBQUEsTUFDcEIsQ0FBQztBQUdELFdBQUssTUFBTSxjQUFjLEVBQUUsVUFBVSxHQUFHLFNBQVMsR0FBRyxXQUFXLEdBQUcsZ0JBQWdCLEVBQUU7QUFFcEYsVUFBSSxLQUFLLE1BQU0sY0FBYyxLQUFLLE1BQU0sZ0JBQWdCO0FBQ3RELGFBQUssTUFBTSxTQUFTO0FBQ3BCLGFBQUssTUFBTSxjQUFjO0FBQ3pCLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsZUFBTyxFQUFFLFdBQVcsTUFBTSxtQkFBbUIsT0FBTyxlQUFlO0FBQUEsTUFDckU7QUFFQSxZQUFNLE1BQU0sYUFBYSxLQUFLLE1BQU0sVUFBVTtBQUM5QyxZQUFNLGtCQUFrQixnQkFBZ0Isb0JBQW9CLGNBQWM7QUFDMUUsV0FBSyxNQUFNLGNBQWMsS0FBSztBQUFBLFFBQzVCO0FBQUEsUUFDQSx5QkFBeUIsSUFBSSxlQUFlO0FBQUEsTUFDOUM7QUFDQSxXQUFLLE1BQU0sa0JBQWtCLEtBQUssTUFBTTtBQUV4QyxhQUFPO0FBQUEsUUFDTCxXQUFXO0FBQUEsUUFDWCxtQkFBbUI7QUFBQSxRQUNuQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDdlRPLE1BQU0sb0JBQU4sTUFBd0I7QUFBQSxJQUNyQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFFMUQsZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN4RCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFFdEQsbUJBQW1CLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxJQUM5RCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUUxRCxlQUFlLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDcEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUU1QyxpQkFBaUIsU0FBUyxlQUFlLGlCQUFpQjtBQUFBLElBQzFELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFFNUMsZ0JBQWdCO0FBQUEsSUFFeEIsWUFDRSxLQUNBLEtBQ0Esc0JBQ0E7QUFDQSxXQUFLLE1BQU07QUFDWCxXQUFLLE1BQU07QUFDWCxXQUFLLHVCQUF1QjtBQUM1QixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLFdBQVc7QUFDaEIsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsYUFBbUI7QUFFekIsWUFBTSxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ3BELGVBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUN2QyxhQUFLLElBQUksZ0JBQWdCO0FBQ3pCLGFBQUssSUFBSSxZQUFZO0FBQ3JCLGFBQUssZUFBZSxJQUFJO0FBQUEsTUFDMUIsQ0FBQztBQUdELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGFBQUssSUFBSSxnQkFBZ0I7QUFDekIsYUFBSyxJQUFJLFVBQVU7QUFDbkIsYUFBSyxlQUFlLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDNUMsQ0FBQztBQUVELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGFBQUssSUFBSSxnQkFBZ0I7QUFDekIsYUFBSyxJQUFJLFVBQVU7QUFDbkIsWUFBSSxLQUFLLGlCQUFpQixlQUFlLFNBQVMsR0FBRztBQUNuRCxlQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFBQSxRQUM1QyxPQUFPO0FBQ0wsZUFBSyxpQkFBaUI7QUFDdEIsZUFBSyxtQkFBbUI7QUFBQSxRQUMxQjtBQUFBLE1BQ0YsQ0FBQztBQUdELFlBQU0sZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQzdELG1CQUFhLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsYUFBSyxJQUFJLGdCQUFnQjtBQUN6QixhQUFLLElBQUksVUFBVTtBQUNuQixhQUFLLElBQUksTUFBTSxJQUFJO0FBQ25CLGFBQUssZUFBZSxVQUFVLElBQUksUUFBUTtBQUMxQyxhQUFLLFFBQVEsVUFBVSxPQUFPLFFBQVE7QUFDdEMsYUFBSyxxQkFBcUIsS0FBSztBQUMvQixhQUFLLFFBQVE7QUFBQSxNQUNmLENBQUM7QUFHRCxXQUFLLFdBQVcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5QyxhQUFLLElBQUksZ0JBQWdCO0FBQ3pCLGFBQUssd0JBQXdCO0FBQUEsTUFDL0IsQ0FBQztBQUdELGVBQVMsaUJBQW9DLFVBQVUsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUN4RSxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZUFBSyxJQUFJLGdCQUFnQjtBQUN6QixnQkFBTSxRQUFRLElBQUksUUFBUTtBQUMxQixjQUFJLEtBQUssSUFBSSxjQUFjLEtBQUssR0FBRztBQUNqQyxpQkFBSyxJQUFJLFVBQVU7QUFDbkIsaUJBQUssUUFBUTtBQUNiLGdCQUFJLENBQUMsS0FBSyxJQUFJLE1BQU0saUJBQWlCLFdBQVcsR0FBRztBQUNqRCxtQkFBSyxJQUFJLE1BQU0saUJBQWlCLFdBQVcsSUFBSTtBQUMvQyxtQkFBSztBQUFBLGdCQUNIO0FBQUEsZ0JBQ0E7QUFBQSxnQkFDQTtBQUFBLGdCQUNBLG9EQUFvRCxhQUFhLEtBQUssRUFBRSxLQUFLO0FBQUEsZ0JBRTdFO0FBQUEsY0FDRjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSCxDQUFDO0FBR0QsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsYUFBSyxJQUFJLGdCQUFnQjtBQUN6QixjQUFNLFFBQVEsS0FBSyxJQUFJLFdBQVc7QUFDbEMsYUFBSyxRQUFRLGNBQWMsUUFBUSxVQUFVO0FBQUEsTUFDL0MsQ0FBQztBQUdELGVBQVMsZUFBZSxjQUFjLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN2RSxhQUFLLElBQUksZ0JBQWdCO0FBQ3pCLGFBQUssSUFBSSxVQUFVO0FBQ25CLGFBQUssaUJBQWlCLFVBQVUsT0FBTyxRQUFRO0FBQUEsTUFDakQsQ0FBQztBQUNELGVBQVMsZUFBZSxvQkFBb0IsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzdFLGFBQUssSUFBSSxVQUFVO0FBQ25CLGFBQUssaUJBQWlCLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDOUMsQ0FBQztBQUNELFdBQUssaUJBQWlCLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUNyRCxZQUFJLEVBQUUsV0FBVyxLQUFLLGtCQUFrQjtBQUN0QyxlQUFLLGlCQUFpQixVQUFVLElBQUksUUFBUTtBQUFBLFFBQzlDO0FBQUEsTUFDRixDQUFDO0FBR0QsZUFBUyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDeEMsY0FBTSxTQUFTLEVBQUU7QUFDakIsY0FBTSxVQUFVLE9BQU8sUUFBcUIsWUFBWTtBQUN4RCxZQUFJLFdBQVcsUUFBUSxRQUFRLE1BQU07QUFDbkMsZUFBSyxJQUFJLGdCQUFnQjtBQUN6QixlQUFLLElBQUksVUFBVTtBQUNuQixlQUFLLGdCQUFnQixRQUFRLFFBQVEsTUFBTSxPQUFPO0FBQ2xEO0FBQUEsUUFDRjtBQUNBLFlBQUksQ0FBQyxPQUFPLFFBQVEsZUFBZSxHQUFHO0FBQ3BDLGVBQUssWUFBWSxVQUFVLElBQUksUUFBUTtBQUFBLFFBQ3pDO0FBQUEsTUFDRixDQUFDO0FBRUQsZUFBUyxlQUFlLGVBQWUsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3hFLGFBQUssWUFBWSxVQUFVLElBQUksUUFBUTtBQUFBLE1BQ3pDLENBQUM7QUFHRCxhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEVBQUUsUUFBUSxVQUFVO0FBQ3RCLGVBQUssWUFBWSxVQUFVLElBQUksUUFBUTtBQUN2QyxlQUFLLGlCQUFpQixVQUFVLElBQUksUUFBUTtBQUM1QztBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssSUFBSSxNQUFNLFdBQVcsVUFBVztBQUN6QyxZQUFJLENBQUMsS0FBSyxjQUFjLFVBQVUsU0FBUyxRQUFRLEVBQUc7QUFFdEQsY0FBTSxTQUFtQztBQUFBLFVBQ3ZDLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLFlBQVk7QUFBQSxVQUNaLFNBQVM7QUFBQSxVQUNULEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxRQUNMO0FBQ0EsY0FBTSxTQUFTLE9BQU8sRUFBRSxHQUFHO0FBQzNCLFlBQUksUUFBUTtBQUNWLGVBQUssSUFBSSxnQkFBZ0I7QUFDekIsY0FBSSxLQUFLLElBQUksYUFBYSxRQUFRLENBQUMsR0FBRztBQUNwQyxpQkFBSyxJQUFJLFdBQVc7QUFDcEIsaUJBQUssUUFBUTtBQUFBLFVBQ2Y7QUFBQSxRQUNGLFdBQVcsRUFBRSxRQUFRLGVBQWUsRUFBRSxRQUFRLEtBQUs7QUFDakQsZUFBSyxJQUFJLGdCQUFnQjtBQUN6QixjQUFJLEtBQUssSUFBSSxhQUFhLFlBQVksRUFBRSxHQUFHO0FBQ3pDLGlCQUFLLElBQUksVUFBVTtBQUNuQixpQkFBSyxRQUFRO0FBQUEsVUFDZjtBQUFBLFFBQ0YsV0FBVyxFQUFFLFFBQVEsT0FBTyxTQUFTLGtCQUFrQixTQUFTLE1BQU07QUFDcEUsWUFBRSxlQUFlO0FBQ2pCLGVBQUssSUFBSSxnQkFBZ0I7QUFDekIsY0FBSSxLQUFLLElBQUksYUFBYSxhQUFhLENBQUMsR0FBRztBQUN6QyxpQkFBSyxJQUFJLFdBQVc7QUFDcEIsaUJBQUssUUFBUTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sZUFBZSxjQUE2QjtBQUNqRCxXQUFLLElBQUksTUFBTTtBQUNmLFdBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxXQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFDMUMsV0FBSyxRQUFRLFVBQVUsT0FBTyxRQUFRO0FBQ3RDLFdBQUsscUJBQXFCLEtBQUs7QUFDL0IsV0FBSyxRQUFRO0FBRWIsVUFBSSxnQkFBZ0IsQ0FBQyxLQUFLLElBQUksTUFBTSxpQkFBaUIsVUFBVSxHQUFHO0FBQ2hFLGFBQUssSUFBSSxNQUFNLGlCQUFpQixVQUFVLElBQUk7QUFDOUMsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxtQkFBbUI7QUFBQSxNQUMxQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxZQUFNLE9BQU8sZUFBZSxLQUFLLGFBQWE7QUFDOUMsVUFBSSxDQUFDLE1BQU07QUFDVCxhQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFDMUM7QUFBQSxNQUNGO0FBRUEsWUFBTSxhQUFhO0FBQUEsUUFDakI7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFFQSxXQUFLLFNBQVMsY0FBYyxTQUFTLEtBQUssZ0JBQWdCLENBQUMsTUFBTSxlQUFlLE1BQU07QUFDdEYsV0FBSyxTQUFTLGNBQWMsS0FBSztBQUNqQyxXQUFLLFFBQVEsY0FBYyxXQUFXLEtBQUssYUFBYSxLQUFLLEtBQUs7QUFDbEUsV0FBSyxRQUFRLGNBQ1gsS0FBSyxrQkFBa0IsZUFBZSxTQUFTLElBQUksZ0JBQVc7QUFDaEUsV0FBSyxlQUFlLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDL0M7QUFBQSxJQUVPLDBCQUFnQztBQUNyQyxZQUFNLFNBQVMsS0FBSyxJQUFJLGtCQUFrQjtBQUMxQyxXQUFLLFFBQVE7QUFFYixVQUFJLE9BQU8sV0FBVztBQUNwQixhQUFLLElBQUksY0FBYztBQUN2QixhQUFLLHFCQUFxQixJQUFJO0FBQzlCLGFBQUssa0JBQWtCO0FBQ3ZCO0FBQUEsTUFDRjtBQUVBLFVBQUksT0FBTyxtQkFBbUI7QUFDNUIsYUFBSyxJQUFJLGFBQWE7QUFDdEIsYUFBSyxxQkFBcUIsS0FBSztBQUMvQixhQUFLLGtCQUFrQjtBQUN2QjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLGNBQWMsT0FBTyxrQkFBa0I7QUFDN0MsVUFBSSxhQUFhO0FBQ2YsYUFBSyxJQUFJLGNBQWM7QUFBQSxNQUN6QixPQUFPO0FBQ0wsYUFBSyxJQUFJLFlBQVk7QUFBQSxNQUN2QjtBQUNBLFdBQUsscUJBQXFCLFdBQVc7QUFHckMsVUFDRSxLQUFLLElBQUksTUFBTSxlQUFlLEtBQzlCLENBQUMsS0FBSyxJQUFJLE1BQU0saUJBQWlCLGlCQUFpQixHQUNsRDtBQUNBLGFBQUssSUFBSSxNQUFNLGlCQUFpQixpQkFBaUIsSUFBSTtBQUNyRCxhQUFLO0FBQUEsVUFDSDtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFVBRUE7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxZQUFNLEtBQUs7QUFDWCxXQUFLLFdBQVcsWUFBWTtBQUM1QixXQUFLLFdBQVcsY0FBYyxHQUFHO0FBQ2pDLFdBQUssV0FBVyxjQUFjLEdBQUc7QUFDakMsV0FBSyxVQUFVLFlBQ2IsTUFBTSxHQUFHLFdBQVc7QUFHdEIsV0FBSyxhQUFhLFlBQVk7QUFDOUIsaUJBQVcsVUFBVSxHQUFHLFNBQVM7QUFDL0IsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVksOEJBQThCLE9BQU8sS0FBSyxzQ0FBc0MsT0FBTyxhQUFhO0FBQ3BILFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxlQUFLLElBQUksVUFBVTtBQUNuQixlQUFLLElBQUksb0JBQW9CLE1BQU07QUFDbkMsZUFBSyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQ3pDLGVBQUssUUFBUTtBQUNiLGVBQUs7QUFBQSxZQUNIO0FBQUEsWUFDQTtBQUFBLFlBQ0E7QUFBQSxZQUNBLE1BQU0sT0FBTyxXQUFXO0FBQUEsWUFDeEI7QUFBQSxVQUNGO0FBQUEsUUFDRixDQUFDO0FBQ0QsYUFBSyxhQUFhLFlBQVksR0FBRztBQUFBLE1BQ25DO0FBRUEsV0FBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDOUM7QUFBQSxJQUVRLHFCQUNOLE9BQ0EsWUFDQSxPQUNBLFVBQ0EsU0FDTTtBQUNOLFdBQUssV0FBVyxZQUFZLGVBQWUsVUFBVTtBQUNyRCxXQUFLLFdBQVcsY0FBYztBQUM5QixXQUFLLFdBQVcsY0FBYztBQUM5QixXQUFLLFVBQVUsWUFBWSxHQUFHLFFBQVEsOEJBQThCLE9BQU87QUFDM0UsV0FBSyxhQUFhLFlBQVk7QUFFOUIsWUFBTSxRQUFRLFNBQVMsY0FBYyxRQUFRO0FBQzdDLFlBQU0sT0FBTztBQUNiLFlBQU0sWUFBWTtBQUNsQixZQUFNLGNBQWM7QUFDcEIsWUFBTSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3BDLGFBQUssSUFBSSxVQUFVO0FBQ25CLGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUFBLE1BQzNDLENBQUM7QUFDRCxXQUFLLGFBQWEsWUFBWSxLQUFLO0FBQ25DLFdBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUFBLElBQzlDO0FBQUEsSUFFUSxvQkFBMEI7QUFDaEMsWUFBTSxJQUFJLEtBQUssSUFBSTtBQUNuQixZQUFNLFdBQVcsRUFBRSxRQUFRLENBQUMsR0FBRyxPQUFPO0FBQ3RDLFlBQU0sU0FBUyxLQUFLLElBQUksT0FBTztBQUMvQixZQUFNLFdBQVcsV0FBVztBQUU1QixVQUFJLFFBQVE7QUFDWixVQUFJLFdBQVc7QUFDZixVQUFJLFVBQVUsSUFBSTtBQUNoQixnQkFBUTtBQUNSLG1CQUFXO0FBQUEsTUFDYixXQUFXLFVBQVUsSUFBSTtBQUN2QixnQkFBUTtBQUNSLG1CQUFXO0FBQUEsTUFDYixXQUFXLFVBQVUsSUFBSTtBQUN2QixnQkFBUTtBQUNSLG1CQUFXO0FBQUEsTUFDYixPQUFPO0FBQ0wsZ0JBQVE7QUFDUixtQkFBVztBQUFBLE1BQ2I7QUFFQSxlQUFTLGVBQWUsZUFBZSxFQUFHLGNBQWMsd0NBQXFDLEtBQUs7QUFDbEcsZUFBUyxlQUFlLGlCQUFpQixFQUFHLGNBQWM7QUFFMUQsWUFBTSxZQUFZLGVBQWUsTUFBTSxFQUFFO0FBQUEsUUFDdkMsQ0FBQyxHQUFHLE1BQU0sRUFBRSxtQkFBbUIsRUFBRSxFQUFFLElBQUksRUFBRSxtQkFBbUIsRUFBRSxFQUFFO0FBQUEsTUFDbEUsRUFBRSxDQUFDO0FBRUgsZUFBUyxlQUFlLGlCQUFpQixFQUFHLFlBQVk7QUFBQTtBQUFBO0FBQUEsK0NBR2IsUUFBUSxXQUFNLE1BQU07QUFBQSwyREFDUixZQUFZLElBQUksU0FBSSxRQUFRLEtBQUssSUFBSSxLQUFLLElBQUksUUFBUSxDQUFDLEVBQUU7QUFBQTtBQUFBO0FBQUEsK0NBR3JFLEVBQUUsY0FBYyxhQUFhO0FBQUE7QUFBQTtBQUFBO0FBQUEsK0NBSTdCLEVBQUUsS0FBSztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsNERBUU0sVUFBVSxJQUFJLFlBQVksVUFBVSxJQUFJLGNBQWMsRUFBRSxtQkFBbUIsVUFBVSxFQUFFLENBQUMseUJBQW9CLFVBQVUsYUFBYTtBQUFBLHVEQUN4SSxFQUFFLG9CQUFvQiw2RUFBNkU7QUFBQTtBQUFBO0FBQUE7QUFLdEosV0FBSyxlQUFlLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDL0M7QUFBQSxJQUVRLHNCQUE0QjtBQUNsQyxXQUFLLGFBQWEsWUFBWSxPQUFPLE9BQU8sY0FBYyxFQUN2RDtBQUFBLFFBQ0MsQ0FBQyxNQUFNO0FBQUE7QUFBQSx1Q0FFd0IsRUFBRSxJQUFJO0FBQUEsc0NBQ1AsRUFBRSxVQUFVO0FBQUEscUNBQ2IsRUFBRSxPQUFPO0FBQUE7QUFBQSxNQUV4QyxFQUNDLEtBQUssRUFBRTtBQUFBLElBQ1o7QUFBQSxJQUVRLGdCQUFnQixRQUFnQixRQUEyQjtBQUNqRSxZQUFNLE9BQU8sZUFBZSxNQUFNO0FBQ2xDLFVBQUksQ0FBQyxLQUFNO0FBRVgsV0FBSyxhQUFhLGNBQWMsS0FBSztBQUNyQyxXQUFLLFlBQVksY0FBYyxLQUFLO0FBQ3BDLFdBQUssZUFBZSxjQUFjLEtBQUs7QUFFdkMsV0FBSyxZQUFZLFVBQVUsT0FBTyxRQUFRO0FBQzFDLFlBQU0sT0FBTyxPQUFPLHNCQUFzQjtBQUMxQyxZQUFNLFVBQVUsS0FBSyxZQUFZLHNCQUFzQjtBQUN2RCxZQUFNLE9BQU8sS0FBSztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxLQUFLLElBQUksT0FBTyxhQUFhLFFBQVEsUUFBUSxJQUFJLEtBQUssSUFBSTtBQUFBLE1BQzVEO0FBQ0EsWUFBTSxNQUNKLEtBQUssU0FBUyxRQUFRLFNBQVMsS0FBSyxPQUFPLGNBQ3ZDLEtBQUssU0FBUyxJQUNkLEtBQUssSUFBSSxJQUFJLEtBQUssTUFBTSxRQUFRLFNBQVMsQ0FBQztBQUVoRCxXQUFLLFlBQVksTUFBTSxPQUFPLEdBQUcsSUFBSTtBQUNyQyxXQUFLLFlBQVksTUFBTSxNQUFNLEdBQUcsR0FBRztBQUFBLElBQ3JDO0FBQUEsSUFFTyxVQUFnQjtBQUNyQixZQUFNLElBQUksS0FBSyxJQUFJO0FBQ25CLFlBQU0sTUFBTSxLQUFLLElBQUksT0FBTztBQUM1QixZQUFNLE1BQU0sYUFBYSxFQUFFLFVBQVU7QUFHckMsZUFBUyxlQUFlLGNBQWMsRUFBRyxjQUFjLE9BQU8sRUFBRSxVQUFVLE1BQU0sRUFBRSxjQUFjO0FBQ2hHLFlBQU0sV0FBVyxTQUFTLGVBQWUsa0JBQWtCO0FBQzNELFVBQUksRUFBRSxZQUFZO0FBQ2hCLGlCQUFTLGNBQWM7QUFDdkIsaUJBQVMsWUFBWTtBQUFBLE1BQ3ZCLE9BQU87QUFDTCxpQkFBUyxjQUFjO0FBQ3ZCLGlCQUFTLFlBQVk7QUFBQSxNQUN2QjtBQUVBLGVBQVMsZUFBZSxZQUFZLEVBQUcsY0FBYyxJQUFJLEVBQUUsZUFBZTtBQUMxRSxlQUFTLGVBQWUsbUJBQW1CLEVBQUcsY0FBYyxJQUFJLEVBQUUsZUFBZTtBQUVqRixZQUFNLFFBQVEsU0FBUyxlQUFlLFNBQVM7QUFDL0MsWUFBTSxjQUFjLEdBQUcsR0FBRztBQUMxQixZQUFNLFlBQVkscUJBQ2hCLE9BQU8sS0FBSyxhQUFhLE9BQU8sS0FBSyxZQUFZLFVBQ25EO0FBRUEsZUFBUyxlQUFlLFNBQVMsRUFBRyxjQUFjLEdBQUcsSUFBSSxXQUFXO0FBQ3BFLGVBQVMsZUFBZSxrQkFBa0IsRUFBRyxjQUFjLEdBQUcsSUFBSSxNQUFNLE1BQU0sR0FBRyxFQUFFLENBQUMsQ0FBQyxTQUNuRixJQUFJLGdCQUFnQixJQUFJLEtBQUssSUFBSSxZQUFZLE1BQU0sS0FBSyxLQUFLLElBQUksSUFBSSxZQUFZLENBQUMsR0FDcEY7QUFDQSxlQUFTLGVBQWUsbUJBQW1CLEVBQUcsY0FBYyxJQUFJO0FBRWhFLGVBQVMsaUJBQW9DLFVBQVUsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUN4RSxZQUFJLFVBQVUsT0FBTyxVQUFVLElBQUksUUFBUSxRQUFRLEVBQUUsVUFBVTtBQUFBLE1BQ2pFLENBQUM7QUFHRCxXQUFLLHFCQUFxQixLQUFLLEVBQUUsY0FBYyxlQUFlLEVBQUUsY0FBYyxlQUFlLEVBQUUsY0FBYyxlQUFlLEVBQUUsY0FBYyxVQUFVO0FBQ3RKLFdBQUsscUJBQXFCLEtBQUssRUFBRSxjQUFjLGVBQWUsRUFBRSxjQUFjLGVBQWUsRUFBRSxjQUFjLGVBQWUsRUFBRSxjQUFjLFVBQVU7QUFFdEosWUFBTSxVQUFVLG1CQUFtQixFQUFFLFVBQVUsS0FBSyxtQkFBbUIsQ0FBQztBQUN4RSxlQUFTLGVBQWUsU0FBUyxFQUFHLGNBQWMsUUFBUTtBQUMxRCxlQUFTLGVBQWUsU0FBUyxFQUFHLGNBQ2xDLEVBQUUsY0FBYyxpQkFBaUIsTUFBTSxFQUFFLGtCQUFrQixFQUFFLGNBQ3pELFFBQVEsUUFDUixRQUFRO0FBR2QsV0FBSyxjQUFjO0FBR25CLFVBQUksRUFBRSxjQUFjLEVBQUUsZ0JBQWdCO0FBQ3BDLGFBQUssV0FBVyxjQUFjO0FBQzlCLGFBQUssV0FBVyxXQUFXO0FBQUEsTUFDN0IsV0FBVyxFQUFFLGVBQWUsRUFBRSxpQkFBaUIsR0FBRztBQUNoRCxhQUFLLFdBQVcsY0FBYztBQUM5QixhQUFLLFdBQVcsV0FBVztBQUFBLE1BQzdCLE9BQU87QUFDTCxhQUFLLFdBQVcsY0FBYyx1QkFBdUIsRUFBRSxhQUFhLENBQUM7QUFDckUsYUFBSyxXQUFXLFdBQVc7QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHFCQUNOLEtBQ0EsT0FDQSxRQUNBLFNBQ0EsUUFDTTtBQUNOLGVBQVMsZUFBZSxTQUFTLEdBQUcsRUFBRSxFQUFHLGNBQWMsR0FBRyxLQUFLO0FBQy9ELE1BQUMsU0FBUyxlQUFlLE9BQU8sR0FBRyxTQUFTLEVBQWtCLE1BQU0sUUFBUSxHQUFHLE1BQU07QUFDckYsZUFBUyxlQUFlLE9BQU8sR0FBRyxTQUFTLEVBQUcsY0FBYyxHQUFHLE1BQU07QUFDckUsTUFBQyxTQUFTLGVBQWUsT0FBTyxHQUFHLFVBQVUsRUFBa0IsTUFBTSxRQUFRLEdBQUcsT0FBTztBQUN2RixlQUFTLGVBQWUsT0FBTyxHQUFHLFVBQVUsRUFBRyxjQUFjLEdBQUcsT0FBTztBQUN2RSxNQUFDLFNBQVMsZUFBZSxPQUFPLEdBQUcsU0FBUyxFQUFrQixNQUFNLFFBQVEsR0FBRyxNQUFNO0FBQ3JGLGVBQVMsZUFBZSxPQUFPLEdBQUcsU0FBUyxFQUFHLGNBQWMsR0FBRyxNQUFNO0FBQUEsSUFDdkU7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixZQUFNLElBQUksS0FBSyxJQUFJO0FBQ25CLFdBQUssYUFBYSxZQUFZO0FBRTlCLGlCQUFXLEtBQUssZ0JBQWdCO0FBQzlCLGNBQU0sU0FBUyxFQUFFLGFBQWEsRUFBRTtBQUNoQyxjQUFNLE1BQU0sRUFBRSxZQUFZLEVBQUUsRUFBRTtBQUM5QixjQUFNLE9BQU8sU0FBUyxjQUFjLEtBQUs7QUFDekMsYUFBSyxZQUFZLGNBQWMsU0FBUyxZQUFZLEVBQUUsR0FBRyxNQUFNLElBQUksY0FBYyxFQUFFO0FBRW5GLGNBQU0sV0FBVyxNQUFNO0FBQUEsVUFBSyxFQUFFLFFBQVEsRUFBRSxlQUFlO0FBQUEsVUFBRyxDQUFDLEdBQUcsTUFDNUQsbUJBQW1CLElBQUksTUFBTSxZQUFZLEVBQUU7QUFBQSxRQUM3QyxFQUFFLEtBQUssRUFBRTtBQUVULGFBQUssWUFBWTtBQUFBO0FBQUE7QUFBQSwyREFHb0MsRUFBRSxJQUFJO0FBQUEsd0NBQ3pCLEVBQUUsSUFBSTtBQUFBO0FBQUEsMkNBRUgsU0FBUyxPQUFPLEVBQUUsU0FBUyxLQUFLLElBQUksRUFBRSxZQUFZLFVBQVU7QUFBQTtBQUFBLGlDQUV0RSxFQUFFLFNBQVM7QUFBQTtBQUFBLHdEQUVZLFFBQVE7QUFBQTtBQUFBLG9EQUVaLEVBQUUsRUFBRSx3REFBd0QsRUFBRSxJQUFJLEtBQUssQ0FBQyxLQUFLLElBQUksZ0JBQWdCLEVBQUUsSUFBSSxFQUFFLElBQUksYUFBYSxFQUFFO0FBQUEsMkNBQ3JJLE1BQU0sRUFBRSxZQUFZO0FBQUEsb0RBQ1gsRUFBRSxFQUFFLHVEQUF1RCxFQUFFLElBQUksS0FBSyxDQUFDLEtBQUssSUFBSSxnQkFBZ0IsRUFBRSxJQUFJLENBQUMsSUFBSSxhQUFhLEVBQUU7QUFBQTtBQUFBO0FBQUE7QUFLeEssYUFBSyxpQkFBb0MsV0FBVyxFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQ3JFLGNBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxpQkFBSyxJQUFJLGdCQUFnQjtBQUN6QixrQkFBTSxNQUFNLElBQUksUUFBUTtBQUN4QixrQkFBTSxRQUFRLE9BQU8sSUFBSSxRQUFRLEtBQUs7QUFDdEMsZ0JBQUksS0FBSyxJQUFJLGFBQWEsS0FBSyxLQUFLLEdBQUc7QUFDckMsa0JBQUksUUFBUSxFQUFHLE1BQUssSUFBSSxXQUFXO0FBQUEsa0JBQzlCLE1BQUssSUFBSSxVQUFVO0FBQ3hCLG1CQUFLLFFBQVE7QUFBQSxZQUNmO0FBQUEsVUFDRixDQUFDO0FBQUEsUUFDSCxDQUFDO0FBRUQsYUFBSyxhQUFhLFlBQVksSUFBSTtBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ2prQkEsaUJBQWUsWUFBMkI7QUFFeEMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sUUFBUSxLQUFLO0FBQUEsVUFDakIsU0FBUyxNQUFNO0FBQUEsVUFDZixJQUFJLFFBQVEsQ0FBQyxZQUFZLFdBQVcsU0FBUyxHQUFHLENBQUM7QUFBQSxRQUNuRCxDQUFDO0FBQUEsTUFDSCxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsWUFBWTtBQUFBLE1BQ3hCLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGdCQUFnQjtBQUFBLElBQ2xCLENBQUM7QUFFRCxRQUFJLGNBQWM7QUFDbEIsUUFBSSxhQUFhO0FBRWpCLFVBQU0scUJBQXFCLE1BQVk7QUFDckMsWUFBTSxPQUFPO0FBQ2IsVUFBSSxDQUFDLGFBQWE7QUFDaEIsc0JBQWM7QUFDZCxhQUFLLE1BQ0YsS0FBSztBQUFBLFVBQ0osS0FBSztBQUFBLFVBQ0wsT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsU0FBUztBQUFBLFVBQ1QsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFFBQ2IsQ0FBQyxFQUNBLEtBQUssTUFBTTtBQUNWLGNBQUksQ0FBQyxZQUFZO0FBQ2YseUJBQWE7QUFDYixrQkFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsVUFDaEU7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNMLFdBQVcsQ0FBQyxZQUFZO0FBQ3RCLHFCQUFhO0FBQ2IsY0FBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDaEU7QUFBQSxJQUNGO0FBRUEsVUFBTSxNQUFNLElBQUksZ0JBQWdCO0FBQ2hDLFVBQU0sU0FBUyxTQUFTLGVBQWUsY0FBYztBQUNyRCxVQUFNLFlBQVksU0FBUyxlQUFlLG1CQUFtQjtBQUM3RCxVQUFNLFdBQVcsSUFBSSxzQkFBc0IsUUFBUSxXQUFXLEdBQUc7QUFFakUsVUFBTSxLQUFLLElBQUk7QUFBQSxNQUNiO0FBQUEsTUFDQTtBQUFBLFFBQ0UsaUJBQWlCO0FBQUEsUUFDakIsV0FBVyxNQUFNLE1BQU0sUUFBUSxTQUFTLEVBQUUsUUFBUSxNQUFNLFFBQVEsS0FBSyxDQUFDO0FBQUEsUUFDdEUsWUFBWSxNQUFNLE1BQU0sUUFBUSxVQUFVLEVBQUUsUUFBUSxNQUFNLFFBQVEsS0FBSyxDQUFDO0FBQUEsUUFDeEUsYUFBYSxNQUFNLE1BQU0sUUFBUSxXQUFXLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxRQUM1RCxjQUFjLE1BQU0sTUFBTSxRQUFRLFlBQVksRUFBRSxRQUFRLEtBQUssQ0FBQztBQUFBLFFBQzlELGVBQWUsTUFBTSxNQUFNLFFBQVEsYUFBYSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsUUFDaEUsWUFBWSxNQUFNLE1BQU0sV0FBVztBQUFBLFFBQ25DLFNBQVMsTUFBTSxNQUFNLFFBQVE7QUFBQSxNQUMvQjtBQUFBLE1BQ0EsQ0FBQyxjQUF1QjtBQUN0QixpQkFBUywyQkFBMkIsU0FBUztBQUFBLE1BQy9DO0FBQUEsSUFDRjtBQUdBLFVBQU0sVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNsRCxRQUFJLFdBQVcsTUFBTSxRQUFRLEdBQUc7QUFDOUIsY0FBUSxjQUFjO0FBQUEsSUFDeEI7QUFFQSxRQUFJLFNBQVM7QUFDYixRQUFJLFNBQVMsWUFBWSxJQUFJO0FBRTdCLFVBQU0sWUFBWSxDQUFDLE9BQXFCO0FBQ3RDLFVBQUksQ0FBQyxRQUFRO0FBQ1gsaUJBQVMsT0FBTyxFQUFFO0FBQUEsTUFDcEI7QUFDQSxlQUFTLE9BQU87QUFDaEIsdUJBQWlCO0FBQUEsSUFDbkI7QUFFQSxVQUFNLE9BQU8sQ0FBQyxPQUFxQjtBQUNqQyxZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE9BQVEsS0FBSyxVQUFVLEdBQUksQ0FBQztBQUMvRCxlQUFTO0FBQ1QsZ0JBQVUsRUFBRTtBQUNaLDRCQUFzQixJQUFJO0FBQUEsSUFDNUI7QUFFQSxVQUFNLGVBQWUsTUFBWTtBQUMvQixlQUFTLE9BQU87QUFDaEIsZUFBUyxPQUFPO0FBQUEsSUFDbEI7QUFDQSxXQUFPLGlCQUFpQixVQUFVLFlBQVk7QUFFOUMsVUFBTSxtQkFBbUIsTUFBWTtBQUNuQyxZQUFNLElBQUksSUFBSTtBQUNkLFVBQUksQ0FBQyxPQUFPLEtBQU07QUFDbEIsYUFBTyxLQUFLLFFBQVE7QUFBQSxRQUNsQixRQUFRLEVBQUU7QUFBQSxRQUNWLE9BQU8sRUFBRTtBQUFBLFFBQ1QsT0FBTyxLQUFLLElBQUksR0FBRyxFQUFFLGlCQUFpQixFQUFFLGFBQWEsQ0FBQztBQUFBLFFBQ3RELFlBQVksRUFBRTtBQUFBLFFBQ2QsS0FBSyxJQUFJLE9BQU87QUFBQSxRQUNoQixRQUFRLEVBQUU7QUFBQSxRQUNWLFFBQVE7QUFBQSxVQUNOLFdBQVcsRUFBRSxjQUFjO0FBQUEsVUFDM0IsV0FBVyxFQUFFLGNBQWM7QUFBQSxVQUMzQixZQUFZLEVBQUU7QUFBQSxRQUNoQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQUEsTUFDWixPQUFPO0FBQUEsUUFDTCxRQUFRLElBQUksTUFBTTtBQUFBLFFBQ2xCLE9BQU8sSUFBSSxNQUFNO0FBQUEsUUFDakIsT0FBTyxJQUFJLE1BQU07QUFBQSxRQUNqQixZQUFZLElBQUksTUFBTTtBQUFBLFFBQ3RCLEtBQUssSUFBSSxPQUFPO0FBQUEsUUFDaEIsUUFBUSxJQUFJLE1BQU07QUFBQSxRQUNsQixRQUFRO0FBQUEsVUFDTixXQUFXLElBQUksTUFBTSxjQUFjO0FBQUEsVUFDbkMsV0FBVyxJQUFJLE1BQU0sY0FBYztBQUFBLFVBQ25DLFlBQVksSUFBSSxNQUFNO0FBQUEsUUFDeEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLG9CQUFVLElBQUksRUFBRTtBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGlCQUFTO0FBQUEsTUFDWDtBQUFBLE1BQ0EsU0FBUztBQUNQLGlCQUFTO0FBQ1QsaUJBQVMsWUFBWSxJQUFJO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFDTixXQUFHLGVBQWUsS0FBSztBQUN2Qix5QkFBaUI7QUFBQSxNQUNuQjtBQUFBLE1BQ0Esb0JBQW9CO0FBQ2xCLFdBQUcsd0JBQXdCO0FBQzNCLHlCQUFpQjtBQUFBLE1BQ25CO0FBQUEsSUFDRjtBQUVBLHFCQUFpQjtBQUNqQiwwQkFBc0IsSUFBSTtBQUFBLEVBQzVCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogW10KfQo=
