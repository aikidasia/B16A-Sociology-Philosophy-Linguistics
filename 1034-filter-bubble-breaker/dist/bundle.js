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
  var audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.55,
    muteStorageKey: "fbb_muted",
    defaultSfxMinGapMs: 45
  });
  var bgmLoaded = false;
  var bgmStarted = false;
  var lastAlarmMs = 0;
  var lastTickMs = 0;
  async function initAudio() {
    try {
      const res = await audio.load({
        bgm: "assets/audio/civic_bgm.mp3"
      });
      bgmLoaded = res.loaded.includes("bgm");
    } catch {
      bgmLoaded = false;
    }
  }
  function unlockAndStartBgm() {
    audio.unlock();
    if (bgmLoaded && !bgmStarted) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }
  function toggleMute() {
    audio.unlock();
    audio.toggleMute();
    return audio.isMuted();
  }
  function isMuted() {
    return audio.isMuted();
  }
  function playTone(freq, duration, type, gainPeak, endFreq) {
    const ctx = audio.context;
    const dest = audio.sfxGain;
    if (!ctx || !dest || audio.isMuted() || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== void 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(1e-4, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
  function playSliderTick(value) {
    const now = performance.now();
    if (now - lastTickMs < 40) return;
    lastTickMs = now;
    const freq = 260 + value * 3.8;
    playTone(freq, 0.045, "triangle", 0.14);
  }
  function playPostChime(tone) {
    if (tone === "constructive" || tone === "factcheck") {
      playTone(587.33, 0.12, "sine", 0.12, 880);
    } else if (tone === "outrage") {
      playTone(190, 0.14, "sawtooth", 0.07, 130);
    } else {
      playTone(420, 0.07, "sine", 0.06);
    }
  }
  function playSpotlightChime() {
    playTone(523.25, 0.16, "triangle", 0.22);
    setTimeout(() => playTone(659.25, 0.18, "triangle", 0.2), 90);
    setTimeout(() => playTone(783.99, 0.28, "sine", 0.22), 180);
  }
  function playToolActivate() {
    playTone(392, 0.12, "sine", 0.2, 784);
    setTimeout(() => playTone(784, 0.2, "triangle", 0.18, 1046.5), 100);
  }
  function playDayComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, 0.22, "triangle", 0.2), i * 95);
    });
  }
  function playShutdown() {
    playTone(320, 0.35, "sawtooth", 0.16, 85);
  }
  function playGlitchAlarm(intensity) {
    const now = performance.now();
    const interval = Math.max(750, 1800 - intensity * 900);
    if (now - lastAlarmMs < interval) return;
    lastAlarmMs = now;
    playTone(460, 0.11, "square", 0.055 * Math.min(1, intensity + 0.3), 310);
  }

  // src/data.ts
  var CONCEPTS = {
    engagement: {
      id: "engagement",
      title: "Engagement Optimization",
      subtitle: "Why feeds love strong emotions",
      body: "Most social-media algorithms try to maximize Watch-Time\u2014keeping eyes glued to the screen. Posts that spark anger or shock get more clicks and replies, so a pure Watch-Time algorithm accidentally boosts outrage over calm facts.",
      tip: "Family Tip: If a headline makes your heart race right away, pause! Ask whether it was written to inform you or just keep you scrolling."
    },
    filter_bubble: {
      id: "filter_bubble",
      title: "Filter Bubbles & Echo Chambers",
      subtitle: "When two neighbors see totally different worlds",
      body: 'When Viewpoint Diversity is low, an algorithm only shows people posts they already agree with. That creates a "filter bubble"\u2014and when everyone inside repeats the same fears without hearing other neighbors, it becomes an "echo chamber."',
      tip: "In-Game Tip: Raise Viewpoint Diversity to build a bridge between the Echo Stream and Town Commons."
    },
    fact_check: {
      id: "fact_check",
      title: "Fact-Check Spotlight",
      subtitle: "Slowing down viral rumors",
      body: "When town Polarization crosses 65%, misleading viral rumors spread faster than corrections. The Fact-Check Spotlight highlights a suspicious claim so you can inspect the evidence and boost verified local reporting.",
      tip: "Real-World Habit: Before sharing a dramatic claim, check if at least two independent, trustworthy local sources confirm it."
    },
    civic_unrest: {
      id: "civic_unrest",
      title: "Civic Unrest & Trust Collapse",
      subtitle: "Why healthy dialogue matters for growth",
      body: "If Polarization stays high or Community Trust drops too low, frustrated neighbors start protesting the platform itself. Civic Unrest blocks Feed Growth\u2014and if Unrest reaches 100%, the town shuts the feed down!",
      tip: "In-Game Tip: Lower Watch-Time slightly and raise Credibility + Diversity to calm tensions quickly."
    },
    tool_audit: {
      id: "tool_audit",
      title: "New Tool: Source Credibility Audit",
      subtitle: "Real-World Media Literacy Workflow",
      body: "Just like real journalists and librarians check who funded or wrote an article, Source Audit scans trending Willowbrook posts, labels unverified rumors, boosts Community Trust (+14), and drops Polarization (-10).",
      tip: "Click SOURCE AUDIT in the center console whenever rumors start heating up!"
    },
    tool_bridge: {
      id: "tool_bridge",
      title: "New Tool: Civic Town Hall Bridge",
      subtitle: "Connecting separated communities",
      body: "Civic Town Hall Bridge highlights respectful, fact-based stories shared across BOTH feeds at once. It rapidly lowers Polarization (-16) and unlocks healthy Feed Growth (+10) by showing neighbors their shared goals.",
      tip: "Click TOWN BRIDGE to pull Willowbrook out of an echo chamber fast!"
    },
    tool_report: {
      id: "tool_report",
      title: "New Tool: Algorithmic Transparency Report",
      subtitle: "Open rules build lasting public trust",
      body: "When a platform openly explains how its recommendation weights work, families and students trust it more. Publishing a Transparency Report cools Civic Unrest (-18), boosts Trust (+10), and shields the town for 12 seconds.",
      tip: "Use TRANSPARENCY during Day 5 rumor waves to protect Willowbrook through the final vote!"
    }
  };
  var TUTORIAL_STEPS = [
    {
      title: "Welcome to Willowbrook!",
      subtitle: "Step 1 of 4 \u2014 Your Civic-Media Mission",
      body: "Hi! I am Samira Vega. You are now Willowbrook's civic-media technologist. Over the next 5 Civic Days, you will tune our town's social-feed algorithm so neighbors stay informed instead of splitting into angry echo chambers.",
      tip: "Goal: Guide Willowbrook through all 5 days with healthy Community Trust and low Polarization."
    },
    {
      title: "Tune the Algorithm Sliders",
      subtitle: "Step 2 of 4 \u2014 Watch-Time vs. Credibility & Diversity",
      body: "Watch-Time grows the feed quickly, but pushing it too high amplifies outrage. Credibility boosts verified facts and Community Trust. Viewpoint Diversity bridges both feeds and lowers Polarization.",
      tip: "Try keeping Watch-Time moderate while raising Credibility and Viewpoint Diversity!",
      highlightId: "section-sliders"
    },
    {
      title: "Watch the Balance Scale & Gauges",
      subtitle: "Step 3 of 4 \u2014 The Fulcrum Motif",
      body: "The glowing Balance Scale tilts toward Outrage when Watch-Time dominates, or stays level in the Civic Balance Zone when weights are healthy. If Polarization crosses 65%, glitch warnings trigger and Civic Unrest begins rising!",
      tip: "Warning: If Civic Unrest reaches 60%, protests block Feed Growth. At 100%, the feed shuts down!",
      highlightId: "section-gauges"
    },
    {
      title: "Read Both Live Town Feeds",
      subtitle: "Step 4 of 4 \u2014 Burst the Filter Bubble",
      body: "Watch the Echo Stream (left) and Town Commons (right) react in real time to your sliders. You will also unlock real-world media-literacy tools on Days 3\u20135. Ready to tune Willowbrook's algorithm?",
      tip: "Click LET'S BEGIN to start Day 1: Willowbrook Park Budget!",
      highlightId: "section-fulcrum"
    }
  ];
  var DAY_SCENARIOS = [
    {
      day: 1,
      topic: "Willowbrook Park Budget",
      durationSeconds: 38,
      introSummary: "Willowbrook is debating whether to upgrade the skatepark, plant shade trees, or repair the community soccer fields.",
      unlockConceptId: "engagement",
      outragePosts: [
        { author: "@ClickStormWB", avatarIndex: 0, text: "UNBELIEVABLE! Rumor says the council is paving over the ENTIRE park for a parking lot!!" },
        { author: "@AngryScroll99", avatarIndex: 1, text: "Nobody listens to families anymore! Boycott the park meeting right now!!" },
        { author: "@ViralHotTake", avatarIndex: 3, text: "Park budget = total disaster?! Share before they delete this thread!!" }
      ],
      mixedPosts: [
        { author: "@WillowParent", avatarIndex: 1, text: "Heard the park budget changed\u2014does anyone know if the shade trees are still included?" },
        { author: "@OakStreetNews", avatarIndex: 2, text: "Park committee meets Thursday at 6 PM. Some neighbors want new turf, others want trails." }
      ],
      constructivePosts: [
        { author: "@GreenTrailVol", avatarIndex: 0, text: "Verified park budget PDF is up! 40% goes to shade trees, 35% to field lights, 25% to skate ramps." },
        { author: "@LibrarianClara", avatarIndex: 2, text: "Students from Willowbrook Middle surveyed 200 kids\u2014both skatepark repairs and benches ranked top!" },
        { author: "@RiverSideDad", avatarIndex: 1, text: "Great chat with skaters and parents today. We can phase upgrades so every group wins." }
      ],
      factCheck: {
        id: "fc-day1",
        day: 1,
        author: "@ClickStormWB",
        claim: '"BREAKING: Town council secretly voted to bulldoze Willowbrook Park tomorrow morning!"',
        reason: "Uses ALL-CAPS panic words, cites zero public meeting records, and urges instant sharing before checking facts.",
        verifiedFact: "Public town minutes confirm Willowbrook Park is NOT closing\u2014the vote is simply about adding 45 new shade trees and repairing bleachers."
      }
    },
    {
      day: 2,
      topic: "School Bus Route Redesign",
      durationSeconds: 42,
      introSummary: "The school district proposed updated morning bus routes to cut commute times and add electric shuttles.",
      unlockConceptId: "filter_bubble",
      surgeTime: 18,
      surgeMessage: "Viral morning rumor surging about school bus stops!",
      outragePosts: [
        { author: "@BusPanicAlert", avatarIndex: 1, text: "THEY ARE CANCELING ALL NEIGHBORHOOD BUSES! Kids will have to walk 5 miles in the rain!!" },
        { author: "@RumorRelayWB", avatarIndex: 0, text: "Why is the school board hiding the real bus map?! Wake up, Willowbrook!!" },
        { author: "@EchoBoxDaily", avatarIndex: 3, text: "Only ONE side of town gets the new electric buses\u2014total unfairness!" }
      ],
      mixedPosts: [
        { author: "@MapleAveMom", avatarIndex: 1, text: "Our bus pickup shifted by 4 minutes. Waiting to see the final route map before deciding." },
        { author: "@TransitWatcher", avatarIndex: 3, text: "Electric buses sound quiet and clean, though drivers need time to learn the new loop." }
      ],
      constructivePosts: [
        { author: "@SchoolTransitLab", avatarIndex: 3, text: "Checked the official route map: every neighborhood keeps a stop within 3 blocks, and rides are 8 mins faster." },
        { author: "@LibrarianClara", avatarIndex: 2, text: "Printed route maps are free at the library desk! Drivers are also hosting a Q&A Saturday." },
        { author: "@CoachBenWB", avatarIndex: 0, text: "Parents from East and West Willowbrook compared notes\u2014adding one crosswalk near Pine St solves the main worry." }
      ],
      factCheck: {
        id: "fc-day2",
        day: 2,
        author: "@BusPanicAlert",
        claim: '"ALERT: Willowbrook is eliminating 80% of school bus stops next Monday!"',
        reason: "An anonymous account twisted a draft route consolidation chart into a scary headline that went viral in parent echo chambers.",
        verifiedFact: "District transit records show 100% of neighborhoods keep bus coverage; 4 overlapping stops were merged by 1 block to cut wait times."
      }
    },
    {
      day: 3,
      topic: "Public Library Evening Hours",
      durationSeconds: 44,
      introSummary: "Willowbrook Library wants to stay open until 8 PM for homework clubs, requiring a small shift in weekend staffing.",
      unlockTool: "audit",
      unlockConceptId: "tool_audit",
      surgeTime: 20,
      surgeMessage: "Unverified claims about library closures are trending!",
      outragePosts: [
        { author: "@ClickStormWB", avatarIndex: 2, text: "THE LIBRARY IS SHUTTING DOWN SATURDAYS FOREVER! Where will kids study now?!" },
        { author: "@OutrageEngine", avatarIndex: 0, text: "Another terrible schedule change nobody asked for! Demand answers!" },
        { author: "@RumorsOnMain", avatarIndex: 1, text: "Heard they are replacing all paper books with tablets next month\u2014absurd!!" }
      ],
      mixedPosts: [
        { author: "@StudyGroupMom", avatarIndex: 1, text: "Evening homework hours sound awesome, as long as Saturday morning storytime stays open." },
        { author: "@BookNookWB", avatarIndex: 2, text: "Curious how the library staff budget balances weeknight tutoring with weekend visits." }
      ],
      constructivePosts: [
        { author: "@LibrarianClara", avatarIndex: 2, text: "Official schedule: Open Tue\u2013Thu until 8 PM for homework help AND open Saturdays 9 AM\u20134 PM!" },
        { author: "@TeenRoboticsWB", avatarIndex: 3, text: "Our middle-school coding club just partnered with seniors to share the quiet reading room." },
        { author: "@GreenTrailVol", avatarIndex: 0, text: "Verified the library report: zero print books are being removed\u2014300 new graphic novels just arrived!" }
      ],
      factCheck: {
        id: "fc-day3",
        day: 3,
        author: "@ClickStormWB",
        claim: '"CONFIRMED: Willowbrook Library closing all weekend hours and selling off its books!"',
        reason: 'Classic "false urgency" clickbait\u2014combines a tiny real change (shifting Sunday opening by 1 hour) with a fabricated rumor.',
        verifiedFact: "Willowbrook Library remains open every Saturday and Sunday afternoon, while adding 6 new weeknight homework-club hours."
      }
    },
    {
      day: 4,
      topic: "Neighborhood Solar Microgrid",
      durationSeconds: 46,
      introSummary: "Local engineers proposed rooftop solar panels on the community center to power emergency shelters during storms.",
      unlockTool: "bridge",
      unlockConceptId: "tool_bridge",
      surgeTime: 22,
      surgeMessage: "Coordinated outrage posts targeting the solar project!",
      outragePosts: [
        { author: "@ShockWaveWB", avatarIndex: 3, text: "SOLAR PANELS WILL BLACK OUT THE ENTIRE TOWN EVERY WINTER!! Do NOT believe the hype!" },
        { author: "@AngryScroll99", avatarIndex: 1, text: "This project is just a giant money pit\u2014why is nobody talking about the hidden fees?!" },
        { author: "@EchoBoxDaily", avatarIndex: 0, text: "They want to force solar panels onto every single house by law!! Share this!" }
      ],
      mixedPosts: [
        { author: "@OakStreetNews", avatarIndex: 2, text: "Residents are asking practical questions about battery backup costs and roof maintenance." },
        { author: "@RiverSideDad", avatarIndex: 1, text: "Keeping the community center lit during winter storms sounds smart if the grant covers costs." }
      ],
      constructivePosts: [
        { author: "@SolarEngTariq", avatarIndex: 3, text: "Open engineering FAQ: panels are voluntary, funded 70% by a clean-energy grant, and keep storm shelters powered." },
        { author: "@WillowParent", avatarIndex: 1, text: "Attended the Town Hall Bridge session\u2014hearing both budget hawks and engineers made the plan way clearer!" },
        { author: "@GreenTrailVol", avatarIndex: 0, text: "High school science class gets live energy-meter data from the roof for their physics labs!" }
      ],
      factCheck: {
        id: "fc-day4",
        day: 4,
        author: "@ShockWaveWB",
        claim: '"WARNING: New solar microgrid will disconnect Willowbrook from power lines and double electric bills!"',
        reason: "Uses fear-based exaggeration and ignores the publicly posted engineering design and grant funding breakdown.",
        verifiedFact: "The microgrid stays connected to the main grid and acts as a backup battery\u2014saving the town an estimated $18,000 per year."
      }
    },
    {
      day: 5,
      topic: "Town Center Future Vote",
      durationSeconds: 48,
      introSummary: "Finale! Willowbrook votes on its 5-year Community Plan. Rumor bots are pushing hard\u2014keep Trust high and Polarization low!",
      unlockTool: "report",
      unlockConceptId: "tool_report",
      surgeTime: 16,
      surgeMessage: "Election-day rumor wave hitting both feeds!",
      outragePosts: [
        { author: "@VoteRumorBot", avatarIndex: 0, text: "POLLS MOVED TO NEXT WEEK!! Do NOT waste your time voting today\u2014pass it on!!" },
        { author: "@ViralHotTake", avatarIndex: 3, text: "EVERYTHING IS RIGGED! Two sides of Willowbrook will NEVER agree on anything!" },
        { author: "@ClickStormWB", avatarIndex: 1, text: "SHOCKING LEAK: Town plan cancels youth sports AND raises library fines 500%!!" }
      ],
      mixedPosts: [
        { author: "@MapleAveMom", avatarIndex: 1, text: "Lots of noisy posts today\u2014double-checking the official town voter guide before heading over." },
        { author: "@OakStreetNews", avatarIndex: 2, text: "High turnout reported at Town Hall! Volunteers offering nonpartisan ballot summaries." }
      ],
      constructivePosts: [
        { author: "@LibrarianClara", avatarIndex: 2, text: "Verified reminder: Community Center polls are open today 8 AM\u20137 PM. Every neighbor's voice counts!" },
        { author: "@SolarEngTariq", avatarIndex: 3, text: "Seeing both neighborhoods share verified facts instead of rumors makes me proud of Willowbrook." },
        { author: "@GreenTrailVol", avatarIndex: 0, text: "Thanks to transparent feed tuning, our town forum actually helped people find common ground!" }
      ],
      factCheck: {
        id: "fc-day5",
        day: 5,
        author: "@VoteRumorBot",
        claim: '"URGENT: Town Center vote postponed until next Friday due to computer glitch!"',
        reason: "A classic vote-suppression hoax designed to confuse residents at the last minute using false urgency.",
        verifiedFact: "Official Willowbrook Clerk confirms voting is ON SCHEDULE today from 8 AM to 7 PM at the Community Center."
      }
    }
  ];

  // src/simulation.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function createInitialState(bestScore = 0) {
    const day1 = DAY_SCENARIOS[0];
    return {
      screen: "title",
      paused: false,
      day: 1,
      dayElapsed: 0,
      dayDuration: day1.durationSeconds,
      score: 0,
      bestScore,
      won: false,
      failReason: "",
      // Start slightly Watch-Time heavy so player immediately sees why tuning matters
      weights: {
        watchTime: 68,
        credibility: 38,
        diversity: 32
      },
      polarization: 42,
      trust: 58,
      feedGrowth: 0,
      unrest: 10,
      growthBlocked: false,
      fulcrumTilt: -0.35,
      glitchIntensity: 0,
      echoPosts: [],
      commonsPosts: [],
      nextPostId: 1,
      postSpawnTimer: 0.6,
      spotlightActive: false,
      spotlightCase: null,
      spotlightCooldown: 8,
      daySpotlightShown: false,
      surgeTriggered: false,
      factChecksResolved: 0,
      tools: {
        audit: { unlocked: false, cooldown: 0, maxCooldown: 14 },
        bridge: { unlocked: false, cooldown: 0, maxCooldown: 16 },
        report: { unlocked: false, cooldown: 0, maxCooldown: 18 }
      },
      transparencyShield: 0,
      tutorialActive: false,
      tutorialStep: 0,
      seenConcepts: [],
      pendingConcept: null,
      daySummaryPending: false
    };
  }
  function getCurrentScenario(state2) {
    return DAY_SCENARIOS[clamp(state2.day - 1, 0, DAY_SCENARIOS.length - 1)];
  }
  function startNewRun(state2, skipTutorial) {
    const best = state2.bestScore;
    const fresh = createInitialState(best);
    Object.assign(state2, fresh);
    state2.screen = "playing";
    state2.tutorialActive = !skipTutorial;
    state2.tutorialStep = 0;
    spawnPost(state2, "echo", "outrage");
    spawnPost(state2, "commons", "mixed");
  }
  function queueConceptIfUnseen(state2, conceptId) {
    if (state2.seenConcepts.includes(conceptId)) return false;
    const entry = CONCEPTS[conceptId];
    if (!entry) return false;
    state2.seenConcepts.push(conceptId);
    state2.pendingConcept = entry;
    return true;
  }
  function spawnPost(state2, channel, forcedTone, customText, customAuthor) {
    const scenario = getCurrentScenario(state2);
    let tone = forcedTone ?? "mixed";
    if (!forcedTone) {
      const outrageChance = channel === "echo" ? clamp((state2.polarization - 18) / 80 + (state2.weights.watchTime - state2.weights.diversity) / 140, 0.08, 0.88) : clamp((state2.polarization - 42) / 90, 0.03, 0.55);
      const constructiveChance = channel === "commons" ? clamp((state2.weights.credibility + state2.weights.diversity) / 170, 0.2, 0.85) : clamp((state2.weights.diversity - 35) / 95, 0.05, 0.65);
      const r = (state2.nextPostId * 37 + Math.floor(state2.dayElapsed * 13)) % 100 / 100;
      if (r < outrageChance) {
        tone = "outrage";
      } else if (r < outrageChance + constructiveChance) {
        tone = "constructive";
      } else {
        tone = "mixed";
      }
    }
    const pool = tone === "outrage" ? scenario.outragePosts : tone === "constructive" || tone === "factcheck" ? scenario.constructivePosts : scenario.mixedPosts;
    const picked = pool[state2.nextPostId % pool.length];
    const tagLabel = tone === "factcheck" ? "FACT-CHECKED" : tone === "outrage" ? "UNVERIFIED VIRAL" : tone === "constructive" ? "VERIFIED LOCAL" : "COMMUNITY POST";
    const post = {
      id: state2.nextPostId++,
      channel,
      author: customAuthor ?? picked.author,
      avatarIndex: picked.avatarIndex,
      text: customText ?? picked.text,
      tone,
      tagLabel,
      timestamp: state2.dayElapsed
    };
    if (channel === "echo") {
      state2.echoPosts.unshift(post);
      if (state2.echoPosts.length > 7) state2.echoPosts.pop();
    } else {
      state2.commonsPosts.unshift(post);
      if (state2.commonsPosts.length > 7) state2.commonsPosts.pop();
    }
    return post;
  }
  function stepSimulation(state2, dt) {
    const events = {
      newPosts: [],
      spotlightTriggered: false,
      dayCompleted: false,
      gameOver: false,
      conceptTriggered: false,
      glitchPulse: false
    };
    if (state2.screen !== "playing" || state2.paused || state2.spotlightActive || state2.pendingConcept !== null || state2.daySummaryPending) {
      return events;
    }
    const clampedDt = clamp(dt, 0, 0.25);
    const scenario = getCurrentScenario(state2);
    const { watchTime, credibility, diversity } = state2.weights;
    if (state2.tools.audit.cooldown > 0) state2.tools.audit.cooldown = Math.max(0, state2.tools.audit.cooldown - clampedDt);
    if (state2.tools.bridge.cooldown > 0) state2.tools.bridge.cooldown = Math.max(0, state2.tools.bridge.cooldown - clampedDt);
    if (state2.tools.report.cooldown > 0) state2.tools.report.cooldown = Math.max(0, state2.tools.report.cooldown - clampedDt);
    if (state2.transparencyShield > 0) state2.transparencyShield = Math.max(0, state2.transparencyShield - clampedDt);
    if (state2.spotlightCooldown > 0) state2.spotlightCooldown = Math.max(0, state2.spotlightCooldown - clampedDt);
    state2.dayElapsed += clampedDt;
    if (scenario.surgeTime && !state2.surgeTriggered && state2.dayElapsed >= scenario.surgeTime) {
      state2.surgeTriggered = true;
      const shieldFactor = state2.transparencyShield > 0 ? 0.35 : 1;
      state2.polarization = clamp(state2.polarization + 13 * shieldFactor, 0, 100);
      state2.trust = clamp(state2.trust - 5 * shieldFactor, 0, 100);
      events.newPosts.push(spawnPost(state2, "echo", "outrage"));
    }
    const civicQuality = credibility * 0.52 + diversity * 0.48;
    const difficultyPressure = (state2.day - 1) * 1.15;
    const shieldDamp = state2.transparencyShield > 0 ? 0.45 : 1;
    const polDelta = ((watchTime - 45) * 0.085 - (diversity - 40) * 0.095 - (credibility - 40) * 0.045 + difficultyPressure * 0.55) * shieldDamp;
    state2.polarization = clamp(state2.polarization + polDelta * clampedDt, 0, 100);
    const trustDelta = ((credibility - 42) * 0.09 + (diversity - 38) * 0.04 - Math.max(0, state2.polarization - 55) * 0.11 - Math.max(0, watchTime - 75) * 0.06) * (state2.transparencyShield > 0 ? 1.2 : 1);
    state2.trust = clamp(state2.trust + trustDelta * clampedDt, 0, 100);
    let unrestDelta = -2.2;
    if (state2.polarization >= 65) {
      unrestDelta = 2.4 + (state2.polarization - 65) * 0.16;
    }
    if (state2.trust < 30) {
      unrestDelta += 2.2 + (30 - state2.trust) * 0.14;
    }
    if (state2.transparencyShield > 0 && unrestDelta > 0) {
      unrestDelta *= 0.25;
    }
    state2.unrest = clamp(state2.unrest + unrestDelta * clampedDt, 0, 100);
    state2.growthBlocked = state2.unrest >= 60 || state2.trust < 25;
    if (!state2.growthBlocked) {
      const rawGrowth = 0.9 + watchTime * 0.036 + diversity * 0.018 + credibility * 0.012;
      state2.feedGrowth = clamp(state2.feedGrowth + rawGrowth * clampedDt, 0, 100);
    }
    const healthBonus = Math.max(0, state2.trust - state2.polarization * 0.65) * 0.45;
    const growthBonus = state2.growthBlocked ? 0 : 8.5;
    state2.score += (healthBonus + growthBonus) * clampedDt;
    const targetTilt = clamp((civicQuality - watchTime) / 55, -1, 1);
    state2.fulcrumTilt += (targetTilt - state2.fulcrumTilt) * Math.min(1, clampedDt * 5.5);
    const targetGlitch = state2.polarization >= 60 ? clamp((state2.polarization - 60) / 35, 0, 1) : 0;
    state2.glitchIntensity += (targetGlitch - state2.glitchIntensity) * Math.min(1, clampedDt * 6);
    if (state2.polarization >= 65) {
      events.glitchPulse = true;
    }
    state2.postSpawnTimer -= clampedDt;
    if (state2.postSpawnTimer <= 0) {
      state2.postSpawnTimer = clamp(2.8 - watchTime * 0.012, 1.35, 2.75);
      const channel = state2.nextPostId % 2 === 0 ? "echo" : "commons";
      events.newPosts.push(spawnPost(state2, channel));
    }
    if (state2.unrest >= 35 && !state2.seenConcepts.includes("civic_unrest")) {
      if (queueConceptIfUnseen(state2, "civic_unrest")) {
        events.conceptTriggered = true;
        return events;
      }
    }
    const shouldTriggerSpotlight = !state2.daySpotlightShown && state2.spotlightCooldown <= 0 && (state2.polarization >= 65 || state2.day === 2 && state2.dayElapsed >= 14);
    if (shouldTriggerSpotlight) {
      state2.daySpotlightShown = true;
      state2.spotlightActive = true;
      state2.spotlightCase = scenario.factCheck;
      state2.spotlightCooldown = 18;
      if (!state2.seenConcepts.includes("fact_check")) {
        state2.seenConcepts.push("fact_check");
      }
      events.spotlightTriggered = true;
      return events;
    }
    if (state2.unrest >= 100) {
      state2.screen = "gameover";
      state2.won = false;
      state2.failReason = "Civic Unrest reached 100%! Town protests forced an emergency shutdown of Willowbrook's social feed.";
      events.gameOver = true;
      return events;
    }
    if (state2.trust <= 0) {
      state2.screen = "gameover";
      state2.won = false;
      state2.failReason = "Community Trust collapsed to 0%! Residents abandoned the platform after too many unverified rumors.";
      events.gameOver = true;
      return events;
    }
    if (state2.dayElapsed >= state2.dayDuration) {
      if (state2.day >= DAY_SCENARIOS.length) {
        state2.screen = "gameover";
        state2.won = state2.trust >= 35 && state2.unrest < 90;
        if (state2.won) {
          state2.score += Math.round(state2.trust * 8 + (100 - state2.polarization) * 6);
        } else {
          state2.failReason = "Day 5 ended with Community Trust too fragile to sustain Willowbrook's civic dialogue.";
        }
        events.gameOver = true;
      } else {
        state2.daySummaryPending = true;
        events.dayCompleted = true;
      }
    }
    return events;
  }
  function resolveSpotlight(state2) {
    if (!state2.spotlightActive || !state2.spotlightCase) return null;
    const fc = state2.spotlightCase;
    state2.spotlightActive = false;
    state2.spotlightCase = null;
    state2.factChecksResolved += 1;
    state2.polarization = clamp(state2.polarization - 18, 0, 100);
    state2.trust = clamp(state2.trust + 12, 0, 100);
    state2.unrest = clamp(state2.unrest - 12, 0, 100);
    state2.score += 180;
    if (state2.weights.watchTime > 78) {
      state2.weights.watchTime = 64;
    }
    return spawnPost(
      state2,
      "commons",
      "factcheck",
      `FACT-CHECK: ${fc.verifiedFact}`,
      "@WillowbrookFactLab"
    );
  }
  function activateTool(state2, tool) {
    const t = state2.tools[tool];
    if (!t.unlocked || t.cooldown > 0 || state2.screen !== "playing") return null;
    t.cooldown = t.maxCooldown;
    state2.score += 120;
    if (tool === "audit") {
      state2.trust = clamp(state2.trust + 14, 0, 100);
      state2.polarization = clamp(state2.polarization - 10, 0, 100);
      state2.unrest = clamp(state2.unrest - 6, 0, 100);
      return spawnPost(
        state2,
        "echo",
        "factcheck",
        "SOURCE AUDIT COMPLETE: Unverified viral claims labeled with origin & funding context.",
        "@CivicAuditBot"
      );
    }
    if (tool === "bridge") {
      state2.polarization = clamp(state2.polarization - 16, 0, 100);
      state2.feedGrowth = clamp(state2.feedGrowth + 10, 0, 100);
      state2.unrest = clamp(state2.unrest - 8, 0, 100);
      spawnPost(
        state2,
        "echo",
        "constructive",
        "TOWN HALL BRIDGE: Neighbors from both feeds shared common goals in today's forum!",
        "@WillowbrookBridge"
      );
      return spawnPost(
        state2,
        "commons",
        "constructive",
        "TOWN HALL BRIDGE: Cross-community dialogue boosted constructive replies by 40%!",
        "@WillowbrookBridge"
      );
    }
    state2.unrest = clamp(state2.unrest - 18, 0, 100);
    state2.trust = clamp(state2.trust + 10, 0, 100);
    state2.transparencyShield = 12;
    return spawnPost(
      state2,
      "commons",
      "factcheck",
      "TRANSPARENCY REPORT PUBLISHED: Algorithm weights shared openly with Willowbrook families.",
      "@CivicMediaLab"
    );
  }
  function advanceToNextDay(state2) {
    state2.daySummaryPending = false;
    state2.day = clamp(state2.day + 1, 1, DAY_SCENARIOS.length);
    const scenario = getCurrentScenario(state2);
    state2.dayElapsed = 0;
    state2.dayDuration = scenario.durationSeconds;
    state2.feedGrowth = 0;
    state2.daySpotlightShown = false;
    state2.surgeTriggered = false;
    if (scenario.unlockTool === "audit") state2.tools.audit.unlocked = true;
    if (scenario.unlockTool === "bridge") state2.tools.bridge.unlocked = true;
    if (scenario.unlockTool === "report") state2.tools.report.unlocked = true;
    if (scenario.unlockConceptId) {
      queueConceptIfUnseen(state2, scenario.unlockConceptId);
    }
    spawnPost(state2, "echo", "mixed");
    spawnPost(state2, "commons", "constructive");
  }

  // src/visuals.ts
  var CivicVisuals = class {
    bgCanvas;
    bgCtx;
    fulcrumCanvas;
    fulcrumCtx;
    bgImage;
    bgLoaded = false;
    particles = [];
    time = 0;
    constructor(bgCanvas2, fulcrumCanvas2) {
      this.bgCanvas = bgCanvas2;
      this.bgCtx = bgCanvas2.getContext("2d");
      this.fulcrumCanvas = fulcrumCanvas2;
      this.fulcrumCtx = fulcrumCanvas2.getContext("2d");
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/backgrounds/civic_console_bg.png";
      for (let i = 0; i < 36; i++) {
        this.particles.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.015,
          vy: -8e-3 - Math.random() * 0.014,
          size: 1.5 + Math.random() * 2.2,
          alpha: 0.25 + Math.random() * 0.5,
          color: i % 3 === 0 ? "#f59e0b" : "#22d3ee"
        });
      }
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      this.bgCanvas.width = Math.floor(w * dpr);
      this.bgCanvas.height = Math.floor(h * dpr);
      this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rect = this.fulcrumCanvas.getBoundingClientRect();
      const fw = Math.max(240, Math.floor(rect.width || 420));
      const fh = Math.max(64, Math.floor(rect.height || 104));
      this.fulcrumCanvas.width = Math.floor(fw * dpr);
      this.fulcrumCanvas.height = Math.floor(fh * dpr);
      this.fulcrumCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    render(state2, dt) {
      this.time += dt;
      this.renderBackground(state2, dt);
      if (state2.screen === "playing") {
        this.renderFulcrum(state2);
      }
    }
    renderBackground(state2, dt) {
      const ctx = this.bgCtx;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.fillStyle = "#070d19";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded) {
        const imgRatio = this.bgImage.width / this.bgImage.height;
        const winRatio = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (winRatio > imgRatio) {
          drawH = w / imgRatio;
          oy = (h - drawH) * 0.5;
        } else {
          drawW = h * imgRatio;
          ox = (w - drawW) * 0.5;
        }
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
        ctx.globalAlpha = 1;
      }
      const dangerTint = state2.glitchIntensity > 0.25;
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
        const px = p.x * w;
        const py = p.y * h;
        ctx.fillStyle = dangerTint && p.color === "#f59e0b" ? "#f43f5e" : p.color;
        ctx.globalAlpha = p.alpha * 0.65;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (state2.glitchIntensity > 0.02) {
        const g = state2.glitchIntensity;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 8.5);
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        grad.addColorStop(0, "rgba(244, 63, 94, 0)");
        grad.addColorStop(1, `rgba(244, 63, 94, ${(0.18 + 0.16 * pulse) * g})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        const bars = Math.floor(3 + g * 8);
        for (let i = 0; i < bars; i++) {
          const seed = Math.sin(this.time * 43 + i * 19.3) * 1e4;
          const frac = seed - Math.floor(seed);
          const y = frac * h;
          const bh = 1.5 + i % 3 * 1.5;
          ctx.fillStyle = i % 2 === 0 ? `rgba(244, 63, 94, ${0.18 * g})` : `rgba(34, 211, 238, ${0.15 * g})`;
          ctx.fillRect(0, y, w, bh);
        }
      }
    }
    renderFulcrum(state2) {
      const ctx = this.fulcrumCtx;
      const rect = this.fulcrumCanvas.getBoundingClientRect();
      const w = Math.max(240, rect.width || 420);
      const h = Math.max(64, rect.height || 104);
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const pivotY = h * 0.68;
      const beamHalf = Math.min(w * 0.36, 148);
      const angle = state2.fulcrumTilt * 0.24;
      const isBalanced = Math.abs(state2.fulcrumTilt) <= 0.28 && state2.polarization < 62;
      const isDanger = state2.polarization >= 65;
      ctx.save();
      ctx.strokeStyle = isBalanced ? "rgba(52, 211, 153, 0.35)" : isDanger ? "rgba(244, 63, 94, 0.35)" : "rgba(34, 211, 238, 0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(cx, pivotY, Math.min(h * 0.52, 46), Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#112240";
      ctx.strokeStyle = isDanger ? "#f43f5e" : isBalanced ? "#34d399" : "#22d3ee";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, pivotY);
      ctx.lineTo(cx - 16, h - 6);
      ctx.lineTo(cx + 16, h - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const leftX = cx - Math.cos(angle) * beamHalf;
      const leftY = pivotY - Math.sin(angle) * beamHalf;
      const rightX = cx + Math.cos(angle) * beamHalf;
      const rightY = pivotY + Math.sin(angle) * beamHalf;
      ctx.save();
      const beamGrad = ctx.createLinearGradient(leftX, leftY, rightX, rightY);
      beamGrad.addColorStop(0, isDanger ? "#f43f5e" : "#f59e0b");
      beamGrad.addColorStop(0.5, "#e2e8f0");
      beamGrad.addColorStop(1, "#22d3ee");
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.shadowColor = isDanger ? "rgba(244,63,94,0.6)" : "rgba(34,211,238,0.5)";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(leftX, leftY);
      ctx.lineTo(rightX, rightY);
      ctx.stroke();
      ctx.restore();
      const leftRadius = 11 + state2.weights.watchTime / 100 * 9;
      this.drawGlowingOrb(ctx, leftX, leftY - leftRadius - 2, leftRadius, isDanger ? "#f43f5e" : "#f59e0b", `${state2.weights.watchTime}`);
      const civicAvg = Math.round((state2.weights.credibility + state2.weights.diversity) * 0.5);
      const rightRadius = 11 + civicAvg / 100 * 9;
      this.drawGlowingOrb(ctx, rightX, rightY - rightRadius - 2, rightRadius, isBalanced ? "#34d399" : "#22d3ee", `${civicAvg}`);
      ctx.save();
      ctx.fillStyle = "#070d19";
      ctx.strokeStyle = isBalanced ? "#34d399" : isDanger ? "#f43f5e" : "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, pivotY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawGlowingOrb(ctx, x, y, r, color, label) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#070d19";
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y + 0.5);
      ctx.restore();
    }
  };

  // src/main.ts
  var BEST_SCORE_KEY = "fbb_best_score_v1";
  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node;
  }
  var state = createInitialState(0);
  var bgCanvas = el("bg-canvas");
  var fulcrumCanvas = el("fulcrum-canvas");
  var titleOverlay = el("title-overlay");
  var titleBestScore = el("title-best-score");
  var gameUi = el("game-ui");
  var btnStart = el("btn-start");
  var btnStartSkip = el("btn-start-skip");
  var btnGlossary = el("btn-glossary");
  var btnMute = el("btn-mute");
  var btnPause = el("btn-pause");
  var hudDayNum = el("hud-day-num");
  var hudDayTopic = el("hud-day-topic");
  var hudDayProgress = el("hud-day-progress");
  var hudScore = el("hud-score");
  var cardPolarization = el("gauge-card-polarization");
  var cardTrust = el("gauge-card-trust");
  var cardGrowth = el("gauge-card-growth");
  var cardUnrest = el("gauge-card-unrest");
  var valPolarization = el("val-polarization");
  var valTrust = el("val-trust");
  var valGrowth = el("val-growth");
  var valUnrest = el("val-unrest");
  var barPolarization = el("bar-polarization");
  var barTrust = el("bar-trust");
  var barGrowth = el("bar-growth");
  var barUnrest = el("bar-unrest");
  var subPolarization = el("sub-polarization");
  var subTrust = el("sub-trust");
  var subGrowth = el("sub-growth");
  var subUnrest = el("sub-unrest");
  var fulcrumStatus = el("fulcrum-status");
  var sliderWatch = el("slider-watch");
  var sliderCred = el("slider-cred");
  var sliderDiv = el("slider-div");
  var valWatch = el("val-watch");
  var valCred = el("val-cred");
  var valDiv = el("val-div");
  var toolAudit = el("tool-audit");
  var toolBridge = el("tool-bridge");
  var toolReport = el("tool-report");
  var toolAuditSub = el("tool-audit-sub");
  var toolBridgeSub = el("tool-bridge-sub");
  var toolReportSub = el("tool-report-sub");
  var alertBanner = el("alert-banner");
  var alertText = el("alert-text");
  var panelEcho = el("panel-echo");
  var panelControls = el("panel-controls");
  var panelCommons = el("panel-commons");
  var feedEchoList = el("feed-echo-list");
  var feedCommonsList = el("feed-commons-list");
  var badgeEchoStatus = el("badge-echo-status");
  var badgeCommonsStatus = el("badge-commons-status");
  var dotEcho = el("dot-echo");
  var dotCommons = el("dot-commons");
  var tutorialBar = el("tutorial-bar");
  var tutStepTag = el("tut-step-tag");
  var tutTitle = el("tut-title");
  var tutBody = el("tut-body");
  var btnTutSkip = el("btn-tut-skip");
  var btnTutNext = el("btn-tut-next");
  var eduModal = el("edu-modal");
  var eduTag = el("edu-tag");
  var eduTitle = el("edu-title");
  var eduSubtitle = el("edu-subtitle");
  var eduBody = el("edu-body");
  var eduTip = el("edu-tip");
  var btnEduSkip = el("btn-edu-skip");
  var btnEduNext = el("btn-edu-next");
  var spotlightModal = el("spotlight-modal");
  var spotAuthor = el("spot-author");
  var spotClaim = el("spot-claim");
  var spotReason = el("spot-reason");
  var spotFact = el("spot-fact");
  var btnSpotAction = el("btn-spot-action");
  var dayModal = el("day-modal");
  var dayModalTitle = el("day-modal-title");
  var dayModalSummary = el("day-modal-summary");
  var sumTrust = el("sum-trust");
  var sumPol = el("sum-pol");
  var sumReach = el("sum-reach");
  var dayUnlockBanner = el("day-unlock-banner");
  var btnNextDay = el("btn-next-day");
  var gameoverModal = el("gameover-modal");
  var goTag = el("go-tag");
  var goTitle = el("go-title");
  var goBody = el("go-body");
  var goScore = el("go-score");
  var goBest = el("go-best");
  var goRank = el("go-rank");
  var goTakeaway = el("go-takeaway");
  var btnRestart = el("btn-restart");
  var glossaryModal = el("glossary-modal");
  var glossaryList = el("glossary-list");
  var btnGlossaryClose = el("btn-glossary-close");
  var visuals = new CivicVisuals(bgCanvas, fulcrumCanvas);
  var glossaryOpen = false;
  var lastRenderedEchoIds = "";
  var lastRenderedCommonsIds = "";
  function clearHighlights() {
    document.querySelectorAll(".tutorial-highlight").forEach((n) => n.classList.remove("tutorial-highlight"));
  }
  function renderPostCard(post) {
    const card = document.createElement("article");
    card.className = `post-card tone-${post.tone === "factcheck" ? "constructive" : post.tone}`;
    const tagClass = post.tone === "factcheck" ? "tag-factcheck" : post.tone === "outrage" ? "tag-outrage" : post.tone === "constructive" ? "tag-verified" : "tag-mixed";
    const head = document.createElement("div");
    head.className = "post-head";
    const avatar = document.createElement("img");
    avatar.className = "post-avatar";
    avatar.src = `assets/sprites/avatar_${post.avatarIndex % 4}.png`;
    avatar.alt = post.author;
    const authorWrap = document.createElement("div");
    authorWrap.className = "post-author-wrap";
    const authorEl = document.createElement("div");
    authorEl.className = "post-author";
    authorEl.textContent = post.author;
    const tagEl = document.createElement("span");
    tagEl.className = `post-tag ${tagClass}`;
    tagEl.textContent = post.tagLabel;
    authorWrap.appendChild(authorEl);
    authorWrap.appendChild(tagEl);
    head.appendChild(avatar);
    head.appendChild(authorWrap);
    const body = document.createElement("p");
    body.className = "post-body";
    body.textContent = post.text;
    card.appendChild(head);
    card.appendChild(body);
    return card;
  }
  function syncFeeds() {
    const echoIds = state.echoPosts.map((p) => p.id).join(",");
    if (echoIds !== lastRenderedEchoIds) {
      lastRenderedEchoIds = echoIds;
      feedEchoList.innerHTML = "";
      for (const p of state.echoPosts) {
        feedEchoList.appendChild(renderPostCard(p));
      }
    }
    const commonsIds = state.commonsPosts.map((p) => p.id).join(",");
    if (commonsIds !== lastRenderedCommonsIds) {
      lastRenderedCommonsIds = commonsIds;
      feedCommonsList.innerHTML = "";
      for (const p of state.commonsPosts) {
        feedCommonsList.appendChild(renderPostCard(p));
      }
    }
  }
  function syncSliders() {
    sliderWatch.value = String(Math.round(state.weights.watchTime));
    sliderCred.value = String(Math.round(state.weights.credibility));
    sliderDiv.value = String(Math.round(state.weights.diversity));
    valWatch.textContent = `${Math.round(state.weights.watchTime)}%`;
    valCred.textContent = `${Math.round(state.weights.credibility)}%`;
    valDiv.textContent = `${Math.round(state.weights.diversity)}%`;
  }
  function syncModals() {
    clearHighlights();
    if (state.screen === "playing" && state.tutorialActive && !state.pendingConcept && !state.spotlightActive && !state.daySummaryPending) {
      const step = TUTORIAL_STEPS[state.tutorialStep];
      tutorialBar.hidden = false;
      tutStepTag.textContent = `TUTORIAL ${state.tutorialStep + 1}/${TUTORIAL_STEPS.length}`;
      tutTitle.textContent = step.title;
      tutBody.textContent = `${step.body} ${step.tip}`;
      btnTutNext.textContent = state.tutorialStep >= TUTORIAL_STEPS.length - 1 ? "FINISH" : "NEXT";
      if (step.highlightId) {
        document.getElementById(step.highlightId)?.classList.add("tutorial-highlight");
      }
    } else {
      tutorialBar.hidden = true;
    }
    if (state.screen === "playing" && state.pendingConcept) {
      const c = state.pendingConcept;
      eduModal.hidden = false;
      eduTag.textContent = "MEDIA LITERACY CONCEPT";
      eduTitle.textContent = c.title;
      eduSubtitle.textContent = c.subtitle;
      eduBody.textContent = c.body;
      eduTip.textContent = c.tip;
      eduTip.hidden = false;
      btnEduSkip.hidden = true;
      btnEduNext.textContent = "GOT IT";
    } else {
      eduModal.hidden = true;
    }
    if (state.screen === "playing" && state.spotlightActive && state.spotlightCase) {
      spotlightModal.hidden = false;
      spotAuthor.textContent = state.spotlightCase.author;
      spotClaim.textContent = state.spotlightCase.claim;
      spotReason.textContent = state.spotlightCase.reason;
      spotFact.textContent = state.spotlightCase.verifiedFact;
    } else {
      spotlightModal.hidden = true;
    }
    if (state.screen === "playing" && state.daySummaryPending) {
      const current = getCurrentScenario(state);
      const next = DAY_SCENARIOS[state.day];
      dayModal.hidden = false;
      dayModalTitle.textContent = `Day ${state.day} Complete: ${current.topic}`;
      dayModalSummary.textContent = state.polarization < 55 && state.trust >= 50 ? "Great civic tuning! Willowbrook neighbors stayed informed and had constructive conversations across both feeds." : "Willowbrook made it through the day, though rumors heated up. Keep Credibility & Viewpoint Diversity strong tomorrow!";
      sumTrust.textContent = `${Math.round(state.trust)}%`;
      sumPol.textContent = `${Math.round(state.polarization)}%`;
      sumReach.textContent = `${Math.round(state.feedGrowth)}%`;
      if (next) {
        let unlockText = `Up Next \u2014 Day ${next.day}: ${next.topic}.`;
        if (next.unlockTool === "audit") unlockText += " Unlocks Source Credibility Audit tool!";
        if (next.unlockTool === "bridge") unlockText += " Unlocks Civic Town Hall Bridge tool!";
        if (next.unlockTool === "report") unlockText += " Unlocks Algorithmic Transparency Report!";
        dayUnlockBanner.textContent = unlockText;
        dayUnlockBanner.hidden = false;
        btnNextDay.textContent = `START DAY ${next.day}`;
      }
    } else {
      dayModal.hidden = true;
    }
    if (state.screen === "gameover") {
      gameoverModal.hidden = false;
      if (state.won) {
        goTag.textContent = "CIVIC MISSION COMPLETE";
        goTag.className = "modal-top-tag tag-emerald";
        goTitle.textContent = "Filter Bubbles Broken!";
        goBody.textContent = "You guided Willowbrook through all 5 civic days! By balancing Watch-Time with Credibility and Viewpoint Diversity, you turned polarized feeds into constructive community dialogue.";
        const rank = state.score >= 2200 ? "S" : state.score >= 1650 ? "A" : state.score >= 1200 ? "B" : "C";
        goRank.textContent = rank;
        goTakeaway.textContent = "Real-World Takeaway: You can break filter bubbles in daily life too\u2014follow diverse, credible local journalists, pause before sharing outrage, and check original sources!";
      } else {
        goTag.textContent = "FEED SHUTDOWN";
        goTag.className = "modal-top-tag tag-crimson";
        goTitle.textContent = "Civic Dialogue Collapsed";
        goBody.textContent = state.failReason || "The town feed was shut down due to rising civic unrest.";
        goRank.textContent = "RETRY";
        goTakeaway.textContent = "Tip: Lower Watch-Time below 60% when Polarization climbs, raise Credibility & Viewpoint Diversity, and use your unlocked Civic Tools to cool tensions!";
      }
      goScore.textContent = String(Math.floor(state.score));
      goBest.textContent = String(Math.floor(state.bestScore));
    } else {
      gameoverModal.hidden = true;
    }
    glossaryModal.hidden = !glossaryOpen;
  }
  function syncHud() {
    const isPlaying = state.screen === "playing";
    titleOverlay.hidden = state.screen !== "title";
    gameUi.hidden = state.screen === "title";
    if (state.bestScore > 0) {
      titleBestScore.textContent = `HIGHEST CIVIC SCORE: ${Math.floor(state.bestScore)}`;
      titleBestScore.hidden = false;
    }
    if (!isPlaying && state.screen !== "gameover") {
      syncModals();
      return;
    }
    const scenario = getCurrentScenario(state);
    hudDayNum.textContent = `DAY ${state.day}/${DAY_SCENARIOS.length}`;
    hudDayTopic.textContent = scenario.topic;
    hudDayProgress.style.width = `${Math.min(100, state.dayElapsed / state.dayDuration * 100)}%`;
    hudScore.textContent = String(Math.floor(state.score));
    const pol = Math.round(state.polarization);
    const tru = Math.round(state.trust);
    const gro = Math.round(state.feedGrowth);
    const unr = Math.round(state.unrest);
    valPolarization.textContent = `${pol}%`;
    valTrust.textContent = `${tru}%`;
    valGrowth.textContent = `${gro}%`;
    valUnrest.textContent = `${unr}%`;
    barPolarization.style.width = `${pol}%`;
    barPolarization.className = `gauge-fill ${pol >= 65 ? "fill-crimson" : pol >= 45 ? "fill-amber" : "fill-cyan"}`;
    cardPolarization.className = `gauge-card ${pol >= 65 ? "danger" : pol < 40 ? "healthy" : ""}`;
    subPolarization.textContent = pol >= 65 ? "WARNING: Echo Chamber!" : "Keep below 65%";
    barTrust.style.width = `${tru}%`;
    barTrust.className = `gauge-fill ${tru < 30 ? "fill-crimson" : tru < 50 ? "fill-amber" : "fill-cyan"}`;
    cardTrust.className = `gauge-card ${tru < 30 ? "danger" : tru >= 65 ? "healthy" : ""}`;
    subTrust.textContent = tru < 30 ? "CRITICAL: Trust Failing!" : "Keep above 40%";
    barGrowth.style.width = `${gro}%`;
    barGrowth.className = `gauge-fill ${state.growthBlocked ? "fill-crimson" : "fill-emerald"}`;
    cardGrowth.className = `gauge-card ${state.growthBlocked ? "danger" : ""}`;
    subGrowth.textContent = state.growthBlocked ? "BLOCKED BY CIVIC UNREST!" : "Daily Civic Reach";
    subGrowth.className = `gauge-sub ${state.growthBlocked ? "blocked-text" : ""}`;
    barUnrest.style.width = `${unr}%`;
    barUnrest.className = `gauge-fill ${unr >= 60 ? "fill-crimson" : unr >= 35 ? "fill-amber" : "fill-cyan"}`;
    cardUnrest.className = `gauge-card ${unr >= 60 ? "danger" : ""}`;
    subUnrest.textContent = state.transparencyShield > 0 ? `SHIELDED (${Math.ceil(state.transparencyShield)}s)` : unr >= 60 ? "PROTESTS BLOCKING FEED!" : "Shutdown at 100%";
    if (pol >= 65) {
      fulcrumStatus.textContent = "OUTRAGE OVERLOAD!";
      fulcrumStatus.style.color = "#fb7185";
    } else if (Math.abs(state.fulcrumTilt) <= 0.28) {
      fulcrumStatus.textContent = "CIVIC BALANCE ZONE";
      fulcrumStatus.style.color = "#34d399";
    } else if (state.fulcrumTilt < -0.28) {
      fulcrumStatus.textContent = "WATCH-TIME HEAVY";
      fulcrumStatus.style.color = "#fbbf24";
    } else {
      fulcrumStatus.textContent = "QUALITY FOCUSED";
      fulcrumStatus.style.color = "#22d3ee";
    }
    const echoDanger = pol >= 65;
    const bridged = pol < 40 && state.weights.diversity >= 55;
    panelEcho.classList.toggle("echo-danger", echoDanger);
    panelEcho.classList.toggle("bridged", bridged);
    panelCommons.classList.toggle("bridged", bridged);
    badgeEchoStatus.textContent = echoDanger ? "ECHO CHAMBER" : bridged ? "BRIDGED FEED" : "VIRAL WATCH";
    badgeEchoStatus.className = `feed-badge ${echoDanger ? "badge-crimson" : bridged ? "badge-emerald" : "badge-amber"}`;
    dotEcho.className = `feed-dot ${echoDanger ? "dot-crimson" : bridged ? "dot-emerald" : "dot-amber"}`;
    badgeCommonsStatus.textContent = bridged ? "CONSTRUCTIVE" : tru < 35 ? "LOW TRUST" : "CIVIC DIALOGUE";
    badgeCommonsStatus.className = `feed-badge ${bridged ? "badge-emerald" : tru < 35 ? "badge-crimson" : "badge-cyan"}`;
    dotCommons.className = `feed-dot ${bridged ? "dot-emerald" : tru < 35 ? "dot-crimson" : "dot-cyan"}`;
    updateToolButton(toolAudit, toolAuditSub, state.tools.audit, "Unlocks Day 3", "Trust +14, Pol -10");
    updateToolButton(toolBridge, toolBridgeSub, state.tools.bridge, "Unlocks Day 4", "Pol -16, Growth +10");
    updateToolButton(toolReport, toolReportSub, state.tools.report, "Unlocks Day 5", "Unrest -18 + Shield");
    if (state.growthBlocked) {
      alertBanner.hidden = false;
      alertText.textContent = "CIVIC PROTESTS BLOCKING FEED GROWTH \u2014 RAISE CREDIBILITY & DIVERSITY!";
    } else if (pol >= 65) {
      alertBanner.hidden = false;
      alertText.textContent = "GLITCH WARNING: HIGH POLARIZATION \u2014 ECHO CHAMBER FORMING!";
    } else if (state.transparencyShield > 0) {
      alertBanner.hidden = false;
      alertText.textContent = `TRANSPARENCY SHIELD ACTIVE (${Math.ceil(state.transparencyShield)}s)`;
    } else {
      alertBanner.hidden = true;
    }
    btnMute.textContent = isMuted() ? "SFX OFF" : "SFX ON";
    btnPause.textContent = state.paused ? "RESUME" : "PAUSE";
    syncSliders();
    syncFeeds();
    syncModals();
  }
  function updateToolButton(btn, sub, t, lockedText, readyText) {
    if (!t.unlocked) {
      btn.disabled = true;
      btn.className = "tool-btn locked";
      sub.textContent = lockedText;
    } else if (t.cooldown > 0) {
      btn.disabled = true;
      btn.className = "tool-btn cooldown";
      sub.textContent = `Ready in ${Math.ceil(t.cooldown)}s`;
    } else {
      btn.disabled = false;
      btn.className = "tool-btn";
      sub.textContent = readyText;
    }
  }
  function populateGlossary() {
    glossaryList.innerHTML = "";
    for (const key of Object.keys(CONCEPTS)) {
      const c = CONCEPTS[key];
      const item = document.createElement("div");
      item.className = "glossary-item";
      const term = document.createElement("div");
      term.className = "glossary-term";
      term.textContent = `${c.title} \u2014 ${c.subtitle}`;
      const def = document.createElement("div");
      def.className = "glossary-def";
      def.textContent = c.body;
      item.appendChild(term);
      item.appendChild(def);
      glossaryList.appendChild(item);
    }
  }
  function handleRunStart(skipTutorial) {
    unlockAndStartBgm();
    startNewRun(state, skipTutorial);
    if (skipTutorial) {
      if (!state.seenConcepts.includes("engagement")) state.seenConcepts.push("engagement");
    }
    visuals.resize();
    syncHud();
  }
  function handleGameOverSave() {
    const finalScore = Math.floor(state.score);
    if (finalScore > state.bestScore) {
      state.bestScore = finalScore;
      saveState(BEST_SCORE_KEY, state.bestScore).catch(() => {
      });
    }
  }
  btnStart.addEventListener("click", () => handleRunStart(false));
  btnStartSkip.addEventListener("click", () => handleRunStart(true));
  function advanceTutorialStep() {
    unlockAndStartBgm();
    playSliderTick(75);
    if (state.tutorialStep < TUTORIAL_STEPS.length - 1) {
      state.tutorialStep += 1;
    } else {
      state.tutorialActive = false;
      queueConceptIfUnseen(state, "engagement");
    }
    syncHud();
  }
  function skipTutorialNow() {
    unlockAndStartBgm();
    state.tutorialActive = false;
    if (!state.seenConcepts.includes("engagement")) state.seenConcepts.push("engagement");
    syncHud();
  }
  btnTutNext.addEventListener("click", advanceTutorialStep);
  btnTutSkip.addEventListener("click", skipTutorialNow);
  btnEduNext.addEventListener("click", () => {
    unlockAndStartBgm();
    playSliderTick(75);
    if (state.pendingConcept) {
      state.pendingConcept = null;
    }
    syncHud();
  });
  btnEduSkip.addEventListener("click", skipTutorialNow);
  btnSpotAction.addEventListener("click", () => {
    unlockAndStartBgm();
    playToolActivate();
    resolveSpotlight(state);
    syncHud();
  });
  btnNextDay.addEventListener("click", () => {
    unlockAndStartBgm();
    playToolActivate();
    advanceToNextDay(state);
    syncHud();
  });
  btnRestart.addEventListener("click", () => {
    handleRunStart(true);
  });
  btnMute.addEventListener("click", () => {
    toggleMute();
    syncHud();
  });
  btnPause.addEventListener("click", () => {
    unlockAndStartBgm();
    state.paused = !state.paused;
    syncHud();
  });
  btnGlossary.addEventListener("click", () => {
    unlockAndStartBgm();
    glossaryOpen = true;
    populateGlossary();
    syncHud();
  });
  btnGlossaryClose.addEventListener("click", () => {
    glossaryOpen = false;
    syncHud();
  });
  sliderWatch.addEventListener("input", () => {
    unlockAndStartBgm();
    state.weights.watchTime = Number(sliderWatch.value);
    playSliderTick(state.weights.watchTime);
    syncSliders();
  });
  sliderCred.addEventListener("input", () => {
    unlockAndStartBgm();
    state.weights.credibility = Number(sliderCred.value);
    playSliderTick(state.weights.credibility);
    syncSliders();
  });
  sliderDiv.addEventListener("input", () => {
    unlockAndStartBgm();
    state.weights.diversity = Number(sliderDiv.value);
    playSliderTick(state.weights.diversity);
    syncSliders();
  });
  toolAudit.addEventListener("click", () => {
    unlockAndStartBgm();
    if (activateTool(state, "audit")) {
      playToolActivate();
      syncHud();
    }
  });
  toolBridge.addEventListener("click", () => {
    unlockAndStartBgm();
    if (activateTool(state, "bridge")) {
      playToolActivate();
      syncHud();
    }
  });
  toolReport.addEventListener("click", () => {
    unlockAndStartBgm();
    if (activateTool(state, "report")) {
      playToolActivate();
      syncHud();
    }
  });
  document.querySelectorAll(".mobile-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".mobile-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      panelControls.classList.toggle("active-mobile", target === "controls");
      panelEcho.classList.toggle("active-mobile", target === "echo");
      panelCommons.classList.toggle("active-mobile", target === "commons");
      if (target === "controls") {
        requestAnimationFrame(() => visuals.resize());
      }
    });
  });
  window.addEventListener("keydown", (e) => {
    if (state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      handleRunStart(false);
      return;
    }
    if (state.screen !== "playing") return;
    if (e.key === "m" || e.key === "M") {
      toggleMute();
      syncHud();
    } else if (e.key === "p" || e.key === "P") {
      state.paused = !state.paused;
      syncHud();
    } else if (e.key === "1") {
      if (activateTool(state, "audit")) {
        playToolActivate();
        syncHud();
      }
    } else if (e.key === "2") {
      if (activateTool(state, "bridge")) {
        playToolActivate();
        syncHud();
      }
    } else if (e.key === "3") {
      if (activateTool(state, "report")) {
        playToolActivate();
        syncHud();
      }
    } else if (e.key === "q" || e.key === "Q" || e.key === "ArrowRight") {
      state.weights.watchTime = Math.min(100, state.weights.watchTime + 5);
      playSliderTick(state.weights.watchTime);
      syncSliders();
    } else if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") {
      state.weights.watchTime = Math.max(0, state.weights.watchTime - 5);
      playSliderTick(state.weights.watchTime);
      syncSliders();
    } else if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") {
      state.weights.credibility = Math.min(100, state.weights.credibility + 5);
      playSliderTick(state.weights.credibility);
      syncSliders();
    } else if (e.key === "s" || e.key === "S" || e.key === "ArrowDown") {
      state.weights.credibility = Math.max(0, state.weights.credibility - 5);
      playSliderTick(state.weights.credibility);
      syncSliders();
    } else if (e.key === "e" || e.key === "E" || e.key === " ") {
      state.weights.diversity = Math.min(100, state.weights.diversity + 5);
      playSliderTick(state.weights.diversity);
      syncSliders();
    } else if (e.key === "d" || e.key === "D") {
      state.weights.diversity = Math.max(0, state.weights.diversity - 5);
      playSliderTick(state.weights.diversity);
      syncSliders();
    }
  });
  window.addEventListener("resize", () => visuals.resize());
  function advanceFrame(dt, emitAudio) {
    const effectivePaused = state.paused || glossaryOpen;
    if (!effectivePaused) {
      const events = stepSimulation(state, dt);
      if (emitAudio) {
        for (const post of events.newPosts) {
          playPostChime(post.tone);
        }
        if (events.spotlightTriggered) {
          playSpotlightChime();
        }
        if (events.dayCompleted) {
          playDayComplete();
        }
        if (events.gameOver) {
          handleGameOverSave();
          if (state.won) playDayComplete();
          else playShutdown();
        }
        if (events.glitchPulse) {
          playGlitchAlarm(state.glitchIntensity);
        }
      } else if (events.gameOver) {
        handleGameOverSave();
      }
    }
    visuals.render(state, dt);
  }
  var lastFrameTime = performance.now();
  var hudAccum = 0;
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastFrameTime) / 1e3));
    lastFrameTime = now;
    advanceFrame(dt, true);
    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      syncHud();
    }
    requestAnimationFrame(tick);
  }
  window.game = {
    get state() {
      return {
        screen: state.screen,
        score: Math.floor(state.score),
        lives: state.screen === "gameover" && !state.won ? 0 : Math.max(1, Math.round((100 - state.unrest) / 25)),
        day: state.day,
        polarization: Math.round(state.polarization),
        trust: Math.round(state.trust),
        feedGrowth: Math.round(state.feedGrowth),
        unrest: Math.round(state.unrest),
        growthBlocked: state.growthBlocked,
        weights: { ...state.weights },
        player: {
          role: "Civic-Media Technologist",
          factChecksResolved: state.factChecksResolved
        }
      };
    },
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        advanceFrame(dt, false);
        remaining -= dt;
      }
      syncHud();
    },
    pause() {
      state.paused = true;
      syncHud();
    },
    resume() {
      state.paused = false;
      syncHud();
    },
    setWeights(watchTime, credibility, diversity) {
      state.weights.watchTime = Math.max(0, Math.min(100, watchTime));
      state.weights.credibility = Math.max(0, Math.min(100, credibility));
      state.weights.diversity = Math.max(0, Math.min(100, diversity));
      syncHud();
    },
    startGame(skipTutorial = true) {
      handleRunStart(skipTutorial);
    }
  };
  async function boot() {
    await Promise.all([
      document.fonts?.ready.catch(() => {
      }),
      initAudio(),
      loadState(BEST_SCORE_KEY, 0).then((saved) => {
        if (typeof saved === "number" && saved > 0) {
          state.bestScore = saved;
        }
      })
    ]);
    visuals.resize();
    syncHud();
    requestAnimationFrame(tick);
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdmlzdWFscy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICBiZ21Wb2x1bWU6IDAuMzQsXG4gIHNmeFZvbHVtZTogMC41NSxcbiAgbXV0ZVN0b3JhZ2VLZXk6ICdmYmJfbXV0ZWQnLFxuICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxufSk7XG5cbmxldCBiZ21Mb2FkZWQgPSBmYWxzZTtcbmxldCBiZ21TdGFydGVkID0gZmFsc2U7XG5sZXQgbGFzdEFsYXJtTXMgPSAwO1xubGV0IGxhc3RUaWNrTXMgPSAwO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaW5pdEF1ZGlvKCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGNvbnN0IHJlcyA9IGF3YWl0IGF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2NpdmljX2JnbS5tcDMnLFxuICAgIH0pO1xuICAgIGJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICB9IGNhdGNoIHtcbiAgICBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gIGF1ZGlvLnVubG9jaygpO1xuICBpZiAoYmdtTG9hZGVkICYmICFiZ21TdGFydGVkKSB7XG4gICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNjAwIH0pO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICBhdWRpby51bmxvY2soKTtcbiAgYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICByZXR1cm4gYXVkaW8uaXNNdXRlZCgpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgcmV0dXJuIGF1ZGlvLmlzTXV0ZWQoKTtcbn1cblxuZnVuY3Rpb24gcGxheVRvbmUoXG4gIGZyZXE6IG51bWJlcixcbiAgZHVyYXRpb246IG51bWJlcixcbiAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gIGdhaW5QZWFrOiBudW1iZXIsXG4gIGVuZEZyZXE/OiBudW1iZXJcbik6IHZvaWQge1xuICBjb25zdCBjdHggPSBhdWRpby5jb250ZXh0O1xuICBjb25zdCBkZXN0ID0gYXVkaW8uc2Z4R2FpbjtcbiAgaWYgKCFjdHggfHwgIWRlc3QgfHwgYXVkaW8uaXNNdXRlZCgpIHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm47XG5cbiAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgb3NjLnR5cGUgPSB0eXBlO1xuICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gIGlmIChlbmRGcmVxICE9PSB1bmRlZmluZWQpIHtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoNDAsIGVuZEZyZXEpLCBub3cgKyBkdXJhdGlvbik7XG4gIH1cbiAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGdhaW5QZWFrLCBub3cgKyAwLjAxMik7XG4gIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gIG9zYy5jb25uZWN0KGdhaW4pO1xuICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gIG9zYy5zdGFydChub3cpO1xuICBvc2Muc3RvcChub3cgKyBkdXJhdGlvbiArIDAuMDIpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVNsaWRlclRpY2sodmFsdWU6IG51bWJlcik6IHZvaWQge1xuICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgaWYgKG5vdyAtIGxhc3RUaWNrTXMgPCA0MCkgcmV0dXJuO1xuICBsYXN0VGlja01zID0gbm93O1xuICBjb25zdCBmcmVxID0gMjYwICsgdmFsdWUgKiAzLjg7XG4gIHBsYXlUb25lKGZyZXEsIDAuMDQ1LCAndHJpYW5nbGUnLCAwLjE0KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlQb3N0Q2hpbWUodG9uZTogJ291dHJhZ2UnIHwgJ21peGVkJyB8ICdjb25zdHJ1Y3RpdmUnIHwgJ2ZhY3RjaGVjaycpOiB2b2lkIHtcbiAgaWYgKHRvbmUgPT09ICdjb25zdHJ1Y3RpdmUnIHx8IHRvbmUgPT09ICdmYWN0Y2hlY2snKSB7XG4gICAgcGxheVRvbmUoNTg3LjMzLCAwLjEyLCAnc2luZScsIDAuMTIsIDg4MCk7XG4gIH0gZWxzZSBpZiAodG9uZSA9PT0gJ291dHJhZ2UnKSB7XG4gICAgcGxheVRvbmUoMTkwLCAwLjE0LCAnc2F3dG9vdGgnLCAwLjA3LCAxMzApO1xuICB9IGVsc2Uge1xuICAgIHBsYXlUb25lKDQyMCwgMC4wNywgJ3NpbmUnLCAwLjA2KTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVNwb3RsaWdodENoaW1lKCk6IHZvaWQge1xuICBwbGF5VG9uZSg1MjMuMjUsIDAuMTYsICd0cmlhbmdsZScsIDAuMjIpO1xuICBzZXRUaW1lb3V0KCgpID0+IHBsYXlUb25lKDY1OS4yNSwgMC4xOCwgJ3RyaWFuZ2xlJywgMC4yKSwgOTApO1xuICBzZXRUaW1lb3V0KCgpID0+IHBsYXlUb25lKDc4My45OSwgMC4yOCwgJ3NpbmUnLCAwLjIyKSwgMTgwKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlUb29sQWN0aXZhdGUoKTogdm9pZCB7XG4gIHBsYXlUb25lKDM5MiwgMC4xMiwgJ3NpbmUnLCAwLjIsIDc4NCk7XG4gIHNldFRpbWVvdXQoKCkgPT4gcGxheVRvbmUoNzg0LCAwLjIsICd0cmlhbmdsZScsIDAuMTgsIDEwNDYuNSksIDEwMCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwbGF5RGF5Q29tcGxldGUoKTogdm9pZCB7XG4gIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gIG5vdGVzLmZvckVhY2goKG4sIGkpID0+IHtcbiAgICBzZXRUaW1lb3V0KCgpID0+IHBsYXlUb25lKG4sIDAuMjIsICd0cmlhbmdsZScsIDAuMiksIGkgKiA5NSk7XG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVNodXRkb3duKCk6IHZvaWQge1xuICBwbGF5VG9uZSgzMjAsIDAuMzUsICdzYXd0b290aCcsIDAuMTYsIDg1KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlHbGl0Y2hBbGFybShpbnRlbnNpdHk6IG51bWJlcik6IHZvaWQge1xuICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgaW50ZXJ2YWwgPSBNYXRoLm1heCg3NTAsIDE4MDAgLSBpbnRlbnNpdHkgKiA5MDApO1xuICBpZiAobm93IC0gbGFzdEFsYXJtTXMgPCBpbnRlcnZhbCkgcmV0dXJuO1xuICBsYXN0QWxhcm1NcyA9IG5vdztcbiAgcGxheVRvbmUoNDYwLCAwLjExLCAnc3F1YXJlJywgMC4wNTUgKiBNYXRoLm1pbigxLCBpbnRlbnNpdHkgKyAwLjMpLCAzMTApO1xufVxuIiwgImltcG9ydCB7IENvbmNlcHRFbnRyeSwgRGF5U2NlbmFyaW8sIFR1dG9yaWFsU3RlcCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRFbnRyeT4gPSB7XG4gIGVuZ2FnZW1lbnQ6IHtcbiAgICBpZDogJ2VuZ2FnZW1lbnQnLFxuICAgIHRpdGxlOiAnRW5nYWdlbWVudCBPcHRpbWl6YXRpb24nLFxuICAgIHN1YnRpdGxlOiAnV2h5IGZlZWRzIGxvdmUgc3Ryb25nIGVtb3Rpb25zJyxcbiAgICBib2R5OiAnTW9zdCBzb2NpYWwtbWVkaWEgYWxnb3JpdGhtcyB0cnkgdG8gbWF4aW1pemUgV2F0Y2gtVGltZVx1MjAxNGtlZXBpbmcgZXllcyBnbHVlZCB0byB0aGUgc2NyZWVuLiBQb3N0cyB0aGF0IHNwYXJrIGFuZ2VyIG9yIHNob2NrIGdldCBtb3JlIGNsaWNrcyBhbmQgcmVwbGllcywgc28gYSBwdXJlIFdhdGNoLVRpbWUgYWxnb3JpdGhtIGFjY2lkZW50YWxseSBib29zdHMgb3V0cmFnZSBvdmVyIGNhbG0gZmFjdHMuJyxcbiAgICB0aXA6ICdGYW1pbHkgVGlwOiBJZiBhIGhlYWRsaW5lIG1ha2VzIHlvdXIgaGVhcnQgcmFjZSByaWdodCBhd2F5LCBwYXVzZSEgQXNrIHdoZXRoZXIgaXQgd2FzIHdyaXR0ZW4gdG8gaW5mb3JtIHlvdSBvciBqdXN0IGtlZXAgeW91IHNjcm9sbGluZy4nLFxuICB9LFxuICBmaWx0ZXJfYnViYmxlOiB7XG4gICAgaWQ6ICdmaWx0ZXJfYnViYmxlJyxcbiAgICB0aXRsZTogJ0ZpbHRlciBCdWJibGVzICYgRWNobyBDaGFtYmVycycsXG4gICAgc3VidGl0bGU6ICdXaGVuIHR3byBuZWlnaGJvcnMgc2VlIHRvdGFsbHkgZGlmZmVyZW50IHdvcmxkcycsXG4gICAgYm9keTogJ1doZW4gVmlld3BvaW50IERpdmVyc2l0eSBpcyBsb3csIGFuIGFsZ29yaXRobSBvbmx5IHNob3dzIHBlb3BsZSBwb3N0cyB0aGV5IGFscmVhZHkgYWdyZWUgd2l0aC4gVGhhdCBjcmVhdGVzIGEgXCJmaWx0ZXIgYnViYmxlXCJcdTIwMTRhbmQgd2hlbiBldmVyeW9uZSBpbnNpZGUgcmVwZWF0cyB0aGUgc2FtZSBmZWFycyB3aXRob3V0IGhlYXJpbmcgb3RoZXIgbmVpZ2hib3JzLCBpdCBiZWNvbWVzIGFuIFwiZWNobyBjaGFtYmVyLlwiJyxcbiAgICB0aXA6ICdJbi1HYW1lIFRpcDogUmFpc2UgVmlld3BvaW50IERpdmVyc2l0eSB0byBidWlsZCBhIGJyaWRnZSBiZXR3ZWVuIHRoZSBFY2hvIFN0cmVhbSBhbmQgVG93biBDb21tb25zLicsXG4gIH0sXG4gIGZhY3RfY2hlY2s6IHtcbiAgICBpZDogJ2ZhY3RfY2hlY2snLFxuICAgIHRpdGxlOiAnRmFjdC1DaGVjayBTcG90bGlnaHQnLFxuICAgIHN1YnRpdGxlOiAnU2xvd2luZyBkb3duIHZpcmFsIHJ1bW9ycycsXG4gICAgYm9keTogJ1doZW4gdG93biBQb2xhcml6YXRpb24gY3Jvc3NlcyA2NSUsIG1pc2xlYWRpbmcgdmlyYWwgcnVtb3JzIHNwcmVhZCBmYXN0ZXIgdGhhbiBjb3JyZWN0aW9ucy4gVGhlIEZhY3QtQ2hlY2sgU3BvdGxpZ2h0IGhpZ2hsaWdodHMgYSBzdXNwaWNpb3VzIGNsYWltIHNvIHlvdSBjYW4gaW5zcGVjdCB0aGUgZXZpZGVuY2UgYW5kIGJvb3N0IHZlcmlmaWVkIGxvY2FsIHJlcG9ydGluZy4nLFxuICAgIHRpcDogJ1JlYWwtV29ybGQgSGFiaXQ6IEJlZm9yZSBzaGFyaW5nIGEgZHJhbWF0aWMgY2xhaW0sIGNoZWNrIGlmIGF0IGxlYXN0IHR3byBpbmRlcGVuZGVudCwgdHJ1c3R3b3J0aHkgbG9jYWwgc291cmNlcyBjb25maXJtIGl0LicsXG4gIH0sXG4gIGNpdmljX3VucmVzdDoge1xuICAgIGlkOiAnY2l2aWNfdW5yZXN0JyxcbiAgICB0aXRsZTogJ0NpdmljIFVucmVzdCAmIFRydXN0IENvbGxhcHNlJyxcbiAgICBzdWJ0aXRsZTogJ1doeSBoZWFsdGh5IGRpYWxvZ3VlIG1hdHRlcnMgZm9yIGdyb3d0aCcsXG4gICAgYm9keTogJ0lmIFBvbGFyaXphdGlvbiBzdGF5cyBoaWdoIG9yIENvbW11bml0eSBUcnVzdCBkcm9wcyB0b28gbG93LCBmcnVzdHJhdGVkIG5laWdoYm9ycyBzdGFydCBwcm90ZXN0aW5nIHRoZSBwbGF0Zm9ybSBpdHNlbGYuIENpdmljIFVucmVzdCBibG9ja3MgRmVlZCBHcm93dGhcdTIwMTRhbmQgaWYgVW5yZXN0IHJlYWNoZXMgMTAwJSwgdGhlIHRvd24gc2h1dHMgdGhlIGZlZWQgZG93biEnLFxuICAgIHRpcDogJ0luLUdhbWUgVGlwOiBMb3dlciBXYXRjaC1UaW1lIHNsaWdodGx5IGFuZCByYWlzZSBDcmVkaWJpbGl0eSArIERpdmVyc2l0eSB0byBjYWxtIHRlbnNpb25zIHF1aWNrbHkuJyxcbiAgfSxcbiAgdG9vbF9hdWRpdDoge1xuICAgIGlkOiAndG9vbF9hdWRpdCcsXG4gICAgdGl0bGU6ICdOZXcgVG9vbDogU291cmNlIENyZWRpYmlsaXR5IEF1ZGl0JyxcbiAgICBzdWJ0aXRsZTogJ1JlYWwtV29ybGQgTWVkaWEgTGl0ZXJhY3kgV29ya2Zsb3cnLFxuICAgIGJvZHk6ICdKdXN0IGxpa2UgcmVhbCBqb3VybmFsaXN0cyBhbmQgbGlicmFyaWFucyBjaGVjayB3aG8gZnVuZGVkIG9yIHdyb3RlIGFuIGFydGljbGUsIFNvdXJjZSBBdWRpdCBzY2FucyB0cmVuZGluZyBXaWxsb3dicm9vayBwb3N0cywgbGFiZWxzIHVudmVyaWZpZWQgcnVtb3JzLCBib29zdHMgQ29tbXVuaXR5IFRydXN0ICgrMTQpLCBhbmQgZHJvcHMgUG9sYXJpemF0aW9uICgtMTApLicsXG4gICAgdGlwOiAnQ2xpY2sgU09VUkNFIEFVRElUIGluIHRoZSBjZW50ZXIgY29uc29sZSB3aGVuZXZlciBydW1vcnMgc3RhcnQgaGVhdGluZyB1cCEnLFxuICB9LFxuICB0b29sX2JyaWRnZToge1xuICAgIGlkOiAndG9vbF9icmlkZ2UnLFxuICAgIHRpdGxlOiAnTmV3IFRvb2w6IENpdmljIFRvd24gSGFsbCBCcmlkZ2UnLFxuICAgIHN1YnRpdGxlOiAnQ29ubmVjdGluZyBzZXBhcmF0ZWQgY29tbXVuaXRpZXMnLFxuICAgIGJvZHk6ICdDaXZpYyBUb3duIEhhbGwgQnJpZGdlIGhpZ2hsaWdodHMgcmVzcGVjdGZ1bCwgZmFjdC1iYXNlZCBzdG9yaWVzIHNoYXJlZCBhY3Jvc3MgQk9USCBmZWVkcyBhdCBvbmNlLiBJdCByYXBpZGx5IGxvd2VycyBQb2xhcml6YXRpb24gKC0xNikgYW5kIHVubG9ja3MgaGVhbHRoeSBGZWVkIEdyb3d0aCAoKzEwKSBieSBzaG93aW5nIG5laWdoYm9ycyB0aGVpciBzaGFyZWQgZ29hbHMuJyxcbiAgICB0aXA6ICdDbGljayBUT1dOIEJSSURHRSB0byBwdWxsIFdpbGxvd2Jyb29rIG91dCBvZiBhbiBlY2hvIGNoYW1iZXIgZmFzdCEnLFxuICB9LFxuICB0b29sX3JlcG9ydDoge1xuICAgIGlkOiAndG9vbF9yZXBvcnQnLFxuICAgIHRpdGxlOiAnTmV3IFRvb2w6IEFsZ29yaXRobWljIFRyYW5zcGFyZW5jeSBSZXBvcnQnLFxuICAgIHN1YnRpdGxlOiAnT3BlbiBydWxlcyBidWlsZCBsYXN0aW5nIHB1YmxpYyB0cnVzdCcsXG4gICAgYm9keTogJ1doZW4gYSBwbGF0Zm9ybSBvcGVubHkgZXhwbGFpbnMgaG93IGl0cyByZWNvbW1lbmRhdGlvbiB3ZWlnaHRzIHdvcmssIGZhbWlsaWVzIGFuZCBzdHVkZW50cyB0cnVzdCBpdCBtb3JlLiBQdWJsaXNoaW5nIGEgVHJhbnNwYXJlbmN5IFJlcG9ydCBjb29scyBDaXZpYyBVbnJlc3QgKC0xOCksIGJvb3N0cyBUcnVzdCAoKzEwKSwgYW5kIHNoaWVsZHMgdGhlIHRvd24gZm9yIDEyIHNlY29uZHMuJyxcbiAgICB0aXA6ICdVc2UgVFJBTlNQQVJFTkNZIGR1cmluZyBEYXkgNSBydW1vciB3YXZlcyB0byBwcm90ZWN0IFdpbGxvd2Jyb29rIHRocm91Z2ggdGhlIGZpbmFsIHZvdGUhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICB0aXRsZTogJ1dlbGNvbWUgdG8gV2lsbG93YnJvb2shJyxcbiAgICBzdWJ0aXRsZTogJ1N0ZXAgMSBvZiA0IFx1MjAxNCBZb3VyIENpdmljLU1lZGlhIE1pc3Npb24nLFxuICAgIGJvZHk6ICdIaSEgSSBhbSBTYW1pcmEgVmVnYS4gWW91IGFyZSBub3cgV2lsbG93YnJvb2tcXCdzIGNpdmljLW1lZGlhIHRlY2hub2xvZ2lzdC4gT3ZlciB0aGUgbmV4dCA1IENpdmljIERheXMsIHlvdSB3aWxsIHR1bmUgb3VyIHRvd25cXCdzIHNvY2lhbC1mZWVkIGFsZ29yaXRobSBzbyBuZWlnaGJvcnMgc3RheSBpbmZvcm1lZCBpbnN0ZWFkIG9mIHNwbGl0dGluZyBpbnRvIGFuZ3J5IGVjaG8gY2hhbWJlcnMuJyxcbiAgICB0aXA6ICdHb2FsOiBHdWlkZSBXaWxsb3dicm9vayB0aHJvdWdoIGFsbCA1IGRheXMgd2l0aCBoZWFsdGh5IENvbW11bml0eSBUcnVzdCBhbmQgbG93IFBvbGFyaXphdGlvbi4nLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICdUdW5lIHRoZSBBbGdvcml0aG0gU2xpZGVycycsXG4gICAgc3VidGl0bGU6ICdTdGVwIDIgb2YgNCBcdTIwMTQgV2F0Y2gtVGltZSB2cy4gQ3JlZGliaWxpdHkgJiBEaXZlcnNpdHknLFxuICAgIGJvZHk6ICdXYXRjaC1UaW1lIGdyb3dzIHRoZSBmZWVkIHF1aWNrbHksIGJ1dCBwdXNoaW5nIGl0IHRvbyBoaWdoIGFtcGxpZmllcyBvdXRyYWdlLiBDcmVkaWJpbGl0eSBib29zdHMgdmVyaWZpZWQgZmFjdHMgYW5kIENvbW11bml0eSBUcnVzdC4gVmlld3BvaW50IERpdmVyc2l0eSBicmlkZ2VzIGJvdGggZmVlZHMgYW5kIGxvd2VycyBQb2xhcml6YXRpb24uJyxcbiAgICB0aXA6ICdUcnkga2VlcGluZyBXYXRjaC1UaW1lIG1vZGVyYXRlIHdoaWxlIHJhaXNpbmcgQ3JlZGliaWxpdHkgYW5kIFZpZXdwb2ludCBEaXZlcnNpdHkhJyxcbiAgICBoaWdobGlnaHRJZDogJ3NlY3Rpb24tc2xpZGVycycsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1dhdGNoIHRoZSBCYWxhbmNlIFNjYWxlICYgR2F1Z2VzJyxcbiAgICBzdWJ0aXRsZTogJ1N0ZXAgMyBvZiA0IFx1MjAxNCBUaGUgRnVsY3J1bSBNb3RpZicsXG4gICAgYm9keTogJ1RoZSBnbG93aW5nIEJhbGFuY2UgU2NhbGUgdGlsdHMgdG93YXJkIE91dHJhZ2Ugd2hlbiBXYXRjaC1UaW1lIGRvbWluYXRlcywgb3Igc3RheXMgbGV2ZWwgaW4gdGhlIENpdmljIEJhbGFuY2UgWm9uZSB3aGVuIHdlaWdodHMgYXJlIGhlYWx0aHkuIElmIFBvbGFyaXphdGlvbiBjcm9zc2VzIDY1JSwgZ2xpdGNoIHdhcm5pbmdzIHRyaWdnZXIgYW5kIENpdmljIFVucmVzdCBiZWdpbnMgcmlzaW5nIScsXG4gICAgdGlwOiAnV2FybmluZzogSWYgQ2l2aWMgVW5yZXN0IHJlYWNoZXMgNjAlLCBwcm90ZXN0cyBibG9jayBGZWVkIEdyb3d0aC4gQXQgMTAwJSwgdGhlIGZlZWQgc2h1dHMgZG93biEnLFxuICAgIGhpZ2hsaWdodElkOiAnc2VjdGlvbi1nYXVnZXMnLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICdSZWFkIEJvdGggTGl2ZSBUb3duIEZlZWRzJyxcbiAgICBzdWJ0aXRsZTogJ1N0ZXAgNCBvZiA0IFx1MjAxNCBCdXJzdCB0aGUgRmlsdGVyIEJ1YmJsZScsXG4gICAgYm9keTogJ1dhdGNoIHRoZSBFY2hvIFN0cmVhbSAobGVmdCkgYW5kIFRvd24gQ29tbW9ucyAocmlnaHQpIHJlYWN0IGluIHJlYWwgdGltZSB0byB5b3VyIHNsaWRlcnMuIFlvdSB3aWxsIGFsc28gdW5sb2NrIHJlYWwtd29ybGQgbWVkaWEtbGl0ZXJhY3kgdG9vbHMgb24gRGF5cyAzXHUyMDEzNS4gUmVhZHkgdG8gdHVuZSBXaWxsb3dicm9va1xcJ3MgYWxnb3JpdGhtPycsXG4gICAgdGlwOiAnQ2xpY2sgTEVUXFwnUyBCRUdJTiB0byBzdGFydCBEYXkgMTogV2lsbG93YnJvb2sgUGFyayBCdWRnZXQhJyxcbiAgICBoaWdobGlnaHRJZDogJ3NlY3Rpb24tZnVsY3J1bScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgREFZX1NDRU5BUklPUzogRGF5U2NlbmFyaW9bXSA9IFtcbiAge1xuICAgIGRheTogMSxcbiAgICB0b3BpYzogJ1dpbGxvd2Jyb29rIFBhcmsgQnVkZ2V0JyxcbiAgICBkdXJhdGlvblNlY29uZHM6IDM4LFxuICAgIGludHJvU3VtbWFyeTogJ1dpbGxvd2Jyb29rIGlzIGRlYmF0aW5nIHdoZXRoZXIgdG8gdXBncmFkZSB0aGUgc2thdGVwYXJrLCBwbGFudCBzaGFkZSB0cmVlcywgb3IgcmVwYWlyIHRoZSBjb21tdW5pdHkgc29jY2VyIGZpZWxkcy4nLFxuICAgIHVubG9ja0NvbmNlcHRJZDogJ2VuZ2FnZW1lbnQnLFxuICAgIG91dHJhZ2VQb3N0czogW1xuICAgICAgeyBhdXRob3I6ICdAQ2xpY2tTdG9ybVdCJywgYXZhdGFySW5kZXg6IDAsIHRleHQ6ICdVTkJFTElFVkFCTEUhIFJ1bW9yIHNheXMgdGhlIGNvdW5jaWwgaXMgcGF2aW5nIG92ZXIgdGhlIEVOVElSRSBwYXJrIGZvciBhIHBhcmtpbmcgbG90ISEnIH0sXG4gICAgICB7IGF1dGhvcjogJ0BBbmdyeVNjcm9sbDk5JywgYXZhdGFySW5kZXg6IDEsIHRleHQ6ICdOb2JvZHkgbGlzdGVucyB0byBmYW1pbGllcyBhbnltb3JlISBCb3ljb3R0IHRoZSBwYXJrIG1lZXRpbmcgcmlnaHQgbm93ISEnIH0sXG4gICAgICB7IGF1dGhvcjogJ0BWaXJhbEhvdFRha2UnLCBhdmF0YXJJbmRleDogMywgdGV4dDogJ1BhcmsgYnVkZ2V0ID0gdG90YWwgZGlzYXN0ZXI/ISBTaGFyZSBiZWZvcmUgdGhleSBkZWxldGUgdGhpcyB0aHJlYWQhIScgfSxcbiAgICBdLFxuICAgIG1peGVkUG9zdHM6IFtcbiAgICAgIHsgYXV0aG9yOiAnQFdpbGxvd1BhcmVudCcsIGF2YXRhckluZGV4OiAxLCB0ZXh0OiAnSGVhcmQgdGhlIHBhcmsgYnVkZ2V0IGNoYW5nZWRcdTIwMTRkb2VzIGFueW9uZSBrbm93IGlmIHRoZSBzaGFkZSB0cmVlcyBhcmUgc3RpbGwgaW5jbHVkZWQ/JyB9LFxuICAgICAgeyBhdXRob3I6ICdAT2FrU3RyZWV0TmV3cycsIGF2YXRhckluZGV4OiAyLCB0ZXh0OiAnUGFyayBjb21taXR0ZWUgbWVldHMgVGh1cnNkYXkgYXQgNiBQTS4gU29tZSBuZWlnaGJvcnMgd2FudCBuZXcgdHVyZiwgb3RoZXJzIHdhbnQgdHJhaWxzLicgfSxcbiAgICBdLFxuICAgIGNvbnN0cnVjdGl2ZVBvc3RzOiBbXG4gICAgICB7IGF1dGhvcjogJ0BHcmVlblRyYWlsVm9sJywgYXZhdGFySW5kZXg6IDAsIHRleHQ6ICdWZXJpZmllZCBwYXJrIGJ1ZGdldCBQREYgaXMgdXAhIDQwJSBnb2VzIHRvIHNoYWRlIHRyZWVzLCAzNSUgdG8gZmllbGQgbGlnaHRzLCAyNSUgdG8gc2thdGUgcmFtcHMuJyB9LFxuICAgICAgeyBhdXRob3I6ICdATGlicmFyaWFuQ2xhcmEnLCBhdmF0YXJJbmRleDogMiwgdGV4dDogJ1N0dWRlbnRzIGZyb20gV2lsbG93YnJvb2sgTWlkZGxlIHN1cnZleWVkIDIwMCBraWRzXHUyMDE0Ym90aCBza2F0ZXBhcmsgcmVwYWlycyBhbmQgYmVuY2hlcyByYW5rZWQgdG9wIScgfSxcbiAgICAgIHsgYXV0aG9yOiAnQFJpdmVyU2lkZURhZCcsIGF2YXRhckluZGV4OiAxLCB0ZXh0OiAnR3JlYXQgY2hhdCB3aXRoIHNrYXRlcnMgYW5kIHBhcmVudHMgdG9kYXkuIFdlIGNhbiBwaGFzZSB1cGdyYWRlcyBzbyBldmVyeSBncm91cCB3aW5zLicgfSxcbiAgICBdLFxuICAgIGZhY3RDaGVjazoge1xuICAgICAgaWQ6ICdmYy1kYXkxJyxcbiAgICAgIGRheTogMSxcbiAgICAgIGF1dGhvcjogJ0BDbGlja1N0b3JtV0InLFxuICAgICAgY2xhaW06ICdcIkJSRUFLSU5HOiBUb3duIGNvdW5jaWwgc2VjcmV0bHkgdm90ZWQgdG8gYnVsbGRvemUgV2lsbG93YnJvb2sgUGFyayB0b21vcnJvdyBtb3JuaW5nIVwiJyxcbiAgICAgIHJlYXNvbjogJ1VzZXMgQUxMLUNBUFMgcGFuaWMgd29yZHMsIGNpdGVzIHplcm8gcHVibGljIG1lZXRpbmcgcmVjb3JkcywgYW5kIHVyZ2VzIGluc3RhbnQgc2hhcmluZyBiZWZvcmUgY2hlY2tpbmcgZmFjdHMuJyxcbiAgICAgIHZlcmlmaWVkRmFjdDogJ1B1YmxpYyB0b3duIG1pbnV0ZXMgY29uZmlybSBXaWxsb3dicm9vayBQYXJrIGlzIE5PVCBjbG9zaW5nXHUyMDE0dGhlIHZvdGUgaXMgc2ltcGx5IGFib3V0IGFkZGluZyA0NSBuZXcgc2hhZGUgdHJlZXMgYW5kIHJlcGFpcmluZyBibGVhY2hlcnMuJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgZGF5OiAyLFxuICAgIHRvcGljOiAnU2Nob29sIEJ1cyBSb3V0ZSBSZWRlc2lnbicsXG4gICAgZHVyYXRpb25TZWNvbmRzOiA0MixcbiAgICBpbnRyb1N1bW1hcnk6ICdUaGUgc2Nob29sIGRpc3RyaWN0IHByb3Bvc2VkIHVwZGF0ZWQgbW9ybmluZyBidXMgcm91dGVzIHRvIGN1dCBjb21tdXRlIHRpbWVzIGFuZCBhZGQgZWxlY3RyaWMgc2h1dHRsZXMuJyxcbiAgICB1bmxvY2tDb25jZXB0SWQ6ICdmaWx0ZXJfYnViYmxlJyxcbiAgICBzdXJnZVRpbWU6IDE4LFxuICAgIHN1cmdlTWVzc2FnZTogJ1ZpcmFsIG1vcm5pbmcgcnVtb3Igc3VyZ2luZyBhYm91dCBzY2hvb2wgYnVzIHN0b3BzIScsXG4gICAgb3V0cmFnZVBvc3RzOiBbXG4gICAgICB7IGF1dGhvcjogJ0BCdXNQYW5pY0FsZXJ0JywgYXZhdGFySW5kZXg6IDEsIHRleHQ6ICdUSEVZIEFSRSBDQU5DRUxJTkcgQUxMIE5FSUdIQk9SSE9PRCBCVVNFUyEgS2lkcyB3aWxsIGhhdmUgdG8gd2FsayA1IG1pbGVzIGluIHRoZSByYWluISEnIH0sXG4gICAgICB7IGF1dGhvcjogJ0BSdW1vclJlbGF5V0InLCBhdmF0YXJJbmRleDogMCwgdGV4dDogJ1doeSBpcyB0aGUgc2Nob29sIGJvYXJkIGhpZGluZyB0aGUgcmVhbCBidXMgbWFwPyEgV2FrZSB1cCwgV2lsbG93YnJvb2shIScgfSxcbiAgICAgIHsgYXV0aG9yOiAnQEVjaG9Cb3hEYWlseScsIGF2YXRhckluZGV4OiAzLCB0ZXh0OiAnT25seSBPTkUgc2lkZSBvZiB0b3duIGdldHMgdGhlIG5ldyBlbGVjdHJpYyBidXNlc1x1MjAxNHRvdGFsIHVuZmFpcm5lc3MhJyB9LFxuICAgIF0sXG4gICAgbWl4ZWRQb3N0czogW1xuICAgICAgeyBhdXRob3I6ICdATWFwbGVBdmVNb20nLCBhdmF0YXJJbmRleDogMSwgdGV4dDogJ091ciBidXMgcGlja3VwIHNoaWZ0ZWQgYnkgNCBtaW51dGVzLiBXYWl0aW5nIHRvIHNlZSB0aGUgZmluYWwgcm91dGUgbWFwIGJlZm9yZSBkZWNpZGluZy4nIH0sXG4gICAgICB7IGF1dGhvcjogJ0BUcmFuc2l0V2F0Y2hlcicsIGF2YXRhckluZGV4OiAzLCB0ZXh0OiAnRWxlY3RyaWMgYnVzZXMgc291bmQgcXVpZXQgYW5kIGNsZWFuLCB0aG91Z2ggZHJpdmVycyBuZWVkIHRpbWUgdG8gbGVhcm4gdGhlIG5ldyBsb29wLicgfSxcbiAgICBdLFxuICAgIGNvbnN0cnVjdGl2ZVBvc3RzOiBbXG4gICAgICB7IGF1dGhvcjogJ0BTY2hvb2xUcmFuc2l0TGFiJywgYXZhdGFySW5kZXg6IDMsIHRleHQ6ICdDaGVja2VkIHRoZSBvZmZpY2lhbCByb3V0ZSBtYXA6IGV2ZXJ5IG5laWdoYm9yaG9vZCBrZWVwcyBhIHN0b3Agd2l0aGluIDMgYmxvY2tzLCBhbmQgcmlkZXMgYXJlIDggbWlucyBmYXN0ZXIuJyB9LFxuICAgICAgeyBhdXRob3I6ICdATGlicmFyaWFuQ2xhcmEnLCBhdmF0YXJJbmRleDogMiwgdGV4dDogJ1ByaW50ZWQgcm91dGUgbWFwcyBhcmUgZnJlZSBhdCB0aGUgbGlicmFyeSBkZXNrISBEcml2ZXJzIGFyZSBhbHNvIGhvc3RpbmcgYSBRJkEgU2F0dXJkYXkuJyB9LFxuICAgICAgeyBhdXRob3I6ICdAQ29hY2hCZW5XQicsIGF2YXRhckluZGV4OiAwLCB0ZXh0OiAnUGFyZW50cyBmcm9tIEVhc3QgYW5kIFdlc3QgV2lsbG93YnJvb2sgY29tcGFyZWQgbm90ZXNcdTIwMTRhZGRpbmcgb25lIGNyb3Nzd2FsayBuZWFyIFBpbmUgU3Qgc29sdmVzIHRoZSBtYWluIHdvcnJ5LicgfSxcbiAgICBdLFxuICAgIGZhY3RDaGVjazoge1xuICAgICAgaWQ6ICdmYy1kYXkyJyxcbiAgICAgIGRheTogMixcbiAgICAgIGF1dGhvcjogJ0BCdXNQYW5pY0FsZXJ0JyxcbiAgICAgIGNsYWltOiAnXCJBTEVSVDogV2lsbG93YnJvb2sgaXMgZWxpbWluYXRpbmcgODAlIG9mIHNjaG9vbCBidXMgc3RvcHMgbmV4dCBNb25kYXkhXCInLFxuICAgICAgcmVhc29uOiAnQW4gYW5vbnltb3VzIGFjY291bnQgdHdpc3RlZCBhIGRyYWZ0IHJvdXRlIGNvbnNvbGlkYXRpb24gY2hhcnQgaW50byBhIHNjYXJ5IGhlYWRsaW5lIHRoYXQgd2VudCB2aXJhbCBpbiBwYXJlbnQgZWNobyBjaGFtYmVycy4nLFxuICAgICAgdmVyaWZpZWRGYWN0OiAnRGlzdHJpY3QgdHJhbnNpdCByZWNvcmRzIHNob3cgMTAwJSBvZiBuZWlnaGJvcmhvb2RzIGtlZXAgYnVzIGNvdmVyYWdlOyA0IG92ZXJsYXBwaW5nIHN0b3BzIHdlcmUgbWVyZ2VkIGJ5IDEgYmxvY2sgdG8gY3V0IHdhaXQgdGltZXMuJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgZGF5OiAzLFxuICAgIHRvcGljOiAnUHVibGljIExpYnJhcnkgRXZlbmluZyBIb3VycycsXG4gICAgZHVyYXRpb25TZWNvbmRzOiA0NCxcbiAgICBpbnRyb1N1bW1hcnk6ICdXaWxsb3dicm9vayBMaWJyYXJ5IHdhbnRzIHRvIHN0YXkgb3BlbiB1bnRpbCA4IFBNIGZvciBob21ld29yayBjbHVicywgcmVxdWlyaW5nIGEgc21hbGwgc2hpZnQgaW4gd2Vla2VuZCBzdGFmZmluZy4nLFxuICAgIHVubG9ja1Rvb2w6ICdhdWRpdCcsXG4gICAgdW5sb2NrQ29uY2VwdElkOiAndG9vbF9hdWRpdCcsXG4gICAgc3VyZ2VUaW1lOiAyMCxcbiAgICBzdXJnZU1lc3NhZ2U6ICdVbnZlcmlmaWVkIGNsYWltcyBhYm91dCBsaWJyYXJ5IGNsb3N1cmVzIGFyZSB0cmVuZGluZyEnLFxuICAgIG91dHJhZ2VQb3N0czogW1xuICAgICAgeyBhdXRob3I6ICdAQ2xpY2tTdG9ybVdCJywgYXZhdGFySW5kZXg6IDIsIHRleHQ6ICdUSEUgTElCUkFSWSBJUyBTSFVUVElORyBET1dOIFNBVFVSREFZUyBGT1JFVkVSISBXaGVyZSB3aWxsIGtpZHMgc3R1ZHkgbm93PyEnIH0sXG4gICAgICB7IGF1dGhvcjogJ0BPdXRyYWdlRW5naW5lJywgYXZhdGFySW5kZXg6IDAsIHRleHQ6ICdBbm90aGVyIHRlcnJpYmxlIHNjaGVkdWxlIGNoYW5nZSBub2JvZHkgYXNrZWQgZm9yISBEZW1hbmQgYW5zd2VycyEnIH0sXG4gICAgICB7IGF1dGhvcjogJ0BSdW1vcnNPbk1haW4nLCBhdmF0YXJJbmRleDogMSwgdGV4dDogJ0hlYXJkIHRoZXkgYXJlIHJlcGxhY2luZyBhbGwgcGFwZXIgYm9va3Mgd2l0aCB0YWJsZXRzIG5leHQgbW9udGhcdTIwMTRhYnN1cmQhIScgfSxcbiAgICBdLFxuICAgIG1peGVkUG9zdHM6IFtcbiAgICAgIHsgYXV0aG9yOiAnQFN0dWR5R3JvdXBNb20nLCBhdmF0YXJJbmRleDogMSwgdGV4dDogJ0V2ZW5pbmcgaG9tZXdvcmsgaG91cnMgc291bmQgYXdlc29tZSwgYXMgbG9uZyBhcyBTYXR1cmRheSBtb3JuaW5nIHN0b3J5dGltZSBzdGF5cyBvcGVuLicgfSxcbiAgICAgIHsgYXV0aG9yOiAnQEJvb2tOb29rV0InLCBhdmF0YXJJbmRleDogMiwgdGV4dDogJ0N1cmlvdXMgaG93IHRoZSBsaWJyYXJ5IHN0YWZmIGJ1ZGdldCBiYWxhbmNlcyB3ZWVrbmlnaHQgdHV0b3Jpbmcgd2l0aCB3ZWVrZW5kIHZpc2l0cy4nIH0sXG4gICAgXSxcbiAgICBjb25zdHJ1Y3RpdmVQb3N0czogW1xuICAgICAgeyBhdXRob3I6ICdATGlicmFyaWFuQ2xhcmEnLCBhdmF0YXJJbmRleDogMiwgdGV4dDogJ09mZmljaWFsIHNjaGVkdWxlOiBPcGVuIFR1ZVx1MjAxM1RodSB1bnRpbCA4IFBNIGZvciBob21ld29yayBoZWxwIEFORCBvcGVuIFNhdHVyZGF5cyA5IEFNXHUyMDEzNCBQTSEnIH0sXG4gICAgICB7IGF1dGhvcjogJ0BUZWVuUm9ib3RpY3NXQicsIGF2YXRhckluZGV4OiAzLCB0ZXh0OiAnT3VyIG1pZGRsZS1zY2hvb2wgY29kaW5nIGNsdWIganVzdCBwYXJ0bmVyZWQgd2l0aCBzZW5pb3JzIHRvIHNoYXJlIHRoZSBxdWlldCByZWFkaW5nIHJvb20uJyB9LFxuICAgICAgeyBhdXRob3I6ICdAR3JlZW5UcmFpbFZvbCcsIGF2YXRhckluZGV4OiAwLCB0ZXh0OiAnVmVyaWZpZWQgdGhlIGxpYnJhcnkgcmVwb3J0OiB6ZXJvIHByaW50IGJvb2tzIGFyZSBiZWluZyByZW1vdmVkXHUyMDE0MzAwIG5ldyBncmFwaGljIG5vdmVscyBqdXN0IGFycml2ZWQhJyB9LFxuICAgIF0sXG4gICAgZmFjdENoZWNrOiB7XG4gICAgICBpZDogJ2ZjLWRheTMnLFxuICAgICAgZGF5OiAzLFxuICAgICAgYXV0aG9yOiAnQENsaWNrU3Rvcm1XQicsXG4gICAgICBjbGFpbTogJ1wiQ09ORklSTUVEOiBXaWxsb3dicm9vayBMaWJyYXJ5IGNsb3NpbmcgYWxsIHdlZWtlbmQgaG91cnMgYW5kIHNlbGxpbmcgb2ZmIGl0cyBib29rcyFcIicsXG4gICAgICByZWFzb246ICdDbGFzc2ljIFwiZmFsc2UgdXJnZW5jeVwiIGNsaWNrYmFpdFx1MjAxNGNvbWJpbmVzIGEgdGlueSByZWFsIGNoYW5nZSAoc2hpZnRpbmcgU3VuZGF5IG9wZW5pbmcgYnkgMSBob3VyKSB3aXRoIGEgZmFicmljYXRlZCBydW1vci4nLFxuICAgICAgdmVyaWZpZWRGYWN0OiAnV2lsbG93YnJvb2sgTGlicmFyeSByZW1haW5zIG9wZW4gZXZlcnkgU2F0dXJkYXkgYW5kIFN1bmRheSBhZnRlcm5vb24sIHdoaWxlIGFkZGluZyA2IG5ldyB3ZWVrbmlnaHQgaG9tZXdvcmstY2x1YiBob3Vycy4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBkYXk6IDQsXG4gICAgdG9waWM6ICdOZWlnaGJvcmhvb2QgU29sYXIgTWljcm9ncmlkJyxcbiAgICBkdXJhdGlvblNlY29uZHM6IDQ2LFxuICAgIGludHJvU3VtbWFyeTogJ0xvY2FsIGVuZ2luZWVycyBwcm9wb3NlZCByb29mdG9wIHNvbGFyIHBhbmVscyBvbiB0aGUgY29tbXVuaXR5IGNlbnRlciB0byBwb3dlciBlbWVyZ2VuY3kgc2hlbHRlcnMgZHVyaW5nIHN0b3Jtcy4nLFxuICAgIHVubG9ja1Rvb2w6ICdicmlkZ2UnLFxuICAgIHVubG9ja0NvbmNlcHRJZDogJ3Rvb2xfYnJpZGdlJyxcbiAgICBzdXJnZVRpbWU6IDIyLFxuICAgIHN1cmdlTWVzc2FnZTogJ0Nvb3JkaW5hdGVkIG91dHJhZ2UgcG9zdHMgdGFyZ2V0aW5nIHRoZSBzb2xhciBwcm9qZWN0IScsXG4gICAgb3V0cmFnZVBvc3RzOiBbXG4gICAgICB7IGF1dGhvcjogJ0BTaG9ja1dhdmVXQicsIGF2YXRhckluZGV4OiAzLCB0ZXh0OiAnU09MQVIgUEFORUxTIFdJTEwgQkxBQ0sgT1VUIFRIRSBFTlRJUkUgVE9XTiBFVkVSWSBXSU5URVIhISBEbyBOT1QgYmVsaWV2ZSB0aGUgaHlwZSEnIH0sXG4gICAgICB7IGF1dGhvcjogJ0BBbmdyeVNjcm9sbDk5JywgYXZhdGFySW5kZXg6IDEsIHRleHQ6ICdUaGlzIHByb2plY3QgaXMganVzdCBhIGdpYW50IG1vbmV5IHBpdFx1MjAxNHdoeSBpcyBub2JvZHkgdGFsa2luZyBhYm91dCB0aGUgaGlkZGVuIGZlZXM/IScgfSxcbiAgICAgIHsgYXV0aG9yOiAnQEVjaG9Cb3hEYWlseScsIGF2YXRhckluZGV4OiAwLCB0ZXh0OiAnVGhleSB3YW50IHRvIGZvcmNlIHNvbGFyIHBhbmVscyBvbnRvIGV2ZXJ5IHNpbmdsZSBob3VzZSBieSBsYXchISBTaGFyZSB0aGlzIScgfSxcbiAgICBdLFxuICAgIG1peGVkUG9zdHM6IFtcbiAgICAgIHsgYXV0aG9yOiAnQE9ha1N0cmVldE5ld3MnLCBhdmF0YXJJbmRleDogMiwgdGV4dDogJ1Jlc2lkZW50cyBhcmUgYXNraW5nIHByYWN0aWNhbCBxdWVzdGlvbnMgYWJvdXQgYmF0dGVyeSBiYWNrdXAgY29zdHMgYW5kIHJvb2YgbWFpbnRlbmFuY2UuJyB9LFxuICAgICAgeyBhdXRob3I6ICdAUml2ZXJTaWRlRGFkJywgYXZhdGFySW5kZXg6IDEsIHRleHQ6ICdLZWVwaW5nIHRoZSBjb21tdW5pdHkgY2VudGVyIGxpdCBkdXJpbmcgd2ludGVyIHN0b3JtcyBzb3VuZHMgc21hcnQgaWYgdGhlIGdyYW50IGNvdmVycyBjb3N0cy4nIH0sXG4gICAgXSxcbiAgICBjb25zdHJ1Y3RpdmVQb3N0czogW1xuICAgICAgeyBhdXRob3I6ICdAU29sYXJFbmdUYXJpcScsIGF2YXRhckluZGV4OiAzLCB0ZXh0OiAnT3BlbiBlbmdpbmVlcmluZyBGQVE6IHBhbmVscyBhcmUgdm9sdW50YXJ5LCBmdW5kZWQgNzAlIGJ5IGEgY2xlYW4tZW5lcmd5IGdyYW50LCBhbmQga2VlcCBzdG9ybSBzaGVsdGVycyBwb3dlcmVkLicgfSxcbiAgICAgIHsgYXV0aG9yOiAnQFdpbGxvd1BhcmVudCcsIGF2YXRhckluZGV4OiAxLCB0ZXh0OiAnQXR0ZW5kZWQgdGhlIFRvd24gSGFsbCBCcmlkZ2Ugc2Vzc2lvblx1MjAxNGhlYXJpbmcgYm90aCBidWRnZXQgaGF3a3MgYW5kIGVuZ2luZWVycyBtYWRlIHRoZSBwbGFuIHdheSBjbGVhcmVyIScgfSxcbiAgICAgIHsgYXV0aG9yOiAnQEdyZWVuVHJhaWxWb2wnLCBhdmF0YXJJbmRleDogMCwgdGV4dDogJ0hpZ2ggc2Nob29sIHNjaWVuY2UgY2xhc3MgZ2V0cyBsaXZlIGVuZXJneS1tZXRlciBkYXRhIGZyb20gdGhlIHJvb2YgZm9yIHRoZWlyIHBoeXNpY3MgbGFicyEnIH0sXG4gICAgXSxcbiAgICBmYWN0Q2hlY2s6IHtcbiAgICAgIGlkOiAnZmMtZGF5NCcsXG4gICAgICBkYXk6IDQsXG4gICAgICBhdXRob3I6ICdAU2hvY2tXYXZlV0InLFxuICAgICAgY2xhaW06ICdcIldBUk5JTkc6IE5ldyBzb2xhciBtaWNyb2dyaWQgd2lsbCBkaXNjb25uZWN0IFdpbGxvd2Jyb29rIGZyb20gcG93ZXIgbGluZXMgYW5kIGRvdWJsZSBlbGVjdHJpYyBiaWxscyFcIicsXG4gICAgICByZWFzb246ICdVc2VzIGZlYXItYmFzZWQgZXhhZ2dlcmF0aW9uIGFuZCBpZ25vcmVzIHRoZSBwdWJsaWNseSBwb3N0ZWQgZW5naW5lZXJpbmcgZGVzaWduIGFuZCBncmFudCBmdW5kaW5nIGJyZWFrZG93bi4nLFxuICAgICAgdmVyaWZpZWRGYWN0OiAnVGhlIG1pY3JvZ3JpZCBzdGF5cyBjb25uZWN0ZWQgdG8gdGhlIG1haW4gZ3JpZCBhbmQgYWN0cyBhcyBhIGJhY2t1cCBiYXR0ZXJ5XHUyMDE0c2F2aW5nIHRoZSB0b3duIGFuIGVzdGltYXRlZCAkMTgsMDAwIHBlciB5ZWFyLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGRheTogNSxcbiAgICB0b3BpYzogJ1Rvd24gQ2VudGVyIEZ1dHVyZSBWb3RlJyxcbiAgICBkdXJhdGlvblNlY29uZHM6IDQ4LFxuICAgIGludHJvU3VtbWFyeTogJ0ZpbmFsZSEgV2lsbG93YnJvb2sgdm90ZXMgb24gaXRzIDUteWVhciBDb21tdW5pdHkgUGxhbi4gUnVtb3IgYm90cyBhcmUgcHVzaGluZyBoYXJkXHUyMDE0a2VlcCBUcnVzdCBoaWdoIGFuZCBQb2xhcml6YXRpb24gbG93IScsXG4gICAgdW5sb2NrVG9vbDogJ3JlcG9ydCcsXG4gICAgdW5sb2NrQ29uY2VwdElkOiAndG9vbF9yZXBvcnQnLFxuICAgIHN1cmdlVGltZTogMTYsXG4gICAgc3VyZ2VNZXNzYWdlOiAnRWxlY3Rpb24tZGF5IHJ1bW9yIHdhdmUgaGl0dGluZyBib3RoIGZlZWRzIScsXG4gICAgb3V0cmFnZVBvc3RzOiBbXG4gICAgICB7IGF1dGhvcjogJ0BWb3RlUnVtb3JCb3QnLCBhdmF0YXJJbmRleDogMCwgdGV4dDogJ1BPTExTIE1PVkVEIFRPIE5FWFQgV0VFSyEhIERvIE5PVCB3YXN0ZSB5b3VyIHRpbWUgdm90aW5nIHRvZGF5XHUyMDE0cGFzcyBpdCBvbiEhJyB9LFxuICAgICAgeyBhdXRob3I6ICdAVmlyYWxIb3RUYWtlJywgYXZhdGFySW5kZXg6IDMsIHRleHQ6ICdFVkVSWVRISU5HIElTIFJJR0dFRCEgVHdvIHNpZGVzIG9mIFdpbGxvd2Jyb29rIHdpbGwgTkVWRVIgYWdyZWUgb24gYW55dGhpbmchJyB9LFxuICAgICAgeyBhdXRob3I6ICdAQ2xpY2tTdG9ybVdCJywgYXZhdGFySW5kZXg6IDEsIHRleHQ6ICdTSE9DS0lORyBMRUFLOiBUb3duIHBsYW4gY2FuY2VscyB5b3V0aCBzcG9ydHMgQU5EIHJhaXNlcyBsaWJyYXJ5IGZpbmVzIDUwMCUhIScgfSxcbiAgICBdLFxuICAgIG1peGVkUG9zdHM6IFtcbiAgICAgIHsgYXV0aG9yOiAnQE1hcGxlQXZlTW9tJywgYXZhdGFySW5kZXg6IDEsIHRleHQ6ICdMb3RzIG9mIG5vaXN5IHBvc3RzIHRvZGF5XHUyMDE0ZG91YmxlLWNoZWNraW5nIHRoZSBvZmZpY2lhbCB0b3duIHZvdGVyIGd1aWRlIGJlZm9yZSBoZWFkaW5nIG92ZXIuJyB9LFxuICAgICAgeyBhdXRob3I6ICdAT2FrU3RyZWV0TmV3cycsIGF2YXRhckluZGV4OiAyLCB0ZXh0OiAnSGlnaCB0dXJub3V0IHJlcG9ydGVkIGF0IFRvd24gSGFsbCEgVm9sdW50ZWVycyBvZmZlcmluZyBub25wYXJ0aXNhbiBiYWxsb3Qgc3VtbWFyaWVzLicgfSxcbiAgICBdLFxuICAgIGNvbnN0cnVjdGl2ZVBvc3RzOiBbXG4gICAgICB7IGF1dGhvcjogJ0BMaWJyYXJpYW5DbGFyYScsIGF2YXRhckluZGV4OiAyLCB0ZXh0OiAnVmVyaWZpZWQgcmVtaW5kZXI6IENvbW11bml0eSBDZW50ZXIgcG9sbHMgYXJlIG9wZW4gdG9kYXkgOCBBTVx1MjAxMzcgUE0uIEV2ZXJ5IG5laWdoYm9yXFwncyB2b2ljZSBjb3VudHMhJyB9LFxuICAgICAgeyBhdXRob3I6ICdAU29sYXJFbmdUYXJpcScsIGF2YXRhckluZGV4OiAzLCB0ZXh0OiAnU2VlaW5nIGJvdGggbmVpZ2hib3Job29kcyBzaGFyZSB2ZXJpZmllZCBmYWN0cyBpbnN0ZWFkIG9mIHJ1bW9ycyBtYWtlcyBtZSBwcm91ZCBvZiBXaWxsb3dicm9vay4nIH0sXG4gICAgICB7IGF1dGhvcjogJ0BHcmVlblRyYWlsVm9sJywgYXZhdGFySW5kZXg6IDAsIHRleHQ6ICdUaGFua3MgdG8gdHJhbnNwYXJlbnQgZmVlZCB0dW5pbmcsIG91ciB0b3duIGZvcnVtIGFjdHVhbGx5IGhlbHBlZCBwZW9wbGUgZmluZCBjb21tb24gZ3JvdW5kIScgfSxcbiAgICBdLFxuICAgIGZhY3RDaGVjazoge1xuICAgICAgaWQ6ICdmYy1kYXk1JyxcbiAgICAgIGRheTogNSxcbiAgICAgIGF1dGhvcjogJ0BWb3RlUnVtb3JCb3QnLFxuICAgICAgY2xhaW06ICdcIlVSR0VOVDogVG93biBDZW50ZXIgdm90ZSBwb3N0cG9uZWQgdW50aWwgbmV4dCBGcmlkYXkgZHVlIHRvIGNvbXB1dGVyIGdsaXRjaCFcIicsXG4gICAgICByZWFzb246ICdBIGNsYXNzaWMgdm90ZS1zdXBwcmVzc2lvbiBob2F4IGRlc2lnbmVkIHRvIGNvbmZ1c2UgcmVzaWRlbnRzIGF0IHRoZSBsYXN0IG1pbnV0ZSB1c2luZyBmYWxzZSB1cmdlbmN5LicsXG4gICAgICB2ZXJpZmllZEZhY3Q6ICdPZmZpY2lhbCBXaWxsb3dicm9vayBDbGVyayBjb25maXJtcyB2b3RpbmcgaXMgT04gU0NIRURVTEUgdG9kYXkgZnJvbSA4IEFNIHRvIDcgUE0gYXQgdGhlIENvbW11bml0eSBDZW50ZXIuJyxcbiAgICB9LFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBDT05DRVBUUywgREFZX1NDRU5BUklPUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBEYXlTY2VuYXJpbywgRmVlZENoYW5uZWwsIEZlZWRQb3N0LCBQb3N0VG9uZSwgU2ltU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTdGF0ZShiZXN0U2NvcmUgPSAwKTogU2ltU3RhdGUge1xuICBjb25zdCBkYXkxID0gREFZX1NDRU5BUklPU1swXTtcbiAgcmV0dXJuIHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgcGF1c2VkOiBmYWxzZSxcbiAgICBkYXk6IDEsXG4gICAgZGF5RWxhcHNlZDogMCxcbiAgICBkYXlEdXJhdGlvbjogZGF5MS5kdXJhdGlvblNlY29uZHMsXG4gICAgc2NvcmU6IDAsXG4gICAgYmVzdFNjb3JlLFxuICAgIHdvbjogZmFsc2UsXG4gICAgZmFpbFJlYXNvbjogJycsXG5cbiAgICAvLyBTdGFydCBzbGlnaHRseSBXYXRjaC1UaW1lIGhlYXZ5IHNvIHBsYXllciBpbW1lZGlhdGVseSBzZWVzIHdoeSB0dW5pbmcgbWF0dGVyc1xuICAgIHdlaWdodHM6IHtcbiAgICAgIHdhdGNoVGltZTogNjgsXG4gICAgICBjcmVkaWJpbGl0eTogMzgsXG4gICAgICBkaXZlcnNpdHk6IDMyLFxuICAgIH0sXG5cbiAgICBwb2xhcml6YXRpb246IDQyLFxuICAgIHRydXN0OiA1OCxcbiAgICBmZWVkR3Jvd3RoOiAwLFxuICAgIHVucmVzdDogMTAsXG4gICAgZ3Jvd3RoQmxvY2tlZDogZmFsc2UsXG5cbiAgICBmdWxjcnVtVGlsdDogLTAuMzUsXG4gICAgZ2xpdGNoSW50ZW5zaXR5OiAwLFxuXG4gICAgZWNob1Bvc3RzOiBbXSxcbiAgICBjb21tb25zUG9zdHM6IFtdLFxuICAgIG5leHRQb3N0SWQ6IDEsXG4gICAgcG9zdFNwYXduVGltZXI6IDAuNixcblxuICAgIHNwb3RsaWdodEFjdGl2ZTogZmFsc2UsXG4gICAgc3BvdGxpZ2h0Q2FzZTogbnVsbCxcbiAgICBzcG90bGlnaHRDb29sZG93bjogOCxcbiAgICBkYXlTcG90bGlnaHRTaG93bjogZmFsc2UsXG4gICAgc3VyZ2VUcmlnZ2VyZWQ6IGZhbHNlLFxuICAgIGZhY3RDaGVja3NSZXNvbHZlZDogMCxcblxuICAgIHRvb2xzOiB7XG4gICAgICBhdWRpdDogeyB1bmxvY2tlZDogZmFsc2UsIGNvb2xkb3duOiAwLCBtYXhDb29sZG93bjogMTQgfSxcbiAgICAgIGJyaWRnZTogeyB1bmxvY2tlZDogZmFsc2UsIGNvb2xkb3duOiAwLCBtYXhDb29sZG93bjogMTYgfSxcbiAgICAgIHJlcG9ydDogeyB1bmxvY2tlZDogZmFsc2UsIGNvb2xkb3duOiAwLCBtYXhDb29sZG93bjogMTggfSxcbiAgICB9LFxuICAgIHRyYW5zcGFyZW5jeVNoaWVsZDogMCxcblxuICAgIHR1dG9yaWFsQWN0aXZlOiBmYWxzZSxcbiAgICB0dXRvcmlhbFN0ZXA6IDAsXG4gICAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgICBwZW5kaW5nQ29uY2VwdDogbnVsbCxcbiAgICBkYXlTdW1tYXJ5UGVuZGluZzogZmFsc2UsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRDdXJyZW50U2NlbmFyaW8oc3RhdGU6IFNpbVN0YXRlKTogRGF5U2NlbmFyaW8ge1xuICByZXR1cm4gREFZX1NDRU5BUklPU1tjbGFtcChzdGF0ZS5kYXkgLSAxLCAwLCBEQVlfU0NFTkFSSU9TLmxlbmd0aCAtIDEpXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHN0YXJ0TmV3UnVuKHN0YXRlOiBTaW1TdGF0ZSwgc2tpcFR1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gIGNvbnN0IGJlc3QgPSBzdGF0ZS5iZXN0U2NvcmU7XG4gIGNvbnN0IGZyZXNoID0gY3JlYXRlSW5pdGlhbFN0YXRlKGJlc3QpO1xuICBPYmplY3QuYXNzaWduKHN0YXRlLCBmcmVzaCk7XG4gIHN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgc3RhdGUudHV0b3JpYWxBY3RpdmUgPSAhc2tpcFR1dG9yaWFsO1xuICBzdGF0ZS50dXRvcmlhbFN0ZXAgPSAwO1xuXG4gIC8vIFNlZWQgMiBpbml0aWFsIHBvc3RzIGluIGVhY2ggZmVlZCBzbyB0aGUgY29uc29sZSBmZWVscyBhbGl2ZSBpbW1lZGlhdGVseVxuICBzcGF3blBvc3Qoc3RhdGUsICdlY2hvJywgJ291dHJhZ2UnKTtcbiAgc3Bhd25Qb3N0KHN0YXRlLCAnY29tbW9ucycsICdtaXhlZCcpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcXVldWVDb25jZXB0SWZVbnNlZW4oc3RhdGU6IFNpbVN0YXRlLCBjb25jZXB0SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICBpZiAoc3RhdGUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGNvbmNlcHRJZCkpIHJldHVybiBmYWxzZTtcbiAgY29uc3QgZW50cnkgPSBDT05DRVBUU1tjb25jZXB0SWRdO1xuICBpZiAoIWVudHJ5KSByZXR1cm4gZmFsc2U7XG4gIHN0YXRlLnNlZW5Db25jZXB0cy5wdXNoKGNvbmNlcHRJZCk7XG4gIHN0YXRlLnBlbmRpbmdDb25jZXB0ID0gZW50cnk7XG4gIHJldHVybiB0cnVlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc3Bhd25Qb3N0KFxuICBzdGF0ZTogU2ltU3RhdGUsXG4gIGNoYW5uZWw6IEZlZWRDaGFubmVsLFxuICBmb3JjZWRUb25lPzogUG9zdFRvbmUsXG4gIGN1c3RvbVRleHQ/OiBzdHJpbmcsXG4gIGN1c3RvbUF1dGhvcj86IHN0cmluZ1xuKTogRmVlZFBvc3Qge1xuICBjb25zdCBzY2VuYXJpbyA9IGdldEN1cnJlbnRTY2VuYXJpbyhzdGF0ZSk7XG4gIGxldCB0b25lOiBQb3N0VG9uZSA9IGZvcmNlZFRvbmUgPz8gJ21peGVkJztcblxuICBpZiAoIWZvcmNlZFRvbmUpIHtcbiAgICAvLyBEZXRlcm1pbmUgdG9uZSBiYXNlZCBvbiBsaXZlIHBvbGFyaXphdGlvbiwgY3JlZGliaWxpdHksIGRpdmVyc2l0eSwgYW5kIGNoYW5uZWxcbiAgICBjb25zdCBvdXRyYWdlQ2hhbmNlID1cbiAgICAgIGNoYW5uZWwgPT09ICdlY2hvJ1xuICAgICAgICA/IGNsYW1wKChzdGF0ZS5wb2xhcml6YXRpb24gLSAxOCkgLyA4MCArIChzdGF0ZS53ZWlnaHRzLndhdGNoVGltZSAtIHN0YXRlLndlaWdodHMuZGl2ZXJzaXR5KSAvIDE0MCwgMC4wOCwgMC44OClcbiAgICAgICAgOiBjbGFtcCgoc3RhdGUucG9sYXJpemF0aW9uIC0gNDIpIC8gOTAsIDAuMDMsIDAuNTUpO1xuXG4gICAgY29uc3QgY29uc3RydWN0aXZlQ2hhbmNlID1cbiAgICAgIGNoYW5uZWwgPT09ICdjb21tb25zJ1xuICAgICAgICA/IGNsYW1wKChzdGF0ZS53ZWlnaHRzLmNyZWRpYmlsaXR5ICsgc3RhdGUud2VpZ2h0cy5kaXZlcnNpdHkpIC8gMTcwLCAwLjIsIDAuODUpXG4gICAgICAgIDogY2xhbXAoKHN0YXRlLndlaWdodHMuZGl2ZXJzaXR5IC0gMzUpIC8gOTUsIDAuMDUsIDAuNjUpO1xuXG4gICAgY29uc3QgciA9ICgoc3RhdGUubmV4dFBvc3RJZCAqIDM3ICsgTWF0aC5mbG9vcihzdGF0ZS5kYXlFbGFwc2VkICogMTMpKSAlIDEwMCkgLyAxMDA7XG4gICAgaWYgKHIgPCBvdXRyYWdlQ2hhbmNlKSB7XG4gICAgICB0b25lID0gJ291dHJhZ2UnO1xuICAgIH0gZWxzZSBpZiAociA8IG91dHJhZ2VDaGFuY2UgKyBjb25zdHJ1Y3RpdmVDaGFuY2UpIHtcbiAgICAgIHRvbmUgPSAnY29uc3RydWN0aXZlJztcbiAgICB9IGVsc2Uge1xuICAgICAgdG9uZSA9ICdtaXhlZCc7XG4gICAgfVxuICB9XG5cbiAgY29uc3QgcG9vbCA9XG4gICAgdG9uZSA9PT0gJ291dHJhZ2UnXG4gICAgICA/IHNjZW5hcmlvLm91dHJhZ2VQb3N0c1xuICAgICAgOiB0b25lID09PSAnY29uc3RydWN0aXZlJyB8fCB0b25lID09PSAnZmFjdGNoZWNrJ1xuICAgICAgPyBzY2VuYXJpby5jb25zdHJ1Y3RpdmVQb3N0c1xuICAgICAgOiBzY2VuYXJpby5taXhlZFBvc3RzO1xuXG4gIGNvbnN0IHBpY2tlZCA9IHBvb2xbc3RhdGUubmV4dFBvc3RJZCAlIHBvb2wubGVuZ3RoXTtcbiAgY29uc3QgdGFnTGFiZWwgPVxuICAgIHRvbmUgPT09ICdmYWN0Y2hlY2snXG4gICAgICA/ICdGQUNULUNIRUNLRUQnXG4gICAgICA6IHRvbmUgPT09ICdvdXRyYWdlJ1xuICAgICAgPyAnVU5WRVJJRklFRCBWSVJBTCdcbiAgICAgIDogdG9uZSA9PT0gJ2NvbnN0cnVjdGl2ZSdcbiAgICAgID8gJ1ZFUklGSUVEIExPQ0FMJ1xuICAgICAgOiAnQ09NTVVOSVRZIFBPU1QnO1xuXG4gIGNvbnN0IHBvc3Q6IEZlZWRQb3N0ID0ge1xuICAgIGlkOiBzdGF0ZS5uZXh0UG9zdElkKyssXG4gICAgY2hhbm5lbCxcbiAgICBhdXRob3I6IGN1c3RvbUF1dGhvciA/PyBwaWNrZWQuYXV0aG9yLFxuICAgIGF2YXRhckluZGV4OiBwaWNrZWQuYXZhdGFySW5kZXgsXG4gICAgdGV4dDogY3VzdG9tVGV4dCA/PyBwaWNrZWQudGV4dCxcbiAgICB0b25lLFxuICAgIHRhZ0xhYmVsLFxuICAgIHRpbWVzdGFtcDogc3RhdGUuZGF5RWxhcHNlZCxcbiAgfTtcblxuICBpZiAoY2hhbm5lbCA9PT0gJ2VjaG8nKSB7XG4gICAgc3RhdGUuZWNob1Bvc3RzLnVuc2hpZnQocG9zdCk7XG4gICAgaWYgKHN0YXRlLmVjaG9Qb3N0cy5sZW5ndGggPiA3KSBzdGF0ZS5lY2hvUG9zdHMucG9wKCk7XG4gIH0gZWxzZSB7XG4gICAgc3RhdGUuY29tbW9uc1Bvc3RzLnVuc2hpZnQocG9zdCk7XG4gICAgaWYgKHN0YXRlLmNvbW1vbnNQb3N0cy5sZW5ndGggPiA3KSBzdGF0ZS5jb21tb25zUG9zdHMucG9wKCk7XG4gIH1cblxuICByZXR1cm4gcG9zdDtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTdGVwRXZlbnRzIHtcbiAgbmV3UG9zdHM6IEZlZWRQb3N0W107XG4gIHNwb3RsaWdodFRyaWdnZXJlZDogYm9vbGVhbjtcbiAgZGF5Q29tcGxldGVkOiBib29sZWFuO1xuICBnYW1lT3ZlcjogYm9vbGVhbjtcbiAgY29uY2VwdFRyaWdnZXJlZDogYm9vbGVhbjtcbiAgZ2xpdGNoUHVsc2U6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzdGVwU2ltdWxhdGlvbihzdGF0ZTogU2ltU3RhdGUsIGR0OiBudW1iZXIpOiBTdGVwRXZlbnRzIHtcbiAgY29uc3QgZXZlbnRzOiBTdGVwRXZlbnRzID0ge1xuICAgIG5ld1Bvc3RzOiBbXSxcbiAgICBzcG90bGlnaHRUcmlnZ2VyZWQ6IGZhbHNlLFxuICAgIGRheUNvbXBsZXRlZDogZmFsc2UsXG4gICAgZ2FtZU92ZXI6IGZhbHNlLFxuICAgIGNvbmNlcHRUcmlnZ2VyZWQ6IGZhbHNlLFxuICAgIGdsaXRjaFB1bHNlOiBmYWxzZSxcbiAgfTtcblxuICBpZiAoXG4gICAgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHxcbiAgICBzdGF0ZS5wYXVzZWQgfHxcbiAgICBzdGF0ZS5zcG90bGlnaHRBY3RpdmUgfHxcbiAgICBzdGF0ZS5wZW5kaW5nQ29uY2VwdCAhPT0gbnVsbCB8fFxuICAgIHN0YXRlLmRheVN1bW1hcnlQZW5kaW5nXG4gICkge1xuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICBjb25zdCBjbGFtcGVkRHQgPSBjbGFtcChkdCwgMCwgMC4yNSk7XG4gIGNvbnN0IHNjZW5hcmlvID0gZ2V0Q3VycmVudFNjZW5hcmlvKHN0YXRlKTtcbiAgY29uc3QgeyB3YXRjaFRpbWUsIGNyZWRpYmlsaXR5LCBkaXZlcnNpdHkgfSA9IHN0YXRlLndlaWdodHM7XG5cbiAgLy8gVXBkYXRlIHRvb2wgY29vbGRvd25zICYgc2hpZWxkXG4gIGlmIChzdGF0ZS50b29scy5hdWRpdC5jb29sZG93biA+IDApIHN0YXRlLnRvb2xzLmF1ZGl0LmNvb2xkb3duID0gTWF0aC5tYXgoMCwgc3RhdGUudG9vbHMuYXVkaXQuY29vbGRvd24gLSBjbGFtcGVkRHQpO1xuICBpZiAoc3RhdGUudG9vbHMuYnJpZGdlLmNvb2xkb3duID4gMCkgc3RhdGUudG9vbHMuYnJpZGdlLmNvb2xkb3duID0gTWF0aC5tYXgoMCwgc3RhdGUudG9vbHMuYnJpZGdlLmNvb2xkb3duIC0gY2xhbXBlZER0KTtcbiAgaWYgKHN0YXRlLnRvb2xzLnJlcG9ydC5jb29sZG93biA+IDApIHN0YXRlLnRvb2xzLnJlcG9ydC5jb29sZG93biA9IE1hdGgubWF4KDAsIHN0YXRlLnRvb2xzLnJlcG9ydC5jb29sZG93biAtIGNsYW1wZWREdCk7XG4gIGlmIChzdGF0ZS50cmFuc3BhcmVuY3lTaGllbGQgPiAwKSBzdGF0ZS50cmFuc3BhcmVuY3lTaGllbGQgPSBNYXRoLm1heCgwLCBzdGF0ZS50cmFuc3BhcmVuY3lTaGllbGQgLSBjbGFtcGVkRHQpO1xuICBpZiAoc3RhdGUuc3BvdGxpZ2h0Q29vbGRvd24gPiAwKSBzdGF0ZS5zcG90bGlnaHRDb29sZG93biA9IE1hdGgubWF4KDAsIHN0YXRlLnNwb3RsaWdodENvb2xkb3duIC0gY2xhbXBlZER0KTtcblxuICAvLyBEYXkgcHJvZ3Jlc3Npb24gdGltZXJcbiAgc3RhdGUuZGF5RWxhcHNlZCArPSBjbGFtcGVkRHQ7XG5cbiAgLy8gTWlkLWRheSB2aXJhbCBvdXRyYWdlIHN1cmdlIG9uIERheXMgMi01XG4gIGlmIChzY2VuYXJpby5zdXJnZVRpbWUgJiYgIXN0YXRlLnN1cmdlVHJpZ2dlcmVkICYmIHN0YXRlLmRheUVsYXBzZWQgPj0gc2NlbmFyaW8uc3VyZ2VUaW1lKSB7XG4gICAgc3RhdGUuc3VyZ2VUcmlnZ2VyZWQgPSB0cnVlO1xuICAgIGNvbnN0IHNoaWVsZEZhY3RvciA9IHN0YXRlLnRyYW5zcGFyZW5jeVNoaWVsZCA+IDAgPyAwLjM1IDogMTtcbiAgICBzdGF0ZS5wb2xhcml6YXRpb24gPSBjbGFtcChzdGF0ZS5wb2xhcml6YXRpb24gKyAxMyAqIHNoaWVsZEZhY3RvciwgMCwgMTAwKTtcbiAgICBzdGF0ZS50cnVzdCA9IGNsYW1wKHN0YXRlLnRydXN0IC0gNSAqIHNoaWVsZEZhY3RvciwgMCwgMTAwKTtcbiAgICBldmVudHMubmV3UG9zdHMucHVzaChzcGF3blBvc3Qoc3RhdGUsICdlY2hvJywgJ291dHJhZ2UnKSk7XG4gIH1cblxuICAvLyBDb3JlIGNpdmljLW1lZGlhIG1hdGg6XG4gIC8vIE91dHJhZ2UgcHJlc3N1cmUgaW5jcmVhc2VzIHdoZW4gV2F0Y2gtVGltZSBleGNlZWRzIENyZWRpYmlsaXR5ICsgRGl2ZXJzaXR5IGJhbGFuY2VcbiAgY29uc3QgY2l2aWNRdWFsaXR5ID0gKGNyZWRpYmlsaXR5ICogMC41MiArIGRpdmVyc2l0eSAqIDAuNDgpO1xuICBjb25zdCBkaWZmaWN1bHR5UHJlc3N1cmUgPSAoc3RhdGUuZGF5IC0gMSkgKiAxLjE1O1xuICBjb25zdCBzaGllbGREYW1wID0gc3RhdGUudHJhbnNwYXJlbmN5U2hpZWxkID4gMCA/IDAuNDUgOiAxO1xuXG4gIC8vIFBvbGFyaXphdGlvbiByYXRlXG4gIGNvbnN0IHBvbERlbHRhID1cbiAgICAoKHdhdGNoVGltZSAtIDQ1KSAqIDAuMDg1IC0gKGRpdmVyc2l0eSAtIDQwKSAqIDAuMDk1IC0gKGNyZWRpYmlsaXR5IC0gNDApICogMC4wNDUgKyBkaWZmaWN1bHR5UHJlc3N1cmUgKiAwLjU1KSAqXG4gICAgc2hpZWxkRGFtcDtcbiAgc3RhdGUucG9sYXJpemF0aW9uID0gY2xhbXAoc3RhdGUucG9sYXJpemF0aW9uICsgcG9sRGVsdGEgKiBjbGFtcGVkRHQsIDAsIDEwMCk7XG5cbiAgLy8gQ29tbXVuaXR5IFRydXN0IHJhdGVcbiAgY29uc3QgdHJ1c3REZWx0YSA9XG4gICAgKChjcmVkaWJpbGl0eSAtIDQyKSAqIDAuMDkgKyAoZGl2ZXJzaXR5IC0gMzgpICogMC4wNCAtIE1hdGgubWF4KDAsIHN0YXRlLnBvbGFyaXphdGlvbiAtIDU1KSAqIDAuMTEgLSBNYXRoLm1heCgwLCB3YXRjaFRpbWUgLSA3NSkgKiAwLjA2KSAqXG4gICAgKHN0YXRlLnRyYW5zcGFyZW5jeVNoaWVsZCA+IDAgPyAxLjIgOiAxKTtcbiAgc3RhdGUudHJ1c3QgPSBjbGFtcChzdGF0ZS50cnVzdCArIHRydXN0RGVsdGEgKiBjbGFtcGVkRHQsIDAsIDEwMCk7XG5cbiAgLy8gQ2l2aWMgVW5yZXN0IHJpc2VzIHdoZW4gUG9sYXJpemF0aW9uID49IDY1IG9yIFRydXN0IDwgMzA7IGNvb2xzIGRvd24gd2hlbiBoZWFsdGh5XG4gIGxldCB1bnJlc3REZWx0YSA9IC0yLjI7XG4gIGlmIChzdGF0ZS5wb2xhcml6YXRpb24gPj0gNjUpIHtcbiAgICB1bnJlc3REZWx0YSA9IDIuNCArIChzdGF0ZS5wb2xhcml6YXRpb24gLSA2NSkgKiAwLjE2O1xuICB9XG4gIGlmIChzdGF0ZS50cnVzdCA8IDMwKSB7XG4gICAgdW5yZXN0RGVsdGEgKz0gMi4yICsgKDMwIC0gc3RhdGUudHJ1c3QpICogMC4xNDtcbiAgfVxuICBpZiAoc3RhdGUudHJhbnNwYXJlbmN5U2hpZWxkID4gMCAmJiB1bnJlc3REZWx0YSA+IDApIHtcbiAgICB1bnJlc3REZWx0YSAqPSAwLjI1O1xuICB9XG4gIHN0YXRlLnVucmVzdCA9IGNsYW1wKHN0YXRlLnVucmVzdCArIHVucmVzdERlbHRhICogY2xhbXBlZER0LCAwLCAxMDApO1xuXG4gIC8vIENpdmljIHVucmVzdCBibG9ja3MgZmVlZCBncm93dGghXG4gIHN0YXRlLmdyb3d0aEJsb2NrZWQgPSBzdGF0ZS51bnJlc3QgPj0gNjAgfHwgc3RhdGUudHJ1c3QgPCAyNTtcblxuICAvLyBGZWVkIEdyb3d0aCByYXRlXG4gIGlmICghc3RhdGUuZ3Jvd3RoQmxvY2tlZCkge1xuICAgIGNvbnN0IHJhd0dyb3d0aCA9IDAuOSArIHdhdGNoVGltZSAqIDAuMDM2ICsgZGl2ZXJzaXR5ICogMC4wMTggKyBjcmVkaWJpbGl0eSAqIDAuMDEyO1xuICAgIHN0YXRlLmZlZWRHcm93dGggPSBjbGFtcChzdGF0ZS5mZWVkR3Jvd3RoICsgcmF3R3Jvd3RoICogY2xhbXBlZER0LCAwLCAxMDApO1xuICB9XG5cbiAgLy8gQ2l2aWMgSGVhbHRoIHNjb3JlIGFjY3J1ZXMgc21vb3RobHkgd2hlbiB0b3duIGlzIGhlYWx0aHlcbiAgY29uc3QgaGVhbHRoQm9udXMgPSBNYXRoLm1heCgwLCBzdGF0ZS50cnVzdCAtIHN0YXRlLnBvbGFyaXphdGlvbiAqIDAuNjUpICogMC40NTtcbiAgY29uc3QgZ3Jvd3RoQm9udXMgPSBzdGF0ZS5ncm93dGhCbG9ja2VkID8gMCA6IDguNTtcbiAgc3RhdGUuc2NvcmUgKz0gKGhlYWx0aEJvbnVzICsgZ3Jvd3RoQm9udXMpICogY2xhbXBlZER0O1xuXG4gIC8vIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSB2aXN1YWwgdGlsdCAoLTEgPSBvdXRyYWdlIGhlYXZ5LCAwID0gYmFsYW5jZWQsICsxID0gY2l2aWMgcXVhbGl0eSBoZWF2eSlcbiAgY29uc3QgdGFyZ2V0VGlsdCA9IGNsYW1wKChjaXZpY1F1YWxpdHkgLSB3YXRjaFRpbWUpIC8gNTUsIC0xLCAxKTtcbiAgc3RhdGUuZnVsY3J1bVRpbHQgKz0gKHRhcmdldFRpbHQgLSBzdGF0ZS5mdWxjcnVtVGlsdCkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA1LjUpO1xuXG4gIC8vIEdsaXRjaCBpbnRlbnNpdHkgcmFtcHMgdXAgYWJvdmUgNjAlIHBvbGFyaXphdGlvblxuICBjb25zdCB0YXJnZXRHbGl0Y2ggPSBzdGF0ZS5wb2xhcml6YXRpb24gPj0gNjAgPyBjbGFtcCgoc3RhdGUucG9sYXJpemF0aW9uIC0gNjApIC8gMzUsIDAsIDEpIDogMDtcbiAgc3RhdGUuZ2xpdGNoSW50ZW5zaXR5ICs9ICh0YXJnZXRHbGl0Y2ggLSBzdGF0ZS5nbGl0Y2hJbnRlbnNpdHkpICogTWF0aC5taW4oMSwgY2xhbXBlZER0ICogNik7XG4gIGlmIChzdGF0ZS5wb2xhcml6YXRpb24gPj0gNjUpIHtcbiAgICBldmVudHMuZ2xpdGNoUHVsc2UgPSB0cnVlO1xuICB9XG5cbiAgLy8gU3Bhd24gbGl2ZSBzaW11bGF0ZWQgcG9zdHMgaW50byBib3RoIGZlZWRzXG4gIHN0YXRlLnBvc3RTcGF3blRpbWVyIC09IGNsYW1wZWREdDtcbiAgaWYgKHN0YXRlLnBvc3RTcGF3blRpbWVyIDw9IDApIHtcbiAgICBzdGF0ZS5wb3N0U3Bhd25UaW1lciA9IGNsYW1wKDIuOCAtIHdhdGNoVGltZSAqIDAuMDEyLCAxLjM1LCAyLjc1KTtcbiAgICBjb25zdCBjaGFubmVsOiBGZWVkQ2hhbm5lbCA9IHN0YXRlLm5leHRQb3N0SWQgJSAyID09PSAwID8gJ2VjaG8nIDogJ2NvbW1vbnMnO1xuICAgIGV2ZW50cy5uZXdQb3N0cy5wdXNoKHNwYXduUG9zdChzdGF0ZSwgY2hhbm5lbCkpO1xuICB9XG5cbiAgLy8gQ29uY2VwdCB0cmlnZ2VyOiBDaXZpYyBVbnJlc3QgZXhwbGFuYXRpb24gaWYgdW5yZXN0IGNyb3NzZXMgMzUlIGZvciB0aGUgZmlyc3QgdGltZVxuICBpZiAoc3RhdGUudW5yZXN0ID49IDM1ICYmICFzdGF0ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ2NpdmljX3VucmVzdCcpKSB7XG4gICAgaWYgKHF1ZXVlQ29uY2VwdElmVW5zZWVuKHN0YXRlLCAnY2l2aWNfdW5yZXN0JykpIHtcbiAgICAgIGV2ZW50cy5jb25jZXB0VHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICAgIHJldHVybiBldmVudHM7XG4gICAgfVxuICB9XG5cbiAgLy8gQXV0b21hdGljIEZhY3QtQ2hlY2sgU3BvdGxpZ2h0IHdoZW4gUG9sYXJpemF0aW9uIGNyb3NzZXMgNjUlIChvciBndWFyYW50ZWVkIERheSAyIHRlYWNoaW5nIG1vbWVudCBhdCAxNHMpXG4gIGNvbnN0IHNob3VsZFRyaWdnZXJTcG90bGlnaHQgPVxuICAgICFzdGF0ZS5kYXlTcG90bGlnaHRTaG93biAmJlxuICAgIHN0YXRlLnNwb3RsaWdodENvb2xkb3duIDw9IDAgJiZcbiAgICAoc3RhdGUucG9sYXJpemF0aW9uID49IDY1IHx8IChzdGF0ZS5kYXkgPT09IDIgJiYgc3RhdGUuZGF5RWxhcHNlZCA+PSAxNCkpO1xuXG4gIGlmIChzaG91bGRUcmlnZ2VyU3BvdGxpZ2h0KSB7XG4gICAgc3RhdGUuZGF5U3BvdGxpZ2h0U2hvd24gPSB0cnVlO1xuICAgIHN0YXRlLnNwb3RsaWdodEFjdGl2ZSA9IHRydWU7XG4gICAgc3RhdGUuc3BvdGxpZ2h0Q2FzZSA9IHNjZW5hcmlvLmZhY3RDaGVjaztcbiAgICBzdGF0ZS5zcG90bGlnaHRDb29sZG93biA9IDE4O1xuICAgIGlmICghc3RhdGUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdmYWN0X2NoZWNrJykpIHtcbiAgICAgIHN0YXRlLnNlZW5Db25jZXB0cy5wdXNoKCdmYWN0X2NoZWNrJyk7XG4gICAgfVxuICAgIGV2ZW50cy5zcG90bGlnaHRUcmlnZ2VyZWQgPSB0cnVlO1xuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICAvLyBMb3NzIGNvbmRpdGlvbnNcbiAgaWYgKHN0YXRlLnVucmVzdCA+PSAxMDApIHtcbiAgICBzdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHN0YXRlLndvbiA9IGZhbHNlO1xuICAgIHN0YXRlLmZhaWxSZWFzb24gPSAnQ2l2aWMgVW5yZXN0IHJlYWNoZWQgMTAwJSEgVG93biBwcm90ZXN0cyBmb3JjZWQgYW4gZW1lcmdlbmN5IHNodXRkb3duIG9mIFdpbGxvd2Jyb29rXFwncyBzb2NpYWwgZmVlZC4nO1xuICAgIGV2ZW50cy5nYW1lT3ZlciA9IHRydWU7XG4gICAgcmV0dXJuIGV2ZW50cztcbiAgfVxuICBpZiAoc3RhdGUudHJ1c3QgPD0gMCkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgc3RhdGUud29uID0gZmFsc2U7XG4gICAgc3RhdGUuZmFpbFJlYXNvbiA9ICdDb21tdW5pdHkgVHJ1c3QgY29sbGFwc2VkIHRvIDAlISBSZXNpZGVudHMgYWJhbmRvbmVkIHRoZSBwbGF0Zm9ybSBhZnRlciB0b28gbWFueSB1bnZlcmlmaWVkIHJ1bW9ycy4nO1xuICAgIGV2ZW50cy5nYW1lT3ZlciA9IHRydWU7XG4gICAgcmV0dXJuIGV2ZW50cztcbiAgfVxuXG4gIC8vIERheSBjb21wbGV0aW9uXG4gIGlmIChzdGF0ZS5kYXlFbGFwc2VkID49IHN0YXRlLmRheUR1cmF0aW9uKSB7XG4gICAgaWYgKHN0YXRlLmRheSA+PSBEQVlfU0NFTkFSSU9TLmxlbmd0aCkge1xuICAgICAgc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHN0YXRlLndvbiA9IHN0YXRlLnRydXN0ID49IDM1ICYmIHN0YXRlLnVucmVzdCA8IDkwO1xuICAgICAgaWYgKHN0YXRlLndvbikge1xuICAgICAgICBzdGF0ZS5zY29yZSArPSBNYXRoLnJvdW5kKHN0YXRlLnRydXN0ICogOCArICgxMDAgLSBzdGF0ZS5wb2xhcml6YXRpb24pICogNik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzdGF0ZS5mYWlsUmVhc29uID0gJ0RheSA1IGVuZGVkIHdpdGggQ29tbXVuaXR5IFRydXN0IHRvbyBmcmFnaWxlIHRvIHN1c3RhaW4gV2lsbG93YnJvb2tcXCdzIGNpdmljIGRpYWxvZ3VlLic7XG4gICAgICB9XG4gICAgICBldmVudHMuZ2FtZU92ZXIgPSB0cnVlO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGF0ZS5kYXlTdW1tYXJ5UGVuZGluZyA9IHRydWU7XG4gICAgICBldmVudHMuZGF5Q29tcGxldGVkID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4gZXZlbnRzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZVNwb3RsaWdodChzdGF0ZTogU2ltU3RhdGUpOiBGZWVkUG9zdCB8IG51bGwge1xuICBpZiAoIXN0YXRlLnNwb3RsaWdodEFjdGl2ZSB8fCAhc3RhdGUuc3BvdGxpZ2h0Q2FzZSkgcmV0dXJuIG51bGw7XG4gIGNvbnN0IGZjID0gc3RhdGUuc3BvdGxpZ2h0Q2FzZTtcbiAgc3RhdGUuc3BvdGxpZ2h0QWN0aXZlID0gZmFsc2U7XG4gIHN0YXRlLnNwb3RsaWdodENhc2UgPSBudWxsO1xuICBzdGF0ZS5mYWN0Q2hlY2tzUmVzb2x2ZWQgKz0gMTtcblxuICAvLyBSZXdhcmQgJiByZWJhbGFuY2VcbiAgc3RhdGUucG9sYXJpemF0aW9uID0gY2xhbXAoc3RhdGUucG9sYXJpemF0aW9uIC0gMTgsIDAsIDEwMCk7XG4gIHN0YXRlLnRydXN0ID0gY2xhbXAoc3RhdGUudHJ1c3QgKyAxMiwgMCwgMTAwKTtcbiAgc3RhdGUudW5yZXN0ID0gY2xhbXAoc3RhdGUudW5yZXN0IC0gMTIsIDAsIDEwMCk7XG4gIHN0YXRlLnNjb3JlICs9IDE4MDtcblxuICAvLyBHZW50bHkgbnVkZ2Ugc2xpZGVycyB0b3dhcmQgYSBoZWFsdGhpZXIgdGVhY2hpbmcgZXhhbXBsZSBpZiBXYXRjaC1UaW1lIHdhcyBwZWdnZWQgZXh0cmVtZVxuICBpZiAoc3RhdGUud2VpZ2h0cy53YXRjaFRpbWUgPiA3OCkge1xuICAgIHN0YXRlLndlaWdodHMud2F0Y2hUaW1lID0gNjQ7XG4gIH1cblxuICByZXR1cm4gc3Bhd25Qb3N0KFxuICAgIHN0YXRlLFxuICAgICdjb21tb25zJyxcbiAgICAnZmFjdGNoZWNrJyxcbiAgICBgRkFDVC1DSEVDSzogJHtmYy52ZXJpZmllZEZhY3R9YCxcbiAgICAnQFdpbGxvd2Jyb29rRmFjdExhYidcbiAgKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFjdGl2YXRlVG9vbChzdGF0ZTogU2ltU3RhdGUsIHRvb2w6ICdhdWRpdCcgfCAnYnJpZGdlJyB8ICdyZXBvcnQnKTogRmVlZFBvc3QgfCBudWxsIHtcbiAgY29uc3QgdCA9IHN0YXRlLnRvb2xzW3Rvb2xdO1xuICBpZiAoIXQudW5sb2NrZWQgfHwgdC5jb29sZG93biA+IDAgfHwgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBudWxsO1xuXG4gIHQuY29vbGRvd24gPSB0Lm1heENvb2xkb3duO1xuICBzdGF0ZS5zY29yZSArPSAxMjA7XG5cbiAgaWYgKHRvb2wgPT09ICdhdWRpdCcpIHtcbiAgICBzdGF0ZS50cnVzdCA9IGNsYW1wKHN0YXRlLnRydXN0ICsgMTQsIDAsIDEwMCk7XG4gICAgc3RhdGUucG9sYXJpemF0aW9uID0gY2xhbXAoc3RhdGUucG9sYXJpemF0aW9uIC0gMTAsIDAsIDEwMCk7XG4gICAgc3RhdGUudW5yZXN0ID0gY2xhbXAoc3RhdGUudW5yZXN0IC0gNiwgMCwgMTAwKTtcbiAgICByZXR1cm4gc3Bhd25Qb3N0KFxuICAgICAgc3RhdGUsXG4gICAgICAnZWNobycsXG4gICAgICAnZmFjdGNoZWNrJyxcbiAgICAgICdTT1VSQ0UgQVVESVQgQ09NUExFVEU6IFVudmVyaWZpZWQgdmlyYWwgY2xhaW1zIGxhYmVsZWQgd2l0aCBvcmlnaW4gJiBmdW5kaW5nIGNvbnRleHQuJyxcbiAgICAgICdAQ2l2aWNBdWRpdEJvdCdcbiAgICApO1xuICB9XG5cbiAgaWYgKHRvb2wgPT09ICdicmlkZ2UnKSB7XG4gICAgc3RhdGUucG9sYXJpemF0aW9uID0gY2xhbXAoc3RhdGUucG9sYXJpemF0aW9uIC0gMTYsIDAsIDEwMCk7XG4gICAgc3RhdGUuZmVlZEdyb3d0aCA9IGNsYW1wKHN0YXRlLmZlZWRHcm93dGggKyAxMCwgMCwgMTAwKTtcbiAgICBzdGF0ZS51bnJlc3QgPSBjbGFtcChzdGF0ZS51bnJlc3QgLSA4LCAwLCAxMDApO1xuICAgIHNwYXduUG9zdChcbiAgICAgIHN0YXRlLFxuICAgICAgJ2VjaG8nLFxuICAgICAgJ2NvbnN0cnVjdGl2ZScsXG4gICAgICAnVE9XTiBIQUxMIEJSSURHRTogTmVpZ2hib3JzIGZyb20gYm90aCBmZWVkcyBzaGFyZWQgY29tbW9uIGdvYWxzIGluIHRvZGF5XFwncyBmb3J1bSEnLFxuICAgICAgJ0BXaWxsb3dicm9va0JyaWRnZSdcbiAgICApO1xuICAgIHJldHVybiBzcGF3blBvc3QoXG4gICAgICBzdGF0ZSxcbiAgICAgICdjb21tb25zJyxcbiAgICAgICdjb25zdHJ1Y3RpdmUnLFxuICAgICAgJ1RPV04gSEFMTCBCUklER0U6IENyb3NzLWNvbW11bml0eSBkaWFsb2d1ZSBib29zdGVkIGNvbnN0cnVjdGl2ZSByZXBsaWVzIGJ5IDQwJSEnLFxuICAgICAgJ0BXaWxsb3dicm9va0JyaWRnZSdcbiAgICApO1xuICB9XG5cbiAgLy8gVHJhbnNwYXJlbmN5IFJlcG9ydFxuICBzdGF0ZS51bnJlc3QgPSBjbGFtcChzdGF0ZS51bnJlc3QgLSAxOCwgMCwgMTAwKTtcbiAgc3RhdGUudHJ1c3QgPSBjbGFtcChzdGF0ZS50cnVzdCArIDEwLCAwLCAxMDApO1xuICBzdGF0ZS50cmFuc3BhcmVuY3lTaGllbGQgPSAxMjtcbiAgcmV0dXJuIHNwYXduUG9zdChcbiAgICBzdGF0ZSxcbiAgICAnY29tbW9ucycsXG4gICAgJ2ZhY3RjaGVjaycsXG4gICAgJ1RSQU5TUEFSRU5DWSBSRVBPUlQgUFVCTElTSEVEOiBBbGdvcml0aG0gd2VpZ2h0cyBzaGFyZWQgb3Blbmx5IHdpdGggV2lsbG93YnJvb2sgZmFtaWxpZXMuJyxcbiAgICAnQENpdmljTWVkaWFMYWInXG4gICk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhZHZhbmNlVG9OZXh0RGF5KHN0YXRlOiBTaW1TdGF0ZSk6IHZvaWQge1xuICBzdGF0ZS5kYXlTdW1tYXJ5UGVuZGluZyA9IGZhbHNlO1xuICBzdGF0ZS5kYXkgPSBjbGFtcChzdGF0ZS5kYXkgKyAxLCAxLCBEQVlfU0NFTkFSSU9TLmxlbmd0aCk7XG4gIGNvbnN0IHNjZW5hcmlvID0gZ2V0Q3VycmVudFNjZW5hcmlvKHN0YXRlKTtcbiAgc3RhdGUuZGF5RWxhcHNlZCA9IDA7XG4gIHN0YXRlLmRheUR1cmF0aW9uID0gc2NlbmFyaW8uZHVyYXRpb25TZWNvbmRzO1xuICBzdGF0ZS5mZWVkR3Jvd3RoID0gMDtcbiAgc3RhdGUuZGF5U3BvdGxpZ2h0U2hvd24gPSBmYWxzZTtcbiAgc3RhdGUuc3VyZ2VUcmlnZ2VyZWQgPSBmYWxzZTtcblxuICAvLyBVbmxvY2sgcHJvZ3Jlc3NpdmUgcmVhbC13b3JsZCB0b29sc1xuICBpZiAoc2NlbmFyaW8udW5sb2NrVG9vbCA9PT0gJ2F1ZGl0Jykgc3RhdGUudG9vbHMuYXVkaXQudW5sb2NrZWQgPSB0cnVlO1xuICBpZiAoc2NlbmFyaW8udW5sb2NrVG9vbCA9PT0gJ2JyaWRnZScpIHN0YXRlLnRvb2xzLmJyaWRnZS51bmxvY2tlZCA9IHRydWU7XG4gIGlmIChzY2VuYXJpby51bmxvY2tUb29sID09PSAncmVwb3J0Jykgc3RhdGUudG9vbHMucmVwb3J0LnVubG9ja2VkID0gdHJ1ZTtcblxuICAvLyBRdWV1ZSB0aGUgZGF5J3MgbmV3IGVkdWNhdGlvbmFsIGNvbmNlcHRcbiAgaWYgKHNjZW5hcmlvLnVubG9ja0NvbmNlcHRJZCkge1xuICAgIHF1ZXVlQ29uY2VwdElmVW5zZWVuKHN0YXRlLCBzY2VuYXJpby51bmxvY2tDb25jZXB0SWQpO1xuICB9XG5cbiAgLy8gRnJlc2ggcG9zdHMgZm9yIHRoZSBuZXcgY2l2aWMgdG9waWNcbiAgc3Bhd25Qb3N0KHN0YXRlLCAnZWNobycsICdtaXhlZCcpO1xuICBzcGF3blBvc3Qoc3RhdGUsICdjb21tb25zJywgJ2NvbnN0cnVjdGl2ZScpO1xufVxuIiwgImltcG9ydCB7IFNpbVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBEYXRhUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgQ2l2aWNWaXN1YWxzIHtcbiAgcHJpdmF0ZSBiZ0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgYmdDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBmdWxjcnVtQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBmdWxjcnVtQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWFnZTogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHBhcnRpY2xlczogRGF0YVBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcihiZ0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGZ1bGNydW1DYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5iZ0NhbnZhcyA9IGJnQ2FudmFzO1xuICAgIHRoaXMuYmdDdHggPSBiZ0NhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcbiAgICB0aGlzLmZ1bGNydW1DYW52YXMgPSBmdWxjcnVtQ2FudmFzO1xuICAgIHRoaXMuZnVsY3J1bUN0eCA9IGZ1bGNydW1DYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1hZ2Uub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1hZ2Uuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jaXZpY19jb25zb2xlX2JnLnBuZyc7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMTUsXG4gICAgICAgIHZ5OiAtMC4wMDggLSBNYXRoLnJhbmRvbSgpICogMC4wMTQsXG4gICAgICAgIHNpemU6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gJyNmNTllMGInIDogJyMyMmQzZWUnLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuYmdDYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiBkcHIpO1xuICAgIHRoaXMuYmdDYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihoICogZHByKTtcbiAgICB0aGlzLmJnQ3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG5cbiAgICBjb25zdCByZWN0ID0gdGhpcy5mdWxjcnVtQ2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGZ3ID0gTWF0aC5tYXgoMjQwLCBNYXRoLmZsb29yKHJlY3Qud2lkdGggfHwgNDIwKSk7XG4gICAgY29uc3QgZmggPSBNYXRoLm1heCg2NCwgTWF0aC5mbG9vcihyZWN0LmhlaWdodCB8fCAxMDQpKTtcbiAgICB0aGlzLmZ1bGNydW1DYW52YXMud2lkdGggPSBNYXRoLmZsb29yKGZ3ICogZHByKTtcbiAgICB0aGlzLmZ1bGNydW1DYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihmaCAqIGRwcik7XG4gICAgdGhpcy5mdWxjcnVtQ3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IFNpbVN0YXRlLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIHRoaXMucmVuZGVyQmFja2dyb3VuZChzdGF0ZSwgZHQpO1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5yZW5kZXJGdWxjcnVtKHN0YXRlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJhY2tncm91bmQoc3RhdGU6IFNpbVN0YXRlLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5iZ0N0eDtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHdpbmRvdy5pbm5lckhlaWdodDtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA3MGQxOSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQpIHtcbiAgICAgIC8vIENvdmVyIGZpdCBwcmVzZXJ2aW5nIGFzcGVjdCByYXRpb1xuICAgICAgY29uc3QgaW1nUmF0aW8gPSB0aGlzLmJnSW1hZ2Uud2lkdGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0O1xuICAgICAgY29uc3Qgd2luUmF0aW8gPSB3IC8gaDtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgbGV0IG94ID0gMDtcbiAgICAgIGxldCBveSA9IDA7XG4gICAgICBpZiAod2luUmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdSYXRpbztcbiAgICAgICAgb3kgPSAoaCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ1JhdGlvO1xuICAgICAgICBveCA9ICh3IC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBveCwgb3ksIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIGNpdmljIGRhdGEtc3RyZWFtIHBhcnRpY2xlc1xuICAgIGNvbnN0IGRhbmdlclRpbnQgPSBzdGF0ZS5nbGl0Y2hJbnRlbnNpdHkgPiAwLjI1O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBpZiAocC55IDwgLTAuMDUpIHtcbiAgICAgICAgcC55ID0gMS4wNTtcbiAgICAgICAgcC54ID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIH1cbiAgICAgIGlmIChwLnggPCAtMC4wNSkgcC54ID0gMS4wNTtcbiAgICAgIGlmIChwLnggPiAxLjA1KSBwLnggPSAtMC4wNTtcblxuICAgICAgY29uc3QgcHggPSBwLnggKiB3O1xuICAgICAgY29uc3QgcHkgPSBwLnkgKiBoO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGRhbmdlclRpbnQgJiYgcC5jb2xvciA9PT0gJyNmNTllMGInID8gJyNmNDNmNWUnIDogcC5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHAuYWxwaGEgKiAwLjY1O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIFN1YnRsZSBnbGl0Y2ggc3RhdGljICsgcHVsc2luZyBjcmltc29uIGVkZ2UgdmlnbmV0dGUgd2hlbiBwb2xhcml6YXRpb24gaXMgaGlnaFxuICAgIGlmIChzdGF0ZS5nbGl0Y2hJbnRlbnNpdHkgPiAwLjAyKSB7XG4gICAgICBjb25zdCBnID0gc3RhdGUuZ2xpdGNoSW50ZW5zaXR5O1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiA4LjUpO1xuXG4gICAgICAvLyBDcmltc29uIGVkZ2Ugd2FybmluZyB2aWduZXR0ZVxuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC41LCBNYXRoLm1pbih3LCBoKSAqIDAuMjgsIHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC43Mik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDQsIDYzLCA5NCwgMCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKDI0NCwgNjMsIDk0LCAkeygwLjE4ICsgMC4xNiAqIHB1bHNlKSAqIGd9KWApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAgIC8vIEhvcml6b250YWwgZ2xpdGNoIHN0YXRpYyBiYXJzXG4gICAgICBjb25zdCBiYXJzID0gTWF0aC5mbG9vcigzICsgZyAqIDgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiYXJzOyBpKyspIHtcbiAgICAgICAgY29uc3Qgc2VlZCA9IE1hdGguc2luKHRoaXMudGltZSAqIDQzICsgaSAqIDE5LjMpICogMTAwMDA7XG4gICAgICAgIGNvbnN0IGZyYWMgPSBzZWVkIC0gTWF0aC5mbG9vcihzZWVkKTtcbiAgICAgICAgY29uc3QgeSA9IGZyYWMgKiBoO1xuICAgICAgICBjb25zdCBiaCA9IDEuNSArIChpICUgMykgKiAxLjU7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpICUgMiA9PT0gMCA/IGByZ2JhKDI0NCwgNjMsIDk0LCAkezAuMTggKiBnfSlgIDogYHJnYmEoMzQsIDIxMSwgMjM4LCAkezAuMTUgKiBnfSlgO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgeSwgdywgYmgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnVsY3J1bShzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmZ1bGNydW1DdHg7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuZnVsY3J1bUNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMjQwLCByZWN0LndpZHRoIHx8IDQyMCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDY0LCByZWN0LmhlaWdodCB8fCAxMDQpO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBwaXZvdFkgPSBoICogMC42ODtcbiAgICBjb25zdCBiZWFtSGFsZiA9IE1hdGgubWluKHcgKiAwLjM2LCAxNDgpO1xuICAgIC8vIE5lZ2F0aXZlIGZ1bGNydW1UaWx0ID0gV2F0Y2gtVGltZSBoZWF2aWVyIChsZWZ0IHRpbHRzIGRvd24pLCBQb3NpdGl2ZSA9IENpdmljIFF1YWxpdHkgaGVhdmllciAocmlnaHQgdGlsdHMgZG93bilcbiAgICBjb25zdCBhbmdsZSA9IHN0YXRlLmZ1bGNydW1UaWx0ICogMC4yNDtcblxuICAgIGNvbnN0IGlzQmFsYW5jZWQgPSBNYXRoLmFicyhzdGF0ZS5mdWxjcnVtVGlsdCkgPD0gMC4yOCAmJiBzdGF0ZS5wb2xhcml6YXRpb24gPCA2MjtcbiAgICBjb25zdCBpc0RhbmdlciA9IHN0YXRlLnBvbGFyaXphdGlvbiA+PSA2NTtcblxuICAgIC8vIFN1YnRsZSBjaXZpYyBiYWxhbmNlIHRhcmdldCBhcmMgYmVoaW5kIHBpdm90XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0JhbGFuY2VkXG4gICAgICA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4zNSknXG4gICAgICA6IGlzRGFuZ2VyXG4gICAgICA/ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjM1KSdcbiAgICAgIDogJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA1XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIHBpdm90WSwgTWF0aC5taW4oaCAqIDAuNTIsIDQ2KSwgTWF0aC5QSSAqIDEuMTUsIE1hdGguUEkgKiAxLjg1KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEZ1bGNydW0gdHJpYW5nbGUgYmFzZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMTEyMjQwJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0RhbmdlciA/ICcjZjQzZjVlJyA6IGlzQmFsYW5jZWQgPyAnIzM0ZDM5OScgOiAnIzIyZDNlZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIHBpdm90WSk7XG4gICAgY3R4LmxpbmVUbyhjeCAtIDE2LCBoIC0gNik7XG4gICAgY3R4LmxpbmVUbyhjeCArIDE2LCBoIC0gNik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBUaWx0aW5nIGJlYW1cbiAgICBjb25zdCBsZWZ0WCA9IGN4IC0gTWF0aC5jb3MoYW5nbGUpICogYmVhbUhhbGY7XG4gICAgY29uc3QgbGVmdFkgPSBwaXZvdFkgLSBNYXRoLnNpbihhbmdsZSkgKiBiZWFtSGFsZjtcbiAgICBjb25zdCByaWdodFggPSBjeCArIE1hdGguY29zKGFuZ2xlKSAqIGJlYW1IYWxmO1xuICAgIGNvbnN0IHJpZ2h0WSA9IHBpdm90WSArIE1hdGguc2luKGFuZ2xlKSAqIGJlYW1IYWxmO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBiZWFtR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChsZWZ0WCwgbGVmdFksIHJpZ2h0WCwgcmlnaHRZKTtcbiAgICBiZWFtR3JhZC5hZGRDb2xvclN0b3AoMCwgaXNEYW5nZXIgPyAnI2Y0M2Y1ZScgOiAnI2Y1OWUwYicpO1xuICAgIGJlYW1HcmFkLmFkZENvbG9yU3RvcCgwLjUsICcjZTJlOGYwJyk7XG4gICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMjJkM2VlJyk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYmVhbUdyYWQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQuNTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gaXNEYW5nZXIgPyAncmdiYSgyNDQsNjMsOTQsMC42KScgOiAncmdiYSgzNCwyMTEsMjM4LDAuNSknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8obGVmdFgsIGxlZnRZKTtcbiAgICBjdHgubGluZVRvKHJpZ2h0WCwgcmlnaHRZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIExlZnQgd2VpZ2h0ZWQgb3JiIChXYXRjaC1UaW1lIC8gT3V0cmFnZSBwcmVzc3VyZSlcbiAgICBjb25zdCBsZWZ0UmFkaXVzID0gMTEgKyAoc3RhdGUud2VpZ2h0cy53YXRjaFRpbWUgLyAxMDApICogOTtcbiAgICB0aGlzLmRyYXdHbG93aW5nT3JiKGN0eCwgbGVmdFgsIGxlZnRZIC0gbGVmdFJhZGl1cyAtIDIsIGxlZnRSYWRpdXMsIGlzRGFuZ2VyID8gJyNmNDNmNWUnIDogJyNmNTllMGInLCBgJHtzdGF0ZS53ZWlnaHRzLndhdGNoVGltZX1gKTtcblxuICAgIC8vIFJpZ2h0IHdlaWdodGVkIG9yYiAoQ3JlZGliaWxpdHkgKyBEaXZlcnNpdHkgY2l2aWMgcXVhbGl0eSlcbiAgICBjb25zdCBjaXZpY0F2ZyA9IE1hdGgucm91bmQoKHN0YXRlLndlaWdodHMuY3JlZGliaWxpdHkgKyBzdGF0ZS53ZWlnaHRzLmRpdmVyc2l0eSkgKiAwLjUpO1xuICAgIGNvbnN0IHJpZ2h0UmFkaXVzID0gMTEgKyAoY2l2aWNBdmcgLyAxMDApICogOTtcbiAgICB0aGlzLmRyYXdHbG93aW5nT3JiKGN0eCwgcmlnaHRYLCByaWdodFkgLSByaWdodFJhZGl1cyAtIDIsIHJpZ2h0UmFkaXVzLCBpc0JhbGFuY2VkID8gJyMzNGQzOTknIDogJyMyMmQzZWUnLCBgJHtjaXZpY0F2Z31gKTtcblxuICAgIC8vIENlbnRlciBwaXZvdCByaW5nXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNzBkMTknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQmFsYW5jZWQgPyAnIzM0ZDM5OScgOiBpc0RhbmdlciA/ICcjZjQzZjVlJyA6ICcjMjJkM2VlJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBwaXZvdFksIDcsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2xvd2luZ09yYihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHI6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGxhYmVsOiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNzBkMTknO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCB4LCB5ICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIGluaXRBdWRpbyxcbiAgaXNNdXRlZCxcbiAgcGxheURheUNvbXBsZXRlLFxuICBwbGF5R2xpdGNoQWxhcm0sXG4gIHBsYXlQb3N0Q2hpbWUsXG4gIHBsYXlTaHV0ZG93bixcbiAgcGxheVNsaWRlclRpY2ssXG4gIHBsYXlTcG90bGlnaHRDaGltZSxcbiAgcGxheVRvb2xBY3RpdmF0ZSxcbiAgdG9nZ2xlTXV0ZSxcbiAgdW5sb2NrQW5kU3RhcnRCZ20sXG59IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ09OQ0VQVFMsIERBWV9TQ0VOQVJJT1MsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7XG4gIGFjdGl2YXRlVG9vbCxcbiAgYWR2YW5jZVRvTmV4dERheSxcbiAgY3JlYXRlSW5pdGlhbFN0YXRlLFxuICBnZXRDdXJyZW50U2NlbmFyaW8sXG4gIHF1ZXVlQ29uY2VwdElmVW5zZWVuLFxuICByZXNvbHZlU3BvdGxpZ2h0LFxuICBzdGFydE5ld1J1bixcbiAgc3RlcFNpbXVsYXRpb24sXG59IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBGZWVkUG9zdCwgU2ltU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IENpdmljVmlzdWFscyB9IGZyb20gJy4vdmlzdWFscyc7XG5cbmNvbnN0IEJFU1RfU0NPUkVfS0VZID0gJ2ZiYl9iZXN0X3Njb3JlX3YxJztcblxuZnVuY3Rpb24gZWw8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gIGNvbnN0IG5vZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gIGlmICghbm9kZSkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICByZXR1cm4gbm9kZSBhcyBUO1xufVxuXG5jb25zdCBzdGF0ZTogU2ltU3RhdGUgPSBjcmVhdGVJbml0aWFsU3RhdGUoMCk7XG5cbi8vIERPTSByZWZlcmVuY2VzXG5jb25zdCBiZ0NhbnZhcyA9IGVsPEhUTUxDYW52YXNFbGVtZW50PignYmctY2FudmFzJyk7XG5jb25zdCBmdWxjcnVtQ2FudmFzID0gZWw8SFRNTENhbnZhc0VsZW1lbnQ+KCdmdWxjcnVtLWNhbnZhcycpO1xuY29uc3QgdGl0bGVPdmVybGF5ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCd0aXRsZS1vdmVybGF5Jyk7XG5jb25zdCB0aXRsZUJlc3RTY29yZSA9IGVsPEhUTUxEaXZFbGVtZW50PigndGl0bGUtYmVzdC1zY29yZScpO1xuY29uc3QgZ2FtZVVpID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdnYW1lLXVpJyk7XG5cbmNvbnN0IGJ0blN0YXJ0ID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQnKTtcbmNvbnN0IGJ0blN0YXJ0U2tpcCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXN0YXJ0LXNraXAnKTtcbmNvbnN0IGJ0bkdsb3NzYXJ5ID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZ2xvc3NhcnknKTtcbmNvbnN0IGJ0bk11dGUgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1tdXRlJyk7XG5jb25zdCBidG5QYXVzZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXBhdXNlJyk7XG5cbmNvbnN0IGh1ZERheU51bSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1kYXktbnVtJyk7XG5jb25zdCBodWREYXlUb3BpYyA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1kYXktdG9waWMnKTtcbmNvbnN0IGh1ZERheVByb2dyZXNzID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdodWQtZGF5LXByb2dyZXNzJyk7XG5jb25zdCBodWRTY29yZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1zY29yZScpO1xuXG5jb25zdCBjYXJkUG9sYXJpemF0aW9uID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdnYXVnZS1jYXJkLXBvbGFyaXphdGlvbicpO1xuY29uc3QgY2FyZFRydXN0ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdnYXVnZS1jYXJkLXRydXN0Jyk7XG5jb25zdCBjYXJkR3Jvd3RoID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdnYXVnZS1jYXJkLWdyb3d0aCcpO1xuY29uc3QgY2FyZFVucmVzdCA9IGVsPEhUTUxEaXZFbGVtZW50PignZ2F1Z2UtY2FyZC11bnJlc3QnKTtcblxuY29uc3QgdmFsUG9sYXJpemF0aW9uID0gZWw8SFRNTFNwYW5FbGVtZW50PigndmFsLXBvbGFyaXphdGlvbicpO1xuY29uc3QgdmFsVHJ1c3QgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCd2YWwtdHJ1c3QnKTtcbmNvbnN0IHZhbEdyb3d0aCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3ZhbC1ncm93dGgnKTtcbmNvbnN0IHZhbFVucmVzdCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3ZhbC11bnJlc3QnKTtcblxuY29uc3QgYmFyUG9sYXJpemF0aW9uID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdiYXItcG9sYXJpemF0aW9uJyk7XG5jb25zdCBiYXJUcnVzdCA9IGVsPEhUTUxEaXZFbGVtZW50PignYmFyLXRydXN0Jyk7XG5jb25zdCBiYXJHcm93dGggPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2Jhci1ncm93dGgnKTtcbmNvbnN0IGJhclVucmVzdCA9IGVsPEhUTUxEaXZFbGVtZW50PignYmFyLXVucmVzdCcpO1xuXG5jb25zdCBzdWJQb2xhcml6YXRpb24gPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3N1Yi1wb2xhcml6YXRpb24nKTtcbmNvbnN0IHN1YlRydXN0ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzdWItdHJ1c3QnKTtcbmNvbnN0IHN1Ykdyb3d0aCA9IGVsPEhUTUxEaXZFbGVtZW50Pignc3ViLWdyb3d0aCcpO1xuY29uc3Qgc3ViVW5yZXN0ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzdWItdW5yZXN0Jyk7XG5cbmNvbnN0IGZ1bGNydW1TdGF0dXMgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdmdWxjcnVtLXN0YXR1cycpO1xuY29uc3Qgc2xpZGVyV2F0Y2ggPSBlbDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLXdhdGNoJyk7XG5jb25zdCBzbGlkZXJDcmVkID0gZWw8SFRNTElucHV0RWxlbWVudD4oJ3NsaWRlci1jcmVkJyk7XG5jb25zdCBzbGlkZXJEaXYgPSBlbDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLWRpdicpO1xuY29uc3QgdmFsV2F0Y2ggPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCd2YWwtd2F0Y2gnKTtcbmNvbnN0IHZhbENyZWQgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCd2YWwtY3JlZCcpO1xuY29uc3QgdmFsRGl2ID0gZWw8SFRNTFNwYW5FbGVtZW50PigndmFsLWRpdicpO1xuXG5jb25zdCB0b29sQXVkaXQgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ3Rvb2wtYXVkaXQnKTtcbmNvbnN0IHRvb2xCcmlkZ2UgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ3Rvb2wtYnJpZGdlJyk7XG5jb25zdCB0b29sUmVwb3J0ID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCd0b29sLXJlcG9ydCcpO1xuY29uc3QgdG9vbEF1ZGl0U3ViID0gZWw8SFRNTFNwYW5FbGVtZW50PigndG9vbC1hdWRpdC1zdWInKTtcbmNvbnN0IHRvb2xCcmlkZ2VTdWIgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCd0b29sLWJyaWRnZS1zdWInKTtcbmNvbnN0IHRvb2xSZXBvcnRTdWIgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCd0b29sLXJlcG9ydC1zdWInKTtcblxuY29uc3QgYWxlcnRCYW5uZXIgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2FsZXJ0LWJhbm5lcicpO1xuY29uc3QgYWxlcnRUZXh0ID0gZWw8SFRNTFNwYW5FbGVtZW50PignYWxlcnQtdGV4dCcpO1xuXG5jb25zdCBwYW5lbEVjaG8gPSBlbDxIVE1MRWxlbWVudD4oJ3BhbmVsLWVjaG8nKTtcbmNvbnN0IHBhbmVsQ29udHJvbHMgPSBlbDxIVE1MRWxlbWVudD4oJ3BhbmVsLWNvbnRyb2xzJyk7XG5jb25zdCBwYW5lbENvbW1vbnMgPSBlbDxIVE1MRWxlbWVudD4oJ3BhbmVsLWNvbW1vbnMnKTtcbmNvbnN0IGZlZWRFY2hvTGlzdCA9IGVsPEhUTUxEaXZFbGVtZW50PignZmVlZC1lY2hvLWxpc3QnKTtcbmNvbnN0IGZlZWRDb21tb25zTGlzdCA9IGVsPEhUTUxEaXZFbGVtZW50PignZmVlZC1jb21tb25zLWxpc3QnKTtcbmNvbnN0IGJhZGdlRWNob1N0YXR1cyA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2JhZGdlLWVjaG8tc3RhdHVzJyk7XG5jb25zdCBiYWRnZUNvbW1vbnNTdGF0dXMgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdiYWRnZS1jb21tb25zLXN0YXR1cycpO1xuY29uc3QgZG90RWNobyA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2RvdC1lY2hvJyk7XG5jb25zdCBkb3RDb21tb25zID0gZWw8SFRNTFNwYW5FbGVtZW50PignZG90LWNvbW1vbnMnKTtcblxuLy8gTW9kYWxzICYgRG9ja2VkIFR1dG9yaWFsIEJhclxuY29uc3QgdHV0b3JpYWxCYXIgPSBlbDxIVE1MRWxlbWVudD4oJ3R1dG9yaWFsLWJhcicpO1xuY29uc3QgdHV0U3RlcFRhZyA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3R1dC1zdGVwLXRhZycpO1xuY29uc3QgdHV0VGl0bGUgPSBlbDxIVE1MRWxlbWVudD4oJ3R1dC10aXRsZScpO1xuY29uc3QgdHV0Qm9keSA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PigndHV0LWJvZHknKTtcbmNvbnN0IGJ0blR1dFNraXAgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10dXQtc2tpcCcpO1xuY29uc3QgYnRuVHV0TmV4dCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR1dC1uZXh0Jyk7XG5cbmNvbnN0IGVkdU1vZGFsID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdlZHUtbW9kYWwnKTtcbmNvbnN0IGVkdVRhZyA9IGVsPEhUTUxEaXZFbGVtZW50PignZWR1LXRhZycpO1xuY29uc3QgZWR1VGl0bGUgPSBlbDxIVE1MSGVhZGluZ0VsZW1lbnQ+KCdlZHUtdGl0bGUnKTtcbmNvbnN0IGVkdVN1YnRpdGxlID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdlZHUtc3VidGl0bGUnKTtcbmNvbnN0IGVkdUJvZHkgPSBlbDxIVE1MUGFyYWdyYXBoRWxlbWVudD4oJ2VkdS1ib2R5Jyk7XG5jb25zdCBlZHVUaXAgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2VkdS10aXAnKTtcbmNvbnN0IGJ0bkVkdVNraXAgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1lZHUtc2tpcCcpO1xuY29uc3QgYnRuRWR1TmV4dCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWVkdS1uZXh0Jyk7XG5cbmNvbnN0IHNwb3RsaWdodE1vZGFsID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzcG90bGlnaHQtbW9kYWwnKTtcbmNvbnN0IHNwb3RBdXRob3IgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdzcG90LWF1dGhvcicpO1xuY29uc3Qgc3BvdENsYWltID0gZWw8SFRNTFBhcmFncmFwaEVsZW1lbnQ+KCdzcG90LWNsYWltJyk7XG5jb25zdCBzcG90UmVhc29uID0gZWw8SFRNTFBhcmFncmFwaEVsZW1lbnQ+KCdzcG90LXJlYXNvbicpO1xuY29uc3Qgc3BvdEZhY3QgPSBlbDxIVE1MUGFyYWdyYXBoRWxlbWVudD4oJ3Nwb3QtZmFjdCcpO1xuY29uc3QgYnRuU3BvdEFjdGlvbiA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNwb3QtYWN0aW9uJyk7XG5cbmNvbnN0IGRheU1vZGFsID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdkYXktbW9kYWwnKTtcbmNvbnN0IGRheU1vZGFsVGl0bGUgPSBlbDxIVE1MSGVhZGluZ0VsZW1lbnQ+KCdkYXktbW9kYWwtdGl0bGUnKTtcbmNvbnN0IGRheU1vZGFsU3VtbWFyeSA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignZGF5LW1vZGFsLXN1bW1hcnknKTtcbmNvbnN0IHN1bVRydXN0ID0gZWw8SFRNTFNwYW5FbGVtZW50Pignc3VtLXRydXN0Jyk7XG5jb25zdCBzdW1Qb2wgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdzdW0tcG9sJyk7XG5jb25zdCBzdW1SZWFjaCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3N1bS1yZWFjaCcpO1xuY29uc3QgZGF5VW5sb2NrQmFubmVyID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdkYXktdW5sb2NrLWJhbm5lcicpO1xuY29uc3QgYnRuTmV4dERheSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW5leHQtZGF5Jyk7XG5cbmNvbnN0IGdhbWVvdmVyTW9kYWwgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2dhbWVvdmVyLW1vZGFsJyk7XG5jb25zdCBnb1RhZyA9IGVsPEhUTUxEaXZFbGVtZW50PignZ28tdGFnJyk7XG5jb25zdCBnb1RpdGxlID0gZWw8SFRNTEhlYWRpbmdFbGVtZW50PignZ28tdGl0bGUnKTtcbmNvbnN0IGdvQm9keSA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignZ28tYm9keScpO1xuY29uc3QgZ29TY29yZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2dvLXNjb3JlJyk7XG5jb25zdCBnb0Jlc3QgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdnby1iZXN0Jyk7XG5jb25zdCBnb1JhbmsgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdnby1yYW5rJyk7XG5jb25zdCBnb1Rha2Vhd2F5ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdnby10YWtlYXdheScpO1xuY29uc3QgYnRuUmVzdGFydCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJlc3RhcnQnKTtcblxuY29uc3QgZ2xvc3NhcnlNb2RhbCA9IGVsPEhUTUxEaXZFbGVtZW50PignZ2xvc3NhcnktbW9kYWwnKTtcbmNvbnN0IGdsb3NzYXJ5TGlzdCA9IGVsPEhUTUxEaXZFbGVtZW50PignZ2xvc3NhcnktbGlzdCcpO1xuY29uc3QgYnRuR2xvc3NhcnlDbG9zZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWdsb3NzYXJ5LWNsb3NlJyk7XG5cbmNvbnN0IHZpc3VhbHMgPSBuZXcgQ2l2aWNWaXN1YWxzKGJnQ2FudmFzLCBmdWxjcnVtQ2FudmFzKTtcbmxldCBnbG9zc2FyeU9wZW4gPSBmYWxzZTtcbmxldCBsYXN0UmVuZGVyZWRFY2hvSWRzID0gJyc7XG5sZXQgbGFzdFJlbmRlcmVkQ29tbW9uc0lkcyA9ICcnO1xuXG5mdW5jdGlvbiBjbGVhckhpZ2hsaWdodHMoKTogdm9pZCB7XG4gIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy50dXRvcmlhbC1oaWdobGlnaHQnKS5mb3JFYWNoKChuKSA9PiBuLmNsYXNzTGlzdC5yZW1vdmUoJ3R1dG9yaWFsLWhpZ2hsaWdodCcpKTtcbn1cblxuZnVuY3Rpb24gcmVuZGVyUG9zdENhcmQocG9zdDogRmVlZFBvc3QpOiBIVE1MRWxlbWVudCB7XG4gIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhcnRpY2xlJyk7XG4gIGNhcmQuY2xhc3NOYW1lID0gYHBvc3QtY2FyZCB0b25lLSR7cG9zdC50b25lID09PSAnZmFjdGNoZWNrJyA/ICdjb25zdHJ1Y3RpdmUnIDogcG9zdC50b25lfWA7XG5cbiAgY29uc3QgdGFnQ2xhc3MgPVxuICAgIHBvc3QudG9uZSA9PT0gJ2ZhY3RjaGVjaydcbiAgICAgID8gJ3RhZy1mYWN0Y2hlY2snXG4gICAgICA6IHBvc3QudG9uZSA9PT0gJ291dHJhZ2UnXG4gICAgICA/ICd0YWctb3V0cmFnZSdcbiAgICAgIDogcG9zdC50b25lID09PSAnY29uc3RydWN0aXZlJ1xuICAgICAgPyAndGFnLXZlcmlmaWVkJ1xuICAgICAgOiAndGFnLW1peGVkJztcblxuICBjb25zdCBoZWFkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gIGhlYWQuY2xhc3NOYW1lID0gJ3Bvc3QtaGVhZCc7XG5cbiAgY29uc3QgYXZhdGFyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW1nJyk7XG4gIGF2YXRhci5jbGFzc05hbWUgPSAncG9zdC1hdmF0YXInO1xuICBhdmF0YXIuc3JjID0gYGFzc2V0cy9zcHJpdGVzL2F2YXRhcl8ke3Bvc3QuYXZhdGFySW5kZXggJSA0fS5wbmdgO1xuICBhdmF0YXIuYWx0ID0gcG9zdC5hdXRob3I7XG5cbiAgY29uc3QgYXV0aG9yV3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICBhdXRob3JXcmFwLmNsYXNzTmFtZSA9ICdwb3N0LWF1dGhvci13cmFwJztcblxuICBjb25zdCBhdXRob3JFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICBhdXRob3JFbC5jbGFzc05hbWUgPSAncG9zdC1hdXRob3InO1xuICBhdXRob3JFbC50ZXh0Q29udGVudCA9IHBvc3QuYXV0aG9yO1xuXG4gIGNvbnN0IHRhZ0VsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICB0YWdFbC5jbGFzc05hbWUgPSBgcG9zdC10YWcgJHt0YWdDbGFzc31gO1xuICB0YWdFbC50ZXh0Q29udGVudCA9IHBvc3QudGFnTGFiZWw7XG5cbiAgYXV0aG9yV3JhcC5hcHBlbmRDaGlsZChhdXRob3JFbCk7XG4gIGF1dGhvcldyYXAuYXBwZW5kQ2hpbGQodGFnRWwpO1xuICBoZWFkLmFwcGVuZENoaWxkKGF2YXRhcik7XG4gIGhlYWQuYXBwZW5kQ2hpbGQoYXV0aG9yV3JhcCk7XG5cbiAgY29uc3QgYm9keSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3AnKTtcbiAgYm9keS5jbGFzc05hbWUgPSAncG9zdC1ib2R5JztcbiAgYm9keS50ZXh0Q29udGVudCA9IHBvc3QudGV4dDtcblxuICBjYXJkLmFwcGVuZENoaWxkKGhlYWQpO1xuICBjYXJkLmFwcGVuZENoaWxkKGJvZHkpO1xuICByZXR1cm4gY2FyZDtcbn1cblxuZnVuY3Rpb24gc3luY0ZlZWRzKCk6IHZvaWQge1xuICBjb25zdCBlY2hvSWRzID0gc3RhdGUuZWNob1Bvc3RzLm1hcCgocCkgPT4gcC5pZCkuam9pbignLCcpO1xuICBpZiAoZWNob0lkcyAhPT0gbGFzdFJlbmRlcmVkRWNob0lkcykge1xuICAgIGxhc3RSZW5kZXJlZEVjaG9JZHMgPSBlY2hvSWRzO1xuICAgIGZlZWRFY2hvTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHAgb2Ygc3RhdGUuZWNob1Bvc3RzKSB7XG4gICAgICBmZWVkRWNob0xpc3QuYXBwZW5kQ2hpbGQocmVuZGVyUG9zdENhcmQocCkpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNvbW1vbnNJZHMgPSBzdGF0ZS5jb21tb25zUG9zdHMubWFwKChwKSA9PiBwLmlkKS5qb2luKCcsJyk7XG4gIGlmIChjb21tb25zSWRzICE9PSBsYXN0UmVuZGVyZWRDb21tb25zSWRzKSB7XG4gICAgbGFzdFJlbmRlcmVkQ29tbW9uc0lkcyA9IGNvbW1vbnNJZHM7XG4gICAgZmVlZENvbW1vbnNMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcCBvZiBzdGF0ZS5jb21tb25zUG9zdHMpIHtcbiAgICAgIGZlZWRDb21tb25zTGlzdC5hcHBlbmRDaGlsZChyZW5kZXJQb3N0Q2FyZChwKSk7XG4gICAgfVxuICB9XG59XG5cbmZ1bmN0aW9uIHN5bmNTbGlkZXJzKCk6IHZvaWQge1xuICBzbGlkZXJXYXRjaC52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0YXRlLndlaWdodHMud2F0Y2hUaW1lKSk7XG4gIHNsaWRlckNyZWQudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChzdGF0ZS53ZWlnaHRzLmNyZWRpYmlsaXR5KSk7XG4gIHNsaWRlckRpdi52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0YXRlLndlaWdodHMuZGl2ZXJzaXR5KSk7XG4gIHZhbFdhdGNoLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzdGF0ZS53ZWlnaHRzLndhdGNoVGltZSl9JWA7XG4gIHZhbENyZWQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLndlaWdodHMuY3JlZGliaWxpdHkpfSVgO1xuICB2YWxEaXYudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLndlaWdodHMuZGl2ZXJzaXR5KX0lYDtcbn1cblxuZnVuY3Rpb24gc3luY01vZGFscygpOiB2b2lkIHtcbiAgY2xlYXJIaWdobGlnaHRzKCk7XG5cbiAgLy8gRG9ja2VkIG5vbi1vdmVybGFwcGluZyBJbnRlcmFjdGl2ZSBUdXRvcmlhbCBDb2FjaCBCYXJcbiAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHN0YXRlLnR1dG9yaWFsQWN0aXZlICYmICFzdGF0ZS5wZW5kaW5nQ29uY2VwdCAmJiAhc3RhdGUuc3BvdGxpZ2h0QWN0aXZlICYmICFzdGF0ZS5kYXlTdW1tYXJ5UGVuZGluZykge1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzdGF0ZS50dXRvcmlhbFN0ZXBdO1xuICAgIHR1dG9yaWFsQmFyLmhpZGRlbiA9IGZhbHNlO1xuICAgIHR1dFN0ZXBUYWcudGV4dENvbnRlbnQgPSBgVFVUT1JJQUwgJHtzdGF0ZS50dXRvcmlhbFN0ZXAgKyAxfS8ke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgIHR1dFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0dXRCb2R5LnRleHRDb250ZW50ID0gYCR7c3RlcC5ib2R5fSAke3N0ZXAudGlwfWA7XG4gICAgYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9IHN0YXRlLnR1dG9yaWFsU3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ0ZJTklTSCcgOiAnTkVYVCc7XG4gICAgaWYgKHN0ZXAuaGlnaGxpZ2h0SWQpIHtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKHN0ZXAuaGlnaGxpZ2h0SWQpPy5jbGFzc0xpc3QuYWRkKCd0dXRvcmlhbC1oaWdobGlnaHQnKTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgdHV0b3JpYWxCYXIuaGlkZGVuID0gdHJ1ZTtcbiAgfVxuXG4gIC8vIENvbmNlcHQgRXhwbGFuYXRpb24gUG9wLXVwIE1vZGFsICh0cmlnZ2VycyB3aGVuZXZlciBhIG5ldyBtZWRpYS1saXRlcmFjeSBydWxlL3Rvb2wgYXBwZWFycylcbiAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHN0YXRlLnBlbmRpbmdDb25jZXB0KSB7XG4gICAgY29uc3QgYyA9IHN0YXRlLnBlbmRpbmdDb25jZXB0O1xuICAgIGVkdU1vZGFsLmhpZGRlbiA9IGZhbHNlO1xuICAgIGVkdVRhZy50ZXh0Q29udGVudCA9ICdNRURJQSBMSVRFUkFDWSBDT05DRVBUJztcbiAgICBlZHVUaXRsZS50ZXh0Q29udGVudCA9IGMudGl0bGU7XG4gICAgZWR1U3VidGl0bGUudGV4dENvbnRlbnQgPSBjLnN1YnRpdGxlO1xuICAgIGVkdUJvZHkudGV4dENvbnRlbnQgPSBjLmJvZHk7XG4gICAgZWR1VGlwLnRleHRDb250ZW50ID0gYy50aXA7XG4gICAgZWR1VGlwLmhpZGRlbiA9IGZhbHNlO1xuICAgIGJ0bkVkdVNraXAuaGlkZGVuID0gdHJ1ZTtcbiAgICBidG5FZHVOZXh0LnRleHRDb250ZW50ID0gJ0dPVCBJVCc7XG4gIH0gZWxzZSB7XG4gICAgZWR1TW9kYWwuaGlkZGVuID0gdHJ1ZTtcbiAgfVxuXG4gIC8vIEZhY3QtQ2hlY2sgU3BvdGxpZ2h0IE1vZGFsXG4gIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS5zcG90bGlnaHRBY3RpdmUgJiYgc3RhdGUuc3BvdGxpZ2h0Q2FzZSkge1xuICAgIHNwb3RsaWdodE1vZGFsLmhpZGRlbiA9IGZhbHNlO1xuICAgIHNwb3RBdXRob3IudGV4dENvbnRlbnQgPSBzdGF0ZS5zcG90bGlnaHRDYXNlLmF1dGhvcjtcbiAgICBzcG90Q2xhaW0udGV4dENvbnRlbnQgPSBzdGF0ZS5zcG90bGlnaHRDYXNlLmNsYWltO1xuICAgIHNwb3RSZWFzb24udGV4dENvbnRlbnQgPSBzdGF0ZS5zcG90bGlnaHRDYXNlLnJlYXNvbjtcbiAgICBzcG90RmFjdC50ZXh0Q29udGVudCA9IHN0YXRlLnNwb3RsaWdodENhc2UudmVyaWZpZWRGYWN0O1xuICB9IGVsc2Uge1xuICAgIHNwb3RsaWdodE1vZGFsLmhpZGRlbiA9IHRydWU7XG4gIH1cblxuICAvLyBEYXkgQ29tcGxldGUgU3VtbWFyeSBNb2RhbFxuICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUuZGF5U3VtbWFyeVBlbmRpbmcpIHtcbiAgICBjb25zdCBjdXJyZW50ID0gZ2V0Q3VycmVudFNjZW5hcmlvKHN0YXRlKTtcbiAgICBjb25zdCBuZXh0ID0gREFZX1NDRU5BUklPU1tzdGF0ZS5kYXldO1xuICAgIGRheU1vZGFsLmhpZGRlbiA9IGZhbHNlO1xuICAgIGRheU1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBgRGF5ICR7c3RhdGUuZGF5fSBDb21wbGV0ZTogJHtjdXJyZW50LnRvcGljfWA7XG4gICAgZGF5TW9kYWxTdW1tYXJ5LnRleHRDb250ZW50ID1cbiAgICAgIHN0YXRlLnBvbGFyaXphdGlvbiA8IDU1ICYmIHN0YXRlLnRydXN0ID49IDUwXG4gICAgICAgID8gJ0dyZWF0IGNpdmljIHR1bmluZyEgV2lsbG93YnJvb2sgbmVpZ2hib3JzIHN0YXllZCBpbmZvcm1lZCBhbmQgaGFkIGNvbnN0cnVjdGl2ZSBjb252ZXJzYXRpb25zIGFjcm9zcyBib3RoIGZlZWRzLidcbiAgICAgICAgOiAnV2lsbG93YnJvb2sgbWFkZSBpdCB0aHJvdWdoIHRoZSBkYXksIHRob3VnaCBydW1vcnMgaGVhdGVkIHVwLiBLZWVwIENyZWRpYmlsaXR5ICYgVmlld3BvaW50IERpdmVyc2l0eSBzdHJvbmcgdG9tb3Jyb3chJztcbiAgICBzdW1UcnVzdC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUudHJ1c3QpfSVgO1xuICAgIHN1bVBvbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUucG9sYXJpemF0aW9uKX0lYDtcbiAgICBzdW1SZWFjaC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUuZmVlZEdyb3d0aCl9JWA7XG4gICAgaWYgKG5leHQpIHtcbiAgICAgIGxldCB1bmxvY2tUZXh0ID0gYFVwIE5leHQgXHUyMDE0IERheSAke25leHQuZGF5fTogJHtuZXh0LnRvcGljfS5gO1xuICAgICAgaWYgKG5leHQudW5sb2NrVG9vbCA9PT0gJ2F1ZGl0JykgdW5sb2NrVGV4dCArPSAnIFVubG9ja3MgU291cmNlIENyZWRpYmlsaXR5IEF1ZGl0IHRvb2whJztcbiAgICAgIGlmIChuZXh0LnVubG9ja1Rvb2wgPT09ICdicmlkZ2UnKSB1bmxvY2tUZXh0ICs9ICcgVW5sb2NrcyBDaXZpYyBUb3duIEhhbGwgQnJpZGdlIHRvb2whJztcbiAgICAgIGlmIChuZXh0LnVubG9ja1Rvb2wgPT09ICdyZXBvcnQnKSB1bmxvY2tUZXh0ICs9ICcgVW5sb2NrcyBBbGdvcml0aG1pYyBUcmFuc3BhcmVuY3kgUmVwb3J0ISc7XG4gICAgICBkYXlVbmxvY2tCYW5uZXIudGV4dENvbnRlbnQgPSB1bmxvY2tUZXh0O1xuICAgICAgZGF5VW5sb2NrQmFubmVyLmhpZGRlbiA9IGZhbHNlO1xuICAgICAgYnRuTmV4dERheS50ZXh0Q29udGVudCA9IGBTVEFSVCBEQVkgJHtuZXh0LmRheX1gO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBkYXlNb2RhbC5oaWRkZW4gPSB0cnVlO1xuICB9XG5cbiAgLy8gR2FtZSBPdmVyIC8gVmljdG9yeSBNb2RhbFxuICBpZiAoc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgZ2FtZW92ZXJNb2RhbC5oaWRkZW4gPSBmYWxzZTtcbiAgICBpZiAoc3RhdGUud29uKSB7XG4gICAgICBnb1RhZy50ZXh0Q29udGVudCA9ICdDSVZJQyBNSVNTSU9OIENPTVBMRVRFJztcbiAgICAgIGdvVGFnLmNsYXNzTmFtZSA9ICdtb2RhbC10b3AtdGFnIHRhZy1lbWVyYWxkJztcbiAgICAgIGdvVGl0bGUudGV4dENvbnRlbnQgPSAnRmlsdGVyIEJ1YmJsZXMgQnJva2VuISc7XG4gICAgICBnb0JvZHkudGV4dENvbnRlbnQgPVxuICAgICAgICAnWW91IGd1aWRlZCBXaWxsb3dicm9vayB0aHJvdWdoIGFsbCA1IGNpdmljIGRheXMhIEJ5IGJhbGFuY2luZyBXYXRjaC1UaW1lIHdpdGggQ3JlZGliaWxpdHkgYW5kIFZpZXdwb2ludCBEaXZlcnNpdHksIHlvdSB0dXJuZWQgcG9sYXJpemVkIGZlZWRzIGludG8gY29uc3RydWN0aXZlIGNvbW11bml0eSBkaWFsb2d1ZS4nO1xuICAgICAgY29uc3QgcmFuayA9IHN0YXRlLnNjb3JlID49IDIyMDAgPyAnUycgOiBzdGF0ZS5zY29yZSA+PSAxNjUwID8gJ0EnIDogc3RhdGUuc2NvcmUgPj0gMTIwMCA/ICdCJyA6ICdDJztcbiAgICAgIGdvUmFuay50ZXh0Q29udGVudCA9IHJhbms7XG4gICAgICBnb1Rha2Vhd2F5LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1JlYWwtV29ybGQgVGFrZWF3YXk6IFlvdSBjYW4gYnJlYWsgZmlsdGVyIGJ1YmJsZXMgaW4gZGFpbHkgbGlmZSB0b29cdTIwMTRmb2xsb3cgZGl2ZXJzZSwgY3JlZGlibGUgbG9jYWwgam91cm5hbGlzdHMsIHBhdXNlIGJlZm9yZSBzaGFyaW5nIG91dHJhZ2UsIGFuZCBjaGVjayBvcmlnaW5hbCBzb3VyY2VzISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGdvVGFnLnRleHRDb250ZW50ID0gJ0ZFRUQgU0hVVERPV04nO1xuICAgICAgZ29UYWcuY2xhc3NOYW1lID0gJ21vZGFsLXRvcC10YWcgdGFnLWNyaW1zb24nO1xuICAgICAgZ29UaXRsZS50ZXh0Q29udGVudCA9ICdDaXZpYyBEaWFsb2d1ZSBDb2xsYXBzZWQnO1xuICAgICAgZ29Cb2R5LnRleHRDb250ZW50ID0gc3RhdGUuZmFpbFJlYXNvbiB8fCAnVGhlIHRvd24gZmVlZCB3YXMgc2h1dCBkb3duIGR1ZSB0byByaXNpbmcgY2l2aWMgdW5yZXN0Lic7XG4gICAgICBnb1JhbmsudGV4dENvbnRlbnQgPSAnUkVUUlknO1xuICAgICAgZ29UYWtlYXdheS50ZXh0Q29udGVudCA9XG4gICAgICAgICdUaXA6IExvd2VyIFdhdGNoLVRpbWUgYmVsb3cgNjAlIHdoZW4gUG9sYXJpemF0aW9uIGNsaW1icywgcmFpc2UgQ3JlZGliaWxpdHkgJiBWaWV3cG9pbnQgRGl2ZXJzaXR5LCBhbmQgdXNlIHlvdXIgdW5sb2NrZWQgQ2l2aWMgVG9vbHMgdG8gY29vbCB0ZW5zaW9ucyEnO1xuICAgIH1cbiAgICBnb1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGguZmxvb3Ioc3RhdGUuc2NvcmUpKTtcbiAgICBnb0Jlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5mbG9vcihzdGF0ZS5iZXN0U2NvcmUpKTtcbiAgfSBlbHNlIHtcbiAgICBnYW1lb3Zlck1vZGFsLmhpZGRlbiA9IHRydWU7XG4gIH1cblxuICBnbG9zc2FyeU1vZGFsLmhpZGRlbiA9ICFnbG9zc2FyeU9wZW47XG59XG5cbmZ1bmN0aW9uIHN5bmNIdWQoKTogdm9pZCB7XG4gIGNvbnN0IGlzUGxheWluZyA9IHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICB0aXRsZU92ZXJsYXkuaGlkZGVuID0gc3RhdGUuc2NyZWVuICE9PSAndGl0bGUnO1xuICBnYW1lVWkuaGlkZGVuID0gc3RhdGUuc2NyZWVuID09PSAndGl0bGUnO1xuXG4gIGlmIChzdGF0ZS5iZXN0U2NvcmUgPiAwKSB7XG4gICAgdGl0bGVCZXN0U2NvcmUudGV4dENvbnRlbnQgPSBgSElHSEVTVCBDSVZJQyBTQ09SRTogJHtNYXRoLmZsb29yKHN0YXRlLmJlc3RTY29yZSl9YDtcbiAgICB0aXRsZUJlc3RTY29yZS5oaWRkZW4gPSBmYWxzZTtcbiAgfVxuXG4gIGlmICghaXNQbGF5aW5nICYmIHN0YXRlLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJykge1xuICAgIHN5bmNNb2RhbHMoKTtcbiAgICByZXR1cm47XG4gIH1cblxuICBjb25zdCBzY2VuYXJpbyA9IGdldEN1cnJlbnRTY2VuYXJpbyhzdGF0ZSk7XG4gIGh1ZERheU51bS50ZXh0Q29udGVudCA9IGBEQVkgJHtzdGF0ZS5kYXl9LyR7REFZX1NDRU5BUklPUy5sZW5ndGh9YDtcbiAgaHVkRGF5VG9waWMudGV4dENvbnRlbnQgPSBzY2VuYXJpby50b3BpYztcbiAgaHVkRGF5UHJvZ3Jlc3Muc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIChzdGF0ZS5kYXlFbGFwc2VkIC8gc3RhdGUuZGF5RHVyYXRpb24pICogMTAwKX0lYDtcbiAgaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5mbG9vcihzdGF0ZS5zY29yZSkpO1xuXG4gIGNvbnN0IHBvbCA9IE1hdGgucm91bmQoc3RhdGUucG9sYXJpemF0aW9uKTtcbiAgY29uc3QgdHJ1ID0gTWF0aC5yb3VuZChzdGF0ZS50cnVzdCk7XG4gIGNvbnN0IGdybyA9IE1hdGgucm91bmQoc3RhdGUuZmVlZEdyb3d0aCk7XG4gIGNvbnN0IHVuciA9IE1hdGgucm91bmQoc3RhdGUudW5yZXN0KTtcblxuICB2YWxQb2xhcml6YXRpb24udGV4dENvbnRlbnQgPSBgJHtwb2x9JWA7XG4gIHZhbFRydXN0LnRleHRDb250ZW50ID0gYCR7dHJ1fSVgO1xuICB2YWxHcm93dGgudGV4dENvbnRlbnQgPSBgJHtncm99JWA7XG4gIHZhbFVucmVzdC50ZXh0Q29udGVudCA9IGAke3Vucn0lYDtcblxuICBiYXJQb2xhcml6YXRpb24uc3R5bGUud2lkdGggPSBgJHtwb2x9JWA7XG4gIGJhclBvbGFyaXphdGlvbi5jbGFzc05hbWUgPSBgZ2F1Z2UtZmlsbCAke3BvbCA+PSA2NSA/ICdmaWxsLWNyaW1zb24nIDogcG9sID49IDQ1ID8gJ2ZpbGwtYW1iZXInIDogJ2ZpbGwtY3lhbid9YDtcbiAgY2FyZFBvbGFyaXphdGlvbi5jbGFzc05hbWUgPSBgZ2F1Z2UtY2FyZCAke3BvbCA+PSA2NSA/ICdkYW5nZXInIDogcG9sIDwgNDAgPyAnaGVhbHRoeScgOiAnJ31gO1xuICBzdWJQb2xhcml6YXRpb24udGV4dENvbnRlbnQgPSBwb2wgPj0gNjUgPyAnV0FSTklORzogRWNobyBDaGFtYmVyIScgOiAnS2VlcCBiZWxvdyA2NSUnO1xuXG4gIGJhclRydXN0LnN0eWxlLndpZHRoID0gYCR7dHJ1fSVgO1xuICBiYXJUcnVzdC5jbGFzc05hbWUgPSBgZ2F1Z2UtZmlsbCAke3RydSA8IDMwID8gJ2ZpbGwtY3JpbXNvbicgOiB0cnUgPCA1MCA/ICdmaWxsLWFtYmVyJyA6ICdmaWxsLWN5YW4nfWA7XG4gIGNhcmRUcnVzdC5jbGFzc05hbWUgPSBgZ2F1Z2UtY2FyZCAke3RydSA8IDMwID8gJ2RhbmdlcicgOiB0cnUgPj0gNjUgPyAnaGVhbHRoeScgOiAnJ31gO1xuICBzdWJUcnVzdC50ZXh0Q29udGVudCA9IHRydSA8IDMwID8gJ0NSSVRJQ0FMOiBUcnVzdCBGYWlsaW5nIScgOiAnS2VlcCBhYm92ZSA0MCUnO1xuXG4gIGJhckdyb3d0aC5zdHlsZS53aWR0aCA9IGAke2dyb30lYDtcbiAgYmFyR3Jvd3RoLmNsYXNzTmFtZSA9IGBnYXVnZS1maWxsICR7c3RhdGUuZ3Jvd3RoQmxvY2tlZCA/ICdmaWxsLWNyaW1zb24nIDogJ2ZpbGwtZW1lcmFsZCd9YDtcbiAgY2FyZEdyb3d0aC5jbGFzc05hbWUgPSBgZ2F1Z2UtY2FyZCAke3N0YXRlLmdyb3d0aEJsb2NrZWQgPyAnZGFuZ2VyJyA6ICcnfWA7XG4gIHN1Ykdyb3d0aC50ZXh0Q29udGVudCA9IHN0YXRlLmdyb3d0aEJsb2NrZWQgPyAnQkxPQ0tFRCBCWSBDSVZJQyBVTlJFU1QhJyA6ICdEYWlseSBDaXZpYyBSZWFjaCc7XG4gIHN1Ykdyb3d0aC5jbGFzc05hbWUgPSBgZ2F1Z2Utc3ViICR7c3RhdGUuZ3Jvd3RoQmxvY2tlZCA/ICdibG9ja2VkLXRleHQnIDogJyd9YDtcblxuICBiYXJVbnJlc3Quc3R5bGUud2lkdGggPSBgJHt1bnJ9JWA7XG4gIGJhclVucmVzdC5jbGFzc05hbWUgPSBgZ2F1Z2UtZmlsbCAke3VuciA+PSA2MCA/ICdmaWxsLWNyaW1zb24nIDogdW5yID49IDM1ID8gJ2ZpbGwtYW1iZXInIDogJ2ZpbGwtY3lhbid9YDtcbiAgY2FyZFVucmVzdC5jbGFzc05hbWUgPSBgZ2F1Z2UtY2FyZCAke3VuciA+PSA2MCA/ICdkYW5nZXInIDogJyd9YDtcbiAgc3ViVW5yZXN0LnRleHRDb250ZW50ID0gc3RhdGUudHJhbnNwYXJlbmN5U2hpZWxkID4gMCA/IGBTSElFTERFRCAoJHtNYXRoLmNlaWwoc3RhdGUudHJhbnNwYXJlbmN5U2hpZWxkKX1zKWAgOiB1bnIgPj0gNjAgPyAnUFJPVEVTVFMgQkxPQ0tJTkcgRkVFRCEnIDogJ1NodXRkb3duIGF0IDEwMCUnO1xuXG4gIC8vIEZ1bGNydW0gc3RhdHVzIGxhYmVsXG4gIGlmIChwb2wgPj0gNjUpIHtcbiAgICBmdWxjcnVtU3RhdHVzLnRleHRDb250ZW50ID0gJ09VVFJBR0UgT1ZFUkxPQUQhJztcbiAgICBmdWxjcnVtU3RhdHVzLnN0eWxlLmNvbG9yID0gJyNmYjcxODUnO1xuICB9IGVsc2UgaWYgKE1hdGguYWJzKHN0YXRlLmZ1bGNydW1UaWx0KSA8PSAwLjI4KSB7XG4gICAgZnVsY3J1bVN0YXR1cy50ZXh0Q29udGVudCA9ICdDSVZJQyBCQUxBTkNFIFpPTkUnO1xuICAgIGZ1bGNydW1TdGF0dXMuc3R5bGUuY29sb3IgPSAnIzM0ZDM5OSc7XG4gIH0gZWxzZSBpZiAoc3RhdGUuZnVsY3J1bVRpbHQgPCAtMC4yOCkge1xuICAgIGZ1bGNydW1TdGF0dXMudGV4dENvbnRlbnQgPSAnV0FUQ0gtVElNRSBIRUFWWSc7XG4gICAgZnVsY3J1bVN0YXR1cy5zdHlsZS5jb2xvciA9ICcjZmJiZjI0JztcbiAgfSBlbHNlIHtcbiAgICBmdWxjcnVtU3RhdHVzLnRleHRDb250ZW50ID0gJ1FVQUxJVFkgRk9DVVNFRCc7XG4gICAgZnVsY3J1bVN0YXR1cy5zdHlsZS5jb2xvciA9ICcjMjJkM2VlJztcbiAgfVxuXG4gIC8vIEZlZWQgcGFuZWwgc3RhdGVzXG4gIGNvbnN0IGVjaG9EYW5nZXIgPSBwb2wgPj0gNjU7XG4gIGNvbnN0IGJyaWRnZWQgPSBwb2wgPCA0MCAmJiBzdGF0ZS53ZWlnaHRzLmRpdmVyc2l0eSA+PSA1NTtcbiAgcGFuZWxFY2hvLmNsYXNzTGlzdC50b2dnbGUoJ2VjaG8tZGFuZ2VyJywgZWNob0Rhbmdlcik7XG4gIHBhbmVsRWNoby5jbGFzc0xpc3QudG9nZ2xlKCdicmlkZ2VkJywgYnJpZGdlZCk7XG4gIHBhbmVsQ29tbW9ucy5jbGFzc0xpc3QudG9nZ2xlKCdicmlkZ2VkJywgYnJpZGdlZCk7XG5cbiAgYmFkZ2VFY2hvU3RhdHVzLnRleHRDb250ZW50ID0gZWNob0RhbmdlciA/ICdFQ0hPIENIQU1CRVInIDogYnJpZGdlZCA/ICdCUklER0VEIEZFRUQnIDogJ1ZJUkFMIFdBVENIJztcbiAgYmFkZ2VFY2hvU3RhdHVzLmNsYXNzTmFtZSA9IGBmZWVkLWJhZGdlICR7ZWNob0RhbmdlciA/ICdiYWRnZS1jcmltc29uJyA6IGJyaWRnZWQgPyAnYmFkZ2UtZW1lcmFsZCcgOiAnYmFkZ2UtYW1iZXInfWA7XG4gIGRvdEVjaG8uY2xhc3NOYW1lID0gYGZlZWQtZG90ICR7ZWNob0RhbmdlciA/ICdkb3QtY3JpbXNvbicgOiBicmlkZ2VkID8gJ2RvdC1lbWVyYWxkJyA6ICdkb3QtYW1iZXInfWA7XG5cbiAgYmFkZ2VDb21tb25zU3RhdHVzLnRleHRDb250ZW50ID0gYnJpZGdlZCA/ICdDT05TVFJVQ1RJVkUnIDogdHJ1IDwgMzUgPyAnTE9XIFRSVVNUJyA6ICdDSVZJQyBESUFMT0dVRSc7XG4gIGJhZGdlQ29tbW9uc1N0YXR1cy5jbGFzc05hbWUgPSBgZmVlZC1iYWRnZSAke2JyaWRnZWQgPyAnYmFkZ2UtZW1lcmFsZCcgOiB0cnUgPCAzNSA/ICdiYWRnZS1jcmltc29uJyA6ICdiYWRnZS1jeWFuJ31gO1xuICBkb3RDb21tb25zLmNsYXNzTmFtZSA9IGBmZWVkLWRvdCAke2JyaWRnZWQgPyAnZG90LWVtZXJhbGQnIDogdHJ1IDwgMzUgPyAnZG90LWNyaW1zb24nIDogJ2RvdC1jeWFuJ31gO1xuXG4gIC8vIENpdmljIFRvb2xzIGJ1dHRvbnNcbiAgdXBkYXRlVG9vbEJ1dHRvbih0b29sQXVkaXQsIHRvb2xBdWRpdFN1Yiwgc3RhdGUudG9vbHMuYXVkaXQsICdVbmxvY2tzIERheSAzJywgJ1RydXN0ICsxNCwgUG9sIC0xMCcpO1xuICB1cGRhdGVUb29sQnV0dG9uKHRvb2xCcmlkZ2UsIHRvb2xCcmlkZ2VTdWIsIHN0YXRlLnRvb2xzLmJyaWRnZSwgJ1VubG9ja3MgRGF5IDQnLCAnUG9sIC0xNiwgR3Jvd3RoICsxMCcpO1xuICB1cGRhdGVUb29sQnV0dG9uKHRvb2xSZXBvcnQsIHRvb2xSZXBvcnRTdWIsIHN0YXRlLnRvb2xzLnJlcG9ydCwgJ1VubG9ja3MgRGF5IDUnLCAnVW5yZXN0IC0xOCArIFNoaWVsZCcpO1xuXG4gIC8vIEFsZXJ0IGJhbm5lclxuICBpZiAoc3RhdGUuZ3Jvd3RoQmxvY2tlZCkge1xuICAgIGFsZXJ0QmFubmVyLmhpZGRlbiA9IGZhbHNlO1xuICAgIGFsZXJ0VGV4dC50ZXh0Q29udGVudCA9ICdDSVZJQyBQUk9URVNUUyBCTE9DS0lORyBGRUVEIEdST1dUSCBcdTIwMTQgUkFJU0UgQ1JFRElCSUxJVFkgJiBESVZFUlNJVFkhJztcbiAgfSBlbHNlIGlmIChwb2wgPj0gNjUpIHtcbiAgICBhbGVydEJhbm5lci5oaWRkZW4gPSBmYWxzZTtcbiAgICBhbGVydFRleHQudGV4dENvbnRlbnQgPSAnR0xJVENIIFdBUk5JTkc6IEhJR0ggUE9MQVJJWkFUSU9OIFx1MjAxNCBFQ0hPIENIQU1CRVIgRk9STUlORyEnO1xuICB9IGVsc2UgaWYgKHN0YXRlLnRyYW5zcGFyZW5jeVNoaWVsZCA+IDApIHtcbiAgICBhbGVydEJhbm5lci5oaWRkZW4gPSBmYWxzZTtcbiAgICBhbGVydFRleHQudGV4dENvbnRlbnQgPSBgVFJBTlNQQVJFTkNZIFNISUVMRCBBQ1RJVkUgKCR7TWF0aC5jZWlsKHN0YXRlLnRyYW5zcGFyZW5jeVNoaWVsZCl9cylgO1xuICB9IGVsc2Uge1xuICAgIGFsZXJ0QmFubmVyLmhpZGRlbiA9IHRydWU7XG4gIH1cblxuICBidG5NdXRlLnRleHRDb250ZW50ID0gaXNNdXRlZCgpID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIGJ0blBhdXNlLnRleHRDb250ZW50ID0gc3RhdGUucGF1c2VkID8gJ1JFU1VNRScgOiAnUEFVU0UnO1xuXG4gIHN5bmNTbGlkZXJzKCk7XG4gIHN5bmNGZWVkcygpO1xuICBzeW5jTW9kYWxzKCk7XG59XG5cbmZ1bmN0aW9uIHVwZGF0ZVRvb2xCdXR0b24oXG4gIGJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQsXG4gIHN1YjogSFRNTFNwYW5FbGVtZW50LFxuICB0OiB7IHVubG9ja2VkOiBib29sZWFuOyBjb29sZG93bjogbnVtYmVyIH0sXG4gIGxvY2tlZFRleHQ6IHN0cmluZyxcbiAgcmVhZHlUZXh0OiBzdHJpbmdcbik6IHZvaWQge1xuICBpZiAoIXQudW5sb2NrZWQpIHtcbiAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgIGJ0bi5jbGFzc05hbWUgPSAndG9vbC1idG4gbG9ja2VkJztcbiAgICBzdWIudGV4dENvbnRlbnQgPSBsb2NrZWRUZXh0O1xuICB9IGVsc2UgaWYgKHQuY29vbGRvd24gPiAwKSB7XG4gICAgYnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICBidG4uY2xhc3NOYW1lID0gJ3Rvb2wtYnRuIGNvb2xkb3duJztcbiAgICBzdWIudGV4dENvbnRlbnQgPSBgUmVhZHkgaW4gJHtNYXRoLmNlaWwodC5jb29sZG93bil9c2A7XG4gIH0gZWxzZSB7XG4gICAgYnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgYnRuLmNsYXNzTmFtZSA9ICd0b29sLWJ0bic7XG4gICAgc3ViLnRleHRDb250ZW50ID0gcmVhZHlUZXh0O1xuICB9XG59XG5cbmZ1bmN0aW9uIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gIGdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgZm9yIChjb25zdCBrZXkgb2YgT2JqZWN0LmtleXMoQ09OQ0VQVFMpKSB7XG4gICAgY29uc3QgYyA9IENPTkNFUFRTW2tleV07XG4gICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgIGNvbnN0IHRlcm0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0ZXJtLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS10ZXJtJztcbiAgICB0ZXJtLnRleHRDb250ZW50ID0gYCR7Yy50aXRsZX0gXHUyMDE0ICR7Yy5zdWJ0aXRsZX1gO1xuICAgIGNvbnN0IGRlZiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGRlZi5jbGFzc05hbWUgPSAnZ2xvc3NhcnktZGVmJztcbiAgICBkZWYudGV4dENvbnRlbnQgPSBjLmJvZHk7XG4gICAgaXRlbS5hcHBlbmRDaGlsZCh0ZXJtKTtcbiAgICBpdGVtLmFwcGVuZENoaWxkKGRlZik7XG4gICAgZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICB9XG59XG5cbmZ1bmN0aW9uIGhhbmRsZVJ1blN0YXJ0KHNraXBUdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICBzdGFydE5ld1J1bihzdGF0ZSwgc2tpcFR1dG9yaWFsKTtcbiAgaWYgKHNraXBUdXRvcmlhbCkge1xuICAgIC8vIFN0aWxsIHNob3cgRGF5IDEgY29uY2VwdCBxdWlldGx5IGluc2lkZSBnbG9zc2FyeSwgbGV0IHBsYXllciBqdW1wIHN0cmFpZ2h0IGluXG4gICAgaWYgKCFzdGF0ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ2VuZ2FnZW1lbnQnKSkgc3RhdGUuc2VlbkNvbmNlcHRzLnB1c2goJ2VuZ2FnZW1lbnQnKTtcbiAgfVxuICB2aXN1YWxzLnJlc2l6ZSgpO1xuICBzeW5jSHVkKCk7XG59XG5cbmZ1bmN0aW9uIGhhbmRsZUdhbWVPdmVyU2F2ZSgpOiB2b2lkIHtcbiAgY29uc3QgZmluYWxTY29yZSA9IE1hdGguZmxvb3Ioc3RhdGUuc2NvcmUpO1xuICBpZiAoZmluYWxTY29yZSA+IHN0YXRlLmJlc3RTY29yZSkge1xuICAgIHN0YXRlLmJlc3RTY29yZSA9IGZpbmFsU2NvcmU7XG4gICAgc2F2ZVN0YXRlKEJFU1RfU0NPUkVfS0VZLCBzdGF0ZS5iZXN0U2NvcmUpLmNhdGNoKCgpID0+IHt9KTtcbiAgfVxufVxuXG4vLyBCdXR0b24gRXZlbnQgTGlzdGVuZXJzXG5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZVJ1blN0YXJ0KGZhbHNlKSk7XG5idG5TdGFydFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoYW5kbGVSdW5TdGFydCh0cnVlKSk7XG5cbmZ1bmN0aW9uIGFkdmFuY2VUdXRvcmlhbFN0ZXAoKTogdm9pZCB7XG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIHBsYXlTbGlkZXJUaWNrKDc1KTtcbiAgaWYgKHN0YXRlLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICBzdGF0ZS50dXRvcmlhbFN0ZXAgKz0gMTtcbiAgfSBlbHNlIHtcbiAgICBzdGF0ZS50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHF1ZXVlQ29uY2VwdElmVW5zZWVuKHN0YXRlLCAnZW5nYWdlbWVudCcpO1xuICB9XG4gIHN5bmNIdWQoKTtcbn1cblxuZnVuY3Rpb24gc2tpcFR1dG9yaWFsTm93KCk6IHZvaWQge1xuICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICBzdGF0ZS50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBpZiAoIXN0YXRlLnNlZW5Db25jZXB0cy5pbmNsdWRlcygnZW5nYWdlbWVudCcpKSBzdGF0ZS5zZWVuQ29uY2VwdHMucHVzaCgnZW5nYWdlbWVudCcpO1xuICBzeW5jSHVkKCk7XG59XG5cbmJ0blR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhZHZhbmNlVHV0b3JpYWxTdGVwKTtcbmJ0blR1dFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBza2lwVHV0b3JpYWxOb3cpO1xuXG5idG5FZHVOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICBwbGF5U2xpZGVyVGljayg3NSk7XG4gIGlmIChzdGF0ZS5wZW5kaW5nQ29uY2VwdCkge1xuICAgIHN0YXRlLnBlbmRpbmdDb25jZXB0ID0gbnVsbDtcbiAgfVxuICBzeW5jSHVkKCk7XG59KTtcblxuYnRuRWR1U2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHNraXBUdXRvcmlhbE5vdyk7XG5cbmJ0blNwb3RBY3Rpb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIHBsYXlUb29sQWN0aXZhdGUoKTtcbiAgcmVzb2x2ZVNwb3RsaWdodChzdGF0ZSk7XG4gIHN5bmNIdWQoKTtcbn0pO1xuXG5idG5OZXh0RGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICBwbGF5VG9vbEFjdGl2YXRlKCk7XG4gIGFkdmFuY2VUb05leHREYXkoc3RhdGUpO1xuICBzeW5jSHVkKCk7XG59KTtcblxuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgaGFuZGxlUnVuU3RhcnQodHJ1ZSk7XG59KTtcblxuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgdG9nZ2xlTXV0ZSgpO1xuICBzeW5jSHVkKCk7XG59KTtcblxuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIHN0YXRlLnBhdXNlZCA9ICFzdGF0ZS5wYXVzZWQ7XG4gIHN5bmNIdWQoKTtcbn0pO1xuXG5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgZ2xvc3NhcnlPcGVuID0gdHJ1ZTtcbiAgcG9wdWxhdGVHbG9zc2FyeSgpO1xuICBzeW5jSHVkKCk7XG59KTtcblxuYnRuR2xvc3NhcnlDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHN5bmNIdWQoKTtcbn0pO1xuXG4vLyBBbGdvcml0aG0gU2xpZGVyc1xuc2xpZGVyV2F0Y2guYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIHN0YXRlLndlaWdodHMud2F0Y2hUaW1lID0gTnVtYmVyKHNsaWRlcldhdGNoLnZhbHVlKTtcbiAgcGxheVNsaWRlclRpY2soc3RhdGUud2VpZ2h0cy53YXRjaFRpbWUpO1xuICBzeW5jU2xpZGVycygpO1xufSk7XG5cbnNsaWRlckNyZWQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIHN0YXRlLndlaWdodHMuY3JlZGliaWxpdHkgPSBOdW1iZXIoc2xpZGVyQ3JlZC52YWx1ZSk7XG4gIHBsYXlTbGlkZXJUaWNrKHN0YXRlLndlaWdodHMuY3JlZGliaWxpdHkpO1xuICBzeW5jU2xpZGVycygpO1xufSk7XG5cbnNsaWRlckRpdi5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgc3RhdGUud2VpZ2h0cy5kaXZlcnNpdHkgPSBOdW1iZXIoc2xpZGVyRGl2LnZhbHVlKTtcbiAgcGxheVNsaWRlclRpY2soc3RhdGUud2VpZ2h0cy5kaXZlcnNpdHkpO1xuICBzeW5jU2xpZGVycygpO1xufSk7XG5cbi8vIENpdmljIFRvb2xzXG50b29sQXVkaXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIGlmIChhY3RpdmF0ZVRvb2woc3RhdGUsICdhdWRpdCcpKSB7XG4gICAgcGxheVRvb2xBY3RpdmF0ZSgpO1xuICAgIHN5bmNIdWQoKTtcbiAgfVxufSk7XG5cbnRvb2xCcmlkZ2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIGlmIChhY3RpdmF0ZVRvb2woc3RhdGUsICdicmlkZ2UnKSkge1xuICAgIHBsYXlUb29sQWN0aXZhdGUoKTtcbiAgICBzeW5jSHVkKCk7XG4gIH1cbn0pO1xuXG50b29sUmVwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICBpZiAoYWN0aXZhdGVUb29sKHN0YXRlLCAncmVwb3J0JykpIHtcbiAgICBwbGF5VG9vbEFjdGl2YXRlKCk7XG4gICAgc3luY0h1ZCgpO1xuICB9XG59KTtcblxuLy8gTW9iaWxlIFZpZXcgVGFic1xuZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5tb2JpbGUtdGFiJykuZm9yRWFjaCgodGFiKSA9PiB7XG4gIHRhYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBjb25zdCB0YXJnZXQgPSB0YWIuZGF0YXNldC50YWI7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLm1vYmlsZS10YWInKS5mb3JFYWNoKCh0KSA9PiB0LmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpKTtcbiAgICB0YWIuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgcGFuZWxDb250cm9scy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtbW9iaWxlJywgdGFyZ2V0ID09PSAnY29udHJvbHMnKTtcbiAgICBwYW5lbEVjaG8uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLW1vYmlsZScsIHRhcmdldCA9PT0gJ2VjaG8nKTtcbiAgICBwYW5lbENvbW1vbnMuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLW1vYmlsZScsIHRhcmdldCA9PT0gJ2NvbW1vbnMnKTtcbiAgICBpZiAodGFyZ2V0ID09PSAnY29udHJvbHMnKSB7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdmlzdWFscy5yZXNpemUoKSk7XG4gICAgfVxuICB9KTtcbn0pO1xuXG4vLyBLZXlib2FyZCBzaG9ydGN1dHNcbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgaGFuZGxlUnVuU3RhcnQoZmFsc2UpO1xuICAgIHJldHVybjtcbiAgfVxuICBpZiAoc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgdG9nZ2xlTXV0ZSgpO1xuICAgIHN5bmNIdWQoKTtcbiAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3AnIHx8IGUua2V5ID09PSAnUCcpIHtcbiAgICBzdGF0ZS5wYXVzZWQgPSAhc3RhdGUucGF1c2VkO1xuICAgIHN5bmNIdWQoKTtcbiAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzEnKSB7XG4gICAgaWYgKGFjdGl2YXRlVG9vbChzdGF0ZSwgJ2F1ZGl0JykpIHtcbiAgICAgIHBsYXlUb29sQWN0aXZhdGUoKTtcbiAgICAgIHN5bmNIdWQoKTtcbiAgICB9XG4gIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcyJykge1xuICAgIGlmIChhY3RpdmF0ZVRvb2woc3RhdGUsICdicmlkZ2UnKSkge1xuICAgICAgcGxheVRvb2xBY3RpdmF0ZSgpO1xuICAgICAgc3luY0h1ZCgpO1xuICAgIH1cbiAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB7XG4gICAgaWYgKGFjdGl2YXRlVG9vbChzdGF0ZSwgJ3JlcG9ydCcpKSB7XG4gICAgICBwbGF5VG9vbEFjdGl2YXRlKCk7XG4gICAgICBzeW5jSHVkKCk7XG4gICAgfVxuICB9IGVsc2UgaWYgKGUua2V5ID09PSAncScgfHwgZS5rZXkgPT09ICdRJyB8fCBlLmtleSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgc3RhdGUud2VpZ2h0cy53YXRjaFRpbWUgPSBNYXRoLm1pbigxMDAsIHN0YXRlLndlaWdodHMud2F0Y2hUaW1lICsgNSk7XG4gICAgcGxheVNsaWRlclRpY2soc3RhdGUud2VpZ2h0cy53YXRjaFRpbWUpO1xuICAgIHN5bmNTbGlkZXJzKCk7XG4gIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0EnIHx8IGUua2V5ID09PSAnQXJyb3dMZWZ0Jykge1xuICAgIHN0YXRlLndlaWdodHMud2F0Y2hUaW1lID0gTWF0aC5tYXgoMCwgc3RhdGUud2VpZ2h0cy53YXRjaFRpbWUgLSA1KTtcbiAgICBwbGF5U2xpZGVyVGljayhzdGF0ZS53ZWlnaHRzLndhdGNoVGltZSk7XG4gICAgc3luY1NsaWRlcnMoKTtcbiAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3cnIHx8IGUua2V5ID09PSAnVycgfHwgZS5rZXkgPT09ICdBcnJvd1VwJykge1xuICAgIHN0YXRlLndlaWdodHMuY3JlZGliaWxpdHkgPSBNYXRoLm1pbigxMDAsIHN0YXRlLndlaWdodHMuY3JlZGliaWxpdHkgKyA1KTtcbiAgICBwbGF5U2xpZGVyVGljayhzdGF0ZS53ZWlnaHRzLmNyZWRpYmlsaXR5KTtcbiAgICBzeW5jU2xpZGVycygpO1xuICB9IGVsc2UgaWYgKGUua2V5ID09PSAncycgfHwgZS5rZXkgPT09ICdTJyB8fCBlLmtleSA9PT0gJ0Fycm93RG93bicpIHtcbiAgICBzdGF0ZS53ZWlnaHRzLmNyZWRpYmlsaXR5ID0gTWF0aC5tYXgoMCwgc3RhdGUud2VpZ2h0cy5jcmVkaWJpbGl0eSAtIDUpO1xuICAgIHBsYXlTbGlkZXJUaWNrKHN0YXRlLndlaWdodHMuY3JlZGliaWxpdHkpO1xuICAgIHN5bmNTbGlkZXJzKCk7XG4gIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdlJyB8fCBlLmtleSA9PT0gJ0UnIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICBzdGF0ZS53ZWlnaHRzLmRpdmVyc2l0eSA9IE1hdGgubWluKDEwMCwgc3RhdGUud2VpZ2h0cy5kaXZlcnNpdHkgKyA1KTtcbiAgICBwbGF5U2xpZGVyVGljayhzdGF0ZS53ZWlnaHRzLmRpdmVyc2l0eSk7XG4gICAgc3luY1NsaWRlcnMoKTtcbiAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHtcbiAgICBzdGF0ZS53ZWlnaHRzLmRpdmVyc2l0eSA9IE1hdGgubWF4KDAsIHN0YXRlLndlaWdodHMuZGl2ZXJzaXR5IC0gNSk7XG4gICAgcGxheVNsaWRlclRpY2soc3RhdGUud2VpZ2h0cy5kaXZlcnNpdHkpO1xuICAgIHN5bmNTbGlkZXJzKCk7XG4gIH1cbn0pO1xuXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdmlzdWFscy5yZXNpemUoKSk7XG5cbi8vIFN0ZXAgaGVscGVyIHNoYXJlZCBieSByQUYgYW5kIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUuc2ltKClcbmZ1bmN0aW9uIGFkdmFuY2VGcmFtZShkdDogbnVtYmVyLCBlbWl0QXVkaW86IGJvb2xlYW4pOiB2b2lkIHtcbiAgY29uc3QgZWZmZWN0aXZlUGF1c2VkID0gc3RhdGUucGF1c2VkIHx8IGdsb3NzYXJ5T3BlbjtcbiAgaWYgKCFlZmZlY3RpdmVQYXVzZWQpIHtcbiAgICBjb25zdCBldmVudHMgPSBzdGVwU2ltdWxhdGlvbihzdGF0ZSwgZHQpO1xuICAgIGlmIChlbWl0QXVkaW8pIHtcbiAgICAgIGZvciAoY29uc3QgcG9zdCBvZiBldmVudHMubmV3UG9zdHMpIHtcbiAgICAgICAgcGxheVBvc3RDaGltZShwb3N0LnRvbmUpO1xuICAgICAgfVxuICAgICAgaWYgKGV2ZW50cy5zcG90bGlnaHRUcmlnZ2VyZWQpIHtcbiAgICAgICAgcGxheVNwb3RsaWdodENoaW1lKCk7XG4gICAgICB9XG4gICAgICBpZiAoZXZlbnRzLmRheUNvbXBsZXRlZCkge1xuICAgICAgICBwbGF5RGF5Q29tcGxldGUoKTtcbiAgICAgIH1cbiAgICAgIGlmIChldmVudHMuZ2FtZU92ZXIpIHtcbiAgICAgICAgaGFuZGxlR2FtZU92ZXJTYXZlKCk7XG4gICAgICAgIGlmIChzdGF0ZS53b24pIHBsYXlEYXlDb21wbGV0ZSgpO1xuICAgICAgICBlbHNlIHBsYXlTaHV0ZG93bigpO1xuICAgICAgfVxuICAgICAgaWYgKGV2ZW50cy5nbGl0Y2hQdWxzZSkge1xuICAgICAgICBwbGF5R2xpdGNoQWxhcm0oc3RhdGUuZ2xpdGNoSW50ZW5zaXR5KTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGV2ZW50cy5nYW1lT3Zlcikge1xuICAgICAgaGFuZGxlR2FtZU92ZXJTYXZlKCk7XG4gICAgfVxuICB9XG4gIHZpc3VhbHMucmVuZGVyKHN0YXRlLCBkdCk7XG59XG5cbi8vIE1haW4gNjBIeiBsb29wXG5sZXQgbGFzdEZyYW1lVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xubGV0IGh1ZEFjY3VtID0gMDtcblxuZnVuY3Rpb24gdGljayhub3c6IG51bWJlcik6IHZvaWQge1xuICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RGcmFtZVRpbWUpIC8gMTAwMCkpO1xuICBsYXN0RnJhbWVUaW1lID0gbm93O1xuXG4gIGFkdmFuY2VGcmFtZShkdCwgdHJ1ZSk7XG5cbiAgaHVkQWNjdW0gKz0gZHQ7XG4gIGlmIChodWRBY2N1bSA+PSAwLjA4KSB7XG4gICAgaHVkQWNjdW0gPSAwO1xuICAgIHN5bmNIdWQoKTtcbiAgfVxuXG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbn1cblxuLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG53aW5kb3cuZ2FtZSA9IHtcbiAgZ2V0IHN0YXRlKCkge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHN0YXRlLnNjcmVlbixcbiAgICAgIHNjb3JlOiBNYXRoLmZsb29yKHN0YXRlLnNjb3JlKSxcbiAgICAgIGxpdmVzOiBzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgIXN0YXRlLndvbiA/IDAgOiBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKCgxMDAgLSBzdGF0ZS51bnJlc3QpIC8gMjUpKSxcbiAgICAgIGRheTogc3RhdGUuZGF5LFxuICAgICAgcG9sYXJpemF0aW9uOiBNYXRoLnJvdW5kKHN0YXRlLnBvbGFyaXphdGlvbiksXG4gICAgICB0cnVzdDogTWF0aC5yb3VuZChzdGF0ZS50cnVzdCksXG4gICAgICBmZWVkR3Jvd3RoOiBNYXRoLnJvdW5kKHN0YXRlLmZlZWRHcm93dGgpLFxuICAgICAgdW5yZXN0OiBNYXRoLnJvdW5kKHN0YXRlLnVucmVzdCksXG4gICAgICBncm93dGhCbG9ja2VkOiBzdGF0ZS5ncm93dGhCbG9ja2VkLFxuICAgICAgd2VpZ2h0czogeyAuLi5zdGF0ZS53ZWlnaHRzIH0sXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgcm9sZTogJ0NpdmljLU1lZGlhIFRlY2hub2xvZ2lzdCcsXG4gICAgICAgIGZhY3RDaGVja3NSZXNvbHZlZDogc3RhdGUuZmFjdENoZWNrc1Jlc29sdmVkLFxuICAgICAgfSxcbiAgICB9O1xuICB9LFxuICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgY29uc3Qgc3RlcCA9IDEgLyA2MDtcbiAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgd2hpbGUgKHJlbWFpbmluZyA+IDApIHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oc3RlcCwgcmVtYWluaW5nKTtcbiAgICAgIGFkdmFuY2VGcmFtZShkdCwgZmFsc2UpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgIH1cbiAgICBzeW5jSHVkKCk7XG4gIH0sXG4gIHBhdXNlKCkge1xuICAgIHN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgc3luY0h1ZCgpO1xuICB9LFxuICByZXN1bWUoKSB7XG4gICAgc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgc3luY0h1ZCgpO1xuICB9LFxuICBzZXRXZWlnaHRzKHdhdGNoVGltZTogbnVtYmVyLCBjcmVkaWJpbGl0eTogbnVtYmVyLCBkaXZlcnNpdHk6IG51bWJlcikge1xuICAgIHN0YXRlLndlaWdodHMud2F0Y2hUaW1lID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB3YXRjaFRpbWUpKTtcbiAgICBzdGF0ZS53ZWlnaHRzLmNyZWRpYmlsaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBjcmVkaWJpbGl0eSkpO1xuICAgIHN0YXRlLndlaWdodHMuZGl2ZXJzaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBkaXZlcnNpdHkpKTtcbiAgICBzeW5jSHVkKCk7XG4gIH0sXG4gIHN0YXJ0R2FtZShza2lwVHV0b3JpYWwgPSB0cnVlKSB7XG4gICAgaGFuZGxlUnVuU3RhcnQoc2tpcFR1dG9yaWFsKTtcbiAgfSxcbn07XG5cbi8vIEJvb3RzdHJhcFxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeS5jYXRjaCgoKSA9PiB7fSksXG4gICAgaW5pdEF1ZGlvKCksXG4gICAgbG9hZFN0YXRlPG51bWJlcj4oQkVTVF9TQ09SRV9LRVksIDApLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAodHlwZW9mIHNhdmVkID09PSAnbnVtYmVyJyAmJiBzYXZlZCA+IDApIHtcbiAgICAgICAgc3RhdGUuYmVzdFNjb3JlID0gc2F2ZWQ7XG4gICAgICB9XG4gICAgfSksXG4gIF0pO1xuICB2aXN1YWxzLnJlc2l6ZSgpO1xuICBzeW5jSHVkKCk7XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbn1cblxuYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FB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
