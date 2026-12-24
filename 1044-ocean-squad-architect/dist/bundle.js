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
  var SoundController = class {
    audio;
    bgmLoaded = false;
    unlocked = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "ocean_squad_muted_v1"
      });
    }
    async unlockAndStart() {
      if (!this.unlocked) {
        this.unlocked = true;
        await this.audio.unlock();
      }
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        const res = await this.audio.load({
          bgm: "assets/audio/bgm_studio.mp3"
        });
        if (res.loaded.includes("bgm")) {
          this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
        }
      }
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    play(name, intensity = 1) {
      if (this.audio.isMuted()) return;
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || ctx.state !== "running") return;
      const now = ctx.currentTime;
      const tone = (freq, duration, type, gainPeak, delay = 0, endFreq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + delay);
        if (endFreq !== void 0) {
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(40, endFreq),
            now + delay + duration
          );
        }
        gain.gain.setValueAtTime(1e-4, now + delay);
        gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + delay + duration);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.02);
      };
      switch (name) {
        case "click":
          tone(640, 0.055, "triangle", 0.16, 0, 520);
          break;
        case "pickup":
          tone(420, 0.07, "sine", 0.18, 0, 580);
          break;
        case "drop":
          tone(340, 0.09, "triangle", 0.24, 0, 480);
          tone(680, 0.12, "sine", 0.14, 0.03, 720);
          break;
        case "remove":
          tone(460, 0.09, "sine", 0.16, 0, 310);
          break;
        case "synergy": {
          const base = 440 + Math.min(5, Math.max(0, intensity)) * 45;
          tone(base, 0.18, "sine", 0.18, 0);
          tone(base * 1.25, 0.22, "triangle", 0.16, 0.06);
          tone(base * 1.5, 0.28, "sine", 0.16, 0.12);
          break;
        }
        case "milestone":
          tone(523.25, 0.16, "triangle", 0.2, 0);
          tone(659.25, 0.18, "sine", 0.18, 0.08);
          tone(783.99, 0.26, "sine", 0.2, 0.16);
          break;
        case "friction":
          tone(392, 0.14, "triangle", 0.22, 0, 360);
          tone(311.13, 0.24, "triangle", 0.22, 0.14, 290);
          break;
        case "mediateGood":
          tone(523.25, 0.14, "sine", 0.2, 0);
          tone(659.25, 0.16, "sine", 0.18, 0.07);
          tone(783.99, 0.18, "sine", 0.18, 0.14);
          tone(1046.5, 0.34, "triangle", 0.22, 0.21);
          break;
        case "mediateMid":
          tone(440, 0.15, "sine", 0.18, 0);
          tone(554.37, 0.22, "triangle", 0.16, 0.09);
          break;
        case "mediatePoor":
          tone(310, 0.18, "sawtooth", 0.1, 0, 250);
          tone(240, 0.24, "triangle", 0.14, 0.12, 200);
          break;
        case "checkin":
          tone(587.33, 0.12, "sine", 0.18, 0);
          tone(880, 0.24, "triangle", 0.18, 0.08);
          break;
        case "victory":
          tone(523.25, 0.18, "triangle", 0.22, 0);
          tone(659.25, 0.18, "triangle", 0.22, 0.1);
          tone(783.99, 0.2, "triangle", 0.22, 0.2);
          tone(1046.5, 0.42, "sine", 0.26, 0.3);
          break;
      }
    }
  };

  // src/data.ts
  var OCEAN_KEYS = ["O", "C", "E", "A", "S"];
  var TRAIT_INFO = {
    O: {
      key: "O",
      letter: "O",
      name: "Openness",
      shortName: "Openness",
      color: "#c084fc",
      glow: "rgba(192, 132, 252, 0.45)",
      plainDefinition: "Curiosity, imagination, and eagerness to try fresh ideas or creative approaches.",
      highExample: 'Loves brainstorming wild prototypes, art, and "what if?" questions.',
      lowExample: "Prefers tried-and-true methods, clear steps, and practical routines.",
      realLifeTip: "Pair high-Openness brainstormers with detail-focused finishers so great ideas actually ship!"
    },
    C: {
      key: "C",
      letter: "C",
      name: "Conscientiousness",
      shortName: "Conscientious",
      color: "#34d399",
      glow: "rgba(52, 211, 153, 0.45)",
      plainDefinition: "Organization, dependability, planning ahead, and sticking with tasks until they are done.",
      highExample: "Builds checklists, tracks deadlines, and double-checks every detail.",
      lowExample: "Works spontaneously and flexibly, but may lose track of schedules.",
      realLifeTip: "Shared checklists and mini-deadlines help spontaneous teammates stay in sync without feeling boxed in."
    },
    E: {
      key: "E",
      letter: "E",
      name: "Extraversion",
      shortName: "Extraversion",
      color: "#fb923c",
      glow: "rgba(251, 146, 60, 0.45)",
      plainDefinition: "Social energy, speaking up in groups, and getting energized by collaborating or presenting.",
      highExample: "Loves pitching to judges, interviewing people, and rallying team energy.",
      lowExample: "Recharges in quiet focus, listens deeply, and shines in written or solo work.",
      realLifeTip: "Great teams mix talkers and quiet thinkers\u2014give introverts a turn to share before deciding!"
    },
    A: {
      key: "A",
      letter: "A",
      name: "Agreeableness",
      shortName: "Agreeable",
      color: "#38bdf8",
      glow: "rgba(56, 189, 248, 0.45)",
      plainDefinition: "Kindness, empathy, cooperation, and caring about keeping the whole group working smoothly.",
      highExample: "Listens warmly, checks how others feel, and builds bridges during disagreements.",
      lowExample: "Direct, competitive, and focused on honest critique over politeness.",
      realLifeTip: "Direct teammates spot flaws fast, while high-Agreeableness teammates keep feedback constructive."
    },
    S: {
      key: "S",
      letter: "N/S",
      name: "Emotional Stability",
      shortName: "Stability",
      color: "#facc15",
      glow: "rgba(250, 204, 21, 0.45)",
      plainDefinition: 'Staying calm, steady, and resilient when plans change or deadlines get tight (the calm side of "N" in OCEAN).',
      highExample: "Keeps a cool head during last-minute glitches and reassures stressed peers.",
      lowExample: "Feels stress and worry more strongly\u2014often spotting risks early, but needing support.",
      realLifeTip: "When pressure spikes, calm teammates anchor the room while planners break big scares into tiny next steps."
    }
  };
  var ROLES = [
    {
      id: "none",
      name: "Flex Member",
      shortLabel: "No Role",
      boostTrait: null,
      boostAmount: 0,
      description: "Contributes natural OCEAN strengths evenly across the team."
    },
    {
      id: "creative",
      name: "Creative Lead",
      shortLabel: "Creative +8 O",
      boostTrait: "O",
      boostAmount: 8,
      description: "Leads brainstorming and design choices (+8 Openness)."
    },
    {
      id: "planner",
      name: "Project Planner",
      shortLabel: "Planner +8 C",
      boostTrait: "C",
      boostAmount: 8,
      description: "Tracks checklists, supplies, and milestones (+8 Conscientiousness)."
    },
    {
      id: "presenter",
      name: "Outreach Lead",
      shortLabel: "Outreach +8 E",
      boostTrait: "E",
      boostAmount: 8,
      description: "Handles demos, pitches, and group energy (+8 Extraversion)."
    },
    {
      id: "mediator",
      name: "Team Mediator",
      shortLabel: "Mediator +8 A/S",
      boostTrait: "A",
      boostAmount: 8,
      description: "Checks in on teammates and keeps collaboration calm (+8 Agreeableness, +4 Stability)."
    }
  ];
  var CANDIDATES = [
    {
      id: "maya",
      name: "Maya Lin",
      archetype: "The Idea Spark",
      portrait: "assets/sprites/char_maya.png",
      accentColor: "#c084fc",
      traits: { O: 92, C: 48, E: 76, A: 70, S: 62 },
      strength: "Invents bold concepts & eye-catching visuals.",
      blindSpot: "Jumps to new ideas before finishing rough drafts.",
      bio: "Always carries a sketchbook full of wild prototypes.",
      bestTrait: "O",
      lowTrait: "C"
    },
    {
      id: "devon",
      name: "Devon Brooks",
      archetype: "The Checklist Pro",
      portrait: "assets/sprites/char_devon.png",
      accentColor: "#34d399",
      traits: { O: 54, C: 94, E: 44, A: 72, S: 78 },
      strength: "Keeps schedules rock-solid & catches tiny errors.",
      blindSpot: "Gets flustered when plans change suddenly.",
      bio: "Color-codes timelines so nothing gets forgotten.",
      bestTrait: "C",
      lowTrait: "E"
    },
    {
      id: "sofia",
      name: "Sofia Reyes",
      archetype: "The Bridge Builder",
      portrait: "assets/sprites/char_sofia.png",
      accentColor: "#38bdf8",
      traits: { O: 68, C: 66, E: 74, A: 95, S: 82 },
      strength: "Helps everyone feel heard & cools down debates.",
      blindSpot: "Sometimes avoids tough feedback to keep peace.",
      bio: "Turns awkward group meetings into friendly teamwork.",
      bestTrait: "A",
      lowTrait: "C"
    },
    {
      id: "liam",
      name: "Liam Patel",
      archetype: "The Stage Captain",
      portrait: "assets/sprites/char_liam.png",
      accentColor: "#fb923c",
      traits: { O: 74, C: 58, E: 95, A: 66, S: 68 },
      strength: "Energizes audiences, pitches & recruits helpers.",
      blindSpot: "Can talk over quieter teammates when excited.",
      bio: "Loves live demos and rallying classmates together.",
      bestTrait: "E",
      lowTrait: "C"
    },
    {
      id: "zoe",
      name: "Zoe Okafor",
      archetype: "The Calm Anchor",
      portrait: "assets/sprites/char_zoe.png",
      accentColor: "#facc15",
      traits: { O: 64, C: 82, E: 38, A: 80, S: 95 },
      strength: "Unshakable focus during crunch-time glitches.",
      blindSpot: "Rarely speaks up unless directly invited.",
      bio: "Stays cool and methodical even with 5 minutes left.",
      bestTrait: "S",
      lowTrait: "E"
    },
    {
      id: "noah",
      name: "Noah Kim",
      archetype: "The Deep Maker",
      portrait: "assets/sprites/char_noah.png",
      accentColor: "#818cf8",
      traits: { O: 88, C: 80, E: 34, A: 58, S: 74 },
      strength: "Builds clever working prototypes & loves testing.",
      blindSpot: "Prefers solo focus and forgets to share updates.",
      bio: "Headphones on, soldering iron ready, ideas flowing.",
      bestTrait: "O",
      lowTrait: "E"
    },
    {
      id: "chloe",
      name: "Chloe Vance",
      archetype: "The Audience Empath",
      portrait: "assets/sprites/char_chloe.png",
      accentColor: "#22d3ee",
      traits: { O: 82, C: 46, E: 68, A: 92, S: 50 },
      strength: "Spots what users need & supports stressed peers.",
      blindSpot: "Worries deeply when deadlines tighten.",
      bio: "Designs projects with real people in mind.",
      bestTrait: "A",
      lowTrait: "C"
    },
    {
      id: "marcus",
      name: "Marcus Grant",
      archetype: "The Finisher",
      portrait: "assets/sprites/char_marcus.png",
      accentColor: "#f59e0b",
      traits: { O: 44, C: 91, E: 84, A: 48, S: 86 },
      strength: "Drives fast decisions & ships projects on time.",
      blindSpot: "Direct blunt tone can ruffle sensitive peers.",
      bio: "Lives by the motto: done beats perfect.",
      bestTrait: "C",
      lowTrait: "O"
    }
  ];
  var PROJECTS = [
    {
      id: "science_fair",
      index: 0,
      title: "School Science Fair",
      category: "STEM Lab \xB7 3-Person Squad",
      subtitle: "Build & present a Solar Water Purifier prototype.",
      description: "Your squad needs creative design (Openness), careful testing (Conscientiousness), and steady teamwork to impress the science judges.",
      slotCount: 3,
      targets: { O: 66, C: 66, E: 56, A: 64, S: 64 },
      milestones: [
        {
          id: "sf_1",
          title: "Idea Sketch",
          focusTrait: "O",
          description: "Brainstorming how to channel sunlight efficiently."
        },
        {
          id: "sf_2",
          title: "Filter Build",
          focusTrait: "C",
          description: "Measuring layers and sealing the test chamber."
        },
        {
          id: "sf_3",
          title: "Lab Trials",
          focusTrait: "S",
          description: "Running cloudy-water tests and fixing leaks calmly."
        },
        {
          id: "sf_4",
          title: "Judge Demo",
          focusTrait: "E",
          description: "Explaining the science clearly to parents and judges."
        }
      ],
      realLifeTakeaway: "No single person is maxed out on every OCEAN trait\u2014great teams combine different peaks to cover each other\u2019s blind spots!",
      candidatePoolIds: ["maya", "devon", "sofia", "liam", "zoe"]
    },
    {
      id: "community_garden",
      index: 1,
      title: "Community Garden Launch",
      category: "Civic Action \xB7 3-Person Squad",
      subtitle: "Rally neighbors, plan raised beds, and host Planting Day.",
      description: "Outreach and volunteer harmony matter most here! Assign real-world Roles to boost specific OCEAN strengths.",
      slotCount: 3,
      targets: { O: 62, C: 68, E: 70, A: 72, S: 66 },
      unlocksTool: "roles",
      unlockLabel: "New Tool: Role Assignment",
      milestones: [
        {
          id: "cg_1",
          title: "Plot Layout",
          focusTrait: "O",
          description: "Designing accessible paths and pollinator corners."
        },
        {
          id: "cg_2",
          title: "Neighbor Outreach",
          focusTrait: "E",
          description: "Inviting local families and signing up volunteers."
        },
        {
          id: "cg_3",
          title: "Supply Schedule",
          focusTrait: "C",
          description: "Coordinating soil, tools, and watering shifts."
        },
        {
          id: "cg_4",
          title: "Planting Day",
          focusTrait: "A",
          description: "Welcoming everyone and keeping volunteers smiling."
        }
      ],
      realLifeTakeaway: "Giving teammates clear real-world roles (Planner, Outreach, Mediator) channels their natural strengths and prevents overlap.",
      candidatePoolIds: ["maya", "devon", "sofia", "liam", "zoe", "chloe"]
    },
    {
      id: "robotics_showcase",
      index: 2,
      title: "Robotics Club Showcase",
      category: "Engineering \xB7 4-Person Squad",
      subtitle: "Design, code, and debug an autonomous classroom rover.",
      description: "High precision and calm debugging under demo-day pressure. Use Milestone Check-Ins during the build to catch stress early!",
      slotCount: 4,
      targets: { O: 72, C: 76, E: 58, A: 66, S: 74 },
      unlocksTool: "checkin",
      unlockLabel: "New Tool: Team Check-In",
      milestones: [
        {
          id: "rb_1",
          title: "Sensor Concept",
          focusTrait: "O",
          description: "Designing an obstacle-avoiding rover chassis."
        },
        {
          id: "rb_2",
          title: "Code & Wiring",
          focusTrait: "C",
          description: "Writing clean motor logic and checking batteries."
        },
        {
          id: "rb_3",
          title: "Arena Stress Test",
          focusTrait: "S",
          description: "Debugging unexpected turns without panicking."
        },
        {
          id: "rb_4",
          title: "Live Showcase",
          focusTrait: "E",
          description: "Narrating the rover run for the school assembly."
        }
      ],
      realLifeTakeaway: "Quick 2-minute Team Check-Ins (stand-ups) help quiet makers share blockers before small bugs become big emergencies.",
      candidatePoolIds: ["maya", "devon", "sofia", "liam", "zoe", "noah", "marcus"]
    },
    {
      id: "yearbook_media",
      index: 3,
      title: "Yearbook & Media Studio",
      category: "Editorial \xB7 4-Person Squad",
      subtitle: "Produce the school\u2019s digital & print yearbook on a tight deadline.",
      description: "The ultimate all-around challenge: creative spreads, strict print deadlines, student interviews, and calm conflict coaching.",
      slotCount: 4,
      targets: { O: 70, C: 74, E: 70, A: 72, S: 72 },
      unlocksTool: "playbook",
      unlockLabel: "New Tool: Coaching Playbook",
      milestones: [
        {
          id: "yb_1",
          title: "Theme & Art",
          focusTrait: "O",
          description: "Crafting a memorable visual theme for the whole school."
        },
        {
          id: "yb_2",
          title: "Campus Interviews",
          focusTrait: "E",
          description: "Gathering quotes and photos from every club."
        },
        {
          id: "yb_3",
          title: "Proof & Print Lock",
          focusTrait: "C",
          description: "Verifying every student name and layout margin."
        },
        {
          id: "yb_4",
          title: "Launch Assembly",
          focusTrait: "A",
          description: "Celebrating contributors and handing out copies."
        }
      ],
      realLifeTakeaway: "Understanding OCEAN traits lets you coach through clashes with empathy\u2014turning different working styles into a superpower!",
      candidatePoolIds: ["maya", "devon", "sofia", "liam", "zoe", "noah", "chloe", "marcus"]
    }
  ];
  var FRICTION_EVENTS = [
    {
      id: "brainstorm_vs_checklist",
      title: "Scope Creep Clash!",
      category: "Openness vs. Conscientiousness",
      triggerHint: "O_vs_C",
      story: ([a, b]) => `${a} wants to redesign the whole layout with a cool new idea right before the deadline, while ${b} is frustrated because the checklist was almost finished.`,
      choices: [
        {
          id: "timebox_idea",
          label: "Time-box a 15-minute mini-test for the new idea, keeping the finished version as backup.",
          traitTag: "Balances O + C",
          outcome: "great",
          moraleDelta: 14,
          qualityDelta: 12,
          explanation: "Smart mediation! Time-boxing honors curiosity (Openness) while protecting the deadline and backup plan (Conscientiousness)."
        },
        {
          id: "vote_quickly",
          label: "Hold a quick majority vote and move on immediately.",
          traitTag: "Fast Decision",
          outcome: "okay",
          moraleDelta: 4,
          qualityDelta: 5,
          explanation: "Voting keeps the schedule moving, though the outvoted teammate may still feel unheard unless you explain the trade-off."
        },
        {
          id: "ban_changes",
          label: "Tell them to stop brainstorming and stick strictly to the original sheet.",
          traitTag: "Rigid Control",
          outcome: "poor",
          moraleDelta: -10,
          qualityDelta: 2,
          explanation: 'Shutting down ideas abruptly lowers energy. Next time, park great late ideas in a "Version 2" list so everyone feels respected.'
        }
      ]
    },
    {
      id: "quiet_voice_drowned",
      title: "Unheard Teammate",
      category: "Extraversion Gap",
      triggerHint: "E_imbalance",
      story: ([a, b]) => `During a lively huddle, ${a} shares five rapid-fire ideas in a row. ${b} has noticed a critical flaw in the plan, but stays quiet because they can\u2019t get a word in.`,
      choices: [
        {
          id: "round_robin",
          label: 'Pause for a 1-minute "silent sticky-note" round so everyone shares one thought uninterrupted.',
          traitTag: "Includes Low-E",
          outcome: "great",
          moraleDelta: 15,
          qualityDelta: 13,
          explanation: "Awesome facilitation! Quiet thinkers (lower Extraversion) often spot hidden flaws\u2014structured turns let their insights shine."
        },
        {
          id: "ask_after",
          label: "Let the huddle finish, then ask them privately for feedback later.",
          traitTag: "1-on-1 Check",
          outcome: "okay",
          moraleDelta: 6,
          qualityDelta: 5,
          explanation: "Private follow-ups help, though inviting quieter voices into the group discussion builds stronger team trust."
        },
        {
          id: "keep_momentum",
          label: "Keep the energetic momentum going\u2014if someone has an issue, they can speak up.",
          traitTag: "Unbalanced Floor",
          outcome: "poor",
          moraleDelta: -12,
          qualityDelta: -6,
          explanation: "In fast meetings, quieter teammates rarely interrupt. Great leaders actively create space for every voice."
        }
      ]
    },
    {
      id: "crunch_time_stress",
      title: "Deadline Jitters!",
      category: "Emotional Stability Check",
      triggerHint: "low_S",
      story: ([a, b]) => `A key part just broke during testing! ${a} starts worrying that the whole project will fail, while ${b} tries to push forward without pausing.`,
      choices: [
        {
          id: "calm_triage",
          label: "Take a 2-minute breather, acknowledge the stress, and split the fix into two tiny 5-minute steps.",
          traitTag: "Builds Stability",
          outcome: "great",
          moraleDelta: 16,
          qualityDelta: 10,
          explanation: "Textbook emotional coaching! Validating feelings first and shrinking a scary problem into small steps restores calm focus."
        },
        {
          id: "swap_tasks",
          label: "Quietly hand the broken piece to someone else so they don\u2019t have to worry.",
          traitTag: "Short-Term Relief",
          outcome: "okay",
          moraleDelta: 5,
          qualityDelta: 4,
          explanation: "Swapping tasks eases immediate pressure, but working through a small recovery step together builds lasting confidence."
        },
        {
          id: "say_dont_worry",
          label: 'Tell them to "just relax and stop stressing" so the team doesn\u2019t lose time.',
          traitTag: "Dismissive",
          outcome: "poor",
          moraleDelta: -11,
          qualityDelta: -4,
          explanation: 'Telling a stressed teammate to "just relax" usually backfires. Practical micro-steps work much better!'
        }
      ]
    },
    {
      id: "blunt_feedback_clash",
      title: "Blunt Critique Friction",
      category: "Agreeableness Balance",
      triggerHint: "low_A",
      story: ([a, b]) => `${a} points out directly that the presentation slides look "cluttered and confusing." ${b}, who spent hours designing them, feels stung and pulls back.`,
      choices: [
        {
          id: "reframe_feedback",
          label: 'Guide a "Glow & Grow" review: name one part that works well, then co-edit the confusing slide together.',
          traitTag: "Empathy + Honesty",
          outcome: "great",
          moraleDelta: 15,
          qualityDelta: 12,
          explanation: "Great bridge-building! You kept the honest improvement (low-A strength) while framing it with kindness (high-A empathy)."
        },
        {
          id: "soften_changes",
          label: "Keep the slides mostly as-is so nobody\u2019s feelings get hurt.",
          traitTag: "Avoids Conflict",
          outcome: "okay",
          moraleDelta: 6,
          qualityDelta: -2,
          explanation: "Harmony matters, but skipping helpful fixes lowers project quality. Kind honesty beats silent avoidance!"
        },
        {
          id: "side_with_critic",
          label: "Agree that feelings don\u2019t matter as much as getting a top score.",
          traitTag: "Harsh Tone",
          outcome: "poor",
          moraleDelta: -13,
          qualityDelta: 2,
          explanation: "Teammates who feel disrespected disengage quickly. Constructive framing gets both high quality AND high morale."
        }
      ]
    },
    {
      id: "solo_silo_update",
      title: "Silent Progress Gap",
      category: "Communication Sync",
      triggerHint: "general",
      story: ([a, b]) => `${a} went deep into solo work for an hour and built a great component\u2014but ${b} didn\u2019t know what changed, so their two halves don\u2019t quite fit together yet.`,
      choices: [
        {
          id: "mini_standup",
          label: 'Run a 3-minute "Show & Align" huddle so both teammates sketch how their pieces connect.',
          traitTag: "Workflow Sync",
          outcome: "great",
          moraleDelta: 13,
          qualityDelta: 12,
          explanation: 'Real-world teams use quick "stand-up" check-ins to respect deep solo focus while keeping everyone\u2019s pieces compatible!'
        },
        {
          id: "patch_adapter",
          label: "Have one teammate quickly patch the gap alone to save meeting time.",
          traitTag: "Quick Patch",
          outcome: "okay",
          moraleDelta: 3,
          qualityDelta: 5,
          explanation: "Patching works in a pinch, though syncing up early prevents double work later."
        },
        {
          id: "redo_together",
          label: "Ask them to start over from scratch and stay glued together the whole time.",
          traitTag: "Over-Correcting",
          outcome: "poor",
          moraleDelta: -9,
          qualityDelta: -4,
          explanation: "Independent work is valuable! Short alignment check-ins beat micromanaging every minute."
        }
      ]
    }
  ];
  var CONCEPT_EXPLAINERS = {
    blindspots: {
      id: "blindspots",
      badge: "Psychology Insight",
      title: "Covering Blind Spots Together",
      body: "Every person has natural peaks AND blind spots on the Big Five (OCEAN) spectrum. Notice how pairing a high-Openness brainstormer with a high-Conscientiousness planner lifts the whole team\u2019s radar into the green target zone!",
      realWorldLink: "Real-World Skill: Instead of wishing everyone worked the same way, great team builders match complementary strengths."
    },
    roles: {
      id: "roles",
      badge: "Workflow Tool Unlocked",
      title: "Real-World Role Assignment",
      body: "You can now assign a specific Role to each slotted teammate! Tap the role pill on any filled squad slot to designate a Creative Lead, Project Planner, Outreach Lead, or Team Mediator for a +8 trait boost.",
      realWorldLink: "Real-World Skill: Clear roles prevent teammates from stepping on each other\u2019s toes and help quieter members own their domain."
    },
    friction: {
      id: "friction",
      badge: "Team Dynamics",
      title: "Team Friction Events",
      body: "Even balanced squads experience friction when different personality styles collide under deadline pressure. Friction isn\u2019t failure\u2014it\u2019s a chance to practice guided mediation!",
      realWorldLink: "Real-World Skill: Naming the difference in working styles turns personal arguments into solvable teamwork puzzles."
    },
    checkin: {
      id: "checkin",
      badge: "Workflow Tool Unlocked",
      title: "Milestone Team Check-In",
      body: 'During a project run, you now have a "Team Check-In" button! Triggering a quick stand-up boosts Morale and Quality when you see your squad working through a tough milestone.',
      realWorldLink: "Real-World Skill: Engineers, designers, and student clubs use 2-minute stand-ups to spot roadblocks early."
    },
    playbook: {
      id: "playbook",
      badge: "Workflow Tool Unlocked",
      title: "Conflict Coaching Playbook",
      body: "Your Mediation screen now displays OCEAN trait tags on every coaching option, helping you connect real-life communication habits directly to the Big Five traits.",
      realWorldLink: "Real-World Skill: Recognizing which trait is driving a reaction helps you choose the most empathetic response."
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "welcome_radar",
      title: "1. Meet the OCEAN Radar",
      body: "This 5-axis pentagon measures the scientific Big Five traits: Openness, Conscientiousness, Extraversion, Agreeableness, and Emotional Stability. Tap any glowing trait badge on the chart to read its plain-language meaning\u2014or click Next!",
      highlightSelector: ".radar-stage",
      actionHint: "Tap a trait badge (O, C, E, A, S) or click Next"
    },
    {
      id: "add_first",
      title: "2. Draft Your First Teammate",
      body: "Drag any student card into an empty Squad Slot (or just tap a card to assign them!). Watch how their personal OCEAN shape blooms onto the radar chart.",
      highlightSelector: ".roster-panel",
      actionHint: "Drag or tap a candidate card to fill Slot 1",
      requiresAction: "slot_first"
    },
    {
      id: "hit_targets",
      title: "3. Reach the Green Target Zone",
      body: "The dashed emerald pentagon shows what the Science Fair needs. Fill all 3 Squad Slots with complementary personalities until all 5 OCEAN targets light up!",
      highlightSelector: ".slots-bar",
      actionHint: "Fill all 3 slots and cover all 5 target traits",
      requiresAction: "meet_targets"
    },
    {
      id: "launch_now",
      title: "4. Launch Your Project!",
      body: 'Awesome squad balance! Click "Launch Project" to watch your team tackle real milestones\u2014and be ready to coach them if a teamwork clash pops up.',
      highlightSelector: "#btn-launch",
      actionHint: "Click Launch Project to begin!",
      requiresAction: "launch"
    }
  ];

  // src/radar.ts
  var RadarRenderer = class {
    canvas;
    ctx;
    dpr = 1;
    width = 640;
    height = 480;
    currentValues = { O: 0, C: 0, E: 0, A: 0, S: 0 };
    targetValues = { O: 0, C: 0, E: 0, A: 0, S: 0 };
    thresholdValues = { O: 65, C: 65, E: 60, A: 65, S: 65 };
    previewValues = null;
    previewColor = "#c084fc";
    memberOverlays = [];
    activeTrait = null;
    hoveredTrait = null;
    titleDemoMode = true;
    animTime = 0;
    axisHitboxes = [];
    particles = [];
    onTraitSelect;
    centerX = 320;
    centerY = 240;
    radius = 140;
    constructor(canvas, onTraitSelect) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
      this.onTraitSelect = onTraitSelect;
      this.handlePointerMove = this.handlePointerMove.bind(this);
      this.handlePointerDown = this.handlePointerDown.bind(this);
      this.canvas.addEventListener("pointermove", this.handlePointerMove);
      this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    }
    dispose() {
      this.canvas.removeEventListener("pointermove", this.handlePointerMove);
      this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(200, Math.round(rect.width));
      this.height = Math.max(200, Math.round(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
    }
    setTitleDemoMode(enabled) {
      this.titleDemoMode = enabled;
    }
    setThresholds(thresholds) {
      this.thresholdValues = { ...thresholds };
    }
    setSquadProfile(combined, overlays) {
      this.targetValues = { ...combined };
      this.memberOverlays = overlays;
    }
    setPreviewProfile(profile, color = "#c084fc") {
      this.previewValues = profile ? { ...profile } : null;
      this.previewColor = color;
    }
    setActiveTrait(key) {
      this.activeTrait = key;
    }
    burstAtTrait(key) {
      const idx = OCEAN_KEYS.indexOf(key);
      if (idx < 0) return;
      const angle = this.axisAngle(idx);
      const val = Math.max(20, this.targetValues[key]) / 100;
      const x = this.centerX + Math.cos(angle) * this.radius * val;
      const y = this.centerY + Math.sin(angle) * this.radius * val;
      const color = TRAIT_INFO[key].color;
      for (let i = 0; i < 14; i++) {
        const a = Math.PI * 2 * i / 14 + Math.random() * 0.3;
        const spd = 35 + Math.random() * 75;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          color,
          size: 2.5 + Math.random() * 3
        });
      }
    }
    burstCelebration() {
      for (const key of OCEAN_KEYS) {
        this.burstAtTrait(key);
      }
    }
    update(dt) {
      this.animTime += dt;
      const lerpSpeed = Math.min(1, dt * 8.5);
      for (const key of OCEAN_KEYS) {
        let goal = this.targetValues[key];
        if (this.titleDemoMode) {
          const idx = OCEAN_KEYS.indexOf(key);
          goal = 62 + Math.sin(this.animTime * 1.1 + idx * 1.25) * 22;
        }
        this.currentValues[key] += (goal - this.currentValues[key]) * lerpSpeed;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);
      const minDim = Math.min(this.width, this.height);
      const labelPadding = minDim < 320 ? 52 : 68;
      this.radius = Math.max(58, minDim * 0.5 - labelPadding);
      this.centerX = this.width * 0.5;
      this.centerY = this.height * 0.52;
      const bgGlow = ctx.createRadialGradient(
        this.centerX,
        this.centerY,
        this.radius * 0.1,
        this.centerX,
        this.centerY,
        this.radius * 1.35
      );
      bgGlow.addColorStop(0, "rgba(56, 189, 248, 0.12)");
      bgGlow.addColorStop(0.55, "rgba(139, 92, 246, 0.05)");
      bgGlow.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, this.width, this.height);
      for (let ring = 1; ring <= 5; ring++) {
        const frac = ring / 5;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = this.axisAngle(i);
          const x = this.centerX + Math.cos(a) * this.radius * frac;
          const y = this.centerY + Math.sin(a) * this.radius * frac;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = ring === 5 ? "rgba(148, 163, 184, 0.36)" : "rgba(148, 163, 184, 0.16)";
        ctx.lineWidth = ring === 5 ? 1.5 : 1;
        ctx.stroke();
        if (ring === 3 || ring === 5) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
          ctx.font = '600 10px "VarelaRound", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(
            `${ring * 20}`,
            this.centerX + 12,
            this.centerY - this.radius * frac + 2
          );
        }
      }
      for (let i = 0; i < 5; i++) {
        const a = this.axisAngle(i);
        const key = OCEAN_KEYS[i];
        const info = TRAIT_INFO[key];
        const isHighlighted = this.activeTrait === key || this.hoveredTrait === key;
        ctx.beginPath();
        ctx.moveTo(this.centerX, this.centerY);
        ctx.lineTo(
          this.centerX + Math.cos(a) * this.radius,
          this.centerY + Math.sin(a) * this.radius
        );
        ctx.strokeStyle = isHighlighted ? info.color : "rgba(148, 163, 184, 0.24)";
        ctx.lineWidth = isHighlighted ? 2.2 : 1;
        ctx.stroke();
      }
      if (!this.titleDemoMode) {
        this.drawPolygon(
          this.thresholdValues,
          "rgba(52, 211, 153, 0.08)",
          "rgba(52, 211, 153, 0.85)",
          2,
          [6, 5]
        );
      }
      if (!this.titleDemoMode && this.memberOverlays.length > 0) {
        for (const member of this.memberOverlays) {
          this.drawPolygon(
            member.profile,
            this.hexToRgba(member.color, 0.08),
            this.hexToRgba(member.color, 0.42),
            1.2
          );
        }
      }
      const grad = ctx.createLinearGradient(
        this.centerX - this.radius,
        this.centerY - this.radius,
        this.centerX + this.radius,
        this.centerY + this.radius
      );
      grad.addColorStop(0, "rgba(192, 132, 252, 0.34)");
      grad.addColorStop(0.5, "rgba(56, 189, 248, 0.32)");
      grad.addColorStop(1, "rgba(52, 211, 153, 0.36)");
      this.drawPolygon(
        this.currentValues,
        grad,
        "#38bdf8",
        2.8,
        void 0,
        "rgba(56, 189, 248, 0.5)"
      );
      if (!this.titleDemoMode && this.previewValues) {
        this.drawPolygon(
          this.previewValues,
          this.hexToRgba(this.previewColor, 0.16),
          this.previewColor,
          2.2,
          [4, 4]
        );
      }
      for (let i = 0; i < 5; i++) {
        const key = OCEAN_KEYS[i];
        const val = Math.max(0, Math.min(100, this.currentValues[key]));
        const a = this.axisAngle(i);
        const x = this.centerX + Math.cos(a) * this.radius * (val / 100);
        const y = this.centerY + Math.sin(a) * this.radius * (val / 100);
        const met = !this.titleDemoMode && this.targetValues[key] >= this.thresholdValues[key];
        ctx.beginPath();
        ctx.arc(x, y, met ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fillStyle = TRAIT_INFO[key].color;
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      this.axisHitboxes = [];
      const compact = minDim < 320;
      const badgeOffset = compact ? 30 : 40;
      for (let i = 0; i < 5; i++) {
        const key = OCEAN_KEYS[i];
        const info = TRAIT_INFO[key];
        const a = this.axisAngle(i);
        const bx = this.centerX + Math.cos(a) * (this.radius + badgeOffset);
        const by = this.centerY + Math.sin(a) * (this.radius + badgeOffset);
        const isActive = this.activeTrait === key || this.hoveredTrait === key;
        const met = !this.titleDemoMode && this.targetValues[key] >= this.thresholdValues[key] && this.targetValues[key] > 0;
        const badgeR = compact ? 15 : 18;
        this.axisHitboxes.push({ key, x: bx, y: by, r: badgeR + 12 });
        if (isActive || met) {
          ctx.beginPath();
          ctx.arc(bx, by, badgeR + 4, 0, Math.PI * 2);
          ctx.fillStyle = met ? "rgba(52, 211, 153, 0.2)" : info.glow;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? info.color : "rgba(15, 23, 42, 0.92)";
        ctx.fill();
        ctx.strokeStyle = met ? "#34d399" : info.color;
        ctx.lineWidth = isActive ? 2.5 : 2;
        ctx.stroke();
        ctx.fillStyle = isActive ? "#0f172a" : info.color;
        ctx.font = `700 ${compact ? 11 : 13}px "ChakraPetch", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(info.letter, bx, by + 0.5);
        const labelY = by + (Math.sin(a) > 0.35 ? badgeR + 13 : -(badgeR + 12));
        const scoreVal = Math.round(this.targetValues[key]);
        const threshVal = this.thresholdValues[key];
        const labelText = this.titleDemoMode ? info.shortName : `${info.shortName} ${scoreVal}/${threshVal}`;
        ctx.font = `700 ${compact ? 10 : 12}px "VarelaRound", sans-serif`;
        const textWidth = ctx.measureText(labelText).width;
        const pillW = textWidth + 14;
        const pillH = compact ? 17 : 20;
        const clampedX = Math.max(
          pillW * 0.5 + 4,
          Math.min(this.width - pillW * 0.5 - 4, bx)
        );
        const clampedY = Math.max(
          pillH * 0.5 + 4,
          Math.min(this.height - pillH * 0.5 - 4, labelY)
        );
        this.roundRect(
          ctx,
          clampedX - pillW * 0.5,
          clampedY - pillH * 0.5,
          pillW,
          pillH,
          9
        );
        ctx.fillStyle = met ? "rgba(6, 78, 59, 0.9)" : "rgba(15, 23, 42, 0.88)";
        ctx.fill();
        ctx.strokeStyle = met ? "rgba(52, 211, 153, 0.8)" : "rgba(148, 163, 184, 0.32)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = met ? "#a7f3d0" : "#f1f5f9";
        ctx.fillText(labelText, clampedX, clampedY + 0.5);
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    drawPolygon(profile, fillStyle, strokeStyle, lineWidth, dash, shadowColor) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const key = OCEAN_KEYS[i];
        const val = Math.max(0, Math.min(100, profile[key])) / 100;
        const a = this.axisAngle(i);
        const x = this.centerX + Math.cos(a) * this.radius * val;
        const y = this.centerY + Math.sin(a) * this.radius * val;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      if (dash) ctx.setLineDash(dash);
      if (shadowColor) {
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 12;
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
      ctx.restore();
    }
    axisAngle(index) {
      return -Math.PI / 2 + index * Math.PI * 2 / 5;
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
    hexToRgba(hex, alpha) {
      const clean = hex.replace("#", "");
      if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (const hb of this.axisHitboxes) {
        const dx = x - hb.x;
        const dy = y - hb.y;
        if (dx * dx + dy * dy <= hb.r * hb.r) {
          return hb.key;
        }
      }
      return null;
    }
    handlePointerMove(e) {
      const hit = this.hitTest(e.clientX, e.clientY);
      this.hoveredTrait = hit;
      this.canvas.style.cursor = hit ? "pointer" : "default";
    }
    handlePointerDown(e) {
      const hit = this.hitTest(e.clientX, e.clientY);
      if (hit) {
        this.onTraitSelect(hit);
      }
    }
  };

  // src/game.ts
  var SAVE_KEY = "ocean_squad_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedProjectIndex: 0,
    completedStars: {},
    bestScore: 0,
    seenExplainers: [],
    tutorialCompleted: false
  };
  var OceanSquadGame = class {
    sound = new SoundController();
    radar;
    save = structuredClone(DEFAULT_SAVE);
    mode = "title";
    paused = false;
    score = 0;
    projectIndex = 0;
    slots = [];
    previousMetKeys = /* @__PURE__ */ new Set();
    // Tutorial state
    tutorialActive = false;
    tutorialStep = 0;
    explainerQueue = [];
    activeExplainerId = null;
    // Runner state
    quality = 50;
    morale = 80;
    milestoneIndex = 0;
    milestoneProgress = 0;
    // 0..1 within current milestone
    frictionTriggers = [];
    usedFrictionIds = /* @__PURE__ */ new Set();
    activeFriction = null;
    checkinCharges = 0;
    checkinCooldown = 0;
    // Drag state
    draggingCandidateId = null;
    dragStartX = 0;
    dragStartY = 0;
    isDragging = false;
    // Loop state
    rafId = null;
    lastTimestamp = 0;
    unsubscribeAutoSave = null;
    // DOM references
    el = {
      topHud: document.getElementById("top-hud"),
      projectTabs: document.getElementById("project-tabs"),
      hudScore: document.getElementById("hud-score"),
      btnGuide: document.getElementById("btn-guide"),
      btnMute: document.getElementById("btn-mute"),
      projectBrief: document.getElementById("project-brief"),
      briefCategory: document.getElementById("brief-category"),
      briefTitle: document.getElementById("brief-title"),
      briefDesc: document.getElementById("brief-desc"),
      synergyBadge: document.getElementById("synergy-badge"),
      radarStage: document.getElementById("radar-stage"),
      radarCanvas: document.getElementById("radar-canvas"),
      traitTooltip: document.getElementById("trait-tooltip"),
      tooltipLetter: document.getElementById("tooltip-letter"),
      tooltipName: document.getElementById("tooltip-name"),
      tooltipDef: document.getElementById("tooltip-def"),
      tooltipHigh: document.getElementById("tooltip-high"),
      tooltipLow: document.getElementById("tooltip-low"),
      tooltipTip: document.getElementById("tooltip-tip"),
      tooltipClose: document.getElementById("tooltip-close"),
      slotsBar: document.getElementById("slots-bar"),
      slotsGrid: document.getElementById("slots-grid"),
      synergyNote: document.getElementById("synergy-note"),
      btnClearSquad: document.getElementById("btn-clear-squad"),
      btnLaunch: document.getElementById("btn-launch"),
      rosterPanel: document.getElementById("roster-panel"),
      rosterCount: document.getElementById("roster-count"),
      rosterHint: document.getElementById("roster-hint"),
      candidateList: document.getElementById("candidate-list"),
      runnerPanel: document.getElementById("runner-panel"),
      metricQuality: document.getElementById("metric-quality"),
      metricMorale: document.getElementById("metric-morale"),
      barQuality: document.getElementById("bar-quality"),
      barMorale: document.getElementById("bar-morale"),
      milestoneTrack: document.getElementById("milestone-track"),
      runnerLog: document.getElementById("runner-log"),
      btnCheckin: document.getElementById("btn-checkin"),
      tutorialBanner: document.getElementById("tutorial-banner"),
      tutorialTitle: document.getElementById("tutorial-title"),
      tutorialBody: document.getElementById("tutorial-body"),
      tutorialHint: document.getElementById("tutorial-hint"),
      btnTutorialSkip: document.getElementById("btn-tutorial-skip"),
      btnTutorialNext: document.getElementById("btn-tutorial-next"),
      titleOverlay: document.getElementById("title-overlay"),
      btnStart: document.getElementById("btn-start"),
      btnTitleMute: document.getElementById("btn-title-mute"),
      explainerModal: document.getElementById("explainer-modal"),
      explainerBadge: document.getElementById("explainer-badge"),
      explainerTitle: document.getElementById("explainer-title"),
      explainerBody: document.getElementById("explainer-body"),
      explainerReal: document.getElementById("explainer-real"),
      btnExplainerOk: document.getElementById("btn-explainer-ok"),
      mediationModal: document.getElementById("mediation-modal"),
      medCategory: document.getElementById("med-category"),
      medTitle: document.getElementById("med-title"),
      medPair: document.getElementById("med-pair"),
      medStory: document.getElementById("med-story"),
      medChoices: document.getElementById("med-choices"),
      medFeedback: document.getElementById("med-feedback"),
      medFeedbackHead: document.getElementById("med-feedback-head"),
      medFeedbackText: document.getElementById("med-feedback-text"),
      btnMedContinue: document.getElementById("btn-med-continue"),
      debriefModal: document.getElementById("debrief-modal"),
      debriefTitle: document.getElementById("debrief-title"),
      debriefStars: document.getElementById("debrief-stars"),
      debriefQuality: document.getElementById("debrief-quality"),
      debriefMorale: document.getElementById("debrief-morale"),
      debriefPoints: document.getElementById("debrief-points"),
      debriefUnlock: document.getElementById("debrief-unlock"),
      debriefTakeaway: document.getElementById("debrief-takeaway"),
      btnDebriefReplay: document.getElementById("btn-debrief-replay"),
      btnDebriefNext: document.getElementById("btn-debrief-next"),
      guideModal: document.getElementById("guide-modal"),
      guideList: document.getElementById("guide-list"),
      btnGuideClose: document.getElementById("btn-guide-close"),
      btnGuideOk: document.getElementById("btn-guide-ok"),
      dragGhost: document.getElementById("drag-ghost")
    };
    constructor() {
      this.radar = new RadarRenderer(this.el.radarCanvas, (key) => {
        this.sound.play("click");
        this.showTraitTooltip(key);
      });
      this.bindEvents();
      this.populateGuideModal();
      this.updateMuteLabels();
      this.updateControlCopy();
    }
    async init() {
      this.radar.resize();
      window.addEventListener("resize", this.handleResize);
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.save = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            unlockedProjectIndex: Number.isFinite(raw.unlockedProjectIndex) ? Math.max(0, Math.min(PROJECTS.length - 1, raw.unlockedProjectIndex)) : 0,
            bestScore: Number.isFinite(raw.bestScore) ? raw.bestScore : 0,
            completedStars: raw.completedStars && typeof raw.completedStars === "object" ? { ...raw.completedStars } : {},
            seenExplainers: Array.isArray(raw.seenExplainers) ? [...raw.seenExplainers] : [],
            tutorialCompleted: Boolean(raw.tutorialCompleted)
          };
        }
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
      this.score = this.save.bestScore;
      this.el.hudScore.textContent = String(this.score);
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          [SAVE_KEY]: {
            ...this.save,
            bestScore: Math.max(this.save.bestScore, this.score)
          }
        }),
        { intervalMs: 12e3 }
      );
      this.exposeWindowHandle();
      this.startLoop();
    }
    dispose() {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.handleResize);
      this.radar.dispose();
      this.unsubscribeAutoSave?.();
    }
    handleResize = () => {
      this.radar.resize();
    };
    updateControlCopy() {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      this.el.rosterHint.textContent = isTouch ? "Tap a card or drag to a slot" : "Drag onto a slot or click to assign";
    }
    bindEvents() {
      this.el.btnStart.addEventListener("click", () => {
        void this.sound.unlockAndStart();
        this.sound.play("click");
        this.enterGame();
      });
      const toggleMute = () => {
        void this.sound.unlockAndStart();
        this.sound.toggleMute();
        this.updateMuteLabels();
        this.sound.play("click");
      };
      this.el.btnMute.addEventListener("click", toggleMute);
      this.el.btnTitleMute.addEventListener("click", toggleMute);
      this.el.tooltipClose.addEventListener("click", () => {
        this.sound.play("click");
        this.hideTraitTooltip();
      });
      this.el.btnClearSquad.addEventListener("click", () => {
        this.sound.play("remove");
        this.clearSquad();
      });
      this.el.btnLaunch.addEventListener("click", () => {
        this.sound.play("synergy", 5);
        this.launchProject();
      });
      this.el.btnCheckin.addEventListener("click", () => {
        this.triggerTeamCheckin();
      });
      this.el.btnTutorialSkip.addEventListener("click", () => {
        this.sound.play("click");
        this.finishTutorial();
      });
      this.el.btnTutorialNext.addEventListener("click", () => {
        this.sound.play("click");
        this.advanceTutorial();
      });
      this.el.btnExplainerOk.addEventListener("click", () => {
        this.sound.play("click");
        this.closeExplainer();
      });
      this.el.btnMedContinue.addEventListener("click", () => {
        this.sound.play("click");
        this.closeMediation();
      });
      this.el.btnDebriefReplay.addEventListener("click", () => {
        this.sound.play("click");
        this.el.debriefModal.classList.add("hidden");
        this.loadProject(this.projectIndex);
      });
      this.el.btnDebriefNext.addEventListener("click", () => {
        this.sound.play("click");
        this.el.debriefModal.classList.add("hidden");
        const nextIdx = (this.projectIndex + 1) % PROJECTS.length;
        this.loadProject(nextIdx);
      });
      this.el.btnGuide.addEventListener("click", () => {
        this.sound.play("click");
        this.el.guideModal.classList.remove("hidden");
      });
      const closeGuide = () => {
        this.sound.play("click");
        this.el.guideModal.classList.add("hidden");
      };
      this.el.btnGuideClose.addEventListener("click", closeGuide);
      this.el.btnGuideOk.addEventListener("click", closeGuide);
      window.addEventListener("pointermove", this.handleDragMove);
      window.addEventListener("pointerup", this.handleDragEnd);
      window.addEventListener("pointercancel", this.handleDragEnd);
    }
    updateMuteLabels() {
      const muted = this.sound.isMuted();
      this.el.btnMute.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
      this.el.btnTitleMute.textContent = muted ? "\u{1F507} Audio Off" : "\u{1F50A} Audio On";
    }
    enterGame() {
      this.el.titleOverlay.classList.add("hidden");
      document.getElementById("workspace")?.classList.remove("title-mode");
      this.el.topHud.classList.remove("hidden");
      this.el.projectBrief.classList.remove("hidden");
      this.radar.setTitleDemoMode(false);
      this.loadProject(0);
      requestAnimationFrame(() => this.radar.resize());
    }
    currentProject() {
      return PROJECTS[this.projectIndex];
    }
    isRolesUnlocked() {
      return this.projectIndex >= 1 || this.save.unlockedProjectIndex >= 1;
    }
    isCheckinUnlocked() {
      return this.projectIndex >= 2 || this.save.unlockedProjectIndex >= 2;
    }
    isPlaybookUnlocked() {
      return this.projectIndex >= 3 || this.save.unlockedProjectIndex >= 3;
    }
    loadProject(index) {
      this.projectIndex = Math.max(0, Math.min(PROJECTS.length - 1, index));
      const proj = this.currentProject();
      this.mode = "build";
      this.activeFriction = null;
      this.previousMetKeys.clear();
      this.slots = Array.from({ length: proj.slotCount }, () => ({
        candidateId: null,
        role: "none"
      }));
      this.el.slotsBar.classList.remove("hidden");
      this.el.rosterPanel.classList.remove("hidden");
      document.getElementById("workspace")?.classList.remove("title-mode");
      this.el.runnerPanel.classList.add("hidden");
      this.el.mediationModal.classList.add("hidden");
      this.el.debriefModal.classList.add("hidden");
      this.hideTraitTooltip();
      this.el.briefCategory.textContent = proj.category;
      this.el.briefTitle.textContent = proj.title;
      this.el.briefDesc.textContent = proj.description;
      this.radar.setThresholds(proj.targets);
      this.radar.setPreviewProfile(null);
      this.renderProjectTabs();
      this.renderSlots();
      this.renderCandidates();
      this.recomputeSynergy(false);
      if (this.projectIndex === 0 && !this.save.tutorialCompleted) {
        this.tutorialActive = true;
        this.tutorialStep = 0;
        this.renderTutorial();
      } else {
        this.tutorialActive = false;
        this.clearTutorialHighlight();
        this.el.tutorialBanner.classList.add("hidden");
      }
      if (proj.unlocksTool) {
        this.queueExplainer(proj.unlocksTool);
      }
      requestAnimationFrame(() => this.radar.resize());
    }
    renderProjectTabs() {
      this.el.projectTabs.innerHTML = "";
      PROJECTS.forEach((proj, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `project-tab${idx === this.projectIndex ? " active" : ""}`;
        const unlocked = idx <= this.save.unlockedProjectIndex;
        btn.disabled = !unlocked || this.mode === "running";
        const stars = this.save.completedStars[proj.id] || 0;
        const starStr = stars > 0 ? ` ${"\u2605".repeat(stars)}` : "";
        btn.textContent = unlocked ? `${idx + 1}. ${proj.title.split(" ")[0]}${starStr}` : `\u{1F512} ${idx + 1}`;
        btn.title = unlocked ? proj.title : "Complete previous project to unlock";
        btn.addEventListener("click", () => {
          if (idx !== this.projectIndex && this.mode !== "running") {
            this.sound.play("click");
            this.loadProject(idx);
          }
        });
        this.el.projectTabs.appendChild(btn);
      });
    }
    getCandidate(id) {
      return id ? CANDIDATES.find((c) => c.id === id) : void 0;
    }
    isCandidateSlotted(id) {
      return this.slots.some((s) => s.candidateId === id);
    }
    assignCandidateToSlot(candidateId, preferredSlotIndex) {
      if (this.mode !== "build") return;
      const existingIndex = this.slots.findIndex((s) => s.candidateId === candidateId);
      if (preferredSlotIndex !== void 0) {
        if (existingIndex === preferredSlotIndex) return;
        if (existingIndex >= 0) {
          const temp = this.slots[preferredSlotIndex].candidateId;
          this.slots[preferredSlotIndex].candidateId = candidateId;
          this.slots[existingIndex].candidateId = temp;
        } else {
          this.slots[preferredSlotIndex].candidateId = candidateId;
        }
      } else {
        if (existingIndex >= 0) {
          this.slots[existingIndex].candidateId = null;
          this.slots[existingIndex].role = "none";
          this.sound.play("remove");
          this.radar.setPreviewProfile(null);
          this.renderSlots();
          this.renderCandidates();
          this.recomputeSynergy(true);
          return;
        }
        const emptyIdx = this.slots.findIndex((s) => s.candidateId === null);
        if (emptyIdx === -1) {
          this.slots[this.slots.length - 1].candidateId = candidateId;
        } else {
          this.slots[emptyIdx].candidateId = candidateId;
        }
      }
      this.sound.play("drop");
      this.radar.setPreviewProfile(null);
      this.renderSlots();
      this.renderCandidates();
      this.recomputeSynergy(true);
      this.checkTutorialProgress();
    }
    clearSquad() {
      this.slots.forEach((s) => {
        s.candidateId = null;
        s.role = "none";
      });
      this.previousMetKeys.clear();
      this.renderSlots();
      this.renderCandidates();
      this.recomputeSynergy(false);
    }
    computeSynergy() {
      const proj = this.currentProject();
      const members = this.slots.map((s) => ({ cand: this.getCandidate(s.candidateId), role: s.role })).filter((m) => Boolean(m.cand));
      const combined = { O: 0, C: 0, E: 0, A: 0, S: 0 };
      const notes = [];
      let blindSpotCovered = false;
      if (members.length > 0) {
        for (const key of OCEAN_KEYS) {
          const vals = members.map((m) => m.cand.traits[key]);
          const avg = vals.reduce((acc, v) => acc + v, 0) / vals.length;
          const maxVal = Math.max(...vals);
          const minVal = Math.min(...vals);
          let bonus = 0;
          if (members.length >= 2 && maxVal >= 76 && minVal <= 55) {
            bonus += 6;
            blindSpotCovered = true;
          }
          if (this.isRolesUnlocked()) {
            for (const m of members) {
              const roleDef = ROLES.find((r) => r.id === m.role);
              if (roleDef && roleDef.boostTrait === key) {
                bonus += 5;
              }
              if (m.role === "mediator" && key === "S") {
                bonus += 3;
              }
            }
          }
          combined[key] = Math.min(100, Math.round(avg + bonus));
        }
        if (blindSpotCovered) {
          notes.push("Complementary Synergy! High peaks are covering blind spots (+6).");
        }
      }
      let metCount = 0;
      for (const key of OCEAN_KEYS) {
        if (combined[key] >= proj.targets[key]) metCount++;
      }
      return {
        combined,
        metCount,
        totalTargets: 5,
        allMet: metCount === 5 && members.length === proj.slotCount,
        synergyBonus: blindSpotCovered ? 10 : 0,
        complementaryNotes: notes,
        blindSpotCovered
      };
    }
    recomputeSynergy(playEffects) {
      const proj = this.currentProject();
      const analysis = this.computeSynergy();
      const filledCount = this.slots.filter((s) => s.candidateId !== null).length;
      const overlays = this.slots.map((s) => this.getCandidate(s.candidateId)).filter((c) => Boolean(c)).map((c) => ({ profile: c.traits, color: c.accentColor }));
      this.radar.setSquadProfile(analysis.combined, overlays);
      let newlyMet = false;
      for (const key of OCEAN_KEYS) {
        const met = analysis.combined[key] >= proj.targets[key];
        if (met && !this.previousMetKeys.has(key)) {
          newlyMet = true;
          if (playEffects) this.radar.burstAtTrait(key);
        }
        if (met) this.previousMetKeys.add(key);
        else this.previousMetKeys.delete(key);
      }
      if (playEffects && newlyMet) {
        this.sound.play("synergy", analysis.metCount);
      }
      this.el.synergyBadge.textContent = `${analysis.metCount} / 5 Targets`;
      this.el.synergyBadge.classList.toggle("ready", analysis.allMet);
      if (filledCount < proj.slotCount) {
        const left = proj.slotCount - filledCount;
        this.el.synergyNote.textContent = analysis.complementaryNotes[0] || `Add ${left} more teammate${left > 1 ? "s" : ""} to complete your squad.`;
      } else if (analysis.allMet) {
        this.el.synergyNote.textContent = "All 5 OCEAN targets balanced! Your squad is ready to launch.";
      } else {
        const missing = OCEAN_KEYS.filter(
          (k) => analysis.combined[k] < proj.targets[k]
        ).map((k) => TRAIT_INFO[k].shortName);
        this.el.synergyNote.textContent = `Boost needed: ${missing.join(", ")}${this.isRolesUnlocked() ? " (try Roles or swapping!)" : " (try swapping a teammate!)"}`;
      }
      this.el.btnLaunch.disabled = filledCount < proj.slotCount;
      this.el.btnLaunch.textContent = analysis.allMet ? "Launch Balanced Squad \u2192" : filledCount === proj.slotCount ? "Launch Squad Anyway \u2192" : `Fill ${proj.slotCount} Slots to Launch`;
      if (analysis.blindSpotCovered && !this.tutorialActive && filledCount >= 2) {
        this.queueExplainer("blindspots");
      }
    }
    renderSlots() {
      const showRoles = this.isRolesUnlocked();
      this.el.slotsGrid.innerHTML = "";
      this.slots.forEach((slot, idx) => {
        const div = document.createElement("div");
        div.className = `squad-slot${slot.candidateId ? " filled" : ""}`;
        div.dataset.slotIndex = String(idx);
        const cand = this.getCandidate(slot.candidateId);
        if (!cand) {
          const empty = document.createElement("div");
          empty.className = "slot-empty-label";
          empty.textContent = `Slot ${idx + 1} \xB7 Drop or Tap Card`;
          div.appendChild(empty);
        } else {
          const row = document.createElement("div");
          row.className = "slot-member-row";
          const img = document.createElement("img");
          img.className = "slot-avatar";
          img.src = cand.portrait;
          img.alt = cand.name;
          img.style.borderColor = cand.accentColor;
          const info = document.createElement("div");
          info.className = "slot-info";
          info.innerHTML = `<div class="slot-name">${cand.name}</div><div class="slot-arch">${cand.archetype}</div>`;
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "slot-remove";
          rm.textContent = "\u2715";
          rm.title = `Remove ${cand.name}`;
          rm.addEventListener("click", (e) => {
            e.stopPropagation();
            this.sound.play("remove");
            this.slots[idx].candidateId = null;
            this.slots[idx].role = "none";
            this.renderSlots();
            this.renderCandidates();
            this.recomputeSynergy(true);
          });
          row.append(img, info, rm);
          div.appendChild(row);
          if (showRoles) {
            const select = document.createElement("select");
            select.className = "role-select";
            select.setAttribute("aria-label", `Role for ${cand.name}`);
            for (const role of ROLES) {
              const opt = document.createElement("option");
              opt.value = role.id;
              opt.textContent = role.shortLabel;
              if (slot.role === role.id) opt.selected = true;
              select.appendChild(opt);
            }
            select.addEventListener("change", () => {
              this.sound.play("click");
              this.slots[idx].role = select.value;
              this.recomputeSynergy(true);
            });
            div.appendChild(select);
          }
        }
        this.el.slotsGrid.appendChild(div);
      });
    }
    renderCandidates() {
      const proj = this.currentProject();
      const pool = proj.candidatePoolIds.map((id) => this.getCandidate(id)).filter((c) => Boolean(c));
      const availableCount = pool.filter((c) => !this.isCandidateSlotted(c.id)).length;
      this.el.rosterCount.textContent = `${availableCount} Available`;
      this.el.candidateList.innerHTML = "";
      for (const cand of pool) {
        const assigned = this.isCandidateSlotted(cand.id);
        const card = document.createElement("div");
        card.className = `candidate-card${assigned ? " assigned" : ""}`;
        card.dataset.candidateId = cand.id;
        const barsHtml = OCEAN_KEYS.map((k) => {
          const val = cand.traits[k];
          const info = TRAIT_INFO[k];
          return `
          <div class="mini-trait">
            <div class="mini-trait-top">
              <span style="color:${info.color}">${info.letter}</span>
              <span>${val}</span>
            </div>
            <div class="mini-track">
              <div class="mini-fill" style="width:${val}%;background:${info.color}"></div>
            </div>
          </div>
        `;
        }).join("");
        card.innerHTML = `
        <div class="cand-top">
          <img class="cand-portrait" src="${cand.portrait}" alt="${cand.name}" style="border-color:${cand.accentColor}" />
          <div class="cand-meta">
            <div class="cand-name-row">
              <span class="cand-name">${cand.name}</span>
              <span class="cand-status-pill${assigned ? " in-squad" : ""}">
                ${assigned ? "\u2713 In Squad" : "+ Add"}
              </span>
            </div>
            <div class="cand-arch">${cand.archetype}</div>
          </div>
        </div>
        <div class="cand-bars">${barsHtml}</div>
        <div class="cand-notes">
          <div class="note-str">\u2726 ${cand.strength}</div>
          <div class="note-blind">\u2691 Blind Spot: ${cand.blindSpot}</div>
        </div>
      `;
        card.addEventListener("pointerenter", (e) => {
          if (e.pointerType === "mouse" && !assigned) {
            this.radar.setPreviewProfile(cand.traits, cand.accentColor);
          }
        });
        card.addEventListener("pointerleave", () => {
          if (!this.isDragging) {
            this.radar.setPreviewProfile(null);
          }
        });
        card.addEventListener("pointerdown", (e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          this.draggingCandidateId = cand.id;
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
          this.isDragging = false;
        });
        this.el.candidateList.appendChild(card);
      }
    }
    handleDragMove = (e) => {
      if (!this.draggingCandidateId || this.mode !== "build") return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (!this.isDragging && Math.hypot(dx, dy) > 10) {
        this.isDragging = true;
        const cand = this.getCandidate(this.draggingCandidateId);
        if (cand) {
          this.sound.play("pickup");
          this.radar.setPreviewProfile(cand.traits, cand.accentColor);
          this.el.dragGhost.innerHTML = `<img src="${cand.portrait}" alt="" /><span>${cand.name}</span>`;
          this.el.dragGhost.classList.remove("hidden");
        }
      }
      if (this.isDragging) {
        this.el.dragGhost.style.left = `${e.clientX}px`;
        this.el.dragGhost.style.top = `${e.clientY}px`;
        const slotEls = this.el.slotsGrid.querySelectorAll(".squad-slot");
        slotEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          const over = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
          el.classList.toggle("drop-hover", over);
        });
      }
    };
    handleDragEnd = (e) => {
      if (!this.draggingCandidateId) return;
      const candId = this.draggingCandidateId;
      this.draggingCandidateId = null;
      const slotEls = this.el.slotsGrid.querySelectorAll(".squad-slot");
      let droppedSlotIdx;
      slotEls.forEach((el) => {
        el.classList.remove("drop-hover");
        const rect = el.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          droppedSlotIdx = Number(el.dataset.slotIndex);
        }
      });
      this.el.dragGhost.classList.add("hidden");
      this.radar.setPreviewProfile(null);
      if (this.isDragging) {
        this.isDragging = false;
        if (droppedSlotIdx !== void 0) {
          this.assignCandidateToSlot(candId, droppedSlotIdx);
        }
      } else {
        this.assignCandidateToSlot(candId);
      }
    };
    // --- Trait Tooltip ---
    showTraitTooltip(key) {
      const info = TRAIT_INFO[key];
      this.radar.setActiveTrait(key);
      this.el.tooltipLetter.textContent = info.letter;
      this.el.tooltipLetter.style.background = info.color;
      this.el.tooltipName.textContent = info.name;
      this.el.tooltipDef.textContent = info.plainDefinition;
      this.el.tooltipHigh.textContent = info.highExample;
      this.el.tooltipLow.textContent = info.lowExample;
      this.el.tooltipTip.textContent = `Real-Life Tip: ${info.realLifeTip}`;
      this.el.traitTooltip.classList.remove("hidden");
      if (this.tutorialActive && this.tutorialStep === 0) {
        this.el.tutorialHint.textContent = "Great! Click Next to draft your first teammate.";
      }
    }
    hideTraitTooltip() {
      this.radar.setActiveTrait(null);
      this.el.traitTooltip.classList.add("hidden");
    }
    // --- Tutorial System ---
    renderTutorial() {
      if (!this.tutorialActive) return;
      const step = TUTORIAL_STEPS[this.tutorialStep];
      if (!step) {
        this.finishTutorial();
        return;
      }
      this.el.tutorialBanner.classList.remove("hidden");
      this.el.tutorialTitle.textContent = step.title;
      this.el.tutorialBody.textContent = step.body;
      this.el.tutorialHint.textContent = `Goal: ${step.actionHint}`;
      this.el.btnTutorialNext.classList.toggle(
        "hidden",
        Boolean(step.requiresAction)
      );
      this.clearTutorialHighlight();
      if (step.highlightSelector) {
        document.querySelector(step.highlightSelector)?.classList.add("tutorial-pulse");
      }
    }
    clearTutorialHighlight() {
      document.querySelectorAll(".tutorial-pulse").forEach((n) => n.classList.remove("tutorial-pulse"));
    }
    advanceTutorial() {
      this.tutorialStep++;
      this.renderTutorial();
    }
    checkTutorialProgress() {
      if (!this.tutorialActive) return;
      const step = TUTORIAL_STEPS[this.tutorialStep];
      if (!step) return;
      const filled = this.slots.filter((s) => s.candidateId !== null).length;
      const analysis = this.computeSynergy();
      if ((step.requiresAction === "slot_first" || this.tutorialStep === 0) && filled >= 1) {
        this.tutorialStep = 2;
        this.renderTutorial();
      } else if (step.requiresAction === "meet_targets" && filled === this.currentProject().slotCount && analysis.allMet) {
        this.tutorialStep = 3;
        this.renderTutorial();
      }
    }
    finishTutorial() {
      this.tutorialActive = false;
      this.save.tutorialCompleted = true;
      this.clearTutorialHighlight();
      this.el.tutorialBanner.classList.add("hidden");
      requestAnimationFrame(() => this.radar.resize());
      void this.persistSave();
    }
    // --- Concept Explainer Queue ---
    queueExplainer(id) {
      if (this.save.seenExplainers.includes(id)) return;
      if (this.activeExplainerId === id || this.explainerQueue.includes(id)) return;
      this.explainerQueue.push(id);
      if (!this.activeExplainerId) {
        this.showNextExplainer();
      }
    }
    showNextExplainer() {
      const nextId = this.explainerQueue.shift();
      if (!nextId) {
        this.activeExplainerId = null;
        return;
      }
      const exp = CONCEPT_EXPLAINERS[nextId];
      if (!exp) {
        this.showNextExplainer();
        return;
      }
      this.activeExplainerId = nextId;
      this.el.explainerBadge.textContent = exp.badge;
      this.el.explainerTitle.textContent = exp.title;
      this.el.explainerBody.textContent = exp.body;
      this.el.explainerReal.textContent = exp.realWorldLink;
      this.el.explainerModal.classList.remove("hidden");
    }
    closeExplainer() {
      if (this.activeExplainerId) {
        if (!this.save.seenExplainers.includes(this.activeExplainerId)) {
          this.save.seenExplainers.push(this.activeExplainerId);
          void this.persistSave();
        }
        this.activeExplainerId = null;
      }
      this.el.explainerModal.classList.add("hidden");
      this.showNextExplainer();
    }
    // --- Project Execution & Milestones ---
    launchProject() {
      const proj = this.currentProject();
      if (this.slots.some((s) => !s.candidateId)) return;
      if (this.tutorialActive) {
        this.finishTutorial();
      }
      const analysis = this.computeSynergy();
      this.mode = "running";
      this.milestoneIndex = 0;
      this.milestoneProgress = 0;
      this.activeFriction = null;
      this.usedFrictionIds.clear();
      this.quality = Math.min(82, 46 + analysis.metCount * 6 + (analysis.blindSpotCovered ? 6 : 0));
      this.morale = Math.min(92, 68 + Math.round(analysis.combined.A * 0.14) + Math.round(analysis.combined.S * 0.1));
      this.frictionTriggers = this.projectIndex === 0 ? [1] : [1, 2];
      this.checkinCharges = this.isCheckinUnlocked() ? 2 : 0;
      this.checkinCooldown = 0;
      this.el.slotsBar.classList.add("hidden");
      this.el.rosterPanel.classList.add("hidden");
      document.getElementById("workspace")?.classList.add("title-mode");
      this.el.runnerPanel.classList.remove("hidden");
      this.hideTraitTooltip();
      this.renderProjectTabs();
      this.renderRunnerUI();
      this.updateCheckinButton();
      requestAnimationFrame(() => this.radar.resize());
    }
    renderRunnerUI() {
      const proj = this.currentProject();
      this.el.metricQuality.textContent = `${Math.round(this.quality)}%`;
      this.el.metricMorale.textContent = `${Math.round(this.morale)}%`;
      this.el.barQuality.style.width = `${Math.max(0, Math.min(100, this.quality))}%`;
      this.el.barMorale.style.width = `${Math.max(0, Math.min(100, this.morale))}%`;
      this.el.milestoneTrack.innerHTML = "";
      proj.milestones.forEach((ms, idx) => {
        const node = document.createElement("div");
        const isDone = idx < this.milestoneIndex;
        const isActive = idx === this.milestoneIndex;
        node.className = `milestone-node${isDone ? " done" : ""}${isActive ? " active" : ""}`;
        const info = TRAIT_INFO[ms.focusTrait];
        const pct = isDone ? 100 : isActive ? Math.round(this.milestoneProgress * 100) : 0;
        node.innerHTML = `
        <div class="ms-title">${idx + 1}. ${ms.title}</div>
        <div class="ms-trait" style="color:${info.color}">${info.shortName}</div>
        <div class="ms-bar"><div class="ms-bar-fill" style="width:${pct}%"></div></div>
      `;
        this.el.milestoneTrack.appendChild(node);
      });
      const curMs = proj.milestones[this.milestoneIndex];
      if (curMs) {
        this.el.runnerLog.textContent = `Milestone ${this.milestoneIndex + 1}/4: ${curMs.title} \u2014 ${curMs.description}`;
      }
    }
    updateCheckinButton() {
      if (!this.isCheckinUnlocked() || this.mode !== "running") {
        this.el.btnCheckin.classList.add("hidden");
        return;
      }
      this.el.btnCheckin.classList.remove("hidden");
      this.el.btnCheckin.disabled = this.checkinCharges <= 0 || this.checkinCooldown > 0;
      this.el.btnCheckin.textContent = this.checkinCharges > 0 ? `\u26A1 Team Check-In (${this.checkinCharges})` : "\u2713 Check-Ins Used";
    }
    triggerTeamCheckin() {
      if (this.checkinCharges <= 0 || this.checkinCooldown > 0) return;
      this.checkinCharges--;
      this.checkinCooldown = 2;
      this.morale = Math.min(100, this.morale + 10);
      this.quality = Math.min(100, this.quality + 6);
      this.sound.play("checkin");
      this.radar.burstCelebration();
      this.el.runnerLog.textContent = "\u26A1 Quick Team Check-In! Everyone synced up (+10% Morale, +6% Quality).";
      this.updateCheckinButton();
      this.renderRunnerUI();
    }
    pickFrictionEvent() {
      const members = this.slots.map((s) => this.getCandidate(s.candidateId)).filter((c) => Boolean(c));
      const available = FRICTION_EVENTS.filter((e) => !this.usedFrictionIds.has(e.id));
      const pool = available.length > 0 ? available : FRICTION_EVENTS;
      let chosen = pool[0];
      const spreadO = Math.max(...members.map((m) => m.traits.O)) - Math.min(...members.map((m) => m.traits.O));
      const spreadE = Math.max(...members.map((m) => m.traits.E)) - Math.min(...members.map((m) => m.traits.E));
      const minS = Math.min(...members.map((m) => m.traits.S));
      const minA = Math.min(...members.map((m) => m.traits.A));
      const findHint = (hint) => pool.find((e) => e.triggerHint === hint);
      if (spreadE >= 35 && findHint("E_imbalance")) {
        chosen = findHint("E_imbalance");
      } else if (spreadO >= 28 && findHint("O_vs_C")) {
        chosen = findHint("O_vs_C");
      } else if (minS <= 62 && findHint("low_S")) {
        chosen = findHint("low_S");
      } else if (minA <= 62 && findHint("low_A")) {
        chosen = findHint("low_A");
      }
      this.usedFrictionIds.add(chosen.id);
      const pair = [
        members[0],
        members[1] || members[0]
      ];
      return {
        event: chosen,
        pair,
        milestoneIndex: this.milestoneIndex,
        resolvedChoice: null
      };
    }
    openMediation(friction) {
      this.activeFriction = friction;
      this.sound.play("friction");
      const [a, b] = friction.pair;
      this.el.medCategory.textContent = friction.event.category;
      this.el.medTitle.textContent = friction.event.title;
      this.el.medPair.innerHTML = `
      <div class="med-person"><img src="${a.portrait}" alt="${a.name}" /><span>${a.name}</span></div>
      <span class="med-vs">\u21C4</span>
      <div class="med-person"><img src="${b.portrait}" alt="${b.name}" /><span>${b.name}</span></div>
    `;
      this.el.medStory.textContent = friction.event.story([a.name, b.name]);
      this.el.medFeedback.classList.add("hidden");
      this.el.medChoices.classList.remove("hidden");
      this.el.medChoices.innerHTML = "";
      const showTags = this.isPlaybookUnlocked();
      for (const choice of friction.event.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "med-choice-btn";
        btn.innerHTML = `
        ${showTags ? `<span class="med-choice-tag">${choice.traitTag}</span>` : ""}
        <span>${choice.label}</span>
      `;
        btn.addEventListener("click", () => this.resolveMediation(choice));
        this.el.medChoices.appendChild(btn);
      }
      this.el.mediationModal.classList.remove("hidden");
      this.queueExplainer("friction");
    }
    resolveMediation(choice) {
      if (!this.activeFriction || this.activeFriction.resolvedChoice) return;
      this.activeFriction.resolvedChoice = choice;
      this.morale = Math.max(15, Math.min(100, this.morale + choice.moraleDelta));
      this.quality = Math.max(20, Math.min(100, this.quality + choice.qualityDelta));
      if (choice.outcome === "great") {
        this.sound.play("mediateGood");
        this.radar.burstCelebration();
      } else if (choice.outcome === "okay") {
        this.sound.play("mediateMid");
      } else {
        this.sound.play("mediatePoor");
      }
      this.el.medChoices.classList.add("hidden");
      this.el.medFeedback.classList.remove("hidden");
      this.el.medFeedback.classList.toggle("poor", choice.outcome === "poor");
      const headText = choice.outcome === "great" ? `\u2605 Great Mediation! (+${choice.moraleDelta}% Morale, +${choice.qualityDelta}% Quality)` : choice.outcome === "okay" ? `\u2713 Workable Compromise (+${choice.moraleDelta}% Morale, ${choice.qualityDelta >= 0 ? "+" : ""}${choice.qualityDelta}% Quality)` : `\u2691 Coaching Opportunity (${choice.moraleDelta}% Morale)`;
      this.el.medFeedbackHead.textContent = headText;
      this.el.medFeedbackText.textContent = choice.explanation;
      this.renderRunnerUI();
    }
    closeMediation() {
      this.activeFriction = null;
      this.el.mediationModal.classList.add("hidden");
    }
    finishProject() {
      const proj = this.currentProject();
      this.mode = "debrief";
      this.sound.play("victory");
      this.radar.burstCelebration();
      const avg = (this.quality + this.morale) / 2;
      const stars = avg >= 84 ? 3 : avg >= 68 ? 2 : 1;
      const earned = Math.round(this.quality * 3 + this.morale * 2 + stars * 50);
      this.score += earned;
      this.el.hudScore.textContent = String(this.score);
      const prevStars = this.save.completedStars[proj.id] || 0;
      this.save.completedStars[proj.id] = Math.max(prevStars, stars);
      this.save.bestScore = Math.max(this.save.bestScore, this.score);
      let unlockedNextLabel = "";
      if (this.projectIndex + 1 < PROJECTS.length) {
        if (this.save.unlockedProjectIndex < this.projectIndex + 1) {
          this.save.unlockedProjectIndex = this.projectIndex + 1;
          const nextProj = PROJECTS[this.projectIndex + 1];
          if (nextProj.unlockLabel) {
            unlockedNextLabel = `Unlocked Next: ${nextProj.title} \u2014 ${nextProj.unlockLabel}!`;
          }
        }
      }
      void this.persistSave();
      this.renderProjectTabs();
      this.el.debriefTitle.textContent = `${proj.title} Complete!`;
      this.el.debriefStars.textContent = "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
      this.el.debriefQuality.textContent = `${Math.round(this.quality)}%`;
      this.el.debriefMorale.textContent = `${Math.round(this.morale)}%`;
      this.el.debriefPoints.textContent = `+${earned}`;
      this.el.debriefTakeaway.textContent = `Real-Life Takeaway: ${proj.realLifeTakeaway}`;
      if (unlockedNextLabel) {
        this.el.debriefUnlock.textContent = unlockedNextLabel;
        this.el.debriefUnlock.classList.remove("hidden");
      } else {
        this.el.debriefUnlock.classList.add("hidden");
      }
      const isLast = this.projectIndex === PROJECTS.length - 1;
      this.el.btnDebriefNext.textContent = isLast ? "Replay From Project 1 \u2192" : "Next Project \u2192";
      this.el.debriefModal.classList.remove("hidden");
    }
    populateGuideModal() {
      this.el.guideList.innerHTML = OCEAN_KEYS.map((k) => {
        const info = TRAIT_INFO[k];
        return `
        <div class="guide-item" style="border-left-color:${info.color}">
          <strong style="color:${info.color}">${info.letter} \u2014 ${info.name}</strong>
          <div>${info.plainDefinition}</div>
        </div>
      `;
      }).join("");
    }
    async persistSave() {
      try {
        await saveState(SAVE_KEY, this.save);
      } catch {
      }
    }
    // --- Simulation Loop & Deterministic sim(seconds) ---
    stepSimulation(dt) {
      this.radar.update(dt);
      if (this.mode === "running" && !this.activeFriction && !this.activeExplainerId) {
        if (this.checkinCooldown > 0) {
          this.checkinCooldown = Math.max(0, this.checkinCooldown - dt);
          if (this.checkinCooldown === 0) this.updateCheckinButton();
        }
        const proj = this.currentProject();
        const analysis = this.computeSynergy();
        const curMs = proj.milestones[this.milestoneIndex];
        if (curMs) {
          const traitScore = analysis.combined[curMs.focusTrait];
          const targetScore = proj.targets[curMs.focusTrait];
          const speed = 0.28 + this.morale / 100 * 0.14;
          this.milestoneProgress += dt * speed;
          if (this.milestoneProgress >= 0.5 && this.frictionTriggers.includes(this.milestoneIndex)) {
            this.frictionTriggers = this.frictionTriggers.filter(
              (m) => m !== this.milestoneIndex
            );
            this.openMediation(this.pickFrictionEvent());
            return;
          }
          if (this.milestoneProgress >= 1) {
            this.milestoneProgress = 0;
            const traitDelta = traitScore >= targetScore ? 6 : 2;
            this.quality = Math.min(100, this.quality + traitDelta);
            this.sound.play("milestone");
            this.radar.burstAtTrait(curMs.focusTrait);
            this.milestoneIndex++;
            if (this.milestoneIndex >= proj.milestones.length) {
              this.renderRunnerUI();
              this.finishProject();
              return;
            }
          }
          this.renderRunnerUI();
        }
      }
      this.radar.render();
    }
    startLoop() {
      const tick = (now) => {
        if (!this.lastTimestamp) this.lastTimestamp = now;
        const dt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1e3));
        this.lastTimestamp = now;
        if (!this.paused) {
          this.stepSimulation(dt);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    exposeWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          const analysis = self.computeSynergy();
          const screen = self.mode === "title" ? "title" : self.mode === "debrief" ? "gameover" : "playing";
          return {
            screen,
            mode: self.mode,
            score: self.score,
            lives: 3,
            projectIndex: self.projectIndex,
            slottedCount: self.slots.filter((s) => s.candidateId !== null).length,
            targetsMet: analysis.metCount,
            quality: Math.round(self.quality),
            morale: Math.round(self.morale),
            milestoneProgress: Math.round(
              (self.milestoneIndex + self.milestoneProgress) / 4 * 100
            ),
            tutorialStep: self.tutorialActive ? self.tutorialStep : -1,
            player: { x: 0, y: 0 }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        }
      };
      window.game = handle;
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const game = new OceanSquadGame();
    await game.init();
    window.addEventListener("beforeunload", () => {
      game.dispose();
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void bootstrap();
    });
  } else {
    void bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvcmFkYXIudHMiLCAiLi4vc3JjL2dhbWUudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICdwaWNrdXAnXG4gIHwgJ2Ryb3AnXG4gIHwgJ3JlbW92ZSdcbiAgfCAnc3luZXJneSdcbiAgfCAnbWlsZXN0b25lJ1xuICB8ICdmcmljdGlvbidcbiAgfCAnbWVkaWF0ZUdvb2QnXG4gIHwgJ21lZGlhdGVNaWQnXG4gIHwgJ21lZGlhdGVQb29yJ1xuICB8ICd2aWN0b3J5J1xuICB8ICdjaGVja2luJztcblxuZXhwb3J0IGNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNTUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ29jZWFuX3NxdWFkX211dGVkX3YxJyxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHRydWU7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3N0dWRpby5tcDMnLFxuICAgICAgfSk7XG4gICAgICBpZiAocmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJykpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXkobmFtZTogU2Z4TmFtZSwgaW50ZW5zaXR5ID0gMSk6IHZvaWQge1xuICAgIGlmICh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFkZXN0IHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCB0b25lID0gKFxuICAgICAgZnJlcTogbnVtYmVyLFxuICAgICAgZHVyYXRpb246IG51bWJlcixcbiAgICAgIHR5cGU6IE9zY2lsbGF0b3JUeXBlLFxuICAgICAgZ2FpblBlYWs6IG51bWJlcixcbiAgICAgIGRlbGF5ID0gMCxcbiAgICAgIGVuZEZyZXE/OiBudW1iZXIsXG4gICAgKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyArIGRlbGF5KTtcbiAgICAgIGlmIChlbmRGcmVxICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKFxuICAgICAgICAgIE1hdGgubWF4KDQwLCBlbmRGcmVxKSxcbiAgICAgICAgICBub3cgKyBkZWxheSArIGR1cmF0aW9uLFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZGVsYXkpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGdhaW5QZWFrLCBub3cgKyBkZWxheSArIDAuMDEyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZGVsYXkgKyBkdXJhdGlvbik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cgKyBkZWxheSk7XG4gICAgICBvc2Muc3RvcChub3cgKyBkZWxheSArIGR1cmF0aW9uICsgMC4wMik7XG4gICAgfTtcblxuICAgIHN3aXRjaCAobmFtZSkge1xuICAgICAgY2FzZSAnY2xpY2snOlxuICAgICAgICB0b25lKDY0MCwgMC4wNTUsICd0cmlhbmdsZScsIDAuMTYsIDAsIDUyMCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncGlja3VwJzpcbiAgICAgICAgdG9uZSg0MjAsIDAuMDcsICdzaW5lJywgMC4xOCwgMCwgNTgwKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdkcm9wJzpcbiAgICAgICAgdG9uZSgzNDAsIDAuMDksICd0cmlhbmdsZScsIDAuMjQsIDAsIDQ4MCk7XG4gICAgICAgIHRvbmUoNjgwLCAwLjEyLCAnc2luZScsIDAuMTQsIDAuMDMsIDcyMCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncmVtb3ZlJzpcbiAgICAgICAgdG9uZSg0NjAsIDAuMDksICdzaW5lJywgMC4xNiwgMCwgMzEwKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzeW5lcmd5Jzoge1xuICAgICAgICBjb25zdCBiYXNlID0gNDQwICsgTWF0aC5taW4oNSwgTWF0aC5tYXgoMCwgaW50ZW5zaXR5KSkgKiA0NTtcbiAgICAgICAgdG9uZShiYXNlLCAwLjE4LCAnc2luZScsIDAuMTgsIDApO1xuICAgICAgICB0b25lKGJhc2UgKiAxLjI1LCAwLjIyLCAndHJpYW5nbGUnLCAwLjE2LCAwLjA2KTtcbiAgICAgICAgdG9uZShiYXNlICogMS41LCAwLjI4LCAnc2luZScsIDAuMTYsIDAuMTIpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ21pbGVzdG9uZSc6XG4gICAgICAgIHRvbmUoNTIzLjI1LCAwLjE2LCAndHJpYW5nbGUnLCAwLjIsIDApO1xuICAgICAgICB0b25lKDY1OS4yNSwgMC4xOCwgJ3NpbmUnLCAwLjE4LCAwLjA4KTtcbiAgICAgICAgdG9uZSg3ODMuOTksIDAuMjYsICdzaW5lJywgMC4yLCAwLjE2KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdmcmljdGlvbic6XG4gICAgICAgIHRvbmUoMzkyLCAwLjE0LCAndHJpYW5nbGUnLCAwLjIyLCAwLCAzNjApO1xuICAgICAgICB0b25lKDMxMS4xMywgMC4yNCwgJ3RyaWFuZ2xlJywgMC4yMiwgMC4xNCwgMjkwKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdtZWRpYXRlR29vZCc6XG4gICAgICAgIHRvbmUoNTIzLjI1LCAwLjE0LCAnc2luZScsIDAuMiwgMCk7XG4gICAgICAgIHRvbmUoNjU5LjI1LCAwLjE2LCAnc2luZScsIDAuMTgsIDAuMDcpO1xuICAgICAgICB0b25lKDc4My45OSwgMC4xOCwgJ3NpbmUnLCAwLjE4LCAwLjE0KTtcbiAgICAgICAgdG9uZSgxMDQ2LjUsIDAuMzQsICd0cmlhbmdsZScsIDAuMjIsIDAuMjEpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ21lZGlhdGVNaWQnOlxuICAgICAgICB0b25lKDQ0MCwgMC4xNSwgJ3NpbmUnLCAwLjE4LCAwKTtcbiAgICAgICAgdG9uZSg1NTQuMzcsIDAuMjIsICd0cmlhbmdsZScsIDAuMTYsIDAuMDkpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ21lZGlhdGVQb29yJzpcbiAgICAgICAgdG9uZSgzMTAsIDAuMTgsICdzYXd0b290aCcsIDAuMSwgMCwgMjUwKTtcbiAgICAgICAgdG9uZSgyNDAsIDAuMjQsICd0cmlhbmdsZScsIDAuMTQsIDAuMTIsIDIwMCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnY2hlY2tpbic6XG4gICAgICAgIHRvbmUoNTg3LjMzLCAwLjEyLCAnc2luZScsIDAuMTgsIDApO1xuICAgICAgICB0b25lKDg4MCwgMC4yNCwgJ3RyaWFuZ2xlJywgMC4xOCwgMC4wOCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAndmljdG9yeSc6XG4gICAgICAgIHRvbmUoNTIzLjI1LCAwLjE4LCAndHJpYW5nbGUnLCAwLjIyLCAwKTtcbiAgICAgICAgdG9uZSg2NTkuMjUsIDAuMTgsICd0cmlhbmdsZScsIDAuMjIsIDAuMSk7XG4gICAgICAgIHRvbmUoNzgzLjk5LCAwLjIsICd0cmlhbmdsZScsIDAuMjIsIDAuMik7XG4gICAgICAgIHRvbmUoMTA0Ni41LCAwLjQyLCAnc2luZScsIDAuMjYsIDAuMyk7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIENhbmRpZGF0ZSxcbiAgQ29uY2VwdEV4cGxhaW5lcixcbiAgRnJpY3Rpb25FdmVudCxcbiAgT2NlYW5LZXksXG4gIFByb2plY3RTY2VuYXJpbyxcbiAgUm9sZURlZmluaXRpb24sXG4gIFRyYWl0SW5mbyxcbiAgVHV0b3JpYWxTdGVwLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE9DRUFOX0tFWVM6IE9jZWFuS2V5W10gPSBbJ08nLCAnQycsICdFJywgJ0EnLCAnUyddO1xuXG5leHBvcnQgY29uc3QgVFJBSVRfSU5GTzogUmVjb3JkPE9jZWFuS2V5LCBUcmFpdEluZm8+ID0ge1xuICBPOiB7XG4gICAga2V5OiAnTycsXG4gICAgbGV0dGVyOiAnTycsXG4gICAgbmFtZTogJ09wZW5uZXNzJyxcbiAgICBzaG9ydE5hbWU6ICdPcGVubmVzcycsXG4gICAgY29sb3I6ICcjYzA4NGZjJyxcbiAgICBnbG93OiAncmdiYSgxOTIsIDEzMiwgMjUyLCAwLjQ1KScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0N1cmlvc2l0eSwgaW1hZ2luYXRpb24sIGFuZCBlYWdlcm5lc3MgdG8gdHJ5IGZyZXNoIGlkZWFzIG9yIGNyZWF0aXZlIGFwcHJvYWNoZXMuJyxcbiAgICBoaWdoRXhhbXBsZTogJ0xvdmVzIGJyYWluc3Rvcm1pbmcgd2lsZCBwcm90b3R5cGVzLCBhcnQsIGFuZCBcIndoYXQgaWY/XCIgcXVlc3Rpb25zLicsXG4gICAgbG93RXhhbXBsZTogJ1ByZWZlcnMgdHJpZWQtYW5kLXRydWUgbWV0aG9kcywgY2xlYXIgc3RlcHMsIGFuZCBwcmFjdGljYWwgcm91dGluZXMuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdQYWlyIGhpZ2gtT3Blbm5lc3MgYnJhaW5zdG9ybWVycyB3aXRoIGRldGFpbC1mb2N1c2VkIGZpbmlzaGVycyBzbyBncmVhdCBpZGVhcyBhY3R1YWxseSBzaGlwIScsXG4gIH0sXG4gIEM6IHtcbiAgICBrZXk6ICdDJyxcbiAgICBsZXR0ZXI6ICdDJyxcbiAgICBuYW1lOiAnQ29uc2NpZW50aW91c25lc3MnLFxuICAgIHNob3J0TmFtZTogJ0NvbnNjaWVudGlvdXMnLFxuICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgZ2xvdzogJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjQ1KScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ09yZ2FuaXphdGlvbiwgZGVwZW5kYWJpbGl0eSwgcGxhbm5pbmcgYWhlYWQsIGFuZCBzdGlja2luZyB3aXRoIHRhc2tzIHVudGlsIHRoZXkgYXJlIGRvbmUuJyxcbiAgICBoaWdoRXhhbXBsZTogJ0J1aWxkcyBjaGVja2xpc3RzLCB0cmFja3MgZGVhZGxpbmVzLCBhbmQgZG91YmxlLWNoZWNrcyBldmVyeSBkZXRhaWwuJyxcbiAgICBsb3dFeGFtcGxlOiAnV29ya3Mgc3BvbnRhbmVvdXNseSBhbmQgZmxleGlibHksIGJ1dCBtYXkgbG9zZSB0cmFjayBvZiBzY2hlZHVsZXMuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdTaGFyZWQgY2hlY2tsaXN0cyBhbmQgbWluaS1kZWFkbGluZXMgaGVscCBzcG9udGFuZW91cyB0ZWFtbWF0ZXMgc3RheSBpbiBzeW5jIHdpdGhvdXQgZmVlbGluZyBib3hlZCBpbi4nLFxuICB9LFxuICBFOiB7XG4gICAga2V5OiAnRScsXG4gICAgbGV0dGVyOiAnRScsXG4gICAgbmFtZTogJ0V4dHJhdmVyc2lvbicsXG4gICAgc2hvcnROYW1lOiAnRXh0cmF2ZXJzaW9uJyxcbiAgICBjb2xvcjogJyNmYjkyM2MnLFxuICAgIGdsb3c6ICdyZ2JhKDI1MSwgMTQ2LCA2MCwgMC40NSknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdTb2NpYWwgZW5lcmd5LCBzcGVha2luZyB1cCBpbiBncm91cHMsIGFuZCBnZXR0aW5nIGVuZXJnaXplZCBieSBjb2xsYWJvcmF0aW5nIG9yIHByZXNlbnRpbmcuJyxcbiAgICBoaWdoRXhhbXBsZTogJ0xvdmVzIHBpdGNoaW5nIHRvIGp1ZGdlcywgaW50ZXJ2aWV3aW5nIHBlb3BsZSwgYW5kIHJhbGx5aW5nIHRlYW0gZW5lcmd5LicsXG4gICAgbG93RXhhbXBsZTogJ1JlY2hhcmdlcyBpbiBxdWlldCBmb2N1cywgbGlzdGVucyBkZWVwbHksIGFuZCBzaGluZXMgaW4gd3JpdHRlbiBvciBzb2xvIHdvcmsuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdHcmVhdCB0ZWFtcyBtaXggdGFsa2VycyBhbmQgcXVpZXQgdGhpbmtlcnNcdTIwMTRnaXZlIGludHJvdmVydHMgYSB0dXJuIHRvIHNoYXJlIGJlZm9yZSBkZWNpZGluZyEnLFxuICB9LFxuICBBOiB7XG4gICAga2V5OiAnQScsXG4gICAgbGV0dGVyOiAnQScsXG4gICAgbmFtZTogJ0FncmVlYWJsZW5lc3MnLFxuICAgIHNob3J0TmFtZTogJ0FncmVlYWJsZScsXG4gICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICBnbG93OiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNDUpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnS2luZG5lc3MsIGVtcGF0aHksIGNvb3BlcmF0aW9uLCBhbmQgY2FyaW5nIGFib3V0IGtlZXBpbmcgdGhlIHdob2xlIGdyb3VwIHdvcmtpbmcgc21vb3RobHkuJyxcbiAgICBoaWdoRXhhbXBsZTogJ0xpc3RlbnMgd2FybWx5LCBjaGVja3MgaG93IG90aGVycyBmZWVsLCBhbmQgYnVpbGRzIGJyaWRnZXMgZHVyaW5nIGRpc2FncmVlbWVudHMuJyxcbiAgICBsb3dFeGFtcGxlOiAnRGlyZWN0LCBjb21wZXRpdGl2ZSwgYW5kIGZvY3VzZWQgb24gaG9uZXN0IGNyaXRpcXVlIG92ZXIgcG9saXRlbmVzcy4nLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ0RpcmVjdCB0ZWFtbWF0ZXMgc3BvdCBmbGF3cyBmYXN0LCB3aGlsZSBoaWdoLUFncmVlYWJsZW5lc3MgdGVhbW1hdGVzIGtlZXAgZmVlZGJhY2sgY29uc3RydWN0aXZlLicsXG4gIH0sXG4gIFM6IHtcbiAgICBrZXk6ICdTJyxcbiAgICBsZXR0ZXI6ICdOL1MnLFxuICAgIG5hbWU6ICdFbW90aW9uYWwgU3RhYmlsaXR5JyxcbiAgICBzaG9ydE5hbWU6ICdTdGFiaWxpdHknLFxuICAgIGNvbG9yOiAnI2ZhY2MxNScsXG4gICAgZ2xvdzogJ3JnYmEoMjUwLCAyMDQsIDIxLCAwLjQ1KScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1N0YXlpbmcgY2FsbSwgc3RlYWR5LCBhbmQgcmVzaWxpZW50IHdoZW4gcGxhbnMgY2hhbmdlIG9yIGRlYWRsaW5lcyBnZXQgdGlnaHQgKHRoZSBjYWxtIHNpZGUgb2YgXCJOXCIgaW4gT0NFQU4pLicsXG4gICAgaGlnaEV4YW1wbGU6ICdLZWVwcyBhIGNvb2wgaGVhZCBkdXJpbmcgbGFzdC1taW51dGUgZ2xpdGNoZXMgYW5kIHJlYXNzdXJlcyBzdHJlc3NlZCBwZWVycy4nLFxuICAgIGxvd0V4YW1wbGU6ICdGZWVscyBzdHJlc3MgYW5kIHdvcnJ5IG1vcmUgc3Ryb25nbHlcdTIwMTRvZnRlbiBzcG90dGluZyByaXNrcyBlYXJseSwgYnV0IG5lZWRpbmcgc3VwcG9ydC4nLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1doZW4gcHJlc3N1cmUgc3Bpa2VzLCBjYWxtIHRlYW1tYXRlcyBhbmNob3IgdGhlIHJvb20gd2hpbGUgcGxhbm5lcnMgYnJlYWsgYmlnIHNjYXJlcyBpbnRvIHRpbnkgbmV4dCBzdGVwcy4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFJPTEVTOiBSb2xlRGVmaW5pdGlvbltdID0gW1xuICB7XG4gICAgaWQ6ICdub25lJyxcbiAgICBuYW1lOiAnRmxleCBNZW1iZXInLFxuICAgIHNob3J0TGFiZWw6ICdObyBSb2xlJyxcbiAgICBib29zdFRyYWl0OiBudWxsLFxuICAgIGJvb3N0QW1vdW50OiAwLFxuICAgIGRlc2NyaXB0aW9uOiAnQ29udHJpYnV0ZXMgbmF0dXJhbCBPQ0VBTiBzdHJlbmd0aHMgZXZlbmx5IGFjcm9zcyB0aGUgdGVhbS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjcmVhdGl2ZScsXG4gICAgbmFtZTogJ0NyZWF0aXZlIExlYWQnLFxuICAgIHNob3J0TGFiZWw6ICdDcmVhdGl2ZSArOCBPJyxcbiAgICBib29zdFRyYWl0OiAnTycsXG4gICAgYm9vc3RBbW91bnQ6IDgsXG4gICAgZGVzY3JpcHRpb246ICdMZWFkcyBicmFpbnN0b3JtaW5nIGFuZCBkZXNpZ24gY2hvaWNlcyAoKzggT3Blbm5lc3MpLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BsYW5uZXInLFxuICAgIG5hbWU6ICdQcm9qZWN0IFBsYW5uZXInLFxuICAgIHNob3J0TGFiZWw6ICdQbGFubmVyICs4IEMnLFxuICAgIGJvb3N0VHJhaXQ6ICdDJyxcbiAgICBib29zdEFtb3VudDogOCxcbiAgICBkZXNjcmlwdGlvbjogJ1RyYWNrcyBjaGVja2xpc3RzLCBzdXBwbGllcywgYW5kIG1pbGVzdG9uZXMgKCs4IENvbnNjaWVudGlvdXNuZXNzKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcmVzZW50ZXInLFxuICAgIG5hbWU6ICdPdXRyZWFjaCBMZWFkJyxcbiAgICBzaG9ydExhYmVsOiAnT3V0cmVhY2ggKzggRScsXG4gICAgYm9vc3RUcmFpdDogJ0UnLFxuICAgIGJvb3N0QW1vdW50OiA4LFxuICAgIGRlc2NyaXB0aW9uOiAnSGFuZGxlcyBkZW1vcywgcGl0Y2hlcywgYW5kIGdyb3VwIGVuZXJneSAoKzggRXh0cmF2ZXJzaW9uKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtZWRpYXRvcicsXG4gICAgbmFtZTogJ1RlYW0gTWVkaWF0b3InLFxuICAgIHNob3J0TGFiZWw6ICdNZWRpYXRvciArOCBBL1MnLFxuICAgIGJvb3N0VHJhaXQ6ICdBJyxcbiAgICBib29zdEFtb3VudDogOCxcbiAgICBkZXNjcmlwdGlvbjogJ0NoZWNrcyBpbiBvbiB0ZWFtbWF0ZXMgYW5kIGtlZXBzIGNvbGxhYm9yYXRpb24gY2FsbSAoKzggQWdyZWVhYmxlbmVzcywgKzQgU3RhYmlsaXR5KS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENBTkRJREFURVM6IENhbmRpZGF0ZVtdID0gW1xuICB7XG4gICAgaWQ6ICdtYXlhJyxcbiAgICBuYW1lOiAnTWF5YSBMaW4nLFxuICAgIGFyY2hldHlwZTogJ1RoZSBJZGVhIFNwYXJrJyxcbiAgICBwb3J0cmFpdDogJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfbWF5YS5wbmcnLFxuICAgIGFjY2VudENvbG9yOiAnI2MwODRmYycsXG4gICAgdHJhaXRzOiB7IE86IDkyLCBDOiA0OCwgRTogNzYsIEE6IDcwLCBTOiA2MiB9LFxuICAgIHN0cmVuZ3RoOiAnSW52ZW50cyBib2xkIGNvbmNlcHRzICYgZXllLWNhdGNoaW5nIHZpc3VhbHMuJyxcbiAgICBibGluZFNwb3Q6ICdKdW1wcyB0byBuZXcgaWRlYXMgYmVmb3JlIGZpbmlzaGluZyByb3VnaCBkcmFmdHMuJyxcbiAgICBiaW86ICdBbHdheXMgY2FycmllcyBhIHNrZXRjaGJvb2sgZnVsbCBvZiB3aWxkIHByb3RvdHlwZXMuJyxcbiAgICBiZXN0VHJhaXQ6ICdPJyxcbiAgICBsb3dUcmFpdDogJ0MnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkZXZvbicsXG4gICAgbmFtZTogJ0Rldm9uIEJyb29rcycsXG4gICAgYXJjaGV0eXBlOiAnVGhlIENoZWNrbGlzdCBQcm8nLFxuICAgIHBvcnRyYWl0OiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9kZXZvbi5wbmcnLFxuICAgIGFjY2VudENvbG9yOiAnIzM0ZDM5OScsXG4gICAgdHJhaXRzOiB7IE86IDU0LCBDOiA5NCwgRTogNDQsIEE6IDcyLCBTOiA3OCB9LFxuICAgIHN0cmVuZ3RoOiAnS2VlcHMgc2NoZWR1bGVzIHJvY2stc29saWQgJiBjYXRjaGVzIHRpbnkgZXJyb3JzLicsXG4gICAgYmxpbmRTcG90OiAnR2V0cyBmbHVzdGVyZWQgd2hlbiBwbGFucyBjaGFuZ2Ugc3VkZGVubHkuJyxcbiAgICBiaW86ICdDb2xvci1jb2RlcyB0aW1lbGluZXMgc28gbm90aGluZyBnZXRzIGZvcmdvdHRlbi4nLFxuICAgIGJlc3RUcmFpdDogJ0MnLFxuICAgIGxvd1RyYWl0OiAnRScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NvZmlhJyxcbiAgICBuYW1lOiAnU29maWEgUmV5ZXMnLFxuICAgIGFyY2hldHlwZTogJ1RoZSBCcmlkZ2UgQnVpbGRlcicsXG4gICAgcG9ydHJhaXQ6ICdhc3NldHMvc3ByaXRlcy9jaGFyX3NvZmlhLnBuZycsXG4gICAgYWNjZW50Q29sb3I6ICcjMzhiZGY4JyxcbiAgICB0cmFpdHM6IHsgTzogNjgsIEM6IDY2LCBFOiA3NCwgQTogOTUsIFM6IDgyIH0sXG4gICAgc3RyZW5ndGg6ICdIZWxwcyBldmVyeW9uZSBmZWVsIGhlYXJkICYgY29vbHMgZG93biBkZWJhdGVzLicsXG4gICAgYmxpbmRTcG90OiAnU29tZXRpbWVzIGF2b2lkcyB0b3VnaCBmZWVkYmFjayB0byBrZWVwIHBlYWNlLicsXG4gICAgYmlvOiAnVHVybnMgYXdrd2FyZCBncm91cCBtZWV0aW5ncyBpbnRvIGZyaWVuZGx5IHRlYW13b3JrLicsXG4gICAgYmVzdFRyYWl0OiAnQScsXG4gICAgbG93VHJhaXQ6ICdDJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGlhbScsXG4gICAgbmFtZTogJ0xpYW0gUGF0ZWwnLFxuICAgIGFyY2hldHlwZTogJ1RoZSBTdGFnZSBDYXB0YWluJyxcbiAgICBwb3J0cmFpdDogJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfbGlhbS5wbmcnLFxuICAgIGFjY2VudENvbG9yOiAnI2ZiOTIzYycsXG4gICAgdHJhaXRzOiB7IE86IDc0LCBDOiA1OCwgRTogOTUsIEE6IDY2LCBTOiA2OCB9LFxuICAgIHN0cmVuZ3RoOiAnRW5lcmdpemVzIGF1ZGllbmNlcywgcGl0Y2hlcyAmIHJlY3J1aXRzIGhlbHBlcnMuJyxcbiAgICBibGluZFNwb3Q6ICdDYW4gdGFsayBvdmVyIHF1aWV0ZXIgdGVhbW1hdGVzIHdoZW4gZXhjaXRlZC4nLFxuICAgIGJpbzogJ0xvdmVzIGxpdmUgZGVtb3MgYW5kIHJhbGx5aW5nIGNsYXNzbWF0ZXMgdG9nZXRoZXIuJyxcbiAgICBiZXN0VHJhaXQ6ICdFJyxcbiAgICBsb3dUcmFpdDogJ0MnLFxuICB9LFxuICB7XG4gICAgaWQ6ICd6b2UnLFxuICAgIG5hbWU6ICdab2UgT2thZm9yJyxcbiAgICBhcmNoZXR5cGU6ICdUaGUgQ2FsbSBBbmNob3InLFxuICAgIHBvcnRyYWl0OiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl96b2UucG5nJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmYWNjMTUnLFxuICAgIHRyYWl0czogeyBPOiA2NCwgQzogODIsIEU6IDM4LCBBOiA4MCwgUzogOTUgfSxcbiAgICBzdHJlbmd0aDogJ1Vuc2hha2FibGUgZm9jdXMgZHVyaW5nIGNydW5jaC10aW1lIGdsaXRjaGVzLicsXG4gICAgYmxpbmRTcG90OiAnUmFyZWx5IHNwZWFrcyB1cCB1bmxlc3MgZGlyZWN0bHkgaW52aXRlZC4nLFxuICAgIGJpbzogJ1N0YXlzIGNvb2wgYW5kIG1ldGhvZGljYWwgZXZlbiB3aXRoIDUgbWludXRlcyBsZWZ0LicsXG4gICAgYmVzdFRyYWl0OiAnUycsXG4gICAgbG93VHJhaXQ6ICdFJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbm9haCcsXG4gICAgbmFtZTogJ05vYWggS2ltJyxcbiAgICBhcmNoZXR5cGU6ICdUaGUgRGVlcCBNYWtlcicsXG4gICAgcG9ydHJhaXQ6ICdhc3NldHMvc3ByaXRlcy9jaGFyX25vYWgucG5nJyxcbiAgICBhY2NlbnRDb2xvcjogJyM4MThjZjgnLFxuICAgIHRyYWl0czogeyBPOiA4OCwgQzogODAsIEU6IDM0LCBBOiA1OCwgUzogNzQgfSxcbiAgICBzdHJlbmd0aDogJ0J1aWxkcyBjbGV2ZXIgd29ya2luZyBwcm90b3R5cGVzICYgbG92ZXMgdGVzdGluZy4nLFxuICAgIGJsaW5kU3BvdDogJ1ByZWZlcnMgc29sbyBmb2N1cyBhbmQgZm9yZ2V0cyB0byBzaGFyZSB1cGRhdGVzLicsXG4gICAgYmlvOiAnSGVhZHBob25lcyBvbiwgc29sZGVyaW5nIGlyb24gcmVhZHksIGlkZWFzIGZsb3dpbmcuJyxcbiAgICBiZXN0VHJhaXQ6ICdPJyxcbiAgICBsb3dUcmFpdDogJ0UnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjaGxvZScsXG4gICAgbmFtZTogJ0NobG9lIFZhbmNlJyxcbiAgICBhcmNoZXR5cGU6ICdUaGUgQXVkaWVuY2UgRW1wYXRoJyxcbiAgICBwb3J0cmFpdDogJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfY2hsb2UucG5nJyxcbiAgICBhY2NlbnRDb2xvcjogJyMyMmQzZWUnLFxuICAgIHRyYWl0czogeyBPOiA4MiwgQzogNDYsIEU6IDY4LCBBOiA5MiwgUzogNTAgfSxcbiAgICBzdHJlbmd0aDogJ1Nwb3RzIHdoYXQgdXNlcnMgbmVlZCAmIHN1cHBvcnRzIHN0cmVzc2VkIHBlZXJzLicsXG4gICAgYmxpbmRTcG90OiAnV29ycmllcyBkZWVwbHkgd2hlbiBkZWFkbGluZXMgdGlnaHRlbi4nLFxuICAgIGJpbzogJ0Rlc2lnbnMgcHJvamVjdHMgd2l0aCByZWFsIHBlb3BsZSBpbiBtaW5kLicsXG4gICAgYmVzdFRyYWl0OiAnQScsXG4gICAgbG93VHJhaXQ6ICdDJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWFyY3VzJyxcbiAgICBuYW1lOiAnTWFyY3VzIEdyYW50JyxcbiAgICBhcmNoZXR5cGU6ICdUaGUgRmluaXNoZXInLFxuICAgIHBvcnRyYWl0OiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9tYXJjdXMucG5nJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmNTllMGInLFxuICAgIHRyYWl0czogeyBPOiA0NCwgQzogOTEsIEU6IDg0LCBBOiA0OCwgUzogODYgfSxcbiAgICBzdHJlbmd0aDogJ0RyaXZlcyBmYXN0IGRlY2lzaW9ucyAmIHNoaXBzIHByb2plY3RzIG9uIHRpbWUuJyxcbiAgICBibGluZFNwb3Q6ICdEaXJlY3QgYmx1bnQgdG9uZSBjYW4gcnVmZmxlIHNlbnNpdGl2ZSBwZWVycy4nLFxuICAgIGJpbzogJ0xpdmVzIGJ5IHRoZSBtb3R0bzogZG9uZSBiZWF0cyBwZXJmZWN0LicsXG4gICAgYmVzdFRyYWl0OiAnQycsXG4gICAgbG93VHJhaXQ6ICdPJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBQUk9KRUNUUzogUHJvamVjdFNjZW5hcmlvW10gPSBbXG4gIHtcbiAgICBpZDogJ3NjaWVuY2VfZmFpcicsXG4gICAgaW5kZXg6IDAsXG4gICAgdGl0bGU6ICdTY2hvb2wgU2NpZW5jZSBGYWlyJyxcbiAgICBjYXRlZ29yeTogJ1NURU0gTGFiIFx1MDBCNyAzLVBlcnNvbiBTcXVhZCcsXG4gICAgc3VidGl0bGU6ICdCdWlsZCAmIHByZXNlbnQgYSBTb2xhciBXYXRlciBQdXJpZmllciBwcm90b3R5cGUuJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdZb3VyIHNxdWFkIG5lZWRzIGNyZWF0aXZlIGRlc2lnbiAoT3Blbm5lc3MpLCBjYXJlZnVsIHRlc3RpbmcgKENvbnNjaWVudGlvdXNuZXNzKSwgYW5kIHN0ZWFkeSB0ZWFtd29yayB0byBpbXByZXNzIHRoZSBzY2llbmNlIGp1ZGdlcy4nLFxuICAgIHNsb3RDb3VudDogMyxcbiAgICB0YXJnZXRzOiB7IE86IDY2LCBDOiA2NiwgRTogNTYsIEE6IDY0LCBTOiA2NCB9LFxuICAgIG1pbGVzdG9uZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZl8xJyxcbiAgICAgICAgdGl0bGU6ICdJZGVhIFNrZXRjaCcsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdPJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdCcmFpbnN0b3JtaW5nIGhvdyB0byBjaGFubmVsIHN1bmxpZ2h0IGVmZmljaWVudGx5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NmXzInLFxuICAgICAgICB0aXRsZTogJ0ZpbHRlciBCdWlsZCcsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdDJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdNZWFzdXJpbmcgbGF5ZXJzIGFuZCBzZWFsaW5nIHRoZSB0ZXN0IGNoYW1iZXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2ZfMycsXG4gICAgICAgIHRpdGxlOiAnTGFiIFRyaWFscycsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdTJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdSdW5uaW5nIGNsb3VkeS13YXRlciB0ZXN0cyBhbmQgZml4aW5nIGxlYWtzIGNhbG1seS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZl80JyxcbiAgICAgICAgdGl0bGU6ICdKdWRnZSBEZW1vJyxcbiAgICAgICAgZm9jdXNUcmFpdDogJ0UnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0V4cGxhaW5pbmcgdGhlIHNjaWVuY2UgY2xlYXJseSB0byBwYXJlbnRzIGFuZCBqdWRnZXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZWFsTGlmZVRha2Vhd2F5OlxuICAgICAgJ05vIHNpbmdsZSBwZXJzb24gaXMgbWF4ZWQgb3V0IG9uIGV2ZXJ5IE9DRUFOIHRyYWl0XHUyMDE0Z3JlYXQgdGVhbXMgY29tYmluZSBkaWZmZXJlbnQgcGVha3MgdG8gY292ZXIgZWFjaCBvdGhlclx1MjAxOXMgYmxpbmQgc3BvdHMhJyxcbiAgICBjYW5kaWRhdGVQb29sSWRzOiBbJ21heWEnLCAnZGV2b24nLCAnc29maWEnLCAnbGlhbScsICd6b2UnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29tbXVuaXR5X2dhcmRlbicsXG4gICAgaW5kZXg6IDEsXG4gICAgdGl0bGU6ICdDb21tdW5pdHkgR2FyZGVuIExhdW5jaCcsXG4gICAgY2F0ZWdvcnk6ICdDaXZpYyBBY3Rpb24gXHUwMEI3IDMtUGVyc29uIFNxdWFkJyxcbiAgICBzdWJ0aXRsZTogJ1JhbGx5IG5laWdoYm9ycywgcGxhbiByYWlzZWQgYmVkcywgYW5kIGhvc3QgUGxhbnRpbmcgRGF5LicsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnT3V0cmVhY2ggYW5kIHZvbHVudGVlciBoYXJtb255IG1hdHRlciBtb3N0IGhlcmUhIEFzc2lnbiByZWFsLXdvcmxkIFJvbGVzIHRvIGJvb3N0IHNwZWNpZmljIE9DRUFOIHN0cmVuZ3Rocy4nLFxuICAgIHNsb3RDb3VudDogMyxcbiAgICB0YXJnZXRzOiB7IE86IDYyLCBDOiA2OCwgRTogNzAsIEE6IDcyLCBTOiA2NiB9LFxuICAgIHVubG9ja3NUb29sOiAncm9sZXMnLFxuICAgIHVubG9ja0xhYmVsOiAnTmV3IFRvb2w6IFJvbGUgQXNzaWdubWVudCcsXG4gICAgbWlsZXN0b25lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NnXzEnLFxuICAgICAgICB0aXRsZTogJ1Bsb3QgTGF5b3V0JyxcbiAgICAgICAgZm9jdXNUcmFpdDogJ08nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0Rlc2lnbmluZyBhY2Nlc3NpYmxlIHBhdGhzIGFuZCBwb2xsaW5hdG9yIGNvcm5lcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2dfMicsXG4gICAgICAgIHRpdGxlOiAnTmVpZ2hib3IgT3V0cmVhY2gnLFxuICAgICAgICBmb2N1c1RyYWl0OiAnRScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnSW52aXRpbmcgbG9jYWwgZmFtaWxpZXMgYW5kIHNpZ25pbmcgdXAgdm9sdW50ZWVycy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjZ18zJyxcbiAgICAgICAgdGl0bGU6ICdTdXBwbHkgU2NoZWR1bGUnLFxuICAgICAgICBmb2N1c1RyYWl0OiAnQycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQ29vcmRpbmF0aW5nIHNvaWwsIHRvb2xzLCBhbmQgd2F0ZXJpbmcgc2hpZnRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NnXzQnLFxuICAgICAgICB0aXRsZTogJ1BsYW50aW5nIERheScsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdBJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdXZWxjb21pbmcgZXZlcnlvbmUgYW5kIGtlZXBpbmcgdm9sdW50ZWVycyBzbWlsaW5nLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVhbExpZmVUYWtlYXdheTpcbiAgICAgICdHaXZpbmcgdGVhbW1hdGVzIGNsZWFyIHJlYWwtd29ybGQgcm9sZXMgKFBsYW5uZXIsIE91dHJlYWNoLCBNZWRpYXRvcikgY2hhbm5lbHMgdGhlaXIgbmF0dXJhbCBzdHJlbmd0aHMgYW5kIHByZXZlbnRzIG92ZXJsYXAuJyxcbiAgICBjYW5kaWRhdGVQb29sSWRzOiBbJ21heWEnLCAnZGV2b24nLCAnc29maWEnLCAnbGlhbScsICd6b2UnLCAnY2hsb2UnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncm9ib3RpY3Nfc2hvd2Nhc2UnLFxuICAgIGluZGV4OiAyLFxuICAgIHRpdGxlOiAnUm9ib3RpY3MgQ2x1YiBTaG93Y2FzZScsXG4gICAgY2F0ZWdvcnk6ICdFbmdpbmVlcmluZyBcdTAwQjcgNC1QZXJzb24gU3F1YWQnLFxuICAgIHN1YnRpdGxlOiAnRGVzaWduLCBjb2RlLCBhbmQgZGVidWcgYW4gYXV0b25vbW91cyBjbGFzc3Jvb20gcm92ZXIuJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdIaWdoIHByZWNpc2lvbiBhbmQgY2FsbSBkZWJ1Z2dpbmcgdW5kZXIgZGVtby1kYXkgcHJlc3N1cmUuIFVzZSBNaWxlc3RvbmUgQ2hlY2stSW5zIGR1cmluZyB0aGUgYnVpbGQgdG8gY2F0Y2ggc3RyZXNzIGVhcmx5IScsXG4gICAgc2xvdENvdW50OiA0LFxuICAgIHRhcmdldHM6IHsgTzogNzIsIEM6IDc2LCBFOiA1OCwgQTogNjYsIFM6IDc0IH0sXG4gICAgdW5sb2Nrc1Rvb2w6ICdjaGVja2luJyxcbiAgICB1bmxvY2tMYWJlbDogJ05ldyBUb29sOiBUZWFtIENoZWNrLUluJyxcbiAgICBtaWxlc3RvbmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncmJfMScsXG4gICAgICAgIHRpdGxlOiAnU2Vuc29yIENvbmNlcHQnLFxuICAgICAgICBmb2N1c1RyYWl0OiAnTycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnRGVzaWduaW5nIGFuIG9ic3RhY2xlLWF2b2lkaW5nIHJvdmVyIGNoYXNzaXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmJfMicsXG4gICAgICAgIHRpdGxlOiAnQ29kZSAmIFdpcmluZycsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdDJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdXcml0aW5nIGNsZWFuIG1vdG9yIGxvZ2ljIGFuZCBjaGVja2luZyBiYXR0ZXJpZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmJfMycsXG4gICAgICAgIHRpdGxlOiAnQXJlbmEgU3RyZXNzIFRlc3QnLFxuICAgICAgICBmb2N1c1RyYWl0OiAnUycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnRGVidWdnaW5nIHVuZXhwZWN0ZWQgdHVybnMgd2l0aG91dCBwYW5pY2tpbmcuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmJfNCcsXG4gICAgICAgIHRpdGxlOiAnTGl2ZSBTaG93Y2FzZScsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdFJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdOYXJyYXRpbmcgdGhlIHJvdmVyIHJ1biBmb3IgdGhlIHNjaG9vbCBhc3NlbWJseS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlYWxMaWZlVGFrZWF3YXk6XG4gICAgICAnUXVpY2sgMi1taW51dGUgVGVhbSBDaGVjay1JbnMgKHN0YW5kLXVwcykgaGVscCBxdWlldCBtYWtlcnMgc2hhcmUgYmxvY2tlcnMgYmVmb3JlIHNtYWxsIGJ1Z3MgYmVjb21lIGJpZyBlbWVyZ2VuY2llcy4nLFxuICAgIGNhbmRpZGF0ZVBvb2xJZHM6IFsnbWF5YScsICdkZXZvbicsICdzb2ZpYScsICdsaWFtJywgJ3pvZScsICdub2FoJywgJ21hcmN1cyddLFxuICB9LFxuICB7XG4gICAgaWQ6ICd5ZWFyYm9va19tZWRpYScsXG4gICAgaW5kZXg6IDMsXG4gICAgdGl0bGU6ICdZZWFyYm9vayAmIE1lZGlhIFN0dWRpbycsXG4gICAgY2F0ZWdvcnk6ICdFZGl0b3JpYWwgXHUwMEI3IDQtUGVyc29uIFNxdWFkJyxcbiAgICBzdWJ0aXRsZTogJ1Byb2R1Y2UgdGhlIHNjaG9vbFx1MjAxOXMgZGlnaXRhbCAmIHByaW50IHllYXJib29rIG9uIGEgdGlnaHQgZGVhZGxpbmUuJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdUaGUgdWx0aW1hdGUgYWxsLWFyb3VuZCBjaGFsbGVuZ2U6IGNyZWF0aXZlIHNwcmVhZHMsIHN0cmljdCBwcmludCBkZWFkbGluZXMsIHN0dWRlbnQgaW50ZXJ2aWV3cywgYW5kIGNhbG0gY29uZmxpY3QgY29hY2hpbmcuJyxcbiAgICBzbG90Q291bnQ6IDQsXG4gICAgdGFyZ2V0czogeyBPOiA3MCwgQzogNzQsIEU6IDcwLCBBOiA3MiwgUzogNzIgfSxcbiAgICB1bmxvY2tzVG9vbDogJ3BsYXlib29rJyxcbiAgICB1bmxvY2tMYWJlbDogJ05ldyBUb29sOiBDb2FjaGluZyBQbGF5Ym9vaycsXG4gICAgbWlsZXN0b25lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3liXzEnLFxuICAgICAgICB0aXRsZTogJ1RoZW1lICYgQXJ0JyxcbiAgICAgICAgZm9jdXNUcmFpdDogJ08nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0NyYWZ0aW5nIGEgbWVtb3JhYmxlIHZpc3VhbCB0aGVtZSBmb3IgdGhlIHdob2xlIHNjaG9vbC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd5Yl8yJyxcbiAgICAgICAgdGl0bGU6ICdDYW1wdXMgSW50ZXJ2aWV3cycsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdFJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdHYXRoZXJpbmcgcXVvdGVzIGFuZCBwaG90b3MgZnJvbSBldmVyeSBjbHViLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3liXzMnLFxuICAgICAgICB0aXRsZTogJ1Byb29mICYgUHJpbnQgTG9jaycsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdDJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdWZXJpZnlpbmcgZXZlcnkgc3R1ZGVudCBuYW1lIGFuZCBsYXlvdXQgbWFyZ2luLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3liXzQnLFxuICAgICAgICB0aXRsZTogJ0xhdW5jaCBBc3NlbWJseScsXG4gICAgICAgIGZvY3VzVHJhaXQ6ICdBJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdDZWxlYnJhdGluZyBjb250cmlidXRvcnMgYW5kIGhhbmRpbmcgb3V0IGNvcGllcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlYWxMaWZlVGFrZWF3YXk6XG4gICAgICAnVW5kZXJzdGFuZGluZyBPQ0VBTiB0cmFpdHMgbGV0cyB5b3UgY29hY2ggdGhyb3VnaCBjbGFzaGVzIHdpdGggZW1wYXRoeVx1MjAxNHR1cm5pbmcgZGlmZmVyZW50IHdvcmtpbmcgc3R5bGVzIGludG8gYSBzdXBlcnBvd2VyIScsXG4gICAgY2FuZGlkYXRlUG9vbElkczogWydtYXlhJywgJ2Rldm9uJywgJ3NvZmlhJywgJ2xpYW0nLCAnem9lJywgJ25vYWgnLCAnY2hsb2UnLCAnbWFyY3VzJ10sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgRlJJQ1RJT05fRVZFTlRTOiBGcmljdGlvbkV2ZW50W10gPSBbXG4gIHtcbiAgICBpZDogJ2JyYWluc3Rvcm1fdnNfY2hlY2tsaXN0JyxcbiAgICB0aXRsZTogJ1Njb3BlIENyZWVwIENsYXNoIScsXG4gICAgY2F0ZWdvcnk6ICdPcGVubmVzcyB2cy4gQ29uc2NpZW50aW91c25lc3MnLFxuICAgIHRyaWdnZXJIaW50OiAnT192c19DJyxcbiAgICBzdG9yeTogKFthLCBiXSkgPT5cbiAgICAgIGAke2F9IHdhbnRzIHRvIHJlZGVzaWduIHRoZSB3aG9sZSBsYXlvdXQgd2l0aCBhIGNvb2wgbmV3IGlkZWEgcmlnaHQgYmVmb3JlIHRoZSBkZWFkbGluZSwgd2hpbGUgJHtifSBpcyBmcnVzdHJhdGVkIGJlY2F1c2UgdGhlIGNoZWNrbGlzdCB3YXMgYWxtb3N0IGZpbmlzaGVkLmAsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3RpbWVib3hfaWRlYScsXG4gICAgICAgIGxhYmVsOiAnVGltZS1ib3ggYSAxNS1taW51dGUgbWluaS10ZXN0IGZvciB0aGUgbmV3IGlkZWEsIGtlZXBpbmcgdGhlIGZpbmlzaGVkIHZlcnNpb24gYXMgYmFja3VwLicsXG4gICAgICAgIHRyYWl0VGFnOiAnQmFsYW5jZXMgTyArIEMnLFxuICAgICAgICBvdXRjb21lOiAnZ3JlYXQnLFxuICAgICAgICBtb3JhbGVEZWx0YTogMTQsXG4gICAgICAgIHF1YWxpdHlEZWx0YTogMTIsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdTbWFydCBtZWRpYXRpb24hIFRpbWUtYm94aW5nIGhvbm9ycyBjdXJpb3NpdHkgKE9wZW5uZXNzKSB3aGlsZSBwcm90ZWN0aW5nIHRoZSBkZWFkbGluZSBhbmQgYmFja3VwIHBsYW4gKENvbnNjaWVudGlvdXNuZXNzKS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd2b3RlX3F1aWNrbHknLFxuICAgICAgICBsYWJlbDogJ0hvbGQgYSBxdWljayBtYWpvcml0eSB2b3RlIGFuZCBtb3ZlIG9uIGltbWVkaWF0ZWx5LicsXG4gICAgICAgIHRyYWl0VGFnOiAnRmFzdCBEZWNpc2lvbicsXG4gICAgICAgIG91dGNvbWU6ICdva2F5JyxcbiAgICAgICAgbW9yYWxlRGVsdGE6IDQsXG4gICAgICAgIHF1YWxpdHlEZWx0YTogNSxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1ZvdGluZyBrZWVwcyB0aGUgc2NoZWR1bGUgbW92aW5nLCB0aG91Z2ggdGhlIG91dHZvdGVkIHRlYW1tYXRlIG1heSBzdGlsbCBmZWVsIHVuaGVhcmQgdW5sZXNzIHlvdSBleHBsYWluIHRoZSB0cmFkZS1vZmYuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYmFuX2NoYW5nZXMnLFxuICAgICAgICBsYWJlbDogJ1RlbGwgdGhlbSB0byBzdG9wIGJyYWluc3Rvcm1pbmcgYW5kIHN0aWNrIHN0cmljdGx5IHRvIHRoZSBvcmlnaW5hbCBzaGVldC4nLFxuICAgICAgICB0cmFpdFRhZzogJ1JpZ2lkIENvbnRyb2wnLFxuICAgICAgICBvdXRjb21lOiAncG9vcicsXG4gICAgICAgIG1vcmFsZURlbHRhOiAtMTAsXG4gICAgICAgIHF1YWxpdHlEZWx0YTogMixcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1NodXR0aW5nIGRvd24gaWRlYXMgYWJydXB0bHkgbG93ZXJzIGVuZXJneS4gTmV4dCB0aW1lLCBwYXJrIGdyZWF0IGxhdGUgaWRlYXMgaW4gYSBcIlZlcnNpb24gMlwiIGxpc3Qgc28gZXZlcnlvbmUgZmVlbHMgcmVzcGVjdGVkLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3F1aWV0X3ZvaWNlX2Ryb3duZWQnLFxuICAgIHRpdGxlOiAnVW5oZWFyZCBUZWFtbWF0ZScsXG4gICAgY2F0ZWdvcnk6ICdFeHRyYXZlcnNpb24gR2FwJyxcbiAgICB0cmlnZ2VySGludDogJ0VfaW1iYWxhbmNlJyxcbiAgICBzdG9yeTogKFthLCBiXSkgPT5cbiAgICAgIGBEdXJpbmcgYSBsaXZlbHkgaHVkZGxlLCAke2F9IHNoYXJlcyBmaXZlIHJhcGlkLWZpcmUgaWRlYXMgaW4gYSByb3cuICR7Yn0gaGFzIG5vdGljZWQgYSBjcml0aWNhbCBmbGF3IGluIHRoZSBwbGFuLCBidXQgc3RheXMgcXVpZXQgYmVjYXVzZSB0aGV5IGNhblx1MjAxOXQgZ2V0IGEgd29yZCBpbi5gLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyb3VuZF9yb2JpbicsXG4gICAgICAgIGxhYmVsOiAnUGF1c2UgZm9yIGEgMS1taW51dGUgXCJzaWxlbnQgc3RpY2t5LW5vdGVcIiByb3VuZCBzbyBldmVyeW9uZSBzaGFyZXMgb25lIHRob3VnaHQgdW5pbnRlcnJ1cHRlZC4nLFxuICAgICAgICB0cmFpdFRhZzogJ0luY2x1ZGVzIExvdy1FJyxcbiAgICAgICAgb3V0Y29tZTogJ2dyZWF0JyxcbiAgICAgICAgbW9yYWxlRGVsdGE6IDE1LFxuICAgICAgICBxdWFsaXR5RGVsdGE6IDEzLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnQXdlc29tZSBmYWNpbGl0YXRpb24hIFF1aWV0IHRoaW5rZXJzIChsb3dlciBFeHRyYXZlcnNpb24pIG9mdGVuIHNwb3QgaGlkZGVuIGZsYXdzXHUyMDE0c3RydWN0dXJlZCB0dXJucyBsZXQgdGhlaXIgaW5zaWdodHMgc2hpbmUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYXNrX2FmdGVyJyxcbiAgICAgICAgbGFiZWw6ICdMZXQgdGhlIGh1ZGRsZSBmaW5pc2gsIHRoZW4gYXNrIHRoZW0gcHJpdmF0ZWx5IGZvciBmZWVkYmFjayBsYXRlci4nLFxuICAgICAgICB0cmFpdFRhZzogJzEtb24tMSBDaGVjaycsXG4gICAgICAgIG91dGNvbWU6ICdva2F5JyxcbiAgICAgICAgbW9yYWxlRGVsdGE6IDYsXG4gICAgICAgIHF1YWxpdHlEZWx0YTogNSxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1ByaXZhdGUgZm9sbG93LXVwcyBoZWxwLCB0aG91Z2ggaW52aXRpbmcgcXVpZXRlciB2b2ljZXMgaW50byB0aGUgZ3JvdXAgZGlzY3Vzc2lvbiBidWlsZHMgc3Ryb25nZXIgdGVhbSB0cnVzdC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdrZWVwX21vbWVudHVtJyxcbiAgICAgICAgbGFiZWw6ICdLZWVwIHRoZSBlbmVyZ2V0aWMgbW9tZW50dW0gZ29pbmdcdTIwMTRpZiBzb21lb25lIGhhcyBhbiBpc3N1ZSwgdGhleSBjYW4gc3BlYWsgdXAuJyxcbiAgICAgICAgdHJhaXRUYWc6ICdVbmJhbGFuY2VkIEZsb29yJyxcbiAgICAgICAgb3V0Y29tZTogJ3Bvb3InLFxuICAgICAgICBtb3JhbGVEZWx0YTogLTEyLFxuICAgICAgICBxdWFsaXR5RGVsdGE6IC02LFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnSW4gZmFzdCBtZWV0aW5ncywgcXVpZXRlciB0ZWFtbWF0ZXMgcmFyZWx5IGludGVycnVwdC4gR3JlYXQgbGVhZGVycyBhY3RpdmVseSBjcmVhdGUgc3BhY2UgZm9yIGV2ZXJ5IHZvaWNlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NydW5jaF90aW1lX3N0cmVzcycsXG4gICAgdGl0bGU6ICdEZWFkbGluZSBKaXR0ZXJzIScsXG4gICAgY2F0ZWdvcnk6ICdFbW90aW9uYWwgU3RhYmlsaXR5IENoZWNrJyxcbiAgICB0cmlnZ2VySGludDogJ2xvd19TJyxcbiAgICBzdG9yeTogKFthLCBiXSkgPT5cbiAgICAgIGBBIGtleSBwYXJ0IGp1c3QgYnJva2UgZHVyaW5nIHRlc3RpbmchICR7YX0gc3RhcnRzIHdvcnJ5aW5nIHRoYXQgdGhlIHdob2xlIHByb2plY3Qgd2lsbCBmYWlsLCB3aGlsZSAke2J9IHRyaWVzIHRvIHB1c2ggZm9yd2FyZCB3aXRob3V0IHBhdXNpbmcuYCxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2FsbV90cmlhZ2UnLFxuICAgICAgICBsYWJlbDogJ1Rha2UgYSAyLW1pbnV0ZSBicmVhdGhlciwgYWNrbm93bGVkZ2UgdGhlIHN0cmVzcywgYW5kIHNwbGl0IHRoZSBmaXggaW50byB0d28gdGlueSA1LW1pbnV0ZSBzdGVwcy4nLFxuICAgICAgICB0cmFpdFRhZzogJ0J1aWxkcyBTdGFiaWxpdHknLFxuICAgICAgICBvdXRjb21lOiAnZ3JlYXQnLFxuICAgICAgICBtb3JhbGVEZWx0YTogMTYsXG4gICAgICAgIHF1YWxpdHlEZWx0YTogMTAsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdUZXh0Ym9vayBlbW90aW9uYWwgY29hY2hpbmchIFZhbGlkYXRpbmcgZmVlbGluZ3MgZmlyc3QgYW5kIHNocmlua2luZyBhIHNjYXJ5IHByb2JsZW0gaW50byBzbWFsbCBzdGVwcyByZXN0b3JlcyBjYWxtIGZvY3VzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N3YXBfdGFza3MnLFxuICAgICAgICBsYWJlbDogJ1F1aWV0bHkgaGFuZCB0aGUgYnJva2VuIHBpZWNlIHRvIHNvbWVvbmUgZWxzZSBzbyB0aGV5IGRvblx1MjAxOXQgaGF2ZSB0byB3b3JyeS4nLFxuICAgICAgICB0cmFpdFRhZzogJ1Nob3J0LVRlcm0gUmVsaWVmJyxcbiAgICAgICAgb3V0Y29tZTogJ29rYXknLFxuICAgICAgICBtb3JhbGVEZWx0YTogNSxcbiAgICAgICAgcXVhbGl0eURlbHRhOiA0LFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnU3dhcHBpbmcgdGFza3MgZWFzZXMgaW1tZWRpYXRlIHByZXNzdXJlLCBidXQgd29ya2luZyB0aHJvdWdoIGEgc21hbGwgcmVjb3Zlcnkgc3RlcCB0b2dldGhlciBidWlsZHMgbGFzdGluZyBjb25maWRlbmNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NheV9kb250X3dvcnJ5JyxcbiAgICAgICAgbGFiZWw6ICdUZWxsIHRoZW0gdG8gXCJqdXN0IHJlbGF4IGFuZCBzdG9wIHN0cmVzc2luZ1wiIHNvIHRoZSB0ZWFtIGRvZXNuXHUyMDE5dCBsb3NlIHRpbWUuJyxcbiAgICAgICAgdHJhaXRUYWc6ICdEaXNtaXNzaXZlJyxcbiAgICAgICAgb3V0Y29tZTogJ3Bvb3InLFxuICAgICAgICBtb3JhbGVEZWx0YTogLTExLFxuICAgICAgICBxdWFsaXR5RGVsdGE6IC00LFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnVGVsbGluZyBhIHN0cmVzc2VkIHRlYW1tYXRlIHRvIFwianVzdCByZWxheFwiIHVzdWFsbHkgYmFja2ZpcmVzLiBQcmFjdGljYWwgbWljcm8tc3RlcHMgd29yayBtdWNoIGJldHRlciEnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdibHVudF9mZWVkYmFja19jbGFzaCcsXG4gICAgdGl0bGU6ICdCbHVudCBDcml0aXF1ZSBGcmljdGlvbicsXG4gICAgY2F0ZWdvcnk6ICdBZ3JlZWFibGVuZXNzIEJhbGFuY2UnLFxuICAgIHRyaWdnZXJIaW50OiAnbG93X0EnLFxuICAgIHN0b3J5OiAoW2EsIGJdKSA9PlxuICAgICAgYCR7YX0gcG9pbnRzIG91dCBkaXJlY3RseSB0aGF0IHRoZSBwcmVzZW50YXRpb24gc2xpZGVzIGxvb2sgXCJjbHV0dGVyZWQgYW5kIGNvbmZ1c2luZy5cIiAke2J9LCB3aG8gc3BlbnQgaG91cnMgZGVzaWduaW5nIHRoZW0sIGZlZWxzIHN0dW5nIGFuZCBwdWxscyBiYWNrLmAsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3JlZnJhbWVfZmVlZGJhY2snLFxuICAgICAgICBsYWJlbDogJ0d1aWRlIGEgXCJHbG93ICYgR3Jvd1wiIHJldmlldzogbmFtZSBvbmUgcGFydCB0aGF0IHdvcmtzIHdlbGwsIHRoZW4gY28tZWRpdCB0aGUgY29uZnVzaW5nIHNsaWRlIHRvZ2V0aGVyLicsXG4gICAgICAgIHRyYWl0VGFnOiAnRW1wYXRoeSArIEhvbmVzdHknLFxuICAgICAgICBvdXRjb21lOiAnZ3JlYXQnLFxuICAgICAgICBtb3JhbGVEZWx0YTogMTUsXG4gICAgICAgIHF1YWxpdHlEZWx0YTogMTIsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdHcmVhdCBicmlkZ2UtYnVpbGRpbmchIFlvdSBrZXB0IHRoZSBob25lc3QgaW1wcm92ZW1lbnQgKGxvdy1BIHN0cmVuZ3RoKSB3aGlsZSBmcmFtaW5nIGl0IHdpdGgga2luZG5lc3MgKGhpZ2gtQSBlbXBhdGh5KS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzb2Z0ZW5fY2hhbmdlcycsXG4gICAgICAgIGxhYmVsOiAnS2VlcCB0aGUgc2xpZGVzIG1vc3RseSBhcy1pcyBzbyBub2JvZHlcdTIwMTlzIGZlZWxpbmdzIGdldCBodXJ0LicsXG4gICAgICAgIHRyYWl0VGFnOiAnQXZvaWRzIENvbmZsaWN0JyxcbiAgICAgICAgb3V0Y29tZTogJ29rYXknLFxuICAgICAgICBtb3JhbGVEZWx0YTogNixcbiAgICAgICAgcXVhbGl0eURlbHRhOiAtMixcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0hhcm1vbnkgbWF0dGVycywgYnV0IHNraXBwaW5nIGhlbHBmdWwgZml4ZXMgbG93ZXJzIHByb2plY3QgcXVhbGl0eS4gS2luZCBob25lc3R5IGJlYXRzIHNpbGVudCBhdm9pZGFuY2UhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2lkZV93aXRoX2NyaXRpYycsXG4gICAgICAgIGxhYmVsOiAnQWdyZWUgdGhhdCBmZWVsaW5ncyBkb25cdTIwMTl0IG1hdHRlciBhcyBtdWNoIGFzIGdldHRpbmcgYSB0b3Agc2NvcmUuJyxcbiAgICAgICAgdHJhaXRUYWc6ICdIYXJzaCBUb25lJyxcbiAgICAgICAgb3V0Y29tZTogJ3Bvb3InLFxuICAgICAgICBtb3JhbGVEZWx0YTogLTEzLFxuICAgICAgICBxdWFsaXR5RGVsdGE6IDIsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdUZWFtbWF0ZXMgd2hvIGZlZWwgZGlzcmVzcGVjdGVkIGRpc2VuZ2FnZSBxdWlja2x5LiBDb25zdHJ1Y3RpdmUgZnJhbWluZyBnZXRzIGJvdGggaGlnaCBxdWFsaXR5IEFORCBoaWdoIG1vcmFsZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzb2xvX3NpbG9fdXBkYXRlJyxcbiAgICB0aXRsZTogJ1NpbGVudCBQcm9ncmVzcyBHYXAnLFxuICAgIGNhdGVnb3J5OiAnQ29tbXVuaWNhdGlvbiBTeW5jJyxcbiAgICB0cmlnZ2VySGludDogJ2dlbmVyYWwnLFxuICAgIHN0b3J5OiAoW2EsIGJdKSA9PlxuICAgICAgYCR7YX0gd2VudCBkZWVwIGludG8gc29sbyB3b3JrIGZvciBhbiBob3VyIGFuZCBidWlsdCBhIGdyZWF0IGNvbXBvbmVudFx1MjAxNGJ1dCAke2J9IGRpZG5cdTIwMTl0IGtub3cgd2hhdCBjaGFuZ2VkLCBzbyB0aGVpciB0d28gaGFsdmVzIGRvblx1MjAxOXQgcXVpdGUgZml0IHRvZ2V0aGVyIHlldC5gLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtaW5pX3N0YW5kdXAnLFxuICAgICAgICBsYWJlbDogJ1J1biBhIDMtbWludXRlIFwiU2hvdyAmIEFsaWduXCIgaHVkZGxlIHNvIGJvdGggdGVhbW1hdGVzIHNrZXRjaCBob3cgdGhlaXIgcGllY2VzIGNvbm5lY3QuJyxcbiAgICAgICAgdHJhaXRUYWc6ICdXb3JrZmxvdyBTeW5jJyxcbiAgICAgICAgb3V0Y29tZTogJ2dyZWF0JyxcbiAgICAgICAgbW9yYWxlRGVsdGE6IDEzLFxuICAgICAgICBxdWFsaXR5RGVsdGE6IDEyLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnUmVhbC13b3JsZCB0ZWFtcyB1c2UgcXVpY2sgXCJzdGFuZC11cFwiIGNoZWNrLWlucyB0byByZXNwZWN0IGRlZXAgc29sbyBmb2N1cyB3aGlsZSBrZWVwaW5nIGV2ZXJ5b25lXHUyMDE5cyBwaWVjZXMgY29tcGF0aWJsZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwYXRjaF9hZGFwdGVyJyxcbiAgICAgICAgbGFiZWw6ICdIYXZlIG9uZSB0ZWFtbWF0ZSBxdWlja2x5IHBhdGNoIHRoZSBnYXAgYWxvbmUgdG8gc2F2ZSBtZWV0aW5nIHRpbWUuJyxcbiAgICAgICAgdHJhaXRUYWc6ICdRdWljayBQYXRjaCcsXG4gICAgICAgIG91dGNvbWU6ICdva2F5JyxcbiAgICAgICAgbW9yYWxlRGVsdGE6IDMsXG4gICAgICAgIHF1YWxpdHlEZWx0YTogNSxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1BhdGNoaW5nIHdvcmtzIGluIGEgcGluY2gsIHRob3VnaCBzeW5jaW5nIHVwIGVhcmx5IHByZXZlbnRzIGRvdWJsZSB3b3JrIGxhdGVyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JlZG9fdG9nZXRoZXInLFxuICAgICAgICBsYWJlbDogJ0FzayB0aGVtIHRvIHN0YXJ0IG92ZXIgZnJvbSBzY3JhdGNoIGFuZCBzdGF5IGdsdWVkIHRvZ2V0aGVyIHRoZSB3aG9sZSB0aW1lLicsXG4gICAgICAgIHRyYWl0VGFnOiAnT3Zlci1Db3JyZWN0aW5nJyxcbiAgICAgICAgb3V0Y29tZTogJ3Bvb3InLFxuICAgICAgICBtb3JhbGVEZWx0YTogLTksXG4gICAgICAgIHF1YWxpdHlEZWx0YTogLTQsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdJbmRlcGVuZGVudCB3b3JrIGlzIHZhbHVhYmxlISBTaG9ydCBhbGlnbm1lbnQgY2hlY2staW5zIGJlYXQgbWljcm9tYW5hZ2luZyBldmVyeSBtaW51dGUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX0VYUExBSU5FUlM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRFeHBsYWluZXI+ID0ge1xuICBibGluZHNwb3RzOiB7XG4gICAgaWQ6ICdibGluZHNwb3RzJyxcbiAgICBiYWRnZTogJ1BzeWNob2xvZ3kgSW5zaWdodCcsXG4gICAgdGl0bGU6ICdDb3ZlcmluZyBCbGluZCBTcG90cyBUb2dldGhlcicsXG4gICAgYm9keTogJ0V2ZXJ5IHBlcnNvbiBoYXMgbmF0dXJhbCBwZWFrcyBBTkQgYmxpbmQgc3BvdHMgb24gdGhlIEJpZyBGaXZlIChPQ0VBTikgc3BlY3RydW0uIE5vdGljZSBob3cgcGFpcmluZyBhIGhpZ2gtT3Blbm5lc3MgYnJhaW5zdG9ybWVyIHdpdGggYSBoaWdoLUNvbnNjaWVudGlvdXNuZXNzIHBsYW5uZXIgbGlmdHMgdGhlIHdob2xlIHRlYW1cdTIwMTlzIHJhZGFyIGludG8gdGhlIGdyZWVuIHRhcmdldCB6b25lIScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdSZWFsLVdvcmxkIFNraWxsOiBJbnN0ZWFkIG9mIHdpc2hpbmcgZXZlcnlvbmUgd29ya2VkIHRoZSBzYW1lIHdheSwgZ3JlYXQgdGVhbSBidWlsZGVycyBtYXRjaCBjb21wbGVtZW50YXJ5IHN0cmVuZ3Rocy4nLFxuICB9LFxuICByb2xlczoge1xuICAgIGlkOiAncm9sZXMnLFxuICAgIGJhZGdlOiAnV29ya2Zsb3cgVG9vbCBVbmxvY2tlZCcsXG4gICAgdGl0bGU6ICdSZWFsLVdvcmxkIFJvbGUgQXNzaWdubWVudCcsXG4gICAgYm9keTogJ1lvdSBjYW4gbm93IGFzc2lnbiBhIHNwZWNpZmljIFJvbGUgdG8gZWFjaCBzbG90dGVkIHRlYW1tYXRlISBUYXAgdGhlIHJvbGUgcGlsbCBvbiBhbnkgZmlsbGVkIHNxdWFkIHNsb3QgdG8gZGVzaWduYXRlIGEgQ3JlYXRpdmUgTGVhZCwgUHJvamVjdCBQbGFubmVyLCBPdXRyZWFjaCBMZWFkLCBvciBUZWFtIE1lZGlhdG9yIGZvciBhICs4IHRyYWl0IGJvb3N0LicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdSZWFsLVdvcmxkIFNraWxsOiBDbGVhciByb2xlcyBwcmV2ZW50IHRlYW1tYXRlcyBmcm9tIHN0ZXBwaW5nIG9uIGVhY2ggb3RoZXJcdTIwMTlzIHRvZXMgYW5kIGhlbHAgcXVpZXRlciBtZW1iZXJzIG93biB0aGVpciBkb21haW4uJyxcbiAgfSxcbiAgZnJpY3Rpb246IHtcbiAgICBpZDogJ2ZyaWN0aW9uJyxcbiAgICBiYWRnZTogJ1RlYW0gRHluYW1pY3MnLFxuICAgIHRpdGxlOiAnVGVhbSBGcmljdGlvbiBFdmVudHMnLFxuICAgIGJvZHk6ICdFdmVuIGJhbGFuY2VkIHNxdWFkcyBleHBlcmllbmNlIGZyaWN0aW9uIHdoZW4gZGlmZmVyZW50IHBlcnNvbmFsaXR5IHN0eWxlcyBjb2xsaWRlIHVuZGVyIGRlYWRsaW5lIHByZXNzdXJlLiBGcmljdGlvbiBpc25cdTIwMTl0IGZhaWx1cmVcdTIwMTRpdFx1MjAxOXMgYSBjaGFuY2UgdG8gcHJhY3RpY2UgZ3VpZGVkIG1lZGlhdGlvbiEnLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnUmVhbC1Xb3JsZCBTa2lsbDogTmFtaW5nIHRoZSBkaWZmZXJlbmNlIGluIHdvcmtpbmcgc3R5bGVzIHR1cm5zIHBlcnNvbmFsIGFyZ3VtZW50cyBpbnRvIHNvbHZhYmxlIHRlYW13b3JrIHB1enpsZXMuJyxcbiAgfSxcbiAgY2hlY2tpbjoge1xuICAgIGlkOiAnY2hlY2tpbicsXG4gICAgYmFkZ2U6ICdXb3JrZmxvdyBUb29sIFVubG9ja2VkJyxcbiAgICB0aXRsZTogJ01pbGVzdG9uZSBUZWFtIENoZWNrLUluJyxcbiAgICBib2R5OiAnRHVyaW5nIGEgcHJvamVjdCBydW4sIHlvdSBub3cgaGF2ZSBhIFwiVGVhbSBDaGVjay1JblwiIGJ1dHRvbiEgVHJpZ2dlcmluZyBhIHF1aWNrIHN0YW5kLXVwIGJvb3N0cyBNb3JhbGUgYW5kIFF1YWxpdHkgd2hlbiB5b3Ugc2VlIHlvdXIgc3F1YWQgd29ya2luZyB0aHJvdWdoIGEgdG91Z2ggbWlsZXN0b25lLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdSZWFsLVdvcmxkIFNraWxsOiBFbmdpbmVlcnMsIGRlc2lnbmVycywgYW5kIHN0dWRlbnQgY2x1YnMgdXNlIDItbWludXRlIHN0YW5kLXVwcyB0byBzcG90IHJvYWRibG9ja3MgZWFybHkuJyxcbiAgfSxcbiAgcGxheWJvb2s6IHtcbiAgICBpZDogJ3BsYXlib29rJyxcbiAgICBiYWRnZTogJ1dvcmtmbG93IFRvb2wgVW5sb2NrZWQnLFxuICAgIHRpdGxlOiAnQ29uZmxpY3QgQ29hY2hpbmcgUGxheWJvb2snLFxuICAgIGJvZHk6ICdZb3VyIE1lZGlhdGlvbiBzY3JlZW4gbm93IGRpc3BsYXlzIE9DRUFOIHRyYWl0IHRhZ3Mgb24gZXZlcnkgY29hY2hpbmcgb3B0aW9uLCBoZWxwaW5nIHlvdSBjb25uZWN0IHJlYWwtbGlmZSBjb21tdW5pY2F0aW9uIGhhYml0cyBkaXJlY3RseSB0byB0aGUgQmlnIEZpdmUgdHJhaXRzLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdSZWFsLVdvcmxkIFNraWxsOiBSZWNvZ25pemluZyB3aGljaCB0cmFpdCBpcyBkcml2aW5nIGEgcmVhY3Rpb24gaGVscHMgeW91IGNob29zZSB0aGUgbW9zdCBlbXBhdGhldGljIHJlc3BvbnNlLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6ICd3ZWxjb21lX3JhZGFyJyxcbiAgICB0aXRsZTogJzEuIE1lZXQgdGhlIE9DRUFOIFJhZGFyJyxcbiAgICBib2R5OiAnVGhpcyA1LWF4aXMgcGVudGFnb24gbWVhc3VyZXMgdGhlIHNjaWVudGlmaWMgQmlnIEZpdmUgdHJhaXRzOiBPcGVubmVzcywgQ29uc2NpZW50aW91c25lc3MsIEV4dHJhdmVyc2lvbiwgQWdyZWVhYmxlbmVzcywgYW5kIEVtb3Rpb25hbCBTdGFiaWxpdHkuIFRhcCBhbnkgZ2xvd2luZyB0cmFpdCBiYWRnZSBvbiB0aGUgY2hhcnQgdG8gcmVhZCBpdHMgcGxhaW4tbGFuZ3VhZ2UgbWVhbmluZ1x1MjAxNG9yIGNsaWNrIE5leHQhJyxcbiAgICBoaWdobGlnaHRTZWxlY3RvcjogJy5yYWRhci1zdGFnZScsXG4gICAgYWN0aW9uSGludDogJ1RhcCBhIHRyYWl0IGJhZGdlIChPLCBDLCBFLCBBLCBTKSBvciBjbGljayBOZXh0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWRkX2ZpcnN0JyxcbiAgICB0aXRsZTogJzIuIERyYWZ0IFlvdXIgRmlyc3QgVGVhbW1hdGUnLFxuICAgIGJvZHk6ICdEcmFnIGFueSBzdHVkZW50IGNhcmQgaW50byBhbiBlbXB0eSBTcXVhZCBTbG90IChvciBqdXN0IHRhcCBhIGNhcmQgdG8gYXNzaWduIHRoZW0hKS4gV2F0Y2ggaG93IHRoZWlyIHBlcnNvbmFsIE9DRUFOIHNoYXBlIGJsb29tcyBvbnRvIHRoZSByYWRhciBjaGFydC4nLFxuICAgIGhpZ2hsaWdodFNlbGVjdG9yOiAnLnJvc3Rlci1wYW5lbCcsXG4gICAgYWN0aW9uSGludDogJ0RyYWcgb3IgdGFwIGEgY2FuZGlkYXRlIGNhcmQgdG8gZmlsbCBTbG90IDEnLFxuICAgIHJlcXVpcmVzQWN0aW9uOiAnc2xvdF9maXJzdCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hpdF90YXJnZXRzJyxcbiAgICB0aXRsZTogJzMuIFJlYWNoIHRoZSBHcmVlbiBUYXJnZXQgWm9uZScsXG4gICAgYm9keTogJ1RoZSBkYXNoZWQgZW1lcmFsZCBwZW50YWdvbiBzaG93cyB3aGF0IHRoZSBTY2llbmNlIEZhaXIgbmVlZHMuIEZpbGwgYWxsIDMgU3F1YWQgU2xvdHMgd2l0aCBjb21wbGVtZW50YXJ5IHBlcnNvbmFsaXRpZXMgdW50aWwgYWxsIDUgT0NFQU4gdGFyZ2V0cyBsaWdodCB1cCEnLFxuICAgIGhpZ2hsaWdodFNlbGVjdG9yOiAnLnNsb3RzLWJhcicsXG4gICAgYWN0aW9uSGludDogJ0ZpbGwgYWxsIDMgc2xvdHMgYW5kIGNvdmVyIGFsbCA1IHRhcmdldCB0cmFpdHMnLFxuICAgIHJlcXVpcmVzQWN0aW9uOiAnbWVldF90YXJnZXRzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGF1bmNoX25vdycsXG4gICAgdGl0bGU6ICc0LiBMYXVuY2ggWW91ciBQcm9qZWN0IScsXG4gICAgYm9keTogJ0F3ZXNvbWUgc3F1YWQgYmFsYW5jZSEgQ2xpY2sgXCJMYXVuY2ggUHJvamVjdFwiIHRvIHdhdGNoIHlvdXIgdGVhbSB0YWNrbGUgcmVhbCBtaWxlc3RvbmVzXHUyMDE0YW5kIGJlIHJlYWR5IHRvIGNvYWNoIHRoZW0gaWYgYSB0ZWFtd29yayBjbGFzaCBwb3BzIHVwLicsXG4gICAgaGlnaGxpZ2h0U2VsZWN0b3I6ICcjYnRuLWxhdW5jaCcsXG4gICAgYWN0aW9uSGludDogJ0NsaWNrIExhdW5jaCBQcm9qZWN0IHRvIGJlZ2luIScsXG4gICAgcmVxdWlyZXNBY3Rpb246ICdsYXVuY2gnLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBPQ0VBTl9LRVlTLCBUUkFJVF9JTkZPIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IE9jZWFuS2V5LCBPY2VhblByb2ZpbGUgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBeGlzSGl0Ym94IHtcbiAga2V5OiBPY2VhbktleTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFJhZGFyUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDY0MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA0ODA7XG5cbiAgcHJpdmF0ZSBjdXJyZW50VmFsdWVzOiBPY2VhblByb2ZpbGUgPSB7IE86IDAsIEM6IDAsIEU6IDAsIEE6IDAsIFM6IDAgfTtcbiAgcHJpdmF0ZSB0YXJnZXRWYWx1ZXM6IE9jZWFuUHJvZmlsZSA9IHsgTzogMCwgQzogMCwgRTogMCwgQTogMCwgUzogMCB9O1xuICBwcml2YXRlIHRocmVzaG9sZFZhbHVlczogT2NlYW5Qcm9maWxlID0geyBPOiA2NSwgQzogNjUsIEU6IDYwLCBBOiA2NSwgUzogNjUgfTtcbiAgcHJpdmF0ZSBwcmV2aWV3VmFsdWVzOiBPY2VhblByb2ZpbGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwcmV2aWV3Q29sb3IgPSAnI2MwODRmYyc7XG4gIHByaXZhdGUgbWVtYmVyT3ZlcmxheXM6IEFycmF5PHsgcHJvZmlsZTogT2NlYW5Qcm9maWxlOyBjb2xvcjogc3RyaW5nIH0+ID0gW107XG5cbiAgcHJpdmF0ZSBhY3RpdmVUcmFpdDogT2NlYW5LZXkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkVHJhaXQ6IE9jZWFuS2V5IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGl0bGVEZW1vTW9kZSA9IHRydWU7XG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuXG4gIHByaXZhdGUgYXhpc0hpdGJveGVzOiBBeGlzSGl0Ym94W10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBvblRyYWl0U2VsZWN0OiAoa2V5OiBPY2VhbktleSkgPT4gdm9pZDtcblxuICBwcml2YXRlIGNlbnRlclggPSAzMjA7XG4gIHByaXZhdGUgY2VudGVyWSA9IDI0MDtcbiAgcHJpdmF0ZSByYWRpdXMgPSAxNDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgb25UcmFpdFNlbGVjdDogKGtleTogT2NlYW5LZXkpID0+IHZvaWQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMub25UcmFpdFNlbGVjdCA9IG9uVHJhaXRTZWxlY3Q7XG5cbiAgICB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlID0gdGhpcy5oYW5kbGVQb2ludGVyTW92ZS5iaW5kKHRoaXMpO1xuICAgIHRoaXMuaGFuZGxlUG9pbnRlckRvd24gPSB0aGlzLmhhbmRsZVBvaW50ZXJEb3duLmJpbmQodGhpcyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMuaGFuZGxlUG9pbnRlckRvd24pO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbnZhcy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMuaGFuZGxlUG9pbnRlck1vdmUpO1xuICAgIHRoaXMuY2FudmFzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93bik7XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgyMDAsIE1hdGgucm91bmQocmVjdC53aWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMjAwLCBNYXRoLnJvdW5kKHJlY3QuaGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICB9XG5cbiAgc2V0VGl0bGVEZW1vTW9kZShlbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZURlbW9Nb2RlID0gZW5hYmxlZDtcbiAgfVxuXG4gIHNldFRocmVzaG9sZHModGhyZXNob2xkczogT2NlYW5Qcm9maWxlKTogdm9pZCB7XG4gICAgdGhpcy50aHJlc2hvbGRWYWx1ZXMgPSB7IC4uLnRocmVzaG9sZHMgfTtcbiAgfVxuXG4gIHNldFNxdWFkUHJvZmlsZShcbiAgICBjb21iaW5lZDogT2NlYW5Qcm9maWxlLFxuICAgIG92ZXJsYXlzOiBBcnJheTx7IHByb2ZpbGU6IE9jZWFuUHJvZmlsZTsgY29sb3I6IHN0cmluZyB9PixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRWYWx1ZXMgPSB7IC4uLmNvbWJpbmVkIH07XG4gICAgdGhpcy5tZW1iZXJPdmVybGF5cyA9IG92ZXJsYXlzO1xuICB9XG5cbiAgc2V0UHJldmlld1Byb2ZpbGUocHJvZmlsZTogT2NlYW5Qcm9maWxlIHwgbnVsbCwgY29sb3IgPSAnI2MwODRmYycpOiB2b2lkIHtcbiAgICB0aGlzLnByZXZpZXdWYWx1ZXMgPSBwcm9maWxlID8geyAuLi5wcm9maWxlIH0gOiBudWxsO1xuICAgIHRoaXMucHJldmlld0NvbG9yID0gY29sb3I7XG4gIH1cblxuICBzZXRBY3RpdmVUcmFpdChrZXk6IE9jZWFuS2V5IHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlVHJhaXQgPSBrZXk7XG4gIH1cblxuICBidXJzdEF0VHJhaXQoa2V5OiBPY2VhbktleSk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IE9DRUFOX0tFWVMuaW5kZXhPZihrZXkpO1xuICAgIGlmIChpZHggPCAwKSByZXR1cm47XG4gICAgY29uc3QgYW5nbGUgPSB0aGlzLmF4aXNBbmdsZShpZHgpO1xuICAgIGNvbnN0IHZhbCA9IE1hdGgubWF4KDIwLCB0aGlzLnRhcmdldFZhbHVlc1trZXldKSAvIDEwMDtcbiAgICBjb25zdCB4ID0gdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MoYW5nbGUpICogdGhpcy5yYWRpdXMgKiB2YWw7XG4gICAgY29uc3QgeSA9IHRoaXMuY2VudGVyWSArIE1hdGguc2luKGFuZ2xlKSAqIHRoaXMucmFkaXVzICogdmFsO1xuICAgIGNvbnN0IGNvbG9yID0gVFJBSVRfSU5GT1trZXldLmNvbG9yO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTQgKyBNYXRoLnJhbmRvbSgpICogMC4zO1xuICAgICAgY29uc3Qgc3BkID0gMzUgKyBNYXRoLnJhbmRvbSgpICogNzU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgYnVyc3RDZWxlYnJhdGlvbigpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGtleSBvZiBPQ0VBTl9LRVlTKSB7XG4gICAgICB0aGlzLmJ1cnN0QXRUcmFpdChrZXkpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcbiAgICBjb25zdCBsZXJwU3BlZWQgPSBNYXRoLm1pbigxLCBkdCAqIDguNSk7XG4gICAgZm9yIChjb25zdCBrZXkgb2YgT0NFQU5fS0VZUykge1xuICAgICAgbGV0IGdvYWwgPSB0aGlzLnRhcmdldFZhbHVlc1trZXldO1xuICAgICAgaWYgKHRoaXMudGl0bGVEZW1vTW9kZSkge1xuICAgICAgICBjb25zdCBpZHggPSBPQ0VBTl9LRVlTLmluZGV4T2Yoa2V5KTtcbiAgICAgICAgZ29hbCA9IDYyICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDEuMSArIGlkeCAqIDEuMjUpICogMjI7XG4gICAgICB9XG4gICAgICB0aGlzLmN1cnJlbnRWYWx1ZXNba2V5XSArPSAoZ29hbCAtIHRoaXMuY3VycmVudFZhbHVlc1trZXldKSAqIGxlcnBTcGVlZDtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICAgIHAudnggKj0gMC45NDtcbiAgICAgICAgcC52eSAqPSAwLjk0O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIGNvbnN0IGxhYmVsUGFkZGluZyA9IG1pbkRpbSA8IDMyMCA/IDUyIDogNjg7XG4gICAgdGhpcy5yYWRpdXMgPSBNYXRoLm1heCg1OCwgbWluRGltICogMC41IC0gbGFiZWxQYWRkaW5nKTtcbiAgICB0aGlzLmNlbnRlclggPSB0aGlzLndpZHRoICogMC41O1xuICAgIHRoaXMuY2VudGVyWSA9IHRoaXMuaGVpZ2h0ICogMC41MjtcblxuICAgIC8vIFN1YnRsZSByYWRpYWwgZ2xvdyBiZWhpbmQgcmFkYXJcbiAgICBjb25zdCBiZ0dsb3cgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLmNlbnRlclgsXG4gICAgICB0aGlzLmNlbnRlclksXG4gICAgICB0aGlzLnJhZGl1cyAqIDAuMSxcbiAgICAgIHRoaXMuY2VudGVyWCxcbiAgICAgIHRoaXMuY2VudGVyWSxcbiAgICAgIHRoaXMucmFkaXVzICogMS4zNSxcbiAgICApO1xuICAgIGJnR2xvdy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjEyKScpO1xuICAgIGJnR2xvdy5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMTM5LCA5MiwgMjQ2LCAwLjA1KScpO1xuICAgIGJnR2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTUsIDIzLCA0MiwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHbG93O1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBEcmF3IGNvbmNlbnRyaWMgcGVudGFnb24gd2ViIHJpbmdzICgyMCwgNDAsIDYwLCA4MCwgMTAwKVxuICAgIGZvciAobGV0IHJpbmcgPSAxOyByaW5nIDw9IDU7IHJpbmcrKykge1xuICAgICAgY29uc3QgZnJhYyA9IHJpbmcgLyA1O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA1OyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IHRoaXMuYXhpc0FuZ2xlKGkpO1xuICAgICAgICBjb25zdCB4ID0gdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MoYSkgKiB0aGlzLnJhZGl1cyAqIGZyYWM7XG4gICAgICAgIGNvbnN0IHkgPSB0aGlzLmNlbnRlclkgKyBNYXRoLnNpbihhKSAqIHRoaXMucmFkaXVzICogZnJhYztcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICAgIHJpbmcgPT09IDUgPyAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjM2KScgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE2KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gcmluZyA9PT0gNSA/IDEuNSA6IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGlmIChyaW5nID09PSAzIHx8IHJpbmcgPT09IDUpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNDUpJztcbiAgICAgICAgY3R4LmZvbnQgPSAnNjAwIDEwcHggXCJWYXJlbGFSb3VuZFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgICBgJHtyaW5nICogMjB9YCxcbiAgICAgICAgICB0aGlzLmNlbnRlclggKyAxMixcbiAgICAgICAgICB0aGlzLmNlbnRlclkgLSB0aGlzLnJhZGl1cyAqIGZyYWMgKyAyLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgYXhpcyBzcG9rZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDU7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHRoaXMuYXhpc0FuZ2xlKGkpO1xuICAgICAgY29uc3Qga2V5ID0gT0NFQU5fS0VZU1tpXTtcbiAgICAgIGNvbnN0IGluZm8gPSBUUkFJVF9JTkZPW2tleV07XG4gICAgICBjb25zdCBpc0hpZ2hsaWdodGVkID0gdGhpcy5hY3RpdmVUcmFpdCA9PT0ga2V5IHx8IHRoaXMuaG92ZXJlZFRyYWl0ID09PSBrZXk7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkpO1xuICAgICAgY3R4LmxpbmVUbyhcbiAgICAgICAgdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MoYSkgKiB0aGlzLnJhZGl1cyxcbiAgICAgICAgdGhpcy5jZW50ZXJZICsgTWF0aC5zaW4oYSkgKiB0aGlzLnJhZGl1cyxcbiAgICAgICk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hpZ2hsaWdodGVkXG4gICAgICAgID8gaW5mby5jb2xvclxuICAgICAgICA6ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMjQpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc0hpZ2hsaWdodGVkID8gMi4yIDogMTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IFRhcmdldCBab25lIHBvbHlnb24gKGRhc2hlZCBlbWVyYWxkKVxuICAgIGlmICghdGhpcy50aXRsZURlbW9Nb2RlKSB7XG4gICAgICB0aGlzLmRyYXdQb2x5Z29uKFxuICAgICAgICB0aGlzLnRocmVzaG9sZFZhbHVlcyxcbiAgICAgICAgJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjA4KScsXG4gICAgICAgICdyZ2JhKDUyLCAyMTEsIDE1MywgMC44NSknLFxuICAgICAgICAyLFxuICAgICAgICBbNiwgNV0sXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIERyYXcgaW5kaXZpZHVhbCBzbG90dGVkIG1lbWJlciB0cmFuc2x1Y2VudCBvdmVybGF5c1xuICAgIGlmICghdGhpcy50aXRsZURlbW9Nb2RlICYmIHRoaXMubWVtYmVyT3ZlcmxheXMubGVuZ3RoID4gMCkge1xuICAgICAgZm9yIChjb25zdCBtZW1iZXIgb2YgdGhpcy5tZW1iZXJPdmVybGF5cykge1xuICAgICAgICB0aGlzLmRyYXdQb2x5Z29uKFxuICAgICAgICAgIG1lbWJlci5wcm9maWxlLFxuICAgICAgICAgIHRoaXMuaGV4VG9SZ2JhKG1lbWJlci5jb2xvciwgMC4wOCksXG4gICAgICAgICAgdGhpcy5oZXhUb1JnYmEobWVtYmVyLmNvbG9yLCAwLjQyKSxcbiAgICAgICAgICAxLjIsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBjb21iaW5lZCBzcXVhZCBwb2x5Z29uIChtYWluIHZpYnJhbnQgbGF5ZXIpXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChcbiAgICAgIHRoaXMuY2VudGVyWCAtIHRoaXMucmFkaXVzLFxuICAgICAgdGhpcy5jZW50ZXJZIC0gdGhpcy5yYWRpdXMsXG4gICAgICB0aGlzLmNlbnRlclggKyB0aGlzLnJhZGl1cyxcbiAgICAgIHRoaXMuY2VudGVyWSArIHRoaXMucmFkaXVzLFxuICAgICk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTkyLCAxMzIsIDI1MiwgMC4zNCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4zMiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1MiwgMjExLCAxNTMsIDAuMzYpJyk7XG5cbiAgICB0aGlzLmRyYXdQb2x5Z29uKFxuICAgICAgdGhpcy5jdXJyZW50VmFsdWVzLFxuICAgICAgZ3JhZCxcbiAgICAgICcjMzhiZGY4JyxcbiAgICAgIDIuOCxcbiAgICAgIHVuZGVmaW5lZCxcbiAgICAgICdyZ2JhKDU2LCAxODksIDI0OCwgMC41KScsXG4gICAgKTtcblxuICAgIC8vIERyYXcgaG92ZXJlZC9zZWxlY3RlZCBjYW5kaWRhdGUgcHJldmlldyBvdmVybGF5XG4gICAgaWYgKCF0aGlzLnRpdGxlRGVtb01vZGUgJiYgdGhpcy5wcmV2aWV3VmFsdWVzKSB7XG4gICAgICB0aGlzLmRyYXdQb2x5Z29uKFxuICAgICAgICB0aGlzLnByZXZpZXdWYWx1ZXMsXG4gICAgICAgIHRoaXMuaGV4VG9SZ2JhKHRoaXMucHJldmlld0NvbG9yLCAwLjE2KSxcbiAgICAgICAgdGhpcy5wcmV2aWV3Q29sb3IsXG4gICAgICAgIDIuMixcbiAgICAgICAgWzQsIDRdLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHZlcnRleCBkb3RzIG9uIGNvbWJpbmVkIHBvbHlnb25cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDU7IGkrKykge1xuICAgICAgY29uc3Qga2V5ID0gT0NFQU5fS0VZU1tpXTtcbiAgICAgIGNvbnN0IHZhbCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5jdXJyZW50VmFsdWVzW2tleV0pKTtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLmF4aXNBbmdsZShpKTtcbiAgICAgIGNvbnN0IHggPSB0aGlzLmNlbnRlclggKyBNYXRoLmNvcyhhKSAqIHRoaXMucmFkaXVzICogKHZhbCAvIDEwMCk7XG4gICAgICBjb25zdCB5ID0gdGhpcy5jZW50ZXJZICsgTWF0aC5zaW4oYSkgKiB0aGlzLnJhZGl1cyAqICh2YWwgLyAxMDApO1xuICAgICAgY29uc3QgbWV0ID0gIXRoaXMudGl0bGVEZW1vTW9kZSAmJiB0aGlzLnRhcmdldFZhbHVlc1trZXldID49IHRoaXMudGhyZXNob2xkVmFsdWVzW2tleV07XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgbWV0ID8gNS41IDogNC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gVFJBSVRfSU5GT1trZXldLmNvbG9yO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgaW50ZXJhY3RpdmUgYXhpcyBiYWRnZXMgJiBsYWJlbHNcbiAgICB0aGlzLmF4aXNIaXRib3hlcyA9IFtdO1xuICAgIGNvbnN0IGNvbXBhY3QgPSBtaW5EaW0gPCAzMjA7XG4gICAgY29uc3QgYmFkZ2VPZmZzZXQgPSBjb21wYWN0ID8gMzAgOiA0MDtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTsgaSsrKSB7XG4gICAgICBjb25zdCBrZXkgPSBPQ0VBTl9LRVlTW2ldO1xuICAgICAgY29uc3QgaW5mbyA9IFRSQUlUX0lORk9ba2V5XTtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLmF4aXNBbmdsZShpKTtcbiAgICAgIGNvbnN0IGJ4ID0gdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MoYSkgKiAodGhpcy5yYWRpdXMgKyBiYWRnZU9mZnNldCk7XG4gICAgICBjb25zdCBieSA9IHRoaXMuY2VudGVyWSArIE1hdGguc2luKGEpICogKHRoaXMucmFkaXVzICsgYmFkZ2VPZmZzZXQpO1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSB0aGlzLmFjdGl2ZVRyYWl0ID09PSBrZXkgfHwgdGhpcy5ob3ZlcmVkVHJhaXQgPT09IGtleTtcbiAgICAgIGNvbnN0IG1ldCA9XG4gICAgICAgICF0aGlzLnRpdGxlRGVtb01vZGUgJiZcbiAgICAgICAgdGhpcy50YXJnZXRWYWx1ZXNba2V5XSA+PSB0aGlzLnRocmVzaG9sZFZhbHVlc1trZXldICYmXG4gICAgICAgIHRoaXMudGFyZ2V0VmFsdWVzW2tleV0gPiAwO1xuXG4gICAgICBjb25zdCBiYWRnZVIgPSBjb21wYWN0ID8gMTUgOiAxODtcbiAgICAgIHRoaXMuYXhpc0hpdGJveGVzLnB1c2goeyBrZXksIHg6IGJ4LCB5OiBieSwgcjogYmFkZ2VSICsgMTIgfSk7XG5cbiAgICAgIC8vIEdsb3cgcmluZ1xuICAgICAgaWYgKGlzQWN0aXZlIHx8IG1ldCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoYngsIGJ5LCBiYWRnZVIgKyA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBtZXQgPyAncmdiYSg1MiwgMjExLCAxNTMsIDAuMiknIDogaW5mby5nbG93O1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBCYWRnZSBjaXJjbGVcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYngsIGJ5LCBiYWRnZVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdGl2ZSA/IGluZm8uY29sb3IgOiAncmdiYSgxNSwgMjMsIDQyLCAwLjkyKSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbWV0ID8gJyMzNGQzOTknIDogaW5mby5jb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc0FjdGl2ZSA/IDIuNSA6IDI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIExldHRlciBpbnNpZGUgYmFkZ2VcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdGl2ZSA/ICcjMGYxNzJhJyA6IGluZm8uY29sb3I7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTEgOiAxM31weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGluZm8ubGV0dGVyLCBieCwgYnkgKyAwLjUpO1xuXG4gICAgICAvLyBUcmFpdCBuYW1lICYgc2NvcmUgcmVhZG91dFxuICAgICAgY29uc3QgbGFiZWxZID0gYnkgKyAoTWF0aC5zaW4oYSkgPiAwLjM1ID8gYmFkZ2VSICsgMTMgOiAtKGJhZGdlUiArIDEyKSk7XG4gICAgICBjb25zdCBzY29yZVZhbCA9IE1hdGgucm91bmQodGhpcy50YXJnZXRWYWx1ZXNba2V5XSk7XG4gICAgICBjb25zdCB0aHJlc2hWYWwgPSB0aGlzLnRocmVzaG9sZFZhbHVlc1trZXldO1xuICAgICAgY29uc3QgbGFiZWxUZXh0ID0gdGhpcy50aXRsZURlbW9Nb2RlXG4gICAgICAgID8gaW5mby5zaG9ydE5hbWVcbiAgICAgICAgOiBgJHtpbmZvLnNob3J0TmFtZX0gJHtzY29yZVZhbH0vJHt0aHJlc2hWYWx9YDtcblxuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEwIDogMTJ9cHggXCJWYXJlbGFSb3VuZFwiLCBzYW5zLXNlcmlmYDtcbiAgICAgIGNvbnN0IHRleHRXaWR0aCA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbFRleHQpLndpZHRoO1xuICAgICAgY29uc3QgcGlsbFcgPSB0ZXh0V2lkdGggKyAxNDtcbiAgICAgIGNvbnN0IHBpbGxIID0gY29tcGFjdCA/IDE3IDogMjA7XG4gICAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWF4KFxuICAgICAgICBwaWxsVyAqIDAuNSArIDQsXG4gICAgICAgIE1hdGgubWluKHRoaXMud2lkdGggLSBwaWxsVyAqIDAuNSAtIDQsIGJ4KSxcbiAgICAgICk7XG4gICAgICBjb25zdCBjbGFtcGVkWSA9IE1hdGgubWF4KFxuICAgICAgICBwaWxsSCAqIDAuNSArIDQsXG4gICAgICAgIE1hdGgubWluKHRoaXMuaGVpZ2h0IC0gcGlsbEggKiAwLjUgLSA0LCBsYWJlbFkpLFxuICAgICAgKTtcblxuICAgICAgdGhpcy5yb3VuZFJlY3QoXG4gICAgICAgIGN0eCxcbiAgICAgICAgY2xhbXBlZFggLSBwaWxsVyAqIDAuNSxcbiAgICAgICAgY2xhbXBlZFkgLSBwaWxsSCAqIDAuNSxcbiAgICAgICAgcGlsbFcsXG4gICAgICAgIHBpbGxILFxuICAgICAgICA5LFxuICAgICAgKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBtZXRcbiAgICAgICAgPyAncmdiYSg2LCA3OCwgNTksIDAuOSknXG4gICAgICAgIDogJ3JnYmEoMTUsIDIzLCA0MiwgMC44OCknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IG1ldFxuICAgICAgICA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC44KSdcbiAgICAgICAgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjMyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IG1ldCA/ICcjYTdmM2QwJyA6ICcjZjFmNWY5JztcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbFRleHQsIGNsYW1wZWRYLCBjbGFtcGVkWSArIDAuNSk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUgKiAoMC41ICsgYWxwaGEgKiAwLjUpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb2x5Z29uKFxuICAgIHByb2ZpbGU6IE9jZWFuUHJvZmlsZSxcbiAgICBmaWxsU3R5bGU6IHN0cmluZyB8IENhbnZhc0dyYWRpZW50LFxuICAgIHN0cm9rZVN0eWxlOiBzdHJpbmcsXG4gICAgbGluZVdpZHRoOiBudW1iZXIsXG4gICAgZGFzaD86IG51bWJlcltdLFxuICAgIHNoYWRvd0NvbG9yPzogc3RyaW5nLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDU7IGkrKykge1xuICAgICAgY29uc3Qga2V5ID0gT0NFQU5fS0VZU1tpXTtcbiAgICAgIGNvbnN0IHZhbCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgcHJvZmlsZVtrZXldKSkgLyAxMDA7XG4gICAgICBjb25zdCBhID0gdGhpcy5heGlzQW5nbGUoaSk7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MoYSkgKiB0aGlzLnJhZGl1cyAqIHZhbDtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmNlbnRlclkgKyBNYXRoLnNpbihhKSAqIHRoaXMucmFkaXVzICogdmFsO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZmlsbFN0eWxlO1xuICAgIGN0eC5maWxsKCk7XG4gICAgaWYgKGRhc2gpIGN0eC5zZXRMaW5lRGFzaChkYXNoKTtcbiAgICBpZiAoc2hhZG93Q29sb3IpIHtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHNoYWRvd0NvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICB9XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3Ryb2tlU3R5bGU7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGxpbmVXaWR0aDtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXhpc0FuZ2xlKGluZGV4OiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiAtTWF0aC5QSSAvIDIgKyAoaW5kZXggKiBNYXRoLlBJICogMikgLyA1O1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGV4VG9SZ2JhKGhleDogc3RyaW5nLCBhbHBoYTogbnVtYmVyKTogc3RyaW5nIHtcbiAgICBjb25zdCBjbGVhbiA9IGhleC5yZXBsYWNlKCcjJywgJycpO1xuICAgIGlmIChjbGVhbi5sZW5ndGggIT09IDYpIHJldHVybiBgcmdiYSg1NiwgMTg5LCAyNDgsICR7YWxwaGF9KWA7XG4gICAgY29uc3QgciA9IHBhcnNlSW50KGNsZWFuLnNsaWNlKDAsIDIpLCAxNik7XG4gICAgY29uc3QgZyA9IHBhcnNlSW50KGNsZWFuLnNsaWNlKDIsIDQpLCAxNik7XG4gICAgY29uc3QgYiA9IHBhcnNlSW50KGNsZWFuLnNsaWNlKDQsIDYpLCAxNik7XG4gICAgcmV0dXJuIGByZ2JhKCR7cn0sICR7Z30sICR7Yn0sICR7YWxwaGF9KWA7XG4gIH1cblxuICBwcml2YXRlIGhpdFRlc3QoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBPY2VhbktleSB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGZvciAoY29uc3QgaGIgb2YgdGhpcy5heGlzSGl0Ym94ZXMpIHtcbiAgICAgIGNvbnN0IGR4ID0geCAtIGhiLng7XG4gICAgICBjb25zdCBkeSA9IHkgLSBoYi55O1xuICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDw9IGhiLnIgKiBoYi5yKSB7XG4gICAgICAgIHJldHVybiBoYi5rZXk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyTW92ZShlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCBoaXQgPSB0aGlzLmhpdFRlc3QoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIHRoaXMuaG92ZXJlZFRyYWl0ID0gaGl0O1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IGhpdCA/ICdwb2ludGVyJyA6ICdkZWZhdWx0JztcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24oZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgY29uc3QgaGl0ID0gdGhpcy5oaXRUZXN0KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICBpZiAoaGl0KSB7XG4gICAgICB0aGlzLm9uVHJhaXRTZWxlY3QoaGl0KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBsb2FkU3RhdGUsXG4gIHJlZ2lzdGVyQXV0b1NhdmUsXG4gIHNhdmVTdGF0ZSxcbn0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIENBTkRJREFURVMsXG4gIENPTkNFUFRfRVhQTEFJTkVSUyxcbiAgRlJJQ1RJT05fRVZFTlRTLFxuICBPQ0VBTl9LRVlTLFxuICBQUk9KRUNUUyxcbiAgUk9MRVMsXG4gIFRSQUlUX0lORk8sXG4gIFRVVE9SSUFMX1NURVBTLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgUmFkYXJSZW5kZXJlciB9IGZyb20gJy4vcmFkYXInO1xuaW1wb3J0IHtcbiAgQWN0aXZlRnJpY3Rpb24sXG4gIENhbmRpZGF0ZSxcbiAgRnJpY3Rpb25FdmVudCxcbiAgR2FtZUhhbmRsZSxcbiAgTWVkaWF0aW9uQ2hvaWNlLFxuICBPY2VhbktleSxcbiAgT2NlYW5Qcm9maWxlLFxuICBQcm9qZWN0U2NlbmFyaW8sXG4gIFJvbGVJZCxcbiAgU2F2ZURhdGEsXG4gIFNjcmVlbk1vZGUsXG4gIFNxdWFkU2xvdCxcbiAgU3luZXJneUFuYWx5c2lzLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnb2NlYW5fc3F1YWRfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkUHJvamVjdEluZGV4OiAwLFxuICBjb21wbGV0ZWRTdGFyczoge30sXG4gIGJlc3RTY29yZTogMCxcbiAgc2VlbkV4cGxhaW5lcnM6IFtdLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG59O1xuXG5leHBvcnQgY2xhc3MgT2NlYW5TcXVhZEdhbWUge1xuICBwcml2YXRlIHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuICBwcml2YXRlIHJhZGFyOiBSYWRhclJlbmRlcmVyO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG5cbiAgcHJpdmF0ZSBtb2RlOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgcHJvamVjdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzbG90czogU3F1YWRTbG90W10gPSBbXTtcbiAgcHJpdmF0ZSBwcmV2aW91c01ldEtleXMgPSBuZXcgU2V0PE9jZWFuS2V5PigpO1xuXG4gIC8vIFR1dG9yaWFsIHN0YXRlXG4gIHByaXZhdGUgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIGV4cGxhaW5lclF1ZXVlOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZUV4cGxhaW5lcklkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAvLyBSdW5uZXIgc3RhdGVcbiAgcHJpdmF0ZSBxdWFsaXR5ID0gNTA7XG4gIHByaXZhdGUgbW9yYWxlID0gODA7XG4gIHByaXZhdGUgbWlsZXN0b25lSW5kZXggPSAwO1xuICBwcml2YXRlIG1pbGVzdG9uZVByb2dyZXNzID0gMDsgLy8gMC4uMSB3aXRoaW4gY3VycmVudCBtaWxlc3RvbmVcbiAgcHJpdmF0ZSBmcmljdGlvblRyaWdnZXJzOiBudW1iZXJbXSA9IFtdO1xuICBwcml2YXRlIHVzZWRGcmljdGlvbklkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGFjdGl2ZUZyaWN0aW9uOiBBY3RpdmVGcmljdGlvbiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNoZWNraW5DaGFyZ2VzID0gMDtcbiAgcHJpdmF0ZSBjaGVja2luQ29vbGRvd24gPSAwO1xuXG4gIC8vIERyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnZ2luZ0NhbmRpZGF0ZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG5cbiAgLy8gTG9vcCBzdGF0ZVxuICBwcml2YXRlIHJhZklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGVsID0ge1xuICAgIHRvcEh1ZDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSEsXG4gICAgcHJvamVjdFRhYnM6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9qZWN0LXRhYnMnKSEsXG4gICAgaHVkU2NvcmU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSEsXG4gICAgYnRuR3VpZGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5NdXRlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBwcm9qZWN0QnJpZWY6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9qZWN0LWJyaWVmJykhLFxuICAgIGJyaWVmQ2F0ZWdvcnk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmllZi1jYXRlZ29yeScpISxcbiAgICBicmllZlRpdGxlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtdGl0bGUnKSEsXG4gICAgYnJpZWZEZXNjOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtZGVzYycpISxcbiAgICBzeW5lcmd5QmFkZ2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzeW5lcmd5LWJhZGdlJykhLFxuICAgIHJhZGFyU3RhZ2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyYWRhci1zdGFnZScpISxcbiAgICByYWRhckNhbnZhczogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhZGFyLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50LFxuICAgIHRyYWl0VG9vbHRpcDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyYWl0LXRvb2x0aXAnKSEsXG4gICAgdG9vbHRpcExldHRlcjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2x0aXAtbGV0dGVyJykhLFxuICAgIHRvb2x0aXBOYW1lOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbHRpcC1uYW1lJykhLFxuICAgIHRvb2x0aXBEZWY6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sdGlwLWRlZicpISxcbiAgICB0b29sdGlwSGlnaDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2x0aXAtaGlnaCcpISxcbiAgICB0b29sdGlwTG93OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbHRpcC1sb3cnKSEsXG4gICAgdG9vbHRpcFRpcDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2x0aXAtdGlwJykhLFxuICAgIHRvb2x0aXBDbG9zZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2x0aXAtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBzbG90c0JhcjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nsb3RzLWJhcicpISxcbiAgICBzbG90c0dyaWQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbG90cy1ncmlkJykhLFxuICAgIHN5bmVyZ3lOb3RlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3luZXJneS1ub3RlJykhLFxuICAgIGJ0bkNsZWFyU3F1YWQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXItc3F1YWQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5MYXVuY2g6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGF1bmNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgcm9zdGVyUGFuZWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb3N0ZXItcGFuZWwnKSEsXG4gICAgcm9zdGVyQ291bnQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb3N0ZXItY291bnQnKSEsXG4gICAgcm9zdGVySGludDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jvc3Rlci1oaW50JykhLFxuICAgIGNhbmRpZGF0ZUxpc3Q6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYW5kaWRhdGUtbGlzdCcpISxcbiAgICBydW5uZXJQYW5lbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3J1bm5lci1wYW5lbCcpISxcbiAgICBtZXRyaWNRdWFsaXR5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0cmljLXF1YWxpdHknKSEsXG4gICAgbWV0cmljTW9yYWxlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0cmljLW1vcmFsZScpISxcbiAgICBiYXJRdWFsaXR5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXF1YWxpdHknKSEsXG4gICAgYmFyTW9yYWxlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLW1vcmFsZScpISxcbiAgICBtaWxlc3RvbmVUcmFjazogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pbGVzdG9uZS10cmFjaycpISxcbiAgICBydW5uZXJMb2c6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydW5uZXItbG9nJykhLFxuICAgIGJ0bkNoZWNraW46IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2hlY2tpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIHR1dG9yaWFsQmFubmVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhLFxuICAgIHR1dG9yaWFsVGl0bGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC10aXRsZScpISxcbiAgICB0dXRvcmlhbEJvZHk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1ib2R5JykhLFxuICAgIHR1dG9yaWFsSGludDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWhpbnQnKSEsXG4gICAgYnRuVHV0b3JpYWxTa2lwOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsLXNraXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5UdXRvcmlhbE5leHQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0b3JpYWwtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIHRpdGxlT3ZlcmxheTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSEsXG4gICAgYnRuU3RhcnQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5UaXRsZU11dGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGV4cGxhaW5lck1vZGFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhwbGFpbmVyLW1vZGFsJykhLFxuICAgIGV4cGxhaW5lckJhZGdlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhwbGFpbmVyLWJhZGdlJykhLFxuICAgIGV4cGxhaW5lclRpdGxlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhwbGFpbmVyLXRpdGxlJykhLFxuICAgIGV4cGxhaW5lckJvZHk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHBsYWluZXItYm9keScpISxcbiAgICBleHBsYWluZXJSZWFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhwbGFpbmVyLXJlYWwnKSEsXG4gICAgYnRuRXhwbGFpbmVyT2s6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZXhwbGFpbmVyLW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgbWVkaWF0aW9uTW9kYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWRpYXRpb24tbW9kYWwnKSEsXG4gICAgbWVkQ2F0ZWdvcnk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWQtY2F0ZWdvcnknKSEsXG4gICAgbWVkVGl0bGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWQtdGl0bGUnKSEsXG4gICAgbWVkUGFpcjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lZC1wYWlyJykhLFxuICAgIG1lZFN0b3J5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVkLXN0b3J5JykhLFxuICAgIG1lZENob2ljZXM6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWQtY2hvaWNlcycpISxcbiAgICBtZWRGZWVkYmFjazogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lZC1mZWVkYmFjaycpISxcbiAgICBtZWRGZWVkYmFja0hlYWQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWQtZmVlZGJhY2staGVhZCcpISxcbiAgICBtZWRGZWVkYmFja1RleHQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWQtZmVlZGJhY2stdGV4dCcpISxcbiAgICBidG5NZWRDb250aW51ZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tZWQtY29udGludWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBkZWJyaWVmTW9kYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWJyaWVmLW1vZGFsJykhLFxuICAgIGRlYnJpZWZUaXRsZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtdGl0bGUnKSEsXG4gICAgZGVicmllZlN0YXJzOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVicmllZi1zdGFycycpISxcbiAgICBkZWJyaWVmUXVhbGl0eTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtcXVhbGl0eScpISxcbiAgICBkZWJyaWVmTW9yYWxlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVicmllZi1tb3JhbGUnKSEsXG4gICAgZGVicmllZlBvaW50czogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtcG9pbnRzJykhLFxuICAgIGRlYnJpZWZVbmxvY2s6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWJyaWVmLXVubG9jaycpISxcbiAgICBkZWJyaWVmVGFrZWF3YXk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWJyaWVmLXRha2Vhd2F5JykhLFxuICAgIGJ0bkRlYnJpZWZSZXBsYXk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZGVicmllZi1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5EZWJyaWVmTmV4dDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kZWJyaWVmLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBndWlkZU1vZGFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUtbW9kYWwnKSEsXG4gICAgZ3VpZGVMaXN0OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUtbGlzdCcpISxcbiAgICBidG5HdWlkZUNsb3NlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgYnRuR3VpZGVPazogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ndWlkZS1vaycpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGRyYWdHaG9zdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYWctZ2hvc3QnKSEsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5yYWRhciA9IG5ldyBSYWRhclJlbmRlcmVyKHRoaXMuZWwucmFkYXJDYW52YXMsIChrZXkpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1RyYWl0VG9vbHRpcChrZXkpO1xuICAgIH0pO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucG9wdWxhdGVHdWlkZU1vZGFsKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWxzKCk7XG4gICAgdGhpcy51cGRhdGVDb250cm9sQ29weSgpO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLnJhZGFyLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG5cbiAgICAvLyBIeWRyYXRlIHNhdmVkIHN0YXRlIHNhZmVseVxuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAgICAgLi4ucmF3LFxuICAgICAgICAgIHVubG9ja2VkUHJvamVjdEluZGV4OiBOdW1iZXIuaXNGaW5pdGUocmF3LnVubG9ja2VkUHJvamVjdEluZGV4KVxuICAgICAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihQUk9KRUNUUy5sZW5ndGggLSAxLCByYXcudW5sb2NrZWRQcm9qZWN0SW5kZXghKSlcbiAgICAgICAgICAgIDogMCxcbiAgICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNjb3JlKSA/IHJhdy5iZXN0U2NvcmUhIDogMCxcbiAgICAgICAgICBjb21wbGV0ZWRTdGFyczpcbiAgICAgICAgICAgIHJhdy5jb21wbGV0ZWRTdGFycyAmJiB0eXBlb2YgcmF3LmNvbXBsZXRlZFN0YXJzID09PSAnb2JqZWN0J1xuICAgICAgICAgICAgICA/IHsgLi4ucmF3LmNvbXBsZXRlZFN0YXJzIH1cbiAgICAgICAgICAgICAgOiB7fSxcbiAgICAgICAgICBzZWVuRXhwbGFpbmVyczogQXJyYXkuaXNBcnJheShyYXcuc2VlbkV4cGxhaW5lcnMpXG4gICAgICAgICAgICA/IFsuLi5yYXcuc2VlbkV4cGxhaW5lcnNdXG4gICAgICAgICAgICA6IFtdLFxuICAgICAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdy50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICB9XG5cbiAgICB0aGlzLnNjb3JlID0gdGhpcy5zYXZlLmJlc3RTY29yZTtcbiAgICB0aGlzLmVsLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIFtTQVZFX0tFWV06IHtcbiAgICAgICAgICAuLi50aGlzLnNhdmUsXG4gICAgICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmUuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgfSxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICAgICk7XG5cbiAgICB0aGlzLmV4cG9zZVdpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnJhZklkICE9PSBudWxsKSBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUpO1xuICAgIHRoaXMucmFkYXIuZGlzcG9zZSgpO1xuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZT8uKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICB0aGlzLnJhZGFyLnJlc2l6ZSgpO1xuICB9O1xuXG4gIHByaXZhdGUgdXBkYXRlQ29udHJvbENvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLmVsLnJvc3RlckhpbnQudGV4dENvbnRlbnQgPSBpc1RvdWNoXG4gICAgICA/ICdUYXAgYSBjYXJkIG9yIGRyYWcgdG8gYSBzbG90J1xuICAgICAgOiAnRHJhZyBvbnRvIGEgc2xvdCBvciBjbGljayB0byBhc3NpZ24nO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuZWwuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZW50ZXJHYW1lKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCB0b2dnbGVNdXRlID0gKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVscygpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgIH07XG4gICAgdGhpcy5lbC5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdG9nZ2xlTXV0ZSk7XG4gICAgdGhpcy5lbC5idG5UaXRsZU11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0b2dnbGVNdXRlKTtcblxuICAgIHRoaXMuZWwudG9vbHRpcENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5oaWRlVHJhaXRUb29sdGlwKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0bkNsZWFyU3F1YWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3JlbW92ZScpO1xuICAgICAgdGhpcy5jbGVhclNxdWFkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0bkxhdW5jaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnc3luZXJneScsIDUpO1xuICAgICAgdGhpcy5sYXVuY2hQcm9qZWN0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0bkNoZWNraW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnRyaWdnZXJUZWFtQ2hlY2tpbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbC5idG5UdXRvcmlhbFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0blR1dG9yaWFsTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0bkV4cGxhaW5lck9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5jbG9zZUV4cGxhaW5lcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbC5idG5NZWRDb250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VNZWRpYXRpb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWwuYnRuRGVicmllZlJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWwuZGVicmllZk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5sb2FkUHJvamVjdCh0aGlzLnByb2plY3RJbmRleCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0bkRlYnJpZWZOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbC5kZWJyaWVmTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBuZXh0SWR4ID0gKHRoaXMucHJvamVjdEluZGV4ICsgMSkgJSBQUk9KRUNUUy5sZW5ndGg7XG4gICAgICB0aGlzLmxvYWRQcm9qZWN0KG5leHRJZHgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbC5idG5HdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWwuZ3VpZGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGNsb3NlR3VpZGUgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmVsLmd1aWRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfTtcbiAgICB0aGlzLmVsLmJ0bkd1aWRlQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjbG9zZUd1aWRlKTtcbiAgICB0aGlzLmVsLmJ0bkd1aWRlT2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjbG9zZUd1aWRlKTtcblxuICAgIC8vIEdsb2JhbCBwb2ludGVyIGhhbmRsZXJzIGZvciBjYXJkIGRyYWctYW5kLWRyb3BcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLmhhbmRsZURyYWdNb3ZlKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVEcmFnRW5kKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHRoaXMuaGFuZGxlRHJhZ0VuZCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbHMoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmVsLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcgTXV0ZWQnIDogJ1x1RDgzRFx1REQwQSBTb3VuZCc7XG4gICAgdGhpcy5lbC5idG5UaXRsZU11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcgQXVkaW8gT2ZmJyA6ICdcdUQ4M0RcdUREMEEgQXVkaW8gT24nO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnRlckdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5lbC50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmtzcGFjZScpPy5jbGFzc0xpc3QucmVtb3ZlKCd0aXRsZS1tb2RlJyk7XG4gICAgdGhpcy5lbC50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbC5wcm9qZWN0QnJpZWYuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5yYWRhci5zZXRUaXRsZURlbW9Nb2RlKGZhbHNlKTtcbiAgICB0aGlzLmxvYWRQcm9qZWN0KDApO1xuICAgIC8vIEVuc3VyZSBjYW52YXMgcmVzaXplcyBhZnRlciBsYXlvdXQgcmV2ZWFsXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMucmFkYXIucmVzaXplKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBjdXJyZW50UHJvamVjdCgpOiBQcm9qZWN0U2NlbmFyaW8ge1xuICAgIHJldHVybiBQUk9KRUNUU1t0aGlzLnByb2plY3RJbmRleF07XG4gIH1cblxuICBwcml2YXRlIGlzUm9sZXNVbmxvY2tlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5wcm9qZWN0SW5kZXggPj0gMSB8fCB0aGlzLnNhdmUudW5sb2NrZWRQcm9qZWN0SW5kZXggPj0gMTtcbiAgfVxuXG4gIHByaXZhdGUgaXNDaGVja2luVW5sb2NrZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMucHJvamVjdEluZGV4ID49IDIgfHwgdGhpcy5zYXZlLnVubG9ja2VkUHJvamVjdEluZGV4ID49IDI7XG4gIH1cblxuICBwcml2YXRlIGlzUGxheWJvb2tVbmxvY2tlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5wcm9qZWN0SW5kZXggPj0gMyB8fCB0aGlzLnNhdmUudW5sb2NrZWRQcm9qZWN0SW5kZXggPj0gMztcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFByb2plY3QoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHJvamVjdEluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oUFJPSkVDVFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICBjb25zdCBwcm9qID0gdGhpcy5jdXJyZW50UHJvamVjdCgpO1xuICAgIHRoaXMubW9kZSA9ICdidWlsZCc7XG4gICAgdGhpcy5hY3RpdmVGcmljdGlvbiA9IG51bGw7XG4gICAgdGhpcy5wcmV2aW91c01ldEtleXMuY2xlYXIoKTtcbiAgICB0aGlzLnNsb3RzID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogcHJvai5zbG90Q291bnQgfSwgKCkgPT4gKHtcbiAgICAgIGNhbmRpZGF0ZUlkOiBudWxsLFxuICAgICAgcm9sZTogJ25vbmUnLFxuICAgIH0pKTtcblxuICAgIHRoaXMuZWwuc2xvdHNCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbC5yb3N0ZXJQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd29ya3NwYWNlJyk/LmNsYXNzTGlzdC5yZW1vdmUoJ3RpdGxlLW1vZGUnKTtcbiAgICB0aGlzLmVsLnJ1bm5lclBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWwubWVkaWF0aW9uTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbC5kZWJyaWVmTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5oaWRlVHJhaXRUb29sdGlwKCk7XG5cbiAgICB0aGlzLmVsLmJyaWVmQ2F0ZWdvcnkudGV4dENvbnRlbnQgPSBwcm9qLmNhdGVnb3J5O1xuICAgIHRoaXMuZWwuYnJpZWZUaXRsZS50ZXh0Q29udGVudCA9IHByb2oudGl0bGU7XG4gICAgdGhpcy5lbC5icmllZkRlc2MudGV4dENvbnRlbnQgPSBwcm9qLmRlc2NyaXB0aW9uO1xuXG4gICAgdGhpcy5yYWRhci5zZXRUaHJlc2hvbGRzKHByb2oudGFyZ2V0cyk7XG4gICAgdGhpcy5yYWRhci5zZXRQcmV2aWV3UHJvZmlsZShudWxsKTtcblxuICAgIHRoaXMucmVuZGVyUHJvamVjdFRhYnMoKTtcbiAgICB0aGlzLnJlbmRlclNsb3RzKCk7XG4gICAgdGhpcy5yZW5kZXJDYW5kaWRhdGVzKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTeW5lcmd5KGZhbHNlKTtcblxuICAgIC8vIFN0YXJ0IGludGVyYWN0aXZlIHR1dG9yaWFsIG9uIFByb2plY3QgMSBpZiBub3QgeWV0IGNvbXBsZXRlZFxuICAgIGlmICh0aGlzLnByb2plY3RJbmRleCA9PT0gMCAmJiAhdGhpcy5zYXZlLnR1dG9yaWFsQ29tcGxldGVkKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5jbGVhclR1dG9yaWFsSGlnaGxpZ2h0KCk7XG4gICAgICB0aGlzLmVsLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIEF1dG8tZXhwbGFpbiBuZXdseSB1bmxvY2tlZCByZWFsLXdvcmxkIHdvcmtmbG93IHRvb2xzXG4gICAgaWYgKHByb2oudW5sb2Nrc1Rvb2wpIHtcbiAgICAgIHRoaXMucXVldWVFeHBsYWluZXIocHJvai51bmxvY2tzVG9vbCk7XG4gICAgfVxuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMucmFkYXIucmVzaXplKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQcm9qZWN0VGFicygpOiB2b2lkIHtcbiAgICB0aGlzLmVsLnByb2plY3RUYWJzLmlubmVySFRNTCA9ICcnO1xuICAgIFBST0pFQ1RTLmZvckVhY2goKHByb2osIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBwcm9qZWN0LXRhYiR7aWR4ID09PSB0aGlzLnByb2plY3RJbmRleCA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGlkeCA8PSB0aGlzLnNhdmUudW5sb2NrZWRQcm9qZWN0SW5kZXg7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhdW5sb2NrZWQgfHwgdGhpcy5tb2RlID09PSAncnVubmluZyc7XG4gICAgICBjb25zdCBzdGFycyA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRTdGFyc1twcm9qLmlkXSB8fCAwO1xuICAgICAgY29uc3Qgc3RhclN0ciA9IHN0YXJzID4gMCA/IGAgJHsnXHUyNjA1Jy5yZXBlYXQoc3RhcnMpfWAgOiAnJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHVubG9ja2VkID8gYCR7aWR4ICsgMX0uICR7cHJvai50aXRsZS5zcGxpdCgnICcpWzBdfSR7c3RhclN0cn1gIDogYFx1RDgzRFx1REQxMiAke2lkeCArIDF9YDtcbiAgICAgIGJ0bi50aXRsZSA9IHVubG9ja2VkID8gcHJvai50aXRsZSA6ICdDb21wbGV0ZSBwcmV2aW91cyBwcm9qZWN0IHRvIHVubG9jayc7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChpZHggIT09IHRoaXMucHJvamVjdEluZGV4ICYmIHRoaXMubW9kZSAhPT0gJ3J1bm5pbmcnKSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgICAgIHRoaXMubG9hZFByb2plY3QoaWR4KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLmVsLnByb2plY3RUYWJzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGdldENhbmRpZGF0ZShpZDogc3RyaW5nIHwgbnVsbCk6IENhbmRpZGF0ZSB8IHVuZGVmaW5lZCB7XG4gICAgcmV0dXJuIGlkID8gQ0FORElEQVRFUy5maW5kKChjKSA9PiBjLmlkID09PSBpZCkgOiB1bmRlZmluZWQ7XG4gIH1cblxuICBwcml2YXRlIGlzQ2FuZGlkYXRlU2xvdHRlZChpZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuc2xvdHMuc29tZSgocykgPT4gcy5jYW5kaWRhdGVJZCA9PT0gaWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3NpZ25DYW5kaWRhdGVUb1Nsb3QoY2FuZGlkYXRlSWQ6IHN0cmluZywgcHJlZmVycmVkU2xvdEluZGV4PzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubW9kZSAhPT0gJ2J1aWxkJykgcmV0dXJuO1xuICAgIGNvbnN0IGV4aXN0aW5nSW5kZXggPSB0aGlzLnNsb3RzLmZpbmRJbmRleCgocykgPT4gcy5jYW5kaWRhdGVJZCA9PT0gY2FuZGlkYXRlSWQpO1xuXG4gICAgaWYgKHByZWZlcnJlZFNsb3RJbmRleCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBpZiAoZXhpc3RpbmdJbmRleCA9PT0gcHJlZmVycmVkU2xvdEluZGV4KSByZXR1cm47XG4gICAgICBpZiAoZXhpc3RpbmdJbmRleCA+PSAwKSB7XG4gICAgICAgIC8vIFN3YXAgc2xvdHNcbiAgICAgICAgY29uc3QgdGVtcCA9IHRoaXMuc2xvdHNbcHJlZmVycmVkU2xvdEluZGV4XS5jYW5kaWRhdGVJZDtcbiAgICAgICAgdGhpcy5zbG90c1twcmVmZXJyZWRTbG90SW5kZXhdLmNhbmRpZGF0ZUlkID0gY2FuZGlkYXRlSWQ7XG4gICAgICAgIHRoaXMuc2xvdHNbZXhpc3RpbmdJbmRleF0uY2FuZGlkYXRlSWQgPSB0ZW1wO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zbG90c1twcmVmZXJyZWRTbG90SW5kZXhdLmNhbmRpZGF0ZUlkID0gY2FuZGlkYXRlSWQ7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChleGlzdGluZ0luZGV4ID49IDApIHtcbiAgICAgICAgLy8gQ2xpY2tpbmcgYW4gYWxyZWFkeSBhc3NpZ25lZCBjYW5kaWRhdGUgcmVtb3ZlcyB0aGVtXG4gICAgICAgIHRoaXMuc2xvdHNbZXhpc3RpbmdJbmRleF0uY2FuZGlkYXRlSWQgPSBudWxsO1xuICAgICAgICB0aGlzLnNsb3RzW2V4aXN0aW5nSW5kZXhdLnJvbGUgPSAnbm9uZSc7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgncmVtb3ZlJyk7XG4gICAgICAgIHRoaXMucmFkYXIuc2V0UHJldmlld1Byb2ZpbGUobnVsbCk7XG4gICAgICAgIHRoaXMucmVuZGVyU2xvdHMoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJDYW5kaWRhdGVzKCk7XG4gICAgICAgIHRoaXMucmVjb21wdXRlU3luZXJneSh0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3QgZW1wdHlJZHggPSB0aGlzLnNsb3RzLmZpbmRJbmRleCgocykgPT4gcy5jYW5kaWRhdGVJZCA9PT0gbnVsbCk7XG4gICAgICBpZiAoZW1wdHlJZHggPT09IC0xKSB7XG4gICAgICAgIC8vIFJlcGxhY2UgbGFzdCBzbG90IGlmIGZ1bGxcbiAgICAgICAgdGhpcy5zbG90c1t0aGlzLnNsb3RzLmxlbmd0aCAtIDFdLmNhbmRpZGF0ZUlkID0gY2FuZGlkYXRlSWQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNsb3RzW2VtcHR5SWR4XS5jYW5kaWRhdGVJZCA9IGNhbmRpZGF0ZUlkO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc291bmQucGxheSgnZHJvcCcpO1xuICAgIHRoaXMucmFkYXIuc2V0UHJldmlld1Byb2ZpbGUobnVsbCk7XG4gICAgdGhpcy5yZW5kZXJTbG90cygpO1xuICAgIHRoaXMucmVuZGVyQ2FuZGlkYXRlcygpO1xuICAgIHRoaXMucmVjb21wdXRlU3luZXJneSh0cnVlKTtcbiAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclNxdWFkKCk6IHZvaWQge1xuICAgIHRoaXMuc2xvdHMuZm9yRWFjaCgocykgPT4ge1xuICAgICAgcy5jYW5kaWRhdGVJZCA9IG51bGw7XG4gICAgICBzLnJvbGUgPSAnbm9uZSc7XG4gICAgfSk7XG4gICAgdGhpcy5wcmV2aW91c01ldEtleXMuY2xlYXIoKTtcbiAgICB0aGlzLnJlbmRlclNsb3RzKCk7XG4gICAgdGhpcy5yZW5kZXJDYW5kaWRhdGVzKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTeW5lcmd5KGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVN5bmVyZ3koKTogU3luZXJneUFuYWx5c2lzIHtcbiAgICBjb25zdCBwcm9qID0gdGhpcy5jdXJyZW50UHJvamVjdCgpO1xuICAgIGNvbnN0IG1lbWJlcnMgPSB0aGlzLnNsb3RzXG4gICAgICAubWFwKChzKSA9PiAoeyBjYW5kOiB0aGlzLmdldENhbmRpZGF0ZShzLmNhbmRpZGF0ZUlkKSwgcm9sZTogcy5yb2xlIH0pKVxuICAgICAgLmZpbHRlcigobSk6IG0gaXMgeyBjYW5kOiBDYW5kaWRhdGU7IHJvbGU6IFJvbGVJZCB9ID0+IEJvb2xlYW4obS5jYW5kKSk7XG5cbiAgICBjb25zdCBjb21iaW5lZDogT2NlYW5Qcm9maWxlID0geyBPOiAwLCBDOiAwLCBFOiAwLCBBOiAwLCBTOiAwIH07XG4gICAgY29uc3Qgbm90ZXM6IHN0cmluZ1tdID0gW107XG4gICAgbGV0IGJsaW5kU3BvdENvdmVyZWQgPSBmYWxzZTtcblxuICAgIGlmIChtZW1iZXJzLmxlbmd0aCA+IDApIHtcbiAgICAgIGZvciAoY29uc3Qga2V5IG9mIE9DRUFOX0tFWVMpIHtcbiAgICAgICAgY29uc3QgdmFscyA9IG1lbWJlcnMubWFwKChtKSA9PiBtLmNhbmQudHJhaXRzW2tleV0pO1xuICAgICAgICBjb25zdCBhdmcgPSB2YWxzLnJlZHVjZSgoYWNjLCB2KSA9PiBhY2MgKyB2LCAwKSAvIHZhbHMubGVuZ3RoO1xuICAgICAgICBjb25zdCBtYXhWYWwgPSBNYXRoLm1heCguLi52YWxzKTtcbiAgICAgICAgY29uc3QgbWluVmFsID0gTWF0aC5taW4oLi4udmFscyk7XG5cbiAgICAgICAgbGV0IGJvbnVzID0gMDtcbiAgICAgICAgLy8gQ29tcGxlbWVudGFyaXR5IGJvbnVzOiBhIGhpZ2ggcGVhayBjb3ZlcnMgYSB0ZWFtbWF0ZSdzIGJsaW5kIHNwb3QhXG4gICAgICAgIGlmIChtZW1iZXJzLmxlbmd0aCA+PSAyICYmIG1heFZhbCA+PSA3NiAmJiBtaW5WYWwgPD0gNTUpIHtcbiAgICAgICAgICBib251cyArPSA2O1xuICAgICAgICAgIGJsaW5kU3BvdENvdmVyZWQgPSB0cnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUm9sZSBBc3NpZ25tZW50IGJvbnVzZXNcbiAgICAgICAgaWYgKHRoaXMuaXNSb2xlc1VubG9ja2VkKCkpIHtcbiAgICAgICAgICBmb3IgKGNvbnN0IG0gb2YgbWVtYmVycykge1xuICAgICAgICAgICAgY29uc3Qgcm9sZURlZiA9IFJPTEVTLmZpbmQoKHIpID0+IHIuaWQgPT09IG0ucm9sZSk7XG4gICAgICAgICAgICBpZiAocm9sZURlZiAmJiByb2xlRGVmLmJvb3N0VHJhaXQgPT09IGtleSkge1xuICAgICAgICAgICAgICBib251cyArPSA1O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKG0ucm9sZSA9PT0gJ21lZGlhdG9yJyAmJiBrZXkgPT09ICdTJykge1xuICAgICAgICAgICAgICBib251cyArPSAzO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbWJpbmVkW2tleV0gPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoYXZnICsgYm9udXMpKTtcbiAgICAgIH1cblxuICAgICAgaWYgKGJsaW5kU3BvdENvdmVyZWQpIHtcbiAgICAgICAgbm90ZXMucHVzaCgnQ29tcGxlbWVudGFyeSBTeW5lcmd5ISBIaWdoIHBlYWtzIGFyZSBjb3ZlcmluZyBibGluZCBzcG90cyAoKzYpLicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGxldCBtZXRDb3VudCA9IDA7XG4gICAgZm9yIChjb25zdCBrZXkgb2YgT0NFQU5fS0VZUykge1xuICAgICAgaWYgKGNvbWJpbmVkW2tleV0gPj0gcHJvai50YXJnZXRzW2tleV0pIG1ldENvdW50Kys7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGNvbWJpbmVkLFxuICAgICAgbWV0Q291bnQsXG4gICAgICB0b3RhbFRhcmdldHM6IDUsXG4gICAgICBhbGxNZXQ6IG1ldENvdW50ID09PSA1ICYmIG1lbWJlcnMubGVuZ3RoID09PSBwcm9qLnNsb3RDb3VudCxcbiAgICAgIHN5bmVyZ3lCb251czogYmxpbmRTcG90Q292ZXJlZCA/IDEwIDogMCxcbiAgICAgIGNvbXBsZW1lbnRhcnlOb3Rlczogbm90ZXMsXG4gICAgICBibGluZFNwb3RDb3ZlcmVkLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZVN5bmVyZ3kocGxheUVmZmVjdHM6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBwcm9qID0gdGhpcy5jdXJyZW50UHJvamVjdCgpO1xuICAgIGNvbnN0IGFuYWx5c2lzID0gdGhpcy5jb21wdXRlU3luZXJneSgpO1xuICAgIGNvbnN0IGZpbGxlZENvdW50ID0gdGhpcy5zbG90cy5maWx0ZXIoKHMpID0+IHMuY2FuZGlkYXRlSWQgIT09IG51bGwpLmxlbmd0aDtcblxuICAgIGNvbnN0IG92ZXJsYXlzID0gdGhpcy5zbG90c1xuICAgICAgLm1hcCgocykgPT4gdGhpcy5nZXRDYW5kaWRhdGUocy5jYW5kaWRhdGVJZCkpXG4gICAgICAuZmlsdGVyKChjKTogYyBpcyBDYW5kaWRhdGUgPT4gQm9vbGVhbihjKSlcbiAgICAgIC5tYXAoKGMpID0+ICh7IHByb2ZpbGU6IGMudHJhaXRzLCBjb2xvcjogYy5hY2NlbnRDb2xvciB9KSk7XG5cbiAgICB0aGlzLnJhZGFyLnNldFNxdWFkUHJvZmlsZShhbmFseXNpcy5jb21iaW5lZCwgb3ZlcmxheXMpO1xuXG4gICAgLy8gQ2hlY2sgbmV3bHkgbWV0IGF4ZXMgZm9yIHBhcnRpY2xlcyAmIGNoaW1lXG4gICAgbGV0IG5ld2x5TWV0ID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCBrZXkgb2YgT0NFQU5fS0VZUykge1xuICAgICAgY29uc3QgbWV0ID0gYW5hbHlzaXMuY29tYmluZWRba2V5XSA+PSBwcm9qLnRhcmdldHNba2V5XTtcbiAgICAgIGlmIChtZXQgJiYgIXRoaXMucHJldmlvdXNNZXRLZXlzLmhhcyhrZXkpKSB7XG4gICAgICAgIG5ld2x5TWV0ID0gdHJ1ZTtcbiAgICAgICAgaWYgKHBsYXlFZmZlY3RzKSB0aGlzLnJhZGFyLmJ1cnN0QXRUcmFpdChrZXkpO1xuICAgICAgfVxuICAgICAgaWYgKG1ldCkgdGhpcy5wcmV2aW91c01ldEtleXMuYWRkKGtleSk7XG4gICAgICBlbHNlIHRoaXMucHJldmlvdXNNZXRLZXlzLmRlbGV0ZShrZXkpO1xuICAgIH1cblxuICAgIGlmIChwbGF5RWZmZWN0cyAmJiBuZXdseU1ldCkge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdzeW5lcmd5JywgYW5hbHlzaXMubWV0Q291bnQpO1xuICAgIH1cblxuICAgIHRoaXMuZWwuc3luZXJneUJhZGdlLnRleHRDb250ZW50ID0gYCR7YW5hbHlzaXMubWV0Q291bnR9IC8gNSBUYXJnZXRzYDtcbiAgICB0aGlzLmVsLnN5bmVyZ3lCYWRnZS5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIGFuYWx5c2lzLmFsbE1ldCk7XG5cbiAgICBpZiAoZmlsbGVkQ291bnQgPCBwcm9qLnNsb3RDb3VudCkge1xuICAgICAgY29uc3QgbGVmdCA9IHByb2ouc2xvdENvdW50IC0gZmlsbGVkQ291bnQ7XG4gICAgICB0aGlzLmVsLnN5bmVyZ3lOb3RlLnRleHRDb250ZW50ID1cbiAgICAgICAgYW5hbHlzaXMuY29tcGxlbWVudGFyeU5vdGVzWzBdIHx8XG4gICAgICAgIGBBZGQgJHtsZWZ0fSBtb3JlIHRlYW1tYXRlJHtsZWZ0ID4gMSA/ICdzJyA6ICcnfSB0byBjb21wbGV0ZSB5b3VyIHNxdWFkLmA7XG4gICAgfSBlbHNlIGlmIChhbmFseXNpcy5hbGxNZXQpIHtcbiAgICAgIHRoaXMuZWwuc3luZXJneU5vdGUudGV4dENvbnRlbnQgPVxuICAgICAgICAnQWxsIDUgT0NFQU4gdGFyZ2V0cyBiYWxhbmNlZCEgWW91ciBzcXVhZCBpcyByZWFkeSB0byBsYXVuY2guJztcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbWlzc2luZyA9IE9DRUFOX0tFWVMuZmlsdGVyKFxuICAgICAgICAoaykgPT4gYW5hbHlzaXMuY29tYmluZWRba10gPCBwcm9qLnRhcmdldHNba10sXG4gICAgICApLm1hcCgoaykgPT4gVFJBSVRfSU5GT1trXS5zaG9ydE5hbWUpO1xuICAgICAgdGhpcy5lbC5zeW5lcmd5Tm90ZS50ZXh0Q29udGVudCA9IGBCb29zdCBuZWVkZWQ6ICR7bWlzc2luZy5qb2luKCcsICcpfSR7XG4gICAgICAgIHRoaXMuaXNSb2xlc1VubG9ja2VkKCkgPyAnICh0cnkgUm9sZXMgb3Igc3dhcHBpbmchKScgOiAnICh0cnkgc3dhcHBpbmcgYSB0ZWFtbWF0ZSEpJ1xuICAgICAgfWA7XG4gICAgfVxuXG4gICAgdGhpcy5lbC5idG5MYXVuY2guZGlzYWJsZWQgPSBmaWxsZWRDb3VudCA8IHByb2ouc2xvdENvdW50O1xuICAgIHRoaXMuZWwuYnRuTGF1bmNoLnRleHRDb250ZW50ID0gYW5hbHlzaXMuYWxsTWV0XG4gICAgICA/ICdMYXVuY2ggQmFsYW5jZWQgU3F1YWQgXHUyMTkyJ1xuICAgICAgOiBmaWxsZWRDb3VudCA9PT0gcHJvai5zbG90Q291bnRcbiAgICAgICAgPyAnTGF1bmNoIFNxdWFkIEFueXdheSBcdTIxOTInXG4gICAgICAgIDogYEZpbGwgJHtwcm9qLnNsb3RDb3VudH0gU2xvdHMgdG8gTGF1bmNoYDtcblxuICAgIC8vIFRyaWdnZXIgYmxpbmQtc3BvdCBjb25jZXB0IGV4cGxhaW5lciBvbmNlIHdoZW4gcGxheWVyIGZpcnN0IHNlZXMgY29tcGxlbWVudGFyaXR5XG4gICAgaWYgKFxuICAgICAgYW5hbHlzaXMuYmxpbmRTcG90Q292ZXJlZCAmJlxuICAgICAgIXRoaXMudHV0b3JpYWxBY3RpdmUgJiZcbiAgICAgIGZpbGxlZENvdW50ID49IDJcbiAgICApIHtcbiAgICAgIHRoaXMucXVldWVFeHBsYWluZXIoJ2JsaW5kc3BvdHMnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNsb3RzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3dSb2xlcyA9IHRoaXMuaXNSb2xlc1VubG9ja2VkKCk7XG4gICAgdGhpcy5lbC5zbG90c0dyaWQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICB0aGlzLnNsb3RzLmZvckVhY2goKHNsb3QsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgZGl2ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBkaXYuY2xhc3NOYW1lID0gYHNxdWFkLXNsb3Qke3Nsb3QuY2FuZGlkYXRlSWQgPyAnIGZpbGxlZCcgOiAnJ31gO1xuICAgICAgZGl2LmRhdGFzZXQuc2xvdEluZGV4ID0gU3RyaW5nKGlkeCk7XG5cbiAgICAgIGNvbnN0IGNhbmQgPSB0aGlzLmdldENhbmRpZGF0ZShzbG90LmNhbmRpZGF0ZUlkKTtcbiAgICAgIGlmICghY2FuZCkge1xuICAgICAgICBjb25zdCBlbXB0eSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBlbXB0eS5jbGFzc05hbWUgPSAnc2xvdC1lbXB0eS1sYWJlbCc7XG4gICAgICAgIGVtcHR5LnRleHRDb250ZW50ID0gYFNsb3QgJHtpZHggKyAxfSBcdTAwQjcgRHJvcCBvciBUYXAgQ2FyZGA7XG4gICAgICAgIGRpdi5hcHBlbmRDaGlsZChlbXB0eSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgcm93LmNsYXNzTmFtZSA9ICdzbG90LW1lbWJlci1yb3cnO1xuXG4gICAgICAgIGNvbnN0IGltZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2ltZycpO1xuICAgICAgICBpbWcuY2xhc3NOYW1lID0gJ3Nsb3QtYXZhdGFyJztcbiAgICAgICAgaW1nLnNyYyA9IGNhbmQucG9ydHJhaXQ7XG4gICAgICAgIGltZy5hbHQgPSBjYW5kLm5hbWU7XG4gICAgICAgIGltZy5zdHlsZS5ib3JkZXJDb2xvciA9IGNhbmQuYWNjZW50Q29sb3I7XG5cbiAgICAgICAgY29uc3QgaW5mbyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBpbmZvLmNsYXNzTmFtZSA9ICdzbG90LWluZm8nO1xuICAgICAgICBpbmZvLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwic2xvdC1uYW1lXCI+JHtjYW5kLm5hbWV9PC9kaXY+PGRpdiBjbGFzcz1cInNsb3QtYXJjaFwiPiR7Y2FuZC5hcmNoZXR5cGV9PC9kaXY+YDtcblxuICAgICAgICBjb25zdCBybSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBybS50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIHJtLmNsYXNzTmFtZSA9ICdzbG90LXJlbW92ZSc7XG4gICAgICAgIHJtLnRleHRDb250ZW50ID0gJ1x1MjcxNSc7XG4gICAgICAgIHJtLnRpdGxlID0gYFJlbW92ZSAke2NhbmQubmFtZX1gO1xuICAgICAgICBybS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3JlbW92ZScpO1xuICAgICAgICAgIHRoaXMuc2xvdHNbaWR4XS5jYW5kaWRhdGVJZCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5zbG90c1tpZHhdLnJvbGUgPSAnbm9uZSc7XG4gICAgICAgICAgdGhpcy5yZW5kZXJTbG90cygpO1xuICAgICAgICAgIHRoaXMucmVuZGVyQ2FuZGlkYXRlcygpO1xuICAgICAgICAgIHRoaXMucmVjb21wdXRlU3luZXJneSh0cnVlKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgcm93LmFwcGVuZChpbWcsIGluZm8sIHJtKTtcbiAgICAgICAgZGl2LmFwcGVuZENoaWxkKHJvdyk7XG5cbiAgICAgICAgaWYgKHNob3dSb2xlcykge1xuICAgICAgICAgIGNvbnN0IHNlbGVjdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NlbGVjdCcpO1xuICAgICAgICAgIHNlbGVjdC5jbGFzc05hbWUgPSAncm9sZS1zZWxlY3QnO1xuICAgICAgICAgIHNlbGVjdC5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgUm9sZSBmb3IgJHtjYW5kLm5hbWV9YCk7XG4gICAgICAgICAgZm9yIChjb25zdCByb2xlIG9mIFJPTEVTKSB7XG4gICAgICAgICAgICBjb25zdCBvcHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdvcHRpb24nKTtcbiAgICAgICAgICAgIG9wdC52YWx1ZSA9IHJvbGUuaWQ7XG4gICAgICAgICAgICBvcHQudGV4dENvbnRlbnQgPSByb2xlLnNob3J0TGFiZWw7XG4gICAgICAgICAgICBpZiAoc2xvdC5yb2xlID09PSByb2xlLmlkKSBvcHQuc2VsZWN0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgc2VsZWN0LmFwcGVuZENoaWxkKG9wdCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHNlbGVjdC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgICAgICB0aGlzLnNsb3RzW2lkeF0ucm9sZSA9IHNlbGVjdC52YWx1ZSBhcyBSb2xlSWQ7XG4gICAgICAgICAgICB0aGlzLnJlY29tcHV0ZVN5bmVyZ3kodHJ1ZSk7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgZGl2LmFwcGVuZENoaWxkKHNlbGVjdCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5lbC5zbG90c0dyaWQuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2FuZGlkYXRlcygpOiB2b2lkIHtcbiAgICBjb25zdCBwcm9qID0gdGhpcy5jdXJyZW50UHJvamVjdCgpO1xuICAgIGNvbnN0IHBvb2wgPSBwcm9qLmNhbmRpZGF0ZVBvb2xJZHNcbiAgICAgIC5tYXAoKGlkKSA9PiB0aGlzLmdldENhbmRpZGF0ZShpZCkpXG4gICAgICAuZmlsdGVyKChjKTogYyBpcyBDYW5kaWRhdGUgPT4gQm9vbGVhbihjKSk7XG5cbiAgICBjb25zdCBhdmFpbGFibGVDb3VudCA9IHBvb2wuZmlsdGVyKChjKSA9PiAhdGhpcy5pc0NhbmRpZGF0ZVNsb3R0ZWQoYy5pZCkpLmxlbmd0aDtcbiAgICB0aGlzLmVsLnJvc3RlckNvdW50LnRleHRDb250ZW50ID0gYCR7YXZhaWxhYmxlQ291bnR9IEF2YWlsYWJsZWA7XG4gICAgdGhpcy5lbC5jYW5kaWRhdGVMaXN0LmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBjYW5kIG9mIHBvb2wpIHtcbiAgICAgIGNvbnN0IGFzc2lnbmVkID0gdGhpcy5pc0NhbmRpZGF0ZVNsb3R0ZWQoY2FuZC5pZCk7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBjYW5kaWRhdGUtY2FyZCR7YXNzaWduZWQgPyAnIGFzc2lnbmVkJyA6ICcnfWA7XG4gICAgICBjYXJkLmRhdGFzZXQuY2FuZGlkYXRlSWQgPSBjYW5kLmlkO1xuXG4gICAgICBjb25zdCBiYXJzSHRtbCA9IE9DRUFOX0tFWVMubWFwKChrKSA9PiB7XG4gICAgICAgIGNvbnN0IHZhbCA9IGNhbmQudHJhaXRzW2tdO1xuICAgICAgICBjb25zdCBpbmZvID0gVFJBSVRfSU5GT1trXTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWluaS10cmFpdFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktdHJhaXQtdG9wXCI+XG4gICAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiY29sb3I6JHtpbmZvLmNvbG9yfVwiPiR7aW5mby5sZXR0ZXJ9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj4ke3ZhbH08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLXRyYWNrXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7dmFsfSU7YmFja2dyb3VuZDoke2luZm8uY29sb3J9XCI+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pLmpvaW4oJycpO1xuXG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtdG9wXCI+XG4gICAgICAgICAgPGltZyBjbGFzcz1cImNhbmQtcG9ydHJhaXRcIiBzcmM9XCIke2NhbmQucG9ydHJhaXR9XCIgYWx0PVwiJHtjYW5kLm5hbWV9XCIgc3R5bGU9XCJib3JkZXItY29sb3I6JHtjYW5kLmFjY2VudENvbG9yfVwiIC8+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtbWV0YVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtbmFtZS1yb3dcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW5kLW5hbWVcIj4ke2NhbmQubmFtZX08L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FuZC1zdGF0dXMtcGlsbCR7YXNzaWduZWQgPyAnIGluLXNxdWFkJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgICR7YXNzaWduZWQgPyAnXHUyNzEzIEluIFNxdWFkJyA6ICcrIEFkZCd9XG4gICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtYXJjaFwiPiR7Y2FuZC5hcmNoZXR5cGV9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FuZC1iYXJzXCI+JHtiYXJzSHRtbH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtbm90ZXNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibm90ZS1zdHJcIj5cdTI3MjYgJHtjYW5kLnN0cmVuZ3RofTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJub3RlLWJsaW5kXCI+XHUyNjkxIEJsaW5kIFNwb3Q6ICR7Y2FuZC5ibGluZFNwb3R9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgLy8gSG92ZXIgcHJldmlldyBvbiBkZXNrdG9wXG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsIChlKSA9PiB7XG4gICAgICAgIGlmIChlLnBvaW50ZXJUeXBlID09PSAnbW91c2UnICYmICFhc3NpZ25lZCkge1xuICAgICAgICAgIHRoaXMucmFkYXIuc2V0UHJldmlld1Byb2ZpbGUoY2FuZC50cmFpdHMsIGNhbmQuYWNjZW50Q29sb3IpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZykge1xuICAgICAgICAgIHRoaXMucmFkYXIuc2V0UHJldmlld1Byb2ZpbGUobnVsbCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICAvLyBQb2ludGVyIGRyYWctb3ItdGFwIGhhbmRsaW5nXG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgICAgaWYgKGUuYnV0dG9uICE9PSAwICYmIGUucG9pbnRlclR5cGUgPT09ICdtb3VzZScpIHJldHVybjtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ0NhbmRpZGF0ZUlkID0gY2FuZC5pZDtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgICB0aGlzLmRyYWdTdGFydFkgPSBlLmNsaWVudFk7XG4gICAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZWwuY2FuZGlkYXRlTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZURyYWdNb3ZlID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0NhbmRpZGF0ZUlkIHx8IHRoaXMubW9kZSAhPT0gJ2J1aWxkJykgcmV0dXJuO1xuICAgIGNvbnN0IGR4ID0gZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRYO1xuICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5kcmFnU3RhcnRZO1xuICAgIGlmICghdGhpcy5pc0RyYWdnaW5nICYmIE1hdGguaHlwb3QoZHgsIGR5KSA+IDEwKSB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgY29uc3QgY2FuZCA9IHRoaXMuZ2V0Q2FuZGlkYXRlKHRoaXMuZHJhZ2dpbmdDYW5kaWRhdGVJZCk7XG4gICAgICBpZiAoY2FuZCkge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3BpY2t1cCcpO1xuICAgICAgICB0aGlzLnJhZGFyLnNldFByZXZpZXdQcm9maWxlKGNhbmQudHJhaXRzLCBjYW5kLmFjY2VudENvbG9yKTtcbiAgICAgICAgdGhpcy5lbC5kcmFnR2hvc3QuaW5uZXJIVE1MID0gYDxpbWcgc3JjPVwiJHtjYW5kLnBvcnRyYWl0fVwiIGFsdD1cIlwiIC8+PHNwYW4+JHtjYW5kLm5hbWV9PC9zcGFuPmA7XG4gICAgICAgIHRoaXMuZWwuZHJhZ0dob3N0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmlzRHJhZ2dpbmcpIHtcbiAgICAgIHRoaXMuZWwuZHJhZ0dob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFh9cHhgO1xuICAgICAgdGhpcy5lbC5kcmFnR2hvc3Quc3R5bGUudG9wID0gYCR7ZS5jbGllbnRZfXB4YDtcblxuICAgICAgY29uc3Qgc2xvdEVscyA9IHRoaXMuZWwuc2xvdHNHcmlkLnF1ZXJ5U2VsZWN0b3JBbGwoJy5zcXVhZC1zbG90Jyk7XG4gICAgICBzbG90RWxzLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICAgIGNvbnN0IHJlY3QgPSBlbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgY29uc3Qgb3ZlciA9XG4gICAgICAgICAgZS5jbGllbnRYID49IHJlY3QubGVmdCAmJlxuICAgICAgICAgIGUuY2xpZW50WCA8PSByZWN0LnJpZ2h0ICYmXG4gICAgICAgICAgZS5jbGllbnRZID49IHJlY3QudG9wICYmXG4gICAgICAgICAgZS5jbGllbnRZIDw9IHJlY3QuYm90dG9tO1xuICAgICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdkcm9wLWhvdmVyJywgb3Zlcik7XG4gICAgICB9KTtcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBoYW5kbGVEcmFnRW5kID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0NhbmRpZGF0ZUlkKSByZXR1cm47XG4gICAgY29uc3QgY2FuZElkID0gdGhpcy5kcmFnZ2luZ0NhbmRpZGF0ZUlkO1xuICAgIHRoaXMuZHJhZ2dpbmdDYW5kaWRhdGVJZCA9IG51bGw7XG5cbiAgICBjb25zdCBzbG90RWxzID0gdGhpcy5lbC5zbG90c0dyaWQucXVlcnlTZWxlY3RvckFsbCgnLnNxdWFkLXNsb3QnKTtcbiAgICBsZXQgZHJvcHBlZFNsb3RJZHg6IG51bWJlciB8IHVuZGVmaW5lZDtcbiAgICBzbG90RWxzLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBlbC5jbGFzc0xpc3QucmVtb3ZlKCdkcm9wLWhvdmVyJyk7XG4gICAgICBjb25zdCByZWN0ID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoXG4gICAgICAgIGUuY2xpZW50WCA+PSByZWN0LmxlZnQgJiZcbiAgICAgICAgZS5jbGllbnRYIDw9IHJlY3QucmlnaHQgJiZcbiAgICAgICAgZS5jbGllbnRZID49IHJlY3QudG9wICYmXG4gICAgICAgIGUuY2xpZW50WSA8PSByZWN0LmJvdHRvbVxuICAgICAgKSB7XG4gICAgICAgIGRyb3BwZWRTbG90SWR4ID0gTnVtYmVyKChlbCBhcyBIVE1MRWxlbWVudCkuZGF0YXNldC5zbG90SW5kZXgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbC5kcmFnR2hvc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yYWRhci5zZXRQcmV2aWV3UHJvZmlsZShudWxsKTtcblxuICAgIGlmICh0aGlzLmlzRHJhZ2dpbmcpIHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgaWYgKGRyb3BwZWRTbG90SWR4ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgdGhpcy5hc3NpZ25DYW5kaWRhdGVUb1Nsb3QoY2FuZElkLCBkcm9wcGVkU2xvdElkeCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFF1aWNrIGNsaWNrIC8gdGFwIGFzc2lnbnMgb3IgdG9nZ2xlc1xuICAgICAgdGhpcy5hc3NpZ25DYW5kaWRhdGVUb1Nsb3QoY2FuZElkKTtcbiAgICB9XG4gIH07XG5cbiAgLy8gLS0tIFRyYWl0IFRvb2x0aXAgLS0tXG4gIHByaXZhdGUgc2hvd1RyYWl0VG9vbHRpcChrZXk6IE9jZWFuS2V5KTogdm9pZCB7XG4gICAgY29uc3QgaW5mbyA9IFRSQUlUX0lORk9ba2V5XTtcbiAgICB0aGlzLnJhZGFyLnNldEFjdGl2ZVRyYWl0KGtleSk7XG4gICAgdGhpcy5lbC50b29sdGlwTGV0dGVyLnRleHRDb250ZW50ID0gaW5mby5sZXR0ZXI7XG4gICAgdGhpcy5lbC50b29sdGlwTGV0dGVyLnN0eWxlLmJhY2tncm91bmQgPSBpbmZvLmNvbG9yO1xuICAgIHRoaXMuZWwudG9vbHRpcE5hbWUudGV4dENvbnRlbnQgPSBpbmZvLm5hbWU7XG4gICAgdGhpcy5lbC50b29sdGlwRGVmLnRleHRDb250ZW50ID0gaW5mby5wbGFpbkRlZmluaXRpb247XG4gICAgdGhpcy5lbC50b29sdGlwSGlnaC50ZXh0Q29udGVudCA9IGluZm8uaGlnaEV4YW1wbGU7XG4gICAgdGhpcy5lbC50b29sdGlwTG93LnRleHRDb250ZW50ID0gaW5mby5sb3dFeGFtcGxlO1xuICAgIHRoaXMuZWwudG9vbHRpcFRpcC50ZXh0Q29udGVudCA9IGBSZWFsLUxpZmUgVGlwOiAke2luZm8ucmVhbExpZmVUaXB9YDtcbiAgICB0aGlzLmVsLnRyYWl0VG9vbHRpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLmVsLnR1dG9yaWFsSGludC50ZXh0Q29udGVudCA9ICdHcmVhdCEgQ2xpY2sgTmV4dCB0byBkcmFmdCB5b3VyIGZpcnN0IHRlYW1tYXRlLic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoaWRlVHJhaXRUb29sdGlwKCk6IHZvaWQge1xuICAgIHRoaXMucmFkYXIuc2V0QWN0aXZlVHJhaXQobnVsbCk7XG4gICAgdGhpcy5lbC50cmFpdFRvb2x0aXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICAvLyAtLS0gVHV0b3JpYWwgU3lzdGVtIC0tLVxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcF07XG4gICAgaWYgKCFzdGVwKSB7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5lbC50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsLnR1dG9yaWFsVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMuZWwudHV0b3JpYWxCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgIHRoaXMuZWwudHV0b3JpYWxIaW50LnRleHRDb250ZW50ID0gYEdvYWw6ICR7c3RlcC5hY3Rpb25IaW50fWA7XG4gICAgdGhpcy5lbC5idG5UdXRvcmlhbE5leHQuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICdoaWRkZW4nLFxuICAgICAgQm9vbGVhbihzdGVwLnJlcXVpcmVzQWN0aW9uKSxcbiAgICApO1xuXG4gICAgdGhpcy5jbGVhclR1dG9yaWFsSGlnaGxpZ2h0KCk7XG4gICAgaWYgKHN0ZXAuaGlnaGxpZ2h0U2VsZWN0b3IpIHtcbiAgICAgIGRvY3VtZW50XG4gICAgICAgIC5xdWVyeVNlbGVjdG9yKHN0ZXAuaGlnaGxpZ2h0U2VsZWN0b3IpXG4gICAgICAgID8uY2xhc3NMaXN0LmFkZCgndHV0b3JpYWwtcHVsc2UnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVHV0b3JpYWxIaWdobGlnaHQoKTogdm9pZCB7XG4gICAgZG9jdW1lbnRcbiAgICAgIC5xdWVyeVNlbGVjdG9yQWxsKCcudHV0b3JpYWwtcHVsc2UnKVxuICAgICAgLmZvckVhY2goKG4pID0+IG4uY2xhc3NMaXN0LnJlbW92ZSgndHV0b3JpYWwtcHVsc2UnKSk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCsrO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcF07XG4gICAgaWYgKCFzdGVwKSByZXR1cm47XG5cbiAgICBjb25zdCBmaWxsZWQgPSB0aGlzLnNsb3RzLmZpbHRlcigocykgPT4gcy5jYW5kaWRhdGVJZCAhPT0gbnVsbCkubGVuZ3RoO1xuICAgIGNvbnN0IGFuYWx5c2lzID0gdGhpcy5jb21wdXRlU3luZXJneSgpO1xuXG4gICAgaWYgKFxuICAgICAgKHN0ZXAucmVxdWlyZXNBY3Rpb24gPT09ICdzbG90X2ZpcnN0JyB8fCB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkgJiZcbiAgICAgIGZpbGxlZCA+PSAxXG4gICAgKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIGlmIChcbiAgICAgIHN0ZXAucmVxdWlyZXNBY3Rpb24gPT09ICdtZWV0X3RhcmdldHMnICYmXG4gICAgICBmaWxsZWQgPT09IHRoaXMuY3VycmVudFByb2plY3QoKS5zbG90Q291bnQgJiZcbiAgICAgIGFuYWx5c2lzLmFsbE1ldFxuICAgICkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5jbGVhclR1dG9yaWFsSGlnaGxpZ2h0KCk7XG4gICAgdGhpcy5lbC50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5yYWRhci5yZXNpemUoKSk7XG4gICAgdm9pZCB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gIH1cblxuICAvLyAtLS0gQ29uY2VwdCBFeHBsYWluZXIgUXVldWUgLS0tXG4gIHByaXZhdGUgcXVldWVFeHBsYWluZXIoaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNhdmUuc2VlbkV4cGxhaW5lcnMuaW5jbHVkZXMoaWQpKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYWN0aXZlRXhwbGFpbmVySWQgPT09IGlkIHx8IHRoaXMuZXhwbGFpbmVyUXVldWUuaW5jbHVkZXMoaWQpKSByZXR1cm47XG4gICAgdGhpcy5leHBsYWluZXJRdWV1ZS5wdXNoKGlkKTtcbiAgICBpZiAoIXRoaXMuYWN0aXZlRXhwbGFpbmVySWQpIHtcbiAgICAgIHRoaXMuc2hvd05leHRFeHBsYWluZXIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dOZXh0RXhwbGFpbmVyKCk6IHZvaWQge1xuICAgIGNvbnN0IG5leHRJZCA9IHRoaXMuZXhwbGFpbmVyUXVldWUuc2hpZnQoKTtcbiAgICBpZiAoIW5leHRJZCkge1xuICAgICAgdGhpcy5hY3RpdmVFeHBsYWluZXJJZCA9IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGV4cCA9IENPTkNFUFRfRVhQTEFJTkVSU1tuZXh0SWRdO1xuICAgIGlmICghZXhwKSB7XG4gICAgICB0aGlzLnNob3dOZXh0RXhwbGFpbmVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlRXhwbGFpbmVySWQgPSBuZXh0SWQ7XG4gICAgdGhpcy5lbC5leHBsYWluZXJCYWRnZS50ZXh0Q29udGVudCA9IGV4cC5iYWRnZTtcbiAgICB0aGlzLmVsLmV4cGxhaW5lclRpdGxlLnRleHRDb250ZW50ID0gZXhwLnRpdGxlO1xuICAgIHRoaXMuZWwuZXhwbGFpbmVyQm9keS50ZXh0Q29udGVudCA9IGV4cC5ib2R5O1xuICAgIHRoaXMuZWwuZXhwbGFpbmVyUmVhbC50ZXh0Q29udGVudCA9IGV4cC5yZWFsV29ybGRMaW5rO1xuICAgIHRoaXMuZWwuZXhwbGFpbmVyTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlRXhwbGFpbmVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZUV4cGxhaW5lcklkKSB7XG4gICAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuRXhwbGFpbmVycy5pbmNsdWRlcyh0aGlzLmFjdGl2ZUV4cGxhaW5lcklkKSkge1xuICAgICAgICB0aGlzLnNhdmUuc2VlbkV4cGxhaW5lcnMucHVzaCh0aGlzLmFjdGl2ZUV4cGxhaW5lcklkKTtcbiAgICAgICAgdm9pZCB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmFjdGl2ZUV4cGxhaW5lcklkID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5lbC5leHBsYWluZXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNob3dOZXh0RXhwbGFpbmVyKCk7XG4gIH1cblxuICAvLyAtLS0gUHJvamVjdCBFeGVjdXRpb24gJiBNaWxlc3RvbmVzIC0tLVxuICBwcml2YXRlIGxhdW5jaFByb2plY3QoKTogdm9pZCB7XG4gICAgY29uc3QgcHJvaiA9IHRoaXMuY3VycmVudFByb2plY3QoKTtcbiAgICBpZiAodGhpcy5zbG90cy5zb21lKChzKSA9PiAhcy5jYW5kaWRhdGVJZCkpIHJldHVybjtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgfVxuXG4gICAgY29uc3QgYW5hbHlzaXMgPSB0aGlzLmNvbXB1dGVTeW5lcmd5KCk7XG4gICAgdGhpcy5tb2RlID0gJ3J1bm5pbmcnO1xuICAgIHRoaXMubWlsZXN0b25lSW5kZXggPSAwO1xuICAgIHRoaXMubWlsZXN0b25lUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuYWN0aXZlRnJpY3Rpb24gPSBudWxsO1xuICAgIHRoaXMudXNlZEZyaWN0aW9uSWRzLmNsZWFyKCk7XG5cbiAgICAvLyBTdGFydGluZyBRdWFsaXR5ICYgTW9yYWxlIHJlZmxlY3QgaG93IHdlbGwgdGhlIHNxdWFkIGJhbGFuY2VkIE9DRUFOIHRhcmdldHNcbiAgICB0aGlzLnF1YWxpdHkgPSBNYXRoLm1pbig4MiwgNDYgKyBhbmFseXNpcy5tZXRDb3VudCAqIDYgKyAoYW5hbHlzaXMuYmxpbmRTcG90Q292ZXJlZCA/IDYgOiAwKSk7XG4gICAgdGhpcy5tb3JhbGUgPSBNYXRoLm1pbig5MiwgNjggKyBNYXRoLnJvdW5kKGFuYWx5c2lzLmNvbWJpbmVkLkEgKiAwLjE0KSArIE1hdGgucm91bmQoYW5hbHlzaXMuY29tYmluZWQuUyAqIDAuMSkpO1xuXG4gICAgLy8gVHJpZ2dlciAxIGZyaWN0aW9uIGV2ZW50IG9uIFByb2plY3QgMSwgMiBmcmljdGlvbiBldmVudHMgb24gUHJvamVjdHMgMi00XG4gICAgdGhpcy5mcmljdGlvblRyaWdnZXJzID0gdGhpcy5wcm9qZWN0SW5kZXggPT09IDAgPyBbMV0gOiBbMSwgMl07XG5cbiAgICB0aGlzLmNoZWNraW5DaGFyZ2VzID0gdGhpcy5pc0NoZWNraW5VbmxvY2tlZCgpID8gMiA6IDA7XG4gICAgdGhpcy5jaGVja2luQ29vbGRvd24gPSAwO1xuXG4gICAgdGhpcy5lbC5zbG90c0Jhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsLnJvc3RlclBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3Jrc3BhY2UnKT8uY2xhc3NMaXN0LmFkZCgndGl0bGUtbW9kZScpO1xuICAgIHRoaXMuZWwucnVubmVyUGFuZWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5oaWRlVHJhaXRUb29sdGlwKCk7XG4gICAgdGhpcy5yZW5kZXJQcm9qZWN0VGFicygpO1xuICAgIHRoaXMucmVuZGVyUnVubmVyVUkoKTtcbiAgICB0aGlzLnVwZGF0ZUNoZWNraW5CdXR0b24oKTtcblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLnJhZGFyLnJlc2l6ZSgpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUnVubmVyVUkoKTogdm9pZCB7XG4gICAgY29uc3QgcHJvaiA9IHRoaXMuY3VycmVudFByb2plY3QoKTtcbiAgICB0aGlzLmVsLm1ldHJpY1F1YWxpdHkudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMucXVhbGl0eSl9JWA7XG4gICAgdGhpcy5lbC5tZXRyaWNNb3JhbGUudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMubW9yYWxlKX0lYDtcbiAgICB0aGlzLmVsLmJhclF1YWxpdHkuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMucXVhbGl0eSkpfSVgO1xuICAgIHRoaXMuZWwuYmFyTW9yYWxlLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLm1vcmFsZSkpfSVgO1xuXG4gICAgdGhpcy5lbC5taWxlc3RvbmVUcmFjay5pbm5lckhUTUwgPSAnJztcbiAgICBwcm9qLm1pbGVzdG9uZXMuZm9yRWFjaCgobXMsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY29uc3QgaXNEb25lID0gaWR4IDwgdGhpcy5taWxlc3RvbmVJbmRleDtcbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gaWR4ID09PSB0aGlzLm1pbGVzdG9uZUluZGV4O1xuICAgICAgbm9kZS5jbGFzc05hbWUgPSBgbWlsZXN0b25lLW5vZGUke2lzRG9uZSA/ICcgZG9uZScgOiAnJ30ke2lzQWN0aXZlID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIGNvbnN0IGluZm8gPSBUUkFJVF9JTkZPW21zLmZvY3VzVHJhaXRdO1xuICAgICAgY29uc3QgcGN0ID0gaXNEb25lID8gMTAwIDogaXNBY3RpdmUgPyBNYXRoLnJvdW5kKHRoaXMubWlsZXN0b25lUHJvZ3Jlc3MgKiAxMDApIDogMDtcblxuICAgICAgbm9kZS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtcy10aXRsZVwiPiR7aWR4ICsgMX0uICR7bXMudGl0bGV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtcy10cmFpdFwiIHN0eWxlPVwiY29sb3I6JHtpbmZvLmNvbG9yfVwiPiR7aW5mby5zaG9ydE5hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtcy1iYXJcIj48ZGl2IGNsYXNzPVwibXMtYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7cGN0fSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmVsLm1pbGVzdG9uZVRyYWNrLmFwcGVuZENoaWxkKG5vZGUpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgY3VyTXMgPSBwcm9qLm1pbGVzdG9uZXNbdGhpcy5taWxlc3RvbmVJbmRleF07XG4gICAgaWYgKGN1ck1zKSB7XG4gICAgICB0aGlzLmVsLnJ1bm5lckxvZy50ZXh0Q29udGVudCA9IGBNaWxlc3RvbmUgJHt0aGlzLm1pbGVzdG9uZUluZGV4ICsgMX0vNDogJHtjdXJNcy50aXRsZX0gXHUyMDE0ICR7Y3VyTXMuZGVzY3JpcHRpb259YDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNoZWNraW5CdXR0b24oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzQ2hlY2tpblVubG9ja2VkKCkgfHwgdGhpcy5tb2RlICE9PSAncnVubmluZycpIHtcbiAgICAgIHRoaXMuZWwuYnRuQ2hlY2tpbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5lbC5idG5DaGVja2luLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWwuYnRuQ2hlY2tpbi5kaXNhYmxlZCA9IHRoaXMuY2hlY2tpbkNoYXJnZXMgPD0gMCB8fCB0aGlzLmNoZWNraW5Db29sZG93biA+IDA7XG4gICAgdGhpcy5lbC5idG5DaGVja2luLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuY2hlY2tpbkNoYXJnZXMgPiAwXG4gICAgICAgID8gYFx1MjZBMSBUZWFtIENoZWNrLUluICgke3RoaXMuY2hlY2tpbkNoYXJnZXN9KWBcbiAgICAgICAgOiAnXHUyNzEzIENoZWNrLUlucyBVc2VkJztcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclRlYW1DaGVja2luKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNoZWNraW5DaGFyZ2VzIDw9IDAgfHwgdGhpcy5jaGVja2luQ29vbGRvd24gPiAwKSByZXR1cm47XG4gICAgdGhpcy5jaGVja2luQ2hhcmdlcy0tO1xuICAgIHRoaXMuY2hlY2tpbkNvb2xkb3duID0gMi4wO1xuICAgIHRoaXMubW9yYWxlID0gTWF0aC5taW4oMTAwLCB0aGlzLm1vcmFsZSArIDEwKTtcbiAgICB0aGlzLnF1YWxpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMucXVhbGl0eSArIDYpO1xuICAgIHRoaXMuc291bmQucGxheSgnY2hlY2tpbicpO1xuICAgIHRoaXMucmFkYXIuYnVyc3RDZWxlYnJhdGlvbigpO1xuICAgIHRoaXMuZWwucnVubmVyTG9nLnRleHRDb250ZW50ID1cbiAgICAgICdcdTI2QTEgUXVpY2sgVGVhbSBDaGVjay1JbiEgRXZlcnlvbmUgc3luY2VkIHVwICgrMTAlIE1vcmFsZSwgKzYlIFF1YWxpdHkpLic7XG4gICAgdGhpcy51cGRhdGVDaGVja2luQnV0dG9uKCk7XG4gICAgdGhpcy5yZW5kZXJSdW5uZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrRnJpY3Rpb25FdmVudCgpOiBBY3RpdmVGcmljdGlvbiB7XG4gICAgY29uc3QgbWVtYmVycyA9IHRoaXMuc2xvdHNcbiAgICAgIC5tYXAoKHMpID0+IHRoaXMuZ2V0Q2FuZGlkYXRlKHMuY2FuZGlkYXRlSWQpKVxuICAgICAgLmZpbHRlcigoYyk6IGMgaXMgQ2FuZGlkYXRlID0+IEJvb2xlYW4oYykpO1xuXG4gICAgY29uc3QgYXZhaWxhYmxlID0gRlJJQ1RJT05fRVZFTlRTLmZpbHRlcigoZSkgPT4gIXRoaXMudXNlZEZyaWN0aW9uSWRzLmhhcyhlLmlkKSk7XG4gICAgY29uc3QgcG9vbCA9IGF2YWlsYWJsZS5sZW5ndGggPiAwID8gYXZhaWxhYmxlIDogRlJJQ1RJT05fRVZFTlRTO1xuXG4gICAgLy8gUGljayBldmVudCB0YWlsb3JlZCB0byBhY3R1YWwgc3F1YWQgdHJhaXQgc3ByZWFkc1xuICAgIGxldCBjaG9zZW46IEZyaWN0aW9uRXZlbnQgPSBwb29sWzBdO1xuICAgIGNvbnN0IHNwcmVhZE8gPSBNYXRoLm1heCguLi5tZW1iZXJzLm1hcCgobSkgPT4gbS50cmFpdHMuTykpIC0gTWF0aC5taW4oLi4ubWVtYmVycy5tYXAoKG0pID0+IG0udHJhaXRzLk8pKTtcbiAgICBjb25zdCBzcHJlYWRFID0gTWF0aC5tYXgoLi4ubWVtYmVycy5tYXAoKG0pID0+IG0udHJhaXRzLkUpKSAtIE1hdGgubWluKC4uLm1lbWJlcnMubWFwKChtKSA9PiBtLnRyYWl0cy5FKSk7XG4gICAgY29uc3QgbWluUyA9IE1hdGgubWluKC4uLm1lbWJlcnMubWFwKChtKSA9PiBtLnRyYWl0cy5TKSk7XG4gICAgY29uc3QgbWluQSA9IE1hdGgubWluKC4uLm1lbWJlcnMubWFwKChtKSA9PiBtLnRyYWl0cy5BKSk7XG5cbiAgICBjb25zdCBmaW5kSGludCA9IChoaW50OiBGcmljdGlvbkV2ZW50Wyd0cmlnZ2VySGludCddKSA9PlxuICAgICAgcG9vbC5maW5kKChlKSA9PiBlLnRyaWdnZXJIaW50ID09PSBoaW50KTtcblxuICAgIGlmIChzcHJlYWRFID49IDM1ICYmIGZpbmRIaW50KCdFX2ltYmFsYW5jZScpKSB7XG4gICAgICBjaG9zZW4gPSBmaW5kSGludCgnRV9pbWJhbGFuY2UnKSE7XG4gICAgfSBlbHNlIGlmIChzcHJlYWRPID49IDI4ICYmIGZpbmRIaW50KCdPX3ZzX0MnKSkge1xuICAgICAgY2hvc2VuID0gZmluZEhpbnQoJ09fdnNfQycpITtcbiAgICB9IGVsc2UgaWYgKG1pblMgPD0gNjIgJiYgZmluZEhpbnQoJ2xvd19TJykpIHtcbiAgICAgIGNob3NlbiA9IGZpbmRIaW50KCdsb3dfUycpITtcbiAgICB9IGVsc2UgaWYgKG1pbkEgPD0gNjIgJiYgZmluZEhpbnQoJ2xvd19BJykpIHtcbiAgICAgIGNob3NlbiA9IGZpbmRIaW50KCdsb3dfQScpITtcbiAgICB9XG5cbiAgICB0aGlzLnVzZWRGcmljdGlvbklkcy5hZGQoY2hvc2VuLmlkKTtcbiAgICBjb25zdCBwYWlyOiBbQ2FuZGlkYXRlLCBDYW5kaWRhdGVdID0gW1xuICAgICAgbWVtYmVyc1swXSxcbiAgICAgIG1lbWJlcnNbMV0gfHwgbWVtYmVyc1swXSxcbiAgICBdO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGV2ZW50OiBjaG9zZW4sXG4gICAgICBwYWlyLFxuICAgICAgbWlsZXN0b25lSW5kZXg6IHRoaXMubWlsZXN0b25lSW5kZXgsXG4gICAgICByZXNvbHZlZENob2ljZTogbnVsbCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuTWVkaWF0aW9uKGZyaWN0aW9uOiBBY3RpdmVGcmljdGlvbik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlRnJpY3Rpb24gPSBmcmljdGlvbjtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ2ZyaWN0aW9uJyk7XG5cbiAgICBjb25zdCBbYSwgYl0gPSBmcmljdGlvbi5wYWlyO1xuICAgIHRoaXMuZWwubWVkQ2F0ZWdvcnkudGV4dENvbnRlbnQgPSBmcmljdGlvbi5ldmVudC5jYXRlZ29yeTtcbiAgICB0aGlzLmVsLm1lZFRpdGxlLnRleHRDb250ZW50ID0gZnJpY3Rpb24uZXZlbnQudGl0bGU7XG4gICAgdGhpcy5lbC5tZWRQYWlyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtZWQtcGVyc29uXCI+PGltZyBzcmM9XCIke2EucG9ydHJhaXR9XCIgYWx0PVwiJHthLm5hbWV9XCIgLz48c3Bhbj4ke2EubmFtZX08L3NwYW4+PC9kaXY+XG4gICAgICA8c3BhbiBjbGFzcz1cIm1lZC12c1wiPlx1MjFDNDwvc3Bhbj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZWQtcGVyc29uXCI+PGltZyBzcmM9XCIke2IucG9ydHJhaXR9XCIgYWx0PVwiJHtiLm5hbWV9XCIgLz48c3Bhbj4ke2IubmFtZX08L3NwYW4+PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmVsLm1lZFN0b3J5LnRleHRDb250ZW50ID0gZnJpY3Rpb24uZXZlbnQuc3RvcnkoW2EubmFtZSwgYi5uYW1lXSk7XG4gICAgdGhpcy5lbC5tZWRGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsLm1lZENob2ljZXMuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbC5tZWRDaG9pY2VzLmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3Qgc2hvd1RhZ3MgPSB0aGlzLmlzUGxheWJvb2tVbmxvY2tlZCgpO1xuICAgIGZvciAoY29uc3QgY2hvaWNlIG9mIGZyaWN0aW9uLmV2ZW50LmNob2ljZXMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnbWVkLWNob2ljZS1idG4nO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgJHtzaG93VGFncyA/IGA8c3BhbiBjbGFzcz1cIm1lZC1jaG9pY2UtdGFnXCI+JHtjaG9pY2UudHJhaXRUYWd9PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgPHNwYW4+JHtjaG9pY2UubGFiZWx9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMucmVzb2x2ZU1lZGlhdGlvbihjaG9pY2UpKTtcbiAgICAgIHRoaXMuZWwubWVkQ2hvaWNlcy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIHRoaXMuZWwubWVkaWF0aW9uTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5xdWV1ZUV4cGxhaW5lcignZnJpY3Rpb24nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzb2x2ZU1lZGlhdGlvbihjaG9pY2U6IE1lZGlhdGlvbkNob2ljZSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVGcmljdGlvbiB8fCB0aGlzLmFjdGl2ZUZyaWN0aW9uLnJlc29sdmVkQ2hvaWNlKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVGcmljdGlvbi5yZXNvbHZlZENob2ljZSA9IGNob2ljZTtcblxuICAgIHRoaXMubW9yYWxlID0gTWF0aC5tYXgoMTUsIE1hdGgubWluKDEwMCwgdGhpcy5tb3JhbGUgKyBjaG9pY2UubW9yYWxlRGVsdGEpKTtcbiAgICB0aGlzLnF1YWxpdHkgPSBNYXRoLm1heCgyMCwgTWF0aC5taW4oMTAwLCB0aGlzLnF1YWxpdHkgKyBjaG9pY2UucXVhbGl0eURlbHRhKSk7XG5cbiAgICBpZiAoY2hvaWNlLm91dGNvbWUgPT09ICdncmVhdCcpIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnbWVkaWF0ZUdvb2QnKTtcbiAgICAgIHRoaXMucmFkYXIuYnVyc3RDZWxlYnJhdGlvbigpO1xuICAgIH0gZWxzZSBpZiAoY2hvaWNlLm91dGNvbWUgPT09ICdva2F5Jykge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdtZWRpYXRlTWlkJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnbWVkaWF0ZVBvb3InKTtcbiAgICB9XG5cbiAgICB0aGlzLmVsLm1lZENob2ljZXMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbC5tZWRGZWVkYmFjay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsLm1lZEZlZWRiYWNrLmNsYXNzTGlzdC50b2dnbGUoJ3Bvb3InLCBjaG9pY2Uub3V0Y29tZSA9PT0gJ3Bvb3InKTtcblxuICAgIGNvbnN0IGhlYWRUZXh0ID1cbiAgICAgIGNob2ljZS5vdXRjb21lID09PSAnZ3JlYXQnXG4gICAgICAgID8gYFx1MjYwNSBHcmVhdCBNZWRpYXRpb24hICgrJHtjaG9pY2UubW9yYWxlRGVsdGF9JSBNb3JhbGUsICske2Nob2ljZS5xdWFsaXR5RGVsdGF9JSBRdWFsaXR5KWBcbiAgICAgICAgOiBjaG9pY2Uub3V0Y29tZSA9PT0gJ29rYXknXG4gICAgICAgICAgPyBgXHUyNzEzIFdvcmthYmxlIENvbXByb21pc2UgKCske2Nob2ljZS5tb3JhbGVEZWx0YX0lIE1vcmFsZSwgJHtjaG9pY2UucXVhbGl0eURlbHRhID49IDAgPyAnKycgOiAnJ30ke2Nob2ljZS5xdWFsaXR5RGVsdGF9JSBRdWFsaXR5KWBcbiAgICAgICAgICA6IGBcdTI2OTEgQ29hY2hpbmcgT3Bwb3J0dW5pdHkgKCR7Y2hvaWNlLm1vcmFsZURlbHRhfSUgTW9yYWxlKWA7XG5cbiAgICB0aGlzLmVsLm1lZEZlZWRiYWNrSGVhZC50ZXh0Q29udGVudCA9IGhlYWRUZXh0O1xuICAgIHRoaXMuZWwubWVkRmVlZGJhY2tUZXh0LnRleHRDb250ZW50ID0gY2hvaWNlLmV4cGxhbmF0aW9uO1xuICAgIHRoaXMucmVuZGVyUnVubmVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VNZWRpYXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVGcmljdGlvbiA9IG51bGw7XG4gICAgdGhpcy5lbC5tZWRpYXRpb25Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoUHJvamVjdCgpOiB2b2lkIHtcbiAgICBjb25zdCBwcm9qID0gdGhpcy5jdXJyZW50UHJvamVjdCgpO1xuICAgIHRoaXMubW9kZSA9ICdkZWJyaWVmJztcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3ZpY3RvcnknKTtcbiAgICB0aGlzLnJhZGFyLmJ1cnN0Q2VsZWJyYXRpb24oKTtcblxuICAgIGNvbnN0IGF2ZyA9ICh0aGlzLnF1YWxpdHkgKyB0aGlzLm1vcmFsZSkgLyAyO1xuICAgIGNvbnN0IHN0YXJzID0gYXZnID49IDg0ID8gMyA6IGF2ZyA+PSA2OCA/IDIgOiAxO1xuICAgIGNvbnN0IGVhcm5lZCA9IE1hdGgucm91bmQodGhpcy5xdWFsaXR5ICogMyArIHRoaXMubW9yYWxlICogMiArIHN0YXJzICogNTApO1xuICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuICAgIHRoaXMuZWwuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG5cbiAgICBjb25zdCBwcmV2U3RhcnMgPSB0aGlzLnNhdmUuY29tcGxldGVkU3RhcnNbcHJvai5pZF0gfHwgMDtcbiAgICB0aGlzLnNhdmUuY29tcGxldGVkU3RhcnNbcHJvai5pZF0gPSBNYXRoLm1heChwcmV2U3RhcnMsIHN0YXJzKTtcbiAgICB0aGlzLnNhdmUuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG5cbiAgICBsZXQgdW5sb2NrZWROZXh0TGFiZWwgPSAnJztcbiAgICBpZiAodGhpcy5wcm9qZWN0SW5kZXggKyAxIDwgUFJPSkVDVFMubGVuZ3RoKSB7XG4gICAgICBpZiAodGhpcy5zYXZlLnVubG9ja2VkUHJvamVjdEluZGV4IDwgdGhpcy5wcm9qZWN0SW5kZXggKyAxKSB7XG4gICAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZFByb2plY3RJbmRleCA9IHRoaXMucHJvamVjdEluZGV4ICsgMTtcbiAgICAgICAgY29uc3QgbmV4dFByb2ogPSBQUk9KRUNUU1t0aGlzLnByb2plY3RJbmRleCArIDFdO1xuICAgICAgICBpZiAobmV4dFByb2oudW5sb2NrTGFiZWwpIHtcbiAgICAgICAgICB1bmxvY2tlZE5leHRMYWJlbCA9IGBVbmxvY2tlZCBOZXh0OiAke25leHRQcm9qLnRpdGxlfSBcdTIwMTQgJHtuZXh0UHJvai51bmxvY2tMYWJlbH0hYDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHZvaWQgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMucmVuZGVyUHJvamVjdFRhYnMoKTtcblxuICAgIHRoaXMuZWwuZGVicmllZlRpdGxlLnRleHRDb250ZW50ID0gYCR7cHJvai50aXRsZX0gQ29tcGxldGUhYDtcbiAgICB0aGlzLmVsLmRlYnJpZWZTdGFycy50ZXh0Q29udGVudCA9ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKTtcbiAgICB0aGlzLmVsLmRlYnJpZWZRdWFsaXR5LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0aGlzLnF1YWxpdHkpfSVgO1xuICAgIHRoaXMuZWwuZGVicmllZk1vcmFsZS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQodGhpcy5tb3JhbGUpfSVgO1xuICAgIHRoaXMuZWwuZGVicmllZlBvaW50cy50ZXh0Q29udGVudCA9IGArJHtlYXJuZWR9YDtcbiAgICB0aGlzLmVsLmRlYnJpZWZUYWtlYXdheS50ZXh0Q29udGVudCA9IGBSZWFsLUxpZmUgVGFrZWF3YXk6ICR7cHJvai5yZWFsTGlmZVRha2Vhd2F5fWA7XG5cbiAgICBpZiAodW5sb2NrZWROZXh0TGFiZWwpIHtcbiAgICAgIHRoaXMuZWwuZGVicmllZlVubG9jay50ZXh0Q29udGVudCA9IHVubG9ja2VkTmV4dExhYmVsO1xuICAgICAgdGhpcy5lbC5kZWJyaWVmVW5sb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsLmRlYnJpZWZVbmxvY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgY29uc3QgaXNMYXN0ID0gdGhpcy5wcm9qZWN0SW5kZXggPT09IFBST0pFQ1RTLmxlbmd0aCAtIDE7XG4gICAgdGhpcy5lbC5idG5EZWJyaWVmTmV4dC50ZXh0Q29udGVudCA9IGlzTGFzdFxuICAgICAgPyAnUmVwbGF5IEZyb20gUHJvamVjdCAxIFx1MjE5MidcbiAgICAgIDogJ05leHQgUHJvamVjdCBcdTIxOTInO1xuXG4gICAgdGhpcy5lbC5kZWJyaWVmTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR3VpZGVNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsLmd1aWRlTGlzdC5pbm5lckhUTUwgPSBPQ0VBTl9LRVlTLm1hcCgoaykgPT4ge1xuICAgICAgY29uc3QgaW5mbyA9IFRSQUlUX0lORk9ba107XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ3VpZGUtaXRlbVwiIHN0eWxlPVwiYm9yZGVyLWxlZnQtY29sb3I6JHtpbmZvLmNvbG9yfVwiPlxuICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJjb2xvcjoke2luZm8uY29sb3J9XCI+JHtpbmZvLmxldHRlcn0gXHUyMDE0ICR7aW5mby5uYW1lfTwvc3Ryb25nPlxuICAgICAgICAgIDxkaXY+JHtpbmZvLnBsYWluRGVmaW5pdGlvbn08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBwZXJzaXN0U2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHRyYW5zaWVudCBzdG9yYWdlIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLSBTaW11bGF0aW9uIExvb3AgJiBEZXRlcm1pbmlzdGljIHNpbShzZWNvbmRzKSAtLS1cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yYWRhci51cGRhdGUoZHQpO1xuXG4gICAgaWYgKFxuICAgICAgdGhpcy5tb2RlID09PSAncnVubmluZycgJiZcbiAgICAgICF0aGlzLmFjdGl2ZUZyaWN0aW9uICYmXG4gICAgICAhdGhpcy5hY3RpdmVFeHBsYWluZXJJZFxuICAgICkge1xuICAgICAgaWYgKHRoaXMuY2hlY2tpbkNvb2xkb3duID4gMCkge1xuICAgICAgICB0aGlzLmNoZWNraW5Db29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuY2hlY2tpbkNvb2xkb3duIC0gZHQpO1xuICAgICAgICBpZiAodGhpcy5jaGVja2luQ29vbGRvd24gPT09IDApIHRoaXMudXBkYXRlQ2hlY2tpbkJ1dHRvbigpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBwcm9qID0gdGhpcy5jdXJyZW50UHJvamVjdCgpO1xuICAgICAgY29uc3QgYW5hbHlzaXMgPSB0aGlzLmNvbXB1dGVTeW5lcmd5KCk7XG4gICAgICBjb25zdCBjdXJNcyA9IHByb2oubWlsZXN0b25lc1t0aGlzLm1pbGVzdG9uZUluZGV4XTtcblxuICAgICAgaWYgKGN1ck1zKSB7XG4gICAgICAgIGNvbnN0IHRyYWl0U2NvcmUgPSBhbmFseXNpcy5jb21iaW5lZFtjdXJNcy5mb2N1c1RyYWl0XTtcbiAgICAgICAgY29uc3QgdGFyZ2V0U2NvcmUgPSBwcm9qLnRhcmdldHNbY3VyTXMuZm9jdXNUcmFpdF07XG4gICAgICAgIGNvbnN0IHNwZWVkID0gMC4yOCArICh0aGlzLm1vcmFsZSAvIDEwMCkgKiAwLjE0O1xuICAgICAgICB0aGlzLm1pbGVzdG9uZVByb2dyZXNzICs9IGR0ICogc3BlZWQ7XG5cbiAgICAgICAgLy8gVHJpZ2dlciBmcmljdGlvbiBoYWxmd2F5IHRocm91Z2ggc2NoZWR1bGVkIG1pbGVzdG9uZXNcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHRoaXMubWlsZXN0b25lUHJvZ3Jlc3MgPj0gMC41ICYmXG4gICAgICAgICAgdGhpcy5mcmljdGlvblRyaWdnZXJzLmluY2x1ZGVzKHRoaXMubWlsZXN0b25lSW5kZXgpXG4gICAgICAgICkge1xuICAgICAgICAgIHRoaXMuZnJpY3Rpb25UcmlnZ2VycyA9IHRoaXMuZnJpY3Rpb25UcmlnZ2Vycy5maWx0ZXIoXG4gICAgICAgICAgICAobSkgPT4gbSAhPT0gdGhpcy5taWxlc3RvbmVJbmRleCxcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMub3Blbk1lZGlhdGlvbih0aGlzLnBpY2tGcmljdGlvbkV2ZW50KCkpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLm1pbGVzdG9uZVByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICB0aGlzLm1pbGVzdG9uZVByb2dyZXNzID0gMDtcbiAgICAgICAgICBjb25zdCB0cmFpdERlbHRhID0gdHJhaXRTY29yZSA+PSB0YXJnZXRTY29yZSA/IDYgOiAyO1xuICAgICAgICAgIHRoaXMucXVhbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5xdWFsaXR5ICsgdHJhaXREZWx0YSk7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdtaWxlc3RvbmUnKTtcbiAgICAgICAgICB0aGlzLnJhZGFyLmJ1cnN0QXRUcmFpdChjdXJNcy5mb2N1c1RyYWl0KTtcbiAgICAgICAgICB0aGlzLm1pbGVzdG9uZUluZGV4Kys7XG5cbiAgICAgICAgICBpZiAodGhpcy5taWxlc3RvbmVJbmRleCA+PSBwcm9qLm1pbGVzdG9uZXMubGVuZ3RoKSB7XG4gICAgICAgICAgICB0aGlzLnJlbmRlclJ1bm5lclVJKCk7XG4gICAgICAgICAgICB0aGlzLmZpbmlzaFByb2plY3QoKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJSdW5uZXJVSSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmFkYXIucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMubGFzdFRpbWVzdGFtcCkgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IG5vdztcblxuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICBjb25zdCBhbmFseXNpcyA9IHNlbGYuY29tcHV0ZVN5bmVyZ3koKTtcbiAgICAgICAgY29uc3Qgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9XG4gICAgICAgICAgc2VsZi5tb2RlID09PSAndGl0bGUnXG4gICAgICAgICAgICA/ICd0aXRsZSdcbiAgICAgICAgICAgIDogc2VsZi5tb2RlID09PSAnZGVicmllZidcbiAgICAgICAgICAgICAgPyAnZ2FtZW92ZXInXG4gICAgICAgICAgICAgIDogJ3BsYXlpbmcnO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbixcbiAgICAgICAgICBtb2RlOiBzZWxmLm1vZGUsXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgICAgcHJvamVjdEluZGV4OiBzZWxmLnByb2plY3RJbmRleCxcbiAgICAgICAgICBzbG90dGVkQ291bnQ6IHNlbGYuc2xvdHMuZmlsdGVyKChzKSA9PiBzLmNhbmRpZGF0ZUlkICE9PSBudWxsKS5sZW5ndGgsXG4gICAgICAgICAgdGFyZ2V0c01ldDogYW5hbHlzaXMubWV0Q291bnQsXG4gICAgICAgICAgcXVhbGl0eTogTWF0aC5yb3VuZChzZWxmLnF1YWxpdHkpLFxuICAgICAgICAgIG1vcmFsZTogTWF0aC5yb3VuZChzZWxmLm1vcmFsZSksXG4gICAgICAgICAgbWlsZXN0b25lUHJvZ3Jlc3M6IE1hdGgucm91bmQoXG4gICAgICAgICAgICAoKHNlbGYubWlsZXN0b25lSW5kZXggKyBzZWxmLm1pbGVzdG9uZVByb2dyZXNzKSAvIDQpICogMTAwLFxuICAgICAgICAgICksXG4gICAgICAgICAgdHV0b3JpYWxTdGVwOiBzZWxmLnR1dG9yaWFsQWN0aXZlID8gc2VsZi50dXRvcmlhbFN0ZXAgOiAtMSxcbiAgICAgICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBPY2VhblNxdWFkR2FtZSB9IGZyb20gJy4vZ2FtZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gQ29udGludWUgd2l0aCBmYWxsYmFjayBmb250cyBpZiBmb250IGxvYWRpbmcgZmFpbHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBnYW1lID0gbmV3IE9jZWFuU3F1YWRHYW1lKCk7XG4gIGF3YWl0IGdhbWUuaW5pdCgpO1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdiZWZvcmV1bmxvYWQnLCAoKSA9PiB7XG4gICAgZ2FtZS5kaXNwb3NlKCk7XG4gIH0pO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gICAgdm9pZCBib290c3RyYXAoKTtcbiAgfSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3RzdHJhcCgpO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFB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
