// src/main.ts
import * as THREE4 from "three";

// src/content.ts
var CONCEPTS = {
  perspective: {
    id: "perspective",
    term: "Perspective",
    tag: "Core Concept \u2022 1 of 5",
    explanation: "Perspective is the angle or point of view you look from. When you only see a 3D object from one fixed seat, you miss the rest of its shape.",
    realWorldExample: "Real-World Link: Two classmates can witness the same moment from different sides of a room and genuinely remember different details."
  },
  projection: {
    id: "projection",
    term: "Projection (3D \u2192 2D)",
    tag: "Core Concept \u2022 2 of 5",
    explanation: "Projection happens when a full 3D object is flattened into a 2D shadow on a wall. Flattening loses depth\u2014so one object can cast completely different shadows!",
    realWorldExample: "Real-World Link: A short video clip or cropped photo is like a 2D shadow\u2014it captures one slice, not the entire 3D story behind the camera."
  },
  echo_chamber: {
    id: "echo_chamber",
    term: "Echo Chamber",
    tag: "Core Concept \u2022 3 of 5",
    explanation: "An echo chamber is like staring at the same cave wall every day: you only hear opinions and see angles that repeat what you already believe.",
    realWorldExample: "Real-World Link: Social media algorithms recommend posts similar to what you clicked before, hiding other viewpoints unless you deliberately step outside."
  },
  sunlight_glare: {
    id: "sunlight_glare",
    term: "Stepping Into Sunlight",
    tag: "Core Concept \u2022 4 of 5",
    explanation: "In Plato's allegory, leaving the dark cave feels blinding at first. Learning a bigger truth can feel uncomfortable until your eyes adjust to the wider light.",
    realWorldExample: "Real-World Link: Discovering you had a misconception in science or history feels jarring at first\u2014but adjusting to better evidence makes everything clearer."
  },
  intellectual_humility: {
    id: "intellectual_humility",
    term: "Intellectual Humility",
    tag: "Core Concept \u2022 5 of 5",
    explanation: 'Intellectual humility means remembering "I might only be seeing one shadow." It gives you the courage to ask questions, check sources, and update your view.',
    realWorldExample: "Real-World Link: Scientists, journalists, and great thinkers actively look for angles that could prove them wrong\u2014because truth gets stronger under scrutiny."
  }
};
var PUZZLE_STEPS = [
  {
    id: "cave_1a_circle",
    stage: "cave",
    stageLabel: "Stage 1 \u2022 The Cave (Tutorial 1/2)",
    title: "The Two-Faced Column",
    objective: "Rotate the 3D cylinder to cast a Circle shadow",
    modelPath: "assets/models/puzzle_cylinder_prism.glb",
    targetEuler: [Math.PI / 2, 0, 0],
    startEuler: [0.35, 0.72, 0.2],
    glintPoints: [
      [0, 0.68, 0],
      [0, -0.68, 0],
      [0.64, 0, 0],
      [-0.64, 0, 0]
    ],
    scale: 1.05,
    matchThreshold: 0.88,
    introConceptId: "perspective",
    tutorialText: "Drag anywhere (or use Arrow Keys / WASD) to rotate the 3D object. Follow the glowing golden glints to match the Circle outline on the cave wall!",
    solveMessage: "Circle Matched! Now watch what happens from another angle..."
  },
  {
    id: "cave_1b_rectangle",
    stage: "cave",
    stageLabel: "Stage 1 \u2022 The Cave (Tutorial 2/2)",
    title: "Same Object, New Shadow",
    objective: "Rotate the exact same cylinder to cast a Rectangle shadow",
    modelPath: "assets/models/puzzle_cylinder_prism.glb",
    targetEuler: [0, 0, 0],
    startEuler: [Math.PI / 2, 0.15, 0.1],
    glintPoints: [
      [0, 0.68, 0],
      [0, -0.68, 0],
      [0.64, 0.52, 0],
      [-0.64, -0.52, 0]
    ],
    scale: 1.05,
    matchThreshold: 0.87,
    introConceptId: "projection",
    tutorialText: "Same 3D cylinder\u2014different angle! Rotate it 90 degrees so its side casts a tall Rectangle shadow.",
    solveMessage: "One 3D truth, two totally different 2D shadows!"
  },
  {
    id: "cave_2_bird",
    stage: "cave",
    stageLabel: "Stage 1 \u2022 The Cave (Puzzle 2 of 3)",
    title: "Bird or Mountain?",
    objective: "Rotate the bronze chimera to reveal the Soaring Bird",
    modelPath: "assets/models/puzzle_bird_mountain.glb",
    targetEuler: [0, 0, 0],
    startEuler: [0.55, 1.45, -0.3],
    glintPoints: [
      [-1.18, 0.36, 0],
      [1.18, 0.36, 0],
      [0, 0.54, 0],
      [0, -0.45, 0]
    ],
    scale: 0.86,
    matchThreshold: 0.82,
    tutorialText: "From the side this looks like a jagged mountain ridge. Rotate it to find the hidden Soaring Bird silhouette!",
    solveMessage: "Clarity! Surface shadows hide what lies in depth."
  },
  {
    id: "cave_3_echo_cube",
    stage: "cave",
    stageLabel: "Stage 1 \u2022 The Cave (Puzzle 3 of 3)",
    title: "Breaking the Echo Chamber",
    objective: "Tilt the hollow frame to reveal the Hexagonal Star",
    modelPath: "assets/models/puzzle_echo_cube.glb",
    targetEuler: [0.615, Math.PI / 4, 0],
    startEuler: [0.05, 0.08, 0],
    glintPoints: [
      [0.62, 0.62, 0.62],
      [-0.62, -0.62, -0.62],
      [0.62, -0.62, 0.62],
      [-0.62, 0.62, -0.62]
    ],
    scale: 0.98,
    matchThreshold: 0.8,
    introConceptId: "echo_chamber",
    solveMessage: "The cave opens! Stepping out into the sunlight...",
    triggersSunlightTransition: true
  },
  {
    id: "sun_4_owl_key",
    stage: "sunlight",
    stageLabel: "Stage 3 \u2022 Sunlit Observatory (1 of 2)",
    title: "The Key of Clarity",
    objective: "Align the sunlit totem to cast the Owl Key silhouette",
    modelPath: "assets/models/puzzle_sun_key.glb",
    targetEuler: [0, 0, 0],
    startEuler: [0.85, -1.25, 0.6],
    glintPoints: [
      [-0.28, 0.88, 0],
      [0.28, 0.88, 0],
      [0.36, -0.45, 0],
      [0, -0.82, 0]
    ],
    scale: 0.92,
    matchThreshold: 0.8,
    solveMessage: "Owl Key aligned! Ready for a Truth Checkpoint.",
    afterCheckpointId: "cp_2_echo_chamber"
  },
  {
    id: "sun_5_scales",
    stage: "sunlight",
    stageLabel: "Stage 3 \u2022 Sunlit Observatory (2 of 2)",
    title: "The Scales of Truth",
    objective: "Balance the astrolabe to cast the Scales of Truth",
    modelPath: "assets/models/puzzle_prism_compass.glb",
    targetEuler: [0, 0, 0],
    startEuler: [-0.7, 1.35, -0.55],
    glintPoints: [
      [-0.78, 0.42, 0],
      [0.78, 0.42, 0],
      [0, 0.84, 0],
      [0, -0.78, 0]
    ],
    scale: 0.88,
    matchThreshold: 0.8,
    introConceptId: "intellectual_humility",
    solveMessage: "Perfect balance! Final Truth Checkpoint ahead.",
    afterCheckpointId: "cp_3_humility"
  }
];
var CHECKPOINTS = {
  cp_1_perspective: {
    id: "cp_1_perspective",
    number: 1,
    total: 3,
    title: "Truth Checkpoint: Beyond the Wall",
    scenario: 'Inside the cave, one prisoner insists the cylinder is "definitely a Circle," while another swears it is "obviously a Rectangle." Who is right\u2014and what is the deeper lesson?',
    conceptId: "sunlight_glare",
    choices: [
      {
        label: "Only the first prisoner is right; shadows never lie.",
        isCorrect: false,
        feedback: "Not quite! Each shadow is real, yet incomplete. Remember how rotating the same cylinder revealed both shapes."
      },
      {
        label: "Both see real shadows, yet both miss the full 3D truth until they change angles.",
        isCorrect: true,
        feedback: "Spot on! Seeing from multiple perspectives transforms a debate over flat shadows into shared understanding of the 3D reality."
      },
      {
        label: "Neither shadow exists; we can never know anything about the object.",
        isCorrect: false,
        feedback: "We CAN learn the truth! By moving around the object and comparing angles, we piece together the real 3D form."
      }
    ]
  },
  cp_2_echo_chamber: {
    id: "cp_2_echo_chamber",
    number: 2,
    total: 3,
    title: "Truth Checkpoint: The Algorithmic Cave",
    scenario: "Your video feed only shows posts agreeing with one heated opinion about a school policy. Everyone in the comments agrees too. How is this like Plato's Cave?",
    choices: [
      {
        label: "The algorithm projects one familiar angle on the wall, creating a modern Echo Chamber.",
        isCorrect: true,
        feedback: "Exactly! Just like chained cave dwellers seeing one wall, a personalized feed hides other viewpoints unless you deliberately look outside it."
      },
      {
        label: "It means everyone in the real world must agree with your feed.",
        isCorrect: false,
        feedback: "Careful! A feed is curated to keep you watching\u2014it reflects your past clicks, not the whole population."
      },
      {
        label: "It proves you should stop reading news or learning online altogether.",
        isCorrect: false,
        feedback: "You don't have to quit learning! Instead, check multiple reliable sources and ask what viewpoints might be missing."
      }
    ]
  },
  cp_3_humility: {
    id: "cp_3_humility",
    number: 3,
    total: 3,
    title: "Final Checkpoint: Intellectual Humility",
    scenario: 'You see a dramatic viral headline that makes you immediately want to repost it. What does a "light-seeker" with intellectual humility do first?',
    choices: [
      {
        label: "Share it right away so friends see it first.",
        isCorrect: false,
        feedback: "Reacting instantly is like mistaking the first flickering shadow for the whole truth."
      },
      {
        label: 'Pause, ask "What angle am I missing?", and verify the full source before sharing.',
        isCorrect: true,
        feedback: "Brilliant! Pausing to rotate the problem and check evidence is how you step out of the cave in everyday life."
      },
      {
        label: "Assume every headline is completely fake without checking.",
        isCorrect: false,
        feedback: "Dismissing everything blindly is just another dark cave. True clarity comes from curious, careful verification."
      }
    ]
  }
};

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
var GameAudio = class {
  audio;
  loaded = false;
  fireSource = null;
  fireGain = null;
  fireBuffer = null;
  currentStage = "cave";
  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: "shadows_beyond_cave_muted",
      defaultSfxMinGapMs: 55
    });
  }
  async preload() {
    if (this.loaded) return;
    await this.audio.load({
      cave_bgm: "assets/audio/cave_bgm.mp3",
      sunlight_bgm: "assets/audio/sunlight_bgm.mp3",
      bell_clarity: "assets/audio/sfx_bell_clarity.wav",
      glare_swell: "assets/audio/sfx_glare_swell.wav",
      rotate_tick: "assets/audio/sfx_rotate_tick.wav",
      ui_click: "assets/audio/sfx_ui_click.wav",
      checkpoint_correct: "assets/audio/sfx_checkpoint_correct.wav",
      checkpoint_hint: "assets/audio/sfx_checkpoint_hint.wav"
    });
    this.loaded = true;
  }
  async unlockAndStart(stage) {
    this.currentStage = stage;
    await this.audio.unlock();
    if (!this.loaded) await this.preload();
    this.audio.playBgm(stage === "cave" ? "cave_bgm" : "sunlight_bgm", {
      loop: true,
      volume: stage === "cave" ? 0.52 : 0.48,
      fadeMs: 900
    });
    if (stage === "cave") {
      await this.startFireAmbience();
    } else {
      this.stopFireAmbience();
    }
  }
  async startFireAmbience() {
    const ctx = this.audio.context;
    const bgmGain = this.audio.bgmGain;
    if (!ctx || !bgmGain) return;
    if (this.fireSource) return;
    try {
      if (!this.fireBuffer) {
        const res = await fetch("assets/audio/sfx_fire_crackle.wav");
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        this.fireBuffer = await ctx.decodeAudioData(arr);
      }
      const src = ctx.createBufferSource();
      src.buffer = this.fireBuffer;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-3, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.45, ctx.currentTime + 1);
      src.connect(gain);
      gain.connect(bgmGain);
      src.start();
      this.fireSource = src;
      this.fireGain = gain;
    } catch {
    }
  }
  stopFireAmbience() {
    if (this.fireGain && this.audio.context) {
      const now = this.audio.context.currentTime;
      this.fireGain.gain.cancelScheduledValues(now);
      this.fireGain.gain.setValueAtTime(this.fireGain.gain.value, now);
      this.fireGain.gain.linearRampToValueAtTime(1e-4, now + 0.8);
    }
    const src = this.fireSource;
    this.fireSource = null;
    this.fireGain = null;
    if (src) {
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
        }
      }, 850);
    }
  }
  transitionToSunlight() {
    this.currentStage = "sunlight";
    this.stopFireAmbience();
    this.audio.playSfx("glare_swell", { volume: 0.85, minGapMs: 500 });
    this.audio.playBgm("sunlight_bgm", {
      loop: true,
      volume: 0.5,
      fadeMs: 2200
    });
  }
  transitionToCave() {
    this.currentStage = "cave";
    this.audio.playBgm("cave_bgm", {
      loop: true,
      volume: 0.52,
      fadeMs: 1200
    });
    void this.startFireAmbience();
  }
  playClarityBell() {
    this.audio.playSfx("bell_clarity", { volume: 0.9, minGapMs: 250 });
  }
  playRotateTick() {
    this.audio.playSfx("rotate_tick", { volume: 0.25, jitter: 0.08, minGapMs: 90 });
  }
  playUiClick() {
    this.audio.playSfx("ui_click", { volume: 0.5, minGapMs: 50 });
  }
  playCheckpointCorrect() {
    this.audio.playSfx("checkpoint_correct", { volume: 0.78, minGapMs: 150 });
  }
  playCheckpointHint() {
    this.audio.playSfx("checkpoint_hint", { volume: 0.55, minGapMs: 150 });
  }
  toggleMute() {
    const muted = this.audio.toggleMute();
    return muted;
  }
  isMuted() {
    return this.audio.isMuted();
  }
  getStage() {
    return this.currentStage;
  }
  dispose() {
    this.stopFireAmbience();
    this.audio.dispose();
  }
};

// src/ui.ts
var GameUI = class {
  constructor(handlers) {
    this.handlers = handlers;
    this.btnStart.addEventListener("click", () => this.handlers.onStart());
    document.getElementById("btn-hint").addEventListener("click", () => this.handlers.onHint());
    document.getElementById("btn-mute").addEventListener("click", () => this.handlers.onToggleMute());
    document.getElementById("btn-journal").addEventListener("click", () => this.handlers.onOpenJournal());
    document.getElementById("btn-journal-close").addEventListener("click", () => this.handlers.onCloseJournal());
    document.getElementById("btn-concept-close").addEventListener("click", () => this.handlers.onCloseConcept());
    this.btnCheckpointContinue.addEventListener("click", () => this.handlers.onContinueCheckpoint());
    document.getElementById("btn-play-again").addEventListener("click", () => this.handlers.onPlayAgain());
    const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
    this.controlsHint.textContent = isCoarse ? "Drag with one finger to rotate the 3D object" : "Drag with mouse or press Arrow Keys / WASD to rotate";
  }
  handlers;
  titleOverlay = document.getElementById("title-overlay");
  btnStart = document.getElementById("btn-start");
  uiRoot = document.getElementById("ui-root");
  hudEyebrow = document.getElementById("hud-eyebrow");
  hudTitle = document.getElementById("hud-title");
  hudSubtitle = document.getElementById("hud-subtitle");
  hudScore = document.getElementById("hud-score");
  muteIcon = document.getElementById("mute-icon");
  tutorialBanner = document.getElementById("tutorial-banner");
  tutStep = document.getElementById("tut-step");
  tutText = document.getElementById("tut-text");
  alignPct = document.getElementById("align-pct");
  alignFill = document.getElementById("align-fill");
  controlsHint = document.getElementById("controls-hint");
  conceptModal = document.getElementById("concept-modal");
  conceptTag = document.getElementById("concept-tag");
  conceptTitle = document.getElementById("concept-title");
  conceptBody = document.getElementById("concept-body");
  conceptExample = document.getElementById("concept-example");
  checkpointModal = document.getElementById("checkpoint-modal");
  checkpointTag = document.getElementById("checkpoint-tag");
  checkpointTitle = document.getElementById("checkpoint-title");
  checkpointBody = document.getElementById("checkpoint-body");
  checkpointChoices = document.getElementById("checkpoint-choices");
  checkpointFeedback = document.getElementById("checkpoint-feedback");
  btnCheckpointContinue = document.getElementById("btn-checkpoint-continue");
  journalModal = document.getElementById("journal-modal");
  journalList = document.getElementById("journal-list");
  victoryModal = document.getElementById("victory-modal");
  victoryScore = document.getElementById("victory-score");
  victoryConcepts = document.getElementById("victory-concepts");
  glareOverlay = document.getElementById("glare-overlay");
  glareCaption = document.getElementById("glare-caption");
  clarityToast = document.getElementById("clarity-toast");
  toastTimeout = null;
  choiceButtons = [];
  setStartReady() {
    this.btnStart.disabled = false;
    this.btnStart.dataset.gate = "ready";
    this.btnStart.textContent = "Enter the Cave";
  }
  showTitle() {
    this.titleOverlay.classList.remove("hidden");
    this.uiRoot.classList.add("hidden");
    this.victoryModal.classList.add("hidden");
    this.conceptModal.classList.add("hidden");
    this.checkpointModal.classList.add("hidden");
    this.journalModal.classList.add("hidden");
  }
  showGameplay() {
    this.titleOverlay.classList.add("hidden");
    this.victoryModal.classList.add("hidden");
    this.uiRoot.classList.remove("hidden");
  }
  setThemeMode(isSunlight) {
    document.body.classList.toggle("sunlight-mode", isSunlight);
  }
  updatePuzzleHud(step) {
    this.hudEyebrow.textContent = step.stageLabel;
    this.hudTitle.textContent = step.title;
    this.hudSubtitle.textContent = step.objective;
    if (step.tutorialText) {
      this.tutStep.textContent = step.id.startsWith("cave_1") ? "Interactive Tutorial" : "Perspective Clue";
      this.tutText.textContent = step.tutorialText;
      this.tutorialBanner.classList.remove("hidden");
    } else {
      this.tutorialBanner.classList.add("hidden");
    }
  }
  updateScore(score) {
    this.hudScore.textContent = String(score);
  }
  updateMuteIcon(muted) {
    this.muteIcon.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
  }
  updateAlignment(alignment, threshold) {
    const pct = Math.min(100, Math.round(alignment / Math.max(0.01, threshold) * 100));
    this.alignPct.textContent = `${pct}%`;
    this.alignFill.style.width = `${pct}%`;
  }
  showConcept(concept) {
    this.hideClarityToast();
    this.uiRoot.classList.add("hidden");
    this.conceptTag.textContent = concept.tag;
    this.conceptTitle.textContent = concept.term;
    this.conceptBody.textContent = concept.explanation;
    this.conceptExample.textContent = concept.realWorldExample;
    this.conceptModal.classList.remove("hidden");
  }
  hideConcept() {
    this.conceptModal.classList.add("hidden");
    this.uiRoot.classList.remove("hidden");
  }
  showCheckpoint(cp) {
    this.hideClarityToast();
    this.uiRoot.classList.add("hidden");
    this.checkpointTag.textContent = `Truth Checkpoint ${cp.number} of ${cp.total}`;
    this.checkpointTitle.textContent = cp.title;
    this.checkpointBody.textContent = cp.scenario;
    this.checkpointFeedback.classList.add("hidden");
    this.btnCheckpointContinue.classList.add("hidden");
    this.checkpointChoices.innerHTML = "";
    this.choiceButtons = [];
    cp.choices.forEach((choice, idx) => {
      const btn = document.createElement("button");
      btn.className = "choice-btn";
      btn.textContent = choice.label;
      btn.addEventListener("click", () => this.handlers.onSelectCheckpointChoice(idx));
      this.checkpointChoices.appendChild(btn);
      this.choiceButtons.push(btn);
    });
    this.checkpointModal.classList.remove("hidden");
  }
  showCheckpointFeedback(index, isCorrect, feedback) {
    const btn = this.choiceButtons[index];
    if (btn) {
      btn.classList.add(isCorrect ? "correct" : "hinted");
    }
    this.checkpointFeedback.textContent = feedback;
    this.checkpointFeedback.classList.remove("hidden");
    if (isCorrect) {
      this.choiceButtons.forEach((b) => {
        b.disabled = true;
      });
      this.btnCheckpointContinue.classList.remove("hidden");
    }
  }
  hideCheckpoint() {
    this.checkpointModal.classList.add("hidden");
    this.uiRoot.classList.remove("hidden");
  }
  showJournal(unlockedIds) {
    this.hideClarityToast();
    this.uiRoot.classList.add("hidden");
    this.journalList.innerHTML = "";
    if (unlockedIds.length === 0) {
      const empty = document.createElement("p");
      empty.className = "modal-body";
      empty.textContent = "Begin your journey to discover philosophical concepts!";
      this.journalList.appendChild(empty);
    } else {
      for (const id of unlockedIds) {
        const c = CONCEPTS[id];
        if (!c) continue;
        const item = document.createElement("div");
        item.className = "journal-item";
        const h4 = document.createElement("h4");
        h4.textContent = c.term;
        const p = document.createElement("p");
        p.textContent = `${c.explanation} ${c.realWorldExample}`;
        item.appendChild(h4);
        item.appendChild(p);
        this.journalList.appendChild(item);
      }
    }
    this.journalModal.classList.remove("hidden");
  }
  hideJournal() {
    this.journalModal.classList.add("hidden");
    this.uiRoot.classList.remove("hidden");
  }
  showClarityToast(message) {
    this.clarityToast.textContent = message;
    this.clarityToast.classList.add("visible");
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.clarityToast.classList.remove("visible");
    }, 1800);
  }
  hideClarityToast() {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    this.clarityToast.classList.remove("visible");
  }
  setGlareState(opacity, showCaption) {
    this.glareOverlay.style.opacity = String(Math.max(0, Math.min(1, opacity)));
    this.glareCaption.style.opacity = showCaption ? "1" : "0";
  }
  showVictory(score, unlockedCount, totalConcepts) {
    this.hideClarityToast();
    this.uiRoot.classList.add("hidden");
    this.victoryScore.textContent = String(score);
    this.victoryConcepts.textContent = `${unlockedCount} / ${totalConcepts}`;
    this.victoryModal.classList.remove("hidden");
  }
};

// src/world.ts
import * as THREE3 from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// src/silhouette.ts
import * as THREE from "three";
var MASK_SIZE = 64;
var DECAL_SIZE = 512;
function extractTriangles(root) {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3();
  const out = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry;
    const pos = geom.getAttribute("position");
    if (!pos) return;
    const localMat = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
    const index = geom.getIndex();
    if (index) {
      for (let i = 0; i < index.count; i += 3) {
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, index.getX(i + k)).applyMatrix4(localMat);
          out.push(v.x, v.y, v.z);
        }
      }
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, i + k).applyMatrix4(localMat);
          out.push(v.x, v.y, v.z);
        }
      }
    }
  });
  return {
    triangles: new Float32Array(out),
    triCount: Math.floor(out.length / 9)
  };
}
var SilhouetteMatcher = class {
  maskCanvas;
  maskCtx;
  decalCanvas;
  decalCtx;
  decalTexture;
  targetMask = new Uint8Array(MASK_SIZE * MASK_SIZE);
  targetPixels = 0;
  tmpMat = new THREE.Matrix4();
  tmpScale = new THREE.Vector3();
  tmpV = new THREE.Vector3();
  constructor() {
    this.maskCanvas = document.createElement("canvas");
    this.maskCanvas.width = MASK_SIZE;
    this.maskCanvas.height = MASK_SIZE;
    this.maskCtx = this.maskCanvas.getContext("2d", { willReadFrequently: true });
    this.decalCanvas = document.createElement("canvas");
    this.decalCanvas.width = DECAL_SIZE;
    this.decalCanvas.height = DECAL_SIZE;
    this.decalCtx = this.decalCanvas.getContext("2d");
    this.decalTexture = new THREE.CanvasTexture(this.decalCanvas);
    this.decalTexture.colorSpace = THREE.SRGBColorSpace;
  }
  renderProjectedMask(meshData, quat, scale, params, ctx, size, fillStyle) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = fillStyle;
    this.tmpScale.set(scale, scale, scale);
    this.tmpMat.compose(params.objectPos, quat, this.tmpScale);
    const lx = params.lightPos.x;
    const ly = params.lightPos.y;
    const lz = params.lightPos.z;
    const wz = params.wallZ;
    const wcy = params.wallCenterY;
    const hw = params.wallHalfWidth;
    const hh = params.wallHalfHeight;
    const tris = meshData.triangles;
    const count = meshData.triCount;
    const e = this.tmpMat.elements;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const base = i * 9;
      let sx0 = 0, sy0 = 0, sx1 = 0, sy1 = 0, sx2 = 0, sy2 = 0;
      let valid = true;
      for (let k = 0; k < 3; k++) {
        const vx = tris[base + k * 3];
        const vy = tris[base + k * 3 + 1];
        const vz = tris[base + k * 3 + 2];
        const wx = e[0] * vx + e[4] * vy + e[8] * vz + e[12];
        const wy = e[1] * vx + e[5] * vy + e[9] * vz + e[13];
        const wzp = e[2] * vx + e[6] * vy + e[10] * vz + e[14];
        const dz = wzp - lz;
        if (Math.abs(dz) < 0.05) {
          valid = false;
          break;
        }
        const t = (wz - lz) / dz;
        const px = lx + (wx - lx) * t;
        const py = ly + (wy - ly) * t;
        const u = px / hw * 0.5 + 0.5;
        const v = 0.5 - (py - wcy) / hh * 0.5;
        const cx = u * size;
        const cy = v * size;
        if (k === 0) {
          sx0 = cx;
          sy0 = cy;
        } else if (k === 1) {
          sx1 = cx;
          sy1 = cy;
        } else {
          sx2 = cx;
          sy2 = cy;
        }
      }
      if (!valid) continue;
      const cross = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
      if (Math.abs(cross) < 0.01) continue;
      ctx.moveTo(sx0, sy0);
      if (cross > 0) {
        ctx.lineTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
      } else {
        ctx.lineTo(sx2, sy2);
        ctx.lineTo(sx1, sy1);
      }
      ctx.closePath();
    }
    ctx.fill();
  }
  /**
   * Computes and stores the target mask and renders the stylized glowing target outline onto `decalTexture`.
   */
  setTarget(meshData, targetQuat, scale, params, isSunlight) {
    this.renderProjectedMask(meshData, targetQuat, scale, params, this.maskCtx, MASK_SIZE, "#ffffff");
    const img = this.maskCtx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
    let count = 0;
    for (let i = 0; i < MASK_SIZE * MASK_SIZE; i++) {
      const filled = img[i * 4 + 3] > 100 ? 1 : 0;
      this.targetMask[i] = filled;
      count += filled;
    }
    this.targetPixels = Math.max(1, count);
    this.renderTargetDecal(meshData, targetQuat, scale, params, isSunlight, 0);
  }
  renderTargetDecal(meshData, targetQuat, scale, params, isSunlight, alignment) {
    const ctx = this.decalCtx;
    ctx.clearRect(0, 0, DECAL_SIZE, DECAL_SIZE);
    const off = document.createElement("canvas");
    off.width = DECAL_SIZE;
    off.height = DECAL_SIZE;
    const octx = off.getContext("2d");
    this.renderProjectedMask(meshData, targetQuat, scale, params, octx, DECAL_SIZE, "#ffffff");
    ctx.save();
    ctx.globalAlpha = isSunlight ? 0.14 : 0.12;
    ctx.drawImage(off, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = alignment >= 0.85 ? "#6ee7b7" : isSunlight ? "#2563eb" : "#f59e0b";
    ctx.fillRect(0, 0, DECAL_SIZE, DECAL_SIZE);
    ctx.restore();
    const outlineCanvas = document.createElement("canvas");
    outlineCanvas.width = DECAL_SIZE;
    outlineCanvas.height = DECAL_SIZE;
    const lctx = outlineCanvas.getContext("2d");
    const r = 5;
    for (let a = 0; a < 8; a++) {
      const ang = a / 8 * Math.PI * 2;
      lctx.drawImage(off, Math.cos(ang) * r, Math.sin(ang) * r);
    }
    lctx.globalCompositeOperation = "destination-out";
    lctx.drawImage(off, 0, 0);
    lctx.globalCompositeOperation = "source-in";
    const strokeColor = alignment >= 0.85 ? isSunlight ? "#059669" : "#86efac" : isSunlight ? "#1d4ed8" : "#ffcf70";
    lctx.fillStyle = strokeColor;
    lctx.fillRect(0, 0, DECAL_SIZE, DECAL_SIZE);
    ctx.save();
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = isSunlight ? 8 : 14;
    ctx.drawImage(outlineCanvas, 0, 0);
    ctx.shadowBlur = 0;
    ctx.drawImage(outlineCanvas, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = isSunlight ? "rgba(29, 78, 216, 0.45)" : "rgba(255, 207, 112, 0.35)";
    ctx.lineWidth = 3;
    const m = 28;
    const len = 32;
    const corners = [
      [m, m, 1, 1],
      [DECAL_SIZE - m, m, -1, 1],
      [m, DECAL_SIZE - m, 1, -1],
      [DECAL_SIZE - m, DECAL_SIZE - m, -1, -1]
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * len);
      ctx.stroke();
    }
    ctx.restore();
    this.decalTexture.needsUpdate = true;
  }
  /**
   * Computes current 2D silhouette match score in [0..1] using Intersection over Union (IoU).
   */
  computeAlignment(meshData, currentQuat, scale, params) {
    this.renderProjectedMask(meshData, currentQuat, scale, params, this.maskCtx, MASK_SIZE, "#ffffff");
    const img = this.maskCtx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
    let intersection = 0;
    let union = 0;
    const total = MASK_SIZE * MASK_SIZE;
    for (let i = 0; i < total; i++) {
      const cur = img[i * 4 + 3] > 100 ? 1 : 0;
      const tgt = this.targetMask[i];
      if (cur | tgt) {
        union++;
        if (cur & tgt) intersection++;
      }
    }
    if (union === 0 || this.targetPixels === 0) return 0;
    return intersection / union;
  }
  dispose() {
    this.decalTexture.dispose();
  }
};

