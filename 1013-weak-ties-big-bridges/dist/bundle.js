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
  var GameAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    lastHoverAt = 0;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "weak_ties_muted_v1",
        defaultSfxMinGapMs: 40
      });
    }
    async initAndUnlock() {
      this.manager.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        try {
          await this.manager.load({
            bgm: "assets/audio/bgm_network.mp3"
          });
        } catch {
        }
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.7, fadeMs: 900 });
      }
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    getSfxBus() {
      if (this.manager.isMuted()) return null;
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out || ctx.state !== "running") return null;
      return { ctx, out };
    }
    playTone(freq, duration, type = "sine", gainPeak = 0.14, delaySec = 0, endFreq) {
      const bus = this.getSfxBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== void 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playHover() {
      const now = performance.now();
      if (now - this.lastHoverAt < 95) return;
      this.lastHoverAt = now;
      this.playTone(680, 0.06, "sine", 0.045, 0, 760);
    }
    playSelect() {
      this.playTone(523.25, 0.11, "triangle", 0.12, 0);
      this.playTone(783.99, 0.14, "sine", 0.1, 0.045);
    }
    playUiClick() {
      this.playTone(620, 0.07, "triangle", 0.09, 0, 520);
    }
    playBridgeWire(isWarmIntro) {
      if (isWarmIntro) {
        this.playTone(440, 0.25, "triangle", 0.14, 0);
        this.playTone(554.37, 0.28, "sine", 0.13, 0.04);
        this.playTone(659.25, 0.32, "sine", 0.13, 0.08);
        this.playTone(880, 0.38, "sine", 0.11, 0.13);
      } else {
        this.playTone(392, 0.2, "triangle", 0.13, 0, 523.25);
        this.playTone(587.33, 0.24, "sine", 0.11, 0.05);
        this.playTone(783.99, 0.28, "sine", 0.09, 0.1);
      }
    }
    playBridgeUnwire() {
      this.playTone(480, 0.14, "triangle", 0.11, 0, 290);
      this.playTone(320, 0.12, "sine", 0.07, 0.05, 220);
    }
    playCascadeChime(steps = 4) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
      const count = Math.min(scale.length, Math.max(3, steps));
      for (let i = 0; i < count; i++) {
        this.playTone(scale[i], 0.34, "sine", 0.095, 0.14 + i * 0.085);
        this.playTone(scale[i] * 2, 0.18, "sine", 0.03, 0.15 + i * 0.085);
      }
    }
    playResistanceBuzz() {
      this.playTone(155, 0.14, "sawtooth", 0.11, 0, 118);
      this.playTone(132, 0.18, "sawtooth", 0.11, 0.13, 96);
    }
    playToolActivate() {
      this.playTone(493.88, 0.18, "triangle", 0.12, 0);
      this.playTone(739.99, 0.22, "sine", 0.11, 0.06);
      this.playTone(987.77, 0.28, "sine", 0.1, 0.12);
    }
    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.45, idx < 3 ? "triangle" : "sine", 0.12, idx * 0.09);
      });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    bonding_tie: {
      id: "bonding_tie",
      title: "Bonding Ties (Strong Ties)",
      badge: "Core Concept",
      accent: "#38bdf8",
      summary: "Close friends, family, and teammates form tight clusters. They support you every day\u2014but because everyone talks to the same circle, you mostly hear news and job leads you already know.",
      realWorldTip: "Real-Life Connection: Your closest friend group is great for trust and backup, yet rarely brings totally new opportunities from outside your neighborhood."
    },
    weak_tie: {
      id: "weak_tie",
      title: "Weak-Tie Bridge",
      badge: "Granovetter\u2019s Discovery",
      accent: "#fbbf24",
      summary: "A casual acquaintance\u2014like a neighbor, club teammate, or former classmate\u2014connects two separate groups. Sociologist Mark Granovetter showed that these \u201Cweak ties\u201D are surprisingly powerful bridges for finding jobs and fresh ideas!",
      realWorldTip: "Real-Life Connection: Saying hello to someone in a different club, class, or community event can connect your entire circle to opportunities they never knew existed."
    },
    info_distance: {
      id: "info_distance",
      title: "Information Distance",
      badge: "Network Metric",
      accent: "#22d3ee",
      summary: "Information Distance counts the average number of \u201Chops\u201D (introductions) it takes for a message to travel from one person to another across town. Just 2 or 3 smart bridges can slash distance in half!",
      realWorldTip: "Real-Life Connection: In small-world networks, a handful of cross-community links connect everyone in just a few steps."
    },
    opportunity_cascade: {
      id: "opportunity_cascade",
      title: "Opportunity Cascade",
      badge: "Network Effect",
      accent: "#34d399",
      summary: "When a Weak-Tie Bridge links two isolated groups, trapped job leads and fresh ideas suddenly flood across the bridge and ripple through every close-knit friend in the receiving cluster!",
      realWorldTip: "Real-Life Connection: Sharing one internship posting with a friend from another school can quickly spread to their whole robotics team or art club."
    },
    echo_chamber: {
      id: "echo_chamber",
      title: "Echo Chamber Resistance",
      badge: "Social Barrier",
      accent: "#f472b6",
      summary: "Some tight-knit groups develop protective norms and distrust cold messages from strangers. A glowing magenta shield shows an Echo Chamber\u2014direct cold bridges bounce right off!",
      realWorldTip: "Real-Life Connection: Cold-messaging a skeptical group rarely works. Trust grows faster when you find common ground or a trusted local introduction."
    },
    warm_intro: {
      id: "warm_intro",
      title: "Warm Introduction",
      badge: "Real-World Tool",
      accent: "#fbbf24",
      summary: "Connecting two people who share a hobby or interest\u2014like Robotics, Gardening, or Running\u2014builds instant trust! A Warm Introduction bypasses Echo Chamber Resistance and speeds up information flow.",
      realWorldTip: "Real-Life Connection: Mentioning a shared club, hobby, or mutual acquaintance turns a cold message into a friendly conversation."
    },
    civic_tools: {
      id: "civic_tools",
      title: "Civic Hubs & Informational Interviews",
      badge: "Real-World Tools",
      accent: "#a78bfa",
      summary: "A Community Bulletin turns a person into a neighborhood hub that lowers local skepticism, while an Informational Interview opens a respectful 1-on-1 door into a resistant group even without a shared hobby.",
      realWorldTip: "Real-Life Connection: Asking someone for a 15-minute chat about their career\u2014or posting at a local library or makerspace\u2014builds real bridging social capital!"
    }
  };
  var CONCEPT_ORDER = [
    "bonding_tie",
    "weak_tie",
    "opportunity_cascade",
    "info_distance",
    "echo_chamber",
    "warm_intro",
    "civic_tools"
  ];
  var TUTORIAL_STEPS = [
    {
      id: "select_first",
      title: "Step 1 of 3 \xB7 Spot the Trapped Leads",
      instructionDesktop: "Watch the glowing rings bouncing inside each clique. Click Maya (Riverbend) or drag from her toward Oakwood.",
      instructionTouch: "Watch the glowing rings bouncing inside each clique. Tap Maya (Riverbend) or drag from her toward Oakwood.",
      highlightNodeIds: ["r1"]
    },
    {
      id: "wire_first",
      title: "Step 2 of 3 \xB7 Wire a Weak-Tie Bridge",
      instructionDesktop: "Now click Devon (Oakwood) to build your first Weak-Tie Bridge across neighborhoods!",
      instructionTouch: "Now tap Devon (Oakwood) to build your first Weak-Tie Bridge across neighborhoods!",
      highlightNodeIds: ["o1"]
    },
    {
      id: "slash_distance",
      title: "Step 3 of 3 \xB7 Slash Information Distance",
      instructionDesktop: "Opportunity Cascade! Add 1\u20132 more cross-cluster bridges to bring Avg. Distance down to \u2264 2.0 hops.",
      instructionTouch: "Opportunity Cascade! Add 1\u20132 more cross-cluster bridges to bring Avg. Distance down to \u2264 2.0 hops."
    }
  ];

  // src/graphEngine.ts
  var ISOLATED_PENALTY = 6.5;
  function buildAdjacency(level, bridges, bulletinNodeIds) {
    const adj = /* @__PURE__ */ new Map();
    for (const node of level.nodes) {
      adj.set(node.id, []);
    }
    for (const e of level.strongEdges) {
      const w = bulletinNodeIds.has(e.from) || bulletinNodeIds.has(e.to) ? 0.8 : 1;
      adj.get(e.from)?.push({ to: e.to, weight: w, isBridge: false });
      adj.get(e.to)?.push({ to: e.from, weight: w, isBridge: false });
    }
    for (const b of bridges) {
      let w = b.isWarmIntro ? 0.78 : 1;
      if (bulletinNodeIds.has(b.from) || bulletinNodeIds.has(b.to)) {
        w = Math.min(w, 0.72);
      }
      adj.get(b.from)?.push({ to: b.to, weight: w, isBridge: true });
      adj.get(b.to)?.push({ to: b.from, weight: w, isBridge: true });
    }
    return adj;
  }
  function shortestPathsFrom(startId, adj) {
    const dist = /* @__PURE__ */ new Map();
    const visited = /* @__PURE__ */ new Set();
    dist.set(startId, 0);
    while (true) {
      let bestId = null;
      let bestD = Infinity;
      for (const [id, d] of dist) {
        if (!visited.has(id) && d < bestD) {
          bestD = d;
          bestId = id;
        }
      }
      if (bestId === null) break;
      visited.add(bestId);
      const neighbors = adj.get(bestId) ?? [];
      for (const nb of neighbors) {
        const nd = bestD + nb.weight;
        const cur = dist.get(nb.to);
        if (cur === void 0 || nd < cur) {
          dist.set(nb.to, nd);
        }
      }
    }
    return dist;
  }
  function computeGraphMetrics(level, bridges, bulletinNodeIds, initialDistanceOverride) {
    const adj = buildAdjacency(level, bridges, bulletinNodeIds);
    const nodes = level.nodes;
    const n = nodes.length;
    let sumDist = 0;
    let totalPairs = 0;
    let isolatedPairs = 0;
    const allDists = /* @__PURE__ */ new Map();
    for (const node of nodes) {
      allDists.set(node.id, shortestPathsFrom(node.id, adj));
    }
    for (let i = 0; i < n; i++) {
      const dMap = allDists.get(nodes[i].id);
      for (let j = i + 1; j < n; j++) {
        totalPairs++;
        const d = dMap.get(nodes[j].id);
        if (d === void 0) {
          sumDist += ISOLATED_PENALTY;
          isolatedPairs++;
        } else {
          sumDist += d;
        }
      }
    }
    const avgDistance = totalPairs > 0 ? sumDist / totalPairs : 0;
    const nodeOpportunities = /* @__PURE__ */ new Map();
    for (const node of nodes) {
      nodeOpportunities.set(node.id, /* @__PURE__ */ new Set());
    }
    let reachedCount = 0;
    const totalOpportunitySlots = nodes.length * level.opportunities.length;
    for (const opp of level.opportunities) {
      const dMap = allDists.get(opp.sourceNodeId);
      if (!dMap) continue;
      for (const [nodeId] of dMap) {
        nodeOpportunities.get(nodeId)?.add(opp.id);
        reachedCount++;
      }
    }
    const opportunityReachPct = totalOpportunitySlots > 0 ? Math.round(reachedCount / totalOpportunitySlots * 100) : 100;
    const clusterIds = new Set(level.clusters.map((c) => c.id));
    let maxClusterReach = 1;
    for (const node of nodes) {
      const dMap = allDists.get(node.id);
      const seenClusters = /* @__PURE__ */ new Set();
      for (const [id] of dMap) {
        const nd = nodes.find((x) => x.id === id);
        if (nd) seenClusters.add(nd.clusterId);
      }
      if (seenClusters.size > maxClusterReach) {
        maxClusterReach = seenClusters.size;
      }
    }
    const initialDistance = initialDistanceOverride ?? avgDistance;
    return {
      avgDistance,
      initialDistance,
      distanceDelta: initialDistance - avgDistance,
      opportunityReachPct,
      reachedCount,
      totalOpportunitySlots,
      nodeOpportunities,
      isolatedPairs,
      totalPairs,
      connectedClusters: maxClusterReach,
      totalClusters: clusterIds.size
    };
  }
  function validateBridge(level, fromNode, toNode, bridges, clearedClusters, interviewedNodes, warmIntroActive) {
    if (fromNode.id === toNode.id) {
      return { valid: false, reason: "same_node", isWarmIntro: false, viaInterview: false };
    }
    if (fromNode.clusterId === toNode.clusterId) {
      return { valid: false, reason: "same_cluster", isWarmIntro: false, viaInterview: false };
    }
    const exists = bridges.some(
      (b) => b.from === fromNode.id && b.to === toNode.id || b.from === toNode.id && b.to === fromNode.id
    );
    if (exists) {
      return { valid: false, reason: "duplicate", isWarmIntro: false, viaInterview: false };
    }
    if (bridges.length >= level.bridgeBudget) {
      return { valid: false, reason: "budget", isWarmIntro: false, viaInterview: false };
    }
    const sharedHobby = fromNode.hobby === toNode.hobby;
    const canUseWarmIntro = level.unlockedTools.includes("warm_intro") && sharedHobby;
    const isWarmIntro = canUseWarmIntro && (warmIntroActive || sharedHobby);
    const fromCluster = level.clusters.find((c) => c.id === fromNode.clusterId);
    const toCluster = level.clusters.find((c) => c.id === toNode.clusterId);
    const fromResistant = Boolean(fromCluster.resistant) && !clearedClusters.has(fromCluster.id) && !interviewedNodes.has(fromNode.id);
    const toResistant = Boolean(toCluster.resistant) && !clearedClusters.has(toCluster.id) && !interviewedNodes.has(toNode.id);
    const viaInterview = Boolean(fromCluster.resistant) && interviewedNodes.has(fromNode.id) || Boolean(toCluster.resistant) && interviewedNodes.has(toNode.id);
    if ((fromResistant || toResistant) && !isWarmIntro) {
      return {
        valid: false,
        reason: "echo_chamber",
        isWarmIntro: false,
        viaInterview: false,
        blockedCluster: toResistant ? toCluster : fromCluster,
        blockedNode: toResistant ? toNode : fromNode
      };
    }
    return {
      valid: true,
      isWarmIntro,
      viaInterview
    };
  }
  var packetIdSeq = 1;
  function buildCascadePackets(level, newBridge, bridges, bulletinNodeIds, prevMetrics, nextMetrics) {
    const packets = [];
    const adj = buildAdjacency(level, bridges, bulletinNodeIds);
    for (const opp of level.opportunities) {
      const fromHad = prevMetrics.nodeOpportunities.get(newBridge.from)?.has(opp.id) ?? false;
      const toHad = prevMetrics.nodeOpportunities.get(newBridge.to)?.has(opp.id) ?? false;
      const fromHas = nextMetrics.nodeOpportunities.get(newBridge.from)?.has(opp.id) ?? false;
      const toHas = nextMetrics.nodeOpportunities.get(newBridge.to)?.has(opp.id) ?? false;
      let bridgeStart = null;
      let bridgeEnd = null;
      if (fromHad && !toHad && toHas) {
        bridgeStart = newBridge.from;
        bridgeEnd = newBridge.to;
      } else if (toHad && !fromHad && fromHas) {
        bridgeStart = newBridge.to;
        bridgeEnd = newBridge.from;
      }
      if (!bridgeStart || !bridgeEnd) continue;
      packets.push({
        id: packetIdSeq++,
        fromNodeId: bridgeStart,
        toNodeId: bridgeEnd,
        color: opp.color,
        oppId: opp.id,
        progress: 0,
        speed: 1.55,
        delay: 0,
        isBridge: true
      });
      packets.push({
        id: packetIdSeq++,
        fromNodeId: bridgeStart,
        toNodeId: bridgeEnd,
        color: opp.color,
        oppId: opp.id,
        progress: 0,
        speed: 1.55,
        delay: 0.14,
        isBridge: true
      });
      const visited = /* @__PURE__ */ new Set([bridgeStart, bridgeEnd]);
      const queue = [{ nodeId: bridgeEnd, depth: 1 }];
      while (queue.length > 0) {
        const cur = queue.shift();
        const neighbors = adj.get(cur.nodeId) ?? [];
        for (const nb of neighbors) {
          if (visited.has(nb.to)) continue;
          const alreadyHad = prevMetrics.nodeOpportunities.get(nb.to)?.has(opp.id) ?? false;
          if (alreadyHad) continue;
          visited.add(nb.to);
          packets.push({
            id: packetIdSeq++,
            fromNodeId: cur.nodeId,
            toNodeId: nb.to,
            color: opp.color,
            oppId: opp.id,
            progress: 0,
            speed: 2.1,
            delay: 0.48 + (cur.depth - 1) * 0.24,
            isBridge: nb.isBridge
          });
          queue.push({ nodeId: nb.to, depth: cur.depth + 1 });
        }
      }
    }
    return packets;
  }

  // src/levels.ts
  var LEVELS = [
    // =========================================================================
    // LEVEL 1: RIVERBEND & OAKWOOD (Interactive Tutorial)
    // =========================================================================
    {
      id: 1,
      slug: "riverbend-oakwood",
      name: "Riverbend & Oakwood",
      districtTag: "District 1 \xB7 Basics",
      briefing: "Two tight-knit neighborhoods hold different job leads that stay trapped inside each clique. Wire Weak-Tie Bridges to spark an Opportunity Cascade and slash Information Distance.",
      bridgeBudget: 3,
      targetDistance: 2,
      targetReach: 100,
      unlockedTools: ["wire"],
      bulletinCharges: 0,
      interviewCharges: 0,
      introConcept: "bonding_tie",
      clusters: [
        {
          id: "riverbend",
          name: "Riverbend Arts",
          subtitle: "Design & Studio Clique",
          colorKey: "cyan",
          color: "#38bdf8",
          glow: "rgba(56, 189, 248, 0.35)",
          cx: 0.27,
          cy: 0.52,
          radius: 0.19
        },
        {
          id: "oakwood",
          name: "Oakwood Tech",
          subtitle: "Makers & Coders Clique",
          colorKey: "amber",
          color: "#fbbf24",
          glow: "rgba(251, 191, 36, 0.35)",
          cx: 0.73,
          cy: 0.52,
          radius: 0.19
        }
      ],
      nodes: [
        // Riverbend Arts (5 nodes)
        { id: "r1", name: "Maya", role: "Graphic Designer", clusterId: "riverbend", hobby: "Sketching", hobbyIcon: "\u270E", x: 0.34, y: 0.5 },
        { id: "r2", name: "Leo", role: "Printmaker", clusterId: "riverbend", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.25, y: 0.33 },
        { id: "r3", name: "Sofia", role: "Art Teacher", clusterId: "riverbend", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.16, y: 0.48 },
        { id: "r4", name: "Tariq", role: "Animator", clusterId: "riverbend", hobby: "Chess", hobbyIcon: "\u265E", x: 0.21, y: 0.69 },
        { id: "r5", name: "Nora", role: "Gallery Intern", clusterId: "riverbend", hobby: "Music", hobbyIcon: "\u266A", x: 0.33, y: 0.67 },
        // Oakwood Tech (5 nodes)
        { id: "o1", name: "Devon", role: "App Builder", clusterId: "oakwood", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.66, y: 0.5 },
        { id: "o2", name: "Priya", role: "Robotics Mentor", clusterId: "oakwood", hobby: "Chess", hobbyIcon: "\u265E", x: 0.75, y: 0.33 },
        { id: "o3", name: "Sam", role: "IT Support", clusterId: "oakwood", hobby: "Music", hobbyIcon: "\u266A", x: 0.84, y: 0.48 },
        { id: "o4", name: "Elena", role: "Web Dev", clusterId: "oakwood", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.79, y: 0.69 },
        { id: "o5", name: "Kai", role: "Hardware Lead", clusterId: "oakwood", hobby: "Sketching", hobbyIcon: "\u270E", x: 0.67, y: 0.67 }
      ],
      strongEdges: [
        // Riverbend dense bonding clique
        { from: "r1", to: "r2", clusterId: "riverbend" },
        { from: "r1", to: "r3", clusterId: "riverbend" },
        { from: "r1", to: "r4", clusterId: "riverbend" },
        { from: "r1", to: "r5", clusterId: "riverbend" },
        { from: "r2", to: "r3", clusterId: "riverbend" },
        { from: "r3", to: "r4", clusterId: "riverbend" },
        { from: "r4", to: "r5", clusterId: "riverbend" },
        // Oakwood dense bonding clique
        { from: "o1", to: "o2", clusterId: "oakwood" },
        { from: "o1", to: "o3", clusterId: "oakwood" },
        { from: "o1", to: "o4", clusterId: "oakwood" },
        { from: "o1", to: "o5", clusterId: "oakwood" },
        { from: "o2", to: "o3", clusterId: "oakwood" },
        { from: "o3", to: "o4", clusterId: "oakwood" },
        { from: "o4", to: "o5", clusterId: "oakwood" }
      ],
      opportunities: [
        {
          id: "opp_design",
          label: "Design Apprenticeships",
          shortLabel: "Design",
          color: "#38bdf8",
          glow: "rgba(56, 189, 248, 0.8)",
          sourceNodeId: "r3"
        },
        {
          id: "opp_coding",
          label: "Coding Internships",
          shortLabel: "Coding",
          color: "#fbbf24",
          glow: "rgba(251, 191, 36, 0.8)",
          sourceNodeId: "o3"
        }
      ]
    },
    // =========================================================================
    // LEVEL 2: THE ECHO ISLES (3 Clusters, 3 Bridges)
    // =========================================================================
    {
      id: 2,
      slug: "echo-isles",
      name: "The Echo Isles",
      districtTag: "District 2 \xB7 Small World",
      briefing: "Three separate neighborhoods each circulate a vital career lead. Discover how just 3 well-placed bridging links slash Information Distance across the entire town!",
      bridgeBudget: 3,
      targetDistance: 2.2,
      targetReach: 100,
      unlockedTools: ["wire"],
      bulletinCharges: 0,
      interviewCharges: 0,
      introConcept: "info_distance",
      clusters: [
        {
          id: "harbor",
          name: "Harbor Trades",
          subtitle: "Solar & Clean Energy",
          colorKey: "cyan",
          color: "#38bdf8",
          glow: "rgba(56, 189, 248, 0.35)",
          cx: 0.24,
          cy: 0.68,
          radius: 0.16
        },
        {
          id: "midtown",
          name: "Midtown Health",
          subtitle: "Clinic & Bio Careers",
          colorKey: "emerald",
          color: "#34d399",
          glow: "rgba(52, 211, 153, 0.35)",
          cx: 0.5,
          cy: 0.27,
          radius: 0.16
        },
        {
          id: "hillside",
          name: "Hillside Media",
          subtitle: "Radio & Film Crew",
          colorKey: "magenta",
          color: "#f472b6",
          glow: "rgba(244, 114, 182, 0.35)",
          cx: 0.76,
          cy: 0.68,
          radius: 0.16
        }
      ],
      nodes: [
        // Harbor (4 nodes)
        { id: "h1", name: "Carlos", role: "Solar Tech", clusterId: "harbor", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.3, y: 0.6 },
        { id: "h2", name: "Jada", role: "Electrician", clusterId: "harbor", hobby: "Music", hobbyIcon: "\u266A", x: 0.17, y: 0.6 },
        { id: "h3", name: "Ben", role: "Welder", clusterId: "harbor", hobby: "Chess", hobbyIcon: "\u265E", x: 0.18, y: 0.77 },
        { id: "h4", name: "Amina", role: "Grid Planner", clusterId: "harbor", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.31, y: 0.76 },
        // Midtown (4 nodes)
        { id: "m1", name: "Dr. Lin", role: "Nurse Lead", clusterId: "midtown", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.43, y: 0.33 },
        { id: "m2", name: "Owen", role: "Lab Tech", clusterId: "midtown", hobby: "Chess", hobbyIcon: "\u265E", x: 0.57, y: 0.33 },
        { id: "m3", name: "Zoe", role: "EMT", clusterId: "midtown", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.44, y: 0.18 },
        { id: "m4", name: "Mateo", role: "Pharmacist", clusterId: "midtown", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.56, y: 0.18 },
        // Hillside (4 nodes)
        { id: "s1", name: "Hana", role: "Sound Editor", clusterId: "hillside", hobby: "Music", hobbyIcon: "\u266A", x: 0.7, y: 0.6 },
        { id: "s2", name: "Marcus", role: "Reporter", clusterId: "hillside", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.83, y: 0.6 },
        { id: "s3", name: "Chloe", role: "Producer", clusterId: "hillside", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.82, y: 0.77 },
        { id: "s4", name: "Ravi", role: "Camera Op", clusterId: "hillside", hobby: "Sketching", hobbyIcon: "\u270E", x: 0.69, y: 0.76 }
      ],
      strongEdges: [
        // Harbor
        { from: "h1", to: "h2", clusterId: "harbor" },
        { from: "h1", to: "h3", clusterId: "harbor" },
        { from: "h1", to: "h4", clusterId: "harbor" },
        { from: "h2", to: "h3", clusterId: "harbor" },
        { from: "h3", to: "h4", clusterId: "harbor" },
        // Midtown
        { from: "m1", to: "m2", clusterId: "midtown" },
        { from: "m1", to: "m3", clusterId: "midtown" },
        { from: "m1", to: "m4", clusterId: "midtown" },
        { from: "m2", to: "m3", clusterId: "midtown" },
        { from: "m2", to: "m4", clusterId: "midtown" },
        // Hillside
        { from: "s1", to: "s2", clusterId: "hillside" },
        { from: "s1", to: "s3", clusterId: "hillside" },
        { from: "s1", to: "s4", clusterId: "hillside" },
        { from: "s2", to: "s3", clusterId: "hillside" },
        { from: "s3", to: "s4", clusterId: "hillside" }
      ],
      opportunities: [
        {
          id: "opp_green",
          label: "Green Energy Grants",
          shortLabel: "Energy",
          color: "#38bdf8",
          glow: "rgba(56, 189, 248, 0.8)",
          sourceNodeId: "h2"
        },
        {
          id: "opp_health",
          label: "Clinic Shadowing",
          shortLabel: "Health",
          color: "#34d399",
          glow: "rgba(52, 211, 153, 0.8)",
          sourceNodeId: "m3"
        },
        {
          id: "opp_media",
          label: "Youth Radio Fellowships",
          shortLabel: "Media",
          color: "#f472b6",
          glow: "rgba(244, 114, 182, 0.8)",
          sourceNodeId: "s2"
        }
      ]
    },
    // =========================================================================
    // LEVEL 3: SKEPTICAL SUBURBS (Echo Chamber Resistance + Warm Introductions)
    // =========================================================================
    {
      id: 3,
      slug: "skeptical-suburbs",
      name: "Skeptical Suburbs",
      districtTag: "District 3 \xB7 Echo Chambers",
      briefing: "Two cliques have Echo Chamber Resistance (magenta shields) and reject cold links. Activate Warm Introduction to match shared hobbies across neighborhoods!",
      bridgeBudget: 4,
      targetDistance: 2.6,
      targetReach: 100,
      unlockedTools: ["wire", "warm_intro"],
      bulletinCharges: 0,
      interviewCharges: 0,
      introConcept: "echo_chamber",
      clusters: [
        {
          id: "cedar",
          name: "Cedar Park",
          subtitle: "Open Civic Volunteers",
          colorKey: "cyan",
          color: "#38bdf8",
          glow: "rgba(56, 189, 248, 0.35)",
          cx: 0.22,
          cy: 0.27,
          radius: 0.14
        },
        {
          id: "oldmill",
          name: "Old Mill Guild",
          subtitle: "Skeptical Craft Clique",
          colorKey: "amber",
          color: "#fbbf24",
          glow: "rgba(251, 191, 36, 0.35)",
          cx: 0.78,
          cy: 0.27,
          radius: 0.14,
          resistant: true
        },
        {
          id: "suncrest",
          name: "Suncrest Co-op",
          subtitle: "Urban Growers",
          colorKey: "emerald",
          color: "#34d399",
          glow: "rgba(52, 211, 153, 0.35)",
          cx: 0.22,
          cy: 0.76,
          radius: 0.14
        },
        {
          id: "westgate",
          name: "Westgate Prep",
          subtitle: "Insular Alumni Circle",
          colorKey: "magenta",
          color: "#f472b6",
          glow: "rgba(244, 114, 182, 0.35)",
          cx: 0.78,
          cy: 0.76,
          radius: 0.14,
          resistant: true
        }
      ],
      nodes: [
        // Cedar Park
        { id: "c1", name: "Nadia", role: "Librarian", clusterId: "cedar", hobby: "Chess", hobbyIcon: "\u265E", x: 0.3, y: 0.27 },
        { id: "c2", name: "Theo", role: "Tutor", clusterId: "cedar", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.22, y: 0.18 },
        { id: "c3", name: "Rosa", role: "Youth Coach", clusterId: "cedar", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.14, y: 0.28 },
        { id: "c4", name: "Eli", role: "Bookkeeper", clusterId: "cedar", hobby: "Music", hobbyIcon: "\u266A", x: 0.22, y: 0.36 },
        // Old Mill Guild (Resistant)
        { id: "g1", name: "Victor", role: "Woodworker", clusterId: "oldmill", hobby: "Chess", hobbyIcon: "\u265E", x: 0.7, y: 0.27 },
        { id: "g2", name: "Gwen", role: "Machinist", clusterId: "oldmill", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.78, y: 0.18 },
        { id: "g3", name: "Arthur", role: "Blacksmith", clusterId: "oldmill", hobby: "Music", hobbyIcon: "\u266A", x: 0.86, y: 0.28 },
        { id: "g4", name: "Mina", role: "Jeweler", clusterId: "oldmill", hobby: "Robotics", hobbyIcon: "\u2699", x: 0.78, y: 0.36 },
        // Suncrest Co-op
        { id: "u1", name: "Camila", role: "Botanist", clusterId: "suncrest", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.3, y: 0.75 },
        { id: "u2", name: "Liam", role: "Chef", clusterId: "suncrest", hobby: "Music", hobbyIcon: "\u266A", x: 0.22, y: 0.67 },
        { id: "u3", name: "Yuki", role: "Hydroponics", clusterId: "suncrest", hobby: "Robotics", hobbyIcon: "\u2699", x: 0.14, y: 0.77 },
        { id: "u4", name: "Dante", role: "Market Lead", clusterId: "suncrest", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.22, y: 0.85 },
        // Westgate Prep (Resistant)
        { id: "w1", name: "Claire", role: "Debate Capt.", clusterId: "westgate", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.7, y: 0.75 },
        { id: "w2", name: "Julian", role: "Robotics Cap", clusterId: "westgate", hobby: "Robotics", hobbyIcon: "\u2699", x: 0.78, y: 0.67 },
        { id: "w3", name: "Sienna", role: "Science Fair", clusterId: "westgate", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.86, y: 0.77 },
        { id: "w4", name: "Noah", role: "Mentor", clusterId: "westgate", hobby: "Sketching", hobbyIcon: "\u270E", x: 0.78, y: 0.85 }
      ],
      strongEdges: [
        { from: "c1", to: "c2", clusterId: "cedar" },
        { from: "c1", to: "c3", clusterId: "cedar" },
        { from: "c1", to: "c4", clusterId: "cedar" },
        { from: "c2", to: "c3", clusterId: "cedar" },
        { from: "c3", to: "c4", clusterId: "cedar" },
        { from: "g1", to: "g2", clusterId: "oldmill" },
        { from: "g1", to: "g3", clusterId: "oldmill" },
        { from: "g1", to: "g4", clusterId: "oldmill" },
        { from: "g2", to: "g3", clusterId: "oldmill" },
        { from: "g3", to: "g4", clusterId: "oldmill" },
        { from: "u1", to: "u2", clusterId: "suncrest" },
        { from: "u1", to: "u3", clusterId: "suncrest" },
        { from: "u1", to: "u4", clusterId: "suncrest" },
        { from: "u2", to: "u3", clusterId: "suncrest" },
        { from: "u3", to: "u4", clusterId: "suncrest" },
        { from: "w1", to: "w2", clusterId: "westgate" },
        { from: "w1", to: "w3", clusterId: "westgate" },
        { from: "w1", to: "w4", clusterId: "westgate" },
        { from: "w2", to: "w3", clusterId: "westgate" },
        { from: "w3", to: "w4", clusterId: "westgate" }
      ],
      opportunities: [
        {
          id: "opp_craft",
          label: "Guild Apprenticeships",
          shortLabel: "Craft",
          color: "#fbbf24",
          glow: "rgba(251, 191, 36, 0.8)",
          sourceNodeId: "g3"
        },
        {
          id: "opp_ag",
          label: "Urban Farm Grants",
          shortLabel: "Farm",
          color: "#34d399",
          glow: "rgba(52, 211, 153, 0.8)",
          sourceNodeId: "u3"
        },
        {
          id: "opp_stem",
          label: "STEM Scholarships",
          shortLabel: "STEM",
          color: "#f472b6",
          glow: "rgba(244, 114, 182, 0.8)",
          sourceNodeId: "w3"
        }
      ]
    },
    // =========================================================================
    // LEVEL 4: METRO GRID (5 Clusters + All Real-World Tools)
    // =========================================================================
    {
      id: 4,
      slug: "metro-grid",
      name: "Metro Grid",
      districtTag: "District 4 \xB7 Full Town",
      briefing: "Connect all five districts of Metro Grid! Combine Warm Introductions, a Community Bulletin hub, and an Informational Interview to unite the entire town.",
      bridgeBudget: 5,
      targetDistance: 2.8,
      targetReach: 100,
      unlockedTools: ["wire", "warm_intro", "bulletin", "interview"],
      bulletinCharges: 1,
      interviewCharges: 1,
      introConcept: "civic_tools",
      clusters: [
        {
          id: "civic",
          name: "Civic Core",
          subtitle: "Library & Town Hall",
          colorKey: "cyan",
          color: "#38bdf8",
          glow: "rgba(56, 189, 248, 0.35)",
          cx: 0.5,
          cy: 0.52,
          radius: 0.13
        },
        {
          id: "eastside",
          name: "Eastside Makers",
          subtitle: "Hardware & 3D Print",
          colorKey: "amber",
          color: "#fbbf24",
          glow: "rgba(251, 191, 36, 0.35)",
          cx: 0.82,
          cy: 0.28,
          radius: 0.13,
          resistant: true
        },
        {
          id: "northbay",
          name: "Northbay Bio",
          subtitle: "Marine & Climate Lab",
          colorKey: "emerald",
          color: "#34d399",
          glow: "rgba(52, 211, 153, 0.35)",
          cx: 0.18,
          cy: 0.28,
          radius: 0.13,
          resistant: true
        },
        {
          id: "southport",
          name: "Southport Transit",
          subtitle: "Logistics & EV Fleet",
          colorKey: "violet",
          color: "#a78bfa",
          glow: "rgba(167, 139, 250, 0.35)",
          cx: 0.18,
          cy: 0.76,
          radius: 0.13
        },
        {
          id: "uptown",
          name: "Uptown Studios",
          subtitle: "Game Dev & Music",
          colorKey: "magenta",
          color: "#f472b6",
          glow: "rgba(244, 114, 182, 0.35)",
          cx: 0.82,
          cy: 0.76,
          radius: 0.13,
          resistant: true
        }
      ],
      nodes: [
        // Civic Core (center)
        { id: "v1", name: "Avery", role: "Town Planner", clusterId: "civic", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.44, y: 0.46 },
        { id: "v2", name: "Jordan", role: "Archivist", clusterId: "civic", hobby: "Chess", hobbyIcon: "\u265E", x: 0.56, y: 0.46 },
        { id: "v3", name: "Mei", role: "Youth Coord.", clusterId: "civic", hobby: "Music", hobbyIcon: "\u266A", x: 0.56, y: 0.58 },
        { id: "v4", name: "Omar", role: "Transit Rep", clusterId: "civic", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.44, y: 0.58 },
        // Northbay Bio (top-left, Resistant)
        { id: "n1", name: "Dr. Patel", role: "Ecologist", clusterId: "northbay", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.24, y: 0.31 },
        { id: "n2", name: "Tessa", role: "Diver", clusterId: "northbay", hobby: "Sketching", hobbyIcon: "\u270E", x: 0.13, y: 0.22 },
        { id: "n3", name: "Hugo", role: "Data Analyst", clusterId: "northbay", hobby: "Robotics", hobbyIcon: "\u2699", x: 0.22, y: 0.18 },
        { id: "n4", name: "Lila", role: "Lab Intern", clusterId: "northbay", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.13, y: 0.34 },
        // Eastside Makers (top-right, Resistant)
        { id: "e1", name: "Kenji", role: "CNC Lead", clusterId: "eastside", hobby: "Chess", hobbyIcon: "\u265E", x: 0.76, y: 0.31 },
        { id: "e2", name: "Bria", role: "PCB Designer", clusterId: "eastside", hobby: "Robotics", hobbyIcon: "\u2699", x: 0.87, y: 0.22 },
        { id: "e3", name: "Felix", role: "Fabricator", clusterId: "eastside", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.78, y: 0.18 },
        { id: "e4", name: "Zara", role: "3D Modeler", clusterId: "eastside", hobby: "Sketching", hobbyIcon: "\u270E", x: 0.87, y: 0.34 },
        // Southport Transit (bottom-left)
        { id: "p1", name: "Diego", role: "EV Mechanic", clusterId: "southport", hobby: "Running", hobbyIcon: "\u{1F3C3}", x: 0.24, y: 0.72 },
        { id: "p2", name: "Grace", role: "Dispatcher", clusterId: "southport", hobby: "Gardening", hobbyIcon: "\u{1F33F}", x: 0.13, y: 0.69 },
        { id: "p3", name: "Malik", role: "Drone Pilot", clusterId: "southport", hobby: "Robotics", hobbyIcon: "\u2699", x: 0.13, y: 0.83 },
        { id: "p4", name: "Ivy", role: "Route Analyst", clusterId: "southport", hobby: "Music", hobbyIcon: "\u266A", x: 0.24, y: 0.84 },
        // Uptown Studios (bottom-right, Resistant)
        { id: "t1", name: "Skylar", role: "Composer", clusterId: "uptown", hobby: "Music", hobbyIcon: "\u266A", x: 0.76, y: 0.72 },
        { id: "t2", name: "Rohan", role: "Game Artist", clusterId: "uptown", hobby: "Sketching", hobbyIcon: "\u270E", x: 0.87, y: 0.69 },
        { id: "t3", name: "Freya", role: "Voice Actor", clusterId: "uptown", hobby: "Cycling", hobbyIcon: "\u{1F6B2}", x: 0.87, y: 0.83 },
        { id: "t4", name: "Caleb", role: "Audio Eng.", clusterId: "uptown", hobby: "Chess", hobbyIcon: "\u265E", x: 0.76, y: 0.84 }
      ],
      strongEdges: [
        // Civic
        { from: "v1", to: "v2", clusterId: "civic" },
        { from: "v2", to: "v3", clusterId: "civic" },
        { from: "v3", to: "v4", clusterId: "civic" },
        { from: "v4", to: "v1", clusterId: "civic" },
        { from: "v1", to: "v3", clusterId: "civic" },
        // Northbay
        { from: "n1", to: "n2", clusterId: "northbay" },
        { from: "n1", to: "n3", clusterId: "northbay" },
        { from: "n1", to: "n4", clusterId: "northbay" },
        { from: "n2", to: "n3", clusterId: "northbay" },
        { from: "n2", to: "n4", clusterId: "northbay" },
        // Eastside
        { from: "e1", to: "e2", clusterId: "eastside" },
        { from: "e1", to: "e3", clusterId: "eastside" },
        { from: "e1", to: "e4", clusterId: "eastside" },
        { from: "e2", to: "e3", clusterId: "eastside" },
        { from: "e2", to: "e4", clusterId: "eastside" },
        // Southport
        { from: "p1", to: "p2", clusterId: "southport" },
        { from: "p1", to: "p3", clusterId: "southport" },
        { from: "p1", to: "p4", clusterId: "southport" },
        { from: "p2", to: "p3", clusterId: "southport" },
        { from: "p3", to: "p4", clusterId: "southport" },
        // Uptown
        { from: "t1", to: "t2", clusterId: "uptown" },
        { from: "t1", to: "t3", clusterId: "uptown" },
        { from: "t1", to: "t4", clusterId: "uptown" },
        { from: "t2", to: "t3", clusterId: "uptown" },
        { from: "t3", to: "t4", clusterId: "uptown" }
      ],
      opportunities: [
        {
          id: "opp_bio",
          label: "Climate Lab Interns",
          shortLabel: "Climate",
          color: "#34d399",
          glow: "rgba(52, 211, 153, 0.8)",
          sourceNodeId: "n2"
        },
        {
          id: "opp_maker",
          label: "Makerspace Grants",
          shortLabel: "Makers",
          color: "#fbbf24",
          glow: "rgba(251, 191, 36, 0.8)",
          sourceNodeId: "e2"
        },
        {
          id: "opp_ev",
          label: "EV Tech Training",
          shortLabel: "Transit",
          color: "#a78bfa",
          glow: "rgba(167, 139, 250, 0.8)",
          sourceNodeId: "p3"
        },
        {
          id: "opp_studio",
          label: "Indie Studio Mentors",
          shortLabel: "Studios",
          color: "#f472b6",
          glow: "rgba(244, 114, 182, 0.8)",
          sourceNodeId: "t2"
        }
      ]
    }
  ];

  // src/renderer.ts
  var GraphRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    playRect = { x: 40, y: 90, w: 1200, h: 540 };
    motes = [];
    nodeScreenPos = /* @__PURE__ */ new Map();
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      for (let i = 0; i < 38; i++) {
        const s1 = Math.sin(i * 12.9898) * 43758.5453;
        const s2 = Math.sin(i * 78.233) * 43758.5453;
        this.motes.push({
          x: s1 - Math.floor(s1),
          y: s2 - Math.floor(s2),
          r: 1.2 + i % 4 * 0.75,
          vx: (i % 2 === 0 ? 1 : -1) * (4e-3 + i % 5 * 15e-4),
          vy: -3e-3 - i % 3 * 2e-3,
          alpha: 0.12 + i % 5 * 0.05
        });
      }
    }
    resize(width, height, topInset, bottomInset) {
      this.width = Math.max(320, width);
      this.height = Math.max(320, height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      const padX = Math.max(22, Math.min(64, this.width * 0.05));
      const safeTop = Math.max(68, topInset + 18);
      const safeBottom = Math.max(68, bottomInset + 18);
      this.playRect = {
        x: padX,
        y: safeTop,
        w: Math.max(240, this.width - padX * 2),
        h: Math.max(200, this.height - safeTop - safeBottom)
      };
    }
    getNodeRadius() {
      const minDim = Math.min(this.playRect.w, this.playRect.h);
      return Math.max(13, Math.min(20, minDim * 0.033));
    }
    getHitRadius(isTouch) {
      return Math.max(this.getNodeRadius() + (isTouch ? 18 : 10), isTouch ? 28 : 22);
    }
    projectPoint(nx, ny) {
      return {
        x: this.playRect.x + nx * this.playRect.w,
        y: this.playRect.y + ny * this.playRect.h
      };
    }
    getNodePosition(node) {
      const cached = this.nodeScreenPos.get(node.id);
      if (cached) return cached;
      return this.projectPoint(node.x, node.y);
    }
    hitTestNode(px, py, level, isTouch) {
      const hitR = this.getHitRadius(isTouch);
      let best = null;
      let bestDistSq = hitR * hitR;
      for (const node of level.nodes) {
        const pos = this.getNodePosition(node);
        const dx = px - pos.x;
        const dy = py - pos.y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestDistSq) {
          bestDistSq = d2;
          best = node;
        }
      }
      return best;
    }
    hitTestBridge(px, py, bridges, isTouch) {
      const threshold = isTouch ? 20 : 13;
      let best = null;
      let bestDist = threshold;
      for (const b of bridges) {
        const p1 = this.nodeScreenPos.get(b.from);
        const p2 = this.nodeScreenPos.get(b.to);
        if (!p1 || !p2) continue;
        const ctrl = this.getBridgeControlPoint(p1, p2);
        for (let i = 1; i <= 15; i++) {
          const t = i / 16;
          const bx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
          const by = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
          const d = Math.hypot(px - bx, py - by);
          if (d < bestDist) {
            bestDist = d;
            best = b;
          }
        }
      }
      return best;
    }
    getBridgeControlPoint(p1, p2) {
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 1;
      const curveOffset = Math.min(46, dist * 0.14);
      const nx = -dy / dist;
      const ny = dx / dist;
      const sign = ny < 0 ? 1 : -1;
      return {
        x: mx + nx * curveOffset * sign,
        y: my + ny * curveOffset * sign
      };
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.nodeScreenPos.clear();
      for (let i = 0; i < state.level.nodes.length; i++) {
        const node = state.level.nodes[i];
        const base = this.projectPoint(node.x, node.y);
        const floatX = Math.sin(state.time * 0.85 + i * 1.7) * 2.2;
        const floatY = Math.cos(state.time * 0.72 + i * 2.1) * 2.2;
        this.nodeScreenPos.set(node.id, { x: base.x + floatX, y: base.y + floatY });
      }
      this.drawBackdrop(ctx, state.time);
      this.drawClusters(ctx, state);
      this.drawStrongEdges(ctx, state);
      this.drawEchoRings(ctx, state.echoRings);
      this.drawBridges(ctx, state);
      this.drawDragOrSelectPreview(ctx, state);
      this.drawCascadePackets(ctx, state);
      this.drawNodes(ctx, state);
      ctx.restore();
    }
    drawBackdrop(ctx, time) {
      const bg = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        20,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.78
      );
      bg.addColorStop(0, "#0f1d38");
      bg.addColorStop(0.55, "#091225");
      bg.addColorStop(1, "#050a16");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);
      const gridSpacing = 44;
      ctx.fillStyle = "rgba(148, 185, 255, 0.085)";
      for (let x = gridSpacing * 0.5; x < this.width; x += gridSpacing) {
        for (let y = gridSpacing * 0.5; y < this.height; y += gridSpacing) {
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.045)";
      ctx.lineWidth = 1;
      const cx = this.playRect.x + this.playRect.w * 0.5;
      const cy = this.playRect.y + this.playRect.h * 0.5;
      const maxR = Math.min(this.playRect.w, this.playRect.h) * 0.55;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR / 3 * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      for (const m of this.motes) {
        const mx = ((m.x + time * m.vx) % 1 + 1) % 1;
        const my = ((m.y + time * m.vy) % 1 + 1) % 1;
        ctx.beginPath();
        ctx.arc(mx * this.width, my * this.height, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(125, 211, 252, ${m.alpha})`;
        ctx.fill();
      }
    }
    drawClusters(ctx, state) {
      const minPlay = Math.min(this.playRect.w, this.playRect.h);
      const isCompact = this.width < 680;
      for (const cluster of state.level.clusters) {
        const center = this.projectPoint(cluster.cx, cluster.cy);
        let maxNodeDist = minPlay * cluster.radius * 0.72;
        let minNodeY = center.y;
        for (const n of state.level.nodes) {
          if (n.clusterId !== cluster.id) continue;
          const pos = this.getNodePosition(n);
          const d = Math.hypot(pos.x - center.x, pos.y - center.y);
          if (d > maxNodeDist) maxNodeDist = d;
          if (pos.y < minNodeY) minNodeY = pos.y;
        }
        const haloR = maxNodeDist + this.getNodeRadius() + (isCompact ? 20 : 28);
        const grad = ctx.createRadialGradient(
          center.x,
          center.y,
          haloR * 0.1,
          center.x,
          center.y,
          haloR * 1.18
        );
        grad.addColorStop(0, cluster.glow);
        grad.addColorStop(0.68, cluster.glow.replace("0.35", "0.11"));
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(center.x, center.y, haloR * 1.18, 0, Math.PI * 2);
        ctx.fill();
        const isResistant = Boolean(cluster.resistant) && !state.clearedClusters.has(cluster.id);
        const flash = state.resistanceFlashes.find((f) => f.clusterId === cluster.id);
        const flashStrength = flash ? flash.timer / flash.maxTimer : 0;
        ctx.save();
        if (isResistant) {
          const pulse = 0.65 + Math.sin(state.time * 3.4) * 0.25;
          ctx.translate(center.x, center.y);
          ctx.rotate(state.time * 0.18);
          ctx.strokeStyle = flashStrength > 0 ? `rgba(255, 92, 138, ${0.7 + flashStrength * 0.3})` : `rgba(244, 114, 182, ${pulse})`;
          ctx.lineWidth = flashStrength > 0 ? 3.5 : 2.2;
          ctx.setLineDash([10, 7]);
          ctx.shadowColor = "#f43f5e";
          ctx.shadowBlur = flashStrength > 0 ? 22 : 12;
          ctx.beginPath();
          ctx.arc(0, 0, haloR + (flashStrength > 0 ? Math.sin(flashStrength * 28) * 3 : 0), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.strokeStyle = cluster.color;
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(center.x, center.y, haloR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        const labelY = Math.max(this.playRect.y + 8, minNodeY - this.getNodeRadius() - (isCompact ? 22 : 28));
        this.drawClusterHeader(ctx, cluster, center.x, labelY, isResistant, isCompact);
      }
    }
    drawClusterHeader(ctx, cluster, cx, y, isResistant, isCompact) {
      ctx.save();
      const fontSize = isCompact ? 11 : 13;
      ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
      const text = isResistant ? `\u{1F6E1} ${cluster.name.toUpperCase()}` : cluster.name.toUpperCase();
      const metrics = ctx.measureText(text);
      const padX = isCompact ? 8 : 11;
      const pillW = metrics.width + padX * 2;
      const pillH = isCompact ? 20 : 24;
      const x = Math.max(12, Math.min(this.width - pillW - 12, cx - pillW * 0.5));
      ctx.fillStyle = "rgba(7, 14, 28, 0.84)";
      ctx.strokeStyle = isResistant ? "rgba(244, 114, 182, 0.8)" : cluster.color;
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, x, y - pillH * 0.5, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isResistant ? "#fda4af" : "#f1f5f9";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x + pillW * 0.5, y + 0.5);
      ctx.restore();
    }
    drawStrongEdges(ctx, state) {
      const clusterMap = new Map(state.level.clusters.map((c) => [c.id, c]));
      for (const edge of state.level.strongEdges) {
        const p1 = this.nodeScreenPos.get(edge.from);
        const p2 = this.nodeScreenPos.get(edge.to);
        if (!p1 || !p2) continue;
        const cluster = clusterMap.get(edge.clusterId);
        const color = cluster?.color ?? "#38bdf8";
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      }
      for (const opp of state.level.opportunities) {
        const srcNode = state.level.nodes.find((n) => n.id === opp.sourceNodeId);
        if (!srcNode) continue;
        const escaped = state.level.nodes.some(
          (n) => n.clusterId !== srcNode.clusterId && state.metrics.nodeOpportunities.get(n.id)?.has(opp.id)
        );
        if (escaped) continue;
        const clusterEdges = state.level.strongEdges.filter(
          (e) => e.clusterId === srcNode.clusterId
        );
        for (let i = 0; i < Math.min(3, clusterEdges.length); i++) {
          const e = clusterEdges[i];
          const p1 = this.nodeScreenPos.get(e.from);
          const p2 = this.nodeScreenPos.get(e.to);
          if (!p1 || !p2) continue;
          const t = (state.time * 0.65 + i * 0.33) % 1;
          const px = p1.x + (p2.x - p1.x) * t;
          const py = p1.y + (p2.y - p1.y) * t;
          ctx.save();
          ctx.fillStyle = opp.color;
          ctx.shadowColor = opp.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    drawEchoRings(ctx, rings) {
      for (const ring of rings) {
        if (ring.alpha <= 0.01) continue;
        ctx.save();
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = ring.alpha;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    drawBridges(ctx, state) {
      for (const b of state.bridges) {
        const p1 = this.nodeScreenPos.get(b.from);
        const p2 = this.nodeScreenPos.get(b.to);
        if (!p1 || !p2) continue;
        const ctrl = this.getBridgeControlPoint(p1, p2);
        const isHovered = state.hoveredBridgeId === b.id;
        const primaryColor = b.isWarmIntro ? "#fbbf24" : "#e0f2fe";
        const glowColor = b.isWarmIntro ? "#f59e0b" : "#38bdf8";
        ctx.save();
        ctx.strokeStyle = isHovered ? "#fb7185" : glowColor;
        ctx.globalAlpha = isHovered ? 0.55 : 0.32;
        ctx.lineWidth = isHovered ? 10 : 8;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
        ctx.stroke();
        ctx.globalAlpha = 0.96;
        ctx.strokeStyle = isHovered ? "#fda4af" : primaryColor;
        ctx.lineWidth = isHovered ? 3.4 : 2.8;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -state.time * 28;
        ctx.shadowColor = isHovered ? "#fb7185" : glowColor;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const t = (state.time * 0.45 + b.createdAt * 0.13) % 1;
        const sx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
        const sy = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        const mt = 0.5;
        const mx = (1 - mt) * (1 - mt) * p1.x + 2 * (1 - mt) * mt * ctrl.x + mt * mt * p2.x;
        const my = (1 - mt) * (1 - mt) * p1.y + 2 * (1 - mt) * mt * ctrl.y + mt * mt * p2.y;
        if (isHovered) {
          ctx.fillStyle = "rgba(136, 19, 55, 0.92)";
          ctx.strokeStyle = "#fda4af";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(mx, my, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.font = '700 13px "Varela Round", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("\xD7", mx, my + 0.5);
        } else if (b.isWarmIntro) {
          ctx.fillStyle = "rgba(120, 53, 15, 0.92)";
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(mx, my, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fef08a";
          ctx.font = "700 11px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("\u2605", mx, my + 0.5);
        }
        ctx.restore();
      }
    }
    drawDragOrSelectPreview(ctx, state) {
      const sourceId = state.draggingFromNodeId ?? state.selectedNodeId;
      if (!sourceId || state.activeTool === "bulletin" || state.activeTool === "interview") return;
      const sourceNode = state.level.nodes.find((n) => n.id === sourceId);
      const p1 = this.nodeScreenPos.get(sourceId);
      if (!sourceNode || !p1) return;
      let targetPos = { x: state.pointerX, y: state.pointerY };
      let targetNode = null;
      if (state.hoveredNodeId && state.hoveredNodeId !== sourceId) {
        targetNode = state.level.nodes.find((n) => n.id === state.hoveredNodeId) ?? null;
        const hp = this.nodeScreenPos.get(state.hoveredNodeId);
        if (hp) targetPos = hp;
      }
      if (!state.draggingFromNodeId && !targetNode) return;
      let strokeColor = "#7dd3fc";
      if (targetNode) {
        if (targetNode.clusterId === sourceNode.clusterId) {
          strokeColor = "#fb7185";
        } else if (state.level.unlockedTools.includes("warm_intro") && targetNode.hobby === sourceNode.hobby) {
          strokeColor = "#fbbf24";
        } else {
          const tc = state.level.clusters.find((c) => c.id === targetNode.clusterId);
          const sc = state.level.clusters.find((c) => c.id === sourceNode.clusterId);
          const blocked = tc?.resistant && !state.clearedClusters.has(tc.id) && !state.interviewedNodes.has(targetNode.id) || sc?.resistant && !state.clearedClusters.has(sc.id) && !state.interviewedNodes.has(sourceNode.id);
          strokeColor = blocked ? "#fb7185" : "#38bdf8";
        }
      }
      const ctrl = this.getBridgeControlPoint(p1, targetPos);
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -state.time * 32;
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, targetPos.x, targetPos.y);
      ctx.stroke();
      ctx.restore();
    }
    drawCascadePackets(ctx, state) {
      for (const pkt of state.cascadePackets) {
        if (pkt.delay > 0 || pkt.progress <= 0 || pkt.progress >= 1) continue;
        const p1 = this.nodeScreenPos.get(pkt.fromNodeId);
        const p2 = this.nodeScreenPos.get(pkt.toNodeId);
        if (!p1 || !p2) continue;
        let x;
        let y;
        if (pkt.isBridge) {
          const ctrl = this.getBridgeControlPoint(p1, p2);
          const t = pkt.progress;
          x = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
          y = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
        } else {
          x = p1.x + (p2.x - p1.x) * pkt.progress;
          y = p1.y + (p2.y - p1.y) * pkt.progress;
        }
        ctx.save();
        ctx.fillStyle = pkt.color;
        ctx.shadowColor = pkt.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(x, y, pkt.isBridge ? 6 : 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, pkt.isBridge ? 2.6 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    drawNodes(ctx, state) {
      const r = this.getNodeRadius();
      const isCompact = this.width < 680;
      const clusterMap = new Map(state.level.clusters.map((c) => [c.id, c]));
      const oppMap = new Map(state.level.opportunities.map((o) => [o.id, o]));
      const sourceNodeToOpp = new Map(state.level.opportunities.map((o) => [o.sourceNodeId, o]));
      const activeSourceId = state.draggingFromNodeId ?? state.selectedNodeId;
      const activeSourceNode = activeSourceId ? state.level.nodes.find((n) => n.id === activeSourceId) ?? null : null;
      const showHobbies = state.activeTool === "warm_intro" || state.level.unlockedTools.includes("warm_intro");
      for (const node of state.level.nodes) {
        const pos = this.getNodePosition(node);
        const cluster = clusterMap.get(node.clusterId);
        const isSelected = state.selectedNodeId === node.id || state.draggingFromNodeId === node.id;
        const isHovered = state.hoveredNodeId === node.id;
        const isTutorialTarget = state.tutorialHighlightIds.includes(node.id);
        const isBulletin = state.bulletinNodeIds.has(node.id);
        const isInterviewed = state.interviewedNodes.has(node.id);
        const sourceOpp = sourceNodeToOpp.get(node.id);
        const isWarmMatch = Boolean(activeSourceNode) && activeSourceNode.id !== node.id && activeSourceNode.clusterId !== node.clusterId && activeSourceNode.hobby === node.hobby && state.level.unlockedTools.includes("warm_intro");
        ctx.save();
        if (isTutorialTarget || isWarmMatch) {
          const pulse = 1 + Math.sin(state.time * 5) * 0.16;
          ctx.strokeStyle = isWarmMatch ? "#fbbf24" : "#ffffff";
          ctx.lineWidth = 2.4;
          ctx.shadowColor = isWarmMatch ? "#fbbf24" : "#38bdf8";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, (r + 9) * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        if (isBulletin || isInterviewed) {
          ctx.strokeStyle = isBulletin ? "#a78bfa" : "#34d399";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r + 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.shadowColor = isSelected ? "#ffffff" : cluster.color;
        ctx.shadowBlur = isSelected || isHovered ? 20 : 11;
        const fillGrad = ctx.createRadialGradient(
          pos.x - r * 0.3,
          pos.y - r * 0.3,
          2,
          pos.x,
          pos.y,
          r
        );
        fillGrad.addColorStop(0, "#1e293b");
        fillGrad.addColorStop(1, "#0b1325");
        ctx.fillStyle = fillGrad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isHovered || isSelected ? r + 2 : r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isSelected ? "#ffffff" : cluster.color;
        ctx.lineWidth = isSelected ? 3.2 : isHovered ? 2.8 : 2.1;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (isBulletin) {
          ctx.fillStyle = "#ddd6fe";
          ctx.font = `700 ${Math.round(r * 0.95)}px sans-serif`;
          ctx.fillText("\u2691", pos.x, pos.y + 0.5);
        } else if (sourceOpp) {
          ctx.fillStyle = sourceOpp.color;
          ctx.font = `700 ${Math.round(r * 0.95)}px sans-serif`;
          ctx.fillText("\u2726", pos.x, pos.y + 0.5);
        } else if (showHobbies) {
          ctx.fillStyle = isWarmMatch ? "#fef08a" : "#e2e8f0";
          ctx.font = `${Math.round(r * 0.85)}px sans-serif`;
          ctx.fillText(node.hobbyIcon, pos.x, pos.y + 0.5);
        } else {
          ctx.fillStyle = cluster.color;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
        const reachedOpps = state.metrics.nodeOpportunities.get(node.id);
        if (reachedOpps && reachedOpps.size > 0) {
          const oppList = Array.from(reachedOpps);
          const startAngle = -Math.PI * 0.78;
          const step = 0.44;
          oppList.forEach((oppId, idx) => {
            const opp = oppMap.get(oppId);
            if (!opp) return;
            const angle = startAngle + idx * step;
            const ox = pos.x + Math.cos(angle) * (r + 3);
            const oy = pos.y + Math.sin(angle) * (r + 3);
            ctx.fillStyle = opp.color;
            ctx.strokeStyle = "#070d1c";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(ox, oy, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
        if (!state.isTitleScreen) {
          const labelFont = isCompact ? 10.5 : 11.5;
          ctx.font = `600 ${labelFont}px "Varela Round", sans-serif`;
          const label = showHobbies && (isHovered || isSelected || isWarmMatch || state.activeTool === "warm_intro") ? `${node.name} \xB7 ${node.hobby}` : node.name;
          const tw = ctx.measureText(label).width;
          const ly = pos.y + r + (isCompact ? 11 : 13);
          ctx.fillStyle = "rgba(6, 12, 24, 0.78)";
          this.roundRect(ctx, pos.x - tw * 0.5 - 5, ly - 7.5, tw + 10, 15, 6);
          ctx.fill();
          ctx.fillStyle = isWarmMatch ? "#fef08a" : isSelected || isHovered ? "#ffffff" : "#cbd5e1";
          ctx.fillText(label, pos.x, ly + 0.5);
        }
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  };

  // src/main.ts
  var SAVE_KEY = "weak_ties_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedLevels: [],
    bestDistances: {},
    unlockedConcepts: ["bonding_tie"],
    tutorialCompleted: false,
    currentLevelIndex: 0
  };
  var LEVEL_TAKEAWAYS = {
    1: "Just a couple of Weak-Tie Bridges unlocked trapped job leads in both neighborhoods and cut Information Distance in half!",
    2: "Only 3 cross-cluster bridges turned three isolated Echo Isles into a connected small-world town where every career lead reaches everyone.",
    3: "Warm Introductions via shared hobbies broke through Echo Chamber Resistance\u2014showing how common ground builds bridging trust.",
    4: "You united all five districts of Metro Grid! Combining Weak Ties, Warm Introductions, Community Bulletins, and Informational Interviews creates real bridging social capital."
  };
  var WeakTiesGame = class {
    canvas;
    renderer;
    audio;
    // Persistent state
    save = structuredClone(DEFAULT_SAVE);
    // Runtime state
    screen = "title";
    levelIndex = 0;
    bridges = [];
    initialDistance = 4.5;
    metrics;
    activeTool = "wire";
    clearedClusters = /* @__PURE__ */ new Set();
    bulletinNodeIds = /* @__PURE__ */ new Set();
    interviewedNodes = /* @__PURE__ */ new Set();
    bulletinChargesLeft = 0;
    interviewChargesLeft = 0;
    // Tutorial & modals
    tutorialStep = 0;
    // 0..2 active on Level 1, -1 inactive
    activeModal = "none";
    pendingConceptQueue = [];
    levelCompletePendingTimer = -1;
    // Pointer & interaction
    selectedNodeId = null;
    hoveredNodeId = null;
    hoveredBridgeId = null;
    draggingFromNodeId = null;
    dragMoved = false;
    pointerDownPos = { x: 0, y: 0 };
    pointerPos = { x: 0, y: 0 };
    isTouchDevice = false;
    // Animations & timers
    time = 0;
    paused = false;
    rafId = 0;
    lastFrameMs = 0;
    echoSpawnTimer = 0;
    cascadePackets = [];
    echoRings = [];
    resistanceFlashes = [];
    toastTimer = 0;
    bridgeIdSeq = 1;
    unsubscribeAutoSave = null;
    // Cached DOM refs
    elHudLayer;
    elTopHud;
    elBottomHud;
    elTitleOverlay;
    elDistrictTag;
    elDistrictName;
    elValBridges;
    elValDistance;
    elValDistanceGoal;
    elValReach;
    elValReachBar;
    elMetricDistance;
    elMetricReach;
    elGlossaryBadge;
    elBtnMute;
    elTooltip;
    elTtName;
    elTtHobby;
    elTtRole;
    elTtStatus;
    elToast;
    elTutorialBar;
    elTutorialTitle;
    elTutorialText;
    elOppLegend;
    elChargesBulletin;
    elChargesInterview;
    elConceptModal;
    elConceptBadge;
    elConceptTitle;
    elConceptSummary;
    elConceptTip;
    elGlossaryModal;
    elGlossaryList;
    elCompleteModal;
    elCompleteBadge;
    elCompleteTitle;
    elStatDistDrop;
    elStatReachFinal;
    elStatBridgesFinal;
    elCompleteTakeaway;
    elBtnNextLevel;
    constructor() {
      this.canvas = document.getElementById("graph-canvas");
      this.renderer = new GraphRenderer(this.canvas);
      this.audio = new GameAudio();
      this.isTouchDevice = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.metrics = computeGraphMetrics(LEVELS[0], [], /* @__PURE__ */ new Set());
      this.initialDistance = this.metrics.avgDistance;
      this.bindDom();
      this.bindEvents();
      this.registerWindowHandle();
    }
    async init() {
      if (document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
        }
      }
      await this.hydrateSave();
      this.loadLevel(0, true);
      this.handleResize();
      this.updateMuteIcon();
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({ [SAVE_KEY]: this.save }),
        { intervalMs: 12e3 }
      );
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    async hydrateSave() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.save = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => Number.isFinite(n)) : [],
            bestDistances: raw.bestDistances && typeof raw.bestDistances === "object" ? raw.bestDistances : {},
            unlockedConcepts: Array.isArray(raw.unlockedConcepts) ? raw.unlockedConcepts.filter((c) => c in CONCEPTS) : ["bonding_tie"],
            tutorialCompleted: Boolean(raw.tutorialCompleted),
            currentLevelIndex: Number.isFinite(raw.currentLevelIndex) && raw.currentLevelIndex >= 0 && raw.currentLevelIndex < LEVELS.length ? raw.currentLevelIndex : 0
          };
          if (!this.save.unlockedConcepts.includes("bonding_tie")) {
            this.save.unlockedConcepts.push("bonding_tie");
          }
        }
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
    }
    persistSave() {
      void saveState(SAVE_KEY, this.save);
    }
    get level() {
      return LEVELS[this.levelIndex];
    }
    bindDom() {
      const q = (id) => document.getElementById(id);
      this.elHudLayer = q("hud-layer");
      this.elTopHud = q("top-hud");
      this.elBottomHud = q("bottom-hud");
      this.elTitleOverlay = q("title-overlay");
      this.elDistrictTag = q("hud-district-tag");
      this.elDistrictName = q("hud-district-name");
      this.elValBridges = q("val-bridges");
      this.elValDistance = q("val-distance");
      this.elValDistanceGoal = q("val-distance-goal");
      this.elValReach = q("val-reach");
      this.elValReachBar = q("val-reach-bar");
      this.elMetricDistance = q("metric-distance");
      this.elMetricReach = q("metric-reach");
      this.elGlossaryBadge = q("glossary-badge");
      this.elBtnMute = q("btn-mute");
      this.elTooltip = q("node-tooltip");
      this.elTtName = q("tt-name");
      this.elTtHobby = q("tt-hobby");
      this.elTtRole = q("tt-role");
      this.elTtStatus = q("tt-status");
      this.elToast = q("toast-banner");
      this.elTutorialBar = q("tutorial-bar");
      this.elTutorialTitle = q("tutorial-title");
      this.elTutorialText = q("tutorial-text");
      this.elOppLegend = q("opportunities-legend");
      this.elChargesBulletin = q("charges-bulletin");
      this.elChargesInterview = q("charges-interview");
      this.elConceptModal = q("concept-modal");
      this.elConceptBadge = q("concept-badge");
      this.elConceptTitle = q("concept-title");
      this.elConceptSummary = q("concept-summary");
      this.elConceptTip = q("concept-tip");
      this.elGlossaryModal = q("glossary-modal");
      this.elGlossaryList = q("glossary-list");
      this.elCompleteModal = q("complete-modal");
      this.elCompleteBadge = q("complete-badge");
      this.elCompleteTitle = q("complete-title");
      this.elStatDistDrop = q("stat-distance-drop");
      this.elStatReachFinal = q("stat-reach-final");
      this.elStatBridgesFinal = q("stat-bridges-final");
      this.elCompleteTakeaway = q("complete-takeaway");
      this.elBtnNextLevel = q("btn-next-level");
    }
    bindEvents() {
      window.addEventListener("resize", this.handleResize);
      window.addEventListener("keydown", this.handleKeyDown);
      const startBtn = document.getElementById("btn-start");
      startBtn?.addEventListener("click", () => this.startGame());
      document.querySelectorAll(".district-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.level ?? 0);
          this.audio.playUiClick();
          this.loadLevel(idx, false);
        });
      });
      document.querySelectorAll(".tool-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool;
          if (!tool || btn.disabled) return;
          this.setActiveTool(tool);
        });
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.audio.playUiClick();
        this.openGlossary();
      });
      document.getElementById("btn-glossary-close")?.addEventListener("click", () => {
        this.audio.playUiClick();
        this.closeModals();
      });
      document.getElementById("btn-reset")?.addEventListener("click", () => {
        this.audio.playBridgeUnwire();
        this.loadLevel(this.levelIndex, false);
        this.showToast("District reset. Try a new bridge layout!", "info");
      });
      this.elBtnMute.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.toggleMute();
        this.updateMuteIcon();
      });
      document.getElementById("btn-skip-tutorial")?.addEventListener("click", () => {
        this.audio.playUiClick();
        this.tutorialStep = -1;
        this.save.tutorialCompleted = true;
        this.persistSave();
        this.updateTutorialUi();
      });
      document.getElementById("btn-concept-ok")?.addEventListener("click", () => {
        this.audio.playUiClick();
        this.dismissConceptModal();
      });
      document.getElementById("btn-replay-level")?.addEventListener("click", () => {
        this.audio.playUiClick();
        this.closeModals();
        this.loadLevel(this.levelIndex, false);
      });
      this.elBtnNextLevel.addEventListener("click", () => {
        this.audio.playUiClick();
        this.closeModals();
        if (this.levelIndex + 1 < LEVELS.length) {
          this.loadLevel(this.levelIndex + 1, false);
        } else {
          this.loadLevel(0, false);
        }
      });
      this.canvas.addEventListener("pointerdown", this.handlePointerDown);
      window.addEventListener("pointermove", this.handlePointerMove);
      window.addEventListener("pointerup", this.handlePointerUp);
      this.canvas.addEventListener("pointerleave", () => {
        if (!this.draggingFromNodeId) {
          this.hoveredNodeId = null;
          this.hoveredBridgeId = null;
          this.hideTooltip();
        }
      });
    }
    handleResize = () => {
      const topH = this.screen === "title" ? 76 : Math.max(70, this.elTopHud.getBoundingClientRect().height + 16);
      const botH = this.screen === "title" ? 76 : Math.max(74, this.elBottomHud.getBoundingClientRect().height + 18);
      this.renderer.resize(window.innerWidth, window.innerHeight, topH, botH);
    };
    handleKeyDown = (e) => {
      if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.activeModal === "concept" && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
        e.preventDefault();
        this.dismissConceptModal();
        return;
      }
      if (this.activeModal === "glossary" && e.key === "Escape") {
        e.preventDefault();
        this.closeModals();
        return;
      }
      if (this.activeModal === "complete" && e.key === "Enter") {
        e.preventDefault();
        this.elBtnNextLevel.click();
        return;
      }
      if (e.key === "Escape") {
        this.selectedNodeId = null;
        this.draggingFromNodeId = null;
      } else if (e.key === "r" || e.key === "R") {
        if (this.screen === "playing" && this.activeModal === "none") {
          this.loadLevel(this.levelIndex, false);
        }
      } else if (e.key === "m" || e.key === "M") {
        this.audio.toggleMute();
        this.updateMuteIcon();
      }
    };
    startGame() {
      if (this.screen !== "title") return;
      void this.audio.initAndUnlock();
      this.audio.playSelect();
      this.screen = "playing";
      this.elTitleOverlay.classList.add("hidden");
      this.elHudLayer.classList.remove("hidden");
      this.loadLevel(0, false);
      requestAnimationFrame(() => this.handleResize());
    }
    loadLevel(index, silent = false) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.levelIndex = clamped;
      this.bridges = [];
      this.clearedClusters.clear();
      this.bulletinNodeIds.clear();
      this.interviewedNodes.clear();
      this.bulletinChargesLeft = this.level.bulletinCharges;
      this.interviewChargesLeft = this.level.interviewCharges;
      this.selectedNodeId = null;
      this.draggingFromNodeId = null;
      this.hoveredNodeId = null;
      this.hoveredBridgeId = null;
      this.cascadePackets = [];
      this.echoRings = [];
      this.resistanceFlashes = [];
      this.levelCompletePendingTimer = -1;
      this.toastTimer = 0;
      this.elToast.classList.add("hidden");
      this.activeTool = "wire";
      const baseMetrics = computeGraphMetrics(this.level, [], this.bulletinNodeIds);
      this.initialDistance = baseMetrics.avgDistance;
      this.metrics = baseMetrics;
      if (this.screen !== "title") {
        this.screen = "playing";
      }
      this.closeModals();
      this.hideTooltip();
      if (this.levelIndex === 0 && !this.save.tutorialCompleted && !silent) {
        this.tutorialStep = 0;
      } else {
        this.tutorialStep = -1;
      }
      this.updateHud();
      this.updateToolsUi();
      this.updateTutorialUi();
      this.renderOpportunityLegend();
      if (!silent && this.screen === "playing") {
        if (this.levelIndex > 0 && this.level.introConcept) {
          this.unlockConcept(this.level.introConcept, true);
        }
        requestAnimationFrame(() => this.handleResize());
      }
    }
    setActiveTool(tool) {
      this.activeTool = tool;
      this.selectedNodeId = null;
      this.draggingFromNodeId = null;
      this.audio.playUiClick();
      this.updateToolsUi();
      if (tool === "warm_intro") {
        this.unlockConcept("warm_intro", true);
        this.showToast("Warm Intro active: connect two people who share a hobby!", "gold");
      } else if (tool === "bulletin") {
        this.showToast("Click any person to place a Community Bulletin Hub!", "info");
      } else if (tool === "interview") {
        this.showToast("Click a person in a resistant clique for an Informational Interview!", "emerald");
      }
    }
    handlePointerDown = (e) => {
      if (this.screen !== "playing" || this.activeModal !== "none") return;
      if (e.pointerType === "touch") {
        this.isTouchDevice = true;
      }
      void this.audio.initAndUnlock();
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      this.pointerPos = { x: px, y: py };
      this.pointerDownPos = { x: px, y: py };
      this.dragMoved = false;
      const hitNode = this.renderer.hitTestNode(px, py, this.level, this.isTouchDevice);
      if (hitNode) {
        if (this.activeTool === "bulletin") {
          this.applyBulletinTool(hitNode);
          return;
        }
        if (this.activeTool === "interview") {
          this.applyInterviewTool(hitNode);
          return;
        }
        this.draggingFromNodeId = hitNode.id;
        this.audio.playSelect();
        return;
      }
      const hitBridge = this.renderer.hitTestBridge(px, py, this.bridges, this.isTouchDevice);
      if (hitBridge) {
        this.unwireBridge(hitBridge.id);
        return;
      }
      this.selectedNodeId = null;
      this.hideTooltip();
    };
    handlePointerMove = (e) => {
      if (this.screen !== "playing" || this.activeModal !== "none") return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      this.pointerPos = { x: px, y: py };
      if (this.draggingFromNodeId) {
        const dist = Math.hypot(px - this.pointerDownPos.x, py - this.pointerDownPos.y);
        if (dist > 10) {
          this.dragMoved = true;
        }
      }
      const hitNode = this.renderer.hitTestNode(px, py, this.level, this.isTouchDevice);
      if (hitNode) {
        if (this.hoveredNodeId !== hitNode.id) {
          this.hoveredNodeId = hitNode.id;
          this.hoveredBridgeId = null;
          this.audio.playHover();
        }
        this.showTooltip(hitNode, e.clientX, e.clientY);
        this.canvas.style.cursor = "pointer";
        return;
      }
      this.hoveredNodeId = null;
      this.hideTooltip();
      if (!this.draggingFromNodeId) {
        const hitBridge = this.renderer.hitTestBridge(px, py, this.bridges, this.isTouchDevice);
        this.hoveredBridgeId = hitBridge ? hitBridge.id : null;
        this.canvas.style.cursor = hitBridge ? "pointer" : "crosshair";
      }
    };
    handlePointerUp = (e) => {
      if (!this.draggingFromNodeId) return;
      const fromId = this.draggingFromNodeId;
      this.draggingFromNodeId = null;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const targetNode = this.renderer.hitTestNode(px, py, this.level, this.isTouchDevice);
      if (this.dragMoved) {
        if (targetNode && targetNode.id !== fromId) {
          this.tryWireBridge(fromId, targetNode.id);
          this.selectedNodeId = null;
        }
      } else {
        if (this.selectedNodeId && this.selectedNodeId !== fromId) {
          const wired = this.tryWireBridge(this.selectedNodeId, fromId);
          if (wired) {
            this.selectedNodeId = null;
          } else {
            const prevNode = this.level.nodes.find((n) => n.id === this.selectedNodeId);
            const curNode = this.level.nodes.find((n) => n.id === fromId);
            if (prevNode && curNode && prevNode.clusterId === curNode.clusterId) {
              this.selectedNodeId = fromId;
            }
          }
        } else if (this.selectedNodeId === fromId) {
          this.selectedNodeId = null;
        } else {
          this.selectedNodeId = fromId;
          if (this.tutorialStep === 0 && fromId === "r1") {
            this.tutorialStep = 1;
            this.updateTutorialUi();
          }
        }
      }
    };
    applyBulletinTool(node) {
      if (this.bulletinChargesLeft <= 0) {
        this.showToast("No Community Bulletin charges left.", "warn");
        return;
      }
      this.bulletinChargesLeft--;
      this.bulletinNodeIds.add(node.id);
      this.clearedClusters.add(node.clusterId);
      this.activeTool = "wire";
      this.audio.playToolActivate();
      const pos = this.renderer.getNodePosition(node);
      this.echoRings.push({
        x: pos.x,
        y: pos.y,
        radius: 14,
        maxRadius: 110,
        color: "#a78bfa",
        alpha: 0.9
      });
      this.recomputeMetricsAndCheckWin();
      this.updateToolsUi();
      const cluster = this.level.clusters.find((c) => c.id === node.clusterId);
      this.showToast(
        `Community Bulletin posted with ${node.name}! ${cluster?.name ?? "Neighborhood"} opened up!`,
        "emerald"
      );
    }
    applyInterviewTool(node) {
      if (this.interviewChargesLeft <= 0) {
        this.showToast("No Informational Interview charges left.", "warn");
        return;
      }
      this.interviewChargesLeft--;
      this.interviewedNodes.add(node.id);
      this.activeTool = "wire";
      this.audio.playToolActivate();
      const pos = this.renderer.getNodePosition(node);
      this.echoRings.push({
        x: pos.x,
        y: pos.y,
        radius: 12,
        maxRadius: 85,
        color: "#34d399",
        alpha: 0.9
      });
      this.updateToolsUi();
      this.showToast(
        `Informational Interview with ${node.name}! You can now wire a direct bridge to them.`,
        "emerald"
      );
    }
    tryWireBridge(fromId, toId) {
      const fromNode = this.level.nodes.find((n) => n.id === fromId);
      const toNode = this.level.nodes.find((n) => n.id === toId);
      if (!fromNode || !toNode) return false;
      const validation = validateBridge(
        this.level,
        fromNode,
        toNode,
        this.bridges,
        this.clearedClusters,
        this.interviewedNodes,
        this.activeTool === "warm_intro"
      );
      if (!validation.valid) {
        if (validation.reason === "same_cluster") {
          this.showToast(
            "Already tightly bonded! Connect two DIFFERENT neighborhoods for a Weak-Tie Bridge.",
            "warn"
          );
        } else if (validation.reason === "budget") {
          this.showToast(
            "Bridge budget full! Click an existing bridge to unwire and relocate it.",
            "warn"
          );
        } else if (validation.reason === "duplicate") {
          this.showToast("A Weak-Tie Bridge already links these two neighbors.", "info");
        } else if (validation.reason === "echo_chamber") {
          this.audio.playResistanceBuzz();
          if (validation.blockedCluster && validation.blockedNode) {
            this.resistanceFlashes.push({
              clusterId: validation.blockedCluster.id,
              nodeId: validation.blockedNode.id,
              timer: 0.65,
              maxTimer: 0.65
            });
          }
          this.showToast(
            "Echo Chamber Resistance! Match a shared hobby (Warm Intro) or use a Civic Tool.",
            "warn"
          );
          this.unlockConcept("echo_chamber", true);
        }
        return false;
      }
      const prevMetrics = this.metrics;
      const newBridge = {
        id: `b_${this.bridgeIdSeq++}`,
        from: fromId,
        to: toId,
        isWarmIntro: validation.isWarmIntro,
        viaInterview: validation.viaInterview,
        createdAt: this.time
      };
      this.bridges.push(newBridge);
      this.audio.playBridgeWire(newBridge.isWarmIntro);
      const nextMetrics = computeGraphMetrics(
        this.level,
        this.bridges,
        this.bulletinNodeIds,
        this.initialDistance
      );
      this.metrics = nextMetrics;
      const newPackets = buildCascadePackets(
        this.level,
        newBridge,
        this.bridges,
        this.bulletinNodeIds,
        prevMetrics,
        nextMetrics
      );
      if (newPackets.length > 0) {
        this.cascadePackets.push(...newPackets);
        const reachGain = nextMetrics.opportunityReachPct - prevMetrics.opportunityReachPct;
        this.audio.playCascadeChime(Math.min(7, Math.ceil(newPackets.length / 2)));
        if (reachGain > 0) {
          this.showToast(
            newBridge.isWarmIntro ? `\u2605 Warm Intro Cascade! +${reachGain}% Opportunity Reach!` : `\u{1F30A} Opportunity Cascade! +${reachGain}% Opportunity Reach!`,
            newBridge.isWarmIntro ? "gold" : "emerald"
          );
        }
      } else if (newBridge.isWarmIntro) {
        this.showToast(
          `\u2605 Warm Introduction wired via shared ${fromNode.hobby}! Distance slashed!`,
          "gold"
        );
      } else {
        const drop = (prevMetrics.avgDistance - nextMetrics.avgDistance).toFixed(2);
        this.showToast(`Weak-Tie Bridge wired! Avg. Distance \u2212${drop} hops.`, "info");
      }
      for (const id of [fromId, toId]) {
        const nd = this.level.nodes.find((n) => n.id === id);
        const pos = this.renderer.getNodePosition(nd);
        this.echoRings.push({
          x: pos.x,
          y: pos.y,
          radius: 12,
          maxRadius: 68,
          color: newBridge.isWarmIntro ? "#fbbf24" : "#38bdf8",
          alpha: 0.85
        });
      }
      if (this.tutorialStep === 0 || this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.updateTutorialUi();
        this.unlockConcept("weak_tie", true);
        if (newPackets.length > 0) {
          this.unlockConcept("opportunity_cascade", false);
        }
      } else if (newPackets.length > 0) {
        this.unlockConcept("opportunity_cascade", true);
      }
      if (newBridge.isWarmIntro) {
        this.unlockConcept("warm_intro", false);
      }
      this.updateHud();
      this.checkWinCondition();
      return true;
    }
    unwireBridge(bridgeId) {
      const idx = this.bridges.findIndex((b) => b.id === bridgeId);
      if (idx === -1) return;
      this.bridges.splice(idx, 1);
      this.hoveredBridgeId = null;
      this.audio.playBridgeUnwire();
      this.recomputeMetricsAndCheckWin();
      this.showToast("Weak-Tie Bridge unwired.", "info");
    }
    recomputeMetricsAndCheckWin() {
      this.metrics = computeGraphMetrics(
        this.level,
        this.bridges,
        this.bulletinNodeIds,
        this.initialDistance
      );
      this.updateHud();
      this.checkWinCondition();
    }
    checkWinCondition() {
      const distMet = this.metrics.avgDistance <= this.level.targetDistance + 5e-3;
      const reachMet = this.metrics.opportunityReachPct >= this.level.targetReach;
      if (distMet && reachMet && this.levelCompletePendingTimer < 0 && this.screen === "playing") {
        this.levelCompletePendingTimer = 1.15;
      }
    }
    completeLevel() {
      this.screen = this.levelIndex === LEVELS.length - 1 ? "victory" : "level_complete";
      this.audio.playLevelComplete();
      if (this.levelIndex === 0) {
        this.tutorialStep = -1;
        this.save.tutorialCompleted = true;
        this.updateTutorialUi();
      }
      if (!this.save.completedLevels.includes(this.level.id)) {
        this.save.completedLevels.push(this.level.id);
      }
      const prevBest = this.save.bestDistances[this.level.id];
      const roundedDist = Math.round(this.metrics.avgDistance * 100) / 100;
      if (prevBest === void 0 || roundedDist < prevBest) {
        this.save.bestDistances[this.level.id] = roundedDist;
      }
      this.persistSave();
      this.updateHud();
      this.elCompleteBadge.textContent = this.levelIndex === LEVELS.length - 1 ? "All Districts Connected!" : `District ${this.level.id} Complete!`;
      this.elCompleteTitle.textContent = this.level.name;
      this.elStatDistDrop.textContent = `${this.initialDistance.toFixed(1)} \u2192 ${this.metrics.avgDistance.toFixed(1)} hops`;
      this.elStatReachFinal.textContent = `${this.metrics.opportunityReachPct}%`;
      this.elStatBridgesFinal.textContent = `${this.bridges.length} / ${this.level.bridgeBudget}`;
      this.elCompleteTakeaway.textContent = LEVEL_TAKEAWAYS[this.level.id] ?? "";
      this.elBtnNextLevel.textContent = this.levelIndex + 1 < LEVELS.length ? "Next District \u2192" : "Play Again \u21BA";
      this.activeModal = "complete";
      this.elCompleteModal.classList.remove("hidden");
    }
    // =========================================================================
    // EDUCATIONAL CONCEPTS & GLOSSARY
    // =========================================================================
    unlockConcept(id, showPopup) {
      const isNew = !this.save.unlockedConcepts.includes(id);
      if (isNew) {
        this.save.unlockedConcepts.push(id);
        this.persistSave();
        this.updateGlossaryBadge();
        if (showPopup) {
          if (this.activeModal === "none") {
            this.showConceptModal(id);
          } else {
            this.pendingConceptQueue.push(id);
          }
        }
      }
    }
    showConceptModal(id) {
      const entry = CONCEPTS[id];
      if (!entry) return;
      this.activeModal = "concept";
      this.elConceptBadge.textContent = entry.badge;
      this.elConceptBadge.style.color = entry.accent;
      this.elConceptTitle.textContent = entry.title;
      this.elConceptSummary.textContent = entry.summary;
      this.elConceptTip.textContent = entry.realWorldTip;
      this.elConceptModal.classList.remove("hidden");
    }
    dismissConceptModal() {
      this.elConceptModal.classList.add("hidden");
      if (this.pendingConceptQueue.length > 0) {
        const next = this.pendingConceptQueue.shift();
        this.showConceptModal(next);
      } else {
        this.activeModal = "none";
      }
    }
    openGlossary() {
      this.elGlossaryList.innerHTML = "";
      for (const id of CONCEPT_ORDER) {
        const entry = CONCEPTS[id];
        const unlocked = this.save.unlockedConcepts.includes(id);
        const item = document.createElement("div");
        item.className = `glossary-item${unlocked ? "" : " locked"}`;
        item.innerHTML = unlocked ? `
          <div class="glossary-item-head">
            <span class="glossary-item-title">${entry.title}</span>
            <span class="glossary-item-badge" style="color:${entry.accent}">${entry.badge}</span>
          </div>
          <p class="glossary-item-body">${entry.summary}</p>
          <p class="glossary-item-tip">${entry.realWorldTip}</p>
        ` : `
          <div class="glossary-item-head">
            <span class="glossary-item-title">\u{1F512} ${entry.title}</span>
            <span class="glossary-item-badge">Discover in later districts</span>
          </div>
        `;
        this.elGlossaryList.appendChild(item);
      }
      this.activeModal = "glossary";
      this.elGlossaryModal.classList.remove("hidden");
    }
    closeModals() {
      this.activeModal = "none";
      this.elConceptModal.classList.add("hidden");
      this.elGlossaryModal.classList.add("hidden");
      this.elCompleteModal.classList.add("hidden");
    }
    // =========================================================================
    // HUD & TOOLTIP UPDATES
    // =========================================================================
    updateHud() {
      this.elDistrictTag.textContent = this.level.districtTag;
      this.elDistrictName.textContent = this.level.name;
      this.elValBridges.textContent = `${this.bridges.length} / ${this.level.bridgeBudget}`;
      const distStr = this.metrics.avgDistance.toFixed(1);
      this.elValDistance.textContent = this.bridges.length > 0 ? `${this.initialDistance.toFixed(1)} \u2192 ${distStr}` : `${distStr} hops`;
      this.elValDistanceGoal.textContent = `Goal \u2264 ${this.level.targetDistance.toFixed(1)}`;
      const distMet = this.metrics.avgDistance <= this.level.targetDistance + 5e-3;
      this.elMetricDistance.classList.toggle("goal-met", distMet);
      this.elValReach.textContent = `${this.metrics.opportunityReachPct}%`;
      this.elValReachBar.style.width = `${this.metrics.opportunityReachPct}%`;
      const reachMet = this.metrics.opportunityReachPct >= this.level.targetReach;
      this.elMetricReach.classList.toggle("goal-met", reachMet);
      document.querySelectorAll(".district-tab").forEach((tab) => {
        const idx = Number(tab.dataset.level ?? 0);
        tab.classList.toggle("active", idx === this.levelIndex);
        tab.classList.toggle("completed", this.save.completedLevels.includes(LEVELS[idx].id));
      });
      this.updateGlossaryBadge();
    }
    updateGlossaryBadge() {
      this.elGlossaryBadge.textContent = `${this.save.unlockedConcepts.length}/${CONCEPT_ORDER.length}`;
    }
    updateToolsUi() {
      document.querySelectorAll(".tool-btn").forEach((btn) => {
        const tool = btn.dataset.tool;
        const unlocked = this.level.unlockedTools.includes(tool);
        btn.classList.toggle("hidden", !unlocked);
        btn.classList.toggle("active", this.activeTool === tool);
        if (tool === "bulletin") {
          btn.disabled = this.bulletinChargesLeft <= 0;
          this.elChargesBulletin.textContent = String(this.bulletinChargesLeft);
        } else if (tool === "interview") {
          btn.disabled = this.interviewChargesLeft <= 0;
          this.elChargesInterview.textContent = String(this.interviewChargesLeft);
        } else {
          btn.disabled = false;
        }
      });
    }
    updateTutorialUi() {
      if (this.tutorialStep < 0 || this.tutorialStep >= TUTORIAL_STEPS.length || this.levelIndex !== 0) {
        this.elTutorialBar.classList.add("hidden");
        requestAnimationFrame(() => this.handleResize());
        return;
      }
      const step = TUTORIAL_STEPS[this.tutorialStep];
      this.elTutorialBar.classList.remove("hidden");
      this.elTutorialTitle.textContent = step.title;
      this.elTutorialText.textContent = this.isTouchDevice ? step.instructionTouch : step.instructionDesktop;
      requestAnimationFrame(() => this.handleResize());
    }
    renderOpportunityLegend() {
      this.elOppLegend.innerHTML = "";
      for (const opp of this.level.opportunities) {
        const chip = document.createElement("span");
        chip.className = "opp-chip";
        chip.innerHTML = `<span class="opp-dot" style="background:${opp.color};box-shadow:0 0 8px ${opp.color}"></span>${opp.shortLabel}`;
        this.elOppLegend.appendChild(chip);
      }
    }
    showTooltip(node, clientX, clientY) {
      const cluster = this.level.clusters.find((c) => c.id === node.clusterId);
      this.elTtName.textContent = node.name;
      this.elTtHobby.textContent = `${node.hobbyIcon} ${node.hobby}`;
      this.elTtRole.textContent = `${node.role} \xB7 ${cluster.name}`;
      const oppIds = this.metrics.nodeOpportunities.get(node.id);
      const leads = oppIds ? Array.from(oppIds).map((id) => this.level.opportunities.find((o) => o.id === id)?.shortLabel).filter(Boolean) : [];
      const isResistant = Boolean(cluster.resistant) && !this.clearedClusters.has(cluster.id) && !this.interviewedNodes.has(node.id);
      const statusParts = [];
      if (leads.length > 0) {
        statusParts.push(`Leads: ${leads.join(", ")}`);
      } else {
        statusParts.push("No leads received yet");
      }
      if (isResistant) {
        statusParts.push("\u{1F6E1} Echo Chamber (needs Warm Intro or Civic Tool)");
      }
      this.elTtStatus.textContent = statusParts.join(" \xB7 ");
      this.elTooltip.classList.remove("hidden");
      const tipW = this.elTooltip.offsetWidth || 220;
      const tipH = this.elTooltip.offsetHeight || 76;
      const left = Math.min(window.innerWidth - tipW - 14, Math.max(14, clientX + 16));
      const top = Math.min(window.innerHeight - tipH - 14, Math.max(14, clientY - tipH - 12));
      this.elTooltip.style.left = `${left}px`;
      this.elTooltip.style.top = `${top}px`;
    }
    hideTooltip() {
      this.elTooltip.classList.add("hidden");
    }
    showToast(message, variant = "info") {
      this.elToast.textContent = message;
      this.elToast.className = "toast-banner";
      if (variant === "warn") this.elToast.classList.add("toast-warn");
      if (variant === "gold") this.elToast.classList.add("toast-gold");
      if (variant === "emerald") this.elToast.classList.add("toast-emerald");
      this.toastTimer = 3.8;
    }
    updateMuteIcon() {
      this.elBtnMute.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    // =========================================================================
    // SIMULATION LOOP & DETERMINISTIC STEP
    // =========================================================================
    loop = (nowMs) => {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      if (!this.paused) {
        this.step(dt);
      }
      this.draw();
      this.rafId = requestAnimationFrame(this.loop);
    };
    step(dt) {
      this.time += dt;
      this.echoSpawnTimer -= dt;
      if (this.echoSpawnTimer <= 0) {
        this.echoSpawnTimer = 1.65;
        for (const opp of this.level.opportunities) {
          const src = this.level.nodes.find((n) => n.id === opp.sourceNodeId);
          if (!src) continue;
          const pos = this.renderer.getNodePosition(src);
          this.echoRings.push({
            x: pos.x,
            y: pos.y,
            radius: this.renderer.getNodeRadius(),
            maxRadius: this.renderer.getNodeRadius() + 58,
            color: opp.color,
            alpha: 0.72
          });
        }
      }
      for (let i = this.echoRings.length - 1; i >= 0; i--) {
        const ring = this.echoRings[i];
        ring.radius += dt * 44;
        ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius) * 0.72;
        if (ring.radius >= ring.maxRadius) {
          this.echoRings.splice(i, 1);
        }
      }
      for (let i = this.cascadePackets.length - 1; i >= 0; i--) {
        const pkt = this.cascadePackets[i];
        if (pkt.delay > 0) {
          pkt.delay -= dt;
          continue;
        }
        pkt.progress += dt * pkt.speed;
        if (pkt.progress >= 1) {
          const dest = this.level.nodes.find((n) => n.id === pkt.toNodeId);
          if (dest) {
            const pos = this.renderer.getNodePosition(dest);
            this.echoRings.push({
              x: pos.x,
              y: pos.y,
              radius: this.renderer.getNodeRadius() * 0.8,
              maxRadius: this.renderer.getNodeRadius() + 34,
              color: pkt.color,
              alpha: 0.85
            });
          }
          this.cascadePackets.splice(i, 1);
        }
      }
      for (let i = this.resistanceFlashes.length - 1; i >= 0; i--) {
        this.resistanceFlashes[i].timer -= dt;
        if (this.resistanceFlashes[i].timer <= 0) {
          this.resistanceFlashes.splice(i, 1);
        }
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.elToast.classList.add("hidden");
        }
      }
      if (this.levelCompletePendingTimer >= 0 && this.activeModal === "none") {
        this.levelCompletePendingTimer -= dt;
        if (this.levelCompletePendingTimer <= 0) {
          this.levelCompletePendingTimer = -1;
          this.completeLevel();
        }
      }
    }
    draw() {
      const tutorialHighlightIds = this.tutorialStep >= 0 && this.tutorialStep < TUTORIAL_STEPS.length ? TUTORIAL_STEPS[this.tutorialStep].highlightNodeIds ?? [] : [];
      this.renderer.render({
        level: this.level,
        bridges: this.bridges,
        metrics: this.metrics,
        time: this.time,
        selectedNodeId: this.selectedNodeId,
        hoveredNodeId: this.hoveredNodeId,
        hoveredBridgeId: this.hoveredBridgeId,
        draggingFromNodeId: this.draggingFromNodeId,
        pointerX: this.pointerPos.x,
        pointerY: this.pointerPos.y,
        activeTool: this.activeTool,
        clearedClusters: this.clearedClusters,
        bulletinNodeIds: this.bulletinNodeIds,
        interviewedNodes: this.interviewedNodes,
        cascadePackets: this.cascadePackets,
        echoRings: this.echoRings,
        resistanceFlashes: this.resistanceFlashes,
        tutorialHighlightIds,
        isTouchDevice: this.isTouchDevice,
        isTitleScreen: this.screen === "title"
      });
    }
    getSnapshot() {
      return {
        screen: this.screen,
        levelIndex: this.levelIndex,
        levelName: this.level.name,
        score: Math.round(this.metrics.opportunityReachPct * 10 + Math.max(0, this.initialDistance - this.metrics.avgDistance) * 100),
        bridgesUsed: this.bridges.length,
        bridgeBudget: this.level.bridgeBudget,
        avgDistance: Math.round(this.metrics.avgDistance * 100) / 100,
        targetDistance: this.level.targetDistance,
        reachPct: this.metrics.opportunityReachPct,
        targetReach: this.level.targetReach,
        activeTool: this.activeTool,
        tutorialStep: this.tutorialStep,
        unlockedConceptsCount: this.save.unlockedConcepts.length,
        muted: this.audio.isMuted()
      };
    }
    registerWindowHandle() {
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
          self.draw();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        loadLevel(index) {
          if (self.screen === "title") {
            self.startGame();
          }
          self.loadLevel(index, false);
          self.draw();
        },
        wireBridge(fromId, toId) {
          return self.tryWireBridge(fromId, toId);
        },
        startGame() {
          self.startGame();
        },
        dismissModal() {
          if (self.activeModal === "concept") {
            self.dismissConceptModal();
          } else {
            self.closeModals();
          }
        }
      };
    }
  };
  var game = new WeakTiesGame();
  void game.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL2dyYXBoRW5naW5lLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdEhvdmVyQXQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC41NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnd2Vha190aWVzX211dGVkX3YxJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHRydWU7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9uZXR3b3JrLm1wMycsXG4gICAgICAgIH0pO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBsb2FkIGZhaWx1cmUgaW4gb2ZmbGluZS9yZXN0cmljdGVkIGVudmlyb25tZW50c1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC43LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTZnhCdXMoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGN0eCwgb3V0IH07XG4gIH1cblxuICBwcml2YXRlIHBsYXlUb25lKFxuICAgIGZyZXE6IG51bWJlcixcbiAgICBkdXJhdGlvbjogbnVtYmVyLFxuICAgIHR5cGU6IE9zY2lsbGF0b3JUeXBlID0gJ3NpbmUnLFxuICAgIGdhaW5QZWFrID0gMC4xNCxcbiAgICBkZWxheVNlYyA9IDAsXG4gICAgZW5kRnJlcT86IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRTZnhCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWUgKyBkZWxheVNlYztcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSB0eXBlO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcbiAgICBpZiAoZW5kRnJlcSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoMjAsIGVuZEZyZXEpLCBub3cgKyBkdXJhdGlvbik7XG4gICAgfVxuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoZ2FpblBlYWssIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGR1cmF0aW9uKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIGR1cmF0aW9uICsgMC4wMik7XG4gIH1cblxuICBwbGF5SG92ZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgbm93ID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgaWYgKG5vdyAtIHRoaXMubGFzdEhvdmVyQXQgPCA5NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdEhvdmVyQXQgPSBub3c7XG4gICAgdGhpcy5wbGF5VG9uZSg2ODAsIDAuMDYsICdzaW5lJywgMC4wNDUsIDAsIDc2MCk7XG4gIH1cblxuICBwbGF5U2VsZWN0KCk6IHZvaWQge1xuICAgIHRoaXMucGxheVRvbmUoNTIzLjI1LCAwLjExLCAndHJpYW5nbGUnLCAwLjEyLCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDc4My45OSwgMC4xNCwgJ3NpbmUnLCAwLjEsIDAuMDQ1KTtcbiAgfVxuXG4gIHBsYXlVaUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMucGxheVRvbmUoNjIwLCAwLjA3LCAndHJpYW5nbGUnLCAwLjA5LCAwLCA1MjApO1xuICB9XG5cbiAgcGxheUJyaWRnZVdpcmUoaXNXYXJtSW50cm86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoaXNXYXJtSW50cm8pIHtcbiAgICAgIC8vIFdhcm0gZ29sZGVuIHNoaW1tZXJpbmcgY2hvcmRcbiAgICAgIHRoaXMucGxheVRvbmUoNDQwLCAwLjI1LCAndHJpYW5nbGUnLCAwLjE0LCAwKTtcbiAgICAgIHRoaXMucGxheVRvbmUoNTU0LjM3LCAwLjI4LCAnc2luZScsIDAuMTMsIDAuMDQpO1xuICAgICAgdGhpcy5wbGF5VG9uZSg2NTkuMjUsIDAuMzIsICdzaW5lJywgMC4xMywgMC4wOCk7XG4gICAgICB0aGlzLnBsYXlUb25lKDg4MCwgMC4zOCwgJ3NpbmUnLCAwLjExLCAwLjEzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTHVtaW5vdXMgY3Jpc3Agd2Vhay10aWUgYnJpZGdlIHdpcmVcbiAgICAgIHRoaXMucGxheVRvbmUoMzkyLCAwLjIsICd0cmlhbmdsZScsIDAuMTMsIDAsIDUyMy4yNSk7XG4gICAgICB0aGlzLnBsYXlUb25lKDU4Ny4zMywgMC4yNCwgJ3NpbmUnLCAwLjExLCAwLjA1KTtcbiAgICAgIHRoaXMucGxheVRvbmUoNzgzLjk5LCAwLjI4LCAnc2luZScsIDAuMDksIDAuMSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUJyaWRnZVVud2lyZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDQ4MCwgMC4xNCwgJ3RyaWFuZ2xlJywgMC4xMSwgMCwgMjkwKTtcbiAgICB0aGlzLnBsYXlUb25lKDMyMCwgMC4xMiwgJ3NpbmUnLCAwLjA3LCAwLjA1LCAyMjApO1xuICB9XG5cbiAgcGxheUNhc2NhZGVDaGltZShzdGVwcyA9IDQpOiB2b2lkIHtcbiAgICAvLyBBc2NlbmRpbmcgQy1tYWpvciBwZW50YXRvbmljIGNhc2NhZGUgc2hpbW1lclxuICAgIGNvbnN0IHNjYWxlID0gWzUyMy4yNSwgNTg3LjMzLCA2NTkuMjUsIDc4My45OSwgODgwLCAxMDQ2LjUsIDExNzQuNjZdO1xuICAgIGNvbnN0IGNvdW50ID0gTWF0aC5taW4oc2NhbGUubGVuZ3RoLCBNYXRoLm1heCgzLCBzdGVwcykpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgdGhpcy5wbGF5VG9uZShzY2FsZVtpXSwgMC4zNCwgJ3NpbmUnLCAwLjA5NSwgMC4xNCArIGkgKiAwLjA4NSk7XG4gICAgICB0aGlzLnBsYXlUb25lKHNjYWxlW2ldICogMiwgMC4xOCwgJ3NpbmUnLCAwLjAzLCAwLjE1ICsgaSAqIDAuMDg1KTtcbiAgICB9XG4gIH1cblxuICBwbGF5UmVzaXN0YW5jZUJ1enooKTogdm9pZCB7XG4gICAgLy8gRGFtcGVkIGRvdWJsZS1wdWxzZSByZWplY3Rpb24gYnV6elxuICAgIHRoaXMucGxheVRvbmUoMTU1LCAwLjE0LCAnc2F3dG9vdGgnLCAwLjExLCAwLCAxMTgpO1xuICAgIHRoaXMucGxheVRvbmUoMTMyLCAwLjE4LCAnc2F3dG9vdGgnLCAwLjExLCAwLjEzLCA5Nik7XG4gIH1cblxuICBwbGF5VG9vbEFjdGl2YXRlKCk6IHZvaWQge1xuICAgIHRoaXMucGxheVRvbmUoNDkzLjg4LCAwLjE4LCAndHJpYW5nbGUnLCAwLjEyLCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDczOS45OSwgMC4yMiwgJ3NpbmUnLCAwLjExLCAwLjA2KTtcbiAgICB0aGlzLnBsYXlUb25lKDk4Ny43NywgMC4yOCwgJ3NpbmUnLCAwLjEsIDAuMTIpO1xuICB9XG5cbiAgcGxheUxldmVsQ29tcGxldGUoKTogdm9pZCB7XG4gICAgLy8gVXBsaWZ0aW5nIGNpdmljIGZhbmZhcmUgYXJwZWdnaW9cbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCA5ODcuNzcsIDEwNDYuNSwgMTMxOC41MV07XG4gICAgbm90ZXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICB0aGlzLnBsYXlUb25lKGYsIDAuNDUsIGlkeCA8IDMgPyAndHJpYW5nbGUnIDogJ3NpbmUnLCAwLjEyLCBpZHggKiAwLjA5KTtcbiAgICB9KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdEVudHJ5LCBDb25jZXB0SWQsIFR1dG9yaWFsU3RlcCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFbnRyeT4gPSB7XG4gIGJvbmRpbmdfdGllOiB7XG4gICAgaWQ6ICdib25kaW5nX3RpZScsXG4gICAgdGl0bGU6ICdCb25kaW5nIFRpZXMgKFN0cm9uZyBUaWVzKScsXG4gICAgYmFkZ2U6ICdDb3JlIENvbmNlcHQnLFxuICAgIGFjY2VudDogJyMzOGJkZjgnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQ2xvc2UgZnJpZW5kcywgZmFtaWx5LCBhbmQgdGVhbW1hdGVzIGZvcm0gdGlnaHQgY2x1c3RlcnMuIFRoZXkgc3VwcG9ydCB5b3UgZXZlcnkgZGF5XHUyMDE0YnV0IGJlY2F1c2UgZXZlcnlvbmUgdGFsa3MgdG8gdGhlIHNhbWUgY2lyY2xlLCB5b3UgbW9zdGx5IGhlYXIgbmV3cyBhbmQgam9iIGxlYWRzIHlvdSBhbHJlYWR5IGtub3cuJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUmVhbC1MaWZlIENvbm5lY3Rpb246IFlvdXIgY2xvc2VzdCBmcmllbmQgZ3JvdXAgaXMgZ3JlYXQgZm9yIHRydXN0IGFuZCBiYWNrdXAsIHlldCByYXJlbHkgYnJpbmdzIHRvdGFsbHkgbmV3IG9wcG9ydHVuaXRpZXMgZnJvbSBvdXRzaWRlIHlvdXIgbmVpZ2hib3Job29kLicsXG4gIH0sXG4gIHdlYWtfdGllOiB7XG4gICAgaWQ6ICd3ZWFrX3RpZScsXG4gICAgdGl0bGU6ICdXZWFrLVRpZSBCcmlkZ2UnLFxuICAgIGJhZGdlOiAnR3Jhbm92ZXR0ZXJcdTIwMTlzIERpc2NvdmVyeScsXG4gICAgYWNjZW50OiAnI2ZiYmYyNCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIGNhc3VhbCBhY3F1YWludGFuY2VcdTIwMTRsaWtlIGEgbmVpZ2hib3IsIGNsdWIgdGVhbW1hdGUsIG9yIGZvcm1lciBjbGFzc21hdGVcdTIwMTRjb25uZWN0cyB0d28gc2VwYXJhdGUgZ3JvdXBzLiBTb2Npb2xvZ2lzdCBNYXJrIEdyYW5vdmV0dGVyIHNob3dlZCB0aGF0IHRoZXNlIFx1MjAxQ3dlYWsgdGllc1x1MjAxRCBhcmUgc3VycHJpc2luZ2x5IHBvd2VyZnVsIGJyaWRnZXMgZm9yIGZpbmRpbmcgam9icyBhbmQgZnJlc2ggaWRlYXMhJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUmVhbC1MaWZlIENvbm5lY3Rpb246IFNheWluZyBoZWxsbyB0byBzb21lb25lIGluIGEgZGlmZmVyZW50IGNsdWIsIGNsYXNzLCBvciBjb21tdW5pdHkgZXZlbnQgY2FuIGNvbm5lY3QgeW91ciBlbnRpcmUgY2lyY2xlIHRvIG9wcG9ydHVuaXRpZXMgdGhleSBuZXZlciBrbmV3IGV4aXN0ZWQuJyxcbiAgfSxcbiAgaW5mb19kaXN0YW5jZToge1xuICAgIGlkOiAnaW5mb19kaXN0YW5jZScsXG4gICAgdGl0bGU6ICdJbmZvcm1hdGlvbiBEaXN0YW5jZScsXG4gICAgYmFkZ2U6ICdOZXR3b3JrIE1ldHJpYycsXG4gICAgYWNjZW50OiAnIzIyZDNlZScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdJbmZvcm1hdGlvbiBEaXN0YW5jZSBjb3VudHMgdGhlIGF2ZXJhZ2UgbnVtYmVyIG9mIFx1MjAxQ2hvcHNcdTIwMUQgKGludHJvZHVjdGlvbnMpIGl0IHRha2VzIGZvciBhIG1lc3NhZ2UgdG8gdHJhdmVsIGZyb20gb25lIHBlcnNvbiB0byBhbm90aGVyIGFjcm9zcyB0b3duLiBKdXN0IDIgb3IgMyBzbWFydCBicmlkZ2VzIGNhbiBzbGFzaCBkaXN0YW5jZSBpbiBoYWxmIScsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1JlYWwtTGlmZSBDb25uZWN0aW9uOiBJbiBzbWFsbC13b3JsZCBuZXR3b3JrcywgYSBoYW5kZnVsIG9mIGNyb3NzLWNvbW11bml0eSBsaW5rcyBjb25uZWN0IGV2ZXJ5b25lIGluIGp1c3QgYSBmZXcgc3RlcHMuJyxcbiAgfSxcbiAgb3Bwb3J0dW5pdHlfY2FzY2FkZToge1xuICAgIGlkOiAnb3Bwb3J0dW5pdHlfY2FzY2FkZScsXG4gICAgdGl0bGU6ICdPcHBvcnR1bml0eSBDYXNjYWRlJyxcbiAgICBiYWRnZTogJ05ldHdvcmsgRWZmZWN0JyxcbiAgICBhY2NlbnQ6ICcjMzRkMzk5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1doZW4gYSBXZWFrLVRpZSBCcmlkZ2UgbGlua3MgdHdvIGlzb2xhdGVkIGdyb3VwcywgdHJhcHBlZCBqb2IgbGVhZHMgYW5kIGZyZXNoIGlkZWFzIHN1ZGRlbmx5IGZsb29kIGFjcm9zcyB0aGUgYnJpZGdlIGFuZCByaXBwbGUgdGhyb3VnaCBldmVyeSBjbG9zZS1rbml0IGZyaWVuZCBpbiB0aGUgcmVjZWl2aW5nIGNsdXN0ZXIhJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUmVhbC1MaWZlIENvbm5lY3Rpb246IFNoYXJpbmcgb25lIGludGVybnNoaXAgcG9zdGluZyB3aXRoIGEgZnJpZW5kIGZyb20gYW5vdGhlciBzY2hvb2wgY2FuIHF1aWNrbHkgc3ByZWFkIHRvIHRoZWlyIHdob2xlIHJvYm90aWNzIHRlYW0gb3IgYXJ0IGNsdWIuJyxcbiAgfSxcbiAgZWNob19jaGFtYmVyOiB7XG4gICAgaWQ6ICdlY2hvX2NoYW1iZXInLFxuICAgIHRpdGxlOiAnRWNobyBDaGFtYmVyIFJlc2lzdGFuY2UnLFxuICAgIGJhZGdlOiAnU29jaWFsIEJhcnJpZXInLFxuICAgIGFjY2VudDogJyNmNDcyYjYnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnU29tZSB0aWdodC1rbml0IGdyb3VwcyBkZXZlbG9wIHByb3RlY3RpdmUgbm9ybXMgYW5kIGRpc3RydXN0IGNvbGQgbWVzc2FnZXMgZnJvbSBzdHJhbmdlcnMuIEEgZ2xvd2luZyBtYWdlbnRhIHNoaWVsZCBzaG93cyBhbiBFY2hvIENoYW1iZXJcdTIwMTRkaXJlY3QgY29sZCBicmlkZ2VzIGJvdW5jZSByaWdodCBvZmYhJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUmVhbC1MaWZlIENvbm5lY3Rpb246IENvbGQtbWVzc2FnaW5nIGEgc2tlcHRpY2FsIGdyb3VwIHJhcmVseSB3b3Jrcy4gVHJ1c3QgZ3Jvd3MgZmFzdGVyIHdoZW4geW91IGZpbmQgY29tbW9uIGdyb3VuZCBvciBhIHRydXN0ZWQgbG9jYWwgaW50cm9kdWN0aW9uLicsXG4gIH0sXG4gIHdhcm1faW50cm86IHtcbiAgICBpZDogJ3dhcm1faW50cm8nLFxuICAgIHRpdGxlOiAnV2FybSBJbnRyb2R1Y3Rpb24nLFxuICAgIGJhZGdlOiAnUmVhbC1Xb3JsZCBUb29sJyxcbiAgICBhY2NlbnQ6ICcjZmJiZjI0JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0Nvbm5lY3RpbmcgdHdvIHBlb3BsZSB3aG8gc2hhcmUgYSBob2JieSBvciBpbnRlcmVzdFx1MjAxNGxpa2UgUm9ib3RpY3MsIEdhcmRlbmluZywgb3IgUnVubmluZ1x1MjAxNGJ1aWxkcyBpbnN0YW50IHRydXN0ISBBIFdhcm0gSW50cm9kdWN0aW9uIGJ5cGFzc2VzIEVjaG8gQ2hhbWJlciBSZXNpc3RhbmNlIGFuZCBzcGVlZHMgdXAgaW5mb3JtYXRpb24gZmxvdy4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdSZWFsLUxpZmUgQ29ubmVjdGlvbjogTWVudGlvbmluZyBhIHNoYXJlZCBjbHViLCBob2JieSwgb3IgbXV0dWFsIGFjcXVhaW50YW5jZSB0dXJucyBhIGNvbGQgbWVzc2FnZSBpbnRvIGEgZnJpZW5kbHkgY29udmVyc2F0aW9uLicsXG4gIH0sXG4gIGNpdmljX3Rvb2xzOiB7XG4gICAgaWQ6ICdjaXZpY190b29scycsXG4gICAgdGl0bGU6ICdDaXZpYyBIdWJzICYgSW5mb3JtYXRpb25hbCBJbnRlcnZpZXdzJyxcbiAgICBiYWRnZTogJ1JlYWwtV29ybGQgVG9vbHMnLFxuICAgIGFjY2VudDogJyNhNzhiZmEnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBDb21tdW5pdHkgQnVsbGV0aW4gdHVybnMgYSBwZXJzb24gaW50byBhIG5laWdoYm9yaG9vZCBodWIgdGhhdCBsb3dlcnMgbG9jYWwgc2tlcHRpY2lzbSwgd2hpbGUgYW4gSW5mb3JtYXRpb25hbCBJbnRlcnZpZXcgb3BlbnMgYSByZXNwZWN0ZnVsIDEtb24tMSBkb29yIGludG8gYSByZXNpc3RhbnQgZ3JvdXAgZXZlbiB3aXRob3V0IGEgc2hhcmVkIGhvYmJ5LicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1JlYWwtTGlmZSBDb25uZWN0aW9uOiBBc2tpbmcgc29tZW9uZSBmb3IgYSAxNS1taW51dGUgY2hhdCBhYm91dCB0aGVpciBjYXJlZXJcdTIwMTRvciBwb3N0aW5nIGF0IGEgbG9jYWwgbGlicmFyeSBvciBtYWtlcnNwYWNlXHUyMDE0YnVpbGRzIHJlYWwgYnJpZGdpbmcgc29jaWFsIGNhcGl0YWwhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX09SREVSOiBDb25jZXB0SWRbXSA9IFtcbiAgJ2JvbmRpbmdfdGllJyxcbiAgJ3dlYWtfdGllJyxcbiAgJ29wcG9ydHVuaXR5X2Nhc2NhZGUnLFxuICAnaW5mb19kaXN0YW5jZScsXG4gICdlY2hvX2NoYW1iZXInLFxuICAnd2FybV9pbnRybycsXG4gICdjaXZpY190b29scycsXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6ICdzZWxlY3RfZmlyc3QnLFxuICAgIHRpdGxlOiAnU3RlcCAxIG9mIDMgXHUwMEI3IFNwb3QgdGhlIFRyYXBwZWQgTGVhZHMnLFxuICAgIGluc3RydWN0aW9uRGVza3RvcDpcbiAgICAgICdXYXRjaCB0aGUgZ2xvd2luZyByaW5ncyBib3VuY2luZyBpbnNpZGUgZWFjaCBjbGlxdWUuIENsaWNrIE1heWEgKFJpdmVyYmVuZCkgb3IgZHJhZyBmcm9tIGhlciB0b3dhcmQgT2Frd29vZC4nLFxuICAgIGluc3RydWN0aW9uVG91Y2g6XG4gICAgICAnV2F0Y2ggdGhlIGdsb3dpbmcgcmluZ3MgYm91bmNpbmcgaW5zaWRlIGVhY2ggY2xpcXVlLiBUYXAgTWF5YSAoUml2ZXJiZW5kKSBvciBkcmFnIGZyb20gaGVyIHRvd2FyZCBPYWt3b29kLicsXG4gICAgaGlnaGxpZ2h0Tm9kZUlkczogWydyMSddLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3aXJlX2ZpcnN0JyxcbiAgICB0aXRsZTogJ1N0ZXAgMiBvZiAzIFx1MDBCNyBXaXJlIGEgV2Vhay1UaWUgQnJpZGdlJyxcbiAgICBpbnN0cnVjdGlvbkRlc2t0b3A6XG4gICAgICAnTm93IGNsaWNrIERldm9uIChPYWt3b29kKSB0byBidWlsZCB5b3VyIGZpcnN0IFdlYWstVGllIEJyaWRnZSBhY3Jvc3MgbmVpZ2hib3Job29kcyEnLFxuICAgIGluc3RydWN0aW9uVG91Y2g6XG4gICAgICAnTm93IHRhcCBEZXZvbiAoT2Frd29vZCkgdG8gYnVpbGQgeW91ciBmaXJzdCBXZWFrLVRpZSBCcmlkZ2UgYWNyb3NzIG5laWdoYm9yaG9vZHMhJyxcbiAgICBoaWdobGlnaHROb2RlSWRzOiBbJ28xJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NsYXNoX2Rpc3RhbmNlJyxcbiAgICB0aXRsZTogJ1N0ZXAgMyBvZiAzIFx1MDBCNyBTbGFzaCBJbmZvcm1hdGlvbiBEaXN0YW5jZScsXG4gICAgaW5zdHJ1Y3Rpb25EZXNrdG9wOlxuICAgICAgJ09wcG9ydHVuaXR5IENhc2NhZGUhIEFkZCAxXHUyMDEzMiBtb3JlIGNyb3NzLWNsdXN0ZXIgYnJpZGdlcyB0byBicmluZyBBdmcuIERpc3RhbmNlIGRvd24gdG8gXHUyMjY0IDIuMCBob3BzLicsXG4gICAgaW5zdHJ1Y3Rpb25Ub3VjaDpcbiAgICAgICdPcHBvcnR1bml0eSBDYXNjYWRlISBBZGQgMVx1MjAxMzIgbW9yZSBjcm9zcy1jbHVzdGVyIGJyaWRnZXMgdG8gYnJpbmcgQXZnLiBEaXN0YW5jZSBkb3duIHRvIFx1MjI2NCAyLjAgaG9wcy4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7XG4gIEJyaWRnZUVkZ2UsXG4gIENhc2NhZGVQYWNrZXQsXG4gIENsdXN0ZXJEZWYsXG4gIEdyYXBoTWV0cmljcyxcbiAgTGV2ZWxEZWYsXG4gIE5vZGVEZWYsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBJU09MQVRFRF9QRU5BTFRZID0gNi41O1xuXG5pbnRlcmZhY2UgV2VpZ2h0ZWROZWlnaGJvciB7XG4gIHRvOiBzdHJpbmc7XG4gIHdlaWdodDogbnVtYmVyO1xuICBpc0JyaWRnZTogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkQWRqYWNlbmN5KFxuICBsZXZlbDogTGV2ZWxEZWYsXG4gIGJyaWRnZXM6IEJyaWRnZUVkZ2VbXSxcbiAgYnVsbGV0aW5Ob2RlSWRzOiBTZXQ8c3RyaW5nPixcbik6IE1hcDxzdHJpbmcsIFdlaWdodGVkTmVpZ2hib3JbXT4ge1xuICBjb25zdCBhZGogPSBuZXcgTWFwPHN0cmluZywgV2VpZ2h0ZWROZWlnaGJvcltdPigpO1xuICBmb3IgKGNvbnN0IG5vZGUgb2YgbGV2ZWwubm9kZXMpIHtcbiAgICBhZGouc2V0KG5vZGUuaWQsIFtdKTtcbiAgfVxuICBmb3IgKGNvbnN0IGUgb2YgbGV2ZWwuc3Ryb25nRWRnZXMpIHtcbiAgICBjb25zdCB3ID0gYnVsbGV0aW5Ob2RlSWRzLmhhcyhlLmZyb20pIHx8IGJ1bGxldGluTm9kZUlkcy5oYXMoZS50bykgPyAwLjggOiAxLjA7XG4gICAgYWRqLmdldChlLmZyb20pPy5wdXNoKHsgdG86IGUudG8sIHdlaWdodDogdywgaXNCcmlkZ2U6IGZhbHNlIH0pO1xuICAgIGFkai5nZXQoZS50byk/LnB1c2goeyB0bzogZS5mcm9tLCB3ZWlnaHQ6IHcsIGlzQnJpZGdlOiBmYWxzZSB9KTtcbiAgfVxuICBmb3IgKGNvbnN0IGIgb2YgYnJpZGdlcykge1xuICAgIC8vIFdhcm0gaW50cm9kdWN0aW9ucyAmIGNpdmljIGJ1bGxldGluIGJyaWRnZXMgZmxvdyBmYXN0ZXIgKHNob3J0ZXIgZWZmZWN0aXZlIGhvcClcbiAgICBsZXQgdyA9IGIuaXNXYXJtSW50cm8gPyAwLjc4IDogMS4wO1xuICAgIGlmIChidWxsZXRpbk5vZGVJZHMuaGFzKGIuZnJvbSkgfHwgYnVsbGV0aW5Ob2RlSWRzLmhhcyhiLnRvKSkge1xuICAgICAgdyA9IE1hdGgubWluKHcsIDAuNzIpO1xuICAgIH1cbiAgICBhZGouZ2V0KGIuZnJvbSk/LnB1c2goeyB0bzogYi50bywgd2VpZ2h0OiB3LCBpc0JyaWRnZTogdHJ1ZSB9KTtcbiAgICBhZGouZ2V0KGIudG8pPy5wdXNoKHsgdG86IGIuZnJvbSwgd2VpZ2h0OiB3LCBpc0JyaWRnZTogdHJ1ZSB9KTtcbiAgfVxuICByZXR1cm4gYWRqO1xufVxuXG4vKipcbiAqIFNpbXBsZSBEaWprc3RyYSBmb3Igc21hbGwgZ3JhcGhzICg8PSAyNSBub2RlcykgcmV0dXJuaW5nIHNob3J0ZXN0IGRpc3RhbmNlcyBmcm9tIHN0YXJ0SWQuXG4gKi9cbmZ1bmN0aW9uIHNob3J0ZXN0UGF0aHNGcm9tKFxuICBzdGFydElkOiBzdHJpbmcsXG4gIGFkajogTWFwPHN0cmluZywgV2VpZ2h0ZWROZWlnaGJvcltdPixcbik6IE1hcDxzdHJpbmcsIG51bWJlcj4ge1xuICBjb25zdCBkaXN0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcbiAgY29uc3QgdmlzaXRlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBkaXN0LnNldChzdGFydElkLCAwKTtcblxuICB3aGlsZSAodHJ1ZSkge1xuICAgIGxldCBiZXN0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RCA9IEluZmluaXR5O1xuICAgIGZvciAoY29uc3QgW2lkLCBkXSBvZiBkaXN0KSB7XG4gICAgICBpZiAoIXZpc2l0ZWQuaGFzKGlkKSAmJiBkIDwgYmVzdEQpIHtcbiAgICAgICAgYmVzdEQgPSBkO1xuICAgICAgICBiZXN0SWQgPSBpZDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGJlc3RJZCA9PT0gbnVsbCkgYnJlYWs7XG4gICAgdmlzaXRlZC5hZGQoYmVzdElkKTtcbiAgICBjb25zdCBuZWlnaGJvcnMgPSBhZGouZ2V0KGJlc3RJZCkgPz8gW107XG4gICAgZm9yIChjb25zdCBuYiBvZiBuZWlnaGJvcnMpIHtcbiAgICAgIGNvbnN0IG5kID0gYmVzdEQgKyBuYi53ZWlnaHQ7XG4gICAgICBjb25zdCBjdXIgPSBkaXN0LmdldChuYi50byk7XG4gICAgICBpZiAoY3VyID09PSB1bmRlZmluZWQgfHwgbmQgPCBjdXIpIHtcbiAgICAgICAgZGlzdC5zZXQobmIudG8sIG5kKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gZGlzdDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVHcmFwaE1ldHJpY3MoXG4gIGxldmVsOiBMZXZlbERlZixcbiAgYnJpZGdlczogQnJpZGdlRWRnZVtdLFxuICBidWxsZXRpbk5vZGVJZHM6IFNldDxzdHJpbmc+LFxuICBpbml0aWFsRGlzdGFuY2VPdmVycmlkZT86IG51bWJlcixcbik6IEdyYXBoTWV0cmljcyB7XG4gIGNvbnN0IGFkaiA9IGJ1aWxkQWRqYWNlbmN5KGxldmVsLCBicmlkZ2VzLCBidWxsZXRpbk5vZGVJZHMpO1xuICBjb25zdCBub2RlcyA9IGxldmVsLm5vZGVzO1xuICBjb25zdCBuID0gbm9kZXMubGVuZ3RoO1xuXG4gIGxldCBzdW1EaXN0ID0gMDtcbiAgbGV0IHRvdGFsUGFpcnMgPSAwO1xuICBsZXQgaXNvbGF0ZWRQYWlycyA9IDA7XG5cbiAgY29uc3QgYWxsRGlzdHMgPSBuZXcgTWFwPHN0cmluZywgTWFwPHN0cmluZywgbnVtYmVyPj4oKTtcbiAgZm9yIChjb25zdCBub2RlIG9mIG5vZGVzKSB7XG4gICAgYWxsRGlzdHMuc2V0KG5vZGUuaWQsIHNob3J0ZXN0UGF0aHNGcm9tKG5vZGUuaWQsIGFkaikpO1xuICB9XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICBjb25zdCBkTWFwID0gYWxsRGlzdHMuZ2V0KG5vZGVzW2ldLmlkKSE7XG4gICAgZm9yIChsZXQgaiA9IGkgKyAxOyBqIDwgbjsgaisrKSB7XG4gICAgICB0b3RhbFBhaXJzKys7XG4gICAgICBjb25zdCBkID0gZE1hcC5nZXQobm9kZXNbal0uaWQpO1xuICAgICAgaWYgKGQgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICBzdW1EaXN0ICs9IElTT0xBVEVEX1BFTkFMVFk7XG4gICAgICAgIGlzb2xhdGVkUGFpcnMrKztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHN1bURpc3QgKz0gZDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhdmdEaXN0YW5jZSA9IHRvdGFsUGFpcnMgPiAwID8gc3VtRGlzdCAvIHRvdGFsUGFpcnMgOiAwO1xuXG4gIC8vIENvbXB1dGUgb3Bwb3J0dW5pdHkgcmVhY2hcbiAgY29uc3Qgbm9kZU9wcG9ydHVuaXRpZXMgPSBuZXcgTWFwPHN0cmluZywgU2V0PHN0cmluZz4+KCk7XG4gIGZvciAoY29uc3Qgbm9kZSBvZiBub2Rlcykge1xuICAgIG5vZGVPcHBvcnR1bml0aWVzLnNldChub2RlLmlkLCBuZXcgU2V0PHN0cmluZz4oKSk7XG4gIH1cblxuICBsZXQgcmVhY2hlZENvdW50ID0gMDtcbiAgY29uc3QgdG90YWxPcHBvcnR1bml0eVNsb3RzID0gbm9kZXMubGVuZ3RoICogbGV2ZWwub3Bwb3J0dW5pdGllcy5sZW5ndGg7XG5cbiAgZm9yIChjb25zdCBvcHAgb2YgbGV2ZWwub3Bwb3J0dW5pdGllcykge1xuICAgIGNvbnN0IGRNYXAgPSBhbGxEaXN0cy5nZXQob3BwLnNvdXJjZU5vZGVJZCk7XG4gICAgaWYgKCFkTWFwKSBjb250aW51ZTtcbiAgICBmb3IgKGNvbnN0IFtub2RlSWRdIG9mIGRNYXApIHtcbiAgICAgIG5vZGVPcHBvcnR1bml0aWVzLmdldChub2RlSWQpPy5hZGQob3BwLmlkKTtcbiAgICAgIHJlYWNoZWRDb3VudCsrO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IG9wcG9ydHVuaXR5UmVhY2hQY3QgPVxuICAgIHRvdGFsT3Bwb3J0dW5pdHlTbG90cyA+IDBcbiAgICAgID8gTWF0aC5yb3VuZCgocmVhY2hlZENvdW50IC8gdG90YWxPcHBvcnR1bml0eVNsb3RzKSAqIDEwMClcbiAgICAgIDogMTAwO1xuXG4gIC8vIENvbm5lY3RlZCBjbHVzdGVycyBjb3VudCAobGFyZ2VzdCBjb25uZWN0ZWQgY29tcG9uZW50IG9mIGNsdXN0ZXJzKVxuICBjb25zdCBjbHVzdGVySWRzID0gbmV3IFNldChsZXZlbC5jbHVzdGVycy5tYXAoKGMpID0+IGMuaWQpKTtcbiAgbGV0IG1heENsdXN0ZXJSZWFjaCA9IDE7XG4gIGZvciAoY29uc3Qgbm9kZSBvZiBub2Rlcykge1xuICAgIGNvbnN0IGRNYXAgPSBhbGxEaXN0cy5nZXQobm9kZS5pZCkhO1xuICAgIGNvbnN0IHNlZW5DbHVzdGVycyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGZvciAoY29uc3QgW2lkXSBvZiBkTWFwKSB7XG4gICAgICBjb25zdCBuZCA9IG5vZGVzLmZpbmQoKHgpID0+IHguaWQgPT09IGlkKTtcbiAgICAgIGlmIChuZCkgc2VlbkNsdXN0ZXJzLmFkZChuZC5jbHVzdGVySWQpO1xuICAgIH1cbiAgICBpZiAoc2VlbkNsdXN0ZXJzLnNpemUgPiBtYXhDbHVzdGVyUmVhY2gpIHtcbiAgICAgIG1heENsdXN0ZXJSZWFjaCA9IHNlZW5DbHVzdGVycy5zaXplO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGluaXRpYWxEaXN0YW5jZSA9IGluaXRpYWxEaXN0YW5jZU92ZXJyaWRlID8/IGF2Z0Rpc3RhbmNlO1xuXG4gIHJldHVybiB7XG4gICAgYXZnRGlzdGFuY2UsXG4gICAgaW5pdGlhbERpc3RhbmNlLFxuICAgIGRpc3RhbmNlRGVsdGE6IGluaXRpYWxEaXN0YW5jZSAtIGF2Z0Rpc3RhbmNlLFxuICAgIG9wcG9ydHVuaXR5UmVhY2hQY3QsXG4gICAgcmVhY2hlZENvdW50LFxuICAgIHRvdGFsT3Bwb3J0dW5pdHlTbG90cyxcbiAgICBub2RlT3Bwb3J0dW5pdGllcyxcbiAgICBpc29sYXRlZFBhaXJzLFxuICAgIHRvdGFsUGFpcnMsXG4gICAgY29ubmVjdGVkQ2x1c3RlcnM6IG1heENsdXN0ZXJSZWFjaCxcbiAgICB0b3RhbENsdXN0ZXJzOiBjbHVzdGVySWRzLnNpemUsXG4gIH07XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQnJpZGdlVmFsaWRhdGlvblJlc3VsdCB7XG4gIHZhbGlkOiBib29sZWFuO1xuICByZWFzb24/OiAnc2FtZV9ub2RlJyB8ICdzYW1lX2NsdXN0ZXInIHwgJ2R1cGxpY2F0ZScgfCAnYnVkZ2V0JyB8ICdlY2hvX2NoYW1iZXInO1xuICBpc1dhcm1JbnRybzogYm9vbGVhbjtcbiAgdmlhSW50ZXJ2aWV3OiBib29sZWFuO1xuICBibG9ja2VkQ2x1c3Rlcj86IENsdXN0ZXJEZWY7XG4gIGJsb2NrZWROb2RlPzogTm9kZURlZjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHZhbGlkYXRlQnJpZGdlKFxuICBsZXZlbDogTGV2ZWxEZWYsXG4gIGZyb21Ob2RlOiBOb2RlRGVmLFxuICB0b05vZGU6IE5vZGVEZWYsXG4gIGJyaWRnZXM6IEJyaWRnZUVkZ2VbXSxcbiAgY2xlYXJlZENsdXN0ZXJzOiBTZXQ8c3RyaW5nPixcbiAgaW50ZXJ2aWV3ZWROb2RlczogU2V0PHN0cmluZz4sXG4gIHdhcm1JbnRyb0FjdGl2ZTogYm9vbGVhbixcbik6IEJyaWRnZVZhbGlkYXRpb25SZXN1bHQge1xuICBpZiAoZnJvbU5vZGUuaWQgPT09IHRvTm9kZS5pZCkge1xuICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmVhc29uOiAnc2FtZV9ub2RlJywgaXNXYXJtSW50cm86IGZhbHNlLCB2aWFJbnRlcnZpZXc6IGZhbHNlIH07XG4gIH1cbiAgaWYgKGZyb21Ob2RlLmNsdXN0ZXJJZCA9PT0gdG9Ob2RlLmNsdXN0ZXJJZCkge1xuICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmVhc29uOiAnc2FtZV9jbHVzdGVyJywgaXNXYXJtSW50cm86IGZhbHNlLCB2aWFJbnRlcnZpZXc6IGZhbHNlIH07XG4gIH1cbiAgY29uc3QgZXhpc3RzID0gYnJpZGdlcy5zb21lKFxuICAgIChiKSA9PlxuICAgICAgKGIuZnJvbSA9PT0gZnJvbU5vZGUuaWQgJiYgYi50byA9PT0gdG9Ob2RlLmlkKSB8fFxuICAgICAgKGIuZnJvbSA9PT0gdG9Ob2RlLmlkICYmIGIudG8gPT09IGZyb21Ob2RlLmlkKSxcbiAgKTtcbiAgaWYgKGV4aXN0cykge1xuICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmVhc29uOiAnZHVwbGljYXRlJywgaXNXYXJtSW50cm86IGZhbHNlLCB2aWFJbnRlcnZpZXc6IGZhbHNlIH07XG4gIH1cbiAgaWYgKGJyaWRnZXMubGVuZ3RoID49IGxldmVsLmJyaWRnZUJ1ZGdldCkge1xuICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmVhc29uOiAnYnVkZ2V0JywgaXNXYXJtSW50cm86IGZhbHNlLCB2aWFJbnRlcnZpZXc6IGZhbHNlIH07XG4gIH1cblxuICBjb25zdCBzaGFyZWRIb2JieSA9IGZyb21Ob2RlLmhvYmJ5ID09PSB0b05vZGUuaG9iYnk7XG4gIGNvbnN0IGNhblVzZVdhcm1JbnRybyA9XG4gICAgbGV2ZWwudW5sb2NrZWRUb29scy5pbmNsdWRlcygnd2FybV9pbnRybycpICYmIHNoYXJlZEhvYmJ5O1xuICBjb25zdCBpc1dhcm1JbnRybyA9IGNhblVzZVdhcm1JbnRybyAmJiAod2FybUludHJvQWN0aXZlIHx8IHNoYXJlZEhvYmJ5KTtcblxuICBjb25zdCBmcm9tQ2x1c3RlciA9IGxldmVsLmNsdXN0ZXJzLmZpbmQoKGMpID0+IGMuaWQgPT09IGZyb21Ob2RlLmNsdXN0ZXJJZCkhO1xuICBjb25zdCB0b0NsdXN0ZXIgPSBsZXZlbC5jbHVzdGVycy5maW5kKChjKSA9PiBjLmlkID09PSB0b05vZGUuY2x1c3RlcklkKSE7XG5cbiAgY29uc3QgZnJvbVJlc2lzdGFudCA9XG4gICAgQm9vbGVhbihmcm9tQ2x1c3Rlci5yZXNpc3RhbnQpICYmXG4gICAgIWNsZWFyZWRDbHVzdGVycy5oYXMoZnJvbUNsdXN0ZXIuaWQpICYmXG4gICAgIWludGVydmlld2VkTm9kZXMuaGFzKGZyb21Ob2RlLmlkKTtcbiAgY29uc3QgdG9SZXNpc3RhbnQgPVxuICAgIEJvb2xlYW4odG9DbHVzdGVyLnJlc2lzdGFudCkgJiZcbiAgICAhY2xlYXJlZENsdXN0ZXJzLmhhcyh0b0NsdXN0ZXIuaWQpICYmXG4gICAgIWludGVydmlld2VkTm9kZXMuaGFzKHRvTm9kZS5pZCk7XG5cbiAgY29uc3QgdmlhSW50ZXJ2aWV3ID1cbiAgICAoQm9vbGVhbihmcm9tQ2x1c3Rlci5yZXNpc3RhbnQpICYmIGludGVydmlld2VkTm9kZXMuaGFzKGZyb21Ob2RlLmlkKSkgfHxcbiAgICAoQm9vbGVhbih0b0NsdXN0ZXIucmVzaXN0YW50KSAmJiBpbnRlcnZpZXdlZE5vZGVzLmhhcyh0b05vZGUuaWQpKTtcblxuICBpZiAoKGZyb21SZXNpc3RhbnQgfHwgdG9SZXNpc3RhbnQpICYmICFpc1dhcm1JbnRybykge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogZmFsc2UsXG4gICAgICByZWFzb246ICdlY2hvX2NoYW1iZXInLFxuICAgICAgaXNXYXJtSW50cm86IGZhbHNlLFxuICAgICAgdmlhSW50ZXJ2aWV3OiBmYWxzZSxcbiAgICAgIGJsb2NrZWRDbHVzdGVyOiB0b1Jlc2lzdGFudCA/IHRvQ2x1c3RlciA6IGZyb21DbHVzdGVyLFxuICAgICAgYmxvY2tlZE5vZGU6IHRvUmVzaXN0YW50ID8gdG9Ob2RlIDogZnJvbU5vZGUsXG4gICAgfTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgdmFsaWQ6IHRydWUsXG4gICAgaXNXYXJtSW50cm8sXG4gICAgdmlhSW50ZXJ2aWV3LFxuICB9O1xufVxuXG5sZXQgcGFja2V0SWRTZXEgPSAxO1xuXG4vKipcbiAqIEdlbmVyYXRlcyBhbmltYXRlZCBPcHBvcnR1bml0eSBDYXNjYWRlIHBhY2tldHMgdHJhdmVsaW5nIGFjcm9zcyBhIG5ld2x5IHdpcmVkIGJyaWRnZVxuICogYW5kIHJpcHBsaW5nIG91dHdhcmQgdGhyb3VnaCBuZXdseSByZWFjaGVkIGNsdXN0ZXJzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRDYXNjYWRlUGFja2V0cyhcbiAgbGV2ZWw6IExldmVsRGVmLFxuICBuZXdCcmlkZ2U6IEJyaWRnZUVkZ2UsXG4gIGJyaWRnZXM6IEJyaWRnZUVkZ2VbXSxcbiAgYnVsbGV0aW5Ob2RlSWRzOiBTZXQ8c3RyaW5nPixcbiAgcHJldk1ldHJpY3M6IEdyYXBoTWV0cmljcyxcbiAgbmV4dE1ldHJpY3M6IEdyYXBoTWV0cmljcyxcbik6IENhc2NhZGVQYWNrZXRbXSB7XG4gIGNvbnN0IHBhY2tldHM6IENhc2NhZGVQYWNrZXRbXSA9IFtdO1xuICBjb25zdCBhZGogPSBidWlsZEFkamFjZW5jeShsZXZlbCwgYnJpZGdlcywgYnVsbGV0aW5Ob2RlSWRzKTtcblxuICBmb3IgKGNvbnN0IG9wcCBvZiBsZXZlbC5vcHBvcnR1bml0aWVzKSB7XG4gICAgLy8gQ2hlY2sgd2hpY2ggZW5kcG9pbnQgYWxyZWFkeSBoYWQgdGhpcyBvcHBvcnR1bml0eSBhbmQgd2hpY2ggZW5kcG9pbnQgZ2FpbmVkIGl0XG4gICAgY29uc3QgZnJvbUhhZCA9IHByZXZNZXRyaWNzLm5vZGVPcHBvcnR1bml0aWVzLmdldChuZXdCcmlkZ2UuZnJvbSk/LmhhcyhvcHAuaWQpID8/IGZhbHNlO1xuICAgIGNvbnN0IHRvSGFkID0gcHJldk1ldHJpY3Mubm9kZU9wcG9ydHVuaXRpZXMuZ2V0KG5ld0JyaWRnZS50byk/LmhhcyhvcHAuaWQpID8/IGZhbHNlO1xuICAgIGNvbnN0IGZyb21IYXMgPSBuZXh0TWV0cmljcy5ub2RlT3Bwb3J0dW5pdGllcy5nZXQobmV3QnJpZGdlLmZyb20pPy5oYXMob3BwLmlkKSA/PyBmYWxzZTtcbiAgICBjb25zdCB0b0hhcyA9IG5leHRNZXRyaWNzLm5vZGVPcHBvcnR1bml0aWVzLmdldChuZXdCcmlkZ2UudG8pPy5oYXMob3BwLmlkKSA/PyBmYWxzZTtcblxuICAgIGxldCBicmlkZ2VTdGFydDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJyaWRnZUVuZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgICBpZiAoZnJvbUhhZCAmJiAhdG9IYWQgJiYgdG9IYXMpIHtcbiAgICAgIGJyaWRnZVN0YXJ0ID0gbmV3QnJpZGdlLmZyb207XG4gICAgICBicmlkZ2VFbmQgPSBuZXdCcmlkZ2UudG87XG4gICAgfSBlbHNlIGlmICh0b0hhZCAmJiAhZnJvbUhhZCAmJiBmcm9tSGFzKSB7XG4gICAgICBicmlkZ2VTdGFydCA9IG5ld0JyaWRnZS50bztcbiAgICAgIGJyaWRnZUVuZCA9IG5ld0JyaWRnZS5mcm9tO1xuICAgIH1cblxuICAgIGlmICghYnJpZGdlU3RhcnQgfHwgIWJyaWRnZUVuZCkgY29udGludWU7XG5cbiAgICAvLyBQcmltYXJ5IGJyaWRnZSBwYWNrZXQgKDIgcHVsc2VzIGZvciByaWNobmVzcylcbiAgICBwYWNrZXRzLnB1c2goe1xuICAgICAgaWQ6IHBhY2tldElkU2VxKyssXG4gICAgICBmcm9tTm9kZUlkOiBicmlkZ2VTdGFydCxcbiAgICAgIHRvTm9kZUlkOiBicmlkZ2VFbmQsXG4gICAgICBjb2xvcjogb3BwLmNvbG9yLFxuICAgICAgb3BwSWQ6IG9wcC5pZCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgc3BlZWQ6IDEuNTUsXG4gICAgICBkZWxheTogMCxcbiAgICAgIGlzQnJpZGdlOiB0cnVlLFxuICAgIH0pO1xuICAgIHBhY2tldHMucHVzaCh7XG4gICAgICBpZDogcGFja2V0SWRTZXErKyxcbiAgICAgIGZyb21Ob2RlSWQ6IGJyaWRnZVN0YXJ0LFxuICAgICAgdG9Ob2RlSWQ6IGJyaWRnZUVuZCxcbiAgICAgIGNvbG9yOiBvcHAuY29sb3IsXG4gICAgICBvcHBJZDogb3BwLmlkLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBzcGVlZDogMS41NSxcbiAgICAgIGRlbGF5OiAwLjE0LFxuICAgICAgaXNCcmlkZ2U6IHRydWUsXG4gICAgfSk7XG5cbiAgICAvLyBCRlMgb3V0d2FyZCBmcm9tIGJyaWRnZUVuZCB0byBhbGwgbmV3bHkgcmVhY2hlZCBub2Rlc1xuICAgIGNvbnN0IHZpc2l0ZWQgPSBuZXcgU2V0PHN0cmluZz4oW2JyaWRnZVN0YXJ0LCBicmlkZ2VFbmRdKTtcbiAgICBjb25zdCBxdWV1ZTogQXJyYXk8eyBub2RlSWQ6IHN0cmluZzsgZGVwdGg6IG51bWJlciB9PiA9IFt7IG5vZGVJZDogYnJpZGdlRW5kLCBkZXB0aDogMSB9XTtcblxuICAgIHdoaWxlIChxdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjdXIgPSBxdWV1ZS5zaGlmdCgpITtcbiAgICAgIGNvbnN0IG5laWdoYm9ycyA9IGFkai5nZXQoY3VyLm5vZGVJZCkgPz8gW107XG4gICAgICBmb3IgKGNvbnN0IG5iIG9mIG5laWdoYm9ycykge1xuICAgICAgICBpZiAodmlzaXRlZC5oYXMobmIudG8pKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgYWxyZWFkeUhhZCA9IHByZXZNZXRyaWNzLm5vZGVPcHBvcnR1bml0aWVzLmdldChuYi50byk/LmhhcyhvcHAuaWQpID8/IGZhbHNlO1xuICAgICAgICBpZiAoYWxyZWFkeUhhZCkgY29udGludWU7XG4gICAgICAgIHZpc2l0ZWQuYWRkKG5iLnRvKTtcbiAgICAgICAgcGFja2V0cy5wdXNoKHtcbiAgICAgICAgICBpZDogcGFja2V0SWRTZXErKyxcbiAgICAgICAgICBmcm9tTm9kZUlkOiBjdXIubm9kZUlkLFxuICAgICAgICAgIHRvTm9kZUlkOiBuYi50byxcbiAgICAgICAgICBjb2xvcjogb3BwLmNvbG9yLFxuICAgICAgICAgIG9wcElkOiBvcHAuaWQsXG4gICAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgICAgc3BlZWQ6IDIuMSxcbiAgICAgICAgICBkZWxheTogMC40OCArIChjdXIuZGVwdGggLSAxKSAqIDAuMjQsXG4gICAgICAgICAgaXNCcmlkZ2U6IG5iLmlzQnJpZGdlLFxuICAgICAgICB9KTtcbiAgICAgICAgcXVldWUucHVzaCh7IG5vZGVJZDogbmIudG8sIGRlcHRoOiBjdXIuZGVwdGggKyAxIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBwYWNrZXRzO1xufVxuIiwgImltcG9ydCB0eXBlIHsgTGV2ZWxEZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxEZWZbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAxOiBSSVZFUkJFTkQgJiBPQUtXT09EIChJbnRlcmFjdGl2ZSBUdXRvcmlhbClcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6IDEsXG4gICAgc2x1ZzogJ3JpdmVyYmVuZC1vYWt3b29kJyxcbiAgICBuYW1lOiAnUml2ZXJiZW5kICYgT2Frd29vZCcsXG4gICAgZGlzdHJpY3RUYWc6ICdEaXN0cmljdCAxIFx1MDBCNyBCYXNpY3MnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ1R3byB0aWdodC1rbml0IG5laWdoYm9yaG9vZHMgaG9sZCBkaWZmZXJlbnQgam9iIGxlYWRzIHRoYXQgc3RheSB0cmFwcGVkIGluc2lkZSBlYWNoIGNsaXF1ZS4gV2lyZSBXZWFrLVRpZSBCcmlkZ2VzIHRvIHNwYXJrIGFuIE9wcG9ydHVuaXR5IENhc2NhZGUgYW5kIHNsYXNoIEluZm9ybWF0aW9uIERpc3RhbmNlLicsXG4gICAgYnJpZGdlQnVkZ2V0OiAzLFxuICAgIHRhcmdldERpc3RhbmNlOiAyLjAsXG4gICAgdGFyZ2V0UmVhY2g6IDEwMCxcbiAgICB1bmxvY2tlZFRvb2xzOiBbJ3dpcmUnXSxcbiAgICBidWxsZXRpbkNoYXJnZXM6IDAsXG4gICAgaW50ZXJ2aWV3Q2hhcmdlczogMCxcbiAgICBpbnRyb0NvbmNlcHQ6ICdib25kaW5nX3RpZScsXG4gICAgY2x1c3RlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyaXZlcmJlbmQnLFxuICAgICAgICBuYW1lOiAnUml2ZXJiZW5kIEFydHMnLFxuICAgICAgICBzdWJ0aXRsZTogJ0Rlc2lnbiAmIFN0dWRpbyBDbGlxdWUnLFxuICAgICAgICBjb2xvcktleTogJ2N5YW4nLFxuICAgICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgICAgICBnbG93OiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzUpJyxcbiAgICAgICAgY3g6IDAuMjcsXG4gICAgICAgIGN5OiAwLjUyLFxuICAgICAgICByYWRpdXM6IDAuMTksXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29ha3dvb2QnLFxuICAgICAgICBuYW1lOiAnT2Frd29vZCBUZWNoJyxcbiAgICAgICAgc3VidGl0bGU6ICdNYWtlcnMgJiBDb2RlcnMgQ2xpcXVlJyxcbiAgICAgICAgY29sb3JLZXk6ICdhbWJlcicsXG4gICAgICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgICAgIGdsb3c6ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC4zNSknLFxuICAgICAgICBjeDogMC43MyxcbiAgICAgICAgY3k6IDAuNTIsXG4gICAgICAgIHJhZGl1czogMC4xOSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBub2RlczogW1xuICAgICAgLy8gUml2ZXJiZW5kIEFydHMgKDUgbm9kZXMpXG4gICAgICB7IGlkOiAncjEnLCBuYW1lOiAnTWF5YScsIHJvbGU6ICdHcmFwaGljIERlc2lnbmVyJywgY2x1c3RlcklkOiAncml2ZXJiZW5kJywgaG9iYnk6ICdTa2V0Y2hpbmcnLCBob2JieUljb246ICdcdTI3MEUnLCB4OiAwLjM0LCB5OiAwLjUwIH0sXG4gICAgICB7IGlkOiAncjInLCBuYW1lOiAnTGVvJywgcm9sZTogJ1ByaW50bWFrZXInLCBjbHVzdGVySWQ6ICdyaXZlcmJlbmQnLCBob2JieTogJ0N5Y2xpbmcnLCBob2JieUljb246ICdcdUQ4M0RcdURFQjInLCB4OiAwLjI1LCB5OiAwLjMzIH0sXG4gICAgICB7IGlkOiAncjMnLCBuYW1lOiAnU29maWEnLCByb2xlOiAnQXJ0IFRlYWNoZXInLCBjbHVzdGVySWQ6ICdyaXZlcmJlbmQnLCBob2JieTogJ0dhcmRlbmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REYzRicsIHg6IDAuMTYsIHk6IDAuNDggfSxcbiAgICAgIHsgaWQ6ICdyNCcsIG5hbWU6ICdUYXJpcScsIHJvbGU6ICdBbmltYXRvcicsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcsIGhvYmJ5OiAnQ2hlc3MnLCBob2JieUljb246ICdcdTI2NUUnLCB4OiAwLjIxLCB5OiAwLjY5IH0sXG4gICAgICB7IGlkOiAncjUnLCBuYW1lOiAnTm9yYScsIHJvbGU6ICdHYWxsZXJ5IEludGVybicsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcsIGhvYmJ5OiAnTXVzaWMnLCBob2JieUljb246ICdcdTI2NkEnLCB4OiAwLjMzLCB5OiAwLjY3IH0sXG4gICAgICAvLyBPYWt3b29kIFRlY2ggKDUgbm9kZXMpXG4gICAgICB7IGlkOiAnbzEnLCBuYW1lOiAnRGV2b24nLCByb2xlOiAnQXBwIEJ1aWxkZXInLCBjbHVzdGVySWQ6ICdvYWt3b29kJywgaG9iYnk6ICdDeWNsaW5nJywgaG9iYnlJY29uOiAnXHVEODNEXHVERUIyJywgeDogMC42NiwgeTogMC41MCB9LFxuICAgICAgeyBpZDogJ28yJywgbmFtZTogJ1ByaXlhJywgcm9sZTogJ1JvYm90aWNzIE1lbnRvcicsIGNsdXN0ZXJJZDogJ29ha3dvb2QnLCBob2JieTogJ0NoZXNzJywgaG9iYnlJY29uOiAnXHUyNjVFJywgeDogMC43NSwgeTogMC4zMyB9LFxuICAgICAgeyBpZDogJ28zJywgbmFtZTogJ1NhbScsIHJvbGU6ICdJVCBTdXBwb3J0JywgY2x1c3RlcklkOiAnb2Frd29vZCcsIGhvYmJ5OiAnTXVzaWMnLCBob2JieUljb246ICdcdTI2NkEnLCB4OiAwLjg0LCB5OiAwLjQ4IH0sXG4gICAgICB7IGlkOiAnbzQnLCBuYW1lOiAnRWxlbmEnLCByb2xlOiAnV2ViIERldicsIGNsdXN0ZXJJZDogJ29ha3dvb2QnLCBob2JieTogJ0dhcmRlbmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REYzRicsIHg6IDAuNzksIHk6IDAuNjkgfSxcbiAgICAgIHsgaWQ6ICdvNScsIG5hbWU6ICdLYWknLCByb2xlOiAnSGFyZHdhcmUgTGVhZCcsIGNsdXN0ZXJJZDogJ29ha3dvb2QnLCBob2JieTogJ1NrZXRjaGluZycsIGhvYmJ5SWNvbjogJ1x1MjcwRScsIHg6IDAuNjcsIHk6IDAuNjcgfSxcbiAgICBdLFxuICAgIHN0cm9uZ0VkZ2VzOiBbXG4gICAgICAvLyBSaXZlcmJlbmQgZGVuc2UgYm9uZGluZyBjbGlxdWVcbiAgICAgIHsgZnJvbTogJ3IxJywgdG86ICdyMicsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcgfSxcbiAgICAgIHsgZnJvbTogJ3IxJywgdG86ICdyMycsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcgfSxcbiAgICAgIHsgZnJvbTogJ3IxJywgdG86ICdyNCcsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcgfSxcbiAgICAgIHsgZnJvbTogJ3IxJywgdG86ICdyNScsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcgfSxcbiAgICAgIHsgZnJvbTogJ3IyJywgdG86ICdyMycsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcgfSxcbiAgICAgIHsgZnJvbTogJ3IzJywgdG86ICdyNCcsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcgfSxcbiAgICAgIHsgZnJvbTogJ3I0JywgdG86ICdyNScsIGNsdXN0ZXJJZDogJ3JpdmVyYmVuZCcgfSxcbiAgICAgIC8vIE9ha3dvb2QgZGVuc2UgYm9uZGluZyBjbGlxdWVcbiAgICAgIHsgZnJvbTogJ28xJywgdG86ICdvMicsIGNsdXN0ZXJJZDogJ29ha3dvb2QnIH0sXG4gICAgICB7IGZyb206ICdvMScsIHRvOiAnbzMnLCBjbHVzdGVySWQ6ICdvYWt3b29kJyB9LFxuICAgICAgeyBmcm9tOiAnbzEnLCB0bzogJ280JywgY2x1c3RlcklkOiAnb2Frd29vZCcgfSxcbiAgICAgIHsgZnJvbTogJ28xJywgdG86ICdvNScsIGNsdXN0ZXJJZDogJ29ha3dvb2QnIH0sXG4gICAgICB7IGZyb206ICdvMicsIHRvOiAnbzMnLCBjbHVzdGVySWQ6ICdvYWt3b29kJyB9LFxuICAgICAgeyBmcm9tOiAnbzMnLCB0bzogJ280JywgY2x1c3RlcklkOiAnb2Frd29vZCcgfSxcbiAgICAgIHsgZnJvbTogJ280JywgdG86ICdvNScsIGNsdXN0ZXJJZDogJ29ha3dvb2QnIH0sXG4gICAgXSxcbiAgICBvcHBvcnR1bml0aWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3BwX2Rlc2lnbicsXG4gICAgICAgIGxhYmVsOiAnRGVzaWduIEFwcHJlbnRpY2VzaGlwcycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdEZXNpZ24nLFxuICAgICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgICAgICBnbG93OiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuOCknLFxuICAgICAgICBzb3VyY2VOb2RlSWQ6ICdyMycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29wcF9jb2RpbmcnLFxuICAgICAgICBsYWJlbDogJ0NvZGluZyBJbnRlcm5zaGlwcycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdDb2RpbmcnLFxuICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICBnbG93OiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuOCknLFxuICAgICAgICBzb3VyY2VOb2RlSWQ6ICdvMycsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAyOiBUSEUgRUNITyBJU0xFUyAoMyBDbHVzdGVycywgMyBCcmlkZ2VzKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogMixcbiAgICBzbHVnOiAnZWNoby1pc2xlcycsXG4gICAgbmFtZTogJ1RoZSBFY2hvIElzbGVzJyxcbiAgICBkaXN0cmljdFRhZzogJ0Rpc3RyaWN0IDIgXHUwMEI3IFNtYWxsIFdvcmxkJyxcbiAgICBicmllZmluZzpcbiAgICAgICdUaHJlZSBzZXBhcmF0ZSBuZWlnaGJvcmhvb2RzIGVhY2ggY2lyY3VsYXRlIGEgdml0YWwgY2FyZWVyIGxlYWQuIERpc2NvdmVyIGhvdyBqdXN0IDMgd2VsbC1wbGFjZWQgYnJpZGdpbmcgbGlua3Mgc2xhc2ggSW5mb3JtYXRpb24gRGlzdGFuY2UgYWNyb3NzIHRoZSBlbnRpcmUgdG93biEnLFxuICAgIGJyaWRnZUJ1ZGdldDogMyxcbiAgICB0YXJnZXREaXN0YW5jZTogMi4yLFxuICAgIHRhcmdldFJlYWNoOiAxMDAsXG4gICAgdW5sb2NrZWRUb29sczogWyd3aXJlJ10sXG4gICAgYnVsbGV0aW5DaGFyZ2VzOiAwLFxuICAgIGludGVydmlld0NoYXJnZXM6IDAsXG4gICAgaW50cm9Db25jZXB0OiAnaW5mb19kaXN0YW5jZScsXG4gICAgY2x1c3RlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoYXJib3InLFxuICAgICAgICBuYW1lOiAnSGFyYm9yIFRyYWRlcycsXG4gICAgICAgIHN1YnRpdGxlOiAnU29sYXIgJiBDbGVhbiBFbmVyZ3knLFxuICAgICAgICBjb2xvcktleTogJ2N5YW4nLFxuICAgICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgICAgICBnbG93OiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzUpJyxcbiAgICAgICAgY3g6IDAuMjQsXG4gICAgICAgIGN5OiAwLjY4LFxuICAgICAgICByYWRpdXM6IDAuMTYsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21pZHRvd24nLFxuICAgICAgICBuYW1lOiAnTWlkdG93biBIZWFsdGgnLFxuICAgICAgICBzdWJ0aXRsZTogJ0NsaW5pYyAmIEJpbyBDYXJlZXJzJyxcbiAgICAgICAgY29sb3JLZXk6ICdlbWVyYWxkJyxcbiAgICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICAgICAgZ2xvdzogJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjM1KScsXG4gICAgICAgIGN4OiAwLjUwLFxuICAgICAgICBjeTogMC4yNyxcbiAgICAgICAgcmFkaXVzOiAwLjE2LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoaWxsc2lkZScsXG4gICAgICAgIG5hbWU6ICdIaWxsc2lkZSBNZWRpYScsXG4gICAgICAgIHN1YnRpdGxlOiAnUmFkaW8gJiBGaWxtIENyZXcnLFxuICAgICAgICBjb2xvcktleTogJ21hZ2VudGEnLFxuICAgICAgICBjb2xvcjogJyNmNDcyYjYnLFxuICAgICAgICBnbG93OiAncmdiYSgyNDQsIDExNCwgMTgyLCAwLjM1KScsXG4gICAgICAgIGN4OiAwLjc2LFxuICAgICAgICBjeTogMC42OCxcbiAgICAgICAgcmFkaXVzOiAwLjE2LFxuICAgICAgfSxcbiAgICBdLFxuICAgIG5vZGVzOiBbXG4gICAgICAvLyBIYXJib3IgKDQgbm9kZXMpXG4gICAgICB7IGlkOiAnaDEnLCBuYW1lOiAnQ2FybG9zJywgcm9sZTogJ1NvbGFyIFRlY2gnLCBjbHVzdGVySWQ6ICdoYXJib3InLCBob2JieTogJ1J1bm5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGQzMnLCB4OiAwLjMwLCB5OiAwLjYwIH0sXG4gICAgICB7IGlkOiAnaDInLCBuYW1lOiAnSmFkYScsIHJvbGU6ICdFbGVjdHJpY2lhbicsIGNsdXN0ZXJJZDogJ2hhcmJvcicsIGhvYmJ5OiAnTXVzaWMnLCBob2JieUljb246ICdcdTI2NkEnLCB4OiAwLjE3LCB5OiAwLjYwIH0sXG4gICAgICB7IGlkOiAnaDMnLCBuYW1lOiAnQmVuJywgcm9sZTogJ1dlbGRlcicsIGNsdXN0ZXJJZDogJ2hhcmJvcicsIGhvYmJ5OiAnQ2hlc3MnLCBob2JieUljb246ICdcdTI2NUUnLCB4OiAwLjE4LCB5OiAwLjc3IH0sXG4gICAgICB7IGlkOiAnaDQnLCBuYW1lOiAnQW1pbmEnLCByb2xlOiAnR3JpZCBQbGFubmVyJywgY2x1c3RlcklkOiAnaGFyYm9yJywgaG9iYnk6ICdHYXJkZW5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGM0YnLCB4OiAwLjMxLCB5OiAwLjc2IH0sXG4gICAgICAvLyBNaWR0b3duICg0IG5vZGVzKVxuICAgICAgeyBpZDogJ20xJywgbmFtZTogJ0RyLiBMaW4nLCByb2xlOiAnTnVyc2UgTGVhZCcsIGNsdXN0ZXJJZDogJ21pZHRvd24nLCBob2JieTogJ1J1bm5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGQzMnLCB4OiAwLjQzLCB5OiAwLjMzIH0sXG4gICAgICB7IGlkOiAnbTInLCBuYW1lOiAnT3dlbicsIHJvbGU6ICdMYWIgVGVjaCcsIGNsdXN0ZXJJZDogJ21pZHRvd24nLCBob2JieTogJ0NoZXNzJywgaG9iYnlJY29uOiAnXHUyNjVFJywgeDogMC41NywgeTogMC4zMyB9LFxuICAgICAgeyBpZDogJ20zJywgbmFtZTogJ1pvZScsIHJvbGU6ICdFTVQnLCBjbHVzdGVySWQ6ICdtaWR0b3duJywgaG9iYnk6ICdDeWNsaW5nJywgaG9iYnlJY29uOiAnXHVEODNEXHVERUIyJywgeDogMC40NCwgeTogMC4xOCB9LFxuICAgICAgeyBpZDogJ200JywgbmFtZTogJ01hdGVvJywgcm9sZTogJ1BoYXJtYWNpc3QnLCBjbHVzdGVySWQ6ICdtaWR0b3duJywgaG9iYnk6ICdHYXJkZW5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGM0YnLCB4OiAwLjU2LCB5OiAwLjE4IH0sXG4gICAgICAvLyBIaWxsc2lkZSAoNCBub2RlcylcbiAgICAgIHsgaWQ6ICdzMScsIG5hbWU6ICdIYW5hJywgcm9sZTogJ1NvdW5kIEVkaXRvcicsIGNsdXN0ZXJJZDogJ2hpbGxzaWRlJywgaG9iYnk6ICdNdXNpYycsIGhvYmJ5SWNvbjogJ1x1MjY2QScsIHg6IDAuNzAsIHk6IDAuNjAgfSxcbiAgICAgIHsgaWQ6ICdzMicsIG5hbWU6ICdNYXJjdXMnLCByb2xlOiAnUmVwb3J0ZXInLCBjbHVzdGVySWQ6ICdoaWxsc2lkZScsIGhvYmJ5OiAnQ3ljbGluZycsIGhvYmJ5SWNvbjogJ1x1RDgzRFx1REVCMicsIHg6IDAuODMsIHk6IDAuNjAgfSxcbiAgICAgIHsgaWQ6ICdzMycsIG5hbWU6ICdDaGxvZScsIHJvbGU6ICdQcm9kdWNlcicsIGNsdXN0ZXJJZDogJ2hpbGxzaWRlJywgaG9iYnk6ICdSdW5uaW5nJywgaG9iYnlJY29uOiAnXHVEODNDXHVERkMzJywgeDogMC44MiwgeTogMC43NyB9LFxuICAgICAgeyBpZDogJ3M0JywgbmFtZTogJ1JhdmknLCByb2xlOiAnQ2FtZXJhIE9wJywgY2x1c3RlcklkOiAnaGlsbHNpZGUnLCBob2JieTogJ1NrZXRjaGluZycsIGhvYmJ5SWNvbjogJ1x1MjcwRScsIHg6IDAuNjksIHk6IDAuNzYgfSxcbiAgICBdLFxuICAgIHN0cm9uZ0VkZ2VzOiBbXG4gICAgICAvLyBIYXJib3JcbiAgICAgIHsgZnJvbTogJ2gxJywgdG86ICdoMicsIGNsdXN0ZXJJZDogJ2hhcmJvcicgfSxcbiAgICAgIHsgZnJvbTogJ2gxJywgdG86ICdoMycsIGNsdXN0ZXJJZDogJ2hhcmJvcicgfSxcbiAgICAgIHsgZnJvbTogJ2gxJywgdG86ICdoNCcsIGNsdXN0ZXJJZDogJ2hhcmJvcicgfSxcbiAgICAgIHsgZnJvbTogJ2gyJywgdG86ICdoMycsIGNsdXN0ZXJJZDogJ2hhcmJvcicgfSxcbiAgICAgIHsgZnJvbTogJ2gzJywgdG86ICdoNCcsIGNsdXN0ZXJJZDogJ2hhcmJvcicgfSxcbiAgICAgIC8vIE1pZHRvd25cbiAgICAgIHsgZnJvbTogJ20xJywgdG86ICdtMicsIGNsdXN0ZXJJZDogJ21pZHRvd24nIH0sXG4gICAgICB7IGZyb206ICdtMScsIHRvOiAnbTMnLCBjbHVzdGVySWQ6ICdtaWR0b3duJyB9LFxuICAgICAgeyBmcm9tOiAnbTEnLCB0bzogJ200JywgY2x1c3RlcklkOiAnbWlkdG93bicgfSxcbiAgICAgIHsgZnJvbTogJ20yJywgdG86ICdtMycsIGNsdXN0ZXJJZDogJ21pZHRvd24nIH0sXG4gICAgICB7IGZyb206ICdtMicsIHRvOiAnbTQnLCBjbHVzdGVySWQ6ICdtaWR0b3duJyB9LFxuICAgICAgLy8gSGlsbHNpZGVcbiAgICAgIHsgZnJvbTogJ3MxJywgdG86ICdzMicsIGNsdXN0ZXJJZDogJ2hpbGxzaWRlJyB9LFxuICAgICAgeyBmcm9tOiAnczEnLCB0bzogJ3MzJywgY2x1c3RlcklkOiAnaGlsbHNpZGUnIH0sXG4gICAgICB7IGZyb206ICdzMScsIHRvOiAnczQnLCBjbHVzdGVySWQ6ICdoaWxsc2lkZScgfSxcbiAgICAgIHsgZnJvbTogJ3MyJywgdG86ICdzMycsIGNsdXN0ZXJJZDogJ2hpbGxzaWRlJyB9LFxuICAgICAgeyBmcm9tOiAnczMnLCB0bzogJ3M0JywgY2x1c3RlcklkOiAnaGlsbHNpZGUnIH0sXG4gICAgXSxcbiAgICBvcHBvcnR1bml0aWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3BwX2dyZWVuJyxcbiAgICAgICAgbGFiZWw6ICdHcmVlbiBFbmVyZ3kgR3JhbnRzJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0VuZXJneScsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICAgIGdsb3c6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC44KScsXG4gICAgICAgIHNvdXJjZU5vZGVJZDogJ2gyJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3BwX2hlYWx0aCcsXG4gICAgICAgIGxhYmVsOiAnQ2xpbmljIFNoYWRvd2luZycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdIZWFsdGgnLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICBnbG93OiAncmdiYSg1MiwgMjExLCAxNTMsIDAuOCknLFxuICAgICAgICBzb3VyY2VOb2RlSWQ6ICdtMycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29wcF9tZWRpYScsXG4gICAgICAgIGxhYmVsOiAnWW91dGggUmFkaW8gRmVsbG93c2hpcHMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnTWVkaWEnLFxuICAgICAgICBjb2xvcjogJyNmNDcyYjYnLFxuICAgICAgICBnbG93OiAncmdiYSgyNDQsIDExNCwgMTgyLCAwLjgpJyxcbiAgICAgICAgc291cmNlTm9kZUlkOiAnczInLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTEVWRUwgMzogU0tFUFRJQ0FMIFNVQlVSQlMgKEVjaG8gQ2hhbWJlciBSZXNpc3RhbmNlICsgV2FybSBJbnRyb2R1Y3Rpb25zKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogMyxcbiAgICBzbHVnOiAnc2tlcHRpY2FsLXN1YnVyYnMnLFxuICAgIG5hbWU6ICdTa2VwdGljYWwgU3VidXJicycsXG4gICAgZGlzdHJpY3RUYWc6ICdEaXN0cmljdCAzIFx1MDBCNyBFY2hvIENoYW1iZXJzJyxcbiAgICBicmllZmluZzpcbiAgICAgICdUd28gY2xpcXVlcyBoYXZlIEVjaG8gQ2hhbWJlciBSZXNpc3RhbmNlIChtYWdlbnRhIHNoaWVsZHMpIGFuZCByZWplY3QgY29sZCBsaW5rcy4gQWN0aXZhdGUgV2FybSBJbnRyb2R1Y3Rpb24gdG8gbWF0Y2ggc2hhcmVkIGhvYmJpZXMgYWNyb3NzIG5laWdoYm9yaG9vZHMhJyxcbiAgICBicmlkZ2VCdWRnZXQ6IDQsXG4gICAgdGFyZ2V0RGlzdGFuY2U6IDIuNixcbiAgICB0YXJnZXRSZWFjaDogMTAwLFxuICAgIHVubG9ja2VkVG9vbHM6IFsnd2lyZScsICd3YXJtX2ludHJvJ10sXG4gICAgYnVsbGV0aW5DaGFyZ2VzOiAwLFxuICAgIGludGVydmlld0NoYXJnZXM6IDAsXG4gICAgaW50cm9Db25jZXB0OiAnZWNob19jaGFtYmVyJyxcbiAgICBjbHVzdGVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NlZGFyJyxcbiAgICAgICAgbmFtZTogJ0NlZGFyIFBhcmsnLFxuICAgICAgICBzdWJ0aXRsZTogJ09wZW4gQ2l2aWMgVm9sdW50ZWVycycsXG4gICAgICAgIGNvbG9yS2V5OiAnY3lhbicsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICAgIGdsb3c6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4zNSknLFxuICAgICAgICBjeDogMC4yMixcbiAgICAgICAgY3k6IDAuMjcsXG4gICAgICAgIHJhZGl1czogMC4xNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb2xkbWlsbCcsXG4gICAgICAgIG5hbWU6ICdPbGQgTWlsbCBHdWlsZCcsXG4gICAgICAgIHN1YnRpdGxlOiAnU2tlcHRpY2FsIENyYWZ0IENsaXF1ZScsXG4gICAgICAgIGNvbG9yS2V5OiAnYW1iZXInLFxuICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICBnbG93OiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuMzUpJyxcbiAgICAgICAgY3g6IDAuNzgsXG4gICAgICAgIGN5OiAwLjI3LFxuICAgICAgICByYWRpdXM6IDAuMTQsXG4gICAgICAgIHJlc2lzdGFudDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3VuY3Jlc3QnLFxuICAgICAgICBuYW1lOiAnU3VuY3Jlc3QgQ28tb3AnLFxuICAgICAgICBzdWJ0aXRsZTogJ1VyYmFuIEdyb3dlcnMnLFxuICAgICAgICBjb2xvcktleTogJ2VtZXJhbGQnLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICBnbG93OiAncmdiYSg1MiwgMjExLCAxNTMsIDAuMzUpJyxcbiAgICAgICAgY3g6IDAuMjIsXG4gICAgICAgIGN5OiAwLjc2LFxuICAgICAgICByYWRpdXM6IDAuMTQsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3dlc3RnYXRlJyxcbiAgICAgICAgbmFtZTogJ1dlc3RnYXRlIFByZXAnLFxuICAgICAgICBzdWJ0aXRsZTogJ0luc3VsYXIgQWx1bW5pIENpcmNsZScsXG4gICAgICAgIGNvbG9yS2V5OiAnbWFnZW50YScsXG4gICAgICAgIGNvbG9yOiAnI2Y0NzJiNicsXG4gICAgICAgIGdsb3c6ICdyZ2JhKDI0NCwgMTE0LCAxODIsIDAuMzUpJyxcbiAgICAgICAgY3g6IDAuNzgsXG4gICAgICAgIGN5OiAwLjc2LFxuICAgICAgICByYWRpdXM6IDAuMTQsXG4gICAgICAgIHJlc2lzdGFudDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBub2RlczogW1xuICAgICAgLy8gQ2VkYXIgUGFya1xuICAgICAgeyBpZDogJ2MxJywgbmFtZTogJ05hZGlhJywgcm9sZTogJ0xpYnJhcmlhbicsIGNsdXN0ZXJJZDogJ2NlZGFyJywgaG9iYnk6ICdDaGVzcycsIGhvYmJ5SWNvbjogJ1x1MjY1RScsIHg6IDAuMzAsIHk6IDAuMjcgfSxcbiAgICAgIHsgaWQ6ICdjMicsIG5hbWU6ICdUaGVvJywgcm9sZTogJ1R1dG9yJywgY2x1c3RlcklkOiAnY2VkYXInLCBob2JieTogJ1J1bm5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGQzMnLCB4OiAwLjIyLCB5OiAwLjE4IH0sXG4gICAgICB7IGlkOiAnYzMnLCBuYW1lOiAnUm9zYScsIHJvbGU6ICdZb3V0aCBDb2FjaCcsIGNsdXN0ZXJJZDogJ2NlZGFyJywgaG9iYnk6ICdHYXJkZW5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGM0YnLCB4OiAwLjE0LCB5OiAwLjI4IH0sXG4gICAgICB7IGlkOiAnYzQnLCBuYW1lOiAnRWxpJywgcm9sZTogJ0Jvb2trZWVwZXInLCBjbHVzdGVySWQ6ICdjZWRhcicsIGhvYmJ5OiAnTXVzaWMnLCBob2JieUljb246ICdcdTI2NkEnLCB4OiAwLjIyLCB5OiAwLjM2IH0sXG4gICAgICAvLyBPbGQgTWlsbCBHdWlsZCAoUmVzaXN0YW50KVxuICAgICAgeyBpZDogJ2cxJywgbmFtZTogJ1ZpY3RvcicsIHJvbGU6ICdXb29kd29ya2VyJywgY2x1c3RlcklkOiAnb2xkbWlsbCcsIGhvYmJ5OiAnQ2hlc3MnLCBob2JieUljb246ICdcdTI2NUUnLCB4OiAwLjcwLCB5OiAwLjI3IH0sXG4gICAgICB7IGlkOiAnZzInLCBuYW1lOiAnR3dlbicsIHJvbGU6ICdNYWNoaW5pc3QnLCBjbHVzdGVySWQ6ICdvbGRtaWxsJywgaG9iYnk6ICdDeWNsaW5nJywgaG9iYnlJY29uOiAnXHVEODNEXHVERUIyJywgeDogMC43OCwgeTogMC4xOCB9LFxuICAgICAgeyBpZDogJ2czJywgbmFtZTogJ0FydGh1cicsIHJvbGU6ICdCbGFja3NtaXRoJywgY2x1c3RlcklkOiAnb2xkbWlsbCcsIGhvYmJ5OiAnTXVzaWMnLCBob2JieUljb246ICdcdTI2NkEnLCB4OiAwLjg2LCB5OiAwLjI4IH0sXG4gICAgICB7IGlkOiAnZzQnLCBuYW1lOiAnTWluYScsIHJvbGU6ICdKZXdlbGVyJywgY2x1c3RlcklkOiAnb2xkbWlsbCcsIGhvYmJ5OiAnUm9ib3RpY3MnLCBob2JieUljb246ICdcdTI2OTknLCB4OiAwLjc4LCB5OiAwLjM2IH0sXG4gICAgICAvLyBTdW5jcmVzdCBDby1vcFxuICAgICAgeyBpZDogJ3UxJywgbmFtZTogJ0NhbWlsYScsIHJvbGU6ICdCb3RhbmlzdCcsIGNsdXN0ZXJJZDogJ3N1bmNyZXN0JywgaG9iYnk6ICdHYXJkZW5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGM0YnLCB4OiAwLjMwLCB5OiAwLjc1IH0sXG4gICAgICB7IGlkOiAndTInLCBuYW1lOiAnTGlhbScsIHJvbGU6ICdDaGVmJywgY2x1c3RlcklkOiAnc3VuY3Jlc3QnLCBob2JieTogJ011c2ljJywgaG9iYnlJY29uOiAnXHUyNjZBJywgeDogMC4yMiwgeTogMC42NyB9LFxuICAgICAgeyBpZDogJ3UzJywgbmFtZTogJ1l1a2knLCByb2xlOiAnSHlkcm9wb25pY3MnLCBjbHVzdGVySWQ6ICdzdW5jcmVzdCcsIGhvYmJ5OiAnUm9ib3RpY3MnLCBob2JieUljb246ICdcdTI2OTknLCB4OiAwLjE0LCB5OiAwLjc3IH0sXG4gICAgICB7IGlkOiAndTQnLCBuYW1lOiAnRGFudGUnLCByb2xlOiAnTWFya2V0IExlYWQnLCBjbHVzdGVySWQ6ICdzdW5jcmVzdCcsIGhvYmJ5OiAnUnVubmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REZDMycsIHg6IDAuMjIsIHk6IDAuODUgfSxcbiAgICAgIC8vIFdlc3RnYXRlIFByZXAgKFJlc2lzdGFudClcbiAgICAgIHsgaWQ6ICd3MScsIG5hbWU6ICdDbGFpcmUnLCByb2xlOiAnRGViYXRlIENhcHQuJywgY2x1c3RlcklkOiAnd2VzdGdhdGUnLCBob2JieTogJ0dhcmRlbmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REYzRicsIHg6IDAuNzAsIHk6IDAuNzUgfSxcbiAgICAgIHsgaWQ6ICd3MicsIG5hbWU6ICdKdWxpYW4nLCByb2xlOiAnUm9ib3RpY3MgQ2FwJywgY2x1c3RlcklkOiAnd2VzdGdhdGUnLCBob2JieTogJ1JvYm90aWNzJywgaG9iYnlJY29uOiAnXHUyNjk5JywgeDogMC43OCwgeTogMC42NyB9LFxuICAgICAgeyBpZDogJ3czJywgbmFtZTogJ1NpZW5uYScsIHJvbGU6ICdTY2llbmNlIEZhaXInLCBjbHVzdGVySWQ6ICd3ZXN0Z2F0ZScsIGhvYmJ5OiAnUnVubmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REZDMycsIHg6IDAuODYsIHk6IDAuNzcgfSxcbiAgICAgIHsgaWQ6ICd3NCcsIG5hbWU6ICdOb2FoJywgcm9sZTogJ01lbnRvcicsIGNsdXN0ZXJJZDogJ3dlc3RnYXRlJywgaG9iYnk6ICdTa2V0Y2hpbmcnLCBob2JieUljb246ICdcdTI3MEUnLCB4OiAwLjc4LCB5OiAwLjg1IH0sXG4gICAgXSxcbiAgICBzdHJvbmdFZGdlczogW1xuICAgICAgeyBmcm9tOiAnYzEnLCB0bzogJ2MyJywgY2x1c3RlcklkOiAnY2VkYXInIH0sXG4gICAgICB7IGZyb206ICdjMScsIHRvOiAnYzMnLCBjbHVzdGVySWQ6ICdjZWRhcicgfSxcbiAgICAgIHsgZnJvbTogJ2MxJywgdG86ICdjNCcsIGNsdXN0ZXJJZDogJ2NlZGFyJyB9LFxuICAgICAgeyBmcm9tOiAnYzInLCB0bzogJ2MzJywgY2x1c3RlcklkOiAnY2VkYXInIH0sXG4gICAgICB7IGZyb206ICdjMycsIHRvOiAnYzQnLCBjbHVzdGVySWQ6ICdjZWRhcicgfSxcblxuICAgICAgeyBmcm9tOiAnZzEnLCB0bzogJ2cyJywgY2x1c3RlcklkOiAnb2xkbWlsbCcgfSxcbiAgICAgIHsgZnJvbTogJ2cxJywgdG86ICdnMycsIGNsdXN0ZXJJZDogJ29sZG1pbGwnIH0sXG4gICAgICB7IGZyb206ICdnMScsIHRvOiAnZzQnLCBjbHVzdGVySWQ6ICdvbGRtaWxsJyB9LFxuICAgICAgeyBmcm9tOiAnZzInLCB0bzogJ2czJywgY2x1c3RlcklkOiAnb2xkbWlsbCcgfSxcbiAgICAgIHsgZnJvbTogJ2czJywgdG86ICdnNCcsIGNsdXN0ZXJJZDogJ29sZG1pbGwnIH0sXG5cbiAgICAgIHsgZnJvbTogJ3UxJywgdG86ICd1MicsIGNsdXN0ZXJJZDogJ3N1bmNyZXN0JyB9LFxuICAgICAgeyBmcm9tOiAndTEnLCB0bzogJ3UzJywgY2x1c3RlcklkOiAnc3VuY3Jlc3QnIH0sXG4gICAgICB7IGZyb206ICd1MScsIHRvOiAndTQnLCBjbHVzdGVySWQ6ICdzdW5jcmVzdCcgfSxcbiAgICAgIHsgZnJvbTogJ3UyJywgdG86ICd1MycsIGNsdXN0ZXJJZDogJ3N1bmNyZXN0JyB9LFxuICAgICAgeyBmcm9tOiAndTMnLCB0bzogJ3U0JywgY2x1c3RlcklkOiAnc3VuY3Jlc3QnIH0sXG5cbiAgICAgIHsgZnJvbTogJ3cxJywgdG86ICd3MicsIGNsdXN0ZXJJZDogJ3dlc3RnYXRlJyB9LFxuICAgICAgeyBmcm9tOiAndzEnLCB0bzogJ3czJywgY2x1c3RlcklkOiAnd2VzdGdhdGUnIH0sXG4gICAgICB7IGZyb206ICd3MScsIHRvOiAndzQnLCBjbHVzdGVySWQ6ICd3ZXN0Z2F0ZScgfSxcbiAgICAgIHsgZnJvbTogJ3cyJywgdG86ICd3MycsIGNsdXN0ZXJJZDogJ3dlc3RnYXRlJyB9LFxuICAgICAgeyBmcm9tOiAndzMnLCB0bzogJ3c0JywgY2x1c3RlcklkOiAnd2VzdGdhdGUnIH0sXG4gICAgXSxcbiAgICBvcHBvcnR1bml0aWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3BwX2NyYWZ0JyxcbiAgICAgICAgbGFiZWw6ICdHdWlsZCBBcHByZW50aWNlc2hpcHMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnQ3JhZnQnLFxuICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICBnbG93OiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuOCknLFxuICAgICAgICBzb3VyY2VOb2RlSWQ6ICdnMycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29wcF9hZycsXG4gICAgICAgIGxhYmVsOiAnVXJiYW4gRmFybSBHcmFudHMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnRmFybScsXG4gICAgICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgICAgIGdsb3c6ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC44KScsXG4gICAgICAgIHNvdXJjZU5vZGVJZDogJ3UzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3BwX3N0ZW0nLFxuICAgICAgICBsYWJlbDogJ1NURU0gU2Nob2xhcnNoaXBzJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1NURU0nLFxuICAgICAgICBjb2xvcjogJyNmNDcyYjYnLFxuICAgICAgICBnbG93OiAncmdiYSgyNDQsIDExNCwgMTgyLCAwLjgpJyxcbiAgICAgICAgc291cmNlTm9kZUlkOiAndzMnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTEVWRUwgNDogTUVUUk8gR1JJRCAoNSBDbHVzdGVycyArIEFsbCBSZWFsLVdvcmxkIFRvb2xzKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogNCxcbiAgICBzbHVnOiAnbWV0cm8tZ3JpZCcsXG4gICAgbmFtZTogJ01ldHJvIEdyaWQnLFxuICAgIGRpc3RyaWN0VGFnOiAnRGlzdHJpY3QgNCBcdTAwQjcgRnVsbCBUb3duJyxcbiAgICBicmllZmluZzpcbiAgICAgICdDb25uZWN0IGFsbCBmaXZlIGRpc3RyaWN0cyBvZiBNZXRybyBHcmlkISBDb21iaW5lIFdhcm0gSW50cm9kdWN0aW9ucywgYSBDb21tdW5pdHkgQnVsbGV0aW4gaHViLCBhbmQgYW4gSW5mb3JtYXRpb25hbCBJbnRlcnZpZXcgdG8gdW5pdGUgdGhlIGVudGlyZSB0b3duLicsXG4gICAgYnJpZGdlQnVkZ2V0OiA1LFxuICAgIHRhcmdldERpc3RhbmNlOiAyLjgsXG4gICAgdGFyZ2V0UmVhY2g6IDEwMCxcbiAgICB1bmxvY2tlZFRvb2xzOiBbJ3dpcmUnLCAnd2FybV9pbnRybycsICdidWxsZXRpbicsICdpbnRlcnZpZXcnXSxcbiAgICBidWxsZXRpbkNoYXJnZXM6IDEsXG4gICAgaW50ZXJ2aWV3Q2hhcmdlczogMSxcbiAgICBpbnRyb0NvbmNlcHQ6ICdjaXZpY190b29scycsXG4gICAgY2x1c3RlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjaXZpYycsXG4gICAgICAgIG5hbWU6ICdDaXZpYyBDb3JlJyxcbiAgICAgICAgc3VidGl0bGU6ICdMaWJyYXJ5ICYgVG93biBIYWxsJyxcbiAgICAgICAgY29sb3JLZXk6ICdjeWFuJyxcbiAgICAgICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgZ2xvdzogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjM1KScsXG4gICAgICAgIGN4OiAwLjUwLFxuICAgICAgICBjeTogMC41MixcbiAgICAgICAgcmFkaXVzOiAwLjEzLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlYXN0c2lkZScsXG4gICAgICAgIG5hbWU6ICdFYXN0c2lkZSBNYWtlcnMnLFxuICAgICAgICBzdWJ0aXRsZTogJ0hhcmR3YXJlICYgM0QgUHJpbnQnLFxuICAgICAgICBjb2xvcktleTogJ2FtYmVyJyxcbiAgICAgICAgY29sb3I6ICcjZmJiZjI0JyxcbiAgICAgICAgZ2xvdzogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjM1KScsXG4gICAgICAgIGN4OiAwLjgyLFxuICAgICAgICBjeTogMC4yOCxcbiAgICAgICAgcmFkaXVzOiAwLjEzLFxuICAgICAgICByZXNpc3RhbnQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ25vcnRoYmF5JyxcbiAgICAgICAgbmFtZTogJ05vcnRoYmF5IEJpbycsXG4gICAgICAgIHN1YnRpdGxlOiAnTWFyaW5lICYgQ2xpbWF0ZSBMYWInLFxuICAgICAgICBjb2xvcktleTogJ2VtZXJhbGQnLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICBnbG93OiAncmdiYSg1MiwgMjExLCAxNTMsIDAuMzUpJyxcbiAgICAgICAgY3g6IDAuMTgsXG4gICAgICAgIGN5OiAwLjI4LFxuICAgICAgICByYWRpdXM6IDAuMTMsXG4gICAgICAgIHJlc2lzdGFudDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc291dGhwb3J0JyxcbiAgICAgICAgbmFtZTogJ1NvdXRocG9ydCBUcmFuc2l0JyxcbiAgICAgICAgc3VidGl0bGU6ICdMb2dpc3RpY3MgJiBFViBGbGVldCcsXG4gICAgICAgIGNvbG9yS2V5OiAndmlvbGV0JyxcbiAgICAgICAgY29sb3I6ICcjYTc4YmZhJyxcbiAgICAgICAgZ2xvdzogJ3JnYmEoMTY3LCAxMzksIDI1MCwgMC4zNSknLFxuICAgICAgICBjeDogMC4xOCxcbiAgICAgICAgY3k6IDAuNzYsXG4gICAgICAgIHJhZGl1czogMC4xMyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndXB0b3duJyxcbiAgICAgICAgbmFtZTogJ1VwdG93biBTdHVkaW9zJyxcbiAgICAgICAgc3VidGl0bGU6ICdHYW1lIERldiAmIE11c2ljJyxcbiAgICAgICAgY29sb3JLZXk6ICdtYWdlbnRhJyxcbiAgICAgICAgY29sb3I6ICcjZjQ3MmI2JyxcbiAgICAgICAgZ2xvdzogJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC4zNSknLFxuICAgICAgICBjeDogMC44MixcbiAgICAgICAgY3k6IDAuNzYsXG4gICAgICAgIHJhZGl1czogMC4xMyxcbiAgICAgICAgcmVzaXN0YW50OiB0cnVlLFxuICAgICAgfSxcbiAgICBdLFxuICAgIG5vZGVzOiBbXG4gICAgICAvLyBDaXZpYyBDb3JlIChjZW50ZXIpXG4gICAgICB7IGlkOiAndjEnLCBuYW1lOiAnQXZlcnknLCByb2xlOiAnVG93biBQbGFubmVyJywgY2x1c3RlcklkOiAnY2l2aWMnLCBob2JieTogJ0N5Y2xpbmcnLCBob2JieUljb246ICdcdUQ4M0RcdURFQjInLCB4OiAwLjQ0LCB5OiAwLjQ2IH0sXG4gICAgICB7IGlkOiAndjInLCBuYW1lOiAnSm9yZGFuJywgcm9sZTogJ0FyY2hpdmlzdCcsIGNsdXN0ZXJJZDogJ2NpdmljJywgaG9iYnk6ICdDaGVzcycsIGhvYmJ5SWNvbjogJ1x1MjY1RScsIHg6IDAuNTYsIHk6IDAuNDYgfSxcbiAgICAgIHsgaWQ6ICd2MycsIG5hbWU6ICdNZWknLCByb2xlOiAnWW91dGggQ29vcmQuJywgY2x1c3RlcklkOiAnY2l2aWMnLCBob2JieTogJ011c2ljJywgaG9iYnlJY29uOiAnXHUyNjZBJywgeDogMC41NiwgeTogMC41OCB9LFxuICAgICAgeyBpZDogJ3Y0JywgbmFtZTogJ09tYXInLCByb2xlOiAnVHJhbnNpdCBSZXAnLCBjbHVzdGVySWQ6ICdjaXZpYycsIGhvYmJ5OiAnUnVubmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REZDMycsIHg6IDAuNDQsIHk6IDAuNTggfSxcbiAgICAgIC8vIE5vcnRoYmF5IEJpbyAodG9wLWxlZnQsIFJlc2lzdGFudClcbiAgICAgIHsgaWQ6ICduMScsIG5hbWU6ICdEci4gUGF0ZWwnLCByb2xlOiAnRWNvbG9naXN0JywgY2x1c3RlcklkOiAnbm9ydGhiYXknLCBob2JieTogJ0N5Y2xpbmcnLCBob2JieUljb246ICdcdUQ4M0RcdURFQjInLCB4OiAwLjI0LCB5OiAwLjMxIH0sXG4gICAgICB7IGlkOiAnbjInLCBuYW1lOiAnVGVzc2EnLCByb2xlOiAnRGl2ZXInLCBjbHVzdGVySWQ6ICdub3J0aGJheScsIGhvYmJ5OiAnU2tldGNoaW5nJywgaG9iYnlJY29uOiAnXHUyNzBFJywgeDogMC4xMywgeTogMC4yMiB9LFxuICAgICAgeyBpZDogJ24zJywgbmFtZTogJ0h1Z28nLCByb2xlOiAnRGF0YSBBbmFseXN0JywgY2x1c3RlcklkOiAnbm9ydGhiYXknLCBob2JieTogJ1JvYm90aWNzJywgaG9iYnlJY29uOiAnXHUyNjk5JywgeDogMC4yMiwgeTogMC4xOCB9LFxuICAgICAgeyBpZDogJ240JywgbmFtZTogJ0xpbGEnLCByb2xlOiAnTGFiIEludGVybicsIGNsdXN0ZXJJZDogJ25vcnRoYmF5JywgaG9iYnk6ICdHYXJkZW5pbmcnLCBob2JieUljb246ICdcdUQ4M0NcdURGM0YnLCB4OiAwLjEzLCB5OiAwLjM0IH0sXG4gICAgICAvLyBFYXN0c2lkZSBNYWtlcnMgKHRvcC1yaWdodCwgUmVzaXN0YW50KVxuICAgICAgeyBpZDogJ2UxJywgbmFtZTogJ0tlbmppJywgcm9sZTogJ0NOQyBMZWFkJywgY2x1c3RlcklkOiAnZWFzdHNpZGUnLCBob2JieTogJ0NoZXNzJywgaG9iYnlJY29uOiAnXHUyNjVFJywgeDogMC43NiwgeTogMC4zMSB9LFxuICAgICAgeyBpZDogJ2UyJywgbmFtZTogJ0JyaWEnLCByb2xlOiAnUENCIERlc2lnbmVyJywgY2x1c3RlcklkOiAnZWFzdHNpZGUnLCBob2JieTogJ1JvYm90aWNzJywgaG9iYnlJY29uOiAnXHUyNjk5JywgeDogMC44NywgeTogMC4yMiB9LFxuICAgICAgeyBpZDogJ2UzJywgbmFtZTogJ0ZlbGl4Jywgcm9sZTogJ0ZhYnJpY2F0b3InLCBjbHVzdGVySWQ6ICdlYXN0c2lkZScsIGhvYmJ5OiAnUnVubmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REZDMycsIHg6IDAuNzgsIHk6IDAuMTggfSxcbiAgICAgIHsgaWQ6ICdlNCcsIG5hbWU6ICdaYXJhJywgcm9sZTogJzNEIE1vZGVsZXInLCBjbHVzdGVySWQ6ICdlYXN0c2lkZScsIGhvYmJ5OiAnU2tldGNoaW5nJywgaG9iYnlJY29uOiAnXHUyNzBFJywgeDogMC44NywgeTogMC4zNCB9LFxuICAgICAgLy8gU291dGhwb3J0IFRyYW5zaXQgKGJvdHRvbS1sZWZ0KVxuICAgICAgeyBpZDogJ3AxJywgbmFtZTogJ0RpZWdvJywgcm9sZTogJ0VWIE1lY2hhbmljJywgY2x1c3RlcklkOiAnc291dGhwb3J0JywgaG9iYnk6ICdSdW5uaW5nJywgaG9iYnlJY29uOiAnXHVEODNDXHVERkMzJywgeDogMC4yNCwgeTogMC43MiB9LFxuICAgICAgeyBpZDogJ3AyJywgbmFtZTogJ0dyYWNlJywgcm9sZTogJ0Rpc3BhdGNoZXInLCBjbHVzdGVySWQ6ICdzb3V0aHBvcnQnLCBob2JieTogJ0dhcmRlbmluZycsIGhvYmJ5SWNvbjogJ1x1RDgzQ1x1REYzRicsIHg6IDAuMTMsIHk6IDAuNjkgfSxcbiAgICAgIHsgaWQ6ICdwMycsIG5hbWU6ICdNYWxpaycsIHJvbGU6ICdEcm9uZSBQaWxvdCcsIGNsdXN0ZXJJZDogJ3NvdXRocG9ydCcsIGhvYmJ5OiAnUm9ib3RpY3MnLCBob2JieUljb246ICdcdTI2OTknLCB4OiAwLjEzLCB5OiAwLjgzIH0sXG4gICAgICB7IGlkOiAncDQnLCBuYW1lOiAnSXZ5Jywgcm9sZTogJ1JvdXRlIEFuYWx5c3QnLCBjbHVzdGVySWQ6ICdzb3V0aHBvcnQnLCBob2JieTogJ011c2ljJywgaG9iYnlJY29uOiAnXHUyNjZBJywgeDogMC4yNCwgeTogMC44NCB9LFxuICAgICAgLy8gVXB0b3duIFN0dWRpb3MgKGJvdHRvbS1yaWdodCwgUmVzaXN0YW50KVxuICAgICAgeyBpZDogJ3QxJywgbmFtZTogJ1NreWxhcicsIHJvbGU6ICdDb21wb3NlcicsIGNsdXN0ZXJJZDogJ3VwdG93bicsIGhvYmJ5OiAnTXVzaWMnLCBob2JieUljb246ICdcdTI2NkEnLCB4OiAwLjc2LCB5OiAwLjcyIH0sXG4gICAgICB7IGlkOiAndDInLCBuYW1lOiAnUm9oYW4nLCByb2xlOiAnR2FtZSBBcnRpc3QnLCBjbHVzdGVySWQ6ICd1cHRvd24nLCBob2JieTogJ1NrZXRjaGluZycsIGhvYmJ5SWNvbjogJ1x1MjcwRScsIHg6IDAuODcsIHk6IDAuNjkgfSxcbiAgICAgIHsgaWQ6ICd0MycsIG5hbWU6ICdGcmV5YScsIHJvbGU6ICdWb2ljZSBBY3RvcicsIGNsdXN0ZXJJZDogJ3VwdG93bicsIGhvYmJ5OiAnQ3ljbGluZycsIGhvYmJ5SWNvbjogJ1x1RDgzRFx1REVCMicsIHg6IDAuODcsIHk6IDAuODMgfSxcbiAgICAgIHsgaWQ6ICd0NCcsIG5hbWU6ICdDYWxlYicsIHJvbGU6ICdBdWRpbyBFbmcuJywgY2x1c3RlcklkOiAndXB0b3duJywgaG9iYnk6ICdDaGVzcycsIGhvYmJ5SWNvbjogJ1x1MjY1RScsIHg6IDAuNzYsIHk6IDAuODQgfSxcbiAgICBdLFxuICAgIHN0cm9uZ0VkZ2VzOiBbXG4gICAgICAvLyBDaXZpY1xuICAgICAgeyBmcm9tOiAndjEnLCB0bzogJ3YyJywgY2x1c3RlcklkOiAnY2l2aWMnIH0sXG4gICAgICB7IGZyb206ICd2MicsIHRvOiAndjMnLCBjbHVzdGVySWQ6ICdjaXZpYycgfSxcbiAgICAgIHsgZnJvbTogJ3YzJywgdG86ICd2NCcsIGNsdXN0ZXJJZDogJ2NpdmljJyB9LFxuICAgICAgeyBmcm9tOiAndjQnLCB0bzogJ3YxJywgY2x1c3RlcklkOiAnY2l2aWMnIH0sXG4gICAgICB7IGZyb206ICd2MScsIHRvOiAndjMnLCBjbHVzdGVySWQ6ICdjaXZpYycgfSxcbiAgICAgIC8vIE5vcnRoYmF5XG4gICAgICB7IGZyb206ICduMScsIHRvOiAnbjInLCBjbHVzdGVySWQ6ICdub3J0aGJheScgfSxcbiAgICAgIHsgZnJvbTogJ24xJywgdG86ICduMycsIGNsdXN0ZXJJZDogJ25vcnRoYmF5JyB9LFxuICAgICAgeyBmcm9tOiAnbjEnLCB0bzogJ240JywgY2x1c3RlcklkOiAnbm9ydGhiYXknIH0sXG4gICAgICB7IGZyb206ICduMicsIHRvOiAnbjMnLCBjbHVzdGVySWQ6ICdub3J0aGJheScgfSxcbiAgICAgIHsgZnJvbTogJ24yJywgdG86ICduNCcsIGNsdXN0ZXJJZDogJ25vcnRoYmF5JyB9LFxuICAgICAgLy8gRWFzdHNpZGVcbiAgICAgIHsgZnJvbTogJ2UxJywgdG86ICdlMicsIGNsdXN0ZXJJZDogJ2Vhc3RzaWRlJyB9LFxuICAgICAgeyBmcm9tOiAnZTEnLCB0bzogJ2UzJywgY2x1c3RlcklkOiAnZWFzdHNpZGUnIH0sXG4gICAgICB7IGZyb206ICdlMScsIHRvOiAnZTQnLCBjbHVzdGVySWQ6ICdlYXN0c2lkZScgfSxcbiAgICAgIHsgZnJvbTogJ2UyJywgdG86ICdlMycsIGNsdXN0ZXJJZDogJ2Vhc3RzaWRlJyB9LFxuICAgICAgeyBmcm9tOiAnZTInLCB0bzogJ2U0JywgY2x1c3RlcklkOiAnZWFzdHNpZGUnIH0sXG4gICAgICAvLyBTb3V0aHBvcnRcbiAgICAgIHsgZnJvbTogJ3AxJywgdG86ICdwMicsIGNsdXN0ZXJJZDogJ3NvdXRocG9ydCcgfSxcbiAgICAgIHsgZnJvbTogJ3AxJywgdG86ICdwMycsIGNsdXN0ZXJJZDogJ3NvdXRocG9ydCcgfSxcbiAgICAgIHsgZnJvbTogJ3AxJywgdG86ICdwNCcsIGNsdXN0ZXJJZDogJ3NvdXRocG9ydCcgfSxcbiAgICAgIHsgZnJvbTogJ3AyJywgdG86ICdwMycsIGNsdXN0ZXJJZDogJ3NvdXRocG9ydCcgfSxcbiAgICAgIHsgZnJvbTogJ3AzJywgdG86ICdwNCcsIGNsdXN0ZXJJZDogJ3NvdXRocG9ydCcgfSxcbiAgICAgIC8vIFVwdG93blxuICAgICAgeyBmcm9tOiAndDEnLCB0bzogJ3QyJywgY2x1c3RlcklkOiAndXB0b3duJyB9LFxuICAgICAgeyBmcm9tOiAndDEnLCB0bzogJ3QzJywgY2x1c3RlcklkOiAndXB0b3duJyB9LFxuICAgICAgeyBmcm9tOiAndDEnLCB0bzogJ3Q0JywgY2x1c3RlcklkOiAndXB0b3duJyB9LFxuICAgICAgeyBmcm9tOiAndDInLCB0bzogJ3QzJywgY2x1c3RlcklkOiAndXB0b3duJyB9LFxuICAgICAgeyBmcm9tOiAndDMnLCB0bzogJ3Q0JywgY2x1c3RlcklkOiAndXB0b3duJyB9LFxuICAgIF0sXG4gICAgb3Bwb3J0dW5pdGllczogW1xuICAgICAge1xuICAgICAgICBpZDogJ29wcF9iaW8nLFxuICAgICAgICBsYWJlbDogJ0NsaW1hdGUgTGFiIEludGVybnMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnQ2xpbWF0ZScsXG4gICAgICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgICAgIGdsb3c6ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC44KScsXG4gICAgICAgIHNvdXJjZU5vZGVJZDogJ24yJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3BwX21ha2VyJyxcbiAgICAgICAgbGFiZWw6ICdNYWtlcnNwYWNlIEdyYW50cycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdNYWtlcnMnLFxuICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICBnbG93OiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuOCknLFxuICAgICAgICBzb3VyY2VOb2RlSWQ6ICdlMicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29wcF9ldicsXG4gICAgICAgIGxhYmVsOiAnRVYgVGVjaCBUcmFpbmluZycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdUcmFuc2l0JyxcbiAgICAgICAgY29sb3I6ICcjYTc4YmZhJyxcbiAgICAgICAgZ2xvdzogJ3JnYmEoMTY3LCAxMzksIDI1MCwgMC44KScsXG4gICAgICAgIHNvdXJjZU5vZGVJZDogJ3AzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3BwX3N0dWRpbycsXG4gICAgICAgIGxhYmVsOiAnSW5kaWUgU3R1ZGlvIE1lbnRvcnMnLFxuICAgICAgICBzaG9ydExhYmVsOiAnU3R1ZGlvcycsXG4gICAgICAgIGNvbG9yOiAnI2Y0NzJiNicsXG4gICAgICAgIGdsb3c6ICdyZ2JhKDI0NCwgMTE0LCAxODIsIDAuOCknLFxuICAgICAgICBzb3VyY2VOb2RlSWQ6ICd0MicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHtcbiAgQnJpZGdlRWRnZSxcbiAgQ2FzY2FkZVBhY2tldCxcbiAgQ2x1c3RlckRlZixcbiAgRWNob1JpbmcsXG4gIEdyYXBoTWV0cmljcyxcbiAgTGV2ZWxEZWYsXG4gIE5vZGVEZWYsXG4gIFJlc2lzdGFuY2VGbGFzaCxcbiAgVG9vbElkLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQbGF5UmVjdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTdGF0ZSB7XG4gIGxldmVsOiBMZXZlbERlZjtcbiAgYnJpZGdlczogQnJpZGdlRWRnZVtdO1xuICBtZXRyaWNzOiBHcmFwaE1ldHJpY3M7XG4gIHRpbWU6IG51bWJlcjtcbiAgc2VsZWN0ZWROb2RlSWQ6IHN0cmluZyB8IG51bGw7XG4gIGhvdmVyZWROb2RlSWQ6IHN0cmluZyB8IG51bGw7XG4gIGhvdmVyZWRCcmlkZ2VJZDogc3RyaW5nIHwgbnVsbDtcbiAgZHJhZ2dpbmdGcm9tTm9kZUlkOiBzdHJpbmcgfCBudWxsO1xuICBwb2ludGVyWDogbnVtYmVyO1xuICBwb2ludGVyWTogbnVtYmVyO1xuICBhY3RpdmVUb29sOiBUb29sSWQ7XG4gIGNsZWFyZWRDbHVzdGVyczogU2V0PHN0cmluZz47XG4gIGJ1bGxldGluTm9kZUlkczogU2V0PHN0cmluZz47XG4gIGludGVydmlld2VkTm9kZXM6IFNldDxzdHJpbmc+O1xuICBjYXNjYWRlUGFja2V0czogQ2FzY2FkZVBhY2tldFtdO1xuICBlY2hvUmluZ3M6IEVjaG9SaW5nW107XG4gIHJlc2lzdGFuY2VGbGFzaGVzOiBSZXNpc3RhbmNlRmxhc2hbXTtcbiAgdHV0b3JpYWxIaWdobGlnaHRJZHM6IHN0cmluZ1tdO1xuICBpc1RvdWNoRGV2aWNlOiBib29sZWFuO1xuICBpc1RpdGxlU2NyZWVuOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgQW1iaWVudE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgR3JhcGhSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgcGxheVJlY3Q6IFBsYXlSZWN0ID0geyB4OiA0MCwgeTogOTAsIHc6IDEyMDAsIGg6IDU0MCB9O1xuICBwcml2YXRlIG1vdGVzOiBBbWJpZW50TW90ZVtdID0gW107XG4gIHByaXZhdGUgbm9kZVNjcmVlblBvcyA9IG5ldyBNYXA8c3RyaW5nLCB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+KCk7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICAvLyBTZWVkIGRldGVybWluaXN0aWMgYW1iaWVudCBib2tlaCBtb3Rlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzg7IGkrKykge1xuICAgICAgY29uc3QgczEgPSBNYXRoLnNpbihpICogMTIuOTg5OCkgKiA0Mzc1OC41NDUzO1xuICAgICAgY29uc3QgczIgPSBNYXRoLnNpbihpICogNzguMjMzKSAqIDQzNzU4LjU0NTM7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiBzMSAtIE1hdGguZmxvb3IoczEpLFxuICAgICAgICB5OiBzMiAtIE1hdGguZmxvb3IoczIpLFxuICAgICAgICByOiAxLjIgKyAoaSAlIDQpICogMC43NSxcbiAgICAgICAgdng6ICgoaSAlIDIgPT09IDAgPyAxIDogLTEpICogKDAuMDA0ICsgKGkgJSA1KSAqIDAuMDAxNSkpLFxuICAgICAgICB2eTogLTAuMDAzIC0gKGkgJSAzKSAqIDAuMDAyLFxuICAgICAgICBhbHBoYTogMC4xMiArIChpICUgNSkgKiAwLjA1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcmVzaXplKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCB0b3BJbnNldDogbnVtYmVyLCBib3R0b21JbnNldDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCBoZWlnaHQpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke3RoaXMuaGVpZ2h0fXB4YDtcblxuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgyMiwgTWF0aC5taW4oNjQsIHRoaXMud2lkdGggKiAwLjA1KSk7XG4gICAgY29uc3Qgc2FmZVRvcCA9IE1hdGgubWF4KDY4LCB0b3BJbnNldCArIDE4KTtcbiAgICBjb25zdCBzYWZlQm90dG9tID0gTWF0aC5tYXgoNjgsIGJvdHRvbUluc2V0ICsgMTgpO1xuICAgIHRoaXMucGxheVJlY3QgPSB7XG4gICAgICB4OiBwYWRYLFxuICAgICAgeTogc2FmZVRvcCxcbiAgICAgIHc6IE1hdGgubWF4KDI0MCwgdGhpcy53aWR0aCAtIHBhZFggKiAyKSxcbiAgICAgIGg6IE1hdGgubWF4KDIwMCwgdGhpcy5oZWlnaHQgLSBzYWZlVG9wIC0gc2FmZUJvdHRvbSksXG4gICAgfTtcbiAgfVxuXG4gIGdldE5vZGVSYWRpdXMoKTogbnVtYmVyIHtcbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbih0aGlzLnBsYXlSZWN0LncsIHRoaXMucGxheVJlY3QuaCk7XG4gICAgcmV0dXJuIE1hdGgubWF4KDEzLCBNYXRoLm1pbigyMCwgbWluRGltICogMC4wMzMpKTtcbiAgfVxuXG4gIGdldEhpdFJhZGl1cyhpc1RvdWNoOiBib29sZWFuKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgodGhpcy5nZXROb2RlUmFkaXVzKCkgKyAoaXNUb3VjaCA/IDE4IDogMTApLCBpc1RvdWNoID8gMjggOiAyMik7XG4gIH1cblxuICBwcm9qZWN0UG9pbnQobng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMucGxheVJlY3QueCArIG54ICogdGhpcy5wbGF5UmVjdC53LFxuICAgICAgeTogdGhpcy5wbGF5UmVjdC55ICsgbnkgKiB0aGlzLnBsYXlSZWN0LmgsXG4gICAgfTtcbiAgfVxuXG4gIGdldE5vZGVQb3NpdGlvbihub2RlOiBOb2RlRGVmKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBjYWNoZWQgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KG5vZGUuaWQpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgcmV0dXJuIHRoaXMucHJvamVjdFBvaW50KG5vZGUueCwgbm9kZS55KTtcbiAgfVxuXG4gIGhpdFRlc3ROb2RlKHB4OiBudW1iZXIsIHB5OiBudW1iZXIsIGxldmVsOiBMZXZlbERlZiwgaXNUb3VjaDogYm9vbGVhbik6IE5vZGVEZWYgfCBudWxsIHtcbiAgICBjb25zdCBoaXRSID0gdGhpcy5nZXRIaXRSYWRpdXMoaXNUb3VjaCk7XG4gICAgbGV0IGJlc3Q6IE5vZGVEZWYgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3RTcSA9IGhpdFIgKiBoaXRSO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiBsZXZlbC5ub2Rlcykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXROb2RlUG9zaXRpb24obm9kZSk7XG4gICAgICBjb25zdCBkeCA9IHB4IC0gcG9zLng7XG4gICAgICBjb25zdCBkeSA9IHB5IC0gcG9zLnk7XG4gICAgICBjb25zdCBkMiA9IGR4ICogZHggKyBkeSAqIGR5O1xuICAgICAgaWYgKGQyIDw9IGJlc3REaXN0U3EpIHtcbiAgICAgICAgYmVzdERpc3RTcSA9IGQyO1xuICAgICAgICBiZXN0ID0gbm9kZTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBoaXRUZXN0QnJpZGdlKFxuICAgIHB4OiBudW1iZXIsXG4gICAgcHk6IG51bWJlcixcbiAgICBicmlkZ2VzOiBCcmlkZ2VFZGdlW10sXG4gICAgaXNUb3VjaDogYm9vbGVhbixcbiAgKTogQnJpZGdlRWRnZSB8IG51bGwge1xuICAgIGNvbnN0IHRocmVzaG9sZCA9IGlzVG91Y2ggPyAyMCA6IDEzO1xuICAgIGxldCBiZXN0OiBCcmlkZ2VFZGdlIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gdGhyZXNob2xkO1xuXG4gICAgZm9yIChjb25zdCBiIG9mIGJyaWRnZXMpIHtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChiLmZyb20pO1xuICAgICAgY29uc3QgcDIgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KGIudG8pO1xuICAgICAgaWYgKCFwMSB8fCAhcDIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY3RybCA9IHRoaXMuZ2V0QnJpZGdlQ29udHJvbFBvaW50KHAxLCBwMik7XG5cbiAgICAgIC8vIFNhbXBsZSAxNiBwb2ludHMgYWxvbmcgcXVhZHJhdGljIEJlemllclxuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gMTU7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIDE2O1xuICAgICAgICBjb25zdCBieCA9ICgxIC0gdCkgKiAoMSAtIHQpICogcDEueCArIDIgKiAoMSAtIHQpICogdCAqIGN0cmwueCArIHQgKiB0ICogcDIueDtcbiAgICAgICAgY29uc3QgYnkgPSAoMSAtIHQpICogKDEgLSB0KSAqIHAxLnkgKyAyICogKDEgLSB0KSAqIHQgKiBjdHJsLnkgKyB0ICogdCAqIHAyLnk7XG4gICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHB4IC0gYngsIHB5IC0gYnkpO1xuICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICAgIGJlc3QgPSBiO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRCcmlkZ2VDb250cm9sUG9pbnQoXG4gICAgcDE6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSxcbiAgICBwMjogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9LFxuICApOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IG14ID0gKHAxLnggKyBwMi54KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChwMS55ICsgcDIueSkgKiAwLjU7XG4gICAgY29uc3QgZHggPSBwMi54IC0gcDEueDtcbiAgICBjb25zdCBkeSA9IHAyLnkgLSBwMS55O1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICAvLyBTbGlnaHQgY29uc2lzdGVudCB1cHdhcmQvb3V0d2FyZCBhcmNcbiAgICBjb25zdCBjdXJ2ZU9mZnNldCA9IE1hdGgubWluKDQ2LCBkaXN0ICogMC4xNCk7XG4gICAgY29uc3QgbnggPSAtZHkgLyBkaXN0O1xuICAgIGNvbnN0IG55ID0gZHggLyBkaXN0O1xuICAgIGNvbnN0IHNpZ24gPSBueSA8IDAgPyAxIDogLTE7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IG14ICsgbnggKiBjdXJ2ZU9mZnNldCAqIHNpZ24sXG4gICAgICB5OiBteSArIG55ICogY3VydmVPZmZzZXQgKiBzaWduLFxuICAgIH07XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIC8vIFVwZGF0ZSBjYWNoZWQgbm9kZSBzY3JlZW4gcG9zaXRpb25zICh3aXRoIGdlbnRsZSBvcmdhbmljIGZsb2F0KVxuICAgIHRoaXMubm9kZVNjcmVlblBvcy5jbGVhcigpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RhdGUubGV2ZWwubm9kZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IG5vZGUgPSBzdGF0ZS5sZXZlbC5ub2Rlc1tpXTtcbiAgICAgIGNvbnN0IGJhc2UgPSB0aGlzLnByb2plY3RQb2ludChub2RlLngsIG5vZGUueSk7XG4gICAgICBjb25zdCBmbG9hdFggPSBNYXRoLnNpbihzdGF0ZS50aW1lICogMC44NSArIGkgKiAxLjcpICogMi4yO1xuICAgICAgY29uc3QgZmxvYXRZID0gTWF0aC5jb3Moc3RhdGUudGltZSAqIDAuNzIgKyBpICogMi4xKSAqIDIuMjtcbiAgICAgIHRoaXMubm9kZVNjcmVlblBvcy5zZXQobm9kZS5pZCwgeyB4OiBiYXNlLnggKyBmbG9hdFgsIHk6IGJhc2UueSArIGZsb2F0WSB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdCYWNrZHJvcChjdHgsIHN0YXRlLnRpbWUpO1xuICAgIHRoaXMuZHJhd0NsdXN0ZXJzKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd1N0cm9uZ0VkZ2VzKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd0VjaG9SaW5ncyhjdHgsIHN0YXRlLmVjaG9SaW5ncyk7XG4gICAgdGhpcy5kcmF3QnJpZGdlcyhjdHgsIHN0YXRlKTtcbiAgICB0aGlzLmRyYXdEcmFnT3JTZWxlY3RQcmV2aWV3KGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd0Nhc2NhZGVQYWNrZXRzKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd05vZGVzKGN0eCwgc3RhdGUpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tkcm9wKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBEZWVwIGx1bWlub3VzIG1pZG5pZ2h0IG5hdnkgZ3JhZGllbnRcbiAgICBjb25zdCBiZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNDUsXG4gICAgICAyMCxcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNzgsXG4gICAgKTtcbiAgICBiZy5hZGRDb2xvclN0b3AoMCwgJyMwZjFkMzgnKTtcbiAgICBiZy5hZGRDb2xvclN0b3AoMC41NSwgJyMwOTEyMjUnKTtcbiAgICBiZy5hZGRDb2xvclN0b3AoMSwgJyMwNTBhMTYnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIFN1YnRsZSB0b3BvbG9naWNhbCBncmlkIGRvdHNcbiAgICBjb25zdCBncmlkU3BhY2luZyA9IDQ0O1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE4NSwgMjU1LCAwLjA4NSknO1xuICAgIGZvciAobGV0IHggPSBncmlkU3BhY2luZyAqIDAuNTsgeCA8IHRoaXMud2lkdGg7IHggKz0gZ3JpZFNwYWNpbmcpIHtcbiAgICAgIGZvciAobGV0IHkgPSBncmlkU3BhY2luZyAqIDAuNTsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IGdyaWRTcGFjaW5nKSB7XG4gICAgICAgIGN0eC5maWxsUmVjdCh4LCB5LCAxLjUsIDEuNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGNvbmNlbnRyaWMgcmFkYXIgcmluZ3MgaW4gYmFja2dyb3VuZCBjZW50ZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBjeCA9IHRoaXMucGxheVJlY3QueCArIHRoaXMucGxheVJlY3QudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMucGxheVJlY3QueSArIHRoaXMucGxheVJlY3QuaCAqIDAuNTtcbiAgICBjb25zdCBtYXhSID0gTWF0aC5taW4odGhpcy5wbGF5UmVjdC53LCB0aGlzLnBsYXlSZWN0LmgpICogMC41NTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSAzOyBpKyspIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCAobWF4UiAvIDMpICogaSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxvYXRpbmcgYW1iaWVudCBib2tlaCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCBteCA9ICgobS54ICsgdGltZSAqIG0udngpICUgMSArIDEpICUgMTtcbiAgICAgIGNvbnN0IG15ID0gKChtLnkgKyB0aW1lICogbS52eSkgJSAxICsgMSkgJSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhteCAqIHRoaXMud2lkdGgsIG15ICogdGhpcy5oZWlnaHQsIG0uciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDEyNSwgMjExLCAyNTIsICR7bS5hbHBoYX0pYDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2x1c3RlcnMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IG1pblBsYXkgPSBNYXRoLm1pbih0aGlzLnBsYXlSZWN0LncsIHRoaXMucGxheVJlY3QuaCk7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gdGhpcy53aWR0aCA8IDY4MDtcblxuICAgIGZvciAoY29uc3QgY2x1c3RlciBvZiBzdGF0ZS5sZXZlbC5jbHVzdGVycykge1xuICAgICAgY29uc3QgY2VudGVyID0gdGhpcy5wcm9qZWN0UG9pbnQoY2x1c3Rlci5jeCwgY2x1c3Rlci5jeSk7XG4gICAgICAvLyBDb21wdXRlIGJvdW5kaW5nIHJhZGl1cyBhcm91bmQgdGhpcyBjbHVzdGVyJ3MgYWN0dWFsIHByb2plY3RlZCBub2Rlc1xuICAgICAgbGV0IG1heE5vZGVEaXN0ID0gbWluUGxheSAqIGNsdXN0ZXIucmFkaXVzICogMC43MjtcbiAgICAgIGxldCBtaW5Ob2RlWSA9IGNlbnRlci55O1xuICAgICAgZm9yIChjb25zdCBuIG9mIHN0YXRlLmxldmVsLm5vZGVzKSB7XG4gICAgICAgIGlmIChuLmNsdXN0ZXJJZCAhPT0gY2x1c3Rlci5pZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0Tm9kZVBvc2l0aW9uKG4pO1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChwb3MueCAtIGNlbnRlci54LCBwb3MueSAtIGNlbnRlci55KTtcbiAgICAgICAgaWYgKGQgPiBtYXhOb2RlRGlzdCkgbWF4Tm9kZURpc3QgPSBkO1xuICAgICAgICBpZiAocG9zLnkgPCBtaW5Ob2RlWSkgbWluTm9kZVkgPSBwb3MueTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGhhbG9SID0gbWF4Tm9kZURpc3QgKyB0aGlzLmdldE5vZGVSYWRpdXMoKSArIChpc0NvbXBhY3QgPyAyMCA6IDI4KTtcblxuICAgICAgLy8gU29mdCByYWRpYWwgbmVpZ2hib3Job29kIGF1cmFcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICAgIGNlbnRlci54LFxuICAgICAgICBjZW50ZXIueSxcbiAgICAgICAgaGFsb1IgKiAwLjEsXG4gICAgICAgIGNlbnRlci54LFxuICAgICAgICBjZW50ZXIueSxcbiAgICAgICAgaGFsb1IgKiAxLjE4LFxuICAgICAgKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGNsdXN0ZXIuZ2xvdyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjY4LCBjbHVzdGVyLmdsb3cucmVwbGFjZSgnMC4zNScsICcwLjExJykpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwgMCwgMCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjZW50ZXIueCwgY2VudGVyLnksIGhhbG9SICogMS4xOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gU3VidGxlIGRhc2hlZCBuZWlnaGJvcmhvb2QgcGVyaW1ldGVyXG4gICAgICBjb25zdCBpc1Jlc2lzdGFudCA9XG4gICAgICAgIEJvb2xlYW4oY2x1c3Rlci5yZXNpc3RhbnQpICYmICFzdGF0ZS5jbGVhcmVkQ2x1c3RlcnMuaGFzKGNsdXN0ZXIuaWQpO1xuICAgICAgY29uc3QgZmxhc2ggPSBzdGF0ZS5yZXNpc3RhbmNlRmxhc2hlcy5maW5kKChmKSA9PiBmLmNsdXN0ZXJJZCA9PT0gY2x1c3Rlci5pZCk7XG4gICAgICBjb25zdCBmbGFzaFN0cmVuZ3RoID0gZmxhc2ggPyBmbGFzaC50aW1lciAvIGZsYXNoLm1heFRpbWVyIDogMDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGlmIChpc1Jlc2lzdGFudCkge1xuICAgICAgICAvLyBFY2hvIENoYW1iZXIgUmVzaXN0YW5jZSBwdWxzaW5nIG1hZ2VudGEgYmFycmllciByaW5nIVxuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNjUgKyBNYXRoLnNpbihzdGF0ZS50aW1lICogMy40KSAqIDAuMjU7XG4gICAgICAgIGN0eC50cmFuc2xhdGUoY2VudGVyLngsIGNlbnRlci55KTtcbiAgICAgICAgY3R4LnJvdGF0ZShzdGF0ZS50aW1lICogMC4xOCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICAgICAgZmxhc2hTdHJlbmd0aCA+IDBcbiAgICAgICAgICAgID8gYHJnYmEoMjU1LCA5MiwgMTM4LCAkezAuNyArIGZsYXNoU3RyZW5ndGggKiAwLjN9KWBcbiAgICAgICAgICAgIDogYHJnYmEoMjQ0LCAxMTQsIDE4MiwgJHtwdWxzZX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IGZsYXNoU3RyZW5ndGggPiAwID8gMy41IDogMi4yO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzEwLCA3XSk7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZjQzZjVlJztcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSBmbGFzaFN0cmVuZ3RoID4gMCA/IDIyIDogMTI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBoYWxvUiArIChmbGFzaFN0cmVuZ3RoID4gMCA/IE1hdGguc2luKGZsYXNoU3RyZW5ndGggKiAyOCkgKiAzIDogMCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY2x1c3Rlci5jb2xvcjtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yMjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNl0pO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoY2VudGVyLngsIGNlbnRlci55LCBoYWxvUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBDbHVzdGVyIHRpdGxlIHBpbGwgYWJvdmUgdG9wLW1vc3Qgbm9kZSBvZiBjbHVzdGVyXG4gICAgICBjb25zdCBsYWJlbFkgPSBNYXRoLm1heCh0aGlzLnBsYXlSZWN0LnkgKyA4LCBtaW5Ob2RlWSAtIHRoaXMuZ2V0Tm9kZVJhZGl1cygpIC0gKGlzQ29tcGFjdCA/IDIyIDogMjgpKTtcbiAgICAgIHRoaXMuZHJhd0NsdXN0ZXJIZWFkZXIoY3R4LCBjbHVzdGVyLCBjZW50ZXIueCwgbGFiZWxZLCBpc1Jlc2lzdGFudCwgaXNDb21wYWN0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDbHVzdGVySGVhZGVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGNsdXN0ZXI6IENsdXN0ZXJEZWYsXG4gICAgY3g6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgaXNSZXNpc3RhbnQ6IGJvb2xlYW4sXG4gICAgaXNDb21wYWN0OiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGZvbnRTaXplID0gaXNDb21wYWN0ID8gMTEgOiAxMztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtmb250U2l6ZX1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjb25zdCB0ZXh0ID0gaXNSZXNpc3RhbnQgPyBgXHVEODNEXHVERUUxICR7Y2x1c3Rlci5uYW1lLnRvVXBwZXJDYXNlKCl9YCA6IGNsdXN0ZXIubmFtZS50b1VwcGVyQ2FzZSgpO1xuICAgIGNvbnN0IG1ldHJpY3MgPSBjdHgubWVhc3VyZVRleHQodGV4dCk7XG4gICAgY29uc3QgcGFkWCA9IGlzQ29tcGFjdCA/IDggOiAxMTtcbiAgICBjb25zdCBwaWxsVyA9IG1ldHJpY3Mud2lkdGggKyBwYWRYICogMjtcbiAgICBjb25zdCBwaWxsSCA9IGlzQ29tcGFjdCA/IDIwIDogMjQ7XG4gICAgY29uc3QgeCA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbih0aGlzLndpZHRoIC0gcGlsbFcgLSAxMiwgY3ggLSBwaWxsVyAqIDAuNSkpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcsIDE0LCAyOCwgMC44NCknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzUmVzaXN0YW50ID8gJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC44KScgOiBjbHVzdGVyLmNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5IC0gcGlsbEggKiAwLjUsIHBpbGxXLCBwaWxsSCwgOTk5KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBpc1Jlc2lzdGFudCA/ICcjZmRhNGFmJyA6ICcjZjFmNWY5JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCh0ZXh0LCB4ICsgcGlsbFcgKiAwLjUsIHkgKyAwLjUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdHJvbmdFZGdlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY2x1c3Rlck1hcCA9IG5ldyBNYXAoc3RhdGUubGV2ZWwuY2x1c3RlcnMubWFwKChjKSA9PiBbYy5pZCwgY10pKTtcblxuICAgIGZvciAoY29uc3QgZWRnZSBvZiBzdGF0ZS5sZXZlbC5zdHJvbmdFZGdlcykge1xuICAgICAgY29uc3QgcDEgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KGVkZ2UuZnJvbSk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQoZWRnZS50byk7XG4gICAgICBpZiAoIXAxIHx8ICFwMikgY29udGludWU7XG4gICAgICBjb25zdCBjbHVzdGVyID0gY2x1c3Rlck1hcC5nZXQoZWRnZS5jbHVzdGVySWQpO1xuICAgICAgY29uc3QgY29sb3IgPSBjbHVzdGVyPy5jb2xvciA/PyAnIzM4YmRmOCc7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMzQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocDEueCwgcDEueSk7XG4gICAgICBjdHgubGluZVRvKHAyLngsIHAyLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHN1YnRsZSB0cmFwcGVkLWxlYWQgYm91bmNpbmcgcHVsc2VzIGluc2lkZSBpc29sYXRlZCBjbHVzdGVyc1xuICAgIGZvciAoY29uc3Qgb3BwIG9mIHN0YXRlLmxldmVsLm9wcG9ydHVuaXRpZXMpIHtcbiAgICAgIGNvbnN0IHNyY05vZGUgPSBzdGF0ZS5sZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBvcHAuc291cmNlTm9kZUlkKTtcbiAgICAgIGlmICghc3JjTm9kZSkgY29udGludWU7XG4gICAgICAvLyBDaGVjayBpZiB0aGlzIG9wcG9ydHVuaXR5IGhhcyBlc2NhcGVkIGl0cyBob21lIGNsdXN0ZXJcbiAgICAgIGNvbnN0IGVzY2FwZWQgPSBzdGF0ZS5sZXZlbC5ub2Rlcy5zb21lKFxuICAgICAgICAobikgPT5cbiAgICAgICAgICBuLmNsdXN0ZXJJZCAhPT0gc3JjTm9kZS5jbHVzdGVySWQgJiZcbiAgICAgICAgICBzdGF0ZS5tZXRyaWNzLm5vZGVPcHBvcnR1bml0aWVzLmdldChuLmlkKT8uaGFzKG9wcC5pZCksXG4gICAgICApO1xuICAgICAgaWYgKGVzY2FwZWQpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBjbHVzdGVyRWRnZXMgPSBzdGF0ZS5sZXZlbC5zdHJvbmdFZGdlcy5maWx0ZXIoXG4gICAgICAgIChlKSA9PiBlLmNsdXN0ZXJJZCA9PT0gc3JjTm9kZS5jbHVzdGVySWQsXG4gICAgICApO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNYXRoLm1pbigzLCBjbHVzdGVyRWRnZXMubGVuZ3RoKTsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGUgPSBjbHVzdGVyRWRnZXNbaV07XG4gICAgICAgIGNvbnN0IHAxID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChlLmZyb20pO1xuICAgICAgICBjb25zdCBwMiA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQoZS50byk7XG4gICAgICAgIGlmICghcDEgfHwgIXAyKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgdCA9IChzdGF0ZS50aW1lICogMC42NSArIGkgKiAwLjMzKSAlIDE7XG4gICAgICAgIGNvbnN0IHB4ID0gcDEueCArIChwMi54IC0gcDEueCkgKiB0O1xuICAgICAgICBjb25zdCBweSA9IHAxLnkgKyAocDIueSAtIHAxLnkpICogdDtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IG9wcC5jb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gb3BwLmNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RWNob1JpbmdzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByaW5nczogRWNob1JpbmdbXSk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcmluZyBvZiByaW5ncykge1xuICAgICAgaWYgKHJpbmcuYWxwaGEgPD0gMC4wMSkgY29udGludWU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcmluZy5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHJpbmcuYWxwaGE7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocmluZy54LCByaW5nLnksIHJpbmcucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JyaWRnZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYiBvZiBzdGF0ZS5icmlkZ2VzKSB7XG4gICAgICBjb25zdCBwMSA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQoYi5mcm9tKTtcbiAgICAgIGNvbnN0IHAyID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChiLnRvKTtcbiAgICAgIGlmICghcDEgfHwgIXAyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGN0cmwgPSB0aGlzLmdldEJyaWRnZUNvbnRyb2xQb2ludChwMSwgcDIpO1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gc3RhdGUuaG92ZXJlZEJyaWRnZUlkID09PSBiLmlkO1xuXG4gICAgICBjb25zdCBwcmltYXJ5Q29sb3IgPSBiLmlzV2FybUludHJvID8gJyNmYmJmMjQnIDogJyNlMGYyZmUnO1xuICAgICAgY29uc3QgZ2xvd0NvbG9yID0gYi5pc1dhcm1JbnRybyA/ICcjZjU5ZTBiJyA6ICcjMzhiZGY4JztcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIC8vIE91dGVyIHNvZnQgZ2xvd1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNIb3ZlcmVkID8gJyNmYjcxODUnIDogZ2xvd0NvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gaXNIb3ZlcmVkID8gMC41NSA6IDAuMzI7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNIb3ZlcmVkID8gMTAgOiA4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGN0cmwueCwgY3RybC55LCBwMi54LCBwMi55KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQ29yZSBkYXNoZWQgbHVtaW5vdXMgd2Vhay10aWUgYXJjXG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjk2O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNIb3ZlcmVkID8gJyNmZGE0YWYnIDogcHJpbWFyeUNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzSG92ZXJlZCA/IDMuNCA6IDIuODtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbMTAsIDZdKTtcbiAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC1zdGF0ZS50aW1lICogMjg7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBpc0hvdmVyZWQgPyAnI2ZiNzE4NScgOiBnbG93Q29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGN0cmwueCwgY3RybC55LCBwMi54LCBwMi55KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIC8vIFRyYXZlbGluZyBzcGFyayBiZWFkIGFsb25nIHRoZSBicmlkZ2VcbiAgICAgIGNvbnN0IHQgPSAoc3RhdGUudGltZSAqIDAuNDUgKyBiLmNyZWF0ZWRBdCAqIDAuMTMpICUgMTtcbiAgICAgIGNvbnN0IHN4ID0gKDEgLSB0KSAqICgxIC0gdCkgKiBwMS54ICsgMiAqICgxIC0gdCkgKiB0ICogY3RybC54ICsgdCAqIHQgKiBwMi54O1xuICAgICAgY29uc3Qgc3kgPSAoMSAtIHQpICogKDEgLSB0KSAqIHAxLnkgKyAyICogKDEgLSB0KSAqIHQgKiBjdHJsLnkgKyB0ICogdCAqIHAyLnk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gTWlkcG9pbnQgYmFkZ2UgKFdhcm0gSW50cm8gc3RhciBvciBob3Zlci10by1yZW1vdmUgWClcbiAgICAgIGNvbnN0IG10ID0gMC41O1xuICAgICAgY29uc3QgbXggPSAoMSAtIG10KSAqICgxIC0gbXQpICogcDEueCArIDIgKiAoMSAtIG10KSAqIG10ICogY3RybC54ICsgbXQgKiBtdCAqIHAyLng7XG4gICAgICBjb25zdCBteSA9ICgxIC0gbXQpICogKDEgLSBtdCkgKiBwMS55ICsgMiAqICgxIC0gbXQpICogbXQgKiBjdHJsLnkgKyBtdCAqIG10ICogcDIueTtcblxuICAgICAgaWYgKGlzSG92ZXJlZCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTM2LCAxOSwgNTUsIDAuOTIpJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZGE0YWYnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMobXgsIG15LCAxMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCdcdTAwRDcnLCBteCwgbXkgKyAwLjUpO1xuICAgICAgfSBlbHNlIGlmIChiLmlzV2FybUludHJvKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMjAsIDUzLCAxNSwgMC45MiknO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhteCwgbXksIDEwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmVmMDhhJztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggc2Fucy1zZXJpZic7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQoJ1x1MjYwNScsIG14LCBteSArIDAuNSk7XG4gICAgICB9XG5cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHJhZ09yU2VsZWN0UHJldmlldyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3Qgc291cmNlSWQgPSBzdGF0ZS5kcmFnZ2luZ0Zyb21Ob2RlSWQgPz8gc3RhdGUuc2VsZWN0ZWROb2RlSWQ7XG4gICAgaWYgKCFzb3VyY2VJZCB8fCBzdGF0ZS5hY3RpdmVUb29sID09PSAnYnVsbGV0aW4nIHx8IHN0YXRlLmFjdGl2ZVRvb2wgPT09ICdpbnRlcnZpZXcnKSByZXR1cm47XG4gICAgY29uc3Qgc291cmNlTm9kZSA9IHN0YXRlLmxldmVsLm5vZGVzLmZpbmQoKG4pID0+IG4uaWQgPT09IHNvdXJjZUlkKTtcbiAgICBjb25zdCBwMSA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQoc291cmNlSWQpO1xuICAgIGlmICghc291cmNlTm9kZSB8fCAhcDEpIHJldHVybjtcblxuICAgIGxldCB0YXJnZXRQb3MgPSB7IHg6IHN0YXRlLnBvaW50ZXJYLCB5OiBzdGF0ZS5wb2ludGVyWSB9O1xuICAgIGxldCB0YXJnZXROb2RlOiBOb2RlRGVmIHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKHN0YXRlLmhvdmVyZWROb2RlSWQgJiYgc3RhdGUuaG92ZXJlZE5vZGVJZCAhPT0gc291cmNlSWQpIHtcbiAgICAgIHRhcmdldE5vZGUgPSBzdGF0ZS5sZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBzdGF0ZS5ob3ZlcmVkTm9kZUlkKSA/PyBudWxsO1xuICAgICAgY29uc3QgaHAgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KHN0YXRlLmhvdmVyZWROb2RlSWQpO1xuICAgICAgaWYgKGhwKSB0YXJnZXRQb3MgPSBocDtcbiAgICB9XG5cbiAgICAvLyBPbmx5IGRyYXcgcHJldmlldyBsaW5lIHdoZW4gYWN0aXZlbHkgZHJhZ2dpbmcgT1Igd2hlbiBob3ZlcmluZyBhIHRhcmdldCBub2RlIHdoaWxlIHNlbGVjdGVkXG4gICAgaWYgKCFzdGF0ZS5kcmFnZ2luZ0Zyb21Ob2RlSWQgJiYgIXRhcmdldE5vZGUpIHJldHVybjtcblxuICAgIGxldCBzdHJva2VDb2xvciA9ICcjN2RkM2ZjJztcbiAgICBpZiAodGFyZ2V0Tm9kZSkge1xuICAgICAgaWYgKHRhcmdldE5vZGUuY2x1c3RlcklkID09PSBzb3VyY2VOb2RlLmNsdXN0ZXJJZCkge1xuICAgICAgICBzdHJva2VDb2xvciA9ICcjZmI3MTg1JztcbiAgICAgIH0gZWxzZSBpZiAoXG4gICAgICAgIHN0YXRlLmxldmVsLnVubG9ja2VkVG9vbHMuaW5jbHVkZXMoJ3dhcm1faW50cm8nKSAmJlxuICAgICAgICB0YXJnZXROb2RlLmhvYmJ5ID09PSBzb3VyY2VOb2RlLmhvYmJ5XG4gICAgICApIHtcbiAgICAgICAgc3Ryb2tlQ29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCB0YyA9IHN0YXRlLmxldmVsLmNsdXN0ZXJzLmZpbmQoKGMpID0+IGMuaWQgPT09IHRhcmdldE5vZGUhLmNsdXN0ZXJJZCk7XG4gICAgICAgIGNvbnN0IHNjID0gc3RhdGUubGV2ZWwuY2x1c3RlcnMuZmluZCgoYykgPT4gYy5pZCA9PT0gc291cmNlTm9kZS5jbHVzdGVySWQpO1xuICAgICAgICBjb25zdCBibG9ja2VkID1cbiAgICAgICAgICAodGM/LnJlc2lzdGFudCAmJiAhc3RhdGUuY2xlYXJlZENsdXN0ZXJzLmhhcyh0Yy5pZCkgJiYgIXN0YXRlLmludGVydmlld2VkTm9kZXMuaGFzKHRhcmdldE5vZGUuaWQpKSB8fFxuICAgICAgICAgIChzYz8ucmVzaXN0YW50ICYmICFzdGF0ZS5jbGVhcmVkQ2x1c3RlcnMuaGFzKHNjLmlkKSAmJiAhc3RhdGUuaW50ZXJ2aWV3ZWROb2Rlcy5oYXMoc291cmNlTm9kZS5pZCkpO1xuICAgICAgICBzdHJva2VDb2xvciA9IGJsb2NrZWQgPyAnI2ZiNzE4NScgOiAnIzM4YmRmOCc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgY3RybCA9IHRoaXMuZ2V0QnJpZGdlQ29udHJvbFBvaW50KHAxLCB0YXJnZXRQb3MpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3Ryb2tlQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHguc2V0TGluZURhc2goWzcsIDZdKTtcbiAgICBjdHgubGluZURhc2hPZmZzZXQgPSAtc3RhdGUudGltZSAqIDMyO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocDEueCwgcDEueSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oY3RybC54LCBjdHJsLnksIHRhcmdldFBvcy54LCB0YXJnZXRQb3MueSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDYXNjYWRlUGFja2V0cyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwa3Qgb2Ygc3RhdGUuY2FzY2FkZVBhY2tldHMpIHtcbiAgICAgIGlmIChwa3QuZGVsYXkgPiAwIHx8IHBrdC5wcm9ncmVzcyA8PSAwIHx8IHBrdC5wcm9ncmVzcyA+PSAxKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChwa3QuZnJvbU5vZGVJZCk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQocGt0LnRvTm9kZUlkKTtcbiAgICAgIGlmICghcDEgfHwgIXAyKSBjb250aW51ZTtcblxuICAgICAgbGV0IHg6IG51bWJlcjtcbiAgICAgIGxldCB5OiBudW1iZXI7XG4gICAgICBpZiAocGt0LmlzQnJpZGdlKSB7XG4gICAgICAgIGNvbnN0IGN0cmwgPSB0aGlzLmdldEJyaWRnZUNvbnRyb2xQb2ludChwMSwgcDIpO1xuICAgICAgICBjb25zdCB0ID0gcGt0LnByb2dyZXNzO1xuICAgICAgICB4ID0gKDEgLSB0KSAqICgxIC0gdCkgKiBwMS54ICsgMiAqICgxIC0gdCkgKiB0ICogY3RybC54ICsgdCAqIHQgKiBwMi54O1xuICAgICAgICB5ID0gKDEgLSB0KSAqICgxIC0gdCkgKiBwMS55ICsgMiAqICgxIC0gdCkgKiB0ICogY3RybC55ICsgdCAqIHQgKiBwMi55O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgeCA9IHAxLnggKyAocDIueCAtIHAxLngpICogcGt0LnByb2dyZXNzO1xuICAgICAgICB5ID0gcDEueSArIChwMi55IC0gcDEueSkgKiBwa3QucHJvZ3Jlc3M7XG4gICAgICB9XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcGt0LmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gcGt0LmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgcGt0LmlzQnJpZGdlID8gNiA6IDQuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgcGt0LmlzQnJpZGdlID8gMi42IDogMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Tm9kZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSB0aGlzLmdldE5vZGVSYWRpdXMoKTtcbiAgICBjb25zdCBpc0NvbXBhY3QgPSB0aGlzLndpZHRoIDwgNjgwO1xuICAgIGNvbnN0IGNsdXN0ZXJNYXAgPSBuZXcgTWFwKHN0YXRlLmxldmVsLmNsdXN0ZXJzLm1hcCgoYykgPT4gW2MuaWQsIGNdKSk7XG4gICAgY29uc3Qgb3BwTWFwID0gbmV3IE1hcChzdGF0ZS5sZXZlbC5vcHBvcnR1bml0aWVzLm1hcCgobykgPT4gW28uaWQsIG9dKSk7XG4gICAgY29uc3Qgc291cmNlTm9kZVRvT3BwID0gbmV3IE1hcChzdGF0ZS5sZXZlbC5vcHBvcnR1bml0aWVzLm1hcCgobykgPT4gW28uc291cmNlTm9kZUlkLCBvXSkpO1xuXG4gICAgY29uc3QgYWN0aXZlU291cmNlSWQgPSBzdGF0ZS5kcmFnZ2luZ0Zyb21Ob2RlSWQgPz8gc3RhdGUuc2VsZWN0ZWROb2RlSWQ7XG4gICAgY29uc3QgYWN0aXZlU291cmNlTm9kZSA9IGFjdGl2ZVNvdXJjZUlkXG4gICAgICA/IHN0YXRlLmxldmVsLm5vZGVzLmZpbmQoKG4pID0+IG4uaWQgPT09IGFjdGl2ZVNvdXJjZUlkKSA/PyBudWxsXG4gICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBzaG93SG9iYmllcyA9XG4gICAgICBzdGF0ZS5hY3RpdmVUb29sID09PSAnd2FybV9pbnRybycgfHxcbiAgICAgIHN0YXRlLmxldmVsLnVubG9ja2VkVG9vbHMuaW5jbHVkZXMoJ3dhcm1faW50cm8nKTtcblxuICAgIGZvciAoY29uc3Qgbm9kZSBvZiBzdGF0ZS5sZXZlbC5ub2Rlcykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXROb2RlUG9zaXRpb24obm9kZSk7XG4gICAgICBjb25zdCBjbHVzdGVyID0gY2x1c3Rlck1hcC5nZXQobm9kZS5jbHVzdGVySWQpITtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzdGF0ZS5zZWxlY3RlZE5vZGVJZCA9PT0gbm9kZS5pZCB8fCBzdGF0ZS5kcmFnZ2luZ0Zyb21Ob2RlSWQgPT09IG5vZGUuaWQ7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSBzdGF0ZS5ob3ZlcmVkTm9kZUlkID09PSBub2RlLmlkO1xuICAgICAgY29uc3QgaXNUdXRvcmlhbFRhcmdldCA9IHN0YXRlLnR1dG9yaWFsSGlnaGxpZ2h0SWRzLmluY2x1ZGVzKG5vZGUuaWQpO1xuICAgICAgY29uc3QgaXNCdWxsZXRpbiA9IHN0YXRlLmJ1bGxldGluTm9kZUlkcy5oYXMobm9kZS5pZCk7XG4gICAgICBjb25zdCBpc0ludGVydmlld2VkID0gc3RhdGUuaW50ZXJ2aWV3ZWROb2Rlcy5oYXMobm9kZS5pZCk7XG4gICAgICBjb25zdCBzb3VyY2VPcHAgPSBzb3VyY2VOb2RlVG9PcHAuZ2V0KG5vZGUuaWQpO1xuXG4gICAgICBjb25zdCBpc1dhcm1NYXRjaCA9XG4gICAgICAgIEJvb2xlYW4oYWN0aXZlU291cmNlTm9kZSkgJiZcbiAgICAgICAgYWN0aXZlU291cmNlTm9kZSEuaWQgIT09IG5vZGUuaWQgJiZcbiAgICAgICAgYWN0aXZlU291cmNlTm9kZSEuY2x1c3RlcklkICE9PSBub2RlLmNsdXN0ZXJJZCAmJlxuICAgICAgICBhY3RpdmVTb3VyY2VOb2RlIS5ob2JieSA9PT0gbm9kZS5ob2JieSAmJlxuICAgICAgICBzdGF0ZS5sZXZlbC51bmxvY2tlZFRvb2xzLmluY2x1ZGVzKCd3YXJtX2ludHJvJyk7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG5cbiAgICAgIC8vIFR1dG9yaWFsIGJlYWNvbiByaW5nIG9yIFdhcm0gSW50cm8gbWF0Y2ggcmluZ1xuICAgICAgaWYgKGlzVHV0b3JpYWxUYXJnZXQgfHwgaXNXYXJtTWF0Y2gpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDUpICogMC4xNjtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNXYXJtTWF0Y2ggPyAnI2ZiYmYyNCcgOiAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGlzV2FybU1hdGNoID8gJyNmYmJmMjQnIDogJyMzOGJkZjgnO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCAociArIDkpICogcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICB9XG5cbiAgICAgIC8vIEJ1bGxldGluIG9yIEludGVydmlldyBzcGVjaWFsIGhhbG9cbiAgICAgIGlmIChpc0J1bGxldGluIHx8IGlzSW50ZXJ2aWV3ZWQpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNCdWxsZXRpbiA/ICcjYTc4YmZhJyA6ICcjMzRkMzk5JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIHIgKyA3LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIH1cblxuICAgICAgLy8gTm9kZSBvdXRlciBnbG93XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBpc1NlbGVjdGVkID8gJyNmZmZmZmYnIDogY2x1c3Rlci5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gaXNTZWxlY3RlZCB8fCBpc0hvdmVyZWQgPyAyMCA6IDExO1xuXG4gICAgICAvLyBOb2RlIGJvZHlcbiAgICAgIGNvbnN0IGZpbGxHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgICBwb3MueCAtIHIgKiAwLjMsXG4gICAgICAgIHBvcy55IC0gciAqIDAuMyxcbiAgICAgICAgMixcbiAgICAgICAgcG9zLngsXG4gICAgICAgIHBvcy55LFxuICAgICAgICByLFxuICAgICAgKTtcbiAgICAgIGZpbGxHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzFlMjkzYicpO1xuICAgICAgZmlsbEdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMGIxMzI1Jyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZmlsbEdyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBvcy54LCBwb3MueSwgaXNIb3ZlcmVkIHx8IGlzU2VsZWN0ZWQgPyByICsgMiA6IHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIE5vZGUgY3Jpc3AgZ2xvd2luZyBib3JkZXJcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU2VsZWN0ZWQgPyAnI2ZmZmZmZicgOiBjbHVzdGVyLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzU2VsZWN0ZWQgPyAzLjIgOiBpc0hvdmVyZWQgPyAyLjggOiAyLjE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAgIC8vIElubmVyIGdseXBoOiBvcHBvcnR1bml0eSBzb3VyY2Ugc3RhciwgYnVsbGV0aW4gYm9hcmQsIG9yIGhvYmJ5IGljb25cbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGlmIChpc0J1bGxldGluKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2RkZDZmZSc7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQociAqIDAuOTUpfXB4IHNhbnMtc2VyaWZgO1xuICAgICAgICBjdHguZmlsbFRleHQoJ1x1MjY5MScsIHBvcy54LCBwb3MueSArIDAuNSk7XG4gICAgICB9IGVsc2UgaWYgKHNvdXJjZU9wcCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gc291cmNlT3BwLmNvbG9yO1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLnJvdW5kKHIgKiAwLjk1KX1weCBzYW5zLXNlcmlmYDtcbiAgICAgICAgY3R4LmZpbGxUZXh0KCdcdTI3MjYnLCBwb3MueCwgcG9zLnkgKyAwLjUpO1xuICAgICAgfSBlbHNlIGlmIChzaG93SG9iYmllcykge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNXYXJtTWF0Y2ggPyAnI2ZlZjA4YScgOiAnI2UyZThmMCc7XG4gICAgICAgIGN0eC5mb250ID0gYCR7TWF0aC5yb3VuZChyICogMC44NSl9cHggc2Fucy1zZXJpZmA7XG4gICAgICAgIGN0eC5maWxsVGV4dChub2RlLmhvYmJ5SWNvbiwgcG9zLngsIHBvcy55ICsgMC41KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBjbHVzdGVyLmNvbG9yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByICogMC4yOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBPcHBvcnR1bml0eSBiYWRnZXMgb3JiaXRpbmcgdGhlIHRvcC1yaWdodCBwZXJpbWV0ZXIgb2YgdGhlIG5vZGVcbiAgICAgIGNvbnN0IHJlYWNoZWRPcHBzID0gc3RhdGUubWV0cmljcy5ub2RlT3Bwb3J0dW5pdGllcy5nZXQobm9kZS5pZCk7XG4gICAgICBpZiAocmVhY2hlZE9wcHMgJiYgcmVhY2hlZE9wcHMuc2l6ZSA+IDApIHtcbiAgICAgICAgY29uc3Qgb3BwTGlzdCA9IEFycmF5LmZyb20ocmVhY2hlZE9wcHMpO1xuICAgICAgICBjb25zdCBzdGFydEFuZ2xlID0gLU1hdGguUEkgKiAwLjc4O1xuICAgICAgICBjb25zdCBzdGVwID0gMC40NDtcbiAgICAgICAgb3BwTGlzdC5mb3JFYWNoKChvcHBJZCwgaWR4KSA9PiB7XG4gICAgICAgICAgY29uc3Qgb3BwID0gb3BwTWFwLmdldChvcHBJZCk7XG4gICAgICAgICAgaWYgKCFvcHApIHJldHVybjtcbiAgICAgICAgICBjb25zdCBhbmdsZSA9IHN0YXJ0QW5nbGUgKyBpZHggKiBzdGVwO1xuICAgICAgICAgIGNvbnN0IG94ID0gcG9zLnggKyBNYXRoLmNvcyhhbmdsZSkgKiAociArIDMpO1xuICAgICAgICAgIGNvbnN0IG95ID0gcG9zLnkgKyBNYXRoLnNpbihhbmdsZSkgKiAociArIDMpO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSBvcHAuY29sb3I7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwNzBkMWMnO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMob3gsIG95LCAzLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIE5vZGUgbmFtZSBsYWJlbCBiZWxvdyBub2RlICh3aXRoIHN1YnRsZSBkYXJrIGJhY2tpbmcgZm9yIGNyaXNwIGNvbnRyYXN0KVxuICAgICAgaWYgKCFzdGF0ZS5pc1RpdGxlU2NyZWVuKSB7XG4gICAgICAgIGNvbnN0IGxhYmVsRm9udCA9IGlzQ29tcGFjdCA/IDEwLjUgOiAxMS41O1xuICAgICAgICBjdHguZm9udCA9IGA2MDAgJHtsYWJlbEZvbnR9cHggXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZmA7XG4gICAgICAgIGNvbnN0IGxhYmVsID0gc2hvd0hvYmJpZXMgJiYgKGlzSG92ZXJlZCB8fCBpc1NlbGVjdGVkIHx8IGlzV2FybU1hdGNoIHx8IHN0YXRlLmFjdGl2ZVRvb2wgPT09ICd3YXJtX2ludHJvJylcbiAgICAgICAgICA/IGAke25vZGUubmFtZX0gXHUwMEI3ICR7bm9kZS5ob2JieX1gXG4gICAgICAgICAgOiBub2RlLm5hbWU7XG4gICAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aDtcbiAgICAgICAgY29uc3QgbHkgPSBwb3MueSArIHIgKyAoaXNDb21wYWN0ID8gMTEgOiAxMyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg2LCAxMiwgMjQsIDAuNzgpJztcbiAgICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBwb3MueCAtIHR3ICogMC41IC0gNSwgbHkgLSA3LjUsIHR3ICsgMTAsIDE1LCA2KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNXYXJtTWF0Y2ggPyAnI2ZlZjA4YScgOiBpc1NlbGVjdGVkIHx8IGlzSG92ZXJlZCA/ICcjZmZmZmZmJyA6ICcjY2JkNWUxJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBwb3MueCwgbHkgKyAwLjUpO1xuICAgICAgfVxuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWluKHIsIHcgKiAwLjUsIGggKiAwLjUpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByYWRpdXMsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByYWRpdXMpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCByYWRpdXMpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcmFkaXVzKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHJhZGl1cyk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ09OQ0VQVF9PUkRFUiwgQ09OQ0VQVFMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jb25jZXB0cyc7XG5pbXBvcnQge1xuICBidWlsZENhc2NhZGVQYWNrZXRzLFxuICBjb21wdXRlR3JhcGhNZXRyaWNzLFxuICB2YWxpZGF0ZUJyaWRnZSxcbn0gZnJvbSAnLi9ncmFwaEVuZ2luZSc7XG5pbXBvcnQgeyBMRVZFTFMgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgeyBHcmFwaFJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgdHlwZSB7XG4gIEJyaWRnZUVkZ2UsXG4gIENhc2NhZGVQYWNrZXQsXG4gIENvbmNlcHRJZCxcbiAgRWNob1JpbmcsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBHcmFwaE1ldHJpY3MsXG4gIExldmVsRGVmLFxuICBOb2RlRGVmLFxuICBSZXNpc3RhbmNlRmxhc2gsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgVG9vbElkLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnd2Vha190aWVzX3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBiZXN0RGlzdGFuY2VzOiB7fSxcbiAgdW5sb2NrZWRDb25jZXB0czogWydib25kaW5nX3RpZSddLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gIGN1cnJlbnRMZXZlbEluZGV4OiAwLFxufTtcblxuY29uc3QgTEVWRUxfVEFLRUFXQVlTOiBSZWNvcmQ8bnVtYmVyLCBzdHJpbmc+ID0ge1xuICAxOiAnSnVzdCBhIGNvdXBsZSBvZiBXZWFrLVRpZSBCcmlkZ2VzIHVubG9ja2VkIHRyYXBwZWQgam9iIGxlYWRzIGluIGJvdGggbmVpZ2hib3Job29kcyBhbmQgY3V0IEluZm9ybWF0aW9uIERpc3RhbmNlIGluIGhhbGYhJyxcbiAgMjogJ09ubHkgMyBjcm9zcy1jbHVzdGVyIGJyaWRnZXMgdHVybmVkIHRocmVlIGlzb2xhdGVkIEVjaG8gSXNsZXMgaW50byBhIGNvbm5lY3RlZCBzbWFsbC13b3JsZCB0b3duIHdoZXJlIGV2ZXJ5IGNhcmVlciBsZWFkIHJlYWNoZXMgZXZlcnlvbmUuJyxcbiAgMzogJ1dhcm0gSW50cm9kdWN0aW9ucyB2aWEgc2hhcmVkIGhvYmJpZXMgYnJva2UgdGhyb3VnaCBFY2hvIENoYW1iZXIgUmVzaXN0YW5jZVx1MjAxNHNob3dpbmcgaG93IGNvbW1vbiBncm91bmQgYnVpbGRzIGJyaWRnaW5nIHRydXN0LicsXG4gIDQ6ICdZb3UgdW5pdGVkIGFsbCBmaXZlIGRpc3RyaWN0cyBvZiBNZXRybyBHcmlkISBDb21iaW5pbmcgV2VhayBUaWVzLCBXYXJtIEludHJvZHVjdGlvbnMsIENvbW11bml0eSBCdWxsZXRpbnMsIGFuZCBJbmZvcm1hdGlvbmFsIEludGVydmlld3MgY3JlYXRlcyByZWFsIGJyaWRnaW5nIHNvY2lhbCBjYXBpdGFsLicsXG59O1xuXG5jbGFzcyBXZWFrVGllc0dhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVuZGVyZXI6IEdyYXBoUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IEdhbWVBdWRpbztcblxuICAvLyBQZXJzaXN0ZW50IHN0YXRlXG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcblxuICAvLyBSdW50aW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgbGV2ZWxJbmRleCA9IDA7XG4gIHByaXZhdGUgYnJpZGdlczogQnJpZGdlRWRnZVtdID0gW107XG4gIHByaXZhdGUgaW5pdGlhbERpc3RhbmNlID0gNC41O1xuICBwcml2YXRlIG1ldHJpY3M6IEdyYXBoTWV0cmljcztcbiAgcHJpdmF0ZSBhY3RpdmVUb29sOiBUb29sSWQgPSAnd2lyZSc7XG4gIHByaXZhdGUgY2xlYXJlZENsdXN0ZXJzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgYnVsbGV0aW5Ob2RlSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgaW50ZXJ2aWV3ZWROb2RlcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGJ1bGxldGluQ2hhcmdlc0xlZnQgPSAwO1xuICBwcml2YXRlIGludGVydmlld0NoYXJnZXNMZWZ0ID0gMDtcblxuICAvLyBUdXRvcmlhbCAmIG1vZGFsc1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7IC8vIDAuLjIgYWN0aXZlIG9uIExldmVsIDEsIC0xIGluYWN0aXZlXG4gIHByaXZhdGUgYWN0aXZlTW9kYWw6ICdub25lJyB8ICdjb25jZXB0JyB8ICdnbG9zc2FyeScgfCAnY29tcGxldGUnID0gJ25vbmUnO1xuICBwcml2YXRlIHBlbmRpbmdDb25jZXB0UXVldWU6IENvbmNlcHRJZFtdID0gW107XG4gIHByaXZhdGUgbGV2ZWxDb21wbGV0ZVBlbmRpbmdUaW1lciA9IC0xO1xuXG4gIC8vIFBvaW50ZXIgJiBpbnRlcmFjdGlvblxuICBwcml2YXRlIHNlbGVjdGVkTm9kZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkTm9kZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkQnJpZGdlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdnaW5nRnJvbU5vZGVJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlckRvd25Qb3MgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBwb2ludGVyUG9zID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgaXNUb3VjaERldmljZSA9IGZhbHNlO1xuXG4gIC8vIEFuaW1hdGlvbnMgJiB0aW1lcnNcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIGVjaG9TcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBjYXNjYWRlUGFja2V0czogQ2FzY2FkZVBhY2tldFtdID0gW107XG4gIHByaXZhdGUgZWNob1JpbmdzOiBFY2hvUmluZ1tdID0gW107XG4gIHByaXZhdGUgcmVzaXN0YW5jZUZsYXNoZXM6IFJlc2lzdGFuY2VGbGFzaFtdID0gW107XG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG4gIHByaXZhdGUgYnJpZGdlSWRTZXEgPSAxO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENhY2hlZCBET00gcmVmc1xuICBwcml2YXRlIGVsSHVkTGF5ZXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRvcEh1ZCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQm90dG9tSHVkITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbERpc3RyaWN0VGFnITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEaXN0cmljdE5hbWUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZhbEJyaWRnZXMhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZhbERpc3RhbmNlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxWYWxEaXN0YW5jZUdvYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZhbFJlYWNoITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxWYWxSZWFjaEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTWV0cmljRGlzdGFuY2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1ldHJpY1JlYWNoITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxHbG9zc2FyeUJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUb29sdGlwITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdE5hbWUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR0SG9iYnkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR0Um9sZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHRTdGF0dXMhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRvYXN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXRvcmlhbEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0b3JpYWxUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0b3JpYWxUZXh0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxPcHBMZWdlbmQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENoYXJnZXNCdWxsZXRpbiE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ2hhcmdlc0ludGVydmlldyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdE1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0QmFkZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdFN1bW1hcnkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRUaXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEdsb3NzYXJ5TW9kYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEdsb3NzYXJ5TGlzdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29tcGxldGVNb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29tcGxldGVCYWRnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29tcGxldGVUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RhdERpc3REcm9wITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdGF0UmVhY2hGaW5hbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RhdEJyaWRnZXNGaW5hbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29tcGxldGVUYWtlYXdheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuTmV4dExldmVsITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JhcGgtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBHcmFwaFJlbmRlcmVyKHRoaXMuY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICAgIHRoaXMuaXNUb3VjaERldmljZSA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuXG4gICAgdGhpcy5tZXRyaWNzID0gY29tcHV0ZUdyYXBoTWV0cmljcyhMRVZFTFNbMF0sIFtdLCBuZXcgU2V0KCkpO1xuICAgIHRoaXMuaW5pdGlhbERpc3RhbmNlID0gdGhpcy5tZXRyaWNzLmF2Z0Rpc3RhbmNlO1xuXG4gICAgdGhpcy5iaW5kRG9tKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBQcm9jZWVkIHdpdGggZmFsbGJhY2sgZm9udHMgaWYgZm9udCBsb2FkaW5nIHJlamVjdHNcbiAgICAgIH1cbiAgICB9XG5cbiAgICBhd2FpdCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy5sb2FkTGV2ZWwoMCwgdHJ1ZSk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICAgICk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgICAgICAgIC4uLnJhdyxcbiAgICAgICAgICBjb21wbGV0ZWRMZXZlbHM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZExldmVscylcbiAgICAgICAgICAgID8gcmF3LmNvbXBsZXRlZExldmVscy5maWx0ZXIoKG4pID0+IE51bWJlci5pc0Zpbml0ZShuKSlcbiAgICAgICAgICAgIDogW10sXG4gICAgICAgICAgYmVzdERpc3RhbmNlczpcbiAgICAgICAgICAgIHJhdy5iZXN0RGlzdGFuY2VzICYmIHR5cGVvZiByYXcuYmVzdERpc3RhbmNlcyA9PT0gJ29iamVjdCdcbiAgICAgICAgICAgICAgPyByYXcuYmVzdERpc3RhbmNlc1xuICAgICAgICAgICAgICA6IHt9LFxuICAgICAgICAgIHVubG9ja2VkQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3LnVubG9ja2VkQ29uY2VwdHMpXG4gICAgICAgICAgICA/IChyYXcudW5sb2NrZWRDb25jZXB0cy5maWx0ZXIoKGMpID0+IGMgaW4gQ09OQ0VQVFMpIGFzIENvbmNlcHRJZFtdKVxuICAgICAgICAgICAgOiBbJ2JvbmRpbmdfdGllJ10sXG4gICAgICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4ocmF3LnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICAgICAgICBjdXJyZW50TGV2ZWxJbmRleDpcbiAgICAgICAgICAgIE51bWJlci5pc0Zpbml0ZShyYXcuY3VycmVudExldmVsSW5kZXgpICYmXG4gICAgICAgICAgICByYXcuY3VycmVudExldmVsSW5kZXghID49IDAgJiZcbiAgICAgICAgICAgIHJhdy5jdXJyZW50TGV2ZWxJbmRleCEgPCBMRVZFTFMubGVuZ3RoXG4gICAgICAgICAgICAgID8gcmF3LmN1cnJlbnRMZXZlbEluZGV4IVxuICAgICAgICAgICAgICA6IDAsXG4gICAgICAgIH07XG4gICAgICAgIGlmICghdGhpcy5zYXZlLnVubG9ja2VkQ29uY2VwdHMuaW5jbHVkZXMoJ2JvbmRpbmdfdGllJykpIHtcbiAgICAgICAgICB0aGlzLnNhdmUudW5sb2NrZWRDb25jZXB0cy5wdXNoKCdib25kaW5nX3RpZScpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgbGV2ZWwoKTogTGV2ZWxEZWYge1xuICAgIHJldHVybiBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbSgpOiB2b2lkIHtcbiAgICBjb25zdCBxID0gPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZykgPT4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpIGFzIFQ7XG4gICAgdGhpcy5lbEh1ZExheWVyID0gcSgnaHVkLWxheWVyJyk7XG4gICAgdGhpcy5lbFRvcEh1ZCA9IHEoJ3RvcC1odWQnKTtcbiAgICB0aGlzLmVsQm90dG9tSHVkID0gcSgnYm90dG9tLWh1ZCcpO1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkgPSBxKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5lbERpc3RyaWN0VGFnID0gcSgnaHVkLWRpc3RyaWN0LXRhZycpO1xuICAgIHRoaXMuZWxEaXN0cmljdE5hbWUgPSBxKCdodWQtZGlzdHJpY3QtbmFtZScpO1xuICAgIHRoaXMuZWxWYWxCcmlkZ2VzID0gcSgndmFsLWJyaWRnZXMnKTtcbiAgICB0aGlzLmVsVmFsRGlzdGFuY2UgPSBxKCd2YWwtZGlzdGFuY2UnKTtcbiAgICB0aGlzLmVsVmFsRGlzdGFuY2VHb2FsID0gcSgndmFsLWRpc3RhbmNlLWdvYWwnKTtcbiAgICB0aGlzLmVsVmFsUmVhY2ggPSBxKCd2YWwtcmVhY2gnKTtcbiAgICB0aGlzLmVsVmFsUmVhY2hCYXIgPSBxKCd2YWwtcmVhY2gtYmFyJyk7XG4gICAgdGhpcy5lbE1ldHJpY0Rpc3RhbmNlID0gcSgnbWV0cmljLWRpc3RhbmNlJyk7XG4gICAgdGhpcy5lbE1ldHJpY1JlYWNoID0gcSgnbWV0cmljLXJlYWNoJyk7XG4gICAgdGhpcy5lbEdsb3NzYXJ5QmFkZ2UgPSBxKCdnbG9zc2FyeS1iYWRnZScpO1xuICAgIHRoaXMuZWxCdG5NdXRlID0gcTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1tdXRlJyk7XG4gICAgdGhpcy5lbFRvb2x0aXAgPSBxKCdub2RlLXRvb2x0aXAnKTtcbiAgICB0aGlzLmVsVHROYW1lID0gcSgndHQtbmFtZScpO1xuICAgIHRoaXMuZWxUdEhvYmJ5ID0gcSgndHQtaG9iYnknKTtcbiAgICB0aGlzLmVsVHRSb2xlID0gcSgndHQtcm9sZScpO1xuICAgIHRoaXMuZWxUdFN0YXR1cyA9IHEoJ3R0LXN0YXR1cycpO1xuICAgIHRoaXMuZWxUb2FzdCA9IHEoJ3RvYXN0LWJhbm5lcicpO1xuICAgIHRoaXMuZWxUdXRvcmlhbEJhciA9IHEoJ3R1dG9yaWFsLWJhcicpO1xuICAgIHRoaXMuZWxUdXRvcmlhbFRpdGxlID0gcSgndHV0b3JpYWwtdGl0bGUnKTtcbiAgICB0aGlzLmVsVHV0b3JpYWxUZXh0ID0gcSgndHV0b3JpYWwtdGV4dCcpO1xuICAgIHRoaXMuZWxPcHBMZWdlbmQgPSBxKCdvcHBvcnR1bml0aWVzLWxlZ2VuZCcpO1xuICAgIHRoaXMuZWxDaGFyZ2VzQnVsbGV0aW4gPSBxKCdjaGFyZ2VzLWJ1bGxldGluJyk7XG4gICAgdGhpcy5lbENoYXJnZXNJbnRlcnZpZXcgPSBxKCdjaGFyZ2VzLWludGVydmlldycpO1xuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwgPSBxKCdjb25jZXB0LW1vZGFsJyk7XG4gICAgdGhpcy5lbENvbmNlcHRCYWRnZSA9IHEoJ2NvbmNlcHQtYmFkZ2UnKTtcbiAgICB0aGlzLmVsQ29uY2VwdFRpdGxlID0gcSgnY29uY2VwdC10aXRsZScpO1xuICAgIHRoaXMuZWxDb25jZXB0U3VtbWFyeSA9IHEoJ2NvbmNlcHQtc3VtbWFyeScpO1xuICAgIHRoaXMuZWxDb25jZXB0VGlwID0gcSgnY29uY2VwdC10aXAnKTtcbiAgICB0aGlzLmVsR2xvc3NhcnlNb2RhbCA9IHEoJ2dsb3NzYXJ5LW1vZGFsJyk7XG4gICAgdGhpcy5lbEdsb3NzYXJ5TGlzdCA9IHEoJ2dsb3NzYXJ5LWxpc3QnKTtcbiAgICB0aGlzLmVsQ29tcGxldGVNb2RhbCA9IHEoJ2NvbXBsZXRlLW1vZGFsJyk7XG4gICAgdGhpcy5lbENvbXBsZXRlQmFkZ2UgPSBxKCdjb21wbGV0ZS1iYWRnZScpO1xuICAgIHRoaXMuZWxDb21wbGV0ZVRpdGxlID0gcSgnY29tcGxldGUtdGl0bGUnKTtcbiAgICB0aGlzLmVsU3RhdERpc3REcm9wID0gcSgnc3RhdC1kaXN0YW5jZS1kcm9wJyk7XG4gICAgdGhpcy5lbFN0YXRSZWFjaEZpbmFsID0gcSgnc3RhdC1yZWFjaC1maW5hbCcpO1xuICAgIHRoaXMuZWxTdGF0QnJpZGdlc0ZpbmFsID0gcSgnc3RhdC1icmlkZ2VzLWZpbmFsJyk7XG4gICAgdGhpcy5lbENvbXBsZXRlVGFrZWF3YXkgPSBxKCdjb21wbGV0ZS10YWtlYXdheScpO1xuICAgIHRoaXMuZWxCdG5OZXh0TGV2ZWwgPSBxPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW5leHQtbGV2ZWwnKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duKTtcblxuICAgIC8vIFN0YXJ0IENUQSAoYWxzbyBhbGxvdyB0YXBwaW5nIHRpdGxlIG92ZXJsYXkgQ1RBIGNsZWFubHkpXG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk7XG4gICAgc3RhcnRCdG4/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydEdhbWUoKSk7XG5cbiAgICAvLyBEaXN0cmljdCBzZWxlY3RvciB0YWJzXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5kaXN0cmljdC10YWInKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmxldmVsID8/IDApO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICAgIHRoaXMubG9hZExldmVsKGlkeCwgZmFsc2UpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBUb29scyBidXR0b25zXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50b29sLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0b29sID0gYnRuLmRhdGFzZXQudG9vbCBhcyBUb29sSWQ7XG4gICAgICAgIGlmICghdG9vbCB8fCBidG4uZGlzYWJsZWQpIHJldHVybjtcbiAgICAgICAgdGhpcy5zZXRBY3RpdmVUb29sKHRvb2wpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBIVUQgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWxzKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJyaWRnZVVud2lyZSgpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4LCBmYWxzZSk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnRGlzdHJpY3QgcmVzZXQuIFRyeSBhIG5ldyBicmlkZ2UgbGF5b3V0IScsICdpbmZvJyk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1za2lwLXR1dG9yaWFsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgIHRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVWkoKTtcbiAgICB9KTtcblxuICAgIC8vIENvbmNlcHQgbW9kYWwgY29uZmlybVxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZGlzbWlzc0NvbmNlcHRNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gTGV2ZWwgY29tcGxldGUgYWN0aW9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5LWxldmVsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFscygpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4LCBmYWxzZSk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0bk5leHRMZXZlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIGlmICh0aGlzLmxldmVsSW5kZXggKyAxIDwgTEVWRUxTLmxlbmd0aCkge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCBmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbCgwLCBmYWxzZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBDYW52YXMgcG9pbnRlciBldmVudHMgKHVuaWZpZWQgbW91c2UgKyB0b3VjaClcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMuaGFuZGxlUG9pbnRlckRvd24pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMuaGFuZGxlUG9pbnRlck1vdmUpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCB0aGlzLmhhbmRsZVBvaW50ZXJVcCk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nRnJvbU5vZGVJZCkge1xuICAgICAgICB0aGlzLmhvdmVyZWROb2RlSWQgPSBudWxsO1xuICAgICAgICB0aGlzLmhvdmVyZWRCcmlkZ2VJZCA9IG51bGw7XG4gICAgICAgIHRoaXMuaGlkZVRvb2x0aXAoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHRvcEggPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyA3NiA6IE1hdGgubWF4KDcwLCB0aGlzLmVsVG9wSHVkLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmhlaWdodCArIDE2KTtcbiAgICBjb25zdCBib3RIID1cbiAgICAgIHRoaXMuc2NyZWVuID09PSAndGl0bGUnXG4gICAgICAgID8gNzZcbiAgICAgICAgOiBNYXRoLm1heCg3NCwgdGhpcy5lbEJvdHRvbUh1ZC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5oZWlnaHQgKyAxOCk7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUod2luZG93LmlubmVyV2lkdGgsIHdpbmRvdy5pbm5lckhlaWdodCwgdG9wSCwgYm90SCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBoYW5kbGVLZXlEb3duID0gKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2NvbmNlcHQnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRXNjYXBlJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuZGlzbWlzc0NvbmNlcHRNb2RhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2dsb3NzYXJ5JyAmJiBlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdjb21wbGV0ZScgJiYgZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuZWxCdG5OZXh0TGV2ZWwuY2xpY2soKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgICB0aGlzLmRyYWdnaW5nRnJvbU5vZGVJZCA9IG51bGw7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3InIHx8IGUua2V5ID09PSAnUicpIHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuYWN0aXZlTW9kYWwgPT09ICdub25lJykge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXgsIGZhbHNlKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfVxuICB9O1xuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndGl0bGUnKSByZXR1cm47XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxIdWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxvYWRMZXZlbCgwLCBmYWxzZSk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChpbmRleDogbnVtYmVyLCBzaWxlbnQgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmxldmVsSW5kZXggPSBjbGFtcGVkO1xuICAgIHRoaXMuYnJpZGdlcyA9IFtdO1xuICAgIHRoaXMuY2xlYXJlZENsdXN0ZXJzLmNsZWFyKCk7XG4gICAgdGhpcy5idWxsZXRpbk5vZGVJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmludGVydmlld2VkTm9kZXMuY2xlYXIoKTtcbiAgICB0aGlzLmJ1bGxldGluQ2hhcmdlc0xlZnQgPSB0aGlzLmxldmVsLmJ1bGxldGluQ2hhcmdlcztcbiAgICB0aGlzLmludGVydmlld0NoYXJnZXNMZWZ0ID0gdGhpcy5sZXZlbC5pbnRlcnZpZXdDaGFyZ2VzO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuZHJhZ2dpbmdGcm9tTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmhvdmVyZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZEJyaWRnZUlkID0gbnVsbDtcbiAgICB0aGlzLmNhc2NhZGVQYWNrZXRzID0gW107XG4gICAgdGhpcy5lY2hvUmluZ3MgPSBbXTtcbiAgICB0aGlzLnJlc2lzdGFuY2VGbGFzaGVzID0gW107XG4gICAgdGhpcy5sZXZlbENvbXBsZXRlUGVuZGluZ1RpbWVyID0gLTE7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gMDtcbiAgICB0aGlzLmVsVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5hY3RpdmVUb29sID0gJ3dpcmUnO1xuXG4gICAgY29uc3QgYmFzZU1ldHJpY3MgPSBjb21wdXRlR3JhcGhNZXRyaWNzKHRoaXMubGV2ZWwsIFtdLCB0aGlzLmJ1bGxldGluTm9kZUlkcyk7XG4gICAgdGhpcy5pbml0aWFsRGlzdGFuY2UgPSBiYXNlTWV0cmljcy5hdmdEaXN0YW5jZTtcbiAgICB0aGlzLm1ldHJpY3MgPSBiYXNlTWV0cmljcztcblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgfVxuICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICB0aGlzLmhpZGVUb29sdGlwKCk7XG5cbiAgICAvLyBBY3RpdmF0ZSBpbnRlcmFjdGl2ZSB0dXRvcmlhbCBvbiBMZXZlbCAxIGlmIG5vdCB5ZXQgY29tcGxldGVkXG4gICAgaWYgKHRoaXMubGV2ZWxJbmRleCA9PT0gMCAmJiAhdGhpcy5zYXZlLnR1dG9yaWFsQ29tcGxldGVkICYmICFzaWxlbnQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMudXBkYXRlVG9vbHNVaSgpO1xuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxVaSgpO1xuICAgIHRoaXMucmVuZGVyT3Bwb3J0dW5pdHlMZWdlbmQoKTtcblxuICAgIGlmICghc2lsZW50ICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIC8vIFRyaWdnZXIgbGV2ZWwgaW50cm8gY29uY2VwdCBpZiBuZXcgKGV4Y2VwdCBMZXZlbCAxIHdoZXJlIHR1dG9yaWFsIGd1aWRlcyBmaXJzdCEpXG4gICAgICBpZiAodGhpcy5sZXZlbEluZGV4ID4gMCAmJiB0aGlzLmxldmVsLmludHJvQ29uY2VwdCkge1xuICAgICAgICB0aGlzLnVubG9ja0NvbmNlcHQodGhpcy5sZXZlbC5pbnRyb0NvbmNlcHQsIHRydWUpO1xuICAgICAgfVxuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0QWN0aXZlVG9vbCh0b29sOiBUb29sSWQpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZVRvb2wgPSB0b29sO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuZHJhZ2dpbmdGcm9tTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy51cGRhdGVUb29sc1VpKCk7XG5cbiAgICBpZiAodG9vbCA9PT0gJ3dhcm1faW50cm8nKSB7XG4gICAgICB0aGlzLnVubG9ja0NvbmNlcHQoJ3dhcm1faW50cm8nLCB0cnVlKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdXYXJtIEludHJvIGFjdGl2ZTogY29ubmVjdCB0d28gcGVvcGxlIHdobyBzaGFyZSBhIGhvYmJ5IScsICdnb2xkJyk7XG4gICAgfSBlbHNlIGlmICh0b29sID09PSAnYnVsbGV0aW4nKSB7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnQ2xpY2sgYW55IHBlcnNvbiB0byBwbGFjZSBhIENvbW11bml0eSBCdWxsZXRpbiBIdWIhJywgJ2luZm8nKTtcbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdpbnRlcnZpZXcnKSB7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnQ2xpY2sgYSBwZXJzb24gaW4gYSByZXNpc3RhbnQgY2xpcXVlIGZvciBhbiBJbmZvcm1hdGlvbmFsIEludGVydmlldyEnLCAnZW1lcmFsZCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24gPSAoZTogUG9pbnRlckV2ZW50KTogdm9pZCA9PiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVNb2RhbCAhPT0gJ25vbmUnKSByZXR1cm47XG4gICAgaWYgKGUucG9pbnRlclR5cGUgPT09ICd0b3VjaCcpIHtcbiAgICAgIHRoaXMuaXNUb3VjaERldmljZSA9IHRydWU7XG4gICAgfVxuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG5cbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgcHkgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcbiAgICB0aGlzLnBvaW50ZXJQb3MgPSB7IHg6IHB4LCB5OiBweSB9O1xuICAgIHRoaXMucG9pbnRlckRvd25Qb3MgPSB7IHg6IHB4LCB5OiBweSB9O1xuICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG5cbiAgICBjb25zdCBoaXROb2RlID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0Tm9kZShweCwgcHksIHRoaXMubGV2ZWwsIHRoaXMuaXNUb3VjaERldmljZSk7XG4gICAgaWYgKGhpdE5vZGUpIHtcbiAgICAgIC8vIFNwZWNpYWwgb25lLWNsaWNrIHRvb2xzOiBCdWxsZXRpbiBIdWIgJiBJbmZvcm1hdGlvbmFsIEludGVydmlld1xuICAgICAgaWYgKHRoaXMuYWN0aXZlVG9vbCA9PT0gJ2J1bGxldGluJykge1xuICAgICAgICB0aGlzLmFwcGx5QnVsbGV0aW5Ub29sKGhpdE5vZGUpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAnaW50ZXJ2aWV3Jykge1xuICAgICAgICB0aGlzLmFwcGx5SW50ZXJ2aWV3VG9vbChoaXROb2RlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBTdGFydCBwb3RlbnRpYWwgZHJhZyBmcm9tIHRoaXMgbm9kZVxuICAgICAgdGhpcy5kcmFnZ2luZ0Zyb21Ob2RlSWQgPSBoaXROb2RlLmlkO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2VsZWN0KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgY2xpY2tpbmcgYW4gZXhpc3RpbmcgYnJpZGdlIHRvIHVud2lyZSBpdFxuICAgIGNvbnN0IGhpdEJyaWRnZSA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdEJyaWRnZShweCwgcHksIHRoaXMuYnJpZGdlcywgdGhpcy5pc1RvdWNoRGV2aWNlKTtcbiAgICBpZiAoaGl0QnJpZGdlKSB7XG4gICAgICB0aGlzLnVud2lyZUJyaWRnZShoaXRCcmlkZ2UuaWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENsaWNraW5nIGVtcHR5IHNwYWNlIGNsZWFycyBzZWxlY3Rpb25cbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmhpZGVUb29sdGlwKCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyTW92ZSA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZU1vZGFsICE9PSAnbm9uZScpIHJldHVybjtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgcHkgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcbiAgICB0aGlzLnBvaW50ZXJQb3MgPSB7IHg6IHB4LCB5OiBweSB9O1xuXG4gICAgaWYgKHRoaXMuZHJhZ2dpbmdGcm9tTm9kZUlkKSB7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChweCAtIHRoaXMucG9pbnRlckRvd25Qb3MueCwgcHkgLSB0aGlzLnBvaW50ZXJEb3duUG9zLnkpO1xuICAgICAgaWYgKGRpc3QgPiAxMCkge1xuICAgICAgICB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgaGl0Tm9kZSA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdE5vZGUocHgsIHB5LCB0aGlzLmxldmVsLCB0aGlzLmlzVG91Y2hEZXZpY2UpO1xuICAgIGlmIChoaXROb2RlKSB7XG4gICAgICBpZiAodGhpcy5ob3ZlcmVkTm9kZUlkICE9PSBoaXROb2RlLmlkKSB7XG4gICAgICAgIHRoaXMuaG92ZXJlZE5vZGVJZCA9IGhpdE5vZGUuaWQ7XG4gICAgICAgIHRoaXMuaG92ZXJlZEJyaWRnZUlkID0gbnVsbDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5SG92ZXIoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2hvd1Rvb2x0aXAoaGl0Tm9kZSwgZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gJ3BvaW50ZXInO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuaG92ZXJlZE5vZGVJZCA9IG51bGw7XG4gICAgdGhpcy5oaWRlVG9vbHRpcCgpO1xuXG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nRnJvbU5vZGVJZCkge1xuICAgICAgY29uc3QgaGl0QnJpZGdlID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0QnJpZGdlKHB4LCBweSwgdGhpcy5icmlkZ2VzLCB0aGlzLmlzVG91Y2hEZXZpY2UpO1xuICAgICAgdGhpcy5ob3ZlcmVkQnJpZGdlSWQgPSBoaXRCcmlkZ2UgPyBoaXRCcmlkZ2UuaWQgOiBudWxsO1xuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaGl0QnJpZGdlID8gJ3BvaW50ZXInIDogJ2Nyb3NzaGFpcic7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlclVwID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0Zyb21Ob2RlSWQpIHJldHVybjtcbiAgICBjb25zdCBmcm9tSWQgPSB0aGlzLmRyYWdnaW5nRnJvbU5vZGVJZDtcbiAgICB0aGlzLmRyYWdnaW5nRnJvbU5vZGVJZCA9IG51bGw7XG5cbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgcHkgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBjb25zdCB0YXJnZXROb2RlID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0Tm9kZShweCwgcHksIHRoaXMubGV2ZWwsIHRoaXMuaXNUb3VjaERldmljZSk7XG5cbiAgICBpZiAodGhpcy5kcmFnTW92ZWQpIHtcbiAgICAgIC8vIENvbXBsZXRlZCBhIGRyYWcgZ2VzdHVyZVxuICAgICAgaWYgKHRhcmdldE5vZGUgJiYgdGFyZ2V0Tm9kZS5pZCAhPT0gZnJvbUlkKSB7XG4gICAgICAgIHRoaXMudHJ5V2lyZUJyaWRnZShmcm9tSWQsIHRhcmdldE5vZGUuaWQpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU2ltcGxlIHRhcCAvIGNsaWNrIG9uIGEgbm9kZVxuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWROb2RlSWQgJiYgdGhpcy5zZWxlY3RlZE5vZGVJZCAhPT0gZnJvbUlkKSB7XG4gICAgICAgIGNvbnN0IHdpcmVkID0gdGhpcy50cnlXaXJlQnJpZGdlKHRoaXMuc2VsZWN0ZWROb2RlSWQsIGZyb21JZCk7XG4gICAgICAgIGlmICh3aXJlZCkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIElmIHdpcmluZyBmYWlsZWQgYmVjYXVzZSBzYW1lIGNsdXN0ZXIsIHN3aXRjaCBzZWxlY3Rpb24gdG8gdGFwcGVkIG5vZGVcbiAgICAgICAgICBjb25zdCBwcmV2Tm9kZSA9IHRoaXMubGV2ZWwubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gdGhpcy5zZWxlY3RlZE5vZGVJZCk7XG4gICAgICAgICAgY29uc3QgY3VyTm9kZSA9IHRoaXMubGV2ZWwubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gZnJvbUlkKTtcbiAgICAgICAgICBpZiAocHJldk5vZGUgJiYgY3VyTm9kZSAmJiBwcmV2Tm9kZS5jbHVzdGVySWQgPT09IGN1ck5vZGUuY2x1c3RlcklkKSB7XG4gICAgICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gZnJvbUlkO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnNlbGVjdGVkTm9kZUlkID09PSBmcm9tSWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gZnJvbUlkO1xuICAgICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDAgJiYgZnJvbUlkID09PSAncjEnKSB7XG4gICAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxVaSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgYXBwbHlCdWxsZXRpblRvb2wobm9kZTogTm9kZURlZik6IHZvaWQge1xuICAgIGlmICh0aGlzLmJ1bGxldGluQ2hhcmdlc0xlZnQgPD0gMCkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ05vIENvbW11bml0eSBCdWxsZXRpbiBjaGFyZ2VzIGxlZnQuJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5idWxsZXRpbkNoYXJnZXNMZWZ0LS07XG4gICAgdGhpcy5idWxsZXRpbk5vZGVJZHMuYWRkKG5vZGUuaWQpO1xuICAgIHRoaXMuY2xlYXJlZENsdXN0ZXJzLmFkZChub2RlLmNsdXN0ZXJJZCk7XG4gICAgdGhpcy5hY3RpdmVUb29sID0gJ3dpcmUnO1xuICAgIHRoaXMuYXVkaW8ucGxheVRvb2xBY3RpdmF0ZSgpO1xuXG4gICAgY29uc3QgcG9zID0gdGhpcy5yZW5kZXJlci5nZXROb2RlUG9zaXRpb24obm9kZSk7XG4gICAgdGhpcy5lY2hvUmluZ3MucHVzaCh7XG4gICAgICB4OiBwb3MueCxcbiAgICAgIHk6IHBvcy55LFxuICAgICAgcmFkaXVzOiAxNCxcbiAgICAgIG1heFJhZGl1czogMTEwLFxuICAgICAgY29sb3I6ICcjYTc4YmZhJyxcbiAgICAgIGFscGhhOiAwLjksXG4gICAgfSk7XG5cbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3NBbmRDaGVja1dpbigpO1xuICAgIHRoaXMudXBkYXRlVG9vbHNVaSgpO1xuICAgIGNvbnN0IGNsdXN0ZXIgPSB0aGlzLmxldmVsLmNsdXN0ZXJzLmZpbmQoKGMpID0+IGMuaWQgPT09IG5vZGUuY2x1c3RlcklkKTtcbiAgICB0aGlzLnNob3dUb2FzdChcbiAgICAgIGBDb21tdW5pdHkgQnVsbGV0aW4gcG9zdGVkIHdpdGggJHtub2RlLm5hbWV9ISAke2NsdXN0ZXI/Lm5hbWUgPz8gJ05laWdoYm9yaG9vZCd9IG9wZW5lZCB1cCFgLFxuICAgICAgJ2VtZXJhbGQnLFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5SW50ZXJ2aWV3VG9vbChub2RlOiBOb2RlRGVmKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaW50ZXJ2aWV3Q2hhcmdlc0xlZnQgPD0gMCkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ05vIEluZm9ybWF0aW9uYWwgSW50ZXJ2aWV3IGNoYXJnZXMgbGVmdC4nLCAnd2FybicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmludGVydmlld0NoYXJnZXNMZWZ0LS07XG4gICAgdGhpcy5pbnRlcnZpZXdlZE5vZGVzLmFkZChub2RlLmlkKTtcbiAgICB0aGlzLmFjdGl2ZVRvb2wgPSAnd2lyZSc7XG4gICAgdGhpcy5hdWRpby5wbGF5VG9vbEFjdGl2YXRlKCk7XG5cbiAgICBjb25zdCBwb3MgPSB0aGlzLnJlbmRlcmVyLmdldE5vZGVQb3NpdGlvbihub2RlKTtcbiAgICB0aGlzLmVjaG9SaW5ncy5wdXNoKHtcbiAgICAgIHg6IHBvcy54LFxuICAgICAgeTogcG9zLnksXG4gICAgICByYWRpdXM6IDEyLFxuICAgICAgbWF4UmFkaXVzOiA4NSxcbiAgICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgICBhbHBoYTogMC45LFxuICAgIH0pO1xuXG4gICAgdGhpcy51cGRhdGVUb29sc1VpKCk7XG4gICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICBgSW5mb3JtYXRpb25hbCBJbnRlcnZpZXcgd2l0aCAke25vZGUubmFtZX0hIFlvdSBjYW4gbm93IHdpcmUgYSBkaXJlY3QgYnJpZGdlIHRvIHRoZW0uYCxcbiAgICAgICdlbWVyYWxkJyxcbiAgICApO1xuICB9XG5cbiAgcHVibGljIHRyeVdpcmVCcmlkZ2UoZnJvbUlkOiBzdHJpbmcsIHRvSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGZyb21Ob2RlID0gdGhpcy5sZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBmcm9tSWQpO1xuICAgIGNvbnN0IHRvTm9kZSA9IHRoaXMubGV2ZWwubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gdG9JZCk7XG4gICAgaWYgKCFmcm9tTm9kZSB8fCAhdG9Ob2RlKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCB2YWxpZGF0aW9uID0gdmFsaWRhdGVCcmlkZ2UoXG4gICAgICB0aGlzLmxldmVsLFxuICAgICAgZnJvbU5vZGUsXG4gICAgICB0b05vZGUsXG4gICAgICB0aGlzLmJyaWRnZXMsXG4gICAgICB0aGlzLmNsZWFyZWRDbHVzdGVycyxcbiAgICAgIHRoaXMuaW50ZXJ2aWV3ZWROb2RlcyxcbiAgICAgIHRoaXMuYWN0aXZlVG9vbCA9PT0gJ3dhcm1faW50cm8nLFxuICAgICk7XG5cbiAgICBpZiAoIXZhbGlkYXRpb24udmFsaWQpIHtcbiAgICAgIGlmICh2YWxpZGF0aW9uLnJlYXNvbiA9PT0gJ3NhbWVfY2x1c3RlcicpIHtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgICAgJ0FscmVhZHkgdGlnaHRseSBib25kZWQhIENvbm5lY3QgdHdvIERJRkZFUkVOVCBuZWlnaGJvcmhvb2RzIGZvciBhIFdlYWstVGllIEJyaWRnZS4nLFxuICAgICAgICAgICd3YXJuJyxcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAodmFsaWRhdGlvbi5yZWFzb24gPT09ICdidWRnZXQnKSB7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgICAgICdCcmlkZ2UgYnVkZ2V0IGZ1bGwhIENsaWNrIGFuIGV4aXN0aW5nIGJyaWRnZSB0byB1bndpcmUgYW5kIHJlbG9jYXRlIGl0LicsXG4gICAgICAgICAgJ3dhcm4nLFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIGlmICh2YWxpZGF0aW9uLnJlYXNvbiA9PT0gJ2R1cGxpY2F0ZScpIHtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ0EgV2Vhay1UaWUgQnJpZGdlIGFscmVhZHkgbGlua3MgdGhlc2UgdHdvIG5laWdoYm9ycy4nLCAnaW5mbycpO1xuICAgICAgfSBlbHNlIGlmICh2YWxpZGF0aW9uLnJlYXNvbiA9PT0gJ2VjaG9fY2hhbWJlcicpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UmVzaXN0YW5jZUJ1enooKTtcbiAgICAgICAgaWYgKHZhbGlkYXRpb24uYmxvY2tlZENsdXN0ZXIgJiYgdmFsaWRhdGlvbi5ibG9ja2VkTm9kZSkge1xuICAgICAgICAgIHRoaXMucmVzaXN0YW5jZUZsYXNoZXMucHVzaCh7XG4gICAgICAgICAgICBjbHVzdGVySWQ6IHZhbGlkYXRpb24uYmxvY2tlZENsdXN0ZXIuaWQsXG4gICAgICAgICAgICBub2RlSWQ6IHZhbGlkYXRpb24uYmxvY2tlZE5vZGUuaWQsXG4gICAgICAgICAgICB0aW1lcjogMC42NSxcbiAgICAgICAgICAgIG1heFRpbWVyOiAwLjY1LFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgICAgICdFY2hvIENoYW1iZXIgUmVzaXN0YW5jZSEgTWF0Y2ggYSBzaGFyZWQgaG9iYnkgKFdhcm0gSW50cm8pIG9yIHVzZSBhIENpdmljIFRvb2wuJyxcbiAgICAgICAgICAnd2FybicsXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMudW5sb2NrQ29uY2VwdCgnZWNob19jaGFtYmVyJywgdHJ1ZSk7XG4gICAgICB9XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgcHJldk1ldHJpY3MgPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgbmV3QnJpZGdlOiBCcmlkZ2VFZGdlID0ge1xuICAgICAgaWQ6IGBiXyR7dGhpcy5icmlkZ2VJZFNlcSsrfWAsXG4gICAgICBmcm9tOiBmcm9tSWQsXG4gICAgICB0bzogdG9JZCxcbiAgICAgIGlzV2FybUludHJvOiB2YWxpZGF0aW9uLmlzV2FybUludHJvLFxuICAgICAgdmlhSW50ZXJ2aWV3OiB2YWxpZGF0aW9uLnZpYUludGVydmlldyxcbiAgICAgIGNyZWF0ZWRBdDogdGhpcy50aW1lLFxuICAgIH07XG5cbiAgICB0aGlzLmJyaWRnZXMucHVzaChuZXdCcmlkZ2UpO1xuICAgIHRoaXMuYXVkaW8ucGxheUJyaWRnZVdpcmUobmV3QnJpZGdlLmlzV2FybUludHJvKTtcblxuICAgIGNvbnN0IG5leHRNZXRyaWNzID0gY29tcHV0ZUdyYXBoTWV0cmljcyhcbiAgICAgIHRoaXMubGV2ZWwsXG4gICAgICB0aGlzLmJyaWRnZXMsXG4gICAgICB0aGlzLmJ1bGxldGluTm9kZUlkcyxcbiAgICAgIHRoaXMuaW5pdGlhbERpc3RhbmNlLFxuICAgICk7XG4gICAgdGhpcy5tZXRyaWNzID0gbmV4dE1ldHJpY3M7XG5cbiAgICAvLyBMYXVuY2ggYW5pbWF0ZWQgT3Bwb3J0dW5pdHkgQ2FzY2FkZSFcbiAgICBjb25zdCBuZXdQYWNrZXRzID0gYnVpbGRDYXNjYWRlUGFja2V0cyhcbiAgICAgIHRoaXMubGV2ZWwsXG4gICAgICBuZXdCcmlkZ2UsXG4gICAgICB0aGlzLmJyaWRnZXMsXG4gICAgICB0aGlzLmJ1bGxldGluTm9kZUlkcyxcbiAgICAgIHByZXZNZXRyaWNzLFxuICAgICAgbmV4dE1ldHJpY3MsXG4gICAgKTtcblxuICAgIGlmIChuZXdQYWNrZXRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuY2FzY2FkZVBhY2tldHMucHVzaCguLi5uZXdQYWNrZXRzKTtcbiAgICAgIGNvbnN0IHJlYWNoR2FpbiA9IG5leHRNZXRyaWNzLm9wcG9ydHVuaXR5UmVhY2hQY3QgLSBwcmV2TWV0cmljcy5vcHBvcnR1bml0eVJlYWNoUGN0O1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2FzY2FkZUNoaW1lKE1hdGgubWluKDcsIE1hdGguY2VpbChuZXdQYWNrZXRzLmxlbmd0aCAvIDIpKSk7XG4gICAgICBpZiAocmVhY2hHYWluID4gMCkge1xuICAgICAgICB0aGlzLnNob3dUb2FzdChcbiAgICAgICAgICBuZXdCcmlkZ2UuaXNXYXJtSW50cm9cbiAgICAgICAgICAgID8gYFx1MjYwNSBXYXJtIEludHJvIENhc2NhZGUhICske3JlYWNoR2Fpbn0lIE9wcG9ydHVuaXR5IFJlYWNoIWBcbiAgICAgICAgICAgIDogYFx1RDgzQ1x1REYwQSBPcHBvcnR1bml0eSBDYXNjYWRlISArJHtyZWFjaEdhaW59JSBPcHBvcnR1bml0eSBSZWFjaCFgLFxuICAgICAgICAgIG5ld0JyaWRnZS5pc1dhcm1JbnRybyA/ICdnb2xkJyA6ICdlbWVyYWxkJyxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKG5ld0JyaWRnZS5pc1dhcm1JbnRybykge1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIGBcdTI2MDUgV2FybSBJbnRyb2R1Y3Rpb24gd2lyZWQgdmlhIHNoYXJlZCAke2Zyb21Ob2RlLmhvYmJ5fSEgRGlzdGFuY2Ugc2xhc2hlZCFgLFxuICAgICAgICAnZ29sZCcsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBkcm9wID0gKHByZXZNZXRyaWNzLmF2Z0Rpc3RhbmNlIC0gbmV4dE1ldHJpY3MuYXZnRGlzdGFuY2UpLnRvRml4ZWQoMik7XG4gICAgICB0aGlzLnNob3dUb2FzdChgV2Vhay1UaWUgQnJpZGdlIHdpcmVkISBBdmcuIERpc3RhbmNlIFx1MjIxMiR7ZHJvcH0gaG9wcy5gLCAnaW5mbycpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIGx1bWlub3VzIGFycml2YWwgcmluZ3MgYXQgZW5kcG9pbnRzXG4gICAgZm9yIChjb25zdCBpZCBvZiBbZnJvbUlkLCB0b0lkXSkge1xuICAgICAgY29uc3QgbmQgPSB0aGlzLmxldmVsLm5vZGVzLmZpbmQoKG4pID0+IG4uaWQgPT09IGlkKSE7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnJlbmRlcmVyLmdldE5vZGVQb3NpdGlvbihuZCk7XG4gICAgICB0aGlzLmVjaG9SaW5ncy5wdXNoKHtcbiAgICAgICAgeDogcG9zLngsXG4gICAgICAgIHk6IHBvcy55LFxuICAgICAgICByYWRpdXM6IDEyLFxuICAgICAgICBtYXhSYWRpdXM6IDY4LFxuICAgICAgICBjb2xvcjogbmV3QnJpZGdlLmlzV2FybUludHJvID8gJyNmYmJmMjQnIDogJyMzOGJkZjgnLFxuICAgICAgICBhbHBoYTogMC44NSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgdHV0b3JpYWwgb24gTGV2ZWwgMVxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCB8fCB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbFVpKCk7XG4gICAgICB0aGlzLnVubG9ja0NvbmNlcHQoJ3dlYWtfdGllJywgdHJ1ZSk7XG4gICAgICBpZiAobmV3UGFja2V0cy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMudW5sb2NrQ29uY2VwdCgnb3Bwb3J0dW5pdHlfY2FzY2FkZScsIGZhbHNlKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKG5ld1BhY2tldHMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy51bmxvY2tDb25jZXB0KCdvcHBvcnR1bml0eV9jYXNjYWRlJywgdHJ1ZSk7XG4gICAgfVxuXG4gICAgaWYgKG5ld0JyaWRnZS5pc1dhcm1JbnRybykge1xuICAgICAgdGhpcy51bmxvY2tDb25jZXB0KCd3YXJtX2ludHJvJywgZmFsc2UpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5jaGVja1dpbkNvbmRpdGlvbigpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSB1bndpcmVCcmlkZ2UoYnJpZGdlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuYnJpZGdlcy5maW5kSW5kZXgoKGIpID0+IGIuaWQgPT09IGJyaWRnZUlkKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuO1xuICAgIHRoaXMuYnJpZGdlcy5zcGxpY2UoaWR4LCAxKTtcbiAgICB0aGlzLmhvdmVyZWRCcmlkZ2VJZCA9IG51bGw7XG4gICAgdGhpcy5hdWRpby5wbGF5QnJpZGdlVW53aXJlKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzQW5kQ2hlY2tXaW4oKTtcbiAgICB0aGlzLnNob3dUb2FzdCgnV2Vhay1UaWUgQnJpZGdlIHVud2lyZWQuJywgJ2luZm8nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTWV0cmljc0FuZENoZWNrV2luKCk6IHZvaWQge1xuICAgIHRoaXMubWV0cmljcyA9IGNvbXB1dGVHcmFwaE1ldHJpY3MoXG4gICAgICB0aGlzLmxldmVsLFxuICAgICAgdGhpcy5icmlkZ2VzLFxuICAgICAgdGhpcy5idWxsZXRpbk5vZGVJZHMsXG4gICAgICB0aGlzLmluaXRpYWxEaXN0YW5jZSxcbiAgICApO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5jaGVja1dpbkNvbmRpdGlvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1dpbkNvbmRpdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0TWV0ID0gdGhpcy5tZXRyaWNzLmF2Z0Rpc3RhbmNlIDw9IHRoaXMubGV2ZWwudGFyZ2V0RGlzdGFuY2UgKyAwLjAwNTtcbiAgICBjb25zdCByZWFjaE1ldCA9IHRoaXMubWV0cmljcy5vcHBvcnR1bml0eVJlYWNoUGN0ID49IHRoaXMubGV2ZWwudGFyZ2V0UmVhY2g7XG4gICAgaWYgKGRpc3RNZXQgJiYgcmVhY2hNZXQgJiYgdGhpcy5sZXZlbENvbXBsZXRlUGVuZGluZ1RpbWVyIDwgMCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAvLyBXYWl0IGJyaWVmbHkgc28gdGhlIHBsYXllciBjYW4gc2F2b3IgdGhlIE9wcG9ydHVuaXR5IENhc2NhZGUgYW5pbWF0aW9uXG4gICAgICB0aGlzLmxldmVsQ29tcGxldGVQZW5kaW5nVGltZXIgPSAxLjE1O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVMZXZlbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IHRoaXMubGV2ZWxJbmRleCA9PT0gTEVWRUxTLmxlbmd0aCAtIDEgPyAndmljdG9yeScgOiAnbGV2ZWxfY29tcGxldGUnO1xuICAgIHRoaXMuYXVkaW8ucGxheUxldmVsQ29tcGxldGUoKTtcblxuICAgIGlmICh0aGlzLmxldmVsSW5kZXggPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgICB0aGlzLnNhdmUudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbFVpKCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnNhdmUuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKHRoaXMubGV2ZWwuaWQpKSB7XG4gICAgICB0aGlzLnNhdmUuY29tcGxldGVkTGV2ZWxzLnB1c2godGhpcy5sZXZlbC5pZCk7XG4gICAgfVxuICAgIGNvbnN0IHByZXZCZXN0ID0gdGhpcy5zYXZlLmJlc3REaXN0YW5jZXNbdGhpcy5sZXZlbC5pZF07XG4gICAgY29uc3Qgcm91bmRlZERpc3QgPSBNYXRoLnJvdW5kKHRoaXMubWV0cmljcy5hdmdEaXN0YW5jZSAqIDEwMCkgLyAxMDA7XG4gICAgaWYgKHByZXZCZXN0ID09PSB1bmRlZmluZWQgfHwgcm91bmRlZERpc3QgPCBwcmV2QmVzdCkge1xuICAgICAgdGhpcy5zYXZlLmJlc3REaXN0YW5jZXNbdGhpcy5sZXZlbC5pZF0gPSByb3VuZGVkRGlzdDtcbiAgICB9XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICB0aGlzLmVsQ29tcGxldGVCYWRnZS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLmxldmVsSW5kZXggPT09IExFVkVMUy5sZW5ndGggLSAxXG4gICAgICAgID8gJ0FsbCBEaXN0cmljdHMgQ29ubmVjdGVkISdcbiAgICAgICAgOiBgRGlzdHJpY3QgJHt0aGlzLmxldmVsLmlkfSBDb21wbGV0ZSFgO1xuICAgIHRoaXMuZWxDb21wbGV0ZVRpdGxlLnRleHRDb250ZW50ID0gdGhpcy5sZXZlbC5uYW1lO1xuICAgIHRoaXMuZWxTdGF0RGlzdERyb3AudGV4dENvbnRlbnQgPSBgJHt0aGlzLmluaXRpYWxEaXN0YW5jZS50b0ZpeGVkKDEpfSBcdTIxOTIgJHt0aGlzLm1ldHJpY3MuYXZnRGlzdGFuY2UudG9GaXhlZCgxKX0gaG9wc2A7XG4gICAgdGhpcy5lbFN0YXRSZWFjaEZpbmFsLnRleHRDb250ZW50ID0gYCR7dGhpcy5tZXRyaWNzLm9wcG9ydHVuaXR5UmVhY2hQY3R9JWA7XG4gICAgdGhpcy5lbFN0YXRCcmlkZ2VzRmluYWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLmJyaWRnZXMubGVuZ3RofSAvICR7dGhpcy5sZXZlbC5icmlkZ2VCdWRnZXR9YDtcbiAgICB0aGlzLmVsQ29tcGxldGVUYWtlYXdheS50ZXh0Q29udGVudCA9IExFVkVMX1RBS0VBV0FZU1t0aGlzLmxldmVsLmlkXSA/PyAnJztcbiAgICB0aGlzLmVsQnRuTmV4dExldmVsLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMubGV2ZWxJbmRleCArIDEgPCBMRVZFTFMubGVuZ3RoID8gJ05leHQgRGlzdHJpY3QgXHUyMTkyJyA6ICdQbGF5IEFnYWluIFx1MjFCQSc7XG5cbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NvbXBsZXRlJztcbiAgICB0aGlzLmVsQ29tcGxldGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gRURVQ0FUSU9OQUwgQ09OQ0VQVFMgJiBHTE9TU0FSWVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgdW5sb2NrQ29uY2VwdChpZDogQ29uY2VwdElkLCBzaG93UG9wdXA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBpc05ldyA9ICF0aGlzLnNhdmUudW5sb2NrZWRDb25jZXB0cy5pbmNsdWRlcyhpZCk7XG4gICAgaWYgKGlzTmV3KSB7XG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRDb25jZXB0cy5wdXNoKGlkKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICAgIHRoaXMudXBkYXRlR2xvc3NhcnlCYWRnZSgpO1xuICAgICAgaWYgKHNob3dQb3B1cCkge1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ25vbmUnKSB7XG4gICAgICAgICAgdGhpcy5zaG93Q29uY2VwdE1vZGFsKGlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnBlbmRpbmdDb25jZXB0UXVldWUucHVzaChpZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dDb25jZXB0TW9kYWwoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGVudHJ5ID0gQ09OQ0VQVFNbaWRdO1xuICAgIGlmICghZW50cnkpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NvbmNlcHQnO1xuICAgIHRoaXMuZWxDb25jZXB0QmFkZ2UudGV4dENvbnRlbnQgPSBlbnRyeS5iYWRnZTtcbiAgICB0aGlzLmVsQ29uY2VwdEJhZGdlLnN0eWxlLmNvbG9yID0gZW50cnkuYWNjZW50O1xuICAgIHRoaXMuZWxDb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBlbnRyeS50aXRsZTtcbiAgICB0aGlzLmVsQ29uY2VwdFN1bW1hcnkudGV4dENvbnRlbnQgPSBlbnRyeS5zdW1tYXJ5O1xuICAgIHRoaXMuZWxDb25jZXB0VGlwLnRleHRDb250ZW50ID0gZW50cnkucmVhbFdvcmxkVGlwO1xuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGRpc21pc3NDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5lbENvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy5wZW5kaW5nQ29uY2VwdFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLnBlbmRpbmdDb25jZXB0UXVldWUuc2hpZnQoKSE7XG4gICAgICB0aGlzLnNob3dDb25jZXB0TW9kYWwobmV4dCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnbm9uZSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5lbEdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIENPTkNFUFRfT1JERVIpIHtcbiAgICAgIGNvbnN0IGVudHJ5ID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnNhdmUudW5sb2NrZWRDb25jZXB0cy5pbmNsdWRlcyhpZCk7XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9IGBnbG9zc2FyeS1pdGVtJHt1bmxvY2tlZCA/ICcnIDogJyBsb2NrZWQnfWA7XG4gICAgICBpdGVtLmlubmVySFRNTCA9IHVubG9ja2VkXG4gICAgICAgID8gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtLWhlYWRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktaXRlbS10aXRsZVwiPiR7ZW50cnkudGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS1pdGVtLWJhZGdlXCIgc3R5bGU9XCJjb2xvcjoke2VudHJ5LmFjY2VudH1cIj4ke2VudHJ5LmJhZGdlfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0tYm9keVwiPiR7ZW50cnkuc3VtbWFyeX08L3A+XG4gICAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1pdGVtLXRpcFwiPiR7ZW50cnkucmVhbFdvcmxkVGlwfTwvcD5cbiAgICAgICAgYFxuICAgICAgICA6IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbS1oZWFkXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0tdGl0bGVcIj5cdUQ4M0RcdUREMTIgJHtlbnRyeS50aXRsZX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0tYmFkZ2VcIj5EaXNjb3ZlciBpbiBsYXRlciBkaXN0cmljdHM8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB0aGlzLmVsR2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2dsb3NzYXJ5JztcbiAgICB0aGlzLmVsR2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VNb2RhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdub25lJztcbiAgICB0aGlzLmVsQ29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxHbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxDb21wbGV0ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBIVUQgJiBUT09MVElQIFVQREFURVNcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsRGlzdHJpY3RUYWcudGV4dENvbnRlbnQgPSB0aGlzLmxldmVsLmRpc3RyaWN0VGFnO1xuICAgIHRoaXMuZWxEaXN0cmljdE5hbWUudGV4dENvbnRlbnQgPSB0aGlzLmxldmVsLm5hbWU7XG4gICAgdGhpcy5lbFZhbEJyaWRnZXMudGV4dENvbnRlbnQgPSBgJHt0aGlzLmJyaWRnZXMubGVuZ3RofSAvICR7dGhpcy5sZXZlbC5icmlkZ2VCdWRnZXR9YDtcblxuICAgIGNvbnN0IGRpc3RTdHIgPSB0aGlzLm1ldHJpY3MuYXZnRGlzdGFuY2UudG9GaXhlZCgxKTtcbiAgICB0aGlzLmVsVmFsRGlzdGFuY2UudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5icmlkZ2VzLmxlbmd0aCA+IDBcbiAgICAgICAgPyBgJHt0aGlzLmluaXRpYWxEaXN0YW5jZS50b0ZpeGVkKDEpfSBcdTIxOTIgJHtkaXN0U3RyfWBcbiAgICAgICAgOiBgJHtkaXN0U3RyfSBob3BzYDtcbiAgICB0aGlzLmVsVmFsRGlzdGFuY2VHb2FsLnRleHRDb250ZW50ID0gYEdvYWwgXHUyMjY0ICR7dGhpcy5sZXZlbC50YXJnZXREaXN0YW5jZS50b0ZpeGVkKDEpfWA7XG5cbiAgICBjb25zdCBkaXN0TWV0ID0gdGhpcy5tZXRyaWNzLmF2Z0Rpc3RhbmNlIDw9IHRoaXMubGV2ZWwudGFyZ2V0RGlzdGFuY2UgKyAwLjAwNTtcbiAgICB0aGlzLmVsTWV0cmljRGlzdGFuY2UuY2xhc3NMaXN0LnRvZ2dsZSgnZ29hbC1tZXQnLCBkaXN0TWV0KTtcblxuICAgIHRoaXMuZWxWYWxSZWFjaC50ZXh0Q29udGVudCA9IGAke3RoaXMubWV0cmljcy5vcHBvcnR1bml0eVJlYWNoUGN0fSVgO1xuICAgIHRoaXMuZWxWYWxSZWFjaEJhci5zdHlsZS53aWR0aCA9IGAke3RoaXMubWV0cmljcy5vcHBvcnR1bml0eVJlYWNoUGN0fSVgO1xuICAgIGNvbnN0IHJlYWNoTWV0ID0gdGhpcy5tZXRyaWNzLm9wcG9ydHVuaXR5UmVhY2hQY3QgPj0gdGhpcy5sZXZlbC50YXJnZXRSZWFjaDtcbiAgICB0aGlzLmVsTWV0cmljUmVhY2guY2xhc3NMaXN0LnRvZ2dsZSgnZ29hbC1tZXQnLCByZWFjaE1ldCk7XG5cbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmRpc3RyaWN0LXRhYicpLmZvckVhY2goKHRhYikgPT4ge1xuICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKHRhYi5kYXRhc2V0LmxldmVsID8/IDApO1xuICAgICAgdGFiLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlkeCA9PT0gdGhpcy5sZXZlbEluZGV4KTtcbiAgICAgIHRhYi5jbGFzc0xpc3QudG9nZ2xlKCdjb21wbGV0ZWQnLCB0aGlzLnNhdmUuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKExFVkVMU1tpZHhdLmlkKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVwZGF0ZUdsb3NzYXJ5QmFkZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlR2xvc3NhcnlCYWRnZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsR2xvc3NhcnlCYWRnZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc2F2ZS51bmxvY2tlZENvbmNlcHRzLmxlbmd0aH0vJHtDT05DRVBUX09SREVSLmxlbmd0aH1gO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUb29sc1VpKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudG9vbC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IHRvb2wgPSBidG4uZGF0YXNldC50b29sIGFzIFRvb2xJZDtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5sZXZlbC51bmxvY2tlZFRvb2xzLmluY2x1ZGVzKHRvb2wpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF1bmxvY2tlZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5hY3RpdmVUb29sID09PSB0b29sKTtcblxuICAgICAgaWYgKHRvb2wgPT09ICdidWxsZXRpbicpIHtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gdGhpcy5idWxsZXRpbkNoYXJnZXNMZWZ0IDw9IDA7XG4gICAgICAgIHRoaXMuZWxDaGFyZ2VzQnVsbGV0aW4udGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5idWxsZXRpbkNoYXJnZXNMZWZ0KTtcbiAgICAgIH0gZWxzZSBpZiAodG9vbCA9PT0gJ2ludGVydmlldycpIHtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gdGhpcy5pbnRlcnZpZXdDaGFyZ2VzTGVmdCA8PSAwO1xuICAgICAgICB0aGlzLmVsQ2hhcmdlc0ludGVydmlldy50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmludGVydmlld0NoYXJnZXNMZWZ0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUdXRvcmlhbFVpKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8IDAgfHwgdGhpcy50dXRvcmlhbFN0ZXAgPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIHx8IHRoaXMubGV2ZWxJbmRleCAhPT0gMCkge1xuICAgICAgdGhpcy5lbFR1dG9yaWFsQmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdO1xuICAgIHRoaXMuZWxUdXRvcmlhbEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVHV0b3JpYWxUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy5lbFR1dG9yaWFsVGV4dC50ZXh0Q29udGVudCA9IHRoaXMuaXNUb3VjaERldmljZVxuICAgICAgPyBzdGVwLmluc3RydWN0aW9uVG91Y2hcbiAgICAgIDogc3RlcC5pbnN0cnVjdGlvbkRlc2t0b3A7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJPcHBvcnR1bml0eUxlZ2VuZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsT3BwTGVnZW5kLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgb3BwIG9mIHRoaXMubGV2ZWwub3Bwb3J0dW5pdGllcykge1xuICAgICAgY29uc3QgY2hpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gJ29wcC1jaGlwJztcbiAgICAgIGNoaXAuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwib3BwLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke29wcC5jb2xvcn07Ym94LXNoYWRvdzowIDAgOHB4ICR7b3BwLmNvbG9yfVwiPjwvc3Bhbj4ke29wcC5zaG9ydExhYmVsfWA7XG4gICAgICB0aGlzLmVsT3BwTGVnZW5kLmFwcGVuZENoaWxkKGNoaXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1Rvb2x0aXAobm9kZTogTm9kZURlZiwgY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbHVzdGVyID0gdGhpcy5sZXZlbC5jbHVzdGVycy5maW5kKChjKSA9PiBjLmlkID09PSBub2RlLmNsdXN0ZXJJZCkhO1xuICAgIHRoaXMuZWxUdE5hbWUudGV4dENvbnRlbnQgPSBub2RlLm5hbWU7XG4gICAgdGhpcy5lbFR0SG9iYnkudGV4dENvbnRlbnQgPSBgJHtub2RlLmhvYmJ5SWNvbn0gJHtub2RlLmhvYmJ5fWA7XG4gICAgdGhpcy5lbFR0Um9sZS50ZXh0Q29udGVudCA9IGAke25vZGUucm9sZX0gXHUwMEI3ICR7Y2x1c3Rlci5uYW1lfWA7XG5cbiAgICBjb25zdCBvcHBJZHMgPSB0aGlzLm1ldHJpY3Mubm9kZU9wcG9ydHVuaXRpZXMuZ2V0KG5vZGUuaWQpO1xuICAgIGNvbnN0IGxlYWRzID0gb3BwSWRzXG4gICAgICA/IEFycmF5LmZyb20ob3BwSWRzKVxuICAgICAgICAgIC5tYXAoKGlkKSA9PiB0aGlzLmxldmVsLm9wcG9ydHVuaXRpZXMuZmluZCgobykgPT4gby5pZCA9PT0gaWQpPy5zaG9ydExhYmVsKVxuICAgICAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgIDogW107XG5cbiAgICBjb25zdCBpc1Jlc2lzdGFudCA9XG4gICAgICBCb29sZWFuKGNsdXN0ZXIucmVzaXN0YW50KSAmJlxuICAgICAgIXRoaXMuY2xlYXJlZENsdXN0ZXJzLmhhcyhjbHVzdGVyLmlkKSAmJlxuICAgICAgIXRoaXMuaW50ZXJ2aWV3ZWROb2Rlcy5oYXMobm9kZS5pZCk7XG5cbiAgICBjb25zdCBzdGF0dXNQYXJ0czogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAobGVhZHMubGVuZ3RoID4gMCkge1xuICAgICAgc3RhdHVzUGFydHMucHVzaChgTGVhZHM6ICR7bGVhZHMuam9pbignLCAnKX1gKTtcbiAgICB9IGVsc2Uge1xuICAgICAgc3RhdHVzUGFydHMucHVzaCgnTm8gbGVhZHMgcmVjZWl2ZWQgeWV0Jyk7XG4gICAgfVxuICAgIGlmIChpc1Jlc2lzdGFudCkge1xuICAgICAgc3RhdHVzUGFydHMucHVzaCgnXHVEODNEXHVERUUxIEVjaG8gQ2hhbWJlciAobmVlZHMgV2FybSBJbnRybyBvciBDaXZpYyBUb29sKScpO1xuICAgIH1cbiAgICB0aGlzLmVsVHRTdGF0dXMudGV4dENvbnRlbnQgPSBzdGF0dXNQYXJ0cy5qb2luKCcgXHUwMEI3ICcpO1xuXG4gICAgdGhpcy5lbFRvb2x0aXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgY29uc3QgdGlwVyA9IHRoaXMuZWxUb29sdGlwLm9mZnNldFdpZHRoIHx8IDIyMDtcbiAgICBjb25zdCB0aXBIID0gdGhpcy5lbFRvb2x0aXAub2Zmc2V0SGVpZ2h0IHx8IDc2O1xuICAgIGNvbnN0IGxlZnQgPSBNYXRoLm1pbih3aW5kb3cuaW5uZXJXaWR0aCAtIHRpcFcgLSAxNCwgTWF0aC5tYXgoMTQsIGNsaWVudFggKyAxNikpO1xuICAgIGNvbnN0IHRvcCA9IE1hdGgubWluKHdpbmRvdy5pbm5lckhlaWdodCAtIHRpcEggLSAxNCwgTWF0aC5tYXgoMTQsIGNsaWVudFkgLSB0aXBIIC0gMTIpKTtcbiAgICB0aGlzLmVsVG9vbHRpcC5zdHlsZS5sZWZ0ID0gYCR7bGVmdH1weGA7XG4gICAgdGhpcy5lbFRvb2x0aXAuc3R5bGUudG9wID0gYCR7dG9wfXB4YDtcbiAgfVxuXG4gIHByaXZhdGUgaGlkZVRvb2x0aXAoKTogdm9pZCB7XG4gICAgdGhpcy5lbFRvb2x0aXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChcbiAgICBtZXNzYWdlOiBzdHJpbmcsXG4gICAgdmFyaWFudDogJ2luZm8nIHwgJ3dhcm4nIHwgJ2dvbGQnIHwgJ2VtZXJhbGQnID0gJ2luZm8nLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmVsVG9hc3QudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuZWxUb2FzdC5jbGFzc05hbWUgPSAndG9hc3QtYmFubmVyJztcbiAgICBpZiAodmFyaWFudCA9PT0gJ3dhcm4nKSB0aGlzLmVsVG9hc3QuY2xhc3NMaXN0LmFkZCgndG9hc3Qtd2FybicpO1xuICAgIGlmICh2YXJpYW50ID09PSAnZ29sZCcpIHRoaXMuZWxUb2FzdC5jbGFzc0xpc3QuYWRkKCd0b2FzdC1nb2xkJyk7XG4gICAgaWYgKHZhcmlhbnQgPT09ICdlbWVyYWxkJykgdGhpcy5lbFRvYXN0LmNsYXNzTGlzdC5hZGQoJ3RvYXN0LWVtZXJhbGQnKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSAzLjg7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVJY29uKCk6IHZvaWQge1xuICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTSU1VTEFUSU9OIExPT1AgJiBERVRFUk1JTklTVElDIFNURVBcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIGxvb3AgPSAobm93TXM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3dNcyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBub3dNcztcblxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMuZHJhdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuXG4gICAgLy8gUGVyaW9kaWMgU2lnbmFsIEVjaG8gUGluZ3MgZnJvbSBvcHBvcnR1bml0eSBzb3VyY2Ugbm9kZXNcbiAgICB0aGlzLmVjaG9TcGF3blRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLmVjaG9TcGF3blRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuZWNob1NwYXduVGltZXIgPSAxLjY1O1xuICAgICAgZm9yIChjb25zdCBvcHAgb2YgdGhpcy5sZXZlbC5vcHBvcnR1bml0aWVzKSB7XG4gICAgICAgIGNvbnN0IHNyYyA9IHRoaXMubGV2ZWwubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gb3BwLnNvdXJjZU5vZGVJZCk7XG4gICAgICAgIGlmICghc3JjKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5yZW5kZXJlci5nZXROb2RlUG9zaXRpb24oc3JjKTtcbiAgICAgICAgdGhpcy5lY2hvUmluZ3MucHVzaCh7XG4gICAgICAgICAgeDogcG9zLngsXG4gICAgICAgICAgeTogcG9zLnksXG4gICAgICAgICAgcmFkaXVzOiB0aGlzLnJlbmRlcmVyLmdldE5vZGVSYWRpdXMoKSxcbiAgICAgICAgICBtYXhSYWRpdXM6IHRoaXMucmVuZGVyZXIuZ2V0Tm9kZVJhZGl1cygpICsgNTgsXG4gICAgICAgICAgY29sb3I6IG9wcC5jb2xvcixcbiAgICAgICAgICBhbHBoYTogMC43MixcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSBlY2hvIHJpbmdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZWNob1JpbmdzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5lY2hvUmluZ3NbaV07XG4gICAgICByaW5nLnJhZGl1cyArPSBkdCAqIDQ0O1xuICAgICAgcmluZy5hbHBoYSA9IE1hdGgubWF4KDAsIDEgLSByaW5nLnJhZGl1cyAvIHJpbmcubWF4UmFkaXVzKSAqIDAuNzI7XG4gICAgICBpZiAocmluZy5yYWRpdXMgPj0gcmluZy5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5lY2hvUmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgY2FzY2FkZSBwYWNrZXRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2FzY2FkZVBhY2tldHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHBrdCA9IHRoaXMuY2FzY2FkZVBhY2tldHNbaV07XG4gICAgICBpZiAocGt0LmRlbGF5ID4gMCkge1xuICAgICAgICBwa3QuZGVsYXkgLT0gZHQ7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcGt0LnByb2dyZXNzICs9IGR0ICogcGt0LnNwZWVkO1xuICAgICAgaWYgKHBrdC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIC8vIEFycml2YWwgYnVyc3QgcmluZ1xuICAgICAgICBjb25zdCBkZXN0ID0gdGhpcy5sZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBwa3QudG9Ob2RlSWQpO1xuICAgICAgICBpZiAoZGVzdCkge1xuICAgICAgICAgIGNvbnN0IHBvcyA9IHRoaXMucmVuZGVyZXIuZ2V0Tm9kZVBvc2l0aW9uKGRlc3QpO1xuICAgICAgICAgIHRoaXMuZWNob1JpbmdzLnB1c2goe1xuICAgICAgICAgICAgeDogcG9zLngsXG4gICAgICAgICAgICB5OiBwb3MueSxcbiAgICAgICAgICAgIHJhZGl1czogdGhpcy5yZW5kZXJlci5nZXROb2RlUmFkaXVzKCkgKiAwLjgsXG4gICAgICAgICAgICBtYXhSYWRpdXM6IHRoaXMucmVuZGVyZXIuZ2V0Tm9kZVJhZGl1cygpICsgMzQsXG4gICAgICAgICAgICBjb2xvcjogcGt0LmNvbG9yLFxuICAgICAgICAgICAgYWxwaGE6IDAuODUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5jYXNjYWRlUGFja2V0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSByZXNpc3RhbmNlIGZsYXNoZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yZXNpc3RhbmNlRmxhc2hlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5yZXNpc3RhbmNlRmxhc2hlc1tpXS50aW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnJlc2lzdGFuY2VGbGFzaGVzW2ldLnRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5yZXNpc3RhbmNlRmxhc2hlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVG9hc3QgZmFkZVxuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy50b2FzdFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5lbFRvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExldmVsIGNvbXBsZXRlIGRlbGF5ZWQgdHJpZ2dlciAoYWZ0ZXIgY2FzY2FkZSBmaW5pc2hlcyEpXG4gICAgaWYgKHRoaXMubGV2ZWxDb21wbGV0ZVBlbmRpbmdUaW1lciA+PSAwICYmIHRoaXMuYWN0aXZlTW9kYWwgPT09ICdub25lJykge1xuICAgICAgdGhpcy5sZXZlbENvbXBsZXRlUGVuZGluZ1RpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMubGV2ZWxDb21wbGV0ZVBlbmRpbmdUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMubGV2ZWxDb21wbGV0ZVBlbmRpbmdUaW1lciA9IC0xO1xuICAgICAgICB0aGlzLmNvbXBsZXRlTGV2ZWwoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXcoKTogdm9pZCB7XG4gICAgY29uc3QgdHV0b3JpYWxIaWdobGlnaHRJZHMgPVxuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPj0gMCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aFxuICAgICAgICA/IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXS5oaWdobGlnaHROb2RlSWRzID8/IFtdXG4gICAgICAgIDogW107XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih7XG4gICAgICBsZXZlbDogdGhpcy5sZXZlbCxcbiAgICAgIGJyaWRnZXM6IHRoaXMuYnJpZGdlcyxcbiAgICAgIG1ldHJpY3M6IHRoaXMubWV0cmljcyxcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIHNlbGVjdGVkTm9kZUlkOiB0aGlzLnNlbGVjdGVkTm9kZUlkLFxuICAgICAgaG92ZXJlZE5vZGVJZDogdGhpcy5ob3ZlcmVkTm9kZUlkLFxuICAgICAgaG92ZXJlZEJyaWRnZUlkOiB0aGlzLmhvdmVyZWRCcmlkZ2VJZCxcbiAgICAgIGRyYWdnaW5nRnJvbU5vZGVJZDogdGhpcy5kcmFnZ2luZ0Zyb21Ob2RlSWQsXG4gICAgICBwb2ludGVyWDogdGhpcy5wb2ludGVyUG9zLngsXG4gICAgICBwb2ludGVyWTogdGhpcy5wb2ludGVyUG9zLnksXG4gICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICBjbGVhcmVkQ2x1c3RlcnM6IHRoaXMuY2xlYXJlZENsdXN0ZXJzLFxuICAgICAgYnVsbGV0aW5Ob2RlSWRzOiB0aGlzLmJ1bGxldGluTm9kZUlkcyxcbiAgICAgIGludGVydmlld2VkTm9kZXM6IHRoaXMuaW50ZXJ2aWV3ZWROb2RlcyxcbiAgICAgIGNhc2NhZGVQYWNrZXRzOiB0aGlzLmNhc2NhZGVQYWNrZXRzLFxuICAgICAgZWNob1JpbmdzOiB0aGlzLmVjaG9SaW5ncyxcbiAgICAgIHJlc2lzdGFuY2VGbGFzaGVzOiB0aGlzLnJlc2lzdGFuY2VGbGFzaGVzLFxuICAgICAgdHV0b3JpYWxIaWdobGlnaHRJZHMsXG4gICAgICBpc1RvdWNoRGV2aWNlOiB0aGlzLmlzVG91Y2hEZXZpY2UsXG4gICAgICBpc1RpdGxlU2NyZWVuOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbGV2ZWxJbmRleDogdGhpcy5sZXZlbEluZGV4LFxuICAgICAgbGV2ZWxOYW1lOiB0aGlzLmxldmVsLm5hbWUsXG4gICAgICBzY29yZTogTWF0aC5yb3VuZCh0aGlzLm1ldHJpY3Mub3Bwb3J0dW5pdHlSZWFjaFBjdCAqIDEwICsgTWF0aC5tYXgoMCwgdGhpcy5pbml0aWFsRGlzdGFuY2UgLSB0aGlzLm1ldHJpY3MuYXZnRGlzdGFuY2UpICogMTAwKSxcbiAgICAgIGJyaWRnZXNVc2VkOiB0aGlzLmJyaWRnZXMubGVuZ3RoLFxuICAgICAgYnJpZGdlQnVkZ2V0OiB0aGlzLmxldmVsLmJyaWRnZUJ1ZGdldCxcbiAgICAgIGF2Z0Rpc3RhbmNlOiBNYXRoLnJvdW5kKHRoaXMubWV0cmljcy5hdmdEaXN0YW5jZSAqIDEwMCkgLyAxMDAsXG4gICAgICB0YXJnZXREaXN0YW5jZTogdGhpcy5sZXZlbC50YXJnZXREaXN0YW5jZSxcbiAgICAgIHJlYWNoUGN0OiB0aGlzLm1ldHJpY3Mub3Bwb3J0dW5pdHlSZWFjaFBjdCxcbiAgICAgIHRhcmdldFJlYWNoOiB0aGlzLmxldmVsLnRhcmdldFJlYWNoLFxuICAgICAgYWN0aXZlVG9vbDogdGhpcy5hY3RpdmVUb29sLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIHVubG9ja2VkQ29uY2VwdHNDb3VudDogdGhpcy5zYXZlLnVubG9ja2VkQ29uY2VwdHMubGVuZ3RoLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5kcmF3KCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgaWYgKHNlbGYuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgICAgc2VsZi5zdGFydEdhbWUoKTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLmxvYWRMZXZlbChpbmRleCwgZmFsc2UpO1xuICAgICAgICBzZWxmLmRyYXcoKTtcbiAgICAgIH0sXG4gICAgICB3aXJlQnJpZGdlKGZyb21JZDogc3RyaW5nLCB0b0lkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICAgICAgcmV0dXJuIHNlbGYudHJ5V2lyZUJyaWRnZShmcm9tSWQsIHRvSWQpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5zdGFydEdhbWUoKTtcbiAgICAgIH0sXG4gICAgICBkaXNtaXNzTW9kYWwoKTogdm9pZCB7XG4gICAgICAgIGlmIChzZWxmLmFjdGl2ZU1vZGFsID09PSAnY29uY2VwdCcpIHtcbiAgICAgICAgICBzZWxmLmRpc21pc3NDb25jZXB0TW9kYWwoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLmNsb3NlTW9kYWxzKCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBnYW1lID0gbmV3IFdlYWtUaWVzR2FtZSgpO1xudm9pZCBnYW1lLmluaXQoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFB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QUFJLE1BQU0sV0FBVyxVQUFVO0FBQUEsUUFDN0MsRUFBRSxNQUFNLE1BQU0sSUFBSSxNQUFNLFdBQVcsVUFBVTtBQUFBLFFBQzdDLEVBQUUsTUFBTSxNQUFNLElBQUksTUFBTSxXQUFXLFVBQVU7QUFBQSxRQUM3QyxFQUFFLE1BQU0sTUFBTSxJQUFJLE1BQU0sV0FBVyxVQUFVO0FBQUEsUUFFN0MsRUFBRSxNQUFNLE1BQU0sSUFBSSxNQUFNLFdBQVcsV0FBVztBQUFBLFFBQzlDLEVBQUUsTUFBTSxNQUFNLElBQUksTUFBTSxXQUFXLFdBQVc7QUFBQSxRQUM5QyxFQUFFLE1BQU0sTUFBTSxJQUFJLE1BQU0sV0FBVyxXQUFXO0FBQUEsUUFDOUMsRUFBRSxNQUFNLE1BQU0sSUFBSSxNQUFNLFdBQVcsV0FBVztBQUFBLFFBQzlDLEVBQUUsTUFBTSxNQUFNLElBQUksTUFBTSxXQUFXLFdBQVc7QUFBQSxRQUU5QyxFQUFFLE1BQU0sTUFBTSxJQUFJLE1BQU0sV0FBVyxXQUFXO0FBQUEsUUFDOUMsRUFBRSxNQUFNLE1BQU0sSUFBSSxNQUFNLFdBQVcsV0FBVztBQUFBLFFBQzlDLEVBQUUsTUFBTSxNQUFNLElBQUksTUFBTSxXQUFXLFdBQVc7QUFBQSxRQUM5QyxFQUFFLE1BQU0sTUFBTSxJQUFJLE1BQU0sV0FBVyxXQUFXO0FBQUEsUUFDOUMsRUFBRSxNQUFNLE1BQU0sSUFBSSxNQUFNLFdBQVcsV0FBVztBQUFBLE1BQ2hEO0FBQUEsTUFDQSxlQUFlO0FBQUEsUUFDYjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsWUFBWTtBQUFBLFVBQ1osT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sY0FBYztBQUFBLFFBQ2hCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsWUFBWTtBQUFBLFVBQ1osT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sY0FBYztBQUFBLFFBQ2hCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0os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
