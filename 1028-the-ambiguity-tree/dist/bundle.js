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
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "ambiguity_tree_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/bgm_puzzle.mp3",
          click: "assets/audio/sfx_click.wav",
          pickup: "assets/audio/sfx_pickup.wav",
          attach: "assets/audio/sfx_attach.wav",
          flip: "assets/audio/sfx_flip.wav",
          correct: "assets/audio/sfx_correct.wav",
          sticker: "assets/audio/sfx_sticker.wav",
          hint: "assets/audio/sfx_hint.wav",
          popup: "assets/audio/sfx_popup.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.preload().then(() => {
          this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
        });
      }
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.06 });
    }
    playPickup() {
      this.audio.playSfx("pickup", { volume: 0.65, jitter: 0.05 });
    }
    playAttach() {
      this.audio.playSfx("attach", { volume: 0.72, jitter: 0.04 });
    }
    playFlip() {
      this.audio.playSfx("flip", { volume: 0.6, jitter: 0.04 });
    }
    playCorrect() {
      this.audio.playSfx("correct", { volume: 0.78 });
    }
    playSticker() {
      this.audio.playSfx("sticker", { volume: 0.82 });
    }
    playHint() {
      this.audio.playSfx("hint", { volume: 0.65 });
    }
    playPopup() {
      this.audio.playSfx("popup", { volume: 0.5 });
    }
  };

  // src/data/puzzles.ts
  var CONCEPTS = {
    ambiguity: {
      id: "ambiguity",
      term: "Structural Ambiguity",
      tag: "BIG IDEA",
      color: "#7C3AED",
      shortDef: "When the exact same sentence can mean two totally different things depending on how its words are grouped together!",
      kidExample: '"I saw the astronomer with the telescope" \u2014 Does "with the telescope" belong to SAW (my tool) or ASTRONOMER (their gear)?',
      realWorldTip: "Writers, journalists, and voice assistants watch out for structural ambiguity so readers and robots never misunderstand them."
    },
    vp: {
      id: "vp",
      term: "Verb Phrase (VP)",
      tag: "VP",
      color: "#0D9488",
      shortDef: "The ACTION part of a sentence! Attaching a branch to the Verb Phrase tells us HOW, WHERE, or WITH WHAT the action happened.",
      kidExample: 'In "saw the astronomer [with the telescope]", hooking to VP means the telescope helped you DO the seeing.',
      realWorldTip: "When giving instructions or recipes, make sure action modifiers clearly describe the verb!"
    },
    np: {
      id: "np",
      term: "Noun Phrase (NP)",
      tag: "NP",
      color: "#2563EB",
      shortDef: "A PERSON, PLACE, or THING plus its describing words! Attaching a branch to a Noun Phrase tells us WHICH person or thing we mean.",
      kidExample: 'In "the astronomer [with the telescope]", hooking to NP describes which astronomer\u2014the one holding a telescope!',
      realWorldTip: "In mysteries and news reports, attaching details to the right Noun Phrase makes sure everyone knows who did what."
    },
    pp: {
      id: "pp",
      term: "Prepositional Phrase (PP)",
      tag: "PP",
      color: "#D97706",
      shortDef: 'A mini-phrase starting with a helper word like "with", "in", "on", or "from" that adds time, place, or tool details.',
      kidExample: '"in the red hat", "on the porch", and "from the balcony" are all Prepositional Phrases that can snap onto VP or NP!',
      realWorldTip: 'Moving a Prepositional Phrase to the front of a sentence ("On the porch, she fed the dog") often removes confusion immediately.'
    },
    rc: {
      id: "rc",
      term: "Relative Clause (RC)",
      tag: "RC",
      color: "#DB2777",
      shortDef: 'A mini-sentence starting with "who", "which", or "that" tucked inside a Noun Phrase to give extra info about a noun.',
      kidExample: 'In "the student [who won]", the Relative Clause "who won" lives inside the Noun Phrase\u2014and another modifier can even attach inside it!',
      realWorldTip: "Recursion lets sentences nest phrases inside phrases like Russian dolls\u2014that is how human language creates infinite new ideas!"
    }
  };
  var PUZZLE_LEVELS = [
    {
      id: 1,
      title: "The Starry Telescope",
      sentence: "I saw the astronomer with the telescope.",
      subjectNP: "I",
      verb: "saw",
      objectNP: "the astronomer",
      modifierTag: "PP",
      modifierText: "with the telescope",
      goalOrder: ["VP", "NP"],
      introConceptIds: ["ambiguity"],
      timerSeconds: 45,
      realWorldContext: "Science Journalism Tip: Clarify who used the instrument so readers picture the exact observation!",
      sticker: {
        id: "s1_telescope",
        name: "Starry Telescope",
        subtitle: "Untangled your first PP branch!",
        image: "assets/stickers/s1_telescope.png"
      },
      meanings: {
        VP: {
          target: "VP",
          promptTitle: "Meaning 1: YOU have the telescope!",
          promptQuestion: "Build the tree where YOU used the telescope to see the astronomer.",
          sceneImage: "assets/scenes/l1_vp.png",
          sceneCaption: "VP Branch: I used a brass telescope to spot the astronomer!",
          grammarExplanation: 'Because "with the telescope" connects to the Verb Phrase (saw), it describes HOW you did the seeing.',
          clearRewrite: '"Using my telescope, I saw the astronomer."',
          hintText: "Ask: HOW did I see? Actions live in the teal Verb Phrase (VP)!"
        },
        NP: {
          target: "NP",
          promptTitle: "Meaning 2: The ASTRONOMER has it!",
          promptQuestion: "Now flip the tree so the ASTRONOMER is the one holding the telescope.",
          sceneImage: "assets/scenes/l1_np.png",
          sceneCaption: "NP Branch: I waved at the astronomer who was holding a telescope!",
          grammarExplanation: 'Because "with the telescope" connects to the Noun Phrase (the astronomer), it describes WHICH astronomer you saw.',
          clearRewrite: '"I saw the astronomer who was carrying a telescope."',
          hintText: "Ask: WHICH astronomer? People and things live in the blue Noun Phrase (NP)!"
        }
      }
    },
    {
      id: 2,
      title: "The Red Hat Chase",
      sentence: "The detective chased the suspect in the red hat.",
      subjectNP: "The detective",
      verb: "chased",
      objectNP: "the suspect",
      modifierTag: "PP",
      modifierText: "in the red hat",
      goalOrder: ["NP", "VP"],
      introConceptIds: ["pp"],
      timerSeconds: 45,
      realWorldContext: "Mystery Reporting Tip: Witness statements need crystal-clear syntax so the right person gets spotted!",
      sticker: {
        id: "s2_redhat",
        name: "Sleuth Fedora",
        subtitle: "Solved the Red Hat mystery!",
        image: "assets/stickers/s2_redhat.png"
      },
      meanings: {
        NP: {
          target: "NP",
          promptTitle: "Meaning 1: The SUSPECT wears the red hat!",
          promptQuestion: "Attach the branch so the SUSPECT is the one wearing the big red hat.",
          sceneImage: "assets/scenes/l2_np.png",
          sceneCaption: "NP Branch: The detective chased the suspect who was wearing a red hat!",
          grammarExplanation: 'Attaching "in the red hat" to the Noun Phrase (the suspect) tells us which suspect was running away.',
          clearRewrite: '"The detective chased the suspect who wore a red hat."',
          hintText: "If the hat describes the SUSPECT (a noun), snap it to the blue NP node!"
        },
        VP: {
          target: "VP",
          promptTitle: "Meaning 2: The DETECTIVE wears it!",
          promptQuestion: "Now flip it so the DETECTIVE is wearing the red hat during the chase.",
          sceneImage: "assets/scenes/l2_vp.png",
          sceneCaption: "VP Branch: Wearing a big red hat, the detective chased the suspect!",
          grammarExplanation: 'Attaching "in the red hat" to the Verb Phrase (chased) describes how the detective carried out the chase.',
          clearRewrite: '"Wearing a red hat, the detective chased the suspect."',
          hintText: "To describe HOW the detective did the chasing, connect to the teal VP node!"
        }
      }
    },
    {
      id: 3,
      title: "The Porch Puppy",
      sentence: "She fed the dog on the porch.",
      subjectNP: "She",
      verb: "fed",
      objectNP: "the dog",
      modifierTag: "PP",
      modifierText: "on the porch",
      goalOrder: ["VP", "NP"],
      introConceptIds: [],
      timerSeconds: 45,
      realWorldContext: "Storybook Editing Tip: Location phrases can place the whole action OR just point out one character!",
      sticker: {
        id: "s3_puppy",
        name: "Porch Puppy",
        subtitle: "Mastered location phrases!",
        image: "assets/stickers/s3_puppy.png"
      },
      meanings: {
        VP: {
          target: "VP",
          promptTitle: "Meaning 1: BOTH are on the porch!",
          promptQuestion: "Build the tree where the whole feeding action happens ON the porch.",
          sceneImage: "assets/scenes/l3_vp.png",
          sceneCaption: "VP Branch: Both of them are on the porch while she feeds the puppy!",
          grammarExplanation: 'Connecting "on the porch" to the Verb Phrase (fed) sets the location of the entire feeding action.',
          clearRewrite: '"On the porch, she fed the dog."',
          hintText: "WHERE did the feeding action happen? Attach to the teal VP node!"
        },
        NP: {
          target: "NP",
          promptTitle: "Meaning 2: Only the DOG is on the porch!",
          promptQuestion: "Flip the tree so she tosses a treat from the yard to the dog ON the porch.",
          sceneImage: "assets/scenes/l3_np.png",
          sceneCaption: "NP Branch: From the lawn, she tossed a biscuit to the dog on the porch!",
          grammarExplanation: 'Connecting "on the porch" to the Noun Phrase (the dog) identifies WHICH dog got fed\u2014the one on the porch.',
          clearRewrite: '"She fed the dog that was sitting on the porch."',
          hintText: 'WHICH dog did she feed? Attach to the blue NP node ("the dog")!'
        }
      }
    },
    {
      id: 4,
      title: "Sprinkle Surprise",
      sentence: "The baker decorated the cake with sprinkles.",
      subjectNP: "The baker",
      verb: "decorated",
      objectNP: "the cake",
      modifierTag: "PP",
      modifierText: "with sprinkles",
      goalOrder: ["VP", "NP"],
      introConceptIds: [],
      timerSeconds: 45,
      realWorldContext: "Recipe Writing Tip: Chefs avoid ambiguity so nobody pours sprinkles when they meant to frost a sprinkle cake!",
      sticker: {
        id: "s4_cake",
        name: "Sprinkle Cake",
        subtitle: "Tool vs. Topping pro!",
        image: "assets/stickers/s4_cake.png"
      },
      meanings: {
        VP: {
          target: "VP",
          promptTitle: "Meaning 1: Sprinkles are the TOOL!",
          promptQuestion: "Build the tree where the baker USES sprinkles to decorate a plain cake.",
          sceneImage: "assets/scenes/l4_vp.png",
          sceneCaption: "VP Branch: The baker shakes a shower of rainbow sprinkles onto the cake!",
          grammarExplanation: 'Attaching "with sprinkles" to the Verb Phrase (decorated) means sprinkles are the ingredient used for decorating.',
          clearRewrite: '"Using sprinkles, the baker decorated the cake."',
          hintText: "WHAT did the baker use to decorate? Action tools hook to the teal VP node!"
        },
        NP: {
          target: "NP",
          promptTitle: "Meaning 2: The CAKE already has sprinkles!",
          promptQuestion: "Flip the tree so the baker frosts the cake that ALREADY has sprinkles on it.",
          sceneImage: "assets/scenes/l4_np.png",
          sceneCaption: "NP Branch: The baker pipes frosting onto the sprinkle-covered cake!",
          grammarExplanation: 'Attaching "with sprinkles" to the Noun Phrase (the cake) tells us WHICH cake got frosted.',
          clearRewrite: '"The baker decorated the cake that had sprinkles on it."',
          hintText: 'WHICH cake is the baker frosting? Hook it to the blue NP node ("the cake")!'
        }
      }
    },
    {
      id: 5,
      title: "Balcony Birdwatching",
      sentence: "We watched the birds from the balcony.",
      subjectNP: "We",
      verb: "watched",
      objectNP: "the birds",
      modifierTag: "PP",
      modifierText: "from the balcony",
      goalOrder: ["NP", "VP"],
      introConceptIds: [],
      timerSeconds: 45,
      realWorldContext: "Field Notes Tip: Naturalists separate where the observer stood from where the wildlife was spotted!",
      sticker: {
        id: "s5_birds",
        name: "Bluebird Spotter",
        subtitle: "Eagle-eyed syntactician!",
        image: "assets/stickers/s5_birds.png"
      },
      meanings: {
        NP: {
          target: "NP",
          promptTitle: "Meaning 1: Birds FROM the balcony!",
          promptQuestion: "Build the tree where the birds are perched on the balcony while we look up!",
          sceneImage: "assets/scenes/l5_np.png",
          sceneCaption: "NP Branch: Down on the lawn, we watched the birds perched on the balcony!",
          grammarExplanation: 'Attaching "from the balcony" to the Noun Phrase (the birds) identifies which birds\u2014the balcony birds!',
          clearRewrite: '"We watched the birds that were perched on the balcony."',
          hintText: "WHICH birds are we watching? Snap the branch to the blue NP node!"
        },
        VP: {
          target: "VP",
          promptTitle: "Meaning 2: WE are on the balcony!",
          promptQuestion: "Flip the tree so WE stand on the balcony watching birds in the sky.",
          sceneImage: "assets/scenes/l5_vp.png",
          sceneCaption: "VP Branch: From up on our cozy balcony, we watched birds soar in the sky!",
          grammarExplanation: 'Attaching "from the balcony" to the Verb Phrase (watched) describes WHERE our watching took place.',
          clearRewrite: '"From the balcony, we watched the birds."',
          hintText: "WHERE did our watching happen? Connect it to the teal VP node!"
        }
      }
    },
    {
      id: 6,
      title: "The Winning Smile",
      sentence: "The teacher praised the student who won with a smile.",
      subjectNP: "The teacher",
      verb: "praised",
      objectNP: "the student",
      objectHasRC: true,
      objectRC: "who won",
      modifierTag: "RC",
      modifierText: "with a smile",
      goalOrder: ["VP", "NP"],
      introConceptIds: ["rc"],
      timerSeconds: 50,
      realWorldContext: 'Editor-in-Chief Boss Level: Nested Relative Clauses ("who won") create recursive trees\u2014great editors untangle them!',
      sticker: {
        id: "s6_owl",
        name: "Golden Syntax Owl",
        subtitle: "Mastered Relative Clauses & Recursion!",
        image: "assets/stickers/s6_owl.png"
      },
      meanings: {
        VP: {
          target: "VP",
          promptTitle: "Meaning 1: The TEACHER is smiling!",
          promptQuestion: 'Attach "with a smile" so the TEACHER praises with a big cheerful grin.',
          sceneImage: "assets/scenes/l6_vp.png",
          sceneCaption: "VP Branch: With a huge smile, the teacher praised the winning student!",
          grammarExplanation: 'Attaching "with a smile" high up on the main Verb Phrase (praised) describes HOW the teacher gave praise.',
          clearRewrite: '"With a smile, the teacher praised the student who won."',
          hintText: 'WHO is doing the praising? Hook "with a smile" to the main teal VP node!'
        },
        NP: {
          target: "NP",
          promptTitle: "Meaning 2: The STUDENT won with a smile!",
          promptQuestion: 'Flip the tree so "with a smile" tucks inside the Relative Clause ("who won")!',
          sceneImage: "assets/scenes/l6_np.png",
          sceneCaption: "NP/RC Branch: The serious teacher praised the student who won with a huge grin!",
          grammarExplanation: `Attaching "with a smile" inside the Noun Phrase's Relative Clause ("who won") means the STUDENT won with a smile!`,
          clearRewrite: '"The teacher praised the student who had won with a big smile."',
          hintText: 'Tuck "with a smile" into the blue NP + RC branch ("the student who won")!'
        }
      }
    }
  ];

  // src/storage.ts
  var STORAGE_KEY = "ambiguity_tree_progress_v1";
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    unlockedLevelIndex: 0,
    completedLevels: [],
    earnedStickers: [],
    seenConcepts: [],
    bonusHints: 2,
    bestScore: 0,
    tutorialCompleted: false
  };
  async function hydrateProgress(maxLevelIndex) {
    const raw = await loadState(STORAGE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_PROGRESS);
    }
    const unlocked = Number.isFinite(raw.unlockedLevelIndex) ? Math.max(0, Math.min(maxLevelIndex, Math.floor(raw.unlockedLevelIndex))) : 0;
    const bonusHints = Number.isFinite(raw.bonusHints) ? Math.max(0, Math.floor(raw.bonusHints)) : DEFAULT_PROGRESS.bonusHints;
    const bestScore = Number.isFinite(raw.bestScore) ? Math.max(0, Math.floor(raw.bestScore)) : 0;
    return {
      schemaVersion: 1,
      unlockedLevelIndex: unlocked,
      completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => typeof n === "number" && Number.isFinite(n)) : [],
      earnedStickers: Array.isArray(raw.earnedStickers) ? raw.earnedStickers.filter((s) => typeof s === "string") : [],
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((s) => typeof s === "string") : [],
      bonusHints,
      bestScore,
      tutorialCompleted: Boolean(raw.tutorialCompleted)
    };
  }
  async function persistProgress(progress) {
    await saveState(STORAGE_KEY, progress);
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), {
      key: STORAGE_KEY,
      intervalMs: 12e3
    });
  }

  // src/treeRenderer.ts
  var SyntaxTreeCanvas = class {
    canvas;
    ctx;
    callbacks;
    level = null;
    attachedTo = null;
    goalTarget = null;
    highlightSocket = null;
    interactive = true;
    // Layout coordinates (in CSS pixels)
    width = 600;
    height = 420;
    dpr = 1;
    // Key node centers
    posS = { x: 300, y: 44 };
    posSubjNP = { x: 130, y: 122 };
    posVP = { x: 390, y: 122 };
    posV = { x: 255, y: 214 };
    posObjNP = { x: 430, y: 214 };
    posObjRC = { x: 430, y: 292 };
    // Drop socket hitboxes
    vpSocketRect = { x: 0, y: 0, w: 0, h: 0 };
    npSocketRect = { x: 0, y: 0, w: 0, h: 0 };
    // Modifier branch card state
    modHomePos = { x: 300, y: 360 };
    modPos = { x: 300, y: 360 };
    modTargetPos = { x: 300, y: 360 };
    modSize = { x: 200, y: 54 };
    // Drag / select state
    dragging = false;
    selected = false;
    dragOffset = { x: 0, y: 0 };
    hoverTarget = null;
    activePointerId = null;
    // Animation clocks & particles
    time = 0;
    snapPulse = 0;
    particles = [];
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for SyntaxTreeCanvas");
      }
      this.ctx = ctx;
      this.callbacks = callbacks;
      this.bindEvents();
    }
    setLevel(level, attachedTo, goalTarget) {
      this.level = level;
      this.attachedTo = attachedTo;
      this.goalTarget = goalTarget;
      this.dragging = false;
      this.selected = false;
      this.hoverTarget = null;
      this.computeLayout();
      this.syncModifierTarget(true);
    }
    setAttachment(target, burst = false) {
      this.attachedTo = target;
      this.selected = false;
      this.hoverTarget = null;
      this.syncModifierTarget(false);
      if (target) {
        this.snapPulse = 1;
        if (burst) {
          const anchor = target === "VP" ? this.posVP : this.posObjNP;
          this.spawnCelebration(anchor.x, anchor.y);
        }
      }
    }
    setGoalTarget(goalTarget) {
      this.goalTarget = goalTarget;
    }
    setHighlightSocket(target) {
      this.highlightSocket = target;
    }
    setInteractive(enabled) {
      this.interactive = enabled;
      if (!enabled) {
        this.dragging = false;
        this.selected = false;
        this.hoverTarget = null;
      }
    }
    spawnCelebration(cx, cy) {
      const x = cx ?? this.modPos.x;
      const y = cy ?? this.modPos.y;
      const colors = ["#F59E0B", "#10B981", "#3B82F6", "#EC4899", "#8B5CF6"];
      for (let i = 0; i < 24; i++) {
        const angle = Math.PI * 2 * i / 24 + (Math.random() - 0.5) * 0.3;
        const speed = 75 + Math.random() * 145;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 4 + Math.random() * 5,
          color: colors[i % colors.length],
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9
        });
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.floor(rect.width);
      this.height = Math.floor(rect.height);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.computeLayout();
      this.syncModifierTarget(true);
    }
    computeLayout() {
      const w = this.width;
      const h = this.height;
      const compact = w < 440 || h < 320;
      this.posS = { x: w * 0.44, y: Math.max(28, h * 0.11) };
      this.posSubjNP = { x: w * 0.17, y: h * 0.31 };
      this.posVP = { x: w * 0.56, y: h * 0.31 };
      this.posV = { x: w * 0.24, y: h * 0.57 };
      this.posObjNP = { x: w * 0.54, y: h * 0.57 };
      this.posObjRC = { x: w * 0.54, y: h * 0.74 };
      const modW = Math.min(compact ? 168 : 210, w * 0.42);
      const modH = compact ? 44 : 50;
      this.modSize = { x: modW, y: modH };
      this.modHomePos = { x: w * 0.5, y: h - modH * 0.5 - (compact ? 12 : 18) };
      const sockW = compact ? 112 : 136;
      const sockH = compact ? 50 : 58;
      this.vpSocketRect = {
        x: this.posVP.x - sockW / 2,
        y: this.posVP.y - sockH / 2,
        w: sockW,
        h: sockH
      };
      this.npSocketRect = {
        x: this.posObjNP.x - sockW / 2,
        y: this.posObjNP.y - sockH / 2,
        w: sockW,
        h: sockH
      };
    }
    syncModifierTarget(immediate) {
      const w = this.width;
      const h = this.height;
      if (this.attachedTo === "VP") {
        const rightX = Math.min(w - this.modSize.x * 0.54, Math.max(this.posObjNP.x + this.modSize.x * 0.62, w * 0.81));
        this.modTargetPos = {
          x: rightX,
          y: h * 0.57
        };
        if (rightX - this.posObjNP.x < this.modSize.x * 0.5 + 52) {
          this.modTargetPos = {
            x: Math.min(w - this.modSize.x * 0.54, w * 0.76),
            y: h * 0.8
          };
        }
      } else if (this.attachedTo === "NP") {
        const baseY = this.level?.objectHasRC ? h * 0.88 : h * 0.81;
        this.modTargetPos = {
          x: Math.min(w - this.modSize.x * 0.54, Math.max(this.modSize.x * 0.54, this.posObjNP.x + w * 0.08)),
          y: Math.min(h - this.modSize.y * 0.58, baseY)
        };
      } else {
        this.modTargetPos = { ...this.modHomePos };
      }
      if (immediate) {
        this.modPos = { ...this.modTargetPos };
      }
    }
    getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
    hitRect(pt, r, pad = 12) {
      return pt.x >= r.x - pad && pt.x <= r.x + r.w + pad && pt.y >= r.y - pad && pt.y <= r.y + r.h + pad;
    }
    hitModifier(pt) {
      const hw = this.modSize.x / 2 + 12;
      const hh = this.modSize.y / 2 + 12;
      return pt.x >= this.modPos.x - hw && pt.x <= this.modPos.x + hw && pt.y >= this.modPos.y - hh && pt.y <= this.modPos.y + hh;
    }
    detectSocketTarget(pt) {
      const dVP = Math.hypot(pt.x - this.posVP.x, pt.y - this.posVP.y);
      const dNP = Math.hypot(pt.x - this.posObjNP.x, pt.y - this.posObjNP.y);
      const radius = Math.max(66, Math.min(105, this.width * 0.17));
      if (dVP < radius && dVP <= dNP) return "VP";
      if (dNP < radius && dNP < dVP) return "NP";
      if (this.hitRect(pt, this.vpSocketRect, 14)) return "VP";
      if (this.hitRect(pt, this.npSocketRect, 14)) return "NP";
      return null;
    }
    bindEvents() {
      this.canvas.addEventListener("pointerdown", (e) => {
        if (!this.interactive || !this.level) return;
        const pt = this.getCanvasPoint(e);
        if (!this.hitModifier(pt)) {
          const directTarget = this.detectSocketTarget(pt);
          if (directTarget) {
            this.selected = false;
            this.callbacks.onAttach(directTarget);
            return;
          }
        }
        if (this.hitModifier(pt)) {
          this.dragging = true;
          this.selected = true;
          this.activePointerId = e.pointerId;
          this.dragOffset = { x: pt.x - this.modPos.x, y: pt.y - this.modPos.y };
          this.canvas.setPointerCapture(e.pointerId);
          this.callbacks.onPickup();
          this.canvas.style.cursor = "grabbing";
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.interactive || !this.level) return;
        const pt = this.getCanvasPoint(e);
        if (this.dragging && this.activePointerId === e.pointerId) {
          this.modPos.x = Math.max(this.modSize.x * 0.4, Math.min(this.width - this.modSize.x * 0.4, pt.x - this.dragOffset.x));
          this.modPos.y = Math.max(this.modSize.y * 0.5, Math.min(this.height - this.modSize.y * 0.5, pt.y - this.dragOffset.y));
          this.hoverTarget = this.detectSocketTarget(this.modPos);
        } else {
          const overMod = this.hitModifier(pt);
          const overSock = this.detectSocketTarget(pt);
          this.hoverTarget = overSock;
          this.canvas.style.cursor = overMod ? "grab" : overSock ? "pointer" : "default";
        }
      });
      const endDrag = (e) => {
        if (!this.dragging || this.activePointerId !== e.pointerId) return;
        this.dragging = false;
        this.activePointerId = null;
        this.canvas.style.cursor = "default";
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
        }
        const dropTarget = this.detectSocketTarget(this.modPos);
        if (dropTarget) {
          this.selected = false;
          this.callbacks.onAttach(dropTarget);
        } else {
          this.syncModifierTarget(false);
        }
        this.hoverTarget = null;
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    update(dt) {
      this.time += dt;
      if (this.snapPulse > 0) {
        this.snapPulse = Math.max(0, this.snapPulse - dt * 2.4);
      }
      if (!this.dragging) {
        const lerp = 1 - Math.exp(-14 * dt);
        this.modPos.x += (this.modTargetPos.x - this.modPos.x) * lerp;
        this.modPos.y += (this.modTargetPos.y - this.modPos.y) * lerp;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 280 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const w = this.width;
      const h = this.height;
      const compact = w < 440 || h < 320;
      ctx.fillStyle = "#FDFBF7";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 1;
      const step = 24;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      if (!this.level) {
        ctx.restore();
        return;
      }
      const lvl = this.level;
      this.drawBranch(ctx, this.posS, this.posSubjNP, "#64748B", 3, false);
      this.drawBranch(ctx, this.posS, this.posVP, "#0D9488", 3.5, false);
      this.drawBranch(ctx, this.posVP, this.posV, "#0F766E", 3, false);
      this.drawBranch(ctx, this.posVP, this.posObjNP, "#2563EB", 3.5, false);
      if (lvl.objectHasRC) {
        this.drawBranch(ctx, this.posObjNP, this.posObjRC, "#DB2777", 2.8, false);
      }
      const previewTarget = this.dragging ? this.hoverTarget : this.attachedTo;
      if (previewTarget) {
        const from = previewTarget === "VP" ? this.posVP : lvl.objectHasRC ? this.posObjRC : this.posObjNP;
        const color = previewTarget === "VP" ? "#0D9488" : "#2563EB";
        this.drawBranch(ctx, from, this.modPos, color, 4, this.dragging);
        if (!this.dragging && this.attachedTo) {
          const t = this.time * 0.85 % 1;
          const dot = this.evalBezier(from, this.modPos, t);
          ctx.save();
          ctx.fillStyle = "#F59E0B";
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      const showHints = this.dragging || this.selected || this.attachedTo === null || this.highlightSocket !== null;
      if (showHints) {
        this.drawSocketHalo(
          ctx,
          this.posVP,
          "#0D9488",
          "Attach to VP (Action)",
          this.hoverTarget === "VP" || this.highlightSocket === "VP",
          this.attachedTo === "VP",
          compact
        );
        this.drawSocketHalo(
          ctx,
          this.posObjNP,
          "#2563EB",
          lvl.objectHasRC ? "Attach to NP / RC" : "Attach to NP (Thing)",
          this.hoverTarget === "NP" || this.highlightSocket === "NP",
          this.attachedTo === "NP",
          compact
        );
      }
      this.drawNodePill(ctx, this.posS, "S", "Sentence", "#4338CA", "#EEF2FF", false, compact);
      this.drawNodePill(ctx, this.posSubjNP, "NP", lvl.subjectNP, "#3B82F6", "#EFF6FF", false, compact);
      this.drawNodePill(
        ctx,
        this.posVP,
        "VP",
        "Verb Phrase",
        "#0D9488",
        "#F0FDFA",
        this.attachedTo === "VP" || this.hoverTarget === "VP",
        compact
      );
      this.drawNodePill(ctx, this.posV, "V", lvl.verb, "#0F766E", "#CCFBF1", false, compact);
      this.drawNodePill(
        ctx,
        this.posObjNP,
        "NP",
        lvl.objectNP,
        "#2563EB",
        "#DBEAFE",
        this.attachedTo === "NP" || this.hoverTarget === "NP",
        compact
      );
      if (lvl.objectHasRC && lvl.objectRC) {
        this.drawNodePill(
          ctx,
          this.posObjRC,
          "RC",
          lvl.objectRC,
          "#DB2777",
          "#FCE7F3",
          this.attachedTo === "NP",
          compact
        );
      }
      if (!this.attachedTo && !this.dragging) {
        ctx.save();
        ctx.font = `700 ${compact ? 11 : 12}px "Varela Round", sans-serif`;
        ctx.fillStyle = "#92400E";
        ctx.textAlign = "center";
        ctx.fillText(
          "Drag this branch onto VP or NP \u2014 or tap a glowing node!",
          this.modHomePos.x,
          this.modHomePos.y - this.modSize.y * 0.5 - 10
        );
        ctx.restore();
      }
      this.drawModifierCard(ctx, lvl, compact);
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      }
      ctx.restore();
    }
    evalBezier(a, b, t) {
      const midY = (a.y + b.y) * 0.5;
      const c1 = { x: a.x, y: midY };
      const c2 = { x: b.x, y: midY };
      const mt = 1 - t;
      return {
        x: mt * mt * mt * a.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * b.x,
        y: mt * mt * mt * a.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * b.y
      };
    }
    drawBranch(ctx, from, to, color, lineWidth, dashed) {
      const midY = (from.y + to.y) * 0.5;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      if (dashed) {
        ctx.setLineDash([8, 6]);
      }
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.bezierCurveTo(from.x, midY, to.x, midY, to.x, to.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(from.x, from.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawSocketHalo(ctx, pos, color, _label, active, attached, compact) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);
      const rx = (compact ? 58 : 70) + (active ? 6 : pulse * 4);
      const ry = (compact ? 29 : 34) + (active ? 4 : pulse * 3);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = active ? 0.95 : attached ? 0.45 : 0.45 + pulse * 0.35;
      ctx.lineWidth = active ? 3 : 2;
      ctx.setLineDash(active ? [] : [6, 5]);
      this.roundRectPath(ctx, pos.x - rx, pos.y - ry, rx * 2, ry * 2, 18);
      ctx.stroke();
      if (active) {
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.12;
        ctx.fill();
      }
      ctx.restore();
    }
    drawNodePill(ctx, pos, tag, text, strokeColor, fillColor, emphasized, compact) {
      ctx.save();
      const tagFont = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
      const bodyFont = `700 ${compact ? 12 : 14}px "Varela Round", sans-serif`;
      ctx.font = bodyFont;
      const textW = ctx.measureText(text).width;
      const padX = compact ? 14 : 18;
      const w = Math.max(compact ? 84 : 104, textW + padX * 2 + 28);
      const h = compact ? 38 : 44;
      const scale = emphasized && this.snapPulse > 0 ? 1 + this.snapPulse * 0.08 : 1;
      ctx.translate(pos.x, pos.y);
      ctx.scale(scale, scale);
      ctx.fillStyle = "rgba(15, 23, 42, 0.10)";
      this.roundRectPath(ctx, -w / 2, -h / 2 + 3, w, h, 14);
      ctx.fill();
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = emphasized ? 3 : 2;
      this.roundRectPath(ctx, -w / 2, -h / 2, w, h, 14);
      ctx.fill();
      ctx.stroke();
      const badgeW = tag.length > 2 ? 32 : 28;
      const badgeH = h - 10;
      ctx.fillStyle = strokeColor;
      this.roundRectPath(ctx, -w / 2 + 5, -badgeH / 2, badgeW, badgeH, 9);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = tagFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, -w / 2 + 5 + badgeW / 2, 1);
      ctx.fillStyle = "#0F172A";
      ctx.font = bodyFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, badgeW / 2 + 2, 1);
      ctx.restore();
    }
    drawModifierCard(ctx, lvl, compact) {
      const w = this.modSize.x;
      const h = this.modSize.y;
      const hoverLift = this.dragging ? -4 : Math.sin(this.time * 3.2) * (this.attachedTo ? 0 : 2.5);
      const scale = this.dragging ? 1.06 : 1 + this.snapPulse * 0.07;
      ctx.save();
      ctx.translate(this.modPos.x, this.modPos.y + hoverLift);
      ctx.scale(scale, scale);
      ctx.fillStyle = this.dragging ? "rgba(217, 119, 6, 0.28)" : "rgba(15, 23, 42, 0.16)";
      this.roundRectPath(ctx, -w / 2, -h / 2 + (this.dragging ? 8 : 4), w, h, 16);
      ctx.fill();
      const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      grad.addColorStop(0, "#FEF3C7");
      grad.addColorStop(1, "#FDE68A");
      ctx.fillStyle = grad;
      ctx.strokeStyle = this.selected || this.dragging ? "#B45309" : "#D97706";
      ctx.lineWidth = this.selected || this.dragging ? 3.5 : 2.5;
      this.roundRectPath(ctx, -w / 2, -h / 2, w, h, 16);
      ctx.fill();
      ctx.stroke();
      const tag = lvl.modifierTag;
      ctx.fillStyle = "#D97706";
      this.roundRectPath(ctx, -w / 2 + 8, -h / 2 + 9, 32, h - 18, 9);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, -w / 2 + 24, 1);
      ctx.fillStyle = "#78350F";
      ctx.font = `700 ${compact ? 13 : 15}px "Varela Round", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`"${lvl.modifierText}"`, 14, 1);
      ctx.fillStyle = "rgba(180, 83, 9, 0.45)";
      for (let row = -1; row <= 1; row++) {
        ctx.beginPath();
        ctx.arc(w / 2 - 12, row * 7, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    roundRectPath(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  };

  // src/main.ts
  var TUTORIAL_STEPS = [
    {
      badge: "TUTORIAL 1/4",
      text: 'Welcome, Syntactician! One sentence can hide TWO meanings. Look at the highlighted phrase "with the telescope"\u2014where it hooks onto the tree changes the story!',
      highlight: null,
      showNextBtn: true
    },
    {
      badge: "TUTORIAL 2/4",
      text: "Try it! Drag the amber branch onto the teal VP (Verb Phrase) node\u2014or tap VP\u2014to show that YOU used the telescope to see!",
      highlight: "VP",
      requiresTarget: "VP",
      showNextBtn: false
    },
    {
      badge: "TUTORIAL 3/4",
      text: "Whoa, the cartoon flipped! Hooking to VP changed HOW the action happened. Now drag or tap the blue NP (Noun Phrase) node to give the telescope to the astronomer!",
      highlight: "NP",
      requiresTarget: "NP",
      showNextBtn: false
    },
    {
      badge: "TUTORIAL 4/4",
      text: "Brilliant! You unlocked both meanings and earned your first sticker. Every puzzle works just like this\u2014have fun untangling!",
      highlight: null,
      showNextBtn: true
    }
  ];
  var AmbiguityTreeGame = class {
    audio = new GameAudio();
    treeCanvas;
    progress = structuredClone(DEFAULT_PROGRESS);
    // Runtime state
    screen = "title";
    paused = false;
    levelIndex = 0;
    score = 0;
    attachedTo = null;
    discoveredTargets = [];
    timerRemaining = 45;
    inGracePeriod = false;
    earnedBonusThisLevel = false;
    // Modals & tutorial
    tutorialStep = -1;
    // -1 = inactive, 0..3 = active step
    conceptQueue = [];
    activeConceptId = null;
    levelCompleteModal = false;
    stickerBookOpen = false;
    glossaryOpen = false;
    // Title preview animation timer
    titlePreviewClock = 0;
    titlePreviewTarget = "VP";
    // Game loop
    rafId = 0;
    lastTimestamp = 0;
    lastGamepadButtons = [];
    flipTimeout = null;
    // DOM references
    elApp = document.getElementById("app");
    elHudBar = document.getElementById("hud-bar");
    elHudLevelNum = document.getElementById("hud-level-num");
    elHudLevelTitle = document.getElementById("hud-level-title");
    elHudScore = document.getElementById("hud-score");
    elTimerBox = document.getElementById("timer-box");
    elTimerLabel = document.getElementById("timer-label");
    elTimerValue = document.getElementById("timer-value");
    elTimerFill = document.getElementById("timer-fill");
    elHintCount = document.getElementById("hud-hint-count");
    elStickerCount = document.getElementById("hud-sticker-count");
    elMuteBtn = document.getElementById("btn-mute");
    elSentenceText = document.getElementById("sentence-text");
    elGoalStepPill = document.getElementById("goal-step-pill");
    elDotVP = document.getElementById("dot-vp");
    elDotNP = document.getElementById("dot-np");
    elGoalTitle = document.getElementById("goal-title");
    elGoalQuestion = document.getElementById("goal-question");
    elCartoonCard = document.getElementById("cartoon-card");
    elCartoonImg = document.getElementById("cartoon-img");
    elCartoonVeil = document.getElementById("cartoon-unattached-veil");
    elCartoonTagBadge = document.getElementById("cartoon-tag-badge");
    elCartoonCaption = document.getElementById("cartoon-caption");
    elHintBanner = document.getElementById("hint-banner");
    elHintText = document.getElementById("hint-text");
    elBtnAttachVP = document.getElementById("btn-attach-vp");
    elBtnAttachNP = document.getElementById("btn-attach-np");
    elTitleOverlay = document.getElementById("title-overlay");
    elControlsNote = document.getElementById("title-controls-note");
    elTutorialCard = document.getElementById("tutorial-card");
    elTutorialBadge = document.getElementById("tutorial-step-badge");
    elTutorialText = document.getElementById("tutorial-text");
    elBtnTutorialNext = document.getElementById("btn-tutorial-next");
    elConceptModal = document.getElementById("concept-modal");
    elConceptTag = document.getElementById("concept-tag");
    elConceptTitle = document.getElementById("concept-title");
    elConceptDef = document.getElementById("concept-def");
    elConceptExample = document.getElementById("concept-example");
    elConceptTip = document.getElementById("concept-tip");
    elCompleteModal = document.getElementById("complete-modal");
    elCompleteRibbon = document.getElementById("complete-ribbon");
    elCompleteTitle = document.getElementById("complete-title");
    elCompleteStickerImg = document.getElementById("complete-sticker-img");
    elCompleteStickerName = document.getElementById("complete-sticker-name");
    elCompleteStickerSub = document.getElementById("complete-sticker-sub");
    elCompleteBonusBadge = document.getElementById("complete-bonus-badge");
    elCompleteContext = document.getElementById("complete-context");
    elRewriteVP = document.getElementById("rewrite-vp");
    elRewriteNP = document.getElementById("rewrite-np");
    elBtnNextLevel = document.getElementById("btn-next-level");
    elStickerModal = document.getElementById("sticker-modal");
    elStickerGrid = document.getElementById("sticker-grid");
    elGlossaryModal = document.getElementById("glossary-modal");
    elGlossaryList = document.getElementById("glossary-list");
    elVictoryOverlay = document.getElementById("victory-overlay");
    elVictoryStickerStrip = document.getElementById("victory-sticker-strip");
    elVictoryScore = document.getElementById("victory-score");
    elVictoryStickers = document.getElementById("victory-stickers");
    constructor() {
      const canvas = document.getElementById("tree-canvas");
      this.treeCanvas = new SyntaxTreeCanvas(canvas, {
        onAttach: (target) => this.handleAttach(target),
        onPickup: () => {
          this.audio.unlockAndStartBgm();
          this.audio.playPickup();
        }
      });
      this.adaptControlsCopy();
      this.bindUI();
      this.registerWindowHandle();
    }
    async init() {
      try {
        await document.fonts.ready;
      } catch {
      }
      this.progress = await hydrateProgress(PUZZLE_LEVELS.length - 1);
      this.score = this.progress.bestScore;
      bindAutoSave(() => this.progress);
      this.treeCanvas.resize();
      window.addEventListener("resize", () => this.treeCanvas.resize());
      this.setupTitlePreview();
      this.updateMuteIcon();
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    adaptControlsCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.elControlsNote.textContent = "Drag the amber branch or tap VP / NP nodes!";
      }
    }
    getCurrentLevel() {
      return PUZZLE_LEVELS[this.levelIndex] ?? PUZZLE_LEVELS[0];
    }
    getCurrentGoalTarget() {
      const lvl = this.getCurrentLevel();
      for (const target of lvl.goalOrder) {
        if (!this.discoveredTargets.includes(target)) {
          return target;
        }
      }
      return null;
    }
    syncOverlayClasses() {
      const isTitle = this.screen === "title";
      const hasModal = this.screen === "gameover" || this.levelCompleteModal || this.activeConceptId !== null || this.stickerBookOpen || this.glossaryOpen;
      this.elApp.classList.toggle("is-title", isTitle);
      this.elApp.classList.toggle("has-modal", hasModal);
    }
    setupTitlePreview() {
      this.screen = "title";
      this.elTitleOverlay.classList.remove("hidden");
      this.elHudBar.classList.add("hidden");
      this.elVictoryOverlay.classList.add("hidden");
      this.treeCanvas.setInteractive(false);
      this.syncOverlayClasses();
      const lvl = PUZZLE_LEVELS[0];
      this.titlePreviewTarget = "VP";
      this.treeCanvas.setLevel(lvl, "VP", "VP");
      this.renderSentence(lvl);
      this.renderCartoon(lvl, "VP", false);
      this.renderGoalCard(lvl);
    }
    startPlay() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.elTitleOverlay.classList.add("hidden");
      this.elVictoryOverlay.classList.add("hidden");
      this.elHudBar.classList.remove("hidden");
      this.screen = "playing";
      this.treeCanvas.setInteractive(true);
      this.syncOverlayClasses();
      const startIdx = this.progress.completedLevels.length >= PUZZLE_LEVELS.length ? 0 : Math.min(this.progress.unlockedLevelIndex, PUZZLE_LEVELS.length - 1);
      this.loadLevel(startIdx);
      requestAnimationFrame(() => this.treeCanvas.resize());
    }
    loadLevel(index) {
      this.levelIndex = Math.max(0, Math.min(PUZZLE_LEVELS.length - 1, index));
      const lvl = this.getCurrentLevel();
      this.attachedTo = null;
      this.discoveredTargets = [];
      this.timerRemaining = lvl.timerSeconds;
      this.inGracePeriod = false;
      this.earnedBonusThisLevel = false;
      this.levelCompleteModal = false;
      this.elCompleteModal.classList.add("hidden");
      this.elHintBanner.classList.add("hidden");
      this.treeCanvas.setLevel(lvl, null, this.getCurrentGoalTarget());
      this.treeCanvas.setHighlightSocket(null);
      this.renderSentence(lvl);
      this.renderCartoon(lvl, null, false);
      this.renderGoalCard(lvl);
      this.renderHud();
      this.updateQuickButtons();
      this.conceptQueue = lvl.introConceptIds.filter((id) => !this.progress.seenConcepts.includes(id));
      if (this.levelIndex === 0 && !this.progress.tutorialCompleted) {
        this.tutorialStep = 0;
        this.renderTutorial();
      } else {
        this.tutorialStep = -1;
        this.elTutorialCard.classList.add("hidden");
        this.flushConceptQueue();
      }
    }
    renderSentence(lvl) {
      const idx = lvl.sentence.toLowerCase().indexOf(lvl.modifierText.toLowerCase());
      if (idx >= 0) {
        const before = lvl.sentence.slice(0, idx);
        const match = lvl.sentence.slice(idx, idx + lvl.modifierText.length);
        const after = lvl.sentence.slice(idx + lvl.modifierText.length);
        this.elSentenceText.innerHTML = `${this.escapeHtml(before)}<span class="hl-mod">${this.escapeHtml(match)}</span>${this.escapeHtml(after)}`;
      } else {
        this.elSentenceText.textContent = lvl.sentence;
      }
    }
    escapeHtml(str) {
      return str.replace(/[&<>"']/g, (ch) => {
        switch (ch) {
          case "&":
            return "&amp;";
          case "<":
            return "&lt;";
          case ">":
            return "&gt;";
          case '"':
            return "&quot;";
          default:
            return "&#39;";
        }
      });
    }
    renderGoalCard(lvl) {
      const goalTarget = this.getCurrentGoalTarget();
      const doneCount = this.discoveredTargets.length;
      this.elDotVP.className = `goal-dot${this.discoveredTargets.includes("VP") ? " done-vp" : ""}`;
      this.elDotNP.className = `goal-dot${this.discoveredTargets.includes("NP") ? " done-np" : ""}`;
      if (goalTarget) {
        const spec = lvl.meanings[goalTarget];
        this.elGoalStepPill.textContent = `GOAL ${doneCount + 1} OF 2`;
        this.elGoalTitle.textContent = spec.promptTitle;
        this.elGoalQuestion.textContent = spec.promptQuestion;
      } else {
        this.elGoalStepPill.textContent = "BOTH FOUND!";
        this.elGoalTitle.textContent = "Every meaning untangled!";
        this.elGoalQuestion.textContent = "Tap VP or NP anytime to watch the cartoon flip back and forth.";
      }
    }
    renderCartoon(lvl, target, animateFlip) {
      if (!target) {
        this.elCartoonImg.src = lvl.meanings[lvl.goalOrder[0]].sceneImage;
        this.elCartoonVeil.classList.remove("hidden");
        this.elCartoonTagBadge.textContent = "UNATTACHED";
        this.elCartoonTagBadge.className = "cartoon-tag-badge tag-none";
        this.elCartoonCaption.textContent = `Attach "${lvl.modifierText}" to VP or NP to flip the cartoon live!`;
        return;
      }
      const spec = lvl.meanings[target];
      this.elCartoonVeil.classList.add("hidden");
      this.elCartoonTagBadge.textContent = target === "VP" ? "VP MEANING (ACTION)" : "NP MEANING (THING)";
      this.elCartoonTagBadge.className = `cartoon-tag-badge ${target === "VP" ? "tag-vp" : "tag-np"}`;
      this.elCartoonCaption.textContent = spec.sceneCaption;
      if (animateFlip) {
        this.elCartoonCard.classList.add("flipping");
        if (this.flipTimeout !== null) {
          window.clearTimeout(this.flipTimeout);
        }
        this.flipTimeout = window.setTimeout(() => {
          this.elCartoonImg.src = spec.sceneImage;
          this.elCartoonCard.classList.remove("flipping");
          this.flipTimeout = null;
        }, 130);
      } else {
        this.elCartoonImg.src = spec.sceneImage;
        this.elCartoonCard.classList.remove("flipping");
      }
    }
    renderHud() {
      const lvl = this.getCurrentLevel();
      this.elHudLevelNum.textContent = `LVL ${lvl.id}/${PUZZLE_LEVELS.length}`;
      this.elHudLevelTitle.textContent = lvl.title;
      this.elHudScore.textContent = String(this.score);
      this.elHintCount.textContent = String(this.progress.bonusHints);
      this.elStickerCount.textContent = `${this.progress.earnedStickers.length}/${PUZZLE_LEVELS.length}`;
      this.renderTimer();
    }
    renderTimer() {
      const lvl = this.getCurrentLevel();
      if (this.inGracePeriod) {
        this.elTimerBox.classList.add("grace");
        this.elTimerLabel.textContent = "GRACE TIME";
        this.elTimerValue.textContent = "NO PENALTY";
        this.elTimerFill.style.width = "100%";
      } else {
        this.elTimerBox.classList.remove("grace");
        this.elTimerLabel.textContent = "BONUS HINT";
        const secs = Math.max(0, Math.ceil(this.timerRemaining));
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        this.elTimerValue.textContent = `${m}:${s < 10 ? "0" : ""}${s}`;
        const pct = Math.max(0, Math.min(100, this.timerRemaining / lvl.timerSeconds * 100));
        this.elTimerFill.style.width = `${pct}%`;
      }
    }
    updateQuickButtons() {
      this.elBtnAttachVP.classList.toggle("active", this.attachedTo === "VP");
      this.elBtnAttachNP.classList.toggle("active", this.attachedTo === "NP");
    }
    handleAttach(target) {
      if (this.screen !== "playing" || this.activeConceptId || this.stickerBookOpen || this.glossaryOpen) {
        return;
      }
      this.audio.unlockAndStartBgm();
      const lvl = this.getCurrentLevel();
      const wasSame = this.attachedTo === target;
      this.attachedTo = target;
      const currentGoal = this.getCurrentGoalTarget();
      const matchedGoal = currentGoal === target;
      const isNewDiscovery = !this.discoveredTargets.includes(target);
      this.audio.playAttach();
      if (!wasSame) {
        this.audio.playFlip();
      }
      this.treeCanvas.setAttachment(target, matchedGoal || isNewDiscovery);
      this.renderCartoon(lvl, target, !wasSame);
      this.updateQuickButtons();
      this.elHintBanner.classList.add("hidden");
      if (navigator.vibrate) {
        try {
          navigator.vibrate(matchedGoal ? 18 : 10);
        } catch {
        }
      }
      if (isNewDiscovery) {
        this.discoveredTargets.push(target);
        this.score += matchedGoal ? 150 : 100;
        if (this.score > this.progress.bestScore) {
          this.progress.bestScore = this.score;
        }
        this.audio.playCorrect();
        if (this.tutorialStep === -1) {
          if (target === "VP" && !this.progress.seenConcepts.includes("vp")) {
            this.conceptQueue.push("vp");
          } else if (target === "NP" && !this.progress.seenConcepts.includes("np")) {
            this.conceptQueue.push("np");
          }
        }
      }
      this.treeCanvas.setGoalTarget(this.getCurrentGoalTarget());
      this.renderGoalCard(lvl);
      this.renderHud();
      if (this.tutorialStep >= 0 && this.tutorialStep < TUTORIAL_STEPS.length) {
        const step = TUTORIAL_STEPS[this.tutorialStep];
        if (step.requiresTarget === target) {
          this.tutorialStep++;
          this.renderTutorial();
        } else if (this.tutorialStep === 0 && target === "VP") {
          this.tutorialStep = 2;
          this.renderTutorial();
        }
      }
      if (this.discoveredTargets.length >= 2 && !this.levelCompleteModal) {
        if (this.tutorialStep === 3) {
          this.progress.tutorialCompleted = true;
        }
        this.completeCurrentLevel();
      } else if (this.tutorialStep === -1) {
        this.flushConceptQueue();
      }
    }
    completeCurrentLevel() {
      const lvl = this.getCurrentLevel();
      this.levelCompleteModal = true;
      this.earnedBonusThisLevel = !this.inGracePeriod;
      if (this.earnedBonusThisLevel) {
        this.progress.bonusHints += 1;
        this.score += 100;
      }
      if (!this.progress.completedLevels.includes(lvl.id)) {
        this.progress.completedLevels.push(lvl.id);
      }
      if (!this.progress.earnedStickers.includes(lvl.sticker.id)) {
        this.progress.earnedStickers.push(lvl.sticker.id);
      }
      if (this.levelIndex + 1 > this.progress.unlockedLevelIndex && this.levelIndex + 1 < PUZZLE_LEVELS.length) {
        this.progress.unlockedLevelIndex = this.levelIndex + 1;
      }
      if (this.score > this.progress.bestScore) {
        this.progress.bestScore = this.score;
      }
      if (lvl.id === 1) {
        for (const cid of ["ambiguity", "vp", "np"]) {
          if (!this.progress.seenConcepts.includes(cid)) {
            this.progress.seenConcepts.push(cid);
          }
        }
        this.progress.tutorialCompleted = true;
        this.tutorialStep = -1;
        this.elTutorialCard.classList.add("hidden");
      }
      void persistProgress(this.progress);
      this.renderHud();
      this.treeCanvas.spawnCelebration();
      this.audio.playSticker();
      this.elCompleteRibbon.textContent = `LEVEL ${lvl.id} UNTANGLED!`;
      this.elCompleteTitle.textContent = `${lvl.title} \u2014 Complete!`;
      this.elCompleteStickerImg.src = lvl.sticker.image;
      this.elCompleteStickerName.textContent = lvl.sticker.name;
      this.elCompleteStickerSub.textContent = lvl.sticker.subtitle;
      this.elCompleteBonusBadge.textContent = this.earnedBonusThisLevel ? "\u26A1 Solved in time! +1 Bonus Hint & +100 pts" : "\u{1F49B} Completed in Grace Time \u2014 No Penalty!";
      this.elCompleteContext.textContent = lvl.realWorldContext;
      this.elRewriteVP.textContent = lvl.meanings.VP.clearRewrite;
      this.elRewriteNP.textContent = lvl.meanings.NP.clearRewrite;
      this.elBtnNextLevel.textContent = this.levelIndex < PUZZLE_LEVELS.length - 1 ? "Next Puzzle \u2192" : "Finish & Celebrate! \u{1F3C6}";
      this.elCompleteModal.classList.remove("hidden");
    }
    advanceFromCompleteModal() {
      this.audio.playClick();
      this.elCompleteModal.classList.add("hidden");
      this.levelCompleteModal = false;
      if (this.levelIndex < PUZZLE_LEVELS.length - 1) {
        this.loadLevel(this.levelIndex + 1);
      } else {
        this.showVictoryScreen();
      }
    }
    showVictoryScreen() {
      this.screen = "gameover";
      this.elVictoryScore.textContent = String(this.score);
      this.elVictoryStickers.textContent = `${this.progress.earnedStickers.length}/${PUZZLE_LEVELS.length}`;
      this.elVictoryStickerStrip.innerHTML = "";
      for (const lvl of PUZZLE_LEVELS) {
        const img = document.createElement("img");
        img.src = lvl.sticker.image;
        img.alt = lvl.sticker.name;
        img.title = lvl.sticker.name;
        this.elVictoryStickerStrip.appendChild(img);
      }
      this.elVictoryOverlay.classList.remove("hidden");
    }
    renderTutorial() {
      if (this.tutorialStep < 0 || this.tutorialStep >= TUTORIAL_STEPS.length) {
        this.elTutorialCard.classList.add("hidden");
        this.treeCanvas.setHighlightSocket(null);
        requestAnimationFrame(() => this.treeCanvas.resize());
        return;
      }
      const step = TUTORIAL_STEPS[this.tutorialStep];
      this.elTutorialBadge.textContent = step.badge;
      this.elTutorialText.textContent = step.text;
      this.elBtnTutorialNext.classList.toggle("hidden", !step.showNextBtn);
      this.elTutorialCard.classList.remove("hidden");
      this.treeCanvas.setHighlightSocket(step.highlight);
      this.audio.playPopup();
      requestAnimationFrame(() => this.treeCanvas.resize());
    }
    flushConceptQueue() {
      if (this.activeConceptId || this.levelCompleteModal || this.stickerBookOpen || this.glossaryOpen) {
        return;
      }
      const nextId = this.conceptQueue.shift();
      if (!nextId) return;
      const concept = CONCEPTS[nextId];
      if (!concept) return;
      this.activeConceptId = nextId;
      if (!this.progress.seenConcepts.includes(nextId)) {
        this.progress.seenConcepts.push(nextId);
        void persistProgress(this.progress);
      }
      this.elConceptTag.textContent = concept.tag;
      this.elConceptTag.style.background = concept.color;
      this.elConceptTitle.textContent = concept.term;
      this.elConceptDef.textContent = concept.shortDef;
      this.elConceptExample.textContent = concept.kidExample;
      this.elConceptTip.textContent = concept.realWorldTip;
      this.elConceptModal.classList.remove("hidden");
      this.audio.playPopup();
    }
    dismissConceptModal() {
      this.audio.playClick();
      this.activeConceptId = null;
      this.elConceptModal.classList.add("hidden");
      this.flushConceptQueue();
    }
    triggerHint() {
      this.audio.unlockAndStartBgm();
      const lvl = this.getCurrentLevel();
      const goal = this.getCurrentGoalTarget() ?? lvl.goalOrder[0];
      const spec = lvl.meanings[goal];
      if (this.progress.bonusHints > 0) {
        this.progress.bonusHints -= 1;
        void persistProgress(this.progress);
        this.renderHud();
        this.treeCanvas.setHighlightSocket(goal);
      }
      this.elHintText.textContent = spec.hintText;
      this.elHintBanner.classList.remove("hidden");
      this.audio.playHint();
    }
    openStickerBook() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.stickerBookOpen = true;
      this.elStickerGrid.innerHTML = "";
      for (let i = 0; i < PUZZLE_LEVELS.length; i++) {
        const lvl = PUZZLE_LEVELS[i];
        const earned = this.progress.earnedStickers.includes(lvl.sticker.id);
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = `sticker-tile${earned ? "" : " locked"}`;
        tile.innerHTML = `
        <img src="${lvl.sticker.image}" alt="${this.escapeHtml(lvl.sticker.name)}" />
        <div class="sticker-tile-title">${earned ? this.escapeHtml(lvl.sticker.name) : "??? Locked"}</div>
        <div class="sticker-tile-lvl">Level ${lvl.id}: ${this.escapeHtml(lvl.title)}</div>
      `;
        tile.addEventListener("click", () => {
          this.audio.playClick();
          this.closeStickerBook();
          this.elCompleteModal.classList.add("hidden");
          this.elVictoryOverlay.classList.add("hidden");
          this.screen = "playing";
          this.elHudBar.classList.remove("hidden");
          this.loadLevel(i);
        });
        this.elStickerGrid.appendChild(tile);
      }
      this.elStickerModal.classList.remove("hidden");
    }
    closeStickerBook() {
      this.stickerBookOpen = false;
      this.elStickerModal.classList.add("hidden");
    }
    openGlossary() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.glossaryOpen = true;
      this.elGlossaryList.innerHTML = "";
      for (const key of Object.keys(CONCEPTS)) {
        const c = CONCEPTS[key];
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-tag" style="background:${c.color}">${this.escapeHtml(c.tag)}</span>
          <strong>${this.escapeHtml(c.term)}</strong>
        </div>
        <p>${this.escapeHtml(c.shortDef)}</p>
        <p><strong>Example:</strong> ${this.escapeHtml(c.kidExample)}</p>
      `;
        this.elGlossaryList.appendChild(item);
      }
      this.elGlossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryOpen = false;
      this.elGlossaryModal.classList.add("hidden");
    }
    updateMuteIcon() {
      this.elMuteBtn.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    bindUI() {
      const startBtn = document.getElementById("btn-start");
      startBtn.addEventListener("click", () => this.startPlay());
      this.elTitleOverlay.addEventListener("click", (e) => {
        if (e.target === this.elTitleOverlay) {
          this.startPlay();
        }
      });
      this.elBtnAttachVP.addEventListener("click", () => this.handleAttach("VP"));
      this.elBtnAttachNP.addEventListener("click", () => this.handleAttach("NP"));
      document.getElementById("btn-hint").addEventListener("click", () => this.triggerHint());
      document.getElementById("btn-close-hint").addEventListener("click", () => {
        this.elHintBanner.classList.add("hidden");
      });
      document.getElementById("btn-stickers").addEventListener(
        "click",
        () => this.openStickerBook()
      );
      document.getElementById("btn-close-stickers").addEventListener("click", () => {
        this.audio.playClick();
        this.closeStickerBook();
      });
      document.getElementById("btn-glossary").addEventListener(
        "click",
        () => this.openGlossary()
      );
      document.getElementById("btn-close-glossary").addEventListener("click", () => {
        this.audio.playClick();
        this.closeGlossary();
      });
      this.elMuteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteIcon();
      });
      this.elBtnTutorialNext.addEventListener("click", () => {
        this.audio.playClick();
        if (this.tutorialStep === 0) {
          this.tutorialStep = 1;
          this.renderTutorial();
        } else {
          this.tutorialStep = -1;
          this.progress.tutorialCompleted = true;
          void persistProgress(this.progress);
          this.elTutorialCard.classList.add("hidden");
          this.treeCanvas.setHighlightSocket(null);
        }
      });
      document.getElementById("btn-tutorial-skip").addEventListener("click", () => {
        this.audio.playClick();
        this.tutorialStep = -1;
        this.progress.tutorialCompleted = true;
        void persistProgress(this.progress);
        this.elTutorialCard.classList.add("hidden");
        this.treeCanvas.setHighlightSocket(null);
        this.flushConceptQueue();
      });
      document.getElementById("btn-concept-ok").addEventListener(
        "click",
        () => this.dismissConceptModal()
      );
      this.elBtnNextLevel.addEventListener("click", () => this.advanceFromCompleteModal());
      document.getElementById("btn-complete-stickers").addEventListener(
        "click",
        () => this.openStickerBook()
      );
      document.getElementById("btn-victory-book").addEventListener(
        "click",
        () => this.openStickerBook()
      );
      document.getElementById("btn-play-again").addEventListener("click", () => {
        this.audio.playClick();
        this.elVictoryOverlay.classList.add("hidden");
        this.screen = "playing";
        this.loadLevel(0);
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startPlay();
          return;
        }
        if (this.activeConceptId && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          this.dismissConceptModal();
          return;
        }
        if (this.levelCompleteModal && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.advanceFromCompleteModal();
          return;
        }
        if (this.stickerBookOpen && e.key === "Escape") {
          this.closeStickerBook();
          return;
        }
        if (this.glossaryOpen && e.key === "Escape") {
          this.closeGlossary();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "1" || e.key === "ArrowLeft") {
          this.handleAttach("VP");
        } else if (e.key === "2" || e.key === "ArrowRight") {
          this.handleAttach("NP");
        } else if (e.key.toLowerCase() === "h") {
          this.triggerHint();
        } else if (e.key.toLowerCase() === "m") {
          this.audio.toggleMute();
          this.updateMuteIcon();
        }
      });
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => pressed[idx] && !this.lastGamepadButtons[idx];
      if (this.screen === "title" && (justPressed(0) || justPressed(9))) {
        this.startPlay();
      } else if (this.activeConceptId && justPressed(0)) {
        this.dismissConceptModal();
      } else if (this.levelCompleteModal && justPressed(0)) {
        this.advanceFromCompleteModal();
      } else if (this.screen === "playing") {
        if (justPressed(4) || justPressed(14) || justPressed(2)) {
          this.handleAttach("VP");
        } else if (justPressed(5) || justPressed(15) || justPressed(1)) {
          this.handleAttach("NP");
        } else if (justPressed(3)) {
          this.triggerHint();
        }
      }
      this.lastGamepadButtons = pressed;
    }
    stepSimulation(dt) {
      this.syncOverlayClasses();
      if (this.paused) return;
      this.treeCanvas.update(dt);
      if (this.screen === "title") {
        this.titlePreviewClock += dt;
        if (this.titlePreviewClock >= 3.2) {
          this.titlePreviewClock = 0;
          this.titlePreviewTarget = this.titlePreviewTarget === "VP" ? "NP" : "VP";
          const lvl = PUZZLE_LEVELS[0];
          this.treeCanvas.setAttachment(this.titlePreviewTarget, false);
          this.renderCartoon(lvl, this.titlePreviewTarget, true);
        }
        return;
      }
      if (this.screen === "playing" && !this.levelCompleteModal && !this.activeConceptId && !this.stickerBookOpen && !this.glossaryOpen && this.tutorialStep === -1) {
        if (!this.inGracePeriod) {
          this.timerRemaining = Math.max(0, this.timerRemaining - dt);
          if (this.timerRemaining <= 0) {
            this.inGracePeriod = true;
          }
          this.renderTimer();
        }
      }
    }
    loop(ts) {
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTimestamp) / 1e3));
      this.lastTimestamp = ts;
      this.pollGamepad();
      this.stepSimulation(dt);
      this.treeCanvas.render();
      this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
    }
    getStateSnapshot() {
      const lvl = this.getCurrentLevel();
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        // No harsh lives loss — K-12 forgiving grace period
        player: {
          levelIndex: this.levelIndex,
          levelId: lvl.id,
          attachedTo: this.attachedTo,
          discoveredTargets: [...this.discoveredTargets],
          currentGoalTarget: this.getCurrentGoalTarget(),
          timerRemaining: Math.round(this.timerRemaining * 10) / 10,
          inGracePeriod: this.inGracePeriod,
          bonusHints: this.progress.bonusHints,
          stickersEarned: this.progress.earnedStickers.length
        },
        tutorialStep: this.tutorialStep,
        activeConceptId: this.activeConceptId,
        levelCompleteModal: this.levelCompleteModal,
        stickerBookOpen: this.stickerBookOpen,
        glossaryOpen: this.glossaryOpen
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.treeCanvas.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        attachBranch(target) {
          self.handleAttach(target);
        },
        selectLevel(index) {
          self.loadLevel(index);
        },
        startPlay() {
          self.startPlay();
        }
      };
    }
    destroy() {
      cancelAnimationFrame(this.rafId);
    }
  };
  var game = new AmbiguityTreeGame();
  void game.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9wdXp6bGVzLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy90cmVlUmVuZGVyZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYW1iaWd1aXR5X3RyZWVfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3B1enpsZS5tcDMnLFxuICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgICAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgICAgICAgYXR0YWNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9hdHRhY2gud2F2JyxcbiAgICAgICAgZmxpcDogJ2Fzc2V0cy9hdWRpby9zZnhfZmxpcC53YXYnLFxuICAgICAgICBjb3JyZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3JyZWN0LndhdicsXG4gICAgICAgIHN0aWNrZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3N0aWNrZXIud2F2JyxcbiAgICAgICAgaGludDogJ2Fzc2V0cy9hdWRpby9zZnhfaGludC53YXYnLFxuICAgICAgICBwb3B1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcG9wdXAud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzL29mZmxpbmUgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcGxheVBpY2t1cCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpY2t1cCcsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5QXR0YWNoKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYXR0YWNoJywgeyB2b2x1bWU6IDAuNzIsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlGbGlwKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmxpcCcsIHsgdm9sdW1lOiAwLjYsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlDb3JyZWN0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY29ycmVjdCcsIHsgdm9sdW1lOiAwLjc4IH0pO1xuICB9XG5cbiAgcGxheVN0aWNrZXIoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdGlja2VyJywgeyB2b2x1bWU6IDAuODIgfSk7XG4gIH1cblxuICBwbGF5SGludCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2hpbnQnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxuXG4gIHBsYXlQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvcHVwJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdERlZmluaXRpb24sIFB1enpsZUxldmVsIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHREZWZpbml0aW9uPiA9IHtcbiAgYW1iaWd1aXR5OiB7XG4gICAgaWQ6ICdhbWJpZ3VpdHknLFxuICAgIHRlcm06ICdTdHJ1Y3R1cmFsIEFtYmlndWl0eScsXG4gICAgdGFnOiAnQklHIElERUEnLFxuICAgIGNvbG9yOiAnIzdDM0FFRCcsXG4gICAgc2hvcnREZWY6XG4gICAgICAnV2hlbiB0aGUgZXhhY3Qgc2FtZSBzZW50ZW5jZSBjYW4gbWVhbiB0d28gdG90YWxseSBkaWZmZXJlbnQgdGhpbmdzIGRlcGVuZGluZyBvbiBob3cgaXRzIHdvcmRzIGFyZSBncm91cGVkIHRvZ2V0aGVyIScsXG4gICAga2lkRXhhbXBsZTpcbiAgICAgICdcIkkgc2F3IHRoZSBhc3Ryb25vbWVyIHdpdGggdGhlIHRlbGVzY29wZVwiIFx1MjAxNCBEb2VzIFwid2l0aCB0aGUgdGVsZXNjb3BlXCIgYmVsb25nIHRvIFNBVyAobXkgdG9vbCkgb3IgQVNUUk9OT01FUiAodGhlaXIgZ2Vhcik/JyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnV3JpdGVycywgam91cm5hbGlzdHMsIGFuZCB2b2ljZSBhc3Npc3RhbnRzIHdhdGNoIG91dCBmb3Igc3RydWN0dXJhbCBhbWJpZ3VpdHkgc28gcmVhZGVycyBhbmQgcm9ib3RzIG5ldmVyIG1pc3VuZGVyc3RhbmQgdGhlbS4nLFxuICB9LFxuICB2cDoge1xuICAgIGlkOiAndnAnLFxuICAgIHRlcm06ICdWZXJiIFBocmFzZSAoVlApJyxcbiAgICB0YWc6ICdWUCcsXG4gICAgY29sb3I6ICcjMEQ5NDg4JyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdUaGUgQUNUSU9OIHBhcnQgb2YgYSBzZW50ZW5jZSEgQXR0YWNoaW5nIGEgYnJhbmNoIHRvIHRoZSBWZXJiIFBocmFzZSB0ZWxscyB1cyBIT1csIFdIRVJFLCBvciBXSVRIIFdIQVQgdGhlIGFjdGlvbiBoYXBwZW5lZC4nLFxuICAgIGtpZEV4YW1wbGU6XG4gICAgICAnSW4gXCJzYXcgdGhlIGFzdHJvbm9tZXIgW3dpdGggdGhlIHRlbGVzY29wZV1cIiwgaG9va2luZyB0byBWUCBtZWFucyB0aGUgdGVsZXNjb3BlIGhlbHBlZCB5b3UgRE8gdGhlIHNlZWluZy4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdXaGVuIGdpdmluZyBpbnN0cnVjdGlvbnMgb3IgcmVjaXBlcywgbWFrZSBzdXJlIGFjdGlvbiBtb2RpZmllcnMgY2xlYXJseSBkZXNjcmliZSB0aGUgdmVyYiEnLFxuICB9LFxuICBucDoge1xuICAgIGlkOiAnbnAnLFxuICAgIHRlcm06ICdOb3VuIFBocmFzZSAoTlApJyxcbiAgICB0YWc6ICdOUCcsXG4gICAgY29sb3I6ICcjMjU2M0VCJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdBIFBFUlNPTiwgUExBQ0UsIG9yIFRISU5HIHBsdXMgaXRzIGRlc2NyaWJpbmcgd29yZHMhIEF0dGFjaGluZyBhIGJyYW5jaCB0byBhIE5vdW4gUGhyYXNlIHRlbGxzIHVzIFdISUNIIHBlcnNvbiBvciB0aGluZyB3ZSBtZWFuLicsXG4gICAga2lkRXhhbXBsZTpcbiAgICAgICdJbiBcInRoZSBhc3Ryb25vbWVyIFt3aXRoIHRoZSB0ZWxlc2NvcGVdXCIsIGhvb2tpbmcgdG8gTlAgZGVzY3JpYmVzIHdoaWNoIGFzdHJvbm9tZXJcdTIwMTR0aGUgb25lIGhvbGRpbmcgYSB0ZWxlc2NvcGUhJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnSW4gbXlzdGVyaWVzIGFuZCBuZXdzIHJlcG9ydHMsIGF0dGFjaGluZyBkZXRhaWxzIHRvIHRoZSByaWdodCBOb3VuIFBocmFzZSBtYWtlcyBzdXJlIGV2ZXJ5b25lIGtub3dzIHdobyBkaWQgd2hhdC4nLFxuICB9LFxuICBwcDoge1xuICAgIGlkOiAncHAnLFxuICAgIHRlcm06ICdQcmVwb3NpdGlvbmFsIFBocmFzZSAoUFApJyxcbiAgICB0YWc6ICdQUCcsXG4gICAgY29sb3I6ICcjRDk3NzA2JyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdBIG1pbmktcGhyYXNlIHN0YXJ0aW5nIHdpdGggYSBoZWxwZXIgd29yZCBsaWtlIFwid2l0aFwiLCBcImluXCIsIFwib25cIiwgb3IgXCJmcm9tXCIgdGhhdCBhZGRzIHRpbWUsIHBsYWNlLCBvciB0b29sIGRldGFpbHMuJyxcbiAgICBraWRFeGFtcGxlOlxuICAgICAgJ1wiaW4gdGhlIHJlZCBoYXRcIiwgXCJvbiB0aGUgcG9yY2hcIiwgYW5kIFwiZnJvbSB0aGUgYmFsY29ueVwiIGFyZSBhbGwgUHJlcG9zaXRpb25hbCBQaHJhc2VzIHRoYXQgY2FuIHNuYXAgb250byBWUCBvciBOUCEnLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdNb3ZpbmcgYSBQcmVwb3NpdGlvbmFsIFBocmFzZSB0byB0aGUgZnJvbnQgb2YgYSBzZW50ZW5jZSAoXCJPbiB0aGUgcG9yY2gsIHNoZSBmZWQgdGhlIGRvZ1wiKSBvZnRlbiByZW1vdmVzIGNvbmZ1c2lvbiBpbW1lZGlhdGVseS4nLFxuICB9LFxuICByYzoge1xuICAgIGlkOiAncmMnLFxuICAgIHRlcm06ICdSZWxhdGl2ZSBDbGF1c2UgKFJDKScsXG4gICAgdGFnOiAnUkMnLFxuICAgIGNvbG9yOiAnI0RCMjc3NycsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSBtaW5pLXNlbnRlbmNlIHN0YXJ0aW5nIHdpdGggXCJ3aG9cIiwgXCJ3aGljaFwiLCBvciBcInRoYXRcIiB0dWNrZWQgaW5zaWRlIGEgTm91biBQaHJhc2UgdG8gZ2l2ZSBleHRyYSBpbmZvIGFib3V0IGEgbm91bi4nLFxuICAgIGtpZEV4YW1wbGU6XG4gICAgICAnSW4gXCJ0aGUgc3R1ZGVudCBbd2hvIHdvbl1cIiwgdGhlIFJlbGF0aXZlIENsYXVzZSBcIndobyB3b25cIiBsaXZlcyBpbnNpZGUgdGhlIE5vdW4gUGhyYXNlXHUyMDE0YW5kIGFub3RoZXIgbW9kaWZpZXIgY2FuIGV2ZW4gYXR0YWNoIGluc2lkZSBpdCEnLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdSZWN1cnNpb24gbGV0cyBzZW50ZW5jZXMgbmVzdCBwaHJhc2VzIGluc2lkZSBwaHJhc2VzIGxpa2UgUnVzc2lhbiBkb2xsc1x1MjAxNHRoYXQgaXMgaG93IGh1bWFuIGxhbmd1YWdlIGNyZWF0ZXMgaW5maW5pdGUgbmV3IGlkZWFzIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUFVaWkxFX0xFVkVMUzogUHV6emxlTGV2ZWxbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIHRpdGxlOiAnVGhlIFN0YXJyeSBUZWxlc2NvcGUnLFxuICAgIHNlbnRlbmNlOiAnSSBzYXcgdGhlIGFzdHJvbm9tZXIgd2l0aCB0aGUgdGVsZXNjb3BlLicsXG4gICAgc3ViamVjdE5QOiAnSScsXG4gICAgdmVyYjogJ3NhdycsXG4gICAgb2JqZWN0TlA6ICd0aGUgYXN0cm9ub21lcicsXG4gICAgbW9kaWZpZXJUYWc6ICdQUCcsXG4gICAgbW9kaWZpZXJUZXh0OiAnd2l0aCB0aGUgdGVsZXNjb3BlJyxcbiAgICBnb2FsT3JkZXI6IFsnVlAnLCAnTlAnXSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsnYW1iaWd1aXR5J10sXG4gICAgdGltZXJTZWNvbmRzOiA0NSxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ1NjaWVuY2UgSm91cm5hbGlzbSBUaXA6IENsYXJpZnkgd2hvIHVzZWQgdGhlIGluc3RydW1lbnQgc28gcmVhZGVycyBwaWN0dXJlIHRoZSBleGFjdCBvYnNlcnZhdGlvbiEnLFxuICAgIHN0aWNrZXI6IHtcbiAgICAgIGlkOiAnczFfdGVsZXNjb3BlJyxcbiAgICAgIG5hbWU6ICdTdGFycnkgVGVsZXNjb3BlJyxcbiAgICAgIHN1YnRpdGxlOiAnVW50YW5nbGVkIHlvdXIgZmlyc3QgUFAgYnJhbmNoIScsXG4gICAgICBpbWFnZTogJ2Fzc2V0cy9zdGlja2Vycy9zMV90ZWxlc2NvcGUucG5nJyxcbiAgICB9LFxuICAgIG1lYW5pbmdzOiB7XG4gICAgICBWUDoge1xuICAgICAgICB0YXJnZXQ6ICdWUCcsXG4gICAgICAgIHByb21wdFRpdGxlOiAnTWVhbmluZyAxOiBZT1UgaGF2ZSB0aGUgdGVsZXNjb3BlIScsXG4gICAgICAgIHByb21wdFF1ZXN0aW9uOiAnQnVpbGQgdGhlIHRyZWUgd2hlcmUgWU9VIHVzZWQgdGhlIHRlbGVzY29wZSB0byBzZWUgdGhlIGFzdHJvbm9tZXIuJyxcbiAgICAgICAgc2NlbmVJbWFnZTogJ2Fzc2V0cy9zY2VuZXMvbDFfdnAucG5nJyxcbiAgICAgICAgc2NlbmVDYXB0aW9uOiAnVlAgQnJhbmNoOiBJIHVzZWQgYSBicmFzcyB0ZWxlc2NvcGUgdG8gc3BvdCB0aGUgYXN0cm9ub21lciEnLFxuICAgICAgICBncmFtbWFyRXhwbGFuYXRpb246XG4gICAgICAgICAgJ0JlY2F1c2UgXCJ3aXRoIHRoZSB0ZWxlc2NvcGVcIiBjb25uZWN0cyB0byB0aGUgVmVyYiBQaHJhc2UgKHNhdyksIGl0IGRlc2NyaWJlcyBIT1cgeW91IGRpZCB0aGUgc2VlaW5nLicsXG4gICAgICAgIGNsZWFyUmV3cml0ZTogJ1wiVXNpbmcgbXkgdGVsZXNjb3BlLCBJIHNhdyB0aGUgYXN0cm9ub21lci5cIicsXG4gICAgICAgIGhpbnRUZXh0OiAnQXNrOiBIT1cgZGlkIEkgc2VlPyBBY3Rpb25zIGxpdmUgaW4gdGhlIHRlYWwgVmVyYiBQaHJhc2UgKFZQKSEnLFxuICAgICAgfSxcbiAgICAgIE5QOiB7XG4gICAgICAgIHRhcmdldDogJ05QJyxcbiAgICAgICAgcHJvbXB0VGl0bGU6ICdNZWFuaW5nIDI6IFRoZSBBU1RST05PTUVSIGhhcyBpdCEnLFxuICAgICAgICBwcm9tcHRRdWVzdGlvbjogJ05vdyBmbGlwIHRoZSB0cmVlIHNvIHRoZSBBU1RST05PTUVSIGlzIHRoZSBvbmUgaG9sZGluZyB0aGUgdGVsZXNjb3BlLicsXG4gICAgICAgIHNjZW5lSW1hZ2U6ICdhc3NldHMvc2NlbmVzL2wxX25wLnBuZycsXG4gICAgICAgIHNjZW5lQ2FwdGlvbjogJ05QIEJyYW5jaDogSSB3YXZlZCBhdCB0aGUgYXN0cm9ub21lciB3aG8gd2FzIGhvbGRpbmcgYSB0ZWxlc2NvcGUhJyxcbiAgICAgICAgZ3JhbW1hckV4cGxhbmF0aW9uOlxuICAgICAgICAgICdCZWNhdXNlIFwid2l0aCB0aGUgdGVsZXNjb3BlXCIgY29ubmVjdHMgdG8gdGhlIE5vdW4gUGhyYXNlICh0aGUgYXN0cm9ub21lciksIGl0IGRlc2NyaWJlcyBXSElDSCBhc3Ryb25vbWVyIHlvdSBzYXcuJyxcbiAgICAgICAgY2xlYXJSZXdyaXRlOiAnXCJJIHNhdyB0aGUgYXN0cm9ub21lciB3aG8gd2FzIGNhcnJ5aW5nIGEgdGVsZXNjb3BlLlwiJyxcbiAgICAgICAgaGludFRleHQ6ICdBc2s6IFdISUNIIGFzdHJvbm9tZXI/IFBlb3BsZSBhbmQgdGhpbmdzIGxpdmUgaW4gdGhlIGJsdWUgTm91biBQaHJhc2UgKE5QKSEnLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgdGl0bGU6ICdUaGUgUmVkIEhhdCBDaGFzZScsXG4gICAgc2VudGVuY2U6ICdUaGUgZGV0ZWN0aXZlIGNoYXNlZCB0aGUgc3VzcGVjdCBpbiB0aGUgcmVkIGhhdC4nLFxuICAgIHN1YmplY3ROUDogJ1RoZSBkZXRlY3RpdmUnLFxuICAgIHZlcmI6ICdjaGFzZWQnLFxuICAgIG9iamVjdE5QOiAndGhlIHN1c3BlY3QnLFxuICAgIG1vZGlmaWVyVGFnOiAnUFAnLFxuICAgIG1vZGlmaWVyVGV4dDogJ2luIHRoZSByZWQgaGF0JyxcbiAgICBnb2FsT3JkZXI6IFsnTlAnLCAnVlAnXSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsncHAnXSxcbiAgICB0aW1lclNlY29uZHM6IDQ1LFxuICAgIHJlYWxXb3JsZENvbnRleHQ6XG4gICAgICAnTXlzdGVyeSBSZXBvcnRpbmcgVGlwOiBXaXRuZXNzIHN0YXRlbWVudHMgbmVlZCBjcnlzdGFsLWNsZWFyIHN5bnRheCBzbyB0aGUgcmlnaHQgcGVyc29uIGdldHMgc3BvdHRlZCEnLFxuICAgIHN0aWNrZXI6IHtcbiAgICAgIGlkOiAnczJfcmVkaGF0JyxcbiAgICAgIG5hbWU6ICdTbGV1dGggRmVkb3JhJyxcbiAgICAgIHN1YnRpdGxlOiAnU29sdmVkIHRoZSBSZWQgSGF0IG15c3RlcnkhJyxcbiAgICAgIGltYWdlOiAnYXNzZXRzL3N0aWNrZXJzL3MyX3JlZGhhdC5wbmcnLFxuICAgIH0sXG4gICAgbWVhbmluZ3M6IHtcbiAgICAgIE5QOiB7XG4gICAgICAgIHRhcmdldDogJ05QJyxcbiAgICAgICAgcHJvbXB0VGl0bGU6ICdNZWFuaW5nIDE6IFRoZSBTVVNQRUNUIHdlYXJzIHRoZSByZWQgaGF0IScsXG4gICAgICAgIHByb21wdFF1ZXN0aW9uOiAnQXR0YWNoIHRoZSBicmFuY2ggc28gdGhlIFNVU1BFQ1QgaXMgdGhlIG9uZSB3ZWFyaW5nIHRoZSBiaWcgcmVkIGhhdC4nLFxuICAgICAgICBzY2VuZUltYWdlOiAnYXNzZXRzL3NjZW5lcy9sMl9ucC5wbmcnLFxuICAgICAgICBzY2VuZUNhcHRpb246ICdOUCBCcmFuY2g6IFRoZSBkZXRlY3RpdmUgY2hhc2VkIHRoZSBzdXNwZWN0IHdobyB3YXMgd2VhcmluZyBhIHJlZCBoYXQhJyxcbiAgICAgICAgZ3JhbW1hckV4cGxhbmF0aW9uOlxuICAgICAgICAgICdBdHRhY2hpbmcgXCJpbiB0aGUgcmVkIGhhdFwiIHRvIHRoZSBOb3VuIFBocmFzZSAodGhlIHN1c3BlY3QpIHRlbGxzIHVzIHdoaWNoIHN1c3BlY3Qgd2FzIHJ1bm5pbmcgYXdheS4nLFxuICAgICAgICBjbGVhclJld3JpdGU6ICdcIlRoZSBkZXRlY3RpdmUgY2hhc2VkIHRoZSBzdXNwZWN0IHdobyB3b3JlIGEgcmVkIGhhdC5cIicsXG4gICAgICAgIGhpbnRUZXh0OiAnSWYgdGhlIGhhdCBkZXNjcmliZXMgdGhlIFNVU1BFQ1QgKGEgbm91biksIHNuYXAgaXQgdG8gdGhlIGJsdWUgTlAgbm9kZSEnLFxuICAgICAgfSxcbiAgICAgIFZQOiB7XG4gICAgICAgIHRhcmdldDogJ1ZQJyxcbiAgICAgICAgcHJvbXB0VGl0bGU6ICdNZWFuaW5nIDI6IFRoZSBERVRFQ1RJVkUgd2VhcnMgaXQhJyxcbiAgICAgICAgcHJvbXB0UXVlc3Rpb246ICdOb3cgZmxpcCBpdCBzbyB0aGUgREVURUNUSVZFIGlzIHdlYXJpbmcgdGhlIHJlZCBoYXQgZHVyaW5nIHRoZSBjaGFzZS4nLFxuICAgICAgICBzY2VuZUltYWdlOiAnYXNzZXRzL3NjZW5lcy9sMl92cC5wbmcnLFxuICAgICAgICBzY2VuZUNhcHRpb246ICdWUCBCcmFuY2g6IFdlYXJpbmcgYSBiaWcgcmVkIGhhdCwgdGhlIGRldGVjdGl2ZSBjaGFzZWQgdGhlIHN1c3BlY3QhJyxcbiAgICAgICAgZ3JhbW1hckV4cGxhbmF0aW9uOlxuICAgICAgICAgICdBdHRhY2hpbmcgXCJpbiB0aGUgcmVkIGhhdFwiIHRvIHRoZSBWZXJiIFBocmFzZSAoY2hhc2VkKSBkZXNjcmliZXMgaG93IHRoZSBkZXRlY3RpdmUgY2FycmllZCBvdXQgdGhlIGNoYXNlLicsXG4gICAgICAgIGNsZWFyUmV3cml0ZTogJ1wiV2VhcmluZyBhIHJlZCBoYXQsIHRoZSBkZXRlY3RpdmUgY2hhc2VkIHRoZSBzdXNwZWN0LlwiJyxcbiAgICAgICAgaGludFRleHQ6ICdUbyBkZXNjcmliZSBIT1cgdGhlIGRldGVjdGl2ZSBkaWQgdGhlIGNoYXNpbmcsIGNvbm5lY3QgdG8gdGhlIHRlYWwgVlAgbm9kZSEnLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgdGl0bGU6ICdUaGUgUG9yY2ggUHVwcHknLFxuICAgIHNlbnRlbmNlOiAnU2hlIGZlZCB0aGUgZG9nIG9uIHRoZSBwb3JjaC4nLFxuICAgIHN1YmplY3ROUDogJ1NoZScsXG4gICAgdmVyYjogJ2ZlZCcsXG4gICAgb2JqZWN0TlA6ICd0aGUgZG9nJyxcbiAgICBtb2RpZmllclRhZzogJ1BQJyxcbiAgICBtb2RpZmllclRleHQ6ICdvbiB0aGUgcG9yY2gnLFxuICAgIGdvYWxPcmRlcjogWydWUCcsICdOUCddLFxuICAgIGludHJvQ29uY2VwdElkczogW10sXG4gICAgdGltZXJTZWNvbmRzOiA0NSxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ1N0b3J5Ym9vayBFZGl0aW5nIFRpcDogTG9jYXRpb24gcGhyYXNlcyBjYW4gcGxhY2UgdGhlIHdob2xlIGFjdGlvbiBPUiBqdXN0IHBvaW50IG91dCBvbmUgY2hhcmFjdGVyIScsXG4gICAgc3RpY2tlcjoge1xuICAgICAgaWQ6ICdzM19wdXBweScsXG4gICAgICBuYW1lOiAnUG9yY2ggUHVwcHknLFxuICAgICAgc3VidGl0bGU6ICdNYXN0ZXJlZCBsb2NhdGlvbiBwaHJhc2VzIScsXG4gICAgICBpbWFnZTogJ2Fzc2V0cy9zdGlja2Vycy9zM19wdXBweS5wbmcnLFxuICAgIH0sXG4gICAgbWVhbmluZ3M6IHtcbiAgICAgIFZQOiB7XG4gICAgICAgIHRhcmdldDogJ1ZQJyxcbiAgICAgICAgcHJvbXB0VGl0bGU6ICdNZWFuaW5nIDE6IEJPVEggYXJlIG9uIHRoZSBwb3JjaCEnLFxuICAgICAgICBwcm9tcHRRdWVzdGlvbjogJ0J1aWxkIHRoZSB0cmVlIHdoZXJlIHRoZSB3aG9sZSBmZWVkaW5nIGFjdGlvbiBoYXBwZW5zIE9OIHRoZSBwb3JjaC4nLFxuICAgICAgICBzY2VuZUltYWdlOiAnYXNzZXRzL3NjZW5lcy9sM192cC5wbmcnLFxuICAgICAgICBzY2VuZUNhcHRpb246ICdWUCBCcmFuY2g6IEJvdGggb2YgdGhlbSBhcmUgb24gdGhlIHBvcmNoIHdoaWxlIHNoZSBmZWVkcyB0aGUgcHVwcHkhJyxcbiAgICAgICAgZ3JhbW1hckV4cGxhbmF0aW9uOlxuICAgICAgICAgICdDb25uZWN0aW5nIFwib24gdGhlIHBvcmNoXCIgdG8gdGhlIFZlcmIgUGhyYXNlIChmZWQpIHNldHMgdGhlIGxvY2F0aW9uIG9mIHRoZSBlbnRpcmUgZmVlZGluZyBhY3Rpb24uJyxcbiAgICAgICAgY2xlYXJSZXdyaXRlOiAnXCJPbiB0aGUgcG9yY2gsIHNoZSBmZWQgdGhlIGRvZy5cIicsXG4gICAgICAgIGhpbnRUZXh0OiAnV0hFUkUgZGlkIHRoZSBmZWVkaW5nIGFjdGlvbiBoYXBwZW4/IEF0dGFjaCB0byB0aGUgdGVhbCBWUCBub2RlIScsXG4gICAgICB9LFxuICAgICAgTlA6IHtcbiAgICAgICAgdGFyZ2V0OiAnTlAnLFxuICAgICAgICBwcm9tcHRUaXRsZTogJ01lYW5pbmcgMjogT25seSB0aGUgRE9HIGlzIG9uIHRoZSBwb3JjaCEnLFxuICAgICAgICBwcm9tcHRRdWVzdGlvbjogJ0ZsaXAgdGhlIHRyZWUgc28gc2hlIHRvc3NlcyBhIHRyZWF0IGZyb20gdGhlIHlhcmQgdG8gdGhlIGRvZyBPTiB0aGUgcG9yY2guJyxcbiAgICAgICAgc2NlbmVJbWFnZTogJ2Fzc2V0cy9zY2VuZXMvbDNfbnAucG5nJyxcbiAgICAgICAgc2NlbmVDYXB0aW9uOiAnTlAgQnJhbmNoOiBGcm9tIHRoZSBsYXduLCBzaGUgdG9zc2VkIGEgYmlzY3VpdCB0byB0aGUgZG9nIG9uIHRoZSBwb3JjaCEnLFxuICAgICAgICBncmFtbWFyRXhwbGFuYXRpb246XG4gICAgICAgICAgJ0Nvbm5lY3RpbmcgXCJvbiB0aGUgcG9yY2hcIiB0byB0aGUgTm91biBQaHJhc2UgKHRoZSBkb2cpIGlkZW50aWZpZXMgV0hJQ0ggZG9nIGdvdCBmZWRcdTIwMTR0aGUgb25lIG9uIHRoZSBwb3JjaC4nLFxuICAgICAgICBjbGVhclJld3JpdGU6ICdcIlNoZSBmZWQgdGhlIGRvZyB0aGF0IHdhcyBzaXR0aW5nIG9uIHRoZSBwb3JjaC5cIicsXG4gICAgICAgIGhpbnRUZXh0OiAnV0hJQ0ggZG9nIGRpZCBzaGUgZmVlZD8gQXR0YWNoIHRvIHRoZSBibHVlIE5QIG5vZGUgKFwidGhlIGRvZ1wiKSEnLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgdGl0bGU6ICdTcHJpbmtsZSBTdXJwcmlzZScsXG4gICAgc2VudGVuY2U6ICdUaGUgYmFrZXIgZGVjb3JhdGVkIHRoZSBjYWtlIHdpdGggc3ByaW5rbGVzLicsXG4gICAgc3ViamVjdE5QOiAnVGhlIGJha2VyJyxcbiAgICB2ZXJiOiAnZGVjb3JhdGVkJyxcbiAgICBvYmplY3ROUDogJ3RoZSBjYWtlJyxcbiAgICBtb2RpZmllclRhZzogJ1BQJyxcbiAgICBtb2RpZmllclRleHQ6ICd3aXRoIHNwcmlua2xlcycsXG4gICAgZ29hbE9yZGVyOiBbJ1ZQJywgJ05QJ10sXG4gICAgaW50cm9Db25jZXB0SWRzOiBbXSxcbiAgICB0aW1lclNlY29uZHM6IDQ1LFxuICAgIHJlYWxXb3JsZENvbnRleHQ6XG4gICAgICAnUmVjaXBlIFdyaXRpbmcgVGlwOiBDaGVmcyBhdm9pZCBhbWJpZ3VpdHkgc28gbm9ib2R5IHBvdXJzIHNwcmlua2xlcyB3aGVuIHRoZXkgbWVhbnQgdG8gZnJvc3QgYSBzcHJpbmtsZSBjYWtlIScsXG4gICAgc3RpY2tlcjoge1xuICAgICAgaWQ6ICdzNF9jYWtlJyxcbiAgICAgIG5hbWU6ICdTcHJpbmtsZSBDYWtlJyxcbiAgICAgIHN1YnRpdGxlOiAnVG9vbCB2cy4gVG9wcGluZyBwcm8hJyxcbiAgICAgIGltYWdlOiAnYXNzZXRzL3N0aWNrZXJzL3M0X2Nha2UucG5nJyxcbiAgICB9LFxuICAgIG1lYW5pbmdzOiB7XG4gICAgICBWUDoge1xuICAgICAgICB0YXJnZXQ6ICdWUCcsXG4gICAgICAgIHByb21wdFRpdGxlOiAnTWVhbmluZyAxOiBTcHJpbmtsZXMgYXJlIHRoZSBUT09MIScsXG4gICAgICAgIHByb21wdFF1ZXN0aW9uOiAnQnVpbGQgdGhlIHRyZWUgd2hlcmUgdGhlIGJha2VyIFVTRVMgc3ByaW5rbGVzIHRvIGRlY29yYXRlIGEgcGxhaW4gY2FrZS4nLFxuICAgICAgICBzY2VuZUltYWdlOiAnYXNzZXRzL3NjZW5lcy9sNF92cC5wbmcnLFxuICAgICAgICBzY2VuZUNhcHRpb246ICdWUCBCcmFuY2g6IFRoZSBiYWtlciBzaGFrZXMgYSBzaG93ZXIgb2YgcmFpbmJvdyBzcHJpbmtsZXMgb250byB0aGUgY2FrZSEnLFxuICAgICAgICBncmFtbWFyRXhwbGFuYXRpb246XG4gICAgICAgICAgJ0F0dGFjaGluZyBcIndpdGggc3ByaW5rbGVzXCIgdG8gdGhlIFZlcmIgUGhyYXNlIChkZWNvcmF0ZWQpIG1lYW5zIHNwcmlua2xlcyBhcmUgdGhlIGluZ3JlZGllbnQgdXNlZCBmb3IgZGVjb3JhdGluZy4nLFxuICAgICAgICBjbGVhclJld3JpdGU6ICdcIlVzaW5nIHNwcmlua2xlcywgdGhlIGJha2VyIGRlY29yYXRlZCB0aGUgY2FrZS5cIicsXG4gICAgICAgIGhpbnRUZXh0OiAnV0hBVCBkaWQgdGhlIGJha2VyIHVzZSB0byBkZWNvcmF0ZT8gQWN0aW9uIHRvb2xzIGhvb2sgdG8gdGhlIHRlYWwgVlAgbm9kZSEnLFxuICAgICAgfSxcbiAgICAgIE5QOiB7XG4gICAgICAgIHRhcmdldDogJ05QJyxcbiAgICAgICAgcHJvbXB0VGl0bGU6ICdNZWFuaW5nIDI6IFRoZSBDQUtFIGFscmVhZHkgaGFzIHNwcmlua2xlcyEnLFxuICAgICAgICBwcm9tcHRRdWVzdGlvbjogJ0ZsaXAgdGhlIHRyZWUgc28gdGhlIGJha2VyIGZyb3N0cyB0aGUgY2FrZSB0aGF0IEFMUkVBRFkgaGFzIHNwcmlua2xlcyBvbiBpdC4nLFxuICAgICAgICBzY2VuZUltYWdlOiAnYXNzZXRzL3NjZW5lcy9sNF9ucC5wbmcnLFxuICAgICAgICBzY2VuZUNhcHRpb246ICdOUCBCcmFuY2g6IFRoZSBiYWtlciBwaXBlcyBmcm9zdGluZyBvbnRvIHRoZSBzcHJpbmtsZS1jb3ZlcmVkIGNha2UhJyxcbiAgICAgICAgZ3JhbW1hckV4cGxhbmF0aW9uOlxuICAgICAgICAgICdBdHRhY2hpbmcgXCJ3aXRoIHNwcmlua2xlc1wiIHRvIHRoZSBOb3VuIFBocmFzZSAodGhlIGNha2UpIHRlbGxzIHVzIFdISUNIIGNha2UgZ290IGZyb3N0ZWQuJyxcbiAgICAgICAgY2xlYXJSZXdyaXRlOiAnXCJUaGUgYmFrZXIgZGVjb3JhdGVkIHRoZSBjYWtlIHRoYXQgaGFkIHNwcmlua2xlcyBvbiBpdC5cIicsXG4gICAgICAgIGhpbnRUZXh0OiAnV0hJQ0ggY2FrZSBpcyB0aGUgYmFrZXIgZnJvc3Rpbmc/IEhvb2sgaXQgdG8gdGhlIGJsdWUgTlAgbm9kZSAoXCJ0aGUgY2FrZVwiKSEnLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgdGl0bGU6ICdCYWxjb255IEJpcmR3YXRjaGluZycsXG4gICAgc2VudGVuY2U6ICdXZSB3YXRjaGVkIHRoZSBiaXJkcyBmcm9tIHRoZSBiYWxjb255LicsXG4gICAgc3ViamVjdE5QOiAnV2UnLFxuICAgIHZlcmI6ICd3YXRjaGVkJyxcbiAgICBvYmplY3ROUDogJ3RoZSBiaXJkcycsXG4gICAgbW9kaWZpZXJUYWc6ICdQUCcsXG4gICAgbW9kaWZpZXJUZXh0OiAnZnJvbSB0aGUgYmFsY29ueScsXG4gICAgZ29hbE9yZGVyOiBbJ05QJywgJ1ZQJ10sXG4gICAgaW50cm9Db25jZXB0SWRzOiBbXSxcbiAgICB0aW1lclNlY29uZHM6IDQ1LFxuICAgIHJlYWxXb3JsZENvbnRleHQ6XG4gICAgICAnRmllbGQgTm90ZXMgVGlwOiBOYXR1cmFsaXN0cyBzZXBhcmF0ZSB3aGVyZSB0aGUgb2JzZXJ2ZXIgc3Rvb2QgZnJvbSB3aGVyZSB0aGUgd2lsZGxpZmUgd2FzIHNwb3R0ZWQhJyxcbiAgICBzdGlja2VyOiB7XG4gICAgICBpZDogJ3M1X2JpcmRzJyxcbiAgICAgIG5hbWU6ICdCbHVlYmlyZCBTcG90dGVyJyxcbiAgICAgIHN1YnRpdGxlOiAnRWFnbGUtZXllZCBzeW50YWN0aWNpYW4hJyxcbiAgICAgIGltYWdlOiAnYXNzZXRzL3N0aWNrZXJzL3M1X2JpcmRzLnBuZycsXG4gICAgfSxcbiAgICBtZWFuaW5nczoge1xuICAgICAgTlA6IHtcbiAgICAgICAgdGFyZ2V0OiAnTlAnLFxuICAgICAgICBwcm9tcHRUaXRsZTogJ01lYW5pbmcgMTogQmlyZHMgRlJPTSB0aGUgYmFsY29ueSEnLFxuICAgICAgICBwcm9tcHRRdWVzdGlvbjogJ0J1aWxkIHRoZSB0cmVlIHdoZXJlIHRoZSBiaXJkcyBhcmUgcGVyY2hlZCBvbiB0aGUgYmFsY29ueSB3aGlsZSB3ZSBsb29rIHVwIScsXG4gICAgICAgIHNjZW5lSW1hZ2U6ICdhc3NldHMvc2NlbmVzL2w1X25wLnBuZycsXG4gICAgICAgIHNjZW5lQ2FwdGlvbjogJ05QIEJyYW5jaDogRG93biBvbiB0aGUgbGF3biwgd2Ugd2F0Y2hlZCB0aGUgYmlyZHMgcGVyY2hlZCBvbiB0aGUgYmFsY29ueSEnLFxuICAgICAgICBncmFtbWFyRXhwbGFuYXRpb246XG4gICAgICAgICAgJ0F0dGFjaGluZyBcImZyb20gdGhlIGJhbGNvbnlcIiB0byB0aGUgTm91biBQaHJhc2UgKHRoZSBiaXJkcykgaWRlbnRpZmllcyB3aGljaCBiaXJkc1x1MjAxNHRoZSBiYWxjb255IGJpcmRzIScsXG4gICAgICAgIGNsZWFyUmV3cml0ZTogJ1wiV2Ugd2F0Y2hlZCB0aGUgYmlyZHMgdGhhdCB3ZXJlIHBlcmNoZWQgb24gdGhlIGJhbGNvbnkuXCInLFxuICAgICAgICBoaW50VGV4dDogJ1dISUNIIGJpcmRzIGFyZSB3ZSB3YXRjaGluZz8gU25hcCB0aGUgYnJhbmNoIHRvIHRoZSBibHVlIE5QIG5vZGUhJyxcbiAgICAgIH0sXG4gICAgICBWUDoge1xuICAgICAgICB0YXJnZXQ6ICdWUCcsXG4gICAgICAgIHByb21wdFRpdGxlOiAnTWVhbmluZyAyOiBXRSBhcmUgb24gdGhlIGJhbGNvbnkhJyxcbiAgICAgICAgcHJvbXB0UXVlc3Rpb246ICdGbGlwIHRoZSB0cmVlIHNvIFdFIHN0YW5kIG9uIHRoZSBiYWxjb255IHdhdGNoaW5nIGJpcmRzIGluIHRoZSBza3kuJyxcbiAgICAgICAgc2NlbmVJbWFnZTogJ2Fzc2V0cy9zY2VuZXMvbDVfdnAucG5nJyxcbiAgICAgICAgc2NlbmVDYXB0aW9uOiAnVlAgQnJhbmNoOiBGcm9tIHVwIG9uIG91ciBjb3p5IGJhbGNvbnksIHdlIHdhdGNoZWQgYmlyZHMgc29hciBpbiB0aGUgc2t5IScsXG4gICAgICAgIGdyYW1tYXJFeHBsYW5hdGlvbjpcbiAgICAgICAgICAnQXR0YWNoaW5nIFwiZnJvbSB0aGUgYmFsY29ueVwiIHRvIHRoZSBWZXJiIFBocmFzZSAod2F0Y2hlZCkgZGVzY3JpYmVzIFdIRVJFIG91ciB3YXRjaGluZyB0b29rIHBsYWNlLicsXG4gICAgICAgIGNsZWFyUmV3cml0ZTogJ1wiRnJvbSB0aGUgYmFsY29ueSwgd2Ugd2F0Y2hlZCB0aGUgYmlyZHMuXCInLFxuICAgICAgICBoaW50VGV4dDogJ1dIRVJFIGRpZCBvdXIgd2F0Y2hpbmcgaGFwcGVuPyBDb25uZWN0IGl0IHRvIHRoZSB0ZWFsIFZQIG5vZGUhJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHRpdGxlOiAnVGhlIFdpbm5pbmcgU21pbGUnLFxuICAgIHNlbnRlbmNlOiAnVGhlIHRlYWNoZXIgcHJhaXNlZCB0aGUgc3R1ZGVudCB3aG8gd29uIHdpdGggYSBzbWlsZS4nLFxuICAgIHN1YmplY3ROUDogJ1RoZSB0ZWFjaGVyJyxcbiAgICB2ZXJiOiAncHJhaXNlZCcsXG4gICAgb2JqZWN0TlA6ICd0aGUgc3R1ZGVudCcsXG4gICAgb2JqZWN0SGFzUkM6IHRydWUsXG4gICAgb2JqZWN0UkM6ICd3aG8gd29uJyxcbiAgICBtb2RpZmllclRhZzogJ1JDJyxcbiAgICBtb2RpZmllclRleHQ6ICd3aXRoIGEgc21pbGUnLFxuICAgIGdvYWxPcmRlcjogWydWUCcsICdOUCddLFxuICAgIGludHJvQ29uY2VwdElkczogWydyYyddLFxuICAgIHRpbWVyU2Vjb25kczogNTAsXG4gICAgcmVhbFdvcmxkQ29udGV4dDpcbiAgICAgICdFZGl0b3ItaW4tQ2hpZWYgQm9zcyBMZXZlbDogTmVzdGVkIFJlbGF0aXZlIENsYXVzZXMgKFwid2hvIHdvblwiKSBjcmVhdGUgcmVjdXJzaXZlIHRyZWVzXHUyMDE0Z3JlYXQgZWRpdG9ycyB1bnRhbmdsZSB0aGVtIScsXG4gICAgc3RpY2tlcjoge1xuICAgICAgaWQ6ICdzNl9vd2wnLFxuICAgICAgbmFtZTogJ0dvbGRlbiBTeW50YXggT3dsJyxcbiAgICAgIHN1YnRpdGxlOiAnTWFzdGVyZWQgUmVsYXRpdmUgQ2xhdXNlcyAmIFJlY3Vyc2lvbiEnLFxuICAgICAgaW1hZ2U6ICdhc3NldHMvc3RpY2tlcnMvczZfb3dsLnBuZycsXG4gICAgfSxcbiAgICBtZWFuaW5nczoge1xuICAgICAgVlA6IHtcbiAgICAgICAgdGFyZ2V0OiAnVlAnLFxuICAgICAgICBwcm9tcHRUaXRsZTogJ01lYW5pbmcgMTogVGhlIFRFQUNIRVIgaXMgc21pbGluZyEnLFxuICAgICAgICBwcm9tcHRRdWVzdGlvbjogJ0F0dGFjaCBcIndpdGggYSBzbWlsZVwiIHNvIHRoZSBURUFDSEVSIHByYWlzZXMgd2l0aCBhIGJpZyBjaGVlcmZ1bCBncmluLicsXG4gICAgICAgIHNjZW5lSW1hZ2U6ICdhc3NldHMvc2NlbmVzL2w2X3ZwLnBuZycsXG4gICAgICAgIHNjZW5lQ2FwdGlvbjogJ1ZQIEJyYW5jaDogV2l0aCBhIGh1Z2Ugc21pbGUsIHRoZSB0ZWFjaGVyIHByYWlzZWQgdGhlIHdpbm5pbmcgc3R1ZGVudCEnLFxuICAgICAgICBncmFtbWFyRXhwbGFuYXRpb246XG4gICAgICAgICAgJ0F0dGFjaGluZyBcIndpdGggYSBzbWlsZVwiIGhpZ2ggdXAgb24gdGhlIG1haW4gVmVyYiBQaHJhc2UgKHByYWlzZWQpIGRlc2NyaWJlcyBIT1cgdGhlIHRlYWNoZXIgZ2F2ZSBwcmFpc2UuJyxcbiAgICAgICAgY2xlYXJSZXdyaXRlOiAnXCJXaXRoIGEgc21pbGUsIHRoZSB0ZWFjaGVyIHByYWlzZWQgdGhlIHN0dWRlbnQgd2hvIHdvbi5cIicsXG4gICAgICAgIGhpbnRUZXh0OiAnV0hPIGlzIGRvaW5nIHRoZSBwcmFpc2luZz8gSG9vayBcIndpdGggYSBzbWlsZVwiIHRvIHRoZSBtYWluIHRlYWwgVlAgbm9kZSEnLFxuICAgICAgfSxcbiAgICAgIE5QOiB7XG4gICAgICAgIHRhcmdldDogJ05QJyxcbiAgICAgICAgcHJvbXB0VGl0bGU6ICdNZWFuaW5nIDI6IFRoZSBTVFVERU5UIHdvbiB3aXRoIGEgc21pbGUhJyxcbiAgICAgICAgcHJvbXB0UXVlc3Rpb246ICdGbGlwIHRoZSB0cmVlIHNvIFwid2l0aCBhIHNtaWxlXCIgdHVja3MgaW5zaWRlIHRoZSBSZWxhdGl2ZSBDbGF1c2UgKFwid2hvIHdvblwiKSEnLFxuICAgICAgICBzY2VuZUltYWdlOiAnYXNzZXRzL3NjZW5lcy9sNl9ucC5wbmcnLFxuICAgICAgICBzY2VuZUNhcHRpb246ICdOUC9SQyBCcmFuY2g6IFRoZSBzZXJpb3VzIHRlYWNoZXIgcHJhaXNlZCB0aGUgc3R1ZGVudCB3aG8gd29uIHdpdGggYSBodWdlIGdyaW4hJyxcbiAgICAgICAgZ3JhbW1hckV4cGxhbmF0aW9uOlxuICAgICAgICAgICdBdHRhY2hpbmcgXCJ3aXRoIGEgc21pbGVcIiBpbnNpZGUgdGhlIE5vdW4gUGhyYXNlXFwncyBSZWxhdGl2ZSBDbGF1c2UgKFwid2hvIHdvblwiKSBtZWFucyB0aGUgU1RVREVOVCB3b24gd2l0aCBhIHNtaWxlIScsXG4gICAgICAgIGNsZWFyUmV3cml0ZTogJ1wiVGhlIHRlYWNoZXIgcHJhaXNlZCB0aGUgc3R1ZGVudCB3aG8gaGFkIHdvbiB3aXRoIGEgYmlnIHNtaWxlLlwiJyxcbiAgICAgICAgaGludFRleHQ6ICdUdWNrIFwid2l0aCBhIHNtaWxlXCIgaW50byB0aGUgYmx1ZSBOUCArIFJDIGJyYW5jaCAoXCJ0aGUgc3R1ZGVudCB3aG8gd29uXCIpIScsXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVkUHJvZ3Jlc3MgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnYW1iaWd1aXR5X3RyZWVfcHJvZ3Jlc3NfdjEnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9QUk9HUkVTUzogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRMZXZlbEluZGV4OiAwLFxuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBlYXJuZWRTdGlja2VyczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIGJvbnVzSGludHM6IDIsXG4gIGJlc3RTY29yZTogMCxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGh5ZHJhdGVQcm9ncmVzcyhtYXhMZXZlbEluZGV4OiBudW1iZXIpOiBQcm9taXNlPFNhdmVkUHJvZ3Jlc3M+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZWRQcm9ncmVzcz4gfCBudWxsPihTVE9SQUdFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1BST0dSRVNTKTtcbiAgfVxuICBjb25zdCB1bmxvY2tlZCA9IE51bWJlci5pc0Zpbml0ZShyYXcudW5sb2NrZWRMZXZlbEluZGV4KVxuICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4obWF4TGV2ZWxJbmRleCwgTWF0aC5mbG9vcihyYXcudW5sb2NrZWRMZXZlbEluZGV4IGFzIG51bWJlcikpKVxuICAgIDogMDtcbiAgY29uc3QgYm9udXNIaW50cyA9IE51bWJlci5pc0Zpbml0ZShyYXcuYm9udXNIaW50cylcbiAgICA/IE1hdGgubWF4KDAsIE1hdGguZmxvb3IocmF3LmJvbnVzSGludHMgYXMgbnVtYmVyKSlcbiAgICA6IERFRkFVTFRfUFJPR1JFU1MuYm9udXNIaW50cztcbiAgY29uc3QgYmVzdFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U2NvcmUpXG4gICAgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHJhdy5iZXN0U2NvcmUgYXMgbnVtYmVyKSlcbiAgICA6IDA7XG5cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHVubG9ja2VkTGV2ZWxJbmRleDogdW5sb2NrZWQsXG4gICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRMZXZlbHMpXG4gICAgICA/IHJhdy5jb21wbGV0ZWRMZXZlbHMuZmlsdGVyKChuKTogbiBpcyBudW1iZXIgPT4gdHlwZW9mIG4gPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShuKSlcbiAgICAgIDogW10sXG4gICAgZWFybmVkU3RpY2tlcnM6IEFycmF5LmlzQXJyYXkocmF3LmVhcm5lZFN0aWNrZXJzKVxuICAgICAgPyByYXcuZWFybmVkU3RpY2tlcnMuZmlsdGVyKChzKTogcyBpcyBzdHJpbmcgPT4gdHlwZW9mIHMgPT09ICdzdHJpbmcnKVxuICAgICAgOiBbXSxcbiAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3LnNlZW5Db25jZXB0cylcbiAgICAgID8gcmF3LnNlZW5Db25jZXB0cy5maWx0ZXIoKHMpOiBzIGlzIHN0cmluZyA9PiB0eXBlb2YgcyA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICAgIGJvbnVzSGludHMsXG4gICAgYmVzdFNjb3JlLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdy50dXRvcmlhbENvbXBsZXRlZCksXG4gIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwZXJzaXN0UHJvZ3Jlc3MocHJvZ3Jlc3M6IFNhdmVkUHJvZ3Jlc3MpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNUT1JBR0VfS0VZLCBwcm9ncmVzcyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVkUHJvZ3Jlc3MpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gZ2V0U25hcHNob3QoKSwge1xuICAgIGtleTogU1RPUkFHRV9LRVksXG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gIH0pO1xufVxuIiwgImltcG9ydCB0eXBlIHsgQXR0YWNobWVudFRhcmdldCwgUHV6emxlTGV2ZWwgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFZlYzIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIE5vZGVSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgcm90OiBudW1iZXI7XG4gIHZyb3Q6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBUcmVlQ2FsbGJhY2tzIHtcbiAgb25BdHRhY2g6ICh0YXJnZXQ6IEF0dGFjaG1lbnRUYXJnZXQpID0+IHZvaWQ7XG4gIG9uUGlja3VwOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgU3ludGF4VHJlZUNhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFRyZWVDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSBsZXZlbDogUHV6emxlTGV2ZWwgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhdHRhY2hlZFRvOiBBdHRhY2htZW50VGFyZ2V0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ29hbFRhcmdldDogQXR0YWNobWVudFRhcmdldCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpZ2hsaWdodFNvY2tldDogQXR0YWNobWVudFRhcmdldCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGludGVyYWN0aXZlID0gdHJ1ZTtcblxuICAvLyBMYXlvdXQgY29vcmRpbmF0ZXMgKGluIENTUyBwaXhlbHMpXG4gIHByaXZhdGUgd2lkdGggPSA2MDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNDIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgLy8gS2V5IG5vZGUgY2VudGVyc1xuICBwcml2YXRlIHBvc1M6IFZlYzIgPSB7IHg6IDMwMCwgeTogNDQgfTtcbiAgcHJpdmF0ZSBwb3NTdWJqTlA6IFZlYzIgPSB7IHg6IDEzMCwgeTogMTIyIH07XG4gIHByaXZhdGUgcG9zVlA6IFZlYzIgPSB7IHg6IDM5MCwgeTogMTIyIH07XG4gIHByaXZhdGUgcG9zVjogVmVjMiA9IHsgeDogMjU1LCB5OiAyMTQgfTtcbiAgcHJpdmF0ZSBwb3NPYmpOUDogVmVjMiA9IHsgeDogNDMwLCB5OiAyMTQgfTtcbiAgcHJpdmF0ZSBwb3NPYmpSQzogVmVjMiA9IHsgeDogNDMwLCB5OiAyOTIgfTtcblxuICAvLyBEcm9wIHNvY2tldCBoaXRib3hlc1xuICBwcml2YXRlIHZwU29ja2V0UmVjdDogTm9kZVJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDAsIGg6IDAgfTtcbiAgcHJpdmF0ZSBucFNvY2tldFJlY3Q6IE5vZGVSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAwLCBoOiAwIH07XG5cbiAgLy8gTW9kaWZpZXIgYnJhbmNoIGNhcmQgc3RhdGVcbiAgcHJpdmF0ZSBtb2RIb21lUG9zOiBWZWMyID0geyB4OiAzMDAsIHk6IDM2MCB9O1xuICBwcml2YXRlIG1vZFBvczogVmVjMiA9IHsgeDogMzAwLCB5OiAzNjAgfTtcbiAgcHJpdmF0ZSBtb2RUYXJnZXRQb3M6IFZlYzIgPSB7IHg6IDMwMCwgeTogMzYwIH07XG4gIHByaXZhdGUgbW9kU2l6ZTogVmVjMiA9IHsgeDogMjAwLCB5OiA1NCB9O1xuXG4gIC8vIERyYWcgLyBzZWxlY3Qgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIHNlbGVjdGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ09mZnNldDogVmVjMiA9IHsgeDogMCwgeTogMCB9O1xuICBwcml2YXRlIGhvdmVyVGFyZ2V0OiBBdHRhY2htZW50VGFyZ2V0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlUG9pbnRlcklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICAvLyBBbmltYXRpb24gY2xvY2tzICYgcGFydGljbGVzXG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgc25hcFB1bHNlID0gMDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBjYWxsYmFja3M6IFRyZWVDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjb250ZXh0IGZvciBTeW50YXhUcmVlQ2FudmFzJyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgc2V0TGV2ZWwobGV2ZWw6IFB1enpsZUxldmVsLCBhdHRhY2hlZFRvOiBBdHRhY2htZW50VGFyZ2V0IHwgbnVsbCwgZ29hbFRhcmdldDogQXR0YWNobWVudFRhcmdldCB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmxldmVsID0gbGV2ZWw7XG4gICAgdGhpcy5hdHRhY2hlZFRvID0gYXR0YWNoZWRUbztcbiAgICB0aGlzLmdvYWxUYXJnZXQgPSBnb2FsVGFyZ2V0O1xuICAgIHRoaXMuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNlbGVjdGVkID0gZmFsc2U7XG4gICAgdGhpcy5ob3ZlclRhcmdldCA9IG51bGw7XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KCk7XG4gICAgdGhpcy5zeW5jTW9kaWZpZXJUYXJnZXQodHJ1ZSk7XG4gIH1cblxuICBzZXRBdHRhY2htZW50KHRhcmdldDogQXR0YWNobWVudFRhcmdldCB8IG51bGwsIGJ1cnN0ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmF0dGFjaGVkVG8gPSB0YXJnZXQ7XG4gICAgdGhpcy5zZWxlY3RlZCA9IGZhbHNlO1xuICAgIHRoaXMuaG92ZXJUYXJnZXQgPSBudWxsO1xuICAgIHRoaXMuc3luY01vZGlmaWVyVGFyZ2V0KGZhbHNlKTtcbiAgICBpZiAodGFyZ2V0KSB7XG4gICAgICB0aGlzLnNuYXBQdWxzZSA9IDEuMDtcbiAgICAgIGlmIChidXJzdCkge1xuICAgICAgICBjb25zdCBhbmNob3IgPSB0YXJnZXQgPT09ICdWUCcgPyB0aGlzLnBvc1ZQIDogdGhpcy5wb3NPYmpOUDtcbiAgICAgICAgdGhpcy5zcGF3bkNlbGVicmF0aW9uKGFuY2hvci54LCBhbmNob3IueSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgc2V0R29hbFRhcmdldChnb2FsVGFyZ2V0OiBBdHRhY2htZW50VGFyZ2V0IHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuZ29hbFRhcmdldCA9IGdvYWxUYXJnZXQ7XG4gIH1cblxuICBzZXRIaWdobGlnaHRTb2NrZXQodGFyZ2V0OiBBdHRhY2htZW50VGFyZ2V0IHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuaGlnaGxpZ2h0U29ja2V0ID0gdGFyZ2V0O1xuICB9XG5cbiAgc2V0SW50ZXJhY3RpdmUoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaW50ZXJhY3RpdmUgPSBlbmFibGVkO1xuICAgIGlmICghZW5hYmxlZCkge1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgdGhpcy5zZWxlY3RlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5ob3ZlclRhcmdldCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgc3Bhd25DZWxlYnJhdGlvbihjeD86IG51bWJlciwgY3k/OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB4ID0gY3ggPz8gdGhpcy5tb2RQb3MueDtcbiAgICBjb25zdCB5ID0gY3kgPz8gdGhpcy5tb2RQb3MueTtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyNGNTlFMEInLCAnIzEwQjk4MScsICcjM0I4MkY2JywgJyNFQzQ4OTknLCAnIzhCNUNGNiddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDI0ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zO1xuICAgICAgY29uc3Qgc3BlZWQgPSA3NSArIE1hdGgucmFuZG9tKCkgKiAxNDU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAzNSxcbiAgICAgICAgc2l6ZTogNCArIE1hdGgucmFuZG9tKCkgKiA1LFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC42NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICByb3Q6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHJlY3Qud2lkdGggPCAxMCB8fCByZWN0LmhlaWdodCA8IDEwKSByZXR1cm47XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5mbG9vcihyZWN0LndpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGguZmxvb3IocmVjdC5oZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KCk7XG4gICAgdGhpcy5zeW5jTW9kaWZpZXJUYXJnZXQodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVMYXlvdXQoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgNDQwIHx8IGggPCAzMjA7XG5cbiAgICB0aGlzLnBvc1MgPSB7IHg6IHcgKiAwLjQ0LCB5OiBNYXRoLm1heCgyOCwgaCAqIDAuMTEpIH07XG4gICAgdGhpcy5wb3NTdWJqTlAgPSB7IHg6IHcgKiAwLjE3LCB5OiBoICogMC4zMSB9O1xuICAgIHRoaXMucG9zVlAgPSB7IHg6IHcgKiAwLjU2LCB5OiBoICogMC4zMSB9O1xuICAgIHRoaXMucG9zViA9IHsgeDogdyAqIDAuMjQsIHk6IGggKiAwLjU3IH07XG4gICAgdGhpcy5wb3NPYmpOUCA9IHsgeDogdyAqIDAuNTQsIHk6IGggKiAwLjU3IH07XG4gICAgdGhpcy5wb3NPYmpSQyA9IHsgeDogdyAqIDAuNTQsIHk6IGggKiAwLjc0IH07XG5cbiAgICBjb25zdCBtb2RXID0gTWF0aC5taW4oY29tcGFjdCA/IDE2OCA6IDIxMCwgdyAqIDAuNDIpO1xuICAgIGNvbnN0IG1vZEggPSBjb21wYWN0ID8gNDQgOiA1MDtcbiAgICB0aGlzLm1vZFNpemUgPSB7IHg6IG1vZFcsIHk6IG1vZEggfTtcbiAgICB0aGlzLm1vZEhvbWVQb3MgPSB7IHg6IHcgKiAwLjUsIHk6IGggLSBtb2RIICogMC41IC0gKGNvbXBhY3QgPyAxMiA6IDE4KSB9O1xuXG4gICAgY29uc3Qgc29ja1cgPSBjb21wYWN0ID8gMTEyIDogMTM2O1xuICAgIGNvbnN0IHNvY2tIID0gY29tcGFjdCA/IDUwIDogNTg7XG4gICAgdGhpcy52cFNvY2tldFJlY3QgPSB7XG4gICAgICB4OiB0aGlzLnBvc1ZQLnggLSBzb2NrVyAvIDIsXG4gICAgICB5OiB0aGlzLnBvc1ZQLnkgLSBzb2NrSCAvIDIsXG4gICAgICB3OiBzb2NrVyxcbiAgICAgIGg6IHNvY2tILFxuICAgIH07XG4gICAgdGhpcy5ucFNvY2tldFJlY3QgPSB7XG4gICAgICB4OiB0aGlzLnBvc09iak5QLnggLSBzb2NrVyAvIDIsXG4gICAgICB5OiB0aGlzLnBvc09iak5QLnkgLSBzb2NrSCAvIDIsXG4gICAgICB3OiBzb2NrVyxcbiAgICAgIGg6IHNvY2tILFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNNb2RpZmllclRhcmdldChpbW1lZGlhdGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG4gICAgaWYgKHRoaXMuYXR0YWNoZWRUbyA9PT0gJ1ZQJykge1xuICAgICAgLy8gQ2xlYW4gdGVybmFyeSByaWdodCBicmFuY2ggZnJvbSBWUCB3aXRob3V0IGNyb3NzaW5nIFYgb3IgT2JqZWN0IE5QXG4gICAgICBjb25zdCByaWdodFggPSBNYXRoLm1pbih3IC0gdGhpcy5tb2RTaXplLnggKiAwLjU0LCBNYXRoLm1heCh0aGlzLnBvc09iak5QLnggKyB0aGlzLm1vZFNpemUueCAqIDAuNjIsIHcgKiAwLjgxKSk7XG4gICAgICB0aGlzLm1vZFRhcmdldFBvcyA9IHtcbiAgICAgICAgeDogcmlnaHRYLFxuICAgICAgICB5OiBoICogMC41NyxcbiAgICAgIH07XG4gICAgICAvLyBPbiBuYXJyb3cgbW9iaWxlIHBvcnRyYWl0LCB0dWNrIGNsZWFubHkgYmVsb3cgcmlnaHQgb2YgVlBcbiAgICAgIGlmIChyaWdodFggLSB0aGlzLnBvc09iak5QLnggPCB0aGlzLm1vZFNpemUueCAqIDAuNSArIDUyKSB7XG4gICAgICAgIHRoaXMubW9kVGFyZ2V0UG9zID0ge1xuICAgICAgICAgIHg6IE1hdGgubWluKHcgLSB0aGlzLm1vZFNpemUueCAqIDAuNTQsIHcgKiAwLjc2KSxcbiAgICAgICAgICB5OiBoICogMC44MCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuYXR0YWNoZWRUbyA9PT0gJ05QJykge1xuICAgICAgLy8gQXR0YWNoIGRpcmVjdGx5IGJlbmVhdGggT2JqZWN0IE5QIChvciBSQylcbiAgICAgIGNvbnN0IGJhc2VZID0gdGhpcy5sZXZlbD8ub2JqZWN0SGFzUkMgPyBoICogMC44OCA6IGggKiAwLjgxO1xuICAgICAgdGhpcy5tb2RUYXJnZXRQb3MgPSB7XG4gICAgICAgIHg6IE1hdGgubWluKHcgLSB0aGlzLm1vZFNpemUueCAqIDAuNTQsIE1hdGgubWF4KHRoaXMubW9kU2l6ZS54ICogMC41NCwgdGhpcy5wb3NPYmpOUC54ICsgdyAqIDAuMDgpKSxcbiAgICAgICAgeTogTWF0aC5taW4oaCAtIHRoaXMubW9kU2l6ZS55ICogMC41OCwgYmFzZVkpLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tb2RUYXJnZXRQb3MgPSB7IC4uLnRoaXMubW9kSG9tZVBvcyB9O1xuICAgIH1cblxuICAgIGlmIChpbW1lZGlhdGUpIHtcbiAgICAgIHRoaXMubW9kUG9zID0geyAuLi50aGlzLm1vZFRhcmdldFBvcyB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FudmFzUG9pbnQoZTogUG9pbnRlckV2ZW50KTogVmVjMiB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHJldHVybiB7XG4gICAgICB4OiBlLmNsaWVudFggLSByZWN0LmxlZnQsXG4gICAgICB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBoaXRSZWN0KHB0OiBWZWMyLCByOiBOb2RlUmVjdCwgcGFkID0gMTIpOiBib29sZWFuIHtcbiAgICByZXR1cm4gcHQueCA+PSByLnggLSBwYWQgJiYgcHQueCA8PSByLnggKyByLncgKyBwYWQgJiYgcHQueSA+PSByLnkgLSBwYWQgJiYgcHQueSA8PSByLnkgKyByLmggKyBwYWQ7XG4gIH1cblxuICBwcml2YXRlIGhpdE1vZGlmaWVyKHB0OiBWZWMyKTogYm9vbGVhbiB7XG4gICAgY29uc3QgaHcgPSB0aGlzLm1vZFNpemUueCAvIDIgKyAxMjtcbiAgICBjb25zdCBoaCA9IHRoaXMubW9kU2l6ZS55IC8gMiArIDEyO1xuICAgIHJldHVybiAoXG4gICAgICBwdC54ID49IHRoaXMubW9kUG9zLnggLSBodyAmJlxuICAgICAgcHQueCA8PSB0aGlzLm1vZFBvcy54ICsgaHcgJiZcbiAgICAgIHB0LnkgPj0gdGhpcy5tb2RQb3MueSAtIGhoICYmXG4gICAgICBwdC55IDw9IHRoaXMubW9kUG9zLnkgKyBoaFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGRldGVjdFNvY2tldFRhcmdldChwdDogVmVjMik6IEF0dGFjaG1lbnRUYXJnZXQgfCBudWxsIHtcbiAgICBjb25zdCBkVlAgPSBNYXRoLmh5cG90KHB0LnggLSB0aGlzLnBvc1ZQLngsIHB0LnkgLSB0aGlzLnBvc1ZQLnkpO1xuICAgIGNvbnN0IGROUCA9IE1hdGguaHlwb3QocHQueCAtIHRoaXMucG9zT2JqTlAueCwgcHQueSAtIHRoaXMucG9zT2JqTlAueSk7XG4gICAgY29uc3QgcmFkaXVzID0gTWF0aC5tYXgoNjYsIE1hdGgubWluKDEwNSwgdGhpcy53aWR0aCAqIDAuMTcpKTtcbiAgICBpZiAoZFZQIDwgcmFkaXVzICYmIGRWUCA8PSBkTlApIHJldHVybiAnVlAnO1xuICAgIGlmIChkTlAgPCByYWRpdXMgJiYgZE5QIDwgZFZQKSByZXR1cm4gJ05QJztcbiAgICBpZiAodGhpcy5oaXRSZWN0KHB0LCB0aGlzLnZwU29ja2V0UmVjdCwgMTQpKSByZXR1cm4gJ1ZQJztcbiAgICBpZiAodGhpcy5oaXRSZWN0KHB0LCB0aGlzLm5wU29ja2V0UmVjdCwgMTQpKSByZXR1cm4gJ05QJztcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaW50ZXJhY3RpdmUgfHwgIXRoaXMubGV2ZWwpIHJldHVybjtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5nZXRDYW52YXNQb2ludChlKTtcblxuICAgICAgLy8gMS4gRGlyZWN0IHRhcCBvbiBWUCBvciBOUCBzb2NrZXQgYXR0YWNoZXMgaW1tZWRpYXRlbHkhIChTdXBlciBmcmllbmRseSBvbiBwaG9uZSAmIGRlc2t0b3ApXG4gICAgICBpZiAoIXRoaXMuaGl0TW9kaWZpZXIocHQpKSB7XG4gICAgICAgIGNvbnN0IGRpcmVjdFRhcmdldCA9IHRoaXMuZGV0ZWN0U29ja2V0VGFyZ2V0KHB0KTtcbiAgICAgICAgaWYgKGRpcmVjdFRhcmdldCkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWQgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkF0dGFjaChkaXJlY3RUYXJnZXQpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyAyLiBHcmFiIG1vZGlmaWVyIGJyYW5jaCB0byBkcmFnIChvciBjbGljayB0byB0b2dnbGUgc2VsZWN0aW9uKVxuICAgICAgaWYgKHRoaXMuaGl0TW9kaWZpZXIocHQpKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgICB0aGlzLnNlbGVjdGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hY3RpdmVQb2ludGVySWQgPSBlLnBvaW50ZXJJZDtcbiAgICAgICAgdGhpcy5kcmFnT2Zmc2V0ID0geyB4OiBwdC54IC0gdGhpcy5tb2RQb3MueCwgeTogcHQueSAtIHRoaXMubW9kUG9zLnkgfTtcbiAgICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBpY2t1cCgpO1xuICAgICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZ3JhYmJpbmcnO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmludGVyYWN0aXZlIHx8ICF0aGlzLmxldmVsKSByZXR1cm47XG4gICAgICBjb25zdCBwdCA9IHRoaXMuZ2V0Q2FudmFzUG9pbnQoZSk7XG5cbiAgICAgIGlmICh0aGlzLmRyYWdnaW5nICYmIHRoaXMuYWN0aXZlUG9pbnRlcklkID09PSBlLnBvaW50ZXJJZCkge1xuICAgICAgICB0aGlzLm1vZFBvcy54ID0gTWF0aC5tYXgodGhpcy5tb2RTaXplLnggKiAwLjQsIE1hdGgubWluKHRoaXMud2lkdGggLSB0aGlzLm1vZFNpemUueCAqIDAuNCwgcHQueCAtIHRoaXMuZHJhZ09mZnNldC54KSk7XG4gICAgICAgIHRoaXMubW9kUG9zLnkgPSBNYXRoLm1heCh0aGlzLm1vZFNpemUueSAqIDAuNSwgTWF0aC5taW4odGhpcy5oZWlnaHQgLSB0aGlzLm1vZFNpemUueSAqIDAuNSwgcHQueSAtIHRoaXMuZHJhZ09mZnNldC55KSk7XG4gICAgICAgIHRoaXMuaG92ZXJUYXJnZXQgPSB0aGlzLmRldGVjdFNvY2tldFRhcmdldCh0aGlzLm1vZFBvcyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBvdmVyTW9kID0gdGhpcy5oaXRNb2RpZmllcihwdCk7XG4gICAgICAgIGNvbnN0IG92ZXJTb2NrID0gdGhpcy5kZXRlY3RTb2NrZXRUYXJnZXQocHQpO1xuICAgICAgICB0aGlzLmhvdmVyVGFyZ2V0ID0gb3ZlclNvY2s7XG4gICAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IG92ZXJNb2QgPyAnZ3JhYicgOiBvdmVyU29jayA/ICdwb2ludGVyJyA6ICdkZWZhdWx0JztcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZERyYWcgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhZ2dpbmcgfHwgdGhpcy5hY3RpdmVQb2ludGVySWQgIT09IGUucG9pbnRlcklkKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IG51bGw7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLmNhbnZhcy5yZWxlYXNlUG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBpZiBub3QgY2FwdHVyZWRcbiAgICAgIH1cblxuICAgICAgY29uc3QgZHJvcFRhcmdldCA9IHRoaXMuZGV0ZWN0U29ja2V0VGFyZ2V0KHRoaXMubW9kUG9zKTtcbiAgICAgIGlmIChkcm9wVGFyZ2V0KSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25BdHRhY2goZHJvcFRhcmdldCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSZXR1cm4gc21vb3RobHkgdG8gY3VycmVudCBhdHRhY2htZW50IG9yIGRvY2tcbiAgICAgICAgdGhpcy5zeW5jTW9kaWZpZXJUYXJnZXQoZmFsc2UpO1xuICAgICAgfVxuICAgICAgdGhpcy5ob3ZlclRhcmdldCA9IG51bGw7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZERyYWcpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmREcmFnKTtcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGlmICh0aGlzLnNuYXBQdWxzZSA+IDApIHtcbiAgICAgIHRoaXMuc25hcFB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5zbmFwUHVsc2UgLSBkdCAqIDIuNCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nKSB7XG4gICAgICBjb25zdCBsZXJwID0gMSAtIE1hdGguZXhwKC0xNCAqIGR0KTtcbiAgICAgIHRoaXMubW9kUG9zLnggKz0gKHRoaXMubW9kVGFyZ2V0UG9zLnggLSB0aGlzLm1vZFBvcy54KSAqIGxlcnA7XG4gICAgICB0aGlzLm1vZFBvcy55ICs9ICh0aGlzLm1vZFRhcmdldFBvcy55IC0gdGhpcy5tb2RQb3MueSkgKiBsZXJwO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAudnkgKz0gMjgwICogZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAucm90ICs9IHAudnJvdCAqIGR0O1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgNDQwIHx8IGggPCAzMjA7XG5cbiAgICAvLyAxLiBXYXJtIERyYWZ0aW5nIE5vdGVib29rIEJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGREZCRjcnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBibHVlcHJpbnQgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwID0gMjQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSBzdGVwOyB4IDwgdzsgeCArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IHN0ZXA7IHkgPCBoOyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBpZiAoIXRoaXMubGV2ZWwpIHtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbHZsID0gdGhpcy5sZXZlbDtcblxuICAgIC8vIDIuIERyYXcgVHJ1c3MgLyBCZXppZXIgVHJlZSBCcmFuY2hlc1xuICAgIHRoaXMuZHJhd0JyYW5jaChjdHgsIHRoaXMucG9zUywgdGhpcy5wb3NTdWJqTlAsICcjNjQ3NDhCJywgMywgZmFsc2UpO1xuICAgIHRoaXMuZHJhd0JyYW5jaChjdHgsIHRoaXMucG9zUywgdGhpcy5wb3NWUCwgJyMwRDk0ODgnLCAzLjUsIGZhbHNlKTtcbiAgICB0aGlzLmRyYXdCcmFuY2goY3R4LCB0aGlzLnBvc1ZQLCB0aGlzLnBvc1YsICcjMEY3NjZFJywgMywgZmFsc2UpO1xuICAgIHRoaXMuZHJhd0JyYW5jaChjdHgsIHRoaXMucG9zVlAsIHRoaXMucG9zT2JqTlAsICcjMjU2M0VCJywgMy41LCBmYWxzZSk7XG5cbiAgICBpZiAobHZsLm9iamVjdEhhc1JDKSB7XG4gICAgICB0aGlzLmRyYXdCcmFuY2goY3R4LCB0aGlzLnBvc09iak5QLCB0aGlzLnBvc09ialJDLCAnI0RCMjc3NycsIDIuOCwgZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIDMuIERyYXcgQWN0aXZlIG9yIFByZXZpZXcgTW9kaWZpZXIgQnJhbmNoXG4gICAgY29uc3QgcHJldmlld1RhcmdldCA9IHRoaXMuZHJhZ2dpbmcgPyB0aGlzLmhvdmVyVGFyZ2V0IDogdGhpcy5hdHRhY2hlZFRvO1xuICAgIGlmIChwcmV2aWV3VGFyZ2V0KSB7XG4gICAgICBjb25zdCBmcm9tID1cbiAgICAgICAgcHJldmlld1RhcmdldCA9PT0gJ1ZQJ1xuICAgICAgICAgID8gdGhpcy5wb3NWUFxuICAgICAgICAgIDogbHZsLm9iamVjdEhhc1JDXG4gICAgICAgICAgICA/IHRoaXMucG9zT2JqUkNcbiAgICAgICAgICAgIDogdGhpcy5wb3NPYmpOUDtcbiAgICAgIGNvbnN0IGNvbG9yID0gcHJldmlld1RhcmdldCA9PT0gJ1ZQJyA/ICcjMEQ5NDg4JyA6ICcjMjU2M0VCJztcbiAgICAgIHRoaXMuZHJhd0JyYW5jaChjdHgsIGZyb20sIHRoaXMubW9kUG9zLCBjb2xvciwgNCwgdGhpcy5kcmFnZ2luZyk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIHB1bHNlIGRvdCB0cmF2ZWxpbmcgYWxvbmcgdGhlIGF0dGFjaGVkIGJyYW5jaFxuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nICYmIHRoaXMuYXR0YWNoZWRUbykge1xuICAgICAgICBjb25zdCB0ID0gKHRoaXMudGltZSAqIDAuODUpICUgMTtcbiAgICAgICAgY29uc3QgZG90ID0gdGhpcy5ldmFsQmV6aWVyKGZyb20sIHRoaXMubW9kUG9zLCB0KTtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjU5RTBCJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGRvdC54LCBkb3QueSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gRHJhdyBEcm9wIFRhcmdldCBIYWxvcyBvbiBWUCBhbmQgT2JqZWN0IE5QXG4gICAgY29uc3Qgc2hvd0hpbnRzID0gdGhpcy5kcmFnZ2luZyB8fCB0aGlzLnNlbGVjdGVkIHx8IHRoaXMuYXR0YWNoZWRUbyA9PT0gbnVsbCB8fCB0aGlzLmhpZ2hsaWdodFNvY2tldCAhPT0gbnVsbDtcbiAgICBpZiAoc2hvd0hpbnRzKSB7XG4gICAgICB0aGlzLmRyYXdTb2NrZXRIYWxvKFxuICAgICAgICBjdHgsXG4gICAgICAgIHRoaXMucG9zVlAsXG4gICAgICAgICcjMEQ5NDg4JyxcbiAgICAgICAgJ0F0dGFjaCB0byBWUCAoQWN0aW9uKScsXG4gICAgICAgIHRoaXMuaG92ZXJUYXJnZXQgPT09ICdWUCcgfHwgdGhpcy5oaWdobGlnaHRTb2NrZXQgPT09ICdWUCcsXG4gICAgICAgIHRoaXMuYXR0YWNoZWRUbyA9PT0gJ1ZQJyxcbiAgICAgICAgY29tcGFjdCxcbiAgICAgICk7XG4gICAgICB0aGlzLmRyYXdTb2NrZXRIYWxvKFxuICAgICAgICBjdHgsXG4gICAgICAgIHRoaXMucG9zT2JqTlAsXG4gICAgICAgICcjMjU2M0VCJyxcbiAgICAgICAgbHZsLm9iamVjdEhhc1JDID8gJ0F0dGFjaCB0byBOUCAvIFJDJyA6ICdBdHRhY2ggdG8gTlAgKFRoaW5nKScsXG4gICAgICAgIHRoaXMuaG92ZXJUYXJnZXQgPT09ICdOUCcgfHwgdGhpcy5oaWdobGlnaHRTb2NrZXQgPT09ICdOUCcsXG4gICAgICAgIHRoaXMuYXR0YWNoZWRUbyA9PT0gJ05QJyxcbiAgICAgICAgY29tcGFjdCxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNS4gRHJhdyBTeW50YXggVHJlZSBOb2Rlc1xuICAgIHRoaXMuZHJhd05vZGVQaWxsKGN0eCwgdGhpcy5wb3NTLCAnUycsICdTZW50ZW5jZScsICcjNDMzOENBJywgJyNFRUYyRkYnLCBmYWxzZSwgY29tcGFjdCk7XG4gICAgdGhpcy5kcmF3Tm9kZVBpbGwoY3R4LCB0aGlzLnBvc1N1YmpOUCwgJ05QJywgbHZsLnN1YmplY3ROUCwgJyMzQjgyRjYnLCAnI0VGRjZGRicsIGZhbHNlLCBjb21wYWN0KTtcbiAgICB0aGlzLmRyYXdOb2RlUGlsbChcbiAgICAgIGN0eCxcbiAgICAgIHRoaXMucG9zVlAsXG4gICAgICAnVlAnLFxuICAgICAgJ1ZlcmIgUGhyYXNlJyxcbiAgICAgICcjMEQ5NDg4JyxcbiAgICAgICcjRjBGREZBJyxcbiAgICAgIHRoaXMuYXR0YWNoZWRUbyA9PT0gJ1ZQJyB8fCB0aGlzLmhvdmVyVGFyZ2V0ID09PSAnVlAnLFxuICAgICAgY29tcGFjdCxcbiAgICApO1xuICAgIHRoaXMuZHJhd05vZGVQaWxsKGN0eCwgdGhpcy5wb3NWLCAnVicsIGx2bC52ZXJiLCAnIzBGNzY2RScsICcjQ0NGQkYxJywgZmFsc2UsIGNvbXBhY3QpO1xuICAgIHRoaXMuZHJhd05vZGVQaWxsKFxuICAgICAgY3R4LFxuICAgICAgdGhpcy5wb3NPYmpOUCxcbiAgICAgICdOUCcsXG4gICAgICBsdmwub2JqZWN0TlAsXG4gICAgICAnIzI1NjNFQicsXG4gICAgICAnI0RCRUFGRScsXG4gICAgICB0aGlzLmF0dGFjaGVkVG8gPT09ICdOUCcgfHwgdGhpcy5ob3ZlclRhcmdldCA9PT0gJ05QJyxcbiAgICAgIGNvbXBhY3QsXG4gICAgKTtcblxuICAgIGlmIChsdmwub2JqZWN0SGFzUkMgJiYgbHZsLm9iamVjdFJDKSB7XG4gICAgICB0aGlzLmRyYXdOb2RlUGlsbChcbiAgICAgICAgY3R4LFxuICAgICAgICB0aGlzLnBvc09ialJDLFxuICAgICAgICAnUkMnLFxuICAgICAgICBsdmwub2JqZWN0UkMsXG4gICAgICAgICcjREIyNzc3JyxcbiAgICAgICAgJyNGQ0U3RjMnLFxuICAgICAgICB0aGlzLmF0dGFjaGVkVG8gPT09ICdOUCcsXG4gICAgICAgIGNvbXBhY3QsXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIDYuIERyYXcgRG9jayBQcm9tcHQgaWYgVW5hdHRhY2hlZFxuICAgIGlmICghdGhpcy5hdHRhY2hlZFRvICYmICF0aGlzLmRyYWdnaW5nKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDExIDogMTJ9cHggXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZmA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM5MjQwMEUnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KFxuICAgICAgICAnRHJhZyB0aGlzIGJyYW5jaCBvbnRvIFZQIG9yIE5QIFx1MjAxNCBvciB0YXAgYSBnbG93aW5nIG5vZGUhJyxcbiAgICAgICAgdGhpcy5tb2RIb21lUG9zLngsXG4gICAgICAgIHRoaXMubW9kSG9tZVBvcy55IC0gdGhpcy5tb2RTaXplLnkgKiAwLjUgLSAxMCxcbiAgICAgICk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDcuIERyYXcgRHJhZ2dhYmxlIE1vZGlmaWVyIEJyYW5jaCBDYXJkXG4gICAgdGhpcy5kcmF3TW9kaWZpZXJDYXJkKGN0eCwgbHZsLCBjb21wYWN0KTtcblxuICAgIC8vIDguIERyYXcgQ2VsZWJyYXRpb24gUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG4gICAgICBjdHgucm90YXRlKHAucm90KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmZpbGxSZWN0KC1wLnNpemUgLyAyLCAtcC5zaXplIC8gMiwgcC5zaXplLCBwLnNpemUgKiAwLjcpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBldmFsQmV6aWVyKGE6IFZlYzIsIGI6IFZlYzIsIHQ6IG51bWJlcik6IFZlYzIge1xuICAgIGNvbnN0IG1pZFkgPSAoYS55ICsgYi55KSAqIDAuNTtcbiAgICBjb25zdCBjMSA9IHsgeDogYS54LCB5OiBtaWRZIH07XG4gICAgY29uc3QgYzIgPSB7IHg6IGIueCwgeTogbWlkWSB9O1xuICAgIGNvbnN0IG10ID0gMSAtIHQ7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IG10ICogbXQgKiBtdCAqIGEueCArIDMgKiBtdCAqIG10ICogdCAqIGMxLnggKyAzICogbXQgKiB0ICogdCAqIGMyLnggKyB0ICogdCAqIHQgKiBiLngsXG4gICAgICB5OiBtdCAqIG10ICogbXQgKiBhLnkgKyAzICogbXQgKiBtdCAqIHQgKiBjMS55ICsgMyAqIG10ICogdCAqIHQgKiBjMi55ICsgdCAqIHQgKiB0ICogYi55LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGRyYXdCcmFuY2goXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgZnJvbTogVmVjMixcbiAgICB0bzogVmVjMixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGxpbmVXaWR0aDogbnVtYmVyLFxuICAgIGRhc2hlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWlkWSA9IChmcm9tLnkgKyB0by55KSAqIDAuNTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBsaW5lV2lkdGg7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGlmIChkYXNoZWQpIHtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgIH1cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhmcm9tLngsIGZyb20ueSk7XG4gICAgY3R4LmJlemllckN1cnZlVG8oZnJvbS54LCBtaWRZLCB0by54LCBtaWRZLCB0by54LCB0by55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBUcnVzcyBqb2ludCBwaW5zXG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGZyb20ueCwgZnJvbS55LCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NvY2tldEhhbG8oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcG9zOiBWZWMyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgX2xhYmVsOiBzdHJpbmcsXG4gICAgYWN0aXZlOiBib29sZWFuLFxuICAgIGF0dGFjaGVkOiBib29sZWFuLFxuICAgIGNvbXBhY3Q6IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogNC41KTtcbiAgICBjb25zdCByeCA9IChjb21wYWN0ID8gNTggOiA3MCkgKyAoYWN0aXZlID8gNiA6IHB1bHNlICogNCk7XG4gICAgY29uc3QgcnkgPSAoY29tcGFjdCA/IDI5IDogMzQpICsgKGFjdGl2ZSA/IDQgOiBwdWxzZSAqIDMpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhY3RpdmUgPyAwLjk1IDogYXR0YWNoZWQgPyAwLjQ1IDogMC40NSArIHB1bHNlICogMC4zNTtcbiAgICBjdHgubGluZVdpZHRoID0gYWN0aXZlID8gMyA6IDI7XG4gICAgY3R4LnNldExpbmVEYXNoKGFjdGl2ZSA/IFtdIDogWzYsIDVdKTtcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCBwb3MueCAtIHJ4LCBwb3MueSAtIHJ5LCByeCAqIDIsIHJ5ICogMiwgMTgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGlmIChhY3RpdmUpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMTI7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Tm9kZVBpbGwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcG9zOiBWZWMyLFxuICAgIHRhZzogc3RyaW5nLFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBzdHJva2VDb2xvcjogc3RyaW5nLFxuICAgIGZpbGxDb2xvcjogc3RyaW5nLFxuICAgIGVtcGhhc2l6ZWQ6IGJvb2xlYW4sXG4gICAgY29tcGFjdDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCB0YWdGb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMSA6IDEyfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGNvbnN0IGJvZHlGb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMiA6IDE0fXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWZgO1xuXG4gICAgY3R4LmZvbnQgPSBib2R5Rm9udDtcbiAgICBjb25zdCB0ZXh0VyA9IGN0eC5tZWFzdXJlVGV4dCh0ZXh0KS53aWR0aDtcbiAgICBjb25zdCBwYWRYID0gY29tcGFjdCA/IDE0IDogMTg7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KGNvbXBhY3QgPyA4NCA6IDEwNCwgdGV4dFcgKyBwYWRYICogMiArIDI4KTtcbiAgICBjb25zdCBoID0gY29tcGFjdCA/IDM4IDogNDQ7XG5cbiAgICBjb25zdCBzY2FsZSA9IGVtcGhhc2l6ZWQgJiYgdGhpcy5zbmFwUHVsc2UgPiAwID8gMSArIHRoaXMuc25hcFB1bHNlICogMC4wOCA6IDE7XG4gICAgY3R4LnRyYW5zbGF0ZShwb3MueCwgcG9zLnkpO1xuICAgIGN0eC5zY2FsZShzY2FsZSwgc2NhbGUpO1xuXG4gICAgLy8gU2hhZG93XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuMTApJztcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCAtdyAvIDIsIC1oIC8gMiArIDMsIHcsIGgsIDE0KTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gUGlsbCBib2R5XG4gICAgY3R4LmZpbGxTdHlsZSA9IGZpbGxDb2xvcjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2VDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gZW1waGFzaXplZCA/IDMgOiAyO1xuICAgIHRoaXMucm91bmRSZWN0UGF0aChjdHgsIC13IC8gMiwgLWggLyAyLCB3LCBoLCAxNCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBUYWcgYmFkZ2Ugb24gbGVmdFxuICAgIGNvbnN0IGJhZGdlVyA9IHRhZy5sZW5ndGggPiAyID8gMzIgOiAyODtcbiAgICBjb25zdCBiYWRnZUggPSBoIC0gMTA7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgIHRoaXMucm91bmRSZWN0UGF0aChjdHgsIC13IC8gMiArIDUsIC1iYWRnZUggLyAyLCBiYWRnZVcsIGJhZGdlSCwgOSk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgY3R4LmZvbnQgPSB0YWdGb250O1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRhZywgLXcgLyAyICsgNSArIGJhZGdlVyAvIDIsIDEpO1xuXG4gICAgLy8gTm9kZSBsYWJlbCB0ZXh0XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMEYxNzJBJztcbiAgICBjdHguZm9udCA9IGJvZHlGb250O1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRleHQsIGJhZGdlVyAvIDIgKyAyLCAxKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdNb2RpZmllckNhcmQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGx2bDogUHV6emxlTGV2ZWwsIGNvbXBhY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5tb2RTaXplLng7XG4gICAgY29uc3QgaCA9IHRoaXMubW9kU2l6ZS55O1xuICAgIGNvbnN0IGhvdmVyTGlmdCA9IHRoaXMuZHJhZ2dpbmcgPyAtNCA6IE1hdGguc2luKHRoaXMudGltZSAqIDMuMikgKiAodGhpcy5hdHRhY2hlZFRvID8gMCA6IDIuNSk7XG4gICAgY29uc3Qgc2NhbGUgPSB0aGlzLmRyYWdnaW5nID8gMS4wNiA6IDEgKyB0aGlzLnNuYXBQdWxzZSAqIDAuMDc7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUodGhpcy5tb2RQb3MueCwgdGhpcy5tb2RQb3MueSArIGhvdmVyTGlmdCk7XG4gICAgY3R4LnNjYWxlKHNjYWxlLCBzY2FsZSk7XG5cbiAgICAvLyBEcm9wIHNoYWRvd1xuICAgIGN0eC5maWxsU3R5bGUgPSB0aGlzLmRyYWdnaW5nID8gJ3JnYmEoMjE3LCAxMTksIDYsIDAuMjgpJyA6ICdyZ2JhKDE1LCAyMywgNDIsIDAuMTYpJztcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCAtdyAvIDIsIC1oIC8gMiArICh0aGlzLmRyYWdnaW5nID8gOCA6IDQpLCB3LCBoLCAxNik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFdhcm0gQW1iZXIgY2FyZCBmaWxsXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAtaCAvIDIsIDAsIGggLyAyKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnI0ZFRjNDNycpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjRkRFNjhBJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5zZWxlY3RlZCB8fCB0aGlzLmRyYWdnaW5nID8gJyNCNDUzMDknIDogJyNEOTc3MDYnO1xuICAgIGN0eC5saW5lV2lkdGggPSB0aGlzLnNlbGVjdGVkIHx8IHRoaXMuZHJhZ2dpbmcgPyAzLjUgOiAyLjU7XG4gICAgdGhpcy5yb3VuZFJlY3RQYXRoKGN0eCwgLXcgLyAyLCAtaCAvIDIsIHcsIGgsIDE2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRhZyBwaWxsXG4gICAgY29uc3QgdGFnID0gbHZsLm1vZGlmaWVyVGFnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0Q5NzcwNic7XG4gICAgdGhpcy5yb3VuZFJlY3RQYXRoKGN0eCwgLXcgLyAyICsgOCwgLWggLyAyICsgOSwgMzIsIGggLSAxOCwgOSk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDExIDogMTJ9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQodGFnLCAtdyAvIDIgKyAyNCwgMSk7XG5cbiAgICAvLyBNb2RpZmllciBwaHJhc2UgdGV4dFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzc4MzUwRic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEzIDogMTV9cHggXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoYFwiJHtsdmwubW9kaWZpZXJUZXh0fVwiYCwgMTQsIDEpO1xuXG4gICAgLy8gR3JpcCBkb3RzIG9uIHJpZ2h0XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE4MCwgODMsIDksIDAuNDUpJztcbiAgICBmb3IgKGxldCByb3cgPSAtMTsgcm93IDw9IDE7IHJvdysrKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHcgLyAyIC0gMTIsIHJvdyAqIDcsIDEuOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3RQYXRoKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJyID0gTWF0aC5taW4ociwgdyAvIDIsIGggLyAyKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcnIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCBycik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHJyKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHJyKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHJyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENPTkNFUFRTLCBQVVpaTEVfTEVWRUxTIH0gZnJvbSAnLi9kYXRhL3B1enpsZXMnO1xuaW1wb3J0IHsgYmluZEF1dG9TYXZlLCBERUZBVUxUX1BST0dSRVNTLCBoeWRyYXRlUHJvZ3Jlc3MsIHBlcnNpc3RQcm9ncmVzcyB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBTeW50YXhUcmVlQ2FudmFzIH0gZnJvbSAnLi90cmVlUmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBBdHRhY2htZW50VGFyZ2V0LFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUHV6emxlTGV2ZWwsXG4gIFNhdmVkUHJvZ3Jlc3MsXG4gIFNjcmVlblN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFR1dG9yaWFsU3RlcFNwZWMge1xuICBiYWRnZTogc3RyaW5nO1xuICB0ZXh0OiBzdHJpbmc7XG4gIGhpZ2hsaWdodDogQXR0YWNobWVudFRhcmdldCB8IG51bGw7XG4gIHJlcXVpcmVzVGFyZ2V0PzogQXR0YWNobWVudFRhcmdldDtcbiAgc2hvd05leHRCdG46IGJvb2xlYW47XG59XG5cbmNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBTcGVjW10gPSBbXG4gIHtcbiAgICBiYWRnZTogJ1RVVE9SSUFMIDEvNCcsXG4gICAgdGV4dDogJ1dlbGNvbWUsIFN5bnRhY3RpY2lhbiEgT25lIHNlbnRlbmNlIGNhbiBoaWRlIFRXTyBtZWFuaW5ncy4gTG9vayBhdCB0aGUgaGlnaGxpZ2h0ZWQgcGhyYXNlIFwid2l0aCB0aGUgdGVsZXNjb3BlXCJcdTIwMTR3aGVyZSBpdCBob29rcyBvbnRvIHRoZSB0cmVlIGNoYW5nZXMgdGhlIHN0b3J5IScsXG4gICAgaGlnaGxpZ2h0OiBudWxsLFxuICAgIHNob3dOZXh0QnRuOiB0cnVlLFxuICB9LFxuICB7XG4gICAgYmFkZ2U6ICdUVVRPUklBTCAyLzQnLFxuICAgIHRleHQ6ICdUcnkgaXQhIERyYWcgdGhlIGFtYmVyIGJyYW5jaCBvbnRvIHRoZSB0ZWFsIFZQIChWZXJiIFBocmFzZSkgbm9kZVx1MjAxNG9yIHRhcCBWUFx1MjAxNHRvIHNob3cgdGhhdCBZT1UgdXNlZCB0aGUgdGVsZXNjb3BlIHRvIHNlZSEnLFxuICAgIGhpZ2hsaWdodDogJ1ZQJyxcbiAgICByZXF1aXJlc1RhcmdldDogJ1ZQJyxcbiAgICBzaG93TmV4dEJ0bjogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBiYWRnZTogJ1RVVE9SSUFMIDMvNCcsXG4gICAgdGV4dDogJ1dob2EsIHRoZSBjYXJ0b29uIGZsaXBwZWQhIEhvb2tpbmcgdG8gVlAgY2hhbmdlZCBIT1cgdGhlIGFjdGlvbiBoYXBwZW5lZC4gTm93IGRyYWcgb3IgdGFwIHRoZSBibHVlIE5QIChOb3VuIFBocmFzZSkgbm9kZSB0byBnaXZlIHRoZSB0ZWxlc2NvcGUgdG8gdGhlIGFzdHJvbm9tZXIhJyxcbiAgICBoaWdobGlnaHQ6ICdOUCcsXG4gICAgcmVxdWlyZXNUYXJnZXQ6ICdOUCcsXG4gICAgc2hvd05leHRCdG46IGZhbHNlLFxuICB9LFxuICB7XG4gICAgYmFkZ2U6ICdUVVRPUklBTCA0LzQnLFxuICAgIHRleHQ6ICdCcmlsbGlhbnQhIFlvdSB1bmxvY2tlZCBib3RoIG1lYW5pbmdzIGFuZCBlYXJuZWQgeW91ciBmaXJzdCBzdGlja2VyLiBFdmVyeSBwdXp6bGUgd29ya3MganVzdCBsaWtlIHRoaXNcdTIwMTRoYXZlIGZ1biB1bnRhbmdsaW5nIScsXG4gICAgaGlnaGxpZ2h0OiBudWxsLFxuICAgIHNob3dOZXh0QnRuOiB0cnVlLFxuICB9LFxuXTtcblxuY2xhc3MgQW1iaWd1aXR5VHJlZUdhbWUge1xuICBwcml2YXRlIGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICBwcml2YXRlIHRyZWVDYW52YXM6IFN5bnRheFRyZWVDYW52YXM7XG4gIHByaXZhdGUgcHJvZ3Jlc3M6IFNhdmVkUHJvZ3Jlc3MgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9QUk9HUkVTUyk7XG5cbiAgLy8gUnVudGltZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBhdHRhY2hlZFRvOiBBdHRhY2htZW50VGFyZ2V0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZGlzY292ZXJlZFRhcmdldHM6IEF0dGFjaG1lbnRUYXJnZXRbXSA9IFtdO1xuICBwcml2YXRlIHRpbWVyUmVtYWluaW5nID0gNDU7XG4gIHByaXZhdGUgaW5HcmFjZVBlcmlvZCA9IGZhbHNlO1xuICBwcml2YXRlIGVhcm5lZEJvbnVzVGhpc0xldmVsID0gZmFsc2U7XG5cbiAgLy8gTW9kYWxzICYgdHV0b3JpYWxcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAtMTsgLy8gLTEgPSBpbmFjdGl2ZSwgMC4uMyA9IGFjdGl2ZSBzdGVwXG4gIHByaXZhdGUgY29uY2VwdFF1ZXVlOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZUNvbmNlcHRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGV2ZWxDb21wbGV0ZU1vZGFsID0gZmFsc2U7XG4gIHByaXZhdGUgc3RpY2tlckJvb2tPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG5cbiAgLy8gVGl0bGUgcHJldmlldyBhbmltYXRpb24gdGltZXJcbiAgcHJpdmF0ZSB0aXRsZVByZXZpZXdDbG9jayA9IDA7XG4gIHByaXZhdGUgdGl0bGVQcmV2aWV3VGFyZ2V0OiBBdHRhY2htZW50VGFyZ2V0ID0gJ1ZQJztcblxuICAvLyBHYW1lIGxvb3BcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRpbWVzdGFtcCA9IDA7XG4gIHByaXZhdGUgbGFzdEdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgcHJpdmF0ZSBmbGlwVGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBlbEFwcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRMZXZlbE51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbnVtJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRMZXZlbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaW1lckJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aW1lci1ib3gnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRpbWVyTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZXItbGFiZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRpbWVyVmFsdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZXItdmFsdWUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRpbWVyRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aW1lci1maWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIaW50Q291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhpbnQtY291bnQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN0aWNrZXJDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RpY2tlci1jb3VudCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxTZW50ZW5jZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VudGVuY2UtdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsR29hbFN0ZXBQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvYWwtc3RlcC1waWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEb3RWUCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkb3QtdnAnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbERvdE5QID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvdC1ucCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsR29hbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvYWwtdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEdvYWxRdWVzdGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnb2FsLXF1ZXN0aW9uJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbENhcnRvb25DYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcnRvb24tY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ2FydG9vbkltZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJ0b29uLWltZycpIGFzIEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDYXJ0b29uVmVpbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJ0b29uLXVuYXR0YWNoZWQtdmVpbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ2FydG9vblRhZ0JhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcnRvb24tdGFnLWJhZGdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDYXJ0b29uQ2FwdGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJ0b29uLWNhcHRpb24nKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGVsSGludEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LWJhbm5lcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSGludFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC10ZXh0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5BdHRhY2hWUCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYXR0YWNoLXZwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5BdHRhY2hOUCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYXR0YWNoLW5wJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb250cm9sc05vdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMtbm90ZScpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxUdXRvcmlhbENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0b3JpYWxCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1zdGVwLWJhZGdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXRvcmlhbFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuVHV0b3JpYWxOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXRvcmlhbC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbENvbmNlcHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGFnJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdERlZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWRlZicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdEV4YW1wbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1leGFtcGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0VGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGlwJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbENvbXBsZXRlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtbW9kYWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbXBsZXRlUmliYm9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXJpYmJvbicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29tcGxldGVUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29tcGxldGVTdGlja2VySW1nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXN0aWNrZXItaW1nJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbXBsZXRlU3RpY2tlck5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtc3RpY2tlci1uYW1lJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb21wbGV0ZVN0aWNrZXJTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtc3RpY2tlci1zdWInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbXBsZXRlQm9udXNCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1ib251cy1iYWRnZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29tcGxldGVDb250ZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWNvbnRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJld3JpdGVWUCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXdyaXRlLXZwJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSZXdyaXRlTlAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmV3cml0ZS1ucCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuTmV4dExldmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWxldmVsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFN0aWNrZXJNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGlja2VyLW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdGlja2VyR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGlja2VyLWdyaWQnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGVsR2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsR2xvc3NhcnlMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGVsVmljdG9yeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxWaWN0b3J5U3RpY2tlclN0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc3RpY2tlci1zdHJpcCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVmljdG9yeVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZpY3RvcnlTdGlja2VycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LXN0aWNrZXJzJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyZWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy50cmVlQ2FudmFzID0gbmV3IFN5bnRheFRyZWVDYW52YXMoY2FudmFzLCB7XG4gICAgICBvbkF0dGFjaDogKHRhcmdldCkgPT4gdGhpcy5oYW5kbGVBdHRhY2godGFyZ2V0KSxcbiAgICAgIG9uUGlja3VwOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UGlja3VwKCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5hZGFwdENvbnRyb2xzQ29weSgpO1xuICAgIHRoaXMuYmluZFVJKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayBmb250c1xuICAgIH1cblxuICAgIHRoaXMucHJvZ3Jlc3MgPSBhd2FpdCBoeWRyYXRlUHJvZ3Jlc3MoUFVaWkxFX0xFVkVMUy5sZW5ndGggLSAxKTtcbiAgICB0aGlzLnNjb3JlID0gdGhpcy5wcm9ncmVzcy5iZXN0U2NvcmU7XG4gICAgYmluZEF1dG9TYXZlKCgpID0+IHRoaXMucHJvZ3Jlc3MpO1xuXG4gICAgdGhpcy50cmVlQ2FudmFzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnRyZWVDYW52YXMucmVzaXplKCkpO1xuXG4gICAgLy8gUHJlbG9hZCBMZXZlbCAxIGluIGxpdmUgcHJldmlldyBiZWhpbmQgdGhlIHRpdGxlIGNhcmRcbiAgICB0aGlzLnNldHVwVGl0bGVQcmV2aWV3KCk7XG4gICAgdGhpcy51cGRhdGVNdXRlSWNvbigpO1xuXG4gICAgdGhpcy5sYXN0VGltZXN0YW1wID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodHMpID0+IHRoaXMubG9vcCh0cykpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGFwdENvbnRyb2xzQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMuZWxDb250cm9sc05vdGUudGV4dENvbnRlbnQgPSAnRHJhZyB0aGUgYW1iZXIgYnJhbmNoIG9yIHRhcCBWUCAvIE5QIG5vZGVzISc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50TGV2ZWwoKTogUHV6emxlTGV2ZWwge1xuICAgIHJldHVybiBQVVpaTEVfTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0gPz8gUFVaWkxFX0xFVkVMU1swXTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudEdvYWxUYXJnZXQoKTogQXR0YWNobWVudFRhcmdldCB8IG51bGwge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgZm9yIChjb25zdCB0YXJnZXQgb2YgbHZsLmdvYWxPcmRlcikge1xuICAgICAgaWYgKCF0aGlzLmRpc2NvdmVyZWRUYXJnZXRzLmluY2x1ZGVzKHRhcmdldCkpIHtcbiAgICAgICAgcmV0dXJuIHRhcmdldDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHN5bmNPdmVybGF5Q2xhc3NlcygpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlID0gdGhpcy5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3QgaGFzTW9kYWwgPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHxcbiAgICAgIHRoaXMubGV2ZWxDb21wbGV0ZU1vZGFsIHx8XG4gICAgICB0aGlzLmFjdGl2ZUNvbmNlcHRJZCAhPT0gbnVsbCB8fFxuICAgICAgdGhpcy5zdGlja2VyQm9va09wZW4gfHxcbiAgICAgIHRoaXMuZ2xvc3NhcnlPcGVuO1xuICAgIHRoaXMuZWxBcHAuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtdGl0bGUnLCBpc1RpdGxlKTtcbiAgICB0aGlzLmVsQXBwLmNsYXNzTGlzdC50b2dnbGUoJ2hhcy1tb2RhbCcsIGhhc01vZGFsKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBUaXRsZVByZXZpZXcoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEh1ZEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50cmVlQ2FudmFzLnNldEludGVyYWN0aXZlKGZhbHNlKTtcbiAgICB0aGlzLnN5bmNPdmVybGF5Q2xhc3NlcygpO1xuXG4gICAgY29uc3QgbHZsID0gUFVaWkxFX0xFVkVMU1swXTtcbiAgICB0aGlzLnRpdGxlUHJldmlld1RhcmdldCA9ICdWUCc7XG4gICAgdGhpcy50cmVlQ2FudmFzLnNldExldmVsKGx2bCwgJ1ZQJywgJ1ZQJyk7XG4gICAgdGhpcy5yZW5kZXJTZW50ZW5jZShsdmwpO1xuICAgIHRoaXMucmVuZGVyQ2FydG9vbihsdmwsICdWUCcsIGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlckdvYWxDYXJkKGx2bCk7XG4gIH1cblxuICBzdGFydFBsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRyZWVDYW52YXMuc2V0SW50ZXJhY3RpdmUodHJ1ZSk7XG4gICAgdGhpcy5zeW5jT3ZlcmxheUNsYXNzZXMoKTtcblxuICAgIGNvbnN0IHN0YXJ0SWR4ID0gdGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRMZXZlbHMubGVuZ3RoID49IFBVWlpMRV9MRVZFTFMubGVuZ3RoXG4gICAgICA/IDBcbiAgICAgIDogTWF0aC5taW4odGhpcy5wcm9ncmVzcy51bmxvY2tlZExldmVsSW5kZXgsIFBVWlpMRV9MRVZFTFMubGVuZ3RoIC0gMSk7XG4gICAgdGhpcy5sb2FkTGV2ZWwoc3RhcnRJZHgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLnRyZWVDYW52YXMucmVzaXplKCkpO1xuICB9XG5cbiAgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmxldmVsSW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihQVVpaTEVfTEVWRUxTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICB0aGlzLmF0dGFjaGVkVG8gPSBudWxsO1xuICAgIHRoaXMuZGlzY292ZXJlZFRhcmdldHMgPSBbXTtcbiAgICB0aGlzLnRpbWVyUmVtYWluaW5nID0gbHZsLnRpbWVyU2Vjb25kcztcbiAgICB0aGlzLmluR3JhY2VQZXJpb2QgPSBmYWxzZTtcbiAgICB0aGlzLmVhcm5lZEJvbnVzVGhpc0xldmVsID0gZmFsc2U7XG4gICAgdGhpcy5sZXZlbENvbXBsZXRlTW9kYWwgPSBmYWxzZTtcbiAgICB0aGlzLmVsQ29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsSGludEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMudHJlZUNhbnZhcy5zZXRMZXZlbChsdmwsIG51bGwsIHRoaXMuZ2V0Q3VycmVudEdvYWxUYXJnZXQoKSk7XG4gICAgdGhpcy50cmVlQ2FudmFzLnNldEhpZ2hsaWdodFNvY2tldChudWxsKTtcbiAgICB0aGlzLnJlbmRlclNlbnRlbmNlKGx2bCk7XG4gICAgdGhpcy5yZW5kZXJDYXJ0b29uKGx2bCwgbnVsbCwgZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyR29hbENhcmQobHZsKTtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgIHRoaXMudXBkYXRlUXVpY2tCdXR0b25zKCk7XG5cbiAgICAvLyBRdWV1ZSBjb25jZXB0IHBvcC11cHMgZm9yIGNvbmNlcHRzIG5vdCB5ZXQgc2VlblxuICAgIHRoaXMuY29uY2VwdFF1ZXVlID0gbHZsLmludHJvQ29uY2VwdElkcy5maWx0ZXIoKGlkKSA9PiAhdGhpcy5wcm9ncmVzcy5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpKTtcblxuICAgIC8vIExldmVsIDEgaW50ZXJhY3RpdmUgdHV0b3JpYWwgaWYgbm90IHlldCBjb21wbGV0ZWRcbiAgICBpZiAodGhpcy5sZXZlbEluZGV4ID09PSAwICYmICF0aGlzLnByb2dyZXNzLnR1dG9yaWFsQ29tcGxldGVkKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5mbHVzaENvbmNlcHRRdWV1ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2VudGVuY2UobHZsOiBQdXp6bGVMZXZlbCk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IGx2bC5zZW50ZW5jZS50b0xvd2VyQ2FzZSgpLmluZGV4T2YobHZsLm1vZGlmaWVyVGV4dC50b0xvd2VyQ2FzZSgpKTtcbiAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgIGNvbnN0IGJlZm9yZSA9IGx2bC5zZW50ZW5jZS5zbGljZSgwLCBpZHgpO1xuICAgICAgY29uc3QgbWF0Y2ggPSBsdmwuc2VudGVuY2Uuc2xpY2UoaWR4LCBpZHggKyBsdmwubW9kaWZpZXJUZXh0Lmxlbmd0aCk7XG4gICAgICBjb25zdCBhZnRlciA9IGx2bC5zZW50ZW5jZS5zbGljZShpZHggKyBsdmwubW9kaWZpZXJUZXh0Lmxlbmd0aCk7XG4gICAgICB0aGlzLmVsU2VudGVuY2VUZXh0LmlubmVySFRNTCA9IGAke3RoaXMuZXNjYXBlSHRtbChiZWZvcmUpfTxzcGFuIGNsYXNzPVwiaGwtbW9kXCI+JHt0aGlzLmVzY2FwZUh0bWwobWF0Y2gpfTwvc3Bhbj4ke3RoaXMuZXNjYXBlSHRtbChhZnRlcil9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFNlbnRlbmNlVGV4dC50ZXh0Q29udGVudCA9IGx2bC5zZW50ZW5jZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVzY2FwZUh0bWwoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIHJldHVybiBzdHIucmVwbGFjZSgvWyY8PlwiJ10vZywgKGNoKSA9PiB7XG4gICAgICBzd2l0Y2ggKGNoKSB7XG4gICAgICAgIGNhc2UgJyYnOlxuICAgICAgICAgIHJldHVybiAnJmFtcDsnO1xuICAgICAgICBjYXNlICc8JzpcbiAgICAgICAgICByZXR1cm4gJyZsdDsnO1xuICAgICAgICBjYXNlICc+JzpcbiAgICAgICAgICByZXR1cm4gJyZndDsnO1xuICAgICAgICBjYXNlICdcIic6XG4gICAgICAgICAgcmV0dXJuICcmcXVvdDsnO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIHJldHVybiAnJiMzOTsnO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHb2FsQ2FyZChsdmw6IFB1enpsZUxldmVsKTogdm9pZCB7XG4gICAgY29uc3QgZ29hbFRhcmdldCA9IHRoaXMuZ2V0Q3VycmVudEdvYWxUYXJnZXQoKTtcbiAgICBjb25zdCBkb25lQ291bnQgPSB0aGlzLmRpc2NvdmVyZWRUYXJnZXRzLmxlbmd0aDtcblxuICAgIHRoaXMuZWxEb3RWUC5jbGFzc05hbWUgPSBgZ29hbC1kb3Qke3RoaXMuZGlzY292ZXJlZFRhcmdldHMuaW5jbHVkZXMoJ1ZQJykgPyAnIGRvbmUtdnAnIDogJyd9YDtcbiAgICB0aGlzLmVsRG90TlAuY2xhc3NOYW1lID0gYGdvYWwtZG90JHt0aGlzLmRpc2NvdmVyZWRUYXJnZXRzLmluY2x1ZGVzKCdOUCcpID8gJyBkb25lLW5wJyA6ICcnfWA7XG5cbiAgICBpZiAoZ29hbFRhcmdldCkge1xuICAgICAgY29uc3Qgc3BlYyA9IGx2bC5tZWFuaW5nc1tnb2FsVGFyZ2V0XTtcbiAgICAgIHRoaXMuZWxHb2FsU3RlcFBpbGwudGV4dENvbnRlbnQgPSBgR09BTCAke2RvbmVDb3VudCArIDF9IE9GIDJgO1xuICAgICAgdGhpcy5lbEdvYWxUaXRsZS50ZXh0Q29udGVudCA9IHNwZWMucHJvbXB0VGl0bGU7XG4gICAgICB0aGlzLmVsR29hbFF1ZXN0aW9uLnRleHRDb250ZW50ID0gc3BlYy5wcm9tcHRRdWVzdGlvbjtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbEdvYWxTdGVwUGlsbC50ZXh0Q29udGVudCA9ICdCT1RIIEZPVU5EISc7XG4gICAgICB0aGlzLmVsR29hbFRpdGxlLnRleHRDb250ZW50ID0gJ0V2ZXJ5IG1lYW5pbmcgdW50YW5nbGVkISc7XG4gICAgICB0aGlzLmVsR29hbFF1ZXN0aW9uLnRleHRDb250ZW50ID0gJ1RhcCBWUCBvciBOUCBhbnl0aW1lIHRvIHdhdGNoIHRoZSBjYXJ0b29uIGZsaXAgYmFjayBhbmQgZm9ydGguJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNhcnRvb24obHZsOiBQdXp6bGVMZXZlbCwgdGFyZ2V0OiBBdHRhY2htZW50VGFyZ2V0IHwgbnVsbCwgYW5pbWF0ZUZsaXA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRhcmdldCkge1xuICAgICAgLy8gU2hvdyBuZXV0cmFsIGJsdXJyZWQgcHJldmlldyBvZiBmaXJzdCBtZWFuaW5nXG4gICAgICB0aGlzLmVsQ2FydG9vbkltZy5zcmMgPSBsdmwubWVhbmluZ3NbbHZsLmdvYWxPcmRlclswXV0uc2NlbmVJbWFnZTtcbiAgICAgIHRoaXMuZWxDYXJ0b29uVmVpbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxDYXJ0b29uVGFnQmFkZ2UudGV4dENvbnRlbnQgPSAnVU5BVFRBQ0hFRCc7XG4gICAgICB0aGlzLmVsQ2FydG9vblRhZ0JhZGdlLmNsYXNzTmFtZSA9ICdjYXJ0b29uLXRhZy1iYWRnZSB0YWctbm9uZSc7XG4gICAgICB0aGlzLmVsQ2FydG9vbkNhcHRpb24udGV4dENvbnRlbnQgPSBgQXR0YWNoIFwiJHtsdmwubW9kaWZpZXJUZXh0fVwiIHRvIFZQIG9yIE5QIHRvIGZsaXAgdGhlIGNhcnRvb24gbGl2ZSFgO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHNwZWMgPSBsdmwubWVhbmluZ3NbdGFyZ2V0XTtcbiAgICB0aGlzLmVsQ2FydG9vblZlaWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbENhcnRvb25UYWdCYWRnZS50ZXh0Q29udGVudCA9IHRhcmdldCA9PT0gJ1ZQJyA/ICdWUCBNRUFOSU5HIChBQ1RJT04pJyA6ICdOUCBNRUFOSU5HIChUSElORyknO1xuICAgIHRoaXMuZWxDYXJ0b29uVGFnQmFkZ2UuY2xhc3NOYW1lID0gYGNhcnRvb24tdGFnLWJhZGdlICR7dGFyZ2V0ID09PSAnVlAnID8gJ3RhZy12cCcgOiAndGFnLW5wJ31gO1xuICAgIHRoaXMuZWxDYXJ0b29uQ2FwdGlvbi50ZXh0Q29udGVudCA9IHNwZWMuc2NlbmVDYXB0aW9uO1xuXG4gICAgaWYgKGFuaW1hdGVGbGlwKSB7XG4gICAgICB0aGlzLmVsQ2FydG9vbkNhcmQuY2xhc3NMaXN0LmFkZCgnZmxpcHBpbmcnKTtcbiAgICAgIGlmICh0aGlzLmZsaXBUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5mbGlwVGltZW91dCk7XG4gICAgICB9XG4gICAgICB0aGlzLmZsaXBUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICB0aGlzLmVsQ2FydG9vbkltZy5zcmMgPSBzcGVjLnNjZW5lSW1hZ2U7XG4gICAgICAgIHRoaXMuZWxDYXJ0b29uQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdmbGlwcGluZycpO1xuICAgICAgICB0aGlzLmZsaXBUaW1lb3V0ID0gbnVsbDtcbiAgICAgIH0sIDEzMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxDYXJ0b29uSW1nLnNyYyA9IHNwZWMuc2NlbmVJbWFnZTtcbiAgICAgIHRoaXMuZWxDYXJ0b29uQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdmbGlwcGluZycpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgdGhpcy5lbEh1ZExldmVsTnVtLnRleHRDb250ZW50ID0gYExWTCAke2x2bC5pZH0vJHtQVVpaTEVfTEVWRUxTLmxlbmd0aH1gO1xuICAgIHRoaXMuZWxIdWRMZXZlbFRpdGxlLnRleHRDb250ZW50ID0gbHZsLnRpdGxlO1xuICAgIHRoaXMuZWxIdWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmVsSGludENvdW50LnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMucHJvZ3Jlc3MuYm9udXNIaW50cyk7XG4gICAgdGhpcy5lbFN0aWNrZXJDb3VudC50ZXh0Q29udGVudCA9IGAke3RoaXMucHJvZ3Jlc3MuZWFybmVkU3RpY2tlcnMubGVuZ3RofS8ke1BVWlpMRV9MRVZFTFMubGVuZ3RofWA7XG4gICAgdGhpcy5yZW5kZXJUaW1lcigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaW1lcigpOiB2b2lkIHtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIGlmICh0aGlzLmluR3JhY2VQZXJpb2QpIHtcbiAgICAgIHRoaXMuZWxUaW1lckJveC5jbGFzc0xpc3QuYWRkKCdncmFjZScpO1xuICAgICAgdGhpcy5lbFRpbWVyTGFiZWwudGV4dENvbnRlbnQgPSAnR1JBQ0UgVElNRSc7XG4gICAgICB0aGlzLmVsVGltZXJWYWx1ZS50ZXh0Q29udGVudCA9ICdOTyBQRU5BTFRZJztcbiAgICAgIHRoaXMuZWxUaW1lckZpbGwuc3R5bGUud2lkdGggPSAnMTAwJSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxUaW1lckJveC5jbGFzc0xpc3QucmVtb3ZlKCdncmFjZScpO1xuICAgICAgdGhpcy5lbFRpbWVyTGFiZWwudGV4dENvbnRlbnQgPSAnQk9OVVMgSElOVCc7XG4gICAgICBjb25zdCBzZWNzID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMudGltZXJSZW1haW5pbmcpKTtcbiAgICAgIGNvbnN0IG0gPSBNYXRoLmZsb29yKHNlY3MgLyA2MCk7XG4gICAgICBjb25zdCBzID0gc2VjcyAlIDYwO1xuICAgICAgdGhpcy5lbFRpbWVyVmFsdWUudGV4dENvbnRlbnQgPSBgJHttfToke3MgPCAxMCA/ICcwJyA6ICcnfSR7c31gO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAodGhpcy50aW1lclJlbWFpbmluZyAvIGx2bC50aW1lclNlY29uZHMpICogMTAwKSk7XG4gICAgICB0aGlzLmVsVGltZXJGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUXVpY2tCdXR0b25zKCk6IHZvaWQge1xuICAgIHRoaXMuZWxCdG5BdHRhY2hWUC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLmF0dGFjaGVkVG8gPT09ICdWUCcpO1xuICAgIHRoaXMuZWxCdG5BdHRhY2hOUC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLmF0dGFjaGVkVG8gPT09ICdOUCcpO1xuICB9XG5cbiAgaGFuZGxlQXR0YWNoKHRhcmdldDogQXR0YWNobWVudFRhcmdldCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlQ29uY2VwdElkIHx8IHRoaXMuc3RpY2tlckJvb2tPcGVuIHx8IHRoaXMuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgY29uc3Qgd2FzU2FtZSA9IHRoaXMuYXR0YWNoZWRUbyA9PT0gdGFyZ2V0O1xuICAgIHRoaXMuYXR0YWNoZWRUbyA9IHRhcmdldDtcblxuICAgIGNvbnN0IGN1cnJlbnRHb2FsID0gdGhpcy5nZXRDdXJyZW50R29hbFRhcmdldCgpO1xuICAgIGNvbnN0IG1hdGNoZWRHb2FsID0gY3VycmVudEdvYWwgPT09IHRhcmdldDtcbiAgICBjb25zdCBpc05ld0Rpc2NvdmVyeSA9ICF0aGlzLmRpc2NvdmVyZWRUYXJnZXRzLmluY2x1ZGVzKHRhcmdldCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlBdHRhY2goKTtcbiAgICBpZiAoIXdhc1NhbWUpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICB9XG5cbiAgICB0aGlzLnRyZWVDYW52YXMuc2V0QXR0YWNobWVudCh0YXJnZXQsIG1hdGNoZWRHb2FsIHx8IGlzTmV3RGlzY292ZXJ5KTtcbiAgICB0aGlzLnJlbmRlckNhcnRvb24obHZsLCB0YXJnZXQsICF3YXNTYW1lKTtcbiAgICB0aGlzLnVwZGF0ZVF1aWNrQnV0dG9ucygpO1xuICAgIHRoaXMuZWxIaW50QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICB0cnkge1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZShtYXRjaGVkR29hbCA/IDE4IDogMTApO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRyYWNrIGRpc2NvdmVyeVxuICAgIGlmIChpc05ld0Rpc2NvdmVyeSkge1xuICAgICAgdGhpcy5kaXNjb3ZlcmVkVGFyZ2V0cy5wdXNoKHRhcmdldCk7XG4gICAgICB0aGlzLnNjb3JlICs9IG1hdGNoZWRHb2FsID8gMTUwIDogMTAwO1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLnByb2dyZXNzLmJlc3RTY29yZSkge1xuICAgICAgICB0aGlzLnByb2dyZXNzLmJlc3RTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB9XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDb3JyZWN0KCk7XG5cbiAgICAgIC8vIEludHJvZHVjZSBWUCAvIE5QIGNvbmNlcHRzIGNsZWFubHkgYWZ0ZXIgZmlyc3QgYXR0YWNobWVudCBvbiBMZXZlbCAxIGlmIHR1dG9yaWFsIGlzIHNraXBwZWRcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gLTEpIHtcbiAgICAgICAgaWYgKHRhcmdldCA9PT0gJ1ZQJyAmJiAhdGhpcy5wcm9ncmVzcy5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ3ZwJykpIHtcbiAgICAgICAgICB0aGlzLmNvbmNlcHRRdWV1ZS5wdXNoKCd2cCcpO1xuICAgICAgICB9IGVsc2UgaWYgKHRhcmdldCA9PT0gJ05QJyAmJiAhdGhpcy5wcm9ncmVzcy5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ25wJykpIHtcbiAgICAgICAgICB0aGlzLmNvbmNlcHRRdWV1ZS5wdXNoKCducCcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy50cmVlQ2FudmFzLnNldEdvYWxUYXJnZXQodGhpcy5nZXRDdXJyZW50R29hbFRhcmdldCgpKTtcbiAgICB0aGlzLnJlbmRlckdvYWxDYXJkKGx2bCk7XG4gICAgdGhpcy5yZW5kZXJIdWQoKTtcblxuICAgIC8vIEFkdmFuY2UgaW50ZXJhY3RpdmUgdHV0b3JpYWwgaWYgd2FpdGluZyBmb3IgdGhpcyB0YXJnZXQgKG9yIGlmIHBsYXllciBlYWdlcmx5IGF0dGFjaGVkIFZQIG9uIHN0ZXAgMClcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPj0gMCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXTtcbiAgICAgIGlmIChzdGVwLnJlcXVpcmVzVGFyZ2V0ID09PSB0YXJnZXQpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXArKztcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiB0YXJnZXQgPT09ICdWUCcpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgYm90aCBtZWFuaW5ncyBkaXNjb3ZlcmVkIVxuICAgIGlmICh0aGlzLmRpc2NvdmVyZWRUYXJnZXRzLmxlbmd0aCA+PSAyICYmICF0aGlzLmxldmVsQ29tcGxldGVNb2RhbCkge1xuICAgICAgLy8gSWYgdHV0b3JpYWwgaXMgc3RpbGwgb24gZmluYWwgY2VsZWJyYXRpb24gc3RlcCwgbGV0IHVzZXIgZGlzbWlzcyBvciBvcGVuIGFmdGVyIGJyaWVmIGRlbGF5XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDMpIHtcbiAgICAgICAgdGhpcy5wcm9ncmVzcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICB0aGlzLmNvbXBsZXRlQ3VycmVudExldmVsKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gLTEpIHtcbiAgICAgIHRoaXMuZmx1c2hDb25jZXB0UXVldWUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlQ3VycmVudExldmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgdGhpcy5sZXZlbENvbXBsZXRlTW9kYWwgPSB0cnVlO1xuICAgIHRoaXMuZWFybmVkQm9udXNUaGlzTGV2ZWwgPSAhdGhpcy5pbkdyYWNlUGVyaW9kO1xuXG4gICAgaWYgKHRoaXMuZWFybmVkQm9udXNUaGlzTGV2ZWwpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MuYm9udXNIaW50cyArPSAxO1xuICAgICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnByb2dyZXNzLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyhsdmwuaWQpKSB7XG4gICAgICB0aGlzLnByb2dyZXNzLmNvbXBsZXRlZExldmVscy5wdXNoKGx2bC5pZCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5wcm9ncmVzcy5lYXJuZWRTdGlja2Vycy5pbmNsdWRlcyhsdmwuc3RpY2tlci5pZCkpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MuZWFybmVkU3RpY2tlcnMucHVzaChsdmwuc3RpY2tlci5pZCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmxldmVsSW5kZXggKyAxID4gdGhpcy5wcm9ncmVzcy51bmxvY2tlZExldmVsSW5kZXggJiYgdGhpcy5sZXZlbEluZGV4ICsgMSA8IFBVWlpMRV9MRVZFTFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnByb2dyZXNzLnVubG9ja2VkTGV2ZWxJbmRleCA9IHRoaXMubGV2ZWxJbmRleCArIDE7XG4gICAgfVxuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5wcm9ncmVzcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MuYmVzdFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICB9XG5cbiAgICAvLyBNYXJrIFZQL05QIGFzIHNlZW4gYWZ0ZXIgY29tcGxldGluZyBMZXZlbCAxXG4gICAgaWYgKGx2bC5pZCA9PT0gMSkge1xuICAgICAgZm9yIChjb25zdCBjaWQgb2YgWydhbWJpZ3VpdHknLCAndnAnLCAnbnAnXSkge1xuICAgICAgICBpZiAoIXRoaXMucHJvZ3Jlc3Muc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGNpZCkpIHtcbiAgICAgICAgICB0aGlzLnByb2dyZXNzLnNlZW5Db25jZXB0cy5wdXNoKGNpZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMucHJvZ3Jlc3MudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgIHRoaXMuZWxUdXRvcmlhbENhcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdm9pZCBwZXJzaXN0UHJvZ3Jlc3ModGhpcy5wcm9ncmVzcyk7XG4gICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICB0aGlzLnRyZWVDYW52YXMuc3Bhd25DZWxlYnJhdGlvbigpO1xuICAgIHRoaXMuYXVkaW8ucGxheVN0aWNrZXIoKTtcblxuICAgIC8vIFBvcHVsYXRlIExldmVsIENvbXBsZXRlIG1vZGFsXG4gICAgdGhpcy5lbENvbXBsZXRlUmliYm9uLnRleHRDb250ZW50ID0gYExFVkVMICR7bHZsLmlkfSBVTlRBTkdMRUQhYDtcbiAgICB0aGlzLmVsQ29tcGxldGVUaXRsZS50ZXh0Q29udGVudCA9IGAke2x2bC50aXRsZX0gXHUyMDE0IENvbXBsZXRlIWA7XG4gICAgdGhpcy5lbENvbXBsZXRlU3RpY2tlckltZy5zcmMgPSBsdmwuc3RpY2tlci5pbWFnZTtcbiAgICB0aGlzLmVsQ29tcGxldGVTdGlja2VyTmFtZS50ZXh0Q29udGVudCA9IGx2bC5zdGlja2VyLm5hbWU7XG4gICAgdGhpcy5lbENvbXBsZXRlU3RpY2tlclN1Yi50ZXh0Q29udGVudCA9IGx2bC5zdGlja2VyLnN1YnRpdGxlO1xuICAgIHRoaXMuZWxDb21wbGV0ZUJvbnVzQmFkZ2UudGV4dENvbnRlbnQgPSB0aGlzLmVhcm5lZEJvbnVzVGhpc0xldmVsXG4gICAgICA/ICdcdTI2QTEgU29sdmVkIGluIHRpbWUhICsxIEJvbnVzIEhpbnQgJiArMTAwIHB0cydcbiAgICAgIDogJ1x1RDgzRFx1REM5QiBDb21wbGV0ZWQgaW4gR3JhY2UgVGltZSBcdTIwMTQgTm8gUGVuYWx0eSEnO1xuICAgIHRoaXMuZWxDb21wbGV0ZUNvbnRleHQudGV4dENvbnRlbnQgPSBsdmwucmVhbFdvcmxkQ29udGV4dDtcbiAgICB0aGlzLmVsUmV3cml0ZVZQLnRleHRDb250ZW50ID0gbHZsLm1lYW5pbmdzLlZQLmNsZWFyUmV3cml0ZTtcbiAgICB0aGlzLmVsUmV3cml0ZU5QLnRleHRDb250ZW50ID0gbHZsLm1lYW5pbmdzLk5QLmNsZWFyUmV3cml0ZTtcbiAgICB0aGlzLmVsQnRuTmV4dExldmVsLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMubGV2ZWxJbmRleCA8IFBVWlpMRV9MRVZFTFMubGVuZ3RoIC0gMSA/ICdOZXh0IFB1enpsZSBcdTIxOTInIDogJ0ZpbmlzaCAmIENlbGVicmF0ZSEgXHVEODNDXHVERkM2JztcblxuICAgIHRoaXMuZWxDb21wbGV0ZU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlRnJvbUNvbXBsZXRlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLmVsQ29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxldmVsQ29tcGxldGVNb2RhbCA9IGZhbHNlO1xuXG4gICAgaWYgKHRoaXMubGV2ZWxJbmRleCA8IFBVWlpMRV9MRVZFTFMubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4ICsgMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2hvd1ZpY3RvcnlTY3JlZW4oKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dWaWN0b3J5U2NyZWVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmVsVmljdG9yeVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZWxWaWN0b3J5U3RpY2tlcnMudGV4dENvbnRlbnQgPSBgJHt0aGlzLnByb2dyZXNzLmVhcm5lZFN0aWNrZXJzLmxlbmd0aH0vJHtQVVpaTEVfTEVWRUxTLmxlbmd0aH1gO1xuICAgIHRoaXMuZWxWaWN0b3J5U3RpY2tlclN0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbHZsIG9mIFBVWlpMRV9MRVZFTFMpIHtcbiAgICAgIGNvbnN0IGltZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2ltZycpO1xuICAgICAgaW1nLnNyYyA9IGx2bC5zdGlja2VyLmltYWdlO1xuICAgICAgaW1nLmFsdCA9IGx2bC5zdGlja2VyLm5hbWU7XG4gICAgICBpbWcudGl0bGUgPSBsdmwuc3RpY2tlci5uYW1lO1xuICAgICAgdGhpcy5lbFZpY3RvcnlTdGlja2VyU3RyaXAuYXBwZW5kQ2hpbGQoaW1nKTtcbiAgICB9XG4gICAgdGhpcy5lbFZpY3RvcnlPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCAwIHx8IHRoaXMudHV0b3JpYWxTdGVwID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy5lbFR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudHJlZUNhbnZhcy5zZXRIaWdobGlnaHRTb2NrZXQobnVsbCk7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy50cmVlQ2FudmFzLnJlc2l6ZSgpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXTtcbiAgICB0aGlzLmVsVHV0b3JpYWxCYWRnZS50ZXh0Q29udGVudCA9IHN0ZXAuYmFkZ2U7XG4gICAgdGhpcy5lbFR1dG9yaWFsVGV4dC50ZXh0Q29udGVudCA9IHN0ZXAudGV4dDtcbiAgICB0aGlzLmVsQnRuVHV0b3JpYWxOZXh0LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzdGVwLnNob3dOZXh0QnRuKTtcbiAgICB0aGlzLmVsVHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudHJlZUNhbnZhcy5zZXRIaWdobGlnaHRTb2NrZXQoc3RlcC5oaWdobGlnaHQpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMudHJlZUNhbnZhcy5yZXNpemUoKSk7XG4gIH1cblxuICBwcml2YXRlIGZsdXNoQ29uY2VwdFF1ZXVlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHRJZCB8fCB0aGlzLmxldmVsQ29tcGxldGVNb2RhbCB8fCB0aGlzLnN0aWNrZXJCb29rT3BlbiB8fCB0aGlzLmdsb3NzYXJ5T3Blbikge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBuZXh0SWQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpO1xuICAgIGlmICghbmV4dElkKSByZXR1cm47XG4gICAgY29uc3QgY29uY2VwdCA9IENPTkNFUFRTW25leHRJZF07XG4gICAgaWYgKCFjb25jZXB0KSByZXR1cm47XG5cbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHRJZCA9IG5leHRJZDtcbiAgICBpZiAoIXRoaXMucHJvZ3Jlc3Muc2VlbkNvbmNlcHRzLmluY2x1ZGVzKG5leHRJZCkpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3Muc2VlbkNvbmNlcHRzLnB1c2gobmV4dElkKTtcbiAgICAgIHZvaWQgcGVyc2lzdFByb2dyZXNzKHRoaXMucHJvZ3Jlc3MpO1xuICAgIH1cblxuICAgIHRoaXMuZWxDb25jZXB0VGFnLnRleHRDb250ZW50ID0gY29uY2VwdC50YWc7XG4gICAgdGhpcy5lbENvbmNlcHRUYWcuc3R5bGUuYmFja2dyb3VuZCA9IGNvbmNlcHQuY29sb3I7XG4gICAgdGhpcy5lbENvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGNvbmNlcHQudGVybTtcbiAgICB0aGlzLmVsQ29uY2VwdERlZi50ZXh0Q29udGVudCA9IGNvbmNlcHQuc2hvcnREZWY7XG4gICAgdGhpcy5lbENvbmNlcHRFeGFtcGxlLnRleHRDb250ZW50ID0gY29uY2VwdC5raWRFeGFtcGxlO1xuICAgIHRoaXMuZWxDb25jZXB0VGlwLnRleHRDb250ZW50ID0gY29uY2VwdC5yZWFsV29ybGRUaXA7XG4gICAgdGhpcy5lbENvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkaXNtaXNzQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5mbHVzaENvbmNlcHRRdWV1ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VySGludCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCBnb2FsID0gdGhpcy5nZXRDdXJyZW50R29hbFRhcmdldCgpID8/IGx2bC5nb2FsT3JkZXJbMF07XG4gICAgY29uc3Qgc3BlYyA9IGx2bC5tZWFuaW5nc1tnb2FsXTtcblxuICAgIGlmICh0aGlzLnByb2dyZXNzLmJvbnVzSGludHMgPiAwKSB7XG4gICAgICB0aGlzLnByb2dyZXNzLmJvbnVzSGludHMgLT0gMTtcbiAgICAgIHZvaWQgcGVyc2lzdFByb2dyZXNzKHRoaXMucHJvZ3Jlc3MpO1xuICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIHRoaXMudHJlZUNhbnZhcy5zZXRIaWdobGlnaHRTb2NrZXQoZ29hbCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbEhpbnRUZXh0LnRleHRDb250ZW50ID0gc3BlYy5oaW50VGV4dDtcbiAgICB0aGlzLmVsSGludEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlIaW50KCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5TdGlja2VyQm9vaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnN0aWNrZXJCb29rT3BlbiA9IHRydWU7XG4gICAgdGhpcy5lbFN0aWNrZXJHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBQVVpaTEVfTEVWRUxTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBsdmwgPSBQVVpaTEVfTEVWRUxTW2ldO1xuICAgICAgY29uc3QgZWFybmVkID0gdGhpcy5wcm9ncmVzcy5lYXJuZWRTdGlja2Vycy5pbmNsdWRlcyhsdmwuc3RpY2tlci5pZCk7XG4gICAgICBjb25zdCB0aWxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICB0aWxlLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIHRpbGUuY2xhc3NOYW1lID0gYHN0aWNrZXItdGlsZSR7ZWFybmVkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgIHRpbGUuaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIHNyYz1cIiR7bHZsLnN0aWNrZXIuaW1hZ2V9XCIgYWx0PVwiJHt0aGlzLmVzY2FwZUh0bWwobHZsLnN0aWNrZXIubmFtZSl9XCIgLz5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0aWNrZXItdGlsZS10aXRsZVwiPiR7ZWFybmVkID8gdGhpcy5lc2NhcGVIdG1sKGx2bC5zdGlja2VyLm5hbWUpIDogJz8/PyBMb2NrZWQnfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RpY2tlci10aWxlLWx2bFwiPkxldmVsICR7bHZsLmlkfTogJHt0aGlzLmVzY2FwZUh0bWwobHZsLnRpdGxlKX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aWxlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlU3RpY2tlckJvb2soKTtcbiAgICAgICAgdGhpcy5lbENvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZWxWaWN0b3J5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgIHRoaXMuZWxIdWRCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMubG9hZExldmVsKGkpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmVsU3RpY2tlckdyaWQuYXBwZW5kQ2hpbGQodGlsZSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbFN0aWNrZXJNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VTdGlja2VyQm9vaygpOiB2b2lkIHtcbiAgICB0aGlzLnN0aWNrZXJCb29rT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZWxTdGlja2VyTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IHRydWU7XG4gICAgdGhpcy5lbEdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3Qga2V5IG9mIE9iamVjdC5rZXlzKENPTkNFUFRTKSkge1xuICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2tleV07XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS10YWdcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtjLmNvbG9yfVwiPiR7dGhpcy5lc2NhcGVIdG1sKGMudGFnKX08L3NwYW4+XG4gICAgICAgICAgPHN0cm9uZz4ke3RoaXMuZXNjYXBlSHRtbChjLnRlcm0pfTwvc3Ryb25nPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHA+JHt0aGlzLmVzY2FwZUh0bWwoYy5zaG9ydERlZil9PC9wPlxuICAgICAgICA8cD48c3Ryb25nPkV4YW1wbGU6PC9zdHJvbmc+ICR7dGhpcy5lc2NhcGVIdG1sKGMua2lkRXhhbXBsZSl9PC9wPlxuICAgICAgYDtcbiAgICAgIHRoaXMuZWxHbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbEdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmVsR2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUljb24oKTogdm9pZCB7XG4gICAgdGhpcy5lbE11dGVCdG4udGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRQbGF5KCkpO1xuXG4gICAgLy8gQWxsb3cgdGFwcGluZyBhbnl3aGVyZSBvbiB0aXRsZSBvdmVybGF5IHRvIHN0YXJ0IGNsZWFubHlcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5lbFRpdGxlT3ZlcmxheSkge1xuICAgICAgICB0aGlzLnN0YXJ0UGxheSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkF0dGFjaFZQLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVBdHRhY2goJ1ZQJykpO1xuICAgIHRoaXMuZWxCdG5BdHRhY2hOUC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlQXR0YWNoKCdOUCcpKTtcblxuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRyaWdnZXJIaW50KCkpO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWhpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsSGludEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0aWNrZXJzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT5cbiAgICAgIHRoaXMub3BlblN0aWNrZXJCb29rKCksXG4gICAgKTtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1zdGlja2VycycpIGFzIEhUTUxCdXR0b25FbGVtZW50KS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlU3RpY2tlckJvb2soKTtcbiAgICB9KTtcblxuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT5cbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCksXG4gICAgKTtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50KS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxNdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCBjb250cm9sc1xuICAgIHRoaXMuZWxCdG5UdXRvcmlhbE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgICAgdGhpcy5wcm9ncmVzcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICAgIHZvaWQgcGVyc2lzdFByb2dyZXNzKHRoaXMucHJvZ3Jlc3MpO1xuICAgICAgICB0aGlzLmVsVHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLnRyZWVDYW52YXMuc2V0SGlnaGxpZ2h0U29ja2V0KG51bGwpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsLXNraXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgIHRoaXMucHJvZ3Jlc3MudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdm9pZCBwZXJzaXN0UHJvZ3Jlc3ModGhpcy5wcm9ncmVzcyk7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50cmVlQ2FudmFzLnNldEhpZ2hsaWdodFNvY2tldChudWxsKTtcbiAgICAgIHRoaXMuZmx1c2hDb25jZXB0UXVldWUoKTtcbiAgICB9KTtcblxuICAgIC8vIENvbmNlcHQgbW9kYWxcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT5cbiAgICAgIHRoaXMuZGlzbWlzc0NvbmNlcHRNb2RhbCgpLFxuICAgICk7XG5cbiAgICAvLyBDb21wbGV0ZSBtb2RhbFxuICAgIHRoaXMuZWxCdG5OZXh0TGV2ZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFkdmFuY2VGcm9tQ29tcGxldGVNb2RhbCgpKTtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb21wbGV0ZS1zdGlja2VycycpIGFzIEhUTUxCdXR0b25FbGVtZW50KS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+XG4gICAgICB0aGlzLm9wZW5TdGlja2VyQm9vaygpLFxuICAgICk7XG5cbiAgICAvLyBWaWN0b3J5IG92ZXJsYXlcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12aWN0b3J5LWJvb2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudCkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PlxuICAgICAgdGhpcy5vcGVuU3RpY2tlckJvb2soKSxcbiAgICApO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5lbFZpY3RvcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmxvYWRMZXZlbCgwKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0UGxheSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0SWQgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFc2NhcGUnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuZGlzbWlzc0NvbmNlcHRNb2RhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5sZXZlbENvbXBsZXRlTW9kYWwgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hZHZhbmNlRnJvbUNvbXBsZXRlTW9kYWwoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RpY2tlckJvb2tPcGVuICYmIGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmNsb3NlU3RpY2tlckJvb2soKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZ2xvc3NhcnlPcGVuICYmIGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKGUua2V5ID09PSAnMScgfHwgZS5rZXkgPT09ICdBcnJvd0xlZnQnKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQXR0YWNoKCdWUCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzInIHx8IGUua2V5ID09PSAnQXJyb3dSaWdodCcpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVBdHRhY2goJ05QJyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdoJykge1xuICAgICAgICB0aGlzLnRyaWdnZXJIaW50KCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdtJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlSWNvbigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzLmZpbmQoKHApID0+IHAgJiYgcC5jb25uZWN0ZWQpO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICAgIGNvbnN0IGp1c3RQcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBwcmVzc2VkW2lkeF0gJiYgIXRoaXMubGFzdEdhbWVwYWRCdXR0b25zW2lkeF07XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGp1c3RQcmVzc2VkKDApIHx8IGp1c3RQcmVzc2VkKDkpKSkge1xuICAgICAgdGhpcy5zdGFydFBsYXkoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlQ29uY2VwdElkICYmIGp1c3RQcmVzc2VkKDApKSB7XG4gICAgICB0aGlzLmRpc21pc3NDb25jZXB0TW9kYWwoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMubGV2ZWxDb21wbGV0ZU1vZGFsICYmIGp1c3RQcmVzc2VkKDApKSB7XG4gICAgICB0aGlzLmFkdmFuY2VGcm9tQ29tcGxldGVNb2RhbCgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDQpIHx8IGp1c3RQcmVzc2VkKDE0KSB8fCBqdXN0UHJlc3NlZCgyKSkge1xuICAgICAgICB0aGlzLmhhbmRsZUF0dGFjaCgnVlAnKTtcbiAgICAgIH0gZWxzZSBpZiAoanVzdFByZXNzZWQoNSkgfHwganVzdFByZXNzZWQoMTUpIHx8IGp1c3RQcmVzc2VkKDEpKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQXR0YWNoKCdOUCcpO1xuICAgICAgfSBlbHNlIGlmIChqdXN0UHJlc3NlZCgzKSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJIaW50KCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMubGFzdEdhbWVwYWRCdXR0b25zID0gcHJlc3NlZDtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3luY092ZXJsYXlDbGFzc2VzKCk7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICB0aGlzLnRyZWVDYW52YXMudXBkYXRlKGR0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZVByZXZpZXdDbG9jayArPSBkdDtcbiAgICAgIGlmICh0aGlzLnRpdGxlUHJldmlld0Nsb2NrID49IDMuMikge1xuICAgICAgICB0aGlzLnRpdGxlUHJldmlld0Nsb2NrID0gMDtcbiAgICAgICAgdGhpcy50aXRsZVByZXZpZXdUYXJnZXQgPSB0aGlzLnRpdGxlUHJldmlld1RhcmdldCA9PT0gJ1ZQJyA/ICdOUCcgOiAnVlAnO1xuICAgICAgICBjb25zdCBsdmwgPSBQVVpaTEVfTEVWRUxTWzBdO1xuICAgICAgICB0aGlzLnRyZWVDYW52YXMuc2V0QXR0YWNobWVudCh0aGlzLnRpdGxlUHJldmlld1RhcmdldCwgZmFsc2UpO1xuICAgICAgICB0aGlzLnJlbmRlckNhcnRvb24obHZsLCB0aGlzLnRpdGxlUHJldmlld1RhcmdldCwgdHJ1ZSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgIXRoaXMubGV2ZWxDb21wbGV0ZU1vZGFsICYmXG4gICAgICAhdGhpcy5hY3RpdmVDb25jZXB0SWQgJiZcbiAgICAgICF0aGlzLnN0aWNrZXJCb29rT3BlbiAmJlxuICAgICAgIXRoaXMuZ2xvc3NhcnlPcGVuICYmXG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gLTFcbiAgICApIHtcbiAgICAgIGlmICghdGhpcy5pbkdyYWNlUGVyaW9kKSB7XG4gICAgICAgIHRoaXMudGltZXJSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVyUmVtYWluaW5nIC0gZHQpO1xuICAgICAgICBpZiAodGhpcy50aW1lclJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5pbkdyYWNlUGVyaW9kID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlclRpbWVyKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsb29wKHRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsICh0cyAtIHRoaXMubGFzdFRpbWVzdGFtcCkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0VGltZXN0YW1wID0gdHM7XG5cbiAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy50cmVlQ2FudmFzLnJlbmRlcigpO1xuXG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgobmV4dFRzKSA9PiB0aGlzLmxvb3AobmV4dFRzKSk7XG4gIH1cblxuICBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMywgLy8gTm8gaGFyc2ggbGl2ZXMgbG9zcyBcdTIwMTQgSy0xMiBmb3JnaXZpbmcgZ3JhY2UgcGVyaW9kXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgbGV2ZWxJbmRleDogdGhpcy5sZXZlbEluZGV4LFxuICAgICAgICBsZXZlbElkOiBsdmwuaWQsXG4gICAgICAgIGF0dGFjaGVkVG86IHRoaXMuYXR0YWNoZWRUbyxcbiAgICAgICAgZGlzY292ZXJlZFRhcmdldHM6IFsuLi50aGlzLmRpc2NvdmVyZWRUYXJnZXRzXSxcbiAgICAgICAgY3VycmVudEdvYWxUYXJnZXQ6IHRoaXMuZ2V0Q3VycmVudEdvYWxUYXJnZXQoKSxcbiAgICAgICAgdGltZXJSZW1haW5pbmc6IE1hdGgucm91bmQodGhpcy50aW1lclJlbWFpbmluZyAqIDEwKSAvIDEwLFxuICAgICAgICBpbkdyYWNlUGVyaW9kOiB0aGlzLmluR3JhY2VQZXJpb2QsXG4gICAgICAgIGJvbnVzSGludHM6IHRoaXMucHJvZ3Jlc3MuYm9udXNIaW50cyxcbiAgICAgICAgc3RpY2tlcnNFYXJuZWQ6IHRoaXMucHJvZ3Jlc3MuZWFybmVkU3RpY2tlcnMubGVuZ3RoLFxuICAgICAgfSxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBhY3RpdmVDb25jZXB0SWQ6IHRoaXMuYWN0aXZlQ29uY2VwdElkLFxuICAgICAgbGV2ZWxDb21wbGV0ZU1vZGFsOiB0aGlzLmxldmVsQ29tcGxldGVNb2RhbCxcbiAgICAgIHN0aWNrZXJCb29rT3BlbjogdGhpcy5zdGlja2VyQm9va09wZW4sXG4gICAgICBnbG9zc2FyeU9wZW46IHRoaXMuZ2xvc3NhcnlPcGVuLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYudHJlZUNhbnZhcy5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBhdHRhY2hCcmFuY2godGFyZ2V0OiBBdHRhY2htZW50VGFyZ2V0KSB7XG4gICAgICAgIHNlbGYuaGFuZGxlQXR0YWNoKHRhcmdldCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0TGV2ZWwoaW5kZXg6IG51bWJlcikge1xuICAgICAgICBzZWxmLmxvYWRMZXZlbChpbmRleCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRQbGF5KCkge1xuICAgICAgICBzZWxmLnN0YXJ0UGxheSgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgZGVzdHJveSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgfVxufVxuXG5jb25zdCBnYW1lID0gbmV3IEFtYmlndWl0eVRyZWVHYW1lKCk7XG52b2lkIGdhbWUuaW5pdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JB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