// src/shaderWarmup.ts
import * as THREE2 from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  deferredObjects = [],
  textures = []
}) {
  const savedState = [];
  const liveVisibleLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE2.Light) liveVisibleLights.add(obj);
  });
  const stagingGroup = new THREE2.Group();
  stagingGroup.name = "_ShaderWarmupStaging";
  for (const obj of deferredObjects) {
    if (!obj.parent) stagingGroup.add(obj);
  }
  if (stagingGroup.children.length > 0) scene.add(stagingGroup);
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE2.Light) {
        if (obj.visible && !liveVisibleLights.has(obj)) {
          savedState.push({
            obj,
            visible: obj.visible,
            frustumCulled: obj.frustumCulled
          });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE2.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        savedState.push({
          obj,
          visible: obj.visible,
          frustumCulled: obj.frustumCulled
        });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    for (const tex of textures) renderer.initTexture(tex);
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    for (const entry of savedState) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
    if (stagingGroup.parent) {
      for (const child of [...stagingGroup.children]) stagingGroup.remove(child);
      scene.remove(stagingGroup);
    }
  }
}

// src/world.ts
var OBJECT_POS = new THREE3.Vector3(0, 1.85, 0.35);
var LIGHT_POS = new THREE3.Vector3(0, 1.72, 3.65);
var WALL_Z = -3.15;
var WALL_CENTER_Y = 2.05;
var WALL_HALF_W = 2.55;
var WALL_HALF_H = 2.55;
var CaveWorld = class {
  renderer;
  scene;
  camera;
  matcher;
  // Constant light rig (never toggled visible during gameplay to prevent shader recompiles)
  hemiLight;
  shadowSpot;
  firePoint;
  rimLight;
  // Environment meshes
  caveGroup;
  sunlightGroup;
  shadowWallMat;
  caveRockTex;
  sunlitMarbleTex;
  decalMesh;
  // Sculpture stage
  sculpturePivot;
  glintGroup;
  glintMeshes = [];
  glintMat;
  // Fire & ember particles (InstancedMesh)
  emberMesh;
  emberData = [];
  flameCore;
  flameCoreMat;
  // Model cache
  models = /* @__PURE__ */ new Map();
  activeModelEntry = null;
  activeScale = 1;
  targetQuat = new THREE3.Quaternion();
  currentQuat = new THREE3.Quaternion();
  desiredQuat = new THREE3.Quaternion();
  lastDecalHighlight = false;
  // Environment blend state: 0 = Cave chiaroscuro, 1 = Vibrant Sunlight
  sunlightBlend = 0;
  targetSunlightBlend = 0;
  time = 0;
  hintBoostTimer = 0;
  solveCelebrateTimer = 0;
  caveBg = new THREE3.Color(1445128);
  sunBg = new THREE3.Color(8176885);
  caveFogColor = new THREE3.Color(1707785);
  sunFogColor = new THREE3.Color(13100799);
  tmpColor = new THREE3.Color();
  tmpMat4 = new THREE3.Matrix4();
  tmpPos = new THREE3.Vector3();
  tmpScale = new THREE3.Vector3();
  tmpQuat = new THREE3.Quaternion();
  projectionParams = {
    lightPos: LIGHT_POS,
    objectPos: OBJECT_POS,
    wallZ: WALL_Z,
    wallCenterY: WALL_CENTER_Y,
    wallHalfWidth: WALL_HALF_W,
    wallHalfHeight: WALL_HALF_H
  };
  constructor(canvas2) {
    this.renderer = new THREE3.WebGLRenderer({ canvas: canvas2, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE3.SRGBColorSpace;
    this.renderer.toneMapping = THREE3.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE3.PCFShadowMap;
    this.scene = new THREE3.Scene();
    this.scene.background = this.caveBg.clone();
    this.scene.fog = new THREE3.FogExp2(this.caveFogColor.getHex(), 0.045);
    this.camera = new THREE3.PerspectiveCamera(48, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);
    this.camera.position.set(0, 2.25, 4.95);
    this.camera.lookAt(0, 1.92, -1.6);
    this.matcher = new SilhouetteMatcher();
    this.hemiLight = new THREE3.HemisphereLight(16763788, 3875862, 1.05);
    this.scene.add(this.hemiLight);
    this.shadowSpot = new THREE3.SpotLight(16753736, 82, 24, Math.PI * 0.28, 0.35, 1.4);
    this.shadowSpot.position.copy(LIGHT_POS);
    this.shadowSpot.target.position.set(0, WALL_CENTER_Y, WALL_Z);
    this.shadowSpot.castShadow = true;
    this.shadowSpot.shadow.mapSize.set(1024, 1024);
    this.shadowSpot.shadow.camera.near = 1;
    this.shadowSpot.shadow.camera.far = 14;
    this.shadowSpot.shadow.bias = -5e-4;
    this.scene.add(this.shadowSpot);
    this.scene.add(this.shadowSpot.target);
    this.firePoint = new THREE3.PointLight(16743209, 14, 10, 1.6);
    this.firePoint.position.set(0, 1.32, 3.15);
    this.scene.add(this.firePoint);
    this.rimLight = new THREE3.DirectionalLight(16770739, 1.2);
    this.rimLight.position.set(4.5, 6.5, 4);
    this.scene.add(this.rimLight);
    this.shadowWallMat = new THREE3.MeshStandardMaterial({
      color: 14270368,
      roughness: 0.88,
      metalness: 0.04
    });
    const shadowWall = new THREE3.Mesh(new THREE3.PlaneGeometry(11, 7.2), this.shadowWallMat);
    shadowWall.position.set(0, 2.3, WALL_Z);
    shadowWall.receiveShadow = true;
    this.scene.add(shadowWall);
    const decalMat = new THREE3.MeshBasicMaterial({
      map: this.matcher.decalTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.94
    });
    this.decalMesh = new THREE3.Mesh(
      new THREE3.PlaneGeometry(WALL_HALF_W * 2, WALL_HALF_H * 2),
      decalMat
    );
    this.decalMesh.position.set(0, WALL_CENTER_Y, WALL_Z + 0.025);
    this.scene.add(this.decalMesh);
    this.caveGroup = new THREE3.Group();
    this.scene.add(this.caveGroup);
    this.sunlightGroup = new THREE3.Group();
    this.sunlightGroup.visible = false;
    this.scene.add(this.sunlightGroup);
    this.sculpturePivot = new THREE3.Group();
    this.sculpturePivot.position.copy(OBJECT_POS);
    this.scene.add(this.sculpturePivot);
    this.glintGroup = new THREE3.Group();
    this.sculpturePivot.add(this.glintGroup);
    this.glintMat = new THREE3.MeshStandardMaterial({
      color: 16774084,
      emissive: 16758531,
      emissiveIntensity: 2,
      roughness: 0.2,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92
    });
    const glintGeo = new THREE3.OctahedronGeometry(0.065, 0);
    for (let i = 0; i < 4; i++) {
      const m = new THREE3.Mesh(glintGeo, this.glintMat);
      m.castShadow = false;
      this.glintGroup.add(m);
      this.glintMeshes.push(m);
    }
    this.flameCoreMat = new THREE3.MeshBasicMaterial({
      color: 16757575,
      transparent: true,
      opacity: 0.85
    });
    this.flameCore = new THREE3.Mesh(new THREE3.ConeGeometry(0.24, 0.56, 8), this.flameCoreMat);
    this.flameCore.position.set(0, 1.05, 3.1);
    this.caveGroup.add(this.flameCore);
    const emberGeo = new THREE3.OctahedronGeometry(0.032, 0);
    const emberMat = new THREE3.MeshBasicMaterial({ color: 16758605 });
    this.emberMesh = new THREE3.InstancedMesh(emberGeo, emberMat, 28);
    for (let i = 0; i < 28; i++) {
      this.emberData.push({
        x: (Math.random() - 0.5) * 0.75,
        y: 0.95 + Math.random() * 2.2,
        z: 3.1 + (Math.random() - 0.5) * 0.55,
        vy: 0.35 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        scale: 0.5 + Math.random() * 0.9
      });
    }
    this.caveGroup.add(this.emberMesh);
    this.handleResize();
  }
  async loadAssets(modelPaths) {
    const texLoader = new THREE3.TextureLoader();
    const loadTex = (url, repeatX, repeatY) => new Promise((resolve, reject) => {
      texLoader.load(
        url,
        (t) => {
          t.colorSpace = THREE3.SRGBColorSpace;
          t.wrapS = THREE3.RepeatWrapping;
          t.wrapT = THREE3.RepeatWrapping;
          t.repeat.set(repeatX, repeatY);
          resolve(t);
        },
        void 0,
        reject
      );
    });
    const [caveTex, marbleTex] = await Promise.all([
      loadTex("assets/textures/cave_rock.png", 2.4, 1.6),
      loadTex("assets/textures/sunlit_marble.png", 2.4, 1.6)
    ]);
    this.caveRockTex = caveTex;
    this.sunlitMarbleTex = marbleTex;
    this.shadowWallMat.map = this.caveRockTex;
    this.shadowWallMat.needsUpdate = true;
    this.buildEnvironments();
    const gltfLoader = new GLTFLoader();
    const loadGlb = (url) => new Promise((resolve, reject) => {
      gltfLoader.load(url, (gltf) => resolve(gltf.scene), void 0, reject);
    });
    const uniquePaths = Array.from(/* @__PURE__ */ new Set(["assets/models/cave_pedestal.glb", ...modelPaths]));
    const loaded = await Promise.all(uniquePaths.map((p) => loadGlb(p).then((scene) => ({ p, scene }))));
    const deferredForWarmup = [];
    for (const { p, scene } of loaded) {
      scene.traverse((obj) => {
        if (obj instanceof THREE3.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      if (p === "assets/models/cave_pedestal.glb") {
        scene.position.set(0, 0, 3.1);
        scene.scale.setScalar(0.88);
        this.caveGroup.add(scene);
      } else {
        const meshData = extractTriangles(scene);
        this.models.set(p, { scene, meshData });
        deferredForWarmup.push(scene);
      }
    }
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      deferredObjects: deferredForWarmup,
      textures: [this.caveRockTex, this.sunlitMarbleTex, this.matcher.decalTexture]
    });
  }
  buildEnvironments() {
    const caveMat = new THREE3.MeshStandardMaterial({
      map: this.caveRockTex,
      color: 9401179,
      roughness: 0.92,
      metalness: 0.04
    });
    const floor = new THREE3.Mesh(new THREE3.PlaneGeometry(18, 16), caveMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1.2);
    floor.receiveShadow = true;
    this.caveGroup.add(floor);
    const leftWall = new THREE3.Mesh(new THREE3.BoxGeometry(1.8, 7.5, 14), caveMat);
    leftWall.position.set(-5.6, 3.2, 1.5);
    leftWall.rotation.y = 0.14;
    this.caveGroup.add(leftWall);
    const rightWall = new THREE3.Mesh(new THREE3.BoxGeometry(1.8, 7.5, 14), caveMat);
    rightWall.position.set(5.6, 3.2, 1.5);
    rightWall.rotation.y = -0.14;
    this.caveGroup.add(rightWall);
    const ceiling = new THREE3.Mesh(new THREE3.BoxGeometry(13.5, 1.4, 14), caveMat);
    ceiling.position.set(0, 6.2, 1.5);
    this.caveGroup.add(ceiling);
    const coalMat = new THREE3.MeshStandardMaterial({
      color: 3871238,
      emissive: 16734751,
      emissiveIntensity: 1.9,
      roughness: 0.8
    });
    const coals = new THREE3.Mesh(new THREE3.CylinderGeometry(0.42, 0.35, 0.12, 10), coalMat);
    coals.position.set(0, 0.92, 3.1);
    this.caveGroup.add(coals);
    const marbleMat = new THREE3.MeshStandardMaterial({
      map: this.sunlitMarbleTex,
      color: 16775403,
      roughness: 0.55,
      metalness: 0.06
    });
    const goldMat = new THREE3.MeshStandardMaterial({
      color: 16041038,
      roughness: 0.28,
      metalness: 0.72
    });
    const grassMat = new THREE3.MeshStandardMaterial({
      color: 5147717,
      roughness: 0.9,
      metalness: 0
    });
    const terrace = new THREE3.Mesh(new THREE3.CylinderGeometry(7.2, 7.8, 0.4, 24), marbleMat);
    terrace.position.set(0, -0.2, 1.2);
    terrace.receiveShadow = true;
    this.sunlightGroup.add(terrace);
    for (const sx of [-4.4, 4.4]) {
      const col = new THREE3.Mesh(new THREE3.CylinderGeometry(0.34, 0.4, 5.4, 16), marbleMat);
      col.position.set(sx, 2.7, -2.5);
      col.castShadow = true;
      col.receiveShadow = true;
      this.sunlightGroup.add(col);
      const cap = new THREE3.Mesh(new THREE3.BoxGeometry(1.05, 0.28, 1.05), goldMat);
      cap.position.set(sx, 5.45, -2.5);
      this.sunlightGroup.add(cap);
    }
    const lintel = new THREE3.Mesh(new THREE3.BoxGeometry(10.6, 0.42, 0.8), marbleMat);
    lintel.position.set(0, 5.72, -2.6);
    this.sunlightGroup.add(lintel);
    for (const [hx, hz, hr] of [[-12, -16, 8], [13, -18, 9], [0, -24, 14]]) {
      const hill = new THREE3.Mesh(new THREE3.SphereGeometry(hr, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), grassMat);
      hill.position.set(hx, -2.2, hz);
      hill.scale.set(1.4, 0.65, 1);
      this.sunlightGroup.add(hill);
    }
  }
  loadPuzzle(step) {
    if (this.activeModelEntry) {
      this.sculpturePivot.remove(this.activeModelEntry.scene);
    }
    const entry = this.models.get(step.modelPath);
    if (!entry) return;
    this.activeModelEntry = entry;
    this.activeScale = step.scale * 0.64;
    entry.scene.scale.setScalar(this.activeScale);
    this.sculpturePivot.add(entry.scene);
    const startEuler = new THREE3.Euler(step.startEuler[0], step.startEuler[1], step.startEuler[2], "XYZ");
    const targetEuler = new THREE3.Euler(step.targetEuler[0], step.targetEuler[1], step.targetEuler[2], "XYZ");
    this.currentQuat.setFromEuler(startEuler);
    this.desiredQuat.copy(this.currentQuat);
    this.targetQuat.setFromEuler(targetEuler);
    this.sculpturePivot.quaternion.copy(this.currentQuat);
    for (let i = 0; i < this.glintMeshes.length; i++) {
      const pt = step.glintPoints[i];
      if (pt) {
        this.glintMeshes[i].visible = true;
        this.glintMeshes[i].position.set(
          pt[0] * this.activeScale,
          pt[1] * this.activeScale,
          pt[2] * this.activeScale
        );
      } else {
        this.glintMeshes[i].visible = false;
      }
    }
    const isSunlight = step.stage === "sunlight";
    this.lastDecalHighlight = false;
    this.matcher.setTarget(
      entry.meshData,
      this.targetQuat,
      this.activeScale,
      this.projectionParams,
      isSunlight
    );
  }
  applyRotationDelta(deltaYaw, deltaPitch, deltaRoll = 0) {
    const qYaw = new THREE3.Quaternion().setFromAxisAngle(new THREE3.Vector3(0, 1, 0), deltaYaw);
    const qPitch = new THREE3.Quaternion().setFromAxisAngle(new THREE3.Vector3(1, 0, 0), deltaPitch);
    const qRoll = new THREE3.Quaternion().setFromAxisAngle(new THREE3.Vector3(0, 0, 1), deltaRoll);
    this.desiredQuat.premultiply(qYaw).premultiply(qPitch);
    if (deltaRoll !== 0) this.desiredQuat.premultiply(qRoll);
    this.desiredQuat.normalize();
  }
  triggerHintNudge() {
    this.desiredQuat.slerp(this.targetQuat, 0.38);
    this.hintBoostTimer = 2;
  }
  snapToPerfectTarget() {
    this.desiredQuat.copy(this.targetQuat);
    this.currentQuat.copy(this.targetQuat);
    this.sculpturePivot.quaternion.copy(this.targetQuat);
    this.solveCelebrateTimer = 1.4;
  }
  setStageEnvironment(stage, instant = false) {
    const target = stage === "sunlight" ? 1 : 0;
    this.targetSunlightBlend = target;
    if (instant) {
      this.sunlightBlend = target;
      this.applyEnvironmentBlend();
    }
  }
  getEuler() {
    return new THREE3.Euler().setFromQuaternion(this.currentQuat, "XYZ");
  }
  computeCurrentAlignment() {
    if (!this.activeModelEntry) return 0;
    const align = this.matcher.computeAlignment(
      this.activeModelEntry.meshData,
      this.currentQuat,
      this.activeScale,
      this.projectionParams
    );
    const highlighted = align >= 0.85;
    if (highlighted !== this.lastDecalHighlight) {
      this.lastDecalHighlight = highlighted;
      this.matcher.renderTargetDecal(
        this.activeModelEntry.meshData,
        this.targetQuat,
        this.activeScale,
        this.projectionParams,
        this.sunlightBlend > 0.5,
        align
      );
    }
    return align;
  }
  applyEnvironmentBlend() {
    const b = this.sunlightBlend;
    const isSun = b > 0.5;
    this.caveGroup.visible = !isSun;
    this.sunlightGroup.visible = isSun;
    const targetMap = isSun ? this.sunlitMarbleTex : this.caveRockTex;
    if (this.shadowWallMat.map !== targetMap) {
      this.shadowWallMat.map = targetMap;
      this.shadowWallMat.color.setHex(isSun ? 16775920 : 14270368);
      this.shadowWallMat.roughness = isSun ? 0.55 : 0.88;
      this.shadowWallMat.needsUpdate = true;
    }
    this.tmpColor.copy(this.caveBg).lerp(this.sunBg, b);
    this.scene.background.copy(this.tmpColor);
    if (this.scene.fog instanceof THREE3.FogExp2) {
      this.scene.fog.color.copy(this.caveFogColor).lerp(this.sunFogColor, b);
      this.scene.fog.density = THREE3.MathUtils.lerp(0.045, 0.012, b);
    }
    this.hemiLight.color.setHex(16763788).lerp(new THREE3.Color(14414079), b);
    this.hemiLight.groundColor.setHex(3875862).lerp(new THREE3.Color(9873512), b);
    this.hemiLight.intensity = THREE3.MathUtils.lerp(1.05, 1.85, b);
    this.shadowSpot.color.setHex(16753736).lerp(new THREE3.Color(16774614), b);
    this.rimLight.intensity = THREE3.MathUtils.lerp(1.15, 2.4, b);
    this.renderer.toneMappingExposure = THREE3.MathUtils.lerp(1.15, 1.24, b);
  }
  update(dt, alignment, titleIdle) {
    this.time += dt;
    if (this.hintBoostTimer > 0) this.hintBoostTimer = Math.max(0, this.hintBoostTimer - dt);
    if (this.solveCelebrateTimer > 0) this.solveCelebrateTimer = Math.max(0, this.solveCelebrateTimer - dt);
    if (Math.abs(this.sunlightBlend - this.targetSunlightBlend) > 1e-3) {
      this.sunlightBlend = THREE3.MathUtils.lerp(this.sunlightBlend, this.targetSunlightBlend, Math.min(1, dt * 3.5));
      this.applyEnvironmentBlend();
    }
    if (titleIdle) {
      this.applyRotationDelta(dt * 0.35, dt * 0.14, 0);
    }
    this.currentQuat.slerp(this.desiredQuat, Math.min(1, dt * 11));
    this.sculpturePivot.quaternion.copy(this.currentQuat);
    this.sculpturePivot.position.y = OBJECT_POS.y + Math.sin(this.time * 1.8) * 0.03;
    const flicker = Math.sin(this.time * 9.3) * 0.06 + Math.sin(this.time * 17.1) * 0.035 + Math.cos(this.time * 5.2) * 0.04;
    const caveWeight = 1 - this.sunlightBlend;
    this.shadowSpot.intensity = THREE3.MathUtils.lerp(82 * (1 + flicker), 115, this.sunlightBlend);
    this.firePoint.intensity = caveWeight * 14 * (1 + flicker * 1.8);
    if (this.caveGroup.visible) {
      this.flameCore.scale.set(1 + flicker * 0.8, 1 + flicker * 1.4, 1 + flicker * 0.8);
      this.flameCoreMat.opacity = 0.78 + flicker * 0.5;
      for (let i = 0; i < this.emberData.length; i++) {
        const e = this.emberData[i];
        e.y += e.vy * dt;
        if (e.y > 3.2) {
          e.y = 0.95;
          e.x = (Math.random() - 0.5) * 0.65;
          e.z = 3.1 + (Math.random() - 0.5) * 0.45;
        }
        const sway = Math.sin(this.time * 2.4 + e.phase) * 0.09;
        const lifeScale = e.scale * Math.max(0.15, 1 - (e.y - 0.95) / 2.3);
        this.tmpPos.set(e.x + sway, e.y, e.z);
        this.tmpScale.setScalar(lifeScale);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.emberMesh.setMatrixAt(i, this.tmpMat4);
      }
      this.emberMesh.instanceMatrix.needsUpdate = true;
    }
    const pulse = 0.85 + 0.3 * Math.sin(this.time * 4.2);
    const boost = this.hintBoostTimer > 0 ? 1.7 : 1;
    const alignGlow = 1 + alignment * 1.6 + (this.solveCelebrateTimer > 0 ? 2 : 0);
    this.glintMat.emissiveIntensity = 1.25 * pulse * boost * alignGlow;
    this.glintMat.emissive.setHex(alignment >= 0.85 || this.solveCelebrateTimer > 0 ? 7268279 : 16758531);
    for (let i = 0; i < this.glintMeshes.length; i++) {
      const m = this.glintMeshes[i];
      if (!m.visible) continue;
      const s = (0.75 + 0.25 * Math.sin(this.time * 3.8 + i * 1.4)) * (this.hintBoostTimer > 0 ? 1.45 : 1);
      m.scale.setScalar(s);
      m.rotation.y += dt * 1.6;
    }
  }
  render() {
    this.renderer.render(this.scene, this.camera);
  }
  handleResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    const zDist = aspect < 0.8 ? 6.9 : aspect < 1.15 ? 5.8 : 5.15;
    const fov = aspect < 0.8 ? 58 : 50;
    this.camera.fov = fov;
    this.camera.position.set(0, 2.15, zDist);
    this.camera.lookAt(0, 2.12, -1.6);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
  dispose() {
    this.matcher.dispose();
    this.renderer.dispose();
  }
};

// src/main.ts
var ShadowsGame = class {
  constructor(canvas2) {
    this.canvas = canvas2;
    this.world = new CaveWorld(canvas2);
    this.audio = new GameAudio();
    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onHint: () => this.triggerHint(),
      onToggleMute: () => this.toggleMute(),
      onOpenJournal: () => this.openJournal(),
      onCloseJournal: () => this.closeJournal(),
      onCloseConcept: () => this.closeConceptModal(),
      onSelectCheckpointChoice: (idx) => this.handleCheckpointChoice(idx),
      onContinueCheckpoint: () => this.continueAfterCheckpoint(),
      onPlayAgain: () => this.restartGame()
    });
    this.bindInputs();
    this.registerWindowHandle();
  }
  canvas;
  world;
  audio;
  ui;
  timer = new THREE4.Timer();
  screen = "title";
  stage = "cave";
  score = 0;
  puzzleIndex = 0;
  alignment = 0;
  holdAlignedTime = 0;
  puzzleSolved = false;
  solveAdvanceTimer = 0;
  // Blinding glare transition timeline (seconds)
  transitionTimer = 0;
  transitionSwitched = false;
  // Modal & pause state
  paused = false;
  activeModal = null;
  activeCheckpointId = null;
  checkpointFirstTry = true;
  unlockedConcepts = /* @__PURE__ */ new Set();
  shownConcepts = /* @__PURE__ */ new Set();
  // Input state
  isDragging = false;
  lastPointerX = 0;
  lastPointerY = 0;
  keys = /* @__PURE__ */ new Set();
  tickCooldown = 0;
  rafId = 0;
  async init() {
    await document.fonts.ready;
    const modelPaths = PUZZLE_STEPS.map((s) => s.modelPath);
    await Promise.all([
      this.world.loadAssets(modelPaths),
      this.audio.preload()
    ]);
    this.world.loadPuzzle(PUZZLE_STEPS[0]);
    this.ui.updateMuteIcon(this.audio.isMuted());
    this.ui.setStartReady();
    this.rafId = requestAnimationFrame(this.loop);
  }
  bindInputs() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (!this.canRotate()) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.isDragging || !this.canRotate()) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.world.applyRotationDelta(dx * 85e-4, dy * 85e-4);
      if (Math.hypot(dx, dy) > 8 && this.tickCooldown <= 0) {
        this.audio.playRotateTick();
        this.tickCooldown = 0.14;
      }
    });
    const endDrag = () => {
      this.isDragging = false;
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"].includes(e.code)) {
        this.keys.add(e.code);
      }
      if (e.code === "Escape" && this.activeModal === "journal") {
        this.closeJournal();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener("resize", () => this.world.handleResize());
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.paused = false;
    });
  }
  canRotate() {
    return this.screen === "playing" && !this.paused && this.stage !== "transition" && this.activeModal === null && !this.puzzleSolved;
  }
  startGame() {
    this.audio.playUiClick();
    void this.audio.unlockAndStart("cave");
    this.screen = "playing";
    this.stage = "cave";
    this.score = 0;
    this.puzzleIndex = 0;
    this.unlockedConcepts.clear();
    this.shownConcepts.clear();
    this.activeModal = null;
    this.activeCheckpointId = null;
    this.ui.setThemeMode(false);
    this.ui.updateScore(0);
    this.ui.showGameplay();
    this.world.setStageEnvironment("cave", true);
    this.beginPuzzle(0);
  }
  restartGame() {
    this.audio.playUiClick();
    this.audio.transitionToCave();
    this.startGame();
  }
  beginPuzzle(index) {
    this.puzzleIndex = index;
    const step = PUZZLE_STEPS[index];
    this.puzzleSolved = false;
    this.holdAlignedTime = 0;
    this.solveAdvanceTimer = 0;
    this.alignment = 0;
    this.world.loadPuzzle(step);
    this.ui.updatePuzzleHud(step);
    this.ui.updateAlignment(0, step.matchThreshold);
    if (step.introConceptId && !this.shownConcepts.has(step.introConceptId)) {
      this.openConceptModal(step.introConceptId);
    }
  }
  openConceptModal(conceptId) {
    const concept = CONCEPTS[conceptId];
    if (!concept) return;
    this.ui.hideClarityToast();
    this.unlockedConcepts.add(conceptId);
    this.shownConcepts.add(conceptId);
    this.activeModal = "concept";
    this.ui.showConcept(concept);
  }
  closeConceptModal() {
    this.audio.playUiClick();
    this.ui.hideConcept();
    this.activeModal = null;
  }
  openJournal() {
    if (this.screen !== "playing" || this.activeModal === "checkpoint" || this.activeModal === "concept") return;
    this.audio.playUiClick();
    this.activeModal = "journal";
    this.ui.showJournal(Array.from(this.unlockedConcepts));
  }
  closeJournal() {
    this.audio.playUiClick();
    this.ui.hideJournal();
    this.activeModal = null;
  }
  triggerHint() {
    if (!this.canRotate()) return;
    this.audio.playUiClick();
    this.world.triggerHintNudge();
  }
  toggleMute() {
    const muted = this.audio.toggleMute();
    this.ui.updateMuteIcon(muted);
  }
  onPuzzleSolved() {
    if (this.puzzleSolved) return;
    this.puzzleSolved = true;
    const step = PUZZLE_STEPS[this.puzzleIndex];
    this.world.snapToPerfectTarget();
    this.audio.playClarityBell();
    navigator.vibrate?.(18);
    this.score += 100;
    this.ui.updateScore(this.score);
    this.ui.updateAlignment(1, 1);
    this.ui.showClarityToast(step.solveMessage);
    this.solveAdvanceTimer = 1.65;
  }
  advanceAfterPuzzle() {
    const step = PUZZLE_STEPS[this.puzzleIndex];
    if (step.triggersSunlightTransition) {
      this.startSunlightTransition();
      return;
    }
    if (step.afterCheckpointId) {
      this.openCheckpoint(step.afterCheckpointId);
      return;
    }
    if (this.puzzleIndex + 1 < PUZZLE_STEPS.length) {
      this.beginPuzzle(this.puzzleIndex + 1);
    } else {
      this.finishGame();
    }
  }
  startSunlightTransition() {
    this.ui.hideClarityToast();
    this.stage = "transition";
    this.transitionTimer = 0;
    this.transitionSwitched = false;
    this.audio.transitionToSunlight();
  }
  updateTransition(dt) {
    this.transitionTimer += dt;
    const t = this.transitionTimer;
    let opacity = 0;
    let showCaption = false;
    if (t < 1.3) {
      opacity = Math.pow(t / 1.3, 1.5);
    } else if (t < 2.1) {
      opacity = 1;
      showCaption = true;
      if (!this.transitionSwitched) {
        this.transitionSwitched = true;
        this.world.setStageEnvironment("sunlight", true);
        this.ui.setThemeMode(true);
        this.world.loadPuzzle(PUZZLE_STEPS[this.puzzleIndex + 1]);
      }
    } else if (t < 3.6) {
      opacity = 1 - (t - 2.1) / 1.5;
      showCaption = t < 2.8;
    } else {
      opacity = 0;
      this.ui.setGlareState(0, false);
      this.stage = "sunlight";
      this.unlockedConcepts.add("sunlight_glare");
      this.shownConcepts.add("sunlight_glare");
      this.openCheckpoint("cp_1_perspective");
      return;
    }
    this.ui.setGlareState(opacity, showCaption);
  }
  openCheckpoint(cpId) {
    const cp = CHECKPOINTS[cpId];
    if (!cp) return;
    this.ui.hideClarityToast();
    if (cp.conceptId) {
      this.unlockedConcepts.add(cp.conceptId);
      this.shownConcepts.add(cp.conceptId);
    }
    this.activeCheckpointId = cpId;
    this.activeModal = "checkpoint";
    this.checkpointFirstTry = true;
    this.ui.showCheckpoint(cp);
  }
  handleCheckpointChoice(index) {
    if (!this.activeCheckpointId) return;
    const cp = CHECKPOINTS[this.activeCheckpointId];
    const choice = cp?.choices[index];
    if (!choice) return;
    if (choice.isCorrect) {
      this.audio.playCheckpointCorrect();
      this.score += this.checkpointFirstTry ? 150 : 75;
      this.ui.updateScore(this.score);
    } else {
      this.audio.playCheckpointHint();
      this.checkpointFirstTry = false;
    }
    this.ui.showCheckpointFeedback(index, choice.isCorrect, choice.feedback);
  }
  continueAfterCheckpoint() {
    this.audio.playUiClick();
    this.ui.hideCheckpoint();
    const finishedCp = this.activeCheckpointId;
    this.activeCheckpointId = null;
    this.activeModal = null;
    if (finishedCp === "cp_3_humility") {
      this.finishGame();
      return;
    }
    if (this.puzzleIndex + 1 < PUZZLE_STEPS.length) {
      this.beginPuzzle(this.puzzleIndex + 1);
    } else {
      this.finishGame();
    }
  }
  finishGame() {
    this.screen = "gameover";
    this.audio.playClarityBell();
    this.ui.showVictory(
      this.score,
      this.unlockedConcepts.size,
      Object.keys(CONCEPTS).length
    );
  }
  stepSimulation(dt) {
    if (this.tickCooldown > 0) this.tickCooldown = Math.max(0, this.tickCooldown - dt);
    if (this.stage === "transition") {
      this.updateTransition(dt);
      this.world.update(dt, this.alignment, false);
      return;
    }
    if (this.canRotate()) {
      const speed = 1.65 * dt;
      let yaw = 0;
      let pitch = 0;
      let roll = 0;
      if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) yaw -= speed;
      if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) yaw += speed;
      if (this.keys.has("ArrowUp") || this.keys.has("KeyW")) pitch -= speed;
      if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) pitch += speed;
      if (this.keys.has("KeyQ")) roll += speed;
      if (this.keys.has("KeyE")) roll -= speed;
      const pads = navigator.getGamepads?.() ?? [];
      for (const pad of pads) {
        if (!pad) continue;
        if (Math.abs(pad.axes[0] ?? 0) > 0.18) yaw += (pad.axes[0] ?? 0) * speed * 1.2;
        if (Math.abs(pad.axes[1] ?? 0) > 0.18) pitch += (pad.axes[1] ?? 0) * speed * 1.2;
      }
      if (yaw !== 0 || pitch !== 0 || roll !== 0) {
        this.world.applyRotationDelta(yaw, pitch, roll);
      }
    }
    this.world.update(dt, this.alignment, this.screen === "title");
    if (this.screen === "playing" && !this.puzzleSolved && this.activeModal === null) {
      const step = PUZZLE_STEPS[this.puzzleIndex];
      this.alignment = this.world.computeCurrentAlignment();
      this.ui.updateAlignment(this.alignment, step.matchThreshold);
      if (this.alignment >= step.matchThreshold) {
        this.holdAlignedTime += dt;
        if (this.holdAlignedTime >= 0.28 || this.alignment >= step.matchThreshold + 0.04) {
          this.onPuzzleSolved();
        }
      } else {
        this.holdAlignedTime = Math.max(0, this.holdAlignedTime - dt * 2);
      }
    } else if (this.puzzleSolved && this.solveAdvanceTimer > 0) {
      this.solveAdvanceTimer -= dt;
      if (this.solveAdvanceTimer <= 0) {
        this.advanceAfterPuzzle();
      }
    }
  }
  loop = (time) => {
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.world.render();
    this.rafId = requestAnimationFrame(this.loop);
  };
  getStateSnapshot() {
    const euler = this.world.getEuler();
    return {
      screen: this.screen,
      stage: this.stage,
      score: this.score,
      lives: 3,
      puzzleIndex: this.puzzleIndex,
      puzzleId: PUZZLE_STEPS[this.puzzleIndex]?.id ?? "done",
      alignment: Number(this.alignment.toFixed(3)),
      unlockedConcepts: Array.from(this.unlockedConcepts),
      activeModal: this.activeModal,
      player: {
        rotX: Number(euler.x.toFixed(3)),
        rotY: Number(euler.y.toFixed(3)),
        rotZ: Number(euler.z.toFixed(3))
      }
    };
  }
  registerWindowHandle() {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds) {
        const fixedDt = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / fixedDt));
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(fixedDt);
        }
        self.world.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      snapToTarget() {
        if (self.screen !== "playing" || self.stage === "transition") return;
        if (self.activeModal === "concept") self.closeConceptModal();
        self.world.snapToPerfectTarget();
        self.stepSimulation(0.05);
      },
      dismissModal() {
        if (self.activeModal === "concept") self.closeConceptModal();
        else if (self.activeModal === "journal") self.closeJournal();
      },
      selectCheckpointChoice(index) {
        self.handleCheckpointChoice(index);
      }
    };
  }
};
var canvas = document.getElementById("game-canvas");
var game = new ShadowsGame(canvas);
void game.init();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL2NvbnRlbnQudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL3dvcmxkLnRzIiwgIi4uL3NyYy9zaWxob3VldHRlLnRzIiwgIi4uL3NyYy9zaGFkZXJXYXJtdXAudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IENIRUNLUE9JTlRTLCBDT05DRVBUUywgUFVaWkxFX1NURVBTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgeyBDYXZlV29ybGQgfSBmcm9tICcuL3dvcmxkJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QsIFNjcmVlbk1vZGUsIFdvcmxkU3RhZ2UgfSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgU2hhZG93c0dhbWUge1xuICBwcml2YXRlIHdvcmxkOiBDYXZlV29ybGQ7XG4gIHByaXZhdGUgYXVkaW86IEdhbWVBdWRpbztcbiAgcHJpdmF0ZSB1aTogR2FtZVVJO1xuICBwcml2YXRlIHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHN0YWdlOiBXb3JsZFN0YWdlID0gJ2NhdmUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBwdXp6bGVJbmRleCA9IDA7XG4gIHByaXZhdGUgYWxpZ25tZW50ID0gMDtcbiAgcHJpdmF0ZSBob2xkQWxpZ25lZFRpbWUgPSAwO1xuICBwcml2YXRlIHB1enpsZVNvbHZlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNvbHZlQWR2YW5jZVRpbWVyID0gMDtcblxuICAvLyBCbGluZGluZyBnbGFyZSB0cmFuc2l0aW9uIHRpbWVsaW5lIChzZWNvbmRzKVxuICBwcml2YXRlIHRyYW5zaXRpb25UaW1lciA9IDA7XG4gIHByaXZhdGUgdHJhbnNpdGlvblN3aXRjaGVkID0gZmFsc2U7XG5cbiAgLy8gTW9kYWwgJiBwYXVzZSBzdGF0ZVxuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZU1vZGFsOiAnY29uY2VwdCcgfCAnY2hlY2twb2ludCcgfCAnam91cm5hbCcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVDaGVja3BvaW50SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNoZWNrcG9pbnRGaXJzdFRyeSA9IHRydWU7XG4gIHByaXZhdGUgdW5sb2NrZWRDb25jZXB0cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHNob3duQ29uY2VwdHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAvLyBJbnB1dCBzdGF0ZVxuICBwcml2YXRlIGlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclggPSAwO1xuICBwcml2YXRlIGxhc3RQb2ludGVyWSA9IDA7XG4gIHByaXZhdGUga2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHRpY2tDb29sZG93biA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMud29ybGQgPSBuZXcgQ2F2ZVdvcmxkKGNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiAgICB0aGlzLnVpID0gbmV3IEdhbWVVSSh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25IaW50OiAoKSA9PiB0aGlzLnRyaWdnZXJIaW50KCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpLFxuICAgICAgb25PcGVuSm91cm5hbDogKCkgPT4gdGhpcy5vcGVuSm91cm5hbCgpLFxuICAgICAgb25DbG9zZUpvdXJuYWw6ICgpID0+IHRoaXMuY2xvc2VKb3VybmFsKCksXG4gICAgICBvbkNsb3NlQ29uY2VwdDogKCkgPT4gdGhpcy5jbG9zZUNvbmNlcHRNb2RhbCgpLFxuICAgICAgb25TZWxlY3RDaGVja3BvaW50Q2hvaWNlOiAoaWR4KSA9PiB0aGlzLmhhbmRsZUNoZWNrcG9pbnRDaG9pY2UoaWR4KSxcbiAgICAgIG9uQ29udGludWVDaGVja3BvaW50OiAoKSA9PiB0aGlzLmNvbnRpbnVlQWZ0ZXJDaGVja3BvaW50KCksXG4gICAgICBvblBsYXlBZ2FpbjogKCkgPT4gdGhpcy5yZXN0YXJ0R2FtZSgpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kSW5wdXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgY29uc3QgbW9kZWxQYXRocyA9IFBVWlpMRV9TVEVQUy5tYXAoKHMpID0+IHMubW9kZWxQYXRoKTtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICB0aGlzLndvcmxkLmxvYWRBc3NldHMobW9kZWxQYXRocyksXG4gICAgICB0aGlzLmF1ZGlvLnByZWxvYWQoKSxcbiAgICBdKTtcblxuICAgIC8vIExvYWQgZmlyc3Qgc2N1bHB0dXJlIGJlaGluZCB0aXRsZSBzY3JlZW4gc28gdGhlIGxpdmUgY2F2ZSBmaXJlIHNjZW5lIHNoaW5lcyBpbW1lZGlhdGVseVxuICAgIHRoaXMud29ybGQubG9hZFB1enpsZShQVVpaTEVfU1RFUFNbMF0pO1xuICAgIHRoaXMudWkudXBkYXRlTXV0ZUljb24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIHRoaXMudWkuc2V0U3RhcnRSZWFkeSgpO1xuXG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5jYW5Sb3RhdGUoKSkgcmV0dXJuO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMubGFzdFBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgdGhpcy5sYXN0UG9pbnRlclkgPSBlLmNsaWVudFk7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZyB8fCAhdGhpcy5jYW5Sb3RhdGUoKSkgcmV0dXJuO1xuICAgICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLmxhc3RQb2ludGVyWDtcbiAgICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5sYXN0UG9pbnRlclk7XG4gICAgICB0aGlzLmxhc3RQb2ludGVyWCA9IGUuY2xpZW50WDtcbiAgICAgIHRoaXMubGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuXG4gICAgICB0aGlzLndvcmxkLmFwcGx5Um90YXRpb25EZWx0YShkeCAqIDAuMDA4NSwgZHkgKiAwLjAwODUpO1xuICAgICAgaWYgKE1hdGguaHlwb3QoZHgsIGR5KSA+IDggJiYgdGhpcy50aWNrQ29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlSb3RhdGVUaWNrKCk7XG4gICAgICAgIHRoaXMudGlja0Nvb2xkb3duID0gMC4xNDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZERyYWcgPSAoKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmREcmFnKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKFsnQXJyb3dVcCcsICdBcnJvd0Rvd24nLCAnQXJyb3dMZWZ0JywgJ0Fycm93UmlnaHQnLCAnS2V5VycsICdLZXlBJywgJ0tleVMnLCAnS2V5RCcsICdLZXlRJywgJ0tleUUnXS5pbmNsdWRlcyhlLmNvZGUpKSB7XG4gICAgICAgIHRoaXMua2V5cy5hZGQoZS5jb2RlKTtcbiAgICAgIH1cbiAgICAgIGlmIChlLmNvZGUgPT09ICdFc2NhcGUnICYmIHRoaXMuYWN0aXZlTW9kYWwgPT09ICdqb3VybmFsJykge1xuICAgICAgICB0aGlzLmNsb3NlSm91cm5hbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXMuZGVsZXRlKGUuY29kZSk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy53b3JsZC5oYW5kbGVSZXNpemUoKSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICB9KTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNhblJvdGF0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgIXRoaXMucGF1c2VkICYmXG4gICAgICB0aGlzLnN0YWdlICE9PSAndHJhbnNpdGlvbicgJiZcbiAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPT09IG51bGwgJiZcbiAgICAgICF0aGlzLnB1enpsZVNvbHZlZFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCdjYXZlJyk7XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN0YWdlID0gJ2NhdmUnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucHV6emxlSW5kZXggPSAwO1xuICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5jbGVhcigpO1xuICAgIHRoaXMuc2hvd25Db25jZXB0cy5jbGVhcigpO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlQ2hlY2twb2ludElkID0gbnVsbDtcblxuICAgIHRoaXMudWkuc2V0VGhlbWVNb2RlKGZhbHNlKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVNjb3JlKDApO1xuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGhpcy53b3JsZC5zZXRTdGFnZUVudmlyb25tZW50KCdjYXZlJywgdHJ1ZSk7XG4gICAgdGhpcy5iZWdpblB1enpsZSgwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMuYXVkaW8udHJhbnNpdGlvblRvQ2F2ZSgpO1xuICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGJlZ2luUHV6emxlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnB1enpsZUluZGV4ID0gaW5kZXg7XG4gICAgY29uc3Qgc3RlcCA9IFBVWlpMRV9TVEVQU1tpbmRleF07XG4gICAgdGhpcy5wdXp6bGVTb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmhvbGRBbGlnbmVkVGltZSA9IDA7XG4gICAgdGhpcy5zb2x2ZUFkdmFuY2VUaW1lciA9IDA7XG4gICAgdGhpcy5hbGlnbm1lbnQgPSAwO1xuXG4gICAgdGhpcy53b3JsZC5sb2FkUHV6emxlKHN0ZXApO1xuICAgIHRoaXMudWkudXBkYXRlUHV6emxlSHVkKHN0ZXApO1xuICAgIHRoaXMudWkudXBkYXRlQWxpZ25tZW50KDAsIHN0ZXAubWF0Y2hUaHJlc2hvbGQpO1xuXG4gICAgaWYgKHN0ZXAuaW50cm9Db25jZXB0SWQgJiYgIXRoaXMuc2hvd25Db25jZXB0cy5oYXMoc3RlcC5pbnRyb0NvbmNlcHRJZCkpIHtcbiAgICAgIHRoaXMub3BlbkNvbmNlcHRNb2RhbChzdGVwLmludHJvQ29uY2VwdElkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9wZW5Db25jZXB0TW9kYWwoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjb25jZXB0ID0gQ09OQ0VQVFNbY29uY2VwdElkXTtcbiAgICBpZiAoIWNvbmNlcHQpIHJldHVybjtcbiAgICB0aGlzLnVpLmhpZGVDbGFyaXR5VG9hc3QoKTtcbiAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMuYWRkKGNvbmNlcHRJZCk7XG4gICAgdGhpcy5zaG93bkNvbmNlcHRzLmFkZChjb25jZXB0SWQpO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnY29uY2VwdCc7XG4gICAgdGhpcy51aS5zaG93Q29uY2VwdChjb25jZXB0KTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMudWkuaGlkZUNvbmNlcHQoKTtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkpvdXJuYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2NoZWNrcG9pbnQnIHx8IHRoaXMuYWN0aXZlTW9kYWwgPT09ICdjb25jZXB0JykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2pvdXJuYWwnO1xuICAgIHRoaXMudWkuc2hvd0pvdXJuYWwoQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkQ29uY2VwdHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VKb3VybmFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLnVpLmhpZGVKb3VybmFsKCk7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJIaW50KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jYW5Sb3RhdGUoKSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLndvcmxkLnRyaWdnZXJIaW50TnVkZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMudWkudXBkYXRlTXV0ZUljb24obXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblB1enpsZVNvbHZlZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wdXp6bGVTb2x2ZWQpIHJldHVybjtcbiAgICB0aGlzLnB1enpsZVNvbHZlZCA9IHRydWU7XG4gICAgY29uc3Qgc3RlcCA9IFBVWlpMRV9TVEVQU1t0aGlzLnB1enpsZUluZGV4XTtcblxuICAgIHRoaXMud29ybGQuc25hcFRvUGVyZmVjdFRhcmdldCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsYXJpdHlCZWxsKCk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG5cbiAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICB0aGlzLnVpLnVwZGF0ZVNjb3JlKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMudWkudXBkYXRlQWxpZ25tZW50KDEsIDEpO1xuICAgIHRoaXMudWkuc2hvd0NsYXJpdHlUb2FzdChzdGVwLnNvbHZlTWVzc2FnZSk7XG4gICAgdGhpcy5zb2x2ZUFkdmFuY2VUaW1lciA9IDEuNjU7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VBZnRlclB1enpsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gUFVaWkxFX1NURVBTW3RoaXMucHV6emxlSW5kZXhdO1xuXG4gICAgaWYgKHN0ZXAudHJpZ2dlcnNTdW5saWdodFRyYW5zaXRpb24pIHtcbiAgICAgIHRoaXMuc3RhcnRTdW5saWdodFRyYW5zaXRpb24oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc3RlcC5hZnRlckNoZWNrcG9pbnRJZCkge1xuICAgICAgdGhpcy5vcGVuQ2hlY2twb2ludChzdGVwLmFmdGVyQ2hlY2twb2ludElkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5wdXp6bGVJbmRleCArIDEgPCBQVVpaTEVfU1RFUFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmJlZ2luUHV6emxlKHRoaXMucHV6emxlSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5maW5pc2hHYW1lKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFN1bmxpZ2h0VHJhbnNpdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnVpLmhpZGVDbGFyaXR5VG9hc3QoKTtcbiAgICB0aGlzLnN0YWdlID0gJ3RyYW5zaXRpb24nO1xuICAgIHRoaXMudHJhbnNpdGlvblRpbWVyID0gMDtcbiAgICB0aGlzLnRyYW5zaXRpb25Td2l0Y2hlZCA9IGZhbHNlO1xuICAgIHRoaXMuYXVkaW8udHJhbnNpdGlvblRvU3VubGlnaHQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHJhbnNpdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50cmFuc2l0aW9uVGltZXIgKz0gZHQ7XG4gICAgY29uc3QgdCA9IHRoaXMudHJhbnNpdGlvblRpbWVyO1xuXG4gICAgLy8gMC4wIC0+IDEuM3M6IGJsaW5kaW5nIGdsYXJlIHN3ZWxscyB0byBwdXJlIHdoaXRlb3V0XG4gICAgLy8gMS4zIC0+IDIuMXM6IGhvbGQgd2hpdGVvdXQsIHN3YXAgY2F2ZSAtPiBzdW5saXQgb2JzZXJ2YXRvcnksIHNob3cgY2FwdGlvblxuICAgIC8vIDIuMSAtPiAzLjZzOiBleWVzIGdyYWR1YWxseSBhZGp1c3QgYXMgZ2xhcmUgZmFkZXMgdG8gcmV2ZWFsIHZpYnJhbnQgc3VubGlnaHQhXG4gICAgbGV0IG9wYWNpdHkgPSAwO1xuICAgIGxldCBzaG93Q2FwdGlvbiA9IGZhbHNlO1xuICAgIGlmICh0IDwgMS4zKSB7XG4gICAgICBvcGFjaXR5ID0gTWF0aC5wb3codCAvIDEuMywgMS41KTtcbiAgICB9IGVsc2UgaWYgKHQgPCAyLjEpIHtcbiAgICAgIG9wYWNpdHkgPSAxO1xuICAgICAgc2hvd0NhcHRpb24gPSB0cnVlO1xuICAgICAgaWYgKCF0aGlzLnRyYW5zaXRpb25Td2l0Y2hlZCkge1xuICAgICAgICB0aGlzLnRyYW5zaXRpb25Td2l0Y2hlZCA9IHRydWU7XG4gICAgICAgIHRoaXMud29ybGQuc2V0U3RhZ2VFbnZpcm9ubWVudCgnc3VubGlnaHQnLCB0cnVlKTtcbiAgICAgICAgdGhpcy51aS5zZXRUaGVtZU1vZGUodHJ1ZSk7XG4gICAgICAgIC8vIExvYWQgU3RhZ2UgMydzIGZpcnN0IHNjdWxwdHVyZSBiZWhpbmQgdGhlIGdsYXJlXG4gICAgICAgIHRoaXMud29ybGQubG9hZFB1enpsZShQVVpaTEVfU1RFUFNbdGhpcy5wdXp6bGVJbmRleCArIDFdKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHQgPCAzLjYpIHtcbiAgICAgIG9wYWNpdHkgPSAxIC0gKHQgLSAyLjEpIC8gMS41O1xuICAgICAgc2hvd0NhcHRpb24gPSB0IDwgMi44O1xuICAgIH0gZWxzZSB7XG4gICAgICBvcGFjaXR5ID0gMDtcbiAgICAgIHRoaXMudWkuc2V0R2xhcmVTdGF0ZSgwLCBmYWxzZSk7XG4gICAgICB0aGlzLnN0YWdlID0gJ3N1bmxpZ2h0JztcbiAgICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5hZGQoJ3N1bmxpZ2h0X2dsYXJlJyk7XG4gICAgICB0aGlzLnNob3duQ29uY2VwdHMuYWRkKCdzdW5saWdodF9nbGFyZScpO1xuICAgICAgdGhpcy5vcGVuQ2hlY2twb2ludCgnY3BfMV9wZXJzcGVjdGl2ZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnVpLnNldEdsYXJlU3RhdGUob3BhY2l0eSwgc2hvd0NhcHRpb24pO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuQ2hlY2twb2ludChjcElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjcCA9IENIRUNLUE9JTlRTW2NwSWRdO1xuICAgIGlmICghY3ApIHJldHVybjtcbiAgICB0aGlzLnVpLmhpZGVDbGFyaXR5VG9hc3QoKTtcbiAgICBpZiAoY3AuY29uY2VwdElkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMuYWRkKGNwLmNvbmNlcHRJZCk7XG4gICAgICB0aGlzLnNob3duQ29uY2VwdHMuYWRkKGNwLmNvbmNlcHRJZCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlQ2hlY2twb2ludElkID0gY3BJZDtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NoZWNrcG9pbnQnO1xuICAgIHRoaXMuY2hlY2twb2ludEZpcnN0VHJ5ID0gdHJ1ZTtcbiAgICB0aGlzLnVpLnNob3dDaGVja3BvaW50KGNwKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2hlY2twb2ludENob2ljZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUNoZWNrcG9pbnRJZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNwID0gQ0hFQ0tQT0lOVFNbdGhpcy5hY3RpdmVDaGVja3BvaW50SWRdO1xuICAgIGNvbnN0IGNob2ljZSA9IGNwPy5jaG9pY2VzW2luZGV4XTtcbiAgICBpZiAoIWNob2ljZSkgcmV0dXJuO1xuXG4gICAgaWYgKGNob2ljZS5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNoZWNrcG9pbnRDb3JyZWN0KCk7XG4gICAgICB0aGlzLnNjb3JlICs9IHRoaXMuY2hlY2twb2ludEZpcnN0VHJ5ID8gMTUwIDogNzU7XG4gICAgICB0aGlzLnVpLnVwZGF0ZVNjb3JlKHRoaXMuc2NvcmUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDaGVja3BvaW50SGludCgpO1xuICAgICAgdGhpcy5jaGVja3BvaW50Rmlyc3RUcnkgPSBmYWxzZTtcbiAgICB9XG4gICAgdGhpcy51aS5zaG93Q2hlY2twb2ludEZlZWRiYWNrKGluZGV4LCBjaG9pY2UuaXNDb3JyZWN0LCBjaG9pY2UuZmVlZGJhY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBjb250aW51ZUFmdGVyQ2hlY2twb2ludCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy51aS5oaWRlQ2hlY2twb2ludCgpO1xuICAgIGNvbnN0IGZpbmlzaGVkQ3AgPSB0aGlzLmFjdGl2ZUNoZWNrcG9pbnRJZDtcbiAgICB0aGlzLmFjdGl2ZUNoZWNrcG9pbnRJZCA9IG51bGw7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG5cbiAgICBpZiAoZmluaXNoZWRDcCA9PT0gJ2NwXzNfaHVtaWxpdHknKSB7XG4gICAgICB0aGlzLmZpbmlzaEdhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5wdXp6bGVJbmRleCArIDEgPCBQVVpaTEVfU1RFUFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmJlZ2luUHV6emxlKHRoaXMucHV6emxlSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5maW5pc2hHYW1lKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGFyaXR5QmVsbCgpO1xuICAgIHRoaXMudWkuc2hvd1ZpY3RvcnkoXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy51bmxvY2tlZENvbmNlcHRzLnNpemUsXG4gICAgICBPYmplY3Qua2V5cyhDT05DRVBUUykubGVuZ3RoXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnRpY2tDb29sZG93biA+IDApIHRoaXMudGlja0Nvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy50aWNrQ29vbGRvd24gLSBkdCk7XG5cbiAgICBpZiAodGhpcy5zdGFnZSA9PT0gJ3RyYW5zaXRpb24nKSB7XG4gICAgICB0aGlzLnVwZGF0ZVRyYW5zaXRpb24oZHQpO1xuICAgICAgdGhpcy53b3JsZC51cGRhdGUoZHQsIHRoaXMuYWxpZ25tZW50LCBmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gS2V5Ym9hcmQgJiBoYXJkd2FyZSBnYW1lcGFkIHJvdGF0aW9uXG4gICAgaWYgKHRoaXMuY2FuUm90YXRlKCkpIHtcbiAgICAgIGNvbnN0IHNwZWVkID0gMS42NSAqIGR0O1xuICAgICAgbGV0IHlhdyA9IDA7XG4gICAgICBsZXQgcGl0Y2ggPSAwO1xuICAgICAgbGV0IHJvbGwgPSAwO1xuXG4gICAgICBpZiAodGhpcy5rZXlzLmhhcygnQXJyb3dMZWZ0JykgfHwgdGhpcy5rZXlzLmhhcygnS2V5QScpKSB5YXcgLT0gc3BlZWQ7XG4gICAgICBpZiAodGhpcy5rZXlzLmhhcygnQXJyb3dSaWdodCcpIHx8IHRoaXMua2V5cy5oYXMoJ0tleUQnKSkgeWF3ICs9IHNwZWVkO1xuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ0Fycm93VXAnKSB8fCB0aGlzLmtleXMuaGFzKCdLZXlXJykpIHBpdGNoIC09IHNwZWVkO1xuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ0Fycm93RG93bicpIHx8IHRoaXMua2V5cy5oYXMoJ0tleVMnKSkgcGl0Y2ggKz0gc3BlZWQ7XG4gICAgICBpZiAodGhpcy5rZXlzLmhhcygnS2V5UScpKSByb2xsICs9IHNwZWVkO1xuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleUUnKSkgcm9sbCAtPSBzcGVlZDtcblxuICAgICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKSA/PyBbXTtcbiAgICAgIGZvciAoY29uc3QgcGFkIG9mIHBhZHMpIHtcbiAgICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMF0gPz8gMCkgPiAwLjE4KSB5YXcgKz0gKHBhZC5heGVzWzBdID8/IDApICogc3BlZWQgKiAxLjI7XG4gICAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IDAuMTgpIHBpdGNoICs9IChwYWQuYXhlc1sxXSA/PyAwKSAqIHNwZWVkICogMS4yO1xuICAgICAgfVxuXG4gICAgICBpZiAoeWF3ICE9PSAwIHx8IHBpdGNoICE9PSAwIHx8IHJvbGwgIT09IDApIHtcbiAgICAgICAgdGhpcy53b3JsZC5hcHBseVJvdGF0aW9uRGVsdGEoeWF3LCBwaXRjaCwgcm9sbCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy53b3JsZC51cGRhdGUoZHQsIHRoaXMuYWxpZ25tZW50LCB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wdXp6bGVTb2x2ZWQgJiYgdGhpcy5hY3RpdmVNb2RhbCA9PT0gbnVsbCkge1xuICAgICAgY29uc3Qgc3RlcCA9IFBVWlpMRV9TVEVQU1t0aGlzLnB1enpsZUluZGV4XTtcbiAgICAgIHRoaXMuYWxpZ25tZW50ID0gdGhpcy53b3JsZC5jb21wdXRlQ3VycmVudEFsaWdubWVudCgpO1xuICAgICAgdGhpcy51aS51cGRhdGVBbGlnbm1lbnQodGhpcy5hbGlnbm1lbnQsIHN0ZXAubWF0Y2hUaHJlc2hvbGQpO1xuXG4gICAgICBpZiAodGhpcy5hbGlnbm1lbnQgPj0gc3RlcC5tYXRjaFRocmVzaG9sZCkge1xuICAgICAgICB0aGlzLmhvbGRBbGlnbmVkVGltZSArPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuaG9sZEFsaWduZWRUaW1lID49IDAuMjggfHwgdGhpcy5hbGlnbm1lbnQgPj0gc3RlcC5tYXRjaFRocmVzaG9sZCArIDAuMDQpIHtcbiAgICAgICAgICB0aGlzLm9uUHV6emxlU29sdmVkKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaG9sZEFsaWduZWRUaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5ob2xkQWxpZ25lZFRpbWUgLSBkdCAqIDIpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5wdXp6bGVTb2x2ZWQgJiYgdGhpcy5zb2x2ZUFkdmFuY2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc29sdmVBZHZhbmNlVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zb2x2ZUFkdmFuY2VUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZUFmdGVyUHV6emxlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKHRpbWU6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIHRoaXMudGltZXIudXBkYXRlKHRpbWUpO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4odGhpcy50aW1lci5nZXREZWx0YSgpLCAwLjA1KTtcblxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgICB0aGlzLndvcmxkLnJlbmRlcigpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGV1bGVyID0gdGhpcy53b3JsZC5nZXRFdWxlcigpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc3RhZ2U6IHRoaXMuc3RhZ2UsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcHV6emxlSW5kZXg6IHRoaXMucHV6emxlSW5kZXgsXG4gICAgICBwdXp6bGVJZDogUFVaWkxFX1NURVBTW3RoaXMucHV6emxlSW5kZXhdPy5pZCA/PyAnZG9uZScsXG4gICAgICBhbGlnbm1lbnQ6IE51bWJlcih0aGlzLmFsaWdubWVudC50b0ZpeGVkKDMpKSxcbiAgICAgIHVubG9ja2VkQ29uY2VwdHM6IEFycmF5LmZyb20odGhpcy51bmxvY2tlZENvbmNlcHRzKSxcbiAgICAgIGFjdGl2ZU1vZGFsOiB0aGlzLmFjdGl2ZU1vZGFsLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJvdFg6IE51bWJlcihldWxlci54LnRvRml4ZWQoMykpLFxuICAgICAgICByb3RZOiBOdW1iZXIoZXVsZXIueS50b0ZpeGVkKDMpKSxcbiAgICAgICAgcm90WjogTnVtYmVyKGV1bGVyLnoudG9GaXhlZCgzKSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBmaXhlZER0ID0gMSAvIDYwO1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIGZpeGVkRHQpKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihmaXhlZER0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLndvcmxkLnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNuYXBUb1RhcmdldCgpIHtcbiAgICAgICAgaWYgKHNlbGYuc2NyZWVuICE9PSAncGxheWluZycgfHwgc2VsZi5zdGFnZSA9PT0gJ3RyYW5zaXRpb24nKSByZXR1cm47XG4gICAgICAgIGlmIChzZWxmLmFjdGl2ZU1vZGFsID09PSAnY29uY2VwdCcpIHNlbGYuY2xvc2VDb25jZXB0TW9kYWwoKTtcbiAgICAgICAgc2VsZi53b3JsZC5zbmFwVG9QZXJmZWN0VGFyZ2V0KCk7XG4gICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oMC4wNSk7XG4gICAgICB9LFxuICAgICAgZGlzbWlzc01vZGFsKCkge1xuICAgICAgICBpZiAoc2VsZi5hY3RpdmVNb2RhbCA9PT0gJ2NvbmNlcHQnKSBzZWxmLmNsb3NlQ29uY2VwdE1vZGFsKCk7XG4gICAgICAgIGVsc2UgaWYgKHNlbGYuYWN0aXZlTW9kYWwgPT09ICdqb3VybmFsJykgc2VsZi5jbG9zZUpvdXJuYWwoKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RDaGVja3BvaW50Q2hvaWNlKGluZGV4OiBudW1iZXIpIHtcbiAgICAgICAgc2VsZi5oYW5kbGVDaGVja3BvaW50Q2hvaWNlKGluZGV4KTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbmNvbnN0IGdhbWUgPSBuZXcgU2hhZG93c0dhbWUoY2FudmFzKTtcbnZvaWQgZ2FtZS5pbml0KCk7XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0RW50cnksIFB1enpsZVN0ZXAsIFRydXRoQ2hlY2twb2ludCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRFbnRyeT4gPSB7XG4gIHBlcnNwZWN0aXZlOiB7XG4gICAgaWQ6ICdwZXJzcGVjdGl2ZScsXG4gICAgdGVybTogJ1BlcnNwZWN0aXZlJyxcbiAgICB0YWc6ICdDb3JlIENvbmNlcHQgXHUyMDIyIDEgb2YgNScsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnUGVyc3BlY3RpdmUgaXMgdGhlIGFuZ2xlIG9yIHBvaW50IG9mIHZpZXcgeW91IGxvb2sgZnJvbS4gV2hlbiB5b3Ugb25seSBzZWUgYSAzRCBvYmplY3QgZnJvbSBvbmUgZml4ZWQgc2VhdCwgeW91IG1pc3MgdGhlIHJlc3Qgb2YgaXRzIHNoYXBlLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IFR3byBjbGFzc21hdGVzIGNhbiB3aXRuZXNzIHRoZSBzYW1lIG1vbWVudCBmcm9tIGRpZmZlcmVudCBzaWRlcyBvZiBhIHJvb20gYW5kIGdlbnVpbmVseSByZW1lbWJlciBkaWZmZXJlbnQgZGV0YWlscy4nLFxuICB9LFxuICBwcm9qZWN0aW9uOiB7XG4gICAgaWQ6ICdwcm9qZWN0aW9uJyxcbiAgICB0ZXJtOiAnUHJvamVjdGlvbiAoM0QgXHUyMTkyIDJEKScsXG4gICAgdGFnOiAnQ29yZSBDb25jZXB0IFx1MjAyMiAyIG9mIDUnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ1Byb2plY3Rpb24gaGFwcGVucyB3aGVuIGEgZnVsbCAzRCBvYmplY3QgaXMgZmxhdHRlbmVkIGludG8gYSAyRCBzaGFkb3cgb24gYSB3YWxsLiBGbGF0dGVuaW5nIGxvc2VzIGRlcHRoXHUyMDE0c28gb25lIG9iamVjdCBjYW4gY2FzdCBjb21wbGV0ZWx5IGRpZmZlcmVudCBzaGFkb3dzIScsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IEEgc2hvcnQgdmlkZW8gY2xpcCBvciBjcm9wcGVkIHBob3RvIGlzIGxpa2UgYSAyRCBzaGFkb3dcdTIwMTRpdCBjYXB0dXJlcyBvbmUgc2xpY2UsIG5vdCB0aGUgZW50aXJlIDNEIHN0b3J5IGJlaGluZCB0aGUgY2FtZXJhLicsXG4gIH0sXG4gIGVjaG9fY2hhbWJlcjoge1xuICAgIGlkOiAnZWNob19jaGFtYmVyJyxcbiAgICB0ZXJtOiAnRWNobyBDaGFtYmVyJyxcbiAgICB0YWc6ICdDb3JlIENvbmNlcHQgXHUyMDIyIDMgb2YgNScsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnQW4gZWNobyBjaGFtYmVyIGlzIGxpa2Ugc3RhcmluZyBhdCB0aGUgc2FtZSBjYXZlIHdhbGwgZXZlcnkgZGF5OiB5b3Ugb25seSBoZWFyIG9waW5pb25zIGFuZCBzZWUgYW5nbGVzIHRoYXQgcmVwZWF0IHdoYXQgeW91IGFscmVhZHkgYmVsaWV2ZS4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBTb2NpYWwgbWVkaWEgYWxnb3JpdGhtcyByZWNvbW1lbmQgcG9zdHMgc2ltaWxhciB0byB3aGF0IHlvdSBjbGlja2VkIGJlZm9yZSwgaGlkaW5nIG90aGVyIHZpZXdwb2ludHMgdW5sZXNzIHlvdSBkZWxpYmVyYXRlbHkgc3RlcCBvdXRzaWRlLicsXG4gIH0sXG4gIHN1bmxpZ2h0X2dsYXJlOiB7XG4gICAgaWQ6ICdzdW5saWdodF9nbGFyZScsXG4gICAgdGVybTogJ1N0ZXBwaW5nIEludG8gU3VubGlnaHQnLFxuICAgIHRhZzogJ0NvcmUgQ29uY2VwdCBcdTIwMjIgNCBvZiA1JyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdJbiBQbGF0b1xcJ3MgYWxsZWdvcnksIGxlYXZpbmcgdGhlIGRhcmsgY2F2ZSBmZWVscyBibGluZGluZyBhdCBmaXJzdC4gTGVhcm5pbmcgYSBiaWdnZXIgdHJ1dGggY2FuIGZlZWwgdW5jb21mb3J0YWJsZSB1bnRpbCB5b3VyIGV5ZXMgYWRqdXN0IHRvIHRoZSB3aWRlciBsaWdodC4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBEaXNjb3ZlcmluZyB5b3UgaGFkIGEgbWlzY29uY2VwdGlvbiBpbiBzY2llbmNlIG9yIGhpc3RvcnkgZmVlbHMgamFycmluZyBhdCBmaXJzdFx1MjAxNGJ1dCBhZGp1c3RpbmcgdG8gYmV0dGVyIGV2aWRlbmNlIG1ha2VzIGV2ZXJ5dGhpbmcgY2xlYXJlci4nLFxuICB9LFxuICBpbnRlbGxlY3R1YWxfaHVtaWxpdHk6IHtcbiAgICBpZDogJ2ludGVsbGVjdHVhbF9odW1pbGl0eScsXG4gICAgdGVybTogJ0ludGVsbGVjdHVhbCBIdW1pbGl0eScsXG4gICAgdGFnOiAnQ29yZSBDb25jZXB0IFx1MjAyMiA1IG9mIDUnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ0ludGVsbGVjdHVhbCBodW1pbGl0eSBtZWFucyByZW1lbWJlcmluZyBcIkkgbWlnaHQgb25seSBiZSBzZWVpbmcgb25lIHNoYWRvdy5cIiBJdCBnaXZlcyB5b3UgdGhlIGNvdXJhZ2UgdG8gYXNrIHF1ZXN0aW9ucywgY2hlY2sgc291cmNlcywgYW5kIHVwZGF0ZSB5b3VyIHZpZXcuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogU2NpZW50aXN0cywgam91cm5hbGlzdHMsIGFuZCBncmVhdCB0aGlua2VycyBhY3RpdmVseSBsb29rIGZvciBhbmdsZXMgdGhhdCBjb3VsZCBwcm92ZSB0aGVtIHdyb25nXHUyMDE0YmVjYXVzZSB0cnV0aCBnZXRzIHN0cm9uZ2VyIHVuZGVyIHNjcnV0aW55LicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUFVaWkxFX1NURVBTOiBQdXp6bGVTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ2NhdmVfMWFfY2lyY2xlJyxcbiAgICBzdGFnZTogJ2NhdmUnLFxuICAgIHN0YWdlTGFiZWw6ICdTdGFnZSAxIFx1MjAyMiBUaGUgQ2F2ZSAoVHV0b3JpYWwgMS8yKScsXG4gICAgdGl0bGU6ICdUaGUgVHdvLUZhY2VkIENvbHVtbicsXG4gICAgb2JqZWN0aXZlOiAnUm90YXRlIHRoZSAzRCBjeWxpbmRlciB0byBjYXN0IGEgQ2lyY2xlIHNoYWRvdycsXG4gICAgbW9kZWxQYXRoOiAnYXNzZXRzL21vZGVscy9wdXp6bGVfY3lsaW5kZXJfcHJpc20uZ2xiJyxcbiAgICB0YXJnZXRFdWxlcjogW01hdGguUEkgLyAyLCAwLCAwXSxcbiAgICBzdGFydEV1bGVyOiBbMC4zNSwgMC43MiwgMC4yXSxcbiAgICBnbGludFBvaW50czogW1xuICAgICAgWzAsIDAuNjgsIDBdLFxuICAgICAgWzAsIC0wLjY4LCAwXSxcbiAgICAgIFswLjY0LCAwLCAwXSxcbiAgICAgIFstMC42NCwgMCwgMF0sXG4gICAgXSxcbiAgICBzY2FsZTogMS4wNSxcbiAgICBtYXRjaFRocmVzaG9sZDogMC44OCxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ3BlcnNwZWN0aXZlJyxcbiAgICB0dXRvcmlhbFRleHQ6XG4gICAgICAnRHJhZyBhbnl3aGVyZSAob3IgdXNlIEFycm93IEtleXMgLyBXQVNEKSB0byByb3RhdGUgdGhlIDNEIG9iamVjdC4gRm9sbG93IHRoZSBnbG93aW5nIGdvbGRlbiBnbGludHMgdG8gbWF0Y2ggdGhlIENpcmNsZSBvdXRsaW5lIG9uIHRoZSBjYXZlIHdhbGwhJyxcbiAgICBzb2x2ZU1lc3NhZ2U6ICdDaXJjbGUgTWF0Y2hlZCEgTm93IHdhdGNoIHdoYXQgaGFwcGVucyBmcm9tIGFub3RoZXIgYW5nbGUuLi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXZlXzFiX3JlY3RhbmdsZScsXG4gICAgc3RhZ2U6ICdjYXZlJyxcbiAgICBzdGFnZUxhYmVsOiAnU3RhZ2UgMSBcdTIwMjIgVGhlIENhdmUgKFR1dG9yaWFsIDIvMiknLFxuICAgIHRpdGxlOiAnU2FtZSBPYmplY3QsIE5ldyBTaGFkb3cnLFxuICAgIG9iamVjdGl2ZTogJ1JvdGF0ZSB0aGUgZXhhY3Qgc2FtZSBjeWxpbmRlciB0byBjYXN0IGEgUmVjdGFuZ2xlIHNoYWRvdycsXG4gICAgbW9kZWxQYXRoOiAnYXNzZXRzL21vZGVscy9wdXp6bGVfY3lsaW5kZXJfcHJpc20uZ2xiJyxcbiAgICB0YXJnZXRFdWxlcjogWzAsIDAsIDBdLFxuICAgIHN0YXJ0RXVsZXI6IFtNYXRoLlBJIC8gMiwgMC4xNSwgMC4xXSxcbiAgICBnbGludFBvaW50czogW1xuICAgICAgWzAsIDAuNjgsIDBdLFxuICAgICAgWzAsIC0wLjY4LCAwXSxcbiAgICAgIFswLjY0LCAwLjUyLCAwXSxcbiAgICAgIFstMC42NCwgLTAuNTIsIDBdLFxuICAgIF0sXG4gICAgc2NhbGU6IDEuMDUsXG4gICAgbWF0Y2hUaHJlc2hvbGQ6IDAuODcsXG4gICAgaW50cm9Db25jZXB0SWQ6ICdwcm9qZWN0aW9uJyxcbiAgICB0dXRvcmlhbFRleHQ6XG4gICAgICAnU2FtZSAzRCBjeWxpbmRlclx1MjAxNGRpZmZlcmVudCBhbmdsZSEgUm90YXRlIGl0IDkwIGRlZ3JlZXMgc28gaXRzIHNpZGUgY2FzdHMgYSB0YWxsIFJlY3RhbmdsZSBzaGFkb3cuJyxcbiAgICBzb2x2ZU1lc3NhZ2U6ICdPbmUgM0QgdHJ1dGgsIHR3byB0b3RhbGx5IGRpZmZlcmVudCAyRCBzaGFkb3dzIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhdmVfMl9iaXJkJyxcbiAgICBzdGFnZTogJ2NhdmUnLFxuICAgIHN0YWdlTGFiZWw6ICdTdGFnZSAxIFx1MjAyMiBUaGUgQ2F2ZSAoUHV6emxlIDIgb2YgMyknLFxuICAgIHRpdGxlOiAnQmlyZCBvciBNb3VudGFpbj8nLFxuICAgIG9iamVjdGl2ZTogJ1JvdGF0ZSB0aGUgYnJvbnplIGNoaW1lcmEgdG8gcmV2ZWFsIHRoZSBTb2FyaW5nIEJpcmQnLFxuICAgIG1vZGVsUGF0aDogJ2Fzc2V0cy9tb2RlbHMvcHV6emxlX2JpcmRfbW91bnRhaW4uZ2xiJyxcbiAgICB0YXJnZXRFdWxlcjogWzAsIDAsIDBdLFxuICAgIHN0YXJ0RXVsZXI6IFswLjU1LCAxLjQ1LCAtMC4zXSxcbiAgICBnbGludFBvaW50czogW1xuICAgICAgWy0xLjE4LCAwLjM2LCAwXSxcbiAgICAgIFsxLjE4LCAwLjM2LCAwXSxcbiAgICAgIFswLCAwLjU0LCAwXSxcbiAgICAgIFswLCAtMC40NSwgMF0sXG4gICAgXSxcbiAgICBzY2FsZTogMC44NixcbiAgICBtYXRjaFRocmVzaG9sZDogMC44MixcbiAgICB0dXRvcmlhbFRleHQ6XG4gICAgICAnRnJvbSB0aGUgc2lkZSB0aGlzIGxvb2tzIGxpa2UgYSBqYWdnZWQgbW91bnRhaW4gcmlkZ2UuIFJvdGF0ZSBpdCB0byBmaW5kIHRoZSBoaWRkZW4gU29hcmluZyBCaXJkIHNpbGhvdWV0dGUhJyxcbiAgICBzb2x2ZU1lc3NhZ2U6ICdDbGFyaXR5ISBTdXJmYWNlIHNoYWRvd3MgaGlkZSB3aGF0IGxpZXMgaW4gZGVwdGguJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2F2ZV8zX2VjaG9fY3ViZScsXG4gICAgc3RhZ2U6ICdjYXZlJyxcbiAgICBzdGFnZUxhYmVsOiAnU3RhZ2UgMSBcdTIwMjIgVGhlIENhdmUgKFB1enpsZSAzIG9mIDMpJyxcbiAgICB0aXRsZTogJ0JyZWFraW5nIHRoZSBFY2hvIENoYW1iZXInLFxuICAgIG9iamVjdGl2ZTogJ1RpbHQgdGhlIGhvbGxvdyBmcmFtZSB0byByZXZlYWwgdGhlIEhleGFnb25hbCBTdGFyJyxcbiAgICBtb2RlbFBhdGg6ICdhc3NldHMvbW9kZWxzL3B1enpsZV9lY2hvX2N1YmUuZ2xiJyxcbiAgICB0YXJnZXRFdWxlcjogWzAuNjE1LCBNYXRoLlBJIC8gNCwgMF0sXG4gICAgc3RhcnRFdWxlcjogWzAuMDUsIDAuMDgsIDAuMF0sXG4gICAgZ2xpbnRQb2ludHM6IFtcbiAgICAgIFswLjYyLCAwLjYyLCAwLjYyXSxcbiAgICAgIFstMC42MiwgLTAuNjIsIC0wLjYyXSxcbiAgICAgIFswLjYyLCAtMC42MiwgMC42Ml0sXG4gICAgICBbLTAuNjIsIDAuNjIsIC0wLjYyXSxcbiAgICBdLFxuICAgIHNjYWxlOiAwLjk4LFxuICAgIG1hdGNoVGhyZXNob2xkOiAwLjgwLFxuICAgIGludHJvQ29uY2VwdElkOiAnZWNob19jaGFtYmVyJyxcbiAgICBzb2x2ZU1lc3NhZ2U6ICdUaGUgY2F2ZSBvcGVucyEgU3RlcHBpbmcgb3V0IGludG8gdGhlIHN1bmxpZ2h0Li4uJyxcbiAgICB0cmlnZ2Vyc1N1bmxpZ2h0VHJhbnNpdGlvbjogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3VuXzRfb3dsX2tleScsXG4gICAgc3RhZ2U6ICdzdW5saWdodCcsXG4gICAgc3RhZ2VMYWJlbDogJ1N0YWdlIDMgXHUyMDIyIFN1bmxpdCBPYnNlcnZhdG9yeSAoMSBvZiAyKScsXG4gICAgdGl0bGU6ICdUaGUgS2V5IG9mIENsYXJpdHknLFxuICAgIG9iamVjdGl2ZTogJ0FsaWduIHRoZSBzdW5saXQgdG90ZW0gdG8gY2FzdCB0aGUgT3dsIEtleSBzaWxob3VldHRlJyxcbiAgICBtb2RlbFBhdGg6ICdhc3NldHMvbW9kZWxzL3B1enpsZV9zdW5fa2V5LmdsYicsXG4gICAgdGFyZ2V0RXVsZXI6IFswLCAwLCAwXSxcbiAgICBzdGFydEV1bGVyOiBbMC44NSwgLTEuMjUsIDAuNl0sXG4gICAgZ2xpbnRQb2ludHM6IFtcbiAgICAgIFstMC4yOCwgMC44OCwgMF0sXG4gICAgICBbMC4yOCwgMC44OCwgMF0sXG4gICAgICBbMC4zNiwgLTAuNDUsIDBdLFxuICAgICAgWzAsIC0wLjgyLCAwXSxcbiAgICBdLFxuICAgIHNjYWxlOiAwLjkyLFxuICAgIG1hdGNoVGhyZXNob2xkOiAwLjgwLFxuICAgIHNvbHZlTWVzc2FnZTogJ093bCBLZXkgYWxpZ25lZCEgUmVhZHkgZm9yIGEgVHJ1dGggQ2hlY2twb2ludC4nLFxuICAgIGFmdGVyQ2hlY2twb2ludElkOiAnY3BfMl9lY2hvX2NoYW1iZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdW5fNV9zY2FsZXMnLFxuICAgIHN0YWdlOiAnc3VubGlnaHQnLFxuICAgIHN0YWdlTGFiZWw6ICdTdGFnZSAzIFx1MjAyMiBTdW5saXQgT2JzZXJ2YXRvcnkgKDIgb2YgMiknLFxuICAgIHRpdGxlOiAnVGhlIFNjYWxlcyBvZiBUcnV0aCcsXG4gICAgb2JqZWN0aXZlOiAnQmFsYW5jZSB0aGUgYXN0cm9sYWJlIHRvIGNhc3QgdGhlIFNjYWxlcyBvZiBUcnV0aCcsXG4gICAgbW9kZWxQYXRoOiAnYXNzZXRzL21vZGVscy9wdXp6bGVfcHJpc21fY29tcGFzcy5nbGInLFxuICAgIHRhcmdldEV1bGVyOiBbMCwgMCwgMF0sXG4gICAgc3RhcnRFdWxlcjogWy0wLjcsIDEuMzUsIC0wLjU1XSxcbiAgICBnbGludFBvaW50czogW1xuICAgICAgWy0wLjc4LCAwLjQyLCAwXSxcbiAgICAgIFswLjc4LCAwLjQyLCAwXSxcbiAgICAgIFswLCAwLjg0LCAwXSxcbiAgICAgIFswLCAtMC43OCwgMF0sXG4gICAgXSxcbiAgICBzY2FsZTogMC44OCxcbiAgICBtYXRjaFRocmVzaG9sZDogMC44MCxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ2ludGVsbGVjdHVhbF9odW1pbGl0eScsXG4gICAgc29sdmVNZXNzYWdlOiAnUGVyZmVjdCBiYWxhbmNlISBGaW5hbCBUcnV0aCBDaGVja3BvaW50IGFoZWFkLicsXG4gICAgYWZ0ZXJDaGVja3BvaW50SWQ6ICdjcF8zX2h1bWlsaXR5JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDSEVDS1BPSU5UUzogUmVjb3JkPHN0cmluZywgVHJ1dGhDaGVja3BvaW50PiA9IHtcbiAgY3BfMV9wZXJzcGVjdGl2ZToge1xuICAgIGlkOiAnY3BfMV9wZXJzcGVjdGl2ZScsXG4gICAgbnVtYmVyOiAxLFxuICAgIHRvdGFsOiAzLFxuICAgIHRpdGxlOiAnVHJ1dGggQ2hlY2twb2ludDogQmV5b25kIHRoZSBXYWxsJyxcbiAgICBzY2VuYXJpbzpcbiAgICAgICdJbnNpZGUgdGhlIGNhdmUsIG9uZSBwcmlzb25lciBpbnNpc3RzIHRoZSBjeWxpbmRlciBpcyBcImRlZmluaXRlbHkgYSBDaXJjbGUsXCIgd2hpbGUgYW5vdGhlciBzd2VhcnMgaXQgaXMgXCJvYnZpb3VzbHkgYSBSZWN0YW5nbGUuXCIgV2hvIGlzIHJpZ2h0XHUyMDE0YW5kIHdoYXQgaXMgdGhlIGRlZXBlciBsZXNzb24/JyxcbiAgICBjb25jZXB0SWQ6ICdzdW5saWdodF9nbGFyZScsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJ09ubHkgdGhlIGZpcnN0IHByaXNvbmVyIGlzIHJpZ2h0OyBzaGFkb3dzIG5ldmVyIGxpZS4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnTm90IHF1aXRlISBFYWNoIHNoYWRvdyBpcyByZWFsLCB5ZXQgaW5jb21wbGV0ZS4gUmVtZW1iZXIgaG93IHJvdGF0aW5nIHRoZSBzYW1lIGN5bGluZGVyIHJldmVhbGVkIGJvdGggc2hhcGVzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJ0JvdGggc2VlIHJlYWwgc2hhZG93cywgeWV0IGJvdGggbWlzcyB0aGUgZnVsbCAzRCB0cnV0aCB1bnRpbCB0aGV5IGNoYW5nZSBhbmdsZXMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnU3BvdCBvbiEgU2VlaW5nIGZyb20gbXVsdGlwbGUgcGVyc3BlY3RpdmVzIHRyYW5zZm9ybXMgYSBkZWJhdGUgb3ZlciBmbGF0IHNoYWRvd3MgaW50byBzaGFyZWQgdW5kZXJzdGFuZGluZyBvZiB0aGUgM0QgcmVhbGl0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdOZWl0aGVyIHNoYWRvdyBleGlzdHM7IHdlIGNhbiBuZXZlciBrbm93IGFueXRoaW5nIGFib3V0IHRoZSBvYmplY3QuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1dlIENBTiBsZWFybiB0aGUgdHJ1dGghIEJ5IG1vdmluZyBhcm91bmQgdGhlIG9iamVjdCBhbmQgY29tcGFyaW5nIGFuZ2xlcywgd2UgcGllY2UgdG9nZXRoZXIgdGhlIHJlYWwgM0QgZm9ybS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICBjcF8yX2VjaG9fY2hhbWJlcjoge1xuICAgIGlkOiAnY3BfMl9lY2hvX2NoYW1iZXInLFxuICAgIG51bWJlcjogMixcbiAgICB0b3RhbDogMyxcbiAgICB0aXRsZTogJ1RydXRoIENoZWNrcG9pbnQ6IFRoZSBBbGdvcml0aG1pYyBDYXZlJyxcbiAgICBzY2VuYXJpbzpcbiAgICAgICdZb3VyIHZpZGVvIGZlZWQgb25seSBzaG93cyBwb3N0cyBhZ3JlZWluZyB3aXRoIG9uZSBoZWF0ZWQgb3BpbmlvbiBhYm91dCBhIHNjaG9vbCBwb2xpY3kuIEV2ZXJ5b25lIGluIHRoZSBjb21tZW50cyBhZ3JlZXMgdG9vLiBIb3cgaXMgdGhpcyBsaWtlIFBsYXRvXFwncyBDYXZlPycsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJ1RoZSBhbGdvcml0aG0gcHJvamVjdHMgb25lIGZhbWlsaWFyIGFuZ2xlIG9uIHRoZSB3YWxsLCBjcmVhdGluZyBhIG1vZGVybiBFY2hvIENoYW1iZXIuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnRXhhY3RseSEgSnVzdCBsaWtlIGNoYWluZWQgY2F2ZSBkd2VsbGVycyBzZWVpbmcgb25lIHdhbGwsIGEgcGVyc29uYWxpemVkIGZlZWQgaGlkZXMgb3RoZXIgdmlld3BvaW50cyB1bmxlc3MgeW91IGRlbGliZXJhdGVseSBsb29rIG91dHNpZGUgaXQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnSXQgbWVhbnMgZXZlcnlvbmUgaW4gdGhlIHJlYWwgd29ybGQgbXVzdCBhZ3JlZSB3aXRoIHlvdXIgZmVlZC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2FyZWZ1bCEgQSBmZWVkIGlzIGN1cmF0ZWQgdG8ga2VlcCB5b3Ugd2F0Y2hpbmdcdTIwMTRpdCByZWZsZWN0cyB5b3VyIHBhc3QgY2xpY2tzLCBub3QgdGhlIHdob2xlIHBvcHVsYXRpb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnSXQgcHJvdmVzIHlvdSBzaG91bGQgc3RvcCByZWFkaW5nIG5ld3Mgb3IgbGVhcm5pbmcgb25saW5lIGFsdG9nZXRoZXIuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1lvdSBkb25cXCd0IGhhdmUgdG8gcXVpdCBsZWFybmluZyEgSW5zdGVhZCwgY2hlY2sgbXVsdGlwbGUgcmVsaWFibGUgc291cmNlcyBhbmQgYXNrIHdoYXQgdmlld3BvaW50cyBtaWdodCBiZSBtaXNzaW5nLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIGNwXzNfaHVtaWxpdHk6IHtcbiAgICBpZDogJ2NwXzNfaHVtaWxpdHknLFxuICAgIG51bWJlcjogMyxcbiAgICB0b3RhbDogMyxcbiAgICB0aXRsZTogJ0ZpbmFsIENoZWNrcG9pbnQ6IEludGVsbGVjdHVhbCBIdW1pbGl0eScsXG4gICAgc2NlbmFyaW86XG4gICAgICAnWW91IHNlZSBhIGRyYW1hdGljIHZpcmFsIGhlYWRsaW5lIHRoYXQgbWFrZXMgeW91IGltbWVkaWF0ZWx5IHdhbnQgdG8gcmVwb3N0IGl0LiBXaGF0IGRvZXMgYSBcImxpZ2h0LXNlZWtlclwiIHdpdGggaW50ZWxsZWN0dWFsIGh1bWlsaXR5IGRvIGZpcnN0PycsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJ1NoYXJlIGl0IHJpZ2h0IGF3YXkgc28gZnJpZW5kcyBzZWUgaXQgZmlyc3QuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1JlYWN0aW5nIGluc3RhbnRseSBpcyBsaWtlIG1pc3Rha2luZyB0aGUgZmlyc3QgZmxpY2tlcmluZyBzaGFkb3cgZm9yIHRoZSB3aG9sZSB0cnV0aC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdQYXVzZSwgYXNrIFwiV2hhdCBhbmdsZSBhbSBJIG1pc3Npbmc/XCIsIGFuZCB2ZXJpZnkgdGhlIGZ1bGwgc291cmNlIGJlZm9yZSBzaGFyaW5nLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0JyaWxsaWFudCEgUGF1c2luZyB0byByb3RhdGUgdGhlIHByb2JsZW0gYW5kIGNoZWNrIGV2aWRlbmNlIGlzIGhvdyB5b3Ugc3RlcCBvdXQgb2YgdGhlIGNhdmUgaW4gZXZlcnlkYXkgbGlmZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdBc3N1bWUgZXZlcnkgaGVhZGxpbmUgaXMgY29tcGxldGVseSBmYWtlIHdpdGhvdXQgY2hlY2tpbmcuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0Rpc21pc3NpbmcgZXZlcnl0aGluZyBibGluZGx5IGlzIGp1c3QgYW5vdGhlciBkYXJrIGNhdmUuIFRydWUgY2xhcml0eSBjb21lcyBmcm9tIGN1cmlvdXMsIGNhcmVmdWwgdmVyaWZpY2F0aW9uLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG59O1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBmaXJlU291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmaXJlR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmaXJlQnVmZmVyOiBBdWRpb0J1ZmZlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGN1cnJlbnRTdGFnZTogJ2NhdmUnIHwgJ3N1bmxpZ2h0JyA9ICdjYXZlJztcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzaGFkb3dzX2JleW9uZF9jYXZlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgY2F2ZV9iZ206ICdhc3NldHMvYXVkaW8vY2F2ZV9iZ20ubXAzJyxcbiAgICAgIHN1bmxpZ2h0X2JnbTogJ2Fzc2V0cy9hdWRpby9zdW5saWdodF9iZ20ubXAzJyxcbiAgICAgIGJlbGxfY2xhcml0eTogJ2Fzc2V0cy9hdWRpby9zZnhfYmVsbF9jbGFyaXR5LndhdicsXG4gICAgICBnbGFyZV9zd2VsbDogJ2Fzc2V0cy9hdWRpby9zZnhfZ2xhcmVfc3dlbGwud2F2JyxcbiAgICAgIHJvdGF0ZV90aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb3RhdGVfdGljay53YXYnLFxuICAgICAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG4gICAgICBjaGVja3BvaW50X2NvcnJlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2NoZWNrcG9pbnRfY29ycmVjdC53YXYnLFxuICAgICAgY2hlY2twb2ludF9oaW50OiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGVja3BvaW50X2hpbnQud2F2JyxcbiAgICB9KTtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgdW5sb2NrQW5kU3RhcnQoc3RhZ2U6ICdjYXZlJyB8ICdzdW5saWdodCcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmN1cnJlbnRTdGFnZSA9IHN0YWdlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgYXdhaXQgdGhpcy5wcmVsb2FkKCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oc3RhZ2UgPT09ICdjYXZlJyA/ICdjYXZlX2JnbScgOiAnc3VubGlnaHRfYmdtJywge1xuICAgICAgbG9vcDogdHJ1ZSxcbiAgICAgIHZvbHVtZTogc3RhZ2UgPT09ICdjYXZlJyA/IDAuNTIgOiAwLjQ4LFxuICAgICAgZmFkZU1zOiA5MDAsXG4gICAgfSk7XG5cbiAgICBpZiAoc3RhZ2UgPT09ICdjYXZlJykge1xuICAgICAgYXdhaXQgdGhpcy5zdGFydEZpcmVBbWJpZW5jZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0b3BGaXJlQW1iaWVuY2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIHN0YXJ0RmlyZUFtYmllbmNlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBiZ21HYWluID0gdGhpcy5hdWRpby5iZ21HYWluO1xuICAgIGlmICghY3R4IHx8ICFiZ21HYWluKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZmlyZVNvdXJjZSkgcmV0dXJuO1xuXG4gICAgdHJ5IHtcbiAgICAgIGlmICghdGhpcy5maXJlQnVmZmVyKSB7XG4gICAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKCdhc3NldHMvYXVkaW8vc2Z4X2ZpcmVfY3JhY2tsZS53YXYnKTtcbiAgICAgICAgaWYgKCFyZXMub2spIHJldHVybjtcbiAgICAgICAgY29uc3QgYXJyID0gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgICAgIHRoaXMuZmlyZUJ1ZmZlciA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNyYyA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIHNyYy5idWZmZXIgPSB0aGlzLmZpcmVCdWZmZXI7XG4gICAgICBzcmMubG9vcCA9IHRydWU7XG5cbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBjdHguY3VycmVudFRpbWUpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuNDUsIGN0eC5jdXJyZW50VGltZSArIDEuMCk7XG5cbiAgICAgIHNyYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgc3JjLnN0YXJ0KCk7XG4gICAgICB0aGlzLmZpcmVTb3VyY2UgPSBzcmM7XG4gICAgICB0aGlzLmZpcmVHYWluID0gZ2FpbjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHMgd2l0aG91dCBmdWxsIGF1ZGlvIGRlY29kZVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdG9wRmlyZUFtYmllbmNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmZpcmVHYWluICYmIHRoaXMuYXVkaW8uY29udGV4dCkge1xuICAgICAgY29uc3Qgbm93ID0gdGhpcy5hdWRpby5jb250ZXh0LmN1cnJlbnRUaW1lO1xuICAgICAgdGhpcy5maXJlR2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcyhub3cpO1xuICAgICAgdGhpcy5maXJlR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKHRoaXMuZmlyZUdhaW4uZ2Fpbi52YWx1ZSwgbm93KTtcbiAgICAgIHRoaXMuZmlyZUdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuOCk7XG4gICAgfVxuICAgIGNvbnN0IHNyYyA9IHRoaXMuZmlyZVNvdXJjZTtcbiAgICB0aGlzLmZpcmVTb3VyY2UgPSBudWxsO1xuICAgIHRoaXMuZmlyZUdhaW4gPSBudWxsO1xuICAgIGlmIChzcmMpIHtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIHNyYy5zdG9wKCk7XG4gICAgICAgICAgc3JjLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgLy8gaWdub3JlXG4gICAgICAgIH1cbiAgICAgIH0sIDg1MCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyYW5zaXRpb25Ub1N1bmxpZ2h0KCk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFN0YWdlID0gJ3N1bmxpZ2h0JztcbiAgICB0aGlzLnN0b3BGaXJlQW1iaWVuY2UoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dsYXJlX3N3ZWxsJywgeyB2b2x1bWU6IDAuODUsIG1pbkdhcE1zOiA1MDAgfSk7XG4gICAgdGhpcy5hdWRpby5wbGF5QmdtKCdzdW5saWdodF9iZ20nLCB7XG4gICAgICBsb29wOiB0cnVlLFxuICAgICAgdm9sdW1lOiAwLjUsXG4gICAgICBmYWRlTXM6IDIyMDAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdHJhbnNpdGlvblRvQ2F2ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRTdGFnZSA9ICdjYXZlJztcbiAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2NhdmVfYmdtJywge1xuICAgICAgbG9vcDogdHJ1ZSxcbiAgICAgIHZvbHVtZTogMC41MixcbiAgICAgIGZhZGVNczogMTIwMCxcbiAgICB9KTtcbiAgICB2b2lkIHRoaXMuc3RhcnRGaXJlQW1iaWVuY2UoKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xhcml0eUJlbGwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdiZWxsX2NsYXJpdHknLCB7IHZvbHVtZTogMC45LCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlSb3RhdGVUaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncm90YXRlX3RpY2snLCB7IHZvbHVtZTogMC4yNSwgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogOTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVpQ2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1aV9jbGljaycsIHsgdm9sdW1lOiAwLjUsIG1pbkdhcE1zOiA1MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2hlY2twb2ludENvcnJlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaGVja3BvaW50X2NvcnJlY3QnLCB7IHZvbHVtZTogMC43OCwgbWluR2FwTXM6IDE1MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2hlY2twb2ludEhpbnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaGVja3BvaW50X2hpbnQnLCB7IHZvbHVtZTogMC41NSwgbWluR2FwTXM6IDE1MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YWdlKCk6ICdjYXZlJyB8ICdzdW5saWdodCcge1xuICAgIHJldHVybiB0aGlzLmN1cnJlbnRTdGFnZTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuc3RvcEZpcmVBbWJpZW5jZSgpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMgfSBmcm9tICcuL2NvbnRlbnQnO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0RW50cnksIFB1enpsZVN0ZXAsIFRydXRoQ2hlY2twb2ludCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJSGFuZGxlcnMge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbkhpbnQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25PcGVuSm91cm5hbDogKCkgPT4gdm9pZDtcbiAgb25DbG9zZUpvdXJuYWw6ICgpID0+IHZvaWQ7XG4gIG9uQ2xvc2VDb25jZXB0OiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdENoZWNrcG9pbnRDaG9pY2U6IChpbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkNvbnRpbnVlQ2hlY2twb2ludDogKCkgPT4gdm9pZDtcbiAgb25QbGF5QWdhaW46ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290JykhO1xuXG4gIHByaXZhdGUgaHVkRXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXllYnJvdycpITtcbiAgcHJpdmF0ZSBodWRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGl0bGUnKSE7XG4gIHByaXZhdGUgaHVkU3VidGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN1YnRpdGxlJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBtdXRlSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWljb24nKSE7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1iYW5uZXInKSE7XG4gIHByaXZhdGUgdHV0U3RlcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcCcpITtcbiAgcHJpdmF0ZSB0dXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10ZXh0JykhO1xuXG4gIHByaXZhdGUgYWxpZ25QY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxpZ24tcGN0JykhO1xuICBwcml2YXRlIGFsaWduRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGlnbi1maWxsJykhO1xuICBwcml2YXRlIGNvbnRyb2xzSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9scy1oaW50JykhO1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRhZycpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdEV4YW1wbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1leGFtcGxlJykhO1xuXG4gIHByaXZhdGUgY2hlY2twb2ludE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoZWNrcG9pbnQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY2hlY2twb2ludFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGVja3BvaW50LXRhZycpITtcbiAgcHJpdmF0ZSBjaGVja3BvaW50VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hlY2twb2ludC10aXRsZScpITtcbiAgcHJpdmF0ZSBjaGVja3BvaW50Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGVja3BvaW50LWJvZHknKSE7XG4gIHByaXZhdGUgY2hlY2twb2ludENob2ljZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hlY2twb2ludC1jaG9pY2VzJykhO1xuICBwcml2YXRlIGNoZWNrcG9pbnRGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGVja3BvaW50LWZlZWRiYWNrJykhO1xuICBwcml2YXRlIGJ0bkNoZWNrcG9pbnRDb250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2hlY2twb2ludC1jb250aW51ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgam91cm5hbE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2pvdXJuYWwtbW9kYWwnKSE7XG4gIHByaXZhdGUgam91cm5hbExpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnam91cm5hbC1saXN0JykhO1xuXG4gIHByaXZhdGUgdmljdG9yeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3RvcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgdmljdG9yeVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc2NvcmUnKSE7XG4gIHByaXZhdGUgdmljdG9yeUNvbmNlcHRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3RvcnktY29uY2VwdHMnKSE7XG5cbiAgcHJpdmF0ZSBnbGFyZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xhcmUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBnbGFyZUNhcHRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xhcmUtY2FwdGlvbicpITtcbiAgcHJpdmF0ZSBjbGFyaXR5VG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xhcml0eS10b2FzdCcpITtcblxuICBwcml2YXRlIHRvYXN0VGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2hvaWNlQnV0dG9uczogSFRNTEJ1dHRvbkVsZW1lbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgaGFuZGxlcnM6IFVJSGFuZGxlcnMpIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblN0YXJ0KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25IaW50KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25Ub2dnbGVNdXRlKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tam91cm5hbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25PcGVuSm91cm5hbCgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWpvdXJuYWwtY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZXJzLm9uQ2xvc2VKb3VybmFsKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25DbG9zZUNvbmNlcHQoKSk7XG4gICAgdGhpcy5idG5DaGVja3BvaW50Q29udGludWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZXJzLm9uQ29udGludWVDaGVja3BvaW50KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25QbGF5QWdhaW4oKSk7XG5cbiAgICAvLyBEZXZpY2UtYXdhcmUgY29udHJvbCBoaW50XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy5jb250cm9sc0hpbnQudGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnRHJhZyB3aXRoIG9uZSBmaW5nZXIgdG8gcm90YXRlIHRoZSAzRCBvYmplY3QnXG4gICAgICA6ICdEcmFnIHdpdGggbW91c2Ugb3IgcHJlc3MgQXJyb3cgS2V5cyAvIFdBU0QgdG8gcm90YXRlJztcbiAgfVxuXG4gIHB1YmxpYyBzZXRTdGFydFJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blN0YXJ0LmRhdGFzZXQuZ2F0ZSA9ICdyZWFkeSc7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdFbnRlciB0aGUgQ2F2ZSc7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudmljdG9yeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2hlY2twb2ludE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuam91cm5hbE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnZpY3RvcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUaGVtZU1vZGUoaXNTdW5saWdodDogYm9vbGVhbik6IHZvaWQge1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnRvZ2dsZSgnc3VubGlnaHQtbW9kZScsIGlzU3VubGlnaHQpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVB1enpsZUh1ZChzdGVwOiBQdXp6bGVTdGVwKTogdm9pZCB7XG4gICAgdGhpcy5odWRFeWVicm93LnRleHRDb250ZW50ID0gc3RlcC5zdGFnZUxhYmVsO1xuICAgIHRoaXMuaHVkVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMuaHVkU3VidGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLm9iamVjdGl2ZTtcblxuICAgIGlmIChzdGVwLnR1dG9yaWFsVGV4dCkge1xuICAgICAgdGhpcy50dXRTdGVwLnRleHRDb250ZW50ID0gc3RlcC5pZC5zdGFydHNXaXRoKCdjYXZlXzEnKSA/ICdJbnRlcmFjdGl2ZSBUdXRvcmlhbCcgOiAnUGVyc3BlY3RpdmUgQ2x1ZSc7XG4gICAgICB0aGlzLnR1dFRleHQudGV4dENvbnRlbnQgPSBzdGVwLnR1dG9yaWFsVGV4dDtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZVNjb3JlKHNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNjb3JlKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVNdXRlSWNvbihtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUljb24udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlQWxpZ25tZW50KGFsaWdubWVudDogbnVtYmVyLCB0aHJlc2hvbGQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIE5vcm1hbGl6ZSBkaXNwbGF5IHBlcmNlbnRhZ2UgY2xlYW5seSBzbyBoaXR0aW5nIHRocmVzaG9sZCByZWFkcyB+OTYtMTAwJVxuICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoYWxpZ25tZW50IC8gTWF0aC5tYXgoMC4wMSwgdGhyZXNob2xkKSkgKiAxMDApKTtcbiAgICB0aGlzLmFsaWduUGN0LnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuYWxpZ25GaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0KGNvbmNlcHQ6IENvbmNlcHRFbnRyeSk6IHZvaWQge1xuICAgIHRoaXMuaGlkZUNsYXJpdHlUb2FzdCgpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29uY2VwdFRhZy50ZXh0Q29udGVudCA9IGNvbmNlcHQudGFnO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gY29uY2VwdC50ZXJtO1xuICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBjb25jZXB0LmV4cGxhbmF0aW9uO1xuICAgIHRoaXMuY29uY2VwdEV4YW1wbGUudGV4dENvbnRlbnQgPSBjb25jZXB0LnJlYWxXb3JsZEV4YW1wbGU7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUNvbmNlcHQoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NoZWNrcG9pbnQoY3A6IFRydXRoQ2hlY2twb2ludCk6IHZvaWQge1xuICAgIHRoaXMuaGlkZUNsYXJpdHlUb2FzdCgpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2hlY2twb2ludFRhZy50ZXh0Q29udGVudCA9IGBUcnV0aCBDaGVja3BvaW50ICR7Y3AubnVtYmVyfSBvZiAke2NwLnRvdGFsfWA7XG4gICAgdGhpcy5jaGVja3BvaW50VGl0bGUudGV4dENvbnRlbnQgPSBjcC50aXRsZTtcbiAgICB0aGlzLmNoZWNrcG9pbnRCb2R5LnRleHRDb250ZW50ID0gY3Auc2NlbmFyaW87XG4gICAgdGhpcy5jaGVja3BvaW50RmVlZGJhY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5DaGVja3BvaW50Q29udGludWUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmNoZWNrcG9pbnRDaG9pY2VzLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuY2hvaWNlQnV0dG9ucyA9IFtdO1xuICAgIGNwLmNob2ljZXMuZm9yRWFjaCgoY2hvaWNlLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGNob2ljZS5sYWJlbDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25TZWxlY3RDaGVja3BvaW50Q2hvaWNlKGlkeCkpO1xuICAgICAgdGhpcy5jaGVja3BvaW50Q2hvaWNlcy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy5jaG9pY2VCdXR0b25zLnB1c2goYnRuKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2hlY2twb2ludE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dDaGVja3BvaW50RmVlZGJhY2soaW5kZXg6IG51bWJlciwgaXNDb3JyZWN0OiBib29sZWFuLCBmZWVkYmFjazogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgYnRuID0gdGhpcy5jaG9pY2VCdXR0b25zW2luZGV4XTtcbiAgICBpZiAoYnRuKSB7XG4gICAgICBidG4uY2xhc3NMaXN0LmFkZChpc0NvcnJlY3QgPyAnY29ycmVjdCcgOiAnaGludGVkJyk7XG4gICAgfVxuICAgIHRoaXMuY2hlY2twb2ludEZlZWRiYWNrLnRleHRDb250ZW50ID0gZmVlZGJhY2s7XG4gICAgdGhpcy5jaGVja3BvaW50RmVlZGJhY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAoaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmNob2ljZUJ1dHRvbnMuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgICBiLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5idG5DaGVja3BvaW50Q29udGludWUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhpZGVDaGVja3BvaW50KCk6IHZvaWQge1xuICAgIHRoaXMuY2hlY2twb2ludE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dKb3VybmFsKHVubG9ja2VkSWRzOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIHRoaXMuaGlkZUNsYXJpdHlUb2FzdCgpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuam91cm5hbExpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgaWYgKHVubG9ja2VkSWRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgZW1wdHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICBlbXB0eS5jbGFzc05hbWUgPSAnbW9kYWwtYm9keSc7XG4gICAgICBlbXB0eS50ZXh0Q29udGVudCA9ICdCZWdpbiB5b3VyIGpvdXJuZXkgdG8gZGlzY292ZXIgcGhpbG9zb3BoaWNhbCBjb25jZXB0cyEnO1xuICAgICAgdGhpcy5qb3VybmFsTGlzdC5hcHBlbmRDaGlsZChlbXB0eSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvciAoY29uc3QgaWQgb2YgdW5sb2NrZWRJZHMpIHtcbiAgICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2lkXTtcbiAgICAgICAgaWYgKCFjKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBpdGVtLmNsYXNzTmFtZSA9ICdqb3VybmFsLWl0ZW0nO1xuICAgICAgICBjb25zdCBoNCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2g0Jyk7XG4gICAgICAgIGg0LnRleHRDb250ZW50ID0gYy50ZXJtO1xuICAgICAgICBjb25zdCBwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgICAgICBwLnRleHRDb250ZW50ID0gYCR7Yy5leHBsYW5hdGlvbn0gJHtjLnJlYWxXb3JsZEV4YW1wbGV9YDtcbiAgICAgICAgaXRlbS5hcHBlbmRDaGlsZChoNCk7XG4gICAgICAgIGl0ZW0uYXBwZW5kQ2hpbGQocCk7XG4gICAgICAgIHRoaXMuam91cm5hbExpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuam91cm5hbE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGhpZGVKb3VybmFsKCk6IHZvaWQge1xuICAgIHRoaXMuam91cm5hbE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dDbGFyaXR5VG9hc3QobWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5jbGFyaXR5VG9hc3QudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuY2xhcml0eVRvYXN0LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVvdXQgIT09IG51bGwpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVvdXQpO1xuICAgIHRoaXMudG9hc3RUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5jbGFyaXR5VG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIDE4MDApO1xuICB9XG5cbiAgcHVibGljIGhpZGVDbGFyaXR5VG9hc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lb3V0KTtcbiAgICAgIHRoaXMudG9hc3RUaW1lb3V0ID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5jbGFyaXR5VG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICB9XG5cbiAgcHVibGljIHNldEdsYXJlU3RhdGUob3BhY2l0eTogbnVtYmVyLCBzaG93Q2FwdGlvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZ2xhcmVPdmVybGF5LnN0eWxlLm9wYWNpdHkgPSBTdHJpbmcoTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgb3BhY2l0eSkpKTtcbiAgICB0aGlzLmdsYXJlQ2FwdGlvbi5zdHlsZS5vcGFjaXR5ID0gc2hvd0NhcHRpb24gPyAnMScgOiAnMCc7XG4gIH1cblxuICBwdWJsaWMgc2hvd1ZpY3Rvcnkoc2NvcmU6IG51bWJlciwgdW5sb2NrZWRDb3VudDogbnVtYmVyLCB0b3RhbENvbmNlcHRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmhpZGVDbGFyaXR5VG9hc3QoKTtcbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnZpY3RvcnlTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzY29yZSk7XG4gICAgdGhpcy52aWN0b3J5Q29uY2VwdHMudGV4dENvbnRlbnQgPSBgJHt1bmxvY2tlZENvdW50fSAvICR7dG90YWxDb25jZXB0c31gO1xuICAgIHRoaXMudmljdG9yeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgZXh0cmFjdFRyaWFuZ2xlcywgU2lsaG91ZXR0ZU1hdGNoZXIsIHR5cGUgRXh0cmFjdGVkTWVzaERhdGEsIHR5cGUgUHJvamVjdGlvblBhcmFtcyB9IGZyb20gJy4vc2lsaG91ZXR0ZSc7XG5pbXBvcnQgdHlwZSB7IFB1enpsZVN0ZXAsIFdvcmxkU3RhZ2UgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IHdhcm11cFNoYWRlcnMgfSBmcm9tICcuL3NoYWRlcldhcm11cCc7XG5cbmNvbnN0IE9CSkVDVF9QT1MgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAxLjg1LCAwLjM1KTtcbmNvbnN0IExJR0hUX1BPUyA9IG5ldyBUSFJFRS5WZWN0b3IzKDAsIDEuNzIsIDMuNjUpO1xuY29uc3QgV0FMTF9aID0gLTMuMTU7XG5jb25zdCBXQUxMX0NFTlRFUl9ZID0gMi4wNTtcbmNvbnN0IFdBTExfSEFMRl9XID0gMi41NTtcbmNvbnN0IFdBTExfSEFMRl9IID0gMi41NTtcblxuZXhwb3J0IGludGVyZmFjZSBMb2FkZWRNb2RlbEVudHJ5IHtcbiAgc2NlbmU6IFRIUkVFLkdyb3VwO1xuICBtZXNoRGF0YTogRXh0cmFjdGVkTWVzaERhdGE7XG59XG5cbmV4cG9ydCBjbGFzcyBDYXZlV29ybGQge1xuICBwdWJsaWMgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXI7XG4gIHB1YmxpYyBzY2VuZTogVEhSRUUuU2NlbmU7XG4gIHB1YmxpYyBjYW1lcmE6IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhO1xuICBwdWJsaWMgbWF0Y2hlcjogU2lsaG91ZXR0ZU1hdGNoZXI7XG5cbiAgLy8gQ29uc3RhbnQgbGlnaHQgcmlnIChuZXZlciB0b2dnbGVkIHZpc2libGUgZHVyaW5nIGdhbWVwbGF5IHRvIHByZXZlbnQgc2hhZGVyIHJlY29tcGlsZXMpXG4gIHByaXZhdGUgaGVtaUxpZ2h0OiBUSFJFRS5IZW1pc3BoZXJlTGlnaHQ7XG4gIHByaXZhdGUgc2hhZG93U3BvdDogVEhSRUUuU3BvdExpZ2h0O1xuICBwcml2YXRlIGZpcmVQb2ludDogVEhSRUUuUG9pbnRMaWdodDtcbiAgcHJpdmF0ZSByaW1MaWdodDogVEhSRUUuRGlyZWN0aW9uYWxMaWdodDtcblxuICAvLyBFbnZpcm9ubWVudCBtZXNoZXNcbiAgcHJpdmF0ZSBjYXZlR3JvdXA6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIHN1bmxpZ2h0R3JvdXA6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIHNoYWRvd1dhbGxNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIGNhdmVSb2NrVGV4ITogVEhSRUUuVGV4dHVyZTtcbiAgcHJpdmF0ZSBzdW5saXRNYXJibGVUZXghOiBUSFJFRS5UZXh0dXJlO1xuICBwcml2YXRlIGRlY2FsTWVzaDogVEhSRUUuTWVzaDtcblxuICAvLyBTY3VscHR1cmUgc3RhZ2VcbiAgcHJpdmF0ZSBzY3VscHR1cmVQaXZvdDogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgZ2xpbnRHcm91cDogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgZ2xpbnRNZXNoZXM6IFRIUkVFLk1lc2hbXSA9IFtdO1xuICBwcml2YXRlIGdsaW50TWF0OiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcblxuICAvLyBGaXJlICYgZW1iZXIgcGFydGljbGVzIChJbnN0YW5jZWRNZXNoKVxuICBwcml2YXRlIGVtYmVyTWVzaDogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgcHJpdmF0ZSBlbWJlckRhdGE6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHo6IG51bWJlcjsgdnk6IG51bWJlcjsgcGhhc2U6IG51bWJlcjsgc2NhbGU6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIGZsYW1lQ29yZTogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBmbGFtZUNvcmVNYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuXG4gIC8vIE1vZGVsIGNhY2hlXG4gIHByaXZhdGUgbW9kZWxzID0gbmV3IE1hcDxzdHJpbmcsIExvYWRlZE1vZGVsRW50cnk+KCk7XG4gIHByaXZhdGUgYWN0aXZlTW9kZWxFbnRyeTogTG9hZGVkTW9kZWxFbnRyeSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFjdGl2ZVNjYWxlID0gMTtcbiAgcHJpdmF0ZSB0YXJnZXRRdWF0ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSBjdXJyZW50UXVhdCA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG4gIHByaXZhdGUgZGVzaXJlZFF1YXQgPSBuZXcgVEhSRUUuUXVhdGVybmlvbigpO1xuICBwcml2YXRlIGxhc3REZWNhbEhpZ2hsaWdodCA9IGZhbHNlO1xuXG4gIC8vIEVudmlyb25tZW50IGJsZW5kIHN0YXRlOiAwID0gQ2F2ZSBjaGlhcm9zY3VybywgMSA9IFZpYnJhbnQgU3VubGlnaHRcbiAgcHJpdmF0ZSBzdW5saWdodEJsZW5kID0gMDtcbiAgcHJpdmF0ZSB0YXJnZXRTdW5saWdodEJsZW5kID0gMDtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBoaW50Qm9vc3RUaW1lciA9IDA7XG4gIHByaXZhdGUgc29sdmVDZWxlYnJhdGVUaW1lciA9IDA7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBjYXZlQmcgPSBuZXcgVEhSRUUuQ29sb3IoMHgxNjBkMDgpO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bkJnID0gbmV3IFRIUkVFLkNvbG9yKDB4N2NjNGY1KTtcbiAgcHJpdmF0ZSByZWFkb25seSBjYXZlRm9nQ29sb3IgPSBuZXcgVEhSRUUuQ29sb3IoMHgxYTBmMDkpO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bkZvZ0NvbG9yID0gbmV3IFRIUkVFLkNvbG9yKDB4YzdlNmZmKTtcbiAgcHJpdmF0ZSByZWFkb25seSB0bXBDb2xvciA9IG5ldyBUSFJFRS5Db2xvcigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRtcE1hdDQgPSBuZXcgVEhSRUUuTWF0cml4NCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRtcFBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgdG1wU2NhbGUgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRtcFF1YXQgPSBuZXcgVEhSRUUuUXVhdGVybmlvbigpO1xuXG4gIHB1YmxpYyByZWFkb25seSBwcm9qZWN0aW9uUGFyYW1zOiBQcm9qZWN0aW9uUGFyYW1zID0ge1xuICAgIGxpZ2h0UG9zOiBMSUdIVF9QT1MsXG4gICAgb2JqZWN0UG9zOiBPQkpFQ1RfUE9TLFxuICAgIHdhbGxaOiBXQUxMX1osXG4gICAgd2FsbENlbnRlclk6IFdBTExfQ0VOVEVSX1ksXG4gICAgd2FsbEhhbGZXaWR0aDogV0FMTF9IQUxGX1csXG4gICAgd2FsbEhhbGZIZWlnaHQ6IFdBTExfSEFMRl9ILFxuICB9O1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFRIUkVFLldlYkdMUmVuZGVyZXIoeyBjYW52YXMsIGFudGlhbGlhczogdHJ1ZSwgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScgfSk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRQaXhlbFJhdGlvKE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpKTtcbiAgICB0aGlzLnJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nID0gVEhSRUUuQUNFU0ZpbG1pY1RvbmVNYXBwaW5nO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMTU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAudHlwZSA9IFRIUkVFLlBDRlNoYWRvd01hcDtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSB0aGlzLmNhdmVCZy5jbG9uZSgpO1xuICAgIHRoaXMuc2NlbmUuZm9nID0gbmV3IFRIUkVFLkZvZ0V4cDIodGhpcy5jYXZlRm9nQ29sb3IuZ2V0SGV4KCksIDAuMDQ1KTtcblxuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQ4LCB3aW5kb3cuaW5uZXJXaWR0aCAvIE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lckhlaWdodCksIDAuMSwgODApO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnNldCgwLCAyLjI1LCA0Ljk1KTtcbiAgICB0aGlzLmNhbWVyYS5sb29rQXQoMCwgMS45MiwgLTEuNik7XG5cbiAgICB0aGlzLm1hdGNoZXIgPSBuZXcgU2lsaG91ZXR0ZU1hdGNoZXIoKTtcblxuICAgIC8vIDEuIENvbnN0YW50IExpZ2h0IFJpZyAoZ2VuZXJvdXMgY2hpYXJvc2N1cm8gZmlsbCA+PSAwLjk1IHNvIGRhcmsgY2F2ZSBzdGF5cyBsZWdpYmxlISlcbiAgICB0aGlzLmhlbWlMaWdodCA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhmZmNiOGMsIDB4M2IyNDE2LCAxLjA1KTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmhlbWlMaWdodCk7XG5cbiAgICAvLyBQcmltYXJ5IHNoYWRvdy1jYXN0aW5nIHByb2plY3Rpb24gbGlnaHQgKGZpcmVsaWdodCBpbiBjYXZlIC0+IGdvbGRlbiBzdW5iZWFtIGluIHN1bmxpZ2h0KVxuICAgIHRoaXMuc2hhZG93U3BvdCA9IG5ldyBUSFJFRS5TcG90TGlnaHQoMHhmZmE0NDgsIDgyLCAyNCwgTWF0aC5QSSAqIDAuMjgsIDAuMzUsIDEuNCk7XG4gICAgdGhpcy5zaGFkb3dTcG90LnBvc2l0aW9uLmNvcHkoTElHSFRfUE9TKTtcbiAgICB0aGlzLnNoYWRvd1Nwb3QudGFyZ2V0LnBvc2l0aW9uLnNldCgwLCBXQUxMX0NFTlRFUl9ZLCBXQUxMX1opO1xuICAgIHRoaXMuc2hhZG93U3BvdC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnNoYWRvd1Nwb3Quc2hhZG93Lm1hcFNpemUuc2V0KDEwMjQsIDEwMjQpO1xuICAgIHRoaXMuc2hhZG93U3BvdC5zaGFkb3cuY2FtZXJhLm5lYXIgPSAxLjA7XG4gICAgdGhpcy5zaGFkb3dTcG90LnNoYWRvdy5jYW1lcmEuZmFyID0gMTQuMDtcbiAgICB0aGlzLnNoYWRvd1Nwb3Quc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuc2hhZG93U3BvdCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zaGFkb3dTcG90LnRhcmdldCk7XG5cbiAgICAvLyBMb2NhbCBmbGlja2VyaW5nIGJyYXppZXIgZ2xvd1xuICAgIHRoaXMuZmlyZVBvaW50ID0gbmV3IFRIUkVFLlBvaW50TGlnaHQoMHhmZjdiMjksIDE0LCAxMCwgMS42KTtcbiAgICB0aGlzLmZpcmVQb2ludC5wb3NpdGlvbi5zZXQoMCwgMS4zMiwgMy4xNSk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5maXJlUG9pbnQpO1xuXG4gICAgLy8gUmltIC8gU3VubGlnaHQgZmlsbCBkaXJlY3Rpb25hbCBsaWdodFxuICAgIHRoaXMucmltTGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZTZiMywgMS4yKTtcbiAgICB0aGlzLnJpbUxpZ2h0LnBvc2l0aW9uLnNldCg0LjUsIDYuNSwgNC4wKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnJpbUxpZ2h0KTtcblxuICAgIC8vIDIuIFNoYWRvdyBXYWxsICYgVGFyZ2V0IFNpbGhvdWV0dGUgRGVjYWxcbiAgICB0aGlzLnNoYWRvd1dhbGxNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZDliZmEwLFxuICAgICAgcm91Z2huZXNzOiAwLjg4LFxuICAgICAgbWV0YWxuZXNzOiAwLjA0LFxuICAgIH0pO1xuICAgIGNvbnN0IHNoYWRvd1dhbGwgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgxMSwgNy4yKSwgdGhpcy5zaGFkb3dXYWxsTWF0KTtcbiAgICBzaGFkb3dXYWxsLnBvc2l0aW9uLnNldCgwLCAyLjMsIFdBTExfWik7XG4gICAgc2hhZG93V2FsbC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnNjZW5lLmFkZChzaGFkb3dXYWxsKTtcblxuICAgIGNvbnN0IGRlY2FsTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy5tYXRjaGVyLmRlY2FsVGV4dHVyZSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBvcGFjaXR5OiAwLjk0LFxuICAgIH0pO1xuICAgIHRoaXMuZGVjYWxNZXNoID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeShXQUxMX0hBTEZfVyAqIDIsIFdBTExfSEFMRl9IICogMiksXG4gICAgICBkZWNhbE1hdFxuICAgICk7XG4gICAgdGhpcy5kZWNhbE1lc2gucG9zaXRpb24uc2V0KDAsIFdBTExfQ0VOVEVSX1ksIFdBTExfWiArIDAuMDI1KTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmRlY2FsTWVzaCk7XG5cbiAgICAvLyAzLiBDYXZlIEVuY2xvc3VyZSBHcm91cFxuICAgIHRoaXMuY2F2ZUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5jYXZlR3JvdXApO1xuXG4gICAgLy8gNC4gU3VubGlnaHQgT2JzZXJ2YXRvcnkgR3JvdXAgKHN0YXJ0cyBzdWJ0bGUvcmV0cmFjdGVkLCByZXZlYWxlZCBpbiBTdGFnZSAzKVxuICAgIHRoaXMuc3VubGlnaHRHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuc3VubGlnaHRHcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zdW5saWdodEdyb3VwKTtcblxuICAgIC8vIDUuIFNjdWxwdHVyZSBQaXZvdCAmIFN1YnRsZSBHbGludCBNYXJrZXJzXG4gICAgdGhpcy5zY3VscHR1cmVQaXZvdCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuc2N1bHB0dXJlUGl2b3QucG9zaXRpb24uY29weShPQkpFQ1RfUE9TKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnNjdWxwdHVyZVBpdm90KTtcblxuICAgIHRoaXMuZ2xpbnRHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuc2N1bHB0dXJlUGl2b3QuYWRkKHRoaXMuZ2xpbnRHcm91cCk7XG5cbiAgICB0aGlzLmdsaW50TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZjNjNCxcbiAgICAgIGVtaXNzaXZlOiAweGZmYjcwMyxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAyLjAsXG4gICAgICByb3VnaG5lc3M6IDAuMixcbiAgICAgIG1ldGFsbmVzczogMC4yLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjkyLFxuICAgIH0pO1xuICAgIGNvbnN0IGdsaW50R2VvID0gbmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjA2NSwgMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IG0gPSBuZXcgVEhSRUUuTWVzaChnbGludEdlbywgdGhpcy5nbGludE1hdCk7XG4gICAgICBtLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICAgIHRoaXMuZ2xpbnRHcm91cC5hZGQobSk7XG4gICAgICB0aGlzLmdsaW50TWVzaGVzLnB1c2gobSk7XG4gICAgfVxuXG4gICAgLy8gNi4gQnJhemllciBGbGFtZSAmIFJpc2luZyBFbWJlcnNcbiAgICB0aGlzLmZsYW1lQ29yZU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZmIzNDcsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuODUsXG4gICAgfSk7XG4gICAgdGhpcy5mbGFtZUNvcmUgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ29uZUdlb21ldHJ5KDAuMjQsIDAuNTYsIDgpLCB0aGlzLmZsYW1lQ29yZU1hdCk7XG4gICAgdGhpcy5mbGFtZUNvcmUucG9zaXRpb24uc2V0KDAsIDEuMDUsIDMuMSk7XG4gICAgdGhpcy5jYXZlR3JvdXAuYWRkKHRoaXMuZmxhbWVDb3JlKTtcblxuICAgIGNvbnN0IGVtYmVyR2VvID0gbmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjAzMiwgMCk7XG4gICAgY29uc3QgZW1iZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhmZmI3NGQgfSk7XG4gICAgdGhpcy5lbWJlck1lc2ggPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChlbWJlckdlbywgZW1iZXJNYXQsIDI4KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIHRoaXMuZW1iZXJEYXRhLnB1c2goe1xuICAgICAgICB4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjc1LFxuICAgICAgICB5OiAwLjk1ICsgTWF0aC5yYW5kb20oKSAqIDIuMixcbiAgICAgICAgejogMy4xICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC41NSxcbiAgICAgICAgdnk6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc2NhbGU6IDAuNSArIE1hdGgucmFuZG9tKCkgKiAwLjksXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5jYXZlR3JvdXAuYWRkKHRoaXMuZW1iZXJNZXNoKTtcblxuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgbG9hZEFzc2V0cyhtb2RlbFBhdGhzOiBzdHJpbmdbXSk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gICAgY29uc3QgbG9hZFRleCA9ICh1cmw6IHN0cmluZywgcmVwZWF0WDogbnVtYmVyLCByZXBlYXRZOiBudW1iZXIpOiBQcm9taXNlPFRIUkVFLlRleHR1cmU+ID0+XG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgIHRleExvYWRlci5sb2FkKFxuICAgICAgICAgIHVybCxcbiAgICAgICAgICAodCkgPT4ge1xuICAgICAgICAgICAgdC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgICAgICAgICB0LndyYXBTID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgICB0LndyYXBUID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgICB0LnJlcGVhdC5zZXQocmVwZWF0WCwgcmVwZWF0WSk7XG4gICAgICAgICAgICByZXNvbHZlKHQpO1xuICAgICAgICAgIH0sXG4gICAgICAgICAgdW5kZWZpbmVkLFxuICAgICAgICAgIHJlamVjdFxuICAgICAgICApO1xuICAgICAgfSk7XG5cbiAgICBjb25zdCBbY2F2ZVRleCwgbWFyYmxlVGV4XSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9jYXZlX3JvY2sucG5nJywgMi40LCAxLjYpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3N1bmxpdF9tYXJibGUucG5nJywgMi40LCAxLjYpLFxuICAgIF0pO1xuICAgIHRoaXMuY2F2ZVJvY2tUZXggPSBjYXZlVGV4O1xuICAgIHRoaXMuc3VubGl0TWFyYmxlVGV4ID0gbWFyYmxlVGV4O1xuICAgIHRoaXMuc2hhZG93V2FsbE1hdC5tYXAgPSB0aGlzLmNhdmVSb2NrVGV4O1xuICAgIHRoaXMuc2hhZG93V2FsbE1hdC5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cbiAgICB0aGlzLmJ1aWxkRW52aXJvbm1lbnRzKCk7XG5cbiAgICAvLyBMb2FkIEdMQiBtb2RlbHMgaW4gcGFyYWxsZWxcbiAgICBjb25zdCBnbHRmTG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgICBjb25zdCBsb2FkR2xiID0gKHVybDogc3RyaW5nKTogUHJvbWlzZTxUSFJFRS5Hcm91cD4gPT5cbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgICAgZ2x0ZkxvYWRlci5sb2FkKHVybCwgKGdsdGYpID0+IHJlc29sdmUoZ2x0Zi5zY2VuZSksIHVuZGVmaW5lZCwgcmVqZWN0KTtcbiAgICAgIH0pO1xuXG4gICAgY29uc3QgdW5pcXVlUGF0aHMgPSBBcnJheS5mcm9tKG5ldyBTZXQoWydhc3NldHMvbW9kZWxzL2NhdmVfcGVkZXN0YWwuZ2xiJywgLi4ubW9kZWxQYXRoc10pKTtcbiAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBQcm9taXNlLmFsbCh1bmlxdWVQYXRocy5tYXAoKHApID0+IGxvYWRHbGIocCkudGhlbigoc2NlbmUpID0+ICh7IHAsIHNjZW5lIH0pKSkpO1xuXG4gICAgY29uc3QgZGVmZXJyZWRGb3JXYXJtdXA6IFRIUkVFLk9iamVjdDNEW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHsgcCwgc2NlbmUgfSBvZiBsb2FkZWQpIHtcbiAgICAgIHNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgICBvYmouY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgb2JqLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgaWYgKHAgPT09ICdhc3NldHMvbW9kZWxzL2NhdmVfcGVkZXN0YWwuZ2xiJykge1xuICAgICAgICBzY2VuZS5wb3NpdGlvbi5zZXQoMCwgMCwgMy4xKTtcbiAgICAgICAgc2NlbmUuc2NhbGUuc2V0U2NhbGFyKDAuODgpO1xuICAgICAgICB0aGlzLmNhdmVHcm91cC5hZGQoc2NlbmUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgbWVzaERhdGEgPSBleHRyYWN0VHJpYW5nbGVzKHNjZW5lKTtcbiAgICAgICAgdGhpcy5tb2RlbHMuc2V0KHAsIHsgc2NlbmUsIG1lc2hEYXRhIH0pO1xuICAgICAgICBkZWZlcnJlZEZvcldhcm11cC5wdXNoKHNjZW5lKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBhd2FpdCB3YXJtdXBTaGFkZXJzKHtcbiAgICAgIHJlbmRlcmVyOiB0aGlzLnJlbmRlcmVyLFxuICAgICAgc2NlbmU6IHRoaXMuc2NlbmUsXG4gICAgICBjYW1lcmE6IHRoaXMuY2FtZXJhLFxuICAgICAgZGVmZXJyZWRPYmplY3RzOiBkZWZlcnJlZEZvcldhcm11cCxcbiAgICAgIHRleHR1cmVzOiBbdGhpcy5jYXZlUm9ja1RleCwgdGhpcy5zdW5saXRNYXJibGVUZXgsIHRoaXMubWF0Y2hlci5kZWNhbFRleHR1cmVdLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEVudmlyb25tZW50cygpOiB2b2lkIHtcbiAgICAvLyAtLS0gQ2F2ZSBBcmNoaXRlY3R1cmUgLS0tXG4gICAgY29uc3QgY2F2ZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMuY2F2ZVJvY2tUZXgsXG4gICAgICBjb2xvcjogMHg4ZjczNWIsXG4gICAgICByb3VnaG5lc3M6IDAuOTIsXG4gICAgICBtZXRhbG5lc3M6IDAuMDQsXG4gICAgfSk7XG5cbiAgICAvLyBDYXZlIGZsb29yXG4gICAgY29uc3QgZmxvb3IgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgxOCwgMTYpLCBjYXZlTWF0KTtcbiAgICBmbG9vci5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgIGZsb29yLnBvc2l0aW9uLnNldCgwLCAwLCAxLjIpO1xuICAgIGZsb29yLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuY2F2ZUdyb3VwLmFkZChmbG9vcik7XG5cbiAgICAvLyBGbGFua2luZyBjYXZlcm4gc3RvbmUgd2FsbHMgJiByb2NreSBjZWlsaW5nIGFyY2hcbiAgICBjb25zdCBsZWZ0V2FsbCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjgsIDcuNSwgMTQpLCBjYXZlTWF0KTtcbiAgICBsZWZ0V2FsbC5wb3NpdGlvbi5zZXQoLTUuNiwgMy4yLCAxLjUpO1xuICAgIGxlZnRXYWxsLnJvdGF0aW9uLnkgPSAwLjE0O1xuICAgIHRoaXMuY2F2ZUdyb3VwLmFkZChsZWZ0V2FsbCk7XG5cbiAgICBjb25zdCByaWdodFdhbGwgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMS44LCA3LjUsIDE0KSwgY2F2ZU1hdCk7XG4gICAgcmlnaHRXYWxsLnBvc2l0aW9uLnNldCg1LjYsIDMuMiwgMS41KTtcbiAgICByaWdodFdhbGwucm90YXRpb24ueSA9IC0wLjE0O1xuICAgIHRoaXMuY2F2ZUdyb3VwLmFkZChyaWdodFdhbGwpO1xuXG4gICAgY29uc3QgY2VpbGluZyA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxMy41LCAxLjQsIDE0KSwgY2F2ZU1hdCk7XG4gICAgY2VpbGluZy5wb3NpdGlvbi5zZXQoMCwgNi4yLCAxLjUpO1xuICAgIHRoaXMuY2F2ZUdyb3VwLmFkZChjZWlsaW5nKTtcblxuICAgIC8vIFNtYWxsIGdsb3dpbmcgaGVhcnRoIGVtYmVycyBiZWQgb24gcGVkZXN0YWxcbiAgICBjb25zdCBjb2FsTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDNiMTIwNixcbiAgICAgIGVtaXNzaXZlOiAweGZmNWExZixcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAxLjksXG4gICAgICByb3VnaG5lc3M6IDAuOCxcbiAgICB9KTtcbiAgICBjb25zdCBjb2FscyA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuNDIsIDAuMzUsIDAuMTIsIDEwKSwgY29hbE1hdCk7XG4gICAgY29hbHMucG9zaXRpb24uc2V0KDAsIDAuOTIsIDMuMSk7XG4gICAgdGhpcy5jYXZlR3JvdXAuYWRkKGNvYWxzKTtcblxuICAgIC8vIC0tLSBTdW5saWdodCBPYnNlcnZhdG9yeSBBcmNoaXRlY3R1cmUgLS0tXG4gICAgY29uc3QgbWFyYmxlTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy5zdW5saXRNYXJibGVUZXgsXG4gICAgICBjb2xvcjogMHhmZmY4ZWIsXG4gICAgICByb3VnaG5lc3M6IDAuNTUsXG4gICAgICBtZXRhbG5lc3M6IDAuMDYsXG4gICAgfSk7XG4gICAgY29uc3QgZ29sZE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmNGM0NGUsXG4gICAgICByb3VnaG5lc3M6IDAuMjgsXG4gICAgICBtZXRhbG5lc3M6IDAuNzIsXG4gICAgfSk7XG4gICAgY29uc3QgZ3Jhc3NNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4NGU4YzQ1LFxuICAgICAgcm91Z2huZXNzOiAwLjksXG4gICAgICBtZXRhbG5lc3M6IDAuMCxcbiAgICB9KTtcblxuICAgIGNvbnN0IHRlcnJhY2UgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSg3LjIsIDcuOCwgMC40LCAyNCksIG1hcmJsZU1hdCk7XG4gICAgdGVycmFjZS5wb3NpdGlvbi5zZXQoMCwgLTAuMiwgMS4yKTtcbiAgICB0ZXJyYWNlLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuc3VubGlnaHRHcm91cC5hZGQodGVycmFjZSk7XG5cbiAgICAvLyBDbGFzc2ljYWwgZnJhbWluZyBjb2x1bW5zIG9uIGxlZnQgJiByaWdodCBvZiB0aGUgc3VubGl0IHdhbGxcbiAgICBmb3IgKGNvbnN0IHN4IG9mIFstNC40LCA0LjRdKSB7XG4gICAgICBjb25zdCBjb2wgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjM0LCAwLjQsIDUuNCwgMTYpLCBtYXJibGVNYXQpO1xuICAgICAgY29sLnBvc2l0aW9uLnNldChzeCwgMi43LCAtMi41KTtcbiAgICAgIGNvbC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIGNvbC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3VubGlnaHRHcm91cC5hZGQoY29sKTtcblxuICAgICAgY29uc3QgY2FwID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDEuMDUsIDAuMjgsIDEuMDUpLCBnb2xkTWF0KTtcbiAgICAgIGNhcC5wb3NpdGlvbi5zZXQoc3gsIDUuNDUsIC0yLjUpO1xuICAgICAgdGhpcy5zdW5saWdodEdyb3VwLmFkZChjYXApO1xuICAgIH1cblxuICAgIC8vIEdvbGRlbiBwZWRpbWVudCBsaW50ZWwgYWJvdmUgdGhlIHN1bmxpdCBzdW5kaWFsIHdhbGxcbiAgICBjb25zdCBsaW50ZWwgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMTAuNiwgMC40MiwgMC44KSwgbWFyYmxlTWF0KTtcbiAgICBsaW50ZWwucG9zaXRpb24uc2V0KDAsIDUuNzIsIC0yLjYpO1xuICAgIHRoaXMuc3VubGlnaHRHcm91cC5hZGQobGludGVsKTtcblxuICAgIC8vIERpc3RhbnQgc3VubGl0IE1lZGl0ZXJyYW5lYW4gcm9sbGluZyBoaWxsc1xuICAgIGZvciAoY29uc3QgW2h4LCBoeiwgaHJdIG9mIFtbLTEyLCAtMTYsIDhdLCBbMTMsIC0xOCwgOV0sIFswLCAtMjQsIDE0XV0pIHtcbiAgICAgIGNvbnN0IGhpbGwgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkoaHIsIDE4LCAxMiwgMCwgTWF0aC5QSSAqIDIsIDAsIE1hdGguUEkgKiAwLjUpLCBncmFzc01hdCk7XG4gICAgICBoaWxsLnBvc2l0aW9uLnNldChoeCwgLTIuMiwgaHopO1xuICAgICAgaGlsbC5zY2FsZS5zZXQoMS40LCAwLjY1LCAxLjApO1xuICAgICAgdGhpcy5zdW5saWdodEdyb3VwLmFkZChoaWxsKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbG9hZFB1enpsZShzdGVwOiBQdXp6bGVTdGVwKTogdm9pZCB7XG4gICAgLy8gUmVtb3ZlIHByZXZpb3VzIHNjdWxwdHVyZVxuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGVsRW50cnkpIHtcbiAgICAgIHRoaXMuc2N1bHB0dXJlUGl2b3QucmVtb3ZlKHRoaXMuYWN0aXZlTW9kZWxFbnRyeS5zY2VuZSk7XG4gICAgfVxuXG4gICAgY29uc3QgZW50cnkgPSB0aGlzLm1vZGVscy5nZXQoc3RlcC5tb2RlbFBhdGgpO1xuICAgIGlmICghZW50cnkpIHJldHVybjtcblxuICAgIHRoaXMuYWN0aXZlTW9kZWxFbnRyeSA9IGVudHJ5O1xuICAgIHRoaXMuYWN0aXZlU2NhbGUgPSBzdGVwLnNjYWxlICogMC42NDtcbiAgICBlbnRyeS5zY2VuZS5zY2FsZS5zZXRTY2FsYXIodGhpcy5hY3RpdmVTY2FsZSk7XG4gICAgdGhpcy5zY3VscHR1cmVQaXZvdC5hZGQoZW50cnkuc2NlbmUpO1xuXG4gICAgLy8gU2V0IHN0YXJ0IGFuZCB0YXJnZXQgb3JpZW50YXRpb25zXG4gICAgY29uc3Qgc3RhcnRFdWxlciA9IG5ldyBUSFJFRS5FdWxlcihzdGVwLnN0YXJ0RXVsZXJbMF0sIHN0ZXAuc3RhcnRFdWxlclsxXSwgc3RlcC5zdGFydEV1bGVyWzJdLCAnWFlaJyk7XG4gICAgY29uc3QgdGFyZ2V0RXVsZXIgPSBuZXcgVEhSRUUuRXVsZXIoc3RlcC50YXJnZXRFdWxlclswXSwgc3RlcC50YXJnZXRFdWxlclsxXSwgc3RlcC50YXJnZXRFdWxlclsyXSwgJ1hZWicpO1xuICAgIHRoaXMuY3VycmVudFF1YXQuc2V0RnJvbUV1bGVyKHN0YXJ0RXVsZXIpO1xuICAgIHRoaXMuZGVzaXJlZFF1YXQuY29weSh0aGlzLmN1cnJlbnRRdWF0KTtcbiAgICB0aGlzLnRhcmdldFF1YXQuc2V0RnJvbUV1bGVyKHRhcmdldEV1bGVyKTtcbiAgICB0aGlzLnNjdWxwdHVyZVBpdm90LnF1YXRlcm5pb24uY29weSh0aGlzLmN1cnJlbnRRdWF0KTtcblxuICAgIC8vIFBvc2l0aW9uIHN1YnRsZSBwaXZvdCBnbGludCBtYXJrZXJzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmdsaW50TWVzaGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwdCA9IHN0ZXAuZ2xpbnRQb2ludHNbaV07XG4gICAgICBpZiAocHQpIHtcbiAgICAgICAgdGhpcy5nbGludE1lc2hlc1tpXS52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5nbGludE1lc2hlc1tpXS5wb3NpdGlvbi5zZXQoXG4gICAgICAgICAgcHRbMF0gKiB0aGlzLmFjdGl2ZVNjYWxlLFxuICAgICAgICAgIHB0WzFdICogdGhpcy5hY3RpdmVTY2FsZSxcbiAgICAgICAgICBwdFsyXSAqIHRoaXMuYWN0aXZlU2NhbGVcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZ2xpbnRNZXNoZXNbaV0udmlzaWJsZSA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvbXB1dGUgZXhhY3QgdGFyZ2V0IHNpbGhvdWV0dGUgbWFzayAmIHdhbGwgZGVjYWxcbiAgICBjb25zdCBpc1N1bmxpZ2h0ID0gc3RlcC5zdGFnZSA9PT0gJ3N1bmxpZ2h0JztcbiAgICB0aGlzLmxhc3REZWNhbEhpZ2hsaWdodCA9IGZhbHNlO1xuICAgIHRoaXMubWF0Y2hlci5zZXRUYXJnZXQoXG4gICAgICBlbnRyeS5tZXNoRGF0YSxcbiAgICAgIHRoaXMudGFyZ2V0UXVhdCxcbiAgICAgIHRoaXMuYWN0aXZlU2NhbGUsXG4gICAgICB0aGlzLnByb2plY3Rpb25QYXJhbXMsXG4gICAgICBpc1N1bmxpZ2h0XG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBhcHBseVJvdGF0aW9uRGVsdGEoZGVsdGFZYXc6IG51bWJlciwgZGVsdGFQaXRjaDogbnVtYmVyLCBkZWx0YVJvbGwgPSAwKTogdm9pZCB7XG4gICAgY29uc3QgcVlhdyA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCkuc2V0RnJvbUF4aXNBbmdsZShuZXcgVEhSRUUuVmVjdG9yMygwLCAxLCAwKSwgZGVsdGFZYXcpO1xuICAgIGNvbnN0IHFQaXRjaCA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCkuc2V0RnJvbUF4aXNBbmdsZShuZXcgVEhSRUUuVmVjdG9yMygxLCAwLCAwKSwgZGVsdGFQaXRjaCk7XG4gICAgY29uc3QgcVJvbGwgPSBuZXcgVEhSRUUuUXVhdGVybmlvbigpLnNldEZyb21BeGlzQW5nbGUobmV3IFRIUkVFLlZlY3RvcjMoMCwgMCwgMSksIGRlbHRhUm9sbCk7XG5cbiAgICB0aGlzLmRlc2lyZWRRdWF0LnByZW11bHRpcGx5KHFZYXcpLnByZW11bHRpcGx5KHFQaXRjaCk7XG4gICAgaWYgKGRlbHRhUm9sbCAhPT0gMCkgdGhpcy5kZXNpcmVkUXVhdC5wcmVtdWx0aXBseShxUm9sbCk7XG4gICAgdGhpcy5kZXNpcmVkUXVhdC5ub3JtYWxpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VySGludE51ZGdlKCk6IHZvaWQge1xuICAgIC8vIEdlbnRseSBudWRnZSAzOCUgdG93YXJkIHRoZSB0YXJnZXQgb3JpZW50YXRpb24gYW5kIGJyaWdodGVuIHRoZSBwaXZvdCBnbGludHNcbiAgICB0aGlzLmRlc2lyZWRRdWF0LnNsZXJwKHRoaXMudGFyZ2V0UXVhdCwgMC4zOCk7XG4gICAgdGhpcy5oaW50Qm9vc3RUaW1lciA9IDIuMDtcbiAgfVxuXG4gIHB1YmxpYyBzbmFwVG9QZXJmZWN0VGFyZ2V0KCk6IHZvaWQge1xuICAgIHRoaXMuZGVzaXJlZFF1YXQuY29weSh0aGlzLnRhcmdldFF1YXQpO1xuICAgIHRoaXMuY3VycmVudFF1YXQuY29weSh0aGlzLnRhcmdldFF1YXQpO1xuICAgIHRoaXMuc2N1bHB0dXJlUGl2b3QucXVhdGVybmlvbi5jb3B5KHRoaXMudGFyZ2V0UXVhdCk7XG4gICAgdGhpcy5zb2x2ZUNlbGVicmF0ZVRpbWVyID0gMS40O1xuICB9XG5cbiAgcHVibGljIHNldFN0YWdlRW52aXJvbm1lbnQoc3RhZ2U6IFdvcmxkU3RhZ2UsIGluc3RhbnQgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHN0YWdlID09PSAnc3VubGlnaHQnID8gMSA6IDA7XG4gICAgdGhpcy50YXJnZXRTdW5saWdodEJsZW5kID0gdGFyZ2V0O1xuICAgIGlmIChpbnN0YW50KSB7XG4gICAgICB0aGlzLnN1bmxpZ2h0QmxlbmQgPSB0YXJnZXQ7XG4gICAgICB0aGlzLmFwcGx5RW52aXJvbm1lbnRCbGVuZCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRFdWxlcigpOiBUSFJFRS5FdWxlciB7XG4gICAgcmV0dXJuIG5ldyBUSFJFRS5FdWxlcigpLnNldEZyb21RdWF0ZXJuaW9uKHRoaXMuY3VycmVudFF1YXQsICdYWVonKTtcbiAgfVxuXG4gIHB1YmxpYyBjb21wdXRlQ3VycmVudEFsaWdubWVudCgpOiBudW1iZXIge1xuICAgIGlmICghdGhpcy5hY3RpdmVNb2RlbEVudHJ5KSByZXR1cm4gMDtcbiAgICBjb25zdCBhbGlnbiA9IHRoaXMubWF0Y2hlci5jb21wdXRlQWxpZ25tZW50KFxuICAgICAgdGhpcy5hY3RpdmVNb2RlbEVudHJ5Lm1lc2hEYXRhLFxuICAgICAgdGhpcy5jdXJyZW50UXVhdCxcbiAgICAgIHRoaXMuYWN0aXZlU2NhbGUsXG4gICAgICB0aGlzLnByb2plY3Rpb25QYXJhbXNcbiAgICApO1xuXG4gICAgY29uc3QgaGlnaGxpZ2h0ZWQgPSBhbGlnbiA+PSAwLjg1O1xuICAgIGlmIChoaWdobGlnaHRlZCAhPT0gdGhpcy5sYXN0RGVjYWxIaWdobGlnaHQpIHtcbiAgICAgIHRoaXMubGFzdERlY2FsSGlnaGxpZ2h0ID0gaGlnaGxpZ2h0ZWQ7XG4gICAgICB0aGlzLm1hdGNoZXIucmVuZGVyVGFyZ2V0RGVjYWwoXG4gICAgICAgIHRoaXMuYWN0aXZlTW9kZWxFbnRyeS5tZXNoRGF0YSxcbiAgICAgICAgdGhpcy50YXJnZXRRdWF0LFxuICAgICAgICB0aGlzLmFjdGl2ZVNjYWxlLFxuICAgICAgICB0aGlzLnByb2plY3Rpb25QYXJhbXMsXG4gICAgICAgIHRoaXMuc3VubGlnaHRCbGVuZCA+IDAuNSxcbiAgICAgICAgYWxpZ25cbiAgICAgICk7XG4gICAgfVxuICAgIHJldHVybiBhbGlnbjtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlFbnZpcm9ubWVudEJsZW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IGIgPSB0aGlzLnN1bmxpZ2h0QmxlbmQ7XG4gICAgY29uc3QgaXNTdW4gPSBiID4gMC41O1xuXG4gICAgLy8gU3dhcCBnZW9tZXRyeSB2aXNpYmlsaXR5IGNsZWFubHkgYXQgbWlkcG9pbnQgKGR1cmluZyBibGluZGluZyB3aGl0ZW91dClcbiAgICB0aGlzLmNhdmVHcm91cC52aXNpYmxlID0gIWlzU3VuO1xuICAgIHRoaXMuc3VubGlnaHRHcm91cC52aXNpYmxlID0gaXNTdW47XG5cbiAgICBjb25zdCB0YXJnZXRNYXAgPSBpc1N1biA/IHRoaXMuc3VubGl0TWFyYmxlVGV4IDogdGhpcy5jYXZlUm9ja1RleDtcbiAgICBpZiAodGhpcy5zaGFkb3dXYWxsTWF0Lm1hcCAhPT0gdGFyZ2V0TWFwKSB7XG4gICAgICB0aGlzLnNoYWRvd1dhbGxNYXQubWFwID0gdGFyZ2V0TWFwO1xuICAgICAgdGhpcy5zaGFkb3dXYWxsTWF0LmNvbG9yLnNldEhleChpc1N1biA/IDB4ZmZmYWYwIDogMHhkOWJmYTApO1xuICAgICAgdGhpcy5zaGFkb3dXYWxsTWF0LnJvdWdobmVzcyA9IGlzU3VuID8gMC41NSA6IDAuODg7XG4gICAgICB0aGlzLnNoYWRvd1dhbGxNYXQubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIFNtb290aCBjb2xvciAmIGxpZ2h0IGludGVuc2l0eSB0cmFuc2l0aW9ucyAobm8gbGlnaHQgdmlzaWJpbGl0eSB0b2dnbGVzISlcbiAgICB0aGlzLnRtcENvbG9yLmNvcHkodGhpcy5jYXZlQmcpLmxlcnAodGhpcy5zdW5CZywgYik7XG4gICAgKHRoaXMuc2NlbmUuYmFja2dyb3VuZCBhcyBUSFJFRS5Db2xvcikuY29weSh0aGlzLnRtcENvbG9yKTtcblxuICAgIGlmICh0aGlzLnNjZW5lLmZvZyBpbnN0YW5jZW9mIFRIUkVFLkZvZ0V4cDIpIHtcbiAgICAgIHRoaXMuc2NlbmUuZm9nLmNvbG9yLmNvcHkodGhpcy5jYXZlRm9nQ29sb3IpLmxlcnAodGhpcy5zdW5Gb2dDb2xvciwgYik7XG4gICAgICB0aGlzLnNjZW5lLmZvZy5kZW5zaXR5ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoMC4wNDUsIDAuMDEyLCBiKTtcbiAgICB9XG5cbiAgICAvLyBIZW1pc3BoZXJlIGZpbGw6IHdhcm0gYW1iZXIgY2F2ZSAtPiBjcmlzcCBhenVyZSBza3kgKyBzdW5saXQgbWFyYmxlIGJvdW5jZVxuICAgIHRoaXMuaGVtaUxpZ2h0LmNvbG9yLnNldEhleCgweGZmY2I4YykubGVycChuZXcgVEhSRUUuQ29sb3IoMHhkYmYwZmYpLCBiKTtcbiAgICB0aGlzLmhlbWlMaWdodC5ncm91bmRDb2xvci5zZXRIZXgoMHgzYjI0MTYpLmxlcnAobmV3IFRIUkVFLkNvbG9yKDB4OTZhODY4KSwgYik7XG4gICAgdGhpcy5oZW1pTGlnaHQuaW50ZW5zaXR5ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoMS4wNSwgMS44NSwgYik7XG5cbiAgICAvLyBTaGFkb3cgc3BvdDogZmxpY2tlcmluZyBhbWJlciBmaXJlbGlnaHQgLT4gY3Jpc3AgZ29sZGVuIHN1bmxpZ2h0XG4gICAgdGhpcy5zaGFkb3dTcG90LmNvbG9yLnNldEhleCgweGZmYTQ0OCkubGVycChuZXcgVEhSRUUuQ29sb3IoMHhmZmY1ZDYpLCBiKTtcbiAgICB0aGlzLnJpbUxpZ2h0LmludGVuc2l0eSA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKDEuMTUsIDIuNCwgYik7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoMS4xNSwgMS4yNCwgYik7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIsIGFsaWdubWVudDogbnVtYmVyLCB0aXRsZUlkbGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5oaW50Qm9vc3RUaW1lciA+IDApIHRoaXMuaGludEJvb3N0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmhpbnRCb29zdFRpbWVyIC0gZHQpO1xuICAgIGlmICh0aGlzLnNvbHZlQ2VsZWJyYXRlVGltZXIgPiAwKSB0aGlzLnNvbHZlQ2VsZWJyYXRlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnNvbHZlQ2VsZWJyYXRlVGltZXIgLSBkdCk7XG5cbiAgICAvLyBTbW9vdGhseSBibGVuZCBlbnZpcm9ubWVudCBpZiBuZWVkZWRcbiAgICBpZiAoTWF0aC5hYnModGhpcy5zdW5saWdodEJsZW5kIC0gdGhpcy50YXJnZXRTdW5saWdodEJsZW5kKSA+IDAuMDAxKSB7XG4gICAgICB0aGlzLnN1bmxpZ2h0QmxlbmQgPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLnN1bmxpZ2h0QmxlbmQsIHRoaXMudGFyZ2V0U3VubGlnaHRCbGVuZCwgTWF0aC5taW4oMSwgZHQgKiAzLjUpKTtcbiAgICAgIHRoaXMuYXBwbHlFbnZpcm9ubWVudEJsZW5kKCk7XG4gICAgfVxuXG4gICAgLy8gVGl0bGUgc2NyZWVuIGdlbnRsZSBzY3VscHR1cmUgc2hvd2Nhc2Ugc3BpblxuICAgIGlmICh0aXRsZUlkbGUpIHtcbiAgICAgIHRoaXMuYXBwbHlSb3RhdGlvbkRlbHRhKGR0ICogMC4zNSwgZHQgKiAwLjE0LCAwKTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggcXVhdGVybmlvbiBkYW1waW5nXG4gICAgdGhpcy5jdXJyZW50UXVhdC5zbGVycCh0aGlzLmRlc2lyZWRRdWF0LCBNYXRoLm1pbigxLCBkdCAqIDExKSk7XG4gICAgdGhpcy5zY3VscHR1cmVQaXZvdC5xdWF0ZXJuaW9uLmNvcHkodGhpcy5jdXJyZW50UXVhdCk7XG5cbiAgICAvLyBTdWJ0bGUgZmxvYXRpbmcgYnJlYXRoIG9uIHNjdWxwdHVyZVxuICAgIHRoaXMuc2N1bHB0dXJlUGl2b3QucG9zaXRpb24ueSA9IE9CSkVDVF9QT1MueSArIE1hdGguc2luKHRoaXMudGltZSAqIDEuOCkgKiAwLjAzO1xuXG4gICAgLy8gRmxpY2tlcmluZyBjYXZlIGZpcmVsaWdodCB2cyBzdGVhZHkgZ29sZGVuIHN1bmxpZ2h0XG4gICAgY29uc3QgZmxpY2tlciA9XG4gICAgICBNYXRoLnNpbih0aGlzLnRpbWUgKiA5LjMpICogMC4wNiArXG4gICAgICBNYXRoLnNpbih0aGlzLnRpbWUgKiAxNy4xKSAqIDAuMDM1ICtcbiAgICAgIE1hdGguY29zKHRoaXMudGltZSAqIDUuMikgKiAwLjA0O1xuICAgIGNvbnN0IGNhdmVXZWlnaHQgPSAxIC0gdGhpcy5zdW5saWdodEJsZW5kO1xuXG4gICAgdGhpcy5zaGFkb3dTcG90LmludGVuc2l0eSA9XG4gICAgICBUSFJFRS5NYXRoVXRpbHMubGVycCg4MiAqICgxICsgZmxpY2tlciksIDExNSwgdGhpcy5zdW5saWdodEJsZW5kKTtcbiAgICB0aGlzLmZpcmVQb2ludC5pbnRlbnNpdHkgPSBjYXZlV2VpZ2h0ICogMTQgKiAoMSArIGZsaWNrZXIgKiAxLjgpO1xuXG4gICAgLy8gQW5pbWF0ZSBicmF6aWVyIGZsYW1lICYgcmlzaW5nIGVtYmVycyBpbiBjYXZlXG4gICAgaWYgKHRoaXMuY2F2ZUdyb3VwLnZpc2libGUpIHtcbiAgICAgIHRoaXMuZmxhbWVDb3JlLnNjYWxlLnNldCgxICsgZmxpY2tlciAqIDAuOCwgMSArIGZsaWNrZXIgKiAxLjQsIDEgKyBmbGlja2VyICogMC44KTtcbiAgICAgIHRoaXMuZmxhbWVDb3JlTWF0Lm9wYWNpdHkgPSAwLjc4ICsgZmxpY2tlciAqIDAuNTtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmVtYmVyRGF0YS5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBlID0gdGhpcy5lbWJlckRhdGFbaV07XG4gICAgICAgIGUueSArPSBlLnZ5ICogZHQ7XG4gICAgICAgIGlmIChlLnkgPiAzLjIpIHtcbiAgICAgICAgICBlLnkgPSAwLjk1O1xuICAgICAgICAgIGUueCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNjU7XG4gICAgICAgICAgZS56ID0gMy4xICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40NTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBzd2F5ID0gTWF0aC5zaW4odGhpcy50aW1lICogMi40ICsgZS5waGFzZSkgKiAwLjA5O1xuICAgICAgICBjb25zdCBsaWZlU2NhbGUgPSBlLnNjYWxlICogTWF0aC5tYXgoMC4xNSwgMSAtIChlLnkgLSAwLjk1KSAvIDIuMyk7XG4gICAgICAgIHRoaXMudG1wUG9zLnNldChlLnggKyBzd2F5LCBlLnksIGUueik7XG4gICAgICAgIHRoaXMudG1wU2NhbGUuc2V0U2NhbGFyKGxpZmVTY2FsZSk7XG4gICAgICAgIHRoaXMudG1wTWF0NC5jb21wb3NlKHRoaXMudG1wUG9zLCB0aGlzLnRtcFF1YXQsIHRoaXMudG1wU2NhbGUpO1xuICAgICAgICB0aGlzLmVtYmVyTWVzaC5zZXRNYXRyaXhBdChpLCB0aGlzLnRtcE1hdDQpO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWJlck1lc2guaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBwaXZvdCBnbGludHMgcHVsc2Ugc29mdGx5IGFuZCBicmlnaHRlbiBhcyBhbGlnbm1lbnQgYXBwcm9hY2hlcyB0YXJnZXQgb3Igd2hlbiBIaW50IGlzIGFjdGl2ZVxuICAgIGNvbnN0IHB1bHNlID0gMC44NSArIDAuMyAqIE1hdGguc2luKHRoaXMudGltZSAqIDQuMik7XG4gICAgY29uc3QgYm9vc3QgPSB0aGlzLmhpbnRCb29zdFRpbWVyID4gMCA/IDEuNyA6IDEuMDtcbiAgICBjb25zdCBhbGlnbkdsb3cgPSAxLjAgKyBhbGlnbm1lbnQgKiAxLjYgKyAodGhpcy5zb2x2ZUNlbGVicmF0ZVRpbWVyID4gMCA/IDIuMCA6IDApO1xuICAgIHRoaXMuZ2xpbnRNYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAxLjI1ICogcHVsc2UgKiBib29zdCAqIGFsaWduR2xvdztcbiAgICB0aGlzLmdsaW50TWF0LmVtaXNzaXZlLnNldEhleChhbGlnbm1lbnQgPj0gMC44NSB8fCB0aGlzLnNvbHZlQ2VsZWJyYXRlVGltZXIgPiAwID8gMHg2ZWU3YjcgOiAweGZmYjcwMyk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZ2xpbnRNZXNoZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IG0gPSB0aGlzLmdsaW50TWVzaGVzW2ldO1xuICAgICAgaWYgKCFtLnZpc2libGUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcyA9ICgwLjc1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMudGltZSAqIDMuOCArIGkgKiAxLjQpKSAqICh0aGlzLmhpbnRCb29zdFRpbWVyID4gMCA/IDEuNDUgOiAxLjApO1xuICAgICAgbS5zY2FsZS5zZXRTY2FsYXIocyk7XG4gICAgICBtLnJvdGF0aW9uLnkgKz0gZHQgKiAxLjY7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICBjb25zdCBhc3BlY3QgPSB3IC8gaDtcbiAgICB0aGlzLmNhbWVyYS5hc3BlY3QgPSBhc3BlY3Q7XG4gICAgLy8gUHVsbCBjYW1lcmEgYmFjayBzbGlnaHRseSBvbiBuYXJyb3cgcG9ydHJhaXQgcGhvbmVzIHNvIHRoZSBmdWxsIHNoYWRvdyB3YWxsIGFuZCBzY3VscHR1cmUgc3RheSBmcmFtZWQhXG4gICAgY29uc3QgekRpc3QgPSBhc3BlY3QgPCAwLjggPyA2LjkgOiBhc3BlY3QgPCAxLjE1ID8gNS44IDogNS4xNTtcbiAgICBjb25zdCBmb3YgPSBhc3BlY3QgPCAwLjggPyA1OCA6IDUwO1xuICAgIHRoaXMuY2FtZXJhLmZvdiA9IGZvdjtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoMCwgMi4xNSwgekRpc3QpO1xuICAgIHRoaXMuY2FtZXJhLmxvb2tBdCgwLCAyLjEyLCAtMS42KTtcbiAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTaXplKHcsIGgsIGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWF0Y2hlci5kaXNwb3NlKCk7XG4gICAgdGhpcy5yZW5kZXJlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5cbmNvbnN0IE1BU0tfU0laRSA9IDY0O1xuY29uc3QgREVDQUxfU0laRSA9IDUxMjtcblxuZXhwb3J0IGludGVyZmFjZSBFeHRyYWN0ZWRNZXNoRGF0YSB7XG4gIC8qKiBGbGF0IGFycmF5IG9mIGxvY2FsLXNwYWNlIHRyaWFuZ2xlIHZlcnRpY2VzIFt4MCx5MCx6MCwgeDEseTEsejEsIHgyLHkyLHoyLCAuLi5dICovXG4gIHRyaWFuZ2xlczogRmxvYXQzMkFycmF5O1xuICB0cmlDb3VudDogbnVtYmVyO1xufVxuXG4vKipcbiAqIEV4dHJhY3RzIHdvcmxkL2xvY2FsIHRyaWFuZ2xlIGNvb3JkaW5hdGVzIGZyb20gYSBsb2FkZWQgR0xURiBzY2VuZSAoYXNzdW1lZCBjZW50ZXJlZCBhdCBvcmlnaW4pLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXh0cmFjdFRyaWFuZ2xlcyhyb290OiBUSFJFRS5PYmplY3QzRCk6IEV4dHJhY3RlZE1lc2hEYXRhIHtcbiAgcm9vdC51cGRhdGVNYXRyaXhXb3JsZCh0cnVlKTtcbiAgY29uc3QgaW52Um9vdCA9IG5ldyBUSFJFRS5NYXRyaXg0KCkuY29weShyb290Lm1hdHJpeFdvcmxkKS5pbnZlcnQoKTtcbiAgY29uc3QgdiA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIGNvbnN0IG91dDogbnVtYmVyW10gPSBbXTtcblxuICByb290LnRyYXZlcnNlKChvYmopID0+IHtcbiAgICBpZiAoIShvYmogaW5zdGFuY2VvZiBUSFJFRS5NZXNoKSkgcmV0dXJuO1xuICAgIGNvbnN0IGdlb20gPSBvYmouZ2VvbWV0cnkgYXMgVEhSRUUuQnVmZmVyR2VvbWV0cnk7XG4gICAgY29uc3QgcG9zID0gZ2VvbS5nZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJyk7XG4gICAgaWYgKCFwb3MpIHJldHVybjtcbiAgICBjb25zdCBsb2NhbE1hdCA9IG5ldyBUSFJFRS5NYXRyaXg0KCkubXVsdGlwbHlNYXRyaWNlcyhpbnZSb290LCBvYmoubWF0cml4V29ybGQpO1xuICAgIGNvbnN0IGluZGV4ID0gZ2VvbS5nZXRJbmRleCgpO1xuXG4gICAgaWYgKGluZGV4KSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGluZGV4LmNvdW50OyBpICs9IDMpIHtcbiAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAzOyBrKyspIHtcbiAgICAgICAgICB2LmZyb21CdWZmZXJBdHRyaWJ1dGUocG9zLCBpbmRleC5nZXRYKGkgKyBrKSkuYXBwbHlNYXRyaXg0KGxvY2FsTWF0KTtcbiAgICAgICAgICBvdXQucHVzaCh2LngsIHYueSwgdi56KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvcy5jb3VudDsgaSArPSAzKSB7XG4gICAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgMzsgaysrKSB7XG4gICAgICAgICAgdi5mcm9tQnVmZmVyQXR0cmlidXRlKHBvcywgaSArIGspLmFwcGx5TWF0cml4NChsb2NhbE1hdCk7XG4gICAgICAgICAgb3V0LnB1c2godi54LCB2LnksIHYueik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuXG4gIHJldHVybiB7XG4gICAgdHJpYW5nbGVzOiBuZXcgRmxvYXQzMkFycmF5KG91dCksXG4gICAgdHJpQ291bnQ6IE1hdGguZmxvb3Iob3V0Lmxlbmd0aCAvIDkpLFxuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFByb2plY3Rpb25QYXJhbXMge1xuICBsaWdodFBvczogVEhSRUUuVmVjdG9yMztcbiAgb2JqZWN0UG9zOiBUSFJFRS5WZWN0b3IzO1xuICB3YWxsWjogbnVtYmVyO1xuICB3YWxsQ2VudGVyWTogbnVtYmVyO1xuICB3YWxsSGFsZldpZHRoOiBudW1iZXI7XG4gIHdhbGxIYWxmSGVpZ2h0OiBudW1iZXI7XG59XG5cbi8qKlxuICogUmVhbC10aW1lIDNELXRvLTJEIHNpbGhvdWV0dGUgcHJvamVjdGlvbiAmIElvVSBtYXRjaGVyLlxuICogUHJvamVjdHMgYSByb3RhdGVkIDNEIG1lc2ggZnJvbSBgbGlnaHRQb3NgIG9udG8gdGhlIHBsYW5lIGB6ID0gd2FsbFpgXG4gKiBhbmQgY29tcGFyZXMgaXRzIGJpbmFyeSBtYXNrIGFnYWluc3QgdGhlIHRhcmdldCBzaWxob3VldHRlIG1hc2suXG4gKi9cbmV4cG9ydCBjbGFzcyBTaWxob3VldHRlTWF0Y2hlciB7XG4gIHByaXZhdGUgbWFza0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgbWFza0N0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGRlY2FsQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBkZWNhbEN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwdWJsaWMgZGVjYWxUZXh0dXJlOiBUSFJFRS5DYW52YXNUZXh0dXJlO1xuXG4gIHByaXZhdGUgdGFyZ2V0TWFzazogVWludDhBcnJheSA9IG5ldyBVaW50OEFycmF5KE1BU0tfU0laRSAqIE1BU0tfU0laRSk7XG4gIHByaXZhdGUgdGFyZ2V0UGl4ZWxzID0gMDtcblxuICBwcml2YXRlIHRtcE1hdCA9IG5ldyBUSFJFRS5NYXRyaXg0KCk7XG4gIHByaXZhdGUgdG1wU2NhbGUgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHRtcFYgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFza0NhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgIHRoaXMubWFza0NhbnZhcy53aWR0aCA9IE1BU0tfU0laRTtcbiAgICB0aGlzLm1hc2tDYW52YXMuaGVpZ2h0ID0gTUFTS19TSVpFO1xuICAgIHRoaXMubWFza0N0eCA9IHRoaXMubWFza0NhbnZhcy5nZXRDb250ZXh0KCcyZCcsIHsgd2lsbFJlYWRGcmVxdWVudGx5OiB0cnVlIH0pITtcblxuICAgIHRoaXMuZGVjYWxDYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICB0aGlzLmRlY2FsQ2FudmFzLndpZHRoID0gREVDQUxfU0laRTtcbiAgICB0aGlzLmRlY2FsQ2FudmFzLmhlaWdodCA9IERFQ0FMX1NJWkU7XG4gICAgdGhpcy5kZWNhbEN0eCA9IHRoaXMuZGVjYWxDYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgICB0aGlzLmRlY2FsVGV4dHVyZSA9IG5ldyBUSFJFRS5DYW52YXNUZXh0dXJlKHRoaXMuZGVjYWxDYW52YXMpO1xuICAgIHRoaXMuZGVjYWxUZXh0dXJlLmNvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUHJvamVjdGVkTWFzayhcbiAgICBtZXNoRGF0YTogRXh0cmFjdGVkTWVzaERhdGEsXG4gICAgcXVhdDogVEhSRUUuUXVhdGVybmlvbixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIHBhcmFtczogUHJvamVjdGlvblBhcmFtcyxcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaXplOiBudW1iZXIsXG4gICAgZmlsbFN0eWxlOiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBzaXplLCBzaXplKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZmlsbFN0eWxlO1xuXG4gICAgdGhpcy50bXBTY2FsZS5zZXQoc2NhbGUsIHNjYWxlLCBzY2FsZSk7XG4gICAgdGhpcy50bXBNYXQuY29tcG9zZShwYXJhbXMub2JqZWN0UG9zLCBxdWF0LCB0aGlzLnRtcFNjYWxlKTtcblxuICAgIGNvbnN0IGx4ID0gcGFyYW1zLmxpZ2h0UG9zLng7XG4gICAgY29uc3QgbHkgPSBwYXJhbXMubGlnaHRQb3MueTtcbiAgICBjb25zdCBseiA9IHBhcmFtcy5saWdodFBvcy56O1xuICAgIGNvbnN0IHd6ID0gcGFyYW1zLndhbGxaO1xuICAgIGNvbnN0IHdjeSA9IHBhcmFtcy53YWxsQ2VudGVyWTtcbiAgICBjb25zdCBodyA9IHBhcmFtcy53YWxsSGFsZldpZHRoO1xuICAgIGNvbnN0IGhoID0gcGFyYW1zLndhbGxIYWxmSGVpZ2h0O1xuXG4gICAgY29uc3QgdHJpcyA9IG1lc2hEYXRhLnRyaWFuZ2xlcztcbiAgICBjb25zdCBjb3VudCA9IG1lc2hEYXRhLnRyaUNvdW50O1xuICAgIGNvbnN0IGUgPSB0aGlzLnRtcE1hdC5lbGVtZW50cztcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGJhc2UgPSBpICogOTtcbiAgICAgIGxldCBzeDAgPSAwLCBzeTAgPSAwLCBzeDEgPSAwLCBzeTEgPSAwLCBzeDIgPSAwLCBzeTIgPSAwO1xuICAgICAgbGV0IHZhbGlkID0gdHJ1ZTtcblxuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAzOyBrKyspIHtcbiAgICAgICAgY29uc3QgdnggPSB0cmlzW2Jhc2UgKyBrICogM107XG4gICAgICAgIGNvbnN0IHZ5ID0gdHJpc1tiYXNlICsgayAqIDMgKyAxXTtcbiAgICAgICAgY29uc3QgdnogPSB0cmlzW2Jhc2UgKyBrICogMyArIDJdO1xuXG4gICAgICAgIGNvbnN0IHd4ID0gZVswXSAqIHZ4ICsgZVs0XSAqIHZ5ICsgZVs4XSAqIHZ6ICsgZVsxMl07XG4gICAgICAgIGNvbnN0IHd5ID0gZVsxXSAqIHZ4ICsgZVs1XSAqIHZ5ICsgZVs5XSAqIHZ6ICsgZVsxM107XG4gICAgICAgIGNvbnN0IHd6cCA9IGVbMl0gKiB2eCArIGVbNl0gKiB2eSArIGVbMTBdICogdnogKyBlWzE0XTtcblxuICAgICAgICBjb25zdCBkeiA9IHd6cCAtIGx6O1xuICAgICAgICBpZiAoTWF0aC5hYnMoZHopIDwgMC4wNSkge1xuICAgICAgICAgIHZhbGlkID0gZmFsc2U7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdCA9ICh3eiAtIGx6KSAvIGR6O1xuICAgICAgICBjb25zdCBweCA9IGx4ICsgKHd4IC0gbHgpICogdDtcbiAgICAgICAgY29uc3QgcHkgPSBseSArICh3eSAtIGx5KSAqIHQ7XG5cbiAgICAgICAgLy8gTWFwIHdvcmxkIChweCwgcHkpIG9udG8gY2FudmFzIFswLi5zaXplXVxuICAgICAgICBjb25zdCB1ID0gKHB4IC8gaHcpICogMC41ICsgMC41O1xuICAgICAgICBjb25zdCB2ID0gMC41IC0gKChweSAtIHdjeSkgLyBoaCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IGN4ID0gdSAqIHNpemU7XG4gICAgICAgIGNvbnN0IGN5ID0gdiAqIHNpemU7XG5cbiAgICAgICAgaWYgKGsgPT09IDApIHsgc3gwID0gY3g7IHN5MCA9IGN5OyB9XG4gICAgICAgIGVsc2UgaWYgKGsgPT09IDEpIHsgc3gxID0gY3g7IHN5MSA9IGN5OyB9XG4gICAgICAgIGVsc2UgeyBzeDIgPSBjeDsgc3kyID0gY3k7IH1cbiAgICAgIH1cblxuICAgICAgaWYgKCF2YWxpZCkgY29udGludWU7XG4gICAgICAvLyBFbmZvcmNlIGNvbnNpc3RlbnQgcG9zaXRpdmUgMkQgd2luZGluZyBzbyBmcm9udCBhbmQgYmFjayBmYWNlcyBvZiBjbG9zZWQgM0QgbWVzaGVzIG5ldmVyIGNhbmNlbCBvdXRcbiAgICAgIGNvbnN0IGNyb3NzID0gKHN4MSAtIHN4MCkgKiAoc3kyIC0gc3kwKSAtIChzeTEgLSBzeTApICogKHN4MiAtIHN4MCk7XG4gICAgICBpZiAoTWF0aC5hYnMoY3Jvc3MpIDwgMC4wMSkgY29udGludWU7XG4gICAgICBjdHgubW92ZVRvKHN4MCwgc3kwKTtcbiAgICAgIGlmIChjcm9zcyA+IDApIHtcbiAgICAgICAgY3R4LmxpbmVUbyhzeDEsIHN5MSk7XG4gICAgICAgIGN0eC5saW5lVG8oc3gyLCBzeTIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmxpbmVUbyhzeDIsIHN5Mik7XG4gICAgICAgIGN0eC5saW5lVG8oc3gxLCBzeTEpO1xuICAgICAgfVxuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIH1cbiAgICBjdHguZmlsbCgpO1xuICB9XG5cbiAgLyoqXG4gICAqIENvbXB1dGVzIGFuZCBzdG9yZXMgdGhlIHRhcmdldCBtYXNrIGFuZCByZW5kZXJzIHRoZSBzdHlsaXplZCBnbG93aW5nIHRhcmdldCBvdXRsaW5lIG9udG8gYGRlY2FsVGV4dHVyZWAuXG4gICAqL1xuICBwdWJsaWMgc2V0VGFyZ2V0KFxuICAgIG1lc2hEYXRhOiBFeHRyYWN0ZWRNZXNoRGF0YSxcbiAgICB0YXJnZXRRdWF0OiBUSFJFRS5RdWF0ZXJuaW9uLFxuICAgIHNjYWxlOiBudW1iZXIsXG4gICAgcGFyYW1zOiBQcm9qZWN0aW9uUGFyYW1zLFxuICAgIGlzU3VubGlnaHQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgLy8gMS4gUmVuZGVyIDY0eDY0IGJpbmFyeSBtYXNrIGZvciBmYXN0IElvVVxuICAgIHRoaXMucmVuZGVyUHJvamVjdGVkTWFzayhtZXNoRGF0YSwgdGFyZ2V0UXVhdCwgc2NhbGUsIHBhcmFtcywgdGhpcy5tYXNrQ3R4LCBNQVNLX1NJWkUsICcjZmZmZmZmJyk7XG4gICAgY29uc3QgaW1nID0gdGhpcy5tYXNrQ3R4LmdldEltYWdlRGF0YSgwLCAwLCBNQVNLX1NJWkUsIE1BU0tfU0laRSkuZGF0YTtcbiAgICBsZXQgY291bnQgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTUFTS19TSVpFICogTUFTS19TSVpFOyBpKyspIHtcbiAgICAgIGNvbnN0IGZpbGxlZCA9IGltZ1tpICogNCArIDNdID4gMTAwID8gMSA6IDA7XG4gICAgICB0aGlzLnRhcmdldE1hc2tbaV0gPSBmaWxsZWQ7XG4gICAgICBjb3VudCArPSBmaWxsZWQ7XG4gICAgfVxuICAgIHRoaXMudGFyZ2V0UGl4ZWxzID0gTWF0aC5tYXgoMSwgY291bnQpO1xuXG4gICAgLy8gMi4gUmVuZGVyIGNyaXNwIHN0eWxpemVkIDUxMng1MTIgdGFyZ2V0IHNpbGhvdWV0dGUgZGVjYWwgb24gdGhlIHdhbGxcbiAgICB0aGlzLnJlbmRlclRhcmdldERlY2FsKG1lc2hEYXRhLCB0YXJnZXRRdWF0LCBzY2FsZSwgcGFyYW1zLCBpc1N1bmxpZ2h0LCAwKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJUYXJnZXREZWNhbChcbiAgICBtZXNoRGF0YTogRXh0cmFjdGVkTWVzaERhdGEsXG4gICAgdGFyZ2V0UXVhdDogVEhSRUUuUXVhdGVybmlvbixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIHBhcmFtczogUHJvamVjdGlvblBhcmFtcyxcbiAgICBpc1N1bmxpZ2h0OiBib29sZWFuLFxuICAgIGFsaWdubWVudDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuZGVjYWxDdHg7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBERUNBTF9TSVpFLCBERUNBTF9TSVpFKTtcblxuICAgIC8vIERyYXcgZmlsbGVkIHNpbGhvdWV0dGUgaW50byBhbiBvZmZzY3JlZW4gc2NyYXRjaCBvciBkaXJlY3RseSB3aXRoIGVkZ2UgZGV0ZWN0aW9uXG4gICAgY29uc3Qgb2ZmID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgb2ZmLndpZHRoID0gREVDQUxfU0laRTtcbiAgICBvZmYuaGVpZ2h0ID0gREVDQUxfU0laRTtcbiAgICBjb25zdCBvY3R4ID0gb2ZmLmdldENvbnRleHQoJzJkJykhO1xuICAgIHRoaXMucmVuZGVyUHJvamVjdGVkTWFzayhtZXNoRGF0YSwgdGFyZ2V0UXVhdCwgc2NhbGUsIHBhcmFtcywgb2N0eCwgREVDQUxfU0laRSwgJyNmZmZmZmYnKTtcblxuICAgIC8vIFN1YnRsZSBpbnRlcmlvciB0aW50XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBpc1N1bmxpZ2h0ID8gMC4xNCA6IDAuMTI7XG4gICAgY3R4LmRyYXdJbWFnZShvZmYsIDAsIDApO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnc291cmNlLWluJztcbiAgICBjdHguZmlsbFN0eWxlID0gYWxpZ25tZW50ID49IDAuODUgPyAnIzZlZTdiNycgOiAoaXNTdW5saWdodCA/ICcjMjU2M2ViJyA6ICcjZjU5ZTBiJyk7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIERFQ0FMX1NJWkUsIERFQ0FMX1NJWkUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBHbG93aW5nIG91dGxpbmUgdmlhIDgtZGlyZWN0aW9uIG9mZnNldCBkaWxhdGlvbiBtaW51cyBpbnRlcmlvclxuICAgIGNvbnN0IG91dGxpbmVDYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICBvdXRsaW5lQ2FudmFzLndpZHRoID0gREVDQUxfU0laRTtcbiAgICBvdXRsaW5lQ2FudmFzLmhlaWdodCA9IERFQ0FMX1NJWkU7XG4gICAgY29uc3QgbGN0eCA9IG91dGxpbmVDYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgY29uc3QgciA9IDU7XG4gICAgZm9yIChsZXQgYSA9IDA7IGEgPCA4OyBhKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChhIC8gOCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGxjdHguZHJhd0ltYWdlKG9mZiwgTWF0aC5jb3MoYW5nKSAqIHIsIE1hdGguc2luKGFuZykgKiByKTtcbiAgICB9XG4gICAgbGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnZGVzdGluYXRpb24tb3V0JztcbiAgICBsY3R4LmRyYXdJbWFnZShvZmYsIDAsIDApO1xuICAgIGxjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NvdXJjZS1pbic7XG4gICAgY29uc3Qgc3Ryb2tlQ29sb3IgPVxuICAgICAgYWxpZ25tZW50ID49IDAuODVcbiAgICAgICAgPyAoaXNTdW5saWdodCA/ICcjMDU5NjY5JyA6ICcjODZlZmFjJylcbiAgICAgICAgOiBpc1N1bmxpZ2h0XG4gICAgICAgICAgPyAnIzFkNGVkOCdcbiAgICAgICAgICA6ICcjZmZjZjcwJztcbiAgICBsY3R4LmZpbGxTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgIGxjdHguZmlsbFJlY3QoMCwgMCwgREVDQUxfU0laRSwgREVDQUxfU0laRSk7XG5cbiAgICAvLyBHbG93IHBhc3MgKyBjcmlzcCBvdXRsaW5lIHBhc3NcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gaXNTdW5saWdodCA/IDggOiAxNDtcbiAgICBjdHguZHJhd0ltYWdlKG91dGxpbmVDYW52YXMsIDAsIDApO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHguZHJhd0ltYWdlKG91dGxpbmVDYW52YXMsIDAsIDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBTdWJ0bGUgZnJhbWluZyByZXRpY2xlIGNvcm5lcnMgYXJvdW5kIHRoZSBwcm9qZWN0aW9uIGFyZWFcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU3VubGlnaHQgPyAncmdiYSgyOSwgNzgsIDIxNiwgMC40NSknIDogJ3JnYmEoMjU1LCAyMDcsIDExMiwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGNvbnN0IG0gPSAyODtcbiAgICBjb25zdCBsZW4gPSAzMjtcbiAgICBjb25zdCBjb3JuZXJzID0gW1xuICAgICAgW20sIG0sIDEsIDFdLFxuICAgICAgW0RFQ0FMX1NJWkUgLSBtLCBtLCAtMSwgMV0sXG4gICAgICBbbSwgREVDQUxfU0laRSAtIG0sIDEsIC0xXSxcbiAgICAgIFtERUNBTF9TSVpFIC0gbSwgREVDQUxfU0laRSAtIG0sIC0xLCAtMV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtjeCwgY3ksIGR4LCBkeV0gb2YgY29ybmVycykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCArIGR4ICogbGVuLCBjeSk7XG4gICAgICBjdHgubGluZVRvKGN4LCBjeSk7XG4gICAgICBjdHgubGluZVRvKGN4LCBjeSArIGR5ICogbGVuKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIHRoaXMuZGVjYWxUZXh0dXJlLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgfVxuXG4gIC8qKlxuICAgKiBDb21wdXRlcyBjdXJyZW50IDJEIHNpbGhvdWV0dGUgbWF0Y2ggc2NvcmUgaW4gWzAuLjFdIHVzaW5nIEludGVyc2VjdGlvbiBvdmVyIFVuaW9uIChJb1UpLlxuICAgKi9cbiAgcHVibGljIGNvbXB1dGVBbGlnbm1lbnQoXG4gICAgbWVzaERhdGE6IEV4dHJhY3RlZE1lc2hEYXRhLFxuICAgIGN1cnJlbnRRdWF0OiBUSFJFRS5RdWF0ZXJuaW9uLFxuICAgIHNjYWxlOiBudW1iZXIsXG4gICAgcGFyYW1zOiBQcm9qZWN0aW9uUGFyYW1zXG4gICk6IG51bWJlciB7XG4gICAgdGhpcy5yZW5kZXJQcm9qZWN0ZWRNYXNrKG1lc2hEYXRhLCBjdXJyZW50UXVhdCwgc2NhbGUsIHBhcmFtcywgdGhpcy5tYXNrQ3R4LCBNQVNLX1NJWkUsICcjZmZmZmZmJyk7XG4gICAgY29uc3QgaW1nID0gdGhpcy5tYXNrQ3R4LmdldEltYWdlRGF0YSgwLCAwLCBNQVNLX1NJWkUsIE1BU0tfU0laRSkuZGF0YTtcblxuICAgIGxldCBpbnRlcnNlY3Rpb24gPSAwO1xuICAgIGxldCB1bmlvbiA9IDA7XG4gICAgY29uc3QgdG90YWwgPSBNQVNLX1NJWkUgKiBNQVNLX1NJWkU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3RhbDsgaSsrKSB7XG4gICAgICBjb25zdCBjdXIgPSBpbWdbaSAqIDQgKyAzXSA+IDEwMCA/IDEgOiAwO1xuICAgICAgY29uc3QgdGd0ID0gdGhpcy50YXJnZXRNYXNrW2ldO1xuICAgICAgaWYgKGN1ciB8IHRndCkge1xuICAgICAgICB1bmlvbisrO1xuICAgICAgICBpZiAoY3VyICYgdGd0KSBpbnRlcnNlY3Rpb24rKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodW5pb24gPT09IDAgfHwgdGhpcy50YXJnZXRQaXhlbHMgPT09IDApIHJldHVybiAwO1xuICAgIHJldHVybiBpbnRlcnNlY3Rpb24gLyB1bmlvbjtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuZGVjYWxUZXh0dXJlLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcblxuZXhwb3J0IGludGVyZmFjZSBXYXJtdXBPcHRpb25zIHtcbiAgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXI7XG4gIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgY2FtZXJhOiBUSFJFRS5DYW1lcmE7XG4gIGRlZmVycmVkT2JqZWN0cz86IFRIUkVFLk9iamVjdDNEW107XG4gIHRleHR1cmVzPzogVEhSRUUuVGV4dHVyZVtdO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gd2FybXVwU2hhZGVycyh7XG4gIHJlbmRlcmVyLFxuICBzY2VuZSxcbiAgY2FtZXJhLFxuICBkZWZlcnJlZE9iamVjdHMgPSBbXSxcbiAgdGV4dHVyZXMgPSBbXSxcbn06IFdhcm11cE9wdGlvbnMpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc2F2ZWRTdGF0ZTogQXJyYXk8e1xuICAgIG9iajogVEhSRUUuT2JqZWN0M0Q7XG4gICAgdmlzaWJsZTogYm9vbGVhbjtcbiAgICBmcnVzdHVtQ3VsbGVkOiBib29sZWFuO1xuICB9PiA9IFtdO1xuXG4gIGNvbnN0IGxpdmVWaXNpYmxlTGlnaHRzID0gbmV3IFNldDxUSFJFRS5MaWdodD4oKTtcbiAgc2NlbmUudHJhdmVyc2VWaXNpYmxlKChvYmopID0+IHtcbiAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTGlnaHQpIGxpdmVWaXNpYmxlTGlnaHRzLmFkZChvYmopO1xuICB9KTtcblxuICBjb25zdCBzdGFnaW5nR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgc3RhZ2luZ0dyb3VwLm5hbWUgPSAnX1NoYWRlcldhcm11cFN0YWdpbmcnO1xuICBmb3IgKGNvbnN0IG9iaiBvZiBkZWZlcnJlZE9iamVjdHMpIHtcbiAgICBpZiAoIW9iai5wYXJlbnQpIHN0YWdpbmdHcm91cC5hZGQob2JqKTtcbiAgfVxuICBpZiAoc3RhZ2luZ0dyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHNjZW5lLmFkZChzdGFnaW5nR3JvdXApO1xuXG4gIHRyeSB7XG4gICAgc2NlbmUudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSB7XG4gICAgICAgIGlmIChvYmoudmlzaWJsZSAmJiAhbGl2ZVZpc2libGVMaWdodHMuaGFzKG9iaikpIHtcbiAgICAgICAgICBzYXZlZFN0YXRlLnB1c2goe1xuICAgICAgICAgICAgb2JqLFxuICAgICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgICBmcnVzdHVtQ3VsbGVkOiBvYmouZnJ1c3R1bUN1bGxlZCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBvYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5DYW1lcmEpIHJldHVybjtcbiAgICAgIGlmICghb2JqLnZpc2libGUgfHwgb2JqLmZydXN0dW1DdWxsZWQpIHtcbiAgICAgICAgc2F2ZWRTdGF0ZS5wdXNoKHtcbiAgICAgICAgICBvYmosXG4gICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgZnJ1c3R1bUN1bGxlZDogb2JqLmZydXN0dW1DdWxsZWQsXG4gICAgICAgIH0pO1xuICAgICAgICBvYmoudmlzaWJsZSA9IHRydWU7XG4gICAgICAgIG9iai5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IHRleCBvZiB0ZXh0dXJlcykgcmVuZGVyZXIuaW5pdFRleHR1cmUodGV4KTtcblxuICAgIGF3YWl0IHJlbmRlcmVyLmNvbXBpbGVBc3luYyhzY2VuZSwgY2FtZXJhKTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2NlbmUsIGNhbWVyYSk7XG5cbiAgICBhd2FpdCBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHJlc29sdmUoKSkpO1xuICB9IGZpbmFsbHkge1xuICAgIGZvciAoY29uc3QgZW50cnkgb2Ygc2F2ZWRTdGF0ZSkge1xuICAgICAgZW50cnkub2JqLnZpc2libGUgPSBlbnRyeS52aXNpYmxlO1xuICAgICAgZW50cnkub2JqLmZydXN0dW1DdWxsZWQgPSBlbnRyeS5mcnVzdHVtQ3VsbGVkO1xuICAgIH1cbiAgICBpZiAoc3RhZ2luZ0dyb3VwLnBhcmVudCkge1xuICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBbLi4uc3RhZ2luZ0dyb3VwLmNoaWxkcmVuXSkgc3RhZ2luZ0dyb3VwLnJlbW92ZShjaGlsZCk7XG4gICAgICBzY2VuZS5yZW1vdmUoc3RhZ2luZ0dyb3VwKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBQSxZQUFZQSxZQUFXOzs7QUNFaEIsSUFBTSxXQUF5QztBQUFBLEVBQ3BELGFBQWE7QUFBQSxJQUNYLElBQUk7QUFBQSxJQUNKLE1BQU07QUFBQSxJQUNOLEtBQUs7QUFBQSxJQUNMLGFBQ0U7QUFBQSxJQUNGLGtCQUNFO0FBQUEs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QUEsUUFDN0I7QUFDQSxhQUFLLE1BQU0sT0FBTztBQUFBLE1BQ3BCO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxTQUFTO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsZUFBZTtBQUNiLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxVQUFVLGFBQWM7QUFDOUQsWUFBSSxLQUFLLGdCQUFnQixVQUFXLE1BQUssa0JBQWtCO0FBQzNELGFBQUssTUFBTSxvQkFBb0I7QUFDL0IsYUFBSyxlQUFlLElBQUk7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsZUFBZTtBQUNiLFlBQUksS0FBSyxnQkFBZ0IsVUFBVyxNQUFLLGtCQUFrQjtBQUFBLGlCQUNsRCxLQUFLLGdCQUFnQixVQUFXLE1BQUssYUFBYTtBQUFBLE1BQzdEO0FBQUEsTUFDQSx1QkFBdUIsT0FBZTtBQUNwQyxhQUFLLHVCQUF1QixLQUFLO0FBQUEsTUFDbkM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBTSxTQUFTLFNBQVMsZUFBZSxhQUFhO0FBQ3BELElBQU0sT0FBTyxJQUFJLFlBQVksTUFBTTtBQUNuQyxLQUFLLEtBQUssS0FBSzsiLAogICJuYW1lcyI6IFsiVEhSRUUiLCAiVEhSRUUiLCAiVEhSRUUiLCAiY2FudmFzIiwgImNhbnZhcyJdCn0K
