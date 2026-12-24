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

  // src/levels.ts
  var GLOSSARY_ENTRIES = [
    {
      term: "Symbols: ->, ~, \u2234",
      tag: "BASICS",
      tagKind: "symbol",
      formula: "P -> Q   |   ~P   |   \u2234 Q",
      plainMeaning: '"P -> Q" means "If P, then Q." The tilde "~" means "NOT" (so ~P means "not P"). The three dots "\u2234" mean "Therefore."',
      example: 'If P = "It is raining" and Q = "Ground is wet", then P -> Q means "If it is raining, the ground is wet."'
    },
    {
      term: "Truth Table",
      tag: "VALIDATOR",
      tagKind: "symbol",
      formula: "All Premises = T  ==>  Conclusion = T",
      plainMeaning: "A chart testing every possible True (T) and False (F) combination. An argument is VALID only if every row where all premises are True ALSO makes the conclusion True.",
      example: "If even ONE row has True premises and a False conclusion, that row is a Counterexample\u2014and the argument is INVALID!"
    },
    {
      term: "Modus Ponens",
      tag: "VALID RULE",
      tagKind: "valid",
      formula: "P -> Q,  P   \u2234  Q",
      plainMeaning: '"Affirming the Front Half." If you know "If P, then Q" is true, AND P happens, then Q MUST happen.',
      example: "If it rains (P), Maya brings an umbrella (Q). It is raining (P). Therefore, Maya brings an umbrella (Q)."
    },
    {
      term: "Modus Tollens",
      tag: "VALID RULE",
      tagKind: "valid",
      formula: "P -> Q,  ~Q   \u2234  ~P",
      plainMeaning: '"Denying the Back Half." If P always causes Q, and Q did NOT happen (~Q), then P could NOT have happened (~P).',
      example: "If Sam ate the cookies (P), there are crumbs (Q). No crumbs (~Q). Therefore, Sam did not eat the cookies (~P)."
    },
    {
      term: "Contrapositive",
      tag: "EQUIVALENCE",
      tagKind: "valid",
      formula: "P -> Q   ===   ~Q -> ~P",
      plainMeaning: '"Flip & Negate!" Swapping P and Q and adding NOT (~) to both creates a brand-new statement with the exact same truth table.',
      example: '"If the bus is late, Alex misses homeroom" means the exact same thing as "If Alex made homeroom, the bus was not late."'
    },
    {
      term: "Affirming the Consequent",
      tag: "FALLACY",
      tagKind: "fallacy",
      formula: "P -> Q,  Q   \u2234  P  (INVALID!)",
      plainMeaning: "A sneaky backward trap! Just because Q happened does NOT prove P caused it\u2014something else could have caused Q.",
      example: "If Leo studies all night (P), he passes (Q). Leo passed (Q). Does that prove he studied all night? No! He might already know the topic."
    },
    {
      term: "Denying the Antecedent",
      tag: "FALLACY",
      tagKind: "fallacy",
      formula: "P -> Q,  ~P   \u2234  ~Q  (INVALID!)",
      plainMeaning: "Assuming that without P, Q is impossible. Even if P did not happen, Q might still be true for another reason!",
      example: "If you are in Robotics Club (P), you can use the 3D printer (Q). Jordan is not in Robotics (~P). Could Jordan still use it with a teacher pass? Yes!"
    }
  ];
  var DEFAULT_FALLACY_INFO = {
    affirming_consequent: {
      title: "Fallacy Caught: Affirming the Consequent!",
      formula: "P -> Q,  Q   \u2234  P   [INVALID]",
      body: "Seeing the result (Q) does NOT prove the specific cause (P) happened! Look at the flashing red Counterexample row in the Truth Table: P is False, Q is True, yet all premises are still True.",
      counterexample: 'Everyday Counterexample: "If it rains (P), the lawn is wet (Q). The lawn is wet (Q)." Maybe someone turned on the sprinkler instead of rain!'
    },
    denying_antecedent: {
      title: "Fallacy Caught: Denying the Antecedent!",
      formula: "P -> Q,  ~P   \u2234  ~Q   [INVALID]",
      body: `Just because the "If" part (P) did NOT happen doesn't mean the result (Q) can't happen some other way! Check the red Counterexample row where P is False and Q is True.`,
      counterexample: 'Everyday Counterexample: "If you are a dog (P), you have 4 legs (Q). Whiskers is not a dog (~P)." Whiskers could be a cat and still have 4 legs!'
    }
  };
  var LEVELS = [
    {
      id: "lvl-1-modus-ponens",
      index: 0,
      name: "The Rain & Umbrella",
      badge: "LVL 1/6",
      verbalArgument: "If it is raining (P), then Maya brings an umbrella (Q). It is raining (P). Therefore, Maya brings an umbrella (Q).",
      variables: {
        P: "It is raining",
        Q: "Maya brings an umbrella"
      },
      goalText: "Goal: Wire both premises through Modus Ponens into the \u2234 Q Validator.",
      tableVars: ["P", "Q"],
      tablePremises: ["P -> Q", "P"],
      tableConclusion: "Q",
      nodes: [
        {
          id: "p1",
          kind: "premise",
          title: "Premise 1",
          formula: "P -> Q",
          subtitle: "If rain, then umbrella",
          nx: 0.16,
          ny: 0.28,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p2",
          kind: "premise",
          title: "Premise 2",
          formula: "P",
          subtitle: "It is raining",
          nx: 0.16,
          ny: 0.68,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "g1",
          kind: "gate",
          title: "Modus Ponens",
          formula: "P->Q, P => Q",
          subtitle: "Affirm front half",
          nx: 0.5,
          ny: 0.48,
          ruleId: "modus_ponens",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "v1",
          kind: "validator",
          title: "Validator",
          formula: "\u2234 Q",
          subtitle: "Maya brings umbrella",
          nx: 0.84,
          ny: 0.48,
          expectedFormula: "Q",
          inputs: ["PROOF"],
          outputs: []
        }
      ],
      goal: {
        requiredValidators: ["v1"],
        requiredTrappedGates: []
      },
      tutorialSteps: [
        {
          badge: "STEP 1/3",
          text: "Drag a wire from Premise 1 (P -> Q) right-side dot to Modus Ponens IN 1 (or tap both dots).",
          fromNodeId: "p1",
          toNodeId: "g1"
        },
        {
          badge: "STEP 2/3",
          text: "Great! Now wire Premise 2 (P) into Modus Ponens IN 2 to trigger the deduction.",
          fromNodeId: "p2",
          toNodeId: "g1"
        },
        {
          badge: "STEP 3/3",
          text: "Modus Ponens outputs Q! Wire its OUT dot into the Validator (\u2234 Q) to light up the Truth Table.",
          fromNodeId: "g1",
          toNodeId: "v1"
        }
      ],
      completionSummary: "You built your first airtight proof using Modus Ponens! In the Truth Table, the only row where both P -> Q and P are True (row 1) ALSO makes Q True."
    },
    {
      id: "lvl-2-modus-tollens",
      index: 1,
      name: "The Midnight Snack",
      badge: "LVL 2/6",
      verbalArgument: "If Sam ate the cookies (P), then there are crumbs on the counter (Q). There are NO crumbs (~Q). Therefore, Sam did NOT eat the cookies (~P).",
      variables: {
        P: "Sam ate the cookies",
        Q: "Crumbs on the counter"
      },
      goalText: "Goal: Choose the right inference gate to prove \u2234 ~P.",
      tableVars: ["P", "Q"],
      tablePremises: ["P -> Q", "~Q"],
      tableConclusion: "~P",
      nodes: [
        {
          id: "p1",
          kind: "premise",
          title: "Premise 1",
          formula: "P -> Q",
          subtitle: "If cookies eaten, crumbs",
          nx: 0.16,
          ny: 0.28,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p2",
          kind: "premise",
          title: "Premise 2",
          formula: "~Q",
          subtitle: "No crumbs found",
          nx: 0.16,
          ny: 0.72,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "g1",
          kind: "gate",
          title: "Modus Ponens",
          formula: "P->Q, P => Q",
          subtitle: "Needs P (not ~Q)",
          nx: 0.5,
          ny: 0.26,
          ruleId: "modus_ponens",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "g2",
          kind: "gate",
          title: "Modus Tollens",
          formula: "P->Q, ~Q => ~P",
          subtitle: "Deny back half",
          nx: 0.5,
          ny: 0.72,
          ruleId: "modus_tollens",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "v1",
          kind: "validator",
          title: "Validator",
          formula: "\u2234 ~P",
          subtitle: "Sam did not eat cookies",
          nx: 0.84,
          ny: 0.5,
          expectedFormula: "~P",
          inputs: ["PROOF"],
          outputs: []
        }
      ],
      goal: {
        requiredValidators: ["v1"],
        requiredTrappedGates: []
      },
      intro: {
        kicker: "NEW RULE UNLOCKED",
        title: 'Modus Tollens ("Denying the Back Half")',
        formula: "P -> Q,   ~Q    \u2234   ~P",
        body: 'When we know "If P, then Q" is true, and we discover Q did NOT happen (~Q), we can work backward with 100% certainty: P could NOT have happened (~P)!',
        example: "Think of it like detective work: No crumbs on the counter (~Q) proves Sam didn't raid the cookie jar (~P).",
        theme: "cyan"
      },
      completionSummary: "Detective proof complete! Modus Tollens works because when P -> Q and ~Q are both True (row 4: P=F, Q=F), ~P is guaranteed to be True."
    },
    {
      id: "lvl-3-study-trap",
      index: 2,
      name: "The Study Trap",
      badge: "LVL 3/6",
      verbalArgument: 'If Leo studies all night (P), then he passes the quiz (Q). Leo passed the quiz (Q). Someone claims: "Therefore, Leo studied all night (P)!" \u2014 Test or Trap this fallacy!',
      variables: {
        P: "Leo studied all night",
        Q: "Leo passed the quiz"
      },
      goalText: "Goal: Wire the premises into the Fallacy Gate, then route it into the FALLACY TRAP!",
      tableVars: ["P", "Q"],
      tablePremises: ["P -> Q", "Q"],
      tableConclusion: "P",
      nodes: [
        {
          id: "p1",
          kind: "premise",
          title: "Premise 1",
          formula: "P -> Q",
          subtitle: "If study all night, pass",
          nx: 0.16,
          ny: 0.28,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p2",
          kind: "premise",
          title: "Premise 2",
          formula: "Q",
          subtitle: "Leo passed the quiz",
          nx: 0.16,
          ny: 0.72,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "g1",
          kind: "gate",
          title: "Affirming Consequent",
          formula: "P->Q, Q => P ?",
          subtitle: "Suspicious jump!",
          nx: 0.5,
          ny: 0.5,
          ruleId: "affirming_consequent",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "v1",
          kind: "validator",
          title: "Validator",
          formula: "\u2234 P",
          subtitle: "Test if valid...",
          nx: 0.84,
          ny: 0.28,
          expectedFormula: "P",
          inputs: ["PROOF"],
          outputs: []
        },
        {
          id: "t1",
          kind: "trap",
          title: "Fallacy Trap",
          formula: "QUARANTINE",
          subtitle: "Lock invalid logic here",
          nx: 0.84,
          ny: 0.72,
          inputs: ["TRAP"],
          outputs: []
        }
      ],
      goal: {
        requiredValidators: [],
        requiredTrappedGates: ["g1"]
      },
      intro: {
        kicker: "WATCH OUT: FORMAL FALLACY",
        title: "Affirming the Consequent & The Fallacy Trap",
        formula: "P -> Q,   Q    \u2234   P   (INVALID!)",
        body: "Not every argument that sounds smooth is valid! Try wiring Affirming the Consequent into the Validator to see the red Counterexample\u2014then route it into the FALLACY TRAP bin to quarantine it!",
        example: "Why is it a trap? Passing a quiz (Q) doesn't prove Leo pulled an all-nighter (P). Maybe Leo already understood the chapter!",
        theme: "amber"
      },
      fallacyExplanations: {
        affirming_consequent: {
          title: "Fallacy Alert: Affirming the Consequent!",
          formula: "P -> Q,  Q   \u2234  P   [INVALID]",
          body: 'Look at row 3 in the Truth Table (P = F, Q = T): Both premises "P -> Q" and "Q" are TRUE, yet the conclusion "P" is FALSE! That single counterexample breaks the proof.',
          counterexample: "Leo could pass the quiz (Q = True) WITHOUT studying all night (P = False)\u2014for example, he paid attention in class! Click the red wire to remove it, then wire the gate into the FALLACY TRAP."
        }
      },
      completionSummary: "Fallacy quarantined! You spotted Affirming the Consequent and trapped it instead of letting a broken argument slip into the Validator."
    },
    {
      id: "lvl-4-contrapositive",
      index: 3,
      name: "The Contrapositive Shortcut",
      badge: "LVL 4/6",
      verbalArgument: "If the bus is late (P), then Alex misses homeroom (Q). Alex did NOT miss homeroom (~Q). Flip P -> Q with the Contrapositive, then use Modus Ponens to prove ~P!",
      variables: {
        P: "The bus is late",
        Q: "Alex misses homeroom"
      },
      goalText: "Goal: Transform P -> Q into ~Q -> ~P via Contrapositive, then wire with ~Q into Modus Ponens -> \u2234 ~P.",
      tableVars: ["P", "Q"],
      tablePremises: ["P -> Q", "~Q"],
      tableConclusion: "~P",
      nodes: [
        {
          id: "p1",
          kind: "premise",
          title: "Premise 1",
          formula: "P -> Q",
          subtitle: "If bus late, miss class",
          nx: 0.13,
          ny: 0.28,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p2",
          kind: "premise",
          title: "Premise 2",
          formula: "~Q",
          subtitle: "Alex made homeroom",
          nx: 0.13,
          ny: 0.72,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "g1",
          kind: "gate",
          title: "Contrapositive",
          formula: "A->B => ~B->~A",
          subtitle: "Flip & negate both",
          nx: 0.39,
          ny: 0.28,
          ruleId: "contrapositive",
          inputs: ["IN"],
          outputs: ["OUT"]
        },
        {
          id: "g2",
          kind: "gate",
          title: "Modus Ponens",
          formula: "A->B, A => B",
          subtitle: "Apply flipped rule",
          nx: 0.64,
          ny: 0.52,
          ruleId: "modus_ponens",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "v1",
          kind: "validator",
          title: "Validator",
          formula: "\u2234 ~P",
          subtitle: "Bus was NOT late",
          nx: 0.88,
          ny: 0.52,
          expectedFormula: "~P",
          inputs: ["PROOF"],
          outputs: []
        }
      ],
      goal: {
        requiredValidators: ["v1"],
        requiredTrappedGates: []
      },
      intro: {
        kicker: "NEW EQUIVALENCE: CONTRAPOSITIVE",
        title: "Flip & Negate! (P -> Q  ===  ~Q -> ~P)",
        formula: "P -> Q   is identical to   ~Q -> ~P",
        body: 'A Contrapositive gate flips an "If-Then" statement backward and puts NOT (~) on both sides. Watch the Truth Table when you wire it: P -> Q and ~Q -> ~P have the EXACT same T/F/T/T column!',
        example: "That's why Modus Tollens works! Once you flip P -> Q into ~Q -> ~P, ordinary Modus Ponens proves ~P.",
        theme: "green"
      },
      completionSummary: "Brilliant chain! Notice how the ~Q -> ~P column in the Truth Table matches P -> Q row for row (T, F, T, T). They are logically identical!"
    },
    {
      id: "lvl-5-denying-antecedent",
      index: 4,
      name: "The Club Pass",
      badge: "LVL 5/6",
      verbalArgument: "If you are in Robotics Club (P), you can use the 3D printer (Q). Jordan is NOT in Robotics (~P)\u2014someone wrongly claims Jordan can't use it (~Q). Meanwhile, Sam cannot use the printer (~Q), proving Sam isn't in Robotics (~P).",
      variables: {
        P: "In Robotics Club",
        Q: "Can use 3D printer"
      },
      goalText: "Goal: Prove \u2234 ~P via Modus Tollens AND trap Denying the Antecedent!",
      tableVars: ["P", "Q"],
      tablePremises: ["P -> Q", "~Q"],
      tableConclusion: "~P",
      nodes: [
        {
          id: "p1",
          kind: "premise",
          title: "Rule",
          formula: "P -> Q",
          subtitle: "Robotics -> 3D printer",
          nx: 0.14,
          ny: 0.5,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p2",
          kind: "premise",
          title: "Fact A",
          formula: "~Q",
          subtitle: "Cannot use 3D printer",
          nx: 0.14,
          ny: 0.2,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p3",
          kind: "premise",
          title: "Fact B",
          formula: "~P",
          subtitle: "Not in Robotics Club",
          nx: 0.14,
          ny: 0.8,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "g1",
          kind: "gate",
          title: "Modus Tollens",
          formula: "P->Q, ~Q => ~P",
          subtitle: "Valid deduction",
          nx: 0.5,
          ny: 0.26,
          ruleId: "modus_tollens",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "g2",
          kind: "gate",
          title: "Denying Antecedent",
          formula: "P->Q, ~P => ~Q ?",
          subtitle: "Check for fallacy!",
          nx: 0.5,
          ny: 0.74,
          ruleId: "denying_antecedent",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "v1",
          kind: "validator",
          title: "Validator",
          formula: "\u2234 ~P",
          subtitle: "Not in Robotics Club",
          nx: 0.85,
          ny: 0.26,
          expectedFormula: "~P",
          inputs: ["PROOF"],
          outputs: []
        },
        {
          id: "t1",
          kind: "trap",
          title: "Fallacy Trap",
          formula: "QUARANTINE",
          subtitle: "Trap invalid logic",
          nx: 0.85,
          ny: 0.74,
          inputs: ["TRAP"],
          outputs: []
        }
      ],
      goal: {
        requiredValidators: ["v1"],
        requiredTrappedGates: ["g2"]
      },
      intro: {
        kicker: "NEW FALLACY: DENYING THE ANTECEDENT",
        title: "Don't Confuse ~P with ~Q!",
        formula: "P -> Q,   ~P    \u2234   ~Q   (INVALID!)",
        body: "Premise 1 (P -> Q) can split into TWO wires! Route the valid ~Q path through Modus Tollens to the Validator, and route the invalid ~P path through Denying the Antecedent into the Fallacy Trap.",
        example: "Not being in Robotics Club (~P) does NOT ban Jordan from the 3D printer\u2014Art Club or a teacher pass might also grant access!",
        theme: "amber"
      },
      fallacyExplanations: {
        denying_antecedent: {
          title: "Fallacy Alert: Denying the Antecedent!",
          formula: "P -> Q,  ~P   \u2234  ~Q   [INVALID]",
          body: "Even if Jordan is NOT in Robotics Club (P = False), Jordan could still use the 3D printer (Q = True) with a teacher's permission! That makes P -> Q True and ~P True, while ~Q is False.",
          counterexample: "Remove the red wire from the Validator and route Denying the Antecedent into the FALLACY TRAP instead!"
        }
      },
      completionSummary: "Dual-circuit mastery! You proved ~P cleanly with Modus Tollens while quarantining Denying the Antecedent."
    },
    {
      id: "lvl-6-coffee-break",
      index: 5,
      name: "Coffee Break Proof Challenge",
      badge: "BONUS 6/6",
      isCoffeeBreak: true,
      verbalArgument: "School Workflow: If you finish your project by 8 PM (P), you get 8 hours of sleep (Q). If you get 8 hours of sleep (Q), you feel energized for your morning presentation (R). You finished by 8 PM (P)! Chain two Modus Ponens gates to prove \u2234 R\u2014and trap the sneaky Affirming Consequent decoy!",
      variables: {
        P: "Finish project by 8 PM",
        Q: "Get 8 hours of sleep",
        R: "Energized for presentation"
      },
      goalText: "Goal: Chain P -> Q -> R to prove \u2234 R AND trap the Affirming Consequent decoy!",
      tableVars: ["P", "Q", "R"],
      tablePremises: ["P -> Q", "Q -> R", "P"],
      tableConclusion: "R",
      nodes: [
        {
          id: "p1",
          kind: "premise",
          title: "Rule 1",
          formula: "P -> Q",
          subtitle: "Finish by 8 -> Sleep",
          nx: 0.12,
          ny: 0.2,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p2",
          kind: "premise",
          title: "Fact",
          formula: "P",
          subtitle: "Finished by 8 PM",
          nx: 0.12,
          ny: 0.45,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p3",
          kind: "premise",
          title: "Rule 2",
          formula: "Q -> R",
          subtitle: "Sleep -> Energized",
          nx: 0.12,
          ny: 0.72,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "p4",
          kind: "premise",
          title: "Decoy Fact",
          formula: "R",
          subtitle: "Feeling energized",
          nx: 0.37,
          ny: 0.84,
          inputs: [],
          outputs: ["OUT"]
        },
        {
          id: "g1",
          kind: "gate",
          title: "Modus Ponens 1",
          formula: "P->Q, P => Q",
          subtitle: "Step 1: Prove Q",
          nx: 0.38,
          ny: 0.3,
          ruleId: "modus_ponens",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "g2",
          kind: "gate",
          title: "Modus Ponens 2",
          formula: "Q->R, Q => R",
          subtitle: "Step 2: Prove R",
          nx: 0.64,
          ny: 0.35,
          ruleId: "modus_ponens",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "g3",
          kind: "gate",
          title: "Affirming Consequent",
          formula: "Q->R, R => Q ?",
          subtitle: "Decoy fallacy!",
          nx: 0.64,
          ny: 0.76,
          ruleId: "affirming_consequent",
          inputs: ["IN 1", "IN 2"],
          outputs: ["OUT"]
        },
        {
          id: "v1",
          kind: "validator",
          title: "Validator",
          formula: "\u2234 R",
          subtitle: "Energized morning!",
          nx: 0.88,
          ny: 0.35,
          expectedFormula: "R",
          inputs: ["PROOF"],
          outputs: []
        },
        {
          id: "t1",
          kind: "trap",
          title: "Fallacy Trap",
          formula: "QUARANTINE",
          subtitle: "Trap the decoy",
          nx: 0.88,
          ny: 0.76,
          inputs: ["TRAP"],
          outputs: []
        }
      ],
      goal: {
        requiredValidators: ["v1"],
        requiredTrappedGates: ["g3"]
      },
      intro: {
        kicker: "COFFEE BREAK PROOF CHALLENGE",
        title: "Multi-Step Real-World Logic Chain (P, Q, R)",
        formula: "P -> Q,   Q -> R,   P    \u2234   R",
        body: `Real-life planning often chains multiple "If-Then" rules together! First deduce Q from P -> Q and P. Feed that Q alongside Q -> R into the second Modus Ponens gate to prove R\u2014and don't forget to trap the Affirming Consequent decoy using Q -> R and R!`,
        example: "Feeling energized (R) alone doesn't prove you got 8 hours of sleep (Q)\u2014maybe you just had a great breakfast or coffee!",
        theme: "green"
      },
      fallacyExplanations: {
        affirming_consequent: {
          title: "Coffee Break Trap: Affirming the Consequent!",
          formula: "Q -> R,  R   \u2234  Q   [INVALID]",
          body: "Feeling energized (R) does NOT guarantee you slept 8 hours (Q)\u2014maybe you drank a cup of coffee or took a brisk walk!",
          counterexample: "Route Affirming the Consequent into the FALLACY TRAP, and wire Modus Ponens 2 into the \u2234 R Validator."
        }
      },
      completionSummary: "Master Proof Architect! You chained a 3-variable (P, Q, R) deductive proof and trapped the real-world fallacy decoy!"
    }
  ];

  // src/logic.ts
  function normalizeFormula(raw) {
    return raw.trim().replace(/\s*->\s*/g, " -> ").replace(/~\s+/g, "~").replace(/\s+/g, " ");
  }
  function parseImplication(formula) {
    const norm = normalizeFormula(formula);
    const parts = norm.split(" -> ");
    if (parts.length !== 2) return null;
    return [parts[0].trim(), parts[1].trim()];
  }
  function negateLiteral(lit) {
    const trimmed = normalizeFormula(lit);
    if (trimmed.startsWith("~")) {
      return trimmed.slice(1);
    }
    return `~${trimmed}`;
  }
  function evaluateFormula(formula, assignment) {
    const norm = normalizeFormula(formula);
    const impl = parseImplication(norm);
    if (impl) {
      const lhs = evaluateFormula(impl[0], assignment);
      const rhs = evaluateFormula(impl[1], assignment);
      return !lhs || rhs;
    }
    if (norm.startsWith("~")) {
      return !evaluateFormula(norm.slice(1), assignment);
    }
    return Boolean(assignment[norm]);
  }
  function evaluateGateRule(ruleId, inputs) {
    const present = inputs.filter((x) => Boolean(x)).map(normalizeFormula);
    if (ruleId === "contrapositive") {
      if (present.length < 1) return { output: null, isFallacy: false };
      const impl = parseImplication(present[0]);
      if (!impl) return { output: null, isFallacy: false };
      const [a, b] = impl;
      return {
        output: `${negateLiteral(b)} -> ${negateLiteral(a)}`,
        isFallacy: false
      };
    }
    if (present.length < 2) return { output: null, isFallacy: false };
    let implPair = null;
    let literal = null;
    for (const f of present) {
      const parsed = parseImplication(f);
      if (parsed && !implPair) {
        implPair = parsed;
      } else if (!parsed && !literal) {
        literal = f;
      }
    }
    if (!implPair || !literal) return { output: null, isFallacy: false };
    const [ant, cons] = implPair;
    switch (ruleId) {
      case "modus_ponens":
        if (literal === ant) {
          return { output: cons, isFallacy: false };
        }
        return { output: null, isFallacy: false };
      case "modus_tollens":
        if (literal === negateLiteral(cons)) {
          return { output: negateLiteral(ant), isFallacy: false };
        }
        return { output: null, isFallacy: false };
      case "affirming_consequent":
        if (literal === cons) {
          return { output: ant, isFallacy: true };
        }
        return { output: null, isFallacy: false };
      case "denying_antecedent":
        if (literal === negateLiteral(ant)) {
          return { output: negateLiteral(cons), isFallacy: true };
        }
        return { output: null, isFallacy: false };
    }
  }
  function evaluateCircuit(level, wires) {
    const nodeMap = /* @__PURE__ */ new Map();
    const nodeStates = {};
    for (const node of level.nodes) {
      nodeMap.set(node.id, node);
      nodeStates[node.id] = {
        outputFormula: node.kind === "premise" ? normalizeFormula(node.formula) : null,
        status: node.kind === "premise" ? "active" : "idle",
        inputFormulas: node.inputs.map(() => null)
      };
    }
    for (let pass = 0; pass < 6; pass++) {
      for (const node of level.nodes) {
        if (node.kind === "premise") continue;
        const state = nodeStates[node.id];
        const inputs = node.inputs.map(() => null);
        let incomingFallacyRule;
        let incomingFromGateId;
        for (const w of wires) {
          if (w.toNodeId === node.id && w.toPortIdx >= 0 && w.toPortIdx < inputs.length) {
            const srcState = nodeStates[w.fromNodeId];
            if (srcState && srcState.outputFormula) {
              inputs[w.toPortIdx] = srcState.outputFormula;
              if (srcState.status === "fallacy" && srcState.fallacyRule) {
                incomingFallacyRule = srcState.fallacyRule;
                incomingFromGateId = w.fromNodeId;
              }
            }
          }
        }
        state.inputFormulas = inputs;
        if (node.kind === "gate" && node.ruleId) {
          const res = evaluateGateRule(node.ruleId, inputs);
          state.outputFormula = res.output;
          if (res.output) {
            if (res.isFallacy || incomingFallacyRule) {
              state.status = "fallacy";
              state.fallacyRule = res.isFallacy ? node.ruleId : incomingFallacyRule;
            } else {
              state.status = "valid";
              state.fallacyRule = void 0;
            }
          } else {
            state.status = "idle";
            state.fallacyRule = void 0;
          }
        } else if (node.kind === "validator") {
          const received = inputs[0];
          if (!received) {
            state.status = "idle";
            state.outputFormula = null;
            state.fallacyRule = void 0;
          } else if (incomingFallacyRule) {
            state.status = "fallacy";
            state.outputFormula = received;
            state.fallacyRule = incomingFallacyRule;
          } else if (node.expectedFormula && normalizeFormula(received) === normalizeFormula(node.expectedFormula)) {
            state.status = "valid";
            state.outputFormula = received;
            state.fallacyRule = void 0;
          } else {
            state.status = "active";
            state.outputFormula = received;
            state.fallacyRule = void 0;
          }
        } else if (node.kind === "trap") {
          const received = inputs[0];
          if (received && incomingFallacyRule && incomingFromGateId) {
            state.status = "trapped";
            state.outputFormula = received;
            state.fallacyRule = incomingFallacyRule;
          } else if (received) {
            state.status = "active";
            state.outputFormula = received;
            state.fallacyRule = void 0;
          } else {
            state.status = "idle";
            state.outputFormula = null;
            state.fallacyRule = void 0;
          }
        }
      }
    }
    const trappedGateIds = [];
    const validValidatorIds = [];
    let triggeredFallacy = null;
    const extraCols = [];
    for (const node of level.nodes) {
      const st = nodeStates[node.id];
      if (node.kind === "gate" && node.ruleId === "contrapositive" && st.outputFormula && !extraCols.includes(st.outputFormula)) {
        extraCols.push(st.outputFormula);
      }
    }
    for (const node of level.nodes) {
      const st = nodeStates[node.id];
      if (node.kind === "validator") {
        if (st.status === "valid") {
          validValidatorIds.push(node.id);
        } else if (st.status === "fallacy" && st.fallacyRule && st.outputFormula) {
          const incomingWire = wires.find((w) => w.toNodeId === node.id);
          triggeredFallacy = {
            ruleId: st.fallacyRule,
            gateNodeId: incomingWire ? incomingWire.fromNodeId : node.id,
            conclusionFormula: st.outputFormula
          };
        }
      } else if (node.kind === "trap" && st.status === "trapped") {
        for (const w of wires) {
          if (w.toNodeId === node.id) {
            const src = nodeStates[w.fromNodeId];
            if (src && src.status === "fallacy" && !trappedGateIds.includes(w.fromNodeId)) {
              trappedGateIds.push(w.fromNodeId);
            }
          }
        }
      }
    }
    const allValidatorsValid = level.goal.requiredValidators.every(
      (id) => validValidatorIds.includes(id)
    );
    const allFallaciesTrapped = level.goal.requiredTrappedGates.every(
      (id) => trappedGateIds.includes(id)
    );
    const levelSolved = allValidatorsValid && allFallaciesTrapped && !triggeredFallacy;
    const truthTable = buildTruthTable(
      level,
      extraCols,
      triggeredFallacy,
      allValidatorsValid && level.goal.requiredValidators.length > 0,
      levelSolved
    );
    return {
      nodeStates,
      truthTable,
      levelSolved,
      triggeredFallacy,
      trappedGateIds,
      validValidatorIds
    };
  }
  function buildTruthTable(level, extraCols, triggeredFallacy, hasValidDeduction, levelSolved) {
    const vars = level.tableVars;
    const rowCount = 1 << vars.length;
    const rows = [];
    const activeConclusion = triggeredFallacy ? triggeredFallacy.conclusionFormula : level.tableConclusion;
    const premises = level.tablePremises.map(normalizeFormula);
    for (let i = 0; i < rowCount; i++) {
      const assignment = {};
      for (let v = 0; v < vars.length; v++) {
        const bit = i >> vars.length - 1 - v & 1;
        assignment[vars[v]] = bit === 0;
      }
      const premiseValues = premises.map((p) => evaluateFormula(p, assignment));
      const extraValues = extraCols.map((c) => evaluateFormula(c, assignment));
      const conclusionValue = activeConclusion ? evaluateFormula(activeConclusion, assignment) : null;
      const allPremisesTrue = premiseValues.every(Boolean);
      const isCounterexample = Boolean(triggeredFallacy) && allPremisesTrue && conclusionValue === false;
      const isValidMatch = !triggeredFallacy && (hasValidDeduction || levelSolved) && allPremisesTrue && conclusionValue === true;
      rows.push({
        assignment,
        premiseValues,
        extraValues,
        conclusionValue,
        allPremisesTrue,
        isValidMatch,
        isCounterexample
      });
    }
    let status = "awaiting";
    if (triggeredFallacy) {
      status = "invalid";
    } else if (levelSolved || hasValidDeduction) {
      status = "valid";
    }
    return {
      vars,
      premises,
      extraCols,
      conclusionLabel: activeConclusion ? `\u2234 ${activeConclusion}` : "\u2234 ?",
      rows,
      status
    };
  }

  // src/renderer.ts
  var CircuitRenderer = class {
    canvas;
    ctx;
    width = 800;
    height = 500;
    dpr = 1;
    bgPattern = null;
    bgImage;
    particles = [];
    shakeTime = 0;
    shakeIntensity = 0;
    time = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D context");
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.src = "assets/bg/chalkboard_slate.png";
      this.bgImage.onload = () => {
        this.bgPattern = this.ctx.createPattern(this.bgImage, "repeat");
      };
    }
    resize(cssWidth, cssHeight) {
      this.width = Math.max(240, cssWidth);
      this.height = Math.max(200, cssHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
    }
    getSize() {
      return { width: this.width, height: this.height };
    }
    triggerShake(intensity = 7, duration = 0.35) {
      this.shakeIntensity = intensity;
      this.shakeTime = duration;
    }
    spawnBurst(x, y, color, count = 16) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.45;
        const speed = 45 + Math.random() * 115;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.35,
          color,
          size: 2.2 + Math.random() * 2.8
        });
      }
      if (this.particles.length > 140) {
        this.particles.splice(0, this.particles.length - 140);
      }
    }
    update(dt) {
      this.time += dt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.08, dt);
        p.vy *= Math.pow(0.08, dt);
      }
    }
    /** Compute responsive pixel bounding boxes & port centers for all nodes in a level */
    computeLayout(level) {
      const W = this.width;
      const H = this.height;
      const isDense = level.nodes.length >= 7;
      const padX = Math.max(18, Math.min(44, W * 0.04));
      const padTop = Math.max(14, Math.min(34, H * 0.05));
      const hasTut = Boolean(level.tutorialSteps && level.tutorialSteps.length > 0);
      const padBottom = hasTut ? Math.max(46, H * 0.16) : Math.max(18, Math.min(36, H * 0.06));
      const usableW = Math.max(160, W - padX * 2);
      const usableH = Math.max(120, H - padTop - padBottom);
      const maxCols = level.nodes.some((n) => n.nx > 0.3 && n.nx < 0.45) ? 4 : 3;
      const baseW = Math.min(
        isDense ? 148 : 168,
        Math.max(92, usableW / maxCols * 0.78)
      );
      const baseH = Math.min(
        isDense ? 66 : 78,
        Math.max(46, usableH * (isDense ? 0.19 : 0.27))
      );
      return level.nodes.map((node) => {
        const cx = padX + node.nx * usableW;
        const cy = padTop + node.ny * usableH;
        const w = baseW;
        const h = baseH;
        const x = Math.max(12, Math.min(W - w - 12, cx - w / 2));
        const y = Math.max(10, Math.min(H - padBottom - h + 6, cy - h / 2));
        const inPorts = node.inputs.map((_, idx) => ({
          x,
          y: y + (idx + 1) / (node.inputs.length + 1) * h
        }));
        const outPorts = node.outputs.map((_, idx) => ({
          x: x + w,
          y: y + (idx + 1) / (node.outputs.length + 1) * h
        }));
        return { node, x, y, w, h, inPorts, outPorts };
      });
    }
    /** Hit-test a point against all ports (generous radius for touch) */
    hitTestPort(boxes, pt, radius = 22) {
      let best = null;
      for (const box of boxes) {
        box.outPorts.forEach((p, idx) => {
          const d = Math.hypot(pt.x - p.x, pt.y - p.y);
          if (d <= radius && (!best || d < best.dist)) {
            best = { nodeId: box.node.id, side: "out", portIdx: idx, pos: p, dist: d };
          }
        });
        box.inPorts.forEach((p, idx) => {
          const d = Math.hypot(pt.x - p.x, pt.y - p.y);
          if (d <= radius && (!best || d < best.dist)) {
            best = { nodeId: box.node.id, side: "in", portIdx: idx, pos: p, dist: d };
          }
        });
      }
      if (!best) return null;
      const found = best;
      return {
        nodeId: found.nodeId,
        side: found.side,
        portIdx: found.portIdx,
        pos: found.pos
      };
    }
    /** Hit-test a point against existing wires to allow click/tap-to-remove */
    hitTestWire(boxes, wires, pt, threshold = 14) {
      const boxMap = new Map(boxes.map((b) => [b.node.id, b]));
      for (const wire of wires) {
        const fromBox = boxMap.get(wire.fromNodeId);
        const toBox = boxMap.get(wire.toNodeId);
        if (!fromBox || !toBox) continue;
        const p0 = fromBox.outPorts[wire.fromPortIdx];
        const p3 = toBox.inPorts[wire.toPortIdx];
        if (!p0 || !p3) continue;
        const dx = Math.max(45, Math.abs(p3.x - p0.x) * 0.5);
        const p1 = { x: p0.x + dx, y: p0.y };
        const p2 = { x: p3.x - dx, y: p3.y };
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          const bx = cubicBezier(p0.x, p1.x, p2.x, p3.x, t);
          const by = cubicBezier(p0.y, p1.y, p2.y, p3.y, t);
          if (Math.hypot(pt.x - bx, pt.y - by) <= threshold) {
            return wire;
          }
        }
      }
      return null;
    }
    render(level, boxes, wires, nodeStates, dragWire, selectedPort, hoverWireId, activeTutorialStep) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      if (this.shakeTime > 0) {
        const mag = this.shakeIntensity * (this.shakeTime / 0.35);
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2
        );
      }
      this.drawChalkboardBackground(ctx);
      const boxMap = new Map(boxes.map((b) => [b.node.id, b]));
      if (activeTutorialStep?.fromNodeId && activeTutorialStep?.toNodeId) {
        const src = boxMap.get(activeTutorialStep.fromNodeId);
        const dst = boxMap.get(activeTutorialStep.toNodeId);
        if (src && dst && src.outPorts[0] && dst.inPorts[0]) {
          const targetPort = dst.inPorts.find((_, idx) => !wires.some((w) => w.toNodeId === dst.node.id && w.toPortIdx === idx)) || dst.inPorts[0];
          this.drawTutorialHintWire(ctx, src.outPorts[0], targetPort);
        }
      }
      for (const wire of wires) {
        const fromBox = boxMap.get(wire.fromNodeId);
        const toBox = boxMap.get(wire.toNodeId);
        if (!fromBox || !toBox) continue;
        const p0 = fromBox.outPorts[wire.fromPortIdx];
        const p3 = toBox.inPorts[wire.toPortIdx];
        if (!p0 || !p3) continue;
        const srcState = nodeStates[wire.fromNodeId];
        const dstState = nodeStates[wire.toNodeId];
        let color = "#38e8ff";
        let isAnimated = Boolean(srcState?.outputFormula);
        if (srcState?.status === "fallacy" || dstState?.status === "fallacy") {
          color = "#ff4d6d";
        } else if (dstState?.status === "trapped") {
          color = "#ffbe3b";
        } else if (dstState?.status === "valid" || srcState?.status === "valid") {
          color = "#39ff88";
        }
        const isHovered = wire.id === hoverWireId;
        this.drawWire(ctx, p0, p3, color, isAnimated, isHovered);
      }
      if (dragWire) {
        this.drawWire(ctx, dragWire.startPos, dragWire.currPos, "#38e8ff", false, true);
      }
      for (const box of boxes) {
        const evalState = nodeStates[box.node.id];
        this.drawNode(ctx, box, evalState, selectedPort);
      }
      for (const p of this.particles) {
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    drawChalkboardBackground(ctx) {
      ctx.fillStyle = "#151e25";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgPattern) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = this.bgPattern;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
      const step = 32;
      ctx.save();
      ctx.strokeStyle = "rgba(140, 195, 220, 0.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < this.width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.height);
      }
      for (let y = step; y < this.height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.width, y + 0.5);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(140, 195, 220, 0.14)";
      ctx.beginPath();
      for (let x = step * 4; x < this.width; x += step * 4) {
        for (let y = step * 4; y < this.height; y += step * 4) {
          ctx.moveTo(x - 4, y + 0.5);
          ctx.lineTo(x + 5, y + 0.5);
          ctx.moveTo(x + 0.5, y - 4);
          ctx.lineTo(x + 0.5, y + 5);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    drawTutorialHintWire(ctx, p0, p3) {
      const dx = Math.max(45, Math.abs(p3.x - p0.x) * 0.5);
      const p1 = { x: p0.x + dx, y: p0.y };
      const p2 = { x: p3.x - dx, y: p3.y };
      ctx.save();
      ctx.strokeStyle = "rgba(56, 232, 255, 0.55)";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -this.time * 42;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();
      ctx.restore();
    }
    drawWire(ctx, p0, p3, color, animated, highlighted) {
      const dx = Math.max(45, Math.abs(p3.x - p0.x) * 0.5);
      const p1 = { x: p0.x + dx, y: p0.y };
      const p2 = { x: p3.x - dx, y: p3.y };
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = highlighted ? 7 : 5;
      ctx.globalAlpha = highlighted ? 0.5 : 0.28;
      ctx.shadowColor = color;
      ctx.shadowBlur = highlighted ? 16 : 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = highlighted ? 3.4 : 2.6;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();
      if (animated) {
        const pulseCount = 2;
        for (let i = 0; i < pulseCount; i++) {
          const t = ((this.time * 0.55 + i / pulseCount) % 1 + 1) % 1;
          const px = cubicBezier(p0.x, p1.x, p2.x, p3.x, t);
          const py = cubicBezier(p0.y, p1.y, p2.y, p3.y, t);
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    drawNode(ctx, box, evalState, selectedPort) {
      const { node, x, y, w, h } = box;
      const status = evalState?.status ?? "idle";
      let accent = "#38e8ff";
      let bgFill = "rgba(18, 28, 36, 0.92)";
      if (node.kind === "premise") {
        accent = "#38e8ff";
      } else if (node.kind === "gate") {
        const isFallacyGate = node.ruleId === "affirming_consequent" || node.ruleId === "denying_antecedent";
        if (status === "fallacy") {
          accent = "#ff4d6d";
          bgFill = "rgba(46, 18, 26, 0.94)";
        } else if (status === "valid") {
          accent = "#39ff88";
          bgFill = "rgba(16, 38, 28, 0.94)";
        } else if (isFallacyGate) {
          accent = "#ffbe3b";
        } else {
          accent = "#7adfff";
        }
      } else if (node.kind === "validator") {
        if (status === "valid") {
          accent = "#39ff88";
          bgFill = "rgba(14, 44, 28, 0.95)";
        } else if (status === "fallacy") {
          accent = "#ff4d6d";
          bgFill = "rgba(52, 16, 25, 0.95)";
        } else {
          accent = "#c58aff";
        }
      } else if (node.kind === "trap") {
        if (status === "trapped") {
          accent = "#39ff88";
          bgFill = "rgba(20, 40, 28, 0.95)";
        } else {
          accent = "#ffbe3b";
          bgFill = "rgba(38, 28, 16, 0.92)";
        }
      }
      ctx.save();
      ctx.fillStyle = bgFill;
      ctx.strokeStyle = accent;
      ctx.lineWidth = status === "valid" || status === "fallacy" || status === "trapped" ? 2.4 : 1.7;
      ctx.shadowColor = accent;
      ctx.shadowBlur = status === "valid" || status === "fallacy" || status === "trapped" ? 14 : 6;
      drawRoundedRect(ctx, x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      const compact = w < 125;
      ctx.fillStyle = accent;
      ctx.font = `700 ${compact ? 9 : 10.5}px SpaceMono, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(node.title.toUpperCase(), x + w / 2, y + 6, w - 14);
      let mainText = node.formula;
      if (node.kind === "gate" && evalState?.outputFormula) {
        mainText = status === "fallacy" ? `INVALID: ${evalState.outputFormula}` : `OUT: ${evalState.outputFormula}`;
      } else if (node.kind === "trap" && status === "trapped") {
        mainText = "TRAPPED!";
      } else if (node.kind === "validator" && status === "valid") {
        mainText = `${node.formula}  \u2713`;
      } else if (node.kind === "validator" && status === "fallacy") {
        mainText = "FALLACY!";
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${compact ? 12 : 14}px SpaceMono, monospace`;
      ctx.textBaseline = "middle";
      ctx.fillText(mainText, x + w / 2, y + h * 0.52, w - 16);
      if (node.subtitle && h >= 54) {
        ctx.fillStyle = "#a9c1cf";
        ctx.font = `400 ${compact ? 9.5 : 11}px VarelaRound, sans-serif`;
        ctx.textBaseline = "bottom";
        ctx.fillText(node.subtitle, x + w / 2, y + h - 5, w - 14);
      }
      box.inPorts.forEach((p, idx) => {
        const isSelected = selectedPort?.nodeId === node.id && selectedPort.side === "in" && selectedPort.portIdx === idx;
        const connected = Boolean(evalState?.inputFormulas[idx]);
        this.drawPort(ctx, p, accent, connected, isSelected);
      });
      box.outPorts.forEach((p, idx) => {
        const isSelected = selectedPort?.nodeId === node.id && selectedPort.side === "out" && selectedPort.portIdx === idx;
        const active = Boolean(evalState?.outputFormula);
        this.drawPort(ctx, p, accent, active, isSelected);
      });
      ctx.restore();
    }
    drawPort(ctx, p, accent, active, selected) {
      ctx.save();
      const r = selected ? 8.5 : 6.5;
      if (selected) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4 + Math.sin(this.time * 8) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = active || selected ? accent : "#1a2833";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.shadowColor = accent;
      ctx.shadowBlur = active || selected ? 10 : 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  };
  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  }
  function drawRoundedRect(ctx, x, y, w, h, r) {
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

  // src/main.ts
  var SAVE_KEY = "truth_table_router_v1";
  var TruthTableRouterApp = class {
    canvas;
    boardContainer;
    renderer;
    audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: "ttr_muted"
    });
    audioLoaded = false;
    bgmStarted = false;
    // DOM references
    titleOverlay;
    modalBackdrop;
    modalBox;
    hudLevelPill;
    hudLevelTitle;
    hudScore;
    argQuote;
    argVars;
    goalChip;
    truthTableWrap;
    tableLegend;
    validatorStatus;
    tutorialBanner;
    tutStepBadge;
    tutText;
    btnMute;
    controlsHint;
    // Game state
    screen = "title";
    levelIndex = 0;
    wires = [];
    boxes = [];
    evalResult = null;
    score = 0;
    completedLevels = /* @__PURE__ */ new Set();
    levelSolvedAnnounced = false;
    lastFallacySignature = "";
    // Pointer / Wire drag state
    dragWire = null;
    selectedPort = null;
    hoverWireId = null;
    pointerPos = { x: 0, y: 0 };
    // Loop
    paused = false;
    lastTs = 0;
    rafId = 0;
    constructor() {
      this.canvas = document.getElementById("circuit-canvas");
      this.boardContainer = document.getElementById("board-container");
      this.titleOverlay = document.getElementById("title-overlay");
      this.modalBackdrop = document.getElementById("modal-backdrop");
      this.modalBox = document.getElementById("modal-box");
      this.hudLevelPill = document.getElementById("hud-level-pill");
      this.hudLevelTitle = document.getElementById("hud-level-title");
      this.hudScore = document.getElementById("hud-score");
      this.argQuote = document.getElementById("arg-quote");
      this.argVars = document.getElementById("arg-vars");
      this.goalChip = document.getElementById("goal-chip");
      this.truthTableWrap = document.getElementById("truth-table-wrap");
      this.tableLegend = document.getElementById("table-legend");
      this.validatorStatus = document.getElementById("validator-status");
      this.tutorialBanner = document.getElementById("tutorial-banner");
      this.tutStepBadge = document.getElementById("tut-step-badge");
      this.tutText = document.getElementById("tut-text");
      this.btnMute = document.getElementById("btn-mute");
      this.controlsHint = document.getElementById("controls-hint");
      this.renderer = new CircuitRenderer(this.canvas);
      this.initTouchCopy();
      this.bindUIEvents();
      this.bindCanvasEvents();
      this.registerWindowHandle();
      this.handleResize();
      window.addEventListener("resize", () => this.handleResize());
      void this.hydrateSave();
      void this.preloadAudio();
      this.loadLevel(0, false);
      void document.fonts?.ready.then(() => {
        this.handleResize();
      });
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    initTouchCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.controlsHint.textContent = "Drag from an output dot to an input dot, or tap two dots to connect. Tap a wire to remove it.";
      }
    }
    async hydrateSave() {
      try {
        const saved = await loadState(SAVE_KEY, {
          completedLevels: [],
          bestScore: 0
        });
        if (Array.isArray(saved.completedLevels)) {
          saved.completedLevels.forEach((id) => this.completedLevels.add(id));
        }
        if (typeof saved.bestScore === "number" && saved.bestScore > this.score) {
          this.score = saved.bestScore;
          this.updateScoreDisplay();
        }
      } catch {
      }
    }
    persistSave() {
      const payload = {
        completedLevels: Array.from(this.completedLevels),
        bestScore: this.score
      };
      void saveState(SAVE_KEY, payload);
    }
    async preloadAudio() {
      try {
        await this.audio.load({
          bgm: "assets/audio/bgm_focus.mp3",
          connect: "assets/audio/sfx_connect.wav",
          disconnect: "assets/audio/sfx_disconnect.wav",
          valid: "assets/audio/sfx_valid.wav",
          fallacy: "assets/audio/sfx_fallacy.wav",
          complete: "assets/audio/sfx_level_complete.wav",
          click: "assets/audio/sfx_click.wav"
        });
        this.audioLoaded = true;
        this.updateMuteButton();
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.audioLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    playSfx(key) {
      if (!this.audioLoaded) return;
      this.audio.unlock();
      this.audio.playSfx(key);
    }
    updateMuteButton() {
      this.btnMute.textContent = this.audio.isMuted() ? "Sound: Off" : "Sound: On";
    }
    bindUIEvents() {
      const startBtn = document.getElementById("btn-start");
      const coffeeBtn = document.getElementById("btn-coffee");
      const clearBtn = document.getElementById("btn-clear");
      const glossaryBtn = document.getElementById("btn-glossary");
      const levelsBtn = document.getElementById("btn-levels");
      startBtn.addEventListener("click", () => {
        this.unlockAndStartBgm();
        this.playSfx("click");
        this.startGame(0);
      });
      coffeeBtn.addEventListener("click", () => {
        this.unlockAndStartBgm();
        this.playSfx("click");
        this.startGame(LEVELS.length - 1);
      });
      clearBtn.addEventListener("click", () => {
        this.unlockAndStartBgm();
        this.playSfx("disconnect");
        this.clearWires();
      });
      glossaryBtn.addEventListener("click", () => {
        this.unlockAndStartBgm();
        this.playSfx("click");
        this.openGlossaryModal();
      });
      levelsBtn.addEventListener("click", () => {
        this.unlockAndStartBgm();
        this.playSfx("click");
        this.openLevelSelectModal();
      });
      this.btnMute.addEventListener("click", () => {
        this.unlockAndStartBgm();
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.modalBackdrop.addEventListener("click", (e) => {
        if (e.target === this.modalBackdrop) {
          this.closeModal();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          this.closeModal();
          this.selectedPort = null;
          this.dragWire = null;
        } else if ((e.key === "Enter" || e.key === " ") && this.screen === "title") {
          e.preventDefault();
          this.unlockAndStartBgm();
          this.startGame(0);
        }
      });
    }
    bindCanvasEvents() {
      const toLocal = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };
      this.canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        const pt = toLocal(e);
        const wire = this.renderer.hitTestWire(this.boxes, this.wires, pt, 16);
        if (wire) {
          this.removeWire(wire, pt);
        }
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        this.unlockAndStartBgm();
        const pt = toLocal(e);
        this.pointerPos = pt;
        if (e.button === 2) {
          const wire = this.renderer.hitTestWire(this.boxes, this.wires, pt, 16);
          if (wire) this.removeWire(wire, pt);
          return;
        }
        const hitPort = this.renderer.hitTestPort(this.boxes, pt, 24);
        if (hitPort) {
          this.canvas.setPointerCapture?.(e.pointerId);
          if (this.selectedPort && this.selectedPort.side !== hitPort.side && this.selectedPort.nodeId !== hitPort.nodeId) {
            const from = this.selectedPort.side === "out" ? this.selectedPort : hitPort;
            const to = this.selectedPort.side === "in" ? this.selectedPort : hitPort;
            this.connectPorts(from.nodeId, from.portIdx, to.nodeId, to.portIdx, hitPort.pos);
            this.selectedPort = null;
            this.dragWire = null;
            return;
          }
          if (hitPort.side === "out") {
            this.selectedPort = {
              nodeId: hitPort.nodeId,
              side: "out",
              portIdx: hitPort.portIdx
            };
            this.dragWire = {
              fromNodeId: hitPort.nodeId,
              fromPortIdx: hitPort.portIdx,
              startPos: hitPort.pos,
              currPos: pt
            };
            this.playSfx("click");
          } else {
            const existing = this.wires.find(
              (w) => w.toNodeId === hitPort.nodeId && w.toPortIdx === hitPort.portIdx
            );
            if (existing) {
              this.removeWire(existing, hitPort.pos);
            } else {
              this.selectedPort = {
                nodeId: hitPort.nodeId,
                side: "in",
                portIdx: hitPort.portIdx
              };
              this.playSfx("click");
            }
          }
          return;
        }
        const hitWire = this.renderer.hitTestWire(this.boxes, this.wires, pt, 14);
        if (hitWire) {
          this.removeWire(hitWire, pt);
          this.selectedPort = null;
          return;
        }
        this.selectedPort = null;
      });
      this.canvas.addEventListener("pointermove", (e) => {
        const pt = toLocal(e);
        this.pointerPos = pt;
        if (this.dragWire) {
          this.dragWire.currPos = pt;
          this.hoverWireId = null;
        } else {
          const hw = this.renderer.hitTestWire(this.boxes, this.wires, pt, 12);
          this.hoverWireId = hw ? hw.id : null;
        }
      });
      this.canvas.addEventListener("pointerup", (e) => {
        if (!this.dragWire) return;
        const pt = toLocal(e);
        const hitPort = this.renderer.hitTestPort(this.boxes, pt, 26);
        if (hitPort && hitPort.side === "in" && hitPort.nodeId !== this.dragWire.fromNodeId) {
          this.connectPorts(
            this.dragWire.fromNodeId,
            this.dragWire.fromPortIdx,
            hitPort.nodeId,
            hitPort.portIdx,
            hitPort.pos
          );
          this.selectedPort = null;
        }
        this.dragWire = null;
      });
    }
    connectPorts(fromNodeId, fromPortIdx, toNodeId, toPortIdx, sparkPos) {
      this.wires = this.wires.filter(
        (w) => !(w.toNodeId === toNodeId && w.toPortIdx === toPortIdx)
      );
      const dup = this.wires.some(
        (w) => w.fromNodeId === fromNodeId && w.fromPortIdx === fromPortIdx && w.toNodeId === toNodeId && w.toPortIdx === toPortIdx
      );
      if (!dup) {
        this.wires.push({
          id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fromNodeId,
          fromPortIdx,
          toNodeId,
          toPortIdx
        });
      }
      this.playSfx("connect");
      this.renderer.spawnBurst(sparkPos.x, sparkPos.y, "#38e8ff", 14);
      this.recomputeCircuit(true);
    }
    removeWire(wire, pos) {
      this.wires = this.wires.filter((w) => w.id !== wire.id);
      this.playSfx("disconnect");
      this.renderer.spawnBurst(pos.x, pos.y, "#9eb7c7", 10);
      this.lastFallacySignature = "";
      this.recomputeCircuit(false);
    }
    clearWires() {
      this.wires = [];
      this.dragWire = null;
      this.selectedPort = null;
      this.lastFallacySignature = "";
      this.recomputeCircuit(false);
    }
    startGame(levelIdx = 0) {
      this.screen = "playing";
      document.body.classList.remove("on-title");
      this.titleOverlay.classList.add("hidden");
      this.loadLevel(levelIdx, true);
      requestAnimationFrame(() => this.handleResize());
    }
    loadLevel(idx, showIntro = true) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
      const level = this.currentLevel();
      this.wires = [];
      this.dragWire = null;
      this.selectedPort = null;
      this.levelSolvedAnnounced = false;
      this.lastFallacySignature = "";
      this.hudLevelPill.textContent = level.badge;
      this.hudLevelTitle.textContent = level.name;
      this.updateScoreDisplay();
      this.argQuote.innerHTML = `<strong>ARGUMENT:</strong> ${escapeHtml(level.verbalArgument)}`;
      this.argVars.innerHTML = Object.entries(level.variables).map(
        ([sym, desc]) => `<span class="var-chip"><span>${escapeHtml(sym)}</span>${escapeHtml(desc)}</span>`
      ).join("");
      this.goalChip.textContent = level.goalText;
      this.handleResize();
      this.recomputeCircuit(false);
      if (showIntro && level.intro) {
        this.openConceptIntroModal(level);
      }
    }
    currentLevel() {
      return LEVELS[this.levelIndex];
    }
    updateScoreDisplay() {
      this.hudScore.textContent = `SCORE ${this.score}`;
    }
    handleResize() {
      const rect = this.boardContainer.getBoundingClientRect();
      this.renderer.resize(rect.width, rect.height);
      this.boxes = this.renderer.computeLayout(this.currentLevel());
    }
    recomputeCircuit(triggerFeedback) {
      const level = this.currentLevel();
      const res = evaluateCircuit(level, this.wires);
      this.evalResult = res;
      this.renderTruthTable(res);
      this.updateTutorialBanner();
      if (!triggerFeedback) return;
      if (res.triggeredFallacy) {
        const sig = `${level.id}:${res.triggeredFallacy.ruleId}:${res.triggeredFallacy.conclusionFormula}`;
        if (sig !== this.lastFallacySignature) {
          this.lastFallacySignature = sig;
          this.playSfx("fallacy");
          this.renderer.triggerShake(8, 0.38);
          const vBox = this.boxes.find((b) => b.node.kind === "validator");
          if (vBox) {
            this.renderer.spawnBurst(vBox.x + vBox.w / 2, vBox.y + vBox.h / 2, "#ff4d6d", 24);
          }
          this.openFallacyAlertModal(level, res.triggeredFallacy.ruleId);
        }
        return;
      }
      if (res.levelSolved && !this.levelSolvedAnnounced) {
        this.levelSolvedAnnounced = true;
        const firstClear = !this.completedLevels.has(level.id);
        this.completedLevels.add(level.id);
        this.score += firstClear ? level.isCoffeeBreak ? 300 : 150 : 50;
        this.updateScoreDisplay();
        this.persistSave();
        this.playSfx("valid");
        setTimeout(() => this.playSfx("complete"), 240);
        for (const box of this.boxes) {
          if (box.node.kind === "validator" || box.node.kind === "trap") {
            this.renderer.spawnBurst(box.x + box.w / 2, box.y + box.h / 2, "#39ff88", 28);
          }
        }
        setTimeout(() => {
          if (this.levelSolvedAnnounced && this.screen === "playing") {
            this.openLevelCompleteModal(level);
          }
        }, 650);
      }
    }
    getActiveTutorialStep() {
      const level = this.currentLevel();
      if (!level.tutorialSteps || level.tutorialSteps.length === 0) return null;
      if (this.evalResult?.levelSolved) return null;
      const p1ToG1 = this.wires.some((w) => w.fromNodeId === "p1" && w.toNodeId === "g1");
      const p2ToG1 = this.wires.some((w) => w.fromNodeId === "p2" && w.toNodeId === "g1");
      if (!p1ToG1) return level.tutorialSteps[0];
      if (!p2ToG1) return level.tutorialSteps[1];
      return level.tutorialSteps[2];
    }
    updateTutorialBanner() {
      const step = this.getActiveTutorialStep();
      if (step && this.screen === "playing") {
        this.tutStepBadge.textContent = step.badge;
        this.tutText.textContent = step.text;
        this.tutorialBanner.classList.add("visible");
      } else {
        this.tutorialBanner.classList.remove("visible");
      }
    }
    renderTruthTable(res) {
      const tt = res.truthTable;
      const level = this.currentLevel();
      this.validatorStatus.className = "status-pill";
      if (tt.status === "invalid") {
        this.validatorStatus.classList.add("invalid");
        this.validatorStatus.textContent = "FALLACY!";
      } else if (res.levelSolved && level.goal.requiredValidators.length === 0) {
        this.validatorStatus.classList.add("valid");
        this.validatorStatus.textContent = "TRAPPED \u2713";
      } else if (tt.status === "valid") {
        this.validatorStatus.classList.add("valid");
        this.validatorStatus.textContent = "VALID \u2713";
      } else {
        this.validatorStatus.textContent = "AWAITING";
      }
      const headers = [
        ...tt.vars,
        ...tt.premises,
        ...tt.extraCols,
        tt.conclusionLabel
      ];
      const thead = `<thead><tr>${headers.map((h, idx) => {
        const isConcl = idx === headers.length - 1;
        return `<th class="${isConcl ? "col-conclusion" : ""}">${escapeHtml(h)}</th>`;
      }).join("")}</tr></thead>`;
      const tbody = `<tbody>${tt.rows.map((row) => {
        const rowClass = row.isCounterexample ? "row-counterexample" : row.isValidMatch ? "row-valid" : "";
        const cells = [
          ...tt.vars.map((v) => Boolean(row.assignment[v])),
          ...row.premiseValues,
          ...row.extraValues,
          Boolean(row.conclusionValue)
        ];
        return `<tr class="${rowClass}">${cells.map((val) => `<td class="${val ? "val-t" : "val-f"}">${val ? "T" : "F"}</td>`).join("")}</tr>`;
      }).join("")}</tbody>`;
      this.truthTableWrap.innerHTML = `<table class="truth-table">${thead}${tbody}</table>`;
      if (tt.status === "invalid") {
        this.tableLegend.innerHTML = '<strong class="red">COUNTEREXAMPLE FOUND!</strong> In the red row, all premises are True (T), yet the conclusion is False (F). That proves the deduction is invalid!';
      } else if (res.levelSolved && level.goal.requiredValidators.length === 0) {
        this.tableLegend.innerHTML = '<strong class="green">FALLACY QUARANTINED!</strong> You trapped the invalid inference before it could corrupt the proof.';
      } else if (tt.status === "valid") {
        this.tableLegend.innerHTML = '<strong class="green">AIRTIGHT PROOF!</strong> Every highlighted neon-green row where all premises are True also makes the conclusion True.';
      } else {
        this.tableLegend.innerHTML = 'Wire premises through gates to test validity. <strong class="green">Green</strong> = valid entailment; <strong class="red">Red</strong> = counterexample fallacy.';
      }
    }
    openModal(html, theme = "cyan") {
      this.modalBox.className = `modal-box theme-${theme}`;
      this.modalBox.innerHTML = html;
      this.modalBackdrop.classList.add("open");
    }
    closeModal() {
      this.modalBackdrop.classList.remove("open");
    }
    openConceptIntroModal(level) {
      const intro = level.intro;
      if (!intro) return;
      this.openModal(
        `
      <div class="modal-kicker">${escapeHtml(intro.kicker)}</div>
      <h2 class="modal-title">${escapeHtml(intro.title)}</h2>
      <div class="modal-formula">${escapeHtml(intro.formula)}</div>
      <div class="modal-body">${escapeHtml(intro.body)}</div>
      <div class="modal-example">${escapeHtml(intro.example)}</div>
      <div class="modal-footer">
        <button id="modal-ok-btn" class="primary-btn" type="button">GOT IT \u2014 LET'S WIRE!</button>
      </div>
      `,
        intro.theme
      );
      document.getElementById("modal-ok-btn")?.addEventListener("click", () => {
        this.playSfx("click");
        this.closeModal();
      });
    }
    openFallacyAlertModal(level, ruleId) {
      const custom = level.fallacyExplanations?.[ruleId];
      const fallback = ruleId === "denying_antecedent" ? DEFAULT_FALLACY_INFO.denying_antecedent : DEFAULT_FALLACY_INFO.affirming_consequent;
      const info = custom ?? fallback;
      this.openModal(
        `
      <div class="modal-kicker">FORMAL FALLACY DETECTED</div>
      <h2 class="modal-title">${escapeHtml(info.title)}</h2>
      <div class="modal-formula">${escapeHtml(info.formula)}</div>
      <div class="modal-body">${escapeHtml(info.body)}</div>
      <div class="modal-example">${escapeHtml(info.counterexample)}</div>
      <div class="modal-footer">
        <button id="modal-fix-btn" class="secondary-btn" type="button">REMOVE RED WIRE</button>
        <button id="modal-close-btn" class="primary-btn" type="button">INSPECT TABLE</button>
      </div>
      `,
        "red"
      );
      document.getElementById("modal-fix-btn")?.addEventListener("click", () => {
        this.playSfx("disconnect");
        const badValidatorIds = new Set(
          level.nodes.filter((n) => n.kind === "validator" && this.evalResult?.nodeStates[n.id]?.status === "fallacy").map((n) => n.id)
        );
        this.wires = this.wires.filter((w) => !badValidatorIds.has(w.toNodeId));
        this.lastFallacySignature = "";
        this.recomputeCircuit(false);
        this.closeModal();
      });
      document.getElementById("modal-close-btn")?.addEventListener("click", () => {
        this.playSfx("click");
        this.closeModal();
      });
    }
    openLevelCompleteModal(level) {
      const isLast = this.levelIndex >= LEVELS.length - 1;
      this.openModal(
        `
      <div class="modal-kicker">${level.isCoffeeBreak ? "CHALLENGE COMPLETE!" : "PROOF VERIFIED!"}</div>
      <h2 class="modal-title">${escapeHtml(level.name)}</h2>
      <div class="modal-formula">SCORE: ${this.score}  |  PROOFS SOLVED: ${this.completedLevels.size}/${LEVELS.length}</div>
      <div class="modal-body">${escapeHtml(level.completionSummary)}</div>
      <div class="modal-footer">
        <button id="modal-stay-btn" class="secondary-btn" type="button">STAY ON BOARD</button>
        <button id="modal-next-btn" class="primary-btn" type="button">${isLast ? "PLAY AGAIN (LVL 1)" : "NEXT PROOF \u2192"}</button>
      </div>
      `,
        "green"
      );
      document.getElementById("modal-stay-btn")?.addEventListener("click", () => {
        this.playSfx("click");
        this.closeModal();
      });
      document.getElementById("modal-next-btn")?.addEventListener("click", () => {
        this.playSfx("click");
        this.closeModal();
        this.loadLevel(isLast ? 0 : this.levelIndex + 1, true);
      });
    }
    openGlossaryModal() {
      const itemsHtml = GLOSSARY_ENTRIES.map(
        (g) => `
      <div class="glossary-item">
        <div class="glossary-head">
          <span class="glossary-name">${escapeHtml(g.term)}</span>
          <span class="glossary-tag ${g.tagKind}">${escapeHtml(g.tag)}</span>
        </div>
        <div class="modal-formula" style="margin:6px 0;padding:6px 8px;font-size:13px;">${escapeHtml(g.formula)}</div>
        <div style="font-size:13.5px;color:#d8e8f2;line-height:1.4;">${escapeHtml(g.plainMeaning)}</div>
        <div style="font-size:12.5px;color:#9eb7c7;margin-top:4px;line-height:1.35;"><em>Example:</em> ${escapeHtml(g.example)}</div>
      </div>`
      ).join("");
      this.openModal(
        `
      <div class="modal-kicker">K-12 SYMBOLIC LOGIC HANDBOOK</div>
      <h2 class="modal-title">Logic Glossary &amp; Rules</h2>
      ${itemsHtml}
      <div class="modal-footer">
        <button id="modal-close-btn" class="primary-btn" type="button">CLOSE GLOSSARY</button>
      </div>
      `,
        "amber"
      );
      document.getElementById("modal-close-btn")?.addEventListener("click", () => {
        this.playSfx("click");
        this.closeModal();
      });
    }
    openLevelSelectModal() {
      const cards = LEVELS.map((lvl) => {
        const done = this.completedLevels.has(lvl.id);
        return `
        <button class="level-card-btn ${done ? "done" : ""}" data-lvl="${lvl.index}" type="button">
          <div class="level-card-num">${escapeHtml(lvl.badge)} ${done ? "\u2713 SOLVED" : ""}</div>
          <div class="level-card-name">${escapeHtml(lvl.name)}</div>
          <div class="level-card-sub">${escapeHtml(lvl.tableVars.join(", "))} Truth Table</div>
        </button>`;
      }).join("");
      this.openModal(
        `
      <div class="modal-kicker">PROOF CIRCUIT CAMPAIGN</div>
      <h2 class="modal-title">Select a Level</h2>
      <div class="level-grid">${cards}</div>
      <div class="modal-footer">
        <button id="modal-close-btn" class="secondary-btn" type="button">CLOSE</button>
      </div>
      `,
        "cyan"
      );
      this.modalBox.querySelectorAll("[data-lvl]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.lvl || "0");
          this.playSfx("click");
          this.closeModal();
          this.screen = "playing";
          this.titleOverlay.classList.add("hidden");
          this.loadLevel(idx, true);
        });
      });
      document.getElementById("modal-close-btn")?.addEventListener("click", () => {
        this.playSfx("click");
        this.closeModal();
      });
    }
    step(dt) {
      this.renderer.update(dt);
      const level = this.currentLevel();
      const nodeStates = this.evalResult?.nodeStates ?? {};
      const activeTut = this.screen === "playing" ? this.getActiveTutorialStep() : null;
      this.renderer.render(
        level,
        this.boxes,
        this.wires,
        nodeStates,
        this.dragWire,
        this.selectedPort,
        this.hoverWireId,
        activeTut
      );
    }
    loop(ts) {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTs) / 1e3));
      this.lastTs = ts;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = requestAnimationFrame((next) => this.loop(next));
    }
    getSnapshot() {
      const level = this.currentLevel();
      return {
        screen: this.screen,
        levelIndex: this.levelIndex,
        levelId: level.id,
        score: this.score,
        lives: 3,
        wireCount: this.wires.length,
        completedLevels: Array.from(this.completedLevels),
        validatorStatus: this.evalResult?.truthTable.status ?? "awaiting",
        trappedCount: this.evalResult?.trappedGateIds.length ?? 0,
        player: { x: Math.round(this.pointerPos.x), y: Math.round(this.pointerPos.y) }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        startGame(levelIndex = 0) {
          self.startGame(levelIndex);
        },
        loadLevel(levelIndex) {
          self.loadLevel(levelIndex, false);
        },
        clearWires() {
          self.clearWires();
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
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => new TruthTableRouterApp());
  } else {
    new TruthTableRouterApp();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL2xvZ2ljLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IEdsb3NzYXJ5RW50cnksIExldmVsRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnU3ltYm9sczogLT4sIH4sIFx1MjIzNCcsXG4gICAgdGFnOiAnQkFTSUNTJyxcbiAgICB0YWdLaW5kOiAnc3ltYm9sJyxcbiAgICBmb3JtdWxhOiAnUCAtPiBRICAgfCAgIH5QICAgfCAgIFx1MjIzNCBRJyxcbiAgICBwbGFpbk1lYW5pbmc6XG4gICAgICAnXCJQIC0+IFFcIiBtZWFucyBcIklmIFAsIHRoZW4gUS5cIiBUaGUgdGlsZGUgXCJ+XCIgbWVhbnMgXCJOT1RcIiAoc28gflAgbWVhbnMgXCJub3QgUFwiKS4gVGhlIHRocmVlIGRvdHMgXCJcdTIyMzRcIiBtZWFuIFwiVGhlcmVmb3JlLlwiJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0lmIFAgPSBcIkl0IGlzIHJhaW5pbmdcIiBhbmQgUSA9IFwiR3JvdW5kIGlzIHdldFwiLCB0aGVuIFAgLT4gUSBtZWFucyBcIklmIGl0IGlzIHJhaW5pbmcsIHRoZSBncm91bmQgaXMgd2V0LlwiJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdUcnV0aCBUYWJsZScsXG4gICAgdGFnOiAnVkFMSURBVE9SJyxcbiAgICB0YWdLaW5kOiAnc3ltYm9sJyxcbiAgICBmb3JtdWxhOiAnQWxsIFByZW1pc2VzID0gVCAgPT0+ICBDb25jbHVzaW9uID0gVCcsXG4gICAgcGxhaW5NZWFuaW5nOlxuICAgICAgJ0EgY2hhcnQgdGVzdGluZyBldmVyeSBwb3NzaWJsZSBUcnVlIChUKSBhbmQgRmFsc2UgKEYpIGNvbWJpbmF0aW9uLiBBbiBhcmd1bWVudCBpcyBWQUxJRCBvbmx5IGlmIGV2ZXJ5IHJvdyB3aGVyZSBhbGwgcHJlbWlzZXMgYXJlIFRydWUgQUxTTyBtYWtlcyB0aGUgY29uY2x1c2lvbiBUcnVlLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdJZiBldmVuIE9ORSByb3cgaGFzIFRydWUgcHJlbWlzZXMgYW5kIGEgRmFsc2UgY29uY2x1c2lvbiwgdGhhdCByb3cgaXMgYSBDb3VudGVyZXhhbXBsZVx1MjAxNGFuZCB0aGUgYXJndW1lbnQgaXMgSU5WQUxJRCEnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ01vZHVzIFBvbmVucycsXG4gICAgdGFnOiAnVkFMSUQgUlVMRScsXG4gICAgdGFnS2luZDogJ3ZhbGlkJyxcbiAgICBmb3JtdWxhOiAnUCAtPiBRLCAgUCAgIFx1MjIzNCAgUScsXG4gICAgcGxhaW5NZWFuaW5nOlxuICAgICAgJ1wiQWZmaXJtaW5nIHRoZSBGcm9udCBIYWxmLlwiIElmIHlvdSBrbm93IFwiSWYgUCwgdGhlbiBRXCIgaXMgdHJ1ZSwgQU5EIFAgaGFwcGVucywgdGhlbiBRIE1VU1QgaGFwcGVuLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdJZiBpdCByYWlucyAoUCksIE1heWEgYnJpbmdzIGFuIHVtYnJlbGxhIChRKS4gSXQgaXMgcmFpbmluZyAoUCkuIFRoZXJlZm9yZSwgTWF5YSBicmluZ3MgYW4gdW1icmVsbGEgKFEpLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTW9kdXMgVG9sbGVucycsXG4gICAgdGFnOiAnVkFMSUQgUlVMRScsXG4gICAgdGFnS2luZDogJ3ZhbGlkJyxcbiAgICBmb3JtdWxhOiAnUCAtPiBRLCAgflEgICBcdTIyMzQgIH5QJyxcbiAgICBwbGFpbk1lYW5pbmc6XG4gICAgICAnXCJEZW55aW5nIHRoZSBCYWNrIEhhbGYuXCIgSWYgUCBhbHdheXMgY2F1c2VzIFEsIGFuZCBRIGRpZCBOT1QgaGFwcGVuICh+USksIHRoZW4gUCBjb3VsZCBOT1QgaGF2ZSBoYXBwZW5lZCAoflApLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdJZiBTYW0gYXRlIHRoZSBjb29raWVzIChQKSwgdGhlcmUgYXJlIGNydW1icyAoUSkuIE5vIGNydW1icyAoflEpLiBUaGVyZWZvcmUsIFNhbSBkaWQgbm90IGVhdCB0aGUgY29va2llcyAoflApLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQ29udHJhcG9zaXRpdmUnLFxuICAgIHRhZzogJ0VRVUlWQUxFTkNFJyxcbiAgICB0YWdLaW5kOiAndmFsaWQnLFxuICAgIGZvcm11bGE6ICdQIC0+IFEgICA9PT0gICB+USAtPiB+UCcsXG4gICAgcGxhaW5NZWFuaW5nOlxuICAgICAgJ1wiRmxpcCAmIE5lZ2F0ZSFcIiBTd2FwcGluZyBQIGFuZCBRIGFuZCBhZGRpbmcgTk9UICh+KSB0byBib3RoIGNyZWF0ZXMgYSBicmFuZC1uZXcgc3RhdGVtZW50IHdpdGggdGhlIGV4YWN0IHNhbWUgdHJ1dGggdGFibGUuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ1wiSWYgdGhlIGJ1cyBpcyBsYXRlLCBBbGV4IG1pc3NlcyBob21lcm9vbVwiIG1lYW5zIHRoZSBleGFjdCBzYW1lIHRoaW5nIGFzIFwiSWYgQWxleCBtYWRlIGhvbWVyb29tLCB0aGUgYnVzIHdhcyBub3QgbGF0ZS5cIicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQWZmaXJtaW5nIHRoZSBDb25zZXF1ZW50JyxcbiAgICB0YWc6ICdGQUxMQUNZJyxcbiAgICB0YWdLaW5kOiAnZmFsbGFjeScsXG4gICAgZm9ybXVsYTogJ1AgLT4gUSwgIFEgICBcdTIyMzQgIFAgIChJTlZBTElEISknLFxuICAgIHBsYWluTWVhbmluZzpcbiAgICAgICdBIHNuZWFreSBiYWNrd2FyZCB0cmFwISBKdXN0IGJlY2F1c2UgUSBoYXBwZW5lZCBkb2VzIE5PVCBwcm92ZSBQIGNhdXNlZCBpdFx1MjAxNHNvbWV0aGluZyBlbHNlIGNvdWxkIGhhdmUgY2F1c2VkIFEuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0lmIExlbyBzdHVkaWVzIGFsbCBuaWdodCAoUCksIGhlIHBhc3NlcyAoUSkuIExlbyBwYXNzZWQgKFEpLiBEb2VzIHRoYXQgcHJvdmUgaGUgc3R1ZGllZCBhbGwgbmlnaHQ/IE5vISBIZSBtaWdodCBhbHJlYWR5IGtub3cgdGhlIHRvcGljLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGVueWluZyB0aGUgQW50ZWNlZGVudCcsXG4gICAgdGFnOiAnRkFMTEFDWScsXG4gICAgdGFnS2luZDogJ2ZhbGxhY3knLFxuICAgIGZvcm11bGE6ICdQIC0+IFEsICB+UCAgIFx1MjIzNCAgflEgIChJTlZBTElEISknLFxuICAgIHBsYWluTWVhbmluZzpcbiAgICAgICdBc3N1bWluZyB0aGF0IHdpdGhvdXQgUCwgUSBpcyBpbXBvc3NpYmxlLiBFdmVuIGlmIFAgZGlkIG5vdCBoYXBwZW4sIFEgbWlnaHQgc3RpbGwgYmUgdHJ1ZSBmb3IgYW5vdGhlciByZWFzb24hJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0lmIHlvdSBhcmUgaW4gUm9ib3RpY3MgQ2x1YiAoUCksIHlvdSBjYW4gdXNlIHRoZSAzRCBwcmludGVyIChRKS4gSm9yZGFuIGlzIG5vdCBpbiBSb2JvdGljcyAoflApLiBDb3VsZCBKb3JkYW4gc3RpbGwgdXNlIGl0IHdpdGggYSB0ZWFjaGVyIHBhc3M/IFllcyEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfRkFMTEFDWV9JTkZPID0ge1xuICBhZmZpcm1pbmdfY29uc2VxdWVudDoge1xuICAgIHRpdGxlOiAnRmFsbGFjeSBDYXVnaHQ6IEFmZmlybWluZyB0aGUgQ29uc2VxdWVudCEnLFxuICAgIGZvcm11bGE6ICdQIC0+IFEsICBRICAgXHUyMjM0ICBQICAgW0lOVkFMSURdJyxcbiAgICBib2R5OlxuICAgICAgJ1NlZWluZyB0aGUgcmVzdWx0IChRKSBkb2VzIE5PVCBwcm92ZSB0aGUgc3BlY2lmaWMgY2F1c2UgKFApIGhhcHBlbmVkISBMb29rIGF0IHRoZSBmbGFzaGluZyByZWQgQ291bnRlcmV4YW1wbGUgcm93IGluIHRoZSBUcnV0aCBUYWJsZTogUCBpcyBGYWxzZSwgUSBpcyBUcnVlLCB5ZXQgYWxsIHByZW1pc2VzIGFyZSBzdGlsbCBUcnVlLicsXG4gICAgY291bnRlcmV4YW1wbGU6XG4gICAgICAnRXZlcnlkYXkgQ291bnRlcmV4YW1wbGU6IFwiSWYgaXQgcmFpbnMgKFApLCB0aGUgbGF3biBpcyB3ZXQgKFEpLiBUaGUgbGF3biBpcyB3ZXQgKFEpLlwiIE1heWJlIHNvbWVvbmUgdHVybmVkIG9uIHRoZSBzcHJpbmtsZXIgaW5zdGVhZCBvZiByYWluIScsXG4gIH0sXG4gIGRlbnlpbmdfYW50ZWNlZGVudDoge1xuICAgIHRpdGxlOiAnRmFsbGFjeSBDYXVnaHQ6IERlbnlpbmcgdGhlIEFudGVjZWRlbnQhJyxcbiAgICBmb3JtdWxhOiAnUCAtPiBRLCAgflAgICBcdTIyMzQgIH5RICAgW0lOVkFMSURdJyxcbiAgICBib2R5OlxuICAgICAgJ0p1c3QgYmVjYXVzZSB0aGUgXCJJZlwiIHBhcnQgKFApIGRpZCBOT1QgaGFwcGVuIGRvZXNuXFwndCBtZWFuIHRoZSByZXN1bHQgKFEpIGNhblxcJ3QgaGFwcGVuIHNvbWUgb3RoZXIgd2F5ISBDaGVjayB0aGUgcmVkIENvdW50ZXJleGFtcGxlIHJvdyB3aGVyZSBQIGlzIEZhbHNlIGFuZCBRIGlzIFRydWUuJyxcbiAgICBjb3VudGVyZXhhbXBsZTpcbiAgICAgICdFdmVyeWRheSBDb3VudGVyZXhhbXBsZTogXCJJZiB5b3UgYXJlIGEgZG9nIChQKSwgeW91IGhhdmUgNCBsZWdzIChRKS4gV2hpc2tlcnMgaXMgbm90IGEgZG9nICh+UCkuXCIgV2hpc2tlcnMgY291bGQgYmUgYSBjYXQgYW5kIHN0aWxsIGhhdmUgNCBsZWdzIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbERlZltdID0gW1xuICB7XG4gICAgaWQ6ICdsdmwtMS1tb2R1cy1wb25lbnMnLFxuICAgIGluZGV4OiAwLFxuICAgIG5hbWU6ICdUaGUgUmFpbiAmIFVtYnJlbGxhJyxcbiAgICBiYWRnZTogJ0xWTCAxLzYnLFxuICAgIHZlcmJhbEFyZ3VtZW50OlxuICAgICAgJ0lmIGl0IGlzIHJhaW5pbmcgKFApLCB0aGVuIE1heWEgYnJpbmdzIGFuIHVtYnJlbGxhIChRKS4gSXQgaXMgcmFpbmluZyAoUCkuIFRoZXJlZm9yZSwgTWF5YSBicmluZ3MgYW4gdW1icmVsbGEgKFEpLicsXG4gICAgdmFyaWFibGVzOiB7XG4gICAgICBQOiAnSXQgaXMgcmFpbmluZycsXG4gICAgICBROiAnTWF5YSBicmluZ3MgYW4gdW1icmVsbGEnLFxuICAgIH0sXG4gICAgZ29hbFRleHQ6ICdHb2FsOiBXaXJlIGJvdGggcHJlbWlzZXMgdGhyb3VnaCBNb2R1cyBQb25lbnMgaW50byB0aGUgXHUyMjM0IFEgVmFsaWRhdG9yLicsXG4gICAgdGFibGVWYXJzOiBbJ1AnLCAnUSddLFxuICAgIHRhYmxlUHJlbWlzZXM6IFsnUCAtPiBRJywgJ1AnXSxcbiAgICB0YWJsZUNvbmNsdXNpb246ICdRJyxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3AxJyxcbiAgICAgICAga2luZDogJ3ByZW1pc2UnLFxuICAgICAgICB0aXRsZTogJ1ByZW1pc2UgMScsXG4gICAgICAgIGZvcm11bGE6ICdQIC0+IFEnLFxuICAgICAgICBzdWJ0aXRsZTogJ0lmIHJhaW4sIHRoZW4gdW1icmVsbGEnLFxuICAgICAgICBueDogMC4xNixcbiAgICAgICAgbnk6IDAuMjgsXG4gICAgICAgIGlucHV0czogW10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AyJyxcbiAgICAgICAga2luZDogJ3ByZW1pc2UnLFxuICAgICAgICB0aXRsZTogJ1ByZW1pc2UgMicsXG4gICAgICAgIGZvcm11bGE6ICdQJyxcbiAgICAgICAgc3VidGl0bGU6ICdJdCBpcyByYWluaW5nJyxcbiAgICAgICAgbng6IDAuMTYsXG4gICAgICAgIG55OiAwLjY4LFxuICAgICAgICBpbnB1dHM6IFtdLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnMScsXG4gICAgICAgIGtpbmQ6ICdnYXRlJyxcbiAgICAgICAgdGl0bGU6ICdNb2R1cyBQb25lbnMnLFxuICAgICAgICBmb3JtdWxhOiAnUC0+USwgUCA9PiBRJyxcbiAgICAgICAgc3VidGl0bGU6ICdBZmZpcm0gZnJvbnQgaGFsZicsXG4gICAgICAgIG54OiAwLjUsXG4gICAgICAgIG55OiAwLjQ4LFxuICAgICAgICBydWxlSWQ6ICdtb2R1c19wb25lbnMnLFxuICAgICAgICBpbnB1dHM6IFsnSU4gMScsICdJTiAyJ10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3YxJyxcbiAgICAgICAga2luZDogJ3ZhbGlkYXRvcicsXG4gICAgICAgIHRpdGxlOiAnVmFsaWRhdG9yJyxcbiAgICAgICAgZm9ybXVsYTogJ1x1MjIzNCBRJyxcbiAgICAgICAgc3VidGl0bGU6ICdNYXlhIGJyaW5ncyB1bWJyZWxsYScsXG4gICAgICAgIG54OiAwLjg0LFxuICAgICAgICBueTogMC40OCxcbiAgICAgICAgZXhwZWN0ZWRGb3JtdWxhOiAnUScsXG4gICAgICAgIGlucHV0czogWydQUk9PRiddLFxuICAgICAgICBvdXRwdXRzOiBbXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBnb2FsOiB7XG4gICAgICByZXF1aXJlZFZhbGlkYXRvcnM6IFsndjEnXSxcbiAgICAgIHJlcXVpcmVkVHJhcHBlZEdhdGVzOiBbXSxcbiAgICB9LFxuICAgIHR1dG9yaWFsU3RlcHM6IFtcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdTVEVQIDEvMycsXG4gICAgICAgIHRleHQ6ICdEcmFnIGEgd2lyZSBmcm9tIFByZW1pc2UgMSAoUCAtPiBRKSByaWdodC1zaWRlIGRvdCB0byBNb2R1cyBQb25lbnMgSU4gMSAob3IgdGFwIGJvdGggZG90cykuJyxcbiAgICAgICAgZnJvbU5vZGVJZDogJ3AxJyxcbiAgICAgICAgdG9Ob2RlSWQ6ICdnMScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBiYWRnZTogJ1NURVAgMi8zJyxcbiAgICAgICAgdGV4dDogJ0dyZWF0ISBOb3cgd2lyZSBQcmVtaXNlIDIgKFApIGludG8gTW9kdXMgUG9uZW5zIElOIDIgdG8gdHJpZ2dlciB0aGUgZGVkdWN0aW9uLicsXG4gICAgICAgIGZyb21Ob2RlSWQ6ICdwMicsXG4gICAgICAgIHRvTm9kZUlkOiAnZzEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdTVEVQIDMvMycsXG4gICAgICAgIHRleHQ6ICdNb2R1cyBQb25lbnMgb3V0cHV0cyBRISBXaXJlIGl0cyBPVVQgZG90IGludG8gdGhlIFZhbGlkYXRvciAoXHUyMjM0IFEpIHRvIGxpZ2h0IHVwIHRoZSBUcnV0aCBUYWJsZS4nLFxuICAgICAgICBmcm9tTm9kZUlkOiAnZzEnLFxuICAgICAgICB0b05vZGVJZDogJ3YxJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb21wbGV0aW9uU3VtbWFyeTpcbiAgICAgICdZb3UgYnVpbHQgeW91ciBmaXJzdCBhaXJ0aWdodCBwcm9vZiB1c2luZyBNb2R1cyBQb25lbnMhIEluIHRoZSBUcnV0aCBUYWJsZSwgdGhlIG9ubHkgcm93IHdoZXJlIGJvdGggUCAtPiBRIGFuZCBQIGFyZSBUcnVlIChyb3cgMSkgQUxTTyBtYWtlcyBRIFRydWUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbHZsLTItbW9kdXMtdG9sbGVucycsXG4gICAgaW5kZXg6IDEsXG4gICAgbmFtZTogJ1RoZSBNaWRuaWdodCBTbmFjaycsXG4gICAgYmFkZ2U6ICdMVkwgMi82JyxcbiAgICB2ZXJiYWxBcmd1bWVudDpcbiAgICAgICdJZiBTYW0gYXRlIHRoZSBjb29raWVzIChQKSwgdGhlbiB0aGVyZSBhcmUgY3J1bWJzIG9uIHRoZSBjb3VudGVyIChRKS4gVGhlcmUgYXJlIE5PIGNydW1icyAoflEpLiBUaGVyZWZvcmUsIFNhbSBkaWQgTk9UIGVhdCB0aGUgY29va2llcyAoflApLicsXG4gICAgdmFyaWFibGVzOiB7XG4gICAgICBQOiAnU2FtIGF0ZSB0aGUgY29va2llcycsXG4gICAgICBROiAnQ3J1bWJzIG9uIHRoZSBjb3VudGVyJyxcbiAgICB9LFxuICAgIGdvYWxUZXh0OiAnR29hbDogQ2hvb3NlIHRoZSByaWdodCBpbmZlcmVuY2UgZ2F0ZSB0byBwcm92ZSBcdTIyMzQgflAuJyxcbiAgICB0YWJsZVZhcnM6IFsnUCcsICdRJ10sXG4gICAgdGFibGVQcmVtaXNlczogWydQIC0+IFEnLCAnflEnXSxcbiAgICB0YWJsZUNvbmNsdXNpb246ICd+UCcsXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMScsXG4gICAgICAgIGtpbmQ6ICdwcmVtaXNlJyxcbiAgICAgICAgdGl0bGU6ICdQcmVtaXNlIDEnLFxuICAgICAgICBmb3JtdWxhOiAnUCAtPiBRJyxcbiAgICAgICAgc3VidGl0bGU6ICdJZiBjb29raWVzIGVhdGVuLCBjcnVtYnMnLFxuICAgICAgICBueDogMC4xNixcbiAgICAgICAgbnk6IDAuMjgsXG4gICAgICAgIGlucHV0czogW10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AyJyxcbiAgICAgICAga2luZDogJ3ByZW1pc2UnLFxuICAgICAgICB0aXRsZTogJ1ByZW1pc2UgMicsXG4gICAgICAgIGZvcm11bGE6ICd+UScsXG4gICAgICAgIHN1YnRpdGxlOiAnTm8gY3J1bWJzIGZvdW5kJyxcbiAgICAgICAgbng6IDAuMTYsXG4gICAgICAgIG55OiAwLjcyLFxuICAgICAgICBpbnB1dHM6IFtdLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnMScsXG4gICAgICAgIGtpbmQ6ICdnYXRlJyxcbiAgICAgICAgdGl0bGU6ICdNb2R1cyBQb25lbnMnLFxuICAgICAgICBmb3JtdWxhOiAnUC0+USwgUCA9PiBRJyxcbiAgICAgICAgc3VidGl0bGU6ICdOZWVkcyBQIChub3QgflEpJyxcbiAgICAgICAgbng6IDAuNSxcbiAgICAgICAgbnk6IDAuMjYsXG4gICAgICAgIHJ1bGVJZDogJ21vZHVzX3BvbmVucycsXG4gICAgICAgIGlucHV0czogWydJTiAxJywgJ0lOIDInXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzInLFxuICAgICAgICBraW5kOiAnZ2F0ZScsXG4gICAgICAgIHRpdGxlOiAnTW9kdXMgVG9sbGVucycsXG4gICAgICAgIGZvcm11bGE6ICdQLT5RLCB+USA9PiB+UCcsXG4gICAgICAgIHN1YnRpdGxlOiAnRGVueSBiYWNrIGhhbGYnLFxuICAgICAgICBueDogMC41LFxuICAgICAgICBueTogMC43MixcbiAgICAgICAgcnVsZUlkOiAnbW9kdXNfdG9sbGVucycsXG4gICAgICAgIGlucHV0czogWydJTiAxJywgJ0lOIDInXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndjEnLFxuICAgICAgICBraW5kOiAndmFsaWRhdG9yJyxcbiAgICAgICAgdGl0bGU6ICdWYWxpZGF0b3InLFxuICAgICAgICBmb3JtdWxhOiAnXHUyMjM0IH5QJyxcbiAgICAgICAgc3VidGl0bGU6ICdTYW0gZGlkIG5vdCBlYXQgY29va2llcycsXG4gICAgICAgIG54OiAwLjg0LFxuICAgICAgICBueTogMC41LFxuICAgICAgICBleHBlY3RlZEZvcm11bGE6ICd+UCcsXG4gICAgICAgIGlucHV0czogWydQUk9PRiddLFxuICAgICAgICBvdXRwdXRzOiBbXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBnb2FsOiB7XG4gICAgICByZXF1aXJlZFZhbGlkYXRvcnM6IFsndjEnXSxcbiAgICAgIHJlcXVpcmVkVHJhcHBlZEdhdGVzOiBbXSxcbiAgICB9LFxuICAgIGludHJvOiB7XG4gICAgICBraWNrZXI6ICdORVcgUlVMRSBVTkxPQ0tFRCcsXG4gICAgICB0aXRsZTogJ01vZHVzIFRvbGxlbnMgKFwiRGVueWluZyB0aGUgQmFjayBIYWxmXCIpJyxcbiAgICAgIGZvcm11bGE6ICdQIC0+IFEsICAgflEgICAgXHUyMjM0ICAgflAnLFxuICAgICAgYm9keTpcbiAgICAgICAgJ1doZW4gd2Uga25vdyBcIklmIFAsIHRoZW4gUVwiIGlzIHRydWUsIGFuZCB3ZSBkaXNjb3ZlciBRIGRpZCBOT1QgaGFwcGVuICh+USksIHdlIGNhbiB3b3JrIGJhY2t3YXJkIHdpdGggMTAwJSBjZXJ0YWludHk6IFAgY291bGQgTk9UIGhhdmUgaGFwcGVuZWQgKH5QKSEnLFxuICAgICAgZXhhbXBsZTpcbiAgICAgICAgJ1RoaW5rIG9mIGl0IGxpa2UgZGV0ZWN0aXZlIHdvcms6IE5vIGNydW1icyBvbiB0aGUgY291bnRlciAoflEpIHByb3ZlcyBTYW0gZGlkblxcJ3QgcmFpZCB0aGUgY29va2llIGphciAoflApLicsXG4gICAgICB0aGVtZTogJ2N5YW4nLFxuICAgIH0sXG4gICAgY29tcGxldGlvblN1bW1hcnk6XG4gICAgICAnRGV0ZWN0aXZlIHByb29mIGNvbXBsZXRlISBNb2R1cyBUb2xsZW5zIHdvcmtzIGJlY2F1c2Ugd2hlbiBQIC0+IFEgYW5kIH5RIGFyZSBib3RoIFRydWUgKHJvdyA0OiBQPUYsIFE9RiksIH5QIGlzIGd1YXJhbnRlZWQgdG8gYmUgVHJ1ZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsdmwtMy1zdHVkeS10cmFwJyxcbiAgICBpbmRleDogMixcbiAgICBuYW1lOiAnVGhlIFN0dWR5IFRyYXAnLFxuICAgIGJhZGdlOiAnTFZMIDMvNicsXG4gICAgdmVyYmFsQXJndW1lbnQ6XG4gICAgICAnSWYgTGVvIHN0dWRpZXMgYWxsIG5pZ2h0IChQKSwgdGhlbiBoZSBwYXNzZXMgdGhlIHF1aXogKFEpLiBMZW8gcGFzc2VkIHRoZSBxdWl6IChRKS4gU29tZW9uZSBjbGFpbXM6IFwiVGhlcmVmb3JlLCBMZW8gc3R1ZGllZCBhbGwgbmlnaHQgKFApIVwiIFx1MjAxNCBUZXN0IG9yIFRyYXAgdGhpcyBmYWxsYWN5IScsXG4gICAgdmFyaWFibGVzOiB7XG4gICAgICBQOiAnTGVvIHN0dWRpZWQgYWxsIG5pZ2h0JyxcbiAgICAgIFE6ICdMZW8gcGFzc2VkIHRoZSBxdWl6JyxcbiAgICB9LFxuICAgIGdvYWxUZXh0OiAnR29hbDogV2lyZSB0aGUgcHJlbWlzZXMgaW50byB0aGUgRmFsbGFjeSBHYXRlLCB0aGVuIHJvdXRlIGl0IGludG8gdGhlIEZBTExBQ1kgVFJBUCEnLFxuICAgIHRhYmxlVmFyczogWydQJywgJ1EnXSxcbiAgICB0YWJsZVByZW1pc2VzOiBbJ1AgLT4gUScsICdRJ10sXG4gICAgdGFibGVDb25jbHVzaW9uOiAnUCcsXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMScsXG4gICAgICAgIGtpbmQ6ICdwcmVtaXNlJyxcbiAgICAgICAgdGl0bGU6ICdQcmVtaXNlIDEnLFxuICAgICAgICBmb3JtdWxhOiAnUCAtPiBRJyxcbiAgICAgICAgc3VidGl0bGU6ICdJZiBzdHVkeSBhbGwgbmlnaHQsIHBhc3MnLFxuICAgICAgICBueDogMC4xNixcbiAgICAgICAgbnk6IDAuMjgsXG4gICAgICAgIGlucHV0czogW10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AyJyxcbiAgICAgICAga2luZDogJ3ByZW1pc2UnLFxuICAgICAgICB0aXRsZTogJ1ByZW1pc2UgMicsXG4gICAgICAgIGZvcm11bGE6ICdRJyxcbiAgICAgICAgc3VidGl0bGU6ICdMZW8gcGFzc2VkIHRoZSBxdWl6JyxcbiAgICAgICAgbng6IDAuMTYsXG4gICAgICAgIG55OiAwLjcyLFxuICAgICAgICBpbnB1dHM6IFtdLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnMScsXG4gICAgICAgIGtpbmQ6ICdnYXRlJyxcbiAgICAgICAgdGl0bGU6ICdBZmZpcm1pbmcgQ29uc2VxdWVudCcsXG4gICAgICAgIGZvcm11bGE6ICdQLT5RLCBRID0+IFAgPycsXG4gICAgICAgIHN1YnRpdGxlOiAnU3VzcGljaW91cyBqdW1wIScsXG4gICAgICAgIG54OiAwLjUsXG4gICAgICAgIG55OiAwLjUsXG4gICAgICAgIHJ1bGVJZDogJ2FmZmlybWluZ19jb25zZXF1ZW50JyxcbiAgICAgICAgaW5wdXRzOiBbJ0lOIDEnLCAnSU4gMiddLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd2MScsXG4gICAgICAgIGtpbmQ6ICd2YWxpZGF0b3InLFxuICAgICAgICB0aXRsZTogJ1ZhbGlkYXRvcicsXG4gICAgICAgIGZvcm11bGE6ICdcdTIyMzQgUCcsXG4gICAgICAgIHN1YnRpdGxlOiAnVGVzdCBpZiB2YWxpZC4uLicsXG4gICAgICAgIG54OiAwLjg0LFxuICAgICAgICBueTogMC4yOCxcbiAgICAgICAgZXhwZWN0ZWRGb3JtdWxhOiAnUCcsXG4gICAgICAgIGlucHV0czogWydQUk9PRiddLFxuICAgICAgICBvdXRwdXRzOiBbXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEnLFxuICAgICAgICBraW5kOiAndHJhcCcsXG4gICAgICAgIHRpdGxlOiAnRmFsbGFjeSBUcmFwJyxcbiAgICAgICAgZm9ybXVsYTogJ1FVQVJBTlRJTkUnLFxuICAgICAgICBzdWJ0aXRsZTogJ0xvY2sgaW52YWxpZCBsb2dpYyBoZXJlJyxcbiAgICAgICAgbng6IDAuODQsXG4gICAgICAgIG55OiAwLjcyLFxuICAgICAgICBpbnB1dHM6IFsnVFJBUCddLFxuICAgICAgICBvdXRwdXRzOiBbXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBnb2FsOiB7XG4gICAgICByZXF1aXJlZFZhbGlkYXRvcnM6IFtdLFxuICAgICAgcmVxdWlyZWRUcmFwcGVkR2F0ZXM6IFsnZzEnXSxcbiAgICB9LFxuICAgIGludHJvOiB7XG4gICAgICBraWNrZXI6ICdXQVRDSCBPVVQ6IEZPUk1BTCBGQUxMQUNZJyxcbiAgICAgIHRpdGxlOiAnQWZmaXJtaW5nIHRoZSBDb25zZXF1ZW50ICYgVGhlIEZhbGxhY3kgVHJhcCcsXG4gICAgICBmb3JtdWxhOiAnUCAtPiBRLCAgIFEgICAgXHUyMjM0ICAgUCAgIChJTlZBTElEISknLFxuICAgICAgYm9keTpcbiAgICAgICAgJ05vdCBldmVyeSBhcmd1bWVudCB0aGF0IHNvdW5kcyBzbW9vdGggaXMgdmFsaWQhIFRyeSB3aXJpbmcgQWZmaXJtaW5nIHRoZSBDb25zZXF1ZW50IGludG8gdGhlIFZhbGlkYXRvciB0byBzZWUgdGhlIHJlZCBDb3VudGVyZXhhbXBsZVx1MjAxNHRoZW4gcm91dGUgaXQgaW50byB0aGUgRkFMTEFDWSBUUkFQIGJpbiB0byBxdWFyYW50aW5lIGl0IScsXG4gICAgICBleGFtcGxlOlxuICAgICAgICAnV2h5IGlzIGl0IGEgdHJhcD8gUGFzc2luZyBhIHF1aXogKFEpIGRvZXNuXFwndCBwcm92ZSBMZW8gcHVsbGVkIGFuIGFsbC1uaWdodGVyIChQKS4gTWF5YmUgTGVvIGFscmVhZHkgdW5kZXJzdG9vZCB0aGUgY2hhcHRlciEnLFxuICAgICAgdGhlbWU6ICdhbWJlcicsXG4gICAgfSxcbiAgICBmYWxsYWN5RXhwbGFuYXRpb25zOiB7XG4gICAgICBhZmZpcm1pbmdfY29uc2VxdWVudDoge1xuICAgICAgICB0aXRsZTogJ0ZhbGxhY3kgQWxlcnQ6IEFmZmlybWluZyB0aGUgQ29uc2VxdWVudCEnLFxuICAgICAgICBmb3JtdWxhOiAnUCAtPiBRLCAgUSAgIFx1MjIzNCAgUCAgIFtJTlZBTElEXScsXG4gICAgICAgIGJvZHk6XG4gICAgICAgICAgJ0xvb2sgYXQgcm93IDMgaW4gdGhlIFRydXRoIFRhYmxlIChQID0gRiwgUSA9IFQpOiBCb3RoIHByZW1pc2VzIFwiUCAtPiBRXCIgYW5kIFwiUVwiIGFyZSBUUlVFLCB5ZXQgdGhlIGNvbmNsdXNpb24gXCJQXCIgaXMgRkFMU0UhIFRoYXQgc2luZ2xlIGNvdW50ZXJleGFtcGxlIGJyZWFrcyB0aGUgcHJvb2YuJyxcbiAgICAgICAgY291bnRlcmV4YW1wbGU6XG4gICAgICAgICAgJ0xlbyBjb3VsZCBwYXNzIHRoZSBxdWl6IChRID0gVHJ1ZSkgV0lUSE9VVCBzdHVkeWluZyBhbGwgbmlnaHQgKFAgPSBGYWxzZSlcdTIwMTRmb3IgZXhhbXBsZSwgaGUgcGFpZCBhdHRlbnRpb24gaW4gY2xhc3MhIENsaWNrIHRoZSByZWQgd2lyZSB0byByZW1vdmUgaXQsIHRoZW4gd2lyZSB0aGUgZ2F0ZSBpbnRvIHRoZSBGQUxMQUNZIFRSQVAuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBjb21wbGV0aW9uU3VtbWFyeTpcbiAgICAgICdGYWxsYWN5IHF1YXJhbnRpbmVkISBZb3Ugc3BvdHRlZCBBZmZpcm1pbmcgdGhlIENvbnNlcXVlbnQgYW5kIHRyYXBwZWQgaXQgaW5zdGVhZCBvZiBsZXR0aW5nIGEgYnJva2VuIGFyZ3VtZW50IHNsaXAgaW50byB0aGUgVmFsaWRhdG9yLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2x2bC00LWNvbnRyYXBvc2l0aXZlJyxcbiAgICBpbmRleDogMyxcbiAgICBuYW1lOiAnVGhlIENvbnRyYXBvc2l0aXZlIFNob3J0Y3V0JyxcbiAgICBiYWRnZTogJ0xWTCA0LzYnLFxuICAgIHZlcmJhbEFyZ3VtZW50OlxuICAgICAgJ0lmIHRoZSBidXMgaXMgbGF0ZSAoUCksIHRoZW4gQWxleCBtaXNzZXMgaG9tZXJvb20gKFEpLiBBbGV4IGRpZCBOT1QgbWlzcyBob21lcm9vbSAoflEpLiBGbGlwIFAgLT4gUSB3aXRoIHRoZSBDb250cmFwb3NpdGl2ZSwgdGhlbiB1c2UgTW9kdXMgUG9uZW5zIHRvIHByb3ZlIH5QIScsXG4gICAgdmFyaWFibGVzOiB7XG4gICAgICBQOiAnVGhlIGJ1cyBpcyBsYXRlJyxcbiAgICAgIFE6ICdBbGV4IG1pc3NlcyBob21lcm9vbScsXG4gICAgfSxcbiAgICBnb2FsVGV4dDogJ0dvYWw6IFRyYW5zZm9ybSBQIC0+IFEgaW50byB+USAtPiB+UCB2aWEgQ29udHJhcG9zaXRpdmUsIHRoZW4gd2lyZSB3aXRoIH5RIGludG8gTW9kdXMgUG9uZW5zIC0+IFx1MjIzNCB+UC4nLFxuICAgIHRhYmxlVmFyczogWydQJywgJ1EnXSxcbiAgICB0YWJsZVByZW1pc2VzOiBbJ1AgLT4gUScsICd+USddLFxuICAgIHRhYmxlQ29uY2x1c2lvbjogJ35QJyxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3AxJyxcbiAgICAgICAga2luZDogJ3ByZW1pc2UnLFxuICAgICAgICB0aXRsZTogJ1ByZW1pc2UgMScsXG4gICAgICAgIGZvcm11bGE6ICdQIC0+IFEnLFxuICAgICAgICBzdWJ0aXRsZTogJ0lmIGJ1cyBsYXRlLCBtaXNzIGNsYXNzJyxcbiAgICAgICAgbng6IDAuMTMsXG4gICAgICAgIG55OiAwLjI4LFxuICAgICAgICBpbnB1dHM6IFtdLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMicsXG4gICAgICAgIGtpbmQ6ICdwcmVtaXNlJyxcbiAgICAgICAgdGl0bGU6ICdQcmVtaXNlIDInLFxuICAgICAgICBmb3JtdWxhOiAnflEnLFxuICAgICAgICBzdWJ0aXRsZTogJ0FsZXggbWFkZSBob21lcm9vbScsXG4gICAgICAgIG54OiAwLjEzLFxuICAgICAgICBueTogMC43MixcbiAgICAgICAgaW5wdXRzOiBbXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzEnLFxuICAgICAgICBraW5kOiAnZ2F0ZScsXG4gICAgICAgIHRpdGxlOiAnQ29udHJhcG9zaXRpdmUnLFxuICAgICAgICBmb3JtdWxhOiAnQS0+QiA9PiB+Qi0+fkEnLFxuICAgICAgICBzdWJ0aXRsZTogJ0ZsaXAgJiBuZWdhdGUgYm90aCcsXG4gICAgICAgIG54OiAwLjM5LFxuICAgICAgICBueTogMC4yOCxcbiAgICAgICAgcnVsZUlkOiAnY29udHJhcG9zaXRpdmUnLFxuICAgICAgICBpbnB1dHM6IFsnSU4nXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzInLFxuICAgICAgICBraW5kOiAnZ2F0ZScsXG4gICAgICAgIHRpdGxlOiAnTW9kdXMgUG9uZW5zJyxcbiAgICAgICAgZm9ybXVsYTogJ0EtPkIsIEEgPT4gQicsXG4gICAgICAgIHN1YnRpdGxlOiAnQXBwbHkgZmxpcHBlZCBydWxlJyxcbiAgICAgICAgbng6IDAuNjQsXG4gICAgICAgIG55OiAwLjUyLFxuICAgICAgICBydWxlSWQ6ICdtb2R1c19wb25lbnMnLFxuICAgICAgICBpbnB1dHM6IFsnSU4gMScsICdJTiAyJ10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3YxJyxcbiAgICAgICAga2luZDogJ3ZhbGlkYXRvcicsXG4gICAgICAgIHRpdGxlOiAnVmFsaWRhdG9yJyxcbiAgICAgICAgZm9ybXVsYTogJ1x1MjIzNCB+UCcsXG4gICAgICAgIHN1YnRpdGxlOiAnQnVzIHdhcyBOT1QgbGF0ZScsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC41MixcbiAgICAgICAgZXhwZWN0ZWRGb3JtdWxhOiAnflAnLFxuICAgICAgICBpbnB1dHM6IFsnUFJPT0YnXSxcbiAgICAgICAgb3V0cHV0czogW10sXG4gICAgICB9LFxuICAgIF0sXG4gICAgZ29hbDoge1xuICAgICAgcmVxdWlyZWRWYWxpZGF0b3JzOiBbJ3YxJ10sXG4gICAgICByZXF1aXJlZFRyYXBwZWRHYXRlczogW10sXG4gICAgfSxcbiAgICBpbnRybzoge1xuICAgICAga2lja2VyOiAnTkVXIEVRVUlWQUxFTkNFOiBDT05UUkFQT1NJVElWRScsXG4gICAgICB0aXRsZTogJ0ZsaXAgJiBOZWdhdGUhIChQIC0+IFEgID09PSAgflEgLT4gflApJyxcbiAgICAgIGZvcm11bGE6ICdQIC0+IFEgICBpcyBpZGVudGljYWwgdG8gICB+USAtPiB+UCcsXG4gICAgICBib2R5OlxuICAgICAgICAnQSBDb250cmFwb3NpdGl2ZSBnYXRlIGZsaXBzIGFuIFwiSWYtVGhlblwiIHN0YXRlbWVudCBiYWNrd2FyZCBhbmQgcHV0cyBOT1QgKH4pIG9uIGJvdGggc2lkZXMuIFdhdGNoIHRoZSBUcnV0aCBUYWJsZSB3aGVuIHlvdSB3aXJlIGl0OiBQIC0+IFEgYW5kIH5RIC0+IH5QIGhhdmUgdGhlIEVYQUNUIHNhbWUgVC9GL1QvVCBjb2x1bW4hJyxcbiAgICAgIGV4YW1wbGU6XG4gICAgICAgICdUaGF0XFwncyB3aHkgTW9kdXMgVG9sbGVucyB3b3JrcyEgT25jZSB5b3UgZmxpcCBQIC0+IFEgaW50byB+USAtPiB+UCwgb3JkaW5hcnkgTW9kdXMgUG9uZW5zIHByb3ZlcyB+UC4nLFxuICAgICAgdGhlbWU6ICdncmVlbicsXG4gICAgfSxcbiAgICBjb21wbGV0aW9uU3VtbWFyeTpcbiAgICAgICdCcmlsbGlhbnQgY2hhaW4hIE5vdGljZSBob3cgdGhlIH5RIC0+IH5QIGNvbHVtbiBpbiB0aGUgVHJ1dGggVGFibGUgbWF0Y2hlcyBQIC0+IFEgcm93IGZvciByb3cgKFQsIEYsIFQsIFQpLiBUaGV5IGFyZSBsb2dpY2FsbHkgaWRlbnRpY2FsIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2x2bC01LWRlbnlpbmctYW50ZWNlZGVudCcsXG4gICAgaW5kZXg6IDQsXG4gICAgbmFtZTogJ1RoZSBDbHViIFBhc3MnLFxuICAgIGJhZGdlOiAnTFZMIDUvNicsXG4gICAgdmVyYmFsQXJndW1lbnQ6XG4gICAgICAnSWYgeW91IGFyZSBpbiBSb2JvdGljcyBDbHViIChQKSwgeW91IGNhbiB1c2UgdGhlIDNEIHByaW50ZXIgKFEpLiBKb3JkYW4gaXMgTk9UIGluIFJvYm90aWNzICh+UClcdTIwMTRzb21lb25lIHdyb25nbHkgY2xhaW1zIEpvcmRhbiBjYW5cXCd0IHVzZSBpdCAoflEpLiBNZWFud2hpbGUsIFNhbSBjYW5ub3QgdXNlIHRoZSBwcmludGVyICh+USksIHByb3ZpbmcgU2FtIGlzblxcJ3QgaW4gUm9ib3RpY3MgKH5QKS4nLFxuICAgIHZhcmlhYmxlczoge1xuICAgICAgUDogJ0luIFJvYm90aWNzIENsdWInLFxuICAgICAgUTogJ0NhbiB1c2UgM0QgcHJpbnRlcicsXG4gICAgfSxcbiAgICBnb2FsVGV4dDogJ0dvYWw6IFByb3ZlIFx1MjIzNCB+UCB2aWEgTW9kdXMgVG9sbGVucyBBTkQgdHJhcCBEZW55aW5nIHRoZSBBbnRlY2VkZW50IScsXG4gICAgdGFibGVWYXJzOiBbJ1AnLCAnUSddLFxuICAgIHRhYmxlUHJlbWlzZXM6IFsnUCAtPiBRJywgJ35RJ10sXG4gICAgdGFibGVDb25jbHVzaW9uOiAnflAnLFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncDEnLFxuICAgICAgICBraW5kOiAncHJlbWlzZScsXG4gICAgICAgIHRpdGxlOiAnUnVsZScsXG4gICAgICAgIGZvcm11bGE6ICdQIC0+IFEnLFxuICAgICAgICBzdWJ0aXRsZTogJ1JvYm90aWNzIC0+IDNEIHByaW50ZXInLFxuICAgICAgICBueDogMC4xNCxcbiAgICAgICAgbnk6IDAuNSxcbiAgICAgICAgaW5wdXRzOiBbXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDInLFxuICAgICAgICBraW5kOiAncHJlbWlzZScsXG4gICAgICAgIHRpdGxlOiAnRmFjdCBBJyxcbiAgICAgICAgZm9ybXVsYTogJ35RJyxcbiAgICAgICAgc3VidGl0bGU6ICdDYW5ub3QgdXNlIDNEIHByaW50ZXInLFxuICAgICAgICBueDogMC4xNCxcbiAgICAgICAgbnk6IDAuMixcbiAgICAgICAgaW5wdXRzOiBbXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDMnLFxuICAgICAgICBraW5kOiAncHJlbWlzZScsXG4gICAgICAgIHRpdGxlOiAnRmFjdCBCJyxcbiAgICAgICAgZm9ybXVsYTogJ35QJyxcbiAgICAgICAgc3VidGl0bGU6ICdOb3QgaW4gUm9ib3RpY3MgQ2x1YicsXG4gICAgICAgIG54OiAwLjE0LFxuICAgICAgICBueTogMC44LFxuICAgICAgICBpbnB1dHM6IFtdLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnMScsXG4gICAgICAgIGtpbmQ6ICdnYXRlJyxcbiAgICAgICAgdGl0bGU6ICdNb2R1cyBUb2xsZW5zJyxcbiAgICAgICAgZm9ybXVsYTogJ1AtPlEsIH5RID0+IH5QJyxcbiAgICAgICAgc3VidGl0bGU6ICdWYWxpZCBkZWR1Y3Rpb24nLFxuICAgICAgICBueDogMC41LFxuICAgICAgICBueTogMC4yNixcbiAgICAgICAgcnVsZUlkOiAnbW9kdXNfdG9sbGVucycsXG4gICAgICAgIGlucHV0czogWydJTiAxJywgJ0lOIDInXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzInLFxuICAgICAgICBraW5kOiAnZ2F0ZScsXG4gICAgICAgIHRpdGxlOiAnRGVueWluZyBBbnRlY2VkZW50JyxcbiAgICAgICAgZm9ybXVsYTogJ1AtPlEsIH5QID0+IH5RID8nLFxuICAgICAgICBzdWJ0aXRsZTogJ0NoZWNrIGZvciBmYWxsYWN5IScsXG4gICAgICAgIG54OiAwLjUsXG4gICAgICAgIG55OiAwLjc0LFxuICAgICAgICBydWxlSWQ6ICdkZW55aW5nX2FudGVjZWRlbnQnLFxuICAgICAgICBpbnB1dHM6IFsnSU4gMScsICdJTiAyJ10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3YxJyxcbiAgICAgICAga2luZDogJ3ZhbGlkYXRvcicsXG4gICAgICAgIHRpdGxlOiAnVmFsaWRhdG9yJyxcbiAgICAgICAgZm9ybXVsYTogJ1x1MjIzNCB+UCcsXG4gICAgICAgIHN1YnRpdGxlOiAnTm90IGluIFJvYm90aWNzIENsdWInLFxuICAgICAgICBueDogMC44NSxcbiAgICAgICAgbnk6IDAuMjYsXG4gICAgICAgIGV4cGVjdGVkRm9ybXVsYTogJ35QJyxcbiAgICAgICAgaW5wdXRzOiBbJ1BST09GJ10sXG4gICAgICAgIG91dHB1dHM6IFtdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MScsXG4gICAgICAgIGtpbmQ6ICd0cmFwJyxcbiAgICAgICAgdGl0bGU6ICdGYWxsYWN5IFRyYXAnLFxuICAgICAgICBmb3JtdWxhOiAnUVVBUkFOVElORScsXG4gICAgICAgIHN1YnRpdGxlOiAnVHJhcCBpbnZhbGlkIGxvZ2ljJyxcbiAgICAgICAgbng6IDAuODUsXG4gICAgICAgIG55OiAwLjc0LFxuICAgICAgICBpbnB1dHM6IFsnVFJBUCddLFxuICAgICAgICBvdXRwdXRzOiBbXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBnb2FsOiB7XG4gICAgICByZXF1aXJlZFZhbGlkYXRvcnM6IFsndjEnXSxcbiAgICAgIHJlcXVpcmVkVHJhcHBlZEdhdGVzOiBbJ2cyJ10sXG4gICAgfSxcbiAgICBpbnRybzoge1xuICAgICAga2lja2VyOiAnTkVXIEZBTExBQ1k6IERFTllJTkcgVEhFIEFOVEVDRURFTlQnLFxuICAgICAgdGl0bGU6ICdEb25cXCd0IENvbmZ1c2UgflAgd2l0aCB+USEnLFxuICAgICAgZm9ybXVsYTogJ1AgLT4gUSwgICB+UCAgICBcdTIyMzQgICB+USAgIChJTlZBTElEISknLFxuICAgICAgYm9keTpcbiAgICAgICAgJ1ByZW1pc2UgMSAoUCAtPiBRKSBjYW4gc3BsaXQgaW50byBUV08gd2lyZXMhIFJvdXRlIHRoZSB2YWxpZCB+USBwYXRoIHRocm91Z2ggTW9kdXMgVG9sbGVucyB0byB0aGUgVmFsaWRhdG9yLCBhbmQgcm91dGUgdGhlIGludmFsaWQgflAgcGF0aCB0aHJvdWdoIERlbnlpbmcgdGhlIEFudGVjZWRlbnQgaW50byB0aGUgRmFsbGFjeSBUcmFwLicsXG4gICAgICBleGFtcGxlOlxuICAgICAgICAnTm90IGJlaW5nIGluIFJvYm90aWNzIENsdWIgKH5QKSBkb2VzIE5PVCBiYW4gSm9yZGFuIGZyb20gdGhlIDNEIHByaW50ZXJcdTIwMTRBcnQgQ2x1YiBvciBhIHRlYWNoZXIgcGFzcyBtaWdodCBhbHNvIGdyYW50IGFjY2VzcyEnLFxuICAgICAgdGhlbWU6ICdhbWJlcicsXG4gICAgfSxcbiAgICBmYWxsYWN5RXhwbGFuYXRpb25zOiB7XG4gICAgICBkZW55aW5nX2FudGVjZWRlbnQ6IHtcbiAgICAgICAgdGl0bGU6ICdGYWxsYWN5IEFsZXJ0OiBEZW55aW5nIHRoZSBBbnRlY2VkZW50IScsXG4gICAgICAgIGZvcm11bGE6ICdQIC0+IFEsICB+UCAgIFx1MjIzNCAgflEgICBbSU5WQUxJRF0nLFxuICAgICAgICBib2R5OlxuICAgICAgICAgICdFdmVuIGlmIEpvcmRhbiBpcyBOT1QgaW4gUm9ib3RpY3MgQ2x1YiAoUCA9IEZhbHNlKSwgSm9yZGFuIGNvdWxkIHN0aWxsIHVzZSB0aGUgM0QgcHJpbnRlciAoUSA9IFRydWUpIHdpdGggYSB0ZWFjaGVyXFwncyBwZXJtaXNzaW9uISBUaGF0IG1ha2VzIFAgLT4gUSBUcnVlIGFuZCB+UCBUcnVlLCB3aGlsZSB+USBpcyBGYWxzZS4nLFxuICAgICAgICBjb3VudGVyZXhhbXBsZTpcbiAgICAgICAgICAnUmVtb3ZlIHRoZSByZWQgd2lyZSBmcm9tIHRoZSBWYWxpZGF0b3IgYW5kIHJvdXRlIERlbnlpbmcgdGhlIEFudGVjZWRlbnQgaW50byB0aGUgRkFMTEFDWSBUUkFQIGluc3RlYWQhJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBjb21wbGV0aW9uU3VtbWFyeTpcbiAgICAgICdEdWFsLWNpcmN1aXQgbWFzdGVyeSEgWW91IHByb3ZlZCB+UCBjbGVhbmx5IHdpdGggTW9kdXMgVG9sbGVucyB3aGlsZSBxdWFyYW50aW5pbmcgRGVueWluZyB0aGUgQW50ZWNlZGVudC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsdmwtNi1jb2ZmZWUtYnJlYWsnLFxuICAgIGluZGV4OiA1LFxuICAgIG5hbWU6ICdDb2ZmZWUgQnJlYWsgUHJvb2YgQ2hhbGxlbmdlJyxcbiAgICBiYWRnZTogJ0JPTlVTIDYvNicsXG4gICAgaXNDb2ZmZWVCcmVhazogdHJ1ZSxcbiAgICB2ZXJiYWxBcmd1bWVudDpcbiAgICAgICdTY2hvb2wgV29ya2Zsb3c6IElmIHlvdSBmaW5pc2ggeW91ciBwcm9qZWN0IGJ5IDggUE0gKFApLCB5b3UgZ2V0IDggaG91cnMgb2Ygc2xlZXAgKFEpLiBJZiB5b3UgZ2V0IDggaG91cnMgb2Ygc2xlZXAgKFEpLCB5b3UgZmVlbCBlbmVyZ2l6ZWQgZm9yIHlvdXIgbW9ybmluZyBwcmVzZW50YXRpb24gKFIpLiBZb3UgZmluaXNoZWQgYnkgOCBQTSAoUCkhIENoYWluIHR3byBNb2R1cyBQb25lbnMgZ2F0ZXMgdG8gcHJvdmUgXHUyMjM0IFJcdTIwMTRhbmQgdHJhcCB0aGUgc25lYWt5IEFmZmlybWluZyBDb25zZXF1ZW50IGRlY295IScsXG4gICAgdmFyaWFibGVzOiB7XG4gICAgICBQOiAnRmluaXNoIHByb2plY3QgYnkgOCBQTScsXG4gICAgICBROiAnR2V0IDggaG91cnMgb2Ygc2xlZXAnLFxuICAgICAgUjogJ0VuZXJnaXplZCBmb3IgcHJlc2VudGF0aW9uJyxcbiAgICB9LFxuICAgIGdvYWxUZXh0OiAnR29hbDogQ2hhaW4gUCAtPiBRIC0+IFIgdG8gcHJvdmUgXHUyMjM0IFIgQU5EIHRyYXAgdGhlIEFmZmlybWluZyBDb25zZXF1ZW50IGRlY295IScsXG4gICAgdGFibGVWYXJzOiBbJ1AnLCAnUScsICdSJ10sXG4gICAgdGFibGVQcmVtaXNlczogWydQIC0+IFEnLCAnUSAtPiBSJywgJ1AnXSxcbiAgICB0YWJsZUNvbmNsdXNpb246ICdSJyxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3AxJyxcbiAgICAgICAga2luZDogJ3ByZW1pc2UnLFxuICAgICAgICB0aXRsZTogJ1J1bGUgMScsXG4gICAgICAgIGZvcm11bGE6ICdQIC0+IFEnLFxuICAgICAgICBzdWJ0aXRsZTogJ0ZpbmlzaCBieSA4IC0+IFNsZWVwJyxcbiAgICAgICAgbng6IDAuMTIsXG4gICAgICAgIG55OiAwLjIsXG4gICAgICAgIGlucHV0czogW10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AyJyxcbiAgICAgICAga2luZDogJ3ByZW1pc2UnLFxuICAgICAgICB0aXRsZTogJ0ZhY3QnLFxuICAgICAgICBmb3JtdWxhOiAnUCcsXG4gICAgICAgIHN1YnRpdGxlOiAnRmluaXNoZWQgYnkgOCBQTScsXG4gICAgICAgIG54OiAwLjEyLFxuICAgICAgICBueTogMC40NSxcbiAgICAgICAgaW5wdXRzOiBbXSxcbiAgICAgICAgb3V0cHV0czogWydPVVQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDMnLFxuICAgICAgICBraW5kOiAncHJlbWlzZScsXG4gICAgICAgIHRpdGxlOiAnUnVsZSAyJyxcbiAgICAgICAgZm9ybXVsYTogJ1EgLT4gUicsXG4gICAgICAgIHN1YnRpdGxlOiAnU2xlZXAgLT4gRW5lcmdpemVkJyxcbiAgICAgICAgbng6IDAuMTIsXG4gICAgICAgIG55OiAwLjcyLFxuICAgICAgICBpbnB1dHM6IFtdLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNCcsXG4gICAgICAgIGtpbmQ6ICdwcmVtaXNlJyxcbiAgICAgICAgdGl0bGU6ICdEZWNveSBGYWN0JyxcbiAgICAgICAgZm9ybXVsYTogJ1InLFxuICAgICAgICBzdWJ0aXRsZTogJ0ZlZWxpbmcgZW5lcmdpemVkJyxcbiAgICAgICAgbng6IDAuMzcsXG4gICAgICAgIG55OiAwLjg0LFxuICAgICAgICBpbnB1dHM6IFtdLFxuICAgICAgICBvdXRwdXRzOiBbJ09VVCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnMScsXG4gICAgICAgIGtpbmQ6ICdnYXRlJyxcbiAgICAgICAgdGl0bGU6ICdNb2R1cyBQb25lbnMgMScsXG4gICAgICAgIGZvcm11bGE6ICdQLT5RLCBQID0+IFEnLFxuICAgICAgICBzdWJ0aXRsZTogJ1N0ZXAgMTogUHJvdmUgUScsXG4gICAgICAgIG54OiAwLjM4LFxuICAgICAgICBueTogMC4zLFxuICAgICAgICBydWxlSWQ6ICdtb2R1c19wb25lbnMnLFxuICAgICAgICBpbnB1dHM6IFsnSU4gMScsICdJTiAyJ10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2cyJyxcbiAgICAgICAga2luZDogJ2dhdGUnLFxuICAgICAgICB0aXRsZTogJ01vZHVzIFBvbmVucyAyJyxcbiAgICAgICAgZm9ybXVsYTogJ1EtPlIsIFEgPT4gUicsXG4gICAgICAgIHN1YnRpdGxlOiAnU3RlcCAyOiBQcm92ZSBSJyxcbiAgICAgICAgbng6IDAuNjQsXG4gICAgICAgIG55OiAwLjM1LFxuICAgICAgICBydWxlSWQ6ICdtb2R1c19wb25lbnMnLFxuICAgICAgICBpbnB1dHM6IFsnSU4gMScsICdJTiAyJ10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2czJyxcbiAgICAgICAga2luZDogJ2dhdGUnLFxuICAgICAgICB0aXRsZTogJ0FmZmlybWluZyBDb25zZXF1ZW50JyxcbiAgICAgICAgZm9ybXVsYTogJ1EtPlIsIFIgPT4gUSA/JyxcbiAgICAgICAgc3VidGl0bGU6ICdEZWNveSBmYWxsYWN5IScsXG4gICAgICAgIG54OiAwLjY0LFxuICAgICAgICBueTogMC43NixcbiAgICAgICAgcnVsZUlkOiAnYWZmaXJtaW5nX2NvbnNlcXVlbnQnLFxuICAgICAgICBpbnB1dHM6IFsnSU4gMScsICdJTiAyJ10sXG4gICAgICAgIG91dHB1dHM6IFsnT1VUJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3YxJyxcbiAgICAgICAga2luZDogJ3ZhbGlkYXRvcicsXG4gICAgICAgIHRpdGxlOiAnVmFsaWRhdG9yJyxcbiAgICAgICAgZm9ybXVsYTogJ1x1MjIzNCBSJyxcbiAgICAgICAgc3VidGl0bGU6ICdFbmVyZ2l6ZWQgbW9ybmluZyEnLFxuICAgICAgICBueDogMC44OCxcbiAgICAgICAgbnk6IDAuMzUsXG4gICAgICAgIGV4cGVjdGVkRm9ybXVsYTogJ1InLFxuICAgICAgICBpbnB1dHM6IFsnUFJPT0YnXSxcbiAgICAgICAgb3V0cHV0czogW10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QxJyxcbiAgICAgICAga2luZDogJ3RyYXAnLFxuICAgICAgICB0aXRsZTogJ0ZhbGxhY3kgVHJhcCcsXG4gICAgICAgIGZvcm11bGE6ICdRVUFSQU5USU5FJyxcbiAgICAgICAgc3VidGl0bGU6ICdUcmFwIHRoZSBkZWNveScsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC43NixcbiAgICAgICAgaW5wdXRzOiBbJ1RSQVAnXSxcbiAgICAgICAgb3V0cHV0czogW10sXG4gICAgICB9LFxuICAgIF0sXG4gICAgZ29hbDoge1xuICAgICAgcmVxdWlyZWRWYWxpZGF0b3JzOiBbJ3YxJ10sXG4gICAgICByZXF1aXJlZFRyYXBwZWRHYXRlczogWydnMyddLFxuICAgIH0sXG4gICAgaW50cm86IHtcbiAgICAgIGtpY2tlcjogJ0NPRkZFRSBCUkVBSyBQUk9PRiBDSEFMTEVOR0UnLFxuICAgICAgdGl0bGU6ICdNdWx0aS1TdGVwIFJlYWwtV29ybGQgTG9naWMgQ2hhaW4gKFAsIFEsIFIpJyxcbiAgICAgIGZvcm11bGE6ICdQIC0+IFEsICAgUSAtPiBSLCAgIFAgICAgXHUyMjM0ICAgUicsXG4gICAgICBib2R5OlxuICAgICAgICAnUmVhbC1saWZlIHBsYW5uaW5nIG9mdGVuIGNoYWlucyBtdWx0aXBsZSBcIklmLVRoZW5cIiBydWxlcyB0b2dldGhlciEgRmlyc3QgZGVkdWNlIFEgZnJvbSBQIC0+IFEgYW5kIFAuIEZlZWQgdGhhdCBRIGFsb25nc2lkZSBRIC0+IFIgaW50byB0aGUgc2Vjb25kIE1vZHVzIFBvbmVucyBnYXRlIHRvIHByb3ZlIFJcdTIwMTRhbmQgZG9uXFwndCBmb3JnZXQgdG8gdHJhcCB0aGUgQWZmaXJtaW5nIENvbnNlcXVlbnQgZGVjb3kgdXNpbmcgUSAtPiBSIGFuZCBSIScsXG4gICAgICBleGFtcGxlOlxuICAgICAgICAnRmVlbGluZyBlbmVyZ2l6ZWQgKFIpIGFsb25lIGRvZXNuXFwndCBwcm92ZSB5b3UgZ290IDggaG91cnMgb2Ygc2xlZXAgKFEpXHUyMDE0bWF5YmUgeW91IGp1c3QgaGFkIGEgZ3JlYXQgYnJlYWtmYXN0IG9yIGNvZmZlZSEnLFxuICAgICAgdGhlbWU6ICdncmVlbicsXG4gICAgfSxcbiAgICBmYWxsYWN5RXhwbGFuYXRpb25zOiB7XG4gICAgICBhZmZpcm1pbmdfY29uc2VxdWVudDoge1xuICAgICAgICB0aXRsZTogJ0NvZmZlZSBCcmVhayBUcmFwOiBBZmZpcm1pbmcgdGhlIENvbnNlcXVlbnQhJyxcbiAgICAgICAgZm9ybXVsYTogJ1EgLT4gUiwgIFIgICBcdTIyMzQgIFEgICBbSU5WQUxJRF0nLFxuICAgICAgICBib2R5OlxuICAgICAgICAgICdGZWVsaW5nIGVuZXJnaXplZCAoUikgZG9lcyBOT1QgZ3VhcmFudGVlIHlvdSBzbGVwdCA4IGhvdXJzIChRKVx1MjAxNG1heWJlIHlvdSBkcmFuayBhIGN1cCBvZiBjb2ZmZWUgb3IgdG9vayBhIGJyaXNrIHdhbGshJyxcbiAgICAgICAgY291bnRlcmV4YW1wbGU6XG4gICAgICAgICAgJ1JvdXRlIEFmZmlybWluZyB0aGUgQ29uc2VxdWVudCBpbnRvIHRoZSBGQUxMQUNZIFRSQVAsIGFuZCB3aXJlIE1vZHVzIFBvbmVucyAyIGludG8gdGhlIFx1MjIzNCBSIFZhbGlkYXRvci4nLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGNvbXBsZXRpb25TdW1tYXJ5OlxuICAgICAgJ01hc3RlciBQcm9vZiBBcmNoaXRlY3QhIFlvdSBjaGFpbmVkIGEgMy12YXJpYWJsZSAoUCwgUSwgUikgZGVkdWN0aXZlIHByb29mIGFuZCB0cmFwcGVkIHRoZSByZWFsLXdvcmxkIGZhbGxhY3kgZGVjb3khJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHtcbiAgR2F0ZVJ1bGVJZCxcbiAgTGV2ZWxEZWYsXG4gIE5vZGVEZWYsXG4gIE5vZGVFdmFsU3RhdGUsXG4gIFRydXRoVGFibGVEYXRhLFxuICBUcnV0aFRhYmxlUm93LFxuICBXaXJlLFxufSBmcm9tICcuL3R5cGVzJztcblxuLyoqIE5vcm1hbGl6ZSBzcGFjaW5nIGluIHN5bWJvbGljIGV4cHJlc3Npb25zIGxpa2UgXCJQIC0+IFFcIiBvciBcIn5RXCIgKi9cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVGb3JtdWxhKHJhdzogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHJhd1xuICAgIC50cmltKClcbiAgICAucmVwbGFjZSgvXFxzKi0+XFxzKi9nLCAnIC0+ICcpXG4gICAgLnJlcGxhY2UoL35cXHMrL2csICd+JylcbiAgICAucmVwbGFjZSgvXFxzKy9nLCAnICcpO1xufVxuXG4vKiogUGFyc2UgYSBzaW1wbGUgaW1wbGljYXRpb24gXCJBIC0+IEJcIiBpbnRvIFthbnRlY2VkZW50LCBjb25zZXF1ZW50XSwgb3IgbnVsbCAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlSW1wbGljYXRpb24oZm9ybXVsYTogc3RyaW5nKTogW3N0cmluZywgc3RyaW5nXSB8IG51bGwge1xuICBjb25zdCBub3JtID0gbm9ybWFsaXplRm9ybXVsYShmb3JtdWxhKTtcbiAgY29uc3QgcGFydHMgPSBub3JtLnNwbGl0KCcgLT4gJyk7XG4gIGlmIChwYXJ0cy5sZW5ndGggIT09IDIpIHJldHVybiBudWxsO1xuICByZXR1cm4gW3BhcnRzWzBdLnRyaW0oKSwgcGFydHNbMV0udHJpbSgpXTtcbn1cblxuLyoqIE5lZ2F0ZSBhIGxpdGVyYWwgKFwiUFwiIC0+IFwiflBcIiwgXCJ+UFwiIC0+IFwiUFwiKSAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5lZ2F0ZUxpdGVyYWwobGl0OiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCB0cmltbWVkID0gbm9ybWFsaXplRm9ybXVsYShsaXQpO1xuICBpZiAodHJpbW1lZC5zdGFydHNXaXRoKCd+JykpIHtcbiAgICByZXR1cm4gdHJpbW1lZC5zbGljZSgxKTtcbiAgfVxuICByZXR1cm4gYH4ke3RyaW1tZWR9YDtcbn1cblxuLyoqIEV2YWx1YXRlIGEgcHJvcG9zaXRpb24gKFwiUFwiLCBcIn5RXCIsIFwiUCAtPiBRXCIsIFwiflEgLT4gflBcIikgdW5kZXIgYSB0cnV0aCBhc3NpZ25tZW50ICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVGb3JtdWxhKFxuICBmb3JtdWxhOiBzdHJpbmcsXG4gIGFzc2lnbm1lbnQ6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4+LFxuKTogYm9vbGVhbiB7XG4gIGNvbnN0IG5vcm0gPSBub3JtYWxpemVGb3JtdWxhKGZvcm11bGEpO1xuICBjb25zdCBpbXBsID0gcGFyc2VJbXBsaWNhdGlvbihub3JtKTtcbiAgaWYgKGltcGwpIHtcbiAgICBjb25zdCBsaHMgPSBldmFsdWF0ZUZvcm11bGEoaW1wbFswXSwgYXNzaWdubWVudCk7XG4gICAgY29uc3QgcmhzID0gZXZhbHVhdGVGb3JtdWxhKGltcGxbMV0sIGFzc2lnbm1lbnQpO1xuICAgIHJldHVybiAhbGhzIHx8IHJocztcbiAgfVxuICBpZiAobm9ybS5zdGFydHNXaXRoKCd+JykpIHtcbiAgICByZXR1cm4gIWV2YWx1YXRlRm9ybXVsYShub3JtLnNsaWNlKDEpLCBhc3NpZ25tZW50KTtcbiAgfVxuICByZXR1cm4gQm9vbGVhbihhc3NpZ25tZW50W25vcm1dKTtcbn1cblxuLyoqIEV2YWx1YXRlIGEgc2luZ2xlIGluZmVyZW5jZSBnYXRlIGdpdmVuIGl0cyBjb25uZWN0ZWQgaW5wdXQgZm9ybXVsYXMgKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUdhdGVSdWxlKFxuICBydWxlSWQ6IEdhdGVSdWxlSWQsXG4gIGlucHV0czogKHN0cmluZyB8IG51bGwpW10sXG4pOiB7IG91dHB1dDogc3RyaW5nIHwgbnVsbDsgaXNGYWxsYWN5OiBib29sZWFuIH0ge1xuICBjb25zdCBwcmVzZW50ID0gaW5wdXRzLmZpbHRlcigoeCk6IHggaXMgc3RyaW5nID0+IEJvb2xlYW4oeCkpLm1hcChub3JtYWxpemVGb3JtdWxhKTtcblxuICBpZiAocnVsZUlkID09PSAnY29udHJhcG9zaXRpdmUnKSB7XG4gICAgaWYgKHByZXNlbnQubGVuZ3RoIDwgMSkgcmV0dXJuIHsgb3V0cHV0OiBudWxsLCBpc0ZhbGxhY3k6IGZhbHNlIH07XG4gICAgY29uc3QgaW1wbCA9IHBhcnNlSW1wbGljYXRpb24ocHJlc2VudFswXSk7XG4gICAgaWYgKCFpbXBsKSByZXR1cm4geyBvdXRwdXQ6IG51bGwsIGlzRmFsbGFjeTogZmFsc2UgfTtcbiAgICBjb25zdCBbYSwgYl0gPSBpbXBsO1xuICAgIHJldHVybiB7XG4gICAgICBvdXRwdXQ6IGAke25lZ2F0ZUxpdGVyYWwoYil9IC0+ICR7bmVnYXRlTGl0ZXJhbChhKX1gLFxuICAgICAgaXNGYWxsYWN5OiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgLy8gQmluYXJ5IHJ1bGVzIHJlcXVpcmUgMSBpbXBsaWNhdGlvbiBhbmQgMSBsaXRlcmFsIChpbiBlaXRoZXIgcG9ydCBvcmRlciEpXG4gIGlmIChwcmVzZW50Lmxlbmd0aCA8IDIpIHJldHVybiB7IG91dHB1dDogbnVsbCwgaXNGYWxsYWN5OiBmYWxzZSB9O1xuXG4gIGxldCBpbXBsUGFpcjogW3N0cmluZywgc3RyaW5nXSB8IG51bGwgPSBudWxsO1xuICBsZXQgbGl0ZXJhbDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGZvciAoY29uc3QgZiBvZiBwcmVzZW50KSB7XG4gICAgY29uc3QgcGFyc2VkID0gcGFyc2VJbXBsaWNhdGlvbihmKTtcbiAgICBpZiAocGFyc2VkICYmICFpbXBsUGFpcikge1xuICAgICAgaW1wbFBhaXIgPSBwYXJzZWQ7XG4gICAgfSBlbHNlIGlmICghcGFyc2VkICYmICFsaXRlcmFsKSB7XG4gICAgICBsaXRlcmFsID0gZjtcbiAgICB9XG4gIH1cbiAgaWYgKCFpbXBsUGFpciB8fCAhbGl0ZXJhbCkgcmV0dXJuIHsgb3V0cHV0OiBudWxsLCBpc0ZhbGxhY3k6IGZhbHNlIH07XG5cbiAgY29uc3QgW2FudCwgY29uc10gPSBpbXBsUGFpcjtcblxuICBzd2l0Y2ggKHJ1bGVJZCkge1xuICAgIGNhc2UgJ21vZHVzX3BvbmVucyc6XG4gICAgICAvLyBQIC0+IFEgYW5kIFAgIHw9ICBRXG4gICAgICBpZiAobGl0ZXJhbCA9PT0gYW50KSB7XG4gICAgICAgIHJldHVybiB7IG91dHB1dDogY29ucywgaXNGYWxsYWN5OiBmYWxzZSB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIHsgb3V0cHV0OiBudWxsLCBpc0ZhbGxhY3k6IGZhbHNlIH07XG5cbiAgICBjYXNlICdtb2R1c190b2xsZW5zJzpcbiAgICAgIC8vIFAgLT4gUSBhbmQgflEgIHw9ICB+UFxuICAgICAgaWYgKGxpdGVyYWwgPT09IG5lZ2F0ZUxpdGVyYWwoY29ucykpIHtcbiAgICAgICAgcmV0dXJuIHsgb3V0cHV0OiBuZWdhdGVMaXRlcmFsKGFudCksIGlzRmFsbGFjeTogZmFsc2UgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7IG91dHB1dDogbnVsbCwgaXNGYWxsYWN5OiBmYWxzZSB9O1xuXG4gICAgY2FzZSAnYWZmaXJtaW5nX2NvbnNlcXVlbnQnOlxuICAgICAgLy8gRkFMTEFDWTogUCAtPiBRIGFuZCBRICB8Lz0gIFBcbiAgICAgIGlmIChsaXRlcmFsID09PSBjb25zKSB7XG4gICAgICAgIHJldHVybiB7IG91dHB1dDogYW50LCBpc0ZhbGxhY3k6IHRydWUgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7IG91dHB1dDogbnVsbCwgaXNGYWxsYWN5OiBmYWxzZSB9O1xuXG4gICAgY2FzZSAnZGVueWluZ19hbnRlY2VkZW50JzpcbiAgICAgIC8vIEZBTExBQ1k6IFAgLT4gUSBhbmQgflAgIHwvPSAgflFcbiAgICAgIGlmIChsaXRlcmFsID09PSBuZWdhdGVMaXRlcmFsKGFudCkpIHtcbiAgICAgICAgcmV0dXJuIHsgb3V0cHV0OiBuZWdhdGVMaXRlcmFsKGNvbnMpLCBpc0ZhbGxhY3k6IHRydWUgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7IG91dHB1dDogbnVsbCwgaXNGYWxsYWN5OiBmYWxzZSB9O1xuICB9XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2lyY3VpdEV2YWx1YXRpb25SZXN1bHQge1xuICBub2RlU3RhdGVzOiBSZWNvcmQ8c3RyaW5nLCBOb2RlRXZhbFN0YXRlPjtcbiAgdHJ1dGhUYWJsZTogVHJ1dGhUYWJsZURhdGE7XG4gIGxldmVsU29sdmVkOiBib29sZWFuO1xuICB0cmlnZ2VyZWRGYWxsYWN5OiB7XG4gICAgcnVsZUlkOiBHYXRlUnVsZUlkO1xuICAgIGdhdGVOb2RlSWQ6IHN0cmluZztcbiAgICBjb25jbHVzaW9uRm9ybXVsYTogc3RyaW5nO1xuICB9IHwgbnVsbDtcbiAgdHJhcHBlZEdhdGVJZHM6IHN0cmluZ1tdO1xuICB2YWxpZFZhbGlkYXRvcklkczogc3RyaW5nW107XG59XG5cbi8qKlxuICogRXZhbHVhdGUgdGhlIGVudGlyZSBjaXJjdWl0IERBRyAocHJlbWlzZXMgLT4gZ2F0ZXMgLT4gdmFsaWRhdG9ycyAvIHRyYXBzKVxuICogYW5kIGNvbXB1dGUgdGhlIGxpdmUgVHJ1dGgtVGFibGUgVmFsaWRhdG9yIHN0YXRlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVDaXJjdWl0KFxuICBsZXZlbDogTGV2ZWxEZWYsXG4gIHdpcmVzOiBXaXJlW10sXG4pOiBDaXJjdWl0RXZhbHVhdGlvblJlc3VsdCB7XG4gIGNvbnN0IG5vZGVNYXAgPSBuZXcgTWFwPHN0cmluZywgTm9kZURlZj4oKTtcbiAgY29uc3Qgbm9kZVN0YXRlczogUmVjb3JkPHN0cmluZywgTm9kZUV2YWxTdGF0ZT4gPSB7fTtcblxuICBmb3IgKGNvbnN0IG5vZGUgb2YgbGV2ZWwubm9kZXMpIHtcbiAgICBub2RlTWFwLnNldChub2RlLmlkLCBub2RlKTtcbiAgICBub2RlU3RhdGVzW25vZGUuaWRdID0ge1xuICAgICAgb3V0cHV0Rm9ybXVsYTogbm9kZS5raW5kID09PSAncHJlbWlzZScgPyBub3JtYWxpemVGb3JtdWxhKG5vZGUuZm9ybXVsYSkgOiBudWxsLFxuICAgICAgc3RhdHVzOiBub2RlLmtpbmQgPT09ICdwcmVtaXNlJyA/ICdhY3RpdmUnIDogJ2lkbGUnLFxuICAgICAgaW5wdXRGb3JtdWxhczogbm9kZS5pbnB1dHMubWFwKCgpID0+IG51bGwpLFxuICAgIH07XG4gIH1cblxuICAvLyBQcm9wYWdhdGUgdXAgdG8gNiBwYXNzZXMgKHN1cHBvcnRzIG11bHRpLXN0ZXAgY2hhaW5zIGxpa2UgTGV2ZWwgNCBhbmQgTGV2ZWwgNilcbiAgZm9yIChsZXQgcGFzcyA9IDA7IHBhc3MgPCA2OyBwYXNzKyspIHtcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgbGV2ZWwubm9kZXMpIHtcbiAgICAgIGlmIChub2RlLmtpbmQgPT09ICdwcmVtaXNlJykgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHN0YXRlID0gbm9kZVN0YXRlc1tub2RlLmlkXTtcbiAgICAgIGNvbnN0IGlucHV0czogKHN0cmluZyB8IG51bGwpW10gPSBub2RlLmlucHV0cy5tYXAoKCkgPT4gbnVsbCk7XG4gICAgICBsZXQgaW5jb21pbmdGYWxsYWN5UnVsZTogR2F0ZVJ1bGVJZCB8IHVuZGVmaW5lZDtcbiAgICAgIGxldCBpbmNvbWluZ0Zyb21HYXRlSWQ6IHN0cmluZyB8IHVuZGVmaW5lZDtcblxuICAgICAgZm9yIChjb25zdCB3IG9mIHdpcmVzKSB7XG4gICAgICAgIGlmICh3LnRvTm9kZUlkID09PSBub2RlLmlkICYmIHcudG9Qb3J0SWR4ID49IDAgJiYgdy50b1BvcnRJZHggPCBpbnB1dHMubGVuZ3RoKSB7XG4gICAgICAgICAgY29uc3Qgc3JjU3RhdGUgPSBub2RlU3RhdGVzW3cuZnJvbU5vZGVJZF07XG4gICAgICAgICAgaWYgKHNyY1N0YXRlICYmIHNyY1N0YXRlLm91dHB1dEZvcm11bGEpIHtcbiAgICAgICAgICAgIGlucHV0c1t3LnRvUG9ydElkeF0gPSBzcmNTdGF0ZS5vdXRwdXRGb3JtdWxhO1xuICAgICAgICAgICAgaWYgKHNyY1N0YXRlLnN0YXR1cyA9PT0gJ2ZhbGxhY3knICYmIHNyY1N0YXRlLmZhbGxhY3lSdWxlKSB7XG4gICAgICAgICAgICAgIGluY29taW5nRmFsbGFjeVJ1bGUgPSBzcmNTdGF0ZS5mYWxsYWN5UnVsZTtcbiAgICAgICAgICAgICAgaW5jb21pbmdGcm9tR2F0ZUlkID0gdy5mcm9tTm9kZUlkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBzdGF0ZS5pbnB1dEZvcm11bGFzID0gaW5wdXRzO1xuXG4gICAgICBpZiAobm9kZS5raW5kID09PSAnZ2F0ZScgJiYgbm9kZS5ydWxlSWQpIHtcbiAgICAgICAgY29uc3QgcmVzID0gZXZhbHVhdGVHYXRlUnVsZShub2RlLnJ1bGVJZCwgaW5wdXRzKTtcbiAgICAgICAgc3RhdGUub3V0cHV0Rm9ybXVsYSA9IHJlcy5vdXRwdXQ7XG4gICAgICAgIGlmIChyZXMub3V0cHV0KSB7XG4gICAgICAgICAgaWYgKHJlcy5pc0ZhbGxhY3kgfHwgaW5jb21pbmdGYWxsYWN5UnVsZSkge1xuICAgICAgICAgICAgc3RhdGUuc3RhdHVzID0gJ2ZhbGxhY3knO1xuICAgICAgICAgICAgc3RhdGUuZmFsbGFjeVJ1bGUgPSByZXMuaXNGYWxsYWN5ID8gbm9kZS5ydWxlSWQgOiBpbmNvbWluZ0ZhbGxhY3lSdWxlO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzdGF0ZS5zdGF0dXMgPSAndmFsaWQnO1xuICAgICAgICAgICAgc3RhdGUuZmFsbGFjeVJ1bGUgPSB1bmRlZmluZWQ7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0YXRlLnN0YXR1cyA9ICdpZGxlJztcbiAgICAgICAgICBzdGF0ZS5mYWxsYWN5UnVsZSA9IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChub2RlLmtpbmQgPT09ICd2YWxpZGF0b3InKSB7XG4gICAgICAgIGNvbnN0IHJlY2VpdmVkID0gaW5wdXRzWzBdO1xuICAgICAgICBpZiAoIXJlY2VpdmVkKSB7XG4gICAgICAgICAgc3RhdGUuc3RhdHVzID0gJ2lkbGUnO1xuICAgICAgICAgIHN0YXRlLm91dHB1dEZvcm11bGEgPSBudWxsO1xuICAgICAgICAgIHN0YXRlLmZhbGxhY3lSdWxlID0gdW5kZWZpbmVkO1xuICAgICAgICB9IGVsc2UgaWYgKGluY29taW5nRmFsbGFjeVJ1bGUpIHtcbiAgICAgICAgICBzdGF0ZS5zdGF0dXMgPSAnZmFsbGFjeSc7XG4gICAgICAgICAgc3RhdGUub3V0cHV0Rm9ybXVsYSA9IHJlY2VpdmVkO1xuICAgICAgICAgIHN0YXRlLmZhbGxhY3lSdWxlID0gaW5jb21pbmdGYWxsYWN5UnVsZTtcbiAgICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgICBub2RlLmV4cGVjdGVkRm9ybXVsYSAmJlxuICAgICAgICAgIG5vcm1hbGl6ZUZvcm11bGEocmVjZWl2ZWQpID09PSBub3JtYWxpemVGb3JtdWxhKG5vZGUuZXhwZWN0ZWRGb3JtdWxhKVxuICAgICAgICApIHtcbiAgICAgICAgICBzdGF0ZS5zdGF0dXMgPSAndmFsaWQnO1xuICAgICAgICAgIHN0YXRlLm91dHB1dEZvcm11bGEgPSByZWNlaXZlZDtcbiAgICAgICAgICBzdGF0ZS5mYWxsYWN5UnVsZSA9IHVuZGVmaW5lZDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzdGF0ZS5zdGF0dXMgPSAnYWN0aXZlJztcbiAgICAgICAgICBzdGF0ZS5vdXRwdXRGb3JtdWxhID0gcmVjZWl2ZWQ7XG4gICAgICAgICAgc3RhdGUuZmFsbGFjeVJ1bGUgPSB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAobm9kZS5raW5kID09PSAndHJhcCcpIHtcbiAgICAgICAgY29uc3QgcmVjZWl2ZWQgPSBpbnB1dHNbMF07XG4gICAgICAgIGlmIChyZWNlaXZlZCAmJiBpbmNvbWluZ0ZhbGxhY3lSdWxlICYmIGluY29taW5nRnJvbUdhdGVJZCkge1xuICAgICAgICAgIHN0YXRlLnN0YXR1cyA9ICd0cmFwcGVkJztcbiAgICAgICAgICBzdGF0ZS5vdXRwdXRGb3JtdWxhID0gcmVjZWl2ZWQ7XG4gICAgICAgICAgc3RhdGUuZmFsbGFjeVJ1bGUgPSBpbmNvbWluZ0ZhbGxhY3lSdWxlO1xuICAgICAgICB9IGVsc2UgaWYgKHJlY2VpdmVkKSB7XG4gICAgICAgICAgc3RhdGUuc3RhdHVzID0gJ2FjdGl2ZSc7XG4gICAgICAgICAgc3RhdGUub3V0cHV0Rm9ybXVsYSA9IHJlY2VpdmVkO1xuICAgICAgICAgIHN0YXRlLmZhbGxhY3lSdWxlID0gdW5kZWZpbmVkO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0YXRlLnN0YXR1cyA9ICdpZGxlJztcbiAgICAgICAgICBzdGF0ZS5vdXRwdXRGb3JtdWxhID0gbnVsbDtcbiAgICAgICAgICBzdGF0ZS5mYWxsYWN5UnVsZSA9IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIC8vIEdhdGhlciB0cmFwcGVkIGdhdGVzLCB2YWxpZCB2YWxpZGF0b3JzLCBhbmQgYW55IGZhbGxhY3kgd2lyZWQgaW50byBhIHZhbGlkYXRvclxuICBjb25zdCB0cmFwcGVkR2F0ZUlkczogc3RyaW5nW10gPSBbXTtcbiAgY29uc3QgdmFsaWRWYWxpZGF0b3JJZHM6IHN0cmluZ1tdID0gW107XG4gIGxldCB0cmlnZ2VyZWRGYWxsYWN5OiBDaXJjdWl0RXZhbHVhdGlvblJlc3VsdFsndHJpZ2dlcmVkRmFsbGFjeSddID0gbnVsbDtcbiAgY29uc3QgZXh0cmFDb2xzOiBzdHJpbmdbXSA9IFtdO1xuXG4gIC8vIFNob3cgY29udHJhcG9zaXRpdmUgb3V0cHV0IGFzIGFuIGV4dHJhIGNvbHVtbiBpbiBMZXZlbCA0IHdoZW4gYWN0aXZlXG4gIGZvciAoY29uc3Qgbm9kZSBvZiBsZXZlbC5ub2Rlcykge1xuICAgIGNvbnN0IHN0ID0gbm9kZVN0YXRlc1tub2RlLmlkXTtcbiAgICBpZiAoXG4gICAgICBub2RlLmtpbmQgPT09ICdnYXRlJyAmJlxuICAgICAgbm9kZS5ydWxlSWQgPT09ICdjb250cmFwb3NpdGl2ZScgJiZcbiAgICAgIHN0Lm91dHB1dEZvcm11bGEgJiZcbiAgICAgICFleHRyYUNvbHMuaW5jbHVkZXMoc3Qub3V0cHV0Rm9ybXVsYSlcbiAgICApIHtcbiAgICAgIGV4dHJhQ29scy5wdXNoKHN0Lm91dHB1dEZvcm11bGEpO1xuICAgIH1cbiAgfVxuXG4gIGZvciAoY29uc3Qgbm9kZSBvZiBsZXZlbC5ub2Rlcykge1xuICAgIGNvbnN0IHN0ID0gbm9kZVN0YXRlc1tub2RlLmlkXTtcbiAgICBpZiAobm9kZS5raW5kID09PSAndmFsaWRhdG9yJykge1xuICAgICAgaWYgKHN0LnN0YXR1cyA9PT0gJ3ZhbGlkJykge1xuICAgICAgICB2YWxpZFZhbGlkYXRvcklkcy5wdXNoKG5vZGUuaWQpO1xuICAgICAgfSBlbHNlIGlmIChzdC5zdGF0dXMgPT09ICdmYWxsYWN5JyAmJiBzdC5mYWxsYWN5UnVsZSAmJiBzdC5vdXRwdXRGb3JtdWxhKSB7XG4gICAgICAgIC8vIEZpbmQgc291cmNlIGdhdGVcbiAgICAgICAgY29uc3QgaW5jb21pbmdXaXJlID0gd2lyZXMuZmluZCgodykgPT4gdy50b05vZGVJZCA9PT0gbm9kZS5pZCk7XG4gICAgICAgIHRyaWdnZXJlZEZhbGxhY3kgPSB7XG4gICAgICAgICAgcnVsZUlkOiBzdC5mYWxsYWN5UnVsZSxcbiAgICAgICAgICBnYXRlTm9kZUlkOiBpbmNvbWluZ1dpcmUgPyBpbmNvbWluZ1dpcmUuZnJvbU5vZGVJZCA6IG5vZGUuaWQsXG4gICAgICAgICAgY29uY2x1c2lvbkZvcm11bGE6IHN0Lm91dHB1dEZvcm11bGEsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChub2RlLmtpbmQgPT09ICd0cmFwJyAmJiBzdC5zdGF0dXMgPT09ICd0cmFwcGVkJykge1xuICAgICAgZm9yIChjb25zdCB3IG9mIHdpcmVzKSB7XG4gICAgICAgIGlmICh3LnRvTm9kZUlkID09PSBub2RlLmlkKSB7XG4gICAgICAgICAgY29uc3Qgc3JjID0gbm9kZVN0YXRlc1t3LmZyb21Ob2RlSWRdO1xuICAgICAgICAgIGlmIChzcmMgJiYgc3JjLnN0YXR1cyA9PT0gJ2ZhbGxhY3knICYmICF0cmFwcGVkR2F0ZUlkcy5pbmNsdWRlcyh3LmZyb21Ob2RlSWQpKSB7XG4gICAgICAgICAgICB0cmFwcGVkR2F0ZUlkcy5wdXNoKHcuZnJvbU5vZGVJZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gQ2hlY2sgaWYgYWxsIHJlcXVpcmVkIGdvYWxzIGFyZSBzYXRpc2ZpZWRcbiAgY29uc3QgYWxsVmFsaWRhdG9yc1ZhbGlkID0gbGV2ZWwuZ29hbC5yZXF1aXJlZFZhbGlkYXRvcnMuZXZlcnkoKGlkKSA9PlxuICAgIHZhbGlkVmFsaWRhdG9ySWRzLmluY2x1ZGVzKGlkKSxcbiAgKTtcbiAgY29uc3QgYWxsRmFsbGFjaWVzVHJhcHBlZCA9IGxldmVsLmdvYWwucmVxdWlyZWRUcmFwcGVkR2F0ZXMuZXZlcnkoKGlkKSA9PlxuICAgIHRyYXBwZWRHYXRlSWRzLmluY2x1ZGVzKGlkKSxcbiAgKTtcbiAgY29uc3QgbGV2ZWxTb2x2ZWQgPSBhbGxWYWxpZGF0b3JzVmFsaWQgJiYgYWxsRmFsbGFjaWVzVHJhcHBlZCAmJiAhdHJpZ2dlcmVkRmFsbGFjeTtcblxuICAvLyBCdWlsZCBUcnV0aCBUYWJsZVxuICBjb25zdCB0cnV0aFRhYmxlID0gYnVpbGRUcnV0aFRhYmxlKFxuICAgIGxldmVsLFxuICAgIGV4dHJhQ29scyxcbiAgICB0cmlnZ2VyZWRGYWxsYWN5LFxuICAgIGFsbFZhbGlkYXRvcnNWYWxpZCAmJiBsZXZlbC5nb2FsLnJlcXVpcmVkVmFsaWRhdG9ycy5sZW5ndGggPiAwLFxuICAgIGxldmVsU29sdmVkLFxuICApO1xuXG4gIHJldHVybiB7XG4gICAgbm9kZVN0YXRlcyxcbiAgICB0cnV0aFRhYmxlLFxuICAgIGxldmVsU29sdmVkLFxuICAgIHRyaWdnZXJlZEZhbGxhY3ksXG4gICAgdHJhcHBlZEdhdGVJZHMsXG4gICAgdmFsaWRWYWxpZGF0b3JJZHMsXG4gIH07XG59XG5cbmZ1bmN0aW9uIGJ1aWxkVHJ1dGhUYWJsZShcbiAgbGV2ZWw6IExldmVsRGVmLFxuICBleHRyYUNvbHM6IHN0cmluZ1tdLFxuICB0cmlnZ2VyZWRGYWxsYWN5OiBDaXJjdWl0RXZhbHVhdGlvblJlc3VsdFsndHJpZ2dlcmVkRmFsbGFjeSddLFxuICBoYXNWYWxpZERlZHVjdGlvbjogYm9vbGVhbixcbiAgbGV2ZWxTb2x2ZWQ6IGJvb2xlYW4sXG4pOiBUcnV0aFRhYmxlRGF0YSB7XG4gIGNvbnN0IHZhcnMgPSBsZXZlbC50YWJsZVZhcnM7XG4gIGNvbnN0IHJvd0NvdW50ID0gMSA8PCB2YXJzLmxlbmd0aDtcbiAgY29uc3Qgcm93czogVHJ1dGhUYWJsZVJvd1tdID0gW107XG5cbiAgY29uc3QgYWN0aXZlQ29uY2x1c2lvbiA9IHRyaWdnZXJlZEZhbGxhY3lcbiAgICA/IHRyaWdnZXJlZEZhbGxhY3kuY29uY2x1c2lvbkZvcm11bGFcbiAgICA6IGxldmVsLnRhYmxlQ29uY2x1c2lvbjtcblxuICBjb25zdCBwcmVtaXNlcyA9IGxldmVsLnRhYmxlUHJlbWlzZXMubWFwKG5vcm1hbGl6ZUZvcm11bGEpO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgcm93Q291bnQ7IGkrKykge1xuICAgIGNvbnN0IGFzc2lnbm1lbnQ6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4+ID0ge307XG4gICAgZm9yIChsZXQgdiA9IDA7IHYgPCB2YXJzLmxlbmd0aDsgdisrKSB7XG4gICAgICAvLyBTdGFuZGFyZCB0cnV0aCB0YWJsZSBvcmRlcjogVCwgVCAuLi4gZG93biB0byBGLCBGXG4gICAgICBjb25zdCBiaXQgPSAoaSA+PiAodmFycy5sZW5ndGggLSAxIC0gdikpICYgMTtcbiAgICAgIGFzc2lnbm1lbnRbdmFyc1t2XV0gPSBiaXQgPT09IDA7XG4gICAgfVxuXG4gICAgY29uc3QgcHJlbWlzZVZhbHVlcyA9IHByZW1pc2VzLm1hcCgocCkgPT4gZXZhbHVhdGVGb3JtdWxhKHAsIGFzc2lnbm1lbnQpKTtcbiAgICBjb25zdCBleHRyYVZhbHVlcyA9IGV4dHJhQ29scy5tYXAoKGMpID0+IGV2YWx1YXRlRm9ybXVsYShjLCBhc3NpZ25tZW50KSk7XG4gICAgY29uc3QgY29uY2x1c2lvblZhbHVlID0gYWN0aXZlQ29uY2x1c2lvblxuICAgICAgPyBldmFsdWF0ZUZvcm11bGEoYWN0aXZlQ29uY2x1c2lvbiwgYXNzaWdubWVudClcbiAgICAgIDogbnVsbDtcblxuICAgIGNvbnN0IGFsbFByZW1pc2VzVHJ1ZSA9IHByZW1pc2VWYWx1ZXMuZXZlcnkoQm9vbGVhbik7XG4gICAgY29uc3QgaXNDb3VudGVyZXhhbXBsZSA9XG4gICAgICBCb29sZWFuKHRyaWdnZXJlZEZhbGxhY3kpICYmIGFsbFByZW1pc2VzVHJ1ZSAmJiBjb25jbHVzaW9uVmFsdWUgPT09IGZhbHNlO1xuICAgIGNvbnN0IGlzVmFsaWRNYXRjaCA9XG4gICAgICAhdHJpZ2dlcmVkRmFsbGFjeSAmJlxuICAgICAgKGhhc1ZhbGlkRGVkdWN0aW9uIHx8IGxldmVsU29sdmVkKSAmJlxuICAgICAgYWxsUHJlbWlzZXNUcnVlICYmXG4gICAgICBjb25jbHVzaW9uVmFsdWUgPT09IHRydWU7XG5cbiAgICByb3dzLnB1c2goe1xuICAgICAgYXNzaWdubWVudCxcbiAgICAgIHByZW1pc2VWYWx1ZXMsXG4gICAgICBleHRyYVZhbHVlcyxcbiAgICAgIGNvbmNsdXNpb25WYWx1ZSxcbiAgICAgIGFsbFByZW1pc2VzVHJ1ZSxcbiAgICAgIGlzVmFsaWRNYXRjaCxcbiAgICAgIGlzQ291bnRlcmV4YW1wbGUsXG4gICAgfSk7XG4gIH1cblxuICBsZXQgc3RhdHVzOiBUcnV0aFRhYmxlRGF0YVsnc3RhdHVzJ10gPSAnYXdhaXRpbmcnO1xuICBpZiAodHJpZ2dlcmVkRmFsbGFjeSkge1xuICAgIHN0YXR1cyA9ICdpbnZhbGlkJztcbiAgfSBlbHNlIGlmIChsZXZlbFNvbHZlZCB8fCBoYXNWYWxpZERlZHVjdGlvbikge1xuICAgIHN0YXR1cyA9ICd2YWxpZCc7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHZhcnMsXG4gICAgcHJlbWlzZXMsXG4gICAgZXh0cmFDb2xzLFxuICAgIGNvbmNsdXNpb25MYWJlbDogYWN0aXZlQ29uY2x1c2lvbiA/IGBcdTIyMzQgJHthY3RpdmVDb25jbHVzaW9ufWAgOiAnXHUyMjM0ID8nLFxuICAgIHJvd3MsXG4gICAgc3RhdHVzLFxuICB9O1xufVxuIiwgImltcG9ydCB7XG4gIExldmVsRGVmLFxuICBOb2RlRGVmLFxuICBOb2RlRXZhbFN0YXRlLFxuICBUdXRvcmlhbFN0ZXAsXG4gIFdpcmUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFBvaW50IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTm9kZUJveCB7XG4gIG5vZGU6IE5vZGVEZWY7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgaW5Qb3J0czogUG9pbnRbXTtcbiAgb3V0UG9ydHM6IFBvaW50W107XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBEcmFnV2lyZVN0YXRlIHtcbiAgZnJvbU5vZGVJZDogc3RyaW5nO1xuICBmcm9tUG9ydElkeDogbnVtYmVyO1xuICBzdGFydFBvczogUG9pbnQ7XG4gIGN1cnJQb3M6IFBvaW50O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNlbGVjdGVkUG9ydFN0YXRlIHtcbiAgbm9kZUlkOiBzdHJpbmc7XG4gIHNpZGU6ICdpbicgfCAnb3V0JztcbiAgcG9ydElkeDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ2lyY3VpdFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gODAwO1xuICBwcml2YXRlIGhlaWdodCA9IDUwMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGJnUGF0dGVybjogQ2FudmFzUGF0dGVybiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgc2hha2VUaW1lID0gMDtcbiAgcHJpdmF0ZSBzaGFrZUludGVuc2l0eSA9IDA7XG4gIHB1YmxpYyB0aW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNyYyA9ICdhc3NldHMvYmcvY2hhbGtib2FyZF9zbGF0ZS5wbmcnO1xuICAgIHRoaXMuYmdJbWFnZS5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnUGF0dGVybiA9IHRoaXMuY3R4LmNyZWF0ZVBhdHRlcm4odGhpcy5iZ0ltYWdlLCAncmVwZWF0Jyk7XG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoY3NzV2lkdGg6IG51bWJlciwgY3NzSGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMjQwLCBjc3NXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyMDAsIGNzc0hlaWdodCk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICB9XG5cbiAgcHVibGljIGdldFNpemUoKTogeyB3aWR0aDogbnVtYmVyOyBoZWlnaHQ6IG51bWJlciB9IHtcbiAgICByZXR1cm4geyB3aWR0aDogdGhpcy53aWR0aCwgaGVpZ2h0OiB0aGlzLmhlaWdodCB9O1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTaGFrZShpbnRlbnNpdHkgPSA3LCBkdXJhdGlvbiA9IDAuMzUpOiB2b2lkIHtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gaW50ZW5zaXR5O1xuICAgIHRoaXMuc2hha2VUaW1lID0gZHVyYXRpb247XG4gIH1cblxuICBwdWJsaWMgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IHN0cmluZywgY291bnQgPSAxNik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40NTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogMTE1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjgsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKHRoaXMucGFydGljbGVzLmxlbmd0aCA+IDE0MCkge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKDAsIHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE0MCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWUgLSBkdCk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSBNYXRoLnBvdygwLjA4LCBkdCk7XG4gICAgICBwLnZ5ICo9IE1hdGgucG93KDAuMDgsIGR0KTtcbiAgICB9XG4gIH1cblxuICAvKiogQ29tcHV0ZSByZXNwb25zaXZlIHBpeGVsIGJvdW5kaW5nIGJveGVzICYgcG9ydCBjZW50ZXJzIGZvciBhbGwgbm9kZXMgaW4gYSBsZXZlbCAqL1xuICBwdWJsaWMgY29tcHV0ZUxheW91dChsZXZlbDogTGV2ZWxEZWYpOiBOb2RlQm94W10ge1xuICAgIGNvbnN0IFcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IEggPSB0aGlzLmhlaWdodDtcbiAgICBjb25zdCBpc0RlbnNlID0gbGV2ZWwubm9kZXMubGVuZ3RoID49IDc7XG4gICAgY29uc3QgcGFkWCA9IE1hdGgubWF4KDE4LCBNYXRoLm1pbig0NCwgVyAqIDAuMDQpKTtcbiAgICBjb25zdCBwYWRUb3AgPSBNYXRoLm1heCgxNCwgTWF0aC5taW4oMzQsIEggKiAwLjA1KSk7XG4gICAgY29uc3QgaGFzVHV0ID0gQm9vbGVhbihsZXZlbC50dXRvcmlhbFN0ZXBzICYmIGxldmVsLnR1dG9yaWFsU3RlcHMubGVuZ3RoID4gMCk7XG4gICAgY29uc3QgcGFkQm90dG9tID0gaGFzVHV0ID8gTWF0aC5tYXgoNDYsIEggKiAwLjE2KSA6IE1hdGgubWF4KDE4LCBNYXRoLm1pbigzNiwgSCAqIDAuMDYpKTtcbiAgICBjb25zdCB1c2FibGVXID0gTWF0aC5tYXgoMTYwLCBXIC0gcGFkWCAqIDIpO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxMjAsIEggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuXG4gICAgY29uc3QgbWF4Q29scyA9IGxldmVsLm5vZGVzLnNvbWUoKG4pID0+IG4ubnggPiAwLjMgJiYgbi5ueCA8IDAuNDUpID8gNCA6IDM7XG4gICAgY29uc3QgYmFzZVcgPSBNYXRoLm1pbihcbiAgICAgIGlzRGVuc2UgPyAxNDggOiAxNjgsXG4gICAgICBNYXRoLm1heCg5MiwgKHVzYWJsZVcgLyBtYXhDb2xzKSAqIDAuNzgpLFxuICAgICk7XG4gICAgY29uc3QgYmFzZUggPSBNYXRoLm1pbihcbiAgICAgIGlzRGVuc2UgPyA2NiA6IDc4LFxuICAgICAgTWF0aC5tYXgoNDYsIHVzYWJsZUggKiAoaXNEZW5zZSA/IDAuMTkgOiAwLjI3KSksXG4gICAgKTtcblxuICAgIHJldHVybiBsZXZlbC5ub2Rlcy5tYXAoKG5vZGUpID0+IHtcbiAgICAgIGNvbnN0IGN4ID0gcGFkWCArIG5vZGUubnggKiB1c2FibGVXO1xuICAgICAgY29uc3QgY3kgPSBwYWRUb3AgKyBub2RlLm55ICogdXNhYmxlSDtcbiAgICAgIGNvbnN0IHcgPSBiYXNlVztcbiAgICAgIGNvbnN0IGggPSBiYXNlSDtcbiAgICAgIGNvbnN0IHggPSBNYXRoLm1heCgxMiwgTWF0aC5taW4oVyAtIHcgLSAxMiwgY3ggLSB3IC8gMikpO1xuICAgICAgY29uc3QgeSA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbihIIC0gcGFkQm90dG9tIC0gaCArIDYsIGN5IC0gaCAvIDIpKTtcblxuICAgICAgY29uc3QgaW5Qb3J0czogUG9pbnRbXSA9IG5vZGUuaW5wdXRzLm1hcCgoXywgaWR4KSA9PiAoe1xuICAgICAgICB4LFxuICAgICAgICB5OiB5ICsgKChpZHggKyAxKSAvIChub2RlLmlucHV0cy5sZW5ndGggKyAxKSkgKiBoLFxuICAgICAgfSkpO1xuICAgICAgY29uc3Qgb3V0UG9ydHM6IFBvaW50W10gPSBub2RlLm91dHB1dHMubWFwKChfLCBpZHgpID0+ICh7XG4gICAgICAgIHg6IHggKyB3LFxuICAgICAgICB5OiB5ICsgKChpZHggKyAxKSAvIChub2RlLm91dHB1dHMubGVuZ3RoICsgMSkpICogaCxcbiAgICAgIH0pKTtcblxuICAgICAgcmV0dXJuIHsgbm9kZSwgeCwgeSwgdywgaCwgaW5Qb3J0cywgb3V0UG9ydHMgfTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKiBIaXQtdGVzdCBhIHBvaW50IGFnYWluc3QgYWxsIHBvcnRzIChnZW5lcm91cyByYWRpdXMgZm9yIHRvdWNoKSAqL1xuICBwdWJsaWMgaGl0VGVzdFBvcnQoXG4gICAgYm94ZXM6IE5vZGVCb3hbXSxcbiAgICBwdDogUG9pbnQsXG4gICAgcmFkaXVzID0gMjIsXG4gICk6IHsgbm9kZUlkOiBzdHJpbmc7IHNpZGU6ICdpbicgfCAnb3V0JzsgcG9ydElkeDogbnVtYmVyOyBwb3M6IFBvaW50IH0gfCBudWxsIHtcbiAgICBsZXQgYmVzdDogeyBub2RlSWQ6IHN0cmluZzsgc2lkZTogJ2luJyB8ICdvdXQnOyBwb3J0SWR4OiBudW1iZXI7IHBvczogUG9pbnQ7IGRpc3Q6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG5cbiAgICBmb3IgKGNvbnN0IGJveCBvZiBib3hlcykge1xuICAgICAgYm94Lm91dFBvcnRzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChwdC54IC0gcC54LCBwdC55IC0gcC55KTtcbiAgICAgICAgaWYgKGQgPD0gcmFkaXVzICYmICghYmVzdCB8fCBkIDwgYmVzdC5kaXN0KSkge1xuICAgICAgICAgIGJlc3QgPSB7IG5vZGVJZDogYm94Lm5vZGUuaWQsIHNpZGU6ICdvdXQnLCBwb3J0SWR4OiBpZHgsIHBvczogcCwgZGlzdDogZCB9O1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIGJveC5pblBvcnRzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChwdC54IC0gcC54LCBwdC55IC0gcC55KTtcbiAgICAgICAgaWYgKGQgPD0gcmFkaXVzICYmICghYmVzdCB8fCBkIDwgYmVzdC5kaXN0KSkge1xuICAgICAgICAgIGJlc3QgPSB7IG5vZGVJZDogYm94Lm5vZGUuaWQsIHNpZGU6ICdpbicsIHBvcnRJZHg6IGlkeCwgcG9zOiBwLCBkaXN0OiBkIH07XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmICghYmVzdCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgZm91bmQgPSBiZXN0IGFzIHsgbm9kZUlkOiBzdHJpbmc7IHNpZGU6ICdpbicgfCAnb3V0JzsgcG9ydElkeDogbnVtYmVyOyBwb3M6IFBvaW50OyBkaXN0OiBudW1iZXIgfTtcbiAgICByZXR1cm4ge1xuICAgICAgbm9kZUlkOiBmb3VuZC5ub2RlSWQsXG4gICAgICBzaWRlOiBmb3VuZC5zaWRlLFxuICAgICAgcG9ydElkeDogZm91bmQucG9ydElkeCxcbiAgICAgIHBvczogZm91bmQucG9zLFxuICAgIH07XG4gIH1cblxuICAvKiogSGl0LXRlc3QgYSBwb2ludCBhZ2FpbnN0IGV4aXN0aW5nIHdpcmVzIHRvIGFsbG93IGNsaWNrL3RhcC10by1yZW1vdmUgKi9cbiAgcHVibGljIGhpdFRlc3RXaXJlKFxuICAgIGJveGVzOiBOb2RlQm94W10sXG4gICAgd2lyZXM6IFdpcmVbXSxcbiAgICBwdDogUG9pbnQsXG4gICAgdGhyZXNob2xkID0gMTQsXG4gICk6IFdpcmUgfCBudWxsIHtcbiAgICBjb25zdCBib3hNYXAgPSBuZXcgTWFwKGJveGVzLm1hcCgoYikgPT4gW2Iubm9kZS5pZCwgYl0pKTtcbiAgICBmb3IgKGNvbnN0IHdpcmUgb2Ygd2lyZXMpIHtcbiAgICAgIGNvbnN0IGZyb21Cb3ggPSBib3hNYXAuZ2V0KHdpcmUuZnJvbU5vZGVJZCk7XG4gICAgICBjb25zdCB0b0JveCA9IGJveE1hcC5nZXQod2lyZS50b05vZGVJZCk7XG4gICAgICBpZiAoIWZyb21Cb3ggfHwgIXRvQm94KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAwID0gZnJvbUJveC5vdXRQb3J0c1t3aXJlLmZyb21Qb3J0SWR4XTtcbiAgICAgIGNvbnN0IHAzID0gdG9Cb3guaW5Qb3J0c1t3aXJlLnRvUG9ydElkeF07XG4gICAgICBpZiAoIXAwIHx8ICFwMykgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGR4ID0gTWF0aC5tYXgoNDUsIE1hdGguYWJzKHAzLnggLSBwMC54KSAqIDAuNSk7XG4gICAgICBjb25zdCBwMSA9IHsgeDogcDAueCArIGR4LCB5OiBwMC55IH07XG4gICAgICBjb25zdCBwMiA9IHsgeDogcDMueCAtIGR4LCB5OiBwMy55IH07XG5cbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDIwOyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IGkgLyAyMDtcbiAgICAgICAgY29uc3QgYnggPSBjdWJpY0JlemllcihwMC54LCBwMS54LCBwMi54LCBwMy54LCB0KTtcbiAgICAgICAgY29uc3QgYnkgPSBjdWJpY0JlemllcihwMC55LCBwMS55LCBwMi55LCBwMy55LCB0KTtcbiAgICAgICAgaWYgKE1hdGguaHlwb3QocHQueCAtIGJ4LCBwdC55IC0gYnkpIDw9IHRocmVzaG9sZCkge1xuICAgICAgICAgIHJldHVybiB3aXJlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihcbiAgICBsZXZlbDogTGV2ZWxEZWYsXG4gICAgYm94ZXM6IE5vZGVCb3hbXSxcbiAgICB3aXJlczogV2lyZVtdLFxuICAgIG5vZGVTdGF0ZXM6IFJlY29yZDxzdHJpbmcsIE5vZGVFdmFsU3RhdGU+LFxuICAgIGRyYWdXaXJlOiBEcmFnV2lyZVN0YXRlIHwgbnVsbCxcbiAgICBzZWxlY3RlZFBvcnQ6IFNlbGVjdGVkUG9ydFN0YXRlIHwgbnVsbCxcbiAgICBob3ZlcldpcmVJZDogc3RyaW5nIHwgbnVsbCxcbiAgICBhY3RpdmVUdXRvcmlhbFN0ZXA6IFR1dG9yaWFsU3RlcCB8IG51bGwsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICAvLyBTdWJ0bGUgYm9hcmQgc2hha2Ugb24gZmFsbGFjeSBidXp6XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lID4gMCkge1xuICAgICAgY29uc3QgbWFnID0gdGhpcy5zaGFrZUludGVuc2l0eSAqICh0aGlzLnNoYWtlVGltZSAvIDAuMzUpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShcbiAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMixcbiAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMixcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3Q2hhbGtib2FyZEJhY2tncm91bmQoY3R4KTtcblxuICAgIGNvbnN0IGJveE1hcCA9IG5ldyBNYXAoYm94ZXMubWFwKChiKSA9PiBbYi5ub2RlLmlkLCBiXSkpO1xuXG4gICAgLy8gRHJhdyB0dXRvcmlhbCBndWlkZSBkYXNoZWQgYXJyb3cgYmVoaW5kIHdpcmVzIGlmIGFjdGl2ZVxuICAgIGlmIChhY3RpdmVUdXRvcmlhbFN0ZXA/LmZyb21Ob2RlSWQgJiYgYWN0aXZlVHV0b3JpYWxTdGVwPy50b05vZGVJZCkge1xuICAgICAgY29uc3Qgc3JjID0gYm94TWFwLmdldChhY3RpdmVUdXRvcmlhbFN0ZXAuZnJvbU5vZGVJZCk7XG4gICAgICBjb25zdCBkc3QgPSBib3hNYXAuZ2V0KGFjdGl2ZVR1dG9yaWFsU3RlcC50b05vZGVJZCk7XG4gICAgICBpZiAoc3JjICYmIGRzdCAmJiBzcmMub3V0UG9ydHNbMF0gJiYgZHN0LmluUG9ydHNbMF0pIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0UG9ydCA9XG4gICAgICAgICAgZHN0LmluUG9ydHMuZmluZCgoXywgaWR4KSA9PiAhd2lyZXMuc29tZSgodykgPT4gdy50b05vZGVJZCA9PT0gZHN0Lm5vZGUuaWQgJiYgdy50b1BvcnRJZHggPT09IGlkeCkpIHx8XG4gICAgICAgICAgZHN0LmluUG9ydHNbMF07XG4gICAgICAgIHRoaXMuZHJhd1R1dG9yaWFsSGludFdpcmUoY3R4LCBzcmMub3V0UG9ydHNbMF0sIHRhcmdldFBvcnQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgZXhpc3Rpbmcgd2lyZXNcbiAgICBmb3IgKGNvbnN0IHdpcmUgb2Ygd2lyZXMpIHtcbiAgICAgIGNvbnN0IGZyb21Cb3ggPSBib3hNYXAuZ2V0KHdpcmUuZnJvbU5vZGVJZCk7XG4gICAgICBjb25zdCB0b0JveCA9IGJveE1hcC5nZXQod2lyZS50b05vZGVJZCk7XG4gICAgICBpZiAoIWZyb21Cb3ggfHwgIXRvQm94KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAwID0gZnJvbUJveC5vdXRQb3J0c1t3aXJlLmZyb21Qb3J0SWR4XTtcbiAgICAgIGNvbnN0IHAzID0gdG9Cb3guaW5Qb3J0c1t3aXJlLnRvUG9ydElkeF07XG4gICAgICBpZiAoIXAwIHx8ICFwMykgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHNyY1N0YXRlID0gbm9kZVN0YXRlc1t3aXJlLmZyb21Ob2RlSWRdO1xuICAgICAgY29uc3QgZHN0U3RhdGUgPSBub2RlU3RhdGVzW3dpcmUudG9Ob2RlSWRdO1xuXG4gICAgICBsZXQgY29sb3IgPSAnIzM4ZThmZic7XG4gICAgICBsZXQgaXNBbmltYXRlZCA9IEJvb2xlYW4oc3JjU3RhdGU/Lm91dHB1dEZvcm11bGEpO1xuICAgICAgaWYgKHNyY1N0YXRlPy5zdGF0dXMgPT09ICdmYWxsYWN5JyB8fCBkc3RTdGF0ZT8uc3RhdHVzID09PSAnZmFsbGFjeScpIHtcbiAgICAgICAgY29sb3IgPSAnI2ZmNGQ2ZCc7XG4gICAgICB9IGVsc2UgaWYgKGRzdFN0YXRlPy5zdGF0dXMgPT09ICd0cmFwcGVkJykge1xuICAgICAgICBjb2xvciA9ICcjZmZiZTNiJztcbiAgICAgIH0gZWxzZSBpZiAoZHN0U3RhdGU/LnN0YXR1cyA9PT0gJ3ZhbGlkJyB8fCBzcmNTdGF0ZT8uc3RhdHVzID09PSAndmFsaWQnKSB7XG4gICAgICAgIGNvbG9yID0gJyMzOWZmODgnO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSB3aXJlLmlkID09PSBob3ZlcldpcmVJZDtcbiAgICAgIHRoaXMuZHJhd1dpcmUoY3R4LCBwMCwgcDMsIGNvbG9yLCBpc0FuaW1hdGVkLCBpc0hvdmVyZWQpO1xuICAgIH1cblxuICAgIC8vIERyYXcgaW4tcHJvZ3Jlc3MgZHJhZ2dlZCB3aXJlXG4gICAgaWYgKGRyYWdXaXJlKSB7XG4gICAgICB0aGlzLmRyYXdXaXJlKGN0eCwgZHJhZ1dpcmUuc3RhcnRQb3MsIGRyYWdXaXJlLmN1cnJQb3MsICcjMzhlOGZmJywgZmFsc2UsIHRydWUpO1xuICAgIH1cblxuICAgIC8vIERyYXcgbm9kZXNcbiAgICBmb3IgKGNvbnN0IGJveCBvZiBib3hlcykge1xuICAgICAgY29uc3QgZXZhbFN0YXRlID0gbm9kZVN0YXRlc1tib3gubm9kZS5pZF07XG4gICAgICB0aGlzLmRyYXdOb2RlKGN0eCwgYm94LCBldmFsU3RhdGUsIHNlbGVjdGVkUG9ydCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBhbHBoYSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHAuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDaGFsa2JvYXJkQmFja2dyb3VuZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzE1MWUyNSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnUGF0dGVybikge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMzU7XG4gICAgICBjdHguZmlsbFN0eWxlID0gdGhpcy5iZ1BhdHRlcm47XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgY2hhbGtib2FyZCBibHVlcHJpbnQgZ3JpZFxuICAgIGNvbnN0IHN0ZXAgPSAzMjtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0MCwgMTk1LCAyMjAsIDAuMDY1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSBzdGVwOyB4IDwgdGhpcy53aWR0aDsgeCArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKHggKyAwLjUsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCB0aGlzLmhlaWdodCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSBzdGVwOyB5IDwgdGhpcy5oZWlnaHQ7IHkgKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5ICsgMC41KTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCwgeSArIDAuNSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIE1ham9yIGdyaWQgaW50ZXJzZWN0aW9ucyAoKylcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDAsIDE5NSwgMjIwLCAwLjE0KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSBzdGVwICogNDsgeCA8IHRoaXMud2lkdGg7IHggKz0gc3RlcCAqIDQpIHtcbiAgICAgIGZvciAobGV0IHkgPSBzdGVwICogNDsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IHN0ZXAgKiA0KSB7XG4gICAgICAgIGN0eC5tb3ZlVG8oeCAtIDQsIHkgKyAwLjUpO1xuICAgICAgICBjdHgubGluZVRvKHggKyA1LCB5ICsgMC41KTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4ICsgMC41LCB5IC0gNCk7XG4gICAgICAgIGN0eC5saW5lVG8oeCArIDAuNSwgeSArIDUpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1R1dG9yaWFsSGludFdpcmUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHAwOiBQb2ludCwgcDM6IFBvaW50KTogdm9pZCB7XG4gICAgY29uc3QgZHggPSBNYXRoLm1heCg0NSwgTWF0aC5hYnMocDMueCAtIHAwLngpICogMC41KTtcbiAgICBjb25zdCBwMSA9IHsgeDogcDAueCArIGR4LCB5OiBwMC55IH07XG4gICAgY29uc3QgcDIgPSB7IHg6IHAzLnggLSBkeCwgeTogcDMueSB9O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMjMyLCAyNTUsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguc2V0TGluZURhc2goWzgsIDhdKTtcbiAgICBjdHgubGluZURhc2hPZmZzZXQgPSAtdGhpcy50aW1lICogNDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocDAueCwgcDAueSk7XG4gICAgY3R4LmJlemllckN1cnZlVG8ocDEueCwgcDEueSwgcDIueCwgcDIueSwgcDMueCwgcDMueSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdXaXJlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHAwOiBQb2ludCxcbiAgICBwMzogUG9pbnQsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBhbmltYXRlZDogYm9vbGVhbixcbiAgICBoaWdobGlnaHRlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZHggPSBNYXRoLm1heCg0NSwgTWF0aC5hYnMocDMueCAtIHAwLngpICogMC41KTtcbiAgICBjb25zdCBwMSA9IHsgeDogcDAueCArIGR4LCB5OiBwMC55IH07XG4gICAgY29uc3QgcDIgPSB7IHg6IHAzLnggLSBkeCwgeTogcDMueSB9O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBPdXRlciBuZW9uIGdsb3dcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gaGlnaGxpZ2h0ZWQgPyA3IDogNTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBoaWdobGlnaHRlZCA/IDAuNSA6IDAuMjg7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gY29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBoaWdobGlnaHRlZCA/IDE2IDogMTA7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHAwLngsIHAwLnkpO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKHAxLngsIHAxLnksIHAyLngsIHAyLnksIHAzLngsIHAzLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIGlubmVyIG5lb24gY29yZVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGhpZ2hsaWdodGVkID8gMy40IDogMi42O1xuICAgIGN0eC5zaGFkb3dCbHVyID0gNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwMC54LCBwMC55KTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbyhwMS54LCBwMS55LCBwMi54LCBwMi55LCBwMy54LCBwMy55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBbmltYXRlZCBzaWduYWwgcHVsc2UgYmVhZHMgZmxvd2luZyBhbG9uZyBhY3RpdmUgd2lyZVxuICAgIGlmIChhbmltYXRlZCkge1xuICAgICAgY29uc3QgcHVsc2VDb3VudCA9IDI7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB1bHNlQ291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gKCh0aGlzLnRpbWUgKiAwLjU1ICsgaSAvIHB1bHNlQ291bnQpICUgMSArIDEpICUgMTtcbiAgICAgICAgY29uc3QgcHggPSBjdWJpY0JlemllcihwMC54LCBwMS54LCBwMi54LCBwMy54LCB0KTtcbiAgICAgICAgY29uc3QgcHkgPSBjdWJpY0JlemllcihwMC55LCBwMS55LCBwMi55LCBwMy55LCB0KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gY29sb3I7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIDMuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdOb2RlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGJveDogTm9kZUJveCxcbiAgICBldmFsU3RhdGU6IE5vZGVFdmFsU3RhdGUgfCB1bmRlZmluZWQsXG4gICAgc2VsZWN0ZWRQb3J0OiBTZWxlY3RlZFBvcnRTdGF0ZSB8IG51bGwsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgbm9kZSwgeCwgeSwgdywgaCB9ID0gYm94O1xuICAgIGNvbnN0IHN0YXR1cyA9IGV2YWxTdGF0ZT8uc3RhdHVzID8/ICdpZGxlJztcblxuICAgIC8vIERldGVybWluZSBib3JkZXIgJiBnbG93IGFjY2VudCBieSBub2RlIGtpbmQgKyBzdGF0dXNcbiAgICBsZXQgYWNjZW50ID0gJyMzOGU4ZmYnO1xuICAgIGxldCBiZ0ZpbGwgPSAncmdiYSgxOCwgMjgsIDM2LCAwLjkyKSc7XG5cbiAgICBpZiAobm9kZS5raW5kID09PSAncHJlbWlzZScpIHtcbiAgICAgIGFjY2VudCA9ICcjMzhlOGZmJztcbiAgICB9IGVsc2UgaWYgKG5vZGUua2luZCA9PT0gJ2dhdGUnKSB7XG4gICAgICBjb25zdCBpc0ZhbGxhY3lHYXRlID1cbiAgICAgICAgbm9kZS5ydWxlSWQgPT09ICdhZmZpcm1pbmdfY29uc2VxdWVudCcgfHwgbm9kZS5ydWxlSWQgPT09ICdkZW55aW5nX2FudGVjZWRlbnQnO1xuICAgICAgaWYgKHN0YXR1cyA9PT0gJ2ZhbGxhY3knKSB7XG4gICAgICAgIGFjY2VudCA9ICcjZmY0ZDZkJztcbiAgICAgICAgYmdGaWxsID0gJ3JnYmEoNDYsIDE4LCAyNiwgMC45NCknO1xuICAgICAgfSBlbHNlIGlmIChzdGF0dXMgPT09ICd2YWxpZCcpIHtcbiAgICAgICAgYWNjZW50ID0gJyMzOWZmODgnO1xuICAgICAgICBiZ0ZpbGwgPSAncmdiYSgxNiwgMzgsIDI4LCAwLjk0KSc7XG4gICAgICB9IGVsc2UgaWYgKGlzRmFsbGFjeUdhdGUpIHtcbiAgICAgICAgYWNjZW50ID0gJyNmZmJlM2InO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWNjZW50ID0gJyM3YWRmZmYnO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAobm9kZS5raW5kID09PSAndmFsaWRhdG9yJykge1xuICAgICAgaWYgKHN0YXR1cyA9PT0gJ3ZhbGlkJykge1xuICAgICAgICBhY2NlbnQgPSAnIzM5ZmY4OCc7XG4gICAgICAgIGJnRmlsbCA9ICdyZ2JhKDE0LCA0NCwgMjgsIDAuOTUpJztcbiAgICAgIH0gZWxzZSBpZiAoc3RhdHVzID09PSAnZmFsbGFjeScpIHtcbiAgICAgICAgYWNjZW50ID0gJyNmZjRkNmQnO1xuICAgICAgICBiZ0ZpbGwgPSAncmdiYSg1MiwgMTYsIDI1LCAwLjk1KSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY2NlbnQgPSAnI2M1OGFmZic7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChub2RlLmtpbmQgPT09ICd0cmFwJykge1xuICAgICAgaWYgKHN0YXR1cyA9PT0gJ3RyYXBwZWQnKSB7XG4gICAgICAgIGFjY2VudCA9ICcjMzlmZjg4JztcbiAgICAgICAgYmdGaWxsID0gJ3JnYmEoMjAsIDQwLCAyOCwgMC45NSknO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWNjZW50ID0gJyNmZmJlM2InO1xuICAgICAgICBiZ0ZpbGwgPSAncmdiYSgzOCwgMjgsIDE2LCAwLjkyKSc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDYXJkIGJvZHlcbiAgICBjdHguZmlsbFN0eWxlID0gYmdGaWxsO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGFjY2VudDtcbiAgICBjdHgubGluZVdpZHRoID0gc3RhdHVzID09PSAndmFsaWQnIHx8IHN0YXR1cyA9PT0gJ2ZhbGxhY3knIHx8IHN0YXR1cyA9PT0gJ3RyYXBwZWQnID8gMi40IDogMS43O1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGFjY2VudDtcbiAgICBjdHguc2hhZG93Qmx1ciA9IHN0YXR1cyA9PT0gJ3ZhbGlkJyB8fCBzdGF0dXMgPT09ICdmYWxsYWN5JyB8fCBzdGF0dXMgPT09ICd0cmFwcGVkJyA/IDE0IDogNjtcbiAgICBkcmF3Um91bmRlZFJlY3QoY3R4LCB4LCB5LCB3LCBoLCAxMCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gSGVhZGVyIGxhYmVsXG4gICAgY29uc3QgY29tcGFjdCA9IHcgPCAxMjU7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGFjY2VudDtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwLjV9cHggU3BhY2VNb25vLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxUZXh0KG5vZGUudGl0bGUudG9VcHBlckNhc2UoKSwgeCArIHcgLyAyLCB5ICsgNiwgdyAtIDE0KTtcblxuICAgIC8vIE1haW4gZm9ybXVsYSBvciBsaXZlIG91dHB1dCBiYWRnZVxuICAgIGxldCBtYWluVGV4dCA9IG5vZGUuZm9ybXVsYTtcbiAgICBpZiAobm9kZS5raW5kID09PSAnZ2F0ZScgJiYgZXZhbFN0YXRlPy5vdXRwdXRGb3JtdWxhKSB7XG4gICAgICBtYWluVGV4dCA9XG4gICAgICAgIHN0YXR1cyA9PT0gJ2ZhbGxhY3knXG4gICAgICAgICAgPyBgSU5WQUxJRDogJHtldmFsU3RhdGUub3V0cHV0Rm9ybXVsYX1gXG4gICAgICAgICAgOiBgT1VUOiAke2V2YWxTdGF0ZS5vdXRwdXRGb3JtdWxhfWA7XG4gICAgfSBlbHNlIGlmIChub2RlLmtpbmQgPT09ICd0cmFwJyAmJiBzdGF0dXMgPT09ICd0cmFwcGVkJykge1xuICAgICAgbWFpblRleHQgPSAnVFJBUFBFRCEnO1xuICAgIH0gZWxzZSBpZiAobm9kZS5raW5kID09PSAndmFsaWRhdG9yJyAmJiBzdGF0dXMgPT09ICd2YWxpZCcpIHtcbiAgICAgIG1haW5UZXh0ID0gYCR7bm9kZS5mb3JtdWxhfSAgXHUyNzEzYDtcbiAgICB9IGVsc2UgaWYgKG5vZGUua2luZCA9PT0gJ3ZhbGlkYXRvcicgJiYgc3RhdHVzID09PSAnZmFsbGFjeScpIHtcbiAgICAgIG1haW5UZXh0ID0gJ0ZBTExBQ1khJztcbiAgICB9XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMiA6IDE0fXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KG1haW5UZXh0LCB4ICsgdyAvIDIsIHkgKyBoICogMC41MiwgdyAtIDE2KTtcblxuICAgIC8vIFBsYWluLUVuZ2xpc2ggc3VidGl0bGVcbiAgICBpZiAobm9kZS5zdWJ0aXRsZSAmJiBoID49IDU0KSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNhOWMxY2YnO1xuICAgICAgY3R4LmZvbnQgPSBgNDAwICR7Y29tcGFjdCA/IDkuNSA6IDExfXB4IFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgIGN0eC5maWxsVGV4dChub2RlLnN1YnRpdGxlLCB4ICsgdyAvIDIsIHkgKyBoIC0gNSwgdyAtIDE0KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IElucHV0IFBvcnRzIChMZWZ0KVxuICAgIGJveC5pblBvcnRzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9XG4gICAgICAgIHNlbGVjdGVkUG9ydD8ubm9kZUlkID09PSBub2RlLmlkICYmXG4gICAgICAgIHNlbGVjdGVkUG9ydC5zaWRlID09PSAnaW4nICYmXG4gICAgICAgIHNlbGVjdGVkUG9ydC5wb3J0SWR4ID09PSBpZHg7XG4gICAgICBjb25zdCBjb25uZWN0ZWQgPSBCb29sZWFuKGV2YWxTdGF0ZT8uaW5wdXRGb3JtdWxhc1tpZHhdKTtcbiAgICAgIHRoaXMuZHJhd1BvcnQoY3R4LCBwLCBhY2NlbnQsIGNvbm5lY3RlZCwgaXNTZWxlY3RlZCk7XG4gICAgfSk7XG5cbiAgICAvLyBEcmF3IE91dHB1dCBQb3J0cyAoUmlnaHQpXG4gICAgYm94Lm91dFBvcnRzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9XG4gICAgICAgIHNlbGVjdGVkUG9ydD8ubm9kZUlkID09PSBub2RlLmlkICYmXG4gICAgICAgIHNlbGVjdGVkUG9ydC5zaWRlID09PSAnb3V0JyAmJlxuICAgICAgICBzZWxlY3RlZFBvcnQucG9ydElkeCA9PT0gaWR4O1xuICAgICAgY29uc3QgYWN0aXZlID0gQm9vbGVhbihldmFsU3RhdGU/Lm91dHB1dEZvcm11bGEpO1xuICAgICAgdGhpcy5kcmF3UG9ydChjdHgsIHAsIGFjY2VudCwgYWN0aXZlLCBpc1NlbGVjdGVkKTtcbiAgICB9KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb3J0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHA6IFBvaW50LFxuICAgIGFjY2VudDogc3RyaW5nLFxuICAgIGFjdGl2ZTogYm9vbGVhbixcbiAgICBzZWxlY3RlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCByID0gc2VsZWN0ZWQgPyA4LjUgOiA2LjU7XG4gICAgaWYgKHNlbGVjdGVkKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHIgKyA0ICsgTWF0aC5zaW4odGhpcy50aW1lICogOCkgKiAxLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGFjdGl2ZSB8fCBzZWxlY3RlZCA/IGFjY2VudCA6ICcjMWEyODMzJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gYWNjZW50O1xuICAgIGN0eC5zaGFkb3dCbHVyID0gYWN0aXZlIHx8IHNlbGVjdGVkID8gMTAgOiAzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHAueCwgcC55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuXG5mdW5jdGlvbiBjdWJpY0JlemllcihwMDogbnVtYmVyLCBwMTogbnVtYmVyLCBwMjogbnVtYmVyLCBwMzogbnVtYmVyLCB0OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCB1ID0gMSAtIHQ7XG4gIHJldHVybiB1ICogdSAqIHUgKiBwMCArIDMgKiB1ICogdSAqIHQgKiBwMSArIDMgKiB1ICogdCAqIHQgKiBwMiArIHQgKiB0ICogdCAqIHAzO1xufVxuXG5mdW5jdGlvbiBkcmF3Um91bmRlZFJlY3QoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgdzogbnVtYmVyLFxuICBoOiBudW1iZXIsXG4gIHI6IG51bWJlcixcbik6IHZvaWQge1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICBjdHgubGluZVRvKHggKyB3IC0gciwgeSk7XG4gIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5LCB4ICsgdywgeSArIHIpO1xuICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSArIGgsIHggKyB3IC0gciwgeSArIGgpO1xuICBjdHgubGluZVRvKHggKyByLCB5ICsgaCk7XG4gIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICBjdHgubGluZVRvKHgsIHkgKyByKTtcbiAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSwgeCArIHIsIHkpO1xuICBjdHguY2xvc2VQYXRoKCk7XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBERUZBVUxUX0ZBTExBQ1lfSU5GTywgR0xPU1NBUllfRU5UUklFUywgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgQ2lyY3VpdEV2YWx1YXRpb25SZXN1bHQsIGV2YWx1YXRlQ2lyY3VpdCB9IGZyb20gJy4vbG9naWMnO1xuaW1wb3J0IHtcbiAgQ2lyY3VpdFJlbmRlcmVyLFxuICBEcmFnV2lyZVN0YXRlLFxuICBOb2RlQm94LFxuICBQb2ludCxcbiAgU2VsZWN0ZWRQb3J0U3RhdGUsXG59IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHtcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEdhdGVSdWxlSWQsXG4gIExldmVsRGVmLFxuICBTYXZlUHJvZ3Jlc3MsXG4gIFR1dG9yaWFsU3RlcCxcbiAgV2lyZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3RydXRoX3RhYmxlX3JvdXRlcl92MSc7XG5cbmNsYXNzIFRydXRoVGFibGVSb3V0ZXJBcHAge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgYm9hcmRDb250YWluZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBDaXJjdWl0UmVuZGVyZXI7XG5cbiAgcHJpdmF0ZSBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgIG11dGVTdG9yYWdlS2V5OiAndHRyX211dGVkJyxcbiAgfSk7XG4gIHByaXZhdGUgYXVkaW9Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsQmFja2Ryb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsQm94OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMZXZlbFBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZExldmVsVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhcmdRdW90ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXJnVmFyczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29hbENoaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRydXRoVGFibGVXcmFwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0YWJsZUxlZ2VuZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsaWRhdG9yU3RhdHVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0U3RlcEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb250cm9sc0hpbnQ6IEhUTUxFbGVtZW50O1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSB3aXJlczogV2lyZVtdID0gW107XG4gIHByaXZhdGUgYm94ZXM6IE5vZGVCb3hbXSA9IFtdO1xuICBwcml2YXRlIGV2YWxSZXN1bHQ6IENpcmN1aXRFdmFsdWF0aW9uUmVzdWx0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGNvbXBsZXRlZExldmVsczogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG4gIHByaXZhdGUgbGV2ZWxTb2x2ZWRBbm5vdW5jZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0RmFsbGFjeVNpZ25hdHVyZSA9ICcnO1xuXG4gIC8vIFBvaW50ZXIgLyBXaXJlIGRyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnV2lyZTogRHJhZ1dpcmVTdGF0ZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkUG9ydDogU2VsZWN0ZWRQb3J0U3RhdGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcldpcmVJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlclBvczogUG9pbnQgPSB7IHg6IDAsIHk6IDAgfTtcblxuICAvLyBMb29wXG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2lyY3VpdC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmJvYXJkQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvYXJkLWNvbnRhaW5lcicpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLm1vZGFsQm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJveCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuaHVkTGV2ZWxQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC1waWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5odWRMZXZlbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5hcmdRdW90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcmctcXVvdGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmFyZ1ZhcnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXJnLXZhcnMnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmdvYWxDaGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvYWwtY2hpcCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMudHJ1dGhUYWJsZVdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJ1dGgtdGFibGUtd3JhcCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMudGFibGVMZWdlbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFibGUtbGVnZW5kJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy52YWxpZGF0b3JTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsaWRhdG9yLXN0YXR1cycpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy50dXRTdGVwQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtYmFkZ2UnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnR1dFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmNvbnRyb2xzSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9scy1oaW50JykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IENpcmN1aXRSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG5cbiAgICB0aGlzLmluaXRUb3VjaENvcHkoKTtcbiAgICB0aGlzLmJpbmRVSUV2ZW50cygpO1xuICAgIHRoaXMuYmluZENhbnZhc0V2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcblxuICAgIC8vIExvYWQgc2F2ZWQgcHJvZ3Jlc3MgYW5kIGF1ZGlvIGFzc2V0cyBhc3luY2hyb25vdXNseVxuICAgIHZvaWQgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuICAgIHZvaWQgdGhpcy5wcmVsb2FkQXVkaW8oKTtcblxuICAgIC8vIEluaXRpYWxpemUgYm9hcmQgcHJldmlldyBiZWhpbmQgdGl0bGUgb3ZlcmxheVxuICAgIHRoaXMubG9hZExldmVsKDAsIGZhbHNlKTtcblxuICAgIC8vIFdhaXQgZm9yIGZvbnRzIHNvIGNhbnZhcyBsYWJlbHMgcmVuZGVyIGNyaXNwbHlcbiAgICB2b2lkIGRvY3VtZW50LmZvbnRzPy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFRvdWNoQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMuY29udHJvbHNIaW50LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0RyYWcgZnJvbSBhbiBvdXRwdXQgZG90IHRvIGFuIGlucHV0IGRvdCwgb3IgdGFwIHR3byBkb3RzIHRvIGNvbm5lY3QuIFRhcCBhIHdpcmUgdG8gcmVtb3ZlIGl0Lic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZVByb2dyZXNzPihTQVZFX0tFWSwge1xuICAgICAgICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICAgICAgICBiZXN0U2NvcmU6IDAsXG4gICAgICB9KTtcbiAgICAgIGlmIChBcnJheS5pc0FycmF5KHNhdmVkLmNvbXBsZXRlZExldmVscykpIHtcbiAgICAgICAgc2F2ZWQuY29tcGxldGVkTGV2ZWxzLmZvckVhY2goKGlkKSA9PiB0aGlzLmNvbXBsZXRlZExldmVscy5hZGQoaWQpKTtcbiAgICAgIH1cbiAgICAgIGlmICh0eXBlb2Ygc2F2ZWQuYmVzdFNjb3JlID09PSAnbnVtYmVyJyAmJiBzYXZlZC5iZXN0U2NvcmUgPiB0aGlzLnNjb3JlKSB7XG4gICAgICAgIHRoaXMuc2NvcmUgPSBzYXZlZC5iZXN0U2NvcmU7XG4gICAgICAgIHRoaXMudXBkYXRlU2NvcmVEaXNwbGF5KCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayBzYWZlbHkgaWYgc3RvcmFnZSB1bmF2YWlsYWJsZVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgY29uc3QgcGF5bG9hZDogU2F2ZVByb2dyZXNzID0ge1xuICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkTGV2ZWxzKSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5zY29yZSxcbiAgICB9O1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBwYXlsb2FkKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgcHJlbG9hZEF1ZGlvKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2ZvY3VzLm1wMycsXG4gICAgICAgIGNvbm5lY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2Nvbm5lY3Qud2F2JyxcbiAgICAgICAgZGlzY29ubmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfZGlzY29ubmVjdC53YXYnLFxuICAgICAgICB2YWxpZDogJ2Fzc2V0cy9hdWRpby9zZnhfdmFsaWQud2F2JyxcbiAgICAgICAgZmFsbGFjeTogJ2Fzc2V0cy9hdWRpby9zZnhfZmFsbGFjeS53YXYnLFxuICAgICAgICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfbGV2ZWxfY29tcGxldGUud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYXVkaW9Mb2FkZWQgPSB0cnVlO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBmYWlsdXJlIG11c3QgbmV2ZXIgYnJlYWsgZ2FtZXBsYXlcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYXVkaW9Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlTZngoa2V5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYXVkaW9Mb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXkpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gIH1cblxuICBwcml2YXRlIGJpbmRVSUV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBjb2ZmZWVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvZmZlZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGNvbnN0IGNsZWFyQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGNvbnN0IGdsb3NzYXJ5QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGNvbnN0IGxldmVsc0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGV2ZWxzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKDApO1xuICAgIH0pO1xuXG4gICAgY29mZmVlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoTEVWRUxTLmxlbmd0aCAtIDEpO1xuICAgIH0pO1xuXG4gICAgY2xlYXJCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2Rpc2Nvbm5lY3QnKTtcbiAgICAgIHRoaXMuY2xlYXJXaXJlcygpO1xuICAgIH0pO1xuXG4gICAgZ2xvc3NhcnlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICBsZXZlbHNCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5MZXZlbFNlbGVjdE1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5tb2RhbEJhY2tkcm9wKSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFBvcnQgPSBudWxsO1xuICAgICAgICB0aGlzLmRyYWdXaXJlID0gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAoKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpICYmIHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgwKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZENhbnZhc0V2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCB0b0xvY2FsID0gKGU6IFBvaW50ZXJFdmVudCk6IFBvaW50ID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHJldHVybiB7IHg6IGUuY2xpZW50WCAtIHJlY3QubGVmdCwgeTogZS5jbGllbnRZIC0gcmVjdC50b3AgfTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignY29udGV4dG1lbnUnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgY29uc3QgcHQgPSB0b0xvY2FsKGUgYXMgdW5rbm93biBhcyBQb2ludGVyRXZlbnQpO1xuICAgICAgY29uc3Qgd2lyZSA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdFdpcmUodGhpcy5ib3hlcywgdGhpcy53aXJlcywgcHQsIDE2KTtcbiAgICAgIGlmICh3aXJlKSB7XG4gICAgICAgIHRoaXMucmVtb3ZlV2lyZSh3aXJlLCBwdCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgcHQgPSB0b0xvY2FsKGUpO1xuICAgICAgdGhpcy5wb2ludGVyUG9zID0gcHQ7XG5cbiAgICAgIGlmIChlLmJ1dHRvbiA9PT0gMikge1xuICAgICAgICBjb25zdCB3aXJlID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0V2lyZSh0aGlzLmJveGVzLCB0aGlzLndpcmVzLCBwdCwgMTYpO1xuICAgICAgICBpZiAod2lyZSkgdGhpcy5yZW1vdmVXaXJlKHdpcmUsIHB0KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBoaXRQb3J0ID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0UG9ydCh0aGlzLmJveGVzLCBwdCwgMjQpO1xuICAgICAgaWYgKGhpdFBvcnQpIHtcbiAgICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmU/LihlLnBvaW50ZXJJZCk7XG5cbiAgICAgICAgLy8gSWYgdXNlciBhbHJlYWR5IHRhcHBlZCBhIGNvbXBhdGlibGUgcG9ydCwgY29ubmVjdCBpbW1lZGlhdGVseSAodGFwLXRvLXdpcmUhKVxuICAgICAgICBpZiAoXG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFBvcnQgJiZcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkUG9ydC5zaWRlICE9PSBoaXRQb3J0LnNpZGUgJiZcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkUG9ydC5ub2RlSWQgIT09IGhpdFBvcnQubm9kZUlkXG4gICAgICAgICkge1xuICAgICAgICAgIGNvbnN0IGZyb20gPVxuICAgICAgICAgICAgdGhpcy5zZWxlY3RlZFBvcnQuc2lkZSA9PT0gJ291dCcgPyB0aGlzLnNlbGVjdGVkUG9ydCA6IGhpdFBvcnQ7XG4gICAgICAgICAgY29uc3QgdG8gPVxuICAgICAgICAgICAgdGhpcy5zZWxlY3RlZFBvcnQuc2lkZSA9PT0gJ2luJyA/IHRoaXMuc2VsZWN0ZWRQb3J0IDogaGl0UG9ydDtcbiAgICAgICAgICB0aGlzLmNvbm5lY3RQb3J0cyhmcm9tLm5vZGVJZCwgZnJvbS5wb3J0SWR4LCB0by5ub2RlSWQsIHRvLnBvcnRJZHgsIGhpdFBvcnQucG9zKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkUG9ydCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5kcmFnV2lyZSA9IG51bGw7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGhpdFBvcnQuc2lkZSA9PT0gJ291dCcpIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkUG9ydCA9IHtcbiAgICAgICAgICAgIG5vZGVJZDogaGl0UG9ydC5ub2RlSWQsXG4gICAgICAgICAgICBzaWRlOiAnb3V0JyxcbiAgICAgICAgICAgIHBvcnRJZHg6IGhpdFBvcnQucG9ydElkeCxcbiAgICAgICAgICB9O1xuICAgICAgICAgIHRoaXMuZHJhZ1dpcmUgPSB7XG4gICAgICAgICAgICBmcm9tTm9kZUlkOiBoaXRQb3J0Lm5vZGVJZCxcbiAgICAgICAgICAgIGZyb21Qb3J0SWR4OiBoaXRQb3J0LnBvcnRJZHgsXG4gICAgICAgICAgICBzdGFydFBvczogaGl0UG9ydC5wb3MsXG4gICAgICAgICAgICBjdXJyUG9zOiBwdCxcbiAgICAgICAgICB9O1xuICAgICAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBDbGlja2luZyBhbiBpbnB1dCBwb3J0OiBzZWxlY3QgaXQgZm9yIHRhcC10by13aXJlLCBvciBpZiBhbHJlYWR5IGNvbm5lY3RlZCwgcmVtb3ZlIGV4aXN0aW5nIHdpcmVcbiAgICAgICAgICBjb25zdCBleGlzdGluZyA9IHRoaXMud2lyZXMuZmluZChcbiAgICAgICAgICAgICh3KSA9PiB3LnRvTm9kZUlkID09PSBoaXRQb3J0Lm5vZGVJZCAmJiB3LnRvUG9ydElkeCA9PT0gaGl0UG9ydC5wb3J0SWR4LFxuICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICAgICAgICB0aGlzLnJlbW92ZVdpcmUoZXhpc3RpbmcsIGhpdFBvcnQucG9zKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5zZWxlY3RlZFBvcnQgPSB7XG4gICAgICAgICAgICAgIG5vZGVJZDogaGl0UG9ydC5ub2RlSWQsXG4gICAgICAgICAgICAgIHNpZGU6ICdpbicsXG4gICAgICAgICAgICAgIHBvcnRJZHg6IGhpdFBvcnQucG9ydElkeCxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xpY2tpbmcgZGlyZWN0bHkgb24gYSB3aXJlIHJlbW92ZXMgaXRcbiAgICAgIGNvbnN0IGhpdFdpcmUgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RXaXJlKHRoaXMuYm94ZXMsIHRoaXMud2lyZXMsIHB0LCAxNCk7XG4gICAgICBpZiAoaGl0V2lyZSkge1xuICAgICAgICB0aGlzLnJlbW92ZVdpcmUoaGl0V2lyZSwgcHQpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkUG9ydCA9IG51bGw7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xpY2tpbmcgZW1wdHkgY2FudmFzIGNsZWFycyBzZWxlY3RlZCBwb3J0XG4gICAgICB0aGlzLnNlbGVjdGVkUG9ydCA9IG51bGw7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBjb25zdCBwdCA9IHRvTG9jYWwoZSk7XG4gICAgICB0aGlzLnBvaW50ZXJQb3MgPSBwdDtcbiAgICAgIGlmICh0aGlzLmRyYWdXaXJlKSB7XG4gICAgICAgIHRoaXMuZHJhZ1dpcmUuY3VyclBvcyA9IHB0O1xuICAgICAgICB0aGlzLmhvdmVyV2lyZUlkID0gbnVsbDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGh3ID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0V2lyZSh0aGlzLmJveGVzLCB0aGlzLndpcmVzLCBwdCwgMTIpO1xuICAgICAgICB0aGlzLmhvdmVyV2lyZUlkID0gaHcgPyBody5pZCA6IG51bGw7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdXaXJlKSByZXR1cm47XG4gICAgICBjb25zdCBwdCA9IHRvTG9jYWwoZSk7XG4gICAgICBjb25zdCBoaXRQb3J0ID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0UG9ydCh0aGlzLmJveGVzLCBwdCwgMjYpO1xuICAgICAgaWYgKFxuICAgICAgICBoaXRQb3J0ICYmXG4gICAgICAgIGhpdFBvcnQuc2lkZSA9PT0gJ2luJyAmJlxuICAgICAgICBoaXRQb3J0Lm5vZGVJZCAhPT0gdGhpcy5kcmFnV2lyZS5mcm9tTm9kZUlkXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5jb25uZWN0UG9ydHMoXG4gICAgICAgICAgdGhpcy5kcmFnV2lyZS5mcm9tTm9kZUlkLFxuICAgICAgICAgIHRoaXMuZHJhZ1dpcmUuZnJvbVBvcnRJZHgsXG4gICAgICAgICAgaGl0UG9ydC5ub2RlSWQsXG4gICAgICAgICAgaGl0UG9ydC5wb3J0SWR4LFxuICAgICAgICAgIGhpdFBvcnQucG9zLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLnNlbGVjdGVkUG9ydCA9IG51bGw7XG4gICAgICB9XG4gICAgICB0aGlzLmRyYWdXaXJlID0gbnVsbDtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY29ubmVjdFBvcnRzKFxuICAgIGZyb21Ob2RlSWQ6IHN0cmluZyxcbiAgICBmcm9tUG9ydElkeDogbnVtYmVyLFxuICAgIHRvTm9kZUlkOiBzdHJpbmcsXG4gICAgdG9Qb3J0SWR4OiBudW1iZXIsXG4gICAgc3BhcmtQb3M6IFBvaW50LFxuICApOiB2b2lkIHtcbiAgICAvLyBSZXBsYWNlIGFueSBleGlzdGluZyB3aXJlIGFscmVhZHkgcGx1Z2dlZCBpbnRvIHRoaXMgc3BlY2lmaWMgaW5wdXQgcG9ydFxuICAgIHRoaXMud2lyZXMgPSB0aGlzLndpcmVzLmZpbHRlcihcbiAgICAgICh3KSA9PiAhKHcudG9Ob2RlSWQgPT09IHRvTm9kZUlkICYmIHcudG9Qb3J0SWR4ID09PSB0b1BvcnRJZHgpLFxuICAgICk7XG5cbiAgICAvLyBBdm9pZCBkdXBsaWNhdGUgZXhhY3Qgd2lyZVxuICAgIGNvbnN0IGR1cCA9IHRoaXMud2lyZXMuc29tZShcbiAgICAgICh3KSA9PlxuICAgICAgICB3LmZyb21Ob2RlSWQgPT09IGZyb21Ob2RlSWQgJiZcbiAgICAgICAgdy5mcm9tUG9ydElkeCA9PT0gZnJvbVBvcnRJZHggJiZcbiAgICAgICAgdy50b05vZGVJZCA9PT0gdG9Ob2RlSWQgJiZcbiAgICAgICAgdy50b1BvcnRJZHggPT09IHRvUG9ydElkeCxcbiAgICApO1xuICAgIGlmICghZHVwKSB7XG4gICAgICB0aGlzLndpcmVzLnB1c2goe1xuICAgICAgICBpZDogYHdfJHtEYXRlLm5vdygpfV8ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnNsaWNlKDIsIDYpfWAsXG4gICAgICAgIGZyb21Ob2RlSWQsXG4gICAgICAgIGZyb21Qb3J0SWR4LFxuICAgICAgICB0b05vZGVJZCxcbiAgICAgICAgdG9Qb3J0SWR4LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5wbGF5U2Z4KCdjb25uZWN0Jyk7XG4gICAgdGhpcy5yZW5kZXJlci5zcGF3bkJ1cnN0KHNwYXJrUG9zLngsIHNwYXJrUG9zLnksICcjMzhlOGZmJywgMTQpO1xuICAgIHRoaXMucmVjb21wdXRlQ2lyY3VpdCh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlV2lyZSh3aXJlOiBXaXJlLCBwb3M6IFBvaW50KTogdm9pZCB7XG4gICAgdGhpcy53aXJlcyA9IHRoaXMud2lyZXMuZmlsdGVyKCh3KSA9PiB3LmlkICE9PSB3aXJlLmlkKTtcbiAgICB0aGlzLnBsYXlTZngoJ2Rpc2Nvbm5lY3QnKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNwYXduQnVyc3QocG9zLngsIHBvcy55LCAnIzllYjdjNycsIDEwKTtcbiAgICB0aGlzLmxhc3RGYWxsYWN5U2lnbmF0dXJlID0gJyc7XG4gICAgdGhpcy5yZWNvbXB1dGVDaXJjdWl0KGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhcldpcmVzKCk6IHZvaWQge1xuICAgIHRoaXMud2lyZXMgPSBbXTtcbiAgICB0aGlzLmRyYWdXaXJlID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkUG9ydCA9IG51bGw7XG4gICAgdGhpcy5sYXN0RmFsbGFjeVNpZ25hdHVyZSA9ICcnO1xuICAgIHRoaXMucmVjb21wdXRlQ2lyY3VpdChmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKGxldmVsSWR4ID0gMCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxvYWRMZXZlbChsZXZlbElkeCwgdHJ1ZSk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChpZHg6IG51bWJlciwgc2hvd0ludHJvID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpZHgpKTtcbiAgICBjb25zdCBsZXZlbCA9IHRoaXMuY3VycmVudExldmVsKCk7XG5cbiAgICB0aGlzLndpcmVzID0gW107XG4gICAgdGhpcy5kcmFnV2lyZSA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFBvcnQgPSBudWxsO1xuICAgIHRoaXMubGV2ZWxTb2x2ZWRBbm5vdW5jZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RGYWxsYWN5U2lnbmF0dXJlID0gJyc7XG5cbiAgICAvLyBVcGRhdGUgVG9wIEhVRCAmIFZlcmJhbCBBcmd1bWVudCBiYXJcbiAgICB0aGlzLmh1ZExldmVsUGlsbC50ZXh0Q29udGVudCA9IGxldmVsLmJhZGdlO1xuICAgIHRoaXMuaHVkTGV2ZWxUaXRsZS50ZXh0Q29udGVudCA9IGxldmVsLm5hbWU7XG4gICAgdGhpcy51cGRhdGVTY29yZURpc3BsYXkoKTtcblxuICAgIHRoaXMuYXJnUXVvdGUuaW5uZXJIVE1MID0gYDxzdHJvbmc+QVJHVU1FTlQ6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChsZXZlbC52ZXJiYWxBcmd1bWVudCl9YDtcbiAgICB0aGlzLmFyZ1ZhcnMuaW5uZXJIVE1MID0gT2JqZWN0LmVudHJpZXMobGV2ZWwudmFyaWFibGVzKVxuICAgICAgLm1hcChcbiAgICAgICAgKFtzeW0sIGRlc2NdKSA9PlxuICAgICAgICAgIGA8c3BhbiBjbGFzcz1cInZhci1jaGlwXCI+PHNwYW4+JHtlc2NhcGVIdG1sKHN5bSl9PC9zcGFuPiR7ZXNjYXBlSHRtbChkZXNjKX08L3NwYW4+YCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcbiAgICB0aGlzLmdvYWxDaGlwLnRleHRDb250ZW50ID0gbGV2ZWwuZ29hbFRleHQ7XG5cbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMucmVjb21wdXRlQ2lyY3VpdChmYWxzZSk7XG5cbiAgICBpZiAoc2hvd0ludHJvICYmIGxldmVsLmludHJvKSB7XG4gICAgICB0aGlzLm9wZW5Db25jZXB0SW50cm9Nb2RhbChsZXZlbCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjdXJyZW50TGV2ZWwoKTogTGV2ZWxEZWYge1xuICAgIHJldHVybiBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2NvcmVEaXNwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgU0NPUkUgJHt0aGlzLnNjb3JlfWA7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5ib2FyZENvbnRhaW5lci5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZShyZWN0LndpZHRoLCByZWN0LmhlaWdodCk7XG4gICAgdGhpcy5ib3hlcyA9IHRoaXMucmVuZGVyZXIuY29tcHV0ZUxheW91dCh0aGlzLmN1cnJlbnRMZXZlbCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlQ2lyY3VpdCh0cmlnZ2VyRmVlZGJhY2s6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBsZXZlbCA9IHRoaXMuY3VycmVudExldmVsKCk7XG4gICAgY29uc3QgcmVzID0gZXZhbHVhdGVDaXJjdWl0KGxldmVsLCB0aGlzLndpcmVzKTtcbiAgICB0aGlzLmV2YWxSZXN1bHQgPSByZXM7XG5cbiAgICB0aGlzLnJlbmRlclRydXRoVGFibGUocmVzKTtcbiAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsQmFubmVyKCk7XG5cbiAgICBpZiAoIXRyaWdnZXJGZWVkYmFjaykgcmV0dXJuO1xuXG4gICAgLy8gQ2hlY2sgaWYgcGxheWVyIHRyaWdnZXJlZCBhIGZvcm1hbCBmYWxsYWN5IGludG8gYSBWYWxpZGF0b3JcbiAgICBpZiAocmVzLnRyaWdnZXJlZEZhbGxhY3kpIHtcbiAgICAgIGNvbnN0IHNpZyA9IGAke2xldmVsLmlkfToke3Jlcy50cmlnZ2VyZWRGYWxsYWN5LnJ1bGVJZH06JHtyZXMudHJpZ2dlcmVkRmFsbGFjeS5jb25jbHVzaW9uRm9ybXVsYX1gO1xuICAgICAgaWYgKHNpZyAhPT0gdGhpcy5sYXN0RmFsbGFjeVNpZ25hdHVyZSkge1xuICAgICAgICB0aGlzLmxhc3RGYWxsYWN5U2lnbmF0dXJlID0gc2lnO1xuICAgICAgICB0aGlzLnBsYXlTZngoJ2ZhbGxhY3knKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyU2hha2UoOCwgMC4zOCk7XG4gICAgICAgIGNvbnN0IHZCb3ggPSB0aGlzLmJveGVzLmZpbmQoKGIpID0+IGIubm9kZS5raW5kID09PSAndmFsaWRhdG9yJyk7XG4gICAgICAgIGlmICh2Qm94KSB7XG4gICAgICAgICAgdGhpcy5yZW5kZXJlci5zcGF3bkJ1cnN0KHZCb3gueCArIHZCb3gudyAvIDIsIHZCb3gueSArIHZCb3guaCAvIDIsICcjZmY0ZDZkJywgMjQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMub3BlbkZhbGxhY3lBbGVydE1vZGFsKGxldmVsLCByZXMudHJpZ2dlcmVkRmFsbGFjeS5ydWxlSWQpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGxldmVsIGlzIGNvbXBsZXRlbHkgc29sdmVkIVxuICAgIGlmIChyZXMubGV2ZWxTb2x2ZWQgJiYgIXRoaXMubGV2ZWxTb2x2ZWRBbm5vdW5jZWQpIHtcbiAgICAgIHRoaXMubGV2ZWxTb2x2ZWRBbm5vdW5jZWQgPSB0cnVlO1xuICAgICAgY29uc3QgZmlyc3RDbGVhciA9ICF0aGlzLmNvbXBsZXRlZExldmVscy5oYXMobGV2ZWwuaWQpO1xuICAgICAgdGhpcy5jb21wbGV0ZWRMZXZlbHMuYWRkKGxldmVsLmlkKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZmlyc3RDbGVhciA/IChsZXZlbC5pc0NvZmZlZUJyZWFrID8gMzAwIDogMTUwKSA6IDUwO1xuICAgICAgdGhpcy51cGRhdGVTY29yZURpc3BsYXkoKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcblxuICAgICAgdGhpcy5wbGF5U2Z4KCd2YWxpZCcpO1xuICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLnBsYXlTZngoJ2NvbXBsZXRlJyksIDI0MCk7XG5cbiAgICAgIGZvciAoY29uc3QgYm94IG9mIHRoaXMuYm94ZXMpIHtcbiAgICAgICAgaWYgKGJveC5ub2RlLmtpbmQgPT09ICd2YWxpZGF0b3InIHx8IGJveC5ub2RlLmtpbmQgPT09ICd0cmFwJykge1xuICAgICAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25CdXJzdChib3gueCArIGJveC53IC8gMiwgYm94LnkgKyBib3guaCAvIDIsICcjMzlmZjg4JywgMjgpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5sZXZlbFNvbHZlZEFubm91bmNlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5vcGVuTGV2ZWxDb21wbGV0ZU1vZGFsKGxldmVsKTtcbiAgICAgICAgfVxuICAgICAgfSwgNjUwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZVR1dG9yaWFsU3RlcCgpOiBUdXRvcmlhbFN0ZXAgfCBudWxsIHtcbiAgICBjb25zdCBsZXZlbCA9IHRoaXMuY3VycmVudExldmVsKCk7XG4gICAgaWYgKCFsZXZlbC50dXRvcmlhbFN0ZXBzIHx8IGxldmVsLnR1dG9yaWFsU3RlcHMubGVuZ3RoID09PSAwKSByZXR1cm4gbnVsbDtcbiAgICBpZiAodGhpcy5ldmFsUmVzdWx0Py5sZXZlbFNvbHZlZCkgcmV0dXJuIG51bGw7XG5cbiAgICAvLyBMZXZlbCAxIHByb2dyZXNzaXZlIHR1dG9yaWFsIHN0ZXAgZGV0ZWN0aW9uXG4gICAgY29uc3QgcDFUb0cxID0gdGhpcy53aXJlcy5zb21lKCh3KSA9PiB3LmZyb21Ob2RlSWQgPT09ICdwMScgJiYgdy50b05vZGVJZCA9PT0gJ2cxJyk7XG4gICAgY29uc3QgcDJUb0cxID0gdGhpcy53aXJlcy5zb21lKCh3KSA9PiB3LmZyb21Ob2RlSWQgPT09ICdwMicgJiYgdy50b05vZGVJZCA9PT0gJ2cxJyk7XG5cbiAgICBpZiAoIXAxVG9HMSkgcmV0dXJuIGxldmVsLnR1dG9yaWFsU3RlcHNbMF07XG4gICAgaWYgKCFwMlRvRzEpIHJldHVybiBsZXZlbC50dXRvcmlhbFN0ZXBzWzFdO1xuICAgIHJldHVybiBsZXZlbC50dXRvcmlhbFN0ZXBzWzJdO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUdXRvcmlhbEJhbm5lcigpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gdGhpcy5nZXRBY3RpdmVUdXRvcmlhbFN0ZXAoKTtcbiAgICBpZiAoc3RlcCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnR1dFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9IHN0ZXAuYmFkZ2U7XG4gICAgICB0aGlzLnR1dFRleHQudGV4dENvbnRlbnQgPSBzdGVwLnRleHQ7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUcnV0aFRhYmxlKHJlczogQ2lyY3VpdEV2YWx1YXRpb25SZXN1bHQpOiB2b2lkIHtcbiAgICBjb25zdCB0dCA9IHJlcy50cnV0aFRhYmxlO1xuICAgIGNvbnN0IGxldmVsID0gdGhpcy5jdXJyZW50TGV2ZWwoKTtcblxuICAgIC8vIFVwZGF0ZSBzdGF0dXMgYmFkZ2VcbiAgICB0aGlzLnZhbGlkYXRvclN0YXR1cy5jbGFzc05hbWUgPSAnc3RhdHVzLXBpbGwnO1xuICAgIGlmICh0dC5zdGF0dXMgPT09ICdpbnZhbGlkJykge1xuICAgICAgdGhpcy52YWxpZGF0b3JTdGF0dXMuY2xhc3NMaXN0LmFkZCgnaW52YWxpZCcpO1xuICAgICAgdGhpcy52YWxpZGF0b3JTdGF0dXMudGV4dENvbnRlbnQgPSAnRkFMTEFDWSEnO1xuICAgIH0gZWxzZSBpZiAocmVzLmxldmVsU29sdmVkICYmIGxldmVsLmdvYWwucmVxdWlyZWRWYWxpZGF0b3JzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy52YWxpZGF0b3JTdGF0dXMuY2xhc3NMaXN0LmFkZCgndmFsaWQnKTtcbiAgICAgIHRoaXMudmFsaWRhdG9yU3RhdHVzLnRleHRDb250ZW50ID0gJ1RSQVBQRUQgXHUyNzEzJztcbiAgICB9IGVsc2UgaWYgKHR0LnN0YXR1cyA9PT0gJ3ZhbGlkJykge1xuICAgICAgdGhpcy52YWxpZGF0b3JTdGF0dXMuY2xhc3NMaXN0LmFkZCgndmFsaWQnKTtcbiAgICAgIHRoaXMudmFsaWRhdG9yU3RhdHVzLnRleHRDb250ZW50ID0gJ1ZBTElEIFx1MjcxMyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudmFsaWRhdG9yU3RhdHVzLnRleHRDb250ZW50ID0gJ0FXQUlUSU5HJztcbiAgICB9XG5cbiAgICBjb25zdCBoZWFkZXJzID0gW1xuICAgICAgLi4udHQudmFycyxcbiAgICAgIC4uLnR0LnByZW1pc2VzLFxuICAgICAgLi4udHQuZXh0cmFDb2xzLFxuICAgICAgdHQuY29uY2x1c2lvbkxhYmVsLFxuICAgIF07XG5cbiAgICBjb25zdCB0aGVhZCA9IGA8dGhlYWQ+PHRyPiR7aGVhZGVyc1xuICAgICAgLm1hcCgoaCwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGlzQ29uY2wgPSBpZHggPT09IGhlYWRlcnMubGVuZ3RoIC0gMTtcbiAgICAgICAgcmV0dXJuIGA8dGggY2xhc3M9XCIke2lzQ29uY2wgPyAnY29sLWNvbmNsdXNpb24nIDogJyd9XCI+JHtlc2NhcGVIdG1sKGgpfTwvdGg+YDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyl9PC90cj48L3RoZWFkPmA7XG5cbiAgICBjb25zdCB0Ym9keSA9IGA8dGJvZHk+JHt0dC5yb3dzXG4gICAgICAubWFwKChyb3cpID0+IHtcbiAgICAgICAgY29uc3Qgcm93Q2xhc3MgPSByb3cuaXNDb3VudGVyZXhhbXBsZVxuICAgICAgICAgID8gJ3Jvdy1jb3VudGVyZXhhbXBsZSdcbiAgICAgICAgICA6IHJvdy5pc1ZhbGlkTWF0Y2hcbiAgICAgICAgICAgID8gJ3Jvdy12YWxpZCdcbiAgICAgICAgICAgIDogJyc7XG4gICAgICAgIGNvbnN0IGNlbGxzOiBib29sZWFuW10gPSBbXG4gICAgICAgICAgLi4udHQudmFycy5tYXAoKHYpID0+IEJvb2xlYW4ocm93LmFzc2lnbm1lbnRbdl0pKSxcbiAgICAgICAgICAuLi5yb3cucHJlbWlzZVZhbHVlcyxcbiAgICAgICAgICAuLi5yb3cuZXh0cmFWYWx1ZXMsXG4gICAgICAgICAgQm9vbGVhbihyb3cuY29uY2x1c2lvblZhbHVlKSxcbiAgICAgICAgXTtcbiAgICAgICAgcmV0dXJuIGA8dHIgY2xhc3M9XCIke3Jvd0NsYXNzfVwiPiR7Y2VsbHNcbiAgICAgICAgICAubWFwKCh2YWwpID0+IGA8dGQgY2xhc3M9XCIke3ZhbCA/ICd2YWwtdCcgOiAndmFsLWYnfVwiPiR7dmFsID8gJ1QnIDogJ0YnfTwvdGQ+YClcbiAgICAgICAgICAuam9pbignJyl9PC90cj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKX08L3Rib2R5PmA7XG5cbiAgICB0aGlzLnRydXRoVGFibGVXcmFwLmlubmVySFRNTCA9IGA8dGFibGUgY2xhc3M9XCJ0cnV0aC10YWJsZVwiPiR7dGhlYWR9JHt0Ym9keX08L3RhYmxlPmA7XG5cbiAgICBpZiAodHQuc3RhdHVzID09PSAnaW52YWxpZCcpIHtcbiAgICAgIHRoaXMudGFibGVMZWdlbmQuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzdHJvbmcgY2xhc3M9XCJyZWRcIj5DT1VOVEVSRVhBTVBMRSBGT1VORCE8L3N0cm9uZz4gSW4gdGhlIHJlZCByb3csIGFsbCBwcmVtaXNlcyBhcmUgVHJ1ZSAoVCksIHlldCB0aGUgY29uY2x1c2lvbiBpcyBGYWxzZSAoRikuIFRoYXQgcHJvdmVzIHRoZSBkZWR1Y3Rpb24gaXMgaW52YWxpZCEnO1xuICAgIH0gZWxzZSBpZiAocmVzLmxldmVsU29sdmVkICYmIGxldmVsLmdvYWwucmVxdWlyZWRWYWxpZGF0b3JzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy50YWJsZUxlZ2VuZC5pbm5lckhUTUwgPVxuICAgICAgICAnPHN0cm9uZyBjbGFzcz1cImdyZWVuXCI+RkFMTEFDWSBRVUFSQU5USU5FRCE8L3N0cm9uZz4gWW91IHRyYXBwZWQgdGhlIGludmFsaWQgaW5mZXJlbmNlIGJlZm9yZSBpdCBjb3VsZCBjb3JydXB0IHRoZSBwcm9vZi4nO1xuICAgIH0gZWxzZSBpZiAodHQuc3RhdHVzID09PSAndmFsaWQnKSB7XG4gICAgICB0aGlzLnRhYmxlTGVnZW5kLmlubmVySFRNTCA9XG4gICAgICAgICc8c3Ryb25nIGNsYXNzPVwiZ3JlZW5cIj5BSVJUSUdIVCBQUk9PRiE8L3N0cm9uZz4gRXZlcnkgaGlnaGxpZ2h0ZWQgbmVvbi1ncmVlbiByb3cgd2hlcmUgYWxsIHByZW1pc2VzIGFyZSBUcnVlIGFsc28gbWFrZXMgdGhlIGNvbmNsdXNpb24gVHJ1ZS4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRhYmxlTGVnZW5kLmlubmVySFRNTCA9XG4gICAgICAgICdXaXJlIHByZW1pc2VzIHRocm91Z2ggZ2F0ZXMgdG8gdGVzdCB2YWxpZGl0eS4gPHN0cm9uZyBjbGFzcz1cImdyZWVuXCI+R3JlZW48L3N0cm9uZz4gPSB2YWxpZCBlbnRhaWxtZW50OyA8c3Ryb25nIGNsYXNzPVwicmVkXCI+UmVkPC9zdHJvbmc+ID0gY291bnRlcmV4YW1wbGUgZmFsbGFjeS4nO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb3Blbk1vZGFsKGh0bWw6IHN0cmluZywgdGhlbWU6ICdjeWFuJyB8ICdncmVlbicgfCAnYW1iZXInIHwgJ3JlZCcgPSAnY3lhbicpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQm94LmNsYXNzTmFtZSA9IGBtb2RhbC1ib3ggdGhlbWUtJHt0aGVtZX1gO1xuICAgIHRoaXMubW9kYWxCb3guaW5uZXJIVE1MID0gaHRtbDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Db25jZXB0SW50cm9Nb2RhbChsZXZlbDogTGV2ZWxEZWYpOiB2b2lkIHtcbiAgICBjb25zdCBpbnRybyA9IGxldmVsLmludHJvO1xuICAgIGlmICghaW50cm8pIHJldHVybjtcbiAgICB0aGlzLm9wZW5Nb2RhbChcbiAgICAgIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj4ke2VzY2FwZUh0bWwoaW50cm8ua2lja2VyKX08L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGludHJvLnRpdGxlKX08L2gyPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvcm11bGFcIj4ke2VzY2FwZUh0bWwoaW50cm8uZm9ybXVsYSl9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPiR7ZXNjYXBlSHRtbChpbnRyby5ib2R5KX08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leGFtcGxlXCI+JHtlc2NhcGVIdG1sKGludHJvLmV4YW1wbGUpfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtb2stYnRuXCIgY2xhc3M9XCJwcmltYXJ5LWJ0blwiIHR5cGU9XCJidXR0b25cIj5HT1QgSVQgXHUyMDE0IExFVCdTIFdJUkUhPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIGAsXG4gICAgICBpbnRyby50aGVtZSxcbiAgICApO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1vay1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkZhbGxhY3lBbGVydE1vZGFsKGxldmVsOiBMZXZlbERlZiwgcnVsZUlkOiBHYXRlUnVsZUlkKTogdm9pZCB7XG4gICAgY29uc3QgY3VzdG9tID0gbGV2ZWwuZmFsbGFjeUV4cGxhbmF0aW9ucz8uW3J1bGVJZF07XG4gICAgY29uc3QgZmFsbGJhY2sgPVxuICAgICAgcnVsZUlkID09PSAnZGVueWluZ19hbnRlY2VkZW50J1xuICAgICAgICA/IERFRkFVTFRfRkFMTEFDWV9JTkZPLmRlbnlpbmdfYW50ZWNlZGVudFxuICAgICAgICA6IERFRkFVTFRfRkFMTEFDWV9JTkZPLmFmZmlybWluZ19jb25zZXF1ZW50O1xuICAgIGNvbnN0IGluZm8gPSBjdXN0b20gPz8gZmFsbGJhY2s7XG5cbiAgICB0aGlzLm9wZW5Nb2RhbChcbiAgICAgIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5GT1JNQUwgRkFMTEFDWSBERVRFQ1RFRDwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VzY2FwZUh0bWwoaW5mby50aXRsZSl9PC9oMj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb3JtdWxhXCI+JHtlc2NhcGVIdG1sKGluZm8uZm9ybXVsYSl9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPiR7ZXNjYXBlSHRtbChpbmZvLmJvZHkpfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV4YW1wbGVcIj4ke2VzY2FwZUh0bWwoaW5mby5jb3VudGVyZXhhbXBsZSl9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1maXgtYnRuXCIgY2xhc3M9XCJzZWNvbmRhcnktYnRuXCIgdHlwZT1cImJ1dHRvblwiPlJFTU9WRSBSRUQgV0lSRTwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtY2xvc2UtYnRuXCIgY2xhc3M9XCJwcmltYXJ5LWJ0blwiIHR5cGU9XCJidXR0b25cIj5JTlNQRUNUIFRBQkxFPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIGAsXG4gICAgICAncmVkJyxcbiAgICApO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWZpeC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2Rpc2Nvbm5lY3QnKTtcbiAgICAgIC8vIFJlbW92ZSB3aXJlcyBwbHVnZ2VkIGludG8gdmFsaWRhdG9yIG5vZGVzIHRoYXQgYXJlIGluIGZhbGxhY3kgc3RhdGVcbiAgICAgIGNvbnN0IGJhZFZhbGlkYXRvcklkcyA9IG5ldyBTZXQoXG4gICAgICAgIGxldmVsLm5vZGVzXG4gICAgICAgICAgLmZpbHRlcigobikgPT4gbi5raW5kID09PSAndmFsaWRhdG9yJyAmJiB0aGlzLmV2YWxSZXN1bHQ/Lm5vZGVTdGF0ZXNbbi5pZF0/LnN0YXR1cyA9PT0gJ2ZhbGxhY3knKVxuICAgICAgICAgIC5tYXAoKG4pID0+IG4uaWQpLFxuICAgICAgKTtcbiAgICAgIHRoaXMud2lyZXMgPSB0aGlzLndpcmVzLmZpbHRlcigodykgPT4gIWJhZFZhbGlkYXRvcklkcy5oYXMody50b05vZGVJZCkpO1xuICAgICAgdGhpcy5sYXN0RmFsbGFjeVNpZ25hdHVyZSA9ICcnO1xuICAgICAgdGhpcy5yZWNvbXB1dGVDaXJjdWl0KGZhbHNlKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuTGV2ZWxDb21wbGV0ZU1vZGFsKGxldmVsOiBMZXZlbERlZik6IHZvaWQge1xuICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMubGV2ZWxJbmRleCA+PSBMRVZFTFMubGVuZ3RoIC0gMTtcbiAgICB0aGlzLm9wZW5Nb2RhbChcbiAgICAgIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj4ke2xldmVsLmlzQ29mZmVlQnJlYWsgPyAnQ0hBTExFTkdFIENPTVBMRVRFIScgOiAnUFJPT0YgVkVSSUZJRUQhJ308L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGxldmVsLm5hbWUpfTwvaDI+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9ybXVsYVwiPlNDT1JFOiAke3RoaXMuc2NvcmV9ICB8ICBQUk9PRlMgU09MVkVEOiAke3RoaXMuY29tcGxldGVkTGV2ZWxzLnNpemV9LyR7TEVWRUxTLmxlbmd0aH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtlc2NhcGVIdG1sKGxldmVsLmNvbXBsZXRpb25TdW1tYXJ5KX08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLXN0YXktYnRuXCIgY2xhc3M9XCJzZWNvbmRhcnktYnRuXCIgdHlwZT1cImJ1dHRvblwiPlNUQVkgT04gQk9BUkQ8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLW5leHQtYnRuXCIgY2xhc3M9XCJwcmltYXJ5LWJ0blwiIHR5cGU9XCJidXR0b25cIj4ke2lzTGFzdCA/ICdQTEFZIEFHQUlOIChMVkwgMSknIDogJ05FWFQgUFJPT0YgXHUyMTkyJ308L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgYCxcbiAgICAgICdncmVlbicsXG4gICAgKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1zdGF5LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW5leHQtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmxvYWRMZXZlbChpc0xhc3QgPyAwIDogdGhpcy5sZXZlbEluZGV4ICsgMSwgdHJ1ZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGl0ZW1zSHRtbCA9IEdMT1NTQVJZX0VOVFJJRVMubWFwKFxuICAgICAgKGcpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS1uYW1lXCI+JHtlc2NhcGVIdG1sKGcudGVybSl9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktdGFnICR7Zy50YWdLaW5kfVwiPiR7ZXNjYXBlSHRtbChnLnRhZyl9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvcm11bGFcIiBzdHlsZT1cIm1hcmdpbjo2cHggMDtwYWRkaW5nOjZweCA4cHg7Zm9udC1zaXplOjEzcHg7XCI+JHtlc2NhcGVIdG1sKGcuZm9ybXVsYSl9PC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTMuNXB4O2NvbG9yOiNkOGU4ZjI7bGluZS1oZWlnaHQ6MS40O1wiPiR7ZXNjYXBlSHRtbChnLnBsYWluTWVhbmluZyl9PC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTIuNXB4O2NvbG9yOiM5ZWI3Yzc7bWFyZ2luLXRvcDo0cHg7bGluZS1oZWlnaHQ6MS4zNTtcIj48ZW0+RXhhbXBsZTo8L2VtPiAke2VzY2FwZUh0bWwoZy5leGFtcGxlKX08L2Rpdj5cbiAgICAgIDwvZGl2PmAsXG4gICAgKS5qb2luKCcnKTtcblxuICAgIHRoaXMub3Blbk1vZGFsKFxuICAgICAgYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkstMTIgU1lNQk9MSUMgTE9HSUMgSEFOREJPT0s8L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+TG9naWMgR2xvc3NhcnkgJmFtcDsgUnVsZXM8L2gyPlxuICAgICAgJHtpdGVtc0h0bWx9XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1jbG9zZS1idG5cIiBjbGFzcz1cInByaW1hcnktYnRuXCIgdHlwZT1cImJ1dHRvblwiPkNMT1NFIEdMT1NTQVJZPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIGAsXG4gICAgICAnYW1iZXInLFxuICAgICk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY2xvc2UtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5MZXZlbFNlbGVjdE1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGNhcmRzID0gTEVWRUxTLm1hcCgobHZsKSA9PiB7XG4gICAgICBjb25zdCBkb25lID0gdGhpcy5jb21wbGV0ZWRMZXZlbHMuaGFzKGx2bC5pZCk7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibGV2ZWwtY2FyZC1idG4gJHtkb25lID8gJ2RvbmUnIDogJyd9XCIgZGF0YS1sdmw9XCIke2x2bC5pbmRleH1cIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxldmVsLWNhcmQtbnVtXCI+JHtlc2NhcGVIdG1sKGx2bC5iYWRnZSl9ICR7ZG9uZSA/ICdcdTI3MTMgU09MVkVEJyA6ICcnfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXZlbC1jYXJkLW5hbWVcIj4ke2VzY2FwZUh0bWwobHZsLm5hbWUpfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXZlbC1jYXJkLXN1YlwiPiR7ZXNjYXBlSHRtbChsdmwudGFibGVWYXJzLmpvaW4oJywgJykpfSBUcnV0aCBUYWJsZTwvZGl2PlxuICAgICAgICA8L2J1dHRvbj5gO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5vcGVuTW9kYWwoXG4gICAgICBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+UFJPT0YgQ0lSQ1VJVCBDQU1QQUlHTjwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5TZWxlY3QgYSBMZXZlbDwvaDI+XG4gICAgICA8ZGl2IGNsYXNzPVwibGV2ZWwtZ3JpZFwiPiR7Y2FyZHN9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1jbG9zZS1idG5cIiBjbGFzcz1cInNlY29uZGFyeS1idG5cIiB0eXBlPVwiYnV0dG9uXCI+Q0xPU0U8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgYCxcbiAgICAgICdjeWFuJyxcbiAgICApO1xuXG4gICAgdGhpcy5tb2RhbEJveC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtbHZsXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoYnRuLmRhdGFzZXQubHZsIHx8ICcwJyk7XG4gICAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5sb2FkTGV2ZWwoaWR4LCB0cnVlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZShkdCk7XG4gICAgY29uc3QgbGV2ZWwgPSB0aGlzLmN1cnJlbnRMZXZlbCgpO1xuICAgIGNvbnN0IG5vZGVTdGF0ZXMgPSB0aGlzLmV2YWxSZXN1bHQ/Lm5vZGVTdGF0ZXMgPz8ge307XG4gICAgY29uc3QgYWN0aXZlVHV0ID0gdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyA/IHRoaXMuZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCkgOiBudWxsO1xuXG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoXG4gICAgICBsZXZlbCxcbiAgICAgIHRoaXMuYm94ZXMsXG4gICAgICB0aGlzLndpcmVzLFxuICAgICAgbm9kZVN0YXRlcyxcbiAgICAgIHRoaXMuZHJhZ1dpcmUsXG4gICAgICB0aGlzLnNlbGVjdGVkUG9ydCxcbiAgICAgIHRoaXMuaG92ZXJXaXJlSWQsXG4gICAgICBhY3RpdmVUdXQsXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCh0czogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKHRzIC0gdGhpcy5sYXN0VHMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdFRzID0gdHM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgobmV4dCkgPT4gdGhpcy5sb29wKG5leHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGxldmVsID0gdGhpcy5jdXJyZW50TGV2ZWwoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsSWQ6IGxldmVsLmlkLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHdpcmVDb3VudDogdGhpcy53aXJlcy5sZW5ndGgsXG4gICAgICBjb21wbGV0ZWRMZXZlbHM6IEFycmF5LmZyb20odGhpcy5jb21wbGV0ZWRMZXZlbHMpLFxuICAgICAgdmFsaWRhdG9yU3RhdHVzOiB0aGlzLmV2YWxSZXN1bHQ/LnRydXRoVGFibGUuc3RhdHVzID8/ICdhd2FpdGluZycsXG4gICAgICB0cmFwcGVkQ291bnQ6IHRoaXMuZXZhbFJlc3VsdD8udHJhcHBlZEdhdGVJZHMubGVuZ3RoID8/IDAsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJQb3MueCksIHk6IE1hdGgucm91bmQodGhpcy5wb2ludGVyUG9zLnkpIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZShsZXZlbEluZGV4ID0gMCkge1xuICAgICAgICBzZWxmLnN0YXJ0R2FtZShsZXZlbEluZGV4KTtcbiAgICAgIH0sXG4gICAgICBsb2FkTGV2ZWwobGV2ZWxJbmRleDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYubG9hZExldmVsKGxldmVsSW5kZXgsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBjbGVhcldpcmVzKCkge1xuICAgICAgICBzZWxmLmNsZWFyV2lyZXMoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG4vLyBCb290IG9uY2UgRE9NIGlzIHJlYWR5XG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiBuZXcgVHJ1dGhUYWJsZVJvdXRlckFwcCgpKTtcbn0gZWxzZSB7XG4gIG5ldyBUcnV0aFRhYmxlUm91dGVyQXBwKCk7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxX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
