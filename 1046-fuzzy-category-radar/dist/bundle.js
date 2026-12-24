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
  var RING_INFO = {
    1: {
      name: "Core Prototype",
      shortName: "CORE",
      fill: "rgba(255, 118, 77, 0.22)",
      stroke: "#E85D3B",
      labelColor: "#B8391B",
      desc: "Classic, first-thing-you-think-of example"
    },
    2: {
      name: "Typical Member",
      shortName: "TYPICAL",
      fill: "rgba(246, 178, 52, 0.18)",
      stroke: "#DE9216",
      labelColor: "#9C6208",
      desc: "Clearly belongs, with a few differences"
    },
    3: {
      name: "Unusual Member",
      shortName: "UNUSUAL",
      fill: "rgba(43, 179, 163, 0.16)",
      stroke: "#219A8C",
      labelColor: "#126E63",
      desc: "Still in the group, but missing classic traits"
    },
    4: {
      name: "Fuzzy Edge",
      shortName: "FUZZY EDGE",
      fill: "rgba(107, 92, 231, 0.14)",
      stroke: "#6B5CE7",
      labelColor: "#4838B8",
      desc: "Debatable boundary case or near-miss!"
    }
  };
  var SCHEMAS = {
    everyday: {
      id: "everyday",
      label: "Everyday Mind Lens",
      shortLabel: "Everyday",
      badgeIcon: "\u{1F9ED}",
      accentColor: "#E85D3B",
      description: "How people naturally picture this category in daily life.",
      ruleSummary: "Center = classic everyday image; Outer = rare or debatable."
    },
    botanical: {
      id: "botanical",
      label: "Botanical Lens",
      shortLabel: "Botanical",
      badgeIcon: "\u{1F33F}",
      accentColor: "#1E9B78",
      description: "Plant-science rule: grows from a flower and holds seeds.",
      ruleSummary: "Science rule: Has seeds from a flower? It moves toward the Center!"
    },
    culinary: {
      id: "culinary",
      label: "Culinary Lens",
      shortLabel: "Culinary",
      badgeIcon: "\u{1F373}",
      accentColor: "#D95A3A",
      description: "Kitchen rule: sweet & juicy snacks vs. savory cooking veggies.",
      ruleSummary: "Kitchen rule: Sweet fruit snacks at Center; savory veggies at Fuzzy Edge!"
    },
    classic_sandwich: {
      id: "classic_sandwich",
      label: "Classic Lunchbox Lens",
      shortLabel: "Classic",
      badgeIcon: "\u{1F96A}",
      accentColor: "#D97B1E",
      description: "Traditional rule: two separate slices of bread with filling.",
      ruleSummary: "Classic rule: Two flat bread slices = Core; folded buns/wraps = Fuzzy Edge!"
    },
    structural_sandwich: {
      id: "structural_sandwich",
      label: "Structural Food Lens",
      shortLabel: "Structural",
      badgeIcon: "\u{1F4D0}",
      accentColor: "#6B5CE7",
      description: "Shape rule: any savory filling cradled by bread or dough.",
      ruleSummary: "Structure rule: Bread/bun holding filling = closer to Center!"
    }
  };
  var CONCEPTS = {
    prototype: {
      id: "prototype",
      badge: "CONCEPT 1 \u2022 COGNITIVE SEMANTICS",
      title: "Welcome, Semantics Cartographer!",
      term: "Prototype",
      definition: 'A Prototype is the most classic, "first-thing-that-pops-into-your-head" example of a category.',
      example: 'When someone says "Bird", most people picture a Robin before a Penguin\u2014so Robin sits right on the Center Bullseye!',
      realWorldConnection: "Understanding prototypes explains why dictionaries feel stiff while human brains sort new things effortlessly.",
      buttonLabel: "Let\u2019s Map Robin!"
    },
    fuzzy_boundary: {
      id: "fuzzy_boundary",
      badge: "CONCEPT 2 \u2022 EDGE CASES",
      title: "Meet the Fuzzy Boundary!",
      term: "Fuzzy Boundary",
      definition: "A Fuzzy Boundary is the blurry outer rim of a category where items share some traits, causing friendly debates.",
      example: "A Bat has wings and flies at night like a bird, even though it is a mammal\u2014so it lands on Ring 4 (Fuzzy Edge)!",
      realWorldConnection: "Scientists, chefs, and even judges argue over fuzzy boundaries when writing laws or organizing libraries.",
      buttonLabel: "Plot the Edge Case!"
    },
    field_guide: {
      id: "field_guide",
      badge: "TOOL UNLOCKED \u2022 REFERENCE",
      title: "Prototype Field Guide Unlocked!",
      term: "Category Traits",
      definition: "Instead of one strict yes/no rule, categories work like a bundle of family traits. The more classic traits an item has, the closer to the center it sits.",
      example: "Open the Field Guide anytime to inspect an item\u2019s traits and review vocabulary terms.",
      realWorldConnection: "Designers and researchers use field guides and taxonomy cards to keep complex information clear.",
      buttonLabel: "Start Furniture Map!"
    },
    mapping_log: {
      id: "mapping_log",
      badge: "TOOL UNLOCKED \u2022 ANALYTICS",
      title: "Accuracy & Mapping Log Unlocked!",
      term: "Semantic Mapping",
      definition: "Your Mapping Log tracks every item you plot, your bullseye accuracy, and the reasoning behind each ring.",
      example: "Does an Elevator count as a Vehicle? Check your Mapping Log after plotting to review tricky cases!",
      realWorldConnection: "Data scientists and linguists log classification decisions to spot patterns and improve AI search engines.",
      buttonLabel: "Start Vehicle Map!"
    },
    schema: {
      id: "schema",
      badge: "CONCEPT 3 \u2022 SHIFTING LENSES",
      title: "Botanical vs. Culinary Schemas!",
      term: "Schema",
      definition: "A Schema is the mental rulebook or lens you use to organize information. Switch the lens, and the exact same item changes rings!",
      example: "A Tomato is a Core Fruit under the Botanical (science) lens because it has seeds\u2014but a Fuzzy Edge under the Culinary (kitchen) lens because we put it in savory pasta sauce!",
      realWorldConnection: "Use the Schema Switcher tool to flip lenses and see how scientists and chefs classify the same foods differently.",
      buttonLabel: "Try the Schema Switcher!"
    },
    schema_clash: {
      id: "schema_clash",
      badge: "CONCEPT 4 \u2022 RAPID ADAPTATION",
      title: "Schema-Clash Event Incoming!",
      term: "Schema-Clash",
      definition: "A Schema-Clash happens when the active rulebook suddenly swaps mid-task\u2014testing how fast your brain can switch perspectives!",
      example: "Is a Hot Dog a Sandwich? Under the Classic Lunchbox lens it\u2019s a Fuzzy Edge\u2014under the Structural Bread+Filling lens it leaps inward! Watch the top banner for 2x Bonus Stars.",
      realWorldConnection: "Switching mental lenses quickly is a real-world superpower called cognitive flexibility!",
      buttonLabel: "Bring on the Clash!"
    }
  };
  var ITEMS = {
    // === BIRDS / CREATURES ===
    robin: {
      id: "robin",
      name: "Robin",
      icon: "robin",
      category: "Bird",
      hint: "Small, feathered, sings, builds nests, and flies everywhere.",
      traits: ["Flies well", "Feathers & beak", "Sings", "Builds tree nests"],
      targets: { everyday: 1 },
      explanations: {
        everyday: 'Bullseye! Robins have every classic "Bird" trait, making them the textbook prototype.'
      }
    },
    sparrow: {
      id: "sparrow",
      name: "Sparrow",
      icon: "sparrow",
      category: "Bird",
      hint: "Tiny everyday songbird perched on branches and sidewalks.",
      traits: ["Flies well", "Small & nimble", "Chirps", "Feathered"],
      targets: { everyday: 1 },
      explanations: {
        everyday: "Spot on! Like the robin, a sparrow sits right in the Core Prototype ring of Bird."
      }
    },
    eagle: {
      id: "eagle",
      name: "Eagle",
      icon: "eagle",
      category: "Bird",
      hint: "Huge soaring bird of prey\u2014definitely a bird, just bigger and fiercer.",
      traits: ["Soars high", "Large wingspan", "Sharp talons", "Feathered"],
      targets: { everyday: 2 },
      explanations: {
        everyday: "Eagles are typical birds, sitting just outside the small songbird core."
      }
    },
    duck: {
      id: "duck",
      name: "Duck",
      icon: "duck",
      category: "Bird",
      hint: "Flies and has feathers, but spends lots of time swimming with webbed feet.",
      traits: ["Swims & flies", "Webbed feet", "Flat bill", "Waterfowl"],
      targets: { everyday: 2 },
      explanations: {
        everyday: "Ducks are clearly birds, though swimming and webbed feet put them in Ring 2 (Typical)."
      }
    },
    ostrich: {
      id: "ostrich",
      name: "Ostrich",
      icon: "ostrich",
      category: "Bird",
      hint: "Giant runner with feathers, but way too heavy to fly!",
      traits: ["Cannot fly", "Runs fast", "Huge eggs", "Feathered"],
      targets: { everyday: 3 },
      explanations: {
        everyday: "Ostriches are real birds, but being giant and flightless puts them in Ring 3 (Unusual)."
      }
    },
    penguin: {
      id: "penguin",
      name: "Penguin",
      icon: "penguin",
      category: "Bird",
      hint: "Waddles on ice and swims like a fish\u2014wings act like flippers!",
      traits: ["Cannot fly", "Expert swimmer", "Tuxedo feathers", "Lays eggs"],
      targets: { everyday: 3 },
      explanations: {
        everyday: "Penguins are birds, yet swimming instead of flying makes them an Unusual Member (Ring 3)."
      }
    },
    bat: {
      id: "bat",
      name: "Bat",
      icon: "bat",
      category: "Bird",
      hint: "Flies through the night sky with wings\u2014wait, it has fur, not feathers!",
      traits: ["Flies at night", "Leathery wings", "Mammal (fur)", "No beak"],
      targets: { everyday: 4 },
      explanations: {
        everyday: "Classic Fuzzy Edge! Bats fly like birds, which tricks our brains\u2014but they are mammals."
      }
    },
    // === FURNITURE ===
    chair: {
      id: "chair",
      name: "Wooden Chair",
      icon: "chair",
      category: "Furniture",
      hint: "Four legs, a backrest, and a seat\u2014found in almost every room.",
      traits: ["For sitting", "4 legs & backrest", "Indoor staple", "Solid frame"],
      targets: { everyday: 1 },
      explanations: {
        everyday: 'Wooden Chair is the #1 prototype people picture when they hear "Furniture"!'
      }
    },
    sofa: {
      id: "sofa",
      name: "Sofa",
      icon: "sofa",
      category: "Furniture",
      hint: "Big cozy centerpiece of the living room.",
      traits: ["Cushioned seating", "Living room anchor", "Heavy & sturdy"],
      targets: { everyday: 1 },
      explanations: {
        everyday: "Sofas are Core Prototypes of home furniture\u2014large, cushioned, and built for gathering."
      }
    },
    table: {
      id: "table",
      name: "Dining Table",
      icon: "table",
      category: "Furniture",
      hint: "Flat wooden surface on four legs for meals and homework.",
      traits: ["Flat surface", "Four legs", "Daily use", "Wood frame"],
      targets: { everyday: 2 },
      explanations: {
        everyday: "Dining Tables are classic Typical Furniture\u2014right next to chairs and sofas."
      }
    },
    stool: {
      id: "stool",
      name: "Bar Stool",
      icon: "stool",
      category: "Furniture",
      hint: "A tall seat with no backrest or armrests.",
      traits: ["Seat only", "No backrest", "Tall legs"],
      targets: { everyday: 2 },
      explanations: {
        everyday: "A Bar Stool is clearly furniture (Typical), just simpler than a full chair."
      }
    },
    beanbag: {
      id: "beanbag",
      name: "Beanbag",
      icon: "beanbag",
      category: "Furniture",
      hint: "Squishy fabric sack you sink into\u2014no legs or wooden frame!",
      traits: ["No legs", "Soft & shapeless", "Casual seating"],
      targets: { everyday: 3 },
      explanations: {
        everyday: "Beanbags let you sit, but lacking legs or a rigid frame makes them Unusual Furniture."
      }
    },
    cushion: {
      id: "cushion",
      name: "Floor Cushion",
      icon: "cushion",
      category: "Furniture",
      hint: "Is a thick pillow on the rug really furniture, or just bedding?",
      traits: ["Soft pillow", "Sits on floor", "Borderline decor"],
      targets: { everyday: 4 },
      explanations: {
        everyday: "Floor Cushions sit right on the Fuzzy Edge between furniture and soft decor!"
      }
    },
    lamp: {
      id: "lamp",
      name: "Desk Lamp",
      icon: "lamp",
      category: "Furniture",
      hint: "Plugs into the wall to give light\u2014furniture or electrical appliance?",
      traits: ["Needs electricity", "Gives light", "Sits on a desk"],
      targets: { everyday: 4 },
      explanations: {
        everyday: "Desk Lamps live on the Fuzzy Edge\u2014some stores call them furniture, others call them lighting!"
      }
    },
    // === VEHICLES ===
    car: {
      id: "car",
      name: "Car",
      icon: "car",
      category: "Vehicle",
      hint: "Four wheels, steering wheel, engine, and drives on roads.",
      traits: ["4 wheels", "Engine powered", "Carries passengers", "Road travel"],
      targets: { everyday: 1 },
      explanations: {
        everyday: "Car is the Core Prototype of Vehicle\u2014almost everyone pictures a car first!"
      }
    },
    bus: {
      id: "bus",
      name: "School Bus",
      icon: "bus",
      category: "Vehicle",
      hint: "Big yellow road vehicle carrying lots of passengers.",
      traits: ["Wheels & engine", "Public transit", "Drives on roads"],
      targets: { everyday: 1 },
      explanations: {
        everyday: "Buses share almost every core vehicle trait\u2014engine, wheels, steering, and roads."
      }
    },
    bicycle: {
      id: "bicycle",
      name: "Bicycle",
      icon: "bicycle",
      category: "Vehicle",
      hint: "Two wheels and handlebars, powered by your own pedals!",
      traits: ["2 wheels", "Human-powered", "Road/path travel"],
      targets: { everyday: 2 },
      explanations: {
        everyday: "Bicycles are Typical Vehicles\u2014no engine, yet clearly built for wheeled transportation."
      }
    },
    airplane: {
      id: "airplane",
      name: "Airplane",
      icon: "airplane",
      category: "Vehicle",
      hint: "Carries travelers across continents through the sky.",
      traits: ["Flies in air", "Jet engines", "Long-distance travel"],
      targets: { everyday: 2 },
      explanations: {
        everyday: "Airplanes are Typical Vehicles\u2014different medium (sky), same core travel purpose."
      }
    },
    skateboard: {
      id: "skateboard",
      name: "Skateboard",
      icon: "skateboard",
      category: "Vehicle",
      hint: "A wooden deck with four tiny wheels\u2014toy, sports gear, or vehicle?",
      traits: ["4 small wheels", "Foot-pushed", "Sport & short trips"],
      targets: { everyday: 3 },
      explanations: {
        everyday: "Skateboards move you along sidewalks, placing them in Unusual Vehicle (Ring 3)."
      }
    },
    submarine: {
      id: "submarine",
      name: "Submarine",
      icon: "submarine",
      category: "Vehicle",
      hint: "Dives deep beneath the ocean waves with a crew inside.",
      traits: ["Underwater craft", "No wheels", "Specialized crew"],
      targets: { everyday: 3 },
      explanations: {
        everyday: "Submarines are real vehicles, but diving underwater makes them an Unusual Member."
      }
    },
    elevator: {
      id: "elevator",
      name: "Elevator",
      icon: "elevator",
      category: "Vehicle",
      hint: "Carries people up and down inside a building\u2014no wheels, no steering!",
      traits: ["Moves vertically", "Inside buildings", "No steering wheel"],
      targets: { everyday: 4 },
      explanations: {
        everyday: 'Classic Fuzzy Edge! Elevators transport people every day, yet rarely feel like a "vehicle".'
      }
    },
    // === FRUIT: BOTANICAL vs CULINARY ===
    apple: {
      id: "apple",
      name: "Apple",
      icon: "apple",
      category: "Fruit",
      hint: "Sweet, crisp, grows on trees, and has seeds in its core.",
      traits: ["Sweet & crisp", "Seeds inside", "Grows from blossom"],
      targets: { botanical: 1, culinary: 1 },
      explanations: {
        botanical: "Apple is a Core Fruit in botany\u2014it develops directly from an apple blossom with seeds.",
        culinary: "Apple is also a Core Fruit in the kitchen\u2014sweet, juicy, and great in pies!"
      }
    },
    banana: {
      id: "banana",
      name: "Banana",
      icon: "banana",
      category: "Fruit",
      hint: "Sweet yellow snack; botanists actually call it a berry!",
      traits: ["Sweet snack", "Peelable skin", "Botanical berry"],
      targets: { botanical: 2, culinary: 1 },
      explanations: {
        botanical: "In botany, bananas are Typical fruits (technically berries with tiny soft seeds!).",
        culinary: "In the kitchen, bananas are a Core Fruit prototype\u2014sweet and loved in smoothies."
      }
    },
    strawberry: {
      id: "strawberry",
      name: "Strawberry",
      icon: "strawberry",
      category: "Fruit",
      hint: "Sweet red dessert favorite\u2014but its seeds are on the OUTSIDE!",
      traits: ["Sweet & juicy", "Seeds on outside", "Aggregate accessory fruit"],
      targets: { botanical: 3, culinary: 1 },
      explanations: {
        botanical: "Plot twist! Botanically, strawberries are Unusual accessory fruits\u2014the tiny dots are the real fruits!",
        culinary: "In the Culinary lens, strawberries are a Core Fruit\u2014sweet, bright, and classic in desserts!"
      }
    },
    tomato: {
      id: "tomato",
      name: "Tomato",
      icon: "tomato",
      category: "Fruit",
      hint: "Grows from a flower full of seeds\u2014yet we slice it for pizza and salsa!",
      traits: ["Grows from flower", "Packed with seeds", "Savory flavor"],
      targets: { botanical: 1, culinary: 4 },
      explanations: {
        botanical: "Under the Botanical lens, Tomato is a Core Fruit (a true berry grown from a flower)!",
        culinary: "Under the Culinary lens, Tomato jumps to Fuzzy Edge\u2014chefs treat it as a savory vegetable!"
      }
    },
    avocado: {
      id: "avocado",
      name: "Avocado",
      icon: "avocado",
      category: "Fruit",
      hint: "Creamy green guacamole star with one giant pit inside.",
      traits: ["One big seed", "Creamy & savory", "Single-seeded berry"],
      targets: { botanical: 2, culinary: 3 },
      explanations: {
        botanical: "Botanically, an Avocado is a Typical fruit\u2014specifically a large single-seeded berry!",
        culinary: "In the kitchen, its creamy savory taste makes Avocado an Unusual fruit (Ring 3)."
      }
    },
    cucumber: {
      id: "cucumber",
      name: "Cucumber",
      icon: "cucumber",
      category: "Fruit",
      hint: "Crunchy green salad staple\u2014look inside and you\u2019ll see rows of seeds!",
      traits: ["Rows of seeds", "Grows from flower", "Crisp salad veggie"],
      targets: { botanical: 2, culinary: 4 },
      explanations: {
        botanical: "Botanically, Cucumber is a Typical fruit (same melon family as watermelon)!",
        culinary: "In the Culinary lens, Cucumber sits on the Fuzzy Edge\u2014almost everyone cooks it as a vegetable."
      }
    },
    peanut: {
      id: "peanut",
      name: "Peanut",
      icon: "peanut",
      category: "Fruit",
      hint: "Crunchy snack pod that grows underground\u2014a legume, not a sweet fruit!",
      traits: ["Dry seed pod", "Grows underground", "Savory/salty snack"],
      targets: { botanical: 3, culinary: 4 },
      explanations: {
        botanical: "Botanically, a peanut shell is an Unusual dry fruit (a legume pod) holding seeds!",
        culinary: "In the kitchen, peanuts are on the Fuzzy Edge of fruit\u2014we treat them as savory nuts!"
      }
    },
    // === SANDWICHES & SCHEMA CLASH ===
    club_sandwich: {
      id: "club_sandwich",
      name: "Club Sandwich",
      icon: "club_sandwich",
      category: "Sandwich",
      hint: "Toasted bread slices stacked with lettuce, tomato, and filling.",
      traits: ["Two bread slices", "Layered filling", "Handheld lunch"],
      targets: { classic_sandwich: 1, structural_sandwich: 1 },
      explanations: {
        classic_sandwich: "Bullseye! Stacked slices of bread with filling is the Core Prototype of Sandwich.",
        structural_sandwich: "Core Prototype in both lenses\u2014classic layered bread holding a savory filling!"
      }
    },
    burger: {
      id: "burger",
      name: "Burger",
      icon: "burger",
      category: "Sandwich",
      hint: "A hot patty tucked between a top bun and a bottom bun.",
      traits: ["Top & bottom bun", "Hot savory patty", "Handheld"],
      targets: { classic_sandwich: 2, structural_sandwich: 1 },
      explanations: {
        classic_sandwich: "A Burger uses a round bun instead of sliced loaf bread, putting it in Typical (Ring 2).",
        structural_sandwich: "Structurally, two pieces of bread around a filling = Core Prototype (Ring 1)!"
      }
    },
    hotdog: {
      id: "hotdog",
      name: "Hot Dog",
      icon: "hotdog",
      category: "Sandwich",
      hint: "The internet\u2019s favorite debate: a frankfurter inside ONE hinged bun!",
      traits: ["Single hinged bun", "Open top", "Handheld meat"],
      targets: { classic_sandwich: 4, structural_sandwich: 2 },
      explanations: {
        classic_sandwich: "Classic Lunchbox Lens: One hinged bun puts Hot Dog right on the Fuzzy Edge (Ring 4)!",
        structural_sandwich: "Structural Lens: Bread cradling a savory filling moves Hot Dog inward to Typical (Ring 2)!"
      }
    },
    taco: {
      id: "taco",
      name: "Taco",
      icon: "taco",
      category: "Sandwich",
      hint: "A folded corn or flour tortilla cradling crunchy toppings.",
      traits: ["Folded tortilla", "U-shaped shell", "Savory filling"],
      targets: { classic_sandwich: 4, structural_sandwich: 3 },
      explanations: {
        classic_sandwich: "Under Classic rules, a folded tortilla is firmly on the Fuzzy Edge (Ring 4).",
        structural_sandwich: "Under Structural rules, a folded wrap around filling sits at Unusual (Ring 3)."
      }
    },
    burrito: {
      id: "burrito",
      name: "Burrito",
      icon: "burrito",
      category: "Sandwich",
      hint: "Filling completely rolled and sealed inside a warm tortilla.",
      traits: ["Fully wrapped", "Tortilla exterior", "Handheld meal"],
      targets: { classic_sandwich: 4, structural_sandwich: 3 },
      explanations: {
        classic_sandwich: "Classic rules put sealed wraps on the Fuzzy Edge\u2014not two slices of bread!",
        structural_sandwich: "Structurally, dough completely enclosing filling makes it an Unusual cousin (Ring 3)."
      }
    },
    pizza: {
      id: "pizza",
      name: "Pizza Slice",
      icon: "pizza",
      category: "Sandwich",
      hint: "Crust only on the bottom, toppings open on top\u2014unless you fold it!",
      traits: ["Flat dough base", "Open-faced", "Baked cheese"],
      targets: { classic_sandwich: 4, structural_sandwich: 4 },
      explanations: {
        classic_sandwich: "Open-faced crust with melted toppings stays on the Fuzzy Edge (Ring 4)!",
        structural_sandwich: "Even structurally, toppings sit only on one side\u2014so Pizza stays on the Fuzzy Edge!"
      }
    }
  };
  var LEVELS = [
    {
      id: "birds",
      number: 1,
      title: "Map 1: What Makes a Bird?",
      categoryLabel: "Category: BIRD",
      centerLabel: "BIRD",
      subtitle: 'Drag each creature onto the ring that matches how "bird-like" it feels.',
      defaultSchema: "everyday",
      availableSchemas: ["everyday"],
      items: ["robin", "penguin", "bat", "sparrow", "eagle", "duck", "ostrich"],
      hasTutorial: true,
      introConcept: "prototype"
    },
    {
      id: "furniture",
      number: 2,
      title: "Map 2: Everyday Furniture",
      categoryLabel: "Category: FURNITURE",
      centerLabel: "FURNITURE",
      subtitle: "From wooden chairs to squishy beanbags\u2014map the furniture spectrum.",
      defaultSchema: "everyday",
      availableSchemas: ["everyday"],
      items: ["chair", "sofa", "table", "stool", "beanbag", "cushion", "lamp"],
      unlocksTool: "field_guide",
      introConcept: "field_guide"
    },
    {
      id: "vehicles",
      number: 3,
      title: "Map 3: What Counts as a Vehicle?",
      categoryLabel: "Category: VEHICLE",
      centerLabel: "VEHICLE",
      subtitle: "Test how wheels, engines, and direction shape our mental map of vehicles.",
      defaultSchema: "everyday",
      availableSchemas: ["everyday"],
      items: ["car", "bus", "bicycle", "airplane", "skateboard", "submarine", "elevator"],
      unlocksTool: "mapping_log",
      introConcept: "mapping_log"
    },
    {
      id: "food_schemas",
      number: 4,
      title: "Map 4: Botanical vs. Culinary Fruit",
      categoryLabel: "Category: FRUIT",
      centerLabel: "FRUIT",
      subtitle: "Use the Schema Switcher! Notice how Tomato & Cucumber move between lenses.",
      defaultSchema: "botanical",
      availableSchemas: ["botanical", "culinary"],
      items: ["apple", "tomato", "cucumber", "strawberry", "avocado", "banana", "peanut"],
      unlocksTool: "schema_switcher",
      introConcept: "schema"
    },
    {
      id: "sandwich_clash",
      number: 5,
      title: "Map 5: The Sandwich Schema-Clash!",
      categoryLabel: "Category: SANDWICH",
      centerLabel: "SANDWICH",
      subtitle: "Is a Hot Dog a sandwich? Watch for Schema-Clash swaps for 2\xD7 Bonus Stars!",
      defaultSchema: "classic_sandwich",
      availableSchemas: ["classic_sandwich", "structural_sandwich"],
      items: ["club_sandwich", "burger", "hotdog", "taco", "burrito", "pizza"],
      introConcept: "schema_clash",
      enableSchemaClash: true,
      clashSchemas: ["classic_sandwich", "structural_sandwich"]
    }
  ];
  var GLOSSARY_TERMS = [
    {
      term: "Prototype",
      plain: "The most classic, central example that pops into your head first.",
      example: "Robin for Bird, Wooden Chair for Furniture, Car for Vehicle."
    },
    {
      term: "Fuzzy Boundary",
      plain: "The blurry outer edge where an item shares some traits and sparks debate.",
      example: "A Bat flies like a bird, and an Elevator moves people like a vehicle!"
    },
    {
      term: "Schema",
      plain: "The mental lens or rulebook you use to sort things in a given moment.",
      example: "Botanical Schema (seeds from flowers) vs. Culinary Schema (sweet vs. savory)."
    },
    {
      term: "Schema-Clash",
      plain: "When two rulebooks collide or swap quickly, forcing your brain to re-sort.",
      example: "Hot Dog jumps from Fuzzy Edge to Typical when switching from Classic to Structural!"
    }
  ];

  // src/icons.ts
  var INK = "#243046";
  function circle(ctx, x, y, r, fill, stroke = true) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  function roundRect(ctx, x, y, w, h, r, fill, stroke = true) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  function drawItemIcon(ctx, iconId, cx, cy, size) {
    ctx.save();
    ctx.translate(cx, cy);
    const s = size / 64;
    ctx.scale(s, s);
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    switch (iconId) {
      case "robin": {
        ctx.fillStyle = "#5C4338";
        ctx.beginPath();
        ctx.moveTo(-14, 4);
        ctx.lineTo(-27, 13);
        ctx.lineTo(-22, 18);
        ctx.lineTo(-10, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-2, 16);
        ctx.lineTo(-4, 24);
        ctx.moveTo(6, 16);
        ctx.lineTo(8, 24);
        ctx.stroke();
        ctx.fillStyle = "#6E5042";
        ctx.beginPath();
        ctx.ellipse(0, 4, 17, 13, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#F05B3E";
        ctx.beginPath();
        ctx.ellipse(6, 7, 10, 8.5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        circle(ctx, 11, -8, 9, "#5C4338");
        ctx.fillStyle = "#F7B733";
        ctx.beginPath();
        ctx.moveTo(19, -9);
        ctx.lineTo(27, -6);
        ctx.lineTo(19, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, 14, -10, 2, "#FFFFFF", false);
        circle(ctx, 14.5, -10, 1.1, INK, false);
        break;
      }
      case "sparrow": {
        ctx.fillStyle = "#8F6A4A";
        ctx.beginPath();
        ctx.moveTo(-13, 3);
        ctx.lineTo(-25, 10);
        ctx.lineTo(-21, 16);
        ctx.lineTo(-9, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#C49A6C";
        ctx.beginPath();
        ctx.ellipse(0, 4, 16, 12, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#7D5A3B";
        ctx.beginPath();
        ctx.ellipse(-2, 5, 9, 5.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        circle(ctx, 11, -7, 8.5, "#A67C52");
        ctx.fillStyle = "#EAB34B";
        ctx.beginPath();
        ctx.moveTo(19, -8);
        ctx.lineTo(25, -5);
        ctx.lineTo(18, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, 13.5, -8.5, 1.8, INK, false);
        break;
      }
      case "eagle": {
        ctx.fillStyle = "#6B472E";
        ctx.beginPath();
        ctx.moveTo(-27, -4);
        ctx.quadraticCurveTo(-14, -18, 0, -4);
        ctx.quadraticCurveTo(14, -18, 27, -4);
        ctx.quadraticCurveTo(16, 12, 0, 8);
        ctx.quadraticCurveTo(-16, 12, -27, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, 0, -8, 8.5, "#FFFDF7");
        ctx.fillStyle = "#F7B733";
        ctx.beginPath();
        ctx.moveTo(5, -9);
        ctx.quadraticCurveTo(14, -9, 13, -2);
        ctx.lineTo(6, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, 3, -10, 1.8, INK, false);
        break;
      }
      case "duck": {
        ctx.fillStyle = "#F7D24B";
        ctx.beginPath();
        ctx.ellipse(-2, 7, 17, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#E8B82E";
        ctx.beginPath();
        ctx.ellipse(-4, 7, 9, 5.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        circle(ctx, 11, -8, 9, "#2A9D6F");
        roundRect(ctx, 17, -9, 10, 5.5, 2.5, "#F28A2E");
        circle(ctx, 13, -10, 1.8, INK, false);
        ctx.strokeStyle = "#3DA9D9";
        ctx.beginPath();
        ctx.moveTo(-20, 19);
        ctx.quadraticCurveTo(-10, 15, 0, 19);
        ctx.quadraticCurveTo(10, 23, 20, 19);
        ctx.stroke();
        break;
      }
      case "ostrich": {
        ctx.beginPath();
        ctx.moveTo(-5, 9);
        ctx.lineTo(-8, 25);
        ctx.moveTo(3, 9);
        ctx.lineTo(6, 25);
        ctx.stroke();
        ctx.fillStyle = "#3B4252";
        ctx.beginPath();
        ctx.ellipse(-4, 4, 14, 10, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        circle(ctx, -17, 3, 5, "#FFFDF7");
        ctx.strokeStyle = "#E8B4A0";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.quadraticCurveTo(12, -10, 11, -18);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        circle(ctx, 12, -20, 5.5, "#E8B4A0");
        ctx.fillStyle = "#F5A623";
        ctx.beginPath();
        ctx.moveTo(17, -21);
        ctx.lineTo(24, -19);
        ctx.lineTo(17, -17);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, 13.5, -21, 1.3, INK, false);
        break;
      }
      case "penguin": {
        roundRect(ctx, -11, 18, 9, 5, 2.5, "#F28A2E");
        roundRect(ctx, 2, 18, 9, 5, 2.5, "#F28A2E");
        ctx.fillStyle = "#2B3A4E";
        ctx.beginPath();
        ctx.ellipse(0, 2, 14, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFDF7";
        ctx.beginPath();
        ctx.ellipse(0, 5, 9, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2B3A4E";
        ctx.beginPath();
        ctx.ellipse(-15, 2, 4, 10, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(15, 2, 4, 10, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#F5A623";
        ctx.beginPath();
        ctx.moveTo(-4, -7);
        ctx.lineTo(4, -7);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, -5, -10, 1.8, "#FFFDF7", false);
        circle(ctx, 5, -10, 1.8, "#FFFDF7", false);
        break;
      }
      case "bat": {
        ctx.fillStyle = "#5F4B8B";
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(-14, -18, -27, -6);
        ctx.quadraticCurveTo(-20, 2, -16, 8);
        ctx.quadraticCurveTo(-11, 2, -6, 8);
        ctx.lineTo(6, 8);
        ctx.quadraticCurveTo(11, 2, 16, 8);
        ctx.quadraticCurveTo(20, 2, 27, -6);
        ctx.quadraticCurveTo(14, -18, 0, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#47366B";
        ctx.beginPath();
        ctx.moveTo(-6, -9);
        ctx.lineTo(-9, -19);
        ctx.lineTo(-1, -12);
        ctx.moveTo(6, -9);
        ctx.lineTo(9, -19);
        ctx.lineTo(1, -12);
        ctx.fill();
        ctx.stroke();
        circle(ctx, 0, -3, 8.5, "#47366B");
        circle(ctx, -3, -4, 1.8, "#FFE169", false);
        circle(ctx, 3, -4, 1.8, "#FFE169", false);
        break;
      }
      case "chair": {
        ctx.beginPath();
        ctx.moveTo(-12, 4);
        ctx.lineTo(-12, 23);
        ctx.moveTo(12, 4);
        ctx.lineTo(12, 23);
        ctx.moveTo(-12, -21);
        ctx.lineTo(-12, 4);
        ctx.stroke();
        roundRect(ctx, -14, -21, 28, 12, 3, "#D18A4B");
        roundRect(ctx, -16, 1, 32, 7, 3, "#B56E34");
        break;
      }
      case "sofa": {
        roundRect(ctx, -22, -12, 44, 18, 6, "#3B9E8C");
        roundRect(ctx, -20, 2, 20, 12, 4, "#4FB8A5");
        roundRect(ctx, 0, 2, 20, 12, 4, "#4FB8A5");
        roundRect(ctx, -26, -3, 8, 18, 4, "#2F8273");
        roundRect(ctx, 18, -3, 8, 18, 4, "#2F8273");
        roundRect(ctx, -21, 15, 5, 6, 1, "#7A4E2D");
        roundRect(ctx, 16, 15, 5, 6, 1, "#7A4E2D");
        break;
      }
      case "table": {
        roundRect(ctx, -20, -2, 5, 22, 1.5, "#9E6234");
        roundRect(ctx, 15, -2, 5, 22, 1.5, "#9E6234");
        roundRect(ctx, -26, -9, 52, 9, 3, "#D6955B");
        break;
      }
      case "stool": {
        ctx.beginPath();
        ctx.moveTo(-10, -8);
        ctx.lineTo(-14, 22);
        ctx.moveTo(10, -8);
        ctx.lineTo(14, 22);
        ctx.moveTo(-12, 10);
        ctx.lineTo(12, 10);
        ctx.stroke();
        roundRect(ctx, -16, -15, 32, 9, 4.5, "#E07A5F");
        break;
      }
      case "beanbag": {
        ctx.fillStyle = "#F28F3B";
        ctx.beginPath();
        ctx.moveTo(-22, 16);
        ctx.quadraticCurveTo(-24, -4, -12, -14);
        ctx.quadraticCurveTo(0, -20, 12, -12);
        ctx.quadraticCurveTo(24, -2, 22, 16);
        ctx.quadraticCurveTo(0, 22, -22, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-10, -2);
        ctx.quadraticCurveTo(0, 5, 11, -1);
        ctx.stroke();
        break;
      }
      case "cushion": {
        ctx.fillStyle = "#8B7AE8";
        ctx.beginPath();
        ctx.moveTo(-22, -4);
        ctx.quadraticCurveTo(0, -14, 22, -4);
        ctx.quadraticCurveTo(26, 5, 22, 14);
        ctx.quadraticCurveTo(0, 22, -22, 14);
        ctx.quadraticCurveTo(-26, 5, -22, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, 0, 5, 3.2, "#FFE066");
        break;
      }
      case "lamp": {
        roundRect(ctx, -12, 15, 24, 6, 3, "#4E5D78");
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(-8, 0);
        ctx.lineTo(4, -12);
        ctx.stroke();
        ctx.fillStyle = "#F7C948";
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(16, -10);
        ctx.lineTo(12, 1);
        ctx.lineTo(-4, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#F5A623";
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(20, 4);
        ctx.moveTo(9, 4);
        ctx.lineTo(12, 10);
        ctx.stroke();
        break;
      }
      case "car": {
        ctx.fillStyle = "#E85D4A";
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(-10, -13);
        ctx.lineTo(10, -13);
        ctx.lineTo(16, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#BEE9F7";
        ctx.beginPath();
        ctx.moveTo(-11, -1);
        ctx.lineTo(-7, -9);
        ctx.lineTo(7, -9);
        ctx.lineTo(11, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        roundRect(ctx, -25, -1, 50, 15, 5, "#E85D4A");
        circle(ctx, -14, 14, 6.5, "#323E52");
        circle(ctx, 14, 14, 6.5, "#323E52");
        circle(ctx, -14, 14, 2.5, "#D8E2EC", false);
        circle(ctx, 14, 14, 2.5, "#D8E2EC", false);
        break;
      }
      case "bus": {
        roundRect(ctx, -25, -14, 50, 28, 5, "#F5B82E");
        roundRect(ctx, -20, -9, 10, 9, 2, "#BEE9F7");
        roundRect(ctx, -7, -9, 10, 9, 2, "#BEE9F7");
        roundRect(ctx, 6, -9, 13, 9, 2, "#BEE9F7");
        circle(ctx, -14, 15, 6, "#323E52");
        circle(ctx, 14, 15, 6, "#323E52");
        break;
      }
      case "bicycle": {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-15, 11, 9.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(15, 11, 9.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#2BB3A3";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-15, 11);
        ctx.lineTo(-3, -4);
        ctx.lineTo(11, -4);
        ctx.lineTo(15, 11);
        ctx.moveTo(-3, -4);
        ctx.lineTo(0, 11);
        ctx.lineTo(11, -4);
        ctx.moveTo(-15, 11);
        ctx.lineTo(0, 11);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-8, -7);
        ctx.lineTo(0, -7);
        ctx.moveTo(9, -10);
        ctx.lineTo(15, -10);
        ctx.stroke();
        break;
      }
      case "airplane": {
        ctx.fillStyle = "#5CA9E6";
        ctx.beginPath();
        ctx.moveTo(-4, -3);
        ctx.lineTo(-14, -22);
        ctx.lineTo(-4, -22);
        ctx.lineTo(8, -3);
        ctx.lineTo(-4, 22);
        ctx.lineTo(-14, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFDF7";
        ctx.beginPath();
        ctx.ellipse(2, 0, 24, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#E85D4A";
        ctx.beginPath();
        ctx.moveTo(-19, -3);
        ctx.lineTo(-25, -14);
        ctx.lineTo(-16, -14);
        ctx.lineTo(-12, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case "skateboard": {
        roundRect(ctx, -24, -4, 48, 9, 4.5, "#F26B5B");
        circle(ctx, -14, 10, 5, "#FFE066");
        circle(ctx, 14, 10, 5, "#FFE066");
        break;
      }
      case "submarine": {
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(0, -22);
        ctx.lineTo(7, -22);
        ctx.stroke();
        roundRect(ctx, -7, -15, 14, 10, 3, "#F2B705");
        ctx.fillStyle = "#F7C948";
        ctx.beginPath();
        ctx.ellipse(0, 4, 24, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        circle(ctx, -9, 4, 4, "#BEE9F7");
        circle(ctx, 3, 4, 4, "#BEE9F7");
        circle(ctx, 14, 4, 3, "#BEE9F7");
        break;
      }
      case "elevator": {
        roundRect(ctx, -18, -18, 36, 38, 4, "#B8C4D4");
        roundRect(ctx, -13, -10, 12, 26, 2, "#E4ECF5");
        roundRect(ctx, 1, -10, 12, 26, 2, "#E4ECF5");
        ctx.fillStyle = "#2BB3A3";
        ctx.beginPath();
        ctx.moveTo(-6, -13);
        ctx.lineTo(-3, -16);
        ctx.lineTo(0, -13);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#E85D4A";
        ctx.beginPath();
        ctx.moveTo(2, -16);
        ctx.lineTo(5, -13);
        ctx.lineTo(8, -16);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "apple": {
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.quadraticCurveTo(2, -21, 6, -22);
        ctx.stroke();
        ctx.fillStyle = "#43AA6A";
        ctx.beginPath();
        ctx.ellipse(8, -17, 7, 3.8, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#E84A3C";
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.bezierCurveTo(14, -18, 22, -2, 16, 13);
        ctx.bezierCurveTo(10, 23, 2, 19, 0, 17);
        ctx.bezierCurveTo(-2, 19, -10, 23, -16, 13);
        ctx.bezierCurveTo(-22, -2, -14, -18, 0, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(-7, -1, 5, Math.PI * 1.1, Math.PI * 1.45);
        ctx.stroke();
        break;
      }
      case "banana": {
        ctx.fillStyle = "#FAD13E";
        ctx.beginPath();
        ctx.moveTo(-18, -12);
        ctx.quadraticCurveTo(-8, 16, 22, 10);
        ctx.quadraticCurveTo(10, 24, -14, 14);
        ctx.quadraticCurveTo(-24, 4, -18, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, -18, -12, 2.5, "#7A5631");
        break;
      }
      case "strawberry": {
        ctx.fillStyle = "#F04E5E";
        ctx.beginPath();
        ctx.moveTo(-15, -7);
        ctx.quadraticCurveTo(0, -14, 15, -7);
        ctx.quadraticCurveTo(17, 10, 0, 22);
        ctx.quadraticCurveTo(-17, 10, -15, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#3DA35D";
        ctx.beginPath();
        ctx.moveTo(-13, -9);
        ctx.lineTo(-5, -16);
        ctx.lineTo(0, -11);
        ctx.lineTo(5, -16);
        ctx.lineTo(13, -9);
        ctx.lineTo(0, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const seeds = [
          [-6, 1],
          [0, 3],
          [6, 1],
          [-4, 10],
          [4, 10],
          [0, 15]
        ];
        for (const [sx, sy] of seeds) {
          circle(ctx, sx, sy, 1.4, "#FFE58F", false);
        }
        break;
      }
      case "tomato": {
        ctx.fillStyle = "#E94735";
        ctx.beginPath();
        ctx.ellipse(0, 3, 19, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#3BA55C";
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(3, -11);
        ctx.lineTo(11, -12);
        ctx.lineTo(4, -7);
        ctx.lineTo(6, -2);
        ctx.lineTo(0, -6);
        ctx.lineTo(-6, -2);
        ctx.lineTo(-4, -7);
        ctx.lineTo(-11, -12);
        ctx.lineTo(-3, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case "avocado": {
        ctx.fillStyle = "#3E7B48";
        ctx.beginPath();
        ctx.moveTo(0, -21);
        ctx.bezierCurveTo(13, -18, 19, 2, 15, 14);
        ctx.bezierCurveTo(11, 22, -11, 22, -15, 14);
        ctx.bezierCurveTo(-19, 2, -13, -18, 0, -21);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#C9E265";
        ctx.beginPath();
        ctx.ellipse(0, 4, 11.5, 13.5, 0, 0, Math.PI * 2);
        ctx.fill();
        circle(ctx, 0, 7, 6.2, "#8F5A32");
        break;
      }
      case "cucumber": {
        ctx.save();
        ctx.rotate(-0.45);
        roundRect(ctx, -23, -8, 46, 16, 8, "#3B9E5A");
        ctx.strokeStyle = "#246B3B";
        ctx.beginPath();
        ctx.moveTo(-12, -3);
        ctx.lineTo(12, -3);
        ctx.moveTo(-10, 3);
        ctx.lineTo(10, 3);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case "peanut": {
        ctx.save();
        ctx.rotate(-0.4);
        ctx.fillStyle = "#D9A76A";
        ctx.beginPath();
        ctx.ellipse(-9, 0, 11, 9.5, 0, 0, Math.PI * 2);
        ctx.ellipse(9, 0, 11, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }
      case "club_sandwich": {
        ctx.fillStyle = "#E8B874";
        ctx.beginPath();
        ctx.moveTo(-22, 12);
        ctx.lineTo(22, 12);
        ctx.lineTo(0, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        roundRect(ctx, -18, 4, 36, 4.5, 2, "#4CC26C");
        roundRect(ctx, -14, -1, 28, 4.5, 2, "#E94735");
        ctx.fillStyle = "#F4CE92";
        ctx.beginPath();
        ctx.moveTo(-20, 2);
        ctx.lineTo(20, 2);
        ctx.lineTo(0, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(0, -24);
        ctx.stroke();
        circle(ctx, 0, -21, 3.2, "#6BA84F");
        break;
      }
      case "burger": {
        roundRect(ctx, -20, 9, 40, 8, 4, "#E8A854");
        roundRect(ctx, -22, 2, 44, 7.5, 3.5, "#7A422B");
        ctx.strokeStyle = "#47B862";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-20, 1);
        ctx.quadraticCurveTo(-10, -4, 0, 1);
        ctx.quadraticCurveTo(10, 5, 20, 1);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.fillStyle = "#F2B863";
        ctx.beginPath();
        ctx.arc(0, 0, 20, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, -7, -9, 1.5, "#FFFDF7", false);
        circle(ctx, 0, -12, 1.5, "#FFFDF7", false);
        circle(ctx, 8, -8, 1.5, "#FFFDF7", false);
        break;
      }
      case "hotdog": {
        ctx.save();
        ctx.rotate(-0.22);
        roundRect(ctx, -22, -7, 44, 18, 9, "#F2C078");
        roundRect(ctx, -26, -11, 52, 12, 6, "#D9543B");
        ctx.strokeStyle = "#FFD13B";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-18, -5);
        for (let x = -14; x <= 18; x += 6) {
          ctx.lineTo(x, x % 12 === 0 ? -8 : -2);
        }
        ctx.stroke();
        ctx.restore();
        break;
      }
      case "taco": {
        circle(ctx, -10, -4, 6, "#4CC26C");
        circle(ctx, 0, -7, 6, "#E94735");
        circle(ctx, 10, -4, 6, "#F7C948");
        ctx.fillStyle = "#F2BE54";
        ctx.beginPath();
        ctx.arc(0, 12, 22, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case "burrito": {
        ctx.save();
        ctx.rotate(-0.35);
        roundRect(ctx, -24, -10, 48, 20, 10, "#F5DCB0");
        roundRect(ctx, -24, -10, 24, 20, 8, "#C8D3E0");
        ctx.restore();
        break;
      }
      case "pizza": {
        ctx.fillStyle = "#E8A854";
        ctx.beginPath();
        ctx.moveTo(-19, -14);
        ctx.quadraticCurveTo(0, -22, 19, -14);
        ctx.lineTo(0, 23);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FAD34B";
        ctx.beginPath();
        ctx.moveTo(-15, -9);
        ctx.quadraticCurveTo(0, -14, 15, -9);
        ctx.lineTo(0, 21);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        circle(ctx, -5, -2, 3.6, "#E0463A");
        circle(ctx, 6, -3, 3.6, "#E0463A");
        circle(ctx, 0, 8, 3.6, "#E0463A");
        break;
      }
      default: {
        circle(ctx, 0, 0, 16, "#8B7AE8");
        break;
      }
    }
    ctx.restore();
  }
  var iconUrlCache = /* @__PURE__ */ new Map();
  function getIconDataUrl(iconId, size = 72) {
    const key = `${iconId}_${size}`;
    const cached = iconUrlCache.get(key);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      drawItemIcon(ctx, iconId, size / 2, size / 2, size * 0.88);
    }
    const url = canvas.toDataURL("image/png");
    iconUrlCache.set(key, url);
    return url;
  }

  // src/renderer.ts
  var RING_FRACTIONS = [0.27, 0.51, 0.75, 1];
  function computeRadarGeometry(width, height) {
    const isPortrait = height >= width * 1.05;
    if (isPortrait) {
      const topPad = 84;
      const bottomPad = 220;
      const availH = Math.max(180, height - topPad - bottomPad);
      const availW = Math.max(180, width - 28);
      const outerRadius = Math.max(84, Math.min(availW * 0.47, availH * 0.47));
      const cx = width * 0.5;
      const cy = topPad + availH * 0.5;
      return {
        cx,
        cy,
        outerRadius,
        ringRadii: [
          outerRadius * RING_FRACTIONS[0],
          outerRadius * RING_FRACTIONS[1],
          outerRadius * RING_FRACTIONS[2],
          outerRadius * RING_FRACTIONS[3]
        ],
        isPortrait
      };
    } else {
      const compactH = height < 460;
      const topPad = compactH ? 58 : 74;
      const bottomPad = compactH ? 18 : 60;
      const rightPanelW = width < 900 ? Math.min(250, width * 0.34) : 296;
      const leftPad = 24;
      const availW = Math.max(200, width - rightPanelW - leftPad);
      const availH = Math.max(180, height - topPad - bottomPad);
      const outerRadius = Math.max(90, Math.min(availW * 0.45, availH * 0.47, 266));
      const cx = leftPad + availW * 0.5;
      const cy = topPad + availH * 0.49;
      return {
        cx,
        cy,
        outerRadius,
        ringRadii: [
          outerRadius * RING_FRACTIONS[0],
          outerRadius * RING_FRACTIONS[1],
          outerRadius * RING_FRACTIONS[2],
          outerRadius * RING_FRACTIONS[3]
        ],
        isPortrait
      };
    }
  }
  function getRingAtPoint(geom, x, y) {
    const dx = x - geom.cx;
    const dy = y - geom.cy;
    const dist = Math.hypot(dx, dy);
    if (dist > geom.outerRadius * 1.12) return null;
    if (dist <= geom.ringRadii[0]) return 1;
    if (dist <= geom.ringRadii[1]) return 2;
    if (dist <= geom.ringRadii[2]) return 3;
    return 4;
  }
  function getRingMidRadiusNorm(ring) {
    const inner = ring === 1 ? 0.04 : RING_FRACTIONS[ring - 2];
    const outer = RING_FRACTIONS[ring - 1];
    return (inner + outer) * 0.5;
  }
  function drawStarShape(ctx, x, y, r, rot, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const a = i * Math.PI / 5 - Math.PI / 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }
  var RadarRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    geom = computeRadarGeometry(1280, 720);
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.geom = computeRadarGeometry(this.width, this.height);
    }
    render(snap) {
      const ctx = this.ctx;
      const { width, height, geom } = this;
      ctx.fillStyle = snap.clashActive ? "#FDF2F4" : "#FBF6EC";
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.strokeStyle = snap.clashActive ? "rgba(217, 56, 108, 0.07)" : "rgba(65, 86, 118, 0.065)";
      ctx.lineWidth = 1;
      const step = 32;
      ctx.beginPath();
      for (let x = geom.cx % step; x < width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = geom.cy % step; y < height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.outerRadius + 10, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFDF8";
      ctx.shadowColor = "rgba(36, 48, 70, 0.12)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 6;
      ctx.fill();
      ctx.restore();
      const schemaDef = SCHEMAS[snap.activeSchema];
      ctx.save();
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.outerRadius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = snap.clashActive ? "#E83B6D" : schemaDef.accentColor;
      ctx.lineWidth = snap.clashActive ? 4 : 2.5;
      ctx.stroke();
      ctx.strokeStyle = "rgba(36, 48, 70, 0.22)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 36; i++) {
        const a = i * Math.PI * 2 / 36;
        const major = i % 9 === 0;
        const r0 = geom.outerRadius + 3;
        const r1 = geom.outerRadius + (major ? 10 : 7);
        ctx.beginPath();
        ctx.moveTo(geom.cx + Math.cos(a) * r0, geom.cy + Math.sin(a) * r0);
        ctx.lineTo(geom.cx + Math.cos(a) * r1, geom.cy + Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.restore();
      for (let rIdx = 4; rIdx >= 1; rIdx = rIdx - 1) {
        const r = geom.ringRadii[rIdx - 1];
        const info = RING_INFO[rIdx];
        const isHovered = snap.hoveredRing === rIdx && (snap.draggingItemId !== null || snap.selectedItemId !== null);
        ctx.save();
        ctx.beginPath();
        ctx.arc(geom.cx, geom.cy, r, 0, Math.PI * 2);
        ctx.fillStyle = info.fill;
        ctx.fill();
        if (isHovered) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
          ctx.fill();
        }
        ctx.strokeStyle = isHovered ? info.stroke : `${info.stroke}88`;
        ctx.lineWidth = isHovered ? 3.5 : 1.8;
        if (rIdx === 4 && !isHovered) {
          ctx.setLineDash([7, 5]);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = "rgba(36, 48, 70, 0.1)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(geom.cx + Math.cos(a) * geom.ringRadii[0], geom.cy + Math.sin(a) * geom.ringRadii[0]);
        ctx.lineTo(geom.cx + Math.cos(a) * geom.outerRadius, geom.cy + Math.sin(a) * geom.outerRadius);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      const sweepAngle = snap.time * (snap.clashActive ? 2.1 : 0.65) % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(geom.cx, geom.cy);
      ctx.arc(geom.cx, geom.cy, geom.outerRadius, sweepAngle - 0.55, sweepAngle);
      ctx.closePath();
      const grad = ctx.createRadialGradient(geom.cx, geom.cy, 8, geom.cx, geom.cy, geom.outerRadius);
      if (snap.clashActive) {
        grad.addColorStop(0, "rgba(232, 59, 109, 0.18)");
        grad.addColorStop(1, "rgba(232, 59, 109, 0.01)");
      } else {
        grad.addColorStop(0, `${schemaDef.accentColor}26`);
        grad.addColorStop(1, `${schemaDef.accentColor}04`);
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
      for (const rip of snap.ripples) {
        const alpha = Math.max(0, 1 - rip.life / rip.maxLife);
        ctx.save();
        ctx.beginPath();
        ctx.arc(geom.cx, geom.cy, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rip.color;
        ctx.globalAlpha = alpha * 0.75;
        ctx.lineWidth = 3.5 * alpha + 1;
        ctx.stroke();
        ctx.restore();
      }
      const fontScale = Math.max(0.76, Math.min(1.05, geom.outerRadius / 235));
      if (snap.screen === "playing" && snap.tutorialTargetRing !== null) {
        const tRing = snap.tutorialTargetRing;
        const midR = tRing === 1 ? geom.ringRadii[0] * 0.58 : getRingMidRadiusNorm(tRing) * geom.outerRadius;
        const pulse = 0.5 + 0.5 * Math.sin(snap.time * 5.2);
        ctx.save();
        ctx.beginPath();
        ctx.arc(geom.cx, geom.cy, midR, 0, Math.PI * 2);
        ctx.strokeStyle = "#FF5A36";
        ctx.lineWidth = 3.5 + pulse * 2;
        ctx.setLineDash([10, 6]);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${Math.round(16 * fontScale)}px "Lilita One", sans-serif`;
      ctx.fillStyle = "#B8391B";
      ctx.fillText(snap.centerLabel, geom.cx, geom.cy - 6 * fontScale);
      ctx.font = `700 ${Math.round(9.5 * fontScale)}px "Varela Round", sans-serif`;
      ctx.fillStyle = "rgba(184, 57, 27, 0.78)";
      ctx.fillText("PROTOTYPE", geom.cx, geom.cy + 10 * fontScale);
      const labelSpecs = [
        { ring: 2, text: "TYPICAL" },
        { ring: 3, text: "UNUSUAL" },
        { ring: 4, text: "FUZZY EDGE" }
      ];
      for (const spec of labelSpecs) {
        const midR = getRingMidRadiusNorm(spec.ring) * geom.outerRadius;
        const ly = geom.cy - midR;
        const info = RING_INFO[spec.ring];
        ctx.font = `700 ${Math.round(10.5 * fontScale)}px "Varela Round", sans-serif`;
        const tw = ctx.measureText(spec.text).width;
        ctx.fillStyle = "rgba(255, 253, 248, 0.92)";
        ctx.beginPath();
        ctx.roundRect(geom.cx - tw / 2 - 7, ly - 9, tw + 14, 18, 9);
        ctx.fill();
        ctx.fillStyle = info.labelColor;
        ctx.fillText(spec.text, geom.cx, ly + 0.5);
      }
      ctx.restore();
      if (snap.screen === "playing" && snap.tutorialTargetRing !== null && snap.tutorialTargetLabel) {
        const tRing = snap.tutorialTargetRing;
        const midR = tRing === 1 ? geom.ringRadii[0] * 0.58 : getRingMidRadiusNorm(tRing) * geom.outerRadius;
        const badgeY = geom.cy + (tRing === 1 ? 34 : midR);
        ctx.save();
        ctx.font = `700 ${Math.round(12 * fontScale)}px "Varela Round", sans-serif`;
        const w = ctx.measureText(snap.tutorialTargetLabel).width + 20;
        ctx.fillStyle = "#243046";
        ctx.beginPath();
        ctx.roundRect(geom.cx - w / 2, badgeY - 13, w, 26, 13);
        ctx.fill();
        ctx.fillStyle = "#FFE066";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(snap.tutorialTargetLabel, geom.cx, badgeY);
        ctx.restore();
      }
      if (snap.screen === "title") {
        const showcase = [
          { icon: "robin", ring: 1, baseAngle: 0.3 },
          { icon: "eagle", ring: 2, baseAngle: 1.9 },
          { icon: "penguin", ring: 3, baseAngle: 3.4 },
          { icon: "bat", ring: 4, baseAngle: 4.8 },
          { icon: "tomato", ring: 3, baseAngle: 0.9 },
          { icon: "hotdog", ring: 4, baseAngle: 2.5 }
        ];
        for (const sItem of showcase) {
          const a = sItem.baseAngle + snap.time * (0.14 + (5 - sItem.ring) * 0.04);
          const r = getRingMidRadiusNorm(sItem.ring) * geom.outerRadius;
          const px = geom.cx + Math.cos(a) * r;
          const py = geom.cy + Math.sin(a) * r;
          const pinR = Math.max(18, 23 * fontScale);
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, pinR, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFDF8";
          ctx.shadowColor = "rgba(36, 48, 70, 0.16)";
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = RING_INFO[sItem.ring].stroke;
          ctx.stroke();
          ctx.restore();
          drawItemIcon(ctx, sItem.icon, px, py, pinR * 1.45);
        }
      }
      const pinRadius = Math.max(19, Math.min(26, geom.outerRadius * 0.115));
      for (const p of snap.placedItems) {
        const item = ITEMS[p.itemId];
        if (!item) continue;
        const px = geom.cx + Math.cos(p.angle) * (p.radiusNorm * geom.outerRadius);
        const py = geom.cy + Math.sin(p.angle) * (p.radiusNorm * geom.outerRadius);
        const bounce = p.bounceT < 1 ? 1 + Math.sin(p.bounceT * Math.PI) * 0.28 : 1;
        const r = pinRadius * bounce;
        const isInspected = snap.inspectedItemId === p.itemId;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowColor = "rgba(36, 48, 70, 0.22)";
        ctx.shadowBlur = isInspected ? 16 : 8;
        ctx.shadowOffsetY = 3;
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.lineWidth = isInspected ? 3.5 : 2.5;
        ctx.strokeStyle = p.tier === "bullseye" ? "#F5A623" : p.tier === "close" ? "#2BB3A3" : "#6B5CE7";
        ctx.stroke();
        ctx.restore();
        drawItemIcon(ctx, item.icon, px, py, r * 1.42);
        if (p.tier === "bullseye") {
          drawStarShape(ctx, px + r * 0.72, py - r * 0.72, 7.5, 0, "#FFD43B", "#B87208");
        }
        ctx.save();
        ctx.font = `700 ${Math.max(10, Math.round(11 * fontScale))}px "Varela Round", sans-serif`;
        const tw = ctx.measureText(item.name).width;
        const tagY = py + r + 10;
        ctx.fillStyle = "rgba(36, 48, 70, 0.88)";
        ctx.beginPath();
        ctx.roundRect(px - tw / 2 - 6, tagY - 8, tw + 12, 16, 8);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.name, px, tagY + 0.5);
        ctx.restore();
      }
      if (snap.draggingItemId) {
        const item = ITEMS[snap.draggingItemId];
        if (item) {
          const dragR = pinRadius * 1.24;
          ctx.save();
          ctx.beginPath();
          ctx.arc(snap.dragX, snap.dragY, dragR, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFDF8";
          ctx.shadowColor = "rgba(36, 48, 70, 0.3)";
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 8;
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = snap.hoveredRing ? RING_INFO[snap.hoveredRing].stroke : "#243046";
          ctx.stroke();
          ctx.restore();
          drawItemIcon(ctx, item.icon, snap.dragX, snap.dragY, dragR * 1.48);
          if (snap.hoveredRing) {
            const rInfo = RING_INFO[snap.hoveredRing];
            const label = `Ring ${snap.hoveredRing}: ${rInfo.name}`;
            ctx.save();
            ctx.font = '700 12px "Varela Round", sans-serif';
            const tw = ctx.measureText(label).width;
            const by = snap.dragY - dragR - 18;
            ctx.fillStyle = "#243046";
            ctx.beginPath();
            ctx.roundRect(snap.dragX - tw / 2 - 10, by - 11, tw + 20, 22, 11);
            ctx.fill();
            ctx.fillStyle = "#FFFFFF";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(label, snap.dragX, by);
            ctx.restore();
          }
        }
      }
      for (const pt of snap.particles) {
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (pt.kind === "star") {
          drawStarShape(ctx, pt.x, pt.y, pt.size, pt.rotation, pt.color, "#9C6208");
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.fill();
        }
        ctx.restore();
      }
      for (const fb of snap.feedbacks) {
        const progress = fb.life / fb.maxLife;
        const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
        const scale = progress < 0.15 ? 0.7 + progress / 0.15 * 0.42 : 1.02;
        ctx.save();
        ctx.translate(fb.x, fb.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = '700 22px "Lilita One", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#FFFFFF";
        ctx.strokeText(fb.text, 0, 0);
        ctx.fillStyle = fb.color;
        ctx.fillText(fb.text, 0, 0);
        if (fb.subtext) {
          ctx.font = '700 13px "Varela Round", sans-serif';
          ctx.strokeText(fb.subtext, 0, 20);
          ctx.fillStyle = "#243046";
          ctx.fillText(fb.subtext, 0, 20);
        }
        ctx.restore();
      }
    }
  };

  // src/ui.ts
  var GameUI = class {
    root;
    cb;
    // Cached containers
    titleOverlay;
    hudTop;
    clashBanner;
    toastBanner;
    trayPanel;
    modalHost;
    // Render keys to avoid unnecessary DOM thrashing
    lastTraySig = "";
    lastModalSig = "";
    lastTitleSig = "";
    constructor(root, callbacks) {
      this.root = root;
      this.cb = callbacks;
      this.buildShell();
    }
    buildShell() {
      this.root.innerHTML = `
      <div id="title-overlay" class="overlay-backdrop"></div>
      <div id="hud-top" class="hud-top hidden"></div>
      <div id="clash-banner" class="clash-banner hidden"></div>
      <div id="toast-banner" class="toast-banner hidden"></div>
      <aside id="tray-panel" class="tray-panel hidden"></aside>
      <div id="modal-host" class="modal-host hidden"></div>
    `;
      this.titleOverlay = this.root.querySelector("#title-overlay");
      this.hudTop = this.root.querySelector("#hud-top");
      this.clashBanner = this.root.querySelector("#clash-banner");
      this.toastBanner = this.root.querySelector("#toast-banner");
      this.trayPanel = this.root.querySelector("#tray-panel");
      this.modalHost = this.root.querySelector("#modal-host");
    }
    sync(v) {
      this.syncTitle(v);
      this.syncHudTop(v);
      this.syncClashBanner(v);
      this.syncToast(v);
      this.syncTray(v);
      this.syncModals(v);
    }
    syncTitle(v) {
      if (v.screen !== "title") {
        this.titleOverlay.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.remove("hidden");
      const hasProgress = v.saveData.unlockedLevelIndex > 0 || v.saveData.highScore > 0;
      const sig = `${hasProgress}_${v.saveData.highScore}_${v.saveData.totalStars}`;
      if (sig === this.lastTitleSig) return;
      this.lastTitleSig = sig;
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      this.titleOverlay.innerHTML = `
      <div class="title-card">
        <div class="title-eyebrow">COGNITIVE SEMANTICS LAB</div>
        <h1 class="title-heading">FUZZY CATEGORY<br>RADAR</h1>
        <p class="title-tagline">
          Plot creatures, furniture, vehicles &amp; foods onto concentric bullseyes\u2014from classic
          <strong>Prototypes</strong> to tricky <strong>Fuzzy Edges</strong>!
        </p>
        <div class="title-pills">
          <span class="pill pill-core">\u25CF Core Prototype</span>
          <span class="pill pill-edge">\u25CE Fuzzy Boundary</span>
          <span class="pill pill-schema">\u{1F33F} Botanical vs. \u{1F373} Culinary</span>
        </div>
        <div class="title-actions">
          <button id="btn-start-play" class="btn-primary btn-lg">
            ${hasProgress ? "Continue Mapping" : "Start Mapping"}
          </button>
          ${hasProgress ? `<button id="btn-new-run" class="btn-secondary">Restart from Tutorial</button>` : ""}
        </div>
        <div class="title-hint">
          ${isTouch ? "Drag items onto the rings\u2014or tap an item, then tap a ring!" : "Drag items onto the radar rings (or press 1\u20134 + Enter)."}
        </div>
        ${v.saveData.highScore > 0 ? `<div class="title-record">Best Score: <strong>${v.saveData.highScore}</strong> \u2022 Total Stars: <strong>\u2605 ${v.saveData.totalStars}</strong></div>` : ""}
      </div>
    `;
      this.titleOverlay.querySelector("#btn-start-play")?.addEventListener("click", () => {
        this.cb.onStartGame(hasProgress);
      });
      this.titleOverlay.querySelector("#btn-new-run")?.addEventListener("click", () => {
        this.cb.onStartGame(false);
      });
    }
    syncHudTop(v) {
      if (v.screen === "title") {
        this.hudTop.classList.add("hidden");
        return;
      }
      this.hudTop.classList.remove("hidden");
      const schema = SCHEMAS[v.activeSchema];
      const progressLabel = v.endlessMode ? `Mapped ${v.placedCount}` : `${v.placedCount}/${v.totalCount}`;
      this.hudTop.innerHTML = `
      <div class="hud-left">
        <div class="hud-badge hud-category">
          <span class="hud-cat-num">${v.endlessMode ? "\u221E" : `MAP ${v.level.number}`}</span>
          <span class="hud-cat-name">${v.level.centerLabel}</span>
        </div>
        <div class="hud-badge hud-lens" style="border-color:${schema.accentColor}; color:${schema.accentColor}">
          <span>${schema.badgeIcon}</span>
          <span>${schema.shortLabel} Lens</span>
        </div>
      </div>
      <div class="hud-right">
        <div class="hud-stat" title="Items Mapped">
          <span class="stat-label">MAP</span>
          <span class="stat-val">${progressLabel}</span>
        </div>
        <div class="hud-stat" title="Score">
          <span class="stat-label">SCORE</span>
          <span class="stat-val">${v.score}</span>
        </div>
        <div class="hud-stat hud-stars" title="Stars">
          <span class="stat-val">\u2605 ${v.stars}</span>
        </div>
        <button id="btn-mute" class="icon-btn" aria-label="${v.muted ? "Unmute audio" : "Mute audio"}" title="${v.muted ? "Unmute" : "Mute"}">
          ${v.muted ? "\u{1F507}" : "\u{1F50A}"}
        </button>
      </div>
    `;
      this.hudTop.querySelector("#btn-mute")?.addEventListener("click", () => this.cb.onToggleMute());
    }
    syncClashBanner(v) {
      if (v.screen !== "playing" || !v.clashActive) {
        this.clashBanner.classList.add("hidden");
        return;
      }
      this.clashBanner.classList.remove("hidden");
      const schema = SCHEMAS[v.activeSchema];
      const pct = Math.max(0, Math.min(100, v.clashTimeLeft / Math.max(1, v.clashDuration) * 100));
      this.clashBanner.innerHTML = `
      <div class="clash-inner">
        <span class="clash-tag">\u26A1 SCHEMA-CLASH \u2022 2\xD7 STARS!</span>
        <span class="clash-rule">${schema.badgeIcon} <strong>${schema.label}</strong>: ${schema.ruleSummary}</span>
        <span class="clash-timer">${Math.ceil(v.clashTimeLeft)}s</span>
      </div>
      <div class="clash-bar"><div class="clash-fill" style="width:${pct}%"></div></div>
    `;
    }
    syncToast(v) {
      if (v.screen !== "playing") {
        this.toastBanner.classList.add("hidden");
        return;
      }
      if (v.tutorialHintText) {
        this.toastBanner.classList.remove("hidden");
        this.toastBanner.className = "toast-banner toast-tutorial";
        this.toastBanner.innerHTML = `<strong>GUIDED STEP:</strong> ${v.tutorialHintText}`;
        return;
      }
      if (v.lastFeedbackBanner) {
        this.toastBanner.classList.remove("hidden");
        this.toastBanner.className = `toast-banner toast-${v.lastFeedbackBanner.tone}`;
        this.toastBanner.innerHTML = `<strong>${v.lastFeedbackBanner.title}</strong> \u2014 ${v.lastFeedbackBanner.body}`;
        return;
      }
      this.toastBanner.classList.add("hidden");
    }
    syncTray(v) {
      if (v.screen === "title") {
        this.trayPanel.classList.add("hidden");
        return;
      }
      this.trayPanel.classList.remove("hidden");
      const canSwitchSchema = v.level.availableSchemas.length > 1;
      const toolsUnlocked = v.saveData.unlockedTools;
      const sig = [
        v.level.id,
        v.activeSchema,
        v.remainingItems.join(","),
        v.selectedItemId ?? "",
        v.tutorialHighlightItemId ?? "",
        canSwitchSchema,
        toolsUnlocked.fieldGuide,
        toolsUnlocked.mappingLog,
        v.mappingLog.length
      ].join("|");
      if (sig === this.lastTraySig) return;
      this.lastTraySig = sig;
      const schema = SCHEMAS[v.activeSchema];
      const selectedItem = v.selectedItemId ? ITEMS[v.selectedItemId] : null;
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      const cardsHtml = v.remainingItems.map((id) => {
        const item = ITEMS[id];
        if (!item) return "";
        const isSel = v.selectedItemId === id;
        const isTut = v.tutorialHighlightItemId === id;
        const locked = v.tutorialHighlightItemId !== null && !isTut;
        const iconUrl = getIconDataUrl(item.icon, 72);
        return `
          <button
            class="tray-card ${isSel ? "selected" : ""} ${isTut ? "tut-pulse" : ""} ${locked ? "locked" : ""}"
            data-item-id="${id}"
            ${locked ? "disabled" : ""}
            type="button"
          >
            <img src="${iconUrl}" alt="${item.name}" class="tray-icon" draggable="false" />
            <span class="tray-name">${item.name}</span>
          </button>
        `;
      }).join("");
      this.trayPanel.innerHTML = `
      <div class="tray-header">
        <div class="tray-title-row">
          <span class="tray-title">Specimen Tray</span>
          <span class="tray-sub">${v.remainingItems.length} left</span>
        </div>
        <div class="tray-rule-pill" style="border-left-color:${schema.accentColor}">
          ${schema.ruleSummary}
        </div>
      </div>

      <div class="tray-grid" role="list">
        ${cardsHtml || `<div class="tray-empty">All specimens plotted!</div>`}
      </div>

      ${selectedItem ? `<div class="tray-hint-box">
               <div class="hint-head"><strong>${selectedItem.name}:</strong> ${selectedItem.hint}</div>
               <div class="hint-sub">${isTouch ? "Drag onto a ring or tap a ring on the radar!" : "Drag to a ring, click a ring, or press 1\u20134 + Enter."}</div>
             </div>` : ""}

      <div class="toolkit-bar">
        ${canSwitchSchema ? `<button id="tool-schema" class="tool-btn tool-schema-btn" type="button" style="border-color:${schema.accentColor}">
                 <span>${schema.badgeIcon}</span>
                 <span>Switch Lens</span>
               </button>` : ""}
        <button id="tool-guide" class="tool-btn ${!toolsUnlocked.fieldGuide ? "tool-dim" : ""}" type="button" title="Prototype Field Guide">
          <span>\u{1F4D8}</span>
          <span>Guide</span>
        </button>
        <button id="tool-log" class="tool-btn ${!toolsUnlocked.mappingLog ? "tool-dim" : ""}" type="button" title="Accuracy & Mapping Log">
          <span>\u{1F4CB}</span>
          <span>Log (${v.mappingLog.length})</span>
        </button>
        <button id="tool-maps" class="tool-btn" type="button" title="Select Category Map">
          <span>\u{1F5FA}\uFE0F</span>
          <span>Maps</span>
        </button>
      </div>
    `;
      this.trayPanel.querySelectorAll(".tray-card:not([disabled])").forEach((btn) => {
        const itemId = btn.dataset.itemId;
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this.cb.onSelectTrayItem(itemId);
          this.cb.onBeginDragFromTray(itemId, e.clientX, e.clientY, e.pointerId, e.pointerType);
        });
        btn.addEventListener("click", () => {
          this.cb.onSelectTrayItem(itemId);
        });
      });
      this.trayPanel.querySelector("#tool-schema")?.addEventListener("click", () => this.cb.onToggleSchema());
      this.trayPanel.querySelector("#tool-guide")?.addEventListener("click", () => this.cb.onOpenModal("field_guide"));
      this.trayPanel.querySelector("#tool-log")?.addEventListener("click", () => this.cb.onOpenModal("mapping_log"));
      this.trayPanel.querySelector("#tool-maps")?.addEventListener("click", () => this.cb.onOpenModal("levels"));
    }
    syncModals(v) {
      const mode = v.activeConcept !== null ? `concept:${v.activeConcept}` : v.screen === "level_complete" ? `complete:${v.level.id}:${v.score}:${v.levelStarsEarned}` : v.openModal ? `tool:${v.openModal}:${v.level.id}:${v.mappingLog.length}` : "";
      if (!mode) {
        this.modalHost.classList.add("hidden");
        this.lastModalSig = "";
        return;
      }
      this.modalHost.classList.remove("hidden");
      if (mode === this.lastModalSig) return;
      this.lastModalSig = mode;
      if (v.activeConcept) {
        const c = CONCEPTS[v.activeConcept];
        this.modalHost.innerHTML = `
        <div class="modal-card modal-concept">
          <div class="modal-eyebrow">${c.badge}</div>
          <h2 class="modal-title">${c.title}</h2>
          <div class="concept-def-box">
            <span class="concept-term">${c.term}</span>
            <p>${c.definition}</p>
          </div>
          <div class="concept-example">
            <strong>Example:</strong> ${c.example}
          </div>
          <div class="concept-realworld">
            <strong>Real-World Connection:</strong> ${c.realWorldConnection}
          </div>
          <div class="modal-actions">
            <button id="btn-concept-ok" class="btn-primary">${c.buttonLabel}</button>
          </div>
        </div>
      `;
        this.modalHost.querySelector("#btn-concept-ok")?.addEventListener("click", () => {
          this.cb.onDismissConcept();
        });
        return;
      }
      if (v.screen === "level_complete") {
        const isFinalStory = v.levelIndex >= LEVELS.length - 1;
        const starIcons = [1, 2, 3].map((n) => `<span class="big-star ${n <= v.levelStarsEarned ? "lit" : ""}">\u2605</span>`).join("");
        this.modalHost.innerHTML = `
        <div class="modal-card modal-complete">
          <div class="modal-eyebrow">${isFinalStory ? "ALL 5 MAPS MASTERED!" : "RADAR MAP COMPLETE!"}</div>
          <h2 class="modal-title">${v.level.title}</h2>
          <div class="star-row">${starIcons}</div>
          <div class="complete-stats">
            <div class="cstat"><span>Accuracy</span><strong>${v.levelAccuracyPct}%</strong></div>
            <div class="cstat"><span>Total Score</span><strong>${v.score}</strong></div>
            <div class="cstat"><span>Stars</span><strong>\u2605 ${v.stars}</strong></div>
          </div>
          <p class="complete-note">
            ${isFinalStory ? "Congratulations, Master Semantics Cartographer! Try the Endless Schema-Clash Lab or review your Mapping Log." : "Great cartography! Ready to explore the next fuzzy category?"}
          </p>
          <div class="modal-actions">
            ${!isFinalStory ? `<button id="btn-next-level" class="btn-primary">Next Map \u2192</button>` : `<button id="btn-endless" class="btn-primary">\u26A1 Endless Schema-Clash Lab</button>`}
            <button id="btn-replay-level" class="btn-secondary">Replay Map</button>
            <button id="btn-view-log" class="btn-secondary">\u{1F4CB} Mapping Log</button>
          </div>
        </div>
      `;
        this.modalHost.querySelector("#btn-next-level")?.addEventListener("click", () => this.cb.onNextLevel());
        this.modalHost.querySelector("#btn-endless")?.addEventListener("click", () => this.cb.onStartEndlessClash());
        this.modalHost.querySelector("#btn-replay-level")?.addEventListener("click", () => this.cb.onReplayLevel());
        this.modalHost.querySelector("#btn-view-log")?.addEventListener("click", () => this.cb.onOpenModal("mapping_log"));
        return;
      }
      if (v.openModal === "field_guide") {
        const ringRows = [1, 2, 3, 4].map((r) => {
          const info = RING_INFO[r];
          return `
            <div class="guide-ring-row">
              <span class="ring-dot" style="background:${info.stroke}">R${r}</span>
              <div><strong>${info.name}:</strong> ${info.desc}</div>
            </div>
          `;
        }).join("");
        const glossaryRows = GLOSSARY_TERMS.map(
          (g) => `
          <div class="glossary-item">
            <strong>${g.term}</strong> \u2014 ${g.plain}
            <div class="glossary-ex"><em>e.g. ${g.example}</em></div>
          </div>
        `
        ).join("");
        const specimenRows = v.level.items.map((id) => {
          const item = ITEMS[id];
          if (!item) return "";
          return `
            <div class="specimen-card">
              <img src="${getIconDataUrl(item.icon, 56)}" alt="${item.name}" />
              <div>
                <strong>${item.name}</strong>
                <div class="trait-chips">${item.traits.map((t) => `<span>${t}</span>`).join("")}</div>
              </div>
            </div>
          `;
        }).join("");
        this.modalHost.innerHTML = `
        <div class="modal-card modal-wide">
          <div class="modal-head-row">
            <div>
              <div class="modal-eyebrow">CARTOGRAPHER'S REFERENCE</div>
              <h2 class="modal-title">\u{1F4D8} Prototype Field Guide</h2>
            </div>
            <button id="btn-close-modal" class="btn-close" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-scroll">
            <h3 class="section-heading">Radar Rings</h3>
            <div class="guide-rings">${ringRows}</div>
            <h3 class="section-heading">Key Vocabulary</h3>
            <div class="glossary-list">${glossaryRows}</div>
            <h3 class="section-heading">Current Map Specimens (${v.level.centerLabel})</h3>
            <div class="specimen-grid">${specimenRows}</div>
          </div>
        </div>
      `;
        this.modalHost.querySelector("#btn-close-modal")?.addEventListener("click", () => this.cb.onOpenModal(null));
        return;
      }
      if (v.openModal === "mapping_log") {
        const total = v.mappingLog.length;
        const bullseyes = v.mappingLog.filter((e) => e.tier === "bullseye").length;
        const close = v.mappingLog.filter((e) => e.tier === "close").length;
        const acc = total > 0 ? Math.round((bullseyes + close * 0.65) / total * 100) : 100;
        const entriesHtml = total === 0 ? `<div class="empty-log">No specimens mapped yet\u2014drag an item onto the radar to record your first entry!</div>` : [...v.mappingLog].reverse().map(
          (e) => `
              <div class="log-entry log-${e.tier}">
                <img src="${getIconDataUrl(e.itemIcon, 48)}" alt="${e.itemName}" />
                <div class="log-body">
                  <div class="log-top">
                    <strong>${e.itemName}</strong>
                    <span class="log-lens">${e.schemaLabel}</span>
                    <span class="log-pts">+${e.points}${e.clashBonus ? " \u26A12\xD7" : ""}</span>
                  </div>
                  <div class="log-meta">Placed: Ring ${e.placedRing} \u2022 Target: Ring ${e.targetRing} (${RING_INFO[e.targetRing].shortName})</div>
                  <div class="log-exp">${e.explanation}</div>
                </div>
              </div>
            `
        ).join("");
        this.modalHost.innerHTML = `
        <div class="modal-card modal-wide">
          <div class="modal-head-row">
            <div>
              <div class="modal-eyebrow">ACCURACY &amp; EVIDENCE LOG</div>
              <h2 class="modal-title">\u{1F4CB} Cartographer's Mapping Log</h2>
            </div>
            <button id="btn-close-modal" class="btn-close" aria-label="Close">\u2715</button>
          </div>
          <div class="log-summary">
            <div><span>Plotted</span><strong>${total}</strong></div>
            <div><span>Bullseyes</span><strong>\u2605 ${bullseyes}</strong></div>
            <div><span>Accuracy</span><strong>${acc}%</strong></div>
          </div>
          <div class="modal-scroll">${entriesHtml}</div>
        </div>
      `;
        this.modalHost.querySelector("#btn-close-modal")?.addEventListener("click", () => this.cb.onOpenModal(null));
        return;
      }
      if (v.openModal === "levels") {
        const levelCards = LEVELS.map((lvl, idx) => {
          const unlocked = idx <= v.saveData.unlockedLevelIndex;
          const bestStars = v.saveData.levelBestStars[lvl.id] ?? 0;
          const isCurrent = idx === v.levelIndex && !v.endlessMode;
          return `
          <button class="level-select-card ${isCurrent ? "current" : ""} ${!unlocked ? "locked" : ""}" data-lvl="${idx}" ${!unlocked ? "disabled" : ""}>
            <div class="lvl-num">MAP ${lvl.number}</div>
            <div class="lvl-name">${lvl.centerLabel}</div>
            <div class="lvl-stars">${unlocked ? "\u2605".repeat(bestStars) + "\u2606".repeat(3 - bestStars) : "\u{1F512} Locked"}</div>
          </button>
        `;
        }).join("");
        this.modalHost.innerHTML = `
        <div class="modal-card modal-wide">
          <div class="modal-head-row">
            <div>
              <div class="modal-eyebrow">EXPEDITION ATLAS</div>
              <h2 class="modal-title">\u{1F5FA}\uFE0F Choose a Category Map</h2>
            </div>
            <button id="btn-close-modal" class="btn-close" aria-label="Close">\u2715</button>
          </div>
          <div class="level-grid">${levelCards}</div>
          <div class="modal-actions">
            <button id="btn-endless-mode" class="btn-primary">\u26A1 Endless Schema-Clash Lab</button>
          </div>
        </div>
      `;
        this.modalHost.querySelector("#btn-close-modal")?.addEventListener("click", () => this.cb.onOpenModal(null));
        this.modalHost.querySelectorAll(".level-select-card:not([disabled])").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.lvl);
            this.cb.onJumpToLevel(idx);
          });
        });
        this.modalHost.querySelector("#btn-endless-mode")?.addEventListener("click", () => {
          this.cb.onStartEndlessClash();
        });
      }
    }
  };

  // src/game.ts
  var SAVE_KEY = "fuzzy_radar_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevelIndex: 0,
    highScore: 0,
    totalStars: 0,
    seenConcepts: [],
    unlockedTools: {
      fieldGuide: false,
      mappingLog: false,
      schemaSwitcher: false
    },
    completedLevels: [],
    levelBestStars: {}
  };
  var ENDLESS_LEVEL_TEMPLATE = {
    id: "endless_clash",
    number: 6,
    title: "Endless Schema-Clash Lab",
    categoryLabel: "Category: FRUIT",
    centerLabel: "FRUIT",
    subtitle: "Schemas swap rapidly! Watch the glowing lens banner and plot fast for 2\xD7 stars.",
    defaultSchema: "botanical",
    availableSchemas: ["botanical", "culinary"],
    items: ["tomato", "cucumber", "strawberry", "avocado", "apple", "banana", "peanut"],
    enableSchemaClash: true,
    clashSchemas: ["botanical", "culinary"]
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    const r = raw;
    return {
      schemaVersion: 1,
      unlockedLevelIndex: Number.isFinite(r.unlockedLevelIndex) && r.unlockedLevelIndex >= 0 ? Math.min(LEVELS.length - 1, Math.floor(r.unlockedLevelIndex)) : 0,
      highScore: Number.isFinite(r.highScore) && r.highScore >= 0 ? Math.floor(r.highScore) : 0,
      totalStars: Number.isFinite(r.totalStars) && r.totalStars >= 0 ? Math.floor(r.totalStars) : 0,
      seenConcepts: Array.isArray(r.seenConcepts) ? [...r.seenConcepts] : [],
      unlockedTools: {
        fieldGuide: Boolean(r.unlockedTools?.fieldGuide),
        mappingLog: Boolean(r.unlockedTools?.mappingLog),
        schemaSwitcher: Boolean(r.unlockedTools?.schemaSwitcher)
      },
      completedLevels: Array.isArray(r.completedLevels) ? [...r.completedLevels] : [],
      levelBestStars: r.levelBestStars && typeof r.levelBestStars === "object" ? { ...r.levelBestStars } : {}
    };
  }
  var FuzzyRadarGame = class {
    renderer;
    ui;
    audio;
    audioLoaded = false;
    bgmStarted = false;
    saveData = structuredClone(DEFAULT_SAVE);
    unsubscribeAutoSave = null;
    screen = "title";
    paused = false;
    time = 0;
    rafId = 0;
    lastFrameMs = 0;
    // Current level state
    levelIndex = 0;
    endlessMode = false;
    currentLevel = LEVELS[0];
    activeSchema = LEVELS[0].defaultSchema;
    remainingItems = [];
    placedItems = [];
    selectedItemId = null;
    inspectedItemId = null;
    // Tutorial state (Level 1: 0=Robin, 1=Penguin, 2=Bat, 3=done)
    tutorialStep = 3;
    // Score & stats
    score = 0;
    stars = 0;
    streak = 0;
    levelStarsEarned = 0;
    levelAccuracyPct = 100;
    mappingLog = [];
    nextLogId = 1;
    // Schema-Clash Event state
    clashActive = false;
    clashTimeLeft = 0;
    clashDuration = 14;
    clashCooldown = 9;
    clashCountThisLevel = 0;
    // Modals & feedback
    activeConcept = null;
    openModal = null;
    lastFeedbackBanner = null;
    feedbackBannerTimer = 0;
    // Drag / Pointer state
    draggingItemId = null;
    dragPointerId = null;
    dragStartX = 0;
    dragStartY = 0;
    dragX = 0;
    dragY = 0;
    dragPointerType = "mouse";
    hoveredRing = null;
    keyboardRing = 1;
    // Visual effects
    particles = [];
    feedbacks = [];
    ripples = [];
    // Gamepad edge detection
    prevGamepadButtons = [];
    constructor(canvas, uiRoot) {
      this.renderer = new RadarRenderer(canvas);
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "fuzzy_radar_muted",
        defaultSfxMinGapMs: 45
      });
      this.ui = new GameUI(uiRoot, {
        onStartGame: (resumeSaved) => this.handleStartGame(resumeSaved),
        onDismissConcept: () => this.dismissModal(),
        onSelectTrayItem: (id) => this.selectTrayItem(id),
        onBeginDragFromTray: (id, cx, cy, pid, pType) => this.beginDrag(id, cx, cy, pid, pType),
        onToggleSchema: () => this.toggleSchema(),
        onOpenModal: (modal) => this.openToolModal(modal),
        onToggleMute: () => this.toggleMute(),
        onNextLevel: () => this.loadLevel(Math.min(LEVELS.length - 1, this.levelIndex + 1), false),
        onReplayLevel: () => this.loadLevel(this.levelIndex, this.endlessMode),
        onJumpToLevel: (idx) => {
          this.openModal = null;
          this.loadLevel(idx, false);
        },
        onStartEndlessClash: () => {
          this.openModal = null;
          this.loadLevel(LEVELS.length - 1, true);
        }
      });
      this.bindEvents(canvas);
      this.initPlatformAndAudio();
      this.syncUI();
      this.startLoop();
    }
    async initPlatformAndAudio() {
      try {
        const loaded = await loadState(SAVE_KEY, null);
        this.saveData = hydrateSave(loaded);
        this.syncUI();
      } catch {
      }
      this.unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
        intervalMs: 12e3
      });
      try {
        await this.audio.load({
          bgm: "assets/audio/bgm_lab.mp3",
          pickup: "assets/audio/sfx_pickup.wav",
          drop: "assets/audio/sfx_drop.wav",
          bullseye: "assets/audio/sfx_bullseye.wav",
          good: "assets/audio/sfx_good.wav",
          miss: "assets/audio/sfx_miss.wav",
          schema: "assets/audio/sfx_schema.wav",
          clash: "assets/audio/sfx_clash.wav",
          complete: "assets/audio/sfx_complete.wav",
          click: "assets/audio/sfx_click.wav"
        });
        this.audioLoaded = true;
        if (this.screen !== "title" && !this.bgmStarted) {
          this.tryStartBgm();
        }
      } catch {
      }
    }
    unlockAudioOnGesture() {
      this.audio.unlock();
      this.tryStartBgm();
    }
    tryStartBgm() {
      if (!this.audioLoaded || this.bgmStarted || this.audio.isMuted()) return;
      if (this.audio.context && this.audio.context.state === "running") {
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
        this.bgmStarted = true;
      }
    }
    playSfx(key, jitter = 0.04) {
      if (!this.audioLoaded || this.audio.isMuted()) return;
      this.audio.playSfx(key, { jitter });
    }
    toggleMute() {
      this.unlockAudioOnGesture();
      this.audio.toggleMute();
      if (!this.audio.isMuted() && !this.bgmStarted) {
        this.tryStartBgm();
      }
      this.playSfx("click", 0);
      this.syncUI();
    }
    buildSaveSnapshot() {
      return {
        ...this.saveData,
        highScore: Math.max(this.saveData.highScore, this.score),
        totalStars: Math.max(this.saveData.totalStars, this.stars)
      };
    }
    persistSave() {
      this.saveData = this.buildSaveSnapshot();
      void saveState(SAVE_KEY, this.saveData);
    }
    bindEvents(canvas) {
      window.addEventListener("resize", this.handleResize);
      window.addEventListener("pointermove", this.handlePointerMove);
      window.addEventListener("pointerup", this.handlePointerUp);
      window.addEventListener("pointercancel", this.handlePointerUp);
      window.addEventListener("keydown", this.handleKeyDown);
      canvas.addEventListener("pointerdown", (e) => {
        this.unlockAudioOnGesture();
        if (this.screen !== "playing" || this.activeConcept || this.openModal) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const hitPlaced = this.findPlacedItemAt(x, y);
        if (hitPlaced && !this.selectedItemId) {
          this.inspectedItemId = hitPlaced.itemId;
          const item = ITEMS[hitPlaced.itemId];
          const exp = item?.explanations[hitPlaced.schemaUsed] ?? item?.hint ?? "";
          this.lastFeedbackBanner = {
            title: `${item?.name ?? ""} (Ring ${hitPlaced.ring})`,
            body: exp,
            tone: hitPlaced.tier
          };
          this.feedbackBannerTimer = 6.5;
          this.playSfx("click", 0.02);
          this.syncUI();
          return;
        }
        const ring = getRingAtPoint(this.renderer.geom, x, y);
        if (ring && this.selectedItemId) {
          const angle = Math.atan2(y - this.renderer.geom.cy, x - this.renderer.geom.cx);
          this.placeItemOnRing(this.selectedItemId, ring, angle);
        }
      });
      canvas.addEventListener("pointermove", (e) => {
        if (this.screen !== "playing" || this.draggingItemId) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.hoveredRing = getRingAtPoint(this.renderer.geom, x, y);
      });
    }
    handleResize = () => {
      this.renderer.resize();
    };
    beginDrag(itemId, clientX, clientY, pointerId, pointerType) {
      this.unlockAudioOnGesture();
      if (this.screen !== "playing" || this.activeConcept || this.openModal) return;
      if (!this.remainingItems.includes(itemId)) return;
      const tutHighlight = this.getTutorialHighlightItemId();
      if (tutHighlight && tutHighlight !== itemId) return;
      this.draggingItemId = itemId;
      this.dragPointerId = pointerId;
      this.dragPointerType = pointerType;
      this.dragStartX = clientX;
      this.dragStartY = clientY;
      const yLift = pointerType === "touch" ? 46 : 0;
      this.dragX = clientX;
      this.dragY = clientY - yLift;
      this.hoveredRing = getRingAtPoint(this.renderer.geom, this.dragX, this.dragY);
      this.playSfx("pickup", 0.06);
    }
    handlePointerMove = (e) => {
      if (!this.draggingItemId) return;
      if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
      const yLift = this.dragPointerType === "touch" ? 46 : 0;
      this.dragX = e.clientX;
      this.dragY = e.clientY - yLift;
      this.hoveredRing = getRingAtPoint(this.renderer.geom, this.dragX, this.dragY);
    };
    handlePointerUp = (e) => {
      if (!this.draggingItemId) return;
      if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
      const itemId = this.draggingItemId;
      const yLift = this.dragPointerType === "touch" ? 46 : 0;
      const dropX = e.clientX;
      const dropY = e.clientY - yLift;
      const movedDist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
      this.draggingItemId = null;
      this.dragPointerId = null;
      if (movedDist < 10) {
        this.selectTrayItem(itemId);
        return;
      }
      const ring = getRingAtPoint(this.renderer.geom, dropX, dropY);
      if (ring) {
        const angle = Math.atan2(dropY - this.renderer.geom.cy, dropX - this.renderer.geom.cx);
        this.placeItemOnRing(itemId, ring, angle);
      } else {
        this.playSfx("drop", 0.05);
      }
      this.hoveredRing = null;
    };
    handleKeyDown = (e) => {
      if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.handleStartGame(this.saveData.unlockedLevelIndex > 0);
        return;
      }
      if (this.activeConcept && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
        e.preventDefault();
        this.dismissModal();
        return;
      }
      if (this.openModal && e.key === "Escape") {
        e.preventDefault();
        this.openToolModal(null);
        return;
      }
      if (this.screen !== "playing" || this.activeConcept || this.openModal) return;
      if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
        this.keyboardRing = Number(e.key);
        this.hoveredRing = this.keyboardRing;
        this.playSfx("click", 0.04);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.keyboardRing = Math.max(1, this.keyboardRing - 1);
        this.hoveredRing = this.keyboardRing;
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this.keyboardRing = Math.min(4, this.keyboardRing + 1);
        this.hoveredRing = this.keyboardRing;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        this.cycleSelectedItem(e.key === "ArrowRight" ? 1 : -1);
      } else if ((e.key === "Enter" || e.key === " ") && this.selectedItemId) {
        e.preventDefault();
        this.placeItemOnRing(this.selectedItemId, this.keyboardRing);
      } else if (e.key.toLowerCase() === "s") {
        this.toggleSchema();
      } else if (e.key.toLowerCase() === "g") {
        this.openToolModal("field_guide");
      } else if (e.key.toLowerCase() === "l") {
        this.openToolModal("mapping_log");
      } else if (e.key.toLowerCase() === "m") {
        this.toggleMute();
      }
    };
    pollGamepad() {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads?.[0];
      if (!gp) return;
      const pressed = (idx) => {
        const cur = Boolean(gp.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGamepadButtons[idx]);
        return cur && !prev;
      };
      if (this.screen === "title" && pressed(0)) {
        this.handleStartGame(this.saveData.unlockedLevelIndex > 0);
      } else if (this.activeConcept && pressed(0)) {
        this.dismissModal();
      } else if (this.screen === "playing" && !this.activeConcept && !this.openModal) {
        if (pressed(12)) {
          this.keyboardRing = Math.max(1, this.keyboardRing - 1);
          this.hoveredRing = this.keyboardRing;
        }
        if (pressed(13)) {
          this.keyboardRing = Math.min(4, this.keyboardRing + 1);
          this.hoveredRing = this.keyboardRing;
        }
        if (pressed(14)) this.cycleSelectedItem(-1);
        if (pressed(15)) this.cycleSelectedItem(1);
        if (pressed(0) && this.selectedItemId) {
          this.placeItemOnRing(this.selectedItemId, this.keyboardRing);
        }
        if (pressed(3)) this.toggleSchema();
      }
      this.prevGamepadButtons = gp.buttons.map((b) => Boolean(b.pressed));
    }
    cycleSelectedItem(dir) {
      const tut = this.getTutorialHighlightItemId();
      if (tut) {
        this.selectedItemId = tut;
        this.syncUI();
        return;
      }
      if (this.remainingItems.length === 0) return;
      const idx = this.selectedItemId ? this.remainingItems.indexOf(this.selectedItemId) : -1;
      const next = (idx + dir + this.remainingItems.length) % this.remainingItems.length;
      this.selectedItemId = this.remainingItems[next];
      this.playSfx("click", 0.04);
      this.syncUI();
    }
    handleStartGame(resumeSaved) {
      this.unlockAudioOnGesture();
      this.playSfx("click", 0);
      if (resumeSaved && this.saveData.unlockedLevelIndex > 0) {
        this.loadLevel(this.saveData.unlockedLevelIndex, false);
      } else {
        this.score = 0;
        this.stars = 0;
        this.streak = 0;
        this.loadLevel(0, false);
      }
    }
    loadLevel(index, endless) {
      this.endlessMode = endless;
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.currentLevel = endless ? structuredClone(ENDLESS_LEVEL_TEMPLATE) : LEVELS[this.levelIndex];
      this.activeSchema = this.currentLevel.defaultSchema;
      this.remainingItems = [...this.currentLevel.items];
      this.placedItems = [];
      this.inspectedItemId = null;
      this.lastFeedbackBanner = null;
      this.feedbackBannerTimer = 0;
      this.clashActive = false;
      this.clashTimeLeft = 0;
      this.clashCooldown = endless ? 5 : 9;
      this.clashCountThisLevel = 0;
      this.openModal = null;
      this.screen = "playing";
      if (this.currentLevel.unlocksTool === "field_guide") {
        this.saveData.unlockedTools.fieldGuide = true;
      } else if (this.currentLevel.unlocksTool === "mapping_log") {
        this.saveData.unlockedTools.mappingLog = true;
      } else if (this.currentLevel.unlocksTool === "schema_switcher") {
        this.saveData.unlockedTools.schemaSwitcher = true;
      }
      this.tutorialStep = this.currentLevel.hasTutorial ? 0 : 3;
      this.selectedItemId = this.remainingItems[0] ?? null;
      if (!endless && this.currentLevel.introConcept) {
        this.triggerConcept(this.currentLevel.introConcept, true);
      } else {
        this.activeConcept = null;
      }
      this.spawnRipple(SCHEMAS[this.activeSchema].accentColor);
      this.persistSave();
      this.syncUI();
    }
    triggerConcept(conceptId, alwaysOnLevelStart = false) {
      if (!alwaysOnLevelStart && this.saveData.seenConcepts.includes(conceptId)) return;
      if (!this.saveData.seenConcepts.includes(conceptId)) {
        this.saveData.seenConcepts.push(conceptId);
      }
      this.activeConcept = conceptId;
      this.syncUI();
    }
    dismissModal() {
      this.unlockAudioOnGesture();
      this.playSfx("click", 0);
      if (this.activeConcept) {
        this.activeConcept = null;
        this.syncUI();
        return;
      }
      if (this.openModal) {
        this.openModal = null;
        this.syncUI();
      }
    }
    openToolModal(modal) {
      this.unlockAudioOnGesture();
      this.playSfx("click", 0);
      this.openModal = modal;
      this.syncUI();
    }
    selectTrayItem(itemId) {
      const tut = this.getTutorialHighlightItemId();
      if (tut && tut !== itemId) return;
      this.selectedItemId = itemId;
      this.inspectedItemId = null;
      this.syncUI();
    }
    toggleSchema() {
      this.unlockAudioOnGesture();
      const avail = this.currentLevel.availableSchemas;
      if (avail.length <= 1) return;
      const idx = avail.indexOf(this.activeSchema);
      this.activeSchema = avail[(idx + 1) % avail.length];
      this.playSfx("schema", 0.03);
      this.spawnRipple(SCHEMAS[this.activeSchema].accentColor);
      this.syncUI();
    }
    getTutorialHighlightItemId() {
      if (!this.currentLevel.hasTutorial) return null;
      if (this.tutorialStep === 0 && this.remainingItems.includes("robin")) return "robin";
      if (this.tutorialStep === 1 && this.remainingItems.includes("penguin")) return "penguin";
      if (this.tutorialStep === 2 && this.remainingItems.includes("bat")) return "bat";
      return null;
    }
    getTutorialTargetRing() {
      if (!this.currentLevel.hasTutorial) return null;
      if (this.tutorialStep === 0) return 1;
      if (this.tutorialStep === 1) return 3;
      if (this.tutorialStep === 2) return 4;
      return null;
    }
    getTutorialTargetLabel() {
      if (!this.currentLevel.hasTutorial) return null;
      if (this.tutorialStep === 0) return "DROP ROBIN IN THE CENTER!";
      if (this.tutorialStep === 1) return "DROP PENGUIN ON RING 3 (UNUSUAL)!";
      if (this.tutorialStep === 2) return "DROP BAT ON RING 4 (FUZZY EDGE)!";
      return null;
    }
    getTutorialHintText() {
      if (!this.currentLevel.hasTutorial) return null;
      if (this.tutorialStep === 0) {
        return "Drag Robin onto Ring 1 (Core Prototype)\u2014the most classic example of a Bird!";
      }
      if (this.tutorialStep === 1) {
        return "Penguins swim instead of flying\u2014drag Penguin to Ring 3 (Unusual Member)!";
      }
      if (this.tutorialStep === 2) {
        return "Bats fly like birds, but have fur! Drag Bat to Ring 4 (Fuzzy Edge)!";
      }
      return null;
    }
    placeItemOnRing(itemId, ring, preferredAngle) {
      if (this.screen !== "playing" || !this.remainingItems.includes(itemId)) return false;
      const item = ITEMS[itemId];
      if (!item) return false;
      const targetRing = item.targets[this.activeSchema] ?? item.targets.everyday ?? 2;
      const diff = Math.abs(ring - targetRing);
      const tier = diff === 0 ? "bullseye" : diff === 1 ? "close" : "far";
      const basePoints = tier === "bullseye" ? 100 : tier === "close" ? 60 : 25;
      const clashMult = this.clashActive ? 2 : 1;
      const streakBonus = tier === "bullseye" ? Math.min(50, this.streak * 10) : 0;
      const points = basePoints * clashMult + streakBonus;
      if (tier === "bullseye") {
        this.streak += 1;
        this.stars += this.clashActive ? 2 : 1;
      } else if (tier === "close") {
        this.streak = Math.max(0, this.streak);
      } else {
        this.streak = 0;
      }
      this.score += points;
      const angle = this.pickCleanAngle(ring, preferredAngle);
      const radiusNorm = getRingMidRadiusNorm(ring);
      const placed = {
        itemId,
        ring,
        angle,
        radiusNorm,
        schemaUsed: this.activeSchema,
        targetRing,
        tier,
        points,
        clashBonus: this.clashActive,
        bounceT: 0
      };
      this.placedItems.push(placed);
      this.remainingItems = this.remainingItems.filter((id) => id !== itemId);
      const schemaDef = SCHEMAS[this.activeSchema];
      const explanation = item.explanations[this.activeSchema] ?? item.explanations.everyday ?? item.hint;
      this.mappingLog.push({
        id: this.nextLogId++,
        levelTitle: this.currentLevel.title,
        itemName: item.name,
        itemIcon: item.icon,
        schemaLabel: schemaDef.shortLabel,
        placedRing: ring,
        targetRing,
        tier,
        points,
        explanation,
        clashBonus: this.clashActive
      });
      const px = this.renderer.geom.cx + Math.cos(angle) * (radiusNorm * this.renderer.geom.outerRadius);
      const py = this.renderer.geom.cy + Math.sin(angle) * (radiusNorm * this.renderer.geom.outerRadius);
      if (tier === "bullseye") {
        this.playSfx("bullseye", 0.03);
        this.spawnStarBurst(px, py, this.clashActive ? 16 : 11);
        this.spawnRipple("#F5A623");
        this.feedbacks.push({
          x: px,
          y: py - 14,
          text: this.clashActive ? `+${points} CLASH BULLSEYE! \u2605` : `+${points} BULLSEYE! \u2605`,
          subtext: RING_INFO[ring].name,
          color: "#E85D3B",
          life: 0,
          maxLife: 1.45
        });
        navigator.vibrate?.(18);
      } else if (tier === "close") {
        this.playSfx("good", 0.04);
        this.spawnStarBurst(px, py, 5);
        this.feedbacks.push({
          x: px,
          y: py - 14,
          text: `+${points} CLOSE!`,
          subtext: `Best fit: Ring ${targetRing}`,
          color: "#1E9B78",
          life: 0,
          maxLife: 1.35
        });
      } else {
        this.playSfx("miss", 0.04);
        this.feedbacks.push({
          x: px,
          y: py - 14,
          text: `+${points} PLOT`,
          subtext: `Usually Ring ${targetRing} (${RING_INFO[targetRing].shortName})`,
          color: "#6B5CE7",
          life: 0,
          maxLife: 1.45
        });
      }
      this.lastFeedbackBanner = {
        title: tier === "bullseye" ? `\u2605 Bullseye! ${item.name}` : tier === "close" ? `Close! ${item.name} (Best: Ring ${targetRing})` : `Interesting! ${item.name} usually sits on Ring ${targetRing}`,
        body: explanation,
        tone: tier
      };
      this.feedbackBannerTimer = 6;
      if (this.currentLevel.hasTutorial) {
        if (this.tutorialStep === 0 && itemId === "robin") {
          this.tutorialStep = 1;
        } else if (this.tutorialStep === 1 && itemId === "penguin") {
          this.tutorialStep = 2;
          this.triggerConcept("fuzzy_boundary", true);
        } else if (this.tutorialStep === 2 && itemId === "bat") {
          this.tutorialStep = 3;
        }
      }
      if (this.currentLevel.enableSchemaClash && !this.clashActive && this.clashCountThisLevel === 0 && this.placedItems.length >= 2 && this.remainingItems.length > 0) {
        this.startSchemaClash();
      }
      this.selectedItemId = this.getTutorialHighlightItemId() ?? this.remainingItems[0] ?? null;
      if (this.remainingItems.length === 0) {
        if (this.endlessMode) {
          this.refillEndlessWave();
        } else {
          this.completeCurrentLevel();
        }
      }
      this.persistSave();
      this.syncUI();
      return true;
    }
    refillEndlessWave() {
      const nextIsSandwich = this.currentLevel.centerLabel === "FRUIT";
      if (nextIsSandwich) {
        this.currentLevel.centerLabel = "SANDWICH";
        this.currentLevel.availableSchemas = ["classic_sandwich", "structural_sandwich"];
        this.currentLevel.clashSchemas = ["classic_sandwich", "structural_sandwich"];
        this.activeSchema = "structural_sandwich";
        this.remainingItems = ["club_sandwich", "burger", "hotdog", "taco", "burrito", "pizza"];
      } else {
        this.currentLevel.centerLabel = "FRUIT";
        this.currentLevel.availableSchemas = ["botanical", "culinary"];
        this.currentLevel.clashSchemas = ["botanical", "culinary"];
        this.activeSchema = "botanical";
        this.remainingItems = ["apple", "tomato", "cucumber", "strawberry", "avocado", "banana", "peanut"];
      }
      this.placedItems = [];
      this.selectedItemId = this.remainingItems[0] ?? null;
      this.playSfx("complete", 0);
      this.spawnRipple("#E83B6D");
      this.startSchemaClash();
    }
    completeCurrentLevel() {
      const total = Math.max(1, this.placedItems.length);
      const bullseyes = this.placedItems.filter((p) => p.tier === "bullseye").length;
      const close = this.placedItems.filter((p) => p.tier === "close").length;
      const acc = Math.round((bullseyes + close * 0.65) / total * 100);
      const earned = acc >= 88 ? 3 : acc >= 65 ? 2 : 1;
      this.levelAccuracyPct = acc;
      this.levelStarsEarned = earned;
      this.clashActive = false;
      if (!this.saveData.completedLevels.includes(this.currentLevel.id)) {
        this.saveData.completedLevels.push(this.currentLevel.id);
      }
      const prevBest = this.saveData.levelBestStars[this.currentLevel.id] ?? 0;
      this.saveData.levelBestStars[this.currentLevel.id] = Math.max(prevBest, earned);
      this.saveData.unlockedLevelIndex = Math.min(
        LEVELS.length - 1,
        Math.max(this.saveData.unlockedLevelIndex, this.levelIndex + 1)
      );
      this.playSfx("complete", 0);
      this.spawnStarBurst(this.renderer.geom.cx, this.renderer.geom.cy, 24);
      this.screen = "level_complete";
      this.persistSave();
      this.syncUI();
    }
    startSchemaClash() {
      const pair = this.currentLevel.clashSchemas;
      if (!pair) return;
      this.clashActive = true;
      this.clashDuration = 14;
      this.clashTimeLeft = this.clashDuration;
      this.clashCountThisLevel += 1;
      this.activeSchema = this.activeSchema === pair[0] ? pair[1] : pair[0];
      this.playSfx("clash", 0);
      this.spawnRipple("#E83B6D");
      this.syncUI();
    }
    pickCleanAngle(ring, preferred) {
      const sameRing = this.placedItems.filter((p) => p.ring === ring);
      let angle = preferred ?? -Math.PI * 0.25 + sameRing.length * 1.15;
      const normalize = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      angle = normalize(angle);
      if (Math.abs(normalize(angle + Math.PI / 2)) < 0.32) {
        angle = normalize(angle + 0.48);
      }
      for (let attempt = 0; attempt < 10; attempt++) {
        const tooClose = sameRing.some((p) => Math.abs(normalize(p.angle - angle)) < 0.44);
        if (!tooClose) break;
        angle = normalize(angle + 0.55);
      }
      return angle;
    }
    findPlacedItemAt(x, y) {
      const geom = this.renderer.geom;
      for (const p of this.placedItems) {
        const px = geom.cx + Math.cos(p.angle) * (p.radiusNorm * geom.outerRadius);
        const py = geom.cy + Math.sin(p.angle) * (p.radiusNorm * geom.outerRadius);
        if (Math.hypot(x - px, y - py) <= 28) return p;
      }
      return null;
    }
    spawnStarBurst(x, y, count) {
      const palette = ["#FFD43B", "#FF6B4A", "#2BB3A3", "#8B7AE8", "#F5A623"];
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 55 + Math.random() * 120;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 35,
          size: i % 2 === 0 ? 7 + Math.random() * 5 : 4 + Math.random() * 3,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 6,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          kind: i % 2 === 0 ? "star" : "dot"
        });
      }
    }
    spawnRipple(color) {
      this.ripples.push({
        radius: 14,
        maxRadius: this.renderer.geom.outerRadius + 16,
        color,
        life: 0,
        maxLife: 0.75
      });
    }
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.time += clampedDt;
      this.pollGamepad();
      for (const p of this.placedItems) {
        if (p.bounceT < 1) {
          p.bounceT = Math.min(1, p.bounceT + clampedDt * 3.8);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += clampedDt;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * clampedDt;
        pt.y += pt.vy * clampedDt;
        pt.vy += 170 * clampedDt;
        pt.rotation += pt.vRot * clampedDt;
      }
      for (let i = this.feedbacks.length - 1; i >= 0; i--) {
        const fb = this.feedbacks[i];
        fb.life += clampedDt;
        fb.y -= 28 * clampedDt;
        if (fb.life >= fb.maxLife) {
          this.feedbacks.splice(i, 1);
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rip = this.ripples[i];
        rip.life += clampedDt;
        rip.radius = 14 + rip.life / rip.maxLife * (rip.maxRadius - 14);
        if (rip.life >= rip.maxLife) {
          this.ripples.splice(i, 1);
        }
      }
      if (this.feedbackBannerTimer > 0) {
        this.feedbackBannerTimer -= clampedDt;
        if (this.feedbackBannerTimer <= 0) {
          this.lastFeedbackBanner = null;
          this.syncUI();
        }
      }
      if (this.screen === "playing" && !this.activeConcept && !this.openModal && this.currentLevel.enableSchemaClash) {
        if (this.clashActive) {
          this.clashTimeLeft -= clampedDt;
          if (this.clashTimeLeft <= 0) {
            this.clashActive = false;
            this.clashCooldown = this.endlessMode ? 7 : 12;
            this.syncUI();
          } else {
            this.syncUI();
          }
        } else if (this.remainingItems.length > 0 && this.clashCountThisLevel > 0) {
          this.clashCooldown -= clampedDt;
          if (this.clashCooldown <= 0) {
            this.startSchemaClash();
          }
        }
      }
    }
    renderFrame() {
      this.renderer.render({
        screen: this.screen,
        time: this.time,
        centerLabel: this.currentLevel.centerLabel,
        activeSchema: this.activeSchema,
        clashActive: this.clashActive,
        clashTimeLeft: this.clashTimeLeft,
        placedItems: this.placedItems,
        hoveredRing: this.hoveredRing,
        draggingItemId: this.draggingItemId,
        dragX: this.dragX,
        dragY: this.dragY,
        selectedItemId: this.selectedItemId,
        tutorialTargetRing: this.getTutorialTargetRing(),
        tutorialTargetLabel: this.getTutorialTargetLabel(),
        particles: this.particles,
        feedbacks: this.feedbacks,
        ripples: this.ripples,
        inspectedItemId: this.inspectedItemId
      });
    }
    startLoop() {
      this.lastFrameMs = performance.now();
      const tick = (now) => {
        const dt = (now - this.lastFrameMs) / 1e3;
        this.lastFrameMs = now;
        if (!this.paused) {
          this.step(dt);
        }
        this.renderFrame();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    syncUI() {
      this.ui.sync({
        screen: this.screen,
        level: this.currentLevel,
        levelIndex: this.levelIndex,
        score: this.score,
        stars: this.stars,
        streak: this.streak,
        activeSchema: this.activeSchema,
        remainingItems: this.remainingItems,
        placedCount: this.placedItems.length,
        totalCount: this.currentLevel.items.length,
        selectedItemId: this.selectedItemId,
        tutorialHighlightItemId: this.getTutorialHighlightItemId(),
        tutorialHintText: this.getTutorialHintText(),
        lastFeedbackBanner: this.lastFeedbackBanner,
        activeConcept: this.activeConcept,
        openModal: this.openModal,
        clashActive: this.clashActive,
        clashTimeLeft: this.clashTimeLeft,
        clashDuration: this.clashDuration,
        muted: this.audio.isMuted(),
        saveData: this.saveData,
        mappingLog: this.mappingLog,
        levelStarsEarned: this.levelStarsEarned,
        levelAccuracyPct: this.levelAccuracyPct,
        endlessMode: this.endlessMode
      });
    }
    getState() {
      return {
        screen: this.screen,
        score: this.score,
        stars: this.stars,
        lives: 3,
        levelIndex: this.levelIndex,
        levelId: this.currentLevel.id,
        activeSchema: this.activeSchema,
        placedCount: this.placedItems.length,
        totalCount: this.currentLevel.items.length,
        tutorialStep: this.tutorialStep,
        clashActive: this.clashActive,
        clashTimeLeft: Math.round(this.clashTimeLeft * 10) / 10,
        modalOpen: this.activeConcept ?? this.openModal,
        player: {
          x: Math.round(this.renderer.geom.cx),
          y: Math.round(this.renderer.geom.cy),
          selectedItemId: this.selectedItemId
        }
      };
    }
    createHandle() {
      const gameRef = this;
      return {
        get state() {
          return gameRef.getState();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
          }
          this.renderFrame();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startGame: () => this.handleStartGame(false),
        dismissModal: () => this.dismissModal(),
        placeItemOnRing: (itemId, ring) => this.placeItemOnRing(itemId, ring),
        toggleSchema: () => this.toggleSchema(),
        openTool: (tool) => this.openToolModal(tool)
      };
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.handleResize);
      window.removeEventListener("pointermove", this.handlePointerMove);
      window.removeEventListener("pointerup", this.handlePointerUp);
      window.removeEventListener("pointercancel", this.handlePointerUp);
      window.removeEventListener("keydown", this.handleKeyDown);
      this.unsubscribeAutoSave?.();
      this.audio.dispose();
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
    const canvas = document.getElementById("radar-canvas");
    const uiRoot = document.getElementById("ui-root");
    if (!canvas || !uiRoot) {
      throw new Error("Missing #radar-canvas or #ui-root elements");
    }
    const game = new FuzzyRadarGame(canvas, uiRoot);
    window.game = game.createHandle();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void bootstrap();
    });
  } else {
    void bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9pY29ucy50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9nYW1lLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdEV4cGxhbmF0aW9uLCBDb25jZXB0SWQsIEl0ZW1EZWYsIExldmVsRGVmLCBSaW5nSW5kZXgsIFNjaGVtYURlZiwgU2NoZW1hSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFJJTkdfSU5GTzogUmVjb3JkPFxuICBSaW5nSW5kZXgsXG4gIHtcbiAgICBuYW1lOiBzdHJpbmc7XG4gICAgc2hvcnROYW1lOiBzdHJpbmc7XG4gICAgZmlsbDogc3RyaW5nO1xuICAgIHN0cm9rZTogc3RyaW5nO1xuICAgIGxhYmVsQ29sb3I6IHN0cmluZztcbiAgICBkZXNjOiBzdHJpbmc7XG4gIH1cbj4gPSB7XG4gIDE6IHtcbiAgICBuYW1lOiAnQ29yZSBQcm90b3R5cGUnLFxuICAgIHNob3J0TmFtZTogJ0NPUkUnLFxuICAgIGZpbGw6ICdyZ2JhKDI1NSwgMTE4LCA3NywgMC4yMiknLFxuICAgIHN0cm9rZTogJyNFODVEM0InLFxuICAgIGxhYmVsQ29sb3I6ICcjQjgzOTFCJyxcbiAgICBkZXNjOiAnQ2xhc3NpYywgZmlyc3QtdGhpbmcteW91LXRoaW5rLW9mIGV4YW1wbGUnLFxuICB9LFxuICAyOiB7XG4gICAgbmFtZTogJ1R5cGljYWwgTWVtYmVyJyxcbiAgICBzaG9ydE5hbWU6ICdUWVBJQ0FMJyxcbiAgICBmaWxsOiAncmdiYSgyNDYsIDE3OCwgNTIsIDAuMTgpJyxcbiAgICBzdHJva2U6ICcjREU5MjE2JyxcbiAgICBsYWJlbENvbG9yOiAnIzlDNjIwOCcsXG4gICAgZGVzYzogJ0NsZWFybHkgYmVsb25ncywgd2l0aCBhIGZldyBkaWZmZXJlbmNlcycsXG4gIH0sXG4gIDM6IHtcbiAgICBuYW1lOiAnVW51c3VhbCBNZW1iZXInLFxuICAgIHNob3J0TmFtZTogJ1VOVVNVQUwnLFxuICAgIGZpbGw6ICdyZ2JhKDQzLCAxNzksIDE2MywgMC4xNiknLFxuICAgIHN0cm9rZTogJyMyMTlBOEMnLFxuICAgIGxhYmVsQ29sb3I6ICcjMTI2RTYzJyxcbiAgICBkZXNjOiAnU3RpbGwgaW4gdGhlIGdyb3VwLCBidXQgbWlzc2luZyBjbGFzc2ljIHRyYWl0cycsXG4gIH0sXG4gIDQ6IHtcbiAgICBuYW1lOiAnRnV6enkgRWRnZScsXG4gICAgc2hvcnROYW1lOiAnRlVaWlkgRURHRScsXG4gICAgZmlsbDogJ3JnYmEoMTA3LCA5MiwgMjMxLCAwLjE0KScsXG4gICAgc3Ryb2tlOiAnIzZCNUNFNycsXG4gICAgbGFiZWxDb2xvcjogJyM0ODM4QjgnLFxuICAgIGRlc2M6ICdEZWJhdGFibGUgYm91bmRhcnkgY2FzZSBvciBuZWFyLW1pc3MhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTQ0hFTUFTOiBSZWNvcmQ8U2NoZW1hSWQsIFNjaGVtYURlZj4gPSB7XG4gIGV2ZXJ5ZGF5OiB7XG4gICAgaWQ6ICdldmVyeWRheScsXG4gICAgbGFiZWw6ICdFdmVyeWRheSBNaW5kIExlbnMnLFxuICAgIHNob3J0TGFiZWw6ICdFdmVyeWRheScsXG4gICAgYmFkZ2VJY29uOiAnXHVEODNFXHVEREVEJyxcbiAgICBhY2NlbnRDb2xvcjogJyNFODVEM0InLFxuICAgIGRlc2NyaXB0aW9uOiAnSG93IHBlb3BsZSBuYXR1cmFsbHkgcGljdHVyZSB0aGlzIGNhdGVnb3J5IGluIGRhaWx5IGxpZmUuJyxcbiAgICBydWxlU3VtbWFyeTogJ0NlbnRlciA9IGNsYXNzaWMgZXZlcnlkYXkgaW1hZ2U7IE91dGVyID0gcmFyZSBvciBkZWJhdGFibGUuJyxcbiAgfSxcbiAgYm90YW5pY2FsOiB7XG4gICAgaWQ6ICdib3RhbmljYWwnLFxuICAgIGxhYmVsOiAnQm90YW5pY2FsIExlbnMnLFxuICAgIHNob3J0TGFiZWw6ICdCb3RhbmljYWwnLFxuICAgIGJhZGdlSWNvbjogJ1x1RDgzQ1x1REYzRicsXG4gICAgYWNjZW50Q29sb3I6ICcjMUU5Qjc4JyxcbiAgICBkZXNjcmlwdGlvbjogJ1BsYW50LXNjaWVuY2UgcnVsZTogZ3Jvd3MgZnJvbSBhIGZsb3dlciBhbmQgaG9sZHMgc2VlZHMuJyxcbiAgICBydWxlU3VtbWFyeTogJ1NjaWVuY2UgcnVsZTogSGFzIHNlZWRzIGZyb20gYSBmbG93ZXI/IEl0IG1vdmVzIHRvd2FyZCB0aGUgQ2VudGVyIScsXG4gIH0sXG4gIGN1bGluYXJ5OiB7XG4gICAgaWQ6ICdjdWxpbmFyeScsXG4gICAgbGFiZWw6ICdDdWxpbmFyeSBMZW5zJyxcbiAgICBzaG9ydExhYmVsOiAnQ3VsaW5hcnknLFxuICAgIGJhZGdlSWNvbjogJ1x1RDgzQ1x1REY3MycsXG4gICAgYWNjZW50Q29sb3I6ICcjRDk1QTNBJyxcbiAgICBkZXNjcmlwdGlvbjogJ0tpdGNoZW4gcnVsZTogc3dlZXQgJiBqdWljeSBzbmFja3MgdnMuIHNhdm9yeSBjb29raW5nIHZlZ2dpZXMuJyxcbiAgICBydWxlU3VtbWFyeTogJ0tpdGNoZW4gcnVsZTogU3dlZXQgZnJ1aXQgc25hY2tzIGF0IENlbnRlcjsgc2F2b3J5IHZlZ2dpZXMgYXQgRnV6enkgRWRnZSEnLFxuICB9LFxuICBjbGFzc2ljX3NhbmR3aWNoOiB7XG4gICAgaWQ6ICdjbGFzc2ljX3NhbmR3aWNoJyxcbiAgICBsYWJlbDogJ0NsYXNzaWMgTHVuY2hib3ggTGVucycsXG4gICAgc2hvcnRMYWJlbDogJ0NsYXNzaWMnLFxuICAgIGJhZGdlSWNvbjogJ1x1RDgzRVx1REQ2QScsXG4gICAgYWNjZW50Q29sb3I6ICcjRDk3QjFFJyxcbiAgICBkZXNjcmlwdGlvbjogJ1RyYWRpdGlvbmFsIHJ1bGU6IHR3byBzZXBhcmF0ZSBzbGljZXMgb2YgYnJlYWQgd2l0aCBmaWxsaW5nLicsXG4gICAgcnVsZVN1bW1hcnk6ICdDbGFzc2ljIHJ1bGU6IFR3byBmbGF0IGJyZWFkIHNsaWNlcyA9IENvcmU7IGZvbGRlZCBidW5zL3dyYXBzID0gRnV6enkgRWRnZSEnLFxuICB9LFxuICBzdHJ1Y3R1cmFsX3NhbmR3aWNoOiB7XG4gICAgaWQ6ICdzdHJ1Y3R1cmFsX3NhbmR3aWNoJyxcbiAgICBsYWJlbDogJ1N0cnVjdHVyYWwgRm9vZCBMZW5zJyxcbiAgICBzaG9ydExhYmVsOiAnU3RydWN0dXJhbCcsXG4gICAgYmFkZ2VJY29uOiAnXHVEODNEXHVEQ0QwJyxcbiAgICBhY2NlbnRDb2xvcjogJyM2QjVDRTcnLFxuICAgIGRlc2NyaXB0aW9uOiAnU2hhcGUgcnVsZTogYW55IHNhdm9yeSBmaWxsaW5nIGNyYWRsZWQgYnkgYnJlYWQgb3IgZG91Z2guJyxcbiAgICBydWxlU3VtbWFyeTogJ1N0cnVjdHVyZSBydWxlOiBCcmVhZC9idW4gaG9sZGluZyBmaWxsaW5nID0gY2xvc2VyIHRvIENlbnRlciEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RXhwbGFuYXRpb24+ID0ge1xuICBwcm90b3R5cGU6IHtcbiAgICBpZDogJ3Byb3RvdHlwZScsXG4gICAgYmFkZ2U6ICdDT05DRVBUIDEgXHUyMDIyIENPR05JVElWRSBTRU1BTlRJQ1MnLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgU2VtYW50aWNzIENhcnRvZ3JhcGhlciEnLFxuICAgIHRlcm06ICdQcm90b3R5cGUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBQcm90b3R5cGUgaXMgdGhlIG1vc3QgY2xhc3NpYywgXCJmaXJzdC10aGluZy10aGF0LXBvcHMtaW50by15b3VyLWhlYWRcIiBleGFtcGxlIG9mIGEgY2F0ZWdvcnkuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ1doZW4gc29tZW9uZSBzYXlzIFwiQmlyZFwiLCBtb3N0IHBlb3BsZSBwaWN0dXJlIGEgUm9iaW4gYmVmb3JlIGEgUGVuZ3Vpblx1MjAxNHNvIFJvYmluIHNpdHMgcmlnaHQgb24gdGhlIENlbnRlciBCdWxsc2V5ZSEnLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnVW5kZXJzdGFuZGluZyBwcm90b3R5cGVzIGV4cGxhaW5zIHdoeSBkaWN0aW9uYXJpZXMgZmVlbCBzdGlmZiB3aGlsZSBodW1hbiBicmFpbnMgc29ydCBuZXcgdGhpbmdzIGVmZm9ydGxlc3NseS4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnTGV0XHUyMDE5cyBNYXAgUm9iaW4hJyxcbiAgfSxcbiAgZnV6enlfYm91bmRhcnk6IHtcbiAgICBpZDogJ2Z1enp5X2JvdW5kYXJ5JyxcbiAgICBiYWRnZTogJ0NPTkNFUFQgMiBcdTIwMjIgRURHRSBDQVNFUycsXG4gICAgdGl0bGU6ICdNZWV0IHRoZSBGdXp6eSBCb3VuZGFyeSEnLFxuICAgIHRlcm06ICdGdXp6eSBCb3VuZGFyeScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIEZ1enp5IEJvdW5kYXJ5IGlzIHRoZSBibHVycnkgb3V0ZXIgcmltIG9mIGEgY2F0ZWdvcnkgd2hlcmUgaXRlbXMgc2hhcmUgc29tZSB0cmFpdHMsIGNhdXNpbmcgZnJpZW5kbHkgZGViYXRlcy4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnQSBCYXQgaGFzIHdpbmdzIGFuZCBmbGllcyBhdCBuaWdodCBsaWtlIGEgYmlyZCwgZXZlbiB0aG91Z2ggaXQgaXMgYSBtYW1tYWxcdTIwMTRzbyBpdCBsYW5kcyBvbiBSaW5nIDQgKEZ1enp5IEVkZ2UpIScsXG4gICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICdTY2llbnRpc3RzLCBjaGVmcywgYW5kIGV2ZW4ganVkZ2VzIGFyZ3VlIG92ZXIgZnV6enkgYm91bmRhcmllcyB3aGVuIHdyaXRpbmcgbGF3cyBvciBvcmdhbml6aW5nIGxpYnJhcmllcy4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnUGxvdCB0aGUgRWRnZSBDYXNlIScsXG4gIH0sXG4gIGZpZWxkX2d1aWRlOiB7XG4gICAgaWQ6ICdmaWVsZF9ndWlkZScsXG4gICAgYmFkZ2U6ICdUT09MIFVOTE9DS0VEIFx1MjAyMiBSRUZFUkVOQ0UnLFxuICAgIHRpdGxlOiAnUHJvdG90eXBlIEZpZWxkIEd1aWRlIFVubG9ja2VkIScsXG4gICAgdGVybTogJ0NhdGVnb3J5IFRyYWl0cycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdJbnN0ZWFkIG9mIG9uZSBzdHJpY3QgeWVzL25vIHJ1bGUsIGNhdGVnb3JpZXMgd29yayBsaWtlIGEgYnVuZGxlIG9mIGZhbWlseSB0cmFpdHMuIFRoZSBtb3JlIGNsYXNzaWMgdHJhaXRzIGFuIGl0ZW0gaGFzLCB0aGUgY2xvc2VyIHRvIHRoZSBjZW50ZXIgaXQgc2l0cy4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnT3BlbiB0aGUgRmllbGQgR3VpZGUgYW55dGltZSB0byBpbnNwZWN0IGFuIGl0ZW1cdTIwMTlzIHRyYWl0cyBhbmQgcmV2aWV3IHZvY2FidWxhcnkgdGVybXMuJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0Rlc2lnbmVycyBhbmQgcmVzZWFyY2hlcnMgdXNlIGZpZWxkIGd1aWRlcyBhbmQgdGF4b25vbXkgY2FyZHMgdG8ga2VlcCBjb21wbGV4IGluZm9ybWF0aW9uIGNsZWFyLicsXG4gICAgYnV0dG9uTGFiZWw6ICdTdGFydCBGdXJuaXR1cmUgTWFwIScsXG4gIH0sXG4gIG1hcHBpbmdfbG9nOiB7XG4gICAgaWQ6ICdtYXBwaW5nX2xvZycsXG4gICAgYmFkZ2U6ICdUT09MIFVOTE9DS0VEIFx1MjAyMiBBTkFMWVRJQ1MnLFxuICAgIHRpdGxlOiAnQWNjdXJhY3kgJiBNYXBwaW5nIExvZyBVbmxvY2tlZCEnLFxuICAgIHRlcm06ICdTZW1hbnRpYyBNYXBwaW5nJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1lvdXIgTWFwcGluZyBMb2cgdHJhY2tzIGV2ZXJ5IGl0ZW0geW91IHBsb3QsIHlvdXIgYnVsbHNleWUgYWNjdXJhY3ksIGFuZCB0aGUgcmVhc29uaW5nIGJlaGluZCBlYWNoIHJpbmcuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0RvZXMgYW4gRWxldmF0b3IgY291bnQgYXMgYSBWZWhpY2xlPyBDaGVjayB5b3VyIE1hcHBpbmcgTG9nIGFmdGVyIHBsb3R0aW5nIHRvIHJldmlldyB0cmlja3kgY2FzZXMhJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0RhdGEgc2NpZW50aXN0cyBhbmQgbGluZ3Vpc3RzIGxvZyBjbGFzc2lmaWNhdGlvbiBkZWNpc2lvbnMgdG8gc3BvdCBwYXR0ZXJucyBhbmQgaW1wcm92ZSBBSSBzZWFyY2ggZW5naW5lcy4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnU3RhcnQgVmVoaWNsZSBNYXAhJyxcbiAgfSxcbiAgc2NoZW1hOiB7XG4gICAgaWQ6ICdzY2hlbWEnLFxuICAgIGJhZGdlOiAnQ09OQ0VQVCAzIFx1MjAyMiBTSElGVElORyBMRU5TRVMnLFxuICAgIHRpdGxlOiAnQm90YW5pY2FsIHZzLiBDdWxpbmFyeSBTY2hlbWFzIScsXG4gICAgdGVybTogJ1NjaGVtYScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIFNjaGVtYSBpcyB0aGUgbWVudGFsIHJ1bGVib29rIG9yIGxlbnMgeW91IHVzZSB0byBvcmdhbml6ZSBpbmZvcm1hdGlvbi4gU3dpdGNoIHRoZSBsZW5zLCBhbmQgdGhlIGV4YWN0IHNhbWUgaXRlbSBjaGFuZ2VzIHJpbmdzIScsXG4gICAgZXhhbXBsZTpcbiAgICAgICdBIFRvbWF0byBpcyBhIENvcmUgRnJ1aXQgdW5kZXIgdGhlIEJvdGFuaWNhbCAoc2NpZW5jZSkgbGVucyBiZWNhdXNlIGl0IGhhcyBzZWVkc1x1MjAxNGJ1dCBhIEZ1enp5IEVkZ2UgdW5kZXIgdGhlIEN1bGluYXJ5IChraXRjaGVuKSBsZW5zIGJlY2F1c2Ugd2UgcHV0IGl0IGluIHNhdm9yeSBwYXN0YSBzYXVjZSEnLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnVXNlIHRoZSBTY2hlbWEgU3dpdGNoZXIgdG9vbCB0byBmbGlwIGxlbnNlcyBhbmQgc2VlIGhvdyBzY2llbnRpc3RzIGFuZCBjaGVmcyBjbGFzc2lmeSB0aGUgc2FtZSBmb29kcyBkaWZmZXJlbnRseS4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnVHJ5IHRoZSBTY2hlbWEgU3dpdGNoZXIhJyxcbiAgfSxcbiAgc2NoZW1hX2NsYXNoOiB7XG4gICAgaWQ6ICdzY2hlbWFfY2xhc2gnLFxuICAgIGJhZGdlOiAnQ09OQ0VQVCA0IFx1MjAyMiBSQVBJRCBBREFQVEFUSU9OJyxcbiAgICB0aXRsZTogJ1NjaGVtYS1DbGFzaCBFdmVudCBJbmNvbWluZyEnLFxuICAgIHRlcm06ICdTY2hlbWEtQ2xhc2gnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBTY2hlbWEtQ2xhc2ggaGFwcGVucyB3aGVuIHRoZSBhY3RpdmUgcnVsZWJvb2sgc3VkZGVubHkgc3dhcHMgbWlkLXRhc2tcdTIwMTR0ZXN0aW5nIGhvdyBmYXN0IHlvdXIgYnJhaW4gY2FuIHN3aXRjaCBwZXJzcGVjdGl2ZXMhJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0lzIGEgSG90IERvZyBhIFNhbmR3aWNoPyBVbmRlciB0aGUgQ2xhc3NpYyBMdW5jaGJveCBsZW5zIGl0XHUyMDE5cyBhIEZ1enp5IEVkZ2VcdTIwMTR1bmRlciB0aGUgU3RydWN0dXJhbCBCcmVhZCtGaWxsaW5nIGxlbnMgaXQgbGVhcHMgaW53YXJkISBXYXRjaCB0aGUgdG9wIGJhbm5lciBmb3IgMnggQm9udXMgU3RhcnMuJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ1N3aXRjaGluZyBtZW50YWwgbGVuc2VzIHF1aWNrbHkgaXMgYSByZWFsLXdvcmxkIHN1cGVycG93ZXIgY2FsbGVkIGNvZ25pdGl2ZSBmbGV4aWJpbGl0eSEnLFxuICAgIGJ1dHRvbkxhYmVsOiAnQnJpbmcgb24gdGhlIENsYXNoIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgSVRFTVM6IFJlY29yZDxzdHJpbmcsIEl0ZW1EZWY+ID0ge1xuICAvLyA9PT0gQklSRFMgLyBDUkVBVFVSRVMgPT09XG4gIHJvYmluOiB7XG4gICAgaWQ6ICdyb2JpbicsXG4gICAgbmFtZTogJ1JvYmluJyxcbiAgICBpY29uOiAncm9iaW4nLFxuICAgIGNhdGVnb3J5OiAnQmlyZCcsXG4gICAgaGludDogJ1NtYWxsLCBmZWF0aGVyZWQsIHNpbmdzLCBidWlsZHMgbmVzdHMsIGFuZCBmbGllcyBldmVyeXdoZXJlLicsXG4gICAgdHJhaXRzOiBbJ0ZsaWVzIHdlbGwnLCAnRmVhdGhlcnMgJiBiZWFrJywgJ1NpbmdzJywgJ0J1aWxkcyB0cmVlIG5lc3RzJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMSB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdCdWxsc2V5ZSEgUm9iaW5zIGhhdmUgZXZlcnkgY2xhc3NpYyBcIkJpcmRcIiB0cmFpdCwgbWFraW5nIHRoZW0gdGhlIHRleHRib29rIHByb3RvdHlwZS4nLFxuICAgIH0sXG4gIH0sXG4gIHNwYXJyb3c6IHtcbiAgICBpZDogJ3NwYXJyb3cnLFxuICAgIG5hbWU6ICdTcGFycm93JyxcbiAgICBpY29uOiAnc3BhcnJvdycsXG4gICAgY2F0ZWdvcnk6ICdCaXJkJyxcbiAgICBoaW50OiAnVGlueSBldmVyeWRheSBzb25nYmlyZCBwZXJjaGVkIG9uIGJyYW5jaGVzIGFuZCBzaWRld2Fsa3MuJyxcbiAgICB0cmFpdHM6IFsnRmxpZXMgd2VsbCcsICdTbWFsbCAmIG5pbWJsZScsICdDaGlycHMnLCAnRmVhdGhlcmVkJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMSB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdTcG90IG9uISBMaWtlIHRoZSByb2JpbiwgYSBzcGFycm93IHNpdHMgcmlnaHQgaW4gdGhlIENvcmUgUHJvdG90eXBlIHJpbmcgb2YgQmlyZC4nLFxuICAgIH0sXG4gIH0sXG4gIGVhZ2xlOiB7XG4gICAgaWQ6ICdlYWdsZScsXG4gICAgbmFtZTogJ0VhZ2xlJyxcbiAgICBpY29uOiAnZWFnbGUnLFxuICAgIGNhdGVnb3J5OiAnQmlyZCcsXG4gICAgaGludDogJ0h1Z2Ugc29hcmluZyBiaXJkIG9mIHByZXlcdTIwMTRkZWZpbml0ZWx5IGEgYmlyZCwganVzdCBiaWdnZXIgYW5kIGZpZXJjZXIuJyxcbiAgICB0cmFpdHM6IFsnU29hcnMgaGlnaCcsICdMYXJnZSB3aW5nc3BhbicsICdTaGFycCB0YWxvbnMnLCAnRmVhdGhlcmVkJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMiB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdFYWdsZXMgYXJlIHR5cGljYWwgYmlyZHMsIHNpdHRpbmcganVzdCBvdXRzaWRlIHRoZSBzbWFsbCBzb25nYmlyZCBjb3JlLicsXG4gICAgfSxcbiAgfSxcbiAgZHVjazoge1xuICAgIGlkOiAnZHVjaycsXG4gICAgbmFtZTogJ0R1Y2snLFxuICAgIGljb246ICdkdWNrJyxcbiAgICBjYXRlZ29yeTogJ0JpcmQnLFxuICAgIGhpbnQ6ICdGbGllcyBhbmQgaGFzIGZlYXRoZXJzLCBidXQgc3BlbmRzIGxvdHMgb2YgdGltZSBzd2ltbWluZyB3aXRoIHdlYmJlZCBmZWV0LicsXG4gICAgdHJhaXRzOiBbJ1N3aW1zICYgZmxpZXMnLCAnV2ViYmVkIGZlZXQnLCAnRmxhdCBiaWxsJywgJ1dhdGVyZm93bCddLFxuICAgIHRhcmdldHM6IHsgZXZlcnlkYXk6IDIgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGV2ZXJ5ZGF5OiAnRHVja3MgYXJlIGNsZWFybHkgYmlyZHMsIHRob3VnaCBzd2ltbWluZyBhbmQgd2ViYmVkIGZlZXQgcHV0IHRoZW0gaW4gUmluZyAyIChUeXBpY2FsKS4nLFxuICAgIH0sXG4gIH0sXG4gIG9zdHJpY2g6IHtcbiAgICBpZDogJ29zdHJpY2gnLFxuICAgIG5hbWU6ICdPc3RyaWNoJyxcbiAgICBpY29uOiAnb3N0cmljaCcsXG4gICAgY2F0ZWdvcnk6ICdCaXJkJyxcbiAgICBoaW50OiAnR2lhbnQgcnVubmVyIHdpdGggZmVhdGhlcnMsIGJ1dCB3YXkgdG9vIGhlYXZ5IHRvIGZseSEnLFxuICAgIHRyYWl0czogWydDYW5ub3QgZmx5JywgJ1J1bnMgZmFzdCcsICdIdWdlIGVnZ3MnLCAnRmVhdGhlcmVkJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMyB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdPc3RyaWNoZXMgYXJlIHJlYWwgYmlyZHMsIGJ1dCBiZWluZyBnaWFudCBhbmQgZmxpZ2h0bGVzcyBwdXRzIHRoZW0gaW4gUmluZyAzIChVbnVzdWFsKS4nLFxuICAgIH0sXG4gIH0sXG4gIHBlbmd1aW46IHtcbiAgICBpZDogJ3Blbmd1aW4nLFxuICAgIG5hbWU6ICdQZW5ndWluJyxcbiAgICBpY29uOiAncGVuZ3VpbicsXG4gICAgY2F0ZWdvcnk6ICdCaXJkJyxcbiAgICBoaW50OiAnV2FkZGxlcyBvbiBpY2UgYW5kIHN3aW1zIGxpa2UgYSBmaXNoXHUyMDE0d2luZ3MgYWN0IGxpa2UgZmxpcHBlcnMhJyxcbiAgICB0cmFpdHM6IFsnQ2Fubm90IGZseScsICdFeHBlcnQgc3dpbW1lcicsICdUdXhlZG8gZmVhdGhlcnMnLCAnTGF5cyBlZ2dzJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMyB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdQZW5ndWlucyBhcmUgYmlyZHMsIHlldCBzd2ltbWluZyBpbnN0ZWFkIG9mIGZseWluZyBtYWtlcyB0aGVtIGFuIFVudXN1YWwgTWVtYmVyIChSaW5nIDMpLicsXG4gICAgfSxcbiAgfSxcbiAgYmF0OiB7XG4gICAgaWQ6ICdiYXQnLFxuICAgIG5hbWU6ICdCYXQnLFxuICAgIGljb246ICdiYXQnLFxuICAgIGNhdGVnb3J5OiAnQmlyZCcsXG4gICAgaGludDogJ0ZsaWVzIHRocm91Z2ggdGhlIG5pZ2h0IHNreSB3aXRoIHdpbmdzXHUyMDE0d2FpdCwgaXQgaGFzIGZ1ciwgbm90IGZlYXRoZXJzIScsXG4gICAgdHJhaXRzOiBbJ0ZsaWVzIGF0IG5pZ2h0JywgJ0xlYXRoZXJ5IHdpbmdzJywgJ01hbW1hbCAoZnVyKScsICdObyBiZWFrJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogNCB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdDbGFzc2ljIEZ1enp5IEVkZ2UhIEJhdHMgZmx5IGxpa2UgYmlyZHMsIHdoaWNoIHRyaWNrcyBvdXIgYnJhaW5zXHUyMDE0YnV0IHRoZXkgYXJlIG1hbW1hbHMuJyxcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PSBGVVJOSVRVUkUgPT09XG4gIGNoYWlyOiB7XG4gICAgaWQ6ICdjaGFpcicsXG4gICAgbmFtZTogJ1dvb2RlbiBDaGFpcicsXG4gICAgaWNvbjogJ2NoYWlyJyxcbiAgICBjYXRlZ29yeTogJ0Z1cm5pdHVyZScsXG4gICAgaGludDogJ0ZvdXIgbGVncywgYSBiYWNrcmVzdCwgYW5kIGEgc2VhdFx1MjAxNGZvdW5kIGluIGFsbW9zdCBldmVyeSByb29tLicsXG4gICAgdHJhaXRzOiBbJ0ZvciBzaXR0aW5nJywgJzQgbGVncyAmIGJhY2tyZXN0JywgJ0luZG9vciBzdGFwbGUnLCAnU29saWQgZnJhbWUnXSxcbiAgICB0YXJnZXRzOiB7IGV2ZXJ5ZGF5OiAxIH0sXG4gICAgZXhwbGFuYXRpb25zOiB7XG4gICAgICBldmVyeWRheTogJ1dvb2RlbiBDaGFpciBpcyB0aGUgIzEgcHJvdG90eXBlIHBlb3BsZSBwaWN0dXJlIHdoZW4gdGhleSBoZWFyIFwiRnVybml0dXJlXCIhJyxcbiAgICB9LFxuICB9LFxuICBzb2ZhOiB7XG4gICAgaWQ6ICdzb2ZhJyxcbiAgICBuYW1lOiAnU29mYScsXG4gICAgaWNvbjogJ3NvZmEnLFxuICAgIGNhdGVnb3J5OiAnRnVybml0dXJlJyxcbiAgICBoaW50OiAnQmlnIGNvenkgY2VudGVycGllY2Ugb2YgdGhlIGxpdmluZyByb29tLicsXG4gICAgdHJhaXRzOiBbJ0N1c2hpb25lZCBzZWF0aW5nJywgJ0xpdmluZyByb29tIGFuY2hvcicsICdIZWF2eSAmIHN0dXJkeSddLFxuICAgIHRhcmdldHM6IHsgZXZlcnlkYXk6IDEgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGV2ZXJ5ZGF5OiAnU29mYXMgYXJlIENvcmUgUHJvdG90eXBlcyBvZiBob21lIGZ1cm5pdHVyZVx1MjAxNGxhcmdlLCBjdXNoaW9uZWQsIGFuZCBidWlsdCBmb3IgZ2F0aGVyaW5nLicsXG4gICAgfSxcbiAgfSxcbiAgdGFibGU6IHtcbiAgICBpZDogJ3RhYmxlJyxcbiAgICBuYW1lOiAnRGluaW5nIFRhYmxlJyxcbiAgICBpY29uOiAndGFibGUnLFxuICAgIGNhdGVnb3J5OiAnRnVybml0dXJlJyxcbiAgICBoaW50OiAnRmxhdCB3b29kZW4gc3VyZmFjZSBvbiBmb3VyIGxlZ3MgZm9yIG1lYWxzIGFuZCBob21ld29yay4nLFxuICAgIHRyYWl0czogWydGbGF0IHN1cmZhY2UnLCAnRm91ciBsZWdzJywgJ0RhaWx5IHVzZScsICdXb29kIGZyYW1lJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMiB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdEaW5pbmcgVGFibGVzIGFyZSBjbGFzc2ljIFR5cGljYWwgRnVybml0dXJlXHUyMDE0cmlnaHQgbmV4dCB0byBjaGFpcnMgYW5kIHNvZmFzLicsXG4gICAgfSxcbiAgfSxcbiAgc3Rvb2w6IHtcbiAgICBpZDogJ3N0b29sJyxcbiAgICBuYW1lOiAnQmFyIFN0b29sJyxcbiAgICBpY29uOiAnc3Rvb2wnLFxuICAgIGNhdGVnb3J5OiAnRnVybml0dXJlJyxcbiAgICBoaW50OiAnQSB0YWxsIHNlYXQgd2l0aCBubyBiYWNrcmVzdCBvciBhcm1yZXN0cy4nLFxuICAgIHRyYWl0czogWydTZWF0IG9ubHknLCAnTm8gYmFja3Jlc3QnLCAnVGFsbCBsZWdzJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMiB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdBIEJhciBTdG9vbCBpcyBjbGVhcmx5IGZ1cm5pdHVyZSAoVHlwaWNhbCksIGp1c3Qgc2ltcGxlciB0aGFuIGEgZnVsbCBjaGFpci4nLFxuICAgIH0sXG4gIH0sXG4gIGJlYW5iYWc6IHtcbiAgICBpZDogJ2JlYW5iYWcnLFxuICAgIG5hbWU6ICdCZWFuYmFnJyxcbiAgICBpY29uOiAnYmVhbmJhZycsXG4gICAgY2F0ZWdvcnk6ICdGdXJuaXR1cmUnLFxuICAgIGhpbnQ6ICdTcXVpc2h5IGZhYnJpYyBzYWNrIHlvdSBzaW5rIGludG9cdTIwMTRubyBsZWdzIG9yIHdvb2RlbiBmcmFtZSEnLFxuICAgIHRyYWl0czogWydObyBsZWdzJywgJ1NvZnQgJiBzaGFwZWxlc3MnLCAnQ2FzdWFsIHNlYXRpbmcnXSxcbiAgICB0YXJnZXRzOiB7IGV2ZXJ5ZGF5OiAzIH0sXG4gICAgZXhwbGFuYXRpb25zOiB7XG4gICAgICBldmVyeWRheTogJ0JlYW5iYWdzIGxldCB5b3Ugc2l0LCBidXQgbGFja2luZyBsZWdzIG9yIGEgcmlnaWQgZnJhbWUgbWFrZXMgdGhlbSBVbnVzdWFsIEZ1cm5pdHVyZS4nLFxuICAgIH0sXG4gIH0sXG4gIGN1c2hpb246IHtcbiAgICBpZDogJ2N1c2hpb24nLFxuICAgIG5hbWU6ICdGbG9vciBDdXNoaW9uJyxcbiAgICBpY29uOiAnY3VzaGlvbicsXG4gICAgY2F0ZWdvcnk6ICdGdXJuaXR1cmUnLFxuICAgIGhpbnQ6ICdJcyBhIHRoaWNrIHBpbGxvdyBvbiB0aGUgcnVnIHJlYWxseSBmdXJuaXR1cmUsIG9yIGp1c3QgYmVkZGluZz8nLFxuICAgIHRyYWl0czogWydTb2Z0IHBpbGxvdycsICdTaXRzIG9uIGZsb29yJywgJ0JvcmRlcmxpbmUgZGVjb3InXSxcbiAgICB0YXJnZXRzOiB7IGV2ZXJ5ZGF5OiA0IH0sXG4gICAgZXhwbGFuYXRpb25zOiB7XG4gICAgICBldmVyeWRheTogJ0Zsb29yIEN1c2hpb25zIHNpdCByaWdodCBvbiB0aGUgRnV6enkgRWRnZSBiZXR3ZWVuIGZ1cm5pdHVyZSBhbmQgc29mdCBkZWNvciEnLFxuICAgIH0sXG4gIH0sXG4gIGxhbXA6IHtcbiAgICBpZDogJ2xhbXAnLFxuICAgIG5hbWU6ICdEZXNrIExhbXAnLFxuICAgIGljb246ICdsYW1wJyxcbiAgICBjYXRlZ29yeTogJ0Z1cm5pdHVyZScsXG4gICAgaGludDogJ1BsdWdzIGludG8gdGhlIHdhbGwgdG8gZ2l2ZSBsaWdodFx1MjAxNGZ1cm5pdHVyZSBvciBlbGVjdHJpY2FsIGFwcGxpYW5jZT8nLFxuICAgIHRyYWl0czogWydOZWVkcyBlbGVjdHJpY2l0eScsICdHaXZlcyBsaWdodCcsICdTaXRzIG9uIGEgZGVzayddLFxuICAgIHRhcmdldHM6IHsgZXZlcnlkYXk6IDQgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGV2ZXJ5ZGF5OiAnRGVzayBMYW1wcyBsaXZlIG9uIHRoZSBGdXp6eSBFZGdlXHUyMDE0c29tZSBzdG9yZXMgY2FsbCB0aGVtIGZ1cm5pdHVyZSwgb3RoZXJzIGNhbGwgdGhlbSBsaWdodGluZyEnLFxuICAgIH0sXG4gIH0sXG5cbiAgLy8gPT09IFZFSElDTEVTID09PVxuICBjYXI6IHtcbiAgICBpZDogJ2NhcicsXG4gICAgbmFtZTogJ0NhcicsXG4gICAgaWNvbjogJ2NhcicsXG4gICAgY2F0ZWdvcnk6ICdWZWhpY2xlJyxcbiAgICBoaW50OiAnRm91ciB3aGVlbHMsIHN0ZWVyaW5nIHdoZWVsLCBlbmdpbmUsIGFuZCBkcml2ZXMgb24gcm9hZHMuJyxcbiAgICB0cmFpdHM6IFsnNCB3aGVlbHMnLCAnRW5naW5lIHBvd2VyZWQnLCAnQ2FycmllcyBwYXNzZW5nZXJzJywgJ1JvYWQgdHJhdmVsJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMSB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdDYXIgaXMgdGhlIENvcmUgUHJvdG90eXBlIG9mIFZlaGljbGVcdTIwMTRhbG1vc3QgZXZlcnlvbmUgcGljdHVyZXMgYSBjYXIgZmlyc3QhJyxcbiAgICB9LFxuICB9LFxuICBidXM6IHtcbiAgICBpZDogJ2J1cycsXG4gICAgbmFtZTogJ1NjaG9vbCBCdXMnLFxuICAgIGljb246ICdidXMnLFxuICAgIGNhdGVnb3J5OiAnVmVoaWNsZScsXG4gICAgaGludDogJ0JpZyB5ZWxsb3cgcm9hZCB2ZWhpY2xlIGNhcnJ5aW5nIGxvdHMgb2YgcGFzc2VuZ2Vycy4nLFxuICAgIHRyYWl0czogWydXaGVlbHMgJiBlbmdpbmUnLCAnUHVibGljIHRyYW5zaXQnLCAnRHJpdmVzIG9uIHJvYWRzJ10sXG4gICAgdGFyZ2V0czogeyBldmVyeWRheTogMSB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgZXZlcnlkYXk6ICdCdXNlcyBzaGFyZSBhbG1vc3QgZXZlcnkgY29yZSB2ZWhpY2xlIHRyYWl0XHUyMDE0ZW5naW5lLCB3aGVlbHMsIHN0ZWVyaW5nLCBhbmQgcm9hZHMuJyxcbiAgICB9LFxuICB9LFxuICBiaWN5Y2xlOiB7XG4gICAgaWQ6ICdiaWN5Y2xlJyxcbiAgICBuYW1lOiAnQmljeWNsZScsXG4gICAgaWNvbjogJ2JpY3ljbGUnLFxuICAgIGNhdGVnb3J5OiAnVmVoaWNsZScsXG4gICAgaGludDogJ1R3byB3aGVlbHMgYW5kIGhhbmRsZWJhcnMsIHBvd2VyZWQgYnkgeW91ciBvd24gcGVkYWxzIScsXG4gICAgdHJhaXRzOiBbJzIgd2hlZWxzJywgJ0h1bWFuLXBvd2VyZWQnLCAnUm9hZC9wYXRoIHRyYXZlbCddLFxuICAgIHRhcmdldHM6IHsgZXZlcnlkYXk6IDIgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGV2ZXJ5ZGF5OiAnQmljeWNsZXMgYXJlIFR5cGljYWwgVmVoaWNsZXNcdTIwMTRubyBlbmdpbmUsIHlldCBjbGVhcmx5IGJ1aWx0IGZvciB3aGVlbGVkIHRyYW5zcG9ydGF0aW9uLicsXG4gICAgfSxcbiAgfSxcbiAgYWlycGxhbmU6IHtcbiAgICBpZDogJ2FpcnBsYW5lJyxcbiAgICBuYW1lOiAnQWlycGxhbmUnLFxuICAgIGljb246ICdhaXJwbGFuZScsXG4gICAgY2F0ZWdvcnk6ICdWZWhpY2xlJyxcbiAgICBoaW50OiAnQ2FycmllcyB0cmF2ZWxlcnMgYWNyb3NzIGNvbnRpbmVudHMgdGhyb3VnaCB0aGUgc2t5LicsXG4gICAgdHJhaXRzOiBbJ0ZsaWVzIGluIGFpcicsICdKZXQgZW5naW5lcycsICdMb25nLWRpc3RhbmNlIHRyYXZlbCddLFxuICAgIHRhcmdldHM6IHsgZXZlcnlkYXk6IDIgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGV2ZXJ5ZGF5OiAnQWlycGxhbmVzIGFyZSBUeXBpY2FsIFZlaGljbGVzXHUyMDE0ZGlmZmVyZW50IG1lZGl1bSAoc2t5KSwgc2FtZSBjb3JlIHRyYXZlbCBwdXJwb3NlLicsXG4gICAgfSxcbiAgfSxcbiAgc2thdGVib2FyZDoge1xuICAgIGlkOiAnc2thdGVib2FyZCcsXG4gICAgbmFtZTogJ1NrYXRlYm9hcmQnLFxuICAgIGljb246ICdza2F0ZWJvYXJkJyxcbiAgICBjYXRlZ29yeTogJ1ZlaGljbGUnLFxuICAgIGhpbnQ6ICdBIHdvb2RlbiBkZWNrIHdpdGggZm91ciB0aW55IHdoZWVsc1x1MjAxNHRveSwgc3BvcnRzIGdlYXIsIG9yIHZlaGljbGU/JyxcbiAgICB0cmFpdHM6IFsnNCBzbWFsbCB3aGVlbHMnLCAnRm9vdC1wdXNoZWQnLCAnU3BvcnQgJiBzaG9ydCB0cmlwcyddLFxuICAgIHRhcmdldHM6IHsgZXZlcnlkYXk6IDMgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGV2ZXJ5ZGF5OiAnU2thdGVib2FyZHMgbW92ZSB5b3UgYWxvbmcgc2lkZXdhbGtzLCBwbGFjaW5nIHRoZW0gaW4gVW51c3VhbCBWZWhpY2xlIChSaW5nIDMpLicsXG4gICAgfSxcbiAgfSxcbiAgc3VibWFyaW5lOiB7XG4gICAgaWQ6ICdzdWJtYXJpbmUnLFxuICAgIG5hbWU6ICdTdWJtYXJpbmUnLFxuICAgIGljb246ICdzdWJtYXJpbmUnLFxuICAgIGNhdGVnb3J5OiAnVmVoaWNsZScsXG4gICAgaGludDogJ0RpdmVzIGRlZXAgYmVuZWF0aCB0aGUgb2NlYW4gd2F2ZXMgd2l0aCBhIGNyZXcgaW5zaWRlLicsXG4gICAgdHJhaXRzOiBbJ1VuZGVyd2F0ZXIgY3JhZnQnLCAnTm8gd2hlZWxzJywgJ1NwZWNpYWxpemVkIGNyZXcnXSxcbiAgICB0YXJnZXRzOiB7IGV2ZXJ5ZGF5OiAzIH0sXG4gICAgZXhwbGFuYXRpb25zOiB7XG4gICAgICBldmVyeWRheTogJ1N1Ym1hcmluZXMgYXJlIHJlYWwgdmVoaWNsZXMsIGJ1dCBkaXZpbmcgdW5kZXJ3YXRlciBtYWtlcyB0aGVtIGFuIFVudXN1YWwgTWVtYmVyLicsXG4gICAgfSxcbiAgfSxcbiAgZWxldmF0b3I6IHtcbiAgICBpZDogJ2VsZXZhdG9yJyxcbiAgICBuYW1lOiAnRWxldmF0b3InLFxuICAgIGljb246ICdlbGV2YXRvcicsXG4gICAgY2F0ZWdvcnk6ICdWZWhpY2xlJyxcbiAgICBoaW50OiAnQ2FycmllcyBwZW9wbGUgdXAgYW5kIGRvd24gaW5zaWRlIGEgYnVpbGRpbmdcdTIwMTRubyB3aGVlbHMsIG5vIHN0ZWVyaW5nIScsXG4gICAgdHJhaXRzOiBbJ01vdmVzIHZlcnRpY2FsbHknLCAnSW5zaWRlIGJ1aWxkaW5ncycsICdObyBzdGVlcmluZyB3aGVlbCddLFxuICAgIHRhcmdldHM6IHsgZXZlcnlkYXk6IDQgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGV2ZXJ5ZGF5OiAnQ2xhc3NpYyBGdXp6eSBFZGdlISBFbGV2YXRvcnMgdHJhbnNwb3J0IHBlb3BsZSBldmVyeSBkYXksIHlldCByYXJlbHkgZmVlbCBsaWtlIGEgXCJ2ZWhpY2xlXCIuJyxcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PSBGUlVJVDogQk9UQU5JQ0FMIHZzIENVTElOQVJZID09PVxuICBhcHBsZToge1xuICAgIGlkOiAnYXBwbGUnLFxuICAgIG5hbWU6ICdBcHBsZScsXG4gICAgaWNvbjogJ2FwcGxlJyxcbiAgICBjYXRlZ29yeTogJ0ZydWl0JyxcbiAgICBoaW50OiAnU3dlZXQsIGNyaXNwLCBncm93cyBvbiB0cmVlcywgYW5kIGhhcyBzZWVkcyBpbiBpdHMgY29yZS4nLFxuICAgIHRyYWl0czogWydTd2VldCAmIGNyaXNwJywgJ1NlZWRzIGluc2lkZScsICdHcm93cyBmcm9tIGJsb3Nzb20nXSxcbiAgICB0YXJnZXRzOiB7IGJvdGFuaWNhbDogMSwgY3VsaW5hcnk6IDEgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGJvdGFuaWNhbDogJ0FwcGxlIGlzIGEgQ29yZSBGcnVpdCBpbiBib3RhbnlcdTIwMTRpdCBkZXZlbG9wcyBkaXJlY3RseSBmcm9tIGFuIGFwcGxlIGJsb3Nzb20gd2l0aCBzZWVkcy4nLFxuICAgICAgY3VsaW5hcnk6ICdBcHBsZSBpcyBhbHNvIGEgQ29yZSBGcnVpdCBpbiB0aGUga2l0Y2hlblx1MjAxNHN3ZWV0LCBqdWljeSwgYW5kIGdyZWF0IGluIHBpZXMhJyxcbiAgICB9LFxuICB9LFxuICBiYW5hbmE6IHtcbiAgICBpZDogJ2JhbmFuYScsXG4gICAgbmFtZTogJ0JhbmFuYScsXG4gICAgaWNvbjogJ2JhbmFuYScsXG4gICAgY2F0ZWdvcnk6ICdGcnVpdCcsXG4gICAgaGludDogJ1N3ZWV0IHllbGxvdyBzbmFjazsgYm90YW5pc3RzIGFjdHVhbGx5IGNhbGwgaXQgYSBiZXJyeSEnLFxuICAgIHRyYWl0czogWydTd2VldCBzbmFjaycsICdQZWVsYWJsZSBza2luJywgJ0JvdGFuaWNhbCBiZXJyeSddLFxuICAgIHRhcmdldHM6IHsgYm90YW5pY2FsOiAyLCBjdWxpbmFyeTogMSB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgYm90YW5pY2FsOiAnSW4gYm90YW55LCBiYW5hbmFzIGFyZSBUeXBpY2FsIGZydWl0cyAodGVjaG5pY2FsbHkgYmVycmllcyB3aXRoIHRpbnkgc29mdCBzZWVkcyEpLicsXG4gICAgICBjdWxpbmFyeTogJ0luIHRoZSBraXRjaGVuLCBiYW5hbmFzIGFyZSBhIENvcmUgRnJ1aXQgcHJvdG90eXBlXHUyMDE0c3dlZXQgYW5kIGxvdmVkIGluIHNtb290aGllcy4nLFxuICAgIH0sXG4gIH0sXG4gIHN0cmF3YmVycnk6IHtcbiAgICBpZDogJ3N0cmF3YmVycnknLFxuICAgIG5hbWU6ICdTdHJhd2JlcnJ5JyxcbiAgICBpY29uOiAnc3RyYXdiZXJyeScsXG4gICAgY2F0ZWdvcnk6ICdGcnVpdCcsXG4gICAgaGludDogJ1N3ZWV0IHJlZCBkZXNzZXJ0IGZhdm9yaXRlXHUyMDE0YnV0IGl0cyBzZWVkcyBhcmUgb24gdGhlIE9VVFNJREUhJyxcbiAgICB0cmFpdHM6IFsnU3dlZXQgJiBqdWljeScsICdTZWVkcyBvbiBvdXRzaWRlJywgJ0FnZ3JlZ2F0ZSBhY2Nlc3NvcnkgZnJ1aXQnXSxcbiAgICB0YXJnZXRzOiB7IGJvdGFuaWNhbDogMywgY3VsaW5hcnk6IDEgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGJvdGFuaWNhbDogJ1Bsb3QgdHdpc3QhIEJvdGFuaWNhbGx5LCBzdHJhd2JlcnJpZXMgYXJlIFVudXN1YWwgYWNjZXNzb3J5IGZydWl0c1x1MjAxNHRoZSB0aW55IGRvdHMgYXJlIHRoZSByZWFsIGZydWl0cyEnLFxuICAgICAgY3VsaW5hcnk6ICdJbiB0aGUgQ3VsaW5hcnkgbGVucywgc3RyYXdiZXJyaWVzIGFyZSBhIENvcmUgRnJ1aXRcdTIwMTRzd2VldCwgYnJpZ2h0LCBhbmQgY2xhc3NpYyBpbiBkZXNzZXJ0cyEnLFxuICAgIH0sXG4gIH0sXG4gIHRvbWF0bzoge1xuICAgIGlkOiAndG9tYXRvJyxcbiAgICBuYW1lOiAnVG9tYXRvJyxcbiAgICBpY29uOiAndG9tYXRvJyxcbiAgICBjYXRlZ29yeTogJ0ZydWl0JyxcbiAgICBoaW50OiAnR3Jvd3MgZnJvbSBhIGZsb3dlciBmdWxsIG9mIHNlZWRzXHUyMDE0eWV0IHdlIHNsaWNlIGl0IGZvciBwaXp6YSBhbmQgc2Fsc2EhJyxcbiAgICB0cmFpdHM6IFsnR3Jvd3MgZnJvbSBmbG93ZXInLCAnUGFja2VkIHdpdGggc2VlZHMnLCAnU2F2b3J5IGZsYXZvciddLFxuICAgIHRhcmdldHM6IHsgYm90YW5pY2FsOiAxLCBjdWxpbmFyeTogNCB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgYm90YW5pY2FsOiAnVW5kZXIgdGhlIEJvdGFuaWNhbCBsZW5zLCBUb21hdG8gaXMgYSBDb3JlIEZydWl0IChhIHRydWUgYmVycnkgZ3Jvd24gZnJvbSBhIGZsb3dlcikhJyxcbiAgICAgIGN1bGluYXJ5OiAnVW5kZXIgdGhlIEN1bGluYXJ5IGxlbnMsIFRvbWF0byBqdW1wcyB0byBGdXp6eSBFZGdlXHUyMDE0Y2hlZnMgdHJlYXQgaXQgYXMgYSBzYXZvcnkgdmVnZXRhYmxlIScsXG4gICAgfSxcbiAgfSxcbiAgYXZvY2Fkbzoge1xuICAgIGlkOiAnYXZvY2FkbycsXG4gICAgbmFtZTogJ0F2b2NhZG8nLFxuICAgIGljb246ICdhdm9jYWRvJyxcbiAgICBjYXRlZ29yeTogJ0ZydWl0JyxcbiAgICBoaW50OiAnQ3JlYW15IGdyZWVuIGd1YWNhbW9sZSBzdGFyIHdpdGggb25lIGdpYW50IHBpdCBpbnNpZGUuJyxcbiAgICB0cmFpdHM6IFsnT25lIGJpZyBzZWVkJywgJ0NyZWFteSAmIHNhdm9yeScsICdTaW5nbGUtc2VlZGVkIGJlcnJ5J10sXG4gICAgdGFyZ2V0czogeyBib3RhbmljYWw6IDIsIGN1bGluYXJ5OiAzIH0sXG4gICAgZXhwbGFuYXRpb25zOiB7XG4gICAgICBib3RhbmljYWw6ICdCb3RhbmljYWxseSwgYW4gQXZvY2FkbyBpcyBhIFR5cGljYWwgZnJ1aXRcdTIwMTRzcGVjaWZpY2FsbHkgYSBsYXJnZSBzaW5nbGUtc2VlZGVkIGJlcnJ5IScsXG4gICAgICBjdWxpbmFyeTogJ0luIHRoZSBraXRjaGVuLCBpdHMgY3JlYW15IHNhdm9yeSB0YXN0ZSBtYWtlcyBBdm9jYWRvIGFuIFVudXN1YWwgZnJ1aXQgKFJpbmcgMykuJyxcbiAgICB9LFxuICB9LFxuICBjdWN1bWJlcjoge1xuICAgIGlkOiAnY3VjdW1iZXInLFxuICAgIG5hbWU6ICdDdWN1bWJlcicsXG4gICAgaWNvbjogJ2N1Y3VtYmVyJyxcbiAgICBjYXRlZ29yeTogJ0ZydWl0JyxcbiAgICBoaW50OiAnQ3J1bmNoeSBncmVlbiBzYWxhZCBzdGFwbGVcdTIwMTRsb29rIGluc2lkZSBhbmQgeW91XHUyMDE5bGwgc2VlIHJvd3Mgb2Ygc2VlZHMhJyxcbiAgICB0cmFpdHM6IFsnUm93cyBvZiBzZWVkcycsICdHcm93cyBmcm9tIGZsb3dlcicsICdDcmlzcCBzYWxhZCB2ZWdnaWUnXSxcbiAgICB0YXJnZXRzOiB7IGJvdGFuaWNhbDogMiwgY3VsaW5hcnk6IDQgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGJvdGFuaWNhbDogJ0JvdGFuaWNhbGx5LCBDdWN1bWJlciBpcyBhIFR5cGljYWwgZnJ1aXQgKHNhbWUgbWVsb24gZmFtaWx5IGFzIHdhdGVybWVsb24pIScsXG4gICAgICBjdWxpbmFyeTogJ0luIHRoZSBDdWxpbmFyeSBsZW5zLCBDdWN1bWJlciBzaXRzIG9uIHRoZSBGdXp6eSBFZGdlXHUyMDE0YWxtb3N0IGV2ZXJ5b25lIGNvb2tzIGl0IGFzIGEgdmVnZXRhYmxlLicsXG4gICAgfSxcbiAgfSxcbiAgcGVhbnV0OiB7XG4gICAgaWQ6ICdwZWFudXQnLFxuICAgIG5hbWU6ICdQZWFudXQnLFxuICAgIGljb246ICdwZWFudXQnLFxuICAgIGNhdGVnb3J5OiAnRnJ1aXQnLFxuICAgIGhpbnQ6ICdDcnVuY2h5IHNuYWNrIHBvZCB0aGF0IGdyb3dzIHVuZGVyZ3JvdW5kXHUyMDE0YSBsZWd1bWUsIG5vdCBhIHN3ZWV0IGZydWl0IScsXG4gICAgdHJhaXRzOiBbJ0RyeSBzZWVkIHBvZCcsICdHcm93cyB1bmRlcmdyb3VuZCcsICdTYXZvcnkvc2FsdHkgc25hY2snXSxcbiAgICB0YXJnZXRzOiB7IGJvdGFuaWNhbDogMywgY3VsaW5hcnk6IDQgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGJvdGFuaWNhbDogJ0JvdGFuaWNhbGx5LCBhIHBlYW51dCBzaGVsbCBpcyBhbiBVbnVzdWFsIGRyeSBmcnVpdCAoYSBsZWd1bWUgcG9kKSBob2xkaW5nIHNlZWRzIScsXG4gICAgICBjdWxpbmFyeTogJ0luIHRoZSBraXRjaGVuLCBwZWFudXRzIGFyZSBvbiB0aGUgRnV6enkgRWRnZSBvZiBmcnVpdFx1MjAxNHdlIHRyZWF0IHRoZW0gYXMgc2F2b3J5IG51dHMhJyxcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PSBTQU5EV0lDSEVTICYgU0NIRU1BIENMQVNIID09PVxuICBjbHViX3NhbmR3aWNoOiB7XG4gICAgaWQ6ICdjbHViX3NhbmR3aWNoJyxcbiAgICBuYW1lOiAnQ2x1YiBTYW5kd2ljaCcsXG4gICAgaWNvbjogJ2NsdWJfc2FuZHdpY2gnLFxuICAgIGNhdGVnb3J5OiAnU2FuZHdpY2gnLFxuICAgIGhpbnQ6ICdUb2FzdGVkIGJyZWFkIHNsaWNlcyBzdGFja2VkIHdpdGggbGV0dHVjZSwgdG9tYXRvLCBhbmQgZmlsbGluZy4nLFxuICAgIHRyYWl0czogWydUd28gYnJlYWQgc2xpY2VzJywgJ0xheWVyZWQgZmlsbGluZycsICdIYW5kaGVsZCBsdW5jaCddLFxuICAgIHRhcmdldHM6IHsgY2xhc3NpY19zYW5kd2ljaDogMSwgc3RydWN0dXJhbF9zYW5kd2ljaDogMSB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgY2xhc3NpY19zYW5kd2ljaDogJ0J1bGxzZXllISBTdGFja2VkIHNsaWNlcyBvZiBicmVhZCB3aXRoIGZpbGxpbmcgaXMgdGhlIENvcmUgUHJvdG90eXBlIG9mIFNhbmR3aWNoLicsXG4gICAgICBzdHJ1Y3R1cmFsX3NhbmR3aWNoOiAnQ29yZSBQcm90b3R5cGUgaW4gYm90aCBsZW5zZXNcdTIwMTRjbGFzc2ljIGxheWVyZWQgYnJlYWQgaG9sZGluZyBhIHNhdm9yeSBmaWxsaW5nIScsXG4gICAgfSxcbiAgfSxcbiAgYnVyZ2VyOiB7XG4gICAgaWQ6ICdidXJnZXInLFxuICAgIG5hbWU6ICdCdXJnZXInLFxuICAgIGljb246ICdidXJnZXInLFxuICAgIGNhdGVnb3J5OiAnU2FuZHdpY2gnLFxuICAgIGhpbnQ6ICdBIGhvdCBwYXR0eSB0dWNrZWQgYmV0d2VlbiBhIHRvcCBidW4gYW5kIGEgYm90dG9tIGJ1bi4nLFxuICAgIHRyYWl0czogWydUb3AgJiBib3R0b20gYnVuJywgJ0hvdCBzYXZvcnkgcGF0dHknLCAnSGFuZGhlbGQnXSxcbiAgICB0YXJnZXRzOiB7IGNsYXNzaWNfc2FuZHdpY2g6IDIsIHN0cnVjdHVyYWxfc2FuZHdpY2g6IDEgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGNsYXNzaWNfc2FuZHdpY2g6ICdBIEJ1cmdlciB1c2VzIGEgcm91bmQgYnVuIGluc3RlYWQgb2Ygc2xpY2VkIGxvYWYgYnJlYWQsIHB1dHRpbmcgaXQgaW4gVHlwaWNhbCAoUmluZyAyKS4nLFxuICAgICAgc3RydWN0dXJhbF9zYW5kd2ljaDogJ1N0cnVjdHVyYWxseSwgdHdvIHBpZWNlcyBvZiBicmVhZCBhcm91bmQgYSBmaWxsaW5nID0gQ29yZSBQcm90b3R5cGUgKFJpbmcgMSkhJyxcbiAgICB9LFxuICB9LFxuICBob3Rkb2c6IHtcbiAgICBpZDogJ2hvdGRvZycsXG4gICAgbmFtZTogJ0hvdCBEb2cnLFxuICAgIGljb246ICdob3Rkb2cnLFxuICAgIGNhdGVnb3J5OiAnU2FuZHdpY2gnLFxuICAgIGhpbnQ6ICdUaGUgaW50ZXJuZXRcdTIwMTlzIGZhdm9yaXRlIGRlYmF0ZTogYSBmcmFua2Z1cnRlciBpbnNpZGUgT05FIGhpbmdlZCBidW4hJyxcbiAgICB0cmFpdHM6IFsnU2luZ2xlIGhpbmdlZCBidW4nLCAnT3BlbiB0b3AnLCAnSGFuZGhlbGQgbWVhdCddLFxuICAgIHRhcmdldHM6IHsgY2xhc3NpY19zYW5kd2ljaDogNCwgc3RydWN0dXJhbF9zYW5kd2ljaDogMiB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgY2xhc3NpY19zYW5kd2ljaDogJ0NsYXNzaWMgTHVuY2hib3ggTGVuczogT25lIGhpbmdlZCBidW4gcHV0cyBIb3QgRG9nIHJpZ2h0IG9uIHRoZSBGdXp6eSBFZGdlIChSaW5nIDQpIScsXG4gICAgICBzdHJ1Y3R1cmFsX3NhbmR3aWNoOiAnU3RydWN0dXJhbCBMZW5zOiBCcmVhZCBjcmFkbGluZyBhIHNhdm9yeSBmaWxsaW5nIG1vdmVzIEhvdCBEb2cgaW53YXJkIHRvIFR5cGljYWwgKFJpbmcgMikhJyxcbiAgICB9LFxuICB9LFxuICB0YWNvOiB7XG4gICAgaWQ6ICd0YWNvJyxcbiAgICBuYW1lOiAnVGFjbycsXG4gICAgaWNvbjogJ3RhY28nLFxuICAgIGNhdGVnb3J5OiAnU2FuZHdpY2gnLFxuICAgIGhpbnQ6ICdBIGZvbGRlZCBjb3JuIG9yIGZsb3VyIHRvcnRpbGxhIGNyYWRsaW5nIGNydW5jaHkgdG9wcGluZ3MuJyxcbiAgICB0cmFpdHM6IFsnRm9sZGVkIHRvcnRpbGxhJywgJ1Utc2hhcGVkIHNoZWxsJywgJ1Nhdm9yeSBmaWxsaW5nJ10sXG4gICAgdGFyZ2V0czogeyBjbGFzc2ljX3NhbmR3aWNoOiA0LCBzdHJ1Y3R1cmFsX3NhbmR3aWNoOiAzIH0sXG4gICAgZXhwbGFuYXRpb25zOiB7XG4gICAgICBjbGFzc2ljX3NhbmR3aWNoOiAnVW5kZXIgQ2xhc3NpYyBydWxlcywgYSBmb2xkZWQgdG9ydGlsbGEgaXMgZmlybWx5IG9uIHRoZSBGdXp6eSBFZGdlIChSaW5nIDQpLicsXG4gICAgICBzdHJ1Y3R1cmFsX3NhbmR3aWNoOiAnVW5kZXIgU3RydWN0dXJhbCBydWxlcywgYSBmb2xkZWQgd3JhcCBhcm91bmQgZmlsbGluZyBzaXRzIGF0IFVudXN1YWwgKFJpbmcgMykuJyxcbiAgICB9LFxuICB9LFxuICBidXJyaXRvOiB7XG4gICAgaWQ6ICdidXJyaXRvJyxcbiAgICBuYW1lOiAnQnVycml0bycsXG4gICAgaWNvbjogJ2J1cnJpdG8nLFxuICAgIGNhdGVnb3J5OiAnU2FuZHdpY2gnLFxuICAgIGhpbnQ6ICdGaWxsaW5nIGNvbXBsZXRlbHkgcm9sbGVkIGFuZCBzZWFsZWQgaW5zaWRlIGEgd2FybSB0b3J0aWxsYS4nLFxuICAgIHRyYWl0czogWydGdWxseSB3cmFwcGVkJywgJ1RvcnRpbGxhIGV4dGVyaW9yJywgJ0hhbmRoZWxkIG1lYWwnXSxcbiAgICB0YXJnZXRzOiB7IGNsYXNzaWNfc2FuZHdpY2g6IDQsIHN0cnVjdHVyYWxfc2FuZHdpY2g6IDMgfSxcbiAgICBleHBsYW5hdGlvbnM6IHtcbiAgICAgIGNsYXNzaWNfc2FuZHdpY2g6ICdDbGFzc2ljIHJ1bGVzIHB1dCBzZWFsZWQgd3JhcHMgb24gdGhlIEZ1enp5IEVkZ2VcdTIwMTRub3QgdHdvIHNsaWNlcyBvZiBicmVhZCEnLFxuICAgICAgc3RydWN0dXJhbF9zYW5kd2ljaDogJ1N0cnVjdHVyYWxseSwgZG91Z2ggY29tcGxldGVseSBlbmNsb3NpbmcgZmlsbGluZyBtYWtlcyBpdCBhbiBVbnVzdWFsIGNvdXNpbiAoUmluZyAzKS4nLFxuICAgIH0sXG4gIH0sXG4gIHBpenphOiB7XG4gICAgaWQ6ICdwaXp6YScsXG4gICAgbmFtZTogJ1BpenphIFNsaWNlJyxcbiAgICBpY29uOiAncGl6emEnLFxuICAgIGNhdGVnb3J5OiAnU2FuZHdpY2gnLFxuICAgIGhpbnQ6ICdDcnVzdCBvbmx5IG9uIHRoZSBib3R0b20sIHRvcHBpbmdzIG9wZW4gb24gdG9wXHUyMDE0dW5sZXNzIHlvdSBmb2xkIGl0IScsXG4gICAgdHJhaXRzOiBbJ0ZsYXQgZG91Z2ggYmFzZScsICdPcGVuLWZhY2VkJywgJ0Jha2VkIGNoZWVzZSddLFxuICAgIHRhcmdldHM6IHsgY2xhc3NpY19zYW5kd2ljaDogNCwgc3RydWN0dXJhbF9zYW5kd2ljaDogNCB9LFxuICAgIGV4cGxhbmF0aW9uczoge1xuICAgICAgY2xhc3NpY19zYW5kd2ljaDogJ09wZW4tZmFjZWQgY3J1c3Qgd2l0aCBtZWx0ZWQgdG9wcGluZ3Mgc3RheXMgb24gdGhlIEZ1enp5IEVkZ2UgKFJpbmcgNCkhJyxcbiAgICAgIHN0cnVjdHVyYWxfc2FuZHdpY2g6ICdFdmVuIHN0cnVjdHVyYWxseSwgdG9wcGluZ3Mgc2l0IG9ubHkgb24gb25lIHNpZGVcdTIwMTRzbyBQaXp6YSBzdGF5cyBvbiB0aGUgRnV6enkgRWRnZSEnLFxuICAgIH0sXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbERlZltdID0gW1xuICB7XG4gICAgaWQ6ICdiaXJkcycsXG4gICAgbnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnTWFwIDE6IFdoYXQgTWFrZXMgYSBCaXJkPycsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ0NhdGVnb3J5OiBCSVJEJyxcbiAgICBjZW50ZXJMYWJlbDogJ0JJUkQnLFxuICAgIHN1YnRpdGxlOiAnRHJhZyBlYWNoIGNyZWF0dXJlIG9udG8gdGhlIHJpbmcgdGhhdCBtYXRjaGVzIGhvdyBcImJpcmQtbGlrZVwiIGl0IGZlZWxzLicsXG4gICAgZGVmYXVsdFNjaGVtYTogJ2V2ZXJ5ZGF5JyxcbiAgICBhdmFpbGFibGVTY2hlbWFzOiBbJ2V2ZXJ5ZGF5J10sXG4gICAgaXRlbXM6IFsncm9iaW4nLCAncGVuZ3VpbicsICdiYXQnLCAnc3BhcnJvdycsICdlYWdsZScsICdkdWNrJywgJ29zdHJpY2gnXSxcbiAgICBoYXNUdXRvcmlhbDogdHJ1ZSxcbiAgICBpbnRyb0NvbmNlcHQ6ICdwcm90b3R5cGUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmdXJuaXR1cmUnLFxuICAgIG51bWJlcjogMixcbiAgICB0aXRsZTogJ01hcCAyOiBFdmVyeWRheSBGdXJuaXR1cmUnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdDYXRlZ29yeTogRlVSTklUVVJFJyxcbiAgICBjZW50ZXJMYWJlbDogJ0ZVUk5JVFVSRScsXG4gICAgc3VidGl0bGU6ICdGcm9tIHdvb2RlbiBjaGFpcnMgdG8gc3F1aXNoeSBiZWFuYmFnc1x1MjAxNG1hcCB0aGUgZnVybml0dXJlIHNwZWN0cnVtLicsXG4gICAgZGVmYXVsdFNjaGVtYTogJ2V2ZXJ5ZGF5JyxcbiAgICBhdmFpbGFibGVTY2hlbWFzOiBbJ2V2ZXJ5ZGF5J10sXG4gICAgaXRlbXM6IFsnY2hhaXInLCAnc29mYScsICd0YWJsZScsICdzdG9vbCcsICdiZWFuYmFnJywgJ2N1c2hpb24nLCAnbGFtcCddLFxuICAgIHVubG9ja3NUb29sOiAnZmllbGRfZ3VpZGUnLFxuICAgIGludHJvQ29uY2VwdDogJ2ZpZWxkX2d1aWRlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndmVoaWNsZXMnLFxuICAgIG51bWJlcjogMyxcbiAgICB0aXRsZTogJ01hcCAzOiBXaGF0IENvdW50cyBhcyBhIFZlaGljbGU/JyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnQ2F0ZWdvcnk6IFZFSElDTEUnLFxuICAgIGNlbnRlckxhYmVsOiAnVkVISUNMRScsXG4gICAgc3VidGl0bGU6ICdUZXN0IGhvdyB3aGVlbHMsIGVuZ2luZXMsIGFuZCBkaXJlY3Rpb24gc2hhcGUgb3VyIG1lbnRhbCBtYXAgb2YgdmVoaWNsZXMuJyxcbiAgICBkZWZhdWx0U2NoZW1hOiAnZXZlcnlkYXknLFxuICAgIGF2YWlsYWJsZVNjaGVtYXM6IFsnZXZlcnlkYXknXSxcbiAgICBpdGVtczogWydjYXInLCAnYnVzJywgJ2JpY3ljbGUnLCAnYWlycGxhbmUnLCAnc2thdGVib2FyZCcsICdzdWJtYXJpbmUnLCAnZWxldmF0b3InXSxcbiAgICB1bmxvY2tzVG9vbDogJ21hcHBpbmdfbG9nJyxcbiAgICBpbnRyb0NvbmNlcHQ6ICdtYXBwaW5nX2xvZycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zvb2Rfc2NoZW1hcycsXG4gICAgbnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnTWFwIDQ6IEJvdGFuaWNhbCB2cy4gQ3VsaW5hcnkgRnJ1aXQnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdDYXRlZ29yeTogRlJVSVQnLFxuICAgIGNlbnRlckxhYmVsOiAnRlJVSVQnLFxuICAgIHN1YnRpdGxlOiAnVXNlIHRoZSBTY2hlbWEgU3dpdGNoZXIhIE5vdGljZSBob3cgVG9tYXRvICYgQ3VjdW1iZXIgbW92ZSBiZXR3ZWVuIGxlbnNlcy4nLFxuICAgIGRlZmF1bHRTY2hlbWE6ICdib3RhbmljYWwnLFxuICAgIGF2YWlsYWJsZVNjaGVtYXM6IFsnYm90YW5pY2FsJywgJ2N1bGluYXJ5J10sXG4gICAgaXRlbXM6IFsnYXBwbGUnLCAndG9tYXRvJywgJ2N1Y3VtYmVyJywgJ3N0cmF3YmVycnknLCAnYXZvY2FkbycsICdiYW5hbmEnLCAncGVhbnV0J10sXG4gICAgdW5sb2Nrc1Rvb2w6ICdzY2hlbWFfc3dpdGNoZXInLFxuICAgIGludHJvQ29uY2VwdDogJ3NjaGVtYScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NhbmR3aWNoX2NsYXNoJyxcbiAgICBudW1iZXI6IDUsXG4gICAgdGl0bGU6ICdNYXAgNTogVGhlIFNhbmR3aWNoIFNjaGVtYS1DbGFzaCEnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdDYXRlZ29yeTogU0FORFdJQ0gnLFxuICAgIGNlbnRlckxhYmVsOiAnU0FORFdJQ0gnLFxuICAgIHN1YnRpdGxlOiAnSXMgYSBIb3QgRG9nIGEgc2FuZHdpY2g/IFdhdGNoIGZvciBTY2hlbWEtQ2xhc2ggc3dhcHMgZm9yIDJcdTAwRDcgQm9udXMgU3RhcnMhJyxcbiAgICBkZWZhdWx0U2NoZW1hOiAnY2xhc3NpY19zYW5kd2ljaCcsXG4gICAgYXZhaWxhYmxlU2NoZW1hczogWydjbGFzc2ljX3NhbmR3aWNoJywgJ3N0cnVjdHVyYWxfc2FuZHdpY2gnXSxcbiAgICBpdGVtczogWydjbHViX3NhbmR3aWNoJywgJ2J1cmdlcicsICdob3Rkb2cnLCAndGFjbycsICdidXJyaXRvJywgJ3BpenphJ10sXG4gICAgaW50cm9Db25jZXB0OiAnc2NoZW1hX2NsYXNoJyxcbiAgICBlbmFibGVTY2hlbWFDbGFzaDogdHJ1ZSxcbiAgICBjbGFzaFNjaGVtYXM6IFsnY2xhc3NpY19zYW5kd2ljaCcsICdzdHJ1Y3R1cmFsX3NhbmR3aWNoJ10sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfVEVSTVM6IEFycmF5PHsgdGVybTogc3RyaW5nOyBwbGFpbjogc3RyaW5nOyBleGFtcGxlOiBzdHJpbmcgfT4gPSBbXG4gIHtcbiAgICB0ZXJtOiAnUHJvdG90eXBlJyxcbiAgICBwbGFpbjogJ1RoZSBtb3N0IGNsYXNzaWMsIGNlbnRyYWwgZXhhbXBsZSB0aGF0IHBvcHMgaW50byB5b3VyIGhlYWQgZmlyc3QuJyxcbiAgICBleGFtcGxlOiAnUm9iaW4gZm9yIEJpcmQsIFdvb2RlbiBDaGFpciBmb3IgRnVybml0dXJlLCBDYXIgZm9yIFZlaGljbGUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdGdXp6eSBCb3VuZGFyeScsXG4gICAgcGxhaW46ICdUaGUgYmx1cnJ5IG91dGVyIGVkZ2Ugd2hlcmUgYW4gaXRlbSBzaGFyZXMgc29tZSB0cmFpdHMgYW5kIHNwYXJrcyBkZWJhdGUuJyxcbiAgICBleGFtcGxlOiAnQSBCYXQgZmxpZXMgbGlrZSBhIGJpcmQsIGFuZCBhbiBFbGV2YXRvciBtb3ZlcyBwZW9wbGUgbGlrZSBhIHZlaGljbGUhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdTY2hlbWEnLFxuICAgIHBsYWluOiAnVGhlIG1lbnRhbCBsZW5zIG9yIHJ1bGVib29rIHlvdSB1c2UgdG8gc29ydCB0aGluZ3MgaW4gYSBnaXZlbiBtb21lbnQuJyxcbiAgICBleGFtcGxlOiAnQm90YW5pY2FsIFNjaGVtYSAoc2VlZHMgZnJvbSBmbG93ZXJzKSB2cy4gQ3VsaW5hcnkgU2NoZW1hIChzd2VldCB2cy4gc2F2b3J5KS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NjaGVtYS1DbGFzaCcsXG4gICAgcGxhaW46ICdXaGVuIHR3byBydWxlYm9va3MgY29sbGlkZSBvciBzd2FwIHF1aWNrbHksIGZvcmNpbmcgeW91ciBicmFpbiB0byByZS1zb3J0LicsXG4gICAgZXhhbXBsZTogJ0hvdCBEb2cganVtcHMgZnJvbSBGdXp6eSBFZGdlIHRvIFR5cGljYWwgd2hlbiBzd2l0Y2hpbmcgZnJvbSBDbGFzc2ljIHRvIFN0cnVjdHVyYWwhJyxcbiAgfSxcbl07XG4iLCAiLy8gQ2hhcm1pbmcgbWluaW1hbGlzdCB2ZWN0b3IgaWNvbiByZW5kZXJlciBmb3IgRnV6enkgQ2F0ZWdvcnkgUmFkYXIuXG4vLyBEcmF3cyBjcmlzcCwgZnJpZW5kbHksIGhpZ2gtY29udHJhc3QgdmVjdG9yIGlsbHVzdHJhdGlvbnMgb250byBhbnkgQ2FudmFzMkQgY29udGV4dCxcbi8vIHBsdXMgY2FjaGVzIGRhdGEtVVJMIHRodW1ibmFpbHMgZm9yIEhUTUwgdHJheS9ndWlkZS9sb2cgY2FyZHMuXG5cbmNvbnN0IElOSyA9ICcjMjQzMDQ2JztcblxuZnVuY3Rpb24gY2lyY2xlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgcjogbnVtYmVyLCBmaWxsOiBzdHJpbmcsIHN0cm9rZSA9IHRydWUpOiB2b2lkIHtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKHgsIHksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGxTdHlsZSA9IGZpbGw7XG4gIGN0eC5maWxsKCk7XG4gIGlmIChzdHJva2UpIHtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBJTks7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG59XG5cbmZ1bmN0aW9uIHJvdW5kUmVjdChcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIHg6IG51bWJlcixcbiAgeTogbnVtYmVyLFxuICB3OiBudW1iZXIsXG4gIGg6IG51bWJlcixcbiAgcjogbnVtYmVyLFxuICBmaWxsOiBzdHJpbmcsXG4gIHN0cm9rZSA9IHRydWVcbik6IHZvaWQge1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5yb3VuZFJlY3QoeCwgeSwgdywgaCwgcik7XG4gIGN0eC5maWxsU3R5bGUgPSBmaWxsO1xuICBjdHguZmlsbCgpO1xuICBpZiAoc3Ryb2tlKSB7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gSU5LO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZHJhd0l0ZW1JY29uKFxuICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgaWNvbklkOiBzdHJpbmcsXG4gIGN4OiBudW1iZXIsXG4gIGN5OiBudW1iZXIsXG4gIHNpemU6IG51bWJlclxuKTogdm9pZCB7XG4gIGN0eC5zYXZlKCk7XG4gIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgY29uc3QgcyA9IHNpemUgLyA2NDtcbiAgY3R4LnNjYWxlKHMsIHMpO1xuICBjdHgubGluZVdpZHRoID0gMi42O1xuICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gIGN0eC5zdHJva2VTdHlsZSA9IElOSztcblxuICBzd2l0Y2ggKGljb25JZCkge1xuICAgIGNhc2UgJ3JvYmluJzoge1xuICAgICAgLy8gVGFpbFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNUM0MzM4JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTE0LCA0KTtcbiAgICAgIGN0eC5saW5lVG8oLTI3LCAxMyk7XG4gICAgICBjdHgubGluZVRvKC0yMiwgMTgpO1xuICAgICAgY3R4LmxpbmVUbygtMTAsIDEwKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBMZWdzXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC0yLCAxNik7XG4gICAgICBjdHgubGluZVRvKC00LCAyNCk7XG4gICAgICBjdHgubW92ZVRvKDYsIDE2KTtcbiAgICAgIGN0eC5saW5lVG8oOCwgMjQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gQm9keVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNkU1MDQyJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKDAsIDQsIDE3LCAxMywgLTAuMTUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBSZWQgYnJlYXN0XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGMDVCM0UnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmVsbGlwc2UoNiwgNywgMTAsIDguNSwgLTAuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIC8vIEhlYWRcbiAgICAgIGNpcmNsZShjdHgsIDExLCAtOCwgOSwgJyM1QzQzMzgnKTtcbiAgICAgIC8vIEJlYWtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0Y3QjczMyc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDE5LCAtOSk7XG4gICAgICBjdHgubGluZVRvKDI3LCAtNik7XG4gICAgICBjdHgubGluZVRvKDE5LCAtMyk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gRXllXG4gICAgICBjaXJjbGUoY3R4LCAxNCwgLTEwLCAyLCAnI0ZGRkZGRicsIGZhbHNlKTtcbiAgICAgIGNpcmNsZShjdHgsIDE0LjUsIC0xMCwgMS4xLCBJTkssIGZhbHNlKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ3NwYXJyb3cnOiB7XG4gICAgICAvLyBUYWlsXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM4RjZBNEEnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTMsIDMpO1xuICAgICAgY3R4LmxpbmVUbygtMjUsIDEwKTtcbiAgICAgIGN0eC5saW5lVG8oLTIxLCAxNik7XG4gICAgICBjdHgubGluZVRvKC05LCA5KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBCb2R5XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNDNDlBNkMnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmVsbGlwc2UoMCwgNCwgMTYsIDEyLCAtMC4xLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gV2luZyBzdHJpcGVcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzdENUEzQic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgtMiwgNSwgOSwgNS41LCAtMC4yNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEhlYWRcbiAgICAgIGNpcmNsZShjdHgsIDExLCAtNywgOC41LCAnI0E2N0M1MicpO1xuICAgICAgLy8gQmVha1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRUFCMzRCJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMTksIC04KTtcbiAgICAgIGN0eC5saW5lVG8oMjUsIC01KTtcbiAgICAgIGN0eC5saW5lVG8oMTgsIC0zKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjaXJjbGUoY3R4LCAxMy41LCAtOC41LCAxLjgsIElOSywgZmFsc2UpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnZWFnbGUnOiB7XG4gICAgICAvLyBXaWRlIHdpbmdzXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM2QjQ3MkUnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMjcsIC00KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKC0xNCwgLTE4LCAwLCAtNCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygxNCwgLTE4LCAyNywgLTQpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMTYsIDEyLCAwLCA4KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKC0xNiwgMTIsIC0yNywgLTQpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIFdoaXRlIGhlYWRcbiAgICAgIGNpcmNsZShjdHgsIDAsIC04LCA4LjUsICcjRkZGREY3Jyk7XG4gICAgICAvLyBIb29rZWQgYmVha1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjdCNzMzJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oNSwgLTkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMTQsIC05LCAxMywgLTIpO1xuICAgICAgY3R4LmxpbmVUbyg2LCAtNCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY2lyY2xlKGN0eCwgMywgLTEwLCAxLjgsIElOSywgZmFsc2UpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnZHVjayc6IHtcbiAgICAgIC8vIEJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0Y3RDI0Qic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgtMiwgNywgMTcsIDExLCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gV2luZ1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRThCODJFJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKC00LCA3LCA5LCA1LjUsIDAuMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEhlYWRcbiAgICAgIGNpcmNsZShjdHgsIDExLCAtOCwgOSwgJyMyQTlENkYnKTtcbiAgICAgIC8vIEJpbGxcbiAgICAgIHJvdW5kUmVjdChjdHgsIDE3LCAtOSwgMTAsIDUuNSwgMi41LCAnI0YyOEEyRScpO1xuICAgICAgY2lyY2xlKGN0eCwgMTMsIC0xMCwgMS44LCBJTkssIGZhbHNlKTtcbiAgICAgIC8vIFdhdGVyIHdhdmVcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjM0RBOUQ5JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTIwLCAxOSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygtMTAsIDE1LCAwLCAxOSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygxMCwgMjMsIDIwLCAxOSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdvc3RyaWNoJzoge1xuICAgICAgLy8gTG9uZyBsZWdzXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC01LCA5KTtcbiAgICAgIGN0eC5saW5lVG8oLTgsIDI1KTtcbiAgICAgIGN0eC5tb3ZlVG8oMywgOSk7XG4gICAgICBjdHgubGluZVRvKDYsIDI1KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEZsdWZmeSBkYXJrIGJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzNCNDI1Mic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgtNCwgNCwgMTQsIDEwLCAtMC4xLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gV2hpdGUgdGFpbCBwbHVtZXNcbiAgICAgIGNpcmNsZShjdHgsIC0xNywgMywgNSwgJyNGRkZERjcnKTtcbiAgICAgIC8vIFRhbGwgbmVja1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNFOEI0QTAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDcsIDApO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMTIsIC0xMCwgMTEsIC0xOCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBJTks7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgICAgLy8gSGVhZFxuICAgICAgY2lyY2xlKGN0eCwgMTIsIC0yMCwgNS41LCAnI0U4QjRBMCcpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjVBNjIzJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMTcsIC0yMSk7XG4gICAgICBjdHgubGluZVRvKDI0LCAtMTkpO1xuICAgICAgY3R4LmxpbmVUbygxNywgLTE3KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjaXJjbGUoY3R4LCAxMy41LCAtMjEsIDEuMywgSU5LLCBmYWxzZSk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdwZW5ndWluJzoge1xuICAgICAgLy8gRmVldFxuICAgICAgcm91bmRSZWN0KGN0eCwgLTExLCAxOCwgOSwgNSwgMi41LCAnI0YyOEEyRScpO1xuICAgICAgcm91bmRSZWN0KGN0eCwgMiwgMTgsIDksIDUsIDIuNSwgJyNGMjhBMkUnKTtcbiAgICAgIC8vIEJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzJCM0E0RSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgwLCAyLCAxNCwgMTksIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBXaGl0ZSBiZWxseVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGREY3JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKDAsIDUsIDksIDEzLCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgLy8gRmxpcHBlcnNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzJCM0E0RSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgtMTUsIDIsIDQsIDEwLCAwLjM1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmVsbGlwc2UoMTUsIDIsIDQsIDEwLCAtMC4zNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEJlYWsgJiBleWVzXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGNUE2MjMnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtNCwgLTcpO1xuICAgICAgY3R4LmxpbmVUbyg0LCAtNyk7XG4gICAgICBjdHgubGluZVRvKDAsIC0xKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjaXJjbGUoY3R4LCAtNSwgLTEwLCAxLjgsICcjRkZGREY3JywgZmFsc2UpO1xuICAgICAgY2lyY2xlKGN0eCwgNSwgLTEwLCAxLjgsICcjRkZGREY3JywgZmFsc2UpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnYmF0Jzoge1xuICAgICAgLy8gU2NhbGxvcGVkIGJhdCB3aW5nc1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNUY0QjhCJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLTQpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oLTE0LCAtMTgsIC0yNywgLTYpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oLTIwLCAyLCAtMTYsIDgpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oLTExLCAyLCAtNiwgOCk7XG4gICAgICBjdHgubGluZVRvKDYsIDgpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMTEsIDIsIDE2LCA4KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDIwLCAyLCAyNywgLTYpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMTQsIC0xOCwgMCwgLTQpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEVhcnNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzQ3MzY2Qic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC02LCAtOSk7XG4gICAgICBjdHgubGluZVRvKC05LCAtMTkpO1xuICAgICAgY3R4LmxpbmVUbygtMSwgLTEyKTtcbiAgICAgIGN0eC5tb3ZlVG8oNiwgLTkpO1xuICAgICAgY3R4LmxpbmVUbyg5LCAtMTkpO1xuICAgICAgY3R4LmxpbmVUbygxLCAtMTIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEhlYWRcbiAgICAgIGNpcmNsZShjdHgsIDAsIC0zLCA4LjUsICcjNDczNjZCJyk7XG4gICAgICBjaXJjbGUoY3R4LCAtMywgLTQsIDEuOCwgJyNGRkUxNjknLCBmYWxzZSk7XG4gICAgICBjaXJjbGUoY3R4LCAzLCAtNCwgMS44LCAnI0ZGRTE2OScsIGZhbHNlKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2NoYWlyJzoge1xuICAgICAgLy8gTGVnc1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTIsIDQpO1xuICAgICAgY3R4LmxpbmVUbygtMTIsIDIzKTtcbiAgICAgIGN0eC5tb3ZlVG8oMTIsIDQpO1xuICAgICAgY3R4LmxpbmVUbygxMiwgMjMpO1xuICAgICAgY3R4Lm1vdmVUbygtMTIsIC0yMSk7XG4gICAgICBjdHgubGluZVRvKC0xMiwgNCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBCYWNrcmVzdCBzbGF0c1xuICAgICAgcm91bmRSZWN0KGN0eCwgLTE0LCAtMjEsIDI4LCAxMiwgMywgJyNEMThBNEInKTtcbiAgICAgIC8vIFNlYXRcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0xNiwgMSwgMzIsIDcsIDMsICcjQjU2RTM0Jyk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdzb2ZhJzoge1xuICAgICAgLy8gQmFja3Jlc3RcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0yMiwgLTEyLCA0NCwgMTgsIDYsICcjM0I5RThDJyk7XG4gICAgICAvLyBTZWF0IGN1c2hpb25zXG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjAsIDIsIDIwLCAxMiwgNCwgJyM0RkI4QTUnKTtcbiAgICAgIHJvdW5kUmVjdChjdHgsIDAsIDIsIDIwLCAxMiwgNCwgJyM0RkI4QTUnKTtcbiAgICAgIC8vIEFybXJlc3RzXG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjYsIC0zLCA4LCAxOCwgNCwgJyMyRjgyNzMnKTtcbiAgICAgIHJvdW5kUmVjdChjdHgsIDE4LCAtMywgOCwgMTgsIDQsICcjMkY4MjczJyk7XG4gICAgICAvLyBGZWV0XG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjEsIDE1LCA1LCA2LCAxLCAnIzdBNEUyRCcpO1xuICAgICAgcm91bmRSZWN0KGN0eCwgMTYsIDE1LCA1LCA2LCAxLCAnIzdBNEUyRCcpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAndGFibGUnOiB7XG4gICAgICAvLyBMZWdzXG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjAsIC0yLCA1LCAyMiwgMS41LCAnIzlFNjIzNCcpO1xuICAgICAgcm91bmRSZWN0KGN0eCwgMTUsIC0yLCA1LCAyMiwgMS41LCAnIzlFNjIzNCcpO1xuICAgICAgLy8gVGFibGV0b3BcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0yNiwgLTksIDUyLCA5LCAzLCAnI0Q2OTU1QicpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnc3Rvb2wnOiB7XG4gICAgICAvLyBTcGxheWVkIGxlZ3MgKyBmb290cmVzdFxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTAsIC04KTtcbiAgICAgIGN0eC5saW5lVG8oLTE0LCAyMik7XG4gICAgICBjdHgubW92ZVRvKDEwLCAtOCk7XG4gICAgICBjdHgubGluZVRvKDE0LCAyMik7XG4gICAgICBjdHgubW92ZVRvKC0xMiwgMTApO1xuICAgICAgY3R4LmxpbmVUbygxMiwgMTApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gUm91bmQgdG9wXG4gICAgICByb3VuZFJlY3QoY3R4LCAtMTYsIC0xNSwgMzIsIDksIDQuNSwgJyNFMDdBNUYnKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2JlYW5iYWcnOiB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGMjhGM0InO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMjIsIDE2KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKC0yNCwgLTQsIC0xMiwgLTE0KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIC0yMCwgMTIsIC0xMik7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygyNCwgLTIsIDIyLCAxNik7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygwLCAyMiwgLTIyLCAxNik7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gU3F1aXNoIGNyZWFzZVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTAsIC0yKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIDUsIDExLCAtMSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdjdXNoaW9uJzoge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjOEI3QUU4JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTIyLCAtNCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygwLCAtMTQsIDIyLCAtNCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygyNiwgNSwgMjIsIDE0KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIDIyLCAtMjIsIDE0KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKC0yNiwgNSwgLTIyLCAtNCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gQ2VudGVyIGJ1dHRvbiB0dWZ0XG4gICAgICBjaXJjbGUoY3R4LCAwLCA1LCAzLjIsICcjRkZFMDY2Jyk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdsYW1wJzoge1xuICAgICAgLy8gQmFzZVxuICAgICAgcm91bmRSZWN0KGN0eCwgLTEyLCAxNSwgMjQsIDYsIDMsICcjNEU1RDc4Jyk7XG4gICAgICAvLyBBcm1cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMTUpO1xuICAgICAgY3R4LmxpbmVUbygtOCwgMCk7XG4gICAgICBjdHgubGluZVRvKDQsIC0xMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBTaGFkZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjdDOTQ4JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLTE4KTtcbiAgICAgIGN0eC5saW5lVG8oMTYsIC0xMCk7XG4gICAgICBjdHgubGluZVRvKDEyLCAxKTtcbiAgICAgIGN0eC5saW5lVG8oLTQsIC03KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBHbG93IHJheXNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRjVBNjIzJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMTUsIDApO1xuICAgICAgY3R4LmxpbmVUbygyMCwgNCk7XG4gICAgICBjdHgubW92ZVRvKDksIDQpO1xuICAgICAgY3R4LmxpbmVUbygxMiwgMTApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnY2FyJzoge1xuICAgICAgLy8gVG9wIGNhYmluXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNFODVENEEnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTYsIDApO1xuICAgICAgY3R4LmxpbmVUbygtMTAsIC0xMyk7XG4gICAgICBjdHgubGluZVRvKDEwLCAtMTMpO1xuICAgICAgY3R4LmxpbmVUbygxNiwgMCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gV2luZG93XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNCRUU5RjcnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTEsIC0xKTtcbiAgICAgIGN0eC5saW5lVG8oLTcsIC05KTtcbiAgICAgIGN0eC5saW5lVG8oNywgLTkpO1xuICAgICAgY3R4LmxpbmVUbygxMSwgLTEpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEJvZHlcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0yNSwgLTEsIDUwLCAxNSwgNSwgJyNFODVENEEnKTtcbiAgICAgIC8vIFdoZWVsc1xuICAgICAgY2lyY2xlKGN0eCwgLTE0LCAxNCwgNi41LCAnIzMyM0U1MicpO1xuICAgICAgY2lyY2xlKGN0eCwgMTQsIDE0LCA2LjUsICcjMzIzRTUyJyk7XG4gICAgICBjaXJjbGUoY3R4LCAtMTQsIDE0LCAyLjUsICcjRDhFMkVDJywgZmFsc2UpO1xuICAgICAgY2lyY2xlKGN0eCwgMTQsIDE0LCAyLjUsICcjRDhFMkVDJywgZmFsc2UpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnYnVzJzoge1xuICAgICAgcm91bmRSZWN0KGN0eCwgLTI1LCAtMTQsIDUwLCAyOCwgNSwgJyNGNUI4MkUnKTtcbiAgICAgIC8vIFdpbmRvd3NcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0yMCwgLTksIDEwLCA5LCAyLCAnI0JFRTlGNycpO1xuICAgICAgcm91bmRSZWN0KGN0eCwgLTcsIC05LCAxMCwgOSwgMiwgJyNCRUU5RjcnKTtcbiAgICAgIHJvdW5kUmVjdChjdHgsIDYsIC05LCAxMywgOSwgMiwgJyNCRUU5RjcnKTtcbiAgICAgIC8vIFdoZWVsc1xuICAgICAgY2lyY2xlKGN0eCwgLTE0LCAxNSwgNiwgJyMzMjNFNTInKTtcbiAgICAgIGNpcmNsZShjdHgsIDE0LCAxNSwgNiwgJyMzMjNFNTInKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2JpY3ljbGUnOiB7XG4gICAgICAvLyBXaGVlbHNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IElOSztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygtMTUsIDExLCA5LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMTUsIDExLCA5LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEZyYW1lXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzJCQjNBMyc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMy4yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTUsIDExKTtcbiAgICAgIGN0eC5saW5lVG8oLTMsIC00KTtcbiAgICAgIGN0eC5saW5lVG8oMTEsIC00KTtcbiAgICAgIGN0eC5saW5lVG8oMTUsIDExKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTMsIC00KTtcbiAgICAgIGN0eC5saW5lVG8oMCwgMTEpO1xuICAgICAgY3R4LmxpbmVUbygxMSwgLTQpO1xuICAgICAgY3R4Lm1vdmVUbygtMTUsIDExKTtcbiAgICAgIGN0eC5saW5lVG8oMCwgMTEpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gU2VhdCAmIGhhbmRsZWJhcnNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IElOSztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtOCwgLTcpO1xuICAgICAgY3R4LmxpbmVUbygwLCAtNyk7XG4gICAgICBjdHgubW92ZVRvKDksIC0xMCk7XG4gICAgICBjdHgubGluZVRvKDE1LCAtMTApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnYWlycGxhbmUnOiB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM1Q0E5RTYnO1xuICAgICAgLy8gV2luZ3NcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTQsIC0zKTtcbiAgICAgIGN0eC5saW5lVG8oLTE0LCAtMjIpO1xuICAgICAgY3R4LmxpbmVUbygtNCwgLTIyKTtcbiAgICAgIGN0eC5saW5lVG8oOCwgLTMpO1xuICAgICAgY3R4LmxpbmVUbygtNCwgMjIpO1xuICAgICAgY3R4LmxpbmVUbygtMTQsIDIyKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBGdXNlbGFnZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGREY3JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKDIsIDAsIDI0LCA2LjUsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBUYWlsIGZpblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRTg1RDRBJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTE5LCAtMyk7XG4gICAgICBjdHgubGluZVRvKC0yNSwgLTE0KTtcbiAgICAgIGN0eC5saW5lVG8oLTE2LCAtMTQpO1xuICAgICAgY3R4LmxpbmVUbygtMTIsIC00KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdza2F0ZWJvYXJkJzoge1xuICAgICAgLy8gRGVja1xuICAgICAgcm91bmRSZWN0KGN0eCwgLTI0LCAtNCwgNDgsIDksIDQuNSwgJyNGMjZCNUInKTtcbiAgICAgIC8vIFdoZWVsc1xuICAgICAgY2lyY2xlKGN0eCwgLTE0LCAxMCwgNSwgJyNGRkUwNjYnKTtcbiAgICAgIGNpcmNsZShjdHgsIDE0LCAxMCwgNSwgJyNGRkUwNjYnKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ3N1Ym1hcmluZSc6IHtcbiAgICAgIC8vIFBlcmlzY29wZVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAtMTQpO1xuICAgICAgY3R4LmxpbmVUbygwLCAtMjIpO1xuICAgICAgY3R4LmxpbmVUbyg3LCAtMjIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gVG93ZXJcbiAgICAgIHJvdW5kUmVjdChjdHgsIC03LCAtMTUsIDE0LCAxMCwgMywgJyNGMkI3MDUnKTtcbiAgICAgIC8vIEh1bGxcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0Y3Qzk0OCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgwLCA0LCAyNCwgMTIsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBQb3J0aG9sZXNcbiAgICAgIGNpcmNsZShjdHgsIC05LCA0LCA0LCAnI0JFRTlGNycpO1xuICAgICAgY2lyY2xlKGN0eCwgMywgNCwgNCwgJyNCRUU5RjcnKTtcbiAgICAgIGNpcmNsZShjdHgsIDE0LCA0LCAzLCAnI0JFRTlGNycpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnZWxldmF0b3InOiB7XG4gICAgICAvLyBTaGFmdCBib3hcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0xOCwgLTE4LCAzNiwgMzgsIDQsICcjQjhDNEQ0Jyk7XG4gICAgICAvLyBEb29yc1xuICAgICAgcm91bmRSZWN0KGN0eCwgLTEzLCAtMTAsIDEyLCAyNiwgMiwgJyNFNEVDRjUnKTtcbiAgICAgIHJvdW5kUmVjdChjdHgsIDEsIC0xMCwgMTIsIDI2LCAyLCAnI0U0RUNGNScpO1xuICAgICAgLy8gVXAvRG93biBpbmRpY2F0b3JcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzJCQjNBMyc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC02LCAtMTMpO1xuICAgICAgY3R4LmxpbmVUbygtMywgLTE2KTtcbiAgICAgIGN0eC5saW5lVG8oMCwgLTEzKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNFODVENEEnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygyLCAtMTYpO1xuICAgICAgY3R4LmxpbmVUbyg1LCAtMTMpO1xuICAgICAgY3R4LmxpbmVUbyg4LCAtMTYpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2FwcGxlJzoge1xuICAgICAgLy8gU3RlbSAmIGxlYWZcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLTEyKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDIsIC0yMSwgNiwgLTIyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzQzQUE2QSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSg4LCAtMTcsIDcsIDMuOCwgLTAuNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0U4NEEzQyc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC0xMSk7XG4gICAgICBjdHguYmV6aWVyQ3VydmVUbygxNCwgLTE4LCAyMiwgLTIsIDE2LCAxMyk7XG4gICAgICBjdHguYmV6aWVyQ3VydmVUbygxMCwgMjMsIDIsIDE5LCAwLCAxNyk7XG4gICAgICBjdHguYmV6aWVyQ3VydmVUbygtMiwgMTksIC0xMCwgMjMsIC0xNiwgMTMpO1xuICAgICAgY3R4LmJlemllckN1cnZlVG8oLTIyLCAtMiwgLTE0LCAtMTgsIDAsIC0xMSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gU2hpbmVcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwyNTUsMjU1LDAuNjUpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoLTcsIC0xLCA1LCBNYXRoLlBJICogMS4xLCBNYXRoLlBJICogMS40NSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdiYW5hbmEnOiB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGQUQxM0UnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTgsIC0xMik7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygtOCwgMTYsIDIyLCAxMCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygxMCwgMjQsIC0xNCwgMTQpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oLTI0LCA0LCAtMTgsIC0xMik7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gVGlwXG4gICAgICBjaXJjbGUoY3R4LCAtMTgsIC0xMiwgMi41LCAnIzdBNTYzMScpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnc3RyYXdiZXJyeSc6IHtcbiAgICAgIC8vIEJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0YwNEU1RSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC0xNSwgLTcpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMCwgLTE0LCAxNSwgLTcpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMTcsIDEwLCAwLCAyMik7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygtMTcsIDEwLCAtMTUsIC03KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBMZWFmIGNyb3duXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMzREEzNUQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTMsIC05KTtcbiAgICAgIGN0eC5saW5lVG8oLTUsIC0xNik7XG4gICAgICBjdHgubGluZVRvKDAsIC0xMSk7XG4gICAgICBjdHgubGluZVRvKDUsIC0xNik7XG4gICAgICBjdHgubGluZVRvKDEzLCAtOSk7XG4gICAgICBjdHgubGluZVRvKDAsIC00KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBTZWVkc1xuICAgICAgY29uc3Qgc2VlZHMgPSBbXG4gICAgICAgIFstNiwgMV0sXG4gICAgICAgIFswLCAzXSxcbiAgICAgICAgWzYsIDFdLFxuICAgICAgICBbLTQsIDEwXSxcbiAgICAgICAgWzQsIDEwXSxcbiAgICAgICAgWzAsIDE1XSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFtzeCwgc3ldIG9mIHNlZWRzKSB7XG4gICAgICAgIGNpcmNsZShjdHgsIHN4LCBzeSwgMS40LCAnI0ZGRTU4RicsIGZhbHNlKTtcbiAgICAgIH1cbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ3RvbWF0byc6IHtcbiAgICAgIC8vIFBsdW1wIHRvbWF0b1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRTk0NzM1JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKDAsIDMsIDE5LCAxNiwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIFN0YXIgY2FseXhcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzNCQTU1Qyc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC0xOCk7XG4gICAgICBjdHgubGluZVRvKDMsIC0xMSk7XG4gICAgICBjdHgubGluZVRvKDExLCAtMTIpO1xuICAgICAgY3R4LmxpbmVUbyg0LCAtNyk7XG4gICAgICBjdHgubGluZVRvKDYsIC0yKTtcbiAgICAgIGN0eC5saW5lVG8oMCwgLTYpO1xuICAgICAgY3R4LmxpbmVUbygtNiwgLTIpO1xuICAgICAgY3R4LmxpbmVUbygtNCwgLTcpO1xuICAgICAgY3R4LmxpbmVUbygtMTEsIC0xMik7XG4gICAgICBjdHgubGluZVRvKC0zLCAtMTEpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2F2b2NhZG8nOiB7XG4gICAgICAvLyBPdXRlciBwZWFyIHNoYXBlXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMzRTdCNDgnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAtMjEpO1xuICAgICAgY3R4LmJlemllckN1cnZlVG8oMTMsIC0xOCwgMTksIDIsIDE1LCAxNCk7XG4gICAgICBjdHguYmV6aWVyQ3VydmVUbygxMSwgMjIsIC0xMSwgMjIsIC0xNSwgMTQpO1xuICAgICAgY3R4LmJlemllckN1cnZlVG8oLTE5LCAyLCAtMTMsIC0xOCwgMCwgLTIxKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBDcmVhbXkgaW5uZXJcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0M5RTI2NSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgwLCA0LCAxMS41LCAxMy41LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgLy8gUGl0XG4gICAgICBjaXJjbGUoY3R4LCAwLCA3LCA2LjIsICcjOEY1QTMyJyk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdjdWN1bWJlcic6IHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgucm90YXRlKC0wLjQ1KTtcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0yMywgLTgsIDQ2LCAxNiwgOCwgJyMzQjlFNUEnKTtcbiAgICAgIC8vIEJ1bXBzL3N0cmlwZXNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMjQ2QjNCJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTEyLCAtMyk7XG4gICAgICBjdHgubGluZVRvKDEyLCAtMyk7XG4gICAgICBjdHgubW92ZVRvKC0xMCwgMyk7XG4gICAgICBjdHgubGluZVRvKDEwLCAzKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdwZWFudXQnOiB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnJvdGF0ZSgtMC40KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0Q5QTc2QSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgtOSwgMCwgMTEsIDkuNSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmVsbGlwc2UoOSwgMCwgMTEsIDkuNSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdjbHViX3NhbmR3aWNoJzoge1xuICAgICAgLy8gQm90dG9tIHRyaWFuZ2xlIGJyZWFkXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNFOEI4NzQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMjIsIDEyKTtcbiAgICAgIGN0eC5saW5lVG8oMjIsIDEyKTtcbiAgICAgIGN0eC5saW5lVG8oMCwgLTE0KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBMZXR0dWNlICYgdG9tYXRvIHN0cmlwZXNcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0xOCwgNCwgMzYsIDQuNSwgMiwgJyM0Q0MyNkMnKTtcbiAgICAgIHJvdW5kUmVjdChjdHgsIC0xNCwgLTEsIDI4LCA0LjUsIDIsICcjRTk0NzM1Jyk7XG4gICAgICAvLyBUb3AgYnJlYWQgdHJpYW5nbGVcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0Y0Q0U5Mic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC0yMCwgMik7XG4gICAgICBjdHgubGluZVRvKDIwLCAyKTtcbiAgICAgIGN0eC5saW5lVG8oMCwgLTE4KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBUb290aHBpY2sgb2xpdmVcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLTE0KTtcbiAgICAgIGN0eC5saW5lVG8oMCwgLTI0KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGNpcmNsZShjdHgsIDAsIC0yMSwgMy4yLCAnIzZCQTg0RicpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnYnVyZ2VyJzoge1xuICAgICAgLy8gQm90dG9tIGJ1blxuICAgICAgcm91bmRSZWN0KGN0eCwgLTIwLCA5LCA0MCwgOCwgNCwgJyNFOEE4NTQnKTtcbiAgICAgIC8vIFBhdHR5XG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjIsIDIsIDQ0LCA3LjUsIDMuNSwgJyM3QTQyMkInKTtcbiAgICAgIC8vIExldHR1Y2VcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNDdCODYyJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSA0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMjAsIDEpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oLTEwLCAtNCwgMCwgMSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygxMCwgNSwgMjAsIDEpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gSU5LO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICAgIC8vIFRvcCBidW5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0YyQjg2Myc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIDIwLCBNYXRoLlBJLCAwKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBTZXNhbWUgc2VlZHNcbiAgICAgIGNpcmNsZShjdHgsIC03LCAtOSwgMS41LCAnI0ZGRkRGNycsIGZhbHNlKTtcbiAgICAgIGNpcmNsZShjdHgsIDAsIC0xMiwgMS41LCAnI0ZGRkRGNycsIGZhbHNlKTtcbiAgICAgIGNpcmNsZShjdHgsIDgsIC04LCAxLjUsICcjRkZGREY3JywgZmFsc2UpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnaG90ZG9nJzoge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5yb3RhdGUoLTAuMjIpO1xuICAgICAgLy8gQnVuXG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjIsIC03LCA0NCwgMTgsIDksICcjRjJDMDc4Jyk7XG4gICAgICAvLyBTYXVzYWdlXG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjYsIC0xMSwgNTIsIDEyLCA2LCAnI0Q5NTQzQicpO1xuICAgICAgLy8gTXVzdGFyZCBzcXVpZ2dsZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNGRkQxM0InO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC0xOCwgLTUpO1xuICAgICAgZm9yIChsZXQgeCA9IC0xNDsgeCA8PSAxODsgeCArPSA2KSB7XG4gICAgICAgIGN0eC5saW5lVG8oeCwgeCAlIDEyID09PSAwID8gLTggOiAtMik7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAndGFjbyc6IHtcbiAgICAgIC8vIEZpbGxpbmdzIHBlZWtpbmcgb3V0XG4gICAgICBjaXJjbGUoY3R4LCAtMTAsIC00LCA2LCAnIzRDQzI2QycpO1xuICAgICAgY2lyY2xlKGN0eCwgMCwgLTcsIDYsICcjRTk0NzM1Jyk7XG4gICAgICBjaXJjbGUoY3R4LCAxMCwgLTQsIDYsICcjRjdDOTQ4Jyk7XG4gICAgICAvLyBUYWNvIHNoZWxsXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGMkJFNTQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAxMiwgMjIsIE1hdGguUEksIDApO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2J1cnJpdG8nOiB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnJvdGF0ZSgtMC4zNSk7XG4gICAgICByb3VuZFJlY3QoY3R4LCAtMjQsIC0xMCwgNDgsIDIwLCAxMCwgJyNGNURDQjAnKTtcbiAgICAgIC8vIEZvaWwgd3JhcCBib3R0b20gaGFsZlxuICAgICAgcm91bmRSZWN0KGN0eCwgLTI0LCAtMTAsIDI0LCAyMCwgOCwgJyNDOEQzRTAnKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdwaXp6YSc6IHtcbiAgICAgIC8vIENydXN0XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNFOEE4NTQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTksIC0xNCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygwLCAtMjIsIDE5LCAtMTQpO1xuICAgICAgY3R4LmxpbmVUbygwLCAyMyk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgLy8gQ2hlZXNlXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGQUQzNEInO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTUsIC05KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIC0xNCwgMTUsIC05KTtcbiAgICAgIGN0eC5saW5lVG8oMCwgMjEpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIFBlcHBlcm9uaVxuICAgICAgY2lyY2xlKGN0eCwgLTUsIC0yLCAzLjYsICcjRTA0NjNBJyk7XG4gICAgICBjaXJjbGUoY3R4LCA2LCAtMywgMy42LCAnI0UwNDYzQScpO1xuICAgICAgY2lyY2xlKGN0eCwgMCwgOCwgMy42LCAnI0UwNDYzQScpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgZGVmYXVsdDoge1xuICAgICAgY2lyY2xlKGN0eCwgMCwgMCwgMTYsICcjOEI3QUU4Jyk7XG4gICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBjdHgucmVzdG9yZSgpO1xufVxuXG5jb25zdCBpY29uVXJsQ2FjaGUgPSBuZXcgTWFwPHN0cmluZywgc3RyaW5nPigpO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0SWNvbkRhdGFVcmwoaWNvbklkOiBzdHJpbmcsIHNpemUgPSA3Mik6IHN0cmluZyB7XG4gIGNvbnN0IGtleSA9IGAke2ljb25JZH1fJHtzaXplfWA7XG4gIGNvbnN0IGNhY2hlZCA9IGljb25VcmxDYWNoZS5nZXQoa2V5KTtcbiAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gIGNhbnZhcy53aWR0aCA9IHNpemU7XG4gIGNhbnZhcy5oZWlnaHQgPSBzaXplO1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgaWYgKGN0eCkge1xuICAgIGRyYXdJdGVtSWNvbihjdHgsIGljb25JZCwgc2l6ZSAvIDIsIHNpemUgLyAyLCBzaXplICogMC44OCk7XG4gIH1cbiAgY29uc3QgdXJsID0gY2FudmFzLnRvRGF0YVVSTCgnaW1hZ2UvcG5nJyk7XG4gIGljb25VcmxDYWNoZS5zZXQoa2V5LCB1cmwpO1xuICByZXR1cm4gdXJsO1xufVxuIiwgImltcG9ydCB7IElURU1TLCBSSU5HX0lORk8sIFNDSEVNQVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgZHJhd0l0ZW1JY29uIH0gZnJvbSAnLi9pY29ucyc7XG5pbXBvcnQge1xuICBGbG9hdGluZ0ZlZWRiYWNrLFxuICBQbGFjZWRJdGVtLFxuICBSYWRhclJpcHBsZSxcbiAgUmluZ0luZGV4LFxuICBTY2hlbWFJZCxcbiAgU2NyZWVuTW9kZSxcbiAgU3RhclBhcnRpY2xlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSYWRhckdlb21ldHJ5IHtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbiAgb3V0ZXJSYWRpdXM6IG51bWJlcjtcbiAgcmluZ1JhZGlpOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyXTsgLy8gb3V0ZXIgcmFkaXVzIG9mIHJpbmdzIDEsIDIsIDMsIDRcbiAgaXNQb3J0cmFpdDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTbmFwc2hvdCB7XG4gIHNjcmVlbjogU2NyZWVuTW9kZTtcbiAgdGltZTogbnVtYmVyO1xuICBjZW50ZXJMYWJlbDogc3RyaW5nO1xuICBhY3RpdmVTY2hlbWE6IFNjaGVtYUlkO1xuICBjbGFzaEFjdGl2ZTogYm9vbGVhbjtcbiAgY2xhc2hUaW1lTGVmdDogbnVtYmVyO1xuICBwbGFjZWRJdGVtczogUGxhY2VkSXRlbVtdO1xuICBob3ZlcmVkUmluZzogUmluZ0luZGV4IHwgbnVsbDtcbiAgZHJhZ2dpbmdJdGVtSWQ6IHN0cmluZyB8IG51bGw7XG4gIGRyYWdYOiBudW1iZXI7XG4gIGRyYWdZOiBudW1iZXI7XG4gIHNlbGVjdGVkSXRlbUlkOiBzdHJpbmcgfCBudWxsO1xuICB0dXRvcmlhbFRhcmdldFJpbmc6IFJpbmdJbmRleCB8IG51bGw7XG4gIHR1dG9yaWFsVGFyZ2V0TGFiZWw6IHN0cmluZyB8IG51bGw7XG4gIHBhcnRpY2xlczogU3RhclBhcnRpY2xlW107XG4gIGZlZWRiYWNrczogRmxvYXRpbmdGZWVkYmFja1tdO1xuICByaXBwbGVzOiBSYWRhclJpcHBsZVtdO1xuICBpbnNwZWN0ZWRJdGVtSWQ6IHN0cmluZyB8IG51bGw7XG59XG5cbmNvbnN0IFJJTkdfRlJBQ1RJT05TOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyXSA9IFswLjI3LCAwLjUxLCAwLjc1LCAxLjBdO1xuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVJhZGFyR2VvbWV0cnkod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiBSYWRhckdlb21ldHJ5IHtcbiAgY29uc3QgaXNQb3J0cmFpdCA9IGhlaWdodCA+PSB3aWR0aCAqIDEuMDU7XG4gIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgLy8gVG9wIEhVRCB+NzZweCwgYm90dG9tIHRyYXkgKyB0b29sIGRvY2sgfjIxNXB4XG4gICAgY29uc3QgdG9wUGFkID0gODQ7XG4gICAgY29uc3QgYm90dG9tUGFkID0gMjIwO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgaGVpZ2h0IC0gdG9wUGFkIC0gYm90dG9tUGFkKTtcbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgxODAsIHdpZHRoIC0gMjgpO1xuICAgIGNvbnN0IG91dGVyUmFkaXVzID0gTWF0aC5tYXgoODQsIE1hdGgubWluKGF2YWlsVyAqIDAuNDcsIGF2YWlsSCAqIDAuNDcpKTtcbiAgICBjb25zdCBjeCA9IHdpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdG9wUGFkICsgYXZhaWxIICogMC41O1xuICAgIHJldHVybiB7XG4gICAgICBjeCxcbiAgICAgIGN5LFxuICAgICAgb3V0ZXJSYWRpdXMsXG4gICAgICByaW5nUmFkaWk6IFtcbiAgICAgICAgb3V0ZXJSYWRpdXMgKiBSSU5HX0ZSQUNUSU9OU1swXSxcbiAgICAgICAgb3V0ZXJSYWRpdXMgKiBSSU5HX0ZSQUNUSU9OU1sxXSxcbiAgICAgICAgb3V0ZXJSYWRpdXMgKiBSSU5HX0ZSQUNUSU9OU1syXSxcbiAgICAgICAgb3V0ZXJSYWRpdXMgKiBSSU5HX0ZSQUNUSU9OU1szXSxcbiAgICAgIF0sXG4gICAgICBpc1BvcnRyYWl0LFxuICAgIH07XG4gIH0gZWxzZSB7XG4gICAgLy8gTGFuZHNjYXBlIC8gRGVza3RvcDogVG9wIEhVRCB+NzJweCwgUmlnaHQgVHJheSB+Mjc2cHggKG9yIDIyMHB4IG9uIGNvbXBhY3QgbGFuZHNjYXBlKSwgYm90dG9tIG1hcmdpbiB+MjRweFxuICAgIGNvbnN0IGNvbXBhY3RIID0gaGVpZ2h0IDwgNDYwO1xuICAgIGNvbnN0IHRvcFBhZCA9IGNvbXBhY3RIID8gNTggOiA3NDtcbiAgICBjb25zdCBib3R0b21QYWQgPSBjb21wYWN0SCA/IDE4IDogNjA7XG4gICAgY29uc3QgcmlnaHRQYW5lbFcgPSB3aWR0aCA8IDkwMCA/IE1hdGgubWluKDI1MCwgd2lkdGggKiAwLjM0KSA6IDI5NjtcbiAgICBjb25zdCBsZWZ0UGFkID0gMjQ7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjAwLCB3aWR0aCAtIHJpZ2h0UGFuZWxXIC0gbGVmdFBhZCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCBoZWlnaHQgLSB0b3BQYWQgLSBib3R0b21QYWQpO1xuICAgIGNvbnN0IG91dGVyUmFkaXVzID0gTWF0aC5tYXgoOTAsIE1hdGgubWluKGF2YWlsVyAqIDAuNDUsIGF2YWlsSCAqIDAuNDcsIDI2NikpO1xuICAgIGNvbnN0IGN4ID0gbGVmdFBhZCArIGF2YWlsVyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRvcFBhZCArIGF2YWlsSCAqIDAuNDk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGN4LFxuICAgICAgY3ksXG4gICAgICBvdXRlclJhZGl1cyxcbiAgICAgIHJpbmdSYWRpaTogW1xuICAgICAgICBvdXRlclJhZGl1cyAqIFJJTkdfRlJBQ1RJT05TWzBdLFxuICAgICAgICBvdXRlclJhZGl1cyAqIFJJTkdfRlJBQ1RJT05TWzFdLFxuICAgICAgICBvdXRlclJhZGl1cyAqIFJJTkdfRlJBQ1RJT05TWzJdLFxuICAgICAgICBvdXRlclJhZGl1cyAqIFJJTkdfRlJBQ1RJT05TWzNdLFxuICAgICAgXSxcbiAgICAgIGlzUG9ydHJhaXQsXG4gICAgfTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UmluZ0F0UG9pbnQoZ2VvbTogUmFkYXJHZW9tZXRyeSwgeDogbnVtYmVyLCB5OiBudW1iZXIpOiBSaW5nSW5kZXggfCBudWxsIHtcbiAgY29uc3QgZHggPSB4IC0gZ2VvbS5jeDtcbiAgY29uc3QgZHkgPSB5IC0gZ2VvbS5jeTtcbiAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgaWYgKGRpc3QgPiBnZW9tLm91dGVyUmFkaXVzICogMS4xMikgcmV0dXJuIG51bGw7XG4gIGlmIChkaXN0IDw9IGdlb20ucmluZ1JhZGlpWzBdKSByZXR1cm4gMTtcbiAgaWYgKGRpc3QgPD0gZ2VvbS5yaW5nUmFkaWlbMV0pIHJldHVybiAyO1xuICBpZiAoZGlzdCA8PSBnZW9tLnJpbmdSYWRpaVsyXSkgcmV0dXJuIDM7XG4gIHJldHVybiA0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UmluZ01pZFJhZGl1c05vcm0ocmluZzogUmluZ0luZGV4KTogbnVtYmVyIHtcbiAgY29uc3QgaW5uZXIgPSByaW5nID09PSAxID8gMC4wNCA6IFJJTkdfRlJBQ1RJT05TW3JpbmcgLSAyXTtcbiAgY29uc3Qgb3V0ZXIgPSBSSU5HX0ZSQUNUSU9OU1tyaW5nIC0gMV07XG4gIHJldHVybiAoaW5uZXIgKyBvdXRlcikgKiAwLjU7XG59XG5cbmZ1bmN0aW9uIGRyYXdTdGFyU2hhcGUoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgcjogbnVtYmVyLFxuICByb3Q6IG51bWJlcixcbiAgZmlsbDogc3RyaW5nLFxuICBzdHJva2U/OiBzdHJpbmdcbik6IHZvaWQge1xuICBjdHguc2F2ZSgpO1xuICBjdHgudHJhbnNsYXRlKHgsIHkpO1xuICBjdHgucm90YXRlKHJvdCk7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMDsgaSsrKSB7XG4gICAgY29uc3QgcmFkID0gaSAlIDIgPT09IDAgPyByIDogciAqIDAuNDY7XG4gICAgY29uc3QgYSA9IChpICogTWF0aC5QSSkgLyA1IC0gTWF0aC5QSSAvIDI7XG4gICAgY29uc3QgcHggPSBNYXRoLmNvcyhhKSAqIHJhZDtcbiAgICBjb25zdCBweSA9IE1hdGguc2luKGEpICogcmFkO1xuICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gIH1cbiAgY3R4LmNsb3NlUGF0aCgpO1xuICBjdHguZmlsbFN0eWxlID0gZmlsbDtcbiAgY3R4LmZpbGwoKTtcbiAgaWYgKHN0cm9rZSkge1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZTtcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuICBjdHgucmVzdG9yZSgpO1xufVxuXG5leHBvcnQgY2xhc3MgUmFkYXJSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHVibGljIHdpZHRoID0gMTI4MDtcbiAgcHVibGljIGhlaWdodCA9IDcyMDtcbiAgcHVibGljIGdlb206IFJhZGFyR2VvbWV0cnkgPSBjb21wdXRlUmFkYXJHZW9tZXRyeSgxMjgwLCA3MjApO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMud2lkdGggKiBkcHIpKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogZHByKSk7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgICB0aGlzLmdlb20gPSBjb21wdXRlUmFkYXJHZW9tZXRyeSh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHNuYXA6IFJlbmRlclNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBnZW9tIH0gPSB0aGlzO1xuXG4gICAgLy8gMS4gV2FybSBjYXJ0b2dyYXBoaWMgZHJhZnRpbmcgYmFja2Ryb3BcbiAgICBjdHguZmlsbFN0eWxlID0gc25hcC5jbGFzaEFjdGl2ZSA/ICcjRkRGMkY0JyA6ICcjRkJGNkVDJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgd2lkdGgsIGhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgZHJhZnRpbmcgZ3JpZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc25hcC5jbGFzaEFjdGl2ZSA/ICdyZ2JhKDIxNywgNTYsIDEwOCwgMC4wNyknIDogJ3JnYmEoNjUsIDg2LCAxMTgsIDAuMDY1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3Qgc3RlcCA9IDMyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gKGdlb20uY3ggJSBzdGVwKTsgeCA8IHdpZHRoOyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGhlaWdodCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAoZ2VvbS5jeSAlIHN0ZXApOyB5IDwgaGVpZ2h0OyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHdpZHRoLCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAyLiBSYWRhciBiYXNlIHBsYXRlIHNoYWRvd1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoZ2VvbS5jeCwgZ2VvbS5jeSwgZ2VvbS5vdXRlclJhZGl1cyArIDEwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGREY4JztcbiAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgzNiwgNDgsIDcwLCAwLjEyKSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAyNDtcbiAgICBjdHguc2hhZG93T2Zmc2V0WSA9IDY7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gT3V0ZXIgY29tcGFzcyBib3JkZXJcbiAgICBjb25zdCBzY2hlbWFEZWYgPSBTQ0hFTUFTW3NuYXAuYWN0aXZlU2NoZW1hXTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGdlb20uY3gsIGdlb20uY3ksIGdlb20ub3V0ZXJSYWRpdXMgKyAxMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNuYXAuY2xhc2hBY3RpdmUgPyAnI0U4M0I2RCcgOiBzY2hlbWFEZWYuYWNjZW50Q29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHNuYXAuY2xhc2hBY3RpdmUgPyA0IDogMi41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENvbXBhc3MgdGljayBtYXJrcyBhcm91bmQgb3V0ZXIgZWRnZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM2LCA0OCwgNzAsIDAuMjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChpICogTWF0aC5QSSAqIDIpIC8gMzY7XG4gICAgICBjb25zdCBtYWpvciA9IGkgJSA5ID09PSAwO1xuICAgICAgY29uc3QgcjAgPSBnZW9tLm91dGVyUmFkaXVzICsgMztcbiAgICAgIGNvbnN0IHIxID0gZ2VvbS5vdXRlclJhZGl1cyArIChtYWpvciA/IDEwIDogNyk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGdlb20uY3ggKyBNYXRoLmNvcyhhKSAqIHIwLCBnZW9tLmN5ICsgTWF0aC5zaW4oYSkgKiByMCk7XG4gICAgICBjdHgubGluZVRvKGdlb20uY3ggKyBNYXRoLmNvcyhhKSAqIHIxLCBnZW9tLmN5ICsgTWF0aC5zaW4oYSkgKiByMSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAzLiBDb25jZW50cmljIGJ1bGxzZXllIHJpbmdzIChvdXRlcm1vc3QgNCAtPiBpbm5lcm1vc3QgMSlcbiAgICBmb3IgKGxldCBySWR4ID0gNCBhcyBSaW5nSW5kZXg7IHJJZHggPj0gMTsgcklkeCA9IChySWR4IC0gMSkgYXMgUmluZ0luZGV4KSB7XG4gICAgICBjb25zdCByID0gZ2VvbS5yaW5nUmFkaWlbcklkeCAtIDFdO1xuICAgICAgY29uc3QgaW5mbyA9IFJJTkdfSU5GT1tySWR4XTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHNuYXAuaG92ZXJlZFJpbmcgPT09IHJJZHggJiYgKHNuYXAuZHJhZ2dpbmdJdGVtSWQgIT09IG51bGwgfHwgc25hcC5zZWxlY3RlZEl0ZW1JZCAhPT0gbnVsbCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhnZW9tLmN4LCBnZW9tLmN5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaW5mby5maWxsO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgaWYgKGlzSG92ZXJlZCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC4zNSknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hvdmVyZWQgPyBpbmZvLnN0cm9rZSA6IGAke2luZm8uc3Ryb2tlfTg4YDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc0hvdmVyZWQgPyAzLjUgOiAxLjg7XG4gICAgICBpZiAocklkeCA9PT0gNCAmJiAhaXNIb3ZlcmVkKSB7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNV0pO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBSYWRpYWwgY3Jvc3NoYWlycyAoc3VidGxlIGNhcnRvZ3JhcGhpYyBzcG9rZXMpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNiwgNDgsIDcwLCAwLjEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgKiBNYXRoLlBJKSAvIDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGdlb20uY3ggKyBNYXRoLmNvcyhhKSAqIGdlb20ucmluZ1JhZGlpWzBdLCBnZW9tLmN5ICsgTWF0aC5zaW4oYSkgKiBnZW9tLnJpbmdSYWRpaVswXSk7XG4gICAgICBjdHgubGluZVRvKGdlb20uY3ggKyBNYXRoLmNvcyhhKSAqIGdlb20ub3V0ZXJSYWRpdXMsIGdlb20uY3kgKyBNYXRoLnNpbihhKSAqIGdlb20ub3V0ZXJSYWRpdXMpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNS4gQW5pbWF0ZWQgUmFkYXIgU3dlZXAgQmVhbVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3Qgc3dlZXBBbmdsZSA9IChzbmFwLnRpbWUgKiAoc25hcC5jbGFzaEFjdGl2ZSA/IDIuMSA6IDAuNjUpKSAlIChNYXRoLlBJICogMik7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZ2VvbS5jeCwgZ2VvbS5jeSk7XG4gICAgY3R4LmFyYyhnZW9tLmN4LCBnZW9tLmN5LCBnZW9tLm91dGVyUmFkaXVzLCBzd2VlcEFuZ2xlIC0gMC41NSwgc3dlZXBBbmdsZSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoZ2VvbS5jeCwgZ2VvbS5jeSwgOCwgZ2VvbS5jeCwgZ2VvbS5jeSwgZ2VvbS5vdXRlclJhZGl1cyk7XG4gICAgaWYgKHNuYXAuY2xhc2hBY3RpdmUpIHtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDIzMiwgNTksIDEwOSwgMC4xOCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDIzMiwgNTksIDEwOSwgMC4wMSknKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgYCR7c2NoZW1hRGVmLmFjY2VudENvbG9yfTI2YCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCBgJHtzY2hlbWFEZWYuYWNjZW50Q29sb3J9MDRgKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNi4gRXhwYW5kaW5nIHJpcHBsZXMgKGZyb20gYnVsbHNleWUgLyBzY2hlbWEgc2hpZnRzKVxuICAgIGZvciAoY29uc3QgcmlwIG9mIHNuYXAucmlwcGxlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcmlwLmxpZmUgLyByaXAubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhnZW9tLmN4LCBnZW9tLmN5LCByaXAucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSByaXAuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYSAqIDAuNzU7XG4gICAgICBjdHgubGluZVdpZHRoID0gMy41ICogYWxwaGEgKyAxO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA3YS4gVHV0b3JpYWwgcHVsc2luZyBkYXNoZWQgZ3VpZGUgcmluZyAoZHJhd24gYmVoaW5kIHJpbmcgbGFiZWwgcGlsbHMpXG4gICAgY29uc3QgZm9udFNjYWxlID0gTWF0aC5tYXgoMC43NiwgTWF0aC5taW4oMS4wNSwgZ2VvbS5vdXRlclJhZGl1cyAvIDIzNSkpO1xuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHNuYXAudHV0b3JpYWxUYXJnZXRSaW5nICE9PSBudWxsKSB7XG4gICAgICBjb25zdCB0UmluZyA9IHNuYXAudHV0b3JpYWxUYXJnZXRSaW5nO1xuICAgICAgY29uc3QgbWlkUiA9IHRSaW5nID09PSAxID8gZ2VvbS5yaW5nUmFkaWlbMF0gKiAwLjU4IDogZ2V0UmluZ01pZFJhZGl1c05vcm0odFJpbmcpICogZ2VvbS5vdXRlclJhZGl1cztcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oc25hcC50aW1lICogNS4yKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGdlb20uY3gsIGdlb20uY3ksIG1pZFIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRkY1QTM2JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjUgKyBwdWxzZSAqIDI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzEwLCA2XSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDdiLiBSaW5nIExhYmVscyBhbG9uZyB0b3AgYXhpcyArIENlbnRlciBDYXRlZ29yeSBMYWJlbFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIC8vIENlbnRlciBjYXRlZ29yeSBsYWJlbFxuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoMTYgKiBmb250U2NhbGUpfXB4IFwiTGlsaXRhIE9uZVwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNCODM5MUInO1xuICAgIGN0eC5maWxsVGV4dChzbmFwLmNlbnRlckxhYmVsLCBnZW9tLmN4LCBnZW9tLmN5IC0gNiAqIGZvbnRTY2FsZSk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZCg5LjUgKiBmb250U2NhbGUpfXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxODQsIDU3LCAyNywgMC43OCknO1xuICAgIGN0eC5maWxsVGV4dCgnUFJPVE9UWVBFJywgZ2VvbS5jeCwgZ2VvbS5jeSArIDEwICogZm9udFNjYWxlKTtcblxuICAgIC8vIE91dGVyIHJpbmcgbGFiZWxzIChSaW5ncyAyLCAzLCA0KSBwbGFjZWQgY2xlYW5seSBhdCB0b3Agb2YgZWFjaCByaW5nIGJhbmRcbiAgICBjb25zdCBsYWJlbFNwZWNzOiBBcnJheTx7IHJpbmc6IFJpbmdJbmRleDsgdGV4dDogc3RyaW5nIH0+ID0gW1xuICAgICAgeyByaW5nOiAyLCB0ZXh0OiAnVFlQSUNBTCcgfSxcbiAgICAgIHsgcmluZzogMywgdGV4dDogJ1VOVVNVQUwnIH0sXG4gICAgICB7IHJpbmc6IDQsIHRleHQ6ICdGVVpaWSBFREdFJyB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBzcGVjIG9mIGxhYmVsU3BlY3MpIHtcbiAgICAgIGNvbnN0IG1pZFIgPSBnZXRSaW5nTWlkUmFkaXVzTm9ybShzcGVjLnJpbmcpICogZ2VvbS5vdXRlclJhZGl1cztcbiAgICAgIGNvbnN0IGx5ID0gZ2VvbS5jeSAtIG1pZFI7XG4gICAgICBjb25zdCBpbmZvID0gUklOR19JTkZPW3NwZWMucmluZ107XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLnJvdW5kKDEwLjUgKiBmb250U2NhbGUpfXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQoc3BlYy50ZXh0KS53aWR0aDtcbiAgICAgIC8vIFNvZnQgcGlsbCBiYWNraW5nIHNvIHJpbmcgbGFiZWwgaXMgYWx3YXlzIGxlZ2libGVcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI1MywgMjQ4LCAwLjkyKSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KGdlb20uY3ggLSB0dyAvIDIgLSA3LCBseSAtIDksIHR3ICsgMTQsIDE4LCA5KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaW5mby5sYWJlbENvbG9yO1xuICAgICAgY3R4LmZpbGxUZXh0KHNwZWMudGV4dCwgZ2VvbS5jeCwgbHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gOC4gVHV0b3JpYWwgY2FsbG91dCBiYWRnZSAoZHJhd24gY2xlYW5seSBvdmVyIHJpbmdzKVxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHNuYXAudHV0b3JpYWxUYXJnZXRSaW5nICE9PSBudWxsICYmIHNuYXAudHV0b3JpYWxUYXJnZXRMYWJlbCkge1xuICAgICAgY29uc3QgdFJpbmcgPSBzbmFwLnR1dG9yaWFsVGFyZ2V0UmluZztcbiAgICAgIGNvbnN0IG1pZFIgPSB0UmluZyA9PT0gMSA/IGdlb20ucmluZ1JhZGlpWzBdICogMC41OCA6IGdldFJpbmdNaWRSYWRpdXNOb3JtKHRSaW5nKSAqIGdlb20ub3V0ZXJSYWRpdXM7XG4gICAgICBjb25zdCBiYWRnZVkgPSBnZW9tLmN5ICsgKHRSaW5nID09PSAxID8gMzQgOiBtaWRSKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLnJvdW5kKDEyICogZm9udFNjYWxlKX1weCBcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmYDtcbiAgICAgIGNvbnN0IHcgPSBjdHgubWVhc3VyZVRleHQoc25hcC50dXRvcmlhbFRhcmdldExhYmVsKS53aWR0aCArIDIwO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMjQzMDQ2JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QoZ2VvbS5jeCAtIHcgLyAyLCBiYWRnZVkgLSAxMywgdywgMjYsIDEzKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkUwNjYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KHNuYXAudHV0b3JpYWxUYXJnZXRMYWJlbCwgZ2VvbS5jeCwgYmFkZ2VZKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gOS4gVGl0bGUgc2NyZWVuIGFtYmllbnQgb3JiaXRpbmcgc2hvd2Nhc2UgaWNvbnNcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGNvbnN0IHNob3djYXNlOiBBcnJheTx7IGljb246IHN0cmluZzsgcmluZzogUmluZ0luZGV4OyBiYXNlQW5nbGU6IG51bWJlciB9PiA9IFtcbiAgICAgICAgeyBpY29uOiAncm9iaW4nLCByaW5nOiAxLCBiYXNlQW5nbGU6IDAuMyB9LFxuICAgICAgICB7IGljb246ICdlYWdsZScsIHJpbmc6IDIsIGJhc2VBbmdsZTogMS45IH0sXG4gICAgICAgIHsgaWNvbjogJ3Blbmd1aW4nLCByaW5nOiAzLCBiYXNlQW5nbGU6IDMuNCB9LFxuICAgICAgICB7IGljb246ICdiYXQnLCByaW5nOiA0LCBiYXNlQW5nbGU6IDQuOCB9LFxuICAgICAgICB7IGljb246ICd0b21hdG8nLCByaW5nOiAzLCBiYXNlQW5nbGU6IDAuOSB9LFxuICAgICAgICB7IGljb246ICdob3Rkb2cnLCByaW5nOiA0LCBiYXNlQW5nbGU6IDIuNSB9LFxuICAgICAgXTtcbiAgICAgIGZvciAoY29uc3Qgc0l0ZW0gb2Ygc2hvd2Nhc2UpIHtcbiAgICAgICAgY29uc3QgYSA9IHNJdGVtLmJhc2VBbmdsZSArIHNuYXAudGltZSAqICgwLjE0ICsgKDUgLSBzSXRlbS5yaW5nKSAqIDAuMDQpO1xuICAgICAgICBjb25zdCByID0gZ2V0UmluZ01pZFJhZGl1c05vcm0oc0l0ZW0ucmluZykgKiBnZW9tLm91dGVyUmFkaXVzO1xuICAgICAgICBjb25zdCBweCA9IGdlb20uY3ggKyBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICAgIGNvbnN0IHB5ID0gZ2VvbS5jeSArIE1hdGguc2luKGEpICogcjtcbiAgICAgICAgY29uc3QgcGluUiA9IE1hdGgubWF4KDE4LCAyMyAqIGZvbnRTY2FsZSk7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIHBpblIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGREY4JztcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMzYsIDQ4LCA3MCwgMC4xNiknO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBSSU5HX0lORk9bc0l0ZW0ucmluZ10uc3Ryb2tlO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICAgIGRyYXdJdGVtSWNvbihjdHgsIHNJdGVtLmljb24sIHB4LCBweSwgcGluUiAqIDEuNDUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDEwLiBQbGFjZWQgaXRlbXMgb24gdGhlIHJhZGFyXG4gICAgY29uc3QgcGluUmFkaXVzID0gTWF0aC5tYXgoMTksIE1hdGgubWluKDI2LCBnZW9tLm91dGVyUmFkaXVzICogMC4xMTUpKTtcbiAgICBmb3IgKGNvbnN0IHAgb2Ygc25hcC5wbGFjZWRJdGVtcykge1xuICAgICAgY29uc3QgaXRlbSA9IElURU1TW3AuaXRlbUlkXTtcbiAgICAgIGlmICghaXRlbSkgY29udGludWU7XG4gICAgICBjb25zdCBweCA9IGdlb20uY3ggKyBNYXRoLmNvcyhwLmFuZ2xlKSAqIChwLnJhZGl1c05vcm0gKiBnZW9tLm91dGVyUmFkaXVzKTtcbiAgICAgIGNvbnN0IHB5ID0gZ2VvbS5jeSArIE1hdGguc2luKHAuYW5nbGUpICogKHAucmFkaXVzTm9ybSAqIGdlb20ub3V0ZXJSYWRpdXMpO1xuICAgICAgLy8gRWxhc3RpYyBwb3AtaW4gc2NhbGVcbiAgICAgIGNvbnN0IGJvdW5jZSA9IHAuYm91bmNlVCA8IDEgPyAxICsgTWF0aC5zaW4ocC5ib3VuY2VUICogTWF0aC5QSSkgKiAwLjI4IDogMTtcbiAgICAgIGNvbnN0IHIgPSBwaW5SYWRpdXMgKiBib3VuY2U7XG4gICAgICBjb25zdCBpc0luc3BlY3RlZCA9IHNuYXAuaW5zcGVjdGVkSXRlbUlkID09PSBwLml0ZW1JZDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMzYsIDQ4LCA3MCwgMC4yMiknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSBpc0luc3BlY3RlZCA/IDE2IDogODtcbiAgICAgIGN0eC5zaGFkb3dPZmZzZXRZID0gMztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAndHJhbnNwYXJlbnQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzSW5zcGVjdGVkID8gMy41IDogMi41O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgICAgcC50aWVyID09PSAnYnVsbHNleWUnID8gJyNGNUE2MjMnIDogcC50aWVyID09PSAnY2xvc2UnID8gJyMyQkIzQTMnIDogJyM2QjVDRTcnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgZHJhd0l0ZW1JY29uKGN0eCwgaXRlbS5pY29uLCBweCwgcHksIHIgKiAxLjQyKTtcblxuICAgICAgLy8gQWNjdXJhY3kgbWluaSBiYWRnZSBvbiB0b3AtcmlnaHQgb2YgcGluXG4gICAgICBpZiAocC50aWVyID09PSAnYnVsbHNleWUnKSB7XG4gICAgICAgIGRyYXdTdGFyU2hhcGUoY3R4LCBweCArIHIgKiAwLjcyLCBweSAtIHIgKiAwLjcyLCA3LjUsIDAsICcjRkZENDNCJywgJyNCODcyMDgnKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3Jpc3AgbmFtZSB0YWcgdW5kZXJuZWF0aCBwaW5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCgxMSAqIGZvbnRTY2FsZSkpfXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQoaXRlbS5uYW1lKS53aWR0aDtcbiAgICAgIGNvbnN0IHRhZ1kgPSBweSArIHIgKyAxMDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgzNiwgNDgsIDcwLCAwLjg4KSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KHB4IC0gdHcgLyAyIC0gNiwgdGFnWSAtIDgsIHR3ICsgMTIsIDE2LCA4KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGl0ZW0ubmFtZSwgcHgsIHRhZ1kgKyAwLjUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAxMS4gQWN0aXZlIGRyYWdnZWQgaXRlbSBmbG9hdGluZyB1bmRlciBwb2ludGVyXG4gICAgaWYgKHNuYXAuZHJhZ2dpbmdJdGVtSWQpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBJVEVNU1tzbmFwLmRyYWdnaW5nSXRlbUlkXTtcbiAgICAgIGlmIChpdGVtKSB7XG4gICAgICAgIGNvbnN0IGRyYWdSID0gcGluUmFkaXVzICogMS4yNDtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHNuYXAuZHJhZ1gsIHNuYXAuZHJhZ1ksIGRyYWdSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGOCc7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDM2LCA0OCwgNzAsIDAuMyknO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDE4O1xuICAgICAgICBjdHguc2hhZG93T2Zmc2V0WSA9IDg7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICd0cmFuc3BhcmVudCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzLjI7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHNuYXAuaG92ZXJlZFJpbmcgPyBSSU5HX0lORk9bc25hcC5ob3ZlcmVkUmluZ10uc3Ryb2tlIDogJyMyNDMwNDYnO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICAgIGRyYXdJdGVtSWNvbihjdHgsIGl0ZW0uaWNvbiwgc25hcC5kcmFnWCwgc25hcC5kcmFnWSwgZHJhZ1IgKiAxLjQ4KTtcblxuICAgICAgICAvLyBMaXZlIHJpbmcgaW5kaWNhdG9yIHBpbGwgYWJvdmUgZHJhZ2dlZCBpdGVtXG4gICAgICAgIGlmIChzbmFwLmhvdmVyZWRSaW5nKSB7XG4gICAgICAgICAgY29uc3QgckluZm8gPSBSSU5HX0lORk9bc25hcC5ob3ZlcmVkUmluZ107XG4gICAgICAgICAgY29uc3QgbGFiZWwgPSBgUmluZyAke3NuYXAuaG92ZXJlZFJpbmd9OiAke3JJbmZvLm5hbWV9YDtcbiAgICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aDtcbiAgICAgICAgICBjb25zdCBieSA9IHNuYXAuZHJhZ1kgLSBkcmFnUiAtIDE4O1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzI0MzA0Nic7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5yb3VuZFJlY3Qoc25hcC5kcmFnWCAtIHR3IC8gMiAtIDEwLCBieSAtIDExLCB0dyArIDIwLCAyMiwgMTEpO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgc25hcC5kcmFnWCwgYnkpO1xuICAgICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAxMi4gU3RhciAmIGNvbmZldHRpIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcHQgb2Ygc25hcC5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHB0LmxpZmUgLyBwdC5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGlmIChwdC5raW5kID09PSAnc3RhcicpIHtcbiAgICAgICAgZHJhd1N0YXJTaGFwZShjdHgsIHB0LngsIHB0LnksIHB0LnNpemUsIHB0LnJvdGF0aW9uLCBwdC5jb2xvciwgJyM5QzYyMDgnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCBwdC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBwdC5jb2xvcjtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gMTMuIEZsb2F0aW5nIHBvcCBzY29yZXNcbiAgICBmb3IgKGNvbnN0IGZiIG9mIHNuYXAuZmVlZGJhY2tzKSB7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IGZiLmxpZmUgLyBmYi5tYXhMaWZlO1xuICAgICAgY29uc3QgYWxwaGEgPSBwcm9ncmVzcyA8IDAuNyA/IDEgOiBNYXRoLm1heCgwLCAxIC0gKHByb2dyZXNzIC0gMC43KSAvIDAuMyk7XG4gICAgICBjb25zdCBzY2FsZSA9IHByb2dyZXNzIDwgMC4xNSA/IDAuNyArIChwcm9ncmVzcyAvIDAuMTUpICogMC40MiA6IDEuMDI7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShmYi54LCBmYi55KTtcbiAgICAgIGN0eC5zY2FsZShzY2FsZSwgc2NhbGUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMjJweCBcIkxpbGl0YSBPbmVcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRkZGRkZGJztcbiAgICAgIGN0eC5zdHJva2VUZXh0KGZiLnRleHQsIDAsIDApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGZiLmNvbG9yO1xuICAgICAgY3R4LmZpbGxUZXh0KGZiLnRleHQsIDAsIDApO1xuICAgICAgaWYgKGZiLnN1YnRleHQpIHtcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZic7XG4gICAgICAgIGN0eC5zdHJva2VUZXh0KGZiLnN1YnRleHQsIDAsIDIwKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMjQzMDQ2JztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGZiLnN1YnRleHQsIDAsIDIwKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMsIEdMT1NTQVJZX1RFUk1TLCBJVEVNUywgTEVWRUxTLCBSSU5HX0lORk8sIFNDSEVNQVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgZ2V0SWNvbkRhdGFVcmwgfSBmcm9tICcuL2ljb25zJztcbmltcG9ydCB7XG4gIENvbmNlcHRJZCxcbiAgTGV2ZWxEZWYsXG4gIE1hcHBpbmdMb2dFbnRyeSxcbiAgUmluZ0luZGV4LFxuICBTYXZlRGF0YSxcbiAgU2NoZW1hSWQsXG4gIFNjcmVlbk1vZGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQ2FsbGJhY2tzIHtcbiAgb25TdGFydEdhbWU6IChyZXN1bWVTYXZlZDogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25EaXNtaXNzQ29uY2VwdDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RUcmF5SXRlbTogKGl0ZW1JZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvbkJlZ2luRHJhZ0Zyb21UcmF5OiAoaXRlbUlkOiBzdHJpbmcsIGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyLCBwb2ludGVySWQ6IG51bWJlciwgcG9pbnRlclR5cGU6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Ub2dnbGVTY2hlbWE6ICgpID0+IHZvaWQ7XG4gIG9uT3Blbk1vZGFsOiAobW9kYWw6ICdmaWVsZF9ndWlkZScgfCAnbWFwcGluZ19sb2cnIHwgJ2xldmVscycgfCBudWxsKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dExldmVsOiAoKSA9PiB2b2lkO1xuICBvblJlcGxheUxldmVsOiAoKSA9PiB2b2lkO1xuICBvbkp1bXBUb0xldmVsOiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TdGFydEVuZGxlc3NDbGFzaDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBVSVN0YXRlVmlldyB7XG4gIHNjcmVlbjogU2NyZWVuTW9kZTtcbiAgbGV2ZWw6IExldmVsRGVmO1xuICBsZXZlbEluZGV4OiBudW1iZXI7XG4gIHNjb3JlOiBudW1iZXI7XG4gIHN0YXJzOiBudW1iZXI7XG4gIHN0cmVhazogbnVtYmVyO1xuICBhY3RpdmVTY2hlbWE6IFNjaGVtYUlkO1xuICByZW1haW5pbmdJdGVtczogc3RyaW5nW107XG4gIHBsYWNlZENvdW50OiBudW1iZXI7XG4gIHRvdGFsQ291bnQ6IG51bWJlcjtcbiAgc2VsZWN0ZWRJdGVtSWQ6IHN0cmluZyB8IG51bGw7XG4gIHR1dG9yaWFsSGlnaGxpZ2h0SXRlbUlkOiBzdHJpbmcgfCBudWxsO1xuICB0dXRvcmlhbEhpbnRUZXh0OiBzdHJpbmcgfCBudWxsO1xuICBsYXN0RmVlZGJhY2tCYW5uZXI6IHsgdGl0bGU6IHN0cmluZzsgYm9keTogc3RyaW5nOyB0b25lOiAnYnVsbHNleWUnIHwgJ2Nsb3NlJyB8ICdmYXInIH0gfCBudWxsO1xuICBhY3RpdmVDb25jZXB0OiBDb25jZXB0SWQgfCBudWxsO1xuICBvcGVuTW9kYWw6ICdmaWVsZF9ndWlkZScgfCAnbWFwcGluZ19sb2cnIHwgJ2xldmVscycgfCBudWxsO1xuICBjbGFzaEFjdGl2ZTogYm9vbGVhbjtcbiAgY2xhc2hUaW1lTGVmdDogbnVtYmVyO1xuICBjbGFzaER1cmF0aW9uOiBudW1iZXI7XG4gIG11dGVkOiBib29sZWFuO1xuICBzYXZlRGF0YTogU2F2ZURhdGE7XG4gIG1hcHBpbmdMb2c6IE1hcHBpbmdMb2dFbnRyeVtdO1xuICBsZXZlbFN0YXJzRWFybmVkOiBudW1iZXI7XG4gIGxldmVsQWNjdXJhY3lQY3Q6IG51bWJlcjtcbiAgZW5kbGVzc01vZGU6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNiOiBVSUNhbGxiYWNrcztcblxuICAvLyBDYWNoZWQgY29udGFpbmVyc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRvcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsYXNoQmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RCYW5uZXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmF5UGFuZWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEhvc3QhOiBIVE1MRWxlbWVudDtcblxuICAvLyBSZW5kZXIga2V5cyB0byBhdm9pZCB1bm5lY2Vzc2FyeSBET00gdGhyYXNoaW5nXG4gIHByaXZhdGUgbGFzdFRyYXlTaWcgPSAnJztcbiAgcHJpdmF0ZSBsYXN0TW9kYWxTaWcgPSAnJztcbiAgcHJpdmF0ZSBsYXN0VGl0bGVTaWcgPSAnJztcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5jYiA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmJ1aWxkU2hlbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTaGVsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBpZD1cInRpdGxlLW92ZXJsYXlcIiBjbGFzcz1cIm92ZXJsYXktYmFja2Ryb3BcIj48L2Rpdj5cbiAgICAgIDxkaXYgaWQ9XCJodWQtdG9wXCIgY2xhc3M9XCJodWQtdG9wIGhpZGRlblwiPjwvZGl2PlxuICAgICAgPGRpdiBpZD1cImNsYXNoLWJhbm5lclwiIGNsYXNzPVwiY2xhc2gtYmFubmVyIGhpZGRlblwiPjwvZGl2PlxuICAgICAgPGRpdiBpZD1cInRvYXN0LWJhbm5lclwiIGNsYXNzPVwidG9hc3QtYmFubmVyIGhpZGRlblwiPjwvZGl2PlxuICAgICAgPGFzaWRlIGlkPVwidHJheS1wYW5lbFwiIGNsYXNzPVwidHJheS1wYW5lbCBoaWRkZW5cIj48L2FzaWRlPlxuICAgICAgPGRpdiBpZD1cIm1vZGFsLWhvc3RcIiBjbGFzcz1cIm1vZGFsLWhvc3QgaGlkZGVuXCI+PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLmh1ZFRvcCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXRvcCcpITtcbiAgICB0aGlzLmNsYXNoQmFubmVyID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjbGFzaC1iYW5uZXInKSE7XG4gICAgdGhpcy50b2FzdEJhbm5lciA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdG9hc3QtYmFubmVyJykhO1xuICAgIHRoaXMudHJheVBhbmVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyN0cmF5LXBhbmVsJykhO1xuICAgIHRoaXMubW9kYWxIb3N0ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1ob3N0JykhO1xuICB9XG5cbiAgcHVibGljIHN5bmModjogVUlTdGF0ZVZpZXcpOiB2b2lkIHtcbiAgICB0aGlzLnN5bmNUaXRsZSh2KTtcbiAgICB0aGlzLnN5bmNIdWRUb3Aodik7XG4gICAgdGhpcy5zeW5jQ2xhc2hCYW5uZXIodik7XG4gICAgdGhpcy5zeW5jVG9hc3Qodik7XG4gICAgdGhpcy5zeW5jVHJheSh2KTtcbiAgICB0aGlzLnN5bmNNb2RhbHModik7XG4gIH1cblxuICBwcml2YXRlIHN5bmNUaXRsZSh2OiBVSVN0YXRlVmlldyk6IHZvaWQge1xuICAgIGlmICh2LnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IGhhc1Byb2dyZXNzID0gdi5zYXZlRGF0YS51bmxvY2tlZExldmVsSW5kZXggPiAwIHx8IHYuc2F2ZURhdGEuaGlnaFNjb3JlID4gMDtcbiAgICBjb25zdCBzaWcgPSBgJHtoYXNQcm9ncmVzc31fJHt2LnNhdmVEYXRhLmhpZ2hTY29yZX1fJHt2LnNhdmVEYXRhLnRvdGFsU3RhcnN9YDtcbiAgICBpZiAoc2lnID09PSB0aGlzLmxhc3RUaXRsZVNpZykgcmV0dXJuO1xuICAgIHRoaXMubGFzdFRpdGxlU2lnID0gc2lnO1xuXG4gICAgY29uc3QgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIj5DT0dOSVRJVkUgU0VNQU5USUNTIExBQjwvZGl2PlxuICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCI+RlVaWlkgQ0FURUdPUlk8YnI+UkFEQVI8L2gxPlxuICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXRhZ2xpbmVcIj5cbiAgICAgICAgICBQbG90IGNyZWF0dXJlcywgZnVybml0dXJlLCB2ZWhpY2xlcyAmYW1wOyBmb29kcyBvbnRvIGNvbmNlbnRyaWMgYnVsbHNleWVzXHUyMDE0ZnJvbSBjbGFzc2ljXG4gICAgICAgICAgPHN0cm9uZz5Qcm90b3R5cGVzPC9zdHJvbmc+IHRvIHRyaWNreSA8c3Ryb25nPkZ1enp5IEVkZ2VzPC9zdHJvbmc+IVxuICAgICAgICA8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1waWxsc1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbCBwaWxsLWNvcmVcIj5cdTI1Q0YgQ29yZSBQcm90b3R5cGU8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsIHBpbGwtZWRnZVwiPlx1MjVDRSBGdXp6eSBCb3VuZGFyeTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwgcGlsbC1zY2hlbWFcIj5cdUQ4M0NcdURGM0YgQm90YW5pY2FsIHZzLiBcdUQ4M0NcdURGNzMgQ3VsaW5hcnk8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tc3RhcnQtcGxheVwiIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLWxnXCI+XG4gICAgICAgICAgICAke2hhc1Byb2dyZXNzID8gJ0NvbnRpbnVlIE1hcHBpbmcnIDogJ1N0YXJ0IE1hcHBpbmcnfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBoYXNQcm9ncmVzc1xuICAgICAgICAgICAgICA/IGA8YnV0dG9uIGlkPVwiYnRuLW5ldy1ydW5cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIj5SZXN0YXJ0IGZyb20gVHV0b3JpYWw8L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtaGludFwiPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBpc1RvdWNoXG4gICAgICAgICAgICAgID8gJ0RyYWcgaXRlbXMgb250byB0aGUgcmluZ3NcdTIwMTRvciB0YXAgYW4gaXRlbSwgdGhlbiB0YXAgYSByaW5nISdcbiAgICAgICAgICAgICAgOiAnRHJhZyBpdGVtcyBvbnRvIHRoZSByYWRhciByaW5ncyAob3IgcHJlc3MgMVx1MjAxMzQgKyBFbnRlcikuJ1xuICAgICAgICAgIH1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgICR7XG4gICAgICAgICAgdi5zYXZlRGF0YS5oaWdoU2NvcmUgPiAwXG4gICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwidGl0bGUtcmVjb3JkXCI+QmVzdCBTY29yZTogPHN0cm9uZz4ke3Yuc2F2ZURhdGEuaGlnaFNjb3JlfTwvc3Ryb25nPiBcdTIwMjIgVG90YWwgU3RhcnM6IDxzdHJvbmc+XHUyNjA1ICR7di5zYXZlRGF0YS50b3RhbFN0YXJzfTwvc3Ryb25nPjwvZGl2PmBcbiAgICAgICAgICAgIDogJydcbiAgICAgICAgfVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3RhcnQtcGxheScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25TdGFydEdhbWUoaGFzUHJvZ3Jlc3MpO1xuICAgIH0pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV3LXJ1bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25TdGFydEdhbWUoZmFsc2UpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkVG9wKHY6IFVJU3RhdGVWaWV3KTogdm9pZCB7XG4gICAgaWYgKHYuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgY29uc3Qgc2NoZW1hID0gU0NIRU1BU1t2LmFjdGl2ZVNjaGVtYV07XG4gICAgY29uc3QgcHJvZ3Jlc3NMYWJlbCA9IHYuZW5kbGVzc01vZGVcbiAgICAgID8gYE1hcHBlZCAke3YucGxhY2VkQ291bnR9YFxuICAgICAgOiBgJHt2LnBsYWNlZENvdW50fS8ke3YudG90YWxDb3VudH1gO1xuXG4gICAgdGhpcy5odWRUb3AuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1sZWZ0XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtYmFkZ2UgaHVkLWNhdGVnb3J5XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtY2F0LW51bVwiPiR7di5lbmRsZXNzTW9kZSA/ICdcdTIyMUUnIDogYE1BUCAke3YubGV2ZWwubnVtYmVyfWB9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWNhdC1uYW1lXCI+JHt2LmxldmVsLmNlbnRlckxhYmVsfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtYmFkZ2UgaHVkLWxlbnNcIiBzdHlsZT1cImJvcmRlci1jb2xvcjoke3NjaGVtYS5hY2NlbnRDb2xvcn07IGNvbG9yOiR7c2NoZW1hLmFjY2VudENvbG9yfVwiPlxuICAgICAgICAgIDxzcGFuPiR7c2NoZW1hLmJhZGdlSWNvbn08L3NwYW4+XG4gICAgICAgICAgPHNwYW4+JHtzY2hlbWEuc2hvcnRMYWJlbH0gTGVuczwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtcmlnaHRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCIgdGl0bGU9XCJJdGVtcyBNYXBwZWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtbGFiZWxcIj5NQVA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LXZhbFwiPiR7cHJvZ3Jlc3NMYWJlbH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRcIiB0aXRsZT1cIlNjb3JlXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWxhYmVsXCI+U0NPUkU8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LXZhbFwiPiR7di5zY29yZX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXQgaHVkLXN0YXJzXCIgdGl0bGU9XCJTdGFyc1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC12YWxcIj5cdTI2MDUgJHt2LnN0YXJzfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tbXV0ZVwiIGNsYXNzPVwiaWNvbi1idG5cIiBhcmlhLWxhYmVsPVwiJHt2Lm11dGVkID8gJ1VubXV0ZSBhdWRpbycgOiAnTXV0ZSBhdWRpbyd9XCIgdGl0bGU9XCIke3YubXV0ZWQgPyAnVW5tdXRlJyA6ICdNdXRlJ31cIj5cbiAgICAgICAgICAke3YubXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5odWRUb3AucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNDbGFzaEJhbm5lcih2OiBVSVN0YXRlVmlldyk6IHZvaWQge1xuICAgIGlmICh2LnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF2LmNsYXNoQWN0aXZlKSB7XG4gICAgICB0aGlzLmNsYXNoQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNsYXNoQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHNjaGVtYSA9IFNDSEVNQVNbdi5hY3RpdmVTY2hlbWFdO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKHYuY2xhc2hUaW1lTGVmdCAvIE1hdGgubWF4KDEsIHYuY2xhc2hEdXJhdGlvbikpICogMTAwKSk7XG4gICAgdGhpcy5jbGFzaEJhbm5lci5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY2xhc2gtaW5uZXJcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjbGFzaC10YWdcIj5cdTI2QTEgU0NIRU1BLUNMQVNIIFx1MjAyMiAyXHUwMEQ3IFNUQVJTITwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjbGFzaC1ydWxlXCI+JHtzY2hlbWEuYmFkZ2VJY29ufSA8c3Ryb25nPiR7c2NoZW1hLmxhYmVsfTwvc3Ryb25nPjogJHtzY2hlbWEucnVsZVN1bW1hcnl9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImNsYXNoLXRpbWVyXCI+JHtNYXRoLmNlaWwodi5jbGFzaFRpbWVMZWZ0KX1zPC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2xhc2gtYmFyXCI+PGRpdiBjbGFzcz1cImNsYXNoLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7cGN0fSVcIj48L2Rpdj48L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVG9hc3QodjogVUlTdGF0ZVZpZXcpOiB2b2lkIHtcbiAgICBpZiAodi5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHYudHV0b3JpYWxIaW50VGV4dCkge1xuICAgICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NOYW1lID0gJ3RvYXN0LWJhbm5lciB0b2FzdC10dXRvcmlhbCc7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmlubmVySFRNTCA9IGA8c3Ryb25nPkdVSURFRCBTVEVQOjwvc3Ryb25nPiAke3YudHV0b3JpYWxIaW50VGV4dH1gO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodi5sYXN0RmVlZGJhY2tCYW5uZXIpIHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTmFtZSA9IGB0b2FzdC1iYW5uZXIgdG9hc3QtJHt2Lmxhc3RGZWVkYmFja0Jhbm5lci50b25lfWA7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7di5sYXN0RmVlZGJhY2tCYW5uZXIudGl0bGV9PC9zdHJvbmc+IFx1MjAxNCAke3YubGFzdEZlZWRiYWNrQmFubmVyLmJvZHl9YDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1RyYXkodjogVUlTdGF0ZVZpZXcpOiB2b2lkIHtcbiAgICBpZiAodi5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudHJheVBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnRyYXlQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IGNhblN3aXRjaFNjaGVtYSA9IHYubGV2ZWwuYXZhaWxhYmxlU2NoZW1hcy5sZW5ndGggPiAxO1xuICAgIGNvbnN0IHRvb2xzVW5sb2NrZWQgPSB2LnNhdmVEYXRhLnVubG9ja2VkVG9vbHM7XG4gICAgY29uc3Qgc2lnID0gW1xuICAgICAgdi5sZXZlbC5pZCxcbiAgICAgIHYuYWN0aXZlU2NoZW1hLFxuICAgICAgdi5yZW1haW5pbmdJdGVtcy5qb2luKCcsJyksXG4gICAgICB2LnNlbGVjdGVkSXRlbUlkID8/ICcnLFxuICAgICAgdi50dXRvcmlhbEhpZ2hsaWdodEl0ZW1JZCA/PyAnJyxcbiAgICAgIGNhblN3aXRjaFNjaGVtYSxcbiAgICAgIHRvb2xzVW5sb2NrZWQuZmllbGRHdWlkZSxcbiAgICAgIHRvb2xzVW5sb2NrZWQubWFwcGluZ0xvZyxcbiAgICAgIHYubWFwcGluZ0xvZy5sZW5ndGgsXG4gICAgXS5qb2luKCd8Jyk7XG5cbiAgICBpZiAoc2lnID09PSB0aGlzLmxhc3RUcmF5U2lnKSByZXR1cm47XG4gICAgdGhpcy5sYXN0VHJheVNpZyA9IHNpZztcblxuICAgIGNvbnN0IHNjaGVtYSA9IFNDSEVNQVNbdi5hY3RpdmVTY2hlbWFdO1xuICAgIGNvbnN0IHNlbGVjdGVkSXRlbSA9IHYuc2VsZWN0ZWRJdGVtSWQgPyBJVEVNU1t2LnNlbGVjdGVkSXRlbUlkXSA6IG51bGw7XG4gICAgY29uc3QgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICBjb25zdCBjYXJkc0h0bWwgPSB2LnJlbWFpbmluZ0l0ZW1zXG4gICAgICAubWFwKChpZCkgPT4ge1xuICAgICAgICBjb25zdCBpdGVtID0gSVRFTVNbaWRdO1xuICAgICAgICBpZiAoIWl0ZW0pIHJldHVybiAnJztcbiAgICAgICAgY29uc3QgaXNTZWwgPSB2LnNlbGVjdGVkSXRlbUlkID09PSBpZDtcbiAgICAgICAgY29uc3QgaXNUdXQgPSB2LnR1dG9yaWFsSGlnaGxpZ2h0SXRlbUlkID09PSBpZDtcbiAgICAgICAgY29uc3QgbG9ja2VkID0gdi50dXRvcmlhbEhpZ2hsaWdodEl0ZW1JZCAhPT0gbnVsbCAmJiAhaXNUdXQ7XG4gICAgICAgIGNvbnN0IGljb25VcmwgPSBnZXRJY29uRGF0YVVybChpdGVtLmljb24sIDcyKTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICBjbGFzcz1cInRyYXktY2FyZCAke2lzU2VsID8gJ3NlbGVjdGVkJyA6ICcnfSAke2lzVHV0ID8gJ3R1dC1wdWxzZScgOiAnJ30gJHtsb2NrZWQgPyAnbG9ja2VkJyA6ICcnfVwiXG4gICAgICAgICAgICBkYXRhLWl0ZW0taWQ9XCIke2lkfVwiXG4gICAgICAgICAgICAke2xvY2tlZCA/ICdkaXNhYmxlZCcgOiAnJ31cbiAgICAgICAgICAgIHR5cGU9XCJidXR0b25cIlxuICAgICAgICAgID5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiJHtpY29uVXJsfVwiIGFsdD1cIiR7aXRlbS5uYW1lfVwiIGNsYXNzPVwidHJheS1pY29uXCIgZHJhZ2dhYmxlPVwiZmFsc2VcIiAvPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0cmF5LW5hbWVcIj4ke2l0ZW0ubmFtZX08L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy50cmF5UGFuZWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRyYXktaGVhZGVyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0cmF5LXRpdGxlLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJheS10aXRsZVwiPlNwZWNpbWVuIFRyYXk8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0cmF5LXN1YlwiPiR7di5yZW1haW5pbmdJdGVtcy5sZW5ndGh9IGxlZnQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHJheS1ydWxlLXBpbGxcIiBzdHlsZT1cImJvcmRlci1sZWZ0LWNvbG9yOiR7c2NoZW1hLmFjY2VudENvbG9yfVwiPlxuICAgICAgICAgICR7c2NoZW1hLnJ1bGVTdW1tYXJ5fVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwidHJheS1ncmlkXCIgcm9sZT1cImxpc3RcIj5cbiAgICAgICAgJHtjYXJkc0h0bWwgfHwgYDxkaXYgY2xhc3M9XCJ0cmF5LWVtcHR5XCI+QWxsIHNwZWNpbWVucyBwbG90dGVkITwvZGl2PmB9XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHtcbiAgICAgICAgc2VsZWN0ZWRJdGVtXG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInRyYXktaGludC1ib3hcIj5cbiAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJoaW50LWhlYWRcIj48c3Ryb25nPiR7c2VsZWN0ZWRJdGVtLm5hbWV9Ojwvc3Ryb25nPiAke3NlbGVjdGVkSXRlbS5oaW50fTwvZGl2PlxuICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhpbnQtc3ViXCI+JHtpc1RvdWNoID8gJ0RyYWcgb250byBhIHJpbmcgb3IgdGFwIGEgcmluZyBvbiB0aGUgcmFkYXIhJyA6ICdEcmFnIHRvIGEgcmluZywgY2xpY2sgYSByaW5nLCBvciBwcmVzcyAxXHUyMDEzNCArIEVudGVyLid9PC9kaXY+XG4gICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgIDogJydcbiAgICAgIH1cblxuICAgICAgPGRpdiBjbGFzcz1cInRvb2xraXQtYmFyXCI+XG4gICAgICAgICR7XG4gICAgICAgICAgY2FuU3dpdGNoU2NoZW1hXG4gICAgICAgICAgICA/IGA8YnV0dG9uIGlkPVwidG9vbC1zY2hlbWFcIiBjbGFzcz1cInRvb2wtYnRuIHRvb2wtc2NoZW1hLWJ0blwiIHR5cGU9XCJidXR0b25cIiBzdHlsZT1cImJvcmRlci1jb2xvcjoke3NjaGVtYS5hY2NlbnRDb2xvcn1cIj5cbiAgICAgICAgICAgICAgICAgPHNwYW4+JHtzY2hlbWEuYmFkZ2VJY29ufTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgPHNwYW4+U3dpdGNoIExlbnM8L3NwYW4+XG4gICAgICAgICAgICAgICA8L2J1dHRvbj5gXG4gICAgICAgICAgICA6ICcnXG4gICAgICAgIH1cbiAgICAgICAgPGJ1dHRvbiBpZD1cInRvb2wtZ3VpZGVcIiBjbGFzcz1cInRvb2wtYnRuICR7IXRvb2xzVW5sb2NrZWQuZmllbGRHdWlkZSA/ICd0b29sLWRpbScgOiAnJ31cIiB0eXBlPVwiYnV0dG9uXCIgdGl0bGU9XCJQcm90b3R5cGUgRmllbGQgR3VpZGVcIj5cbiAgICAgICAgICA8c3Bhbj5cdUQ4M0RcdURDRDg8L3NwYW4+XG4gICAgICAgICAgPHNwYW4+R3VpZGU8L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGlkPVwidG9vbC1sb2dcIiBjbGFzcz1cInRvb2wtYnRuICR7IXRvb2xzVW5sb2NrZWQubWFwcGluZ0xvZyA/ICd0b29sLWRpbScgOiAnJ31cIiB0eXBlPVwiYnV0dG9uXCIgdGl0bGU9XCJBY2N1cmFjeSAmIE1hcHBpbmcgTG9nXCI+XG4gICAgICAgICAgPHNwYW4+XHVEODNEXHVEQ0NCPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPkxvZyAoJHt2Lm1hcHBpbmdMb2cubGVuZ3RofSk8L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGlkPVwidG9vbC1tYXBzXCIgY2xhc3M9XCJ0b29sLWJ0blwiIHR5cGU9XCJidXR0b25cIiB0aXRsZT1cIlNlbGVjdCBDYXRlZ29yeSBNYXBcIj5cbiAgICAgICAgICA8c3Bhbj5cdUQ4M0RcdURERkFcdUZFMEY8L3NwYW4+XG4gICAgICAgICAgPHNwYW4+TWFwczwvc3Bhbj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgLy8gQmluZCBjYXJkIHBvaW50ZXJkb3duIChzdXBwb3J0cyBib3RoIGRyYWcgYW5kIHRhcC10by1zZWxlY3QpXG4gICAgdGhpcy50cmF5UGFuZWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50cmF5LWNhcmQ6bm90KFtkaXNhYmxlZF0pJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBpdGVtSWQgPSBidG4uZGF0YXNldC5pdGVtSWQhO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0VHJheUl0ZW0oaXRlbUlkKTtcbiAgICAgICAgdGhpcy5jYi5vbkJlZ2luRHJhZ0Zyb21UcmF5KGl0ZW1JZCwgZS5jbGllbnRYLCBlLmNsaWVudFksIGUucG9pbnRlcklkLCBlLnBvaW50ZXJUeXBlKTtcbiAgICAgIH0pO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0VHJheUl0ZW0oaXRlbUlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy50cmF5UGFuZWwucXVlcnlTZWxlY3RvcignI3Rvb2wtc2NoZW1hJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZVNjaGVtYSgpKTtcbiAgICB0aGlzLnRyYXlQYW5lbC5xdWVyeVNlbGVjdG9yKCcjdG9vbC1ndWlkZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTW9kYWwoJ2ZpZWxkX2d1aWRlJykpO1xuICAgIHRoaXMudHJheVBhbmVsLnF1ZXJ5U2VsZWN0b3IoJyN0b29sLWxvZycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTW9kYWwoJ21hcHBpbmdfbG9nJykpO1xuICAgIHRoaXMudHJheVBhbmVsLnF1ZXJ5U2VsZWN0b3IoJyN0b29sLW1hcHMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3Blbk1vZGFsKCdsZXZlbHMnKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNNb2RhbHModjogVUlTdGF0ZVZpZXcpOiB2b2lkIHtcbiAgICBjb25zdCBtb2RlID1cbiAgICAgIHYuYWN0aXZlQ29uY2VwdCAhPT0gbnVsbFxuICAgICAgICA/IGBjb25jZXB0OiR7di5hY3RpdmVDb25jZXB0fWBcbiAgICAgICAgOiB2LnNjcmVlbiA9PT0gJ2xldmVsX2NvbXBsZXRlJ1xuICAgICAgICAgID8gYGNvbXBsZXRlOiR7di5sZXZlbC5pZH06JHt2LnNjb3JlfToke3YubGV2ZWxTdGFyc0Vhcm5lZH1gXG4gICAgICAgICAgOiB2Lm9wZW5Nb2RhbFxuICAgICAgICAgICAgPyBgdG9vbDoke3Yub3Blbk1vZGFsfToke3YubGV2ZWwuaWR9OiR7di5tYXBwaW5nTG9nLmxlbmd0aH1gXG4gICAgICAgICAgICA6ICcnO1xuXG4gICAgaWYgKCFtb2RlKSB7XG4gICAgICB0aGlzLm1vZGFsSG9zdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubGFzdE1vZGFsU2lnID0gJyc7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbEhvc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKG1vZGUgPT09IHRoaXMubGFzdE1vZGFsU2lnKSByZXR1cm47XG4gICAgdGhpcy5sYXN0TW9kYWxTaWcgPSBtb2RlO1xuXG4gICAgLy8gMS4gQ29uY2VwdCBFeHBsYW5hdGlvbiBEaWFsb2d1ZSAoYXV0by10cmlnZ2VyZWQgZWR1Y2F0aW9uYWwgcG9wdXApXG4gICAgaWYgKHYuYWN0aXZlQ29uY2VwdCkge1xuICAgICAgY29uc3QgYyA9IENPTkNFUFRTW3YuYWN0aXZlQ29uY2VwdF07XG4gICAgICB0aGlzLm1vZGFsSG9zdC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIG1vZGFsLWNvbmNlcHRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPiR7Yy5iYWRnZX08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Yy50aXRsZX08L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWRlZi1ib3hcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29uY2VwdC10ZXJtXCI+JHtjLnRlcm19PC9zcGFuPlxuICAgICAgICAgICAgPHA+JHtjLmRlZmluaXRpb259PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWV4YW1wbGVcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+RXhhbXBsZTo8L3N0cm9uZz4gJHtjLmV4YW1wbGV9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtcmVhbHdvcmxkXCI+XG4gICAgICAgICAgICA8c3Ryb25nPlJlYWwtV29ybGQgQ29ubmVjdGlvbjo8L3N0cm9uZz4gJHtjLnJlYWxXb3JsZENvbm5lY3Rpb259XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tY29uY2VwdC1va1wiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj4ke2MuYnV0dG9uTGFiZWx9PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMubW9kYWxIb3N0LnF1ZXJ5U2VsZWN0b3IoJyNidG4tY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vbkRpc21pc3NDb25jZXB0KCk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAyLiBMZXZlbCBDb21wbGV0ZSBDZWxlYnJhdGlvbiBNb2RhbFxuICAgIGlmICh2LnNjcmVlbiA9PT0gJ2xldmVsX2NvbXBsZXRlJykge1xuICAgICAgY29uc3QgaXNGaW5hbFN0b3J5ID0gdi5sZXZlbEluZGV4ID49IExFVkVMUy5sZW5ndGggLSAxO1xuICAgICAgY29uc3Qgc3Rhckljb25zID0gWzEsIDIsIDNdXG4gICAgICAgIC5tYXAoKG4pID0+IGA8c3BhbiBjbGFzcz1cImJpZy1zdGFyICR7biA8PSB2LmxldmVsU3RhcnNFYXJuZWQgPyAnbGl0JyA6ICcnfVwiPlx1MjYwNTwvc3Bhbj5gKVxuICAgICAgICAuam9pbignJyk7XG4gICAgICB0aGlzLm1vZGFsSG9zdC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIG1vZGFsLWNvbXBsZXRlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj4ke2lzRmluYWxTdG9yeSA/ICdBTEwgNSBNQVBTIE1BU1RFUkVEIScgOiAnUkFEQVIgTUFQIENPTVBMRVRFISd9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3YubGV2ZWwudGl0bGV9PC9oMj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3Rhci1yb3dcIj4ke3N0YXJJY29uc308L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tcGxldGUtc3RhdHNcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjc3RhdFwiPjxzcGFuPkFjY3VyYWN5PC9zcGFuPjxzdHJvbmc+JHt2LmxldmVsQWNjdXJhY3lQY3R9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNzdGF0XCI+PHNwYW4+VG90YWwgU2NvcmU8L3NwYW4+PHN0cm9uZz4ke3Yuc2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3N0YXRcIj48c3Bhbj5TdGFyczwvc3Bhbj48c3Ryb25nPlx1MjYwNSAke3Yuc3RhcnN9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJjb21wbGV0ZS1ub3RlXCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBpc0ZpbmFsU3RvcnlcbiAgICAgICAgICAgICAgICA/ICdDb25ncmF0dWxhdGlvbnMsIE1hc3RlciBTZW1hbnRpY3MgQ2FydG9ncmFwaGVyISBUcnkgdGhlIEVuZGxlc3MgU2NoZW1hLUNsYXNoIExhYiBvciByZXZpZXcgeW91ciBNYXBwaW5nIExvZy4nXG4gICAgICAgICAgICAgICAgOiAnR3JlYXQgY2FydG9ncmFwaHkhIFJlYWR5IHRvIGV4cGxvcmUgdGhlIG5leHQgZnV6enkgY2F0ZWdvcnk/J1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgIWlzRmluYWxTdG9yeVxuICAgICAgICAgICAgICAgID8gYDxidXR0b24gaWQ9XCJidG4tbmV4dC1sZXZlbFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5OZXh0IE1hcCBcdTIxOTI8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiBgPGJ1dHRvbiBpZD1cImJ0bi1lbmRsZXNzXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiPlx1MjZBMSBFbmRsZXNzIFNjaGVtYS1DbGFzaCBMYWI8L2J1dHRvbj5gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXJlcGxheS1sZXZlbFwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiPlJlcGxheSBNYXA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tdmlldy1sb2dcIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIj5cdUQ4M0RcdURDQ0IgTWFwcGluZyBMb2c8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvcignI2J0bi1uZXh0LWxldmVsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk5leHRMZXZlbCgpKTtcbiAgICAgIHRoaXMubW9kYWxIb3N0LnF1ZXJ5U2VsZWN0b3IoJyNidG4tZW5kbGVzcycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydEVuZGxlc3NDbGFzaCgpKTtcbiAgICAgIHRoaXMubW9kYWxIb3N0LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmVwbGF5LWxldmVsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlcGxheUxldmVsKCkpO1xuICAgICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvcignI2J0bi12aWV3LWxvZycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTW9kYWwoJ21hcHBpbmdfbG9nJykpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDMuIFByb3RvdHlwZSBGaWVsZCBHdWlkZSBNb2RhbFxuICAgIGlmICh2Lm9wZW5Nb2RhbCA9PT0gJ2ZpZWxkX2d1aWRlJykge1xuICAgICAgY29uc3QgcmluZ1Jvd3MgPSAoWzEsIDIsIDMsIDRdIGFzIFJpbmdJbmRleFtdKVxuICAgICAgICAubWFwKChyKSA9PiB7XG4gICAgICAgICAgY29uc3QgaW5mbyA9IFJJTkdfSU5GT1tyXTtcbiAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLXJpbmctcm93XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmluZy1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtpbmZvLnN0cm9rZX1cIj5SJHtyfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPGRpdj48c3Ryb25nPiR7aW5mby5uYW1lfTo8L3N0cm9uZz4gJHtpbmZvLmRlc2N9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG5cbiAgICAgIGNvbnN0IGdsb3NzYXJ5Um93cyA9IEdMT1NTQVJZX1RFUk1TLm1hcChcbiAgICAgICAgKGcpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgICAgPHN0cm9uZz4ke2cudGVybX08L3N0cm9uZz4gXHUyMDE0ICR7Zy5wbGFpbn1cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1leFwiPjxlbT5lLmcuICR7Zy5leGFtcGxlfTwvZW0+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGBcbiAgICAgICkuam9pbignJyk7XG5cbiAgICAgIGNvbnN0IHNwZWNpbWVuUm93cyA9IHYubGV2ZWwuaXRlbXNcbiAgICAgICAgLm1hcCgoaWQpID0+IHtcbiAgICAgICAgICBjb25zdCBpdGVtID0gSVRFTVNbaWRdO1xuICAgICAgICAgIGlmICghaXRlbSkgcmV0dXJuICcnO1xuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3BlY2ltZW4tY2FyZFwiPlxuICAgICAgICAgICAgICA8aW1nIHNyYz1cIiR7Z2V0SWNvbkRhdGFVcmwoaXRlbS5pY29uLCA1Nil9XCIgYWx0PVwiJHtpdGVtLm5hbWV9XCIgLz5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7aXRlbS5uYW1lfTwvc3Ryb25nPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmFpdC1jaGlwc1wiPiR7aXRlbS50cmFpdHMubWFwKCh0KSA9PiBgPHNwYW4+JHt0fTwvc3Bhbj5gKS5qb2luKCcnKX08L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG5cbiAgICAgIHRoaXMubW9kYWxIb3N0LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgbW9kYWwtd2lkZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkLXJvd1wiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5DQVJUT0dSQVBIRVInUyBSRUZFUkVOQ0U8L2Rpdj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5cdUQ4M0RcdURDRDggUHJvdG90eXBlIEZpZWxkIEd1aWRlPC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1jbG9zZS1tb2RhbFwiIGNsYXNzPVwiYnRuLWNsb3NlXCIgYXJpYS1sYWJlbD1cIkNsb3NlXCI+XHUyNzE1PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXNjcm9sbFwiPlxuICAgICAgICAgICAgPGgzIGNsYXNzPVwic2VjdGlvbi1oZWFkaW5nXCI+UmFkYXIgUmluZ3M8L2gzPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLXJpbmdzXCI+JHtyaW5nUm93c308L2Rpdj5cbiAgICAgICAgICAgIDxoMyBjbGFzcz1cInNlY3Rpb24taGVhZGluZ1wiPktleSBWb2NhYnVsYXJ5PC9oMz5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1saXN0XCI+JHtnbG9zc2FyeVJvd3N9PC9kaXY+XG4gICAgICAgICAgICA8aDMgY2xhc3M9XCJzZWN0aW9uLWhlYWRpbmdcIj5DdXJyZW50IE1hcCBTcGVjaW1lbnMgKCR7di5sZXZlbC5jZW50ZXJMYWJlbH0pPC9oMz5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzcGVjaW1lbi1ncmlkXCI+JHtzcGVjaW1lblJvd3N9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMubW9kYWxIb3N0LnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtbW9kYWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3Blbk1vZGFsKG51bGwpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyA0LiBBY2N1cmFjeSAmIE1hcHBpbmcgTG9nIE1vZGFsXG4gICAgaWYgKHYub3Blbk1vZGFsID09PSAnbWFwcGluZ19sb2cnKSB7XG4gICAgICBjb25zdCB0b3RhbCA9IHYubWFwcGluZ0xvZy5sZW5ndGg7XG4gICAgICBjb25zdCBidWxsc2V5ZXMgPSB2Lm1hcHBpbmdMb2cuZmlsdGVyKChlKSA9PiBlLnRpZXIgPT09ICdidWxsc2V5ZScpLmxlbmd0aDtcbiAgICAgIGNvbnN0IGNsb3NlID0gdi5tYXBwaW5nTG9nLmZpbHRlcigoZSkgPT4gZS50aWVyID09PSAnY2xvc2UnKS5sZW5ndGg7XG4gICAgICBjb25zdCBhY2MgPSB0b3RhbCA+IDAgPyBNYXRoLnJvdW5kKCgoYnVsbHNleWVzICsgY2xvc2UgKiAwLjY1KSAvIHRvdGFsKSAqIDEwMCkgOiAxMDA7XG5cbiAgICAgIGNvbnN0IGVudHJpZXNIdG1sID1cbiAgICAgICAgdG90YWwgPT09IDBcbiAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiZW1wdHktbG9nXCI+Tm8gc3BlY2ltZW5zIG1hcHBlZCB5ZXRcdTIwMTRkcmFnIGFuIGl0ZW0gb250byB0aGUgcmFkYXIgdG8gcmVjb3JkIHlvdXIgZmlyc3QgZW50cnkhPC9kaXY+YFxuICAgICAgICAgIDogWy4uLnYubWFwcGluZ0xvZ11cbiAgICAgICAgICAgICAgLnJldmVyc2UoKVxuICAgICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAgIChlKSA9PiBgXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctZW50cnkgbG9nLSR7ZS50aWVyfVwiPlxuICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiJHtnZXRJY29uRGF0YVVybChlLml0ZW1JY29uLCA0OCl9XCIgYWx0PVwiJHtlLml0ZW1OYW1lfVwiIC8+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1ib2R5XCI+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibG9nLXRvcFwiPlxuICAgICAgICAgICAgICAgICAgICA8c3Ryb25nPiR7ZS5pdGVtTmFtZX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctbGVuc1wiPiR7ZS5zY2hlbWFMYWJlbH08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibG9nLXB0c1wiPiske2UucG9pbnRzfSR7ZS5jbGFzaEJvbnVzID8gJyBcdTI2QTEyXHUwMEQ3JyA6ICcnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1tZXRhXCI+UGxhY2VkOiBSaW5nICR7ZS5wbGFjZWRSaW5nfSBcdTIwMjIgVGFyZ2V0OiBSaW5nICR7ZS50YXJnZXRSaW5nfSAoJHtSSU5HX0lORk9bZS50YXJnZXRSaW5nXS5zaG9ydE5hbWV9KTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1leHBcIj4ke2UuZXhwbGFuYXRpb259PC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgdGhpcy5tb2RhbEhvc3QuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBtb2RhbC13aWRlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWQtcm93XCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPkFDQ1VSQUNZICZhbXA7IEVWSURFTkNFIExPRzwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1RDgzRFx1RENDQiBDYXJ0b2dyYXBoZXIncyBNYXBwaW5nIExvZzwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tY2xvc2UtbW9kYWxcIiBjbGFzcz1cImJ0bi1jbG9zZVwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctc3VtbWFyeVwiPlxuICAgICAgICAgICAgPGRpdj48c3Bhbj5QbG90dGVkPC9zcGFuPjxzdHJvbmc+JHt0b3RhbH08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgIDxkaXY+PHNwYW4+QnVsbHNleWVzPC9zcGFuPjxzdHJvbmc+XHUyNjA1ICR7YnVsbHNleWVzfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgICAgPGRpdj48c3Bhbj5BY2N1cmFjeTwvc3Bhbj48c3Ryb25nPiR7YWNjfSU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtc2Nyb2xsXCI+JHtlbnRyaWVzSHRtbH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvcignI2J0bi1jbG9zZS1tb2RhbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTW9kYWwobnVsbCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDUuIENhdGVnb3J5IE1hcCBTZWxlY3RvciBNb2RhbFxuICAgIGlmICh2Lm9wZW5Nb2RhbCA9PT0gJ2xldmVscycpIHtcbiAgICAgIGNvbnN0IGxldmVsQ2FyZHMgPSBMRVZFTFMubWFwKChsdmwsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCB1bmxvY2tlZCA9IGlkeCA8PSB2LnNhdmVEYXRhLnVubG9ja2VkTGV2ZWxJbmRleDtcbiAgICAgICAgY29uc3QgYmVzdFN0YXJzID0gdi5zYXZlRGF0YS5sZXZlbEJlc3RTdGFyc1tsdmwuaWRdID8/IDA7XG4gICAgICAgIGNvbnN0IGlzQ3VycmVudCA9IGlkeCA9PT0gdi5sZXZlbEluZGV4ICYmICF2LmVuZGxlc3NNb2RlO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJsZXZlbC1zZWxlY3QtY2FyZCAke2lzQ3VycmVudCA/ICdjdXJyZW50JyA6ICcnfSAkeyF1bmxvY2tlZCA/ICdsb2NrZWQnIDogJyd9XCIgZGF0YS1sdmw9XCIke2lkeH1cIiAkeyF1bmxvY2tlZCA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibHZsLW51bVwiPk1BUCAke2x2bC5udW1iZXJ9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibHZsLW5hbWVcIj4ke2x2bC5jZW50ZXJMYWJlbH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsdmwtc3RhcnNcIj4ke3VubG9ja2VkID8gJ1x1MjYwNScucmVwZWF0KGJlc3RTdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIGJlc3RTdGFycykgOiAnXHVEODNEXHVERDEyIExvY2tlZCd9PC9kaXY+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KS5qb2luKCcnKTtcblxuICAgICAgdGhpcy5tb2RhbEhvc3QuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBtb2RhbC13aWRlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWQtcm93XCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPkVYUEVESVRJT04gQVRMQVM8L2Rpdj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5cdUQ4M0RcdURERkFcdUZFMEYgQ2hvb3NlIGEgQ2F0ZWdvcnkgTWFwPC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1jbG9zZS1tb2RhbFwiIGNsYXNzPVwiYnRuLWNsb3NlXCIgYXJpYS1sYWJlbD1cIkNsb3NlXCI+XHUyNzE1PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxldmVsLWdyaWRcIj4ke2xldmVsQ2FyZHN9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tZW5kbGVzcy1tb2RlXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiPlx1MjZBMSBFbmRsZXNzIFNjaGVtYS1DbGFzaCBMYWI8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvcignI2J0bi1jbG9zZS1tb2RhbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTW9kYWwobnVsbCkpO1xuICAgICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5sZXZlbC1zZWxlY3QtY2FyZDpub3QoW2Rpc2FibGVkXSknKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihidG4uZGF0YXNldC5sdmwpO1xuICAgICAgICAgIHRoaXMuY2Iub25KdW1wVG9MZXZlbChpZHgpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvcignI2J0bi1lbmRsZXNzLW1vZGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25TdGFydEVuZGxlc3NDbGFzaCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgSVRFTVMsIExFVkVMUywgUklOR19JTkZPLCBTQ0hFTUFTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IGdldFJpbmdBdFBvaW50LCBnZXRSaW5nTWlkUmFkaXVzTm9ybSwgUmFkYXJSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHtcbiAgQWNjdXJhY3lUaWVyLFxuICBDb25jZXB0SWQsXG4gIEZsb2F0aW5nRmVlZGJhY2ssXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVIYW5kbGVTdGF0ZSxcbiAgTGV2ZWxEZWYsXG4gIE1hcHBpbmdMb2dFbnRyeSxcbiAgUGxhY2VkSXRlbSxcbiAgUmFkYXJSaXBwbGUsXG4gIFJpbmdJbmRleCxcbiAgU2F2ZURhdGEsXG4gIFNjaGVtYUlkLFxuICBTY3JlZW5Nb2RlLFxuICBTdGFyUGFydGljbGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2Z1enp5X3JhZGFyX3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZExldmVsSW5kZXg6IDAsXG4gIGhpZ2hTY29yZTogMCxcbiAgdG90YWxTdGFyczogMCxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdW5sb2NrZWRUb29sczoge1xuICAgIGZpZWxkR3VpZGU6IGZhbHNlLFxuICAgIG1hcHBpbmdMb2c6IGZhbHNlLFxuICAgIHNjaGVtYVN3aXRjaGVyOiBmYWxzZSxcbiAgfSxcbiAgY29tcGxldGVkTGV2ZWxzOiBbXSxcbiAgbGV2ZWxCZXN0U3RhcnM6IHt9LFxufTtcblxuY29uc3QgRU5ETEVTU19MRVZFTF9URU1QTEFURTogTGV2ZWxEZWYgPSB7XG4gIGlkOiAnZW5kbGVzc19jbGFzaCcsXG4gIG51bWJlcjogNixcbiAgdGl0bGU6ICdFbmRsZXNzIFNjaGVtYS1DbGFzaCBMYWInLFxuICBjYXRlZ29yeUxhYmVsOiAnQ2F0ZWdvcnk6IEZSVUlUJyxcbiAgY2VudGVyTGFiZWw6ICdGUlVJVCcsXG4gIHN1YnRpdGxlOiAnU2NoZW1hcyBzd2FwIHJhcGlkbHkhIFdhdGNoIHRoZSBnbG93aW5nIGxlbnMgYmFubmVyIGFuZCBwbG90IGZhc3QgZm9yIDJcdTAwRDcgc3RhcnMuJyxcbiAgZGVmYXVsdFNjaGVtYTogJ2JvdGFuaWNhbCcsXG4gIGF2YWlsYWJsZVNjaGVtYXM6IFsnYm90YW5pY2FsJywgJ2N1bGluYXJ5J10sXG4gIGl0ZW1zOiBbJ3RvbWF0bycsICdjdWN1bWJlcicsICdzdHJhd2JlcnJ5JywgJ2F2b2NhZG8nLCAnYXBwbGUnLCAnYmFuYW5hJywgJ3BlYW51dCddLFxuICBlbmFibGVTY2hlbWFDbGFzaDogdHJ1ZSxcbiAgY2xhc2hTY2hlbWFzOiBbJ2JvdGFuaWNhbCcsICdjdWxpbmFyeSddLFxufTtcblxuZnVuY3Rpb24gaHlkcmF0ZVNhdmUocmF3OiB1bmtub3duKTogU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBjb25zdCByID0gcmF3IGFzIFBhcnRpYWw8U2F2ZURhdGE+O1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgdW5sb2NrZWRMZXZlbEluZGV4OlxuICAgICAgTnVtYmVyLmlzRmluaXRlKHIudW5sb2NrZWRMZXZlbEluZGV4KSAmJiAoci51bmxvY2tlZExldmVsSW5kZXggYXMgbnVtYmVyKSA+PSAwXG4gICAgICAgID8gTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIE1hdGguZmxvb3Ioci51bmxvY2tlZExldmVsSW5kZXggYXMgbnVtYmVyKSlcbiAgICAgICAgOiAwLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHIuaGlnaFNjb3JlKSAmJiAoci5oaWdoU2NvcmUgYXMgbnVtYmVyKSA+PSAwID8gTWF0aC5mbG9vcihyLmhpZ2hTY29yZSBhcyBudW1iZXIpIDogMCxcbiAgICB0b3RhbFN0YXJzOiBOdW1iZXIuaXNGaW5pdGUoci50b3RhbFN0YXJzKSAmJiAoci50b3RhbFN0YXJzIGFzIG51bWJlcikgPj0gMCA/IE1hdGguZmxvb3Ioci50b3RhbFN0YXJzIGFzIG51bWJlcikgOiAwLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyLnNlZW5Db25jZXB0cykgPyBbLi4uci5zZWVuQ29uY2VwdHNdIDogW10sXG4gICAgdW5sb2NrZWRUb29sczoge1xuICAgICAgZmllbGRHdWlkZTogQm9vbGVhbihyLnVubG9ja2VkVG9vbHM/LmZpZWxkR3VpZGUpLFxuICAgICAgbWFwcGluZ0xvZzogQm9vbGVhbihyLnVubG9ja2VkVG9vbHM/Lm1hcHBpbmdMb2cpLFxuICAgICAgc2NoZW1hU3dpdGNoZXI6IEJvb2xlYW4oci51bmxvY2tlZFRvb2xzPy5zY2hlbWFTd2l0Y2hlciksXG4gICAgfSxcbiAgICBjb21wbGV0ZWRMZXZlbHM6IEFycmF5LmlzQXJyYXkoci5jb21wbGV0ZWRMZXZlbHMpID8gWy4uLnIuY29tcGxldGVkTGV2ZWxzXSA6IFtdLFxuICAgIGxldmVsQmVzdFN0YXJzOlxuICAgICAgci5sZXZlbEJlc3RTdGFycyAmJiB0eXBlb2Ygci5sZXZlbEJlc3RTdGFycyA9PT0gJ29iamVjdCcgPyB7IC4uLnIubGV2ZWxCZXN0U3RhcnMgfSA6IHt9LFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgRnV6enlSYWRhckdhbWUge1xuICBwcml2YXRlIHJlbmRlcmVyOiBSYWRhclJlbmRlcmVyO1xuICBwcml2YXRlIHVpOiBHYW1lVUk7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBhdWRpb0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuXG4gIC8vIEN1cnJlbnQgbGV2ZWwgc3RhdGVcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBlbmRsZXNzTW9kZSA9IGZhbHNlO1xuICBwcml2YXRlIGN1cnJlbnRMZXZlbDogTGV2ZWxEZWYgPSBMRVZFTFNbMF07XG4gIHByaXZhdGUgYWN0aXZlU2NoZW1hOiBTY2hlbWFJZCA9IExFVkVMU1swXS5kZWZhdWx0U2NoZW1hO1xuICBwcml2YXRlIHJlbWFpbmluZ0l0ZW1zOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHBsYWNlZEl0ZW1zOiBQbGFjZWRJdGVtW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZEl0ZW1JZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaW5zcGVjdGVkSXRlbUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAvLyBUdXRvcmlhbCBzdGF0ZSAoTGV2ZWwgMTogMD1Sb2JpbiwgMT1QZW5ndWluLCAyPUJhdCwgMz1kb25lKVxuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDM7XG5cbiAgLy8gU2NvcmUgJiBzdGF0c1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdGFycyA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBsZXZlbFN0YXJzRWFybmVkID0gMDtcbiAgcHJpdmF0ZSBsZXZlbEFjY3VyYWN5UGN0ID0gMTAwO1xuICBwcml2YXRlIG1hcHBpbmdMb2c6IE1hcHBpbmdMb2dFbnRyeVtdID0gW107XG4gIHByaXZhdGUgbmV4dExvZ0lkID0gMTtcblxuICAvLyBTY2hlbWEtQ2xhc2ggRXZlbnQgc3RhdGVcbiAgcHJpdmF0ZSBjbGFzaEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGNsYXNoVGltZUxlZnQgPSAwO1xuICBwcml2YXRlIGNsYXNoRHVyYXRpb24gPSAxNDtcbiAgcHJpdmF0ZSBjbGFzaENvb2xkb3duID0gOTtcbiAgcHJpdmF0ZSBjbGFzaENvdW50VGhpc0xldmVsID0gMDtcblxuICAvLyBNb2RhbHMgJiBmZWVkYmFja1xuICBwcml2YXRlIGFjdGl2ZUNvbmNlcHQ6IENvbmNlcHRJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG9wZW5Nb2RhbDogJ2ZpZWxkX2d1aWRlJyB8ICdtYXBwaW5nX2xvZycgfCAnbGV2ZWxzJyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RGZWVkYmFja0Jhbm5lcjogeyB0aXRsZTogc3RyaW5nOyBib2R5OiBzdHJpbmc7IHRvbmU6ICdidWxsc2V5ZScgfCAnY2xvc2UnIHwgJ2ZhcicgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZlZWRiYWNrQmFubmVyVGltZXIgPSAwO1xuXG4gIC8vIERyYWcgLyBQb2ludGVyIHN0YXRlXG4gIHByaXZhdGUgZHJhZ2dpbmdJdGVtSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdQb2ludGVySWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdTdGFydFggPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFkgPSAwO1xuICBwcml2YXRlIGRyYWdYID0gMDtcbiAgcHJpdmF0ZSBkcmFnWSA9IDA7XG4gIHByaXZhdGUgZHJhZ1BvaW50ZXJUeXBlID0gJ21vdXNlJztcbiAgcHJpdmF0ZSBob3ZlcmVkUmluZzogUmluZ0luZGV4IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUga2V5Ym9hcmRSaW5nOiBSaW5nSW5kZXggPSAxO1xuXG4gIC8vIFZpc3VhbCBlZmZlY3RzXG4gIHByaXZhdGUgcGFydGljbGVzOiBTdGFyUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGZlZWRiYWNrczogRmxvYXRpbmdGZWVkYmFja1tdID0gW107XG4gIHByaXZhdGUgcmlwcGxlczogUmFkYXJSaXBwbGVbXSA9IFtdO1xuXG4gIC8vIEdhbWVwYWQgZWRnZSBkZXRlY3Rpb25cbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIHVpUm9vdDogSFRNTEVsZW1lbnQpIHtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFJhZGFyUmVuZGVyZXIoY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdmdXp6eV9yYWRhcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuXG4gICAgdGhpcy51aSA9IG5ldyBHYW1lVUkodWlSb290LCB7XG4gICAgICBvblN0YXJ0R2FtZTogKHJlc3VtZVNhdmVkKSA9PiB0aGlzLmhhbmRsZVN0YXJ0R2FtZShyZXN1bWVTYXZlZCksXG4gICAgICBvbkRpc21pc3NDb25jZXB0OiAoKSA9PiB0aGlzLmRpc21pc3NNb2RhbCgpLFxuICAgICAgb25TZWxlY3RUcmF5SXRlbTogKGlkKSA9PiB0aGlzLnNlbGVjdFRyYXlJdGVtKGlkKSxcbiAgICAgIG9uQmVnaW5EcmFnRnJvbVRyYXk6IChpZCwgY3gsIGN5LCBwaWQsIHBUeXBlKSA9PiB0aGlzLmJlZ2luRHJhZyhpZCwgY3gsIGN5LCBwaWQsIHBUeXBlKSxcbiAgICAgIG9uVG9nZ2xlU2NoZW1hOiAoKSA9PiB0aGlzLnRvZ2dsZVNjaGVtYSgpLFxuICAgICAgb25PcGVuTW9kYWw6IChtb2RhbCkgPT4gdGhpcy5vcGVuVG9vbE1vZGFsKG1vZGFsKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgICBvbk5leHRMZXZlbDogKCkgPT4gdGhpcy5sb2FkTGV2ZWwoTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIHRoaXMubGV2ZWxJbmRleCArIDEpLCBmYWxzZSksXG4gICAgICBvblJlcGxheUxldmVsOiAoKSA9PiB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXgsIHRoaXMuZW5kbGVzc01vZGUpLFxuICAgICAgb25KdW1wVG9MZXZlbDogKGlkeCkgPT4ge1xuICAgICAgICB0aGlzLm9wZW5Nb2RhbCA9IG51bGw7XG4gICAgICAgIHRoaXMubG9hZExldmVsKGlkeCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIG9uU3RhcnRFbmRsZXNzQ2xhc2g6ICgpID0+IHtcbiAgICAgICAgdGhpcy5vcGVuTW9kYWwgPSBudWxsO1xuICAgICAgICB0aGlzLmxvYWRMZXZlbChMRVZFTFMubGVuZ3RoIC0gMSwgdHJ1ZSk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKGNhbnZhcyk7XG4gICAgdGhpcy5pbml0UGxhdGZvcm1BbmRBdWRpbygpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaW5pdFBsYXRmb3JtQW5kQXVkaW8oKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTx1bmtub3duPihTQVZFX0tFWSwgbnVsbCk7XG4gICAgICB0aGlzLnNhdmVEYXRhID0gaHlkcmF0ZVNhdmUobG9hZGVkKTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayB0byBkZWZhdWx0IHNhdmVcbiAgICB9XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgfSk7XG5cbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9sYWIubXAzJyxcbiAgICAgICAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgICAgICAgZHJvcDogJ2Fzc2V0cy9hdWRpby9zZnhfZHJvcC53YXYnLFxuICAgICAgICBidWxsc2V5ZTogJ2Fzc2V0cy9hdWRpby9zZnhfYnVsbHNleWUud2F2JyxcbiAgICAgICAgZ29vZDogJ2Fzc2V0cy9hdWRpby9zZnhfZ29vZC53YXYnLFxuICAgICAgICBtaXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9taXNzLndhdicsXG4gICAgICAgIHNjaGVtYTogJ2Fzc2V0cy9hdWRpby9zZnhfc2NoZW1hLndhdicsXG4gICAgICAgIGNsYXNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGFzaC53YXYnLFxuICAgICAgICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcGxldGUud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYXVkaW9Mb2FkZWQgPSB0cnVlO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndGl0bGUnICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy50cnlTdGFydEJnbSgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gQXVkaW8gZmFpbHVyZSBzaG91bGRuJ3QgYmxvY2sgZ2FtZXBsYXlcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVubG9ja0F1ZGlvT25HZXN0dXJlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy50cnlTdGFydEJnbSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cnlTdGFydEJnbSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYXVkaW9Mb2FkZWQgfHwgdGhpcy5iZ21TdGFydGVkIHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYXVkaW8uY29udGV4dCAmJiB0aGlzLmF1ZGlvLmNvbnRleHQuc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA1MDAgfSk7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheVNmeChrZXk6IHN0cmluZywgaml0dGVyID0gMC4wNCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hdWRpb0xvYWRlZCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHsgaml0dGVyIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIXRoaXMuYXVkaW8uaXNNdXRlZCgpICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudHJ5U3RhcnRCZ20oKTtcbiAgICB9XG4gICAgdGhpcy5wbGF5U2Z4KCdjbGljaycsIDApO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4udGhpcy5zYXZlRGF0YSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgdG90YWxTdGFyczogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS50b3RhbFN0YXJzLCB0aGlzLnN0YXJzKSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0U2F2ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNhdmVEYXRhID0gdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmVEYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cyhjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXApO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5oYW5kbGVQb2ludGVyVXApO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duKTtcblxuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHQgfHwgdGhpcy5vcGVuTW9kYWwpIHJldHVybjtcbiAgICAgIGNvbnN0IHJlY3QgPSBjYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCB4ID0gZS5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgICAgY29uc3QgeSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuXG4gICAgICAvLyBDaGVjayBpZiB0YXBwaW5nIGEgcGxhY2VkIGl0ZW0gdG8gaW5zcGVjdCBpdHMgZXhwbGFuYXRpb25cbiAgICAgIGNvbnN0IGhpdFBsYWNlZCA9IHRoaXMuZmluZFBsYWNlZEl0ZW1BdCh4LCB5KTtcbiAgICAgIGlmIChoaXRQbGFjZWQgJiYgIXRoaXMuc2VsZWN0ZWRJdGVtSWQpIHtcbiAgICAgICAgdGhpcy5pbnNwZWN0ZWRJdGVtSWQgPSBoaXRQbGFjZWQuaXRlbUlkO1xuICAgICAgICBjb25zdCBpdGVtID0gSVRFTVNbaGl0UGxhY2VkLml0ZW1JZF07XG4gICAgICAgIGNvbnN0IGV4cCA9IGl0ZW0/LmV4cGxhbmF0aW9uc1toaXRQbGFjZWQuc2NoZW1hVXNlZF0gPz8gaXRlbT8uaGludCA/PyAnJztcbiAgICAgICAgdGhpcy5sYXN0RmVlZGJhY2tCYW5uZXIgPSB7XG4gICAgICAgICAgdGl0bGU6IGAke2l0ZW0/Lm5hbWUgPz8gJyd9IChSaW5nICR7aGl0UGxhY2VkLnJpbmd9KWAsXG4gICAgICAgICAgYm9keTogZXhwLFxuICAgICAgICAgIHRvbmU6IGhpdFBsYWNlZC50aWVyLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmZlZWRiYWNrQmFubmVyVGltZXIgPSA2LjU7XG4gICAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snLCAwLjAyKTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBhbiBpdGVtIGlzIHNlbGVjdGVkIGluIHRoZSB0cmF5LCB0YXBwaW5nIGEgcmluZyBwbGFjZXMgaXQgZGlyZWN0bHkhXG4gICAgICBjb25zdCByaW5nID0gZ2V0UmluZ0F0UG9pbnQodGhpcy5yZW5kZXJlci5nZW9tLCB4LCB5KTtcbiAgICAgIGlmIChyaW5nICYmIHRoaXMuc2VsZWN0ZWRJdGVtSWQpIHtcbiAgICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHkgLSB0aGlzLnJlbmRlcmVyLmdlb20uY3ksIHggLSB0aGlzLnJlbmRlcmVyLmdlb20uY3gpO1xuICAgICAgICB0aGlzLnBsYWNlSXRlbU9uUmluZyh0aGlzLnNlbGVjdGVkSXRlbUlkLCByaW5nLCBhbmdsZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5kcmFnZ2luZ0l0ZW1JZCkgcmV0dXJuO1xuICAgICAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICB0aGlzLmhvdmVyZWRSaW5nID0gZ2V0UmluZ0F0UG9pbnQodGhpcy5yZW5kZXJlci5nZW9tLCB4LCB5KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplID0gKCk6IHZvaWQgPT4ge1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBiZWdpbkRyYWcoXG4gICAgaXRlbUlkOiBzdHJpbmcsXG4gICAgY2xpZW50WDogbnVtYmVyLFxuICAgIGNsaWVudFk6IG51bWJlcixcbiAgICBwb2ludGVySWQ6IG51bWJlcixcbiAgICBwb2ludGVyVHlwZTogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHQgfHwgdGhpcy5vcGVuTW9kYWwpIHJldHVybjtcbiAgICBpZiAoIXRoaXMucmVtYWluaW5nSXRlbXMuaW5jbHVkZXMoaXRlbUlkKSkgcmV0dXJuO1xuICAgIGNvbnN0IHR1dEhpZ2hsaWdodCA9IHRoaXMuZ2V0VHV0b3JpYWxIaWdobGlnaHRJdGVtSWQoKTtcbiAgICBpZiAodHV0SGlnaGxpZ2h0ICYmIHR1dEhpZ2hsaWdodCAhPT0gaXRlbUlkKSByZXR1cm47XG5cbiAgICB0aGlzLmRyYWdnaW5nSXRlbUlkID0gaXRlbUlkO1xuICAgIHRoaXMuZHJhZ1BvaW50ZXJJZCA9IHBvaW50ZXJJZDtcbiAgICB0aGlzLmRyYWdQb2ludGVyVHlwZSA9IHBvaW50ZXJUeXBlO1xuICAgIHRoaXMuZHJhZ1N0YXJ0WCA9IGNsaWVudFg7XG4gICAgdGhpcy5kcmFnU3RhcnRZID0gY2xpZW50WTtcbiAgICBjb25zdCB5TGlmdCA9IHBvaW50ZXJUeXBlID09PSAndG91Y2gnID8gNDYgOiAwO1xuICAgIHRoaXMuZHJhZ1ggPSBjbGllbnRYO1xuICAgIHRoaXMuZHJhZ1kgPSBjbGllbnRZIC0geUxpZnQ7XG4gICAgdGhpcy5ob3ZlcmVkUmluZyA9IGdldFJpbmdBdFBvaW50KHRoaXMucmVuZGVyZXIuZ2VvbSwgdGhpcy5kcmFnWCwgdGhpcy5kcmFnWSk7XG4gICAgdGhpcy5wbGF5U2Z4KCdwaWNrdXAnLCAwLjA2KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUgPSAoZTogUG9pbnRlckV2ZW50KTogdm9pZCA9PiB7XG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nSXRlbUlkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZHJhZ1BvaW50ZXJJZCAhPT0gbnVsbCAmJiBlLnBvaW50ZXJJZCAhPT0gdGhpcy5kcmFnUG9pbnRlcklkKSByZXR1cm47XG4gICAgY29uc3QgeUxpZnQgPSB0aGlzLmRyYWdQb2ludGVyVHlwZSA9PT0gJ3RvdWNoJyA/IDQ2IDogMDtcbiAgICB0aGlzLmRyYWdYID0gZS5jbGllbnRYO1xuICAgIHRoaXMuZHJhZ1kgPSBlLmNsaWVudFkgLSB5TGlmdDtcbiAgICB0aGlzLmhvdmVyZWRSaW5nID0gZ2V0UmluZ0F0UG9pbnQodGhpcy5yZW5kZXJlci5nZW9tLCB0aGlzLmRyYWdYLCB0aGlzLmRyYWdZKTtcbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJVcCA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmdJdGVtSWQpIHJldHVybjtcbiAgICBpZiAodGhpcy5kcmFnUG9pbnRlcklkICE9PSBudWxsICYmIGUucG9pbnRlcklkICE9PSB0aGlzLmRyYWdQb2ludGVySWQpIHJldHVybjtcbiAgICBjb25zdCBpdGVtSWQgPSB0aGlzLmRyYWdnaW5nSXRlbUlkO1xuICAgIGNvbnN0IHlMaWZ0ID0gdGhpcy5kcmFnUG9pbnRlclR5cGUgPT09ICd0b3VjaCcgPyA0NiA6IDA7XG4gICAgY29uc3QgZHJvcFggPSBlLmNsaWVudFg7XG4gICAgY29uc3QgZHJvcFkgPSBlLmNsaWVudFkgLSB5TGlmdDtcbiAgICBjb25zdCBtb3ZlZERpc3QgPSBNYXRoLmh5cG90KGUuY2xpZW50WCAtIHRoaXMuZHJhZ1N0YXJ0WCwgZS5jbGllbnRZIC0gdGhpcy5kcmFnU3RhcnRZKTtcblxuICAgIHRoaXMuZHJhZ2dpbmdJdGVtSWQgPSBudWxsO1xuICAgIHRoaXMuZHJhZ1BvaW50ZXJJZCA9IG51bGw7XG5cbiAgICBpZiAobW92ZWREaXN0IDwgMTApIHtcbiAgICAgIC8vIFRyZWF0ZWQgYXMgYSB0YXAtdG8tc2VsZWN0IVxuICAgICAgdGhpcy5zZWxlY3RUcmF5SXRlbShpdGVtSWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHJpbmcgPSBnZXRSaW5nQXRQb2ludCh0aGlzLnJlbmRlcmVyLmdlb20sIGRyb3BYLCBkcm9wWSk7XG4gICAgaWYgKHJpbmcpIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihkcm9wWSAtIHRoaXMucmVuZGVyZXIuZ2VvbS5jeSwgZHJvcFggLSB0aGlzLnJlbmRlcmVyLmdlb20uY3gpO1xuICAgICAgdGhpcy5wbGFjZUl0ZW1PblJpbmcoaXRlbUlkLCByaW5nLCBhbmdsZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVNmeCgnZHJvcCcsIDAuMDUpO1xuICAgIH1cbiAgICB0aGlzLmhvdmVyZWRSaW5nID0gbnVsbDtcbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZUtleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuaGFuZGxlU3RhcnRHYW1lKHRoaXMuc2F2ZURhdGEudW5sb2NrZWRMZXZlbEluZGV4ID4gMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHQgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFc2NhcGUnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5kaXNtaXNzTW9kYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMub3Blbk1vZGFsICYmIGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5vcGVuVG9vbE1vZGFsKG51bGwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHQgfHwgdGhpcy5vcGVuTW9kYWwpIHJldHVybjtcblxuICAgIGlmIChlLmtleSA9PT0gJzEnIHx8IGUua2V5ID09PSAnMicgfHwgZS5rZXkgPT09ICczJyB8fCBlLmtleSA9PT0gJzQnKSB7XG4gICAgICB0aGlzLmtleWJvYXJkUmluZyA9IE51bWJlcihlLmtleSkgYXMgUmluZ0luZGV4O1xuICAgICAgdGhpcy5ob3ZlcmVkUmluZyA9IHRoaXMua2V5Ym9hcmRSaW5nO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycsIDAuMDQpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1VwJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5rZXlib2FyZFJpbmcgPSBNYXRoLm1heCgxLCB0aGlzLmtleWJvYXJkUmluZyAtIDEpIGFzIFJpbmdJbmRleDtcbiAgICAgIHRoaXMuaG92ZXJlZFJpbmcgPSB0aGlzLmtleWJvYXJkUmluZztcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5rZXlib2FyZFJpbmcgPSBNYXRoLm1pbig0LCB0aGlzLmtleWJvYXJkUmluZyArIDEpIGFzIFJpbmdJbmRleDtcbiAgICAgIHRoaXMuaG92ZXJlZFJpbmcgPSB0aGlzLmtleWJvYXJkUmluZztcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmN5Y2xlU2VsZWN0ZWRJdGVtKGUua2V5ID09PSAnQXJyb3dSaWdodCcgPyAxIDogLTEpO1xuICAgIH0gZWxzZSBpZiAoKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpICYmIHRoaXMuc2VsZWN0ZWRJdGVtSWQpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGxhY2VJdGVtT25SaW5nKHRoaXMuc2VsZWN0ZWRJdGVtSWQsIHRoaXMua2V5Ym9hcmRSaW5nKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdzJykge1xuICAgICAgdGhpcy50b2dnbGVTY2hlbWEoKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdnJykge1xuICAgICAgdGhpcy5vcGVuVG9vbE1vZGFsKCdmaWVsZF9ndWlkZScpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2wnKSB7XG4gICAgICB0aGlzLm9wZW5Ub29sTW9kYWwoJ21hcHBpbmdfbG9nJyk7XG4gICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScpIHtcbiAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgIH1cbiAgfTtcblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICghbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGNvbnN0IGdwID0gcGFkcz8uWzBdO1xuICAgIGlmICghZ3ApIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IHtcbiAgICAgIGNvbnN0IGN1ciA9IEJvb2xlYW4oZ3AuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICAgIGNvbnN0IHByZXYgPSBCb29sZWFuKHRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF0pO1xuICAgICAgcmV0dXJuIGN1ciAmJiAhcHJldjtcbiAgICB9O1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIHByZXNzZWQoMCkpIHtcbiAgICAgIHRoaXMuaGFuZGxlU3RhcnRHYW1lKHRoaXMuc2F2ZURhdGEudW5sb2NrZWRMZXZlbEluZGV4ID4gMCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHQgJiYgcHJlc3NlZCgwKSkge1xuICAgICAgdGhpcy5kaXNtaXNzTW9kYWwoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuYWN0aXZlQ29uY2VwdCAmJiAhdGhpcy5vcGVuTW9kYWwpIHtcbiAgICAgIGlmIChwcmVzc2VkKDEyKSkge1xuICAgICAgICB0aGlzLmtleWJvYXJkUmluZyA9IE1hdGgubWF4KDEsIHRoaXMua2V5Ym9hcmRSaW5nIC0gMSkgYXMgUmluZ0luZGV4O1xuICAgICAgICB0aGlzLmhvdmVyZWRSaW5nID0gdGhpcy5rZXlib2FyZFJpbmc7XG4gICAgICB9XG4gICAgICBpZiAocHJlc3NlZCgxMykpIHtcbiAgICAgICAgdGhpcy5rZXlib2FyZFJpbmcgPSBNYXRoLm1pbig0LCB0aGlzLmtleWJvYXJkUmluZyArIDEpIGFzIFJpbmdJbmRleDtcbiAgICAgICAgdGhpcy5ob3ZlcmVkUmluZyA9IHRoaXMua2V5Ym9hcmRSaW5nO1xuICAgICAgfVxuICAgICAgaWYgKHByZXNzZWQoMTQpKSB0aGlzLmN5Y2xlU2VsZWN0ZWRJdGVtKC0xKTtcbiAgICAgIGlmIChwcmVzc2VkKDE1KSkgdGhpcy5jeWNsZVNlbGVjdGVkSXRlbSgxKTtcbiAgICAgIGlmIChwcmVzc2VkKDApICYmIHRoaXMuc2VsZWN0ZWRJdGVtSWQpIHtcbiAgICAgICAgdGhpcy5wbGFjZUl0ZW1PblJpbmcodGhpcy5zZWxlY3RlZEl0ZW1JZCwgdGhpcy5rZXlib2FyZFJpbmcpO1xuICAgICAgfVxuICAgICAgaWYgKHByZXNzZWQoMykpIHRoaXMudG9nZ2xlU2NoZW1hKCk7XG4gICAgfVxuXG4gICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBncC5idXR0b25zLm1hcCgoYikgPT4gQm9vbGVhbihiLnByZXNzZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgY3ljbGVTZWxlY3RlZEl0ZW0oZGlyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB0dXQgPSB0aGlzLmdldFR1dG9yaWFsSGlnaGxpZ2h0SXRlbUlkKCk7XG4gICAgaWYgKHR1dCkge1xuICAgICAgdGhpcy5zZWxlY3RlZEl0ZW1JZCA9IHR1dDtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnJlbWFpbmluZ0l0ZW1zLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuc2VsZWN0ZWRJdGVtSWQgPyB0aGlzLnJlbWFpbmluZ0l0ZW1zLmluZGV4T2YodGhpcy5zZWxlY3RlZEl0ZW1JZCkgOiAtMTtcbiAgICBjb25zdCBuZXh0ID0gKGlkeCArIGRpciArIHRoaXMucmVtYWluaW5nSXRlbXMubGVuZ3RoKSAlIHRoaXMucmVtYWluaW5nSXRlbXMubGVuZ3RoO1xuICAgIHRoaXMuc2VsZWN0ZWRJdGVtSWQgPSB0aGlzLnJlbWFpbmluZ0l0ZW1zW25leHRdO1xuICAgIHRoaXMucGxheVNmeCgnY2xpY2snLCAwLjA0KTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZVN0YXJ0R2FtZShyZXN1bWVTYXZlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJywgMCk7XG4gICAgaWYgKHJlc3VtZVNhdmVkICYmIHRoaXMuc2F2ZURhdGEudW5sb2NrZWRMZXZlbEluZGV4ID4gMCkge1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5zYXZlRGF0YS51bmxvY2tlZExldmVsSW5kZXgsIGZhbHNlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY29yZSA9IDA7XG4gICAgICB0aGlzLnN0YXJzID0gMDtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMubG9hZExldmVsKDAsIGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbG9hZExldmVsKGluZGV4OiBudW1iZXIsIGVuZGxlc3M6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmVuZGxlc3NNb2RlID0gZW5kbGVzcztcbiAgICB0aGlzLmxldmVsSW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmN1cnJlbnRMZXZlbCA9IGVuZGxlc3MgPyBzdHJ1Y3R1cmVkQ2xvbmUoRU5ETEVTU19MRVZFTF9URU1QTEFURSkgOiBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgICB0aGlzLmFjdGl2ZVNjaGVtYSA9IHRoaXMuY3VycmVudExldmVsLmRlZmF1bHRTY2hlbWE7XG4gICAgdGhpcy5yZW1haW5pbmdJdGVtcyA9IFsuLi50aGlzLmN1cnJlbnRMZXZlbC5pdGVtc107XG4gICAgdGhpcy5wbGFjZWRJdGVtcyA9IFtdO1xuICAgIHRoaXMuaW5zcGVjdGVkSXRlbUlkID0gbnVsbDtcbiAgICB0aGlzLmxhc3RGZWVkYmFja0Jhbm5lciA9IG51bGw7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lclRpbWVyID0gMDtcbiAgICB0aGlzLmNsYXNoQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5jbGFzaFRpbWVMZWZ0ID0gMDtcbiAgICB0aGlzLmNsYXNoQ29vbGRvd24gPSBlbmRsZXNzID8gNSA6IDk7XG4gICAgdGhpcy5jbGFzaENvdW50VGhpc0xldmVsID0gMDtcbiAgICB0aGlzLm9wZW5Nb2RhbCA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICAvLyBVbmxvY2sgdG9vbHMgYXNzb2NpYXRlZCB3aXRoIHRoaXMgbGV2ZWxcbiAgICBpZiAodGhpcy5jdXJyZW50TGV2ZWwudW5sb2Nrc1Rvb2wgPT09ICdmaWVsZF9ndWlkZScpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEudW5sb2NrZWRUb29scy5maWVsZEd1aWRlID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY3VycmVudExldmVsLnVubG9ja3NUb29sID09PSAnbWFwcGluZ19sb2cnKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLnVubG9ja2VkVG9vbHMubWFwcGluZ0xvZyA9IHRydWU7XG4gICAgfSBlbHNlIGlmICh0aGlzLmN1cnJlbnRMZXZlbC51bmxvY2tzVG9vbCA9PT0gJ3NjaGVtYV9zd2l0Y2hlcicpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEudW5sb2NrZWRUb29scy5zY2hlbWFTd2l0Y2hlciA9IHRydWU7XG4gICAgfVxuXG4gICAgLy8gU2V0IHVwIGludGVyYWN0aXZlIHR1dG9yaWFsIG9uIE1hcCAxXG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSB0aGlzLmN1cnJlbnRMZXZlbC5oYXNUdXRvcmlhbCA/IDAgOiAzO1xuICAgIHRoaXMuc2VsZWN0ZWRJdGVtSWQgPSB0aGlzLnJlbWFpbmluZ0l0ZW1zWzBdID8/IG51bGw7XG5cbiAgICAvLyBUcmlnZ2VyIGludHJvIGNvbmNlcHQgZGlhbG9ndWUgaWYgcHJlc2VudFxuICAgIGlmICghZW5kbGVzcyAmJiB0aGlzLmN1cnJlbnRMZXZlbC5pbnRyb0NvbmNlcHQpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQodGhpcy5jdXJyZW50TGV2ZWwuaW50cm9Db25jZXB0LCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLnNwYXduUmlwcGxlKFNDSEVNQVNbdGhpcy5hY3RpdmVTY2hlbWFdLmFjY2VudENvbG9yKTtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbmNlcHQoY29uY2VwdElkOiBDb25jZXB0SWQsIGFsd2F5c09uTGV2ZWxTdGFydCA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKCFhbHdheXNPbkxldmVsU3RhcnQgJiYgdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY29uY2VwdElkKSkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMucHVzaChjb25jZXB0SWQpO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHQgPSBjb25jZXB0SWQ7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgIHRoaXMucGxheVNmeCgnY2xpY2snLCAwKTtcbiAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0KSB7XG4gICAgICB0aGlzLmFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMub3Blbk1vZGFsKSB7XG4gICAgICB0aGlzLm9wZW5Nb2RhbCA9IG51bGw7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBvcGVuVG9vbE1vZGFsKG1vZGFsOiAnZmllbGRfZ3VpZGUnIHwgJ21hcHBpbmdfbG9nJyB8ICdsZXZlbHMnIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJywgMCk7XG4gICAgdGhpcy5vcGVuTW9kYWwgPSBtb2RhbDtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RUcmF5SXRlbShpdGVtSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHR1dCA9IHRoaXMuZ2V0VHV0b3JpYWxIaWdobGlnaHRJdGVtSWQoKTtcbiAgICBpZiAodHV0ICYmIHR1dCAhPT0gaXRlbUlkKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZEl0ZW1JZCA9IGl0ZW1JZDtcbiAgICB0aGlzLmluc3BlY3RlZEl0ZW1JZCA9IG51bGw7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVTY2hlbWEoKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgIGNvbnN0IGF2YWlsID0gdGhpcy5jdXJyZW50TGV2ZWwuYXZhaWxhYmxlU2NoZW1hcztcbiAgICBpZiAoYXZhaWwubGVuZ3RoIDw9IDEpIHJldHVybjtcbiAgICBjb25zdCBpZHggPSBhdmFpbC5pbmRleE9mKHRoaXMuYWN0aXZlU2NoZW1hKTtcbiAgICB0aGlzLmFjdGl2ZVNjaGVtYSA9IGF2YWlsWyhpZHggKyAxKSAlIGF2YWlsLmxlbmd0aF07XG4gICAgdGhpcy5wbGF5U2Z4KCdzY2hlbWEnLCAwLjAzKTtcbiAgICB0aGlzLnNwYXduUmlwcGxlKFNDSEVNQVNbdGhpcy5hY3RpdmVTY2hlbWFdLmFjY2VudENvbG9yKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRUdXRvcmlhbEhpZ2hsaWdodEl0ZW1JZCgpOiBzdHJpbmcgfCBudWxsIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudExldmVsLmhhc1R1dG9yaWFsKSByZXR1cm4gbnVsbDtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDAgJiYgdGhpcy5yZW1haW5pbmdJdGVtcy5pbmNsdWRlcygncm9iaW4nKSkgcmV0dXJuICdyb2Jpbic7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIHRoaXMucmVtYWluaW5nSXRlbXMuaW5jbHVkZXMoJ3Blbmd1aW4nKSkgcmV0dXJuICdwZW5ndWluJztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIgJiYgdGhpcy5yZW1haW5pbmdJdGVtcy5pbmNsdWRlcygnYmF0JykpIHJldHVybiAnYmF0JztcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0VHV0b3JpYWxUYXJnZXRSaW5nKCk6IFJpbmdJbmRleCB8IG51bGwge1xuICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuaGFzVHV0b3JpYWwpIHJldHVybiBudWxsO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkgcmV0dXJuIDE7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSByZXR1cm4gMztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHJldHVybiA0O1xuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRUdXRvcmlhbFRhcmdldExhYmVsKCk6IHN0cmluZyB8IG51bGwge1xuICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuaGFzVHV0b3JpYWwpIHJldHVybiBudWxsO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkgcmV0dXJuICdEUk9QIFJPQklOIElOIFRIRSBDRU5URVIhJztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpIHJldHVybiAnRFJPUCBQRU5HVUlOIE9OIFJJTkcgMyAoVU5VU1VBTCkhJztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHJldHVybiAnRFJPUCBCQVQgT04gUklORyA0IChGVVpaWSBFREdFKSEnO1xuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRUdXRvcmlhbEhpbnRUZXh0KCk6IHN0cmluZyB8IG51bGwge1xuICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuaGFzVHV0b3JpYWwpIHJldHVybiBudWxsO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgcmV0dXJuICdEcmFnIFJvYmluIG9udG8gUmluZyAxIChDb3JlIFByb3RvdHlwZSlcdTIwMTR0aGUgbW9zdCBjbGFzc2ljIGV4YW1wbGUgb2YgYSBCaXJkISc7XG4gICAgfVxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgcmV0dXJuICdQZW5ndWlucyBzd2ltIGluc3RlYWQgb2YgZmx5aW5nXHUyMDE0ZHJhZyBQZW5ndWluIHRvIFJpbmcgMyAoVW51c3VhbCBNZW1iZXIpISc7XG4gICAgfVxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgcmV0dXJuICdCYXRzIGZseSBsaWtlIGJpcmRzLCBidXQgaGF2ZSBmdXIhIERyYWcgQmF0IHRvIFJpbmcgNCAoRnV6enkgRWRnZSkhJztcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwdWJsaWMgcGxhY2VJdGVtT25SaW5nKGl0ZW1JZDogc3RyaW5nLCByaW5nOiBSaW5nSW5kZXgsIHByZWZlcnJlZEFuZ2xlPzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMucmVtYWluaW5nSXRlbXMuaW5jbHVkZXMoaXRlbUlkKSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGl0ZW0gPSBJVEVNU1tpdGVtSWRdO1xuICAgIGlmICghaXRlbSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgdGFyZ2V0UmluZzogUmluZ0luZGV4ID1cbiAgICAgIGl0ZW0udGFyZ2V0c1t0aGlzLmFjdGl2ZVNjaGVtYV0gPz8gaXRlbS50YXJnZXRzLmV2ZXJ5ZGF5ID8/IDI7XG4gICAgY29uc3QgZGlmZiA9IE1hdGguYWJzKHJpbmcgLSB0YXJnZXRSaW5nKTtcbiAgICBjb25zdCB0aWVyOiBBY2N1cmFjeVRpZXIgPSBkaWZmID09PSAwID8gJ2J1bGxzZXllJyA6IGRpZmYgPT09IDEgPyAnY2xvc2UnIDogJ2Zhcic7XG5cbiAgICBjb25zdCBiYXNlUG9pbnRzID0gdGllciA9PT0gJ2J1bGxzZXllJyA/IDEwMCA6IHRpZXIgPT09ICdjbG9zZScgPyA2MCA6IDI1O1xuICAgIGNvbnN0IGNsYXNoTXVsdCA9IHRoaXMuY2xhc2hBY3RpdmUgPyAyIDogMTtcbiAgICBjb25zdCBzdHJlYWtCb251cyA9IHRpZXIgPT09ICdidWxsc2V5ZScgPyBNYXRoLm1pbig1MCwgdGhpcy5zdHJlYWsgKiAxMCkgOiAwO1xuICAgIGNvbnN0IHBvaW50cyA9IGJhc2VQb2ludHMgKiBjbGFzaE11bHQgKyBzdHJlYWtCb251cztcblxuICAgIGlmICh0aWVyID09PSAnYnVsbHNleWUnKSB7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5zdGFycyArPSB0aGlzLmNsYXNoQWN0aXZlID8gMiA6IDE7XG4gICAgfSBlbHNlIGlmICh0aWVyID09PSAnY2xvc2UnKSB7XG4gICAgICB0aGlzLnN0cmVhayA9IE1hdGgubWF4KDAsIHRoaXMuc3RyZWFrKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIH1cbiAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcblxuICAgIC8vIFBpY2sgYSBjbGVhbiBub24tb3ZlcmxhcHBpbmcgYW5nbGUgb24gdGhhdCByaW5nXG4gICAgY29uc3QgYW5nbGUgPSB0aGlzLnBpY2tDbGVhbkFuZ2xlKHJpbmcsIHByZWZlcnJlZEFuZ2xlKTtcbiAgICBjb25zdCByYWRpdXNOb3JtID0gZ2V0UmluZ01pZFJhZGl1c05vcm0ocmluZyk7XG5cbiAgICBjb25zdCBwbGFjZWQ6IFBsYWNlZEl0ZW0gPSB7XG4gICAgICBpdGVtSWQsXG4gICAgICByaW5nLFxuICAgICAgYW5nbGUsXG4gICAgICByYWRpdXNOb3JtLFxuICAgICAgc2NoZW1hVXNlZDogdGhpcy5hY3RpdmVTY2hlbWEsXG4gICAgICB0YXJnZXRSaW5nLFxuICAgICAgdGllcixcbiAgICAgIHBvaW50cyxcbiAgICAgIGNsYXNoQm9udXM6IHRoaXMuY2xhc2hBY3RpdmUsXG4gICAgICBib3VuY2VUOiAwLFxuICAgIH07XG4gICAgdGhpcy5wbGFjZWRJdGVtcy5wdXNoKHBsYWNlZCk7XG4gICAgdGhpcy5yZW1haW5pbmdJdGVtcyA9IHRoaXMucmVtYWluaW5nSXRlbXMuZmlsdGVyKChpZCkgPT4gaWQgIT09IGl0ZW1JZCk7XG5cbiAgICAvLyBSZWNvcmQgdG8gTWFwcGluZyBMb2dcbiAgICBjb25zdCBzY2hlbWFEZWYgPSBTQ0hFTUFTW3RoaXMuYWN0aXZlU2NoZW1hXTtcbiAgICBjb25zdCBleHBsYW5hdGlvbiA9IGl0ZW0uZXhwbGFuYXRpb25zW3RoaXMuYWN0aXZlU2NoZW1hXSA/PyBpdGVtLmV4cGxhbmF0aW9ucy5ldmVyeWRheSA/PyBpdGVtLmhpbnQ7XG4gICAgdGhpcy5tYXBwaW5nTG9nLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dExvZ0lkKyssXG4gICAgICBsZXZlbFRpdGxlOiB0aGlzLmN1cnJlbnRMZXZlbC50aXRsZSxcbiAgICAgIGl0ZW1OYW1lOiBpdGVtLm5hbWUsXG4gICAgICBpdGVtSWNvbjogaXRlbS5pY29uLFxuICAgICAgc2NoZW1hTGFiZWw6IHNjaGVtYURlZi5zaG9ydExhYmVsLFxuICAgICAgcGxhY2VkUmluZzogcmluZyxcbiAgICAgIHRhcmdldFJpbmcsXG4gICAgICB0aWVyLFxuICAgICAgcG9pbnRzLFxuICAgICAgZXhwbGFuYXRpb24sXG4gICAgICBjbGFzaEJvbnVzOiB0aGlzLmNsYXNoQWN0aXZlLFxuICAgIH0pO1xuXG4gICAgLy8gU2NyZWVuIHBvc2l0aW9uIG9mIHBsYWNlZCBwaW4gZm9yIHBhcnRpY2xlcyAmIHBvcCBzY29yZVxuICAgIGNvbnN0IHB4ID0gdGhpcy5yZW5kZXJlci5nZW9tLmN4ICsgTWF0aC5jb3MoYW5nbGUpICogKHJhZGl1c05vcm0gKiB0aGlzLnJlbmRlcmVyLmdlb20ub3V0ZXJSYWRpdXMpO1xuICAgIGNvbnN0IHB5ID0gdGhpcy5yZW5kZXJlci5nZW9tLmN5ICsgTWF0aC5zaW4oYW5nbGUpICogKHJhZGl1c05vcm0gKiB0aGlzLnJlbmRlcmVyLmdlb20ub3V0ZXJSYWRpdXMpO1xuXG4gICAgaWYgKHRpZXIgPT09ICdidWxsc2V5ZScpIHtcbiAgICAgIHRoaXMucGxheVNmeCgnYnVsbHNleWUnLCAwLjAzKTtcbiAgICAgIHRoaXMuc3Bhd25TdGFyQnVyc3QocHgsIHB5LCB0aGlzLmNsYXNoQWN0aXZlID8gMTYgOiAxMSk7XG4gICAgICB0aGlzLnNwYXduUmlwcGxlKCcjRjVBNjIzJyk7XG4gICAgICB0aGlzLmZlZWRiYWNrcy5wdXNoKHtcbiAgICAgICAgeDogcHgsXG4gICAgICAgIHk6IHB5IC0gMTQsXG4gICAgICAgIHRleHQ6IHRoaXMuY2xhc2hBY3RpdmUgPyBgKyR7cG9pbnRzfSBDTEFTSCBCVUxMU0VZRSEgXHUyNjA1YCA6IGArJHtwb2ludHN9IEJVTExTRVlFISBcdTI2MDVgLFxuICAgICAgICBzdWJ0ZXh0OiBSSU5HX0lORk9bcmluZ10ubmFtZSxcbiAgICAgICAgY29sb3I6ICcjRTg1RDNCJyxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS40NSxcbiAgICAgIH0pO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG4gICAgfSBlbHNlIGlmICh0aWVyID09PSAnY2xvc2UnKSB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2dvb2QnLCAwLjA0KTtcbiAgICAgIHRoaXMuc3Bhd25TdGFyQnVyc3QocHgsIHB5LCA1KTtcbiAgICAgIHRoaXMuZmVlZGJhY2tzLnB1c2goe1xuICAgICAgICB4OiBweCxcbiAgICAgICAgeTogcHkgLSAxNCxcbiAgICAgICAgdGV4dDogYCske3BvaW50c30gQ0xPU0UhYCxcbiAgICAgICAgc3VidGV4dDogYEJlc3QgZml0OiBSaW5nICR7dGFyZ2V0UmluZ31gLFxuICAgICAgICBjb2xvcjogJyMxRTlCNzgnLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLjM1LFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVNmeCgnbWlzcycsIDAuMDQpO1xuICAgICAgdGhpcy5mZWVkYmFja3MucHVzaCh7XG4gICAgICAgIHg6IHB4LFxuICAgICAgICB5OiBweSAtIDE0LFxuICAgICAgICB0ZXh0OiBgKyR7cG9pbnRzfSBQTE9UYCxcbiAgICAgICAgc3VidGV4dDogYFVzdWFsbHkgUmluZyAke3RhcmdldFJpbmd9ICgke1JJTkdfSU5GT1t0YXJnZXRSaW5nXS5zaG9ydE5hbWV9KWAsXG4gICAgICAgIGNvbG9yOiAnIzZCNUNFNycsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDEuNDUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxhc3RGZWVkYmFja0Jhbm5lciA9IHtcbiAgICAgIHRpdGxlOlxuICAgICAgICB0aWVyID09PSAnYnVsbHNleWUnXG4gICAgICAgICAgPyBgXHUyNjA1IEJ1bGxzZXllISAke2l0ZW0ubmFtZX1gXG4gICAgICAgICAgOiB0aWVyID09PSAnY2xvc2UnXG4gICAgICAgICAgICA/IGBDbG9zZSEgJHtpdGVtLm5hbWV9IChCZXN0OiBSaW5nICR7dGFyZ2V0UmluZ30pYFxuICAgICAgICAgICAgOiBgSW50ZXJlc3RpbmchICR7aXRlbS5uYW1lfSB1c3VhbGx5IHNpdHMgb24gUmluZyAke3RhcmdldFJpbmd9YCxcbiAgICAgIGJvZHk6IGV4cGxhbmF0aW9uLFxuICAgICAgdG9uZTogdGllcixcbiAgICB9O1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXJUaW1lciA9IDYuMDtcblxuICAgIC8vIEFkdmFuY2UgaW50ZXJhY3RpdmUgdHV0b3JpYWwgc3RlcHMgb24gTWFwIDFcbiAgICBpZiAodGhpcy5jdXJyZW50TGV2ZWwuaGFzVHV0b3JpYWwpIHtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiBpdGVtSWQgPT09ICdyb2JpbicpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSAmJiBpdGVtSWQgPT09ICdwZW5ndWluJykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ2Z1enp5X2JvdW5kYXJ5JywgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyICYmIGl0ZW1JZCA9PT0gJ2JhdCcpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgU2NoZW1hLUNsYXNoIGV2ZW50IGFmdGVyIDIgaXRlbXMgb24gTGV2ZWwgNVxuICAgIGlmIChcbiAgICAgIHRoaXMuY3VycmVudExldmVsLmVuYWJsZVNjaGVtYUNsYXNoICYmXG4gICAgICAhdGhpcy5jbGFzaEFjdGl2ZSAmJlxuICAgICAgdGhpcy5jbGFzaENvdW50VGhpc0xldmVsID09PSAwICYmXG4gICAgICB0aGlzLnBsYWNlZEl0ZW1zLmxlbmd0aCA+PSAyICYmXG4gICAgICB0aGlzLnJlbWFpbmluZ0l0ZW1zLmxlbmd0aCA+IDBcbiAgICApIHtcbiAgICAgIHRoaXMuc3RhcnRTY2hlbWFDbGFzaCgpO1xuICAgIH1cblxuICAgIC8vIEF1dG8tc2VsZWN0IG5leHQgaXRlbSBpbiB0cmF5XG4gICAgdGhpcy5zZWxlY3RlZEl0ZW1JZCA9IHRoaXMuZ2V0VHV0b3JpYWxIaWdobGlnaHRJdGVtSWQoKSA/PyB0aGlzLnJlbWFpbmluZ0l0ZW1zWzBdID8/IG51bGw7XG5cbiAgICAvLyBDaGVjayBsZXZlbCBjb21wbGV0aW9uIChvciB3YXZlIHJlZmlsbCBpbiBFbmRsZXNzIE1vZGUpXG4gICAgaWYgKHRoaXMucmVtYWluaW5nSXRlbXMubGVuZ3RoID09PSAwKSB7XG4gICAgICBpZiAodGhpcy5lbmRsZXNzTW9kZSkge1xuICAgICAgICB0aGlzLnJlZmlsbEVuZGxlc3NXYXZlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNvbXBsZXRlQ3VycmVudExldmVsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHJlZmlsbEVuZGxlc3NXYXZlKCk6IHZvaWQge1xuICAgIC8vIEFsdGVybmF0ZSBiZXR3ZWVuIEZydWl0IChCb3RhbmljYWwvQ3VsaW5hcnkpIGFuZCBTYW5kd2ljaCAoQ2xhc3NpYy9TdHJ1Y3R1cmFsKSB3YXZlcyFcbiAgICBjb25zdCBuZXh0SXNTYW5kd2ljaCA9IHRoaXMuY3VycmVudExldmVsLmNlbnRlckxhYmVsID09PSAnRlJVSVQnO1xuICAgIGlmIChuZXh0SXNTYW5kd2ljaCkge1xuICAgICAgdGhpcy5jdXJyZW50TGV2ZWwuY2VudGVyTGFiZWwgPSAnU0FORFdJQ0gnO1xuICAgICAgdGhpcy5jdXJyZW50TGV2ZWwuYXZhaWxhYmxlU2NoZW1hcyA9IFsnY2xhc3NpY19zYW5kd2ljaCcsICdzdHJ1Y3R1cmFsX3NhbmR3aWNoJ107XG4gICAgICB0aGlzLmN1cnJlbnRMZXZlbC5jbGFzaFNjaGVtYXMgPSBbJ2NsYXNzaWNfc2FuZHdpY2gnLCAnc3RydWN0dXJhbF9zYW5kd2ljaCddO1xuICAgICAgdGhpcy5hY3RpdmVTY2hlbWEgPSAnc3RydWN0dXJhbF9zYW5kd2ljaCc7XG4gICAgICB0aGlzLnJlbWFpbmluZ0l0ZW1zID0gWydjbHViX3NhbmR3aWNoJywgJ2J1cmdlcicsICdob3Rkb2cnLCAndGFjbycsICdidXJyaXRvJywgJ3BpenphJ107XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY3VycmVudExldmVsLmNlbnRlckxhYmVsID0gJ0ZSVUlUJztcbiAgICAgIHRoaXMuY3VycmVudExldmVsLmF2YWlsYWJsZVNjaGVtYXMgPSBbJ2JvdGFuaWNhbCcsICdjdWxpbmFyeSddO1xuICAgICAgdGhpcy5jdXJyZW50TGV2ZWwuY2xhc2hTY2hlbWFzID0gWydib3RhbmljYWwnLCAnY3VsaW5hcnknXTtcbiAgICAgIHRoaXMuYWN0aXZlU2NoZW1hID0gJ2JvdGFuaWNhbCc7XG4gICAgICB0aGlzLnJlbWFpbmluZ0l0ZW1zID0gWydhcHBsZScsICd0b21hdG8nLCAnY3VjdW1iZXInLCAnc3RyYXdiZXJyeScsICdhdm9jYWRvJywgJ2JhbmFuYScsICdwZWFudXQnXTtcbiAgICB9XG4gICAgdGhpcy5wbGFjZWRJdGVtcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRJdGVtSWQgPSB0aGlzLnJlbWFpbmluZ0l0ZW1zWzBdID8/IG51bGw7XG4gICAgdGhpcy5wbGF5U2Z4KCdjb21wbGV0ZScsIDApO1xuICAgIHRoaXMuc3Bhd25SaXBwbGUoJyNFODNCNkQnKTtcbiAgICB0aGlzLnN0YXJ0U2NoZW1hQ2xhc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVDdXJyZW50TGV2ZWwoKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWwgPSBNYXRoLm1heCgxLCB0aGlzLnBsYWNlZEl0ZW1zLmxlbmd0aCk7XG4gICAgY29uc3QgYnVsbHNleWVzID0gdGhpcy5wbGFjZWRJdGVtcy5maWx0ZXIoKHApID0+IHAudGllciA9PT0gJ2J1bGxzZXllJykubGVuZ3RoO1xuICAgIGNvbnN0IGNsb3NlID0gdGhpcy5wbGFjZWRJdGVtcy5maWx0ZXIoKHApID0+IHAudGllciA9PT0gJ2Nsb3NlJykubGVuZ3RoO1xuICAgIGNvbnN0IGFjYyA9IE1hdGgucm91bmQoKChidWxsc2V5ZXMgKyBjbG9zZSAqIDAuNjUpIC8gdG90YWwpICogMTAwKTtcbiAgICBjb25zdCBlYXJuZWQgPSBhY2MgPj0gODggPyAzIDogYWNjID49IDY1ID8gMiA6IDE7XG5cbiAgICB0aGlzLmxldmVsQWNjdXJhY3lQY3QgPSBhY2M7XG4gICAgdGhpcy5sZXZlbFN0YXJzRWFybmVkID0gZWFybmVkO1xuICAgIHRoaXMuY2xhc2hBY3RpdmUgPSBmYWxzZTtcblxuICAgIGlmICghdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRMZXZlbHMuaW5jbHVkZXModGhpcy5jdXJyZW50TGV2ZWwuaWQpKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZExldmVscy5wdXNoKHRoaXMuY3VycmVudExldmVsLmlkKTtcbiAgICB9XG4gICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLnNhdmVEYXRhLmxldmVsQmVzdFN0YXJzW3RoaXMuY3VycmVudExldmVsLmlkXSA/PyAwO1xuICAgIHRoaXMuc2F2ZURhdGEubGV2ZWxCZXN0U3RhcnNbdGhpcy5jdXJyZW50TGV2ZWwuaWRdID0gTWF0aC5tYXgocHJldkJlc3QsIGVhcm5lZCk7XG4gICAgdGhpcy5zYXZlRGF0YS51bmxvY2tlZExldmVsSW5kZXggPSBNYXRoLm1pbihcbiAgICAgIExFVkVMUy5sZW5ndGggLSAxLFxuICAgICAgTWF0aC5tYXgodGhpcy5zYXZlRGF0YS51bmxvY2tlZExldmVsSW5kZXgsIHRoaXMubGV2ZWxJbmRleCArIDEpXG4gICAgKTtcblxuICAgIHRoaXMucGxheVNmeCgnY29tcGxldGUnLCAwKTtcbiAgICB0aGlzLnNwYXduU3RhckJ1cnN0KHRoaXMucmVuZGVyZXIuZ2VvbS5jeCwgdGhpcy5yZW5kZXJlci5nZW9tLmN5LCAyNCk7XG4gICAgdGhpcy5zY3JlZW4gPSAnbGV2ZWxfY29tcGxldGUnO1xuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFNjaGVtYUNsYXNoKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhaXIgPSB0aGlzLmN1cnJlbnRMZXZlbC5jbGFzaFNjaGVtYXM7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgdGhpcy5jbGFzaEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5jbGFzaER1cmF0aW9uID0gMTQ7XG4gICAgdGhpcy5jbGFzaFRpbWVMZWZ0ID0gdGhpcy5jbGFzaER1cmF0aW9uO1xuICAgIHRoaXMuY2xhc2hDb3VudFRoaXNMZXZlbCArPSAxO1xuICAgIC8vIEZsaXAgYWN0aXZlIHNjaGVtYSB0byB0aGUgb3Bwb3NpdGUgbGVucyFcbiAgICB0aGlzLmFjdGl2ZVNjaGVtYSA9IHRoaXMuYWN0aXZlU2NoZW1hID09PSBwYWlyWzBdID8gcGFpclsxXSA6IHBhaXJbMF07XG4gICAgdGhpcy5wbGF5U2Z4KCdjbGFzaCcsIDApO1xuICAgIHRoaXMuc3Bhd25SaXBwbGUoJyNFODNCNkQnKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrQ2xlYW5BbmdsZShyaW5nOiBSaW5nSW5kZXgsIHByZWZlcnJlZD86IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3Qgc2FtZVJpbmcgPSB0aGlzLnBsYWNlZEl0ZW1zLmZpbHRlcigocCkgPT4gcC5yaW5nID09PSByaW5nKTtcbiAgICBsZXQgYW5nbGUgPSBwcmVmZXJyZWQgPz8gLU1hdGguUEkgKiAwLjI1ICsgc2FtZVJpbmcubGVuZ3RoICogMS4xNTtcbiAgICAvLyBLZWVwIGF3YXkgZnJvbSB0aGUgdG9wIHJpbmcgbGFiZWxzIChhcm91bmQgLVBJLzIpXG4gICAgY29uc3Qgbm9ybWFsaXplID0gKGE6IG51bWJlcikgPT4gTWF0aC5hdGFuMihNYXRoLnNpbihhKSwgTWF0aC5jb3MoYSkpO1xuICAgIGFuZ2xlID0gbm9ybWFsaXplKGFuZ2xlKTtcbiAgICBpZiAoTWF0aC5hYnMobm9ybWFsaXplKGFuZ2xlICsgTWF0aC5QSSAvIDIpKSA8IDAuMzIpIHtcbiAgICAgIGFuZ2xlID0gbm9ybWFsaXplKGFuZ2xlICsgMC40OCk7XG4gICAgfVxuICAgIC8vIE51ZGdlIGF3YXkgZnJvbSBhbnkgZXhpc3RpbmcgcGluIG9uIHRoZSBzYW1lIHJpbmdcbiAgICBmb3IgKGxldCBhdHRlbXB0ID0gMDsgYXR0ZW1wdCA8IDEwOyBhdHRlbXB0KyspIHtcbiAgICAgIGNvbnN0IHRvb0Nsb3NlID0gc2FtZVJpbmcuc29tZSgocCkgPT4gTWF0aC5hYnMobm9ybWFsaXplKHAuYW5nbGUgLSBhbmdsZSkpIDwgMC40NCk7XG4gICAgICBpZiAoIXRvb0Nsb3NlKSBicmVhaztcbiAgICAgIGFuZ2xlID0gbm9ybWFsaXplKGFuZ2xlICsgMC41NSk7XG4gICAgfVxuICAgIHJldHVybiBhbmdsZTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZFBsYWNlZEl0ZW1BdCh4OiBudW1iZXIsIHk6IG51bWJlcik6IFBsYWNlZEl0ZW0gfCBudWxsIHtcbiAgICBjb25zdCBnZW9tID0gdGhpcy5yZW5kZXJlci5nZW9tO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBsYWNlZEl0ZW1zKSB7XG4gICAgICBjb25zdCBweCA9IGdlb20uY3ggKyBNYXRoLmNvcyhwLmFuZ2xlKSAqIChwLnJhZGl1c05vcm0gKiBnZW9tLm91dGVyUmFkaXVzKTtcbiAgICAgIGNvbnN0IHB5ID0gZ2VvbS5jeSArIE1hdGguc2luKHAuYW5nbGUpICogKHAucmFkaXVzTm9ybSAqIGdlb20ub3V0ZXJSYWRpdXMpO1xuICAgICAgaWYgKE1hdGguaHlwb3QoeCAtIHB4LCB5IC0gcHkpIDw9IDI4KSByZXR1cm4gcDtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3RhckJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsnI0ZGRDQzQicsICcjRkY2QjRBJywgJyMyQkIzQTMnLCAnIzhCN0FFOCcsICcjRjVBNjIzJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDU1ICsgTWF0aC5yYW5kb20oKSAqIDEyMDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCAtIDM1LFxuICAgICAgICBzaXplOiBpICUgMiA9PT0gMCA/IDcgKyBNYXRoLnJhbmRvbSgpICogNSA6IDQgKyBNYXRoLnJhbmRvbSgpICogMyxcbiAgICAgICAgcm90YXRpb246IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdlJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNixcbiAgICAgICAgY29sb3I6IHBhbGV0dGVbaSAlIHBhbGV0dGUubGVuZ3RoXSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC43NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBraW5kOiBpICUgMiA9PT0gMCA/ICdzdGFyJyA6ICdkb3QnLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blJpcHBsZShjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgcmFkaXVzOiAxNCxcbiAgICAgIG1heFJhZGl1czogdGhpcy5yZW5kZXJlci5nZW9tLm91dGVyUmFkaXVzICsgMTYsXG4gICAgICBjb2xvcixcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAwLjc1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcblxuICAgIC8vIEFuaW1hdGUgcGxhY2VkIGl0ZW0gcG9wLWluIGJvdW5jZVxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBsYWNlZEl0ZW1zKSB7XG4gICAgICBpZiAocC5ib3VuY2VUIDwgMSkge1xuICAgICAgICBwLmJvdW5jZVQgPSBNYXRoLm1pbigxLCBwLmJvdW5jZVQgKyBjbGFtcGVkRHQgKiAzLjgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwdC5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChwdC5saWZlID49IHB0Lm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHB0LnggKz0gcHQudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwdC55ICs9IHB0LnZ5ICogY2xhbXBlZER0O1xuICAgICAgcHQudnkgKz0gMTcwICogY2xhbXBlZER0OyAvLyBnZW50bGUgZ3Jhdml0eVxuICAgICAgcHQucm90YXRpb24gKz0gcHQudlJvdCAqIGNsYW1wZWREdDtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmxvYXRpbmcgZmVlZGJhY2tcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mZWVkYmFja3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGZiID0gdGhpcy5mZWVkYmFja3NbaV07XG4gICAgICBmYi5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGZiLnkgLT0gMjggKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAoZmIubGlmZSA+PSBmYi5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcmlwcGxlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJpcCA9IHRoaXMucmlwcGxlc1tpXTtcbiAgICAgIHJpcC5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIHJpcC5yYWRpdXMgPSAxNCArIChyaXAubGlmZSAvIHJpcC5tYXhMaWZlKSAqIChyaXAubWF4UmFkaXVzIC0gMTQpO1xuICAgICAgaWYgKHJpcC5saWZlID49IHJpcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRmVlZGJhY2sgYmFubmVyIGF1dG8tZmFkZVxuICAgIGlmICh0aGlzLmZlZWRiYWNrQmFubmVyVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrQmFubmVyVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuZmVlZGJhY2tCYW5uZXJUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMubGFzdEZlZWRiYWNrQmFubmVyID0gbnVsbDtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTY2hlbWEtQ2xhc2ggdGltZXIgZHVyaW5nIGFjdGl2ZSBnYW1lcGxheVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmFjdGl2ZUNvbmNlcHQgJiYgIXRoaXMub3Blbk1vZGFsICYmIHRoaXMuY3VycmVudExldmVsLmVuYWJsZVNjaGVtYUNsYXNoKSB7XG4gICAgICBpZiAodGhpcy5jbGFzaEFjdGl2ZSkge1xuICAgICAgICB0aGlzLmNsYXNoVGltZUxlZnQgLT0gY2xhbXBlZER0O1xuICAgICAgICBpZiAodGhpcy5jbGFzaFRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgICB0aGlzLmNsYXNoQWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5jbGFzaENvb2xkb3duID0gdGhpcy5lbmRsZXNzTW9kZSA/IDcgOiAxMjtcbiAgICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFNtb290aGx5IHVwZGF0ZSBjb3VudGRvd24gYmFyXG4gICAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnJlbWFpbmluZ0l0ZW1zLmxlbmd0aCA+IDAgJiYgdGhpcy5jbGFzaENvdW50VGhpc0xldmVsID4gMCkge1xuICAgICAgICB0aGlzLmNsYXNoQ29vbGRvd24gLT0gY2xhbXBlZER0O1xuICAgICAgICBpZiAodGhpcy5jbGFzaENvb2xkb3duIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0U2NoZW1hQ2xhc2goKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIGNlbnRlckxhYmVsOiB0aGlzLmN1cnJlbnRMZXZlbC5jZW50ZXJMYWJlbCxcbiAgICAgIGFjdGl2ZVNjaGVtYTogdGhpcy5hY3RpdmVTY2hlbWEsXG4gICAgICBjbGFzaEFjdGl2ZTogdGhpcy5jbGFzaEFjdGl2ZSxcbiAgICAgIGNsYXNoVGltZUxlZnQ6IHRoaXMuY2xhc2hUaW1lTGVmdCxcbiAgICAgIHBsYWNlZEl0ZW1zOiB0aGlzLnBsYWNlZEl0ZW1zLFxuICAgICAgaG92ZXJlZFJpbmc6IHRoaXMuaG92ZXJlZFJpbmcsXG4gICAgICBkcmFnZ2luZ0l0ZW1JZDogdGhpcy5kcmFnZ2luZ0l0ZW1JZCxcbiAgICAgIGRyYWdYOiB0aGlzLmRyYWdYLFxuICAgICAgZHJhZ1k6IHRoaXMuZHJhZ1ksXG4gICAgICBzZWxlY3RlZEl0ZW1JZDogdGhpcy5zZWxlY3RlZEl0ZW1JZCxcbiAgICAgIHR1dG9yaWFsVGFyZ2V0UmluZzogdGhpcy5nZXRUdXRvcmlhbFRhcmdldFJpbmcoKSxcbiAgICAgIHR1dG9yaWFsVGFyZ2V0TGFiZWw6IHRoaXMuZ2V0VHV0b3JpYWxUYXJnZXRMYWJlbCgpLFxuICAgICAgcGFydGljbGVzOiB0aGlzLnBhcnRpY2xlcyxcbiAgICAgIGZlZWRiYWNrczogdGhpcy5mZWVkYmFja3MsXG4gICAgICByaXBwbGVzOiB0aGlzLnJpcHBsZXMsXG4gICAgICBpbnNwZWN0ZWRJdGVtSWQ6IHRoaXMuaW5zcGVjdGVkSXRlbUlkLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0RnJhbWVNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gKG5vdyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMDtcbiAgICAgIHRoaXMubGFzdEZyYW1lTXMgPSBub3c7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1VJKCk6IHZvaWQge1xuICAgIHRoaXMudWkuc3luYyh7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbGV2ZWw6IHRoaXMuY3VycmVudExldmVsLFxuICAgICAgbGV2ZWxJbmRleDogdGhpcy5sZXZlbEluZGV4LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzdGFyczogdGhpcy5zdGFycyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBhY3RpdmVTY2hlbWE6IHRoaXMuYWN0aXZlU2NoZW1hLFxuICAgICAgcmVtYWluaW5nSXRlbXM6IHRoaXMucmVtYWluaW5nSXRlbXMsXG4gICAgICBwbGFjZWRDb3VudDogdGhpcy5wbGFjZWRJdGVtcy5sZW5ndGgsXG4gICAgICB0b3RhbENvdW50OiB0aGlzLmN1cnJlbnRMZXZlbC5pdGVtcy5sZW5ndGgsXG4gICAgICBzZWxlY3RlZEl0ZW1JZDogdGhpcy5zZWxlY3RlZEl0ZW1JZCxcbiAgICAgIHR1dG9yaWFsSGlnaGxpZ2h0SXRlbUlkOiB0aGlzLmdldFR1dG9yaWFsSGlnaGxpZ2h0SXRlbUlkKCksXG4gICAgICB0dXRvcmlhbEhpbnRUZXh0OiB0aGlzLmdldFR1dG9yaWFsSGludFRleHQoKSxcbiAgICAgIGxhc3RGZWVkYmFja0Jhbm5lcjogdGhpcy5sYXN0RmVlZGJhY2tCYW5uZXIsXG4gICAgICBhY3RpdmVDb25jZXB0OiB0aGlzLmFjdGl2ZUNvbmNlcHQsXG4gICAgICBvcGVuTW9kYWw6IHRoaXMub3Blbk1vZGFsLFxuICAgICAgY2xhc2hBY3RpdmU6IHRoaXMuY2xhc2hBY3RpdmUsXG4gICAgICBjbGFzaFRpbWVMZWZ0OiB0aGlzLmNsYXNoVGltZUxlZnQsXG4gICAgICBjbGFzaER1cmF0aW9uOiB0aGlzLmNsYXNoRHVyYXRpb24sXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBzYXZlRGF0YTogdGhpcy5zYXZlRGF0YSxcbiAgICAgIG1hcHBpbmdMb2c6IHRoaXMubWFwcGluZ0xvZyxcbiAgICAgIGxldmVsU3RhcnNFYXJuZWQ6IHRoaXMubGV2ZWxTdGFyc0Vhcm5lZCxcbiAgICAgIGxldmVsQWNjdXJhY3lQY3Q6IHRoaXMubGV2ZWxBY2N1cmFjeVBjdCxcbiAgICAgIGVuZGxlc3NNb2RlOiB0aGlzLmVuZGxlc3NNb2RlLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlKCk6IEdhbWVIYW5kbGVTdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHN0YXJzOiB0aGlzLnN0YXJzLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICBsZXZlbElkOiB0aGlzLmN1cnJlbnRMZXZlbC5pZCxcbiAgICAgIGFjdGl2ZVNjaGVtYTogdGhpcy5hY3RpdmVTY2hlbWEsXG4gICAgICBwbGFjZWRDb3VudDogdGhpcy5wbGFjZWRJdGVtcy5sZW5ndGgsXG4gICAgICB0b3RhbENvdW50OiB0aGlzLmN1cnJlbnRMZXZlbC5pdGVtcy5sZW5ndGgsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgY2xhc2hBY3RpdmU6IHRoaXMuY2xhc2hBY3RpdmUsXG4gICAgICBjbGFzaFRpbWVMZWZ0OiBNYXRoLnJvdW5kKHRoaXMuY2xhc2hUaW1lTGVmdCAqIDEwKSAvIDEwLFxuICAgICAgbW9kYWxPcGVuOiB0aGlzLmFjdGl2ZUNvbmNlcHQgPz8gdGhpcy5vcGVuTW9kYWwsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLnJlbmRlcmVyLmdlb20uY3gpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMucmVuZGVyZXIuZ2VvbS5jeSksXG4gICAgICAgIHNlbGVjdGVkSXRlbUlkOiB0aGlzLnNlbGVjdGVkSXRlbUlkLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZUhhbmRsZSgpOiBHYW1lSGFuZGxlIHtcbiAgICBjb25zdCBnYW1lUmVmID0gdGhpcztcbiAgICByZXR1cm4ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gZ2FtZVJlZi5nZXRTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6ICgpID0+IHRoaXMuaGFuZGxlU3RhcnRHYW1lKGZhbHNlKSxcbiAgICAgIGRpc21pc3NNb2RhbDogKCkgPT4gdGhpcy5kaXNtaXNzTW9kYWwoKSxcbiAgICAgIHBsYWNlSXRlbU9uUmluZzogKGl0ZW1JZDogc3RyaW5nLCByaW5nOiBSaW5nSW5kZXgpID0+IHRoaXMucGxhY2VJdGVtT25SaW5nKGl0ZW1JZCwgcmluZyksXG4gICAgICB0b2dnbGVTY2hlbWE6ICgpID0+IHRoaXMudG9nZ2xlU2NoZW1hKCksXG4gICAgICBvcGVuVG9vbDogKHRvb2wpID0+IHRoaXMub3BlblRvb2xNb2RhbCh0b29sKSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXApO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5oYW5kbGVQb2ludGVyVXApO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duKTtcbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmU/LigpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgRnV6enlSYWRhckdhbWUgfSBmcm9tICcuL2dhbWUnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgd2l0aCBmYWxsYmFjayBmb250cyBpZiBmb250IGxvYWRpbmcgZmFpbHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmFkYXItY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICBpZiAoIWNhbnZhcyB8fCAhdWlSb290KSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNyYWRhci1jYW52YXMgb3IgI3VpLXJvb3QgZWxlbWVudHMnKTtcbiAgfVxuXG4gIGNvbnN0IGdhbWUgPSBuZXcgRnV6enlSYWRhckdhbWUoY2FudmFzLCB1aVJvb3QpO1xuICB3aW5kb3cuZ2FtZSA9IGdhbWUuY3JlYXRlSGFuZGxlKCk7XG59XG5cbmlmIChkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnbG9hZGluZycpIHtcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgICB2b2lkIGJvb3RzdHJhcCgpO1xuICB9KTtcbn0gZWxzZSB7XG4gIHZvaWQgYm9vdHN0cmFwKCk7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDtBQW9CQSxXQUFTLDZCQUNQLE1BQ0EsU0FDTTtBQUNOLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLHdCQUFrQixRQUFRLEtBQUssSUFBSTtBQUFBLElBQ3JDLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELGlCQUFXLENBQUMsR0FBRyxDQUFDLEtBQUssT0FBTyxRQUFRLElBQStCLEdBQUc7QUFDcEUsWUFBSSxNQUFNLE9BQVcsbUJBQWtCLEdBQUcsQ0FBQztBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxzQkFDYixNQUNBLFNBQ2U7QUFDZixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZixZQUFNLFVBQVUsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNuQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxZQUFNLFFBQVE7QUFBQSxRQUNaLE9BQU8sUUFBUSxJQUErQixFQUMzQyxPQUFPLENBQUMsQ0FBQyxFQUFFLENBQUMsTUFBTSxNQUFNLE1BQVMsRUFDakMsSUFBSSxDQUFDLENBQUMsR0FBRyxDQUFDLE1BQU0sVUFBVSxHQUFHLENBQUMsQ0FBQztBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFPTyxXQUFTLGlCQUNkLFVBQ0EsVUFBMkIsQ0FBQyxHQUNoQjtBQUNaLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLGNBQWMsQ0FBQyxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDekQsYUFBTyxRQUFRLFdBQVcsT0FBTyxXQUFXO0FBQzFDLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxZQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxnQkFBTSxzQkFBc0IsTUFBTSxPQUFPO0FBQ3pDLGlCQUFPO0FBQUEsUUFDVDtBQUlBLHFDQUE2QixNQUFNLE9BQU87QUFDMUMsZUFBTztBQUFBLE1BQ1QsR0FBRyxPQUFPO0FBQUEsSUFDWjtBQUVBLFFBQUksV0FBVztBQUNmLFVBQU0sTUFBTSxPQUFPLFdBQW1CO0FBQ3BDLFVBQUksU0FBVTtBQUNkLFVBQUk7QUFDRixjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsY0FBTSxzQkFBc0IsTUFBTSxPQUFPO0FBQUEsTUFDM0MsU0FBUyxPQUFPO0FBQ2QsZ0JBQVEsTUFBTSx3QkFBd0IsS0FBSztBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLGVBQWUsRUFBQyxRQUFRLE1BQU0sT0FBTTtBQUMxQyxVQUFNLE1BQU8sV0FBcUM7QUFDbEQsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFNBQUs7QUFBQSxNQUNIO0FBQUEsTUFDQSxNQUFNO0FBQ0osWUFBSSxLQUFLLG9CQUFvQixTQUFVLE1BQUssSUFBSSxrQkFBa0I7QUFBQSxNQUNwRTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQ0EsU0FBSyxpQkFBaUIsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsWUFBWTtBQUUxRSxVQUFNLGNBQWMsUUFBUSxjQUFjO0FBQzFDLFFBQUksUUFBK0M7QUFDbkQsUUFBSSxPQUFPLFNBQVMsV0FBVyxLQUFLLGNBQWMsR0FBRztBQUNuRCxZQUFNLFlBQVksS0FBSyxJQUFJLEtBQU0sV0FBVztBQUM1QyxjQUFRLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFNBQVM7QUFBQSxJQUMzRDtBQUVBLFdBQU8sTUFBTTtBQUNYLGlCQUFXO0FBQ1gsWUFBTSxNQUFNO0FBQ1osVUFBSSxVQUFVLEtBQU0sZUFBYyxLQUFLO0FBQUEsSUFDekM7QUFBQSxFQUNGOzs7QUN2TUEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDMWJPLE1BQU0sWUFVVDtBQUFBLElBQ0YsR0FBRztBQUFBLE1BQ0QsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBLEdBQUc7QUFBQSxNQUNELE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQSxHQUFHO0FBQUEsTUFDRCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osTUFBTTtBQUFBLElBQ1I7QUFBQSxFQUNGO0FBRU8sTUFBTSxVQUF1QztBQUFBLElBQ2xELFVBQVU7QUFBQSxNQUNSLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxXQUFXO0FBQUEsTUFDVCxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsVUFBVTtBQUFBLE1BQ1IsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsYUFBYTtBQUFBLE1BQ2IsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBLGtCQUFrQjtBQUFBLE1BQ2hCLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxxQkFBcUI7QUFBQSxNQUNuQixJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsSUFDZjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFdBQWtEO0FBQUEsSUFDN0QsV0FBVztBQUFBLE1BQ1QsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sWUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLE1BQ0YscUJBQ0U7QUFBQSxNQUNGLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxnQkFBZ0I7QUFBQSxNQUNkLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFlBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxNQUNGLHFCQUNFO0FBQUEsTUFDRixhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsYUFBYTtBQUFBLE1BQ1gsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sWUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLE1BQ0YscUJBQ0U7QUFBQSxNQUNGLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxhQUFhO0FBQUEsTUFDWCxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixZQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsTUFDRixxQkFDRTtBQUFBLE1BQ0YsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFlBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxNQUNGLHFCQUNFO0FBQUEsTUFDRixhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsY0FBYztBQUFBLE1BQ1osSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sWUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLE1BQ0YscUJBQ0U7QUFBQSxNQUNGLGFBQWE7QUFBQSxJQUNmO0FBQUEsRUFDRjtBQUVPLE1BQU0sUUFBaUM7QUFBQTtBQUFBLElBRTVDLE9BQU87QUFBQSxNQUNMLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxjQUFjLG1CQUFtQixTQUFTLG1CQUFtQjtBQUFBLE1BQ3RFLFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxjQUFjLGtCQUFrQixVQUFVLFdBQVc7QUFBQSxNQUM5RCxTQUFTLEVBQUUsVUFBVSxFQUFFO0FBQUEsTUFDdkIsY0FBYztBQUFBLFFBQ1osVUFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsY0FBYyxrQkFBa0IsZ0JBQWdCLFdBQVc7QUFBQSxNQUNwRSxTQUFTLEVBQUUsVUFBVSxFQUFFO0FBQUEsTUFDdkIsY0FBYztBQUFBLFFBQ1osVUFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQUEsSUFDQSxNQUFNO0FBQUEsTUFDSixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsaUJBQWlCLGVBQWUsYUFBYSxXQUFXO0FBQUEsTUFDakUsU0FBUyxFQUFFLFVBQVUsRUFBRTtBQUFBLE1BQ3ZCLGNBQWM7QUFBQSxRQUNaLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsU0FBUztBQUFBLE1BQ1AsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLGNBQWMsYUFBYSxhQUFhLFdBQVc7QUFBQSxNQUM1RCxTQUFTLEVBQUUsVUFBVSxFQUFFO0FBQUEsTUFDdkIsY0FBYztBQUFBLFFBQ1osVUFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQUEsSUFDQSxTQUFTO0FBQUEsTUFDUCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsY0FBYyxrQkFBa0IsbUJBQW1CLFdBQVc7QUFBQSxNQUN2RSxTQUFTLEVBQUUsVUFBVSxFQUFFO0FBQUEsTUFDdkIsY0FBYztBQUFBLFFBQ1osVUFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQUEsSUFDQSxLQUFLO0FBQUEsTUFDSCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsa0JBQWtCLGtCQUFrQixnQkFBZ0IsU0FBUztBQUFBLE1BQ3RFLFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQTtBQUFBLElBR0EsT0FBTztBQUFBLE1BQ0wsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLGVBQWUscUJBQXFCLGlCQUFpQixhQUFhO0FBQUEsTUFDM0UsU0FBUyxFQUFFLFVBQVUsRUFBRTtBQUFBLE1BQ3ZCLGNBQWM7QUFBQSxRQUNaLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsTUFBTTtBQUFBLE1BQ0osSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLHFCQUFxQixzQkFBc0IsZ0JBQWdCO0FBQUEsTUFDcEUsU0FBUyxFQUFFLFVBQVUsRUFBRTtBQUFBLE1BQ3ZCLGNBQWM7QUFBQSxRQUNaLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsT0FBTztBQUFBLE1BQ0wsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLGdCQUFnQixhQUFhLGFBQWEsWUFBWTtBQUFBLE1BQy9ELFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLE9BQU87QUFBQSxNQUNMLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxhQUFhLGVBQWUsV0FBVztBQUFBLE1BQ2hELFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxXQUFXLG9CQUFvQixnQkFBZ0I7QUFBQSxNQUN4RCxTQUFTLEVBQUUsVUFBVSxFQUFFO0FBQUEsTUFDdkIsY0FBYztBQUFBLFFBQ1osVUFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQUEsSUFDQSxTQUFTO0FBQUEsTUFDUCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsZUFBZSxpQkFBaUIsa0JBQWtCO0FBQUEsTUFDM0QsU0FBUyxFQUFFLFVBQVUsRUFBRTtBQUFBLE1BQ3ZCLGNBQWM7QUFBQSxRQUNaLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsTUFBTTtBQUFBLE1BQ0osSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLHFCQUFxQixlQUFlLGdCQUFnQjtBQUFBLE1BQzdELFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQTtBQUFBLElBR0EsS0FBSztBQUFBLE1BQ0gsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLFlBQVksa0JBQWtCLHNCQUFzQixhQUFhO0FBQUEsTUFDMUUsU0FBUyxFQUFFLFVBQVUsRUFBRTtBQUFBLE1BQ3ZCLGNBQWM7QUFBQSxRQUNaLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsS0FBSztBQUFBLE1BQ0gsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLG1CQUFtQixrQkFBa0IsaUJBQWlCO0FBQUEsTUFDL0QsU0FBUyxFQUFFLFVBQVUsRUFBRTtBQUFBLE1BQ3ZCLGNBQWM7QUFBQSxRQUNaLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsU0FBUztBQUFBLE1BQ1AsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLFlBQVksaUJBQWlCLGtCQUFrQjtBQUFBLE1BQ3hELFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxnQkFBZ0IsZUFBZSxzQkFBc0I7QUFBQSxNQUM5RCxTQUFTLEVBQUUsVUFBVSxFQUFFO0FBQUEsTUFDdkIsY0FBYztBQUFBLFFBQ1osVUFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQUEsSUFDQSxZQUFZO0FBQUEsTUFDVixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsa0JBQWtCLGVBQWUscUJBQXFCO0FBQUEsTUFDL0QsU0FBUyxFQUFFLFVBQVUsRUFBRTtBQUFBLE1BQ3ZCLGNBQWM7QUFBQSxRQUNaLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsV0FBVztBQUFBLE1BQ1QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLG9CQUFvQixhQUFhLGtCQUFrQjtBQUFBLE1BQzVELFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxvQkFBb0Isb0JBQW9CLG1CQUFtQjtBQUFBLE1BQ3BFLFNBQVMsRUFBRSxVQUFVLEVBQUU7QUFBQSxNQUN2QixjQUFjO0FBQUEsUUFDWixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQTtBQUFBLElBR0EsT0FBTztBQUFBLE1BQ0wsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLGlCQUFpQixnQkFBZ0Isb0JBQW9CO0FBQUEsTUFDOUQsU0FBUyxFQUFFLFdBQVcsR0FBRyxVQUFVLEVBQUU7QUFBQSxNQUNyQyxjQUFjO0FBQUEsUUFDWixXQUFXO0FBQUEsUUFDWCxVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxlQUFlLGlCQUFpQixpQkFBaUI7QUFBQSxNQUMxRCxTQUFTLEVBQUUsV0FBVyxHQUFHLFVBQVUsRUFBRTtBQUFBLE1BQ3JDLGNBQWM7QUFBQSxRQUNaLFdBQVc7QUFBQSxRQUNYLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsWUFBWTtBQUFBLE1BQ1YsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLGlCQUFpQixvQkFBb0IsMkJBQTJCO0FBQUEsTUFDekUsU0FBUyxFQUFFLFdBQVcsR0FBRyxVQUFVLEVBQUU7QUFBQSxNQUNyQyxjQUFjO0FBQUEsUUFDWixXQUFXO0FBQUEsUUFDWCxVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxxQkFBcUIscUJBQXFCLGVBQWU7QUFBQSxNQUNsRSxTQUFTLEVBQUUsV0FBVyxHQUFHLFVBQVUsRUFBRTtBQUFBLE1BQ3JDLGNBQWM7QUFBQSxRQUNaLFdBQVc7QUFBQSxRQUNYLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBLElBQ0EsU0FBUztBQUFBLE1BQ1AsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sUUFBUSxDQUFDLGdCQUFnQixtQkFBbUIscUJBQXFCO0FBQUEsTUFDakUsU0FBUyxFQUFFLFdBQVcsR0FBRyxVQUFVLEVBQUU7QUFBQSxNQUNyQyxjQUFjO0FBQUEsUUFDWixXQUFXO0FBQUEsUUFDWCxVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFVBQVU7QUFBQSxNQUNSLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxpQkFBaUIscUJBQXFCLG9CQUFvQjtBQUFBLE1BQ25FLFNBQVMsRUFBRSxXQUFXLEdBQUcsVUFBVSxFQUFFO0FBQUEsTUFDckMsY0FBYztBQUFBLFFBQ1osV0FBVztBQUFBLFFBQ1gsVUFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsZ0JBQWdCLHFCQUFxQixvQkFBb0I7QUFBQSxNQUNsRSxTQUFTLEVBQUUsV0FBVyxHQUFHLFVBQVUsRUFBRTtBQUFBLE1BQ3JDLGNBQWM7QUFBQSxRQUNaLFdBQVc7QUFBQSxRQUNYLFVBQVU7QUFBQSxNQUNaO0FBQUEsSUFDRjtBQUFBO0FBQUEsSUFHQSxlQUFlO0FBQUEsTUFDYixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsb0JBQW9CLG1CQUFtQixnQkFBZ0I7QUFBQSxNQUNoRSxTQUFTLEVBQUUsa0JBQWtCLEdBQUcscUJBQXFCLEVBQUU7QUFBQSxNQUN2RCxjQUFjO0FBQUEsUUFDWixrQkFBa0I7QUFBQSxRQUNsQixxQkFBcUI7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxvQkFBb0Isb0JBQW9CLFVBQVU7QUFBQSxNQUMzRCxTQUFTLEVBQUUsa0JBQWtCLEdBQUcscUJBQXFCLEVBQUU7QUFBQSxNQUN2RCxjQUFjO0FBQUEsUUFDWixrQkFBa0I7QUFBQSxRQUNsQixxQkFBcUI7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxxQkFBcUIsWUFBWSxlQUFlO0FBQUEsTUFDekQsU0FBUyxFQUFFLGtCQUFrQixHQUFHLHFCQUFxQixFQUFFO0FBQUEsTUFDdkQsY0FBYztBQUFBLFFBQ1osa0JBQWtCO0FBQUEsUUFDbEIscUJBQXFCO0FBQUEsTUFDdkI7QUFBQSxJQUNGO0FBQUEsSUFDQSxNQUFNO0FBQUEsTUFDSixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixRQUFRLENBQUMsbUJBQW1CLGtCQUFrQixnQkFBZ0I7QUFBQSxNQUM5RCxTQUFTLEVBQUUsa0JBQWtCLEdBQUcscUJBQXFCLEVBQUU7QUFBQSxNQUN2RCxjQUFjO0FBQUEsUUFDWixrQkFBa0I7QUFBQSxRQUNsQixxQkFBcUI7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxpQkFBaUIscUJBQXFCLGVBQWU7QUFBQSxNQUM5RCxTQUFTLEVBQUUsa0JBQWtCLEdBQUcscUJBQXFCLEVBQUU7QUFBQSxNQUN2RCxjQUFjO0FBQUEsUUFDWixrQkFBa0I7QUFBQSxRQUNsQixxQkFBcUI7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxJQUNBLE9BQU87QUFBQSxNQUNMLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFFBQVEsQ0FBQyxtQkFBbUIsY0FBYyxjQUFjO0FBQUEsTUFDeEQsU0FBUyxFQUFFLGtCQUFrQixHQUFHLHFCQUFxQixFQUFFO0FBQUEsTUFDdkQsY0FBYztBQUFBLFFBQ1osa0JBQWtCO0FBQUEsUUFDbEIscUJBQXFCO0FBQUEsTUFDdkI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVPLE1BQU0sU0FBcUI7QUFBQSxJQUNoQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2Ysa0JBQWtCLENBQUMsVUFBVTtBQUFBLE1BQzdCLE9BQU8sQ0FBQyxTQUFTLFdBQVcsT0FBTyxXQUFXLFNBQVMsUUFBUSxTQUFTO0FBQUEsTUFDeEUsYUFBYTtBQUFBLE1BQ2IsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2Ysa0JBQWtCLENBQUMsVUFBVTtBQUFBLE1BQzdCLE9BQU8sQ0FBQyxTQUFTLFFBQVEsU0FBUyxTQUFTLFdBQVcsV0FBVyxNQUFNO0FBQUEsTUFDdkUsYUFBYTtBQUFBLE1BQ2IsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2Ysa0JBQWtCLENBQUMsVUFBVTtBQUFBLE1BQzdCLE9BQU8sQ0FBQyxPQUFPLE9BQU8sV0FBVyxZQUFZLGNBQWMsYUFBYSxVQUFVO0FBQUEsTUFDbEYsYUFBYTtBQUFBLE1BQ2IsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2Ysa0JBQWtCLENBQUMsYUFBYSxVQUFVO0FBQUEsTUFDMUMsT0FBTyxDQUFDLFNBQVMsVUFBVSxZQUFZLGNBQWMsV0FBVyxVQUFVLFFBQVE7QUFBQSxNQUNsRixhQUFhO0FBQUEsTUFDYixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxlQUFlO0FBQUEsTUFDZixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixrQkFBa0IsQ0FBQyxvQkFBb0IscUJBQXFCO0FBQUEsTUFDNUQsT0FBTyxDQUFDLGlCQUFpQixVQUFVLFVBQVUsUUFBUSxXQUFXLE9BQU87QUFBQSxNQUN2RSxjQUFjO0FBQUEsTUFDZCxtQkFBbUI7QUFBQSxNQUNuQixjQUFjLENBQUMsb0JBQW9CLHFCQUFxQjtBQUFBLElBQzFEO0FBQUEsRUFDRjtBQUVPLE1BQU0saUJBQTBFO0FBQUEsSUFDckY7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFNBQVM7QUFBQSxJQUNYO0FBQUEsRUFDRjs7O0FDdnJCQSxNQUFNLE1BQU07QUFFWixXQUFTLE9BQU8sS0FBK0IsR0FBVyxHQUFXLEdBQVcsTUFBYyxTQUFTLE1BQVk7QUFDakgsUUFBSSxVQUFVO0FBQ2QsUUFBSSxJQUFJLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDL0IsUUFBSSxZQUFZO0FBQ2hCLFFBQUksS0FBSztBQUNULFFBQUksUUFBUTtBQUNWLFVBQUksY0FBYztBQUNsQixVQUFJLE9BQU87QUFBQSxJQUNiO0FBQUEsRUFDRjtBQUVBLFdBQVMsVUFDUCxLQUNBLEdBQ0EsR0FDQSxHQUNBLEdBQ0EsR0FDQSxNQUNBLFNBQVMsTUFDSDtBQUNOLFFBQUksVUFBVTtBQUNkLFFBQUksVUFBVSxHQUFHLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDM0IsUUFBSSxZQUFZO0FBQ2hCLFFBQUksS0FBSztBQUNULFFBQUksUUFBUTtBQUNWLFVBQUksY0FBYztBQUNsQixVQUFJLE9BQU87QUFBQSxJQUNiO0FBQUEsRUFDRjtBQUVPLFdBQVMsYUFDZCxLQUNBLFFBQ0EsSUFDQSxJQUNBLE1BQ007QUFDTixRQUFJLEtBQUs7QUFDVCxRQUFJLFVBQVUsSUFBSSxFQUFFO0FBQ3BCLFVBQU0sSUFBSSxPQUFPO0FBQ2pCLFFBQUksTUFBTSxHQUFHLENBQUM7QUFDZCxRQUFJLFlBQVk7QUFDaEIsUUFBSSxXQUFXO0FBQ2YsUUFBSSxVQUFVO0FBQ2QsUUFBSSxjQUFjO0FBRWxCLFlBQVEsUUFBUTtBQUFBLE1BQ2QsS0FBSyxTQUFTO0FBRVosWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxLQUFLLENBQUM7QUFDakIsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksT0FBTyxLQUFLLEVBQUU7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTyxHQUFHLEVBQUU7QUFDaEIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLEdBQUcsR0FBRyxJQUFJLElBQUksT0FBTyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQy9DLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLFFBQVEsR0FBRyxHQUFHLElBQUksS0FBSyxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDL0MsWUFBSSxLQUFLO0FBRVQsZUFBTyxLQUFLLElBQUksSUFBSSxHQUFHLFNBQVM7QUFFaEMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLGVBQU8sS0FBSyxJQUFJLEtBQUssR0FBRyxXQUFXLEtBQUs7QUFDeEMsZUFBTyxLQUFLLE1BQU0sS0FBSyxLQUFLLEtBQUssS0FBSztBQUN0QztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssV0FBVztBQUVkLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxDQUFDO0FBQ2pCLFlBQUksT0FBTyxLQUFLLEVBQUU7QUFDbEIsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLE9BQU8sSUFBSSxDQUFDO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLFFBQVEsR0FBRyxHQUFHLElBQUksSUFBSSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDOUMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxJQUFJLEdBQUcsR0FBRyxLQUFLLE9BQU8sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNoRCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxlQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssU0FBUztBQUVsQyxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQ1gsZUFBTyxLQUFLLE1BQU0sTUFBTSxLQUFLLEtBQUssS0FBSztBQUN2QztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssU0FBUztBQUVaLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksaUJBQWlCLEtBQUssS0FBSyxHQUFHLEVBQUU7QUFDcEMsWUFBSSxpQkFBaUIsSUFBSSxLQUFLLElBQUksRUFBRTtBQUNwQyxZQUFJLGlCQUFpQixJQUFJLElBQUksR0FBRyxDQUFDO0FBQ2pDLFlBQUksaUJBQWlCLEtBQUssSUFBSSxLQUFLLEVBQUU7QUFDckMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsZUFBTyxLQUFLLEdBQUcsSUFBSSxLQUFLLFNBQVM7QUFFakMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxHQUFHLEVBQUU7QUFDaEIsWUFBSSxpQkFBaUIsSUFBSSxJQUFJLElBQUksRUFBRTtBQUNuQyxZQUFJLE9BQU8sR0FBRyxFQUFFO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUNYLGVBQU8sS0FBSyxHQUFHLEtBQUssS0FBSyxLQUFLLEtBQUs7QUFDbkM7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLFFBQVE7QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzVDLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLFFBQVEsSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDOUMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsZUFBTyxLQUFLLElBQUksSUFBSSxHQUFHLFNBQVM7QUFFaEMsa0JBQVUsS0FBSyxJQUFJLElBQUksSUFBSSxLQUFLLEtBQUssU0FBUztBQUM5QyxlQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssS0FBSyxLQUFLO0FBRXBDLFlBQUksY0FBYztBQUNsQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksaUJBQWlCLEtBQUssSUFBSSxHQUFHLEVBQUU7QUFDbkMsWUFBSSxpQkFBaUIsSUFBSSxJQUFJLElBQUksRUFBRTtBQUNuQyxZQUFJLE9BQU87QUFDWDtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssV0FBVztBQUVkLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxJQUFJLENBQUM7QUFDaEIsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLElBQUksR0FBRyxJQUFJLElBQUksTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQy9DLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLGVBQU8sS0FBSyxLQUFLLEdBQUcsR0FBRyxTQUFTO0FBRWhDLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksaUJBQWlCLElBQUksS0FBSyxJQUFJLEdBQUc7QUFDckMsWUFBSSxPQUFPO0FBQ1gsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUVoQixlQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUztBQUNuQyxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksR0FBRztBQUNsQixZQUFJLE9BQU8sSUFBSSxHQUFHO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEdBQUc7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQ1gsZUFBTyxLQUFLLE1BQU0sS0FBSyxLQUFLLEtBQUssS0FBSztBQUN0QztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssV0FBVztBQUVkLGtCQUFVLEtBQUssS0FBSyxJQUFJLEdBQUcsR0FBRyxLQUFLLFNBQVM7QUFDNUMsa0JBQVUsS0FBSyxHQUFHLElBQUksR0FBRyxHQUFHLEtBQUssU0FBUztBQUUxQyxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLEdBQUcsR0FBRyxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzNDLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLFFBQVEsR0FBRyxHQUFHLEdBQUcsSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDMUMsWUFBSSxLQUFLO0FBRVQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxLQUFLLEdBQUcsR0FBRyxJQUFJLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMvQyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVU7QUFDZCxZQUFJLFFBQVEsSUFBSSxHQUFHLEdBQUcsSUFBSSxPQUFPLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDL0MsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sR0FBRyxFQUFFO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUNYLGVBQU8sS0FBSyxJQUFJLEtBQUssS0FBSyxXQUFXLEtBQUs7QUFDMUMsZUFBTyxLQUFLLEdBQUcsS0FBSyxLQUFLLFdBQVcsS0FBSztBQUN6QztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssT0FBTztBQUVWLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxFQUFFO0FBQ2hCLFlBQUksaUJBQWlCLEtBQUssS0FBSyxLQUFLLEVBQUU7QUFDdEMsWUFBSSxpQkFBaUIsS0FBSyxHQUFHLEtBQUssQ0FBQztBQUNuQyxZQUFJLGlCQUFpQixLQUFLLEdBQUcsSUFBSSxDQUFDO0FBQ2xDLFlBQUksT0FBTyxHQUFHLENBQUM7QUFDZixZQUFJLGlCQUFpQixJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQ2pDLFlBQUksaUJBQWlCLElBQUksR0FBRyxJQUFJLEVBQUU7QUFDbEMsWUFBSSxpQkFBaUIsSUFBSSxLQUFLLEdBQUcsRUFBRTtBQUNuQyxZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sSUFBSSxHQUFHO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEdBQUc7QUFDbEIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sR0FBRyxHQUFHO0FBQ2pCLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsZUFBTyxLQUFLLEdBQUcsSUFBSSxLQUFLLFNBQVM7QUFDakMsZUFBTyxLQUFLLElBQUksSUFBSSxLQUFLLFdBQVcsS0FBSztBQUN6QyxlQUFPLEtBQUssR0FBRyxJQUFJLEtBQUssV0FBVyxLQUFLO0FBQ3hDO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxTQUFTO0FBRVosWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssQ0FBQztBQUNqQixZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksT0FBTyxJQUFJLENBQUM7QUFDaEIsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sS0FBSyxHQUFHO0FBQ25CLFlBQUksT0FBTyxLQUFLLENBQUM7QUFDakIsWUFBSSxPQUFPO0FBRVgsa0JBQVUsS0FBSyxLQUFLLEtBQUssSUFBSSxJQUFJLEdBQUcsU0FBUztBQUU3QyxrQkFBVSxLQUFLLEtBQUssR0FBRyxJQUFJLEdBQUcsR0FBRyxTQUFTO0FBQzFDO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxRQUFRO0FBRVgsa0JBQVUsS0FBSyxLQUFLLEtBQUssSUFBSSxJQUFJLEdBQUcsU0FBUztBQUU3QyxrQkFBVSxLQUFLLEtBQUssR0FBRyxJQUFJLElBQUksR0FBRyxTQUFTO0FBQzNDLGtCQUFVLEtBQUssR0FBRyxHQUFHLElBQUksSUFBSSxHQUFHLFNBQVM7QUFFekMsa0JBQVUsS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJLEdBQUcsU0FBUztBQUMzQyxrQkFBVSxLQUFLLElBQUksSUFBSSxHQUFHLElBQUksR0FBRyxTQUFTO0FBRTFDLGtCQUFVLEtBQUssS0FBSyxJQUFJLEdBQUcsR0FBRyxHQUFHLFNBQVM7QUFDMUMsa0JBQVUsS0FBSyxJQUFJLElBQUksR0FBRyxHQUFHLEdBQUcsU0FBUztBQUN6QztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssU0FBUztBQUVaLGtCQUFVLEtBQUssS0FBSyxJQUFJLEdBQUcsSUFBSSxLQUFLLFNBQVM7QUFDN0Msa0JBQVUsS0FBSyxJQUFJLElBQUksR0FBRyxJQUFJLEtBQUssU0FBUztBQUU1QyxrQkFBVSxLQUFLLEtBQUssSUFBSSxJQUFJLEdBQUcsR0FBRyxTQUFTO0FBQzNDO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxTQUFTO0FBRVosWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPO0FBRVgsa0JBQVUsS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssU0FBUztBQUM5QztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssV0FBVztBQUNkLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksaUJBQWlCLEtBQUssSUFBSSxLQUFLLEdBQUc7QUFDdEMsWUFBSSxpQkFBaUIsR0FBRyxLQUFLLElBQUksR0FBRztBQUNwQyxZQUFJLGlCQUFpQixJQUFJLElBQUksSUFBSSxFQUFFO0FBQ25DLFlBQUksaUJBQWlCLEdBQUcsSUFBSSxLQUFLLEVBQUU7QUFDbkMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLGlCQUFpQixHQUFHLEdBQUcsSUFBSSxFQUFFO0FBQ2pDLFlBQUksT0FBTztBQUNYO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxXQUFXO0FBQ2QsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxLQUFLLEVBQUU7QUFDbEIsWUFBSSxpQkFBaUIsR0FBRyxLQUFLLElBQUksRUFBRTtBQUNuQyxZQUFJLGlCQUFpQixJQUFJLEdBQUcsSUFBSSxFQUFFO0FBQ2xDLFlBQUksaUJBQWlCLEdBQUcsSUFBSSxLQUFLLEVBQUU7QUFDbkMsWUFBSSxpQkFBaUIsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUNwQyxZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxlQUFPLEtBQUssR0FBRyxHQUFHLEtBQUssU0FBUztBQUNoQztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssUUFBUTtBQUVYLGtCQUFVLEtBQUssS0FBSyxJQUFJLElBQUksR0FBRyxHQUFHLFNBQVM7QUFFM0MsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sSUFBSSxDQUFDO0FBQ2hCLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxPQUFPO0FBRVgsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxPQUFPLElBQUksR0FBRztBQUNsQixZQUFJLE9BQU8sSUFBSSxDQUFDO0FBQ2hCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxjQUFjO0FBQ2xCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxJQUFJLENBQUM7QUFDaEIsWUFBSSxPQUFPLElBQUksQ0FBQztBQUNoQixZQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU87QUFDWDtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssT0FBTztBQUVWLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxDQUFDO0FBQ2pCLFlBQUksT0FBTyxLQUFLLEdBQUc7QUFDbkIsWUFBSSxPQUFPLElBQUksR0FBRztBQUNsQixZQUFJLE9BQU8sSUFBSSxDQUFDO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLGtCQUFVLEtBQUssS0FBSyxJQUFJLElBQUksSUFBSSxHQUFHLFNBQVM7QUFFNUMsZUFBTyxLQUFLLEtBQUssSUFBSSxLQUFLLFNBQVM7QUFDbkMsZUFBTyxLQUFLLElBQUksSUFBSSxLQUFLLFNBQVM7QUFDbEMsZUFBTyxLQUFLLEtBQUssSUFBSSxLQUFLLFdBQVcsS0FBSztBQUMxQyxlQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssV0FBVyxLQUFLO0FBQ3pDO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxPQUFPO0FBQ1Ysa0JBQVUsS0FBSyxLQUFLLEtBQUssSUFBSSxJQUFJLEdBQUcsU0FBUztBQUU3QyxrQkFBVSxLQUFLLEtBQUssSUFBSSxJQUFJLEdBQUcsR0FBRyxTQUFTO0FBQzNDLGtCQUFVLEtBQUssSUFBSSxJQUFJLElBQUksR0FBRyxHQUFHLFNBQVM7QUFDMUMsa0JBQVUsS0FBSyxHQUFHLElBQUksSUFBSSxHQUFHLEdBQUcsU0FBUztBQUV6QyxlQUFPLEtBQUssS0FBSyxJQUFJLEdBQUcsU0FBUztBQUNqQyxlQUFPLEtBQUssSUFBSSxJQUFJLEdBQUcsU0FBUztBQUNoQztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssV0FBVztBQUVkLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDcEMsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksSUFBSSxLQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbkMsWUFBSSxPQUFPO0FBRVgsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTyxLQUFLLEVBQUU7QUFDbEIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU87QUFFWCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sR0FBRyxHQUFHO0FBQ2pCLFlBQUksT0FBTyxJQUFJLEdBQUc7QUFDbEIsWUFBSSxPQUFPO0FBQ1g7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLFlBQVk7QUFDZixZQUFJLFlBQVk7QUFFaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sS0FBSyxHQUFHO0FBQ25CLFlBQUksT0FBTyxJQUFJLEdBQUc7QUFDbEIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTyxLQUFLLEVBQUU7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxHQUFHLEdBQUcsSUFBSSxLQUFLLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUM1QyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLE9BQU8sS0FBSyxHQUFHO0FBQ25CLFlBQUksT0FBTyxLQUFLLEdBQUc7QUFDbkIsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFDWDtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssY0FBYztBQUVqQixrQkFBVSxLQUFLLEtBQUssSUFBSSxJQUFJLEdBQUcsS0FBSyxTQUFTO0FBRTdDLGVBQU8sS0FBSyxLQUFLLElBQUksR0FBRyxTQUFTO0FBQ2pDLGVBQU8sS0FBSyxJQUFJLElBQUksR0FBRyxTQUFTO0FBQ2hDO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxhQUFhO0FBRWhCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLE9BQU8sR0FBRyxHQUFHO0FBQ2pCLFlBQUksT0FBTztBQUVYLGtCQUFVLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLFNBQVM7QUFFNUMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxHQUFHLEdBQUcsSUFBSSxJQUFJLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMzQyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxlQUFPLEtBQUssSUFBSSxHQUFHLEdBQUcsU0FBUztBQUMvQixlQUFPLEtBQUssR0FBRyxHQUFHLEdBQUcsU0FBUztBQUM5QixlQUFPLEtBQUssSUFBSSxHQUFHLEdBQUcsU0FBUztBQUMvQjtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssWUFBWTtBQUVmLGtCQUFVLEtBQUssS0FBSyxLQUFLLElBQUksSUFBSSxHQUFHLFNBQVM7QUFFN0Msa0JBQVUsS0FBSyxLQUFLLEtBQUssSUFBSSxJQUFJLEdBQUcsU0FBUztBQUM3QyxrQkFBVSxLQUFLLEdBQUcsS0FBSyxJQUFJLElBQUksR0FBRyxTQUFTO0FBRTNDLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sSUFBSSxHQUFHO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEdBQUc7QUFDbEIsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLE9BQU8sR0FBRyxHQUFHO0FBQ2pCLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1Q7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLFNBQVM7QUFFWixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxHQUFHO0FBQ2pCLFlBQUksaUJBQWlCLEdBQUcsS0FBSyxHQUFHLEdBQUc7QUFDbkMsWUFBSSxPQUFPO0FBQ1gsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxHQUFHLEtBQUssR0FBRyxLQUFLLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNoRCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLGNBQWMsSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDekMsWUFBSSxjQUFjLElBQUksSUFBSSxHQUFHLElBQUksR0FBRyxFQUFFO0FBQ3RDLFlBQUksY0FBYyxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssRUFBRTtBQUMxQyxZQUFJLGNBQWMsS0FBSyxJQUFJLEtBQUssS0FBSyxHQUFHLEdBQUc7QUFDM0MsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxjQUFjO0FBQ2xCLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxJQUFJLElBQUksR0FBRyxLQUFLLEtBQUssS0FBSyxLQUFLLEtBQUssSUFBSTtBQUNoRCxZQUFJLE9BQU87QUFDWDtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssVUFBVTtBQUNiLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxHQUFHO0FBQ25CLFlBQUksaUJBQWlCLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDbkMsWUFBSSxpQkFBaUIsSUFBSSxJQUFJLEtBQUssRUFBRTtBQUNwQyxZQUFJLGlCQUFpQixLQUFLLEdBQUcsS0FBSyxHQUFHO0FBQ3JDLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLGVBQU8sS0FBSyxLQUFLLEtBQUssS0FBSyxTQUFTO0FBQ3BDO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxjQUFjO0FBRWpCLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksaUJBQWlCLEdBQUcsS0FBSyxJQUFJLEVBQUU7QUFDbkMsWUFBSSxpQkFBaUIsSUFBSSxJQUFJLEdBQUcsRUFBRTtBQUNsQyxZQUFJLGlCQUFpQixLQUFLLElBQUksS0FBSyxFQUFFO0FBQ3JDLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEdBQUc7QUFDbEIsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLE9BQU8sR0FBRyxHQUFHO0FBQ2pCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxjQUFNLFFBQVE7QUFBQSxVQUNaLENBQUMsSUFBSSxDQUFDO0FBQUEsVUFDTixDQUFDLEdBQUcsQ0FBQztBQUFBLFVBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxVQUNMLENBQUMsSUFBSSxFQUFFO0FBQUEsVUFDUCxDQUFDLEdBQUcsRUFBRTtBQUFBLFVBQ04sQ0FBQyxHQUFHLEVBQUU7QUFBQSxRQUNSO0FBQ0EsbUJBQVcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxPQUFPO0FBQzVCLGlCQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssV0FBVyxLQUFLO0FBQUEsUUFDM0M7QUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssVUFBVTtBQUViLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLFFBQVEsR0FBRyxHQUFHLElBQUksSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDM0MsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLE9BQU8sSUFBSSxHQUFHO0FBQ2xCLFlBQUksT0FBTyxHQUFHLEVBQUU7QUFDaEIsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLE9BQU8sR0FBRyxFQUFFO0FBQ2hCLFlBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sS0FBSyxHQUFHO0FBQ25CLFlBQUksT0FBTyxJQUFJLEdBQUc7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQ1g7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLFdBQVc7QUFFZCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLGNBQWMsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLEVBQUU7QUFDeEMsWUFBSSxjQUFjLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxFQUFFO0FBQzFDLFlBQUksY0FBYyxLQUFLLEdBQUcsS0FBSyxLQUFLLEdBQUcsR0FBRztBQUMxQyxZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLEdBQUcsR0FBRyxNQUFNLE1BQU0sR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQy9DLFlBQUksS0FBSztBQUVULGVBQU8sS0FBSyxHQUFHLEdBQUcsS0FBSyxTQUFTO0FBQ2hDO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxZQUFZO0FBQ2YsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPLEtBQUs7QUFDaEIsa0JBQVUsS0FBSyxLQUFLLElBQUksSUFBSSxJQUFJLEdBQUcsU0FBUztBQUU1QyxZQUFJLGNBQWM7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTyxLQUFLLENBQUM7QUFDakIsWUFBSSxPQUFPLElBQUksQ0FBQztBQUNoQixZQUFJLE9BQU87QUFDWCxZQUFJLFFBQVE7QUFDWjtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssVUFBVTtBQUNiLFlBQUksS0FBSztBQUNULFlBQUksT0FBTyxJQUFJO0FBQ2YsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxJQUFJLEdBQUcsSUFBSSxLQUFLLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUM3QyxZQUFJLFFBQVEsR0FBRyxHQUFHLElBQUksS0FBSyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDNUMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBQ1o7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLGlCQUFpQjtBQUVwQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsa0JBQVUsS0FBSyxLQUFLLEdBQUcsSUFBSSxLQUFLLEdBQUcsU0FBUztBQUM1QyxrQkFBVSxLQUFLLEtBQUssSUFBSSxJQUFJLEtBQUssR0FBRyxTQUFTO0FBRTdDLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxDQUFDO0FBQ2pCLFlBQUksT0FBTyxJQUFJLENBQUM7QUFDaEIsWUFBSSxPQUFPLEdBQUcsR0FBRztBQUNqQixZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxHQUFHO0FBQ2pCLFlBQUksT0FBTyxHQUFHLEdBQUc7QUFDakIsWUFBSSxPQUFPO0FBQ1gsZUFBTyxLQUFLLEdBQUcsS0FBSyxLQUFLLFNBQVM7QUFDbEM7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLFVBQVU7QUFFYixrQkFBVSxLQUFLLEtBQUssR0FBRyxJQUFJLEdBQUcsR0FBRyxTQUFTO0FBRTFDLGtCQUFVLEtBQUssS0FBSyxHQUFHLElBQUksS0FBSyxLQUFLLFNBQVM7QUFFOUMsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxDQUFDO0FBQ2pCLFlBQUksaUJBQWlCLEtBQUssSUFBSSxHQUFHLENBQUM7QUFDbEMsWUFBSSxpQkFBaUIsSUFBSSxHQUFHLElBQUksQ0FBQztBQUNqQyxZQUFJLE9BQU87QUFDWCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBRWhCLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksR0FBRyxHQUFHLElBQUksS0FBSyxJQUFJLENBQUM7QUFDNUIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsZUFBTyxLQUFLLElBQUksSUFBSSxLQUFLLFdBQVcsS0FBSztBQUN6QyxlQUFPLEtBQUssR0FBRyxLQUFLLEtBQUssV0FBVyxLQUFLO0FBQ3pDLGVBQU8sS0FBSyxHQUFHLElBQUksS0FBSyxXQUFXLEtBQUs7QUFDeEM7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLFVBQVU7QUFDYixZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU8sS0FBSztBQUVoQixrQkFBVSxLQUFLLEtBQUssSUFBSSxJQUFJLElBQUksR0FBRyxTQUFTO0FBRTVDLGtCQUFVLEtBQUssS0FBSyxLQUFLLElBQUksSUFBSSxHQUFHLFNBQVM7QUFFN0MsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLGlCQUFTLElBQUksS0FBSyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQ2pDLGNBQUksT0FBTyxHQUFHLElBQUksT0FBTyxJQUFJLEtBQUssRUFBRTtBQUFBLFFBQ3RDO0FBQ0EsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBQ1o7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLFFBQVE7QUFFWCxlQUFPLEtBQUssS0FBSyxJQUFJLEdBQUcsU0FBUztBQUNqQyxlQUFPLEtBQUssR0FBRyxJQUFJLEdBQUcsU0FBUztBQUMvQixlQUFPLEtBQUssSUFBSSxJQUFJLEdBQUcsU0FBUztBQUVoQyxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUssSUFBSSxDQUFDO0FBQzdCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUNYO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxXQUFXO0FBQ2QsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPLEtBQUs7QUFDaEIsa0JBQVUsS0FBSyxLQUFLLEtBQUssSUFBSSxJQUFJLElBQUksU0FBUztBQUU5QyxrQkFBVSxLQUFLLEtBQUssS0FBSyxJQUFJLElBQUksR0FBRyxTQUFTO0FBQzdDLFlBQUksUUFBUTtBQUNaO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxTQUFTO0FBRVosWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxLQUFLLEdBQUc7QUFDbkIsWUFBSSxpQkFBaUIsR0FBRyxLQUFLLElBQUksR0FBRztBQUNwQyxZQUFJLE9BQU8sR0FBRyxFQUFFO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFlBQUksaUJBQWlCLEdBQUcsS0FBSyxJQUFJLEVBQUU7QUFDbkMsWUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFFWCxlQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssU0FBUztBQUNsQyxlQUFPLEtBQUssR0FBRyxJQUFJLEtBQUssU0FBUztBQUNqQyxlQUFPLEtBQUssR0FBRyxHQUFHLEtBQUssU0FBUztBQUNoQztBQUFBLE1BQ0Y7QUFBQSxNQUVBLFNBQVM7QUFDUCxlQUFPLEtBQUssR0FBRyxHQUFHLElBQUksU0FBUztBQUMvQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsUUFBSSxRQUFRO0FBQUEsRUFDZDtBQUVBLE1BQU0sZUFBZSxvQkFBSSxJQUFvQjtBQUV0QyxXQUFTLGVBQWUsUUFBZ0IsT0FBTyxJQUFZO0FBQ2hFLFVBQU0sTUFBTSxHQUFHLE1BQU0sSUFBSSxJQUFJO0FBQzdCLFVBQU0sU0FBUyxhQUFhLElBQUksR0FBRztBQUNuQyxRQUFJLE9BQVEsUUFBTztBQUNuQixVQUFNLFNBQVMsU0FBUyxjQUFjLFFBQVE7QUFDOUMsV0FBTyxRQUFRO0FBQ2YsV0FBTyxTQUFTO0FBQ2hCLFVBQU0sTUFBTSxPQUFPLFdBQVcsSUFBSTtBQUNsQyxRQUFJLEtBQUs7QUFDUCxtQkFBYSxLQUFLLFFBQVEsT0FBTyxHQUFHLE9BQU8sR0FBRyxPQUFPLElBQUk7QUFBQSxJQUMzRDtBQUNBLFVBQU0sTUFBTSxPQUFPLFVBQVUsV0FBVztBQUN4QyxpQkFBYSxJQUFJLEtBQUssR0FBRztBQUN6QixXQUFPO0FBQUEsRUFDVDs7O0FDajJCQSxNQUFNLGlCQUFtRCxDQUFDLE1BQU0sTUFBTSxNQUFNLENBQUc7QUFFeEUsV0FBUyxxQkFBcUIsT0FBZSxRQUErQjtBQUNqRixVQUFNLGFBQWEsVUFBVSxRQUFRO0FBQ3JDLFFBQUksWUFBWTtBQUVkLFlBQU0sU0FBUztBQUNmLFlBQU0sWUFBWTtBQUNsQixZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssU0FBUyxTQUFTLFNBQVM7QUFDeEQsWUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLFFBQVEsRUFBRTtBQUN2QyxZQUFNLGNBQWMsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLFNBQVMsTUFBTSxTQUFTLElBQUksQ0FBQztBQUN2RSxZQUFNLEtBQUssUUFBUTtBQUNuQixZQUFNLEtBQUssU0FBUyxTQUFTO0FBQzdCLGFBQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLFdBQVc7QUFBQSxVQUNULGNBQWMsZUFBZSxDQUFDO0FBQUEsVUFDOUIsY0FBYyxlQUFlLENBQUM7QUFBQSxVQUM5QixjQUFjLGVBQWUsQ0FBQztBQUFBLFVBQzlCLGNBQWMsZUFBZSxDQUFDO0FBQUEsUUFDaEM7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLElBQ0YsT0FBTztBQUVMLFlBQU0sV0FBVyxTQUFTO0FBQzFCLFlBQU0sU0FBUyxXQUFXLEtBQUs7QUFDL0IsWUFBTSxZQUFZLFdBQVcsS0FBSztBQUNsQyxZQUFNLGNBQWMsUUFBUSxNQUFNLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSSxJQUFJO0FBQ2hFLFlBQU0sVUFBVTtBQUNoQixZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssUUFBUSxjQUFjLE9BQU87QUFDMUQsWUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLFNBQVMsU0FBUyxTQUFTO0FBQ3hELFlBQU0sY0FBYyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksU0FBUyxNQUFNLFNBQVMsTUFBTSxHQUFHLENBQUM7QUFDNUUsWUFBTSxLQUFLLFVBQVUsU0FBUztBQUM5QixZQUFNLEtBQUssU0FBUyxTQUFTO0FBQzdCLGFBQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLFdBQVc7QUFBQSxVQUNULGNBQWMsZUFBZSxDQUFDO0FBQUEsVUFDOUIsY0FBYyxlQUFlLENBQUM7QUFBQSxVQUM5QixjQUFjLGVBQWUsQ0FBQztBQUFBLFVBQzlCLGNBQWMsZUFBZSxDQUFDO0FBQUEsUUFDaEM7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRU8sV0FBUyxlQUFlLE1BQXFCLEdBQVcsR0FBNkI7QUFDMUYsVUFBTSxLQUFLLElBQUksS0FBSztBQUNwQixVQUFNLEtBQUssSUFBSSxLQUFLO0FBQ3BCLFVBQU0sT0FBTyxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQzlCLFFBQUksT0FBTyxLQUFLLGNBQWMsS0FBTSxRQUFPO0FBQzNDLFFBQUksUUFBUSxLQUFLLFVBQVUsQ0FBQyxFQUFHLFFBQU87QUFDdEMsUUFBSSxRQUFRLEtBQUssVUFBVSxDQUFDLEVBQUcsUUFBTztBQUN0QyxRQUFJLFFBQVEsS0FBSyxVQUFVLENBQUMsRUFBRyxRQUFPO0FBQ3RDLFdBQU87QUFBQSxFQUNUO0FBRU8sV0FBUyxxQkFBcUIsTUFBeUI7QUFDNUQsVUFBTSxRQUFRLFNBQVMsSUFBSSxPQUFPLGVBQWUsT0FBTyxDQUFDO0FBQ3pELFVBQU0sUUFBUSxlQUFlLE9BQU8sQ0FBQztBQUNyQyxZQUFRLFFBQVEsU0FBUztBQUFBLEVBQzNCO0FBRUEsV0FBUyxjQUNQLEtBQ0EsR0FDQSxHQUNBLEdBQ0EsS0FDQSxNQUNBLFFBQ007QUFDTixRQUFJLEtBQUs7QUFDVCxRQUFJLFVBQVUsR0FBRyxDQUFDO0FBQ2xCLFFBQUksT0FBTyxHQUFHO0FBQ2QsUUFBSSxVQUFVO0FBQ2QsYUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsWUFBTSxNQUFNLElBQUksTUFBTSxJQUFJLElBQUksSUFBSTtBQUNsQyxZQUFNLElBQUssSUFBSSxLQUFLLEtBQU0sSUFBSSxLQUFLLEtBQUs7QUFDeEMsWUFBTSxLQUFLLEtBQUssSUFBSSxDQUFDLElBQUk7QUFDekIsWUFBTSxLQUFLLEtBQUssSUFBSSxDQUFDLElBQUk7QUFDekIsVUFBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLElBQUksRUFBRTtBQUFBLFVBQ3pCLEtBQUksT0FBTyxJQUFJLEVBQUU7QUFBQSxJQUN4QjtBQUNBLFFBQUksVUFBVTtBQUNkLFFBQUksWUFBWTtBQUNoQixRQUFJLEtBQUs7QUFDVCxRQUFJLFFBQVE7QUFDVixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUFBLElBQ2I7QUFDQSxRQUFJLFFBQVE7QUFBQSxFQUNkO0FBRU8sTUFBTSxnQkFBTixNQUFvQjtBQUFBLElBQ2pCO0FBQUEsSUFDQTtBQUFBLElBQ0QsUUFBUTtBQUFBLElBQ1IsU0FBUztBQUFBLElBQ1QsT0FBc0IscUJBQXFCLE1BQU0sR0FBRztBQUFBLElBRTNELFlBQVksUUFBMkI7QUFDckMsV0FBSyxTQUFTO0FBQ2QsWUFBTSxNQUFNLE9BQU8sV0FBVyxJQUFJO0FBQ2xDLFVBQUksQ0FBQyxLQUFLO0FBQ1IsY0FBTSxJQUFJLE1BQU0scUNBQXFDO0FBQUEsTUFDdkQ7QUFDQSxXQUFLLE1BQU07QUFDWCxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFTyxTQUFlO0FBQ3BCLFlBQU0sTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ3BELFdBQUssUUFBUSxPQUFPO0FBQ3BCLFdBQUssU0FBUyxPQUFPO0FBQ3JCLFdBQUssT0FBTyxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLFFBQVEsR0FBRyxDQUFDO0FBQzVELFdBQUssT0FBTyxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLFNBQVMsR0FBRyxDQUFDO0FBQzlELFdBQUssT0FBTyxNQUFNLFFBQVEsR0FBRyxLQUFLLEtBQUs7QUFDdkMsV0FBSyxPQUFPLE1BQU0sU0FBUyxHQUFHLEtBQUssTUFBTTtBQUN6QyxXQUFLLElBQUksYUFBYSxLQUFLLEdBQUcsR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUMxQyxXQUFLLE9BQU8scUJBQXFCLEtBQUssT0FBTyxLQUFLLE1BQU07QUFBQSxJQUMxRDtBQUFBLElBRU8sT0FBTyxNQUE0QjtBQUN4QyxZQUFNLE1BQU0sS0FBSztBQUNqQixZQUFNLEVBQUUsT0FBTyxRQUFRLEtBQUssSUFBSTtBQUdoQyxVQUFJLFlBQVksS0FBSyxjQUFjLFlBQVk7QUFDL0MsVUFBSSxTQUFTLEdBQUcsR0FBRyxPQUFPLE1BQU07QUFHaEMsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjLEtBQUssY0FBYyw2QkFBNkI7QUFDbEUsVUFBSSxZQUFZO0FBQ2hCLFlBQU0sT0FBTztBQUNiLFVBQUksVUFBVTtBQUNkLGVBQVMsSUFBSyxLQUFLLEtBQUssTUFBTyxJQUFJLE9BQU8sS0FBSyxNQUFNO0FBQ25ELFlBQUksT0FBTyxHQUFHLENBQUM7QUFDZixZQUFJLE9BQU8sR0FBRyxNQUFNO0FBQUEsTUFDdEI7QUFDQSxlQUFTLElBQUssS0FBSyxLQUFLLE1BQU8sSUFBSSxRQUFRLEtBQUssTUFBTTtBQUNwRCxZQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsWUFBSSxPQUFPLE9BQU8sQ0FBQztBQUFBLE1BQ3JCO0FBQ0EsVUFBSSxPQUFPO0FBQ1gsVUFBSSxRQUFRO0FBR1osVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxjQUFjLElBQUksR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMvRCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksYUFBYTtBQUNqQixVQUFJLGdCQUFnQjtBQUNwQixVQUFJLEtBQUs7QUFDVCxVQUFJLFFBQVE7QUFHWixZQUFNLFlBQVksUUFBUSxLQUFLLFlBQVk7QUFDM0MsVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxjQUFjLElBQUksR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMvRCxVQUFJLGNBQWMsS0FBSyxjQUFjLFlBQVksVUFBVTtBQUMzRCxVQUFJLFlBQVksS0FBSyxjQUFjLElBQUk7QUFDdkMsVUFBSSxPQUFPO0FBR1gsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixjQUFNLElBQUssSUFBSSxLQUFLLEtBQUssSUFBSztBQUM5QixjQUFNLFFBQVEsSUFBSSxNQUFNO0FBQ3hCLGNBQU0sS0FBSyxLQUFLLGNBQWM7QUFDOUIsY0FBTSxLQUFLLEtBQUssZUFBZSxRQUFRLEtBQUs7QUFDNUMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssS0FBSyxLQUFLLElBQUksQ0FBQyxJQUFJLElBQUksS0FBSyxLQUFLLEtBQUssSUFBSSxDQUFDLElBQUksRUFBRTtBQUNqRSxZQUFJLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxDQUFDLElBQUksSUFBSSxLQUFLLEtBQUssS0FBSyxJQUFJLENBQUMsSUFBSSxFQUFFO0FBQ2pFLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFDQSxVQUFJLFFBQVE7QUFHWixlQUFTLE9BQU8sR0FBZ0IsUUFBUSxHQUFHLE9BQVEsT0FBTyxHQUFpQjtBQUN6RSxjQUFNLElBQUksS0FBSyxVQUFVLE9BQU8sQ0FBQztBQUNqQyxjQUFNLE9BQU8sVUFBVSxJQUFJO0FBQzNCLGNBQU0sWUFBWSxLQUFLLGdCQUFnQixTQUFTLEtBQUssbUJBQW1CLFFBQVEsS0FBSyxtQkFBbUI7QUFDeEcsWUFBSSxLQUFLO0FBQ1QsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzNDLFlBQUksWUFBWSxLQUFLO0FBQ3JCLFlBQUksS0FBSztBQUVULFlBQUksV0FBVztBQUNiLGNBQUksWUFBWTtBQUNoQixjQUFJLEtBQUs7QUFBQSxRQUNYO0FBRUEsWUFBSSxjQUFjLFlBQVksS0FBSyxTQUFTLEdBQUcsS0FBSyxNQUFNO0FBQzFELFlBQUksWUFBWSxZQUFZLE1BQU07QUFDbEMsWUFBSSxTQUFTLEtBQUssQ0FBQyxXQUFXO0FBQzVCLGNBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQUEsUUFDeEI7QUFDQSxZQUFJLE9BQU87QUFDWCxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBR0EsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLElBQUssSUFBSSxLQUFLLEtBQU07QUFDMUIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssS0FBSyxLQUFLLElBQUksQ0FBQyxJQUFJLEtBQUssVUFBVSxDQUFDLEdBQUcsS0FBSyxLQUFLLEtBQUssSUFBSSxDQUFDLElBQUksS0FBSyxVQUFVLENBQUMsQ0FBQztBQUMvRixZQUFJLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxDQUFDLElBQUksS0FBSyxhQUFhLEtBQUssS0FBSyxLQUFLLElBQUksQ0FBQyxJQUFJLEtBQUssV0FBVztBQUM3RixZQUFJLE9BQU87QUFBQSxNQUNiO0FBQ0EsVUFBSSxRQUFRO0FBR1osVUFBSSxLQUFLO0FBQ1QsWUFBTSxhQUFjLEtBQUssUUFBUSxLQUFLLGNBQWMsTUFBTSxTQUFVLEtBQUssS0FBSztBQUM5RSxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxJQUFJLEtBQUssRUFBRTtBQUMzQixVQUFJLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxLQUFLLGFBQWEsYUFBYSxNQUFNLFVBQVU7QUFDekUsVUFBSSxVQUFVO0FBQ2QsWUFBTSxPQUFPLElBQUkscUJBQXFCLEtBQUssSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssV0FBVztBQUM3RixVQUFJLEtBQUssYUFBYTtBQUNwQixhQUFLLGFBQWEsR0FBRywwQkFBMEI7QUFDL0MsYUFBSyxhQUFhLEdBQUcsMEJBQTBCO0FBQUEsTUFDakQsT0FBTztBQUNMLGFBQUssYUFBYSxHQUFHLEdBQUcsVUFBVSxXQUFXLElBQUk7QUFDakQsYUFBSyxhQUFhLEdBQUcsR0FBRyxVQUFVLFdBQVcsSUFBSTtBQUFBLE1BQ25EO0FBQ0EsVUFBSSxZQUFZO0FBQ2hCLFVBQUksS0FBSztBQUNULFVBQUksUUFBUTtBQUdaLGlCQUFXLE9BQU8sS0FBSyxTQUFTO0FBQzlCLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxJQUFJLElBQUksT0FBTyxJQUFJLE9BQU87QUFDcEQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxRQUFRLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDcEQsWUFBSSxjQUFjLElBQUk7QUFDdEIsWUFBSSxjQUFjLFFBQVE7QUFDMUIsWUFBSSxZQUFZLE1BQU0sUUFBUTtBQUM5QixZQUFJLE9BQU87QUFDWCxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBR0EsWUFBTSxZQUFZLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLEtBQUssY0FBYyxHQUFHLENBQUM7QUFDdkUsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLHVCQUF1QixNQUFNO0FBQ2pFLGNBQU0sUUFBUSxLQUFLO0FBQ25CLGNBQU0sT0FBTyxVQUFVLElBQUksS0FBSyxVQUFVLENBQUMsSUFBSSxPQUFPLHFCQUFxQixLQUFLLElBQUksS0FBSztBQUN6RixjQUFNLFFBQVEsTUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLE9BQU8sR0FBRztBQUNsRCxZQUFJLEtBQUs7QUFDVCxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDOUMsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWSxNQUFNLFFBQVE7QUFDOUIsWUFBSSxZQUFZLENBQUMsSUFBSSxDQUFDLENBQUM7QUFDdkIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUdBLFVBQUksS0FBSztBQUNULFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFHbkIsVUFBSSxPQUFPLE9BQU8sS0FBSyxNQUFNLEtBQUssU0FBUyxDQUFDO0FBQzVDLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsS0FBSyxhQUFhLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxTQUFTO0FBQy9ELFVBQUksT0FBTyxPQUFPLEtBQUssTUFBTSxNQUFNLFNBQVMsQ0FBQztBQUM3QyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLGFBQWEsS0FBSyxJQUFJLEtBQUssS0FBSyxLQUFLLFNBQVM7QUFHM0QsWUFBTSxhQUF1RDtBQUFBLFFBQzNELEVBQUUsTUFBTSxHQUFHLE1BQU0sVUFBVTtBQUFBLFFBQzNCLEVBQUUsTUFBTSxHQUFHLE1BQU0sVUFBVTtBQUFBLFFBQzNCLEVBQUUsTUFBTSxHQUFHLE1BQU0sYUFBYTtBQUFBLE1BQ2hDO0FBQ0EsaUJBQVcsUUFBUSxZQUFZO0FBQzdCLGNBQU0sT0FBTyxxQkFBcUIsS0FBSyxJQUFJLElBQUksS0FBSztBQUNwRCxjQUFNLEtBQUssS0FBSyxLQUFLO0FBQ3JCLGNBQU0sT0FBTyxVQUFVLEtBQUssSUFBSTtBQUNoQyxZQUFJLE9BQU8sT0FBTyxLQUFLLE1BQU0sT0FBTyxTQUFTLENBQUM7QUFDOUMsY0FBTSxLQUFLLElBQUksWUFBWSxLQUFLLElBQUksRUFBRTtBQUV0QyxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxVQUFVLEtBQUssS0FBSyxLQUFLLElBQUksR0FBRyxLQUFLLEdBQUcsS0FBSyxJQUFJLElBQUksQ0FBQztBQUMxRCxZQUFJLEtBQUs7QUFDVCxZQUFJLFlBQVksS0FBSztBQUNyQixZQUFJLFNBQVMsS0FBSyxNQUFNLEtBQUssSUFBSSxLQUFLLEdBQUc7QUFBQSxNQUMzQztBQUNBLFVBQUksUUFBUTtBQUdaLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyx1QkFBdUIsUUFBUSxLQUFLLHFCQUFxQjtBQUM3RixjQUFNLFFBQVEsS0FBSztBQUNuQixjQUFNLE9BQU8sVUFBVSxJQUFJLEtBQUssVUFBVSxDQUFDLElBQUksT0FBTyxxQkFBcUIsS0FBSyxJQUFJLEtBQUs7QUFDekYsY0FBTSxTQUFTLEtBQUssTUFBTSxVQUFVLElBQUksS0FBSztBQUM3QyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU8sT0FBTyxLQUFLLE1BQU0sS0FBSyxTQUFTLENBQUM7QUFDNUMsY0FBTSxJQUFJLElBQUksWUFBWSxLQUFLLG1CQUFtQixFQUFFLFFBQVE7QUFDNUQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksVUFBVSxLQUFLLEtBQUssSUFBSSxHQUFHLFNBQVMsSUFBSSxHQUFHLElBQUksRUFBRTtBQUNyRCxZQUFJLEtBQUs7QUFDVCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksZUFBZTtBQUNuQixZQUFJLFNBQVMsS0FBSyxxQkFBcUIsS0FBSyxJQUFJLE1BQU07QUFDdEQsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUdBLFVBQUksS0FBSyxXQUFXLFNBQVM7QUFDM0IsY0FBTSxXQUF3RTtBQUFBLFVBQzVFLEVBQUUsTUFBTSxTQUFTLE1BQU0sR0FBRyxXQUFXLElBQUk7QUFBQSxVQUN6QyxFQUFFLE1BQU0sU0FBUyxNQUFNLEdBQUcsV0FBVyxJQUFJO0FBQUEsVUFDekMsRUFBRSxNQUFNLFdBQVcsTUFBTSxHQUFHLFdBQVcsSUFBSTtBQUFBLFVBQzNDLEVBQUUsTUFBTSxPQUFPLE1BQU0sR0FBRyxXQUFXLElBQUk7QUFBQSxVQUN2QyxFQUFFLE1BQU0sVUFBVSxNQUFNLEdBQUcsV0FBVyxJQUFJO0FBQUEsVUFDMUMsRUFBRSxNQUFNLFVBQVUsTUFBTSxHQUFHLFdBQVcsSUFBSTtBQUFBLFFBQzVDO0FBQ0EsbUJBQVcsU0FBUyxVQUFVO0FBQzVCLGdCQUFNLElBQUksTUFBTSxZQUFZLEtBQUssUUFBUSxRQUFRLElBQUksTUFBTSxRQUFRO0FBQ25FLGdCQUFNLElBQUkscUJBQXFCLE1BQU0sSUFBSSxJQUFJLEtBQUs7QUFDbEQsZ0JBQU0sS0FBSyxLQUFLLEtBQUssS0FBSyxJQUFJLENBQUMsSUFBSTtBQUNuQyxnQkFBTSxLQUFLLEtBQUssS0FBSyxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQ25DLGdCQUFNLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxTQUFTO0FBQ3hDLGNBQUksS0FBSztBQUNULGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxJQUFJLElBQUksTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3BDLGNBQUksWUFBWTtBQUNoQixjQUFJLGNBQWM7QUFDbEIsY0FBSSxhQUFhO0FBQ2pCLGNBQUksS0FBSztBQUNULGNBQUksWUFBWTtBQUNoQixjQUFJLGNBQWMsVUFBVSxNQUFNLElBQUksRUFBRTtBQUN4QyxjQUFJLE9BQU87QUFDWCxjQUFJLFFBQVE7QUFDWix1QkFBYSxLQUFLLE1BQU0sTUFBTSxJQUFJLElBQUksT0FBTyxJQUFJO0FBQUEsUUFDbkQ7QUFBQSxNQUNGO0FBR0EsWUFBTSxZQUFZLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLEtBQUssY0FBYyxLQUFLLENBQUM7QUFDckUsaUJBQVcsS0FBSyxLQUFLLGFBQWE7QUFDaEMsY0FBTSxPQUFPLE1BQU0sRUFBRSxNQUFNO0FBQzNCLFlBQUksQ0FBQyxLQUFNO0FBQ1gsY0FBTSxLQUFLLEtBQUssS0FBSyxLQUFLLElBQUksRUFBRSxLQUFLLEtBQUssRUFBRSxhQUFhLEtBQUs7QUFDOUQsY0FBTSxLQUFLLEtBQUssS0FBSyxLQUFLLElBQUksRUFBRSxLQUFLLEtBQUssRUFBRSxhQUFhLEtBQUs7QUFFOUQsY0FBTSxTQUFTLEVBQUUsVUFBVSxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUUsVUFBVSxLQUFLLEVBQUUsSUFBSSxPQUFPO0FBQzFFLGNBQU0sSUFBSSxZQUFZO0FBQ3RCLGNBQU0sY0FBYyxLQUFLLG9CQUFvQixFQUFFO0FBRS9DLFlBQUksS0FBSztBQUNULFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2pDLFlBQUksWUFBWTtBQUNoQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxhQUFhLGNBQWMsS0FBSztBQUNwQyxZQUFJLGdCQUFnQjtBQUNwQixZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZLGNBQWMsTUFBTTtBQUNwQyxZQUFJLGNBQ0YsRUFBRSxTQUFTLGFBQWEsWUFBWSxFQUFFLFNBQVMsVUFBVSxZQUFZO0FBQ3ZFLFlBQUksT0FBTztBQUNYLFlBQUksUUFBUTtBQUVaLHFCQUFhLEtBQUssS0FBSyxNQUFNLElBQUksSUFBSSxJQUFJLElBQUk7QUFHN0MsWUFBSSxFQUFFLFNBQVMsWUFBWTtBQUN6Qix3QkFBYyxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLEtBQUssR0FBRyxXQUFXLFNBQVM7QUFBQSxRQUMvRTtBQUdBLFlBQUksS0FBSztBQUNULFlBQUksT0FBTyxPQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssTUFBTSxLQUFLLFNBQVMsQ0FBQyxDQUFDO0FBQzFELGNBQU0sS0FBSyxJQUFJLFlBQVksS0FBSyxJQUFJLEVBQUU7QUFDdEMsY0FBTSxPQUFPLEtBQUssSUFBSTtBQUN0QixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxVQUFVLEtBQUssS0FBSyxJQUFJLEdBQUcsT0FBTyxHQUFHLEtBQUssSUFBSSxJQUFJLENBQUM7QUFDdkQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxZQUFZO0FBQ2hCLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLEtBQUssTUFBTSxJQUFJLE9BQU8sR0FBRztBQUN0QyxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBR0EsVUFBSSxLQUFLLGdCQUFnQjtBQUN2QixjQUFNLE9BQU8sTUFBTSxLQUFLLGNBQWM7QUFDdEMsWUFBSSxNQUFNO0FBQ1IsZ0JBQU0sUUFBUSxZQUFZO0FBQzFCLGNBQUksS0FBSztBQUNULGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxLQUFLLE9BQU8sS0FBSyxPQUFPLE9BQU8sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNyRCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxjQUFjO0FBQ2xCLGNBQUksYUFBYTtBQUNqQixjQUFJLGdCQUFnQjtBQUNwQixjQUFJLEtBQUs7QUFDVCxjQUFJLGNBQWM7QUFDbEIsY0FBSSxZQUFZO0FBQ2hCLGNBQUksY0FBYyxLQUFLLGNBQWMsVUFBVSxLQUFLLFdBQVcsRUFBRSxTQUFTO0FBQzFFLGNBQUksT0FBTztBQUNYLGNBQUksUUFBUTtBQUNaLHVCQUFhLEtBQUssS0FBSyxNQUFNLEtBQUssT0FBTyxLQUFLLE9BQU8sUUFBUSxJQUFJO0FBR2pFLGNBQUksS0FBSyxhQUFhO0FBQ3BCLGtCQUFNLFFBQVEsVUFBVSxLQUFLLFdBQVc7QUFDeEMsa0JBQU0sUUFBUSxRQUFRLEtBQUssV0FBVyxLQUFLLE1BQU0sSUFBSTtBQUNyRCxnQkFBSSxLQUFLO0FBQ1QsZ0JBQUksT0FBTztBQUNYLGtCQUFNLEtBQUssSUFBSSxZQUFZLEtBQUssRUFBRTtBQUNsQyxrQkFBTSxLQUFLLEtBQUssUUFBUSxRQUFRO0FBQ2hDLGdCQUFJLFlBQVk7QUFDaEIsZ0JBQUksVUFBVTtBQUNkLGdCQUFJLFVBQVUsS0FBSyxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxFQUFFO0FBQ2hFLGdCQUFJLEtBQUs7QUFDVCxnQkFBSSxZQUFZO0FBQ2hCLGdCQUFJLFlBQVk7QUFDaEIsZ0JBQUksZUFBZTtBQUNuQixnQkFBSSxTQUFTLE9BQU8sS0FBSyxPQUFPLEVBQUU7QUFDbEMsZ0JBQUksUUFBUTtBQUFBLFVBQ2Q7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLGlCQUFXLE1BQU0sS0FBSyxXQUFXO0FBQy9CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxJQUFJLEdBQUcsT0FBTyxHQUFHLE9BQU87QUFDbEQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksR0FBRyxTQUFTLFFBQVE7QUFDdEIsd0JBQWMsS0FBSyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsTUFBTSxHQUFHLFVBQVUsR0FBRyxPQUFPLFNBQVM7QUFBQSxRQUMxRSxPQUFPO0FBQ0wsY0FBSSxVQUFVO0FBQ2QsY0FBSSxJQUFJLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDM0MsY0FBSSxZQUFZLEdBQUc7QUFDbkIsY0FBSSxLQUFLO0FBQUEsUUFDWDtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxpQkFBVyxNQUFNLEtBQUssV0FBVztBQUMvQixjQUFNLFdBQVcsR0FBRyxPQUFPLEdBQUc7QUFDOUIsY0FBTSxRQUFRLFdBQVcsTUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssV0FBVyxPQUFPLEdBQUc7QUFDekUsY0FBTSxRQUFRLFdBQVcsT0FBTyxNQUFPLFdBQVcsT0FBUSxPQUFPO0FBQ2pFLFlBQUksS0FBSztBQUNULFlBQUksVUFBVSxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQ3hCLFlBQUksTUFBTSxPQUFPLEtBQUs7QUFDdEIsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYztBQUNsQixZQUFJLFdBQVcsR0FBRyxNQUFNLEdBQUcsQ0FBQztBQUM1QixZQUFJLFlBQVksR0FBRztBQUNuQixZQUFJLFNBQVMsR0FBRyxNQUFNLEdBQUcsQ0FBQztBQUMxQixZQUFJLEdBQUcsU0FBUztBQUNkLGNBQUksT0FBTztBQUNYLGNBQUksV0FBVyxHQUFHLFNBQVMsR0FBRyxFQUFFO0FBQ2hDLGNBQUksWUFBWTtBQUNoQixjQUFJLFNBQVMsR0FBRyxTQUFTLEdBQUcsRUFBRTtBQUFBLFFBQ2hDO0FBQ0EsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNqZU8sTUFBTSxTQUFOLE1BQWE7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBO0FBQUEsSUFHQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUE7QUFBQSxJQUdBLGNBQWM7QUFBQSxJQUNkLGVBQWU7QUFBQSxJQUNmLGVBQWU7QUFBQSxJQUV2QixZQUFZLE1BQW1CLFdBQXdCO0FBQ3JELFdBQUssT0FBTztBQUNaLFdBQUssS0FBSztBQUNWLFdBQUssV0FBVztBQUFBLElBQ2xCO0FBQUEsSUFFUSxhQUFtQjtBQUN6QixXQUFLLEtBQUssWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBUXRCLFdBQUssZUFBZSxLQUFLLEtBQUssY0FBYyxnQkFBZ0I7QUFDNUQsV0FBSyxTQUFTLEtBQUssS0FBSyxjQUFjLFVBQVU7QUFDaEQsV0FBSyxjQUFjLEtBQUssS0FBSyxjQUFjLGVBQWU7QUFDMUQsV0FBSyxjQUFjLEtBQUssS0FBSyxjQUFjLGVBQWU7QUFDMUQsV0FBSyxZQUFZLEtBQUssS0FBSyxjQUFjLGFBQWE7QUFDdEQsV0FBSyxZQUFZLEtBQUssS0FBSyxjQUFjLGFBQWE7QUFBQSxJQUN4RDtBQUFBLElBRU8sS0FBSyxHQUFzQjtBQUNoQyxXQUFLLFVBQVUsQ0FBQztBQUNoQixXQUFLLFdBQVcsQ0FBQztBQUNqQixXQUFLLGdCQUFnQixDQUFDO0FBQ3RCLFdBQUssVUFBVSxDQUFDO0FBQ2hCLFdBQUssU0FBUyxDQUFDO0FBQ2YsV0FBSyxXQUFXLENBQUM7QUFBQSxJQUNuQjtBQUFBLElBRVEsVUFBVSxHQUFzQjtBQUN0QyxVQUFJLEVBQUUsV0FBVyxTQUFTO0FBQ3hCLGFBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QztBQUFBLE1BQ0Y7QUFDQSxXQUFLLGFBQWEsVUFBVSxPQUFPLFFBQVE7QUFDM0MsWUFBTSxjQUFjLEVBQUUsU0FBUyxxQkFBcUIsS0FBSyxFQUFFLFNBQVMsWUFBWTtBQUNoRixZQUFNLE1BQU0sR0FBRyxXQUFXLElBQUksRUFBRSxTQUFTLFNBQVMsSUFBSSxFQUFFLFNBQVMsVUFBVTtBQUMzRSxVQUFJLFFBQVEsS0FBSyxhQUFjO0FBQy9CLFdBQUssZUFBZTtBQUVwQixZQUFNLFVBQVUsT0FBTyxXQUFXLG1CQUFtQixFQUFFO0FBQ3ZELFdBQUssYUFBYSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLGNBZXBCLGNBQWMscUJBQXFCLGVBQWU7QUFBQTtBQUFBLFlBR3BELGNBQ0ksa0ZBQ0EsRUFDTjtBQUFBO0FBQUE7QUFBQSxZQUlFLFVBQ0ksb0VBQ0EsOERBQ047QUFBQTtBQUFBLFVBR0EsRUFBRSxTQUFTLFlBQVksSUFDbkIsaURBQWlELEVBQUUsU0FBUyxTQUFTLGdEQUFzQyxFQUFFLFNBQVMsVUFBVSxvQkFDaEksRUFDTjtBQUFBO0FBQUE7QUFJSixXQUFLLGFBQWEsY0FBYyxpQkFBaUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xGLGFBQUssR0FBRyxZQUFZLFdBQVc7QUFBQSxNQUNqQyxDQUFDO0FBQ0QsV0FBSyxhQUFhLGNBQWMsY0FBYyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDL0UsYUFBSyxHQUFHLFlBQVksS0FBSztBQUFBLE1BQzNCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxXQUFXLEdBQXNCO0FBQ3ZDLFVBQUksRUFBRSxXQUFXLFNBQVM7QUFDeEIsYUFBSyxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ2xDO0FBQUEsTUFDRjtBQUNBLFdBQUssT0FBTyxVQUFVLE9BQU8sUUFBUTtBQUNyQyxZQUFNLFNBQVMsUUFBUSxFQUFFLFlBQVk7QUFDckMsWUFBTSxnQkFBZ0IsRUFBRSxjQUNwQixVQUFVLEVBQUUsV0FBVyxLQUN2QixHQUFHLEVBQUUsV0FBVyxJQUFJLEVBQUUsVUFBVTtBQUVwQyxXQUFLLE9BQU8sWUFBWTtBQUFBO0FBQUE7QUFBQSxzQ0FHVSxFQUFFLGNBQWMsV0FBTSxPQUFPLEVBQUUsTUFBTSxNQUFNLEVBQUU7QUFBQSx1Q0FDNUMsRUFBRSxNQUFNLFdBQVc7QUFBQTtBQUFBLDhEQUVJLE9BQU8sV0FBVyxXQUFXLE9BQU8sV0FBVztBQUFBLGtCQUMzRixPQUFPLFNBQVM7QUFBQSxrQkFDaEIsT0FBTyxVQUFVO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLG1DQU1BLGFBQWE7QUFBQTtBQUFBO0FBQUE7QUFBQSxtQ0FJYixFQUFFLEtBQUs7QUFBQTtBQUFBO0FBQUEsMENBR0wsRUFBRSxLQUFLO0FBQUE7QUFBQSw2REFFaUIsRUFBRSxRQUFRLGlCQUFpQixZQUFZLFlBQVksRUFBRSxRQUFRLFdBQVcsTUFBTTtBQUFBLFlBQy9ILEVBQUUsUUFBUSxjQUFPLFdBQUk7QUFBQTtBQUFBO0FBQUE7QUFJN0IsV0FBSyxPQUFPLGNBQWMsV0FBVyxHQUFHLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLGFBQWEsQ0FBQztBQUFBLElBQ2hHO0FBQUEsSUFFUSxnQkFBZ0IsR0FBc0I7QUFDNUMsVUFBSSxFQUFFLFdBQVcsYUFBYSxDQUFDLEVBQUUsYUFBYTtBQUM1QyxhQUFLLFlBQVksVUFBVSxJQUFJLFFBQVE7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsV0FBSyxZQUFZLFVBQVUsT0FBTyxRQUFRO0FBQzFDLFlBQU0sU0FBUyxRQUFRLEVBQUUsWUFBWTtBQUNyQyxZQUFNLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQU0sRUFBRSxnQkFBZ0IsS0FBSyxJQUFJLEdBQUcsRUFBRSxhQUFhLElBQUssR0FBRyxDQUFDO0FBQzdGLFdBQUssWUFBWSxZQUFZO0FBQUE7QUFBQTtBQUFBLG1DQUdFLE9BQU8sU0FBUyxZQUFZLE9BQU8sS0FBSyxjQUFjLE9BQU8sV0FBVztBQUFBLG9DQUN2RSxLQUFLLEtBQUssRUFBRSxhQUFhLENBQUM7QUFBQTtBQUFBLG9FQUVNLEdBQUc7QUFBQTtBQUFBLElBRXJFO0FBQUEsSUFFUSxVQUFVLEdBQXNCO0FBQ3RDLFVBQUksRUFBRSxXQUFXLFdBQVc7QUFDMUIsYUFBSyxZQUFZLFVBQVUsSUFBSSxRQUFRO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFVBQUksRUFBRSxrQkFBa0I7QUFDdEIsYUFBSyxZQUFZLFVBQVUsT0FBTyxRQUFRO0FBQzFDLGFBQUssWUFBWSxZQUFZO0FBQzdCLGFBQUssWUFBWSxZQUFZLGlDQUFpQyxFQUFFLGdCQUFnQjtBQUNoRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEVBQUUsb0JBQW9CO0FBQ3hCLGFBQUssWUFBWSxVQUFVLE9BQU8sUUFBUTtBQUMxQyxhQUFLLFlBQVksWUFBWSxzQkFBc0IsRUFBRSxtQkFBbUIsSUFBSTtBQUM1RSxhQUFLLFlBQVksWUFBWSxXQUFXLEVBQUUsbUJBQW1CLEtBQUssb0JBQWUsRUFBRSxtQkFBbUIsSUFBSTtBQUMxRztBQUFBLE1BQ0Y7QUFDQSxXQUFLLFlBQVksVUFBVSxJQUFJLFFBQVE7QUFBQSxJQUN6QztBQUFBLElBRVEsU0FBUyxHQUFzQjtBQUNyQyxVQUFJLEVBQUUsV0FBVyxTQUFTO0FBQ3hCLGFBQUssVUFBVSxVQUFVLElBQUksUUFBUTtBQUNyQztBQUFBLE1BQ0Y7QUFDQSxXQUFLLFVBQVUsVUFBVSxPQUFPLFFBQVE7QUFFeEMsWUFBTSxrQkFBa0IsRUFBRSxNQUFNLGlCQUFpQixTQUFTO0FBQzFELFlBQU0sZ0JBQWdCLEVBQUUsU0FBUztBQUNqQyxZQUFNLE1BQU07QUFBQSxRQUNWLEVBQUUsTUFBTTtBQUFBLFFBQ1IsRUFBRTtBQUFBLFFBQ0YsRUFBRSxlQUFlLEtBQUssR0FBRztBQUFBLFFBQ3pCLEVBQUUsa0JBQWtCO0FBQUEsUUFDcEIsRUFBRSwyQkFBMkI7QUFBQSxRQUM3QjtBQUFBLFFBQ0EsY0FBYztBQUFBLFFBQ2QsY0FBYztBQUFBLFFBQ2QsRUFBRSxXQUFXO0FBQUEsTUFDZixFQUFFLEtBQUssR0FBRztBQUVWLFVBQUksUUFBUSxLQUFLLFlBQWE7QUFDOUIsV0FBSyxjQUFjO0FBRW5CLFlBQU0sU0FBUyxRQUFRLEVBQUUsWUFBWTtBQUNyQyxZQUFNLGVBQWUsRUFBRSxpQkFBaUIsTUFBTSxFQUFFLGNBQWMsSUFBSTtBQUNsRSxZQUFNLFVBQVUsT0FBTyxXQUFXLG1CQUFtQixFQUFFO0FBRXZELFlBQU0sWUFBWSxFQUFFLGVBQ2pCLElBQUksQ0FBQyxPQUFPO0FBQ1gsY0FBTSxPQUFPLE1BQU0sRUFBRTtBQUNyQixZQUFJLENBQUMsS0FBTSxRQUFPO0FBQ2xCLGNBQU0sUUFBUSxFQUFFLG1CQUFtQjtBQUNuQyxjQUFNLFFBQVEsRUFBRSw0QkFBNEI7QUFDNUMsY0FBTSxTQUFTLEVBQUUsNEJBQTRCLFFBQVEsQ0FBQztBQUN0RCxjQUFNLFVBQVUsZUFBZSxLQUFLLE1BQU0sRUFBRTtBQUM1QyxlQUFPO0FBQUE7QUFBQSwrQkFFZ0IsUUFBUSxhQUFhLEVBQUUsSUFBSSxRQUFRLGNBQWMsRUFBRSxJQUFJLFNBQVMsV0FBVyxFQUFFO0FBQUEsNEJBQ2hGLEVBQUU7QUFBQSxjQUNoQixTQUFTLGFBQWEsRUFBRTtBQUFBO0FBQUE7QUFBQSx3QkFHZCxPQUFPLFVBQVUsS0FBSyxJQUFJO0FBQUEsc0NBQ1osS0FBSyxJQUFJO0FBQUE7QUFBQTtBQUFBLE1BR3pDLENBQUMsRUFDQSxLQUFLLEVBQUU7QUFFVixXQUFLLFVBQVUsWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBLG1DQUlJLEVBQUUsZUFBZSxNQUFNO0FBQUE7QUFBQSwrREFFSyxPQUFPLFdBQVc7QUFBQSxZQUNyRSxPQUFPLFdBQVc7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFVBS3BCLGFBQWEsc0RBQXNEO0FBQUE7QUFBQTtBQUFBLFFBSXJFLGVBQ0k7QUFBQSxnREFDb0MsYUFBYSxJQUFJLGNBQWMsYUFBYSxJQUFJO0FBQUEsdUNBQ3pELFVBQVUsaURBQWlELDBEQUFxRDtBQUFBLHVCQUUzSSxFQUNOO0FBQUE7QUFBQTtBQUFBLFVBSUksa0JBQ0ksK0ZBQStGLE9BQU8sV0FBVztBQUFBLHlCQUN0RyxPQUFPLFNBQVM7QUFBQTtBQUFBLDRCQUczQixFQUNOO0FBQUEsa0RBQzBDLENBQUMsY0FBYyxhQUFhLGFBQWEsRUFBRTtBQUFBO0FBQUE7QUFBQTtBQUFBLGdEQUk3QyxDQUFDLGNBQWMsYUFBYSxhQUFhLEVBQUU7QUFBQTtBQUFBLHVCQUVwRSxFQUFFLFdBQVcsTUFBTTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBVXRDLFdBQUssVUFBVSxpQkFBb0MsNEJBQTRCLEVBQUUsUUFBUSxDQUFDLFFBQVE7QUFDaEcsY0FBTSxTQUFTLElBQUksUUFBUTtBQUMzQixZQUFJLGlCQUFpQixlQUFlLENBQUMsTUFBTTtBQUN6QyxZQUFFLGVBQWU7QUFDakIsZUFBSyxHQUFHLGlCQUFpQixNQUFNO0FBQy9CLGVBQUssR0FBRyxvQkFBb0IsUUFBUSxFQUFFLFNBQVMsRUFBRSxTQUFTLEVBQUUsV0FBVyxFQUFFLFdBQVc7QUFBQSxRQUN0RixDQUFDO0FBQ0QsWUFBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGVBQUssR0FBRyxpQkFBaUIsTUFBTTtBQUFBLFFBQ2pDLENBQUM7QUFBQSxNQUNILENBQUM7QUFFRCxXQUFLLFVBQVUsY0FBYyxjQUFjLEdBQUcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsZUFBZSxDQUFDO0FBQ3RHLFdBQUssVUFBVSxjQUFjLGFBQWEsR0FBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxZQUFZLGFBQWEsQ0FBQztBQUMvRyxXQUFLLFVBQVUsY0FBYyxXQUFXLEdBQUcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsWUFBWSxhQUFhLENBQUM7QUFDN0csV0FBSyxVQUFVLGNBQWMsWUFBWSxHQUFHLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLFlBQVksUUFBUSxDQUFDO0FBQUEsSUFDM0c7QUFBQSxJQUVRLFdBQVcsR0FBc0I7QUFDdkMsWUFBTSxPQUNKLEVBQUUsa0JBQWtCLE9BQ2hCLFdBQVcsRUFBRSxhQUFhLEtBQzFCLEVBQUUsV0FBVyxtQkFDWCxZQUFZLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxLQUFLLElBQUksRUFBRSxnQkFBZ0IsS0FDdkQsRUFBRSxZQUNBLFFBQVEsRUFBRSxTQUFTLElBQUksRUFBRSxNQUFNLEVBQUUsSUFBSSxFQUFFLFdBQVcsTUFBTSxLQUN4RDtBQUVWLFVBQUksQ0FBQyxNQUFNO0FBQ1QsYUFBSyxVQUFVLFVBQVUsSUFBSSxRQUFRO0FBQ3JDLGFBQUssZUFBZTtBQUNwQjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLFVBQVUsVUFBVSxPQUFPLFFBQVE7QUFDeEMsVUFBSSxTQUFTLEtBQUssYUFBYztBQUNoQyxXQUFLLGVBQWU7QUFHcEIsVUFBSSxFQUFFLGVBQWU7QUFDbkIsY0FBTSxJQUFJLFNBQVMsRUFBRSxhQUFhO0FBQ2xDLGFBQUssVUFBVSxZQUFZO0FBQUE7QUFBQSx1Q0FFTSxFQUFFLEtBQUs7QUFBQSxvQ0FDVixFQUFFLEtBQUs7QUFBQTtBQUFBLHlDQUVGLEVBQUUsSUFBSTtBQUFBLGlCQUM5QixFQUFFLFVBQVU7QUFBQTtBQUFBO0FBQUEsd0NBR1csRUFBRSxPQUFPO0FBQUE7QUFBQTtBQUFBLHNEQUdLLEVBQUUsbUJBQW1CO0FBQUE7QUFBQTtBQUFBLDhEQUdiLEVBQUUsV0FBVztBQUFBO0FBQUE7QUFBQTtBQUlyRSxhQUFLLFVBQVUsY0FBYyxpQkFBaUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQy9FLGVBQUssR0FBRyxpQkFBaUI7QUFBQSxRQUMzQixDQUFDO0FBQ0Q7QUFBQSxNQUNGO0FBR0EsVUFBSSxFQUFFLFdBQVcsa0JBQWtCO0FBQ2pDLGNBQU0sZUFBZSxFQUFFLGNBQWMsT0FBTyxTQUFTO0FBQ3JELGNBQU0sWUFBWSxDQUFDLEdBQUcsR0FBRyxDQUFDLEVBQ3ZCLElBQUksQ0FBQyxNQUFNLHlCQUF5QixLQUFLLEVBQUUsbUJBQW1CLFFBQVEsRUFBRSxpQkFBWSxFQUNwRixLQUFLLEVBQUU7QUFDVixhQUFLLFVBQVUsWUFBWTtBQUFBO0FBQUEsdUNBRU0sZUFBZSx5QkFBeUIscUJBQXFCO0FBQUEsb0NBQ2hFLEVBQUUsTUFBTSxLQUFLO0FBQUEsa0NBQ2YsU0FBUztBQUFBO0FBQUEsOERBRW1CLEVBQUUsZ0JBQWdCO0FBQUEsaUVBQ2YsRUFBRSxLQUFLO0FBQUEsa0VBQ1gsRUFBRSxLQUFLO0FBQUE7QUFBQTtBQUFBLGNBSXRELGVBQ0ksaUhBQ0EsOERBQ047QUFBQTtBQUFBO0FBQUEsY0FJRSxDQUFDLGVBQ0csNkVBQ0EsdUZBQ047QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBTU4sYUFBSyxVQUFVLGNBQWMsaUJBQWlCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsWUFBWSxDQUFDO0FBQ3RHLGFBQUssVUFBVSxjQUFjLGNBQWMsR0FBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxvQkFBb0IsQ0FBQztBQUMzRyxhQUFLLFVBQVUsY0FBYyxtQkFBbUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxjQUFjLENBQUM7QUFDMUcsYUFBSyxVQUFVLGNBQWMsZUFBZSxHQUFHLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLFlBQVksYUFBYSxDQUFDO0FBQ2pIO0FBQUEsTUFDRjtBQUdBLFVBQUksRUFBRSxjQUFjLGVBQWU7QUFDakMsY0FBTSxXQUFZLENBQUMsR0FBRyxHQUFHLEdBQUcsQ0FBQyxFQUMxQixJQUFJLENBQUMsTUFBTTtBQUNWLGdCQUFNLE9BQU8sVUFBVSxDQUFDO0FBQ3hCLGlCQUFPO0FBQUE7QUFBQSx5REFFd0MsS0FBSyxNQUFNLE1BQU0sQ0FBQztBQUFBLDZCQUM5QyxLQUFLLElBQUksY0FBYyxLQUFLLElBQUk7QUFBQTtBQUFBO0FBQUEsUUFHckQsQ0FBQyxFQUNBLEtBQUssRUFBRTtBQUVWLGNBQU0sZUFBZSxlQUFlO0FBQUEsVUFDbEMsQ0FBQyxNQUFNO0FBQUE7QUFBQSxzQkFFTyxFQUFFLElBQUksb0JBQWUsRUFBRSxLQUFLO0FBQUEsZ0RBQ0YsRUFBRSxPQUFPO0FBQUE7QUFBQTtBQUFBLFFBR25ELEVBQUUsS0FBSyxFQUFFO0FBRVQsY0FBTSxlQUFlLEVBQUUsTUFBTSxNQUMxQixJQUFJLENBQUMsT0FBTztBQUNYLGdCQUFNLE9BQU8sTUFBTSxFQUFFO0FBQ3JCLGNBQUksQ0FBQyxLQUFNLFFBQU87QUFDbEIsaUJBQU87QUFBQTtBQUFBLDBCQUVTLGVBQWUsS0FBSyxNQUFNLEVBQUUsQ0FBQyxVQUFVLEtBQUssSUFBSTtBQUFBO0FBQUEsMEJBRWhELEtBQUssSUFBSTtBQUFBLDJDQUNRLEtBQUssT0FBTyxJQUFJLENBQUMsTUFBTSxTQUFTLENBQUMsU0FBUyxFQUFFLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFJdkYsQ0FBQyxFQUNBLEtBQUssRUFBRTtBQUVWLGFBQUssVUFBVSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSx1Q0FXTSxRQUFRO0FBQUE7QUFBQSx5Q0FFTixZQUFZO0FBQUEsaUVBQ1ksRUFBRSxNQUFNLFdBQVc7QUFBQSx5Q0FDM0MsWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUkvQyxhQUFLLFVBQVUsY0FBYyxrQkFBa0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxZQUFZLElBQUksQ0FBQztBQUMzRztBQUFBLE1BQ0Y7QUFHQSxVQUFJLEVBQUUsY0FBYyxlQUFlO0FBQ2pDLGNBQU0sUUFBUSxFQUFFLFdBQVc7QUFDM0IsY0FBTSxZQUFZLEVBQUUsV0FBVyxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsVUFBVSxFQUFFO0FBQ3BFLGNBQU0sUUFBUSxFQUFFLFdBQVcsT0FBTyxDQUFDLE1BQU0sRUFBRSxTQUFTLE9BQU8sRUFBRTtBQUM3RCxjQUFNLE1BQU0sUUFBUSxJQUFJLEtBQUssT0FBUSxZQUFZLFFBQVEsUUFBUSxRQUFTLEdBQUcsSUFBSTtBQUVqRixjQUFNLGNBQ0osVUFBVSxJQUNOLHNIQUNBLENBQUMsR0FBRyxFQUFFLFVBQVUsRUFDYixRQUFRLEVBQ1I7QUFBQSxVQUNDLENBQUMsTUFBTTtBQUFBLDBDQUNtQixFQUFFLElBQUk7QUFBQSw0QkFDcEIsZUFBZSxFQUFFLFVBQVUsRUFBRSxDQUFDLFVBQVUsRUFBRSxRQUFRO0FBQUE7QUFBQTtBQUFBLDhCQUdoRCxFQUFFLFFBQVE7QUFBQSw2Q0FDSyxFQUFFLFdBQVc7QUFBQSw2Q0FDYixFQUFFLE1BQU0sR0FBRyxFQUFFLGFBQWEsaUJBQVMsRUFBRTtBQUFBO0FBQUEsdURBRTNCLEVBQUUsVUFBVSx3QkFBbUIsRUFBRSxVQUFVLEtBQUssVUFBVSxFQUFFLFVBQVUsRUFBRSxTQUFTO0FBQUEseUNBQy9GLEVBQUUsV0FBVztBQUFBO0FBQUE7QUFBQTtBQUFBLFFBSXhDLEVBQ0MsS0FBSyxFQUFFO0FBRWhCLGFBQUssVUFBVSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsK0NBVWMsS0FBSztBQUFBLHdEQUNELFNBQVM7QUFBQSxnREFDWixHQUFHO0FBQUE7QUFBQSxzQ0FFYixXQUFXO0FBQUE7QUFBQTtBQUczQyxhQUFLLFVBQVUsY0FBYyxrQkFBa0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxZQUFZLElBQUksQ0FBQztBQUMzRztBQUFBLE1BQ0Y7QUFHQSxVQUFJLEVBQUUsY0FBYyxVQUFVO0FBQzVCLGNBQU0sYUFBYSxPQUFPLElBQUksQ0FBQyxLQUFLLFFBQVE7QUFDMUMsZ0JBQU0sV0FBVyxPQUFPLEVBQUUsU0FBUztBQUNuQyxnQkFBTSxZQUFZLEVBQUUsU0FBUyxlQUFlLElBQUksRUFBRSxLQUFLO0FBQ3ZELGdCQUFNLFlBQVksUUFBUSxFQUFFLGNBQWMsQ0FBQyxFQUFFO0FBQzdDLGlCQUFPO0FBQUEsNkNBQzhCLFlBQVksWUFBWSxFQUFFLElBQUksQ0FBQyxXQUFXLFdBQVcsRUFBRSxlQUFlLEdBQUcsS0FBSyxDQUFDLFdBQVcsYUFBYSxFQUFFO0FBQUEsdUNBQy9HLElBQUksTUFBTTtBQUFBLG9DQUNiLElBQUksV0FBVztBQUFBLHFDQUNkLFdBQVcsU0FBSSxPQUFPLFNBQVMsSUFBSSxTQUFJLE9BQU8sSUFBSSxTQUFTLElBQUksa0JBQVc7QUFBQTtBQUFBO0FBQUEsUUFHekcsQ0FBQyxFQUFFLEtBQUssRUFBRTtBQUVWLGFBQUssVUFBVSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLG9DQVNHLFVBQVU7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBTXhDLGFBQUssVUFBVSxjQUFjLGtCQUFrQixHQUFHLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLFlBQVksSUFBSSxDQUFDO0FBQzNHLGFBQUssVUFBVSxpQkFBb0Msb0NBQW9DLEVBQUUsUUFBUSxDQUFDLFFBQVE7QUFDeEcsY0FBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGtCQUFNLE1BQU0sT0FBTyxJQUFJLFFBQVEsR0FBRztBQUNsQyxpQkFBSyxHQUFHLGNBQWMsR0FBRztBQUFBLFVBQzNCLENBQUM7QUFBQSxRQUNILENBQUM7QUFDRCxhQUFLLFVBQVUsY0FBYyxtQkFBbUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pGLGVBQUssR0FBRyxvQkFBb0I7QUFBQSxRQUM5QixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNwa0JBLE1BQU0sV0FBVztBQUVqQixNQUFNLGVBQXlCO0FBQUEsSUFDN0IsZUFBZTtBQUFBLElBQ2Ysb0JBQW9CO0FBQUEsSUFDcEIsV0FBVztBQUFBLElBQ1gsWUFBWTtBQUFBLElBQ1osY0FBYyxDQUFDO0FBQUEsSUFDZixlQUFlO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixnQkFBZ0I7QUFBQSxJQUNsQjtBQUFBLElBQ0EsaUJBQWlCLENBQUM7QUFBQSxJQUNsQixnQkFBZ0IsQ0FBQztBQUFBLEVBQ25CO0FBRUEsTUFBTSx5QkFBbUM7QUFBQSxJQUN2QyxJQUFJO0FBQUEsSUFDSixRQUFRO0FBQUEsSUFDUixPQUFPO0FBQUEsSUFDUCxlQUFlO0FBQUEsSUFDZixhQUFhO0FBQUEsSUFDYixVQUFVO0FBQUEsSUFDVixlQUFlO0FBQUEsSUFDZixrQkFBa0IsQ0FBQyxhQUFhLFVBQVU7QUFBQSxJQUMxQyxPQUFPLENBQUMsVUFBVSxZQUFZLGNBQWMsV0FBVyxTQUFTLFVBQVUsUUFBUTtBQUFBLElBQ2xGLG1CQUFtQjtBQUFBLElBQ25CLGNBQWMsQ0FBQyxhQUFhLFVBQVU7QUFBQSxFQUN4QztBQUVBLFdBQVMsWUFBWSxLQUF3QjtBQUMzQyxRQUFJLENBQUMsT0FBTyxPQUFPLFFBQVEsU0FBVSxRQUFPLGdCQUFnQixZQUFZO0FBQ3hFLFVBQU0sSUFBSTtBQUNWLFdBQU87QUFBQSxNQUNMLGVBQWU7QUFBQSxNQUNmLG9CQUNFLE9BQU8sU0FBUyxFQUFFLGtCQUFrQixLQUFNLEVBQUUsc0JBQWlDLElBQ3pFLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxLQUFLLE1BQU0sRUFBRSxrQkFBNEIsQ0FBQyxJQUN0RTtBQUFBLE1BQ04sV0FBVyxPQUFPLFNBQVMsRUFBRSxTQUFTLEtBQU0sRUFBRSxhQUF3QixJQUFJLEtBQUssTUFBTSxFQUFFLFNBQW1CLElBQUk7QUFBQSxNQUM5RyxZQUFZLE9BQU8sU0FBUyxFQUFFLFVBQVUsS0FBTSxFQUFFLGNBQXlCLElBQUksS0FBSyxNQUFNLEVBQUUsVUFBb0IsSUFBSTtBQUFBLE1BQ2xILGNBQWMsTUFBTSxRQUFRLEVBQUUsWUFBWSxJQUFJLENBQUMsR0FBRyxFQUFFLFlBQVksSUFBSSxDQUFDO0FBQUEsTUFDckUsZUFBZTtBQUFBLFFBQ2IsWUFBWSxRQUFRLEVBQUUsZUFBZSxVQUFVO0FBQUEsUUFDL0MsWUFBWSxRQUFRLEVBQUUsZUFBZSxVQUFVO0FBQUEsUUFDL0MsZ0JBQWdCLFFBQVEsRUFBRSxlQUFlLGNBQWM7QUFBQSxNQUN6RDtBQUFBLE1BQ0EsaUJBQWlCLE1BQU0sUUFBUSxFQUFFLGVBQWUsSUFBSSxDQUFDLEdBQUcsRUFBRSxlQUFlLElBQUksQ0FBQztBQUFBLE1BQzlFLGdCQUNFLEVBQUUsa0JBQWtCLE9BQU8sRUFBRSxtQkFBbUIsV0FBVyxFQUFFLEdBQUcsRUFBRSxlQUFlLElBQUksQ0FBQztBQUFBLElBQzFGO0FBQUEsRUFDRjtBQUVPLE1BQU0saUJBQU4sTUFBcUI7QUFBQSxJQUNsQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxjQUFjO0FBQUEsSUFDZCxhQUFhO0FBQUEsSUFFYixXQUFxQixnQkFBZ0IsWUFBWTtBQUFBLElBQ2pELHNCQUEyQztBQUFBLElBRTNDLFNBQXFCO0FBQUEsSUFDckIsU0FBUztBQUFBLElBQ1QsT0FBTztBQUFBLElBQ1AsUUFBUTtBQUFBLElBQ1IsY0FBYztBQUFBO0FBQUEsSUFHZCxhQUFhO0FBQUEsSUFDYixjQUFjO0FBQUEsSUFDZCxlQUF5QixPQUFPLENBQUM7QUFBQSxJQUNqQyxlQUF5QixPQUFPLENBQUMsRUFBRTtBQUFBLElBQ25DLGlCQUEyQixDQUFDO0FBQUEsSUFDNUIsY0FBNEIsQ0FBQztBQUFBLElBQzdCLGlCQUFnQztBQUFBLElBQ2hDLGtCQUFpQztBQUFBO0FBQUEsSUFHakMsZUFBZTtBQUFBO0FBQUEsSUFHZixRQUFRO0FBQUEsSUFDUixRQUFRO0FBQUEsSUFDUixTQUFTO0FBQUEsSUFDVCxtQkFBbUI7QUFBQSxJQUNuQixtQkFBbUI7QUFBQSxJQUNuQixhQUFnQyxDQUFDO0FBQUEsSUFDakMsWUFBWTtBQUFBO0FBQUEsSUFHWixjQUFjO0FBQUEsSUFDZCxnQkFBZ0I7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixzQkFBc0I7QUFBQTtBQUFBLElBR3RCLGdCQUFrQztBQUFBLElBQ2xDLFlBQTZEO0FBQUEsSUFDN0QscUJBQWlHO0FBQUEsSUFDakcsc0JBQXNCO0FBQUE7QUFBQSxJQUd0QixpQkFBZ0M7QUFBQSxJQUNoQyxnQkFBK0I7QUFBQSxJQUMvQixhQUFhO0FBQUEsSUFDYixhQUFhO0FBQUEsSUFDYixRQUFRO0FBQUEsSUFDUixRQUFRO0FBQUEsSUFDUixrQkFBa0I7QUFBQSxJQUNsQixjQUFnQztBQUFBLElBQ2hDLGVBQTBCO0FBQUE7QUFBQSxJQUcxQixZQUE0QixDQUFDO0FBQUEsSUFDN0IsWUFBZ0MsQ0FBQztBQUFBLElBQ2pDLFVBQXlCLENBQUM7QUFBQTtBQUFBLElBRzFCLHFCQUFnQyxDQUFDO0FBQUEsSUFFekMsWUFBWSxRQUEyQixRQUFxQjtBQUMxRCxXQUFLLFdBQVcsSUFBSSxjQUFjLE1BQU07QUFDeEMsV0FBSyxRQUFRLFlBQVk7QUFBQSxRQUN2QixXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxnQkFBZ0I7QUFBQSxRQUNoQixvQkFBb0I7QUFBQSxNQUN0QixDQUFDO0FBRUQsV0FBSyxLQUFLLElBQUksT0FBTyxRQUFRO0FBQUEsUUFDM0IsYUFBYSxDQUFDLGdCQUFnQixLQUFLLGdCQUFnQixXQUFXO0FBQUEsUUFDOUQsa0JBQWtCLE1BQU0sS0FBSyxhQUFhO0FBQUEsUUFDMUMsa0JBQWtCLENBQUMsT0FBTyxLQUFLLGVBQWUsRUFBRTtBQUFBLFFBQ2hELHFCQUFxQixDQUFDLElBQUksSUFBSSxJQUFJLEtBQUssVUFBVSxLQUFLLFVBQVUsSUFBSSxJQUFJLElBQUksS0FBSyxLQUFLO0FBQUEsUUFDdEYsZ0JBQWdCLE1BQU0sS0FBSyxhQUFhO0FBQUEsUUFDeEMsYUFBYSxDQUFDLFVBQVUsS0FBSyxjQUFjLEtBQUs7QUFBQSxRQUNoRCxjQUFjLE1BQU0sS0FBSyxXQUFXO0FBQUEsUUFDcEMsYUFBYSxNQUFNLEtBQUssVUFBVSxLQUFLLElBQUksT0FBTyxTQUFTLEdBQUcsS0FBSyxhQUFhLENBQUMsR0FBRyxLQUFLO0FBQUEsUUFDekYsZUFBZSxNQUFNLEtBQUssVUFBVSxLQUFLLFlBQVksS0FBSyxXQUFXO0FBQUEsUUFDckUsZUFBZSxDQUFDLFFBQVE7QUFDdEIsZUFBSyxZQUFZO0FBQ2pCLGVBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxRQUMzQjtBQUFBLFFBQ0EscUJBQXFCLE1BQU07QUFDekIsZUFBSyxZQUFZO0FBQ2pCLGVBQUssVUFBVSxPQUFPLFNBQVMsR0FBRyxJQUFJO0FBQUEsUUFDeEM7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFdBQVcsTUFBTTtBQUN0QixXQUFLLHFCQUFxQjtBQUMxQixXQUFLLE9BQU87QUFDWixXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRUEsTUFBYyx1QkFBc0M7QUFDbEQsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNLFVBQW1CLFVBQVUsSUFBSTtBQUN0RCxhQUFLLFdBQVcsWUFBWSxNQUFNO0FBQ2xDLGFBQUssT0FBTztBQUFBLE1BQ2QsUUFBUTtBQUFBLE1BRVI7QUFFQSxXQUFLLHNCQUFzQixpQkFBaUIsT0FBTyxFQUFFLENBQUMsUUFBUSxHQUFHLEtBQUssa0JBQWtCLEVBQUUsSUFBSTtBQUFBLFFBQzVGLFlBQVk7QUFBQSxNQUNkLENBQUM7QUFFRCxVQUFJO0FBQ0YsY0FBTSxLQUFLLE1BQU0sS0FBSztBQUFBLFVBQ3BCLEtBQUs7QUFBQSxVQUNMLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFFBQVE7QUFBQSxVQUNSLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxRQUNULENBQUM7QUFDRCxhQUFLLGNBQWM7QUFDbkIsWUFBSSxLQUFLLFdBQVcsV0FBVyxDQUFDLEtBQUssWUFBWTtBQUMvQyxlQUFLLFlBQVk7QUFBQSxRQUNuQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsV0FBSyxNQUFNLE9BQU87QUFDbEIsV0FBSyxZQUFZO0FBQUEsSUFDbkI7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFVBQUksQ0FBQyxLQUFLLGVBQWUsS0FBSyxjQUFjLEtBQUssTUFBTSxRQUFRLEVBQUc7QUFDbEUsVUFBSSxLQUFLLE1BQU0sV0FBVyxLQUFLLE1BQU0sUUFBUSxVQUFVLFdBQVc7QUFDaEUsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFDbkUsYUFBSyxhQUFhO0FBQUEsTUFDcEI7QUFBQSxJQUNGO0FBQUEsSUFFUSxRQUFRLEtBQWEsU0FBUyxNQUFZO0FBQ2hELFVBQUksQ0FBQyxLQUFLLGVBQWUsS0FBSyxNQUFNLFFBQVEsRUFBRztBQUMvQyxXQUFLLE1BQU0sUUFBUSxLQUFLLEVBQUUsT0FBTyxDQUFDO0FBQUEsSUFDcEM7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssTUFBTSxXQUFXO0FBQ3RCLFVBQUksQ0FBQyxLQUFLLE1BQU0sUUFBUSxLQUFLLENBQUMsS0FBSyxZQUFZO0FBQzdDLGFBQUssWUFBWTtBQUFBLE1BQ25CO0FBQ0EsV0FBSyxRQUFRLFNBQVMsQ0FBQztBQUN2QixXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSxvQkFBOEI7QUFDcEMsYUFBTztBQUFBLFFBQ0wsR0FBRyxLQUFLO0FBQUEsUUFDUixXQUFXLEtBQUssSUFBSSxLQUFLLFNBQVMsV0FBVyxLQUFLLEtBQUs7QUFBQSxRQUN2RCxZQUFZLEtBQUssSUFBSSxLQUFLLFNBQVMsWUFBWSxLQUFLLEtBQUs7QUFBQSxNQUMzRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFdBQUssV0FBVyxLQUFLLGtCQUFrQjtBQUN2QyxXQUFLLFVBQVUsVUFBVSxLQUFLLFFBQVE7QUFBQSxJQUN4QztBQUFBLElBRVEsV0FBVyxRQUFpQztBQUNsRCxhQUFPLGlCQUFpQixVQUFVLEtBQUssWUFBWTtBQUNuRCxhQUFPLGlCQUFpQixlQUFlLEtBQUssaUJBQWlCO0FBQzdELGFBQU8saUJBQWlCLGFBQWEsS0FBSyxlQUFlO0FBQ3pELGFBQU8saUJBQWlCLGlCQUFpQixLQUFLLGVBQWU7QUFDN0QsYUFBTyxpQkFBaUIsV0FBVyxLQUFLLGFBQWE7QUFFckQsYUFBTyxpQkFBaUIsZUFBZSxDQUFDLE1BQU07QUFDNUMsYUFBSyxxQkFBcUI7QUFDMUIsWUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGlCQUFpQixLQUFLLFVBQVc7QUFDdkUsY0FBTSxPQUFPLE9BQU8sc0JBQXNCO0FBQzFDLGNBQU0sSUFBSSxFQUFFLFVBQVUsS0FBSztBQUMzQixjQUFNLElBQUksRUFBRSxVQUFVLEtBQUs7QUFHM0IsY0FBTSxZQUFZLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUM1QyxZQUFJLGFBQWEsQ0FBQyxLQUFLLGdCQUFnQjtBQUNyQyxlQUFLLGtCQUFrQixVQUFVO0FBQ2pDLGdCQUFNLE9BQU8sTUFBTSxVQUFVLE1BQU07QUFDbkMsZ0JBQU0sTUFBTSxNQUFNLGFBQWEsVUFBVSxVQUFVLEtBQUssTUFBTSxRQUFRO0FBQ3RFLGVBQUsscUJBQXFCO0FBQUEsWUFDeEIsT0FBTyxHQUFHLE1BQU0sUUFBUSxFQUFFLFVBQVUsVUFBVSxJQUFJO0FBQUEsWUFDbEQsTUFBTTtBQUFBLFlBQ04sTUFBTSxVQUFVO0FBQUEsVUFDbEI7QUFDQSxlQUFLLHNCQUFzQjtBQUMzQixlQUFLLFFBQVEsU0FBUyxJQUFJO0FBQzFCLGVBQUssT0FBTztBQUNaO0FBQUEsUUFDRjtBQUdBLGNBQU0sT0FBTyxlQUFlLEtBQUssU0FBUyxNQUFNLEdBQUcsQ0FBQztBQUNwRCxZQUFJLFFBQVEsS0FBSyxnQkFBZ0I7QUFDL0IsZ0JBQU0sUUFBUSxLQUFLLE1BQU0sSUFBSSxLQUFLLFNBQVMsS0FBSyxJQUFJLElBQUksS0FBSyxTQUFTLEtBQUssRUFBRTtBQUM3RSxlQUFLLGdCQUFnQixLQUFLLGdCQUFnQixNQUFNLEtBQUs7QUFBQSxRQUN2RDtBQUFBLE1BQ0YsQ0FBQztBQUVELGFBQU8saUJBQWlCLGVBQWUsQ0FBQyxNQUFNO0FBQzVDLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFnQjtBQUN0RCxjQUFNLE9BQU8sT0FBTyxzQkFBc0I7QUFDMUMsY0FBTSxJQUFJLEVBQUUsVUFBVSxLQUFLO0FBQzNCLGNBQU0sSUFBSSxFQUFFLFVBQVUsS0FBSztBQUMzQixhQUFLLGNBQWMsZUFBZSxLQUFLLFNBQVMsTUFBTSxHQUFHLENBQUM7QUFBQSxNQUM1RCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsZUFBZSxNQUFZO0FBQ2pDLFdBQUssU0FBUyxPQUFPO0FBQUEsSUFDdkI7QUFBQSxJQUVRLFVBQ04sUUFDQSxTQUNBLFNBQ0EsV0FDQSxhQUNNO0FBQ04sV0FBSyxxQkFBcUI7QUFDMUIsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGlCQUFpQixLQUFLLFVBQVc7QUFDdkUsVUFBSSxDQUFDLEtBQUssZUFBZSxTQUFTLE1BQU0sRUFBRztBQUMzQyxZQUFNLGVBQWUsS0FBSywyQkFBMkI7QUFDckQsVUFBSSxnQkFBZ0IsaUJBQWlCLE9BQVE7QUFFN0MsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssYUFBYTtBQUNsQixZQUFNLFFBQVEsZ0JBQWdCLFVBQVUsS0FBSztBQUM3QyxXQUFLLFFBQVE7QUFDYixXQUFLLFFBQVEsVUFBVTtBQUN2QixXQUFLLGNBQWMsZUFBZSxLQUFLLFNBQVMsTUFBTSxLQUFLLE9BQU8sS0FBSyxLQUFLO0FBQzVFLFdBQUssUUFBUSxVQUFVLElBQUk7QUFBQSxJQUM3QjtBQUFBLElBRVEsb0JBQW9CLENBQUMsTUFBMEI7QUFDckQsVUFBSSxDQUFDLEtBQUssZUFBZ0I7QUFDMUIsVUFBSSxLQUFLLGtCQUFrQixRQUFRLEVBQUUsY0FBYyxLQUFLLGNBQWU7QUFDdkUsWUFBTSxRQUFRLEtBQUssb0JBQW9CLFVBQVUsS0FBSztBQUN0RCxXQUFLLFFBQVEsRUFBRTtBQUNmLFdBQUssUUFBUSxFQUFFLFVBQVU7QUFDekIsV0FBSyxjQUFjLGVBQWUsS0FBSyxTQUFTLE1BQU0sS0FBSyxPQUFPLEtBQUssS0FBSztBQUFBLElBQzlFO0FBQUEsSUFFUSxrQkFBa0IsQ0FBQyxNQUEwQjtBQUNuRCxVQUFJLENBQUMsS0FBSyxlQUFnQjtBQUMxQixVQUFJLEtBQUssa0JBQWtCLFFBQVEsRUFBRSxjQUFjLEtBQUssY0FBZTtBQUN2RSxZQUFNLFNBQVMsS0FBSztBQUNwQixZQUFNLFFBQVEsS0FBSyxvQkFBb0IsVUFBVSxLQUFLO0FBQ3RELFlBQU0sUUFBUSxFQUFFO0FBQ2hCLFlBQU0sUUFBUSxFQUFFLFVBQVU7QUFDMUIsWUFBTSxZQUFZLEtBQUssTUFBTSxFQUFFLFVBQVUsS0FBSyxZQUFZLEVBQUUsVUFBVSxLQUFLLFVBQVU7QUFFckYsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxnQkFBZ0I7QUFFckIsVUFBSSxZQUFZLElBQUk7QUFFbEIsYUFBSyxlQUFlLE1BQU07QUFDMUI7QUFBQSxNQUNGO0FBRUEsWUFBTSxPQUFPLGVBQWUsS0FBSyxTQUFTLE1BQU0sT0FBTyxLQUFLO0FBQzVELFVBQUksTUFBTTtBQUNSLGNBQU0sUUFBUSxLQUFLLE1BQU0sUUFBUSxLQUFLLFNBQVMsS0FBSyxJQUFJLFFBQVEsS0FBSyxTQUFTLEtBQUssRUFBRTtBQUNyRixhQUFLLGdCQUFnQixRQUFRLE1BQU0sS0FBSztBQUFBLE1BQzFDLE9BQU87QUFDTCxhQUFLLFFBQVEsUUFBUSxJQUFJO0FBQUEsTUFDM0I7QUFDQSxXQUFLLGNBQWM7QUFBQSxJQUNyQjtBQUFBLElBRVEsZ0JBQWdCLENBQUMsTUFBMkI7QUFDbEQsVUFBSSxLQUFLLFdBQVcsWUFBWSxFQUFFLFFBQVEsV0FBVyxFQUFFLFFBQVEsTUFBTTtBQUNuRSxVQUFFLGVBQWU7QUFDakIsYUFBSyxnQkFBZ0IsS0FBSyxTQUFTLHFCQUFxQixDQUFDO0FBQ3pEO0FBQUEsTUFDRjtBQUNBLFVBQUksS0FBSyxrQkFBa0IsRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLFdBQVc7QUFDcEYsVUFBRSxlQUFlO0FBQ2pCLGFBQUssYUFBYTtBQUNsQjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssYUFBYSxFQUFFLFFBQVEsVUFBVTtBQUN4QyxVQUFFLGVBQWU7QUFDakIsYUFBSyxjQUFjLElBQUk7QUFDdkI7QUFBQSxNQUNGO0FBQ0EsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGlCQUFpQixLQUFLLFVBQVc7QUFFdkUsVUFBSSxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsS0FBSztBQUNwRSxhQUFLLGVBQWUsT0FBTyxFQUFFLEdBQUc7QUFDaEMsYUFBSyxjQUFjLEtBQUs7QUFDeEIsYUFBSyxRQUFRLFNBQVMsSUFBSTtBQUFBLE1BQzVCLFdBQVcsRUFBRSxRQUFRLFdBQVc7QUFDOUIsVUFBRSxlQUFlO0FBQ2pCLGFBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsQ0FBQztBQUNyRCxhQUFLLGNBQWMsS0FBSztBQUFBLE1BQzFCLFdBQVcsRUFBRSxRQUFRLGFBQWE7QUFDaEMsVUFBRSxlQUFlO0FBQ2pCLGFBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsQ0FBQztBQUNyRCxhQUFLLGNBQWMsS0FBSztBQUFBLE1BQzFCLFdBQVcsRUFBRSxRQUFRLGVBQWUsRUFBRSxRQUFRLGNBQWM7QUFDMUQsVUFBRSxlQUFlO0FBQ2pCLGFBQUssa0JBQWtCLEVBQUUsUUFBUSxlQUFlLElBQUksRUFBRTtBQUFBLE1BQ3hELFlBQVksRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLFFBQVEsS0FBSyxnQkFBZ0I7QUFDdEUsVUFBRSxlQUFlO0FBQ2pCLGFBQUssZ0JBQWdCLEtBQUssZ0JBQWdCLEtBQUssWUFBWTtBQUFBLE1BQzdELFdBQVcsRUFBRSxJQUFJLFlBQVksTUFBTSxLQUFLO0FBQ3RDLGFBQUssYUFBYTtBQUFBLE1BQ3BCLFdBQVcsRUFBRSxJQUFJLFlBQVksTUFBTSxLQUFLO0FBQ3RDLGFBQUssY0FBYyxhQUFhO0FBQUEsTUFDbEMsV0FBVyxFQUFFLElBQUksWUFBWSxNQUFNLEtBQUs7QUFDdEMsYUFBSyxjQUFjLGFBQWE7QUFBQSxNQUNsQyxXQUFXLEVBQUUsSUFBSSxZQUFZLE1BQU0sS0FBSztBQUN0QyxhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFVBQUksQ0FBQyxVQUFVLFlBQWE7QUFDNUIsWUFBTSxPQUFPLFVBQVUsWUFBWTtBQUNuQyxZQUFNLEtBQUssT0FBTyxDQUFDO0FBQ25CLFVBQUksQ0FBQyxHQUFJO0FBRVQsWUFBTSxVQUFVLENBQUMsUUFBeUI7QUFDeEMsY0FBTSxNQUFNLFFBQVEsR0FBRyxRQUFRLEdBQUcsR0FBRyxPQUFPO0FBQzVDLGNBQU0sT0FBTyxRQUFRLEtBQUssbUJBQW1CLEdBQUcsQ0FBQztBQUNqRCxlQUFPLE9BQU8sQ0FBQztBQUFBLE1BQ2pCO0FBRUEsVUFBSSxLQUFLLFdBQVcsV0FBVyxRQUFRLENBQUMsR0FBRztBQUN6QyxhQUFLLGdCQUFnQixLQUFLLFNBQVMscUJBQXFCLENBQUM7QUFBQSxNQUMzRCxXQUFXLEtBQUssaUJBQWlCLFFBQVEsQ0FBQyxHQUFHO0FBQzNDLGFBQUssYUFBYTtBQUFBLE1BQ3BCLFdBQVcsS0FBSyxXQUFXLGFBQWEsQ0FBQyxLQUFLLGlCQUFpQixDQUFDLEtBQUssV0FBVztBQUM5RSxZQUFJLFFBQVEsRUFBRSxHQUFHO0FBQ2YsZUFBSyxlQUFlLEtBQUssSUFBSSxHQUFHLEtBQUssZUFBZSxDQUFDO0FBQ3JELGVBQUssY0FBYyxLQUFLO0FBQUEsUUFDMUI7QUFDQSxZQUFJLFFBQVEsRUFBRSxHQUFHO0FBQ2YsZUFBSyxlQUFlLEtBQUssSUFBSSxHQUFHLEtBQUssZUFBZSxDQUFDO0FBQ3JELGVBQUssY0FBYyxLQUFLO0FBQUEsUUFDMUI7QUFDQSxZQUFJLFFBQVEsRUFBRSxFQUFHLE1BQUssa0JBQWtCLEVBQUU7QUFDMUMsWUFBSSxRQUFRLEVBQUUsRUFBRyxNQUFLLGtCQUFrQixDQUFDO0FBQ3pDLFlBQUksUUFBUSxDQUFDLEtBQUssS0FBSyxnQkFBZ0I7QUFDckMsZUFBSyxnQkFBZ0IsS0FBSyxnQkFBZ0IsS0FBSyxZQUFZO0FBQUEsUUFDN0Q7QUFDQSxZQUFJLFFBQVEsQ0FBQyxFQUFHLE1BQUssYUFBYTtBQUFBLE1BQ3BDO0FBRUEsV0FBSyxxQkFBcUIsR0FBRyxRQUFRLElBQUksQ0FBQyxNQUFNLFFBQVEsRUFBRSxPQUFPLENBQUM7QUFBQSxJQUNwRTtBQUFBLElBRVEsa0JBQWtCLEtBQW1CO0FBQzNDLFlBQU0sTUFBTSxLQUFLLDJCQUEyQjtBQUM1QyxVQUFJLEtBQUs7QUFDUCxhQUFLLGlCQUFpQjtBQUN0QixhQUFLLE9BQU87QUFDWjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssZUFBZSxXQUFXLEVBQUc7QUFDdEMsWUFBTSxNQUFNLEtBQUssaUJBQWlCLEtBQUssZUFBZSxRQUFRLEtBQUssY0FBYyxJQUFJO0FBQ3JGLFlBQU0sUUFBUSxNQUFNLE1BQU0sS0FBSyxlQUFlLFVBQVUsS0FBSyxlQUFlO0FBQzVFLFdBQUssaUJBQWlCLEtBQUssZUFBZSxJQUFJO0FBQzlDLFdBQUssUUFBUSxTQUFTLElBQUk7QUFDMUIsV0FBSyxPQUFPO0FBQUEsSUFDZDtBQUFBLElBRU8sZ0JBQWdCLGFBQTRCO0FBQ2pELFdBQUsscUJBQXFCO0FBQzFCLFdBQUssUUFBUSxTQUFTLENBQUM7QUFDdkIsVUFBSSxlQUFlLEtBQUssU0FBUyxxQkFBcUIsR0FBRztBQUN2RCxhQUFLLFVBQVUsS0FBSyxTQUFTLG9CQUFvQixLQUFLO0FBQUEsTUFDeEQsT0FBTztBQUNMLGFBQUssUUFBUTtBQUNiLGFBQUssUUFBUTtBQUNiLGFBQUssU0FBUztBQUNkLGFBQUssVUFBVSxHQUFHLEtBQUs7QUFBQSxNQUN6QjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQVUsT0FBZSxTQUF3QjtBQUN0RCxXQUFLLGNBQWM7QUFDbkIsV0FBSyxhQUFhLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxLQUFLLENBQUM7QUFDaEUsV0FBSyxlQUFlLFVBQVUsZ0JBQWdCLHNCQUFzQixJQUFJLE9BQU8sS0FBSyxVQUFVO0FBQzlGLFdBQUssZUFBZSxLQUFLLGFBQWE7QUFDdEMsV0FBSyxpQkFBaUIsQ0FBQyxHQUFHLEtBQUssYUFBYSxLQUFLO0FBQ2pELFdBQUssY0FBYyxDQUFDO0FBQ3BCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssY0FBYztBQUNuQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGdCQUFnQixVQUFVLElBQUk7QUFDbkMsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxZQUFZO0FBQ2pCLFdBQUssU0FBUztBQUdkLFVBQUksS0FBSyxhQUFhLGdCQUFnQixlQUFlO0FBQ25ELGFBQUssU0FBUyxjQUFjLGFBQWE7QUFBQSxNQUMzQyxXQUFXLEtBQUssYUFBYSxnQkFBZ0IsZUFBZTtBQUMxRCxhQUFLLFNBQVMsY0FBYyxhQUFhO0FBQUEsTUFDM0MsV0FBVyxLQUFLLGFBQWEsZ0JBQWdCLG1CQUFtQjtBQUM5RCxhQUFLLFNBQVMsY0FBYyxpQkFBaUI7QUFBQSxNQUMvQztBQUdBLFdBQUssZUFBZSxLQUFLLGFBQWEsY0FBYyxJQUFJO0FBQ3hELFdBQUssaUJBQWlCLEtBQUssZUFBZSxDQUFDLEtBQUs7QUFHaEQsVUFBSSxDQUFDLFdBQVcsS0FBSyxhQUFhLGNBQWM7QUFDOUMsYUFBSyxlQUFlLEtBQUssYUFBYSxjQUFjLElBQUk7QUFBQSxNQUMxRCxPQUFPO0FBQ0wsYUFBSyxnQkFBZ0I7QUFBQSxNQUN2QjtBQUVBLFdBQUssWUFBWSxRQUFRLEtBQUssWUFBWSxFQUFFLFdBQVc7QUFDdkQsV0FBSyxZQUFZO0FBQ2pCLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLGVBQWUsV0FBc0IscUJBQXFCLE9BQWE7QUFDN0UsVUFBSSxDQUFDLHNCQUFzQixLQUFLLFNBQVMsYUFBYSxTQUFTLFNBQVMsRUFBRztBQUMzRSxVQUFJLENBQUMsS0FBSyxTQUFTLGFBQWEsU0FBUyxTQUFTLEdBQUc7QUFDbkQsYUFBSyxTQUFTLGFBQWEsS0FBSyxTQUFTO0FBQUEsTUFDM0M7QUFDQSxXQUFLLGdCQUFnQjtBQUNyQixXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFTyxlQUFxQjtBQUMxQixXQUFLLHFCQUFxQjtBQUMxQixXQUFLLFFBQVEsU0FBUyxDQUFDO0FBQ3ZCLFVBQUksS0FBSyxlQUFlO0FBQ3RCLGFBQUssZ0JBQWdCO0FBQ3JCLGFBQUssT0FBTztBQUNaO0FBQUEsTUFDRjtBQUNBLFVBQUksS0FBSyxXQUFXO0FBQ2xCLGFBQUssWUFBWTtBQUNqQixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQUEsSUFDRjtBQUFBLElBRU8sY0FBYyxPQUE4RDtBQUNqRixXQUFLLHFCQUFxQjtBQUMxQixXQUFLLFFBQVEsU0FBUyxDQUFDO0FBQ3ZCLFdBQUssWUFBWTtBQUNqQixXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSxlQUFlLFFBQXNCO0FBQzNDLFlBQU0sTUFBTSxLQUFLLDJCQUEyQjtBQUM1QyxVQUFJLE9BQU8sUUFBUSxPQUFRO0FBQzNCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVPLGVBQXFCO0FBQzFCLFdBQUsscUJBQXFCO0FBQzFCLFlBQU0sUUFBUSxLQUFLLGFBQWE7QUFDaEMsVUFBSSxNQUFNLFVBQVUsRUFBRztBQUN2QixZQUFNLE1BQU0sTUFBTSxRQUFRLEtBQUssWUFBWTtBQUMzQyxXQUFLLGVBQWUsT0FBTyxNQUFNLEtBQUssTUFBTSxNQUFNO0FBQ2xELFdBQUssUUFBUSxVQUFVLElBQUk7QUFDM0IsV0FBSyxZQUFZLFFBQVEsS0FBSyxZQUFZLEVBQUUsV0FBVztBQUN2RCxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSw2QkFBNEM7QUFDbEQsVUFBSSxDQUFDLEtBQUssYUFBYSxZQUFhLFFBQU87QUFDM0MsVUFBSSxLQUFLLGlCQUFpQixLQUFLLEtBQUssZUFBZSxTQUFTLE9BQU8sRUFBRyxRQUFPO0FBQzdFLFVBQUksS0FBSyxpQkFBaUIsS0FBSyxLQUFLLGVBQWUsU0FBUyxTQUFTLEVBQUcsUUFBTztBQUMvRSxVQUFJLEtBQUssaUJBQWlCLEtBQUssS0FBSyxlQUFlLFNBQVMsS0FBSyxFQUFHLFFBQU87QUFDM0UsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLHdCQUEwQztBQUNoRCxVQUFJLENBQUMsS0FBSyxhQUFhLFlBQWEsUUFBTztBQUMzQyxVQUFJLEtBQUssaUJBQWlCLEVBQUcsUUFBTztBQUNwQyxVQUFJLEtBQUssaUJBQWlCLEVBQUcsUUFBTztBQUNwQyxVQUFJLEtBQUssaUJBQWlCLEVBQUcsUUFBTztBQUNwQyxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEseUJBQXdDO0FBQzlDLFVBQUksQ0FBQyxLQUFLLGFBQWEsWUFBYSxRQUFPO0FBQzNDLFVBQUksS0FBSyxpQkFBaUIsRUFBRyxRQUFPO0FBQ3BDLFVBQUksS0FBSyxpQkFBaUIsRUFBRyxRQUFPO0FBQ3BDLFVBQUksS0FBSyxpQkFBaUIsRUFBRyxRQUFPO0FBQ3BDLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxzQkFBcUM7QUFDM0MsVUFBSSxDQUFDLEtBQUssYUFBYSxZQUFhLFFBQU87QUFDM0MsVUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGVBQU87QUFBQSxNQUNUO0FBQ0EsVUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGVBQU87QUFBQSxNQUNUO0FBQ0EsVUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGVBQU87QUFBQSxNQUNUO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLGdCQUFnQixRQUFnQixNQUFpQixnQkFBa0M7QUFDeEYsVUFBSSxLQUFLLFdBQVcsYUFBYSxDQUFDLEtBQUssZUFBZSxTQUFTLE1BQU0sRUFBRyxRQUFPO0FBQy9FLFlBQU0sT0FBTyxNQUFNLE1BQU07QUFDekIsVUFBSSxDQUFDLEtBQU0sUUFBTztBQUVsQixZQUFNLGFBQ0osS0FBSyxRQUFRLEtBQUssWUFBWSxLQUFLLEtBQUssUUFBUSxZQUFZO0FBQzlELFlBQU0sT0FBTyxLQUFLLElBQUksT0FBTyxVQUFVO0FBQ3ZDLFlBQU0sT0FBcUIsU0FBUyxJQUFJLGFBQWEsU0FBUyxJQUFJLFVBQVU7QUFFNUUsWUFBTSxhQUFhLFNBQVMsYUFBYSxNQUFNLFNBQVMsVUFBVSxLQUFLO0FBQ3ZFLFlBQU0sWUFBWSxLQUFLLGNBQWMsSUFBSTtBQUN6QyxZQUFNLGNBQWMsU0FBUyxhQUFhLEtBQUssSUFBSSxJQUFJLEtBQUssU0FBUyxFQUFFLElBQUk7QUFDM0UsWUFBTSxTQUFTLGFBQWEsWUFBWTtBQUV4QyxVQUFJLFNBQVMsWUFBWTtBQUN2QixhQUFLLFVBQVU7QUFDZixhQUFLLFNBQVMsS0FBSyxjQUFjLElBQUk7QUFBQSxNQUN2QyxXQUFXLFNBQVMsU0FBUztBQUMzQixhQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNO0FBQUEsTUFDdkMsT0FBTztBQUNMLGFBQUssU0FBUztBQUFBLE1BQ2hCO0FBQ0EsV0FBSyxTQUFTO0FBR2QsWUFBTSxRQUFRLEtBQUssZUFBZSxNQUFNLGNBQWM7QUFDdEQsWUFBTSxhQUFhLHFCQUFxQixJQUFJO0FBRTVDLFlBQU0sU0FBcUI7QUFBQSxRQUN6QjtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsWUFBWSxLQUFLO0FBQUEsUUFDakI7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsWUFBWSxLQUFLO0FBQUEsUUFDakIsU0FBUztBQUFBLE1BQ1g7QUFDQSxXQUFLLFlBQVksS0FBSyxNQUFNO0FBQzVCLFdBQUssaUJBQWlCLEtBQUssZUFBZSxPQUFPLENBQUMsT0FBTyxPQUFPLE1BQU07QUFHdEUsWUFBTSxZQUFZLFFBQVEsS0FBSyxZQUFZO0FBQzNDLFlBQU0sY0FBYyxLQUFLLGFBQWEsS0FBSyxZQUFZLEtBQUssS0FBSyxhQUFhLFlBQVksS0FBSztBQUMvRixXQUFLLFdBQVcsS0FBSztBQUFBLFFBQ25CLElBQUksS0FBSztBQUFBLFFBQ1QsWUFBWSxLQUFLLGFBQWE7QUFBQSxRQUM5QixVQUFVLEtBQUs7QUFBQSxRQUNmLFVBQVUsS0FBSztBQUFBLFFBQ2YsYUFBYSxVQUFVO0FBQUEsUUFDdkIsWUFBWTtBQUFBLFFBQ1o7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLFlBQVksS0FBSztBQUFBLE1BQ25CLENBQUM7QUFHRCxZQUFNLEtBQUssS0FBSyxTQUFTLEtBQUssS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLLGFBQWEsS0FBSyxTQUFTLEtBQUs7QUFDdEYsWUFBTSxLQUFLLEtBQUssU0FBUyxLQUFLLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxhQUFhLEtBQUssU0FBUyxLQUFLO0FBRXRGLFVBQUksU0FBUyxZQUFZO0FBQ3ZCLGFBQUssUUFBUSxZQUFZLElBQUk7QUFDN0IsYUFBSyxlQUFlLElBQUksSUFBSSxLQUFLLGNBQWMsS0FBSyxFQUFFO0FBQ3RELGFBQUssWUFBWSxTQUFTO0FBQzFCLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEIsR0FBRztBQUFBLFVBQ0gsR0FBRyxLQUFLO0FBQUEsVUFDUixNQUFNLEtBQUssY0FBYyxJQUFJLE1BQU0sNEJBQXVCLElBQUksTUFBTTtBQUFBLFVBQ3BFLFNBQVMsVUFBVSxJQUFJLEVBQUU7QUFBQSxVQUN6QixPQUFPO0FBQUEsVUFDUCxNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQ0Qsa0JBQVUsVUFBVSxFQUFFO0FBQUEsTUFDeEIsV0FBVyxTQUFTLFNBQVM7QUFDM0IsYUFBSyxRQUFRLFFBQVEsSUFBSTtBQUN6QixhQUFLLGVBQWUsSUFBSSxJQUFJLENBQUM7QUFDN0IsYUFBSyxVQUFVLEtBQUs7QUFBQSxVQUNsQixHQUFHO0FBQUEsVUFDSCxHQUFHLEtBQUs7QUFBQSxVQUNSLE1BQU0sSUFBSSxNQUFNO0FBQUEsVUFDaEIsU0FBUyxrQkFBa0IsVUFBVTtBQUFBLFVBQ3JDLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxRQUNYLENBQUM7QUFBQSxNQUNILE9BQU87QUFDTCxhQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3pCLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEIsR0FBRztBQUFBLFVBQ0gsR0FBRyxLQUFLO0FBQUEsVUFDUixNQUFNLElBQUksTUFBTTtBQUFBLFVBQ2hCLFNBQVMsZ0JBQWdCLFVBQVUsS0FBSyxVQUFVLFVBQVUsRUFBRSxTQUFTO0FBQUEsVUFDdkUsT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sU0FBUztBQUFBLFFBQ1gsQ0FBQztBQUFBLE1BQ0g7QUFFQSxXQUFLLHFCQUFxQjtBQUFBLFFBQ3hCLE9BQ0UsU0FBUyxhQUNMLG9CQUFlLEtBQUssSUFBSSxLQUN4QixTQUFTLFVBQ1AsVUFBVSxLQUFLLElBQUksZ0JBQWdCLFVBQVUsTUFDN0MsZ0JBQWdCLEtBQUssSUFBSSx5QkFBeUIsVUFBVTtBQUFBLFFBQ3BFLE1BQU07QUFBQSxRQUNOLE1BQU07QUFBQSxNQUNSO0FBQ0EsV0FBSyxzQkFBc0I7QUFHM0IsVUFBSSxLQUFLLGFBQWEsYUFBYTtBQUNqQyxZQUFJLEtBQUssaUJBQWlCLEtBQUssV0FBVyxTQUFTO0FBQ2pELGVBQUssZUFBZTtBQUFBLFFBQ3RCLFdBQVcsS0FBSyxpQkFBaUIsS0FBSyxXQUFXLFdBQVc7QUFDMUQsZUFBSyxlQUFlO0FBQ3BCLGVBQUssZUFBZSxrQkFBa0IsSUFBSTtBQUFBLFFBQzVDLFdBQVcsS0FBSyxpQkFBaUIsS0FBSyxXQUFXLE9BQU87QUFDdEQsZUFBSyxlQUFlO0FBQUEsUUFDdEI7QUFBQSxNQUNGO0FBR0EsVUFDRSxLQUFLLGFBQWEscUJBQ2xCLENBQUMsS0FBSyxlQUNOLEtBQUssd0JBQXdCLEtBQzdCLEtBQUssWUFBWSxVQUFVLEtBQzNCLEtBQUssZUFBZSxTQUFTLEdBQzdCO0FBQ0EsYUFBSyxpQkFBaUI7QUFBQSxNQUN4QjtBQUdBLFdBQUssaUJBQWlCLEtBQUssMkJBQTJCLEtBQUssS0FBSyxlQUFlLENBQUMsS0FBSztBQUdyRixVQUFJLEtBQUssZUFBZSxXQUFXLEdBQUc7QUFDcEMsWUFBSSxLQUFLLGFBQWE7QUFDcEIsZUFBSyxrQkFBa0I7QUFBQSxRQUN6QixPQUFPO0FBQ0wsZUFBSyxxQkFBcUI7QUFBQSxRQUM1QjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLFlBQVk7QUFDakIsV0FBSyxPQUFPO0FBQ1osYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLG9CQUEwQjtBQUVoQyxZQUFNLGlCQUFpQixLQUFLLGFBQWEsZ0JBQWdCO0FBQ3pELFVBQUksZ0JBQWdCO0FBQ2xCLGFBQUssYUFBYSxjQUFjO0FBQ2hDLGFBQUssYUFBYSxtQkFBbUIsQ0FBQyxvQkFBb0IscUJBQXFCO0FBQy9FLGFBQUssYUFBYSxlQUFlLENBQUMsb0JBQW9CLHFCQUFxQjtBQUMzRSxhQUFLLGVBQWU7QUFDcEIsYUFBSyxpQkFBaUIsQ0FBQyxpQkFBaUIsVUFBVSxVQUFVLFFBQVEsV0FBVyxPQUFPO0FBQUEsTUFDeEYsT0FBTztBQUNMLGFBQUssYUFBYSxjQUFjO0FBQ2hDLGFBQUssYUFBYSxtQkFBbUIsQ0FBQyxhQUFhLFVBQVU7QUFDN0QsYUFBSyxhQUFhLGVBQWUsQ0FBQyxhQUFhLFVBQVU7QUFDekQsYUFBSyxlQUFlO0FBQ3BCLGFBQUssaUJBQWlCLENBQUMsU0FBUyxVQUFVLFlBQVksY0FBYyxXQUFXLFVBQVUsUUFBUTtBQUFBLE1BQ25HO0FBQ0EsV0FBSyxjQUFjLENBQUM7QUFDcEIsV0FBSyxpQkFBaUIsS0FBSyxlQUFlLENBQUMsS0FBSztBQUNoRCxXQUFLLFFBQVEsWUFBWSxDQUFDO0FBQzFCLFdBQUssWUFBWSxTQUFTO0FBQzFCLFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVRLHVCQUE2QjtBQUNuQyxZQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxZQUFZLE1BQU07QUFDakQsWUFBTSxZQUFZLEtBQUssWUFBWSxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsVUFBVSxFQUFFO0FBQ3hFLFlBQU0sUUFBUSxLQUFLLFlBQVksT0FBTyxDQUFDLE1BQU0sRUFBRSxTQUFTLE9BQU8sRUFBRTtBQUNqRSxZQUFNLE1BQU0sS0FBSyxPQUFRLFlBQVksUUFBUSxRQUFRLFFBQVMsR0FBRztBQUNqRSxZQUFNLFNBQVMsT0FBTyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUk7QUFFL0MsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxjQUFjO0FBRW5CLFVBQUksQ0FBQyxLQUFLLFNBQVMsZ0JBQWdCLFNBQVMsS0FBSyxhQUFhLEVBQUUsR0FBRztBQUNqRSxhQUFLLFNBQVMsZ0JBQWdCLEtBQUssS0FBSyxhQUFhLEVBQUU7QUFBQSxNQUN6RDtBQUNBLFlBQU0sV0FBVyxLQUFLLFNBQVMsZUFBZSxLQUFLLGFBQWEsRUFBRSxLQUFLO0FBQ3ZFLFdBQUssU0FBUyxlQUFlLEtBQUssYUFBYSxFQUFFLElBQUksS0FBSyxJQUFJLFVBQVUsTUFBTTtBQUM5RSxXQUFLLFNBQVMscUJBQXFCLEtBQUs7QUFBQSxRQUN0QyxPQUFPLFNBQVM7QUFBQSxRQUNoQixLQUFLLElBQUksS0FBSyxTQUFTLG9CQUFvQixLQUFLLGFBQWEsQ0FBQztBQUFBLE1BQ2hFO0FBRUEsV0FBSyxRQUFRLFlBQVksQ0FBQztBQUMxQixXQUFLLGVBQWUsS0FBSyxTQUFTLEtBQUssSUFBSSxLQUFLLFNBQVMsS0FBSyxJQUFJLEVBQUU7QUFDcEUsV0FBSyxTQUFTO0FBQ2QsV0FBSyxZQUFZO0FBQ2pCLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixZQUFNLE9BQU8sS0FBSyxhQUFhO0FBQy9CLFVBQUksQ0FBQyxLQUFNO0FBQ1gsV0FBSyxjQUFjO0FBQ25CLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssZ0JBQWdCLEtBQUs7QUFDMUIsV0FBSyx1QkFBdUI7QUFFNUIsV0FBSyxlQUFlLEtBQUssaUJBQWlCLEtBQUssQ0FBQyxJQUFJLEtBQUssQ0FBQyxJQUFJLEtBQUssQ0FBQztBQUNwRSxXQUFLLFFBQVEsU0FBUyxDQUFDO0FBQ3ZCLFdBQUssWUFBWSxTQUFTO0FBQzFCLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLGVBQWUsTUFBaUIsV0FBNEI7QUFDbEUsWUFBTSxXQUFXLEtBQUssWUFBWSxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsSUFBSTtBQUMvRCxVQUFJLFFBQVEsYUFBYSxDQUFDLEtBQUssS0FBSyxPQUFPLFNBQVMsU0FBUztBQUU3RCxZQUFNLFlBQVksQ0FBQyxNQUFjLEtBQUssTUFBTSxLQUFLLElBQUksQ0FBQyxHQUFHLEtBQUssSUFBSSxDQUFDLENBQUM7QUFDcEUsY0FBUSxVQUFVLEtBQUs7QUFDdkIsVUFBSSxLQUFLLElBQUksVUFBVSxRQUFRLEtBQUssS0FBSyxDQUFDLENBQUMsSUFBSSxNQUFNO0FBQ25ELGdCQUFRLFVBQVUsUUFBUSxJQUFJO0FBQUEsTUFDaEM7QUFFQSxlQUFTLFVBQVUsR0FBRyxVQUFVLElBQUksV0FBVztBQUM3QyxjQUFNLFdBQVcsU0FBUyxLQUFLLENBQUMsTUFBTSxLQUFLLElBQUksVUFBVSxFQUFFLFFBQVEsS0FBSyxDQUFDLElBQUksSUFBSTtBQUNqRixZQUFJLENBQUMsU0FBVTtBQUNmLGdCQUFRLFVBQVUsUUFBUSxJQUFJO0FBQUEsTUFDaEM7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsaUJBQWlCLEdBQVcsR0FBOEI7QUFDaEUsWUFBTSxPQUFPLEtBQUssU0FBUztBQUMzQixpQkFBVyxLQUFLLEtBQUssYUFBYTtBQUNoQyxjQUFNLEtBQUssS0FBSyxLQUFLLEtBQUssSUFBSSxFQUFFLEtBQUssS0FBSyxFQUFFLGFBQWEsS0FBSztBQUM5RCxjQUFNLEtBQUssS0FBSyxLQUFLLEtBQUssSUFBSSxFQUFFLEtBQUssS0FBSyxFQUFFLGFBQWEsS0FBSztBQUM5RCxZQUFJLEtBQUssTUFBTSxJQUFJLElBQUksSUFBSSxFQUFFLEtBQUssR0FBSSxRQUFPO0FBQUEsTUFDL0M7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsZUFBZSxHQUFXLEdBQVcsT0FBcUI7QUFDaEUsWUFBTSxVQUFVLENBQUMsV0FBVyxXQUFXLFdBQVcsV0FBVyxTQUFTO0FBQ3RFLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sSUFBSyxLQUFLLEtBQUssSUFBSSxJQUFLLFNBQVMsS0FBSyxPQUFPLElBQUksT0FBTztBQUM5RCxjQUFNLE1BQU0sS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUNqQyxhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCO0FBQUEsVUFDQTtBQUFBLFVBQ0EsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQUEsVUFDbEIsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJLE1BQU07QUFBQSxVQUN4QixNQUFNLElBQUksTUFBTSxJQUFJLElBQUksS0FBSyxPQUFPLElBQUksSUFBSSxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDaEUsVUFBVSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFBQSxVQUNwQyxPQUFPLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUM5QixPQUFPLFFBQVEsSUFBSSxRQUFRLE1BQU07QUFBQSxVQUNqQyxNQUFNO0FBQUEsVUFDTixTQUFTLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUNoQyxNQUFNLElBQUksTUFBTSxJQUFJLFNBQVM7QUFBQSxRQUMvQixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQVksT0FBcUI7QUFDdkMsV0FBSyxRQUFRLEtBQUs7QUFBQSxRQUNoQixRQUFRO0FBQUEsUUFDUixXQUFXLEtBQUssU0FBUyxLQUFLLGNBQWM7QUFBQSxRQUM1QztBQUFBLFFBQ0EsTUFBTTtBQUFBLFFBQ04sU0FBUztBQUFBLE1BQ1gsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLEtBQUssSUFBa0I7QUFDNUIsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxHQUFHLEVBQUUsQ0FBQztBQUMvQyxXQUFLLFFBQVE7QUFDYixXQUFLLFlBQVk7QUFHakIsaUJBQVcsS0FBSyxLQUFLLGFBQWE7QUFDaEMsWUFBSSxFQUFFLFVBQVUsR0FBRztBQUNqQixZQUFFLFVBQVUsS0FBSyxJQUFJLEdBQUcsRUFBRSxVQUFVLFlBQVksR0FBRztBQUFBLFFBQ3JEO0FBQUEsTUFDRjtBQUdBLGVBQVMsSUFBSSxLQUFLLFVBQVUsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ25ELGNBQU0sS0FBSyxLQUFLLFVBQVUsQ0FBQztBQUMzQixXQUFHLFFBQVE7QUFDWCxZQUFJLEdBQUcsUUFBUSxHQUFHLFNBQVM7QUFDekIsZUFBSyxVQUFVLE9BQU8sR0FBRyxDQUFDO0FBQzFCO0FBQUEsUUFDRjtBQUNBLFdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEIsV0FBRyxLQUFLLEdBQUcsS0FBSztBQUNoQixXQUFHLE1BQU0sTUFBTTtBQUNmLFdBQUcsWUFBWSxHQUFHLE9BQU87QUFBQSxNQUMzQjtBQUdBLGVBQVMsSUFBSSxLQUFLLFVBQVUsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ25ELGNBQU0sS0FBSyxLQUFLLFVBQVUsQ0FBQztBQUMzQixXQUFHLFFBQVE7QUFDWCxXQUFHLEtBQUssS0FBSztBQUNiLFlBQUksR0FBRyxRQUFRLEdBQUcsU0FBUztBQUN6QixlQUFLLFVBQVUsT0FBTyxHQUFHLENBQUM7QUFBQSxRQUM1QjtBQUFBLE1BQ0Y7QUFHQSxlQUFTLElBQUksS0FBSyxRQUFRLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNqRCxjQUFNLE1BQU0sS0FBSyxRQUFRLENBQUM7QUFDMUIsWUFBSSxRQUFRO0FBQ1osWUFBSSxTQUFTLEtBQU0sSUFBSSxPQUFPLElBQUksV0FBWSxJQUFJLFlBQVk7QUFDOUQsWUFBSSxJQUFJLFFBQVEsSUFBSSxTQUFTO0FBQzNCLGVBQUssUUFBUSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxzQkFBc0IsR0FBRztBQUNoQyxhQUFLLHVCQUF1QjtBQUM1QixZQUFJLEtBQUssdUJBQXVCLEdBQUc7QUFDakMsZUFBSyxxQkFBcUI7QUFDMUIsZUFBSyxPQUFPO0FBQUEsUUFDZDtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssV0FBVyxhQUFhLENBQUMsS0FBSyxpQkFBaUIsQ0FBQyxLQUFLLGFBQWEsS0FBSyxhQUFhLG1CQUFtQjtBQUM5RyxZQUFJLEtBQUssYUFBYTtBQUNwQixlQUFLLGlCQUFpQjtBQUN0QixjQUFJLEtBQUssaUJBQWlCLEdBQUc7QUFDM0IsaUJBQUssY0FBYztBQUNuQixpQkFBSyxnQkFBZ0IsS0FBSyxjQUFjLElBQUk7QUFDNUMsaUJBQUssT0FBTztBQUFBLFVBQ2QsT0FBTztBQUVMLGlCQUFLLE9BQU87QUFBQSxVQUNkO0FBQUEsUUFDRixXQUFXLEtBQUssZUFBZSxTQUFTLEtBQUssS0FBSyxzQkFBc0IsR0FBRztBQUN6RSxlQUFLLGlCQUFpQjtBQUN0QixjQUFJLEtBQUssaUJBQWlCLEdBQUc7QUFDM0IsaUJBQUssaUJBQWlCO0FBQUEsVUFDeEI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFdBQUssU0FBUyxPQUFPO0FBQUEsUUFDbkIsUUFBUSxLQUFLO0FBQUEsUUFDYixNQUFNLEtBQUs7QUFBQSxRQUNYLGFBQWEsS0FBSyxhQUFhO0FBQUEsUUFDL0IsY0FBYyxLQUFLO0FBQUEsUUFDbkIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsZ0JBQWdCLEtBQUs7QUFBQSxRQUNyQixPQUFPLEtBQUs7QUFBQSxRQUNaLE9BQU8sS0FBSztBQUFBLFFBQ1osZ0JBQWdCLEtBQUs7QUFBQSxRQUNyQixvQkFBb0IsS0FBSyxzQkFBc0I7QUFBQSxRQUMvQyxxQkFBcUIsS0FBSyx1QkFBdUI7QUFBQSxRQUNqRCxXQUFXLEtBQUs7QUFBQSxRQUNoQixXQUFXLEtBQUs7QUFBQSxRQUNoQixTQUFTLEtBQUs7QUFBQSxRQUNkLGlCQUFpQixLQUFLO0FBQUEsTUFDeEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFdBQUssY0FBYyxZQUFZLElBQUk7QUFDbkMsWUFBTSxPQUFPLENBQUMsUUFBZ0I7QUFDNUIsY0FBTSxNQUFNLE1BQU0sS0FBSyxlQUFlO0FBQ3RDLGFBQUssY0FBYztBQUNuQixZQUFJLENBQUMsS0FBSyxRQUFRO0FBQ2hCLGVBQUssS0FBSyxFQUFFO0FBQUEsUUFDZDtBQUNBLGFBQUssWUFBWTtBQUNqQixhQUFLLFFBQVEsc0JBQXNCLElBQUk7QUFBQSxNQUN6QztBQUNBLFdBQUssUUFBUSxzQkFBc0IsSUFBSTtBQUFBLElBQ3pDO0FBQUEsSUFFUSxTQUFlO0FBQ3JCLFdBQUssR0FBRyxLQUFLO0FBQUEsUUFDWCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osWUFBWSxLQUFLO0FBQUEsUUFDakIsT0FBTyxLQUFLO0FBQUEsUUFDWixPQUFPLEtBQUs7QUFBQSxRQUNaLFFBQVEsS0FBSztBQUFBLFFBQ2IsY0FBYyxLQUFLO0FBQUEsUUFDbkIsZ0JBQWdCLEtBQUs7QUFBQSxRQUNyQixhQUFhLEtBQUssWUFBWTtBQUFBLFFBQzlCLFlBQVksS0FBSyxhQUFhLE1BQU07QUFBQSxRQUNwQyxnQkFBZ0IsS0FBSztBQUFBLFFBQ3JCLHlCQUF5QixLQUFLLDJCQUEyQjtBQUFBLFFBQ3pELGtCQUFrQixLQUFLLG9CQUFvQjtBQUFBLFFBQzNDLG9CQUFvQixLQUFLO0FBQUEsUUFDekIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsV0FBVyxLQUFLO0FBQUEsUUFDaEIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsT0FBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLFFBQzFCLFVBQVUsS0FBSztBQUFBLFFBQ2YsWUFBWSxLQUFLO0FBQUEsUUFDakIsa0JBQWtCLEtBQUs7QUFBQSxRQUN2QixrQkFBa0IsS0FBSztBQUFBLFFBQ3ZCLGFBQWEsS0FBSztBQUFBLE1BQ3BCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxXQUE0QjtBQUNqQyxhQUFPO0FBQUEsUUFDTCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osT0FBTyxLQUFLO0FBQUEsUUFDWixPQUFPO0FBQUEsUUFDUCxZQUFZLEtBQUs7QUFBQSxRQUNqQixTQUFTLEtBQUssYUFBYTtBQUFBLFFBQzNCLGNBQWMsS0FBSztBQUFBLFFBQ25CLGFBQWEsS0FBSyxZQUFZO0FBQUEsUUFDOUIsWUFBWSxLQUFLLGFBQWEsTUFBTTtBQUFBLFFBQ3BDLGNBQWMsS0FBSztBQUFBLFFBQ25CLGFBQWEsS0FBSztBQUFBLFFBQ2xCLGVBQWUsS0FBSyxNQUFNLEtBQUssZ0JBQWdCLEVBQUUsSUFBSTtBQUFBLFFBQ3JELFdBQVcsS0FBSyxpQkFBaUIsS0FBSztBQUFBLFFBQ3RDLFFBQVE7QUFBQSxVQUNOLEdBQUcsS0FBSyxNQUFNLEtBQUssU0FBUyxLQUFLLEVBQUU7QUFBQSxVQUNuQyxHQUFHLEtBQUssTUFBTSxLQUFLLFNBQVMsS0FBSyxFQUFFO0FBQUEsVUFDbkMsZ0JBQWdCLEtBQUs7QUFBQSxRQUN2QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFTyxlQUEyQjtBQUNoQyxZQUFNLFVBQVU7QUFDaEIsYUFBTztBQUFBLFFBQ0wsSUFBSSxRQUFRO0FBQ1YsaUJBQU8sUUFBUSxTQUFTO0FBQUEsUUFDMUI7QUFBQSxRQUNBLEtBQUssQ0FBQyxZQUFvQjtBQUN4QixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3ZELGdCQUFNLEtBQUssVUFBVTtBQUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssS0FBSyxFQUFFO0FBQUEsVUFDZDtBQUNBLGVBQUssWUFBWTtBQUFBLFFBQ25CO0FBQUEsUUFDQSxPQUFPLE1BQU07QUFDWCxlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsUUFBUSxNQUFNO0FBQ1osZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFdBQVcsTUFBTSxLQUFLLGdCQUFnQixLQUFLO0FBQUEsUUFDM0MsY0FBYyxNQUFNLEtBQUssYUFBYTtBQUFBLFFBQ3RDLGlCQUFpQixDQUFDLFFBQWdCLFNBQW9CLEtBQUssZ0JBQWdCLFFBQVEsSUFBSTtBQUFBLFFBQ3ZGLGNBQWMsTUFBTSxLQUFLLGFBQWE7QUFBQSxRQUN0QyxVQUFVLENBQUMsU0FBUyxLQUFLLGNBQWMsSUFBSTtBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBZ0I7QUFDckIsMkJBQXFCLEtBQUssS0FBSztBQUMvQixhQUFPLG9CQUFvQixVQUFVLEtBQUssWUFBWTtBQUN0RCxhQUFPLG9CQUFvQixlQUFlLEtBQUssaUJBQWlCO0FBQ2hFLGFBQU8sb0JBQW9CLGFBQWEsS0FBSyxlQUFlO0FBQzVELGFBQU8sb0JBQW9CLGlCQUFpQixLQUFLLGVBQWU7QUFDaEUsYUFBTyxvQkFBb0IsV0FBVyxLQUFLLGFBQWE7QUFDeEQsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxNQUFNLFFBQVE7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7OztBQ3JrQ0EsaUJBQWUsWUFBMkI7QUFDeEMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxTQUFTLFNBQVMsZUFBZSxjQUFjO0FBQ3JELFVBQU0sU0FBUyxTQUFTLGVBQWUsU0FBUztBQUNoRCxRQUFJLENBQUMsVUFBVSxDQUFDLFFBQVE7QUFDdEIsWUFBTSxJQUFJLE1BQU0sNENBQTRDO0FBQUEsSUFDOUQ7QUFFQSxVQUFNLE9BQU8sSUFBSSxlQUFlLFFBQVEsTUFBTTtBQUM5QyxXQUFPLE9BQU8sS0FBSyxhQUFhO0FBQUEsRUFDbEM7QUFFQSxNQUFJLFNBQVMsZUFBZSxXQUFXO0FBQ3JDLGFBQVMsaUJBQWlCLG9CQUFvQixNQUFNO0FBQ2xELFdBQUssVUFBVTtBQUFBLElBQ2pCLENBQUM7QUFBQSxFQUNILE9BQU87QUFDTCxTQUFLLFVBQVU7QUFBQSxFQUNqQjsiLAogICJuYW1lcyI6IFtdCn0K
