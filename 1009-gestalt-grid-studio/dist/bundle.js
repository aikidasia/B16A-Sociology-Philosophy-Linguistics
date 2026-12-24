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

  // src/levels.ts
  var PALETTE = {
    paper: "#F5F3EE",
    paperAlt: "#EBE7DF",
    gridMinor: "#DCD7CC",
    gridMajor: "#C5BFB2",
    ink: "#1A1A1A",
    inkMuted: "#5C5A54",
    red: "#E63946",
    cobalt: "#1D3557",
    ochre: "#E9C46A",
    sage: "#2A9D8F"
  };
  var LEVELS = [
    // 1. CLOSURE — Kanizsa Triangle Logo Alignment
    {
      id: "closure",
      index: 0,
      lawName: "Closure",
      briefTitle: "Logo Alignment \xB7 Apex Studio",
      clientSubtitle: "Minimalist Brand Identity",
      cols: 8,
      rows: 6,
      plainDefinition: "Your brain automatically fills in missing lines and gaps to see a complete, familiar shape\u2014even when that shape is not actually drawn!",
      briefTask: "Place the 3 notched circles onto the triangle corners so their cutouts face inward and reveal an implied white triangle logo.",
      solveWhy: "Look at the center! Even though no triangle lines were drawn, your brain closed the gaps between the three notches to invent a crisp, bright white triangle.",
      solveRealWorld: "Famous minimalist logos (like panda emblems, sports marks, and tech icons) use Closure to stay clean and memorable with fewer ink strokes.",
      revealType: "kanizsa-triangle",
      fixedProps: [
        { kind: "regMark", col: 4, row: 3, color: PALETTE.gridMajor, label: "APEX" }
      ],
      targets: [
        {
          id: "c_top",
          col: 4,
          row: 1,
          acceptTag: "pac_down",
          hintLabel: "TOP VERTEX",
          ghostKind: "pacman",
          ghostRotation: 90
        },
        {
          id: "c_bl",
          col: 2,
          row: 4,
          acceptTag: "pac_tr",
          hintLabel: "LEFT VERTEX",
          ghostKind: "pacman",
          ghostRotation: -30
        },
        {
          id: "c_br",
          col: 6,
          row: 4,
          acceptTag: "pac_tl",
          hintLabel: "RIGHT VERTEX",
          ghostKind: "pacman",
          ghostRotation: 210
        }
      ],
      pieces: [
        { id: "p_c1", kind: "pacman", color: PALETTE.ink, rotation: 90, tag: "pac_down", label: "Top" },
        { id: "p_c2", kind: "pacman", color: PALETTE.ink, rotation: -30, tag: "pac_tr", label: "Left" },
        { id: "p_c3", kind: "pacman", color: PALETTE.ink, rotation: 210, tag: "pac_tl", label: "Right" }
      ],
      tutorialSteps: [
        "<strong>Drag a notched circle</strong> from the tray onto a matching crosshair on the grid (or tap it, then tap the target).",
        "<strong>Nice snap!</strong> Place the second notched circle so its cutout faces toward the center.",
        "<strong>One last corner!</strong> Snap the final piece to reveal the hidden Kanizsa triangle."
      ]
    },
    // 2. PROXIMITY — Transit Map Station Grouping
    {
      id: "proximity",
      index: 1,
      lawName: "Proximity",
      briefTitle: "Transit Map \xB7 Twin Districts",
      clientSubtitle: "City Wayfinding Infographic",
      cols: 8,
      rows: 6,
      plainDefinition: "Objects placed close together feel like they belong to the same group, while wide empty space separates them into distinct teams.",
      briefTask: "Group the 6 identical station dots into two tight horizontal clusters\u20143 stations in the West Hub and 3 in the East Hub\u2014leaving clean negative space between them.",
      solveWhy: "Even though every station dot looks identical, tightening their spacing instantly splits the clutter into two clear neighborhood hubs.",
      solveRealWorld: "Map makers, textbooks, and web layouts use whitespace and tight spacing so you can scan paragraphs, menus, and map districts without extra borders.",
      revealType: "proximity-clusters",
      fixedProps: [
        { kind: "stationLabel", col: 2, row: 1, color: PALETTE.cobalt, label: "WEST HUB" },
        { kind: "stationLabel", col: 6, row: 1, color: PALETTE.red, label: "EAST HUB" }
      ],
      targets: [
        { id: "pr_w1", col: 1, row: 3, acceptTag: "dot", ghostKind: "circle" },
        { id: "pr_w2", col: 2, row: 3, acceptTag: "dot", ghostKind: "circle" },
        { id: "pr_w3", col: 3, row: 3, acceptTag: "dot", ghostKind: "circle" },
        { id: "pr_e1", col: 5, row: 3, acceptTag: "dot", ghostKind: "circle" },
        { id: "pr_e2", col: 6, row: 3, acceptTag: "dot", ghostKind: "circle" },
        { id: "pr_e3", col: 7, row: 3, acceptTag: "dot", ghostKind: "circle" }
      ],
      pieces: [
        { id: "p_pr1", kind: "circle", color: PALETTE.ink, rotation: 0, tag: "dot" },
        { id: "p_pr2", kind: "circle", color: PALETTE.ink, rotation: 0, tag: "dot" },
        { id: "p_pr3", kind: "circle", color: PALETTE.ink, rotation: 0, tag: "dot" },
        { id: "p_pr4", kind: "circle", color: PALETTE.ink, rotation: 0, tag: "dot" },
        { id: "p_pr5", kind: "circle", color: PALETTE.ink, rotation: 0, tag: "dot" },
        { id: "p_pr6", kind: "circle", color: PALETTE.ink, rotation: 0, tag: "dot" }
      ]
    },
    // 3. SIMILARITY — Dashboard Category Alignment
    {
      id: "similarity",
      index: 2,
      lawName: "Similarity",
      briefTitle: "Analytics Dashboard \xB7 Data Sort",
      clientSubtitle: "Live Metrics Panel",
      cols: 8,
      rows: 6,
      plainDefinition: "Items that share the same color, shape, or size are instantly linked together by your eye as part of the same category.",
      briefTask: "Sort the mixed dashboard tokens into 3 unified columns: Cobalt Circles on the left, Swiss Red Squares in the center, and Ochre Triangles on the right.",
      solveWhy: "Matching shapes and colors act like visual magnets\u2014your brain reads three clean data columns in a split second instead of six scattered pieces.",
      solveRealWorld: "Dashboards, calendars, and subway lines color-code matching icons so you can spot alerts, categories, and trends at a single glance.",
      revealType: "similarity-columns",
      fixedProps: [
        { kind: "columnRail", col: 2, row: 1, color: PALETTE.cobalt, label: "USERS" },
        { kind: "columnRail", col: 4, row: 1, color: PALETTE.red, label: "ALERTS" },
        { kind: "columnRail", col: 6, row: 1, color: PALETTE.ochre, label: "GOALS" },
        // Anchor top row tokens already in place so the pattern is unmistakable
        { kind: "circle", col: 2, row: 2, color: PALETTE.cobalt },
        { kind: "square", col: 4, row: 2, color: PALETTE.red },
        { kind: "triangle", col: 6, row: 2, color: PALETTE.ochre }
      ],
      targets: [
        { id: "s_c1", col: 2, row: 3, acceptTag: "sim_circle", ghostKind: "circle" },
        { id: "s_c2", col: 2, row: 4, acceptTag: "sim_circle", ghostKind: "circle" },
        { id: "s_s1", col: 4, row: 3, acceptTag: "sim_square", ghostKind: "square" },
        { id: "s_s2", col: 4, row: 4, acceptTag: "sim_square", ghostKind: "square" },
        { id: "s_t1", col: 6, row: 3, acceptTag: "sim_tri", ghostKind: "triangle" },
        { id: "s_t2", col: 6, row: 4, acceptTag: "sim_tri", ghostKind: "triangle" }
      ],
      pieces: [
        { id: "p_s1", kind: "square", color: PALETTE.red, rotation: 0, tag: "sim_square" },
        { id: "p_s2", kind: "circle", color: PALETTE.cobalt, rotation: 0, tag: "sim_circle" },
        { id: "p_s3", kind: "triangle", color: PALETTE.ochre, rotation: 0, tag: "sim_tri" },
        { id: "p_s4", kind: "circle", color: PALETTE.cobalt, rotation: 0, tag: "sim_circle" },
        { id: "p_s5", kind: "triangle", color: PALETTE.ochre, rotation: 0, tag: "sim_tri" },
        { id: "p_s6", kind: "square", color: PALETTE.red, rotation: 0, tag: "sim_square" }
      ]
    },
    // 4. CONTINUITY — Wayfinding Metro Route
    {
      id: "continuity",
      index: 3,
      lawName: "Continuity",
      briefTitle: "Wayfinding \xB7 Express Line",
      clientSubtitle: "Smooth Route Architecture",
      cols: 8,
      rows: 6,
      plainDefinition: "Our eyes love to follow smooth, unbroken lines and curves rather than making sharp, awkward jumps.",
      briefTask: "Bridge the gap between Station A and Station B using the straight bars and curved arcs to create one smooth, unbroken route.",
      solveWhy: "Because every bar and curve connects smoothly edge-to-edge, your gaze glides effortlessly from Start to Finish as a single continuous line.",
      solveRealWorld: "Airport signs, GPS navigation lines, and transit maps use smooth curves and aligned rails to guide people quickly without confusion.",
      revealType: "continuity-pulse",
      fixedProps: [
        { kind: "stationLabel", col: 1, row: 2, color: PALETTE.sage, label: "START A" },
        { kind: "bar", col: 2, row: 2, color: PALETTE.cobalt, rotation: 0 },
        { kind: "bar", col: 6, row: 4, color: PALETTE.cobalt, rotation: 0 },
        { kind: "stationLabel", col: 7, row: 4, color: PALETTE.red, label: "END B" }
      ],
      targets: [
        // (3,2): curve from left (W) to down (S) -> arc rotation 90
        { id: "ct_1", col: 3, row: 2, acceptTag: "arc_ws", ghostKind: "arc", ghostRotation: 90 },
        // (3,3): vertical bar -> bar rotation 90
        { id: "ct_2", col: 3, row: 3, acceptTag: "bar_v", ghostKind: "bar", ghostRotation: 90 },
        // (3,4): curve from up (N) to right (E) -> arc rotation 270
        { id: "ct_3", col: 3, row: 4, acceptTag: "arc_ne", ghostKind: "arc", ghostRotation: 270 },
        // (4,4) and (5,4): horizontal bars -> bar rotation 0
        { id: "ct_4", col: 4, row: 4, acceptTag: "bar_h", ghostKind: "bar", ghostRotation: 0 },
        { id: "ct_5", col: 5, row: 4, acceptTag: "bar_h", ghostKind: "bar", ghostRotation: 0 }
      ],
      pieces: [
        { id: "p_ct1", kind: "arc", color: PALETTE.cobalt, rotation: 90, tag: "arc_ws", label: "Turn \u21B4" },
        { id: "p_ct2", kind: "bar", color: PALETTE.cobalt, rotation: 90, tag: "bar_v", label: "Vert" },
        { id: "p_ct3", kind: "arc", color: PALETTE.cobalt, rotation: 270, tag: "arc_ne", label: "Turn \u21B3" },
        { id: "p_ct4", kind: "bar", color: PALETTE.cobalt, rotation: 0, tag: "bar_h", label: "Horiz" },
        { id: "p_ct5", kind: "bar", color: PALETTE.cobalt, rotation: 0, tag: "bar_h", label: "Horiz" }
      ]
    },
    // 5. FIGURE-GROUND — Exhibition Poster Focal Contrast
    {
      id: "figure-ground",
      index: 4,
      lawName: "Figure-Ground",
      briefTitle: "Poster Design \xB7 Kunsthalle",
      clientSubtitle: "Exhibition Focal Hierarchy",
      cols: 8,
      rows: 6,
      plainDefinition: "Your brain automatically splits any image into the main subject in front (the Figure) and the quiet backdrop behind it (the Ground).",
      briefTask: "Frame the exhibition poster with dark Cobalt pillars on the sides and snap the high-contrast Red focal emblem into the center negative space.",
      solveWhy: "Strong contrast and generous breathing room push the dark frame into the Ground so the bold geometric emblem pops unmistakably as the Figure!",
      solveRealWorld: "Book covers, movie posters, and app buttons rely on crisp Figure-Ground contrast so the most important message stands out immediately.",
      revealType: "figure-ground-pop",
      fixedProps: [
        { kind: "posterBg", col: 4, row: 3, color: PALETTE.paperAlt, widthCells: 6, heightCells: 4 },
        { kind: "stationLabel", col: 4, row: 1, color: PALETTE.ink, label: "KUNSTHALLE 2026" }
      ],
      targets: [
        { id: "fg_l1", col: 2, row: 2, acceptTag: "pillar", ghostKind: "frameBlock" },
        { id: "fg_l2", col: 2, row: 4, acceptTag: "pillar", ghostKind: "frameBlock" },
        { id: "fg_r1", col: 6, row: 2, acceptTag: "pillar", ghostKind: "frameBlock" },
        { id: "fg_r2", col: 6, row: 4, acceptTag: "pillar", ghostKind: "frameBlock" },
        { id: "fg_center", col: 4, row: 3, acceptTag: "focal", ghostKind: "diamondRing" }
      ],
      pieces: [
        { id: "p_fg1", kind: "frameBlock", color: PALETTE.cobalt, rotation: 0, tag: "pillar" },
        { id: "p_fg2", kind: "frameBlock", color: PALETTE.cobalt, rotation: 0, tag: "pillar" },
        { id: "p_fg3", kind: "diamondRing", color: PALETTE.red, rotation: 0, tag: "focal", label: "Focal" },
        { id: "p_fg4", kind: "frameBlock", color: PALETTE.cobalt, rotation: 0, tag: "pillar" },
        { id: "p_fg5", kind: "frameBlock", color: PALETTE.cobalt, rotation: 0, tag: "pillar" }
      ]
    },
    // 6. COMMON FATE — Live Traffic Flow Stream
    {
      id: "common-fate",
      index: 5,
      lawName: "Common Fate",
      briefTitle: "Live Traffic \xB7 Wind & Flow",
      clientSubtitle: "Synchronized Motion Map",
      cols: 8,
      rows: 6,
      plainDefinition: "Elements that move or point in the same direction are instantly perceived by your brain as a single coordinated team.",
      briefTask: "Place the 4 eastward chevron markers into the open flow corridor so all directional arrows pulse and travel together in one unified stream.",
      solveWhy: "Shared direction and synchronized motion override everything else\u2014your brain immediately links all six chevrons into one smooth current!",
      solveRealWorld: "Weather wind maps, traffic dashboards, and game UI indicators use Common Fate so viewers instantly read direction and momentum.",
      revealType: "common-fate-stream",
      fixedProps: [
        { kind: "flowGuide", col: 4, row: 3, color: PALETTE.sage, widthCells: 6, heightCells: 2 },
        { kind: "chevron", col: 2, row: 2, color: PALETTE.sage, rotation: 0 },
        { kind: "chevron", col: 6, row: 4, color: PALETTE.sage, rotation: 0 }
      ],
      targets: [
        { id: "cf_1", col: 4, row: 2, acceptTag: "chev_e", ghostKind: "chevron", ghostRotation: 0 },
        { id: "cf_2", col: 6, row: 2, acceptTag: "chev_e", ghostKind: "chevron", ghostRotation: 0 },
        { id: "cf_3", col: 2, row: 4, acceptTag: "chev_e", ghostKind: "chevron", ghostRotation: 0 },
        { id: "cf_4", col: 4, row: 4, acceptTag: "chev_e", ghostKind: "chevron", ghostRotation: 0 }
      ],
      pieces: [
        { id: "p_cf1", kind: "chevron", color: PALETTE.sage, rotation: 0, tag: "chev_e" },
        { id: "p_cf2", kind: "chevron", color: PALETTE.sage, rotation: 0, tag: "chev_e" },
        { id: "p_cf3", kind: "chevron", color: PALETTE.sage, rotation: 0, tag: "chev_e" },
        { id: "p_cf4", kind: "chevron", color: PALETTE.sage, rotation: 0, tag: "chev_e" }
      ]
    }
  ];
  var SANDBOX_PRESETS = [
    {
      name: "Kanizsa Lab",
      items: [
        { id: "sb_1", kind: "pacman", color: PALETTE.ink, col: 4, row: 1, rotation: 90 },
        { id: "sb_2", kind: "pacman", color: PALETTE.ink, col: 2, row: 4, rotation: -30 },
        { id: "sb_3", kind: "pacman", color: PALETTE.ink, col: 6, row: 4, rotation: 210 }
      ]
    },
    {
      name: "Proximity Matrix",
      items: [
        { id: "sb_p1", kind: "circle", color: PALETTE.cobalt, col: 2, row: 2, rotation: 0 },
        { id: "sb_p2", kind: "circle", color: PALETTE.cobalt, col: 3, row: 2, rotation: 0 },
        { id: "sb_p3", kind: "circle", color: PALETTE.cobalt, col: 2, row: 3, rotation: 0 },
        { id: "sb_p4", kind: "circle", color: PALETTE.red, col: 5, row: 3, rotation: 0 },
        { id: "sb_p5", kind: "circle", color: PALETTE.red, col: 6, row: 3, rotation: 0 },
        { id: "sb_p6", kind: "circle", color: PALETTE.red, col: 6, row: 4, rotation: 0 }
      ]
    },
    {
      name: "Flow Stream",
      items: [
        { id: "sb_f1", kind: "chevron", color: PALETTE.sage, col: 2, row: 3, rotation: 0 },
        { id: "sb_f2", kind: "chevron", color: PALETTE.sage, col: 3, row: 3, rotation: 0 },
        { id: "sb_f3", kind: "chevron", color: PALETTE.sage, col: 4, row: 3, rotation: 0 },
        { id: "sb_f4", kind: "chevron", color: PALETTE.sage, col: 5, row: 3, rotation: 0 },
        { id: "sb_f5", kind: "chevron", color: PALETTE.sage, col: 6, row: 3, rotation: 0 }
      ]
    }
  ];

  // src/renderer.ts
  function computeLayout(width, height, cols, rows, _isSandbox) {
    const isPortrait = height > width * 1.05 || width < 640;
    const pad = isPortrait ? 14 : 24;
    const usableH = Math.max(200, height);
    if (isPortrait) {
      const trayH = Math.max(92, Math.min(132, usableH * 0.24));
      const availW = Math.max(180, width - pad * 2);
      const availH = Math.max(160, usableH - trayH - pad * 2 - 12);
      const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
      const gridW = cellSize * cols;
      const gridH = cellSize * rows;
      const gridX = Math.floor((width - gridW) / 2);
      const gridY = Math.floor(pad + (availH - gridH) / 2);
      return {
        width,
        height,
        isPortrait,
        gridX,
        gridY,
        gridW,
        gridH,
        cellSize,
        cols,
        rows,
        trayX: pad,
        trayY: Math.floor(usableH - trayH - pad / 2),
        trayW: width - pad * 2,
        trayH: Math.floor(trayH)
      };
    } else {
      const trayW = Math.max(150, Math.min(230, width * 0.24));
      const availW = Math.max(240, width - trayW - pad * 3);
      const availH = Math.max(200, usableH - pad * 2);
      const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
      const gridW = cellSize * cols;
      const gridH = cellSize * rows;
      const gridX = Math.floor(pad + (availW - gridW) / 2);
      const gridY = Math.floor(pad + (availH - gridH) / 2);
      return {
        width,
        height,
        isPortrait,
        gridX,
        gridY,
        gridW,
        gridH,
        cellSize,
        cols,
        rows,
        trayX: Math.floor(width - trayW - pad),
        trayY: pad,
        trayW: Math.floor(trayW),
        trayH: Math.floor(usableH - pad * 2)
      };
    }
  }
  function gridToPixel(layout, col, row) {
    return {
      x: layout.gridX + col * layout.cellSize,
      y: layout.gridY + row * layout.cellSize
    };
  }
  function pixelToGrid(layout, x, y) {
    return {
      col: Math.round((x - layout.gridX) / layout.cellSize),
      row: Math.round((y - layout.gridY) / layout.cellSize)
    };
  }
  function drawShape(ctx, kind, x, y, size, color, rotationDeg = 0, alpha = 1, time = 0, animateMotion = false) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rotationDeg * Math.PI / 180);
    if (animateMotion && kind === "chevron") {
      const wave = Math.sin(time * 4.2 + x * 0.015) * (size * 0.09);
      ctx.translate(wave, 0);
    }
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    const r = size * 0.42;
    switch (kind) {
      case "pacman": {
        const mouthHalf = Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r * 1.12, mouthHalf, Math.PI * 2 - mouthHalf, false);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "circle": {
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "square": {
        const s = r * 1.56;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        break;
      }
      case "triangle": {
        const h = r * 1.65;
        const w = r * 1.75;
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.56);
        ctx.lineTo(w / 2, h * 0.44);
        ctx.lineTo(-w / 2, h * 0.44);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "bar": {
        const thickness = Math.max(8, size * 0.24);
        const len = size * 1.02;
        ctx.fillRect(-len / 2, -thickness / 2, len, thickness);
        break;
      }
      case "arc": {
        const half = size * 0.5;
        const thickness = Math.max(8, size * 0.24);
        ctx.lineWidth = thickness;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.arc(half, half, half, Math.PI, Math.PI * 1.5, false);
        ctx.stroke();
        break;
      }
      case "chevron": {
        const w = r * 1.3;
        const h = r * 1.45;
        const t = Math.max(5, size * 0.16);
        ctx.lineWidth = t;
        ctx.lineCap = "square";
        ctx.lineJoin = "miter";
        ctx.beginPath();
        ctx.moveTo(-w * 0.45, -h * 0.55);
        ctx.lineTo(w * 0.48, 0);
        ctx.lineTo(-w * 0.45, h * 0.55);
        ctx.stroke();
        break;
      }
      case "frameBlock": {
        const bw = size * 0.72;
        const bh = size * 1.38;
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
        ctx.strokeStyle = PALETTE.paper;
        ctx.lineWidth = 2;
        ctx.strokeRect(-bw / 2 + 5, -bh / 2 + 5, bw - 10, bh - 10);
        break;
      }
      case "diamondRing": {
        const outer = r * 1.25;
        const inner = r * 0.52;
        ctx.beginPath();
        ctx.moveTo(0, -outer);
        ctx.lineTo(outer, 0);
        ctx.lineTo(0, outer);
        ctx.lineTo(-outer, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.paper;
        ctx.beginPath();
        ctx.arc(0, 0, inner, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }
  function renderStudio(ctx, state) {
    const { layout, time } = state;
    const { width, height } = layout;
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, width, height);
    if (state.screen === "title") {
      drawTitleBackdrop(ctx, width, height, time);
      return;
    }
    drawDraftingGrid(ctx, layout, state.inspectorEnabled);
    if (state.mode === "campaign") {
      drawFixedProps(ctx, layout, state.level.fixedProps, time);
      drawTargetSlots(
        ctx,
        layout,
        state.level.targets,
        state.pieces,
        state.inspectorEnabled,
        state.hintTargetId,
        state.hintPulse,
        state.hoverGrid,
        time
      );
      if (state.solved) {
        drawSolveReveal(ctx, layout, state.level, state.solveAnim, time);
      }
      drawTrayPanel(ctx, layout, "SHAPE TRAY", state.pieces.filter((p) => !p.placedSlotId).length);
      for (const p of state.pieces) {
        if (p.placedSlotId && p.def.id !== state.draggingPieceId) {
          drawRuntimePiece(ctx, layout, p, false, p.def.id === state.selectedPieceId, time, state.level.id === "common-fate");
        }
      }
      for (const p of state.pieces) {
        if (!p.placedSlotId && p.def.id !== state.draggingPieceId) {
          drawRuntimePiece(ctx, layout, p, false, p.def.id === state.selectedPieceId, time, state.level.id === "common-fate");
        }
      }
      if (state.draggingPieceId) {
        const dp = state.pieces.find((p) => p.def.id === state.draggingPieceId);
        if (dp) {
          drawRuntimePiece(ctx, layout, dp, true, true, time, false);
        }
      }
    } else {
      if (state.hoverGrid) {
        const pt = gridToPixel(layout, state.hoverGrid.col, state.hoverGrid.row);
        ctx.save();
        ctx.strokeStyle = PALETTE.cobalt;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(
          pt.x - layout.cellSize * 0.45,
          pt.y - layout.cellSize * 0.45,
          layout.cellSize * 0.9,
          layout.cellSize * 0.9
        );
        ctx.restore();
      }
      if (state.inspectorEnabled && state.sandboxItems.length > 1) {
        drawSandboxGuides(ctx, layout, state.sandboxItems);
      }
      for (const item of state.sandboxItems) {
        const isSelected = item.id === state.selectedSandboxId;
        if (isSelected) {
          ctx.save();
          ctx.strokeStyle = PALETTE.red;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(
            item.x - layout.cellSize * 0.48,
            item.y - layout.cellSize * 0.48,
            layout.cellSize * 0.96,
            layout.cellSize * 0.96
          );
          ctx.restore();
        }
        if (item.snapPulse > 0) {
          ctx.save();
          ctx.strokeStyle = PALETTE.sage;
          ctx.globalAlpha = item.snapPulse;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(item.x, item.y, layout.cellSize * (0.45 + (1 - item.snapPulse) * 0.25), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        drawShape(ctx, item.kind, item.x, item.y, layout.cellSize * 0.92, item.color, item.rotation, 1, time, true);
      }
      drawTrayPanel(ctx, layout, "SANDBOX PALETTE", state.sandboxPalette.length);
      const iconSize = Math.min(layout.cellSize * 0.78, layout.isPortrait ? 40 : 48);
      for (const entry of state.sandboxPalette) {
        drawShape(ctx, entry.kind, entry.x, entry.y, iconSize, state.sandboxColor, 0, 1, time, false);
        ctx.save();
        ctx.fillStyle = PALETTE.inkMuted;
        ctx.font = "700 9px SpaceMono, monospace";
        ctx.textAlign = "center";
        ctx.fillText(entry.label, entry.x, entry.y + iconSize * 0.62);
        ctx.restore();
      }
    }
  }
  function drawTitleBackdrop(ctx, width, height, time) {
    const step = 48;
    ctx.save();
    ctx.strokeStyle = PALETTE.gridMinor;
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
    const cx = width * 0.16;
    const cy = height * 0.26;
    const s = Math.min(width, height) * 0.14;
    const rotOffset = Math.sin(time * 0.7) * 6;
    drawShape(ctx, "pacman", cx, cy - s * 0.65, s, PALETTE.ink, 90 + rotOffset, 0.88);
    drawShape(ctx, "pacman", cx - s * 0.65, cy + s * 0.45, s, PALETTE.ink, -30 - rotOffset, 0.88);
    drawShape(ctx, "pacman", cx + s * 0.65, cy + s * 0.45, s, PALETTE.ink, 210 + rotOffset, 0.88);
    const rx = width * 0.84;
    const ry = height * 0.72;
    for (let i = -1; i <= 1; i++) {
      drawShape(ctx, "chevron", rx + i * (s * 0.48), ry, s * 0.68, PALETTE.sage, 0, 0.82, time, true);
    }
    const pulse = 1 + Math.sin(time * 1.4) * 0.05;
    drawShape(ctx, "circle", width * 0.86, height * 0.2, s * 0.9 * pulse, PALETTE.cobalt, 0, 0.85);
    drawShape(ctx, "square", width * 0.14, height * 0.78, s * 0.75, PALETTE.red, time * 8, 0.85);
    drawShape(ctx, "triangle", width * 0.24, height * 0.82, s * 0.55, PALETTE.ochre, 0, 0.9);
    ctx.restore();
  }
  function drawDraftingGrid(ctx, layout, inspector) {
    const { gridX, gridY, gridW, gridH, cellSize, cols, rows } = layout;
    ctx.save();
    ctx.fillStyle = "#FAF8F4";
    ctx.fillRect(gridX, gridY, gridW, gridH);
    ctx.strokeStyle = inspector ? PALETTE.gridMajor : PALETTE.gridMinor;
    ctx.lineWidth = 1;
    for (let c = 0; c <= cols; c++) {
      const x = gridX + c * cellSize + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, gridY);
      ctx.lineTo(x, gridY + gridH);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      const y = gridY + r * cellSize + 0.5;
      ctx.beginPath();
      ctx.moveTo(gridX, y);
      ctx.lineTo(gridX + gridW, y);
      ctx.stroke();
    }
    if (inspector) {
      ctx.strokeStyle = "rgba(29, 53, 87, 0.22)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(gridX + gridW / 2, gridY);
      ctx.lineTo(gridX + gridW / 2, gridY + gridH);
      ctx.moveTo(gridX, gridY + gridH / 2);
      ctx.lineTo(gridX + gridW, gridY + gridH / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = PALETTE.gridMajor;
    for (let c = 1; c < cols; c++) {
      for (let r = 1; r < rows; r++) {
        ctx.fillRect(gridX + c * cellSize - 1, gridY + r * cellSize - 1, 2, 2);
      }
    }
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(gridX, gridY, gridW, gridH);
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = "700 10px SpaceMono, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    for (let c = 0; c <= cols; c++) {
      if (c > 0 && c < cols) {
        ctx.fillText(String.fromCharCode(64 + c), gridX + c * cellSize, gridY - 4);
      }
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let r = 0; r <= rows; r++) {
      if (r > 0 && r < rows) {
        ctx.fillText(String(r), gridX - 6, gridY + r * cellSize);
      }
    }
    ctx.restore();
  }
  function drawFixedProps(ctx, layout, props, time) {
    for (const prop of props) {
      const pt = gridToPixel(layout, prop.col, prop.row);
      if (prop.kind === "posterBg") {
        const w = (prop.widthCells ?? 4) * layout.cellSize;
        const h = (prop.heightCells ?? 4) * layout.cellSize;
        ctx.save();
        ctx.fillStyle = prop.color;
        ctx.fillRect(pt.x - w / 2, pt.y - h / 2, w, h);
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pt.x - w / 2, pt.y - h / 2, w, h);
        ctx.restore();
      } else if (prop.kind === "flowGuide") {
        const w = (prop.widthCells ?? 6) * layout.cellSize;
        const h = (prop.heightCells ?? 2) * layout.cellSize;
        ctx.save();
        ctx.fillStyle = "rgba(42, 157, 143, 0.08)";
        ctx.fillRect(pt.x - w / 2, pt.y - h / 2 - layout.cellSize * 0.45, w, h + layout.cellSize * 0.9);
        ctx.strokeStyle = "rgba(42, 157, 143, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -time * 28;
        for (const dy of [-layout.cellSize, layout.cellSize]) {
          ctx.beginPath();
          ctx.moveTo(pt.x - w / 2 + 8, pt.y + dy);
          ctx.lineTo(pt.x + w / 2 - 8, pt.y + dy);
          ctx.stroke();
        }
        ctx.restore();
      } else if (prop.kind === "stationLabel") {
        ctx.save();
        ctx.font = "700 11px SpaceMono, monospace";
        const label = prop.label ?? "";
        const tw = ctx.measureText(label).width;
        const bw = tw + 14;
        const bh = 22;
        ctx.fillStyle = prop.color;
        ctx.fillRect(pt.x - bw / 2, pt.y - bh / 2, bw, bh);
        ctx.fillStyle = PALETTE.paper;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, pt.x, pt.y + 0.5);
        ctx.restore();
      } else if (prop.kind === "columnRail") {
        ctx.save();
        const railH = layout.cellSize * 3.4;
        ctx.strokeStyle = prop.color;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y + 12);
        ctx.lineTo(pt.x, pt.y + railH);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.font = "700 11px SpaceMono, monospace";
        const label = prop.label ?? "";
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = prop.color;
        ctx.fillRect(pt.x - tw / 2 - 8, pt.y - 11, tw + 16, 22);
        ctx.fillStyle = prop.color === PALETTE.ochre ? PALETTE.ink : PALETTE.paper;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, pt.x, pt.y + 0.5);
        ctx.restore();
      } else if (prop.kind === "regMark") {
        ctx.save();
        ctx.strokeStyle = PALETTE.gridMajor;
        ctx.lineWidth = 1;
        const s = layout.cellSize * 0.3;
        ctx.beginPath();
        ctx.moveTo(pt.x - s, pt.y);
        ctx.lineTo(pt.x + s, pt.y);
        ctx.moveTo(pt.x, pt.y - s);
        ctx.lineTo(pt.x, pt.y + s);
        ctx.stroke();
        ctx.restore();
      } else {
        drawShape(
          ctx,
          prop.kind,
          pt.x,
          pt.y,
          layout.cellSize * (prop.scale ?? 0.94),
          prop.color,
          prop.rotation ?? 0,
          1,
          time,
          prop.kind === "chevron"
        );
      }
    }
  }
  function drawTargetSlots(ctx, layout, targets, pieces, inspector, hintTargetId, hintPulse, hoverGrid, time) {
    for (const target of targets) {
      const occupied = pieces.some((p) => p.placedSlotId === target.id);
      if (occupied) continue;
      const pt = gridToPixel(layout, target.col, target.row);
      const isHint = hintTargetId === target.id && hintPulse > 0;
      const isHover = hoverGrid !== null && hoverGrid.col === target.col && hoverGrid.row === target.row;
      const r = layout.cellSize * 0.36;
      ctx.save();
      ctx.strokeStyle = isHint ? PALETTE.red : isHover ? PALETTE.cobalt : PALETTE.gridMajor;
      ctx.lineWidth = isHint ? 2.5 : isHover ? 2 : 1.5;
      ctx.setLineDash(isHint ? [5, 4] : [3, 3]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isHint ? r * (1.06 + Math.sin(time * 7) * 0.08) : r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = isHint ? PALETTE.red : PALETTE.inkMuted;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(pt.x - 5, pt.y);
      ctx.lineTo(pt.x + 5, pt.y);
      ctx.moveTo(pt.x, pt.y - 5);
      ctx.lineTo(pt.x, pt.y + 5);
      ctx.stroke();
      if (isHint || inspector) {
        const ghostAlpha = isHint ? 0.28 + Math.sin(time * 6) * 0.12 : 0.14;
        drawShape(
          ctx,
          target.ghostKind,
          pt.x,
          pt.y,
          layout.cellSize * 0.92,
          isHint ? PALETTE.red : PALETTE.cobalt,
          target.ghostRotation ?? 0,
          ghostAlpha,
          time,
          false
        );
      }
      ctx.restore();
    }
  }
  function drawSolveReveal(ctx, layout, level, solveAnim, time) {
    const ease = 1 - Math.pow(1 - Math.min(1, solveAnim), 3);
    ctx.save();
    if (level.revealType === "kanizsa-triangle") {
      const p1 = gridToPixel(layout, 4, 1);
      const p2 = gridToPixel(layout, 2, 4);
      const p3 = gridToPixel(layout, 6, 4);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * ease})`;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(42, 157, 143, ${0.85 * ease})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -time * 18;
      ctx.stroke();
    } else if (level.revealType === "proximity-clusters") {
      const wLeft = gridToPixel(layout, 1, 3);
      const wRight = gridToPixel(layout, 3, 3);
      const eLeft = gridToPixel(layout, 5, 3);
      const eRight = gridToPixel(layout, 7, 3);
      const pad = layout.cellSize * 0.56;
      ctx.strokeStyle = PALETTE.cobalt;
      ctx.globalAlpha = 0.85 * ease;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(wLeft.x - pad, wLeft.y - pad, wRight.x - wLeft.x + pad * 2, pad * 2);
      ctx.strokeStyle = PALETTE.red;
      ctx.strokeRect(eLeft.x - pad, eLeft.y - pad, eRight.x - eLeft.x + pad * 2, pad * 2);
    } else if (level.revealType === "similarity-columns") {
      const cols = [
        { col: 2, color: PALETTE.cobalt },
        { col: 4, color: PALETTE.red },
        { col: 6, color: PALETTE.ochre }
      ];
      for (const c of cols) {
        const top = gridToPixel(layout, c.col, 2);
        const bot = gridToPixel(layout, c.col, 4);
        ctx.fillStyle = c.color;
        ctx.globalAlpha = 0.12 * ease;
        ctx.fillRect(
          top.x - layout.cellSize * 0.52,
          top.y - layout.cellSize * 0.52,
          layout.cellSize * 1.04,
          bot.y - top.y + layout.cellSize * 1.04
        );
      }
    } else if (level.revealType === "continuity-pulse") {
      const waypoints = [
        gridToPixel(layout, 1.5, 2),
        gridToPixel(layout, 3, 2),
        gridToPixel(layout, 3, 4),
        gridToPixel(layout, 6.5, 4)
      ];
      const cycle = time * 0.45 % 1;
      const totalSegs = waypoints.length - 1;
      const segPos = cycle * totalSegs;
      const idx = Math.min(totalSegs - 1, Math.floor(segPos));
      const localT = segPos - idx;
      const px = waypoints[idx].x + (waypoints[idx + 1].x - waypoints[idx].x) * localT;
      const py = waypoints[idx].y + (waypoints[idx + 1].y - waypoints[idx].y) * localT;
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(7, layout.cellSize * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.paper;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (level.revealType === "figure-ground-pop") {
      const center = gridToPixel(layout, 4, 3);
      ctx.strokeStyle = PALETTE.red;
      ctx.globalAlpha = (0.4 + Math.sin(time * 4) * 0.25) * ease;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(center.x, center.y, layout.cellSize * 0.78, 0, Math.PI * 2);
      ctx.stroke();
    } else if (level.revealType === "common-fate-stream") {
      const start = gridToPixel(layout, 1.4, 3);
      const end = gridToPixel(layout, 6.6, 3);
      ctx.strokeStyle = PALETTE.sage;
      ctx.globalAlpha = 0.75 * ease;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -time * 55;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawTrayPanel(ctx, layout, title, remainingCount) {
    const { trayX, trayY, trayW, trayH } = layout;
    ctx.save();
    ctx.fillStyle = PALETTE.paperAlt;
    ctx.fillRect(trayX, trayY, trayW, trayH);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(trayX, trayY, trayW, trayH);
    const headerH = 24;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(trayX, trayY, trayW, headerH);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = "700 10px SpaceMono, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, trayX + 10, trayY + headerH / 2 + 0.5);
    ctx.textAlign = "right";
    ctx.fillStyle = PALETTE.ochre;
    ctx.fillText(`${remainingCount}`, trayX + trayW - 10, trayY + headerH / 2 + 0.5);
    ctx.restore();
  }
  function drawRuntimePiece(ctx, layout, piece, isDragging, isSelected, time, animateCommonFate) {
    const inTray = piece.placedSlotId === null && !isDragging && !piece.animating;
    const size = inTray ? Math.min(layout.cellSize * 0.82, layout.isPortrait ? 46 : 56) : layout.cellSize * 0.94;
    ctx.save();
    if (piece.errorGlow > 0) {
      ctx.save();
      ctx.fillStyle = PALETTE.red;
      ctx.globalAlpha = Math.min(0.45, piece.errorGlow * 0.7);
      ctx.beginPath();
      ctx.arc(piece.x, piece.y, size * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (piece.snapPulse > 0) {
      ctx.save();
      ctx.strokeStyle = PALETTE.sage;
      ctx.globalAlpha = piece.snapPulse;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(piece.x, piece.y, size * (0.48 + (1 - piece.snapPulse) * 0.35), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (isSelected && !isDragging && !piece.placedSlotId) {
      ctx.save();
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(piece.x, piece.y, size * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (isDragging) {
      ctx.save();
      ctx.shadowColor = "rgba(26, 26, 26, 0.28)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 8;
      drawShape(
        ctx,
        piece.def.kind,
        piece.x,
        piece.y - 3,
        size * 1.06,
        piece.def.color,
        piece.rotation,
        1,
        time,
        false
      );
      ctx.restore();
    } else {
      drawShape(
        ctx,
        piece.def.kind,
        piece.x,
        piece.y,
        size,
        piece.errorGlow > 0.15 ? PALETTE.red : piece.def.color,
        piece.rotation,
        1,
        time,
        animateCommonFate && piece.placedSlotId !== null
      );
    }
    ctx.restore();
  }
  function drawSandboxGuides(ctx, layout, items) {
    ctx.save();
    ctx.strokeStyle = "rgba(230, 57, 70, 0.32)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const dist = Math.hypot(a.col - b.col, a.row - b.row);
        if (dist <= 1.5) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // src/studio.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedLevels: [],
    seenBriefs: [],
    currentLevelIndex: 0,
    inspectorEnabled: false,
    muted: false
  };
  var SANDBOX_PALETTE_KINDS = [
    { kind: "pacman", label: "NOTCH" },
    { kind: "circle", label: "DOT" },
    { kind: "square", label: "BLOCK" },
    { kind: "triangle", label: "TRI" },
    { kind: "arc", label: "ARC" },
    { kind: "bar", label: "BAR" },
    { kind: "chevron", label: "FLOW" }
  ];
  var SANDBOX_COLORS = [
    PALETTE.ink,
    PALETTE.red,
    PALETTE.cobalt,
    PALETTE.ochre,
    PALETTE.sage
  ];
  var GestaltStudio = class {
    canvas;
    ctx;
    audio;
    audioUnlocked = false;
    audioLoaded = false;
    layout;
    screen = "title";
    mode = "campaign";
    levelIndex = 0;
    saveData = structuredClone(DEFAULT_SAVE);
    pieces = [];
    solved = false;
    solveAnim = 0;
    solveModalScheduled = false;
    solveModalTimer = 0;
    // Interaction state
    draggingPieceId = null;
    selectedPieceId = null;
    dragOffsetX = 0;
    dragOffsetY = 0;
    pointerX = 0;
    pointerY = 0;
    hoverGrid = null;
    // Hint & stall detection
    inspectorEnabled = false;
    stallTimer = 0;
    hintTargetId = null;
    hintPulse = 0;
    // Sandbox state
    sandboxItems = [];
    sandboxPalette = [];
    sandboxColor = PALETTE.ink;
    selectedSandboxId = null;
    draggingSandboxId = null;
    sandboxPresetIdx = 0;
    sandboxNextId = 1;
    // Simulation loop
    rafId = 0;
    lastTs = 0;
    time = 0;
    paused = false;
    unsubscribeAutoSave = null;
    // DOM elements
    elHudNum = document.getElementById("hud-level-num");
    elHudLaw = document.getElementById("hud-level-law");
    elHudBrief = document.getElementById("hud-level-brief");
    elHudProgress = document.getElementById("hud-progress");
    elTutorialBanner = document.getElementById("tutorial-banner");
    elTutorialStep = document.getElementById("tutorial-step-tag");
    elTutorialCopy = document.getElementById("tutorial-copy");
    elSandboxBar = document.getElementById("sandbox-bar");
    elSandboxSwatches = document.getElementById("sandbox-swatches");
    elSandboxInspector = document.getElementById("sandbox-inspector-readout");
    elTitleOverlay = document.getElementById("title-overlay");
    elBriefOverlay = document.getElementById("brief-overlay");
    elSolveOverlay = document.getElementById("solve-overlay");
    elLevelsOverlay = document.getElementById("levels-overlay");
    btnInspector = document.getElementById("btn-inspector");
    btnMute = document.getElementById("btn-mute");
    btnHint = document.getElementById("btn-hint");
    btnBrief = document.getElementById("btn-brief");
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.55,
        muteStorageKey: "gestalt_studio_muted",
        defaultSfxMinGapMs: 40
      });
      this.layout = computeLayout(window.innerWidth, window.innerHeight - 54, 8, 6, false);
      this.bindUI();
      this.bindCanvasEvents();
      this.bindKeyboard();
      this.initSandboxSwatches();
      this.handleResize();
      this.loadLevel(0, false);
      window.addEventListener("resize", this.handleResize);
      void this.hydrateSave();
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    async hydrateSave() {
      try {
        const raw = await loadState("gestalt_save_v1", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          const validIds = new Set(LEVELS.map((l) => l.id));
          const completed = Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((id) => validIds.has(id)) : [];
          const seen = Array.isArray(raw.seenBriefs) ? raw.seenBriefs.filter((id) => validIds.has(id)) : [];
          const lvlIdx = typeof raw.currentLevelIndex === "number" && Number.isFinite(raw.currentLevelIndex) && raw.currentLevelIndex >= 0 && raw.currentLevelIndex < LEVELS.length ? raw.currentLevelIndex : 0;
          this.saveData = {
            schemaVersion: 1,
            completedLevels: completed,
            seenBriefs: seen,
            currentLevelIndex: lvlIdx,
            inspectorEnabled: Boolean(raw.inspectorEnabled),
            muted: Boolean(raw.muted)
          };
          this.inspectorEnabled = this.saveData.inspectorEnabled;
          this.btnInspector.classList.toggle("active", this.inspectorEnabled);
          if (this.saveData.muted) {
            this.audio.setMuted(true);
          }
          this.updateMuteButton();
          this.updateHud();
        }
      } catch {
      }
      this.unsubscribeAutoSave = registerAutoSave(() => ({ gestalt_save_v1: this.buildSaveSnapshot() }), {
        intervalMs: 12e3
      });
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        completedLevels: [...this.saveData.completedLevels],
        seenBriefs: [...this.saveData.seenBriefs],
        currentLevelIndex: this.levelIndex,
        inspectorEnabled: this.inspectorEnabled,
        muted: this.audio.isMuted()
      };
    }
    persistSave() {
      this.saveData = this.buildSaveSnapshot();
      void saveState("gestalt_save_v1", this.saveData);
    }
    audioLoading = false;
    async ensureAudioUnlocked() {
      if (!this.audioUnlocked) {
        this.audioUnlocked = true;
        await this.audio.unlock();
      }
      if (!this.audioLoaded && !this.audioLoading) {
        this.audioLoading = true;
        await this.audio.load({
          bgm: "assets/audio/bgm_studio.mp3",
          pickup: "assets/audio/sfx_pickup.wav",
          snap: "assets/audio/sfx_snap.wav",
          error: "assets/audio/sfx_error.wav",
          solve: "assets/audio/sfx_solve.wav",
          hint: "assets/audio/sfx_hint.wav",
          click: "assets/audio/sfx_click.wav"
        });
        this.audioLoaded = true;
        this.audioLoading = false;
        if (!this.audio.isMuted()) {
          this.audio.playBgm("bgm", { loop: true, volume: 0.22, fadeMs: 700 });
        }
      }
    }
    playSfx(key) {
      if (!this.audioUnlocked || !this.audioLoaded || this.audio.isMuted()) return;
      this.audio.playSfx(key);
    }
    bindUI() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const controlsCopy = document.getElementById("title-controls-copy");
      if (controlsCopy && isCoarse) {
        controlsCopy.textContent = "Drag shapes from the tray onto the alignment grid, or tap a shape and tap a grid crosshair. Snap every piece into place to unlock clarity.";
      }
      document.getElementById("btn-start")?.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.startCampaign(0);
      });
      document.getElementById("btn-title-sandbox")?.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.openSandbox();
      });
      this.btnBrief.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        if (this.mode === "campaign") {
          this.showBriefModal(LEVELS[this.levelIndex]);
        }
      });
      this.btnHint.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.triggerHint();
      });
      this.btnInspector.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.inspectorEnabled = !this.inspectorEnabled;
        this.btnInspector.classList.toggle("active", this.inspectorEnabled);
        this.persistSave();
      });
      document.getElementById("btn-levels")?.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.openLevelsModal();
      });
      this.btnMute.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.audio.toggleMute();
        this.updateMuteButton();
        if (!this.audio.isMuted()) {
          this.audio.playBgm("bgm", { loop: true, volume: 0.22, fadeMs: 400 });
          this.playSfx("click");
        }
        this.persistSave();
      });
      document.getElementById("btn-brief-go")?.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.elBriefOverlay.classList.remove("visible");
      });
      document.getElementById("btn-solve-next")?.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.elSolveOverlay.classList.remove("visible");
        if (this.levelIndex + 1 < LEVELS.length) {
          this.startCampaign(this.levelIndex + 1);
        } else {
          this.openSandbox();
        }
      });
      document.getElementById("btn-solve-replay")?.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.elSolveOverlay.classList.remove("visible");
        this.loadLevel(this.levelIndex, false);
      });
      document.getElementById("btn-levels-close")?.addEventListener("click", () => {
        this.playSfx("click");
        this.elLevelsOverlay.classList.remove("visible");
      });
      document.getElementById("btn-open-sandbox")?.addEventListener("click", () => {
        void this.ensureAudioUnlocked();
        this.playSfx("click");
        this.elLevelsOverlay.classList.remove("visible");
        this.openSandbox();
      });
      document.getElementById("btn-sb-rotate")?.addEventListener("click", () => {
        this.playSfx("click");
        this.rotateSelectedSandbox();
      });
      document.getElementById("btn-sb-preset")?.addEventListener("click", () => {
        this.playSfx("snap");
        this.loadNextSandboxPreset();
      });
      document.getElementById("btn-sb-clear")?.addEventListener("click", () => {
        this.playSfx("error");
        this.sandboxItems = [];
        this.selectedSandboxId = null;
        this.updateSandboxInspector();
      });
    }
    initSandboxSwatches() {
      this.elSandboxSwatches.innerHTML = "";
      for (const color of SANDBOX_COLORS) {
        const btn = document.createElement("button");
        btn.className = "swatch" + (color === this.sandboxColor ? " selected" : "");
        btn.style.backgroundColor = color;
        btn.title = `Select ink ${color}`;
        btn.addEventListener("click", () => {
          this.playSfx("click");
          this.sandboxColor = color;
          for (const child of Array.from(this.elSandboxSwatches.children)) {
            child.classList.remove("selected");
          }
          btn.classList.add("selected");
          if (this.selectedSandboxId) {
            const item = this.sandboxItems.find((i) => i.id === this.selectedSandboxId);
            if (item) {
              item.color = color;
              this.updateSandboxInspector();
            }
          }
        });
        this.elSandboxSwatches.appendChild(btn);
      }
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "OFF" : "SFX";
      this.btnMute.classList.toggle("active", !muted);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") return;
        const key = e.key.toLowerCase();
        if (key === "h" && this.mode === "campaign") {
          this.triggerHint();
        } else if (key === "g") {
          this.inspectorEnabled = !this.inspectorEnabled;
          this.btnInspector.classList.toggle("active", this.inspectorEnabled);
          this.playSfx("click");
          this.persistSave();
        } else if (key === "r" && this.mode === "sandbox") {
          this.rotateSelectedSandbox();
        } else if (key === "m") {
          this.audio.toggleMute();
          this.updateMuteButton();
          this.persistSave();
        } else if (key === "escape") {
          if (this.elLevelsOverlay.classList.contains("visible")) {
            this.elLevelsOverlay.classList.remove("visible");
          } else if (this.elBriefOverlay.classList.contains("visible")) {
            this.elBriefOverlay.classList.remove("visible");
          } else {
            this.openLevelsModal();
          }
        }
      });
    }
    startCampaign(levelIdx = 0) {
      this.screen = "playing";
      this.mode = "campaign";
      this.elTitleOverlay.classList.remove("visible");
      this.elLevelsOverlay.classList.remove("visible");
      this.elSolveOverlay.classList.remove("visible");
      this.elSandboxBar.classList.remove("visible");
      this.btnHint.style.display = "";
      this.btnBrief.style.display = "";
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
      const showIntroCard = safeIdx > 0 && !this.saveData.seenBriefs.includes(LEVELS[safeIdx].id);
      this.loadLevel(safeIdx, showIntroCard);
    }
    openSandbox() {
      this.screen = "playing";
      this.mode = "sandbox";
      this.elTitleOverlay.classList.remove("visible");
      this.elBriefOverlay.classList.remove("visible");
      this.elSolveOverlay.classList.remove("visible");
      this.elLevelsOverlay.classList.remove("visible");
      this.elTutorialBanner.classList.remove("visible");
      this.elSandboxBar.classList.add("visible");
      this.btnHint.style.display = "none";
      this.btnBrief.style.display = "none";
      this.handleResize();
      if (this.sandboxItems.length === 0) {
        this.loadSandboxPreset(0);
      } else {
        this.repositionSandboxItems();
      }
      this.updateHud();
      this.updateSandboxInspector();
    }
    loadLevel(index, showBriefModal) {
      this.levelIndex = index;
      const level = LEVELS[index];
      this.solved = false;
      this.solveAnim = 0;
      this.solveModalScheduled = false;
      this.solveModalTimer = 0;
      this.draggingPieceId = null;
      this.selectedPieceId = null;
      this.stallTimer = 0;
      this.hintTargetId = null;
      this.hintPulse = 0;
      this.handleResize();
      this.pieces = level.pieces.map((def) => ({
        def,
        x: 0,
        y: 0,
        trayX: 0,
        trayY: 0,
        placedSlotId: null,
        gridCol: null,
        gridRow: null,
        rotation: def.rotation,
        animating: false,
        animStartX: 0,
        animStartY: 0,
        animTargetX: 0,
        animTargetY: 0,
        animProgress: 1,
        animDuration: 0.25,
        errorGlow: 0,
        snapPulse: 0
      }));
      this.layoutTrayPieces(true);
      this.updateHud();
      this.updateTutorialBanner();
      if (showBriefModal) {
        this.showBriefModal(level);
      }
      if (!this.saveData.seenBriefs.includes(level.id)) {
        this.saveData.seenBriefs.push(level.id);
        this.persistSave();
      }
    }
    showBriefModal(level) {
      document.getElementById("brief-kicker").textContent = `Law 0${level.index + 1} \xB7 ${level.lawName}`;
      document.getElementById("brief-heading").textContent = level.lawName;
      document.getElementById("brief-plain-def").textContent = level.plainDefinition;
      document.getElementById("brief-client-label").textContent = `Design Brief \xB7 ${level.briefTitle}`;
      document.getElementById("brief-task-copy").textContent = level.briefTask;
      this.elBriefOverlay.classList.add("visible");
    }
    showSolveModal() {
      const level = LEVELS[this.levelIndex];
      document.getElementById("solve-heading").textContent = `${level.lawName} Mastered!`;
      document.getElementById("solve-why").textContent = level.solveWhy;
      document.getElementById("solve-realworld").textContent = level.solveRealWorld;
      const nextBtn = document.getElementById("btn-solve-next");
      nextBtn.textContent = this.levelIndex + 1 < LEVELS.length ? "Next Brief \u2192" : "Open Sandbox \u2192";
      this.elSolveOverlay.classList.add("visible");
    }
    openLevelsModal() {
      const grid = document.getElementById("level-grid");
      grid.innerHTML = "";
      for (const lvl of LEVELS) {
        const done = this.saveData.completedLevels.includes(lvl.id);
        const isCurrent = this.mode === "campaign" && this.levelIndex === lvl.index;
        const card = document.createElement("button");
        card.className = "level-card" + (done ? " done" : "") + (isCurrent ? " current" : "");
        card.innerHTML = `
        <div class="level-card-top">
          <span>0${lvl.index + 1} \xB7 ${lvl.clientSubtitle}</span>
          <span class="level-card-status">${done ? "\u2713 DONE" : "OPEN"}</span>
        </div>
        <div class="level-card-name">${lvl.lawName}</div>
        <div class="level-card-brief">${lvl.briefTitle}</div>
      `;
        card.addEventListener("click", () => {
          void this.ensureAudioUnlocked();
          this.playSfx("click");
          this.startCampaign(lvl.index);
        });
        grid.appendChild(card);
      }
      this.elLevelsOverlay.classList.add("visible");
    }
    updateHud() {
      if (this.mode === "sandbox") {
        this.elHudNum.textContent = "FREE";
        this.elHudLaw.textContent = "Sandbox";
        this.elHudBrief.textContent = "Drag shapes \xB7 Tap to select \xB7 R to rotate";
      } else {
        const level = LEVELS[this.levelIndex];
        this.elHudNum.textContent = `0${level.index + 1}/0${LEVELS.length}`;
        this.elHudLaw.textContent = level.lawName;
        this.elHudBrief.textContent = level.briefTitle;
      }
      this.elHudProgress.innerHTML = "";
      for (const lvl of LEVELS) {
        const pip = document.createElement("span");
        const done = this.saveData.completedLevels.includes(lvl.id);
        const active = this.mode === "campaign" && this.levelIndex === lvl.index;
        pip.className = "prog-pip" + (active ? " active" : done ? " done" : "");
        pip.title = `${lvl.lawName}${done ? " (Mastered)" : ""}`;
        this.elHudProgress.appendChild(pip);
      }
    }
    updateTutorialBanner() {
      const wasVisible = this.elTutorialBanner.classList.contains("visible");
      if (this.screen !== "playing" || this.mode !== "campaign" || this.solved) {
        this.elTutorialBanner.classList.remove("visible");
        if (wasVisible) this.handleResize();
        return;
      }
      const level = LEVELS[this.levelIndex];
      const placedCount = this.pieces.filter((p) => p.placedSlotId !== null).length;
      if (level.tutorialSteps && placedCount < level.tutorialSteps.length) {
        this.elTutorialStep.textContent = `STEP ${placedCount + 1}/${level.tutorialSteps.length}`;
        this.elTutorialCopy.innerHTML = level.tutorialSteps[placedCount];
        this.elTutorialBanner.classList.add("visible");
      } else if (placedCount === 0) {
        this.elTutorialStep.textContent = `BRIEF 0${level.index + 1}`;
        this.elTutorialCopy.innerHTML = `<strong>${level.lawName}:</strong> ${level.briefTask}`;
        this.elTutorialBanner.classList.add("visible");
      } else {
        this.elTutorialBanner.classList.remove("visible");
      }
      const isVisible = this.elTutorialBanner.classList.contains("visible");
      if (wasVisible !== isVisible) {
        this.handleResize();
      }
    }
    triggerHint() {
      if (this.mode !== "campaign" || this.solved) return;
      const level = LEVELS[this.levelIndex];
      const openTarget = level.targets.find(
        (t) => !this.pieces.some((p) => p.placedSlotId === t.id)
      );
      if (!openTarget) return;
      this.hintTargetId = openTarget.id;
      this.hintPulse = 5.5;
      this.stallTimer = 0;
      const matchingPiece = this.pieces.find(
        (p) => p.placedSlotId === null && p.def.tag === openTarget.acceptTag
      );
      if (matchingPiece) {
        this.selectedPieceId = matchingPiece.def.id;
      }
      this.playSfx("hint");
    }
    handleResize = () => {
      const wrap = this.canvas.parentElement;
      const w = wrap ? wrap.clientWidth : window.innerWidth;
      const h = wrap ? wrap.clientHeight : window.innerHeight - 54;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const level = LEVELS[this.levelIndex];
      this.layout = computeLayout(w, h, level.cols, level.rows, this.mode === "sandbox");
      this.layoutTrayPieces(false);
      this.layoutSandboxPalette();
      this.repositionSandboxItems();
    };
    layoutTrayPieces(snapImmediate) {
      const { trayX, trayY, trayW, trayH, isPortrait } = this.layout;
      const headerH = 24;
      const innerY = trayY + headerH;
      const innerH = Math.max(40, trayH - headerH);
      const count = this.pieces.length;
      for (let i = 0; i < count; i++) {
        const p = this.pieces[i];
        if (isPortrait) {
          const stepX = trayW / Math.max(1, count);
          p.trayX = trayX + stepX * (i + 0.5);
          p.trayY = innerY + innerH * 0.52;
        } else {
          const cols = count > 4 ? 2 : 1;
          const rows = Math.ceil(count / cols);
          const c = i % cols;
          const r = Math.floor(i / cols);
          p.trayX = trayX + trayW / cols * (c + 0.5);
          p.trayY = innerY + innerH / rows * (r + 0.5);
        }
        if (p.placedSlotId) {
          const target = LEVELS[this.levelIndex].targets.find((t) => t.id === p.placedSlotId);
          if (target) {
            const pt = gridToPixel(this.layout, target.col, target.row);
            p.x = pt.x;
            p.y = pt.y;
          }
        } else if (snapImmediate || !p.animating && p.def.id !== this.draggingPieceId) {
          p.x = p.trayX;
          p.y = p.trayY;
        }
      }
    }
    layoutSandboxPalette() {
      const { trayX, trayY, trayW, trayH, isPortrait } = this.layout;
      const headerH = 24;
      const innerY = trayY + headerH;
      const innerH = Math.max(40, trayH - headerH);
      const count = SANDBOX_PALETTE_KINDS.length;
      this.sandboxPalette = SANDBOX_PALETTE_KINDS.map((entry, i) => {
        if (isPortrait) {
          const stepX = trayW / count;
          return {
            ...entry,
            x: trayX + stepX * (i + 0.5),
            y: innerY + innerH * 0.45
          };
        } else {
          const cols = 2;
          const rows = Math.ceil(count / cols);
          const c = i % cols;
          const r = Math.floor(i / cols);
          return {
            ...entry,
            x: trayX + trayW / cols * (c + 0.5),
            y: innerY + innerH / rows * (r + 0.46)
          };
        }
      });
    }
    repositionSandboxItems() {
      for (const item of this.sandboxItems) {
        if (item.id === this.draggingSandboxId) continue;
        const pt = gridToPixel(this.layout, item.col, item.row);
        item.x = pt.x;
        item.y = pt.y;
      }
    }
    loadSandboxPreset(idx) {
      const preset = SANDBOX_PRESETS[idx % SANDBOX_PRESETS.length];
      this.sandboxItems = preset.items.map((item) => {
        const pt = gridToPixel(this.layout, item.col, item.row);
        return {
          ...item,
          id: `sb_${this.sandboxNextId++}`,
          x: pt.x,
          y: pt.y,
          snapPulse: 0.7
        };
      });
      this.selectedSandboxId = null;
      this.updateSandboxInspector();
    }
    loadNextSandboxPreset() {
      this.sandboxPresetIdx = (this.sandboxPresetIdx + 1) % SANDBOX_PRESETS.length;
      this.loadSandboxPreset(this.sandboxPresetIdx);
    }
    rotateSelectedSandbox() {
      if (!this.selectedSandboxId) return;
      const item = this.sandboxItems.find((i) => i.id === this.selectedSandboxId);
      if (!item) return;
      item.rotation = (item.rotation + 45) % 360;
      item.snapPulse = 0.6;
      this.updateSandboxInspector();
    }
    updateSandboxInspector() {
      const items = this.sandboxItems;
      if (items.length === 0) {
        this.elSandboxInspector.textContent = "Tap or drag a shape onto the grid";
        return;
      }
      const laws = [];
      const pacs = items.filter((i) => i.kind === "pacman");
      if (pacs.length >= 3) laws.push("Closure");
      let closePairs = 0;
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          if (Math.hypot(items[i].col - items[j].col, items[i].row - items[j].row) <= 1.5) {
            closePairs++;
          }
        }
      }
      if (closePairs >= 2) laws.push("Proximity");
      const counts = /* @__PURE__ */ new Map();
      for (const i of items) {
        const k = `${i.kind}:${i.color}`;
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      if ([...counts.values()].some((c) => c >= 3)) laws.push("Similarity");
      const chevs = items.filter((i) => i.kind === "chevron");
      if (chevs.length >= 3) laws.push("Common Fate");
      if (items.filter((i) => i.kind === "bar" || i.kind === "arc").length >= 3) {
        laws.push("Continuity");
      }
      this.elSandboxInspector.textContent = laws.length > 0 ? `Active: ${laws.join(" \xB7 ")}` : `${items.length} shape${items.length > 1 ? "s" : ""} on grid`;
    }
    getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
    bindCanvasEvents() {
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        void this.ensureAudioUnlocked();
        const pt = this.getCanvasPoint(e);
        this.pointerX = pt.x;
        this.pointerY = pt.y;
        this.stallTimer = 0;
        if (this.mode === "sandbox") {
          this.onSandboxPointerDown(e, pt);
          return;
        }
        if (this.solved) return;
        const hitRadius = Math.max(28, this.layout.cellSize * 0.48);
        let hitPiece = null;
        for (let i = this.pieces.length - 1; i >= 0; i--) {
          const p = this.pieces[i];
          if (p.placedSlotId !== null) continue;
          if (Math.hypot(pt.x - p.x, pt.y - p.y) <= hitRadius) {
            hitPiece = p;
            break;
          }
        }
        if (hitPiece) {
          this.draggingPieceId = hitPiece.def.id;
          this.selectedPieceId = hitPiece.def.id;
          hitPiece.animating = false;
          hitPiece.errorGlow = 0;
          this.dragOffsetX = hitPiece.x - pt.x;
          this.dragOffsetY = hitPiece.y - pt.y;
          this.canvas.setPointerCapture(e.pointerId);
          this.playSfx("pickup");
          return;
        }
        if (this.selectedPieceId && this.isInsideGrid(pt.x, pt.y)) {
          const sel = this.pieces.find((p) => p.def.id === this.selectedPieceId && p.placedSlotId === null);
          if (sel) {
            this.attemptDropPiece(sel, pt.x, pt.y);
          }
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.screen !== "playing") return;
        const pt = this.getCanvasPoint(e);
        this.pointerX = pt.x;
        this.pointerY = pt.y;
        if (this.isInsideGrid(pt.x, pt.y)) {
          const g = pixelToGrid(this.layout, pt.x, pt.y);
          if (g.col >= 1 && g.col < this.layout.cols && g.row >= 1 && g.row < this.layout.rows) {
            this.hoverGrid = g;
          } else {
            this.hoverGrid = null;
          }
        } else {
          this.hoverGrid = null;
        }
        if (this.mode === "sandbox") {
          if (this.draggingSandboxId) {
            const item = this.sandboxItems.find((i) => i.id === this.draggingSandboxId);
            if (item) {
              item.x = pt.x;
              item.y = pt.y;
            }
          }
          return;
        }
        if (this.draggingPieceId) {
          const dp = this.pieces.find((p) => p.def.id === this.draggingPieceId);
          if (dp) {
            dp.x = pt.x + this.dragOffsetX;
            dp.y = pt.y + this.dragOffsetY;
          }
        }
      });
      const endDrag = (e) => {
        if (this.mode === "sandbox") {
          this.onSandboxPointerUp(e);
          return;
        }
        if (!this.draggingPieceId) return;
        const dp = this.pieces.find((p) => p.def.id === this.draggingPieceId);
        this.draggingPieceId = null;
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
        }
        if (!dp) return;
        const distFromTray = Math.hypot(dp.x - dp.trayX, dp.y - dp.trayY);
        if (distFromTray < 18 && !this.isInsideGrid(dp.x, dp.y)) {
          this.animatePieceTo(dp, dp.trayX, dp.trayY, 0.16);
          return;
        }
        this.attemptDropPiece(dp, dp.x, dp.y);
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    onSandboxPointerDown(e, pt) {
      for (const entry of this.sandboxPalette) {
        if (Math.hypot(pt.x - entry.x, pt.y - entry.y) <= 30) {
          const newItem = {
            id: `sb_${this.sandboxNextId++}`,
            kind: entry.kind,
            color: this.sandboxColor,
            col: Math.floor(this.layout.cols / 2),
            row: Math.floor(this.layout.rows / 2),
            rotation: 0,
            x: pt.x,
            y: pt.y,
            snapPulse: 0
          };
          this.sandboxItems.push(newItem);
          this.selectedSandboxId = newItem.id;
          this.draggingSandboxId = newItem.id;
          this.canvas.setPointerCapture(e.pointerId);
          this.playSfx("pickup");
          return;
        }
      }
      for (let i = this.sandboxItems.length - 1; i >= 0; i--) {
        const item = this.sandboxItems[i];
        if (Math.hypot(pt.x - item.x, pt.y - item.y) <= this.layout.cellSize * 0.48) {
          this.selectedSandboxId = item.id;
          this.draggingSandboxId = item.id;
          this.canvas.setPointerCapture(e.pointerId);
          this.playSfx("pickup");
          return;
        }
      }
      this.selectedSandboxId = null;
    }
    onSandboxPointerUp(e) {
      if (!this.draggingSandboxId) return;
      const item = this.sandboxItems.find((i) => i.id === this.draggingSandboxId);
      this.draggingSandboxId = null;
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
      }
      if (!item) return;
      if (this.isInsideGrid(item.x, item.y)) {
        const g = pixelToGrid(this.layout, item.x, item.y);
        item.col = Math.max(1, Math.min(this.layout.cols - 1, g.col));
        item.row = Math.max(1, Math.min(this.layout.rows - 1, g.row));
        const pt = gridToPixel(this.layout, item.col, item.row);
        item.x = pt.x;
        item.y = pt.y;
        item.snapPulse = 0.85;
        this.playSfx("snap");
      } else {
        this.sandboxItems = this.sandboxItems.filter((i) => i.id !== item.id);
        if (this.selectedSandboxId === item.id) this.selectedSandboxId = null;
        this.playSfx("error");
      }
      this.updateSandboxInspector();
    }
    isInsideGrid(x, y) {
      const pad = this.layout.cellSize * 0.45;
      return x >= this.layout.gridX - pad && x <= this.layout.gridX + this.layout.gridW + pad && y >= this.layout.gridY - pad && y <= this.layout.gridY + this.layout.gridH + pad;
    }
    attemptDropPiece(piece, dropX, dropY) {
      const level = LEVELS[this.levelIndex];
      const snapRadius = this.layout.cellSize * 0.68;
      let bestTarget = null;
      let bestDist = Infinity;
      for (const target of level.targets) {
        const occupied = this.pieces.some((p) => p.placedSlotId === target.id);
        if (occupied) continue;
        const tPt = gridToPixel(this.layout, target.col, target.row);
        const dist = Math.hypot(dropX - tPt.x, dropY - tPt.y);
        if (dist <= snapRadius && dist < bestDist) {
          bestDist = dist;
          bestTarget = target;
        }
      }
      if (bestTarget && bestTarget.acceptTag === piece.def.tag) {
        const tPt = gridToPixel(this.layout, bestTarget.col, bestTarget.row);
        piece.placedSlotId = bestTarget.id;
        piece.gridCol = bestTarget.col;
        piece.gridRow = bestTarget.row;
        piece.snapPulse = 1;
        piece.errorGlow = 0;
        this.selectedPieceId = null;
        if (this.hintTargetId === bestTarget.id) {
          this.hintTargetId = null;
          this.hintPulse = 0;
        }
        this.animatePieceTo(piece, tPt.x, tPt.y, 0.14);
        this.playSfx("snap");
        navigator.vibrate?.(12);
        this.stallTimer = 0;
        this.updateTutorialBanner();
        this.checkLevelSolved();
      } else {
        piece.errorGlow = 0.72;
        piece.placedSlotId = null;
        this.animatePieceTo(piece, piece.trayX, piece.trayY, 0.34);
        this.playSfx("error");
        navigator.vibrate?.([10, 20, 10]);
      }
    }
    animatePieceTo(piece, targetX, targetY, duration) {
      piece.animating = true;
      piece.animStartX = piece.x;
      piece.animStartY = piece.y;
      piece.animTargetX = targetX;
      piece.animTargetY = targetY;
      piece.animProgress = 0;
      piece.animDuration = duration;
    }
    checkLevelSolved() {
      const level = LEVELS[this.levelIndex];
      const allPlaced = level.targets.every(
        (t) => this.pieces.some((p) => p.placedSlotId === t.id)
      );
      if (!allPlaced) return;
      this.solved = true;
      this.solveAnim = 0;
      this.solveModalScheduled = true;
      this.solveModalTimer = 1.05;
      this.hintTargetId = null;
      this.hintPulse = 0;
      this.elTutorialBanner.classList.remove("visible");
      if (!this.saveData.completedLevels.includes(level.id)) {
        this.saveData.completedLevels.push(level.id);
        this.persistSave();
      }
      this.updateHud();
      this.playSfx("solve");
      navigator.vibrate?.([15, 30, 25]);
    }
    solveCurrentLevel() {
      if (this.mode !== "campaign" || this.solved) return;
      const level = LEVELS[this.levelIndex];
      for (const target of level.targets) {
        if (this.pieces.some((p) => p.placedSlotId === target.id)) continue;
        const match = this.pieces.find(
          (p) => p.placedSlotId === null && p.def.tag === target.acceptTag
        );
        if (match) {
          const pt = gridToPixel(this.layout, target.col, target.row);
          match.placedSlotId = target.id;
          match.gridCol = target.col;
          match.gridRow = target.row;
          match.x = pt.x;
          match.y = pt.y;
          match.snapPulse = 1;
        }
      }
      this.checkLevelSolved();
    }
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.time += clampedDt;
      for (const p of this.pieces) {
        if (p.animating) {
          p.animProgress += clampedDt / Math.max(0.01, p.animDuration);
          if (p.animProgress >= 1) {
            p.animProgress = 1;
            p.animating = false;
            p.x = p.animTargetX;
            p.y = p.animTargetY;
          } else {
            const ease = 1 - Math.pow(1 - p.animProgress, 3);
            p.x = p.animStartX + (p.animTargetX - p.animStartX) * ease;
            p.y = p.animStartY + (p.animTargetY - p.animStartY) * ease;
          }
        }
        if (p.errorGlow > 0) {
          p.errorGlow = Math.max(0, p.errorGlow - clampedDt);
        }
        if (p.snapPulse > 0) {
          p.snapPulse = Math.max(0, p.snapPulse - clampedDt * 2.2);
        }
      }
      for (const item of this.sandboxItems) {
        if (item.snapPulse > 0) {
          item.snapPulse = Math.max(0, item.snapPulse - clampedDt * 2.2);
        }
      }
      if (this.screen === "playing" && this.mode === "campaign" && !this.solved && !this.elBriefOverlay.classList.contains("visible") && !this.elLevelsOverlay.classList.contains("visible")) {
        this.stallTimer += clampedDt;
        if (this.stallTimer >= 18 && this.hintPulse <= 0) {
          this.triggerHint();
        }
      }
      if (this.hintPulse > 0) {
        this.hintPulse = Math.max(0, this.hintPulse - clampedDt);
        if (this.hintPulse === 0) this.hintTargetId = null;
      }
      if (this.solved) {
        this.solveAnim = Math.min(1, this.solveAnim + clampedDt * 1.4);
        if (this.solveModalScheduled) {
          this.solveModalTimer -= clampedDt;
          if (this.solveModalTimer <= 0) {
            this.solveModalScheduled = false;
            this.showSolveModal();
          }
        }
      }
    }
    render() {
      renderStudio(this.ctx, {
        layout: this.layout,
        time: this.time,
        screen: this.screen,
        mode: this.mode,
        level: LEVELS[this.levelIndex],
        pieces: this.pieces,
        sandboxItems: this.sandboxItems,
        sandboxPalette: this.sandboxPalette,
        sandboxColor: this.sandboxColor,
        selectedPieceId: this.selectedPieceId,
        selectedSandboxId: this.selectedSandboxId,
        draggingPieceId: this.draggingPieceId,
        inspectorEnabled: this.inspectorEnabled,
        hintTargetId: this.hintTargetId,
        hintPulse: this.hintPulse,
        solved: this.solved,
        solveAnim: this.solveAnim,
        hoverGrid: this.hoverGrid
      });
    }
    loop = (ts) => {
      const dt = (ts - this.lastTs) / 1e3;
      this.lastTs = ts;
      if (!this.paused) {
        this.step(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(this.loop);
    };
    createGameHandle() {
      const handleTarget = this;
      return {
        get state() {
          return handleTarget.getStateSnapshot();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(stepDt);
          }
          this.render();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastTs = performance.now();
        },
        startCampaign: (idx) => this.startCampaign(idx ?? 0),
        openSandbox: () => this.openSandbox(),
        solveCurrentLevel: () => this.solveCurrentLevel()
      };
    }
    getStateSnapshot() {
      const level = LEVELS[this.levelIndex];
      const placedCount = this.pieces.filter((p) => p.placedSlotId !== null).length;
      return {
        screen: this.screen,
        mode: this.mode,
        score: this.saveData.completedLevels.length * 100 + placedCount * 10,
        lives: 3,
        levelIndex: this.levelIndex,
        levelId: level.id,
        placedCount,
        totalTargets: level.targets.length,
        completedCount: this.saveData.completedLevels.length,
        solved: this.solved,
        player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) }
      };
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.handleResize);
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
    const canvas = document.getElementById("studio-canvas");
    if (!canvas) {
      throw new Error("Missing #studio-canvas element");
    }
    const studio = new GestaltStudio(canvas);
    window.game = studio.createGameHandle();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void bootstrap();
    });
  } else {
    void bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9zdHVkaW8udHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IExldmVsRGVmLCBTYW5kYm94SXRlbSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUEFMRVRURSA9IHtcbiAgcGFwZXI6ICcjRjVGM0VFJyxcbiAgcGFwZXJBbHQ6ICcjRUJFN0RGJyxcbiAgZ3JpZE1pbm9yOiAnI0RDRDdDQycsXG4gIGdyaWRNYWpvcjogJyNDNUJGQjInLFxuICBpbms6ICcjMUExQTFBJyxcbiAgaW5rTXV0ZWQ6ICcjNUM1QTU0JyxcbiAgcmVkOiAnI0U2Mzk0NicsXG4gIGNvYmFsdDogJyMxRDM1NTcnLFxuICBvY2hyZTogJyNFOUM0NkEnLFxuICBzYWdlOiAnIzJBOUQ4RicsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbERlZltdID0gW1xuICAvLyAxLiBDTE9TVVJFIFx1MjAxNCBLYW5penNhIFRyaWFuZ2xlIExvZ28gQWxpZ25tZW50XG4gIHtcbiAgICBpZDogJ2Nsb3N1cmUnLFxuICAgIGluZGV4OiAwLFxuICAgIGxhd05hbWU6ICdDbG9zdXJlJyxcbiAgICBicmllZlRpdGxlOiAnTG9nbyBBbGlnbm1lbnQgXHUwMEI3IEFwZXggU3R1ZGlvJyxcbiAgICBjbGllbnRTdWJ0aXRsZTogJ01pbmltYWxpc3QgQnJhbmQgSWRlbnRpdHknLFxuICAgIGNvbHM6IDgsXG4gICAgcm93czogNixcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnWW91ciBicmFpbiBhdXRvbWF0aWNhbGx5IGZpbGxzIGluIG1pc3NpbmcgbGluZXMgYW5kIGdhcHMgdG8gc2VlIGEgY29tcGxldGUsIGZhbWlsaWFyIHNoYXBlXHUyMDE0ZXZlbiB3aGVuIHRoYXQgc2hhcGUgaXMgbm90IGFjdHVhbGx5IGRyYXduIScsXG4gICAgYnJpZWZUYXNrOlxuICAgICAgJ1BsYWNlIHRoZSAzIG5vdGNoZWQgY2lyY2xlcyBvbnRvIHRoZSB0cmlhbmdsZSBjb3JuZXJzIHNvIHRoZWlyIGN1dG91dHMgZmFjZSBpbndhcmQgYW5kIHJldmVhbCBhbiBpbXBsaWVkIHdoaXRlIHRyaWFuZ2xlIGxvZ28uJyxcbiAgICBzb2x2ZVdoeTpcbiAgICAgICdMb29rIGF0IHRoZSBjZW50ZXIhIEV2ZW4gdGhvdWdoIG5vIHRyaWFuZ2xlIGxpbmVzIHdlcmUgZHJhd24sIHlvdXIgYnJhaW4gY2xvc2VkIHRoZSBnYXBzIGJldHdlZW4gdGhlIHRocmVlIG5vdGNoZXMgdG8gaW52ZW50IGEgY3Jpc3AsIGJyaWdodCB3aGl0ZSB0cmlhbmdsZS4nLFxuICAgIHNvbHZlUmVhbFdvcmxkOlxuICAgICAgJ0ZhbW91cyBtaW5pbWFsaXN0IGxvZ29zIChsaWtlIHBhbmRhIGVtYmxlbXMsIHNwb3J0cyBtYXJrcywgYW5kIHRlY2ggaWNvbnMpIHVzZSBDbG9zdXJlIHRvIHN0YXkgY2xlYW4gYW5kIG1lbW9yYWJsZSB3aXRoIGZld2VyIGluayBzdHJva2VzLicsXG4gICAgcmV2ZWFsVHlwZTogJ2thbml6c2EtdHJpYW5nbGUnLFxuICAgIGZpeGVkUHJvcHM6IFtcbiAgICAgIHsga2luZDogJ3JlZ01hcmsnLCBjb2w6IDQsIHJvdzogMywgY29sb3I6IFBBTEVUVEUuZ3JpZE1ham9yLCBsYWJlbDogJ0FQRVgnIH0sXG4gICAgXSxcbiAgICB0YXJnZXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY190b3AnLFxuICAgICAgICBjb2w6IDQsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAgYWNjZXB0VGFnOiAncGFjX2Rvd24nLFxuICAgICAgICBoaW50TGFiZWw6ICdUT1AgVkVSVEVYJyxcbiAgICAgICAgZ2hvc3RLaW5kOiAncGFjbWFuJyxcbiAgICAgICAgZ2hvc3RSb3RhdGlvbjogOTAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NfYmwnLFxuICAgICAgICBjb2w6IDIsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAgYWNjZXB0VGFnOiAncGFjX3RyJyxcbiAgICAgICAgaGludExhYmVsOiAnTEVGVCBWRVJURVgnLFxuICAgICAgICBnaG9zdEtpbmQ6ICdwYWNtYW4nLFxuICAgICAgICBnaG9zdFJvdGF0aW9uOiAtMzAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NfYnInLFxuICAgICAgICBjb2w6IDYsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAgYWNjZXB0VGFnOiAncGFjX3RsJyxcbiAgICAgICAgaGludExhYmVsOiAnUklHSFQgVkVSVEVYJyxcbiAgICAgICAgZ2hvc3RLaW5kOiAncGFjbWFuJyxcbiAgICAgICAgZ2hvc3RSb3RhdGlvbjogMjEwLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHBpZWNlczogW1xuICAgICAgeyBpZDogJ3BfYzEnLCBraW5kOiAncGFjbWFuJywgY29sb3I6IFBBTEVUVEUuaW5rLCByb3RhdGlvbjogOTAsIHRhZzogJ3BhY19kb3duJywgbGFiZWw6ICdUb3AnIH0sXG4gICAgICB7IGlkOiAncF9jMicsIGtpbmQ6ICdwYWNtYW4nLCBjb2xvcjogUEFMRVRURS5pbmssIHJvdGF0aW9uOiAtMzAsIHRhZzogJ3BhY190cicsIGxhYmVsOiAnTGVmdCcgfSxcbiAgICAgIHsgaWQ6ICdwX2MzJywga2luZDogJ3BhY21hbicsIGNvbG9yOiBQQUxFVFRFLmluaywgcm90YXRpb246IDIxMCwgdGFnOiAncGFjX3RsJywgbGFiZWw6ICdSaWdodCcgfSxcbiAgICBdLFxuICAgIHR1dG9yaWFsU3RlcHM6IFtcbiAgICAgICc8c3Ryb25nPkRyYWcgYSBub3RjaGVkIGNpcmNsZTwvc3Ryb25nPiBmcm9tIHRoZSB0cmF5IG9udG8gYSBtYXRjaGluZyBjcm9zc2hhaXIgb24gdGhlIGdyaWQgKG9yIHRhcCBpdCwgdGhlbiB0YXAgdGhlIHRhcmdldCkuJyxcbiAgICAgICc8c3Ryb25nPk5pY2Ugc25hcCE8L3N0cm9uZz4gUGxhY2UgdGhlIHNlY29uZCBub3RjaGVkIGNpcmNsZSBzbyBpdHMgY3V0b3V0IGZhY2VzIHRvd2FyZCB0aGUgY2VudGVyLicsXG4gICAgICAnPHN0cm9uZz5PbmUgbGFzdCBjb3JuZXIhPC9zdHJvbmc+IFNuYXAgdGhlIGZpbmFsIHBpZWNlIHRvIHJldmVhbCB0aGUgaGlkZGVuIEthbml6c2EgdHJpYW5nbGUuJyxcbiAgICBdLFxuICB9LFxuXG4gIC8vIDIuIFBST1hJTUlUWSBcdTIwMTQgVHJhbnNpdCBNYXAgU3RhdGlvbiBHcm91cGluZ1xuICB7XG4gICAgaWQ6ICdwcm94aW1pdHknLFxuICAgIGluZGV4OiAxLFxuICAgIGxhd05hbWU6ICdQcm94aW1pdHknLFxuICAgIGJyaWVmVGl0bGU6ICdUcmFuc2l0IE1hcCBcdTAwQjcgVHdpbiBEaXN0cmljdHMnLFxuICAgIGNsaWVudFN1YnRpdGxlOiAnQ2l0eSBXYXlmaW5kaW5nIEluZm9ncmFwaGljJyxcbiAgICBjb2xzOiA4LFxuICAgIHJvd3M6IDYsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ09iamVjdHMgcGxhY2VkIGNsb3NlIHRvZ2V0aGVyIGZlZWwgbGlrZSB0aGV5IGJlbG9uZyB0byB0aGUgc2FtZSBncm91cCwgd2hpbGUgd2lkZSBlbXB0eSBzcGFjZSBzZXBhcmF0ZXMgdGhlbSBpbnRvIGRpc3RpbmN0IHRlYW1zLicsXG4gICAgYnJpZWZUYXNrOlxuICAgICAgJ0dyb3VwIHRoZSA2IGlkZW50aWNhbCBzdGF0aW9uIGRvdHMgaW50byB0d28gdGlnaHQgaG9yaXpvbnRhbCBjbHVzdGVyc1x1MjAxNDMgc3RhdGlvbnMgaW4gdGhlIFdlc3QgSHViIGFuZCAzIGluIHRoZSBFYXN0IEh1Ylx1MjAxNGxlYXZpbmcgY2xlYW4gbmVnYXRpdmUgc3BhY2UgYmV0d2VlbiB0aGVtLicsXG4gICAgc29sdmVXaHk6XG4gICAgICAnRXZlbiB0aG91Z2ggZXZlcnkgc3RhdGlvbiBkb3QgbG9va3MgaWRlbnRpY2FsLCB0aWdodGVuaW5nIHRoZWlyIHNwYWNpbmcgaW5zdGFudGx5IHNwbGl0cyB0aGUgY2x1dHRlciBpbnRvIHR3byBjbGVhciBuZWlnaGJvcmhvb2QgaHVicy4nLFxuICAgIHNvbHZlUmVhbFdvcmxkOlxuICAgICAgJ01hcCBtYWtlcnMsIHRleHRib29rcywgYW5kIHdlYiBsYXlvdXRzIHVzZSB3aGl0ZXNwYWNlIGFuZCB0aWdodCBzcGFjaW5nIHNvIHlvdSBjYW4gc2NhbiBwYXJhZ3JhcGhzLCBtZW51cywgYW5kIG1hcCBkaXN0cmljdHMgd2l0aG91dCBleHRyYSBib3JkZXJzLicsXG4gICAgcmV2ZWFsVHlwZTogJ3Byb3hpbWl0eS1jbHVzdGVycycsXG4gICAgZml4ZWRQcm9wczogW1xuICAgICAgeyBraW5kOiAnc3RhdGlvbkxhYmVsJywgY29sOiAyLCByb3c6IDEsIGNvbG9yOiBQQUxFVFRFLmNvYmFsdCwgbGFiZWw6ICdXRVNUIEhVQicgfSxcbiAgICAgIHsga2luZDogJ3N0YXRpb25MYWJlbCcsIGNvbDogNiwgcm93OiAxLCBjb2xvcjogUEFMRVRURS5yZWQsIGxhYmVsOiAnRUFTVCBIVUInIH0sXG4gICAgXSxcbiAgICB0YXJnZXRzOiBbXG4gICAgICB7IGlkOiAncHJfdzEnLCBjb2w6IDEsIHJvdzogMywgYWNjZXB0VGFnOiAnZG90JywgZ2hvc3RLaW5kOiAnY2lyY2xlJyB9LFxuICAgICAgeyBpZDogJ3ByX3cyJywgY29sOiAyLCByb3c6IDMsIGFjY2VwdFRhZzogJ2RvdCcsIGdob3N0S2luZDogJ2NpcmNsZScgfSxcbiAgICAgIHsgaWQ6ICdwcl93MycsIGNvbDogMywgcm93OiAzLCBhY2NlcHRUYWc6ICdkb3QnLCBnaG9zdEtpbmQ6ICdjaXJjbGUnIH0sXG4gICAgICB7IGlkOiAncHJfZTEnLCBjb2w6IDUsIHJvdzogMywgYWNjZXB0VGFnOiAnZG90JywgZ2hvc3RLaW5kOiAnY2lyY2xlJyB9LFxuICAgICAgeyBpZDogJ3ByX2UyJywgY29sOiA2LCByb3c6IDMsIGFjY2VwdFRhZzogJ2RvdCcsIGdob3N0S2luZDogJ2NpcmNsZScgfSxcbiAgICAgIHsgaWQ6ICdwcl9lMycsIGNvbDogNywgcm93OiAzLCBhY2NlcHRUYWc6ICdkb3QnLCBnaG9zdEtpbmQ6ICdjaXJjbGUnIH0sXG4gICAgXSxcbiAgICBwaWVjZXM6IFtcbiAgICAgIHsgaWQ6ICdwX3ByMScsIGtpbmQ6ICdjaXJjbGUnLCBjb2xvcjogUEFMRVRURS5pbmssIHJvdGF0aW9uOiAwLCB0YWc6ICdkb3QnIH0sXG4gICAgICB7IGlkOiAncF9wcjInLCBraW5kOiAnY2lyY2xlJywgY29sb3I6IFBBTEVUVEUuaW5rLCByb3RhdGlvbjogMCwgdGFnOiAnZG90JyB9LFxuICAgICAgeyBpZDogJ3BfcHIzJywga2luZDogJ2NpcmNsZScsIGNvbG9yOiBQQUxFVFRFLmluaywgcm90YXRpb246IDAsIHRhZzogJ2RvdCcgfSxcbiAgICAgIHsgaWQ6ICdwX3ByNCcsIGtpbmQ6ICdjaXJjbGUnLCBjb2xvcjogUEFMRVRURS5pbmssIHJvdGF0aW9uOiAwLCB0YWc6ICdkb3QnIH0sXG4gICAgICB7IGlkOiAncF9wcjUnLCBraW5kOiAnY2lyY2xlJywgY29sb3I6IFBBTEVUVEUuaW5rLCByb3RhdGlvbjogMCwgdGFnOiAnZG90JyB9LFxuICAgICAgeyBpZDogJ3BfcHI2Jywga2luZDogJ2NpcmNsZScsIGNvbG9yOiBQQUxFVFRFLmluaywgcm90YXRpb246IDAsIHRhZzogJ2RvdCcgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIDMuIFNJTUlMQVJJVFkgXHUyMDE0IERhc2hib2FyZCBDYXRlZ29yeSBBbGlnbm1lbnRcbiAge1xuICAgIGlkOiAnc2ltaWxhcml0eScsXG4gICAgaW5kZXg6IDIsXG4gICAgbGF3TmFtZTogJ1NpbWlsYXJpdHknLFxuICAgIGJyaWVmVGl0bGU6ICdBbmFseXRpY3MgRGFzaGJvYXJkIFx1MDBCNyBEYXRhIFNvcnQnLFxuICAgIGNsaWVudFN1YnRpdGxlOiAnTGl2ZSBNZXRyaWNzIFBhbmVsJyxcbiAgICBjb2xzOiA4LFxuICAgIHJvd3M6IDYsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0l0ZW1zIHRoYXQgc2hhcmUgdGhlIHNhbWUgY29sb3IsIHNoYXBlLCBvciBzaXplIGFyZSBpbnN0YW50bHkgbGlua2VkIHRvZ2V0aGVyIGJ5IHlvdXIgZXllIGFzIHBhcnQgb2YgdGhlIHNhbWUgY2F0ZWdvcnkuJyxcbiAgICBicmllZlRhc2s6XG4gICAgICAnU29ydCB0aGUgbWl4ZWQgZGFzaGJvYXJkIHRva2VucyBpbnRvIDMgdW5pZmllZCBjb2x1bW5zOiBDb2JhbHQgQ2lyY2xlcyBvbiB0aGUgbGVmdCwgU3dpc3MgUmVkIFNxdWFyZXMgaW4gdGhlIGNlbnRlciwgYW5kIE9jaHJlIFRyaWFuZ2xlcyBvbiB0aGUgcmlnaHQuJyxcbiAgICBzb2x2ZVdoeTpcbiAgICAgICdNYXRjaGluZyBzaGFwZXMgYW5kIGNvbG9ycyBhY3QgbGlrZSB2aXN1YWwgbWFnbmV0c1x1MjAxNHlvdXIgYnJhaW4gcmVhZHMgdGhyZWUgY2xlYW4gZGF0YSBjb2x1bW5zIGluIGEgc3BsaXQgc2Vjb25kIGluc3RlYWQgb2Ygc2l4IHNjYXR0ZXJlZCBwaWVjZXMuJyxcbiAgICBzb2x2ZVJlYWxXb3JsZDpcbiAgICAgICdEYXNoYm9hcmRzLCBjYWxlbmRhcnMsIGFuZCBzdWJ3YXkgbGluZXMgY29sb3ItY29kZSBtYXRjaGluZyBpY29ucyBzbyB5b3UgY2FuIHNwb3QgYWxlcnRzLCBjYXRlZ29yaWVzLCBhbmQgdHJlbmRzIGF0IGEgc2luZ2xlIGdsYW5jZS4nLFxuICAgIHJldmVhbFR5cGU6ICdzaW1pbGFyaXR5LWNvbHVtbnMnLFxuICAgIGZpeGVkUHJvcHM6IFtcbiAgICAgIHsga2luZDogJ2NvbHVtblJhaWwnLCBjb2w6IDIsIHJvdzogMSwgY29sb3I6IFBBTEVUVEUuY29iYWx0LCBsYWJlbDogJ1VTRVJTJyB9LFxuICAgICAgeyBraW5kOiAnY29sdW1uUmFpbCcsIGNvbDogNCwgcm93OiAxLCBjb2xvcjogUEFMRVRURS5yZWQsIGxhYmVsOiAnQUxFUlRTJyB9LFxuICAgICAgeyBraW5kOiAnY29sdW1uUmFpbCcsIGNvbDogNiwgcm93OiAxLCBjb2xvcjogUEFMRVRURS5vY2hyZSwgbGFiZWw6ICdHT0FMUycgfSxcbiAgICAgIC8vIEFuY2hvciB0b3Agcm93IHRva2VucyBhbHJlYWR5IGluIHBsYWNlIHNvIHRoZSBwYXR0ZXJuIGlzIHVubWlzdGFrYWJsZVxuICAgICAgeyBraW5kOiAnY2lyY2xlJywgY29sOiAyLCByb3c6IDIsIGNvbG9yOiBQQUxFVFRFLmNvYmFsdCB9LFxuICAgICAgeyBraW5kOiAnc3F1YXJlJywgY29sOiA0LCByb3c6IDIsIGNvbG9yOiBQQUxFVFRFLnJlZCB9LFxuICAgICAgeyBraW5kOiAndHJpYW5nbGUnLCBjb2w6IDYsIHJvdzogMiwgY29sb3I6IFBBTEVUVEUub2NocmUgfSxcbiAgICBdLFxuICAgIHRhcmdldHM6IFtcbiAgICAgIHsgaWQ6ICdzX2MxJywgY29sOiAyLCByb3c6IDMsIGFjY2VwdFRhZzogJ3NpbV9jaXJjbGUnLCBnaG9zdEtpbmQ6ICdjaXJjbGUnIH0sXG4gICAgICB7IGlkOiAnc19jMicsIGNvbDogMiwgcm93OiA0LCBhY2NlcHRUYWc6ICdzaW1fY2lyY2xlJywgZ2hvc3RLaW5kOiAnY2lyY2xlJyB9LFxuICAgICAgeyBpZDogJ3NfczEnLCBjb2w6IDQsIHJvdzogMywgYWNjZXB0VGFnOiAnc2ltX3NxdWFyZScsIGdob3N0S2luZDogJ3NxdWFyZScgfSxcbiAgICAgIHsgaWQ6ICdzX3MyJywgY29sOiA0LCByb3c6IDQsIGFjY2VwdFRhZzogJ3NpbV9zcXVhcmUnLCBnaG9zdEtpbmQ6ICdzcXVhcmUnIH0sXG4gICAgICB7IGlkOiAnc190MScsIGNvbDogNiwgcm93OiAzLCBhY2NlcHRUYWc6ICdzaW1fdHJpJywgZ2hvc3RLaW5kOiAndHJpYW5nbGUnIH0sXG4gICAgICB7IGlkOiAnc190MicsIGNvbDogNiwgcm93OiA0LCBhY2NlcHRUYWc6ICdzaW1fdHJpJywgZ2hvc3RLaW5kOiAndHJpYW5nbGUnIH0sXG4gICAgXSxcbiAgICBwaWVjZXM6IFtcbiAgICAgIHsgaWQ6ICdwX3MxJywga2luZDogJ3NxdWFyZScsIGNvbG9yOiBQQUxFVFRFLnJlZCwgcm90YXRpb246IDAsIHRhZzogJ3NpbV9zcXVhcmUnIH0sXG4gICAgICB7IGlkOiAncF9zMicsIGtpbmQ6ICdjaXJjbGUnLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiAwLCB0YWc6ICdzaW1fY2lyY2xlJyB9LFxuICAgICAgeyBpZDogJ3BfczMnLCBraW5kOiAndHJpYW5nbGUnLCBjb2xvcjogUEFMRVRURS5vY2hyZSwgcm90YXRpb246IDAsIHRhZzogJ3NpbV90cmknIH0sXG4gICAgICB7IGlkOiAncF9zNCcsIGtpbmQ6ICdjaXJjbGUnLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiAwLCB0YWc6ICdzaW1fY2lyY2xlJyB9LFxuICAgICAgeyBpZDogJ3BfczUnLCBraW5kOiAndHJpYW5nbGUnLCBjb2xvcjogUEFMRVRURS5vY2hyZSwgcm90YXRpb246IDAsIHRhZzogJ3NpbV90cmknIH0sXG4gICAgICB7IGlkOiAncF9zNicsIGtpbmQ6ICdzcXVhcmUnLCBjb2xvcjogUEFMRVRURS5yZWQsIHJvdGF0aW9uOiAwLCB0YWc6ICdzaW1fc3F1YXJlJyB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gNC4gQ09OVElOVUlUWSBcdTIwMTQgV2F5ZmluZGluZyBNZXRybyBSb3V0ZVxuICB7XG4gICAgaWQ6ICdjb250aW51aXR5JyxcbiAgICBpbmRleDogMyxcbiAgICBsYXdOYW1lOiAnQ29udGludWl0eScsXG4gICAgYnJpZWZUaXRsZTogJ1dheWZpbmRpbmcgXHUwMEI3IEV4cHJlc3MgTGluZScsXG4gICAgY2xpZW50U3VidGl0bGU6ICdTbW9vdGggUm91dGUgQXJjaGl0ZWN0dXJlJyxcbiAgICBjb2xzOiA4LFxuICAgIHJvd3M6IDYsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ091ciBleWVzIGxvdmUgdG8gZm9sbG93IHNtb290aCwgdW5icm9rZW4gbGluZXMgYW5kIGN1cnZlcyByYXRoZXIgdGhhbiBtYWtpbmcgc2hhcnAsIGF3a3dhcmQganVtcHMuJyxcbiAgICBicmllZlRhc2s6XG4gICAgICAnQnJpZGdlIHRoZSBnYXAgYmV0d2VlbiBTdGF0aW9uIEEgYW5kIFN0YXRpb24gQiB1c2luZyB0aGUgc3RyYWlnaHQgYmFycyBhbmQgY3VydmVkIGFyY3MgdG8gY3JlYXRlIG9uZSBzbW9vdGgsIHVuYnJva2VuIHJvdXRlLicsXG4gICAgc29sdmVXaHk6XG4gICAgICAnQmVjYXVzZSBldmVyeSBiYXIgYW5kIGN1cnZlIGNvbm5lY3RzIHNtb290aGx5IGVkZ2UtdG8tZWRnZSwgeW91ciBnYXplIGdsaWRlcyBlZmZvcnRsZXNzbHkgZnJvbSBTdGFydCB0byBGaW5pc2ggYXMgYSBzaW5nbGUgY29udGludW91cyBsaW5lLicsXG4gICAgc29sdmVSZWFsV29ybGQ6XG4gICAgICAnQWlycG9ydCBzaWducywgR1BTIG5hdmlnYXRpb24gbGluZXMsIGFuZCB0cmFuc2l0IG1hcHMgdXNlIHNtb290aCBjdXJ2ZXMgYW5kIGFsaWduZWQgcmFpbHMgdG8gZ3VpZGUgcGVvcGxlIHF1aWNrbHkgd2l0aG91dCBjb25mdXNpb24uJyxcbiAgICByZXZlYWxUeXBlOiAnY29udGludWl0eS1wdWxzZScsXG4gICAgZml4ZWRQcm9wczogW1xuICAgICAgeyBraW5kOiAnc3RhdGlvbkxhYmVsJywgY29sOiAxLCByb3c6IDIsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIGxhYmVsOiAnU1RBUlQgQScgfSxcbiAgICAgIHsga2luZDogJ2JhcicsIGNvbDogMiwgcm93OiAyLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGtpbmQ6ICdiYXInLCBjb2w6IDYsIHJvdzogNCwgY29sb3I6IFBBTEVUVEUuY29iYWx0LCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBraW5kOiAnc3RhdGlvbkxhYmVsJywgY29sOiA3LCByb3c6IDQsIGNvbG9yOiBQQUxFVFRFLnJlZCwgbGFiZWw6ICdFTkQgQicgfSxcbiAgICBdLFxuICAgIHRhcmdldHM6IFtcbiAgICAgIC8vICgzLDIpOiBjdXJ2ZSBmcm9tIGxlZnQgKFcpIHRvIGRvd24gKFMpIC0+IGFyYyByb3RhdGlvbiA5MFxuICAgICAgeyBpZDogJ2N0XzEnLCBjb2w6IDMsIHJvdzogMiwgYWNjZXB0VGFnOiAnYXJjX3dzJywgZ2hvc3RLaW5kOiAnYXJjJywgZ2hvc3RSb3RhdGlvbjogOTAgfSxcbiAgICAgIC8vICgzLDMpOiB2ZXJ0aWNhbCBiYXIgLT4gYmFyIHJvdGF0aW9uIDkwXG4gICAgICB7IGlkOiAnY3RfMicsIGNvbDogMywgcm93OiAzLCBhY2NlcHRUYWc6ICdiYXJfdicsIGdob3N0S2luZDogJ2JhcicsIGdob3N0Um90YXRpb246IDkwIH0sXG4gICAgICAvLyAoMyw0KTogY3VydmUgZnJvbSB1cCAoTikgdG8gcmlnaHQgKEUpIC0+IGFyYyByb3RhdGlvbiAyNzBcbiAgICAgIHsgaWQ6ICdjdF8zJywgY29sOiAzLCByb3c6IDQsIGFjY2VwdFRhZzogJ2FyY19uZScsIGdob3N0S2luZDogJ2FyYycsIGdob3N0Um90YXRpb246IDI3MCB9LFxuICAgICAgLy8gKDQsNCkgYW5kICg1LDQpOiBob3Jpem9udGFsIGJhcnMgLT4gYmFyIHJvdGF0aW9uIDBcbiAgICAgIHsgaWQ6ICdjdF80JywgY29sOiA0LCByb3c6IDQsIGFjY2VwdFRhZzogJ2Jhcl9oJywgZ2hvc3RLaW5kOiAnYmFyJywgZ2hvc3RSb3RhdGlvbjogMCB9LFxuICAgICAgeyBpZDogJ2N0XzUnLCBjb2w6IDUsIHJvdzogNCwgYWNjZXB0VGFnOiAnYmFyX2gnLCBnaG9zdEtpbmQ6ICdiYXInLCBnaG9zdFJvdGF0aW9uOiAwIH0sXG4gICAgXSxcbiAgICBwaWVjZXM6IFtcbiAgICAgIHsgaWQ6ICdwX2N0MScsIGtpbmQ6ICdhcmMnLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiA5MCwgdGFnOiAnYXJjX3dzJywgbGFiZWw6ICdUdXJuIFx1MjFCNCcgfSxcbiAgICAgIHsgaWQ6ICdwX2N0MicsIGtpbmQ6ICdiYXInLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiA5MCwgdGFnOiAnYmFyX3YnLCBsYWJlbDogJ1ZlcnQnIH0sXG4gICAgICB7IGlkOiAncF9jdDMnLCBraW5kOiAnYXJjJywgY29sb3I6IFBBTEVUVEUuY29iYWx0LCByb3RhdGlvbjogMjcwLCB0YWc6ICdhcmNfbmUnLCBsYWJlbDogJ1R1cm4gXHUyMUIzJyB9LFxuICAgICAgeyBpZDogJ3BfY3Q0Jywga2luZDogJ2JhcicsIGNvbG9yOiBQQUxFVFRFLmNvYmFsdCwgcm90YXRpb246IDAsIHRhZzogJ2Jhcl9oJywgbGFiZWw6ICdIb3JpeicgfSxcbiAgICAgIHsgaWQ6ICdwX2N0NScsIGtpbmQ6ICdiYXInLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiAwLCB0YWc6ICdiYXJfaCcsIGxhYmVsOiAnSG9yaXonIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA1LiBGSUdVUkUtR1JPVU5EIFx1MjAxNCBFeGhpYml0aW9uIFBvc3RlciBGb2NhbCBDb250cmFzdFxuICB7XG4gICAgaWQ6ICdmaWd1cmUtZ3JvdW5kJyxcbiAgICBpbmRleDogNCxcbiAgICBsYXdOYW1lOiAnRmlndXJlLUdyb3VuZCcsXG4gICAgYnJpZWZUaXRsZTogJ1Bvc3RlciBEZXNpZ24gXHUwMEI3IEt1bnN0aGFsbGUnLFxuICAgIGNsaWVudFN1YnRpdGxlOiAnRXhoaWJpdGlvbiBGb2NhbCBIaWVyYXJjaHknLFxuICAgIGNvbHM6IDgsXG4gICAgcm93czogNixcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnWW91ciBicmFpbiBhdXRvbWF0aWNhbGx5IHNwbGl0cyBhbnkgaW1hZ2UgaW50byB0aGUgbWFpbiBzdWJqZWN0IGluIGZyb250ICh0aGUgRmlndXJlKSBhbmQgdGhlIHF1aWV0IGJhY2tkcm9wIGJlaGluZCBpdCAodGhlIEdyb3VuZCkuJyxcbiAgICBicmllZlRhc2s6XG4gICAgICAnRnJhbWUgdGhlIGV4aGliaXRpb24gcG9zdGVyIHdpdGggZGFyayBDb2JhbHQgcGlsbGFycyBvbiB0aGUgc2lkZXMgYW5kIHNuYXAgdGhlIGhpZ2gtY29udHJhc3QgUmVkIGZvY2FsIGVtYmxlbSBpbnRvIHRoZSBjZW50ZXIgbmVnYXRpdmUgc3BhY2UuJyxcbiAgICBzb2x2ZVdoeTpcbiAgICAgICdTdHJvbmcgY29udHJhc3QgYW5kIGdlbmVyb3VzIGJyZWF0aGluZyByb29tIHB1c2ggdGhlIGRhcmsgZnJhbWUgaW50byB0aGUgR3JvdW5kIHNvIHRoZSBib2xkIGdlb21ldHJpYyBlbWJsZW0gcG9wcyB1bm1pc3Rha2FibHkgYXMgdGhlIEZpZ3VyZSEnLFxuICAgIHNvbHZlUmVhbFdvcmxkOlxuICAgICAgJ0Jvb2sgY292ZXJzLCBtb3ZpZSBwb3N0ZXJzLCBhbmQgYXBwIGJ1dHRvbnMgcmVseSBvbiBjcmlzcCBGaWd1cmUtR3JvdW5kIGNvbnRyYXN0IHNvIHRoZSBtb3N0IGltcG9ydGFudCBtZXNzYWdlIHN0YW5kcyBvdXQgaW1tZWRpYXRlbHkuJyxcbiAgICByZXZlYWxUeXBlOiAnZmlndXJlLWdyb3VuZC1wb3AnLFxuICAgIGZpeGVkUHJvcHM6IFtcbiAgICAgIHsga2luZDogJ3Bvc3RlckJnJywgY29sOiA0LCByb3c6IDMsIGNvbG9yOiBQQUxFVFRFLnBhcGVyQWx0LCB3aWR0aENlbGxzOiA2LCBoZWlnaHRDZWxsczogNCB9LFxuICAgICAgeyBraW5kOiAnc3RhdGlvbkxhYmVsJywgY29sOiA0LCByb3c6IDEsIGNvbG9yOiBQQUxFVFRFLmluaywgbGFiZWw6ICdLVU5TVEhBTExFIDIwMjYnIH0sXG4gICAgXSxcbiAgICB0YXJnZXRzOiBbXG4gICAgICB7IGlkOiAnZmdfbDEnLCBjb2w6IDIsIHJvdzogMiwgYWNjZXB0VGFnOiAncGlsbGFyJywgZ2hvc3RLaW5kOiAnZnJhbWVCbG9jaycgfSxcbiAgICAgIHsgaWQ6ICdmZ19sMicsIGNvbDogMiwgcm93OiA0LCBhY2NlcHRUYWc6ICdwaWxsYXInLCBnaG9zdEtpbmQ6ICdmcmFtZUJsb2NrJyB9LFxuICAgICAgeyBpZDogJ2ZnX3IxJywgY29sOiA2LCByb3c6IDIsIGFjY2VwdFRhZzogJ3BpbGxhcicsIGdob3N0S2luZDogJ2ZyYW1lQmxvY2snIH0sXG4gICAgICB7IGlkOiAnZmdfcjInLCBjb2w6IDYsIHJvdzogNCwgYWNjZXB0VGFnOiAncGlsbGFyJywgZ2hvc3RLaW5kOiAnZnJhbWVCbG9jaycgfSxcbiAgICAgIHsgaWQ6ICdmZ19jZW50ZXInLCBjb2w6IDQsIHJvdzogMywgYWNjZXB0VGFnOiAnZm9jYWwnLCBnaG9zdEtpbmQ6ICdkaWFtb25kUmluZycgfSxcbiAgICBdLFxuICAgIHBpZWNlczogW1xuICAgICAgeyBpZDogJ3BfZmcxJywga2luZDogJ2ZyYW1lQmxvY2snLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiAwLCB0YWc6ICdwaWxsYXInIH0sXG4gICAgICB7IGlkOiAncF9mZzInLCBraW5kOiAnZnJhbWVCbG9jaycsIGNvbG9yOiBQQUxFVFRFLmNvYmFsdCwgcm90YXRpb246IDAsIHRhZzogJ3BpbGxhcicgfSxcbiAgICAgIHsgaWQ6ICdwX2ZnMycsIGtpbmQ6ICdkaWFtb25kUmluZycsIGNvbG9yOiBQQUxFVFRFLnJlZCwgcm90YXRpb246IDAsIHRhZzogJ2ZvY2FsJywgbGFiZWw6ICdGb2NhbCcgfSxcbiAgICAgIHsgaWQ6ICdwX2ZnNCcsIGtpbmQ6ICdmcmFtZUJsb2NrJywgY29sb3I6IFBBTEVUVEUuY29iYWx0LCByb3RhdGlvbjogMCwgdGFnOiAncGlsbGFyJyB9LFxuICAgICAgeyBpZDogJ3BfZmc1Jywga2luZDogJ2ZyYW1lQmxvY2snLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIHJvdGF0aW9uOiAwLCB0YWc6ICdwaWxsYXInIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA2LiBDT01NT04gRkFURSBcdTIwMTQgTGl2ZSBUcmFmZmljIEZsb3cgU3RyZWFtXG4gIHtcbiAgICBpZDogJ2NvbW1vbi1mYXRlJyxcbiAgICBpbmRleDogNSxcbiAgICBsYXdOYW1lOiAnQ29tbW9uIEZhdGUnLFxuICAgIGJyaWVmVGl0bGU6ICdMaXZlIFRyYWZmaWMgXHUwMEI3IFdpbmQgJiBGbG93JyxcbiAgICBjbGllbnRTdWJ0aXRsZTogJ1N5bmNocm9uaXplZCBNb3Rpb24gTWFwJyxcbiAgICBjb2xzOiA4LFxuICAgIHJvd3M6IDYsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0VsZW1lbnRzIHRoYXQgbW92ZSBvciBwb2ludCBpbiB0aGUgc2FtZSBkaXJlY3Rpb24gYXJlIGluc3RhbnRseSBwZXJjZWl2ZWQgYnkgeW91ciBicmFpbiBhcyBhIHNpbmdsZSBjb29yZGluYXRlZCB0ZWFtLicsXG4gICAgYnJpZWZUYXNrOlxuICAgICAgJ1BsYWNlIHRoZSA0IGVhc3R3YXJkIGNoZXZyb24gbWFya2VycyBpbnRvIHRoZSBvcGVuIGZsb3cgY29ycmlkb3Igc28gYWxsIGRpcmVjdGlvbmFsIGFycm93cyBwdWxzZSBhbmQgdHJhdmVsIHRvZ2V0aGVyIGluIG9uZSB1bmlmaWVkIHN0cmVhbS4nLFxuICAgIHNvbHZlV2h5OlxuICAgICAgJ1NoYXJlZCBkaXJlY3Rpb24gYW5kIHN5bmNocm9uaXplZCBtb3Rpb24gb3ZlcnJpZGUgZXZlcnl0aGluZyBlbHNlXHUyMDE0eW91ciBicmFpbiBpbW1lZGlhdGVseSBsaW5rcyBhbGwgc2l4IGNoZXZyb25zIGludG8gb25lIHNtb290aCBjdXJyZW50IScsXG4gICAgc29sdmVSZWFsV29ybGQ6XG4gICAgICAnV2VhdGhlciB3aW5kIG1hcHMsIHRyYWZmaWMgZGFzaGJvYXJkcywgYW5kIGdhbWUgVUkgaW5kaWNhdG9ycyB1c2UgQ29tbW9uIEZhdGUgc28gdmlld2VycyBpbnN0YW50bHkgcmVhZCBkaXJlY3Rpb24gYW5kIG1vbWVudHVtLicsXG4gICAgcmV2ZWFsVHlwZTogJ2NvbW1vbi1mYXRlLXN0cmVhbScsXG4gICAgZml4ZWRQcm9wczogW1xuICAgICAgeyBraW5kOiAnZmxvd0d1aWRlJywgY29sOiA0LCByb3c6IDMsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIHdpZHRoQ2VsbHM6IDYsIGhlaWdodENlbGxzOiAyIH0sXG4gICAgICB7IGtpbmQ6ICdjaGV2cm9uJywgY29sOiAyLCByb3c6IDIsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGtpbmQ6ICdjaGV2cm9uJywgY29sOiA2LCByb3c6IDQsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIHJvdGF0aW9uOiAwIH0sXG4gICAgXSxcbiAgICB0YXJnZXRzOiBbXG4gICAgICB7IGlkOiAnY2ZfMScsIGNvbDogNCwgcm93OiAyLCBhY2NlcHRUYWc6ICdjaGV2X2UnLCBnaG9zdEtpbmQ6ICdjaGV2cm9uJywgZ2hvc3RSb3RhdGlvbjogMCB9LFxuICAgICAgeyBpZDogJ2NmXzInLCBjb2w6IDYsIHJvdzogMiwgYWNjZXB0VGFnOiAnY2hldl9lJywgZ2hvc3RLaW5kOiAnY2hldnJvbicsIGdob3N0Um90YXRpb246IDAgfSxcbiAgICAgIHsgaWQ6ICdjZl8zJywgY29sOiAyLCByb3c6IDQsIGFjY2VwdFRhZzogJ2NoZXZfZScsIGdob3N0S2luZDogJ2NoZXZyb24nLCBnaG9zdFJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGlkOiAnY2ZfNCcsIGNvbDogNCwgcm93OiA0LCBhY2NlcHRUYWc6ICdjaGV2X2UnLCBnaG9zdEtpbmQ6ICdjaGV2cm9uJywgZ2hvc3RSb3RhdGlvbjogMCB9LFxuICAgIF0sXG4gICAgcGllY2VzOiBbXG4gICAgICB7IGlkOiAncF9jZjEnLCBraW5kOiAnY2hldnJvbicsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIHJvdGF0aW9uOiAwLCB0YWc6ICdjaGV2X2UnIH0sXG4gICAgICB7IGlkOiAncF9jZjInLCBraW5kOiAnY2hldnJvbicsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIHJvdGF0aW9uOiAwLCB0YWc6ICdjaGV2X2UnIH0sXG4gICAgICB7IGlkOiAncF9jZjMnLCBraW5kOiAnY2hldnJvbicsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIHJvdGF0aW9uOiAwLCB0YWc6ICdjaGV2X2UnIH0sXG4gICAgICB7IGlkOiAncF9jZjQnLCBraW5kOiAnY2hldnJvbicsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIHJvdGF0aW9uOiAwLCB0YWc6ICdjaGV2X2UnIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2FuZGJveFByZXNldCB7XG4gIG5hbWU6IHN0cmluZztcbiAgaXRlbXM6IE9taXQ8U2FuZGJveEl0ZW0sICd4JyB8ICd5JyB8ICdzbmFwUHVsc2UnPltdO1xufVxuXG5leHBvcnQgY29uc3QgU0FOREJPWF9QUkVTRVRTOiBTYW5kYm94UHJlc2V0W10gPSBbXG4gIHtcbiAgICBuYW1lOiAnS2FuaXpzYSBMYWInLFxuICAgIGl0ZW1zOiBbXG4gICAgICB7IGlkOiAnc2JfMScsIGtpbmQ6ICdwYWNtYW4nLCBjb2xvcjogUEFMRVRURS5pbmssIGNvbDogNCwgcm93OiAxLCByb3RhdGlvbjogOTAgfSxcbiAgICAgIHsgaWQ6ICdzYl8yJywga2luZDogJ3BhY21hbicsIGNvbG9yOiBQQUxFVFRFLmluaywgY29sOiAyLCByb3c6IDQsIHJvdGF0aW9uOiAtMzAgfSxcbiAgICAgIHsgaWQ6ICdzYl8zJywga2luZDogJ3BhY21hbicsIGNvbG9yOiBQQUxFVFRFLmluaywgY29sOiA2LCByb3c6IDQsIHJvdGF0aW9uOiAyMTAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ1Byb3hpbWl0eSBNYXRyaXgnLFxuICAgIGl0ZW1zOiBbXG4gICAgICB7IGlkOiAnc2JfcDEnLCBraW5kOiAnY2lyY2xlJywgY29sb3I6IFBBTEVUVEUuY29iYWx0LCBjb2w6IDIsIHJvdzogMiwgcm90YXRpb246IDAgfSxcbiAgICAgIHsgaWQ6ICdzYl9wMicsIGtpbmQ6ICdjaXJjbGUnLCBjb2xvcjogUEFMRVRURS5jb2JhbHQsIGNvbDogMywgcm93OiAyLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBpZDogJ3NiX3AzJywga2luZDogJ2NpcmNsZScsIGNvbG9yOiBQQUxFVFRFLmNvYmFsdCwgY29sOiAyLCByb3c6IDMsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGlkOiAnc2JfcDQnLCBraW5kOiAnY2lyY2xlJywgY29sb3I6IFBBTEVUVEUucmVkLCBjb2w6IDUsIHJvdzogMywgcm90YXRpb246IDAgfSxcbiAgICAgIHsgaWQ6ICdzYl9wNScsIGtpbmQ6ICdjaXJjbGUnLCBjb2xvcjogUEFMRVRURS5yZWQsIGNvbDogNiwgcm93OiAzLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBpZDogJ3NiX3A2Jywga2luZDogJ2NpcmNsZScsIGNvbG9yOiBQQUxFVFRFLnJlZCwgY29sOiA2LCByb3c6IDQsIHJvdGF0aW9uOiAwIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdGbG93IFN0cmVhbScsXG4gICAgaXRlbXM6IFtcbiAgICAgIHsgaWQ6ICdzYl9mMScsIGtpbmQ6ICdjaGV2cm9uJywgY29sb3I6IFBBTEVUVEUuc2FnZSwgY29sOiAyLCByb3c6IDMsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGlkOiAnc2JfZjInLCBraW5kOiAnY2hldnJvbicsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIGNvbDogMywgcm93OiAzLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBpZDogJ3NiX2YzJywga2luZDogJ2NoZXZyb24nLCBjb2xvcjogUEFMRVRURS5zYWdlLCBjb2w6IDQsIHJvdzogMywgcm90YXRpb246IDAgfSxcbiAgICAgIHsgaWQ6ICdzYl9mNCcsIGtpbmQ6ICdjaGV2cm9uJywgY29sb3I6IFBBTEVUVEUuc2FnZSwgY29sOiA1LCByb3c6IDMsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGlkOiAnc2JfZjUnLCBraW5kOiAnY2hldnJvbicsIGNvbG9yOiBQQUxFVFRFLnNhZ2UsIGNvbDogNiwgcm93OiAzLCByb3RhdGlvbjogMCB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IFBBTEVUVEUgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgdHlwZSB7XG4gIEZpeGVkUHJvcCxcbiAgTGV2ZWxEZWYsXG4gIFJ1bnRpbWVQaWVjZSxcbiAgU2FuZGJveEl0ZW0sXG4gIFNoYXBlS2luZCxcbiAgVGFyZ2V0U2xvdCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3R1ZGlvTGF5b3V0IHtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIGlzUG9ydHJhaXQ6IGJvb2xlYW47XG4gIC8qKiBHcmlkIGJvdW5kaW5nIGJveCAqL1xuICBncmlkWDogbnVtYmVyO1xuICBncmlkWTogbnVtYmVyO1xuICBncmlkVzogbnVtYmVyO1xuICBncmlkSDogbnVtYmVyO1xuICBjZWxsU2l6ZTogbnVtYmVyO1xuICBjb2xzOiBudW1iZXI7XG4gIHJvd3M6IG51bWJlcjtcbiAgLyoqIFRyYXkgYm91bmRpbmcgYm94ICovXG4gIHRyYXlYOiBudW1iZXI7XG4gIHRyYXlZOiBudW1iZXI7XG4gIHRyYXlXOiBudW1iZXI7XG4gIHRyYXlIOiBudW1iZXI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTGF5b3V0KFxuICB3aWR0aDogbnVtYmVyLFxuICBoZWlnaHQ6IG51bWJlcixcbiAgY29sczogbnVtYmVyLFxuICByb3dzOiBudW1iZXIsXG4gIF9pc1NhbmRib3g6IGJvb2xlYW4sXG4pOiBTdHVkaW9MYXlvdXQge1xuICBjb25zdCBpc1BvcnRyYWl0ID0gaGVpZ2h0ID4gd2lkdGggKiAxLjA1IHx8IHdpZHRoIDwgNjQwO1xuICBjb25zdCBwYWQgPSBpc1BvcnRyYWl0ID8gMTQgOiAyNDtcbiAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDIwMCwgaGVpZ2h0KTtcblxuICBpZiAoaXNQb3J0cmFpdCkge1xuICAgIC8vIEdyaWQgb24gdG9wLCBUcmF5IG9uIGJvdHRvbVxuICAgIGNvbnN0IHRyYXlIID0gTWF0aC5tYXgoOTIsIE1hdGgubWluKDEzMiwgdXNhYmxlSCAqIDAuMjQpKTtcbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgxODAsIHdpZHRoIC0gcGFkICogMik7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTYwLCB1c2FibGVIIC0gdHJheUggLSBwYWQgKiAyIC0gMTIpO1xuICAgIGNvbnN0IGNlbGxTaXplID0gTWF0aC5mbG9vcihNYXRoLm1pbihhdmFpbFcgLyBjb2xzLCBhdmFpbEggLyByb3dzKSk7XG4gICAgY29uc3QgZ3JpZFcgPSBjZWxsU2l6ZSAqIGNvbHM7XG4gICAgY29uc3QgZ3JpZEggPSBjZWxsU2l6ZSAqIHJvd3M7XG4gICAgY29uc3QgZ3JpZFggPSBNYXRoLmZsb29yKCh3aWR0aCAtIGdyaWRXKSAvIDIpO1xuICAgIGNvbnN0IGdyaWRZID0gTWF0aC5mbG9vcihwYWQgKyAoYXZhaWxIIC0gZ3JpZEgpIC8gMik7XG5cbiAgICByZXR1cm4ge1xuICAgICAgd2lkdGgsXG4gICAgICBoZWlnaHQsXG4gICAgICBpc1BvcnRyYWl0LFxuICAgICAgZ3JpZFgsXG4gICAgICBncmlkWSxcbiAgICAgIGdyaWRXLFxuICAgICAgZ3JpZEgsXG4gICAgICBjZWxsU2l6ZSxcbiAgICAgIGNvbHMsXG4gICAgICByb3dzLFxuICAgICAgdHJheVg6IHBhZCxcbiAgICAgIHRyYXlZOiBNYXRoLmZsb29yKHVzYWJsZUggLSB0cmF5SCAtIHBhZCAvIDIpLFxuICAgICAgdHJheVc6IHdpZHRoIC0gcGFkICogMixcbiAgICAgIHRyYXlIOiBNYXRoLmZsb29yKHRyYXlIKSxcbiAgICB9O1xuICB9IGVsc2Uge1xuICAgIC8vIEdyaWQgb24gbGVmdC9jZW50ZXIsIFRyYXkgZG9ja2VkIG9uIHJpZ2h0XG4gICAgY29uc3QgdHJheVcgPSBNYXRoLm1heCgxNTAsIE1hdGgubWluKDIzMCwgd2lkdGggKiAwLjI0KSk7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjQwLCB3aWR0aCAtIHRyYXlXIC0gcGFkICogMyk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMjAwLCB1c2FibGVIIC0gcGFkICogMik7XG4gICAgY29uc3QgY2VsbFNpemUgPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVyAvIGNvbHMsIGF2YWlsSCAvIHJvd3MpKTtcbiAgICBjb25zdCBncmlkVyA9IGNlbGxTaXplICogY29scztcbiAgICBjb25zdCBncmlkSCA9IGNlbGxTaXplICogcm93cztcbiAgICBjb25zdCBncmlkWCA9IE1hdGguZmxvb3IocGFkICsgKGF2YWlsVyAtIGdyaWRXKSAvIDIpO1xuICAgIGNvbnN0IGdyaWRZID0gTWF0aC5mbG9vcihwYWQgKyAoYXZhaWxIIC0gZ3JpZEgpIC8gMik7XG5cbiAgICByZXR1cm4ge1xuICAgICAgd2lkdGgsXG4gICAgICBoZWlnaHQsXG4gICAgICBpc1BvcnRyYWl0LFxuICAgICAgZ3JpZFgsXG4gICAgICBncmlkWSxcbiAgICAgIGdyaWRXLFxuICAgICAgZ3JpZEgsXG4gICAgICBjZWxsU2l6ZSxcbiAgICAgIGNvbHMsXG4gICAgICByb3dzLFxuICAgICAgdHJheVg6IE1hdGguZmxvb3Iod2lkdGggLSB0cmF5VyAtIHBhZCksXG4gICAgICB0cmF5WTogcGFkLFxuICAgICAgdHJheVc6IE1hdGguZmxvb3IodHJheVcpLFxuICAgICAgdHJheUg6IE1hdGguZmxvb3IodXNhYmxlSCAtIHBhZCAqIDIpLFxuICAgIH07XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdyaWRUb1BpeGVsKGxheW91dDogU3R1ZGlvTGF5b3V0LCBjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICByZXR1cm4ge1xuICAgIHg6IGxheW91dC5ncmlkWCArIGNvbCAqIGxheW91dC5jZWxsU2l6ZSxcbiAgICB5OiBsYXlvdXQuZ3JpZFkgKyByb3cgKiBsYXlvdXQuY2VsbFNpemUsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwaXhlbFRvR3JpZChsYXlvdXQ6IFN0dWRpb0xheW91dCwgeDogbnVtYmVyLCB5OiBudW1iZXIpOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHtcbiAgcmV0dXJuIHtcbiAgICBjb2w6IE1hdGgucm91bmQoKHggLSBsYXlvdXQuZ3JpZFgpIC8gbGF5b3V0LmNlbGxTaXplKSxcbiAgICByb3c6IE1hdGgucm91bmQoKHkgLSBsYXlvdXQuZ3JpZFkpIC8gbGF5b3V0LmNlbGxTaXplKSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRyYXdTaGFwZShcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIGtpbmQ6IFNoYXBlS2luZCxcbiAgeDogbnVtYmVyLFxuICB5OiBudW1iZXIsXG4gIHNpemU6IG51bWJlcixcbiAgY29sb3I6IHN0cmluZyxcbiAgcm90YXRpb25EZWcgPSAwLFxuICBhbHBoYSA9IDEsXG4gIHRpbWUgPSAwLFxuICBhbmltYXRlTW90aW9uID0gZmFsc2UsXG4pOiB2b2lkIHtcbiAgY3R4LnNhdmUoKTtcbiAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gIGN0eC50cmFuc2xhdGUoeCwgeSk7XG4gIGN0eC5yb3RhdGUoKHJvdGF0aW9uRGVnICogTWF0aC5QSSkgLyAxODApO1xuXG4gIGlmIChhbmltYXRlTW90aW9uICYmIGtpbmQgPT09ICdjaGV2cm9uJykge1xuICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih0aW1lICogNC4yICsgeCAqIDAuMDE1KSAqIChzaXplICogMC4wOSk7XG4gICAgY3R4LnRyYW5zbGF0ZSh3YXZlLCAwKTtcbiAgfVxuXG4gIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG5cbiAgY29uc3QgciA9IHNpemUgKiAwLjQyO1xuXG4gIHN3aXRjaCAoa2luZCkge1xuICAgIGNhc2UgJ3BhY21hbic6IHtcbiAgICAgIC8vIE5vdGNoZWQgY2lyY2xlIHdpdGggY3Jpc3AgNjAtZGVncmVlIHdlZGdlIGN1dCBvdXQgZmFjaW5nICtYXG4gICAgICBjb25zdCBtb3V0aEhhbGYgPSBNYXRoLlBJIC8gNjsgLy8gMzAgZGVnIGVhY2ggc2lkZSAtPiA2MCBkZWcgdG90YWxcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHguYXJjKDAsIDAsIHIgKiAxLjEyLCBtb3V0aEhhbGYsIE1hdGguUEkgKiAyIC0gbW91dGhIYWxmLCBmYWxzZSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnY2lyY2xlJzoge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByICogMC44NiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ3NxdWFyZSc6IHtcbiAgICAgIGNvbnN0IHMgPSByICogMS41NjtcbiAgICAgIGN0eC5maWxsUmVjdCgtcyAvIDIsIC1zIC8gMiwgcywgcyk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICd0cmlhbmdsZSc6IHtcbiAgICAgIGNvbnN0IGggPSByICogMS42NTtcbiAgICAgIGNvbnN0IHcgPSByICogMS43NTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLWggKiAwLjU2KTtcbiAgICAgIGN0eC5saW5lVG8odyAvIDIsIGggKiAwLjQ0KTtcbiAgICAgIGN0eC5saW5lVG8oLXcgLyAyLCBoICogMC40NCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnYmFyJzoge1xuICAgICAgY29uc3QgdGhpY2tuZXNzID0gTWF0aC5tYXgoOCwgc2l6ZSAqIDAuMjQpO1xuICAgICAgY29uc3QgbGVuID0gc2l6ZSAqIDEuMDI7XG4gICAgICBjdHguZmlsbFJlY3QoLWxlbiAvIDIsIC10aGlja25lc3MgLyAyLCBsZW4sIHRoaWNrbmVzcyk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdhcmMnOiB7XG4gICAgICAvLyBDb25uZWN0cyBTb3V0aCAoMCwgK2hhbGYpIHRvIEVhc3QgKCtoYWxmLCAwKSBhdCByb3RhdGlvbiAwXG4gICAgICAvLyBDZW50ZXIgaXMgYXQgKCtoYWxmLCAraGFsZiksIHJhZGl1cyA9IGhhbGZcbiAgICAgIGNvbnN0IGhhbGYgPSBzaXplICogMC41O1xuICAgICAgY29uc3QgdGhpY2tuZXNzID0gTWF0aC5tYXgoOCwgc2l6ZSAqIDAuMjQpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHRoaWNrbmVzcztcbiAgICAgIGN0eC5saW5lQ2FwID0gJ2J1dHQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhoYWxmLCBoYWxmLCBoYWxmLCBNYXRoLlBJLCBNYXRoLlBJICogMS41LCBmYWxzZSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdjaGV2cm9uJzoge1xuICAgICAgY29uc3QgdyA9IHIgKiAxLjM7XG4gICAgICBjb25zdCBoID0gciAqIDEuNDU7XG4gICAgICBjb25zdCB0ID0gTWF0aC5tYXgoNSwgc2l6ZSAqIDAuMTYpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHQ7XG4gICAgICBjdHgubGluZUNhcCA9ICdzcXVhcmUnO1xuICAgICAgY3R4LmxpbmVKb2luID0gJ21pdGVyJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLXcgKiAwLjQ1LCAtaCAqIDAuNTUpO1xuICAgICAgY3R4LmxpbmVUbyh3ICogMC40OCwgMCk7XG4gICAgICBjdHgubGluZVRvKC13ICogMC40NSwgaCAqIDAuNTUpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnZnJhbWVCbG9jayc6IHtcbiAgICAgIGNvbnN0IGJ3ID0gc2l6ZSAqIDAuNzI7XG4gICAgICBjb25zdCBiaCA9IHNpemUgKiAxLjM4O1xuICAgICAgY3R4LmZpbGxSZWN0KC1idyAvIDIsIC1iaCAvIDIsIGJ3LCBiaCk7XG4gICAgICAvLyBJbm5lciBTd2lzcyBhY2NlbnQgbGluZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5wYXBlcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoLWJ3IC8gMiArIDUsIC1iaCAvIDIgKyA1LCBidyAtIDEwLCBiaCAtIDEwKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2RpYW1vbmRSaW5nJzoge1xuICAgICAgY29uc3Qgb3V0ZXIgPSByICogMS4yNTtcbiAgICAgIGNvbnN0IGlubmVyID0gciAqIDAuNTI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC1vdXRlcik7XG4gICAgICBjdHgubGluZVRvKG91dGVyLCAwKTtcbiAgICAgIGN0eC5saW5lVG8oMCwgb3V0ZXIpO1xuICAgICAgY3R4LmxpbmVUbygtb3V0ZXIsIDApO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gSW5uZXIgbmVnYXRpdmUtc3BhY2UgY2lyY2xlIChjdXRvdXQgbG9vayB1c2luZyBwYXBlciBjb2xvcilcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLnBhcGVyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBpbm5lciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIGN0eC5yZXN0b3JlKCk7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyU3RhdGUge1xuICBsYXlvdXQ6IFN0dWRpb0xheW91dDtcbiAgdGltZTogbnVtYmVyO1xuICBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInO1xuICBtb2RlOiAnY2FtcGFpZ24nIHwgJ3NhbmRib3gnO1xuICBsZXZlbDogTGV2ZWxEZWY7XG4gIHBpZWNlczogUnVudGltZVBpZWNlW107XG4gIHNhbmRib3hJdGVtczogU2FuZGJveEl0ZW1bXTtcbiAgc2FuZGJveFBhbGV0dGU6IHsga2luZDogU2hhcGVLaW5kOyB4OiBudW1iZXI7IHk6IG51bWJlcjsgbGFiZWw6IHN0cmluZyB9W107XG4gIHNhbmRib3hDb2xvcjogc3RyaW5nO1xuICBzZWxlY3RlZFBpZWNlSWQ6IHN0cmluZyB8IG51bGw7XG4gIHNlbGVjdGVkU2FuZGJveElkOiBzdHJpbmcgfCBudWxsO1xuICBkcmFnZ2luZ1BpZWNlSWQ6IHN0cmluZyB8IG51bGw7XG4gIGluc3BlY3RvckVuYWJsZWQ6IGJvb2xlYW47XG4gIGhpbnRUYXJnZXRJZDogc3RyaW5nIHwgbnVsbDtcbiAgaGludFB1bHNlOiBudW1iZXI7XG4gIHNvbHZlZDogYm9vbGVhbjtcbiAgc29sdmVBbmltOiBudW1iZXI7IC8vIDAuLjFcbiAgaG92ZXJHcmlkOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHwgbnVsbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlclN0dWRpbyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gIGNvbnN0IHsgbGF5b3V0LCB0aW1lIH0gPSBzdGF0ZTtcbiAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSBsYXlvdXQ7XG5cbiAgLy8gMS4gQ2xlYW4gU3dpc3MgUGFwZXIgQmFja2dyb3VuZFxuICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5wYXBlcjtcbiAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICBkcmF3VGl0bGVCYWNrZHJvcChjdHgsIHdpZHRoLCBoZWlnaHQsIHRpbWUpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIC8vIDIuIEFyY2hpdGVjdHVyYWwgRHJhZnRpbmcgR3JpZCBTdXJmYWNlXG4gIGRyYXdEcmFmdGluZ0dyaWQoY3R4LCBsYXlvdXQsIHN0YXRlLmluc3BlY3RvckVuYWJsZWQpO1xuXG4gIC8vIDMuIENhbXBhaWduIE1vZGUgdnMgU2FuZGJveCBNb2RlXG4gIGlmIChzdGF0ZS5tb2RlID09PSAnY2FtcGFpZ24nKSB7XG4gICAgZHJhd0ZpeGVkUHJvcHMoY3R4LCBsYXlvdXQsIHN0YXRlLmxldmVsLmZpeGVkUHJvcHMsIHRpbWUpO1xuICAgIGRyYXdUYXJnZXRTbG90cyhcbiAgICAgIGN0eCxcbiAgICAgIGxheW91dCxcbiAgICAgIHN0YXRlLmxldmVsLnRhcmdldHMsXG4gICAgICBzdGF0ZS5waWVjZXMsXG4gICAgICBzdGF0ZS5pbnNwZWN0b3JFbmFibGVkLFxuICAgICAgc3RhdGUuaGludFRhcmdldElkLFxuICAgICAgc3RhdGUuaGludFB1bHNlLFxuICAgICAgc3RhdGUuaG92ZXJHcmlkLFxuICAgICAgdGltZSxcbiAgICApO1xuXG4gICAgaWYgKHN0YXRlLnNvbHZlZCkge1xuICAgICAgZHJhd1NvbHZlUmV2ZWFsKGN0eCwgbGF5b3V0LCBzdGF0ZS5sZXZlbCwgc3RhdGUuc29sdmVBbmltLCB0aW1lKTtcbiAgICB9XG5cbiAgICBkcmF3VHJheVBhbmVsKGN0eCwgbGF5b3V0LCAnU0hBUEUgVFJBWScsIHN0YXRlLnBpZWNlcy5maWx0ZXIoKHApID0+ICFwLnBsYWNlZFNsb3RJZCkubGVuZ3RoKTtcblxuICAgIC8vIERyYXcgcGllY2VzOiBwbGFjZWQgZmlyc3QsIHRyYXkgbmV4dCwgZHJhZ2dpbmcgbGFzdCAodG9wIHotb3JkZXIpXG4gICAgZm9yIChjb25zdCBwIG9mIHN0YXRlLnBpZWNlcykge1xuICAgICAgaWYgKHAucGxhY2VkU2xvdElkICYmIHAuZGVmLmlkICE9PSBzdGF0ZS5kcmFnZ2luZ1BpZWNlSWQpIHtcbiAgICAgICAgZHJhd1J1bnRpbWVQaWVjZShjdHgsIGxheW91dCwgcCwgZmFsc2UsIHAuZGVmLmlkID09PSBzdGF0ZS5zZWxlY3RlZFBpZWNlSWQsIHRpbWUsIHN0YXRlLmxldmVsLmlkID09PSAnY29tbW9uLWZhdGUnKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBwIG9mIHN0YXRlLnBpZWNlcykge1xuICAgICAgaWYgKCFwLnBsYWNlZFNsb3RJZCAmJiBwLmRlZi5pZCAhPT0gc3RhdGUuZHJhZ2dpbmdQaWVjZUlkKSB7XG4gICAgICAgIGRyYXdSdW50aW1lUGllY2UoY3R4LCBsYXlvdXQsIHAsIGZhbHNlLCBwLmRlZi5pZCA9PT0gc3RhdGUuc2VsZWN0ZWRQaWVjZUlkLCB0aW1lLCBzdGF0ZS5sZXZlbC5pZCA9PT0gJ2NvbW1vbi1mYXRlJyk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChzdGF0ZS5kcmFnZ2luZ1BpZWNlSWQpIHtcbiAgICAgIGNvbnN0IGRwID0gc3RhdGUucGllY2VzLmZpbmQoKHApID0+IHAuZGVmLmlkID09PSBzdGF0ZS5kcmFnZ2luZ1BpZWNlSWQpO1xuICAgICAgaWYgKGRwKSB7XG4gICAgICAgIGRyYXdSdW50aW1lUGllY2UoY3R4LCBsYXlvdXQsIGRwLCB0cnVlLCB0cnVlLCB0aW1lLCBmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIC8vIFNhbmRib3ggTW9kZVxuICAgIGlmIChzdGF0ZS5ob3ZlckdyaWQpIHtcbiAgICAgIGNvbnN0IHB0ID0gZ3JpZFRvUGl4ZWwobGF5b3V0LCBzdGF0ZS5ob3ZlckdyaWQuY29sLCBzdGF0ZS5ob3ZlckdyaWQucm93KTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLmNvYmFsdDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGN0eC5zdHJva2VSZWN0KFxuICAgICAgICBwdC54IC0gbGF5b3V0LmNlbGxTaXplICogMC40NSxcbiAgICAgICAgcHQueSAtIGxheW91dC5jZWxsU2l6ZSAqIDAuNDUsXG4gICAgICAgIGxheW91dC5jZWxsU2l6ZSAqIDAuOSxcbiAgICAgICAgbGF5b3V0LmNlbGxTaXplICogMC45LFxuICAgICAgKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gSW5zcGVjdG9yIGFsaWdubWVudCBndWlkZXMgZm9yIHNhbmRib3ggaXRlbXNcbiAgICBpZiAoc3RhdGUuaW5zcGVjdG9yRW5hYmxlZCAmJiBzdGF0ZS5zYW5kYm94SXRlbXMubGVuZ3RoID4gMSkge1xuICAgICAgZHJhd1NhbmRib3hHdWlkZXMoY3R4LCBsYXlvdXQsIHN0YXRlLnNhbmRib3hJdGVtcyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHN0YXRlLnNhbmRib3hJdGVtcykge1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IGl0ZW0uaWQgPT09IHN0YXRlLnNlbGVjdGVkU2FuZGJveElkO1xuICAgICAgaWYgKGlzU2VsZWN0ZWQpIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5yZWQ7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDNdKTtcbiAgICAgICAgY3R4LnN0cm9rZVJlY3QoXG4gICAgICAgICAgaXRlbS54IC0gbGF5b3V0LmNlbGxTaXplICogMC40OCxcbiAgICAgICAgICBpdGVtLnkgLSBsYXlvdXQuY2VsbFNpemUgKiAwLjQ4LFxuICAgICAgICAgIGxheW91dC5jZWxsU2l6ZSAqIDAuOTYsXG4gICAgICAgICAgbGF5b3V0LmNlbGxTaXplICogMC45NixcbiAgICAgICAgKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICAgIGlmIChpdGVtLnNuYXBQdWxzZSA+IDApIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5zYWdlO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSBpdGVtLnNuYXBQdWxzZTtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGl0ZW0ueCwgaXRlbS55LCBsYXlvdXQuY2VsbFNpemUgKiAoMC40NSArICgxIC0gaXRlbS5zbmFwUHVsc2UpICogMC4yNSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgICAgZHJhd1NoYXBlKGN0eCwgaXRlbS5raW5kLCBpdGVtLngsIGl0ZW0ueSwgbGF5b3V0LmNlbGxTaXplICogMC45MiwgaXRlbS5jb2xvciwgaXRlbS5yb3RhdGlvbiwgMSwgdGltZSwgdHJ1ZSk7XG4gICAgfVxuXG4gICAgLy8gU2FuZGJveCBQYWxldHRlIFRyYXlcbiAgICBkcmF3VHJheVBhbmVsKGN0eCwgbGF5b3V0LCAnU0FOREJPWCBQQUxFVFRFJywgc3RhdGUuc2FuZGJveFBhbGV0dGUubGVuZ3RoKTtcbiAgICBjb25zdCBpY29uU2l6ZSA9IE1hdGgubWluKGxheW91dC5jZWxsU2l6ZSAqIDAuNzgsIGxheW91dC5pc1BvcnRyYWl0ID8gNDAgOiA0OCk7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBzdGF0ZS5zYW5kYm94UGFsZXR0ZSkge1xuICAgICAgZHJhd1NoYXBlKGN0eCwgZW50cnkua2luZCwgZW50cnkueCwgZW50cnkueSwgaWNvblNpemUsIHN0YXRlLnNhbmRib3hDb2xvciwgMCwgMSwgdGltZSwgZmFsc2UpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLmlua011dGVkO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDlweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoZW50cnkubGFiZWwsIGVudHJ5LngsIGVudHJ5LnkgKyBpY29uU2l6ZSAqIDAuNjIpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cbn1cblxuZnVuY3Rpb24gZHJhd1RpdGxlQmFja2Ryb3AoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgLy8gU3VidGxlIFN3aXNzIGdyaWQgbGluZXMgYWNyb3NzIGZ1bGwgc2NyZWVuXG4gIGNvbnN0IHN0ZXAgPSA0ODtcbiAgY3R4LnNhdmUoKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5ncmlkTWlub3I7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBmb3IgKGxldCB4ID0gMDsgeCA8IHdpZHRoOyB4ICs9IHN0ZXApIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgMC41LCAwKTtcbiAgICBjdHgubGluZVRvKHggKyAwLjUsIGhlaWdodCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG4gIGZvciAobGV0IHkgPSAwOyB5IDwgaGVpZ2h0OyB5ICs9IHN0ZXApIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCB5ICsgMC41KTtcbiAgICBjdHgubGluZVRvKHdpZHRoLCB5ICsgMC41KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICAvLyBBbmltYXRlZCBTd2lzcyBnZW9tZXRyaWMgcG9zdGVyIGNvbXBvc2l0aW9ucyBhcm91bmQgdGhlIHBlcmltZXRlclxuICBjb25zdCBjeCA9IHdpZHRoICogMC4xNjtcbiAgY29uc3QgY3kgPSBoZWlnaHQgKiAwLjI2O1xuICBjb25zdCBzID0gTWF0aC5taW4od2lkdGgsIGhlaWdodCkgKiAwLjE0O1xuICBjb25zdCByb3RPZmZzZXQgPSBNYXRoLnNpbih0aW1lICogMC43KSAqIDY7XG4gIGRyYXdTaGFwZShjdHgsICdwYWNtYW4nLCBjeCwgY3kgLSBzICogMC42NSwgcywgUEFMRVRURS5pbmssIDkwICsgcm90T2Zmc2V0LCAwLjg4KTtcbiAgZHJhd1NoYXBlKGN0eCwgJ3BhY21hbicsIGN4IC0gcyAqIDAuNjUsIGN5ICsgcyAqIDAuNDUsIHMsIFBBTEVUVEUuaW5rLCAtMzAgLSByb3RPZmZzZXQsIDAuODgpO1xuICBkcmF3U2hhcGUoY3R4LCAncGFjbWFuJywgY3ggKyBzICogMC42NSwgY3kgKyBzICogMC40NSwgcywgUEFMRVRURS5pbmssIDIxMCArIHJvdE9mZnNldCwgMC44OCk7XG5cbiAgLy8gUmlnaHQgc2lkZSBhbmltYXRlZCBDb21tb24gRmF0ZSBjaGV2cm9uc1xuICBjb25zdCByeCA9IHdpZHRoICogMC44NDtcbiAgY29uc3QgcnkgPSBoZWlnaHQgKiAwLjcyO1xuICBmb3IgKGxldCBpID0gLTE7IGkgPD0gMTsgaSsrKSB7XG4gICAgZHJhd1NoYXBlKGN0eCwgJ2NoZXZyb24nLCByeCArIGkgKiAocyAqIDAuNDgpLCByeSwgcyAqIDAuNjgsIFBBTEVUVEUuc2FnZSwgMCwgMC44MiwgdGltZSwgdHJ1ZSk7XG4gIH1cblxuICAvLyBUb3AtcmlnaHQgQ29iYWx0ICYgUmVkIEJhdWhhdXMvU3dpc3MgY2lyY2xlc1xuICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aW1lICogMS40KSAqIDAuMDU7XG4gIGRyYXdTaGFwZShjdHgsICdjaXJjbGUnLCB3aWR0aCAqIDAuODYsIGhlaWdodCAqIDAuMiwgcyAqIDAuOSAqIHB1bHNlLCBQQUxFVFRFLmNvYmFsdCwgMCwgMC44NSk7XG4gIGRyYXdTaGFwZShjdHgsICdzcXVhcmUnLCB3aWR0aCAqIDAuMTQsIGhlaWdodCAqIDAuNzgsIHMgKiAwLjc1LCBQQUxFVFRFLnJlZCwgdGltZSAqIDgsIDAuODUpO1xuICBkcmF3U2hhcGUoY3R4LCAndHJpYW5nbGUnLCB3aWR0aCAqIDAuMjQsIGhlaWdodCAqIDAuODIsIHMgKiAwLjU1LCBQQUxFVFRFLm9jaHJlLCAwLCAwLjkpO1xuICBjdHgucmVzdG9yZSgpO1xufVxuXG5mdW5jdGlvbiBkcmF3RHJhZnRpbmdHcmlkKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBsYXlvdXQ6IFN0dWRpb0xheW91dCwgaW5zcGVjdG9yOiBib29sZWFuKTogdm9pZCB7XG4gIGNvbnN0IHsgZ3JpZFgsIGdyaWRZLCBncmlkVywgZ3JpZEgsIGNlbGxTaXplLCBjb2xzLCByb3dzIH0gPSBsYXlvdXQ7XG4gIGN0eC5zYXZlKCk7XG5cbiAgLy8gQ3Jpc3AgcGFwZXIgY2FudmFzIGZyYW1lXG4gIGN0eC5maWxsU3R5bGUgPSAnI0ZBRjhGNCc7XG4gIGN0eC5maWxsUmVjdChncmlkWCwgZ3JpZFksIGdyaWRXLCBncmlkSCk7XG5cbiAgLy8gTWlub3IgZ3JpZCBsaW5lc1xuICBjdHguc3Ryb2tlU3R5bGUgPSBpbnNwZWN0b3IgPyBQQUxFVFRFLmdyaWRNYWpvciA6IFBBTEVUVEUuZ3JpZE1pbm9yO1xuICBjdHgubGluZVdpZHRoID0gMTtcbiAgZm9yIChsZXQgYyA9IDA7IGMgPD0gY29sczsgYysrKSB7XG4gICAgY29uc3QgeCA9IGdyaWRYICsgYyAqIGNlbGxTaXplICsgMC41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIGdyaWRZKTtcbiAgICBjdHgubGluZVRvKHgsIGdyaWRZICsgZ3JpZEgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuICBmb3IgKGxldCByID0gMDsgciA8PSByb3dzOyByKyspIHtcbiAgICBjb25zdCB5ID0gZ3JpZFkgKyByICogY2VsbFNpemUgKyAwLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZ3JpZFgsIHkpO1xuICAgIGN0eC5saW5lVG8oZ3JpZFggKyBncmlkVywgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gSW5zcGVjdG9yIHN1Yi1ncmlkICYgZ29sZGVuLXJhdGlvIC8gY2VudGVyIGF4aXMgY3Jvc3NoYWlyc1xuICBpZiAoaW5zcGVjdG9yKSB7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjksIDUzLCA4NywgMC4yMiknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGdyaWRYICsgZ3JpZFcgLyAyLCBncmlkWSk7XG4gICAgY3R4LmxpbmVUbyhncmlkWCArIGdyaWRXIC8gMiwgZ3JpZFkgKyBncmlkSCk7XG4gICAgY3R4Lm1vdmVUbyhncmlkWCwgZ3JpZFkgKyBncmlkSCAvIDIpO1xuICAgIGN0eC5saW5lVG8oZ3JpZFggKyBncmlkVywgZ3JpZFkgKyBncmlkSCAvIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICB9XG5cbiAgLy8gSW50ZXJzZWN0aW9uIGRvdHNcbiAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuZ3JpZE1ham9yO1xuICBmb3IgKGxldCBjID0gMTsgYyA8IGNvbHM7IGMrKykge1xuICAgIGZvciAobGV0IHIgPSAxOyByIDwgcm93czsgcisrKSB7XG4gICAgICBjdHguZmlsbFJlY3QoZ3JpZFggKyBjICogY2VsbFNpemUgLSAxLCBncmlkWSArIHIgKiBjZWxsU2l6ZSAtIDEsIDIsIDIpO1xuICAgIH1cbiAgfVxuXG4gIC8vIE91dGVyIGFyY2hpdGVjdHVyYWwgYm9yZGVyXG4gIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICBjdHgubGluZVdpZHRoID0gMjtcbiAgY3R4LnN0cm9rZVJlY3QoZ3JpZFgsIGdyaWRZLCBncmlkVywgZ3JpZEgpO1xuXG4gIC8vIENvb3JkaW5hdGUgbGFiZWxzIChBLi5ILCAxLi42KVxuICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5pbmtNdXRlZDtcbiAgY3R4LmZvbnQgPSAnNzAwIDEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgZm9yIChsZXQgYyA9IDA7IGMgPD0gY29sczsgYysrKSB7XG4gICAgaWYgKGMgPiAwICYmIGMgPCBjb2xzKSB7XG4gICAgICBjdHguZmlsbFRleHQoU3RyaW5nLmZyb21DaGFyQ29kZSg2NCArIGMpLCBncmlkWCArIGMgKiBjZWxsU2l6ZSwgZ3JpZFkgLSA0KTtcbiAgICB9XG4gIH1cbiAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgZm9yIChsZXQgciA9IDA7IHIgPD0gcm93czsgcisrKSB7XG4gICAgaWYgKHIgPiAwICYmIHIgPCByb3dzKSB7XG4gICAgICBjdHguZmlsbFRleHQoU3RyaW5nKHIpLCBncmlkWCAtIDYsIGdyaWRZICsgciAqIGNlbGxTaXplKTtcbiAgICB9XG4gIH1cblxuICBjdHgucmVzdG9yZSgpO1xufVxuXG5mdW5jdGlvbiBkcmF3Rml4ZWRQcm9wcyhcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIGxheW91dDogU3R1ZGlvTGF5b3V0LFxuICBwcm9wczogRml4ZWRQcm9wW10sXG4gIHRpbWU6IG51bWJlcixcbik6IHZvaWQge1xuICBmb3IgKGNvbnN0IHByb3Agb2YgcHJvcHMpIHtcbiAgICBjb25zdCBwdCA9IGdyaWRUb1BpeGVsKGxheW91dCwgcHJvcC5jb2wsIHByb3Aucm93KTtcblxuICAgIGlmIChwcm9wLmtpbmQgPT09ICdwb3N0ZXJCZycpIHtcbiAgICAgIGNvbnN0IHcgPSAocHJvcC53aWR0aENlbGxzID8/IDQpICogbGF5b3V0LmNlbGxTaXplO1xuICAgICAgY29uc3QgaCA9IChwcm9wLmhlaWdodENlbGxzID8/IDQpICogbGF5b3V0LmNlbGxTaXplO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwcm9wLmNvbG9yO1xuICAgICAgY3R4LmZpbGxSZWN0KHB0LnggLSB3IC8gMiwgcHQueSAtIGggLyAyLCB3LCBoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zdHJva2VSZWN0KHB0LnggLSB3IC8gMiwgcHQueSAtIGggLyAyLCB3LCBoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSBlbHNlIGlmIChwcm9wLmtpbmQgPT09ICdmbG93R3VpZGUnKSB7XG4gICAgICBjb25zdCB3ID0gKHByb3Aud2lkdGhDZWxscyA/PyA2KSAqIGxheW91dC5jZWxsU2l6ZTtcbiAgICAgIGNvbnN0IGggPSAocHJvcC5oZWlnaHRDZWxscyA/PyAyKSAqIGxheW91dC5jZWxsU2l6ZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNDIsIDE1NywgMTQzLCAwLjA4KSc7XG4gICAgICBjdHguZmlsbFJlY3QocHQueCAtIHcgLyAyLCBwdC55IC0gaCAvIDIgLSBsYXlvdXQuY2VsbFNpemUgKiAwLjQ1LCB3LCBoICsgbGF5b3V0LmNlbGxTaXplICogMC45KTtcbiAgICAgIC8vIFN1YnRsZSBhbmltYXRlZCBzdHJlYW0gZGFzaGVkIGxpbmVzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg0MiwgMTU3LCAxNDMsIDAuMzUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzgsIDhdKTtcbiAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aW1lICogMjg7XG4gICAgICBmb3IgKGNvbnN0IGR5IG9mIFstbGF5b3V0LmNlbGxTaXplLCBsYXlvdXQuY2VsbFNpemVdKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhwdC54IC0gdyAvIDIgKyA4LCBwdC55ICsgZHkpO1xuICAgICAgICBjdHgubGluZVRvKHB0LnggKyB3IC8gMiAtIDgsIHB0LnkgKyBkeSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSBlbHNlIGlmIChwcm9wLmtpbmQgPT09ICdzdGF0aW9uTGFiZWwnKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgICAgY29uc3QgbGFiZWwgPSBwcm9wLmxhYmVsID8/ICcnO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWwpLndpZHRoO1xuICAgICAgY29uc3QgYncgPSB0dyArIDE0O1xuICAgICAgY29uc3QgYmggPSAyMjtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwcm9wLmNvbG9yO1xuICAgICAgY3R4LmZpbGxSZWN0KHB0LnggLSBidyAvIDIsIHB0LnkgLSBiaCAvIDIsIGJ3LCBiaCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5wYXBlcjtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcHQueCwgcHQueSArIDAuNSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSBpZiAocHJvcC5raW5kID09PSAnY29sdW1uUmFpbCcpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAvLyBIZWFkZXIgcGlsbCArIHZlcnRpY2FsIHJhaWxcbiAgICAgIGNvbnN0IHJhaWxIID0gbGF5b3V0LmNlbGxTaXplICogMy40O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcHJvcC5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMjU7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocHQueCwgcHQueSArIDEyKTtcbiAgICAgIGN0eC5saW5lVG8ocHQueCwgcHQueSArIHJhaWxIKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICAgIGNvbnN0IGxhYmVsID0gcHJvcC5sYWJlbCA/PyAnJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsKS53aWR0aDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwcm9wLmNvbG9yO1xuICAgICAgY3R4LmZpbGxSZWN0KHB0LnggLSB0dyAvIDIgLSA4LCBwdC55IC0gMTEsIHR3ICsgMTYsIDIyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwcm9wLmNvbG9yID09PSBQQUxFVFRFLm9jaHJlID8gUEFMRVRURS5pbmsgOiBQQUxFVFRFLnBhcGVyO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBwdC54LCBwdC55ICsgMC41KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSBlbHNlIGlmIChwcm9wLmtpbmQgPT09ICdyZWdNYXJrJykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuZ3JpZE1ham9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjb25zdCBzID0gbGF5b3V0LmNlbGxTaXplICogMC4zO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwdC54IC0gcywgcHQueSk7XG4gICAgICBjdHgubGluZVRvKHB0LnggKyBzLCBwdC55KTtcbiAgICAgIGN0eC5tb3ZlVG8ocHQueCwgcHQueSAtIHMpO1xuICAgICAgY3R4LmxpbmVUbyhwdC54LCBwdC55ICsgcyk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBSZWd1bGFyIGZpeGVkIGdlb21ldHJpYyBzaGFwZVxuICAgICAgZHJhd1NoYXBlKFxuICAgICAgICBjdHgsXG4gICAgICAgIHByb3Aua2luZCxcbiAgICAgICAgcHQueCxcbiAgICAgICAgcHQueSxcbiAgICAgICAgbGF5b3V0LmNlbGxTaXplICogKHByb3Auc2NhbGUgPz8gMC45NCksXG4gICAgICAgIHByb3AuY29sb3IsXG4gICAgICAgIHByb3Aucm90YXRpb24gPz8gMCxcbiAgICAgICAgMSxcbiAgICAgICAgdGltZSxcbiAgICAgICAgcHJvcC5raW5kID09PSAnY2hldnJvbicsXG4gICAgICApO1xuICAgIH1cbiAgfVxufVxuXG5mdW5jdGlvbiBkcmF3VGFyZ2V0U2xvdHMoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICBsYXlvdXQ6IFN0dWRpb0xheW91dCxcbiAgdGFyZ2V0czogVGFyZ2V0U2xvdFtdLFxuICBwaWVjZXM6IFJ1bnRpbWVQaWVjZVtdLFxuICBpbnNwZWN0b3I6IGJvb2xlYW4sXG4gIGhpbnRUYXJnZXRJZDogc3RyaW5nIHwgbnVsbCxcbiAgaGludFB1bHNlOiBudW1iZXIsXG4gIGhvdmVyR3JpZDogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfSB8IG51bGwsXG4gIHRpbWU6IG51bWJlcixcbik6IHZvaWQge1xuICBmb3IgKGNvbnN0IHRhcmdldCBvZiB0YXJnZXRzKSB7XG4gICAgY29uc3Qgb2NjdXBpZWQgPSBwaWVjZXMuc29tZSgocCkgPT4gcC5wbGFjZWRTbG90SWQgPT09IHRhcmdldC5pZCk7XG4gICAgaWYgKG9jY3VwaWVkKSBjb250aW51ZTtcblxuICAgIGNvbnN0IHB0ID0gZ3JpZFRvUGl4ZWwobGF5b3V0LCB0YXJnZXQuY29sLCB0YXJnZXQucm93KTtcbiAgICBjb25zdCBpc0hpbnQgPSBoaW50VGFyZ2V0SWQgPT09IHRhcmdldC5pZCAmJiBoaW50UHVsc2UgPiAwO1xuICAgIGNvbnN0IGlzSG92ZXIgPSBob3ZlckdyaWQgIT09IG51bGwgJiYgaG92ZXJHcmlkLmNvbCA9PT0gdGFyZ2V0LmNvbCAmJiBob3ZlckdyaWQucm93ID09PSB0YXJnZXQucm93O1xuICAgIGNvbnN0IHIgPSBsYXlvdXQuY2VsbFNpemUgKiAwLjM2O1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIFN1YnRsZSB0YXJnZXQgY3Jvc3NoYWlyIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hpbnQgPyBQQUxFVFRFLnJlZCA6IGlzSG92ZXIgPyBQQUxFVFRFLmNvYmFsdCA6IFBBTEVUVEUuZ3JpZE1ham9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBpc0hpbnQgPyAyLjUgOiBpc0hvdmVyID8gMiA6IDEuNTtcbiAgICBjdHguc2V0TGluZURhc2goaXNIaW50ID8gWzUsIDRdIDogWzMsIDNdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwdC54LCBwdC55LCBpc0hpbnQgPyByICogKDEuMDYgKyBNYXRoLnNpbih0aW1lICogNykgKiAwLjA4KSA6IHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIFNtYWxsIGNlbnRlciBjcm9zc2hhaXJcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hpbnQgPyBQQUxFVFRFLnJlZCA6IFBBTEVUVEUuaW5rTXV0ZWQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocHQueCAtIDUsIHB0LnkpO1xuICAgIGN0eC5saW5lVG8ocHQueCArIDUsIHB0LnkpO1xuICAgIGN0eC5tb3ZlVG8ocHQueCwgcHQueSAtIDUpO1xuICAgIGN0eC5saW5lVG8ocHQueCwgcHQueSArIDUpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEdob3N0IHByZXZpZXcgc2hhcGUgd2hlbiBIaW50IG9yIEluc3BlY3RvciBpcyBhY3RpdmVcbiAgICBpZiAoaXNIaW50IHx8IGluc3BlY3Rvcikge1xuICAgICAgY29uc3QgZ2hvc3RBbHBoYSA9IGlzSGludCA/IDAuMjggKyBNYXRoLnNpbih0aW1lICogNikgKiAwLjEyIDogMC4xNDtcbiAgICAgIGRyYXdTaGFwZShcbiAgICAgICAgY3R4LFxuICAgICAgICB0YXJnZXQuZ2hvc3RLaW5kLFxuICAgICAgICBwdC54LFxuICAgICAgICBwdC55LFxuICAgICAgICBsYXlvdXQuY2VsbFNpemUgKiAwLjkyLFxuICAgICAgICBpc0hpbnQgPyBQQUxFVFRFLnJlZCA6IFBBTEVUVEUuY29iYWx0LFxuICAgICAgICB0YXJnZXQuZ2hvc3RSb3RhdGlvbiA/PyAwLFxuICAgICAgICBnaG9zdEFscGhhLFxuICAgICAgICB0aW1lLFxuICAgICAgICBmYWxzZSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuXG5mdW5jdGlvbiBkcmF3U29sdmVSZXZlYWwoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICBsYXlvdXQ6IFN0dWRpb0xheW91dCxcbiAgbGV2ZWw6IExldmVsRGVmLFxuICBzb2x2ZUFuaW06IG51bWJlcixcbiAgdGltZTogbnVtYmVyLFxuKTogdm9pZCB7XG4gIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIE1hdGgubWluKDEsIHNvbHZlQW5pbSksIDMpO1xuICBjdHguc2F2ZSgpO1xuXG4gIGlmIChsZXZlbC5yZXZlYWxUeXBlID09PSAna2FuaXpzYS10cmlhbmdsZScpIHtcbiAgICBjb25zdCBwMSA9IGdyaWRUb1BpeGVsKGxheW91dCwgNCwgMSk7XG4gICAgY29uc3QgcDIgPSBncmlkVG9QaXhlbChsYXlvdXQsIDIsIDQpO1xuICAgIGNvbnN0IHAzID0gZ3JpZFRvUGl4ZWwobGF5b3V0LCA2LCA0KTtcblxuICAgIC8vIFN1YnRsZSBwYXBlci13aGl0ZSBpbXBsaWVkIHRyaWFuZ2xlIGdsb3cgKyBjcmlzcCBkYXNoZWQgb3V0bGluZVxuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDI1NSwgMjU1LCAkezAuODUgKiBlYXNlfSlgO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHAxLngsIHAxLnkpO1xuICAgIGN0eC5saW5lVG8ocDIueCwgcDIueSk7XG4gICAgY3R4LmxpbmVUbyhwMy54LCBwMy55KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDQyLCAxNTcsIDE0MywgJHswLjg1ICogZWFzZX0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aW1lICogMTg7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9IGVsc2UgaWYgKGxldmVsLnJldmVhbFR5cGUgPT09ICdwcm94aW1pdHktY2x1c3RlcnMnKSB7XG4gICAgY29uc3Qgd0xlZnQgPSBncmlkVG9QaXhlbChsYXlvdXQsIDEsIDMpO1xuICAgIGNvbnN0IHdSaWdodCA9IGdyaWRUb1BpeGVsKGxheW91dCwgMywgMyk7XG4gICAgY29uc3QgZUxlZnQgPSBncmlkVG9QaXhlbChsYXlvdXQsIDUsIDMpO1xuICAgIGNvbnN0IGVSaWdodCA9IGdyaWRUb1BpeGVsKGxheW91dCwgNywgMyk7XG4gICAgY29uc3QgcGFkID0gbGF5b3V0LmNlbGxTaXplICogMC41NjtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuY29iYWx0O1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODUgKiBlYXNlO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnN0cm9rZVJlY3Qod0xlZnQueCAtIHBhZCwgd0xlZnQueSAtIHBhZCwgd1JpZ2h0LnggLSB3TGVmdC54ICsgcGFkICogMiwgcGFkICogMik7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLnJlZDtcbiAgICBjdHguc3Ryb2tlUmVjdChlTGVmdC54IC0gcGFkLCBlTGVmdC55IC0gcGFkLCBlUmlnaHQueCAtIGVMZWZ0LnggKyBwYWQgKiAyLCBwYWQgKiAyKTtcbiAgfSBlbHNlIGlmIChsZXZlbC5yZXZlYWxUeXBlID09PSAnc2ltaWxhcml0eS1jb2x1bW5zJykge1xuICAgIGNvbnN0IGNvbHMgPSBbXG4gICAgICB7IGNvbDogMiwgY29sb3I6IFBBTEVUVEUuY29iYWx0IH0sXG4gICAgICB7IGNvbDogNCwgY29sb3I6IFBBTEVUVEUucmVkIH0sXG4gICAgICB7IGNvbDogNiwgY29sb3I6IFBBTEVUVEUub2NocmUgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgYyBvZiBjb2xzKSB7XG4gICAgICBjb25zdCB0b3AgPSBncmlkVG9QaXhlbChsYXlvdXQsIGMuY29sLCAyKTtcbiAgICAgIGNvbnN0IGJvdCA9IGdyaWRUb1BpeGVsKGxheW91dCwgYy5jb2wsIDQpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGMuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjEyICogZWFzZTtcbiAgICAgIGN0eC5maWxsUmVjdChcbiAgICAgICAgdG9wLnggLSBsYXlvdXQuY2VsbFNpemUgKiAwLjUyLFxuICAgICAgICB0b3AueSAtIGxheW91dC5jZWxsU2l6ZSAqIDAuNTIsXG4gICAgICAgIGxheW91dC5jZWxsU2l6ZSAqIDEuMDQsXG4gICAgICAgIGJvdC55IC0gdG9wLnkgKyBsYXlvdXQuY2VsbFNpemUgKiAxLjA0LFxuICAgICAgKTtcbiAgICB9XG4gIH0gZWxzZSBpZiAobGV2ZWwucmV2ZWFsVHlwZSA9PT0gJ2NvbnRpbnVpdHktcHVsc2UnKSB7XG4gICAgLy8gR2xvd2luZyBjb21tdXRlciBkb3QgdHJhdmVsaW5nIHNtb290aGx5IGFsb25nIHRoZSBjb250aW51b3VzIHBhdGhcbiAgICBjb25zdCB3YXlwb2ludHMgPSBbXG4gICAgICBncmlkVG9QaXhlbChsYXlvdXQsIDEuNSwgMiksXG4gICAgICBncmlkVG9QaXhlbChsYXlvdXQsIDMsIDIpLFxuICAgICAgZ3JpZFRvUGl4ZWwobGF5b3V0LCAzLCA0KSxcbiAgICAgIGdyaWRUb1BpeGVsKGxheW91dCwgNi41LCA0KSxcbiAgICBdO1xuICAgIGNvbnN0IGN5Y2xlID0gKHRpbWUgKiAwLjQ1KSAlIDE7XG4gICAgY29uc3QgdG90YWxTZWdzID0gd2F5cG9pbnRzLmxlbmd0aCAtIDE7XG4gICAgY29uc3Qgc2VnUG9zID0gY3ljbGUgKiB0b3RhbFNlZ3M7XG4gICAgY29uc3QgaWR4ID0gTWF0aC5taW4odG90YWxTZWdzIC0gMSwgTWF0aC5mbG9vcihzZWdQb3MpKTtcbiAgICBjb25zdCBsb2NhbFQgPSBzZWdQb3MgLSBpZHg7XG4gICAgY29uc3QgcHggPSB3YXlwb2ludHNbaWR4XS54ICsgKHdheXBvaW50c1tpZHggKyAxXS54IC0gd2F5cG9pbnRzW2lkeF0ueCkgKiBsb2NhbFQ7XG4gICAgY29uc3QgcHkgPSB3YXlwb2ludHNbaWR4XS55ICsgKHdheXBvaW50c1tpZHggKyAxXS55IC0gd2F5cG9pbnRzW2lkeF0ueSkgKiBsb2NhbFQ7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5yZWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocHgsIHB5LCBNYXRoLm1heCg3LCBsYXlvdXQuY2VsbFNpemUgKiAwLjE2KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5wYXBlcjtcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfSBlbHNlIGlmIChsZXZlbC5yZXZlYWxUeXBlID09PSAnZmlndXJlLWdyb3VuZC1wb3AnKSB7XG4gICAgY29uc3QgY2VudGVyID0gZ3JpZFRvUGl4ZWwobGF5b3V0LCA0LCAzKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLnJlZDtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAoMC40ICsgTWF0aC5zaW4odGltZSAqIDQpICogMC4yNSkgKiBlYXNlO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGNlbnRlci54LCBjZW50ZXIueSwgbGF5b3V0LmNlbGxTaXplICogMC43OCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfSBlbHNlIGlmIChsZXZlbC5yZXZlYWxUeXBlID09PSAnY29tbW9uLWZhdGUtc3RyZWFtJykge1xuICAgIGNvbnN0IHN0YXJ0ID0gZ3JpZFRvUGl4ZWwobGF5b3V0LCAxLjQsIDMpO1xuICAgIGNvbnN0IGVuZCA9IGdyaWRUb1BpeGVsKGxheW91dCwgNi42LCAzKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLnNhZ2U7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC43NSAqIGVhc2U7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNldExpbmVEYXNoKFsxMCwgNl0pO1xuICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aW1lICogNTU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oc3RhcnQueCwgc3RhcnQueSk7XG4gICAgY3R4LmxpbmVUbyhlbmQueCwgZW5kLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIGN0eC5yZXN0b3JlKCk7XG59XG5cbmZ1bmN0aW9uIGRyYXdUcmF5UGFuZWwoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICBsYXlvdXQ6IFN0dWRpb0xheW91dCxcbiAgdGl0bGU6IHN0cmluZyxcbiAgcmVtYWluaW5nQ291bnQ6IG51bWJlcixcbik6IHZvaWQge1xuICBjb25zdCB7IHRyYXlYLCB0cmF5WSwgdHJheVcsIHRyYXlIIH0gPSBsYXlvdXQ7XG4gIGN0eC5zYXZlKCk7XG4gIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLnBhcGVyQWx0O1xuICBjdHguZmlsbFJlY3QodHJheVgsIHRyYXlZLCB0cmF5VywgdHJheUgpO1xuXG4gIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuaW5rO1xuICBjdHgubGluZVdpZHRoID0gMjtcbiAgY3R4LnN0cm9rZVJlY3QodHJheVgsIHRyYXlZLCB0cmF5VywgdHJheUgpO1xuXG4gIC8vIEhlYWRlciBzdHJpcFxuICBjb25zdCBoZWFkZXJIID0gMjQ7XG4gIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLmluaztcbiAgY3R4LmZpbGxSZWN0KHRyYXlYLCB0cmF5WSwgdHJheVcsIGhlYWRlckgpO1xuXG4gIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLnBhcGVyO1xuICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgY3R4LmZpbGxUZXh0KHRpdGxlLCB0cmF5WCArIDEwLCB0cmF5WSArIGhlYWRlckggLyAyICsgMC41KTtcblxuICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUub2NocmU7XG4gIGN0eC5maWxsVGV4dChgJHtyZW1haW5pbmdDb3VudH1gLCB0cmF5WCArIHRyYXlXIC0gMTAsIHRyYXlZICsgaGVhZGVySCAvIDIgKyAwLjUpO1xuXG4gIGN0eC5yZXN0b3JlKCk7XG59XG5cbmZ1bmN0aW9uIGRyYXdSdW50aW1lUGllY2UoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICBsYXlvdXQ6IFN0dWRpb0xheW91dCxcbiAgcGllY2U6IFJ1bnRpbWVQaWVjZSxcbiAgaXNEcmFnZ2luZzogYm9vbGVhbixcbiAgaXNTZWxlY3RlZDogYm9vbGVhbixcbiAgdGltZTogbnVtYmVyLFxuICBhbmltYXRlQ29tbW9uRmF0ZTogYm9vbGVhbixcbik6IHZvaWQge1xuICBjb25zdCBpblRyYXkgPSBwaWVjZS5wbGFjZWRTbG90SWQgPT09IG51bGwgJiYgIWlzRHJhZ2dpbmcgJiYgIXBpZWNlLmFuaW1hdGluZztcbiAgY29uc3Qgc2l6ZSA9IGluVHJheVxuICAgID8gTWF0aC5taW4obGF5b3V0LmNlbGxTaXplICogMC44MiwgbGF5b3V0LmlzUG9ydHJhaXQgPyA0NiA6IDU2KVxuICAgIDogbGF5b3V0LmNlbGxTaXplICogMC45NDtcblxuICBjdHguc2F2ZSgpO1xuXG4gIC8vIFNvZnQgcmVkIGVycm9yIGdsb3cgd2hlbiBtaXNtYXRjaGVkIGFuZCBkcmlmdGluZyBiYWNrXG4gIGlmIChwaWVjZS5lcnJvckdsb3cgPiAwKSB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5yZWQ7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5taW4oMC40NSwgcGllY2UuZXJyb3JHbG93ICogMC43KTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwaWVjZS54LCBwaWVjZS55LCBzaXplICogMC42MiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8vIFNhZ2UgbG9jayBjb25maXJtYXRpb24gcmluZyBvbiB2YWxpZCBzbmFwXG4gIGlmIChwaWVjZS5zbmFwUHVsc2UgPiAwKSB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBQQUxFVFRFLnNhZ2U7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gcGllY2Uuc25hcFB1bHNlO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHBpZWNlLngsIHBpZWNlLnksIHNpemUgKiAoMC40OCArICgxIC0gcGllY2Uuc25hcFB1bHNlKSAqIDAuMzUpLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICAvLyBTZWxlY3Rpb24gcmluZyAoZm9yIHRhcC10by1zZWxlY3QgKyB0YXAtdG8tcGxhY2UgYWNjZXNzaWJpbGl0eSlcbiAgaWYgKGlzU2VsZWN0ZWQgJiYgIWlzRHJhZ2dpbmcgJiYgIXBpZWNlLnBsYWNlZFNsb3RJZCkge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5yZWQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCAzXSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocGllY2UueCwgcGllY2UueSwgc2l6ZSAqIDAuNTgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8vIERyYWdnaW5nIGRyb3Agc2hhZG93XG4gIGlmIChpc0RyYWdnaW5nKSB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyNiwgMjYsIDI2LCAwLjI4KSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICBjdHguc2hhZG93T2Zmc2V0WCA9IDQ7XG4gICAgY3R4LnNoYWRvd09mZnNldFkgPSA4O1xuICAgIGRyYXdTaGFwZShcbiAgICAgIGN0eCxcbiAgICAgIHBpZWNlLmRlZi5raW5kLFxuICAgICAgcGllY2UueCxcbiAgICAgIHBpZWNlLnkgLSAzLFxuICAgICAgc2l6ZSAqIDEuMDYsXG4gICAgICBwaWVjZS5kZWYuY29sb3IsXG4gICAgICBwaWVjZS5yb3RhdGlvbixcbiAgICAgIDEsXG4gICAgICB0aW1lLFxuICAgICAgZmFsc2UsXG4gICAgKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9IGVsc2Uge1xuICAgIGRyYXdTaGFwZShcbiAgICAgIGN0eCxcbiAgICAgIHBpZWNlLmRlZi5raW5kLFxuICAgICAgcGllY2UueCxcbiAgICAgIHBpZWNlLnksXG4gICAgICBzaXplLFxuICAgICAgcGllY2UuZXJyb3JHbG93ID4gMC4xNSA/IFBBTEVUVEUucmVkIDogcGllY2UuZGVmLmNvbG9yLFxuICAgICAgcGllY2Uucm90YXRpb24sXG4gICAgICAxLFxuICAgICAgdGltZSxcbiAgICAgIGFuaW1hdGVDb21tb25GYXRlICYmIHBpZWNlLnBsYWNlZFNsb3RJZCAhPT0gbnVsbCxcbiAgICApO1xuICB9XG5cbiAgY3R4LnJlc3RvcmUoKTtcbn1cblxuZnVuY3Rpb24gZHJhd1NhbmRib3hHdWlkZXMoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICBsYXlvdXQ6IFN0dWRpb0xheW91dCxcbiAgaXRlbXM6IFNhbmRib3hJdGVtW10sXG4pOiB2b2lkIHtcbiAgY3R4LnNhdmUoKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjMwLCA1NywgNzAsIDAuMzIpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGl0ZW1zLmxlbmd0aDsgaSsrKSB7XG4gICAgZm9yIChsZXQgaiA9IGkgKyAxOyBqIDwgaXRlbXMubGVuZ3RoOyBqKyspIHtcbiAgICAgIGNvbnN0IGEgPSBpdGVtc1tpXTtcbiAgICAgIGNvbnN0IGIgPSBpdGVtc1tqXTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGEuY29sIC0gYi5jb2wsIGEucm93IC0gYi5yb3cpO1xuICAgICAgaWYgKGRpc3QgPD0gMS41KSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhhLngsIGEueSk7XG4gICAgICAgIGN0eC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIGN0eC5yZXN0b3JlKCk7XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTEVWRUxTLCBQQUxFVFRFLCBTQU5EQk9YX1BSRVNFVFMgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQge1xuICBjb21wdXRlTGF5b3V0LFxuICBncmlkVG9QaXhlbCxcbiAgcGl4ZWxUb0dyaWQsXG4gIHJlbmRlclN0dWRpbyxcbiAgdHlwZSBTdHVkaW9MYXlvdXQsXG59IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBHYW1lSGFuZGxlLFxuICBHYW1lU2NyZWVuLFxuICBHZXN0YWx0TGF3SWQsXG4gIFJ1bnRpbWVQaWVjZSxcbiAgU2FuZGJveEl0ZW0sXG4gIFNhdmVEYXRhLFxuICBTaGFwZUtpbmQsXG4gIFN0dWRpb01vZGUsXG4gIFRhcmdldFNsb3QsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBzZWVuQnJpZWZzOiBbXSxcbiAgY3VycmVudExldmVsSW5kZXg6IDAsXG4gIGluc3BlY3RvckVuYWJsZWQ6IGZhbHNlLFxuICBtdXRlZDogZmFsc2UsXG59O1xuXG5jb25zdCBTQU5EQk9YX1BBTEVUVEVfS0lORFM6IHsga2luZDogU2hhcGVLaW5kOyBsYWJlbDogc3RyaW5nIH1bXSA9IFtcbiAgeyBraW5kOiAncGFjbWFuJywgbGFiZWw6ICdOT1RDSCcgfSxcbiAgeyBraW5kOiAnY2lyY2xlJywgbGFiZWw6ICdET1QnIH0sXG4gIHsga2luZDogJ3NxdWFyZScsIGxhYmVsOiAnQkxPQ0snIH0sXG4gIHsga2luZDogJ3RyaWFuZ2xlJywgbGFiZWw6ICdUUkknIH0sXG4gIHsga2luZDogJ2FyYycsIGxhYmVsOiAnQVJDJyB9LFxuICB7IGtpbmQ6ICdiYXInLCBsYWJlbDogJ0JBUicgfSxcbiAgeyBraW5kOiAnY2hldnJvbicsIGxhYmVsOiAnRkxPVycgfSxcbl07XG5cbmNvbnN0IFNBTkRCT1hfQ09MT1JTID0gW1xuICBQQUxFVFRFLmluayxcbiAgUEFMRVRURS5yZWQsXG4gIFBBTEVUVEUuY29iYWx0LFxuICBQQUxFVFRFLm9jaHJlLFxuICBQQUxFVFRFLnNhZ2UsXG5dO1xuXG5leHBvcnQgY2xhc3MgR2VzdGFsdFN0dWRpbyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGF1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhdWRpb0xvYWRlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgbGF5b3V0OiBTdHVkaW9MYXlvdXQ7XG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBTdHVkaW9Nb2RlID0gJ2NhbXBhaWduJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcblxuICBwcml2YXRlIHBpZWNlczogUnVudGltZVBpZWNlW10gPSBbXTtcbiAgcHJpdmF0ZSBzb2x2ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzb2x2ZUFuaW0gPSAwO1xuICBwcml2YXRlIHNvbHZlTW9kYWxTY2hlZHVsZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzb2x2ZU1vZGFsVGltZXIgPSAwO1xuXG4gIC8vIEludGVyYWN0aW9uIHN0YXRlXG4gIHByaXZhdGUgZHJhZ2dpbmdQaWVjZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFBpZWNlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdPZmZzZXRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnT2Zmc2V0WSA9IDA7XG4gIHByaXZhdGUgcG9pbnRlclggPSAwO1xuICBwcml2YXRlIHBvaW50ZXJZID0gMDtcbiAgcHJpdmF0ZSBob3ZlckdyaWQ6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICAvLyBIaW50ICYgc3RhbGwgZGV0ZWN0aW9uXG4gIHByaXZhdGUgaW5zcGVjdG9yRW5hYmxlZCA9IGZhbHNlO1xuICBwcml2YXRlIHN0YWxsVGltZXIgPSAwO1xuICBwcml2YXRlIGhpbnRUYXJnZXRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGludFB1bHNlID0gMDtcblxuICAvLyBTYW5kYm94IHN0YXRlXG4gIHByaXZhdGUgc2FuZGJveEl0ZW1zOiBTYW5kYm94SXRlbVtdID0gW107XG4gIHByaXZhdGUgc2FuZGJveFBhbGV0dGU6IHsga2luZDogU2hhcGVLaW5kOyB4OiBudW1iZXI7IHk6IG51bWJlcjsgbGFiZWw6IHN0cmluZyB9W10gPSBbXTtcbiAgcHJpdmF0ZSBzYW5kYm94Q29sb3I6IHN0cmluZyA9IFBBTEVUVEUuaW5rO1xuICBwcml2YXRlIHNlbGVjdGVkU2FuZGJveElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnZ2luZ1NhbmRib3hJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2FuZGJveFByZXNldElkeCA9IDA7XG4gIHByaXZhdGUgc2FuZGJveE5leHRJZCA9IDE7XG5cbiAgLy8gU2ltdWxhdGlvbiBsb29wXG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RUcyA9IDA7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRE9NIGVsZW1lbnRzXG4gIHByaXZhdGUgZWxIdWROdW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLW51bScpITtcbiAgcHJpdmF0ZSBlbEh1ZExhdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbGF3JykhO1xuICBwcml2YXRlIGVsSHVkQnJpZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLWJyaWVmJykhO1xuICBwcml2YXRlIGVsSHVkUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzJykhO1xuICBwcml2YXRlIGVsVHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIGVsVHV0b3JpYWxTdGVwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLXN0ZXAtdGFnJykhO1xuICBwcml2YXRlIGVsVHV0b3JpYWxDb3B5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWNvcHknKSE7XG4gIHByaXZhdGUgZWxTYW5kYm94QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhbmRib3gtYmFyJykhO1xuICBwcml2YXRlIGVsU2FuZGJveFN3YXRjaGVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhbmRib3gtc3dhdGNoZXMnKSE7XG4gIHByaXZhdGUgZWxTYW5kYm94SW5zcGVjdG9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhbmRib3gtaW5zcGVjdG9yLXJlYWRvdXQnKSE7XG5cbiAgcHJpdmF0ZSBlbFRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGVsQnJpZWZPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyaWVmLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxTb2x2ZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc29sdmUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBlbExldmVsc092ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGV2ZWxzLW92ZXJsYXknKSE7XG5cbiAgcHJpdmF0ZSBidG5JbnNwZWN0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWluc3BlY3RvcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5IaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oaW50JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQnJpZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJyaWVmJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yNCxcbiAgICAgIHNmeFZvbHVtZTogMC41NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZ2VzdGFsdF9zdHVkaW9fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcblxuICAgIHRoaXMubGF5b3V0ID0gY29tcHV0ZUxheW91dCh3aW5kb3cuaW5uZXJXaWR0aCwgd2luZG93LmlubmVySGVpZ2h0IC0gNTQsIDgsIDYsIGZhbHNlKTtcblxuICAgIHRoaXMuYmluZFVJKCk7XG4gICAgdGhpcy5iaW5kQ2FudmFzRXZlbnRzKCk7XG4gICAgdGhpcy5iaW5kS2V5Ym9hcmQoKTtcbiAgICB0aGlzLmluaXRTYW5kYm94U3dhdGNoZXMoKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMubG9hZExldmVsKDAsIGZhbHNlKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG5cbiAgICAvLyBIeWRyYXRlIHNhdmVkIHByb2dyZXNzIGFzeW5jaHJvbm91c2x5XG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICAvLyBTdGFydCBsb29wXG4gICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCdnZXN0YWx0X3NhdmVfdjEnLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgICBjb25zdCB2YWxpZElkcyA9IG5ldyBTZXQoTEVWRUxTLm1hcCgobCkgPT4gbC5pZCkpO1xuICAgICAgICBjb25zdCBjb21wbGV0ZWQgPSBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRMZXZlbHMpXG4gICAgICAgICAgPyByYXcuY29tcGxldGVkTGV2ZWxzLmZpbHRlcigoaWQpOiBpZCBpcyBHZXN0YWx0TGF3SWQgPT4gdmFsaWRJZHMuaGFzKGlkKSlcbiAgICAgICAgICA6IFtdO1xuICAgICAgICBjb25zdCBzZWVuID0gQXJyYXkuaXNBcnJheShyYXcuc2VlbkJyaWVmcylcbiAgICAgICAgICA/IHJhdy5zZWVuQnJpZWZzLmZpbHRlcigoaWQpOiBpZCBpcyBHZXN0YWx0TGF3SWQgPT4gdmFsaWRJZHMuaGFzKGlkKSlcbiAgICAgICAgICA6IFtdO1xuICAgICAgICBjb25zdCBsdmxJZHggPVxuICAgICAgICAgIHR5cGVvZiByYXcuY3VycmVudExldmVsSW5kZXggPT09ICdudW1iZXInICYmXG4gICAgICAgICAgTnVtYmVyLmlzRmluaXRlKHJhdy5jdXJyZW50TGV2ZWxJbmRleCkgJiZcbiAgICAgICAgICByYXcuY3VycmVudExldmVsSW5kZXggPj0gMCAmJlxuICAgICAgICAgIHJhdy5jdXJyZW50TGV2ZWxJbmRleCA8IExFVkVMUy5sZW5ndGhcbiAgICAgICAgICAgID8gcmF3LmN1cnJlbnRMZXZlbEluZGV4XG4gICAgICAgICAgICA6IDA7XG5cbiAgICAgICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICAgIGNvbXBsZXRlZExldmVsczogY29tcGxldGVkLFxuICAgICAgICAgIHNlZW5CcmllZnM6IHNlZW4sXG4gICAgICAgICAgY3VycmVudExldmVsSW5kZXg6IGx2bElkeCxcbiAgICAgICAgICBpbnNwZWN0b3JFbmFibGVkOiBCb29sZWFuKHJhdy5pbnNwZWN0b3JFbmFibGVkKSxcbiAgICAgICAgICBtdXRlZDogQm9vbGVhbihyYXcubXV0ZWQpLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmluc3BlY3RvckVuYWJsZWQgPSB0aGlzLnNhdmVEYXRhLmluc3BlY3RvckVuYWJsZWQ7XG4gICAgICAgIHRoaXMuYnRuSW5zcGVjdG9yLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuaW5zcGVjdG9yRW5hYmxlZCk7XG4gICAgICAgIGlmICh0aGlzLnNhdmVEYXRhLm11dGVkKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5zZXRNdXRlZCh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgYmFjayB0byBkZWZhdWx0IHNhdmUgY2xlYW5seVxuICAgIH1cblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgZ2VzdGFsdF9zYXZlX3YxOiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBjb21wbGV0ZWRMZXZlbHM6IFsuLi50aGlzLnNhdmVEYXRhLmNvbXBsZXRlZExldmVsc10sXG4gICAgICBzZWVuQnJpZWZzOiBbLi4udGhpcy5zYXZlRGF0YS5zZWVuQnJpZWZzXSxcbiAgICAgIGN1cnJlbnRMZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICBpbnNwZWN0b3JFbmFibGVkOiB0aGlzLmluc3BlY3RvckVuYWJsZWQsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlRGF0YSA9IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnZ2VzdGFsdF9zYXZlX3YxJywgdGhpcy5zYXZlRGF0YSk7XG4gIH1cblxuICBwcml2YXRlIGF1ZGlvTG9hZGluZyA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYXN5bmMgZW5zdXJlQXVkaW9VbmxvY2tlZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoIXRoaXMuYXVkaW9VbmxvY2tlZCkge1xuICAgICAgdGhpcy5hdWRpb1VubG9ja2VkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5hdWRpb0xvYWRlZCAmJiAhdGhpcy5hdWRpb0xvYWRpbmcpIHtcbiAgICAgIHRoaXMuYXVkaW9Mb2FkaW5nID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc3R1ZGlvLm1wMycsXG4gICAgICAgIHBpY2t1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcGlja3VwLndhdicsXG4gICAgICAgIHNuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXAud2F2JyxcbiAgICAgICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gICAgICAgIHNvbHZlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zb2x2ZS53YXYnLFxuICAgICAgICBoaW50OiAnYXNzZXRzL2F1ZGlvL3NmeF9oaW50LndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmF1ZGlvTG9hZGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW9Mb2FkaW5nID0gZmFsc2U7XG4gICAgICBpZiAoIXRoaXMuYXVkaW8uaXNNdXRlZCgpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjIsIGZhZGVNczogNzAwIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheVNmeChrZXk6ICdwaWNrdXAnIHwgJ3NuYXAnIHwgJ2Vycm9yJyB8ICdzb2x2ZScgfCAnaGludCcgfCAnY2xpY2snKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmF1ZGlvVW5sb2NrZWQgfHwgIXRoaXMuYXVkaW9Mb2FkZWQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIC8vIERldmljZS1hd2FyZSBjb250cm9sIGhpbnQgb24gVGl0bGUgc2NyZWVuXG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgY29udHJvbHNDb3B5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWNvcHknKTtcbiAgICBpZiAoY29udHJvbHNDb3B5ICYmIGlzQ29hcnNlKSB7XG4gICAgICBjb250cm9sc0NvcHkudGV4dENvbnRlbnQgPVxuICAgICAgICAnRHJhZyBzaGFwZXMgZnJvbSB0aGUgdHJheSBvbnRvIHRoZSBhbGlnbm1lbnQgZ3JpZCwgb3IgdGFwIGEgc2hhcGUgYW5kIHRhcCBhIGdyaWQgY3Jvc3NoYWlyLiBTbmFwIGV2ZXJ5IHBpZWNlIGludG8gcGxhY2UgdG8gdW5sb2NrIGNsYXJpdHkuJztcbiAgICB9XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRDYW1wYWlnbigwKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtc2FuZGJveCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5lbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5TYW5kYm94KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkJyaWVmLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdjYW1wYWlnbicpIHtcbiAgICAgICAgdGhpcy5zaG93QnJpZWZNb2RhbChMRVZFTFNbdGhpcy5sZXZlbEluZGV4XSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkhpbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICAgICAgdGhpcy50cmlnZ2VySGludCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5JbnNwZWN0b3IuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5pbnNwZWN0b3JFbmFibGVkID0gIXRoaXMuaW5zcGVjdG9yRW5hYmxlZDtcbiAgICAgIHRoaXMuYnRuSW5zcGVjdG9yLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuaW5zcGVjdG9yRW5hYmxlZCk7XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxldmVscycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5lbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5MZXZlbHNNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgICBpZiAoIXRoaXMuYXVkaW8uaXNNdXRlZCgpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjIsIGZhZGVNczogNDAwIH0pO1xuICAgICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB9XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJyaWVmLWdvJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWxCcmllZk92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zb2x2ZS1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWxTb2x2ZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgaWYgKHRoaXMubGV2ZWxJbmRleCArIDEgPCBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuc3RhcnRDYW1wYWlnbih0aGlzLmxldmVsSW5kZXggKyAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMub3BlblNhbmRib3goKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc29sdmUtcmVwbGF5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWxTb2x2ZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4LCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxldmVscy1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWxMZXZlbHNPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tb3Blbi1zYW5kYm94Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWxMZXZlbHNPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMub3BlblNhbmRib3goKTtcbiAgICB9KTtcblxuICAgIC8vIFNhbmRib3ggdG9vbGJhciBhY3Rpb25zXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zYi1yb3RhdGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJvdGF0ZVNlbGVjdGVkU2FuZGJveCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zYi1wcmVzZXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ3NuYXAnKTtcbiAgICAgIHRoaXMubG9hZE5leHRTYW5kYm94UHJlc2V0KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNiLWNsZWFyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5wbGF5U2Z4KCdlcnJvcicpO1xuICAgICAgdGhpcy5zYW5kYm94SXRlbXMgPSBbXTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTYW5kYm94SWQgPSBudWxsO1xuICAgICAgdGhpcy51cGRhdGVTYW5kYm94SW5zcGVjdG9yKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGluaXRTYW5kYm94U3dhdGNoZXMoKTogdm9pZCB7XG4gICAgdGhpcy5lbFNhbmRib3hTd2F0Y2hlcy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNvbG9yIG9mIFNBTkRCT1hfQ09MT1JTKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc3dhdGNoJyArIChjb2xvciA9PT0gdGhpcy5zYW5kYm94Q29sb3IgPyAnIHNlbGVjdGVkJyA6ICcnKTtcbiAgICAgIGJ0bi5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSBjb2xvcjtcbiAgICAgIGJ0bi50aXRsZSA9IGBTZWxlY3QgaW5rICR7Y29sb3J9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnNhbmRib3hDb2xvciA9IGNvbG9yO1xuICAgICAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIEFycmF5LmZyb20odGhpcy5lbFNhbmRib3hTd2F0Y2hlcy5jaGlsZHJlbikpIHtcbiAgICAgICAgICBjaGlsZC5jbGFzc0xpc3QucmVtb3ZlKCdzZWxlY3RlZCcpO1xuICAgICAgICB9XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgICAgICBpZiAodGhpcy5zZWxlY3RlZFNhbmRib3hJZCkge1xuICAgICAgICAgIGNvbnN0IGl0ZW0gPSB0aGlzLnNhbmRib3hJdGVtcy5maW5kKChpKSA9PiBpLmlkID09PSB0aGlzLnNlbGVjdGVkU2FuZGJveElkKTtcbiAgICAgICAgICBpZiAoaXRlbSkge1xuICAgICAgICAgICAgaXRlbS5jb2xvciA9IGNvbG9yO1xuICAgICAgICAgICAgdGhpcy51cGRhdGVTYW5kYm94SW5zcGVjdG9yKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxTYW5kYm94U3dhdGNoZXMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdPRkYnIDogJ1NGWCc7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFtdXRlZCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3Qga2V5ID0gZS5rZXkudG9Mb3dlckNhc2UoKTtcbiAgICAgIGlmIChrZXkgPT09ICdoJyAmJiB0aGlzLm1vZGUgPT09ICdjYW1wYWlnbicpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VySGludCgpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdnJykge1xuICAgICAgICB0aGlzLmluc3BlY3RvckVuYWJsZWQgPSAhdGhpcy5pbnNwZWN0b3JFbmFibGVkO1xuICAgICAgICB0aGlzLmJ0bkluc3BlY3Rvci5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLmluc3BlY3RvckVuYWJsZWQpO1xuICAgICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAncicgJiYgdGhpcy5tb2RlID09PSAnc2FuZGJveCcpIHtcbiAgICAgICAgdGhpcy5yb3RhdGVTZWxlY3RlZFNhbmRib3goKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnbScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2VzY2FwZScpIHtcbiAgICAgICAgaWYgKHRoaXMuZWxMZXZlbHNPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygndmlzaWJsZScpKSB7XG4gICAgICAgICAgdGhpcy5lbExldmVsc092ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuZWxCcmllZk92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCd2aXNpYmxlJykpIHtcbiAgICAgICAgICB0aGlzLmVsQnJpZWZPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLm9wZW5MZXZlbHNNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRDYW1wYWlnbihsZXZlbElkeCA9IDApOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLm1vZGUgPSAnY2FtcGFpZ24nO1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuZWxMZXZlbHNPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsU29sdmVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsU2FuZGJveEJhci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5idG5IaW50LnN0eWxlLmRpc3BsYXkgPSAnJztcbiAgICB0aGlzLmJ0bkJyaWVmLnN0eWxlLmRpc3BsYXkgPSAnJztcblxuICAgIGNvbnN0IHNhZmVJZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgbGV2ZWxJZHgpKTtcbiAgICBjb25zdCBzaG93SW50cm9DYXJkID0gc2FmZUlkeCA+IDAgJiYgIXRoaXMuc2F2ZURhdGEuc2VlbkJyaWVmcy5pbmNsdWRlcyhMRVZFTFNbc2FmZUlkeF0uaWQpO1xuICAgIHRoaXMubG9hZExldmVsKHNhZmVJZHgsIHNob3dJbnRyb0NhcmQpO1xuICB9XG5cbiAgcHVibGljIG9wZW5TYW5kYm94KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubW9kZSA9ICdzYW5kYm94JztcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsQnJpZWZPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsU29sdmVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsTGV2ZWxzT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsU2FuZGJveEJhci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5idG5IaW50LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5idG5CcmllZi5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuXG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICBpZiAodGhpcy5zYW5kYm94SXRlbXMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLmxvYWRTYW5kYm94UHJlc2V0KDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlcG9zaXRpb25TYW5kYm94SXRlbXMoKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZVNhbmRib3hJbnNwZWN0b3IoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZExldmVsKGluZGV4OiBudW1iZXIsIHNob3dCcmllZk1vZGFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gaW5kZXg7XG4gICAgY29uc3QgbGV2ZWwgPSBMRVZFTFNbaW5kZXhdO1xuICAgIHRoaXMuc29sdmVkID0gZmFsc2U7XG4gICAgdGhpcy5zb2x2ZUFuaW0gPSAwO1xuICAgIHRoaXMuc29sdmVNb2RhbFNjaGVkdWxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc29sdmVNb2RhbFRpbWVyID0gMDtcbiAgICB0aGlzLmRyYWdnaW5nUGllY2VJZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFBpZWNlSWQgPSBudWxsO1xuICAgIHRoaXMuc3RhbGxUaW1lciA9IDA7XG4gICAgdGhpcy5oaW50VGFyZ2V0SWQgPSBudWxsO1xuICAgIHRoaXMuaGludFB1bHNlID0gMDtcblxuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG5cbiAgICB0aGlzLnBpZWNlcyA9IGxldmVsLnBpZWNlcy5tYXAoKGRlZikgPT4gKHtcbiAgICAgIGRlZixcbiAgICAgIHg6IDAsXG4gICAgICB5OiAwLFxuICAgICAgdHJheVg6IDAsXG4gICAgICB0cmF5WTogMCxcbiAgICAgIHBsYWNlZFNsb3RJZDogbnVsbCxcbiAgICAgIGdyaWRDb2w6IG51bGwsXG4gICAgICBncmlkUm93OiBudWxsLFxuICAgICAgcm90YXRpb246IGRlZi5yb3RhdGlvbixcbiAgICAgIGFuaW1hdGluZzogZmFsc2UsXG4gICAgICBhbmltU3RhcnRYOiAwLFxuICAgICAgYW5pbVN0YXJ0WTogMCxcbiAgICAgIGFuaW1UYXJnZXRYOiAwLFxuICAgICAgYW5pbVRhcmdldFk6IDAsXG4gICAgICBhbmltUHJvZ3Jlc3M6IDEsXG4gICAgICBhbmltRHVyYXRpb246IDAuMjUsXG4gICAgICBlcnJvckdsb3c6IDAsXG4gICAgICBzbmFwUHVsc2U6IDAsXG4gICAgfSkpO1xuXG4gICAgdGhpcy5sYXlvdXRUcmF5UGllY2VzKHRydWUpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbEJhbm5lcigpO1xuXG4gICAgaWYgKHNob3dCcmllZk1vZGFsKSB7XG4gICAgICB0aGlzLnNob3dCcmllZk1vZGFsKGxldmVsKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnNhdmVEYXRhLnNlZW5CcmllZnMuaW5jbHVkZXMobGV2ZWwuaWQpKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLnNlZW5CcmllZnMucHVzaChsZXZlbC5pZCk7XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93QnJpZWZNb2RhbChsZXZlbDogKHR5cGVvZiBMRVZFTFMpW251bWJlcl0pOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYta2lja2VyJykhLnRleHRDb250ZW50ID0gYExhdyAwJHtsZXZlbC5pbmRleCArIDF9IFx1MDBCNyAke2xldmVsLmxhd05hbWV9YDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtaGVhZGluZycpIS50ZXh0Q29udGVudCA9IGxldmVsLmxhd05hbWU7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyaWVmLXBsYWluLWRlZicpIS50ZXh0Q29udGVudCA9IGxldmVsLnBsYWluRGVmaW5pdGlvbjtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtY2xpZW50LWxhYmVsJykhLnRleHRDb250ZW50ID0gYERlc2lnbiBCcmllZiBcdTAwQjcgJHtsZXZlbC5icmllZlRpdGxlfWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyaWVmLXRhc2stY29weScpIS50ZXh0Q29udGVudCA9IGxldmVsLmJyaWVmVGFzaztcbiAgICB0aGlzLmVsQnJpZWZPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1NvbHZlTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgbGV2ZWwgPSBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc29sdmUtaGVhZGluZycpIS50ZXh0Q29udGVudCA9IGAke2xldmVsLmxhd05hbWV9IE1hc3RlcmVkIWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvbHZlLXdoeScpIS50ZXh0Q29udGVudCA9IGxldmVsLnNvbHZlV2h5O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzb2x2ZS1yZWFsd29ybGQnKSEudGV4dENvbnRlbnQgPSBsZXZlbC5zb2x2ZVJlYWxXb3JsZDtcbiAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zb2x2ZS1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9IHRoaXMubGV2ZWxJbmRleCArIDEgPCBMRVZFTFMubGVuZ3RoID8gJ05leHQgQnJpZWYgXHUyMTkyJyA6ICdPcGVuIFNhbmRib3ggXHUyMTkyJztcbiAgICB0aGlzLmVsU29sdmVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkxldmVsc01vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGV2ZWwtZ3JpZCcpITtcbiAgICBncmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbHZsIG9mIExFVkVMUykge1xuICAgICAgY29uc3QgZG9uZSA9IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKGx2bC5pZCk7XG4gICAgICBjb25zdCBpc0N1cnJlbnQgPSB0aGlzLm1vZGUgPT09ICdjYW1wYWlnbicgJiYgdGhpcy5sZXZlbEluZGV4ID09PSBsdmwuaW5kZXg7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdsZXZlbC1jYXJkJyArIChkb25lID8gJyBkb25lJyA6ICcnKSArIChpc0N1cnJlbnQgPyAnIGN1cnJlbnQnIDogJycpO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJsZXZlbC1jYXJkLXRvcFwiPlxuICAgICAgICAgIDxzcGFuPjAke2x2bC5pbmRleCArIDF9IFx1MDBCNyAke2x2bC5jbGllbnRTdWJ0aXRsZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJsZXZlbC1jYXJkLXN0YXR1c1wiPiR7ZG9uZSA/ICdcdTI3MTMgRE9ORScgOiAnT1BFTid9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxldmVsLWNhcmQtbmFtZVwiPiR7bHZsLmxhd05hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJsZXZlbC1jYXJkLWJyaWVmXCI+JHtsdmwuYnJpZWZUaXRsZX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB2b2lkIHRoaXMuZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICAgICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc3RhcnRDYW1wYWlnbihsdmwuaW5kZXgpO1xuICAgICAgfSk7XG4gICAgICBncmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgICB0aGlzLmVsTGV2ZWxzT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlID09PSAnc2FuZGJveCcpIHtcbiAgICAgIHRoaXMuZWxIdWROdW0udGV4dENvbnRlbnQgPSAnRlJFRSc7XG4gICAgICB0aGlzLmVsSHVkTGF3LnRleHRDb250ZW50ID0gJ1NhbmRib3gnO1xuICAgICAgdGhpcy5lbEh1ZEJyaWVmLnRleHRDb250ZW50ID0gJ0RyYWcgc2hhcGVzIFx1MDBCNyBUYXAgdG8gc2VsZWN0IFx1MDBCNyBSIHRvIHJvdGF0ZSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGxldmVsID0gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF07XG4gICAgICB0aGlzLmVsSHVkTnVtLnRleHRDb250ZW50ID0gYDAke2xldmVsLmluZGV4ICsgMX0vMCR7TEVWRUxTLmxlbmd0aH1gO1xuICAgICAgdGhpcy5lbEh1ZExhdy50ZXh0Q29udGVudCA9IGxldmVsLmxhd05hbWU7XG4gICAgICB0aGlzLmVsSHVkQnJpZWYudGV4dENvbnRlbnQgPSBsZXZlbC5icmllZlRpdGxlO1xuICAgIH1cblxuICAgIHRoaXMuZWxIdWRQcm9ncmVzcy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGx2bCBvZiBMRVZFTFMpIHtcbiAgICAgIGNvbnN0IHBpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyhsdmwuaWQpO1xuICAgICAgY29uc3QgYWN0aXZlID0gdGhpcy5tb2RlID09PSAnY2FtcGFpZ24nICYmIHRoaXMubGV2ZWxJbmRleCA9PT0gbHZsLmluZGV4O1xuICAgICAgcGlwLmNsYXNzTmFtZSA9ICdwcm9nLXBpcCcgKyAoYWN0aXZlID8gJyBhY3RpdmUnIDogZG9uZSA/ICcgZG9uZScgOiAnJyk7XG4gICAgICBwaXAudGl0bGUgPSBgJHtsdmwubGF3TmFtZX0ke2RvbmUgPyAnIChNYXN0ZXJlZCknIDogJyd9YDtcbiAgICAgIHRoaXMuZWxIdWRQcm9ncmVzcy5hcHBlbmRDaGlsZChwaXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHV0b3JpYWxCYW5uZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgd2FzVmlzaWJsZSA9IHRoaXMuZWxUdXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuY29udGFpbnMoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGUgIT09ICdjYW1wYWlnbicgfHwgdGhpcy5zb2x2ZWQpIHtcbiAgICAgIHRoaXMuZWxUdXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICBpZiAod2FzVmlzaWJsZSkgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIGNvbnN0IHBsYWNlZENvdW50ID0gdGhpcy5waWVjZXMuZmlsdGVyKChwKSA9PiBwLnBsYWNlZFNsb3RJZCAhPT0gbnVsbCkubGVuZ3RoO1xuXG4gICAgaWYgKGxldmVsLnR1dG9yaWFsU3RlcHMgJiYgcGxhY2VkQ291bnQgPCBsZXZlbC50dXRvcmlhbFN0ZXBzLmxlbmd0aCkge1xuICAgICAgdGhpcy5lbFR1dG9yaWFsU3RlcC50ZXh0Q29udGVudCA9IGBTVEVQICR7cGxhY2VkQ291bnQgKyAxfS8ke2xldmVsLnR1dG9yaWFsU3RlcHMubGVuZ3RofWA7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxDb3B5LmlubmVySFRNTCA9IGxldmVsLnR1dG9yaWFsU3RlcHNbcGxhY2VkQ291bnRdO1xuICAgICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB9IGVsc2UgaWYgKHBsYWNlZENvdW50ID09PSAwKSB7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxTdGVwLnRleHRDb250ZW50ID0gYEJSSUVGIDAke2xldmVsLmluZGV4ICsgMX1gO1xuICAgICAgdGhpcy5lbFR1dG9yaWFsQ29weS5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke2xldmVsLmxhd05hbWV9Ojwvc3Ryb25nPiAke2xldmVsLmJyaWVmVGFza31gO1xuICAgICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc1Zpc2libGUgPSB0aGlzLmVsVHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmNvbnRhaW5zKCd2aXNpYmxlJyk7XG4gICAgaWYgKHdhc1Zpc2libGUgIT09IGlzVmlzaWJsZSkge1xuICAgICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJIaW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGUgIT09ICdjYW1wYWlnbicgfHwgdGhpcy5zb2x2ZWQpIHJldHVybjtcbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIGNvbnN0IG9wZW5UYXJnZXQgPSBsZXZlbC50YXJnZXRzLmZpbmQoXG4gICAgICAodCkgPT4gIXRoaXMucGllY2VzLnNvbWUoKHApID0+IHAucGxhY2VkU2xvdElkID09PSB0LmlkKSxcbiAgICApO1xuICAgIGlmICghb3BlblRhcmdldCkgcmV0dXJuO1xuICAgIHRoaXMuaGludFRhcmdldElkID0gb3BlblRhcmdldC5pZDtcbiAgICB0aGlzLmhpbnRQdWxzZSA9IDUuNTtcbiAgICB0aGlzLnN0YWxsVGltZXIgPSAwO1xuXG4gICAgLy8gQWxzbyBoaWdobGlnaHQgYSBtYXRjaGluZyB1bnBsYWNlZCBwaWVjZSBpbiB0aGUgdHJheVxuICAgIGNvbnN0IG1hdGNoaW5nUGllY2UgPSB0aGlzLnBpZWNlcy5maW5kKFxuICAgICAgKHApID0+IHAucGxhY2VkU2xvdElkID09PSBudWxsICYmIHAuZGVmLnRhZyA9PT0gb3BlblRhcmdldC5hY2NlcHRUYWcsXG4gICAgKTtcbiAgICBpZiAobWF0Y2hpbmdQaWVjZSkge1xuICAgICAgdGhpcy5zZWxlY3RlZFBpZWNlSWQgPSBtYXRjaGluZ1BpZWNlLmRlZi5pZDtcbiAgICB9XG4gICAgdGhpcy5wbGF5U2Z4KCdoaW50Jyk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCB3cmFwID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudDtcbiAgICBjb25zdCB3ID0gd3JhcCA/IHdyYXAuY2xpZW50V2lkdGggOiB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gd3JhcCA/IHdyYXAuY2xpZW50SGVpZ2h0IDogd2luZG93LmlubmVySGVpZ2h0IC0gNTQ7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodyAqIGRwcikpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IoaCAqIGRwcikpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG5cbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIHRoaXMubGF5b3V0ID0gY29tcHV0ZUxheW91dCh3LCBoLCBsZXZlbC5jb2xzLCBsZXZlbC5yb3dzLCB0aGlzLm1vZGUgPT09ICdzYW5kYm94Jyk7XG4gICAgdGhpcy5sYXlvdXRUcmF5UGllY2VzKGZhbHNlKTtcbiAgICB0aGlzLmxheW91dFNhbmRib3hQYWxldHRlKCk7XG4gICAgdGhpcy5yZXBvc2l0aW9uU2FuZGJveEl0ZW1zKCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBsYXlvdXRUcmF5UGllY2VzKHNuYXBJbW1lZGlhdGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB7IHRyYXlYLCB0cmF5WSwgdHJheVcsIHRyYXlILCBpc1BvcnRyYWl0IH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBoZWFkZXJIID0gMjQ7XG4gICAgY29uc3QgaW5uZXJZID0gdHJheVkgKyBoZWFkZXJIO1xuICAgIGNvbnN0IGlubmVySCA9IE1hdGgubWF4KDQwLCB0cmF5SCAtIGhlYWRlckgpO1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5waWVjZXMubGVuZ3RoO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5waWVjZXNbaV07XG4gICAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgICBjb25zdCBzdGVwWCA9IHRyYXlXIC8gTWF0aC5tYXgoMSwgY291bnQpO1xuICAgICAgICBwLnRyYXlYID0gdHJheVggKyBzdGVwWCAqIChpICsgMC41KTtcbiAgICAgICAgcC50cmF5WSA9IGlubmVyWSArIGlubmVySCAqIDAuNTI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBjb2xzID0gY291bnQgPiA0ID8gMiA6IDE7XG4gICAgICAgIGNvbnN0IHJvd3MgPSBNYXRoLmNlaWwoY291bnQgLyBjb2xzKTtcbiAgICAgICAgY29uc3QgYyA9IGkgJSBjb2xzO1xuICAgICAgICBjb25zdCByID0gTWF0aC5mbG9vcihpIC8gY29scyk7XG4gICAgICAgIHAudHJheVggPSB0cmF5WCArICh0cmF5VyAvIGNvbHMpICogKGMgKyAwLjUpO1xuICAgICAgICBwLnRyYXlZID0gaW5uZXJZICsgKGlubmVySCAvIHJvd3MpICogKHIgKyAwLjUpO1xuICAgICAgfVxuXG4gICAgICBpZiAocC5wbGFjZWRTbG90SWQpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0udGFyZ2V0cy5maW5kKCh0KSA9PiB0LmlkID09PSBwLnBsYWNlZFNsb3RJZCk7XG4gICAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgICBjb25zdCBwdCA9IGdyaWRUb1BpeGVsKHRoaXMubGF5b3V0LCB0YXJnZXQuY29sLCB0YXJnZXQucm93KTtcbiAgICAgICAgICBwLnggPSBwdC54O1xuICAgICAgICAgIHAueSA9IHB0Lnk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoc25hcEltbWVkaWF0ZSB8fCAoIXAuYW5pbWF0aW5nICYmIHAuZGVmLmlkICE9PSB0aGlzLmRyYWdnaW5nUGllY2VJZCkpIHtcbiAgICAgICAgcC54ID0gcC50cmF5WDtcbiAgICAgICAgcC55ID0gcC50cmF5WTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNhbmRib3hQYWxldHRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgdHJheVgsIHRyYXlZLCB0cmF5VywgdHJheUgsIGlzUG9ydHJhaXQgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGhlYWRlckggPSAyNDtcbiAgICBjb25zdCBpbm5lclkgPSB0cmF5WSArIGhlYWRlckg7XG4gICAgY29uc3QgaW5uZXJIID0gTWF0aC5tYXgoNDAsIHRyYXlIIC0gaGVhZGVySCk7XG4gICAgY29uc3QgY291bnQgPSBTQU5EQk9YX1BBTEVUVEVfS0lORFMubGVuZ3RoO1xuXG4gICAgdGhpcy5zYW5kYm94UGFsZXR0ZSA9IFNBTkRCT1hfUEFMRVRURV9LSU5EUy5tYXAoKGVudHJ5LCBpKSA9PiB7XG4gICAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgICBjb25zdCBzdGVwWCA9IHRyYXlXIC8gY291bnQ7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgLi4uZW50cnksXG4gICAgICAgICAgeDogdHJheVggKyBzdGVwWCAqIChpICsgMC41KSxcbiAgICAgICAgICB5OiBpbm5lclkgKyBpbm5lckggKiAwLjQ1LFxuICAgICAgICB9O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgY29scyA9IDI7XG4gICAgICAgIGNvbnN0IHJvd3MgPSBNYXRoLmNlaWwoY291bnQgLyBjb2xzKTtcbiAgICAgICAgY29uc3QgYyA9IGkgJSBjb2xzO1xuICAgICAgICBjb25zdCByID0gTWF0aC5mbG9vcihpIC8gY29scyk7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgLi4uZW50cnksXG4gICAgICAgICAgeDogdHJheVggKyAodHJheVcgLyBjb2xzKSAqIChjICsgMC41KSxcbiAgICAgICAgICB5OiBpbm5lclkgKyAoaW5uZXJIIC8gcm93cykgKiAociArIDAuNDYpLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXBvc2l0aW9uU2FuZGJveEl0ZW1zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiB0aGlzLnNhbmRib3hJdGVtcykge1xuICAgICAgaWYgKGl0ZW0uaWQgPT09IHRoaXMuZHJhZ2dpbmdTYW5kYm94SWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcHQgPSBncmlkVG9QaXhlbCh0aGlzLmxheW91dCwgaXRlbS5jb2wsIGl0ZW0ucm93KTtcbiAgICAgIGl0ZW0ueCA9IHB0Lng7XG4gICAgICBpdGVtLnkgPSBwdC55O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9hZFNhbmRib3hQcmVzZXQoaWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwcmVzZXQgPSBTQU5EQk9YX1BSRVNFVFNbaWR4ICUgU0FOREJPWF9QUkVTRVRTLmxlbmd0aF07XG4gICAgdGhpcy5zYW5kYm94SXRlbXMgPSBwcmVzZXQuaXRlbXMubWFwKChpdGVtKSA9PiB7XG4gICAgICBjb25zdCBwdCA9IGdyaWRUb1BpeGVsKHRoaXMubGF5b3V0LCBpdGVtLmNvbCwgaXRlbS5yb3cpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgLi4uaXRlbSxcbiAgICAgICAgaWQ6IGBzYl8ke3RoaXMuc2FuZGJveE5leHRJZCsrfWAsXG4gICAgICAgIHg6IHB0LngsXG4gICAgICAgIHk6IHB0LnksXG4gICAgICAgIHNuYXBQdWxzZTogMC43LFxuICAgICAgfTtcbiAgICB9KTtcbiAgICB0aGlzLnNlbGVjdGVkU2FuZGJveElkID0gbnVsbDtcbiAgICB0aGlzLnVwZGF0ZVNhbmRib3hJbnNwZWN0b3IoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE5leHRTYW5kYm94UHJlc2V0KCk6IHZvaWQge1xuICAgIHRoaXMuc2FuZGJveFByZXNldElkeCA9ICh0aGlzLnNhbmRib3hQcmVzZXRJZHggKyAxKSAlIFNBTkRCT1hfUFJFU0VUUy5sZW5ndGg7XG4gICAgdGhpcy5sb2FkU2FuZGJveFByZXNldCh0aGlzLnNhbmRib3hQcmVzZXRJZHgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3RhdGVTZWxlY3RlZFNhbmRib3goKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkU2FuZGJveElkKSByZXR1cm47XG4gICAgY29uc3QgaXRlbSA9IHRoaXMuc2FuZGJveEl0ZW1zLmZpbmQoKGkpID0+IGkuaWQgPT09IHRoaXMuc2VsZWN0ZWRTYW5kYm94SWQpO1xuICAgIGlmICghaXRlbSkgcmV0dXJuO1xuICAgIGl0ZW0ucm90YXRpb24gPSAoaXRlbS5yb3RhdGlvbiArIDQ1KSAlIDM2MDtcbiAgICBpdGVtLnNuYXBQdWxzZSA9IDAuNjtcbiAgICB0aGlzLnVwZGF0ZVNhbmRib3hJbnNwZWN0b3IoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2FuZGJveEluc3BlY3RvcigpOiB2b2lkIHtcbiAgICBjb25zdCBpdGVtcyA9IHRoaXMuc2FuZGJveEl0ZW1zO1xuICAgIGlmIChpdGVtcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuZWxTYW5kYm94SW5zcGVjdG9yLnRleHRDb250ZW50ID0gJ1RhcCBvciBkcmFnIGEgc2hhcGUgb250byB0aGUgZ3JpZCc7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGxhd3M6IHN0cmluZ1tdID0gW107XG5cbiAgICAvLyBDbG9zdXJlIGNoZWNrOiAzKyBub3RjaGVkIGNpcmNsZXNcbiAgICBjb25zdCBwYWNzID0gaXRlbXMuZmlsdGVyKChpKSA9PiBpLmtpbmQgPT09ICdwYWNtYW4nKTtcbiAgICBpZiAocGFjcy5sZW5ndGggPj0gMykgbGF3cy5wdXNoKCdDbG9zdXJlJyk7XG5cbiAgICAvLyBQcm94aW1pdHkgY2hlY2s6IGNsb3NlIG5laWdoYm9yIHBhaXJzXG4gICAgbGV0IGNsb3NlUGFpcnMgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaXRlbXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IGl0ZW1zLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGlmIChNYXRoLmh5cG90KGl0ZW1zW2ldLmNvbCAtIGl0ZW1zW2pdLmNvbCwgaXRlbXNbaV0ucm93IC0gaXRlbXNbal0ucm93KSA8PSAxLjUpIHtcbiAgICAgICAgICBjbG9zZVBhaXJzKys7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGNsb3NlUGFpcnMgPj0gMikgbGF3cy5wdXNoKCdQcm94aW1pdHknKTtcblxuICAgIC8vIFNpbWlsYXJpdHkgY2hlY2s6IDMrIGlkZW50aWNhbCBraW5kK2NvbG9yXG4gICAgY29uc3QgY291bnRzID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IGkgb2YgaXRlbXMpIHtcbiAgICAgIGNvbnN0IGsgPSBgJHtpLmtpbmR9OiR7aS5jb2xvcn1gO1xuICAgICAgY291bnRzLnNldChrLCAoY291bnRzLmdldChrKSA/PyAwKSArIDEpO1xuICAgIH1cbiAgICBpZiAoWy4uLmNvdW50cy52YWx1ZXMoKV0uc29tZSgoYykgPT4gYyA+PSAzKSkgbGF3cy5wdXNoKCdTaW1pbGFyaXR5Jyk7XG5cbiAgICAvLyBDb21tb24gRmF0ZSBjaGVjazogMysgY2hldnJvbnMgd2l0aCBzYW1lIHJvdGF0aW9uXG4gICAgY29uc3QgY2hldnMgPSBpdGVtcy5maWx0ZXIoKGkpID0+IGkua2luZCA9PT0gJ2NoZXZyb24nKTtcbiAgICBpZiAoY2hldnMubGVuZ3RoID49IDMpIGxhd3MucHVzaCgnQ29tbW9uIEZhdGUnKTtcblxuICAgIC8vIENvbnRpbnVpdHkgY2hlY2s6IGJhcnMvYXJjc1xuICAgIGlmIChpdGVtcy5maWx0ZXIoKGkpID0+IGkua2luZCA9PT0gJ2JhcicgfHwgaS5raW5kID09PSAnYXJjJykubGVuZ3RoID49IDMpIHtcbiAgICAgIGxhd3MucHVzaCgnQ29udGludWl0eScpO1xuICAgIH1cblxuICAgIHRoaXMuZWxTYW5kYm94SW5zcGVjdG9yLnRleHRDb250ZW50ID1cbiAgICAgIGxhd3MubGVuZ3RoID4gMCA/IGBBY3RpdmU6ICR7bGF3cy5qb2luKCcgXHUwMEI3ICcpfWAgOiBgJHtpdGVtcy5sZW5ndGh9IHNoYXBlJHtpdGVtcy5sZW5ndGggPiAxID8gJ3MnIDogJyd9IG9uIGdyaWRgO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDYW52YXNQb2ludChlOiBQb2ludGVyRXZlbnQpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LFxuICAgICAgeTogZS5jbGllbnRZIC0gcmVjdC50b3AsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZENhbnZhc0V2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdm9pZCB0aGlzLmVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcblxuICAgICAgY29uc3QgcHQgPSB0aGlzLmdldENhbnZhc1BvaW50KGUpO1xuICAgICAgdGhpcy5wb2ludGVyWCA9IHB0Lng7XG4gICAgICB0aGlzLnBvaW50ZXJZID0gcHQueTtcbiAgICAgIHRoaXMuc3RhbGxUaW1lciA9IDA7XG5cbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdzYW5kYm94Jykge1xuICAgICAgICB0aGlzLm9uU2FuZGJveFBvaW50ZXJEb3duKGUsIHB0KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zb2x2ZWQpIHJldHVybjtcblxuICAgICAgLy8gMS4gQ2hlY2sgaWYgY2xpY2tpbmcgYW4gdW5wbGFjZWQgcGllY2UgKHByZWZlciB1bnBsYWNlZCB0cmF5IHBpZWNlcylcbiAgICAgIGNvbnN0IGhpdFJhZGl1cyA9IE1hdGgubWF4KDI4LCB0aGlzLmxheW91dC5jZWxsU2l6ZSAqIDAuNDgpO1xuICAgICAgbGV0IGhpdFBpZWNlOiBSdW50aW1lUGllY2UgfCBudWxsID0gbnVsbDtcbiAgICAgIGZvciAobGV0IGkgPSB0aGlzLnBpZWNlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5waWVjZXNbaV07XG4gICAgICAgIGlmIChwLnBsYWNlZFNsb3RJZCAhPT0gbnVsbCkgY29udGludWU7IC8vIExvY2tlZCBvbmNlIHZhbGlkbHkgcGxhY2VkXG4gICAgICAgIGlmIChNYXRoLmh5cG90KHB0LnggLSBwLngsIHB0LnkgLSBwLnkpIDw9IGhpdFJhZGl1cykge1xuICAgICAgICAgIGhpdFBpZWNlID0gcDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoaGl0UGllY2UpIHtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ1BpZWNlSWQgPSBoaXRQaWVjZS5kZWYuaWQ7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRQaWVjZUlkID0gaGl0UGllY2UuZGVmLmlkO1xuICAgICAgICBoaXRQaWVjZS5hbmltYXRpbmcgPSBmYWxzZTtcbiAgICAgICAgaGl0UGllY2UuZXJyb3JHbG93ID0gMDtcbiAgICAgICAgdGhpcy5kcmFnT2Zmc2V0WCA9IGhpdFBpZWNlLnggLSBwdC54O1xuICAgICAgICB0aGlzLmRyYWdPZmZzZXRZID0gaGl0UGllY2UueSAtIHB0Lnk7XG4gICAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgICAgdGhpcy5wbGF5U2Z4KCdwaWNrdXAnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyAyLiBUYXAtdG8tcGxhY2UgZmFsbGJhY2s6IGlmIGEgcGllY2UgaXMgYWxyZWFkeSBzZWxlY3RlZCBhbmQgcGxheWVyIHRhcHMgaW5zaWRlIHRoZSBncmlkXG4gICAgICBpZiAodGhpcy5zZWxlY3RlZFBpZWNlSWQgJiYgdGhpcy5pc0luc2lkZUdyaWQocHQueCwgcHQueSkpIHtcbiAgICAgICAgY29uc3Qgc2VsID0gdGhpcy5waWVjZXMuZmluZCgocCkgPT4gcC5kZWYuaWQgPT09IHRoaXMuc2VsZWN0ZWRQaWVjZUlkICYmIHAucGxhY2VkU2xvdElkID09PSBudWxsKTtcbiAgICAgICAgaWYgKHNlbCkge1xuICAgICAgICAgIHRoaXMuYXR0ZW1wdERyb3BQaWVjZShzZWwsIHB0LngsIHB0LnkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgcHQgPSB0aGlzLmdldENhbnZhc1BvaW50KGUpO1xuICAgICAgdGhpcy5wb2ludGVyWCA9IHB0Lng7XG4gICAgICB0aGlzLnBvaW50ZXJZID0gcHQueTtcblxuICAgICAgaWYgKHRoaXMuaXNJbnNpZGVHcmlkKHB0LngsIHB0LnkpKSB7XG4gICAgICAgIGNvbnN0IGcgPSBwaXhlbFRvR3JpZCh0aGlzLmxheW91dCwgcHQueCwgcHQueSk7XG4gICAgICAgIGlmIChnLmNvbCA+PSAxICYmIGcuY29sIDwgdGhpcy5sYXlvdXQuY29scyAmJiBnLnJvdyA+PSAxICYmIGcucm93IDwgdGhpcy5sYXlvdXQucm93cykge1xuICAgICAgICAgIHRoaXMuaG92ZXJHcmlkID0gZztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmhvdmVyR3JpZCA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaG92ZXJHcmlkID0gbnVsbDtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ3NhbmRib3gnKSB7XG4gICAgICAgIGlmICh0aGlzLmRyYWdnaW5nU2FuZGJveElkKSB7XG4gICAgICAgICAgY29uc3QgaXRlbSA9IHRoaXMuc2FuZGJveEl0ZW1zLmZpbmQoKGkpID0+IGkuaWQgPT09IHRoaXMuZHJhZ2dpbmdTYW5kYm94SWQpO1xuICAgICAgICAgIGlmIChpdGVtKSB7XG4gICAgICAgICAgICBpdGVtLnggPSBwdC54O1xuICAgICAgICAgICAgaXRlbS55ID0gcHQueTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ1BpZWNlSWQpIHtcbiAgICAgICAgY29uc3QgZHAgPSB0aGlzLnBpZWNlcy5maW5kKChwKSA9PiBwLmRlZi5pZCA9PT0gdGhpcy5kcmFnZ2luZ1BpZWNlSWQpO1xuICAgICAgICBpZiAoZHApIHtcbiAgICAgICAgICBkcC54ID0gcHQueCArIHRoaXMuZHJhZ09mZnNldFg7XG4gICAgICAgICAgZHAueSA9IHB0LnkgKyB0aGlzLmRyYWdPZmZzZXRZO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmREcmFnID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ3NhbmRib3gnKSB7XG4gICAgICAgIHRoaXMub25TYW5kYm94UG9pbnRlclVwKGUpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZ1BpZWNlSWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGRwID0gdGhpcy5waWVjZXMuZmluZCgocCkgPT4gcC5kZWYuaWQgPT09IHRoaXMuZHJhZ2dpbmdQaWVjZUlkKTtcbiAgICAgIHRoaXMuZHJhZ2dpbmdQaWVjZUlkID0gbnVsbDtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMuY2FudmFzLnJlbGVhc2VQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlIGlmIG5vdCBjYXB0dXJlZFxuICAgICAgfVxuICAgICAgaWYgKCFkcCkgcmV0dXJuO1xuXG4gICAgICBjb25zdCBkaXN0RnJvbVRyYXkgPSBNYXRoLmh5cG90KGRwLnggLSBkcC50cmF5WCwgZHAueSAtIGRwLnRyYXlZKTtcbiAgICAgIGlmIChkaXN0RnJvbVRyYXkgPCAxOCAmJiAhdGhpcy5pc0luc2lkZUdyaWQoZHAueCwgZHAueSkpIHtcbiAgICAgICAgLy8gVHJlYXRlZCBhcyBhIHRhcC10by1zZWxlY3QhIFNuYXAgY2xlYW5seSBiYWNrIHRvIHRyYXkgd2l0aG91dCBlcnJvciBnbG93XG4gICAgICAgIHRoaXMuYW5pbWF0ZVBpZWNlVG8oZHAsIGRwLnRyYXlYLCBkcC50cmF5WSwgMC4xNik7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdGhpcy5hdHRlbXB0RHJvcFBpZWNlKGRwLCBkcC54LCBkcC55KTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblNhbmRib3hQb2ludGVyRG93bihlOiBQb2ludGVyRXZlbnQsIHB0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICAvLyAxLiBDaGVjayBwYWxldHRlIHNwYXduXG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiB0aGlzLnNhbmRib3hQYWxldHRlKSB7XG4gICAgICBpZiAoTWF0aC5oeXBvdChwdC54IC0gZW50cnkueCwgcHQueSAtIGVudHJ5LnkpIDw9IDMwKSB7XG4gICAgICAgIGNvbnN0IG5ld0l0ZW06IFNhbmRib3hJdGVtID0ge1xuICAgICAgICAgIGlkOiBgc2JfJHt0aGlzLnNhbmRib3hOZXh0SWQrK31gLFxuICAgICAgICAgIGtpbmQ6IGVudHJ5LmtpbmQsXG4gICAgICAgICAgY29sb3I6IHRoaXMuc2FuZGJveENvbG9yLFxuICAgICAgICAgIGNvbDogTWF0aC5mbG9vcih0aGlzLmxheW91dC5jb2xzIC8gMiksXG4gICAgICAgICAgcm93OiBNYXRoLmZsb29yKHRoaXMubGF5b3V0LnJvd3MgLyAyKSxcbiAgICAgICAgICByb3RhdGlvbjogMCxcbiAgICAgICAgICB4OiBwdC54LFxuICAgICAgICAgIHk6IHB0LnksXG4gICAgICAgICAgc25hcFB1bHNlOiAwLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnNhbmRib3hJdGVtcy5wdXNoKG5ld0l0ZW0pO1xuICAgICAgICB0aGlzLnNlbGVjdGVkU2FuZGJveElkID0gbmV3SXRlbS5pZDtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ1NhbmRib3hJZCA9IG5ld0l0ZW0uaWQ7XG4gICAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgICAgdGhpcy5wbGF5U2Z4KCdwaWNrdXAnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIENoZWNrIGV4aXN0aW5nIHBsYWNlZCBpdGVtXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2FuZGJveEl0ZW1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBpdGVtID0gdGhpcy5zYW5kYm94SXRlbXNbaV07XG4gICAgICBpZiAoTWF0aC5oeXBvdChwdC54IC0gaXRlbS54LCBwdC55IC0gaXRlbS55KSA8PSB0aGlzLmxheW91dC5jZWxsU2l6ZSAqIDAuNDgpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFNhbmRib3hJZCA9IGl0ZW0uaWQ7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdTYW5kYm94SWQgPSBpdGVtLmlkO1xuICAgICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICAgIHRoaXMucGxheVNmeCgncGlja3VwJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNlbGVjdGVkU2FuZGJveElkID0gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgb25TYW5kYm94UG9pbnRlclVwKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ1NhbmRib3hJZCkgcmV0dXJuO1xuICAgIGNvbnN0IGl0ZW0gPSB0aGlzLnNhbmRib3hJdGVtcy5maW5kKChpKSA9PiBpLmlkID09PSB0aGlzLmRyYWdnaW5nU2FuZGJveElkKTtcbiAgICB0aGlzLmRyYWdnaW5nU2FuZGJveElkID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgdGhpcy5jYW52YXMucmVsZWFzZVBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZVxuICAgIH1cbiAgICBpZiAoIWl0ZW0pIHJldHVybjtcblxuICAgIGlmICh0aGlzLmlzSW5zaWRlR3JpZChpdGVtLngsIGl0ZW0ueSkpIHtcbiAgICAgIGNvbnN0IGcgPSBwaXhlbFRvR3JpZCh0aGlzLmxheW91dCwgaXRlbS54LCBpdGVtLnkpO1xuICAgICAgaXRlbS5jb2wgPSBNYXRoLm1heCgxLCBNYXRoLm1pbih0aGlzLmxheW91dC5jb2xzIC0gMSwgZy5jb2wpKTtcbiAgICAgIGl0ZW0ucm93ID0gTWF0aC5tYXgoMSwgTWF0aC5taW4odGhpcy5sYXlvdXQucm93cyAtIDEsIGcucm93KSk7XG4gICAgICBjb25zdCBwdCA9IGdyaWRUb1BpeGVsKHRoaXMubGF5b3V0LCBpdGVtLmNvbCwgaXRlbS5yb3cpO1xuICAgICAgaXRlbS54ID0gcHQueDtcbiAgICAgIGl0ZW0ueSA9IHB0Lnk7XG4gICAgICBpdGVtLnNuYXBQdWxzZSA9IDAuODU7XG4gICAgICB0aGlzLnBsYXlTZngoJ3NuYXAnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRHJvcHBlZCBvdXRzaWRlIGdyaWQgLT4gcmVtb3ZlIGl0ZW1cbiAgICAgIHRoaXMuc2FuZGJveEl0ZW1zID0gdGhpcy5zYW5kYm94SXRlbXMuZmlsdGVyKChpKSA9PiBpLmlkICE9PSBpdGVtLmlkKTtcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkU2FuZGJveElkID09PSBpdGVtLmlkKSB0aGlzLnNlbGVjdGVkU2FuZGJveElkID0gbnVsbDtcbiAgICAgIHRoaXMucGxheVNmeCgnZXJyb3InKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVTYW5kYm94SW5zcGVjdG9yKCk7XG4gIH1cblxuICBwcml2YXRlIGlzSW5zaWRlR3JpZCh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHBhZCA9IHRoaXMubGF5b3V0LmNlbGxTaXplICogMC40NTtcbiAgICByZXR1cm4gKFxuICAgICAgeCA+PSB0aGlzLmxheW91dC5ncmlkWCAtIHBhZCAmJlxuICAgICAgeCA8PSB0aGlzLmxheW91dC5ncmlkWCArIHRoaXMubGF5b3V0LmdyaWRXICsgcGFkICYmXG4gICAgICB5ID49IHRoaXMubGF5b3V0LmdyaWRZIC0gcGFkICYmXG4gICAgICB5IDw9IHRoaXMubGF5b3V0LmdyaWRZICsgdGhpcy5sYXlvdXQuZ3JpZEggKyBwYWRcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBhdHRlbXB0RHJvcFBpZWNlKHBpZWNlOiBSdW50aW1lUGllY2UsIGRyb3BYOiBudW1iZXIsIGRyb3BZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIGNvbnN0IHNuYXBSYWRpdXMgPSB0aGlzLmxheW91dC5jZWxsU2l6ZSAqIDAuNjg7XG5cbiAgICAvLyBGaW5kIGNsb3Nlc3QgdW5vY2N1cGllZCBtYXRjaGluZyB0YXJnZXQgc2xvdCB3aXRoaW4gc25hcFJhZGl1c1xuICAgIGxldCBiZXN0VGFyZ2V0OiBUYXJnZXRTbG90IHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCB0YXJnZXQgb2YgbGV2ZWwudGFyZ2V0cykge1xuICAgICAgY29uc3Qgb2NjdXBpZWQgPSB0aGlzLnBpZWNlcy5zb21lKChwKSA9PiBwLnBsYWNlZFNsb3RJZCA9PT0gdGFyZ2V0LmlkKTtcbiAgICAgIGlmIChvY2N1cGllZCkgY29udGludWU7XG4gICAgICBjb25zdCB0UHQgPSBncmlkVG9QaXhlbCh0aGlzLmxheW91dCwgdGFyZ2V0LmNvbCwgdGFyZ2V0LnJvdyk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkcm9wWCAtIHRQdC54LCBkcm9wWSAtIHRQdC55KTtcbiAgICAgIGlmIChkaXN0IDw9IHNuYXBSYWRpdXMgJiYgZGlzdCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZGlzdDtcbiAgICAgICAgYmVzdFRhcmdldCA9IHRhcmdldDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYmVzdFRhcmdldCAmJiBiZXN0VGFyZ2V0LmFjY2VwdFRhZyA9PT0gcGllY2UuZGVmLnRhZykge1xuICAgICAgLy8gVmFsaWQgcGxhY2VtZW50ISBTbmFwICYgbG9ja1xuICAgICAgY29uc3QgdFB0ID0gZ3JpZFRvUGl4ZWwodGhpcy5sYXlvdXQsIGJlc3RUYXJnZXQuY29sLCBiZXN0VGFyZ2V0LnJvdyk7XG4gICAgICBwaWVjZS5wbGFjZWRTbG90SWQgPSBiZXN0VGFyZ2V0LmlkO1xuICAgICAgcGllY2UuZ3JpZENvbCA9IGJlc3RUYXJnZXQuY29sO1xuICAgICAgcGllY2UuZ3JpZFJvdyA9IGJlc3RUYXJnZXQucm93O1xuICAgICAgcGllY2Uuc25hcFB1bHNlID0gMS4wO1xuICAgICAgcGllY2UuZXJyb3JHbG93ID0gMDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQaWVjZUlkID0gbnVsbDtcbiAgICAgIGlmICh0aGlzLmhpbnRUYXJnZXRJZCA9PT0gYmVzdFRhcmdldC5pZCkge1xuICAgICAgICB0aGlzLmhpbnRUYXJnZXRJZCA9IG51bGw7XG4gICAgICAgIHRoaXMuaGludFB1bHNlID0gMDtcbiAgICAgIH1cbiAgICAgIHRoaXMuYW5pbWF0ZVBpZWNlVG8ocGllY2UsIHRQdC54LCB0UHQueSwgMC4xNCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ3NuYXAnKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgICAgdGhpcy5zdGFsbFRpbWVyID0gMDtcbiAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxCYW5uZXIoKTtcbiAgICAgIHRoaXMuY2hlY2tMZXZlbFNvbHZlZCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBNaXNtYXRjaGVkIHBsYWNlbWVudCAtPiBzb2Z0bHkgZ2xvdyByZWQgYW5kIGRyaWZ0IHNtb290aGx5IGJhY2sgdG8gdHJheVxuICAgICAgcGllY2UuZXJyb3JHbG93ID0gMC43MjtcbiAgICAgIHBpZWNlLnBsYWNlZFNsb3RJZCA9IG51bGw7XG4gICAgICB0aGlzLmFuaW1hdGVQaWVjZVRvKHBpZWNlLCBwaWVjZS50cmF5WCwgcGllY2UudHJheVksIDAuMzQpO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdlcnJvcicpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMTAsIDIwLCAxMF0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZVBpZWNlVG8oXG4gICAgcGllY2U6IFJ1bnRpbWVQaWVjZSxcbiAgICB0YXJnZXRYOiBudW1iZXIsXG4gICAgdGFyZ2V0WTogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIHBpZWNlLmFuaW1hdGluZyA9IHRydWU7XG4gICAgcGllY2UuYW5pbVN0YXJ0WCA9IHBpZWNlLng7XG4gICAgcGllY2UuYW5pbVN0YXJ0WSA9IHBpZWNlLnk7XG4gICAgcGllY2UuYW5pbVRhcmdldFggPSB0YXJnZXRYO1xuICAgIHBpZWNlLmFuaW1UYXJnZXRZID0gdGFyZ2V0WTtcbiAgICBwaWVjZS5hbmltUHJvZ3Jlc3MgPSAwO1xuICAgIHBpZWNlLmFuaW1EdXJhdGlvbiA9IGR1cmF0aW9uO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0xldmVsU29sdmVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGxldmVsID0gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF07XG4gICAgY29uc3QgYWxsUGxhY2VkID0gbGV2ZWwudGFyZ2V0cy5ldmVyeSgodCkgPT5cbiAgICAgIHRoaXMucGllY2VzLnNvbWUoKHApID0+IHAucGxhY2VkU2xvdElkID09PSB0LmlkKSxcbiAgICApO1xuICAgIGlmICghYWxsUGxhY2VkKSByZXR1cm47XG5cbiAgICB0aGlzLnNvbHZlZCA9IHRydWU7XG4gICAgdGhpcy5zb2x2ZUFuaW0gPSAwO1xuICAgIHRoaXMuc29sdmVNb2RhbFNjaGVkdWxlZCA9IHRydWU7XG4gICAgdGhpcy5zb2x2ZU1vZGFsVGltZXIgPSAxLjA1O1xuICAgIHRoaXMuaGludFRhcmdldElkID0gbnVsbDtcbiAgICB0aGlzLmhpbnRQdWxzZSA9IDA7XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcblxuICAgIGlmICghdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRMZXZlbHMuaW5jbHVkZXMobGV2ZWwuaWQpKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZExldmVscy5wdXNoKGxldmVsLmlkKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnBsYXlTZngoJ3NvbHZlJyk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMTUsIDMwLCAyNV0pO1xuICB9XG5cbiAgcHVibGljIHNvbHZlQ3VycmVudExldmVsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGUgIT09ICdjYW1wYWlnbicgfHwgdGhpcy5zb2x2ZWQpIHJldHVybjtcbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIGZvciAoY29uc3QgdGFyZ2V0IG9mIGxldmVsLnRhcmdldHMpIHtcbiAgICAgIGlmICh0aGlzLnBpZWNlcy5zb21lKChwKSA9PiBwLnBsYWNlZFNsb3RJZCA9PT0gdGFyZ2V0LmlkKSkgY29udGludWU7XG4gICAgICBjb25zdCBtYXRjaCA9IHRoaXMucGllY2VzLmZpbmQoXG4gICAgICAgIChwKSA9PiBwLnBsYWNlZFNsb3RJZCA9PT0gbnVsbCAmJiBwLmRlZi50YWcgPT09IHRhcmdldC5hY2NlcHRUYWcsXG4gICAgICApO1xuICAgICAgaWYgKG1hdGNoKSB7XG4gICAgICAgIGNvbnN0IHB0ID0gZ3JpZFRvUGl4ZWwodGhpcy5sYXlvdXQsIHRhcmdldC5jb2wsIHRhcmdldC5yb3cpO1xuICAgICAgICBtYXRjaC5wbGFjZWRTbG90SWQgPSB0YXJnZXQuaWQ7XG4gICAgICAgIG1hdGNoLmdyaWRDb2wgPSB0YXJnZXQuY29sO1xuICAgICAgICBtYXRjaC5ncmlkUm93ID0gdGFyZ2V0LnJvdztcbiAgICAgICAgbWF0Y2gueCA9IHB0Lng7XG4gICAgICAgIG1hdGNoLnkgPSBwdC55O1xuICAgICAgICBtYXRjaC5zbmFwUHVsc2UgPSAxLjA7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuY2hlY2tMZXZlbFNvbHZlZCgpO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gVXBkYXRlIHBpZWNlIGFuaW1hdGlvbnNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5waWVjZXMpIHtcbiAgICAgIGlmIChwLmFuaW1hdGluZykge1xuICAgICAgICBwLmFuaW1Qcm9ncmVzcyArPSBjbGFtcGVkRHQgLyBNYXRoLm1heCgwLjAxLCBwLmFuaW1EdXJhdGlvbik7XG4gICAgICAgIGlmIChwLmFuaW1Qcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgcC5hbmltUHJvZ3Jlc3MgPSAxO1xuICAgICAgICAgIHAuYW5pbWF0aW5nID0gZmFsc2U7XG4gICAgICAgICAgcC54ID0gcC5hbmltVGFyZ2V0WDtcbiAgICAgICAgICBwLnkgPSBwLmFuaW1UYXJnZXRZO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFNtb290aCBjdWJpYyBlYXNlLW91dFxuICAgICAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIHAuYW5pbVByb2dyZXNzLCAzKTtcbiAgICAgICAgICBwLnggPSBwLmFuaW1TdGFydFggKyAocC5hbmltVGFyZ2V0WCAtIHAuYW5pbVN0YXJ0WCkgKiBlYXNlO1xuICAgICAgICAgIHAueSA9IHAuYW5pbVN0YXJ0WSArIChwLmFuaW1UYXJnZXRZIC0gcC5hbmltU3RhcnRZKSAqIGVhc2U7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChwLmVycm9yR2xvdyA+IDApIHtcbiAgICAgICAgcC5lcnJvckdsb3cgPSBNYXRoLm1heCgwLCBwLmVycm9yR2xvdyAtIGNsYW1wZWREdCk7XG4gICAgICB9XG4gICAgICBpZiAocC5zbmFwUHVsc2UgPiAwKSB7XG4gICAgICAgIHAuc25hcFB1bHNlID0gTWF0aC5tYXgoMCwgcC5zbmFwUHVsc2UgLSBjbGFtcGVkRHQgKiAyLjIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAoY29uc3QgaXRlbSBvZiB0aGlzLnNhbmRib3hJdGVtcykge1xuICAgICAgaWYgKGl0ZW0uc25hcFB1bHNlID4gMCkge1xuICAgICAgICBpdGVtLnNuYXBQdWxzZSA9IE1hdGgubWF4KDAsIGl0ZW0uc25hcFB1bHNlIC0gY2xhbXBlZER0ICogMi4yKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBdXRvIGdlbnRsZSBoaW50IGlmIHBsYXllciBzdGFsbHMgZm9yIDE4IHNlY29uZHMgaW4gY2FtcGFpZ24gbW9kZVxuICAgIGlmIChcbiAgICAgIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgIHRoaXMubW9kZSA9PT0gJ2NhbXBhaWduJyAmJlxuICAgICAgIXRoaXMuc29sdmVkICYmXG4gICAgICAhdGhpcy5lbEJyaWVmT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ3Zpc2libGUnKSAmJlxuICAgICAgIXRoaXMuZWxMZXZlbHNPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygndmlzaWJsZScpXG4gICAgKSB7XG4gICAgICB0aGlzLnN0YWxsVGltZXIgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuc3RhbGxUaW1lciA+PSAxOCAmJiB0aGlzLmhpbnRQdWxzZSA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckhpbnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5oaW50UHVsc2UgPiAwKSB7XG4gICAgICB0aGlzLmhpbnRQdWxzZSA9IE1hdGgubWF4KDAsIHRoaXMuaGludFB1bHNlIC0gY2xhbXBlZER0KTtcbiAgICAgIGlmICh0aGlzLmhpbnRQdWxzZSA9PT0gMCkgdGhpcy5oaW50VGFyZ2V0SWQgPSBudWxsO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNvbHZlZCkge1xuICAgICAgdGhpcy5zb2x2ZUFuaW0gPSBNYXRoLm1pbigxLCB0aGlzLnNvbHZlQW5pbSArIGNsYW1wZWREdCAqIDEuNCk7XG4gICAgICBpZiAodGhpcy5zb2x2ZU1vZGFsU2NoZWR1bGVkKSB7XG4gICAgICAgIHRoaXMuc29sdmVNb2RhbFRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgICAgaWYgKHRoaXMuc29sdmVNb2RhbFRpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnNvbHZlTW9kYWxTY2hlZHVsZWQgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnNob3dTb2x2ZU1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIHJlbmRlclN0dWRpbyh0aGlzLmN0eCwge1xuICAgICAgbGF5b3V0OiB0aGlzLmxheW91dCxcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBsZXZlbDogTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0sXG4gICAgICBwaWVjZXM6IHRoaXMucGllY2VzLFxuICAgICAgc2FuZGJveEl0ZW1zOiB0aGlzLnNhbmRib3hJdGVtcyxcbiAgICAgIHNhbmRib3hQYWxldHRlOiB0aGlzLnNhbmRib3hQYWxldHRlLFxuICAgICAgc2FuZGJveENvbG9yOiB0aGlzLnNhbmRib3hDb2xvcixcbiAgICAgIHNlbGVjdGVkUGllY2VJZDogdGhpcy5zZWxlY3RlZFBpZWNlSWQsXG4gICAgICBzZWxlY3RlZFNhbmRib3hJZDogdGhpcy5zZWxlY3RlZFNhbmRib3hJZCxcbiAgICAgIGRyYWdnaW5nUGllY2VJZDogdGhpcy5kcmFnZ2luZ1BpZWNlSWQsXG4gICAgICBpbnNwZWN0b3JFbmFibGVkOiB0aGlzLmluc3BlY3RvckVuYWJsZWQsXG4gICAgICBoaW50VGFyZ2V0SWQ6IHRoaXMuaGludFRhcmdldElkLFxuICAgICAgaGludFB1bHNlOiB0aGlzLmhpbnRQdWxzZSxcbiAgICAgIHNvbHZlZDogdGhpcy5zb2x2ZWQsXG4gICAgICBzb2x2ZUFuaW06IHRoaXMuc29sdmVBbmltLFxuICAgICAgaG92ZXJHcmlkOiB0aGlzLmhvdmVyR3JpZCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9ICh0czogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSAodHMgLSB0aGlzLmxhc3RUcykgLyAxMDAwO1xuICAgIHRoaXMubGFzdFRzID0gdHM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHVibGljIGNyZWF0ZUdhbWVIYW5kbGUoKTogR2FtZUhhbmRsZSB7XG4gICAgY29uc3QgaGFuZGxlVGFyZ2V0ID0gdGhpcztcbiAgICByZXR1cm4ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gaGFuZGxlVGFyZ2V0LmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwKHN0ZXBEdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMubGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRDYW1wYWlnbjogKGlkeD86IG51bWJlcikgPT4gdGhpcy5zdGFydENhbXBhaWduKGlkeCA/PyAwKSxcbiAgICAgIG9wZW5TYW5kYm94OiAoKSA9PiB0aGlzLm9wZW5TYW5kYm94KCksXG4gICAgICBzb2x2ZUN1cnJlbnRMZXZlbDogKCkgPT4gdGhpcy5zb2x2ZUN1cnJlbnRMZXZlbCgpLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lSGFuZGxlWydzdGF0ZSddIHtcbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIGNvbnN0IHBsYWNlZENvdW50ID0gdGhpcy5waWVjZXMuZmlsdGVyKChwKSA9PiBwLnBsYWNlZFNsb3RJZCAhPT0gbnVsbCkubGVuZ3RoO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgc2NvcmU6IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkTGV2ZWxzLmxlbmd0aCAqIDEwMCArIHBsYWNlZENvdW50ICogMTAsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsSWQ6IGxldmVsLmlkLFxuICAgICAgcGxhY2VkQ291bnQsXG4gICAgICB0b3RhbFRhcmdldHM6IGxldmVsLnRhcmdldHMubGVuZ3RoLFxuICAgICAgY29tcGxldGVkQ291bnQ6IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkTGV2ZWxzLmxlbmd0aCxcbiAgICAgIHNvbHZlZDogdGhpcy5zb2x2ZWQsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJYKSwgeTogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJZKSB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUpO1xuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZT8uKCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHZXN0YWx0U3R1ZGlvIH0gZnJvbSAnLi9zdHVkaW8nO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHByb21pc2UgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHVkaW8tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBpZiAoIWNhbnZhcykge1xuICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjc3R1ZGlvLWNhbnZhcyBlbGVtZW50Jyk7XG4gIH1cblxuICBjb25zdCBzdHVkaW8gPSBuZXcgR2VzdGFsdFN0dWRpbyhjYW52YXMpO1xuICB3aW5kb3cuZ2FtZSA9IHN0dWRpby5jcmVhdGVHYW1lSGFuZGxlKCk7XG59XG5cbmlmIChkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnbG9hZGluZycpIHtcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgICB2b2lkIGJvb3RzdHJhcCgpO1xuICB9KTtcbn0gZWxzZSB7XG4gIHZvaWQgYm9vdHN0cmFwKCk7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtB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QUFXLE9BQU8sV0FBVyxTQUFTO0FBQUEsUUFDckUsRUFBRSxJQUFJLFNBQVMsS0FBSyxHQUFHLEtBQUssR0FBRyxXQUFXLE9BQU8sV0FBVyxTQUFTO0FBQUEsUUFDckUsRUFBRSxJQUFJLFNBQVMsS0FBSyxHQUFHLEtBQUssR0FBRyxXQUFXLE9BQU8sV0FBVyxTQUFTO0FBQUEsUUFDckUsRUFBRSxJQUFJLFNBQVMsS0FBSyxHQUFHLEtBQUssR0FBRyxXQUFXLE9BQU8sV0FBVyxTQUFTO0FBQUEsUUFDckUsRUFBRSxJQUFJLFNBQVMsS0FBSyxHQUFHLEtBQUssR0FBRyxXQUFXLE9BQU8sV0FBVyxTQUFTO0FBQUEsUUFDckUsRUFBRSxJQUFJLFNBQVMsS0FBSyxHQUFHLEtBQUssR0FBRyxXQUFXLE9BQU8sV0FBVyxTQUFTO0FBQUEsTUFDdkU7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLEVBQUUsSUFBSSxTQUFTLE1BQU0sVUFBVSxPQUFPLFFBQVEsS0FBSyxVQUFVLEdBQUcsS0FBSyxNQUFNO0FBQUEsUUFDM0UsRUFBRSxJQUFJLFNBQVMsTUFBTSxVQUFVLE9BQU8sUUFBUSxLQUFLLFVBQVUsR0FBRyxLQUFLLE1BQU07QUFBQSxRQUMzRSxFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLEtBQUssVUFBVSxHQUFHLEtBQUssTUFBTTtBQUFBLFFBQzNFLEVBQUUsSUFBSSxTQUFTLE1BQU0sVUFBVSxPQUFPLFFBQVEsS0FBSyxVQUFVLEdBQUcsS0FBSyxNQUFNO0FBQUEsUUFDM0UsRUFBRSxJQUFJLFNBQVMsTUFBTSxVQUFVLE9BQU8sUUFBUSxLQUFLLFVBQVUsR0FBRyxLQUFLLE1BQU07QUFBQSxRQUMzRSxFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLEtBQUssVUFBVSxHQUFHLEtBQUssTUFBTTtBQUFBLE1BQzdFO0FBQUEsSUFDRjtBQUFBO0FBQUEsSUFHQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFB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TUFDTixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLFFBQVEsS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUNsRixFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLFFBQVEsS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUNsRixFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLFFBQVEsS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUNsRixFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLEtBQUssS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUMvRSxFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLEtBQUssS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUMvRSxFQUFFLElBQUksU0FBUyxNQUFNLFVBQVUsT0FBTyxRQUFRLEtBQUssS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxNQUNqRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksU0FBUyxNQUFNLFdBQVcsT0FBTyxRQUFRLE1BQU0sS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUNqRixFQUFFLElBQUksU0FBUyxNQUFNLFdBQVcsT0FBTyxRQUFRLE1BQU0sS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUNqRixFQUFFLElBQUksU0FBUyxNQUFNLFdBQVcsT0FBTyxRQUFRLE1BQU0sS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUNqRixFQUFFLElBQUksU0FBUyxNQUFNLFdBQVcsT0FBTyxRQUFRLE1BQU0sS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxRQUNqRixFQUFFLElBQUksU0FBUyxNQUFNLFdBQVcsT0FBTyxRQUFRLE1BQU0sS0FBSyxHQUFHLEtBQUssR0FBRyxVQUFVLEVBQUU7QUFBQSxNQUNuRjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNqU08sV0FBUyxjQUNkLE9BQ0EsUUFDQSxNQUNBLE1BQ0EsWUFDYztBQUNkLFVBQU0sYUFBYSxTQUFTLFFBQVEsUUFBUSxRQUFRO0FBQ3BELFVBQU0sTUFBTSxhQUFhLEtBQUs7QUFDOUIsVUFBTSxVQUFVLEtBQUssSUFBSSxLQUFLLE1BQU07QUFFcEMsUUFBSSxZQUFZO0FBRWQsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLFVBQVUsSUFBSSxDQUFDO0FBQ3hELFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxRQUFRLE1BQU0sQ0FBQztBQUM1QyxZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssVUFBVSxRQUFRLE1BQU0sSUFBSSxFQUFFO0FBQzNELFlBQU0sV0FBVyxLQUFLLE1BQU0sS0FBSyxJQUFJLFNBQVMsTUFBTSxTQUFTLElBQUksQ0FBQztBQUNsRSxZQUFNLFFBQVEsV0FBVztBQUN6QixZQUFNLFFBQVEsV0FBVztBQUN6QixZQUFNLFFBQVEsS0FBSyxPQUFPLFFBQVEsU0FBUyxDQUFDO0FBQzVDLFlBQU0sUUFBUSxLQUFLLE1BQU0sT0FBTyxTQUFTLFNBQVMsQ0FBQztBQUVuRCxhQUFPO0FBQUEsUUFDTDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsT0FBTztBQUFBLFFBQ1AsT0FBTyxLQUFLLE1BQU0sVUFBVSxRQUFRLE1BQU0sQ0FBQztBQUFBLFFBQzNDLE9BQU8sUUFBUSxNQUFNO0FBQUEsUUFDckIsT0FBTyxLQUFLLE1BQU0sS0FBSztBQUFBLE1BQ3pCO0FBQUEsSUFDRixPQUFPO0FBRUwsWUFBTSxRQUFRLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSSxDQUFDO0FBQ3ZELFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxRQUFRLFFBQVEsTUFBTSxDQUFDO0FBQ3BELFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxVQUFVLE1BQU0sQ0FBQztBQUM5QyxZQUFNLFdBQVcsS0FBSyxNQUFNLEtBQUssSUFBSSxTQUFTLE1BQU0sU0FBUyxJQUFJLENBQUM7QUFDbEUsWUFBTSxRQUFRLFdBQVc7QUFDekIsWUFBTSxRQUFRLFdBQVc7QUFDekIsWUFBTSxRQUFRLEtBQUssTUFBTSxPQUFPLFNBQVMsU0FBUyxDQUFDO0FBQ25ELFlBQU0sUUFBUSxLQUFLLE1BQU0sT0FBTyxTQUFTLFNBQVMsQ0FBQztBQUVuRCxhQUFPO0FBQUEsUUFDTDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsT0FBTyxLQUFLLE1BQU0sUUFBUSxRQUFRLEdBQUc7QUFBQSxRQUNyQyxPQUFPO0FBQUEsUUFDUCxPQUFPLEtBQUssTUFBTSxLQUFLO0FBQUEsUUFDdkIsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLENBQUM7QUFBQSxNQUNyQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRU8sV0FBUyxZQUFZLFFBQXNCLEtBQWEsS0FBdUM7QUFDcEcsV0FBTztBQUFBLE1BQ0wsR0FBRyxPQUFPLFFBQVEsTUFBTSxPQUFPO0FBQUEsTUFDL0IsR0FBRyxPQUFPLFFBQVEsTUFBTSxPQUFPO0FBQUEsSUFDakM7QUFBQSxFQUNGO0FBRU8sV0FBUyxZQUFZLFFBQXNCLEdBQVcsR0FBeUM7QUFDcEcsV0FBTztBQUFBLE1BQ0wsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPLFNBQVMsT0FBTyxRQUFRO0FBQUEsTUFDcEQsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPLFNBQVMsT0FBTyxRQUFRO0FBQUEsSUFDdEQ7QUFBQSxFQUNGO0FBRU8sV0FBUyxVQUNkLEtBQ0EsTUFDQSxHQUNBLEdBQ0EsTUFDQSxPQUNBLGNBQWMsR0FDZCxRQUFRLEdBQ1IsT0FBTyxHQUNQLGdCQUFnQixPQUNWO0FBQ04sUUFBSSxLQUFLO0FBQ1QsUUFBSSxjQUFjO0FBQ2xCLFFBQUksVUFBVSxHQUFHLENBQUM7QUFDbEIsUUFBSSxPQUFRLGNBQWMsS0FBSyxLQUFNLEdBQUc7QUFFeEMsUUFBSSxpQkFBaUIsU0FBUyxXQUFXO0FBQ3ZDLFlBQU0sT0FBTyxLQUFLLElBQUksT0FBTyxNQUFNLElBQUksS0FBSyxLQUFLLE9BQU87QUFDeEQsVUFBSSxVQUFVLE1BQU0sQ0FBQztBQUFBLElBQ3ZCO0FBRUEsUUFBSSxZQUFZO0FBQ2hCLFFBQUksY0FBYztBQUVsQixVQUFNLElBQUksT0FBTztBQUVqQixZQUFRLE1BQU07QUFBQSxNQUNaLEtBQUssVUFBVTtBQUViLGNBQU0sWUFBWSxLQUFLLEtBQUs7QUFDNUIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksSUFBSSxHQUFHLEdBQUcsSUFBSSxNQUFNLFdBQVcsS0FBSyxLQUFLLElBQUksV0FBVyxLQUFLO0FBQ2pFLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNUO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxVQUFVO0FBQ2IsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEdBQUcsR0FBRyxJQUFJLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN0QyxZQUFJLEtBQUs7QUFDVDtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssVUFBVTtBQUNiLGNBQU0sSUFBSSxJQUFJO0FBQ2QsWUFBSSxTQUFTLENBQUMsSUFBSSxHQUFHLENBQUMsSUFBSSxHQUFHLEdBQUcsQ0FBQztBQUNqQztBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssWUFBWTtBQUNmLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxJQUFJLElBQUk7QUFDZCxZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxDQUFDLElBQUksSUFBSTtBQUN2QixZQUFJLE9BQU8sSUFBSSxHQUFHLElBQUksSUFBSTtBQUMxQixZQUFJLE9BQU8sQ0FBQyxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQzNCLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNUO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxPQUFPO0FBQ1YsY0FBTSxZQUFZLEtBQUssSUFBSSxHQUFHLE9BQU8sSUFBSTtBQUN6QyxjQUFNLE1BQU0sT0FBTztBQUNuQixZQUFJLFNBQVMsQ0FBQyxNQUFNLEdBQUcsQ0FBQyxZQUFZLEdBQUcsS0FBSyxTQUFTO0FBQ3JEO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxPQUFPO0FBR1YsY0FBTSxPQUFPLE9BQU87QUFDcEIsY0FBTSxZQUFZLEtBQUssSUFBSSxHQUFHLE9BQU8sSUFBSTtBQUN6QyxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLE1BQU0sTUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLEtBQUssS0FBSyxLQUFLO0FBQ3ZELFlBQUksT0FBTztBQUNYO0FBQUEsTUFDRjtBQUFBLE1BRUEsS0FBSyxXQUFXO0FBQ2QsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxPQUFPLElBQUk7QUFDakMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksV0FBVztBQUNmLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxDQUFDLElBQUksTUFBTSxDQUFDLElBQUksSUFBSTtBQUMvQixZQUFJLE9BQU8sSUFBSSxNQUFNLENBQUM7QUFDdEIsWUFBSSxPQUFPLENBQUMsSUFBSSxNQUFNLElBQUksSUFBSTtBQUM5QixZQUFJLE9BQU87QUFDWDtBQUFBLE1BQ0Y7QUFBQSxNQUVBLEtBQUssY0FBYztBQUNqQixjQUFNLEtBQUssT0FBTztBQUNsQixjQUFNLEtBQUssT0FBTztBQUNsQixZQUFJLFNBQVMsQ0FBQyxLQUFLLEdBQUcsQ0FBQyxLQUFLLEdBQUcsSUFBSSxFQUFFO0FBRXJDLFlBQUksY0FBYyxRQUFRO0FBQzFCLFlBQUksWUFBWTtBQUNoQixZQUFJLFdBQVcsQ0FBQyxLQUFLLElBQUksR0FBRyxDQUFDLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLEVBQUU7QUFDekQ7QUFBQSxNQUNGO0FBQUEsTUFFQSxLQUFLLGVBQWU7QUFDbEIsY0FBTSxRQUFRLElBQUk7QUFDbEIsY0FBTSxRQUFRLElBQUk7QUFDbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsQ0FBQyxLQUFLO0FBQ3BCLFlBQUksT0FBTyxPQUFPLENBQUM7QUFDbkIsWUFBSSxPQUFPLEdBQUcsS0FBSztBQUNuQixZQUFJLE9BQU8sQ0FBQyxPQUFPLENBQUM7QUFDcEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBR1QsWUFBSSxZQUFZLFFBQVE7QUFDeEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEdBQUcsR0FBRyxPQUFPLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbkMsWUFBSSxLQUFLO0FBQ1Q7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFFBQUksUUFBUTtBQUFBLEVBQ2Q7QUF1Qk8sV0FBUyxhQUFhLEtBQStCLE9BQTBCO0FBQ3BGLFVBQU0sRUFBRSxRQUFRLEtBQUssSUFBSTtBQUN6QixVQUFNLEVBQUUsT0FBTyxPQUFPLElBQUk7QUFHMUIsUUFBSSxZQUFZLFFBQVE7QUFDeEIsUUFBSSxTQUFTLEdBQUcsR0FBRyxPQUFPLE1BQU07QUFFaEMsUUFBSSxNQUFNLFdBQVcsU0FBUztBQUM1Qix3QkFBa0IsS0FBSyxPQUFPLFFBQVEsSUFBSTtBQUMxQztBQUFBLElBQ0Y7QUFHQSxxQkFBaUIsS0FBSyxRQUFRLE1BQU0sZ0JBQWdCO0FBR3BELFFBQUksTUFBTSxTQUFTLFlBQVk7QUFDN0IscUJBQWUsS0FBSyxRQUFRLE1BQU0sTUFBTSxZQUFZLElBQUk7QUFDeEQ7QUFBQSxRQUNFO0FBQUEsUUFDQTtBQUFBLFFBQ0EsTUFBTSxNQUFNO0FBQUEsUUFDWixNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsUUFDTjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLE1BQU0sUUFBUTtBQUNoQix3QkFBZ0IsS0FBSyxRQUFRLE1BQU0sT0FBTyxNQUFNLFdBQVcsSUFBSTtBQUFBLE1BQ2pFO0FBRUEsb0JBQWMsS0FBSyxRQUFRLGNBQWMsTUFBTSxPQUFPLE9BQU8sQ0FBQyxNQUFNLENBQUMsRUFBRSxZQUFZLEVBQUUsTUFBTTtBQUczRixpQkFBVyxLQUFLLE1BQU0sUUFBUTtBQUM1QixZQUFJLEVBQUUsZ0JBQWdCLEVBQUUsSUFBSSxPQUFPLE1BQU0saUJBQWlCO0FBQ3hELDJCQUFpQixLQUFLLFFBQVEsR0FBRyxPQUFPLEVBQUUsSUFBSSxPQUFPLE1BQU0saUJBQWlCLE1BQU0sTUFBTSxNQUFNLE9BQU8sYUFBYTtBQUFBLFFBQ3BIO0FBQUEsTUFDRjtBQUNBLGlCQUFXLEtBQUssTUFBTSxRQUFRO0FBQzVCLFlBQUksQ0FBQyxFQUFFLGdCQUFnQixFQUFFLElBQUksT0FBTyxNQUFNLGlCQUFpQjtBQUN6RCwyQkFBaUIsS0FBSyxRQUFRLEdBQUcsT0FBTyxFQUFFLElBQUksT0FBTyxNQUFNLGlCQUFpQixNQUFNLE1BQU0sTUFBTSxPQUFPLGFBQWE7QUFBQSxRQUNwSDtBQUFBLE1BQ0Y7QUFDQSxVQUFJLE1BQU0saUJBQWlCO0FBQ3pCLGNBQU0sS0FBSyxNQUFNLE9BQU8sS0FBSyxDQUFDLE1BQU0sRUFBRSxJQUFJLE9BQU8sTUFBTSxlQUFlO0FBQ3RFLFlBQUksSUFBSTtBQUNOLDJCQUFpQixLQUFLLFFBQVEsSUFBSSxNQUFNLE1BQU0sTUFBTSxLQUFLO0FBQUEsUUFDM0Q7QUFBQSxNQUNGO0FBQUEsSUFDRixPQUFPO0FBRUwsVUFBSSxNQUFNLFdBQVc7QUFDbkIsY0FBTSxLQUFLLFlBQVksUUFBUSxNQUFNLFVBQVUsS0FBSyxNQUFNLFVBQVUsR0FBRztBQUN2RSxZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWMsUUFBUTtBQUMxQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsWUFBSTtBQUFBLFVBQ0YsR0FBRyxJQUFJLE9BQU8sV0FBVztBQUFBLFVBQ3pCLEdBQUcsSUFBSSxPQUFPLFdBQVc7QUFBQSxVQUN6QixPQUFPLFdBQVc7QUFBQSxVQUNsQixPQUFPLFdBQVc7QUFBQSxRQUNwQjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxVQUFJLE1BQU0sb0JBQW9CLE1BQU0sYUFBYSxTQUFTLEdBQUc7QUFDM0QsMEJBQWtCLEtBQUssUUFBUSxNQUFNLFlBQVk7QUFBQSxNQUNuRDtBQUVBLGlCQUFXLFFBQVEsTUFBTSxjQUFjO0FBQ3JDLGNBQU0sYUFBYSxLQUFLLE9BQU8sTUFBTTtBQUNyQyxZQUFJLFlBQVk7QUFDZCxjQUFJLEtBQUs7QUFDVCxjQUFJLGNBQWMsUUFBUTtBQUMxQixjQUFJLFlBQVk7QUFDaEIsY0FBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsY0FBSTtBQUFBLFlBQ0YsS0FBSyxJQUFJLE9BQU8sV0FBVztBQUFBLFlBQzNCLEtBQUssSUFBSSxPQUFPLFdBQVc7QUFBQSxZQUMzQixPQUFPLFdBQVc7QUFBQSxZQUNsQixPQUFPLFdBQVc7QUFBQSxVQUNwQjtBQUNBLGNBQUksUUFBUTtBQUFBLFFBQ2Q7QUFDQSxZQUFJLEtBQUssWUFBWSxHQUFHO0FBQ3RCLGNBQUksS0FBSztBQUNULGNBQUksY0FBYyxRQUFRO0FBQzFCLGNBQUksY0FBYyxLQUFLO0FBQ3ZCLGNBQUksWUFBWTtBQUNoQixjQUFJLFVBQVU7QUFDZCxjQUFJLElBQUksS0FBSyxHQUFHLEtBQUssR0FBRyxPQUFPLFlBQVksUUFBUSxJQUFJLEtBQUssYUFBYSxPQUFPLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDOUYsY0FBSSxPQUFPO0FBQ1gsY0FBSSxRQUFRO0FBQUEsUUFDZDtBQUNBLGtCQUFVLEtBQUssS0FBSyxNQUFNLEtBQUssR0FBRyxLQUFLLEdBQUcsT0FBTyxXQUFXLE1BQU0sS0FBSyxPQUFPLEtBQUssVUFBVSxHQUFHLE1BQU0sSUFBSTtBQUFBLE1BQzVHO0FBR0Esb0JBQWMsS0FBSyxRQUFRLG1CQUFtQixNQUFNLGVBQWUsTUFBTTtBQUN6RSxZQUFNLFdBQVcsS0FBSyxJQUFJLE9BQU8sV0FBVyxNQUFNLE9BQU8sYUFBYSxLQUFLLEVBQUU7QUFDN0UsaUJBQVcsU0FBUyxNQUFNLGdCQUFnQjtBQUN4QyxrQkFBVSxLQUFLLE1BQU0sTUFBTSxNQUFNLEdBQUcsTUFBTSxHQUFHLFVBQVUsTUFBTSxjQUFjLEdBQUcsR0FBRyxNQUFNLEtBQUs7QUFDNUYsWUFBSSxLQUFLO0FBQ1QsWUFBSSxZQUFZLFFBQVE7QUFDeEIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxZQUFZO0FBQ2hCLFlBQUksU0FBUyxNQUFNLE9BQU8sTUFBTSxHQUFHLE1BQU0sSUFBSSxXQUFXLElBQUk7QUFDNUQsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBK0IsT0FBZSxRQUFnQixNQUFvQjtBQUUzRyxVQUFNLE9BQU87QUFDYixRQUFJLEtBQUs7QUFDVCxRQUFJLGNBQWMsUUFBUTtBQUMxQixRQUFJLFlBQVk7QUFDaEIsYUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUssTUFBTTtBQUNwQyxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sSUFBSSxLQUFLLENBQUM7QUFDckIsVUFBSSxPQUFPLElBQUksS0FBSyxNQUFNO0FBQzFCLFVBQUksT0FBTztBQUFBLElBQ2I7QUFDQSxhQUFTLElBQUksR0FBRyxJQUFJLFFBQVEsS0FBSyxNQUFNO0FBQ3JDLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxHQUFHLElBQUksR0FBRztBQUNyQixVQUFJLE9BQU8sT0FBTyxJQUFJLEdBQUc7QUFDekIsVUFBSSxPQUFPO0FBQUEsSUFDYjtBQUdBLFVBQU0sS0FBSyxRQUFRO0FBQ25CLFVBQU0sS0FBSyxTQUFTO0FBQ3BCLFVBQU0sSUFBSSxLQUFLLElBQUksT0FBTyxNQUFNLElBQUk7QUFDcEMsVUFBTSxZQUFZLEtBQUssSUFBSSxPQUFPLEdBQUcsSUFBSTtBQUN6QyxjQUFVLEtBQUssVUFBVSxJQUFJLEtBQUssSUFBSSxNQUFNLEdBQUcsUUFBUSxLQUFLLEtBQUssV0FBVyxJQUFJO0FBQ2hGLGNBQVUsS0FBSyxVQUFVLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLEdBQUcsUUFBUSxLQUFLLE1BQU0sV0FBVyxJQUFJO0FBQzVGLGNBQVUsS0FBSyxVQUFVLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLEdBQUcsUUFBUSxLQUFLLE1BQU0sV0FBVyxJQUFJO0FBRzVGLFVBQU0sS0FBSyxRQUFRO0FBQ25CLFVBQU0sS0FBSyxTQUFTO0FBQ3BCLGFBQVMsSUFBSSxJQUFJLEtBQUssR0FBRyxLQUFLO0FBQzVCLGdCQUFVLEtBQUssV0FBVyxLQUFLLEtBQUssSUFBSSxPQUFPLElBQUksSUFBSSxNQUFNLFFBQVEsTUFBTSxHQUFHLE1BQU0sTUFBTSxJQUFJO0FBQUEsSUFDaEc7QUFHQSxVQUFNLFFBQVEsSUFBSSxLQUFLLElBQUksT0FBTyxHQUFHLElBQUk7QUFDekMsY0FBVSxLQUFLLFVBQVUsUUFBUSxNQUFNLFNBQVMsS0FBSyxJQUFJLE1BQU0sT0FBTyxRQUFRLFFBQVEsR0FBRyxJQUFJO0FBQzdGLGNBQVUsS0FBSyxVQUFVLFFBQVEsTUFBTSxTQUFTLE1BQU0sSUFBSSxNQUFNLFFBQVEsS0FBSyxPQUFPLEdBQUcsSUFBSTtBQUMzRixjQUFVLEtBQUssWUFBWSxRQUFRLE1BQU0sU0FBUyxNQUFNLElBQUksTUFBTSxRQUFRLE9BQU8sR0FBRyxHQUFHO0FBQ3ZGLFFBQUksUUFBUTtBQUFBLEVBQ2Q7QUFFQSxXQUFTLGlCQUFpQixLQUErQixRQUFzQixXQUEwQjtBQUN2RyxVQUFNLEVBQUUsT0FBTyxPQUFPLE9BQU8sT0FBTyxVQUFVLE1BQU0sS0FBSyxJQUFJO0FBQzdELFFBQUksS0FBSztBQUdULFFBQUksWUFBWTtBQUNoQixRQUFJLFNBQVMsT0FBTyxPQUFPLE9BQU8sS0FBSztBQUd2QyxRQUFJLGNBQWMsWUFBWSxRQUFRLFlBQVksUUFBUTtBQUMxRCxRQUFJLFlBQVk7QUFDaEIsYUFBUyxJQUFJLEdBQUcsS0FBSyxNQUFNLEtBQUs7QUFDOUIsWUFBTSxJQUFJLFFBQVEsSUFBSSxXQUFXO0FBQ2pDLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxHQUFHLEtBQUs7QUFDbkIsVUFBSSxPQUFPLEdBQUcsUUFBUSxLQUFLO0FBQzNCLFVBQUksT0FBTztBQUFBLElBQ2I7QUFDQSxhQUFTLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSztBQUM5QixZQUFNLElBQUksUUFBUSxJQUFJLFdBQVc7QUFDakMsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLE9BQU8sQ0FBQztBQUNuQixVQUFJLE9BQU8sUUFBUSxPQUFPLENBQUM7QUFDM0IsVUFBSSxPQUFPO0FBQUEsSUFDYjtBQUdBLFFBQUksV0FBVztBQUNiLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sUUFBUSxRQUFRLEdBQUcsS0FBSztBQUNuQyxVQUFJLE9BQU8sUUFBUSxRQUFRLEdBQUcsUUFBUSxLQUFLO0FBQzNDLFVBQUksT0FBTyxPQUFPLFFBQVEsUUFBUSxDQUFDO0FBQ25DLFVBQUksT0FBTyxRQUFRLE9BQU8sUUFBUSxRQUFRLENBQUM7QUFDM0MsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZLENBQUMsQ0FBQztBQUFBLElBQ3BCO0FBR0EsUUFBSSxZQUFZLFFBQVE7QUFDeEIsYUFBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFDN0IsZUFBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFDN0IsWUFBSSxTQUFTLFFBQVEsSUFBSSxXQUFXLEdBQUcsUUFBUSxJQUFJLFdBQVcsR0FBRyxHQUFHLENBQUM7QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFHQSxRQUFJLGNBQWMsUUFBUTtBQUMxQixRQUFJLFlBQVk7QUFDaEIsUUFBSSxXQUFXLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFHekMsUUFBSSxZQUFZLFFBQVE7QUFDeEIsUUFBSSxPQUFPO0FBQ1gsUUFBSSxZQUFZO0FBQ2hCLFFBQUksZUFBZTtBQUNuQixhQUFTLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSztBQUM5QixVQUFJLElBQUksS0FBSyxJQUFJLE1BQU07QUFDckIsWUFBSSxTQUFTLE9BQU8sYUFBYSxLQUFLLENBQUMsR0FBRyxRQUFRLElBQUksVUFBVSxRQUFRLENBQUM7QUFBQSxNQUMzRTtBQUFBLElBQ0Y7QUFDQSxRQUFJLFlBQVk7QUFDaEIsUUFBSSxlQUFlO0FBQ25CLGFBQVMsSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLO0FBQzlCLFVBQUksSUFBSSxLQUFLLElBQUksTUFBTTtBQUNyQixZQUFJLFNBQVMsT0FBTyxDQUFDLEdBQUcsUUFBUSxHQUFHLFFBQVEsSUFBSSxRQUFRO0FBQUEsTUFDekQ7QUFBQSxJQUNGO0FBRUEsUUFBSSxRQUFRO0FBQUEsRUFDZDtBQUVBLFdBQVMsZUFDUCxLQUNBLFFBQ0EsT0FDQSxNQUNNO0FBQ04sZUFBVyxRQUFRLE9BQU87QUFDeEIsWUFBTSxLQUFLLFlBQVksUUFBUSxLQUFLLEtBQUssS0FBSyxHQUFHO0FBRWpELFVBQUksS0FBSyxTQUFTLFlBQVk7QUFDNUIsY0FBTSxLQUFLLEtBQUssY0FBYyxLQUFLLE9BQU87QUFDMUMsY0FBTSxLQUFLLEtBQUssZUFBZSxLQUFLLE9BQU87QUFDM0MsWUFBSSxLQUFLO0FBQ1QsWUFBSSxZQUFZLEtBQUs7QUFDckIsWUFBSSxTQUFTLEdBQUcsSUFBSSxJQUFJLEdBQUcsR0FBRyxJQUFJLElBQUksR0FBRyxHQUFHLENBQUM7QUFDN0MsWUFBSSxjQUFjLFFBQVE7QUFDMUIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksV0FBVyxHQUFHLElBQUksSUFBSSxHQUFHLEdBQUcsSUFBSSxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQy9DLFlBQUksUUFBUTtBQUFBLE1BQ2QsV0FBVyxLQUFLLFNBQVMsYUFBYTtBQUNwQyxjQUFNLEtBQUssS0FBSyxjQUFjLEtBQUssT0FBTztBQUMxQyxjQUFNLEtBQUssS0FBSyxlQUFlLEtBQUssT0FBTztBQUMzQyxZQUFJLEtBQUs7QUFDVCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxTQUFTLEdBQUcsSUFBSSxJQUFJLEdBQUcsR0FBRyxJQUFJLElBQUksSUFBSSxPQUFPLFdBQVcsTUFBTSxHQUFHLElBQUksT0FBTyxXQUFXLEdBQUc7QUFFOUYsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixZQUFJLGlCQUFpQixDQUFDLE9BQU87QUFDN0IsbUJBQVcsTUFBTSxDQUFDLENBQUMsT0FBTyxVQUFVLE9BQU8sUUFBUSxHQUFHO0FBQ3BELGNBQUksVUFBVTtBQUNkLGNBQUksT0FBTyxHQUFHLElBQUksSUFBSSxJQUFJLEdBQUcsR0FBRyxJQUFJLEVBQUU7QUFDdEMsY0FBSSxPQUFPLEdBQUcsSUFBSSxJQUFJLElBQUksR0FBRyxHQUFHLElBQUksRUFBRTtBQUN0QyxjQUFJLE9BQU87QUFBQSxRQUNiO0FBQ0EsWUFBSSxRQUFRO0FBQUEsTUFDZCxXQUFXLEtBQUssU0FBUyxnQkFBZ0I7QUFDdkMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQ1gsY0FBTSxRQUFRLEtBQUssU0FBUztBQUM1QixjQUFNLEtBQUssSUFBSSxZQUFZLEtBQUssRUFBRTtBQUNsQyxjQUFNLEtBQUssS0FBSztBQUNoQixjQUFNLEtBQUs7QUFDWCxZQUFJLFlBQVksS0FBSztBQUNyQixZQUFJLFNBQVMsR0FBRyxJQUFJLEtBQUssR0FBRyxHQUFHLElBQUksS0FBSyxHQUFHLElBQUksRUFBRTtBQUNqRCxZQUFJLFlBQVksUUFBUTtBQUN4QixZQUFJLFlBQVk7QUFDaEIsWUFBSSxlQUFlO0FBQ25CLFlBQUksU0FBUyxPQUFPLEdBQUcsR0FBRyxHQUFHLElBQUksR0FBRztBQUNwQyxZQUFJLFFBQVE7QUFBQSxNQUNkLFdBQVcsS0FBSyxTQUFTLGNBQWM7QUFDckMsWUFBSSxLQUFLO0FBRVQsY0FBTSxRQUFRLE9BQU8sV0FBVztBQUNoQyxZQUFJLGNBQWMsS0FBSztBQUN2QixZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxJQUFJLEVBQUU7QUFDMUIsWUFBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLElBQUksS0FBSztBQUM3QixZQUFJLE9BQU87QUFDWCxZQUFJLGNBQWM7QUFFbEIsWUFBSSxPQUFPO0FBQ1gsY0FBTSxRQUFRLEtBQUssU0FBUztBQUM1QixjQUFNLEtBQUssSUFBSSxZQUFZLEtBQUssRUFBRTtBQUNsQyxZQUFJLFlBQVksS0FBSztBQUNyQixZQUFJLFNBQVMsR0FBRyxJQUFJLEtBQUssSUFBSSxHQUFHLEdBQUcsSUFBSSxJQUFJLEtBQUssSUFBSSxFQUFFO0FBQ3RELFlBQUksWUFBWSxLQUFLLFVBQVUsUUFBUSxRQUFRLFFBQVEsTUFBTSxRQUFRO0FBQ3JFLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLE9BQU8sR0FBRyxHQUFHLEdBQUcsSUFBSSxHQUFHO0FBQ3BDLFlBQUksUUFBUTtBQUFBLE1BQ2QsV0FBVyxLQUFLLFNBQVMsV0FBVztBQUNsQyxZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWMsUUFBUTtBQUMxQixZQUFJLFlBQVk7QUFDaEIsY0FBTSxJQUFJLE9BQU8sV0FBVztBQUM1QixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQ3pCLFlBQUksT0FBTyxHQUFHLElBQUksR0FBRyxHQUFHLENBQUM7QUFDekIsWUFBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLElBQUksQ0FBQztBQUN6QixZQUFJLE9BQU8sR0FBRyxHQUFHLEdBQUcsSUFBSSxDQUFDO0FBQ3pCLFlBQUksT0FBTztBQUNYLFlBQUksUUFBUTtBQUFBLE1BQ2QsT0FBTztBQUVMO0FBQUEsVUFDRTtBQUFBLFVBQ0EsS0FBSztBQUFBLFVBQ0wsR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsT0FBTyxZQUFZLEtBQUssU0FBUztBQUFBLFVBQ2pDLEtBQUs7QUFBQSxVQUNMLEtBQUssWUFBWTtBQUFBLFVBQ2pCO0FBQUEsVUFDQTtBQUFBLFVBQ0EsS0FBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGdCQUNQLEtBQ0EsUUFDQSxTQUNBLFFBQ0EsV0FDQSxjQUNBLFdBQ0EsV0FDQSxNQUNNO0FBQ04sZUFBVyxVQUFVLFNBQVM7QUFDNUIsWUFBTSxXQUFXLE9BQU8sS0FBSyxDQUFDLE1BQU0sRUFBRSxpQkFBaUIsT0FBTyxFQUFFO0FBQ2hFLFVBQUksU0FBVTtBQUVkLFlBQU0sS0FBSyxZQUFZLFFBQVEsT0FBTyxLQUFLLE9BQU8sR0FBRztBQUNyRCxZQUFNLFNBQVMsaUJBQWlCLE9BQU8sTUFBTSxZQUFZO0FBQ3pELFlBQU0sVUFBVSxjQUFjLFFBQVEsVUFBVSxRQUFRLE9BQU8sT0FBTyxVQUFVLFFBQVEsT0FBTztBQUMvRixZQUFNLElBQUksT0FBTyxXQUFXO0FBRTVCLFVBQUksS0FBSztBQUdULFVBQUksY0FBYyxTQUFTLFFBQVEsTUFBTSxVQUFVLFFBQVEsU0FBUyxRQUFRO0FBQzVFLFVBQUksWUFBWSxTQUFTLE1BQU0sVUFBVSxJQUFJO0FBQzdDLFVBQUksWUFBWSxTQUFTLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN4QyxVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksR0FBRyxHQUFHLEdBQUcsR0FBRyxTQUFTLEtBQUssT0FBTyxLQUFLLElBQUksT0FBTyxDQUFDLElBQUksUUFBUSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDdkYsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZLENBQUMsQ0FBQztBQUdsQixVQUFJLGNBQWMsU0FBUyxRQUFRLE1BQU0sUUFBUTtBQUNqRCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLEdBQUcsSUFBSSxHQUFHLEdBQUcsQ0FBQztBQUN6QixVQUFJLE9BQU8sR0FBRyxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQ3pCLFVBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxJQUFJLENBQUM7QUFDekIsVUFBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLElBQUksQ0FBQztBQUN6QixVQUFJLE9BQU87QUFHWCxVQUFJLFVBQVUsV0FBVztBQUN2QixjQUFNLGFBQWEsU0FBUyxPQUFPLEtBQUssSUFBSSxPQUFPLENBQUMsSUFBSSxPQUFPO0FBQy9EO0FBQUEsVUFDRTtBQUFBLFVBQ0EsT0FBTztBQUFBLFVBQ1AsR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsT0FBTyxXQUFXO0FBQUEsVUFDbEIsU0FBUyxRQUFRLE1BQU0sUUFBUTtBQUFBLFVBQy9CLE9BQU8saUJBQWlCO0FBQUEsVUFDeEI7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBRUEsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGdCQUNQLEtBQ0EsUUFDQSxPQUNBLFdBQ0EsTUFDTTtBQUNOLFVBQU0sT0FBTyxJQUFJLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxHQUFHLFNBQVMsR0FBRyxDQUFDO0FBQ3ZELFFBQUksS0FBSztBQUVULFFBQUksTUFBTSxlQUFlLG9CQUFvQjtBQUMzQyxZQUFNLEtBQUssWUFBWSxRQUFRLEdBQUcsQ0FBQztBQUNuQyxZQUFNLEtBQUssWUFBWSxRQUFRLEdBQUcsQ0FBQztBQUNuQyxZQUFNLEtBQUssWUFBWSxRQUFRLEdBQUcsQ0FBQztBQUduQyxVQUFJLFlBQVksdUJBQXVCLE9BQU8sSUFBSTtBQUNsRCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUNyQixVQUFJLE9BQU8sR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUNyQixVQUFJLE9BQU8sR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUNyQixVQUFJLFVBQVU7QUFDZCxVQUFJLEtBQUs7QUFFVCxVQUFJLGNBQWMsc0JBQXNCLE9BQU8sSUFBSTtBQUNuRCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsVUFBSSxpQkFBaUIsQ0FBQyxPQUFPO0FBQzdCLFVBQUksT0FBTztBQUFBLElBQ2IsV0FBVyxNQUFNLGVBQWUsc0JBQXNCO0FBQ3BELFlBQU0sUUFBUSxZQUFZLFFBQVEsR0FBRyxDQUFDO0FBQ3RDLFlBQU0sU0FBUyxZQUFZLFFBQVEsR0FBRyxDQUFDO0FBQ3ZDLFlBQU0sUUFBUSxZQUFZLFFBQVEsR0FBRyxDQUFDO0FBQ3RDLFlBQU0sU0FBUyxZQUFZLFFBQVEsR0FBRyxDQUFDO0FBQ3ZDLFlBQU0sTUFBTSxPQUFPLFdBQVc7QUFFOUIsVUFBSSxjQUFjLFFBQVE7QUFDMUIsVUFBSSxjQUFjLE9BQU87QUFDekIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksV0FBVyxNQUFNLElBQUksS0FBSyxNQUFNLElBQUksS0FBSyxPQUFPLElBQUksTUFBTSxJQUFJLE1BQU0sR0FBRyxNQUFNLENBQUM7QUFFbEYsVUFBSSxjQUFjLFFBQVE7QUFDMUIsVUFBSSxXQUFXLE1BQU0sSUFBSSxLQUFLLE1BQU0sSUFBSSxLQUFLLE9BQU8sSUFBSSxNQUFNLElBQUksTUFBTSxHQUFHLE1BQU0sQ0FBQztBQUFBLElBQ3BGLFdBQVcsTUFBTSxlQUFlLHNCQUFzQjtBQUNwRCxZQUFNLE9BQU87QUFBQSxRQUNYLEVBQUUsS0FBSyxHQUFHLE9BQU8sUUFBUSxPQUFPO0FBQUEsUUFDaEMsRUFBRSxLQUFLLEdBQUcsT0FBTyxRQUFRLElBQUk7QUFBQSxRQUM3QixFQUFFLEtBQUssR0FBRyxPQUFPLFFBQVEsTUFBTTtBQUFBLE1BQ2pDO0FBQ0EsaUJBQVcsS0FBSyxNQUFNO0FBQ3BCLGNBQU0sTUFBTSxZQUFZLFFBQVEsRUFBRSxLQUFLLENBQUM7QUFDeEMsY0FBTSxNQUFNLFlBQVksUUFBUSxFQUFFLEtBQUssQ0FBQztBQUN4QyxZQUFJLFlBQVksRUFBRTtBQUNsQixZQUFJLGNBQWMsT0FBTztBQUN6QixZQUFJO0FBQUEsVUFDRixJQUFJLElBQUksT0FBTyxXQUFXO0FBQUEsVUFDMUIsSUFBSSxJQUFJLE9BQU8sV0FBVztBQUFBLFVBQzFCLE9BQU8sV0FBVztBQUFBLFVBQ2xCLElBQUksSUFBSSxJQUFJLElBQUksT0FBTyxXQUFXO0FBQUEsUUFDcEM7QUFBQSxNQUNGO0FBQUEsSUFDRixXQUFXLE1BQU0sZUFBZSxvQkFBb0I7QUFFbEQsWUFBTSxZQUFZO0FBQUEsUUFDaEIsWUFBWSxRQUFRLEtBQUssQ0FBQztBQUFBLFFBQzFCLFlBQVksUUFBUSxHQUFHLENBQUM7QUFBQSxRQUN4QixZQUFZLFFBQVEsR0FBRyxDQUFDO0FBQUEsUUFDeEIsWUFBWSxRQUFRLEtBQUssQ0FBQztBQUFBLE1BQzVCO0FBQ0EsWUFBTSxRQUFTLE9BQU8sT0FBUTtBQUM5QixZQUFNLFlBQVksVUFBVSxTQUFTO0FBQ3JDLFlBQU0sU0FBUyxRQUFRO0FBQ3ZCLFlBQU0sTUFBTSxLQUFLLElBQUksWUFBWSxHQUFHLEtBQUssTUFBTSxNQUFNLENBQUM7QUFDdEQsWUFBTSxTQUFTLFNBQVM7QUFDeEIsWUFBTSxLQUFLLFVBQVUsR0FBRyxFQUFFLEtBQUssVUFBVSxNQUFNLENBQUMsRUFBRSxJQUFJLFVBQVUsR0FBRyxFQUFFLEtBQUs7QUFDMUUsWUFBTSxLQUFLLFVBQVUsR0FBRyxFQUFFLEtBQUssVUFBVSxNQUFNLENBQUMsRUFBRSxJQUFJLFVBQVUsR0FBRyxFQUFFLEtBQUs7QUFFMUUsVUFBSSxZQUFZLFFBQVE7QUFDeEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLElBQUksSUFBSSxLQUFLLElBQUksR0FBRyxPQUFPLFdBQVcsSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbkUsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjLFFBQVE7QUFDMUIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUFBLElBQ2IsV0FBVyxNQUFNLGVBQWUscUJBQXFCO0FBQ25ELFlBQU0sU0FBUyxZQUFZLFFBQVEsR0FBRyxDQUFDO0FBQ3ZDLFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksZUFBZSxNQUFNLEtBQUssSUFBSSxPQUFPLENBQUMsSUFBSSxRQUFRO0FBQ3RELFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksT0FBTyxHQUFHLE9BQU8sR0FBRyxPQUFPLFdBQVcsTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2xFLFVBQUksT0FBTztBQUFBLElBQ2IsV0FBVyxNQUFNLGVBQWUsc0JBQXNCO0FBQ3BELFlBQU0sUUFBUSxZQUFZLFFBQVEsS0FBSyxDQUFDO0FBQ3hDLFlBQU0sTUFBTSxZQUFZLFFBQVEsS0FBSyxDQUFDO0FBQ3RDLFVBQUksY0FBYyxRQUFRO0FBQzFCLFVBQUksY0FBYyxPQUFPO0FBQ3pCLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVksQ0FBQyxJQUFJLENBQUMsQ0FBQztBQUN2QixVQUFJLGlCQUFpQixDQUFDLE9BQU87QUFDN0IsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLE1BQU0sR0FBRyxNQUFNLENBQUM7QUFDM0IsVUFBSSxPQUFPLElBQUksR0FBRyxJQUFJLENBQUM7QUFDdkIsVUFBSSxPQUFPO0FBQUEsSUFDYjtBQUVBLFFBQUksUUFBUTtBQUFBLEVBQ2Q7QUFFQSxXQUFTLGNBQ1AsS0FDQSxRQUNBLE9BQ0EsZ0JBQ007QUFDTixVQUFNLEVBQUUsT0FBTyxPQUFPLE9BQU8sTUFBTSxJQUFJO0FBQ3ZDLFFBQUksS0FBSztBQUNULFFBQUksWUFBWSxRQUFRO0FBQ3hCLFFBQUksU0FBUyxPQUFPLE9BQU8sT0FBTyxLQUFLO0FBRXZDLFFBQUksY0FBYyxRQUFRO0FBQzFCLFFBQUksWUFBWTtBQUNoQixRQUFJLFdBQVcsT0FBTyxPQUFPLE9BQU8sS0FBSztBQUd6QyxVQUFNLFVBQVU7QUFDaEIsUUFBSSxZQUFZLFFBQVE7QUFDeEIsUUFBSSxTQUFTLE9BQU8sT0FBTyxPQUFPLE9BQU87QUFFekMsUUFBSSxZQUFZLFFBQVE7QUFDeEIsUUFBSSxPQUFPO0FBQ1gsUUFBSSxZQUFZO0FBQ2hCLFFBQUksZUFBZTtBQUNuQixRQUFJLFNBQVMsT0FBTyxRQUFRLElBQUksUUFBUSxVQUFVLElBQUksR0FBRztBQUV6RCxRQUFJLFlBQVk7QUFDaEIsUUFBSSxZQUFZLFFBQVE7QUFDeEIsUUFBSSxTQUFTLEdBQUcsY0FBYyxJQUFJLFFBQVEsUUFBUSxJQUFJLFFBQVEsVUFBVSxJQUFJLEdBQUc7QUFFL0UsUUFBSSxRQUFRO0FBQUEsRUFDZDtBQUVBLFdBQVMsaUJBQ1AsS0FDQSxRQUNBLE9BQ0EsWUFDQSxZQUNBLE1BQ0EsbUJBQ007QUFDTixVQUFNLFNBQVMsTUFBTSxpQkFBaUIsUUFBUSxDQUFDLGNBQWMsQ0FBQyxNQUFNO0FBQ3BFLFVBQU0sT0FBTyxTQUNULEtBQUssSUFBSSxPQUFPLFdBQVcsTUFBTSxPQUFPLGFBQWEsS0FBSyxFQUFFLElBQzVELE9BQU8sV0FBVztBQUV0QixRQUFJLEtBQUs7QUFHVCxRQUFJLE1BQU0sWUFBWSxHQUFHO0FBQ3ZCLFVBQUksS0FBSztBQUNULFVBQUksWUFBWSxRQUFRO0FBQ3hCLFVBQUksY0FBYyxLQUFLLElBQUksTUFBTSxNQUFNLFlBQVksR0FBRztBQUN0RCxVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksTUFBTSxHQUFHLE1BQU0sR0FBRyxPQUFPLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNyRCxVQUFJLEtBQUs7QUFDVCxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBR0EsUUFBSSxNQUFNLFlBQVksR0FBRztBQUN2QixVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWMsUUFBUTtBQUMxQixVQUFJLGNBQWMsTUFBTTtBQUN4QixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLE1BQU0sR0FBRyxNQUFNLEdBQUcsUUFBUSxRQUFRLElBQUksTUFBTSxhQUFhLE9BQU8sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN0RixVQUFJLE9BQU87QUFDWCxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBR0EsUUFBSSxjQUFjLENBQUMsY0FBYyxDQUFDLE1BQU0sY0FBYztBQUNwRCxVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWMsUUFBUTtBQUMxQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLE1BQU0sR0FBRyxNQUFNLEdBQUcsT0FBTyxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDckQsVUFBSSxPQUFPO0FBQ1gsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUdBLFFBQUksWUFBWTtBQUNkLFVBQUksS0FBSztBQUNULFVBQUksY0FBYztBQUNsQixVQUFJLGFBQWE7QUFDakIsVUFBSSxnQkFBZ0I7QUFDcEIsVUFBSSxnQkFBZ0I7QUFDcEI7QUFBQSxRQUNFO0FBQUEsUUFDQSxNQUFNLElBQUk7QUFBQSxRQUNWLE1BQU07QUFBQSxRQUNOLE1BQU0sSUFBSTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsTUFBTSxJQUFJO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTjtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUNBLFVBQUksUUFBUTtBQUFBLElBQ2QsT0FBTztBQUNMO0FBQUEsUUFDRTtBQUFBLFFBQ0EsTUFBTSxJQUFJO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixNQUFNO0FBQUEsUUFDTjtBQUFBLFFBQ0EsTUFBTSxZQUFZLE9BQU8sUUFBUSxNQUFNLE1BQU0sSUFBSTtBQUFBLFFBQ2pELE1BQU07QUFBQSxRQUNOO0FBQUEsUUFDQTtBQUFBLFFBQ0EscUJBQXFCLE1BQU0saUJBQWlCO0FBQUEsTUFDOUM7QUFBQSxJQUNGO0FBRUEsUUFBSSxRQUFRO0FBQUEsRUFDZDtBQUVBLFdBQVMsa0JBQ1AsS0FDQSxRQUNBLE9BQ007QUFDTixRQUFJLEtBQUs7QUFDVCxRQUFJLGNBQWM7QUFDbEIsUUFBSSxZQUFZO0FBQ2hCLFFBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLGFBQVMsSUFBSSxHQUFHLElBQUksTUFBTSxRQUFRLEtBQUs7QUFDckMsZUFBUyxJQUFJLElBQUksR0FBRyxJQUFJLE1BQU0sUUFBUSxLQUFLO0FBQ3pDLGNBQU0sSUFBSSxNQUFNLENBQUM7QUFDakIsY0FBTSxJQUFJLE1BQU0sQ0FBQztBQUNqQixjQUFNLE9BQU8sS0FBSyxNQUFNLEVBQUUsTUFBTSxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUUsR0FBRztBQUNwRCxZQUFJLFFBQVEsS0FBSztBQUNmLGNBQUksVUFBVTtBQUNkLGNBQUksT0FBTyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ25CLGNBQUksT0FBTyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ25CLGNBQUksT0FBTztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUNBLFFBQUksUUFBUTtBQUFBLEVBQ2Q7OztBQ2w0QkEsTUFBTSxlQUF5QjtBQUFBLElBQzdCLGVBQWU7QUFBQSxJQUNmLGlCQUFpQixDQUFDO0FBQUEsSUFDbEIsWUFBWSxDQUFDO0FBQUEsSUFDYixtQkFBbUI7QUFBQSxJQUNuQixrQkFBa0I7QUFBQSxJQUNsQixPQUFPO0FBQUEsRUFDVDtBQUVBLE1BQU0sd0JBQThEO0FBQUEsSUFDbEUsRUFBRSxNQUFNLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDakMsRUFBRSxNQUFNLFVBQVUsT0FBTyxNQUFNO0FBQUEsSUFDL0IsRUFBRSxNQUFNLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDakMsRUFBRSxNQUFNLFlBQVksT0FBTyxNQUFNO0FBQUEsSUFDakMsRUFBRSxNQUFNLE9BQU8sT0FBTyxNQUFNO0FBQUEsSUFDNUIsRUFBRSxNQUFNLE9BQU8sT0FBTyxNQUFNO0FBQUEsSUFDNUIsRUFBRSxNQUFNLFdBQVcsT0FBTyxPQUFPO0FBQUEsRUFDbkM7QUFFQSxNQUFNLGlCQUFpQjtBQUFBLElBQ3JCLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxFQUNWO0FBRU8sTUFBTSxnQkFBTixNQUFvQjtBQUFBLElBQ2pCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBLGdCQUFnQjtBQUFBLElBQ2hCLGNBQWM7QUFBQSxJQUVkO0FBQUEsSUFDQSxTQUFxQjtBQUFBLElBQ3JCLE9BQW1CO0FBQUEsSUFDbkIsYUFBYTtBQUFBLElBQ2IsV0FBcUIsZ0JBQWdCLFlBQVk7QUFBQSxJQUVqRCxTQUF5QixDQUFDO0FBQUEsSUFDMUIsU0FBUztBQUFBLElBQ1QsWUFBWTtBQUFBLElBQ1osc0JBQXNCO0FBQUEsSUFDdEIsa0JBQWtCO0FBQUE7QUFBQSxJQUdsQixrQkFBaUM7QUFBQSxJQUNqQyxrQkFBaUM7QUFBQSxJQUNqQyxjQUFjO0FBQUEsSUFDZCxjQUFjO0FBQUEsSUFDZCxXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsSUFDWCxZQUFpRDtBQUFBO0FBQUEsSUFHakQsbUJBQW1CO0FBQUEsSUFDbkIsYUFBYTtBQUFBLElBQ2IsZUFBOEI7QUFBQSxJQUM5QixZQUFZO0FBQUE7QUFBQSxJQUdaLGVBQThCLENBQUM7QUFBQSxJQUMvQixpQkFBNkUsQ0FBQztBQUFBLElBQzlFLGVBQXVCLFFBQVE7QUFBQSxJQUMvQixvQkFBbUM7QUFBQSxJQUNuQyxvQkFBbUM7QUFBQSxJQUNuQyxtQkFBbUI7QUFBQSxJQUNuQixnQkFBZ0I7QUFBQTtBQUFBLElBR2hCLFFBQVE7QUFBQSxJQUNSLFNBQVM7QUFBQSxJQUNULE9BQU87QUFBQSxJQUNQLFNBQVM7QUFBQSxJQUNULHNCQUEyQztBQUFBO0FBQUEsSUFHM0MsV0FBVyxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ2xELFdBQVcsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUNsRCxhQUFhLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUN0RCxnQkFBZ0IsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUN0RCxtQkFBbUIsU0FBUyxlQUFlLGlCQUFpQjtBQUFBLElBQzVELGlCQUFpQixTQUFTLGVBQWUsbUJBQW1CO0FBQUEsSUFDNUQsaUJBQWlCLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDeEQsZUFBZSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ3BELG9CQUFvQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFDOUQscUJBQXFCLFNBQVMsZUFBZSwyQkFBMkI7QUFBQSxJQUV4RSxpQkFBaUIsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN4RCxpQkFBaUIsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN4RCxpQkFBaUIsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN4RCxrQkFBa0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBRTFELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFDNUMsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUV0RCxZQUFZLFFBQTJCO0FBQ3JDLFdBQUssU0FBUztBQUNkLFlBQU0sTUFBTSxPQUFPLFdBQVcsSUFBSTtBQUNsQyxVQUFJLENBQUMsS0FBSztBQUNSLGNBQU0sSUFBSSxNQUFNLHdDQUF3QztBQUFBLE1BQzFEO0FBQ0EsV0FBSyxNQUFNO0FBRVgsV0FBSyxRQUFRLFlBQVk7QUFBQSxRQUN2QixXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxnQkFBZ0I7QUFBQSxRQUNoQixvQkFBb0I7QUFBQSxNQUN0QixDQUFDO0FBRUQsV0FBSyxTQUFTLGNBQWMsT0FBTyxZQUFZLE9BQU8sY0FBYyxJQUFJLEdBQUcsR0FBRyxLQUFLO0FBRW5GLFdBQUssT0FBTztBQUNaLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssYUFBYTtBQUNsQixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLGFBQWE7QUFDbEIsV0FBSyxVQUFVLEdBQUcsS0FBSztBQUV2QixhQUFPLGlCQUFpQixVQUFVLEtBQUssWUFBWTtBQUduRCxXQUFLLEtBQUssWUFBWTtBQUd0QixXQUFLLFNBQVMsWUFBWSxJQUFJO0FBQzlCLFdBQUssUUFBUSxzQkFBc0IsS0FBSyxJQUFJO0FBQUEsSUFDOUM7QUFBQSxJQUVBLE1BQWMsY0FBNkI7QUFDekMsVUFBSTtBQUNGLGNBQU0sTUFBTSxNQUFNLFVBQTZCLG1CQUFtQixZQUFZO0FBQzlFLFlBQUksT0FBTyxPQUFPLFFBQVEsVUFBVTtBQUNsQyxnQkFBTSxXQUFXLElBQUksSUFBSSxPQUFPLElBQUksQ0FBQyxNQUFNLEVBQUUsRUFBRSxDQUFDO0FBQ2hELGdCQUFNLFlBQVksTUFBTSxRQUFRLElBQUksZUFBZSxJQUMvQyxJQUFJLGdCQUFnQixPQUFPLENBQUMsT0FBMkIsU0FBUyxJQUFJLEVBQUUsQ0FBQyxJQUN2RSxDQUFDO0FBQ0wsZ0JBQU0sT0FBTyxNQUFNLFFBQVEsSUFBSSxVQUFVLElBQ3JDLElBQUksV0FBVyxPQUFPLENBQUMsT0FBMkIsU0FBUyxJQUFJLEVBQUUsQ0FBQyxJQUNsRSxDQUFDO0FBQ0wsZ0JBQU0sU0FDSixPQUFPLElBQUksc0JBQXNCLFlBQ2pDLE9BQU8sU0FBUyxJQUFJLGlCQUFpQixLQUNyQyxJQUFJLHFCQUFxQixLQUN6QixJQUFJLG9CQUFvQixPQUFPLFNBQzNCLElBQUksb0JBQ0o7QUFFTixlQUFLLFdBQVc7QUFBQSxZQUNkLGVBQWU7QUFBQSxZQUNmLGlCQUFpQjtBQUFBLFlBQ2pCLFlBQVk7QUFBQSxZQUNaLG1CQUFtQjtBQUFBLFlBQ25CLGtCQUFrQixRQUFRLElBQUksZ0JBQWdCO0FBQUEsWUFDOUMsT0FBTyxRQUFRLElBQUksS0FBSztBQUFBLFVBQzFCO0FBQ0EsZUFBSyxtQkFBbUIsS0FBSyxTQUFTO0FBQ3RDLGVBQUssYUFBYSxVQUFVLE9BQU8sVUFBVSxLQUFLLGdCQUFnQjtBQUNsRSxjQUFJLEtBQUssU0FBUyxPQUFPO0FBQ3ZCLGlCQUFLLE1BQU0sU0FBUyxJQUFJO0FBQUEsVUFDMUI7QUFDQSxlQUFLLGlCQUFpQjtBQUN0QixlQUFLLFVBQVU7QUFBQSxRQUNqQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFFQSxXQUFLLHNCQUFzQixpQkFBaUIsT0FBTyxFQUFFLGlCQUFpQixLQUFLLGtCQUFrQixFQUFFLElBQUk7QUFBQSxRQUNqRyxZQUFZO0FBQUEsTUFDZCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsb0JBQThCO0FBQ3BDLGFBQU87QUFBQSxRQUNMLGVBQWU7QUFBQSxRQUNmLGlCQUFpQixDQUFDLEdBQUcsS0FBSyxTQUFTLGVBQWU7QUFBQSxRQUNsRCxZQUFZLENBQUMsR0FBRyxLQUFLLFNBQVMsVUFBVTtBQUFBLFFBQ3hDLG1CQUFtQixLQUFLO0FBQUEsUUFDeEIsa0JBQWtCLEtBQUs7QUFBQSxRQUN2QixPQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsTUFDNUI7QUFBQSxJQUNGO0FBQUEsSUFFUSxjQUFvQjtBQUMxQixXQUFLLFdBQVcsS0FBSyxrQkFBa0I7QUFDdkMsV0FBSyxVQUFVLG1CQUFtQixLQUFLLFFBQVE7QUFBQSxJQUNqRDtBQUFBLElBRVEsZUFBZTtBQUFBLElBRXZCLE1BQWMsc0JBQXFDO0FBQ2pELFVBQUksQ0FBQyxLQUFLLGVBQWU7QUFDdkIsYUFBSyxnQkFBZ0I7QUFDckIsY0FBTSxLQUFLLE1BQU0sT0FBTztBQUFBLE1BQzFCO0FBQ0EsVUFBSSxDQUFDLEtBQUssZUFBZSxDQUFDLEtBQUssY0FBYztBQUMzQyxhQUFLLGVBQWU7QUFDcEIsY0FBTSxLQUFLLE1BQU0sS0FBSztBQUFBLFVBQ3BCLEtBQUs7QUFBQSxVQUNMLFFBQVE7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxRQUNULENBQUM7QUFDRCxhQUFLLGNBQWM7QUFDbkIsYUFBSyxlQUFlO0FBQ3BCLFlBQUksQ0FBQyxLQUFLLE1BQU0sUUFBUSxHQUFHO0FBQ3pCLGVBQUssTUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsUUFDckU7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsUUFBUSxLQUFxRTtBQUNuRixVQUFJLENBQUMsS0FBSyxpQkFBaUIsQ0FBQyxLQUFLLGVBQWUsS0FBSyxNQUFNLFFBQVEsRUFBRztBQUN0RSxXQUFLLE1BQU0sUUFBUSxHQUFHO0FBQUEsSUFDeEI7QUFBQSxJQUVRLFNBQWU7QUFFckIsWUFBTSxXQUFXLE9BQU8sYUFBYSxtQkFBbUIsRUFBRTtBQUMxRCxZQUFNLGVBQWUsU0FBUyxlQUFlLHFCQUFxQjtBQUNsRSxVQUFJLGdCQUFnQixVQUFVO0FBQzVCLHFCQUFhLGNBQ1g7QUFBQSxNQUNKO0FBRUEsZUFBUyxlQUFlLFdBQVcsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3BFLGFBQUssS0FBSyxvQkFBb0I7QUFDOUIsYUFBSyxRQUFRLE9BQU87QUFDcEIsYUFBSyxjQUFjLENBQUM7QUFBQSxNQUN0QixDQUFDO0FBRUQsZUFBUyxlQUFlLG1CQUFtQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDNUUsYUFBSyxLQUFLLG9CQUFvQjtBQUM5QixhQUFLLFFBQVEsT0FBTztBQUNwQixhQUFLLFlBQVk7QUFBQSxNQUNuQixDQUFDO0FBRUQsV0FBSyxTQUFTLGlCQUFpQixTQUFTLE1BQU07QUFDNUMsYUFBSyxLQUFLLG9CQUFvQjtBQUM5QixhQUFLLFFBQVEsT0FBTztBQUNwQixZQUFJLEtBQUssU0FBUyxZQUFZO0FBQzVCLGVBQUssZUFBZSxPQUFPLEtBQUssVUFBVSxDQUFDO0FBQUEsUUFDN0M7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxhQUFLLEtBQUssb0JBQW9CO0FBQzlCLGFBQUssWUFBWTtBQUFBLE1BQ25CLENBQUM7QUFFRCxXQUFLLGFBQWEsaUJBQWlCLFNBQVMsTUFBTTtBQUNoRCxhQUFLLEtBQUssb0JBQW9CO0FBQzlCLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssbUJBQW1CLENBQUMsS0FBSztBQUM5QixhQUFLLGFBQWEsVUFBVSxPQUFPLFVBQVUsS0FBSyxnQkFBZ0I7QUFDbEUsYUFBSyxZQUFZO0FBQUEsTUFDbkIsQ0FBQztBQUVELGVBQVMsZUFBZSxZQUFZLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNyRSxhQUFLLEtBQUssb0JBQW9CO0FBQzlCLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkIsQ0FBQztBQUVELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGFBQUssS0FBSyxvQkFBb0I7QUFDOUIsYUFBSyxNQUFNLFdBQVc7QUFDdEIsYUFBSyxpQkFBaUI7QUFDdEIsWUFBSSxDQUFDLEtBQUssTUFBTSxRQUFRLEdBQUc7QUFDekIsZUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFDbkUsZUFBSyxRQUFRLE9BQU87QUFBQSxRQUN0QjtBQUNBLGFBQUssWUFBWTtBQUFBLE1BQ25CLENBQUM7QUFFRCxlQUFTLGVBQWUsY0FBYyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDdkUsYUFBSyxLQUFLLG9CQUFvQjtBQUM5QixhQUFLLFFBQVEsT0FBTztBQUNwQixhQUFLLGVBQWUsVUFBVSxPQUFPLFNBQVM7QUFBQSxNQUNoRCxDQUFDO0FBRUQsZUFBUyxlQUFlLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDekUsYUFBSyxLQUFLLG9CQUFvQjtBQUM5QixhQUFLLFFBQVEsT0FBTztBQUNwQixhQUFLLGVBQWUsVUFBVSxPQUFPLFNBQVM7QUFDOUMsWUFBSSxLQUFLLGFBQWEsSUFBSSxPQUFPLFFBQVE7QUFDdkMsZUFBSyxjQUFjLEtBQUssYUFBYSxDQUFDO0FBQUEsUUFDeEMsT0FBTztBQUNMLGVBQUssWUFBWTtBQUFBLFFBQ25CO0FBQUEsTUFDRixDQUFDO0FBRUQsZUFBUyxlQUFlLGtCQUFrQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDM0UsYUFBSyxLQUFLLG9CQUFvQjtBQUM5QixhQUFLLFFBQVEsT0FBTztBQUNwQixhQUFLLGVBQWUsVUFBVSxPQUFPLFNBQVM7QUFDOUMsYUFBSyxVQUFVLEtBQUssWUFBWSxLQUFLO0FBQUEsTUFDdkMsQ0FBQztBQUVELGVBQVMsZUFBZSxrQkFBa0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzNFLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssZ0JBQWdCLFVBQVUsT0FBTyxTQUFTO0FBQUEsTUFDakQsQ0FBQztBQUVELGVBQVMsZUFBZSxrQkFBa0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzNFLGFBQUssS0FBSyxvQkFBb0I7QUFDOUIsYUFBSyxRQUFRLE9BQU87QUFDcEIsYUFBSyxnQkFBZ0IsVUFBVSxPQUFPLFNBQVM7QUFDL0MsYUFBSyxZQUFZO0FBQUEsTUFDbkIsQ0FBQztBQUdELGVBQVMsZUFBZSxlQUFlLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN4RSxhQUFLLFFBQVEsT0FBTztBQUNwQixhQUFLLHNCQUFzQjtBQUFBLE1BQzdCLENBQUM7QUFFRCxlQUFTLGVBQWUsZUFBZSxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDeEUsYUFBSyxRQUFRLE1BQU07QUFDbkIsYUFBSyxzQkFBc0I7QUFBQSxNQUM3QixDQUFDO0FBRUQsZUFBUyxlQUFlLGNBQWMsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZFLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssZUFBZSxDQUFDO0FBQ3JCLGFBQUssb0JBQW9CO0FBQ3pCLGFBQUssdUJBQXVCO0FBQUEsTUFDOUIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLHNCQUE0QjtBQUNsQyxXQUFLLGtCQUFrQixZQUFZO0FBQ25DLGlCQUFXLFNBQVMsZ0JBQWdCO0FBQ2xDLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLFlBQVksWUFBWSxVQUFVLEtBQUssZUFBZSxjQUFjO0FBQ3hFLFlBQUksTUFBTSxrQkFBa0I7QUFDNUIsWUFBSSxRQUFRLGNBQWMsS0FBSztBQUMvQixZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZUFBSyxRQUFRLE9BQU87QUFDcEIsZUFBSyxlQUFlO0FBQ3BCLHFCQUFXLFNBQVMsTUFBTSxLQUFLLEtBQUssa0JBQWtCLFFBQVEsR0FBRztBQUMvRCxrQkFBTSxVQUFVLE9BQU8sVUFBVTtBQUFBLFVBQ25DO0FBQ0EsY0FBSSxVQUFVLElBQUksVUFBVTtBQUM1QixjQUFJLEtBQUssbUJBQW1CO0FBQzFCLGtCQUFNLE9BQU8sS0FBSyxhQUFhLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxLQUFLLGlCQUFpQjtBQUMxRSxnQkFBSSxNQUFNO0FBQ1IsbUJBQUssUUFBUTtBQUNiLG1CQUFLLHVCQUF1QjtBQUFBLFlBQzlCO0FBQUEsVUFDRjtBQUFBLFFBQ0YsQ0FBQztBQUNELGFBQUssa0JBQWtCLFlBQVksR0FBRztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFlBQU0sUUFBUSxLQUFLLE1BQU0sUUFBUTtBQUNqQyxXQUFLLFFBQVEsY0FBYyxRQUFRLFFBQVE7QUFDM0MsV0FBSyxRQUFRLFVBQVUsT0FBTyxVQUFVLENBQUMsS0FBSztBQUFBLElBQ2hEO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLGNBQU0sTUFBTSxFQUFFLElBQUksWUFBWTtBQUM5QixZQUFJLFFBQVEsT0FBTyxLQUFLLFNBQVMsWUFBWTtBQUMzQyxlQUFLLFlBQVk7QUFBQSxRQUNuQixXQUFXLFFBQVEsS0FBSztBQUN0QixlQUFLLG1CQUFtQixDQUFDLEtBQUs7QUFDOUIsZUFBSyxhQUFhLFVBQVUsT0FBTyxVQUFVLEtBQUssZ0JBQWdCO0FBQ2xFLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGVBQUssWUFBWTtBQUFBLFFBQ25CLFdBQVcsUUFBUSxPQUFPLEtBQUssU0FBUyxXQUFXO0FBQ2pELGVBQUssc0JBQXNCO0FBQUEsUUFDN0IsV0FBVyxRQUFRLEtBQUs7QUFDdEIsZUFBSyxNQUFNLFdBQVc7QUFDdEIsZUFBSyxpQkFBaUI7QUFDdEIsZUFBSyxZQUFZO0FBQUEsUUFDbkIsV0FBVyxRQUFRLFVBQVU7QUFDM0IsY0FBSSxLQUFLLGdCQUFnQixVQUFVLFNBQVMsU0FBUyxHQUFHO0FBQ3RELGlCQUFLLGdCQUFnQixVQUFVLE9BQU8sU0FBUztBQUFBLFVBQ2pELFdBQVcsS0FBSyxlQUFlLFVBQVUsU0FBUyxTQUFTLEdBQUc7QUFDNUQsaUJBQUssZUFBZSxVQUFVLE9BQU8sU0FBUztBQUFBLFVBQ2hELE9BQU87QUFDTCxpQkFBSyxnQkFBZ0I7QUFBQSxVQUN2QjtBQUFBLFFBQ0Y7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxjQUFjLFdBQVcsR0FBUztBQUN2QyxXQUFLLFNBQVM7QUFDZCxXQUFLLE9BQU87QUFDWixXQUFLLGVBQWUsVUFBVSxPQUFPLFNBQVM7QUFDOUMsV0FBSyxnQkFBZ0IsVUFBVSxPQUFPLFNBQVM7QUFDL0MsV0FBSyxlQUFlLFVBQVUsT0FBTyxTQUFTO0FBQzlDLFdBQUssYUFBYSxVQUFVLE9BQU8sU0FBUztBQUM1QyxXQUFLLFFBQVEsTUFBTSxVQUFVO0FBQzdCLFdBQUssU0FBUyxNQUFNLFVBQVU7QUFFOUIsWUFBTSxVQUFVLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxRQUFRLENBQUM7QUFDakUsWUFBTSxnQkFBZ0IsVUFBVSxLQUFLLENBQUMsS0FBSyxTQUFTLFdBQVcsU0FBUyxPQUFPLE9BQU8sRUFBRSxFQUFFO0FBQzFGLFdBQUssVUFBVSxTQUFTLGFBQWE7QUFBQSxJQUN2QztBQUFBLElBRU8sY0FBb0I7QUFDekIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxPQUFPO0FBQ1osV0FBSyxlQUFlLFVBQVUsT0FBTyxTQUFTO0FBQzlDLFdBQUssZUFBZSxVQUFVLE9BQU8sU0FBUztBQUM5QyxXQUFLLGVBQWUsVUFBVSxPQUFPLFNBQVM7QUFDOUMsV0FBSyxnQkFBZ0IsVUFBVSxPQUFPLFNBQVM7QUFDL0MsV0FBSyxpQkFBaUIsVUFBVSxPQUFPLFNBQVM7QUFDaEQsV0FBSyxhQUFhLFVBQVUsSUFBSSxTQUFTO0FBQ3pDLFdBQUssUUFBUSxNQUFNLFVBQVU7QUFDN0IsV0FBSyxTQUFTLE1BQU0sVUFBVTtBQUU5QixXQUFLLGFBQWE7QUFDbEIsVUFBSSxLQUFLLGFBQWEsV0FBVyxHQUFHO0FBQ2xDLGFBQUssa0JBQWtCLENBQUM7QUFBQSxNQUMxQixPQUFPO0FBQ0wsYUFBSyx1QkFBdUI7QUFBQSxNQUM5QjtBQUNBLFdBQUssVUFBVTtBQUNmLFdBQUssdUJBQXVCO0FBQUEsSUFDOUI7QUFBQSxJQUVRLFVBQVUsT0FBZSxnQkFBK0I7QUFDOUQsV0FBSyxhQUFhO0FBQ2xCLFlBQU0sUUFBUSxPQUFPLEtBQUs7QUFDMUIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxZQUFZO0FBQ2pCLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssYUFBYTtBQUNsQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxZQUFZO0FBRWpCLFdBQUssYUFBYTtBQUVsQixXQUFLLFNBQVMsTUFBTSxPQUFPLElBQUksQ0FBQyxTQUFTO0FBQUEsUUFDdkM7QUFBQSxRQUNBLEdBQUc7QUFBQSxRQUNILEdBQUc7QUFBQSxRQUNILE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLGNBQWM7QUFBQSxRQUNkLFNBQVM7QUFBQSxRQUNULFNBQVM7QUFBQSxRQUNULFVBQVUsSUFBSTtBQUFBLFFBQ2QsV0FBVztBQUFBLFFBQ1gsWUFBWTtBQUFBLFFBQ1osWUFBWTtBQUFBLFFBQ1osYUFBYTtBQUFBLFFBQ2IsYUFBYTtBQUFBLFFBQ2IsY0FBYztBQUFBLFFBQ2QsY0FBYztBQUFBLFFBQ2QsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLE1BQ2IsRUFBRTtBQUVGLFdBQUssaUJBQWlCLElBQUk7QUFDMUIsV0FBSyxVQUFVO0FBQ2YsV0FBSyxxQkFBcUI7QUFFMUIsVUFBSSxnQkFBZ0I7QUFDbEIsYUFBSyxlQUFlLEtBQUs7QUFBQSxNQUMzQjtBQUNBLFVBQUksQ0FBQyxLQUFLLFNBQVMsV0FBVyxTQUFTLE1BQU0sRUFBRSxHQUFHO0FBQ2hELGFBQUssU0FBUyxXQUFXLEtBQUssTUFBTSxFQUFFO0FBQ3RDLGFBQUssWUFBWTtBQUFBLE1BQ25CO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxPQUFzQztBQUMzRCxlQUFTLGVBQWUsY0FBYyxFQUFHLGNBQWMsUUFBUSxNQUFNLFFBQVEsQ0FBQyxTQUFNLE1BQU0sT0FBTztBQUNqRyxlQUFTLGVBQWUsZUFBZSxFQUFHLGNBQWMsTUFBTTtBQUM5RCxlQUFTLGVBQWUsaUJBQWlCLEVBQUcsY0FBYyxNQUFNO0FBQ2hFLGVBQVMsZUFBZSxvQkFBb0IsRUFBRyxjQUFjLHFCQUFrQixNQUFNLFVBQVU7QUFDL0YsZUFBUyxlQUFlLGlCQUFpQixFQUFHLGNBQWMsTUFBTTtBQUNoRSxXQUFLLGVBQWUsVUFBVSxJQUFJLFNBQVM7QUFBQSxJQUM3QztBQUFBLElBRVEsaUJBQXVCO0FBQzdCLFlBQU0sUUFBUSxPQUFPLEtBQUssVUFBVTtBQUNwQyxlQUFTLGVBQWUsZUFBZSxFQUFHLGNBQWMsR0FBRyxNQUFNLE9BQU87QUFDeEUsZUFBUyxlQUFlLFdBQVcsRUFBRyxjQUFjLE1BQU07QUFDMUQsZUFBUyxlQUFlLGlCQUFpQixFQUFHLGNBQWMsTUFBTTtBQUNoRSxZQUFNLFVBQVUsU0FBUyxlQUFlLGdCQUFnQjtBQUN4RCxjQUFRLGNBQWMsS0FBSyxhQUFhLElBQUksT0FBTyxTQUFTLHNCQUFpQjtBQUM3RSxXQUFLLGVBQWUsVUFBVSxJQUFJLFNBQVM7QUFBQSxJQUM3QztBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFlBQU0sT0FBTyxTQUFTLGVBQWUsWUFBWTtBQUNqRCxXQUFLLFlBQVk7QUFDakIsaUJBQVcsT0FBTyxRQUFRO0FBQ3hCLGNBQU0sT0FBTyxLQUFLLFNBQVMsZ0JBQWdCLFNBQVMsSUFBSSxFQUFFO0FBQzFELGNBQU0sWUFBWSxLQUFLLFNBQVMsY0FBYyxLQUFLLGVBQWUsSUFBSTtBQUN0RSxjQUFNLE9BQU8sU0FBUyxjQUFjLFFBQVE7QUFDNUMsYUFBSyxZQUFZLGdCQUFnQixPQUFPLFVBQVUsT0FBTyxZQUFZLGFBQWE7QUFDbEYsYUFBSyxZQUFZO0FBQUE7QUFBQSxtQkFFSixJQUFJLFFBQVEsQ0FBQyxTQUFNLElBQUksY0FBYztBQUFBLDRDQUNaLE9BQU8sZ0JBQVcsTUFBTTtBQUFBO0FBQUEsdUNBRTdCLElBQUksT0FBTztBQUFBLHdDQUNWLElBQUksVUFBVTtBQUFBO0FBRWhELGFBQUssaUJBQWlCLFNBQVMsTUFBTTtBQUNuQyxlQUFLLEtBQUssb0JBQW9CO0FBQzlCLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGVBQUssY0FBYyxJQUFJLEtBQUs7QUFBQSxRQUM5QixDQUFDO0FBQ0QsYUFBSyxZQUFZLElBQUk7QUFBQSxNQUN2QjtBQUNBLFdBQUssZ0JBQWdCLFVBQVUsSUFBSSxTQUFTO0FBQUEsSUFDOUM7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFVBQUksS0FBSyxTQUFTLFdBQVc7QUFDM0IsYUFBSyxTQUFTLGNBQWM7QUFDNUIsYUFBSyxTQUFTLGNBQWM7QUFDNUIsYUFBSyxXQUFXLGNBQWM7QUFBQSxNQUNoQyxPQUFPO0FBQ0wsY0FBTSxRQUFRLE9BQU8sS0FBSyxVQUFVO0FBQ3BDLGFBQUssU0FBUyxjQUFjLElBQUksTUFBTSxRQUFRLENBQUMsS0FBSyxPQUFPLE1BQU07QUFDakUsYUFBSyxTQUFTLGNBQWMsTUFBTTtBQUNsQyxhQUFLLFdBQVcsY0FBYyxNQUFNO0FBQUEsTUFDdEM7QUFFQSxXQUFLLGNBQWMsWUFBWTtBQUMvQixpQkFBVyxPQUFPLFFBQVE7QUFDeEIsY0FBTSxNQUFNLFNBQVMsY0FBYyxNQUFNO0FBQ3pDLGNBQU0sT0FBTyxLQUFLLFNBQVMsZ0JBQWdCLFNBQVMsSUFBSSxFQUFFO0FBQzFELGNBQU0sU0FBUyxLQUFLLFNBQVMsY0FBYyxLQUFLLGVBQWUsSUFBSTtBQUNuRSxZQUFJLFlBQVksY0FBYyxTQUFTLFlBQVksT0FBTyxVQUFVO0FBQ3BFLFlBQUksUUFBUSxHQUFHLElBQUksT0FBTyxHQUFHLE9BQU8sZ0JBQWdCLEVBQUU7QUFDdEQsYUFBSyxjQUFjLFlBQVksR0FBRztBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLElBRVEsdUJBQTZCO0FBQ25DLFlBQU0sYUFBYSxLQUFLLGlCQUFpQixVQUFVLFNBQVMsU0FBUztBQUNyRSxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssU0FBUyxjQUFjLEtBQUssUUFBUTtBQUN4RSxhQUFLLGlCQUFpQixVQUFVLE9BQU8sU0FBUztBQUNoRCxZQUFJLFdBQVksTUFBSyxhQUFhO0FBQ2xDO0FBQUEsTUFDRjtBQUVBLFlBQU0sUUFBUSxPQUFPLEtBQUssVUFBVTtBQUNwQyxZQUFNLGNBQWMsS0FBSyxPQUFPLE9BQU8sQ0FBQyxNQUFNLEVBQUUsaUJBQWlCLElBQUksRUFBRTtBQUV2RSxVQUFJLE1BQU0saUJBQWlCLGNBQWMsTUFBTSxjQUFjLFFBQVE7QUFDbkUsYUFBSyxlQUFlLGNBQWMsUUFBUSxjQUFjLENBQUMsSUFBSSxNQUFNLGNBQWMsTUFBTTtBQUN2RixhQUFLLGVBQWUsWUFBWSxNQUFNLGNBQWMsV0FBVztBQUMvRCxhQUFLLGlCQUFpQixVQUFVLElBQUksU0FBUztBQUFBLE1BQy9DLFdBQVcsZ0JBQWdCLEdBQUc7QUFDNUIsYUFBSyxlQUFlLGNBQWMsVUFBVSxNQUFNLFFBQVEsQ0FBQztBQUMzRCxhQUFLLGVBQWUsWUFBWSxXQUFXLE1BQU0sT0FBTyxjQUFjLE1BQU0sU0FBUztBQUNyRixhQUFLLGlCQUFpQixVQUFVLElBQUksU0FBUztBQUFBLE1BQy9DLE9BQU87QUFDTCxhQUFLLGlCQUFpQixVQUFVLE9BQU8sU0FBUztBQUFBLE1BQ2xEO0FBRUEsWUFBTSxZQUFZLEtBQUssaUJBQWlCLFVBQVUsU0FBUyxTQUFTO0FBQ3BFLFVBQUksZUFBZSxXQUFXO0FBQzVCLGFBQUssYUFBYTtBQUFBLE1BQ3BCO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBb0I7QUFDMUIsVUFBSSxLQUFLLFNBQVMsY0FBYyxLQUFLLE9BQVE7QUFDN0MsWUFBTSxRQUFRLE9BQU8sS0FBSyxVQUFVO0FBQ3BDLFlBQU0sYUFBYSxNQUFNLFFBQVE7QUFBQSxRQUMvQixDQUFDLE1BQU0sQ0FBQyxLQUFLLE9BQU8sS0FBSyxDQUFDLE1BQU0sRUFBRSxpQkFBaUIsRUFBRSxFQUFFO0FBQUEsTUFDekQ7QUFDQSxVQUFJLENBQUMsV0FBWTtBQUNqQixXQUFLLGVBQWUsV0FBVztBQUMvQixXQUFLLFlBQVk7QUFDakIsV0FBSyxhQUFhO0FBR2xCLFlBQU0sZ0JBQWdCLEtBQUssT0FBTztBQUFBLFFBQ2hDLENBQUMsTUFBTSxFQUFFLGlCQUFpQixRQUFRLEVBQUUsSUFBSSxRQUFRLFdBQVc7QUFBQSxNQUM3RDtBQUNBLFVBQUksZUFBZTtBQUNqQixhQUFLLGtCQUFrQixjQUFjLElBQUk7QUFBQSxNQUMzQztBQUNBLFdBQUssUUFBUSxNQUFNO0FBQUEsSUFDckI7QUFBQSxJQUVRLGVBQWUsTUFBWTtBQUNqQyxZQUFNLE9BQU8sS0FBSyxPQUFPO0FBQ3pCLFlBQU0sSUFBSSxPQUFPLEtBQUssY0FBYyxPQUFPO0FBQzNDLFlBQU0sSUFBSSxPQUFPLEtBQUssZUFBZSxPQUFPLGNBQWM7QUFDMUQsWUFBTSxNQUFNLEtBQUssSUFBSSxPQUFPLG9CQUFvQixHQUFHLENBQUM7QUFFcEQsV0FBSyxPQUFPLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLElBQUksR0FBRyxDQUFDO0FBQ25ELFdBQUssT0FBTyxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLEdBQUcsQ0FBQztBQUNwRCxXQUFLLElBQUksYUFBYSxLQUFLLEdBQUcsR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUUxQyxZQUFNLFFBQVEsT0FBTyxLQUFLLFVBQVU7QUFDcEMsV0FBSyxTQUFTLGNBQWMsR0FBRyxHQUFHLE1BQU0sTUFBTSxNQUFNLE1BQU0sS0FBSyxTQUFTLFNBQVM7QUFDakYsV0FBSyxpQkFBaUIsS0FBSztBQUMzQixXQUFLLHFCQUFxQjtBQUMxQixXQUFLLHVCQUF1QjtBQUFBLElBQzlCO0FBQUEsSUFFUSxpQkFBaUIsZUFBOEI7QUFDckQsWUFBTSxFQUFFLE9BQU8sT0FBTyxPQUFPLE9BQU8sV0FBVyxJQUFJLEtBQUs7QUFDeEQsWUFBTSxVQUFVO0FBQ2hCLFlBQU0sU0FBUyxRQUFRO0FBQ3ZCLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxRQUFRLE9BQU87QUFDM0MsWUFBTSxRQUFRLEtBQUssT0FBTztBQUUxQixlQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFNLElBQUksS0FBSyxPQUFPLENBQUM7QUFDdkIsWUFBSSxZQUFZO0FBQ2QsZ0JBQU0sUUFBUSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUs7QUFDdkMsWUFBRSxRQUFRLFFBQVEsU0FBUyxJQUFJO0FBQy9CLFlBQUUsUUFBUSxTQUFTLFNBQVM7QUFBQSxRQUM5QixPQUFPO0FBQ0wsZ0JBQU0sT0FBTyxRQUFRLElBQUksSUFBSTtBQUM3QixnQkFBTSxPQUFPLEtBQUssS0FBSyxRQUFRLElBQUk7QUFDbkMsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZ0JBQU0sSUFBSSxLQUFLLE1BQU0sSUFBSSxJQUFJO0FBQzdCLFlBQUUsUUFBUSxRQUFTLFFBQVEsUUFBUyxJQUFJO0FBQ3hDLFlBQUUsUUFBUSxTQUFVLFNBQVMsUUFBUyxJQUFJO0FBQUEsUUFDNUM7QUFFQSxZQUFJLEVBQUUsY0FBYztBQUNsQixnQkFBTSxTQUFTLE9BQU8sS0FBSyxVQUFVLEVBQUUsUUFBUSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRSxZQUFZO0FBQ2xGLGNBQUksUUFBUTtBQUNWLGtCQUFNLEtBQUssWUFBWSxLQUFLLFFBQVEsT0FBTyxLQUFLLE9BQU8sR0FBRztBQUMxRCxjQUFFLElBQUksR0FBRztBQUNULGNBQUUsSUFBSSxHQUFHO0FBQUEsVUFDWDtBQUFBLFFBQ0YsV0FBVyxpQkFBa0IsQ0FBQyxFQUFFLGFBQWEsRUFBRSxJQUFJLE9BQU8sS0FBSyxpQkFBa0I7QUFDL0UsWUFBRSxJQUFJLEVBQUU7QUFDUixZQUFFLElBQUksRUFBRTtBQUFBLFFBQ1Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsdUJBQTZCO0FBQ25DLFlBQU0sRUFBRSxPQUFPLE9BQU8sT0FBTyxPQUFPLFdBQVcsSUFBSSxLQUFLO0FBQ3hELFlBQU0sVUFBVTtBQUNoQixZQUFNLFNBQVMsUUFBUTtBQUN2QixZQUFNLFNBQVMsS0FBSyxJQUFJLElBQUksUUFBUSxPQUFPO0FBQzNDLFlBQU0sUUFBUSxzQkFBc0I7QUFFcEMsV0FBSyxpQkFBaUIsc0JBQXNCLElBQUksQ0FBQyxPQUFPLE1BQU07QUFDNUQsWUFBSSxZQUFZO0FBQ2QsZ0JBQU0sUUFBUSxRQUFRO0FBQ3RCLGlCQUFPO0FBQUEsWUFDTCxHQUFHO0FBQUEsWUFDSCxHQUFHLFFBQVEsU0FBUyxJQUFJO0FBQUEsWUFDeEIsR0FBRyxTQUFTLFNBQVM7QUFBQSxVQUN2QjtBQUFBLFFBQ0YsT0FBTztBQUNMLGdCQUFNLE9BQU87QUFDYixnQkFBTSxPQUFPLEtBQUssS0FBSyxRQUFRLElBQUk7QUFDbkMsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZ0JBQU0sSUFBSSxLQUFLLE1BQU0sSUFBSSxJQUFJO0FBQzdCLGlCQUFPO0FBQUEsWUFDTCxHQUFHO0FBQUEsWUFDSCxHQUFHLFFBQVMsUUFBUSxRQUFTLElBQUk7QUFBQSxZQUNqQyxHQUFHLFNBQVUsU0FBUyxRQUFTLElBQUk7QUFBQSxVQUNyQztBQUFBLFFBQ0Y7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSx5QkFBK0I7QUFDckMsaUJBQVcsUUFBUSxLQUFLLGNBQWM7QUFDcEMsWUFBSSxLQUFLLE9BQU8sS0FBSyxrQkFBbUI7QUFDeEMsY0FBTSxLQUFLLFlBQVksS0FBSyxRQUFRLEtBQUssS0FBSyxLQUFLLEdBQUc7QUFDdEQsYUFBSyxJQUFJLEdBQUc7QUFDWixhQUFLLElBQUksR0FBRztBQUFBLE1BQ2Q7QUFBQSxJQUNGO0FBQUEsSUFFUSxrQkFBa0IsS0FBbUI7QUFDM0MsWUFBTSxTQUFTLGdCQUFnQixNQUFNLGdCQUFnQixNQUFNO0FBQzNELFdBQUssZUFBZSxPQUFPLE1BQU0sSUFBSSxDQUFDLFNBQVM7QUFDN0MsY0FBTSxLQUFLLFlBQVksS0FBSyxRQUFRLEtBQUssS0FBSyxLQUFLLEdBQUc7QUFDdEQsZUFBTztBQUFBLFVBQ0wsR0FBRztBQUFBLFVBQ0gsSUFBSSxNQUFNLEtBQUssZUFBZTtBQUFBLFVBQzlCLEdBQUcsR0FBRztBQUFBLFVBQ04sR0FBRyxHQUFHO0FBQUEsVUFDTixXQUFXO0FBQUEsUUFDYjtBQUFBLE1BQ0YsQ0FBQztBQUNELFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssdUJBQXVCO0FBQUEsSUFDOUI7QUFBQSxJQUVRLHdCQUE4QjtBQUNwQyxXQUFLLG9CQUFvQixLQUFLLG1CQUFtQixLQUFLLGdCQUFnQjtBQUN0RSxXQUFLLGtCQUFrQixLQUFLLGdCQUFnQjtBQUFBLElBQzlDO0FBQUEsSUFFUSx3QkFBOEI7QUFDcEMsVUFBSSxDQUFDLEtBQUssa0JBQW1CO0FBQzdCLFlBQU0sT0FBTyxLQUFLLGFBQWEsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEtBQUssaUJBQWlCO0FBQzFFLFVBQUksQ0FBQyxLQUFNO0FBQ1gsV0FBSyxZQUFZLEtBQUssV0FBVyxNQUFNO0FBQ3ZDLFdBQUssWUFBWTtBQUNqQixXQUFLLHVCQUF1QjtBQUFBLElBQzlCO0FBQUEsSUFFUSx5QkFBK0I7QUFDckMsWUFBTSxRQUFRLEtBQUs7QUFDbkIsVUFBSSxNQUFNLFdBQVcsR0FBRztBQUN0QixhQUFLLG1CQUFtQixjQUFjO0FBQ3RDO0FBQUEsTUFDRjtBQUNBLFlBQU0sT0FBaUIsQ0FBQztBQUd4QixZQUFNLE9BQU8sTUFBTSxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsUUFBUTtBQUNwRCxVQUFJLEtBQUssVUFBVSxFQUFHLE1BQUssS0FBSyxTQUFTO0FBR3pDLFVBQUksYUFBYTtBQUNqQixlQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sUUFBUSxLQUFLO0FBQ3JDLGlCQUFTLElBQUksSUFBSSxHQUFHLElBQUksTUFBTSxRQUFRLEtBQUs7QUFDekMsY0FBSSxLQUFLLE1BQU0sTUFBTSxDQUFDLEVBQUUsTUFBTSxNQUFNLENBQUMsRUFBRSxLQUFLLE1BQU0sQ0FBQyxFQUFFLE1BQU0sTUFBTSxDQUFDLEVBQUUsR0FBRyxLQUFLLEtBQUs7QUFDL0U7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLGNBQWMsRUFBRyxNQUFLLEtBQUssV0FBVztBQUcxQyxZQUFNLFNBQVMsb0JBQUksSUFBb0I7QUFDdkMsaUJBQVcsS0FBSyxPQUFPO0FBQ3JCLGNBQU0sSUFBSSxHQUFHLEVBQUUsSUFBSSxJQUFJLEVBQUUsS0FBSztBQUM5QixlQUFPLElBQUksSUFBSSxPQUFPLElBQUksQ0FBQyxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3hDO0FBQ0EsVUFBSSxDQUFDLEdBQUcsT0FBTyxPQUFPLENBQUMsRUFBRSxLQUFLLENBQUMsTUFBTSxLQUFLLENBQUMsRUFBRyxNQUFLLEtBQUssWUFBWTtBQUdwRSxZQUFNLFFBQVEsTUFBTSxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsU0FBUztBQUN0RCxVQUFJLE1BQU0sVUFBVSxFQUFHLE1BQUssS0FBSyxhQUFhO0FBRzlDLFVBQUksTUFBTSxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsU0FBUyxFQUFFLFNBQVMsS0FBSyxFQUFFLFVBQVUsR0FBRztBQUN6RSxhQUFLLEtBQUssWUFBWTtBQUFBLE1BQ3hCO0FBRUEsV0FBSyxtQkFBbUIsY0FDdEIsS0FBSyxTQUFTLElBQUksV0FBVyxLQUFLLEtBQUssUUFBSyxDQUFDLEtBQUssR0FBRyxNQUFNLE1BQU0sU0FBUyxNQUFNLFNBQVMsSUFBSSxNQUFNLEVBQUU7QUFBQSxJQUN6RztBQUFBLElBRVEsZUFBZSxHQUEyQztBQUNoRSxZQUFNLE9BQU8sS0FBSyxPQUFPLHNCQUFzQjtBQUMvQyxhQUFPO0FBQUEsUUFDTCxHQUFHLEVBQUUsVUFBVSxLQUFLO0FBQUEsUUFDcEIsR0FBRyxFQUFFLFVBQVUsS0FBSztBQUFBLE1BQ3RCO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFdBQUssT0FBTyxpQkFBaUIsZUFBZSxDQUFDLE1BQU07QUFDakQsWUFBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixhQUFLLEtBQUssb0JBQW9CO0FBRTlCLGNBQU0sS0FBSyxLQUFLLGVBQWUsQ0FBQztBQUNoQyxhQUFLLFdBQVcsR0FBRztBQUNuQixhQUFLLFdBQVcsR0FBRztBQUNuQixhQUFLLGFBQWE7QUFFbEIsWUFBSSxLQUFLLFNBQVMsV0FBVztBQUMzQixlQUFLLHFCQUFxQixHQUFHLEVBQUU7QUFDL0I7QUFBQSxRQUNGO0FBRUEsWUFBSSxLQUFLLE9BQVE7QUFHakIsY0FBTSxZQUFZLEtBQUssSUFBSSxJQUFJLEtBQUssT0FBTyxXQUFXLElBQUk7QUFDMUQsWUFBSSxXQUFnQztBQUNwQyxpQkFBUyxJQUFJLEtBQUssT0FBTyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEQsZ0JBQU0sSUFBSSxLQUFLLE9BQU8sQ0FBQztBQUN2QixjQUFJLEVBQUUsaUJBQWlCLEtBQU07QUFDN0IsY0FBSSxLQUFLLE1BQU0sR0FBRyxJQUFJLEVBQUUsR0FBRyxHQUFHLElBQUksRUFBRSxDQUFDLEtBQUssV0FBVztBQUNuRCx1QkFBVztBQUNYO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxZQUFJLFVBQVU7QUFDWixlQUFLLGtCQUFrQixTQUFTLElBQUk7QUFDcEMsZUFBSyxrQkFBa0IsU0FBUyxJQUFJO0FBQ3BDLG1CQUFTLFlBQVk7QUFDckIsbUJBQVMsWUFBWTtBQUNyQixlQUFLLGNBQWMsU0FBUyxJQUFJLEdBQUc7QUFDbkMsZUFBSyxjQUFjLFNBQVMsSUFBSSxHQUFHO0FBQ25DLGVBQUssT0FBTyxrQkFBa0IsRUFBRSxTQUFTO0FBQ3pDLGVBQUssUUFBUSxRQUFRO0FBQ3JCO0FBQUEsUUFDRjtBQUdBLFlBQUksS0FBSyxtQkFBbUIsS0FBSyxhQUFhLEdBQUcsR0FBRyxHQUFHLENBQUMsR0FBRztBQUN6RCxnQkFBTSxNQUFNLEtBQUssT0FBTyxLQUFLLENBQUMsTUFBTSxFQUFFLElBQUksT0FBTyxLQUFLLG1CQUFtQixFQUFFLGlCQUFpQixJQUFJO0FBQ2hHLGNBQUksS0FBSztBQUNQLGlCQUFLLGlCQUFpQixLQUFLLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxVQUN2QztBQUFBLFFBQ0Y7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLE9BQU8saUJBQWlCLGVBQWUsQ0FBQyxNQUFNO0FBQ2pELFlBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsY0FBTSxLQUFLLEtBQUssZUFBZSxDQUFDO0FBQ2hDLGFBQUssV0FBVyxHQUFHO0FBQ25CLGFBQUssV0FBVyxHQUFHO0FBRW5CLFlBQUksS0FBSyxhQUFhLEdBQUcsR0FBRyxHQUFHLENBQUMsR0FBRztBQUNqQyxnQkFBTSxJQUFJLFlBQVksS0FBSyxRQUFRLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDN0MsY0FBSSxFQUFFLE9BQU8sS0FBSyxFQUFFLE1BQU0sS0FBSyxPQUFPLFFBQVEsRUFBRSxPQUFPLEtBQUssRUFBRSxNQUFNLEtBQUssT0FBTyxNQUFNO0FBQ3BGLGlCQUFLLFlBQVk7QUFBQSxVQUNuQixPQUFPO0FBQ0wsaUJBQUssWUFBWTtBQUFBLFVBQ25CO0FBQUEsUUFDRixPQUFPO0FBQ0wsZUFBSyxZQUFZO0FBQUEsUUFDbkI7QUFFQSxZQUFJLEtBQUssU0FBUyxXQUFXO0FBQzNCLGNBQUksS0FBSyxtQkFBbUI7QUFDMUIsa0JBQU0sT0FBTyxLQUFLLGFBQWEsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEtBQUssaUJBQWlCO0FBQzFFLGdCQUFJLE1BQU07QUFDUixtQkFBSyxJQUFJLEdBQUc7QUFDWixtQkFBSyxJQUFJLEdBQUc7QUFBQSxZQUNkO0FBQUEsVUFDRjtBQUNBO0FBQUEsUUFDRjtBQUVBLFlBQUksS0FBSyxpQkFBaUI7QUFDeEIsZ0JBQU0sS0FBSyxLQUFLLE9BQU8sS0FBSyxDQUFDLE1BQU0sRUFBRSxJQUFJLE9BQU8sS0FBSyxlQUFlO0FBQ3BFLGNBQUksSUFBSTtBQUNOLGVBQUcsSUFBSSxHQUFHLElBQUksS0FBSztBQUNuQixlQUFHLElBQUksR0FBRyxJQUFJLEtBQUs7QUFBQSxVQUNyQjtBQUFBLFFBQ0Y7QUFBQSxNQUNGLENBQUM7QUFFRCxZQUFNLFVBQVUsQ0FBQyxNQUFvQjtBQUNuQyxZQUFJLEtBQUssU0FBUyxXQUFXO0FBQzNCLGVBQUssbUJBQW1CLENBQUM7QUFDekI7QUFBQSxRQUNGO0FBRUEsWUFBSSxDQUFDLEtBQUssZ0JBQWlCO0FBQzNCLGNBQU0sS0FBSyxLQUFLLE9BQU8sS0FBSyxDQUFDLE1BQU0sRUFBRSxJQUFJLE9BQU8sS0FBSyxlQUFlO0FBQ3BFLGFBQUssa0JBQWtCO0FBQ3ZCLFlBQUk7QUFDRixlQUFLLE9BQU8sc0JBQXNCLEVBQUUsU0FBUztBQUFBLFFBQy9DLFFBQVE7QUFBQSxRQUVSO0FBQ0EsWUFBSSxDQUFDLEdBQUk7QUFFVCxjQUFNLGVBQWUsS0FBSyxNQUFNLEdBQUcsSUFBSSxHQUFHLE9BQU8sR0FBRyxJQUFJLEdBQUcsS0FBSztBQUNoRSxZQUFJLGVBQWUsTUFBTSxDQUFDLEtBQUssYUFBYSxHQUFHLEdBQUcsR0FBRyxDQUFDLEdBQUc7QUFFdkQsZUFBSyxlQUFlLElBQUksR0FBRyxPQUFPLEdBQUcsT0FBTyxJQUFJO0FBQ2hEO0FBQUEsUUFDRjtBQUVBLGFBQUssaUJBQWlCLElBQUksR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUFBLE1BQ3RDO0FBRUEsV0FBSyxPQUFPLGlCQUFpQixhQUFhLE9BQU87QUFDakQsV0FBSyxPQUFPLGlCQUFpQixpQkFBaUIsT0FBTztBQUFBLElBQ3ZEO0FBQUEsSUFFUSxxQkFBcUIsR0FBaUIsSUFBb0M7QUFFaEYsaUJBQVcsU0FBUyxLQUFLLGdCQUFnQjtBQUN2QyxZQUFJLEtBQUssTUFBTSxHQUFHLElBQUksTUFBTSxHQUFHLEdBQUcsSUFBSSxNQUFNLENBQUMsS0FBSyxJQUFJO0FBQ3BELGdCQUFNLFVBQXVCO0FBQUEsWUFDM0IsSUFBSSxNQUFNLEtBQUssZUFBZTtBQUFBLFlBQzlCLE1BQU0sTUFBTTtBQUFBLFlBQ1osT0FBTyxLQUFLO0FBQUEsWUFDWixLQUFLLEtBQUssTUFBTSxLQUFLLE9BQU8sT0FBTyxDQUFDO0FBQUEsWUFDcEMsS0FBSyxLQUFLLE1BQU0sS0FBSyxPQUFPLE9BQU8sQ0FBQztBQUFBLFlBQ3BDLFVBQVU7QUFBQSxZQUNWLEdBQUcsR0FBRztBQUFBLFlBQ04sR0FBRyxHQUFHO0FBQUEsWUFDTixXQUFXO0FBQUEsVUFDYjtBQUNBLGVBQUssYUFBYSxLQUFLLE9BQU87QUFDOUIsZUFBSyxvQkFBb0IsUUFBUTtBQUNqQyxlQUFLLG9CQUFvQixRQUFRO0FBQ2pDLGVBQUssT0FBTyxrQkFBa0IsRUFBRSxTQUFTO0FBQ3pDLGVBQUssUUFBUSxRQUFRO0FBQ3JCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxlQUFTLElBQUksS0FBSyxhQUFhLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUN0RCxjQUFNLE9BQU8sS0FBSyxhQUFhLENBQUM7QUFDaEMsWUFBSSxLQUFLLE1BQU0sR0FBRyxJQUFJLEtBQUssR0FBRyxHQUFHLElBQUksS0FBSyxDQUFDLEtBQUssS0FBSyxPQUFPLFdBQVcsTUFBTTtBQUMzRSxlQUFLLG9CQUFvQixLQUFLO0FBQzlCLGVBQUssb0JBQW9CLEtBQUs7QUFDOUIsZUFBSyxPQUFPLGtCQUFrQixFQUFFLFNBQVM7QUFDekMsZUFBSyxRQUFRLFFBQVE7QUFDckI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFdBQUssb0JBQW9CO0FBQUEsSUFDM0I7QUFBQSxJQUVRLG1CQUFtQixHQUF1QjtBQUNoRCxVQUFJLENBQUMsS0FBSyxrQkFBbUI7QUFDN0IsWUFBTSxPQUFPLEtBQUssYUFBYSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxpQkFBaUI7QUFDMUUsV0FBSyxvQkFBb0I7QUFDekIsVUFBSTtBQUNGLGFBQUssT0FBTyxzQkFBc0IsRUFBRSxTQUFTO0FBQUEsTUFDL0MsUUFBUTtBQUFBLE1BRVI7QUFDQSxVQUFJLENBQUMsS0FBTTtBQUVYLFVBQUksS0FBSyxhQUFhLEtBQUssR0FBRyxLQUFLLENBQUMsR0FBRztBQUNyQyxjQUFNLElBQUksWUFBWSxLQUFLLFFBQVEsS0FBSyxHQUFHLEtBQUssQ0FBQztBQUNqRCxhQUFLLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssT0FBTyxPQUFPLEdBQUcsRUFBRSxHQUFHLENBQUM7QUFDNUQsYUFBSyxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLE9BQU8sT0FBTyxHQUFHLEVBQUUsR0FBRyxDQUFDO0FBQzVELGNBQU0sS0FBSyxZQUFZLEtBQUssUUFBUSxLQUFLLEtBQUssS0FBSyxHQUFHO0FBQ3RELGFBQUssSUFBSSxHQUFHO0FBQ1osYUFBSyxJQUFJLEdBQUc7QUFDWixhQUFLLFlBQVk7QUFDakIsYUFBSyxRQUFRLE1BQU07QUFBQSxNQUNyQixPQUFPO0FBRUwsYUFBSyxlQUFlLEtBQUssYUFBYSxPQUFPLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxFQUFFO0FBQ3BFLFlBQUksS0FBSyxzQkFBc0IsS0FBSyxHQUFJLE1BQUssb0JBQW9CO0FBQ2pFLGFBQUssUUFBUSxPQUFPO0FBQUEsTUFDdEI7QUFDQSxXQUFLLHVCQUF1QjtBQUFBLElBQzlCO0FBQUEsSUFFUSxhQUFhLEdBQVcsR0FBb0I7QUFDbEQsWUFBTSxNQUFNLEtBQUssT0FBTyxXQUFXO0FBQ25DLGFBQ0UsS0FBSyxLQUFLLE9BQU8sUUFBUSxPQUN6QixLQUFLLEtBQUssT0FBTyxRQUFRLEtBQUssT0FBTyxRQUFRLE9BQzdDLEtBQUssS0FBSyxPQUFPLFFBQVEsT0FDekIsS0FBSyxLQUFLLE9BQU8sUUFBUSxLQUFLLE9BQU8sUUFBUTtBQUFBLElBRWpEO0FBQUEsSUFFUSxpQkFBaUIsT0FBcUIsT0FBZSxPQUFxQjtBQUNoRixZQUFNLFFBQVEsT0FBTyxLQUFLLFVBQVU7QUFDcEMsWUFBTSxhQUFhLEtBQUssT0FBTyxXQUFXO0FBRzFDLFVBQUksYUFBZ0M7QUFDcEMsVUFBSSxXQUFXO0FBQ2YsaUJBQVcsVUFBVSxNQUFNLFNBQVM7QUFDbEMsY0FBTSxXQUFXLEtBQUssT0FBTyxLQUFLLENBQUMsTUFBTSxFQUFFLGlCQUFpQixPQUFPLEVBQUU7QUFDckUsWUFBSSxTQUFVO0FBQ2QsY0FBTSxNQUFNLFlBQVksS0FBSyxRQUFRLE9BQU8sS0FBSyxPQUFPLEdBQUc7QUFDM0QsY0FBTSxPQUFPLEtBQUssTUFBTSxRQUFRLElBQUksR0FBRyxRQUFRLElBQUksQ0FBQztBQUNwRCxZQUFJLFFBQVEsY0FBYyxPQUFPLFVBQVU7QUFDekMscUJBQVc7QUFDWCx1QkFBYTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBRUEsVUFBSSxjQUFjLFdBQVcsY0FBYyxNQUFNLElBQUksS0FBSztBQUV4RCxjQUFNLE1BQU0sWUFBWSxLQUFLLFFBQVEsV0FBVyxLQUFLLFdBQVcsR0FBRztBQUNuRSxjQUFNLGVBQWUsV0FBVztBQUNoQyxjQUFNLFVBQVUsV0FBVztBQUMzQixjQUFNLFVBQVUsV0FBVztBQUMzQixjQUFNLFlBQVk7QUFDbEIsY0FBTSxZQUFZO0FBQ2xCLGFBQUssa0JBQWtCO0FBQ3ZCLFlBQUksS0FBSyxpQkFBaUIsV0FBVyxJQUFJO0FBQ3ZDLGVBQUssZUFBZTtBQUNwQixlQUFLLFlBQVk7QUFBQSxRQUNuQjtBQUNBLGFBQUssZUFBZSxPQUFPLElBQUksR0FBRyxJQUFJLEdBQUcsSUFBSTtBQUM3QyxhQUFLLFFBQVEsTUFBTTtBQUNuQixrQkFBVSxVQUFVLEVBQUU7QUFDdEIsYUFBSyxhQUFhO0FBQ2xCLGFBQUsscUJBQXFCO0FBQzFCLGFBQUssaUJBQWlCO0FBQUEsTUFDeEIsT0FBTztBQUVMLGNBQU0sWUFBWTtBQUNsQixjQUFNLGVBQWU7QUFDckIsYUFBSyxlQUFlLE9BQU8sTUFBTSxPQUFPLE1BQU0sT0FBTyxJQUFJO0FBQ3pELGFBQUssUUFBUSxPQUFPO0FBQ3BCLGtCQUFVLFVBQVUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQUEsTUFDbEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUNOLE9BQ0EsU0FDQSxTQUNBLFVBQ007QUFDTixZQUFNLFlBQVk7QUFDbEIsWUFBTSxhQUFhLE1BQU07QUFDekIsWUFBTSxhQUFhLE1BQU07QUFDekIsWUFBTSxjQUFjO0FBQ3BCLFlBQU0sY0FBYztBQUNwQixZQUFNLGVBQWU7QUFDckIsWUFBTSxlQUFlO0FBQUEsSUFDdkI7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixZQUFNLFFBQVEsT0FBTyxLQUFLLFVBQVU7QUFDcEMsWUFBTSxZQUFZLE1BQU0sUUFBUTtBQUFBLFFBQU0sQ0FBQyxNQUNyQyxLQUFLLE9BQU8sS0FBSyxDQUFDLE1BQU0sRUFBRSxpQkFBaUIsRUFBRSxFQUFFO0FBQUEsTUFDakQ7QUFDQSxVQUFJLENBQUMsVUFBVztBQUVoQixXQUFLLFNBQVM7QUFDZCxXQUFLLFlBQVk7QUFDakIsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssWUFBWTtBQUNqQixXQUFLLGlCQUFpQixVQUFVLE9BQU8sU0FBUztBQUVoRCxVQUFJLENBQUMsS0FBSyxTQUFTLGdCQUFnQixTQUFTLE1BQU0sRUFBRSxHQUFHO0FBQ3JELGFBQUssU0FBUyxnQkFBZ0IsS0FBSyxNQUFNLEVBQUU7QUFDM0MsYUFBSyxZQUFZO0FBQUEsTUFDbkI7QUFDQSxXQUFLLFVBQVU7QUFDZixXQUFLLFFBQVEsT0FBTztBQUNwQixnQkFBVSxVQUFVLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUFBLElBQ2xDO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsVUFBSSxLQUFLLFNBQVMsY0FBYyxLQUFLLE9BQVE7QUFDN0MsWUFBTSxRQUFRLE9BQU8sS0FBSyxVQUFVO0FBQ3BDLGlCQUFXLFVBQVUsTUFBTSxTQUFTO0FBQ2xDLFlBQUksS0FBSyxPQUFPLEtBQUssQ0FBQyxNQUFNLEVBQUUsaUJBQWlCLE9BQU8sRUFBRSxFQUFHO0FBQzNELGNBQU0sUUFBUSxLQUFLLE9BQU87QUFBQSxVQUN4QixDQUFDLE1BQU0sRUFBRSxpQkFBaUIsUUFBUSxFQUFFLElBQUksUUFBUSxPQUFPO0FBQUEsUUFDekQ7QUFDQSxZQUFJLE9BQU87QUFDVCxnQkFBTSxLQUFLLFlBQVksS0FBSyxRQUFRLE9BQU8sS0FBSyxPQUFPLEdBQUc7QUFDMUQsZ0JBQU0sZUFBZSxPQUFPO0FBQzVCLGdCQUFNLFVBQVUsT0FBTztBQUN2QixnQkFBTSxVQUFVLE9BQU87QUFDdkIsZ0JBQU0sSUFBSSxHQUFHO0FBQ2IsZ0JBQU0sSUFBSSxHQUFHO0FBQ2IsZ0JBQU0sWUFBWTtBQUFBLFFBQ3BCO0FBQUEsTUFDRjtBQUNBLFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVPLEtBQUssSUFBa0I7QUFDNUIsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxHQUFHLEVBQUUsQ0FBQztBQUMvQyxXQUFLLFFBQVE7QUFHYixpQkFBVyxLQUFLLEtBQUssUUFBUTtBQUMzQixZQUFJLEVBQUUsV0FBVztBQUNmLFlBQUUsZ0JBQWdCLFlBQVksS0FBSyxJQUFJLE1BQU0sRUFBRSxZQUFZO0FBQzNELGNBQUksRUFBRSxnQkFBZ0IsR0FBRztBQUN2QixjQUFFLGVBQWU7QUFDakIsY0FBRSxZQUFZO0FBQ2QsY0FBRSxJQUFJLEVBQUU7QUFDUixjQUFFLElBQUksRUFBRTtBQUFBLFVBQ1YsT0FBTztBQUVMLGtCQUFNLE9BQU8sSUFBSSxLQUFLLElBQUksSUFBSSxFQUFFLGNBQWMsQ0FBQztBQUMvQyxjQUFFLElBQUksRUFBRSxjQUFjLEVBQUUsY0FBYyxFQUFFLGNBQWM7QUFDdEQsY0FBRSxJQUFJLEVBQUUsY0FBYyxFQUFFLGNBQWMsRUFBRSxjQUFjO0FBQUEsVUFDeEQ7QUFBQSxRQUNGO0FBQ0EsWUFBSSxFQUFFLFlBQVksR0FBRztBQUNuQixZQUFFLFlBQVksS0FBSyxJQUFJLEdBQUcsRUFBRSxZQUFZLFNBQVM7QUFBQSxRQUNuRDtBQUNBLFlBQUksRUFBRSxZQUFZLEdBQUc7QUFDbkIsWUFBRSxZQUFZLEtBQUssSUFBSSxHQUFHLEVBQUUsWUFBWSxZQUFZLEdBQUc7QUFBQSxRQUN6RDtBQUFBLE1BQ0Y7QUFFQSxpQkFBVyxRQUFRLEtBQUssY0FBYztBQUNwQyxZQUFJLEtBQUssWUFBWSxHQUFHO0FBQ3RCLGVBQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFlBQVksWUFBWSxHQUFHO0FBQUEsUUFDL0Q7QUFBQSxNQUNGO0FBR0EsVUFDRSxLQUFLLFdBQVcsYUFDaEIsS0FBSyxTQUFTLGNBQ2QsQ0FBQyxLQUFLLFVBQ04sQ0FBQyxLQUFLLGVBQWUsVUFBVSxTQUFTLFNBQVMsS0FDakQsQ0FBQyxLQUFLLGdCQUFnQixVQUFVLFNBQVMsU0FBUyxHQUNsRDtBQUNBLGFBQUssY0FBYztBQUNuQixZQUFJLEtBQUssY0FBYyxNQUFNLEtBQUssYUFBYSxHQUFHO0FBQ2hELGVBQUssWUFBWTtBQUFBLFFBQ25CO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxZQUFZLEdBQUc7QUFDdEIsYUFBSyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssWUFBWSxTQUFTO0FBQ3ZELFlBQUksS0FBSyxjQUFjLEVBQUcsTUFBSyxlQUFlO0FBQUEsTUFDaEQ7QUFFQSxVQUFJLEtBQUssUUFBUTtBQUNmLGFBQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFlBQVksWUFBWSxHQUFHO0FBQzdELFlBQUksS0FBSyxxQkFBcUI7QUFDNUIsZUFBSyxtQkFBbUI7QUFDeEIsY0FBSSxLQUFLLG1CQUFtQixHQUFHO0FBQzdCLGlCQUFLLHNCQUFzQjtBQUMzQixpQkFBSyxlQUFlO0FBQUEsVUFDdEI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFNBQWU7QUFDcEIsbUJBQWEsS0FBSyxLQUFLO0FBQUEsUUFDckIsUUFBUSxLQUFLO0FBQUEsUUFDYixNQUFNLEtBQUs7QUFBQSxRQUNYLFFBQVEsS0FBSztBQUFBLFFBQ2IsTUFBTSxLQUFLO0FBQUEsUUFDWCxPQUFPLE9BQU8sS0FBSyxVQUFVO0FBQUEsUUFDN0IsUUFBUSxLQUFLO0FBQUEsUUFDYixjQUFjLEtBQUs7QUFBQSxRQUNuQixnQkFBZ0IsS0FBSztBQUFBLFFBQ3JCLGNBQWMsS0FBSztBQUFBLFFBQ25CLGlCQUFpQixLQUFLO0FBQUEsUUFDdEIsbUJBQW1CLEtBQUs7QUFBQSxRQUN4QixpQkFBaUIsS0FBSztBQUFBLFFBQ3RCLGtCQUFrQixLQUFLO0FBQUEsUUFDdkIsY0FBYyxLQUFLO0FBQUEsUUFDbkIsV0FBVyxLQUFLO0FBQUEsUUFDaEIsUUFBUSxLQUFLO0FBQUEsUUFDYixXQUFXLEtBQUs7QUFBQSxRQUNoQixXQUFXLEtBQUs7QUFBQSxNQUNsQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsT0FBTyxDQUFDLE9BQXFCO0FBQ25DLFlBQU0sTUFBTSxLQUFLLEtBQUssVUFBVTtBQUNoQyxXQUFLLFNBQVM7QUFDZCxVQUFJLENBQUMsS0FBSyxRQUFRO0FBQ2hCLGFBQUssS0FBSyxFQUFFO0FBQUEsTUFDZDtBQUNBLFdBQUssT0FBTztBQUNaLFdBQUssUUFBUSxzQkFBc0IsS0FBSyxJQUFJO0FBQUEsSUFDOUM7QUFBQSxJQUVPLG1CQUErQjtBQUNwQyxZQUFNLGVBQWU7QUFDckIsYUFBTztBQUFBLFFBQ0wsSUFBSSxRQUFRO0FBQ1YsaUJBQU8sYUFBYSxpQkFBaUI7QUFBQSxRQUN2QztBQUFBLFFBQ0EsS0FBSyxDQUFDLFlBQW9CO0FBQ3hCLGdCQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFdBQVcsSUFBSSxHQUFHLENBQUM7QUFDdkQsZ0JBQU0sU0FBUyxVQUFVO0FBQ3pCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxLQUFLLE1BQU07QUFBQSxVQUNsQjtBQUNBLGVBQUssT0FBTztBQUFBLFFBQ2Q7QUFBQSxRQUNBLE9BQU8sTUFBTTtBQUNYLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxRQUFRLE1BQU07QUFDWixlQUFLLFNBQVM7QUFDZCxlQUFLLFNBQVMsWUFBWSxJQUFJO0FBQUEsUUFDaEM7QUFBQSxRQUNBLGVBQWUsQ0FBQyxRQUFpQixLQUFLLGNBQWMsT0FBTyxDQUFDO0FBQUEsUUFDNUQsYUFBYSxNQUFNLEtBQUssWUFBWTtBQUFBLFFBQ3BDLG1CQUFtQixNQUFNLEtBQUssa0JBQWtCO0FBQUEsTUFDbEQ7QUFBQSxJQUNGO0FBQUEsSUFFTyxtQkFBd0M7QUFDN0MsWUFBTSxRQUFRLE9BQU8sS0FBSyxVQUFVO0FBQ3BDLFlBQU0sY0FBYyxLQUFLLE9BQU8sT0FBTyxDQUFDLE1BQU0sRUFBRSxpQkFBaUIsSUFBSSxFQUFFO0FBQ3ZFLGFBQU87QUFBQSxRQUNMLFFBQVEsS0FBSztBQUFBLFFBQ2IsTUFBTSxLQUFLO0FBQUEsUUFDWCxPQUFPLEtBQUssU0FBUyxnQkFBZ0IsU0FBUyxNQUFNLGNBQWM7QUFBQSxRQUNsRSxPQUFPO0FBQUEsUUFDUCxZQUFZLEtBQUs7QUFBQSxRQUNqQixTQUFTLE1BQU07QUFBQSxRQUNmO0FBQUEsUUFDQSxjQUFjLE1BQU0sUUFBUTtBQUFBLFFBQzVCLGdCQUFnQixLQUFLLFNBQVMsZ0JBQWdCO0FBQUEsUUFDOUMsUUFBUSxLQUFLO0FBQUEsUUFDYixRQUFRLEVBQUUsR0FBRyxLQUFLLE1BQU0sS0FBSyxRQUFRLEdBQUcsR0FBRyxLQUFLLE1BQU0sS0FBSyxRQUFRLEVBQUU7QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLDJCQUFxQixLQUFLLEtBQUs7QUFDL0IsYUFBTyxvQkFBb0IsVUFBVSxLQUFLLFlBQVk7QUFDdEQsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxNQUFNLFFBQVE7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7OztBQy90Q0EsaUJBQWUsWUFBMkI7QUFDeEMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxTQUFTLFNBQVMsZUFBZSxlQUFlO0FBQ3RELFFBQUksQ0FBQyxRQUFRO0FBQ1gsWUFBTSxJQUFJLE1BQU0sZ0NBQWdDO0FBQUEsSUFDbEQ7QUFFQSxVQUFNLFNBQVMsSUFBSSxjQUFjLE1BQU07QUFDdkMsV0FBTyxPQUFPLE9BQU8saUJBQWlCO0FBQUEsRUFDeEM7QUFFQSxNQUFJLFNBQVMsZUFBZSxXQUFXO0FBQ3JDLGFBQVMsaUJBQWlCLG9CQUFvQixNQUFNO0FBQ2xELFdBQUssVUFBVTtBQUFBLElBQ2pCLENBQUM7QUFBQSxFQUNILE9BQU87QUFDTCxTQUFLLFVBQVU7QUFBQSxFQUNqQjsiLAogICJuYW1lcyI6IFtdCn0K
